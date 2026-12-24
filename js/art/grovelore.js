// 支线「还礼」的四幅画：地头一包茶籽、茶山上那个背影、九个罐子、三个杯子，还有中秋回家路上的一站。
// 画法和零件见 art/scenery.js，台词在 story/grovelore.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, A = G.TownArt, { q4, cane, each, sway } = G.GroveArt;
  const { still, part, fade, ridge, stars, moon, mist, night, hop, bank, treeAt, stand, lay, ease, out, cast, since, indoors } = G.Scenery.kit;
  const { hash2, clamp, lerp } = G, { lit, dim, mix } = C, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', LINE = PAL.line, INK = '#4a3440', RED = '#c23a34';
  const HER = G.Story.HER, OLD = '老周', QING = '采茶的青姑', { look, put } = cast((n) => (n === OLD ? S.OLD_ZHOU : A.LOOKS.qinggu));
  /** 说到那句以后，secs 秒里从 0 长到 1。 */
  const grow = (v, name, secs) => { const t = since(v, name); return t < 0 ? 0 : ease(t / (secs || 0.6)); };
  const season = (v) => G.Year.look(v.s) || 'autumn', dot = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  /** 坐着的人，脸朝 dir。 */
  const seated = (who, dir) => part(`grove:sit:${JSON.stringify(who)}:${dir}`, () => {
    const from = S.char(who), b = Px.brush(18, 25), cloth = who.pantsColor || PAL.pants[who.pants % PAL.pants.length];
    b.g.drawImage(from.down[0], 0, 14, 16, 6, 1, 14, 16, 6);
    b.r(3, 19, 12, 5, LINE).r(4, 19, 10, 3, cloth).r(4, 22, 4, 2, dim(cloth, 0.25)).r(10, 22, 4, 2, dim(cloth, 0.25));
    b.g.drawImage(from[dir][0], 0, 0, 16, 15, 1, 0, 16, 15);
    return b.c;
  });
  const sit = (g, v, n, dir, x, y) => { dot(g, x - 8, y - 1, 16, 2, PAL.shadow); g.drawImage(seated(look(v, n), dir), Math.round(x) - 9, Math.round(y) - 24 - hop(v, n)); };

  // ---------- 字 ----------
  /** 一行看着像字的笔画，n 个字，竖着往下写（row 是横着写）。 */
  const scrawl = (b, x, y, n, seed, col, row) => { for (let i = 0; i < n; i++) { const a = x + (row ? i * 5 : 0), c = y + (row ? 0 : i * 5), k = hash2(i, seed); b.r(a, c, 4, 1, col).r(a + (k > 0.5 ? 1 : 2), c, 1, 4, col).r(a + (k > 0.7 ? 0 : 1), c + (k > 0.3 ? 3 : 2), 3, 1, col); } };
  const DONE = [['.#..######', '..#....#..', '......##..', '###..#.##.', '..#.#..#.#', '..#....#..', '..#....#..', '..#....#..', '.#.##.....', '#....#####'], ['....#.....', '....#.....', '....#.....', '....#####.', '....#.....', '....#.....', '....#.....', '....#.....', '....#.....', '##########'], ['.########.', '.......#..', '......#...', '.....#....', '....##....', '.....#....', '.....#....', '.....#....', '...#.#....', '....##....']];
  const wrote = () => part('grove:wrote', () => { const b = Px.brush(34, 10); DONE.forEach((m, i) => b.put(Px.map(m, { '#': RED }), i * 12, 0)); return b.c; });
  /** 一到九，写在 n 见方的格子里。 */
  const NUM = [[[0, 0.5, 1, 0.5]], [[0.2, 0.2, 0.8, 0.2], [0, 0.9, 1, 0.9]], [[0.1, 0, 0.9, 0], [0.2, 0.5, 0.8, 0.5], [0, 1, 1, 1]], [[0, 0, 1, 0], [0, 0, 0, 1], [1, 0, 1, 1], [0, 1, 1, 1], [0.35, 0, 0.3, 0.6], [0.7, 0, 0.7, 0.6]], [[0.1, 0, 0.9, 0], [0.45, 0, 0.35, 1], [0.1, 0.5, 0.8, 0.5], [0.8, 0.5, 0.75, 1], [0, 1, 1, 1]], [[0.5, 0, 0.55, 0.15], [0, 0.4, 1, 0.4], [0.35, 0.6, 0, 1], [0.62, 0.6, 1, 1]], [[0, 0.5, 1, 0.3], [0.45, 0, 0.45, 1], [0.45, 1, 1, 1], [1, 1, 1, 0.8]], [[0.35, 0.1, 0, 1], [0.6, 0, 1, 1]], [[0.4, 0, 0.35, 0.6], [0.35, 0.6, 0, 1], [0, 0.35, 0.75, 0.3], [0.75, 0.3, 0.75, 1], [0.75, 1, 1, 0.9]]];
  const num = (b, i, x, y, n, col) => each(NUM[i], (a, c, d, e) => b.line(Math.round(x + a * n), Math.round(y + c * n), Math.round(x + d * n), Math.round(y + e * n), col));

  // ---------- 东西 ----------
  /** 油纸包，扎着一道线。big 是凑到跟前看：纸里鼓着一颗一颗的籽。 */
  const packet = (big) => part('grove:packet:' + big, () => {
    if (!big) { const b = Px.brush(13, 10); b.r(0, 1, 13, 9, '#d6ac5c').r(0, 1, 13, 1, '#f2d898').r(0, 9, 13, 1, '#a47a3c').r(6, 1, 1, 9, '#fff3d4').r(0, 5, 13, 1, '#fff3d4').r(5, 0, 3, 2, '#fff3d4'); return out(b); }
    const b = Px.brush(66, 48);
    b.put(Px.gen(66, 46, (x, y) => { const n = sway(x, 9, y >> 3) * 0.5 + sway(y, 7, x >> 4) * 0.5; return x + y < 5 || 65 - x + 45 - y < 5 ? null : C.hex2rgb(n > 0.68 ? '#eccb88' : n < 0.3 ? '#c69a4c' : '#dcb466'); }), 0, 2);
    for (let i = 0; i < 15; i++) { const x = 8 + (i % 5) * 12 + hash2(i, 401) * 5, y = 11 + Math.floor(i / 5) * 13 + hash2(i, 402) * 4; b.ell(x, y + 1, 4.4, 3.6, '#bd9046').ell(x - 0.6, y, 3, 2.2, '#f2d898'); }
    b.line(0, 3, 22, 24, '#b58a44').line(65, 3, 43, 24, '#b58a44').line(0, 47, 22, 26, '#b58a44').line(65, 46, 43, 25, '#b58a44').r(2, 2, 62, 1, '#f8e4b0').r(2, 47, 62, 1, '#96702f').r(1, 5, 1, 41, '#f8e4b0').r(64, 5, 1, 41, '#a47a3c');
    b.r(0, 13, 66, 2, '#fff6dc').r(0, 14, 66, 1, '#cbb388').r(12, 2, 2, 46, '#fff6dc').r(13, 2, 1, 46, '#cbb388').ell(13, 13.6, 3, 3, '#fff6dc').line(13, 14, 5, 22, '#fff6dc').line(13, 14, 19, 23, '#fff6dc');
    return out(b);
  });
  /** 纸包上那两行字：「茶山的姐姐给的。还没还礼。」 */
  const words = () => part('grove:words', () => { const b = Px.brush(20, 38); scrawl(b, 14, 0, 7, 411, INK); scrawl(b, 4, 6, 4, 413, INK); return b.c; });
  /** 农事本最后一页：一盏灯、一坛酱、一包籽，想了三样，划掉了三样。 */
  const page = () => part('grove:page', () => {
    const b = Px.brush(94, 62);
    b.r(1, 3, 92, 58, '#7a4f34').r(1, 3, 92, 1, '#b07c50').r(3, 1, 43, 57, '#e6d4a4').r(48, 1, 43, 57, '#f6eac8').r(3, 57, 43, 2, '#cdb885').r(48, 57, 43, 2, '#d8c698').r(45, 1, 4, 58, '#b49460').r(47, 1, 1, 58, '#8a6a44');
    for (let i = 0; i < 40; i++) b.p(4 + hash2(i, 421) * 86, 2 + hash2(i, 422) * 54, '#d6bf8c');
    scrawl(b, 7, 6, 5, 423, '#8a7058', true); b.ell(14, 26, 6, 7, '#b0503c').ell(12, 24, 2, 3, '#d8806a').line(14, 19, 10, 13, '#6f8a48').line(14, 19, 15, 12, '#6f8a48').line(14, 19, 19, 14, '#6f8a48').line(14, 33, 14, 37, '#b0503c');      // 前一页画着个红萝卜
    scrawl(b, 26, 18, 3, 424, '#8a7058', true); scrawl(b, 26, 25, 3, 425, '#8a7058', true); scrawl(b, 7, 42, 7, 426, '#8a7058', true); scrawl(b, 7, 49, 5, 427, '#8a7058', true);
    scrawl(b, 52, 4, 2, 428, INK, true); b.r(63, 5, 1, 1, INK).r(63, 7, 1, 1, INK);
    b.ell(56, 16, 3.4, 3.4, '#d0564a').r(54, 11, 5, 1, INK).r(54, 20, 5, 1, INK).r(56, 10, 1, 1, INK);
    b.ell(56, 28, 4, 3.6, '#96704c').r(54, 23, 5, 2, RED);
    b.r(52, 34, 9, 7, '#c99c50').r(56, 34, 1, 7, '#fff3d4').r(52, 37, 9, 1, '#fff3d4');
    [16, 27, 37].forEach((y, i) => { scrawl(b, 65, y - 2, 4 - i % 2, 430 + i, INK, true); b.line(51, y + 2, 87, y - 2, RED).line(51, y + 3, 87, y - 1, RED); });
    return out(b);
  });
  /** 摊开的农事本凑到跟前，周围暗下去；k 多近，ink 是「还上了」写出来几成。 */
  function open(g, W, H, k, ink) {
    if (!k) return;
    const c = page(), x = Math.round((W - c.width) / 2), y = Math.round(lay(W, H).gy - 74 + (1 - k) * 14);
    g.globalAlpha = k * 0.5; dot(g, 0, 0, W, H, '#1c1424');
    g.globalAlpha = k; g.drawImage(c, x, y);
    if (ink) { const n = Math.round(34 * ink); g.drawImage(wrote(), 0, 0, n, 10, x + 54, y + 46, n, 10); }
    g.globalAlpha = 1;
  }
  const blade = () => part('grove:blade', () => { const b = Px.brush(40, 12); b.r(11, 2, 27, 7, '#aab0c2').r(11, 2, 27, 1, '#727890').r(33, 1, 6, 10, '#aab0c2').r(37, 9, 2, 2, '#f6f8ff').r(11, 8, 25, 1, '#f6f8ff').r(14, 4, 16, 1, '#ccd2e0').r(0, 3, 11, 5, WOOD).r(0, 3, 11, 1, PALE).r(9, 2, 2, 7, '#6a5a50').r(2, 3, 1, 5, WOODD).r(5, 3, 1, 5, WOODD); return out(b); });
  const bench = () => part('grove:bench', () => { const b = Px.brush(42, 15); b.r(0, 5, 42, 4, WOODL).r(0, 5, 42, 1, PALE).r(0, 8, 42, 1, WOODD).r(4, 9, 4, 6, WOOD).r(34, 9, 4, 6, WOOD).r(10, 1, 22, 5, '#7f8794').r(10, 1, 22, 1, '#d4e2ea').r(10, 2, 22, 1, '#a8b4c0'); return out(b); });
  /** 第 i 年那罐茶：贴的字一年比一年大。red 是封着口。 */
  const jar = (i, shut) => part(`grove:jar:${i}:${shut}`, () => {
    const b = Px.brush(18, 24), c = ['#7f9f8c', '#8fae98', '#a0b8a4'][i % 3], n = 2 + i, w = n + 3 + (i > 5 ? 1 : 0);
    for (let y = 4; y < 24; y++) { const k = Math.round(9 - Math.pow(Math.abs(y - 13) / 11, 2.6) * 3); b.r(9 - k, y, k * 2, 1, c).r(9 - k, y, 2, 1, lit(c, 0.4)).r(9 + k - 3, y, 3, 1, dim(c, 0.2)); }
    b.r(4, 2, 10, 3, shut ? RED : dim(c, 0.5)); if (shut) b.r(3, 3, 12, 2, RED).r(4, 1, 10, 1, '#ee8068').r(3, 5, 12, 1, '#fff3d4');
    b.r(9 - (w >> 1), 14 - (w >> 1), w, w, '#fff6dc').r(9 - (w >> 1), 14 + w - (w >> 1) - 1, w, 1, '#d8c69c'); num(b, i, 9 - (w >> 1) + 1 + (i > 5 ? 1 : 0), 14 - (w >> 1) + 1, n - 1 + (i > 7 ? -1 : 0), INK);
    return out(b);
  });
  const cup = (full) => part('grove:cup:' + full, () => { const b = Px.brush(9, 7); b.r(0, 0, 9, 3, '#eef6f0').r(0, 0, 9, 1, '#ffffff').r(1, 3, 7, 2, '#cfe0d4').r(3, 5, 3, 1, '#a8c0b2'); if (full) b.r(1, 1, 7, 1, '#b4c848'); return out(b); });
  /** 还的那样东西：lamp 一盏灯、paste 一坛豆子酱、seeds 一包籽；on 是点上了、揭开了、拨开了。 */
  const GIFT = {
    lamp: () => Px.scale(X.lamp(), 2),
    paste: (on) => { const b = Px.brush(20, 20); A.kit.jar(b, 10, 19, 8.6, '#8a5a40'); b.r(4, 2, 12, 3, on ? '#5a3428' : RED); if (on) b.r(5, 3, 10, 1, '#c8803a'); else b.r(3, 4, 14, 2, RED).r(5, 1, 10, 1, '#ee8068'); b.r(7, 9, 6, 6, '#fff3dc').r(8, 10, 4, 1, INK).r(9, 11, 1, 3, INK).r(8, 13, 4, 1, INK); return out(b); },
    seeds: (on) => { if (!on) return packet(false); const b = Px.brush(30, 11); b.r(0, 3, 30, 7, '#e2bd74').r(0, 3, 30, 1, '#f8e4b0').r(0, 9, 30, 1, '#a47a3c'); for (let i = 0; i < 34; i++) b.r(3 + hash2(i, 441) * 23, 4 + hash2(i, 442) * 4, 2, 1, ['#7a5a3a', '#e8e0b0', '#a8503c'][i % 3]); return out(b); },
  };
  const gift = (id, on) => part(`grove:gift:${id}:${on}`, () => GIFT[id](on));

  // ---------- 她的地头 ----------
  const GROWN = { spring: ['greens', 'bean'], summer: ['tomato', 'cuke'], autumn: ['radish', 'napa'], snow: ['napa', 'greens'] };
  const plot = (W, H, at) => still('grove:plot:' + at, W, H, (b) => {
    const { gy } = lay(W, H), far = Math.round(H * 0.3), grass = { spring: '#79b253', summer: '#5fa14a', autumn: '#a39a4e', snow: '#dfe9f2' }[at], path = '#b98952';
    fade(b, 0, far + 2, ['#6fb2dc', '#9ccbe2', '#d4e2dc', '#f6e2b4']); each([[0.18, 0.4, 9], [0.76, 0.3, 11]], (x, y, r) => A.kit.puff(b, W * x, far * y, r, '#fffaf0', '#f0dcc0'));
    ridge(b, far + 3, far * 0.42, '#a8b8a8', 2.2, far + 6); for (let i = 0, x = -4; x < W + 16; x += 19, i++) treeAt(b, i % 4 === 1 ? 2 : i % 2, at, x, far + 5 - (i % 2) * 3);
    bank(b, 0, W, far + 4, H, grass);
    for (let r = 0, y = far + 21; y < gy - 1; r++, y += 15) {
      b.r(0, y - 5, W, 8, '#cfae7c').r(0, y - 5, W, 1, '#ead2a4').r(0, y + 2, W, 2, '#8f6a48');
      for (let i = 0; i < W / 15; i++) { const c = G.FarmArt.crop(GROWN[at][r % 2], 4, i & 1); b.put(c, i * 15 - 4 + (r % 2) * 6, y - c.height + 1); }
    }
    b.r(0, gy, W, 14, path).r(0, gy - 1, W, 1, lit(path, 0.3)).r(0, gy + 14, W, 1, dim(path, 0.3)); for (let i = 0; i < W / 3; i++) b.p(hash2(i, 77) * W, gy + 2 + hash2(i, 78) * 11, dim(path, 0.18));
    return b.c;
  });

  // ---------- 茶山 ----------
  /** 一道茶树：y(x) 是根，h 多高，cell 是一蓬多宽。 */
  function hedge(b, y, h, cell, q, seed, warm) {
    const [ga, dk, md, lt, tip] = q.tea.map((c) => mix(c, q.haze, warm));
    for (let x = 0; x < b.w; x++) {
      const base = Math.round(y(x)), k = Math.pow(Math.abs(Math.sin((x / cell + hash2(seed, 5)) * Math.PI)), 0.5), n = Math.round(h * (0.66 + 0.34 * k) + sway(x, 3, seed) * 1.6);
      b.r(x, base - n, 1, n + 2, dk).r(x, base - n, 1, Math.ceil(n * 0.55), md).r(x, base - n, 1, Math.ceil(n * 0.24), lt).p(x, base - n, tip).r(x, base, 1, 2, ga).r(x, base + 2, 1, 2, mix(q.soil[1], q.haze, warm)).r(x, base + 4, 1, b.h, ga);
      if (hash2(x, seed) > 0.6) b.p(x, base - n + 2 + hash2(x, seed + 1) * (n - 2), hash2(x, seed + 2) > 0.5 ? dk : lt);
    }
  }
  const hills = (W, H, at) => still('grove:hills:' + at, W, H, (b) => {
    const { gy, hz } = lay(W, H), q = q4(at), top = Math.round(hz * 0.62);
    fade(b, 0, top + 6, q.sky); ridge(b, top, top * 0.5, q.hill[0], 1.2, top + 12); ridge(b, top + 6, top * 0.34, q.hill[1], 3.7, top + 20); ridge(b, top + 12, top * 0.22, q.hill[2], 5.6, H);
    for (let i = 0; i < 7; i++) { const k = i / 6, y0 = lerp(top + 13, gy + 1, Math.pow(k, 1.25)); hedge(b, (x) => y0 + (1 - k * 0.8) * 7 * Math.sin(x * 0.028 + i * 0.9 + 0.6), 4 + 13 * k, 7 + 13 * k, q, 451 + i, 0.4 * (1 - k)); }
    b.r(0, gy + 3, W, H, q.soil[1]).r(0, gy + 3, W, 1, q.soil[2]); for (let i = 0; i < W; i++) b.r(hash2(i, 461) * W, gy + 5 + hash2(i, 462) * 24, 2, 1, i % 2 ? q.soil[0] : q.soil[2]);
    hedge(b, (x) => gy + 42 + 3 * Math.sin(x * 0.03), 15, 24, { ...q, soil: [0, q.tea[0]] }, 471, 0);
    return b.c;
  });
  const creel = () => part('grove:creel', () => { const b = Px.brush(18, 19); for (let y = 4; y < 19; y++) { const k = Math.round(9 - (y - 4) * 0.2); for (let x = -k; x < k; x++) b.p(9 + x, y, ((x + 20 >> 1) + (y >> 1)) % 2 ? '#c6a656' : x > k * 0.4 ? '#94743a' : '#e4cc84'); } return out(b.ell(9, 4, 9, 3.4, '#f8ecbc').ell(9, 4, 7.4, 2.4, '#4a3428')); });

  const PICS = {
    /** 地头。先是抖那本农事本，掉出一包东西；words 凑近了看上头的字；knife 老周磨了一下午的刀。 */
    groveseed(g, W, H, v) {
      const { gy } = lay(W, H), cx = W >> 1, t = v.t, near = v.i < 3 ? grow(v, 'words', 0.7) : v.i === 3 ? 1 - ease(v.lt / 0.5) : 0, late = grow(v, 'knife', 2.4), hx = cx - 26, ox = cx + 28 - (v.i > 3 && v.mem.knife == null ? 9 * (v.i > 4 ? 1 : ease(v.lt / 0.7)) : 0), y = gy + 10, fall = clamp((t - 0.9) * 2.4, 0, 1);
      g.drawImage(plot(W, H, season(v)), 0, 0);
      put(g, v, HER, 'right', hx, y);
      const rub = late > 0.2 ? 3 * Math.sin(t * 7) : 0;
      put(g, v, OLD, 'left', ox + (rub > 1 ? -1 : 0), y - (v.mem.knife == null ? 0 : 2));
      if (v.i > 2 && !near) g.drawImage(packet(false), hx + 3, y - 11);
      else if (near < 0.5) {
        const shake = t < 1.6 ? Math.round(Math.sin(t * 26) * 1.4) : 0;
        g.drawImage(part('grove:book', () => { const b = Px.brush(15, 11); b.r(0, 1, 15, 10, '#7a4f34').r(1, 0, 13, 9, '#f0e2b8').r(7, 0, 1, 9, '#b49460').r(2, 2, 4, 1, '#a08a68').r(2, 4, 4, 1, '#a08a68').r(9, 2, 4, 1, '#a08a68').r(9, 5, 3, 1, '#a08a68'); return out(b); }), hx + 5 + shake, y - 20);
        if (t < 2) for (let i = 0; i < 7; i++) { const k = (t * 1.6 + i / 7) % 1; g.globalAlpha = 1 - k; dot(g, hx + 7 + hash2(i, 5) * 12, y - 6 + k * 9, 1, 1, '#8f6a48'); } g.globalAlpha = 1;
        if (fall) g.drawImage(packet(false), hx + 8 + Math.round(fall * 5), y - 12 + Math.round(fall * fall * 6) - (fall >= 1 && t < 1.42 ? 1 : 0));
      }
      if (v.mem.knife != null) {
        stand(g, bench(), ox - 6, y + 6);
        g.drawImage(blade(), Math.round(ox - 30 + rub), y - 14);
        if (late > 0.2) for (let i = 0; i < 5; i++) { const k = (t * 2.2 + i / 5) % 1; g.globalAlpha = 1 - k; dot(g, ox - 14 + i * 4 + rub, y - 8 - Math.sin(k * 3) * 6, 1, 1, i % 2 ? '#ffffff' : '#ffe9a8'); }
        g.globalAlpha = 1;
        night(g, W, H, 0.34 * late, [{ x: W * 0.86, y: H * 0.26, r: 46 * late, a: 0.62 }, { x: ox - 6, y: y - 10, r: 54, a: 0.3 * late }, { x: hx, y: y - 10, r: 34, a: 0.16 * late }]);
        g.globalAlpha = 0.16 * late; dot(g, 0, 0, W, H, '#ff9a4a'); g.globalAlpha = 1;
      }
      if (near) {
        const c = packet(true), w = words(), x = Math.round(cx - c.width / 2), py = Math.round(gy - 66 + (1 - near) * 40 + Math.sin(t * 1.6));
        g.globalAlpha = 0.34 * near; dot(g, 0, 0, W, H, '#2a1c28'); for (const [r, a] of [[52, 0.2], [42, 0.3]]) { g.globalAlpha = a * near; g.drawImage(part('grove:halo:' + r, () => Px.brush(r * 2, r * 2).ell(r, r, r, r * 0.8, '#ffe7a4').c), cx - r, py + 25 - r); }
        g.globalAlpha = near; g.drawImage(c, x, py);
        const n = Math.round(w.height * clamp((since(v, 'words') - 0.5) / 1.4, 0, 1)); if (n) g.drawImage(w, 0, 0, w.width, n, x + 34, py + 7, w.width, n);
        g.globalAlpha = 1;
      }
    },

    /** 茶山上。pick 转过身去接着采，手很快；fall 一点风也没有，嫩叶子在脚边落了一圈。 */
    grovepick(g, W, H, v) {
      const { gy, hz } = lay(W, H), cx = W >> 1, t = v.t, wind = v.mem.fall == null ? t : v.mem.fall, q = q4(season(v)), at = since(v, 'pick'), x = cx - 14, y = gy + 13;
      g.drawImage(hills(W, H, season(v)), 0, 0);
      mist(g, W, Math.round(hz * 0.6) + 8, wind, '#ffffff', 0.62); mist(g, W, hz + 8, wind * 0.7 + 20, '#ffffff', 0.34);
      stand(g, creel(), x - 24, y + 3);
      put(g, v, QING, at < 0 ? 'right' : 'up', x, y);
      if (at < 0) g.drawImage(packet(false), x + 4, y - 12);
      else {
        const f = Math.floor(t * 9) % 2, skin = '#f2c8a0';
        for (const [dx, up] of [[-8, f], [6, 1 - f]]) { dot(g, x + dx, y - 11 - up * 3, 2, 3 + up * 2, '#2f5a94'); dot(g, x + dx, y - 13 - up * 3, 2, 2, skin); }
        for (let i = 0; i < 46; i++) {                                    // 手一松就落下来，一片也没进篓子
          const k = at - 0.3 - i * 0.24; if (k < 0) break;
          const a = hash2(i, 481) * Math.PI * 2, far = 7 + hash2(i, 482) * 9, lx = x + Math.cos(a) * far, ly = y + 1 + Math.sin(a) * far * 0.36, up = Math.max(0, 15 - k * 26);
          dot(g, lx, ly - up, 2, 1, q.tea[3 + i % 2]); if (!up && i % 2) dot(g, lx + 1, ly - 1, 1, 1, q.tea[2]);
        }
      }
      put(g, v, HER, 'left', cx + 28, y + 2);
    },

    /** 茶寮后头。九个罐子，一年一个；label 光从头一年照到第九年；book 农事本翻到最后一页。 */
    grovejars(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, cx = W >> 1, cols = W > 200 ? 9 : 3, rows = 9 / cols, base = gy + 1, step = 21, half = cols * step / 2 + 5, tall = rows * 27 + 8, at = since(v, 'label'), spot = (i) => [cx + ((i % cols) - (cols - 1) / 2) * step, base - 9 - (rows - 1 - Math.floor(i / cols)) * 27];
      g.drawImage(still('grove:back', W, H, (b) => {
        indoors(b, gy, ['#a88a48', '#7f6530', '#c8aa62', '#6f5230', '#8a6c3a', '#9c7c44', '#8a6244', '#6f4c36', '#5a3f28']);
        for (let x = 4; x < W; x += 9) b.r(x, 14 + (x * 7) % 19, 4, 1, '#ddc27c').r(x, 44 + (x * 5) % 17, 4, 1, '#ddc27c');
        b.r(cx - half - 3, base - tall - 4, half * 2 + 6, tall + 6, '#5a3520').r(cx - half - 2, base - tall - 4, half * 2 + 4, 4, WOODL).r(cx - half - 2, base - tall - 4, half * 2 + 4, 1, PALE).r(cx - half, base - tall, half * 2, tall - 2, '#33231f');
        for (let r = 0; r < rows; r++) b.r(cx - half, base - 8 - r * 27, half * 2, 3, WOODL).r(cx - half, base - 6 - r * 27, half * 2, 1, WOODD);
        for (const d of [-1, 1]) { const x = d < 0 ? cx - half - 13 : cx + half + 3; b.r(x, base - tall - 1, 10, tall + 4, WOOD).r(x, base - tall - 1, 10, 1, PALE).r(x + 2, base - tall + 3, 6, tall - 5, '#a8744a').r(d < 0 ? x + 2 : x + 7, base - tall / 2, 1, 4, '#ffd65a'); }      // 两扇门，敞着
        return b.c;
      }), 0, 0);
      for (let i = 0; i < 9; i++) { const [x, y] = spot(i), lift = at >= 0 && Math.abs(at - 0.3 - i * 0.34) < 0.2 ? 2 : 0; g.drawImage(jar(i, true), Math.round(x) - 10, Math.round(y) - 25 - lift); }
      put(g, v, QING, v.who === QING || at >= 0 ? 'right' : 'up', cx - (cols > 3 ? 46 : 20), gy + 19); put(g, v, HER, at >= 0 && at < 3 ? 'up' : 'left', cx + (cols > 3 ? 30 : 22), gy + 20);
      const n = at < 0 ? -1 : (at - 0.3) / 0.34, lights = [{ x: cx, y: base - 20, r: cols > 3 ? 92 : 64, a: 0.2 }, { x: cx, y: gy + 12, r: 60, a: 0.12 }];
      if (n >= 0) { const i = Math.min(8, n), [a, b] = [spot(Math.floor(i)), spot(Math.ceil(i))], k = i % 1; lights.push({ x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k) - 12, r: 30, a: 0.6 }); }
      night(g, W, H, 0.42, lights);
      open(g, W, H, grow(v, 'book', 0.7), 0);
    },

    /** 茶寮前头，天擦黑。还的那样东西；lit 她收下了；cups 第九罐开了封，三个杯子；pour 空着的那杯也倒上；done 农事本上添了三个字。 */
    grovecups(g, W, H, v) {
      const { gy, hz } = lay(W, H), t = v.t, cx = W >> 1, id = ['lamp', 'paste', 'seeds'].find((k) => v.mem[k] != null), lit1 = grow(v, 'lit', 0.8), cups = grow(v, 'cups', 0.5), pour = grow(v, 'pour', 0.8), y = gy + 14, lights = [], rise = (x) => (gy - hz + 6) * ease((x / W - 0.5) / 0.42), hill = (k) => { const x = cx + 4 + k * W * 0.36 + 8 * Math.sin(k * 9); return [x, gy - 1 - k * (gy - hz - 10) - rise(x) * k]; };
      g.drawImage(still('grove:dusk', W, H, (b) => {
        const q = q4('summer'), cool = (c, k) => mix(c, '#2a2a5e', k), deep = { ...q, cap: null, leaf: q.leaf.map((c) => cool(c, 0.55)), culm: q.culm.map((c) => cool(c, 0.4)) }, tea = { ...q, tea: q.tea.map((c) => cool(c, 0.42)), soil: q.soil.map((c) => cool(c, 0.4)), haze: '#5a5a8e' };
        fade(b, 0, hz, ['#2a2f6a', '#4a4486', '#8a609a', '#d8869a', '#f6b88e']); stars(b, Math.round(hz * 0.4), 16); moon(b, Math.round(W * 0.24), Math.round(hz * 0.34), Math.round(clamp(W * 0.05, 6, 10)));
        ridge(b, hz - 4, hz * 0.4, '#6a5a94', 1.7, hz + 8); ridge(b, hz + 2, hz * 0.26, '#4c4a7e', 4.4, hz + 14);
        for (let i = 0; i < 5; i++) { const k = i / 4, y0 = lerp(hz + 7, gy - 1, k); hedge(b, (x) => y0 + (1 - k * 0.7) * 5 * Math.sin(x * 0.03 + i) - rise(x) * (1 - k), 5 + 8 * k, 9 + 9 * k, tea, 491 + i, 0.24 * (1 - k)); }
        for (let i = 0; i < 90; i++) { const [px, py] = hill(i / 90), w = Math.round(7 - i * 0.055); b.r(px - w / 2, py, w, 2, i % 7 ? '#a08e98' : '#8a7a8a'); }      // 上山的路
        b.r(0, gy, W, H, '#7a6a72').r(0, gy, W, 1, '#b8a0a0'); for (let i = 0; i < W / 2; i++) b.r(hash2(i, 495) * W, gy + 2 + hash2(i, 496) * 30, 3, 1, i % 2 ? '#6a5a66' : '#8a7a80');
        each([[8, 1, 9], [W - 6, 1.1, -11], [20, 0.8, 4], [W - 18, 0.86, -3]], (x, k, lean, i) => cane(b, x, gy + 5, (gy + 4) * k, lean, { thick: 3, from: 0.4, n: 20, wide: 9 }, deep, 7 + i));
        b.r(0, 0, W, 7, '#4a3a3c'); for (let x = 0; x < W; x++) b.r(x, 7, 1, 2 + hash2(x, 497) * 3, x % 3 ? '#6a5444' : '#54423a');      // 茶寮的草檐
        return b.c;
      }), 0, 0);
      const seat = part('grove:stool', () => { const b = Px.brush(16, 9); b.r(0, 0, 16, 4, WOODL).r(0, 0, 16, 1, PALE).r(2, 4, 3, 5, WOODD).r(11, 4, 3, 5, WOODD); return out(b); });
      stand(g, seat, cx + 2, y - 11);
      sit(g, v, HER, 'right', cx - 41, y + 3); sit(g, v, QING, 'left', cx + 41, y + 3);
      stand(g, part('grove:table', () => { const b = Px.brush(62, 18); b.r(0, 0, 62, 7, WOODL).r(0, 0, 62, 1, PALE).r(0, 7, 62, 2, WOODD).r(4, 9, 4, 9, WOOD).r(54, 9, 4, 9, WOOD); return out(b); }), cx, y + 8);
      const top = y - 7;
      if (id === 'lamp') {                                               // 点上了，提起来，照见上山的路
        const c = gift('lamp', 1), k = lit1, lx = lerp(cx + 6, cx + 30, k), ly = lerp(top + 2, gy - 30, k);
        if (k) lights.push({ x: lx, y: ly - 8, r: 62 * k, a: 0.46 }, ...[0.12, 0.34, 0.56, 0.78].map((q, i) => { const [x, py] = hill(q); return { x, y: py, r: (22 - i * 3) * clamp((since(v, 'lit') - 0.5 - i * 0.35) * 2, 0, 1), a: 0.34 }; }));
        if (k > 0.9) dot(g, lx, 6, 1, ly - c.height - 5, '#5a4438');
        g.drawImage(c, Math.round(lx - c.width / 2), Math.round(ly - c.height));
      } else if (id) stand(g, gift(id, lit1 > 0.3), lerp(cx, cx + (id === 'seeds' ? 15 : 20), lit1), top + 1);
      if (cups) {
        const drop = Math.round((1 - cups) * 5), put3 = [[-7, 5], [9, 5], [1, 0]];
        g.globalAlpha = cups; stand(g, jar(8, false), cx - 20, top + 1 - drop);
        put3.forEach(([dx, dy], i) => stand(g, cup(i < 2 ? pour > 0.2 : pour > 0.6), cx + dx, top + 1 + dy - drop)); g.globalAlpha = 1;
        put3.forEach(([dx, dy], i) => { for (let j = 0; j < 4; j++) { const k = (t * 0.45 + j / 4 + i * 0.3) % 1, a = (i < 2 ? pour : clamp(pour * 3 - 2, 0, 1)) * (1 - k) * Math.min(1, k * 5); if (a > 0) dot(g, cx + dx + Math.sin(k * 6 + j) * 2, top - 8 + dy - k * 17, 2, 2, `rgba(255,252,240,${(0.8 * a).toFixed(2)})`); } });
      }
      lights.push({ x: cx, y: y - 12, r: 50, a: 0.24 }, { x: W * 0.24, y: hz * 0.34, r: 26, cool: true }); if (pour) lights.push({ x: cx, y: y - 14, r: 26 * pour, a: 0.3 });
      night(g, W, H, 0.34, lights);
      open(g, W, H, grow(v, 'done', 0.6), clamp((since(v, 'done') - 0.7) / 1.5, 0, 1));
    },
  };

  G.Scenery.add(PICS, {
    /** 中秋回家路上：路边一张小桌，第十罐茶，三个杯子。 */
    grove(g, x, y, t) {
      stand(g, part('grove:stop', () => { const b = Px.brush(56, 34); b.r(2, 20, 52, 5, WOODL).r(2, 20, 52, 1, PALE).r(2, 24, 52, 1, WOODD).r(6, 25, 4, 9, WOOD).r(46, 25, 4, 9, WOOD).put(jar(0, true), 28, 0); for (const k of [6, 17, 45]) b.put(cup(true), k - 4, 13); return b.c; }), x, y);
      for (let i = 0; i < 6; i++) { const k = (t * 0.4 + i / 6) % 1; dot(g, x - 26 + [6, 17, 45][i % 3] + Math.sin(k * 6 + i) * 2, y - 24 - k * 12, 2, 2, `rgba(255,252,240,${(0.7 * (1 - k)).toFixed(2)})`); }
      return [{ x, y: y - 20, r: 48 }];
    },
  });

  // ---------- 图鉴 ----------
  const MOMENTS = [['groveseed', ''], ['groveseed', 'words', 2.4], ['groveseed', 'words knife', 2.6], ['grovepick', ''], ['grovepick', 'pick', 3], ['grovepick', 'pick fall', 6], ['grovejars', ''], ['grovejars', 'label', 2.4], ['grovejars', 'label book', 1.4], ['grovecups', 'lamp'], ['grovecups', 'lamp lit', 2.4], ['grovecups', 'paste lit cups', 1], ['grovecups', 'seeds lit cups pour', 2], ['grovecups', 'lamp lit cups pour', 2], ['grovecups', 'lamp lit cups pour done', 2.6]];
  /** 每幅画挑几个时候，画成 W × H。 */
  const album = (W, H, only) => MOMENTS.filter(([pic]) => !only || pic === only).map(([pic, names, sec]) => {
    const v = { pic, s: G.state = G.state || G.newState(), t: 0, dt: 0, i: names.includes('knife') ? 9 : 0, lt: 9, who: null, stops: [], mem: {} }, c = Px.make(W, H), g = c.getContext('2d'), draw = (dt) => { v.t += dt; v.lt += dt; G.Scenery.draw(g, W, H, v); };
    draw(1); for (const n of names.split(' ').filter(Boolean)) { v.mem[n] = v.t; draw(sec || 1); }
    return [`${pic} ${names}`, c];
  });
  A.add('grove', { gallery: () => album(236, 142) });
  G.GroveLoreArt = { album };
})(globalThis.G = globalThis.G || {});
