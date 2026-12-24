// 竹溪这一镇的画：竹楼、摊子、茶寮、竹桥、竹筏、竹丛。外头的地在 art/groveland.js，会动的、路上、明信片在 art/groveair.js，熊猫在 art/grovepanda.js。
// 接口见 art/town.js 开头。
(function (G) {
  'use strict';

  const ID = 'grove', Px = G.Px, PAL = G.PAL, C = G.Color, A = G.TownArt, K = A.kit, L = G.GroveArt;
  const { lit, dim } = C, { slow, fire, jar } = K, { doorAt, windowAt } = G.Objects.kit, memo = Px.memo(), { out } = Px, { hash2 } = G, { q4, cane, clump, each } = L;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a', RED = '#d8453a', INDIGO = '#3a5a94';

  // 村里的地跟着四季走；三片另换颜色：竹林里一地落叶，茶山上的土路，蜂场的花
  const GROUND = {
    grass: ['#a9d968', '#8dc756', '#72b04b', '#4f8c40'], tuft: '#47853c', flowers: ['#fff8e8', '#ffe27a', '#f4a8b8', '#c8b4f0'], more: 0.92,
    dirt: ['#ddcb9a', '#c9b27e', '#ad945f', '#87734a'], pebble: '#9a9478', shallow: ['#b4ece4', '#84d4d0', '#5cbfc6'], deep: ['#54b8c4', '#3fa6b4', '#2f8ca2'], bank: ['#93cc5c', '#74b14e', '#548f45'],
    looks: {
      summer: { grass: ['#90cb58', '#74b64a', '#5a9d42', '#417e3a'], tuft: '#37743a', deep: ['#48acc0', '#3399b2', '#24809e'] },
      autumn: { grass: ['#cfc866', '#bfb858', '#a9a64c', '#7f8840'], tuft: '#8a8a3e', flowers: ['#fffbea', '#f0a03a', '#f2c24a', '#e2805a'], bank: ['#b8bc58', '#9aa24c', '#768442'] },
      snow: { grass: ['#fbfdff', '#edf3f8', '#d9e4ee', '#b3c4d4'], tuft: '#a3b4c0', flowers: ['#ffffff', '#ffffff', '#ffd65a', '#ffffff'], more: 0.95, dirt: ['#f0ebe2', '#dfd6c8', '#c6b9a6', '#a09080'], pebble: '#a89c92', shallow: ['#c4e6ea', '#9ed0d8', '#78b8c8'], deep: ['#6cacc0', '#5a9fb6', '#4687a2'], bank: ['#e4edf3', '#cbdae4', '#a9bfcc'] },
    },
    parts: [
      { at: [0, 22, 18, 26], grass: ['#c6bd74', '#aaa85c', '#8f974e', '#6a8044'], tuft: '#6f8a42', flowers: ['#e2d48a', '#cdb060', '#efe6a8', '#8fb05a'], more: 0.5,
        looks: { summer: { grass: ['#b4b466', '#96a254', '#7c9048', '#5a783e'] }, autumn: { grass: ['#dcc877', '#c8ae5e', '#ab934c', '#847a3e'], flowers: ['#f0e088', '#e2b850', '#fff2b0', '#c89a48'] }, snow: { grass: ['#f8fbfd', '#e8f0f4', '#d0dfe6', '#a8bfc8'], flowers: ['#c8c890', '#ffffff', '#b8c890', '#ffffff'], more: 0.7 } } },
      { at: [33, 5, 29, 16], grass: ['#dfcd98', '#ceb983', '#b59f69', '#8f8350'], tuft: '#8aa24e', flowers: ['#fffbea', '#a8cc64', '#e8dcae', '#a8cc64'], more: 0.9, looks: { snow: { grass: ['#f6f4ee', '#e8e4da', '#d2cabc', '#aaa294'], tuft: '#9cb09a' } } },
      { at: [35, 38, 27, 10], flowers: ['#ffe14a', '#ffb0c8', '#fff8e8', '#ffe14a'], more: 0.44, looks: { summer: { flowers: ['#d8b0f4', '#fff8e8', '#ff9ab8', '#d8b0f4'] }, autumn: { flowers: ['#fff8e8', '#ffd34a', '#fff8e8', '#ffb84a'] }, snow: { more: 0.9 } } },
    ],
  };
  // ---------- 竹子做的零件 ----------
  const AGED = ['#94743a', '#c6a656', '#e4cc84', '#f8ecbc'], FRESH = ['#55833a', '#86b04c', '#b9d670', '#e4f2a8'], STRAW = ['#6f5c34', '#94793f', '#b89a54', '#d8c07a', '#f0e0a6'];
  /** 一根横着的、一根竖着的竹竿，n 是粗细。 */
  const pole = (b, x, y, h, c = AGED, n = 3) => { b.r(x, y, n, h, c[1]).r(x, y, 1, h, c[2]).r(x + n - 1, y, 1, h, c[0]); for (let i = 3 + Math.floor(hash2(x, h) * 8); i < h - 1; i += 9) b.r(x, y + i, n, 1, c[3]).r(x, y + i + 1, n, 1, c[0]); };
  const beam = (b, x, y, w, c = AGED, n = 3) => { b.r(x, y, w, n, c[1]).r(x, y, w, 1, c[2]).r(x, y + n - 1, w, 1, c[0]); for (let i = 6 + (y * 5) % 7; i < w - 1; i += 11) b.r(x + i, y, 1, n, c[3]).r(x + i + 1, y, 1, n, c[0]); };
  /** 一面竹墙：一根挨一根。 */
  const wall = (b, x, y, w, h, c = AGED) => { for (let i = 0; i < w; i += 3) { pole(b, x + i, y, h, c, Math.min(3, w - i)); } b.r(x, y, w, 3, 'rgba(60,40,40,.28)'); };
  /** 草顶：两头翘，檐口垂着草须。half 檐口半宽，top 屋脊半宽。 */
  function thatch(b, cx, y, half, top, h, c = STRAW) {
    for (let i = 0; i < h; i++) {
      const k = i / (h - 1), w = Math.round(top + (half - top) * Math.pow(k, 1.25));
      for (let x = -w; x < w; x++) { const n = hash2(cx + x, i >> 2), up = Math.abs(x) > w - 4 && k > 0.85 ? 1 : 0; b.p(cx + x, y + i - up, c[i < 2 ? 4 : i % 6 === 5 ? 1 : n > 0.72 ? 3 : n < 0.2 || x > w * 0.62 ? 1 : 2]); }
    }
    for (let x = -half; x < half; x++) b.r(cx + x, y + h, 1, 1 + Math.floor(hash2(x, h) * 3), c[hash2(x, 7) > 0.5 ? 1 : 0]);
    b.r(cx - top - 2, y - 2, top * 2 + 4, 3, c[1]).r(cx - top - 2, y - 2, top * 2 + 4, 1, c[4]); for (let x = -top; x <= top; x += 6) b.r(cx + x, y - 3, 2, 5, c[0]);
  }
  /** 蓝印花布的棚子：一格一格白花。 */
  function cloth(b, x, y, w, h, c = INDIGO) {
    for (let i = 0; i < w; i++) { const sag = Math.round(2.4 * Math.sin(Math.PI * i / w)), hem = [2, 3, 3, 2, 1][i % 5]; b.r(x + i, y + sag, 1, h + hem, c).r(x + i, y + sag, 1, 1, lit(c, 0.5)).p(x + i, y + sag + h + hem - 1, '#eef4fa'); }
    for (let r = 0; r * 6 + 4 < h; r++) for (let i = 5 + (r % 2) * 5; i < w - 3; i += 10) { const q = y + 3 + r * 6 + Math.round(2.4 * Math.sin(Math.PI * i / w)); b.p(x + i, q, '#eef4fa').r(x + i - 1, q + 1, 3, 1, '#eef4fa').p(x + i, q + 2, '#eef4fa'); }
  }
  const lantern = (b, x, y, c = '#e8503c') => { b.r(x, y - 2, 1, 2, WOODD).r(x - 1, y, 3, 1, GOLD).ell(x + 0.5, y + 3.4, 3, 3, c).p(x - 1, y + 2, '#ffd8a0').r(x - 1, y + 6, 3, 1, GOLD).p(x, y + 7, GOLD); };
  const basket = (b, x, y, w, h, c = AGED) => { for (let i = 0; i < h; i++) { const k = Math.round(w * (0.5 - 0.09 * i / h)); for (let q = -k; q < k; q++) b.p(x + q, y + i, i === 0 ? c[3] : ((q >> 1) + (i >> 1)) % 2 ? c[1] : q > k * 0.4 ? c[0] : c[2]); } };
  const steam = (b, x, y, f) => { for (let i = 0; i < 3; i++) b.p(x + ((i + f) % 2), y - i * 2, '#ffffff').p(x + 1 - ((i + f) % 2), y - 1 - i * 2, 'rgba(255,255,255,.6)'); };

  // ---------- 房子 ----------
  /** 竹楼：架在桩子上，前头一道廊子。v 0 齐爷家，1 水边那座，2 空着的铺面。 */
  const house = (v) => memo('house:' + v, () => {
    const W = v === 2 ? 84 : 86, H = 82, b = Px.brush(W, H), m = W >> 1, c = v ? AGED : ['#8a8a44', '#b4b45c', '#d4d684', '#f0f2bc'];
    b.r(6, H - 12, W - 12, 11, '#54453a'); for (let x = 8; x < W - 10; x += 13) pole(b, x, H - 13, 13, AGED);      // 楼底下的桩子
    wall(b, 8, 36, W - 16, 30, c);
    b.r(8, 50, W - 16, 1, c[0]).r(8, 51, W - 16, 1, c[3]);
    if (v === 2) { windowAt(b, 50, 45, 13, 11); doorAt(b, 14, 43, 13, 23, '#8a6a3a'); }
    else {
      const dx = v ? 54 : 20;
      doorAt(b, dx, 42, 13, 24, v ? '#4f7f9a' : '#7a9a4a'); for (let i = 0; i < 13; i += 3) b.r(dx + i, 42, 1, 24, 'rgba(255,255,255,.2)');
      windowAt(b, v ? 18 : 48, 44, 14, 10); windowAt(b, v ? 38 : 68, 44, 9, 10);
      if (v) { b.line(16, 34, 50, 35, WOODD); each([[20, '#e8efe8'], [29, INDIGO], [38, '#e8a0a0']], (x, col) => b.r(x, 35, 7, 9, col).r(x, 35, 7, 1, lit(col, 0.5))); }      // 晾着的衣裳
      else each([[40, 39], [62, 38]], (x, y) => { b.r(x, y - 3, 1, 3, WOODD); basket(b, x, y, 9, 6, FRESH); });      // 檐下挂的篮子，一个个都长了耳朵
      if (!v) b.r(36, 38, 2, 2, FRESH[0]).r(42, 38, 2, 2, FRESH[0]);
    }
    thatch(b, m, 5, m - 1, v === 1 ? 20 : 25, 31, v === 1 ? ['#4f5f46', '#6a7f56', '#88a06a', '#a8bf86', '#cddcaa'] : STRAW);
    beam(b, 3, 66, W - 6); beam(b, 4, 57, W - 8, FRESH, 2); for (let x = 4; x < W - 5; x += 9) if (v !== 2 || x < 12 || x > 26) pole(b, x, 58, 9, FRESH, 2);
    const st = v === 2 ? 14 : v ? 54 : 20; b.clear(0, 0, 0, 0).r(st - 1, 56, 15, 10, v === 2 ? '#8a6a3a' : v ? '#4f7f9a' : '#7a9a4a').r(st + 6, 56, 1, 10, 'rgba(60,40,40,.3)');      // 门口那一截没有栏杆
    for (let i = 0; i < 4; i++) beam(b, st - 1, 67 + i * 4, 15, AGED, 3);                       // 竹梯
    if (v === 0) lantern(b, 12, 42); else if (v === 1) lantern(b, 76, 42, '#ffd27a');
    return out(b);
  });
  const TEA = ['..#...#..', '#########', '..#...#..', '....#....', '..##.##..', '##..#..##', '....#....', '.#######.', '...###...', '..#.#.#..', '##..#..##', '....#....'];
  /** 茶寮：两层草檐，敞着三面，挂一幅「茶」字幌子。 */
  const teahouse = (f) => memo('teahouse:' + f, () => {
    const W = 98, H = 84, b = Px.brush(W, H), m = 49;
    b.r(5, H - 8, W - 10, 7, '#a89c80').r(5, H - 8, W - 10, 2, '#d8ccaa').r(5, H - 2, W - 10, 1, '#7c705a');
    b.r(9, 40, W - 18, 36, '#5c4a3a').r(9, 40, W - 18, 6, '#46382e');
    wall(b, 34, 42, 30, 22, AGED);                                                              // 当中一架茶叶罐子
    b.r(34, 48, 30, 1, WOODD).r(34, 56, 30, 1, WOODD); for (let i = 0; i < 8; i++) { const x = 38 + (i % 4) * 7, y = i < 4 ? 48 : 56; b.r(x - 2, y - 5, 5, 5, ['#6f9a7f', '#c8a05a', '#8fb0b8', '#b8684a'][i * 3 % 4]).r(x - 1, y - 6, 3, 1, '#f4ead2').r(x - 1, y - 3, 3, 2, '#fff3dc'); }
    b.r(12, 64, W - 24, 10, WOOD).r(12, 64, W - 24, 2, PALE).r(12, 73, W - 24, 1, WOODD); for (let x = 18; x < W - 14; x += 8) b.r(x, 67, 1, 6, WOODD);
    b.ell(24, 60, 5, 4, '#6a5a50').ell(23, 58.6, 3, 1.6, '#9a8a7c').r(28, 58, 4, 2, '#6a5a50').r(22, 55, 4, 1, '#4a3c36'); steam(b, 24, 52, f); steam(b, 27, 50, 1 - f);      // 铜壶
    each([[72, 62], [79, 62]], (x, y) => b.r(x, y - 2, 5, 3, '#eef4f0').r(x, y - 2, 5, 1, '#a8cc64'));
    for (const x of [8, 31, 64, W - 11]) pole(b, x, 38, H - 45, FRESH);
    thatch(b, m, 24, m - 1, 36, 15);
    b.r(28, 17, 42, 8, '#5c4a3a'); for (let x = 30; x < 68; x += 6) b.r(x, 18, 4, 6, '#ffe9a8').r(x + 1, 18, 1, 6, '#c98a5a');
    thatch(b, m, 4, 34, 14, 14);
    b.r(84, 38, 1, 3, WOODD).r(79, 41, 12, 19, '#f7f2e2').r(79, 41, 12, 1, '#ffffff').r(79, 59, 12, 1, INDIGO); TEA.forEach((row, y) => [...row].forEach((q, x) => q === '#' && b.p(80 + x, 43 + y, INDIGO)));
    lantern(b, 20, 42); lantern(b, 70, 42, '#ffd27a');
    return out(b);
  });
  /** 茶山顶上的草亭。 */
  const teahut = () => memo('teahut', () => {
    const W = 68, H = 44, b = Px.brush(W, H);
    b.r(8, H - 6, W - 16, 5, '#a89c80').r(8, H - 6, W - 16, 1, '#d8ccaa').r(12, 32, W - 24, 3, WOOD).r(12, 32, W - 24, 1, PALE).r(14, 35, 2, 4, WOODD).r(W - 16, 35, 2, 4, WOODD);
    for (const x of [9, 23, 42, W - 12]) pole(b, x, 18, H - 23, FRESH);
    thatch(b, 34, 4, 33, 10, 16);
    lantern(b, 34, 23); basket(b, 47, 27, 8, 5); b.r(44, 26, 6, 1, '#a8cc64');
    return out(b);
  });

  // ---------- 摊子、灶、手上的活 ----------
  /** 筒婶的烤架：一排竹筒斜架在火上。 */
  const tubes = (f) => memo('tubes:' + f, () => {
    const W = 70, H = 58, b = Px.brush(W, H);
    b.r(5, 18, 60, 26, '#5c4a3a'); b.put(G.Sprites.char(A.LOOKS.tongshen).down[0], 42, 19);
    for (const x of [2, 65]) pole(b, x, 12, 45, FRESH);
    cloth(b, 0, 2, W, 13);
    b.r(38, 41, 28, 16, WOOD).r(38, 41, 28, 2, PALE).r(38, 55, 28, 2, WOODD); basket(b, 47, 36, 12, 6); each([[43, 34], [46, 33], [50, 34]], (x, y) => b.line(x, y, x + 4, y + 2, '#a8c8cc').p(x, y, '#ffe08a')); b.ell(59, 39, 4, 2, '#eef4f0').ell(59, 38.4, 3, 1, '#d8b04a');
    b.r(4, 48, 32, 9, '#8a8478').r(4, 48, 32, 2, '#b4aea0').r(4, 55, 32, 2, '#5f5a52');           // 石头垒的火塘
    const F = PAL.fire; for (let i = 0; i < 6; i++) { const x = 8 + i * 5, h = 3 + ((i * 7 + f * 3) % 4); b.ell(x, 47 - h * 0.3, 2.6, h, F[3]).ell(x, 47.5, 1.8, h * 0.7, F[2]).p(x, 46 - (i + f) % 2, F[0]); }
    pole(b, 4, 30, 19, AGED); pole(b, 33, 30, 19, AGED); beam(b, 2, 31, 36, AGED);
    for (let i = 0; i < 5; i++) { const x = 9 + i * 5; for (let k = 0; k < 17; k++) b.r(x + (k >> 3), 27 + k, 4, 1, k % 8 === 0 ? FRESH[3] : k > 11 ? ['#5c5a30', '#6f6a34'][f] : FRESH[1]).p(x + (k >> 3), 27 + k, FRESH[2]); b.r(x, 26, 4, 1, '#f4ead2'); }
    steam(b, 12, 24, f); steam(b, 24, 23, 1 - f);
    return out(b);
  });
  const market = () => memo('market', () => {
    const W = 84, H = 57, b = Px.brush(W, H);
    b.r(4, 16, 76, 28, '#5c4a3a').r(4, 16, 76, 5, '#46382e');
    each([[12, 22], [66, 21]], (x, y) => { b.ell(x, y + 3, 7, 3, AGED[1]).ell(x, y + 2, 5, 2.4, AGED[2]).ell(x, y, 2.4, 1.6, AGED[3]); });      // 挂着的斗笠
    each([[24, 24], [55, 23]], (x, y) => { b.r(x, y - 5, 1, 5, WOODD); basket(b, x, y, 10, 7, FRESH); });
    b.put(G.Sprites.char({ skin: 1, hair: 0, style: 'bun', shirtColor: '#c8704a', pants: 1, apron: true, apronColor: '#eef4fa' }).down[0], 34, 20);
    for (const x of [1, 28, 53, 80]) pole(b, x, 12, 44, AGED);
    cloth(b, 0, 3, 28, 11); cloth(b, 28, 2, 28, 11, '#4f8a6a'); cloth(b, 56, 3, 28, 11);
    b.r(3, 41, 78, 15, WOOD).r(3, 41, 78, 2, PALE).r(3, 54, 78, 2, WOODD); for (let i = 0; i < 78; i += 13) b.r(3 + i, 43, 1, 11, WOODD);
    basket(b, 12, 36, 14, 6); each([[8, 34], [12, 33], [16, 34]], (x, y) => b.r(x - 1, y - 3, 3, 5, '#bfa552').p(x, y - 4, '#7cc455').p(x - 1, y, '#8a5a40'));      // 笋
    basket(b, 27, 37, 12, 5); each([[24, 35], [28, 34], [31, 36]], (x, y) => b.ell(x, y, 2.6, 1.8, '#9a6a44').p(x - 1, y - 1, '#d8b088'));      // 香菇
    each([[56, '#6f9a7f'], [63, '#c8a05a'], [70, '#8fb0b8']], (x, c) => { b.r(x - 3, 34, 6, 7, c).r(x - 3, 34, 1, 7, lit(c, 0.4)).r(x - 2, 32, 4, 2, '#f4ead2').r(x - 2, 36, 4, 3, '#fff3dc').r(x - 1, 37, 2, 1, RED); });      // 茶叶罐
    each([[76, 38]], (x, y) => { b.r(x - 2, y - 3, 5, 6, '#f0a030').r(x - 2, y - 3, 1, 6, '#ffd27a').r(x - 2, y - 4, 5, 1, '#eef4fa'); });
    b.ell(44, 40, 5, 2, '#7a9a4a').ell(44, 39, 4, 1.4, '#a8cc64');
    return out(b);
  });
  /** 茶寮边上那口锅：泥灶，灶膛里亮着。 */
  const wok = (f) => memo('wok:' + f, () => {
    const b = Px.brush(36, 27), F = PAL.fire;
    b.r(3, 11, 30, 15, '#b08a64').r(3, 11, 30, 2, '#d8b88c').r(29, 12, 4, 14, '#8a6848').r(3, 24, 30, 2, '#6f5038'); for (let i = 0; i < 9; i++) b.r(5 + i * 3, 15 + (i * 5) % 8, 2, 1, '#96704c');
    b.ell(18, 21, 5.4, 5, '#3a2830').r(13, 21, 11, 5, '#3a2830').ell(18, 23.6, 4, 2.6, F[3]).ell(18 + f, 23, 2.6, 2.6, F[2]).p(18, 22 - f, F[0]);
    b.ell(18, 10, 15.5, 5.6, '#4c4a58').ell(18, 9, 14.4, 4.6, '#8a889a').ell(18, 9.6, 13, 3.8, '#3c3a48').ell(16, 10.4, 9, 2.4, '#55536a').ell(18, 11, 7, 1.6, '#5f8f44').r(13, 10, 3, 1, '#a8cc64').r(20, 11, 3, 1, '#86b04c');
    b.line(29, 7, 35, 2, WOODL).line(29, 8, 35, 3, WOOD); steam(b, 14, 6, f);
    return out(b);
  });
  /** 柜子：九只罐子，空了一只。 */
  const cabinet = () => memo('cabinet', () => {
    const b = Px.brush(22, 34);
    b.r(1, 1, 20, 32, WOOD).r(1, 1, 20, 2, PALE).r(2, 4, 18, 26, '#4a3630').r(1, 31, 20, 2, WOODD);
    for (let i = 0; i < 9; i++) { const x = 3 + (i % 3) * 6, y = 5 + Math.floor(i / 3) * 9, c = ['#8fae98', '#7f9f8c', '#a4bba4'][i % 3]; if (i % 3 === 0) b.r(2, y + 7, 18, 1, WOODL); b.r(x, y + 1, 5, 6, c).r(x, y + 1, 1, 6, lit(c, 0.5)).r(x + 1, y, 3, 1, i === 8 ? '#4a3630' : RED).r(x + 1, y + 3, 3, 2, '#fff3dc'); }
    return out(b);
  });
  const teaset = (f) => memo('teaset:' + f, () => {
    const b = Px.brush(34, 22);
    pole(b, 5, 9, 12, AGED); pole(b, 26, 9, 12, AGED); b.r(1, 7, 32, 4, AGED[1]).r(1, 7, 32, 1, AGED[3]).r(1, 10, 32, 1, AGED[0]); for (let i = 4; i < 32; i += 5) b.r(i, 8, 1, 2, AGED[0]);
    b.ell(17, 5, 4.4, 3, '#9a5a3c').ell(16, 4, 2.4, 1.2, '#c8886a').r(16, 1, 2, 1, '#6a3a28').r(21, 4, 3, 1, '#9a5a3c').p(24, 3, '#9a5a3c'); each([[6, 5], [27, 5]], (x, y) => b.r(x, y, 4, 2, '#eef4f0').r(x, y, 4, 1, '#a8cc64')); steam(b, 7, 3, f);
    return out(b);
  });
  const easel = () => memo('easel', () => { const b = Px.brush(22, 30); b.line(10, 2, 3, 28, WOODD).line(11, 2, 18, 28, WOODD).line(4, 28, 10, 4, WOODL).r(3, 5, 16, 15, WOODL).r(4, 6, 14, 13, '#fdfdf8').r(4, 6, 14, 1, '#ffffff').r(7, 12, 8, 1, '#f0f3ee').r(3, 20, 16, 2, WOOD).r(15, 17, 2, 1, RED); return out(b); });
  /** 采茶的背篓。 */
  const packs = () => memo('packs', () => { const b = Px.brush(20, 24); basket(b, 7, 9, 13, 14); b.ell(7, 8, 5.4, 2.6, '#5f9a44').p(4, 6, '#a8dc6a').p(8, 6, '#c4ec86').p(10, 7, '#a8dc6a'); basket(b, 15, 14, 9, 9, FRESH); b.ell(15, 13, 3.6, 1.8, '#7cb84c'); b.line(2, 9, 1, 20, RED); return out(b); });
  /** 齐爷的一摊：劈开的篾，编了一半的，长了耳朵。 */
  const splints = () => memo('splints', () => {
    const b = Px.brush(38, 30);
    for (let i = 0; i < 6; i++) b.line(2, 27 - i, 25, 22 - i * 2, FRESH[i % 3 ? 1 : 2]);
    for (let i = 0; i < 5; i++) b.line(4 + i, 26, 1 + i * 3, 8 + (i % 2) * 3, FRESH[2 + i % 2]);
    b.ell(28, 20, 7.4, 7, AGED[1]).ell(27, 19, 5.4, 5, AGED[2]).ell(23, 12.6, 2.4, 2.4, AGED[0]).ell(33, 12.6, 2.4, 2.4, AGED[0]); for (let y = 15; y < 26; y += 2) for (let x = 22 + (y & 2); x < 35; x += 4) b.r(x, y, 2, 1, AGED[0]);
    b.p(26, 18, '#3a2830').p(30, 18, '#3a2830'); for (const [x, y] of [[31, 9], [34, 11], [35, 15]]) b.line(30, 15, x, y, AGED[3]);
    return out(b);
  });

  // ---------- 拦着的口子 ----------
  const teagate = () => memo('teagate', () => {
    const b = Px.brush(22, 45);
    for (const y of [2, 14, 26, 36]) pole(b, 9 + (y % 3), y, 44 - y > 16 ? 16 : 44 - y, FRESH);
    b.r(8, 1, 6, 43, 'rgba(0,0,0,0)'); pole(b, 4, 4, 40, AGED); pole(b, 15, 4, 40, AGED); for (const y of [9, 20, 31]) beam(b, 2, y, 18, FRESH); each([[5, 10], [16, 10], [5, 32], [16, 32]], (x, y) => b.r(x - 1, y - 1, 3, 4, '#c8483a'));
    basket(b, 11, 21, 11, 10); b.line(8, 21, 11, 15, WOODD).line(14, 21, 11, 15, WOODD);
    return out(b);
  });
  /** 竹林外头一道矮篱笆。 */
  const fence = () => memo('fence', () => { const b = Px.brush(228, 22); for (let x = 1; x < 226; x += 6) pole(b, x, 3 + Math.round(hash2(x, 4) * 4), 18, hash2(x, 6) > 0.4 ? FRESH : AGED, 3); beam(b, 0, 9, 227, AGED); beam(b, 0, 16, 227, AGED); for (let x = 13; x < 224; x += 24) b.r(x, 8, 2, 5, RED); return out(b); });
  const culmbar = () => memo('culmbar', () => {
    const b = Px.brush(52, 34);
    for (const x of [3, 45]) pole(b, x, 2, 31, FRESH, 4);
    each([[9, 0], [17, 1], [25, -1]], (y, d) => { beam(b, 0, y + d, 52, d ? FRESH : AGED, 4); each([[4], [46]], (x) => b.r(x - 1, y + d - 1, 5, 6, RED).r(x - 1, y + d, 5, 1, '#f08a6a').r(x - 1, y + d + 3, 5, 1, '#8f302a')); });
    return out(b);
  });
  const beegate = () => memo('beegate', () => {
    const b = Px.brush(22, 60);
    for (let y = 2; y < 48; y += 15) { pole(b, 5, y, 18, AGED); pole(b, 14, y, 18, AGED); } for (const y of [8, 22, 36, 50]) beam(b, 2, y, 18, FRESH);
    b.r(3, 25, 16, 11, PALE).r(3, 25, 16, 1, '#fff0c8').r(3, 35, 16, 1, WOODD).ell(11, 31, 3.6, 2.4, '#ffc83a').r(10, 29, 1, 5, '#3a2830').r(12, 29, 1, 5, '#3a2830').ell(9, 28, 2, 1.4, '#ffffff').ell(13, 28, 2, 1.4, '#ffffff');
    return out(b);
  });

  // ---------- 蜂箱 ----------
  /** 一截空心的木桶，戴一顶草帽；snow 的日子裹着稻草。 */
  const skep = (b, x, y, s, cold) => {
    const [a, c, d] = [['#b98a54', '#d8ae74', '#8a6038'], ['#a8804a', '#ccA068', '#7c5632'], ['#c09a68', '#e0bc88', '#906a40']][s % 3];
    b.r(x - 6, y - 14, 12, 14, a).r(x - 6, y - 14, 2, 14, c).r(x + 3, y - 14, 3, 14, d); for (const k of [-11, -4]) b.r(x - 6, y + k, 12, 1, '#5f4630');
    if (cold) for (let i = 0; i < 12; i++) b.r(x - 6 + i, y - 12, 1, 10, STRAW[1 + (i * 7) % 3]);
    b.r(x - 2, y - 4, 4, 2, '#3a2830').r(x - 7, y, 14, 2, WOODD); for (let i = 0; i < 6; i++) b.r(x - 2 - i, y - 20 + i, 4 + i * 2, 1, STRAW[i % 2 ? 2 : 3]); b.r(x - 8, y - 14, 16, 1, STRAW[1]);
  };
  const hives = (v, cold) => memo(`hives:${v}:${cold}`, () => { const b = Px.brush(38, 26); skep(b, 9, 23, v, cold); skep(b, 28, 23, v + 1, cold); skep(b, 18, 25, v + 2, cold); return out(b); });
  /** 今天开的那只：箱子大些，边上搁着刀和碗。 */
  const hive = (cold) => memo('hive:' + cold, () => {
    const b = Px.brush(36, 27);
    b.r(4, 9, 22, 14, '#e8cf98').r(4, 9, 22, 2, '#fff0c8').r(4, 15, 22, 1, '#b8965c').r(22, 10, 4, 13, '#cbab70').r(4, 22, 22, 1, '#a07c48').r(11, 19, 8, 2, '#3a2830').r(2, 6, 26, 3, '#c8704a').r(2, 6, 26, 1, '#f0a07a').r(6, 23, 3, 3, WOODD).r(21, 23, 3, 3, WOODD).ell(15, 5, 4, 2, '#8a8478').ell(14, 4.4, 2, 1, '#c0bab0');
    if (cold) for (let i = 0; i < 20; i++) b.r(5 + i, 10, 1, 8, STRAW[1 + (i * 7) % 3]);
    b.ell(31, 23, 4, 2.4, '#eef4f0').ell(31, 22.4, 3, 1.4, '#f0a030').line(28, 17, 33, 21, '#c8ccd8');
    return out(b);
  });

  // ---------- 桥、竹筏 ----------
  /** 竹桥：一根根竹子横着扎，中间拱起一点。 */
  const bridge = () => memo('bridge', () => {
    const b = Px.brush(132, 42), hump = (x) => Math.round(3 * Math.sin(Math.PI * x / 131));
    for (let x = 0; x < 132; x += 4) { const y = 5 - hump(x), c = hash2(x, 3) > 0.7 ? FRESH : AGED; b.r(x, y + 1, 4, 34, c[1]).r(x, y + 1, 1, 34, c[2]).r(x + 3, y + 1, 1, 34, c[0]).r(x, y + 34, 4, 3, dim(c[0], 0.3)); for (const k of [9, 25]) b.r(x, y + k, 4, 1, RED).r(x, y + k + 1, 4, 1, '#8f302a'); if ((x >> 2) % 3 === 0) b.r(x, y + 17, 4, 1, c[3]); }
    for (let x = 2; x < 130; x += 16) { const y = 1 - hump(x); b.r(x, y, 3, 8, FRESH[1]).r(x, y, 1, 8, FRESH[2]); }
    for (let x = 0; x < 132; x++) b.r(x, 1 - hump(x), 1, 2, FRESH[(x % 13) ? 1 : 3]).p(x, 1 - hump(x), FRESH[2]);
    return b.c;
  });
  const rail = () => memo('rail', () => {
    const b = Px.brush(132, 15), hump = (x) => Math.round(3 * Math.sin(Math.PI * x / 131));
    for (let x = 2; x < 130; x += 16) { const y = 3 - hump(x); b.r(x, y, 3, 12, FRESH[1]).r(x, y, 1, 12, FRESH[2]).r(x + 2, y, 1, 12, FRESH[0]); }
    for (let x = 0; x < 132; x++) for (const [k, n] of [[3, 3], [9, 2]]) b.r(x, k - hump(x), 1, n, x % 13 ? FRESH[1] : FRESH[3]).p(x, k - hump(x), FRESH[2]).p(x, k + n - 1 - hump(x), FRESH[0]);
    return b.c;
  });
  /** 竹筏：side 头朝左，头上翘着。 */
  const raft = (way) => memo('raft:' + way, () => {
    if (way === 'side') {
      const b = Px.brush(42, 13);
      for (let r = 0; r < 4; r++) for (let x = r; x < 40 - r; x++) { const up = x < 8 ? Math.round((8 - x) * 0.42) : 0, y = 4 + r * 2 - up; b.r(x, y, 1, 2, (x + r * 5) % 11 === 0 ? FRESH[3] : FRESH[1]).p(x, y, FRESH[2]).p(x, y + 1, r === 3 ? FRESH[0] : FRESH[1]); }
      for (const x of [11, 32]) b.r(x, 3, 2, 10, WOODL).r(x, 3, 2, 1, PALE);
      return out(b);
    }
    const b = Px.brush(20, 38);
    for (let i = 0; i < 6; i++) { const x = 1 + i * 3, d = Math.abs(i - 2.5) * 1.1 | 0; b.r(x, d, 3, 36 - d, FRESH[1]).r(x, d, 1, 36 - d, FRESH[2]).r(x + 2, d, 1, 36 - d, FRESH[0]); for (let y = d + 4 + (i * 5) % 7; y < 34; y += 11) b.r(x, y, 3, 1, FRESH[3]); }
    for (const y of [8, 27]) b.r(0, y, 20, 2, WOODL).r(0, y, 20, 1, PALE);
    const c = out(b); return way === 'up' ? c : c;
  });
  const moored = () => memo('moored', () => { const b = Px.brush(44, 24); b.put(raft('side'), 0, 9); b.line(8, 20, 40, 1, AGED[1]).line(9, 20, 41, 1, AGED[2]).line(36, 14, 38, 3, RED); return b.c; });
  const gone = () => memo('gone', () => Px.brush(2, 2).c);      // 撑出去了，码头上就空着
  /** 溪里的石头：都有名有姓，看着也像。 */
  const stone = (v) => memo('stone:' + v, () => {
    const b = Px.brush([24, 21, 17][v], [17, 15, 12][v]), w = b.w / 2, h = b.h;
    b.ell(w, h * 0.62, w - 1, h * 0.38, '#6f8480').ell(w - 1, h * 0.5, w - 2.4, h * 0.36, '#9aaca4').ell(w - 2, h * 0.36, w * 0.56, h * 0.17, '#cdd8cc').ell(w + w * 0.3, h * 0.24, w * 0.4, h * 0.13, '#7cab58');
    const y = Math.round(h * 0.56), x = Math.round(w - 1);
    b.r(x - 4, y, 3, 1, '#3f5450').r(x + 2, y, 3, 1, '#3f5450').r(x - 1, y + 3, v ? 2 : 3, 1, '#5a6f6a');
    if (v === 1) b.p(x + 5, 2, '#ff9ab8').p(x + 4, 3, '#ff9ab8').p(x + 6, 3, '#ff9ab8').p(x + 5, 4, '#ff9ab8').p(x + 5, 3, GOLD);      // 媳妇头上一朵花
    const c = out(b), o = Px.brush(c.width + 6, c.height + 2); o.ell(o.w / 2, o.h - 4, o.w / 2, 3.4, 'rgba(232,252,250,.75)').put(c, 3, 0).r(4, o.h - 3, o.w - 8, 2, 'rgba(232,252,250,.8)');
    return o.c;
  });
  /** 竹叶折的小船。 */
  const leafboat = ([dk, md, lt], f) => memo('leafboat:' + f, () => {
    const b = Px.brush(11, 11), y = 6 + (f % 2);
    b.r(1, y, 9, 1, lt).r(2, y + 1, 8, 1, md).r(3, y + 2, 6, 1, dk).p(0, y - 1, lt).p(10, y - 1, md).line(5, y - 1, 5, y - 5, dk).r(6, y - 5, 3, 1, lt).r(6, y - 4, 3, 1, md).r(6, y - 3, 2, 1, md);
    const c = Px.out(b), o = Px.brush(11, 11); o.put(c, -1, -1); if (f === 3) o.r(8, 0, 1, 5, '#ffffff').r(6, 2, 5, 1, '#ffffff');
    return o.c;
  });
  /** 冒头的笋：土拱开了一道缝。 */
  const sprout = (v) => memo('sprout:' + v, () => {
    const b = Px.brush(16, 12);
    b.ell(8, 9, 7, 2.8, '#7a5a3a').ell(7.4, 8.4, 5.6, 2, '#a07c50').line(2, 9, 6, 7, '#5a4028').line(10, 8, 14, 9, '#5a4028');
    b.r(6, 3, 4, 6, '#a88a4a').r(7, 2, 2, 7, '#c8ac64').r(9, 4, 1, 5, '#7a5a34').p(6, 4, '#7a4a3a').p(8, 1, '#7cc455').p(7, 0, '#a8dc6a').p(9, 1, '#5fae4a').r(6, 6, 4, 1, '#7a5a3a'); if (v) b.p(11, 2, '#ffffff').p(12, 3, '#fff6c8').p(10, 3, '#fff6c8').p(11, 4, '#fff6c8').p(11, 3, '#ffffff');
    return b.c;
  });

  /** 能采的一丛茶：圆圆一蓬，顶上一层新冒的嫩尖。 */
  const teabush = (v, look) => memo(`teabush:${v}:${look}`, () => {
    const [ga, dk, md, lt, tip] = q4(look === 'snow' ? 'spring' : look).tea, b = Px.brush(26, 20), m = 13;
    b.ell(m, 14, 11, 5, ga).ell(m, 11, 11, 6.4, dk).ell(m - 1, 10, 9.6, 5.4, md).ell(m - 2, 8.4, 7, 3.4, lt);
    for (let i = 0; i < 26; i++) { const x = 3 + hash2(i, v + 301) * 19, y = 6 + hash2(i, v + 303) * 10; b.r(x, y, 2, 1, i % 3 ? dk : lt); }
    for (let i = 0; i < 7; i++) { const x = Math.round(3 + i * 3 + hash2(i, v + 305) * 2), y = Math.round(5 + Math.abs(i - 3) * 0.9 + hash2(i, v + 307) * 2); b.r(x, y - 3, 1, 4, tip).p(x - 1, y - 2, tip).p(x + 1, y - 3, '#f0ffb8').p(x + 1, y - 1, lt); }
    if (look === 'snow') b.ell(m - 4, 15, 4, 1.4, '#ffffff').ell(m + 6, 13, 3, 1.4, '#ffffff'); else if (look === 'autumn') each([[8, 11], [17, 13], [13, 9]], (x, y) => b.r(x, y, 3, 2, '#fffbea').p(x + 1, y + 1, GOLD));
    return out(b);
  });
  /** 两朵竹荪，撑着白网兜。 */
  const VEIL = [['.....ooo.....', '...ooOOooo...', '..oOOOOoooo..', '..oOOoooogg..', '..gooooooggg.', '...gwWWsgg...', '....wWWs.....', '...W.WWs.s...', '..W.wWWsW.s..', '..wW.WWs.sW..', '.W.wWWWsW.s..', '.wW.WWWs.sW..', 'W.WwWWWsW.sW.', 'wW.WwWWsWs.sW', 'WwWwWWWsWsWss', '.....WWs.....', '.....WWs.....'],
    ['...ooo...', '..oOOooo.', '.oOOooog.', '.ggooogg.', '...WWs...', '..W.Ws.s.', '.W.wWsW.s', '.wW.Ws.sW', 'W.WwWsWs.', 'WwWWWssWs', '...WWs...']];
  const veil = () => memo('veil', () => {
    const [a, c] = VEIL.map((rows) => out(Px.map(rows, { o: '#5f6e42', O: '#9aab6c', g: '#414c2e', w: '#ececdc', W: '#ffffff', s: '#cfd2bc' }))), b = Px.brush(27, 20);
    return b.ell(13, 18, 12, 1.8, 'rgba(60,60,30,.3)').put(c, 15, 20 - c.height).put(a, 0, 19 - a.height).c;
  });

  // ---------- 竹林里 ----------
  /** 站着的竹丛。look 是哪一季；冬天压着雪弯下来，弹起来过的（up）又直了。 */
  const stand = (v, look, up) => memo(`stand:${v}:${look}:${up}`, () => {
    const q = q4(look), bow = look === 'snow' && !up, W = bow ? 70 : 60, b = Px.brush(W, 82), m = W / 2, L4 = [[[-5, 62, -14], [4, 70, 12], [0, 76, -4]], [[-6, 66, -10], [5, 60, 17], [1, 77, 6]], [[-4, 74, -7], [6, 63, 13]], [[-6, 58, -17], [0, 77, 3], [6, 68, 14]]][v % 4];
    b.ell(m, 79, 13, 2.4, 'rgba(60,70,40,.35)');
    for (const [dx, h, lean] of L4) cane(b, m + dx, 79, bow ? h * 0.86 : h, bow ? (v % 2 ? 1 : -1) * (19 + Math.abs(lean) * 0.5) : lean, { thick: 4, tip: bow ? 0.44 : 0.9, from: 0.4, wide: 7, n: 13, shook: up }, q, v * 11 + h);
    if (q.cap) b.ell(m, 80, 10, 1.6, '#ffffff'); else each([[-9, 1], [8, 2], [-3, 3]], (dx, k) => b.line(m + dx, 80, m + dx - 2 + k, 75, q.leaf[k]));
    return b.c;
  });
  /** 竹丛分两截：part 0 是站在地上的竿子，1 是头顶上的梢，见 places/grove.js 的 CULMS。 */
  const half = (v, look, up, part) => memo(`half:${v}:${look}:${up}:${part}`, () => { const c = stand(v, look, up), b = Px.brush(c.width, part ? CUT : c.height - CUT); b.g.drawImage(c, 0, part ? 0 : -CUT); return b.c; });
  const CUT = 50, sprung = (key) => !!G.GroveBamboo.up[key];
  /** 头顶上的竹梢：一大片叶子，人走到底下就淡下去。 */
  const canopy = (v, look) => memo(`canopy:${v}:${look}`, () => {
    const q = q4(look), b = Px.brush(88, 58);
    for (let i = 0; i < 9; i++) { const c = clump(look, [42, 32, 42][i % 3], (i + v) % 4, i % 3 - 1), x = 20 + (i * 29 + v * 17) % 44, y = 30 + (i * 13) % 22; b.g.drawImage(c, 0, 0, c.width, c.height - 17, Math.round(x + 5 - c.width / 2), y - c.height + 26, c.width, c.height - 17); }
    return b.c;
  });

  A.add(ID, {
    seasons: true, ground: GROUND,
    folk: {
      tongshen: { skin: 2, hair: 1, style: 'bun', shirtColor: '#5f9a58', pantsColor: '#3f5f44', apron: true, apronColor: '#f0e2b8' },
      qinggu: { skin: 1, hair: 1, style: 'long', shirtColor: '#3f68a8', pantsColor: '#2c4674', hat: 'band', hatColor: RED, apron: true, apronColor: '#8fb6d8' },
      shuibo: { skin: 2, hair: 4, style: 'short', shirtColor: '#7f93a0', pantsColor: '#4a5a68', hat: 'straw', beard: true },
      amao: { skin: 1, hair: 0, style: 'short', shirtColor: '#e09a3f', pantsColor: '#6a5a3a', hat: 'band', hatColor: '#5f9a58' },
      qiye: { skin: 1, hair: 4, style: 'bun', shirtColor: '#b8a070', pantsColor: '#7a6a48', beard: true, apron: true, apronColor: '#6a7a5a' },
      laoxian: { skin: 1, hair: 0, style: 'bun', shirtColor: '#8a6a9a', pantsColor: '#5a4668', cut: 'robe' },
      yangfeng: { skin: 2, hair: 1, style: 'short', shirtColor: '#e6d6a4', pantsColor: '#a08a58', hat: 'veil', hatColor: '#f4efe0' },
      baihua: { skin: 0, hair: 4, style: 'bun', shirtColor: '#e8ecee', pantsColor: '#a8b4bc', cut: 'robe', beard: true },
    },
    props: {
      tongshen: (b) => b.r(4, 16, 8, 3, FRESH[0]).r(4, 16, 8, 1, FRESH[1]).r(7, 16, 1, 3, '#2f6a3a').r(11, 16, 1, 3, AGED[2]),
      qinggu: (b) => b.r(10, 14, 5, 5, AGED[1]).r(10, 14, 5, 1, AGED[2]).r(10, 16, 5, 1, AGED[0]).r(11, 13, 3, 1, FRESH[1]).p(12, 12, FRESH[2]),
      shuibo: (b) => b.line(14, 1, 14, 21, AGED[1]).p(14, 7, AGED[0]).p(14, 14, AGED[0]),
      amao: (b) => b.line(14, 12, 14, 21, WOOD).line(10, 14, 15, 12, PAL.iron).line(10, 15, 12, 14, PAL.iron),
      qiye: (b) => b.ell(8, 17.4, 4, 2.6, AGED[1]).r(5, 16, 7, 1, AGED[3]).p(6, 18, AGED[0]).p(8, 18, AGED[0]).p(10, 18, AGED[0]).line(11, 15, 14, 11, AGED[2]),
      laoxian: (b) => b.r(9, 15, 4, 3, '#fffaf0').r(9, 15, 4, 1, '#a8c05a').p(13, 16, '#fffaf0').p(10, 13, '#ffffff'),
      yangfeng: (b) => b.line(12, 17, 12, 20, WOOD).r(10, 15, 5, 2, '#e8b84a').r(10, 14, 5, 1, '#fff0b8'),
      baihua: (b) => b.r(3, 15, 8, 6, '#fffaf0').r(3, 20, 8, 1, '#d8dcd8').line(13, 12, 11, 17, WOODD),
    },
    snow: { bamhouse: 2, teahouse: 2, tubestove: 1, bazaar: 1, teahut: 2, hive: 1, hives: 1, cabinet: 1, teagate: 1, culmbar: 1, beegate: 1, splints: 1, baskets: 1, fence: 1 },
    sprites: {
      bamhouse: (o) => house(o.v), teahouse: (o, t) => teahouse(slow(t * 2, 0)), teahut, tubestove: (o, t) => tubes(fire(t)), bazaar: market, wok: (o, t) => wok(fire(t)), cabinet, teaset: (o, t) => teaset(slow(t * 2, 1)), easel, baskets: packs, splints,
      teagate, culmbar, fence, beegate, hives: (o, t, e) => hives(o.v, e.look === 'snow'), hive: (o, t, e) => hive(e.look === 'snow'), bridge, rail, raft: () => (G.Outing.run ? gone() : moored()),
      wild: (o, t, e) => (o.item === 'grovenet' ? veil() : teabush((o.x + o.y) % 3, e.look)),
      culm: (o, t, e) => half(o.v, e.look, sprung(G.GroveBamboo.key(o)), 0), crown: (o, t, e) => half(o.v, e.look, sprung(o.root), 1), canopy: (o, t, e) => canopy(o.v, e.look),
    },
    foot: { culm: 11, wild: 0 },
    post: { lamp: '#ffe9a8', foot: '#8a9a84', cap: (b) => { b.r(6, 5, 3, 30, FRESH[1]).r(6, 5, 1, 30, FRESH[2]).r(8, 5, 1, 30, FRESH[0]); for (const y of [12, 21, 30]) b.r(6, y, 3, 1, FRESH[3]); b.line(8, 5, 12, 2, '#5fae4a').line(7, 5, 3, 2, '#7cc455').line(7, 4, 8, 0, '#a8dc6a'); } },
    cart: (b) => { K.wagon(b, 5, 2, '#d8c98a'); for (let i = 0; i < 28; i += 4) b.line(9 + i, 6, 9 + i, 18, 'rgba(120,96,50,.35)'); },
    shop: { house: () => house(2), front: [20, 40, 62, 8, 30, 46], door: [14, 23], window: [50, 45], note: 34, clerk: { skin: 1, hair: 0, style: 'bun', shirtColor: '#4f9a6a', pants: 1, apron: true, apronColor: '#fff3dc', hat: 'band', hatColor: '#e8604c' } },
    out: {
      board: raft, stand: true, rock: stone, mound: sprout, soil: ['#a07c50', '#7a5a3a', '#c8ac64'], gem: leafboat, gems: [['#2f6b45', '#69b453', '#d2f09a']], lane: null, ridge: ['#ffffff', '#a8e4e4', '#2f8ca2'],
      dust: ['#ffffff', '#d8f6f6', '#a8e4e8'], mark: ['rgba(255,255,255,0)', 'rgba(255,255,255,0)'],
    },
    gallery: () => [...[0, 1, 2].map((v) => ['竹楼', house(v)]), ['茶寮', teahouse(0)], ['草亭', teahut()], ['烤架', tubes(0)], ['市集', market()], ['炒茶锅', wok(0)], ['柜子', cabinet()], ['茶桌', teaset(0)], ['画架', easel()], ['背篓', packs()], ['篾', splints()], ['茶山门', teagate()], ['竹栅', culmbar()], ['篱笆', fence()], ['蜂场门', beegate()], ['蜂桶', hives(0, false)], ['蜂箱', hive(false)], ['竹桥', bridge()], ['栏杆', rail()], ['竹筏', moored()], ...['side', 'down', 'up'].map((w) => ['竹筏', raft(w)]), ...[0, 1, 2].map((v) => ['石头', stone(v)]), ['笋', sprout(1)], ['茶丛', teabush(0, 'spring')], ['竹荪', veil()], ...[0, 1, 2, 3].map((v) => ['竹丛', stand(v, 'summer', false)]), ['压雪的', stand(0, 'snow', false)], ['弹起来的', stand(0, 'snow', true)], ['竹梢', canopy(0, 'summer')]],
  });
})(globalThis.G = globalThis.G || {});
