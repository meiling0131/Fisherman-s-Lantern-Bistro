// 营业：客流、桌位与排队、点菜、上菜、付钱、口碑。不依赖 DOM。
// 客人是运行时实体：G.customers。状态：
//   toSeat 走向座位 → decide 考虑 → wait 等菜（order 为空表示出餐台没货，还在等）→ eat 用餐 → leave 离开
//   toQueue 走向门口 → queue 排队（有空桌就入座）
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

  let map = null;
  let state = null;
  let nextId = 1;
  let seats = [];         // 桌号 -> 客人
  let line = [];          // 排队位 -> 客人
  const center = (t) => t * TILE + 8;

  R.init = (m, s) => {
    map = m; state = s;
    G.customers.length = 0;
    seats = []; line = [];
    nextId = 1;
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
    return base * (s.daily.weather === '晴天' ? 1.2 : 1) * G.fame(s) * (0.5 + s.rep / 100) * G.BUILDINGS.pier.crowd[s.buildings.pier];
  };

  /** 只从出餐台有现货的菜里选，权重是售价的平方根。没货返回 null。 */
  R.chooseDish = (s, guest) => {
    const ids = G.RECIPE_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
    if (!ids.length) return null;
    return G.weightedPick(ids, (id) => {
      const recipe = G.RECIPES[id];
      return Math.sqrt(recipe.price) * (s.daily.special === id ? 2 : 1) * (guest && guest.likes(recipe) ? 3 : 1);
    });
  };

  /** 一份菜的收入：售价含小馆加成，小费随上菜时剩余的耐心比例。 */
  R.payment = (s, id, frac) => {
    const base = G.RECIPES[id].price;
    return {
      price: G.menuPrice(s, id),
      tip: Math.round(base * G.CUSTOMER.tip * G.clamp(frac, 0, 1)),
    };
  };

  // ---------- 桌位与排队 ----------

  function freeTable() {
    const n = map.restaurant.tables.length;
    for (let i = 0; i < n; i++) if (!seats[i]) return i;
    return -1;
  }
  function freeSlot() {
    const n = Math.min(G.CUSTOMER.queueMax, map.restaurant.queue.length);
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
   * opts: { residentId, seed, from: {x,y}（出发的格子）, actor（居民用自己的身体来吃饭） }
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
    };
    G.customers.push(c);
    if (table >= 0) seat(c, table); else queueUp(c, slot);
    G.bus.emit('customer:arrive', { customer: c });
    return c;
  };

  // ---------- 客人的一生 ----------

  const guests = [
    { name: '渔夫阿舟', likes: r => r.tier === 1, wish: '来份家常菜吧', seed: 131 },
    { name: '行商小满', likes: r => r.needs.spice, wish: '今天有辣菜吗', seed: 524 },
    { name: '食客云姐', likes: r => r.tier >= 3, wish: '想尝尝高级菜', seed: 879 },
  ];

  function tryOrder(c, s) {
    c.checkT = RECHECK;
    const id = R.chooseDish(s, c.guest);
    if (!id) return;
    s.dishes[id]--;                       // 下单即预留
    c.order = id;
    c.fresh = s.daily.premium[id] > 0;
    if (c.fresh) s.daily.premium[id]--;
    G.bus.emit('customer:ordered', { customer: c, id });
  }

  function pay(c, s) {
    const p = c.paid;
    G.addCoins(s, p.price + p.tip, true);
    s.stats.tipsToday += p.tip;
    s.daily.sales[c.order] = (s.daily.sales[c.order] || 0) + 1;
    if (c.guest) s.regulars[c.guest.name] = (s.regulars[c.guest.name] || 0) + 1;
    s.stats.served++;
    s.stats.servedToday++;
    G.bus.emit('coins', { amount: p.price + p.tip, tip: p.tip, x: c.actor.x, y: c.actor.y, customer: c });
  }

  /** reason: 'done' 吃完了 | 'angry' 等菜等走了 | 'nothing' 没货可点 | 'noSeat' 排不到座 */
  function leave(c, s, reason) {
    if (c.state === 'wait' && c.order) s.dishes[c.order] = (s.dishes[c.order] || 0) + 1;   // 没吃上，退回出餐台
    if (c.state === 'wait' && c.fresh) s.daily.premium[c.order]++;
    if (c.table >= 0) { seats[c.table] = null; c.table = -1; }
    if (c.slot >= 0) { line[c.slot] = null; c.slot = -1; }
    if (reason !== 'done') {
      s.stats.lost++;
      s.stats.lostToday++;
      G.addRep(s, G.REP[reason]);
    }
    c.server = null;
    c.carried = false;
    c.state = 'leave';
    G.bus.emit('customer:left', { customer: c, reason });
    if (c.ownActor) walk(c, G.pick(map.spots.spawn));
  }

  /** 推进一位客人；返回 true 表示已经离开地图。 */
  function step(c, dt, s) {
    G.Actor.update(c.actor, map, dt);
    switch (c.state) {
      case 'toQueue':
        if (arrived(c, dt)) { c.state = 'queue'; c.patience = c.patienceMax = G.CUSTOMER.patienceQueue; c.actor.dir = 'up'; }
        break;
      case 'queue':
        c.patience -= dt;
        if (c.patience <= 0) leave(c, s, 'noSeat');
        break;
      case 'toSeat':
        if (arrived(c, dt)) { c.state = 'decide'; c.t = G.CUSTOMER.decide; c.actor.dir = 'down'; }
        break;
      case 'decide':
        c.t -= dt;
        if (c.t <= 1e-9) {
          c.state = 'wait';
          if (c.guest) G.bus.emit('guest:hello', { customer: c, again: !!s.regulars[c.guest.name] });
          c.patience = c.patienceMax = c.kind === 'resident' ? G.CUSTOMER.patienceResident : G.CUSTOMER.patienceTraveler;
          tryOrder(c, s);
        }
        break;
      case 'wait':
        if (!c.order) { c.checkT -= dt; if (c.checkT <= 0) tryOrder(c, s); }
        if (!c.carried) {
          c.patience -= dt;
          if (c.patience <= 1e-9) leave(c, s, c.order ? 'angry' : 'nothing');
        }
        break;
      case 'eat':
        c.t -= dt;
        if (c.t <= 1e-9) { pay(c, s); leave(c, s, 'done'); }
        break;
      case 'leave':
        if (!c.ownActor) return true;          // 居民吃完就地回归自己的生活
        if (arrived(c, dt)) return true;
        break;
    }
    return false;
  }

  R.update = (dt, ctx) => {
    const s = ctx.state;
    state = s;
    const first = G.QUESTS[s.quest.index]?.id === 'serve3' && !s.stats.served && !G.customers.length && Object.values(s.dishes).some(n => n > 0);
    if (s.open && (first || G.random() < (R.arrivalRate(s, s.clock) * dt) / G.SEC_PER_HOUR)) {
      const guest = nextId % 4 === 1 ? guests[(s.day - 1 + Math.floor(nextId / 4)) % guests.length] : null;
      const c = R.spawn('traveler', { seed: guest?.seed, from: first ? map.restaurant.door[0] : undefined });
      if (c && guest) c.guest = guest;
    }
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

  /** 像素点上等菜的客人：身体、头顶气泡、面前的桌子都算。 */
  R.pick = (x, y, assigned = false) => {
    let best = null, bestD = Infinity;
    for (const c of G.customers) {
      if (c.state !== 'wait' || !c.order || (!assigned && c.server)) continue;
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
    actor.serve = { customer: c, phase: 'pickup', dest: pk, stuck: 0 };
    return true;
  };

  /** 放下这一单（菜放回出餐台，客人可以被别人接手）。 */
  R.cancelServe = (actor) => {
    const sv = actor.serve;
    actor.serve = null;
    actor.carry = null;
    if (!sv) return;
    const c = sv.customer;
    if (c.server === actor) { c.server = null; c.carried = false; }
  };

  /** 推进上菜。返回 'running' | 'done' | 'failed'。走路由调用方负责（G.Actor.update）。 */
  R.updateServe = (actor, m, dt) => {
    const sv = actor.serve;
    if (!sv) return 'failed';
    const c = sv.customer;
    if (c.state !== 'wait' || c.server !== actor) {
      actor.serve = null;
      actor.carry = null;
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
      actor.carry = c.order;
      c.carried = true;
      sv.phase = 'deliver';
      sv.dest = m.restaurant.tables[c.table].serve;
      sv.stuck = 0;
      G.bus.emit('serve:pickup', { actor, id: c.order });
      G.Actor.goTo(actor, m, sv.dest.x, sv.dest.y);
      return 'running';
    }
    // 送到了
    actor.serve = null;
    actor.carry = null;
    G.Actor.face(actor, c.actor.x, c.actor.y + TILE);
    const frac = G.clamp(c.patience / c.patienceMax, 0, 1);
    c.paid = R.payment(state, c.order, frac);
    if (c.fresh) c.paid.tip += Math.ceil(G.RECIPES[c.order].price * 0.1);
    if (c.guest && c.guest.likes(G.RECIPES[c.order])) c.paid.tip += 5;
    G.addRep(state, G.REP.served + (frac > 0.5 ? G.REP.fast : 0));
    c.state = 'eat';
    c.t = G.CUSTOMER.eat;
    c.server = null;
    c.carried = false;
    G.bus.emit('customer:served', { customer: c, id: c.order, fast: frac > 0.5, actor });
    return 'done';
  };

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
      if (c.state === 'eat') pay(c, s);
      else if (c.state === 'wait' && c.order) s.dishes[c.order] = (s.dishes[c.order] || 0) + 1;
      if (c.state === 'wait' && c.fresh) s.daily.premium[c.order]++;
      if (c.server) { c.server.serve = null; c.server.carry = null; }
      c.state = 'gone';
    }
    G.customers.length = 0;
    seats = []; line = [];
  };
})(globalThis.G = globalThis.G || {});
