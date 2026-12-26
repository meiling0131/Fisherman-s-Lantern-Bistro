// 和阿舟一起出门、一起过节：放假那天去哪儿、到了停在哪几处、说什么，过节挑哪一样玩。不依赖 DOM。
// state.together = { trips { 镇 -> 一起走完过几趟 }, fests { 节 -> { 挑过的哪一样 -> 哪天 } }, last 上回一起出门是哪天 }
(function (G) {
  'use strict';

  const T = (G.Together = {});
  T.blank = () => ({ trips: {}, fests: {}, last: 0 });
  /** 只管一天的，早上换新的。 */
  T.daily = () => ({ spots: [], sweet: 0 });
  /** 读档时收拾坏的。 */
  T.clean = () => {};
})(globalThis.G = globalThis.G || {});
