// 新鲜事里的人和摆在地上的东西：柿子、雪堆、布匹、羊、孩子、虫子、灯笼、萤火虫、端着碗等的街坊。
// 只管画：东西在 G.Days.props、G.Days.folk 里，怎么动在 days.js。
(function (G) {
  'use strict';

  const A = (G.DaysArt = {});
  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, I = G.Icons, TILE = G.TILE;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const out = (b) => Px.outline(b.c || b, PAL.line);
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', RED = '#e2483a', GOLD = '#f2c84a', PAPER = '#fff8e8';
  const pick = (list, i) => list[((i % list.length) + list.length) % list.length];

  // ---------- 小东西 ----------
  // 每样 (b, i 第几样, f 第几帧, k 清掉了几成)：画在 size 那么大的画布上，外头统一描边。脚底是画布的下沿
  const CLOTHS = ['#d8486a', '#4f8fc0', '#e8a23c', '#6fae5a', '#8f6ac0'];
  const fruit = (col, hi, lo) => (b) => b.ell(5, 5.6, 4.6, 4.2, col).ell(3.8, 4.4, 1.9, 1.5, hi).r(3, 8, 5, 1, lo);
  const ART = {
    persimmon: { size: [10, 10], draw: (b) => fruit('#f0762e', '#ffab62', '#cf5420')(b).r(2, 1, 6, 1, '#6f9a3c').r(4, 0, 2, 3, '#4f7f34').p(1, 2, '#6f9a3c').p(8, 2, '#6f9a3c') },
    chestnut: { size: [9, 8], draw: (b) => b.ell(4.5, 4.4, 4.2, 3.4, '#8a4a2a').ell(3.4, 3.4, 1.6, 1.1, '#c07a48').r(2, 6, 5, 1, '#e0bd8a').p(4, 0, '#8a4a2a') },
    orange: { size: [10, 10], draw: (b) => fruit('#f5a02a', '#ffd070', '#d87c18')(b).r(5, 0, 1, 2, WOODD).r(6, 0, 3, 1, '#5fae4a') },
    egg: { size: [8, 9], draw: (b) => b.ell(4, 5, 3.5, 3.9, '#f6e4c8').ell(3, 3.6, 1.4, 1.6, '#fffaf0').r(2, 8, 4, 1, '#dcc09a') },
    bean: { size: [11, 7], draw: (b) => { for (const [x, y, c] of [[2, 4, '#b8403a'], [6, 5, '#d8604a'], [8, 3, '#b8403a'], [4, 2, '#d8604a'], [5, 4, '#8f2c2c']]) b.r(x, y, 2, 1, c).p(x, y - 1 < 0 ? 0 : y - 1, C.lit(c, 0.25)); return b; } },

    snow: { size: [22, 13], flat: true, draw: (b, i, f, k) => {
      const n = 1 - k * 0.62, w = 10.4 * n, h = 8.2 * n;
      b.ell(11, 12.6, w, h, '#b9d2ea').ell(10.4, 12.2, w * 0.9, h * 0.86, '#e2eefa').ell(8.6 + i % 3, 11.2, w * 0.55, h * 0.66, '#ffffff');
      return b.clear(0, 12, 22, 1).r(Math.round(11 - w), 12, Math.round(w * 2), 1, '#a3c0de');
    } },
    leaf: { size: [20, 10], flat: true, draw: (b, i, f, k) => {
      const n = 1 - k * 0.6, cols = ['#d8622e', '#e8a03a', '#b8442a', '#f0c050'];
      b.ell(10, 9.6, 9 * n, 6 * n, '#a8562c');
      for (let q = 0; q < 26; q++) { const a = G.hash2(q, i + 3) * 3.14, r = Math.sqrt(G.hash2(q, i + 9)); const x = 10 - Math.cos(a) * r * 8.6 * n, y = 9 - Math.sin(a) * r * 6.4 * n; b.r(Math.round(x), Math.round(y), 2, 1, cols[q % 4]); }
      return b;
    } },
    dust: { size: [16, 9], flat: true, soft: '#8a7a70', draw: (b, i, f, k) => { const n = 1 - k * 0.6; return b.ell(8, 8, 7 * n, 3 * n, '#c2b2a0').ell(5, 6, 3 * n, 2.4 * n, '#ddd0bf').ell(11, 6.5, 2.6 * n, 2 * n, '#ddd0bf'); } },
    weed: { size: [14, 12], soft: '#2c5a34', draw: (b, i, f, k) => { const n = 1 - k * 0.5; for (const [x, tx, h] of [[4, 1, 9], [6, 5, 11], [8, 9, 10], [9, 13, 8]]) b.line(x, 11, tx, Math.round(11 - h * n), x % 3 ? '#5fae4a' : '#3f8544'); return b.r(4, 11, 7, 1, '#9c6e3f'); } },
    lamp: { size: [11, 20], draw: (b, i, f, k) => {
      const glass = C.mix('#8a7a5c', '#ffe27a', k);
      b.r(5, 0, 1, 2, PAL.iron).r(2, 2, 7, 1, PAL.iron).r(1, 3, 9, 1, '#4a4654').r(2, 4, 7, 7, glass).r(3, 5, 2, 4, C.lit(glass, 0.4 * (0.4 + k))).r(5, 4, 1, 7, '#4a4654').r(1, 11, 9, 1, '#4a4654').r(4, 12, 3, 6, WOODD).r(4, 12, 1, 6, WOOD).r(2, 18, 7, 2, '#8a8494');
      if (k < 0.7) b.p(3, 8, '#5b5048').p(7, 5, '#5b5048').p(8, 9, '#5b5048').p(4, 4, '#5b5048');
      return b;
    } },

    cloth: { size: [18, 12], draw: (b, i, f) => {
      const c = pick(CLOTHS, i), hi = C.lit(c, 0.35), lo = C.dim(c, 0.25);
      for (let x = 0; x < 18; x++) { const y = Math.round(1.6 + Math.sin(x * 0.55 + f * 2.4) * 1.6); b.r(x, y, 1, 8, Math.sin(x * 0.55 + f * 2.4 + 1) > 0.2 ? hi : c).r(x, y + 7, 1, 2, lo); if (x % 5 === 2) b.p(x, y + 3, PAPER).p(x, y + 5, PAPER); }
      return b;
    } },
    quilt: { size: [20, 13], draw: (b, i, f) => {
      const c = pick(['#d8485a', '#4a7fb8', '#5f9a5a', '#c87a3a'], i), hi = C.lit(c, 0.3);
      b.r(1, 3, 18, 9, c).r(1, 3, 18, 1, hi).r(0, 5, 20, 5, c).r(1, 11, 18, 1, C.dim(c, 0.3)).r(1, 7, 18, 1, C.dim(c, 0.15));
      for (const [x, y] of [[4, 5], [10, 9], [15, 5]]) b.p(x, y, PAPER).p(x - 1, y, '#ffd98a').p(x + 1, y, '#ffd98a').p(x, y - 1, '#ffd98a').p(x, y + 1, '#ffd98a');
      return b.r(1, 1 + f, 18, 2, '#fff2dc').r(1, 1 + f, 18, 1, '#ffffff');
    } },
    coat: { size: [16, 14], draw: (b, i, f) => {
      const c = pick(['#4f8fc0', '#d97aa6', '#6fae5a', '#e8a23c', '#8f6ac0'], i), lo = C.dim(c, 0.25);
      b.r(4, 1, 8, 12, c).r(0, 2 + f, 5, 4, c).r(11, 3 - f, 5, 4, c).r(4, 1, 8, 1, C.lit(c, 0.3)).r(7, 1, 2, 12, lo).r(6, 0, 4, 2, PAPER).r(4, 12, 8, 1, lo).r(0, 5 + f, 4, 1, lo).r(12, 6 - f, 4, 1, lo);
      return b.r(4, 7, 8, 1, C.dim(c, 0.4));
    } },
    scarf: { size: [16, 9], draw: (b, i, f) => { const c = pick(['#e2483a', '#4f8fc0', '#6fae5a'], i); for (let x = 0; x < 16; x++) { const y = Math.round(2 + Math.sin(x * 0.6 + f * 2) * 1.6); b.r(x, y, 1, 4, x % 6 < 2 ? PAPER : c); } return b.r(0, 5, 2, 3, c).r(14, 5, 2, 3, c); } },
    kite: { size: [17, 16], draw: (b, i, f) => {
      const c = pick(['#e2483a', '#4f8fc0', '#e8a23c'], i);
      b.line(8, 0, 1, 6, WOODD);
      for (let y = 0; y < 13; y++) { const w = y < 5 ? y * 1.6 : (12 - y) * 1.15; b.r(Math.round(8 - w), y, Math.round(w), 1, c).r(8, y, Math.round(w), 1, C.lit(c, 0.35)); }
      b.r(8, 0, 1, 13, WOODD).r(1, 4, 15, 1, WOODD).p(5, 6, PAPER).p(11, 6, PAPER);
      return b.r(7 + f, 13, 2, 1, GOLD).r(6 + f * 2, 14, 2, 1, RED).r(8 - f, 15, 2, 1, GOLD);
    } },

    paper: { size: [11, 13], draw: (b, i, f) => b.r(1 + f, 0, 8, 12, RED).r(1 + f, 0, 8, 1, '#ff8a6a').r(0, 11, 10, 2, '#b8342a').r(4 + f, 2, 1, 3, GOLD).r(3 + f, 3, 3, 1, GOLD).r(4 + f, 7, 1, 3, GOLD).r(6 + f, 7, 1, 2, GOLD) },
    note: { size: [12, 10], draw: (b, i, f) => b.r(1, 1 + f, 10, 7, PAPER).r(1, 1 + f, 10, 1, '#ffffff').r(1, 7 + f, 10, 1, '#dcc9a4').r(3, 3 + f, 6, 1, '#7a5a6a').r(3, 5 + f, 4, 1, '#7a5a6a') },
    letter: { size: [13, 9], draw: (b) => b.r(0, 0, 13, 9, '#f2dcae').r(0, 0, 13, 1, PAPER).line(0, 0, 6, 5, '#b98952').line(12, 0, 6, 5, '#b98952').r(5, 4, 3, 3, RED).p(6, 5, GOLD) },
    book: { size: [13, 10], draw: (b, i) => { const c = pick(['#4f7fb0', '#a84a3a', '#4f8a5a', '#7a5a9a'], i); return b.r(0, 1, 12, 8, c).r(0, 1, 12, 1, C.lit(c, 0.35)).r(1, 8, 12, 2, PAPER).r(1, 9, 12, 1, '#cdbb98').r(0, 1, 2, 8, C.dim(c, 0.3)).r(5, 3, 4, 4, PAPER).r(6, 4, 2, 1, '#7a5a6a'); } },

    bug: { size: [13, 9], draw: (b, i, f) => {
      const c = pick(['#d8402e', '#4f9a4a', '#a8703a', '#5a5a9a'], i), y = 1;
      b.r(1 + f, 3, 1, 1, PAL.line).r(1 + f, 5, 1, 1, PAL.line).r(2 - f, 7, 1, 1, PAL.line).r(11 - f, 3, 1, 1, PAL.line).r(11 - f, 5, 1, 1, PAL.line).r(10 + f, 7, 1, 1, PAL.line);
      b.ell(6.5, 5 + y - 1, 4.4, 3.4, c).ell(5.2, 3.6 + y - 1, 1.6, 1.1, C.lit(c, 0.45)).r(6, 2, 1, 6, C.dim(c, 0.55)).p(4, 5, C.dim(c, 0.6)).p(8, 4, C.dim(c, 0.6)).p(8, 6, C.dim(c, 0.6));
      return b.r(5, 0, 3, 2, '#3a2c3c').p(4 - f, 0, '#3a2c3c').p(8 + f, 0, '#3a2c3c');
    } },
    lamb: { size: [17, 13], draw: (b, i, f) => {
      const face = pick(['#5a4450', '#e8c8a0', '#8a6a58'], i);
      b.r(5 + f, 10, 2, 3, face).r(8 - f, 10, 2, 3, face).r(12 + f, 10, 2, 3, face).r(3, 10, 2, 2, face);
      b.ell(8.4, 6.6, 6.6, 4.4, '#fffaf0').ell(5, 4.8, 3, 2.6, '#ffffff').ell(9, 3.8, 3, 2.4, '#ffffff').ell(12.4, 5.4, 2.8, 2.6, '#ffffff').r(4, 9, 9, 1, '#dcd0c4').p(7, 7, '#e8ddd0').p(11, 7, '#e8ddd0');
      return b.ell(14.6, 5.4, 2.3, 2.6, face).r(12, 3, 2, 1, face).r(16, 3, 1, 1, face).p(15, 5, '#ffffff').r(13, 2, 3, 2, '#ffffff').p(13, 8, GOLD).p(14, 8, GOLD).p(13, 9, '#d89a2a');
    } },
    chick: { size: [9, 9], draw: (b, i, f) => b.ell(4.2, 5.4, 3.8, 3, '#ffd84a').ell(5.6, 2.8, 2.4, 2.3, '#ffe680').r(8, 3, 1, 1, '#f08a2a').p(6, 2, PAL.line).r(1, 5, 3, 1, '#f0bc2a').r(3 + f, 8, 1, 1, '#f08a2a').r(5 - f, 8, 1, 1, '#f08a2a') },
    duck: { size: [14, 12], draw: (b, i, f) => b.ell(5.6, 7.6, 5.2, 3.4, '#fffaf0').ell(9.6, 3, 2.5, 2.4, '#ffffff').r(8, 4, 3, 4, '#ffffff').r(12, 3, 2, 1, '#f08a2a').p(10, 2, PAL.line).r(2, 7, 5, 1, '#dccfc0').r(0, 5, 2, 2, '#ffffff').r(4 + f, 11, 2, 1, '#f08a2a').r(7 - f, 11, 2, 1, '#f08a2a') },

    lantern: { size: [11, 15], draw: (b) => b.r(5, 0, 1, 2, WOODD).r(3, 2, 5, 1, GOLD).ell(5.5, 7, 5.2, 4.4, RED).ell(4, 5.6, 1.8, 2.2, '#ff8a5a').r(5, 3, 1, 8, '#b8342a').r(3, 11, 5, 1, GOLD).r(5, 12, 1, 3, GOLD) },
    boatlamp: { size: [15, 11], draw: (b) => b.ell(3, 7, 3, 2.6, '#ffa0c4').ell(12, 7, 3, 2.6, '#ffa0c4').ell(5.4, 6, 2.4, 3.6, '#ffc0d8').ell(9.6, 6, 2.4, 3.6, '#ffc0d8').ell(7.5, 6.4, 2.4, 3.8, '#ffe0ec').r(1, 9, 13, 2, '#5fae4a').r(7, 1, 1, 4, '#ffe27a').p(7, 0, '#ff9a3c') },
    herb: { size: [12, 12], soft: '#2c5a34', draw: (b) => b.r(5, 3, 1, 9, '#3f8544').ell(3, 5, 2.4, 1.6, '#6fbf55').ell(8.4, 4, 2.6, 1.6, '#6fbf55').ell(3.4, 8.4, 2.4, 1.5, '#5fae4a').ell(8, 8, 2.4, 1.5, '#5fae4a').r(4, 0, 3, 3, '#b08ae0').p(5, 1, '#f0dcff') },
    mushroom: { size: [12, 11], draw: (b) => b.r(4, 6, 4, 5, '#f2e4cc').r(4, 6, 1, 5, '#fffaf0').ell(6, 4.4, 5.6, 3.8, '#a8703f').ell(4.6, 3, 2.6, 1.4, '#cf9a60').r(1, 6, 10, 1, '#7a4c2c').p(8, 3, '#e8cda0').p(6, 5, '#e8cda0') },
    flower: { size: [11, 13], draw: (b, i) => { const c = pick(['#ff8ab0', '#ffd34a', '#fffaf0', '#a88af0'], i); return b.r(5, 6, 1, 7, '#4f9a44').r(6, 9, 3, 1, '#6fbf55').r(2, 10, 3, 1, '#6fbf55').ell(2.6, 4, 2.4, 2, c).ell(8.4, 4, 2.4, 2, c).ell(5.5, 1.8, 2, 1.9, c).ell(5.5, 6.2, 2, 1.8, c).ell(5.5, 4, 1.5, 1.5, '#f0a03a'); } },
    greens: { size: [14, 9], soft: '#2c5a34', draw: (b) => { for (const [x, y] of [[1, 5], [4, 1], [9, 1], [12, 5], [6, 0]]) b.line(7, 8, x, y, '#4f9a44').ell(x + 0.5, y + 1, 1.8, 1.4, '#7fcf5f'); return b.r(5, 7, 4, 2, '#f2ecd8'); } },
    wood: { size: [16, 8], draw: (b) => b.r(0, 3, 14, 4, WOOD).r(0, 3, 14, 1, WOODL).r(0, 6, 14, 1, WOODD).ell(14, 5, 1.8, 2.2, '#e8c890').p(14, 5, WOODD).line(5, 3, 8, 0, WOODD).line(6, 3, 9, 0, WOOD) },
    shell: { size: [11, 9], draw: (b, i) => { const c = pick(['#ffc9b8', '#ffe2a8', '#d8c8f0'], i); b.ell(5.5, 5, 5, 4, c); for (const x of [2, 4, 6, 8]) b.line(5, 8, x, 2, C.dim(c, 0.25)); return b.r(4, 7, 3, 2, C.lit(c, 0.4)); } },
    bowl: { size: [12, 7], draw: (b) => b.r(0, 1, 12, 2, PAPER).r(1, 3, 10, 2, '#e8dcc4').r(3, 5, 6, 1, '#d2c2a4').r(4, 6, 4, 1, '#b8a88a').r(1, 1, 10, 1, '#cfe0ea').r(2, 3, 8, 1, '#4f8fc0') },
    stool: { size: [17, 10], draw: (b) => b.r(0, 1, 17, 3, WOODL).r(0, 1, 17, 1, '#ecc48a').r(0, 3, 17, 1, WOOD).line(3, 4, 1, 9, WOODD).line(4, 4, 2, 9, WOOD).line(13, 4, 15, 9, WOODD).line(12, 4, 14, 9, WOOD) },
    firecracker: { size: [10, 11], draw: (b) => { for (const [x, y] of [[0, 3], [3, 4], [6, 3]]) b.r(x, y, 3, 7, RED).r(x, y, 1, 7, '#ff8a6a').r(x, y, 3, 1, GOLD).r(x, y + 6, 3, 1, GOLD); return b.line(4, 3, 8, 0, WOODD).p(9, 0, '#fff2a0'); } },
    ribbon: { size: [15, 9], draw: (b, i, f) => { const c = pick([RED, GOLD, '#6fae5a', '#8f6ac0'], i); for (let x = 0; x < 15; x++) { const y = Math.round(3 + Math.sin(x * 0.8 + f * 2) * 2.4); b.r(x, y, 1, 3, Math.cos(x * 0.8 + f * 2) > 0 ? c : C.lit(c, 0.35)); } return b; } },
    toy: { size: [11, 13], draw: (b) => b.r(5, 0, 1, 2, WOODD).ell(5.5, 4.6, 5, 3.4, '#e8a23c').r(1, 4, 9, 1, RED).ell(5.5, 4, 2, 1.4, '#ffd98a').r(5, 8, 1, 4, WOODL).r(4, 11, 3, 1, WOODD) },
  };
  /** 这样东西的一张图。i 决定花色，f 是第几帧，k 是清掉了几成（只有扫一扫的会变小）。 */
  A.prop = (name, i, f, k) => {
    const a = ART[name], step = Math.round((k || 0) * 4) / 4;
    if (!a) return I.get(I.has(name) ? name : 'bag');
    return memo(`${name}:${(i || 0) % 60}:${f || 0}:${step}`, () => { const b = Px.brush(a.size[0], a.size[1]); a.draw(b, i || 0, f || 0, step); return Px.outline(b.c, a.soft || (name === 'snow' ? '#7f9cc0' : PAL.line)); });
  };
  A.NAMES = Object.keys(ART);

  // ---------- 图标 ----------
  // 每样东西一个 day_ 开头的图标：横幅、动作键上用。大过 14 格的缩着画一份
  const SMALL = {
    snow: (b) => b.ell(7, 12, 6.8, 7, '#b9d2ea').ell(6.6, 11.4, 6, 6, '#e2eefa').ell(5.4, 9.6, 3.6, 3.4, '#ffffff').clear(0, 13, 14, 1),
    leaf: (b) => b.r(6, 8, 2, 6, '#8a4a2a').ell(7, 5, 5.4, 4.8, '#e07a30').ell(5, 3.6, 2.4, 2, '#ffb45a').line(7, 2, 7, 10, '#b8442a').line(7, 6, 3, 4, '#b8442a').line(7, 7, 11, 5, '#b8442a'),
    cloth: (b) => b.r(1, 3, 12, 8, CLOTHS[0]).r(1, 3, 12, 2, C.lit(CLOTHS[0], 0.35)).r(1, 9, 12, 2, C.dim(CLOTHS[0], 0.25)).p(4, 6, PAPER).p(8, 7, PAPER).p(11, 5, PAPER),
    quilt: (b) => b.r(0, 3, 14, 9, '#4a7fb8').r(0, 2, 14, 2, PAPER).r(0, 11, 14, 1, '#355d8a').p(3, 7, GOLD).p(7, 9, GOLD).p(11, 6, GOLD),
    coat: (b) => b.r(3, 1, 8, 12, '#4f8fc0').r(0, 3, 4, 4, '#4f8fc0').r(10, 3, 4, 4, '#4f8fc0').r(5, 0, 4, 2, PAPER).r(6, 2, 2, 11, '#3a6d98').r(3, 7, 8, 1, RED),
    scarf: (b) => { for (let x = 0; x < 14; x++) b.r(x, 4 + (x > 6 ? 1 : 0), 1, 4, x % 6 < 2 ? PAPER : RED); return b.r(1, 8, 3, 5, RED).r(1, 11, 3, 1, PAPER); },
    kite: (b) => { for (let y = 0; y < 11; y++) { const w = y < 4 ? y * 1.6 : (10 - y); b.r(Math.round(7 - w), y, Math.round(w), 1, RED).r(7, y, Math.round(w), 1, '#ff8a6a'); } return b.r(7, 0, 1, 11, WOODD).r(6, 11, 2, 1, GOLD).r(7, 12, 2, 1, RED).r(5, 13, 2, 1, GOLD); },
    dust: (b) => b.ell(7, 9, 6, 3.4, '#c2b2a0').ell(5, 7, 3, 2.6, '#ddd0bf').ell(10, 7.4, 2.8, 2.4, '#ddd0bf').line(2, 2, 6, 5, WOODL).r(0, 0, 3, 3, GOLD),
    lamp: (b) => b.r(6, 0, 2, 2, PAL.iron).r(3, 2, 8, 1, PAL.iron).r(3, 3, 8, 8, '#ffe27a').r(4, 4, 3, 5, PAPER).r(3, 3, 1, 8, '#4a4654').r(10, 3, 1, 8, '#4a4654').r(2, 11, 10, 2, '#4a4654'),
    lamb: (b) => b.ell(6, 6.6, 5.6, 4.8, '#fffaf0').ell(10.4, 6.6, 3, 3.4, '#5a4450').ell(9.8, 3.4, 2.8, 1.8, '#ffffff').p(11, 6, '#ffffff').r(3, 11, 2, 3, '#5a4450').r(7, 11, 2, 3, '#5a4450').r(10, 10, 2, 2, GOLD),
    kid: (b) => b.ell(7, 6.6, 5.6, 5.4, PAL.skin[0]).ell(7, 3, 6, 3.4, PAL.hair[1]).r(1, 3, 2, 5, PAL.hair[1]).r(11, 3, 2, 5, PAL.hair[1]).r(0, 1, 3, 2, RED).r(11, 1, 3, 2, RED).p(5, 7, PAL.line).p(9, 7, PAL.line).p(3, 9, '#f09a8a').p(10, 9, '#f09a8a').r(6, 9, 3, 1, '#c0503a').r(4, 12, 6, 2, RED),
    firefly: (b) => b.ell(7, 8, 5.4, 5, '#6a7a30').ell(7, 8, 3.8, 3.4, '#c8e85a').ell(7, 8, 2, 1.8, '#ffffc8').r(6, 1, 3, 3, '#3a2c3c').p(5, 0, '#3a2c3c').p(9, 0, '#3a2c3c'),
    lantern: (b) => b.r(6, 0, 2, 1, WOODD).r(4, 1, 6, 1, GOLD).ell(7, 6.4, 6, 4.8, RED).ell(5, 5, 2, 2.4, '#ff8a5a').r(7, 2, 1, 9, '#b8342a').r(4, 11, 6, 1, GOLD).r(6, 12, 2, 2, GOLD),
    boatlamp: (b) => b.ell(3, 9, 2.8, 2.4, '#ffa0c4').ell(11, 9, 2.8, 2.4, '#ffa0c4').ell(5, 8, 2.2, 3.4, '#ffc0d8').ell(9, 8, 2.2, 3.4, '#ffc0d8').ell(7, 8.4, 2, 3.4, '#ffe0ec').r(1, 11, 12, 2, '#5fae4a').r(6, 2, 2, 4, '#ffe27a').p(6, 1, '#ff9a3c'),
    wood: (b) => b.r(0, 5, 12, 5, WOOD).r(0, 5, 12, 1, WOODL).r(0, 9, 12, 1, WOODD).ell(12, 7.5, 1.9, 2.6, '#e8c890').line(4, 5, 7, 1, WOODD),
    stool: (b) => b.r(0, 3, 14, 3, WOODL).r(0, 3, 14, 1, '#ecc48a').line(3, 6, 1, 12, WOODD).line(4, 6, 2, 12, WOOD).line(10, 6, 12, 12, WOODD).line(9, 6, 11, 12, WOOD),
    ribbon: (b) => { for (let x = 0; x < 14; x++) b.r(x, Math.round(6 + Math.sin(x * 0.8) * 3), 1, 3, Math.cos(x * 0.8) > 0 ? RED : '#ff8a6a'); return b; },
  };
  for (const name of Object.keys(ART).concat('kid', 'firefly')) {
    I.define('day_' + name, SMALL[name] || ((b) => { const a = ART[name], q = Px.brush(a.size[0], a.size[1]); a.draw(q, 0, 0, 0); return b.put(q.c, Math.floor((14 - a.size[0]) / 2), Math.floor((14 - a.size[1]) / 2)); }));
  }
  /** 食盒：两层漆盒，提梁上系着红绳。 */
  I.define('day_box', (b) => b.line(2, 4, 4, 1, WOODD).line(11, 4, 9, 1, WOODD).r(4, 0, 6, 1, WOODD).r(1, 4, 12, 9, '#a8322a').r(1, 4, 12, 1, '#e2604a').r(1, 8, 12, 1, '#7a2020').r(5, 5, 4, 2, GOLD).r(5, 10, 4, 2, GOLD).r(0, 13, 14, 1, WOODD));
  I.define('day_talk', (b) => b.r(6, 1, 3, 8, RED).r(6, 1, 1, 8, '#ff8a6a').r(6, 11, 3, 3, RED).r(6, 11, 1, 1, '#ff8a6a'));

  // ---------- 人 ----------
  const OLD = { 老周: 131, 老何: 903, 小满: 524, 云姐: 879, 阿岭: 904 };      // 剧本里没另写长相的老面孔
  const hash = (name) => [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100000, 7);
  /** 长相：衣着的写法（S.char 认的那种），或者一个种子。c 是 G.DayLore.CAST 里的一条，也可以只有名字。 */
  function plain(c) {
    if (c.name === G.Story.HER) return S.her(G.state);
    const reg = G.REGULARS.find((g) => g.name === c.name);
    const look = c.look != null ? c.look : c.name === G.Story.HIM ? S.ZHOU : OLD[c.name] || (reg && reg.seed) || hash(c.name);
    return typeof look === 'number' ? S.look(look) : look;
  }
  /** 这个人的样子：{ sprite 四个方向的小人, bust 半身像用的, small 是不是孩子 }。 */
  A.look = (c) => { const bust = S.char(plain(c)); return { sprite: c.small ? kid(bust) : bust, bust, small: !!c.small }; };
  const busts = {};
  /** 半身像的图片地址，界面里用。who 是人物表里的键。 */
  A.bust = (who) => busts[who] || (busts[who] = (() => { const c = Px.make(16, 18); c.getContext('2d').drawImage(A.look(G.DayLore.CAST[who] || { name: who }).bust.down[0], 0, 1, 16, 18, 0, 0, 16, 18); return c.toDataURL(); })());
  const kids = new Map();
  /** 孩子：头还是那么大，身子抽掉三行。脚底下的影子画在一起。 */
  function kid(sprite) {
    if (kids.has(sprite)) return kids.get(sprite);
    const cut = (img) => {
      const c = Px.make(16, 25), g = c.getContext('2d');
      g.fillStyle = PAL.shadow; g.fillRect(4, 22, 8, 1); g.fillRect(3, 23, 10, 1); g.fillRect(4, 24, 8, 1);
      g.drawImage(img, 0, 0, 16, 17, 0, 3, 16, 17);
      g.drawImage(img, 0, 20, 16, 4, 0, 20, 16, 4);
      return c;
    };
    const o = {};
    for (const dir of ['down', 'up', 'left', 'right']) o[dir] = sprite[dir].map(cut);
    kids.set(sprite, o);
    return o;
  }
  /** 没名字的孩子们：穿得鲜亮，两个小揪。 */
  const TOTS = [['twin', 0, '#e2483a', '#f2c84a'], ['short', 1, '#4f8fc0', '#5b6b8a'], ['bun', 5, '#e8a23c', '#a8562c'], ['twin', 1, '#6fae5a', '#4f6b3a'], ['short', 3, '#d97aa6', '#7a4a6a'], ['fringe', 2, '#8f6ac0', '#4a3a6a']];
  const tot = (i) => { const [style, hair, shirtColor, pantsColor] = pick(TOTS, i); return memo('tot' + (i % TOTS.length), () => kid(S.char({ skin: i % 2, hair, style, shirtColor, pantsColor }))); };

  const WALK = [1, 0, 2, 0];
  const frame = (moving, t) => (moving ? WALK[Math.floor(t * 10) % 4] : 0);
  /** 站在地上的人。大人走角色那一套（影子、走路、前后遮挡都现成），孩子当成一样东西摆进去。 */
  const folks = () => { const f = G.Days.folk; return f && !G.Town.at ? [f].concat(f.mates || []) : []; };
  const actors = (queue) => { const f = G.Days.folk; for (const q of folks()) if (!q.small) queue(q.a, plain(q), f.fade < 1 ? { alpha: f.fade } : null); };

  // ---------- 摆进画面 ----------

  const gone = (p) => (p.st === 'got' || p.st === 'out' ? Math.max(0, 1 - p.t * 2.2) : 1);
  const shadow = (w) => memo('sh' + w, () => { const b = Px.brush(w, 3); return b.r(1, 0, w - 2, 1, PAL.shadow).r(0, 1, w, 1, PAL.shadow).r(1, 2, w - 2, 1, PAL.shadow).c; });
  /** 落点：地上一团影子，外头一圈亮边往里收，收拢了就是要落下来了。 */
  const mark = (n) => memo('mark' + n, () => {
    const b = Px.brush(26, 13), r = 12 - n * 2;
    for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20; if (i % 5 < 3) b.p(Math.round(13 + Math.cos(a) * r - 0.5), Math.round(6.5 + Math.sin(a) * r * 0.48 - 0.5), '#fff2b0'); }
    return b.ell(13, 6.5, 3 + n * 0.8, 1.6 + n * 0.4, 'rgba(40, 24, 50, 0.55)').c;
  });
  const GUEST = {};
  function things(add, env) {
    if (G.Town.at) return;
    const T = env.time, D = G.Days, now = D.now();
    for (const q of folks()) {
      if (!q.small) continue;
      const a = q.a, step = frame(a.moving, a.anim), hop = !a.moving && Math.sin(T * 2.3 + q.name.length * 2) > 0.93 ? 2 : 0;
      add(a.y, A.look(q).sprite[a.dir][step], Math.round(a.x) - 8, Math.round(a.y) - 22 - (step ? 1 : 0) - hop, D.folk.fade);
    }
    const tree = now && now.tree;
    if (tree) hang(add, tree, now.t.prop, T);
    for (const p of D.props) {
      if (p.st === 'hid') continue;
      const al = gone(p), up = p.st === 'got' ? p.t * 34 : 0;
      if (p.art === 'firefly') continue;                       // 发光的画在夜色上头
      if (p.art === 'guest') { guest(add, p, T, al); continue; }
      if (p.art === 'kid') { child(add, p, T, al); continue; }
      if (p.st === 'air') { const c = mark(Math.floor(p.u * 4)); add(-1, c, Math.round(p.x - c.width / 2), Math.round(p.y - c.height / 2 + 1), 0.7 + p.u * 0.3); }
      const a = ART[p.art], f = p.go || (p.art === 'bug' && T % 0.4 > 0.2) ? Math.floor((T + p.i * 0.13) * 9) % 2 : a && a.size[0] > 14 && (p.art === 'cloth' || p.art === 'coat' || p.art === 'scarf' || p.art === 'kite' || p.art === 'ribbon') ? Math.floor(T * 1.4 + p.i) % 2 : 0;
      let c = A.prop(p.art, p.i, f, p.k);
      if (p.left) { const key = `flip:${p.art}:${p.i % 60}:${f}`, src = c; c = memo(key, () => Px.flipX(src)); }
      const x = p.st === 'air' ? G.lerp(p.sx, p.x, p.u) : p.x, y = p.st === 'air' ? G.lerp(p.sy, p.y, p.u) : p.y;
      let dy = 0, h = c.height;
      if (p.art === 'bug') { const s = p.st === 'got' ? 1 : G.clamp(Math.min(p.t * 5, (4.4 - p.t) * 5), 0, 1); add(p.y - 0.5, hole(), Math.round(p.x - 8), Math.round(p.y - 3), al); h = Math.max(1, Math.round(c.height * s)); if (h < c.height) { const src = c, hh = h; c = memo(`bug:${p.i % 4}:${f}:${hh}`, () => { const q = Px.make(src.width, hh); q.getContext('2d').drawImage(src, 0, 0); return q; }); } }
      if (p.st === 'lie' && p.t >= 0 && p.t < 0.3 && p.sx != null) dy = Math.sin(p.t / 0.3 * Math.PI) * 4;      // 落地弹一下
      if (p.tired > 0) dy = Math.abs(Math.sin(T * 9)) * 1;                                                          // 喘气
      if (p.st === 'tail' && p.go) dy = Math.abs(Math.sin(T * 10 + p.x)) * 2;
      if (!(a && a.flat) && p.st !== 'air' && al === 1) add(-1, shadow(Math.min(14, c.width - 2)), Math.round(x - Math.min(14, c.width - 2) / 2), Math.round(y - 1), Math.max(0.35, 1 - (p.z || 0) / 20));
      add(p.st === 'got' ? p.y + 30 : p.y, c, Math.round(x - c.width / 2), Math.round(y + 1 - h - (p.z || 0) - dy - up), al);
    }
  }
  const hole = () => memo('hole', () => Px.brush(16, 5).ell(8, 2.5, 7.6, 2.4, '#8a5c38').ell(8, 2.6, 5.6, 1.5, '#4a2e2a').c);
  /** 树上还挂着的果子。 */
  function hang(add, o, prop, T) {
    if (!ART[prop]) return;
    const c = memo('hang:' + prop, () => { const q = A.prop(prop, 0, 0, 0), s = Px.make(6, 6), g = s.getContext('2d'); g.drawImage(q, 0, 0, q.width, q.height, 0, 0, 6, 6); return s; });
    const sway = o.shake > 0 ? Math.round(Math.sin(T * 50)) : 0;
    for (const [x, y] of [[-9, -20], [-3, -26], [4, -23], [8, -17], [-5, -15], [2, -14]]) add((o.y + 1) * TILE + 0.5, c, (o.x + 0.5) * TILE + x - 3 + sway, (o.y + 1) * TILE + y - 4 + (Math.sin(T * 1.6 + x) > 0.6 ? 1 : 0));
  }
  function child(add, p, T, al) {
    const set = tot(p.i), dir = p.left ? 'left' : p.go ? 'right' : 'down', step = frame(p.go, T + p.i), hop = p.st === 'tail' && !p.go ? (Math.sin(T * 5 + p.i * 2) > 0.7 ? 3 : 0) : p.tired > 0 ? Math.abs(Math.sin(T * 9)) : 0;
    add(p.y, set[dir][step], Math.round(p.x) - 8, Math.round(p.y - 22 - hop) - (step ? 1 : 0), p.st === 'got' ? al : al);
  }
  /** 端着碗等的街坊：等的时候往这边看，递到了就高兴得跳一下。 */
  function guest(add, p, T, al) {
    const set = GUEST[p.seed] && !p.who ? GUEST[p.seed] : p.who ? A.look(p.who).sprite : (GUEST[p.seed] = S.char(S.plain(p.seed))), hop = p.st === 'got' ? Math.abs(Math.sin(p.t * 16)) * 5 : 0;
    if (!(p.who && p.who.small)) add(-1, shadow(11), Math.round(p.x) - 5, Math.round(p.y) - 1, al);
    const dx = G.player.x - p.x, dir = Math.abs(dx) > 26 && p.st === 'wait' ? (dx < 0 ? 'left' : 'right') : 'down';
    add(p.y, set[dir][0], Math.round(p.x) - 8, Math.round(p.y - 22 - hop), al);
    if (p.st === 'wait' && dir === 'down') add(p.y + 0.1, A.prop('bowl', 0, 0, 0), Math.round(p.x) - 7, Math.round(p.y) - 11 + (Math.sin(T * 3 + p.i) > 0 ? 0 : 1), al);
  }

  // ---------- 夜色上头：萤火虫、气泡、进度条、风 ----------

  const glow = (r) => memo('glow' + r, () => { const c = Px.make(r * 2, r * 2), g = c.getContext('2d'), k = g.createRadialGradient(r, r, 0, r, r, r); k.addColorStop(0, 'rgba(232,255,140,0.85)'); k.addColorStop(0.3, 'rgba(190,240,90,0.4)'); k.addColorStop(1, 'rgba(150,220,70,0)'); g.fillStyle = k; g.fillRect(0, 0, r * 2, r * 2); return c; });
  function signs(wg, cam, time) {
    const D = G.Days, R = G.Render, f = D.folk, now = D.now();
    if (G.Town.at) return;
    for (const p of D.props) {
      if (p.art !== 'firefly') continue;
      const blink = 0.55 + 0.45 * Math.sin(time * 3 + p.i * 1.9), al = gone(p) * (p.st === 'got' ? 1 : blink), r = p.st === 'got' ? 13 : 9, x = Math.round(p.x - cam.x), y = Math.round(p.y - p.z - (p.st === 'got' ? p.t * 30 : 0) - cam.y);
      if (al <= 0) continue;
      wg.globalAlpha = al;
      wg.drawImage(glow(r), x - r, y - r);
      wg.fillStyle = '#ffffd8'; wg.fillRect(x - 1, y - 1, 2, 2);
      wg.globalAlpha = 1;
    }
    if (G.Talk.on()) return;
    if (f && f.bang) R.remind(f.a.x, f.a.y - (f.small ? 40 : 43), 'day_talk', true);
    if (!now || now.rest) return;
    if (now.kind === 'carry') for (const p of D.props) if (p.art === 'guest' && p.st === 'wait') R.remind(p.x, p.y - 42, now.dish || 'day_box', now.hold > 0);
    if (now.mode === 'sweep') for (const p of D.props) if (p.k > 0 && p.st === 'lie') R.bar(Math.round(p.x - cam.x) - 8, Math.round(p.y - 22 - cam.y), 16, 1 - p.k);
    if (now.kind === 'carry' && now.hold) R.bar(Math.round(G.player.x - cam.x) - 9, Math.round(G.player.y - 34 - cam.y), 18, now.hot / now.full);
  }
  /** 起风的时候，画面上一道道白线顺着风跑。 */
  function overlay(wg, cam, time, dt) {
    const now = G.Days.now(), W = G.Days.wind;
    if (G.Town.at || !now || now.mode !== 'wind' || !W.on || now.rest) return;
    const w = wg.canvas.width, h = wg.canvas.height, dx = Math.cos(W.a), dy = Math.sin(W.a);
    wg.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 16; i++) {
      const u = (time * (0.9 + G.hash2(i, 5) * 0.6) + G.hash2(i, 7)) % 1, n = 10 + G.hash2(i, 9) * 16, x0 = G.hash2(i, 11) * w + dx * (u - 0.5) * 220, y0 = G.hash2(i, 13) * h + dy * (u - 0.5) * 220;
      for (let k = 0; k < n; k++) wg.fillRect(Math.round(x0 - dx * k), Math.round(y0 - dy * k + Math.sin(k * 0.3 + i) * 1.5), 1, 1);
    }
  }

  A.init = () => {
    const R = G.Render;
    R.actors.push(actors);
    R.things.push(things);
    R.overlays.push(overlay);
    R.signs.push(signs);
  };
})(globalThis.G = globalThis.G || {});
