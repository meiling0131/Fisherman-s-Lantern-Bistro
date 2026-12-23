'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

/** 第 day 天 clock 点的一局；船到了就把单子排好。 */
function at(day, clock, levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, levels || {});
  s.day = day;
  s.daily = G.newDaily(day);
  s.clock = clock;
  G.Boat.update(s);
  return s;
}
const list = (s) => s.daily.boat.list;
/** 把第 i 箱要的鱼备齐。 */
function stock(s, i) { Object.assign(s.inv, list(s)[i].needs); }

test('第 1 天没有船；第 2 天起 8 点来、17 点走', () => {
  assert.equal(G.Boat.here(at(1, 12)), false);
  const s = at(2, 7.9);
  const log = record('boat:come', 'boat:leave');
  assert.equal(G.Boat.here(s), false);
  assert.equal(list(s).length, 0);
  s.clock = 8; G.Boat.update(s); G.Boat.update(s);
  assert.equal(G.Boat.here(s), true);
  assert.equal(list(s).length, 3);
  s.clock = 16.99; G.Boat.update(s);
  assert.equal(G.Boat.here(s), true);
  s.clock = 17; G.Boat.update(s); G.Boat.update(s);
  assert.equal(G.Boat.here(s), false);
  assert.deepEqual(log.map((e) => [e.evt, !!e.p.full]), [['boat:come', false], ['boat:leave', false]]);
});

test('两箱要鱼：不是同一种，都是手上抓得住的；一箱给木头，一箱给石头', () => {
  const kinds = [];
  for (let seed = 1; seed <= 30; seed++) for (const tool of [0, 1, 2, 4]) {
    const s = at(2 + seed % 5, 9, { workshop: tool }, seed);
    const [a, b] = list(s);
    assert.notEqual(a.sp, b.sp);
    for (const o of [a, b]) {
      assert.ok(o.n >= 2 && o.n <= 8, `要 ${o.n} 条`);
      assert.deepEqual(o.needs, { [o.sp]: o.n });
      const f = G.FISH[o.sp];
      assert.ok(tool ? f.tier <= G.TOOLS[tool].tier : f.hand > 0, `渔具 ${tool} 抓不到 ${o.sp}`);
      kinds.push(o.sp);
    }
    assert.ok(a.wood > 0 && !a.stone);
    assert.ok(b.stone > 0 && !b.wood);
  }
  assert.ok(new Set(kinds).size >= 6, '花样要多');
});

test('交一箱：扣鱼，给鱼价和木头；鱼价比自己做成最便宜的菜划算', () => {
  const s = at(2, 9);
  const o = list(s)[0], coins = s.coins;
  const log = record('boat:deliver');
  assert.equal(G.Boat.ready(s, 0), false);
  assert.equal(G.Boat.deliver(s, 0), null, '货不够');
  stock(s, 0);
  s.inv[o.sp] += 1;
  assert.equal(G.Boat.ready(s, 0), true);
  assert.ok(G.Boat.deliver(s, 0));
  assert.equal(s.inv[o.sp], 1);
  assert.equal(s.wood, o.wood);
  assert.equal(s.coins, coins + o.coins);
  assert.equal(o.coins, Math.round(o.n * G.Boat.worth(o.sp) * 1.2));
  assert.equal(s.stats.earnedToday, o.coins, '算进今天的收入');
  assert.equal(list(s)[0].done, true);
  assert.equal(G.Boat.deliver(s, 0), null, '交过了');
  assert.deepEqual(log.map((e) => [e.p.i, e.p.coins, e.p.wood]), [[0, o.coins, o.wood]]);
});

test('一条鱼值多少：按单独做成最便宜的菜算，大锅汤和隐藏菜不算', () => {
  assert.equal(G.Boat.worth('crucian'), 16);
  assert.equal(G.Boat.worth('shrimp'), 11);
  assert.equal(G.Boat.worth('carp'), 28);
  assert.equal(G.Boat.worth('bass'), 70);
});

test('彩头箱，偶数天：任意四样鱼各 1 条，先拿存得多的', () => {
  const s = at(2, 9);
  const o = list(s)[2];
  assert.equal(o.kind, 'mix');
  s.inv = { crucian: 5, shrimp: 1, clam: 3, veg: 9 };
  assert.equal(G.Boat.ready(s, 2), false, '只有三样，配菜不算');
  s.inv.crab = 2; s.inv.carp = 4;
  assert.equal(G.Boat.ready(s, 2), true);
  const got = G.Boat.deliver(s, 2);
  assert.ok(got.coins > 0);
  assert.deepEqual(s.inv, { crucian: 4, shrimp: 1, clam: 2, veg: 9, crab: 1, carp: 3 });
});

