'use strict';
// 村口外头：大路、门楼、东山路、伐木风车、采石吊架。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, HOUR = G.SEC_PER_HOUR;
const plot = (map, id) => map.objects.find((o) => o.act === 'build' && o.id === id);

function begin(levels, seed) {
  const s = fresh(seed);
  s.gate.free = 1;                                   // 第几天放开什么，见 gates.test.js
  Object.assign(s.buildings, { restaurant: 3, storage: 3 }, levels || {});
  G.Sim.init(s);
  s.clock = 12;
  G.customers.length = 0;
  return s;
}
/** 从开局的地方走得到这样东西跟前。 */
function reachable(map, o) {
  const from = map.spots.start, at = G.Map.standTile(map, o, from.x * T + 8, from.y * T + 8);
  return !!at && !!G.Path.find(map, from.x, from.y, at.x, at.y);
}
const go = (map, x, y) => !!G.Path.find(map, map.spots.start.x, map.spots.start.y, x, y);

// ---------- 地图 ----------

test('地图往东多出 28 列，原来的树和石头一棵没挪', () => {
  const s = fresh(), map = G.Map.build(s);
  assert.equal(map.w, 76);
  const old = map.trees.slice(0, 36).map((t) => [t.x, t.y]), rocks = map.rocks.slice(0, 18).map((t) => [t.x, t.y]);
  assert.deepEqual(old.slice(0, 5), [[23, 6], [22, 2], [28, 4], [42, 4], [42, 6]]);
  assert.deepEqual(old.slice(-3), [[47, 15], [44, 26], [47, 24]]);
  assert.deepEqual(rocks.slice(0, 3), [[25, 5], [15, 8], [44, 2]]);
  assert.deepEqual(rocks.slice(-2), [[34, 25], [28, 26]]);
  assert.ok(map.trees.slice(36).length >= 20 && map.trees.slice(36).every((t) => t.x >= 48), '新的树都在村口外头');
  assert.ok(map.rocks.slice(18).length >= 12 && map.rocks.slice(18).every((t) => t.x >= 48));
});

test('大路从村口一直通到地图东头，海边的沙滩也走得过去', () => {
  const map = G.Map.build(fresh());
  assert.ok(go(map, 75, 22) && go(map, 75, 23), '大路');
  assert.ok(go(map, 70, 29), '东边的沙滩');
});

test('门楼跨在大路上：两边是墙，中间走人；客人从门楼底下出来，没被挡住', () => {
  const map = G.Map.build(fresh());
  const gate = map.objects.find((o) => o.kind === 'gate');
  assert.ok(gate);
  for (const x of [48, 49, 50]) {
    assert.equal(G.Map.walkable(map, x, 21), false);
    assert.equal(G.Map.walkable(map, x, 24), false);
    assert.ok(G.Map.walkable(map, x, 22) && G.Map.walkable(map, x, 23));
  }
  for (const p of map.spots.spawn) {
    assert.ok(p.x >= 48 && p.x <= 50 && p.y >= 22 && p.y <= 23, '在门楼底下');
    assert.ok(G.Path.find(map, p.x, p.y, map.restaurant.door[0].x, map.restaurant.door[0].y, { avoidWater: true }));
  }
});

test('东山路没修：山上罩着雾，进不去；落石挡在路口，走过去能修', () => {
  const s = begin(), map = G.map;
  assert.ok(map.fog, '有雾');
  for (const [x, y] of [[53, 5], [60, 15], [70, 10], [55, 16]]) assert.equal(G.Map.walkable(map, x, y), false, `(${x},${y}) 在雾里`);
  const slide = plot(map, 'road');
  assert.ok(slide && reachable(map, slide));
  assert.ok(!map.objects.some((o) => (o.act === 'tree' || o.act === 'rock') && !reachable(map, o) && o.x > 47), '雾里的树不该点得到');
  assert.ok(!plot(map, 'lumber') && !plot(map, 'quarry'), '还没有伐木采石的空地');
  const log = record('ui:open');
  const p = G.player, at = G.Map.standTile(map, slide, p.x, p.y);
  G.Actor.place(p, at.x, at.y);
  G.Sim.tap((slide.x + 1) * T, (slide.y + 0.5) * T);
  for (let i = 0; i < 90 && !log.length; i++) G.Sim.update(1 / 30);
  assert.deepEqual([log[0] && log[0].p.panel, log[0] && log[0].p.id], ['build', 'road']);
  assert.ok(s);
});

