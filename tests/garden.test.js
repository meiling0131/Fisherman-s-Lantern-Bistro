'use strict';
// 菜园四到六级：一天出多少、带几把葱姜、造价和要小馆几级；满级盖得过小馆一天用的。画晚一步到，没到先画三级的样子。
const test = require('node:test'), assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');
const B = () => G.Building, D = () => G.BUILDINGS.garden;

test('菜园六级：一天 4、8、14，再往上 24、38、56 份；越往上越贵', () => {
  assert.equal(D().max, 6);
  assert.deepEqual(D().yield, [0, 4, 8, 14, 24, 38, 56]);
  assert.deepEqual(D().levels.slice(4).map((c) => c.coins), [14000, 36000, 80000]);
  for (let lv = 2; lv <= 6; lv++) for (const k of ['coins', 'wood', 'stone']) assert.ok(D().levels[lv][k] > D().levels[lv - 1][k], `${lv} 级的 ${k}`);
});

test('头三级照旧，四、五、六级要小馆三、四、五级', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((lv) => B().needRestaurant('garden', lv)), [1, 2, 3, 3, 4, 5]);
  const s = fresh();
  Object.assign(s, { coins: 1e6, wood: 999, stone: 999 });
  Object.assign(s.buildings, { restaurant: 3, garden: 4 });
  s.gate.free = 1;
  assert.ok(B().canUpgrade(s, 'garden').reasons.some((r) => r.code === 'restaurant'));
  s.buildings.restaurant = 4;
  assert.deepEqual(B().canUpgrade(s, 'garden').reasons, []);
});

test('四级起一并带几把葱、几块姜，收的时候一起进背包，记在今天的账上；签翻倍也一样翻', () => {
  for (const [lv, scallion, ginger] of [[3, 0, 0], [4, 3, 2], [5, 5, 3], [6, 8, 5]]) {
    const s = fresh(), log = record('garden:harvest');
    s.buildings.garden = lv;
    s.garden.ripe = true;
    assert.equal(B().harvestGarden(s), D().yield[lv]);
    assert.deepEqual([s.inv.veg, s.inv.scallion || 0, s.inv.ginger || 0], [D().yield[lv], scallion, ginger], `${lv} 级`);
    assert.deepEqual(log[0].p, { amount: D().yield[lv], more: scallion ? { scallion, ginger } : {} });
  }
  const s = fresh();
  s.buildings.garden = 4; s.garden.ripe = true;
  const has = G.Cards.has;
  G.Cards.has = (q, id) => id === 'harvest';
  B().harvestGarden(s);
  G.Cards.has = has;
  assert.deepEqual([s.inv.veg, s.inv.scallion, s.inv.ginger], [48, 6, 4]);
});

test('面板上说清楚一天给什么', () => {
  assert.equal(G.buildingEffect('garden', 3), '每天 14 份蔬菜');
  assert.equal(G.buildingEffect('garden', 6), '每天 56 份蔬菜，带 8 把葱、5 块姜');
});
