// 竹溪会动的那一层：溪水往下走，茶山腰上那条雾，飘下来的竹叶，蜂一串一串地飞，夜里的萤火虫和月亮；还有路上、驿站的小画、自己画的几张明信片、这一处自己的声音。
// 地貌在 art/groveland.js，镇子在 art/grove.js，熊猫在 art/grovepanda.js；蜂往哪边飞、惊着没有，听 places/grovework.js 的。
(function (G) {
  'use strict';

  const ID = 'grove', Px = G.Px, C = G.Color, R = G.Render, A = G.TownArt, L = G.GroveArt, TILE = G.TILE;
  const memo = Px.memo(), { hash2, clamp, wrap } = G, { q4, cane, clump, course, POOL, sway, each } = L;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dot = (g, cam, x, y, w, h) => g.fillRect(Math.round(x) - cam.x, Math.round(y) - cam.y, w, h);
  const calm = () => { const q = A.sky(ID); return q !== '小雨' && q !== '飘雪'; };

  // ---------- 水往下走 ----------
  /** 村里那截溪，第 y 行当中在哪儿。 */
  const brook = () => memo('brook', () => G.TOWNS[ID].map.rows.slice(4, 20).map((r) => { const a = r.indexOf('w', 17), z = r.lastIndexOf('w', 23); return a < 0 ? null : { m: (a + z + 1) * 8, half: (z - a + 1) * 8 }; }));
  function stream(wg, cam, time) {
    const { pts } = course(), H = cam.y + wg.canvas.height;
    wg.fillStyle = 'rgba(240,255,252,.62)';
    if (H > 350) for (let i = 0; i < 170; i++) {
      const s = wrap(time * (30 + (i % 5) * 8) + i * 61.7, pts.length * 8 - 24), p = pts[Math.floor(s / 8)], u = (hash2(i, 201) - 0.5) * 2 * (p.half - 8), x = p.x + p.tx * (s % 8) + p.nx * u, y = p.y + p.ty * (s % 8) + p.ny * u;
      if (!R.onScreen(x - 6, y - 6, 12, 12)) continue;
      const n = 2 + (i % 4), k = Math.sin(time * 1.3 + i);
      if (k > -0.4) for (let j = 0; j < n; j++) dot(wg, cam, x + p.tx * j, y + p.ty * j, 1, 1);
    }
    if (cam.y < 330 && cam.x < 400) for (let i = 0; i < 34; i++) {
      const y = 66 + wrap(time * (20 + (i % 4) * 6) + i * 29, 250), q = brook()[Math.floor(y / 16) - 4];
      if (!q || (y > 138 && y < 180)) continue;
      dot(wg, cam, q.m + (hash2(i, 203) - 0.5) * 1.7 * q.half + 2 * Math.sin(y / 14 + i), y, 1, 2 + (i % 3));
    }
  }
  /** 竹筏后头一道人字水痕，越远越开，当中翻着一点白。 */
  function wake(wg, cam) {
    const r = G.Outing.run;
    if (!r || r.z) return;
    for (let k = 1; k < 36; k++) {
      const s = r.s - 2 - k * 2, q = s > 0 && r.L.at(s), a = (1 - k / 36) * Math.min(1, r.v / 90);
      if (!q) break;
      for (const d of [-1, 1]) {
        const w = r.u + d * (5 + k * 0.62 + Math.sin(k * 0.9 + r.t * 9) * 0.6);
        if (Math.abs(w) > 31) continue;
        wg.fillStyle = `rgba(248,255,254,${(0.95 * a).toFixed(2)})`; dot(wg, cam, q.x + q.nx * w, q.y + q.ny * w, k < 14 ? 3 : 2, k < 20 ? 2 : 1);
      }
      if (k < 16 && (k + Math.floor(r.t * 14)) % 3) { wg.fillStyle = `rgba(214,246,246,${(0.7 * a).toFixed(2)})`; const w = r.u + 5 * Math.sin(k * 2.3 + r.t * 6); dot(wg, cam, q.x + q.nx * w, q.y + q.ny * w, 3, 1); }
    }
  }

  // ---------- 雾 ----------
  /** 一团雾：边上一粒一粒化开。 */
  const puff = (v) => memo('puff:' + v, () => {
    const w = 190, h = [40, 30][v % 2];
    return Px.gen(w, h, (x, y) => {
      const u = (x - w / 2) / (w / 2), top = 0.42 + 0.34 * sway(x, 24, v + 5) + 0.16 * sway(x, 9, v + 9), k = (y / h - (1 - top)) / 0.2, d = Math.min(k, (1 - Math.abs(u)) * 3.4 - 0.4, (h - y) / 5 - 0.4) + BAYER[(y & 3) * 4 + (x & 3)] / 15 - 0.5;
      return d < 0.12 ? null : [250, 253, 250, d < 0.55 ? 90 : d < 1 ? 150 : 214];
    });
  });
  /** 雾有多浓：早上浓，下雨天一整天都浓。 */
  const thick = (s) => (A.sky(ID, s) ? 0.9 : s.clock < 9.5 ? 1 : clamp(1 - (s.clock - 9.5) / 1.6, 0.42, 1));
  const BANDS = [{ y: 158, v: 5, n: 5, a: 1 }, { y: 82, v: -3, n: 4, a: 0.7 }, { y: 262, v: 3.4, n: 4, a: 0.55 }];
  function mist(wg, cam, time) {
    if (cam.x + wg.canvas.width < 512 || cam.y > 300) return;
    const k = thick(G.state);
    BANDS.forEach(({ y, v, n, a }, j) => {
      for (let i = 0; i < n; i++) {
        const span = 560, x = 480 + wrap(time * v + i * span / n + j * 71, span), c = puff(i + j), t = Math.min(1, (x - 470) / 60, (1050 - x) / 60);
        wg.globalAlpha = clamp(k * a * t, 0, 1);
        if (R.onScreen(x - 95, y, c.width, c.height)) wg.drawImage(c, Math.round(x) - 95 - cam.x, Math.round(y + 5 * Math.sin(i * 2 + j + time * 0.12)) - cam.y);
      }
    });
    wg.globalAlpha = 1;
  }

  // ---------- 竹林里：光一道一道斜下来，叶子一片一片往下飘 ----------
  const beam = () => memo('beam', () => Px.gen(96, 150, (x, y) => { const u = x - (150 - y) * 0.42, w = 12 + y * 0.1; return u < 0 || u > w ? null : [255, 252, 196, Math.round(64 * (1 - y / 150) * Math.min(1, u / 3, (w - u) / 3))]; }));
  const BEAMS = [[36, 372], [118, 430], [196, 398], [62, 540], [168, 566]];
  function wood(wg, cam, time) {
    const s = G.state, w = wg.canvas.width, h = wg.canvas.height;
    if (cam.x < 300 && calm() && s.clock > 7 && s.clock < 17) BEAMS.forEach(([x, y], i) => { if (R.onScreen(x, y, 96, 150)) { wg.globalAlpha = 0.6 + 0.4 * Math.sin(time * 0.5 + i * 1.7); wg.drawImage(beam(), x - cam.x, y - cam.y); } });
    wg.globalAlpha = 1;
    if (A.look(ID) === 'snow') return;
    const { leaf } = q4(A.look(ID));
    for (let i = 0; i < 18; i++) {
      const t = time * (0.8 + (i % 3) * 0.2) + i, x = Math.floor(wrap(i * 97.3 + time * 7 + Math.sin(t) * 13 - cam.x, w)), y = Math.floor(wrap(i * 61.9 + time * (13 + (i % 4) * 3) - cam.y, h)), wy = y + cam.y, wx = x + cam.x, turn = Math.floor(t * 2.4) % 4;
      if (wy < 330 || (wx > 300 && wy > 608 && wx > 560)) continue;
      wg.fillStyle = leaf[2 + (i % 3)];
      if (turn === 0) wg.fillRect(x, y, 4, 1); else if (turn === 2) wg.fillRect(x + 1, y, 1, 3); else { const d = turn === 1 ? 1 : -1; wg.fillRect(x, y, 2, 1); wg.fillRect(x + 2, y + d, 2, 1); }
    }
  }

  // ---------- 竹子一弹，压着的雪一块一块砸下来 ----------
  let slid = [];
  G.Town.hear('grove:shrug', (e) => slid.push({ x: e.x, y: e.y }));
  function slide(wg, cam, time) {
    slid = slid.filter((q) => time - (q.t = q.t || time) < 1.4);
    for (const q of slid) for (let i = 0; i < 18; i++) {
      const t = Math.max(0, time - q.t - i * 0.035), up = 34 + hash2(i, 215) * 36 - 190 * t * t, x = q.x + (hash2(i, 217) - 0.5) * 46, y = q.y - 5 + hash2(i, 219) * 9 - Math.max(0, up), w = 3 + i % 4;
      if (up < -14) continue;                                    // 落了地，摊开，就跟地上的雪分不清了
      wg.fillStyle = '#8fb0d2'; dot(wg, cam, x, y, up > 0 ? w : w + 2, up > 0 ? 3 : 1);
      if (up > 0) { wg.fillStyle = '#ffffff'; dot(wg, cam, x, y - 1, w, 3); dot(wg, cam, x + 1, y - 2, w - 2, 1); }
    }
  }

  // ---------- 蜂和蝴蝶 ----------
  /** 一只蜂：黄的一点，翅膀一闪一闪；底下一点影子，看得出飞多高。 */
  function bee(wg, cam, x, y, up, f) {
    wg.fillStyle = 'rgba(50,60,30,.28)'; dot(wg, cam, x, y, 2, 1);
    wg.fillStyle = f % 2 ? '#ffffff' : 'rgba(255,255,255,.5)'; dot(wg, cam, x, y - up - 1, 2, 1);
    wg.fillStyle = '#ffc62e'; dot(wg, cam, x, y - up, 2, 1); wg.fillStyle = '#4a3020'; dot(wg, cam, x + (f & 2 ? 2 : -1), y - up, 1, 1);
  }
  const FLY = { spring: ['#ffffff', '#ffe27a', '#ffb0cc'], summer: ['#ffffff', '#8ad0f0', '#ffd65a'], autumn: ['#ffd65a', '#ffffff', '#f0a05a'] };
  function field(wg, cam, time) {
    const s = G.state, B = G.Bees, p = G.player;
    if (cam.y + wg.canvas.height < 560 || !s.towns[ID].open.bees) return;
    const cols = calm() && s.clock > 7 && s.clock < 18 && FLY[A.look(ID)];
    if (cols) for (let i = 0; i < 7; i++) {
      const x = 590 + hash2(i, 211) * 370 + 30 * Math.sin(time * 0.45 + i * 3), y = 640 + hash2(i, 213) * 62 + 12 * Math.sin(time * 0.8 + i * 2), open = Math.floor(time * 7 + i) % 2;
      wg.fillStyle = 'rgba(50,60,30,.22)'; dot(wg, cam, x, y + 9, 3, 1);
      wg.fillStyle = cols[i % 3]; if (open) { dot(wg, cam, x - 2, y - 1, 2, 3); dot(wg, cam, x + 1, y - 1, 2, 3); } else { dot(wg, cam, x - 1, y - 2, 1, 3); dot(wg, cam, x + 1, y - 2, 1, 3); }
      wg.fillStyle = '#4a3a40'; dot(wg, cam, x, y - 1, 1, 3);
    }
    if (!B.out(s)) return;
    const wet = B.rain(s), to = B.toward(), [hx, hy] = [(B.AT[0] + 1) * TILE, B.AT[1] * TILE + 12];
    for (let i = 0; i < 15; i++) { const x = hx + ((i % 3) - 1) * 80 + Math.cos(time * (1.6 + (i % 4) * 0.3) + i) * 15, y = hy + 2 + Math.sin(time * 1.9 + i * 2) * 5; bee(wg, cam, x, y, wet ? 4 : 13 + 5 * Math.sin(time * 1.3 + i), Math.floor(time * 16 + i)); }
    if (to) for (let i = 0; i < 16; i++) {                              // 一串去，一串回：明天有雨就贴着草尖飞
      const k = wrap(time * 0.05 + i / 16, 1), d = Math.min(1, (k < 0.5 ? k : 1 - k) * 2) * 190 / Math.max(190, G.dist(hx, hy, to.x, to.y)), x = hx + (to.x - hx) * d + 5 * Math.sin(time * 2 + i * 1.7), y = hy + (to.y - hy) * d + 3 * Math.cos(time * 2.3 + i);
      bee(wg, cam, x, y, wet ? 3 : 20 + 5 * Math.sin(time + i), Math.floor(time * 16 + i));
    }
    for (let i = 0; i < Math.round(B.stir * 18); i++) bee(wg, cam, p.x + Math.cos(time * (3.4 + (i % 3)) + i * 1.3) * (9 + (i % 5) * 3), p.y + Math.sin(time * 4 + i * 2) * 5, 14 + 9 * Math.sin(time * 3 + i), Math.floor(time * 16 + i));
  }

  // ---------- 夜里 ----------
  const moon = () => memo('moon', () => { const b = Px.brush(56, 56); for (const [r, a] of [[27, 0.07], [21, 0.1], [15, 0.16]]) b.ell(28, 28, r, r, `rgba(255,244,196,${a})`); return b.ell(28, 28, 9, 9, '#fff2c0').ell(27, 27, 8, 8, '#fffbe2').ell(31, 26, 2, 1.6, '#f2e2a8').ell(26, 31, 2.6, 1.8, '#f2e2a8').c; });
  /** 一只萤火虫，k 是这会儿多亮。 */
  function spark(wg, x, y, k) {
    if (k <= 0.03) return;
    wg.fillStyle = `rgba(200,255,120,${(0.2 * k).toFixed(3)})`; wg.fillRect(x - 2, y - 2, 5, 5); wg.fillStyle = `rgba(214,255,130,${(0.42 * k).toFixed(3)})`; wg.fillRect(x - 1, y - 1, 3, 3);
    wg.fillStyle = `rgba(250,255,196,${k.toFixed(3)})`; wg.fillRect(x, y, 1, 1);
  }
  const NEST = [[300, 600, 260, 100], [24, 384, 250, 320], [290, 190, 110, 130], [300, 380, 620, 200]];
  function night(wg, cam, time, k) {
    if (!calm()) return;
    if (cam.y < 50) wg.globalAlpha = k, wg.drawImage(moon(), 306 - cam.x, -10 - cam.y), wg.globalAlpha = 1;
    if (R.onScreen(POOL.x - 14, POOL.y - 10, 28, 24)) for (let y = -8; y <= 8; y++) {               // 潭里也有一个，水一动就晃
      const w = Math.sqrt(72 - y * y) * (1 - 0.1 * Math.sin(time * 1.4 + y)), x = 1.8 * Math.sin(time * 1.8 + y * 0.9);
      wg.fillStyle = `rgba(255,248,206,${((y & 1 ? 0.62 : 0.86) * k).toFixed(3)})`; dot(wg, cam, POOL.x + x - w, POOL.y + y, Math.round(w * 2), 1);
    }
    if (A.look(ID) !== 'summer') return;
    for (let i = 0; i < 96; i++) {
      const [x0, y0, w, h] = NEST[i % 4], x = x0 + hash2(i, 221) * w + 11 * Math.sin(time * 0.5 + i), y = y0 + hash2(i, 223) * h + 7 * Math.sin(time * 0.7 + i * 2);
      if (R.onScreen(x - 3, y - 3, 6, 6)) spark(wg, Math.round(x) - cam.x, Math.round(y) - cam.y, k * Math.max(0, Math.sin(time * 1.5 + i * 1.7)));
    }
  }

  // ---------- 路上 ----------
  /** 路边一丛高得看不见梢的竹子。 */
  const tall = (look, h, v, tone) => memo(`tall:${look}:${h}:${v}:${tone}`, () => { const b = Px.brush(58, h), q = q4(look); each([[20, 1, -7], [29, 1.12, 5], [38, 0.94, 10]], (x, k, lean, i) => cane(b, x, h - 1, h * k * 1.06, lean, { thick: 3, from: 0.5, n: 15, wide: 10, tone }, q, v * 17 + x)); return b.c; });
  const ride = {
    dust: '226,214,170',
    sky: (b, hz, look) => A.kit.sky(b, b.w, hz + 2, q4(look).sky),
    far: (b, hz, look) => {
      const { hills } = G.RideArt.kit, { hill, haze } = q4(look);
      hills(b, hz + 2, 30, hill[1], 1, hz + 12); hills(b, hz + 8, 20, hill[2], 3.4, hz + 14);
      for (let i = 0; i < 9; i++) { const x = i * 27; b.ell(x, hz + 9, 22, 4, haze); }
    },
    near: (b, hz, gy, look) => {
      const { road, plant } = G.RideArt.kit, q = q4(look), g = A.ground(ID, look), h = gy + 6;
      for (let x = 0; x < b.w; x++) b.r(x, hz + 6 - Math.round(5 * Math.sin(x * Math.PI / 60)), 1, b.h, C.mix(q.leaf[0], q.hill[3], 0.4));
      for (let i = 0; i < 15; i++) plant(b, clump(look, 42, i % 4, -1), i * 16 + 5, gy - 14 - (i % 3) * 3);
      b.r(0, gy - 15, b.w, b.h, g.grass[2]).r(0, gy - 5, b.w, b.h, g.grass[1]);
      for (const [x, v] of [[14, 0], [66, 1], [104, 2], [150, 3], [206, 1]]) plant(b, tall(look, h, v, 0), x, gy - 5 - (v % 3));
      for (let i = 0; i < 120; i++) b.p(Math.floor(hash2(i, 231) * b.w), gy - 13 + Math.floor(hash2(i, 233) * 13), i % 3 ? g.tuft : g.grass[0]);
      road(b, gy + 1, g.dirt[1], g.dirt[0], g.dirt[2]);
      b.r(0, gy + 16, b.w, b.h, g.grass[1]); for (let i = 0; i < 150; i++) b.p(Math.floor(hash2(i, 235) * b.w), gy + 17 + Math.floor(hash2(i, 237) * (b.h - gy - 17)), i % 3 ? g.tuft : g.grass[0]);
    },
    /** 眼前也有竹子：比路跑得快，一根一根晃过去；叶子一路往后飘。 */
    weather: (g, W, H, t, k) => {
      const look = A.look(ID), q = q4(look), span = W + 190;
      g.globalAlpha = k;
      for (let i = 0; i < 3; i++) { const x = Math.round(W + 40 - wrap(t * 150 + i * span / 3, span)), c = tall(look, H + 8, i + 1, -1); g.drawImage(c, x, 0); }
      for (let i = 0; i < 16; i++) { const x = Math.round(wrap(hash2(i, 241) * W - t * (60 + 40 * hash2(i, 243)), W)), y = Math.round(wrap(hash2(i, 245) * H + t * (12 + i % 5 * 4), H)); g.fillStyle = q.cap ? '#ffffff' : q.leaf[2 + i % 3]; if (Math.floor(t * 5 + i) % 2) g.fillRect(x, y, 3, 1); else { g.fillRect(x, y, 2, 1); g.fillRect(x + 1, y + 1, 2, 1); } }
      g.globalAlpha = 1;
    },
  };

  // ---------- 自己画的明信片 ----------
  const her = (s, way) => G.Sprites.char(G.Sprites.her(s))[way][0], W = 116, H = 76;
  const cards = {
    /** 雾走到山腰，坐下歇了歇。 */
    mist: (b, s) => {
      const look = A.look(ID, s), g = A.ground(ID, look).parts[1].grass, w = Px.window(556, 34, W, H);
      b.r(0, 0, W, H, g[1]); A.of(ID).horizon(w, 1024, look); A.of(ID).land(w, 1024, 768, null, look);
      b.put(w.c, 0, 0); b.g.globalAlpha = 0.96; b.put(puff(0), -92, 18).put(puff(2), -2, 26); b.g.globalAlpha = 0.5; b.put(puff(1), -46, 4); b.g.globalAlpha = 1;
      for (let x = 0; x < W; x++) { const y = 66 + Math.round(2 * Math.sin(x / 15)); b.r(x, y, 1, 10, g[1]).p(x, y, g[0]); }
      return b.put(her(s, 'up'), 22, 47).c;
    },
    /** 睡着的时候，最像石头。 */
    nap: (b, s) => {
      const look = A.look(ID, s), q = q4(look), g = A.ground(ID, look).parts[0].grass, dry = q.cap ? '#dfe8d0' : '#e2d48a';
      b.r(0, 0, W, H, g[1]); for (let i = 0; i < 70; i++) b.r(hash2(i, 251) * W, 26 + hash2(i, 253) * 50, 2 + i % 3, 1, i % 3 ? dry : g[2]);
      for (let i = 0; i < 9; i++) b.put(clump(look, 42, i % 4, -(i % 2)), i * 14 - 16, -20 + (i % 3) * 3); each([[4, 1], [84, 2]], (x, v) => b.put(tall(look, 66, v, 0), x - 18, -8));
      b.ell(48, 66, 9, 3.4, '#7f8c80').ell(47, 64.6, 7, 2.2, '#a8b8a0').ell(64, 64, 20, 3, 'rgba(60,60,30,.25)').put(L.panda('sleep', 0, 1), 46, 30);
      return b.put(her(s, 'right'), 22, 42).c;
    },
    /** 夜里的潭边：夏天是萤火虫，别的季节一个月亮挂在竹梢上。 */
    glow: (b, s) => {
      const look = A.look(ID, s), q = q4(look), deep = { ...q, cap: null, leaf: q.leaf.map((c) => C.mix(c, '#0e2038', 0.62)), culm: q.culm.map((c) => C.mix(c, '#0e2038', 0.5)) }, up = look !== 'summer';
      b.put(Px.bands(W, 58, ['#0d1838', '#16305a', '#24507a', '#3a7484'], 0.25), 0, 0); for (let i = 0; i < 40; i++) b.p(hash2(i, 261) * W, Math.pow(hash2(i, 263), 1.4) * 40, i % 5 ? 'rgba(255,252,232,.7)' : '#ffffff');
      if (up) b.put(moon(), 48, 0);
      for (let i = 0; i < 13; i++) cane(b, i * 10 - 2, 58, 22 + hash2(i, 5) * 14, (hash2(i, 6) - 0.5) * 16, { thick: 1, from: 0.1, n: 8, wide: 6, tone: -1 }, deep, i);
      cane(b, 103, 60, 66, -30, { thick: 2, from: 0.2, n: 26, wide: 7 }, deep, 3); cane(b, 110, 60, 52, 6, { thick: 2, from: 0.2, n: 18, wide: 6 }, deep, 5); cane(b, 6, 60, 54, 10, { thick: 2, from: 0.2, n: 18, wide: 6 }, deep, 8);
      b.r(0, 55, W, 21, '#173c58'); for (let i = 0; i < 34; i++) b.r(hash2(i, 265) * W, 57 + hash2(i, 267) * 18, 3 + i % 6, 1, i % 3 ? '#24587a' : '#3f8aa0');
      if (up) for (let y = 0; y < 13; y++) b.r(76 - 6 + Math.round(2 * Math.sin(y * 1.3)) + (y >> 1), 58 + y, 13 - y, 1, y & 1 ? '#d8d0a0' : '#fff6cc');
      b.ell(34, 76, 32, 8, '#1f3a34').ell(32, 75, 28, 6, '#2c5040').put(her(s, up ? 'up' : 'right'), 26, 50).r(26, 50, 16, 22, 'rgba(10,20,50,.24)');
      if (!up) for (let i = 0; i < 26; i++) { const x = Math.round(6 + hash2(i, 271) * 104), y = Math.round(18 + hash2(i, 273) * 52); spark(b.g, x, y, 0.5 + 0.5 * hash2(i, 275)); }
      return b.c;
    },
  };
  /** 驿站里那张：小瀑布底下，茶寮挨着竹子，它坐在路边。 */
  const card = (look) => ({
    from: 262, sky: q4(look).sky[0], under: q4(look).hill[3], ground: A.ground(ID, look).grass[1],
    put(at) { const g = Object.fromEntries(A.of(ID).gallery().map(([n, c]) => [n, c])); at(clump(look, 50, 1, 0), 118, 84); at(clump(look, 42, 2, 0), 146, 84); at(g['茶寮'], 44, 86); at(clump(look, 50, 3, 0), 166, 87); at(L.panda('eat', 0, -1), 122, 88); },
  });

  // ---------- 声音 ----------
  const sounds = {
    bamboo: (_, { tone, noise }) => { for (let i = 0; i < 4; i++) noise(0.5, 0.05, 2600 + i * 500, 0.6, i * 0.26); [[0, 0], [3, 0.34], [5, 0.68], [10, 1.02], [7, 1.5]].forEach(([n, d]) => { const f = 523 * Math.pow(2, n / 12); tone('sine', f * 0.985, f, n === 7 ? 1.4 : 0.5, 0.1, d); tone('triangle', f, f, 0.3, 0.03, d); }); },
    knock: (_, { tone, noise }) => { tone('sine', 210, 96, 0.2, 0.26); tone('triangle', 430, 300, 0.07, 0.1); noise(0.22, 0.2, 700, 0.6, 0.03); },      // 咚：竹筏撞上了石头
    leaves: (_, { noise }) => { noise(0.2, 0.12, 3400, 0.7); noise(0.24, 0.09, 2500, 0.7, 0.13); },
    flump: (_, { noise, tone }) => { tone('triangle', 260, 520, 0.09, 0.07); noise(0.3, 0.26, 620, 0.6, 0.05); noise(0.5, 0.08, 2600, 0.8, 0.12); },
    buzz: (_, { tone }) => { for (const [f, d] of [[208, 0], [221, 0.05], [196, 0.3]]) tone('sawtooth', f, f * 1.07, 0.55, 0.026, d); },
    munch: (_, { noise }) => { for (let i = 0; i < 4; i++) { noise(0.05, 0.2, 1900 + i * 140, 1.6, i * 0.2); noise(0.04, 0.12, 900, 1.2, i * 0.2 + 0.06); } },
    huff: (_, { tone, noise }) => { tone('triangle', 176, 128, 0.2, 0.14); noise(0.18, 0.08, 620, 0.8, 0.04); },
    tugged: (k, { tone, noise }) => { tone('triangle', 220 + 200 * (k || 0), 300 + 260 * (k || 0), 0.1, 0.12); noise(0.07, 0.16, 1300, 1); },
    sizzle: (_, { noise }) => { noise(0.2, 0.05, 5200, 0.7); noise(0.09, 0.05, 3100, 1.2, 0.05); },
  };

  A.add(ID, {
    ride, card, cards, sounds, song: 'bamboo', smoke: [[151, 84, 24], [66, 238, 26], [386, 84, 22]],
    under(wg, cam, time) { stream(wg, cam, time); wake(wg, cam); },
    over(wg, cam, time) { slide(wg, cam, time); wood(wg, cam, time); mist(wg, cam, time); field(wg, cam, time); },
    night,
    gallery: () => [['一团雾', puff(0)], ['路边的竹子', tall('summer', 116, 0, 0)], ['月亮', moon()]],
  });
})(globalThis.G = globalThis.G || {});
