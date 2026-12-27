// 花钱叫铁蛋敲锣：营业的时候敲一个钟头，吆喝来「3×桌数」位，围在门前买了就走，不占桌、不排队。半个月一回。不依赖 DOM。
// 这里只管存档里那几个数；怎么敲、来的人怎么走，见 shop/hawkfolk.js，晚到的，没下到以前敲不了，别的照旧。
// state.hawk = { last 上一回是第几天（0 没敲过）, n 敲过几回, fee 花了多少, size 说好来几位, came 露面几位（重开页面又跑来一趟的不重数）, left 还有几位没拿到（没来的、等着的）, sold 拿走几份, coins 进账多少, t 锣还敲几秒 }。
//   散了以后 left、t 归零，别的留着给日结看。
(function (G) {
  'use strict';

  const H = (G.Hawk = {});
  H.FEES = [0, 0, 0, 1800, 3200, 6000, 8000];    // 几级小馆多少钱
  H.EACH = 3;                                    // 一张桌子顶几位

  H.blank = () => ({ last: 0, n: 0, fee: 0, size: 0, came: 0, left: 0, sold: 0, coins: 0, t: 0 });
  /** 今天敲过：{ came, sold, coins, fee }；没敲是 null。 */
  H.today = (s) => { const { last, came, sold, coins, fee } = s.hawk; return last === s.day ? { came, sold, coins, fee } : null; };

  H.clean = (s) => {
    const h = s.hawk = Object.assign(H.blank(), Object.fromEntries(Object.entries(s.hawk).filter(([k]) => k in H.blank())));
    for (const k of Object.keys(h)) h[k] = k === 't' ? G.clamp(h.t, 0, G.SEC_PER_HOUR) : Math.max(0, Math.floor(h[k]));
    h.last = Math.min(h.last, s.day);
    h.size = Math.min(h.size, H.EACH * Math.max(...G.BUILDINGS.restaurant.tables));
    h.fee = Math.min(h.fee, Math.max(...H.FEES));
    for (const k of ['left', 'came']) h[k] = Math.min(h[k], h.size);
  };
  // 晚到的那份没下到以前，垫几个空的
  const idle = () => {};
  Object.assign(H, { init: idle, update: idle, clear: idle, on: () => false, dish: () => '' });
})(globalThis.G = globalThis.G || {});
