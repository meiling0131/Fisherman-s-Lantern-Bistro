// 竹溪外头的画：天边的石头山，一道一道的茶山，竹海和当中那条溪，竹林里的地，蜂场的花。会动的那一层（雾、水流、蜂、萤火虫）在 art/groveair.js。
// 镇子本身在 art/grove.js，熊猫在 art/grovepanda.js，人、图标、家具在 art/groveicons.js。规则和地图在 places/grove*.js。
(function (G) {
  'use strict';

  const ID = 'grove', Px = G.Px, C = G.Color, A = G.TownArt, V = G.OutingArt, TILE = G.TILE;
  const memo = Px.memo(), { hash2, clamp } = G, { hex2rgb, mix } = C, ink = (list) => list.map(hex2rgb);
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 四季 ----------
  // leaf 竹叶从暗到亮；culm 竹竿 [暗, 本, 亮, 节]；tea 茶树 [缝, 暗, 本, 亮, 尖]；soil 坎上的土 [暗, 本, 亮]；sky 天从上到下；hill 天边的山从远到近；haze 山脚的雾；cap 叶子上压着的雪
  const SEASON = {
    spring: { leaf: ['#2f6b45', '#43904b', '#69b453', '#9bd467', '#d2f09a'], culm: ['#55903f', '#86bf50', '#bde07c', '#e4f3b0'], tea: ['#2f5a3c', '#3f7f40', '#62a846', '#93cf55', '#cbee86'], soil: ['#8f7a4e', '#b59d68', '#d8c68e'], sky: ['#8cc8d6', '#b4dedd', '#dbf0e2', '#f6f5e2'], hill: ['#b4d6d6', '#93c4b8', '#74ae92', '#548f68'], haze: '#eef7ec' },
    summer: { leaf: ['#1f5638', '#327a42', '#4f9d49', '#7fc258', '#b6e07c'], culm: ['#44803a', '#6fab46', '#a4d068', '#d2eb9c'], tea: ['#244c34', '#316d3a', '#4a9140', '#74b84b', '#a6dc6e'], soil: ['#84704a', '#a98f5e', '#cdb984'], sky: ['#62b2d8', '#96d2e6', '#cbecee', '#f2f8e6'], hill: ['#a2d0da', '#7db8b4', '#5a9f88', '#3c7d58'], haze: '#e6f4ee' },
    autumn: { leaf: ['#4e6a32', '#71893a', '#9da644', '#c9c657', '#efe690'], culm: ['#8a8a34', '#bcae44', '#e0cf6c', '#f6eba8'], tea: ['#31523a', '#446f3e', '#638c44', '#8aac52', '#c2d07c'], soil: ['#8f6f46', '#b8935c', '#dcbd84'], sky: ['#86bcd8', '#b8dbe2', '#e6ecd8', '#fbeecb'], hill: ['#c0d2d2', '#a6bfa8', '#93a878', '#7a8a4c'], haze: '#f6f1dc' },
    snow: { leaf: ['#2f5a4a', '#457a5c', '#649a72', '#8fbd92', '#bfdcc0'], culm: ['#5a8250', '#86ab66', '#b4cd90', '#dcebc4'], tea: ['#38584e', '#4b7760', '#6a9676', '#dfeaf2', '#ffffff'], soil: ['#98a4ac', '#c6d2da', '#eef4f8'], sky: ['#a2bccc', '#c2d5de', '#dfe9ec', '#f4f5f0'], hill: ['#cfdde6', '#b6cbd6', '#9cb8c2', '#87a8aa'], haze: '#f3f7f8', cap: ['#ffffff', '#d8e6f0'] },
  };
  const q4 = (look) => SEASON[look] || SEASON.summer;
  /** 一条弯弯的线，0 到 1 之间，cell 是多宽一个弯。 */
  const sway = (x, cell, seed) => { const i = Math.floor(x / cell), k = x / cell - i, a = hash2(i, seed); return a + (hash2(i + 1, seed) - a) * k * k * (3 - 2 * k); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], grain = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

  // ---------- 竹子 ----------
  const SPRIG = [[[-4, 3], [-1, 5], [3, 3]], [[-3, 4], [1, 5], [4, 2]], [[-5, 1], [-2, 4], [2, 4]], [[-2, 5], [2, 4], [5, 1]]];      // 几笔撇出来的「个」字
  /**
   * 一根竹子：从 (x, y) 往上 h 像素，梢头往 lean 那边弯；tip 是梢头落在几成高（一般 0.9，压着雪的一半都不到）。
   * thick 竿子多粗，from 从几成高起长叶子，n 多少撮叶子；tone 整根往暗、往亮里挪几档。
   */
  function cane(b, x, y, h, lean, o, q, seed) {
    const { tip = 0.86, thick = 2, from = 0.2, n = 16, tone = 0, wide = 7 } = o, X = (t) => x + lean * t * t, Y = (t) => y - h * (2.1 * t * (1 - t) + tip * t * t), col = (i, t) => q.leaf[clamp(i + tone + (t > 0.7 ? 1 : t < 0.4 ? -1 : 0), 0, 4)];
    const at = (i, t, r, up) => [Math.round(X(t) + (hash2(i, seed) - 0.5) * 2 * r), Math.round(Y(t) + (hash2(i, seed + 7) - 0.4) * r * 0.5 - up), SPRIG[Math.floor(hash2(i, seed + 3) * 4)]];
    const span = (t) => 1.5 + wide * Math.sin(Math.PI * clamp((t - from) / (1.16 - from), 0, 1));
    for (let i = 0; i < n; i++) { const t = from + (1 - from) * (i + 0.5) / n, [px, py, list] = at(i, t, span(t) + 1, 0); list.forEach(([dx, dy]) => b.line(px, py, px + dx, py + dy, col(i % 3 ? 0 : 1, 0.6))); }
    let was = null;
    for (let i = 0, m = Math.ceil(h * 2.6); i <= m; i++) {                              // 竿子：一节一节的，左边亮
      const t = i / m, px = Math.round(X(t) - thick / 2), py = Math.round(Y(t)), w = Math.max(1, Math.round(thick * (1 - t * 0.6))), node = (y - py) % 10;
      if (was === py) continue;
      was = py;
      b.r(px, py, w, 1, node === 9 ? q.culm[3] : node === 0 ? q.culm[0] : q.culm[1]);
      if (w > 1 && node && node < 9) { b.p(px, py, q.culm[2]); if (w > 2) b.p(px + w - 1, py, q.culm[0]); }
    }
    for (let i = 0; i < n; i++) {
      const t = from + (1 - from) * (i + 0.2) / n, [px, py, list] = at(i + 40, t, span(t) * 0.8, 1.5), up = hash2(i, seed + 5);
      list.forEach(([dx, dy], k) => b.line(px, py, px + dx, py + dy, col(up > 0.6 && k < 2 ? 3 : k === 2 ? 1 : 2, t)));
      if (up > 0.8 && t > 0.6) b.p(px, py, col(4, t));
      if (q.cap && up > (o.shook ? 0.86 : 0.3)) b.r(px - 2, py - 1, 4, 1, q.cap[0]).r(px - 1, py - 2, 2, 1, q.cap[0]).p(px + 2, py, q.cap[1]);
    }
  }
  /** 竹海里的一丛，印章似的，一丛挨一丛往地上盖。h 多高，v 换个样子，tone 明暗。脚挨在一处，梢头散开来。 */
  const clump = (look, h, v, tone) => memo(`clump:${look}:${h}:${v}:${tone}`, () => {
    const q = q4(look), wide = Math.round(20 + h * 0.56), b = Px.brush(wide, h + 8), m = wide / 2, base = h + 7, tall = h > 30, k = wide / 2 - 9, deep = { ...q, leaf: q.leaf.map((c) => mix(c, q.cap ? '#a8c0cc' : '#4f8a78', 0.1)), culm: q.culm.map((c) => mix(c, q.leaf[0], 0.16)) };
    const list = tall ? [[-3, 0.86, -0.9], [8, 0.8, 0.7], [-9, 0.7, -0.5], [3, 1, v % 2 ? 0.4 : -0.35]] : [[-2, 0.8, -0.9], [3, 0.86, 0.9], [0, 1, v % 2 ? 0.3 : -0.3]];
    list.forEach(([dx, tl, lean], i) => cane(b, m + dx, base - (i % 2), (h + 1) * tl, lean * k, { thick: tall ? 2 : 1, from: tall ? 0.3 : 0.08, wide: 3 + h * 0.07, n: Math.round(5 + h * tl * 0.2), tone }, deep, v * 13 + i * 5 + h));
    return b.c;
  });

  // ---------- 地图上哪儿是坡、哪儿是溪谷 ----------
  const rows = () => memo('rows', () => G.TOWNS[ID].map.rows);
  const hard = (x, y) => { const r = rows()[clamp(y >> 4, 0, 47)]; return r[clamp(x >> 4, 0, 63)] === '#'; };
  /** 走不上去的地方，边上揉歪了的。 */
  const steep = (x, y) => hard(Math.round(x + 5 * sway(y, 11, 3) - 2.5), Math.round(y + 4 * sway(x, 13, 5) - 2));

  // ---------- 溪谷里那条水 ----------
  // 竹筏走的那条水道，外加末了的一潭。flow(x, y) 之后 f.d 是离岸往水里多远（岸上是负的），f.s 是从码头起走了多远，f.u 是偏左偏右多少
  const POOL = { x: 440, y: 634, rx: 104, ry: 35 }, GO = 8, f = { d: -99, s: 0, u: 0 };
  const course = () => memo('course', () => {
    const L = G.Outing.trail('raft'), pts = [], cells = {};
    for (let s = 0; s <= L.len; s += GO) pts.push(Object.assign({ s, half: 34 + 3 * Math.sin(s / 41) + 2 * Math.sin(s / 17) + 16 * clamp(1 - s / 44, 0, 1) }, L.at(s)));
    return { L, pts, near: (x, y) => { const cx = x >> 5, cy = y >> 5, k = cx * 64 + cy; return cells[k] || (cells[k] = pts.filter((p) => Math.hypot(p.x - cx * 32 - 16, p.y - cy * 32 - 16) < 78)); } };
  });
  function flow(x, y) {
    let best = null, far = 1e9;
    f.d = -99;
    if (y < 344) return f;
    for (const p of course().near(x, y)) { const dx = x - p.x, dy = y - p.y, r = dx * dx + dy * dy; if (r < far) { far = r; best = p; } }
    if (best && y < 668) { const dx = x - best.x, dy = y - best.y; f.u = dx * best.nx + dy * best.ny; f.s = best.s + dx * best.tx + dy * best.ty; f.d = best.half - Math.sqrt(far); }
    const px = (x - POOL.x) / POOL.rx, py = (y - POOL.y) / POOL.ry, d = (1 - Math.sqrt(px * px + py * py)) * 40 + 5 * sway(x, 19, 91) - 2.5;
    if (d > f.d) { f.d = d; if (!best) { f.s = 0; f.u = 0; } }
    if (y > 650) { const g = 9 - Math.abs(x - DRAIN - 4 * Math.sin(y / 13)); if (g > f.d) f.d = g; }      // 潭里的水从这儿流出去
    return f;
  }
  const DRAIN = 366;
  const wet = (x, y) => flow(x, y).d;
  const WATER = { spring: ['#c9f4ea', '#92dfd8', '#62c4c8', '#3fa6b4', '#2f8ca2'], summer: ['#c2f2ee', '#84d8d8', '#54bcc8', '#3399b2', '#24809e'], autumn: ['#cdf0e6', '#94d8d0', '#66bcc0', '#45a0ac', '#348498'], snow: ['#d8f0f2', '#a8d8de', '#7cbccb', '#5a9fb6', '#4687a2'] };
  const STONES = ink(['#7f9a90', '#a9b8a2', '#cfd0b4', '#8f9c98', '#b8a88c']);
  /** 水底的石头：一格里一块，圆圆的，上头亮一点。 */
  function pebble(x, y) {
    const cy = Math.floor(y / 5), off = cy % 2 ? 4 : 0, cx = Math.floor((x + off) / 8), h = hash2(cx, cy + 40), a = hash2(cx + 9, cy);
    if (h < 0.5) return null;
    const dx = x + off - cx * 8 - 4 - (a - 0.5) * 3, dy = y - cy * 5 - 2.5 - (h - 0.75) * 3, r = (dx * dx) / (4 + 8 * a) + (dy * dy) / (2 + 2.4 * a);
    return r > 1 ? null : STONES[Math.floor(h * 50) % 5].map((c) => Math.min(255, c + (dy < -0.6 ? 26 : dy > 0.9 ? -24 : 0)));
  }
  function stream(b, look) {
    const q = q4(look), w = ink(WATER[look] || WATER.summer), [s0, s1, s2] = ink(q.soil), leaf = ink(q.leaf), gravel = ink(q.cap ? ['#c8d6de', '#eef4f8', '#ffffff'] : ['#a89c80', '#cbbf9c', '#e6dcbc']);
    V.patch(b, 286, 350, 726, 418, (x, y) => {
      const d = wet(x, y), { s, u } = f;
      if (d <= -11 || (y >= 720 && d < 0)) return null;
      const n = hash2(x, y);
      if (d <= 0) {
        if (wet(x, y + 9) > 0 && wet(x, y - 4) < 0) {                                          // 北岸是一道土坎，石头从土里露出来
          const k = wet(x, y + 4) > 0 ? 0 : wet(x, y + 7) > 0 ? 1 : 2;
          return k === 2 ? leaf[3] : hash2(x >> 2, y >> 1) > 0.72 ? STONES[1] : k ? s1 : s0;
        }
        return d > -5 - 3 * sway(x + y, 9, 12) ? gravel[n > 0.8 ? 0 : n > 0.4 ? 1 : 2] : null;
      }
      if (d < 1.4) return w[0];
      const shade = wet(x, y - 13) < 0 && x > 300, p = d < 15 && pebble(x, y);
      if (p && n < 0.92) { const k = d < 8 ? 0.3 : 0.55, t = w[d < 8 ? 1 : 2]; return p.map((c, i) => c + (t[i] - c) * k - (shade ? 18 : 0)); }
      const run = u + 3 * Math.sin(s / 23) + 40, line = ((run % 9) + 9) % 9 < 1 && sway(s + Math.floor(run / 9) * 37, 26, 9) > 0.62;
      const c = clamp(Math.floor((d < 4 ? 1 : d < 10 ? 1.6 : d < 20 ? 2.4 : 3) + grain(x, y) * 0.9 + (sway(x, 31, 3) + sway(y, 27, 4) - 1) * 0.7), 0, 4);
      if (shade) return mix3(w[Math.min(4, c + 1)], leaf[0], 0.28 + 0.3 * hash2(x >> 1, 9));      // 竹子的影子，一条一条落在水里
      return line ? w[0] : w[c];
    });
  }
  const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  // ---------- 竹海 ----------
  const TOP = 346;                     // 溪谷的北沿：人站在这一线往下望，再高的竹子也不冒过头
  /** 印章按着从后到前的次序盖：[x, y, 多高, 哪个样子, 明暗]。水边让开，靠北的矮一截，像是从谷底长上来的。 */
  const sea = () => memo('sea', () => {
    const list = [];
    for (let j = 0; j < 23; j++) for (let i = 0; i < 40; i++) {
      const x = Math.round(292 + i * 18.5 + (j % 2) * 9 + hash2(i, j) * 8), y = Math.round(356 + j * 12.4 + hash2(i, j + 60) * 7);
      if (y > 612 || x > 1004 || !hard(x, y) || !hard(x + 9, y) || !hard(x - 9, y) || wet(x, y) > -6 || wet(x, y + 3) > -3) continue;
      let room = Math.min(52, y - TOP);
      for (let k = 6; k < room + 6; k += 4) if (wet(x, y - k) > 0 || wet(x - 9, y - k) > 0 || wet(x + 9, y - k) > 0) room = k - 9;
      if (room < 9) continue;
      const h = [10, 16, 24, 32, 42, 50].filter((v) => v <= room + 2).pop(), wind = sway(x + y * 0.7, 70, 21) + sway(y - x * 0.3, 46, 23) - 1;
      list.push([x, y, h, Math.floor(hash2(i, j + 9) * 4), wind > 0.2 ? 1 : wind < -0.24 ? -1 : 0]);
    }
    return list.sort((a, c) => a[1] - c[1]);
  });
  function forest(b, look) {
    const q = q4(look), floor = ink([mix(q.leaf[0], '#2c3a30', 0.42), mix(q.leaf[0], '#2c3a30', 0.2)]);
    if (b.y + b.h > 344 && b.x + b.w > 280) V.patch(b, 284, 350, 726, 262, (x, y) => (steep(x, y) && y < 612 ? floor[hash2(x >> 1, y) > 0.6 ? 1 : 0] : null));
    stream(b, look);
    for (const [x, y, h, v, tone] of sea()) { if (x + 30 < b.x || x - 30 > b.x + b.w || y + 4 < b.y || y - h - 10 > b.y + b.h) continue; const c = clump(look, h, v, tone); b.put(c, x - (c.width >> 1), y - c.height + 2); }
  }

  // ---------- 茶山 ----------
  /** 茶山的顶，一个圆圆的山包。 */
  const dome = (x) => { const k = (x - 790) / 262; return Math.round(38 + 30 * k * k + 6 * Math.sin(x / 37)); };
  const bend = (x) => 4 * Math.sin((x - 512) / 47) + 2.4 * Math.sin(x / 21 + 1);
  function hill(b, look) {
    const q = q4(look), t = ink(q.tea), [s0, s1, s2] = ink(q.soil), flower = look === 'autumn' ? hex2rgb('#fffbea') : null, stone = ink(q.cap ? ['#8f9ca8', '#b4c0ca', '#ffffff'] : ['#8c8a78', '#b0ac94', '#d2ceb2']);
    V.patch(b, 516, 34, 494, 318, (x, y) => {
      const top = dome(x);
      if (y < top || y > 340) return null;
      if (y >= 66 && !steep(x, y)) return null;
      const under = y >= 66 && !steep(x, y + 6), lip = y >= 72 && !steep(x, y - 3);
      if (under) return !steep(x, y + 1) ? s0 : (x + ((y >> 1) & 1) * 4) % 9 < 1 || y % 4 === 0 ? stone[0] : stone[hash2(x >> 2, y >> 2) > 0.6 ? 2 : 1];      // 坎脚垒的石头
      if (lip) return s2;
      const curl = clamp((132 - y) / 70, 0, 1), v = y + bend(x) - curl * (top - 40) * 0.9, row = Math.floor(v / 9.4), k = v - row * 9.4, bush = Math.sin((x + row * 31) / 2.35 + sway(x, 23, row) * 3), cut = 1.5 - bush * 0.9;
      const glow = (sway(x + y * 0.5, 74, 31) + sway(y * 1.4 - x * 0.2, 52, 33) - 1) * 1.5 + (x < 640 ? 0.3 : x > 900 ? -0.3 : 0), n = hash2(x, y);
      if (k < cut) return t[0];
      if (k > 8.4) return y > 66 ? s0 : t[0];
      const c = (k < cut + 1.6 ? 3.5 : k < 5 ? 2.5 + bush * 0.45 : k < 7 ? 1.6 : 1) + glow * 0.75 + (n - 0.5) * 1.1;
      if (flower && n > 0.985 && k < 6) return flower;
      return t[clamp(Math.floor(c), 1, 4)];
    });
    if (look !== 'snow') for (let i = 0; i < 46; i++) { const x = 530 + hash2(i, 71) * 460, y = 78 + hash2(i, 73) * 250; if (steep(x, y) && steep(x, y + 8)) b.p(x, y, q.tea[4]).p(x + 1, y - 1, q.tea[4]).p(x - 1, y - 1, q.tea[4]); }      // 新冒的尖
  }

  // ---------- 天边 ----------
  /** 一座石头山：陡陡的，顶是圆的，脚埋在雾里。 */
  function crag(b, cx, w, top, base, col, haze, seed) {
    const [md, lt, dk, hz] = ink([col, mix(col, '#fffbe8', 0.26), mix(col, '#2c4a50', 0.16), haze]);
    V.patch(b, cx - w, top, w * 2, base - top, (x, y) => {
      const k = (y - top) / (base - top), half = w * Math.pow(Math.min(1, k * 1.5 + 0.02), 0.42) * (0.62 + 0.38 * k) * (0.9 + 0.2 * sway(y, 9, seed));
      if (Math.abs(x - cx + 2 * Math.sin(y / 7 + seed)) > half) return null;
      if (k * 1.2 - 0.36 > grain(x, y)) return hz;
      const u = (x - cx) / half, rib = sway(x * 1.6 + y * 0.3, 7, seed) > 0.68;
      return u < -0.35 || (rib && u < 0.2) ? lt : u > 0.42 || rib ? dk : md;
    });
  }
  const PEAKS = [
    [[30, 30, 12], [90, 22, 20], [150, 34, 5], [214, 24, 16], [262, 28, 8], [400, 30, 7], [452, 22, 18], [506, 32, 10], [566, 26, 16], [612, 30, 26], [976, 28, 22]],
    [[4, 34, 24], [62, 28, 16], [116, 22, 27], [182, 36, 18], [246, 22, 28], [288, 24, 22], [380, 24, 21], [428, 34, 20], [484, 24, 27], [536, 32, 22], [1004, 32, 36]],
  ];
  function horizon(b, W, look) {
    const q = q4(look);
    b.put(Px.bands(W, 62, q.sky, 0.25), 0, 0);
    PEAKS.forEach((list, n) => {
      list.forEach(([x, w, top], i) => crag(b, x, w, top, 66 + n * 2, q.hill[n], q.haze, i * 3 + n));
      for (let i = 0; i < 26; i++) { const x = (i * 43 + n * 19) % 620, r = 14 + hash2(i, n + 7) * 12; b.ell(x, 58 + n * 5 + hash2(i, n) * 4, r, r * 0.26, q.haze); }
    });
    // 溪从两山当中下来，落一截小瀑布
    for (let y = 34; y < 90; y++) { const w = 5 + Math.pow(clamp((y - 36) / 52, 0, 1), 1.6) * 34 + sway(y, 5, 2) * 2, m = 334 + 4 * Math.sin(y / 9); for (let x = Math.round(m - w); x < m + w; x++) b.p(x, y, y > 85 - 3 * sway(x, 7, 6) ? '#eefcf8' : (x * 3 + (hash2(x, 5) * 9 | 0) + y) % 7 < 2 ? '#a8dce0' : (x + y) % 5 ? '#d8f4f2' : '#ffffff'); }
    each([[312, 66, 9], [357, 68, 10], [301, 80, 9], [368, 82, 10], [296, 90, 7], [374, 92, 7], [330, 88, 4]], (x, y, r) => b.ell(x, y, r, r * 0.6, '#6f8478').ell(x - 1, y - 2, r * 0.7, r * 0.34, q.cap ? '#ffffff' : '#a4b29a'));
    // 村子后头的一排竹子
    for (let r = 0; r < 2; r++) for (let i = 0; i < 48; i++) {
      const x = i * 12 + hash2(i, r + 81) * 8, y = 74 + r * 8 + hash2(i, r + 83) * 4, h = [24, 32, 32, 42][Math.floor(hash2(i, r + 85) * 4)];
      if (Math.abs(x - 335) < 40 - r * 4 || x > 536) continue;
      const c = clump(look, h, i % 4, r ? 0 : -1); b.put(c, Math.round(x) - (c.width >> 1), Math.round(y) - c.height + 2);
    }
  }
  function rim(b, W, H, map, look) {
    const foot = (map.h - 3) * TILE;
    A.sides(map, (x, y, i) => { const c = clump(look, i % 3 ? 42 : 50, i % 4, i % 2 ? 0 : -1); if (x || y > 12) b.put(c, x * TILE + (x ? 8 : 6) - (c.width >> 1), y * TILE + 18 - c.height); });
    for (let r = 0; r < 3; r++) for (let i = 0; i < W / 13 + 1; i++) {
      const x = Math.round(i * 13 + hash2(i, r + 13) * 9), y = Math.round(foot + 34 + r * 14 + hash2(i, r + 15) * 6);
      if (Math.abs(x - DRAIN) < 22) continue;
      const c = clump(look, [24, 32, 42][r], (i + r) % 4, 0 - (r > 1)); b.put(c, x - (c.width >> 1), y - c.height + 2);
    }
  }

  // ---------- 竹林里的地，草地 ----------
  /** 两块换了颜色的地接在一起的那条线，揉成弯的。 */
  function seam(b, look) {
    const all = A.ground(ID, look), [a, z] = [all.parts[0].grass, all.grass].map((g) => ink([g[1], g[2]]));
    const pick = (c, x, y) => c[hash2(x >> 1, y >> 1) > 0.8 ? 1 : 0];
    V.patch(b, 272, 604, 34, 118, (x, y) => { const edge = 289 + (sway(y, 15, 7) - 0.5) * 26; return x < 288 && x >= edge ? pick(z, x, y) : x >= 288 && x < edge ? pick(a, x, y) : null; });
  }
  function litter(b, look) {
    const q = q4(look), dry = q.cap ? ['#b8c890', '#dfe8d0', '#c8c890'] : ['#e2d48a', '#cdb060', '#8a7a40', '#efe6a8', '#a8b85c'];
    for (let i = 0; i < 420; i++) {
      const x = Math.round(20 + hash2(i, 101) * 262), y = Math.round(372 + hash2(i, 103) * 346), k = i % 4, c = dry[i % dry.length];
      if (k < 3) b.line(x, y, x + 3 - k, y + (k === 1 ? 2 : 1), c); else b.p(x, y, c);
    }
    for (let i = 0; i < 26; i++) {                                                            // 蕨，还有长了青苔的石头、旧竹桩
      const x = Math.round(22 + hash2(i, 111) * 250), y = Math.round(384 + hash2(i, 113) * 326), k = i % 5;
      if (k < 3) { for (let d = -4; d <= 4; d++) b.line(x, y, x + d * 2, y - 5 + Math.abs(d), q.leaf[d & 1 ? 1 : 2]); b.p(x, y - 5, q.leaf[3]); if (q.cap) b.r(x - 3, y - 6, 6, 1, '#ffffff'); }
      else if (k === 3) b.ell(x, y, 6, 3.4, '#7f8c80').ell(x - 1, y - 1.4, 4.6, 2, q.cap ? '#ffffff' : '#a8b8a0').ell(x + 2, y - 2, 3, 1.2, q.cap ? '#ffffff' : '#7cab58');
      else b.ell(x, y, 3, 1.4, 'rgba(60,70,40,.3)').r(x - 2, y - 5, 4, 5, q.culm[1]).r(x - 2, y - 5, 1, 5, q.culm[2]).ell(x, y - 5, 2.4, 1.2, '#f0ecc8').p(x - 1, y - 6, q.culm[0]);
    }
  }
  /** 蜂场、草地上一垄一垄的花。 */
  const BLOOM = { spring: [['#ffe14a', '#e8b820'], ['#ff9ec0', '#d86a98'], ['#ffffff', '#ffe27a']], summer: [['#c89af0', '#9a6ad0'], ['#ffffff', '#ffe27a'], ['#ff8ab0', '#d05a88']], autumn: [['#ffffff', '#ffd34a'], ['#ffc83a', '#d8902a'], ['#f4a0c0', '#c86a90']] };
  function meadow(b, look) {
    const cols = BLOOM[look], q = q4(look);
    if (!cols) return;
    for (let j = 0; j < 9; j++) for (let i = 0; i < 60; i++) {
      const x = Math.round(566 + i * 7.2 + (hash2(i, j + 121) - 0.5) * 6), y = Math.round(618 + j * 11.5 + 3 * Math.sin(x / 40 + j) + hash2(j, i + 123) * 4), k = Math.floor(sway(x + j * 50, 90, 125 + j) * 3) % 3, [c, d] = cols[k];
      if (sway(x, 46, 127 + j) < 0.42 || x > 984 || y > 716) continue;
      b.r(x, y, 1, 3, q.leaf[1]).p(x + 1, y + 2, q.leaf[2]);
      if (k === 1) b.r(x - 1, y - 2, 3, 2, c).p(x, y - 1, d).p(x, y - 3, c); else b.r(x - 1, y - 1, 3, 1, c).r(x, y - 2, 1, 3, c).p(x, y - 1, d);
    }
  }
  /** 村里那截溪：水清，底下的石头一块一块看得见；竹桥的影子落在水里，晃成一截一截。盖在会动的水上头，都是半透明的。 */
  function brook(b, look) {
    const wetAt = (x, y) => { const c = rows()[y >> 4][x >> 4]; return c === '~' || c === 'w' ? c : ''; }, bam = ink(['#7a9a4a', '#b9a45a', '#5f7f3e']);
    V.patch(b, 288, 64, 112, 256, (x, y) => {
      const c = wetAt(x, y);
      if (!c || !wetAt(x - 3, y) || !wetAt(x + 3, y)) return null;
      const d = y - 178;                                                                       // 桥的影子：一根一根竹子，越往下越散
      if (d >= 0 && d < 23) { const q = x + Math.round(1.6 * Math.sin(y * 1.3)), k = bam[Math.floor(hash2(q >> 2, 3) * 3)]; if (d < 15 || (d < 17 && q % 16 < 4) || (d > 18 && d < 21)) if ((y * 7 + (x >> 3)) % 5) return [k[0] * 0.8, k[1] * 0.86, k[2], (c === 'w' ? 150 : 110) - d * 3]; }
      const p = pebble(x, y + 3);
      return p && hash2((x + 40) >> 3, y >> 4) > 0.24 ? [p[0], p[1], p[2], c === 'w' ? 74 : 168] : null;
    });
  }
  function land(b, W, H, map, look) {
    if (b.x < 400 && b.x + b.w > 288 && b.y < 320) brook(b, look);
    if (b.x + b.w > 510 && b.y < 344) hill(b, look);
    if (b.x < 310 && b.y + b.h > 360) { seam(b, look); litter(b, look); }
    if (b.x + b.w > 560 && b.y + b.h > 604) meadow(b, look);
    if (b.x + b.w > 280 && b.y + b.h > 344) forest(b, look);
  }

  A.add(ID, { horizon, rim, land });
  Object.assign((G.GroveArt = {}), { q4, cane, clump, flow, course, POOL, DRAIN, steep, sway, each, WATER });
})(globalThis.G = globalThis.G || {});
