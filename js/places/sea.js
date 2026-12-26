// 出海：开船、路上碰到的东西、给六盏渔火送菜、定期航线，还有每一趟的账。海图在 places/seamap.js，话在 story/sealore.js，画面在 ui/sea.js。不依赖 DOM。
// 人在海上时 G.Town.at 是 'sea'：离家、回家走 places/town.js 那一套，家里照常过，只是时辰慢一半。只奖不罚：不会沉，菜不会丢，凉透了也按原价收。
// state.sea = { got 灯 -> 这一单每样收了几份（没收齐的）, fed 灯 -> 送到过几回, route 灯 -> 1, notes 条子 -> 哪天捞到, trips 出过几趟, best 最好的一趟 { coins, fish } }
// state.daily.sea = { fed 灯 -> 1 今天送过了, morning 今早航线带回来的 { coins, goods }, coins 今天在海上挣的 }
// G.Sea.trip 是正在走的这一趟，见 Z.go；不在海上是 null。
(function (G) {
  'use strict';

  const TILE = G.TILE, M = G.SeaMap;
  const Z = (G.Sea = { trip: null });

  // ---- 船坞每一级：装几份菜、一秒开几格、菜一秒凉多少、船灯照几格 ----
  Z.CAP = [0, 8, 16, 20, 24, 32];
  Z.SPEED = [0, 5.4, 5.8, 7.2, 7.4, 8];
  Z.COOL = [0, 2.2, 2, 2, 0.9, 0.75];
  Z.LAMP = [0, 5, 5.5, 6, 6.5, 9];
  Z.SAIL = 3;                                  // 这一级起有帆，顶风也走得动

  Z.SLOW = 0.5;                                // 海上的时辰慢，家里的钟走几成
  Z.LIT = 17;                                  // 几点以后灯亮，才有人等着吃饭
  const LAST = 23;                             // 几点以后不开船
  const DUE = 17, DUSK = 19.4;                 // 阿舟回来那天：几点以后不出门；在海上的，几点往回赶
  const ACC = 2.2;                             // 船多快跟上手（越大越跟手）
  const CRUISE = 0.75;                         // 松了手，船照直走几成快
  const DASH = 0.8, REST = 3, HASTE = 1.6;     // 加把劲：快几秒、几秒一次、快几成
  const SWIFT = 6, POD = 1.4;                  // 跟上海豚：快几秒、快几成
  const HULL = 0.7, SIDE = 0.55;               // 船身：离礁石、离岸多近算碰上（格）
  const SPILL = 8;                             // 撞一下礁石，热乎劲掉多少
  const FINE = 1.3, EXTRA = 1.3;               // 完美的菜、饿了的小船，多付几成
  const REACH = 2.4;                           // 离灯几格算到了跟前
  const HOT = 50;                              // 热乎劲在这以上，吃的人觉得是热的

  // ---- 谁想吃什么 ----
  const taste = (id) => G.Flavor.base(id);
  const known = (id) => !!G.RECIPES[id] && !G.RECIPES[id].odd;
  /** 单子上的话是哪种菜：hot 辣的, mild 不辣的, soup 汤, dry 不带汤, sweet 甜的, any 什么都行。 */
  Z.KINDS = {
    any: () => true,
    hot: (id) => known(id) && taste(id).hot >= 1,
    mild: (id) => !(known(id) && taste(id).hot >= 1),
    soup: (id) => known(id) && G.RECIPES[id].style === 'stew' && !STEAMED.includes(id),
    dry: (id) => !Z.KINDS.soup(id),
    sweet: (id) => known(id) && taste(id).sweet >= 2,
  };
  const STEAMED = ['steamed_bass', 'osmanthus_cake', 'qingtuan', 'leaf_carp', 'dumplings', 'tangyuan', 'zongzi'];      // 手法是看火，端上来没有汤（汤圆、饺子算点心）
  // 单子上的六行；讲过故事以后，平时点的
  Z.ASK = {
    zheng: [{ kind: 'hot', n: 1 }, { kind: 'mild', n: 1 }], luo: [{ kind: 'hot', n: 2 }], qian: [{ kind: 'any', n: 12 }],
    mo: [{ kind: 'dry', n: 2 }], cai: [{ kind: 'sweet', n: 2 }], feng: [{ kind: 'soup', n: 1 }],
  };
  Z.USUAL = {
    zheng: [{ kind: 'hot', n: 2 }, { kind: 'mild', n: 2 }], luo: [{ kind: 'hot', n: 3 }], qian: [{ kind: 'any', n: 12 }],
    mo: [{ kind: 'dry', n: 2 }], cai: [{ kind: 'sweet', n: 5 }], feng: [{ kind: 'soup', n: 2 }],
  };
  Z.FARE = { zheng: 80, luo: 160, qian: 300, mo: 400, cai: 500, feng: 800 };       // 送齐了另给的路费
  // 平时送齐了，临走塞给她的
  const THANKS = { zheng: { hairtail: 2 }, luo: { urchin: 2 }, qian: { pepper: 2, croaker: 1 }, mo: { flyfish: 3 }, cai: { grouper: 1 }, feng: { sailfish: 1 } };
  Z.MOST = [0, 3, 3, 3, 4, 5];                 // 一天最多几盏灯点菜，下标是船坞等级：船大了，才顾得过来
  Z.ROUTES = {
    zheng: { cost: 3000, coins: 300, goods: { hairtail: 3 } }, luo: { cost: 6000, coins: 500, goods: { urchin: 2 } },
    qian: { cost: 12000, coins: 900, goods: { pepper: 4, croaker: 2 } }, mo: { cost: 18000, coins: 800, goods: { flyfish: 4 } },
    cai: { cost: 26000, coins: 1200, goods: { grouper: 2 } }, feng: { cost: 40000, coins: 1600, goods: { sailfish: 1 } },
  };

  // ---- 路上 ----
  const EVERY = [14, 20];                      // 每走几格碰上一样
  const FIRST = 7;                             // 出门以后头一样来得早一点
  const FAR = 34;                              // 离船这么远就收掉
  const TOUCH = { crate: 1.5, bottle: 1.4, boat: 2.1, dolphin: 2.4 };      // 离多近算碰上（格）
  const NET = 0.95;                            // 鱼离船这么近就网上来
  const SHY = 4.6;                             // 船到几格以内，鱼开始躲
  const SIZE = { hairtail: [6, 8], croaker: [6, 8], sardine: [8, 10], squid: [5, 6], flyfish: [6, 8], urchin: [4, 5], grouper: [3, 4], sailfish: [1, 1] };
  const PUFF = 3, PANT = 2.4, WEAK = 0.45;     // 一口气躲几秒、累几秒、累了以后只剩几成快
  const PRIZE = 3;                             // 拉上来一条旗鱼顶几条
  const FIRSTS = ['crate', 'shoal', 'bottle', 'shoal', 'dolphin'];         // 头一趟按这个顺序都见识一遍

  const lerp = (a, b, k) => a + (b - a) * k;
  const px = (v) => v * TILE;
  const level = (s) => s.buildings.dock;

  Z.init = () => { Z.trip = null; };

  // ---------- 灯 ----------

  /** 听过故事的灯，由近到远。 */
  Z.known = (s) => M.LIGHTS.filter((l, i) => G.Side.past(s, 'light' + (i + 1))).map((l) => l.id);
  /** 单子上的下一盏；都送到了是空串。 */
  Z.next = (s) => { const n = Z.known(s).length; return n < M.LIGHTS.length ? M.LIGHTS[n].id : ''; };
  /** 海上现在看得见哪几盏：听过故事的，加上单子上的下一盏。 */
  Z.shown = (s) => { const next = Z.next(s); return next ? Z.known(s).concat(next) : Z.known(s); };
  Z.lit = (s) => s.clock >= Z.LIT;
  Z.mist = (s, x, y) => M.mist(Z.known(s).length, x, y);
  /** 今天的风：{ ang 往哪边吹（弧度）, k 顺风快几成 }。一天一个方向。 */
  Z.wind = (s) => ({ ang: G.hash2(s.day * 13 + 5, 41) * Math.PI * 2, k: 0.15 + G.hash2(s.day * 7 + 3, 43) * 0.1 });

  /**
   * 眼下谁在等菜：[{ id, story 是不是单子上的, parts: [{ kind, n, got }] }]。
   * 单子上的下一盏排头一个；听过故事的灯轮着点，加起来一天最多 MOST 盏（看船多大），送过的不再点。
   */
  Z.orders = (s) => {
    if (!G.Side.past(s, 'sea2')) return [];
    const heard = Z.known(s), next = Z.next(s), out = [];
    const order = (id, story) => ({ id, story, parts: (story ? Z.ASK : Z.USUAL)[id].map((p, i) => ({ kind: p.kind, n: p.n, got: (s.sea.got[id] || [])[i] || 0 })) });
    if (next) out.push(order(next, true));
    const turn = Math.min(heard.length, Z.MOST[level(s)] - out.length), from = s.day * 2, picked = heard.filter((id, i) => (i - from % heard.length + heard.length) % heard.length < turn);
    for (const id of picked) if (!s.daily.sea.fed[id]) out.push(order(id, false));
    return out;
  };

  // ---------- 船舱 ----------

  Z.room = (s) => Z.CAP[level(s)];
  Z.loaded = () => (Z.trip ? Object.values(Z.trip.hold).reduce((a, h) => a + h.n, 0) : 0);
  /** 还得她惦记着的单子：船工正送过去的不算，见 crewnight.js。 */
  Z.wants = (s) => Z.orders(s).filter((o) => !G.Crew.bound(s, o.id));
  /**
   * 照单装：出餐台上对得上口味的先装，贵的在前，装到满为止。more：剩下的地方也装满，路上卖给饿了的小船。
   * 返回 { 菜: 几份 }，只是算，不动出餐台。
   */
  Z.fill = (s, more) => {
    const left = Object.assign({}, s.dishes), out = {};
    let room = Z.room(s);
    const take = (id, want) => {
      const k = Math.min(want, left[id], room);
      if (k > 0) { left[id] -= k; room -= k; out[id] = (out[id] || 0) + k; }
    };
    for (const { box } of Object.values(Z.share(s, Z.wants(s), Object.assign({}, left)))) for (const id of Object.keys(box)) take(id, box[id]);
    if (more) for (const id of dear(s, left)) take(id, room);
    return out;
  };
  /** 从出餐台端走 n 份，放进船舱 hold。best：完美的先端；不然先端平常的，好的留给店里的客人。 */
  Z.take = (s, hold, id, n, best) => {
    const k = Math.min(Math.floor(n), s.dishes[id] || 0);
    if (!(k > 0)) return;
    const h = hold[id] || (hold[id] = { n: 0, fine: 0, prime: 0 }), rest = (s.dishes[id] -= k);
    h.n += k;
    for (const [key, pile] of [['fine', s.fine], ['prime', s.daily.premium]]) {
      const all = pile[id] || 0, go = Math.min(k, best ? all : Math.max(0, all - rest));
      if (all) pile[id] = Math.min(all - go, rest);
      h[key] += go;
    }
  };
  /** 把船舱里的菜还回这一份状态的出餐台。 */
  const unload = Z.unload = (s, hold) => {
    for (const id of Object.keys(hold)) {
      const h = hold[id];
      s.dishes[id] = (s.dishes[id] || 0) + h.n;
      if (h.fine) s.fine[id] = (s.fine[id] || 0) + h.fine;
      if (h.prime) s.daily.premium[id] = (s.daily.premium[id] || 0) + h.prime;
    }
  };
  Z.giveBack = (snap) => { if (Z.trip) unload(snap, Z.trip.hold); };
  /** 从船舱 hold 里拿出 n 份，完美的先端。返回里头有几份完美的。 */
  function serve(hold, id, n) {
    const h = hold[id], fine = Math.min(h.fine, n);
    h.n -= n; h.fine -= fine; h.prime = Math.min(h.prime, h.n);
    if (h.n <= 0) delete hold[id];
    return fine;
  }
  /** 菜钱现在是原价的几倍：刚出锅翻倍，凉透了是 1。连做菜的工夫算上，每秒挣的和守在店里差不多，捞的鱼是白得的。 */
  Z.rate = () => 1 + Z.trip.warm / 100;
  /** 这道菜在海上的原价。远海是另一群人吃，本村今天吃腻了什么，跟他们不相干；卖出去的也不记到本村的数上。 */
  const worth = (s, id) => G.menuPrice(s, id, true);
  const cost = (s, id, fine, rate) => Math.round(worth(s, id) * rate * (fine ? FINE : 1));
  /** 一份菜现在卖多少。 */
  Z.price = (s, id, fine) => cost(s, id, fine, Z.rate());

  // ---------- 出海、返航 ----------

  /** 现在为什么开不了船；开得了是空串。 */
  Z.why = (s) => {
    if (!level(s)) return G.Side.why(s, 'dock', 1) || '还没有船，先把船坞盖起来';
    if (!G.Side.past(s, 'sea2')) return '船刚造好，等老周来帮着下水';
    if (G.Tale.night || (G.Tale.due(s) && s.clock >= DUE)) return '他今晚就到了，哪儿也不去';
    if (s.clock >= LAST) return '太晚了，明天再出海';
    if (G.Sim.hosting()) return '店里还有客人，招呼完再走';
    const meal = s.open && !G.Sim.staffed(s) && G.Hours.MEALS.find((m) => m.key === G.Hours.meal(s));
    if (meal) return `${meal.name}还开着，店里离不开人。先收牌再走，或者请齐厨师和服务员`;
    return '';
  };
  /** 出海。load 是装哪几样菜：{ 菜: 几份 }。 */
  Z.go = (s, load) => {
    if (G.Town.at || Z.why(s)) return false;
    const p = G.player;
    G.Town.leave('sea', M.build(G.map, Z.known(s).length), { x: Math.floor(M.START.x), y: M.START.y }, 'down');
    G.fish.length = 0; G.spears.length = 0;
    Object.assign(p, { x: px(M.START.x), y: px(M.START.y), vx: 0, vy: 0 });
    Z.trip = {
      hold: {},                                // 菜 -> { n, fine 完美的几份, prime 新鲜的几份 }
      warm: 100,                               // 热乎劲 0–100，船上有菜才往下掉
      first: !s.sea.trips,                     // 头一趟：老周也在船上
      t: 0, ang: Math.PI / 2, wake: 0,         // 走了几秒、船头朝哪、尾浪
      dash: 0, cool: 0, swift: 0, bump: 0,     // 加把劲还剩几秒、多久能再来；海豚带着还剩几秒；刚撞过
      goal: null,                              // 自动开去哪，见 Z.sail、Z.tap、Z.coast
      things: [], shoals: [],                  // 漂着的东西、鱼群
      wait: FIRST, sent: {}, last: '', count: 0,      // 再走几格碰上下一样；各样来过几回
      misty: false, seen: {},                  // 提醒过雾了没有；哪几盏灯已经望见了
      got: {}, coins: 0, fed: [], sold: 0, crates: 0, notes: [], waste: 0,      // 这一趟的账
      hot: false, gave: {},                    // 刚送到的那几份烫不烫、是哪几道
    };
    for (const id of Object.keys(load || {})) Z.take(s, Z.trip.hold, id, Math.min(load[id], Z.room(s) - Z.loaded()), true);
    G.bus.emit('sea:go', { n: Z.loaded(), first: Z.trip.first });
    return true;
  };
  /** 返航：从哪儿都直接到家。how：'' 自己要回 | due 他今晚到 | night 半夜了。 */
  Z.back = (how) => {
    if (G.Town.at !== 'sea') return false;
    const s = G.state, t = Z.trip, fish = Object.keys(t.got).reduce((n, id) => n + (G.FISH[id] ? t.got[id] : 0), 0);
    const left = Z.loaded(), best = s.sea.best, record = s.sea.trips > 0 && (t.coins > best.coins || fish > best.fish);
    unload(s, t.hold);
    Z.trip = null;
    s.sea.trips++;
    best.coins = Math.max(best.coins, t.coins);
    best.fish = Math.max(best.fish, fish);
    const got = G.Town.land('build', 'dock', 'up');
    G.bus.emit('sea:home', { how: how || '', coins: t.coins, fed: t.fed, sold: t.sold, got: t.got, fish, crates: t.crates, notes: t.notes, left, secs: Math.round(t.t), record });
    G.bus.emit('town:back', { id: 'sea', how: how || '', got: how ? got : {} });      // 自己回来的有「这一趟」那张单子，不用再说一遍
    G.Town.trip = null;
    return true;
  };

  // ---------- 开船 ----------

  const at = () => ({ x: G.player.x / TILE, y: G.player.y / TILE });
  /** 从 (x0,y0) 直着开到 (x1,y1)，中间有没有挡路的。单位是格。 */
  function clear(map, x0, y0, x1, y1) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.45);
    for (let i = 1; i <= n; i++) {
      const x = Math.floor(lerp(x0, x1, i / n)), y = Math.floor(lerp(y0, y1, i / n));
      if (x < 0 || y < 0 || x >= map.w || y >= map.h || map.blocked[y * map.w + x]) return false;
    }
    return true;
  }
  /** 自动开到 (x,y)（格），绕着礁石走。more 记在目标上：{ light 到了是哪盏灯, act 到了就靠过去 }。去不了返回 false。 */
  function steerTo(x, y, more) {
    const map = G.map, q = at(), from = G.Map.nearestWalkable(map, Math.floor(q.x), Math.floor(q.y), 4), to = G.Map.nearestWalkable(map, Math.floor(x), Math.floor(y), 5);
    const way = from && to && G.Path.find(map, from.x, from.y, to.x, to.y);
    if (!way) return false;
    const path = way.map((c) => ({ x: c.x + 0.5, y: c.y + 0.5 }));
    if (to.x === Math.floor(x) && to.y === Math.floor(y)) { path.pop(); path.push({ x, y }); }
    if (!path.length) path.push({ x: to.x + 0.5, y: to.y + 0.5 });
    Z.trip.goal = Object.assign({ path, i: 0 }, more);
    return true;
  }
  /** 开到这盏灯跟前。act 为真：到了就靠过去。 */
  Z.sail = (id, act) => {
    const l = M.light(id), q = at();
    if (!l || !Z.trip || !Z.shown(G.state).includes(id)) return false;
    if (M.off(l, q.x, q.y) < REACH) { Z.trip.goal = null; if (act) Z.deliver(id); return true; }
    let best = null;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, d = l.r + 1.5, x = l.x + Math.cos(a) * d * l.wide, y = l.y + Math.sin(a) * d, far = Math.hypot(x - q.x, y - q.y);
      if (M.open(G.map, x, y, 0.8) && (!best || far < best.far)) best = { x, y, far };
    }
    return !!best && steerTo(best.x, best.y, { light: id, act: !!act });
  };
  /** 手指离开了摇杆，推着的是 (x,y)：帆还张着，船照这个方向接着走，慢一点。到了灯跟前、顶着岸、进了雾，自己收帆。 */
  Z.coast = (x, y) => {
    const t = Z.trip, s = G.state, d = Math.hypot(x, y);
    if (!t || d < 0.01 || G.Fight.cur) return;
    const k = Math.min(1, CRUISE / d);
    t.goal = { on: { x: x * k, y: y * k }, by: Z.beside(), dull: 0 };
    G.bus.emit('sea:coast', { first: !s.flags.coast });
    s.flags.coast = true;
  };
  /** 船自己照直走着没有。 */
  Z.coasting = () => !!(Z.trip && Z.trip.goal && Z.trip.goal.on);
  /** 收帆：不走了。本来就没在走，返回 false。 */
  Z.furl = () => {
    if (!Z.coasting()) return false;
    Z.trip.goal = null;
    G.bus.emit('sea:furl', {});
    return true;
  };
  /** 眼下手上推着哪边（长度 0–1）；没推摇杆就照着自动的航线。 */
  function helm(p, t, dt) {
    if (p.steer) {
      t.goal = null;
      const k = Math.max(1, Math.hypot(p.steer.x, p.steer.y));
      return { x: p.steer.x / k, y: p.steer.y / k };
    }
    const g = t.goal;
    if (!g) return { x: 0, y: 0 };
    if (g.on) {
      const l = Z.beside();
      g.dull = Math.hypot(p.vx, p.vy) < px(0.8) ? g.dull + dt : 0;
      if ((l && l !== g.by) || g.dull > 0.9 || t.misty) { t.goal = null; return { x: 0, y: 0 }; }
      g.by = l;
      return g.on;
    }
    const q = at();
    if (g.t != null && (g.t -= dt) <= 0) { t.goal = null; return { x: 0, y: 0 }; }
    if (g.chase) {                             // 追着鱼群、漂着的东西：目标自己会动
      if (!t.shoals.includes(g.chase) && !t.things.includes(g.chase)) { t.goal = null; return { x: 0, y: 0 }; }
      return toward(g.chase.x / TILE - q.x, g.chase.y / TILE - q.y, false);
    }
    while (g.i < g.path.length - 1 && clear(G.map, q.x, q.y, g.path[g.i + 1].x, g.path[g.i + 1].y)) g.i++;
    const c = g.path[g.i], last = g.i === g.path.length - 1, dx = c.x - q.x, dy = c.y - q.y;
    if (Math.hypot(dx, dy) < (last ? 0.45 : 0.8)) {
      if (!last) { g.i++; return helm(p, t, 0); }
      t.goal = null;
      if (g.light && g.act) Z.deliver(g.light);
      return { x: 0, y: 0 };
    }
    return toward(dx, dy, last);
  }
  function toward(dx, dy, slow) {
    const d = Math.hypot(dx, dy) || 1, k = slow ? Math.min(1, d / 2.6 + 0.12) : 1;
    return { x: dx / d * k, y: dy / d * k };
  }

  function move(dt, s, t) {
    const p = G.player, village = G.map.village, want = helm(p, t, dt), w = Z.wind(s), len = Math.hypot(want.x, want.y);
    if (Z.trip !== t || G.Fight.cur) return 0;                       // 靠上去讲故事，或者正拉着大鱼
    const along = len ? (want.x * Math.cos(w.ang) + want.y * Math.sin(w.ang)) / len : 0;
    const top = px(Z.SPEED[level(s)]) * (1 + w.k * along * (along < 0 && level(s) >= Z.SAIL ? 0.4 : 1)) * (t.dash > 0 ? HASTE : 1) * (t.swift > 0 ? POD : 1);
    const k = 1 - Math.exp(-ACC * dt), x0 = p.x, y0 = p.y;
    p.vx += (want.x * top - p.vx) * k;
    p.vy += (want.y * top - p.vy) * k;
    mist(dt, t, p);

    // 岸：一个方向一个方向地试，贴着岸也能往旁边滑
    const dry = (x, y) => [[-SIDE, -SIDE], [SIDE, -SIDE], [-SIDE, SIDE], [SIDE, SIDE]].some(([dx, dy]) => M.dry(village, x / TILE + dx, y / TILE + dy));
    const nx = G.clamp(p.x + p.vx * dt, px(1), px(M.W - 1)), ny = G.clamp(p.y + p.vy * dt, px(1), px(M.H - 1));
    if (dry(nx, p.y)) p.vx = 0; else p.x = nx;
    if (dry(p.x, ny)) p.vy = 0; else p.y = ny;

    // 礁石：弹开，洒一点汤
    for (const r of M.ROCKS) {
      const dx = p.x - px(r.x), dy = p.y - px(r.y), d = Math.hypot(dx, dy), min = px(r.r + HULL);
      if (d >= min) continue;
      const ux = d ? dx / d : 0, uy = d ? dy / d : -1, into = -(p.vx * ux + p.vy * uy);
      p.x = px(r.x) + ux * min; p.y = px(r.y) + uy * min;
      if (into <= 0) continue;
      p.vx += ux * into * 1.5; p.vy += uy * into * 1.5;
      if (into < px(1.4) || t.bump > 0) continue;
      t.bump = 1;
      if (Z.loaded()) { t.warm = Math.max(0, t.warm - SPILL); t.waste++; }
      G.bus.emit('sea:bump', { x: p.x - ux * px(HULL), y: p.y - uy * px(HULL), spill: Z.loaded() > 0 });
    }
    // 别人的船：轻轻挨住，不算撞
    for (const l of M.LIGHTS.concat(G.Crew.hull(s))) {
      const dx = (p.x / TILE - l.x) / l.wide, dy = p.y / TILE - l.y, d = Math.hypot(dx, dy), min = l.r + HULL;
      if (d >= min) continue;
      const q = min / (d || 1), bx = px(l.x + (d ? dx * q * l.wide : 0)), by = px(l.y + (d ? dy * q : -min));
      if (dry(bx, by)) continue;                                      // 自家的渔船进港，别把她挤到岸上去
      p.x = bx; p.y = by;
      p.vx *= 0.4; p.vy *= 0.4;
    }

    const v = Math.hypot(p.vx, p.vy);
    if (v > 5) { const a = Math.atan2(p.vy, p.vx), d = Math.atan2(Math.sin(a - t.ang), Math.cos(a - t.ang)); t.ang += d * Math.min(1, dt * 7); }
    p.moving = v > 8;
    if (p.moving) p.dir = Math.abs(p.vx) > Math.abs(p.vy) ? (p.vx < 0 ? 'left' : 'right') : p.vy < 0 ? 'up' : 'down';
    return Math.hypot(p.x - x0, p.y - y0) / TILE;
  }
  /** 雾墙：越往里越走不动，再往里轻轻推回来。 */
  function mist(dt, t, p) {
    const n = G.map.n, x = p.x / TILE, y = p.y / TILE, m = M.mist(n, x, y);
    if (m <= 0) { t.misty = false; return; }
    const gx = M.mist(n, x + 0.5, y) - M.mist(n, x - 0.5, y), gy = M.mist(n, x, y + 0.5) - M.mist(n, x, y - 0.5), d = Math.hypot(gx, gy) || 1;
    const out = (p.vx * gx + p.vy * gy) / d;
    if (out > 0) { const cut = out * Math.min(1, m / 2); p.vx -= gx / d * cut; p.vy -= gy / d * cut; }
    if (m > 1) { const back = px((m - 1) * 5) * dt; p.vx -= gx / d * back; p.vy -= gy / d * back; }
    if (m > 0.8 && !t.misty) { t.misty = true; G.bus.emit('sea:mist', {}); }
  }

  // ---------- 路上碰到的 ----------

  const night = (clock) => clock >= Z.LIT;
  /** 这一片水里、这个钟点，可能游着什么。 */
  function pool(x, y, clock) {
    const far = Math.hypot(x - M.START.x, y - M.START.y), dark = night(clock), near = (id, r) => { const l = M.light(id); return Math.hypot(x - l.x, y - l.y) < r; };
    const out = dark ? [['hairtail', 4], ['squid', 2]] : [['croaker', 3], ['sardine', 2]];
    if (far > 60) out.push(['flyfish', 2]);
    if (near('luo', 28)) out.push(['urchin', 4]);
    if (near('cai', 32) || far > 125) out.push(['grouper', 3]);
    if (far > 130 && !dark) out.push(['sailfish', 2]);
    return out;
  }
  Z.species = (x, y, clock) => G.weightedPick(pool(x, y, clock), (q) => q[1])[0];

  /** 在 (x,y)（格）放一群鱼。 */
  Z.school = (sp, x, y) => {
    const n = G.randInt(SIZE[sp][0], SIZE[sp][1]), still = !!G.FISH[sp].still, wide = still ? 1.6 : 0.6 + n * 0.12;
    const q = { sp, x: px(x), y: px(y), ang: G.random() * 6.283, v: 0, wide, wind: PUFF * G.randRange(0.7, 1.3), tired: 0, got: 0, t: 0, fish: [] };
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + G.random(), d = n > 1 ? px(wide) * (0.35 + 0.65 * G.random()) : 0;
      q.fish.push({ x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d * 0.8, ang: q.ang, pace: G.randRange(0.82, 1.12), ph: G.random() * 6.283, off: { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8 } });
    }
    Z.trip.shoals.push(q);
    return q;
  };
  /** 在 (x,y)（格）放一样漂着的：crate 漂箱 | bottle 漂流瓶 | boat 饿了的小船 | dolphin 海豚。放不出来返回 null。 */
  Z.drop = (kind, x, y) => {
    const t = Z.trip, q = { kind, x: px(x), y: px(y), t: 0, ang: t.ang + G.randRange(-0.5, 0.5), v: Math.floor(G.random() * 997) };
    if (kind === 'boat') {
      const ids = Object.keys(Z.spare(G.state));
      if (!ids.length) return null;
      q.dish = G.pick(ids);
    }
    t.things.push(q);
    return q;
  };
  /** 船头前面找一处空的水面。 */
  function ahead() {
    const p = G.player, moving = Math.hypot(p.vx, p.vy) > px(0.6), base = moving ? Math.atan2(p.vy, p.vx) : Z.trip.ang;
    for (let i = 0; i < 14; i++) {
      const a = base + G.randRange(-1.15, 1.15) * (1 + i * 0.06), d = G.randRange(14, 21), x = p.x / TILE + Math.cos(a) * d, y = p.y / TILE + Math.sin(a) * d;
      if (M.open(G.map, x, y, 1.6)) return { x, y };
    }
    return null;
  }
  const bottles = () => Object.keys(G.SeaLore.NOTES);
  /** 走到该碰上一样的时候，安排一样。 */
  function meet(s, t) {
    const at = ahead();
    if (!at) { t.wait = 3; return; }
    const lacking = bottles().some((id) => !s.sea.notes[id]);
    const odds = [['shoal', 40], ['crate', 24], ['boat', G.sum(Z.spare(s)) ? 13 : 0], ['dolphin', 8], ['bottle', lacking ? 8 : 2]];
    const kind = (t.first && FIRSTS[t.count]) || G.weightedPick(odds, (q) => q[1] * (q[0] === t.last ? 0.45 : 1))[0];
    if (kind === 'shoal') Z.school(Z.species(at.x, at.y, s.clock), at.x, at.y);
    else if (!Z.drop(kind, at.x, at.y)) return;
    t.wait = G.randRange(EVERY[0], EVERY[1]);
    t.sent[kind] = (t.sent[kind] || 0) + 1;
    t.last = kind;
    t.count++;
    G.bus.emit('sea:meet', { kind, x: px(at.x), y: px(at.y) });
  }

  /** 漂箱里有什么：小馆越大，箱子越沉。 */
  function open(s) {
    const lv = s.buildings.restaurant, odds = [['coins', 5], ['wood', 3], ['stone', 3], ['spice', 2], ['flour', 1], ['sugar', 1]];
    if (Z.known(s).includes('qian')) odds.push(['pepper', 2]);
    const id = G.weightedPick(odds, (q) => q[1])[0];
    return { [id]: id === 'coins' ? G.randInt(14, 26) * lv : id === 'wood' || id === 'stone' ? G.randInt(3, 5) + lv : G.randInt(2, 3) };
  }
  function gain(s, got) {
    for (const id of Object.keys(got)) {
      if (id === 'coins') { G.addCoins(s, got[id], false); Z.trip.coins += got[id]; s.daily.sea.coins += got[id]; }
      else if (id === 'wood' || id === 'stone') s[id] += got[id];
      else G.addItem(s, id, got[id], true);
      if (id !== 'coins') tally(id, got[id]);
    }
  }
  const tally = (id, n) => { const got = Z.trip.got; got[id] = (got[id] || 0) + n; };

  /** 碰上了：返回 true 就从海上收走。 */
  function touch(s, t, q) {
    const pos = { x: q.x, y: q.y };
    if (q.kind === 'crate') {
      const got = open(s);
      gain(s, got);
      t.crates++;
      G.bus.emit('sea:crate', Object.assign({ got }, pos));
    } else if (q.kind === 'bottle') {
      const left = bottles().filter((id) => !s.sea.notes[id]);
      if (!left.length) { const got = { coins: 40 * s.buildings.restaurant }; gain(s, got); G.bus.emit('sea:crate', Object.assign({ got, bottle: true }, pos)); return true; }
      const id = G.pick(left);
      s.sea.notes[id] = s.day;
      t.notes.push(id);
      G.bus.emit('sea:note', Object.assign({ id, n: Z.found(s), all: bottles().length, gift: left.length === 1 ? G.Evening.accept(s, { draw: 1 }) : '' }, pos));
    } else if (q.kind === 'boat') {
      if (q.fed) return false;
      const more = Z.spare(s), ids = Object.keys(more);
      if (!ids.length) return false;
      const id = more[q.dish] ? q.dish : G.pick(ids), n = Math.min(more[id], G.randInt(1, 2)), fine = serve(t.hold, id, n);
      const one = (f) => Math.round(Z.price(s, id, f) * EXTRA), coins = one(true) * fine + one(false) * (n - fine);
      earn(s, t, coins);
      t.sold += n;
      q.fed = true; q.t = 0;
      G.bus.emit('sea:sell', Object.assign({ id, n, coins, hot: t.warm >= HOT }, pos));
      return false;
    } else {
      if (q.led) return false;
      q.led = true; q.t = 0;
      t.swift = SWIFT;
      G.bus.emit('sea:dolphin', pos);
      return false;
    }
    return true;
  }
  /** 捞到过几张条子。 */
  Z.found = (s) => bottles().filter((id) => s.sea.notes[id]).length;
  function earn(s, t, coins) { G.addCoins(s, coins, false); s.daily.sea.coins += coins; t.coins += coins; }

  function drift(dt, s, t) {
    const p = G.player;
    for (let i = t.things.length - 1; i >= 0; i--) {
      const q = t.things[i];
      q.t += dt;
      const d = G.dist(p.x, p.y, q.x, q.y) / TILE;
      if (q.kind === 'dolphin') swim(q, dt, p);
      if (d > FAR || (q.fed && q.t > 5) || (q.led && q.t > SWIFT)) { t.things.splice(i, 1); continue; }
      if (d < TOUCH[q.kind] && touch(s, t, q)) t.things.splice(t.things.indexOf(q), 1);
    }
  }
  /** 海豚：先横着跳过船头；跟上了就在旁边陪着跑。 */
  function swim(q, dt, p) {
    if (q.led) { const a = Z.trip.ang; q.ang = a; q.x += (p.x + Math.cos(a) * 34 - Math.sin(a) * 22 - q.x) * Math.min(1, dt * 4); q.y += (p.y + Math.sin(a) * 34 + Math.cos(a) * 22 - q.y) * Math.min(1, dt * 4); return; }
    const x = q.x + Math.cos(q.ang) * px(2.2) * dt, y = q.y + Math.sin(q.ang) * px(2.2) * dt;
    if (M.open(G.map, x / TILE, y / TILE, 0.6)) { q.x = x; q.y = y; } else q.ang += 1.9 * dt * 6;
  }

  const turn = (a, to, k) => a + Math.atan2(Math.sin(to - a), Math.cos(to - a)) * Math.min(1, k);
  /**
   * 鱼群：慢慢游；船近了，整群背着船往一个方向跑，跑几秒就累，跑得慢的先落在后头。离船够近的进网。
   * 不能四散：散开了船停在圈心，哪条也够不着。
   */
  function school(dt, s, t) {
    const p = G.player;
    for (let i = t.shoals.length - 1; i >= 0; i--) {
      const q = t.shoals[i], d = G.FISH[q.sp], gap = G.dist(p.x, p.y, q.x, q.y) / TILE;
      q.t += dt;
      if (!d.still) {
        const run = gap < q.wide + (d.tier > 2 ? SHY + 1.6 : SHY);
        if (run) {
          if (gap > 0.9) q.ang = turn(q.ang, Math.atan2(q.y - p.y, q.x - p.x) + Math.sin(q.t * 1.7) * 0.45, dt * 4);      // 船压到头上了就照原来的方向冲
          if (q.tired > 0) q.tired -= dt;
          else if ((q.wind -= dt) <= 0) { q.wind = PUFF * G.randRange(0.7, 1.3); q.tired = PANT; }
        } else {
          q.ang += Math.sin(q.t * 0.7 + q.fish.length) * 0.5 * dt;
          q.wind = Math.min(PUFF, q.wind + dt * 0.5);
          q.tired = Math.max(0, q.tired - dt);
        }
        q.v = run ? d.flee * (q.tired > 0 ? WEAK : 1) : d.cruise * 0.6;
        const nx = q.x + Math.cos(q.ang) * px(q.v) * dt, ny = q.y + Math.sin(q.ang) * px(q.v) * dt;
        if (M.open(G.map, nx / TILE, ny / TILE, 0.8)) { q.x = nx; q.y = ny; } else q.ang += 2.4;
      }
      for (let k = q.fish.length - 1; k >= 0; k--) {
        const f = q.fish[k];
        if (G.dist(p.x, p.y, f.x, f.y) / TILE < NET) { if (net(s, t, q, f)) q.fish.splice(k, 1); if (Z.trip !== t || G.Fight.cur) return; continue; }
        if (!d.still) follow(f, q, d, dt);
      }
      if (!q.fish.length || gap > FAR) t.shoals.splice(t.shoals.indexOf(q), 1);
    }
  }
  /** 一条鱼：游回自己在鱼群里的位置，快不过自己的本事。 */
  function follow(f, q, d, dt) {
    const hx = q.x + f.off.x + Math.cos(f.ph + q.t * 1.3) * 5 - f.x, hy = q.y + f.off.y + Math.sin(f.ph + q.t * 1.1) * 4 - f.y;
    const vx = Math.cos(q.ang) * px(q.v) + hx * 1.6, vy = Math.sin(q.ang) * px(q.v) + hy * 1.6, v = Math.hypot(vx, vy) || 1;
    const top = px(Math.max(d.cruise * 1.8, q.v * f.pace)), k = Math.min(1, top / v);
    f.ang = turn(f.ang, Math.atan2(vy, vx), dt * 7);
    const x = f.x + vx * k * dt, y = f.y + vy * k * dt;
    if (M.open(G.map, x / TILE, y / TILE, 0.2)) { f.x = x; f.y = y; }
  }
  /** 碰着船了。旗鱼得先拉一会儿。返回 true 表示已经不在水里了。 */
  function net(s, t, q, f) {
    if (q.sp !== 'sailfish') { caught(s, t, q, f, 1); return true; }
    const def = G.FISH[q.sp];
    G.Fight.begin({ sp: q.sp, def, x: f.x, y: f.y, big: true }, { hand: false, strong: G.has(s, 'grip') }, (win) => {
      if (Z.trip !== t) return;
      if (win) { q.fish.length = 0; caught(s, t, q, f, PRIZE); return; }
      f.ang = q.ang = Math.atan2(f.y - G.player.y, f.x - G.player.x); q.wind = PUFF; q.tired = 0;      // 挣脱了，窜出去老远
      f.x = q.x += Math.cos(f.ang) * px(5); f.y = q.y += Math.sin(f.ang) * px(5);
      G.bus.emit('sea:lost', { sp: q.sp, x: f.x, y: f.y });
    });
    return false;
  }
  function caught(s, t, q, f, n) {
    const def = G.FISH[q.sp], cm = Math.round(def.cm * G.randRange(n > 1 ? 1 : 0.8, n > 1 ? 1.5 : 1.25)), st = s.stats, old = s.records[q.sp] || 0;
    G.addItem(s, q.sp, n, true);
    tally(q.sp, n);
    st.caught[q.sp] = (st.caught[q.sp] || 0) + 1;
    st.caughtToday++;
    G.Auto.log(s, 'sea', n);
    if (cm > old) s.records[q.sp] = cm;
    if (cm > s.daily.big.cm) s.daily.big = { sp: q.sp, cm };
    q.got++;
    G.bus.emit('sea:catch', { sp: q.sp, n: n > 1 ? n : q.got, big: n > 1, x: f.x, y: f.y, cm, left: q.fish.length - 1, record: old > 0 && cm > old });
  }

  // ---------- 送菜 ----------

  const say = (id, what) => { G.bus.emit('sea:say', { id, what, text: G.SeaLore.line(id, what) }); return 'say'; };
  /** 船舱里现在各有几份：{ 菜: 几份 }。 */
  const count = (hold) => { const left = {}; for (const id of Object.keys(hold)) left[id] = hold[id].n; return left; }, aboard = () => count(Z.trip.hold);
  /** 这一单还差几份。 */
  Z.lack = (o) => o.parts.reduce((n, p) => n + p.n - p.got, 0);
  /** left 里的菜，贵的在前。 */
  const dear = (s, left) => Object.keys(left).filter((id) => left[id] > 0).map((id) => [id, worth(s, id)]).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  /**
   * 把 left 里的菜给这几单一家一份配好：{ 灯: { box: { 菜: 几份 }, on: [每样配到几份], full 配齐了没有 } }，配走的从 left 里扣掉。
   * 排在前头的先配，贵的先端；后头那家非要不可的，前头的让出来换一道。配得齐的先配，剩下的再给配不齐的凑。
   * 装船、数单子、端菜都照这一份来：要是各挑各的，先到的那盏会把后头几家要的吃掉。
   */
  Z.share = (s, orders, left) => {
    const ids = dear(s, left), on = {}, out = {};
    for (const id of ids) on[id] = [];
    const seat = (u, seen) => {                  // 给 u 这一份找一道菜；没有空着的，就看谁能换一道
      const fit = ids.filter((id) => !seen[id] && Z.KINDS[u.kind](id)), free = fit.find((id) => on[id].length < left[id]);
      if (free) { on[free].push(u); u.dish = free; return true; }
      for (const id of fit) if (!seen[id]) {
        seen[id] = 1;
        const v = on[id].find((q) => seat(q, seen));
        if (v) { on[id][on[id].indexOf(v)] = u; u.dish = id; return true; }
      }
      return false;
    };
    const fill = (o, whole) => {
      const list = o.parts.flatMap((p, part) => Array.from({ length: p.n - p.got }, () => ({ o, part, kind: p.kind, dish: '' })));
      if (!whole) list.forEach((u) => seat(u, {}));
      else if (!list.every((u) => seat(u, {}))) { for (const u of list) if (u.dish) on[u.dish].splice(on[u.dish].indexOf(u), 1); return false; }
      return true;
    };
    for (const o of orders) out[o.id] = { box: {}, on: o.parts.map(() => 0), full: fill(o, true) };
    for (const o of orders) if (!out[o.id].full) fill(o, false);
    for (const id of ids) for (const u of on[id]) { const q = out[u.o.id]; q.box[id] = (q.box[id] || 0) + 1; q.on[u.part]++; left[id]--; }
    return out;
  };
  /** 她船上带齐了谁家的菜：[灯]。人不在海上是空的。 */
  Z.mine = (s) => { const got = Z.trip ? Z.share(s, Z.orders(s), aboard()) : {}; return Object.keys(got).filter((id) => got[id].full); };
  /** 留够了单子上要的，船舱里还多出来什么：{ 菜: 几份 }。路上碰到的小船只买这些，不能把答应了人家的卖掉。 */
  Z.spare = (s) => {
    const left = aboard();
    Z.share(s, Z.orders(s), left);
    for (const id of Object.keys(left)) if (!left[id]) delete left[id];
    return left;
  };
  /**
   * 给这一单上菜、记账，自己去送、船工替着送都走这儿：hold 里对得上的端出来，菜钱是原价的 rate 倍。box：装船时就配好了是他家的那几份，别家的不动。
   * 返回 { n 几份, dishes 哪几道, coins 菜钱, done 收齐了没有, left 还差几份, gift 塞给她的谢礼 }；一份也对不上是 null。路费见 Z.FARE，收齐了才给。
   */
  Z.feed = (s, o, hold, rate, box) => {
    const have = count(hold);
    if (box) for (const id of Object.keys(have)) have[id] = Math.min(have[id], box[id] || 0);
    const { box: dishes, on, full: done } = Z.share(s, [o], have)[o.id], n = G.sum(on), got = o.parts.map((p, i) => p.got + on[i]);
    if (!n) return null;
    let coins = 0;
    for (const id of Object.keys(dishes)) for (let k = dishes[id]; k > 0; k--) coins += cost(s, id, serve(hold, id, 1), rate);
    if (done) {
      delete s.sea.got[o.id];
      s.sea.fed[o.id] = (s.sea.fed[o.id] || 0) + 1;
      s.daily.sea.fed[o.id] = 1;
    } else s.sea.got[o.id] = got;
    return { n, dishes, coins, done, left: Z.lack(o) - n, gift: done && !o.story ? THANKS[o.id] : null };
  };
  /** 靠到这盏灯跟前：该点的收下，付钱；收齐了，单子上的那几位就开口说话。返回 fed | say。 */
  Z.deliver = (id) => {
    const s = G.state, t = Z.trip;
    if (!Z.lit(s)) return say(id, 'day');
    const o = Z.orders(s).find((q) => q.id === id);
    if (!o) return say(id, s.daily.sea.fed[id] ? 'full' : 'rest');
    // 跟前这盏先配，别家的按路费多少替他们留着；船上全是答应了别家的，也只好随他挑
    const rest = Z.wants(s).filter((q) => q.id !== id).sort((a, b) => Z.FARE[b.id] - Z.FARE[a.id]), { box } = Z.share(s, [o].concat(rest), aboard())[id];
    const r = Z.feed(s, o, t.hold, Z.rate(), G.sum(box) ? box : null);
    if (!r) return say(id, Z.loaded() ? 'wrong' : 'ask');
    const { done, dishes, gift } = r, hot = t.warm >= HOT, coins = r.coins + (done ? Z.FARE[id] : 0);
    t.sold += r.n;
    if (gift) gain(s, gift);
    if (done) t.fed.push(id);
    earn(s, t, coins);
    t.hot = hot; t.gave = dishes;                      // 故事里说得出刚送到的是什么、烫不烫，见 story/sealore.js
    G.bus.emit('sea:fed', { id, n: r.n, dishes, coins, done, story: o.story, hot, gift, left: r.left, text: o.story && done ? '' : G.SeaLore.line(id, done ? (hot ? 'hot' : 'cold') : 'part') });
    if (done && o.story) G.Side.play('light' + (M.LIGHTS.findIndex((l) => l.id === id) + 1));
    return 'fed';
  };

  // ---------- 动作键、点海面 ----------

  /** 跟前的那盏灯；没有返回 null。 */
  Z.beside = () => { const q = at(), s = G.state; return Z.trip ? M.LIGHTS.find((l) => Z.shown(s).includes(l.id) && M.off(l, q.x, q.y) < REACH) || null : null; };
  /** 动作键现在做什么：跟前有灯就靠过去，不然是加把劲。 */
  Z.near = () => {
    const l = Z.beside(), t = Z.trip;
    if (!t) return null;
    if (l) return { kind: 'light', label: '靠过去', target: l };
    return { kind: 'dash', label: '加把劲', target: t, wait: t.cool / REST };
  };
  Z.act = () => {
    const n = Z.near(), t = Z.trip;
    if (!n) return 'none';
    if (n.kind === 'light') { Z.deliver(n.target.id); return 'light'; }
    if (t.cool > 0) return 'none';
    t.dash = DASH; t.cool = REST;
    G.bus.emit('sea:dash', { x: G.player.x, y: G.player.y });
    return 'dash';
  };
  /** 点了海面（像素）：点到灯就开到跟前，点到鱼群、箱子就追过去，别的地方直接开过去。 */
  Z.tap = (x, y) => {
    const t = Z.trip, tx = x / TILE, ty = y / TILE, s = G.state;
    const l = M.LIGHTS.find((q) => Z.shown(s).includes(q.id) && M.off(q, tx, ty) < 1.6);
    if (l) return Z.sail(l.id, true) ? 'light' : 'none';
    const near = (q) => G.dist(x, y, q.x, q.y), q = t.things.concat(t.shoals).filter((o) => near(o) < px(2)).sort((a, b) => near(a) - near(b))[0];
    if (q) { t.goal = { chase: q, t: 9 }; return 'chase'; }
    if (M.mist(G.map.n, tx, ty) > 0) { G.bus.emit('sea:mist', {}); return 'none'; }
    if (steerTo(tx, ty, {})) return 'move';
    G.bus.emit('toast', { text: '那边开不过去', kind: 'warn' });
    return 'none';
  };
  /** 手指按住拖着：船头跟着手指走。 */
  Z.hold = (x, y) => { Z.trip.goal = { chase: null, path: [{ x: x / TILE, y: y / TILE }], i: 0, t: 1.2 }; return 'move'; };

  // ---------- 该往哪走 ----------

  /** 大按钮：带着谁要的菜就指谁，天晚了、没事了就指家。格式和 G.Sim.guide() 一样，多一个 light 或 home。 */
  Z.guide = () => {
    const s = G.state, home = (label) => ({ x: px(M.START.x), y: px(M.START.y), label, home: true });
    if (!Z.trip) return null;
    if (s.clock >= LAST) return home('天晚了 · 返航');
    if (Z.lit(s)) {
      const q = at(), far = (o) => { const l = M.light(o.id); return Math.hypot(l.x - q.x, l.y - q.y) + (o.story ? 0 : 20); };
      const all = Z.wants(s), got = Z.share(s, all, aboard()), o = all.filter((x) => G.sum(got[x.id].box)).sort((a, b) => far(a) - far(b))[0];
      if (o) { const l = M.light(o.id); return { x: px(l.x), y: px(l.y), label: '送到' + (o.story ? '那盏灯' : G.SeaLore.PEOPLE[o.id].name), light: o.id }; }
    }
    return home('返航');
  };
  Z.navigate = (g) => (g.home ? (Z.back(''), 'home') : g.light && Z.sail(g.light, true) ? 'light' : 'none');
  /** 屏幕边上指方向的光点：[{ id, x, y, far 几格, next 是不是单子上的下一盏, ask 今天点了菜 }]，家排头一个。 */
  Z.points = (s) => {
    const q = at(), far = (x, y) => Math.round(Math.hypot(x - q.x, y - q.y)), asks = Z.orders(s).map((o) => o.id), next = Z.next(s);
    return [{ id: 'home', x: px(M.START.x), y: px(M.START.y), far: far(M.START.x, M.START.y) }]
      .concat(Z.shown(s).filter((id) => id === next || asks.includes(id) || Z.chart(s)).map((id) => { const l = M.light(id); return { id, x: px(l.x), y: px(l.y), far: far(l.x, l.y), next: id === next, ask: asks.includes(id) }; }));
  };
  /** 墨先生给了海图没有：有了海图，去过的灯都在图上，点一下船自己开过去。 */
  Z.chart = (s) => G.Side.past(s, 'light4');

  // ---------- 每帧 ----------

  Z.update = (dt, s) => {
    const t = Z.trip, p = G.player;
    if (!t) return;
    t.t += dt;
    for (const k of ['dash', 'cool', 'swift', 'bump']) t[k] = Math.max(0, t[k] - dt);
    const n = Z.known(s).length;
    if (n !== G.map.n) { M.chart(G.map, n); G.bus.emit('sea:clear', { n }); }      // 听完一段故事，雾退开一圈
    const went = move(dt, s, t);
    if (Z.trip !== t) return;
    t.wake += went;
    if (Z.loaded()) t.warm = Math.max(0, t.warm - Z.COOL[level(s)] * dt);
    if (G.Fight.cur) return;
    drift(dt, s, t);
    school(dt, s, t);
    t.wait -= went;
    if (t.wait <= 0) meet(s, t);
    const q = at(), tossed = G.Crew.hail(s, q.x, q.y);
    if (tossed) gain(s, tossed);                       // 碰上自家的渔船，见 village/crew.js
    for (const l of M.LIGHTS) if (!t.seen[l.id] && Z.shown(s).includes(l.id) && M.off(l, q.x, q.y) < 13) { t.seen[l.id] = 1; G.bus.emit('sea:sight', { id: l.id, first: l.id === Z.next(s) }); }
    p.act = null;
    if (G.Tale.due(s) && s.clock >= DUSK) Z.back('due');
  };

  // ---------- 定期航线 ----------

  /** 这条航线为什么还开不了；能开是空串。 */
  Z.routeWhy = (s, id) => {
    if (s.sea.route[id]) return '这条航线已经通了';
    if (!Z.known(s).includes(id)) return '还没送到过这盏灯';
    const lack = Z.ROUTES[id].cost - s.coins;
    return lack > 0 ? `金币还差 ${lack}` : '';
  };
  Z.openRoute = (s, id) => {
    if (!Z.ROUTES[id] || Z.routeWhy(s, id)) return false;
    s.coins -= Z.ROUTES[id].cost;
    s.sea.route[id] = 1;
    G.bus.emit('sea:route', { id });
    return true;
  };
  /** 每天早上：航线上的船把金币和海货带回来；平时没收齐的那几单也作废（收过的都付过钱了）。 */
  Z.morning = (s) => {
    const got = s.daily.sea.morning, next = Z.next(s);
    for (const id of Object.keys(s.sea.got)) if (id !== next) delete s.sea.got[id];
    for (const id of Object.keys(Z.ROUTES)) {
      if (!s.sea.route[id]) continue;
      const r = Z.ROUTES[id];
      got.coins = (got.coins || 0) + r.coins;
      G.addCoins(s, r.coins, false);
      for (const it of Object.keys(r.goods)) { got[it] = (got[it] || 0) + r.goods[it]; G.addItem(s, it, r.goods[it], true); }
    }
  };
})(globalThis.G = globalThis.G || {});
