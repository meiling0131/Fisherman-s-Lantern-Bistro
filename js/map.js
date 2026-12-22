// 世界地图：地形、水域分区、地块、物体摆放、可走格。不依赖 DOM。
// 坐标单位是格（x 向右，y 向下）；带 px 的参数是逻辑像素。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = (G.T = { GRASS: 0, DIRT: 1, SAND: 2, SHALLOW: 3, DEEP: 4, FLOOR: 5 });
  const Z = (G.Z = { NONE: 0, RIVER_SHALLOW: 1, RIVER_DEEP: 2, SEA_SHALLOW: 3, SEA_DEEP: 4, SEA_FAR: 5, BEACH: 6 });
  G.ZONE_NAMES = ['none', 'river_shallow', 'river_deep', 'sea_shallow', 'sea_deep', 'sea_far', 'beach'];

  // ---- 固定布局 ----
  const REST = { ox: 18, oy: 12, w: 12, h: 8 };                 // 小馆室内
  const DOOR = [{ x: 23, y: 20 }, { x: 24, y: 20 }];
  // 桌位（相对室内左上角），按解锁顺序排列；椅子在桌子北边，上菜格在桌子东边
  const TABLE_SLOTS = [[1, 4], [4, 4], [7, 4], [10, 4], [1, 7], [4, 7], [7, 7], [10, 7], [7, 1], [10, 1]];
  const PLOTS = {
    workshop: { x: 14, y: 14, w: 3, h: 3, stands: [{ x: 15, y: 17 }] },
    storage: { x: 32, y: 15, w: 3, h: 3, stands: [{ x: 33, y: 18 }] },
    house1: { x: 37, y: 10, w: 3, h: 3, stands: [{ x: 38, y: 13 }] },
    house2: { x: 42, y: 10, w: 3, h: 3, stands: [{ x: 43, y: 13 }] },
    house3: { x: 37, y: 15, w: 3, h: 3, stands: [{ x: 38, y: 18 }] },
    house4: { x: 42, y: 15, w: 3, h: 3, stands: [{ x: 43, y: 18 }] },
    garden: { x: 36, y: 24, w: 5, h: 3 },
    pier: { x: 26, y: 29, w: 1, h: 1 },                         // 码头旁的告示牌
  };
  const PIER_X = 24;                                            // 码头板占 x=24、25
  const PIER_TOP = 29;
  const COTTAGE = { x: 32, y: 10, w: 3, h: 3, stands: [{ x: 33, y: 13 }] };
  const STALL = { x: 36, y: 20, w: 2, h: 1, stands: [{ x: 36, y: 21 }, { x: 37, y: 21 }] };
  const SIGN = { x: 21, y: 21 };
  const LANTERNS = [{ x: 18, y: 23 }, { x: 30, y: 24 }, { x: 42, y: 21 }, { x: 23, y: 27 }];
  const TRAP = { x: 13, y: 13, stands: [{ x: 14, y: 13 }] };    // 鱼笼：鱼汛最东游不到这一格，不挡着叉鱼
  const BOAT = { x: 14, y: 22, w: 1, h: 3, stands: [{ x: 15, y: 22 }, { x: 15, y: 23 }] };   // 东岸凹进去的一小湾，货船停这儿，不占鱼的地方
  const DOCK = { x: 15, y: 24, stands: [{ x: 16, y: 24 }, { x: 15, y: 23 }] };               // 渡口的牌子
  const BOARD = { x: 26, y: 21 };                               // 告示牌，和招牌一左一右
  const BRIDGE_ROWS = [18, 19];
  const SEA_TOP = 31;
  const SAND_TOP = 27;
  const COVE = [10, 40];                                        // 有鱼的海域 x 范围（浅海，沿着沙滩蹚水够得着）
  const COVE_DEEP = [15, 34];                                   // 深海、远海的鱼只在码头两侧活动，免得散到够不着的地方

  // 土路（只画在草地上）：[x0, y0, x1, y1]
  const DIRT = [
    [19, 21, 29, 23], [29, 22, 47, 23], [35, 21, 38, 21],
    [13, 18, 16, 19], [15, 19, 16, 22], [15, 21, 19, 22], [3, 18, 7, 19], [15, 17, 15, 17],
    [40, 13, 41, 21], [33, 13, 43, 13], [33, 18, 43, 18], [31, 13, 31, 21], [31, 13, 33, 13],
    [24, 24, 25, 26],
  ];
  // 树和石头的散布区域：[x0, y0, x1, y1, 数量]
  const TREE_AREAS = [[15, 1, 46, 8, 20], [0, 1, 6, 16, 7], [0, 21, 6, 26, 4], [45, 9, 47, 20, 3], [42, 24, 47, 26, 2]];
  const ROCK_AREAS = [[15, 1, 46, 8, 8], [0, 1, 6, 16, 4], [0, 21, 6, 26, 3], [45, 9, 47, 20, 1], [28, 24, 34, 26, 2]];
  const WANDER = [[21, 23], [27, 22], [40, 15], [41, 19], [36, 13], [42, 18], [24, 26], [30, 22], [34, 21], [26, 28]];

  const riverCenter = (y) => 11 + 1.3 * Math.sin(y / 4.2 + 0.6);
  const inRect = (x, y, r) => x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3];
  const grow = (o, n) => [o.x - n, o.y - n, o.x + o.w - 1 + n, o.y + o.h - 1 + n];

  const M = (G.Map = {});
  /** 第 y 格（可以是小数）河中线的 x（格）。 */
  M.riverCenter = riverCenter;

  M.inBounds = (map, x, y) => x >= 0 && y >= 0 && x < map.w && y < map.h;
  M.walkable = (map, x, y) => {
    if (!M.inBounds(map, x, y)) return false;
    const i = y * map.w + x;
    if (map.blocked[i]) return false;
    return map.deck[i] > 0 || map.terrain[i] !== T.DEEP;
  };
  /** 走进这一格的代价；不可走返回 0。路面最省，草地沙地略高，浅水更高。 */
  M.cost = (map, x, y, avoidWater) => {
    if (!M.walkable(map, x, y)) return 0;
    const i = y * map.w + x;
    if (map.deck[i]) return 1;
    const t = map.terrain[i];
    if (t === T.SHALLOW) return avoidWater ? 12 : 2.5;
    if (map.slow[i]) return 4;
    return t === T.DIRT || t === T.FLOOR ? 1 : 1.15;
  };
  M.isWater = (map, x, y) => {
    if (!M.inBounds(map, x, y)) return false;
    const i = y * map.w + x;
    return !map.deck[i] && (map.terrain[i] === T.SHALLOW || map.terrain[i] === T.DEEP);
  };
  M.isShallow = (map, x, y) => M.inBounds(map, x, y) && !map.deck[y * map.w + x] && map.terrain[y * map.w + x] === T.SHALLOW;
  M.zoneAtTile = (map, x, y) => (M.inBounds(map, x, y) ? G.ZONE_NAMES[map.zone[y * map.w + x]] : 'none');
  M.zoneAt = (map, px, py) => M.zoneAtTile(map, Math.floor(px / TILE), Math.floor(py / TILE));

  /** 像素点 (px,py) 周围 tiles 格内是否有水面（按到水格边缘的距离算）。 */
  M.nearWater = (map, px, py, tiles) => {
    const r = tiles * TILE;
    const x0 = Math.floor((px - r) / TILE), x1 = Math.floor((px + r) / TILE);
    const y0 = Math.floor((py - r) / TILE), y1 = Math.floor((py + r) / TILE);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (!M.isWater(map, x, y)) continue;
        const cx = G.clamp(px, x * TILE, (x + 1) * TILE);
        const cy = G.clamp(py, y * TILE, (y + 1) * TILE);
        if (G.dist(px, py, cx, cy) <= r) return true;
      }
    }
    return false;
  };

  /** 离 (tx,ty) 最近的可走格；自己可走就返回自己。 */
  M.nearestWalkable = (map, tx, ty, maxR) => {
    if (M.walkable(map, tx, ty)) return { x: tx, y: ty };
    for (let r = 1; r <= maxR; r++) {
      let best = null, bestD = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (!M.walkable(map, tx + dx, ty + dy)) continue;
          const d = dx * dx + dy * dy;
          if (d < bestD) { bestD = d; best = { x: tx + dx, y: ty + dy }; }
        }
      }
      if (best) return best;
    }
    return null;
  };

  /** 互动对象旁的站位：优先用对象指定的站位，否则取贴边的可走格；选离 (fromX,fromY) 最近的。 */
  M.standTile = (map, obj, fromX, fromY) => {
    let cands = (obj.stands || []).filter((t) => M.walkable(map, t.x, t.y));
    if (!cands.length) {
      cands = [];
      for (let x = obj.x; x < obj.x + obj.w; x++) { cands.push({ x, y: obj.y - 1 }, { x, y: obj.y + obj.h }); }
      for (let y = obj.y; y < obj.y + obj.h; y++) { cands.push({ x: obj.x - 1, y }, { x: obj.x + obj.w, y }); }
      cands = cands.filter((t) => M.walkable(map, t.x, t.y));
    }
    let best = null, bestD = Infinity;
    for (const t of cands) {
      const d = G.dist(fromX, fromY, t.x * TILE + 8, t.y * TILE + 8);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  };

  /** 像素点上的可互动对象（高个子的精灵上半截也算）；没有返回 null。 */
  M.pickObject = (map, px, py, pad = 0) => {
    if (pad) {
      const exact = M.pickObject(map, px, py);
      if (exact) return exact;
    }
    let best = null;
    for (const o of map.objects) {
      if (!o.act) continue;
      const x0 = o.x * TILE, x1 = (o.x + o.w) * TILE;
      const y0 = o.y * TILE - (o.tall || 0), y1 = (o.y + o.h) * TILE;
      if (px < x0 - pad || px >= x1 + pad || py < y0 - pad || py >= y1 + pad) continue;
      if (!best || o.y + o.h > best.y + best.h) best = o;
    }
    return best;
  };

  // ---- 生成 ----
  function scatter(map, areas, taken, reserved, salt) {
    const out = [];
    for (const [x0, y0, x1, y1, want] of areas) {
      const cands = [];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cands.push({ x, y, k: G.hash2(x * 7 + salt, y * 13 + salt) });
      cands.sort((a, b) => a.k - b.k);
      let got = 0;
      for (const c of cands) {
        if (got >= want) break;
        if (!M.inBounds(map, c.x, c.y) || map.terrain[c.y * map.w + c.x] !== T.GRASS) continue;
        if (reserved.some((r) => inRect(c.x, c.y, r))) continue;
        let crowded = false;
        for (let dy = -1; dy <= 1 && !crowded; dy++) for (let dx = -1; dx <= 1; dx++) if (taken.has((c.x + dx) + ',' + (c.y + dy))) { crowded = true; break; }
        if (crowded) continue;
        taken.add(c.x + ',' + c.y);
        out.push({ x: c.x, y: c.y, variant: Math.floor(c.k * 997) % 3 });
        got++;
      }
    }
    return out;
  }

  M.build = (state) => {
    const w = G.MAP_W, h = G.MAP_H;
    const map = {
      w, h,
      terrain: new Uint8Array(w * h),
      zone: new Uint8Array(w * h),
      deck: new Uint8Array(w * h),      // 1 桥板，2 码头板
      blocked: new Uint8Array(w * h),
      slow: new Uint8Array(w * h),      // 椅子等：能走但尽量绕开
      objects: [],
      lights: [],
      zoneTiles: {},
      plots: PLOTS,
      restaurant: null,
      pier: { x: PIER_X, reach: 0 },
      spots: {},
    };

    // 地形与水域
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (y >= SEA_TOP) {
          map.terrain[i] = y <= SEA_TOP + 1 ? T.SHALLOW : T.DEEP;
          if (y <= 32) { if (x >= COVE[0] && x <= COVE[1]) map.zone[i] = Z.SEA_SHALLOW; }
          else if (x >= COVE_DEEP[0] && x <= COVE_DEEP[1]) map.zone[i] = y <= 37 ? Z.SEA_DEEP : Z.SEA_FAR;
          continue;
        }
        if (y >= SAND_TOP) map.terrain[i] = T.SAND;
        const d = Math.abs(x - riverCenter(y));
        if (d <= 1.1) { map.terrain[i] = T.DEEP; map.zone[i] = Z.RIVER_DEEP; }
        else if (d <= 2.7) { map.terrain[i] = T.SHALLOW; map.zone[i] = Z.RIVER_SHALLOW; }
      }
    }
    for (const y of BRIDGE_ROWS) for (let x = 0; x < w; x++) if (map.zone[y * w + x] === Z.RIVER_SHALLOW || map.zone[y * w + x] === Z.RIVER_DEEP) map.deck[y * w + x] = 1;
    for (let y = BOAT.y; y < BOAT.y + BOAT.h; y++) map.terrain[y * w + BOAT.x] = T.SHALLOW;
    for (const [x0, y0, x1, y1] of DIRT) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map.terrain[y * w + x] === T.GRASS) map.terrain[y * w + x] = T.DIRT;
    }

    // 树与石头（位置固定，是否被砍看 state.nodes）
    const reserved = [
      [REST.ox - 2, REST.oy - 2, REST.ox + REST.w + 1, REST.oy + REST.h + 1],
      [13, 10, 16, 13], grow(COTTAGE, 1), grow(STALL, 1),
    ];
    for (const id of Object.keys(PLOTS)) reserved.push(grow(PLOTS[id], 1));
    const taken = new Set();
    for (const l of LANTERNS) taken.add(l.x + ',' + l.y);
    // 北边和西边各一排装饰树当地图边界（不可砍）
    map.border = [];
    for (let x = 0; x < w; x++) if (map.terrain[x] === T.GRASS) map.border.push({ x, y: 0 });
    for (let y = 1; y < SAND_TOP; y++) if (map.terrain[y * w] === T.GRASS) map.border.push({ x: 0, y });
    for (const t of map.border) { taken.add(t.x + ',' + t.y); t.variant = Math.floor(G.hash2(t.x * 5 + 1, t.y * 9 + 2) * 3); }
    map.trees = scatter(map, TREE_AREAS, taken, reserved, 3);
    map.rocks = scatter(map, ROCK_AREAS, taken, reserved, 11);

    // 沙滩上螃蟹蛤蜊的活动范围
    for (let y = 28; y <= 30; y++) {
      for (let x = 15; x <= COVE[1]; x++) {
        if (x === PIER_X || x === PIER_X + 1) continue;
        if (x === PLOTS.pier.x && y === PLOTS.pier.y) continue;
        if (map.terrain[y * w + x] === T.SAND) map.zone[y * w + x] = Z.BEACH;
      }
    }
    map.zone[TRAP.y * w + TRAP.x] = Z.NONE;                       // 鱼不往笼子上撞
    for (const name of G.ZONE_NAMES) if (name !== 'none') map.zoneTiles[name] = [];
    for (let i = 0; i < w * h; i++) if (map.zone[i]) map.zoneTiles[G.ZONE_NAMES[map.zone[i]]].push(i);

    // 固定站位
    map.spots.start = { x: 24, y: 22 };
    map.spots.spawn = [{ x: 47, y: 22 }, { x: 47, y: 23 }];
    map.spots.near = [{ x: 30, y: 22 }, { x: 30, y: 23 }, { x: 17, y: 22 }];       // 渔火时刻，客人从近处来
    map.spots.home = COTTAGE.stands[0];
    map.spots.wander = WANDER.map(([x, y]) => ({ x, y }));
    map.spots.fisherRiver = [11, 21, 25].map((y) => {
      let x = Math.ceil(riverCenter(y));
      while (x < w - 1 && (map.terrain[y * w + x] === T.SHALLOW || map.terrain[y * w + x] === T.DEEP)) x++;
      return { x, y };
    });
    map.spots.fisherPier = null;

    refreshInto(map, state);
    return map;
  };

  function block(map, o) {
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (M.inBounds(map, x, y)) map.blocked[y * map.w + x] = 1;
  }
  function add(map, o, solid) {
    if (o.w == null) o.w = 1;
    if (o.h == null) o.h = 1;
    if (solid !== false) block(map, o);
    map.objects.push(o);
    return o;
  }
  const light = (map, tx, ty, r, dy) => map.lights.push({ x: tx * TILE + 8, y: ty * TILE + 8 + (dy || 0), r });

  /** 根据当前建筑等级与采集状态重算动态部分。 */
  function refreshInto(map, state) {
    const w = map.w;
    map.blocked.fill(0);
    map.slow.fill(0);
    map.objects = [];
    map.lights = [];
    const b = state.buildings;
    const building = state.construction ? state.construction.id : null;

    // 树、石头
    for (const t of map.border) add(map, { kind: 'tree', x: t.x, y: t.y, tall: 16, variant: t.variant, border: true });
    map.trees.forEach((t, i) => add(map, { kind: 'tree', act: 'tree', id: i, x: t.x, y: t.y, tall: 16, variant: t.variant, depleted: (state.nodes.trees[i] || 0) >= 3 }));
    map.rocks.forEach((t, i) => add(map, { kind: 'rock', act: 'rock', id: i, x: t.x, y: t.y, tall: 4, variant: t.variant, depleted: (state.nodes.rocks[i] || 0) >= 3 }));

    // 小馆：1–2 级露天小摊，3–4 级木屋，5–6 级大餐馆
    const lv = b.restaurant;
    const stage = lv <= 2 ? 'A' : lv <= 4 ? 'B' : 'C';
    const { ox, oy } = REST;
    const x0 = ox - 1, y0 = oy - 1, x1 = ox + REST.w, y1 = oy + REST.h;   // 外圈
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const inside = x >= ox && x < ox + REST.w && y >= oy && y < oy + REST.h;
        const i = y * w + x;
        if (inside) { map.terrain[i] = stage === 'A' ? T.DIRT : T.FLOOR; continue; }
        const isDoor = DOOR.some((d) => d.x === x && d.y === y);
        map.terrain[i] = stage === 'A' ? (isDoor ? T.DIRT : T.GRASS) : (isDoor ? T.FLOOR : T.DIRT);
        if (stage === 'A' || isDoor) continue;
        const side = y === y0 ? 'back' : y === y1 ? 'front' : x === x0 ? 'left' : 'right';
        add(map, { kind: side === 'back' ? 'wall' : 'fence', x, y, side, stage, tall: side === 'back' ? 16 : 0 });
      }
    }
    add(map, { kind: 'stove', act: 'stove', x: ox, y: oy, w: 2, h: 1, tall: 12, stage, level: b.stove, stands: [{ x: ox + 1, y: oy + 1 }, { x: ox, y: oy + 1 }] });
    add(map, { kind: 'prep', x: ox + 2, y: oy, tall: 8, stage });
    add(map, { kind: 'counter', act: 'counter', x: ox + 3, y: oy, w: 2, h: 1, tall: 8, stage, stands: [{ x: ox + 3, y: oy + 1 }, { x: ox + 4, y: oy + 1 }] });
    const tables = [];
    TABLE_SLOTS.slice(0, G.tableCount(state)).forEach(([rx, ry], i) => {
      const t = { i, x: ox + rx, y: oy + ry, chair: { x: ox + rx, y: oy + ry - 1 }, serve: { x: ox + rx + 1, y: oy + ry } };
      tables.push(t);
      add(map, { kind: 'table', id: i, x: t.x, y: t.y, tall: 4, stage });
      add(map, { kind: 'chair', id: i, x: t.chair.x, y: t.chair.y, stage }, false);
      map.slow[t.chair.y * w + t.chair.x] = 1;
    });
    add(map, { kind: 'sign', act: 'sign', x: SIGN.x, y: SIGN.y, tall: 10 });
    map.restaurant = {
      ox, oy, w: REST.w, h: REST.h, stage, tables,
      door: DOOR, sign: SIGN,
      stoveStand: { x: ox + 1, y: oy + 1 },
      chefStand: { x: ox, y: oy + 1 },
      pickup: [{ x: ox + 3, y: oy + 1 }, { x: ox + 4, y: oy + 1 }],
      queue: [{ x: 23, y: 22 }, { x: 24, y: 23 }, { x: 22, y: 23 }, { x: 25, y: 22 }, { x: 23, y: 24 }],     // 后两位只在渔火时刻用
    };
    light(map, ox + 1, oy, 44, -6);                       // 灶火
    if (stage !== 'A') { light(map, ox + 5, oy - 1, 52); light(map, ox + 10, oy - 1, 52); }
    if (stage === 'C') { light(map, DOOR[0].x - 1, DOOR[0].y, 40, -8); light(map, DOOR[1].x + 1, DOOR[1].y, 40, -8); }

    add(map, Object.assign({ kind: 'trap', act: 'trap', tall: 6 }, TRAP));
    add(map, Object.assign({ kind: 'dock', act: 'boat', tall: 10 }, DOCK));
    add(map, { kind: 'planks', x: DOCK.x, y: BOAT.y, h: 2 }, false);
    if (G.Boat.here(state)) add(map, Object.assign({ kind: 'boat', act: 'boat', tall: 2 }, BOAT));
    const night = G.Tale.night;                                    // 他回来那晚的船，停在同一个小湾里
    if (night) add(map, Object.assign({ kind: 'skiff', act: 'skiff', tall: 14, empty: !!night.guest }, BOAT));
    add(map, Object.assign({ kind: 'board', act: 'feast', tall: 12 }, BOARD));

    // 小屋、货郎摊、路灯
    add(map, Object.assign({ kind: 'cottage', act: 'home', tall: 14 }, COTTAGE));
    light(map, COTTAGE.x + 1, COTTAGE.y + 2, 36);
    add(map, Object.assign({ kind: 'stall', act: 'shop', tall: 18 }, STALL));
    light(map, STALL.x + 1, STALL.y, 40, -8);
    for (const l of LANTERNS) { add(map, { kind: 'lantern', x: l.x, y: l.y, tall: 18 }); light(map, l.x, l.y, 56, -12); }

    // 建筑地块：空地、施工中、已建成都占格
    for (const id of Object.keys(PLOTS)) {
      const p = PLOTS[id];
      const level = b[id] || 0;
      // 空地是平的；盖起来（或搭着脚手架）以后，上半截也算点得到
      const raised = level > 0 || building === id;
      const tall = id === 'pier' ? 6 : !raised ? 0 : id === 'garden' ? 6 : 14;
      add(map, { kind: 'plot', act: 'build', id, x: p.x, y: p.y, w: p.w, h: p.h, stands: p.stands, level, building: building === id, tall });
      if (level > 0 && id.indexOf('house') === 0) light(map, p.x + 1, p.y + 2, 34);
      if (level > 0 && (id === 'workshop' || id === 'storage')) light(map, p.x + 1, p.y + 2, 30);
    }

    // 码头
    const reach = G.BUILDINGS.pier.reach[b.pier];
    for (let i = 0; i < map.deck.length; i++) if (map.deck[i] === 2) map.deck[i] = 0;
    if (b.pier > 0) {
      for (let y = PIER_TOP; y <= reach; y++) { map.deck[y * w + PIER_X] = 2; map.deck[y * w + PIER_X + 1] = 2; }
      light(map, PIER_X + 1, reach, 48, -10);
    }
    map.pier = { x: PIER_X, top: PIER_TOP, reach, level: b.pier };
    map.spots.fisherPier = b.pier > 0 ? { x: PIER_X + 1, y: reach } : null;
  }

  M.refresh = (map, state) => {
    refreshInto(map, state);
    G.bus.emit('map:changed', map);
  };
})(globalThis.G = globalThis.G || {});
