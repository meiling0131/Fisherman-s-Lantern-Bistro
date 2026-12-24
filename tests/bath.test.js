'use strict';
// 西岸的温泉馆：地块压着老树石、造价、几点开、水温草药温泉蛋、付钱、名声、汤倌、收摊的条子、半夜的客人、她自己泡。
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { G, fresh, record } = require('./helpers');

const B = () => G.Bath, T = G.TILE;
const sha = (list) => crypto.createHash('sha1').update(list.map((t) => t.x + ',' + t.y + ',' + t.variant).join(' ')).digest('hex').slice(0, 12);

/** 温泉馆 lv 级、别的样样都有的一局，第 day 天 clock 点，人在小馆门口。 */
function begin(lv, more, clock = 13.9, day = 30, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 6, stove: 5, workshop: 4, storage: 5, road: 3, house1: 3, house2: 3, house3: 3, bath: lv }, more);
  Object.assign(s, { day, coins: 100000 });
  s.tale.from = 1; s.side.free = 1; s.gate.free = 1;
  G.Sim.init(s);
  if (G.Home.inside) G.Home.leave();
  s.clock = clock;
  G.customers.length = 0;
  return s;
}
/** 请 n 位汤倌，手艺 skill 级。 */
function hire(s, n, skill = 1) {
  for (const r of s.residents.filter((q) => !q.job).slice(0, n)) { assert.ok(G.Residents.assign(s, r.id, 'bather'), '请得到'); r.lv = skill; }
}
const go = (map, x, y) => !!G.Path.find(map, map.spots.start.x, map.spots.start.y, x, y, { avoidWater: true });
const inYard = (o) => o.x >= 1 && o.x <= 6 && o.y >= 9 && o.y <= 16;
/** 让世界走 sec 秒；each 每一步问一声，返回真就停。 */
function run(sec, each, step = 1 / 20) {
  for (let t = 0; t < sec; t += step) { G.Sim.update(step); if (each && each(t)) return t; }
  return sec;
}
const stand = (x, y) => { G.Actor.place(G.player, x, y); G.player.intent = null; };

// ---------- 地方 ----------

test('西岸圈出一块地：树和石头的编号一个都没错位，没动工的时候老树石都还在', () => {
  for (const lv of [0, 1, 5]) {
    const s = begin(lv), map = G.map;
    assert.deepEqual([map.trees.length, sha(map.trees)], [62, '21665c6e6b6d'], lv + ' 级');
    assert.deepEqual([map.rocks.length, sha(map.rocks)], [34, '6bd86c4c814a'], lv + ' 级');
    const left = map.objects.filter((o) => (o.kind === 'tree' || o.kind === 'rock') && !o.border && inYard(o));
    assert.equal(left.length, lv ? 0 : 6, '四棵树、两块石头：盖起来就让开');
    assert.ok(s.nodes);
  }
});

test('动了工，压在底下的树石就砍不着；杂工也不去', () => {
  const s = begin(0), map = G.map, tree = map.trees.findIndex(inYard), rock = map.rocks.findIndex(inYard);
  assert.ok(tree >= 0 && rock >= 0);
  assert.ok(G.Building.hitNode(s, map, 'tree', tree), '没动工，照样砍');
  s.sites.push({ id: 'bath', toLevel: 1, hoursLeft: 3, hoursTotal: 3 });
  G.Map.refresh(map, s);
  assert.equal(G.Building.hitNode(s, map, 'tree', tree), null);
  assert.equal(G.Building.hitNode(s, map, 'rock', rock), null);
  assert.ok(!map.objects.some((o) => (o.act === 'tree' || o.act === 'rock') && inYard(o)));
});

test('每一级：门口接得上桥头的土路，每口池子边上都走得到；西岸的鱼笼照样收', () => {
  for (let lv = 1; lv <= 5; lv++) {
    begin(lv);
    const map = G.map;
    assert.ok(go(map, 4, 17) && go(map, 4, 16) && go(map, 4, 15), lv + ' 级：大门');
    const pools = B().pools(G.state);
    assert.ok(pools.length === [0, 1, 2, 3, 4, 4][lv], `${lv} 级有 ${pools.length} 口池子`);
    for (const p of pools) {
      assert.ok(p.seats.length >= 1 && p.edge.length >= p.seats.length, p.id);
      for (const [x, y] of p.edge) assert.ok(go(map, x, y), `${lv} 级 ${p.id} 的池边 ${x},${y} 走不到`);
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) assert.ok(!G.Map.walkable(map, x, y), '池子里不走人');
    }
    for (const [x, y] of B().WAITS) assert.ok(go(map, x, y), `${lv} 级等着的地方 ${x},${y}`);
    for (const o of map.objects.filter((q) => q.act === 'trap')) { const at = G.Map.standTile(map, o, 0, 0); assert.ok(at && go(map, at.x, at.y), `${lv} 级，鱼笼 ${o.x},${o.y}`); }
    assert.ok(map.objects.some((o) => o.act === 'build' && o.id === 'bath'), '门头点得到');
  }
});

test('故事没讲到，村里看不见牌子；讲到了，桥头立一块，走得过去', () => {
  const s = begin(0);
  const sign = () => { G.Map.refresh(G.map, s); return G.map.objects.find((o) => o.act === 'build' && o.id === 'bath'); };
  assert.equal(sign(), undefined);
  assert.equal(G.Building.canUpgrade(s, 'bath').ok, false);
  s.side.seen.spring3 = s.day * 24 + 9;
  const o = sign(), at = o && G.Map.standTile(G.map, o, 0, 0);
  assert.ok(at && go(G.map, at.x, at.y));
  Object.assign(s, { wood: 999, stone: 999 });
  assert.deepEqual(G.Building.canUpgrade(s, 'bath').reasons, []);
});

test('造价照说好的来；一级一级都说得出添了什么，工期、小馆几级都有', () => {
  const def = G.BUILDINGS.bath;
  assert.deepEqual(def.levels.slice(1).map((c) => c.coins), [26000, 60000, 130000, 240000, 400000]);
  assert.ok(G.BUILDING_IDS.includes('bath'));
  for (let lv = 1; lv <= 5; lv++) {
    assert.ok(G.buildingEffect('bath', lv), lv + ' 级'); assert.ok(G.doneText('bath', lv)); assert.ok(def.levels[lv].hours > 0 && def.levels[lv].wood > 0 && def.levels[lv].stone > 0);
    assert.ok(G.Building.needRestaurant('bath', lv) <= 6);
  }
  assert.deepEqual(def.crew, [0, 1, 1, 2, 2, 3], '几级请得到几位汤倌');
});
