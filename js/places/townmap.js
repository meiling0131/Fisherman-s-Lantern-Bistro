// 邻镇的地图：月牙镇（大漠）和云顶镇（雪岭），各一张 34×24 格，和村子的地图同一种结构，寻路、抓鱼、画面照用。不依赖 DOM。
// 地形直接画成字，一个字一格；房子、人、小东西在 THINGS 里。最上面四行、最下面三行是远景，走不进去，顶栏和按钮挡住的也只是风景。
(function (G) {
  'use strict';

  const TILE = G.TILE, T = G.T, Z = G.Z;
  const M = (G.TownMap = {});

  // ^ 远景 . 地面 : 路 ~ 浅水 w 深水 i 冰面 s 温泉 r 石头 p 树
  const ROWS = {
    sand: [
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^p............................p..^',
      '^...............................p^',
      '^................................^',
      '^...::::::::::::::::::::::::::...^',
      'p..:::::::::::::::::::::::::::...^',
      '...:::..........:::.........:::..p',
      '::::::..........:::..........::..^',
      '::::::......p.........p......::..^',
      '...:::.......~.......~.......::..^',
      '^..:::......~~~.....~~~......::..^',
      '^...::.....p~~ww...ww~~p.....::..^',
      '^...........~~wwwwwww~~.....:::..^',
      '^p...........~~wwwww~~...........^',
      '^.............~~~~~~~...........p^',
      '^...............~~~..............^',
      '^p............p........p.........^',
      '^...............................p^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
    ],
    snow: [
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^.p.......p.............p......p.^',
      '^................................^',
      '^................................^',
      '^...:::::::::::::::::::::::::....^',
      '^..::::::::::::::::::::::::::...p^',
      '...:::...........::........::....^',
      '::::::...........::........::...p^',
      '::::::...iiiiii..::........::....^',
      '...::..iiiiiiiii.::....rr..::..p.^',
      '^......iiiiiiiiii.:....rssssr....^',
      '^.....iiiwwwwwiii.....rssssssr...^',
      '^....iiiwwwwwwwii.....rssssssr..p^',
      '^....iiiwwwwwwwii.....rssssssr...^',
      '^....iiiiwwwwwiii......ssssss..p.^',
      '^.....iiiiiiiiii..p...rrrrrr.....^',
      '^......iiiiiii.......p......p....^',
      '^...p..........................p.^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
    ],
  };

  // 房子、摊子、人。folk 的 id 对着 G.TOWNS 里的镇民；flat 的贴着地，不挡路
  const at = (...list) => list.map(([x, y]) => ({ x, y }));
  const THINGS = {
    sand: [
      { kind: 'adobe', x: 4, y: 4, w: 5, h: 3, tall: 30, v: 0 },
      { kind: 'oven', act: 'master', x: 11, y: 5, w: 4, h: 2, tall: 24, stands: at([12, 7], [13, 7]) },
      { kind: 'bazaar', act: 'market', x: 18, y: 5, w: 5, h: 2, tall: 24, stands: at([20, 7], [19, 7], [21, 7]) },
      { kind: 'branch', act: 'branch', x: 25, y: 4, w: 4, h: 3, tall: 34, stands: at([26, 7], [27, 7]) },      // 空铺子，盘下来就是分店，见 shop/flavor.js
      { kind: 'cart', act: 'cart', x: 1, y: 12, w: 2, h: 2, tall: 12, stands: at([3, 12], [3, 13]) },
      { kind: 'pavilion', x: 15, y: 11, w: 5, h: 2, tall: 44 },
      { kind: 'camel', act: 'camel', id: 0, x: 8, y: 15, w: 2, h: 1, tall: 14, stands: at([8, 16], [9, 16], [8, 14]) },
      { kind: 'camel', act: 'camel', id: 1, x: 9, y: 18, w: 2, h: 1, tall: 14, stands: at([9, 17], [10, 17], [9, 19]) },
      { kind: 'melons', x: 25, y: 9, w: 2, h: 1, tall: 6 },
      { kind: 'rugs', x: 25, y: 12, w: 3, h: 1, tall: 16 },
      { kind: 'naan', x: 10, y: 9, w: 2, h: 1, tall: 8 },
      { kind: 'tent', x: 25, y: 17, w: 4, h: 2, tall: 22, v: 0 },
      { kind: 'track', act: 'race', id: 'camel', x: 21, y: 17, w: 3, h: 1, tall: 24, stands: at([22, 18], [21, 18]) },      // 赛骆驼的起点
      { kind: 'tent', x: 4, y: 18, w: 3, h: 2, tall: 20, v: 1 },
      { kind: 'jars', x: 9, y: 6, w: 1, h: 1, tall: 4 },
      { kind: 'folk', act: 'folk', id: 'sha', x: 7, y: 14 },
      { kind: 'folk', act: 'folk', id: 'niu', x: 24, y: 9 },
      { kind: 'folk', act: 'folk', id: 'yun', x: 26, y: 13 },
      { kind: 'folk', act: 'folk', id: 'shi', x: 9, y: 9 },
      { kind: 'folk', act: 'folk', id: 'yue', x: 17, y: 13 },
    ],
    snow: [
      { kind: 'cabin', x: 4, y: 4, w: 5, h: 3, tall: 34, v: 0 },
      { kind: 'smokery', act: 'master', x: 12, y: 5, w: 4, h: 2, tall: 26, stands: at([13, 7], [14, 7]) },
      { kind: 'bazaar', act: 'market', x: 18, y: 5, w: 5, h: 2, tall: 24, stands: at([20, 7], [19, 7], [21, 7]) },
      { kind: 'branch', act: 'branch', x: 25, y: 4, w: 5, h: 3, tall: 34, stands: at([27, 7], [26, 7]) },
      { kind: 'cart', act: 'cart', x: 1, y: 12, w: 2, h: 2, tall: 12, stands: at([3, 12], [3, 13]) },
      { kind: 'iceblocks', x: 14, y: 10, w: 2, h: 1, tall: 8 },
      { kind: 'snowman', x: 8, y: 10, w: 1, h: 1, tall: 12 },
      { kind: 'bush', x: 20, y: 10, w: 1, h: 1, tall: 6 },
      { kind: 'bush', x: 22, y: 10, w: 1, h: 1, tall: 6 },
      { kind: 'bush', x: 23, y: 11, w: 1, h: 1, tall: 6 },
      { kind: 'sled', act: 'race', id: 'sled', x: 1, y: 16, w: 3, h: 1, tall: 8, stands: at([4, 16], [3, 17], [2, 17]) },      // 北叔的雪橇，借来滑一趟
      { kind: 'logs', x: 11, y: 6, w: 1, h: 1, tall: 6 },
      { kind: 'folk', act: 'folk', id: 'shan', x: 16, y: 10 },
      { kind: 'folk', act: 'folk', id: 'xue', x: 7, y: 10 },
      { kind: 'folk', act: 'folk', id: 'ji', x: 21, y: 11 },
      { kind: 'folk', act: 'folk', id: 'po', x: 20, y: 15 },
      { kind: 'folk', act: 'folk', id: 'bei', x: 3, y: 15 },
    ],
  };
  const VISITS = { sand: [{ id: 'man', x: 15, y: 6 }], snow: [{ id: 'ling', x: 17, y: 6 }] };      // 支线讲到了才在：小满在他娘的灶边，阿岭在他爹旁边，见 story/side.js
  const START = { x: 3, y: 11 };
  const POOL = { x: 25, y: 16 };                 // 温泉里站的地方
  const POSTS = [[10, 6], [16, 6], [24, 6]];     // 大路边的灯柱
  // 过节：空地上摆一件，彩串沿着房檐、棚檐拉过去（绳子拐弯的地方，像素）
  const FEST = { sand: { x: 6, y: 10, w: 3, h: 1 }, snow: { x: 10, y: 10, w: 3, h: 1 } };
  const STRUNG = {
    sand: [[146, 50], [176, 57], [241, 57], [287, 58], [369, 58], [402, 50]],
    snow: [[147, 74], [191, 68], [257, 68], [287, 69], [369, 69], [399, 74]],
  };
  const WANDER = {
    sand: [[6, 8], [14, 8], [22, 8], [28, 8], [29, 13], [4, 11], [17, 10], [10, 12]],
    snow: [[6, 8], [14, 8], [22, 8], [27, 8], [27, 11], [4, 11], [17, 11], [18, 9]],
  };
  // 灯：格子、多亮、往上挪几个像素
  const LIGHTS = {
    sand: [[6, 7, 40, -6], [13, 6, 52, -6], [20, 6, 56, -10], [27, 7, 40, -6], [2, 12, 40, -6], [17, 12, 60, -20], [26, 18, 44, -4], [5, 19, 36, -4], [11, 9, 40, 0]],
    snow: [[6, 7, 40, -6], [14, 6, 52, -6], [20, 6, 56, -10], [27, 7, 40, -6], [2, 12, 40, -6], [15, 10, 30, 0], [25, 15, 60, 0], [21, 15, 34, -8]],
  };
  // 村里的模块要问的那些，镇上都没有：一座远在天边的小馆，谁也够不着
  const NOWHERE = { ox: -99, oy: -99, w: 0, h: 0, stage: 'A', tables: [], door: [{ x: -99, y: -99 }, { x: -98, y: -99 }], sign: { x: -99, y: -99 }, stoveStand: { x: -99, y: -99 }, chefStand: { x: -99, y: -99 }, pickup: [], queue: [] };

  M.NOWHERE = NOWHERE;
  M.IDS = Object.keys(ROWS);
  /** state 给了就照那一天打扮。 */
  M.build = (id, state) => {
    const rows = ROWS[id], h = rows.length, w = rows[0].length, layer = () => new Uint8Array(w * h);
    const map = {
      town: id, w, h, terrain: layer(), zone: layer(), deck: layer(), blocked: layer(), slow: layer(),
      slick: layer(),                            // 冰面：走上去滑得快
      hot: layer(),                              // 温泉
      far: layer(),                              // 远景
      objects: [], lights: [], zoneTiles: {},
      plots: {}, border: [], trees: [], rocks: [], restaurant: NOWHERE, pier: { x: -99, reach: 0, level: 0 },
      decor: { fest: FEST[id] },
      strung: STRUNG[id].map(([px, py]) => ({ px, py })),
      spots: { start: START, pool: id === 'snow' ? POOL : null, wander: WANDER[id].map(([x, y]) => ({ x, y })), spawn: [START] },
    };
    const zone = Z[G.FISH[G.TOWNS[id].fish].zones[0].toUpperCase()];
    const add = (o) => {
      o.w = o.w || 1; o.h = o.h || 1;
      if (!o.flat) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) map.blocked[y * w + x] = 1;
      map.objects.push(o);
    };
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      const i = y * w + x;
      if (c === ':') map.terrain[i] = T.DIRT;
      else if (c === '~') { map.terrain[i] = T.SHALLOW; map.zone[i] = zone; }
      else if (c === 'w') { map.terrain[i] = T.DEEP; map.zone[i] = zone; }
      else if (c === 's') { map.terrain[i] = T.SHALLOW; map.hot[i] = 1; }
      else if (c === 'i') map.slick[i] = 1;
      else if (c === '^') { map.far[i] = 1; map.blocked[i] = 1; }
      else if (c === 'p') add({ kind: id === 'sand' ? 'palm' : 'pine', x, y, tall: 26, v: Math.floor(G.hash2(x * 3, y * 5) * 3) });
      else if (c === 'r') add({ kind: 'boulder', x, y, tall: 2, v: Math.floor(G.hash2(x, y) * 3) });
    }));
    for (const t of THINGS[id]) add(Object.assign({}, t, t.act === 'branch' ? { open: !!(state && state.branch[id]) } : {}));
    for (const t of state ? VISITS[id].filter((q) => G.Side.sight(state)[q.id]) : []) add(Object.assign({ kind: 'folk', act: 'chat' }, t));
    for (const [x, y] of POSTS) add({ kind: 'post', x, y, tall: 18 });
    for (const [x, y, r, dy] of LIGHTS[id]) map.lights.push({ x: x * TILE + 8, y: y * TILE + 8 + dy, r, in: false });
    for (const [x, y] of POSTS) map.lights.push({ x: x * TILE + 8, y: y * TILE - 6, r: 46, in: false });
    const dress = state ? G.Fest.dress(state) : '', f = FEST[id];
    if (dress) {
      for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) map.blocked[y * w + x] = 1;
      map.lights.push({ x: (f.x + f.w / 2) * TILE, y: f.y * TILE - 6, r: 44, in: false });
      if (dress !== 'qingming' && dress !== 'dragon') for (let i = 1; i < STRUNG[id].length; i++) { const [a, b] = [STRUNG[id][i - 1], STRUNG[id][i]]; map.lights.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 12, r: 34, in: false }); }      // 这两个节挂的不是灯
    }
    for (const name of G.ZONE_NAMES) if (name !== 'none') map.zoneTiles[name] = [];
    for (let i = 0; i < w * h; i++) if (map.zone[i]) map.zoneTiles[G.ZONE_NAMES[map.zone[i]]].push(i);
    return map;
  };
})(globalThis.G = globalThis.G || {});
