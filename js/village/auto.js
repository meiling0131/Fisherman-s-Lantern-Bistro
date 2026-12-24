// 自动渔机、伐木采石的机器和运输线：机器自己干活，鱼笼、机器里的东西顺着运输线自己回来。不依赖 DOM。
// state.auto = { box: { 机器: { 东西: 件数 } }, off: { 划掉不捞的鱼: 1 }, buy 要不要货郎专线 }
// 正在路上的 A.cargo、水道上漂着的菜 A.floats 是运行时的：到站才算进库，存档时路上的回原来的箱子。
(function (G) {
  'use strict';

  const A = (G.Auto = {});
  A.IDS = ['wheel', 'net', 'lumber', 'quarry'];  // 有箱子的机器
  A.cargo = [];                                  // { from 从哪来, load: { 东西: 件数 }, t 走了几秒, dur 一共几秒 }
  A.floats = [];                                 // { customer, id, at 一路的拐点, t, dur }

  A.KEEP = [0, 20, 40, 80, 140, 220];            // 机器一天的保养费（金币），按级数

  const FULL = 0.85;                             // 机器、渔夫最多把鱼篓装到几成，剩下的留给手抓的
  const ENOUGH = 60;                             // 一种鱼备到这么多条就够了：仓库再大也不多捞，空出来的地方是人的
  const BATCH = 0.1;                             // 满了腾地方，一回腾出几成：省得抓一条卖一条
  const POT_KEEP = 6;                            // 接上水槽以后，笼里留几条给老汤锅
  const RARE = { tuna: 0.3, trout: 0.3 };        // 稀罕的鱼，只备别的几成
  const LOOK = 0.3;                              // 没东西可送的时候，隔多久再看一眼（秒）
  const READY = 1.2;                             // 菜好了先等这么久：老板娘想自己端，来得及
  const LINKS = { trap: 1, wheel: 1, net: 2, garden: 2, lumber: 3, quarry: 3, shop: 4, table: 5 };      // 运输线几级接到哪
  const HILL = [[57.3, 13.2], [53.4, 18.6], [44.9, 19.4], [38.4, 18.8], [34.9, 16.6]];                   // 东山索道：伐木风车下山，过村口，到仓库

  /**
   * 一条条路线：at 是拐点（格），speed 每秒几格，gap 两趟隔几秒，load 一趟最多几件；cable 是索道，其余是竹水槽。
   * 画面照着 at 画水槽和缆绳；末尾那一点就是到站的地方。
   */
  A.ROUTES = {
    trap: { at: [[13.6, 12.9], [17.6, 11.2]], speed: 2.4, gap: 1.5, load: 1 },
    wheel: { at: [[17.1, 4.6], [17.6, 5.4], [17.6, 11.2]], speed: 2.4, gap: 1.5, load: 1 },
    net: { at: [[31.8, 28.3], [32.3, 23.7], [34.9, 16.6]], speed: 2.6, gap: 4, load: 5, cable: true },
    lumber: { at: HILL, speed: 2.6, gap: 4, load: 20, cable: true },
    quarry: { at: [[65.4, 13.2]].concat(HILL), speed: 2.6, gap: 4, load: 20, cable: true },
    shop: { at: [[38.4, 18.8], [34.9, 16.6]], speed: 1.6, gap: 3, load: 8, cable: true },
  };
  const long = (at) => at.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - at[i][0], p[1] - at[i][1]), 0);
  for (const r of Object.values(A.ROUTES)) r.dur = long(r.at) / r.speed;
  /** 沿着一串拐点走到 k（0–1）时在哪（格）；还有这一段走了几成 u、多长 len、朝哪边 (dx, dy)。 */
  A.along = (at, k) => {
    let left = long(at) * G.clamp(k, 0, 1);
    for (let i = 1; ; i++) {
      const [x0, y0] = at[i - 1], [x1, y1] = at[i], len = Math.hypot(x1 - x0, y1 - y0);
      if (left <= len || i === at.length - 1) {
        const u = len ? Math.min(1, left / len) : 1;
        return { x: G.lerp(x0, x1, u), y: G.lerp(y0, y1, u), u, len, dx: x1 - x0, dy: y1 - y0 };
      }
      left -= len;
    }
  };

  const put = (o, it, n) => { o[it] = (o[it] || 0) + n; };
  const isFish = (it) => G.ITEMS[it] && G.ITEMS[it].kind === 'fish';

  let acc = {}, wait = {};
  A.init = () => { acc = {}; wait = {}; A.cargo.length = A.floats.length = 0; };

  /** 记一笔：今天的东西从哪来。 */
  A.log = (s, from, n) => { if (n > 0) put(s.daily.log, from, n); };

  // ---------- 机器 ----------

  /** 箱子里有什么：{ 东西: 件数 }。 */
  A.box = (s, id) => s.auto.box[id] || (s.auto.box[id] = {});
  A.count = (s, id) => G.sum(A.box(s, id));
  const def = (id) => G.BUILDINGS[id];
  A.cap = (s, id) => def(id).cap[s.buildings[id]];
  /** 这台机器现在出得来哪几样（划掉的也算）。 */
  A.pool = (s, id) => [].concat(...def(id).gets.slice(0, s.buildings[id] + 1));
  /** 划掉、划回来：以后捞不捞这种鱼。返回现在是不是划掉了。 */
  A.toggle = (s, sp) => { if (s.auto.off[sp]) delete s.auto.off[sp]; else s.auto.off[sp] = 1; return !!s.auto.off[sp]; };

  /** 运输线接到这儿了没有。 */
  A.linked = (s, from) => s.buildings.line >= LINKS[from];

  // ---------- 备多少 ----------

  /** 自己会来的鱼有哪几种。 */
  function kinds(s) {
    const all = new Set(A.linked(s, 'trap') ? G.Trap.pool(s) : []);
    for (const id of A.IDS) if (s.buildings[id]) for (const it of A.pool(s, id)) if (isFish(it) && !s.auto.off[it]) all.add(it);
    return [...all];
  }
  /** 这种鱼备多少条：鱼篓的八成五，几种鱼分着装，够用就行；鱼宴要用的加倍，船要的、订桌要的另加。 */
  A.target = (s, sp) => {
    const share = kinds(s).reduce((n, it) => n + (RARE[it] || 1), 0) || 1;
    const n = Math.floor(Math.min((G.fishCap(s) * FULL) / share, ENOUGH) * (RARE[sp] || 1));
    return n * (G.Feast.wants(s, sp) ? 2 : 1) + (G.Boat.reserve(s)[sp] || 0) + (G.Booking.reserve(s)[sp] || 0);
  };
  const onRoad = (it) => A.cargo.reduce((n, c) => n + (c.load[it] || 0), 0);
  /** 自己来的鱼还收得下几条：只装到八成五，路上的也算。 */
  A.room = (s) => Math.floor(G.fishCap(s) * FULL) - G.fishCount(s) - A.cargo.reduce((n, c) => n + G.fishIn(c.load), 0);
  /** 已经有的，加上路上的。 */
  const have = (s, it) => (s.inv[it] || 0) + onRoad(it);
  /** 还差多少条（多了是负的）。 */
  A.need = (s, sp) => A.target(s, sp) - have(s, sp);
  /** 客人点了、料却不够的：{ 东西: 差几件 }。 */
  const lacking = A.lacking = (s) => {
    const out = {}, p = G.Orders.plan(s);
    for (const [c, at] of p.at) {
      if (at.stage !== 'lack') continue;
      const needs = c.want ? G.RECIPES[c.want].needs : { [c.hint]: 1 };
      for (const it of Object.keys(needs)) { const n = needs[it] - (p.inv[it] || 0); if (n > 0) put(out, it, n); }
    }
    return out;
  };
  /** 有多缺：客人等着的最急，其余看还差几成。 */
  function urgency(s, sp, lack, extra) {
    const goal = A.target(s, sp) || 1, n = have(s, sp) + (extra || 0);
    return (lack[sp] > onRoad(sp) + (extra || 0) ? 10 : 0) + (goal - n) / goal;
  }

  /** 这几种里最缺哪种；extra 是到手了还没进鱼篓的。 */
  A.pick = (s, pool, extra) => {
    if (pool.length < 2) return pool[0] || '';
    const lack = lacking(s), score = {};
    for (const it of pool) score[it] = urgency(s, it, lack, extra[it]) + G.random() * 0.04;
    return pool.slice().sort((a, b) => score[b] - score[a])[0];
  };
  /** 机器这一下捞什么；都划掉了返回空串。箱子里的也算有了。 */
  const choose = (s, id) => A.pick(s, A.pool(s, id).filter((it) => !s.auto.off[it]), A.box(s, id));
  /** 机器干 hours 个钟头。got 里攒着不够一件的零头。 */
  function work(s, id, hours, got) {
    const lv = s.buildings[id];
    if (!lv) return;
    got[id] = (got[id] || 0) + def(id).rate[lv] * hours * G.Cards.haul(s);
    while (got[id] >= 1) {
      const it = A.count(s, id) < A.cap(s, id) ? choose(s, id) : '';
      if (!it) { got[id] = 0; return; }                    // 满着、歇着的时候不攒时间
      got[id] -= 1;
      put(A.box(s, id), it, 1);
      G.bus.emit('auto:catch', { id, item: it });
    }
  }

  /**
   * 搬空箱子（没接运输线时，走过去点一下）。装不下的留在箱子里。
   * 返回 { got, left }；空箱子、鱼篓满着返回 null，什么都不动。
   */
  A.collect = (s, id) => {
    const box = A.box(s, id), got = {}, rest = {};
    A.fit(s, G.fishIn(box));
    for (const it of Object.keys(box)) {
      const n = store(s, it, box[it]);
      if (n) got[it] = n;
      if (box[it] > n) rest[it] = box[it] - n;
    }
    if (!G.sum(got)) return null;
    s.auto.box[id] = rest;
    A.log(s, id, G.sum(got));
    const r = { got, left: G.sum(rest) };
    G.bus.emit('auto:collect', Object.assign({ id }, r));
    return r;
  };
  /** 进库，返回实际装下几件。 */
  function store(s, it, n) {
    if (it === 'wood' || it === 'stone') { s[it] += n; return n; }
    return G.addItem(s, it, n);
  }

  // ---------- 腾地方 ----------

  /** 鱼篓满了，让大集把堆得最多的收走：大集开了张才有，背包里关得掉。 */
  A.clears = (s) => G.Bazaar.level(s) > 0 && s.auto.sell;
  /** 卖得掉的各有几条：鱼宴、货船、订桌要的留着；外头带回来的、金贵的一条不卖。 */
  function spare(s) {
    const keep = [G.Boat, G.Booking, G.Feast].map((m) => m.reserve(s)), out = {};
    for (const sp of Object.keys(s.inv)) {
      const d = G.FISH[sp], n = d && !d.town && d.tier < 3 ? keep.reduce((k, q) => k - (q[sp] || 0), s.inv[sp]) : 0;
      if (n > 0) out[sp] = n;
    }
    return out;
  }
  /**
   * 手上还有 n 条要放进去：放不下就腾地方，哪种堆得最多先卖哪种。机器和渔夫用不着，它们装到八成五就停。
   * 返回 { got: { 鱼: 条数 }, n, coins }；放得下、没得卖返回 null。
   */
  A.fit = (s, n) => {
    const cap = G.fishCap(s), over = G.fishCount(s) + n - cap;
    if (over <= 0 || !A.clears(s)) return null;
    const pile = spare(s), got = {}, day = s.daily.clear;
    for (let k = Math.max(over, Math.ceil(cap * BATCH)); k > 0; k--) {
      const sp = Object.keys(pile).sort((a, b) => pile[b] - pile[a])[0];
      if (!sp) break;
      put(got, sp, 1);
      if (!--pile[sp]) delete pile[sp];
    }
    const sum = G.sum(got);
    if (!sum) return null;
    const coins = Object.keys(got).reduce((c, sp) => c + G.Bazaar.sell(s, sp, got[sp], true).coins, 0), r = { got, n: sum, coins };
    day.times++; day.n += sum; day.coins += coins;
    G.bus.emit('store:clear', r);
    return r;
  };

  // ---------- 运输线 ----------

  const source = (s, from) => (from === 'trap' ? G.Trap.fish(s) : A.box(s, from));
  /** 从 from 那儿挑最缺的装一趟，最多 n 件；没得送返回 null。 */
  function pack(s, from, n) {
    const load = {}, lack = lacking(s);
    let spare = G.sum(source(s, from));
    if (from === 'trap' && s.pot.got && s.pot.line) spare -= POT_KEEP;
    let room = A.room(s);
    const kept = Math.ceil(G.fishCap(s) * (1 - FULL));          // 留给手抓的那一成半：客人正等着的，也能放进去
    const fits = (q) => !isFish(q) || (lack[q] > (load[q] || 0) ? room + kept > 0 : room > 0 && A.need(s, q) > (load[q] || 0));
    while (n-- > 0 && spare-- > 0) {
      const box = source(s, from);
      const it = Object.keys(box).filter((q) => box[q] > 0 && fits(q))
        .sort((a, b) => urgency(s, b, lack, load[b]) - urgency(s, a, lack, load[a]))[0];
      if (!it) break;
      if (from === 'trap') G.Trap.take(s, it); else if (--box[it] <= 0) delete box[it];
      put(load, it, 1);
      if (isFish(it)) room--;
    }
    return G.sum(load) ? load : null;
  }
  /** 货郎那边缺什么补什么：菜单上用得着、又快没了的配菜。返回这一趟的货；用不着返回 null。 */
  function order(s, n) {
    const menu = G.Orders.menu(s), goal = A.stock(s);
    for (const it of G.Building.shopList(s)) {
      if (!G.ITEMS[it]) continue;                                      // 木头、石头不送
      const lack = goal - have(s, it);
      if (lack < goal * 0.25 || !menu.some((id) => G.RECIPES[id].needs[it])) continue;
      const k = Math.min(n, lack, G.Building.shopMax(s, it));            // 限量的卖光了就跳过，看下一样
      if (k > 0) return { [it]: k };
    }
    return null;
  }
  /** 货郎专线：每样配菜备到几份。 */
  A.stock = (s) => 4 + 2 * G.tableCount(s);

  function arrive(s, c) {
    const got = {};
    for (const it of Object.keys(c.load)) {
      const n = c.from === 'shop' ? G.Building.shopBuy(s, it, c.load[it]) : store(s, it, c.load[it]);
      if (n) got[it] = n;
      if (c.from !== 'shop' && n < c.load[it]) back(s, c.from, it, c.load[it] - n);
    }
    if (c.from !== 'shop') A.log(s, c.from, G.sum(got));
    return got;
  }
  /** 装不下的、没到站的，放回原来的箱子。 */
  function back(s, from, it, n) { put(from === 'trap' ? s.trap.fish : s.auto.box[from] || (s.auto.box[from] = {}), it, n); }

  function ship(s, from, dt) {
    wait[from] = (wait[from] || 0) - dt;
    if (wait[from] > 0) return;
    const r = A.ROUTES[from], load = from === 'shop' ? s.auto.buy && order(s, r.load) : pack(s, from, r.load);
    wait[from] = load ? r.gap : LOOK;
    if (load) A.cargo.push({ from, load, t: 0, dur: r.dur });
  }

  /** 路上的一下子都到站（睡觉的时候）。 */
  A.settle = (s) => { for (const c of A.cargo.splice(0)) arrive(s, c); };
  /** 一天下来修机器，返回花了多少。钱不够的那架先欠着：不罚，也不停工。 */
  A.maintain = (s) => {
    let paid = 0;
    for (const id of A.IDS) {
      const n = A.KEEP[s.buildings[id]] || 0;
      if (!n || s.coins < n) continue;
      G.addCoins(s, -n, false);
      paid += n;
    }
    return paid;
  };
  /** 存档：路上的回箱子，货郎还没送到的不算买了。 */
  A.giveBack = (snap) => { for (const c of A.cargo) if (c.from !== 'shop') for (const it of Object.keys(c.load)) back(snap, c.from, it, c.load[it]); };

  // ---------- 曲水流觞 ----------

  /** 菜从出餐台漂到第 i 桌走哪条水道：绕着大堂的一圈，走近的那边。返回拐点（格）。 */
  A.stream = (r, i) => {
    const t = r.tables[i], x0 = r.ox + 0.4, x1 = r.ox + r.w - 0.4, up = r.oy + 2.5, low = r.oy + 5.5;
    const from = [r.ox + 4.5, r.oy + 1], tx = t.x + 0.5, ty = t.y + 0.4;
    const way = [from, [from[0], up]];
    if (t.y - r.oy < 3) return way.concat([[tx, up], [tx, ty]]);
    const side = from[0] - x0 + Math.abs(tx - x0) < x1 - from[0] + Math.abs(x1 - tx) ? x0 : x1;
    return way.concat([[side, up], [side, low], [tx, low], [tx, ty]]);
  };
  const DRIFT = 4.2;                             // 菜每秒漂几格
  const hand = { kind: 'stream', x: 0, y: 0, dir: 'down', serve: null, carry: null, carry2: null };      // 上菜的不是人，是水
  function drift(s, dt) {
    if (A.linked(s, 'table')) {
      for (const c of G.Restaurant.waiting()) {
        if (c.home || G.player.orders.includes(c)) continue;      // 阿舟那碗要亲手端
        c.idle = (c.idle || 0) + dt;
        if (c.idle < READY) continue;
        c.idle = 0;
        c.server = hand;
        c.carried = true;
        const at = A.stream(G.map.restaurant, c.table);
        A.floats.push({ customer: c, id: c.order, at, t: 0, dur: long(at) / DRIFT });
      }
    }
    for (let i = A.floats.length - 1; i >= 0; i--) {
      const f = A.floats[i], c = f.customer;
      f.t += dt;
      if (c.state !== 'wait' || c.server !== hand) A.floats.splice(i, 1);
      else if (f.t >= f.dur) { A.floats.splice(i, 1); G.Restaurant.deliver(hand, c); }
    }
  }

  // ---------- 每帧、每夜 ----------

  const LINES = ['trap', 'wheel', 'net', 'lumber', 'quarry'];
  A.update = (dt, s) => {
    for (const id of A.IDS) work(s, id, dt / G.SEC_PER_HOUR, acc);
    if (!s.buildings.line) return;
    for (const from of LINES) if (A.linked(s, from) && (from === 'trap' || s.buildings[from])) ship(s, from, dt);
    if (A.linked(s, 'shop')) ship(s, 'shop', dt);
    if (A.linked(s, 'garden') && s.garden.ripe && s.buildings.garden) G.Building.harvestGarden(s);
    for (let i = 0; i < A.cargo.length; i++) {
      const c = A.cargo[i];
      c.t += dt;
      if (c.t < c.dur) continue;
      A.cargo.splice(i--, 1);
      const got = arrive(s, c);
      if (G.sum(got)) G.bus.emit('auto:arrive', { from: c.from, got });
    }
    drift(s, dt);
  };

  /** 过了一夜（hours 个钟头）：机器没停，接了运输线的都进了库。 */
  A.overnight = (s, hours) => {
    const got = {}, STEPS = 12;
    const drain = () => {
      for (const from of LINES) {
        if (!A.linked(s, from) || (from !== 'trap' && !s.buildings[from])) continue;
        const n = def(from) && def(from).unit ? Infinity : 1;                 // 木头石头没上限，一趟搬完
        for (let load = pack(s, from, n); load; load = pack(s, from, n)) arrive(s, { from, load });
      }
    };
    for (let k = 0; k < STEPS; k++) {
      for (const id of A.IDS) work(s, id, hours / STEPS, got);
      if (s.buildings.line) drain();
    }
  };
})(globalThis.G = globalThis.G || {});
