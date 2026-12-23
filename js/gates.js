// 自动的东西按日子一样一样放开：第几天起请得到服务员、造得了水车。不依赖 DOM。
// state.gate = { free 早先的存档，一律不拦 }
(function (G) {
  'use strict';

  const A = (G.Gate = {});
  /** 还没到日子：返回一句话；能用了返回空串。key 是岗位、机器的名字，nth 是第几个（第几级）。 */
  A.why = (s, key, nth) => '';
})(globalThis.G = globalThis.G || {});
