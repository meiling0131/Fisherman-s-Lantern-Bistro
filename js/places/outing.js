// 外头的玩法：一片一片打开的地方、坡、挖、采、换、脚力、景。规矩只写这一份，各镇在登记里的 out 挑着用。不依赖 DOM。
// 画在 view/outing.js，换东西、游记的面板在 ui/outing.js。out 里的每一项都可以不写：
//   areas   { 代号: 名字 }。地图上写了 open: 代号 的东西、灯、闲逛的点，这一片开了才有；写了 shut: 代号 的开了就没有（拦路的，say 是点它时说的）
//   curios  { 代号: { name, all 一共几件 } }。小玩意，记在 towns[镇].bag，不进鱼篓；代号就是图标的名字
//   talks   [{ id, who 跟谁说（也可以写 acts 里的一样：不是人，到了跟前它自己拿 O.wants、O.tell 开讲）, when(s, me), ask { 东西: 几件 }, lines 一句一句 [谁, 话]，也认得 story/daylore.js 里的二选一，选了哪句记在 said 里, give { 东西: 几件 }, open 开哪一片, news 开了以后怎么说（不写就是「某某去得了了」）, then(s, me) }]。一条只说一回，排在前头的先说
//   slopes  [{ id, name, area, path 从坡顶到坡底的拐点（像素），头尾要站得住人, w 路的半宽, gem 亮片叫什么, mix 路上依次摆什么（见 BITS）, prize { 东西: 几件 } 一份给多少 }]
//             feel 手感，只写跟 FEEL 不一样的那几项；shout(r) 滑着的时候喊一声什么，没有是空串；after(s, r) 滑到底说句什么
//             go 不是滑的（撑筏、坐车）怎么说：[动作键上, 大按钮上, 路上]，不写是 GO
//   dig     { name, n 一天几处（也可以写 (s) => 几处，比如下过雨多几处）, at { 片: [[x, y], …] }（不分片的写空串）, loot [{ it, n, w 多常见, pity 连着几回没有就一定有, when(s, me) }], verb 动作键上怎么说（不写是「挖」）, icon 拿什么挖（不写是铲子）}
//   wild    [{ item, each 一处几份, n 一天几处, at { 片: [[x, y], …] } }]
//   makes   { 料: { how 怎么弄，一个字（赶、割）, act 地图上去点哪样东西, area 哪一片 } }。镇上自己的玩法出的料写在这儿，灶台上缺了，才说得出去哪儿弄、领得过去
//   swap    { name 摊子叫什么, area 在哪一片（开的那天就来头一回）, every 隔几天来一回, say 摆摊时的一句话, away 没来时的一句话, offers [{ want { 东西: 几件 }, give { 东西: 几件 } }] }。地图上要有一样 act: 'swap' 的东西
//   mount   { kind 画成什么, icon 动作键上的图标, cry 骑上去响哪一声（公用的，或者那处的画里自己写的；不写是骆驼）, name, at [x, y] 早上在哪儿, area, speed 快几成, boat 是船：只在水上走 }
//   sights  [{ id, name, at [x, y], area, r 离多近算看见（像素）, night 夜里才有, when(s, me), say, high 明信片上人站在多高的地方：0 顶上、1 底下，不写是 0.62 }]；gift 看全了送哪件家具
//   acts    { 名字: { handy(s, o) -> { label, late }, use(s, o), call(s, o) 有事要做时大按钮上写什么，没有是空串, lead(s, o) 要领去的不是它跟前，写去哪儿 { x, y, label, obj }，没有是 null, mark(s, o) 头顶冒什么图标，没有是空串，不写就是有事要做时冒一句话 } }。镇上自己的：地图上 act 写这个名字的东西怎么说、怎么用
//   fame(s, me)  那边来的客人再多几成（0.05 是半成），比如故事讲完了以后；看全了景的另算
//   enter(s)、tick(dt, s)  镇上自己的玩法：一到那儿叫一次；人在那儿每帧叫一次（说话、开着面板的时候世界停着，不叫）。会走的小家伙用 O.release、O.step、O.follow，O.recall 收回去
//   eye(s)  站在这儿眼睛往哪儿偏 { x, y } 几个像素，不偏是 null
// 「东西」可以是料、鱼、菜、小玩意、家具，也可以是 wood、stone、coins；给的里头写菜谱的代号，就是教会她做那道菜。
// 存档：towns[镇] 里 open { 片: 哪天开的 } said { 话: 哪天说的 } seen { 景: 哪天看的 } bag { 小玩意: 几件 } miss { 稀罕的: 连着几回没挖到 } best { 坡: { n, t } }
//   今天做过的在 daily.out，键是「镇:哪一样:第几处」：slope 记得过几份，别的记 1
(function (G) {
  'use strict';

  const TILE = G.TILE;
  /** run 正滑着的那一趟；work 正挖着的那一处；ride 骑着的脚力。都是运行时的，不进存档。 */
  const O = (G.Outing = { run: null, work: null, ride: null });

  const NONE = { areas: {}, curios: {}, talks: [], slopes: [], dig: null, wild: [], makes: {}, swap: null, mount: null, sights: [], gift: '', acts: {}, fame: () => 0, enter: null, tick: null, eye: null };
  const SLOPES = {};                   // 各处的坡，按 id 收着
  const GO = ['滑下去', '滑一趟', '一路滑到底'], says = (q, i) => (q.go || GO)[i];
  /** 登记一处的时候，补上没写的。 */
  O.fit = (out) => { const d = Object.assign({}, NONE, out); for (const q of d.slopes) { q.feel = Object.assign({}, FEEL, q.feel); SLOPES[q.id] = q; } return d; };

  let about = '';                      // 正说着哪一处；空串就是人在的那一处
  const here = () => about || G.Town.at;
  const def = () => (G.TOWNS[here()] || { out: NONE }).out;
  const me = (s) => s.towns[here()];
  const today = (kind, id) => `${here()}:${kind}:${id}`;
  const center = (t) => t * TILE + 8;
  const quiet = () => { const p = G.player; G.Actor.stop(p); p.intent = p.queued = p.act = null; };
  const drop = (o) => { G.map.objects = G.map.objects.filter((q) => q !== o); loose = loose.filter((q) => q !== o); };

  let steed = null, loose = [];        // 停在地上的脚力、放出来的小家伙，都是地图上的一样东西
  /** 换了一局、离开一处：手上的都放下。 */
  O.reset = () => { if (G.player) G.player.z = 0; O.run = O.work = O.ride = steed = null; loose = []; };

  // ---------- 东西 ----------

  const MATTER = { wood: '木材', stone: '石料', coins: '金币' };
  O.name = (it) => MATTER[it] || (def().curios[it] || G.ITEMS[it] || G.RECIPES[it] || G.FURNITURE[it]).name;
  O.icon = (it) => (it === 'coins' ? 'coin' : def().curios[it] || MATTER[it] || G.ITEMS[it] || G.RECIPES[it] ? it : 'fu_' + it);
  /** 有几件：小玩意看匣子，菜看出餐台，别的是背着的加家里的。 */
  O.have = (s, it) => (def().curios[it] ? me(s).bag[it] || 0 : MATTER[it] ? s[it] : G.RECIPES[it] ? s.dishes[it] || 0 : G.Town.have(s, it));
  /** 到手几件，返回真到手的：小玩意不过数，家具送到小屋，料和鱼背在身上，菜是学会了怎么做。 */
  function gain(s, it, n) {
    const c = def().curios[it], bag = me(s).bag;
    if (c) { n = Math.min(n, c.all - (bag[it] || 0)); bag[it] = (bag[it] || 0) + n; return n; }
    if (MATTER[it]) { s[it] += n; return n; }
    if (G.ITEMS[it]) return G.addItem(s, it, n);
    if (G.RECIPES[it]) { s.known[it] = 1; G.bus.emit('recipe:found', { id: it }); return 1; }
    G.Decor.give(s, it, n);
    return n;
  }
  const gains = (s, list) => Object.keys(list || {}).map((it) => ({ it, icon: O.icon(it), name: O.name(it), n: gain(s, it, list[it]) })).filter((q) => q.n);
  /** 镇上自己的玩法给东西：{ 东西: 几件 }，在 (x, y) 冒一行字、飞进鱼篓。返回真到手的 [{ it, name, n }]。 */
  O.earn = (s, list, { x, y }) => { const got = gains(s, list); if (got.length) G.bus.emit('out:earn', { got, x, y }); return got; };
  function pay(s, it, n) {
    if (def().curios[it]) me(s).bag[it] -= n;
    else if (MATTER[it]) s[it] -= n;
    else if (G.RECIPES[it]) { s.dishes[it] -= n; for (const pile of [s.fine, s.daily.premium]) if (pile[it] > s.dishes[it]) pile[it] = s.dishes[it]; }
    else G.Town.hand(s, it, n);
  }
  /** 还缺哪一样；都够是空串。 */
  const short = (s, list) => Object.keys(list || {}).find((it) => O.have(s, it) < list[it]) || '';
  const pays = (s, list) => { for (const it of Object.keys(list || {})) pay(s, it, list[it]); };

  // ---------- 一片一片打开 ----------

  O.isOpen = (s, area) => !area || !!me(s).open[area];
  /** 地图上这一样眼下有没有。 */
  O.shown = (s, id, t) => { const m = s ? s.towns[id] : { open: {} }; return (!t.open || !!m.open[t.open]) && !m.open[t.shut] && (!t.when || (!!s && !!t.when(s, m))); };
  /** 地图重摆一遍（还是那一张）：开了新的一片、添了撤了东西的时候。 */
  O.relay = (s) => { Object.assign(G.map, G.TownMap.build(G.Town.at, s)); G.map.objects.push(...loose); if (steed) G.map.objects.push(steed); };
  O.open = (s, area) => { if (!O.isOpen(s, area)) { me(s).open[area] = s.day; reveal(s, area); } };
  /** 开了的这一片摆出来，说一声。 */
  const reveal = (s, area) => {
    O.relay(s);
    if (def().mount && def().mount.area === area) stable(s);
    G.bus.emit('out:open', { id: G.Town.at, area, name: def().areas[area] });
  };

  /** 这个人眼下有没有要紧话；东西还没凑够的不算。 */
  O.wants = (s, who) => def().talks.find((t) => t.who === who && ripe(s, t) && !short(s, t.ask)) || null;
  const ripe = (s, t) => !me(s).said[t.id] && (!t.when || !!t.when(s, me(s)));
  /** 说出来：东西收下，礼给了，该开的开。账当场记，石头等话说完了再搬：话听到一半关了页面，下回来路也是通的。 */
  O.tell = (s, t) => {
    const at = G.Town.at, opens = !!t.open && !O.isOpen(s, t.open);
    pays(s, t.ask);
    me(s).said[t.id] = s.day;
    if (t.then) t.then(s, me(s));
    if (opens) me(s).open[t.open] = s.day;
    const gifts = gains(s, t.give), done = () => { if (opens && G.Town.at === at) reveal(s, t.open); };
    if (G.Days.show) G.Days.show(t.lines, done, { gifts, pick: me(s).said, open: opens ? t.news || `${def().areas[t.open]}去得了了` : '' }); else done();
  };

  // ---------- 每天长出来的 ----------

  const APART = 5;                     // 两处至少隔几格；排不下才挨近些
  /** 从开了的片里按日子挑 n 处：[{ i 第几个候选, x, y }]。n 也可以是 (s) => 几处。 */
  const sown = (O.sown = (s, id, at, n, salt) => {
    const all = Object.keys(at).flatMap((area) => at[area].map(([x, y]) => ({ x, y, area })));
    return G.Forage.spread(all.map((p, i) => ({ i, x: p.x, y: p.y, on: !p.area || s.towns[id].open[p.area], k: G.hash2(p.x * 31 + s.day * 7 + salt, p.y * 17 + s.day * 101) })).filter((p) => p.on), typeof n === 'function' ? n(s) : n, APART);
  });
  /** 地图铺好以后，把今天还没动过的宝、野生的摆上去。贴着地，不挡路。 */
  O.dress = (map, id, s) => {
    const { dig, wild } = G.TOWNS[id].out, left = (kind, i) => !(`${id}:${kind}:${i}` in s.daily.out);
    const lay = (o) => map.objects.push(Object.assign({ w: 1, h: 1, tall: 6, flat: true, stands: G.TownMap.at([o.x, o.y], [o.x - 1, o.y], [o.x + 1, o.y], [o.x, o.y + 1]) }, o));
    if (dig) for (const p of sown(s, id, dig.at, dig.n, 0)) if (left('dig', p.i)) lay({ kind: 'dig', act: 'dig', icon: dig.icon || 'shovel', i: p.i, x: p.x, y: p.y });
    wild.forEach((q, k) => { for (const p of sown(s, id, q.at, q.n, k + 1)) if (left('wild', q.item + p.i)) lay({ kind: 'wild', act: 'wild', icon: q.item, item: q.item, each: q.each, i: q.item + p.i, x: p.x, y: p.y }); });
  };
  /** 这一样今天做过没有；做过几处。 */
  O.did = (s, kind, id) => today(kind, id) in s.daily.out;
  /** 镇上自己的玩法，今天这一样做过了，记一笔（隔天自己清掉）。 */
  O.mark = (s, kind, id) => { s.daily.out[today(kind, id)] = 1; };
  const times = (s, kind) => Object.keys(s.daily.out).filter((k) => k.startsWith(`${G.Town.at}:${kind}:`)).length;

  // ---------- 挖 ----------

  const FIRST = 0.18, SWING = 0.36, HITS = 3;      // 按下去多久挖头一下，往后几下隔多久，一处挖几下
  function dig(o) {
    if (O.work && O.work.o === o) return;
    const back = !!O.ride;
    if (back && !alight()) return;
    O.work = { o, t: FIRST, n: 0, back };
  }
  function toil(s, dt) {
    const w = O.work, p = G.player, o = w.o, x = center(o.x), y = center(o.y);
    if (p.moving || p.steer) { O.work = null; return; }
    if ((w.t -= dt) > 0) return;
    if (w.n < HITS) {
      w.n++; w.t = SWING;
      G.Actor.face(p, x, y);
      p.act = { type: 'chop', t: 0, dur: 0.3 };
      G.bus.emit('out:hit', { x, y, n: w.n });
      return;
    }
    O.work = null;
    drop(o);
    s.daily.out[today('dig', o.i)] = 1;
    const q = draw(s), n = gain(s, q.it, q.n || 1), c = def().curios[q.it];
    if (w.back) mount();
    G.bus.emit('out:dug', { it: q.it, n, name: O.name(q.it), have: c ? O.have(s, q.it) : 0, all: c ? c.all : 0, x, y });
  }
  /** 挖到什么：集齐了的不再出，答应了人、交出去的也算；稀罕的连着几回没有，这回一定有。 */
  function draw(s) {
    const m = me(s), { curios, dig: d, talks } = def(), had = (it) => (m.bag[it] || 0) + G.sum(talks.map((t) => (m.said[t.id] && t.ask && t.ask[it]) || 0));
    const list = d.loot.filter((q) => (!curios[q.it] || had(q.it) < curios[q.it].all) && (!q.when || q.when(s, m)));
    let got = list.find((q) => q.pity && (m.miss[q.it] || 0) >= q.pity), r = G.random() * G.sum(list.map((q) => q.w));
    if (!got) got = list.find((q) => (r -= q.w) < 0) || list[0];
    for (const q of list) if (q.pity) m.miss[q.it] = q === got ? 0 : (m.miss[q.it] || 0) + 1;
    return got;
  }

  // ---------- 采 ----------

  const NEAR = 14;                     // 走到这么近就摘下来（像素）
  function pick(s, o) {
    drop(o);
    s.daily.out[today('wild', o.i)] = 1;
    G.bus.emit('out:pick', { item: o.item, n: gain(s, o.item, o.each), name: O.name(o.item), x: center(o.x), y: center(o.y) });
  }

  // ---------- 换 ----------

  const SHOWN = 3;                     // 一天摆出来几样
  /** 摆摊的来过几天了：从那一片开的那天数起。 */
  const since = (s, id) => s.day - (s.towns[id].open[G.TOWNS[id].out.swap.area] || 0);
  /** 还有几天来；今天在是 0。地图上写 when 的也来问，那时候人还没到，得说是哪一处。 */
  O.due = (s, id = here()) => { const n = G.TOWNS[id].out.swap.every; return (n - (since(s, id) % n)) % n; };
  /** 今天换什么：[{ i, want, give, short 缺哪一样, done 今天换过了 }]，一回一回轮着摆。 */
  O.offers = (s) => {
    const { every, offers } = def().swap, turn = Math.floor(since(s, here()) / every) * SHOWN;
    return offers.map((q, i) => ({ i, want: q.want, give: q.give, short: short(s, q.want), done: O.did(s, 'swap', i), k: (((i - turn) % offers.length) + offers.length) % offers.length }))
      .filter((q) => q.k < SHOWN).sort((a, b) => a.k - b.k);
  };
  O.trade = (s, i) => {
    const q = !O.due(s) && O.offers(s).find((x) => x.i === i);
    if (!q || q.done || q.short) return false;
    pays(s, q.want);
    s.daily.out[today('swap', i)] = 1;
    G.bus.emit('out:trade', { got: gains(s, q.give) });
    return true;
  };

  /** 人不在那儿的时候，那儿有没有新鲜事：有人有话说（东西也凑得够），换东西的今天在。没有是空串。 */
  O.news = (s, id) => {
    if (!s.towns[id].been) return '';
    about = id;
    try {
      const d = def(), q = d.swap;
      return d.talks.some((t) => ripe(s, t) && !short(s, t.ask)) ? '有人找你' : q && O.isOpen(s, q.area) && !O.due(s) && O.offers(s).some((o) => !o.done) ? `${q.name}来了` : '';
    } finally { about = ''; }
  };

  // ---------- 石桥 ----------

  const HULL = 14, STEEP = 4;          // 船身半长：船头刚伸进去就算在桥底下了；路抬得比这高，船上够不着（像素）
  const arch = (x, y) => G.Map.inBounds(G.map, x, y) && G.map.deck[y * G.map.w + x] === G.TownMap.ARCH;
  /** 水上这一点（像素）在不在石桥底下；long 是船身从这儿往上（北）还有多长，有一截在底下就算。 */
  O.below = (x, y, long = 0) => {
    for (let r = Math.floor((y - long) / TILE); r <= Math.floor(y / TILE); r++) if ([-HULL, 0, HULL].some((d) => arch(Math.floor((x + d) / TILE), r))) return true;
    return false;
  };
  /** 坐着船，它却在拱桥的桥面上：从桥洞底下够不着，得上岸走过去。 */
  const overhead = (o) => !!O.ride && !!O.ride.boat && !!o.act && !o.goes && arch(o.x, o.y);
  /** 脚下的地抬高多少（像素）：人照自己站的那一点，地图上的东西照它占的那几格正中。坐着船的在水面上，不抬。 */
  O.rise = (a) => {
    const { rise } = G.map;
    if (!rise || (a === G.player && O.ride && O.ride.boat)) return 0;
    return a.w ? rise((a.x + a.w / 2) * TILE, (a.y + a.h / 2) * TILE) : rise(a.x, a.y);
  };
  /** 画面上的这一点，脚下是地图上的哪一行：点在拱起来的桥面上，算点着那块桥面，不是它挡住的水。 */
  O.foot = (x, y) => { const { rise } = G.map; for (let d = 1; rise && d < 64; d++) if (Math.abs(rise(x, y + d) - d) < 1) return y + d; return y; };

  // ---------- 脚力 ----------

  /** 停在离这一点最近的地方；贴着地，不挡路。 */
  function park(x, y) {
    const m = def().mount, t = { x: Math.floor(x / TILE), y: Math.floor(y / TILE) }, by = around(t.x, t.y), at = m.boat ? t : by[0] || t;
    steed = { kind: m.kind, act: 'mount', icon: m.icon, id: 0, name: m.name, x: at.x, y: at.y, w: 1, h: 1, tall: 18, flat: true, stands: by.slice(0, 4) };
    G.map.objects.push(steed);
  }
  /** 离 (tx, ty) 两格以内站得住、不在水里的格子，近的在前。坐船的，石桥和抬高了的引桥都不算岸。 */
  function around(tx, ty) {
    const out = [], map = G.map, { boat } = def().mount, high = (x, y) => boat && (arch(x, y) || O.rise({ x, y, w: 1, h: 1 }) > STEEP);
    for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) if (G.Map.walkable(map, x, y) && !G.Map.isWater(map, x, y) && !high(x, y)) out.push({ x, y, d: Math.hypot(x - tx, (y - ty) * 0.9) });
    return out.sort((a, b) => a.d - b.d);
  }
  /** 船靠着岸：上得去的那一格；离岸远是 undefined。 */
  const shore = () => { const p = G.player, t = G.Actor.tileOf(p); return around(t.x, t.y).find((q) => G.dist(p.x, p.y, center(q.x), center(q.y)) < 26); };
  function mount() {
    drop(steed);
    O.ride = def().mount;
    if (O.ride.boat) G.Actor.place(G.player, steed.x, steed.y);
    steed = null;
    G.bus.emit('out:ride', { on: true, x: G.player.x, y: G.player.y });
  }
  /** 下来：脚力停在原地，人往前站一步；坐船的上岸，水中间下不来，返回 false。 */
  function alight() {
    const p = G.player, { boat } = O.ride, to = boat ? shore() : around(Math.floor(p.x / TILE), Math.floor(p.y / TILE) + 1)[0];
    if (boat && !to) return false;
    O.ride = null;
    park(p.x, p.y);
    if (to) G.Actor.place(p, to.x, to.y);
    G.bus.emit('out:ride', { on: false, x: p.x, y: p.y });
    return true;
  }
  let pond = { of: null, map: null };
  /** 脚下走的是哪张地图：坐着船的时候水是路，岸是墙（桥底下过得去）。 */
  O.ground = () => {
    const map = G.map;
    if (!O.ride || !O.ride.boat) return map;
    if (pond.of !== map.terrain) {
      const wet = map.terrain.map((t) => (t === G.T.SHALLOW || t === G.T.DEEP ? 1 : 0));
      pond = { of: map.terrain, map: { w: map.w, h: map.h, objects: [], deck: new Uint8Array(wet.length), slow: new Uint8Array(wet.length), terrain: new Uint8Array(wet.length), blocked: wet.map((v, i) => (v && (!map.blocked[i] || map.deck[i]) ? 0 : 1)) } };
    }
    return pond.map;
  };
  O.pace = () => (O.ride ? O.ride.speed : (G.player.intent && G.player.intent.pace) || 1);
  /** 从这一格走开去，走得到的各要多久，一步算 each：Map 格子 → 多久，近的在前。 */
  function spread(map, x0, y0, each) {
    const { w } = map, far = new Map([[y0 * w + x0, 0]]);
    for (const [i, n] of far) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = (i % w) + a, y = ((i / w) | 0) + b, j = y * w + x; if (!far.has(j) && G.Map.walkable(map, x, y)) far.set(j, n + each); }
    return far;
  }
  /** 坐着船，要去的那样东西却在岸上：先撑到撑加走最省的那段岸边，下了船再做 then。用不着（没坐船、水上就够得着、岸上也过不去）返回 false。 */
  O.moor = (o, then) => {
    if (!O.ride || !O.ride.boat) return false;
    const map = G.map, sea = O.ground(), p = G.player, me = G.Actor.tileOf(p), by = o.act !== 'dig' && !overhead(o) && G.Map.standTile(sea, o, p.x, p.y);      // 挖东西得站在地上
    const to = !(by && G.Path.find(sea, me.x, me.y, by.x, by.y)) && G.Map.standTile(map, o, p.x, p.y);                          // 它边上也有水，可船不一定撑得进去：藕田就是单独一块
    if (!to) return false;
    const row = spread(sea, me.x, me.y, 1 / O.ride.speed), walk = spread(map, to.x, to.y, 1);
    let at = null, least = Infinity;
    for (const [i, n] of row) {
      if (n >= least) break;                                                                     // 光撑船就比那一段费时了
      const x = i % map.w, y = (i / map.w) | 0;
      for (const q of around(x, y)) { const m = Math.abs(q.x - x) + Math.abs(q.y - y) === 1 ? walk.get(q.y * map.w + q.x) : undefined; if (n + m < least) { least = n + m; at = { x, y }; } }
    }
    return !!at && G.Sim.walk(center(at.x), center(at.y), () => { if (alight()) then(); }) === 'move';
  };

  // ---------- 会走的小家伙 ----------
  // 鸭子、小鹿、熊猫：也是地图上的一样东西，kind、act、tall 照写，样子照登记，点得到、动作键够得着、大按钮领得过去；只是 x、y（格）带着小数，不挡路

  /** 放一只出来，写在 enter 里；离开那儿就没了。goes 走哪儿：land 陆上（不写就是）、water 水里（石桥底下过得去）、both 都行。画的时候用得上：side 脸朝哪边（-1 左、1 右），gone 一共走了几格。 */
  O.release = (o) => { const q = Object.assign({ w: 1, h: 1, tall: 8, goes: 'land', side: 1, gone: 0, prints: [] }, o); loose.push(q); G.map.objects.push(q); return q; };
  function shift(o, x, y) { if (Math.abs(x - o.x) > 1e-3) o.side = x < o.x ? -1 : 1; o.gone += Math.hypot(x - o.x, y - o.y); o.x = x; o.y = y; }
  O.recall = drop;
  /** 往 (x, y) 挪一步，speed 一秒几格；正面走不了就蹭着边走。到了、动不了返回 true。 */
  O.step = (o, x, y, speed, dt) => {
    const fits = ([a, b]) => { const tx = Math.floor(a + 0.5), ty = Math.floor(b + 0.5); return G.Map.isWater(G.map, tx, ty) ? o.goes !== 'land' : o.goes === 'water' ? arch(tx, ty) : G.Map.walkable(G.map, tx, ty); };
    const dx = x - o.x, dy = y - o.y, k = Math.min(1, speed * dt / (Math.hypot(dx, dy) || 1)), nx = o.x + dx * k, ny = o.y + dy * k;
    const to = [[nx, ny], [nx, o.y], [o.x, ny]].find((q) => Math.hypot(q[0] - o.x, q[1] - o.y) > 1e-3 && fits(q));
    if (to) shift(o, ...to);
    return !to || k === 1;
  };
  /** 踩着 lead（人，或者另一只）的脚印走，隔开 gap 步：他过得去的地方它都过得去。跟上了返回 true。 */
  O.follow = (o, lead, gap, speed, dt) => {
    const feet = (q) => ({ x: center(q.x), y: center(q.y) }), at = feet(o), moved = G.Town.tail(at, o.prints, lead.prints ? feet(lead) : lead, gap, speed * TILE, dt);
    shift(o, (at.x - 8) / TILE, (at.y - 8) / TILE);
    return !moved;
  };

  // ---------- 坡 ----------

  const STEP = 2;                                // 弯线上隔几像素一个点
  // 手感：push 起步多快，slow、fast 坡顶、坡底跑多快（像素/秒）；side 往两边让得多快，ease 让的时候多久才跟手（秒，大的飘）；hop 自己跳、fly 从坎上飞起来：多久，多高
  const FEEL = { push: 70, slow: 150, fast: 230, side: 120, ease: 0.08, hop: { t: 0.5, h: 15 }, fly: { t: 0.72, h: 26 } };
  const CHAIN = 5, LINKS = 8;                    // 连着捡，一片快多少，算到第几片
  const LEAN = 30;                               // 往前压、往后仰差多少
  const OUTWARD = 0.05;                          // 拐弯时往外甩
  const POLE = (O.POLE = 15), KICK = 45;         // 旗门当中多宽算穿过去（半宽），穿过去快多少
  const GEM = { s: 10, u: 13, z: 11 }, ROCK = { s: 8, u: 10, z: 7 };      // 离人多近算捡到、算撞上
  const BUMPED = 0.35;                           // 撞上石头，剩几成快慢
  const TAIL = 130, HALT = 40;                   // 离坡底多远开始收，收到多慢
  const LEAD = 100;                              // 头这么长一段不摆东西
  const EDGE = 9;                                // 离坡边多近就滑下去
  const GRADES = [0.2, 0.55, 0.9];               // 捡到几成，给一份、两份、三份

  const trails = {};
  /** 拐点连成一条匀匀的弯线：{ len, at(s) -> { x, y, tx, ty 往前, nx, ny 往右手边, bend 往右拐得多急 } }。 */
  O.trail = (id) => trails[id] || (trails[id] = lay(SLOPES[id].path));
  function lay(path) {
    const n = path.length, get = (i) => path[G.clamp(i, 0, n - 1)], pts = [path[0]];
    let last = path[0], left = STEP;
    for (let i = 0; i < n - 1; i++) for (let k = 1; k <= 60; k++) {
      const t = k / 60, [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
      const q = [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t));
      for (let gap = G.dist(last[0], last[1], q[0], q[1]); gap >= left; gap = G.dist(last[0], last[1], q[0], q[1])) {
        last = [G.lerp(last[0], q[0], left / gap), G.lerp(last[1], q[1], left / gap)];
        pts.push(last); left = STEP;
      }
      left -= G.dist(last[0], last[1], q[0], q[1]); last = q;
    }
    const end = pts.length - 1, turn = (i, r) => { const a = pts[Math.max(0, i - r)], b = pts[Math.min(end, i + r)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    const dots = pts.map(([x, y], i) => {
      const w = turn(i, 2), a0 = turn(Math.max(0, i - 6), 3), a1 = turn(Math.min(end, i + 6), 3), tx = Math.cos(w), ty = Math.sin(w);
      return { x, y, tx, ty, nx: -ty, ny: tx, bend: Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) / (12 * STEP) };
    });
    return { len: end * STEP, at: (s) => dots[G.clamp(Math.round(s / STEP), 0, end)] };
  }

  // 路上一段一段摆的：[是什么, 往前多少, 偏多少（-1 到 1）, 离地多高]，k 是偏哪一边。gem 亮片，rock 石头，bump 横在路上的坎，过去就飞起来，flag 两根旗杆一道门
  const row = (n, gap, u, z) => Array.from({ length: n }, (_, i) => ['gem', i * gap, u(i), z || 0]);
  const BITS = {
    line: (k) => row(4, 20, () => k * 0.5),
    wave: (k) => row(6, 18, (i) => k * 0.62 * Math.cos(i * Math.PI / 5)),
    hop: (k) => [['rock', 44, k * 0.2, 0], ['gem', 30, k * 0.2, 13], ['gem', 44, k * 0.2, 13], ['gem', 58, k * 0.2, 13]],
    gate: () => [['rock', 34, -0.74, 0], ['rock', 34, 0.74, 0]].concat(row(3, 20, () => 0).map((q) => [q[0], q[1] + 14, q[2], q[3]])),
    fly: () => [['bump', 0, 0, 0]].concat([26, 48, 70, 92].map((d) => ['gem', d, 0, 22])),
    flag: (k) => [['flag', 0, k * 0.3, 0]].concat(row(3, 18, () => k * 0.3).map((q) => [q[0], q[1] + 24, q[2], q[3]])),
    soar: () => [['bump', 0, 0, 0]].concat([[36, 20], [66, 29], [98, 34], [130, 30], [160, 21]].map(([d, z]) => ['gem', d, 0, z])),      // 飞得久的坡才够得着
  };
  const laid = {};
  /** 今天这条坡上摆了什么：[{ kind, s 往前多少, u 偏多少像素, z 离地多高 }]，从坡顶数起。 */
  O.course = (s, id) => {
    const q = SLOPES[id], key = id + s.day, memo = laid[id];
    if (memo && memo.key === key) return memo.list;
    const room = O.trail(id).len - TAIL - LEAD, w = q.w - 6;
    const bits = q.mix.map((name, i) => ({ name, k: i ? G.hash2(s.day * 13 + i, 71) : -1 })).sort((a, b) => a.k - b.k)      // 头一段不变，后头的一天一个次序
      .map(({ name }, i) => BITS[name](G.hash2(s.day * 5 + i, 37) < 0.5 ? -1 : 1));
    const long = bits.map((b) => Math.max(...b.map((x) => x[1]))), gap = (room - G.sum(long)) / Math.max(1, bits.length - 1), list = [];
    let from = LEAD;
    bits.forEach((b, i) => { for (const [kind, d, u, z] of b) list.push({ kind, s: from + d, u: u * w, z }); from += long[i] + gap; });
    laid[id] = { key, list: list.sort((a, b) => a.s - b.s) };
    return laid[id].list;
  };

  /** 从坡顶滑下去。 */
  O.slide = (id) => {
    const q = SLOPES[id], s = G.state, p = G.player;
    if (O.run) return false;
    const L = O.trail(id), a = L.at(0), items = O.course(s, id).map((x) => Object.assign({}, x)), rode = !!O.ride;
    O.ride = O.work = null;
    quiet();
    O.run = { q, L, s: 0, u: 0, du: 0, v: q.feel.push, z: 0, air: null, t: 0, n: 0, all: items.filter((x) => x.kind === 'gem').length, chain: 0, shake: 0, rub: false, lean: null, items, rode, off: { x: p.x - a.x, y: p.y - a.y } };
    G.bus.emit('out:go', { id, x: p.x, y: p.y });
    return true;
  };
  function leap(kind, how) {
    const r = O.run;
    if (r.air) return 'none';
    r.air = Object.assign({ k: 0 }, how);
    G.bus.emit('out:' + kind, { x: G.player.x, y: G.player.y });
    return kind;
  }
  /** 按下动作键、点一下画面：跳。 */
  O.act = O.tap = () => leap('hop', O.run.q.feel.hop);
  /** 按着画面：往手指那边让。 */
  O.hold = (x, y) => { const p = G.player; O.run.lean = { x: G.clamp((x - p.x) / 30, -1, 1), y: G.clamp((y - p.y) / 30, -1, 1), t: 0.25 }; return 'lean'; };
  O.navigate = () => 'none';

  function glide(dt) {
    const r = O.run, p = G.player, { feel, shout } = r.q, at = r.L.at(r.s), hand = p.steer || r.lean, left = r.L.len - r.s, was = r.s;
    const side = hand ? G.clamp(hand.x * at.nx + hand.y * at.ny, -1, 1) : 0, fwd = hand ? G.clamp(hand.x * at.tx + hand.y * at.ty, -1, 1) : 0;
    if (r.lean && (r.lean.t -= dt) <= 0) r.lean = null;
    r.t += dt; r.shake = Math.max(0, r.shake - dt);
    const end = left < TAIL, top = end ? HALT : G.lerp(feel.slow, feel.fast, r.s / r.L.len) + Math.min(r.chain, LINKS) * CHAIN + fwd * LEAN;
    r.v += (top - r.v) * (1 - Math.exp(-dt / (end ? 0.4 : 0.7)));
    const to = side * feel.side * (r.air ? 0.6 : 1) - r.v * r.v * at.bend * OUTWARD, wide = end ? r.q.w * left / TAIL : r.q.w;      // 快到底了路越收越窄，停下来总在路中间
    r.du += (to - r.du) * Math.min(1, dt / feel.ease);
    r.u += r.du * dt;
    r.rub = Math.abs(r.u) >= r.q.w;
    if (r.rub) r.v *= Math.exp(-0.5 * dt);
    if (Math.abs(r.u) > wide) { r.u = G.clamp(r.u, -wide, wide); r.du = 0; }
    r.s = Math.min(r.L.len, r.s + r.v * dt);
    if (r.air) {
      r.air.k += dt / r.air.t;
      r.z = r.air.k < 1 ? 4 * r.air.h * r.air.k * (1 - r.air.k) : 0;
      if (r.air.k >= 1) { r.air = null; G.bus.emit('out:land', { x: p.x, y: p.y }); }
    }
    for (const q of r.items) {
      if (q.kind === 'flag') {
        if (!q.off && q.s > was && q.s <= r.s && Math.abs(q.u - r.u) < POLE) { q.off = true; r.v += KICK; G.bus.emit('out:flag', { x: p.x, y: p.y - r.z }); }
        continue;
      }
      const near = q.kind === 'gem' ? GEM : ROCK;
      if (q.off || q.s < was - near.s || q.s > r.s + near.s || Math.abs(q.z - r.z) >= near.z) continue;
      if (q.kind === 'bump') { if (q.s > was && q.s <= r.s) { q.off = true; r.air = null; leap('fly', feel.fly); } continue; }
      if (Math.abs(q.u - r.u) >= near.u) continue;
      q.off = true;
      if (q.kind === 'gem') { r.n++; r.chain++; G.bus.emit('out:gem', { n: r.chain, x: p.x, y: p.y - r.z }); }
      else { r.v *= BUMPED; r.chain = 0; r.shake = 0.3; G.bus.emit('out:bump', { x: p.x, y: p.y }); }
    }
    const now = r.L.at(r.s), k = Math.max(0, 1 - r.t / 0.25);      // 头几帧从站着的地方接过去
    p.x = now.x + now.nx * r.u + r.off.x * k; p.y = now.y + now.ny * r.u + r.off.y * k; p.z = r.z;
    p.dir = Math.abs(now.tx) > Math.abs(now.ty) * 0.8 ? (now.tx < 0 ? 'left' : 'right') : now.ty < 0 ? 'up' : 'down';
    const text = shout ? shout(r) : '';
    if (text) G.bus.emit('out:shout', { text, x: p.x, y: p.y - r.z });
    if (r.s >= r.L.len) finish(r);
  }
  /** 到底了。一天里哪一趟捡得最多，就按哪一趟给；头里给过的扣掉。 */
  function finish(r) {
    const s = G.state, p = G.player, { id, name, prize, after } = r.q, share = r.n / r.all, key = today('slope', id), m = me(s), old = m.best[id];
    O.run = null;
    p.z = 0; p.still = 0;
    if (r.rode) park(p.x + 20, p.y);
    const grade = GRADES.filter((k) => share >= k).length, more = grade - (s.daily.out[key] || 0), got = {};
    s.daily.out[key] = Math.max(grade, s.daily.out[key] || 0);
    if (more > 0) for (const it of Object.keys(prize)) got[it] = gain(s, it, prize[it] * more);
    const best = !old || r.n > old.n || (r.n === old.n && r.t < old.t);
    if (best) m.best[id] = { n: r.n, t: r.t };
    G.bus.emit('out:end', { id, name, n: r.n, all: r.all, t: r.t, grade, got, best: best && !!old, say: after ? after(s, r) : '', x: p.x, y: p.y });
  }
  /** 走到坡边上了：滑下去。 */
  const FACE = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  function brink(s, p) {
    const q = p.moving && def().slopes.find((o) => {
      if (!O.isOpen(s, o.area)) return false;
      const a = O.trail(o.id).at(0), dx = p.x - a.x, dy = p.y - a.y, on = dx * a.tx + dy * a.ty, f = FACE[p.dir];
      return on > -EDGE && on < 20 && Math.abs(dx * a.nx + dy * a.ny) < o.w && f[0] * a.tx + f[1] * a.ty > 0.3;
    });
    return !!q && O.slide(q.id);
  }

  // ---------- 景 ----------

  const SEEN = 40, NIGHT = 19;         // 离多近算看见（像素）；几点以后算夜里
  const FAME = 0.03;                   // 看全了，那边来的客人多几成
  O.full = (s, id) => { const { sights } = G.TOWNS[id].out; return sights.length > 0 && sights.every((q) => s.towns[id].seen[q.id]); };
  O.fame = (s, id) => (O.full(s, id) ? FAME : 0) + G.TOWNS[id].out.fame(s, s.towns[id]);
  const visible = (s, q) => O.isOpen(s, q.area) && !me(s).seen[q.id] && (!q.night || s.clock >= NIGHT) && (!q.when || !!q.when(s, me(s)));
  function gaze(s, p) {
    const d = def(), id = G.Town.at, q = d.sights.find((o) => G.dist(p.x, p.y, center(o.at[0]), center(o.at[1])) < (o.r || SEEN) && visible(s, o));
    if (!q) return;
    me(s).seen[q.id] = s.day;
    G.bus.emit('out:sight', { id, sight: q, n: d.sights.filter((o) => me(s).seen[o.id]).length, all: d.sights.length });
    if (!O.full(s, id)) return;
    if (d.gift) G.Decor.give(s, d.gift);
    G.bus.emit('out:full', { id, gift: d.gift });
  }
  /** 游记：去过的、有景可看的地方，一处一页 { id, name, n 记了几格, list: [{ id, name, at, say, night, seen 哪天看的 }] }。 */
  O.pages = (s) => G.Town.IDS.filter((id) => s.towns[id].been && G.TOWNS[id].out.sights.length)
    .map((id) => { const { seen } = s.towns[id], list = G.TOWNS[id].out.sights.map((q) => Object.assign({}, q, { seen: seen[q.id] || 0 })); return { id, name: G.TOWNS[id].name, n: list.filter((q) => q.seen).length, list }; });

  // ---------- 动作键、大按钮 ----------

  /** 脚力在老地方等着。 */
  const stable = (s) => { const m = def().mount; if (m && O.isOpen(s, m.area)) park(center(m.at[0]), center(m.at[1])); };
  /** 刚到，地图已经铺好了。 */
  O.arrive = (s) => { stable(s); if (def().enter) def().enter(s); };
  /** 不冲着哪样东西，自己手上的事：滑着的时候跳；骑着的时候下来（船要靠着岸）。 */
  O.near = () => {
    if (O.run) return { kind: 'thing', label: '跳', target: { act: 'slope', icon: 'up', id: O.run.q.id } };
    const m = O.ride, off = m && (!m.boat || shore());
    return off ? { kind: 'thing', label: m.boat ? '上岸' : '下来', late: m.boat ? 3 : 9, target: { act: 'mount', icon: m.icon }, mod: { act: alight } } : null;
  };
  const NOON = 14, SIT = '坐下等天黑';      // 店里没人照应的，过了几点才劝她等
  /** 故事的下一段就在这儿、只差天黑，店里也离得开：见 G.Side.dusk。不用等是 null。 */
  const dusk = (s) => { const q = G.Side.dusk(s); return q && (G.Sim.staffed(s) || s.clock >= NOON) ? q : null; };
  const seat = (s, o) => { const q = dusk(s); return !!q && q.who === o.act; };
  /** 坐下歇到 until 点，家里照常过。 */
  O.linger = (s, until) => { G.Town.atHome(() => { while (s.clock < until) G.Sim.tick(1 / 15, false); }); G.bus.emit('out:linger', {}); };
  /** 跟前这样东西怎么说，见 G.Town.handy；不认得是 null。 */
  O.handy = (o) => {
    const s = G.state, own = def().acts[o.act];
    if (overhead(o)) return null;
    if (seat(s, o)) return { label: SIT };
    if (own) return own.handy(s, o);
    switch (o.act) {
      case 'gate': return { label: '看看', late: 4 };
      case 'slope': return { label: says(SLOPES[o.id], 0) };
      case 'dig': return { label: def().dig.verb || '挖' };
      case 'wild': return { label: '摘' };
      case 'swap': return O.due(s) ? { label: '看看', late: 4 } : { label: '换东西' };
      case 'mount': return { label: def().mount.boat ? '上船' : '骑上去', late: 3 };
      default: return null;
    }
  };
  /** 用它；不认得返回 false。 */
  O.use = (o) => {
    const s = G.state, own = def().acts[o.act];
    if (seat(s, o)) O.linger(s, dusk(s).at);
    if (own) own.use(s, o);
    else if (o.act === 'gate') G.bus.emit('out:shut', { text: o.say, x: (o.x + o.w / 2) * TILE, y: o.y * TILE });
    else if (o.act === 'slope') O.slide(o.id);
    else if (o.act === 'dig') dig(o);
    else if (o.act === 'wild') { if (G.map.objects.includes(o)) pick(s, o); }
    else if (o.act === 'mount') { if (steed) mount(); }
    else return false;
    return true;
  };

  const to = (o, label) => ({ x: (o.x + o.w / 2) * TILE, y: o.y * TILE + 8, label, obj: o });
  /** 镇上自己的那几样，眼下有事要做的写什么；没有是空串。 */
  const called = (O.called = (s, o) => { const own = def().acts[o.act]; return (own && own.call && own.call(s, o)) || ''; });
  /** 镇上自己的那几样，头顶这会儿冒什么图标；没有是空串。 */
  O.marked = (s, o) => { const own = def().acts[o.act]; return own && own.mark ? own.mark(s, o) : called(s, o) ? 'chat' : ''; };
  /** 离得最近的一样。 */
  function closest(ok) {
    const p = G.player, far = (o) => G.dist(p.x, p.y, center(o.x), center(o.y));
    return G.map.objects.filter(ok).sort((a, b) => far(a) - far(b))[0];
  }
  /** 这处外头出不出这样料：{ how 怎么弄, ok(o) 去点地图上哪样东西 }；不出、那一片还没开是 null。 */
  O.yields = (s, id, item) => {
    const { wild, dig, makes } = G.TOWNS[id].out, me = s.towns[id], on = (at) => Object.keys(at).some((a) => !a || me.open[a]), own = makes[item];
    if (own) return !own.area || me.open[own.area] ? { how: own.how, ok: (o) => o.act === own.act } : null;
    if (wild.some((q) => q.item === item && on(q.at))) return { how: '摘', ok: (o) => o.item === item };
    return dig && on(dig.at) && dig.loot.some((q) => q.it === item && (!q.when || q.when(s, me))) ? { how: dig.verb || '挖', ok: (o) => o.act === 'dig' } : null;
  };
  /** 人在镇上，这样料去点哪样东西，挑近的；今天没有了是 undefined。 */
  O.find = (item) => { const q = G.TOWNS[G.Town.at].goods[item] ? { ok: (o) => o.act === 'market' } : O.yields(G.state, G.Town.at, item); return q ? closest(q.ok) : undefined; };
  /** 有要紧话的人：大按钮先带去找他。 */
  O.calls = (s) => {
    const wait = Object.keys(def().acts).find((act) => G.Side.due(s, act)), scene = wait && closest((o) => o.act === wait);      // 支线这一步等在自己的哪样东西跟前（步子里 who 写的就是 acts 里的名字）：先办这一件
    if (scene) return to(scene, called(s, scene));
    for (const t of def().talks) {
      const o = O.wants(s, t.who) === t && G.map.objects.find((q) => (q.act === 'folk' && q.id === t.who) || (q.act === 'master' && G.TOWNS[G.Town.at].master.id === t.who));
      if (o) return to(o, `找${G.Town.called(t.who)}`);
    }
    return null;
  };
  const BY = 120;                      // 能摘的离这么近，先摘了再走，省得回头再来（像素）
  /** 镇上的正事都办完了，外头还有什么：答应人的、今天没滑没挖没摘的、没去看过的、换得起的。没有是 null。 */
  O.guide = (s = G.state) => {
    if (O.run) { const e = O.run.L.at(O.run.L.len); return { x: e.x, y: e.y, label: says(O.run.q, 2) }; }
    const d = def(), p = G.player, can = (act) => (o) => o.act === act, dry = (o) => O.ride || !o.stands || !!G.Map.standTile(G.map, o, p.x, p.y);
    const wilds = (ok) => closest((o) => can('wild')(o) && ok(o) && dry(o)) || closest((o) => can('wild')(o) && ok(o)), afloat = (o, label) => (!dry(o) && steed ? to(steed, `坐${d.mount.name} · 摘${O.name(o.item)}`) : to(o, label));      // 走得到的先摘；长在水当中的，先去上船
    for (const t of d.talks) {
      const it = ripe(s, t) && short(s, t.ask), o = it && (wilds((q) => q.item === it) || (d.dig && d.dig.loot.some((q) => q.it === it) && closest(can('dig')))), label = it && `${O.name(it)} ${O.have(s, it)}/${t.ask[it]}`;
      if (o) return afloat(o, label);
      const f = it && G.FISH[it] && G.FISH[it].tier <= G.tool(s).tier && G.Fishing.nearest(G.player.x, G.player.y, Infinity, (q) => q.sp === it && !G.Fishing.hidden(q));
      if (f) return { x: f.x, y: f.y, fish: f, label };
    }
    const pit = closest(can('dig')), wild = wilds(() => true), count = (o, kind, name) => { const n = times(s, kind); return to(o, `${name} ${n}/${n + G.map.objects.filter(can(kind)).length}`); };
    const own = closest((o) => !!called(s, o));
    if (own) return (d.acts[own.act].lead && d.acts[own.act].lead(s, own)) || to(own, called(s, own));
    if (wild && dry(wild) && G.dist(p.x, p.y, center(wild.x), center(wild.y)) < BY) return count(wild, 'wild', '摘' + O.name(wild.item));
    const deep = closest((o) => can('wild')(o) && !!o.stands && !G.Map.standTile(G.map, o, p.x, p.y)), gap = (o) => G.dist(p.x, p.y, center(o.x), center(o.y));      // 长在水当中的
    if (deep && O.ride && O.ride.boat) return count(deep, 'wild', '摘' + O.name(deep.item));                                     // 已经在船上了：水里的先摘完，再靠岸
    if (deep && steed && [pit, wild].every((o) => !o || gap(steed) < gap(o))) return to(steed, `坐${d.mount.name} · 摘${O.name(deep.item)}`);      // 小船比哪样都近：先坐船去，省得在岸上忙完了再走回来上船
    const slope = G.map.objects.find((o) => o.act === 'slope' && !O.did(s, 'slope', o.id));
    if (slope) return to(slope, `${SLOPES[slope.id].name} · ${says(SLOPES[slope.id], 1)}`);
    if (pit) return count(pit, 'dig', d.dig.name);
    if (wild) return dry(wild) ? count(wild, 'wild', '摘' + O.name(wild.item)) : afloat(wild, '摘' + O.name(wild.item));
    const view = d.sights.find((q) => q.area && visible(s, q));
    if (view) return { x: center(view.at[0]), y: center(view.at[1]), label: `去${d.areas[view.area]}看看` };
    const stall = d.swap && !O.due(s) && O.offers(s).some((q) => !q.done && !q.short) && G.map.objects.find(can('swap'));
    const wait = !stall && closest((o) => seat(s, o));
    return stall ? to(stall, '换东西') : wait ? to(wait, SIT) : null;
  };

  const DETOUR = 32;                   // 绕去骑上，少说也得省下这么远（像素）
  /** 绕过去骑上脚力还更快：大按钮先领去骑上。坐船的不领，靠岸上下由她自己拿主意。 */
  O.lift = (at) => {
    const m = def().mount, p = G.player;
    if (!steed || m.boat || O.run || at.fish) return at;
    const x = center(steed.x), y = center(steed.y);
    return G.dist(p.x, p.y, x, y) + G.dist(x, y, at.x, at.y) / m.speed + DETOUR < G.dist(p.x, p.y, at.x, at.y) ? to(steed, `骑上${m.name}`) : at;
  };

  // ---------- 每帧 ----------

  /** 站在这儿，眼睛往哪儿偏几个像素；不偏是 null。 */
  O.eye = () => { const { eye } = def(); return (eye && eye(G.state)) || null; };
  /** 正滑着返回 true：走路的那一套这一帧不用跑。 */
  O.update = (dt, s) => {
    const p = G.player, { tick } = def();
    if (tick) tick(dt, s);
    if (O.run) { glide(dt); return true; }
    if (O.work) toil(s, dt);
    if (brink(s, p)) return true;
    for (const o of G.map.objects) if (o.act === 'wild' && G.dist(p.x, p.y, center(o.x), center(o.y)) <= NEAR) { pick(s, o); break; }
    gaze(s, p);
    return false;
  };
})(globalThis.G = globalThis.G || {});
