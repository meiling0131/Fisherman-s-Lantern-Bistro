// 后添的三样添置：堆肥、蜂箱、晒场。老六样在 village/farm.js；堆肥和蜂箱怎么管成色，见 village/farmgrade.js；画在 art/farmyard.js。
// state.daily.farm.dried = 昨晚收走的菜干 { item, n, coins }，没有是 null。
(function (G) {
  'use strict';

  const F = G.Farm, step = F.step;
  G.join(F.WORKS, {
    compost: { name: '堆肥', levels: [step(1500, 20, 10, 60, '头四垄的菜，成色高一档'), step(9000, 50, 30, 420, '八垄都上，成色高一档')] },
    bees: { name: '蜂箱', honey: [0, 2, 5], levels: [step(3500, 30, 0, 240, '开花的菜一格多结一份，成色高一档；每天 2 罐蜜，当糖用'), step(16000, 60, 20, 1100, '满地的成色都高一档；每天 5 罐蜜')] },
    dry: { name: '晒场', most: [0, 12, 30], levels: [step(2600, 40, 0, 180, '堆得最多的菜，一天晒 12 份，货郎照本价收'), step(14000, 80, 20, 950, '一天晒 30 份')] },
  });
  // 都摆在地的西头，挨着鸡舍、石磨。水渠到了三级，边上多一口井；石磨到了三级，西边立一架风车
  Object.assign(F.YARD, { well: { x: 28, y: 1, w: 1, h: 1, of: 'canal', from: 3 }, sail: { x: 21, y: 8, w: 2, h: 1, of: 'mill', from: 3 }, compost: { x: 28, y: 2, w: 1, h: 1 }, bees: { x: 26, y: 2, w: 2, h: 1 }, dry: { x: 23, y: 7, w: 3, h: 2 } });

  F.SPARE = 30;                                    // 晒场不动的：每样留这么多做菜
  /** 晒哪样：地里出的，青菜和街坊等着换的不算，多出来最多的那样。没有多的是空串。 */
  F.surplus = (s) => {
    const asked = s.farm.swap && s.farm.swap.want, left = (it) => (s.inv[it] || 0) - F.SPARE;
    return [...new Set(F.ORDER.map((id) => F.CROPS[id].item))].filter((it) => it !== 'veg' && it !== asked && left(it) > 0 && G.worth(it)).sort((a, b) => left(b) - left(a))[0] || '';
  };
  F.nights.push((s, d) => {
    const honey = F.WORKS.bees.honey[F.lv(s, 'bees')], item = F.lv(s, 'dry') && !s.farm.off.dry ? F.surplus(s) : '';
    if (honey) s.inv.sugar = (s.inv.sugar || 0) + honey;
    d.dried = null;
    if (!item) return;
    const n = Math.min(F.WORKS.dry.most[F.lv(s, 'dry')], s.inv[item] - F.SPARE), coins = n * G.worth(item);
    s.inv[item] -= n;
    G.addCoins(s, coins, false);
    d.dried = { item, n, coins };
  });
})(globalThis.G = globalThis.G || {});
