// 居民：搬来、岗位、工资，以及每个人一天里做什么。不依赖 DOM。
// state.residents 里是纯数据 { id, name, look, house, job, shift }；
// G.npcs 是运行时的小人 { res, actor, inside, customer, … }，每天早上重新摆到自家门口。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const R = (G.Residents = {});
  G.npcs = [];

  const HOME_HOUR = 22;          // 几点回家
  const SEA_HOUR = 14;           // 有码头以后，渔夫几点从河边换到码头
  const STUCK = 8;               // 走不动超过这么久就直接挪过去
  const MEAL_RETRY = 3;          // 小馆坐满了，隔多久再来看看（秒）
  const CHEF_THINK = 0.5;        // 厨师多久看一眼出餐台（秒）
  const STINT = [18, 36];        // 杂工在一棵树（一块石头）旁干多久（秒）
  const SWING = 0.9;             // 杂工多久抡一下
  const NEAR_SITES = 8;          // 杂工只去离村子最近的这么多处
  const PICK_X = 8, PICK_UP = 22, PICK_DOWN = 3;      // 点居民的容差（像素）：身体这么大
  const CREW = 1.3;              // 帮厨日，雇员走路快几成
  const GLOW_WALK = 1.5;         // 渔火时刻
  const center = (t) => t * TILE + 8;

  let map = null;
  let workSites = null;          // 杂工走得到的树和石头：{ tree: [{ o, stand }], rock: […] }

  // ---------- 人口 ----------

  /** 民居一共住得下几个人（各间等级之和）。 */
  R.capacity = (s) => G.HOUSE_IDS.reduce((n, id) => n + (s.buildings[id] || 0), 0);

  /** 让每间民居住满：缺几个人就搬来几个。返回新搬来的居民。 */
  R.sync = (s) => {
    const added = [];
    for (const house of G.HOUSE_IDS) {
      const lv = s.buildings[house] || 0;
      let have = s.residents.filter((r) => r.house === house).length;
      for (; have < lv; have++) {
        const used = new Set(s.residents.map((r) => r.name));
        const free = G.NAMES.filter((n) => !used.has(n));
        const r = {
          id: s.nextResidentId++,
          name: free.length ? G.pick(free) : '邻居' + s.nextResidentId,
          look: G.randInt(1, 999999),
          house, job: null,
          shift: null,           // 今天上过的班（日结按它发工资）
        };
        s.residents.push(r);
        added.push(r);
        G.bus.emit('resident:new', { resident: r });
      }
    }
    return added;
  };

  // ---------- 岗位与工资 ----------

  R.count = (s, job) => s.residents.reduce((n, r) => n + (r.job === job ? 1 : 0), 0);

  /** 指派岗位；job 传 null 是让他歇着。岗位满员、查无此人时返回 false。 */
  R.assign = (s, id, job) => {
    const r = s.residents.find((x) => x.id === id);
    if (!r) return false;
    if (job == null) {
      if (r.job) { r.job = null; G.bus.emit('resident:job', { resident: r, job: null }); }
      return true;
    }
    const def = G.JOBS[job];
    if (!def) return false;
    if (r.job === job) return true;
    if (def.max && R.count(s, job) >= def.max) return false;
    r.job = job;
    G.bus.emit('resident:job', { resident: r, job });
    return true;
  };

  const dueJob = (r) => r.shift || r.job;

  /** 这个岗位今天多少工钱（帮厨日减半）。 */
  const wageOf = (s, job) => (G.card(s) === 'crew' ? Math.ceil(G.JOBS[job].wage / 2) : G.JOBS[job].wage);
  /** 今天日结要发的工资总额。 */
  R.wageBill = (s) => s.residents.reduce((n, r) => n + (dueJob(r) ? wageOf(s, dueJob(r)) : 0), 0);

  /** 发工资。钱不够时，没领到的人离岗。返回 { paid, quit: [名字] }。 */
  R.payWages = (s) => {
    let paid = 0;
    const quit = [];
    for (const r of s.residents) {
      const job = dueJob(r);
      r.shift = null;
      if (!job) continue;
      const wage = wageOf(s, job);
      if (s.coins >= wage) { s.coins -= wage; paid += wage; }
      else if (r.job) { r.job = null; quit.push(r.name); }
    }
    return { paid, quit };
  };

  // ---------- 小人 ----------

  const doorOf = (r) => map.plots[r.house].stands[0];

  function make(r) {
    const d = doorOf(r);
    const n = {
      res: r,
      actor: G.Actor.create('resident', center(d.x), center(d.y)),
      inside: false,       // 回家进屋了（不画）
      customer: null,      // 正在小馆里当客人
      dest: null, stuck: 0,
      wait: G.randRange(0.5, 3),
      meal: {},            // 第几个饭点 -> { at 几点去, done, retry }
      acc: 0,              // 渔夫：攒了多少条鱼的工夫
      site: null, stint: 0, swing: 0, wood: 0, stone: 0,   // 杂工
      think: 0,            // 厨师
    };
    n.actor.dir = 'down';
    n.actor.serve = null;
    n.actor.carry = null;
    n.actor.act = null;
    G.npcs.push(n);
    return n;
  }

  /** 每天早上（以及读档时）：所有人回到自家门口。 */
  R.init = (m, s) => {
    map = m;
    workSites = null;
    G.npcs.length = 0;
    for (const r of s.residents) make(r);
  };

  /** 像素点上的居民（进了屋的不算）；没有返回 null。 */
  R.pick = (x, y) => {
    let best = null, bestD = Infinity;
    for (const n of G.npcs) {
      if (n.inside) continue;
      const dx = Math.abs(x - n.actor.x), dy = y - n.actor.y;
      if (dx > PICK_X || dy < -PICK_UP || dy > PICK_DOWN) continue;
      if (dx < bestD) { bestD = dx; best = n; }
    }
    return best;
  };

  /** 给界面看的：这个人现在在做什么。 */
  R.status = (s, r) => {
    const n = G.npcs.find((q) => q.res === r);
    if (n && n.customer) return '在小馆吃饭';
    if (n && n.inside) return '在家休息';
    const clock = s.clock;
    if (r.job === 'chef' || r.job === 'waiter') return s.open ? (r.job === 'chef' ? '在灶台忙着' : '在店里招呼客人') : '等小馆开门';
    const def = r.job && G.JOBS[r.job];
    if (def) {
      if (clock < def.from) return `${def.from} 点上工`;
      if (clock >= def.to) return '收工了';
      return r.job === 'fisher' ? '在水边抓鱼' : '在砍柴采石';
    }
    return clock >= HOME_HOUR ? '回家路上' : '在村里闲逛';
  };

  function go(n, t) {
    if (n.dest && n.dest.x === t.x && n.dest.y === t.y) return;       // 已经在往那走了
    n.dest = { x: t.x, y: t.y };
    n.stuck = 0;
    if (!G.Actor.goTo(n.actor, map, t.x, t.y)) G.Actor.place(n.actor, t.x, t.y);
  }
  /** 到了吗。走不动时每秒重新找路，卡太久直接挪过去。 */
  function there(n, dt) {
    const a = n.actor, t = n.dest;
    if (!t) return true;
    if (a.moving) return false;
    const at = G.Actor.tileOf(a);
    if (at.x === t.x && at.y === t.y) return true;
    const before = Math.floor(n.stuck);
    n.stuck += dt;
    if (n.stuck > STUCK) { G.Actor.place(a, t.x, t.y); return true; }
    if (Math.floor(n.stuck) !== before) G.Actor.goTo(a, map, t.x, t.y);
    return false;
  }

  // ---------- 闲着的时候 ----------

  function wander(n, dt) {
    if (n.dest && !there(n, dt)) return;
    n.wait -= dt;
    if (n.wait > 0) return;
    n.wait = G.randRange(3, 8);
    const base = G.pick(map.spots.wander);
    const t = G.Map.nearestWalkable(map, base.x + G.randInt(-1, 1), base.y + G.randInt(-1, 1), 2) || base;
    n.dest = null;
    go(n, t);
  }

  function goHome(n, dt) {
    go(n, doorOf(n.res));
    if (there(n, dt)) { n.inside = true; n.dest = null; }
  }

  /** 没上班的人，饭点去小馆吃一顿。去了返回 true。 */
  function tryMeal(n, dt, s, clock) {
    const meals = G.CUSTOMER.meals;
    for (let i = 0; i < meals.length; i++) {
      const [from, to] = meals[i];
      if (clock < from || clock >= to) continue;
      let m = n.meal[i];
      if (!m) {
        const hungry = G.chance(G.CUSTOMER.residentMeal);
        m = n.meal[i] = { at: hungry ? G.randRange(from, Math.max(from, to - 1)) : -1, done: false, retry: 0 };
      }
      if (m.done || m.at < 0 || clock < m.at || !G.Hours.admit(s) || !G.Orders.room(s)) return false;
      m.retry -= dt;
      if (m.retry > 0) return false;
      const c = G.Restaurant.spawn('resident', { residentId: n.res.id, actor: n.actor, seed: n.res.look });
      if (!c) { m.retry = MEAL_RETRY; return false; }
      m.done = true;
      n.customer = c;
      n.dest = null;
      return true;
    }
    return false;
  }

  // ---------- 渔夫 ----------

  /** 这个时候在这片水里，手上的渔具对付得了哪些鱼（金鳟留给玩家）。 */
  R.fisherPool = (s, water, clock) => {
    const tool = G.tool(s);
    const zones = water === 'river' ? ['river_shallow', 'river_deep']
      : s.buildings.pier >= 2 ? ['sea_shallow', 'sea_deep', 'sea_far'] : ['sea_shallow', 'sea_deep'];
    return Object.keys(G.FISH).filter((id) => {
      const f = G.FISH[id];
      if (f.daily || f.still) return false;
      if (!f.zones.some((z) => zones.includes(z))) return false;
      if (clock < f.from || clock >= f.to) return false;
      return tool.hand ? f.hand > 0 : f.tier <= tool.tier;
    });
  };

  function fisher(n, dt, s, clock) {
    const idx = Math.max(0, s.residents.filter((r) => r.job === 'fisher').indexOf(n.res));
    const pier = map.spots.fisherPier;
    const sea = !!pier && s.buildings.pier >= 2 && clock >= SEA_HOUR;
    const river = map.spots.fisherRiver;
    const spot = sea ? { x: pier.x - (idx % 2), y: pier.y - Math.floor(idx / 2) } : river[idx % river.length];
    go(n, spot);
    if (!there(n, dt)) return;
    n.actor.dir = sea ? 'down' : 'left';
    n.acc += (G.FISHER_RATE * dt) / G.SEC_PER_HOUR;
    if (n.acc < 1) return;
    n.acc -= 1;
    const pool = R.fisherPool(s, sea ? 'sea' : 'river', clock);
    if (!pool.length) return;
    const sp = G.weightedPick(pool, (id) => G.FISH[id].count);
    const ok = G.addItem(s, sp, 1) > 0;
    if (ok) s.stats.caughtToday++;
    n.actor.act = { type: 'grab', t: 0, dur: 0.3 };
    G.bus.emit('resident:fish', { resident: n.res, sp, ok, x: n.actor.x, y: n.actor.y });
  }

  // ---------- 厨师 ----------

  /** 没有单子的时候，每种菜在出餐台上备几份。 */
  R.stockTarget = (s) => 2 + Math.floor(G.tableCount(s) / 2);

  /**
   * 厨师看一眼：有空灶眼时，先照单做最急的；没有单了再补货，主题菜在前，然后哪样最缺先补哪样，一样缺就先补贵的。
   * 返回下锅的菜，没得做返回 null。
   */
  R.chefCook = (s) => {
    if (G.Cooking.pending(s) >= G.stoveDef(s).slots) return null;
    const ticket = G.Orders.next(s);
    if (ticket && G.Cooking.enqueue(s, ticket.id, 1)) return ticket.id;
    // 补货只用没被点走的料；货船要的、鱼宴要攒的，也不能动
    const inv = G.Orders.plan(s).inv, keep = G.Boat.reserve(s), feast = G.Feast.reserve(s);
    for (const sp of Object.keys(feast)) keep[sp] = (keep[sp] || 0) + feast[sp];
    const spare = (id) => Object.keys(G.RECIPES[id].needs).every((it) => (inv[it] || 0) - (keep[it] || 0) >= G.RECIPES[id].needs[it]);
    const have = (id) => (s.dishes[id] || 0) + G.Cooking.making(s, id);
    const target = R.stockTarget(s);
    const id = G.Orders.menu(s).filter((q) => have(q) < target && spare(q))
      .sort((a, b) => G.Feast.hot(s, b) - G.Feast.hot(s, a) || have(a) - have(b) || G.menuPrice(s, b) - G.menuPrice(s, a))[0];
    return id && G.Cooking.enqueue(s, id, 1) ? id : null;
  };

  function chef(n, dt, s) {
    go(n, map.restaurant.chefStand);
    if (!there(n, dt)) return;
    n.actor.dir = 'up';
    if (!s.open) return;
    n.think -= dt;
    if (n.think > 0) return;
    n.think = CHEF_THINK;
    R.chefCook(s);
  }

  // ---------- 服务员 ----------

  function waiterSpot(n, s) {
    const r = map.restaurant;
    const idx = Math.max(0, s.residents.filter((x) => x.job === 'waiter').indexOf(n.res));
    return [{ x: r.ox + 5, y: r.oy + 1 }, { x: r.ox + 6, y: r.oy + 1 }, { x: r.ox + 5, y: r.oy + 2 }][idx % 3];
  }

  function waiter(n, dt, s) {
    const a = n.actor;
    if (a.serve) {
      n.dest = null;
      if (G.Restaurant.updateServe(a, map, dt) !== 'running') n.wait = 0.2;
      return;
    }
    n.wait -= dt;
    if (n.wait <= 0) {
      n.wait = 0.25;
      const c = G.Restaurant.waiting().find((q) => !q.home);      // 最着急的那位；阿舟那碗汤让老板娘自己端
      if (c && G.Restaurant.startServe(a, c)) { n.dest = null; return; }
    }
    go(n, waiterSpot(n, s));
    if (there(n, dt)) a.dir = 'down';
  }

  // ---------- 杂工 ----------

  function sites() {
    if (workSites) return workSites;
    workSites = { tree: [], rock: [] };
    const home = map.spots.home;
    const near = (o) => G.dist(o.x, o.y, home.x, home.y);
    for (const kind of ['tree', 'rock']) {
      const list = map.objects.filter((o) => o.act === kind).sort((a, b) => near(a) - near(b));
      for (const o of list) {
        if (workSites[kind].length >= NEAR_SITES) break;
        const stand = G.Map.standTile(map, o, center(home.x), center(home.y));
        if (stand && G.Path.find(map, home.x, home.y, stand.x, stand.y)) workSites[kind].push({ kind, x: o.x, y: o.y, stand });
      }
    }
    return workSites;
  }

  function laborer(n, dt, s) {
    // 早上先把菜园收了
    if (s.buildings.garden > 0 && s.garden.ripe) {
      const g = map.objects.find((o) => o.kind === 'plot' && o.id === 'garden');
      const stand = g && G.Map.standTile(map, g, n.actor.x, n.actor.y);
      if (stand) {
        n.site = null;
        go(n, stand);
        if (there(n, dt)) G.Building.harvestGarden(s);
        return;
      }
    }
    if (!n.site || n.stint <= 0) {
      const all = sites();
      const want = n.site && n.site.kind === 'tree' ? 'rock' : 'tree';        // 树和石头轮着来
      const list = all[want].length ? all[want] : all.tree.concat(all.rock);
      if (!list.length) { wander(n, dt); return; }
      n.site = G.pick(list);
      n.stint = G.randRange(STINT[0], STINT[1]);
      n.dest = null;
    }
    go(n, n.site.stand);
    if (!there(n, dt)) return;
    const site = n.site;
    G.Actor.face(n.actor, center(site.x), center(site.y));
    n.stint -= dt;
    // 砍树时出木头、敲石头时出石头；两样轮着干，平均下来就是每小时的定额
    const hours = dt / G.SEC_PER_HOUR;
    if (site.kind === 'tree') n.wood += G.LABORER_RATE.wood * 2 * hours;
    else n.stone += G.LABORER_RATE.stone * 2 * hours;
    n.swing -= dt;
    if (n.swing <= 0) {
      n.swing = SWING;
      n.actor.act = { type: 'chop', t: 0, dur: 0.3 };
      G.bus.emit('resident:chop', { kind: site.kind, x: center(site.x), y: center(site.y) });
    }
    for (const key of ['wood', 'stone']) {
      if (n[key] < 1) continue;
      const k = Math.floor(n[key]);
      n[key] -= k;
      s[key] += k;
      G.bus.emit('resident:gather', { resident: n.res, kind: key, n: k, x: n.actor.x, y: n.actor.y });
    }
  }

  // ---------- 每帧 ----------

  function step(n, dt, s, clock) {
    const r = n.res, a = n.actor;
    if (r.job) r.shift = r.job;
    a.speed = G.Actor.SPEED[r.job ? 'worker' : 'resident'];
    if (r.job && G.card(s) === 'crew') a.speed *= CREW;
    a.boost = G.Glow.active() ? GLOW_WALK : 1;

    // 正在小馆里吃饭：身体归营业模块管，吃完再回来
    if (n.customer) {
      if (G.customers.indexOf(n.customer) >= 0) return;
      n.customer = null;
      n.dest = null;
      n.wait = G.randRange(1, 3);
    }
    if (a.serve && r.job !== 'waiter') G.Restaurant.cancelServe(a);      // 换岗了，放下手上那一单

    const kitchen = r.job === 'chef' || r.job === 'waiter';
    const busy = s.open || G.customers.length > 0;                        // 小馆里还有活
    if (n.inside) {
      if (kitchen && busy) n.inside = false; else return;
    }
    if (a.act) { a.act.t += dt; if (a.act.t >= a.act.dur) a.act = null; }
    G.Actor.update(a, map, dt);

    if (kitchen && (busy || clock < HOME_HOUR)) {
      if (r.job === 'chef') chef(n, dt, s); else waiter(n, dt, s);
      return;
    }
    const def = r.job ? G.JOBS[r.job] : null;
    if (def && def.from != null && clock >= def.from && clock < def.to) {
      if (r.job === 'fisher') fisher(n, dt, s, clock); else laborer(n, dt, s);
      return;
    }
    if (clock >= HOME_HOUR) { goHome(n, dt); return; }
    if (!r.job && tryMeal(n, dt, s, clock)) return;
    wander(n, dt);
  }

  R.update = (dt, ctx) => {
    const s = ctx.state;
    map = ctx.map;
    if (G.npcs.length < s.residents.length) {
      for (const r of s.residents) if (!G.npcs.some((n) => n.res === r)) make(r);      // 新搬来的
    }
    for (const n of G.npcs) step(n, dt, s, s.clock);
  };
})(globalThis.G = globalThis.G || {});
