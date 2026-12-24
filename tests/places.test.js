'use strict';
// 添一处地方：照 G.Town.add 登记一回，地图、存档、口味、驿站、路上的话就都认得它。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, sampleTown } = require('./helpers');

const T = 16, OLD = G.Town.IDS.slice();
G.Town.add('test', sampleTown());

function begin() {
  const s = fresh();
  Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 3, road: 3 });
  s.day = 9; s.tale.from = 1; s.side.free = 1; s.coins = 5000;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}

test('登记过的排在老地方后头；跑道小游戏一并认得，记着是哪处的', () => {
  assert.deepEqual(G.Town.IDS, OLD.concat('test'));
  assert.equal(G.GAMES.hop.town, 'test');
  assert.ok(G.Play.IDS.includes('hop'));
  assert.equal(G.GAMES.camel.town, 'sand');
  assert.equal(G.GAMES.sled.town, 'snow');
  assert.deepEqual(G.Play.IDS.slice(0, 3), ['toss', 'scoop', 'crab']);
});

test('新开的局和老存档里都有它的位子：去过几回、改良过的菜、分店', () => {
  const s = fresh();
  assert.equal(s.towns.test.been, 0);
  assert.deepEqual(s.flavor.test, {});
  assert.equal(s.branch.test, 0);
  assert.ok(G.isBlank(s));
  const old = JSON.parse(G.serialize(s));
  for (const k of ['towns', 'flavor', 'branch']) delete old[k].test;
  old.towns.sand.been = 3;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual(back.towns.test, s.towns.test);
  assert.deepEqual([back.flavor.test, back.branch.test, back.towns.sand.been], [{}, 0, 3]);
});

test('地图多大由它自己说；树、石头、灯、站位都照它写的来', () => {
  const s = fresh(), map = G.TownMap.build('test', s);
  assert.deepEqual([map.w, map.h, map.town], [44, 28, 'test']);
  assert.deepEqual(map.spots.start, { x: 3, y: 11 });
  assert.equal(map.objects.filter((o) => o.kind === 'palm').length, 1);
  assert.equal(map.objects.filter((o) => o.kind === 'boulder').length, 2);
  assert.equal(map.lights.length, 2, '自己写的一盏，灯柱一盏');
  assert.deepEqual([map.zoneTiles.pool.length, map.zoneTiles.pool_deep.length], [14, 4]);
  assert.deepEqual(map.strung.map((l) => l.foot), [8 * T - 0.5, 8 * T - 0.5]);
});

test('走不上去的坡挡路，可不是远景；水渠蹚得过去、没有鱼；搭了板的踩着不湿脚', () => {
  const map = G.TownMap.build('test', fresh()), at = (x) => 24 * map.w + x, M = G.Map;
  assert.deepEqual([M.walkable(map, 34, 24), map.far[at(34)]], [false, 0]);
  for (const x of [35, 36, 38]) assert.deepEqual([M.walkable(map, x, 24), M.isShallow(map, x, 24), map.zone[at(x)]], [true, true, 0]);
  assert.deepEqual([M.walkable(map, 37, 24), M.isShallow(map, 37, 24), map.deck[at(37)]], [true, false, 1]);
});

test('灯也能等那一片开了才点', () => {
  G.Town.add('dim', sampleTown({ name: '暗处', games: {}, out: { areas: { lit: '亮处' } }, map: { lights: [[5, 5, 30, 0], [9, 9, 30, 0, 'lit']] } }));
  const s = fresh();
  assert.equal(G.TownMap.build('dim', s).lights.length, 2);
  s.towns.dim.open.lit = 1;
  assert.equal(G.TownMap.build('dim', s).lights.length, 3);
  G.Town.IDS.pop(); delete G.TOWNS.dim;
});

test('水分浅的、深的，各有各的鱼；别处的鱼、村里的鱼都不来', () => {
  const s = begin(), saved = G.FISH.crucian.zones;
  assert.deepEqual(G.ZONE_NAMES.slice(-2), ['pool', 'pool_deep']);
  G.Town.go('snow');
  assert.ok(G.fish.length && G.fish.every((f) => f.sp === 'char'), [...new Set(G.fish.map((f) => f.sp))].join());
  assert.equal(G.FISH.crucian.zones, saved);
});

test('驿站有车去，路上走它自己写的那么久；回来也是', () => {
  const s = begin(), log = record('town:arrive');
  s.buildings.road = 1;
  assert.match(G.Town.why(s, 'test'), /纸上/);
  s.buildings.road = 2;
  assert.equal(G.Town.go('test'), true);
  assert.equal(log[0].p.id, 'test');
  assert.ok(Math.abs(s.clock - 13) < 0.02, `单程一个钟头，现在 ${s.clock}`);
  assert.equal(G.Town.name(G.Town.at), '试一镇');
  assert.ok(G.fish.every((f) => f.sp === 'loach') && G.fish.length > 2);
  assert.match(G.Sim.guide().label, /口味 0\/5/);
  G.Town.back();
  assert.ok(Math.abs(s.clock - 14) < 0.02);
  assert.equal(s.towns.test.been, 1);
});

test('路上看见的、住客留的条子，用它自己写的话', () => {
  const s = begin();
  s.towns.test.been = 1;
  assert.equal(G.Story.scene('ride', s, { id: 'test' })[0].text, '去。');
  assert.equal(G.Story.scene('ride', s, { id: 'test', back: true })[0].text, '回。');
});

test('衣裳要先去过哪儿，说的是那处的名字', () => {
  const s = begin();
  assert.equal(G.Bazaar.whyNot(s, 'desert'), '先去一趟月牙镇');
  assert.equal(G.Bazaar.whyNot(s, 'fur'), '先去一趟云顶镇');
  s.towns.sand.been = 1;
  assert.equal(G.Bazaar.whyNot(s, 'desert'), '');
});
