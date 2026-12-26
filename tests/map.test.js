'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const T = 16;
const center = (t) => ({ x: t.x * T + 8, y: t.y * T + 8 });

function buildAt(levels) {
  const s = fresh();
  Object.assign(s.buildings, levels || {});
  return { s, map: G.Map.build(s) };
}
function reach(map, from, to, opts) {
  return G.Path.find(map, from.x, from.y, to.x, to.y, opts);
}
/** 对象旁是否有一格能从起点走到。 */
function reachableObj(map, obj) {
  const start = map.spots.start;
  const stand = G.Map.standTile(map, obj, start.x * T + 8, start.y * T + 8);
  return !!stand && !!reach(map, start, stand);
}

test('地图尺寸与起点', () => {
  const { map } = buildAt();
  assert.equal(map.w, G.MAP_W);
  assert.equal(map.h, G.MAP_H);
  assert.ok(G.Map.walkable(map, map.spots.start.x, map.spots.start.y));
});

test('最南边空出六行没鱼的远海：最后一排鱼也能拉到屏幕中间来', () => {
  const { map } = buildAt();
  const last = Math.max(...Object.values(map.zoneTiles).flat().map((i) => Math.floor(i / map.w)));
  assert.ok(map.h - 1 - last >= 6, `最南的鱼在第 ${last} 行，地图到第 ${map.h - 1} 行`);
  for (let x = 0; x < map.w; x++) assert.ok(G.Map.isWater(map, x, map.h - 1), `第 ${x} 列最底下不是海`);
});

test('六种水域分区都有格子', () => {
  const { map } = buildAt();
  for (const z of ['river_shallow', 'river_deep', 'sea_shallow', 'sea_deep', 'sea_far', 'beach']) {
    assert.ok(map.zoneTiles[z].length >= 8, `${z} 只有 ${map.zoneTiles[z].length} 格`);
  }
});

test('河的深水不可走、浅水可走，河面算水', () => {
  const { map } = buildAt();
  const deep = map.zoneTiles.river_deep[0];
  const shallow = map.zoneTiles.river_shallow[0];
  const dx = deep % map.w, dy = Math.floor(deep / map.w);
  const sx = shallow % map.w, sy = Math.floor(shallow / map.w);
  assert.equal(G.Map.walkable(map, dx, dy), false);
  assert.equal(G.Map.walkable(map, sx, sy), true);
  assert.equal(G.Map.isWater(map, dx, dy), true);
  assert.equal(G.Map.zoneAt(map, sx * T + 8, sy * T + 8), 'river_shallow');
});

test('木桥连通两岸，桥面不算水', () => {
  const { map } = buildAt();
  assert.ok(reach(map, map.spots.start, { x: 5, y: 18 }, { avoidWater: true }), '居民不蹚水也能到西岸');
  const bridge = { x: 10, y: 18 };
  assert.equal(G.Map.walkable(map, bridge.x, bridge.y), true);
  assert.equal(G.Map.isWater(map, bridge.x, bridge.y), false);
});

test('从小馆门口能走到河边浅水、沙滩和海边浅水', () => {
  const { map } = buildAt();
  const start = map.spots.start;
  const riverTile = map.zoneTiles.river_shallow.map((i) => ({ x: i % map.w, y: Math.floor(i / map.w) }))
    .find((t) => t.x > 11 && t.y > 12 && t.y < 20);
  assert.ok(riverTile, '小馆西边应有东岸浅水');
  assert.ok(reach(map, start, riverTile));
  assert.ok(reach(map, start, { x: 30, y: 29 }), '沙滩');
  const sea = map.zoneTiles.sea_shallow[10];
  assert.ok(reach(map, start, { x: sea % map.w, y: Math.floor(sea / map.w) }), '海边浅水');
});

test('小屋、货郎摊、招牌、灶台、出餐台都能走到跟前', () => {
  const { map } = buildAt();
  for (const act of ['home', 'shop', 'sign', 'stove', 'counter']) {
    const obj = map.objects.find((o) => o.act === act);
    assert.ok(obj, `缺少 ${act}`);
    assert.ok(reachableObj(map, obj), `${act} 走不到`);
  }
});

test('七块建筑地都在、都占格、都能走到跟前', () => {
  const { map } = buildAt();
  for (const id of ['workshop', 'storage', 'garden', 'house1', 'house2', 'house3', 'house4', 'pier']) {
    const obj = map.objects.find((o) => o.act === 'build' && o.id === id);
    assert.ok(obj, `缺少地块 ${id}`);
    assert.equal(G.Map.walkable(map, obj.x, obj.y), false, `${id} 应占格`);
    assert.ok(reachableObj(map, obj), `${id} 走不到`);
  }
});

