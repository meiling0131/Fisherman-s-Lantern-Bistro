// 渔船：雇来的船工白天开一趟，清早解缆、下午靠岸，打鱼、卖货、探路三样挑一样；傍晚再跑一趟送晚饭，另写在 places/crewnight.js。她自己那条船和定期航线在 places/sea.js，两不相干。不依赖 DOM。
// 出处：《潜水员戴夫》的派遣：人派出去，隔一阵带东西回来（https://gamepressure.com/dave-the-diver/how-to-use-the-dispatch-command/z410d78）。
// state.crew = { job 天天干哪样, sea 去哪片海, want { 点名要的鱼: 1 }, off { 不卖的: 1 }, keep 卖货时每样留几条, name 新渔场叫什么, trips 出过几趟, n { 哪样差事: 几趟 },
//   found 探到第几样了, seen { 日记哪一页: 第几趟写的 }, tale { 连着的故事: 讲到第几段 }, log [最近十二天，见 C.land；read 是念过了，dine 是晚上送饭那一笔], dine 见 crewnight.js, ask null | { id 问的是哪一页, pick 挑了第几样，-1 还没挑 } }
// state.daily.crew = { on 0 停着 | 1 在外头 | 2 靠了岸，东西还没搬完 | 3 办完了, who [船上的人], job, sea, at 几点解的缆, load { 装去卖的 }, due 说好的价钱,
//   goods { 还没往仓库送的 }, ship 里头几条还在船上、没提到沙滩, all 带回来几件, coins, find 探到什么, met 今天在海上碰过面了 }
// 船工的本事记在居民身上，换了岗也还在：r.sea = { k 哪一样, n 出过几趟 }。
(function (G) {
  'use strict';

  const C = (G.Crew = {});
  C.CAST = 6.6; C.BACK = 16;                     // 几点解缆、几点靠岸
  const LEAVE = 0.5, COME = 0.45;                // 开出海湾、开进来各要多久（游戏小时）
  const NOON = 12;                               // 过了这个钟点，今天就不出海了
  const EARLY = 10.75;                           // 这以前解缆都算一整天；头一趟最晚等老板娘到这时候
  const SLACK = 0.5;                             // 头一位上了船，最多再等别人多久
  const TIDY = 1.4;                              // 靠岸这么久还没搬完，剩下的一起进仓库
  const ROUGH = 0.22, DELAY = 0.35, LESS = 0.12; // 风多大算风大；晚多久回来，少带几成
  const LOG = C.LOG = 12;                        // 日记留最近几天
  const MEET = C.MEET = 5.5;                     // 在海上，离多近算碰了面（格）

  const level = C.level = (s) => s.buildings.trawler || 0;
  /** 岗位上的船工，先来的在前。 */
  const hands = C.hands = (s) => s.residents.filter((r) => r.job === 'sailor');
  const crewOf = (s) => s.daily.crew.who.map((id) => s.residents.find((r) => r.id === id)).filter(Boolean);
  const npcOf = (r) => G.npcs.find((n) => n.res === r);

  // ---------- 去哪片海 ----------

  // lamps 听过几盏渔火的故事才认得路，lv 要几级的船，k 这片海富不富，gets 打得到什么。own 那一片要海图拼齐
  C.SEAS = {
    near: { name: '湾口', lamps: 0, lv: 1, k: 1, gets: ['hairtail', 'squid', 'bream', 'sardine'] },
    pearl: { name: '珠湾', lamps: 2, lv: 1, k: 1.03, gets: ['urchin', 'lobster', 'croaker'] },
    anchor: { name: '外锚地', lamps: 3, lv: 2, k: 1.06, gets: ['croaker', 'hairtail', 'flyfish'] },
    reef: { name: '乱礁外头', lamps: 5, lv: 3, k: 1.09, gets: ['grouper', 'lobster', 'urchin'] },
    far: { name: '远海', lamps: 6, lv: 4, k: 1.12, gets: ['sailfish', 'tuna', 'flyfish', 'grouper'] },
    own: { name: '新渔场', lamps: 0, lv: 4, k: 1.12, chart: true, gets: ['sailfish', 'grouper', 'lobster', 'urchin', 'croaker', 'hairtail', 'flyfish'] },
  };
  /** 新渔场叫什么：海图是一趟一趟拼出来的，名字由她起。 */
  C.NAMES = ['灯下', '不着急湾', '便宜海'];
  C.seaName = (s, id) => (id === 'own' && s.crew.name) || C.SEAS[id].name;
  function shut(s, id) {
    const q = C.SEAS[id], n = G.Sea.known(s).length;
    if (level(s) < q.lv) return `要 ${q.lv} 级的渔船才去得了`;
    if (q.chart && s.crew.found < C.CHART) return '海图拼齐了，才找得着路';
    return n < q.lamps ? `再给 ${q.lamps - n} 盏渔火送过饭，就认得路` : '';
  }
  /** 每片海去得了没有：[{ id, name, gets, why 去不了的缘故，去得了是空串 }]。 */
  C.seas = (s) => Object.keys(C.SEAS).map((id) => ({ id, name: C.seaName(s, id), gets: C.SEAS[id].gets, why: shut(s, id) }));
  /** 今天去哪片：挑过的那片，去不了就在湾口。 */
  const seaOf = C.seaOf = (s) => (C.SEAS[s.crew.sea] && !shut(s, s.crew.sea) ? s.crew.sea : 'near');
  /** 船上叫得出名字的鱼，全部。 */
  C.CATCH = [...new Set(Object.values(C.SEAS).flatMap((q) => q.gets))];

  // ---------- 船工的本事 ----------

  C.GIFTS = {      // night 是送晚饭的时候怎么样，见 places/crewnight.js
    eye: { name: '眼尖', job: 'fish', text: '远远看得见鱼影子，打鱼多打', night: '夜里送饭，也看得清路' },
    loud: { name: '嗓门大', job: 'sell', text: '隔着两条船也讲得成价，卖货卖得贵', night: '送饭的路费，多要得到' },
    bold: { name: '胆大', job: 'scout', text: '船再小也敢往外闯一程，探路多带钱', night: '摸黑送饭，也敢快开' },
    deft: { name: '手巧', job: 'all', text: '网不破、缆不断，风大也不少带，多装两成回家', night: '食盒也多码两成' },
  };
  const UPS = [0, 8, 20], EDGE = [0, 0.1, 0.15, 0.2];      // 出过几趟长一颗星；几颗星多几成
  /** 这位船工的本事是哪一样。头一回当船工就定下，尽量跟别人不一样。 */
  C.gift = (s, r) => {
    if (!r.sea) {
      const ids = Object.keys(C.GIFTS), used = hands(s).filter((q) => q !== r && q.sea).map((q) => q.sea.k), free = ids.filter((k) => !used.includes(k));
      r.sea = { k: free[Math.floor(G.hash2(r.look, 7) * free.length)] || ids[0], n: 0 };
    }
    return r.sea.k;
  };
  const starsAt = (n) => UPS.filter((k) => n >= k).length;
  /** 本事几颗星（1–3）。 */
  C.stars = (r) => starsAt(r.sea ? r.sea.n : 0);
  /** 还差几趟长下一颗；满了是 0。 */
  C.toGrow = (r) => { const at = UPS.find((k) => k > (r.sea ? r.sea.n : 0)); return at ? at - (r.sea ? r.sea.n : 0) : 0; };
  /** 船上有没有会这一手的：多几成，没有是 0。 */
  const knack = C.knack = (s, who, k) => who.reduce((n, r) => (C.gift(s, r) === k ? Math.max(n, EDGE[C.stars(r)]) : n), 0);

  // ---------- 账 ----------
  // 一趟一共值 V 金币：船几级 × 几位船工的手艺 × 去的海富不富。打鱼带回家的按收货摊的平价算在 V 里头，其余在外头卖掉。
  // 一级一位学徒一天净挣一千上下，满级三位行家八千上下，见 tests/crew.test.js。

  const UNIT = [0, 1120, 1250, 1360, 1460];
  const HAND = [0, 1, 1.12, 1.25, 1.4, 1.6];     // 手艺一到五级，一个人顶几个
  const HOLD = [0, 40, 80, 120, 160];            // 装去卖的，最多几条
  const HOME = [0, 10, 16, 22, 30];              // 打的鱼最多带回家几条
  const PLENTY = 40, FEW = 6;                    // 家里一种有这么多就不带了；仓库满着的时候，只补到这么多
  const FULL = 0.85;                             // 没点名的，只把鱼篓装到几成：剩下的留给手抓的，跟机器一个规矩，见 auto.js
  const SELL = 1.35;                             // 卖货比收货摊贵几成；外头的买主，一天最多掏 V 这么多
  const LEAST = 8;                               // 凑不到这么多条，就不值得去卖
  const SCOUT = 0.35;                            // 探路顺手挣的，是打鱼的几成
  C.KEEP = [10, 20, 40, 80];

  const plain = (id) => G.Bazaar.plain(id);
  /** 今天风大不大：风大晚回来一点，也少打一点。 */
  C.rough = (s) => G.Sea.wind(s).k > ROUGH;
  /** 今天几点靠岸：总在两市中间。 */
  C.landAt = (s) => C.BACK + (C.rough(s) ? DELAY : 0);
  /** 这几位出一整天，一共值多少金币（风平浪静、不走运也不倒霉）。sea 是哪片海。 */
  C.worth = (s, who, sea) => UNIT[level(s)] * who.reduce((n, r) => n + HAND[G.Residents.skill(r)], 0) * C.SEAS[sea].k;
  /** 去得了的海里最富的一片：卖货、探路照它算。 */
  const best = (s) => C.seas(s).filter((q) => !q.why).sort((a, b) => C.SEAS[b.id].k - C.SEAS[a.id].k)[0].id;

  /** 哪几样堆多了、能卖几条：留下的、鱼宴订桌货船要的都不算。金鳟不卖；外镇背回来的鱼是她自己跑腿的，也不卖。 */
  C.spare = (s) => {
    const out = {}, hold = [G.Feast.reserve(s), G.Booking.reserve(s), G.Boat.reserve(s)];
    for (const id of Object.keys(s.inv)) {
      const f = G.FISH[id];
      if (!f || f.daily || f.wily || (f.town && f.town !== 'sea') || s.crew.off[id]) continue;
      const n = Math.floor(s.inv[id]) - s.crew.keep - hold.reduce((k, o) => k + (o[id] || 0), 0);
      if (n > 0) out[id] = n;
    }
    return out;
  };
  /**
   * 卖货这一趟装什么：{ list, n 几条, coins 卖多少, full '' | 'hold' 舱满了 | 'coins' 再多外头也买不下 }。
   * 外头掏得出的钱平摊到每一格舱里，够得着的先挑值钱的：钱和舱位都用满。
   */
  C.hold = (s, who) => {
    const crew = who || hands(s), more = 1 + knack(s, crew, 'loud'), purse = C.worth(s, crew, best(s)) * more, rest = C.spare(s), list = {};
    const price = (id) => plain(id) * SELL * more, ids = Object.keys(rest).sort((a, b) => plain(b) - plain(a) || rest[b] - rest[a]);
    let sum = 0, n = 0, full = '';
    for (const cap = HOLD[level(s)]; n < cap; n++) {
      const open = ids.filter((id) => rest[id] > 0 && price(id) <= purse - sum), per = (purse - sum) / (cap - n);
      if (!open.length) { full = ids.some((id) => rest[id] > 0) ? 'coins' : ''; break; }
      const id = open.find((q) => price(q) <= per) || open[open.length - 1];
      list[id] = (list[id] || 0) + 1;
      rest[id]--;
      sum += price(id);
    }
    return { list, n, coins: Math.round(sum), full: full || (n >= HOLD[level(s)] && n ? 'hold' : '') };
  };

  /** 打上来的鱼带哪几条回家：点名的先带，没点名哪样缺先带哪样，备够了就不带；其余在外头卖掉。 */
  function catchOf(s, who, sea, value) {
    const all = C.SEAS[sea].gets, asked = all.filter((id) => s.crew.want[id]), pool = asked.length ? asked : all, goods = {};
    let left = value, room = Math.floor(G.fishCap(s) * (asked.length ? 1 : FULL)) - G.fishCount(s);
    for (let i = Math.round(HOME[level(s)] * (knack(s, who, 'deft') ? 1.2 : 1)); i > 0; i--) {
      const most = room > 0 ? PLENTY : FEW, open = pool.filter((id) => (s.inv[id] || 0) + (goods[id] || 0) < most && plain(id) <= left);
      if (!open.length) break;
      const id = G.Auto.pick(s, open, goods);
      goods[id] = (goods[id] || 0) + 1;
      left -= plain(id);
      room--;
    }
    return { goods, coins: Math.round(left) };
  }

  // ---------- 探路 ----------

  // 一趟一样，按顺序来；lv 要几级的船。give 是当场给的好处，摆设归进小屋的箱子。话在日记里，见 art/crewbook.js
  C.FINDS = [
    { id: 'chart1', name: '海图一角', lv: 1 },
    { id: 'float', name: '玻璃浮球', lv: 1, decor: 'floatlamp' },
    { id: 'bottle', name: '一只瓶子', lv: 1 },
    { id: 'seed1', name: '一包种子', lv: 1, seed: true },
    { id: 'chart2', name: '海图第二角', lv: 2 },
    { id: 'isle', name: '会挪窝的岛', lv: 2, lot: 1 },
    { id: 'helm', name: '旧船舵', lv: 2, decor: 'helm' },
    { id: 'chart3', name: '海图第三角', lv: 3 },
    { id: 'bell', name: '小铜钟', lv: 3, decor: 'seabell' },
    { id: 'whale', name: '鲸骨凳', lv: 3, decor: 'whalestool' },
    { id: 'chart4', name: '海图拼齐了', lv: 4 },
    { id: 'seed2', name: '又一包种子', lv: 4, seed: true },
    { id: 'lamp', name: '最远的一盏灯', lv: 4, lot: 1 },
  ];
  C.CHART = C.FINDS.findIndex((f) => f.id === 'chart4') + 1;      // 探到第几样，海图就齐了
  const SEEDS = ['tomato', 'potato', 'corn', 'chili', 'pumpkin'];
  /** 下一样要探什么：{ id, name, lv, why 船还够不着的缘故 }；都探完了是 null。胆大的人在船上，能比船多走一程。 */
  C.next = (s, who) => {
    const f = C.FINDS[s.crew.found];
    return f ? Object.assign({ why: f.lv > level(s) + (knack(s, who || hands(s), 'bold') ? 1 : 0) ? `再往外要 ${f.lv} 级的渔船` : '' }, f) : null;
  };
  /** 探到的东西归她。返回当场多出来的 { coins, wood, seed }。 */
  function take(s, f) {
    if (f.decor) G.Decor.give(s, f.decor);
    if (f.lot) G.Cards.add(s, f.lot, '渔船带回来的');
    if (!f.seed) return {};
    const id = SEEDS.concat(G.Farm.ORDER).find((q) => G.Farm.CROPS[q] && G.Farm.CROPS[q].from !== 'gift' && !s.farm.known[q]);      // 别人亲手送的那几样不抢着给
    return id && G.Farm.learn(s, id, 'gift') ? { seed: id } : { coins: 600 };
  }

  // ---------- 定差事 ----------

  C.JOBS = { fish: '打鱼', sell: '卖货', scout: '探路' };
  /** 改差事、换片海、改留几条。船还没走当天就算，走了算明天的。改不了返回 false。 */
  C.sail = (s, o) => {
    if ((o.job && !C.JOBS[o.job]) || (o.sea && (!C.SEAS[o.sea] || shut(s, o.sea))) || (o.keep && !C.KEEP.includes(o.keep))) return false;
    for (const k of ['job', 'sea', 'keep']) if (o[k]) s.crew[k] = o[k];
    return true;
  };
  const flip = (o, id) => { if (o[id]) delete o[id]; else o[id] = 1; return !!o[id]; };
  /** 点名要哪种鱼（再点一下不要了）；划掉哪种不卖。返回现在点着没有。 */
  C.want = (s, id) => C.CATCH.includes(id) && flip(s.crew.want, id);
  C.skip = (s, id) => !!G.FISH[id] && flip(s.crew.off, id);
  /** 海图拼齐了，给那片海起名字。 */
  C.christen = (s, name) => { if (s.crew.found < C.CHART || !C.NAMES.includes(name)) return false; s.crew.name = name; return true; };

  // ---------- 一天 ----------

  const GANG = C.GANG = [2, 1, 0].map((k) => ({ x: G.Map.JETTY.x, y: G.Map.JETTY.y + k }));      // 栈桥从头到根：上船、下船站在这儿
  const PILE = [{ x: 42, y: 30 }, { x: 42, y: 29 }, { x: 41, y: 28 }];                           // 卸下来的鱼篓码在场子上，从这几格去提
  let first = 0, quiet = false;                  // 头一位几点上的船；睡觉时结账，不出声
  const say = C.say = (evt, p) => { if (!quiet) G.bus.emit(evt, p); };

  /** 今天还开不开船：有船、有人、没出过海、还没过中午。 */
  C.going = (s) => level(s) > 0 && s.daily.crew.on === 0 && s.clock < NOON && hands(s).length > 0;
  /** 头一趟，等老板娘来送；她不来，到点也就走了，见 story/crewlore.js。 */
  C.waits = (s) => !G.Side.past(s, 'crew3') && s.clock < EARLY;
  /** 上了船、还没解缆的有几位。 */
  C.aboard = () => G.npcs.reduce((n, q) => n + (q.sea ? 1 : 0), 0);

  /** 正在外头的这一趟：{ at 几点走的, to 几点靠岸, out、back 开出和开进海湾各要多久, night 是不是送晚饭 }；船停着是 null。 */
  C.voyage = (s) => { const d = s.daily.crew, q = d.dine; return d.on === 1 ? { at: d.at, to: C.landAt(s), out: LEAVE, back: COME, night: false } : q.on === 2 ? { at: q.at, to: q.to, out: C.BAY, back: C.BAY, night: true } : null; };
  /** 船在哪儿：{ st: 'moor' 停着 | 'leave' 正开出去 | 'gone' 在外头 | 'come' 正回来, u 这一段走了几成 }。只看钟点，读档、快进都一样。 */
  C.phase = (s) => {
    const v = C.voyage(s);
    if (!v) return { st: 'moor', u: 0 };
    const out = s.clock - v.at, left = v.to - s.clock;
    if (left < v.back) return { st: 'come', u: G.clamp(1 - left / v.back, 0, 1) };
    return out < v.out ? { st: 'leave', u: Math.max(0, out / v.out) } : { st: 'gone', u: 0 };
  };
  // 开出去、开回来各走一条弯线（格）：先是一段贝塞尔，再直着出去。bow 是船头朝哪边（弧度）
  const DOCKED = { x: 42.2, y: 35, bow: Math.PI };
  const OUT = [[42.2, 35], [40.2, 35], [40.5, 37.4], [41.2, 41]], IN = [[43, 42.4], [42.8, 38.6], [43.6, 35.2], [42.2, 35]], FAR = 52;
  function bend(p, t) {
    const q = 1 - t, k = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t], d = [q * q, 2 * q * t, t * t], at = (i) => k.reduce((n, v, j) => n + v * p[j][i], 0), to = (i) => d.reduce((n, v, j) => n + v * (p[j + 1][i] - p[j][i]), 0);
    return { x: at(0), y: at(1), bow: Math.atan2(to(1), to(0)) };
  }
  const TURN = 0.45;                             // 一段路里，拐弯占几成
  /** 船身中间在哪儿、船头朝哪边：{ x, y, bow, go 走得多快 0–1, seen 看得多清楚 0–1 }；在外头是 null。 */
  C.where = (s) => {
    const { st, u } = C.phase(s);
    if (!level(s) || st === 'gone') return null;
    if (st === 'moor') return Object.assign({ go: 0, seen: 1 }, DOCKED);
    const out = st === 'leave', t = out ? u : 1 - u, p = out ? OUT : IN.slice().reverse(), end = p[3];
    const at = t < TURN ? bend(p, (t / TURN) ** 1.5) : { x: end[0] + (t - TURN) * 1.2, y: G.lerp(end[1], FAR, (t - TURN) / (1 - TURN)), bow: Math.PI / 2 };      // 离岸近的时候慢
    if (!out) at.bow += Math.PI;                 // 倒着算的，船头朝回来的方向
    return Object.assign(at, { go: G.clamp(t * 5, 0.15, 1), seen: G.clamp((1 - t) * 6, 0, 1) });
  };

  // 她自己也在海上的时候，渔船在海图的哪儿：从海湾口开过去，绕着圈下网，再开回来。卖货去外锚地；探路去了图外头，看不见
  const SPOT = { near: [100, 50], pearl: [139, 65], anchor: [100, 97], reef: [59, 110], far: [125, 159], own: [134, 134] }, MOUTH = C.MOUTH = [111.9, 113.7, 42], KNOT = 210;      // 海湾口：出去、回来；一个钟头开几格
  function course(s, t) {
    const d = s.daily.crew, [cx, cy] = SPOT[d.job === 'sell' ? 'anchor' : d.sea], out = t - d.at - LEAVE, back = C.landAt(s) - COME - t, x = MOUTH[out < back ? 0 : 1], y = MOUTH[2];
    const k = G.clamp(Math.min(out, back) * KNOT / Math.hypot(cx - x, cy - y), 0, 1);
    return { x: G.lerp(x, cx + Math.cos(t * 5) * 4, k), y: G.lerp(y, cy + Math.sin(t * 5) * 2.4, k), go: k < 1 ? 1 : 0.35 };
  }
  /** 渔船在海图的哪儿（格）：{ x, y, bow 船头朝哪边, go 走得多快 }；没有船、看不见的时候是 null。ago 是问多久以前。 */
  C.spot = (s, ago) => {
    const at = C.where(s), M = G.SeaMap.HOME, t = s.clock - (ago || 0);
    if (at) return Object.assign(at, { x: at.x + M.x, y: at.y + M.y });
    if (!level(s)) return null;
    if (C.voyage(s).night) return C.round(s, t);
    if (s.daily.crew.job === 'scout') return null;
    const q = course(s, t), to = course(s, t + 0.004);
    return Object.assign(q, { bow: Math.atan2(to.y - q.y, to.x - q.x) });
  };
  /** 船身占着的水面，她的船得绕开，格式同 G.SeaMap.LIGHTS。 */
  C.hull = (s) => { const q = C.spot(s); return q ? [{ x: q.x, y: q.y, r: 1, wide: 1.6 }] : []; };
  /** 她的船开到了 (x, y)：今天头一回碰上，就扔点东西过来。返回扔了什么。 */
  C.hail = (s, x, y) => {
    const d = s.daily.crew, q = d.on === 1 && !d.met && C.spot(s);
    if (!q || Math.hypot(q.x - x, q.y - y) > MEET) return null;
    d.met = 1;
    const got = d.job === 'sell' ? { pepper: 1 } : { [G.pick(C.SEAS[d.sea].gets)]: 2 };
    say('crew:hail', { got, x: q.x * G.TILE, y: q.y * G.TILE });
    return got;
  };

  const seat = C.seat = (r, on) => { const n = npcOf(r); if (n) { n.sea = n.inside = on; n.dest = null; n.actor.carry = null; G.Actor.stop(n.actor); } return n; };
  /** 解缆。who 不写就是所有船工。卖货的当场装船，钱等回来再给；没什么可卖的改去打鱼。 */
  C.cast = (s, who) => {
    const d = s.daily.crew, list = (who || hands(s)).slice(0, G.BUILDINGS.trawler.crew[level(s)] || 0);
    if (d.on || !list.length) return false;
    Object.assign(d, { on: 1, who: list.map((r) => r.id), job: s.crew.job, sea: seaOf(s), at: s.clock });
    if (d.job === 'sell') {
      const h = C.hold(s, list);
      if (h.n < LEAST) d.job = 'fish'; else { G.takeItems(s, h.list); d.load = h.list; d.due = h.coins; }
    }
    for (const r of list) { r.shift = 'sailor'; C.gift(s, r); seat(r, true); }
    say('crew:cast', { who: list, job: d.job, sea: d.sea, first: !s.crew.trips });
    return true;
  };

  /** 靠岸，结这一趟的账：钱当场给，东西船工自己一篓篓搬。 */
  C.land = (s) => {
    const d = s.daily.crew, who = crewOf(s);
    if (d.on !== 1) return null;
    const lucky = 0.94 + G.random() * 0.12, late = G.clamp((C.BACK - d.at) / (C.BACK - EARLY), 0, 1), rough = C.rough(s) && !knack(s, who, 'deft');
    const value = C.worth(s, who, d.job === 'fish' ? d.sea : best(s)) * lucky * late * (rough ? 1 - LESS : 1);
    let got = { goods: {}, coins: 0 }, extra = {};
    if (d.job === 'fish') got = catchOf(s, who, d.sea, value * (1 + knack(s, who, 'eye')));
    else if (d.job === 'sell') got.coins = d.due;
    else {
      const f = C.next(s, who);
      got.coins = Math.round(value * SCOUT * (1 + knack(s, who, 'bold')));
      if (f && !f.why) { d.find = f.id; s.crew.found++; extra = take(s, f); got.coins += extra.coins || 0; }
    }
    const all = G.sum(got.goods);
    Object.assign(d, { on: 2, goods: got.goods, ship: all, all, coins: got.coins });
    s.crew.trips++;
    s.crew.n[d.job] = (s.crew.n[d.job] || 0) + 1;
    for (const r of who) {
      const was = C.stars(r);
      r.sea.n++;
      if (C.stars(r) > was) say('crew:grow', { resident: r, stars: C.stars(r) });
    }
    who.forEach((r, i) => { const n = seat(r, false); if (n) { G.Actor.place(n.actor, GANG[i % 3].x, GANG[i % 3].y); n.actor.dir = 'up'; } });
    const e = { d: s.day, job: d.job, sea: d.sea, who: who.map((r) => r.name), gift: who.map((r) => C.gift(s, r)), got: Object.assign({}, d.goods), sold: G.sum(d.load), coins: d.coins, find: d.find, seed: extra.seed || '', rough: C.rough(s) ? 1 : 0, id: '' };
    if (C.write) C.write(s, e, who);             // 日记写哪一页，见 art/crewbook.js：盖了船才下来，没下到就只记带回来什么
    if (e.luck) e.coins = d.coins += e.luck;
    G.addCoins(s, d.coins, false);                // 小馆的营业收入里不算，日结另有一格
    s.crew.log = s.crew.log.concat(e).slice(-LOG);
    if (!d.all) d.on = 3;
    say('crew:back', { who, entry: e, all: d.all });
    return e;
  };

  /** 搬上岸的东西进了仓库，记在渔船名下。 */
  function stow(s, load) {
    for (const id of Object.keys(load)) { G.addItem(s, id, load[id], true); G.Auto.log(s, 'crew', load[id]); s.stats.caughtToday += load[id]; }
  }
  /** 这个人手上的是不是船上卸下来的，见 residents.js 的记账。 */
  C.bearer = (s, r) => s.daily.crew.on === 2 && s.daily.crew.who.includes(r.id);
  const bagged = (s) => crewOf(s).reduce((n, r) => n + G.sum(r.load), 0);
  /** 搬完了没有。all 是剩下的一口气都算进去。 */
  function done(s, all) {
    const d = s.daily.crew;
    if (d.on !== 2) return;
    if (all) {
      stow(s, d.goods);
      d.goods = {}; d.ship = 0;
      for (const r of crewOf(s)) { G.Residents.unload(s, r, true); const n = npcOf(r); if (n) n.actor.carry = null; }
    }
    if (!G.sum(d.goods) && !bagged(s)) { d.on = 3; say('crew:done', {}); }
  }

  /** 每一下：人齐了解缆，到点靠岸。 */
  C.update = (s) => {
    const d = s.daily.crew;
    if (d.on === 0 && s.clock >= C.CAST && C.aboard() && C.going(s) && !C.waits(s)) {
      const all = hands(s), here = all.filter((r) => (npcOf(r) || {}).sea);
      if (here.length === all.length || s.clock - first > SLACK) C.cast(s, here);
    } else if (d.on === 1 && s.clock >= C.landAt(s)) C.land(s);
    else if (d.on === 2 && s.clock >= C.landAt(s) + TIDY) done(s, true);
    C.evening(s);
  };
  /** 早早睡下：没走的也算走了一趟，在外头的算回来了，没搬完的算搬完了。 */
  C.settle = (s) => {
    quiet = true;
    if (C.going(s)) C.cast(s);
    if (s.daily.crew.on === 1) C.land(s);
    done(s, true);
    C.closing(s);
    quiet = false;
  };
  /** 早上、读档：在外头的人坐回船上。 */
  C.init = (s) => { first = 0; if (s.daily.crew.on === 1) for (const r of crewOf(s)) seat(r, true); C.rejoin(s); };

  /** 送去哪座仓库：离沙滩最近的那座，都没盖就放在小馆门口。 */
  C.store = (s) => { const id = ['storage3', 'storage2', 'storage'].find((q) => s.buildings[q] > 0); return id ? G.map.plots[id].stands[0] : G.map.spots.drop; };
  /** 一篓装几条：一船分成八九篓。 */
  const basket = C.basket = (d) => Math.max(3, Math.ceil(d.all / 9));
  function lift(d, r) {
    const load = {};
    for (let n = basket(d); n > 0; n--) {
      const id = Object.keys(d.goods).sort((a, b) => d.goods[b] - d.goods[a])[0];
      if (!id) break;
      load[id] = (load[id] || 0) + 1;
      if (--d.goods[id] <= 0) delete d.goods[id];
    }
    r.load = load;
    return Object.keys(load).sort((a, b) => load[b] - load[a])[0];
  }
  /** 船工的一步：早上去栈桥头上船；靠了岸，先一篓一篓提到沙滩上，船空了再送去仓库；傍晚去餐台端菜。归它管返回 true，见 residents.js。 */
  C.step = (n, dt, s) => {
    const r = n.res, a = n.actor, d = s.daily.crew, R = G.Residents;
    if (d.on === 0) {
      if (r.job !== 'sailor' || !C.going(s)) return C.fetch(n, dt, s);
      R.go(n, GANG[0]);
      if (!R.there(n, dt)) return true;
      if (!C.aboard()) first = s.clock;
      seat(r, true);
      say('crew:aboard', { resident: r, n: C.aboard(), x: a.x, y: a.y });
      return true;
    }
    if (!C.bearer(s, r)) return C.fetch(n, dt, s);
    const i = d.who.indexOf(r.id) % 3;
    if (!G.sum(r.load)) {
      if (!G.sum(d.goods)) return false;                 // 没有要搬的了
      n.shore = d.ship > 0;
      R.go(n, n.shore ? GANG[0] : PILE[i]);
      if (!R.there(n, dt)) return true;
      a.carry = lift(d, r);
      if (n.shore) d.ship = Math.max(0, d.ship - G.sum(r.load));
      a.act = { type: 'grab', t: 0, dur: 0.3 };
      say('crew:lift', { resident: r, left: G.sum(d.goods) });
    }
    if (n.shore) {                                       // 船上提下来的，先搁在沙滩上
      R.go(n, PILE[i]);
      if (!R.there(n, dt)) return true;
      for (const id of Object.keys(r.load)) d.goods[id] = (d.goods[id] || 0) + r.load[id];
      r.load = {};
      n.shore = false;
      a.carry = null;
      a.act = { type: 'grab', t: 0, dur: 0.3 };
      return true;
    }
    R.go(n, C.store(s));
    if (!R.there(n, dt)) return true;
    a.dir = 'up';
    a.carry = null;
    a.act = { type: 'grab', t: 0, dur: 0.3 };
    say('resident:haul', { resident: r, got: R.unload(s, r, true), x: a.x, y: a.y });
    done(s);
    return true;
  };
  /** 这个人跟船有关的时候在做什么；没关系是空串。 */
  C.status = (s, r, n) => {
    const d = s.daily.crew, night = C.dining(s, r, n);
    if (night) return night;
    if (n && n.sea) return d.on === 1 ? `在${d.job === 'scout' ? '外头探路' : C.seaName(s, d.sea) + (d.job === 'sell' ? '那头卖货' : '打鱼')}，下午四点多回来` : C.waits(s) ? '在船上，等你去送一送' : '在船上，正要解缆';
    if (d.on === 2 && C.bearer(s, r)) return G.sum(r.load) && !(n && n.shore) ? `背着 ${G.sum(r.load)} 条鱼往仓库送` : '在沙滩上卸货';
    if (r.job !== 'sailor') return '';
    if (d.on === 0 && s.clock < NOON) return '往船边走';
    return C.due(s) ? (d.dine.n ? '歇口气，等菜够了再送一趟晚饭' : '歇口气，傍晚去给海上的灯送晚饭') : d.on && d.who.includes(r.id) ? '今天这趟跑完了，歇着呢' : '明天一早出海';
  };

  // ---------- 存档 ----------

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v), whole = (v, max) => G.clamp(Math.floor(+v || 0), 0, max == null ? 1e6 : max);
  /** 只留下 ok 说行的那几项。 */
  const pickOf = (o, ok) => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => ok(k, v)));
  const load = (o) => pickOf(o, (k, v) => G.FISH[k] && v > 0 && Number.isInteger(v));
  /** 读档：坏的收拾干净。 */
  C.clean = (s) => {
    const c = s.crew, d = s.daily.crew;
    if (!C.JOBS[c.job]) c.job = 'fish';
    if (!C.SEAS[c.sea]) c.sea = 'near';
    if (!C.KEEP.includes(c.keep)) c.keep = 20;
    if (!C.NAMES.includes(c.name)) c.name = '';
    c.want = pickOf(c.want, (k, v) => v && C.CATCH.includes(k)); c.off = pickOf(c.off, (k, v) => v && G.FISH[k]);
    c.trips = whole(c.trips); c.found = whole(c.found, C.FINDS.length);
    c.n = pickOf(c.n, (k, v) => C.JOBS[k] && Number.isInteger(v)); c.seen = pickOf(c.seen, (k, v) => Number.isFinite(v)); c.tale = pickOf(c.tale, (k, v) => isObj(v) && Number.isInteger(v.n) && Number.isFinite(v.t));
    const lamp = (id) => !!G.SeaMap.light(id), dined = (e) => {      // 送晚饭那一笔坏了，就只留白天的
      const q = isObj(e.dine) && Array.isArray(e.dine.fed) && e.dine.fed.every(lamp) ? e.dine : null;
      if (q) q.say = isObj(q.say) && lamp(q.say.id) && Number.isInteger(q.say.k) ? q.say : null; else delete e.dine;
      return !!q;
    };
    c.log = c.log.filter((e) => isObj(e) && (dined(e) || C.JOBS[e.job]) && Array.isArray(e.who) && isObj(e.got)).slice(-LOG);
    if (!isObj(c.ask) || typeof c.ask.id !== 'string' || !Number.isInteger(c.ask.pick)) c.ask = null;
    for (const r of s.residents) if (r.sea) { if (!isObj(r.sea) || !C.GIFTS[r.sea.k]) delete r.sea; else r.sea.n = whole(r.sea.n); }
    d.who = d.who.filter((id) => s.residents.some((r) => r.id === id));
    if (![0, 1, 2, 3].includes(d.on) || (d.on === 1 && (!d.who.length || !C.JOBS[d.job]))) d.on = 3;
    if (!C.SEAS[d.sea]) d.sea = d.on ? 'near' : '';
    d.goods = load(d.goods); d.load = load(d.load); d.ship = whole(d.ship, G.sum(d.goods));
    C.wash(s, { isObj, whole, pickOf });
  };
})(globalThis.G = globalThis.G || {});