test('点到雾里：说一声要先修路，带到落石跟前', () => {
  begin();
  const log = record('toast'), opened = record('ui:open'), p = G.player;
  G.Actor.place(p, 53, 21);
  G.Sim.tap(64 * T, 6 * T);
  assert.match(log[0].p.text, /修通/);
  for (let i = 0; i < 90 && !opened.length; i++) G.Sim.update(1 / 30);
  assert.equal(opened[0] && opened[0].p.id, 'road');
});

test('修通东山路：雾散了，落石清了，山上的树石和两块空地都走得到', () => {
  const s = begin({ road: 1 }), map = G.map;
  assert.equal(map.fog, null);
  assert.ok(!plot(map, 'road'), '落石没了');
  for (const id of ['lumber', 'quarry']) {
    const o = plot(map, id);
    assert.ok(o && reachable(map, o), id);
  }
  const far = map.objects.filter((o) => (o.act === 'tree' || o.act === 'rock') && o.x > 51 && o.y < 17);
  assert.ok(far.length >= 24, `山上只有 ${far.length} 处树石`);
  assert.ok(far.filter((o) => reachable(map, o)).length >= far.length - 2);
  assert.ok(s);
});

test('施工完那一下雾就散，不用等第二天', () => {
  const s = begin();
  s.coins = 9999; s.wood = s.stone = 200;
  assert.ok(G.Building.start(s, 'road'));
  assert.ok(G.map.fog);
  assert.ok(G.Building.rush(s, 'road'));
  assert.equal(G.map.fog, null);
});

test('东山路 2、3 级要小馆 4、5 级', () => {
  const s = begin({ road: 1 });
  const need = () => G.Building.canUpgrade(s, 'road').reasons.filter((r) => r.code === 'restaurant').map((r) => r.text);
  assert.deepEqual(need(), ['要先把小馆升到 4 级']);
  s.buildings.restaurant = 4;
  assert.deepEqual(need(), []);
  s.buildings.road = 2;
  assert.deepEqual(need(), ['要先把小馆升到 5 级']);
});

// ---------- 伐木风车、采石吊架 ----------

test('伐木风车、采石吊架要先修东山路', () => {
  const s = begin();
  for (const id of ['lumber', 'quarry']) {
    assert.deepEqual(G.Building.canUpgrade(s, id).reasons.filter((r) => r.code === 'need').map((r) => r.text), ['要先有东山路']);
  }
  s.buildings.road = 1;
  for (const id of ['lumber', 'quarry']) assert.ok(!G.Building.canUpgrade(s, id).reasons.some((r) => r.code === 'need'));
});

test('一台一小时出 6 根木头、一台 5 块石头，都不看鱼篓满没满；点一下搬空', () => {
  const s = begin({ road: 1, lumber: 1, quarry: 1 });
  s.inv = { carp: G.fishCap(s) };
  for (let i = 0; i < HOUR * 30; i++) G.Auto.update(1 / 30, s);
  assert.equal(G.Auto.count(s, 'lumber'), 6);
  assert.equal(G.Auto.count(s, 'quarry'), 5);
  const w = s.wood, st = s.stone;
  assert.deepEqual(G.Auto.collect(s, 'lumber'), { got: { wood: 6 }, left: 0 });
  assert.deepEqual(G.Auto.collect(s, 'quarry'), { got: { stone: 5 }, left: 0 });
  assert.deepEqual([s.wood - w, s.stone - st], [6, 5]);
});

test('箱子装十来个小时的量，满了就停', () => {
  const s = begin({ road: 1, lumber: 2 });
  for (let i = 0; i < 40; i++) G.Auto.update(HOUR / 2, s);
  const d = G.BUILDINGS.lumber;
  assert.equal(G.Auto.count(s, 'lumber'), d.cap[2]);
  assert.ok(d.cap[2] >= d.rate[2] * 10 && d.cap[2] < d.rate[2] * 13);
});

