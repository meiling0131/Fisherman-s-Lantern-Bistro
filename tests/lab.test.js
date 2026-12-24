'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const L = () => G.Lab;
function pantry(seed) {
  const s = fresh(seed);
  s.day = 2;
  for (const id of Object.keys(G.ITEMS)) s.inv[id] = 5;
  return s;
}

test('第 2 天起才能试菜', () => {
  const s = fresh();
  assert.equal(L().open(s), false);
  s.day = 2;
  assert.equal(L().open(s), true);
});

test('配对了：各用 1 份，学会这道菜，当场得一份', () => {
  const s = pantry();
  const log = record('recipe:found');
  const r = L().test(s, ['rice', 'clam']);
  assert.deepEqual([r.ok, r.id, r.fresh], [true, 'clam_rice', true]);
  assert.equal(s.known.clam_rice, 1);
  assert.equal(s.dishes.clam_rice, 1);
  assert.deepEqual([s.inv.rice, s.inv.clam, s.inv.veg], [4, 4, 5]);
  assert.equal(log[0].p.id, 'clam_rice');
  assert.equal(G.Cooking.unlocked(s, 'clam_rice'), true);
});

test('每道隐藏菜都试得出来，和食材的先后无关', () => {
  const s = pantry();
  s.inv.rice = s.inv.veg = 12;
  G.Farm.start(s);                         // 有六道要用自己种的菜
  assert.equal(L().ids.length, 20);
  assert.equal(L().left(s), 20);
  for (const id of L().ids) assert.equal(L().test(s, Object.keys(G.RECIPES[id].needs).reverse()).id, id);
  assert.equal(L().left(s), 0);
});

test('配错了：得一份大杂烩，记下来；同样的不能再试', () => {
  const s = pantry();
  const r = L().test(s, ['veg', 'spice']);
  assert.deepEqual([r.ok, r.id], [false, 'hodgepodge']);
  assert.equal(s.dishes.hodgepodge, 1);
  assert.equal(L().tried(s, ['spice', 'veg']), true);
  assert.equal(L().test(s, ['spice', 'veg']), null);
  assert.equal(s.inv.veg, 4, '没有白白用掉');
});

test('搭出本来就会的菜：给一份，不算新发现', () => {
  const s = pantry();
  const r = L().test(s, ['carp', 'spice']);
  assert.deepEqual([r.ok, r.id, r.fresh], [true, 'braised_carp', false]);
  assert.equal(s.dishes.braised_carp, 1);
});

test('只能选 2–3 种手上有的食材', () => {
  const s = pantry();
  assert.equal(L().test(s, ['veg']), null);
  assert.equal(L().test(s, ['veg', 'rice', 'spice', 'clam']), null);
  assert.equal(L().test(s, ['veg', 'veg']), null);
  s.inv.crab = 0;
  assert.equal(L().test(s, ['crab', 'rice']), null);
  assert.equal(s.inv.rice, 5);
});

test('配错时的提示：差一样、多一样、换个搭档、完全不搭', () => {
  const hint = (items) => L().test(pantry(), items).hint;
  assert.equal(hint(['clam', 'crab']), 'less');              // 海鲜烩饭还差大米
  assert.equal(hint(['clam', 'rice', 'veg']), 'more');       // 蛤蜊炒饭多了蔬菜
  assert.equal(hint(['crucian', 'spice']), 'swap');          // 小鲫鱼要配青菜
  assert.equal(hint(['veg', 'spice']), 'none');
});

test('没发现的菜只露出主料', () => {
  const s = pantry();
  const c = L().clue(s, 'harbor_pot');
  assert.equal(c.length, 3);
  assert.equal(c[0], 'carp');
  assert.deepEqual(c.slice(1), [null, null]);
  s.known.harbor_pot = 1;
  assert.deepEqual(L().clue(s, 'harbor_pot'), ['carp', 'crab', 'veg']);
});
