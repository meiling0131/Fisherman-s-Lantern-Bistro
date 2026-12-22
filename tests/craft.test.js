'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

/** 掌勺一锅，材料管够。 */
function wok(s, id, grade, n) {
  for (const it of Object.keys(G.RECIPES[id].needs)) s.inv[it] = 40;
  return G.Cooking.wok(s, id, n || 2, grade);
}

test('亲手掌勺攒手艺：糊了 1 点、不错 2 点、完美 3 点', () => {
  const s = fresh();
  assert.equal(G.Craft.points(s, 'grilled_fish'), 0);
  assert.deepEqual(wok(s, 'grilled_fish', 0).craft, { gain: 1, level: 0, up: false });
  wok(s, 'grilled_fish', 1);
  assert.equal(G.Craft.points(s, 'grilled_fish'), 3);
  assert.deepEqual(G.Craft.progress(s, 'grilled_fish'), { have: 3, need: 5 });
  const log = record('craft:up');
  assert.deepEqual(wok(s, 'grilled_fish', 2).craft, { gain: 3, level: 1, up: true });
  assert.deepEqual(log.map((e) => e.p), [{ id: 'grilled_fish', level: 1 }]);
  assert.equal(G.Craft.points(s, 'salt_shrimp'), 0, '各道菜分开算');
  assert.deepEqual(G.Craft.progress(s, 'grilled_fish'), { have: 1, need: 9 }, '到拿手还要几点');
});

test('熟手：从下一锅起，掌勺每锅白得 1 份，成色和这一锅一样', () => {
  const s = fresh();
  s.craft.grilled_fish = 4;
  assert.equal(wok(s, 'grilled_fish', 2, 3).extra, 0, '升级的这一锅还没有');
  assert.equal(s.dishes.grilled_fish, 3);
  const r = wok(s, 'grilled_fish', 2, 3);
  assert.equal(r.extra, 1);
  assert.equal(s.dishes.grilled_fish, 7);
  assert.equal(s.fine.grilled_fish, 7);
  assert.equal(s.inv.crucian, 37, '白得的不费料');
});

test('大锅菜白得的是 1 份料，也就是 3 碗', () => {
  const s = fresh();
  s.craft.big_soup = 5;
  assert.equal(wok(s, 'big_soup', 1, 2).extra, 3);
  assert.equal(s.dishes.big_soup, 9);
});

test('拿手：等着选一条路，选了不能改', () => {
  const s = fresh();
  s.craft.grilled_fish = 13;
  assert.equal(G.Craft.pending(s), '');
  assert.equal(G.Craft.choose(s, 'grilled_fish', 'big'), false, '还没到');
  wok(s, 'grilled_fish', 1);
  assert.equal(G.Craft.level(s, 'grilled_fish'), 2);
  assert.equal(G.Craft.pending(s), 'grilled_fish');
  assert.equal(G.Craft.choose(s, 'grilled_fish', 'cheap'), false, '没有这条路');
  assert.equal(G.Craft.choose(s, 'grilled_fish', 'big'), true);
  assert.equal(G.Craft.pending(s), '');
  assert.equal(G.Craft.choose(s, 'grilled_fish', 'fine'), false, '选过了');
  assert.equal(s.forte.grilled_fish, 'big');
});

test('大锅：掌勺每锅再白得 2 份；价钱不变', () => {
  const s = fresh();
  s.craft.grilled_fish = 14;
  s.forte.grilled_fish = 'big';
  assert.equal(wok(s, 'grilled_fish', 1, 2).extra, 3);
  assert.equal(G.menuPrice(s, 'grilled_fish'), 16);
});

test('精做：不管谁做的都卖贵 25%；每锅还是只白得 1 份', () => {
  const s = fresh();
  s.craft.grilled_fish = 14;
  s.forte.grilled_fish = 'fine';
  assert.equal(G.menuPrice(s, 'grilled_fish'), 20);
  assert.equal(G.menuPrice(s, 'salt_shrimp'), 22);
  assert.equal(wok(s, 'grilled_fish', 1, 2).extra, 1);
});

test('慢煮和老汤锅不攒手艺，也没有白得的', () => {
  const s = fresh();
  s.craft.grilled_fish = 20;
  s.inv.crucian = 2;
  G.Cooking.enqueue(s, 'grilled_fish', 2);
  for (let i = 0; i < 130; i++) G.Cooking.update(s, 0.1);
  assert.equal(s.dishes.grilled_fish, 2);
  assert.equal(s.craft.grilled_fish, 20);
  s.open = true; s.pot.got = true; s.trap = { hauls: 1, t: 0, fish: { crucian: 4 } };
  s.dishes = {};
  for (let i = 0; i < 90; i++) G.Pot.update(s, 0.1);
  assert.equal(s.dishes.big_soup, 6);
  assert.equal(s.craft.big_soup, undefined);
});

test('招牌：台上摆着它，客人多来 8%，最多算三道', () => {
  const s = fresh();
  G.Sim.init(s);
  const ids = ['grilled_fish', 'salt_shrimp', 'clam_soup', 'steamed_crab'];
  for (const id of ids) s.dishes[id] = 1;
  const plain = G.Restaurant.appeal(s);
  s.craft.grilled_fish = 27;
  assert.equal(G.Restaurant.appeal(s), plain);
  s.craft.grilled_fish = 28;
  assert.equal(G.Craft.level(s, 'grilled_fish'), 3);
  assert.equal(G.Craft.progress(s, 'grilled_fish'), null, '到顶了');
  assert.ok(Math.abs(G.Restaurant.appeal(s) - plain - 0.08) < 1e-9);
  for (const id of ids) s.craft[id] = 30;
  assert.ok(Math.abs(G.Restaurant.appeal(s) - plain - 0.24) < 1e-9);
  s.dishes = { salt_shrimp: 1 };
  assert.ok(Math.abs(G.Restaurant.appeal(s) - 1.08) < 1e-9, '没摆出来的不算');
});

test('旧存档没有手艺：从头攒，不出错', () => {
  const old = JSON.parse(G.serialize(fresh()));
  delete old.craft; delete old.forte;
  old.day = 6; old.stats.cooked.grilled_fish = 50;
  const s = G.deserialize(JSON.stringify(old));
  assert.equal(G.Craft.level(s, 'grilled_fish'), 0);
  assert.equal(wok(s, 'grilled_fish', 2).craft.gain, 3);
});

test('说明里的份数按菜来：大锅菜一份料出三份', () => {
  assert.match(G.Craft.desc('grilled_fish', 'big'), /多得 2 份/);
  assert.match(G.Craft.desc('big_soup', 'big'), /多得 6 份/);
  assert.match(G.Craft.desc('grilled_fish', 'fine'), /25%/);
});
