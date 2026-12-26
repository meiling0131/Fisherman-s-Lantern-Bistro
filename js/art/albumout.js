// 相册里「外头」那十格的布景：月牙泉、沙丘顶、冻住的湖、夜里的光、枫桥两张、竹溪两张、京城两张。写法见 art/album.js。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, X = G.Extras, A = G.AlbumArt, K = A.kit, { hash2, clamp, wrap } = G;
  const { x2, part, each, prop, set, tree, clump, bough, canopy, lantern, garland, strung, eave, slabs, road, water, SEA, hole, orb, track, reeds, lamppost, stars, moon, ridge, glints, shine, mist, birds, shade, WOOD, WOODD, WOODL, LINE } = K;
  const RED = '#d8453a', GOLD = '#f2c84a';

  // ---------- 沙 ----------
  const SAND = ['#fff0c0', '#f4d690', '#e0b468', '#c08a4a', '#9a6a3c'];
  /** 一座沙丘：尖在 (x, y)，左边 wl 宽向着光，右边 wr 宽背着光，中间那道脊弯弯地下来。 */
  function dune(b, x, y, wl, wr, h, c, bend) {
    for (let r = 0; r < h; r++) {
      const k = r / h, l = wl * Math.pow(k, 0.86), q = wr * Math.pow(k, 0.74), m = (bend == null ? 0.22 : bend) * wr * k + Math.sin(k * 5 + x) * 5 * k, Y = Math.round(y + r);
      b.r(Math.round(x - l), Y, Math.round(l + m), 1, c[1]).r(Math.round(x + m), Y, Math.round(q - m), 1, c[3]);
      if (r < h * 0.5) b.r(Math.round(x - l), Y, 2, 1, c[0]);
      b.p(Math.round(x + m), Y, c[0]).p(Math.round(x + m) - 1, Y, c[0]);
      if (r % 5 === 3) for (let i = 0; i < l / 26; i++) b.r(Math.round(x - l * (0.15 + 0.8 * hash2(i, r + x))), Y, 6 + (i * 5 + r) % 7, 1, c[2]);
      if (r % 6 === 2) for (let i = 0; i < q / 40; i++) b.r(Math.round(x + m + (q - m) * hash2(i, r + x + 3)), Y, 7, 1, C.mix(c[3], c[2], 0.35));
    }
    return b;
  }
  /** 眼前的沙地，风吹出来的一道道纹。 */
  function dust(b, y0, c) { const { w: W, h: H } = b; b.g.drawImage(Px.bands(W, H - y0 + 2, [c[0], c[1], c[1], c[2]], 0.3), 0, y0); for (let y = y0 + 3, k = 0; y < H; y += 3 + k * 0.6, k++) for (let x = (k % 2) * 13 - 10; x < W; x += 27 + k * 2) { const w = 12 + hash2(x, k) * 10; for (let i = 0; i < w; i++) b.p(x + i + k * 2, Math.round(y + Math.sin(i / w * Math.PI) * -1.4), c[2]).p(x + i + k * 2, Math.round(y + 1 + Math.sin(i / w * Math.PI) * -1.4), c[0]); } return b; }
  /** 卧着的骆驼，脸朝左。 */
  const camel = () => prop('camel', 42, 31, (b) => {
    const m = '#d09a5e', l = '#ecc48c', d = '#a5713f', k = '#7c5230';
    b.ell(27, 21, 13, 7.4, m).ell(25, 18, 10, 4, l).ell(20, 12.5, 4.6, 6.4, m).ell(19.4, 11, 3, 4, l).ell(32, 12.5, 4.6, 6.4, m).ell(31.4, 11, 3, 4, l).r(17, 7, 5, 2, k).r(30, 7, 5, 2, k);
    b.r(12, 26, 28, 3, d).ell(14, 26, 5, 2.6, m).ell(35, 26.4, 5, 2.4, m).r(39, 16, 1, 8, k).r(39, 23, 2, 3, k);
    for (let i = 0; i < 12; i++) b.r(Math.round(11 - Math.sin(i / 11 * 2.2) * 4.4), 24 - i, 5, 2, i < 3 ? m : l).p(Math.round(15 - Math.sin(i / 11 * 2.2) * 4.4), 24 - i, d);
    b.ell(7, 8.6, 5, 3.6, l).ell(3.4, 10, 3, 2.4, l).r(1, 11, 4, 1, k).p(2, 9, k).r(6, 7, 2, 2, LINE).p(6, 7, '#ffffff').r(9, 4, 2, 3, m).r(8, 4, 4, 1, k).r(7, 14, 3, 8, d);
    b.r(23, 9, 7, 13, RED).r(23, 9, 7, 2, '#f0705a').r(23, 20, 7, 2, GOLD).r(25, 13, 3, 4, GOLD).r(26, 14, 1, 2, RED).r(7, 13, 6, 2, RED).ell(9.5, 16, 1.6, 1.6, GOLD);
  });

  // ---------- 雪、松 ----------
  /** 压着雪的松树，h 高，底边正中在 (x, y)。 */
  function pine(b, x, y, h, dark) {
    const c = dark ? ['#4c7a86', '#3a6474', '#2c5062'] : ['#5fa08a', '#3f8070', '#2c6058'], X0 = Math.round(x);
    b.r(X0 - 2, y - 6, 4, 7, '#6a4a38');
    for (let r = 0; r < h - 4; r++) { const tier = (r % Math.round(h / 4.2)) / (h / 4.2), k = r / h, w = Math.round((3 + k * h * 0.34) * (0.5 + tier * 0.62)), Y = Math.round(y - h + r); b.r(X0 - w, Y, w, 1, c[1]).r(X0, Y, w, 1, c[2]).r(X0 - w, Y, Math.max(1, Math.round(w * 0.4)), 1, c[0]); if (tier > 0.6) b.r(X0 - w, Y, Math.round(w * (1.6 - tier)), 1, '#f4faff').r(X0 + Math.round(w * 0.35), Y, Math.round(w * 0.65), 1, '#c8daf0'); if (r < 5) b.r(X0 - w, Y, w * 2, 1, '#ffffff'); }
    return b;
  }
  /** 雪山，尖在 (x, y)。 */
  function peak(b, x, y, w, h, c) { for (let r = 0; r < h; r++) { const k = r / h, l = w * k * (0.9 + Math.sin(r * 0.5 + x) * 0.05), q = w * k * (1 + Math.sin(r * 0.37 + x) * 0.06), m = Math.sin(r * 0.42 + x) * 4 * k + 3 * k, Y = Math.round(y + r), snow = k < 0.42 + Math.sin(x + r) * 0.03; b.r(Math.round(x - l), Y, Math.round(l + m), 1, snow ? '#ffffff' : c[0]).r(Math.round(x + m), Y, Math.round(q - m), 1, snow ? '#c4d6ee' : c[1]); if (!snow && k < 0.72) for (let i = 0; i < 4; i++) if (hash2(i, Math.floor(r / 3) + x) > 0.45) b.r(Math.round(x - l + hash2(i, x) * (l + q)), Y, 3, 1, '#eef4fc'); } return b; }

  // ---------- 竹 ----------
  /** 一根竹：w 粗，c 是 [亮, 本, 暗]。 */
  function cane(b, x, w, y1, c, seed) { const gap = 13 + w * 3; for (let y = 0; y < y1; y++) { const dx = Math.round(Math.sin(y * 0.011 + seed) * 3); const node = (y + seed * 17) % gap; b.r(x + dx, y, w, 1, c[1]).r(x + dx, y, Math.max(1, w >> 2), 1, c[0]).r(x + dx + w - Math.max(1, w >> 2), y, Math.max(1, w >> 2), 1, c[2]); if (node < 1) b.r(x + dx - (w > 4 ? 1 : 0), y, w + (w > 4 ? 2 : 0), 1, c[2]); else if (node < 2) b.r(x + dx, y, w, 1, c[0]); } return b; }
  /** 刚冒头的笋。 */
  const shoot = () => part('bambooshoot', () => { const q = Px.brush(7, 13); for (let y = 0; y < 13; y++) { const w = Math.min(3, Math.round(y * 0.4)); q.r(3 - w, y, w * 2 + 1, 1, y % 4 === 3 ? '#7a5636' : '#b08a58').p(3 - w, y, '#d8b888'); } q.r(3, 0, 1, 3, '#8cc858'); return Px.out(q); });
  /** 一枝竹叶。 */
  function spray(b, x, y, d, n, c) { for (let i = 0; i < n; i++) { const a = (i / n - 0.4) * 1.5, l = 8 + hash2(i, x) * 6; for (let k = 0; k < l; k++) b.r(Math.round(x + d * k * Math.cos(a)), Math.round(y + k * Math.sin(a) + k * k * 0.04), k < l * 0.7 ? 2 : 1, 1, c[i % c.length]); } return b; }

  A.add({
    // ---------- 月牙泉 ----------
    sand_spring: {
      far: 40, only: 'night', dry: true, clear: true, dx: -10,
      sky(b, L) { moon(b, Math.round(L.cx + 52), Math.round(L.hz * 0.4), 13); },
      back(b, L) {
        const { W, H, gy, cx } = L;
        dune(b, cx - 96, gy - 92, 92, 128, 78, SAND, 0.3); dune(b, cx + 104, gy - 78, 128, 110, 66, SAND, 0.2); dune(b, cx + 10, gy - 62, 88, 92, 48, SAND, 0.26);
        dust(b, gy - 27, SAND);
        const lx = cx - Math.min(82, W * 0.44); set(b, pavilion(), lx, gy - 21);
        spring(b, L);
        set(b, camel(), cx + Math.min(86, W * 0.55), gy + 7);
      },
      live(g, L, t) { const { cx, gy } = L; shineIn(g, cx + 44, gy - 18, gy - 8, t); fire(g, cx - Math.min(66, L.W * 0.43), gy + 4, t); },
      front(b, L) { each([[-6, 0], [9, 3], [22, 1]], (x, k) => { for (let i = 0; i < 9; i++) for (let j = 0; j < 15 - i % 4 * 2; j++) b.p(L.W - x - i * 2 + Math.round((i - 4) * j * 0.05), L.H - j, i % 2 ? '#7f9a4c' : '#a8ba66'); }); },
      lights: (L) => [{ x: L.cx - Math.min(66, L.W * 0.43), y: L.gy - 6, r: 80, k: 0.96 }, { x: L.cx, y: L.gy - 16, r: 84, k: 0.72, dark: 1 }, { x: L.cx + 40, y: L.gy - 20, r: 60, k: 0.5, cool: 1, a: 0.16 }, { x: L.cx + 88, y: L.gy - 26, r: 62, k: 0.66, dark: 1 }, { x: L.cx - Math.min(82, L.W * 0.44), y: L.gy - 44, r: 26, k: 0.9 }],
    },

    // ---------- 沙丘顶上 ----------
    sand_crest: {
      far: 26, dry: true, dx: 8,
      sky(b, L) { orb(b, L, L.cx - 44, L.hz - (L.night ? 44 : 14), L.night ? 12 : 15); if (L.phase === 'day') b.ell(L.cx - 62, 20, 9, 9, '#fffbe0').ell(L.cx - 62, 20, 11, 11, 'rgba(255,250,214,.35)'); },
      back(b, L) {
        const { W, H, gy, cx } = L, far = SAND.map((c) => C.mix(c, L.night ? '#8a86b0' : '#f4d8c0', 0.42)), mid = SAND.map((c) => C.mix(c, '#f0d0a8', 0.18));
        dune(b, cx - 88, gy - 56, 96, 110, 40, far, 0.3); dune(b, cx + 62, gy - 50, 84, 118, 34, far, 0.24); dune(b, cx + 130, gy - 60, 70, 80, 44, far, 0.2);
        dune(b, cx - 24, gy - 34, 110, 140, 30, mid, 0.3);
        oasis(b, cx + Math.min(74, W * 0.42), gy - 22); caravan(b, cx - Math.min(78, W * 0.44), gy - 27);
        dune(b, cx - 128, gy - 26, 70, 120, 50, mid, 0.34);
        for (let x = 0; x < W; x++) { const u = (x - cx) / 118, top = Math.round(gy - 7 + u * u * 25 + Math.sin(x * 0.05) * 1.2), m = Math.round(gy + 4 + (x - cx) * 0.2 + Math.sin(x * 0.06) * 3); b.r(x, top, 1, H - top, SAND[1]).r(x, top, 1, 1, SAND[0]).r(x, Math.max(top + 2, m), 1, H, SAND[2]).r(x, Math.max(top + 2, m), 1, 1, SAND[0]); }
        for (let i = 0; i < 9; i++) for (let x = 0; x < W; x++) { const u = (x - cx) / 118, y = Math.round(gy + 9 + i * 5 + u * u * 25 + Math.sin(x * 0.09 + i * 1.3) * 1.6 + (x - cx) * 0.12); if ((x + i * 19) % 34 < 25) b.p(x, y, SAND[3]).p(x, y - 1, SAND[1]); }
        for (let i = 0; i < 8; i++) b.r(cx - 10 - i * 11, gy + 8 + i * 3.6, 5, 2, SAND[3]).r(cx + 2 - i * 11, gy + 10 + i * 3.6, 5, 2, SAND[3]);
        const fx = cx + Math.min(64, W * 0.4); b.r(fx, gy - 52, 3, 56, WOODD).r(fx, gy - 52, 1, 56, WOODL);
        set(b, prop('sandsled', 32, 11, (q) => { q.r(1, 5, 27, 3, WOODL).r(1, 7, 27, 1, WOODD).r(27, 3, 3, 4, WOODL).r(29, 1, 2, 3, WOODL).r(4, 3, 3, 6, WOOD).r(15, 3, 3, 6, WOOD).r(8, 2, 6, 3, RED).r(8, 2, 6, 1, '#f0705a'); }), cx + Math.min(84, W * 0.42), gy + 24);
      },
      live(g, L, t) { const fx = L.cx + Math.min(64, L.W * 0.4) + 3, y = L.gy - 51; for (let i = 0; i < 26; i++) { const dy = Math.round(Math.sin(t * 4 - i * 0.34) * (1 + i * 0.1)), h = 13 - Math.floor(i / 4.4) * 2; g.fillStyle = shade(i % 9 < 2 ? '#b83a30' : RED, L.tone); g.fillRect(fx + i, y + dy + (i >> 3), 1, h); g.fillStyle = shade(GOLD, L.tone); g.fillRect(fx + i, y + dy + (i >> 3) + (h >> 1), 1, 1); } },
      over(g, L, t) { g.fillStyle = shade('#fff0c0', L.tone); for (let i = 0; i < 26; i++) { const k = wrap(hash2(i, 5) + t * (0.12 + hash2(i, 6) * 0.1), 1); g.globalAlpha = 0.7 * Math.sin(k * Math.PI); g.fillRect(Math.round(k * (L.W + 40) - 20), Math.round(L.gy - 12 + hash2(i, 7) * 40 - k * 8), 4 + (i % 4), 1); } g.globalAlpha = 1; },
      lights: (L) => [{ x: L.cx, y: L.gy - 20, r: 90, k: 0.62, dark: 1 }],
    },

    // ---------- 冻住的湖 ----------
    snow_lake: {
      far: 36, look: 'snow', mirror: 0.24,
      cols: { day: ['#6fb4e6', '#9accf0', '#c0e0f6', '#e0f0f8', '#f8f8f0'] },
      sky(b, L) {
        const fog = L.cols[3]; peak(b, L.cx - 74, L.hz - 58, 62, 62, [C.mix('#8aa4c8', fog, 0.25), C.mix('#6f8ab4', fog, 0.25)]); peak(b, L.cx + 86, L.hz - 48, 58, 52, [C.mix('#8aa4c8', fog, 0.25), C.mix('#6f8ab4', fog, 0.25)]); peak(b, L.cx + 8, L.hz - 36, 56, 40, [C.mix('#9ab2d2', fog, 0.4), C.mix('#86a0c6', fog, 0.4)]);
        if (L.night) b.g.fillStyle = 'rgba(16,24,66,.55)', b.g.fillRect(0, 0, b.w, b.h);
      },
      back(b, L) {
        const { W, H, gy, cx } = L;
        for (let x = 0; x < W; x++) { const y = Math.round(gy - 36 + Math.sin(x * 0.05) * 2); b.r(x, y, 1, 14, '#f4f9ff').r(x, y + 9, 1, 6, '#d4e2f4'); }
        each([[-112, 46], [-94, 58], [-70, 40], [-50, 28], [44, 27], [62, 38], [84, 56], [106, 48], [-28, 20], [22, 19]], (dx, h, k) => pine(b, cx + dx, gy - 26 + (h > 45 ? 4 : 0), h, h < 30));
        b.g.drawImage(Px.bands(W, H - gy + 24, ['#e4f4fa', '#bfe2f0', '#9ccfe6', '#7fbadb'], 0.3), 0, gy - 23);
        for (let i = 0; i < 9; i++) { let x = hash2(i, 3) * W, y = gy - 16 + hash2(i, 4) * (H - gy + 8), a = hash2(i, 5) * 6.28; for (let k = 0; k < 34; k++) { b.p(x, y, '#ffffff').p(x, y + 1, '#8cc0dc'); x += Math.cos(a) * 1.3; y += Math.sin(a) * 0.42; if (k % 8 === 7) a += (hash2(i, k) - 0.5) * 2; } }
        for (let i = 0; i < 26; i++) b.r(hash2(i, 7) * W, gy - 20 + hash2(i, 8) * (H - gy + 16), 9 + (i % 5) * 4, 1, i % 3 ? '#f2fbff' : '#d0ecf6');
        for (let i = 0; i < 6; i++) { const x = hash2(i, 9) * W, y = gy - 2 + hash2(i, 10) * 30; b.ell(x, y, 12, 2.4, '#ffffff').ell(x + 3, y + 1, 9, 1.4, '#e2effa'); }
        fishhole(b, cx + Math.min(72, W * 0.36), gy + 14);
      },
      live(g, L, t) {
        for (let i = 0; i < 4; i++) { const x = wrap(hash2(i, 21) * L.W + t * (3 + i) * (i % 2 ? 1 : -1), L.W + 30) - 15, y = L.gy + 7 + i * 6, d = i % 2 ? 1 : -1, c = ['#e8804a', '#5f86b4', '#e8a04a', '#6a8fbc'][i]; g.globalAlpha = 0.42; g.fillStyle = shade(c, L.tone); g.fillRect(Math.round(x) - 4, y, 9, 3); g.fillRect(Math.round(x) - 2, y - 1, 5, 5); g.fillRect(Math.round(x - d * 6), y - 1 + (Math.floor(t * 6 + i) % 2), 2, 4); g.globalAlpha = 1; }
      },
      front(b, L) { const { W, H } = L; for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const x = s < 0 ? i : W - 1 - i, h = Math.round(15 * Math.pow(1 - i / 40, 1.4) + Math.sin(i * 0.5) * 1.4); b.r(x, H - h, 1, h + 1, '#ffffff').r(x, H - h + 4, 1, h, '#dce9f8'); } icicles(b, W); },
      lights: (L) => [{ x: L.cx + Math.min(72, L.W * 0.36) + 16, y: L.gy + 4, r: 50, k: 0.9 }, { x: L.cx, y: L.gy - 18, r: 90, k: 0.62, dark: 1 }],
      over(g, L, t) { if (!L.wet) for (let i = 0; i < 22; i++) { const a = Math.sin(t * 2 + i * 1.7); if (a > 0.4) { g.fillStyle = '#ffffff'; g.fillRect(Math.round(hash2(i, 31) * L.W), Math.round(L.gy - 40 + hash2(i, 32) * 60), 1, 1); } } },
    },

    // ---------- 夜里的光 ----------
    snow_aurora: {
      far: 34, only: 'night', dry: true, clear: true, look: 'snow',
      cols: { night: ['#070d28', '#0c1638', '#12244c', '#1c3a62', '#2c5876'] },
      air(g, L, t) { aurora(g, L, t); },
      back(b, L) {
        const { W, H, gy, cx } = L, dark = ['#5a78a8', '#40598c'];
        peak(b, cx - 96, gy - 64, 58, 40, dark); peak(b, cx + 74, gy - 58, 66, 34, dark); peak(b, cx - 20, gy - 50, 54, 26, dark);
        for (let x = 0; x < W; x++) { const y = Math.round(gy - 27 + Math.sin(x * 0.032 + 1) * 5 + Math.sin(x * 0.09) * 1.4); b.r(x, y, 1, H, '#e6f0fc').r(x, y, 1, 2, '#ffffff'); }
        each([[-104, 40], [-84, 30], [98, 44], [80, 32], [112, 28], [-64, 20], [62, 19]], (dx, h) => pine(b, cx + dx, gy - 18 + (h >> 3), h, true));
        igloo(b, cx + Math.min(58, W * 0.36), gy - 10);
        for (let x = 0; x < W; x++) { const y = Math.round(gy - 9 + Math.sin(x * 0.045) * 3); b.r(x, y, 1, H, '#f2f8ff').r(x, y, 1, 1, '#ffffff').r(x, gy + 12 + Math.round(Math.sin(x * 0.06 + 2) * 4), 1, H, '#dbe7f8'); }
        for (let i = 0; i < 30; i++) b.r(hash2(i, 3) * W, gy - 4 + hash2(i, 4) * 40, 4 + i % 5, 1, i % 2 ? '#ffffff' : '#c4d6f0');
        set(b, snowlamp(), cx - Math.min(62, W * 0.4), gy + 6);
      },
      live(g, L, t) { g.globalCompositeOperation = 'lighter'; g.fillStyle = '#2ee0a0'; for (let i = 0; i < 5; i++) { g.globalAlpha = 0.022 + 0.008 * Math.sin(t * 0.7 + i); g.fillRect(0, L.gy - 30 + i * 6, L.W, L.H); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; },      // 雪地也映绿了
      over(g, L, t) {
        for (let i = 0; i < 24; i++) { const a = Math.sin(t * 1.6 + i * 2.1); if (a > 0.3) { g.globalAlpha = a; g.fillStyle = i % 2 ? '#c8ffe8' : '#ffffff'; g.fillRect(Math.round(hash2(i, 33) * L.W), Math.round(L.gy - 6 + hash2(i, 34) * 34), 1, 1); } }
        g.globalAlpha = 1;
      },
      lights: (L) => [{ x: L.cx - Math.min(62, L.W * 0.4), y: L.gy - 4, r: 60, k: 0.95 }, { x: L.cx + Math.min(58, L.W * 0.36), y: L.gy - 18, r: 40, k: 0.9 }, { x: L.cx, y: L.gy - 10, r: 120, k: 0.55, cool: 1, dark: 1 }],
    },

    // ---------- 枫桥，桥当中 ----------
    maple_bridge: {
      far: 52, look: 'autumn', fall: 'leaf',
      sky(b, L) { ridge(b, L.hz + 2, 24, C.mix(L.cols[3], '#7a8ab0', 0.4), 2.2, L.hz + 3); orb(b, L, L.cx - 8, L.hz - (L.night ? 46 : 14), L.night ? 10 : 11); water(b, L.hz + 2, L.H, SEA[L.phase]); },
      air(g, L, t) { track(g, L, L.cx - 8, 9, t); glints(g, L.W, L.hz + 3, L.gy, t, '#ffffff', 18); },
      back(b, L) {
        const { W, H, gy, cx } = L;
        bridge(b, cx, gy - 47, 34, 10);
        for (const s of [-1, 1]) each([[23, 15, 5], [38, 23, 10], [58, 33, 17], [86, 46, 26], [122, 60, 34]], (d, h, dy, i) => house(b, cx + s * d, gy - 51 + dy, Math.round(h * 0.95), h, s, i));
        rail(b, L);
      },
      live(g, L, t) { const x = L.cx + Math.sin(t * 0.12) * 12 + 2, c = K.tint(G.Scenery.kit.speck(0), L.tone); g.drawImage(c, Math.round(x - 34), L.gy - 38); g.fillStyle = '#ffcf7a'; g.fillRect(Math.round(x - 30), L.gy - 31, 3, 3); },
      front(b, L) { const { W, H, cx, gy } = L; bough(b, -4, 12, 1, Math.min(96, W * 0.46), 16, 'autumn', 11, 3); bough(b, W + 4, 4, -1, Math.min(84, W * 0.42), 22, 'autumn', 11, 9); },
      lights: (L) => [-1, 1].flatMap((s) => [[60, 40], [88, 34], [36, 44]].map(([d, up]) => ({ x: L.cx + s * d, y: L.gy - up, r: 26, k: 0.85 }))).concat({ x: L.cx, y: L.gy - 16, r: 92, k: 0.7, dark: 1 }),
    },

    // ---------- 第八盏 ----------
    maple_eight: {
      far: 44, only: 'night', look: 'autumn', dry: true,
      sky(b, L) { water(b, L.hz, L.H, SEA.night); stars(b, L.hz, 20); },
      air(g, L, t) {
        const { cx, hz } = L; glints(g, L.W, hz, L.gy, t, '#8fa6e8', 20);
        this.lamps(L).forEach((p, i) => shine(g, p.x, hz + 3, hz + 24, 3, t + i, '#ffb45a')); shine(g, cx, hz + 3, L.gy + 10, 8, t, '#ffd890');
      },
      lamps: (L) => Array.from({ length: 7 }, (_, i) => { const u = (i - 3) / 3; return { x: L.cx + u * Math.min(92, L.W * 0.43), y: L.hz - (i === 3 ? 50 : 47) + u * u * 25 }; }),
      back(b, L) {
        const { W, H, gy, cx, hz } = L;
        for (const s of [-1, 1]) each([[70, 30, -2], [104, 44, 2]], (d, h, dy, i) => house(b, cx + s * d, hz + 2 + dy, Math.round(h * 1.05), h, s, i + 2));
        bridge(b, cx, hz + 1, Math.min(112, W * 0.62), 24, true);
        slabs(b, gy - 8, ['#cfccd4', '#aaa7b2', '#7f7c8c']); b.r(0, gy - 9, W, 2, '#e4e0e6').r(0, gy - 11, W, 2, '#7f7c8c');
      },
      live(g, L, t) {
        this.lamps(L).forEach((p, i) => lantern(g, p.x, p.y, 2, t, 1, i));
        lantern(g, L.cx, L.hz - 26, 3, t, 2, 9);
        for (let i = 0; i < 5; i++) { const x = wrap(hash2(i, 3) * L.W + t * 2, L.W + 20) - 10; g.drawImage(X.float(Math.floor(t * 5 + i) % 6 === 0), Math.round(x), Math.round(L.hz + 14 + i * 3)); }
      },
      front(b, L) { bough(b, -4, 4, 1, Math.min(66, L.W * 0.36), 20, 'autumn', 10, 3); bough(b, L.W + 4, 8, -1, Math.min(60, L.W * 0.34), 16, 'autumn', 10, 9); },
      lights(L) { return this.lamps(L).map((p) => ({ x: p.x, y: p.y + 9, r: 30, k: 0.9 })).concat({ x: L.cx, y: L.hz - 8, r: 62, k: 0.98, a: 0.42 }, { x: L.cx, y: L.gy - 14, r: 96, k: 0.76, dark: 1 }); },
      fall: 'leaf',
    },

    // ---------- 竹海 ----------
    grove_sea: {
      far: 30, look: 'spring', fall: 'bamboo', clear: true,
      cols: { day: ['#8fce84', '#a8dc90', '#c4e8a4', '#dcf2ba', '#f0f8d0'], dawn: ['#7fb494', '#a4cca4', '#c8dcb4', '#e8e4c0', '#f8ecc8'], dusk: ['#7a8a5c', '#a8a468', '#d8bc74', '#f4cc84', '#fce0a0'], night: ['#0c2430', '#123440', '#1a4650', '#245a5c', '#347064'] },
      back(b, L) {
        const { W, H, gy, cx } = L, sh = L.night ? 0.3 : 0;
        for (let i = 0; i < W / 5; i++) cane(b, Math.round(i * 5 + hash2(i, 3) * 4), 2, gy - 16, ['#c8e8a0', '#b0da8c', '#98c87c'], i);
        for (let i = 0; i < W / 11; i++) cane(b, Math.round(i * 11 + hash2(i, 4) * 8), 4, gy - 12, ['#b4dc7c', '#86c060', '#66a24c'], i + 40);
        for (let i = 0; i < W / 14; i++) spray(b, hash2(i, 5) * W, hash2(i, 6) * (gy - 60), i % 2 ? 1 : -1, 6, ['#9ed070', '#7cb858', '#bce48c']);
        K.turf(b, L, gy - 15, 'spring', true);
        road(b, cx, gy - 15, H + 2, 26, 104, ['#e8d8a8', '#d0b880', '#a89058'], 14);
        for (let i = 0; i < W / 3; i++) b.r(hash2(i, 61) * W, gy - 10 + hash2(i, 62) * (H - gy + 6), 4, 1, i % 3 ? '#a8bc58' : '#d8d088');
        each([[-Math.min(58, W * 0.42), 6, 4], [Math.min(66, W * 0.44), 4, 7], [Math.min(48, W * 0.36), -4, 2]], (dx, dy, k) => set(b, shoot(), cx + dx, gy + dy));
        for (let i = 0; i < 6; i++) { const x = (i < 3 ? i * 19 - 4 : W - (i - 3) * 21 - 8); cane(b, Math.round(x), 8, gy + 2 + (i % 3) * 3, ['#a8dc6c', '#66ac48', '#3f8038'], i + 80); }
      },
      live(g, L, t) {
        if (L.night || L.wet) return;
        for (let i = 0; i < 5; i++) { const x = L.W * (0.12 + i * 0.2) + Math.sin(t * 0.2 + i) * 5, a = 0.13 + 0.05 * Math.sin(t * 0.7 + i * 2); g.globalAlpha = a; g.fillStyle = L.phase === 'dusk' ? '#ffd890' : '#fffce0'; for (let y = 0; y < L.gy + 8; y += 2) g.fillRect(Math.round(x - y * 0.34), y, 9 + Math.round(y * 0.07) + (i % 2) * 5, 2); } g.globalAlpha = 1;
      },
      front(b, L) { const { W, H } = L; for (const s of [-1, 1]) { const x = s < 0 ? -3 : W - 9; cane(b, x, 12, H, ['#8cc858', '#4c9040', '#2c6434'], s < 0 ? 5 : 9); each([[30, 9], [74, 11], [12, 8]], (y, n) => spray(b, x + (s < 0 ? 11 : 0), y, -s, n, ['#5fa848', '#3f8a40', '#86cc5c'])); } },
      over(g, L, t) { if (L.night) K.fireflies(g, t, Array.from({ length: 12 }, (_, i) => [hash2(i, 41) * L.W, L.gy - 60 + hash2(i, 42) * 70])); },
      lights: (L) => [{ x: L.cx, y: L.gy - 22, r: 90, k: 0.7, dark: 1 }],
    },

    // ---------- 跟熊猫 ----------
    grove_panda: {
      far: 30, look: 'spring', fall: 'bamboo', clear: true, dx: -36,
      cols: { day: ['#a8dc90', '#bce69c', '#d2f0b0', '#e4f6c4', '#f4fad8'], dawn: ['#8cbc9c', '#b0d4ac', '#d0e0b8', '#ece8c4', '#f8eccc'], dusk: ['#84905c', '#b0a868', '#dcc078', '#f4d088', '#fce4a8'], night: ['#0c2430', '#123440', '#1a4650', '#245a5c', '#347064'] },
      back(b, L) {
        const { W, H, gy, cx } = L;
        for (let i = 0; i < W / 6; i++) cane(b, Math.round(i * 6 + hash2(i, 13) * 4), 2, gy - 20, ['#cce8a4', '#b8dc94', '#a0cc84'], i);
        for (let i = 0; i < W / 17; i++) cane(b, Math.round(i * 17 + hash2(i, 14) * 9), 5, gy - 14, ['#b8e080', '#86c060', '#66a24c'], i + 20);
        for (let i = 0; i < W / 11; i++) spray(b, hash2(i, 15) * W, hash2(i, 16) * (gy - 66), i % 2 ? 1 : -1, 7, ['#9ed070', '#7cb858', '#bce48c']);
        K.turf(b, L, gy - 20, 'spring'); 
        for (let i = 0; i < 8; i++) clump(b, cx + 20 + i * 15, gy - 20 + (i % 2) * 3, 8, K.LEAF.green, i * 5);
      },
      live(g, L, t) { panda(g, L, L.cx + 86, L.gy + 5, t); },
      front(b, L) { const { W, H } = L; for (const s of [-1, 1]) { const x = s < 0 ? -4 : W - 8; cane(b, x, 12, H, ['#8cc858', '#4c9040', '#2c6434'], s < 0 ? 5 : 9); each([[24, 10], [62, 9]], (y, n) => spray(b, x + (s < 0 ? 11 : 0), y, -s, n, ['#5fa848', '#3f8a40', '#86cc5c'])); } for (let i = 0; i < W / 5; i++) { const x = i * 5 + hash2(i, 3) * 4, h = 5 + hash2(i, 4) * 8; for (let k = 0; k < h; k++) b.p(Math.round(x + (i % 2 ? 1 : -1) * k * 0.25), H - k, i % 3 ? '#4f9a40' : '#8cc858'); } },
      over(g, L, t) { if (L.night) K.fireflies(g, t, Array.from({ length: 9 }, (_, i) => [hash2(i, 41) * L.W, L.gy - 60 + hash2(i, 42) * 60])); },
      lights: (L) => [{ x: L.cx + 30, y: L.gy - 22, r: 112, k: 0.72, dark: 1 }],
    },

    // ---------- 城门洞 ----------
    capital_gate: {
      far: 26, look: 'autumn', fall: 'ginkgo',
      sky(b, L) { ridge(b, L.hz, 10, C.mix(L.cols[3], '#8a86a0', 0.4), 1.1, L.H); },
      back(b, L) {
        const { W, H, gy, cx } = L, r = 33, base = gy - 5, side = 24, top = base - r - side - 7;
        b.r(0, top, W, H, '#a4a2b0'); for (let y = top, k = 0; y < base; y += 6, k++) { b.r(0, y, W, 1, '#8b8999'); for (let x = (k % 2) * 8 - 4; x < W; x += 16) b.r(x, y, 1, 6, '#8b8999').r(x + 1, y + 1, 14, 1, '#b6b4c0'); }
        for (let x = -6; x < W; x += 18) b.r(x, top - 9, 11, 10, '#a4a2b0').r(x, top - 9, 11, 1, '#c8c6d0').r(x + 10, top - 8, 1, 9, '#7c7a8c'); b.r(0, top, W, 2, '#c8c6d0');
        tower(b, cx, top - 8, L);
        for (let y = 0; y < r + side; y++) { const w = y < r ? Math.round(Math.sqrt(r * r - (r - y) * (r - y))) : r, Y = base - r - side + y; b.r(cx - w - 6, Y, w * 2 + 12, 1, y % 5 === 0 ? '#74728a' : '#8e8ca0'); }
        for (let i = 0; i < 15; i++) { const a = Math.PI * (i + 0.5) / 15; b.line(Math.round(cx - Math.cos(a) * (r + 1)), Math.round(base - side - Math.sin(a) * (r + 1)), Math.round(cx - Math.cos(a) * (r + 6)), Math.round(base - side - Math.sin(a) * (r + 6)), '#5f5d74'); }
        b.g.save(); b.g.beginPath(); b.g.arc(cx, base - side, r, Math.PI, 0); b.g.rect(cx - r, base - side, r * 2, side + 1); b.g.clip(); street(b, cx, base, r); b.g.restore();
        for (const s of [-1, 1]) { const x = s < 0 ? cx - r - 1 : cx + r - 9; b.r(x, base - 40, 10, 40, '#b03830').r(x, base - 40, 1, 40, '#d8604a').r(x + 9, base - 40, 1, 40, '#6a2428'); for (let j = 0; j < 6; j++) for (let k = 0; k < 2; k++) b.r(x + 2 + k * 4, base - 36 + j * 6, 2, 2, '#ffd65a'); }
        slabs(b, base, ['#dcd6d6', '#beb8bc', '#949098']);
        for (const s of [-1, 1]) ginkgo(b, cx + s * 92, gy + 1, s);
        for (const s of [-1, 1]) set(b, K.pot('autumn'), cx + s * 50, gy + 1);
      },
      live(g, L, t) {
        const folk = [['#7fb069', 'down'], ['#d8604a', 'right'], ['#5b88c8', 'left']];
        folk.forEach(([c, dir], i) => { const x = dir === 'down' ? L.cx - 16 : L.cx + Math.sin(t * 0.25 + i * 2) * 22, d = dir === 'down' ? 'down' : Math.cos(t * 0.25 + i * 2) > 0 ? 'right' : 'left', pic = K.tint(G.Sprites.char({ skin: 0, hair: i, style: i ? 'short' : 'twin', shirtColor: c, pantsColor: '#5a5a7a', cut: 'robe', hatColor: '#4a4258' })[d][dir === 'down' ? 0 : [1, 0, 2, 0][Math.floor(t * 6 + i) % 4]], L.tone); g.drawImage(pic, Math.round(x) - 8, L.gy - 34 - i * 2); });
        for (const s of [-1, 1]) lantern(g, L.cx + s * 47, L.gy - 66, 3, t, 2, s);
      },
      over(g, L, t) { if (!L.wet && !L.night) birds(g, t, [[wrap(t * 11, L.W + 60) - 30, 14, 3], [wrap(t * 11 + 14, L.W + 60) - 30, 9, 3], [wrap(t * 11 + 30, L.W + 60) - 30, 17, 2]], '#ffffff'); },
      lights: (L) => [-1, 1].map((s) => ({ x: L.cx + s * 47, y: L.gy - 53, r: 56, k: 0.95 })).concat({ x: L.cx, y: L.gy - 34, r: 60, k: 0.9 }, { x: L.cx, y: L.gy - 6, r: 80, k: 0.76, dark: 1 }),
    },

    // ---------- 城墙上的灯 ----------
    capital_lamps: {
      far: 58, only: 'night', dry: true, look: 'autumn',
      sky(b, L) { stars(b, L.hz, 26); moon(b, Math.round(L.cx + 66), 18, 8); },
      air(g, L, t) { for (let i = 0; i < 15; i++) { const k = wrap(hash2(i, 3) + t * (0.012 + hash2(i, 5) * 0.012), 1), x = hash2(i, 4) * L.W + Math.sin(t * 0.3 + i) * 6 + k * 14, y = L.hz + 8 - k * (L.hz + 20), big = i % 3 === 0; skylamp(g, Math.round(x), Math.round(y), big && k < 0.7, t + i); } },
      back(b, L) {
        const { W, H, gy, cx } = L;
        for (let row = 0; row < 4; row++) for (let i = -1; i < W / (15 + row * 6) + 1; i++) { const w = 15 + row * 6, x = i * w + (row % 2) * w * 0.5 + hash2(i, row) * 5, y = gy - 62 + row * 9 + hash2(i, row + 5) * 3; b.r(x, y, w - 2, 16, ['#b0a49c', '#a8948a', '#a08a80', '#988078'][row]); for (let r = 0; r < 4 + row; r++) b.r(Math.round(x - 2 + r * 0.8), y - r, Math.round(w + 2 - r * 1.6), 1, row % 2 ? (r % 2 ? '#6a7088' : '#7c829a') : r % 2 ? '#8a6a5a' : '#a07c68'); b.r(x + 4, y + 3, 3, 3, '#ffe39a').r(x + w - 9, y + 3, 3, 3, hash2(i, row + 9) > 0.4 ? '#ffe39a' : '#5a4a5a'); }
        pagoda(b, cx - Math.min(74, W * 0.4), gy - 46);
        wallwalk(b, L);
      },
      live(g, L, t) { this.lamps(L).forEach((p, i) => lantern(g, p.x, p.y, 1, t, p.k, i)); },
      lamps: (L) => [-1, 1].flatMap((s) => [[58, 62, 2], [100, 66, 2]].map(([d, up, k]) => ({ x: L.cx + s * Math.min(d, L.W * 0.4 + (d > 60 ? 40 : 0)), y: L.gy - up, k }))),
      lights(L) { const { W, cx, gy } = L; return this.lamps(L).map((p) => ({ x: p.x, y: p.y + 12, r: 62, k: 0.95 })).concat({ x: cx, y: gy - 16, r: 92, k: 0.8, dark: 1 }, { x: cx, y: gy - 48, r: Math.max(130, W * 0.62), k: 0.72, flat: 0.22, dark: 1 }); },
    },
  });

  // ---------- 零件 ----------
  /** 月牙形的一汪水，两头翘、两头尖。 */
  function spring(b, L) {
    const { cx, gy } = L, w = Math.min(104, L.W * 0.72), x0 = cx + 12;
    for (let x = -w; x <= w; x++) { const s = Math.sqrt(Math.max(0, 1 - (x / w) * (x / w))), y0 = Math.round(gy - 24 + s * 5), y1 = Math.round(gy - 23 + s * 19), h = y1 - y0; b.r(x0 + x, y0 - 2, 1, h + 4, '#c89a5c').r(x0 + x, y0, 1, h, '#357ea8').r(x0 + x, y0, 1, Math.ceil(h * 0.6), '#4a9cbc').r(x0 + x, y0, 1, Math.ceil(h * 0.28), '#7cc8d8').r(x0 + x, y0, 1, 1, '#c0eef0'); }
    for (let i = 0; i < 40; i++) { const u = hash2(i, 5) * 2 - 1, x = x0 + u * w, y = gy - 24 + Math.sqrt(1 - u * u) * 5, h = 5 + hash2(i, 6) * 9; if (Math.abs(u) < 0.3) continue; for (let k = 0; k < h; k++) b.p(Math.round(x + k * 0.2 * (i % 2 ? 1 : -1)), Math.round(y - k + 2), i % 3 ? '#7f9a4c' : '#a8ba66'); }
  }
  const shineIn = (g, x, y0, y1, t) => { g.fillStyle = '#fff3c8'; for (let y = Math.round(y0); y < y1; y += 1) { const k = (y - y0) / (y1 - y0), w = 11 * Math.sqrt(Math.max(0, 1 - Math.pow(k * 2 - 1, 2))); g.globalAlpha = 0.86; g.fillRect(Math.round(x - w + Math.sin(t * 1.5 + y) * 1.4), y, Math.round(w * 2), 1); } g.globalAlpha = 1; };
  /** 泉边那座两层的小楼阁。 */
  const pavilion = () => part('sandpavilion', () => { const b = Px.brush(44, 46), roof = (y, w, h) => { for (let r = 0; r < h; r++) { const k = Math.round(w - (h - r) * 1.7 + (r > h - 3 ? 2 : 0)); b.r(22 - k, y + r, k * 2, 1, r % 2 ? '#4f6a78' : '#6a8a94'); } b.r(22 - w - 2, y + h - 2, 3, 1, '#4f6a78').r(22 + w, y + h - 2, 3, 1, '#4f6a78'); }; b.r(20, 1, 3, 4, GOLD); roof(4, 13, 6); b.r(13, 10, 18, 8, '#e8c89a').r(13, 10, 2, 8, RED).r(29, 10, 2, 8, RED).r(18, 12, 3, 4, '#ffe39a').r(23, 12, 3, 4, '#ffe39a'); roof(18, 19, 7); b.r(8, 25, 28, 17, '#e8c89a'); for (const x of [8, 16, 26, 34]) b.r(x, 25, 2, 17, RED); b.r(19, 30, 6, 12, '#ffcf80').r(11, 30, 4, 5, '#ffe39a').r(29, 30, 4, 5, '#ffe39a').r(4, 42, 36, 4, '#b8a890').r(4, 42, 36, 1, '#e0d4bc'); return Px.out(b); });
  /** 一小堆火。 */
  function fire(g, x, y, t) { const X0 = Math.round(x), Y = Math.round(y); g.fillStyle = '#5a3a2a'; g.fillRect(X0 - 9, Y - 3, 18, 3); g.fillStyle = '#7a4c2c'; g.fillRect(X0 - 7, Y - 5, 14, 2); each([[-5, 7, '#ff8a2e'], [-1, 13, '#ff8a2e'], [4, 8, '#ff8a2e'], [-3, 6, '#ffc44d'], [1, 9, '#ffc44d'], [0, 4, '#fff2a0']], (dx, h, c, i) => { const q = Math.round(h * (0.8 + 0.25 * Math.sin(t * 9 + dx * 3))); g.fillStyle = c; g.fillRect(X0 + dx - 1, Y - 5 - q, 3, q); }); g.fillStyle = '#ffd27a'; for (let i = 0; i < 6; i++) { const k = wrap(t * 0.6 + hash2(i, 3), 1); g.globalAlpha = 1 - k; g.fillRect(Math.round(X0 + Math.sin(i * 3 + t * 2) * 7 * k), Math.round(Y - 14 - k * 26), 1, 1); } g.globalAlpha = 1; }
  /** 从沙丘顶上望下去：一点绿、一弯水、几间土房。 */
  function oasis(b, x, y) { b.ell(x, y, 24, 5, '#8fae5a').ell(x - 2, y - 1, 18, 3, '#a8c46c').ell(x + 6, y + 1, 11, 2.4, '#4f9ab8').ell(x + 6, y, 9, 1.2, '#8fd0dc'); each([[-18, 6, 5], [-10, 8, 7], [-2, 6, 5], [18, 7, 6]], (dx, w, h) => b.r(x + dx, y - h, w, h, '#e8c890').r(x + dx, y - h, w, 1, '#fff0c8').r(x + dx + w - 1, y - h, 1, h, '#b88c58').p(x + dx + 2, y - h + 3, '#6a4630')); each([[-14, 0], [12, 1], [4, 0]], (dx) => b.r(x + dx, y - 9, 1, 8, '#7a5a3a').r(x + dx - 3, y - 10, 7, 1, '#6a9a4c').r(x + dx - 2, y - 11, 5, 1, '#8cbc5c').p(x + dx - 4, y - 9, '#6a9a4c').p(x + dx + 4, y - 9, '#6a9a4c')); }
  /** 远远的一队骆驼。 */
  function caravan(b, x, y) { for (let i = 0; i < 4; i++) { const X0 = x + i * 11, Y = y + Math.round(Math.sin(i) * 1); b.r(X0, Y - 4, 6, 3, '#7a5238').r(X0 + 1, Y - 6, 1, 2, '#7a5238').r(X0 + 4, Y - 6, 1, 2, '#7a5238').r(X0 + 6, Y - 7, 1, 4, '#7a5238').r(X0 + 6, Y - 7, 2, 1, '#7a5238').r(X0, Y - 1, 1, 3, '#7a5238').r(X0 + 5, Y - 1, 1, 3, '#7a5238').r(X0 + 2, Y - 6, 2, 3, i % 2 ? RED : '#4f8a9a'); } }
  /** 冰上凿开的洞、小凳、灯、一根短竿。 */
  function fishhole(b, x, y) { b.ell(x - 8, y, 13, 4.4, '#ffffff').ell(x - 8, y, 11, 3.4, '#2f6a94').ell(x - 8, y + 1, 9, 2, '#4a8ab4'); set(b, prop('icestool', 19, 21, (q) => { q.r(1, 11, 11, 3, WOODL).r(1, 13, 11, 1, WOOD).r(2, 14, 2, 6, WOODD).r(9, 14, 2, 6, WOODD).r(12, 13, 7, 8, '#6a8aa8').r(12, 13, 7, 1, '#a8c4dc').r(13, 11, 3, 3, '#e8a06a').r(16, 10, 2, 4, '#8fb8d8').r(4, 6, 5, 5, '#ffcf70').r(3, 5, 7, 1, '#8f2630').r(5, 3, 3, 2, '#8f2630').r(6, 7, 1, 3, '#fff6d0'); }), x + 16, y + 8); b.line(x + 8, y - 6, x - 7, y - 20, '#8a5c38').line(x - 7, y - 20, x - 8, y - 1, '#e8f0f8'); }
  /** 顶上挂着的冰凌。 */
  function icicles(b, W) { for (let x = 0; x < W; x += 5) { const h = 3 + hash2(x, 3) * 11; for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round(3 * (1 - k / h))); b.r(x + 1 + ((3 - w) >> 1), k, w, 1, k < 2 ? '#ffffff' : '#c8e4f4').p(x + 1 + ((3 - w) >> 1), k, '#ffffff'); } } b.r(0, 0, W, 3, '#ffffff'); }
  /** 雪屋，门里透着光。 */
  function igloo(b, x, y) { for (let r = 0; r < 24; r++) { const w = Math.round(25 * Math.sqrt(1 - Math.pow((24 - r) / 25, 2))); b.r(x - w, y - 24 + r, w * 2, 1, r % 6 === 0 ? '#a8c0e0' : '#eef5ff').r(x + Math.round(w * 0.5), y - 24 + r, Math.round(w * 0.5), 1, r % 6 === 0 ? '#8fa8d0' : '#cddcf2'); if (r % 6) for (let i = 0; i < 6; i++) { const px = x - w + ((i + (Math.floor(r / 6) % 2) * 0.5) * w * 2) / 5.5; if (px < x + w) b.p(px, y - 24 + r, '#a8c0e0'); } } b.ell(x - 6, y - 7, 9, 9, '#eef5ff').ell(x - 6, y - 6, 6.4, 7, '#ffcf80').r(x - 13, y - 5, 14, 6, '#ffcf80').ell(x - 6, y - 4, 4, 4, '#ffe9b0').r(x - 15, y, 34, 2, '#ffffff'); }
  /** 雪堆里插的一盏灯。 */
  const snowlamp = () => prop('snowlamp', 15, 19, (b) => b.r(6, 1, 3, 2, '#8f2630').r(3, 3, 9, 1, '#8f2630').r(3, 4, 9, 7, '#ff9a4a').r(5, 5, 5, 5, '#ffe08a').r(7, 6, 1, 3, '#ffffff').r(3, 11, 9, 1, '#8f2630').ell(7.5, 15, 7, 4, '#ffffff').ell(9, 16, 5, 3, '#d4e2f4'));
  /** 天上那几匹会动的光：底边亮，一缕一缕往上散，绿的底、紫的梢。 */
  function aurora(g, L, t) {
    const { W, hz } = L, bands = [[0.5, 0, 0.62, 0.62], [0.74, 2.3, 0.66, 0.9], [0.92, 4.6, 0.5, 0.55]], cols = ['#d8ffe8', '#6affb8', '#3cf0a4', '#2ee0a0', '#2ccca8', '#38a8c0', '#5a86d8', '#8a68dc', '#b058d8', '#c850c8'], as = [0.5, 0.56, 0.5, 0.42, 0.34, 0.26, 0.2, 0.15, 0.1, 0.05];
    g.globalCompositeOperation = 'lighter';
    for (const [at, ph, tall, power] of bands) for (let x = 0; x < W; x += 2) {
      const u = x / 118, y = hz * at + Math.sin(u * 2.4 + t * 0.26 + ph) * hz * 0.13 + Math.sin(u * 6.2 - t * 0.42 + ph) * hz * 0.04, ray = 0.62 + 0.38 * Math.sin(u * 23 + t * 0.9 + ph * 3) * Math.sin(u * 9 - t * 0.5), a = power * ray * clamp(0.62 + 0.55 * Math.sin(u * 1.7 + ph * 1.9 + t * 0.13), 0.12, 1), h = hz * tall * (0.8 + 0.3 * ray), q = Math.ceil(h / 10);
      for (let k = 0; k < 10; k++) { g.globalAlpha = a * as[k]; g.fillStyle = cols[k]; g.fillRect(x, Math.round(y - (k + 1) * h / 10), 2, q); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  /** 白墙黑瓦的一间，s 是在河的哪一边；底边在 y。 */
  function house(b, x, y, w, h, s, i) {
    const l = Math.round(x - (s < 0 ? w : 0)), wh = Math.round(h * 0.62), rh = h - wh, wall = i % 2 ? '#f4efe4' : '#eae4d8', k = Math.max(1, Math.round(h / 24));
    b.r(l, y - wh, w, wh, wall).r(s < 0 ? l + w - k : l, y - wh, k, wh, '#c4bcb4').r(l, y - Math.round(wh * 0.16), w, Math.round(wh * 0.16), '#b8b4b8');
    for (let r = 0; r < rh; r++) { const inset = Math.round(r * 0.55); b.r(l - 2 * k + inset, y - wh - r, w + 4 * k - inset * 2, 1, r % (k + 1) === 0 ? '#6a6f86' : '#4c5066'); }
    b.r(l - 2 * k, y - wh, w + 4 * k, k, '#2f3246');
    for (const q of [0, w - 3 * k]) b.r(l + q, y - wh - rh - k, 3 * k, rh + k, wall).r(l + q - k, y - wh - rh - 2 * k, 5 * k, k + 1, '#3f4358');      // 马头墙
    const n = Math.max(1, Math.floor(w / (11 * k))); for (let j = 0; j < n; j++) { const wx = l + Math.round((j + 0.5) * w / n) - 2 * k; b.r(wx - 1, y - Math.round(wh * 0.72) - 1, 4 * k + 2, 4 * k + 2, '#6a4a3a').r(wx, y - Math.round(wh * 0.72), 4 * k, 4 * k, '#ffd88a').r(wx + 2 * k, y - Math.round(wh * 0.72), 1, 4 * k, '#6a4a3a'); }
    if (h > 30) { const dx = s < 0 ? l + w - 5 * k : l + 3 * k; b.put(X.lamp(), dx, y - wh + k); }
  }
  /** 石拱桥，侧着看：half 半个桥长，r 桥洞多大。big 是眼前那座，画得细。 */
  function bridge(b, cx, y, half, r, big) {
    const hump = big ? 26 : 9, top = (x) => y - r - 4 - hump * 0.3 - Math.max(0, 1 - Math.pow((x - cx) / half, 2)) * hump * 0.7 + (big ? Math.pow((x - cx) / half, 2) * 12 : 0);
    for (let x = Math.round(cx - half); x < cx + half; x++) { const t0 = Math.round(top(x)), u = Math.abs(x - cx), open = u < r ? Math.round(y - Math.sqrt(r * r - u * u)) : y + 2; b.r(x, t0, 1, open - t0, '#aca8b4').r(x, t0, 1, 1, '#e8e4ec'); if (big) { for (let q = t0 + 6; q < open; q += 6) b.p(x, q, '#8f8b9a'); if ((x + (Math.floor((x * 7) % 3)) * 4) % 13 === 0) b.r(x, t0 + 1, 1, Math.min(5, open - t0 - 1), '#8f8b9a'); if (u < r + 3 && u >= 0) { const o2 = u < r + 3 ? Math.round(y - Math.sqrt((r + 3) * (r + 3) - u * u)) : open; b.r(x, o2, 1, Math.min(4, Math.max(0, open - o2)), '#cfcbd6'); } b.r(x, t0 - 5, 1, 2, '#d4d0da'); if (x % 9 === 0) b.r(x, t0 - 7, 2, 8, '#d4d0da').r(x, t0 - 8, 2, 1, '#f0ecf2'); } else if (x % 5 === 0) b.r(x, t0 - 2, 1, 2, '#d4d0da'); }
  }
  /** 桥栏：石板、栏板、一根根望柱。 */
  function rail(b, L) {
    const { W, gy } = L;
    slabs(b, gy - 5, ['#d8d6da', '#b8b6be', '#8e8c98']);
    b.r(0, gy - 20, W, 16, '#c4c0c8').r(0, gy - 20, W, 1, '#f0ecf0').r(0, gy - 6, W, 2, '#8a8696'); for (let x = -8; x < W; x += 40) b.r(x + 9, gy - 17, 28, 9, '#a9a5b2').r(x + 10, gy - 16, 26, 7, '#b8b4c0').r(x + 14, gy - 14, 18, 1, '#8a8696').r(x + 18, gy - 12, 10, 1, '#8a8696');
    for (let x = -8; x < W + 8; x += 40) set(b, prop('bridgepost', 7, 13, (q) => q.r(1, 5, 5, 8, '#c4c0c8').r(1, 5, 1, 8, '#e4e0e6').r(5, 5, 1, 8, '#9a96a6').r(0, 4, 7, 2, '#d8d4dc').ell(3.5, 2, 2.6, 2.2, '#d8d4dc').p(2, 1, '#f8f4f8')), x + 2, gy - 1);
  }
  /** 睡着的熊猫：趴着，脑袋朝他们这边，肚子一起一伏。底边在 y。 */
  function panda(g, L, x, y, t) {
    const up = Math.sin(t * 1.3) > 0 ? 1 : 0, c = K.tint(part('albumpanda:' + up, () => prop('albumpanda' + up, 62, 40, (b) => {
      const F = '#fbf8ee', D = '#dcd6cc', I = '#3d3542', S = '#5a5062', h = up;
      b.ell(40, 22 - h * 0.5, 20, 15 + h * 0.5, F).ell(44, 27, 16, 10, D).ell(38, 18 - h, 15, 9, F);
      b.ell(56, 33, 6, 5, I).ell(55, 32, 3.4, 2.6, S).ell(30, 33, 8, 5.4, I).ell(29, 32, 5, 3, S).ell(27, 21 - h * 0.5, 6, 11, I);
      b.ell(6, 11, 4, 4, I).ell(25, 10, 4, 4, I).ell(5.6, 10.4, 2, 2, S).ell(24.6, 9.4, 2, 2, S);
      b.ell(15, 21, 13.4, 11.6, F).ell(17, 27, 10, 5, D).ell(15, 23, 11, 8, F);
      b.ell(9, 20, 3.6, 4, I).ell(21, 20, 3.6, 4, I).r(7, 21, 4, 1, D).r(20, 21, 4, 1, D).ell(15, 24.4, 2, 1.4, I).r(14, 27, 3, 1, S).ell(6, 25, 2, 1.4, '#f4b8b0').ell(24, 25, 2, 1.4, '#f4b8b0');
      b.ell(12, 34, 7, 4, I).ell(11, 33, 4, 2, S);
    })), L.tone);
    g.fillStyle = 'rgba(30,18,44,.24)'; g.fillRect(Math.round(x - 60), Math.round(y - 2), 122, 4);
    set(g, c, x, y);
    for (let i = 0; i < 3; i++) { const k = wrap(t * 0.28 + i / 3, 1), zx = Math.round(x - 26 + k * 16 + Math.sin(t + i) * 2), zy = Math.round(y - 66 - k * 26), s = 1 + Math.round(k * 1.4); g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = L.night ? '#ffffff' : '#4a6a5a'; g.fillRect(zx, zy, 4 * s, s); g.fillRect(zx, zy + 4 * s, 4 * s, s); for (let q = 0; q < 3; q++) g.fillRect(zx + (3 - q) * s, zy + (q + 1) * s, s, s); } g.globalAlpha = 1;
  }
  /** 城楼：两层金瓦，红柱子，匾。 */
  function tower(b, cx, y, L) {
    const w = Math.min(86, L.W * 0.62), snow = L.wet === 'snow';
    const storey = (base, half, h, rh) => { b.r(cx - half, base - h, half * 2, h, '#a8342e').r(cx - half, base - h, half * 2, 3, '#3f7a7a').r(cx - half, base - h + 3, half * 2, 1, GOLD); for (let x = cx - half; x <= cx + half; x += 13) b.r(x - 1, base - h, 3, h, '#d8504a').r(x - 1, base - h, 1, h, '#f07a64'); for (let x = cx - half + 4; x < cx + half - 6; x += 13) b.r(x, base - h + 6, 6, h - 8, '#ffd88a').r(x + 3, base - h + 6, 1, h - 8, '#8f2630'); for (let r = 0; r < rh; r++) { const q = Math.round(half + 11 - (rh - r) * 0.9 + (r > rh - 3 ? 3 : 0)), Y = base - h - rh + r; b.r(cx - q, Y, q * 2, 1, r % 3 === 2 ? '#c8862a' : r % 3 ? '#e8ac38' : '#ffd668'); if (snow && r < 3) b.r(cx - q, Y, q * 2, 1, '#ffffff'); } b.r(cx - half - 11, base - h, half * 2 + 22, 1, '#8a561f'); for (const s of [-1, 1]) b.r(cx + s * (half + 12) - 2, base - h - 4, 4, 2, '#ffd668').r(cx + s * (half + 14) - 1, base - h - 6, 2, 2, '#ffd668'); };
    storey(y, w, 13, 9); storey(y - 22, w - 14, 9, 11);
    b.r(cx - 14, y - 22, 28, 9, '#2f3f52').r(cx - 14, y - 22, 28, 1, GOLD).r(cx - 14, y - 14, 28, 1, GOLD); for (let i = 0; i < 3; i++) b.r(cx - 10 + i * 8, y - 19, 5, 1, GOLD).r(cx - 8 + i * 8, y - 20, 1, 5, GOLD).r(cx - 10 + i * 8, y - 17, 5, 1, GOLD);
  }
  /** 门洞那头的街。 */
  function street(b, cx, base, r) {
    b.g.drawImage(Px.bands(r * 2, 50, ['#a8d8f0', '#d0ecf4', '#fff0d0'], 0.3), cx - r, base - 70);
    for (const s of [-1, 1]) each([[11, 14, 13], [19, 22, 17], [30, 34, 24]], (d, h, w, i) => { const l = Math.round(cx + s * d - (s < 0 ? w : 0)), y = base - 10 + i * 3; b.r(l, y - h, w, h, ['#e8c8a0', '#d8a880', '#e0b890'][i]).r(l - 1, y - h - 5, w + 2, 5, ['#8a6a5a', '#6a7088', '#a05a48'][i]).r(l - 1, y - h - 5, w + 2, 1, '#c8a890').r(l + 3, y - h + 5, 4, 5, '#ffe39a').r(l + w - 7, y - h + 5, 4, 5, '#ffe39a'); b.r(s < 0 ? l + w - 2 : l - 1, y - h + 3, 3, 9, [RED, '#4f8a9a', GOLD][i]); });
    for (let y = base - 14; y < base; y++) { const k = (y - base + 14) / 14, w = 8 + k * r; b.r(cx - w, y, w * 2, 1, y % 3 ? '#d8ccc0' : '#c4b8b0'); }
  }
  /** 一棵银杏，满树金黄，地上也落了一层。 */
  function ginkgo(b, x, y, s) { for (let k = 0; k < 62; k++) { const w = 5 - (k > 40 ? 2 : k > 18 ? 1 : 0); b.r(Math.round(x + Math.sin(k * 0.06) * 2), y - k, w, 1, '#7a5a44').p(Math.round(x + Math.sin(k * 0.06) * 2), y - k, '#a8846a'); } b.ell(x + 2, y, 24, 3.4, '#e0a22c').ell(x, y - 1, 18, 2, '#f8cc48'); each([[-15, 44, 12], [15, 46, 12], [0, 38, 11], [-9, 60, 13], [12, 62, 12], [2, 74, 11], [-20, 56, 8], [22, 58, 8]], (dx, up, r, i) => clump(b, x + 2 + dx * s, y - up, r, K.LEAF.ginkgo, up + dx)); }
  /** 城墙顶上：垛口、方砖地。 */
  function wallwalk(b, L) {
    const { W, H, gy } = L, y = gy - 24;
    b.r(0, y, W, 22, '#a8a4b2'); for (let r = 0; r < 4; r++) { b.r(0, y + r * 6, W, 1, '#8b8798'); for (let x = (r % 2) * 9 - 5; x < W; x += 18) b.r(x, y + r * 6, 1, 6, '#8b8798').r(x + 1, y + r * 6 + 1, 16, 1, '#bcb8c4'); }
    for (let x = Math.round(L.cx % 34) - 42; x < W; x += 34) b.r(x, y - 15, 21, 16, '#a8a4b2').r(x, y - 15, 21, 2, '#d0ccd6').r(x, y - 9, 21, 1, '#8b8798').r(x + 10, y - 13, 1, 4, '#8b8798').r(x + 20, y - 14, 1, 15, '#7c788a').r(x + 8, y - 7, 5, 6, '#5a5668');
    b.r(0, y, W, 2, '#d0ccd6'); slabs(b, gy - 4, ['#cac4c4', '#a8a2a6', '#7f7a84']);
    for (const p of [-1, 1]) for (const d of [58, 100]) { const x = Math.round(L.cx + p * Math.min(d, W * 0.4 + (d > 60 ? 40 : 0)) + p * 9); b.r(x - 1, gy - 66, 4, 64, LINE).r(x, gy - 66, 2, 64, WOOD).r(x + (p > 0 ? -12 : 0), gy - 67, 14, 3, WOODD); }
  }
  /** 远处一座塔，层层亮着。 */
  function pagoda(b, x, y) { for (let i = 0; i < 5; i++) { const w = 13 - i * 2, Y = y - i * 11; b.r(x - w, Y - 7, w * 2, 8, '#c89a7a').r(x - w + 2, Y - 5, 3, 4, '#ffe39a').r(x + w - 5, Y - 5, 3, 4, '#ffe39a').r(x - 1, Y - 5, 3, 4, '#ffe39a'); for (let r = 0; r < 4; r++) b.r(x - w - 3 + r, Y - 8 - r, w * 2 + 6 - r * 2, 1, r % 2 ? '#8f5a48' : '#b0705a'); } b.r(x - 1, y - 62, 2, 9, GOLD); }
  /** 一盏飘上天的灯。 */
  function skylamp(g, x, y, big, t) { const a = 0.85 + 0.15 * Math.sin(t * 5); g.globalAlpha = a; if (big) { g.fillStyle = '#ff9a4a'; g.fillRect(x - 3, y - 4, 7, 8); g.fillStyle = '#ffcf7a'; g.fillRect(x - 2, y - 3, 5, 6); g.fillStyle = '#fff2c0'; g.fillRect(x - 1, y + 1, 3, 3); g.fillStyle = '#c86a3a'; g.fillRect(x - 2, y + 4, 5, 1); } else { g.fillStyle = '#ffb45a'; g.fillRect(x - 1, y - 2, 3, 4); g.fillStyle = '#fff2c0'; g.fillRect(x, y, 1, 2); } g.globalAlpha = 1; }
})(globalThis.G = globalThis.G || {});
