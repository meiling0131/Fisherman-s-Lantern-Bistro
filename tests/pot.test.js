'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

/** 只推进老汤锅。 */
function cook(s, seconds) { for (let i = 0; i < Math.round(seconds * 10); i++) G.Pot.update(s, 0.1); }
/** 开着门、锅已经送到、笼里有 10 条鱼。3 张桌子，备汤线是 6 碗。 */
function ready() {
  const s = fresh();
  G.customers.length = 0;
  s.open = true;
  s.pot.got = true;
  s.trap = { hauls: 1, t: 0, fish: { crucian: 6, shrimp: 4 } };
  return s;
}
const waiting = (more) => Object.assign({ state: 'wait', order: null, want: 'grilled_fish', hint: '', stage: 'todo', patience: 45, patienceMax: 45 }, more);

test('鱼汤不到备汤线：自己从笼里捞鱼煮汤，2 条鱼 3 碗，8 秒出锅', () => {
  const s = ready();
  const log = record('pot:start', 'pot:done');
  assert.equal(G.Pot.line(s), 6);
  s.dishes.grilled_fish = 9;
  cook(s, 0.1);
  assert.equal(s.pot.n, 6, '别的菜再多也不算汤');
  assert.equal(G.Trap.count(s), 6);
  cook(s, 7.7);
  assert.equal(s.dishes.big_soup, undefined, '还差一点');
  cook(s, 0.3);
  assert.equal(s.dishes.big_soup, 6);
  assert.equal(s.pot.n, 0);
  assert.equal(s.stats.cookedTotal, 6);
  assert.equal(s.stats.cooked.big_soup, 6);
  assert.deepEqual(log.map((e) => [e.evt, e.p.n]), [['pot:start', 6], ['pot:done', 6]]);
});

test('够了就停，少了再开工；一锅最多 9 碗', () => {
  const s = ready();
  s.dishes.big_soup = 6;
  cook(s, 20);
  assert.equal(G.Trap.count(s), 10, '够 6 碗，一条鱼也不动');
  s.dishes.big_soup = 5;
  cook(s, 0.1);
  assert.equal(s.pot.n, 3, '差 1 碗，煮最小的一锅');
  s.pot.n = 0; s.dishes = {}; s.buildings.restaurant = 6;
  cook(s, 0.1);
  assert.equal(s.pot.n, 9, '10 张桌子要 20 碗，一锅还是只有 9 碗');
});

test('灶上正煮着的鱼汤也算数', () => {
  const s = ready();
  s.inv = { crucian: 2, shrimp: 2 };
  G.Cooking.enqueue(s, 'big_soup', 2);
  cook(s, 1);
  assert.equal(s.pot.n, 0);
  assert.equal(G.Pot.supply(s), 6);
});

test('只用笼里的鱼，不动鱼篓里的；鱼不够就能煮几份煮几份', () => {
  const s = ready();
  s.inv.crucian = 5;
  s.trap.fish = { carp: 1, shrimp: 1 };
  cook(s, 0.1);
  assert.equal(s.pot.n, 3);
  assert.equal(G.Trap.count(s), 0);
  assert.equal(s.inv.crucian, 5);
  s.pot.n = 0;
  s.trap.fish = { crucian: 1 };
  cook(s, 1);
  assert.equal(s.pot.n, 0, '一条鱼煮不成一锅');
  assert.equal(G.Trap.count(s), 1);
});

test('先用便宜的鱼', () => {
  const s = ready();
  s.trap.fish = { bass: 2, carp: 2, shrimp: 2, crucian: 1 };
  cook(s, 0.1);
  assert.deepEqual(s.trap.fish, { bass: 2, carp: 1 });
});

test('备汤线每桌 0–3 碗，由玩家定；0 是歇火', () => {
  const s = ready();
  assert.equal(G.Pot.setLine(s, 0), true);
  cook(s, 20);
  assert.equal(s.pot.n, 0);
  assert.equal(G.Pot.setLine(s, 3), true);
  assert.equal(G.Pot.line(s), 9);
  cook(s, 0.1);
  assert.equal(s.pot.n, 9);
  assert.equal(G.Pot.setLine(s, 4), false);
  assert.equal(G.Pot.setLine(s, 1.5), false);
  assert.equal(s.pot.line, 3);
});

test('开门前一个钟头先煮上，头一位客人进门就有热汤', () => {
  const s = ready();
  s.open = false; s.day = 3; s.clock = 9.5;
  cook(s, 1);
  assert.equal(s.pot.n, 0, '还早');
  s.clock = 10.1;
  cook(s, 1);
  assert.equal(s.pot.n, 6);
});

test('没开门不下锅；煮到一半打烊，这一锅照样煮完', () => {
  const s = ready();
  s.open = false;
  cook(s, 20);
  assert.equal(s.pot.n, 0);
  s.open = true;
  cook(s, 1);
  s.open = false;
  cook(s, 8);
  assert.equal(s.dishes.big_soup, 6);
  assert.equal(s.pot.n, 0);
});

test('收过一次笼以后，头一回有人等急了，老周就把锅扛来', () => {
  const s = fresh();
  const log = record('pot:new');
  s.open = true;
  G.customers.length = 0;
  G.customers.push(waiting({ patience: 20 }));
  cook(s, 1);
  assert.equal(s.pot.got, false, '还没收过笼，先让玩家自己试试');
  G.Trap.haul(s);
  s.trap.fish = { crucian: 4 };
  G.customers[0] = waiting({ patience: 20, order: 'grilled_fish' });
  cook(s, 1);
  assert.equal(s.pot.got, false, '这位的菜已经有了');
  G.customers[0] = waiting({ patience: 30 });
  cook(s, 1);
  assert.equal(s.pot.got, false, '还不急');
  G.customers[0] = waiting({ patience: 20 });
  cook(s, 0.1);
  assert.equal(s.pot.got, true);
  assert.equal(log.length, 1);
  assert.equal(s.pot.n, 6, '一到就开煮');
  G.customers.length = 0;
});

test('第 2 天一开门锅就到；没收过的笼子也能用', () => {
  const s = fresh();
  G.customers.length = 0;
  s.day = 2;
  cook(s, 1);
  assert.equal(s.pot.got, false, '还没开门');
  s.open = true;
  cook(s, 0.1);
  assert.equal(s.pot.got, true);
  assert.equal(s.pot.n, 6);
  assert.equal(G.Trap.count(s), 4, '原来的 8 条用掉 4 条');
  assert.equal(s.trap.hauls, 1, '笼子从此自己进鱼');
});

test('锅里煮着汤，就有汤可点，客人照来', () => {
  const s = ready();
  assert.equal(G.Restaurant.appeal(s), 0);
  cook(s, 0.1);
  assert.equal(G.Restaurant.appeal(s), 1);
});

test('第 1 天还没动过的一局：锅不来，仍是空白存档', () => {
  const s = fresh();
  G.customers.length = 0;
  s.open = true;
  cook(s, 60);
  assert.equal(G.isBlank(s), true);
});

test('旧存档没有这口锅：补上默认值，每桌备 2 碗', () => {
  const old = JSON.parse(G.serialize(fresh()));
  delete old.pot;
  old.day = 4;
  assert.deepEqual(G.deserialize(JSON.stringify(old)).pot, { got: false, line: 2, n: 0, t: 0 });
});