test('村里树 36 棵、石头 18 块，绝大多数能走到', () => {
  const { map } = buildAt();
  const trees = map.objects.filter((o) => o.act === 'tree' && o.x < 48);
  const rocks = map.objects.filter((o) => o.act === 'rock' && o.x < 48);
  assert.equal(trees.length, 36);
  assert.equal(rocks.length, 18);
  assert.ok(trees.filter((o) => reachableObj(map, o)).length >= 32);
  assert.ok(rocks.filter((o) => reachableObj(map, o)).length >= 16);
});

test('树和石头不压在路、水、沙滩或建筑上', () => {
  const { map } = buildAt();
  for (const o of map.objects.filter((ob) => ob.act === 'tree' || ob.act === 'rock')) {
    assert.equal(map.terrain[o.y * map.w + o.x], G.T.GRASS, `(${o.x},${o.y})`);
  }
});

test('桌数随小馆等级增加，椅子格与上菜格可走且互不重合', () => {
  const counts = [];
  for (let lv = 1; lv <= 6; lv++) {
    const { map } = buildAt({ restaurant: lv });
    const tables = map.restaurant.tables;
    counts.push(tables.length);
    const seen = new Set();
    for (const t of tables) {
      assert.equal(G.Map.walkable(map, t.x, t.y), false, '桌子占格');
      for (const p of [t.chair, t.serve]) {
        assert.ok(G.Map.walkable(map, p.x, p.y), `${lv} 级 (${p.x},${p.y}) 不可走`);
        const key = p.x + ',' + p.y;
        assert.ok(!seen.has(key), `${lv} 级 ${key} 重复`);
        seen.add(key);
        assert.ok(reach(map, map.restaurant.door[0], p), `${lv} 级 ${key} 从门口走不到`);
      }
    }
  }
  assert.deepEqual(counts, [3, 4, 5, 6, 8, 10]);
});

test('小摊阶段没有围墙，木屋阶段起四周围起来只留门', () => {
  const a = buildAt({ restaurant: 1 }).map;
  const b = buildAt({ restaurant: 3 }).map;
  const west = { x: a.restaurant.ox - 1, y: a.restaurant.oy + 3 };
  assert.equal(a.restaurant.stage, 'A');
  assert.equal(b.restaurant.stage, 'B');
  assert.equal(buildAt({ restaurant: 5 }).map.restaurant.stage, 'C');
  assert.equal(G.Map.walkable(a, west.x, west.y), true);
  assert.equal(G.Map.walkable(b, west.x, west.y), false);
  for (const d of b.restaurant.door) assert.equal(G.Map.walkable(b, d.x, d.y), true);
  assert.ok(reach(b, b.spots.start, b.restaurant.tables[0].serve), '围起来后仍能从门进去');
});

test('码头按等级伸入海里', () => {
  const p0 = buildAt({ pier: 0 }).map;
  const p1 = buildAt({ pier: 1 }).map;
  const p2 = buildAt({ pier: 2 }).map;
  const px = p0.pier.x;
  assert.equal(G.Map.walkable(p0, px, 33), false, '没建时深海不可走');
  assert.equal(G.Map.walkable(p1, px, 35), true);
  assert.equal(G.Map.walkable(p1, px, 36), false);
  assert.equal(G.Map.walkable(p2, px, 38), true);
  assert.equal(G.Map.isWater(p2, px, 38), false, '码头板不算水');
  assert.ok(reach(p2, p2.spots.start, { x: px, y: 38 }, { avoidWater: true }));
});

test('refresh 会按新的建筑等级更新桌子与码头，并通知地图变化', () => {
  const { s, map } = buildAt();
  let changed = 0;
  G.bus.on('map:changed', () => { changed++; });
  s.buildings.restaurant = 2;
  s.buildings.pier = 1;
  G.Map.refresh(map, s);
  assert.equal(map.restaurant.tables.length, 4);
  assert.equal(G.Map.walkable(map, map.pier.x, 35), true);
  assert.equal(changed, 1);
});

test('被砍过三下的树标记为已砍', () => {
  const { s, map } = buildAt();
  const tree = map.objects.find((o) => o.act === 'tree');
  s.nodes.trees[tree.id] = 3;
  G.Map.refresh(map, s);
  const again = map.objects.find((o) => o.act === 'tree' && o.id === tree.id);
  assert.equal(again.depleted, true);
});

