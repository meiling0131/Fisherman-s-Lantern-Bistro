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
  const flat = (x, y) => { const w = 3 * sway(y, 19, 3) - 1.5; return box(x, y, 609 + w, 172, 641 + w, 540, 9) || box(x, y, 606, 237 + 2 * sway(x, 15, 4), 690, 290 + 3 * sway(x, 17, 5), 12) || box(x, y, 560, 319, 630, 353, 6); };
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
    const base = C.hex2rgb(FACE[4]), dots = [C.hex2rgb('#e4eef9'), C.hex2rgb('#c4d7ef')], out = (x, y) => x < faceEdge(y) || y > 496 + 5 * sway(x, 21, 9) || y < (x < 640 ? 176 : 206);
    V.patch(b, 576, 128, 560, 376, (x, y) => (out(x, y) ? null : hash2(x, y) > 0.955 ? dots[x & 1] : base));
    // 山骨、路边都只画在山上：先画到一张小的上，再把山外头的、路上的擦掉
    const q = Px.window(b.x, b.y, b.w, b.h), ink = ['#ffffff', '#f4f9fd', '#8fb0d8', '#6f93c4', '#b2cae8', '#dbe7f4'].map(C.hex2rgb);
    if (b.x + b.w <= 576 || b.x >= 1136 || b.y + b.h <= 128 || b.y >= 504) return;
    V.relief(q, BONES, FACE, { rim: '#ffffff' });
    const img = q.g.getImageData(0, 0, b.w, b.h), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const x = b.x + (i / 4) % b.w, y = b.y + Math.floor(i / 4 / b.w); if (out(x, y)) d[i + 3] = 0; }
    q.g.putImageData(img, 0, 0);
    b.put(q.c, b.x, b.y);
    V.patch(b, 576, 164, 120, 340, (x, y) => {
      if (y > 498 - 3 * sway(x, 9, 6)) return null;
      if (flat(x, y)) return hash2(x, y) > 0.95 ? ink[5] : hash2(x >> 3, y >> 2) > 0.7 ? ink[1] : ink[0];
      if (y < 170 || out(x, y)) return null;
      return flat(x, y - 2) ? ink[0] : flat(x, y - 7) ? ink[flat(x, y - 5) ? 4 : 2] : flat(x, y + 2) ? ink[2] : flat(x + 2, y) ? ink[0] : flat(x - 2, y) ? ink[3] : flat(x - 6, y) ? ink[2] : null;
    });
    for (let i = 0; i < 7; i++) { const x = 574 + i * 6; b.r(x, 321, 6, 30, i % 2 ? '#e4edf7' : '#eff5fb').r(x, 321, 1, 30, '#ffffff').r(x + 5, 322, 1, 29, '#8fb0d8').r(x, 350, 6, 1, '#8fb0d8'); }      // 凿出来的踏步
    for (let i = 0; i < 40; i++) { const y = 176 + i * 8.2, x = 625 + 5 * Math.sin(y / 31) + (i % 2 ? 3 : -3); if (y < 494) b.r(x, y, 2, 3, '#c4d7ef').p(x, y + 3, '#dfeaf6'); }                       // 上上下下的脚印
    V.bluff(b, 646, 211, 1136, 237, ROCK, { seed: 5, lay: 6, wide: 15, shade: [96, 128, 178] });
    V.patch(b, 640, 200, 496, 24, (x, y) => { const e = 211 + 5 * sway(x, 13, 31) + 2 * sway(x, 5, 32); return y < 205 || y >= e ? null : y > e - 2 ? ink[4] : ink[0]; });      // 平台上的雪探出来一道檐
  }

  // ---------- 山顶望出去 ----------
  // 天、一线海、海边的家、一层层山、云海；左右两座大山夹着，人站在平台上正好从当中望下去
  const VIEW = 560, SEA = 98, HOME = 886, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], grain = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  const ramp = (stops, n) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1) * (stops.length - 1), j = Math.min(stops.length - 2, Math.floor(k)); return C.hex2rgb(C.mix(stops[j], stops[j + 1], k - j)); });
  const SKY = ramp(['#4a92cf', '#6fb0dc', '#9ccfec', '#cfe9f4', '#f3f3e6', '#fff0cc'], 16);
  const jag = (x, cell, seed) => { const i = Math.floor(x / cell), k = x / cell - i, a = hash2(i, seed); return a + (hash2(i + 1, seed) - a) * k; };
  /** 一道山脊的高低，0 到 1：一折一折的，不是圆的。 */
  const crest = (x, cell, seed) => (jag(x, cell, seed) + jag(x, cell * 0.41, seed + 1) * 0.5 + jag(x, cell * 0.17, seed + 2) * 0.22) / 1.72;
  const rise = (x, near, far) => Math.pow(clamp((Math.abs(x - HOME) - near) / (far - near), 0, 1), 1.25);
  const coast = (x) => 111 - 24 * rise(x, 70, 250) - (3 + 12 * rise(x, 50, 200)) * crest(x, 46, 201);
  const ridge = (x) => 136 - 52 * rise(x, 30, 250) - (12 + 14 * rise(x, 20, 160)) * crest(x, 58, 211);
  // 两座近的大山：山尖在哪、山脚多宽
  const ALPS = [
    { cx: 706, top: 66, base: 176, l: 80, r: 84, seed: 15 }, { cx: 640, top: 6, base: 180, l: 66, r: 98, seed: 3 },
    { cx: 1026, top: 88, base: 176, l: 74, r: 70, seed: 12 }, { cx: 1146, top: 56, base: 178, l: 70, r: 60, seed: 21 }, { cx: 1088, top: 24, base: 178, l: 92, r: 90, seed: 8 },
  ];
  const STONE = ['#5a6d92', '#7489ad', '#93a8c8'].map(C.hex2rgb), DRIFT = ['#8fb0d8', '#b4cbe8', '#d6e4f3', '#eef5fb', '#ffffff'].map(C.hex2rgb);
  /** 大山上的一点：光从左上来，一道道山骨从山尖往下岔开，背光的坡露着石头。 */
  function alp({ cx, top, base, l, r, seed }, x, y) {
    const v = (y - top) / (base - top), left = x < cx;
    if (v < 0 || v > 1) return null;
    const edge = (left ? l : r) * (0.05 + 0.95 * Math.pow(v, 1.06)) * (0.84 + 0.3 * jag(y, 17, seed + (left ? 1 : 2)) - 0.08 * jag(y, 5, seed + 9)), d = x - cx;
    if (Math.abs(d) > edge) return null;
    if (left && edge + d < 1.2 && y > 66) return DRIFT[1];
    const spine = (sway(y, 24, seed + 3) - 0.5) * 26 * v + 10 * v, a = (d - spine) / (y - top + 9), w = a * 3.1 + (sway(y, 19, seed + 5) - 0.5) * 0.9 + (sway(x, 15, seed + 6) - 0.5) * 0.5, k = w - Math.floor(w), out = Math.abs(d) / edge;
    const lit = a < 0 ? k < 0.66 : k < 0.3, bare = sway(x + y * 0.8, 11, seed + 7) * 0.55 + jag(y * 1.3 - x * 0.4, 7, seed + 8) * 0.45;
    if (!lit && v > 0.16 && bare > 0.6 - 0.16 * v) return STONE[bare > 0.7 ? 0 : 1 + (grain(x, y) > 0.6)];
    if (lit && v > 0.3 && bare > 0.74) return STONE[2];
    const c = (lit ? 4.2 - k * 1.5 : 1.9 - k * 1.3) - (out > 0.9 && !left ? 0.6 : 0);
    return DRIFT[clamp(Math.floor(c + grain(x, y) * 0.8), 0, 4)];
  }
  const FIELDS = { spring: ['#8fc0ae', '#a9d2b8', '#7fa9b8'], summer: ['#6fae94', '#8cc29a', '#5f98a0'], autumn: ['#c4bd94', '#dccfa0', '#a8a898'], snow: ['#c0d4e6', '#e0ebf4', '#a4bcd6'] }, season = () => G.Year.look(G.state) || 'autumn';      // 海边那一片平地，照自家那边的季节
  const MID = ['#7d9cc8', '#9cb9de', '#c6d9ee', '#eaf3fb', '#b9d0ea'].map(C.hex2rgb), WATER = ['#4d92c6', '#6cb0d6', '#98d2e4', '#eafaff'].map(C.hex2rgb);
  /** 天、海、远山。HILLS 是平地两样、背影一样，再加远处发蓝的两样。 */
  const afar = (HILLS) => (x, y) => {
    const b = ridge(x);
    if (y >= b) {                                                                                              // 中间一层山：雪顶，越往下越化在雾里
      const d = y - b, lean = x + d * 0.8, up = ridge(lean - 2) > ridge(lean + 2), side = up ? 0 : 1, line = 7 + 9 * jag(x, 9, 221) + 5 * rise(x, 40, 200), mist = clamp((d - 14) / 26, 0, 1);
      if (mist > grain(x, y)) return MID[4];
      return d < 1 ? MID[3] : d < line ? MID[side ? 2 : 3] : MID[(jag(x + d * 0.7, 6, 223) > 0.62 ? 2 : side ? 0 : 1)];
    }
    const a = coast(x);
    if (y >= a) {                                                                                              // 海边的丘陵；当中是平地，一条河弯弯地下去
      const far = rise(x, 60, 220), river = HOME + 8 + (y - 108) * 1.9 + 7 * Math.sin((y - 106) / 4.6), up = coast(x - 3) > coast(x + 3);
      if (y > 109 && Math.abs(x - river) < 0.8 + (y - 108) * 0.045) return WATER[2 + (grain(x, y) > 0.5)];
      return far > 0.12 + grain(x, y) * 0.3 ? HILLS[up ? 4 : 3] : HILLS[jag(x + y * 2, 13, 203) > 0.55 ? 1 : jag(x - y * 3, 9, 205) > 0.68 ? 2 : 0];
    }
    if (y >= SEA) { const v = (y - SEA) / 11, n = hash2(x >> 1, y); return y === SEA ? WATER[0] : n > 0.93 - (Math.abs(x - 850) < 26 ? 0.3 : 0) ? WATER[3] : WATER[v + grain(x, y) * 0.5 > 0.75 ? 2 : v + grain(x, y) * 0.4 > 0.35 ? 1 : 0]; }
    const high = 2.4 * (1 - clamp((x - 640) / 160, 0, 1)), v = y / SEA * (15 - 2) + high;
    return SKY[clamp(Math.floor(v + grain(x, y)), 0, 15)];
  };
  const cloud = (b, x, y, r, cols) => b.ell(x, y, r, r * 0.5, cols[0]).ell(x - r * 0.08, y - r * 0.1, r * 0.9, r * 0.42, cols[1]).ell(x - r * 0.22, y - r * 0.19, r * 0.66, r * 0.28, cols[2]);
  /** 平台后沿的雪，盖住山脚；越往西越靠下，接上西脊的路。 */
  const lip = (x) => Math.floor(163 + 5 * sway(x, 41, 81) + 2 * sway(x, 11, 82) + 11 * clamp((744 - x) / 70, 0, 1));
  /** 整张，只画画笔窗里的这一块。 */
  function vista(b) {
    if (b.x + b.w <= VIEW || b.y >= 184) return;
    const paint = (fn) => V.patch(b, VIEW, 0, 592, 184, fn), old = 640;
    V.patch(b, old, 0, 1152 - old, 172, afar(FIELDS[season()].concat('#94b8d8', '#b2cde8').map(C.hex2rgb)));
    each([[846, 101], [861, 103], [918, 100]], (x, y) => b.p(x, y - 2, '#ffffff').r(x, y - 1, 2, 1, '#ffffff').r(x - 1, y, 4, 1, '#8a5a3c'));
    for (let i = 0; i < 46; i++) { const x = 676 + i * 10.4, r = 9 + hash2(i, 91) * 9; cloud(b, x, 142 - 9 * rise(x, 40, 220) + hash2(i, 92) * 7, r, ['#b9d0ea', '#dbe8f5', '#f6fafd']); }
    // 云里露出来的近岭，长着一排小松
    each([[742, 30, 150], [812, 22, 156], [966, 26, 155], [1016, 34, 149]], (cx, w, top) => {
      for (let x = cx - w; x < cx + w; x++) { const y = Math.round(top + Math.pow(Math.abs(x - cx) / w, 1.6) * 16 - 3 * crest(x, 9, cx)); b.r(x, y, 1, 176 - y, x < cx ? '#8fb0d2' : '#7497c2').r(x, y, 1, 2 + Math.round(3 * hash2(x >> 1, 7)), x < cx ? '#f4f9fd' : '#c6d9ee'); }
      for (let i = -3; i <= 3; i++) { const x = cx + i * w * 0.24; smallPine(b, Math.round(x), Math.round(top + 5 + Math.pow(Math.abs(i * 0.24), 1.6) * 16), 9 + Math.floor(hash2(i, cx) * 4), '#4f8088'); }
    });
    for (const m of ALPS) paint((x, y) => alp(m, x, y));
    for (let i = 0; i < 40; i++) { const x = 706 + i * 9.4, r = 11 + hash2(i, 95) * 10; if (x < 1060) cloud(b, x, 163 + hash2(i, 96) * 6 - 4 * rise(x, 60, 200), r, ['#a6c1e2', '#d3e2f3', '#ffffff']); }
    const [line, white, soft] = ['#8fb0d8', '#ffffff', '#f4f9fd'].map(C.hex2rgb);
    paint((x, y) => {
      const d = y - lip(x);
      return d < -1 || x < 578 || (x < 646 && d > 5) ? null : d < 0 ? line : d < 3 ? white : y > 180 && (y - 180) / 4 > grain(x, y) ? null : soft;
    });
  }

  // 傍晚、夜里的同一张：照白天那张一种颜色换一种颜色。天的十六档挨着换，别的看深浅换
  const EVE = {
    dusk: [ramp(['#4a58ac', '#7f66b8', '#c274aa', '#f08c88', '#ffb670', '#ffe8a6'], 16), ramp(['#30285a', '#6a5490', '#b684b4', '#efaeb0', '#fff0dc'], 64)],
    night: [ramp(['#02102e', '#051b44', '#0a2e5e', '#154a7a', '#277090', '#4a9aa4'], 16), ramp(['#050b24', '#122a54', '#2c5688', '#7ba6cc', '#f2f8ff'], 64)],
  };
  const rgb = (r, g, b) => (r << 16) | (g << 8) | b, NTH = new Map(SKY.map((c, i) => [rgb(...c), i])), PART = 148;
  const roofline = new Int16Array(1152);                         // 每一竖行，天到哪一行为止
  let later = [];                                                // 四块，各是 { dusk, night }；用到了才画，一帧画一块
  const patch = (i) => later[i] || (later[i] = turn(i));
  function turn(i) {
    const b = Px.window(VIEW + i * PART, 0, PART, 180), made = {};
    vista(b);
    for (const mode in EVE) {
      const c = (made[mode] = Px.make(PART, 180)), img = b.g.getImageData(0, 0, PART, 180), n = PART * 180, d = img.data, [sky, land] = EVE[mode], seen = new Map();
      for (let q = 0; q < n; q++) {
        const at = q * 4, x = b.x + q % PART, y = Math.floor(q / PART), k = rgb(d[at], d[at + 1], d[at + 2]);
        if (!d[at + 3] || y >= lip(x)) { d[at + 3] = 0; continue; }
        let to = seen.get(k);
        if (!to) seen.set(k, to = NTH.has(k) ? sky[NTH.get(k)] : land[Math.round((d[at] * 0.3 + d[at + 1] * 0.55 + d[at + 2] * 0.15) / 255 * 63)]);
        if (NTH.has(k) && y < SEA) roofline[x] = Math.max(roofline[x], y + 1);
        [d[at], d[at + 1], d[at + 2]] = to;
        if (x < 632) d[at + 3] = 255 * clamp((x - 566) / 66, 0, 1);                                            // 西边接着镇上的天，慢慢淡过去
      }
      c.getContext('2d').putImageData(img, 0, 0);
    }
    return made;
  }
  /** 天色晚了，望出去的那一片跟着变；几朵云慢慢飘过去。 */
  function evening(wg, cam, time) {
    const { clock } = G.state, W = wg.canvas.width, eve = clock < 18.6 ? G.Trip.dusk(clock) : clock < 20.1 ? 1 : 0, dark = clamp((clock - 18.6) / 1.4, 0, 1);
    if (cam.y > 180 || cam.x + W < VIEW) return;
    if (later.look !== season()) { later = []; later.look = season(); }
    let fresh = 0;
    if (eve || dark) for (let i = 0; i < 4; i++) {
      const x = VIEW + i * PART - cam.x;
      if (x >= W || x + PART <= 0 || (!later[i] && fresh++)) continue;
      const q = patch(i);
      if (eve && dark < 1) { wg.globalAlpha = eve; wg.drawImage(q.dusk, x, -cam.y); }
      if (dark) { wg.globalAlpha = dark; wg.drawImage(q.night, x, -cam.y); }
    }
    if (eve && dark < 1) {                                                                                     // 太阳往海里落，水上拖着一道碎金
      const x = 806 - cam.x, y = Math.round(70 + (clock - 17.2) * 17), c = sun(), h = Math.min(c.height, SEA - y + 40);
      wg.globalAlpha = eve * (1 - dark);
      if (h > 0) wg.drawImage(c, 0, 0, c.width, h, x - 40, y - 40 - cam.y, c.width, h);
      wg.fillStyle = '#fff0b8';
      for (let i = 0; i < 9; i++) { const w = 2 + Math.round((4 + i * 0.9) * Math.abs(Math.sin(time * 1.1 + i * 2.3))); wg.fillRect(Math.round(x - w / 2 + 2 * Math.sin(i * 4 + time * 0.6)), SEA + 1 + i - cam.y, w, 1); }
    }
    for (let i = 0; i < 5; i++) {
      const x = 600 + G.wrap(i * 137 + time * (1.6 + i * 0.5), 600), c = wisp(i % 3), y = [70, 118, 46, 130, 92][i];
      wg.globalAlpha = 0.86 * clamp((x - 600) / 70, 0, 1) * clamp((1200 - x) / 70, 0, 1) * (1 - 0.8 * dark);
      wg.drawImage(c, Math.round(x) - cam.x - (c.width >> 1), y - cam.y);
    }
    wg.globalAlpha = 1;
    homeland(wg, cam, time, dark);
  }
  /** 天边那一粒自家：红屋顶的小馆，码头修到三级才有灯塔；白天门口的灯隔一会儿也闪一下，海面几点碎光。 */
  const lit3 = () => G.state.buildings.pier >= 3, speck = (tower) => memo('home:' + tower, () => { const b = Px.brush(18, 10).r(6, 6, 5, 3, '#fff3dc').r(6, 5, 5, 1, '#c8553d').p(8, 7, GOLD).r(1, 7, 3, 2, '#f4ead2').r(1, 6, 3, 1, '#7f9cb8'); return (tower ? b.r(15, 1, 2, 8, '#ffffff').r(15, 3, 2, 2, RED).r(15, 0, 2, 1, GOLD) : b).c; });
  function homeland(wg, cam, time, dark) {
    const X = HOME - cam.x, Y = -cam.y;
    if (X < -70 || X > wg.canvas.width + 70) return;
    wg.drawImage(speck(lit3()), X - 6, 100 + Y);
    if (dark > 0.5) return;
    const k = Math.pow(Math.max(0, Math.sin(time * 1.2)), 10);
    wg.fillStyle = `rgba(255,250,214,${k.toFixed(2)})`; wg.fillRect(X - 1, 107 + Y, 7, 1); wg.fillRect(X + 2, 104 + Y, 1, 7);
    for (let i = 0; i < 9; i++) { const x = HOME - 70 + Math.floor(hash2(i, 151) * 140), y = SEA + 1 + Math.floor(hash2(i, 153) * 9), a = Math.sin(time * (1.1 + hash2(i, 155)) + i * 1.9); if (a > 0.3 && y < coast(x) - 1) { wg.fillStyle = `rgba(255,255,255,${(a * 0.8).toFixed(2)})`; wg.fillRect(x - cam.x, y + Y, 2, 1); } }
  }
  const sun = () => memo('sun', () => { const b = Px.brush(80, 80); b.g.drawImage(HAZE(40), 0, 0); return b.ell(40, 40, 11, 11, '#ffd27a').ell(40, 40, 9.6, 9.6, '#fff0b8').ell(39, 39, 7, 7, '#fffbe0').c; });
  const HAZE = Px.halo([[0, '255,226,150', 0.85], [0.35, '255,190,120', 0.42], [1, '255,150,110', 0]], 8);
  const wisp = (v) => memo('wisp:' + v, () => {
    const b = Px.brush(84, 26);
    each([[[24, 16, 15], [42, 13, 19], [60, 17, 14], [33, 18, 17]], [[20, 17, 12], [36, 14, 15], [52, 17, 12]], [[26, 14, 18], [48, 11, 15], [64, 15, 13], [44, 17, 20]]][v], (x, y, r) => cloud(b, x, y, r, ['rgba(190,212,236,.8)', '#e6eff8', '#ffffff']));
    return b.c;
  });

  // ---------- 极光 ----------
  // 三幅帘子，一竖条一竖条叠着亮；帘子打着褶，褶子挤到一处的地方自然亮一些
  const HUES = [['120,90,220', '70,150,220', '70,220,170', '170,255,196'], ['170,96,214', '110,120,232', '70,190,220', '150,246,220'], ['90,96,210', '60,176,204', '96,234,160', '214,255,186']];
  const strand = (n) => memo('strand:' + n, () => {
    const c = Px.make(1, 64), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64);
    HUES[n].forEach((col, i) => q.addColorStop([0.12, 0.42, 0.74, 0.95][i], `rgba(${col},${[0.12, 0.4, 0.78, 1][i]})`));
    q.addColorStop(0, `rgba(${HUES[n][0]},0)`); q.addColorStop(1, `rgba(${HUES[n][3]},0)`);
    g.fillStyle = q; g.fillRect(0, 0, 1, 64);
    return c;
  });
  /** 云海、雪地上淡淡映着的一层，往西慢慢没了。 */
  const glow = () => memo('glow', () => {
    const c = Px.make(520, 150), g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 150), side = g.createLinearGradient(0, 0, 104, 0);
    for (const [at, a] of [[0, 0], [0.25, 0.8], [0.55, 1], [1, 0]]) q.addColorStop(at, `rgba(110,236,190,${a})`);
    g.fillStyle = q; g.fillRect(0, 0, 520, 150);
    side.addColorStop(0, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = side; g.fillRect(0, 0, 520, 150);
    return c;
  });
  // 帘子飘得慢，一秒画六张就够：画在一张比画面宽一点的上头，每帧只贴一次
  const PACE = 6, SPARE = 24, TALL = 104;
  let veil = null;
  function curtains(W, camX, time) {
    const beat = Math.floor(time * PACE);
    if (!veil || veil.W !== W) { const c = Px.make(W + SPARE * 2, TALL, true); veil = { W, c, g: c.getContext('2d'), x: 0, beat: -1 }; }
    if (veil.beat === beat && Math.abs(camX - SPARE - veil.x) <= SPARE) return veil;
    const { g, c } = veil, left = (veil.x = camX - SPARE), right = left + c.width, now = beat / PACE;
    veil.beat = beat;
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, TALL); g.globalCompositeOperation = 'lighter';
    each([[0, 66, 56, 1, 0.42], [1, 46, 42, -0.7, 0.3], [2, 90, 64, 0.6, 0.34]], (n, base, tall, way, power) => {
      const cloth = strand(n), at = (u) => Math.round(u + 15 * Math.sin(u / 41 + now * 0.1 * way + n) + 6 * Math.sin(u / 17 - now * 0.16 + n * 2));
      for (let u = Math.floor((left - 24) / 2) * 2, x = at(u), next; u < right + 24; u += 2, x = next) {
        const wide = Math.max(1, Math.abs((next = at(u + 2)) - x)), l = Math.min(x, next);
        if (l < 604 || l > 1150) continue;
        const foot = base + 10 * Math.sin(u / 73 + now * 0.06 * way + n * 1.7) + 4 * Math.sin(u / 27 - now * 0.11), h = tall * (0.74 + 0.26 * Math.sin(u / 33 + now * 0.17 + n)), end = Math.min(foot, roofline[l]), y = foot - h;
        const a = power * clamp((l - 604) / 60, 0, 1) * (0.66 + 0.34 * Math.sin(u / 9 + now * 0.45 * way + 2 * Math.sin(u / 47))) * (0.3 + 0.7 * Math.pow(Math.sin(u / 170 + now * 0.035 * way + n), 2)) * Math.min(1.5, 2.2 / wide);
        if (end - y < 2 || a < 0.02) continue;
        g.globalAlpha = Math.min(1, a);
        g.drawImage(cloth, 0, 0, 1, 64 * (end - y) / h, l - left, Math.round(y), wide, Math.round(end) - Math.round(y));
      }
    });
    return veil;
  }
  const STARS = Array.from({ length: 110 }, (_, i) => ({ i, x: 604 + Math.floor(hash2(i, 141) * 548), y: Math.floor(Math.pow(hash2(i, 143), 1.35) * 92), v: 0.8 + hash2(i, 147) * 1.8 }));
  function aurora(wg, cam, time, k) {
    const W = wg.canvas.width;
    if (cam.y > 180 || cam.x + W < 600) return;
    for (const { i, x, y, v } of STARS) {                                                                      // 星星，山挡着的不画
      if (x < cam.x || x > cam.x + W || y < cam.y || y >= roofline[x] - 1) continue;
      wg.globalAlpha = k * (0.5 + 0.5 * Math.sin(time * v + i)); wg.fillStyle = i % 5 ? '#fffcec' : '#bedcff'; wg.fillRect(x - cam.x, y - cam.y, i % 11 ? 1 : 2, i % 11 ? 1 : 2);
    }
    wg.globalCompositeOperation = 'lighter';
    if (cam.y < TALL) { const q = curtains(W, cam.x, time); wg.globalAlpha = k; wg.drawImage(q.c, q.x - cam.x, -cam.y); }
    wg.globalAlpha = k * (0.09 + 0.03 * Math.sin(time * 0.4)); wg.drawImage(glow(), 632 - cam.x, 112 - cam.y);
    const turnto = Math.max(0, Math.sin(time * 1.3)), lamps = [[HOME + 2, 107, 5, 0.75]].concat(lit3() ? [[HOME + 10, 100, 4 + 3 * turnto, 0.3 + 0.6 * turnto]] : []);
    for (const [x, y, r, a] of lamps) { wg.globalAlpha = k * a; G.Light.shine(wg, EMBER(r), x - cam.x, y - cam.y); }
    wg.globalAlpha = 1; wg.globalCompositeOperation = 'source-over';
  }
  const EMBER = Px.halo([[0, '255,236,170', 1], [0.4, '255,190,96', 0.6], [1, '255,150,60', 0]], 1);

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
    each(TREES, (x, y) => b.ell(x * 16 + 12, y * 16 + 13, 17, 6, 'rgba(96,128,180,.22)').ell(x * 16 + 10, y * 16 + 14, 12, 3.6, 'rgba(84,116,168,.26)').r(x * 16 + 7, y * 16 + 12, 2, 1, PAL.shadow).r(x * 16 - 2, y * 16 + 13, 20, 1, PAL.shadow).r(x * 16 - 3, y * 16 + 14, 22, 1, PAL.shadow).r(x * 16 - 2, y * 16 + 15, 20, 1, PAL.shadow).r(x * 16 + 7, y * 16 + 16, 2, 1, PAL.shadow));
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
  /** 离雪丘的边（东头、南头）还有多远，过了边是负的。 */
  const shore = (x, y) => Math.min(DEN.x + DEN.w - 2 - x, DEN.y + DEN.h - 1 - y) - 5 - 6 * sway(x + y, 17, 55);
  const GLACIER = ['#12305e', '#1a4078', '#275a98', '#3a78b8', '#5698d2', '#7cb8e4', '#a8d8f2', '#dcf4fc'];
  /** 洞里的墙、地上的光，还有凿不动的那一大片。 */
  function grotto(b) {
    const { x: X, y: Y, w, h } = DEN;
    if (b.x >= X + w || b.y + b.h <= Y || b.y >= Y + h) return;
    const { dn, up } = den(), ink = GLACIER.map(C.hex2rgb), snow = ['#ffffff', '#dfeaf6', '#b2cae8'].map(C.hex2rgb), grain = (x, y) => ((x * 2 + y * 3) % 5) / 5 - 0.4;
    V.patch(b, 0, Y, X + w, h, (x, y) => {
      const i = (y - Y) * w + Math.max(0, x - X), d = x < X ? 99 : dn[i], brim = shore(x, y), tall = 50 + 16 * sway(x, 27, 41) + 5 * sway(x, 6, 42), lip = Y + 9 + 5 * sway(x, 19, 43) + 2 * sway(x, 5, 44);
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

  // ---------- 小鹿 ----------
  const COAT = '#c8813f', SUN = '#e6ae70', BACK = '#935a2d', CREAM = '#fbeed8', HOOF2 = '#4a3038', EAR = '#f4bfa6', INK = '#2a2430', CORD = '#d8455a';
  /** 正脸，(x, y) 是脸当中；perk 是耳朵竖着。 */
  function face(b, x, y, perk) {
    for (const d of [-1, 1]) {
      if (perk) b.ell(x + d * 4.6, y - 5, 1.9, 3.6, COAT).ell(x + d * 4.6, y - 4.6, 0.9, 2.4, EAR);
      else b.ell(x + d * 7, y - 2.4, 3.3, 1.9, COAT).ell(x + d * 7, y - 2.2, 2, 1, EAR);
    }
    b.ell(x, y, 5, 4.4, COAT).ell(x - 0.8, y - 1.6, 3.4, 2.2, SUN).ell(x, y + 2.4, 2.7, 1.9, CREAM).r(x - 1, y + 1, 2, 1, INK).p(x - 1, y - 3, CREAM).p(x + 1, y - 2, CREAM);
    for (const d of [-4, 2]) b.r(x + d, y - 1, 2, 2, INK).p(x + d, y - 1, '#ffffff');
    b.p(x - 4, y + 2, '#f0a48c').p(x + 3, y + 2, '#f0a48c');
  }
  /** 侧脸，朝左。 */
  function profile(b, x, y, back) {
    if (back) b.line(x + 3, y - 2, x + 8, y - 3, COAT).line(x + 3, y - 1, x + 8, y - 2, COAT).line(x + 4, y - 2, x + 7, y - 2, EAR); else b.line(x + 1, y - 3, x + 1, y - 7, BACK).line(x + 3, y - 3, x + 6, y - 7, COAT).line(x + 4, y - 3, x + 7, y - 7, COAT).line(x + 4, y - 4, x + 6, y - 6, EAR).p(x + 7, y - 8, COAT);
    b.ell(x + 1, y, 4.2, 3.6, COAT).ell(x + 0.6, y - 1.4, 3, 1.8, SUN).ell(x - 3, y + 1.4, 2.4, 1.7, CREAM).r(x - 5, y, 1, 2, INK).r(x - 1, y - 1, 1, 2, INK).p(x - 1, y - 1, '#ffffff').p(x + 1, y + 1, '#f0a48c');
  }
  const horn = (b, x, y) => b.line(x - 5, y + 1, x + 5, y, '#c9a678').line(x - 5, y, x - 6, y - 4, '#c9a678').line(x - 2, y, x - 3, y - 3, '#f0dcb4').line(x + 5, y, x + 6, y - 3, '#c9a678');
  const STEP = [[0, 0], [-2, 2], [-1, 1], [2, -2], [1, -1]];
  /** pose 见 places/snowdeer.js；way 是 side（头朝左）、up、down；f 是走到第几步，站着时是动耳朵、嚼东西的那一帧；own 是拴了红绳的，bone 是嘴里叼着角。 */
  const fawn = (pose, way, f, own, bone) => memo(`fawn:${pose}:${way}:${f}:${own}:${bone}`, () => {
    const walk = pose === 'walk', [p, q] = walk ? STEP[1 + f] : STEP[0], up = walk && f % 2 ? 1 : 0;
    if (way !== 'side') {
      const b = Px.brush(26, 29), y = 28 - up, front = way === 'down', leg = (x, k) => b.r(x, 20, 2, 7 - k, k ? BACK : COAT).r(x, 26 - k, 2, 2, HOOF2);
      leg(9, p > 0 ? 2 : 0); leg(15, p < 0 ? 2 : 0);
      b.ell(13, y - 11, 5, 5.2, COAT).ell(12, y - 13, 3.4, 2.6, SUN);
      if (front) { b.ell(13, y - 9, 2.8, 3.4, CREAM); if (own) b.r(10, y - 13, 6, 1, CORD).p(13, y - 12, GOLD); face(b, 13, y - 18, pose === 'alert'); if (bone) horn(b, 13, y - 14); }
      else {
        for (const [sx, sy] of [[10, -14], [13, -15], [16, -13]]) b.p(sx, y + sy, CREAM);
        b.ell(13, y - 9, 3.2, 2.6, CREAM).ell(13, y - 11, 1.8, 2.4, walk || pose === 'nose' ? CREAM : COAT);
        for (const d of [-1, 1]) b.ell(13 + d * 6.6, y - 20, 3.2, 1.8, COAT);
        b.ell(13, y - 18, 4.6, 4, COAT).ell(12.2, y - 19.4, 3, 2, SUN);
        if (own) b.r(10, y - 14, 6, 1, CORD);
      }
      return out(b);
    }
    const b = Px.brush(32, 31), low = pose === 'graze' || pose === 'nose', leg = (x, k, col, h = 9) => b.r(x + (k > 0 ? 1 : 0), 21, 2, 4, col).r(x + k, 24, 2, h - 5 - (Math.abs(k) > 1 ? 1 : 0), col).r(x + k, 28 - (Math.abs(k) > 1 ? 1 : 0), 2, 2, HOOF2);
    leg(15, q, BACK); leg(24, p, BACK);
    if (pose === 'nose') b.line(12, 21, 9, 23, COAT).line(12, 22, 9, 24, COAT).r(9, 24, 2, 3, COAT).r(9, 26, 2, 2, HOOF2); else leg(12, p, COAT);
    leg(21, q, COAT);
    const y = 17 - up;
    b.ell(18, y, 7.6, 4.8, COAT).ell(22, y + 1.6, 3.4, 3.8, COAT).ell(17, y - 1.8, 6.4, 2.4, SUN).ell(16.6, y + 3.6, 5, 1.4, CREAM);
    each([[14, -2], [17, -3], [20, -2], [23, -1], [16, 0], [19, 0], [22, 1]], (x, d) => b.r(x, y + d, d === -3 ? 2 : 1, 1, CREAM));
    if (pose === 'alert' || pose === 'nose') b.ell(26, y - 5, 1.7, 2.8, CREAM).p(26, y - 7, COAT); else b.ell(26, y - 1 + (f % 2 && !walk ? -1 : 0), 1.8, 2.4, COAT).p(26, y + 1, CREAM);
    if (low) {
      const d = pose === 'graze' ? f % 2 : 0;
      b.line(12, y - 1, 7, y + 5 + d, COAT).line(13, y - 1, 8, y + 5 + d, COAT).line(12, y + 1, 7, y + 6 + d, COAT).line(14, y, 9, y + 6 + d, COAT).line(12, y - 2, 8, y + 3, SUN);
      if (own) b.line(9, y + 1, 11, y + 4, CORD).p(9, y + 5, GOLD);
      profile(b, 6, y + 7 + d, true);
      if (pose === 'nose' && f % 2) b.p(0, 27, '#ffffff').p(2, 25, '#ffffff').p(1, 29, '#ffffff');
    } else if (pose === 'eat') {
      b.line(13, y - 2, 8, y - 3, COAT).line(13, y - 1, 8, y - 2, COAT).line(13, y, 9, y - 1, COAT).line(13, y + 1, 9, y, COAT);
      if (own) b.r(10, y - 4, 1, 4, CORD).p(10, y, GOLD);
      profile(b, 6, y - 3 + f % 2, false);
    } else {
      b.ell(12.6, y - 3.6, 3, 4.4, COAT).ell(12, y - 4.6, 1.8, 3, SUN);
      if (own) b.r(10, y - 4, 5, 1, CORD).p(11, y - 3, GOLD);
      if (pose === 'look' || pose === 'alert') { face(b, 10, y - 8 - (pose === 'alert' ? 1 : 0), pose === 'alert'); if (bone) horn(b, 10, y - 4); }
      else { profile(b, 9, y - 8, f % 2 && !walk); if (bone) horn(b, 5, y - 5); }
    }
    return out(b);
  });
  const deer = (o, t, env) => {
    const d = G.Deer.it, { a, pose } = d, s = env.state, own = G.Deer.tame(s) ? 1 : 0, bone = own && G.Outing.wants(s, 'deer') && (pose === 'stand' || pose === 'walk' || pose === 'look') ? 1 : 0;
    const way = a.dir === 'up' || a.dir === 'down' ? (pose === 'walk' || pose === 'stand' ? a.dir : 'side') : 'side';
    const f = pose === 'walk' ? Math.floor(a.anim * 9) % 4 : pose === 'eat' || pose === 'nose' ? slow(t * 5, 0) : slow(t * 1.3, 2), c = fawn(pose, way, f, own, bone);
    return way === 'side' && a.dir === 'right' ? right(c) : c;
  };
  const turned = new WeakMap(), right = (c) => { if (!turned.has(c)) turned.set(c, Px.flipX(c)); return turned.get(c); };

  // ---------- 狗拉的雪橇 ----------
  function husky(b, x, y, coat, step, way) {                       // (x, y) 是脚底下左边那一点
    const [p, q] = STEP[step], hop = step % 2;
    if (way === 'side') {
      for (const [lx, k, c] of [[6, q, dim(coat, 0.3)], [14, p, dim(coat, 0.3)], [4, p, coat], [12, q, coat]]) b.line(x + lx, y - 4, x + lx + k, y - 1, c).line(x + lx + 1, y - 4, x + lx + k + 1, y - 1, c).r(x + lx + k, y - 1, 2, 1, '#ffffff');
      y -= hop;
      b.line(x + 15, y - 8, x + 17, y - 12, coat).line(x + 16, y - 8, x + 18, y - 12, coat).r(x + 16, y - 13, 2, 2, '#ffffff');
      b.ell(x + 9, y - 6.6, 6.6, 3.2, coat).ell(x + 8.4, y - 5, 5, 1.6, '#ffffff').ell(x + 3.4, y - 9.4, 3.6, 3.2, coat).ell(x + 1.6, y - 8.4, 2.4, 1.8, '#ffffff').r(x - 1, y - 9, 1, 1, INK).p(x + 2, y - 11, '#5fb0e0');
      b.r(x + 3, y - 14, 2, 3, coat).r(x + 6, y - 13, 2, 3, coat).p(x + 3, y - 12, EAR).r(x + 7, y - 10, 1, 6, CORD).p(x + 1, y - 6, hop ? '#e8707a' : '#ffffff');
      return;
    }
    const leg = (lx, k) => b.r(x + lx, y - 5, 2, 5 - k, coat).r(x + lx, y - 1 - k, 2, 1, '#ffffff');
    leg(2, p > 0 ? 2 : 0); leg(7, p < 0 ? 2 : 0); y -= hop;
    b.ell(x + 5.5, y - 7, 4.4, 4.6, coat);
    if (way === 'up') return void b.ell(x + 5.5, y - 12, 3.8, 3.2, coat).r(x + 2, y - 17, 2, 3, coat).r(x + 7, y - 17, 2, 3, coat).line(x + 5, y - 7, x + 6 + hop, y - 11, '#ffffff').line(x + 6, y - 7, x + 7 + hop, y - 11, coat).r(x + 2, y - 9, 7, 1, CORD);
    b.ell(x + 5.5, y - 5.4, 2.6, 2.8, '#ffffff').r(x + 2, y - 8, 7, 1, CORD).ell(x + 5.5, y - 12, 4.2, 3.6, coat).r(x + 1, y - 17, 3, 3, coat).r(x + 7, y - 17, 3, 3, coat).p(x + 2, y - 15, EAR).p(x + 8, y - 15, EAR);
    b.ell(x + 5.5, y - 10.6, 2.8, 2.2, '#ffffff').p(x + 3, y - 13, '#5fb0e0').p(x + 7, y - 13, '#5fb0e0').r(x + 5, y - 11, 1, 1, INK).r(x + 5, y - 9, 1, hop ? 2 : 1, '#e8707a');
  }
  const DOGS = ['#6f7a90', '#8a6f5f'];
  const dogsled = (step, way) => memo(`dogsled:${step}:${way}`, () => {
    if (way === 'side') {
      const b = Px.brush(98, 25);
      b.line(24, 16, 38, 15, '#8a5a3c').line(16, 14, 36, 14, '#8a5a3c');
      husky(b, 10, 21, DOGS[1], step && 1 + (step + 1) % 4, 'side'); husky(b, 1, 24, DOGS[0], step, 'side');
      b.r(37, 22, 30, 2, WOODD).line(37, 22, 33, 17, WOODD).line(38, 22, 34, 17, WOOD).r(43, 18, 2, 4, WOOD).r(60, 18, 2, 4, WOOD).r(37, 11, 28, 8, '#c8483a').r(37, 11, 28, 2, '#f09a7a').r(37, 17, 28, 2, '#8f302a').r(37, 14, 28, 1, GOLD).line(65, 18, 69, 3, WOOD).line(66, 18, 70, 3, WOODD).r(67, 2, 4, 2, WOODL);
      b.ell(51, 11, 12, 3, '#8a6a5a').ell(50, 10, 10, 2.2, '#c9a27a');
      return out(b);
    }
    const b = Px.brush(30, 46), up = way === 'up', y = up ? 44 : 24;
    const team = () => { husky(b, 2, up ? 20 : 44, DOGS[0], step, way); husky(b, 16, up ? 21 : 45, DOGS[1], step && 1 + (step + 1) % 4, way); };
    if (up) { team(); b.line(7, 14, 12, 26, '#8a5a3c').line(21, 14, 17, 26, '#8a5a3c'); }
    b.r(5, y - 18, 2, 19, WOODD).r(23, y - 18, 2, 19, WOODD).r(7, y - 17, 16, 15, '#c8483a').r(7, y - 17, 16, 2, '#f09a7a').r(7, y - 4, 16, 2, '#8f302a').ell(15, y - 9, 7, 4.6, '#8a6a5a').ell(14.4, y - 10, 5.6, 3.2, '#c9a27a');
    if (!up) { b.line(12, 24, 8, 34, '#8a5a3c').line(17, 24, 21, 34, '#8a5a3c'); team(); }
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
  const mouth = (x, y) => box(x, y, 494 + 3 * sway(y, 9, 71), 515 + 3 * sway(x, 7, 72), 580, 581, 20);
  /** 雪丘的一块，176 见方；进了洞就淡掉。 */
  const roof = (i, j) => memo(`roof:${i}:${j}`, () => {
    const b = Px.window(i * 176, 336 + j * 176, 176, 176), tint = ['#ffffff', '#f1f6fb', '#dfe9f3', '#c4d7ef', '#9dbbe0', '#5f93cc', '#2f62a0', '#bfe4f6'].map(C.hex2rgb);
    V.patch(b, 0, 336, 528, 352, (x, y) => { const v = soft(x, y, 26, 74); return hash2(x, y) > 0.985 ? tint[3] : v > 0.62 ? tint[2] : v > 0.44 ? tint[1] : tint[0]; });
    V.relief(b, DUNES, FACE.map((c, k) => (k === 4 ? '#f1f6fb' : k < 4 ? C.mix(c, '#f1f6fb', 0.25) : c)), { rim: '#ffffff' });
    for (let k = 0; k < 34; k++) smallPine(b, k * 15.6 + hash2(k, 13) * 8, 366 + hash2(k, 15) * 7, 20 + hash2(k, 18) * 8, k % 2 ? '#3f7a72' : '#356a66');      // 镇子南边原来就有的那一排
    for (const [x, y, n, lean] of [[112, 452, 26, 0.5], [236, 470, 30, -0.35], [352, 452, 22, 0.4], [180, 566, 28, -0.4], [420, 560, 24, 0.35], [300, 640, 24, 0.4]]) for (let s = -n; s <= n; s++) {      // 几道裂缝，透出底下的蓝
      const w = Math.round(2.2 * Math.sqrt(1 - (s / n) ** 2) + 1.2 * sway(s, 4, x)), cy = Math.round(y + s * lean + 2.4 * Math.sin(s / 9 + x) + 2 * sway(s, 6, y));
      b.r(x + s, cy - w - 1, 1, 1, '#ffffff').r(x + s, cy - w, 1, w, '#2f62a0').r(x + s, cy, 1, w, '#5698d2').r(x + s, cy + w, 1, 1, '#c4e8f8');
    }
    each(TUFTS, (x, y, h) => smallPine(b, x, y, h, FIR[1 + (x & 1)]));
    each([[206, 440, 9, 12], [52, 560, 8, 11], [330, 478, 9, 12], [468, 540, 9, 13], [250, 560, 8, 10], [408, 650, 9, 12]], (x, y, w, h) => crag(b, x, y, w, h, x));
    const d = b.g.getImageData(0, 0, 176, 176), q = d.data;
    for (let k = 0; k < q.length; k += 4) {                                                                                            // 东头的边、洞口
      const x = b.x + (k / 4) % 176, y = b.y + Math.floor(k / 4 / 176), e = shore(x, y);
      if (e > 0 && mouth(x, y) && !mouth(x, y - 1 - 7 * hash2(x >> 1, 75) * (x & 1 ? 0.6 : 1))) { [q[k], q[k + 1], q[k + 2]] = tint[x & 1 ? 7 : 0]; continue; }      // 洞口垂下来的冰凌
      if (e <= 0 || mouth(x, y)) { q[k + 3] = 0; continue; }
      const c = mouth(x, y + 3) || mouth(x + 2, y) ? tint[7] : mouth(x, y - 3) ? tint[0] : mouth(x, y + 9) || mouth(x + 6, y) ? tint[5] : mouth(x + 9, y + 2) ? tint[4] : e < 2 ? tint[4] : e < 7 ? tint[3] : null;
      if (c) [q[k], q[k + 1], q[k + 2]] = c;
    }
    b.g.putImageData(d, 0, 0);
    return b.c;
  });
  let lift = 0, clock = 0;                                       // 雪丘掀开了几成；上一帧是几秒
  const inside = (p) => p.x < 524 && p.y > 340;
  /**
   * 洞里比外头暗：一层深蓝，灯照着的地方是空的。这一层跟着地图不动，先画好；每帧只再挖开她身边那一圈。
   * 天黑了整张画面都暗，就不用这一层了。
   */
  const GLOOM = { x: 0, y: DEN.y + 12, w: 526, h: 340 }, HOLE = Px.halo([[0, '0,0,0', 0.95], [0.55, '0,0,0', 0.5], [1, '0,0,0', 0]], 2);
  const gloom = () => memo('gloom', () => {
    const c = Px.make(GLOOM.w, GLOOM.h);
    G.Light.veil(c.getContext('2d'), GLOOM.w, GLOOM.h, GLOOM, 1, G.map.lights.concat(LAMPS.map(([x, y]) => ({ x, y: y - 4, r: 58 }))));
    return c;
  });
  let murk = null;
  function dim2(wg, cam) {
    const R = G.Render, a = 0.4 * lift - G.Light.dark(G.state.clock), p = G.player;
    if (a <= 0) return;
    murk = R.sheet(murk);
    const g = murk.getContext('2d');
    g.clearRect(0, 0, murk.width, murk.height); g.drawImage(gloom(), GLOOM.x - cam.x, GLOOM.y - cam.y);
    g.globalCompositeOperation = 'destination-out'; G.Light.shine(g, HOLE(34), p.x - cam.x, p.y - 10 - cam.y); g.globalCompositeOperation = 'source-over';
    wg.globalAlpha = a; wg.drawImage(murk, 0, 0); wg.globalAlpha = 1;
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
    evening(wg, cam, time);
    if (lift > 0 && cam.y < 520) for (let i = 0; i < 4; i++) {
      const way = i % 2 ? 1 : -1, span = 392, k = G.wrap(time * (7 + i * 2.3) * way + i * 131, span), x = 28 + k, foot = crown()[Math.round(x) - DEN.x], c = ghost(i % 3);
      if (!foot) continue;
      const y = foot - 27 - (i % 3) * 5 + 4 * Math.sin(time * 0.5 + i * 2), a = Math.min(1, k / 30, (span - k) / 30);
      wg.globalAlpha = a; wg.save(); wg.translate(Math.round(x) - cam.x, Math.round(y) - cam.y); if (way > 0) wg.scale(-1, 1); wg.drawImage(c, -(c.width >> 1), 0); wg.restore(); wg.globalAlpha = 1;
    }
  }

  // ---------- 面板里的两张：冰墙，望筒里的家 ----------
  const SA = (G.SnowArt = { VIEW: { w: 180, h: 118, r: 54 }, YARD: { w: 300, h: 140, door: 156 } });
  /** 一笔一点一点地走过去，隔一个像素一个点。 */
  SA.track = (i) => memo('track:' + i, () => {
    const { at } = G.Carve.STROKES[i], list = [];
    for (let j = 1; j < at.length; j++) { const [ax, ay] = at[j - 1], [bx, by] = at[j], n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let k = j > 1 ? 1 : 0; k <= n; k++) list.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]); }
    return list;
  });
  /** 刻进冰里的一截：右下一道暗，当中亮，gold 是描齐了。 */
  SA.cut = (g, pts, gold) => {
    for (const [d, w, col] of [[1, 2, '#1a4078'], [0, 2, gold ? '#ffe9a0' : '#e8f8ff']]) { g.fillStyle = col; for (const [x, y] of pts) g.fillRect(Math.round(x) + d, Math.round(y) + d, w, w); }
    g.fillStyle = '#ffffff'; for (const [x, y] of pts) g.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  /** 刻着鱼的冰墙，描到第 n 笔。冰一年一层，没描的只剩浅浅的痕。 */
  SA.ice = (n) => memo('wall:' + n, () => {
    const F = G.Carve, ink = GLACIER.map(C.hex2rgb), b = Px.brush(F.W, F.H), whole = n >= F.STROKES.length;
    b.put(Px.gen(F.W, F.H, (x, y) => {
      const bend = x + 6 * sway(y, 29, 301) + 3 * sway(y, 9, 302), edge = Math.min(x, F.W - 1 - x, y * 1.3, (F.H - 1 - y) * 1.3), v = soft(bend * 0.6, y, 22, 303);
      const crack = Math.abs(sway(x + y * 0.7, 43, 305) - sway(y * 1.4 - x * 0.3, 37, 306));
      if (crack < 0.006) return ink[5];
      return ink[clamp(Math.floor(3.1 + v * 1.7 - (y / F.H) * 1.2 + (sway(bend, 11, 307) - 0.5) * 1.1 - Math.max(0, 9 - edge) * 0.22 + grain(x, y) * 0.9), 0, 6)];
    }), 0, 0);
    for (let i = 0; i < 26; i++) { const x = 6 + hash2(i, 311) * 148, y = 6 + hash2(i, 313) * 76, r = 0.8 + hash2(i, 315) * 1.8; b.ell(x, y, r, r, 'rgba(168,216,242,.5)').p(x - r * 0.4, y - r * 0.5, '#f4fcff'); }      // 冻在里头的气泡
    F.STROKES.forEach((q, i) => { if (i < n) SA.cut(b.g, SA.track(i), whole); else SA.track(i).forEach(([x, y], k) => { if (k % 5 < 2) b.p(Math.round(x), Math.round(y), i === n ? '#a8d8f2' : '#6fa9d8'); }); });
    if (whole) for (let i = 0; i < 5; i++) b.r(148, 80 - i * 7, i === 4 ? 8 : 5, 1, i === 4 ? '#ffe9a0' : '#a8d8f2').r(149, 81 - i * 7, i === 4 ? 8 : 5, 1, '#1a4078');
    return b.c;
  });

  const HOURS = { day: ['#5fb0dc', '#8fcbe6', '#c4e4ea', '#eef4dc'], dusk: ['#5a5aa8', '#a870a8', '#f0907a', '#ffd08a'], night: ['#0c1236', '#121a48', '#1f2c62', '#34508a'] }, DEEP = { day: ['#4f9fc8', '#79c4da', '#aee2e4'], dusk: ['#8f7ab0', '#d08a96', '#f4b48a'], night: ['#1a2a5c', '#22386e', '#2f4c84'] };
  const EARTH = { autumn: ['#8f9a52', '#b98952'], snow: ['#eef4fa', '#d3dfec'], spring: ['#79b253', '#c79a62'], summer: ['#5fa14a', '#b98952'] };
  /** 从山顶望见的自家：她眼下的小馆，海，码头，修了灯塔就有灯塔。when 是 day、dusk、night。 */
  SA.yard = (s, when) => {
    const { w: W, h: H, door } = SA.YARD, kit = G.Scenery.kit, look = G.Year.look(s) || 'autumn', lv = s.buildings.restaurant, b = Px.brush(W, H), [grass, soil] = EARTH[look], front = kit.shop(lv), snowy = look === 'snow' ? G.Objects.kit.snowed(front, 2) : front;
    b.put(Px.bands(W, 56, HOURS[when], 0.25), 0, 0).put(Px.bands(W, 30, DEEP[when], 0.25), 0, 54).r(0, 54, W, 1, DEEP[when][0]);
    if (when === 'day') each([[40, 20, 15], [58, 24, 11], [226, 14, 16], [210, 18, 10]], (x, y, r) => puff(b, x, y, r, '#ffffff', '#d4e6ee'));
    b.r(236, 74, 64, 4, WOOD).r(236, 74, 64, 1, WOODL); for (let x = 240; x < 300; x += 12) b.r(x, 78, 2, 6, WOODD);
    if (s.buildings.pier >= 3) b.r(276, 44, 9, 30, '#fff8e8').r(283, 44, 2, 30, '#d6cfc4').r(276, 52, 9, 5, RED).r(276, 64, 9, 5, RED).r(275, 42, 11, 2, PAL.iron).r(277, 36, 7, 6, '#ffe9a0').r(276, 34, 9, 2, RED);
    for (let x = 0; x < W; x++) { const y = Math.round(82 + 2 * Math.sin(x / 17) + Math.sin(x / 6)); b.r(x, y, 1, 4, '#ecd29a').r(x, y - 1, 1, 1, '#f4fbf4').r(x, y + 4, 1, H - y, grass).p(x, y + 4, dim(grass, 0.12)); }
    b.r(0, 124, W, 12, soil).r(0, 124, W, 1, lit(soil, 0.3)).r(0, 135, W, 1, dim(soil, 0.25)); for (let i = 0; i < 90; i++) b.p(hash2(i, 321) * W, 90 + hash2(i, 323) * 48, dim(i % 2 ? grass : soil, 0.12));
    each([[14, 0], [34, 1], [104, 2], [214, 0], [232, 1], [262, 2]], (x, v) => kit.treeAt(b, v, look, x, 112 + (x % 7)));
    const home = G.Objects.sprite({ kind: 'cottage', x: 0, y: 0, w: 3, h: 3 }, { state: s, time: 0, frame: 0, look, busy: 0 });
    if (home) b.put(home.c, 70 - (home.c.width >> 1), 124 - home.c.height);
    b.put(snowy, door - (snowy.width >> 1), 126 - snowy.height);
    if (when === 'dusk') b.r(0, 84, W, H - 84, 'rgba(120,60,110,.2)');
    const lamps = front.lights.map((l) => ({ x: door - (front.width >> 1) + l.x, y: 126 - front.height + l.y, r: l.r }));
    return { c: b.c, lamps: lamps.concat({ x: 72, y: 112, r: 20 }), top: 126 - front.height };
  };
  /** 望筒口：四周是黑的，当中一个圆，一圈铜边。 */
  SA.tube = () => memo('tube', () => {
    const { w, h, r } = SA.VIEW, cx = w / 2, cy = h / 2;
    return Px.gen(w, h, (x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - r; return d < -5 ? null : d < 0 ? [16, 20, 44, d > -2 ? 170 : 80] : d < 3 ? (x + y < cx + cy ? [240, 200, 110, 255] : [168, 118, 50, 255]) : d < 4 ? [90, 60, 40, 255] : [26, 22, 38, 255]; });
  });

  /** 脚底下的雪板，连着手里两根雪杖：头朝左的一张，背影、正脸各一张。 */
  const planks = (way) => memo('planks:' + way, () => {
    const SKI = '#d8453a', TIP = '#f6d9a0', ROD = '#5f7090', ring = (b, x, y) => b.r(x - 1, y, 3, 1, '#2f3b52');
    if (way === 'side') {
      const b = Px.brush(30, 15);
      b.line(17, 3, 27, 11, ROD).line(16, 3, 26, 11, '#9fb0c8'); ring(b, 26, 11);
      for (const [x, y, col] of [[3, 11, dim(SKI, 0.25)], [1, 13, SKI]]) b.r(x + 2, y, 23, 1, col).r(x + 2, y + 1, 23, 1, dim(col, 0.35)).r(x + 1, y - 1, 2, 1, TIP).p(x, y - 2, TIP).r(x + 10, y - 1, 5, 1, '#2f3b52');
      return out(b);
    }
    const b = Px.brush(22, 22), tip = way === 'up' ? 0 : 19;
    for (const s of [-1, 1]) {
      const x = s < 0 ? 7 : 12; b.r(x, 1, 3, 20, SKI).r(x + 2, 1, 1, 20, dim(SKI, 0.3)).r(x, tip + (way === 'up' ? 0 : 1), 3, 2, TIP);
      b.line(s < 0 ? 4 : 17, 5, s < 0 ? 1 : 20, 15, '#9fb0c8'); ring(b, s < 0 ? 1 : 20, 15);
    }
    return out(b);
  });

  // 游记里自己画的三张：山顶两张，她背着身望着天边；还有它，从手心里吃
  const her = (s, way) => G.Sprites.char(G.Sprites.her(s))[way][0];
  const gazing = (b, s) => { for (let x = 0; x < 116; x++) { const y = 69 + Math.round(3 * sway(x, 29, 161)); b.r(x, y, 1, 10, '#f4f9fd').r(x, y, 1, 1, '#ffffff').r(x, y - 1, 1, 1, '#8fb0d8'); } return b.put(her(s, 'up'), 16, 49).c; };
  const cards = {
    sea: (b, s) => { const cam = { x: 834, y: 58 }, q = Px.window(cam.x, cam.y, 116, 76); vista(q); b.put(q.c, 0, 0); homeland(b.g, cam, 1.3, 0); return gazing(b, s); },
    aurora: (b, s) => { const cam = { x: 834, y: 46 }; for (const i of [1, 2]) b.put(patch(i).night, VIEW + i * PART - cam.x, -cam.y); homeland(b.g, cam, 0, 1); aurora(b.g, cam, 3, 1); return gazing(b, s); },
    deer: (b, s) => {
      const q = Px.window(724, 600, 116, 76), c = fawn('eat', 'side', 0, 1, 0);
      b.r(0, 0, 116, 76, '#eef4fa'); woods(q); b.put(q.c, 0, 0);
      each([[-6, 0, 0], [28, -12, 2], [84, -4, 1]], (x, y, v) => b.put(fir(v), x, y));
      b.ell(43, 66, 5, 2, SHADE).ell(66, 65, 9, 2, SHADE);
      return b.put(her(s, 'right'), 35, 44).put(c, 53, 68 - c.height).c;
    },
  };

  const town = A.of('snow').night;                               // 镇子天上那一道淡的
  A.add('snow', {
    under, over, heaven: 544, air: (p) => (inside(p) || (p.y < 210 && p.x > 600) ? '' : '飘雪'),      // 洞里、云上头，落不着雪
    night: (wg, cam, time, k) => { town(wg, cam, time, k); aurora(wg, cam, time, k); },
    smoke: A.of('snow').smoke.concat([[1094, 128, 26]]),
    sounds: { bark: (_, { tone, noise }) => { for (const d of [0, 0.2]) { tone('sawtooth', 460, 210, 0.09, 0.06, d); noise(0.07, 0.16, 900, 1.2, d); } } },
    land: (b) => { vista(b); mountain(b); woods(b); grotto(b); },
    ground: Object.assign({}, A.of('snow').ground, { parts: [
      { at: [0, 21, 33, 22], grass: ['#bfe2f5', '#a6d2ed', '#8cc0e4', '#6a9fd0'], tuft: '#78aede', flowers: ['#ffffff', '#dcf4fc', '#ffffff', '#c4e8f8'], ice: ['#f8feff', '#cdf0fa', '#a2dcf0', '#74bcde'] },
    ] }),
    wild, cards,
    sprites: {
      signs, snowbar: (o) => snowbar(o.v), skis: (o, t) => skis(slow(t * 2, 0)), igloo, rope, cairn: (o, t) => cairn(slow(t * 3, 1)), snowbench, scope, hut,
      fir: (o) => fir((o.x * 3 + o.y) % 3), boughs: (o) => boughs(o.v), stump: () => stump((G.Deer.it && G.Deer.it.bait && !G.Deer.it.bait.hand && G.Deer.it.bait.it) || ''), drift,
      dogsled: () => right(dogsled(0, 'side')), icefish: (o, t, env) => icefish(G.Carve.done(env.state), slow(t * 2, 1)), deer, plug, spires: (o) => spires(o.v), icelamp: (o, t) => icelamp(o.v, slow(t * 2, o.v)),
    },
    out: {
      board: planks, stand: true,
      steed: { draw: dogsled, seat: 8, low: (way) => (way === 'down' ? 24 : 3) },
      mound: lump, soil: ['#ffffff', '#c4e8f8', '#8cc4e8'], gems: [['#4a8fc8', '#a9dcf4', '#ffffff'], ['#5f86d0', '#b9ccf6', '#ffffff'], ['#3f9ab0', '#a4e8ec', '#ffffff']],
      lane: ['#ffffff', '#e8f1fa', '#d6e5f3', '#ffffff', '#93b2da'], ridge: ['#ffffff', '#dce9f6', '#86a8d6'], dust: ['#ffffff', '#e6f0fa', '#cfe0f2'], mark: ['rgba(110,142,196,.6)', 'rgba(255,255,255,.7)'],
    },
    gallery: () => [['路牌', signs()], ['雪堆', snowbar(0)], ['雪堆', snowbar(1)], ['雪板', skis(0)], ['雪屋', igloo()], ['红绳', rope()], ['石堆', cairn(0)], ['长凳', snowbench()], ['望筒', scope()], ['石屋', hut()], ...[0, 1, 2].map((v) => ['大松', fir(v)]), ['松枝', boughs(0)], ['松枝', boughs(1)], ['树桩', stump('')], ['树桩', stump('berry')], ['雪堆', drift()], ['冰塞', plug()], ...[0, 1, 2].map((v) => ['冰柱', spires(v)]), ['冰灯', icelamp(0, 0)],
      ['冰墙上的鱼', icefish(3, 0)], ...['stand', 'look', 'alert', 'graze', 'eat', 'nose'].map((q) => ['小鹿', fawn(q, 'side', 0, 0, 0)]), ...['side', 'down', 'up'].map((w) => ['跟熟了', fawn('walk', w, 1, 1, 0)]), ['叼着角', fawn('stand', 'side', 0, 1, 1)], ...['side', 'down', 'up'].map((w) => ['狗拉雪橇', dogsled(1, w)]), ...['side', 'down', 'up'].map((w) => ['脚下的雪板', planks(w)])],
  });
})(globalThis.G = globalThis.G || {});
