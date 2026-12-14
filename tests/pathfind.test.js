'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, asciiMap } = require('./helpers');

const onWater = (map, path) => path.some((p) => map.terrain[p.y * map.w + p.x] === G.T.SHALLOW);

test('直线走最短路，路径不含起点、以终点结束', () => {
  const map = asciiMap(['.....']);
  const path = G.Path.find(map, 0, 0, 4, 0);
  assert.equal(path.length, 4);
  assert.deepEqual(path[0], { x: 1, y: 0 });
  assert.deepEqual(path[3], { x: 4, y: 0 });
});

test('起点就是终点时返回空路径', () => {
  const map = asciiMap(['...']);
  assert.deepEqual(G.Path.find(map, 1, 0, 1, 0), []);
});

test('绕过障碍，路径上每一格都可走且相邻', () => {
  const map = asciiMap([
    '.....',
    '.###.',
    '.....',
  ]);
  const path = G.Path.find(map, 0, 1, 4, 1);
  assert.ok(path, '应能绕过去');
  let prev = { x: 0, y: 1 };
  for (const p of path) {
    assert.ok(G.Map.walkable(map, p.x, p.y), `(${p.x},${p.y}) 不可走`);
    assert.ok(Math.abs(p.x - prev.x) <= 1 && Math.abs(p.y - prev.y) <= 1, '相邻两步必须挨着');
    prev = p;
  }
  assert.deepEqual(prev, { x: 4, y: 1 });
});

test('斜走不穿墙角', () => {
  const map = asciiMap([
    '.#',
    '..',
  ]);
  const path = G.Path.find(map, 0, 0, 1, 1);
  assert.deepEqual(path, [{ x: 0, y: 1 }, { x: 1, y: 1 }]);
});

test('两个墙角对顶时过不去', () => {
  const map = asciiMap([
    '.#',
    '#.',
  ]);
  assert.equal(G.Path.find(map, 0, 0, 1, 1), null);
});

test('终点被围住或本身不可走时返回 null', () => {
  const map = asciiMap([
    '..#.#',
    '..###',
    '.....',
  ]);
  assert.equal(G.Path.find(map, 0, 0, 3, 0), null, '被围住');
  assert.equal(G.Path.find(map, 0, 0, 2, 0), null, '终点是障碍');
  assert.equal(G.Path.find(map, 0, 0, 9, 9), null, '终点在地图外');
});

test('深水不可走，桥板可走', () => {
  const map = asciiMap([
    '.W.',
    '.=.',
    '.W.',
  ]);
  const path = G.Path.find(map, 0, 0, 2, 0);
  assert.ok(path);
  assert.ok(path.some((p) => p.x === 1 && p.y === 1), '应从桥上过');
});

test('有陆路时不蹚水', () => {
  const map = asciiMap([
    '.~~~.',
    '.....',
  ]);
  const path = G.Path.find(map, 0, 0, 4, 0);
  assert.equal(onWater(map, path), false);
});

test('只有水路时可以蹚浅水', () => {
  const map = asciiMap(['.~~.']);
  const path = G.Path.find(map, 0, 0, 3, 0);
  assert.equal(path.length, 3);
});

test('avoidWater 时宁可绕远也不下水', () => {
  const map = asciiMap([
    '.~.',
    '.~.',
    '.~.',
    '.~.',
    '...',
  ]);
  const wade = G.Path.find(map, 0, 0, 2, 0);
  const dry = G.Path.find(map, 0, 0, 2, 0, { avoidWater: true });
  assert.equal(onWater(map, wade), true, '默认直接蹚过去');
  assert.equal(onWater(map, dry), false, '居民绕着走');
});
