// 画面底下的对话框：放大的小人、名字、逐字出来的话、二选一。比整屏的剧情轻，放的时候世界停着。
(function (G) {
  'use strict';

  const T = (G.Talk = {});
  T.on = () => false;
  /** 一句句放出来，放完（或者跳过）做 done。lines 的样子见 daylore.js。 */
  T.play = (lines, done, opts) => { if (done) done(); };
})(globalThis.G = globalThis.G || {});
