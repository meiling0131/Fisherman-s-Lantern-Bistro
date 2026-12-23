// 三十天的新鲜事：每天一件，谁来说什么、要做什么、给什么。规则在 days.js，样子见 docs/superpowers/specs/2026-12-23-v2-design.md 的「六包」。
// 只有数据，不依赖 DOM。
(function (G) {
  'use strict';

  const L = (G.DayLore = {});
  /** 话里的二选一：选过的记在 state.days.pick[k]，0 是头一个。 */
  L.ask = (k, a, b) => ({ ask: k, opts: [a, b] });
  /** 选了头一个（第二个）才说的几句；k 不写就是刚问的那一处。 */
  L.if0 = (lines, k) => ({ on: 0, lines, k: k || '' });
  L.if1 = (lines, k) => ({ on: 1, lines, k: k || '' });
  /** 出场的人：{ 名字的拼音: { name, look, small 是不是孩子 } }。 */
  L.CAST = {};
  /** 三十天，一天一件。 */
  L.EVENTS = [];
  /** 三十天以后，街坊的委托。 */
  L.JOBS = [];
})(globalThis.G = globalThis.G || {});
