// 船工送晚饭：白天那一趟办完了，十七点以后渔船点着灯再跑一趟，把餐台上腾得出来的菜送给海上点了菜的渔火。接着 village/crew.js，不依赖 DOM。
// 客人先吃，厨师手空了才替灯备菜；头一回点菜、讲故事的那一单留给她自己。上菜、记账和她自己去送走的是同一份，见 places/sea.js 的 Z.feed，只是没有趁热那份加钱。
// state.crew.dine 天天替她送不送。
// state.daily.crew.dine = { on 0 没在跑 | 1 端菜、上船 | 2 在外头, n 今晚跑回来几趟, who [船上的人；停着的时候是上一趟的], at 几点动的身, to 几点回来, hold 船上的菜 { 菜: { n, fine, prime } }, share 哪几份是谁家的 { 灯: { 菜: 几份 } },
//   stops 这一趟去哪几家 [{ id, at 几点到, ok 送到了 }], k 停过几家, fed { 今晚船工送到的灯: 挣了多少 }, coins 今晚一共挣的, purse 这一趟收的，靠了岸才交, gift { 捎回来的谢礼 },
//   made { 厨师专门替灯备在台上的: 几份 }, ask 是她叫他们这就走的 }
(function (G) {
  'use strict';

  const C = G.Crew, Z = G.Sea, M = G.SeaMap;
  const PREP = 14;                               // 厨师几点起替灯备菜：午市收了摊，他正闲着
  const CALL = 20, LATE = 20.5, HOME = 22;       // 几点以后不再去端菜、不再开船；最晚几点靠岸
  const ROUND = 2;                               // 替灯备菜，料得先够每桌再吃这么多份
  const BAY = C.BAY = 0.28, KNOT = 520, STAY = 0.05;      // 开出（开进）海湾要多久；外头一个钟头开几格；靠上一盏灯停多久（钟头）
  const CUT = 0.2;                               // 菜钱分船工几成，当这一趟的辛苦钱
  const ROUGH = 1.15, WALK = 0.4;                // 风大，路上慢几成；从端菜到开船大约多久
  const LOOK = 0.04, SLACK = 0.5, STALL = 1.2;   // 隔多久看一眼餐台；头一位提着菜上了船，最多等别人多久；这么久还没走成就算了
  const RING = ['zheng', 'qian', 'cai', 'feng', 'mo', 'luo'];      // 绕一圈的次序
  const BOX = 'crew_box';                        // 手上提的食盒
  /** 渔船几级，一趟装得下几份菜：头一级刚够大商船那一单。 */
  C.MEALS = [0, 12, 16, 22, 28];

  const dine = (s) => s.daily.crew.dine, hands = C.hands, sizeOf = (hold) => Object.values(hold).reduce((n, h) => n + h.n, 0);
  const crewOf = (s) => dine(s).who.map((id) => s.residents.find((r) => r.id === id)).filter(Boolean), npcOf = (r) => G.npcs.find((n) => n.res === r);
  const bare = () => ({ hold: {}, share: {}, stops: [], k: 0, purse: 0, gift: {} });      // 空船
  let look = 0, first = 0;                       // 下回几点看餐台；头一位提着菜的几点上的船

  /** 今晚替不替她送：有船有人，出过海、认得路；他回来那天哪儿也不去。 */
  const running = (s) => C.level(s) > 0 && !!(s.crew.dine || dine(s).ask) && s.crew.trips > 0 && hands(s).length > 0 && G.Side.past(s, 'sea2') && !G.Tale.night && !G.Tale.due(s);
  /** 白天的活完了没有：东西搬完了，或者今天根本没出海。 */
  const idle = (s) => { const d = s.daily.crew; return d.on === 3 || (d.on === 0 && !C.going(s)); };
  /** 店开着，每样菜给后头的客人留几份：平常备的一半。少留了，客人点到没现成的，就得等着现做。 */
  const keep = (s) => Math.ceil(G.Residents.stockTarget(s) / 2);
  /** 店里还招呼着客人。 */
  const busy = (s) => s.open || !!G.Hours.due(s) || G.customers.length > 0;

  // ---------- 餐台上腾得出来的 ----------

  /**
   * 餐台上腾得出来给船工送的：{ 菜: 几份 }。客人点了的、订桌那一道不算，店开着每样再留几份，厨师专门替灯备的除外；外镇菜、鱼宴的主题菜、今天的特供也留着。
   * p 是 G.Orders.plan(s)；ask 是她叫他们走的，只留客人点了的；stove 是灶上没主的也算上。
   */
  C.larder = (s, p, ask, stove) => {
    const { made } = dine(s), note = G.Booking.today(s), due = note && (note.state === '' || note.state === 'in') ? note.dish : '', less = ask || !busy(s) ? 0 : keep(s), out = {};
    for (const id of Object.keys(stove ? Object.assign({}, p.coming, p.have) : p.have)) {
      if (id === due || (!ask && (G.RECIPES[id].town || G.Feast.hot(s, id) || s.daily.special === id))) continue;
      const have = (p.have[id] || 0) + (stove ? p.coming[id] || 0 : 0), n = Math.max(have - less, Math.min(have, made[id] || 0));
      if (n > 0) out[id] = n;
    }
    return out;
  };
  /** 船工送得了的单子：讲故事的归她，她船上带齐了的也归她。 */
  const open = (s) => { const aboard = Z.mine(s); return Z.orders(s).filter((o) => !o.story && !aboard.includes(o.id)); };

  /** 这几位一趟装得下几份：有手巧的，多装两成。 */
  C.berth = (s, who) => Math.round(C.MEALS[C.level(s)] * (C.knack(s, who || hands(s), 'deft') ? 1.2 : 1));

  // ---------- 走哪条路 ----------

  /** 船在这盏灯跟前停哪儿：朝着海图当中的那一侧，绕圈的时候谁也不挡。 */
  function beside(id) {
    const l = M.light(id), dx = 110 - l.x, dy = 105 - l.y, d = Math.hypot(dx, dy);
    return { x: l.x + dx / d * (l.r + 2) * l.wide, y: l.y + dy / d * (l.r + 2) };
  }
  /** t 点开船，去这几家：{ stops: [{ id, at }], to 几点回来 }。眼尖、胆大的，夜里也敢开快一点。 */
  function route(s, who, ids, t) {
    const pace = KNOT / ((C.rough(s) ? ROUGH : 1) * (1 - Math.max(C.knack(s, who, 'eye'), C.knack(s, who, 'bold'))));
    let at = t + BAY, x = C.MOUTH[0], y = C.MOUTH[2];
    const stops = RING.filter((id) => ids.includes(id)).map((id) => {
      const p = beside(id), stop = { id, at: at + Math.hypot(p.x - x, p.y - y) / pace };
      at = stop.at + STAY; x = p.x; y = p.y;
      return stop;
    });
    return { stops, to: at + Math.hypot(C.MOUTH[1] - x, C.MOUTH[2] - y) / pace + BAY };
  }
  /** 赶不及在 HOME 以前靠岸，就先不去最费工夫的那家。 */
  function trim(s, who, ids, t) {
    let r = route(s, who, ids, t);
    while (ids.length && r.to > HOME) {
      const less = ids.map((id) => ids.filter((q) => q !== id)).sort((a, b) => route(s, who, a, t).to - route(s, who, b, t).to)[0];
      ids = less; r = route(s, who, ids, t);
    }
    return r;
  }

  // 她也在海上，看得见船走到了哪儿：一程一程直着开，中间有礁石就从旁边绕过去
  let track = { key: '', list: [] };
  const clear = (a, b) => !M.ROCKS.some((r) => {
    const dx = b.x - a.x, dy = b.y - a.y, k = G.clamp(((r.x - a.x) * dx + (r.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(a.x + dx * k - r.x, a.y + dy * k - r.y) < r.r + 1.4;
  });
  function points(s) {
    const q = dine(s), key = [s.day, q.at, ...q.stops.map((p) => p.id)].join();
    if (track.key === key) return track.list;
    const list = [{ x: C.MOUTH[0], y: C.MOUTH[2], t: q.at + BAY }];
    const to = (x, y, t) => {
      const a = list[list.length - 1], b = { x, y, t }, d = Math.hypot(x - a.x, y - a.y) || 1;
      for (let k = 1; !clear(a, b) && k <= 14; k++) {
        const off = Math.ceil(k / 2) * 3 * (k % 2 ? 1 : -1), m = { x: (a.x + x) / 2 - (y - a.y) / d * off, y: (a.y + y) / 2 + (x - a.x) / d * off, t: (a.t + t) / 2 };
        if (clear(a, m) && clear(m, b)) { list.push(m); break; }
      }
      list.push(b);
    };
    for (const p of q.stops) { const c = beside(p.id); to(c.x, c.y, p.at); list.push({ x: c.x, y: c.y, t: p.at + STAY, stay: true }); }
    to(C.MOUTH[1], C.MOUTH[2], q.to - BAY);
    track = { key, list };
    return list;
  }
  /** t 点的时候，送晚饭的船在海图的哪儿：{ x, y, bow 船头朝哪边, go 走得多快 }。靠在灯跟前，船头还朝着来的方向。 */
  C.round = (s, t) => {
    const list = points(s), n = list.findIndex((p) => p.t > t), i = n < 0 ? list.length - 1 : Math.max(1, n), a = list[i - 1], b = list[i], k = G.clamp((t - a.t) / (b.t - a.t || 1), 0, 1), from = b.stay ? list[i - 2] : a;
    return { x: G.lerp(a.x, b.x, k), y: G.lerp(a.y, b.y, k), bow: Math.atan2(b.y - from.y, b.x - from.x), go: b.stay ? 0.2 : 1 };
  };

  // ---------- 一趟 ----------

  /** 这几家的菜从 left 里都凑得齐，一家一份配好：{ 灯: { 菜: 几份 } }；凑不齐、装不下是 null。讲故事那一单也在里头的话，只替她留出来，不配。 */
  function gather(s, orders, left, most) {
    const got = Z.share(s, orders, Object.assign({}, left)), mine = orders.filter((o) => !o.story);
    return G.sum(mine.map(Z.lack)) > most || orders.some((o) => !got[o.id].full) ? null : Object.fromEntries(mine.map((o) => [o.id, got[o.id].box]));
  }
  /** 讲故事那一单台上凑得齐，就替她留着：[那一单]；凑不齐、没有是空的。 */
  const hers = (s, left) => Z.orders(s).filter((o) => o.story && gather(s, [o], left, 0));
  /** 装船，t 点的事：凑得齐的、赶得回来的都带上，一份菜摊到路费多的先装。一家也凑不齐返回 false。 */
  function pack(s, who, t) {
    const q = dine(s), left = C.larder(s, G.Orders.plan(s), q.ask), kept = hers(s, left), most = C.berth(s, who), fare = (o) => Z.FARE[o.id] / Z.lack(o);
    let list = [];
    for (const o of open(s).sort((a, b) => fare(b) - fare(a))) if (gather(s, kept.concat(list, o), left, most)) list.push(o);
    const { stops } = trim(s, who, list.map((o) => o.id), t + WALK);
    list = list.filter((o) => stops.some((p) => p.id === o.id));
    if (!list.length) return false;
    q.share = gather(s, kept.concat(list), left, most);
    for (const box of Object.values(q.share)) for (const id of Object.keys(box)) {
      Z.take(s, q.hold, id, box[id], false);                    // 完美的留给店里的客人
      if (q.made[id] && !((q.made[id] -= box[id]) > 0)) delete q.made[id];
    }
    q.stops = stops;
    return true;
  }
  const beached = (r, i) => { const n = C.seat(r, false); if (n) { G.Actor.place(n.actor, C.GANG[i % 3].x, C.GANG[i % 3].y); n.actor.dir = 'up'; } };
  /** 这几位不去了：上了船的下来，手上的放下。 */
  const drop = (list) => list.forEach((r, i) => { const n = npcOf(r); if (n && n.sea) beached(r, i); else if (n) { n.dest = null; n.box = false; n.actor.carry = null; } });
  /** 走不成了：菜放回餐台，人散了。at 是哪位船工站在餐台前头，扑了个空。 */
  function undo(s, at) {
    const q = dine(s), ask = q.ask;
    Z.unload(s, q.hold);
    drop(crewOf(s));
    Object.assign(q, { on: 0, ask: 0 }, bare());
    C.say('crew:undo', Object.assign({ ask }, at));
  }
  /** 开船。临走再算一遍，赶不回来的就不去了。 */
  function cast(s, who, t) {
    const q = dine(s), r = trim(s, who, q.stops.map((p) => p.id), t);
    if (!who.length || !r.stops.length || t > LATE) return undo(s);
    drop(crewOf(s).filter((x) => !who.includes(x)));            // 半路换了岗的、没赶上的
    Object.assign(q, { on: 2, who: who.map((x) => x.id), at: t, to: r.to, stops: r.stops, k: 0 });
    for (const x of who) { x.shift = 'sailor'; C.gift(s, x); C.seat(x, true); }
    C.say('crew:dine', { who, ids: q.stops.map((p) => p.id), n: sizeOf(q.hold), to: q.to });
  }
  /** 靠上下一盏灯：菜照原价，分船工两成；路费照给。她先送到了的，船上那几份原样带回去。 */
  function call(s) {
    const q = dine(s), stop = q.stops[q.k++], o = Z.orders(s).find((x) => x.id === stop.id && !x.story), r = o && Z.feed(s, o, q.hold, 1 - CUT, q.share[o.id]);
    if (!r) return;
    const coins = r.coins + (r.done ? Math.round(Z.FARE[o.id] * (1 + C.knack(s, crewOf(s), 'loud'))) : 0);
    q.purse += coins;
    if (!r.done) return;
    stop.ok = 1;
    q.fed[o.id] = coins;
    for (const id of Object.keys(r.gift || {})) q.gift[id] = (q.gift[id] || 0) + r.gift[id];
    C.say('crew:fed', { id: o.id, coins, dishes: r.dishes });
  }
  /** 日记上添一笔：今天那一页还在就接着写，没有就另起一页。 */
  function jot(s, who, ids, coins, say) {
    const last = s.crew.log[s.crew.log.length - 1], today = !!last && last.d === s.day;
    const e = today ? last : { d: s.day, job: '', sea: '', who: who.map((r) => r.name), gift: who.map((r) => C.gift(s, r)), got: {}, sold: 0, coins: 0, find: '', seed: '', rough: C.rough(s) ? 1 : 0, id: '', read: 1 };
    if (!today) s.crew.log = s.crew.log.concat(e).slice(-C.LOG);
    const was = e.dine || { fed: [], coins: 0, say: null };
    e.dine = { fed: was.fed.concat(ids), coins: was.coins + coins, say: say || was.say };
  }
  /** 靠岸：钱和谢礼交给她，没送出去的放回餐台，日记上添一行。 */
  function land(s) {
    const q = dine(s), who = crewOf(s), ids = q.stops.filter((p) => p.ok).map((p) => p.id), left = sizeOf(q.hold), tale = Z.orders(s).find((o) => o.story), { purse, gift } = q;
    Z.unload(s, q.hold);
    G.addCoins(s, purse, false);                                // 和白天那趟一样，不算小馆的营业收入
    for (const id of Object.keys(gift)) G.addItem(s, id, gift[id], true);
    who.forEach(beached);
    const say = ids.length && C.word ? C.word(s, ids) : null;    // 捎话那一册是晚到的，见 art/crewbook.js
    Object.assign(q, { on: 0, n: q.n + 1, coins: q.coins + purse, ask: 0 }, bare());
    look = 0;
    if (ids.length) jot(s, who, ids, purse, say);
    C.say('crew:dined', { who, ids, coins: purse, gift, left, story: tale ? tale.id : '', word: say });
  }

  /** 每一下：该去端菜了叫人，人齐了开船，一家一家送，到点靠岸。 */
  C.evening = (s) => {
    const q = dine(s);
    if (q.on === 2) {
      while (q.k < q.stops.length && s.clock >= q.stops[q.k].at) call(s);
      if (s.clock >= q.to) land(s);
    } else if (q.on === 1) {
      const all = crewOf(s).filter((r) => r.job === 'sailor'), here = all.filter((r) => (npcOf(r) || {}).sea), ready = here.some((r) => npcOf(r).box);
      if (!all.length || (!s.crew.dine && !q.ask && !sizeOf(q.hold))) undo(s);                      // 都换了岗；菜还没端就改了主意
      else if (ready && (here.length === all.length || s.clock - first > SLACK)) cast(s, here, s.clock);
      else if (s.clock - q.at > STALL) undo(s);
    } else if (s.clock >= Z.LIT + LOOK && s.clock < CALL && s.clock >= look && C.level(s)) {
      look = s.clock + LOOK;
      if (running(s) && idle(s) && !G.Glow.active() && enough(s, false)) start(s);
    }
  };
  /** 餐台上凑得齐、又赶得回来的，有没有一盏。 */
  function enough(s, ask) {
    const list = open(s), left = list.length ? C.larder(s, G.Orders.plan(s), ask) : {}, kept = hers(s, left);
    return list.some((o) => gather(s, kept.concat(o), left, C.berth(s)) && trim(s, hands(s), [o.id], s.clock + 2 * WALK).stops.length);
  }
  function start(s) {
    const q = dine(s);
    Object.assign(q, { on: 1, who: hands(s).slice(0, G.BUILDINGS.trawler.crew[C.level(s)]).map((r) => r.id), at: s.clock }, bare());
    for (const r of crewOf(s)) { const n = npcOf(r); if (n) { n.box = false; n.dest = null; } }
    C.say('crew:fetch', { first: !s.flags.dined });
    s.flags.dined = true;
  }
  /** 船工的一步：头两位去餐台把菜端走，另一位先上船点灯。归它管返回 true，见 C.step。 */
  C.fetch = (n, dt, s) => {
    const q = dine(s), r = n.res, a = n.actor, i = q.who.indexOf(r.id), R = G.Residents;
    if (q.on !== 1 || i < 0 || r.job !== 'sailor' || n.soak) return false;                          // 正泡着汤的，起来了再来
    if (i < 2 && !n.box) {
      const at = G.map.restaurant.pickup;
      R.go(n, at[i % at.length]);
      if (!R.there(n, dt)) return true;
      const fresh = !sizeOf(q.hold);
      if (fresh && !pack(s, crewOf(s), s.clock)) { undo(s, { x: a.x, y: a.y }); return true; }      // 走过来这一会儿，客人先点走了
      n.box = true;
      a.dir = 'up';
      a.carry = BOX;
      a.act = { type: 'grab', t: 0, dur: 0.3 };
      if (fresh) C.say('crew:take', { resident: r, n: sizeOf(q.hold), ids: q.stops.map((p) => p.id), x: a.x, y: a.y });
      return true;
    }
    R.go(n, C.GANG[0]);
    if (!R.there(n, dt)) return true;
    if (n.box && !G.npcs.some((o) => o.sea && o.box)) first = s.clock;
    C.seat(r, true);
    C.say('crew:aboard', { resident: r, n: C.aboard(), x: a.x, y: a.y });
    return true;
  };

  /** 睡下了：在外头的算送到了，端在手上的替她送走，没动身的照餐台上有的也跑完，见 C.settle。 */
  C.closing = (s) => {
    const q = dine(s), finish = () => { while (q.k < q.stops.length) call(s); land(s); };
    if (q.on === 1) { if (sizeOf(q.hold)) cast(s, crewOf(s), s.clock); else undo(s); }
    if (q.on === 2) finish();
    for (let t = Math.max(s.clock, q.to, Z.LIT); t < CALL && running(s) && pack(s, hands(s), t); t = q.to) {
      cast(s, hands(s).slice(0, G.BUILDINGS.trawler.crew[C.level(s)]), t + WALK);
      if (q.on !== 2) break;
      finish();
    }
  };
  /** 早上、读档：在外头的坐回船上；端着菜的再去餐台打个转。 */
  C.rejoin = (s) => { look = first = 0; if (dine(s).on === 2) for (const r of crewOf(s)) C.seat(r, true); };

  // ---------- 问得到的 ----------

  /** 船上带着这盏灯的饭，正送过去。 */
  C.bound = (s, id) => { const q = dine(s); return q.stops.some((p, i) => p.id === id && i >= q.k); };
  /** 这盏灯今晚的饭归谁：'fed' 船工送到了 | 'way' 正送过去 | 'soon' 回头替她送 | '' 得她自己去。 */
  C.hand = (s, id) => {
    const q = dine(s);
    if (q.fed[id]) return 'fed';
    if (!Z.orders(s).some((o) => o.id === id && !o.story)) return '';
    if (C.bound(s, id)) return 'way';
    if (Z.mine(s).includes(id)) return '';
    return running(s) && s.clock < CALL && !(q.on === 2 && q.to >= CALL) ? 'soon' : '';
  };
  /** 今晚船工一共送到几盏、挣了多少：{ n, coins }；没送是 null。日结用。 */
  C.dined = (s) => { const q = dine(s), n = Object.keys(q.fed).length; return n ? { n, coins: q.coins } : null; };
  /** 今晚还有没有要他们送的。 */
  C.due = (s) => s.clock < CALL && running(s) && open(s).length > 0;
  /** 今晚压根儿走不了，或者已经在跑了：为什么。 */
  function stuck(s) {
    const q = dine(s), list = Z.orders(s);
    if (!C.level(s) || !hands(s).length) return '渔船上还没有船工';
    if (!s.crew.trips) return '等船工白天跑过一趟，认得路了再说';
    if (G.Tale.night || G.Tale.due(s)) return '他今晚就到了，哪儿也不去';
    if (q.on) return q.on === 1 ? '正往船上端菜，这就走' : `送晚饭去了，${Math.ceil(q.to)} 点以前回来`;
    if (list.every((o) => o.story)) return list.length ? '剩下那一盏，得你亲自去' : '今晚点菜的都送到了';
    return s.clock >= CALL ? '太晚了，船工不出海了' : '';
  }
  /** 有人点了菜，这会儿还走不开：为什么。 */
  const held = (s) => (!idle(s) ? '白天的鱼还没搬完' : G.Glow.active() ? '渔火亮着，先紧着店里' : '');
  /** 现在为什么叫不动他们；叫得动是空串。 */
  C.dineWhy = (s) => stuck(s) || (s.clock < Z.LIT ? `海上的灯 ${Z.LIT} 点才亮` : held(s) || (enough(s, true) ? '' : '台上腾得出来的菜，还不够一盏灯的'));
  /** 今晚送晚饭的情形，一句话：渔船、船坞两块面板上都写它。 */
  C.tonight = (s) => {
    const sum = C.dined(s), done = sum ? `今晚送到 ${sum.n} 盏，挣了 ${sum.coins} 金币` : '', no = stuck(s), left = no ? 0 : open(s).length;
    if (dine(s).on === 2) return `正挨家送${sum ? `，送到 ${sum.n} 盏了` : ''}，${Math.ceil(dine(s).to)} 点以前回来`;
    if (no) return dine(s).on ? no : done || no;
    if (!s.crew.dine) return `${done && `${done}。`}还有 ${left} 盏灯，得你自己去送`;
    if (s.clock < Z.LIT) return `今晚 ${left} 盏灯点了菜，${Z.LIT} 点以后送去，菜钱分他们两成`;
    return done ? `${done}。剩下的等菜够了再去` : held(s) || (enough(s, false) ? '台上的菜够了，这就来端' : '等台上的菜够一盏灯的，就送去');
  };
  /** 叫他们这就走一趟，开关关着也走，只走这一趟。走不了返回 false。 */
  C.callDine = (s) => { if (C.dineWhy(s)) return false; dine(s).ask = 1; start(s); return true; };
  /** 傍晚这一趟里，这位船工在做什么；不相干是空串。 */
  C.dining = (s, r, n) => {
    const q = dine(s);
    if (!q.on || !q.who.includes(r.id)) return '';
    if (q.on === 2) return `在海上送晚饭，${Math.ceil(q.to)} 点以前回来`;
    return n && n.sea ? '在船上点着灯，人齐了就去送晚饭' : n && !n.box && q.who.indexOf(r.id) < 2 ? '去餐台端菜，给海上的灯送晚饭' : '往船上走，这就去送晚饭';
  };

  // ---------- 厨师替灯备菜 ----------

  /** 这会儿厨师手空了，要不要替灯备着。 */
  C.cooks = (s) => s.clock >= PREP && C.due(s);
  const rare = (id) => Object.keys(G.RECIPES[id].needs).some((it) => { const f = G.FISH[it]; return !!f && !!(f.wily || f.daily || f.town); });
  /**
   * 替灯备哪一道，没得备是空串。plan 是 G.Orders.plan(s)，spare(菜) 是料还够做几回（留给别处的已经扣掉）。
   * 客人在先：总空着一眼灶等他们点菜；店开着，台上样样备够了才轮到灯；料也得先够他们吃的。
   * 差得最少的那一单先凑齐，讲故事的也替她备着；凑不齐的不动手。料最多的先做。
   */
  C.dish = (s, plan, spare) => {
    if (!C.cooks(s) || G.Cooking.pending(s) >= Math.max(G.stoveDef(s).slots - 1, s.open ? 0 : 1)) return '';
    const { made } = dine(s), menu = G.Orders.menu(s).filter((id) => !G.RECIPES[id].town && G.Craft.taught(s, id) && !rare(id) && spare(id) > 0);
    if (busy(s) && menu.some((id) => (plan.have[id] || 0) + (plan.coming[id] || 0) - (made[id] || 0) < keep(s))) return '';
    const aboard = Z.mine(s), list = Z.wants(s).filter((o) => !aboard.includes(o.id)), share = Z.share(s, list, C.larder(s, plan, false, true)), rest = G.Orders.meals(s) - ROUND * G.tableCount(s);
    let best = null;
    for (const o of list) {
      const lack = o.parts.map((p, i) => p.n - p.got - share[o.id].on[i]), n = G.sum(lack);
      if (!n || n > rest || (best && best.n <= n)) continue;
      const can = o.parts.map((p, i) => (lack[i] ? menu.filter((id) => Z.KINDS[p.kind](id)) : []));
      if (can.every((ids, i) => ids.reduce((k, id) => k + spare(id) * G.serves(id), 0) >= lack[i])) best = { n, ids: can.find((ids) => ids.length) };
    }
    return best ? best.ids.sort((a, b) => spare(b) - spare(a) || G.menuPrice(s, b) - G.menuPrice(s, a))[0] : '';
  };
  /** 厨师替灯下了这道菜：记着，端菜的时候不用再给客人留。 */
  C.booked = (s, id) => { const { made } = dine(s); made[id] = (made[id] || 0) + G.serves(id); };

  // ---------- 存档 ----------

  /** 读档：坏的收拾干净；跑不下去的那一趟作罢，菜回到台上，收了的钱照给。 */
  C.wash = (s, { isObj, whole, pickOf }) => {
    const d = s.daily.crew, lamp = (id) => !!M.light(id), few = (o, ok) => pickOf(o, (k, v) => ok(k) && Number.isInteger(v) && v > 0);
    const q = d.dine = Object.assign({}, G.newDaily(s.day).crew.dine, isObj(d.dine) ? d.dine : null);
    s.crew.dine = s.crew.dine !== false;
    for (const k of ['n', 'k', 'coins', 'purse', 'ask']) q[k] = whole(q[k]);
    q.who = (Array.isArray(q.who) ? q.who : []).filter((id) => s.residents.some((r) => r.id === id));
    q.hold = Object.fromEntries(Object.entries(pickOf(q.hold, (id, h) => G.RECIPES[id] && isObj(h) && whole(h.n) > 0)).map(([id, h]) => [id, { n: whole(h.n), fine: whole(h.fine, h.n), prime: whole(h.prime, h.n) }]));
    q.stops = (Array.isArray(q.stops) ? q.stops : []).filter((p) => isObj(p) && lamp(p.id) && Number.isFinite(p.at));
    q.share = pickOf(q.share, (id, box) => lamp(id) && isObj(box));
    q.fed = few(q.fed, lamp); q.gift = few(q.gift, (id) => !!G.ITEMS[id]); q.made = few(q.made, (id) => !!G.RECIPES[id]);
    const ok = q.who.length && Number.isFinite(q.at) && (q.on === 1 || (q.on === 2 && q.stops.length && Number.isFinite(q.to)));
    if (ok) return;
    Z.unload(s, q.hold);
    s.coins += q.purse;
    Object.assign(q, { on: 0, at: +q.at || 0, to: +q.to || 0 }, bare());
  };
})(globalThis.G = globalThis.G || {});
