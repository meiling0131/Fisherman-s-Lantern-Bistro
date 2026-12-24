// 月牙镇的画：沙丘、土楼、骆驼、泉边的楼阁，镇民和过路人的打扮，路上的景，夜里那弯月牙。规则和地图在 places/sand.js。
// 尺寸跟着地图里占的格子走，底边对齐，高出来的往上长。登记的每一项是什么意思，见 art/town.js 开头。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, K = A.kit;
  const { sky, puff, again, wagon, awning, jar, glassLamp, fire } = K, { hills, road, plant } = G.RideArt.kit;
  const TILE = G.TILE, lit = C.lit, dim = C.dim;
  const memo = Px.memo(), { out } = Px;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a';
  const CLAY = '#e2b981', CLAYL = '#f3d6a4', CLAYD = '#c4935d', CLAYDD = '#96683f';

  const LOOKS = {
    sha: { skin: 2, hair: 4, style: 'short', shirtColor: '#c98a4a', pantsColor: '#a56c38', cut: 'robe', hat: 'turban', hatColor: '#f4e8cc', beard: true },
    niu: { skin: 1, hair: 0, style: 'long', shirtColor: '#6fb55a', pantsColor: '#e8c24a', cut: 'dress', hat: 'straw', apron: true },
    yun: { skin: 1, hair: 1, style: 'long', shirtColor: '#a8508a', pantsColor: '#6a4fa0', cut: 'dress', hat: 'veil', hatColor: '#f0a83c' },
    shi: { skin: 3, hair: 1, style: 'short', shirtColor: '#f0dcb4', pants: 1, hat: 'turban', hatColor: '#d2503e', apron: true },
    yue: { skin: 0, hair: 1, style: 'long', shirtColor: '#4aa3a0', pantsColor: '#f2f4e4', cut: 'dress', hat: 'veil', hatColor: '#7fd6cc' },
    ma: { skin: 2, hair: 4, style: 'bun', shirtColor: '#d8604a', pantsColor: '#8a3a34', cut: 'dress', hat: 'veil', hatColor: '#c94f48', apron: true },
  };

  // ---------- 远景 ----------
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
  const SUN = 452;                               // 白天的太阳、夜里的月牙都挂在这儿，在泉的东头
  function horizon(b, W) {
    sky(b, W, 60, ['#79c3dc', '#a9dbe0', '#dfeccf', '#fbe3b0', '#f9d398']);
    b.ell(SUN, 17, 9, 9, '#fff3c4').ell(SUN, 17, 6.5, 6.5, '#fffbe6');
    again(W, (X) => { for (const [x, y, r] of [[70, 14, 13], [88, 16, 10], [330, 10, 14], [350, 12, 9]]) puff(b, X + x, y, r, '#fffaf0', '#e6eedd'); });
    const far = ['#f0c98c', '#e7ba7c', '#cf9a64', '#fbe0ac'], mid = ['#f2c97e', '#e9ba6c', '#c98d52', '#ffe7b0'];
    again(W, (X) => { for (const [x, w, h, k] of [[40, 90, 28, 0.6], [180, 80, 34, 0.7], [300, 100, 26, 0.5], [430, 90, 32, 0.7], [530, 80, 26, 0.5]]) dune(b, X + x, 62, w, h, k, far); });
    // 远处丘顶上的烽火台，和一队走着的骆驼
    b.r(176, 18, 11, 12, '#c98f5a').r(176, 18, 4, 12, '#e6b880').r(174, 16, 15, 3, '#b87a48').r(175, 14, 2, 2, '#b87a48').r(180, 14, 2, 2, '#b87a48').r(186, 14, 2, 2, '#b87a48');
    for (let i = 0; i < 4; i++) { const x = 292 + i * 13, y = 34 + [1, 0, 0, 1][i]; b.r(x, y, 8, 3, '#8a5a3c').p(x + 2, y - 1, '#8a5a3c').p(x + 5, y - 1, '#8a5a3c').r(x - 2, y - 3, 1, 4, '#8a5a3c').r(x - 4, y - 4, 3, 1, '#8a5a3c').r(x + 1, y + 3, 1, 3, '#8a5a3c').r(x + 6, y + 3, 1, 3, '#8a5a3c'); }
    again(W, (X) => { for (const [x, w, h, k] of [[-10, 90, 30, 0.7], [110, 84, 26, 0.8], [250, 96, 24, 0.6], [372, 92, 30, 0.8], [500, 90, 28, 0.6]]) dune(b, X + x, 72, w, h, k, mid); });
    for (let x = 0; x < W; x++) {                                // 沙丘脚：一长条缓坡接到地面
      const y0 = Math.round(62 + 3 * Math.sin(x / 31) + 2 * Math.sin(x / 11)), y1 = Math.round(72 + 3 * Math.sin(x / 23 + 2) + 1.5 * Math.sin(x / 7));
      b.r(x, y0, 1, y1 - y0, '#eecb84').p(x, y0, '#ffeab8').r(x, y1 - 1, 1, 1, '#d9ab62');
    }
  }
  function rim(b, W, H, map) {
    const foot = (map.h - 3) * TILE;
    for (let x = 0; x < W; x++) {                                // 近处：镜头底下的一道沙脊
      const y0 = Math.round(foot + 5 + 5 * Math.sin(x / 47 + 1) + 2.5 * Math.sin(x / 15));
      for (let y = y0; y < H; y++) { const k = (y - y0) / (H - y0), wave = (y + Math.round(4 * Math.sin(x / 13 + y / 21))) % 8 === 0; b.p(x, y, y < y0 + 2 ? '#ffeab8' : wave ? '#d6a35c' : k < 0.35 ? '#e9bd72' : '#dcab62'); }
    }
    A.sides(map, (x, y, i) => { if (y % 2) crag(b, x * TILE + (x ? 10 : 6) + Math.round(G.hash2(i, 2) * 6 - 3), y * TILE + 15, i, 1.15 + G.hash2(i, 4) * 0.5); });
    again(W, (X) => { for (const x of [58, 176, 190, 330, 452, 486]) crag(b, X + x, foot + 26 + (x % 9), x, x % 3 ? 0.8 : 1.1); });
  }

  // ---------- 房子、摊子、树、骆驼 ----------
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

  // ---------- 路上、天上 ----------
  const ride = {
    dust: '236,206,150',
    sky: (b, hz) => { sky(b, b.w, hz + 2, ['#79c3dc', '#a9dbe0', '#dfeccf', '#fbe3b0', '#f9d398']); b.ell(b.w * 0.76, hz * 0.34, 10, 10, '#fff3c4').ell(b.w * 0.76, hz * 0.34, 7, 7, '#fffbe6'); },
    far: (b, hz) => {
      const far = ['#f0c98c', '#e7ba7c', '#cf9a64', '#fbe0ac'], mid = ['#f2c97e', '#e9ba6c', '#c98d52', '#ffe7b0'];
      for (const [x, w, h] of [[30, 60, 24], [120, 74, 30], [200, 60, 22]]) for (const q of [x, x - b.w, x + b.w]) dune(b, q, hz + 6, w, h, 0.6, far);
      for (const [x, w, h] of [[-6, 62, 18], [74, 64, 16], [160, 66, 20], [234, 62, 18]]) dune(b, x, hz + 12, w, h, 0.7, mid);
      b.r(0, hz + 11, b.w, 6, '#eecb84');
      for (let i = 0; i < 4; i++) { const x = 97 + i * 13, y = Math.round(hz + 1 - 30 * Math.pow(Math.cos((Math.abs(x + 3 - 120) / 74) * Math.PI / 2), 1.3)); b.r(x, y, 7, 3, '#8a5a3c').p(x + 1, y - 1, '#8a5a3c').p(x + 5, y - 1, '#8a5a3c').r(x + 8, y - 3, 1, 4, '#8a5a3c').r(x + 8, y - 4, 3, 1, '#8a5a3c').r(x + 1, y + 3, 1, 3, '#8a5a3c').r(x + 5, y + 3, 1, 3, '#8a5a3c'); }      // 远处一队骆驼
    },
    near: (b, hz, gy) => {
      hills(b, hz + 16, 5, '#efca80', 2, b.h, '#ffe9b4');
      for (let y = hz + 12; y < b.h; y++) for (let x = 0; x < b.w; x++) if ((y + Math.round(3 * Math.sin(x * Math.PI / 30) + 2 * Math.sin(x * Math.PI / 12))) % 7 === 0) b.p(x, Math.max(y, hz + 17), 'rgba(196,140,78,0.42)');
      for (const [x, v] of [[36, 0], [118, 2], [196, 1]]) plant(b, palm(v), x, gy - 3);
      plant(b, camel(1, 0), 78, gy - 2);
      road(b, gy + 1, '#d9ae74', '#f2d19a', '#b58550');
    },
    weather: (g, W, H, t, k) => {                  // 风里的沙
      for (let i = 0; i < 14; i++) {
        const a = G.hash2(i, 71), c = G.hash2(i, 73);
        g.fillStyle = `rgba(255,240,200,${(0.6 * k * (0.5 + 0.5 * Math.sin(t * 2 + i))).toFixed(2)})`;
        g.fillRect(Math.round(G.wrap(a * W - t * (120 + 60 * c), W)), Math.round(H * 0.3 + c * H * 0.42), 5 + (i % 4) * 4, 1);
      }
    },
  };
  /** 贴着沙丘吹过去的沙。 */
  function drift(wg, cam, time) {
    const w = wg.canvas.width, h = wg.canvas.height;
    for (let i = 0; i < 16; i++) {
      const gust = 0.5 + 0.5 * Math.sin(time * 0.5 + i * 0.9), len = 5 + i % 4 * 4;
      const x = Math.floor(G.wrap(i * 91.7 + time * (46 + i % 5 * 9) - cam.x, w + len) - len), y = Math.floor(G.wrap(i * 57.3 + Math.sin(time * 1.1 + i) * 5 - cam.y, h));
      wg.fillStyle = `rgba(255,238,196,${(0.6 * gust).toFixed(3)})`;
      wg.fillRect(x, y, len, 1);
    }
  }
  /** 夜里一弯月牙。 */
  function moon(wg, cam, time, k) {
    const arc = (cx, cy, r, a, dip) => {                      // 一弯月牙；dip 是水里的倒影：上下颠倒，跟着水纹晃
      wg.fillStyle = `rgba(255,240,176,${a.toFixed(3)})`;
      for (let y = -r; y <= r; y++) {
        const o = Math.sqrt(Math.max(0, r * r - y * y)), q = Math.sqrt(Math.max(0, (r - 1) * (r - 1) - (y + r / 4) * (y + r / 4)));      // 外圈一个圆，里头挖掉一个偏右上的圆
        const x0 = -o, x1 = Math.min(o, r * 5 / 12 - q);
        if (o < 1 || x1 <= x0 || (dip && (y & 3) === 1)) continue;
        wg.fillRect(Math.round(cx + x0 + (dip ? Math.sin(time * 1.8 + y * 0.9) * 1.6 : 0)), cy + (dip ? -y : y), Math.max(1, Math.round(x1 - x0)), 1);
      }
    };
    arc(SUN - cam.x, 17 - cam.y, 12, k);
    arc(286 - cam.x, 256 - cam.y, 10, k * 0.8, true);
  }

  A.add('sand', {
    ground: {
      grass: ['#f7dc9c', '#eecb84', '#e0b56c', '#c08c4c'], wave: '#d9ab62', tuft: '#c9974e', flowers: ['#b98a4a', '#cfa25a', '#b98a4a', '#e8c987'], more: 0.93,
      dirt: ['#e6cfa6', '#d9bc8c', '#c0986a', '#96704a'], pebble: '#a8855c', bank: ['#a5c95a', '#86b148', '#5f8f3a'],
      shallow: ['#a2efe4', '#6fd8d2', '#46bcc4'], deep: ['#2fa3b6', '#2189a2', '#1a6f8a'],
    },
    folk: LOOKS,
    props: {
      yue: (b) => b.line(4, 19, 12, 13, WOODD).ell(5.5, 18.5, 3, 2.6, '#c9803a').ell(5.5, 18.5, 1, 1, WOODD).line(6, 17, 12, 12, WOOD).r(12, 11, 2, 2, WOODD),
      niu: (b) => b.ell(8, 17.5, 3.6, 2, '#4f9a4a').ell(8, 17, 2.8, 1.3, '#ff9a4a').p(7, 17, WOODD).p(9, 17, WOODD),
    },
    stranger: (k, n, shirt) => ({ hat: k < 3 ? 'turban' : 'veil', hatColor: ['#f4e8cc', '#e2a03c', '#c8553d', '#5fb0a8', '#8b6fc0'][n], cut: k < 3 ? 'robe' : 'dress', pantsColor: dim(PAL.cloth[shirt], 0.18) }),
    sprites: {
      adobe: (o) => adobe(o.v), oven: (o, t) => oven(fire(t)), bazaar: bazaarSand, pavilion, melons, rugs, naan, tent: (o) => tent(o.v), jars, palm: (o) => palm(o.v),
    },
    foot: { palm: 9 },
    horizon, rim,
    shop: {
      house: () => adobe(1), front: [3, 35, 60, 7, 31, 29], door: [14, 21], window: [45, 54], note: 30,
      clerk: { skin: 2, hair: 1, style: 'short', shirtColor: '#c8483a', pants: 1, apron: true, apronColor: '#fff3dc', hat: 'turban', hatColor: '#f4ead2' },
    },
    post: { lamp: '#5fd0c8', foot: CLAYD, cap: (b) => b.ell(7.5, 4.5, 2.4, 2.4, GOLD) },
    cart: (b) => { wagon(b, 6, 2, '#fff0d4'); b.r(40, 0, 1, 20, WOODD); for (let i = 0; i < 8; i++) b.r(32 + i, 1 + Math.round(Math.sin(i / 2)), 1, 7, '#3f9f9a'); },
    ride,
    card: { from: 150, sky: '#79c3dc', under: '#e9bd72', ground: '#eecb84', put: (at) => { at(adobe(1), 36, 81); at(palm(0), 10, 84); at(pavilion(), 104, 84); at(camel(1, 0), 156, 86); } },
    smoke: [[190, 82, 18]],                        // 馕坑
    over: drift, night: moon, song: 'sandy',
    gallery: () => [
      ...[0, 1].map((v) => ['土楼', adobe(v)]), ['香料摊', bazaarSand()], ['烤炉', oven(0)], ['泉边楼阁', pavilion()], ['卧着', camel(0, 0)], ['站着', camel(1, 1)], ['瓜', melons()], ['毯子', rugs()], ['馕', naan()],
      ...[0, 1].map((v) => ['帐篷', tent(v)]), ...[0, 1, 2].map((v) => [v === 2 ? '胡杨' : '棕榈', palm(v)]), ['坛子', jars()],
    ].map((q) => q.concat('sand')),
  });
  Object.assign(K, { dune, crag, adobe, clay, arch, lattice, peppers, pavilion, camel, palm, tent, oven });
})(globalThis.G = globalThis.G || {});
