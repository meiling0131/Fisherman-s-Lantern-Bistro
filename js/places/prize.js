// 彩头铺「这一季」：四季各上一批新货，换季换一批，过季收起来明年再摆；还有换不完的彩头袋。不依赖 DOM。
// state.prize = { got { 货 -> 哪天换的 }, bags 换走过几袋 }
(function (G) {
  'use strict';

  const P = (G.Prize = {});
  P.blank = () => ({ got: {}, bags: 0 });
  /** 读档时收拾坏的。 */
  P.clean = () => {};
})(globalThis.G = globalThis.G || {});
