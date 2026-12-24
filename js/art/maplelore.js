// 枫桥那条线的四幅画（渡口还伞、伞铺、寺里敲钟、桥心数渔火），夜里从桥心望出去的那条河，和自己画的几张明信片。
// 话在 story/maplelore.js；画法、零件跟 art/scenery.js 一样，地面都在六成高的地方，底下留给字幕。数渔火的面板（ui/maple.js）用的也是这条河。
(function (G) {
  'use strict';

  const ID = 'maple', { Px, Sprites: S, TownArt: A, hash2, clamp, lerp } = G, M = G.MapleArt, { lit, mix } = G.Color;
  const { NIGHT, still, part, fade, ridge, stars, moon, glints, night, treeAt, lay, ease, out, cast, since, indoors } = G.Scenery.kit;
  const { WOOD, WOODD, WOODL, PALE, STONE, RED, GOLD, INK, tint } = M.kit, { parasol, streak, shade, LOW, HOT, RIPE } = M, each = (list, fn) => list.forEach((q) => fn(...q));
  const HER = '阿渔', HIM = '阿舟', SAO = '摇船的大嫂', LU = '小橹', SAN = '卖伞的老伯', SHU = '小沙弥无数', SENG = '耳背的老和尚', MAN = '赶路的书生';
  const LOOKS = { [SAO]: A.LOOKS.dasao, [LU]: S.CAST[918], [SAN]: S.CAST[412], [SHU]: A.LOOKS.wushu, [SENG]: A.LOOKS.laoheshang, [MAN]: S.CAST[919] }, { put } = cast((n) => LOOKS[n]);
  const home = (s) => s.tale.home > 0, season = (s) => G.Year.look(s) || 'autumn', bar = (g) => (x, y, w) => g.fillRect(Math.round(x), Math.round(y), w, 1);

  // ---------- 夜里那条河 ----------
  // 站在桥心往下游看：两岸人家挨着往远处去，河上泊着七条渔船。面板、插图、明信片换个尺寸都用它。
  // q 是怎么摆：{ hz 天边, foot 跟前, x 河心, half 跟前半条河多宽 }
  const FIRES = [[-0.95, 0.95], [0.92, 0.78], [-0.7, 0.55], [0.34, 0.5], [-0.22, 0.34], [0.98, 0.32], [0.3, 0.14]];      // 每盏渔火 [偏左偏右, 有多近]
  M.VIEW = { w: 208, h: 130, hz: 34, foot: 104, x: 104, half: 104 };                                  // 面板上怎么摆
  const far = (q, s) => q.half * (0.2 + 0.8 * s);
  /** 第 i 盏在画上哪儿，s 是有多近（0 天边，1 跟前）。 */
  M.fire = (q, i) => { const [u, s] = FIRES[i]; return { x: Math.round(q.x + u * far(q, s) * 0.8), y: Math.round(q.hz + 5 + (q.foot - q.hz - 5) * s), s }; };
  /** 罩一层夜色：k 越大越黑。 */
  const dark = (c, k, tone = '20,26,74') => { const b = Px.brush(c.width, c.height).put(c, 0, 0); b.g.globalCompositeOperation = 'source-atop'; b.r(0, 0, c.width, c.height, `rgba(${tone},${k})`); return b.c; }, dusk = (key, c, k = 0.5) => part(`maple:dusk:${key}`, () => dark(c, k));
  /** 天、月亮、两岸的人家和水：不动的那一层。 */
  const shores = (W, H, q, white) => still(`maple:river:${q.hz}:${q.foot}:${white}`, W, H, (b) => {
    fade(b, 0, q.hz + 2, NIGHT); stars(b, Math.round(q.hz * 0.85), 44); moon(b, Math.round(W * 0.17), Math.round(q.hz * 0.42), Math.round(clamp(q.hz * 0.15, 4, 8)));
    ridge(b, q.hz, q.hz * 0.34, '#22305f', 1.3, q.hz + 1); ridge(b, q.hz, q.hz * 0.17, '#182450', 4.1, q.hz + 1);
    fade(b, q.hz + 1, H, ['#41599a', '#2c4384', '#1f3370', '#17275c', '#111d48']);
    b.ell(q.x + 2, q.hz + 3, 15, 5, '#1b2856').ell(q.x + 2, q.hz + 4, 5, 3.4, '#41599a').r(q.x - 14, q.hz + 4, 32, 4, '#3c5494');                      // 尽头还有一座桥
    for (let i = 10; i >= 0; i--) for (const d of [-1, 1]) {         // 临水的人家，一家比一家远，窗子有亮的有黑的
      const s = Math.pow(0.8, i), y = Math.round(q.hz + 1 + (q.foot - q.hz - 1) * s), edge = q.x + d * far(q, s), c = A.of(ID).sprites.mpbank({ v: (d < 0 ? 0 : 1) + (i % 2) * 2 }), w = Math.max(2, Math.round(c.width * s)), h = Math.max(2, Math.round(c.height * s)), l = Math.round(d < 0 ? edge - w : edge), top = y - h + Math.round(5 * s);
      b.g.imageSmoothingEnabled = i > 1; b.g.drawImage(dark(white ? G.Objects.kit.snowed(c, 2) : c, 0.52 + 0.3 * (1 - s), i > 4 ? '34,50,108' : '26,34,86'), l, top, w, h);
      c.glass.forEach(([x, v, gw, gh], j) => {
        if (hash2(i * 5 + j, d + 3) < 0.3) return;
        const X = Math.round(l + x * s), n = Math.max(1, Math.round(gw * s)), m = Math.max(1, Math.round(gh * s)); b.r(X, top + v * s, n, m, 'rgba(255,190,96,.86)').r(X, top + v * s, n, 1, '#ffe2a0'); if (i < 4) for (let k = 2; k < n - 1; k += 3) b.r(X + k, top + v * s, 1, m, 'rgba(120,64,48,.6)');
        for (let k = 0; k < 16 * s; k += 2) b.r(X + Math.round(Math.sin(k * 1.7 + i)), y + 5 * s + k, n, 1, `rgba(255,186,100,${(0.34 * (1 - k / (16 * s))).toFixed(2)})`);
      });
    }
    return b.c;
  });
  /** 泊着的渔船，w 多宽，桅在前头四分之一。 */
  const junk = (w) => part('maple:junk:' + w, () => {
    const up = Math.round(w * 0.5), b = Px.brush(w, up + Math.max(2, Math.round(w * 0.2)) + 1), at = Math.round(w * 0.24);
    for (let i = -Math.round(w * 0.2); i <= w * 0.2; i++) { const k = Math.round(w * 0.22 * Math.sqrt(1 - Math.pow(i / (w * 0.2 + 0.6), 2))); b.r(Math.round(w * 0.6) + i, up - k, 1, k, i % 3 ? '#2b2c4c' : '#23233e').p(Math.round(w * 0.6) + i, up - k, '#5d6390'); }
    for (let x = 0; x < w; x++) { const u = Math.abs((x + 0.5) / w * 2 - 1), y = up - Math.round(w * 0.08 * Math.pow(u, 2.4)); b.r(x, y, 1, Math.max(1, Math.round(w * 0.2 * (1 - Math.pow(u, 3)))), '#3a2b42').p(x, y, '#80626c'); }
    b.r(at, Math.round(up * 0.16), 1, up - Math.round(up * 0.16), '#4c3b50');
    return b.c;
  });
  /** 整条河。o：on(i) 第 i 盏亮到几成，met(i) 数过它几成（倒影一直拖到跟前）。返回这些灯，给 night 用。 */
  M.river = (g, W, H, q, t, o, white) => {
    g.drawImage(shores(W, H, q, !!white), 0, 0); glints(g, W, q.hz + 5, q.foot, t, '#92aae6', Math.round(W / 8));
    const lights = [];
    for (let i = FIRES.length - 1; i >= 0; i--) {
      const { x, y, s } = M.fire(q, i), on = o.on(i), met = o.met(i), w = Math.round(6 + 32 * s), c = junk(w), l = x - Math.round(w * 0.24), top = y - Math.round(w * 0.5) + Math.round(Math.sin(t * 1.1 + i * 2) * s);
      g.fillStyle = 'rgba(10,16,46,.45)'; g.fillRect(l + 1, y + Math.round(w * 0.12), w - 2, 1 + Math.round(3 * s));
      if (on) streak(g, bar(g), t + i, x, y + Math.round(w * 0.16), lerp(7 + 12 * s, Math.max(14, q.foot - y + 6), met), met > 0.5 ? HOT : RIPE, on * (0.4 + 0.45 * met), 1 + 2.4 * s + met, o.jolt);
      g.drawImage(c, l, top);
      const r = Math.max(1, Math.round(1 + 2 * s)), ly = top + Math.round(w * 0.12);
      g.fillStyle = on ? '#8a2f2a' : '#3f3550'; g.fillRect(x - r, ly, r * 2, r * 2 + 1); if (on) { g.globalAlpha = on; g.fillStyle = met > 0.5 ? '#ffb45e' : '#f0703c'; g.fillRect(x - r, ly + 1, r * 2, Math.max(1, r * 2 - 1)); g.fillStyle = '#fff0bc'; g.fillRect(x - (r >> 1), ly + 1, Math.max(1, r), Math.max(1, r)); g.globalAlpha = 1; }
      lights.push({ x, y: ly + r, r: (7 + 17 * s) * on * (0.8 + 0.4 * met), a: 0.14 + 0.16 * met });
    }
    return lights;
  };
  // 数到几，写在灯边上：一个字七列七行
  const NUM = ['...|...|...|#######|...|...|...', '...|.#####.|...|...|...|#######|...', '.#####.|...|...|..###..|...|...|#######', '#######|#.#.#.#|#.#.#.#|#.#.###|##....#|#.....#|#######', '#######|..#....|..#....|.#####.|.#...#.|.#...#.|#######', '..#....|...#...|#######|.......|..#.#..|.#...#.|#.....#', '..#....|..#..##|..####.|###....|..#....|..#...#|...####', '..#.#..|..#.#..|.#..#..|.#..#..|.#...#.|#....#.|#.....#'];
  M.tally = (g, n, x, y, a) => { g.globalAlpha = a; for (const [dx, dy, c] of [[-1, 0, '#2a2140'], [1, 0, '#2a2140'], [0, -1, '#2a2140'], [0, 1, '#2a2140'], [0, 0, '#ffe9a8']]) { g.fillStyle = c; NUM[n - 1].split('|').forEach((row, j) => [...row].forEach((k, i) => { if (k === '#') g.fillRect(Math.round(x) - 3 + i + dx, Math.round(y) + j + dy, 1, 1); })); } g.globalAlpha = 1; };
  /** 跟前的桥栏杆，她趴在上头往外看；栏杆外头露着自家的船头，own 是那盏灯亮到几成。返回那盏灯。 */
  M.brink = (g, W, H, q, t, s, own, mate) => {
    const y = H - 27, x = Math.round(q.x + 13), c = M.skiff(0, 'side'), bob = Math.round(Math.sin(t * 1.3)), at = { x, y: y - 14 + bob, r: 54 * own, a: 0.4 };
    if (own) for (let j = 0; j < 5; j++) { const r = 9 + ((t * 9 + j * 8) % 40); g.fillStyle = `rgba(${HOT},${(own * 0.42 * (1 - r / 49)).toFixed(3)})`; for (let a = 0; a < 40; a++) g.fillRect(Math.round(x + Math.cos(a * 0.157) * r), Math.round(y + Math.sin(a * 0.157) * r * 0.34), 2, 1); }      // 灯底下一圈一圈的光
    g.drawImage(dusk('own', c, 0.7), x - 4, y - 34 + bob); if (own) { g.globalAlpha = own; g.drawImage(c, x - 4, y - 34 + bob); g.globalAlpha = 1; }
    g.drawImage(still('maple:rail', W, 30, (b) => {
      const k = STONE.map((v) => mix(v, '#232c5e', 0.52));
      b.r(0, 4, W, 26, k[2]).r(0, 3, W, 4, k[0]).r(0, 3, W, 1, lit(k[0], 0.4)).r(0, 7, W, 1, k[3]).r(0, 19, W, 11, mix(k[1], k[2], 0.4)).r(0, 18, W, 2, k[3]);
      for (let i = (W >> 1) % 38 - 38 + 19; i < W; i += 38) { b.r(i + 9, 10, 27, 6, k[3]).r(i + 9, 10, 27, 1, '#1b2249').r(i + 10, 12, 25, 1, k[2]).r(i - 1, 2, 8, 18, k[1]).r(i - 1, 2, 2, 18, k[0]).r(i + 6, 2, 1, 18, k[3]).ell(i + 3, 1.6, 3.6, 2.6, k[0]).p(i + 2, 0, lit(k[0], 0.6)); }
      for (let i = 0; i < W; i += 15) b.r(i + (i % 4), 20, 1, 10, k[3]);
      return b.c;
    }), 0, y);
    const back = (look, px) => { const c = S.char(look).up[0]; g.fillStyle = 'rgba(10,12,40,.4)'; g.fillRect(px - 6, H - 5, 12, 3); g.drawImage(dusk('back:' + JSON.stringify(look), c, 0.34), px - 8, H - 25); };
    back(S.her(s), Math.round(q.x - (mate ? 3 : 10))); if (mate) back(S.ZHOU, Math.round(q.x - 21));
    return at;
  };

  // ---------- 伞面 ----------
  const OIL = ['#f6e0ac', '#e8c98a', '#cfa766', '#a87c44'], RAG = ['#d8503e', '#5f9a58', '#f0b840', '#5a86c8', '#e88aa0', '#8b6fc0', '#4fa8a0'];
  const RAGS = [[0.3, 0.5, 13, 11], [1.15, 0.74, 10, 9], [2.0, 0.4, 11, 13], [2.75, 0.7, 14, 9], [3.6, 0.55, 10, 12], [4.4, 0.76, 12, 9], [5.35, 0.45, 12, 10]];      // 七个补丁：[哪个角上, 离当中多远, 宽, 高]
  /** 从上头看的伞面，r 多大，n 露出几个补丁，frog 边上那朵荷花、那只蛙（2 是蛙眨眼）。 */
  const canopy = (r, n, frog) => part(`maple:canopy:${r}:${n}:${frog}`, () => {
    const b = Px.brush(r * 2 + 1, r * 2 + 1), k = r / 48, E = Math.PI / 4;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y), a = Math.atan2(y, x) + Math.PI * 2, u = (a % E) - E / 2, rim = r * Math.cos(E / 2) / Math.cos(u) * (0.955 + 0.045 * Math.abs(u) / (E / 2)), i = Math.floor(a / E) % 8;
      if (d > rim) continue;
      const lean = Math.cos((i + 0.5) * E + 2.36), c = d > rim - 2 ? OIL[3] : E / 2 - Math.abs(u) < 0.9 / Math.max(3, d) ? OIL[3] : Math.abs(d - r * 0.52) < 0.6 ? OIL[2] : mix(OIL[1], lean > 0 ? OIL[0] : OIL[2], Math.abs(lean) * 0.8 + 0.12 * hash2(x + r, y + r));
      b.p(x + r, y + r, c);
    }
    if (frog) {                                                    // 她画的：一枝荷，边上蹲着一只蛙
      const X = r, Y = Math.round(r * 1.52), w = (v) => Math.max(1, Math.round(v * k));
      b.line(X - w(9), Y + w(13), X - w(8), Y - w(3), '#5f7a4a').line(X - w(8), Y + w(13), X - w(7), Y - w(3), '#5f7a4a').ell(X - w(14), Y + w(9), 9 * k, 4 * k, '#6f8f5a').ell(X - w(16), Y + w(8), 5 * k, 2 * k, '#94b078');
      each([[-14, -6, 4, 6, '#d88a9a'], [-2, -6, 4, 6, '#d88a9a'], [-11, -9, 4, 7, '#e8a4b0'], [-5, -9, 4, 7, '#e8a4b0'], [-8, -8, 4, 8, '#f6c8cc']], (x, y, rx, ry, c) => b.ell(X + x * k, Y + y * k, rx * k, ry * k, c)); b.r(X - w(10), Y - w(3), w(5), w(2), '#e0b050');
      b.ell(X + 10 * k, Y + 7 * k, 8 * k, 5.4 * k, '#4f7a40').ell(X + 9 * k, Y + 6 * k, 6.4 * k, 4 * k, '#7fae58').ell(X + 5 * k, Y + 0.6 * k, 3 * k, 3 * k, '#7fae58').ell(X + 13 * k, Y + 0.6 * k, 3 * k, 3 * k, '#7fae58').ell(X + 9 * k, Y + 9 * k, 5 * k, 1.6 * k, '#dfe8b8');
      for (const x of [5, 13]) if (frog === 2) b.r(X + (x - 2) * k, Y + 0.6 * k, 4 * k, 1, '#3f5f34'); else b.ell(X + x * k, Y, 1.5 * k, 1.7 * k, INK).p(Math.round(X + x * k) - 1, Math.round(Y) - 1, '#fff');
    }
    RAGS.slice(0, n).forEach(([a, d, w, h], i) => {
      if (frog && i === 1) return;                                 // 那一块补在画上头：先掀开看看
      const ww = Math.round(w * k), hh = Math.round(h * k), x = Math.round(r + Math.cos(a) * d * r - ww / 2), y = Math.round(r + Math.sin(a) * d * r - hh / 2), c = RAG[i];
      b.r(x, y, ww, hh, c).r(x, y, ww, 1, lit(c, 0.45)).r(x, y + hh - 1, ww, 1, mix(c, '#3a2434', 0.35)); if (i % 3 === 0) for (let j = 2; j < ww - 1; j += 4) b.r(x + j, y + 3 + (j % 3), 2, 2, lit(c, 0.6)); if (i % 3 === 1) for (let j = 2; j < hh; j += 3) b.r(x, y + j, ww, 1, lit(c, 0.25));
      for (let j = 0; j < ww; j += 3) b.p(x + j, y - 1, '#fff8e8').p(x + j, y + hh, '#fff8e8'); for (let j = 0; j < hh; j += 3) b.p(x - 1, y + j, '#fff8e8').p(x + ww, y + j, '#fff8e8');      // 白线缝的
    });
    b.ell(r, r, 4 * k, 4 * k, WOODD).ell(r - 0.6, r - 0.6, 2.6 * k, 2.6 * k, WOOD);
    return out(b);
  });
  /** 凑近了看：说到 name 那句举到眼前，下一回有人开口就放下。返回 0–1。 */
  const close = (v, name) => { const m = v.mem, off = name + ':off'; if (m[name] == null) return 0; if (v.who && m[off] == null) m[off] = v.t; return m[off] == null ? ease((v.t - m[name]) / 0.5) : 1 - ease((v.t - m[off]) / 0.35); };
  function hold(g, W, H, k, turn, n, frog) {
    if (k <= 0) return;
    const r = Math.round(clamp(Math.min(W * 0.42, H * 0.3), 26, 48)), y = Math.round(lerp(H + r, H * 0.36, k));
    g.fillStyle = `rgba(34,22,40,${(0.5 * k).toFixed(2)})`; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W >> 1, y); g.rotate(turn); const c = canopy(r, n, frog); g.drawImage(c, -(c.width >> 1), -(c.height >> 1)); g.restore();
  }
  /** 头上撑着那把补过的伞。 */
  const cover = (g, x, y, v = 7) => g.drawImage(shade(v, 0), Math.round(x) - 16, Math.round(y) - 39);

  // ---------- 白天的渡口 ----------
  /** 乌篷船，跟回村坐的那条一样，不带人。 */
  const punt = () => part('maple:punt', () => { const b = Px.brush(46, 38); A.of(ID).cart(b); return out(b); });
  const quay = (W, H) => Object.assign(lay(W, H), H > W ? { ox: 5 } : null);
  const dock = (W, H, look) => still('maple:dock:' + look, W, H, (b) => {
    const { gy, hz, ox } = quay(W, H), q = tint(look), snowy = look === 'snow', soil = snowy ? '#e6edf4' : q.hill[3];
    fade(b, 0, hz + 1, q.sky); each([[0.62, 0.3, 13], [0.72, 0.4, 9], [0.2, 0.2, 10]], (x, y, r) => A.kit.puff(b, x * W, y * hz, r, '#ffffff', mix(q.sky[1], '#ffffff', 0.5)));
    ridge(b, hz, hz * 0.26, q.hill[0], 1.3, hz + 1); ridge(b, hz, hz * 0.13, q.hill[1], 4.1, hz + 1); fade(b, hz + 1, H, snowy ? ['#cfe4ec', '#9cc4d2', '#72a4b8', '#558aa2'] : ['#cfe9e0', '#8ecac8', '#5aa6ae', '#3f8498']);
    for (let x = 0; x < ox + 34; x++) { const low = gy + 10 + Math.round((ox + 34 - x) * 0.55 + 2 * Math.sin(x * 0.4)), top = gy - 4 - Math.round(1.5 * Math.sin(x * 0.19) + hash2(x, 3)); b.r(x, top, 1, low - top, soil).p(x, top, lit(soil, 0.3)).r(x, low - 2, 1, 2, '#d8c49a').p(x, low, '#f4fbf8'); }
    for (let x = ox + 2, i = 0; x > -14; x -= 23, i++) treeAt(b, i % 3 === 2 ? 2 : i % 2, look, x, gy - 3 - (i % 2) * 3);
    const [a, m, d, k] = G.PAL.plank, end = ox + 63; for (let x = 6; x < end; x += 17) b.r(x, gy + 6, 4, 13, d).r(x, gy + 6, 1, 13, m); b.r(0, gy - 7, end, 10, m).r(0, gy - 7, end, 1, snowy ? '#ffffff' : a).r(0, gy + 3, end, 3, d).r(0, gy + 5, end, 1, k); for (let x = 5; x < end; x += 7) b.r(x, gy - 6, 1, 9, d);
    return b.c;
  });
  /** 一把收拢了一半的伞，底下两只小脚。 */
  const walker = (f) => part('maple:walker:' + f, () => {
    const b = Px.brush(20, 25); b.r(6, 19, 2, 4 - f, '#4f7f96').r(12, 19, 2, 3 + f, '#4f7f96').r(5, 23 - f, 4, 2, '#7a3f34').r(11, 22 + f, 4, 2, '#7a3f34').r(9, 0, 2, 3, WOODD);
    for (let y = 0; y < 18; y++) { const w = Math.round(1.6 + y * 0.44); b.r(10 - w, 2 + y, w * 2, 1, y > 14 ? OIL[2] : OIL[1]).r(10 - w, 2 + y, Math.max(1, w >> 1), 1, OIL[0]).p(10 + w - 1, 2 + y, OIL[3]); }
    each([[8, 5, 4, 3], [5, 10, 4, 4], [11, 9, 4, 3], [9, 14, 4, 3], [3, 16, 3, 3], [14, 14, 3, 4], [10, 2, 2, 2]], (x, y, w, h, i) => b.r(x, y, w, h, RAG[(x * 3 + y) % 7])); for (let x = 2; x < 18; x += 4) b.r(x, 20, 2, 1, OIL[3]);
    return out(b);
  });

  // ---------- 夜里的桥 ----------
  const rise = (x) => G.TOWNS[ID].map.rise(x, 224), OWN = [307, 263];                      // 自家的船泊在桥洞里哪儿，按镇上的坐标
  /** 桥那一面和桥下的水。at(x, y) 把镇上的坐标换到画上。 */
  function vaulted(g, W, H, at, t, look, own) {
    const [x0, y] = at(0, LOW), frame = M.mirror(0, look, true)[M.beat(t)], face = M.face(0, look), l = at(288, 0)[0], r = at(400, 0)[0];
    g.fillStyle = '#1b3462'; g.fillRect(l, y - 40, r - l, 41); g.fillStyle = 'rgba(120,150,220,.3)'; for (let i = 0; i < 16; i++) g.fillRect(l + Math.round(hash2(i, 3) * 100 + Math.sin(t + i) * 2), y - 2 - Math.round(hash2(i, 9) * 22), 4 + i % 5, 1);
    g.drawImage(still('maple:near', W, H, (b) => { fade(b, 0, H, ['#23447a', '#1a3264', '#142650', '#101d42']); return b.c; }), l, y, r - l, H, l, y, r - l, H);
    g.globalAlpha = 0.7; g.drawImage(frame, at(288, 0)[0], y); g.globalAlpha = 1; g.fillStyle = 'rgba(16,24,72,.34)'; g.fillRect(l, y, r - l, H);
    for (const [a, b, d] of [[0, l, 1], [r, W, -1]]) { g.fillStyle = '#39426c'; g.fillRect(a, y - 40, b - a, H); g.fillStyle = '#2c3459'; for (let j = 0, v = y - 38; v < H; v += 8, j++) { g.fillRect(a, v, b - a, 1); for (let u = a - ((a + j * 9) % 18); u < b; u += 18) if (u >= a) g.fillRect(u, v, 1, 8); } g.fillStyle = '#525e92'; g.fillRect(d > 0 ? b - 2 : a, y - 40, 2, H); }      // 两边是街
    const [cx] = at(343, 0), skiff = M.skiff(0, 'side'), [sx, sy] = at(...OWN), bob = Math.round(Math.sin(t * 1.3));
    for (let j = -8; j <= 8; j++) { const w = Math.round(Math.sqrt(72 - j * j)), o = Math.round(Math.sin(j * 1.1 + t * 2.2) * (j > 2 ? 1.6 : 0.8)); if (j > 3 && Math.sin(j * 1.7 - t * 2.4) > 0.8) continue; g.fillStyle = '#fff3c8'; g.fillRect(cx + 25 - w + o, y + 13 + j, w * 2, 1); if (j > -5 && j < 4 && (j + 9) % 4 < 2) { g.fillStyle = '#e8d49a'; g.fillRect(cx + 25 + (j < 0 ? 1 : -4) + o, y + 13 + j, 3, 1); } }      // 桥洞里那一轮月亮
    if (own > 0) streak(g, bar(g), t, sx + 3, sy + 3, 44, HOT, 0.9 * own, 4);
    g.drawImage(dusk('side', skiff, 0.55), sx - 1, sy - 34 + bob); if (own > 0) { g.globalAlpha = own; g.drawImage(skiff, sx - 1, sy - 34 + bob); g.globalAlpha = 1; }
    g.drawImage(dusk('face:' + look, face), x0 + 255, at(0, 192)[1]);
    each([[262, 0], [428, 2]], (x, v) => g.drawImage(dusk(`willow:${look}:${v}`, M.kit.willow(v, look, 0), 0.6), ...at(x - 27, 212)));
    return { x: sx + 3, y: sy - 13, r: 54 * own, a: 0.5 };
  }
  const pour = (g, W, H, t, k) => { g.fillStyle = `rgba(196,214,255,${(0.5 * k).toFixed(2)})`; for (let i = 0; i < W * 0.4; i++) { const x = hash2(i, 71) * (W + 30) - ((t * 46) % (W + 30)), y = (hash2(i, 73) * H + t * (190 + 60 * hash2(i, 75))) % H; g.fillRect(Math.round(G.wrap(x, W + 30)) - 15, Math.round(y), 1, 5); } };

  const PICS = {
    /** 渡口靠过来一条乌篷船，一把伞自己上了岸。open 撑开来，七个补丁；leave 船走远了。 */
    mpreturn(g, W, H, v) {
      const { gy, ox } = quay(W, H), t = v.t, s = v.s, look = season(s), opened = v.mem.open != null, gone = since(v, 'leave'), off = Math.max(0, gone) * 13, bx = ox + 65 + off, by = gy - 23 + Math.round(Math.sin(t * 1.5)), step = Math.floor(t * 3) % 2;
      g.drawImage(dock(W, H, look), 0, 0); glints(g, W, Math.round(H * 0.46), H, t, '#ffffff', 26);
      const kid = S.char(LOOKS[LU]);
      if (gone >= 0) { put(g, v, SAO, 'left', bx + 38, by + 28, { flat: true }); g.drawImage(kid.left[0], Math.round(bx), by + 5); g.fillStyle = '#f0c49a'; g.fillRect(Math.round(bx) - 3, by + 18, 5, 2); g.fillRect(Math.round(bx) + 14, by + 18, 5, 2); }      // 小橹张着两只胳膊
      g.drawImage(punt(), Math.round(bx), by);
      const her = ox + (home(s) ? 20 : 12);
      if (home(s)) put(g, v, HIM, 'right', ox + 3, gy - 1);
      put(g, v, HER, 'right', her, gy - 1); if (opened) cover(g, her, gy - 1);
      if (gone < 0) {
        put(g, v, SAO, 'left', ox + 55, gy - 1);
        const x = ox + 36 + (opened ? 0 : Math.round(Math.sin(t * 1.7) * 2));
        if (opened) put(g, v, LU, 'left', x, gy); else g.drawImage(walker(Math.floor(t * 5) % 2), x - 11, gy - 25 - (v.who === LU && v.lt < 0.24 ? 3 : 0));
      } else { g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 1; i < 5; i++) g.fillRect(Math.round(bx - i * 7), gy + 13 + (i + step) % 3, 5, 1); }
      hold(g, W, H, close(v, 'open'), t * 0.22, opened ? Math.floor(Math.max(0, since(v, 'open') - 0.5) / 0.22) : 0, 0);
    },

    /** 伞铺里头。frog 伞面上那朵荷花、那只蛙；lend 有人进来借伞，外头在下雨。 */
    mpshop(g, W, H, v) {
      const { gy } = lay(W, H), cx = W >> 1, t = v.t, tall = H > W, lent = since(v, 'lend'), dx = Math.max(-6, cx - 92), dw = 34, top = tall ? 46 : 14;
      g.drawImage(still('maple:shop', W, H, (b) => {
        indoors(b, gy, ['#7d5646', '#5c3a30', '#936a55', '#4c3034', '#6b4638', '#7a5242', '#8f7f76', '#75675f', '#3f282e']);
        const street = Px.window(dx, top + 6, dw, gy - top - 6), bank = A.of(ID).sprites.mpbank({ v: 1 }); street.r(dx, top + 6, dw, 70, '#a9c4cc').r(dx, gy - 24, dw, 24, '#5a93a4').put(bank, dx - 14, gy - 21 - bank.height).r(dx, gy - 11, dw, 11, STONE[1]).r(dx, gy - 11, dw, 1, STONE[0]); for (let i = 0; i < 9; i++) street.r(dx + hash2(i, 4) * 30, gy - 20 + (i % 3) * 3, 4, 1, '#8fc0c8'); b.put(street.c, dx, top + 6); b.r(dx - 3, top + 3, dw + 6, 4, WOODL).r(dx - 3, top + 6, 3, gy - top - 6, WOOD).r(dx + dw, top + 6, 3, gy - top - 6, WOOD);      // 门外是河，对岸一户人家
        for (let r = 0; r < (tall ? 4 : 2); r++) for (let i = 0; i < W / 25 + 1; i++) { const x = i * 25 + (r % 2) * 12 + 3, y = 23 + r * 17; if (tall ? y > gy - 40 : x < dx + dw + 12 || y > gy - 34) continue; b.r(x, 5, 1, y - 14, WOODD); parasol(b, x, y, 10 + (i + r) % 3, (i * 3 + r * 2) % 7, 1); }      // 从梁上吊下来，开成一片
        each(tall ? [[8, 1], [27, 4]] : [[cx - 42, 1], [cx - 20, 4]], (x, v) => parasol(b, x, gy - 1, 10, v, 1));
        const bx = cx + (tall ? 6 : 16); b.r(bx, gy - 13, W - bx, 16, WOOD).r(bx, gy - 14, W - bx, 3, PALE).r(bx, gy + 2, W - bx, 1, WOODD); for (let x = bx + 6; x < W; x += 13) b.r(x, gy - 10, 1, 12, WOODD);
        if (!tall) each([[0, 0], [7, 3], [14, 6]], (x, v) => b.r(W - 26 + x, gy - 32, 3, 19, M.PAPERS[v][0]).r(W - 26 + x, gy - 32, 1, 19, M.PAPERS[v][1]).p(W - 25 + x, gy - 34, WOODD));
        return b.c;
      }), 0, 0);
      if (lent >= 0) { g.save(); g.beginPath(); g.rect(dx, top + 7, dw, gy - top - 8); g.clip(); pour(g, W, H, t, 1.2); g.restore(); }
      const sx = cx + (tall ? 38 : 56), her = cx - (tall ? 12 : 0);
      put(g, v, SAN, 'left', sx, gy - 5, { flat: true }); g.fillStyle = WOOD; g.fillRect(sx - 9, gy - 12, 18, 8); g.fillStyle = PALE; g.fillRect(sx - 9, gy - 14, 18, 3);
      if (lent < 0) g.drawImage(shade(7, 0), 0, 0, 32, 15, sx - 39, gy - 28, 32, 15);      // 摊在柜上
      put(g, v, HER, lent >= 0 && v.who === '' ? 'left' : 'right', her, gy + 10);
      if (lent >= 0) {                                             // 跑进来，接过伞，撑着走了
        const come = clamp(lent / 1.1, 0, 1), go = clamp((lent - 1.9) / 1.6, 0, 1), x = lerp(lerp(dx - 4, her - 20, ease(come)), dx - 14, go);
        if (go < 1) { put(g, v, '客', go ? 'left' : 'right', x, gy + 6, { look: { skin: 1, hair: 1, style: 'short', shirtColor: '#6f8fa8', pantsColor: '#4a5a70' }, walk: (come < 1 || go) ? t : 0 }); if (lent > 1.5) cover(g, x, gy + 6, 1); }
      }
      night(g, W, H, 0.16, [{ x: dx + dw / 2, y: gy - 22, r: 52, cool: true }, { x: cx + 26, y: gy - 24, r: 74, a: 0.2 }]);
      const near = close(v, 'frog'); hold(g, W, H, near, Math.sin(t * 0.7) * 0.05, 7, Math.floor(t * 2.4) % 6 === 5 ? 2 : 1);
    },

    /** 夜里的钟亭。ring 敲起来，一直数到一百零八；extra 小沙弥左右看看，又推了一下。 */
    mpbells(g, W, H, v) {
      const { gy } = lay(W, H), hz = gy - 44, cx = W >> 1, t = v.t, look = season(v.s), rung = since(v, 'ring'), more = since(v, 'extra'), tall = H > W, bx = cx + (tall ? 4 : 26), high = gy - 41;
      const hit = more >= 1.5 ? more - 1.5 : rung >= 0 ? (rung < 7 ? rung % 0.7 : rung - 6.3) : 9, sway = Math.round(3 * Math.cos(hit * 9) * Math.exp(-hit * 1.6)), n = more >= 1.5 ? 109 : rung < 0 ? 0 : Math.min(108, 1 + Math.floor(107 * Math.pow(clamp(rung / 7, 0, 1), 1.7))), jolt = rung < 0 ? 0 : clamp(1.4 - hit * 0.5, 0, 1);
      g.drawImage(still('maple:yard:' + look, W, H, (b) => {
        fade(b, 0, hz + 2, NIGHT); stars(b, Math.round(hz * 0.8), 46); moon(b, Math.round(W * 0.2), Math.round(hz * 0.32), Math.round(clamp(W * 0.05, 6, 10))); ridge(b, hz - 4, hz * 0.26, '#22305f', 2.3, hz);
        fade(b, hz - 4, gy - 16, ['#41599a', '#2c4384', '#1f3370', '#182a60']);                                                     // 墙外头就是河
        for (let i = 0; i < W / 26; i++) { const x = i * 26 + hash2(i, 5) * 12, w = 14 + hash2(i, 7) * 10; b.r(x, hz - 11, w, 7, '#46548a').r(x - 1, hz - 14, w + 2, 4, '#1a2246').r(x + 4, hz - 9, 3, 3, i % 3 ? '#ffc870' : '#313e72'); }
        const s = Px.brush(W, 20); s.r(0, 6, W, 14, '#8a7258').r(0, 6, W, 1, '#c0a070').r(0, 0, W, 6, '#1c2446').r(0, 0, W, 1, look === 'snow' ? '#e6eefc' : '#5a6898'); for (let x = 0; x < W; x += 4) s.r(x, 1, 1, 5, '#38436e'); b.put(s.c, 0, gy - 23);      // 矮矮一道黄墙
        b.r(0, gy - 4, W, H, '#3a4270'); for (let j = 0, y = gy - 3; y < H; y += 9, j++) { b.r(0, y, W, 1, '#2d3560'); for (let x = -((j * 11) % 24); x < W; x += 24) b.r(x, y, 1, 9, '#2d3560'); }
        return b.c;
      }), 0, 0);
      each([[0.06, 7, 15], [0.27, 5, 12], [0.4, 9, 17], [0.93, 6, 14]], (u, dy, w, i) => {      // 河上泊着几条船，灯跟着钟声颤
        const x = Math.round(W * u), y = hz + dy; streak(g, bar(g), t + u * 9, x, y + 3, gy - 24 - y, HOT, 0.6 + 0.4 * jolt, 1.6, jolt); g.drawImage(junk(w), x - Math.round(w * 0.24), y - (w >> 1)); g.fillStyle = '#ffb45e'; g.fillRect(x - 1, y - (w >> 1) + 1, 2, 3); g.fillStyle = '#fff0bc'; g.fillRect(x - 1, y - (w >> 1) + 2, 1, 1);
      });
      for (const [x, u] of tall ? [[6, 1]] : [[cx - 86, 0], [cx + 92, 1]]) { const c = dusk(`tree:${look}:${u}`, M.mapletree(u, look), 0.42); g.drawImage(c, x - (c.width >> 1), gy - c.height + 6); }
      if (rung >= 0) { g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 4; j++) { const r = (rung * 34 + j * 30) % 120, k = 0.4 * (1 - r / 120) * (more >= 0 && more < 1.5 ? 0.2 : 1); g.fillStyle = `rgba(${HOT},${k.toFixed(3)})`; for (let a = 0; a < 64; a++) g.fillRect(Math.round(bx + Math.cos(a * 0.098) * r), Math.round(high + Math.sin(a * 0.098) * r * 0.72), 2, 1); } g.globalCompositeOperation = 'source-over'; }      // 钟声一圈一圈荡出去
      const c = dusk('bell:' + sway, M.bell(sway), 0.3); g.drawImage(c, bx - (c.width >> 1), gy - c.height + 9);
      const glance = more >= 0 && more < 1.5 ? (more < 0.55 ? 'right' : more < 1.1 ? 'left' : 'down') : '';
      if (W > H) put(g, v, SENG, 'right', cx - 66, gy + 6);
      put(g, v, HER, 'right', cx - (tall ? 36 : 26), gy + 14); if (v.mem.ring != null && (v.s.tale.home > 0 && G.Town.mate)) put(g, v, HIM, 'right', cx - (tall ? 18 : 46), gy + 16);
      put(g, v, SHU, glance || 'left', bx + (tall ? 30 : 36) - (rung >= 0 && hit < 0.18 ? 3 : 0), gy + 13);
      night(g, W, H, 0.12, [{ x: bx - 30, y: gy - 36, r: 40, a: 0.26 }, { x: bx + 34, y: gy - 36, r: 40, a: 0.26 }, { x: W * 0.2, y: hz * 0.32, r: 26, cool: true }]);
      if (n) {                                                     // 数到几，写在亭子边上的天里
        const text = String(n), x = tall ? bx - text.length * 4 : bx - 47 - text.length * 8, y = (tall ? gy - 92 : gy - 64) - (hit < 0.1 ? 2 : 0);
        for (const [u, w, c] of [[-1, 0, '#2a2140'], [1, 0, '#2a2140'], [0, -1, '#2a2140'], [0, 1, '#2a2140'], [0, 0, n > 108 ? '#ff9a7a' : '#ffe9a8']]) G.Room.digits({ p: (px, py) => { g.fillStyle = c; g.fillRect(x + px * 2 + u, y + py * 2 + w, 2, 2); } }, text, 0, 0, c);
      }
    },

    /** 桥心。seven 七盏一盏一盏数过来；eight 低头看，桥洞里还有一盏；rain 下雨了，跑来一个书生；back 他又跑回来还伞。 */
    mpeighth(g, W, H, v) {
      const t = v.t, s = v.s, m = v.mem, cx = W >> 1, gy = Math.round(H * 0.64), look = season(s) === 'snow' ? 'snow' : '', mate = home(s), seven = since(v, 'seven'), eight = since(v, 'eight'), rain = since(v, 'rain'), back = since(v, 'back');
      const deep = Math.round((84 - 0.12 * H) * (eight < 0 ? 0 : rain < 0 ? ease(eight / 1.5) : 1 - ease(rain / 0.9))), at = (x, y) => [cx + x - 344, gy + y - 192 - deep], y = (x) => at(0, 226 - rise(344 + x))[1];
      if (rain >= 0 && v.who && m.give == null) m.give = t;
      const q = { hz: Math.round(H * (W > H ? 0.2 : 0.26)), foot: gy - 14, x: Math.round(cx + W * 0.05), half: Math.max(60, W * 0.5) }, lift = Math.round(deep * 0.55);
      g.save(); g.translate(0, -lift); const lights = M.river(g, W, H, q, t, { on: () => 1, met: (i) => (seven < 0 ? 0 : ease((seven - 0.3 - i * 0.42) / 0.5)) }, look).map((l) => Object.assign(l, { y: l.y - lift })); g.restore();
      if (seven >= 0 && eight < 0) for (let i = 0; i < 7; i++) { const k = clamp((seven - 0.3 - i * 0.42) / 0.3, 0, 1), f = M.fire(q, i); if (k) M.tally(g, i + 1, Math.min(f.x + 7 + 4 * f.s, W - 6), f.y - 6 - 18 * f.s - 3 * k, k); }
      g.drawImage(dusk('arch:' + look, M.arch(0, look)), ...at(255, 144));
      lights.push(...[307, 371].map((x) => ({ x: at(x, 0)[0], y: at(0, 165)[1], r: 20, a: 0.2 })));
      const down = eight >= 0 && rain < 0, wet = rain >= 0, x1 = mate ? -15 : -5, x2 = 7, given = m.give == null ? 0 : ease((t - m.give) / 0.4), returned = back < 0 ? 0 : ease((back - 1.9) / 0.4);
      let man = null;
      if (wet) {                                                   // 他从右边跑上来；接了伞跑下桥去；又从左边跑回来，把伞塞还给她
        const run = (a, b, k) => ({ x: lerp(a, b, clamp(k, 0, 1)), walk: k < 1 });
        man = back >= 0 ? run(-W / 2 - 14, x1 - 20, back / 1.7) : m.give != null && t - m.give > 0.7 ? run(x2 + 20, -W / 2 - 14, (t - m.give - 0.7) / 1.8) : run(W / 2 + 14, x2 + 20, rain / 1.6);
        man.dir = back >= 0 ? 'right' : 'left';
      }
      const face = down ? 'down' : wet ? (man.x < 0 ? 'left' : 'right') : 'up';
      if (man) put(g, v, MAN, man.dir, cx + man.x, y(man.x) + 1, { walk: man.walk ? t * 1.3 : 0 });
      if (mate) put(g, v, HIM, face, cx + x1, y(x1)); put(g, v, HER, face, cx + (mate ? x2 : x1), y(0));
      if (wet) {
        const hold = mate ? x2 : x1, his = given * (1 - returned);
        if (his < 1 && his > 0) cover(g, cx + lerp(hold, man.x, his), y(0) - 5); else cover(g, cx + (his ? man.x : hold), y(his ? man.x : hold));
        if (!his && back < 0) g.drawImage(part('maple:box', () => { const b = Px.brush(18, 11); b.r(0, 3, 18, 8, '#8a6a48').r(0, 3, 18, 1, '#c8a070').r(3, 5, 12, 4, '#6a4e38').r(8, 5, 2, 2, GOLD).r(4, 0, 10, 3, '#e8dcc0').r(4, 2, 10, 1, RED); return out(b); }), Math.round(cx + man.x) - 10, Math.round(y(man.x)) - 32);      // 顶在头上的书箱
      }
      lights.push(vaulted(g, W, H, at, t, look, down ? ease((eight - 0.9) / 0.8) : rain >= 0 ? 1 : 0));
      if (wet) pour(g, W, H, t, Math.min(1, rain));
      night(g, W, H, 0.1, lights);
    },
  };
  G.Scenery.add(PICS);

  // ---------- 明信片 ----------
  // 从真地图上裁不好看的几张自己画：水里的荷叶、倒影、雨，裁的时候都不在。
  const RIVERQ = { hz: 22, foot: 60, x: 48, half: 62 }, rainy = (b) => { for (let i = 0; i < 46; i++) b.r(hash2(i, 5) * 120, hash2(i, 7) * 74, 1, 4, 'rgba(226,240,252,.55)'); };
  const water = (b, y, h, look) => { const [a, c] = A.ground(ID, look).deep; b.r(0, y, 116, h, a); for (let i = 0; i < h * 1.4; i++) b.r(hash2(i, 11) * 116, y + hash2(i, 13) * h, 3 + i % 4, 1, i % 3 ? c : lit(a, 0.35)); };
  const cards = {
    mparch: (b, s) => {
      const look = A.look(ID, s) === 'snow' ? 'snow' : ''; water(b, 0, 76, A.look(ID, s)); for (const x of [0, 104]) b.r(x, 0, 12, 76, STONE[1]).r(x ? x : 11, 0, 1, 76, STONE[0]);
      b.put(M.arch(0, look), 255 - 286, 144 - 144).put(S.char(S.her(s)).down[0], 50, 192 - 144 - 19).put(M.face(0, look), 255 - 286, 192 - 144); return b.c;
    },
    mprain: (b, s) => {
      const [a, c, d] = A.ground(ID, A.look(ID, s)).dirt; b.r(0, 0, 116, 76, c); for (let r = 0; r < 5; r++) for (let i = -1; i < 9; i++) b.r(i * 16 + (r % 2) * 8, 44 + r * 8, 15, 7, hash2(i, r) > 0.5 ? a : c).r(i * 16 + (r % 2) * 8, 51 + r * 8, 16, 1, d);
      b.put(A.of(ID).sprites.mpteahouse(), 8, -24); each([[22, 58, 1, 915], [96, 60, 3, 903], [78, 72, 4, 901]], (x, y, v, k) => b.put(S.char(S.CAST[k] || S.BOATMAN).down[0], x - 8, y - 20).put(shade(v, 0), x - 16, y - 39)); b.put(S.char(S.her(s)).down[0], 44, 50).put(shade(7, 0), 36, 31);
      b.r(0, 0, 116, 76, 'rgba(50,70,110,.22)'); for (let i = 0; i < 22; i++) b.r(hash2(i, 21) * 116, 46 + hash2(i, 23) * 28, 1 + i % 2, 4, 'rgba(236,246,255,.35)'); rainy(b); return b.c;
    },
    mpflock: (b, s) => {
      const look = A.look(ID, s), g = A.ground(ID, look).grass; b.r(0, 0, 116, 76, g[1]); for (let i = 0; i < 70; i++) b.r(hash2(i, 31) * 116, hash2(i, 33) * 76, 2, 1, g[i % 2 ? 0 : 2]);
      water(b, 20, 34, look); b.r(0, 18, 116, 3, STONE[0]).r(0, 21, 116, 2, STONE[2]).r(0, 53, 116, 2, STONE[0]); b.put(M.slab(look), 41, 11);
      each([[58, 13, 0], [57, 23, 1], [60, 32, 1], [57, 41, 2], [59, 51, 1], [66, 60, 2], [52, 64, 1]], (x, y, k, i) => b.put(M.duck(k, 'walk', 0, x % 4, 0), x - 13, y - 17)); b.put(S.char(S.her(s)).up[0], 30, 52); return b.c;
    },
    mppond: (b, s) => { const look = A.look(ID, s); water(b, 0, 76, look); M.pond((c, x, y) => b.put(c, x - 858, y - 330), 0, look); b.put(S.char(S.her(s)).left[0], 52, 24).put(M.skiff(0, 'side'), 36, 13); return b.c; },
    mpmoon: (b, s) => { const l = vaulted(b.g, 116, 76, (x, y) => [x - 286, y - 217], 1.2, A.look(ID, s) === 'snow' ? 'snow' : '', 1); night(b.g, 116, 76, 0, [Object.assign(l, { r: 34 })]); return b.c; },
    mpeight: (b, s) => { const all = { on: () => 1, met: () => 1 }, l = M.river(b.g, 116, 76, RIVERQ, 3, all, A.look(ID, s) === 'snow'); l.push(M.brink(b.g, 116, 76, RIVERQ, 0, s, 1, home(s))); night(b.g, 116, 76, 0, l); return b.c; },
  };
  A.add(ID, { cards });
})(globalThis.G = globalThis.G || {});
