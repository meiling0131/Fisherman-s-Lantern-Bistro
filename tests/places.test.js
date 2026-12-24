'use strict';
// 添一处地方：照 G.Town.add 登记一回，地图、存档、口味、驿站、路上的话就都认得它。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, OLD = G.Town.IDS.slice();
const SAY = { dish: 'cumin_loach', ask: '来。', done: '成了。' };
/** 一处小地方：比两个老镇宽，样样都只有最少的那些。 */
const rows = ['^'.repeat(44), ...Array(26).fill('^' + '.'.repeat(42) + '^'), '^'.repeat(44)];
rows[10] = '^' + '.'.repeat(20) + '~~~~~~' + '.'.repeat(16) + '^';
rows[11] = '^p' + '.'.repeat(19) + '~wwww~' + '.'.repeat(14) + 'rr^';
rows[12] = rows[10];
const DEF = {
  name: '试一镇', land: '纸上', road: 2, hours: 1, desc: '写在测试里的一处地方',
  fish: 'loach', dish: 'cumin_loach', give: 1, goods: { cumin: 9 }, taste: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 },
  master: { id: 'ma', name: '阿测', ask: '来。', done: '成了。', known: '会了。' }, second: SAY,
  folk: [['a', 'salt'], ['b', 'sweet'], ['c', 'sour'], ['d', 'hot'], ['e', 'aroma']].map(([id, axis]) => ({ id, axis, name: '街坊' + id, say: '一点点。', more: ['嗯。', '好。'] })),
  hello: ['你好。'], fest: { moon: '月亮圆了。' }, notes: ['纸上来的，睡得好。'], way: { go: ['去。'], back: ['回。'] },
  games: { hop: { name: '跳格子', kind: 'run', lanes: 3, how: '跳。', rivals: ['甲', '乙', '丙'] } },
  map: {
    rows, tree: 'palm', start: { x: 3, y: 11 }, wander: [[6, 8], [14, 8]], posts: [[10, 6]], lights: [[5, 5, 30, 0]], strung: { foot: 8, at: [[20, 50], [90, 50]] }, fest: { x: 6, y: 14, w: 3, h: 1 }, visits: [],
    things: [
      { kind: 'cart', act: 'cart', x: 1, y: 13, w: 2, h: 1, tall: 12, stands: G.TownMap.at([3, 13]) },
      { kind: 'bazaar', act: 'market', x: 18, y: 4, w: 5, h: 2, tall: 24, stands: G.TownMap.at([20, 6]) },
      { kind: 'oven', act: 'master', x: 11, y: 4, w: 4, h: 2, tall: 24, stands: G.TownMap.at([12, 6]) },
      { kind: 'branch', act: 'branch', x: 25, y: 4, w: 4, h: 3, tall: 34, stands: G.TownMap.at([26, 7]) },
      ...['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ kind: 'folk', act: 'folk', id, x: 8 + i * 6, y: 16 })),
    ],
  },
};
G.Town.add('test', DEF);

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
  assert.ok(map.zoneTiles.oasis.length >= 10);
  assert.deepEqual(map.strung.map((l) => l.foot), [8 * T - 0.5, 8 * T - 0.5]);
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
