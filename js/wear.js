// 衣橱：衣裳（G.CLOTHES，存在 state.bazaar.clothes / wear）和头饰（G.HATS），今天穿得应不应景。不依赖 DOM。
// state.wear = { own: { 头饰 -> 1 }, hat 头上戴的 }
(function (G) {
  'use strict';

  const W = (G.Wear = {});
  G.HATS = {};
  /** 送一身衣裳或一样头饰；已经有了返回 false。 */
  W.give = (s, id) => {
    const box = G.HATS[id] ? s.wear.own : s.bazaar.clothes;
    if (box[id]) return false;
    box[id] = 1;
    G.bus.emit('wear:got', { id });
    return true;
  };
  /** 今天穿的应不应景：应景返回一句话，不应景是空串。 */
  W.fit = (s) => '';
})(globalThis.G = globalThis.G || {});
