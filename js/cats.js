// 猫一家：喂熟了的馋猫、它带回来的小猫，在客栈里玩。不依赖 DOM。馋猫来偷菜那段在 events.js。
// state.cat = { fed 喂过几次, home 住下了, love 亲密度, name }，state.cats = [{ id, name, coat, temper, love, day }] 小猫
(function (G) {
  'use strict';

  const C = (G.Cats = {});
  /** 开局、换了一天，重新摆一遍。 */
  C.init = (s) => {};
  /** 翻到第二天早上：只改数据。 */
  C.morning = (s) => {};
  /** 每帧。me 为假：老板娘人在外镇（外海）。 */
  C.update = (dt, s, me) => {};
})(globalThis.G = globalThis.G || {});
