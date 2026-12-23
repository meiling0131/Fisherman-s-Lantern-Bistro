// 新鲜事里的小游戏：写春联、立蛋、称人、认食评家、打雪仗、酿酒、尝三碗。
(function (G) {
  'use strict';

  const P = (G.DayPlay = {});
  /** 开一局小游戏；玩完做 done({ grade 0 没成 | 1 成了 | 2 漂亮, score })。 */
  P.open = (game, opts, done) => { if (done) done({ grade: 1, score: 0 }); };
})(globalThis.G = globalThis.G || {});
