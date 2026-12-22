'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** 只推进鱼笼。 */
function wait(s, seconds) { for (let i = 0; i < Math.round(seconds * 10); i++) G.Trap.update(s, 0.1); }
/** 收过一次、正空着的笼子。 */
function emptied(seed) {
  const s = fresh(seed);
  G.Trap.haul(s);
  s.inv = {};
  return s;
}

test('头一回收笼：4 条小鲫鱼、4 只溪虾，正好够一整锅大锅鱼汤', () => {
  const s = fresh();
  const log = record('trap:haul');
  assert.equal(G.Trap.count(s), 8);
  assert.deepEqual(G.Trap.haul(s), { got: { crucian: 4, shrimp: 4 }, left: 0 });
  assert.deepEqual(s.inv, { crucian: 4, shrimp: 4 });
  assert.equal(G.Trap.count(s), 0);
  assert.equal(G.Cooking.wokMax(s, 'big_soup'), G.Cooking.batch(s));
  assert.deepEqual(log.map((e) => e.p), [{ got: { crucian: 4, shrimp: 4 }, left: 0, first: true }]);
});

test('收来的是当天的鲜鱼，但不算亲手抓的', () => {
  const s = fresh();
  G.Trap.haul(s);
  assert.equal(s.daily.fresh.crucian, 4);
  assert.equal(s.stats.caughtToday, 0);
  assert.deepEqual(s.stats.caught, {});
});

test('没收过的笼子不会自己变：放着不管还是空白存档', () => {
  const s = fresh();
  wait(s, 200);
  G.Trap.overnight(s);
  assert.equal(G.Trap.count(s), 8);
  assert.equal(G.isBlank(s), true);
});

test('收过以后每 10 秒进一条，最多 10 条', () => {
  const s = emptied();
  wait(s, 9.8);
  assert.equal(G.Trap.count(s), 0);
  wait(s, 0.4);
  assert.equal(G.Trap.count(s), 1);
  wait(s, 20);
  assert.equal(G.Trap.count(s), 3);
  wait(s, 300);
  assert.equal(G.Trap.count(s), 10);
});

test('满着的时候不攒时间：收完要重新等', () => {
  const s = emptied();
  wait(s, 109);
  assert.equal(G.Trap.count(s), 10);
  G.Trap.haul(s);
  wait(s, 9.8);
  assert.equal(G.Trap.count(s), 0);
});

test('小馆升级，笼子跟着变大、进得更快', () => {
  const s = emptied();
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((lv) => { s.buildings.restaurant = lv; return G.Trap.cap(s); }), [10, 14, 18, 22, 26, 30]);
  s.buildings.restaurant = 4;                     // 5 秒一条
  wait(s, 20.2);
  assert.equal(G.Trap.count(s), 4);
  G.Trap.overnight(s);
  assert.equal(G.Trap.count(s), 22);
});

test('舀鱼：先用便宜的；没收过的笼子舀一次，从此自己进鱼', () => {
  const s = fresh();
  assert.equal(G.Trap.scoop(s, 9), false, '笼里只有 8 条');
  assert.equal(s.trap.hauls, 0);
  assert.equal(G.Trap.scoop(s, 2), true);
  assert.equal(G.Trap.count(s), 6);
  assert.equal(s.trap.hauls, 1);
  assert.deepEqual(G.Trap.FIRST, { crucian: 4, shrimp: 4 }, '开局的数目不能跟着变');
});

test('过一夜必定是满的', () => {
  const s = emptied();
  wait(s, 25);
  G.Trap.overnight(s);
  assert.equal(G.Trap.count(s), 10);
});

test('进什么鱼跟渔具走', () => {
  const kinds = (level) => {
    const s = emptied(level + 1);
    s.buildings.workshop = level;
    const seen = new Set();
    for (let i = 0; i < 30; i++) {
      G.Trap.overnight(s);
      for (const sp of Object.keys(G.Trap.fish(s))) seen.add(sp);
      G.Trap.haul(s);
      s.inv = {};
    }
    return [...seen].sort();
  };
  assert.deepEqual(kinds(0), ['crucian', 'shrimp']);
  assert.deepEqual(kinds(1), ['carp', 'crucian', 'shrimp']);
  assert.deepEqual(kinds(2), ['bass', 'carp', 'crucian', 'shrimp']);
  assert.deepEqual(kinds(4), ['bass', 'carp', 'crucian', 'shrimp']);
});

test('鱼篓装不下的留在笼里；鱼篓满着，什么都不动', () => {
  const s = fresh();
  s.inv.clam = G.fishCap(s) - 3;
  const r = G.Trap.haul(s);
  assert.equal(total(r.got), 3);
  assert.equal(r.left, 5);
  assert.equal(G.Trap.count(s), 5);
  const log = record('trap:haul');
  assert.equal(G.Trap.haul(s), null);
  assert.equal(G.Trap.count(s), 5);
  assert.equal(log.length, 0);
});

test('空笼子收不出东西', () => {
  assert.equal(G.Trap.haul(emptied()), null);
});

test('收空了再存档、读档，笼里不会凭空多出鱼', () => {
  const s = emptied();
  assert.equal(G.Trap.count(G.deserialize(G.serialize(s))), 0);
});

test('旧存档没有鱼笼：读进来是没收过的样子', () => {
  const old = JSON.parse(G.serialize(fresh()));
  delete old.trap;
  old.day = 5;
  const s = G.deserialize(JSON.stringify(old));
  assert.equal(s.day, 5);
  assert.equal(G.Trap.count(s), 8);
});

test('捞光一种鱼，笼里就不再记着它', () => {
  const s = G.newState();
  s.trap = { hauls: 1, t: 0, fish: { crucian: 2, shrimp: 3 } };
  assert.equal(G.Trap.scoop(s, 2), true);
  assert.deepEqual(s.trap.fish, { shrimp: 3 });
});