test('彩头箱，奇数天：今天抓到过够大的鱼就行，鱼不收走', () => {
  for (const [tool, small, big] of [[0, 17, 21], [1, 45, 57], [2, 54, 67]]) {
    const s = at(3, 9, { workshop: tool });
    const o = list(s)[2];
    assert.equal(o.kind, 'big');
    s.inv = { carp: 2 };
    s.daily.big = { sp: 'carp', cm: small };
    assert.equal(G.Boat.ready(s, 2), false, `渔具 ${tool}：${small} 厘米不够，要 ${o.cm}`);
    s.daily.big.cm = big;
    assert.equal(G.Boat.ready(s, 2), true, `渔具 ${tool}：${big} 厘米够了，要 ${o.cm}`);
    assert.ok(G.Boat.deliver(s, 2));
    assert.deepEqual(s.inv, { carp: 2 });
  }
});

test('三箱齐了是满载：另给一笔，船提前开走；每满载 3 次送一次锦囊', () => {
  const s = at(2, 9);
  const log = record('boat:full', 'boat:leave');
  for (let day = 2; day <= 4; day++) {
    s.day = day; s.daily = G.newDaily(day); s.clock = 9;
    G.Boat.update(s);
    s.inv = { crucian: 9, shrimp: 9, clam: 9, crab: 9 };
    s.daily.big = { sp: 'carp', cm: 99 };
    const before = s.coins, sum = list(s).reduce((n, o) => n + o.coins, 0);
    for (let i = 0; i < 3; i++) assert.ok(G.Boat.deliver(s, i), `第 ${day} 天第 ${i} 箱`);
    assert.ok(s.coins - before > sum, '满载有赏');
    assert.equal(G.Boat.here(s), false);
    assert.equal(s.boat.loads, day - 1);
    assert.equal(s.bonusDraws, day === 4 ? 1 : 0);
  }
  assert.deepEqual(log.map((e) => e.evt), ['boat:full', 'boat:leave', 'boat:full', 'boat:leave', 'boat:full', 'boat:leave']);
  assert.deepEqual(log.filter((e) => e.evt === 'boat:full').map((e) => e.p.draw), [false, false, true]);
  assert.equal(log[1].p.full, true);
  s.clock = 17; G.Boat.update(s);
  assert.equal(log.length, 6, '走都走了，17 点不再走一次');
});

test('锦囊都齐了，装满船送的那一次换成一支签', () => {
  const s = at(4, 9), log = record('boat:full');
  for (const id of Object.keys(G.PERKS)) s.perks[id] = 1;
  s.draws = Object.keys(s.perks).length; s.stats.served = 9999; s.boat.loads = 2;
  s.inv = { crucian: 9, shrimp: 9, clam: 9, crab: 9 };
  s.daily.big = { sp: 'carp', cm: 99 };
  const lots = s.lots, extra = s.bonusDraws;
  for (let i = 0; i < 3; i++) assert.ok(G.Boat.deliver(s, i), `第 ${i} 箱`);
  assert.deepEqual([s.lots - lots, s.bonusDraws - extra], [1, 0]);
  assert.deepEqual(log.map((e) => [e.p.draw, e.p.lot]), [[true, true]]);
});

test('不想要的单子每天能换一次：换成第三种鱼；彩头箱、交过的不能换', () => {
  const s = at(2, 9);
  const [a, b] = list(s).map((o) => o.sp);
  assert.equal(G.Boat.swap(s, 2), false);
  assert.equal(G.Boat.swap(s, 0), true);
  assert.ok(![a, b].includes(list(s)[0].sp));
  assert.ok(list(s)[0].wood > 0, '还是木头箱');
  assert.equal(G.Boat.swap(s, 1), false, '今天换过了');
  const t = at(2, 9);
  stock(t, 1); G.Boat.deliver(t, 1);
  assert.equal(G.Boat.swap(t, 1), false);
});

test('留货：没交的两箱要多少鱼；船走了就不留', () => {
  const s = at(2, 9);
  const [a, b] = list(s);
  assert.deepEqual(G.Boat.reserve(s), { [a.sp]: a.n, [b.sp]: b.n });
  stock(s, 0); G.Boat.deliver(s, 0);
  assert.deepEqual(G.Boat.reserve(s), { [b.sp]: b.n });
  s.clock = 17;
  assert.deepEqual(G.Boat.reserve(s), {});
});

test('单子一天里不会变：存档读回来还是那三箱', () => {
  const s = at(2, 9);
  stock(s, 0); G.Boat.deliver(s, 0);
  const again = G.deserialize(G.serialize(s));
  G.Boat.update(again);
  assert.deepEqual(list(again), list(s));
  assert.equal(list(again)[0].done, true);
});

test('旧存档当天就能赶上船', () => {
  const old = JSON.parse(G.serialize(fresh()));
  delete old.boat; delete old.daily.boat;
  old.day = 2; old.clock = 12;
  const s = G.deserialize(JSON.stringify(old));
  G.Boat.update(s);
  assert.equal(G.Boat.here(s), true);
  assert.equal(list(s).length, 3);
  assert.equal(s.boat.loads, 0);
});
