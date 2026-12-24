// 云顶镇外头的画：雪坡、松林、冰洞、山顶那一片天，小鹿，拉雪橇的狗，夜里的极光。
// 镇子本身在 art/snow.js；人、图标、家具在 art/snowicons.js。规则和地图在 places/snow.js、places/snowdeer.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, A = G.TownArt, V = G.OutingArt, K = A.kit;
  const { lit, dim } = C, { smallPine, puff, glassLamp, slow } = K, memo = Px.memo(), { out } = Px, { hash2, clamp } = G;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a', RED = '#d8453a';
  const FIR = ['#2f6560', '#3f7f78', '#4a8f82'], SHADE = 'rgba(84,116,168,.32)';
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 山 ----------
  // 整面山是一片发蓝的坡，一道道山骨左边迎光、右边背光；滑道、上山的路是压在上头的白带子
  const FACE = ['#86a8d4', '#9dbbe0', '#b2cae8', '#c4d7ef', '#d3e2f3', '#e1ecf8', '#eff6fc', '#ffffff', '#ffffff'];
  const BONES = [
    { up: 30, down: 40, at: [[598, 150, 40], [600, 330, 56], [604, 500, 30]] },
    ...[[676, 214, 20, 1], [752, 214, -16, 2], [842, 212, 22, 3], [930, 212, -12, 4], [1010, 214, 26, 5], [1096, 212, 8, 6]].map(([x, y, lean, k]) => ({ up: 44, down: 52, at: [0, 1, 2, 3, 4].map((i) => [x + lean * i * 0.5 + 9 * Math.sin(i * 2.3 + k), y + i * 72, 44 + 16 * Math.sin(i * 1.7 + k)]) })),
  ];
  const ROCK = ['#5f7090', '#7485a4', '#8c9cb8', '#a6b4ca', '#c4cfde', '#ffffff'];
  /** 一条弯弯的线，0 到 1 之间，cell 是多宽一个弯。 */
  const sway = (x, cell, seed) => { const i = Math.floor(x / cell), k = x / cell - i, a = hash2(i, seed); return a + (hash2(i + 1, seed) - a) * k * k * (3 - 2 * k); };
  const box = (x, y, l, t, r, d, c) => { const dx = Math.max(l + c - x, 0, x - r + c), dy = Math.max(t + c - y, 0, y - d + c); return dx * dx + dy * dy < c * c; };
  /** 山上走得到的几块平地：西脊的路、滑道顶上、踏步。 */
  const flat = (x, y) => { const w = 3 * sway(y, 19, 3) - 1.5; return box(x, y, 609 + w, 160, 641 + w, 540, 6) || box(x, y, 606, 237 + 2 * sway(x, 15, 4), 690, 290 + 3 * sway(x, 17, 5), 12) || box(x, y, 560, 319, 630, 353, 6); };
  /** 一块顶着雪的石头，长在地里的。 */
  function crag(b, x, base, w, h, seed) {
    b.ell(x + 2, base - 0.5, w + 1, 2.6, SHADE);
    for (let i = 0; i < h; i++) {
      const k = i / h, half = w * (0.36 + 0.64 * Math.pow(k, 0.7)) * (1 + 0.09 * Math.sin(i * 0.9 + seed)), mid = x + w * 0.16 * Math.sin(i / 3 + seed), y = Math.round(base - h + i);
      for (let px = Math.round(x - half); px < x + half; px++) {
        const light = px < mid, cap = i < h * 0.34 + 3 * hash2(px >> 1, seed);
        b.p(px, y, cap ? (light ? '#ffffff' : '#d3e2f0') : (i + (px >> 2)) % 5 === 0 ? ROCK[light ? 2 : 0] : ROCK[light ? 3 : 1]);
      }
    }
  }
  const faceEdge = (y) => 580 + 4 * sway(y, 15, 8);
  function mountain(b) {
    const base = C.hex2rgb(FACE[4]), dots = [C.hex2rgb('#e4eef9'), C.hex2rgb('#c4d7ef')], out = (x, y) => x < faceEdge(y) || y > 496 + 5 * sway(x, 21, 9) || (x < 640 ? y < 128 : y < 206);
    V.patch(b, 576, 128, 560, 376, (x, y) => (out(x, y) ? null : hash2(x, y) > 0.955 ? dots[x & 1] : base));
    // 山骨、路边都只画在山上：先画到一张小的上，再把山外头的、路上的擦掉
    const q = Px.window(b.x, b.y, b.w, b.h), ink = ['#ffffff', '#f4f9fd', '#8fb0d8', '#6f93c4', '#b2cae8'].map(C.hex2rgb);
    if (b.x + b.w <= 576 || b.x >= 1136 || b.y + b.h <= 128 || b.y >= 504) return;
    V.relief(q, BONES, FACE, { rim: '#ffffff' });
    const img = q.g.getImageData(0, 0, b.w, b.h), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const x = b.x + (i / 4) % b.w, y = b.y + Math.floor(i / 4 / b.w); if (out(x, y)) d[i + 3] = 0; }
    q.g.putImageData(img, 0, 0);
    b.put(q.c, b.x, b.y);
    V.patch(b, 576, 150, 120, 354, (x, y) => {
      if (y > 498 - 3 * sway(x, 9, 6)) return null;
      if (flat(x, y)) return hash2(x, y) > 0.9 ? ink[(x + y) & 1 ? 1 : 4] : hash2(x >> 3, y >> 2) > 0.7 ? ink[1] : ink[0];
      if (y < 160 || out(x, y)) return null;
      return flat(x, y - 2) ? ink[0] : flat(x, y - 7) ? ink[flat(x, y - 5) ? 4 : 2] : flat(x, y + 2) ? ink[2] : flat(x + 2, y) ? ink[0] : flat(x - 2, y) ? ink[3] : flat(x - 6, y) ? ink[2] : null;
    });
    for (let i = 0; i < 7; i++) { const x = 574 + i * 6; b.r(x, 321, 6, 30, i % 2 ? '#e4edf7' : '#eff5fb').r(x, 321, 1, 30, '#ffffff').r(x + 5, 322, 1, 29, '#8fb0d8').r(x, 350, 6, 1, '#8fb0d8'); }      // 凿出来的踏步
    for (let i = 0; i < 40; i++) { const y = 176 + i * 8.2, x = 625 + 5 * Math.sin(y / 31) + (i % 2 ? 3 : -3); if (y < 494) b.r(x, y, 2, 3, '#c4d7ef').p(x, y + 3, '#dfeaf6'); }                       // 上上下下的脚印
    V.bluff(b, 646, 211, 1136, 237, ROCK, { seed: 5, lay: 6, wide: 15, shade: [96, 128, 178] });
    V.patch(b, 640, 200, 496, 24, (x, y) => { const e = 211 + 5 * sway(x, 13, 31) + 2 * sway(x, 5, 32); return y < 205 || y >= e ? null : y > e - 2 ? ink[4] : ink[0]; });      // 平台上的雪探出来一道檐
  }

  /** 山上的小松树、露出来的石头：坡道铺好了再种，压在道边上。 */
  function wild(b) {
    each([[650, 262, 7, 9], [1122, 254, 9, 12], [664, 344, 8, 11], [1128, 318, 8, 11], [742, 304, 6, 8], [880, 303, 6, 7], [1118, 408, 9, 12], [828, 374, 6, 8], [1014, 383, 6, 8], [656, 420, 8, 12], [724, 450, 6, 8], [900, 446, 6, 7], [1130, 470, 9, 12], [588, 224, 7, 10], [593, 292, 8, 12], [589, 398, 7, 10], [594, 452, 8, 12]], (x, y, w, h) => crag(b, x, y, w, h, x));
    each([[656, 318, 20], [673, 328, 24], [652, 366, 22], [668, 384, 26], [655, 452, 22], [670, 470, 24], [688, 456, 18], [1126, 288, 22], [1112, 270, 18], [1124, 382, 24], [1132, 440, 20], [586, 260, 20], [596, 430, 20], [588, 180, 18]], (x, y, h) => smallPine(b, x, y, h, FIR[1 + (x & 1)]));
  }

  // ---------- 松林 ----------
  const HOOF = '#a5bee0';
  /** 山路和松林当中的雪坎，松林的地，还有一串两瓣的小坑。 */
  function woods(b) {
    V.relief(b, BANKS, FACE.map((c, i) => (i === 4 ? '#e9f1f8' : c)), { rim: '#ffffff' });
    // 树底下的影子，落在雪上一团一团的
    each(TREES, (x, y) => b.ell(x * 16 + 12, y * 16 + 13, 17, 6, 'rgba(96,128,180,.22)').ell(x * 16 + 10, y * 16 + 14, 12, 3.6, 'rgba(84,116,168,.26)'));
    for (let i = 0; i < 90; i++) {                                                                                                     // 掉下来的松针、松塔，埋着半截的枯枝
      const x = 600 + hash2(i, 61) * 524, y = 552 + hash2(i, 63) * 130, k = i % 6;
      if (k < 3) b.r(x, y, 2, 1, '#8fae9c').p(x + 1, y + 1, '#6f9488'); else if (k < 5) b.p(x, y, '#a8703f').p(x + 1, y, '#c98f5a'); else b.line(x, y, x + 7, y - 2, '#8a6248').p(x + 4, y - 3, '#8a6248');
    }
    let turn = 0;
    for (let i = 1; i < TRACK.length; i++) { const [ax, ay] = TRACK[i - 1], [bx, by] = TRACK[i], n = Math.hypot(bx - ax, by - ay); for (let s = 0; s < n; s += 7) { const k = s / n, d = turn++ % 2 ? 2 : -2, x = ax + (bx - ax) * k - (by - ay) / n * d, y = ay + (by - ay) * k + (bx - ax) / n * d; b.r(x, y, 1, 2, HOOF).r(x + 2, y, 1, 2, HOOF); } }
  }
  const BANKS = [{ up: 7, down: 17, at: [[566, 536, 34], [640, 533, 44], [698, 536, 22]] }, { up: 7, down: 17, at: [[740, 536, 22], [800, 532, 46], [930, 535, 46], [1040, 531, 46], [1140, 534, 40]] }];
  const TRACK = [[718, 552], [724, 600], [760, 626], [800, 632], [838, 640], [880, 628], [916, 594], [968, 606], [1010, 586], [1060, 604], [1108, 590]];
  const TREES = G.TOWNS.snow.map.things.filter((o) => o.kind === 'fir').map((o) => [o.x, o.y]);

  // ---------- 摆着的东西 ----------
  const flagpole = (b, x, y, h, col) => { b.r(x, y, 2, h, WOOD).r(x, y, 1, h, WOODL); for (let i = 0; i < 10; i++) b.r(x + 2 + i, y + 1 + Math.round(i * 0.35), 1, 8 - Math.round(i * 0.7), i % 4 === 3 ? lit(col, 0.35) : col); };
  /** 路口的牌子：三块板各指一边。 */
  const signs = () => memo('signs', () => {
    const b = Px.brush(26, 32);
    b.r(12, 2, 3, 29, WOOD).r(12, 2, 1, 29, WOODL).r(14, 2, 1, 29, WOODD).r(11, 1, 5, 2, '#ffffff').ell(13.5, 30, 6, 1.8, '#ffffff');
    const board = (x, y, w, way, col) => { b.r(x, y, w, 6, col).r(x, y, w, 1, lit(col, 0.4)).r(x, y + 5, w, 1, dim(col, 0.3)).r(x, y - 1, w, 1, '#ffffff'); const e = way < 0 ? x - 1 : x + w; b.r(e, y + 1, 1, 4, col).r(e + way, y + 2, 1, 2, col); for (let i = 3; i < w - 3; i += 4) b.r(x + i, y + 2, 2, 2, '#6a4438'); };
    board(9, 5, 14, 1, PALE); board(4, 13, 14, -1, WOODL); board(9, 21, 13, 1, PALE);
    return out(b);
  });
  /** 雪坡口上堆着的雪：v 0 横着两格，v 1 竖着两格。 */
  const snowbar = (v) => memo('snowbar:' + v, () => {
    const b = v ? Px.brush(22, 44) : Px.brush(40, 28), puffs = v ? [[11, 34, 10, 9], [9, 23, 9, 8], [12, 13, 8, 8]] : [[10, 19, 10, 8], [29, 19, 10, 8], [20, 14, 10, 9]];
    each(puffs, (x, y, rx, ry) => b.ell(x, y, rx, ry, '#b9cde6').ell(x - 1, y - 1.4, rx - 1, ry - 1.4, '#e6eff8').ell(x - 2, y - 3, rx * 0.62, ry * 0.52, '#ffffff'));
    if (v) flagpole(b, 14, 0, 18, RED); else flagpole(b, 20, 0, 16, RED);
    return out(b);
  });
  /** 坡顶一排雪板，插着旗。 */
  const skis = (f) => memo('skis:' + f, () => {
    const b = Px.brush(40, 40);
    b.r(34, 0, 2, 38, WOOD).r(34, 0, 1, 38, WOODL); for (let i = 0; i < 13; i++) b.r(33 - i, 2 + Math.round(i * 0.35 + Math.sin(i / 2 + f * 2)), 1, 9 - Math.round(i * 0.65), i % 5 === 4 ? '#f28a72' : RED);
    b.r(1, 21, 29, 3, WOOD).r(1, 21, 29, 1, PALE).r(2, 21, 3, 17, WOOD).r(26, 21, 3, 17, WOOD).r(2, 21, 1, 17, WOODL).r(26, 21, 1, 17, WOODL);
    each([[6, RED, '#fff3dc', 0], [13, '#3f78c8', GOLD, 3], [20, '#4f9a6a', '#fff3dc', 1]], (x, col, line, d) => b.r(x + 1, 6 + d, 3, 1, lit(col, 0.5)).r(x, 7 + d, 5, 31 - d, col).r(x, 7 + d, 1, 31 - d, lit(col, 0.45)).r(x + 4, 7 + d, 1, 31 - d, dim(col, 0.28)).r(x + 1, 12 + d, 3, 2, line).r(x + 1, 18 + d, 3, 1, line).r(x + 1, 25 + d, 3, 4, dim(col, 0.3)));
    b.ell(16, 38, 15, 1.8, '#ffffff');
    return out(b);
  });
  /** 坡底的雪屋：一块块雪砖垒的，里头点着灯。 */
  const igloo = () => memo('igloo', () => {
    const b = Px.brush(54, 40), m = 27;
    for (let y = 4; y < 38; y++) {
      const k = (38 - y) / 34, half = Math.round(25 * Math.sqrt(Math.max(0, 1 - k * k * 0.98))), row = Math.floor((38 - y) / 6), off = (row % 2) * 5;
      for (let x = m - half; x < m + half; x++) { const joint = (38 - y) % 6 === 0 || (x + off) % 11 === 0, u = (x - m) / half; b.p(x, y, joint ? (u > 0.35 ? '#93b2d8' : '#bcd2ea') : u > 0.55 ? '#bcd0e8' : u > 0.15 ? '#dbe8f5' : u < -0.5 && k > 0.5 ? '#ffffff' : '#f2f8fd'); }
    }
    b.ell(m, 30, 11, 10, '#c4d8ee').r(m - 11, 30, 22, 9, '#c4d8ee').ell(m, 31, 8.4, 8, '#7a4a34').r(m - 8, 31, 17, 8, '#7a4a34').ell(m, 33, 6, 6, '#d88a3a').ell(m, 34.5, 3.6, 4, '#ffe08a').r(m - 8, 37, 17, 2, '#a85f34');
    b.r(m - 11, 22, 22, 1, '#ffffff');
    return out(b);
  });
  /** 上山顶的口子：两根桩一条红绳，挂着个小木牌。 */
  const rope = () => memo('rope', () => {
    const b = Px.brush(36, 30);
    for (const x of [1, 32]) b.r(x, 4, 3, 25, WOOD).r(x, 4, 1, 25, WOODL).r(x - 1, 2, 5, 3, '#ffffff');
    for (let i = 0; i < 28; i++) for (const [y, d] of [[8, 5], [17, 4]]) b.r(4 + i, y + Math.round(d * Math.sin(i / 27 * Math.PI)), 1, 2, i % 6 < 3 ? RED : '#f4ead2');
    b.r(12, 15, 13, 9, PALE).r(12, 15, 13, 1, '#fff0c8').r(12, 23, 13, 1, WOODD).ell(18.5, 19.4, 3, 2.4, '#7a5040').p(17, 17, '#7a5040').p(20, 17, '#7a5040');      // 画着一只狗爪
    return out(b);
  });
  /** 山顶的石堆：一块压一块，拴着几条彩布。 */
  const cairn = (f) => memo('cairn:' + f, () => {
    const b = Px.brush(48, 48), m = 24;
    b.line(m, 2, 2, 34, '#a8b4c8').line(m, 2, 46, 34, '#a8b4c8').r(m, 0, 1, 14, WOODD);
    for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const x = m + d * (3 + i * 3.6), y = 6 + i * 5.2, c = ['#4f86d8', '#ffffff', RED, '#4f9a6a', GOLD][i % 5]; b.r(x - 2, y, 4, 5 + ((i + f) % 2), c).r(x - 2, y, 4, 1, lit(c, 0.4)); }
    each([[24, 42, 15, 5.4, 1], [22, 34, 11.6, 5, 2], [25, 27, 8.8, 4.4, 3], [23, 21, 6.2, 3.6, 4], [24, 15.6, 4, 2.8, 5]], (x, y, rx, ry, s) => b.ell(x, y, rx, ry, s % 2 ? '#8b98b2' : '#9aa6bd').ell(x - rx * 0.2, y - ry * 0.3, rx * 0.68, ry * 0.52, s % 2 ? '#b2bdd0' : '#c0c9d8').ell(x - 1, y - ry * 0.76, rx * 0.72, ry * 0.32, '#ffffff'));
    return out(b);
  });
  const snowbench = () => memo('snowbench', () => { const b = Px.brush(32, 15); b.r(4, 6, 4, 8, '#7a88a4').r(24, 6, 4, 8, '#66748f').r(0, 3, 32, 4, WOOD).r(0, 3, 32, 1, PALE).r(0, 6, 32, 1, WOODD).r(0, 0, 13, 3, '#ffffff').r(26, 1, 6, 2, '#ffffff').r(1, 2, 12, 1, '#d3e2f0'); return out(b); });
  /** 岚先生的望筒：三条腿，铜的。 */
  const scope = () => memo('scope', () => {
    const b = Px.brush(26, 31), Y = '#d8a83a', L = '#ffe9a0', D = '#96702a';
    b.line(12, 14, 5, 29, WOODD).line(13, 14, 12, 30, WOOD).line(13, 14, 21, 29, WOODD).line(12, 14, 4, 29, WOODL).r(8, 22, 9, 1, WOODD).r(11, 12, 4, 4, D);
    for (let i = 0; i < 20; i++) { const x = 3 + i, y = 11 - Math.round(i * 0.42), h = i > 13 ? 6 : i > 6 ? 5 : 4; b.r(x, y, 1, h, i === 6 || i === 13 ? D : Y).r(x, y, 1, 1, L).r(x, y + h - 1, 1, 1, D); }
    b.r(22, 1, 2, 8, D).r(23, 2, 1, 6, '#a9daf0').r(2, 10, 2, 5, '#4a3a40');
    return out(b);
  });
  /** 岚先生记天的小屋：石头墙，雪顶子，窗口亮着。 */
  const hut = () => memo('hut', () => {
    const b = Px.brush(84, 47), wall = ['#a3afc4', '#8b98b0', '#bcc6d6'];
    for (let y = 17; y < 46; y += 5) for (let x = 6 + ((y - 17) / 5 % 2) * -4; x < 78; x += 9) { const c = wall[Math.floor(hash2(x, y) * 3)], x0 = Math.max(6, x), n = Math.min(78, x + 9) - x0; b.r(x0, y, n, 5, c).r(x0, y, n, 1, lit(c, 0.35)).r(x0 + n - 1, y, 1, 5, dim(c, 0.3)).r(x0, y + 4, n, 1, dim(c, 0.3)); }
    b.r(62, 17, 16, 29, 'rgba(70,84,120,.28)');
    for (let i = 0; i < 17; i++) { const half = 24 + i * 1.12, x0 = Math.round(42 - half), n = Math.round(half * 2); b.r(x0, 2 + i, n, 1, i < 2 ? '#ffffff' : '#f4f9fd').r(x0 + Math.round(n * 0.62), 2 + i, n - Math.round(n * 0.62), 1, i % 5 === 4 ? '#c3d6ea' : '#d9e6f2'); }
    b.r(0, 18, 84, 2, '#b4c9e0'); for (let i = 1; i < 83; i += 3) { const n = 1 + Math.floor(hash2(i, 5) * 4); b.r(i, 20, 1, n, '#e8f6fd').p(i, 19 + n, '#a9d3ea'); }
    b.r(14, 24, 12, 22, WOODD).r(15, 25, 10, 21, '#a8583a').r(15, 25, 3, 21, '#c8744e').r(20, 25, 1, 21, '#7a3a2a').p(23, 35, GOLD);
    each([[36, 26, 14], [58, 26, 12]], (x, y, w) => b.r(x - 1, y - 1, w + 2, 11, WOODD).r(x, y, w, 9, '#ffdf8a').r(x, y, w, 2, '#fff4c8').r(x + (w >> 1), y, 1, 9, WOODD).r(x, y + 4, w, 1, WOODD).r(x - 2, y + 10, w + 4, 2, '#ffffff'));
    b.r(66, 0, 7, 9, '#8b98b0').r(66, 0, 2, 9, '#bcc6d6').r(65, 0, 9, 2, '#ffffff');
    b.line(6, 14, 6, 3, WOODD).line(1, 5, 11, 5, WOODD).ell(1.5, 5, 1.8, 1.8, RED).ell(11, 5, 1.8, 1.8, '#f4ead2');      // 看风的小转子
    return out(b);
  });

  // ---------- 松林 ----------
  /** 林子里的大松树：一层压一层，雪压弯了枝。 */
  const fir = (v) => memo('fir:' + v, () => {
    const W = 40, H = 62 - v * 3, b = Px.brush(W, H), m = 20, leaf = FIR[1 + v % 2], dk = FIR[0], TIERS = 5;
    b.r(m - 2, H - 9, 5, 9, WOOD).r(m - 2, H - 9, 1, 9, WOODL).r(m + 2, H - 9, 1, 9, WOODD);
    for (let t = TIERS - 1; t >= 0; t--) {
      const top = Math.round(t * (H - 20) / TIERS), n = Math.round(15 + t * 1.6), wide = 6.4 + t * 2.7;
      for (let i = 0; i < n; i++) {
        const k = i / n, half = 1 + wide * Math.pow(k, 0.86) + (i % 4 === 3 ? 1.3 : 0), y = top + i;
        for (let x = Math.round(m - half); x < m + half; x++) {
          const u = (x - m) / half, snow = k < 0.36 - u * 0.16 + 0.16 * Math.sin(x * 1.3 + t * 2) || (k > 0.6 && k < 0.8 && hash2(x >> 1, t + v) > 0.62 && u < 0.5);
          b.p(x, y, snow ? (u > 0.3 ? '#c3d6ea' : '#ffffff') : k > 0.86 ? dk : u > 0.3 ? dk : u < -0.35 && (x + y) % 3 === 0 ? lit(leaf, 0.22) : leaf);
        }
      }
    }
    b.ell(m, H - 1, 7, 1.6, '#e6eff8');
    return out(b);
  });
  /** 松枝压弯了堵着口子；v 1 是竖着的那一处。 */
  const boughs = (v) => memo('boughs:' + v, () => {
    const b = v ? Px.brush(24, 46) : Px.brush(42, 30), n = v ? 9 : 11;
    for (let i = 0; i < n; i++) {
      const x = v ? 11 + Math.sin(i * 2.1) * 4 : 4 + i * 3.4, y = v ? 9 + i * 4 : 17 + Math.sin(i * 1.7) * 4, r = 6 + hash2(i, v) * 2;
      b.ell(x, y, r, r * 0.62, FIR[0]).ell(x - 0.6, y - 1.2, r * 0.86, r * 0.46, FIR[1 + i % 2]);
      for (let q = -3; q <= 3; q++) b.line(Math.round(x + q * 1.6), Math.round(y + 1), Math.round(x + q * 2.4), Math.round(y + 5), q % 2 ? FIR[1] : FIR[0]);
      b.ell(x - 1, y - 2.6, r * 0.66, r * 0.28, '#ffffff');
    }
    if (v) b.line(8, 2, 14, 44, WOODD).line(9, 2, 15, 44, WOOD); else b.line(1, 20, 40, 14, WOODD).line(1, 19, 40, 13, WOOD);
    return out(b);
  });
  /** 树桩：锯平了的一圈圈，喂小鹿的吃的就搁在上头。 */
  const FOOD = { berry: (b) => each([[6, 2], [9, 1], [12, 2], [8, 4], [11, 4]], (x, y) => b.ell(x, y, 1.7, 1.7, '#ff9a2e').p(x - 1, y - 1, '#ffe08a')), veg: (b) => b.ell(9, 3, 4.6, 2.2, '#6fb55a').ell(8, 2.4, 2.6, 1.2, '#b8e08a').r(11, 2, 3, 2, '#f4f8e8'), pinenut: (b) => each([[6, 3], [9, 2], [12, 3], [9, 5]], (x, y) => b.ell(x, y, 1.4, 1.9, '#b87a48').p(x - 1, y - 1, '#f4dcae')) };
  const stump = (it) => memo('stump:' + it, () => {
    const b = Px.brush(18, 18);
    b.r(2, 8, 14, 8, WOOD).r(2, 8, 2, 8, WOODL).r(13, 8, 3, 8, WOODD).ell(9, 15.6, 7, 2, WOODD).r(6, 11, 1, 5, WOODD).r(10, 10, 1, 5, WOODD).ell(9, 8, 7.4, 3.2, PALE).ell(9, 8, 5, 2, WOODL).ell(9, 8, 2.6, 1, PALE).ell(1.5, 16, 2, 1.2, '#ffffff').ell(16, 16.4, 2, 1, '#ffffff');
    if (it) { const q = Px.brush(18, 7); FOOD[it](q); b.put(q.c, 0, 3); }
    return out(b);
  });
  /** 能藏一个人的雪堆。 */
  const drift = () => memo('drift', () => { const b = Px.brush(40, 27); b.ell(20, 18, 19, 8.4, '#a9c1e2').ell(18, 16, 17, 9, '#dbe8f6').ell(15, 12, 11, 8, '#f4f9fe').ell(12, 9, 7, 4.6, '#ffffff').ell(30, 17, 8, 6, '#c3d6ee').ell(28, 14, 6, 4, '#eaf3fb').line(33, 2, 29, 12, WOODD).line(34, 2, 30, 12, WOOD).line(32, 6, 37, 4, WOODD); return out(b); });

  // ---------- 冰洞 ----------
  const ICE = ['#1f4a86', '#3468a8', '#5a96cc', '#8cc4e8', '#c4e8f8', '#f4fcff'];
  const block = (b, x, y, w, h) => b.r(x, y, w, h, ICE[3]).r(x, y, w, 3, ICE[4]).r(x, y, 1, h, ICE[5]).r(x + w - 2, y + 2, 2, h - 2, ICE[2]).r(x, y + h - 1, w, 1, ICE[2]).r(x + 3, y + 5, 1, 4, ICE[5]);
  const DEN = { x: 16, y: 336, w: 512, h: 352 }, LAMPS = G.TOWNS.snow.map.things.filter((o) => o.kind === 'icelamp').map((o) => [o.x * 16 + 8, o.y * 16 + 8]);
  // 洞是几个圆拼起来的，跟地图上走得动的那几格是同一套
  const ROOMS = [[252, 540, 176, 92], [96, 506, 78, 78], [196, 474, 74, 46], [140, 610, 90, 46], [372, 588, 84, 54], [318, 490, 70, 40]];
  /** 一点一点先量好：dn 是往下几个像素到洞里的地（0 就在地上，99 够不着）；up 在墙里是往上几个像素到地，在地上是离上头的墙多远。 */
  const den = () => memo('den', () => {
    const { x: X, y: Y, w, h } = DEN, dn = new Uint8Array(w * h).fill(99), up = new Uint8Array(w * h).fill(99);
    const open = (x, y) => (x > 420 && y > 542 && y < 578) || ROOMS.some(([cx, cy, rx, ry]) => { const wob = 1 + 0.05 * Math.sin(x / 9 + y / 13) + 0.03 * Math.sin(x / 4 - y / 7); return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < wob; });
    for (let x = 0; x < w; x++) {
      for (let y = h - 1, n = 99; y >= 0; y--) { n = open(X + x, Y + y) ? 0 : Math.min(99, n + 1); dn[y * w + x] = n; }
      for (let y = 0, n = 99, was = 1; y < h; y++) { const wall = dn[y * w + x] ? 1 : 0; n = wall === was ? Math.min(99, n + 1) : wall ? 1 : 0; was = wall; up[y * w + x] = n; }
    }
    return { dn, up };
  });
  const GLACIER = ['#12305e', '#1a4078', '#275a98', '#3a78b8', '#5698d2', '#7cb8e4', '#a8d8f2', '#dcf4fc'];
  /** 洞里的墙、地上的光，还有凿不动的那一大片。 */
  function grotto(b) {
    const { x: X, y: Y, w, h } = DEN;
    if (b.x >= X + w || b.y + b.h <= Y || b.y >= Y + h) return;
    const { dn, up } = den(), ink = GLACIER.map(C.hex2rgb), snow = ['#ffffff', '#dfeaf6', '#b2cae8'].map(C.hex2rgb), grain = (x, y) => ((x * 2 + y * 3) % 5) / 5 - 0.4;
    V.patch(b, 0, Y, X + w, h, (x, y) => {
      const i = (y - Y) * w + Math.max(0, x - X), d = x < X ? 99 : dn[i], brim = Math.min(X + w - 2 - x, Y + h - 1 - y) - 5 - 6 * sway(x + y, 17, 55), tall = 50 + 16 * sway(x, 27, 41) + 5 * sway(x, 6, 42), lip = Y + 9 + 5 * sway(x, 19, 43) + 2 * sway(x, 5, 44);
      if (y < lip) return y < lip - 3 ? snow[0] : snow[y < lip - 1 ? 1 : 2];                                    // 镇子南边的雪檐
      if (!d) {                                                                                                   // 地上：挨着墙的一圈暗，墙的影子倒在冰上
        const n = up[i];
        if (n < 3) return [26, 70, 128, 150];
        if (n < 26 && sway(x + 3 * Math.sin(y / 5), 5, 45) > 0.5) return [214, 242, 252, 92 - n * 3.4];
        if (n < 20) return [52, 112, 176, 96 - n * 4.6];
        const crack = Math.abs(sway(x + y * 0.6, 37, 53) - sway(y - x * 0.4, 41, 54));
        return crack < 0.012 ? [240, 252, 255, 190] : crack < 0.02 ? [84, 144, 200, 110] : null;
      }
      if (d <= tall && brim > 0) {                                                                                            // 朝南的冰墙：冻住的瀑布，一绺一绺的
        const v = d / tall, bend = x + 5 * sway(y, 31, 46) + 2 * sway(y, 9, 47), col = Math.floor(bend / 9 + 1.6 * sway(bend, 21, 48)), a = (bend / 9 + 1.6 * sway(bend, 21, 48)) - col, bright = hash2(col, 49);
        let c = 1.6 + v * 3.1 + bright * 1.3 + (a < 0.16 ? 1.5 : a < 0.4 ? 0.6 : a > 0.82 ? -1.5 : 0);
        if (d > tall - 3) c = 7; else if (d > tall - 6) c += 1;
        if (hash2(col, Math.floor((y + bright * 30) / 13)) > 0.74 && (y + Math.round(bright * 30)) % 13 < 2) c += 1.6;      // 一圈一圈冻起来的棱
        return ink[clamp(Math.round(c + grain(x, y) * 0.9), 0, 7)];
      }
      if (brim < 0) return snow[brim > -2 ? 2 : brim > -4 ? 1 : 0];                                               // 东头、南头，雪丘的边
      const n = x < X ? 99 : up[i];                                                                               // 凿不动的：南边的墙只看得见顶上一道亮边
      if (n < 9) return ink[n < 2 ? 7 : n < 4 ? 5 : n < 7 ? 3 : 2];
      return hash2(x, y) > 0.985 ? ink[4] : ink[sway(x + y * 0.5, 23, 51) + sway(y - x * 0.3, 17, 52) + grain(x, y) * 0.3 > 1.12 ? 1 : 0];
    });
    if (b.y + b.h > Y + 60) for (const [x, y] of LAMPS) for (const [rx, ry, a] of [[46, 26, 0.16], [32, 17, 0.22], [18, 9, 0.34]]) b.ell(x, y + 4, rx, ry, `rgba(255,232,178,${a})`);      // 灯照在冰上，暖的一汪
  }
  /** 松伯刻在冰墙上的鱼：n 是描到第几笔，没描的只剩一点点痕；描齐了自己会亮。 */
  const icefish = (n, f) => memo(`icefish:${n}:${f}`, () => {
    const W = 82, H = 48, K = 0.46, b = Px.brush(W, H), all = G.Carve.STROKES, whole = n >= all.length;
    for (let y = 0; y < H; y++) {
      const l = Math.round(2 + 3 * sway(y, 8, 61)), r = Math.round(W - 2 - 3 * sway(y, 9, 62)), k = y / H;
      if (y < 2 + 2 * sway(l, 5, 63)) continue;
      b.r(l, y, r - l, 1, k < 0.12 ? '#a8d8f2' : k < 0.4 ? '#4f92cc' : k < 0.75 ? '#3f7ebc' : '#336ca8').r(l, y, 2, 1, '#dcf4fc').r(r - 2, y, 2, 1, '#275a98');
    }
    b.line(8, 40, 26, 6, 'rgba(220,244,252,.28)').line(12, 42, 30, 8, 'rgba(220,244,252,.28)').line(62, 44, 76, 18, 'rgba(220,244,252,.2)');
    if (whole) { b.ell(38, 23, 25, 11.4, 'rgba(255,226,150,.3)'); b.ell(36, 23, 18, 7.6, `rgba(255,240,190,${f ? 0.34 : 0.24})`); }
    all.forEach(({ at }, i) => {
      for (const [dx, dy, col] of i < n ? [[1, 1, '#1f4a86'], [0, 0, whole ? '#fff2c0' : '#f4fcff'], [0, 1, whole ? '#ffe08a' : '#c4e8f8']] : [[0, 0, '#6aa8dc']]) for (let j = 1; j < at.length; j++) {
        const [ax, ay] = at[j - 1], [bx, by] = at[j], m = Math.ceil(Math.hypot(bx - ax, by - ay) * K);
        for (let s = 0; s <= m; s++) if (i < n || (s + j) % 4 < 2) b.p(Math.round(4 + (ax + (bx - ax) * s / m) * K) + dx, Math.round(4 + (ay + (by - ay) * s / m) * K) + dy, col);
      }
    });
    if (whole) for (let i = 0; i < 5; i++) b.r(75, 38 - i * 6, i === 4 ? 5 : 3, 1, i === 4 ? '#fff6cc' : '#a8d8f2');                 // 一年一道，量个头的
    return out(b);
  });
  /** 冰里冻着东西的一块，隔着冰看得见个影子；v 1 是闪一下的那一帧。 */
  const lump = (v) => memo('lump:' + v, () => {
    const b = Px.brush(18, 17);
    b.ell(9, 13, 8.4, 3.4, ICE[1]).ell(9, 9, 7.6, 6.6, ICE[2]).ell(8.4, 8, 6.4, 5.6, ICE[3]).ell(9.4, 10, 3.6, 2.8, '#3a62a0').ell(8.6, 9.4, 2, 1.4, '#6a5a7a').r(4, 4, 5, 1, ICE[5]).r(3, 5, 2, 4, ICE[5]).r(5, 5, 3, 1, ICE[4]).line(12, 5, 14, 9, ICE[4]).p(13, 12, ICE[4]).p(5, 13, ICE[3]);
    if (v) b.r(12, 1, 1, 7, '#ffffff').r(9, 4, 7, 1, '#ffffff').p(12, 4, '#fff6c8');
    return out(b);
  });
  /** 还没凿穿的冰塞，镐插在上头。 */
  const plug = () => memo('plug', () => {
    const b = Px.brush(26, 52);
    each([[1, 36, 12, 15], [13, 37, 12, 14], [6, 24, 13, 13], [0, 22, 7, 15], [18, 25, 7, 13], [3, 12, 10, 13], [13, 13, 10, 12]], (...q) => block(b, ...q));
    b.line(12, 14, 23, 1, WOODD).line(11, 14, 22, 1, WOODL).line(15, 1, 25, 7, PAL.iron).line(15, 0, 25, 6, '#c9d4e4');
    return out(b);
  });
  const spires = (v) => memo('spires:' + v, () => {
    const b = Px.brush(18, 38);
    each([[[5, 30, 4], [12, 20, 4], [9, 36, 5]], [[12, 32, 5], [5, 22, 4], [15, 14, 3]], [[8, 36, 5], [14, 26, 4], [3, 16, 3]]][v], (x, h, w) => { for (let i = 0; i < h; i++) { const half = Math.max(0.6, w * Math.pow(i / h, 0.8)), y = 37 - h + i, x0 = Math.round(x - half), n = Math.max(1, Math.round(half * 2)); b.r(x0, y, n, 1, ICE[3]).r(x0, y, Math.max(1, Math.round(n * 0.3)), 1, ICE[5]).r(x0 + Math.round(n * 0.62), y, n - Math.round(n * 0.62), 1, ICE[1 + (i % 7 < 2 ? 1 : 0)]); } });
    return out(b);
  });
  /** 冻在冰里的灯：暖的一团，隔着冰看有点化开了。 */
  const icelamp = (v, f) => memo(`icelamp:${v % 2}:${f}`, () => {
    const b = Px.brush(18, 23);
    b.r(1, 6, 16, 16, ICE[2]).r(1, 6, 16, 3, ICE[4]).r(1, 6, 2, 16, ICE[4]).r(14, 8, 3, 14, ICE[1]).r(4, 3, 11, 4, ICE[3]).r(4, 3, 11, 1, ICE[5]);
    b.ell(8.5, 13.5, 5, 6, '#e8a050').ell(8.5, 13.5, 3.6 + f * 0.5, 4.4 + f * 0.6, '#ffce6a').ell(8.5, 14, 1.8, 2.6, '#fff6cc').r(3, 9, 1, 7, ICE[5]).p(12, 9, ICE[5]);
    return out(b);
  });

  // ---------- 冰洞外头：一座盖着雪的小丘 ----------
  /** 一层柔和的起伏，0 到 1。 */
  const soft = (x, y, cell, seed) => { const j = Math.floor(y / cell), k = y / cell - j, a = sway(x, cell, seed + j * 7); return a + (sway(x, cell, seed + j * 7 + 7) - a) * k * k * (3 - 2 * k); };
  const DUNES = [
    { up: 34, down: 60, at: [[-20, 428, 30], [70, 404, 56], [170, 414, 50], [250, 440, 20]] }, { up: 40, down: 66, at: [[250, 420, 20], [340, 396, 60], [440, 404, 60], [512, 430, 30]] },
    { up: 36, down: 56, at: [[20, 540, 24], [120, 516, 54], [230, 530, 50], [330, 566, 24]] }, { up: 34, down: 60, at: [[310, 520, 20], [400, 498, 50], [470, 506, 44], [500, 520, 20]] },
    { up: 34, down: 44, at: [[-10, 640, 34], [90, 624, 50], [180, 640, 26]] }, { up: 34, down: 50, at: [[210, 648, 24], [320, 624, 54], [430, 636, 44], [516, 660, 20]] },
  ];
  const TUFTS = [[24, 420, 22], [36, 432, 26], [150, 398, 20], [262, 412, 24], [274, 424, 20], [420, 388, 22], [60, 500, 24], [74, 514, 28], [206, 508, 22], [300, 540, 26], [316, 552, 22], [440, 486, 24], [454, 498, 20], [30, 590, 24], [140, 606, 26], [152, 618, 22], [260, 612, 24], [380, 606, 26], [394, 620, 22], [470, 612, 22], [90, 664, 24], [220, 668, 22], [350, 668, 24], [482, 664, 22]];
  const mouth = (x, y) => box(x, y, 497 + 3 * sway(y, 9, 71), 531 + 3 * sway(x, 7, 72), 560, 581, 12);
  /** 雪丘的一块，176 见方；进了洞就淡掉。 */
  const roof = (i, j) => memo(`roof:${i}:${j}`, () => {
    const b = Px.window(i * 176, 336 + j * 176, 176, 176), tint = ['#ffffff', '#f1f6fb', '#dfe9f3', '#c4d7ef', '#9dbbe0', '#5f93cc', '#2f62a0', '#bfe4f6'].map(C.hex2rgb), edge = (y) => 521 - 6 * sway(y, 15, 73);
    V.patch(b, 0, 336, 528, 352, (x, y) => { const v = soft(x, y, 26, 74); return hash2(x, y) > 0.985 ? tint[3] : v > 0.62 ? tint[2] : v > 0.44 ? tint[1] : tint[0]; });
    V.relief(b, DUNES, FACE.map((c, k) => (k === 4 ? '#f1f6fb' : k < 4 ? C.mix(c, '#f1f6fb', 0.25) : c)), { rim: '#ffffff' });
    for (let k = 0; k < 34; k++) smallPine(b, k * 15.6 + hash2(k, 13) * 8, 366 + hash2(k, 15) * 7, 20 + hash2(k, 18) * 8, k % 2 ? '#3f7a72' : '#356a66');      // 镇子南边原来就有的那一排
    for (const [x, y, n, lean] of [[112, 452, 26, 0.5], [236, 470, 30, -0.35], [352, 452, 22, 0.4], [180, 566, 28, -0.4], [420, 560, 24, 0.35], [300, 640, 24, 0.4]]) for (let s = -n; s <= n; s++) {      // 几道裂缝，透出底下的蓝
      const w = Math.round(3.4 * Math.sqrt(1 - (s / n) ** 2) + sway(s, 5, x)), cy = Math.round(y + s * lean + 3 * Math.sin(s / 5 + x));
      b.r(x + s, cy - w - 1, 1, 1, '#ffffff').r(x + s, cy - w, 1, w, '#2f62a0').r(x + s, cy, 1, w, '#5698d2').r(x + s, cy + w, 1, 1, '#c4e8f8');
    }
    each(TUFTS, (x, y, h) => smallPine(b, x, y, h, FIR[1 + (x & 1)]));
    each([[206, 440, 9, 12], [52, 560, 8, 11], [330, 478, 9, 12], [468, 540, 9, 13], [250, 560, 8, 10], [408, 650, 9, 12]], (x, y, w, h) => crag(b, x, y, w, h, x));
    const d = b.g.getImageData(0, 0, 176, 176), q = d.data;
    for (let k = 0; k < q.length; k += 4) {                                                                                            // 东头的边、洞口
      const x = b.x + (k / 4) % 176, y = b.y + Math.floor(k / 4 / 176), e = edge(y) - x;
      if (e <= 0 || mouth(x, y)) { q[k + 3] = 0; continue; }
      const c = mouth(x, y + 3) || mouth(x + 2, y) ? tint[7] : mouth(x, y - 3) ? tint[0] : mouth(x, y + 9) || mouth(x + 6, y) ? tint[5] : mouth(x + 9, y + 2) ? tint[4] : e < 2 ? tint[4] : e < 7 ? tint[3] : null;
      if (c) [q[k], q[k + 1], q[k + 2]] = c;
    }
    b.g.putImageData(d, 0, 0);
    return b.c;
  });
  let lift = 0, clock = 0;                                       // 雪丘掀开了几成；上一帧是几秒
  const inside = (p) => p.x < 524 && p.y > 340;
  /** 洞里比外头暗：一层深蓝，灯和人那儿是亮的。天黑了整张画面都暗，就不用这一层了。 */
  let murk = null;
  function dim2(wg, cam) {
    const { R: { sheet }, L } = { R: G.Render, L: G.Light }, a = 0.4 * lift - L.dark(G.state.clock), p = G.player;
    if (a <= 0) return;
    murk = sheet(murk);
    L.veil(murk.getContext('2d'), murk.width, murk.height, cam, a, L.lamps(G.map).concat(LAMPS.map(([x, y]) => ({ x, y: y - 4, r: 58 })), { x: p.x, y: p.y - 10, r: 34 }));
    const x0 = Math.max(0, DEN.x - 16 - cam.x), y0 = Math.max(0, DEN.y + 12 - cam.y), w = Math.min(murk.width, 526 - cam.x) - x0, h = Math.min(murk.height, 688 - cam.y) - y0;
    if (w > 0 && h > 0) wg.drawImage(murk, x0, y0, w, h, x0, y0, w, h);
  }
  function over(wg, cam, time) {
    const dt = clamp(time - clock, 0, 0.1), W = wg.canvas.width, H = wg.canvas.height;
    clock = time;
    lift = clamp(lift + (inside(G.player) ? dt : -dt) * 3.4, 0, 1);
    if (cam.x < 528 && cam.y + H > 336) {
      if (lift > 0) dim2(wg, cam);
      if (lift < 1) {
        wg.globalAlpha = 1 - lift * lift * (3 - 2 * lift);
        for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = i * 176 - cam.x, y = 336 + j * 176 - cam.y; if (x < W && y < H && x + 176 > 0 && y + 176 > 0) wg.drawImage(roof(i, j), x, y); }
        wg.globalAlpha = 1;
      }
    }
  }
  /** 冰墙里头慢慢游过去的影子。 */
  const ghost = (n) => memo('ghost:' + n, () => { const w = 15 + n * 4, b = Px.brush(w, 9 + n); b.ell(w * 0.42, 4.5 + n / 2, w * 0.4, 2.6 + n * 0.5, 'rgba(14,40,92,.42)').line(w - 5, 4 + (n >> 1), w - 1, 1, 'rgba(14,40,92,.42)').line(w - 5, 5 + (n >> 1), w - 1, 8 + (n >> 1), 'rgba(14,40,92,.42)'); return b.c; });
  const crown = () => memo('crown', () => { const { dn } = den(); return Array.from({ length: DEN.w }, (_, x) => { for (let y = 60; y < DEN.h; y++) if (!dn[y * DEN.w + x]) return y + DEN.y; return 0; }); });      // 每一竖行，北墙的脚在哪
  function under(wg, cam, time) {
    if (lift > 0 && cam.y < 520) for (let i = 0; i < 4; i++) {
      const way = i % 2 ? 1 : -1, span = 392, k = G.wrap(time * (7 + i * 2.3) * way + i * 131, span), x = 28 + k, foot = crown()[Math.round(x) - DEN.x], c = ghost(i % 3);
      if (!foot) continue;
      const y = foot - 27 - (i % 3) * 5 + 4 * Math.sin(time * 0.5 + i * 2), a = Math.min(1, k / 30, (span - k) / 30);
      wg.globalAlpha = a; wg.save(); wg.translate(Math.round(x) - cam.x, Math.round(y) - cam.y); if (way > 0) wg.scale(-1, 1); wg.drawImage(c, -(c.width >> 1), 0); wg.restore(); wg.globalAlpha = 1;
    }
  }

  A.add('snow', {
    under, over, air: (p) => (inside(p) ? '' : '飘雪'),
    land: (b) => { mountain(b); woods(b); grotto(b); },
    ground: Object.assign({}, A.of('snow').ground, { parts: [
      { at: [0, 21, 33, 22], grass: ['#bfe2f5', '#a6d2ed', '#8cc0e4', '#6a9fd0'], tuft: '#78aede', flowers: ['#ffffff', '#dcf4fc', '#ffffff', '#c4e8f8'], ice: ['#f8feff', '#cdf0fa', '#a2dcf0', '#74bcde'] },
    ] }),
    wild,
    sprites: {
      signs, snowbar: (o) => snowbar(o.v), skis: (o, t) => skis(slow(t * 2, 0)), igloo, rope, cairn: (o, t) => cairn(slow(t * 3, 1)), snowbench, scope, hut,
      fir: (o) => fir((o.x * 3 + o.y) % 3), boughs: (o) => boughs(o.v), stump: () => stump((G.Deer.it && G.Deer.it.bait && !G.Deer.it.bait.hand && G.Deer.it.bait.it) || ''), drift,
      icefish: (o, t, env) => icefish(G.Carve.done(env.state), slow(t * 2, 1)), plug, spires: (o) => spires(o.v), icelamp: (o, t) => icelamp(o.v, slow(t * 2, o.v)),
    },
    foot: { fir: 11 },
    out: {
      mound: lump, soil: ['#ffffff', '#c4e8f8', '#8cc4e8'], gems: [['#4a8fc8', '#a9dcf4', '#ffffff'], ['#5f86d0', '#b9ccf6', '#ffffff'], ['#3f9ab0', '#a4e8ec', '#ffffff']],
      lane: ['#ffffff', '#e8f1fa', '#d6e5f3', '#ffffff', '#93b2da'], ridge: ['#ffffff', '#dce9f6', '#86a8d6'], dust: ['#ffffff', '#e6f0fa', '#cfe0f2'], mark: ['rgba(110,142,196,.6)', 'rgba(255,255,255,.7)'],
    },
    gallery: () => [['路牌', signs()], ['雪堆', snowbar(0)], ['雪堆', snowbar(1)], ['雪板', skis(0)], ['雪屋', igloo()], ['红绳', rope()], ['石堆', cairn(0)], ['长凳', snowbench()], ['望筒', scope()], ['石屋', hut()], ...[0, 1, 2].map((v) => ['大松', fir(v)]), ['松枝', boughs(0)], ['松枝', boughs(1)], ['树桩', stump('')], ['树桩', stump('berry')], ['雪堆', drift()], ['冰塞', plug()], ...[0, 1, 2].map((v) => ['冰柱', spires(v)]), ['冰灯', icelamp(0, 0)]],
  });
})(globalThis.G = globalThis.G || {});
