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

// ---------- 农人来赶，走路见 residents.js 的 shoo ----------

/** 请几位农人，站在 at 那几格上（地里浇过了、没熟，手上没活）。返回他们的小人。 */
function hire(s, ...at) {
  s.buildings.house1 = s.buildings.house2 = 3;
  G.Residents.sync(s);
  s.residents.slice(0, at.length).forEach((r) => { r.job = 'farmer'; });
  G.Sim.update(1 / 30);
  return at.map(([x, y], i) => { const n = G.npcs.find((q) => q.res === s.residents[i]); stand(n, x, y); return n; });
}
const stand = (n, x, y) => { G.Actor.place(n.actor, x, y); n.dest = null; };
/** 等头一只落下来；给了 at，那一刻把几位农人挪回去：没活的时候他们会往田头走。 */
const landed = (npcs = [], ...at) => { const ok = until(() => B.list.some((b) => b.st === 'sit')); npcs.forEach((n, i) => stand(n, ...at[i])); return ok; };

test('有农人上着工：落下来一两秒，他跑过去，到了跟前一轮全飞；两只一份米，账上写着赶了几只', () => {
  const s = world(), [n] = hire(s, [44, 12]), log = record('birds:off', 'birds:shoo', 'birds:clear', 'birds:leave'), rice = s.inv.rice || 0, was = s.farm.bed.map((b) => !!b);
  assert.ok(landed([n], [44, 12]));
  assert.ok(B.minded(s), '有人管，用不着她');
  const k = B.list.length;
  assert.equal(until(() => !!B.by, 0.9), false, '刚落下，他还没瞧见');
  assert.ok(until(() => B.by === n, 1.2));
  assert.match(G.Residents.status(s, n.res), /赶麻雀/);
  assert.ok(until(() => log.length > 0, 8), '跑到了');
  assert.equal(log[0].evt, 'birds:shoo');
  const e = log[0].p;
  assert.deepEqual([e.n, e.got, e.item, e.resident], [k, Math.floor(k / 2), 'rice', n.res]);
  assert.ok(B.list.length === k && B.list.every((b) => b.st === 'off'), '一轮全飞');
  assert.ok(G.dist(e.x, e.y, n.actor.x, n.actor.y) < 1);
  assert.deepEqual([(s.inv.rice || 0) - rice, G.Residents.work(s, n.res).shoo, G.Residents.work(s, n.res).got.rice], [e.got, k, e.got]);
  assert.equal(B.by, null);
  assert.ok(until(() => !B.list.length, 5));
  assert.equal(log.length, 1, '不算她的，也没有落下的');
  assert.ok(was.every((b, i) => !b || s.farm.bed[i].id === 'greens'), '菜一棵没少');
});

test('两位农人只去离得近的一位；赶完了接着干活', () => {
  const s = world(), [near, far] = hire(s, [28, 10], [44, 12]), log = record('birds:shoo'), went = new Set();
  landed([near, far], [28, 12], [44, 12]);
  s.farm.bed[0].wet = 0;                                    // 有一格等着浇
  assert.ok(until(() => { if (B.by) went.add(B.by); return log.length; }, 10));
  assert.deepEqual([...went], [near]);
  assert.equal(log[0].p.resident, near.res);
  s.farm.bed[1].wet = 0;
  assert.ok(until(() => s.farm.bed[0].wet > 0 && s.farm.bed[1].wet > 0, 20), '浇上了');
});

test('她先动了手，农人让给她；她撂下不管，过几秒他才去。她赶走的算她的', () => {
  const s = world(), [n] = hire(s, [44, 12]), log = record('birds:off', 'birds:shoo', 'birds:clear');
  until(sat);
  B.list.forEach((b, i) => { b.left = i < 2 ? 1 : 2; });
  const k = B.list.length, rice = s.inv.rice || 0;
  for (const b of B.list.slice(0, 2)) { at(b); G.Sim.update(1 / 30); }
  const hers = log.filter((q) => q.evt === 'birds:off').length;
  assert.ok(hers >= 2);
  G.Actor.place(G.player, 33, 13);
  assert.equal(B.minded(s), false, '她正忙着，大按钮还提');
  assert.equal(until(() => !!B.by, 2.5), false);
  stand(n, 44, 12);
  assert.ok(until(() => B.by === n, 3), '她歇手了');
  assert.ok(until(() => log.some((q) => q.evt === 'birds:shoo'), 8));
  const e = log.find((q) => q.evt === 'birds:shoo').p, c = log.find((q) => q.evt === 'birds:clear').p;
  assert.deepEqual([e.n, c.n], [k - hers, hers]);
  assert.equal((s.inv.rice || 0) - rice, hers * 2 + e.got);
});

test('她按了去赶，农人不来抢；没到上工的时候、一位也没请，照旧归她', () => {
  const s = world(), [n] = hire(s, [44, 12]), log = record('birds:shoo', 'birds:clear');
  until(sat);
  B.chase();
  assert.ok(until(() => { assert.equal(B.by, null); return log.length; }, 40));
  assert.equal(log[0].evt, 'birds:clear');
  assert.equal(G.Residents.work(s, n.res).shoo, undefined);
  const t = world();
  until(sat);
  assert.deepEqual([B.hand(t), B.minded(t)], [null, false]);
  const u = world(), [m] = hire(u, [30, 10]);
  until(sat);
  u.clock = 6.5;
  assert.equal(B.hand(u), null, '还没上工');
  u.clock = 9; m.res.job = null;
  assert.equal(B.hand(u), null, '不干这份工了');
});

test('没等他赶到就开了门：都飞了，他回去接着干活，不得米', () => {
  const s = world(), [n] = hire(s, [44, 12]), log = record('birds:shoo', 'birds:leave'), rice = s.inv.rice || 0;
  landed([n], [44, 14]);
  assert.ok(until(() => B.by === n, 3));
  s.clock = 11;
  assert.ok(until(() => !B.list.length, 4));
  assert.deepEqual(log.map((q) => q.evt), ['birds:leave']);
  assert.deepEqual([B.by, s.inv.rice || 0], [null, rice]);
  assert.doesNotMatch(G.Residents.status(s, n.res), /麻雀/);
});

test('跑到半道让他歇着了：另一位接着去；一位也没有了，大按钮又提她', () => {
  const s = world(), [a, b] = hire(s, [40, 12], [44, 14]);
  landed([a, b], [40, 12], [44, 14]);
  assert.ok(until(() => B.by === a, 3));
  G.Residents.assign(s, a.res.id, null);
  G.Sim.update(1 / 30); G.Sim.update(1 / 30);
  assert.equal(B.by, b);
  G.Residents.assign(s, b.res.id, null);
  G.Sim.update(1 / 30);
  assert.deepEqual([B.by, B.minded(s)], [null, false]);
});
