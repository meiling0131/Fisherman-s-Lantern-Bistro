'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const C = () => G.Cards;
function morning(seed, day) {
  const s = fresh(seed);
  s.day = day || 2;
  s.daily = G.newDaily(s.day);
  return s;
}

test('13 种签，每种都有名字、说明和图标名', () => {
  const ids = Object.keys(G.CARDS);
  assert.equal(ids.length, 13);
  for (const id of ids) {
    const c = G.CARDS[id];
    assert.ok(c.name && c.desc && c.icon, id);
    assert.ok(c.desc.length <= 18, `${id} 的说明要短：${c.desc}`);
  }
});

test('第 1 天不抽签', () => {
  const s = fresh();
  assert.deepEqual(C().offer(s), []);
  assert.equal(C().choose(s, 'run'), false);
});

test('第 2 天起每天三张，互不相同，存档后不变', () => {
  const s = morning();
  const a = C().offer(s).slice();
  assert.equal(new Set(a).size, 3);
  assert.deepEqual(C().offer(s), a);
  assert.deepEqual(C().offer(G.deserialize(G.serialize(s))), a);
});

test('只能选摆出来的，一天一次', () => {
  const s = morning();
  const [a, b] = C().offer(s);
  const other = Object.keys(G.CARDS).find((id) => !s.daily.cards.includes(id));
  assert.equal(C().choose(s, other), false);
  const log = record('card:chosen');
  assert.equal(C().choose(s, a), true);
  assert.equal(G.card(s), a);
  assert.equal(log[0].p.id, a);
  assert.equal(C().choose(s, b), false);
  assert.deepEqual(C().offer(s), []);
});

test('用不上的签不会出现：没有雇员不出帮厨日，灶台不到 3 级不出宴席日', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const cards = C().offer(morning(seed));
    assert.ok(!cards.includes('crew') && !cards.includes('fine'), cards.join());
  }
  let crew = false, fine = false;
  for (let seed = 1; seed <= 60; seed++) {
    const s = morning(seed);
    s.buildings.stove = 3;
    s.residents.push({ id: 1, name: '阿木', look: 1, house: 'house1', job: 'waiter' });
    const cards = C().offer(s);
    crew = crew || cards.includes('crew');
    fine = fine || cards.includes('fine');
  }
  assert.ok(crew && fine);
});

test('昨天选过的签，今天不再摆', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = morning(seed);
    s.lastCard = 'run';
    assert.ok(!C().offer(s).includes('run'));
  }
});

test('家常日、宴席日的菜价', () => {
  const s = morning();
  s.daily.plan = 'simple';
  assert.equal(G.menuPrice(s, 'grilled_fish'), 20);
  assert.equal(G.menuPrice(s, 'steamed_bass'), 70);
  s.daily.plan = 'fine';
  assert.equal(G.menuPrice(s, 'grilled_fish'), 16);
  assert.equal(G.menuPrice(s, 'steamed_bass'), 84);
});