test('nearWater：站在门口不算，站在河边算', () => {
  const { map } = buildAt();
  const start = center(map.spots.start);
  assert.equal(G.Map.nearWater(map, start.x, start.y, 1.5), false);
  const bank = center(map.spots.fisherRiver[0]);
  assert.equal(G.Map.nearWater(map, bank.x, bank.y, 1.5), true);
});

test('nearestWalkable 找到离不可走格最近的可走格', () => {
  const { map } = buildAt();
  const deep = map.zoneTiles.river_deep[20];
  const tx = deep % map.w, ty = Math.floor(deep / map.w);
  const near = G.Map.nearestWalkable(map, tx, ty, 4);
  assert.ok(near);
  assert.ok(G.Map.walkable(map, near.x, near.y));
  assert.ok(Math.abs(near.x - tx) <= 4 && Math.abs(near.y - ty) <= 4);
  assert.deepEqual(G.Map.nearestWalkable(map, map.spots.start.x, map.spots.start.y, 4), map.spots.start);
});

test('standTile 返回对象旁的可走格', () => {
  const { map } = buildAt();
  const stove = map.objects.find((o) => o.act === 'stove');
  const stand = G.Map.standTile(map, stove, 0, 0);
  assert.ok(G.Map.walkable(map, stand.x, stand.y));
  const touching = stand.x >= stove.x - 1 && stand.x <= stove.x + stove.w && stand.y >= stove.y - 1 && stand.y <= stove.y + stove.h;
  assert.ok(touching, '应紧挨灶台');
});

test('pickObject：地上的记号让着别的东西，跟前没有别的才点着它', () => {
  const map = G.Map.build(G.newState()), T = G.TILE, stove = map.objects.find((o) => o.kind === 'stove');
  const mark = { kind: 'album', act: 'album', mark: true, x: stove.x, y: stove.y + 1, w: 1, h: 1, tall: 34 };      // 灶台跟前地上摆着一个，图标一直高到灶台上头
  map.objects.push(mark);
  assert.equal(G.Map.pickObject(map, stove.x * T + 8, stove.y * T + 8), stove);
  assert.equal(G.Map.pickObject(map, mark.x * T + 8, mark.y * T + 12), mark);
});

test('pickObject：点灶台得到灶台，点树冠也算点到树，点空地得到 null', () => {
  const { map } = buildAt();
  const stove = map.objects.find((o) => o.act === 'stove');
  assert.equal(G.Map.pickObject(map, stove.x * T + 8, stove.y * T + 8), stove);
  const tree = map.objects.find((o) => o.act === 'tree');
  assert.equal(G.Map.pickObject(map, tree.x * T + 8, tree.y * T - 6), tree);
  const start = center(map.spots.start);
  assert.equal(G.Map.pickObject(map, start.x, start.y), null);
});

test('渔夫站位在岸上且挨着河', () => {
  const { map } = buildAt();
  assert.ok(map.spots.fisherRiver.length >= 2);
  for (const t of map.spots.fisherRiver) {
    assert.ok(G.Map.walkable(map, t.x, t.y));
    assert.equal(G.Map.isWater(map, t.x, t.y), false);
    assert.ok(reach(map, map.spots.start, t, { avoidWater: true }));
  }
});

test('旅客出生点能走到小馆门口', () => {
  const { map } = buildAt({ restaurant: 3 });
  for (const sp of map.spots.spawn) {
    assert.ok(reach(map, sp, map.restaurant.door[0], { avoidWater: true }));
  }
});

test('空地是平的：它北边那一格不算点到它；盖起来以后房子的上半截才算', () => {
  const s = fresh();
  const map = G.Map.build(s);
  const plot = map.objects.find((o) => o.kind === 'plot' && o.id === 'workshop');
  const px = plot.x * 16 + 24, above = plot.y * 16 - 8;
  assert.equal(G.Map.pickObject(map, px, above), null);
  assert.equal(G.Map.pickObject(map, px, plot.y * 16 + 8).id, 'workshop');
  s.buildings.workshop = 1;
  G.Map.refresh(map, s);
  assert.equal(G.Map.pickObject(map, px, above).id, 'workshop');
});

