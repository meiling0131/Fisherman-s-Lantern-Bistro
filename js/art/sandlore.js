// 月牙镇的壁画和小东西：石窟里三面墙、墙上掉下来的十二块，送的四样家具，新添的料、菜、小玩意的图标。
// 规则在 places/sand.js，补墙的面板在 ui/sand.js；镇外头的地、房子在 art/sandland.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, I = G.Icons, { lit, dim } = C;
  const memo = Px.memo(), { out } = Px, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', GOLD = '#ffd65a';
  const A = (G.GrottoArt = { W: 176, H: 112 }), { W, H } = A;
  // 矿石磨出来的几样颜色，每样 [暗, 本, 亮]
  const INK = '#5a3834', CLAY = ['#b48a5e', '#d0a878', '#dfbf90', '#ecd6ae'], SKIN = ['#c08e68', '#ecc8a0', '#fbe4c6'];
  const BLUE = ['#28567c', '#3f84ac', '#8cc4d4'], GREEN = ['#2f6a5c', '#4f9a80', '#9ccfb0'], RED = ['#8a3430', '#bc523e', '#e58e6a'], WHITE = ['#c4ac8a', '#f0e2c4', '#fff8e6'], OCHRE = ['#a86c2e', '#d8a048', '#f6d688'], NIGHT = ['#26345a', '#354c7e', '#5a7cae'];
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 画里的笔法 ----------
  /** 一条粗细会变的带子，穿过 pts 这几个点；wide(t) 是半宽，t 从头到尾 0–1。 */
  function band(b, pts, wide, [dk, md, lt]) {
    const at = [], P = (i) => pts[G.clamp(i, 0, pts.length - 1)], w = typeof wide === 'number' ? () => wide : wide;
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 24; k++) {
      const t = k / 24, f = (j) => { const [a, p, q, z] = [P(i - 1)[j], P(i)[j], P(i + 1)[j], P(i + 2)[j]]; return 0.5 * (2 * p + (q - a) * t + (2 * a - 5 * p + 4 * q - z) * t * t + (3 * p - a - 3 * q + z) * t * t * t); };
      at.push([f(0), f(1), w((i + t) / (pts.length - 1))]);
    }
    for (const [x, y, r] of at) b.ell(x + 0.5, y + 0.9, r + 0.3, r + 0.3, dk);
    for (const [x, y, r] of at) b.ell(x, y, r, r, md);
    if (lt) for (const [x, y, r] of at) if (r > 0.9) b.ell(x - r * 0.3, y - r * 0.4, r * 0.4, r * 0.35, lt);
  }
  /**
   * 画里的一个人，脚底正中在 (x, y)，站着二十六像素高，坐着十九。
   * o { robe 袍子, sash 腰带, hair 'bun'|'long'|'bald', hat 头巾的颜色, look 脸朝哪边 -1|1|0 正面|2 背面, sit, arm 手怎么放 'up'|'hold'|'side', veil 纱 }
   */
  function person(b, x, y, o) {
    const [dk, md, lt] = o.robe, h = o.sit ? 10 : 17, top = y - h, s = o.look === 2 ? 0 : o.look || 0, hx = x + s, hy = top - 5;
    if (o.veil) b.ell(x - s, top + 2, 5, 8, o.veil[1]).ell(x - s * 2, top + 6, 4, 7, o.veil[1]);
    for (let i = 0; i < h; i++) { const w = Math.round(2.6 + (o.sit ? i * 0.62 : i * 0.25 + (i > h - 4 ? 1 : 0))); b.r(x - w, top + i, w * 2 + 1, 1, md).r(x - w, top + i, 1, 1, lt).r(x + w - 1, top + i, 2, 1, dk); }
    b.r(x - 1, top + 5, 1, h - 6, dk).r(x + 2, top + 7, 1, h - 8, dk).r(x - 3, top + 1, 2, 2, lt);
    b.r(x - 3, top + (o.sit ? 5 : 7), 7, 2, (o.sash || WHITE)[1]).r(x - 3, top + (o.sit ? 6 : 8), 7, 1, (o.sash || WHITE)[0]);
    b.ell(hx + 0.5, hy, 3.3, 3.7, INK).ell(hx + 0.5, hy, 2.8, 3.3, o.look === 2 ? '#4a3034' : SKIN[1]);
    if (o.look !== 2) {
      b.r(hx - 2, hy + 2, 5, 1, SKIN[0]);
      if (s) b.p(hx + s, hy, INK).p(hx + s * 3 + 0, hy + 1, SKIN[1]); else b.p(hx - 1, hy, INK).p(hx + 2, hy, INK);
      b.p(hx + s, hy + 2, RED[1]);
    }
    const hair = o.hat ? o.hat[1] : o.hair === 'bald' ? SKIN[1] : '#4a3034';
    b.ell(hx + 0.5, hy - 2.2, 3.4, 2, hair); if (s && !o.hat) b.r(hx - s * 3, hy - 2, 1, 4, hair);
    if (o.hat) b.ell(hx - 1, hy - 3.2, 1.6, 1, o.hat[2]).r(hx - 3, hy - 1, 7, 1, o.hat[0]); else if (o.hair === 'bun') b.ell(hx + 0.5, hy - 5, 1.8, 1.8, hair).p(hx, hy - 6, GOLD);
    if (o.hair === 'long') b.ell(hx - s * 2.4, hy + 1, 1.8, 4.4, hair);
    const arm = (dx, x1, y1) => band(b, [[x + dx, top + 3], [(x + dx + x1) / 2 + dx, (top + 3 + y1) / 2 + 1], [x1, y1]], 1.3, o.robe) || b.r(Math.round(x1) - 1, Math.round(y1) - 1, 2, 2, SKIN[1]);
    if (o.arm === 'up') { arm(3, x + 7 * (s || 1), top - 5); arm(-3, x - 5, top + 9); }
    else if (o.arm === 'hold') { arm(-2, x + (s || 0) * 5 - 2, top + 5); arm(2, x + (s || 0) * 5 + 2, top + 5); }
    else { arm(-3, x - 4, top + 9); arm(3, x + 4, top + 9); }
  }
  /** 一张大饼。 */
  const cake = (b, x, y, r) => { b.ell(x, y + 1, r, r * 0.9, OCHRE[0]).ell(x, y, r, r * 0.88, OCHRE[1]).ell(x - r * 0.15, y - r * 0.2, r * 0.7, r * 0.55, OCHRE[2]); for (let i = 0; i < r * 2; i++) { const a = i * 2.4, d = r * 0.7 * Math.sqrt(G.hash2(i, 7)); b.p(Math.round(x + Math.cos(a) * d), Math.round(y - 0.5 + Math.sin(a) * d * 0.8), i % 3 ? OCHRE[0] : '#fff6dc'); } };
  /** 一朵云头。 */
  const cloud = (b, x, y, c, s = 1) => { b.ell(x, y, 5, 2.6, c[0]).ell(x, y - 0.6, 4.6, 2.2, c[1]).ell(x - 2 * s, y - 2, 2.6, 2, c[1]).ell(x - 2 * s, y - 2.4, 1.4, 1, c[2]); band(b, [[x + 3 * s, y], [x + 9 * s, y + 1], [x + 15 * s, y - 1]], (t) => 1.6 - t * 1.4, c); };
  const flower = (b, x, y, c) => { each([[0, -2], [2, 0], [0, 2], [-2, 0]], (dx, dy) => b.r(x + dx, y + dy, 2, 2, c[1])); b.r(x, y, 2, 2, GOLD).p(x, y - 2, c[2]).p(x - 2, y, c[2]); };
  const star = (b, x, y) => b.p(x, y, '#fff6dc').p(x - 1, y, '#c8d4ea').p(x + 1, y, '#c8d4ea').p(x, y - 1, '#c8d4ea').p(x, y + 1, '#c8d4ea');
  const sun = (b, x, y, r) => { b.ell(x, y, r + 1.4, r + 1.4, OCHRE[2]).ell(x, y, r, r, RED[1]).ell(x - 0.6, y - 0.8, r * 0.6, r * 0.6, RED[2]); };
  const moon = (b, x, y, r, back) => b.ell(x, y, r, r, WHITE[1]).ell(x - r * 0.2, y - r * 0.1, r * 0.7, r * 0.8, WHITE[2]).ell(x + r * 0.42, y - r * 0.3, r * 0.86, r * 0.86, back);
  /** 墙皮：底子的斑驳，画在最底下。 */
  const plaster = (b, c) => {
    const ink = c.map(C.hex2rgb), ease = (t) => t * t * (3 - 2 * t);
    const soft = (x, y, cell) => { const i = Math.floor(x / cell), j = Math.floor(y / cell), u = ease(x / cell - i), v = ease(y / cell - j), h = (a, b) => G.hash2(i + a, j + b + cell); return G.lerp(G.lerp(h(0, 0), h(1, 0), u), G.lerp(h(0, 1), h(1, 1), u), v); };
    b.put(Px.gen(W, H, (x, y) => { const n = soft(x, y, 19) * 0.65 + soft(x, y, 7) * 0.35 + G.hash2(x, y) * 0.16 - 0.08; return ink[n < 0.38 ? 0 : n < 0.6 ? 1 : 2]; }), 0, 0);
  };
  /** 四边的花边，加上几处磨掉的、裂开的。画在最上头。 */
  function aged(b, seed) {
    b.r(0, 0, W, 7, RED[0]).r(0, H - 7, W, 7, RED[0]).r(0, 0, 5, H, RED[0]).r(W - 5, 0, 5, H, RED[0]);
    for (const y of [1, H - 6]) for (let x = 1; x < W; x += 12) { const c = [BLUE, GREEN][(x / 12 | 0) % 2]; for (let i = 0; i < 5; i++) b.r(x + i, y + i, 10 - i * 2, 1, i ? c[1] : c[2]); b.r(x + 10, y + 2, 2, 2, OCHRE[2]); }
    for (const x of [1, W - 4]) for (let y = 11; y < H - 10; y += 9) b.r(x, y, 3, 5, OCHRE[1]).r(x, y, 3, 1, OCHRE[2]).r(x + 1, y + 6, 1, 1, WHITE[2]);
    b.r(5, 7, W - 10, 1, OCHRE[2]).r(5, H - 8, W - 10, 1, OCHRE[2]).r(5, 7, 1, H - 14, OCHRE[2]).r(W - 6, 7, 1, H - 14, OCHRE[2]);
    for (let i = 0; i < 90; i++) { const x = Math.floor(G.hash2(i, seed) * W), y = Math.floor(G.hash2(i, seed + 3) * H), k = G.hash2(i, seed + 5); b.r(x, y, k > 0.8 ? 3 : 1, 1, k > 0.5 ? CLAY[3] : CLAY[0]); if (k > 0.86) b.r(x + 1, y + 1, 2, 1, CLAY[3]); }
    for (let i = 0; i < 3; i++) { let x = 20 + G.hash2(i, seed + 7) * 136, y = i % 2 ? H - 1 : 0; const d = i % 2 ? -1 : 1; for (let k = 0; k < 22 + i * 8; k++) { b.p(Math.round(x), Math.round(y), k % 4 ? CLAY[0] : INK); x += G.hash2(k, seed + i) * 2.4 - 1.2; y += d; } }
  }

  // ---------- 三面墙 ----------
  const SCENE = [
    // 左：画匠站在架子上，画了十年，还差右上那一角
    (b) => {
      plaster(b, [CLAY[1], CLAY[2], CLAY[3]]);
      cloud(b, 26, 22, BLUE); cloud(b, 100, 66, GREEN, -1); cloud(b, 44, 62, RED, -1);
      band(b, [[62, 40], [84, 24], [104, 20], [118, 30], [106, 38], [122, 44]], (t) => 2.6 - t * 1.6, GREEN); band(b, [[60, 42], [76, 58], [92, 56], [102, 66], [84, 72]], (t) => 2.4 - t * 1.6, BLUE);
      band(b, [[66, 42], [80, 46], [94, 40], [112, 46], [126, 40]], (t) => 5 - t * 4, RED); band(b, [[74, 47], [90, 46], [104, 50]], (t) => 1.6 - t, OCHRE);
      b.ell(52, 34, 8, 8, GREEN[1]).ell(52, 34, 7, 7, GREEN[2]).ell(52, 34, 5.6, 5.6, WHITE[1]);
      band(b, [[56, 40], [62, 41], [67, 42]], 3.4, SKIN); band(b, [[58, 42], [50, 50], [40, 48]], 1.5, SKIN); band(b, [[60, 39], [54, 26], [44, 22]], 1.5, SKIN);
      b.ell(52.5, 35, 4.4, 4.8, INK).ell(52.5, 35.4, 3.8, 4.2, SKIN[1]).ell(52.5, 32, 4.4, 2.6, '#3f2a34').ell(53, 28, 2.6, 2.4, '#3f2a34').r(51, 26, 4, 1, GOLD).p(51, 35, INK).p(54, 35, INK).p(52, 38, RED[1]).p(50, 37, RED[2]).p(55, 37, RED[2]);
      b.ell(38, 46, 4, 2, OCHRE[1]).r(35, 43, 2, 2, RED[2]).r(38, 42, 2, 2, WHITE[2]).r(41, 44, 2, 2, BLUE[2]).r(57, 44, 2, 2, GOLD);
      each([[18, 40, RED], [30, 70, BLUE], [70, 14, RED], [84, 84, RED], [66, 88, GREEN], [16, 56, GREEN]], (x, y, c) => flower(b, x, y, c));
      each([[136, 24, 148, 16], [148, 16, 158, 20], [158, 20, 160, 28], [136, 24, 142, 31], [142, 31, 152, 34], [144, 20, 140, 14], [140, 14, 132, 16], [152, 34, 164, 40], [150, 38, 160, 46]], (x0, y0, x1, y1) => b.line(x0, y0, x1, y1, CLAY[0])); b.ell(136, 22, 3.6, 3.8, CLAY[0]).ell(136, 22, 2.8, 3, CLAY[3]);      // 还没上色的稿子
      b.r(6, 96, 164, 9, CLAY[0]).r(6, 96, 164, 1, CLAY[1]);
      each([[114, 60], [160, 60]], (x, y) => b.r(x, y, 3, 104 - y, OCHRE[0]).r(x, y, 1, 104 - y, OCHRE[1])); b.r(110, 74, 58, 3, OCHRE[1]).r(110, 74, 58, 1, OCHRE[2]).r(110, 76, 58, 1, INK).line(117, 77, 159, 102, OCHRE[0]);
      each([[148, 0], [154, 0]], (x) => b.r(x, 72, 1, 32, OCHRE[1])); for (let y = 79; y < 103; y += 5) b.r(148, y, 7, 1, OCHRE[2]);
      person(b, 138, 74, { robe: BLUE, sash: OCHRE, hair: 'bun', look: 2, arm: 'up' }); b.line(145, 50, 149, 44, WOODD).r(149, 42, 2, 3, RED[1]);
      each([[124, RED], [132, BLUE], [140, GREEN]], (x, c) => b.ell(x, 101, 3.4, 2.4, WHITE[0]).ell(x, 100, 2.8, 1.3, c[1]).p(x - 1, 99, c[2]));
      b.ell(30, 82, 13, 13, 'rgba(255,226,140,.3)').ell(30, 82, 8, 8, 'rgba(255,236,170,.5)').r(29, 88, 3, 14, OCHRE[0]).r(29, 88, 1, 14, OCHRE[1]).ell(30.5, 103, 6, 1.6, OCHRE[0]).ell(30.5, 88, 6, 2.2, OCHRE[1]).ell(30.5, 87, 4.6, 1, INK).ell(30.5, 82, 2.4, 4, RED[1]).ell(30.5, 83, 1.4, 2.6, OCHRE[2]).p(30, 77, RED[2]);
      band(b, [[50, 102], [62, 102]], 2, WHITE); band(b, [[54, 98], [68, 99]], 2, WHITE); b.r(57, 100, 2, 4, RED[1]);
    },
    // 右：她抱着一张饼从东边走来，头上日月轮着转，走了一百天
    (b) => {
      plaster(b, [CLAY[2], CLAY[3], '#f4e4c2']);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + i * 0.11), x = 88 - Math.cos(a) * 76, y = 52 - Math.sin(a) * 34; if (i % 2) { b.ell(x, y, 6, 6, BLUE[0]).ell(x, y, 5.2, 5.2, BLUE[1]); moon(b, x, y, 4.2, BLUE[1]); } else sun(b, x, y, 4); }
      band(b, [[8, 54], [40, 26], [88, 26], [136, 26], [168, 54]], 0.5, [CLAY[1], CLAY[1]]);
      for (let k = 0; k < 9; k++) { const x = 46 + k * 15, h = 12 + G.hash2(k, 3) * 10, c = k % 2 ? BLUE : GREEN; for (let i = 0; i < h; i++) b.r(Math.round(x - i * 0.7), Math.round(66 - h + i), Math.round(i * 1.4) + 1, 1, i < 3 ? WHITE[1] : i % 5 === 4 ? c[0] : i < h * 0.5 ? c[2] : c[1]); }
      each([[64, OCHRE[2], 4, 0.05], [76, '#e8b868', 3, 0.07], [89, OCHRE[1], 4, 0.045]], (y0, c, amp, f) => { for (let x = 5; x < W - 5; x++) { const y = Math.round(y0 + amp * Math.sin(x * f + y0)); b.r(x, y, 1, H - y, c).p(x, y, WHITE[2]).p(x, y + 5, dim(c, 0.12)); } });
      for (let i = 0; i < 26; i++) { const t = i / 25, x = 166 - t * 116, y = 72 + 26 * Math.sin(t * 1.9) + (i % 2) * 2; b.r(Math.round(x), Math.round(y), 2, 1, OCHRE[0]); }                 // 一路脚印
      const tiny = (x, y) => b.r(x, y - 8, 3, 8, RED[1]).r(x + 2, y - 7, 1, 7, RED[0]).ell(x + 1.5, y - 10, 1.8, 2, SKIN[1]).r(x, y - 12, 4, 2, WHITE[1]).ell(x - 1, y - 5, 2, 2, OCHRE[1]);
      tiny(158, 74); each([[132, 86]], (x, y) => person(b, x, y, { robe: RED, sash: WHITE, look: -1, hat: WHITE, arm: 'hold' })); cake(b, 126, 75, 3.6);
      b.ell(92, 66, 9, 9, GREEN[1]).ell(92, 66, 8, 8, GREEN[2]).ell(92, 66, 6.6, 6.6, WHITE[1]);
      b.ell(98, 82, 8, 16, WHITE[1]).ell(101, 88, 7, 13, WHITE[0]).ell(97, 80, 6, 14, WHITE[2]);                                         // 大的这个：走到跟前了
      for (let i = 0; i < 30; i++) { const w = Math.round(4 + i * 0.27); b.r(93 - w, 72 + i, w * 2, 1, RED[1]).r(93 - w, 72 + i, 2, 1, RED[2]).r(93 + w - 3, 72 + i, 3, 1, RED[0]); }
      b.r(91, 84, 1, 17, RED[0]).r(97, 86, 1, 15, RED[0]).r(87, 99, 13, 2, OCHRE[2]).r(83, 101, 20, 1, RED[0]);
      b.ell(92, 66, 4.8, 5.4, INK).ell(91.6, 66.4, 4.2, 4.8, SKIN[1]).ell(92.4, 63.4, 4.6, 2.6, '#4a3034').ell(93.6, 61.4, 5, 2.6, WHITE[1]).ell(97, 67, 2.4, 6, WHITE[1]).r(89, 62, 9, 1, WHITE[0]).p(89, 66, INK).p(92, 66, INK).p(90, 69, RED[1]).p(88, 68, RED[2]).ell(93, 60.6, 2, 0.8, WHITE[2]);
      cake(b, 85, 81, 7); band(b, [[97, 76], [98, 86], [89, 87]], 2, RED); band(b, [[89, 75], [81, 78], [80, 85]], 1.8, RED); b.r(87, 86, 3, 2, SKIN[1]).r(79, 85, 2, 3, SKIN[1]);
      for (let y = 46; y < 105; y++) { const w = Math.round(31 + 4 * Math.sin(y / 6) - Math.max(0, 54 - y) * 1.6); b.r(5, y, w, 1, y < 48 ? OCHRE[2] : OCHRE[0]).r(5, y, Math.round(w * 0.72), 1, OCHRE[1]); }
      for (let y = 56; y < 104; y += 9) b.r(8, y, 9 + (y % 7), 1, OCHRE[0]).r(20, y + 3, 9, 1, OCHRE[2]);
      b.ell(22, 72, 11, 11, WHITE[1]).r(11, 72, 23, 17, WHITE[1]).ell(22, 72, 9.4, 9.4, INK).r(13, 72, 19, 16, INK); person(b, 21, 88, { robe: BLUE, sash: OCHRE, hair: 'bun', look: 1, sit: true });      // 崖上那扇窗里的人
      b.ell(29, 80, 3, 3, 'rgba(255,226,140,.6)').r(28, 82, 3, 1, OCHRE[1]).p(29, 80, OCHRE[2]).p(29, 81, RED[2]).r(11, 88, 23, 2, OCHRE[2]);
    },
    // 正中：那天夜里全镇的人都来了，一口炉子，一张架着的大饼
    (b) => {
      plaster(b, [NIGHT[0], NIGHT[1], NIGHT[1]]);
      for (let i = 0; i < 26; i++) star(b, Math.floor(10 + G.hash2(i, 21) * 156), Math.floor(11 + G.hash2(i, 23) * 30));
      b.ell(88, 25, 17, 17, NIGHT[2]).ell(88, 25, 14, 14, NIGHT[1]); moon(b, 88, 25, 11, NIGHT[1]);
      cloud(b, 40, 22, BLUE); cloud(b, 134, 24, BLUE, -1);
      each([[52, NIGHT[2], 6, 0.045], [60, OCHRE[0], 4, 0.06], [70, '#bc8444', 2, 0.05]], (y0, c, amp, f) => { for (let x = 5; x < W - 5; x++) { const y = Math.round(y0 + amp * Math.sin(x * f + y0 * 2)); b.r(x, y, 1, H - y, c).p(x, y, lit(c, 0.35)); } });
      b.ell(88, 92, 80, 15, RED[0]).ell(88, 91, 78, 13.6, OCHRE[1]).ell(88, 91, 76, 12.6, RED[1]); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; b.r(Math.round(88 + Math.cos(a) * 70), Math.round(91 + Math.sin(a) * 11), 2, 1, OCHRE[2]); }
      const crowd = [[18, 82, GREEN, { hat: WHITE, look: 1 }], [33, 78, OCHRE, { hat: RED, look: 1, arm: 'up' }], [48, 80, BLUE, { hair: 'long', look: 1 }], [128, 80, RED, { hair: 'bun', look: -1 }], [143, 78, GREEN, { hat: OCHRE, look: -1, arm: 'up' }], [158, 82, BLUE, { hat: WHITE, look: -1 }]];
      each(crowd, (x, y, robe, o) => person(b, x, y, Object.assign({ robe }, o)));
      b.ell(88, 78, 27, 15, 'rgba(255,196,96,.34)');
      b.ell(88, 80, 17, 10, CLAY[0]).ell(86, 78, 15, 9, CLAY[2]).ell(82, 75, 8, 5, CLAY[3]).ell(88, 82, 7, 6, INK).r(81, 82, 15, 6, INK).ell(88, 84, 5, 4, RED[1]).ell(88, 85, 3, 3, OCHRE[2]);                   // 炉子
      b.ell(88, 66, 21, 5, INK); for (let k = 0; k < 4; k++) b.ell(88, 64.6 - k * 3, 20 - k, 4.4, k % 2 ? RED[0] : OCHRE[0]).ell(88, 63.6 - k * 3, 20 - k, 4, k % 2 ? RED[1] : OCHRE[1]);                              // 一层饼一层肉
      b.ell(86, 53.4, 14, 2.8, OCHRE[2]); for (let i = 0; i < 16; i++) b.p(74 + i * 2 - (i % 3), 53 + (i % 3) - 1, i % 2 ? OCHRE[0] : WHITE[2]);
      each([[78, 46], [89, 43], [98, 47]], (x, y) => band(b, [[x, y + 4], [x + 2, y], [x, y - 4]], 0.7, [WHITE[0], WHITE[2]]));
      person(b, 76, 103, { robe: BLUE, sash: OCHRE, hair: 'bun', look: 1, sit: true, arm: 'hold' }); person(b, 100, 103, { robe: RED, sash: WHITE, hat: WHITE, look: -1, sit: true, arm: 'hold' }); cake(b, 84, 98, 3.4); cake(b, 93, 98, 3.4);      // 一人半张
      person(b, 40, 103, { robe: WHITE, sash: RED, hair: 'long', look: 1, sit: true, arm: 'hold' }); band(b, [[42, 97], [50, 91]], 1, OCHRE); b.ell(43, 98, 3.4, 2.8, OCHRE[1]).p(43, 98, INK);                          // 弹琴的
      person(b, 136, 103, { robe: OCHRE, sash: RED, hat: GREEN, look: -1, sit: true }); person(b, 20, 104, { robe: RED, sash: OCHRE, hair: 'bun', look: 1, sit: true }); person(b, 156, 104, { robe: GREEN, sash: OCHRE, hair: 'bald', look: -1, sit: true });
    },
  ];
  /** 第 w 面墙完完整整的样子。 */
  A.wall = (w) => memo('wall:' + w, () => { const b = Px.brush(W, H); SCENE[w](b); aged(b, 40 + w * 9); return b.c; });

  // ---------- 掉了的那几块 ----------
  /** 十二块碎片在墙上的正中 [x, y, 半宽, 半高]，四块一面，次序跟 G.Grotto 的一样。 */
  A.HOLES = [
    [52, 34, 17, 15], [138, 58, 15, 18], [30, 86, 16, 16], [106, 32, 17, 13],
    [92, 72, 16, 18], [22, 76, 15, 17], [88, 19, 18, 11], [134, 74, 15, 16],
    [88, 26, 18, 14], [88, 58, 21, 13], [88, 95, 20, 12], [40, 74, 17, 15],
  ];
  /** (x, y) 在不在第 i 块里头；边上毛毛糙糙的。 */
  function inside(i, x, y) {
    const [cx, cy, rx, ry] = A.HOLES[i], u = (x - cx) / rx, v = (y - cy) / ry, a = Math.atan2(v, u);
    return u * u + v * v < Math.pow(0.86 + 0.1 * Math.sin(a * 3 + i * 1.7) + 0.09 * Math.sin(a * 5 + i * 2.9), 2) + (G.hash2(x >> 1, y >> 1) - 0.5) * 0.08;
  }
  const w4 = (i) => Math.floor(i / 4);
  /** 第 i 块碎片，正中就是它在墙上的正中；底下露出一道墙皮的厚。 */
  A.piece = (i) => memo('piece:' + i, () => {
    const [cx, cy, rx, ry] = A.HOLES[i], w = rx * 2 + 8, h = ry * 2 + 10, b = Px.brush(w, h), src = A.wall(w4(i)).getContext('2d').getImageData(0, 0, W, H).data, x0 = cx - rx - 4, y0 = cy - ry - 4;
    const on = (x, y) => inside(i, x + x0, y + y0);
    b.put(Px.gen(w, h, (x, y) => { if (on(x, y)) { const k = ((y + y0) * W + x + x0) * 4; return [src[k], src[k + 1], src[k + 2], 255]; } return on(x, y - 1) || on(x, y - 2) ? C.hex2rgb(on(x, y - 1) ? CLAY[1] : CLAY[0]) : null; }), 0, 0);
    return out(b);
  });
  /** 第 w 面墙眼下的样子：placed(i) 说第 i 块嵌上了没有，没嵌的露着底下的泥。 */
  A.torn = (w, placed) => {
    const b = Px.brush(W, H), holes = [0, 1, 2, 3].map((k) => w * 4 + k).filter((i) => !placed(i)), mud = ['#6f4a34', '#8f6444', '#a87c56', '#d6b084'].map(C.hex2rgb);
    b.put(A.wall(w), 0, 0);
    if (holes.length) b.put(Px.gen(W, H, (x, y) => {
      const i = holes.find((q) => Math.abs(x - A.HOLES[q][0]) < 30 && inside(q, x, y));
      if (i == null) return null;
      if (!inside(i, x - 1, y - 2)) return mud[0];                                                                                          // 坑边上的影子
      return !inside(i, x + 1, y + 1) ? mud[3] : mud[(y + (G.hash2(x >> 2, 9) * 3 | 0)) % 7 === 0 || G.hash2(x, y) < 0.12 ? 1 : 2];
    }), 0, 0);
    return b.c;
  };

  // ---------- 送的四样 ----------
  const nail = (b, x) => b.r(x, 0, 1, 2, '#6a5a4a').p(x, 0, '#c9c4d0');
  G.DecorArt.add({
    sandjar: [13, 19, (b) => {
      b.ell(6.5, 17, 6, 2, '#6aa0a8').r(1, 5, 11, 12, '#d4eef0').ell(6.5, 5, 5.5, 2, '#d4eef0');
      each([[6, '#d8503e'], [8, '#f2c84a'], [10, '#5fae5a'], [12, '#f2ece0'], [14, '#3f3a52']], (y, c) => { for (let x = 1; x < 12; x++) { const up = Math.round(Math.sin(x * 0.7 + y) * 0.9); b.r(x, y + up, 1, 17 - y - up, c).p(x, y + up, lit(c, 0.35)); } });
      b.ell(6.5, 17, 5, 1.4, '#3f3a52').r(1, 5, 1, 12, 'rgba(255,255,255,.7)').r(2, 6, 1, 6, 'rgba(255,255,255,.35)').r(11, 5, 1, 12, 'rgba(60,90,110,.35)').ell(6.5, 4, 4.6, 1.5, '#a8d0d4').r(4, 0, 5, 4, WOOD).r(4, 0, 5, 1, WOODL).r(8, 1, 1, 3, WOODD);
    }],
    moonrug: [48, 30, (b) => {
      for (let y = 1; y < 30; y += 2) b.r(0, y, 3, 1, '#f4e6c4').r(45, y, 3, 1, '#f4e6c4');
      b.r(3, 0, 42, 30, '#a83a34').r(4, 1, 40, 28, '#f0b83c').r(5, 2, 38, 26, '#a83a34').r(8, 5, 32, 20, '#f0b83c').r(9, 6, 30, 18, '#2f4a86');
      for (let x = 7; x < 42; x += 5) b.r(x, 3, 2, 1, '#fff3dc').r(x, 26, 2, 1, '#fff3dc'); for (let y = 7; y < 24; y += 4) b.r(6, y, 1, 2, '#fff3dc').r(41, y, 1, 2, '#fff3dc');
      b.ell(24, 15, 7.4, 7.4, '#ffe9a8').ell(23, 14.4, 5, 6, '#fff8d8').ell(27, 13, 6.4, 6.4, '#2f4a86');
      each([[12, 9], [34, 20], [35, 9], [13, 20], [30, 14]], (x, y) => b.r(x - 1, y, 3, 1, '#ffd65a').r(x, y - 1, 1, 3, '#ffd65a'));
      for (let y = 2; y < 28; y += 2) b.r(5, y, 38, 1, 'rgba(40,20,50,.07)');
    }],
    camelbell: [13, 26, (b, f) => {
      const d = [0, 1, -1][f];
      nail(b, 6); b.line(6, 2, 6 + d, 7, '#8a3a30').line(7, 2, 7 + d, 7, RED[1]).ell(6.5 + d, 7, 2, 1.6, '#9a7a3a');
      b.ell(6.5 + d, 11, 4, 4, '#b8923e').r(2 + d, 11, 9, 6, '#b8923e').r(1 + d, 16, 11, 2, '#e0bc5e').r(1 + d, 18, 11, 1, '#7a5c26').r(3 + d, 9, 1, 8, '#f4dc8c').r(4 + d, 8, 1, 3, '#f4dc8c').r(9 + d, 10, 2, 7, '#8a6a2c').r(2 + d, 13, 9, 1, '#5f9a86').p(5 + d, 12, '#5f9a86').p(8 + d, 14, '#5f9a86');
      b.ell(6.5 + d * 2, 19.6, 1.6, 1.4, '#5a4420').r(6 + d * 2, 21, 1, 5, RED[1]).r(5 + d * 3, 22, 1, 4, RED[1]).r(7 + d * 3, 22, 1, 4, RED[0]);
    }, (o, t) => (o.t < 1.6 ? 1 + (Math.floor(t * 6) % 2) : 0)],
    springview: [31, 23, (b) => {
      b.r(0, 1, 31, 22, WOODD).r(0, 1, 31, 1, WOODL).r(0, 1, 1, 22, WOODL).r(2, 3, 27, 18, '#f8ecd0').r(3, 4, 25, 16, '#2f4a86');
      for (let y = 4; y < 11; y++) b.r(3, y, 25, 1, C.mix('#2f4a86', '#d88a6a', (y - 4) / 8));
      b.ell(21, 7, 2.6, 2.6, '#fff3c0').ell(22.2, 6.2, 2.3, 2.3, C.mix('#2f4a86', '#d88a6a', 0.25)).p(8, 5, '#fff8e8').p(14, 6, '#fff8e8').p(26, 5, '#fff8e8');
      for (let x = 3; x < 28; x++) { const y = Math.round(12 - 3 * Math.exp(-Math.pow((x - 9) / 5, 2)) - 1.6 * Math.exp(-Math.pow((x - 24) / 4, 2))); b.r(x, y, 1, 20 - y, '#e2b06a').p(x, y, '#fbe2a8').r(x, y + 3, 1, 1, x > 9 && x < 20 ? '#c98f4a' : '#e2b06a'); }
      b.ell(15, 16, 8, 2.8, '#3fa8b8').ell(16, 14.6, 7, 2, '#e2b06a').r(9, 17, 5, 1, '#a8ecec').p(18, 17, '#fff3c0').p(19, 16, '#fff3c0');
      b.r(20, 10, 5, 3, RED[1]).r(19, 9, 7, 1, '#4f8a7e').r(20, 8, 5, 1, '#4f8a7e').r(22, 11, 1, 2, INK).line(8, 11, 12, 13, '#8a3a34').r(7, 9, 2, 2, '#4a3034');                                                         // 画上有个滑沙的
    }],
  });

  // ---------- 小图标 ----------
  const { bowl, steam } = I.kit;
  I.define('shard', (b) => { b.r(2, 3, 9, 8, CLAY[2]).r(4, 1, 6, 3, CLAY[2]).r(1, 5, 2, 5, CLAY[2]).r(10, 4, 3, 5, CLAY[2]).r(4, 11, 5, 1, CLAY[1]).r(2, 12, 8, 1, CLAY[0]).r(10, 9, 2, 2, CLAY[0]); b.line(2, 8, 6, 4, BLUE[1]).line(3, 9, 8, 5, BLUE[1]).line(8, 5, 11, 6, BLUE[1]).line(3, 8, 6, 5, BLUE[2]).r(7, 8, 3, 2, RED[1]).p(7, 8, RED[2]).p(5, 2, WHITE[2]).p(8, 3, OCHRE[1]); });
  I.define('oldbell', (b) => { b.r(6, 0, 2, 2, '#7a5c26').ell(7, 5, 4, 3.6, '#7a9a7c').r(3, 5, 8, 5, '#7a9a7c').r(2, 10, 10, 2, '#a8c0a0').r(2, 12, 10, 1, '#4a6a58').r(4, 4, 1, 6, '#d0e0c0').r(9, 4, 2, 6, '#5a7a64').p(6, 6, '#b8923e').p(7, 8, '#b8923e').r(6, 7, 1, 1, '#b8923e').r(6, 13, 2, 1, '#5a4420'); });
  I.define('grape', (b) => { b.line(7, 0, 8, 2, WOODD).ell(10, 2.4, 3, 1.8, '#5f9a45').p(9, 2, '#a4d05a'); each([[3, 4], [6, 4], [9, 4], [4, 7], [7, 7], [5, 10]], (x, y) => b.ell(x + 1.5, y + 1.5, 1.9, 1.9, '#5a3a86').ell(x + 1.3, y + 1.2, 1.4, 1.3, '#8a62be').p(x + 1, y, '#d8c0f4')); });
  I.define('raisin_rice', (b) => { bowl(b, '#c8703a', '#f8d880'); b.ell(7, 5, 5, 2.8, '#f8dc8c').ell(6, 4, 3, 1.4, '#fff0b8'); each([[3, 5], [6, 3], [9, 5], [7, 6]], (x, y) => b.r(x, y, 2, 1, '#5a2f4a')); each([[4, 3], [8, 3], [10, 6]], (x, y) => b.r(x, y, 2, 2, '#a8623a').p(x, y, '#d89a68')); b.r(5, 5, 2, 1, '#f08a3a').r(2, 6, 2, 1, '#f08a3a'); steam(b); });
  I.define('willow_perch', (b) => { b.line(0, 12, 13, 1, '#8a3a30').line(0, 13, 13, 2, '#b8584a'); b.ell(6.6, 7, 4.8, 2.6, '#a86a30').ell(6.2, 6.4, 4.2, 1.8, '#d89a4a').r(1, 7, 2, 4, '#a86a30').r(0, 9, 2, 3, '#8a5426'); each([[4, 5], [6, 5], [8, 5]], (x, y) => b.line(x, y, x + 1, y + 3, '#5a3424')); b.p(10, 6, INK).p(5, 8, '#e2382a').p(7, 7, '#e2382a').p(3, 7, '#f6e0a0').p(9, 8, '#f6e0a0'); });
  I.define('gulouzi', (b) => { b.ell(7, 11, 6.6, 2.6, '#8a5426').ell(7, 10, 6.6, 2.4, '#d8a048').ell(7, 8.6, 6.2, 2, '#8a3430').ell(7, 7.6, 6.2, 2, '#e0ac54').ell(7, 6.2, 5.8, 1.8, '#a8483a').ell(7, 5, 5.8, 2.2, '#e8b860').ell(6, 4.4, 3.6, 1.2, '#f8dc98'); each([[4, 5], [7, 4], [9, 5], [6, 6], [10, 4]], (x, y) => b.p(x, y, y % 2 ? '#fff6dc' : '#a86c2e')); b.p(5, 1, '#fff8e8').p(6, 0, '#fff8e8').p(9, 2, '#fff8e8').p(10, 1, '#fff8e8'); });

  /** 游记里「补好的画」：头一面补齐的墙，她站在跟前看。 */
  const mural = (b, s) => { const w = Math.max(0, [2, 0, 1].findIndex((k) => G.Grotto.whole(s, k))); b.put(A.wall([2, 0, 1][w]), -30, -14).r(0, 70, 116, 6, CLAY[0]).r(0, 70, 116, 1, CLAY[1]); return b.put(G.Sprites.char(G.Sprites.her(s)).up[0], 50, 50).c; };

  G.TownArt.add('sand', { cards: { mural }, gallery: () => [0, 1, 2].map((w) => ['墙 ' + G.Grotto.WALLS[w].name, A.wall(w), 'sand']).concat([['掉了四块的墙', A.torn(0, () => false), 'sand']], A.HOLES.map((_, i) => ['碎片', A.piece(i), 'sand'])) });
})(globalThis.G = globalThis.G || {});
