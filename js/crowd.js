// 客流：今天为什么人多、为什么人少。一天一个由头，按日子定好，不用随机数；四季底子不同。不依赖 DOM。
(function (G) {
  'use strict';

  const C = (G.Crowd = {});
  // k 是午市、晚市各几倍；like 是今天爱点哪一类（G.Orders.HINTS）
  G.CROWDS = {
    plain: { name: '寻常日子', line: '没什么由头，该来的都会来', k: [1, 1], like: '' },
  };
  /** 写死的由头：第几天（从寒露数）-> 由头的名字。 */
  G.CROWD_FIX = {};
  /** 那天是什么由头：{ id, name, line, k, like }。不写哪天就是今天。 */
  C.of = (s, day) => Object.assign({ id: 'plain' }, G.CROWDS.plain);
})(globalThis.G = globalThis.G || {});
