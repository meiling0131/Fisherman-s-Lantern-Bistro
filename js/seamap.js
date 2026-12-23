// 外海的海图：六盏渔火在哪、哪儿有礁石、哪儿是岸、雾罩到哪儿。村子嵌在海图最上头。规则在 sea.js，画在 art/sea.js。不依赖 DOM。
// 坐标的单位都是格（可以是小数）；n 是听过了几盏灯的故事，听得越多，雾退得越远。
(function (G) {
  'use strict';

  const TILE = G.TILE, T = G.T;
  const M = (G.SeaMap = {});
  const W = (M.W = 216), H = (M.H = 200);
  const HOME = (M.HOME = { x: 70, y: -10 });                  // 村子的 (0, 0) 在海图的哪儿
  const START = (M.START = { x: 108.5, y: 24 });              // 船从船坞开出来的地方
  // r 是上下多宽，wide 是左右比上下长几倍：船长、塔座宽
  const LIGHTS = (M.LIGHTS = [
    { id: 'zheng', x: 84.5, y: 58, r: 1.1, wide: 1.8 },       // 近海
    { id: 'luo', x: 146.5, y: 78, r: 1.1, wide: 1.5 },        // 珠湾
    { id: 'qian', x: 94.5, y: 111, r: 1.9, wide: 2.3 },       // 外锚地
    { id: 'mo', x: 160.5, y: 119, r: 1.2, wide: 1.6 },        // 雾里
    { id: 'cai', x: 46.5, y: 131, r: 1.6, wide: 1.7 },        // 乱礁
    { id: 'feng', x: 114.5, y: 184, r: 2.4, wide: 1.4 },      // 石头塔
  ]);
  M.light = (id) => LIGHTS.find((l) => l.id === id);
  /** 离这盏灯的船（塔）有多远：0 是船边，里头是负的。 */
  M.off = (l, x, y) => Math.hypot((x - l.x) / l.wide, y - l.y) - l.r;

  // ---------- 礁石 ----------

  // 围着哪盏灯、撒几块、离灯几格到几格、种子
  const REEFS = [['luo', 13, 6, 23, 3], ['qian', 4, 12, 24, 7], ['mo', 10, 7, 23, 11], ['cai', 34, 6, 23.5, 19], ['feng', 12, 7, 24, 29]];
  const LONE = 26;                                            // 别处零零散散再撒几块
  const GAP = 1.6;                                            // 两块之间的缝：小船过得去
  const CLEAR = [[92, 0, 125, 67], [107, 166, 116, 177]];     // 家门口、塔跟前的水道是干净的
  M.ROCKS = (() => {
    const out = [];
    const put = (x, y, r, v) => {
      if (x < 12 || x > W - 12 || y < 46 || y > H - 9) return false;
      if (CLEAR.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) return false;
      if (LIGHTS.some((l) => Math.hypot(x - l.x, y - l.y) < r + l.r * l.wide + 2 || (Math.abs(x - l.x) < r + 3 && y < l.y && y > l.y - 9))) return false;      // 灯的北边留条路
      if (Math.hypot(x - LIGHTS[0].x, y - LIGHTS[0].y) < 17) return false;                 // 头一盏边上开阔
      if (out.some((q) => Math.hypot(x - q.x, y - q.y) < r + q.r + GAP)) return false;
      out.push({ x, y, r, v });
      return true;
    };
    for (const [id, n, from, to, salt] of REEFS) {
      const l = M.light(id);
      for (let k = 0, got = 0; got < n && k < 900; k++) {
        const a = G.hash2(k * 3 + salt, 17) * 6.283, d = G.lerp(from, to, Math.sqrt(G.hash2(k * 5 + salt, 31))), q = G.hash2(k * 7 + salt, 53);
        if (put(l.x + Math.cos(a) * d, l.y + Math.sin(a) * d, 0.8 + q * 0.95, Math.floor(q * 997) % 4)) got++;
      }
    }
    for (let k = 0, got = 0; got < LONE && k < 900; k++) {
      const q = G.hash2(k * 7 + 5, 71);
      if (put(16 + G.hash2(k * 3 + 1, 91) * (W - 32), 50 + G.hash2(k * 5 + 2, 97) * (H - 62), 0.8 + q * 0.8, Math.floor(q * 997) % 4)) got++;
    }
    return out;
  })();

  // ---------- 雾 ----------

  const REACH = [56, 79, 101, 117, 140, 176, 260];            // 听过 n 盏灯的故事，离家多远以内没有雾
  const BUBBLE = 14, EDGE = 6;                                // 下一盏灯周围总是看得见的；海图边上一圈总有雾
  /** 村子两边的岸也罩着雾：这一列罩到第几行。 */
  const shore = (x) => { const d = Math.max(HOME.x + 3 - x, x - (HOME.x + G.MAP_W - 3)); return d <= 0 ? -99 : Math.min(34, 20 + d * 1.2); };
  /** 这儿在雾里多深（格）；雾外头是 0。 */
  M.mist = (n, x, y) => {
    const far = Math.hypot(x - START.x, y - START.y) - REACH[n], l = LIGHTS[n];
    return Math.max(0, l ? Math.min(far, Math.hypot(x - l.x, y - l.y) - BUBBLE) : far, EDGE - x, x - (W - EDGE), y - (H - EDGE), shore(x) - y);
  };

  // ---------- 岸 ----------

  const SHORE = 31;                                           // 村子的地图以外，这一行往下是海
  /** 海图上这一点是不是岸（码头也算）。village 是村里的地图。 */
  M.dry = (village, x, y) => {
    const vx = Math.floor(x - HOME.x), vy = Math.floor(y - HOME.y);
    if (vy >= village.h) return false;
    if (vx < 0 || vx >= village.w || vy < 0) return vy < SHORE;
    const i = vy * village.w + vx;
    return village.deck[i] > 0 || (village.terrain[i] !== T.SHALLOW && village.terrain[i] !== T.DEEP);
  };

  // ---------- 给寻路用的地图 ----------

  const HULL = 0.9, BANK = 1;                                 // 自动开的时候，离礁石、离岸至少留这么宽
  /** 海图做成一张和村子一样格式的地图：blocked 是船不去的地方。deck 全是 1，表示都走得。 */
  M.build = (village, n) => {
    const size = W * H, layer = (v) => new Uint8Array(size).fill(v || 0);
    const map = {
      town: 'sea', w: W, h: H, terrain: layer(T.DEEP), zone: layer(), deck: layer(1), blocked: layer(), slow: layer(), slick: layer(), hot: layer(), far: layer(),
      objects: [], lights: [], zoneTiles: {}, plots: {}, border: [], trees: [], rocks: [], restaurant: G.TownMap.NOWHERE, pier: { x: -99, reach: 0, level: 0 },
      decor: {}, strung: [], spots: { start: START, wander: [], spawn: [START] }, village,
    };
    for (const name of G.ZONE_NAMES) if (name !== 'none') map.zoneTiles[name] = [];
    for (const o of village.lights) map.lights.push(Object.assign({}, o, { x: o.x + HOME.x * TILE, y: o.y + HOME.y * TILE }));      // 从海上看得见岸上的灯
    M.chart(map, n);
    return map;
  };
  /** 雾退开以后重新算一遍哪儿走得。 */
  M.chart = (map, n) => {
    const b = map.blocked, v = map.village;
    map.n = n;
    b.fill(0);
    const stamp = (x, y, rx, ry, hit) => {
      for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) if (i >= 0 && j >= 0 && i < W && j < H && hit(i + 0.5, j + 0.5)) b[j * W + i] = 1;
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (M.mist(n, x + 0.5, y + 0.5) > 1) b[y * W + x] = 1;
    for (let y = 0; y < v.h + HOME.y; y++) {
      for (let x = HOME.x; x < HOME.x + v.w; x++) {
        if (M.dry(v, x, y) || M.dry(v, x - BANK, y) || M.dry(v, x + BANK, y) || M.dry(v, x, y - BANK) || M.dry(v, x, y + BANK)) b[y * W + x] = 1;
      }
    }
    for (const r of M.ROCKS) stamp(r.x, r.y, r.r + HULL, r.r + HULL, (x, y) => Math.hypot(x - r.x, y - r.y) < r.r + HULL);
    for (const l of LIGHTS) stamp(l.x, l.y, (l.r + HULL) * l.wide, l.r + HULL, (x, y) => M.off(l, x, y) < HULL);
  };
  /** 这一点船能待着吗：不在雾里、岸上、礁石上、别人船上，四周还留出 pad 格。 */
  M.open = (map, x, y, pad) => {
    const m = pad || 0;
    if (M.mist(map.n, x, y) > 0) return false;
    for (const [dx, dy] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) if (M.dry(map.village, x + dx, y + dy)) return false;
    return M.ROCKS.every((r) => Math.hypot(x - r.x, y - r.y) > r.r + m) && LIGHTS.every((l) => M.off(l, x, y) > m);
  };
})(globalThis.G = globalThis.G || {});