test('深海和远海的鱼只在码头两侧 10 格以内活动，不会散到够不着的地方', () => {
  const map = G.Map.build(fresh());
  for (const z of ['sea_deep', 'sea_far']) {
    assert.ok(map.zoneTiles[z].length > 40, z + ' 还是要有足够的水面');
    for (const i of map.zoneTiles[z]) {
      const x = i % map.w;
      assert.ok(Math.abs(x - map.pier.x) <= 10, `${z} 的格子 x=${x} 离码头太远`);
    }
  }
});

test('鱼笼沉在小馆西边的浅水里：哪一级小馆都走得到，鱼不往笼子里钻，也不挡叉鱼的路', () => {
  for (const restaurant of [1, 3, 5]) {
    const { map } = buildAt({ restaurant });
    const trap = map.objects.find((o) => o.act === 'trap');
    assert.ok(trap, '缺少鱼笼');
    assert.ok(G.Map.isShallow(map, trap.x, trap.y));
    assert.ok(reachableObj(map, trap), `小馆 ${restaurant} 级走不到`);
    assert.equal(G.Map.zoneAtTile(map, trap.x, trap.y), 'none');
    assert.ok(!map.zoneTiles.river_shallow.includes(trap.y * map.w + trap.x));
  }
});

test('从灶台走到鱼笼不超过 6 步（露天小摊时）', () => {
  const { map } = buildAt();
  const trap = map.objects.find((o) => o.act === 'trap'), stove = map.restaurant.stoveStand;
  const stand = G.Map.standTile(map, trap, center(stove).x, center(stove).y);
  assert.ok(reach(map, stove, stand).length <= 6);
});

test('渡口的牌子一直在；船靠岸才占着水面，走了就让开', () => {
  const s = fresh();
  const map = G.Map.build(s);
  const boats = () => map.objects.filter((o) => o.act === 'boat').map((o) => o.kind);
  assert.deepEqual(boats(), ['dock']);
  s.day = 2; s.daily = G.newDaily(2); s.clock = 9;
  G.Boat.update(s);
  G.Map.refresh(map, s);
  assert.deepEqual(boats(), ['dock', 'boat']);
  const boat = map.objects.find((o) => o.kind === 'boat');
  for (let y = boat.y; y < boat.y + boat.h; y++) for (let x = boat.x; x < boat.x + boat.w; x++) {
    assert.ok(G.Map.isWater(map, x, y), `(${x},${y}) 应该是水面`);
    assert.equal(G.Map.walkable(map, x, y), false);
    assert.equal(G.Map.zoneAtTile(map, x, y), 'none', '鱼不往船底下钻');
  }
  for (const t of boat.stands) {
    assert.ok(G.Map.walkable(map, t.x, t.y) && !G.Map.isWater(map, t.x, t.y), `站位 (${t.x},${t.y}) 在岸上`);
    assert.ok(G.Path.find(map, map.spots.home.x, map.spots.home.y, t.x, t.y), '从家走得到');
  }
  s.clock = 17; G.Boat.update(s);
  G.Map.refresh(map, s);
  assert.deepEqual(boats(), ['dock']);
  assert.ok(G.Map.walkable(map, boat.x, boat.y), '船走了，浅水又能蹚');
});

test('船停在岸边凹进去的一小湾，鱼汛从旁边过，不钻船底', () => {
  const s = fresh();
  s.day = 2; s.daily = G.newDaily(2); s.daily.plan = 'lamp';
  G.Sim.init(s);
  s.clock = 9;
  G.Sim.update(0.05);
  const boat = G.map.objects.find((o) => o.kind === 'boat');
  G.fish.length = 0;
  G.Events.startRun('river');
  let n = 0;
  for (let i = 0; i < 1500 && G.Events.run; i++) {
    G.Sim.update(0.05);
    for (const f of G.fish) {
      const y = f.y / T;
      if (!f.run || f.out || y < boat.y || y >= boat.y + boat.h) continue;
      n++;
      assert.ok(f.x / T < boat.x, `(${(f.x / T).toFixed(2)},${y.toFixed(2)}) 钻到船底下了`);
    }
  }
  assert.ok(n > 50);
});

test('告示牌立在小馆门前，不挡客人进门的路', () => {
  const s = fresh();
  const map = G.Map.build(s);
  const board = map.objects.find((o) => o.act === 'feast');
  assert.ok(board);
  assert.ok(G.Map.standTile(map, board, 24 * 16, 22 * 16));
  const from = map.spots.spawn[0], door = map.restaurant.door[0];
  const path = G.Path.find(map, from.x, from.y, door.x, door.y, { avoidWater: true });
  assert.ok(path && path.length < 30, `进门要走 ${path && path.length} 格`);
});
