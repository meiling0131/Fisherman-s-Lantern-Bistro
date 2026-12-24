// 「八个结」的画：拉绳子、田埂上晃罐子、虫来了三幕；后三垄底下挖出来的三样；老周那半垄；屋里听响的罐子。
// 开了局才下载。词和规则在 story/farmknots.js，零件从 art/farmlore.js 拿。
(function (G) {
  'use strict';

  const Px = G.Px, { out } = Px, PAL = G.PAL, F = G.FarmArt, { lit, dim } = G.Color, memo = Px.memo();
  const { still, part, fade, ridge, treeAt, lay, since, stand, night, mist, pole } = G.Scenery.kit;
  const { season, GRASS, GROWN, land, beds, crops, blades, cane, sit, put, grow } = G.FarmLoreArt.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', MUD = '#8a6040', LINE = PAL.line, RED = '#d8443a', ROPE = '#e8d09a', ROPED = '#a8824a';
  const HER = G.Story.HER, HIM = G.Story.HIM, OLD = '老周', { lerp, clamp, hash2 } = G;
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 挖出来的三样：小的 14 见方，放大看的 30 见方 ----------
  const STONES = [['#8a8496', '#b8b4c4', '#e4e2ec'], ['#9a7a70', '#c8a89a', '#f0dcd0'], ['#5f7a8a', '#8fb0bc', '#d0e4e8']];
  /** 一颗石子，6 × 4。 */
  const pebble = (b, x, y, k) => { const [d, m, l] = STONES[k % 3]; b.r(x + 1, y, 4, 4, m).r(x, y + 1, 6, 2, m).r(x + 1, y + 3, 4, 1, d).r(x + 5, y + 1, 1, 2, d).r(x + 1, y, 2, 1, l).p(x + 1, y + 1, l); };
  /** 一颗带壳花生，两个肚子，9 × 5。 */
  const nut = (b, x, y) => { b.ell(x + 2, y + 2.4, 2.4, 2.4, '#a8783e').ell(x + 6.4, y + 2.4, 2.6, 2.4, '#a8783e').ell(x + 1.8, y + 2, 1.8, 1.7, '#e0b878').ell(x + 6.2, y + 2, 2, 1.7, '#e0b878'); each([[1, 1], [3, 3], [5, 1], [7, 3], [7, 1]], (u, w) => b.p(x + u, y + w, '#f8dca4')); };
  /** 小孩画的狗：两只耳朵，吐着舌头。 */
  const PUP = ['##.....##', '###...###', '#.#####.#', '..#.#.#..', '..#####..', '..##.##..', '...#r#...', '....r....'];
  const pup = (b, x, y) => PUP.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') b.p(x + i, y + j, c === 'r' ? '#ff7a6a' : '#7a3a2a'); }));
  const glyph = (b, rows, x, y, c) => rows.forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') b.p(x + i, y + j, c); }));
  const JIE = ['.....#.#..', '.....#..#.', '#########.', '.....#....', '.#..#.#.#.', '#####.##..', '.#..#..#..', '.#..#.#.#.', '#...##...#'], LE = ['#######', '....##.', '...#...', '...#...', '...#...', '...#...', '.#.#...', '..##...'];
  G.join(F.RELIC, {
    /** 铁皮盒子：封条上画着只小狗，一盒花生。 */
    box: [(b) => {
      b.r(1, 4, 12, 9, '#8aa2b2').r(1, 4, 12, 3, '#b8ccd8').r(1, 4, 12, 1, '#e4eef2').r(1, 7, 12, 1, '#54687a').r(1, 12, 12, 1, '#54687a').r(12, 5, 1, 7, '#6a8292').r(2, 10, 2, 2, '#b8693e').p(11, 8, '#b8693e');
      b.r(5, 3, 4, 10, '#f6ecd0').r(5, 3, 1, 10, '#fffaf0').p(6, 5, RED).p(7, 6, RED).r(6, 8, 2, 1, RED).p(7, 10, RED).ell(11, 3, 2, 1.4, '#e0b878').p(10, 2, '#f8dca4');
    }, (b) => {
      b.r(3, 1, 24, 12, '#6f8898').r(4, 2, 22, 10, '#a8bfcc').r(4, 2, 22, 1, '#dbe8ee').r(8, 1, 14, 11, '#fbf2da').r(8, 1, 14, 1, '#ffffff'); pup(b, 10, 3);
      b.r(1, 14, 28, 15, '#8aa2b2').r(1, 14, 28, 1, '#e4eef2').r(2, 15, 26, 3, '#3a4654').r(1, 18, 28, 1, '#c4d6e0').r(1, 28, 28, 1, '#54687a').r(28, 15, 1, 13, '#5f7688').r(1, 15, 1, 13, '#c4d6e0');
      each([[3, 13], [11, 12], [19, 13], [7, 15], [16, 15]], (x, y) => nut(b, x, y));
      b.r(1, 19, 28, 9, '#8aa2b2').r(1, 19, 28, 1, '#c4d6e0').r(1, 27, 28, 1, '#6a8292').r(4, 22, 1, 1, '#e4eef2').r(25, 22, 1, 1, '#e4eef2').r(28, 19, 1, 9, '#5f7688');
      b.r(11, 19, 8, 7, '#fbf2da').r(11, 26, 2, 1, '#fbf2da').r(15, 26, 3, 1, '#fbf2da').r(12, 21, 5, 1, RED).r(13, 23, 4, 1, RED);      // 撕开的那半截封条
      b.r(3, 25, 3, 2, '#b8693e').r(23, 20, 3, 1, '#b8693e').r(1, 27, 4, 2, MUD).r(24, 27, 5, 2, MUD);
    }],
    /** 烟袋锅：竹杆，铜锅，玉嘴，坠着个红穗子。 */
    pipe: [(b) => {
      b.r(1, 8, 12, 6, '#d8b878').r(1, 8, 12, 1, '#f0d8a0').r(12, 9, 1, 5, '#b08a4c').line(1, 10, 9, 4, '#7a5230').line(1, 9, 9, 3, '#d8b070').r(0, 9, 2, 2, '#7fc8a8').p(0, 9, '#c8f0dc');
      b.r(9, 1, 4, 4, '#c88a2e').r(9, 1, 4, 1, '#5a3a1e').r(9, 2, 1, 3, '#ffe08a').r(10, 5, 2, 1, '#8a5a1e').line(5, 7, 5, 10, RED).r(4, 10, 3, 2, RED).p(4, 10, '#ff8a6a');
    }, (b) => {
      b.r(1, 10, 28, 19, '#c89a58').r(2, 11, 26, 17, '#e4c488').line(2, 11, 14, 20, '#d0a868').line(27, 11, 14, 20, '#d0a868').line(3, 27, 13, 19, '#d0a868').r(2, 11, 26, 1, '#f8e4b4');      // 摊开的油纸
      b.r(17, 11, 12, 19, '#fff8e8').r(17, 29, 12, 1, '#d8c8a8').r(28, 11, 1, 19, '#d8c8a8'); glyph(b, JIE, 18, 12, '#4a3428'); glyph(b, LE, 19, 21, '#4a3428');
      for (const [o, c] of [[2, '#6a4426'], [0, '#c89850'], [-1, '#f4d898']]) b.line(2, 22 + o, 21, 7 + o, c).line(2, 23 + o, 21, 8 + o, c);
      each([[7, 18], [13, 13]], (x, y) => b.r(x, y - 1, 2, 4, '#8a5e2e'));
      b.r(0, 21, 4, 4, '#6fb898').r(0, 21, 4, 1, '#d4f4e4').r(0, 24, 3, 1, '#4a8a70');
      b.r(19, 1, 9, 8, '#b87a24').r(19, 1, 9, 2, '#4a2e1a').r(20, 1, 7, 1, '#7a4a26').r(19, 3, 2, 6, '#ffe08a').r(25, 3, 3, 6, '#8a5618').r(20, 9, 7, 2, '#c88a2e').r(21, 11, 4, 1, '#8a5618').p(21, 4, '#ffffff');
      b.line(10, 17, 9, 21, '#a8322a').r(7, 21, 4, 2, RED).r(7, 23, 1, 4, RED).r(9, 23, 1, 5, '#ff7a5e').r(10, 23, 1, 3, RED);
    }],
    /** 罐子：蒙着布，扎着红绳，脚边几颗石子；放大看，罐子倒了，石子哗啦啦滚出来。 */
    jar: [(b) => {
      b.ell(6, 8.4, 5.6, 4.8, '#5a3a30').ell(5.6, 8, 4.8, 4, '#a8704a').ell(3.6, 6.6, 1.2, 2, '#dca67a').r(3, 3, 6, 2, RED).ell(6, 2.4, 4, 1.8, '#cbb48c').ell(5.4, 2, 2.6, 1, '#f0e0b8').r(1, 12, 10, 1, '#5a3a30');
      b.r(9, 10, 4, 3, '#b8b4c4').r(9, 10, 2, 1, '#f0eef6').r(9, 12, 4, 1, '#7a7488').r(12, 8, 2, 2, '#c8a89a').p(12, 8, '#f0dcd0');
    }, (b) => {
      b.ell(11, 11.6, 10.6, 9.6, '#4a2e28').ell(10.4, 11, 9.4, 8.4, '#9a6242').ell(9, 9, 7, 5.6, '#b87a52').ell(6.6, 6.4, 3.4, 2, '#e4b088').r(17, 5, 4, 13, '#7a4a34').r(17, 5, 4, 2, '#b87a52');
      b.ell(22, 11.4, 3, 7, '#c88a60').ell(22.6, 11.4, 2.2, 5.8, '#2f2230'); b.line(2, 13, 8, 19, '#7a4a34');
      each([[21, 13], [23, 17], [18, 19], [24, 21], [12, 21], [19, 23], [8, 23], [24, 25], [14, 26], [3, 25]], (x, y) => pebble(b, x, y, x + y));
    }],
  });

  /** 屋里那只：蒙布扎红绳，贴张红纸。f 1、2 是往两边晃。 */
  G.DecorArt.add({
    coin_jar: [18, 19, (b, f) => {
      const dx = f ? (f === 1 ? -1 : 1) : 0, x = 9 + dx;
      b.ell(9, 12, 7.4, 6, '#5a3a30').ell(8.6, 11.6, 6.6, 5.2, '#a8704a').ell(5.6, 9.6, 1.6, 2.6, '#dca67a').r(5, 17, 8, 1, '#5a3a30').r(7, 10, 5, 5, RED).r(7, 10, 5, 1, '#ff8a6a').p(9, 12, PAL.gold).p(8, 13, PAL.gold).p(10, 13, PAL.gold);
      b.r(x - 4, 4, 8, 2, RED).r(x - 5, 6, 10, 1, '#cbb48c').ell(x, 3.4, 5, 2.4, '#cbb48c').ell(x - 0.8, 2.8, 3.4, 1.4, '#f0e0b8').r(x + 3, 6, 1, 3, RED);
      if (f) each([[0, 4], [16, 7]], (u, w) => b.r(u + (f - 1), w, 1, 3, '#fff6dc').p(u + (f - 1), w + 5, '#fff6dc'));
    }, (o, t) => (o.busy ? 1 + (Math.floor(t * 12) % 2) : 0)],
  });

  // ---------- 老周那半垄 ----------
  const LEAF = '#5fae4a', CROOK = [[-2, 1], [2, 0], [-1, 0], [3, 1], [-3, 0]];
  /** 一根歪萝卜，14 × 20，脚下是土：dx 往哪边歪，h 冒出来多高（0 是还没见着）。 */
  const crooked = (dx, h, eaten) => memo(`crook:${dx}:${h}:${eaten}`, () => {
    const b = Px.brush(16, 22), foot = 21;
    for (let i = 0; i < h; i++) { const k = i / Math.max(1, h), x = Math.round(6 + dx * k * k * 1.4), w = i > h - 2 ? 3 : 5; b.r(x, foot - i, w, 1, k > 0.55 ? '#f090a8' : '#fbf4ec').p(x, foot - i, k > 0.55 ? '#ffc0d0' : '#ffffff').p(x + w - 1, foot - i, k > 0.55 ? '#c85878' : '#d8c8c0'); }
    const x0 = Math.round(8 + dx * 1.4 * (h ? 1 : 0)), y0 = foot - h;
    each([[-5, -6], [-2, -9], [2, -10], [5, -6]], (u, w) => {
      b.line(x0, y0, x0 + u + dx, y0 + w, dim(LEAF, 0.25)).ell(x0 + u + dx, y0 + w + 1, 2, 2.6, LEAF).ell(x0 + u + dx - 0.5, y0 + w, 1.1, 1.5, lit(LEAF, 0.4));
    });
    if (eaten) b.clear(x0 + 2 + dx, y0 - 9, 1, 2).clear(x0 - 5 + dx, y0 - 5, 1, 1);
    return out(b);
  });
  const ZHOU = ['########', '#...#..#', '#.#####', '#...#..#', '#.#####', '#.#..#.#', '#.####.#', '#......#'];
  G.Objects.more.farm_zhou = (o, env) => memo(`zhou:${o.age}:${env.look === 'snow'}:${o.age > 2 ? Math.floor(env.time * 2) % 2 : 0}`, () => {
    const b = Px.brush(48, 34), y = 23, snow = env.look === 'snow', f = Math.floor(env.time * 2) % 2;
    b.r(1, y, 46, 10, '#7a4c34').r(1, y, 46, 1, '#c8966a').r(1, y + 9, 46, 1, '#5a3626').r(0, y + 1, 1, 8, '#7a4c34').r(47, y + 1, 1, 8, '#7a4c34');
    for (let x = 3; x < 45; x += 4) b.r(x, y + 3 + (x % 3), 2, 1, x % 8 === 3 ? '#a06a48' : '#5f3a28');
    if (snow) for (let x = 1; x < 46; x += 3) b.r(x, y, 2, 1 + (x % 2), '#ffffff');
    b.put(memo('zhou:sign', () => {                                                        // 一块木牌：周。草帽挂在上头
      const q = Px.brush(12, 26);
      q.r(5, 5, 2, 21, WOODD).r(5, 5, 1, 21, WOODL).r(0, 8, 12, 11, WOOD).r(0, 8, 12, 1, PALE).r(0, 18, 12, 1, WOODD); glyph(q, ZHOU, 2, 9, '#4a2e22');
      return out(q.ell(5.6, 4.4, 5.6, 1.8, '#c89a4c').ell(5.4, 3.8, 4.8, 1.3, '#ecc878').ell(5.4, 2.4, 2.9, 2.2, '#dcb464').r(3, 3, 6, 1, RED));
    }), 0, 1);
    CROOK.slice(1).forEach(([dx, up], i) => {
      const x = 17 + i * 9;
      if (!o.age) b.r(x - 2, y + 2, 5, 2, '#a06a48').p(x, y + 1, '#d8a878');
      else if (o.age === 1) b.r(x, y - 1, 1, 4, '#4f9a3c').ell(x - 1.4, y - 1, 1.6, 1, '#8fd46a').ell(x + 2.4, y - 2, 1.6, 1, '#7cc858');
      else { const c = crooked(dx, o.age > 2 ? 6 + up : 0, o.age > 2 && i !== 1); b.put(c, x - 8, y + 5 - c.height); }
    });
    if (o.age > 2) { const q = Px.brush(8, 4); q.r(f, 1 + f, 6 - f, 2, '#b4ec68').r(1 + f, f ? 0 : 1, 3, 2, '#b4ec68').r(f, 3, 5 - f, 1, '#6aae3c').r(5, 0, 3, 3, '#dcf8a0').p(7, 1, LINE); b.put(out(q), 24, 5); }                     // 青虫，一拱一拱
    return b.c;
  });

  // ---------- 拉绳子 ----------
  const SKY = ['#6fb2dc', '#9ccbe2', '#d4e8dc', '#fbe8bc'], WHITE = ['#a8bcd4', '#c8d6e4', '#e8eef4'];
  /** 远处：天、山、一溜林子。地是动的，另画。 */
  const back = (W, H, at) => still('knots:sky:' + at, W, H, (b) => {
    const far = Math.round(H * 0.33);
    fade(b, 0, far + 4, at === 'snow' ? WHITE : SKY);
    ridge(b, far + 3, far * 0.42, at === 'snow' ? '#b8c8d8' : '#a4c0b0', 2.2, far + 6);
    for (let i = 0, x = -4; x < W + 16; x += 19, i++) treeAt(b, i % 4 === 1 ? 2 : i % 2, at, x, far + 5 - (i % 2) * 3);
    return b.c;
  });
  const dot = (id, n) => part(`knots:dot:${id}:${n}`, () => { const [leaf, fruit] = F.tint(id), b = Px.brush(n + 2, n + 1); return b.ell(n / 2, n / 2, n / 2, n * 0.45, dim(leaf, 0.35)).ell(n / 2 - 0.4, n * 0.45, n / 2 - 0.8, n * 0.36, leaf).r((n >> 1) - 1, Math.round(n * 0.3), n > 5 ? 3 : 2, 1, fruit).c; });
  const oak = (v, at) => part(`knots:oak:${v}:${at}`, () => { const b = Px.brush(36, 40); treeAt(b, v, at, 16, 38); return b.c; });
  // 后三垄里：树、石头、树桩，[第几垄（小数是垄里偏哪儿）, 多近 0–1, 画]。压着东西的那三块在跟前，草让开一点
  const WILDS = [[5.7, 0.2, 0], [7.2, 0.26, 1], [8.7, 0.18, 2], [6.5, 0.46, 2], [8.1, 0.5, 0], [9.2, 0.7, 1], [5, 0.97, 'rock'], [6.05, 0.95, 'stump'], [7.05, 0.97, 'rock']];
  // 一到八，记在结上头
  const COUNT = [['.......', '.......', '#######'], ['.#####.', '.......', '.......', '#######'], ['######.', '.......', '.####..', '.......', '#######'], ['#######', '#.#.#.#', '#.#.#.#', '##...##', '#######'],
    ['######.', '..#....', '.#####.', '..#..#.', '#######'], ['...#...', '#######', '.......', '.#...#.', '#.....#'], ['.#.....', '.#.####', '####...', '.#....#', '.######'], ['..#.#..', '..#.#..', '.#...#.', '.#...#.', '#.....#']];
  const tag = (k) => part('knots:no:' + k, () => { const b = Px.brush(9, 7); glyph(b, COUNT[k - 1], 1, 1 + ((5 - COUNT[k - 1].length) >> 1), '#fff6d8'); return out(b); });

  function knots(g, W, H, v) {
    const { gy } = lay(W, H), t = v.t, at = season(v), cx = W >> 1, wide = clamp(W * 0.15, 22, 34), far = Math.round(H * 0.33) + 4, [grass, dk, lt] = GRASS[at];
    const r = grow(v, 'rope', 2.2), e = grow(v, 'east', 2.2), hand = lerp(-1, 2.5, r) + 3 * e, c0 = -2.5 + (cx - 14) / wide, reach = (cx - 26) / wide;
    const cam = lerp(lerp(c0, Math.max(c0, 2.5 - reach), r), Math.max(c0, 5.5 - reach), e);
    const K = (y) => 0.24 + 0.76 * (y - far) / (gy - far), X = (u, y) => cx + (u - cam) * wide * K(y);
    g.drawImage(back(W, H, at), 0, 0);
    g.fillStyle = grass; g.fillRect(0, far - 2, W, H - far + 2);
    g.fillStyle = lt; g.fillRect(0, far - 2, W, 1);
    for (let y = far + 1; y < gy - 1; y++) for (let i = 0; i < 8; i++) {                    // 一垄一垄的土；后三垄只看得见一道一道的草印子
      const w = wide * K(y), a = Math.round(X(i - 2.42, y)), z = Math.round(X(i - 1.58, y)), q = Math.max(1, Math.round(w * 0.14));
      if (z < 0 || a > W) continue;
      if (i > 4) { g.fillStyle = dim(grass, 0.1); g.fillRect(a, y, z - a, 1); continue; }
      g.fillStyle = '#b88a5c'; g.fillRect(a, y, z - a, 1);
      g.fillStyle = '#dcb684'; g.fillRect(a, y, q, 1);
      g.fillStyle = '#7f5a3c'; g.fillRect(z - q, y, q, 1);
    }
    const things = [];
    for (let n = 0; n < 9; n++) {
      const y = Math.round(far + 3 + Math.pow((n + 0.7) / 9, 1.25) * (gy - far - 5)), near = K(y) > 0.7, w = wide * K(y) / 2;
      for (let i = 0; i < 16; i++) {
        const x = X((i - 4.5) * 0.47 - (i % 2 ? 0.015 : -0.015), y);
        if (x < -12 || x > W + 12 || (K(y) > 0.72 && WILDS.some(([u, k, q]) => q.length && Math.abs(X(u - 2, y) - x) < 9))) continue;
        if (i < 10) { const id = GROWN[at][i >> 1]; if (near) things.push([y, F.crop(id, 4, (i + n) % 2), x - 8]); else { const c = dot(id, Math.max(3, Math.round(w * 0.8))); things.push([y, c, x - (c.width >> 1)]); } }
        else { const j = hash2(i, n + 9), c = near ? F.weed(1 + Math.floor(j * 2), at) : blades(at, 5 + Math.round(j * 5), 1 + Math.floor(j * 2), Math.round(Math.sin(t * 1.1 + i))); things.push([y + (j - 0.5) * 3, c, x - (c.width >> 1) + (j - 0.5) * 5]); }
      }
    }
    for (const [u, k, q] of WILDS) { const y = far + 3 + k * (gy - far - 6), x = X(u - 2, y), c = q === 'rock' ? F.rock(0, 0) : q === 'stump' ? F.stump(1, 0) : oak(q, at); if (x > -24 && x < W + 24) things.push([y + 1, c, x - (c.width >> 1)]); }
    for (const [y, c, x] of things.sort((a, b) => a[0] - b[0])) g.drawImage(c, Math.round(x), Math.round(y) - c.height + 1);
    // 田埂，跟着往后退
    const path = at === 'snow' ? '#cdbfae' : '#c89c64', off = Math.round((cam - c0) * wide);
    g.fillStyle = path; g.fillRect(0, gy, W, 13);
    g.fillStyle = lit(path, 0.3); g.fillRect(0, gy - 1, W, 1);
    g.fillStyle = dim(path, 0.3); g.fillRect(0, gy + 13, W, 1);
    for (let i = 0; i < W / 2; i++) { const x = (((Math.floor(hash2(i, 77) * (W + 20)) - off) % (W + 20)) + W + 20) % (W + 20) - 10, low = i % 2; g.fillStyle = low ? (i % 3 ? dk : lt) : dim(path, 0.2); g.fillRect(x, low ? gy + 18 + Math.floor(hash2(i, 88) * (H - gy - 18)) : gy + 2 + Math.floor(hash2(i, 78) * 10), low ? 1 : 2, low ? 2 : 1); }
    // 篱笆桩子，绳子，一个一个结
    const x0 = X(-2.5, gy), x1 = X(hand, gy), y0 = gy - 3;
    for (const x of [x0 - 1, x0 - 15]) if (x > -6) { g.fillStyle = LINE; g.fillRect(Math.round(x) - 2, gy - 17, 5, 18); g.fillStyle = WOOD; g.fillRect(Math.round(x) - 1, gy - 16, 3, 16); g.fillStyle = WOODL; g.fillRect(Math.round(x) - 1, gy - 16, 1, 16); }
    if (x0 > 0) { g.fillStyle = LINE; g.fillRect(0, gy - 13, x0 - 2, 3); g.fillStyle = WOODL; g.fillRect(0, gy - 12, x0 - 2, 1); }
    const busy = (r > 0 && r < 1) || (e > 0 && e < 1);
    if (r) {
      for (let x = Math.max(-1, Math.round(x0)); x < Math.min(W, x1); x++) { const u = (x - x0) / wide, y = y0 + Math.round(1.6 * Math.abs(Math.sin(u * Math.PI))) - (x > x1 - 8 ? Math.round((x - x1 + 8) * 0.5) : 0); g.fillStyle = ROPED; g.fillRect(x, y + 1, 1, 1); g.fillStyle = x % 3 ? ROPE : '#fff2c8'; g.fillRect(x, y, 1, 1); }
      for (let k = 1; k <= 8; k++) {
        const u = k - 2.5, x = Math.round(X(u, gy)), age = (hand - u) * 0.5, up = busy && age < 0.3 ? Math.round((0.3 - Math.max(0, age)) * 14) : 0;
        if (age < -0.01 || x < -6 || x > W + 6) continue;
        const flap = Math.sin(t * 4 + k * 1.3) > 0 ? 1 : 0;
        g.fillStyle = LINE; g.fillRect(x - 3, y0 - 3 - up, 7, 6);
        g.fillStyle = RED; g.fillRect(x - 2, y0 - 2 - up, 5, 4); g.fillRect(x - 3 + flap, y0 + 2 - up, 2, 4); g.fillRect(x + 2 + flap, y0 + 2 - up, 2, 3);
        g.fillStyle = '#ff9a7a'; g.fillRect(x - 2, y0 - 2 - up, 2, 1);
        g.drawImage(tag(k), x - 5, y0 - 13 - up * 2);
      }
    }
    // 两个人
    const out0 = since(v, 'leave'), py = gy + 9, gap = clamp(wide, 26, 32);
    let ox = x1 - gap, od = 'right', walk = busy ? t : 0;
    if (v.mem.cough != null && out0 < 0) od = 'up';
    if (out0 >= 0) { const c = out0 % 1.5, n = Math.floor(out0 / 1.5), go = Math.min(c, 0.8); ox -= Math.min(cx, (n * 0.8 + go) * 20); od = c < 0.8 ? 'left' : 'right'; walk = c < 0.8 ? t : 0; }
    put(g, v, OLD, od, ox, py, { walk });
    put(g, v, HER, busy ? 'right' : 'left', x1 + 4, py, { walk: busy ? t : 0 });
    if (!r) {                                                                              // 还没拉开：一大卷抱在怀里，灰往下掉
      g.drawImage(part('knots:coil', () => { const b = Px.brush(13, 9); b.ell(6, 4, 6, 4, ROPED).ell(5.6, 3.6, 5, 3, ROPE).ell(6, 4, 2.4, 1.4, ROPED); b.r(1, 3, 2, 1, '#fff2c8').r(4, 1, 3, 1, '#fff2c8').r(9, 5, 2, 1, '#b8925a'); return out(b); }), Math.round(ox) - 5, py - 12);
      for (let i = 0; i < 16; i++) { const k = (t * 0.7 + hash2(i, 3)) % 1; g.fillStyle = `rgba(160, 150, 140, ${0.8 * (1 - k)})`; g.fillRect(Math.round(ox + (hash2(i, 5) - 0.5) * 20 + Math.sin(k * 5 + i) * 2), Math.round(py - 24 + k * 24), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    }
    const ahem = since(v, 'cough');
    if (ahem >= 0 && ahem < 1.4) for (let i = 0; i < 3; i++) { const k = (ahem * 1.6 + i / 3) % 1; g.fillStyle = `rgba(255, 250, 236, ${1 - k})`; g.fillRect(Math.round(ox + 7 + k * 9), Math.round(py - 15 - i * 2 - k * 4), 2, 2); }
  }

  // ---------- 田埂上晃罐子 ----------
  const pot = () => part('knots:pot', () => { const b = Px.brush(15, 15); b.ell(7, 8.6, 6.8, 5.8, '#5a3a30').ell(6.6, 8.2, 6, 5, '#a8704a').ell(4, 6.6, 1.4, 2.4, '#dca67a').r(3, 2, 8, 2, RED).r(2, 1, 10, 1, '#cbb48c').r(3, 0, 8, 1, '#f0e0b8').r(3, 14, 8, 1, '#5a3a30'); return out(b); });
  const PILE = [[-7, 0], [-1, 0], [5, 0], [-4, -3], [2, -3], [-1, -6]];
  function knotjar(g, W, H, v) {
    const { gy } = lay(W, H), t = v.t, home = v.s.tale.home > 0, cx = W >> 1, y = gy + 8, gap = W > 150 ? 38 : home ? 30 : 24, ox = cx - gap + 3, hx = home ? cx + 5 : cx + gap - 2;
    g.drawImage(land(W, H, v, 'night'), 0, 0);
    g.drawImage(beds(W, H, 'night'), 0, 0);
    g.drawImage(crops(W, H, season(v)), 0, 0);
    const at = cane(g, W, H, t, true), note = grow(v, 'note', 0.4), sh = since(v, 'shake'), back1 = sh < 0 ? 0 : clamp(sh / 1.4, 0, 1), rattle = sh > 1.5 && sh < 3.4 ? Math.round(Math.sin(t * 46)) : 0, lift = sh > 1.4 && sh < 3.5 ? 4 : 0;
    mist(g, W, Math.round(H * 0.33) - 6, t, '#9fb0e0', 0.14);
    const lamp = pole(g, Math.max(3, ox - 24), y + 1, 27);
    sit(g, v, HER, 'left', hx, y);
    if (home) sit(g, v, HIM, 'left', cx + gap + 4, y);
    sit(g, v, OLD, 'right', ox, y);
    stand(g, pot(), ox + 11 + rattle, y - 2 - lift);                                     // 搁在膝盖上
    PILE.forEach(([dx, dy], i) => {                                                      // 石子：先堆在跟前，再一颗一颗跳回去
      const k = clamp(back1 * 6 - (5 - i), 0, 1), px0 = ox + 19 + dx, py0 = y + 8 + dy;
      if (k >= 1) return;
      const x = lerp(px0, ox + 11, k), yy = lerp(py0, y - 14, k) - Math.sin(k * Math.PI) * 12;
      g.drawImage(part('knots:pebble:' + (i % 3), () => { const b = Px.brush(6, 4); pebble(b, 0, 0, i); return out(b); }), Math.round(x) - 4, Math.round(yy) - 5);
    });
    if (note && back1 < 0.4) { const c = part('knots:slip', () => { const b = Px.brush(9, 12); b.r(0, 0, 9, 12, '#fff8e8').r(8, 0, 1, 12, '#d8c8a8').r(0, 11, 9, 1, '#d8c8a8'); for (const x of [2, 5]) for (let q = 1; q < 10; q += 2) b.r(x + (q % 3 ? 0 : 1), q, 2, 1, '#6a4a3a'); return out(b); }); g.globalAlpha = note; g.drawImage(c, Math.round(ox) + 5, Math.round(y - 30 - note * 2)); g.globalAlpha = 1; }
    if (rattle || lift) for (let i = 0; i < 3; i++) { const d = 11 + i * 3 + (Math.floor(t * 9) % 2); g.fillStyle = `rgba(255, 246, 220, ${0.9 - i * 0.25})`; for (const k of [-1, 1]) g.fillRect(Math.round(ox + 11 + k * d), y - 15 + i, 1, 7 - i * 2); }
    night(g, W, H, 0.42, [{ x: W * 0.8, y: H * 0.12, r: 24, cool: true }, { x: at.x, y: at.y, r: Math.min(W, 150) * 0.36 + Math.sin(t * 7) * 0.8, a: 0.4 }, Object.assign(lamp, { r: 46, a: 0.16 }), { x: ox + 14, y: y - 10, r: 50, a: 0.1 }]);
  }

  // ---------- 虫来了 ----------
  /** 一片大叶子，当中啃出个眼来，叶脉根根看得清。 */
  const bigLeaf = () => part('knots:leaf', () => {
    const N = 84, b = Px.brush(N, N), mid = (x) => 46 - Math.round(10 * Math.sin((x / N) * 2.4));
    b.r(0, 0, N, N, '#dff0d0');
    for (let x = 0; x < N; x++) { const u = x / N, h = Math.round(30 * Math.pow(Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI), 0.6) + Math.sin(x * 0.7) * 1.5); for (let y = mid(x) - h; y < mid(x) + h; y++) { const d = (y - mid(x)) / h; b.p(x, y, d < -0.86 ? '#a8e070' : d > 0.88 ? '#3a7a38' : d < -0.1 ? '#7ccc58' : '#62b04a'); } }
    for (let x = 4; x < N; x += 11) for (let k = 0; k < 24; k++) for (const s of [-1, 1]) { const X = x + k * 0.8, y = mid(X) + s * k; if (X < N) b.p(X, y, '#b4e484'); }
    for (let x = 0; x < N; x++) b.r(x, mid(x) - 1, 1, 3, '#d4f4a8').p(x, mid(x) + 2, '#4f9a3c');
    for (const [x, y, r] of [[52, 24, 8], [60, 28, 5]]) { b.ell(x, y, r + 1, r + 1, '#4a8a34').ell(x, y, r, r, '#e8f4dc'); }
    b.ell(24, 62, 3, 3, '#e8fbff').ell(23, 61, 1.2, 1.2, '#ffffff').p(26, 64, '#8fc8d8');                                                                                      // 一滴露水
    return b.c;
  });
  /** 青虫：六节，一拱一拱往眼跟前凑，脑袋一点一点地啃。 */
  function worm(g, x, y, t) {
    const c = [['#4a8a2c', '#a8e860', '#dcf8a8'], ['#4a8a2c', '#94d850', '#c8f090']];
    for (let i = 5; i >= 0; i--) {
      const up = Math.max(0, Math.sin(t * 2.4 - i * 0.9)) * 3, X = Math.round(x - i * 6 + (i ? 0 : Math.sin(t * 9) * 1)), Y = Math.round(y - up + (i ? 0 : Math.abs(Math.sin(t * 9)) * 1.5));
      const [d, m, l] = c[i % 2];
      g.fillStyle = d; g.fillRect(X - 4, Y - 4, 9, 9); g.fillStyle = m; g.fillRect(X - 3, Y - 4, 7, 7); g.fillStyle = l; g.fillRect(X - 3, Y - 4, 4, 2);
      if (i && i < 5) { g.fillStyle = d; g.fillRect(X - 2, Y + 5, 1, 1); g.fillRect(X + 2, Y + 5, 1, 1); }
      if (!i) { g.fillStyle = LINE; g.fillRect(X + 1, Y - 2, 2, 2); g.fillRect(X - 1, Y - 7, 1, 3); g.fillRect(X + 3, Y - 7, 1, 3); g.fillStyle = '#ffffff'; g.fillRect(X + 1, Y - 2, 1, 1); g.fillStyle = '#ff9a8a'; g.fillRect(X - 1, Y + 1, 1, 1); }
    }
  }
  /** 凑近了看：一个圆框，里头照 fn 画。k 是张开了几成。 */
  function loupe(g, x, y, r, k, fn) {
    const R = Math.round(r * k);
    if (R < 2) return;
    g.save();
    g.beginPath(); g.arc(x, y, R + 3, 0, 7); g.fillStyle = LINE; g.fill();
    g.beginPath(); g.arc(x, y, R + 2, 0, 7); g.fillStyle = '#fff2d0'; g.fill();
    g.beginPath(); g.arc(x, y, R, 0, 7); g.clip();
    fn();
    g.restore();
  }
  function knotworm(g, W, H, v) {
    const { gy } = lay(W, H), t = v.t, at = season(v), tall = H > W, cx = W >> 1, bed = tall ? cx + 2 : cx - 26, root = grow(v, 'root', 0.5), near = grow(v, 'worm', 0.5), shade = grow(v, 'shade', 1), [grass] = GRASS[at];
    g.drawImage(still('knots:dawn:' + at, W, H, (b) => {
      const far = gy - 30;
      fade(b, 0, far + 4, at === 'snow' ? ['#b8c4dc', '#e0d4dc', '#ffe8d0'] : ['#8fc4e4', '#cfe0dc', '#ffe6b8', '#ffd090']);
      ridge(b, far + 2, far * 0.4, at === 'snow' ? '#c4ccdc' : '#b4c4ac', 1.1, far + 6);
      for (let i = 0, x = -6; x < W + 16; x += 21, i++) treeAt(b, i % 3, at, x, far + 7 - (i % 2) * 3);
      b.r(0, far + 5, W, H - far - 5, grass).r(0, far + 5, W, 1, lit(grass, 0.3));
      for (let i = 0; i < W; i++) { const x = Math.floor(hash2(i, 31) * W), y = far + 9 + Math.floor(hash2(i, 32) * (H - far - 9)); b.r(x, y, 1, 2, i % 2 ? dim(grass, 0.16) : lit(grass, 0.2)); }
      for (let x = 3; x < W; x += 12) b.r(x - 1, gy - 27, 5, 14, LINE).r(x, gy - 26, 3, 12, WOOD).r(x, gy - 26, 1, 12, WOODL);                                             // 身后就是她那片地的篱笆
      b.r(0, gy - 23, W, 4, LINE).r(0, gy - 22, W, 2, WOOD).r(0, gy - 22, W, 1, WOODL);
      return b.c;
    }), 0, 0);
    const sun = { x: Math.round(W * 0.1), y: Math.round(H * 0.17) };
    g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(sun.x, sun.y, 9, 0, 7); g.fill(); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(sun.x, sun.y, 6.5, 0, 7); g.fill();
    // 半垄地，五根歪萝卜，一根比一根歪
    const n = tall ? 4 : 7, half = tall ? 27 : 50, ox = bed - half + 6 - root * (tall ? 9 : 14) - shade * 5, hx = bed + half + (tall ? 10 : 18);
    g.fillStyle = LINE; g.fillRect(bed - half - 1, gy + 2, half * 2 + 2, 13);
    g.fillStyle = '#8a5a3c'; g.fillRect(bed - half, gy + 3, half * 2, 11); g.fillStyle = '#c8966a'; g.fillRect(bed - half, gy + 3, half * 2, 1); g.fillStyle = '#6b422c'; g.fillRect(bed - half, gy + 12, half * 2, 2);
    for (let i = 0; i < n; i++) { const [dx, up] = CROOK[(i + 1) % 5], c = crooked(dx, 8 + up, i !== 2); g.drawImage(c, Math.round(bed - half + 10 + i * (half * 2 - 18) / (n - 1)) - 9, gy + 10 - c.height + (i % 2) * 3); }
    if (shade) { g.fillStyle = `rgba(40, 48, 92, ${0.3 * shade})`; g.beginPath(); g.moveTo(ox + 2, gy + 6); g.lineTo(ox + 12, gy - 16); g.lineTo(bed + half - 6, gy + 3); g.lineTo(bed + half - 10, gy + 14); g.lineTo(ox + 4, gy + 12); g.fill(); }
    sit(g, v, OLD, 'right', ox, gy + 11);
    put(g, v, HER, 'left', hx, gy + 10);
    // 早上的光，斜着照过来
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const a = 0.35 + i * 0.22 + Math.sin(t * 0.3 + i) * 0.03, w = 0.06; g.fillStyle = `rgba(255, 206, 130, ${0.07 + 0.02 * Math.sin(t + i)})`; g.beginPath(); for (const [q, d] of [[a - w, 0.3], [a - w, 1], [a + w, 1], [a + w, 0.3]]) g.lineTo(sun.x + Math.cos(q) * d * (W + H), sun.y + Math.sin(q) * d * (W + H)); g.fill(); }
    g.restore();
    const lr = tall ? 31 : Math.round(Math.min(40, gy * 0.42)), lx = tall ? cx + 12 : W - lr - 9, ly = tall ? 44 : lr + 7;
    loupe(g, lx, ly, lr, near, () => {
      g.drawImage(bigLeaf(), lx - 42, ly - 40);
      worm(g, lx + 2, ly - 12, t);
      for (let i = 0; i < 5; i++) { const k = (t * 0.8 + i / 5) % 1; g.fillStyle = `rgba(90, 154, 52, ${1 - k})`; g.fillRect(Math.round(lx + 6 + (hash2(i, 2) - 0.3) * 10), Math.round(ly - 8 + k * 18), 1, 1); }                 // 啃下来的碎渣
      if (shade) { g.fillStyle = `rgba(36, 60, 92, ${0.34 * shade})`; g.beginPath(); g.moveTo(lx - lr - 4, ly - lr - 4); g.lineTo(lerp(lx - lr, lx + lr + 8, shade), ly - lr - 4); g.lineTo(lerp(lx - lr, lx + lr - 6, shade), ly + lr + 4); g.lineTo(lx - lr - 4, ly + lr + 4); g.fill(); }      // 他的影子慢慢移过来
      else { g.fillStyle = 'rgba(255, 236, 170, 0.18)'; g.fillRect(lx - lr, ly - lr, lr * 2, lr * 2); }
    });
  }
  G.Scenery.add({ knots, knotjar, knotworm });

  // ---------- 图鉴 ----------
  /** [[说明, 画布]…]：每幅画挑几个时候，横的一张、竖的一张。 */
  const MOMENTS = [
    ['field', '荒着'], ['field', '看得出垄', 'ridge', 2.4], ['field', '递镰刀', 'ridge sickle', 1.8], ['bowl', '一碗青菜'], ['bowl', '空了', 'empty', 1.4],
    ['fieldwine', '坐在田埂上'], ['fieldwine', '锄头柄', 'hand', 1.2], ['fieldwine', '竹竿上的灯', 'hand pole', 1.6], ['fieldwine', '两只碗', 'hand pole bowls', 1.2], ['fieldwine', '三个人', 'three', 1.6], ['fieldwine', '开了封', 'three open', 1.6],
    ['knots', '一卷麻绳'], ['knots', '拉绳子', 'rope', 2.4], ['knots', '后三个结', 'rope east', 2.4], ['knots', '一步一回头', 'rope east cough leave', 1.1],
    ['knotjar', '搁在膝盖上'], ['knotjar', '条子', 'note', 0.8], ['knotjar', '晃一晃', 'note shake', 2.2], ['knotworm', '清早'], ['knotworm', '歪的', 'root', 0.8], ['knotworm', '虫来了', 'root worm', 0.9], ['knotworm', '挡着', 'root worm shade', 1.4],
  ];
  G.FarmLoreArt.gallery = () => {
    const list = [], s = G.state = G.state || G.newState();
    for (const [W, H] of [[236, 142], [98, 211]]) for (const [pic, cap, names, sec] of MOMENTS) {
      const v = { id: 'field', pic, s, t: 0, dt: 0, i: 0, lt: 9, who: null, stops: [], mem: {} }, c = Px.make(W, H), g = c.getContext('2d');
      const draw = (dt) => { v.dt = dt; v.t += dt; v.lt += dt; G.Scenery.draw(g, W, H, v); };
      draw(0.05);
      for (const n of (names || '').split(' ').filter(Boolean)) { v.mem[n] = v.t; draw(0.05); draw(sec); }
      list.push([`${pic} ${cap}`, c]);
    }
    return list;
  };
  /** 图鉴：半垄地一天一个样，听响的罐子。 */
  F.knotsGallery = () => [0, 1, 2, 3].map((age) => [`老周的半垄 ${age}`, G.Objects.more.farm_zhou({ age }, { look: 'summer', time: 0 })]).concat([0, 1].map((f) => ['听响的罐子', G.DecorArt.draw('coin_jar', f)]));
})(globalThis.G = globalThis.G || {});
