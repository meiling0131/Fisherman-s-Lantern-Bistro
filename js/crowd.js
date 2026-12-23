// 客流：今天为什么人多、为什么人少。一天一个由头，按日子定好，不用随机数；四季底子不同。不依赖 DOM。
(function (G) {
  'use strict';

  const C = (G.Crowd = {});
  C.LIKE = 3;                      // 今天爱点的菜：被点到的机会几倍
  C.MARKUP = 0.1;                  //               卖贵几成
  const APART = 2;                 // 前两天来过的由头今天不来：三天里不重样
  const AGAIN = 10;                // 来过以后隔这么多天，才和没来过的一样容易轮到

  // k 是午市、晚市各几倍；like 是今天爱点哪一类（G.Orders.HINTS 的分类，cheap 是便宜的）；tip 小费几倍；calm 耐心几倍
  // 什么时候轮得到：in 只在这几季，sky 只在这种天气，w 比别的容易轮到几倍
  G.CROWDS = {
    plain: { name: '寻常日子', line: '没什么由头，该来的都会来', k: [1, 1], like: '' },
    caravan: { name: '商队过境', line: '骆驼铃响了一早上。赶路的人中午到，菜要够辣', k: [1.5, 1.05], like: 'spice' },
    ferry: { name: '渡口停船', line: '浪大，渡船停了。走不成的人，天一黑就想喝口热汤', k: [1, 1.4], like: 'soup' },
    rain: { name: '雨天躲雨', line: '下着雨，来的人少，来了就不急着走', k: [0.8, 0.85], like: '', calm: 1.4, sky: '小雨', w: 3 },
    snow: { name: '大雪封路', line: '雪把路埋了。走得到这儿的，都舍得多给几文', k: [0.6, 0.65], like: '', tip: 1.5, sky: '飘雪', w: 3 },
    opera: { name: '邻村唱戏', line: '邻村搭台唱戏，中午没人。散了戏，全往这边来', k: [0.7, 1.5], like: '' },
    farm: { name: '农忙', line: '地里抢活儿，中午要吃带饭的，扒完就走', k: [1.45, 0.95], like: 'rice', in: ['spring', 'summer', 'autumn'] },
    outing: { name: '踏青', line: '出来踏青的，毛毛雨也拦不住。走累了，想吃口青菜', k: [1.5, 1], like: 'veg', in: ['spring'], w: 4 },
    heat: { name: '伏天', line: '中午热得没人动，天黑了才出来找吃的', k: [0.6, 1.45], like: '', in: ['summer'], w: 3 },
    scholar: { name: '书生赶路', line: '一路都是赶路的书生。兜里不宽，拣实惠的点', k: [1.2, 1.15], like: 'cheap' },
    dock: { name: '码头卸货', line: '码头靠了大船。卸货的人，一顿能吃三碗饭', k: [1.4, 1.1], like: 'rice' },
    wedding: { name: '娶亲', line: '村里办喜事，晚上一拨一拨来沾喜气', k: [0.95, 1.45], like: '' },
    fair: { name: '邻镇赶集', line: '人都去邻镇赶集了。店里清静，正好出门', k: [0.7, 0.75], like: '' },
    mend: { name: '官道补路', line: '官道在补，过路的都绕着走。正好忙点别的', k: [0.75, 0.75], like: '' },
    harvest: { name: '收成好', line: '今年收成好，人人手松', k: [1.1, 1.15], like: '', tip: 1.3, in: ['autumn'], w: 3 },
    temple: { name: '香客进山', line: '进山烧香的人路过，吃得素，要带青菜的', k: [1.25, 1], like: 'veg' },
  };
  /** 写死的由头：第几天（从寒露数）-> 由头的名字。 */
  G.CROWD_FIX = { 5: 'snow' };
  // 头一年平常日子的次序：每种先见一遍，和那天的事也搭得上。天气对不上的，还是另外挑
  const FIRST = {
    3: 'dock', 4: 'ferry', 7: 'wedding', 12: 'outing', 15: 'farm', 16: 'caravan', 18: 'opera', 19: 'heat', 20: 'rain', 22: 'fair', 23: 'harvest', 26: 'mend', 27: 'temple', 28: 'scholar',
  };

  // ---------- 今天是什么由头 ----------

  /** 那天的天气、季节：只拿日子算，不用真的走到那天。 */
  function outlook(day, from) {
    const q = { day, tale: { from }, daily: { weather: G.newDaily(day).weather } };
    G.Year.clear(q);
    return { sky: G.Year.sky(q), season: G.Year.season(q), fest: G.Year.fest(q) };
  }
  const feasting = (day) => G.Feast.nextDay(day) === day;

  let memo = { from: 0, ids: [], last: {} };      // 算过的：第几天 -> 由头，由头 -> 上回是第几天
  /** 平常日子轮到谁：季节、天气对得上的里头挑，前两天来过的、后两天写死的都让开，越久没来的越容易轮到。 */
  function draw(n, now) {
    const near = memo.ids.slice(-APART);
    for (let i = 1; i <= APART; i++) near.push(G.CROWD_FIX[n + i]);
    const pool = Object.keys(G.CROWDS).filter((id) => {
      const q = G.CROWDS[id];
      return !near.includes(id) && (!q.in || q.in.includes(now.season)) && (!q.sky || q.sky === now.sky);
    });
    if (pool.includes(FIRST[n])) return FIRST[n];
    const w = pool.map((id) => (G.CROWDS[id].w || 1) * Math.min(1, (n - (memo.last[id] || -AGAIN)) / AGAIN));
    let r = G.hash2(n, 71) * w.reduce((a, b) => a + b, 0);
    return pool.find((id, i) => (r -= w[i]) < 0) || pool[0];
  }
  /** 第 n 天的由头叫什么。要避开前两天的，就从头一天往后排，排过的记着。 */
  function idOf(n, from) {
    if (memo.from !== from) memo = { from, ids: [], last: {} };
    for (let i = memo.ids.length + 1; i <= n; i++) {
      const day = from + i - 1, now = outlook(day, from);
      const id = G.CROWD_FIX[i] || (now.fest ? now.fest.id : feasting(day) ? 'feast' : i <= 2 ? 'plain' : draw(i, now));
      memo.ids.push(id);
      memo.last[id] = i;
    }
    return memo.ids[n - 1];
  }

  let held = {};                   // 正用着的那天。价钱、点菜都来问，别每回都重算
  /**
   * 那天是什么由头：{ id, name, line, k 午市晚市各几倍, like 爱点哪一类, tip, calm, more 过节和鱼宴另外多出来的几倍 }。不写哪天就是今天。
   * 过节的 id 是节的名字，办鱼宴的是 feast：它们自己带着变化，k 都是 1。
   */
  C.of = (s, day) => {
    const at = day == null ? s.day : day, from = s.tale.from, n = G.Year.nth(s, at), fix = G.CROWD_FIX[n];
    if (held.at === at && held.from === from && held.fix === fix) return held.q;
    const id = fix || (n ? idOf(n, from) : feasting(at) ? 'feast' : 'plain'), f = G.Year.fest(s, at), feast = feasting(at);
    const q = Object.assign({ id, tip: 1, calm: 1 }, f && !fix ? { name: f.name, line: f.desc, k: [1, 1], like: '' }
      : id === 'feast' ? { name: '鱼宴', line: '主题菜卖双倍价，客人多两成半', k: [1, 1], like: '' } : G.CROWDS[id]);
    q.more = ((f && f.crowd) || 1) * (feast ? G.Feast.CROWD : 1);
    held = { at, from, fix, q };
    return q;
  };

  // ---------- 今天爱点什么 ----------

  /** 这道菜今天是不是大家都爱点的。 */
  C.likes = (s, id) => {
    const like = C.of(s).like;
    return !!like && (like === 'cheap' ? G.RECIPES[id].tier === 1 && G.serves(id) === 1 : G.Orders.match(like, id));
  };
  C.markup = (s, id) => (C.likes(s, id) ? C.MARKUP : 0);
  C.tip = (s) => C.of(s).tip;
  C.patience = (s) => C.of(s).calm;

  // ---------- 几点来几位 ----------

  // 四季的底子：rate 两市每个游戏小时平均来几位，peak 各自几点最旺，late 晚市几点以后就没什么人了
  const BASE = {
    autumn: { rate: [8.2, 8.2], peak: [12.3, 18.83] },
    winter: { rate: [8, 8.4], peak: [12.3, 18.17], late: 20.5 },
    spring: { rate: [9, 7.6], peak: [12.3, 18.83] },
    summer: { rate: [6.4, 9.6], peak: [12.3, 20.17] },
  };
  const TOP = 1.45, EDGE = 0.55, TAIL = 0.2;       // 最旺的时候、两头、过了 late 以后，是平均的几倍
  /** 这个钟点归哪一市：0 午市 | 1 晚市。 */
  const half = (clock) => (clock < (G.CUSTOMER.meals[0][1] + G.CUSTOMER.meals[1][0]) / 2 ? 0 : 1);
  /** 只算四季的底子，每个游戏小时来几位：中间高，两头低，一市平均下来正好是 rate。 */
  C.base = (season, clock) => {
    const b = BASE[season] || BASE.autumn, i = half(clock), [from, to] = G.CUSTOMER.meals[i], top = b.peak[i];
    const end = (i && b.late) || to, low = end < to ? TAIL : EDGE, left = clock < top;
    const edge = left ? EDGE : low, side = Math.min(1, left ? (top - clock) / (top - from) : (clock - top) / (end - top));
    const mean = ((top - from) * (TOP + EDGE) / 2 + (end - top) * (TOP + low) / 2 + (to - end) * low) / (to - from);
    return b.rate[i] * (edge + (TOP - edge) * (1 + Math.cos(Math.PI * side)) / 2) / mean;
  };
  /** 今天这个钟点，每个游戏小时来几位（口碑、菜色、过节那些另外乘）。 */
  C.rate = (s, clock) => C.base(G.Year.season(s), clock) * C.of(s).k[half(clock)];

  const EASY = 1.5, STEEP = 0.2;
  /**
   * 长年攒下的招客本事（名气、口碑、菜色、码头……）乘起来是 k 倍，真正多来几倍：EASY 倍以内照实算（头几天不受影响），往后越涨越慢。
   * 店里就那么多桌，全照实算就天天挤满，看不出哪天人多、哪天人少。
   */
  C.pull = (k) => (k <= EASY ? k : EASY * Math.pow(k / EASY, STEEP));
  /** 眼下这一市，今天的事让人多来几倍：由头、过节、鱼宴。渔火招来的人也照它。 */
  C.now = (s) => { const q = C.of(s); return q.k[half(s.clock)] * q.more; };

  let plain = 0;
  /** 那天一整天来多少人，是寻常秋日的几倍：由头、季节、过节、鱼宴、早开晚收都算上。 */
  C.size = (s, day) => {
    const sum = (list) => list.reduce((a, b) => a + b.n, 0);
    if (!plain) for (const { from, to } of G.Hours.MEALS) for (let t = from; t < to; t += 0.5) plain += C.base('autumn', t + 0.25);
    return sum(C.flow(s, day)) / plain;
  };

  // ---------- 给界面看的 ----------

  const LOVE = { spice: '辣的', rice: '带饭的', veg: '带青菜的', soup: '热汤', cheap: '实惠的' };
  /** 「爱点辣的」；没有特别爱点的是空串。 */
  C.love = (q) => (q.like ? '爱点' + (LOVE[q.like] || G.ITEMS[q.like].name) : '');
  const level = (k) => (k >= 1.35 ? '很旺' : k >= 1.1 ? '旺' : k > 0.9 ? '' : k > 0.65 ? '淡' : '很淡');
  const TIPS = { 1.5: '小费多一半', 1.3: '小费多三成' };
  /** 这个由头带来什么变化，一样一句：['午市很旺', '爱点辣的']。 */
  C.how = (q) => {
    const [a, b] = q.k.map((k) => level(k * (q.more || 1))), out = [];
    if (a && a === b) out.push('午市晚市都' + a);
    else { if (a) out.push('午市' + a); if (b) out.push('晚市' + b); }
    if (!out.length) out.push('客人照常');
    if (q.like) out.push(C.love(q));
    if (TIPS[q.tip]) out.push(TIPS[q.tip]);
    if (q.calm > 1) out.push('坐得住，不催菜');
    return out;
  };
  /** 报由头：「商队过境：骆驼铃响了一早上……」。寻常日子没什么可报；过节、鱼宴另有人说，是空串。 */
  C.say = (s, day) => { const q = C.of(s, day); return q.id !== 'plain' && G.CROWDS[q.id] ? `${q.name}：${q.line}` : ''; };
  const MANY = { 很旺: '人很多', 旺: '人多', 淡: '人少', 很淡: '人很少' };
  /** 这一市怎么样，key 是 lunch | dinner：「人很多，爱点辣的」。照常是空串。 */
  C.meal = (q, key) => [MANY[level(q.k[key === 'dinner' ? 1 : 0] * (q.more || 1))], C.love(q)].filter(Boolean).join('，');
  /** 那天的客流：两市每半个钟头一根 { key, t 几点, n 每个钟头来几位 }，由头、节日、鱼宴都算上。 */
  C.flow = (s, day) => {
    const q = C.of(s, day), season = G.Year.season(s, day), out = [];
    (day == null || day === s.day ? G.Hours.of(s) : G.Hours.MEALS).forEach(({ key, from, to }, i) => {
      for (let t = from; t < to; t += 0.5) out.push({ key, t, n: C.base(season, t + 0.25) * q.k[i] * q.more });
    });
    return out;
  };
})(globalThis.G = globalThis.G || {});