test('一级比一级快，造价也是一级比一级贵；伐木的多花石头，采石的多花木头', () => {
  const l = G.BUILDINGS.lumber, q = G.BUILDINGS.quarry;
  for (const d of [l, q]) for (let i = 2; i <= d.max; i++) assert.ok(d.rate[i] > d.rate[i - 1] && d.levels[i].coins > d.levels[i - 1].coins);
  for (let i = 1; i <= l.max; i++) { assert.ok(l.levels[i].stone > l.levels[i].wood); assert.ok(q.levels[i].wood > q.levels[i].stone); }
});

test('3 级运输线要先修东山路；接上以后木头石头自己进库', () => {
  const s = begin({ road: 0, line: 2, lumber: 1, quarry: 1 });
  assert.ok(G.Building.canUpgrade(s, 'line').reasons.some((r) => r.code === 'need' && r.text === '要先有东山路'));
  s.buildings.road = 1;
  assert.ok(!G.Building.canUpgrade(s, 'line').reasons.some((r) => r.code === 'need'));
  s.auto.box.lumber = { wood: 30 }; s.auto.box.quarry = { stone: 30 };
  const w = s.wood, st = s.stone;
  for (let i = 0; i < 30 * 20; i++) G.Auto.update(1 / 30, s);
  assert.deepEqual([s.wood, s.stone], [w, st], '2 级还得自己搬');
  s.buildings.line = 3;
  const log = record('auto:arrive');
  for (let i = 0; i < 30 * 40; i++) G.Auto.update(1 / 30, s);
  assert.ok(s.wood - w >= 30 && s.stone - st >= 30, `木 ${s.wood - w} 石 ${s.stone - st}`);
  assert.deepEqual([...new Set(log.map((e) => e.p.from))].sort(), ['lumber', 'quarry']);
});

test('木头石头不算进鱼篓：路上的木头不占鱼的位置', () => {
  const s = begin({ road: 1, line: 3, lumber: 3, wheel: 3 });
  s.auto.box.lumber = { wood: 100 }; s.auto.box.wheel = { carp: 5 };
  s.inv = {};
  G.Auto.update(1 / 30, s);
  assert.ok(G.Auto.cargo.some((c) => c.from === 'wheel') && G.Auto.cargo.some((c) => c.from === 'lumber'));
});

test('过一夜：没接运输线箱子满着等人，接了就全进库', () => {
  const s = begin({ road: 1, lumber: 1 });
  G.Auto.overnight(s, 6);
  assert.equal(G.Auto.count(s, 'lumber'), 36);
  s.auto.box.lumber = {};
  s.buildings.line = 3;
  const w = s.wood;
  G.Auto.overnight(s, 6);
  assert.equal(s.wood - w, 36);
  assert.equal(G.Auto.count(s, 'lumber'), 0);
});

test('动作键：伐木风车旁是「收木头」，采石吊架旁是「收石头」；空着就是「建造」', () => {
  const s = begin({ road: 1, lumber: 1, quarry: 1 });
  const p = G.player;
  for (const [id, box, say] of [['lumber', { wood: 4 }, '收木头'], ['quarry', { stone: 4 }, '收石头']]) {
    const o = plot(G.map, id), at = G.Map.standTile(G.map, o, p.x, p.y);
    G.Actor.place(p, at.x, at.y);
    s.auto.box[id] = box;
    assert.equal(G.Sim.near().label, say);
    s.auto.box[id] = {};
    assert.notEqual(G.Sim.near().label, say);
  }
});

test('写明白一小时出多少：木头论根，石头论块', () => {
  assert.equal(G.buildingEffect('lumber', 1), '每小时 6 根木头，箱子装 60 根，保养一天 20 金币');
  assert.equal(G.buildingEffect('quarry', 1), '每小时 5 块石头，箱子装 50 块，保养一天 20 金币');
  assert.match(G.buildingEffect('road', 1), /东山/);
});

test('旧存档读进来：路没修，两台机器的箱子空着', () => {
  const s = fresh(), old = JSON.parse(JSON.stringify(s));
  for (const id of ['road', 'lumber', 'quarry']) delete old.buildings[id];
  old.auto.box = { wheel: { carp: 2 }, net: {} };
  const t = G.deserialize(JSON.stringify(old));
  assert.deepEqual([t.buildings.road, t.buildings.lumber, t.buildings.quarry], [0, 0, 0]);
  assert.deepEqual(t.auto.box, { wheel: { carp: 2 }, net: {}, lumber: {}, quarry: {} });
});
