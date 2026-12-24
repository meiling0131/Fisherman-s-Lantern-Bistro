'use strict';
// 麻雀：歇着的白天落到地里，跑到跟前就飞；惊两回才走，掉下嘴里叼的米。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const B = G.Birds, F = G.Farm, T = 16;
/** 头两垄都种着青菜的地，人站在小屋门口。day 5 是冬天，9 起是春天，单数天不下雨。 */
function world({ day = 9, clock = 7, weather = '晴天', crops = 20 } = {}) {
  const s = fresh(5);
  s.day = day; s.clock = clock; s.tale.from = 1; s.tale.read = 9; s.gate.free = s.side.free = 1;
  s.daily = G.newDaily(day);
  s.daily.event.st = 'done';
  s.daily.farm.swap = 9;                       // 换东西的今天不来，免得挡着
  Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1 });
  F.start(s);
  s.farm.land = s.farm.land.map(() => 0);
  s.farm.total = F.OPEN[1];
  let left = crops;
  s.farm.bed = s.farm.bed.map((b, i) => (F.bed(i) < 2 && left-- > 0 ? { id: 'greens', age: 1, wet: 14, dry: 0, n: 0 } : null));
  s.farm.pick = '';
  G.Side.due = () => '';
  G.Sim.init(s);
  s.daily.weather = weather;
  G.Home.reset();
  G.Actor.place(G.player, 33, 13);
  return s;
}
const due = G.Side.due;
test.afterEach(() => { G.Side.due = due; });
const until = (ok, max = 90) => { for (let t = 0; t < max; t += 1 / 30) { if (ok()) return true; G.Sim.update(1 / 30); } return ok(); };
const sat = () => B.list.length > 0 && B.list.every((b) => b.st === 'sit');
const at = (b) => { G.Actor.stop(G.player); G.player.x = b.x; G.player.y = b.y + 4; };

test('晴天早上来一群，落在种着菜的格子上，一格一只', () => {
  const s = world(), log = record('birds:come');
  assert.ok(until(sat), '落下来了');
  assert.equal(log.length, 1);
  assert.equal(log[0].p.n, B.list.length);
  assert.ok(B.list.length >= 6 && B.list.length <= 10);
  assert.equal(new Set(B.list.map((b) => b.i)).size, B.list.length);
  for (const b of B.list) assert.ok(F.stage(s, b.i) >= 0, '落在菜上');
});

test('地里没几棵菜、下雨天、开着门，都不来；冬天下雪照来', () => {
  world({ crops: 3 });
  assert.equal(until(() => B.list.length > 0, 100), false, '没什么好啄的');
  world({ day: 10, weather: '小雨' });
  assert.equal(until(() => B.list.length > 0, 100), false, '下雨');
  world({ clock: 11.2 });
  assert.equal(until(() => B.list.length > 0, 60), false, '开着门');
  const s = world({ day: 6, weather: '小雨' });
  s.farm.bed = s.farm.bed.map((b) => b && Object.assign(b, { id: 'cress' }));
  assert.ok(until(() => B.list.length > 0, 100), '雪天找吃的');
});

test('头一惊换个地方接着啄，离得远远的；再惊一回就飞走，掉下一份米', () => {
  const s = world(), log = record('birds:hop', 'birds:off');
  until(sat);
  B.list.splice(1);
  const b = B.list[0], from = { x: b.x, y: b.y }, rice = s.inv.rice || 0;
  at(b);
  G.Sim.update(1 / 30);
  assert.deepEqual([b.st, log.length, log[0].evt], ['fly', 1, 'birds:hop']);
  G.Actor.place(G.player, 33, 13);
  assert.ok(until(() => b.st === 'sit', 3));
  assert.ok(G.dist(b.x, b.y, from.x, from.y) >= 2 * T, '飞出去老远');
  assert.ok(F.stage(s, b.i) >= 0);
  at(b);
  G.Sim.update(1 / 30);
  assert.equal(log.at(-1).evt, 'birds:off');
  assert.ok((s.inv.rice || 0) > rice);
  assert.ok(until(() => !B.list.length, 5), '飞没影了');
});

test('一只不剩，再多给一把米；菜一棵没少', () => {
  const s = world(), log = record('birds:off', 'birds:clear'), was = JSON.stringify(s.farm.bed.map((b) => b && b.id)), rice = s.inv.rice || 0;
  until(sat);
  const n = B.list.length;
  for (let k = 0; k < 60 && B.list.some((b) => b.st !== 'off'); k++) { const b = B.list.find((q) => q.st === 'sit'); if (b) at(b); G.Sim.update(1 / 30); G.Actor.place(G.player, 33, 13); until(() => B.list.some((q) => q.st === 'sit') || !B.list.some((q) => q.st === 'fly'), 3); }
  const end = log.filter((q) => q.evt === 'birds:clear');
  assert.equal(end.length, 1);
  assert.equal(log.filter((q) => q.evt === 'birds:off').length, n);
  assert.equal((s.inv.rice || 0) - rice, n + end[0].p.n);
  assert.ok(end[0].p.n > 0);
  assert.equal(JSON.stringify(s.farm.bed.map((b) => b && b.id)), was);
});

test('不去管它们，啄一阵自己就走：菜不少，米也没有；上午只来一群', () => {
  const s = world(), log = record('birds:come', 'birds:leave', 'birds:clear'), rice = s.inv.rice || 0;
  until(sat);
  assert.ok(until(() => !B.list.length, 45));
  assert.deepEqual(log.map((q) => q.evt), ['birds:come', 'birds:leave']);
  assert.equal(s.inv.rice || 0, rice);
  assert.equal(s.farm.bed.filter((b) => b && b.id).length, 20);
  assert.equal(until(() => B.list.length > 0, 60), false);
});

test('去赶：一只一只追过去，直到一只不剩；推一下摇杆就停', () => {
  world();
  const log = record('birds:clear');
  until(sat);
  B.chase();
  assert.ok(B.chasing());
  assert.ok(until(() => log.length, 40), '都赶跑了');
  assert.equal(B.chasing(), false);
  world();
  until(sat);
  B.chase();
  until(() => false, 1);
  G.Sim.steer(1, 0);
  G.Sim.update(1 / 30);
  assert.equal(B.chasing(), false);
});

test('一到开门就都飞走；换了一天、重新开局，什么都不带过来', () => {
  const s = world();
  until(sat);
  s.clock = 11;
  assert.ok(until(() => !B.list.length, 4));
  world();
  until(sat);
  G.Sim.init(G.state);
  assert.deepEqual([B.list.length, B.chasing()], [0, false]);
});

test('人在客栈二楼点「去赶」：先下楼，再一只一只赶走', () => {
  const s = world();
  until(sat);
  s.buildings.inn = 1;
  G.Inn.init(G.map, s);
  G.Inn.up(G.player);
  B.chase();
  assert.ok(until(() => !B.list.length, 60), '还剩 ' + B.list.length);
  assert.notEqual(G.player.floor, 2);
});
