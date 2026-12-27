// 居民：搬来、岗位、工资，以及每个人一天里做什么。不依赖 DOM。
// state.residents 里是纯数据 { id, name, look, house, job, shift }；
// G.npcs 是运行时的小人 { res, actor, inside, customer, … }，每天早上重新摆到自家门口。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const R = (G.Residents = {});
  G.npcs = [];

  const HOME_HOUR = 22;          // 几点回家
  const STUCK = 8;               // 走不动超过这么久就直接挪过去
  const MEAL_RETRY = 3;          // 小馆坐满了，隔多久再来看看（秒）
  const CHEF_THINK = 0.5;        // 厨师多久看一眼出餐台（秒）
  const STINT = [18, 36];        // 杂工在一棵树（一块石头）旁干多久（秒）
  const SWING = 0.9;             // 杂工多久抡一下
  const TAP = 0.45, REST = 2.2, TAPS = 4;            // 工匠连着敲几下（隔多久一下），再歇多久（秒）
  const TEND = 1.1;              // 农人收一下、种一下、浇一下，各要多久（秒）
  const DASH = 1.9, WATCH = 0.9; // 农人跑去赶麻雀快几倍；喊完了，看着它们飞走多久（秒）
  const WOOD_PER_STONE = 1.3;    // 盖房子木头比石头费，杂工照这个比例备
  const NEAR_SITES = 8;          // 杂工只去离村子最近的这么多处
  const FISHER_BAG = 6, LABORER_BAG = 8;             // 背满这么多件，往回送一趟
  const BAG_TIME = 75;           // 干得慢的，出来这么久（秒）也送一趟
  const BY_BENCH = 0.6;          // 渔具台每高一级，渔夫一小时多抓几条
  const BY_INN = 0.3;            // 小馆每高一级，杂工干活快几成
  const BY_SKILL = 0.25, WALK_SKILL = 0.1, COOK_SKILL = 0.1;      // 手艺每高一级：抓鱼砍柴、走路、灶上快几成
  const TWO_HANDS = 4;           // 手艺到这一级，服务员一趟端两盘
  const RETRY = 0.5;             // 鱼篓满着，隔多久再放一次；顺便看看客人缺不缺手上这种
  const PICK_X = 8, PICK_UP = 22, PICK_DOWN = 3;      // 点居民的容差（像素）：身体这么大
  const CREW = 1.3, BOSS = 1.15; // 抽到帮厨、有好东家，雇员手脚快几成
  const GLOW_WALK = 1.5;         // 渔火时刻
  const center = (t) => t * TILE + 8;

  let map = null;
  let workSites = null;          // 杂工走得到的树和石头：{ of 照哪张地图排的, tree: [{ kind, x, y, stand }], rock: […] }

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

  /** 这个岗位最多几个人：工匠看工棚几级，汤倌看温泉馆几级，船工看渔船几级（那座楼写了 crew 的都这么算）。 */
  R.max = (s, job) => { const at = G.JOBS[job].needs, crew = at && G.BUILDINGS[at] && G.BUILDINGS[at].crew; return crew ? crew[s.buildings[at]] : G.JOBS[job].max; };

  /** 村里有没有这份工：要的楼有了，要的地开了。 */
  R.known = (s, job) => { const at = G.JOBS[job].needs; return !at || (at === 'farm' ? G.Farm.open(s) : s.buildings[at] > 0); };
  /** 这会儿请得到的岗位：有这份工、日子到了、没满员。 */
  R.openings = (s) => G.JOB_ORDER.filter((job) => R.known(s, job) && R.count(s, job) < R.max(s, job) && !G.Gate.why(s, job, R.count(s, job) + 1));

  /** 指派岗位；job 传 null 是让他歇着。岗位满员、日子没到、查无此人时返回 false。 */
  R.assign = (s, id, job) => {
    const r = s.residents.find((x) => x.id === id);
    if (!r) return false;
    if (job == null) {
      if (r.job) { R.unload(s, r, true); r.job = null; G.bus.emit('resident:job', { resident: r, job: null }); }
      return true;
    }
    if (!G.JOBS[job] || !R.known(s, job)) return false;
    if (r.job === job) return true;
    if (R.count(s, job) >= R.max(s, job) || G.Gate.why(s, job, R.count(s, job) + 1)) return false;
    R.unload(s, r, true);          // 手上的先交了再换岗
    r.job = job;
    G.bus.emit('resident:job', { resident: r, job });
    return true;
  };

  // ---------- 手艺 ----------

  /** 手艺几级（1–5）；老存档里的人都从学徒算起。 */
  const skill = R.skill = (r) => r.lv || 1;
  const rank = (r) => (r ? skill(r) - 1 : 0);
  /** 再练一级要多少金币；练满了是 0。抽到名师，半价。 */
  R.trainCost = (r, s) => { const next = G.SKILLS[skill(r) + 1]; return next ? Math.ceil(next.cost / (s && G.Cards.has(s, 'master') ? 2 : 1)) : 0; };
  /** 花钱练一级。钱不够、练满了返回 false。 */
  R.train = (s, id) => {
    const r = s.residents.find((x) => x.id === id), cost = r ? R.trainCost(r, s) : 0;
    if (!cost || s.coins < cost) return false;
    s.coins -= cost;
    r.lv = skill(r) + 1;
    G.bus.emit('resident:train', { resident: r, lv: r.lv });
    return true;
  };

  /** 雇员手脚快几倍：走路、抓鱼、砍树、守灶都算。昨晚泡过汤的那位再快一点。 */
  R.pace = (s, r) => (G.Cards.has(s, 'crew') ? CREW : 1) * (G.has(s, 'boss') ? BOSS : 1) * G.Bath.fresh(s, r);
  /** 渔夫一小时抓几条：渔具台越高越快，手艺越好越快。 */
  R.fishRate = (s, r) => (G.FISHER_RATE + BY_BENCH * s.buildings.workshop) * (1 + BY_SKILL * rank(r)) * R.pace(s, r);
  /** 杂工干活是平常的几倍：小馆越大，雇来的人越有力气。 */
  R.laborRate = (s, r) => (1 + BY_INN * (s.buildings.restaurant - 1)) * (1 + BY_SKILL * rank(r)) * R.pace(s, r);

  // ---------- 每个人今天的账 ----------

  const NOTHING = { got: {}, cook: {}, serve: 0, room: 0, hit: 0 };
  /** 这个人今天干了多少：got 带回来什么，cook 做了什么菜，serve 端了几盘，room 客房里忙了几趟，hit 在工地敲了几下。只看不改。 */
  R.work = (s, r) => s.daily.work[r.id] || NOTHING;
  /** 记账用的那一页。 */
  const book = R.book = (s, r) => s.daily.work[r.id] || (s.daily.work[r.id] = { got: {}, cook: {}, serve: 0, room: 0, hit: 0 });
  /** 身上背着几件。 */
  R.bag = (r) => G.sum(r.load);
  const isFish = (it) => !!G.ITEMS[it] && G.ITEMS[it].kind === 'fish';
  function credit(s, r, it, n) {
    const got = book(s, r).got;
    got[it] = (got[it] || 0) + n;
    G.Auto.log(s, G.Crew.bearer(s, r) ? 'crew' : isFish(it) ? 'fisher' : 'laborer', n);
    if (isFish(it)) s.stats.caughtToday += n;
  }

  /** 把背着的东西放下，记到他账上。鱼篓装到八成五就先背着（客人正等着的照收）；over 时硬塞进去。返回放下了什么。 */
  R.unload = (s, r, over) => {
    const load = r.load || {}, got = {}, lack = over ? {} : G.Auto.lacking(s);
    for (const it of Object.keys(load)) {
      const raw = it === 'wood' || it === 'stone', most = over || !isFish(it) ? load[it] : Math.min(load[it], Math.max(G.Auto.room(s), lack[it] || 0));
      const n = raw ? load[it] : G.addItem(s, it, most, over);
      if (raw) s[it] += n;
      if (!n) continue;
      got[it] = n;
      if ((load[it] -= n) <= 0) delete load[it];
      credit(s, r, it, n);
    }
    return got;
  };
  /** 收工、过夜：背着的都算数。 */
  R.settle = (s) => { for (const r of s.residents) R.unload(s, r, true); };

  /** 今天有没有活：工匠要有工地，船工要出了海，别的来了就算。没活的日子不要工钱。 */
  const working = (s, r) => (r.job === 'builder' ? s.sites.length > 0 : r.job === 'sailor' ? s.daily.crew.who.includes(r.id) : !!r.job);
  /** 今天该领哪份工钱：上过什么班领什么。 */
  const dueJob = (s, r) => r.shift || (working(s, r) ? r.job : null);

  /** 这个人干这份工，今天多少工钱：手艺越好越贵，抽到帮厨减半。 */
  const wageOf = R.wage = (s, r, job) => { const n = Math.round(G.JOBS[job].wage * G.SKILLS[skill(r)].wage); return G.Cards.has(s, 'crew') ? Math.ceil(n / 2) : n; };
  /** 今天日结要发的工资总额。 */
  R.wageBill = (s) => s.residents.reduce((n, r) => { const job = dueJob(s, r); return n + (job ? wageOf(s, r, job) : 0); }, 0);

  /** 发工资。钱不够时，没领到的人离岗。返回 { paid, quit: [名字] }。 */
  R.payWages = (s) => {
    let paid = 0;
    const quit = [];
    for (const r of s.residents) {
      const job = dueJob(s, r);
      r.shift = null;
      if (!job) continue;
      const wage = wageOf(s, r, job);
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
      water: '',           // 渔夫：这一篓去河边还是码头
      haul: false, out: 0, // 正背着东西往回送；上一趟以后出来多久了
      site: null, stint: 0, swing: 0, wood: 0, stone: 0,   // 杂工
      works: '', foot: null,   // 工匠：在盖哪座楼、站在哪儿敲（swing 和杂工合用）
      cell: -1,            // 农人：正照看第几格
      watch: 0,            // 农人：喊完了，还看麻雀飞走多久
      sea: false,          // 船工：在渔船上（不画），见 crew.js
      think: 0,            // 隔一会儿想一下的事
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
    G.Crew.init(s);
  };

  /** 像素点上的居民（进了屋的不算）；没有返回 null。 */
  R.pick = (x, y) => {
    let best = null, bestD = Infinity;
    for (const n of G.npcs) {
      if (n.inside || !G.Sim.seen(n.actor)) continue;
      const dx = Math.abs(x - n.actor.x), dy = y - n.actor.y;
      if (dx > PICK_X || dy < -PICK_UP || dy > PICK_DOWN) continue;
      if (dx < bestD) { bestD = dx; best = n; }
    }
    return best;
  };

  /** 渔夫用不着再抓了：鱼篓装到了八成五，或者样样都备够了。 */
  const plenty = (s, r) => G.Auto.room(s) <= 0 || !['river', 'sea'].some((w) => (w === 'river' || s.buildings.pier >= 2) && R.fisherPool(s, w, s.clock, skill(r)).some((sp) => G.Auto.need(s, sp) > 0));
  /** 给界面看的：这个人现在在做什么。 */
  R.status = (s, r) => {
    const n = G.npcs.find((q) => q.res === r);
    if (n && n.customer) return '在小馆吃饭';
    if (n && n.soak) return '在温泉馆泡着';
    const boat = G.Crew.status(s, r, n);
    if (boat) return boat;
    if (n && n.inside) return '在家休息';
    const clock = s.clock;
    if (r.job === 'chef' || r.job === 'waiter') {
      const chef = r.job === 'chef';
      return s.open || G.customers.some((c) => c.state !== 'leave') ? (chef ? '在灶台忙着' : '在店里招呼客人') : chef && G.Hours.due(s) ? '在灶台备菜' : chef && G.Crew.cooks(s) ? '替海上的灯备着晚饭' : '等小馆开门';
    }
    const def = r.job && G.JOBS[r.job];
    const n0 = R.bag(r);
    if (r.job === 'builder' && !s.sites.length) return '等着开工，没工地不要工钱';
    if (n && n.haul && n0) return r.job === 'fisher' && G.Auto.room(s) <= 0 ? `鱼够多了，背着 ${n0} 条等着放` : `背着 ${n0} 件往回送`;
    if (def) {
      if (clock < def.from) return `${Math.floor(def.from)} 点${def.from % 1 ? '半' : ''}上工`;
      if (clock >= def.to) return '收工了';
      if (r.job === 'builder') return `在给${G.buildingName((n && n.works) || s.sites[0].id)}敲敲打打`;
      if (r.job === 'bather') return G.Bath.coming(s) < 0 ? '这会儿没客人，晚点再开汤' : n && n.tub ? `在照看${n.tub.def.name}` : '在池边候着';
      if (r.job === 'page') return G.Inn.todo(s).length ? '在楼上忙着' : '在二楼楼梯口候着';
      if (r.job === 'farmer') return n && G.Birds.by === n ? '赶麻雀去了' : n && n.cell >= 0 ? '在地里忙着' : '在田头看着，这会儿没活';
      return (r.job !== 'fisher' ? '在砍柴采石' : plenty(s, r) ? '鱼够多了，在水边歇着' : '在水边抓鱼') + (n0 ? `，手上有 ${n0} 件` : '');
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
  R.go = go; R.there = there;      // 船工走路也用这两样，见 crew.js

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
    const meals = G.Hours.of(s);
    for (let i = 0; i < meals.length; i++) {
      const { from, to } = meals[i];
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

  /** 这个时候在这片水里，手上的渔具对付得了哪些鱼。lv 是渔夫的手艺：机灵的鱼，手艺到了才抓得住。 */
  R.fisherPool = (s, water, clock, lv) => {
    const tool = G.tool(s);
    const zones = water === 'river' ? ['river_shallow', 'river_deep']
      : s.buildings.pier >= 2 ? ['sea_shallow', 'sea_deep', 'sea_far'] : ['sea_shallow', 'sea_deep'];
    return Object.keys(G.FISH).filter((id) => {
      const f = G.FISH[id];
      if (f.still || f.wily > (lv || 1)) return false;
      if (!f.zones.some((z) => zones.includes(z))) return false;
      if (clock < f.from || clock >= f.to) return false;
      return tool.hand ? f.hand > 0 : f.tier <= tool.tier;
    });
  };

  /** 背着东西的，该往回送就送：背满 full 件、出来够久了、客人正等着手上这种，就走一趟。正在送返回 true。 */
  function haul(n, dt, s, full) {
    const r = n.res, a = n.actor, load = r.load, size = G.sum(load);
    n.out += dt;
    if (!size) { n.haul = false; return false; }
    n.think -= dt;
    if (!n.haul) {
      if (size < full && n.out < BAG_TIME) {
        if (n.think > 0) return false;
        n.think = RETRY;
        const lack = G.Auto.lacking(s);
        if (!Object.keys(load).some((it) => lack[it])) return false;
      }
      n.haul = true;
      n.think = 0;
      a.carry = Object.keys(load).sort((x, y) => load[y] - load[x])[0];
    }
    go(n, map.spots.drop);
    if (!there(n, dt)) return true;
    a.dir = 'up';
    if (n.think > 0) return true;
    n.think = RETRY;
    const got = R.unload(s, r);
    if (G.sum(got)) {
      a.act = { type: 'grab', t: 0, dur: 0.3 };
      G.bus.emit('resident:haul', { resident: r, got, x: a.x, y: a.y });
    }
    if (!G.sum(load)) { n.haul = false; n.out = 0; n.water = ''; n.dest = null; a.carry = null; }
    return true;
  }
  const load1 = (r, it, n) => { const load = r.load || (r.load = {}); load[it] = (load[it] || 0) + n; };
  /** 渔夫们背着的，按种类加起来：几个人别都去抓同一种。 */
  function inBags(s) {
    const out = {};
    for (const r of s.residents) for (const it of Object.keys(r.load || {})) out[it] = (out[it] || 0) + r.load[it];
    return out;
  }

  /** 哪样缺去哪抓：码头修到头以后，海里河里一起比。 */
  function water(s, clock, lv) {
    const river = R.fisherPool(s, 'river', clock, lv), sea = map.spots.fisherPier && s.buildings.pier >= 2 ? R.fisherPool(s, 'sea', clock, lv) : [];
    if (!sea.length || !river.length) return sea.length ? 'sea' : 'river';
    return sea.includes(G.Auto.pick(s, river.concat(sea), inBags(s))) ? 'sea' : 'river';
  }

  function fisher(n, dt, s, clock) {
    if (haul(n, dt, s, FISHER_BAG)) return;
    if (!n.water) n.water = water(s, clock, skill(n.res));
    const idx = Math.max(0, s.residents.filter((r) => r.job === 'fisher').indexOf(n.res));
    const pier = map.spots.fisherPier, sea = n.water === 'sea' && !!pier;
    const river = map.spots.fisherRiver;
    const spot = sea ? { x: pier.x - (idx % 2), y: pier.y - Math.floor(idx / 2) } : river[idx % river.length];
    go(n, spot === river[1] && G.Events.soon(s) ? { x: spot.x + 1, y: spot.y - 1 } : spot);        // 稀客快来了：好位置让给老板娘
    if (!there(n, dt)) return;
    n.actor.dir = sea ? 'down' : 'left';
    n.acc += (R.fishRate(s, n.res) * dt) / G.SEC_PER_HOUR;
    if (n.acc < 1) return;
    n.acc -= 1;
    const bags = inBags(s), sp = G.Auto.pick(s, R.fisherPool(s, sea ? 'sea' : 'river', clock, skill(n.res)), bags);
    // 这会儿这片水里没鱼、样样都备够了：看看另一片。没地方放了也歇着，只替等着的客人抓
    const held = bags[sp] || 0, want = sp && ((G.Auto.need(s, sp) > held && G.Auto.room(s) > G.sum(bags)) || G.Auto.lacking(s)[sp] > held);
    if (!want) { n.water = ''; return; }
    load1(n.res, sp, 1);
    n.actor.act = { type: 'grab', t: 0, dur: 0.3 };
    G.bus.emit('resident:fish', { resident: n.res, sp, x: n.actor.x, y: n.actor.y });
  }

  // ---------- 厨师 ----------

  /** 没有单子的时候，每种菜在出餐台上备几份。 */
  R.stockTarget = (s) => 2 + Math.floor(G.tableCount(s) / 2);

  /**
   * 厨师看一眼：有空灶眼时，先照单做最急的；没有单了再补货，主题菜在前，然后哪样最缺先补哪样，一样缺就先补贵的。
   * 邻镇的菜不拿来补货：那儿的鱼要自己跑一趟去叉，客人点了才动。
   * 听见锣围在门口的，排在客人的单后头，见 shop/hawk.js；再是海上的灯要的晚饭，见 places/crewnight.js；都没有了才补货。shut：打了烊，不用补货。
   * 返回下锅的菜，没得做返回 null。
   */
  R.chefCook = (s, shut) => {
    if (G.Cooking.pending(s) >= G.stoveDef(s).slots) return null;
    const know = (q) => G.Craft.taught(s, q), ticket = G.Orders.next(s, know);      // 没教过的留给老板娘
    if (ticket && G.Cooking.enqueue(s, ticket.id, 1)) return ticket.id;
    // 补货只用没被点走的料；货船要的、鱼宴要攒的，也不能动
    const plan = G.Orders.plan(s), { inv } = plan, keep = {}, hold = (more) => { for (const it of Object.keys(more)) keep[it] = (keep[it] || 0) + more[it]; };
    hold(G.Boat.reserve(s)); hold(G.Feast.reserve(s));
    const spare = (id) => Math.max(0, Math.floor(Math.min(...Object.entries(G.RECIPES[id].needs).map(([it, n]) => ((inv[it] || 0) - (keep[it] || 0)) / n))));      // 还够做几回
    const big = G.Bazaar.asked(s, spare);
    hold(G.Bazaar.reserve(s));                                                              // 大主顾那几份的料，只有做他那道才动
    const cry = G.Hawk.dish(s, plan, spare);
    if (cry && G.Cooking.enqueue(s, cry, 1)) return cry;
    const away = G.Crew.dish(s, plan, spare);
    if (away && G.Cooking.enqueue(s, away, 1)) { G.Crew.booked(s, away); return away; }
    if (shut) return null;
    if (big && G.Cooking.enqueue(s, big, 1)) return big;
    const have = (id) => (s.dishes[id] || 0) + G.Cooking.making(s, id);
    const target = R.stockTarget(s);
    const id = G.Orders.menu(s).filter((q) => !G.RECIPES[q].town && know(q) && have(q) < target && spare(q))
      .sort((a, b) => G.Feast.hot(s, b) - G.Feast.hot(s, a) || have(a) - have(b) || G.menuPrice(s, b) - G.menuPrice(s, a))[0];
    return id && G.Cooking.enqueue(s, id, 1) ? id : null;
  };

  function chef(n, dt, s) {
    go(n, map.restaurant.chefStand);
    if (!there(n, dt)) return;
    n.actor.dir = 'up';
    G.Cooking.update(s, dt * (COOK_SKILL * rank(n.res) + R.pace(s, n.res) - 1));        // 有好师傅守着，灶上熟得快
    const shut = !s.open && !G.Hours.due(s) && !G.Orders.next(s, (q) => G.Craft.taught(s, q));      // 开门前一个钟头先备几份；打了烊，只把客人点了的（他会做的）做完
    if (shut && !s.hawk.left && !G.Crew.cooks(s)) return;                                            // 门口还围着人、还有海上的灯等着吃饭
    n.think -= dt;
    if (n.think > 0) return;
    n.think = CHEF_THINK;
    const id = R.chefCook(s, shut);
    if (!id) return;
    const cook = book(s, n.res).cook;
    cook[id] = (cook[id] || 0) + 1;
  }

  // ---------- 服务员 ----------

  function waiterSpot(n, s) {
    const r = map.restaurant;
    const idx = Math.max(0, s.residents.filter((x) => x.job === 'waiter').indexOf(n.res));
    const y = r.oy + (s.buildings.inn ? 2 : 1);                      // 有楼梯了，别堵在楼梯口
    return [{ x: r.ox + 5, y }, { x: r.ox + 6, y }, { x: r.ox + 5, y: y + 1 }][idx % 3];
  }

  /** 另一只手端给谁：还没人管的那几位里最着急的。 */
  const nextOne = () => G.Restaurant.waiting().find((q) => !q.home) || null;

  function waiter(n, dt, s) {
    const a = n.actor;
    a.second = skill(n.res) >= TWO_HANDS ? nextOne : null;
    if (a.serve) {
      n.dest = null;
      const c = a.serve.customer;
      if (G.Restaurant.updateServe(a, map, dt) !== 'running') n.wait = 0.2;
      if (c.state === 'eat') book(s, n.res).serve++;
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
    if (workSites && workSites.of === map.objects) return workSites;
    const old = workSites;                               // 地图重排过：还在的照旧，不用再找一遍路
    workSites = { of: map.objects, tree: [], rock: [] };
    const home = map.spots.home;
    const near = (o) => G.dist(o.x, o.y, home.x, home.y);
    for (const kind of ['tree', 'rock']) {
      const list = map.objects.filter((o) => o.act === kind).sort((a, b) => near(a) - near(b));
      for (const o of list) {
        if (workSites[kind].length >= NEAR_SITES) break;
        const same = old && old[kind].find((q) => q.x === o.x && q.y === o.y);
        if (same) { workSites[kind].push(same); continue; }
        const stand = G.Map.standTile(map, o, center(home.x), center(home.y));
        if (stand && G.Path.find(map, home.x, home.y, stand.x, stand.y)) workSites[kind].push({ kind, x: o.x, y: o.y, stand });
      }
    }
    return workSites;
  }

  function laborer(n, dt, s) {
    if (haul(n, dt, s, LABORER_BAG)) return;
    // 早上先把菜园收了
    if (s.buildings.garden > 0 && s.garden.ripe) {
      const g = map.objects.find((o) => o.kind === 'plot' && o.id === 'garden');
      const stand = g && G.Map.standTile(map, g, n.actor.x, n.actor.y);
      if (stand) {
        n.site = null;
        go(n, stand);
        if (there(n, dt)) { const got = book(s, n.res).got; got.veg = (got.veg || 0) + G.Building.harvestGarden(s); }      // 从哪来的那一页记在菜园名下
        return;
      }
    }
    const all = sites();
    if (!n.site || n.stint <= 0 || !all[n.site.kind].includes(n.site)) {
      const bag = n.res.load || {};
      const want = s.wood + (bag.wood || 0) <= (s.stone + (bag.stone || 0)) * WOOD_PER_STONE ? 'tree' : 'rock';      // 哪样少干哪样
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
    // 砍树时出木头、敲石头时出石头；两样都干，平均下来就是每小时的定额
    const hours = (dt * R.laborRate(s, n.res)) / G.SEC_PER_HOUR;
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
      load1(n.res, key, k);
      G.bus.emit('resident:gather', { resident: n.res, kind: key, n: k, x: n.actor.x, y: n.actor.y });
    }
  }

  // ---------- 农人 ----------

  /** 地里照看着：熟了的收，空了的照旧种，干了的浇。两位各看各的；没活在田头站着。 */
  function farmer(n, dt, s) {
    const F = G.Farm, r = n.res, bird = G.Birds.call(s, n);
    if (bird) { shoo(n, dt, s, bird); return; }
    n.swing -= dt;
    if ((n.watch -= dt) > 0) return;
    if (n.cell < 0 || !F.todo(s, n.cell, r)) {
      if (n.swing > 0) return;
      n.swing = 0;
      n.cell = F.nearest(s, G.Actor.tileOf(n.actor), r, (i) => G.npcs.some((q) => q !== n && q.cell === i));
    }
    if (n.cell < 0) {
      n.swing = 1;
      go(n, { x: F.SIGN.x - 1 + s.residents.filter((q) => q.job === 'farmer').indexOf(r), y: F.SIGN.y + 1 });
      there(n, dt);
      return;
    }
    go(n, F.at(n.cell));
    if (!there(n, dt) || n.swing > 0) return;
    n.swing = TEND / ((1 + BY_SKILL * rank(r)) * R.pace(s, r));
    n.actor.act = { type: 'grab', t: 0, dur: 0.3 };
    F.work(s, n.cell, r);
  }

  /** 麻雀落下来了：丢下手里的活跑过去，到了跟前喊一声。 */
  function shoo(n, dt, s, b) {
    go(n, { x: Math.floor(b.x / TILE), y: Math.floor(b.y / TILE) });
    there(n, dt);
    if (!G.Birds.reach(n, b)) return;
    G.Actor.stop(n.actor);
    G.Actor.face(n.actor, b.x, b.y);
    n.actor.act = { type: 'shoo', t: 0, dur: 0.3 };
    n.dest = null;
    n.watch = WATCH;
    G.Birds.shoo(s, n);
  }

  // ---------- 工匠 ----------

  /** 去哪一处：手上这处没盖好就接着盖，不然去人手最少的那处。都没有是空串。 */
  function pickSite(n, s) {
    if (s.sites.some((c) => c.id === n.works)) return n.works;
    const hands = (id) => G.npcs.reduce((k, q) => k + (q !== n && q.res.job === 'builder' && q.works === id ? 1 : 0), 0);
    const next = s.sites.slice().sort((a, b) => hands(a.id) - hands(b.id))[0];
    n.dest = null;
    n.foot = next ? G.Building.foot(map, next.id, n.actor, hands(next.id)) : null;
    return next ? next.id : '';
  }
  function builder(n, dt, s) {
    n.works = pickSite(n, s);
    if (!n.foot) { wander(n, dt); return; }
    go(n, n.foot);
    if (!there(n, dt)) return;
    const { x, y } = n.foot.to;
    G.Actor.face(n.actor, x, y);
    n.swing -= dt;
    if (n.swing > 0) return;
    const w = book(s, n.res);
    w.hit = (w.hit || 0) + 1;
    n.swing = w.hit % TAPS ? TAP : REST;
    n.actor.act = { type: 'chop', t: 0, dur: 0.3 };
    G.bus.emit('site:hit', { id: n.works, resident: n.res, x, y });
  }

  // ---------- 每帧 ----------

  function step(n, dt, s, clock) {
    const r = n.res, a = n.actor;
    if (n.sea) return;                                                    // 在船上：归 crew.js 管
    if (working(s, r)) r.shift = r.job;
    a.speed = G.Actor.SPEED[r.job ? 'worker' : 'resident'];
    if (r.job) a.speed *= R.pace(s, r);
    if (r.job === 'waiter' || r.job === 'page') a.speed *= 1 + WALK_SKILL * rank(r);
    a.boost = G.Birds.by === n ? DASH + WALK_SKILL * rank(r) : G.Glow.active() ? GLOW_WALK : 1;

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
    G.Actor.update(a, a.floor === 2 && G.Inn.map ? G.Inn.map : map, dt);

    const page = r.job === 'page' && clock >= G.JOBS.page.from && clock < G.JOBS.page.to && G.Inn.map;
    if (page) { G.Inn.page(n, dt, s); return; }
    if (!G.Inn.off(n)) return;                                            // 收工了，先从楼上下来
    if (G.Crew.step(n, dt, s)) return;                                    // 去上船，或者正卸货
    if (G.Bath.mind(n, dt, s)) return;                                    // 汤倌上着工；帮手收了工，过桥去泡一池

    if (kitchen && (busy || clock < HOME_HOUR)) {
      if (r.job === 'chef') chef(n, dt, s); else waiter(n, dt, s);
      return;
    }
    const def = r.job ? G.JOBS[r.job] : null;
    if (def && def.from != null && clock >= def.to && haul(n, dt, s, 1)) return;             // 收工了，手上的先送回去
    if (def && def.from != null && clock >= def.from && clock < def.to) {
      if (r.job === 'fisher') fisher(n, dt, s, clock); else if (r.job === 'laborer') laborer(n, dt, s); else if (r.job === 'farmer') farmer(n, dt, s); else if (r.job === 'builder') builder(n, dt, s); else wander(n, dt);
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
