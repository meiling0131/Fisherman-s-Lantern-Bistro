'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const P = () => G.Perks;

test('19 张锦囊，每张都有名字、说明和图标名', () => {
  const ids = Object.keys(G.PERKS);
  assert.equal(ids.length, 19);
  for (const id of ids) {
    const p = G.PERKS[id];
    assert.ok(p.name && p.desc && p.icon, id);
    assert.ok(p.desc.length <= 16, `${id} 的说明要短：${p.desc}`);
  }
});

test('没接待过客人时抽不了；首单之后能抽一次', () => {
  const s = fresh();
  assert.equal(P().pending(s), 0);
  assert.deepEqual(P().offer(s), []);
  assert.equal(P().choose(s, 'menu'), false);
  s.stats.served = 1;
  assert.equal(P().pending(s), 1);
});

test('第一次只摆马上看得出效果的几张', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = fresh(seed);
    s.stats.served = 1;
    for (const id of P().offer(s)) assert.ok(P().FIRST.includes(id), id);
  }
});

test('三张互不相同；刷新或再看一眼都不变', () => {
  const s = fresh();
  s.stats.served = 1;
  const a = P().offer(s).slice();
  assert.equal(new Set(a).size, 3);
  assert.deepEqual(P().offer(s), a);
  assert.deepEqual(P().offer(G.deserialize(G.serialize(s))), a);
});

test('只能从摆出来的三张里选；选完生效，次数用掉', () => {
  const s = fresh();
  s.stats.served = 1;
  const [a] = P().offer(s);
  const other = Object.keys(G.PERKS).find((id) => !s.draft.includes(id));
  assert.equal(P().choose(s, other), false);
  const log = record('perk:chosen');
  assert.equal(P().choose(s, a), true);
  assert.equal(G.has(s, a), true);
  assert.equal(log[0].p.id, a);
  assert.equal(P().pending(s), 0);
  assert.deepEqual(P().offer(s), []);
  assert.equal(P().choose(s, a), false);
});

test('接待越多，抽得越多；已经有的不会再出现', () => {
  const s = fresh();
  s.stats.served = 45;                       // 1、8、18、30、45
  assert.equal(P().pending(s), 5);
  for (let i = 0; i < 5; i++) {
    const cards = P().offer(s);
    for (const id of cards) assert.equal(G.has(s, id), false);
    assert.equal(P().choose(s, cards[0]), true);
  }
  assert.equal(P().pending(s), 0);
  assert.equal(Object.keys(s.perks).length, 5);
});

test('熟客多送的次数也算；全抽齐了就没得抽', () => {
  const s = fresh();
  s.bonusDraws = 1;
  assert.equal(P().pending(s), 1);
  for (const id of Object.keys(G.PERKS)) s.perks[id] = 1;
  s.stats.served = 999;
  assert.equal(P().pending(s), 0);
  delete s.perks.tea;
  assert.deepEqual(P().offer(s), ['tea'], '只剩一张就只摆一张');
});

test('菜价、鱼篓两张锦囊的数值', () => {
  const s = fresh();
  s.perks.menu = 1;
  assert.equal(G.menuPrice(s, 'grilled_fish'), 17);
  assert.equal(G.menuPrice(s, 'tuna_bowl'), 184);
  s.perks.basket = 1;
  assert.equal(G.fishCap(s), 40);
});
