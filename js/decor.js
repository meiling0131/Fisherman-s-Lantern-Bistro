// 小屋的家具：有几件、摆在哪儿、屋里有多温馨。不依赖 DOM。
// state.home = { own: { 家具 -> 手里几件（摆出去的也算）}, put: [{ id, x, y }], wall 墙纸, floor 地板 }
(function (G) {
  'use strict';

  const D = (G.Decor = {});
  G.FURNITURE = {};
  /** 送一件家具。 */
  D.give = (s, id, n) => {
    const k = n || 1;
    s.home.own[id] = (s.home.own[id] || 0) + k;
    G.bus.emit('decor:got', { id, n: k });
  };
  /** 翻到第二天早上：只改数据。 */
  D.morning = (s) => {};
  /** 屋里有多温馨。 */
  D.cosy = (s) => 0;
})(globalThis.G = globalThis.G || {});
