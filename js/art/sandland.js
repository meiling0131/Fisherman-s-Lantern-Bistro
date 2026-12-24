// 月牙镇外头的画：鸣沙山和梯子、石窟的崖、葡萄沟、驼队营地，月牙儿，坡上的板子和五色的亮片。
// 镇子本身在 art/sand.js；壁画、送的几样家具、小图标在 art/sandlore.js。规则和地图在 places/sand.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, A = G.TownArt, V = G.OutingArt, K = A.kit;
  const { lit, dim } = C, { clay, arch, peppers, awning, jar, fire, slow } = K, memo = Px.memo(), { out } = Px;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a', RED = '#d2453a', TEAL = '#3f9a9a';
  const CLAY = '#e2b981', CLAYL = '#f3d6a4', CLAYD = '#c4935d', CLAYDD = '#96683f', SHADE = 'rgba(92,54,32,.32)';
  const LEAF = ['#2f6a3a', '#4f9a48', '#8cc860'], PURPLE = ['#4a3478', '#7a5ab0', '#c0a4e8'], GREEN = ['#5f8f3a', '#a4d05a', '#e4f6a0'];
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 鸣沙山 ----------
  // 头一道脊就是爬上去的那条路，拐到顶上往东去；后头几道把整座山铺满。
  const DUNES = [
    { up: 92, down: 190, at: [[590, 436, 4, 40, 40], [612, 384, 34, 84, 100], [632, 340, 52], [662, 288, 70], [694, 236, 84], [724, 190, 94, 88], [748, 156, 100, 80], [790, 136, 104, 70], [868, 132, 108, 68], [900, 98, 108, 40], [950, 84, 106, 20], [1040, 88, 98, 16], [1160, 96, 88, 16]] },
    { up: 44, down: 60, at: [[1012, 196, 20], [1080, 206, 58], [1160, 204, 66]] },
    { up: 40, down: 62, at: [[838, 262, 24], [910, 268, 56], [1000, 262, 66], [1090, 250, 66], [1160, 236, 64]] },
    { up: 44, down: 46, at: [[676, 372, 22], [760, 350, 52], [860, 352, 60], [960, 354, 54], [1040, 366, 22]] },
    { up: 40, down: 30, at: [[1010, 404, 16], [1080, 410, 34], [1160, 402, 38]] },
  ];
  const SANDS = ['#bf8048', '#cf9255', '#dba468', '#e4b577', '#eecb84', '#f3d694', '#f8e0a4', '#fce9b8', '#fff2d0'];
  /** 山顶衬在天边前头的那道边。 */
  const SUMMIT = [[690, 106], [720, 92], [760, 77], [810, 69], [880, 68], [950, 70], [1040, 76], [1160, 88]];
  const summit = (x) => { const i = SUMMIT.findIndex((p) => p[0] > x); if (i < 1) return -1; const [ax, ay] = SUMMIT[i - 1], [bx, by] = SUMMIT[i], t = (x - ax) / (bx - ax); return ay + (by - ay) * t * t * (3 - 2 * t); };
  function dunes(b) {
    const wave = (x, y, d, tone) => { if (Math.abs(tone) < 0.14) return 0; const u = d + 4 * Math.sin((x + y) / 23) + 2.5 * Math.sin((x - y) / 11), k = ((u % 9) + 9) % 9; return k < 1 ? -1.1 : k < 2 && tone > 0 ? 0.6 : 0; };
    V.relief(b, DUNES, SANDS, { rim: '#fff6dc', wave, sky: summit });
  }
  /** 扒出来的梯子，一级一级横在沙脊上，从山脚铺到山顶。 */
  const STEPS = [[616, 384], [624, 352], [636, 330], [648, 312], [664, 284], [680, 262], [696, 232], [712, 208], [728, 184], [744, 160], [758, 140], [774, 122]];
  const ladder = () => memo('ladder', () => {
    const b = Px.brush(192, 288), at = [];
    for (let i = 1; i < STEPS.length; i++) { const [ax, ay] = STEPS[i - 1], [bx, by] = STEPS[i], n = Math.hypot(bx - ax, by - ay); for (let s = 0; s < n; s++) at.push([ax + (bx - ax) * s / n - 604, ay + (by - ay) * s / n - 104]); }
    for (const d of [-7, 7]) at.forEach(([x, y]) => b.r(x + d, y, 2, 2, d < 0 ? WOODL : WOOD).p(x + d + 1, y + 1, WOODD));      // 两边的长杆
    for (let i = 4; i < at.length - 2; i += 7) {
      const [x, y] = at[i], k = G.hash2(i, 5), cut = k > 0.72 ? 4 : 0;                                                     // 有几级还埋着半截
      b.r(x - 8, y + 2, 18 - cut, 2, SHADE).r(x - 9, y - 1, 19 - cut, 3, WOOD).r(x - 9, y - 1, 19 - cut, 1, PALE).r(x - 9, y + 1, 19 - cut, 1, WOODD).p(x - 7, y, WOODD).p(x + 6 - cut, y, WOODD);
      if (cut) b.ell(x + 8, y + 1, 4, 2, '#f8e0a4');
    }
    return b.c;
  });
  /** 沙子埋住的山脚，只露出一截梯子头。 */
  const drift = () => memo('drift', () => {
    const b = Px.brush(60, 32);
    b.line(33, 18, 41, 0, WOODL).line(34, 18, 42, 0, WOOD).line(43, 20, 50, 3, WOODL).line(44, 20, 51, 3, WOOD);
    each([[37, 11, 46, 13], [40, 5, 49, 7]], (x0, y0, x1, y1) => b.line(x0, y0, x1, y1, PALE).line(x0, y0 + 1, x1, y1 + 1, WOODD));
    b.ell(30, 25, 29, 7, '#c98d52').ell(27, 22, 26, 8.6, '#e4b577').ell(22, 19, 18, 7.4, '#f3d694').ell(18, 16.5, 11, 4.6, '#fce9b8').ell(43, 22, 12, 5, '#dba468').ell(41, 20.6, 8, 3, '#f3d694');
    each([[8, 22, 13], [16, 25, 15], [34, 25, 13], [26, 20, 9], [46, 26, 8]], (x, y, w) => b.r(x, y, w, 1, '#d9ab62'));
    return out(b);
  });
  /** 坡顶插着旗，靠着几块滑沙的板子。 */
  const sleds = (f) => memo('sleds:' + f, () => {
    const b = Px.brush(40, 38);
    b.r(33, 0, 2, 36, WOOD).r(33, 0, 1, 36, WOODL); for (let i = 0; i < 12; i++) b.r(32 - i, 2 + Math.round(i * 0.35 + Math.sin(i / 2 + f * 2)), 1, 9 - Math.round(i * 0.7), i % 5 === 4 ? '#f28a72' : RED);
    b.r(1, 20, 28, 3, WOOD).r(1, 20, 28, 1, PALE).r(2, 20, 3, 16, WOOD).r(25, 20, 3, 16, WOOD).r(2, 20, 1, 16, WOODL).r(25, 20, 1, 16, WOODL);
    each([[4, RED, GOLD, 0], [12, TEAL, '#fff3dc', 2], [20, '#e8a83a', '#8a4a8a', 1]], (x, col, line, d) => b.r(x + 1, 11 + d, 6, 1, lit(col, 0.4)).r(x, 12 + d, 8, 24 - d, col).r(x, 12 + d, 1, 24 - d, lit(col, 0.45)).r(x + 7, 12 + d, 1, 24 - d, dim(col, 0.25)).r(x + 1, 17 + d, 6, 2, line).r(x + 3, 21 + d, 2, 12 - d, dim(col, 0.12)));
    return out(b);
  });
  const rock = (v) => memo('rock:' + v, () => { const b = Px.brush(20, 16); K.crag(b, 10, 13, v + 4, 0.62 + v * 0.08); return out(b); });

  /** 泉边的芦苇，风一吹就晃。 */
  const reeds = (v, f) => memo(`reeds:${v}:${f}`, () => {
    const b = Px.brush(26, 26);
    for (let i = 0; i < 6; i++) {
      const x = 5 + i * 3 + (i & 1), h = 10 + Math.round(G.hash2(i, v + 31) * 10), tip = x + Math.round(G.hash2(i, v + 33) * 4 - 1) + f;
      b.line(x, 25, tip, 25 - h, LEAF[i % 3 ? 1 : 0]).line(x, 25, x + (i % 2 ? 4 : -4), 17 + (i % 3) * 2, LEAF[i % 3 ? 2 : 1]);
      if (i % 2) b.r(tip - 1, 20 - h, 3, 6, '#b07a3e').r(tip - 1, 20 - h, 1, 5, '#e2b878').p(tip, 19 - h, LEAF[2]);
    }
    return b.c;
  });

  // ---------- 驼队营地 ----------
  function ring(b, lay) {                                        // 一圈石头，中间是灰、是火
    b.ell(17, 25, 13, 6, '#5a4a50').ell(17, 25.6, 10.5, 4.4, lay);
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, x = 17 + Math.cos(a) * 13.4, y = 25 + Math.sin(a) * 6.2; b.ell(x, y, 3.2, 2.6, '#8a8496').ell(x - 0.6, y - 0.8, 2, 1.4, '#c4bec8'); }
  }
  const ash = () => memo('ash', () => { const b = Px.brush(34, 33); ring(b, '#a49a98'); b.line(10, 24, 20, 27, '#3a2c34').line(15, 28, 25, 24, '#4a3a40').r(13, 25, 3, 1, '#d8d0cc').r(20, 26, 3, 1, '#d8d0cc'); return out(b); });
  const campfire = (f) => memo('campfire:' + f, () => {
    const b = Px.brush(34, 40), F = PAL.fire, s = f ? 1 : -1;
    const c = Px.brush(34, 33); ring(c, '#3a2430'); b.put(c.c, 0, 7);
    b.line(17, 1, 3, 30, WOODD).line(18, 1, 4, 30, WOOD).line(16, 1, 30, 30, WOODD).line(17, 1, 31, 30, WOOD).r(17, 3, 1, 8, PAL.iron);      // 三根杆子吊着一口锅
    b.line(9, 33, 24, 28, WOODD).line(9, 32, 24, 27, WOOD).line(11, 27, 25, 33, WOODD).line(11, 26, 25, 32, WOODL);
    b.ell(17, 28, 8, 5.4, F[3]).ell(17 + s, 24.6, 5.6, 6.6, F[2]).ell(17 - s, 26, 4, 5.4, F[1]).ell(17, 28, 2.4, 3, F[0]).p(17 + s * 5, 19, F[2]).p(17 - s * 4, 17, F[1]).r(17 + s * 2, 18, 1, 3, F[2]);
    b.ell(17, 14.5, 6.6, 5, '#3a3444').r(10, 11, 14, 2, '#5a5468').r(10, 11, 14, 1, '#8a8496').ell(14, 14, 1.6, 2.4, '#6a6478').r(12, 10, 10, 1, '#f2dcb0');
    return out(b);
  });
  /** 货垛：一捆捆的料子垒成墙，前头铺张毯子，摆着换的东西。 */
  const caravan = () => memo('caravan', () => {
    const b = Px.brush(58, 62);
    const bale = (x, y, w, h, c, r) => { b.r(x, y, w, h, c).r(x, y, w, 2, lit(c, 0.35)).r(x, y, 1, h, lit(c, 0.25)).r(x + w - 3, y, 3, h, dim(c, 0.22)).r(x, y + h - 2, w, 2, dim(c, 0.3)); for (let i = 1; i < 3; i++) b.r(x + Math.round(w * i / 3), y, 2, h, r); b.r(x, y + Math.round(h / 2), w, 1, r); };
    for (const x of [1, 54]) b.r(x, 10, 3, 50, WOOD).r(x, 10, 1, 50, WOODL);
    b.r(4, 18, 50, 26, '#7a4a44');
    bale(5, 30, 17, 16, '#b8683a', '#f4ead2'); bale(22, 31, 15, 15, '#4f7fb0', '#f2d45c'); bale(37, 30, 17, 16, '#7a9a4a', '#f4ead2'); bale(9, 18, 15, 13, '#8a4a90', '#f0b83c'); bale(24, 19, 14, 12, '#d8a04a', '#8a3a34'); bale(38, 18, 13, 13, '#c0443c', '#f4ead2');
    awning(b, 0, 3, 58, 13, '#e08a3a', '#fff3dc');
    K.glassLamp(b, 28, 22, '#ffb45a');
    b.r(3, 45, 52, 13, '#a8343a').r(3, 45, 52, 2, '#e8604e').r(3, 56, 52, 2, '#6f2430').r(5, 48, 48, 1, GOLD).r(5, 54, 48, 1, GOLD); for (let i = 7; i < 52; i += 6) b.r(i, 50, 3, 3, i % 12 === 7 ? '#fff3dc' : TEAL);
    for (let i = 3; i < 55; i += 2) b.r(i, 58, 1, 2, '#f4ead2');
    jar(b, 10, 49, 4.4, '#b8683a'); jar(b, 47, 49, 4.6, '#6f8fa8');
    b.ell(21, 47, 5, 3.6, '#e8d4a8').ell(21, 44.6, 4, 1.8, '#3a2c34').p(20, 44, '#8a7a7a').p(22, 45, '#8a7a7a');                                     // 一口袋胡椒
    b.ell(35, 47, 5, 3.6, '#e8d4a8').ell(35, 44.6, 4, 1.8, '#a8743a').p(34, 44, PALE).p(36, 45, PALE);
    b.r(27, 38, 2, 9, '#b8862a').r(23, 38, 10, 1, GOLD).line(23, 39, 22, 42, '#b8862a').line(33, 39, 34, 42, '#b8862a').r(20, 42, 5, 1, GOLD).r(32, 42, 5, 1, GOLD);      // 一架小秤
    return out(b);
  });
  /** 驮着货的骆驼：两边一只箱子，上头一卷毯子，脖子底下一只铃。 */
  const pack = (f) => memo('pack:' + f, () => {
    const b = Px.brush(48, 46);
    b.put(K.camel(1, f), 0, 6);
    b.ell(27, 17, 12, 4.6, '#4f7fb0').ell(26, 15.6, 11, 3, '#7aa8d0'); for (const x of [20, 25, 30, 35]) b.r(x, 13, 2, 8, '#f2d45c'); b.ell(15.5, 17, 2.6, 4, '#3a5f8a').ell(15.5, 17, 1.2, 2, '#f2d45c');
    b.r(20, 21, 15, 12, WOOD).r(20, 21, 15, 2, PALE).r(20, 31, 15, 2, WOODD).r(20, 21, 2, 12, WOODL).r(33, 21, 2, 12, WOODD).r(26, 21, 2, 12, PAL.iron).r(26, 26, 3, 3, GOLD).r(23, 12, 1, 9, '#f4ead2').r(31, 12, 1, 9, '#f4ead2');
    b.ell(12, 25 + f, 2.4, 2.6, '#e8b23a').p(11, 24 + f, '#fff6c8').p(12, 28 + f, WOODD);
    return out(b);
  });
  /** 烽火台：夯土一层压一层苇子，墙头晾着辣椒。 */
  const beacon = () => memo('beacon', () => {
    const b = Px.brush(60, 82), m = 28;
    for (let y = 14; y < 82; y++) {
      const w = Math.round(19 + (y - 14) * 0.1), i = Math.floor((y - 14) / 6), k = (y - 14) % 6;
      b.r(m - w, y, w * 2, 1, k === 5 ? '#a8784a' : CLAY).r(m - w, y, 3, 1, k === 5 ? CLAYD : CLAYL).r(m + Math.round(w * 0.48), y, w - Math.round(w * 0.48), 1, k === 5 ? CLAYDD : CLAYD);
      for (let q = 0; q < 7; q++) { const x = m - w + 3 + Math.floor(G.hash2(i * 7 + q, y) * (w * 2 - 6)); if (G.hash2(q, y + 3) < 0.4) b.r(x, y, k === 5 ? 3 : 2, 1, k === 5 ? '#8a5f38' : G.hash2(q, y) < 0.5 ? CLAYL : CLAYD); }
    }
    b.r(m - 23, 8, 46, 8, CLAY).r(m - 23, 8, 46, 2, CLAYL).r(m - 23, 8, 2, 8, CLAYL).r(m + 14, 8, 9, 8, CLAYD).r(m - 23, 14, 46, 2, CLAYDD);
    for (let i = 0; i < 5; i++) b.r(m - 23 + i * 10, 3, 6, 6, i > 3 ? CLAYD : CLAY).r(m - 23 + i * 10, 3, 6, 1, CLAYL).r(m - 23 + i * 10, 3, 1, 6, CLAYL);
    for (let i = 0; i < 5; i++) b.r(m - 21 + i * 9, 16, 4, 3, WOODD).r(m - 21 + i * 9, 16, 4, 1, WOODL);
    each([[m - 17, 21, 8], [m - 9, 21, 6], [m + 1, 21, 9], [m + 9, 21, 5]], (x, y, n) => peppers(b, x, y, n));
    arch(b, m - 6, 62, 12, 20, CLAYDD, '#4a2c30'); b.r(m - 6, 80, 12, 2, CLAYD);
    b.line(m + 18, 80, m + 25, 10, WOODD).line(m + 24, 80, m + 30, 12, WOOD); for (let y = 16; y < 80; y += 6) b.line(m + 24 - (y - 10) * 0.1, y, m + 30 - (y - 12) * 0.09, y + 1, WOODL);      // 靠着的梯子
    return out(b);
  });

  // ---------- 石窟 ----------
  const ROCK = ['#8a5030', '#ae6c3e', '#c98750', '#dda062', '#efc084', '#ffe6b4'], PLASTER = '#f6e6c4', DARK = '#3f2630';
  /** 一洞一洞的窗，底下搭着栈道，中间的梯子连着。 */
  function windows(b) {
    const hole = (x, y, w, h, k) => {
      b.ell(x + w / 2, y + w / 2, w / 2 + 1.6, w / 2 + 1.6, PLASTER).r(x - 1, y + (w >> 1), w + 2, h - (w >> 1) + 1, PLASTER).ell(x + w / 2, y + w / 2, w / 2, w / 2, DARK).r(x, y + (w >> 1), w, h - (w >> 1), DARK);
      if (k > 0.5) b.r(x + 1, y + h - 3, w - 2, 3, k > 0.75 ? '#2f7f82' : '#8a3a34');                                 // 里头隐约还有一点颜色
      b.r(x + w, y + 3, 1, h - 3, '#d8bc90');
    };
    const row = (x0, x1, y, h, seed) => { for (let x = x0, i = 0; x < x1; i++) { const w = 7 + Math.floor(G.hash2(i, seed) * 4); if (G.hash2(i, seed + 1) > 0.22) hole(x, y + Math.round(G.hash2(i, seed + 2) * 3), w, h, G.hash2(i, seed + 3)); x += w + 7 + Math.floor(G.hash2(i, seed + 4) * 9); } };
    const walk = (x0, x1, y) => {
      for (let x = x0 + 5; x < x1; x += 17) b.r(x, y, 2, 7, WOODD).line(x + 2, y + 7, x + 6, y + 2, WOODD);
      b.r(x0, y - 1, x1 - x0, 4, WOOD).r(x0, y - 1, x1 - x0, 1, PALE).r(x0, y + 2, x1 - x0, 1, WOODD); for (let x = x0 + 4; x < x1; x += 6) b.r(x, y, 1, 2, WOODD);
      for (let x = x0 + 2; x < x1; x += 13) b.r(x, y - 7, 1, 7, WOODL); b.r(x0 + 2, y - 7, x1 - x0 - 4, 1, WOODL);
    };
    const climb = (x, y0, y1) => { b.r(x, y0, 1, y1 - y0, WOODL).r(x + 6, y0, 1, y1 - y0, WOOD); for (let y = y0 + 2; y < y1; y += 4) b.r(x, y, 7, 1, PALE).r(x, y + 1, 7, 1, WOODD); };
    row(598, 786, 541, 12, 21); row(908, 1074, 541, 12, 22); row(590, 660, 575, 13, 23); row(732, 790, 575, 13, 24); row(900, 966, 575, 13, 25); row(1036, 1080, 575, 13, 26);
    walk(594, 790, 561); walk(902, 1078, 561);
    climb(664, 562, 606); climb(960, 562, 606);
  }
  function cliffs(b) {
    V.bluff(b, 576, 528, 1088, 610, ROCK, { seed: 11 });
    V.bluff(b, 1120, 528, 1136, 610, ROCK, { seed: 12 });
    windows(b);
  }
  /** 一层飞檐：中线 m，檐口在 y + h，half 是檐口半宽。 */
  function eave(b, m, y, half, h) {
    const tile = '#4f8a7e';
    for (let i = 0; i < h; i++) { const w = Math.round(half * (0.74 + 0.26 * i / (h - 1))); b.r(m - w, y + i, w * 2, 1, i === 0 ? lit(tile, 0.35) : i % 3 === 2 ? dim(tile, 0.3) : tile); for (let x = m - w + 2 + i % 2 * 2; x < m + w; x += 5) b.p(x, y + i, dim(tile, 0.3)); }
    b.r(m - half, y + h, half * 2, 1, GOLD).r(m - half + 1, y + h + 1, half * 2 - 2, 1, '#8f342e');
    for (const d of [-1, 1]) b.r(m + d * half - (d < 0 ? 2 : 0), y + h - 2, 2, 2, dim(tile, 0.1)).r(m + d * (half + 2) - (d < 0 ? 1 : 0), y + h - 4, 1, 3, GOLD);
  }
  /** 崖脚的门洞：两根红柱一道檐，里头点着灯，墙上的颜色隐隐约约。id 2 是正中那座，靠着崖一层一层起上去；f 是 2 就是还锁着，里头黑的。 */
  const cave = (id, f) => memo(`cave:${id}:${f}`, () => {
    const glow = (b, m, y) => f < 2 && b.ell(m, y, 7, 6, '#7a4434').ell(m, y, 4.4, 4, '#c8743a').ell(m, y, 2.2, 2.4, f ? '#ffe9a8' : '#ffd65a');
    if (id < 2) {
      const b = Px.brush(58, 52), m = 28;
      b.r(m - 22, 14, 44, 36, '#c98750').r(m - 22, 14, 3, 36, '#efc084').r(m + 18, 14, 4, 36, '#ae6c3e');
      arch(b, m - 11, 20, 22, 30, PLASTER, DARK);
      b.r(m - 11, 34, 4, 16, id ? '#8a3a34' : '#2f6f7a').r(m + 7, 34, 4, 16, id ? '#6f2f30' : '#275a68').p(m - 9, 38, GOLD).p(m + 8, 42, GOLD);
      glow(b, m, 41); b.r(m - 11, 47, 22, 3, '#6a4438').r(m - 2, 44, 4, 3, WOODD);
      for (let i = 0; i < 7; i++) b.r(m - 12 + i * 4, 21, 2, 2, ['#3f9a9a', RED, GOLD][i % 3]);
      for (const x of [m - 19, m + 15]) b.r(x, 14, 4, 34, '#d8503e').r(x, 14, 1, 34, '#f08a6a').r(x + 3, 14, 1, 34, '#8f342e').r(x - 1, 46, 6, 3, '#d6cbb8');
      eave(b, m, 4, 26, 8);
      b.r(m - 10, 14, 20, 6, '#3f3a5a').r(m - 10, 14, 20, 1, GOLD); if (id) b.ell(m, 17, 2.4, 2.2, '#ffe9a8'); else b.r(m - 5, 16, 10, 1, '#ffe9a8').r(m - 3, 18, 6, 1, '#ffe9a8');
      b.r(m - 24, 49, 48, 3, '#d6cbb8').r(m - 24, 49, 48, 1, '#f0e8d8');
      return out(b);
    }
    const b = Px.brush(102, 94), m = 50;
    each([[14, 18, 18], [27, 26, 14], [40, 33, 13], [54, 40, 15]], (y, w, h) => {                                      // 上头四层，一层比一层宽
      b.r(m - w, y, w * 2, h, '#f2e2c0').r(m - w, y, 2, h, '#fff6dc').r(m + w - 5, y, 5, h, '#d8bc90').r(m - w, y, w * 2, 2, '#8a5a50');
      for (let x = m - w; x <= m + w - 3; x += Math.round((w * 2 - 3) / 4)) b.r(x, y, 3, h, '#d8503e').r(x, y, 1, h, '#f08a6a');
      for (let x = m - w + 5; x < m + w - 6; x += Math.round((w * 2 - 3) / 4)) b.r(x, y + 4, Math.round(w / 2) - 5, 6, '#ffe9a8').r(x + Math.round(w / 4) - 3, y + 4, 1, 6, '#c98a5a');
    });
    b.r(m - 45, 69, 90, 23, '#c98750').r(m - 45, 69, 3, 23, '#efc084').r(m + 38, 69, 7, 23, '#ae6c3e');
    arch(b, m - 14, 68, 28, 24, PLASTER, DARK);
    b.r(m - 14, 80, 5, 12, '#2f6f7a').r(m + 9, 80, 5, 12, '#275a68').p(m - 12, 83, GOLD).p(m + 11, 86, GOLD); glow(b, m, 84); b.r(m - 14, 90, 28, 2, '#6a4438');
    for (const x of [m - 43, m - 30, m - 19, m + 15, m + 26, m + 39]) b.r(x, 66, 4, 25, '#d8503e').r(x, 66, 1, 25, '#f08a6a').r(x + 3, 66, 1, 25, '#8f342e').r(x - 1, 89, 6, 3, '#d6cbb8');
    for (const x of [m - 25, m + 24]) b.r(x, 74, 1, 2, WOODD).ell(x + 0.5, 79, 3, 3.4, f === 1 ? '#ff9a5a' : '#e2483a').r(x - 1, 75, 4, 1, GOLD).r(x - 1, 82, 4, 1, GOLD);
    eave(b, m, 61, 47, 6); eave(b, m, 48, 40, 6); eave(b, m, 35, 33, 6); eave(b, m, 22, 26, 6); eave(b, m, 7, 20, 8);
    b.r(m - 1, 0, 2, 8, GOLD).ell(m, 5, 3, 2.4, '#e8b23a').p(m - 1, 1, '#fff6c8');
    b.r(m - 11, 56, 22, 8, '#3f3a5a').r(m - 11, 56, 22, 1, GOLD).ell(m, 60, 2.6, 2.6, '#ffe9a8').ell(m + 1.2, 59, 2.2, 2.2, '#3f3a5a');      // 匾上一弯月牙
    return out(b);
  });
  /** 木栅栏，挂着一把锈锁。v 1 横在大路口，前后两排。 */
  const grille = (v) => memo('grille:' + v, () => {
    const b = Px.brush(38, v ? 50 : 38);
    const bars = (y, h, lock) => {
      for (let x = 5; x < 33; x += 5) b.r(x, y + (x % 2), 3, h, WOOD).r(x, y + (x % 2), 1, h, WOODL).r(x, y - 1 + (x % 2), 3, 1, PALE);
      for (const k of [4, h - 7]) b.r(1, y + k, 36, 3, WOOD).r(1, y + k, 36, 1, WOODL).r(1, y + k + 2, 36, 1, WOODD);
      for (const x of [0, 33]) b.r(x, y - 4, 5, h + 5, WOOD).r(x, y - 4, 1, h + 5, PALE).r(x + 4, y - 4, 1, h + 5, WOODD).r(x, y - 5, 5, 1, PALE);
      if (!lock) return;
      const m = y + Math.round(h / 2) - 1;
      for (let i = 0; i < 16; i++) b.r(11 + i, m + Math.round(3 * Math.sin(i / 16 * Math.PI)) - 2, 1, 2, i % 2 ? '#8a8496' : PAL.iron);
      b.r(16, m + 1, 7, 7, '#a8502e').r(16, m + 1, 7, 1, '#d88a5a').r(17, m - 2, 1, 3, '#7a4030').r(21, m - 2, 1, 3, '#7a4030').r(17, m - 3, 5, 1, '#7a4030').r(19, m + 4, 1, 2, DARK);
    };
    if (v) { bars(6, 22); bars(24, 24, true); } else bars(6, 31, true);
    return out(b);
  });

  // ---------- 葡萄沟 ----------
  /** 一蓬叶子：三种绿，一团一团叠起来。 */
  function leaves(b, x, y, w, h, n, seed) {
    for (const [k, col] of [[0, LEAF[0]], [1, LEAF[1]], [2, LEAF[2]]]) for (let i = 0; i < n; i++) {
      const px = x + G.hash2(i, seed + k * 0) * w, py = y + G.hash2(i, seed + 7) * h, r = 3.4 - k * 0.9;
      b.ell(px - k * 0.9, py - k * 0.9, r + 0.6, r, col);
    }
  }
  function grapes(b, x, y, n, [dk, md, lt]) {
    for (let r = 0; r < n; r++) { const w = n - r; for (let i = 0; i < w; i++) { const px = Math.round(x + (i - (w - 1) / 2) * 3), py = y + r * 2; b.r(px - 1, py, 3, 3, dk).r(px - 1, py, 2, 2, md).p(px - 1, py, lt); } }
    b.r(x, y - 2, 1, 2, WOODD);
  }
  /** 一垄葡萄：几根桩，两道绳，叶子底下一串串。 */
  const vines = (v) => memo('vines:' + v, () => {
    const b = Px.brush(98, 34);
    for (let x = 3; x < 98; x += 18) b.r(x, 5, 3, 28, WOOD).r(x, 5, 1, 28, WOODL).r(x + 2, 5, 1, 28, WOODD);
    b.r(2, 9, 94, 1, '#e8d8b0').r(2, 17, 94, 1, '#e8d8b0');
    for (let i = 0; i < 7; i++) { const x = 9 + i * 13; b.line(x, 32, x + (i % 2 ? 3 : -2), 12, WOODD).line(x + 1, 32, x + 1 + (i % 2 ? 3 : -2), 12, '#8a5a3a'); }
    leaves(b, 4, 6, 90, 13, 52, 31 + v * 17);
    for (let i = 0; i < 9; i++) grapes(b, 8 + i * 10 + Math.round(G.hash2(i, v + 3) * 4), 17 + Math.round(G.hash2(i, v + 5) * 4), 3, (i + v) % 3 ? PURPLE : GREEN);
    leaves(b, 6, 5, 86, 5, 16, 77 + v * 11);
    return out(b);
  });
  /** 架在路上的葡萄架：两排桩，横梁搭过去，叶子稀稀拉拉，走在底下看得见人。 */
  const arbor = () => memo('arbor', () => {
    const W = 152, H = 66, b = Px.brush(W, H);
    for (let x = 4; x < W; x += 35) { b.r(x, 8, 3, 26, WOODD).r(x, 8, 1, 26, WOOD); b.r(x, 30, 4, 35, WOOD).r(x, 30, 1, 35, WOODL).r(x + 3, 30, 1, 35, WOODD).r(x - 1, 63, 6, 2, '#b4aebc'); }
    for (let x = 6; x < W; x += 12) b.line(x, 8, x, 30, WOOD).line(x + 1, 8, x + 1, 30, WOODL);
    for (const y of [6, 29]) b.r(1, y, W - 2, 3, WOOD).r(1, y, W - 2, 1, PALE).r(1, y + 2, W - 2, 1, WOODD);
    leaves(b, 4, 4, W - 8, 6, 60, 41); leaves(b, 4, 27, W - 8, 5, 46, 43);
    for (let i = 0; i < 8; i++) leaves(b, 4 + i * 18, 12, 10, 12, 4, 50 + i);
    for (let i = 0; i < 12; i++) grapes(b, 9 + i * 12 + Math.round(G.hash2(i, 9) * 5), 32 + Math.round(G.hash2(i, 11) * 3), 3 + i % 2, i % 3 ? GREEN : PURPLE);
    return out(b);
  });
  /** 篱笆门：v 1 立在东边的路口上，侧着看。 */
  const fence = (v) => memo('fence:' + v, () => {
    if (v) {
      const b = Px.brush(20, 50);
      for (let y = 0; y < 34; y += 5) b.r(7, y + 2, 5, 15, WOOD).r(7, y + 2, 1, 15, WOODL).r(11, y + 2, 1, 15, WOODD).r(7, y + 1, 5, 1, PALE);
      b.r(9, 8, 2, 34, WOODL).r(9, 8, 1, 34, PALE);
      for (const y of [0, 32]) b.r(5, y, 9, 17, WOOD).r(5, y, 2, 17, WOODL).r(12, y, 2, 17, WOODD).r(5, y, 9, 2, PALE);
      leaves(b, 4, 0, 11, 5, 7, 61); leaves(b, 4, 31, 11, 5, 7, 63);
      b.ell(9.5, 24, 4, 3, '#c8a060').r(7, 23, 5, 1, '#f0d8a0').r(12, 25, 2, 6, '#c8a060');
      return out(b);
    }
    const b = Px.brush(38, 34);
    for (let x = 5; x < 32; x += 4) b.r(x, 9 + (x % 3), 3, 23, WOOD).r(x, 9 + (x % 3), 1, 23, WOODL).r(x, 8 + (x % 3), 3, 1, PALE);
    for (const y of [14, 25]) b.r(3, y, 32, 3, WOODL).r(3, y + 2, 32, 1, WOODD);
    for (const x of [0, 32]) b.r(x, 4, 5, 29, WOOD).r(x, 4, 1, 29, PALE).r(x + 4, 4, 1, 29, WOODD);
    b.r(0, 3, 37, 3, WOOD).r(0, 3, 37, 1, PALE); leaves(b, 1, 1, 34, 5, 22, 65);
    b.ell(18, 21, 5, 3.4, '#c8a060').ell(18, 21, 2.6, 1.4, '#7a5a30').r(16, 23, 2, 6, '#f0d8a0').r(20, 23, 2, 5, '#c8a060');                    // 拴着一圈绳子
    return out(b);
  });
  /** 坎儿井的出水口：石头券着，雪水从暗渠里流出来。 */
  const karez = (f) => memo('karez:' + f, () => {
    const b = Px.brush(66, 34);
    b.ell(33, 28, 32, 14, CLAYD).ell(29, 25, 27, 12, CLAY).ell(22, 20, 15, 7, CLAYL);
    each([[8, 26], [15, 20], [46, 20], [55, 27], [50, 30]], (x, y) => b.r(x, y, 4, 1, CLAYDD));
    for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI, x = 33 + Math.cos(a) * 14, y = 25 + Math.sin(a) * 13; b.ell(x, y, 3.6, 3.2, '#8a8496').ell(x - 0.7, y - 0.8, 2.4, 1.8, '#c4bec8'); }
    b.ell(33, 24, 10.6, 10, '#23303f').r(23, 24, 21, 10, '#23303f').r(23, 27, 21, 7, '#46bcc4').r(23, 27, 21, 1, '#a2efe4');
    for (let i = 0; i < 5; i++) b.r(24 + i * 4 + f * 2, 29 + (i % 3) * 2, 3, 1, '#d8fbf4');
    leaves(b, 2, 25, 9, 6, 5, 81); leaves(b, 54, 26, 9, 5, 5, 83);
    return out(b);
  });
  /** 阿甜家：土墙蓝门，屋顶晾着葡萄，门前搭个小架子。 */
  const farmhouse = () => memo('farmhouse', () => {
    const b = Px.brush(74, 66);
    clay(b, 4, 22, 66, 42, { beams: 5 });
    b.r(8, 13, 30, 7, '#c8a060').r(8, 13, 30, 1, '#f0d8a0'); for (let i = 0; i < 13; i++) b.ell(10 + i * 2.2, 13.6 + (i % 2) * 2, 1.8, 1.6, i % 3 ? PURPLE[1] : GREEN[1]);      // 屋顶的席子
    b.r(46, 8, 14, 12, CLAY).r(46, 8, 14, 2, CLAYL).r(57, 8, 3, 12, CLAYD); for (let y = 11; y < 19; y += 3) for (let x = 48 + (y % 2); x < 58; x += 4) b.r(x, y, 2, 2, CLAYDD);
    arch(b, 28, 42, 14, 22, '#f4ead2', '#4f8fc0'); b.r(35, 45, 1, 19, '#2f6a98').r(29, 50, 5, 5, '#7ab4dc').r(37, 50, 5, 5, '#7ab4dc').r(29, 57, 5, 6, '#7ab4dc').r(37, 57, 5, 6, '#7ab4dc').p(34, 54, GOLD).p(37, 54, GOLD);
    each([[10, 42], [52, 42]], (x, y) => { b.r(x - 2, y - 2, 15, 15, '#f4ead2').r(x, y, 11, 11, '#4f8fc0').r(x + 1, y + 1, 9, 9, '#ffe9a8').r(x + 5, y, 1, 11, '#4f8fc0').r(x, y + 5, 11, 1, '#4f8fc0').r(x - 3, y + 13, 17, 2, WOODL); b.r(x - 1, y + 11, 13, 2, '#8a4a30'); for (let i = 0; i < 4; i++) b.ell(x + 1 + i * 3, y + 10, 1.8, 1.6, LEAF[1]).p(x + 1 + i * 3, y + 9, i % 2 ? '#ff8a8a' : '#fff3dc'); });
    for (const x of [1, 22, 46, 70]) b.r(x, 32, 3, 33, WOOD).r(x, 32, 1, 33, WOODL);
    b.r(0, 31, 74, 3, WOOD).r(0, 31, 74, 1, PALE); leaves(b, 2, 29, 70, 5, 40, 91);
    each([[9, 36, 1], [18, 36, 0], [44, 36, 1], [65, 36, 0]], (x, y, k) => grapes(b, x, y, 3, k ? PURPLE : GREEN));
    return out(b);
  });
  /** 晾房：砖一块隔一块空着，风穿过去，葡萄就皱了。 */
  const drying = () => memo('drying', () => {
    const W = 86, H = 76, b = Px.brush(W, H);
    b.r(3, 14, 80, 60, CLAY).r(3, 14, 2, 60, CLAYL).r(68, 14, 15, 60, CLAYD).r(3, 70, 80, 4, CLAYDD);
    for (let y = 21, r = 0; y < 66; y += 5, r++) for (let x = 7 + (r % 2) * 3; x < 80; x += 6) {
      if (x > 34 && x < 54 && y > 38) continue;
      b.r(x, y, 3, 3, '#5a3a34').r(x, y, 3, 1, '#7a5040').r(x, y + 3, 3, 1, x > 66 ? CLAY : CLAYL); if (G.hash2(x, y) < 0.3) b.r(x + 1, y + 1, 2, 2, G.hash2(y, x) < 0.5 ? '#8fb84a' : '#8a6ab8');
    }
    b.r(0, 9, W, 6, '#c8a060').r(0, 9, W, 2, '#f0d8a0').r(0, 14, W, 1, WOODD); for (let i = 1; i < W; i += 3) b.r(i, 11, 1, 3, '#a07c40');
    for (let i = 4; i < W; i += 11) b.r(i, 15, 3, 3, WOODD).r(i, 15, 3, 1, WOODL);
    b.r(36, 40, 17, 34, WOODD).r(38, 42, 13, 32, '#4a2c30'); each([[41, 44, 1], [47, 44, 0], [44, 51, 1]], (x, y, k) => grapes(b, x, y, 3, k ? PURPLE : GREEN)); b.r(34, 38, 21, 3, WOODL).r(34, 38, 21, 1, PALE);
    b.r(8, 2, 34, 7, '#b8863a').r(8, 2, 34, 1, '#f0d8a0'); for (let i = 0; i < 15; i++) b.ell(10 + i * 2.2, 3 + (i % 2) * 2, 1.8, 1.6, i % 4 ? '#8a5a8a' : '#b8a04a');
    return out(b);
  });
  const poplar = (v) => memo('poplar:' + v, () => {
    const b = Px.brush(24, 64), leaf = ['#4f9a48', '#5fa84e', '#479058'][v];
    b.r(10, 40, 4, 23, '#e8e2d4').r(13, 40, 1, 23, '#b0a898').r(10, 40, 1, 23, '#ffffff'); for (let y = 43; y < 62; y += 5) b.r(11, y, 2, 1, '#8a8078');
    b.ell(12, 25, 8.6, 24, dim(leaf, 0.3)).ell(10.8, 23.6, 7.2, 22, leaf);
    for (let i = 0; i < 26; i++) { const y = 4 + G.hash2(i, v + 2) * 38, w = 6.4 * Math.sqrt(1 - Math.pow((y - 24) / 23, 2) || 0), x = 11 + (G.hash2(i, v + 7) * 2 - 1.2) * w; b.ell(x, y, 2.2, 1.6, x < 11 ? lit(leaf, 0.34) : dim(leaf, 0.14)); }
    return out(b);
  });
  /** 围着葡萄沟的矮土墙，爬着藤；东边那道是竖着的。葡萄底下、瓜地是翻过的土。 */
  function vineyard(b) {
    const bed = (x, y, w, h) => { b.r(x, y, w, h, '#b88a54').r(x, y, w, 1, '#d8b078').r(x, y + h - 1, w, 1, '#8a6038'); for (let k = 3; k < h - 1; k += 4) for (let i = 0; i < w; i += 7) b.r(x + i, y + k + (i % 3 ? 0 : 1), 5, 1, '#9a7044').r(x + i + 1, y + k + 1, 4, 1, '#cc9e66'); };
    each([[30, 534, 100], [158, 534, 100], [350, 534, 100]], (x, y, w) => bed(x, y, w, 13));
    each([[40, 584, 116], [70, 636, 126]], (x, y, w) => { bed(x, y + 10, w, 20); for (let i = 0; i < w / 9; i++) leaves(b, x + 4 + i * 9, y + 12 + (i % 2) * 7, 6, 4, 3, i + y); });
    for (let i = 0; i < 90; i++) { const x = 322 + G.hash2(i, 51) * 140, y = 482 + G.hash2(i, 53) * 28; b.r(x, y, 3 + i % 4, 1 + i % 2, i % 3 ? 'rgba(80,130,60,.34)' : 'rgba(255,250,200,.55)'); }      // 架子底下漏下来的光
    const flat = (x0, x1, y) => {
      b.r(x0, y - 1, x1 - x0, 6, CLAYL).r(x0, y - 1, x1 - x0, 1, '#fff0c8').r(x0, y + 5, x1 - x0, 9, CLAY).r(x0, y + 5, x1 - x0, 1, CLAYD).r(x0, y + 12, x1 - x0, 3, CLAYDD).r(x0, y + 15, x1 - x0, 3, SHADE);
      for (let x = x0; x < x1; x += 9) b.r(x + (x >> 3) % 3, y + 6, 1, 6, CLAYD).r(x + 3, y + 8, 4, 1, G.hash2(x, y) < 0.5 ? CLAYL : CLAYD);
      for (let x = x0 + 4; x < x1 - 8; x += 17 + Math.floor(G.hash2(x, 3) * 26)) leaves(b, x, y - 1, 12, 9, 7, x);
    };
    const side = (y0, y1) => {
      b.r(482, y0, 11, y1 - y0, CLAYL).r(482, y0, 1, y1 - y0, '#fff0c8').r(490, y0, 5, y1 - y0, CLAYD).r(495, y0, 4, y1 - y0, SHADE).r(482, y1 - 8, 11, 8, CLAY).r(482, y1 - 2, 13, 2, CLAYDD);
      for (let y = y0 + 6; y < y1 - 14; y += 15 + Math.floor(G.hash2(y, 5) * 24)) leaves(b, 481, y, 10, 9, 6, y);
    };
    flat(16, 112, 368); flat(144, 496, 368); side(378, 480); side(512, 688);
  }

  // ---------- 月牙儿 ----------
  /** 一头小白骆驼。step 0 站着，1–4 迈步；way 是 side（头朝左）、up、down。 */
  const moony = (step, way) => memo(`moony:${step}:${way}`, () => {
    const fur = '#f0dcb4', lt = '#fffaea', dk = '#cfa874', hoof = '#8a6248', k = [0, 1, 0, -1, 0][step], hop = step % 2;
    if (way === 'side') {
      const b = Px.brush(46, 42), y = 1 - hop;
      each([[17, dk, -k], [34, dk, k], [14, fur, k], [37, fur, -k]], (x, c, d) => b.line(x, 26 + y, x + d * 3, 39, c).line(x + 1, 26 + y, x + 1 + d * 3, 39, c).line(x + 2, 26 + y, x + 2 + d * 3, 39, dim(c, 0.12)).r(x - 1 + d * 3, 39, 5, 2, hoof));
      b.ell(27, 21 + y, 14, 8, fur).ell(25, 18 + y, 11, 5, lt).ell(29, 26 + y, 11, 3, dk);
      b.ell(19, 13 + y, 4.6, 5.6, fur).ell(18, 11 + y, 2.8, 3.4, lt).ell(35, 13 + y, 4.6, 5.6, fur).ell(34, 11 + y, 2.8, 3.4, lt);
      b.r(23, 14 + y, 9, 12, '#4a6fb0').r(23, 14 + y, 9, 2, GOLD).r(23, 24 + y, 9, 2, GOLD).ell(27.5, 20 + y, 2.6, 2.6, '#ffe9a8').ell(28.8, 19 + y, 2.2, 2.2, '#4a6fb0'); for (let i = 0; i < 5; i++) b.r(23 + i * 2, 26 + y, 1, 3, GOLD);
      b.line(12, 22 + y, 8, 10 + y, fur).line(13, 22 + y, 9, 10 + y, fur).line(14, 21 + y, 10, 9 + y, fur).line(15, 22 + y, 11, 11 + y, dk).line(11, 21 + y, 8, 9 + y, lt).ell(14, 22 + y, 4, 4, fur);
      b.ell(7.5, 7 + y, 5, 3.8, fur).ell(4, 8.5 + y, 3.4, 2.8, lt).r(9, 2 + y, 2, 3, dk).p(9, 3 + y, '#f4b8a8').r(2, 10 + y, 4, 1, dk).r(6, 5 + y, 1, 2, PAL.line).p(1, 8 + y, dk).ell(9, 4 + y, 2.4, 1.6, lt);
      b.r(10, 11 + y, 3, 1, RED).r(11, 12 + y, 3, 3, GOLD).p(12, 15 + y, WOODD).r(5, 5 + y, 1, 5, RED);
      b.line(41, 18 + y, 43, 25 + y, dk).p(43, 26 + y, hoof);
      return out(b);
    }
    const b = Px.brush(26, 42), y = 1 - hop, up = way === 'up';
    each([[6, k], [17, -k]], (x, d) => b.r(x, 27, 4, 12 - (d > 0 ? 2 : 0), d > 0 ? fur : dk).r(x - 1, 38 - (d > 0 ? 2 : 0), 6, 2, hoof));
    if (up) b.line(12, 10 + y, 12, 2 + y, dk).ell(12.5, 4 + y, 3.6, 3.4, fur).r(8, 0 + y, 2, 3, dk).r(15, 0 + y, 2, 3, dk);
    b.ell(13, 21 + y, 10, 9.5, fur).ell(11.6, 18 + y, 7.4, 6.6, lt).ell(14, 27 + y, 8, 3, dk).ell(13, 12 + y, 5, 5.4, fur).ell(12, 10.6 + y, 3, 3.2, lt);
    b.r(4, 17 + y, 18, 7, '#4a6fb0').r(4, 17 + y, 18, 1, GOLD).r(4, 23 + y, 18, 1, GOLD);
    if (up) b.line(13, 24 + y, 13, 31 + y, dk).p(13, 32 + y, hoof);
    else {
      b.ell(12.5, 20 + y, 4, 7, fur).ell(11.6, 18 + y, 2.4, 5, lt).r(9, 24 + y, 7, 1, RED).r(11, 25 + y, 3, 3, GOLD);
      b.ell(12.5, 13 + y, 5, 5, fur).ell(12.5, 16.4 + y, 3.6, 3, lt).r(6, 8 + y, 2, 3, dk).r(17, 8 + y, 2, 3, dk).r(9, 12 + y, 1, 2, PAL.line).r(15, 12 + y, 1, 2, PAL.line).p(11, 17 + y, dk).p(14, 17 + y, dk).ell(12.5, 9 + y, 3, 2, lt).r(8, 15 + y, 9, 1, RED);
    }
    return out(b);
  });

  A.add('sand', {
    land: (b) => { dunes(b); cliffs(b); vineyard(b); },
    ground: Object.assign({}, A.of('sand').ground, { parts: [{ at: [1, 24, 29, 19], grass: ['#cfe07e', '#b4cf62', '#98b84e', '#6f983e'], wave: null, tuft: '#5f8f3e', flowers: ['#fff8e8', '#ffd65a', '#f6f0a8', '#e88a8a'], more: 0.92 }] }),
    folk: {
      ye: { skin: 2, hair: 4, style: 'short', shirtColor: '#8a9a5a', pantsColor: '#5f6f3f', cut: 'robe', hat: 'straw', beard: true },
      kang: { skin: 3, hair: 1, style: 'short', shirtColor: '#3f5f8a', pantsColor: '#2f4668', cut: 'robe', hat: 'turban', hatColor: '#c8483a', beard: true },
    },
    sprites: {
      reeds: (o, t) => reeds(o.v, slow(t * 1.4, o.x)), drift, ladder, sleds: (o, t) => sleds(slow(t * 2, 0)), ash, campfire: (o, t) => campfire(fire(t)), caravan, pack: (o, t) => pack(slow(t * 2, o.id)), beacon, grille: (o) => grille(o.v), cave: (o, t, env) => cave(o.id, env.state.towns.sand.open.cave ? slow(t * 3, o.id) : 2),
      fence: (o) => fence(o.v), karez: (o, t) => karez(fire(t / 2)), farmhouse, drying, arbor, vines: (o) => vines(o.v), poplar: (o) => poplar((o.x + o.y) % 3), moony: () => moony(0, 'side'),
    },
    foot: { pack: 15, moony: 14, poplar: 6 },
    out: {
      rock, gems: [['#a8322c', '#e8604e', '#ffc0a8'], ['#c98f2e', '#ffd65a', '#fff6c8'], ['#2f7f4a', '#6cc46a', '#d4f6b0'], ['#a098a8', '#f6f2ea', '#ffffff'], ['#2a2438', '#62587c', '#b8acd0']],
      lane: ['#fdecbe', '#f5dba0', '#e6c080', '#fff2cc', '#c07c48'], ridge: ['#fff6dc', '#eec888', '#b9793f'], steed: { draw: moony, seat: 20 },
    },
    gallery: () => [
      ['芦苇', reeds(0, 0)], ['沙埋的梯子', drift()], ['滑沙板', sleds(0)], ['凉了的灰', ash()], ['篝火', campfire(0)], ['货垛', caravan()], ['驮队', pack(0)], ['烽火台', beacon()], ['栅栏', grille(0)], ['大路口', grille(1)], ['左窟', cave(0, 0)], ['右窟', cave(1, 0)], ['大窟', cave(2, 0)],
      ['篱笆门', fence(0)], ['东篱笆', fence(1)], ['坎儿井', karez(0)], ['阿甜家', farmhouse()], ['晾房', drying()], ['葡萄架', arbor()], ...[0, 1, 2].map((v) => ['葡萄', vines(v)]), ...[0, 1, 2].map((v) => ['白杨', poplar(v)]),
      ...[0, 1, 2, 3, 4].map((v) => ['月牙儿', moony(v, 'side')]), ['月牙儿', moony(1, 'down')], ['月牙儿', moony(1, 'up')], ...[0, 1, 2].map((v) => ['沙石', rock(v)]),
    ].map((q) => q.concat('sand')),
  });
})(globalThis.G = globalThis.G || {});
