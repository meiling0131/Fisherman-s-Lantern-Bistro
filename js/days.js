// 新鲜事的规则：今天是哪一件、做到哪一步、地图上摆着什么。话都写在 daylore.js。不依赖 DOM。
// state.days = { seen: { 哪件 -> 1 做成了 | 2 没赶上 }, pick: { 选过的话 -> 0 | 1 }, bag: [委托的洗牌袋] }
// state.daily.event = { id, st: '' | 'on' | 'done' | 'late', n 做了几个, step 第几步, foe 对头做了几个 }
(function (G) {
  'use strict';

  const D = (G.Days = { props: [], show: null });      // props 地图上摆着的东西；show(lines, done, opts) 由 talk.js 接上，没接上就当放完了
  /** 开局、换了一天，重新摆一遍。 */
  D.init = (s) => {};
  /** 翻到第二天早上：只改数据。 */
  D.morning = (s) => {};
  /** 每帧。me 为假：老板娘人在外镇（外海）。 */
  D.update = (dt, s, me) => {};
  /** 今天是哪一件（G.DayLore.EVENTS 或 JOBS 里的一条）；没有返回 null。 */
  D.today = (s) => null;
})(globalThis.G = globalThis.G || {});
