// 游艺和大集小窗里的美术：套圈的席子和竹圈、捞金鱼的木盆和纸网、沙滩、大漠、雪坡三条赛道，
// 买主的九张脸和脸色，自家摊位里往外看、戏台下往上看、观海轮上看出去的海湾。画布一律宽 150。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, T = G.TownArt.kit, A = G.BazaarArt, TA = G.TownArt;
  const Y = (G.PlayArt = {});
  const W = 150, H = 104;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const { lit, dim, mix } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#e8b23a', CREAM = '#fff3dc', RED = '#d8432f', INK = '#4a2f27';
  const out = (b) => Px.outline(b.c || b, PAL.line);
  const grains = (b, n, seed, y0, y1, cols) => { for (let i = 0; i < n; i++) b.p(G.hash2(i, seed) * b.w, y0 + G.hash2(i, seed + 7) * (y1 - y0), cols[i % cols.length]); };

  // ---------- 套圈 ----------

  Y.mat = () => memo('mat', () => {
    const b = Px.brush(W, H);
    b.r(0, 0, W, H, '#efd898');
    grains(b, 160, 3, 10, H, ['#dfc07a', '#f8e9b8', '#dfc07a']);
    b.r(0, 0, W, 7, '#6ccdd6').r(0, 6, W, 2, '#f0fdff');
    for (let i = 0; i < 12; i++) b.r((i * 37) % W, 1 + (i * 3) % 5, 6, 1, '#a8ecec');
    for (let x = 0; x < W; x += 5) b.r(x, 8, 3, Math.round(G.hash2(x, 5) * 2), '#f0fdff');
    b.r(5, 13, 140, 67, '#8f6f3a').r(6, 12, 138, 66, '#d2ae66').r(6, 12, 138, 1, '#efd690');       // 席子
    for (let y = 13; y < 78; y++) for (let x = 7; x < 143; x++) if ((x + (y >> 1) * 2) % 6 < 1) b.p(x, y, '#bf9850');
    for (const y of [14, 75]) b.r(7, y, 136, 1, RED);
    for (const x of [8, 141]) b.r(x, 14, 1, 62, RED);
    b.r(0, 85, W, 2, '#c8a45e'); for (let x = 0; x < W; x += 10) b.r(x, 85, 5, 2, RED).r(x + 5, 85, 5, 2, '#fffaf0');      // 起手线
    return b.c;
  });
  const HOOPS = ['#e2483a', '#5a86c8', '#f0a43c', '#6fb55a', '#d97aa6'];
  /** 竹圈，分前后两半：后半圈画在东西后头，前半圈画在前头。中心在画布正中。 */
  Y.ring = (i, half) => memo(`ring:${i % 5}:${half}`, () => {
    const b = Px.brush(21, 13), col = HOOPS[i % 5];
    for (let a = 0; a < 360; a += 3) {
      const t = a * Math.PI / 180, front = Math.sin(t) > 0;
      if (half === (front ? 'front' : 'back')) { const x = Math.round(10 + Math.cos(t) * 9), y = Math.round(6 + Math.sin(t) * 4.4); b.r(x, y, 2, 2, PAL.line); }
    }
    for (let a = 0; a < 360; a += 3) {
      const t = a * Math.PI / 180, front = Math.sin(t) > 0;
      if (half === (front ? 'front' : 'back')) { const x = Math.round(10 + Math.cos(t) * 8.4), y = Math.round(6 + Math.sin(t) * 4); b.p(x, y, Math.floor(a / 30) % 3 ? col : '#fff3dc').p(x, y + 1, dim(col, 0.2)); }
    }
    return b.c;
  });

  // ---------- 捞金鱼 ----------

  Y.pond = () => memo('pond', () => {
    const b = Px.brush(W, H);
    b.r(0, 0, W, H, '#efd898');
    grains(b, 80, 11, 0, H, ['#dfc07a', '#f8e9b8']);
    /** 圆角的一大块：r 是圆角。 */
    const slab = (x, y, w, h, r, col) => { for (let i = 0; i < h; i++) { const k = i < r ? r - i - 0.5 : i >= h - r ? i - h + r + 0.5 : 0, cut = k ? Math.round(r - Math.sqrt(Math.max(0, r * r - k * k))) : 0; b.r(x + cut, y + i, w - cut * 2, 1, col); } };
    slab(1, 13, 148, 90, 22, 'rgba(40, 24, 50, 0.22)');
    slab(1, 10, 148, 90, 22, PAL.line); slab(2, 11, 146, 88, 21, WOODD); slab(2, 11, 146, 84, 21, WOOD); slab(3, 12, 144, 82, 20, WOODL); slab(4, 13, 142, 80, 19, PALE); slab(5, 14, 140, 79, 18, WOODL); slab(7, 16, 136, 76, 17, PAL.line);
    slab(8, 17, 134, 74, 16, '#3f9cc4'); slab(8, 20, 134, 71, 16, '#5cc0d2'); slab(12, 24, 126, 63, 14, '#6ccdd6');
    for (let i = 0; i < 20; i++) { const x = (i * 8 + 5) % W, y = 97 + ((i * 5) % 3); if (y < 99 && x > 24 && x < 126) b.r(x, 95, 1, 4, WOODD); }
    for (let i = 0; i < 26; i++) { const x = 18 + G.hash2(i, 21) * 112, y = 28 + G.hash2(i, 23) * 54; b.r(x, y, 3 + G.hash2(i, 25) * 6, 1, i % 2 ? '#8fe0df' : '#58b8c8'); }
    for (const [x, y, k] of [[22, 80, 0], [128, 27, 1]]) b.ell(x, y, 9, 5, '#4f9a5a').ell(x - 1, y - 1, 6.5, 3.4, '#6fb55a').line(x, y, x + (k ? -8 : 8), y - 2, '#4a9fb8');      // 两片荷叶
    b.ell(21, 77, 3, 2.4, '#ffb0c4').ell(21, 76, 1.6, 1.4, '#fff3f6');
    return b.c;
  });
  /** 纸网：k 0–4 是纸泡到第几成，5 是破了。中心在 (15, 15)。 */
  Y.net = (k) => memo('net:' + k, () => {
    const b = Px.brush(44, 44);
    for (let i = 0; i < 4; i++) b.line(23 + i, 24, 38 + i, 40, i === 0 ? PAL.line : i === 3 ? PAL.line : i === 1 ? PALE : WOOD);
    const paper = ['rgba(255,252,244,0.86)', 'rgba(244,250,252,0.74)', 'rgba(222,242,248,0.62)', 'rgba(200,232,242,0.5)', 'rgba(184,224,238,0.4)'];
    if (k < 5) b.ell(15, 15, 11, 11, paper[k]);
    if (k >= 2 && k < 5) for (const [x0, y0, x1, y1] of [[9, 10, 14, 13], [14, 13, 13, 18]].concat(k > 2 ? [[14, 13, 20, 11], [13, 18, 17, 22]] : [], k > 3 ? [[8, 18, 13, 18], [20, 11, 22, 17]] : [])) b.line(x0, y0, x1, y1, 'rgba(120,150,170,0.75)');
    if (k === 5) for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, r = 7 + (i % 3); b.line(15 + Math.cos(t) * 11, 15 + Math.sin(t) * 11, 15 + Math.cos(t + 0.2) * r, 15 + Math.sin(t + 0.2) * r, 'rgba(255,252,244,0.8)'); }
    for (let a = 0; a < 360; a += 2) { const t = a * Math.PI / 180; b.p(Math.round(15 + Math.cos(t) * 13), Math.round(15 + Math.sin(t) * 13), PAL.line); }
    for (let a = 0; a < 360; a += 2) { const t = a * Math.PI / 180; b.p(Math.round(15 + Math.cos(t) * 12), Math.round(15 + Math.sin(t) * 12), Math.sin(t) < -0.3 ? '#ff8a6a' : RED); }
    return b.c;
  });

  // ---------- 三条赛道 ----------

  /** 赛道怎么摆：top 第一条道从哪儿起，size 一条道多宽，at 自己在哪儿（顺着跑的方向），px 一步几个像素，up 是往上跑的。 */
  Y.COURSE = {
    crab: { top: 22, size: 26, at: 34, px: 8 },
    camel: { top: 23, size: 20, at: 34, px: 8 },
    sled: { top: 14, size: 24.4, at: 84, px: 6.5, up: true },
  };
  // 一截能接起来的地面，长 96
  Y.strip = (id) => memo('strip:' + id, () => {
    const L = 96, q = Y.COURSE[id];
    if (id === 'sled') {
      const b = Px.brush(W, L);
      b.r(0, 0, W, L, '#eef5fb');
      for (let i = 0; i < 5; i++) b.r(q.top + i * q.size, 0, Math.ceil(q.size), L, i % 2 ? '#e4eef8' : '#f4f9fd');
      for (let i = 0; i < 90; i++) b.r(G.hash2(i, 2) * W, G.hash2(i, 9) * L, 1, 2 + G.hash2(i, 4) * 3, i % 3 ? '#cfe0f0' : '#ffffff');
      for (const x of [q.top - 1, q.top + q.size * 5]) for (let y = 0; y < L; y += 12) b.r(x, y, 1, 7, '#b8cfe4');
      return b.c;
    }
    const b = Px.brush(L, H), n = G.GAMES[id].lanes, sand = id === 'crab' ? ['#f2dca0', '#ecd292', '#dfc07a', '#fff3cc'] : ['#eab566', '#e2aa58', '#cf9446', '#f6cf8a'];
    b.r(0, q.top - 2, L, H, sand[1]);
    for (let i = 0; i < n; i++) b.r(0, q.top + i * q.size, L, q.size, sand[i % 2]);
    grains(b, 130, id === 'crab' ? 5 : 8, q.top, H, [sand[2], sand[3], sand[2]]);
    for (let i = 0; i <= n; i++) {
      const y = q.top + i * q.size;
      if (id === 'crab') { b.r(0, y, L, 1, '#c9a361'); for (let x = 4; x < L; x += 24) b.r(x, y - 3, 2, 5, WOODD).r(x, y - 3, 1, 5, WOOD); for (let x = 0; x < L; x++) if (x % 24 > 5) b.p(x, y - 1 - (x % 24 > 10 && x % 24 < 24 ? 0 : 1), RED); }
      else for (let x = (i * 11) % 16; x < L; x += 16) b.ell(x + 3, y, 3, 1.6, '#b98a58').r(x + 1, y - 1, 3, 1, '#e8c890');
    }
    return b.c;
  });
  /** 赛道背后的天和远处，长 300，慢慢往后退。 */
  Y.far = (id) => memo('far:' + id, () => {
    const L = 300, b = Px.brush(L, 24);
    if (id === 'crab') {
      b.r(0, 0, L, 24, '#bfe8f0').r(0, 9, L, 15, '#4fb5cb').r(0, 9, L, 1, '#8fe0df').r(0, 15, L, 5, '#6ccdd6').r(0, 19, L, 2, '#f0fdff');
      for (let i = 0; i < 30; i++) b.r((i * 47) % L, 11 + (i * 5) % 7, 7, 1, '#a8ecec');
      for (const x of [40, 190]) b.r(x, 8, 16, 3, '#7a4c2c').r(x + 7, 0, 1, 9, WOODD).each((px, py) => (px > x + 7 && py < 8 && px - x - 8 < py ? '#fff3dc' : null));
      for (const x of [110, 250]) T.puff(b, x, 4, 12, '#ffffff', '#e4f6fa');
    } else {
      b.r(0, 0, L, 24, '#ffd9a0').r(0, 0, L, 8, '#ffcf98').ell(70, 7, 6, 6, '#fff6d0');
      for (let x = 0; x < L; x++) { const h1 = 8 + 4 * Math.sin(x * Math.PI / 75) + 2 * Math.sin(x * Math.PI / 30), h2 = 5 + 3 * Math.sin(x * Math.PI / 50 + 2); b.r(x, 24 - h1, 1, h1, '#e8a860').r(x, 24 - h1, 1, 1, '#ffd890').r(x, 24 - h2, 1, h2, '#d8944c'); }
      for (const x of [150, 262]) b.r(x, 8, 2, 10, '#8a5a3a').ell(x + 1, 8, 6, 2, '#5f9a4a').ell(x - 3, 10, 3, 1.4, '#5f9a4a').ell(x + 5, 10, 3, 1.4, '#5f9a4a');
    }
    return b.c;
  });
  const ROCKS = ['#a9a4a4', '#b8aea2', '#9a9aa8'];
  /** 挡路的：底边朝下。v 0–2 是哪一种样子。 */
  Y.block = (id, v) => memo(`block:${id}:${v}`, () => {
    if (id === 'crab') {
      if (v === 2) { const b = Px.brush(16, 15); b.r(2, 3, 12, 11, '#c8553d').r(2, 3, 12, 2, '#e8805f').r(2, 8, 12, 2, CREAM).r(3, 13, 10, 1, '#8f302a').line(2, 3, 8, 0, WOODD).line(13, 3, 8, 0, WOODD); return out(b); }      // 小桶
      const b = Px.brush(18, 14), c = ROCKS[v]; b.ell(9, 8, 8.4, 5.6, c).ell(7, 5.6, 4.6, 2.4, lit(c, 0.4)).ell(11, 11, 5, 2, dim(c, 0.25)); if (v) b.r(12, 1, 2, 4, '#4f9a5a').r(10, 2, 1, 3, '#6fb55a'); return out(b);
    }
    if (id === 'camel') {
      if (v === 2) { const b = Px.brush(16, 13), c = '#c8844a'; b.ell(8, 7.6, 7.4, 5, c).ell(6, 5.4, 4, 2, lit(c, 0.4)).ell(10, 10.4, 4.4, 1.8, dim(c, 0.25)); return out(b); }
      const b = Px.brush(15, 20), g = '#4f9a5a'; b.r(6, 1, 4, 18, g).r(6, 1, 1, 18, '#7fc07a').r(1, 7, 3, 6, g).r(1, 12, 6, 2, g).r(11, v ? 3 : 5, 3, 6, g).r(9, v ? 8 : 10, 5, 2, g); for (let i = 0; i < 6; i++) b.p(8, 2 + i * 3, '#fff3dc'); b.ell(8, 1, 2, 1.4, '#ff8aa0'); return out(b);
    }
    if (v === 2) { const b = Px.brush(18, 14); b.ell(9, 8.4, 8.4, 5.4, '#a8b4c4').ell(8, 5, 7, 3.4, '#ffffff').ell(11, 11.4, 5, 1.8, '#7f8c9e'); return out(b); }
    const b = Px.brush(20, 25); b.r(9, 21, 3, 4, WOODD); [[17, 9], [12, 7.4], [7, 5.6]].forEach(([y, r]) => { for (let i = 0; i < 8; i++) b.r(10 - r * i / 7, y - 7 + i, r * 2 * i / 7 + 1, 1, i > 5 ? '#2f7a58' : '#3f8f64'); for (let i = 0; i < 4; i++) b.r(10 - r * i / 7, y - 7 + i, r * 2 * i / 7 + 1, 1, '#ffffff'); }); return out(b);
  });
  /** 能加速的：小虾、水囊、旗门。 */
  Y.bait = (id) => memo('bait:' + id, () => {
    if (id === 'crab') return G.Icons.get('shrimp');
    if (id === 'camel') { const b = Px.brush(12, 13); b.ell(6, 8, 5.4, 4.8, '#5a86c8').ell(4.4, 6.4, 2, 1.8, '#a8c8f0').r(4, 1, 4, 3, WOODL).r(3, 3, 6, 1, WOODD).r(3, 9, 6, 1, '#dfe8f6'); return out(b); }
    const b = Px.brush(24, 17); for (const [x, c] of [[1, '#e2483a'], [21, '#e2483a']]) b.r(x, 1, 1, 16, WOODD).r(x + (x > 10 ? -6 : 1), 1, 6, 6, c).r(x + (x > 10 ? -6 : 1), 1, 6, 1, lit(c, 0.4)); b.r(3, 14, 18, 1, '#8fc4ea'); return out(b);
  });
  const BACKS = [['#f6b25a', '#e2483a'], ['#5a86c8', '#f2c84a'], ['#d97aa6', '#fffaf0'], ['#6fb55a', '#8a5a3c']];
  /** 跑的：i 0 是自己，1–3 是对手；f 是迈腿。朝右，雪橇朝上。 */
  Y.racer = (id, i, f) => memo(`racer:${id}:${i}:${f}`, () => {
    if (id === 'crab') return A.crab(['#ffb02e', '#e2483a', '#8b6fc0', '#5a86c8'][i], f);
    if (id === 'camel') {
      const b = Px.brush(25, 21), fur = ['#d29a5a', '#c08a52', '#dcae74', '#b98452'][i], dk = dim(fur, 0.25), lt = lit(fur, 0.35), rug = ['#ffb02e', '#e2483a', '#8b6fc0', '#4aa3a0'][i];
      for (const [x, k] of [[5, 0], [8, 1], [14, 1], [17, 0]]) b.r(x + (k === f ? 1 : -1), 14, 2, 6, k ? dk : fur).r(x + (k === f ? 1 : -1), 19, 2, 1, '#7a4c2c');
      b.ell(11, 11.6, 7.4, 4, fur).ell(8, 7.6, 2.6, 3.2, fur).ell(14, 7.6, 2.6, 3.2, fur).ell(10, 10, 5.6, 2, lt).r(10, 7, 3, 8, rug).r(10, 9, 3, 1, '#fff3dc');
      b.line(17, 12, 20, 5, fur).line(18, 12, 21, 5, fur).line(18, 13, 21, 6, dk).ell(21.4, 4.4, 2.8, 2, fur).r(23, 4, 2, 2, lt).p(21, 4, PAL.line).r(19, 2, 1, 2, dk).line(3, 10, 2, 14, dk);
      return out(b);
    }
    const [coat, hat] = BACKS[i], b = Px.brush(20, 23), s = f ? 1 : 0;                              // 雪橇从背后看：人坐在橇上
    b.r(2, 20 + s, 3, 2, WOODD).r(15, 20 + s, 3, 2, WOODD).r(2, 14, 16, 6, '#c8483a').r(2, 14, 16, 1, '#e88a6a').r(2, 19, 16, 1, '#8f302a').r(1, 12, 2, 9, WOODD).r(17, 12, 2, 9, WOODD);
    b.ell(10, 13, 6, 4.4, coat).r(5, 12, 1, 3, lit(coat, 0.4)).ell(10, 6.6, 4.8, 4.8, i ? '#5b3826' : '#5b3826').ell(10, 4.4, 5, 3.4, hat).ell(8.6, 3.2, 2, 1.2, lit(hat, 0.4)).r(6, 7, 8, 1, dim(hat, 0.2)).r(5, 10, 10, 2, i ? '#fff3dc' : '#6fb55a');
    if (!i) b.ell(4.6, 5, 1.8, 1.8, '#5b3826').ell(15.4, 5, 1.8, 1.8, '#5b3826');
    return out(b);
  });

  // ---------- 买主 ----------

  // 九位买主长什么样，次序跟 G.BUYERS 里的 who 对着
  Y.BUYERS = {
    frank: [{ skin: 2, hair: 1, style: 'short', shirtColor: '#4f7fb0', pants: 0, hat: 'band', hatColor: '#fff3dc', beard: true }, { skin: 1, hair: 0, style: 'short', shirtColor: '#c8863a', pants: 1, hat: 'straw', hatColor: '#d9a45a' }, { skin: 2, hair: 3, style: 'short', shirtColor: '#7a9a5a', pantsColor: '#6b5a48', hat: 'fur', hatColor: '#a87a52', beard: true }],
    tough: [{ skin: 1, hair: 4, style: 'short', shirtColor: '#5a3f7a', pantsColor: '#4a3364', cut: 'robe', hat: 'cap', hatColor: '#2f2536', beard: true }, { skin: 1, hair: 4, style: 'short', shirtColor: '#3f6f62', pantsColor: '#335a50', cut: 'robe', hat: 'turban', hatColor: '#c8553d', beard: true }, { skin: 0, hair: 1, style: 'bun', shirtColor: '#a83a4a', pantsColor: '#7a2a3a', cut: 'dress' }],
    thrifty: [{ skin: 0, hair: 0, style: 'bun', shirtColor: '#f0c88a', pantsColor: '#a8703f', cut: 'dress', apron: true }, { skin: 1, hair: 4, style: 'bun', shirtColor: '#8fa0b8', pantsColor: '#5b6f8a', cut: 'dress', apron: true }, { skin: 0, hair: 4, style: 'short', shirtColor: '#dfe4ea', pantsColor: '#b8c0cc', cut: 'robe', hat: 'scholar', hatColor: '#3f4a56', beard: true }],
  };
  const MOODS = [['#ffe27a', '#e8a83a'], ['#ffe9b8', '#d8b070'], ['#ffc48a', '#d8864a'], ['#ff8a70', '#c8452f']];
  /** 脸色：0 笑 1 平 2 皱眉 3 发火。 */
  Y.mood = (k) => memo('mood:' + k, () => {
    const [c, d] = MOODS[k], b = Px.brush(20, 20);
    b.ell(10, 10, 9.4, 9.4, d).ell(10, 9.4, 9, 8.8, c).ell(7.4, 5.6, 4, 2, lit(c, 0.55));
    if (k === 0) b.line(4, 9, 6, 7, INK).line(6, 7, 8, 9, INK).line(12, 9, 14, 7, INK).line(14, 7, 16, 9, INK).r(6, 12, 9, 1, INK).r(7, 13, 7, 2, '#c8322a').r(8, 15, 5, 1, INK).ell(4, 12, 1.6, 1.2, '#ff9a7a').ell(16.6, 12, 1.6, 1.2, '#ff9a7a');
    else if (k === 1) b.r(5, 8, 2, 3, INK).r(13, 8, 2, 3, INK).r(7, 14, 7, 1, INK);
    else if (k === 2) b.line(4, 6, 7, 8, INK).line(16, 6, 13, 8, INK).r(5, 9, 2, 2, INK).r(13, 9, 2, 2, INK).line(7, 15, 9, 13, INK).line(9, 13, 11, 13, INK).line(11, 13, 13, 15, INK).ell(17, 5, 1.6, 2.4, '#8fd0f0');
    else b.line(3, 5, 8, 8, INK).line(3, 6, 8, 9, INK).line(17, 5, 12, 8, INK).line(17, 6, 12, 9, INK).r(5, 9, 2, 2, INK).r(13, 9, 2, 2, INK).r(6, 13, 9, 4, INK).r(7, 14, 7, 1, '#fff8e8');
    return out(b);
  });
  /** 从自家摊位里往外看：棚檐、柜台，外头是栈道和海。 */
  Y.COUNTER = 62;
  Y.counter = () => memo('counter', () => {
    const h = 80, b = Px.brush(W, h);
    b.r(0, 0, W, 34, '#bfe8f0').r(0, 26, W, 14, '#4fb5cb').r(0, 26, W, 1, '#8fe0df').r(0, 36, W, 3, '#f0fdff').r(0, 39, W, 16, '#efd898');
    for (let i = 0; i < 14; i++) b.r((i * 31) % W, 28 + (i * 5) % 8, 6, 1, '#8fe0df');
    T.puff(b, 34, 16, 14, '#ffffff', '#e4f6fa'); T.puff(b, 118, 20, 10, '#ffffff', '#e4f6fa');
    b.ell(120, 27, 13, 5, '#7fb06a').ell(116, 25, 7, 3.4, '#9acb7a').r(118, 14, 4, 9, '#fff3dc').r(118, 17, 4, 2, RED).r(117, 12, 6, 2, '#8a3a2c').r(119, 13, 2, 1, '#ffe27a');      // 远处的小岛和灯塔
    b.r(0, 50, W, h, PAL.plank[1]); for (let x = 0; x < W; x += 7) b.r(x, 50, 1, 14, PAL.plank[2]).r(x + 1, 50, 1, 14, PAL.plank[0]);
    for (const x of [0, W - 8]) b.r(x, 0, 8, h, WOOD).r(x, 0, 2, h, WOODL).r(x + 6, 0, 2, h, WOODD);
    T.awning(b, 0, 0, W, 7, '#ee9a3a', CREAM);
    A && [24, 126].forEach((x) => { b.r(x, 10, 1, 3, WOODD).r(x - 2, 13, 5, 1, GOLD).ell(x + 0.5, 17, 4, 3.6, '#e2483a').r(x - 2, 15, 1, 4, '#ff9a7a').r(x - 1, 20, 3, 1, GOLD); });
    return b.c;
  });
  /** 柜台：盖在买主前头。 */
  Y.desk = () => memo('desk', () => {
    const b = Px.brush(W, 18);
    b.r(0, 0, W, 18, WOOD).r(0, 0, W, 3, PALE).r(0, 3, W, 1, WOODD); for (let x = 12; x < W; x += 18) b.r(x, 5, 1, 13, dim(WOOD, 0.22));
    for (let i = 0; i < W; i++) b.r(i, 4, 1, 6 + [1, 2, 3, 3, 2, 1][i % 6], '#ee9a3a'); b.r(0, 4, W, 1, '#ffc87a');
    return b.c;
  });

  // ---------- 戏台下 ----------

  /** 台下看戏：四周暗下来，一排后脑勺。seed 是哪些人。 */
  Y.crowd = (seed) => memo('crowd:' + seed, () => {
    const b = Px.brush(W, 22);
    for (let i = 0; i < 9; i++) b.put(S.char(S.look(seed * 31 + i * 7)).up[0], i * 17 - 2 + (i % 2) * 2, 1 + (i % 2) * 3);
    const g = b.c.getContext('2d');
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(38,22,52,0.55)'; g.fillRect(0, 0, W, 22);
    return b.c;
  });

  // ---------- 观海轮上看出去 ----------

  /** 天：钟点不同颜色不同。 */
  Y.sky = (hour) => {
    const k = hour >= 19.5 || hour < 5.5 ? 'night' : hour >= 17 ? 'dusk' : hour < 8 ? 'dawn' : 'day';
    return memo('sky:' + k, () => {
      const b = Px.brush(W, H), cols = { day: ['#7fc8ea', '#c8ecf4'], dusk: ['#6a5a9a', '#ffb070'], dawn: ['#8fb8e0', '#ffe0b8'], night: ['#151a3e', '#3a4478'] }[k];
      for (let y = 0; y < H; y++) b.r(0, y, W, 1, mix(cols[0], cols[1], Math.min(1, y / 62)));
      if (k === 'night') for (let i = 0; i < 70; i++) b.p(G.hash2(i, 61) * W, G.hash2(i, 63) * 56, i % 4 ? '#9aa0d8' : '#fff6d8');
      if (k === 'night') b.ell(118, 16, 8, 8, '#fff2c0').ell(115, 14, 6.4, 6.4, '#fff9e4'); else b.ell(k === 'dusk' ? 26 : 120, k === 'day' ? 14 : 36, 7, 7, k === 'dusk' ? '#ffe0a0' : '#fff6d0');
      return b.c;
    });
  };
  const LAND = { '': ['#8fc65a', '#5f9a42'], spring: ['#a8d870', '#7ab850'], summer: ['#7fc04f', '#4f8c3f'], autumn: ['#d8b458', '#b88a3c'], snow: ['#f2f7fb', '#c8d8e8'] };
  /** 远处：雪岭、大漠，一条官道弯弯曲曲往天边去，尽头是京城。 */
  Y.beyond = (look) => memo('beyond:' + look, () => {
    const b = Px.brush(W, 62), g = LAND[look] || LAND[''];
    for (const [x, h, w] of [[16, 34, 40], [44, 26, 34], [2, 24, 30]]) for (let i = 0; i < h; i++) { const half = w / 2 * i / h, j = Math.round(2 * Math.sin(i * 1.3 + x)); b.r(x - half, 40 - h + i, half * 2, 1, '#8fa8c8').r(x - half, 40 - h + i, half + j, 1, i < h * 0.45 ? '#ffffff' : '#a8bcd6'); }      // 雪岭
    for (let x = 88; x < W; x++) { const h = 10 + 6 * Math.sin((x - 88) / 14) + 3 * Math.sin(x / 6); b.r(x, 40 - h, 1, h + 4, '#e8b468').r(x, 40 - h, 1, 1, '#ffdc98'); }      // 大漠
    for (let x = 0; x < W; x++) { const t = 36 + Math.round(2 * Math.sin(x / 17) + Math.sin(x / 7)); b.r(x, t, 1, 62 - t, g[1]).r(x, t, 1, 2, g[0]); }
    b.r(56, 30, 42, 8, '#b09a96').r(56, 30, 42, 1, '#d0bcb4'); for (let x = 56; x < 98; x += 3) b.r(x, 28, 2, 2, '#b09a96');
    const hall = (cx, y, w, roof) => { b.r(cx - w / 2, y, w, 4, '#c8553d'); for (let i = 0; i < w; i += 3) b.r(cx - w / 2 + i, y, 1, 4, '#8a3a2c'); b.r(cx - w / 2 - 2, y - 1, w + 4, 1, roof).r(cx - w / 2 - 1, y - 2, w + 2, 1, lit(roof, 0.25)).r(cx - w / 2 + 1, y - 3, w - 2, 1, roof).p(cx - w / 2 - 3, y - 2, roof).p(cx + w / 2 + 2, y - 2, roof); };
    hall(60, 25, 6, '#4f7a86'); hall(94, 25, 6, '#4f7a86'); hall(77, 25, 18, '#4f7a86'); hall(77, 18, 12, '#4f7a86'); b.r(71, 14, 12, 1, GOLD).r(74, 32, 6, 6, '#5a4650').r(75, 31, 4, 1, '#5a4650');      // 京城
    for (let i = 0; i < 26; i++) { const x = 76 + Math.sin(i / 3.4) * (3 + i * 0.7), w = 1 + i * 0.22; b.r(x - w / 2, 37 + i, w + 1, 1, '#e8cf9a'); }
    for (let i = 0; i < 18; i++) { const x = G.hash2(i, 71) * W, y = 43 + G.hash2(i, 73) * 14; if (Math.abs(x - 76) > 16) b.ell(x, y, 2.4, 2, look === 'snow' ? '#dfe9f2' : dim(g[1], 0.2)).ell(x - 0.6, y - 0.8, 1.4, 1, g[0]); }
    return b.c;
  });
  /** 村子：小馆、小屋、门楼、河，最前头是大集的棚顶。lights 夜里亮灯。 */
  Y.village = (look, lights) => memo(`village:${look}:${lights ? 1 : 0}`, () => {
    const b = Px.brush(W, 130), g = LAND[look] || LAND[''], glow = lights ? '#ffe27a' : '#8a6a4a';
    for (let x = 0; x < W; x++) { const t = 4 + Math.round(2 * Math.sin(x / 11 + 1)); b.r(x, t, 1, 92 - t, g[0]); }
    grains(b, 120, 81, 8, 60, [g[1], lit(g[0], 0.3)]);
    b.r(0, 34, W, 5, '#e2bd86').r(0, 34, W, 1, '#f0d4a4'); for (let y = 4; y < 34; y++) b.r(96 + Math.sin(y / 6) * 5, y, 4, 1, '#e2bd86');      // 大路
    for (let y = 4; y < 62; y++) b.r(16 + Math.sin(y / 8) * 4, y, 11, 1, y % 5 ? '#4fb5cb' : '#8fe0df');              // 河
    b.r(14, 34, 15, 5, WOODL).r(14, 33, 15, 1, WOODD);
    const hut = (x, y, w, h, roof, wall, win) => { b.r(x, y, w, h, wall).r(x, y + h - 1, w, 1, dim(wall, 0.3)); for (let i = 0; i < 7; i++) b.r(x - 3 + i * 0.4, y - i - 1, w + 6 - i * 0.8, 1, i % 3 === 2 ? dim(roof, 0.2) : roof); b.r(x - 2, y - 8, w + 4, 1, lit(roof, 0.4)); for (const wx of win) b.r(x + wx, y + 3, 3, 3, glow); };
    hut(44, 14, 30, 15, '#d8604a', '#f2e2c0', [3, 9, 18, 24]); b.r(57, 21, 5, 8, WOODD); for (const x of [52, 65]) b.ell(x, 19, 2, 2, '#e2483a');      // 小馆
    hut(82, 21, 12, 8, '#e0bd62', '#e8c89a', [4]); hut(118, 14, 14, 9, '#5f8f8a', '#e8dcc0', [5]);
    b.r(108, 24, 3, 15, '#b8402e').r(120, 24, 3, 15, '#b8402e').r(104, 21, 23, 4, '#3f8f86').r(104, 20, 23, 1, '#5fb0a6');
    for (const [x, y] of [[36, 12], [80, 10], [140, 18], [6, 20], [134, 32], [36, 28]]) b.r(x, y, 2, 5, WOODD).ell(x + 1, y - 2, 5, 4, look === 'snow' ? '#eef4fa' : dim(g[1], 0.12)).ell(x - 0.6, y - 3.4, 3, 2, look === 'snow' ? '#ffffff' : lit(g[1], 0.25));
    b.r(0, 48, W, 44, '#efd898'); for (let x = 0; x < W; x++) b.r(x, 47 + Math.round(Math.sin(x / 9)), 1, 2, lit(g[0], 0.2)); grains(b, 90, 85, 50, 92, ['#dfc07a', '#f8e9b8']);
    b.r(0, 66, W, 10, PAL.plank[1]); for (let x = 0; x < W; x += 5) b.r(x, 66, 1, 10, PAL.plank[2]); b.r(0, 76, W, 1, PAL.plank[3]);
    b.r(0, 90, W, 40, '#4fb5cb').r(0, 90, W, 2, '#8fe0df'); for (let x = 0; x < W; x++) b.r(x, 88 + Math.round(1.4 * Math.sin(x / 8)), 1, 2, '#f0fdff');      // 沙滩外头就是海
    for (let i = 0; i < 26; i++) b.r(G.hash2(i, 91) * W, 95 + G.hash2(i, 93) * 32, 5 + G.hash2(i, 95) * 6, 1, i % 3 ? '#6ccdd6' : '#a8ecec');
    [[8, '#4f86b8'], [38, '#5fa85a'], [68, '#b56ab0'], [98, '#ee9a3a'], [128, '#d8432f']].forEach(([x, c], i) => { b.r(x - 1, 62, 22, 9, WOOD); T.awning(b, x - 4, 54 + (i % 2), 28, 7, c, CREAM); });
    return b.c;
  });
  /** 吊篮的框：顶、两根柱子、栏杆。 */
  Y.cabin = () => memo('cabin', () => {
    const b = Px.brush(W, H);
    b.r(0, 0, W, 9, '#c8553d').r(0, 7, W, 2, '#8a2a24').r(0, 0, W, 1, '#ff9a7a'); for (let i = 0; i < W; i++) b.r(i, 9, 1, [1, 2, 3, 4, 4, 3, 2, 1][i % 8], i % 16 < 8 ? '#ffd24a' : '#fff3dc');
    for (const x of [0, W - 7]) b.r(x, 0, 7, H, WOOD).r(x, 0, 2, H, WOODL).r(x + 5, 0, 2, H, WOODD);
    b.r(0, 82, W, 5, WOODL).r(0, 82, W, 1, PALE).r(0, 86, W, 1, WOODD).r(0, 98, W, 6, '#c8553d').r(0, 98, W, 1, '#ff9a7a'); for (let x = 12; x < W - 8; x += 13) b.r(x, 87, 4, 11, WOOD).r(x, 87, 1, 11, WOODL);
    return b.c;
  });

  /** 图鉴用。 */
  Y.gallery = () => {
    const list = [];
    for (const [i, n] of [[0, '红圈'], [1, '蓝圈']]) { const b = Px.brush(21, 13); b.put(Y.ring(i, 'back'), 0, 0).put(Y.ring(i, 'front'), 0, 0); list.push([n, b.c]); }
    [0, 2, 4, 5].forEach((k) => list.push([k === 5 ? '破了' : '纸网' + k, Y.net(k), 'water']));
    for (const [id, n] of [['crab', '沙滩'], ['camel', '大漠'], ['sled', '雪坡']]) { for (const v of [0, 1, 2]) list.push([n + '石' + v, Y.block(id, v), 'sand']); list.push([n + '加速', Y.bait(id), 'sand']); for (const i of [0, 1, 2, 3]) list.push([n + (i ? '对手' + i : '自己'), Y.racer(id, i, 0), 'sand']); }
    ['笑', '平', '皱眉', '发火'].forEach((n, k) => list.push([n, Y.mood(k)]));
    for (const t of Object.keys(Y.BUYERS)) Y.BUYERS[t].forEach((l, i) => list.push([G.BUYERS[t].who[i], S.char(l).down[0]]));
    return list;
  };
})(globalThis.G = globalThis.G || {});
