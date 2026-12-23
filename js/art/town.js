// 邻镇的美术：月牙镇的沙丘、土楼、骆驼、泉边的楼阁；云顶镇的雪山、木屋、冰砖、雪橇；两镇的镇民，还有村里的驿站。
// 尺寸跟着 townmap.js 里占的格子走，底边对齐，高出来的往上长。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, K = G.Objects.kit;
  const A = (G.TownArt = {});
  const TILE = G.TILE, lit = C.lit, dim = C.dim;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const out = (b) => Px.outline(b.c || b, PAL.line);
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a';
  const CLAY = '#e2b981', CLAYL = '#f3d6a4', CLAYD = '#c4935d', CLAYDD = '#96683f';

  // ---------- 镇民 ----------
  const LOOKS = A.LOOKS = {
    sha: { skin: 2, hair: 4, style: 'short', shirtColor: '#c98a4a', pantsColor: '#a56c38', cut: 'robe', hat: 'turban', hatColor: '#f4e8cc', beard: true },
    niu: { skin: 1, hair: 0, style: 'long', shirtColor: '#6fb55a', pantsColor: '#e8c24a', cut: 'dress', hat: 'straw', apron: true },
    yun: { skin: 1, hair: 1, style: 'long', shirtColor: '#a8508a', pantsColor: '#6a4fa0', cut: 'dress', hat: 'veil', hatColor: '#f0a83c' },
    shi: { skin: 3, hair: 1, style: 'short', shirtColor: '#f0dcb4', pants: 1, hat: 'turban', hatColor: '#d2503e', apron: true },
    yue: { skin: 0, hair: 1, style: 'long', shirtColor: '#4aa3a0', pantsColor: '#f2f4e4', cut: 'dress', hat: 'veil', hatColor: '#7fd6cc' },
    ma: { skin: 2, hair: 4, style: 'bun', shirtColor: '#d8604a', pantsColor: '#8a3a34', cut: 'dress', hat: 'veil', hatColor: '#c94f48', apron: true },
    shan: { skin: 2, hair: 1, style: 'short', shirtColor: '#5a7fa8', pantsColor: '#3f4f6a', hat: 'fur', hatColor: '#7a5a44', beard: true },
    xue: { skin: 0, hair: 0, style: 'long', shirtColor: '#f2d45c', pantsColor: '#e2634a', cut: 'dress', hat: 'fur', hatColor: '#d8455a' },
    ji: { skin: 1, hair: 2, style: 'long', shirtColor: '#e08a3a', pants: 1, hat: 'fur', hatColor: '#9a6a3a' },
    po: { skin: 1, hair: 4, style: 'bun', shirtColor: '#8b6fc0', pantsColor: '#5f4a8a', cut: 'dress', apron: true },
    bei: { skin: 2, hair: 3, style: 'short', shirtColor: '#4f8f7a', pantsColor: '#3a6a5a', cut: 'robe', hat: 'fur', hatColor: '#5a4a44', beard: true },
    song: { skin: 1, hair: 4, style: 'short', shirtColor: '#b98952', pantsColor: '#6a4a34', hat: 'fur', hatColor: '#4f6a58', beard: true, apron: true },
  };
  A.MASTER = { sand: 'ma', snow: 'song' };
  /** 那边来的过路人、住客：衣裳照常，头上是当地的打扮。 */
  A.stranger = (town, seed) => {
    const k = Math.abs(seed) % 5, tint = ['#f4e8cc', '#e2a03c', '#c8553d', '#5fb0a8', '#8b6fc0'][Math.abs(seed >> 3) % 5];
    const base = Object.assign({}, S.plain(Math.abs(seed % 97) + 5));
    if (town === 'sand') return Object.assign(base, { hat: k < 3 ? 'turban' : 'veil', hatColor: tint, cut: k < 3 ? 'robe' : 'dress', pantsColor: dim(PAL.cloth[base.shirt], 0.18) });
    return Object.assign(base, { hat: 'fur', hatColor: ['#7a5a44', '#5a4a44', '#9a6a3a', '#4f6a58', '#8a4a4a'][Math.abs(seed >> 3) % 5] });
  };
  // 手上拿的，正对着人的时候才画
  const PROPS = {
    yue: (b) => b.line(4, 19, 12, 13, WOODD).ell(5.5, 18.5, 3, 2.6, '#c9803a').ell(5.5, 18.5, 1, 1, WOODD).line(6, 17, 12, 12, WOOD).r(12, 11, 2, 2, WOODD),
    shan: (b) => b.line(14, 10, 14, 21, WOOD).line(11, 10, 15, 9, PAL.iron).line(11, 11, 12, 11, PAL.iron),
    niu: (b) => b.ell(8, 17.5, 3.6, 2, '#4f9a4a').ell(8, 17, 2.8, 1.3, '#ff9a4a').p(7, 17, WOODD).p(9, 17, WOODD),
    bei: (b) => b.line(14, 9, 14, 20, WOOD).line(14, 9, 11, 5, WOODD),
    ji: (b) => b.r(5, 17, 6, 4, WOODL).r(5, 17, 6, 1, PALE).ell(8, 16.5, 2.6, 1.4, '#ff9a2e').p(7, 16, '#ffd08a'),
  };
  /** 镇民一帧：dir 朝哪边，step 0–2 走路的帧。 */
  A.folk = (id, dir, step) => memo(`folk:${id}:${dir}:${step}`, () => {
    const src = S.char(LOOKS[id])[dir][step];
    if (dir !== 'down' || !PROPS[id]) return src;
    const b = Px.brush(16, 24);
    b.put(src, 0, 0);
    PROPS[id](b);
    return b.c;
  });

  // ---------- 远景 ----------
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function sky(b, w, h, stops) {
    const cols = stops.map(C.hex2rgb), n = cols.length - 1;
    b.put(Px.gen(w, h, (x, y) => {
      const f = (y / h) * n, i = Math.min(n - 1, Math.floor(f)), k = G.clamp((f - i - 0.25) * 2, 0, 1);
      return cols[k * 16 > BAYER[(y % 4) * 4 + (x % 4)] + 0.5 ? i + 1 : i];
    }), 0, 0);
  }
  /** 一座沙丘：左边迎着光，右边背着光，中间一道弯弯的脊。 */
  function dune(b, cx, base, w, h, skew, cols) {
    const [lt, md, dk, rim] = cols;
    for (let x = Math.floor(cx - w); x <= cx + w; x++) {
      const u = Math.abs(x - cx) / w;
      if (u >= 1) continue;
      const top = Math.round(base - h * Math.pow(Math.cos(u * Math.PI / 2), 1.3));
      for (let y = top; y < base; y++) {
        const k = (y - base + h) / h, edge = cx + skew * w * (0.12 * k + 0.55 * k * k) + 2.5 * Math.sin(k * 6 + cx) * k;
        const ripple = (y + Math.round(3 * Math.sin(x / 9 + cx))) % 6 === 0;
        b.p(x, y, x > edge ? (y === top ? md : dk) : x > edge - 2 || y === top ? rim : ripple ? md : k < 0.55 ? lt : md);
      }
    }
  }
  function crag(b, x, y, seed, k) {                              // 一层一层的砂岩
    const w = (9 + G.hash2(seed, 3) * 4) * (k || 1), h = (8 + G.hash2(seed, 5) * 5) * (k || 1);
    for (let yy = Math.round(y - h); yy <= y; yy++) {
      const k = (y - yy) / h, half = w * Math.sqrt(Math.max(0, 1 - Math.pow(k, 2.6) * 0.86)) + 0.8 * Math.sin(yy * 0.9 + seed), layer = Math.floor((yy + seed * 3) / 4) % 3;
      const x0 = Math.round(x - half), n = Math.round(half * 2);
      b.r(x0, yy, n, 1, ['#d99a5c', '#c98750', '#e2ac70'][layer]).r(x0, yy, 2, 1, '#f2cd94').r(x0 + Math.round(n * 0.68), yy, n - Math.round(n * 0.68), 1, ['#b87442', '#a5653a', '#c28249'][layer]);
      if (k > 0.92) b.r(x0 + 2, yy, n - 4, 1, '#f2cd94');
    }
    b.r(Math.round(x - w), Math.round(y) + 1, Math.round(w * 2), 1, 'rgba(120,72,40,0.45)');
  }
  function peak(b, cx, base, w, h, seed, cols) {                 // 一座雪山：左亮右暗，雪线参差
    const [snow, snowD, rock, rockD] = cols;
    for (let y = 0; y < h; y++) {
      const k = y / h, l = w * k * (1 + 0.07 * Math.sin(y * 0.8 + seed)), r = w * k * (1 + 0.07 * Math.sin(y * 0.7 + seed * 2.1));
      const mid = cx + (3 + 7 * k) * Math.sin(y / 7 + seed);
      for (let x = Math.round(cx - l); x < cx + r; x++) {
        const light = x < mid, tooth = G.hash2(Math.floor((x + y * 0.4) / 3), seed) * 0.34, rib = (x * 2 + y + Math.floor(5 * Math.sin(y / 6 + seed))) % 19 < 5;
        const white = k < 0.34 + tooth || rib;
        b.p(x, base - h + y, white ? (light ? snow : snowD) : light ? rock : rockD);
      }
    }
  }
  function puff(b, x, y, r, a, c) { b.ell(x, y, r, r * 0.55, c).ell(x - r * 0.2, y - r * 0.18, r * 0.8, r * 0.4, a); }
  function smallPine(b, x, y, h, leaf) {
    for (let i = 0; i < h; i++) {
      const tier = i % 6, half = 1 + (i / h) * 5.5 + tier * 0.5, yy = y - h + i;
      b.r(Math.round(x - half), yy, Math.round(half * 2), 1, tier < 2 ? '#f4f9fd' : leaf).r(Math.round(x + half * 0.35), yy, Math.round(half * 0.65), 1, tier < 2 ? '#c8d8e8' : dim(leaf, 0.3));
    }
  }

  const FAR = {
    sand(b, W, H, map) {
      sky(b, W, 60, ['#79c3dc', '#a9dbe0', '#dfeccf', '#fbe3b0', '#f9d398']);
      b.ell(452, 17, 9, 9, '#fff3c4').ell(452, 17, 6.5, 6.5, '#fffbe6');
      for (const [x, y, r] of [[70, 14, 13], [88, 16, 10], [330, 10, 14], [350, 12, 9]]) puff(b, x, y, r, '#fffaf0', '#e6eedd');
      const far = ['#f0c98c', '#e7ba7c', '#cf9a64', '#fbe0ac'], mid = ['#f2c97e', '#e9ba6c', '#c98d52', '#ffe7b0'], near = ['#f3cf86', '#ebc077', '#cb9354', '#ffeab8'];
      for (const [x, w, h, k] of [[40, 90, 28, 0.6], [180, 80, 34, 0.7], [300, 100, 26, 0.5], [430, 90, 32, 0.7], [530, 80, 26, 0.5]]) dune(b, x, 62, w, h, k, far);
      // 远处丘顶上的烽火台，和一队走着的骆驼
      b.r(176, 18, 11, 12, '#c98f5a').r(176, 18, 4, 12, '#e6b880').r(174, 16, 15, 3, '#b87a48').r(175, 14, 2, 2, '#b87a48').r(180, 14, 2, 2, '#b87a48').r(186, 14, 2, 2, '#b87a48');
      for (let i = 0; i < 4; i++) { const x = 292 + i * 13, y = 34 + [1, 0, 0, 1][i]; b.r(x, y, 8, 3, '#8a5a3c').p(x + 2, y - 1, '#8a5a3c').p(x + 5, y - 1, '#8a5a3c').r(x - 2, y - 3, 1, 4, '#8a5a3c').r(x - 4, y - 4, 3, 1, '#8a5a3c').r(x + 1, y + 3, 1, 3, '#8a5a3c').r(x + 6, y + 3, 1, 3, '#8a5a3c'); }
      for (const [x, w, h, k] of [[-10, 90, 30, 0.7], [110, 84, 26, 0.8], [250, 96, 24, 0.6], [372, 92, 30, 0.8], [500, 90, 28, 0.6]]) dune(b, x, 72, w, h, k, mid);
      for (let x = 0; x < W; x++) {                                // 沙丘脚：一长条缓坡接到地面
        const y0 = Math.round(62 + 3 * Math.sin(x / 31) + 2 * Math.sin(x / 11)), y1 = Math.round(72 + 3 * Math.sin(x / 23 + 2) + 1.5 * Math.sin(x / 7));
        b.r(x, y0, 1, y1 - y0, '#eecb84').p(x, y0, '#ffeab8').r(x, y1 - 1, 1, 1, '#d9ab62');
      }
      for (let x = 0; x < W; x++) {                                // 近处：镜头底下的一道沙脊
        const y0 = Math.round(21 * TILE + 5 + 5 * Math.sin(x / 47 + 1) + 2.5 * Math.sin(x / 15));
        for (let y = y0; y < H; y++) { const k = (y - y0) / (H - y0), wave = (y + Math.round(4 * Math.sin(x / 13 + y / 21))) % 8 === 0; b.p(x, y, y < y0 + 2 ? '#ffeab8' : wave ? '#d6a35c' : k < 0.35 ? '#e9bd72' : '#dcab62'); }
      }
      sides(map, (x, y, i) => { if (y % 2) crag(b, x * TILE + (x ? 10 : 6) + Math.round(G.hash2(i, 2) * 6 - 3), y * TILE + 15, i, 1.15 + G.hash2(i, 4) * 0.5); });
      for (const x of [58, 176, 190, 330, 452, 486]) crag(b, x, 21 * TILE + 26 + (x % 9), x, x % 3 ? 0.8 : 1.1);
    },
    snow(b, W, H, map) {
      sky(b, W, 56, ['#6fb0dc', '#9ccbe8', '#cbe4f2', '#eef6fa']);
      const far = ['#eaf3fb', '#c2d5ea', '#a9bdd8', '#8fa6c8'], near = ['#ffffff', '#cfdff0', '#8ea2be', '#6f84a6'];
      for (const [x, w, h, s] of [[26, 46, 40, 1], [118, 50, 46, 2], [222, 44, 38, 3], [326, 54, 48, 4], [430, 46, 40, 5], [520, 50, 44, 6]]) peak(b, x, 60, w, h, s, far);
      for (const [x, w, h, s] of [[-4, 52, 40, 7], [74, 50, 44, 8], [172, 60, 52, 9], [276, 52, 42, 10], [380, 62, 54, 11], [482, 54, 46, 12], [552, 40, 38, 13]]) peak(b, x, 66, w, h, s, near);
      for (let i = 0; i < 30; i++) { const x = (i * 47) % (W + 40) - 20, r = 11 + G.hash2(i, 7) * 10; puff(b, x, 46 + G.hash2(i, 9) * 8, r, '#ffffff', '#dbe8f3'); }      // 山腰的云
      for (let i = 0; i < 74; i++) smallPine(b, i * 7.6 + G.hash2(i, 3) * 4, 66 + G.hash2(i, 5) * 5, 13 + G.hash2(i, 8) * 8, i % 3 ? '#3f7a72' : '#356a66');
      for (let x = 0; x < W; x++) {
        const y0 = Math.round(65 + 2.5 * Math.sin(x / 19) + 1.5 * Math.sin(x / 7)), y1 = Math.round(73 + 2.5 * Math.sin(x / 27 + 1) + 1.5 * Math.sin(x / 9));
        b.r(x, y0, 1, y1 - y0, '#f1f6fb').p(x, y0, '#ffffff').r(x, y1 - 1, 1, 1, '#cddbe9');
      }
      for (let i = 0; i < 40; i++) smallPine(b, i * 14 + G.hash2(i, 13) * 8, 21 * TILE + 30 + G.hash2(i, 15) * 6, 20 + G.hash2(i, 18) * 8, i % 2 ? '#3f7a72' : '#356a66');
      for (let x = 0; x < W; x++) {
        const y0 = Math.round(21 * TILE + 24 + 4 * Math.sin(x / 41 + 2) + 2 * Math.sin(x / 13));
        for (let y = y0; y < H; y++) b.p(x, y, y < y0 + 3 ? '#ffffff' : (y - y0) < 12 ? '#e6eff7' : '#d3e0ed');
      }
      sides(map, (x, y, i) => {
        const px = x * TILE + (x ? 9 : 7), py = y * TILE + 15;
        if (i % 3 === 1) b.ell(px, py - 4, 9, 6.5, '#c6d6e6').ell(px - 1, py - 6, 8.4, 5.5, '#ffffff');
        else smallPine(b, px, py, 22 + (i % 5) * 2, i % 2 ? '#3f7a72' : '#356a66');
      });
    },
  };
  /** 左右两边走不出去的那一列，从上到下。 */
  function sides(map, fn) {
    for (let y = 4; y < 21; y++) for (const x of [0, map.w - 1]) if (map.far[y * map.w + x]) fn(x, y, x * 5 + y * 3);
  }
  /** 盖在地面上的一整张远景（跟地图一样大，中间是空的）。 */
  A.backdrop = (id) => memo('far:' + id, () => {
    const map = G.TownMap.build(id), W = map.w * TILE, H = map.h * TILE, b = Px.brush(W, H);
    FAR[id](b, W, H, map);
    return b.c;
  });

  // ---------- 月牙镇 ----------
  /** 一堵夯土墙：左上亮、右下暗，墙头一排垛口，一排露出来的木梁头。 */
  function clay(b, x, y, w, h, o) {
    const q = o || {};
    b.r(x, y, w, h, CLAY).r(x, y, 2, h, CLAYL).r(x + w - Math.round(w * 0.2), y, Math.round(w * 0.2), h, CLAYD).r(x, y + h - 3, w, 3, CLAYDD);
    for (let i = 0; i < w * h / 46; i++) b.r(x + 3 + Math.floor(G.hash2(i, w) * (w - 8)), y + 4 + Math.floor(G.hash2(h, i) * (h - 9)), 2, 1, i % 2 ? CLAYL : CLAYD);
    for (let i = 0; i < w; i += 8) b.r(x + i, y - 3, Math.min(5, w - i), 3, CLAY).r(x + i, y - 3, Math.min(5, w - i), 1, CLAYL);
    b.r(x, y, w, 1, CLAYL);
    if (q.beams) for (let i = 4; i < w - 4; i += 7) b.r(x + i, y + q.beams, 3, 3, WOODD).p(x + i, y + q.beams, WOODL);
  }
  function arch(b, x, y, w, h, frame, fill) {                    // 拱门、拱窗
    b.ell(x + w / 2, y + w / 2, w / 2 + 1.6, w / 2 + 1.6, frame).r(x - 1, y + Math.round(w / 2), w + 2, h - Math.round(w / 2), frame);
    b.ell(x + w / 2, y + w / 2, w / 2, w / 2, fill).r(x, y + Math.round(w / 2), w, h - Math.round(w / 2), fill);
  }
  function lattice(b, x, y, w, h) {
    arch(b, x, y, w, h, '#3f9a9a', '#ffe9a8');
    for (let i = 2; i < w; i += 3) b.r(x + i, y + 2, 1, h - 2, '#c98a3a');
    for (let i = 4; i < h; i += 3) b.r(x, y + i, w, 1, '#c98a3a');
  }
  function peppers(b, x, y, n) { for (let i = 0; i < n; i++) b.r(x + (i % 2) * 2, y + i * 2, 2, 3, i % 3 ? '#e2483a' : '#b8322c'); b.r(x + 1, y - 2, 1, 3, WOODD); }
  function jar(b, x, y, r, col) { b.ell(x, y - r, r, r * 1.05, col).ell(x - r * 0.3, y - r * 1.2, r * 0.4, r * 0.5, lit(col, 0.4)).r(Math.round(x - r * 0.6), Math.round(y - r * 2.2), Math.round(r * 1.2), 2, dim(col, 0.25)); }

  const adobe = (v) => memo('adobe:' + v, () => {
    const W = v ? 64 : 80, H = v ? 74 : 72, b = Px.brush(W, H);
    if (v) {
      b.ell(20, 20, 13, 13, '#3f9a9a').ell(16, 16, 6, 7, '#74c6be').r(7, 20, 26, 14, '#3f9a9a').r(7, 28, 26, 2, GOLD).r(19, 2, 2, 7, GOLD).ell(20, 3, 2, 2, GOLD);      // 圆顶
      for (let i = 0; i < 4; i++) b.r(9 + i * 7, 12 + Math.abs(i - 1.5) * 3, 1, 16, '#2f7f82');
      clay(b, 4, 32, 32, 42, { beams: 6 });
      clay(b, 34, 42, 30, 32, { beams: 6 });
      arch(b, 13, 52, 13, 22, '#3f9a9a', '#8a4a3a'); b.r(14, 58, 5, 16, '#f0a83c').r(20, 58, 5, 16, '#d8604a').r(19, 57, 1, 17, '#7a3a30');
      lattice(b, 44, 53, 10, 12);
      peppers(b, 38, 54, 6);
      b.r(48, 34, 1, 8, WOODD).r(38, 34, 22, 1, WOODD);                                 // 屋顶上晾着布
      b.r(40, 35, 6, 7, '#f2d45c').r(47, 35, 5, 6, '#6fb5c8').r(53, 35, 6, 7, '#e88a8a');
    } else {
      clay(b, 40, 18, 40, 54, { beams: 7 });
      clay(b, 0, 36, 46, 36, { beams: 6 });
      lattice(b, 50, 34, 9, 12); lattice(b, 65, 34, 9, 12);
      arch(b, 55, 54, 12, 18, '#3f9a9a', '#6a3f36'); b.r(56, 60, 10, 12, '#8a5630').r(60, 60, 1, 12, WOODD).p(59, 66, GOLD).p(62, 66, GOLD);
      arch(b, 14, 50, 14, 22, '#3f9a9a', '#6a3a40'); b.r(15, 56, 12, 9, '#d8604a').r(15, 58, 12, 1, GOLD).r(15, 62, 12, 1, GOLD); for (let i = 0; i < 6; i++) b.r(15 + i * 2, 65, 1, 2, GOLD);      // 门帘
      peppers(b, 7, 52, 7); peppers(b, 34, 52, 6);
      for (const x of [7, 12]) b.line(x + 24, 34, x + 28, 14, WOOD);                      // 搭在二楼的梯子
      for (let i = 0; i < 5; i++) b.r(32 + i, 31 - i * 4, 6, 1, WOODL);
      b.r(3, 24, 1, 10, WOODD).r(24, 24, 1, 10, WOODD);                                  // 屋顶的凉棚
      for (let i = 0; i < 24; i++) b.r(2 + i, 21 + (i % 8 > 5 ? 1 : 0), 1, 4, Math.floor(i / 4) % 2 ? '#fff3dc' : '#e08a3a');
      jar(b, 74, 71, 4, '#b8683a');
    }
    return out(b);
  });

  /** 布棚：一道道条纹，边上一圈波浪。 */
  function awning(b, x, y, w, h, a, c) {
    for (let i = 0; i < w; i++) {
      const s = Math.floor(i / 6) % 2, col = s ? c : a, sag = Math.round(2 * Math.sin(Math.PI * i / w)), hem = [2, 3, 3, 3, 2, 1][i % 6];
      b.r(x + i, y + sag, 1, h, col).r(x + i, y + sag, 1, 2, lit(col, 0.4)).r(x + i, y + sag + h, 1, hem, dim(col, 0.14)).p(x + i, y + sag + h - 1, dim(col, 0.24));
    }
  }
  function glassLamp(b, x, y, col) { b.r(x, y - 3, 1, 3, WOODD).r(x - 1, y, 3, 1, GOLD).ell(x + 0.5, y + 3, 2.8, 2.8, col).p(x - 1, y + 2, '#fff8e8').r(x - 1, y + 5, 3, 1, GOLD); }
  function cone(b, x, y, w, col) {                                                      // 一碗堆成尖的香料
    for (let i = 0; i < w - 1; i++) b.r(Math.round(x - i / 2), y - w + 1 + i, i + 1, 1, col).p(Math.round(x - i / 2), y - w + 1 + i, lit(col, 0.4));
    b.r(Math.round(x - w / 2) - 1, y, w + 2, 3, WOODL).r(Math.round(x - w / 2) - 1, y, w + 2, 1, PALE).r(Math.round(x - w / 2), y + 2, w, 1, WOODD);
  }

  const bazaarSand = () => memo('bazaar:sand', () => {
    const W = 84, H = 58, b = Px.brush(W, H);
    b.r(3, 18, 78, 26, '#7a4a44').r(3, 18, 78, 5, '#5f3838');                             // 棚里的暗处
    for (const [x, c1, c2] of [[8, '#c8483a', '#f2c84a'], [58, '#4f7fb0', '#f4ead2']]) { b.r(x, 21, 15, 20, c1).r(x + 2, 23, 11, 16, c2).r(x + 4, 25, 7, 12, c1).ell(x + 7.5, 31, 2.4, 3, c2); }      // 挂毯
    b.put(S.char({ skin: 2, hair: 1, style: 'short', shirtColor: '#4f8f8a', pants: 1, hat: 'turban', hatColor: '#f2d45c', beard: true }).down[0], 34, 20);
    for (const x of [1, 27, 55, 80]) b.r(x, 14, 3, 43, WOOD).r(x, 14, 1, 43, WOODL);
    awning(b, 0, 4, 28, 13, '#d8503e', '#fff3dc'); awning(b, 28, 3, 28, 13, '#3f9f9a', '#fff3dc'); awning(b, 56, 4, 28, 13, '#e8a83a', '#8a5aa0');
    glassLamp(b, 32, 25, '#5fd0c8'); glassLamp(b, 52, 25, '#ff9a5a');
    b.r(3, 41, 78, 16, WOOD).r(3, 41, 78, 2, PALE).r(3, 55, 78, 2, WOODD);
    for (let i = 0; i < 78; i += 13) b.r(3 + i, 43, 1, 12, WOODD);
    [['#a8743a', 10], ['#d8382c', 11], ['#f2b83a', 10], ['#7fa040', 9], ['#c8642c', 11], ['#8a5030', 10]].forEach(([c, w], i) => cone(b, 11 + i * 12.6, 42, w, c));
    return out(b);
  });
  const oven = (f) => memo('oven:' + f, () => {
    const W = 68, H = 58, b = Px.brush(W, H);
    b.r(4, 18, 60, 24, '#7a4a44');
    b.put(S.char(LOOKS.ma).down[0], 34, 20);
    for (const x of [1, 64]) b.r(x, 14, 3, 43, WOOD).r(x, 14, 1, 43, WOODL);
    awning(b, 0, 3, 68, 13, '#e08a3a', '#fff3dc');
    b.ell(16, 44, 14, 14, CLAY).ell(12, 38, 7, 6, CLAYL).r(2, 46, 28, 11, CLAY).r(23, 40, 7, 17, CLAYD).r(2, 55, 28, 2, CLAYDD);      // 馕坑
    b.ell(16, 49, 7, 7, '#4a2a2a').r(9, 49, 14, 8, '#4a2a2a');
    const fire = PAL.fire;
    b.ell(16, 53, 5.5, 4, fire[3]).ell(16 + (f ? 1 : -1), 52, 4, 4.5, fire[2]).ell(16, 53, 2.5, 3, fire[1]).p(16, 51, fire[0]);
    b.ell(16, 31.5, 6, 2, CLAYDD).ell(16, 31.5, 4.4, 1.3, '#5a3030');
    b.r(31, 41, 34, 16, '#cfa878').r(31, 41, 34, 2, '#f0d8a8').r(31, 55, 34, 2, CLAYDD);                                            // 台子，摆着烤串
    b.r(50, 36, 14, 4, PAL.iron).r(50, 36, 14, 1, '#9a97a8').r(51, 37, 12, 1, f ? fire[2] : fire[3]);
    for (let i = 0; i < 4; i++) b.r(51 + i * 3, 30, 1, 8, WOODL).r(50 + i * 3, 31, 3, 4, i % 2 ? '#a8582e' : '#c87a3a').p(50 + i * 3, 31, '#f0b86a');
    b.r(33, 38, 9, 3, '#f0c070').r(33, 38, 9, 1, '#ffe0a0').r(34, 36, 7, 2, '#e0a850');
    return out(b);
  });

  /** 泉边的楼阁：两层飞檐，四根红柱。 */
  const pavilion = () => memo('pavilion', () => {
    const W = 88, H = 82, b = Px.brush(W, H), m = W / 2, tile = '#4f8a7e';
    const roof = (y, half, h, tip) => {
      for (let i = 0; i < h; i++) {
        const k = i / (h - 1), w = Math.round(half * (0.42 + 0.58 * Math.pow(k, 0.72)));
        b.r(m - w, y + i, w * 2, 1, i % 4 === 3 ? dim(tile, 0.3) : i % 4 === 0 ? lit(tile, 0.32) : tile);
        for (let x = m - w + (Math.floor(i / 4) % 2) * 3 + 2; x < m + w; x += 6) if (i % 4 !== 3) b.p(x, y + i, dim(tile, 0.3));
      }
      b.r(m - half, y + h, half * 2, 2, '#c8483a').r(m - half, y + h, half * 2, 1, GOLD);
      for (const d of [-1, 1]) for (let i = 0; i < tip; i++) b.r(m + d * (half + i) - (d < 0 ? 1 : 0), y + h - 2 - Math.round(i * i * 0.35), 2, 3, i > tip - 2 ? GOLD : dim(tile, 0.1));      // 翘起来的檐角
    };
    b.r(6, H - 7, W - 12, 7, '#d6cbb8').r(6, H - 7, W - 12, 2, '#f0e8d8').r(6, H - 1, W - 12, 1, '#9a8c7a').r(m - 9, H - 4, 18, 4, '#e8dfce').r(m - 9, H - 2, 18, 1, '#b8ab98');      // 石台和台阶
    b.r(12, 48, W - 24, 28, '#8a5a50').r(12, 48, W - 24, 6, '#6f4540');
    for (const x of [22, m - 5, W - 32]) for (let i = 0; i < 10; i += 3) b.r(x + i, 56, 1, 12, '#c98a5a').r(x, 56 + i, 10, 1, '#c98a5a');      // 窗格
    b.r(12, 68, W - 24, 7, '#b8443a').r(12, 68, W - 24, 1, '#e88a6a');                                                                        // 栏杆
    for (let x = 16; x < W - 14; x += 5) b.r(x, 69, 1, 6, '#8f342e');
    b.clear(m - 7, 68, 14, 7).r(m - 7, 60, 14, 15, '#6f4540');
    for (const x of [12, m - 11, m + 8, W - 15]) b.r(x, 47, 3, 29, '#d8503e').r(x, 47, 1, 29, '#f08a6a').r(x, 74, 3, 2, '#d6cbb8');
    b.r(24, 24, W - 48, 10, '#f2e2c0').r(24, 24, W - 48, 2, '#8a5a50'); for (let x = 28; x < W - 26; x += 8) b.r(x, 26, 5, 6, '#ffe9a8').r(x + 2, 26, 1, 6, '#c98a5a');
    roof(33, 38, 14, 5); roof(9, 28, 14, 5);
    b.r(m - 1, 0, 2, 9, GOLD).ell(m, 6, 3, 2.6, '#e8b23a').ell(m, 2, 1.6, 1.6, '#fff6c8');
    b.r(m - 9, 38, 18, 8, '#3f3a5a').r(m - 9, 38, 18, 1, GOLD).ell(m, 42, 3, 3, '#ffe9a8').ell(m + 1.4, 41, 2.6, 2.6, '#3f3a5a');      // 匾上一弯月牙
    return out(b);
  });

  /** 骆驼：v 0 卧着，1 站着；f 是嚼东西的两帧。头朝左。 */
  const camel = (v, f) => memo(`camel:${v}:${f}`, () => {
    const W = 42, H = v ? 38 : 30, b = Px.brush(W, H), fur = '#d29a5a', lt = '#efc084', dk = '#a8703c', y0 = v ? 0 : 1;
    if (v) for (const [x, c] of [[17, dk], [32, dk], [14, fur], [35, fur]]) b.r(x, 25, 3, 12, c).r(x - 1, 36, 5, 2, '#7a4c2c').r(x, 25, 1, 11, c === fur ? lt : fur);
    else b.ell(16, 26, 8, 3, dk).ell(33, 26, 7, 3, dk).r(10, 26, 8, 3, fur).r(9, 27, 5, 2, '#7a4c2c');
    b.ell(26, 20 + y0, 14, 8, fur).ell(24, 17 + y0, 11, 5, lt).ell(28, 25 + y0, 11, 3, dk);
    b.ell(20, 12 + y0, 5, 6, fur).ell(19, 10 + y0, 3, 3.6, lt).ell(32, 12 + y0, 5, 6, fur).ell(31, 10 + y0, 3, 3.6, lt).r(18, 6 + y0, 4, 2, dk).r(30, 6 + y0, 4, 2, dk);      // 两座驼峰
    b.r(23, 11 + y0, 7, 14, '#d2453a').r(23, 13 + y0, 7, 2, '#f2c84a').r(23, 19 + y0, 7, 2, '#3f9f9a').r(23, 23 + y0, 7, 2, '#f2c84a'); for (let i = 0; i < 4; i++) b.r(23 + i * 2, 25 + y0, 1, 3, '#f2c84a');      // 鞍毯
    b.line(12, 21 + y0, 8, 9 + y0, fur).line(13, 21 + y0, 9, 9 + y0, fur).line(14, 20 + y0, 10, 8 + y0, fur).line(15, 21 + y0, 11, 10 + y0, dk).line(12, 20 + y0, 8, 8 + y0, lt).ell(14, 21 + y0, 4, 4, fur);
    const h = f ? 1 : 0;
    b.ell(7, 6 + y0 + h, 5, 3.6, fur).ell(3.5, 7.5 + y0 + h, 3.4, 2.6, lt).r(9, 1 + y0 + h, 2, 3, dk).r(1, 9 + y0 + h, 4, 1, f ? dk : fur).p(6, 5 + y0 + h, PAL.line).p(6, 4 + y0 + h, dk).p(1, 7 + y0 + h, dk);
    b.r(10, 5 + y0 + h, 2, 6, '#d2453a').p(10, 11 + y0 + h, GOLD).p(11, 11 + y0 + h, GOLD).r(4, 5 + y0 + h, 1, 5, '#d2453a');
    if (v) b.line(39, 18, 41, 24, dk).p(41, 25, '#7a4c2c');
    return out(b);
  });

  const melons = () => memo('melons', () => {
    const b = Px.brush(34, 20);
    b.r(0, 12, 34, 8, '#d8b070').r(0, 12, 34, 1, '#f0d8a0'); for (let i = 0; i < 34; i += 4) b.r(i, 13, 1, 7, '#b88a4c');
    const melon = (x, y, r, c, d) => { b.ell(x, y, r, r * 0.86, c); for (const k of [-0.5, 0, 0.5]) b.r(Math.round(x + k * r), Math.round(y - r * 0.6), 1, Math.round(r * 1.2), d); b.p(x - 1, y - r * 0.6, lit(c, 0.6)); };
    melon(6, 12, 5, '#5a9a4a', '#33703a'); melon(27, 12, 5, '#e8c24a', '#c98f2e'); melon(16, 12, 5, '#5a9a4a', '#33703a'); melon(11, 5, 4.6, '#e8c24a', '#c98f2e'); melon(21, 5, 4.6, '#5a9a4a', '#33703a');
    b.ell(29, 17, 4.6, 2.6, '#3f8a44').ell(29, 16.2, 4, 2, '#ff6a5a').p(27, 16, PAL.line).p(29, 17, PAL.line).p(31, 16, PAL.line);
    return out(b);
  });
  const rugs = () => memo('rugs', () => {
    const b = Px.brush(50, 32);
    b.r(0, 1, 50, 2, WOOD).r(0, 1, 50, 1, WOODL).r(1, 0, 2, 32, WOODD).r(47, 0, 2, 32, WOODD);
    const rug = (x, w, a, c, d) => {
      b.r(x, 3, w, 25, a).r(x + 1, 5, w - 2, 21, c).r(x + 2, 7, w - 4, 17, a);
      for (let y = 9; y < 23; y += 5) { b.ell(x + w / 2, y + 2, 3.4, 2.2, d).p(Math.floor(x + w / 2), y + 2, c); b.p(x + 3, y + 1, c).p(x + w - 4, y + 1, c); }
      for (let i = 0; i < w; i += 2) b.r(x + i, 28, 1, 2, '#f4ead2');
    };
    rug(4, 13, '#c03f3a', '#f2c84a', '#3f8f96'); rug(19, 13, '#3f5fa0', '#f4ead2', '#e88a3a'); rug(34, 12, '#8a4a90', '#f0b83c', '#f4ead2');
    return out(b);
  });
  const naan = () => memo('naan', () => {
    const b = Px.brush(34, 24);
    b.r(0, 12, 34, 4, WOODL).r(0, 12, 34, 1, PALE).r(0, 15, 34, 1, WOODD).r(2, 16, 3, 8, WOOD).r(29, 16, 3, 8, WOOD).r(5, 18, 24, 2, WOODD);
    const stack = (x, n) => { for (let i = 0; i < n; i++) b.ell(x, 11.5 - i * 2, 6, 2, '#c8863a').ell(x, 11 - i * 2, 5.6, 1.6, '#f0c272'); const y = 11 - (n - 1) * 2; b.ell(x, y, 3.4, 0.9, '#d89a4c').p(x - 2, y, '#fff3dc').p(x + 2, y, '#fff3dc').p(x, y, '#fff3dc'); };
    stack(8, 4); stack(20, 3); b.r(27, 5, 6, 7, '#e8f0ee').r(27, 5, 6, 2, '#ffffff').r(28, 3, 4, 2, WOOD);
    return out(b);
  });
  const tent = (v) => memo('tent:' + v, () => {
    const W = v ? 48 : 64, H = v ? 48 : 52, b = Px.brush(W, H), m = W / 2, a = v ? '#3f8f96' : '#d8604a', c = '#fff0d4';
    b.r(m - 1, 0, 2, 12, WOODD); for (let i = 0; i < 9; i++) b.r(m + 1 + i, 2 + Math.round(Math.sin(i / 2)), 1, 5 - Math.floor(i / 2), v ? '#f2c84a' : '#3f9f9a');
    for (let y = 8; y < H; y++) {
      const k = (y - 8) / (H - 9), half = y < H - 16 ? 2 + (m - 5) * Math.pow(k * 1.35, 1.25) : m - 3 + (y - H + 16) * 0.16, x0 = Math.round(m - Math.min(m - 1, half)), n = Math.round(Math.min(m - 1, half) * 2);
      for (let x = 0; x < n; x++) { const s = Math.floor((x / n) * 9) % 2, col = s ? c : a; b.p(x0 + x, y, y === H - 17 ? GOLD : x > n * 0.72 ? dim(col, 0.18) : x < 2 ? lit(col, 0.4) : col); }
    }
    for (let y = H - 22; y < H; y++) { const half = 1 + (y - H + 22) * 0.36; b.r(Math.round(m - half), y, Math.round(half * 2), 1, '#5a3438'); }
    b.line(m, H - 22, m - 9, H - 1, GOLD).line(m, H - 22, m + 8, H - 1, GOLD).r(m - 3, H - 5, 6, 3, '#c8483a');
    return out(b);
  });
  const jars = () => memo('jars', () => { const b = Px.brush(20, 19); jar(b, 6, 18, 5.4, '#b8683a'); jar(b, 14.5, 18.5, 4.4, '#8a9aa8'); b.r(3, 12, 6, 1, '#e8c98a').r(4, 14, 1, 1, '#e8c98a').r(7, 14, 1, 1, '#e8c98a'); return out(b); });

  const palm = (v) => memo('palm:' + v, () => {
    if (v === 2) {                                                                       // 胡杨：一树金黄
      const b = Px.brush(34, 46), leaf = '#f0b43a';
      b.line(16, 45, 15, 26, WOODD).line(17, 45, 16, 26, WOOD).line(18, 45, 17, 26, WOOD).line(19, 45, 18, 26, WOODD).line(16, 34, 9, 24, WOODD).line(18, 32, 25, 22, WOODD);
      for (const [x, y, r] of [[17, 18, 13], [9, 21, 8], [25, 20, 8], [17, 9, 9]]) b.ell(x, y, r, r * 0.86, dim(leaf, 0.28));
      for (const [x, y, r] of [[15, 16, 10.5], [8, 19, 6.5], [24, 17, 6.5], [15, 8, 7.5]]) b.ell(x, y, r, r * 0.84, leaf);
      for (const [x, y, r] of [[12, 6, 4], [7, 16, 3.2], [20, 12, 3.4], [13, 15, 3]]) b.ell(x, y, r, r * 0.7, '#ffdc7a');
      for (let i = 0; i < 30; i++) { const a = G.hash2(i, 3) * 6.28, r = Math.sqrt(G.hash2(i, 5)) * 9; b.p(Math.round(16 + Math.cos(a) * r), Math.round(15 + Math.sin(a) * r * 0.9), i % 2 ? '#d98a2a' : '#fff0a8'); }
      return out(b);
    }
    const W = 46, H = 54, b = Px.brush(W, H), lean = v ? -5 : 5, tx = 23 + lean, ty = 16;
    for (let y = ty; y < H; y++) { const k = (y - ty) / (H - ty), x = Math.round(tx - lean * Math.pow(k, 0.7)); b.r(x - 2, y, 5, 1, y % 4 === 0 ? WOODD : '#b07a48').p(x - 2, y, '#d8a468').p(x + 2, y, WOODD); }
    const frond = (a, len, col) => {
      for (let i = 0; i < len; i += 0.5) {
        const k = i / len, x = tx + Math.cos(a) * i, y = ty - 1 + Math.sin(a) * i * 0.7 + k * k * 13, w = 3.4 * Math.sin(Math.PI * Math.min(1, k * 0.92 + 0.1));
        b.r(Math.round(x), Math.round(y), 1, Math.max(1, Math.round(w)), i % 2 < 1 ? col : dim(col, 0.2)).p(Math.round(x), Math.round(y), lit(col, 0.35));
      }
    };
    for (const [a, l] of [[-2.7, 20], [-0.45, 20], [2.9, 19], [0.3, 19]]) frond(a, l, '#3f8a4a');
    for (const [a, l] of [[-2.2, 17], [-0.95, 17], [-3.05, 21], [-0.1, 21], [-1.57, 13]]) frond(a, l, '#5fae52');
    b.ell(tx - 2, ty + 3, 2.4, 2.6, '#c8642c').ell(tx + 3, ty + 3, 2.2, 2.4, '#a84f24').p(tx - 3, ty + 2, '#f0a85a').p(tx + 2, ty + 2, '#f0a85a');
    return out(b);
  });

  // ---------- 云顶镇 ----------
  function icicles(b, x, y, w, seed) { for (let i = 0; i < w; i += 3) { const n = 1 + Math.floor(G.hash2(i, seed) * 4); b.r(x + i, y, 1, n, '#e8f6fd').p(x + i, y + n - 1, '#a9d3ea'); } }
  /** 尖顶的雪屋顶：厚厚一层雪，檐口垂着冰凌。 */
  function snowRoof(b, x, y, w, h, col) {
    const m = x + w / 2;
    for (let i = 0; i < h; i++) {
      const half = 2 + (w / 2 - 2) * (i / (h - 1)), x0 = Math.round(m - half), n = Math.round(half * 2);
      b.r(x0, y + i, n, 1, i % 4 === 3 ? dim(col, 0.28) : col).r(x0 + Math.round(n * 0.6), y + i, n - Math.round(n * 0.6), 1, dim(col, i % 4 === 3 ? 0.4 : 0.16));
      const cover = i < 5 || i < h * 0.62 + 3 * Math.sin(i), left = Math.round(n * (cover ? 0.56 : 0.2)), right = cover ? Math.round(n * 0.3) : 3;
      b.r(x0, y + i, left, 1, '#ffffff').r(x0 + n - right, y + i, right, 1, '#d3e2f0');
      if (cover) b.r(x0 + left, y + i, Math.max(0, n - left - right), 1, i % 3 ? '#e9f1f8' : '#dbe7f2');
    }
    b.r(x - 1, y + h, w + 2, 3, '#ffffff').r(x - 1, y + h + 2, w + 2, 1, '#c3d5e6');
    icicles(b, x + 1, y + h + 3, w - 2, w);
  }
  function logs(b, x, y, w, h, col) {
    for (let i = 0; i < h; i += 5) b.r(x, y + i, w, Math.min(5, h - i), col).r(x, y + i, w, 1, lit(col, 0.3)).r(x, y + i + 4, w, 1, dim(col, 0.35));
    for (let i = 0; i < h - 2; i += 5) for (const ex of [x - 2, x + w - 2]) b.ell(ex + 2, y + i + 2, 2.6, 2.3, WOODL).p(ex + 1, y + i + 2, WOODD);
  }
  const cabin = (v) => memo('cabin:' + v, () => {
    const W = 86, H = v ? 82 : 80, b = Px.brush(W, H), wall = v ? '#a8703f' : '#b98452', roof = v ? '#4f7f9a' : '#b8503e', by = H - 34;
    K.bricks(b, v ? 14 : 62, 4, 9, 30, '#b8b0a8', '#8f8880'); b.r(v ? 13 : 61, 2, 11, 3, '#ffffff');
    logs(b, 6, by, 74, 34, wall);
    snowRoof(b, 0, by - 36, 86, 34, roof);
    if (v) {                                                                             // 阁楼的小窗和阳台
      b.r(33, by - 20, 20, 16, wall).r(33, by - 20, 20, 1, lit(wall, 0.3)); K.windowAt(b, 38, by - 16, 10, 9); b.r(29, by - 4, 28, 3, WOODL).r(29, by - 9, 28, 1, WOODL); for (let i = 0; i < 28; i += 4) b.r(29 + i, by - 9, 1, 6, WOOD);
      for (let i = 0; i < 13; i++) b.r(43 - i, by - 32 + i, i * 2, 1, i < 11 ? '#ffffff' : '#c3d5e6');
    } else { b.ell(43, by - 14, 6, 6, WOODD).ell(43, by - 14, 4.6, 4.6, '#ffe9a8').r(43, by - 19, 1, 10, WOODD).r(38, by - 14, 10, 1, WOODD); }
    const dx = v ? 52 : 18;
    K.doorAt(b, dx, H - 23, 13, 23, v ? '#4f8f7a' : '#c8553d'); b.ell(dx + 6.5, H - 15, 3.6, 3.6, '#3f7f4a').ell(dx + 6.5, H - 15, 1.8, 1.8, v ? '#4f8f7a' : '#c8553d').p(dx + 6, H - 12, '#e2483a').p(dx + 9, H - 17, '#e2483a');      // 门上一圈松枝
    K.windowAt(b, v ? 16 : 44, H - 23, 12, 11); if (!v) K.windowAt(b, 63, H - 23, 10, 11);
    for (const [x, w] of v ? [[14, 16]] : [[42, 16], [61, 14]]) b.r(x, H - 26, w, 2, '#ffffff').r(x, H - 11, w, 2, '#ffffff');
    if (v) { b.r(34, H - 20, 3, 20, WOODL).r(34, H - 20, 1, 20, PALE); b.r(41, H - 18, 3, 18, WOODL).ell(35, H - 21, 2, 2, WOODL); }
    b.r(4, H - 3, 78, 3, '#ffffff').r(dx - 1, H - 2, 15, 2, '#d3e2f0');
    return out(b);
  });
  const bazaarSnow = () => memo('bazaar:snow', () => {
    const W = 84, H = 60, b = Px.brush(W, H);
    b.r(4, 20, 76, 24, '#5a4048').r(4, 20, 76, 4, '#463038');
    b.r(6, 33, 74, 2, WOODL).r(6, 34, 74, 1, WOODD);                                       // 搁板上的坛坛罐罐
    for (const [x, c] of [[8, '#7fb0d0'], [14, '#e8dcc8'], [20, '#c8642c'], [58, '#e8dcc8'], [64, '#7fa06a'], [70, '#7fb0d0']]) jar(b, x + 2, 33, 2.6, c);
    b.r(24, 22, 9, 12, '#c9a27a').r(25, 23, 7, 10, '#f0e4d0').r(52, 22, 5, 10, '#8a6a5a');      // 挂着的毛皮
    b.put(S.char({ skin: 0, hair: 3, style: 'long', shirtColor: '#c8483a', pants: 0, hat: 'fur', hatColor: '#c98a4a' }).down[0], 35, 21);
    for (const x of [1, 80]) b.r(x, 16, 3, 43, WOOD).r(x, 16, 1, 43, WOODL);
    for (let i = 0; i < 14; i++) { const half = 30 + i * 0.92; b.r(Math.round(42 - half), 3 + i, Math.round(half * 2), 1, i < 10 ? '#ffffff' : i % 2 ? '#4f7f9a' : '#6f9fb8'); if (i < 10) b.r(Math.round(42 + half * 0.5), 3 + i, Math.round(half * 0.5), 1, '#d9e6f1'); }
    b.r(0, 17, W, 2, '#3f6a84'); icicles(b, 2, 19, 80, 5);
    glassLamp(b, 20, 27, '#ffd27a'); glassLamp(b, 63, 27, '#ffd27a');
    b.r(3, 43, 78, 16, WOOD).r(3, 43, 78, 2, PALE).r(3, 57, 78, 2, WOODD); for (let i = 0; i < 78; i += 13) b.r(3 + i, 45, 1, 12, WOODD);
    const tub = (x, fn) => { b.r(x, 39, 12, 6, WOODL).r(x, 39, 12, 1, PALE).r(x, 42, 12, 1, WOODD); fn(x); };
    tub(6, (x) => b.r(x + 1, 34, 10, 5, '#ffe27a').r(x + 1, 34, 10, 1, '#fff6c0').r(x + 6, 34, 1, 5, '#e8bc4a'));                             // 酥油
    tub(21, (x) => { for (let i = 0; i < 12; i++) b.ell(x + 1.5 + (i % 5) * 2.2, 38 - Math.floor(i / 5) * 2, 1.4, 1.4, i % 2 ? '#ff9a2e' : '#ffb84a'); });      // 沙棘
    tub(52, (x) => { for (let i = 0; i < 12; i++) b.ell(x + 1.5 + (i % 5) * 2.2, 38 - Math.floor(i / 5) * 2, 1.4, 1.4, i % 2 ? '#ff9a2e' : '#ffb84a'); });
    tub(67, (x) => b.r(x + 1, 34, 10, 5, '#ffe27a').r(x + 1, 34, 10, 1, '#fff6c0').r(x + 5, 34, 1, 5, '#e8bc4a'));
    return out(b);
  });
  const smokery = (f) => memo('smokery:' + f, () => {
    const W = 68, H = 60, b = Px.brush(W, H), fire = PAL.fire;
    b.r(4, 18, 60, 26, '#5a4048');
    b.r(4, 21, 60, 1, WOODL);
    [8, 15, 48, 55].forEach((x, i) => b.r(x + 1, 21, 1, 3, '#d8c8b0').ell(x + 1.5, 29, 2.4, 5, i % 2 ? '#c87a4a' : '#d8906a').r(x, 34, 3, 2, '#a85f3a').p(x, 26, PAL.line));      // 挂着熏的鱼
    b.put(S.char(LOOKS.song).down[0], 26, 22);
    for (const x of [1, 64]) b.r(x, 15, 3, 44, WOOD).r(x, 15, 1, 44, WOODL);
    for (let i = 0; i < 13; i++) { const half = 24 + i * 0.84; b.r(Math.round(34 - half), 3 + i, Math.round(half * 2), 1, i < 10 ? '#ffffff' : i % 2 ? '#7a5a44' : '#96705a'); if (i < 10) b.r(Math.round(34 + half * 0.5), 3 + i, Math.round(half * 0.5), 1, '#d9e6f1'); }
    b.r(0, 16, W, 2, '#6a4c3a'); icicles(b, 2, 18, 64, 9);
    b.r(3, 44, 62, 15, WOOD).r(3, 44, 62, 2, PALE).r(3, 57, 62, 2, WOODD);
    K.bricks(b, 41, 43, 22, 16, '#a8a0a0', '#7f7880'); b.r(41, 43, 22, 2, '#cfc6c0').r(46, 49, 12, 8, '#4a2a2a').ell(52, 55, 4.6, 3, fire[3]).ell(52 + (f ? 1 : -1), 54, 3.2, 3.4, fire[2]).ell(52, 55, 1.8, 2, fire[1]);
    b.ell(52, 42, 9, 2.6, PAL.iron).ell(52, 41.4, 7.6, 1.8, '#ffe27a').ell(51, 41, 4.6, 1.3, '#f0a878').r(60, 41, 7, 1, WOODD);                                             // 煎锅里化着酥油
    b.r(7, 41, 12, 3, '#ffe27a').r(7, 41, 12, 1, '#fff6c0');
    return out(b);
  });
  const pine = (v) => memo('pine:' + v, () => {
    const W = 28, H = 42 - v * 3, b = Px.brush(W, H), leaf = v % 2 ? '#3f7f78' : '#4a8f82', dk = dim(leaf, 0.35);
    b.r(12, H - 7, 4, 7, WOOD).r(15, H - 7, 1, 7, WOODD);
    for (let y = 0; y < H - 5; y++) {
      const tier = Math.floor(y / 9), k = y % 9, half = 1.5 + k * 0.95 + tier * 1.8, x0 = Math.round(14 - half), n = Math.round(half * 2);
      b.r(x0, y, n, 1, leaf).r(x0 + Math.round(n * 0.64), y, n - Math.round(n * 0.64), 1, dk);
      if (k < 5) b.r(x0, y, Math.round(n * 0.72), 1, '#ffffff').r(x0 + Math.round(n * 0.72), y, n - Math.round(n * 0.72), 1, '#c9daea');
      else if (k < 7) for (let i = 0; i < n; i += 3) b.p(x0 + i, y, '#ffffff');
    }
    return out(b);
  });
  const boulder = (v) => memo('stone:' + v, () => {
    const w = [18, 17, 19][v], h = [14, 13, 15][v], b = Px.brush(w, h), c = ['#9a9aa8', '#a8a4a8', '#8f94a4'][v];
    b.ell(w / 2, h / 2 + 1, w / 2, h / 2 - 1, c).ell(w * 0.68, h * 0.74, w * 0.28, h * 0.2, dim(c, 0.3)).ell(w * 0.45, h * 0.3, w * 0.38, h * 0.24, '#ffffff').ell(w * 0.62, h * 0.38, w * 0.2, h * 0.12, '#d3e2f0');
    return out(b);
  });
  const iceblocks = () => memo('ice', () => {
    const b = Px.brush(34, 26);
    const block = (x, y) => b.r(x, y, 11, 9, '#a9daf0').r(x, y, 11, 3, '#e8f8ff').r(x + 8, y + 3, 3, 6, '#74b6d8').r(x + 2, y + 4, 1, 4, '#ffffff').r(x + 4, y + 5, 1, 2, '#d8f0fa').r(x, y + 8, 11, 1, '#5f9fc4');
    block(0, 16); block(11, 16); block(22, 16); block(5, 8); block(17, 8); block(11, 0);
    b.line(25, 1, 32, 8, WOODL).line(23, 3, 29, 9, '#cfd8e4').line(24, 3, 30, 9, '#8f9fb0');
    return out(b);
  });
  const snowman = () => memo('snowman', () => {
    const b = Px.brush(20, 28);
    b.ell(10, 21, 8.4, 6.8, '#dbe7f2').ell(9, 20, 7.4, 6, '#ffffff').ell(10, 11, 6, 5.4, '#dbe7f2').ell(9.4, 10.4, 5.4, 4.8, '#ffffff');
    b.r(4, 4, 13, 2, '#c9943a').r(6, 1, 9, 3, PAL.thatch).r(6, 3, 9, 1, '#e2483a').p(7, 9, PAL.line).p(12, 9, PAL.line).r(9, 11, 4, 1, '#ff8a2e').p(12, 11, '#e2602a');
    b.r(5, 14, 10, 2, '#e2483a').r(12, 15, 3, 5, '#e2483a').r(12, 19, 3, 1, '#ffd65a').p(9, 19, PAL.line).p(9, 22, PAL.line).line(1, 13, 4, 18, WOODD).line(19, 12, 16, 17, WOODD);
    return out(b);
  });
  const bush = () => memo('bush', () => {
    const b = Px.brush(20, 19);
    b.ell(10, 11, 9, 7, '#5f7a62').ell(7, 9, 5, 4.4, '#7f9a7a').ell(13, 8, 4.6, 4, '#7f9a7a');
    for (let i = 0; i < 22; i++) { const x = 2 + Math.floor(G.hash2(i, 3) * 15), y = 5 + Math.floor(G.hash2(i, 6) * 11); b.r(x, y, 2, 2, i % 3 ? '#ff9a2e' : '#ffbf4a'); }
    b.ell(7, 4.6, 4, 1.6, '#ffffff').ell(13.5, 4.2, 3.6, 1.4, '#ffffff').r(9, 16, 2, 3, WOODD);
    return out(b);
  });
  /** 雪橇和两条狗；f 是吐舌头、摇尾巴的两帧。 */
  const sled = (f) => memo('sled:' + f, () => {
    const b = Px.brush(58, 28);
    b.r(28, 24, 28, 2, WOODD).line(28, 24, 25, 20, WOODD).line(29, 24, 26, 20, WOOD).r(33, 18, 2, 6, WOOD).r(49, 18, 2, 6, WOOD).r(30, 12, 25, 7, '#c8483a').r(30, 12, 25, 2, '#e88a6a').r(30, 17, 25, 2, '#8f302a').line(54, 12, 57, 2, WOOD).line(55, 12, 57, 3, WOODD);
    b.ell(41, 11, 8, 3.4, '#8a6a5a').ell(40, 10, 6.6, 2.4, '#b8967f').r(48, 6, 6, 6, '#e8d8b8').r(48, 6, 6, 1, '#fff6e0').r(50, 4, 2, 2, WOODD);
    b.line(26, 16, 31, 15, WOODD);
    const dog = (x, coat) => {
      b.ell(x + 7, 20, 5, 5.4, coat).ell(x + 5, 21, 2.8, 4, '#ffffff').ell(x + 4.5, 11.5, 4.4, 4, coat).ell(x + 3, 13, 3, 2.4, '#ffffff').r(x + 1, 6, 2, 3, coat).r(x + 6, 6, 2, 3, coat).p(x + 1, 7, '#e8a0a0').p(x + 6, 7, '#e8a0a0');
      b.p(x + 2, 11, '#5fb0e0').p(x + 6, 11, '#5fb0e0').r(x + 3, 13, 2, 1, PAL.line).r(x + 3, 15, 2, f ? 2 : 1, '#e8707a').r(x + 3, 23, 2, 3, '#ffffff').r(x + 8, 23, 3, 3, coat).r(x + 2, 17, 8, 1, '#e2483a');
      b.line(x + 11, 21, x + 13, f ? 14 : 16, coat).line(x + 12, 21, x + 14, f ? 14 : 16, '#ffffff');
    };
    dog(0, '#6f7a90'); dog(12, '#8a6f5f');
    return out(b);
  });
  const woodpile = () => memo('woodpile', () => {
    const b = Px.brush(19, 18);
    [[3, 14], [9, 14], [15, 14], [6, 9], [12, 9], [9, 4]].forEach(([x, y]) => b.ell(x, y, 3, 2.8, PALE).ell(x, y, 1.8, 1.6, WOODL).p(x, y, WOODD));
    b.r(6, 1, 7, 2, '#ffffff').r(3, 6, 3, 1, '#ffffff').r(13, 6, 3, 1, '#ffffff');
    return out(b);
  });

  // ---------- 灯柱、车、驿站 ----------
  const post = (id) => memo('post:' + id, () => {
    const b = Px.brush(16, 36), snow = id === 'snow', col = snow ? '#ffd27a' : '#5fd0c8';
    b.r(6, 6, 3, 29, WOOD).r(6, 6, 1, 29, WOODL).r(8, 6, 1, 29, WOODD).r(4, 33, 7, 3, snow ? '#ffffff' : CLAYD).r(8, 7, 7, 2, WOODD);
    if (snow) b.r(5, 3, 5, 3, '#ffffff').r(9, 5, 6, 2, '#ffffff'); else b.ell(7.5, 4.5, 2.4, 2.4, GOLD);
    b.r(13, 9, 1, 2, WOODD).r(11, 11, 5, 1, GOLD).ell(13.5, 15, 3, 3.4, col).p(12, 13, '#fff8e8').r(11, 18, 5, 1, GOLD).p(13, 19, GOLD);
    return out(b);
  });
  /** 车轮；turn 是转过去多少。 */
  function wheel(b, x, y, r, turn) { b.ell(x, y, r, r, WOODD).ell(x, y, r - 1.6, r - 1.6, '#caa06a'); for (let i = 0; i < 4; i++) { const a = (turn || 0) + i * Math.PI / 4; b.line(Math.round(x - Math.cos(a) * (r - 1)), Math.round(y - Math.sin(a) * (r - 1)), Math.round(x + Math.cos(a) * (r - 1)), Math.round(y + Math.sin(a) * (r - 1)), WOOD); } b.ell(x, y, 1.6, 1.6, PAL.iron); }
  /** 带篷的车，朝左。cloth 是篷子的颜色。 */
  function wagon(b, x, y, cloth, turn) {
    b.r(x + 2, y + 21, 32, 6, WOOD).r(x + 2, y + 21, 32, 1, WOODL).r(x + 2, y + 26, 32, 1, WOODD);
    for (let i = 0; i < 32; i++) { const k = (i - 15.5) / 16, h = Math.round(18 * Math.sqrt(1 - k * k)); b.r(x + 2 + i, y + 21 - h, 1, h, i % 8 === 0 ? dim(cloth, 0.22) : i > 23 ? dim(cloth, 0.1) : cloth).p(x + 2 + i, y + 21 - h, lit(cloth, 0.6)); }
    b.ell(x + 7, y + 14, 4.4, 6.4, '#6a4a44').r(x + 3, y + 14, 9, 7, '#6a4a44').r(x + 2, y + 17, 32, 2, '#d2453a').r(x + 2, y + 17, 32, 1, '#f08a6a');
    wheel(b, x + 9, y + 28, 6, turn); wheel(b, x + 27, y + 28, 6, turn);
    b.line(x + 2, y + 24, x - 4, y + 26, WOODD);
  }
  const cart = (id) => memo('cart:' + id, () => {
    const b = Px.brush(44, 38);
    if (id === 'sand') { wagon(b, 6, 2, '#fff0d4'); b.r(40, 0, 1, 20, WOODD); for (let i = 0; i < 8; i++) b.r(32 + i, 1 + Math.round(Math.sin(i / 2)), 1, 7, '#3f9f9a'); }
    else {                                                                               // 雪橇车
      b.line(2, 34, 38, 34, WOODD).line(2, 35, 38, 35, WOOD).line(2, 34, 0, 28, WOODD).line(3, 34, 1, 28, WOOD).r(10, 28, 2, 7, WOODD).r(32, 28, 2, 7, WOODD);
      b.r(5, 15, 34, 13, '#b8443a').r(5, 15, 34, 2, '#e88a6a').r(5, 26, 34, 2, '#8f302a').r(33, 6, 7, 22, '#a83a34').r(33, 6, 7, 2, '#e88a6a').r(8, 19, 22, 1, GOLD).r(8, 23, 22, 1, GOLD);
      b.ell(20, 14, 12, 5, '#c9a27a').ell(18, 12.6, 10, 3.6, '#f0e4d0').r(6, 5, 1, 11, WOODD); glassLamp(b, 6, 6, '#ffd27a');
    }
    return out(b);
  });

  // ---------- 分店 ----------
  /** 渔火小馆的招牌：红底金边，一条白鱼。 */
  function plaque(b, x, y, w) {
    b.r(x, y, w, 11, GOLD).r(x + 1, y + 1, w - 2, 9, '#b83a34').r(x + 1, y + 1, w - 2, 1, '#e0685a');
    const cx = x + w / 2, cy = y + 5.5;
    b.ell(cx - 1, cy, 5, 2.4, '#fff8e8').r(Math.round(cx + 4), y + 3, 2, 5, '#fff8e8').r(Math.round(cx + 3), y + 5, 2, 1, '#fff8e8').p(Math.round(cx - 4), y + 5, PAL.line).r(Math.round(cx), y + 4, 1, 3, '#e0c8b0');
  }
  function redLamp(b, x, y) { b.r(x, y, 1, 3, WOODD).r(x - 2, y + 3, 5, 1, GOLD).ell(x + 0.5, y + 7, 4, 3.6, '#e2483a').ell(x + 0.5, y + 7, 1.4, 3, '#ff9a5a').r(x - 2, y + 10, 5, 1, GOLD).r(x, y + 11, 1, 3, '#f2c84a'); }
  const CLERK = {
    sand: { skin: 2, hair: 1, style: 'short', shirtColor: '#c8483a', pants: 1, apron: true, apronColor: '#fff3dc', hat: 'turban', hatColor: '#f4ead2' },
    snow: { skin: 0, hair: 4, style: 'long', shirtColor: '#c8483a', pants: 1, apron: true, apronColor: '#fff3dc', hat: 'fur', hatColor: '#8a5a3a' },
  };
  /** 摆上门脸：棚子、招牌、灯笼、一张柜台、一位伙计，台上的汤冒着热气。 */
  function shopfront(b, id, x, w, top, h, cx, cw, f) {
    const H = b.h, cy = H - 14;
    b.r(cx, top + 6, cw, H - top - 8, '#6a3f36').r(cx, top + 6, cw, 6, '#54302c');                    // 敞开的铺面
    b.put(S.char(CLERK[id]).down[0], Math.round(cx + cw / 2) - 8, cy - 18);
    b.r(cx - 1, cy, cw + 2, 12, WOOD).r(cx - 1, cy, cw + 2, 2, PALE).r(cx - 1, cy + 10, cw + 2, 2, WOODD);
    for (let i = 6; i < cw; i += 8) b.r(cx - 1 + i, cy + 3, 1, 7, WOODD);
    for (const [k, col] of [[3, '#f0c060'], [cw - 8, '#e8603a']]) b.r(cx + k, cy - 4, 7, 3, '#5fa0b8').r(cx + k + 1, cy - 1, 5, 1, '#3f7f96').r(cx + k, cy - 5, 7, 1, '#ffffff').r(cx + k + 1, cy - 5, 5, 1, col);
    for (const k of [5, cw - 6]) b.p(cx + k + f, cy - 8, '#fff8e8').p(cx + k + 1 - f, cy - 10, '#fff8e8').p(cx + k + f, cy - 12, '#fff8e8');
    awning(b, x, top, w, h, '#fff3dc', '#d2453a');
    redLamp(b, x + 3, top + h + 2); redLamp(b, x + w - 4, top + h + 2);
    plaque(b, Math.round(x + w / 2 - 14), top - 9, 28);
  }
  /** 镇上那间铺子：空着的时候门窗钉着板、贴着招租的纸；盘下来以后是渔火小馆的分店。 */
  const branch = (id, open, f) => memo(`branch:${id}:${open ? 1 : 0}:${open ? f : 0}`, () => {
    const src = id === 'sand' ? adobe(1) : cabin(1), b = Px.brush(src.width, src.height), H = b.h, sand = id === 'sand';
    b.put(src, 0, 0);
    if (open) { shopfront(b, id, sand ? 3 : 7, sand ? 60 : 74, sand ? 35 : 45, sand ? 7 : 5, sand ? 31 : 10, sand ? 29 : 32, f); return Px.outline(b.c, PAL.line); }
    const dx = sand ? 14 : 53, wx = sand ? 45 : 17, dh = sand ? 21 : 23, wy = sand ? 54 : H - 24;
    b.r(dx, H - dh - 1, 13, dh, '#5a3a30');                                                          // 门上钉着两道板
    for (const k of [4, 12]) b.r(dx - 2, H - dh + k, 17, 3, WOODL).r(dx - 2, H - dh + k, 17, 1, PALE).p(dx - 1, H - dh + k + 1, PAL.iron).p(dx + 13, H - dh + k + 1, PAL.iron);
    b.line(wx - 1, wy, wx + 12, wy + 10, WOODL).line(wx - 1, wy + 1, wx + 12, wy + 11, WOOD).line(wx + 12, wy, wx - 1, wy + 10, WOODL).line(wx + 12, wy + 1, wx - 1, wy + 11, WOOD);
    const px = sand ? 30 : 36, py = H - 24;                                                          // 招租的纸
    b.r(px, py, 10, 13, '#fff3dc').r(px, py, 10, 1, '#ffffff').r(px, py + 12, 10, 1, '#d8c39a').r(px + 2, py + 2, 6, 2, '#c8483a');
    for (const k of [5, 7, 9]) b.r(px + 2, py + k, k === 9 ? 4 : 6, 1, '#8a6a5a');
    b.p(px + 5, py, '#c8483a');
    return Px.outline(b.c, PAL.line);
  });

  /** 村里大路边的驿站：瓦房、马厩里探出头的马、停着的车。 */
  A.station = (f) => memo('station:' + (f ? 1 : 0), () => {
    const W = 72, H = 76, b = Px.brush(W, H), roof = '#5f8f8a', wy = H - 40;
    b.r(4, wy, 40, 38, '#f2e2c0').r(4, wy, 40, 2, dim('#f2e2c0', 0.35)).r(4, H - 5, 40, 3, '#cfc6ba').r(4, wy, 2, 38, WOODD).r(42, wy, 2, 38, WOODD).r(4, wy + 17, 40, 2, WOODD);
    K.windowAt(b, 11, wy + 5, 10, 8); K.windowAt(b, 28, wy + 5, 10, 8); K.windowAt(b, 28, wy + 23, 10, 9);
    K.doorAt(b, 11, H - 21, 11, 19, '#8a5630');
    b.r(44, wy + 8, 26, 30, '#6a4a3c').r(44, wy + 8, 26, 5, '#54382e').r(66, wy + 6, 3, 32, WOOD).r(66, wy + 6, 1, 32, WOODL);                              // 马厩
    const hx = 52, hy = wy + 13 + (f ? 1 : 0);
    b.ell(hx + 5, hy + 9, 6, 8, '#b0683a').ell(hx + 2, hy + 6, 4.6, 5, '#c87e48').ell(hx - 1, hy + 10, 4, 3.6, '#e0a878').r(hx + 2, hy - 2, 2, 4, '#b0683a').r(hx + 6, hy - 1, 2, 4, '#8a4f2c').r(hx + 7, hy + 1, 3, 12, '#5a3422').p(hx, hy + 5, PAL.line).p(hx - 3, hy + 10, '#8a4f2c').r(hx + 2, hy + 1, 3, 3, '#5a3422');
    b.r(45, H - 17, 22, 2, WOODL).r(45, H - 10, 22, 2, WOODL).r(45, H - 16, 2, 14, WOOD).r(56, H - 16, 2, 14, WOOD).r(47, H - 6, 18, 4, '#e8c86a').r(47, H - 6, 18, 1, '#fff0a8');      // 栏杆和草料
    K.roofAt(b, 42, wy - 3, 30, 12, 3, '#8a6a4a', 'thatch');
    K.roofAt(b, 0, wy - 20, 48, 22, 6, roof, 'tile');
    b.r(6, wy - 22, 36, 3, lit(roof, 0.35)).r(5, wy - 24, 3, 4, '#e8b23a').r(40, wy - 24, 3, 4, '#e8b23a');
    b.r(47, 4, 2, wy + 4, WOODD).r(47, 5, 14, 2, WOODD).r(50, 7, 12, 20, '#c8483a').r(50, 7, 12, 1, '#f08a6a').r(50, 25, 12, 2, GOLD).ell(56, 15, 4.4, 4.4, '#ffe27a').ell(56, 15, 2.6, 2.6, '#c8483a').r(55, 10, 2, 10, '#ffe27a').r(51, 14, 10, 2, '#ffe27a').ell(56, 15, 1.4, 1.4, '#fff6c8');      // 幌子上一只车轮
    return out(b);
  });

  // ---------- 摆到地图上 ----------
  const FOOT = { palm: 9, pine: 10, boulder: 8, camel: 14, snowman: 7, bush: 8, post: 4 };      // 脚下影子的半宽
  const FIRE = (t) => Math.floor(t * 5) % 2, SLOW = (t, k) => Math.floor(t * 1.1 + k * 0.7) % 4 === 0 ? 1 : 0;
  /** 地图上的东西对应哪张画。返回 { c, x, y, sort, flat }；不认识返回 null。 */
  A.sprite = (o, env) => {
    const t = env.time, id = G.map.town;
    let c = null;
    switch (o.kind) {
      case 'station': c = A.station(SLOW(t, 0)); if (env.look === 'snow') c = c.snow || (c.snow = K.snowed(c, 2)); break;
      case 'adobe': c = adobe(o.v); break;
      case 'branch': c = branch(id, o.open, SLOW(t * 3, 1)); break;
      case 'oven': c = oven(FIRE(t)); break;
      case 'bazaar': c = id === 'sand' ? bazaarSand() : bazaarSnow(); break;
      case 'cart': c = cart(id); break;
      case 'pavilion': c = pavilion(); break;
      case 'camel': c = camel(o.id, SLOW(t * 2, o.id * 2)); break;
      case 'melons': c = melons(); break;
      case 'rugs': c = rugs(); break;
      case 'naan': c = naan(); break;
      case 'tent': c = tent(o.v); break;
      case 'jars': c = jars(); break;
      case 'palm': c = palm(o.v); break;
      case 'cabin': c = cabin(o.v); break;
      case 'smokery': c = smokery(FIRE(t)); break;
      case 'pine': c = pine(o.v); break;
      case 'boulder': c = boulder(o.v); break;
      case 'iceblocks': c = iceblocks(); break;
      case 'snowman': c = snowman(); break;
      case 'bush': c = bush(); break;
      case 'sled': c = sled(SLOW(t * 3, 1)); break;
      case 'logs': c = woodpile(); break;
      case 'post': c = post(id); break;
      case 'track': c = G.BazaarArt.track(SLOW(t * 2, 0)); break;
      case 'folk': {
        const px = o.x * TILE + 8, py = o.y * TILE + 8, bob = o.dir && o.dir !== 'down' ? 0 : SLOW(t * 1.6, o.x);
        return { c: A.folk(o.id, o.dir || 'down', 0), x: px - S.CHAR_AX, y: py - S.CHAR_AY + bob, sort: py, flat: false, foot: 5 };
      }
      default: return null;
    }
    const bottom = (o.y + o.h) * TILE;
    return { c, x: o.x * TILE + Math.round((o.w * TILE - c.width) / 2), y: bottom - c.height + 1, sort: bottom - 1, flat: false, foot: FOOT[o.kind] || 0 };
  };

  /** 画路上那几秒、驿站面板上的小画（ride.js）、支线的画（lore.js）时接着用。 */
  A.kit = { sky, dune, peak, puff, smallPine, wagon, adobe, pavilion, camel, palm, cabin, pine, snowman, tent, awning, jar, sled, oven };

  /** 图鉴用。 */
  A.gallery = () => {
    const list = [['驿站', A.station(0)]];
    for (const v of [0, 1]) list.push(['土楼', adobe(v), 'sand']);
    list.push(['香料摊', bazaarSand(), 'sand'], ['烤炉', oven(0), 'sand'], ['泉边楼阁', pavilion(), 'sand'], ['卧着', camel(0, 0), 'sand'], ['站着', camel(1, 1), 'sand'], ['瓜', melons(), 'sand'], ['毯子', rugs(), 'sand'], ['馕', naan(), 'sand']);
    for (const v of [0, 1]) list.push(['帐篷', tent(v), 'sand']);
    for (const v of [0, 1, 2]) list.push([v === 2 ? '胡杨' : '棕榈', palm(v), 'sand']);
    list.push(['坛子', jars(), 'sand'], ['车', cart('sand'), 'sand'], ['灯柱', post('sand'), 'sand']);
    for (const v of [0, 1]) list.push(['木屋', cabin(v)]);
    for (const k of ['sand', 'snow']) list.push(['空铺子', branch(k, false, 0), k === 'sand' ? 'sand' : ''], ['分店', branch(k, true, 0), k === 'sand' ? 'sand' : '']);
    list.push(['山货摊', bazaarSnow()], ['熏鱼棚', smokery(0)], ['冰砖', iceblocks()], ['雪人', snowman()], ['沙棘', bush()], ['雪橇', sled(0)], ['雪橇车', cart('snow')], ['柴堆', woodpile()], ['灯柱', post('snow')]);
    for (const v of [0, 1, 2]) list.push(['雪松', pine(v)], ['石头', boulder(v)]);
    for (const k of Object.keys(LOOKS)) list.push([k, A.folk(k, 'down', 0)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
