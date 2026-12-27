// 世界地图：地形、水域分区、地块、物体摆放、可走格。不依赖 DOM。
// 坐标单位是格（x 向右，y 向下）；带 px 的参数是逻辑像素。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = (G.T = { GRASS: 0, DIRT: 1, SAND: 2, SHALLOW: 3, DEEP: 4, FLOOR: 5 });
  const Z = (G.Z = { NONE: 0, RIVER_SHALLOW: 1, RIVER_DEEP: 2, SEA_SHALLOW: 3, SEA_DEEP: 4, SEA_FAR: 5, BEACH: 6, POOL: 7, POOL_DEEP: 8 });
  G.ZONE_NAMES = ['none', 'river_shallow', 'river_deep', 'sea_shallow', 'sea_deep', 'sea_far', 'beach', 'pool', 'pool_deep'];      // 后两样是外镇的水，浅的、深的；养着什么看 G.FISH 里的 town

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
    house5: { x: 47, y: 10, w: 3, h: 3, stands: [{ x: 48, y: 13 }] },                     // 村东头的两间，小馆 5、6 级才盖得起
    house6: { x: 48, y: 15, w: 3, h: 3, stands: [{ x: 49, y: 18 }] },
    garden: { x: 36, y: 24, w: 5, h: 3 },
    pier: { x: 26, y: 29, w: 1, h: 1 },                         // 码头旁的告示牌
    wheel: { x: 15, y: 4, w: 3, h: 2, stands: [{ x: 16, y: 6 }, { x: 15, y: 6 }] },       // 水车：在鱼汛起头的上游，轮子伸进水里
    net: { x: 29, y: 29, w: 2, h: 2, stands: [{ x: 29, y: 28 }, { x: 30, y: 28 }] },      // 起网机：沙滩上，网撒在浅海
    lumber: { x: 58, y: 12, w: 4, h: 3, stands: [{ x: 59, y: 15 }, { x: 60, y: 15 }] },   // 伐木风车、采石吊架：东山上
    quarry: { x: 66, y: 12, w: 4, h: 3, stands: [{ x: 67, y: 15 }, { x: 68, y: 15 }] },
    dock: { x: 37, y: 29, w: 3, h: 2, stands: [{ x: 38, y: 28 }, { x: 37, y: 28 }] },     // 船坞：沙滩东头，菜园往南
    yard: { x: 43, y: 19, w: 3, h: 3, stands: [{ x: 44, y: 22 }] },                       // 工棚：村里大路边上
    storage2: { x: 32, y: 19, w: 3, h: 3, stands: [{ x: 33, y: 22 }] },                   // 二号仓库就在一号前头，三号在菜园东边
    storage3: { x: 41, y: 24, w: 3, h: 3, stands: [{ x: 42, y: 27 }] },
    trawler: { x: 40, y: 29, w: 2, h: 2, stands: [{ x: 41, y: 28 }, { x: 40, y: 28 }, { x: 42, y: 29 }] },      // 渔船的场子：晾网、码鱼篓，船坞东边
  };
  const SLOOP = { x: 37, y: 31, w: 3, h: 2, stands: PLOTS.dock.stands };                   // 船停在船坞跟前的浅水里
  const JETTY = { x: 41, y: 31, w: 1, h: 3 };                                              // 渔船的栈桥，桥头外头横着停船
  const TRAWLER = { x: 40, y: 34, w: 4, h: 2, stands: [{ x: 41, y: 33 }, { x: 41, y: 32 }] };
  const LATE = { wheel: 26, net: 26, lumber: 26, quarry: 26, dock: 26, yard: 14, storage2: 14, storage3: 14, house5: 14, house6: 14, trawler: 26 };      // 造得了的时候才立牌子的空地，和盖起来以后多高（像素）
  const TIGHT = { yard: 1, storage2: 1, storage3: 1, house5: 1, house6: 1 };          // 贴着老树添进来的地块，四周不留空：挤掉一棵树，后头树石的编号就全错位了
  const OVER = { bath: { x: 1, y: 9, w: 6, h: 8 } };            // 后来才圈出来的地，底下压着老树石头：撒树的时候当它不存在（编号一格都不能变），动了工，压着的才不见
  const CHUTE = [16, 6, 18, 11];                                // 水车到厨房的水槽从这儿过，底下不长树
  const PIER_X = 24;                                            // 码头板占 x=24、25
  const PIER_TOP = 29;
  const COTTAGE = { x: 32, y: 10, w: 3, h: 3, stands: [{ x: 33, y: 13 }] };
  const STALL = { x: 36, y: 20, w: 2, h: 1, stands: [{ x: 36, y: 21 }, { x: 37, y: 21 }] };
  const SIGN = { x: 21, y: 21 };
  const LANTERNS = [{ x: 18, y: 23 }, { x: 30, y: 24 }, { x: 42, y: 21 }, { x: 23, y: 27 }];
  // 鱼笼：头一只在东岸，鱼汛最东游不到这一格；添的都放西岸，不挡着叉鱼
  const TRAPS = [[13, 13, 14], [8, 13, 7], [8, 15, 7], [8, 17, 7], [9, 11, 8]].map(([x, y, at]) => ({ x, y, stands: [{ x: at, y }] }));
  const BOAT = { x: 14, y: 22, w: 1, h: 3, stands: [{ x: 15, y: 22 }, { x: 15, y: 23 }] };   // 东岸凹进去的一小湾，货船停这儿，不占鱼的地方
  const DOCK = { x: 15, y: 24, stands: [{ x: 16, y: 24 }, { x: 15, y: 23 }] };               // 渡口的牌子
  const BOARD = { x: 26, y: 21 };                               // 告示牌，和招牌一左一右
  const FAIR = { x: 27, y: 24, w: 3, h: 2, stands: [{ x: 28, y: 26 }, { x: 27, y: 26 }, { x: 29, y: 26 }] };      // 节庆台：过节前一天搭起来，过了就拆
  const DECOR = { fest: { x: 19, y: 25, w: 3, h: 1 }, season: { x: 32, y: 25, w: 2, h: 1 } };                     // 广场左边摆过节的东西，菜园边上摆四季的
  const BENCH = { x: 17, y: 21, w: 2, h: 1 }, CAMEL = { x: 28, y: 21, w: 2, h: 1 };                                 // 门口的长凳，在路灯底下；骆驼卧在告示牌那边
  const PEERS = { bei: { x: 55, y: 30, wares: 54 }, he: { x: 58, y: 30, wares: 59 } };                            // 赶集日，贰号卖盐的、叁号卖竹器的站在牌坊里头，一左一右，货摆在旁边那一格
  const GATE = { x: 48, y: 21, w: 3, h: 4 };                    // 门楼：头尾两排是墙，中间过大路
  const FOG = { x: 51, y: 17 };                                 // 东山路没修通时，这一列以东、这一行以北罩着雾
  const SLIDE = { x: 55, y: 18, w: 2, h: 1, stands: [{ x: 55, y: 19 }, { x: 56, y: 19 }] };      // 路口的落石
  const CLIFF = { x: 63, y: 0, w: 12, h: 2 };                   // 采石场背后的石崖
  const STATION = { x: 61, y: 18, w: 4, h: 3 };                 // 驿站，在大路北边
  const BRIDGE_ROWS = [18, 19];
  const SEA_TOP = 31;
  const SAND_TOP = 27;
  const COVE = [10, 40];                                        // 有鱼的海域 x 范围（浅海，沿着沙滩蹚水够得着）
  const COVE_DEEP = [15, 34];                                   // 深海、远海的鱼只在码头两侧活动，免得散到够不着的地方
  const FAR_END = 41;                                           // 有鱼的远海到这一行为止，再往南是空的

  // 海湾大集：村口外头那段沙滩往海里鼓出去一大片。从大路往南先过牌坊，摊子分三排，都朝南，见 places/bazaar.js
  const BAY = { from: 41, to: 79, deep: 7 };
  /** 第 x 列从第几行起是海。 */
  const coast = (x) => (x <= BAY.from ? SEA_TOP
    : SEA_TOP + Math.round(BAY.deep * Math.min(1, (x - BAY.from) / 5, (BAY.to - x) / 6)) - (x > 48 && x < 72 && Math.sin(x * 0.72) > 0.45 ? 1 : 0));
  const POST = { x: 58, y: 25, w: 1, h: 1, stands: [{ x: 57, y: 25 }, { x: 58, y: 24 }] };      // 还没开集，路边先立块牌子
  const ARCH = { x: 55, y: 26, w: 4, h: 1, stands: [{ x: 56, y: 27 }, { x: 57, y: 27 }, { x: 56, y: 25 }, { x: 57, y: 25 }] };
  const MARTS = {
    buy: { x: 51, y: 25, w: 3, h: 2, tall: 18 }, fresh: { x: 60, y: 25, w: 3, h: 2, tall: 18 }, cloth: { x: 64, y: 25, w: 3, h: 2, tall: 18 },
    stage: { x: 43, y: 29, w: 6, h: 3, tall: 28 }, mine: { x: 51, y: 30, w: 3, h: 2, tall: 18 }, prize: { x: 60, y: 30, w: 3, h: 2, tall: 18 }, crab: { x: 64, y: 30, w: 6, h: 2, tall: 4 },
    toss: { x: 46, y: 34, w: 4, h: 2, tall: 4 }, scoop: { x: 51, y: 34, w: 3, h: 2, tall: 10 }, sky: { x: 71, y: 33, w: 4, h: 2, tall: 70 },
  };
  const STROLL = [[50, 28], [52, 28], [56, 28], [59, 27], [61, 28], [65, 28], [69, 28], [46, 33], [49, 32], [52, 33], [56, 32], [57, 30], [61, 33], [65, 33], [68, 33], [48, 36], [52, 36], [56, 35], [61, 35], [66, 36]];

  // 土路（只画在草地上）：[x0, y0, x1, y1]
  const DIRT = [
    [19, 21, 29, 23], [29, 22, 75, 23], [35, 21, 38, 21],
    [55, 15, 56, 21], [57, 15, 69, 16], [61, 21, 64, 21],
    [13, 18, 16, 19], [15, 19, 16, 22], [15, 21, 19, 22], [3, 18, 7, 19], [15, 17, 15, 17],
    [40, 13, 41, 21], [33, 13, 43, 13], [33, 18, 43, 18], [31, 13, 31, 21], [31, 13, 33, 13],
    [24, 24, 25, 26],
  ];
  const LANES = [[44, 13, 46, 13], [46, 14, 48, 14], [48, 13, 48, 13], [44, 18, 49, 18], [47, 19, 47, 21]];      // 通到村东头那两间的小路：撒完树石再铺，绕着老树走
  // 树和石头的散布区域：[x0, y0, x1, y1, 数量]
  // 存档里按下标记着谁被砍了几下，新的一片只能加在末尾
  const TREE_AREAS = [[15, 1, 46, 8, 20], [0, 1, 6, 16, 7], [0, 21, 6, 26, 4], [45, 9, 47, 20, 3], [42, 24, 47, 26, 2],
    [51, 1, 62, 10, 17], [51, 11, 54, 16, 3], [66, 18, 74, 20, 3], [68, 24, 74, 26, 3]];
  const ROCK_AREAS = [[15, 1, 46, 8, 8], [0, 1, 6, 16, 4], [0, 21, 6, 26, 3], [45, 9, 47, 20, 1], [28, 24, 34, 26, 2],
    [63, 2, 74, 10, 13], [71, 12, 74, 20, 3]];
  const WANDER = [[21, 23], [27, 22], [40, 15], [41, 19], [36, 13], [42, 18], [24, 26], [30, 22], [35, 21], [26, 28], [46, 14], [47, 20]];

  const riverCenter = (y) => 11 + 1.3 * Math.sin(y / 4.2 + 0.6);
  const inRect = (x, y, r) => x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3];
  const grow = (o, n) => [o.x - n, o.y - n, o.x + o.w - 1 + n, o.y + o.h - 1 + n];

  const M = (G.Map = { MARTS, JETTY });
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
      const X = Math.round(obj.x), Y = Math.round(obj.y);                  // 会走的，坐标带着小数
      for (let x = X; x < X + obj.w; x++) { cands.push({ x, y: Y - 1 }, { x, y: Y + obj.h }); }
      for (let y = Y; y < Y + obj.h; y++) { cands.push({ x: X - 1, y }, { x: X + obj.w, y }); }
      cands = cands.filter((t) => M.walkable(map, t.x, t.y));
    }
    let best = null, bestD = Infinity;
    for (const t of cands) {
      const d = G.dist(fromX, fromY, t.x * TILE + 8, t.y * TILE + 8);
      if (d < bestD) { bestD = d; best = t; }
    }
    return best;
  };

  /** 它的脚站在第几行（格）：两样叠着，脚在前头的那样挡着后头的。挂在隔墙上的另记着 foot，见 places/home.js。 */
  M.foot = (o) => o.foot || o.y + o.h;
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
      const [y0, y1] = o.span || [o.y * TILE - (o.tall || 0), (o.y + o.h) * TILE];      // span：挂在墙上的，见 places/home.js
      if (px < x0 - pad || px >= x1 + pad || py < y0 - pad || py >= y1 + pad) continue;
      if (!best || (best.mark && !o.mark) || (!o.mark === !best.mark && M.foot(o) > M.foot(best))) best = o;      // mark：地上的记号，让着别的东西
    }
    return best;
  };

  /** 这棵树、这块石头叫后来圈的地压住了：动工以后不画、不挡、砍不着。 */
  M.under = (state, t) => Object.keys(OVER).some((id) => (state.buildings[id] > 0 || !!G.Building.site(state, id)) && inRect(t.x, t.y, grow(OVER[id], 0)));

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
      deck: new Uint8Array(w * h),      // 1 桥板，2 码头板，3 外镇的石桥
      blocked: new Uint8Array(w * h),
      slow: new Uint8Array(w * h),      // 椅子等：能走但尽量绕开
      objects: [],
      lights: [],
      zoneTiles: {},
      plots: PLOTS,
      restaurant: null,
      pier: { x: PIER_X, reach: 0 },
      gate: GATE,
      fogAt: FOG,                       // 雾罩在哪；现在有没有雾看 map.fog
      decor: DECOR,
      strung: LANTERNS.slice(0, 3),     // 过节时彩串挂在哪几盏街灯之间
      spots: {},
    };

    // 地形与水域
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const sea = coast(x);
        if (y >= sea) {
          map.terrain[i] = y <= sea + 1 ? T.SHALLOW : T.DEEP;
          if (y <= 32) { if (x >= COVE[0] && x <= COVE[1]) map.zone[i] = Z.SEA_SHALLOW; }
          else if (x >= COVE_DEEP[0] && x <= COVE_DEEP[1] && y <= FAR_END) map.zone[i] = y <= 37 ? Z.SEA_DEEP : Z.SEA_FAR;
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
    const pave = (list) => { for (const [x0, y0, x1, y1] of list) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (map.terrain[y * w + x] === T.GRASS) map.terrain[y * w + x] = T.DIRT; };
    pave(DIRT);

    // 树与石头（位置固定，是否被砍看 state.nodes）
    const reserved = [
      [REST.ox - 2, REST.oy - 2, REST.ox + REST.w + 1, REST.oy + REST.h + 1],
      [13, 10, 16, 13], CHUTE, grow(COTTAGE, 1), grow(STALL, 1), [GATE.x, GATE.y - 1, GATE.x + GATE.w, GATE.y + GATE.h], grow(STATION, 1), grow(SLIDE, 1), [ARCH.x - 5, ARCH.y - 2, ARCH.x + 12, ARCH.y],
    ];
    for (const id of Object.keys(PLOTS)) reserved.push(grow(PLOTS[id], TIGHT[id] ? 0 : 1));
    const taken = new Set();
    for (const l of LANTERNS) taken.add(l.x + ',' + l.y);
    // 北边、西边和东边各一排装饰树当地图边界（不可砍）
    map.border = [];
    for (let x = 0; x < w; x++) if (map.terrain[x] === T.GRASS && (x < CLIFF.x || x >= CLIFF.x + CLIFF.w)) map.border.push({ x, y: 0 });
    for (let y = 1; y < SAND_TOP; y++) for (const x of [0, w - 1]) if (map.terrain[y * w + x] === T.GRASS) map.border.push({ x, y });
    for (const t of map.border) { taken.add(t.x + ',' + t.y); t.variant = Math.floor(G.hash2(t.x * 5 + 1, t.y * 9 + 2) * 3); }
    map.trees = scatter(map, TREE_AREAS, taken, reserved, 3);
    map.rocks = scatter(map, ROCK_AREAS, taken, reserved, 11);
    pave(LANES);

    // 沙滩上螃蟹蛤蜊的活动范围
    for (let y = 28; y <= 30; y++) {
      for (let x = 15; x <= COVE[1]; x++) {
        if (x === PIER_X || x === PIER_X + 1) continue;
        if ((x === PLOTS.pier.x && y === PLOTS.pier.y) || inRect(x, y, grow(PLOTS.net, 0))) continue;
        if (map.terrain[y * w + x] === T.SAND) map.zone[y * w + x] = Z.BEACH;
      }
    }
    for (const t of TRAPS) map.zone[t.y * w + t.x] = Z.NONE;      // 鱼不往笼子上撞
    for (const name of G.ZONE_NAMES) if (name !== 'none') map.zoneTiles[name] = [];
    for (let i = 0; i < w * h; i++) if (map.zone[i]) map.zoneTiles[G.ZONE_NAMES[map.zone[i]]].push(i);

    // 固定站位
    map.moor = {};                                               // 两条船占着的地方：造好了船，鱼就不往这儿游，见 refreshInto
    for (const id of Object.keys(MOORS)) { const cells = MOORS[id].flatMap((o) => cellsOf(map, o)); map.moor[id] = { cells, zone: cells.map((i) => map.zone[i]), on: false }; }
    map.spots.start = { x: 24, y: 22 };
    map.spots.spawn = [{ x: 49, y: 22 }, { x: 49, y: 23 }];      // 门楼底下：看着像从外头走进来
    map.spots.near = [{ x: 30, y: 22 }, { x: 30, y: 23 }, { x: 17, y: 22 }];       // 渔火时刻，客人从近处来
    map.spots.home = COTTAGE.stands[0];
    map.spots.drop = { x: 20, y: 21 };                           // 帮手们背回来的东西，放在小馆门口的筐里
    map.spots.wander = WANDER.map(([x, y]) => ({ x, y }));
    map.spots.fair = STROLL.map(([x, y]) => ({ x, y }));         // 逛集的人在这些地方转
    map.gateway = { x: 56, y: 24 };                              // 散集的时候从这儿上大路
    map.spots.fisherRiver = [11, 21, 25].map((y) => {
      let x = Math.ceil(riverCenter(y));
      while (x < w - 1 && (map.terrain[y * w + x] === T.SHALLOW || map.terrain[y * w + x] === T.DEEP)) x++;
      return { x, y };
    });
    map.spots.fisherPier = null;

    refreshInto(map, state);
    map.wild = wild(map, reserved, taken);
    return map;
  };

  const WILD = [15, 2, 46, 26];                                 // 时令料只长在村里，不用跑太远
  /** 时令料能长在哪些格子：树边、草地、东岸的浅水。都是从小馆门口走得到、不会被房子占了的地方。见 village/forage.js。 */
  function wild(map, reserved, taken) {
    const out = { tree: [], grass: [], water: [] }, seen = new Uint8Array(map.w * map.h), todo = [map.spots.start];
    seen[map.spots.start.y * map.w + map.spots.start.x] = 1;
    while (todo.length) {
      const c = todo.pop();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx, y = c.y + dy;
        if (!M.walkable(map, x, y) || seen[y * map.w + x]) continue;
        seen[y * map.w + x] = 1;
        todo.push({ x, y });
      }
    }
    const keep = reserved.concat([grow(FAIR, 1), grow(DECOR.fest, 1), grow(DECOR.season, 1)]);
    const tree = new Set(map.trees.concat(map.border).map((t) => t.x + ',' + t.y));
    const has = (x, y) => tree.has(x + ',' + y);
    const wet = (x, y) => map.zone[y * map.w + x] === Z.RIVER_SHALLOW && !map.deck[y * map.w + x];
    for (let y = 0; y < SAND_TOP; y++) {
      for (let x = 0; x < map.w; x++) {
        const i = y * map.w + x;
        if (!seen[i] || taken.has(x + ',' + y)) continue;
        if (wet(x, y)) {
          const clear = TRAPS.concat([DOCK, BOAT]).every((o) => Math.abs(o.x - x) + Math.abs(o.y - y) > 2);
          if (x > riverCenter(y) && y > 4 && clear) out.water.push({ x, y });
          continue;
        }
        if (map.terrain[i] !== T.GRASS || !inRect(x, y, WILD) || keep.some((r) => inRect(x, y, r))) continue;
        if (has(x, y + 1) || has(x - 1, y + 1) || has(x + 1, y + 1) || has(x, y + 2)) continue;      // 叫前头的树挡住了
        (has(x, y - 1) || has(x - 1, y) || has(x + 1, y) ? out.tree : out.grass).push({ x, y });
      }
    }
    return out;
  }

  function cellsOf(map, o) {
    const out = [];
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) out.push(y * map.w + x);
    return out;
  }
  // 船停着的那几格，和沙滩上占的地方
  const MOORS = { dock: [SLOOP, PLOTS.dock], trawler: [TRAWLER, JETTY, PLOTS.trawler] };
  /** 有船就没鱼，沙滩上那几格螃蟹蛤蜊也不去；没船照旧。 */
  function moor(map, id, on) {
    const at = map.moor[id];
    if (at.on === on) return;
    at.on = on;
    const set = (i, z) => {
      const was = G.ZONE_NAMES[map.zone[i]], now = G.ZONE_NAMES[z];
      if (was !== 'none') map.zoneTiles[was] = map.zoneTiles[was].filter((q) => q !== i);
      map.zone[i] = z;
      if (now !== 'none') map.zoneTiles[now].push(i);
    };
    at.cells.forEach((i, k) => set(i, on ? Z.NONE : at.zone[k]));
  }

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
  /** 一盏灯。inn 为真是小馆屋里的，盖着屋顶时照不出来。 */
  const light = (map, tx, ty, r, dy, inn) => map.lights.push({ x: tx * TILE + 8, y: ty * TILE + 8 + (dy || 0), r, in: !!inn });

  /** 根据当前建筑等级与采集状态重算动态部分。 */
  function refreshInto(map, state) {
    const w = map.w;
    map.blocked.fill(0);
    map.slow.fill(0);
    map.objects = [];
    map.lights = [];
    const b = state.buildings;
    const going = (id) => !!G.Building.site(state, id);              // 正盖着

    // 东山路没修通：山上罩着雾，谁也进不去
    map.fog = b.road ? null : FOG;
    if (map.fog) for (let y = 0; y <= FOG.y; y++) for (let x = FOG.x; x < w; x++) map.blocked[y * w + x] = 1;
    const seen = (t, kind) => (map.fog && t.x >= FOG.x && t.y <= FOG.y ? '' : kind);      // 雾里的树石看得见影子，点不到

    // 树、石头
    for (const t of map.border) add(map, { kind: 'tree', x: t.x, y: t.y, tall: 16, variant: t.variant, border: true });
    const fair = G.Fest.stall(state), spare = [FAIR.x - 1, FAIR.y - 1, FAIR.x + FAIR.w, FAIR.y + FAIR.h];      // 搭台子的地方，石头先挪开
    map.trees.forEach((t, i) => {
      if (M.under(state, t)) return;
      const own = G.Farm.tree(state, i, t);                          // 压在地里的成了树桩，接过枝的结果子，都不归这里砍
      if (own !== 'gone') add(map, { kind: own ? 'fruit' : 'tree', act: own ? '' : seen(t, 'tree'), id: i, item: own, x: t.x, y: t.y, tall: 16, variant: t.variant, depleted: !own && (state.nodes.trees[i] || 0) >= 3 });
    });
    G.Farm.lay(state, (o) => add(map, o), (x, y, r) => light(map, x, y, r));
    G.Bath.lay(state, (o, solid) => add(map, o, solid), (o) => block(map, o), (x, y, r, dy, cool) => { light(map, x, y, r, dy); map.lights[map.lights.length - 1].cool = !!cool; });
    map.rocks.forEach((t, i) => (fair && inRect(t.x, t.y, spare)) || G.Farm.rock(state, t) || M.under(state, t) || add(map, { kind: 'rock', act: seen(t, 'rock'), id: i, x: t.x, y: t.y, tall: 4, variant: t.variant, depleted: (state.nodes.rocks[i] || 0) >= 3 }));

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
    if (b.inn) add(map, { kind: 'stairs', act: 'stairs', x: ox + 5, y: oy, w: 2, h: 1, tall: 20, stage, stands: [{ x: ox + 6, y: oy + 1 }] });
    add(map, { kind: 'sign', act: 'sign', x: SIGN.x, y: SIGN.y, tall: 10 });
    map.restaurant = {
      ox, oy, w: REST.w, h: REST.h, stage, tables,
      door: DOOR, sign: SIGN,
      stoveStand: { x: ox + 1, y: oy + 1 },
      chefStand: { x: ox, y: oy + 1 },
      pickup: [{ x: ox + 3, y: oy + 1 }, { x: ox + 4, y: oy + 1 }],
      queue: [{ x: 23, y: 22 }, { x: 24, y: 23 }, { x: 22, y: 23 }, { x: 25, y: 22 }, { x: 23, y: 24 }],     // 后两位只在渔火时刻用
    };
    light(map, ox + 1, oy, 44, -6, true);                 // 灶火
    if (stage !== 'A') { light(map, ox + 5, oy - 1, 52, 0, true); light(map, ox + 10, oy - 1, 52, 0, true); }
    if (stage === 'C') { light(map, DOOR[0].x - 1, DOOR[0].y, 40, -8, true); light(map, DOOR[1].x + 1, DOOR[1].y, 40, -8, true); }

    TRAPS.slice(0, 1 + b.traps).forEach((t, id) => add(map, Object.assign({ kind: 'trap', act: 'trap', id, tall: 6 }, t)));
    add(map, Object.assign({ kind: 'dock', act: 'boat', tall: 10 }, DOCK));
    add(map, { kind: 'planks', x: DOCK.x, y: BOAT.y, h: 2 }, false);
    if (G.Boat.here(state)) add(map, Object.assign({ kind: 'boat', act: 'boat', tall: 2 }, BOAT));
    const who = G.Side.sight(state);                               // 支线里的人和骆驼，见 story/side.js
    add(map, Object.assign({ kind: 'bench', act: who.bench ? 'chat' : '', id: who.bench === 'sit' ? 'wait' : 'shu', sit: who.bench === 'sit', asleep: who.bench === 'sleep', tall: who.bench ? 14 : 4 }, BENCH));
    if (who.camel) add(map, Object.assign({ kind: 'camel', act: 'chat', id: who.stand ? 1 : 0, tall: 14 }, CAMEL));
    for (const id of Object.keys(PEERS)) {
      const p = PEERS[id];
      if (!who[id]) continue;
      add(map, { kind: 'folk', act: 'chat', id, x: p.x, y: p.y });
      add(map, { kind: 'wares', id, x: p.wares, y: p.y, tall: 4 });
    }
    const night = G.Tale.night;                                    // 他回来那晚的船，停在同一个小湾里
    if (night) add(map, Object.assign({ kind: 'skiff', act: 'skiff', tall: 14, empty: !!night.guest }, BOAT));
    add(map, Object.assign({ kind: 'board', act: 'feast', tall: 12 }, BOARD));

    // 小屋、货郎摊、路灯
    add(map, Object.assign({ kind: 'cottage', act: 'home', tall: 14 }, COTTAGE));
    light(map, COTTAGE.x + 1, COTTAGE.y + 2, 36);
    add(map, Object.assign({ kind: 'stall', act: 'shop', tall: 18 }, STALL));
    light(map, STALL.x + 1, STALL.y, 40, -8);
    if (fair) {
      add(map, Object.assign({ kind: 'fair', act: 'fair', id: G.Fest.today(state) || G.Fest.next(state), ready: fair === 'day', tall: 26 }, FAIR));
      light(map, FAIR.x + 1, FAIR.y + 1, 52, -6);
    }
    const dress = G.Fest.dress(state);
    if (dress) {
      block(map, DECOR.fest);
      light(map, DECOR.fest.x + 1, DECOR.fest.y, 44, -14);
      if (dress !== 'qingming' && dress !== 'dragon') {                  // 这两个节挂的不是灯
        for (let i = 1; i < map.strung.length; i++) for (const u of [0.2, 0.5, 0.8]) light(map, G.lerp(map.strung[i - 1].x, map.strung[i].x, u), G.lerp(map.strung[i - 1].y, map.strung[i].y, u), 34, -8);
      }
    }
    if (G.Year.look(state)) block(map, DECOR.season);
    for (const l of LANTERNS) { add(map, { kind: 'lantern', x: l.x, y: l.y, tall: 18 }); light(map, l.x, l.y, 56, -12); }

    // 村口的门楼，东山路口的落石
    add(map, Object.assign({ kind: 'cliff' }, CLIFF));
    for (const y of [GATE.y, GATE.y + GATE.h - 1]) block(map, { x: GATE.x, y, w: GATE.w, h: 1 });
    add(map, Object.assign({ kind: 'gate' }, GATE), false);         // 画在 view/works.js：人走到底下要变透明
    light(map, GATE.x - 1, GATE.y + 1, 48); light(map, GATE.x + 3, GATE.y + 1, 48);
    add(map, Object.assign({ kind: 'station', act: 'station', tall: 12, stands: [{ x: STATION.x + 1, y: STATION.y + STATION.h }, { x: STATION.x + 2, y: STATION.y + STATION.h }] }, STATION));
    light(map, STATION.x + 1, STATION.y + STATION.h - 1, 48);
    if (map.fog) add(map, Object.assign({ kind: 'slide', act: 'build', id: 'road', tall: 14, building: going('road') }, SLIDE));

    // 海湾大集：没开张只有一块牌子；开了张，牌坊底下走人，摊子一级一级多起来
    const fairing = going('bazaar');
    if (b.bazaar || fairing) {
      add(map, Object.assign({ kind: 'arch', act: 'build', id: 'bazaar', level: b.bazaar, building: fairing, tall: 26 }, ARCH), false);      // 画在 ui/bazaar.js：人走到底下要变透明
      for (const x of [ARCH.x, ARCH.x + ARCH.w - 1]) block(map, { x, y: ARCH.y, w: 1, h: 1 });
      light(map, ARCH.x, ARCH.y, 44, -14); light(map, ARCH.x + 3, ARCH.y, 44, -14);
    } else add(map, Object.assign({ kind: 'post', act: 'build', id: 'bazaar', level: 0, tall: 14 }, POST));
    for (const id of Object.keys(MARTS)) {
      if (b.bazaar < G.STALLS[id].lv) continue;
      const o = MARTS[id], south = o.y + o.h, mid = o.x + (o.w >> 1), stands = [{ x: mid, y: south }];
      if (o.w > 3) stands.push({ x: mid - 1, y: south });
      if (o.tall < 12) for (const p of stands.slice()) stands.push({ x: p.x, y: o.y - 1 });      // 矮的摊子从背后也够得着
      add(map, Object.assign({ kind: 'mart', act: 'bazaar', id, stands }, o));
      light(map, mid, south - 1, id === 'stage' ? 72 : id === 'sky' ? 90 : 44, id === 'sky' ? -48 : -10);
    }

    // 建筑地块：空地、施工中、已建成都占格
    for (const id of Object.keys(PLOTS)) {
      const p = PLOTS[id];
      const level = b[id] || 0;
      if (LATE[id] && !level && !going(id) && !G.Building.known(state, id)) continue;
      // 空地是平的；盖起来（或搭着脚手架）以后，上半截也算点得到
      const raised = level > 0 || going(id);
      const tall = id === 'pier' ? 6 : !raised ? 0 : id === 'garden' ? 6 : LATE[id] || 14;
      add(map, { kind: 'plot', act: 'build', id, x: p.x, y: p.y, w: p.w, h: p.h, stands: p.stands, level, building: going(id), tall });
      if (!level) continue;
      if (G.HOUSE_IDS.includes(id)) light(map, p.x + 1, p.y + 2, 34);
      else if (id === 'workshop' || id === 'storage' || LATE[id]) light(map, p.x + 1, p.y + p.h - 1, 30);
    }

    // 船坞跟前停着的船；造好以前，那儿就是一片浅水
    moor(map, 'dock', b.dock > 0);
    if (b.dock) {
      add(map, Object.assign({ kind: 'sloop', act: 'build', id: 'dock', level: b.dock, tall: 34 }, SLOOP));
      light(map, SLOOP.x + 2, SLOOP.y, 34, -6);
    }
    // 雇人开的渔船：一道栈桥，船在的时候横在桥头。停船的水面一直占着，免得船回来压着人
    moor(map, 'trawler', b.trawler > 0);
    for (const i of cellsOf(map, JETTY)) map.deck[i] = b.trawler > 0 ? 4 : 0;
    if (b.trawler) {
      block(map, TRAWLER);
      add(map, Object.assign({ kind: 'jetty', level: b.trawler }, JETTY), false);
      if (G.Crew.phase(state).st === 'moor') { add(map, Object.assign({ kind: 'trawler', act: 'build', id: 'trawler', level: b.trawler, tall: 40 }, TRAWLER)); light(map, TRAWLER.x, TRAWLER.y, 34, -2); }      // 船头挂着灯
      light(map, JETTY.x, JETTY.y + JETTY.h - 1, 40, -14);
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
