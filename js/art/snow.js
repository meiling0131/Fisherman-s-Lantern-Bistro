// 云顶镇的画：雪山、木屋、冰砖、雪橇，镇民和过路人的打扮，路上的景，夜里的极光。规则和地图在 places/snow.js。
// 尺寸跟着地图里占的格子走，底边对齐，高出来的往上长。登记的每一项是什么意思，见 art/town.js 开头。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, K = A.kit, O = G.Objects.kit;
  const { sky, puff, again, jar, glassLamp, fire, slow } = K, { hills, road, plant } = G.RideArt.kit;
  const TILE = G.TILE, lit = C.lit, dim = C.dim;
  const memo = Px.memo(), { out } = Px;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a';

  const LOOKS = {
    shan: { skin: 2, hair: 1, style: 'short', shirtColor: '#5a7fa8', pantsColor: '#3f4f6a', hat: 'fur', hatColor: '#7a5a44', beard: true },
    xue: { skin: 0, hair: 0, style: 'long', shirtColor: '#f2d45c', pantsColor: '#e2634a', cut: 'dress', hat: 'fur', hatColor: '#d8455a' },
    ji: { skin: 1, hair: 2, style: 'long', shirtColor: '#e08a3a', pants: 1, hat: 'fur', hatColor: '#9a6a3a' },
    po: { skin: 1, hair: 4, style: 'bun', shirtColor: '#8b6fc0', pantsColor: '#5f4a8a', cut: 'dress', apron: true },
    bei: { skin: 2, hair: 3, style: 'short', shirtColor: '#4f8f7a', pantsColor: '#3a6a5a', cut: 'robe', hat: 'fur', hatColor: '#5a4a44', beard: true },
    song: { skin: 1, hair: 4, style: 'short', shirtColor: '#b98952', pantsColor: '#6a4a34', hat: 'fur', hatColor: '#4f6a58', beard: true, apron: true },
  };

  // ---------- 远景 ----------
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
  function smallPine(b, x, y, h, leaf) {
    for (let i = 0; i < h; i++) {
      const tier = i % 6, half = 1 + (i / h) * 5.5 + tier * 0.5, yy = y - h + i;
      b.r(Math.round(x - half), yy, Math.round(half * 2), 1, tier < 2 ? '#f4f9fd' : leaf).r(Math.round(x + half * 0.35), yy, Math.round(half * 0.65), 1, tier < 2 ? '#c8d8e8' : dim(leaf, 0.3));
    }
  }
  function horizon(b, W) {
    sky(b, W, 56, ['#6fb0dc', '#9ccbe8', '#cbe4f2', '#eef6fa']);
    const far = ['#eaf3fb', '#c2d5ea', '#a9bdd8', '#8fa6c8'], near = ['#ffffff', '#cfdff0', '#8ea2be', '#6f84a6'];
    again(W, (X) => { for (const [x, w, h, s] of [[26, 46, 40, 1], [118, 50, 46, 2], [222, 44, 38, 3], [326, 54, 48, 4], [430, 46, 40, 5], [520, 50, 44, 6]]) peak(b, X + x, 60, w, h, s, far); });
    again(W, (X) => { for (const [x, w, h, s] of [[-4, 52, 40, 7], [74, 50, 44, 8], [172, 60, 52, 9], [276, 52, 42, 10], [380, 62, 54, 11], [482, 54, 46, 12], [552, 40, 38, 13]]) peak(b, X + x, 66, w, h, s, near); });
    again(W, (X) => { for (let i = 0; i < 30; i++) puff(b, X + (i * 47) % 584 - 20, 46 + G.hash2(i, 9) * 8, 11 + G.hash2(i, 7) * 10, '#ffffff', '#dbe8f3'); });      // 山腰的云
    for (let i = 0; i < (W + 18) / 7.6; i++) smallPine(b, i * 7.6 + G.hash2(i, 3) * 4, 66 + G.hash2(i, 5) * 5, 13 + G.hash2(i, 8) * 8, i % 3 ? '#3f7a72' : '#356a66');
    for (let x = 0; x < W; x++) {
      const y0 = Math.round(65 + 2.5 * Math.sin(x / 19) + 1.5 * Math.sin(x / 7)), y1 = Math.round(73 + 2.5 * Math.sin(x / 27 + 1) + 1.5 * Math.sin(x / 9));
      b.r(x, y0, 1, y1 - y0, '#f1f6fb').p(x, y0, '#ffffff').r(x, y1 - 1, 1, 1, '#cddbe9');
    }
  }
  function rim(b, W, H, map) {
    const foot = (map.h - 3) * TILE;
    for (let i = 0; i < (W + 16) / 14; i++) smallPine(b, i * 14 + G.hash2(i, 13) * 8, foot + 30 + G.hash2(i, 15) * 6, 20 + G.hash2(i, 18) * 8, i % 2 ? '#3f7a72' : '#356a66');
    for (let x = 0; x < W; x++) {
      const y0 = Math.round(foot + 24 + 4 * Math.sin(x / 41 + 2) + 2 * Math.sin(x / 13));
      for (let y = y0; y < H; y++) b.p(x, y, y < y0 + 3 ? '#ffffff' : (y - y0) < 12 ? '#e6eff7' : '#d3e0ed');
    }
    A.sides(map, (x, y, i) => {
      const px = x * TILE + (x ? 9 : 7), py = y * TILE + 15;
      if (i % 3 === 1) b.ell(px, py - 4, 9, 6.5, '#c6d6e6').ell(px - 1, py - 6, 8.4, 5.5, '#ffffff');
      else smallPine(b, px, py, 22 + (i % 5) * 2, i % 2 ? '#3f7a72' : '#356a66');
    });
  }

  // ---------- 木屋、摊子、树、冰 ----------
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
    O.bricks(b, v ? 14 : 62, 4, 9, 30, '#b8b0a8', '#8f8880'); b.r(v ? 13 : 61, 2, 11, 3, '#ffffff');
    logs(b, 6, by, 74, 34, wall);
    snowRoof(b, 0, by - 36, 86, 34, roof);
    if (v) {                                                                             // 阁楼的小窗和阳台
      b.r(33, by - 20, 20, 16, wall).r(33, by - 20, 20, 1, lit(wall, 0.3)); O.windowAt(b, 38, by - 16, 10, 9); b.r(29, by - 4, 28, 3, WOODL).r(29, by - 9, 28, 1, WOODL); for (let i = 0; i < 28; i += 4) b.r(29 + i, by - 9, 1, 6, WOOD);
      for (let i = 0; i < 13; i++) b.r(43 - i, by - 32 + i, i * 2, 1, i < 11 ? '#ffffff' : '#c3d5e6');
    } else { b.ell(43, by - 14, 6, 6, WOODD).ell(43, by - 14, 4.6, 4.6, '#ffe9a8').r(43, by - 19, 1, 10, WOODD).r(38, by - 14, 10, 1, WOODD); }
    const dx = v ? 52 : 18;
    O.doorAt(b, dx, H - 23, 13, 23, v ? '#4f8f7a' : '#c8553d'); b.ell(dx + 6.5, H - 15, 3.6, 3.6, '#3f7f4a').ell(dx + 6.5, H - 15, 1.8, 1.8, v ? '#4f8f7a' : '#c8553d').p(dx + 6, H - 12, '#e2483a').p(dx + 9, H - 17, '#e2483a');      // 门上一圈松枝
    O.windowAt(b, v ? 16 : 44, H - 23, 12, 11); if (!v) O.windowAt(b, 63, H - 23, 10, 11);
    for (const [x, w] of v ? [[14, 16]] : [[42, 16], [61, 14]]) b.r(x, H - 26, w, 2, '#ffffff').r(x, H - 11, w, 2, '#ffffff');
    if (v) { b.r(34, H - 20, 3, 20, WOODL).r(34, H - 20, 1, 20, PALE); b.r(41, H - 18, 3, 18, WOODL).ell(35, H - 21, 2, 2, WOODL); }
    b.r(4, H - 3, 78, 3, '#ffffff').r(dx - 1, H - 2, 15, 2, '#d3e2f0');
    return out(b);
  });
  /** 积了雪的棚顶，正中在 cx，往下 n 行越来越宽，底下几行露出瓦色。 */
  const snowTop = (b, cx, n, from, step, dark, light) => {
    for (let i = 0; i < n; i++) { const half = from + i * step; b.r(Math.round(cx - half), 3 + i, Math.round(half * 2), 1, i < 10 ? '#ffffff' : i % 2 ? dark : light); if (i < 10) b.r(Math.round(cx + half * 0.5), 3 + i, Math.round(half * 0.5), 1, '#d9e6f1'); }
  };
  const bazaarSnow = () => memo('bazaar:snow', () => {
    const W = 84, H = 60, b = Px.brush(W, H);
    b.r(4, 20, 76, 24, '#5a4048').r(4, 20, 76, 4, '#463038');
    b.r(6, 33, 74, 2, WOODL).r(6, 34, 74, 1, WOODD);                                       // 搁板上的坛坛罐罐
    for (const [x, c] of [[8, '#7fb0d0'], [14, '#e8dcc8'], [20, '#c8642c'], [58, '#e8dcc8'], [64, '#7fa06a'], [70, '#7fb0d0']]) jar(b, x + 2, 33, 2.6, c);
    b.r(24, 22, 9, 12, '#c9a27a').r(25, 23, 7, 10, '#f0e4d0').r(52, 22, 5, 10, '#8a6a5a');      // 挂着的毛皮
    b.put(S.char({ skin: 0, hair: 3, style: 'long', shirtColor: '#c8483a', pants: 0, hat: 'fur', hatColor: '#c98a4a' }).down[0], 35, 21);
    for (const x of [1, 80]) b.r(x, 16, 3, 43, WOOD).r(x, 16, 1, 43, WOODL);
    snowTop(b, 42, 14, 30, 0.92, '#4f7f9a', '#6f9fb8');
    b.r(0, 17, W, 2, '#3f6a84'); icicles(b, 2, 19, 80, 5);
    glassLamp(b, 20, 27, '#ffd27a'); glassLamp(b, 63, 27, '#ffd27a');
    b.r(3, 43, 78, 16, WOOD).r(3, 43, 78, 2, PALE).r(3, 57, 78, 2, WOODD); for (let i = 0; i < 78; i += 13) b.r(3 + i, 45, 1, 12, WOODD);
    const tub = (x, fn) => { b.r(x, 39, 12, 6, WOODL).r(x, 39, 12, 1, PALE).r(x, 42, 12, 1, WOODD); fn(x); };
    tub(6, (x) => b.r(x + 1, 34, 10, 5, '#ffe27a').r(x + 1, 34, 10, 1, '#fff6c0').r(x + 6, 34, 1, 5, '#e8bc4a'));                             // 酥油
    for (const at of [21, 52]) tub(at, (x) => { for (let i = 0; i < 12; i++) b.ell(x + 1.5 + (i % 5) * 2.2, 38 - Math.floor(i / 5) * 2, 1.4, 1.4, i % 2 ? '#ff9a2e' : '#ffb84a'); });      // 沙棘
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
    snowTop(b, 34, 13, 24, 0.84, '#7a5a44', '#96705a');
    b.r(0, 16, W, 2, '#6a4c3a'); icicles(b, 2, 18, 64, 9);
    b.r(3, 44, 62, 15, WOOD).r(3, 44, 62, 2, PALE).r(3, 57, 62, 2, WOODD);
    O.bricks(b, 41, 43, 22, 16, '#a8a0a0', '#7f7880'); b.r(41, 43, 22, 2, '#cfc6c0').r(46, 49, 12, 8, '#4a2a2a').ell(52, 55, 4.6, 3, fire[3]).ell(52 + (f ? 1 : -1), 54, 3.2, 3.4, fire[2]).ell(52, 55, 1.8, 2, fire[1]);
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

  // ---------- 路上、天上 ----------
  const ride = {
    dust: '245,250,255',
    sky: (b, hz) => sky(b, b.w, hz + 2, ['#6fb0dc', '#9ccbe8', '#cbe4f2', '#eef6fa']),
    far: (b, hz) => {
      const far = ['#eaf3fb', '#c2d5ea', '#a9bdd8', '#8fa6c8'], near = ['#ffffff', '#cfdff0', '#8ea2be', '#6f84a6'];
      for (const [x, w, h, s] of [[40, 44, 42, 1], [130, 48, 48, 2], [214, 42, 38, 3]]) for (const q of [x, x - b.w, x + b.w]) peak(b, q, hz + 8, w, h, s, far);
      for (const [x, w, h, s] of [[0, 44, 34, 7], [84, 46, 40, 8], [172, 48, 38, 9], [240, 44, 34, 7]]) peak(b, x, hz + 13, w, h, s, near);
      for (let i = 0; i < 14; i++) puff(b, (i * 47) % b.w, hz + 4 + G.hash2(i, 9) * 5, 10 + G.hash2(i, 7) * 7, '#ffffff', '#dbe8f3');
      b.r(0, hz + 11, b.w, 8, '#f1f6fb');
    },
    near: (b, hz, gy) => {
      for (let i = 0; i < 34; i++) smallPine(b, i * 7.06 + 3, hz + 18 + G.hash2(i, 5) * 4, 14 + G.hash2(i, 8) * 7, i % 3 ? '#3f7a72' : '#356a66');
      hills(b, hz + 20, 4, '#f4f8fc', 2, b.h, '#ffffff');
      for (const [x, v] of [[26, 0], [92, 1], [156, 2], [220, 1]]) plant(b, pine(v), x, gy - 3);
      road(b, gy + 1, '#cfcad6', '#e6e3ec', '#a9a3b4');
    },
    weather: (g, W, H, t, k) => {                  // 落下来的雪
      for (let i = 0; i < 30; i++) {
        const a = G.hash2(i, 71), c = G.hash2(i, 73), x = G.wrap(a * W - t * (40 + 30 * c) + 6 * Math.sin(t * 1.4 + i), W), y = (c * H + t * (22 + 16 * a)) % H;
        g.fillStyle = `rgba(255,255,255,${(0.85 * k).toFixed(2)})`;
        g.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
      }
    },
  };
  /** 夜里一道极光。 */
  function aurora(wg, cam, time, k) {
    if (cam.y > 60) return;
    const w = wg.canvas.width;
    wg.globalCompositeOperation = 'lighter';
    for (let x = 0; x < w; x += 2) {
      const X = x + cam.x, top = 8 + 7 * Math.sin(X / 58 + time * 0.12) + 4 * Math.sin(X / 23 - time * 0.2), len = 17 + 8 * Math.sin(X / 31 + time * 0.3), a = k * (0.24 + 0.2 * Math.sin(X / 7 + time * 1.1) * Math.sin(X / 90 + time * 0.25));
      if (a <= 0.02) continue;
      for (const [u, c, m] of [[0, '150,90,220', 0.5], [0.3, '70,220,190', 0.9], [0.65, '90,240,150', 1]]) {
        wg.fillStyle = `rgba(${c},${(a * m).toFixed(3)})`;
        wg.fillRect(x, Math.round(top + len * u) - cam.y, 2, Math.ceil(len * 0.36));
      }
    }
    wg.globalCompositeOperation = 'source-over';
  }

  A.add('snow', {
    ground: {
      grass: ['#ffffff', '#f1f6fb', '#dfe9f3', '#b4c6da'], tuft: '#c2d2e0', flowers: ['#ffffff', '#cddcea', '#ffffff', '#e2ecf5'], more: 0.9,
      dirt: ['#dcd9dc', '#c9c4ca', '#aba4ae', '#857d8c'], pebble: '#8f8897',
      shallow: ['#7fc6dc', '#56a7c8', '#3f8ab2'], deep: ['#2f77a4', '#24628f', '#1b4f7a'],
    },
    folk: LOOKS,
    props: {
      shan: (b) => b.line(14, 10, 14, 21, WOOD).line(11, 10, 15, 9, PAL.iron).line(11, 11, 12, 11, PAL.iron),
      bei: (b) => b.line(14, 9, 14, 20, WOOD).line(14, 9, 11, 5, WOODD),
      ji: (b) => b.r(5, 17, 6, 4, WOODL).r(5, 17, 6, 1, PALE).ell(8, 16.5, 2.6, 1.4, '#ff9a2e').p(7, 16, '#ffd08a'),
    },
    stranger: (k, n) => ({ hat: 'fur', hatColor: ['#7a5a44', '#5a4a44', '#9a6a3a', '#4f6a58', '#8a4a4a'][n] }),
    sprites: {
      cabin: (o) => cabin(o.v), smokery: (o, t) => smokery(fire(t)), bazaar: bazaarSnow, pine: (o) => pine(o.v), boulder: (o) => boulder(o.v), iceblocks, snowman, bush, sled: (o, t) => sled(slow(t * 3, 1)), logs: woodpile,
    },
    foot: { pine: 10, boulder: 8, snowman: 7, bush: 8 },
    horizon, rim,
    shop: {
      house: () => cabin(1), front: [7, 45, 74, 5, 10, 32], door: [53, 23], window: [17, 60], note: 36,
      clerk: { skin: 0, hair: 4, style: 'long', shirtColor: '#c8483a', pants: 1, apron: true, apronColor: '#fff3dc', hat: 'fur', hatColor: '#8a5a3a' },
    },
    post: { lamp: '#ffd27a', foot: '#ffffff', cap: (b) => b.r(5, 3, 5, 3, '#ffffff').r(9, 5, 6, 2, '#ffffff') },
    cart: (b) => {                                 // 雪橇车
      b.line(2, 34, 38, 34, WOODD).line(2, 35, 38, 35, WOOD).line(2, 34, 0, 28, WOODD).line(3, 34, 1, 28, WOOD).r(10, 28, 2, 7, WOODD).r(32, 28, 2, 7, WOODD);
      b.r(5, 15, 34, 13, '#b8443a').r(5, 15, 34, 2, '#e88a6a').r(5, 26, 34, 2, '#8f302a').r(33, 6, 7, 22, '#a83a34').r(33, 6, 7, 2, '#e88a6a').r(8, 19, 22, 1, GOLD).r(8, 23, 22, 1, GOLD);
      b.ell(20, 14, 12, 5, '#c9a27a').ell(18, 12.6, 10, 3.6, '#f0e4d0').r(6, 5, 1, 11, WOODD); glassLamp(b, 6, 6, '#ffd27a');
    },
    ride,
    card: { from: 88, sky: '#6fb0dc', under: '#f1f6fb', ground: '#e6eff7', put: (at) => { at(pine(1), 14, 84); at(cabin(0), 60, 82); at(pine(0), 106, 82); at(snowman(), 130, 85); at(pine(2), 160, 86); } },
    smoke: [[132, 30, 30], [420, 28, 30]],         // 两间木屋的烟囱
    night: aurora, air: '飘雪', white: true, song: 'snowy',
    gallery: () => [
      ...[0, 1].map((v) => ['木屋', cabin(v)]), ['山货摊', bazaarSnow()], ['熏鱼棚', smokery(0)], ['冰砖', iceblocks()], ['雪人', snowman()], ['沙棘', bush()], ['雪橇', sled(0)], ['柴堆', woodpile()],
      ...[0, 1, 2].flatMap((v) => [['雪松', pine(v)], ['石头', boulder(v)]]),
    ],
  });
  Object.assign(K, { peak, smallPine, cabin, pine, snowman, sled });
})(globalThis.G = globalThis.G || {});
