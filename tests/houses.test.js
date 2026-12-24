'use strict';
// 民居：六间，一间最多住四位，全村二十四口。新的两间在村东头，顺着小路走得到。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const B = G.Building, NEW = ['house5', 'house6'];
const codes = (r) => r.reasons.map((q) => q.code);
function rich(levels) {
  const s = fresh();
  Object.assign(s.buildings, levels);
  Object.assign(s, { coins: 1e7, wood: 99999, stone: 99999 });
  s.gate.free = 1;
  return s;
}
/** 一步不离土路，从这儿走得到那儿。 */
function paved(map, from, to) {
  const at = (x, y) => y * map.w + x, seen = new Set([at(from.x, from.y)]), todo = [...seen];
  for (let i; (i = todo.pop()) != null;) for (const j of [i - 1, i + 1, i - map.w, i + map.w]) if (!seen.has(j) && map.terrain[j] === G.T.DIRT && !map.blocked[j]) { seen.add(j); todo.push(j); }
  return seen.has(at(to.x, to.y));
}
const full = (levels) => rich(Object.assign({ restaurant: 6, house1: 4, house2: 4, house3: 4, house4: 4, house5: 4, house6: 4 }, levels));

test('六间民居，小馆几级就能有几间；一间最多住四位，一共二十四位，名字个个不同', () => {
  assert.deepEqual(G.HOUSE_IDS, ['house1', 'house2', 'house3', 'house4', 'house5', 'house6']);
  assert.deepEqual(G.HOUSE_IDS.map(G.buildingName), ['民居一', '民居二', '民居三', '民居四', '民居五', '民居六']);
  const s = rich({ restaurant: 5, house1: 1, house2: 1, house3: 1, house4: 1 });
  assert.equal(B.canUpgrade(s, 'house5').ok, true);
  s.buildings.house5 = 1;
  assert.deepEqual(codes(B.canUpgrade(s, 'house6')), ['houses']);
  s.buildings.restaurant = 6;
  assert.equal(B.canUpgrade(s, 'house6').ok, true);
  const t = full();
  assert.equal(G.Residents.capacity(t), 24);
  G.Residents.sync(t);
  assert.equal(new Set(t.residents.map((r) => r.name)).size, 24);
  assert.ok(!t.residents.some((r) => /^邻居/.test(r.name)), '名字够用');
  assert.deepEqual(codes(B.canUpgrade(t, 'house1')), ['max']);
});

test('岗位样样请满，住得下还有余', () => {
  const s = full({ yard: 3, inn: 1 }), posts = G.JOB_ORDER.reduce((n, job) => n + G.Residents.max(s, job), 0);
  assert.ok(posts <= G.Residents.capacity(s), `岗位 ${posts}，住得下 ${G.Residents.capacity(s)}`);
});

test('新的两块地：要能盖了才立牌子；盖起来不压路、不压树石，顺着路走得到门口', () => {
  const s = full(), map = G.Map.build(s), { start, wander } = map.spots;
  for (const id of NEW) {
    const p = map.plots[id], [door] = p.stands;
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      assert.equal(map.terrain[y * map.w + x], G.T.GRASS, `${id} (${x},${y})`);
      assert.deepEqual(map.objects.filter((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h).map((o) => o.kind + ':' + o.id), ['plot:' + id]);
      for (const list of Object.values(map.wild).concat([wander])) assert.ok(!list.some((q) => q.x === x && q.y === y));
    }
    assert.ok(G.Path.find(map, start.x, start.y, door.x, door.y, { avoidWater: true }), id);
    assert.ok(paved(map, start, door), `${id} 门口的小路接着大路`);
  }
  for (const t of map.trees.concat(map.rocks)) assert.equal(map.terrain[t.y * map.w + t.x], G.T.GRASS, '路绕着树走');
  const up = (levels) => { const q = rich(levels); return G.Map.build(q).objects.filter((o) => o.kind === 'plot' && NEW.includes(o.id)).map((o) => o.id); };
  assert.deepEqual([up({ restaurant: 4 }), up({ restaurant: 5 }), up({ restaurant: 6 })], [[], ['house5'], NEW]);
});

test('见识「全村二十四口」：住进八位以后冒出来，指得到下一间该盖的，住满了才算', () => {
  const s = rich({ restaurant: 6, house1: 3, house2: 3, house3: 1 }), row = () => G.Quests.errands(s).find((e) => e.def.id === 'village');
  s.quest.index = G.QUESTS.findIndex((q) => q.id === 'star3');
  s.stats.served = 9999;
  assert.equal(row(), undefined);
  s.buildings.house3 = 2;
  G.Residents.sync(s);
  assert.deepEqual([row().cur, row().goal], [8, 24]);
  G.Quests.pin(s, 'village');
  assert.equal(G.Quests.site(s), 'house4', '先盖没盖的');
  Object.assign(s.buildings, { house1: 4, house2: 4, house3: 4, house4: 4, house5: 4, house6: 3 });
  G.Residents.sync(s);
  assert.deepEqual([G.Quests.site(s), row().done], ['house6', false]);
  s.buildings.house6 = 4;
  G.Residents.sync(s);
  assert.equal(row().done, true);
});

test('老存档里没有新的两间：读进来是空地，原来的人照旧住着', () => {
  const s = fresh();
  Object.assign(s.buildings, { restaurant: 6, house1: 3, house2: 2 });
  G.Residents.sync(s);
  const raw = JSON.parse(G.serialize(s)), had = s.residents.map((r) => r.name + r.house);
  delete raw.buildings.house5; delete raw.buildings.house6;
  const t = G.deserialize(JSON.stringify(raw));
  assert.deepEqual([t.buildings.house5, t.buildings.house6], [0, 0]);
  assert.deepEqual(t.residents.map((r) => r.name + r.house), had);
});
