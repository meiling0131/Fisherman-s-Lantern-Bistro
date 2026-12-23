// 新鲜事里的人和摆在地上的东西：柿子、雪堆、布匹、羊、孩子、虫子、灯笼、萤火虫、端着碗等的街坊，对门的面摊，第 30 天的长桌。
// 只管画：东西在 G.Days.props、G.Days.folk、G.Days.feast 里，怎么动在 days.js。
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
  /** 一张矮桌子（板面、横档、两条腿）。 */
  const bench = (b, x, y, w) => b.r(x, y, w, 4, WOODL).r(x, y, w, 1, '#ecc48a').r(x, y + 3, w, 1, WOOD).r(x + 1, y + 4, w - 2, 2, WOODD).r(x + 1, y + 6, 2, 4, WOOD).r(x + w - 3, y + 6, 2, 4, WOOD);
  const robe = (i, f) => memo(`robe${i % 5}:${f}`, () => {
    const b = Px.brush(16, 16), c = C.lit(pick(['#4f8fc0', '#d97aa6', '#6fae5a', '#e8a23c', '#8f6ac0'], i), 0.18), lo = C.dim(c, 0.2), hi = C.lit(c, 0.35);
    b.r(0, 1, 16, 4, c).r(0, 1, 16, 1, hi).r(0, 5, 3, 1, lo).r(13, 5, 3, 1, lo).r(4, 3, 8, 11, c).r(4 + f, 14, 8, 1, lo).r(4, 5, 1, 9, lo).r(11, 5, 1, 9, lo).r(6, 1, 4, 2, PAPER);
    return b.p(6, 8, PAPER).p(8, 8, PAPER).p(9, 8, PAPER).p(6, 10, PAPER).p(7, 10, PAPER).p(9, 10, PAPER).c;
  });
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
    // 拆开摆在小桌上的灯：第几样是灯芯、竹骨子、罩子；越擦越亮
    lamp: { size: [22, 25], many: 3, draw: (b, i, f, k) => {
      bench(b, 1, 15, 20);
      if (i % 3 === 0) {                                     // 油盏里一根灯芯，边上搁着剪子
        const fire = C.mix('#6a5a4a', '#ffd04a', k);
        b.ell(9, 13, 6, 2.6, '#c08a4a').ell(9, 12, 5, 1.6, '#5a3a20').r(4, 15, 10, 1, '#8a5a30').r(8, 8, 2, 5, PAPER);
        b.ell(9, 6.4, 1.6 + k, 2.4 + k * 1.4, fire).p(9, 6, C.lit(fire, 0.6));
        return b.line(15, 8, 19, 14, '#8a8494').line(19, 8, 15, 14, '#b8b2c0').r(14, 13, 2, 2, '#4a4654').r(19, 13, 2, 2, '#4a4654');
      }
      if (i % 3 === 1) {                                     // 光剩竹骨子，有一根是新的
        const old = C.mix('#8a7a58', '#c8a860', k);
        b.r(8, 0, 6, 2, WOODD).r(8, 14, 6, 2, WOODD);
        for (const x of [2, 5, 11, 17, 20]) b.line(9 + (x > 11 ? 3 : x === 11 ? 1 : 0), 2, x, 8, old).line(x, 8, 9 + (x > 11 ? 3 : x === 11 ? 1 : 0), 14, old);
        return b.line(12, 2, 14, 8, '#a8d070').line(14, 8, 12, 14, '#a8d070').r(2, 8, 18, 1, old);
      }
      const paper = C.mix('#b0a080', '#fff2cc', k);          // 罩子，里头画着一条鱼
      b.r(8, 0, 6, 2, WOODD).ell(11, 8, 9.4, 6.6, paper).ell(8.6, 6, 3.6, 3, C.lit(paper, 0.45)).r(8, 14, 6, 2, WOODD);
      for (const x of [5, 11, 17]) b.line(x, 3, x, 13, C.dim(paper, 0.16));
      return b.ell(11, 8.4, 4, 2, '#d8604a').line(15, 8, 17, 6, '#d8604a').line(15, 8, 17, 10, '#d8604a').p(8, 8, PAL.line);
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
    // 晾在竹竿上，里子朝外：领口底下绣着一行小字。收走的只有衣裳，见 BARE
    coat: { size: [22, 24], draw: (b, i, f) => { b.r(1, 2, 1, 22, WOODD).r(2, 2, 1, 22, WOOD).r(19, 2, 1, 22, WOODD).r(20, 2, 1, 22, WOOD).r(0, 4, 22, 1, '#a8bf6a').r(0, 5, 22, 1, '#7f9a48'); return b.put(robe(i, f), 3, 4); } },
    robe: { size: [16, 16], draw: (b, i, f) => b.put(robe(i, f), 0, 0) },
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
    // 一截断线，越收越短
    string: { size: [28, 9], soft: '#8a7a68', draw: (b, i, f, k) => { const n = Math.round(28 - k * 20); for (let x = 0; x < n; x++) b.r(x, Math.round(4 + Math.sin(x * 0.42 + i * 1.7) * 3), 1, 1, x % 7 < 5 ? '#fffaf0' : '#e8dcc4'); return b.r(0, 3, 3, 3, RED).p(1, 4, '#ff9a7a'); } },
    table: { size: [28, 19], many: 4, draw: (b, i) => { bench(b, 0, 7, 28); return i % 2 ? b.ell(8, 6, 3.4, 1.8, PAPER).r(5, 6, 7, 1, '#cfe0ea').ell(20, 5.6, 2, 2.4, '#8a4a2a').r(19, 2, 2, 2, '#8a4a2a') : b.r(4, 5, 8, 2, PAPER).r(17, 2, 5, 5, '#c08a4a').r(17, 2, 5, 1, '#e8c07a'); } },
    // 埋在土里的酒坛：越挖露得越多
    winejar: { size: [20, 19], flat: true, draw: (b, i, f, k) => {
      const up = Math.round(5 + k * 9), y = 19 - up;
      b.ell(10, y + 9, 7, 8, '#8a5034').ell(7.6, y + 7, 2.6, 4, '#b87850').r(6, y + 1, 8, 2, '#6a3a26').r(5, y - 1, 10, 3, RED).r(5, y - 1, 10, 1, '#ff8a6a').r(8, y - 3, 4, 2, RED).r(8, y + 6, 4, 4, GOLD).r(9, y + 7, 2, 2, '#b8342a');
      return b.ell(10, 18.6, 9.6, 4.6 - k * 1.6, '#8a5c38').ell(7, 17.6, 5, 2.6 - k, '#a8764a').clear(0, 19, 20, 2);
    } },
    shaving: { size: [13, 10], draw: (b, i, f) => { const c = pick(['#f2d49c', '#e8bf80', '#f6e0b4'], i); return b.ell(6, 5, 5.4, 4.2, c).ell(6 + f, 5, 3.4, 2.6, '#a8703f').ell(6 + f, 5, 2.4, 1.7, C.lit(c, 0.4)).r(9, 1 + f, 4, 2, c).r(9, 1 + f, 4, 1, C.lit(c, 0.4)); } },
    splint: { size: [19, 9], draw: (b, i) => { const c = pick(['#b8cf74', '#d8d08a', '#9fbf5f'], i); return b.line(0, 7, 17, 2, c).line(0, 8, 17, 3, C.dim(c, 0.25)).line(3, 1, 18, 7, C.lit(c, 0.2)).line(3, 2, 18, 8, C.dim(c, 0.2)); } },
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
    robe: (b) => b.put(robe(0, 0), -1, -1),
    string: (b) => { for (let x = 0; x < 14; x++) b.r(x, Math.round(7 + Math.sin(x * 0.7) * 3), 1, 2, '#fffaf0'); return b.r(0, 5, 4, 5, RED).r(0, 5, 4, 1, '#ff8a6a').r(0, 9, 4, 1, WOODD); },
    table: (b) => b.r(0, 4, 14, 4, WOODL).r(0, 4, 14, 1, '#ecc48a').r(0, 7, 14, 1, WOOD).r(1, 8, 2, 5, WOODD).r(11, 8, 2, 5, WOODD).ell(7, 3, 3, 1.6, PAPER),
    winejar: (b) => b.ell(7, 8.4, 5.4, 5.4, '#8a5034').ell(5, 7, 1.8, 2.8, '#b87850').r(3, 2, 8, 3, RED).r(3, 2, 8, 1, '#ff8a6a').r(5, 0, 4, 2, RED).r(5, 7, 4, 4, GOLD).r(6, 8, 2, 2, '#b8342a'),
    splint: (b) => b.line(0, 11, 13, 3, '#b8cf74').line(0, 12, 13, 4, '#8fa850').line(1, 4, 13, 10, '#d8d08a').line(1, 5, 13, 11, '#a8a060').line(4, 0, 8, 13, '#9fbf5f'),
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
  // 剧本里写的、别处还没有的图标。别的包也画了同名的，就用人家的，见 days.js 的 D.icon
  const MORE = {
    noodle: (b) => b.line(3, 0, 6, 6, WOODD).line(6, 0, 8, 6, WOODD).r(2, 5, 10, 2, '#ffe6a8').r(3, 4, 7, 1, '#fff4d0').ell(9, 5, 1.8, 1.4, '#ffffff').p(9, 5, '#f5a02a').r(0, 7, 14, 2, RED).r(1, 9, 12, 2, '#c03028').r(3, 11, 8, 1, '#c03028').r(4, 12, 6, 1, '#8a2020').r(1, 7, 12, 1, '#ff8a6a'),
    shovel: (b) => b.r(6, 0, 2, 8, WOOD).r(6, 0, 1, 8, WOODL).r(4, 0, 6, 1, WOODD).r(3, 7, 8, 5, '#b8c4d0').r(3, 7, 8, 1, '#e4ecf4').r(4, 12, 6, 1, '#8a98a8').r(5, 13, 4, 1, '#8a98a8').r(3, 7, 1, 5, '#e4ecf4'),
    bell: (b) => b.r(6, 0, 2, 2, RED).ell(7, 6, 4.6, 5, GOLD).r(2, 8, 10, 3, GOLD).ell(5.4, 5, 1.4, 2.8, '#fff0a8').r(1, 10, 12, 1, '#c8932a').ell(7, 12.2, 1.8, 1.4, '#8a5a1a'),
    scale: (b) => b.r(0, 3, 14, 1, WOODL).r(0, 4, 14, 1, WOODD).p(4, 3, GOLD).p(7, 3, GOLD).p(10, 3, GOLD).r(4, 0, 1, 3, RED).line(2, 5, 0, 9, '#8a7a68').line(2, 5, 5, 9, '#8a7a68').ell(2.6, 10, 3, 1.8, GOLD).r(10, 5, 1, 3, '#8a7a68').r(9, 8, 3, 4, '#6d6a7c').r(9, 8, 1, 4, '#a8a4b8'),
    ladle: (b) => b.line(11, 0, 6, 8, WOODD).line(12, 0, 7, 8, WOOD).line(13, 0, 8, 8, WOODL).ell(5, 9.6, 4.8, 3.6, '#a8a4b8').ell(5, 8.6, 3.8, 1.8, '#f0c070').ell(4, 8.4, 1.4, 0.8, '#ffe2a8'),
    laba_congee: (b) => { b.r(1, 4, 12, 3, '#b86a4a').r(2, 3, 10, 1, '#b86a4a'); for (const [x, y, c] of [[3, 4, '#f6e4c8'], [5, 3, RED], [8, 4, '#f6e4c8'], [10, 5, '#7a2c2c'], [6, 5, '#e8c070'], [11, 4, RED]]) b.r(x, y, 1, 1, c); return b.r(0, 6, 14, 2, '#4f8fc0').r(1, 8, 12, 2, '#3a6d98').r(3, 10, 8, 1, '#3a6d98').r(4, 11, 6, 1, '#2f4f78').r(1, 6, 12, 1, '#8fc4e8'); },
    couplet: (b) => b.r(1, 0, 4, 14, RED).r(1, 0, 4, 1, '#ff8a6a').r(9, 0, 4, 14, RED).r(9, 0, 4, 1, '#ff8a6a').r(2, 2, 2, 2, GOLD).r(2, 6, 2, 1, GOLD).r(2, 8, 2, 2, GOLD).r(10, 2, 2, 1, GOLD).r(10, 5, 2, 2, GOLD).r(10, 9, 2, 2, GOLD),
    starOn: (b) => b.r(6, 0, 2, 3, GOLD).r(5, 3, 4, 2, GOLD).r(0, 5, 14, 2, GOLD).r(2, 7, 10, 2, GOLD).r(3, 9, 8, 2, GOLD).r(2, 11, 4, 2, GOLD).r(8, 11, 4, 2, GOLD).r(6, 1, 1, 6, '#fff0a8').r(3, 5, 4, 1, '#fff0a8'),
  };
  for (const name of Object.keys(MORE)) I.define('day_' + name, MORE[name]);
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
  A.look = (c) => { const make = () => { const bust = S.char(plain(c)); return { sprite: c.small ? kid(bust) : bust, bust, small: !!c.small }; }; return c.name === G.Story.HER ? make() : memo('look:' + c.name, make); };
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
  const actors = (queue) => {
    const f = G.Days.folk;
    for (const q of folks()) if (!q.small) queue(q.a, plain(q), f.fade < 1 ? { alpha: f.fade } : null);
    const at = keeper(G.state) && G.Days.stall(G.state);
    if (at) queue(cook || (cook = G.Actor.create('day', at.x * TILE + 8, at.y * TILE + 8)), plain(G.DayLore.CAST.sanniang));
  };

  // ---------- 对门的面摊 ----------
  // 第 3 天起一直支在那儿：一口大锅冒着白汽，挑着「面」字幌子。三娘不在别处的时候就站在锅后头；病倒那天没开张
  const HOURS = [7, 22.5];
  let cook = null;
  const busy = (s) => s.clock >= HOURS[0] && s.clock < HOURS[1] && s.daily.event.id !== 'sick';
  const keeper = (s) => busy(s) && !folks().some((q) => q.key === 'sanniang') && !G.Days.props.some((p) => p.who && p.who.key === 'sanniang');
  const MIAN = ['1111111', '...1...', '1111111', '1.1.1.1', '1.111.1', '1.1.1.1', '1.111.1', '1111111'];
  const stand = () => memo('stall', () => {
    const b = Px.brush(48, 34);
    b.r(44, 0, 2, 33, WOODD).r(44, 0, 1, 33, WOOD).r(33, 1, 13, 1, WOODD).r(33, 2, 10, 13, PAPER).r(33, 2, 1, 13, RED).r(42, 2, 1, 13, RED).r(33, 15, 10, 1, RED).r(35, 16, 2, 1, RED).r(39, 16, 2, 1, RED);
    MIAN.forEach((row, y) => [...row].forEach((c, x) => { if (c === '1') b.p(35 + x, 4 + y, '#a82a22'); }));
    b.r(3, 14, 16, 7, '#3a3644').ell(11, 14, 9, 3, '#6d6a7c').ell(11, 14, 7, 2, '#f2dca4').r(8, 13, 5, 1, '#fff4d0').r(4, 17, 2, 3, '#5b5668');      // 锅
    b.r(0, 20, 43, 4, WOODL).r(0, 20, 43, 1, '#ecc48a').r(0, 23, 43, 1, WOOD);                                                                         // 台面
    for (const y of [17, 14, 11]) b.r(33, y + 1, 8, 2, PAPER).r(34, y + 3, 6, 1, '#d2c2a4').r(33, y + 1, 8, 1, '#4f8fc0');                              // 一摞碗
    b.r(0, 24, 43, 9, '#b83a30').r(0, 24, 43, 1, '#e2604a');
    for (let x = 0; x < 43; x += 6) b.r(x, 31, 3, 2, '#e8c27a').r(x + 2, 25, 1, 6, '#9a2c26');
    return out(b);
  });
  const puff = () => memo('puff', () => Px.brush(9, 8).ell(4.5, 4, 4.4, 3.6, 'rgba(255,255,255,0.85)').c);
  /** 热汽：一团团往上冒，越高越淡。 */
  function steam(add, sort, x, y, T, n) { for (let i = 0; i < n; i++) { const u = (T * 0.38 + i / n) % 1; add(sort, puff(), Math.round(x - 4 + Math.sin((u + i) * 5) * 3), Math.round(y - 6 - u * 20), (1 - u) * 0.6); } }
  function shop(add, s, T) {
    const at = G.Days.stall(s);
    if (!at) return;
    const x = at.x * TILE + 8, y = (at.y + 1) * TILE + 9;
    add(y, stand(), x - 24, y - 34);
    if (busy(s)) steam(add, y + 0.1, x - 12, y - 20, T, 4);
  }

  // ---------- 桌边 ----------

  const tea = (cup) => memo('tea' + cup, () => { const b = bench(Px.brush(24, 15), 0, 5, 24); if (cup) b.r(4, 2, 5, 4, PAPER).r(4, 2, 5, 1, '#8fbf6a').r(15, 3, 6, 3, '#d8a868').r(15, 3, 6, 1, '#f0c890'); return out(b); });
  const desk = (add, x, y, cup) => { const c = tea(cup); add(y + 10, c, Math.round(x - c.width / 2), Math.round(y + 11 - c.height)); };
  /** 坐着等话的人，跟前一张矮桌。坐了两头的，中间再空一张，往外摆一点，不堵着门。 */
  function tables(add) {
    const at = folks().filter((q) => q.seat).map((q) => ({ x: q.seat.x * TILE + 8, y: q.seat.y * TILE + 8 }));
    for (const q of at) desk(add, q.x, q.y, true);
    if (at.length === 2) desk(add, (at[0].x + at[1].x) / 2, (at[0].y + at[1].y) / 2 + 30, false);
  }

  // ---------- 第 30 天的长桌 ----------

  // 谁挨着谁，从西头数起。靠里一排脸朝外，靠外一排背朝外；空着的是留给阿渔的。画像先生不坐，在一边画
  const INNER = ['xiaoman', 'yunjie', 'tao', 'lu', 'ajin', 'qin', 'sanniang'], OUTER = ['laohe', 'laozhou', 'azhou', '', 'doubao', 'erniu', 'tiedan'], PAINTER = 'painter';
  const board = (w, patch) => memo(`board${w}:${patch}`, () => {
    const b = Px.brush(w, 30), n = w / 4;
    for (let i = 0; i < 4; i++) {
      const x = Math.round(i * n), top = 4 + (i === 2 ? 1 : 0), c = pick([WOODL, '#c8935a', '#ddb07a', '#cf9a60'], i);      // 四家的桌子，有一张是歪的
      b.r(x, top, Math.ceil(n) - 1, 15, c).r(x, top, Math.ceil(n) - 1, 1, C.lit(c, 0.35)).r(x, top + 15, Math.ceil(n) - 1, 3, C.dim(c, 0.3)).r(x + 2, top + 18, 3, 8, WOODD).r(x + Math.ceil(n) - 7, top + 18, 3, 8, WOODD);
    }
    if (patch) for (let x = 4; x < w - 4; x += 8) for (let y = 0; y < 3; y++) { const c = pick(CLOTHS, (x >> 3) * 3 + y * 2); b.r(x, 5 + y * 6, Math.min(8, w - 4 - x), 6, C.lit(c, 0.25)).r(x, 5 + y * 6, Math.min(8, w - 4 - x), 1, C.lit(c, 0.5)).r(x, 5 + y * 6, 1, 6, C.lit(c, 0.45)); }
    return out(b);
  });
  const DISHES = [
    (b) => b.ell(6, 5, 6, 3, PAPER).ell(6, 4.6, 4.4, 1.8, '#e07a4a').r(9, 3, 3, 3, '#c85a38').p(3, 4, PAL.line),                            // 鱼
    (b) => { b.ell(6, 5.4, 6, 3, PAPER); for (const [x, y] of [[2, 4], [5, 3], [8, 4], [4, 6], [7, 6]]) b.r(x, y, 3, 2, '#fff8e8').r(x, y + 1, 3, 1, '#e2d2ac'); return b; },      // 饺子
    (b) => b.ell(6, 5, 6, 3, '#4f8fc0').ell(6, 4.4, 4.6, 1.8, '#7fbf5a').p(4, 4, '#b8e08a').p(7, 5, '#b8e08a'),                                // 青菜
    (b) => b.ell(6, 5, 6, 3, PAPER).ell(6, 4.4, 4.4, 1.8, '#c83a2a').p(4, 4, '#ffb060').p(8, 5, '#ffb060'),                                    // 辣子
  ];
  const plate = (i) => memo('plate' + i, () => out(DISHES[i](Px.brush(13, 9))));
  const cauldron = () => memo('cauldron', () => out(Px.brush(20, 13).r(2, 4, 16, 6, '#3a3644').ell(10, 9.4, 7.4, 3, '#3a3644').ell(10, 4, 9, 3, '#6d6a7c').ell(10, 4, 7, 2, '#f6e6b8').r(7, 3, 4, 1, '#fffaf0').r(0, 4, 2, 3, '#6d6a7c').r(18, 4, 2, 3, '#6d6a7c')));
  const easel = () => memo('easel', () => out(Px.brush(18, 22).line(4, 21, 8, 0, WOODD).line(13, 21, 9, 0, WOODD).r(1, 4, 16, 11, PAPER).r(1, 4, 16, 1, '#ffffff').r(3, 10, 12, 2, WOODL).r(4, 7, 2, 3, RED).r(7, 7, 2, 3, '#4f8fc0').r(10, 7, 2, 3, GOLD).r(13, 7, 2, 3, '#6fae5a').r(1, 15, 16, 1, WOOD)));
  function banquet(add, s, T) {
    const F = G.Days.feast(s);
    if (!F) return;
    const x0 = F.x * TILE, y = F.y * TILE, w = F.w * TILE, n = INNER.length, slot = (i) => x0 + w * (i + 0.5) / n, sort = y + 21, find = (key) => F.who.find((c) => c.key === key);
    add(sort, board(w, s.days.seen.cloth === 1), x0 - 1, y - 6);
    const on = (c, x, dy, k) => add(sort + k, c, Math.round(x - c.width / 2), Math.round(y + dy - c.height));
    for (let i = 0; i < n; i++) { on(A.prop('bowl', 0, 0, 0), slot(i) - 1, 7, 0.1); on(A.prop('bowl', 0, 0, 0), slot(i) + 1, 18, 0.5); }
    const pot = (slot(3) + slot(4)) / 2;                                // 汤锅搁在两个人当中，热汽不冲着谁的脸
    if (F.step >= 2) { on(cauldron(), pot, 13, 0.3); steam(add, sort + 0.6, pot, y + 4, T, 5); }
    if (!F.who.length) return;
    for (let i = 0; i < n - 1; i++) if (i !== 1 && i !== 3) on(plate(i % 4), (slot(i) + slot(i + 1)) / 2, 12, 0.2);
    on(jar(), (slot(1) + slot(2)) / 2, 13, 0.25);
    add(sort + 0.4, line(w - 8), x0 + 4, y + 5);                        // 三娘那根面，从桌头牵到桌尾
    INNER.forEach((key, i) => { const c = find(key); if (c) sitter(add, c, slot(i), y + 8 - (c.small ? 3 : 0), 'down', T, i); });
    OUTER.forEach((key, i) => { const c = key && find(key), q = A.prop('stool', 0, 0, 0); add(y + 33.1, q, Math.round(slot(i) - q.width / 2), y + 25); if (c) sitter(add, c, slot(i), y + 32, 'up', T, i + 7); });
    const p = find(PAINTER), px = x0 + w + 20;
    if (p) { sitter(add, p, px, y + 40, 'left', T, 20); add(y + 41, easel(), px - 32, y + 20); }
  }
  const line = (w) => memo('line' + w, () => { const b = Px.brush(w, 8); for (let x = 0; x < w; x++) { const y = Math.round(3 + Math.sin(x * 0.17) * 2); b.r(x, y, 1, 2, '#ffe9a0').r(x, y + 2, 1, 1, '#b8863c').r(x, y, 1, 1, '#fffbe0'); } return b.c; });
  const jar = () => memo('jar', () => out(Px.brush(13, 16).ell(6.5, 10, 6, 5.6, '#8a5034').ell(4.4, 8.4, 2, 3, '#b87850').r(3, 3, 7, 2, '#6a3a26').r(4, 0, 5, 3, '#5a3020').r(4, 0, 5, 1, '#8a5034').r(4, 8, 5, 4, RED).r(5, 9, 3, 2, GOLD)));      // 泥封拍开了，坛口敞着
  function sitter(add, c, x, y, dir, T, i) { const hop = Math.sin(T * 1.7 + i * 2.1) > 0.94 ? 1 : 0; add(y, A.look(c).sprite[dir][0], Math.round(x) - 8, Math.round(y) - 23 - hop); }

  /** 断了的风筝线，一路牵着：还没收的几截连成一条。 */
  function thread(add) {
    const at = G.Days.props.filter((p) => p.art === 'string' && p.st === 'lie');
    for (let i = 1; i < at.length; i++) {
      const a = at[i - 1], b = at[i], dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy);
      const c = memo(`thread${a.x},${a.y},${b.x},${b.y}`, () => { const q = Px.brush(Math.abs(dx) + 12, Math.abs(dy) + 12), ox = 6 - Math.min(0, dx), oy = 6 - Math.min(0, dy); for (let k = 0; k <= n; k++) { const u = k / n, off = Math.sin(k * 0.11) * 3 * Math.sin(u * Math.PI), x = ox + dx * u - dy / n * off, y = oy + dy * u + dx / n * off; q.p(x, y + 1, 'rgba(60, 40, 50, 0.35)').p(x, y, '#fffaf0'); } return q.c; });
      add(-1, c, Math.round(Math.min(a.x, b.x)) - 6, Math.round(Math.min(a.y, b.y)) - 6);
    }
  }

  // ---------- 摆进画面 ----------

  const gone = (p) => (p.st !== 'got' && p.st !== 'out' ? 1 : p.art === 'guest' && p.st === 'got' ? G.clamp((1.8 - p.t) * 2.5, 0, 1) : Math.max(0, 1 - p.t * 2.2));
  const BARE = { coat: 'robe' };       // 收走的时候只飞起来这一样，架子留在原地淡掉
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
    shop(add, G.state, T);
    tables(add);
    banquet(add, G.state, T);
    if (now && now.t.prop === 'string') thread(add);
    const tree = now && now.tree;
    if (tree) hang(add, tree, now.t.prop, T);
    for (const p of D.props) {
      if (p.st === 'hid') continue;
      const al = gone(p), up = p.st === 'got' ? p.t * 34 : 0;
      if (p.art === 'firefly') continue;                       // 发光的画在夜色上头
      if (p.art === 'guest') { guest(add, p, T, al); continue; }
      if (p.art === 'kid') { child(add, p, T, al); continue; }
      if (p.st === 'air') { const c = mark(Math.floor(p.u * 4)); add(-1, c, Math.round(p.x - c.width / 2), Math.round(p.y - c.height / 2 + 1), 0.7 + p.u * 0.3); }
      if (p.st === 'got' && BARE[p.art]) { const q = memo('rack', () => out(Px.brush(22, 24).r(1, 2, 2, 22, WOODD).r(19, 2, 2, 22, WOODD).r(0, 4, 22, 2, '#a8bf6a'))); add(p.y - 1, q, Math.round(p.x - q.width / 2), Math.round(p.y + 1 - q.height), al); }
      const a = ART[p.art], f = p.go || (p.art === 'bug' && T % 0.4 > 0.2) ? Math.floor((T + p.i * 0.13) * 9) % 2 : a && a.size[0] > 14 && (p.art === 'cloth' || p.art === 'coat' || p.art === 'scarf' || p.art === 'kite' || p.art === 'ribbon') ? Math.floor(T * 1.4 + p.i) % 2 : 0;
      let c = A.prop((p.st === 'got' && BARE[p.art]) || p.art, p.i, f, p.k);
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
  /** 找着的人：有名有姓的照他的样子，没写是谁的随便一个孩子。 */
  function child(add, p, T, al) {
    const own = p.who && A.look(p.who), set = own ? own.sprite : tot(p.i), dir = p.left ? 'left' : p.go ? 'right' : 'down', step = frame(p.go, T + p.i), hop = p.st === 'tail' && !p.go ? (Math.sin(T * 5 + p.i * 2) > 0.7 ? 3 : 0) : p.tired > 0 ? Math.abs(Math.sin(T * 9)) : 0;
    if (own && !own.small) add(-1, shadow(11), Math.round(p.x) - 5, Math.round(p.y) - 1, al);
    add(p.y, set[dir][step], Math.round(p.x) - 8, Math.round(p.y - 22 - (own && !own.small ? hop / 3 : hop)) - (step ? 1 : 0), al);
  }
  /** 端着碗等的街坊：等的时候往这边看，递到了就高兴得跳一下。 */
  function guest(add, p, T, al) {
    const set = GUEST[p.seed] && !p.who ? GUEST[p.seed] : p.who ? A.look(p.who).sprite : (GUEST[p.seed] = S.char(S.plain(p.seed))), hop = p.st === 'got' ? Math.abs(Math.sin(p.t * 11)) * 4 * Math.max(0, 1 - p.t) : 0;
    if (!(p.who && p.who.small)) add(-1, shadow(11), Math.round(p.x) - 5, Math.round(p.y) - 1, al);
    const dx = G.player.x - p.x, dir = Math.abs(dx) > 26 && p.st === 'wait' ? (dx < 0 ? 'left' : 'right') : 'down';
    add(p.y, set[dir][0], Math.round(p.x) - 8, Math.round(p.y - 22 - hop), al);
    if ((p.st === 'wait' || p.st === 'got') && dir === 'down') add(p.y + 0.1, A.prop('bowl', 0, 0, 0), Math.round(p.x) - 7, Math.round(p.y - hop) - 11 + (Math.sin(T * 3 + p.i) > 0 ? 0 : 1), al);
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
    if (now.mode === 'sweep') for (const p of D.props) if (p.k > 0 && p.st === 'lie') R.bar(Math.round(p.x - cam.x) - 8, Math.round(p.y - (p.art === 'note' ? 38 : ART[p.art] ? ART[p.art].size[1] + 9 : 22) - cam.y), 16, 1 - p.k);
    if (now.t.prop === 'note') for (const p of D.props) if (p.art === 'note' && p.st === 'lie' && !p.k) R.remind(p.x, p.y - 42, 'chat', true);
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
