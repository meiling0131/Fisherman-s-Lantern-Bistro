// 阿舟：他穿什么、手里拿什么，给他置办的学里的东西和学里的名声，今天放不放假。不依赖 DOM。
// state.zhou = {
//   own { 衣裳、帽子、手里拿的 -> 1 }, wear 身上那身, hat 头上的, hold 手里的（空串是他平常那样），
//   kit { 学里的东西 -> 哪天置办的 }, fame 学里的名声, sent { 他没回来时寄去的 -> 哪天寄的 }
// }
(function (G) {
  'use strict';

  const Z = (G.Zhou = {});
  /** 他的衣裳、帽子、手里拿的：{ name, kind robe | hat | hold, from, tags, coins, need, pair 跟她哪身成对, desc, look }。写法同 G.CLOTHES。 */
  G.HIS = {};
  /** 带去学里的东西：{ name, coins, wood, stone, desc }。 */
  G.KIT = {};

  Z.blank = () => ({ own: {}, wear: '', hat: '', hold: '', kit: {}, fame: 0, sent: {} });
  /** 只管一天的，早上换新的。 */
  Z.daily = () => ({ lunch: '' });
  /** 读档时收拾坏的。 */
  Z.clean = () => {};

  /** 他回来了没有。 */
  Z.home = (s) => s.tale.home > 0;
  /** 今天学里放不放假：上两天歇一天，过节也放。他回来的第二天正好歇着。 */
  Z.off = (s) => Z.home(s) && s.day > s.tale.home && ((s.day - s.tale.home) % 3 === 1 || !!G.FESTS[(G.Year.fest(s) || {}).id]);
  /** 眼下这身：[衣裳, 帽子, 手里]。相片里他的穿戴就存这三个。 */
  Z.on = (s) => [s.zhou.wear, s.zhou.hat, s.zhou.hold];
  Z.has = (s, id) => !!s.zhou.own[id];
  /** 送他一样；已经有了返回 false。 */
  Z.give = (s, id) => {
    if (!G.HIS[id] || Z.has(s, id)) return false;
    s.zhou.own[id] = 1;
    G.bus.emit('zhou:got', { id });
    return true;
  };
})(globalThis.G = globalThis.G || {});
