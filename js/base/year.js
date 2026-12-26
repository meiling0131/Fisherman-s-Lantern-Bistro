// 一年二十四天：一天过一个节气。四季、当季的鱼、节日，还有它们带来的小变化。不依赖 DOM。
// state.tale.from 是哪一天过寒露。0 是故事还没开始：没有节气、没有季节，什么都不变。
(function (G) {
  'use strict';

  const Y = (G.Year = {});
  Y.TERMS = [
    '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
    '清明', '谷雨', '立夏', '小满', '芒种', '夏至', '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
  ];
  Y.DAYS = Y.TERMS.length;
  Y.SEASONS = {
    autumn: { name: '秋天', fish: 'crab' },
    winter: { name: '冬天', fish: 'crucian' },
    spring: { name: '春天', fish: 'clam' },
    summer: { name: '夏天', fish: 'carp' },
  };
  const TURNS = [[21, 'autumn'], [15, 'summer'], [9, 'spring'], [3, 'winter'], [1, 'autumn']];      // 一年里第几天起换季
  Y.MORE = 1.5;                    // 当季的鱼多几成
  Y.MARKUP = 0.1;                  // 用它做的菜卖贵几成

  // 一年里第几天过什么节。only 是只有第几年才有。带来的变化：
  //   crowd 客人多几倍 | tip 小费几倍 | glow 渔火攒得快几倍 | like(菜谱) 客人偏爱什么 | run 一早来一趟鱼汛 | pair 成双来 | wild 地上的时令料多一倍 | clear 一定放晴
  const FESTS = {
    6: { id: 'solstice', name: '冬至', desc: '都想喝口热汤', like: (r) => r.style === 'stew' },
    8: { id: 'eve', name: '除夕', desc: '来吃年夜饭，客人多三成', crowd: 1.3 },
    9: { id: 'newyear', name: '新年', desc: '拜年的客人，小费多一倍', tip: 2 },
    10: { id: 'lantern', name: '元宵', desc: '满街赏灯，渔火攒得快一倍', glow: 2, clear: true },
    11: { id: 'exam', name: '会试', only: 1, desc: '街坊都点鲤鱼，替他讨彩头', like: (r) => !!r.needs.carp },
    13: { id: 'qingming', name: '清明', desc: '踏青去，地上的艾草多一倍', wild: true },
    14: { id: 'list', name: '放榜', only: 1, desc: '街坊来道喜，客人多三成', crowd: 1.3 },
    17: { id: 'dragon', name: '端午', desc: '一早来一趟大鱼汛', run: true },
    21: { id: 'seven', name: '七夕', desc: '客人成双成对地来', pair: true },
    24: { id: 'moon', name: '中秋', desc: '月亮最圆，客人多三成', crowd: 1.3, clear: true },
  };

  /** 从寒露那天数起是第几天，从 1 数；故事还没开始是 0。day 不写就是今天。 */
  Y.nth = (s, day) => (s.tale.from ? Math.max(0, (day == null ? s.day : day) - s.tale.from + 1) : 0);
  /** 一年里的第几天：1–24；还没开始是 0。 */
  Y.of = (s, day) => { const n = Y.nth(s, day); return n && ((n - 1) % Y.DAYS) + 1; };
  /** 第几年，从 1 数；还没开始是 0。 */
  Y.year = (s, day) => Math.ceil(Y.nth(s, day) / Y.DAYS);
  Y.term = (s, day) => Y.TERMS[Y.of(s, day) - 1] || '';
  Y.season = (s, day) => { const n = Y.of(s, day), t = n && TURNS.find((x) => n >= x[0]); return t ? t[1] : ''; };
  /** 今天是不是刚换季。 */
  Y.turned = (s) => Y.season(s) !== Y.season(s, s.day - 1);
  /** 地上和树上是什么样子：autumn | snow | spring | summer；故事没开始是空串。小雪那天才白。 */
  Y.look = (s) => { const q = Y.season(s); return q === 'winter' ? (Y.term(s) === '立冬' ? 'autumn' : 'snow') : q; };
  /** 明天：{ term 什么节气, sky 什么天气, fest 过什么节（没有是 null）, season 换到哪一季（不换是空串） }。 */
  Y.next = (s) => {
    const q = { day: s.day + 1, tale: s.tale, daily: { weather: G.newDaily(s.day + 1).weather } };
    Y.clear(q);
    return { term: Y.term(q), sky: Y.sky(q), fest: Y.fest(q), season: Y.turned(q) ? Y.season(q) : '' };
  };
  /** 离中秋还有几天；当天是 0。 */
  Y.left = (s) => { const n = Y.of(s); return n && Y.DAYS - n; };

  // ---------- 当季 ----------

  /** 当季的鱼；没有返回空串。 */
  Y.fish = (s) => { const q = Y.SEASONS[Y.season(s)]; return q ? q.fish : ''; };
  Y.hot = (s, id) => !!G.RECIPES[id].needs[Y.fish(s)];
  Y.markup = (s, id) => (Y.hot(s, id) ? Y.MARKUP : 0);

  // ---------- 天气 ----------

  /** 天气怎么说：冬天的雨是雪。 */
  Y.sky = (s) => (s.daily.weather === '小雨' && Y.look(s) === 'snow' ? '飘雪' : s.daily.weather);
  /** 看灯赏月的日子不下雨：每天早上换天气以后过一遍。 */
  Y.clear = (s) => { const f = Y.fest(s); if (f && f.clear) s.daily.weather = '晴天'; };

  // ---------- 节日 ----------

  /** 这天过什么节；没有返回 null。 */
  Y.fest = (s, day) => { const f = FESTS[Y.of(s, day)]; return f && (!f.only || f.only === Y.year(s, day)) ? f : null; };
  const today = (s, key, none) => { const f = Y.fest(s); return (f && f[key]) || none; };
  Y.crowd = (s) => today(s, 'crowd', 1);
  Y.tip = (s) => today(s, 'tip', 1);
  Y.glow = (s) => today(s, 'glow', 1);
  Y.run = (s) => today(s, 'run', false);
  Y.pair = (s) => today(s, 'pair', false);
  /** 眼下做不做得了这个节的菜：节前两天到节后一天。 */
  Y.near = (s, id) => [-1, 0, 1, 2].some((k) => { const f = Y.fest(s, s.day + k); return !!f && f.id === id; });
  /** 这道菜眼下应不应景：当季的时令菜，正赶上的节日菜、节气菜。平常的菜返回 false。 */
  Y.timely = (s, id) => { const r = G.RECIPES[id]; return (!!r.season && r.season === Y.season(s)) || (!!r.fest && Y.near(s, r.fest)) || (!!r.term && G.Terms.off(s, id) !== null); };
  /** 这道菜是不是今天大家都想吃的。 */
  Y.liked = (s, id) => { const like = today(s, 'like', null); return Y.timely(s, id) || (!!like && like(G.RECIPES[id])); };
})(globalThis.G = globalThis.G || {});
