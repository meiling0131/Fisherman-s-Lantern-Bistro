// 营业：客流、桌位与排队、点菜、上菜、付钱、口碑。不依赖 DOM。
// 客人是运行时实体：G.customers。状态：
//   toSeat 走向座位 → decide 考虑 → wait 等菜（order 为空表示出餐台没货，还在等）→ eat 用餐 → leave 离开
//   toQueue 走向门口 → queue 排队（有空桌就入座）
// 与众不同的客人：
//   wish 点名要一道店里没有的菜（菜做好才有 order，那之后 special 仍为真，付双倍）
//   mood 'rush' 急性子 | 'big' 大胃王（more 是还要几道） | 'critic' 美食家
//   easy 没招待到也不扣口碑（点名的、渔火时刻里涌来的）
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const R = (G.Restaurant = {});
  G.customers = [];

  const STUCK = 8;        // 走不动超过这么久，直接挪到目的地，免得卡死
  const RECHECK = 1;      // 没货时多久再看一眼出餐台（秒）
  const PICK_X = 12;      // 点客人的容差：左右
  const PICK_UP = 50;     //               头顶的气泡
  const PICK_DOWN = 22;   //               面前的桌子
  const FINE = 1.3;       // 完美的菜卖几倍价
  const CRITIC = 2;       // 美食家吃到完美的菜付几倍价
  const WISH_FROM = 5;    // 接待满这么多位以后才有人点名，第一次必来
  const WISH_CHANCE = 0.2;
  const WISH_WAIT = 90;   // 点名的客人愿意等多久（秒）
  const WISH_KEEP = 30;   // 菜做好以后，至少再等这么久
  const RUSH_WAIT = 20;   // 急性子
  const GLOW_FAST = 3;    // 渔火时刻里，想得快、吃得快的倍数
  const GLOW_EVERY = 1.3; // 渔火时刻里，每隔几秒来一位
  const GLOW_LINE = 5;    //               排队最多几人
  const GLOW_WALK = 1.7;  //               客人走路快几成
  const PLAIN = 0.25;     // 大锅菜只兜底：台上有别的菜时，被点到的机会打几折

  let map = null;
  let state = null;
  let nextId = 1;
  let seats = [];         // 桌号 -> 客人
  let line = [];          // 排队位 -> 客人
  let nextGlow = 0;       // 渔火时刻里，下一位还有几秒到
  const center = (t) => t * TILE + 8;

  R.init = (m, s) => {
    map = m; state = s;
    G.customers.length = 0;
    seats = []; line = [];
    nextId = 1;
    nextGlow = 0;
  };

  R.setOpen = (s, open) => {
    if (s.open === !!open) return;
    s.open = !!open;
    G.bus.emit('open:changed', { open: s.open });
  };

  // ---------- 规则 ----------

  /** 每游戏小时来多少旅客。 */
  R.arrivalRate = (s, clock) => {
    let base = 0;
    for (const [from, to, n] of G.CUSTOMER.rates) if (clock >= from && clock < to) base = n;
    if (G.card(s) === 'night' && clock >= 17) base *= 1.7;
    if (G.Feast.phase(s) === 'day') base *= G.Feast.CROWD;
    return base * R.appeal(s) * (s.daily.weather === '晴天' ? 1.2 : 1) * G.fame(s) * (0.5 + s.rep / 100) * G.BUILDINGS.pier.crowd[s.buildings.pier];
  };

  /** 香味招客：出餐台空着时客人少来，每多一种菜多一成，最多五成；摆着招牌菜再多些。 */
  R.appeal = (s) => {
    const kinds = G.DISH_ORDER.filter((id) => s.dishes[id] > 0).length;
    if (!kinds) return G.Cooking.pending(s) || s.pot.n ? 1 : 0.3;
    return 1 + 0.1 * Math.min(5, kinds - 1) + G.Craft.draw(s);
  };

  /** 只从出餐台有现货的菜里选，权重是售价的平方根，大锅菜没人抢。没货返回 null。 */
  R.chooseDish = (s, c) => {
    let ids = G.DISH_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
    if (!ids.length) return null;
    if (c && c.mood === 'critic') {                      // 美食家专挑完美的
      const best = ids.filter((id) => s.fine[id] > 0);
      if (best.length) ids = best;
    }
    const guest = c && c.guest;
    return G.weightedPick(ids, (id) => {
      const recipe = G.RECIPES[id];
      return Math.sqrt(recipe.price) * (G.serves(id) > 1 ? PLAIN : 1) * (s.daily.special === id ? 2 : 1) * (G.Feast.hot(s, id) ? G.Feast.LIKE : 1) * (guest && guest.likes(recipe) ? 3 : 1);
    });
  };

  /** 客人能点名要的菜：会做、没现货，而且材料在手，或者这会儿抓得到、买得起。大锅菜没人专门点。 */
  R.wishable = (s) => G.RECIPE_ORDER.filter((id) => {
    if (!G.Cooking.unlocked(s, id) || s.dishes[id] > 0 || G.serves(id) > 1) return false;
    const needs = G.RECIPES[id].needs;
    let cost = 0;
    for (const it of Object.keys(needs)) {
      const lack = needs[it] - (s.inv[it] || 0);
      if (lack <= 0) continue;
      if (G.ITEMS[it].kind !== 'fish') cost += lack * G.Building.price(s, it);
      else if (!G.Fishing.catchable(s, it)) return false;
    }
    return cost <= s.coins;
  });

  /** 新来的旅客是哪一种；普通客人返回空串。 */
  R.pickMood = (s) => {
    let r = G.random();
    for (const id of Object.keys(G.MOODS)) {
      const m = G.MOODS[id];
      const p = id === 'critic' && G.card(s) === 'critic' ? 0.4 : s.stats.served >= m.from ? m.chance : 0;
      if (r < p) return id;
      r -= p;
    }
    return '';
  };

  /** 客人的耐心：迎客茶、趴在店里的猫都让人更愿意等。 */
  const patienceOf = (s, base) => base * (G.has(s, 'tea') ? 1.3 : 1) * (s.cat.home ? 1.1 : 1);
  function setPatience(c, s, base) { c.patience = c.patienceMax = patienceOf(s, base); }
  const waitOf = (c) => (c.mood === 'rush' ? RUSH_WAIT : c.kind === 'resident' ? G.CUSTOMER.patienceResident : G.CUSTOMER.patienceTraveler);

  /** 一份菜的收入：售价含小馆加成，小费随上菜时剩余的耐心比例。 */
  R.payment = (s, id, frac) => {
    const base = G.RECIPES[id].price;
    return {
      price: G.menuPrice(s, id),
      tip: Math.round(base * G.CUSTOMER.tip * G.clamp(frac, 0, 1)),
    };
  };

  /** 这位客人这一单付多少：成色、点名、脾气、锦囊、渔火都算进去。bonus 是连上多得的小费。 */
  function bill(s, c, frac, bonus) {
    const recipe = G.RECIPES[c.order];
    const p = R.payment(s, c.order, frac);
    let k = !c.fine ? 1 : c.mood === 'critic' ? CRITIC : FINE;
    if (c.special) k *= (G.has(s, 'wish') ? 3 : 2) + (G.card(s) === 'wish' ? 1 : 0);
    let tip = p.tip * (c.mood === 'rush' ? 3 : 1) + bonus;
    if (c.fresh) tip += Math.ceil(recipe.price * (G.has(s, 'fresh') ? 0.3 : 0.1));
    if (c.guest && c.guest.likes(recipe)) tip += 5;
    if (G.has(s, 'night') && s.clock >= 18) tip *= 2;
    return { price: Math.round(p.price * k) * (G.Glow.active() ? 2 : 1), tip };
  }

  // ---------- 桌位与排队 ----------

  function freeTable() {
    const n = map.restaurant.tables.length;
    for (let i = 0; i < n; i++) if (!seats[i]) return i;
    return -1;
  }
  function freeSlot() {
    const n = Math.min(G.Glow.active() ? GLOW_LINE : G.CUSTOMER.queueMax, map.restaurant.queue.length);
    for (let i = 0; i < n; i++) if (!line[i]) return i;
    return -1;
  }
  function firstInLine() {
    let best = null;
    for (const c of line) if (c && (!best || c.id < best.id)) best = c;
    return best;
  }

  function walk(c, t) {
    c.dest = t;
    c.stuck = 0;
    if (!G.Actor.goTo(c.actor, map, t.x, t.y)) G.Actor.place(c.actor, t.x, t.y);
  }
  /** 到目的地了吗。走不动时隔一会儿重新找路，实在不行就直接挪过去。 */
  function arrived(c, dt) {
    const a = c.actor, t = c.dest;
    if (a.moving) return false;
    if (Math.floor(a.x / TILE) === t.x && Math.floor(a.y / TILE) === t.y) return true;
    const before = Math.floor(c.stuck);
    c.stuck += dt;
    if (c.stuck > STUCK) { G.Actor.place(a, t.x, t.y); return true; }
    if (Math.floor(c.stuck) !== before) G.Actor.goTo(a, map, t.x, t.y);      // 每秒重新找一次路
    return false;
  }

  function seat(c, i) {
    if (c.slot >= 0) { line[c.slot] = null; c.slot = -1; }
    seats[i] = c;
    c.table = i;
    c.state = 'toSeat';
    walk(c, map.restaurant.tables[i].chair);
  }
  function queueUp(c, slot) {
    line[slot] = c;
    c.slot = slot;
    c.state = 'toQueue';
    walk(c, map.restaurant.queue[slot]);
  }

  /**
   * 来一位客人。有空桌直接入座，否则排队；队伍也满了就不来了（返回 null）。
   * opts: { residentId, seed, from: {x,y}（出发的格子）, actor（居民用自己的身体来吃饭）, mood, easy, guest }
   */
  R.spawn = (kind, opts) => {
    const o = opts || {};
    const table = freeTable();
    const slot = table < 0 ? freeSlot() : -1;
    if (table < 0 && slot < 0) return null;
    const from = o.from || G.pick(map.spots.spawn);
    const c = {
      id: nextId++,
      kind: kind || 'traveler',
      residentId: o.residentId == null ? null : o.residentId,
      seed: o.seed == null ? G.randInt(1, 999999) : o.seed,
      actor: o.actor || G.Actor.create('customer', center(from.x), center(from.y)),
      ownActor: !o.actor,
      state: '', table: -1, slot: -1,
      order: null, patience: 0, patienceMax: 0,
      t: 0, checkT: 0, stuck: 0, dest: null,
      server: null, carried: false, paid: null,
      guest: o.guest || null,
      mood: o.mood || '', more: o.mood === 'big' ? 2 : 0, ate: 0,
      wish: '', special: false, easy: !!o.easy,
      fresh: false, fine: false, fast: false,
    };
    G.customers.push(c);
    if (table >= 0) seat(c, table); else queueUp(c, slot);
    G.bus.emit('customer:arrive', { customer: c });
    return c;
  };

  // ---------- 客人的一生 ----------

  /** 预留一份菜给这位客人。完美的、当天鲜鱼做的先端出去。 */
  function reserve(c, s, id) {
    s.dishes[id]--;
    c.order = id;
    c.fresh = s.daily.premium[id] > 0;
    if (c.fresh) s.daily.premium[id]--;
    c.fine = s.fine[id] > 0;
    if (c.fine) s.fine[id]--;
    if (c.wish) c.patience = Math.max(c.patience, WISH_KEEP);
    G.bus.emit('customer:ordered', { customer: c, id });
  }
  /** 没吃上：连同成色一起退回出餐台。 */
  function giveBack(c, s) {
    if (c.state !== 'wait' || !c.order) return;
    s.dishes[c.order] = (s.dishes[c.order] || 0) + 1;
    if (c.fresh) s.daily.premium[c.order]++;
    if (c.fine) s.fine[c.order]++;
  }

  function tryOrder(c, s) {
    c.checkT = RECHECK;
    if (c.wish) { if (s.dishes[c.wish] > 0) reserve(c, s, c.wish); return; }
    const id = R.chooseDish(s, c);
    if (id) reserve(c, s, id);
  }

  /** 坐下以后：要不要点名来一道店里没有的菜。 */
  function tryWish(c, s) {
    if (c.kind !== 'traveler' || c.guest || c.mood || c.easy || s.stats.served < WISH_FROM) return false;
    const chance = WISH_CHANCE * (G.card(s) === 'wish' ? 2.5 : 1);
    if (s.flags.wished && !G.chance(chance)) return false;
    if (G.customers.filter((q) => q.wish && q.state === 'wait').length >= (G.tableCount(s) >= 6 ? 2 : 1)) return false;
    const ids = R.wishable(s);
    if (!ids.length) return false;
    s.flags.wished = true;
    c.wish = G.weightedPick(ids, (id) => Math.sqrt(G.RECIPES[id].price));
    c.special = c.easy = true;
    setPatience(c, s, WISH_WAIT);
    G.bus.emit('wish:new', { customer: c, id: c.wish });
    return true;
  }

  /** 吃完一道：付钱。last 为真时这位客人算招待完了。 */
  function pay(c, s, last) {
    const p = c.paid;
    G.addCoins(s, p.price + p.tip, true);
    s.stats.tipsToday += p.tip;
    s.daily.sales[c.order] = (s.daily.sales[c.order] || 0) + 1;
    G.Feast.check(s);
    c.ate++;
    if (last) count(c, s);
    G.bus.emit('coins', { amount: p.price + p.tip, tip: p.tip, x: c.actor.x, y: c.actor.y, customer: c });
  }
  function count(c, s) {
    if (c.guest) s.regulars[c.guest.name] = (s.regulars[c.guest.name] || 0) + 1;
    s.stats.served++;
    s.stats.servedToday++;
  }

  /** 大胃王：抹抹嘴，再来一道。 */
  function orderAgain(c, s) {
    c.more--;
    c.state = 'wait';
    c.order = null; c.paid = null;
    setPatience(c, s, waitOf(c));
    tryOrder(c, s);
  }

  /** reason: 'done' 吃完了 | 'angry' 等菜等走了 | 'nothing' 没货可点 | 'noSeat' 排不到座 | 'wish' 点名的没等到 */
  function leave(c, s, reason) {
    giveBack(c, s);
    if (c.table >= 0) { seats[c.table] = null; c.table = -1; }
    if (c.slot >= 0) { line[c.slot] = null; c.slot = -1; }
    // 排不到座不怪你；点名的、渔火里涌来的，没招待到也没关系
    if ((reason === 'angry' || reason === 'nothing') && !c.easy) {
      s.stats.lost++;
      s.stats.lostToday++;
      G.addRep(s, c.mood === 'rush' ? G.REP.rush : G.REP[reason]);
      G.Glow.miss();
    }
    c.server = null;
    c.carried = false;
    c.state = 'leave';
    G.bus.emit('customer:left', { customer: c, reason });
    if (c.ownActor) walk(c, G.pick(map.spots.spawn));
  }
  /** 等菜等到没耐心了。大胃王吃过一道就算满意地走。 */
  function giveUp(c, s) {
    if (c.ate) { count(c, s); leave(c, s, 'done'); }
    else leave(c, s, c.wish ? 'wish' : c.order ? 'angry' : 'nothing');
  }

  /** 推进一位客人；返回 true 表示已经离开地图。 */
  function step(c, dt, s) {
    const glow = G.Glow.active();
    if (c.ownActor) c.actor.boost = glow ? GLOW_WALK : 1;
    G.Actor.update(c.actor, map, dt);
    switch (c.state) {
      case 'toQueue':
        if (arrived(c, dt)) { c.state = 'queue'; setPatience(c, s, G.CUSTOMER.patienceQueue); c.actor.dir = 'up'; }
        break;
      case 'queue':
        if (!glow) c.patience -= dt;
        if (c.patience <= 0) leave(c, s, 'noSeat');
        break;
      case 'toSeat':
        if (arrived(c, dt)) { c.state = 'decide'; c.t = G.CUSTOMER.decide; c.actor.dir = 'down'; }
        break;
      case 'decide':
        c.t -= dt * (glow ? GLOW_FAST : 1);
        if (c.t <= 1e-9) {
          c.state = 'wait';
          if (c.guest) G.bus.emit('guest:hello', { customer: c, again: !!s.regulars[c.guest.name] });
          if (tryWish(c, s)) break;
          setPatience(c, s, waitOf(c));
          tryOrder(c, s);
        }
        break;
      case 'wait':
        if (!c.order) { c.checkT -= dt; if (c.checkT <= 0) tryOrder(c, s); }
        if (!c.carried && !glow) {
          c.patience -= dt;
          if (c.patience <= 1e-9) giveUp(c, s);
        }
        break;
      case 'eat':
        c.t -= dt * (glow ? GLOW_FAST : 1);
        if (c.t <= 1e-9) {
          const last = c.more <= 0;
          pay(c, s, last);
          if (last) leave(c, s, 'done'); else orderAgain(c, s);
        }
        break;
      case 'leave':
        if (!c.ownActor) return true;          // 居民吃完就地回归自己的生活
        if (arrived(c, dt)) return true;
        break;
    }
    return false;
  }

  /** 每四位旅客里有一位是熟客，三位轮着来；人还在店里就换成普通旅客。 */
  function nextRegular(s) {
    if (nextId % 4 !== 1) return null;
    const g = G.REGULARS[(s.day - 1 + Math.floor(nextId / 4)) % G.REGULARS.length];
    return G.customers.some((c) => c.guest === g) ? null : g;
  }

  /** 按客流来人。 */
  function arrive(dt, s) {
    if (!s.open) return;
    if (G.Glow.active()) {
      nextGlow -= dt;
      if (nextGlow > 0) return;
      nextGlow = GLOW_EVERY;
      R.spawn('traveler', { from: G.pick(map.spots.near), easy: true });
      return;
    }
    nextGlow = 0;
    // 头一天上午，有菜、店里又没人：门口马上来一位，别让新手干等
    const soon = s.day === 1 && s.clock < G.CUSTOMER.soonUntil && Object.values(s.dishes).some((n) => n > 0) && G.customers.every((c) => c.state === 'leave');
    if (!soon && G.random() >= (R.arrivalRate(s, s.clock) * dt) / G.SEC_PER_HOUR) return;
    const guest = nextRegular(s);
    const from = soon ? map.restaurant.door[0] : G.pick(map.spots.spawn);
    const c = R.spawn('traveler', { guest, seed: guest ? guest.seed : undefined, mood: guest ? '' : R.pickMood(s), from });
    if (c && !soon && G.has(s, 'friends') && G.chance(0.2)) R.spawn('traveler', { from });
  }

  R.update = (dt, ctx) => {
    const s = ctx.state;
    state = s;
    arrive(dt, s);
    // 点名的菜一做好就归他，别人抢不走
    for (const c of G.customers) if (c.wish && c.state === 'wait' && !c.order) tryOrder(c, s);
    for (;;) {
      const t = freeTable();
      const q = t >= 0 ? firstInLine() : null;
      if (!q) break;
      seat(q, t);
    }
    for (let i = 0; i < G.customers.length; i++) {
      if (step(G.customers[i], dt, s)) { G.customers.splice(i, 1); i--; }
    }
  };

  // ---------- 上菜（玩家和服务员共用） ----------

  /** 等着上菜、还没人认领的客人，最急的排前面。 */
  R.waiting = () => G.customers
    .filter((c) => c.state === 'wait' && c.order && !c.server)
    .sort((a, b) => a.patience - b.patience);

  /** 像素点上等菜的（或者点了名的）客人：身体、头顶气泡、面前的桌子都算。 */
  R.pick = (x, y, assigned = false) => {
    let best = null, bestD = Infinity;
    for (const c of G.customers) {
      if (c.state !== 'wait' || !(c.order || c.wish) || (!assigned && c.server)) continue;
      const dx = Math.abs(x - c.actor.x), dy = y - c.actor.y;
      if (dx > PICK_X || dy < -PICK_UP || dy > PICK_DOWN) continue;
      const d = Math.hypot(dx, Math.min(Math.abs(dy + 37), Math.abs(dy + 8), Math.abs(dy - 16)));
      if (d < bestD) { bestD = d; best = c; }
    }
    return best;
  };

  /** 认领一位客人并出发去取菜。已经有人认领、或客人还没下单时返回 false。 */
  R.startServe = (actor, c) => {
    if (!c || c.state !== 'wait' || !c.order || c.server) return false;
    if (actor.serve) R.cancelServe(actor);
    let pk = null, best = Infinity;
    for (const t of map.restaurant.pickup) {
      const d = G.dist(actor.x, actor.y, center(t.x), center(t.y));
      if (d < best) { best = d; pk = t; }
    }
    if (!G.Actor.goTo(actor, map, pk.x, pk.y)) return false;
    c.server = actor;
    actor.serve = { customer: c, next: null, phase: 'pickup', dest: pk, stuck: 0 };
    return true;
  };

  const release = (actor, c) => { if (c && c.server === actor) { c.server = null; c.carried = false; } };
  const ready = (actor, c) => !!c && c.state === 'wait' && c.server === actor;

  /** 端着菜往这位客人桌边走。 */
  function carryTo(actor, m, c) {
    const sv = actor.serve;
    actor.carry = c.order;
    actor.carry2 = sv.next ? sv.next.order : null;
    sv.customer = c;
    sv.phase = 'deliver';
    sv.dest = m.restaurant.tables[c.table].serve;
    sv.stuck = 0;
    G.Actor.goTo(actor, m, sv.dest.x, sv.dest.y);
  }

  /** 放下这一单（菜放回出餐台，客人可以被别人接手）。 */
  R.cancelServe = (actor) => {
    const sv = actor.serve;
    actor.serve = actor.carry = actor.carry2 = null;
    if (!sv) return;
    release(actor, sv.customer);
    release(actor, sv.next);
  };

  /** 推进上菜。返回 'running' | 'done' | 'failed'。走路由调用方负责（G.Actor.update）。 */
  R.updateServe = (actor, m, dt) => {
    const sv = actor.serve;
    if (!sv) return 'failed';
    const c = sv.customer;
    if (!ready(actor, c)) {
      const next = sv.next;
      sv.next = null;
      if (ready(actor, next)) { carryTo(actor, m, next); return 'running'; }
      R.cancelServe(actor);
      return 'failed';
    }
    if (actor.moving) return 'running';
    const tx = Math.floor(actor.x / TILE), ty = Math.floor(actor.y / TILE);
    if (tx !== sv.dest.x || ty !== sv.dest.y) {
      const before = Math.floor(sv.stuck);
      sv.stuck += dt;
      if (sv.stuck > STUCK) G.Actor.place(actor, sv.dest.x, sv.dest.y);
      else if (sv.stuck === dt || Math.floor(sv.stuck) !== before) G.Actor.goTo(actor, m, sv.dest.x, sv.dest.y);
      return 'running';
    }
    if (sv.phase === 'pickup') {
      c.carried = true;
      // 「双手端菜」：顺手把下一位的也端上（actor.second 由模拟层给）
      const next = actor.second ? actor.second(c) : null;
      if (next) { next.server = actor; next.carried = true; sv.next = next; }
      G.bus.emit('serve:pickup', { actor, id: c.order });
      carryTo(actor, m, c);
      return 'running';
    }
    deliver(actor, c);
    const next = sv.next;
    sv.next = null;
    if (ready(actor, next)) { carryTo(actor, m, next); return 'running'; }
    actor.serve = actor.carry = actor.carry2 = null;
    return 'done';
  };

  /** 菜上桌：算好这一单付多少，记口碑、连击和渔火。 */
  function deliver(actor, c) {
    const s = state;
    G.Actor.face(actor, c.actor.x, c.actor.y + TILE);
    const frac = G.clamp(c.patience / c.patienceMax, 0, 1);
    c.fast = frac > 0.5;
    c.helper = actor.kind !== 'player';
    const bonus = G.Glow.serve(s, c);
    c.paid = bill(s, c, frac, bonus);
    G.Glow.paid(c.paid.price + c.paid.tip);
    G.addRep(s, G.REP.served + (c.fast ? G.REP.fast : 0) + (c.mood === 'critic' && c.fine ? G.REP.critic : 0));
    c.state = 'eat';
    c.t = G.CUSTOMER.eat;
    c.server = null;
    c.carried = false;
    G.bus.emit('customer:served', { customer: c, id: c.order, fast: c.fast, bonus, actor });
  }

  // ---------- 存档与清场 ----------

  /** 已下单但还没吃上的菜（存档时要算回库存）。 */
  R.reservedCounts = () => {
    const out = {};
    for (const c of G.customers) if (c.state === 'wait' && c.order) out[c.order] = (out[c.order] || 0) + 1;
    return out;
  };

  /** 清场（日结时）：正在吃的照样付钱，没吃上的菜退回出餐台。 */
  R.clear = (s) => {
    for (const c of G.customers) {
      if (c.state === 'eat') pay(c, s, true);
      else if (c.state === 'wait') { giveBack(c, s); if (c.ate) count(c, s); }
      if (c.server) c.server.serve = c.server.carry = c.server.carry2 = null;
      c.state = 'gone';
    }
    G.customers.length = 0;
    seats = []; line = [];
  };
})(globalThis.G = globalThis.G || {});
