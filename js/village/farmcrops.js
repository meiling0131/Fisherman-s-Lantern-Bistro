// 后添的九样作物，添到 village/farm.js 的名单里，一共二十四样。种子各有来路：石头底下、篱笆桩子、货船、灶台边、豆包埋的、菜王赛。
// 灶台边的葱姜搁过一夜就发芽。包上的条子在 story/farmlore.js，长相在 art/farmfield.js，图标在 art/farmicons.js。
(function (G) {
  'use strict';

  const F = G.Farm;
  const WARM = ['spring', 'summer'], COLD = ['winter', 'spring'];
  /** 代号、名字、头一回几个钟头、一格几份、哪几季种、种子哪儿来、收了会做什么菜；料的代号跟作物一样。where 种子在哪儿，got 得着的时候说什么。 */
  const add = (id, name, grow, n, when, from, dish, more) => F.add(id, Object.assign({ name, item: id, grow, n, when, from, dish }, more));

  add('garlic', '蒜', 18, 3, ['autumn', 'winter', 'spring'], 2, 'garlic_shrimp');
  add('carrot', '胡萝卜', 16, 3, ['autumn', 'winter', 'spring'], 3, 'carrot_rice', { big: 'carrot_stand' });
  add('pea', '豌豆', 12, 2, COLD, 4, 'pea_cake', { again: 6 });
  add('scallion', '葱', 9, 2, ['autumn', 'winter', 'spring', 'summer'], 'home', 'scallion_noodle', { again: 5, where: '厨房：留一根过夜，自己会发芽' });
  add('ginger', '姜', 24, 3, WARM, 'home', 'ginger_crab', { where: '厨房：留一块过夜，自己会发芽' });
  add('sweetpotato', '红薯', 24, 4, ['summer', 'autumn'], 'boat', 'silk_potato', { big: 'yam_stove' });
  add('cane', '甘蔗', 30, 4, ['summer', 'autumn'], 6, 'cane_shrimp', { where: '第六垄的篱笆桩子里，有一根是活的', got: '篱笆桩子里有一根发了芽，是甘蔗。会种了' });
  add('peanut', '花生', 22, 3, WARM.concat('autumn'), 'hid', 'vinegar_peanut', { big: 'peanut_bench', where: '豆包那儿。他埋起来了，埋在哪儿他也忘了' });
  add('strawberry', '草莓', 16, 2, COLD, 'fair', 'sugar_berry', { again: 7, times: 5, where: '菜王赛上，摆出来就有份' });

  /** 灶台边剩的葱、姜，过一夜发了芽：拿一份去种，早上说一声。 */
  F.nights.push((s, d) => {
    d.sprout = F.ORDER.filter((id) => F.CROPS[id].from === 'home' && !s.farm.known[id] && s.inv[id] > 0);
    for (const id of d.sprout) { s.inv[id]--; s.farm.known[id] = s.day; }
  });
})(globalThis.G = globalThis.G || {});
