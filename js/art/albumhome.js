// 相册里「家里」那十格的布景：小馆门口、老树底下、栈桥、菜地、窗前、汤泉、船头、学堂、大红的一张、回来那晚。写法见 art/album.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, X = G.Extras, A = G.AlbumArt, K = A.kit, { hash2, clamp, wrap } = G;
  const { x2, part, each, prop, set, icon, turf, road, slabs, boards, water, SEA, tree, clump, bough, canopy, lantern, table, bowl, steam, eave, lattice, hall, hole, roundWindow, orb, track, reeds, deck, post, lamppost, scroll, glyph, jar, pot, stars, moon, ridge, glints, shine, mist, birds, fireflies, WOOD, WOODD, WOODL, LINE } = K;
  const shop = () => G.Scenery.kit.shop(Math.max(1, G.state.buildings.restaurant));
  const catHome = () => G.state.cat.home;
  /** 一只猫蹲在那儿（抱在她怀里的时候就不在这儿了）。 */
  const sitter = (g, L, x, y, t, pose) => { if (catHome() && L.pose !== 'cat') set(g, G.CatArt(pose || (Math.sin(t * 0.9) > 0.5 ? 'happy' : 'front'), 0, false, 'orange'), x, y); };

  A.add({
    // ---------- 小馆门口：盖到几级就是几级的样子 ----------
    door: {
      far: 34,
      sky(b, L) { ridge(b, L.hz + 2, 30, C.mix(L.cols[3], '#5f8a78', 0.42), 2.1, L.H); ridge(b, L.hz + 6, 16, C.mix(L.cols[3], '#4f7a68', 0.62), 5.3, L.H); },
      at: (L) => { const c = shop(), x = L.cx - c.width, y = L.gy - 9 - c.height * 2; return { c, x, y }; },
      back(b, L) {
        const { c, x, y } = this.at(L), { gy, cx, W, H } = L;
        turf(b, L, gy - 20);
        each([[-1, 0, 2], [1, 1, 0], [-1, 2, 1], [1, 2, 2]], (s, v, k) => set(b, tree(v, L.look), cx + s * (c.width + 16 + k * 20), gy - 6 - k * 4));
        road(b, cx, gy - 12, H + 2, 46, 128, ['#e6ded2', '#cfc4b8', '#a89c96']);
        for (let i = 0, yy = gy - 8; yy < H; i++, yy += 5 + i) b.r(cx - 22 - i * 5, yy, 44 + i * 10, 1, '#b4a8a0');
        const front = x2(c);
        b.put(L.look === 'snow' || L.wet === 'snow' ? part('snowshop:' + c.width, () => G.Objects.kit.snowed(front, 4)) : front, x, y);
        set(b, jar(), cx - 68, gy + 1); set(b, jar(), cx - 54, gy - 5); set(b, pot(L.look), cx + 58, gy - 3); set(b, pot(L.look), cx + 74, gy + 2);
      },
      live(g, L, t) { const { x, y, c } = this.at(L); if (c.width > 63) steam(g, x + c.width * 1.55, y + (c.height > 60 ? 6 : 8), t, 1, '#f4f0ea'); sitter(g, L, L.cx + 45, L.gy + 1, t); },
      front(b, L) { const { W, H } = L, look = L.look === 'snow' ? 'plum' : L.look; if (H < 90) return; bough(b, -4, 4, 1, Math.min(64, W * 0.3), 16, look, 9, 3); bough(b, W + 3, 10, -1, Math.min(52, W * 0.25), 12, look, 8, 8); },
      lights(L) { const { x, y, c } = this.at(L); return c.lights.map((l) => ({ x: x + l.x * 2, y: y + l.y * 2, r: l.r * 1.9, k: 0.95 })).concat({ x: L.cx, y: L.gy - 6, r: 84, k: 0.86, dark: 1 }); },
      fall: 'auto',
    },

    // ---------- 村口老树底下 ----------
    tree: {
      far: 30, dx: -14,
      sky(b, L) { ridge(b, L.hz, 30, C.mix(L.cols[2], '#6a8aa0', 0.4), 1.4, L.H); ridge(b, L.hz + 3, 17, C.mix(L.cols[3], '#5c8a6c', 0.5), 4.6, L.H); },
      back(b, L) {
        const { W, H, gy, cx, look } = L, tx = cx + Math.min(64, W * 0.36);
        turf(b, L, gy - 26);
        road(b, cx - 6, gy - 27, H + 2, 14, 116, look === 'snow' ? ['#ffffff', '#dfe8f4', '#b8c8e0'] : ['#f0d6a0', '#dcba80', '#b98f58'], -52);
        for (const [dx, w, c1] of [[-96, 26, '#8a6a5a'], [-70, 20, '#94705c'], [-116, 22, '#80645a']]) { const x = cx + dx, y = gy - 27; b.r(x, y - 9, w, 10, '#eadcc0').r(x + w / 2 - 2, y - 6, 4, 7, '#7a4c2c').r(x + 3, y - 6, 3, 3, '#ffe39a'); for (let r = 0; r < 7; r++) b.r(x - 2 + r * 0.6, y - 9 - r, w + 4 - r * 1.2, 1, r % 2 ? c1 : C.lit(c1, 0.15)); }
        each([[-126, 2, 24], [-48, 0, 23], [30, 1, 24], [104, 2, 23]], (dx, v, up) => b.put(part(`far:${v}:${look}`, () => { const q = Px.brush(28, 36); G.Scenery.kit.treeAt(q, v, look, 13, 31); return q.c; }), cx + dx - 13, gy - up - 32));
        trunk(b, tx, gy - 8, 23, gy + 6);
        set(b, sign(), cx - Math.min(74, W * 0.4), gy - 2);
        const seat = prop('stonestool', 17, 10, (q) => q.ell(8.5, 3, 8, 2.8, '#d8d0cc').ell(8.5, 2.6, 6.6, 2, '#ece6e0').r(1, 3, 15, 4, '#a9a4a4').r(1, 3, 3, 4, '#c4bebc').r(2, 7, 13, 2, '#8a8488'));
        set(b, seat, tx + 34, gy + 9);
      },
      front(b, L) {
        const { W, cx, gy, look } = L, tx = cx + Math.min(64, W * 0.36), kind = look === 'snow' ? 'snow' : look, cols = K.LEAF[kind === 'snow' ? 'snow' : kind];
        const top = gy - 74;
        for (let i = 0; i < 9; i++) { const k = i / 8, x = tx - 128 + k * 210; limb(b, tx, top + 22, x, top - 18 + Math.abs(k - 0.6) * 26, 5); }
        for (let i = 0; i < W * Math.max(36, top) / 175; i++) { const x = hash2(i, 31) * (W + 20) - 10, d = Math.abs(x - tx) / 130, y = hash2(i, 32) * (top + 4) - 6 - d * 4; clump(b, x, Math.min(y, top + 2 + Math.sin(x * 0.09) * 6 + d * 8), 9 + hash2(i, 33) * 5, cols, 40 + i * 3); }
        for (let i = 0; i < W / 9; i++) { const x = i * 9 + hash2(i, 35) * 6, y = top + 6 + Math.sin(x * 0.09) * 7 + Math.abs(x - tx) / 130 * 8; clump(b, x, y, 7 + hash2(i, 36) * 4, [cols[0], cols[1], cols[1], cols[2]], 90 + i * 3); }
      },
      over(g, L, t) {
        const tx = L.cx + Math.min(64, L.W * 0.36), top = L.gy - 74;
        each([[-128, 4, 0], [-112, 0, 1], [-44, 0, 0], [-26, 2, 1], [38, 4, 0], [60, 0, 1]], (dx, d, k) => {      // 树上系的红布条，祈愿的木牌
          const x = tx + dx, y = top - 2 + Math.sin(x * 0.09) * 7 + d, sw = Math.sin(t * 1.3 + dx) * 1.6;
          for (let j = 0; j < 13; j++) { g.fillStyle = K.shade(j < 2 ? '#8f2630' : k ? '#e8483a' : '#d8322c', L.tone); g.fillRect(Math.round(x + sw * j / 9), Math.round(y + j), 2, 1); }
          if (k) { g.fillStyle = K.shade(WOODD, L.tone); g.fillRect(Math.round(x + sw * 1.4) - 3, Math.round(y + 13), 8, 7); g.fillStyle = K.shade('#ecc48a', L.tone); g.fillRect(Math.round(x + sw * 1.4) - 2, Math.round(y + 14), 6, 5); g.fillStyle = K.shade('#7a4c2c', L.tone); g.fillRect(Math.round(x + sw * 1.4), Math.round(y + 15), 2, 3); }
        });
        if (L.phase === 'day' && !L.wet) birds(g, t, [[L.cx - 60 + wrap(t * 6, 160), L.hz - 34, 2], [L.cx - 50 + wrap(t * 6, 160), L.hz - 38, 2]]);
        if (L.night) fireflies(g, t, [[L.cx - 50, L.gy - 20], [L.cx + 44, L.gy - 8], [L.cx - 78, L.gy + 6], [L.cx + 90, L.gy - 30], [L.cx + 8, L.gy + 12]]);
      },
      lights: (L) => [{ x: L.cx - 6, y: L.gy - 26, r: 74, k: 0.55, dark: 1 }],
      fall: 'auto',
    },

    // ---------- 栈桥尽头 ----------
    pier: {
      far: 44,
      sky(b, L) { sea(b, L); orb(b, L, L.cx + 36, L.hz - (L.night ? 42 : 7), L.night ? 11 : 13); },
      air(g, L, t) {
        track(g, L, L.cx + 36, 12, t);
        glints(g, L.W, L.hz, L.H, t, L.night ? '#8fa6e8' : '#ffffff', 26);
        each([[0, 0.9, 2], [1, 1.6, 1]], (i, v, k) => { const c = G.Scenery.kit.speck(k), x = wrap(L.W * (i ? 0.92 : 0.2) + t * v, L.W + 60) - 40; g.drawImage(c, Math.round(x), L.hz - c.height + 7 + i * 3); });
      },
      back(b, L) {
        const { gy, cx } = L, side = Math.min(52, L.W * 0.44);
        deck(b, L, gy - 15, side, side + 48);
        for (const s of [-1, 1]) set(b, post(17), cx + s * (side - 5), gy - 6);
        for (let x = cx - side + 6; x < cx + side - 6; x++) { const y = gy - 32 + Math.round(Math.sin((x - cx + side) / (side * 2) * Math.PI) * 9); b.r(x, y, 1, 2, '#e6cf9a').p(x, y + 2, '#9a7a48'); }
        set(b, lamppost(38, 1), cx - side - 2, gy - 2);
        set(b, prop('fishbucket', 13, 14, (q) => { q.r(1, 5, 11, 8, WOOD).r(1, 5, 2, 8, WOODL).r(10, 5, 2, 8, WOODD).r(1, 7, 11, 1, '#5a3420').r(1, 11, 11, 1, '#5a3420').ell(6.5, 5, 5.6, 1.6, '#4a9cc0'); q.r(3, 1, 3, 4, '#8fb8d8').r(3, 0, 1, 2, '#5f8cb0').r(5, 0, 1, 2, '#5f8cb0').r(8, 2, 3, 3, '#e8a06a').r(8, 1, 1, 2, '#c8784a').r(10, 1, 1, 2, '#c8784a'); }), cx + side + 1, gy + 5);
        const rod = [cx + side - 14, gy + 10, cx + side + 34, gy - 58]; for (let i = 0; i < 74; i++) { const k = i / 74; b.r(Math.round(rod[0] + (rod[2] - rod[0]) * k), Math.round(rod[1] + (rod[3] - rod[1]) * k - Math.sin(k * 2.6) * 6), k < 0.4 ? 3 : 2, k < 0.4 ? 2 : 1, k < 0.2 ? '#5a3a2a' : '#c9b45a'); }
      },
      live(g, L, t) { const side = Math.min(52, L.W * 0.44); lantern(g, L.cx - side + 7, L.gy - 68, 1, t, 2, 0); g.fillStyle = K.shade('#f4f0e4', L.tone); for (let i = 0; i < 40; i++) g.fillRect(Math.round(L.cx + side + 34 + Math.sin(i * 0.05 + t) * 1.4), L.gy - 58 + i, 1, 1); g.fillStyle = K.shade('#e2483a', L.tone); g.fillRect(Math.round(L.cx + side + 33 + Math.sin(2 + t) * 1.4), L.gy - 19, 3, 3); },
      over(g, L, t) {
        reeds(g, -3, L.H + 6, 1, L.W > 150 ? 9 : 4, 58, t, L.tone); reeds(g, L.W + 2, L.H + 6, -1, L.W > 150 ? 11 : 4, 66, t + 2, L.tone);
        if (!L.night && !L.wet) birds(g, t, [[wrap(t * 7, L.W + 40) - 20, L.hz - 40, 3], [wrap(t * 7 + 16, L.W + 40) - 20, L.hz - 34, 2], [wrap(t * 9 + 90, L.W + 40) - 20, L.hz - 50, 3]], '#ffffff');
      },
      lights: (L) => [{ x: L.cx - Math.min(52, L.W * 0.44) + 7, y: L.gy - 56, r: 62, k: 0.9 }, { x: L.cx, y: L.gy - 18, r: 62, k: 0.72, dark: 1 }],
    },

    // ---------- 小屋后头那块地 ----------
    field: {
      far: 34,
      sky(b, L) { ridge(b, L.hz, 32, C.mix(L.cols[2], '#5f86a0', 0.45), 0.8, L.H); ridge(b, L.hz + 4, 18, C.mix(L.cols[3], '#4f8a68', 0.55), 3.9, L.H); },
      back(b, L) {
        const { W, H, gy, cx, look } = L, cold = look === 'snow';
        turf(b, L, gy - 30, look, true);
        const hut = G.Objects.sprite({ kind: 'cottage', x: 0, y: 0, w: 1, h: 1 }, { state: G.state, time: 0, frame: 0, look: cold ? 'snow' : look }).c;
        b.put(hut, Math.round(cx - Math.min(92, W * 0.46) - hut.width / 2 + 10), gy - 26 - hut.height + 4);
        each([[-34, 0], [22, 2], [66, 1], [96, 0]], (dx, v) => b.put(part(`far:${v}:${look}`, () => { const q = Px.brush(28, 36); G.Scenery.kit.treeAt(q, v, look, 13, 31); return q.c; }), cx + dx - 13, gy - 60 + (v ? 1 : 3)));
        for (let x = -4; x < W; x += 13) b.r(x, gy - 36, 3, 12, '#c49a62').r(x, gy - 36, 1, 12, '#e8c48c').r(x, gy - 37, 3, 1, '#f0d4a0'); b.r(0, gy - 33, W, 2, '#b98a54').r(0, gy - 28, W, 2, '#b98a54');
        each([[-21, 5, 0.6], [-13, 6, 0.8], [-3, 8, 1]], (dy, h, k) => { bed(b, 0, gy + dy, W, h, cold); for (let x = 4 + dy; x < W; x += 11 * k + 5) greens(b, Math.round(x), gy + dy + 1, k, cold ? 0 : (dy + 30) % 3); });
        b.r(cx - 40, gy - 4, 80, H, cold ? '#e6eef8' : '#c79a62').r(0, gy + 6, W, H, cold ? '#e6eef8' : '#c79a62');
        for (let i = 0; i < W / 2; i++) b.r(hash2(i, 61) * W, gy + 5 + hash2(i, 62) * (H - gy), 3, 1, cold ? '#c8d6ec' : i % 2 ? '#dcb47c' : '#a87c4a');
        set(b, trellis(look), cx - Math.min(82, W * 0.45), gy + 3);
        set(b, scarecrow(), cx + Math.min(76, W * 0.42), gy + 2);
      },
      front(b, L) {
        const { W, H, gy, cx, look } = L, cold = look === 'snow';
        bed(b, 0, H - 13, W, 14, cold);
        for (let i = 0, x = -8; x < W + 10; x += 27, i++) { if (Math.abs(x - cx) < 20 && L.tall) continue; set(b, cabbage(cold ? 0 : i % 3), x + (i % 2) * 3, H - 3 + (i % 2) * 3); }
        set(b, basket(), cx + Math.min(66, W * 0.34), H - 6);
      },
      over(g, L, t) {
        if (L.wet || L.look === 'snow' || L.night) { if (L.night) fireflies(g, t, [[L.cx - 60, L.gy - 26], [L.cx + 40, L.gy - 34], [L.cx + 86, L.gy - 4], [L.cx - 20, L.gy + 14]]); return; }
        each([[-52, -40, '#ffffff', 0], [44, -52, '#ffd84e', 2], [70, -14, '#ffffff', 4]], (dx, dy, col, k) => { const x = Math.round(L.cx + dx + Math.sin(t * 0.7 + k) * 14), y = Math.round(L.gy + dy + Math.sin(t * 1.9 + k) * 6), w = Math.floor(t * 9 + k) % 2 ? 3 : 1; g.fillStyle = K.shade(col, L.tone); g.fillRect(x - w, y - 1, w, 3); g.fillRect(x + 1, y - 1, w, 3); g.fillStyle = '#4a3040'; g.fillRect(x, y - 1, 1, 3); });
      },
      lights: (L) => [{ x: L.cx - Math.min(92, L.W * 0.46) + 10, y: L.gy - 34, r: 40, k: 0.9 }, { x: L.cx, y: L.gy - 20, r: 76, k: 0.6, dark: 1 }],
      fall: 'auto',
    },

    // ---------- 小屋窗前 ----------
    room: {
      far: 46, inside: true,
      sky(b, L) { ridge(b, L.hz, 20, C.mix(L.cols[3], '#5a7ca8', 0.4), 1.9, L.H); water(b, L.hz, L.gy, SEA[L.phase]); orb(b, L, L.cx + 14, L.hz - 28, 8); },
      air(g, L, t) { track(g, L, L.cx + 14, 8, t); glints(g, L.W, L.hz, L.gy, t, '#ffffff', 22); const c = G.Scenery.kit.speck(1); g.drawImage(c, Math.round(L.cx - 44 + wrap(t * 1.6 + 26, 96)), L.hz - 6); },
      back(b, L) {
        const { W, H, gy, cx } = L, line = gy - 9;
        plaster(b, L, '#f0dcb4', line);
        roundWindow(b, cx, gy - 58, 37, '#8a5a36', [[-1, 0.62, 1, 0.62], [-0.72, -0.72, -0.72, 0.72], [0.72, -0.72, 0.72, 0.72], [-0.98, -0.2, -0.72, -0.2], [0.72, -0.2, 0.98, -0.2]]);
        b.r(cx - 46, gy - 21, 92, 4, LINE).r(cx - 45, gy - 21, 90, 3, WOODL).r(cx - 45, gy - 19, 90, 1, WOOD);
        shelf(b, cx - Math.min(92, W * 0.52), gy - 70); boards(b, line, ['#d8a068', '#bd8248', '#94602f']);
        set(b, desk(), cx + Math.min(78, W * 0.42), gy - 4);
        for (let y = gy - 3; y < gy + 17; y++) { const w = 50 + (y - gy) * 0.9; b.r(cx - w, y, w * 2, 1, (y - gy) % 8 < 0 ? '#8f2f3a' : '#b8474a'); } b.r(cx - 48, gy - 4, 96, 1, '#f2c84a').r(cx - 64, gy + 17, 128, 1, '#f2c84a').r(cx - 62, gy + 14, 124, 1, '#e8a85a');
        for (let i = -5; i < 6; i++) for (let k = 0; k < 3; k++) b.r(cx + i * 11 - 2 + k, gy + 6 - k, 5 - k * 2, 1 + k * 2, '#d8705a');
        set(b, prop('teaset', 21, 12, (q) => q.ell(6, 6.5, 5, 4.4, '#7fb0a0').r(3, 3, 3, 3, '#a8d0c0').r(5, 0, 2, 2, '#5f9080').r(4, 2, 4, 1, '#5f9080').r(10, 5, 3, 1, '#7fb0a0').r(12, 4, 1, 1, '#7fb0a0').r(15, 6, 5, 4, '#f4efe2').r(15, 6, 5, 1, '#b88a4a').r(1, 11, 20, 1, '#8a5a36')), cx - 30, gy - 20);
      },
      live(g, L, t) { steam(g, L.cx - 21, L.gy - 34, t, 1); flame(g, L.cx + Math.min(78, L.W * 0.42) + 12, L.gy - 47, t); lantern(g, L.cx - Math.min(62, L.W * 0.36), Math.max(0, L.gy - 112), L.gy > 130 ? 22 : 12, t, 2, 1); if (catHome() && L.pose !== 'cat') set(g, G.CatArt('nap', 0, false, 'orange'), L.cx + 24, L.gy - 19 + (Math.sin(t * 1.5) > 0 ? 0 : 0)); },
      front(b, L) { const { W, cx, gy, look } = L; for (const s of [-1, 1]) { const x = s < 0 ? 0 : W; for (let i = 0; i < 15; i++) { const w = 1, h = gy - 26 + Math.sin(i * 0.9) * 2 - i * 1.2; b.r(s < 0 ? i : W - 1 - i, 0, w, h, ['#5f8fa8', '#7fb0c4', '#a8d0dc', '#7fb0c4', '#4a7890'][i % 5]); } b.r(s < 0 ? 0 : W - 13, gy - 58, 13, 3, '#f2c84a'); } if (!L.tall) bough(b, cx + 40, gy - 92, -1, 30, 5, look === 'snow' ? 'plum' : look, 5, 4); },
      lights: (L) => [{ x: L.cx - Math.min(62, L.W * 0.36), y: L.gy - 88 + (L.gy > 130 ? 10 : 0), r: 110, k: 0.98 }, { x: L.cx + Math.min(78, L.W * 0.42) + 12, y: L.gy - 50, r: 84, k: 0.98 }, { x: L.cx, y: L.gy, r: 90, k: 0.8, dark: 1 }],
    },

    // ---------- 汤泉边 ----------
    bath: {
      far: 36,
      sky(b, L) { ridge(b, L.hz - 4, 34, C.mix(L.cols[2], '#4f7898', 0.42), 2.7, L.H); ridge(b, L.hz + 2, 22, C.mix(L.cols[3], '#46786a', 0.55), 5.9, L.H); orb(b, L, L.cx - 34, L.hz - 40, 10); },
      back(b, L) {
        const { W, H, gy, cx, look } = L, snow = look === 'snow' || L.wet === 'snow';
        turf(b, L, gy - 36);
        for (let x = -3, i = 0; x < W; x += 6, i++) { const h = 27 + (i % 3); b.r(x, gy - 30 - h, 5, h, '#a8ac5a').r(x, gy - 30 - h, 1, h, '#d0d488').r(x + 4, gy - 30 - h, 1, h, '#6f7a3c').r(x, gy - 30 - h + 9 + (i % 2) * 5, 5, 1, '#7c843e').r(x, gy - 31 - h, 5, 1, snow ? '#ffffff' : '#e4e8a4'); if (snow) b.r(x, gy - 33 - h, 5, 2, '#ffffff'); }
        for (const dy of [50, 38]) b.r(0, gy - dy, W, 2, '#6a4a34').r(0, gy - dy, W, 1, '#8f6a48');
        set(b, tree(1, look), cx + Math.min(92, W * 0.46), gy - 22);
        hut(b, cx - Math.min(92, W * 0.5), gy - 26, snow);
        pool(b, cx, gy - 17, Math.min(104, W * 0.72), 15);
        slabs(b, gy - 4, ['#d8d6d4', '#b9b7b8', '#8f8d94']);
        set(b, stonelamp(), cx - Math.min(70, W * 0.4), gy - 3);
        if (snow) for (let i = 0; i < W / 5; i++) b.r(hash2(i, 71) * W, gy - 2 + hash2(i, 72) * (H - gy), 5 + i % 6, 2, '#ffffff');
      },
      live(g, L, t) { glints(g, L.W, L.gy - 27, L.gy - 8, t, '#ffffff', 14); g.drawImage(duck(), Math.round(L.cx + (L.tall ? -46 : 40) + Math.sin(t * 0.4) * 5), Math.round(L.gy - 33 + (Math.sin(t * 1.6) > 0 ? 1 : 0))); plumes(g, L, t, L.gy - 14, 0.5); },
      front(b, L) { const { W, H, cx } = L, x = cx + Math.min(76, W * 0.36); set(b, prop('washtub', 19, 13, (q) => { q.r(1, 5, 17, 7, WOOD).r(1, 5, 3, 7, WOODL).r(15, 5, 3, 7, WOODD).r(1, 7, 17, 1, '#e6cf9a').r(1, 10, 17, 1, '#5a3420').ell(9.5, 5, 8.5, 2, '#7c4a2c').r(3, 1, 7, 4, '#fff8ee').r(3, 1, 7, 1, '#ffffff').r(3, 3, 7, 1, '#e88a8a').r(9, 2, 6, 3, '#a8d0e8').r(9, 2, 6, 1, '#d0e8f4'); }), x, H - 5); bough(b, W + 3, 6, -1, Math.min(74, W * 0.5), 18, L.look === 'snow' ? 'plum' : L.look, 9, 6); },
      over(g, L, t) { plumes(g, L, t + 9, L.H + 4, 0.3); },
      lights: (L) => [{ x: L.cx - Math.min(70, L.W * 0.4), y: L.gy - 26, r: 60, k: 0.95 }, { x: L.cx - Math.min(92, L.W * 0.5), y: L.gy - 40, r: 44, k: 0.95 }, { x: L.cx, y: L.gy - 16, r: 78, k: 0.76, dark: 1 }],
      fall: 'auto',
    },

    // ---------- 小灯号船头 ----------
    boat: {
      far: 32, foot: 0.72, tall: 0.7, bob: 1.6,
      sky(b, L) { sea(b, L); ridge(b, L.hz + 1, 11, C.mix(L.cols[3], '#4a6a9a', 0.5), 7.3, L.hz + 1); orb(b, L, L.cx - 40, L.hz - (L.night ? 36 : 6), L.night ? 12 : 14); },
      air(g, L, t) { track(g, L, L.cx - 40, 13, t); glints(g, L.W, L.hz, L.H, t * 4, L.night ? '#8fa6e8' : '#ffffff', 30); },
      back(b, L) {
        const { cx, gy, W } = L, mx = cx - Math.min(74, W * 0.42);
        b.r(mx - 3, 0, 8, gy, LINE).r(mx - 2, 0, 6, gy, WOOD).r(mx - 2, 0, 2, gy, WOODL).r(mx + 3, 0, 1, gy, WOODD);
        for (let y = -20; y < gy - 40; y++) { const k = (y + 20) / (gy - 20), w = 44 + Math.sin(k * 3) * 12; b.r(mx - w - 8, y, w + 6, 1, y % 13 < 2 ? '#8a4a34' : (y % 13) < 5 ? '#e8b070' : '#d89a58'); b.r(mx + 4, y, w * 0.42, 1, y % 13 < 2 ? '#8a4a34' : y % 13 < 5 ? '#e0a464' : '#cc8c4c'); }
        b.r(mx - 60, gy - 41, 86, 3, WOODD).r(mx - 60, gy - 41, 86, 1, WOOD);
        for (let i = 0; i < 70; i++) b.p(mx + 24 + i * 0.9, gy - 39 + i * 0.5 - Math.sin(i / 70 * 3) * -4, '#e6cf9a');
        for (let y = gy - 9; y < gy + 12; y++) b.r(-2, y, cx + Math.min(96, W * 0.52), 1, (y - gy + 9) % 5 ? '#c99458' : '#9c6a3c');
        const lx = cx + Math.min(80, W * 0.4); b.r(lx - 1, gy - 52, 5, 50, LINE).r(lx, gy - 52, 3, 50, WOOD).r(lx, gy - 52, 1, 50, WOODL).r(lx - 14, gy - 53, 18, 3, WOODD).r(lx - 14, gy - 53, 18, 1, WOOD);
      },
      live(g, L, t) { lantern(g, L.cx + Math.min(80, L.W * 0.4) - 11, L.gy - 50, 2, t, 2, 1); },
      front(b, L) {
        const { cx, gy, W } = L, bow = cx + Math.min(108, W * 0.56);
        for (let x = 0; x < bow; x++) { const k = clamp((x - cx - 20) / (bow - cx - 20), 0, 1), up = Math.round(30 * k * k), low = gy + 34 - Math.round(24 * Math.pow(k, 3)); b.r(x, gy - 1 - up, 1, low - gy + 1 + up, '#a8683c').r(x, gy - 1 - up, 1, 1, LINE).r(x, gy - up, 1, 3, '#e8bc84').r(x, gy + 3 - up, 1, 2, '#c08850').r(x, gy + 5 - up, 1, 1, '#5a3420').r(x, gy + 10 - Math.round(up * 0.7), 1, 1, '#7a4628').r(x, gy + 16 - Math.round(up * 0.45), 1, 1, '#7a4628').r(x, gy + 23 - Math.round(up * 0.2), 1, 12, '#b83a34').r(x, gy + 23 - Math.round(up * 0.2), 1, 1, '#f0e0c0'); }
        b.r(bow - 3, gy - 42, 7, 24, LINE).r(bow - 2, gy - 41, 5, 22, '#c08850').r(bow - 2, gy - 41, 2, 22, '#e8bc84');
        const nx = cx - 17; b.r(nx - 1, gy + 9, 36, 14, LINE).r(nx, gy + 10, 34, 12, '#f0dcb0').r(nx, gy + 10, 34, 1, '#fff4d8'); each([['xiao', 3], ['deng', 12], ['hao', 24]], (id, dx) => glyph(b, id, nx + dx, gy + 12, '#8f2630'));      // 船名
      },
      over(g, L, t) {
        const { W, H, gy } = L, y0 = gy + 28, bow = L.cx + Math.min(108, W * 0.56);
        for (let x = 0; x < W; x++) { const y = Math.round(y0 + Math.sin(x * 0.07 + t * 2.2) * 2 + Math.sin(x * 0.19 - t * 1.6) * 1), c = SEA[L.phase]; g.fillStyle = c[2]; g.fillRect(x, y, 1, H - y); g.fillStyle = L.night ? '#7f96dc' : '#f0fdff'; if (Math.sin(x * 0.31 + t * 3) > (x < bow + 6 ? -0.4 : 0.8)) g.fillRect(x, y, 1, 1 + (x > bow - 26 && x < bow + 4 ? 2 : 0)); }
        glints(g, W, y0 + 4, H, t * 5, L.night ? '#8fa6e8' : '#ffffff', 16);
        if (!L.night && !L.wet) birds(g, t, [[L.W * 0.7 + Math.sin(t * 0.5) * 20, 16 + Math.sin(t) * 3, 3], [L.W * 0.82 + Math.sin(t * 0.5 + 1) * 16, 24, 2]], '#ffffff');
      },
      lights: (L) => [{ x: L.cx + Math.min(80, L.W * 0.4) - 11, y: L.gy - 38, r: 64, k: 0.95 }, { x: L.cx, y: L.gy - 18, r: 72, k: 0.74, dark: 1 }],
    },

    // ---------- 学堂门口 ----------
    school: {
      far: 34, only: 'day',
      sky(b, L) { ridge(b, L.hz, 28, C.mix(L.cols[3], '#5f8a88', 0.45), 3.3, L.H); },
      back(b, L) {
        const { W, H, gy, cx, look } = L, snow = look === 'snow' || L.wet === 'snow', top = gy - 78, x0 = Math.max(-8, cx - 104), x1 = Math.min(W + 8, cx + 104);
        turf(b, L, gy - 26);
        bamboo(b, 6, gy - 8, 5); bamboo(b, W - 18, gy - 6, 6);
        b.r(x0 + 8, top, x1 - x0 - 16, 74, '#f2ead8').r(x0 + 8, gy - 16, x1 - x0 - 16, 12, '#a8a0a0').r(x0 + 8, gy - 16, x1 - x0 - 16, 1, '#d2cac4');
        for (let x = x0 + 8; x < x1 - 8; x += 50) b.r(x, top, 5, 74, '#8a4a34').r(x, top, 1, 74, '#b06a4a');
        b.r(cx - 21, gy - 58, 42, 54, LINE).r(cx - 20, gy - 57, 40, 53, '#8a4a34').r(cx - 16, gy - 54, 32, 50, '#5a4038').r(cx - 16, gy - 22, 32, 18, '#8a6a50');
        for (let i = 0; i < 3; i++) b.r(cx - 12 + i * 9, gy - 50, 7, 14, '#f8f0dc').r(cx - 11 + i * 9, gy - 48, 1, 9, '#4a4040').r(cx - 8 + i * 9, gy - 47, 1, 7, '#4a4040');
        for (const s of this.wins(L)) { b.r(s - 17, gy - 53, 34, 28, LINE).r(s - 16, gy - 52, 32, 26, '#8a4a34'); b.r(s - 14, gy - 50, 28, 22, '#6a5048').r(s - 14, gy - 50, 28, 4, '#4a3634'); }
        eave(b, x0, x1, top - 22, 20, 'grey', snow);
        b.r(cx - 20, top + 3, 40, 14, LINE).r(cx - 19, top + 4, 38, 12, '#2f3f52').r(cx - 19, top + 4, 38, 1, '#f2c84a').r(cx - 19, top + 15, 38, 1, '#f2c84a'); glyph(glyph(b, 'xue', cx - 13, top + 6, '#ffd65a'), 'tang', cx + 4, top + 6, '#ffd65a');
        slabs(b, gy - 4, ['#e0d8cc', '#c8beb2', '#a49a92']);
        set(b, bookstall(), cx - Math.max(96, W * 0.42), gy + 8);
      },
      wins: (L) => [L.cx - 46, L.cx + 46],
      live(g, L, t) {
        const kids = [['#d8604a', 'twin', 0], ['#7fb069', 'short', 1], ['#5b88c8', 'short', 0], ['#e8a04a', 'twin', 1]], [a, b] = this.wins(L);
        kids.forEach(([c, style, hair], i) => { const pic = K.tint(x2(S(c, style, hair).down[0]), L.tone), up = Math.round(clamp(Math.sin(t * (0.8 + i * 0.17) + i * 2) * 5 + 3, -4, 5)), x = (i < 2 ? a : b) + (i % 2 ? 7 : -7), sill = L.gy - 28, h = Math.max(4, 22 + up); g.drawImage(pic, 4, 3, 24, h, x - 12, sill - h, 24, h); });
        for (const s of [a, b]) { g.fillStyle = K.shade('#b06a4a', L.tone); g.fillRect(s - 18, L.gy - 28, 36, 3); g.fillStyle = K.shade('#d08a5c', L.tone); g.fillRect(s - 18, L.gy - 28, 36, 1); }
      },
      front(b, L) { bough(b, L.W + 3, 2, -1, Math.min(64, L.W * 0.26), 12, L.look === 'snow' ? 'plum' : L.look, 8, 4); },
      fall: 'auto',
    },

    // ---------- 大红的一张 ----------
    red: {
      inside: true, clear: true, only: 'night',
      back(b, L) {
        const { W, H, gy, cx } = L, line = gy - 9, mid = gy - 80;
        hall(b, L, { wall: '#c8443c', base: '#8a2a2e', floor: ['#c87850', '#a85c3c', '#7c3c2c'], post: '#7a2a2c' });
        for (let y = 14, k = 0; y < line - 24; y += 12, k++) for (let x = (k % 2) * 9 + 3; x < W; x += 18) b.p(x, y, '#e06a50').p(x - 1, y + 1, '#e06a50').p(x + 1, y + 1, '#e06a50').p(x, y + 2, '#e06a50');
        for (let i = -34; i <= 34; i++) { const w = 34 - Math.abs(i) + 6; b.r(cx - Math.min(w, 30), mid + i, Math.min(w, 30) * 2, 1, Math.abs(i) > 32 ? LINE : Math.abs(i) > 30 ? '#f2c84a' : '#d8322c'); if (Math.abs(i) <= 32) b.r(cx - Math.min(w, 30), mid + i, 2, 1, '#f2c84a').r(cx + Math.min(w, 30) - 2, mid + i, 2, 1, '#f2c84a'); }
        glyph(b, 'xi', cx - 20, mid - 22, '#ffe08a', 4);
        for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const x = cx + s * (38 + i * 1.7), y = 10 + Math.sin(i / 40 * Math.PI) * 17; b.r(x, y, 2, 7, '#e8483a').r(x, y, 2, 2, '#ff8a6a').r(x, y + 6, 2, 1, '#8f2630'); if (i % 40 === 0) { b.r(x - 4, y - 2, 9, 8, '#f2c84a').r(x - 3, y + 6, 3, 18, '#e8483a').r(x + 1, y + 6, 3, 14, '#c02a2a'); } }
        for (let y = gy - 5; y < H; y++) { const w = 42 + (y - gy) * 1.3; b.r(cx - w, y, w * 2, 1, '#c8302e').r(cx - w, y, 3, 1, '#f2c84a').r(cx + w - 3, y, 3, 1, '#f2c84a'); }
        for (const s of [-1, 1]) set(b, altar(s), cx + s * Math.min(70, W * 0.4), gy - 1);
      },
      live(g, L, t) {
        for (const s of [-1, 1]) for (const k of [-1, 1]) flame(g, L.cx + s * Math.min(70, L.W * 0.4) + k * 15, L.gy - 64, t + s + k * 2);
        if (!L.tall) for (const s of [-1, 1]) lantern(g, L.cx + s * 104, 8, 12, t, 2, s);
      },
      over(g, L, t) { for (let i = 0; i < 26; i++) { const v = 0.6 + hash2(i, 5), y = wrap(hash2(i, 6) * L.H + t * 13 * v, L.H + 12) - 6, x = hash2(i, 7) * L.W + Math.sin(t * v + i) * 9, turn = Math.floor(t * 3 * v + i) % 3; g.fillStyle = ['#ff6a5a', '#ffd65a', '#ffb0a0'][i % 3]; g.fillRect(Math.round(x), Math.round(y), 1 + turn, 2 - (turn === 2 ? 1 : 0)); } },
      lights: (L) => { const d = Math.min(70, L.W * 0.4); return [-1, 1].map((s) => ({ x: L.cx + s * d, y: L.gy - 60, r: 78, k: 0.98 })).concat({ x: L.cx, y: L.gy - 34, r: 120, k: 0.92, dark: 1 }); },
    },

    // ---------- 回来那晚 ----------
    reunion: {
      far: 46, only: 'night', dry: true, look: 'autumn', clear: true,
      sky(b, L) { sea(b, L); ridge(b, L.hz + 1, 16, '#1c2856', 3.1, L.hz + 1); moon(b, L.cx, Math.round(L.hz * 0.44), L.tall ? 17 : 19); },
      air(g, L, t) {
        shine(g, L.cx, L.hz + 2, L.H, 22, t, '#ffeeb8'); glints(g, L.W, L.hz, L.H, t, '#8fa6e8', 26);
        for (let i = 0; i < 13; i++) { const y = L.hz + 4 + hash2(i, 4) * 30, x = wrap(hash2(i, 3) * L.W + t * (1 + (y - L.hz) * 0.05), L.W + 20) - 10, c = X.float(Math.floor(t * 5 + i) % 6 === 0); if (y < L.hz + 13) { g.fillStyle = '#ffcf7a'; g.fillRect(Math.round(x), Math.round(y), 2, 2); g.fillStyle = '#ff9a4a'; g.fillRect(Math.round(x), Math.round(y) + 2, 2, 1); } else g.drawImage(c, Math.round(x), Math.round(y)); }
      },
      back(b, L) { const { cx, gy, W } = L, side = Math.min(52, W * 0.44); deck(b, L, gy - 15, side, side + 48); set(b, post(17), cx - side + 5, gy - 6); set(b, post(17), cx + side - 5, gy - 6); set(b, lamppost(40, 1), cx - side - 4, gy); },
      live(g, L, t) {
        const { cx, gy, W } = L, side = Math.min(52, W * 0.44), c = part('homeboat', () => x2(G.Scenery.kit.boat('', true, 0, false))), y = gy - 74 + Math.round(Math.sin(t * 1.3) * 1.4);
        if (!L.tall) g.drawImage(K.tint(c, [168, 158, 188]), cx + side - 6, y);
        else g.drawImage(K.tint(G.Scenery.kit.boat('', true, 0, false), [168, 158, 188]), cx + 8, L.hz - 24 + Math.round(Math.sin(t * 1.3)));
        lantern(g, cx - side + 5, gy - 70, 1, t, 2, 0);
      },
      over(g, L, t) { reeds(g, -3, L.H + 6, 1, L.W > 150 ? 11 : 5, 62, t, [120, 126, 176], true); if (!L.tall) reeds(g, L.W + 2, L.H + 6, -1, 9, 44, t + 2, [120, 126, 176], true); },
      lights: (L) => { const side = Math.min(52, L.W * 0.44); return [{ x: L.cx - side + 5, y: L.gy - 58, r: 66, k: 0.95 }, { x: L.cx, y: L.gy - 20, r: 76, k: 0.78, dark: 1 }].concat(L.tall ? [] : { x: L.cx + side, y: L.gy - 48, r: 40, k: 0.8 }); },
    },
  });

  // ---------- 零件 ----------
  const S = (shirt, style, hair) => G.Sprites.char({ skin: 0, hair, style, shirtColor: shirt, pantsColor: '#6a7a9a', cut: 'robe', hatColor: '#e2483a' });
  const sea = (b, L) => water(b, L.hz, L.H, L.wet ? SEA[L.phase].map((c) => C.mix(c, L.night ? '#1a2448' : '#7a92a8', 0.5)) : SEA[L.phase]);
  /** 一垄土。 */
  const bed = (b, x, y, w, h, cold) => { b.r(x, y, w, h, cold ? '#b8a090' : '#a06c40').r(x, y, w, 1, cold ? '#ffffff' : '#c08a56').r(x, y + h - 1, w, 1, cold ? '#8a7468' : '#7c4e2e'); for (let i = 0; i < w / 7; i++) b.r(x + hash2(i, y) * w, y + 1 + hash2(i, y + 1) * (h - 2), 2, 1, cold ? '#e8eef8' : i % 2 ? '#b87e4c' : '#86563a'); };
  /** 远处一棵小菜。 */
  const greens = (b, x, y, k, v) => { const c = [['#4d9a44', '#8cc858'], ['#5a9e4a', '#b4dc6a'], ['#3f8544', '#6fb450']][v]; b.r(x - 3 * k, y - 3 * k, 6 * k + 1, 3 * k + 1, c[0]).r(x - 2 * k, y - 4 * k, 4 * k, 3 * k, c[1]).p(x, y - 4 * k - 1, c[1]); };
  /** 眼前的菜：白菜、萝卜、紫甘蓝。 */
  const cabbage = (v) => prop('cabbage:' + v, 17, 14, (b) => {
    if (v === 1) { b.ell(8.5, 10, 4.4, 4, '#f4567a').ell(7.6, 9, 3, 2.6, '#ff8aa4').r(7, 12, 3, 2, '#fff0f4'); each([[4, 1, -1], [8, 0, 0], [12, 1, 1]], (x, y, d) => { for (let i = 0; i < 7; i++) b.r(Math.round(x + 0.5 - d * i * 0.4), y + i, 2, 1, i < 4 ? '#7cc454' : '#4d9a44'); }); return; }
    const c = v ? ['#6a3f7c', '#9a64a8', '#c896d0'] : ['#4d9a44', '#8cc858', '#d0ec9a'];
    b.ell(8.5, 8, 7.8, 5.6, c[0]).ell(4.5, 7.4, 3.8, 4.2, c[1]).ell(12.5, 7.4, 3.8, 4.2, c[1]).ell(8.5, 6.4, 4.6, 4.8, c[2]).r(8, 3, 1, 8, c[1]).r(6, 5, 1, 4, c[1]).r(11, 5, 1, 4, c[1]).r(3, 5, 1, 5, c[2]).r(14, 5, 1, 5, c[2]);
  });
  const basket = () => prop('vegbasket', 24, 19, (b) => { b.ell(7, 7, 4, 4, '#f4567a').ell(6, 6, 2.6, 2.6, '#ff8aa4').ell(13, 6, 4.6, 4.6, '#8cc858').ell(12, 5, 3, 3, '#d0ec9a').ell(19, 7.6, 3.4, 3.4, '#ff8a3c').ell(18.4, 6.8, 2, 2, '#ffb870').r(5, 1, 1, 4, '#4d9a44').r(7, 0, 1, 4, '#4d9a44').r(18, 3, 2, 2, '#4d9a44').r(1, 9, 22, 9, '#c8985a').r(1, 9, 22, 2, '#e8c48c'); for (let y = 11; y < 18; y += 2) for (let x = 1; x < 23; x += 4) b.r(x + (y % 4 ? 0 : 2), y, 2, 1, '#96683a'); b.r(2, 17, 20, 1, '#7a4c2c'); });
  const scarecrow = () => prop('scarecrow', 28, 36, (b) => { b.r(13, 14, 2, 21, WOODD).r(2, 15, 24, 2, WOODD).r(9, 13, 10, 11, '#5f8fb8').r(9, 13, 3, 11, '#7faccc').r(12, 17, 3, 3, '#e8b05a').r(3, 14, 7, 4, '#5f8fb8').r(18, 14, 7, 4, '#4f7ca4').r(1, 15, 2, 4, '#f0d488').r(25, 15, 2, 4, '#f0d488').r(9, 24, 2, 4, '#f0d488').r(12, 24, 1, 5, '#e0bd62').r(16, 24, 2, 4, '#f0d488').ell(14, 9, 4.6, 4.4, '#f4dfae').r(12, 8, 1, 2, LINE).r(16, 8, 1, 2, LINE).r(12, 11, 4, 1, '#b4584a').r(10, 12, 8, 2, '#e2483a').r(17, 13, 2, 5, '#c0322a').r(4, 5, 20, 2, '#d8b45c').r(4, 5, 20, 1, '#f0d890').r(9, 1, 10, 4, '#e0bd62').r(9, 1, 3, 4, '#f0d890').r(9, 4, 10, 1, '#e2483a'); });
  /** 瓜豆架子。 */
  const trellis = (look) => prop('trellis:' + look, 26, 34, (b) => {
    for (const x of [3, 12, 21]) b.r(x, 2, 2, 32, '#c9b45a').r(x, 2, 1, 32, '#e6d888'); for (const y of [6, 16, 26]) b.r(1, y, 24, 1, '#a8924a');
    if (look === 'snow') { for (const y of [5, 15]) b.r(1, y, 24, 1, '#ffffff'); return; }
    const c = look === 'autumn' ? K.LEAF.osmanthus.slice(0, 3).concat('#7a5a20') : K.LEAF.green; for (let i = 0; i < 9; i++) clump(b, 3 + hash2(i, 5) * 20, 4 + hash2(i, 6) * 20, 4, c, i * 3 + 1);
    each([[5, 14], [10, 9], [16, 17], [21, 11], [13, 21]], (x, y) => b.r(x, y, 1, 7, '#a8dc6a').r(x + 1, y + 1, 1, 5, '#5a9e4a')); each([[8, 5], [18, 6], [4, 22], [20, 23]], (x, y) => b.r(x, y, 2, 2, '#b88ae0').p(x, y, '#f0e0ff'));
  });
  /** 粉墙，靠地一道护墙板。 */
  function plaster(b, L, wall, line) { const { W } = L; b.r(0, 0, W, line, wall); for (let i = 0; i < W * 0.6; i++) b.r(hash2(i, 85) * W, hash2(i, 86) * line, 2 + (i % 5), 1, i % 2 ? C.lit(wall, 0.3) : C.dim(wall, 0.05)); b.r(0, line - 13, W, 13, '#b57d48').r(0, line - 14, W, 2, '#7a4c2c').r(0, line - 12, W, 1, '#d7a468'); for (let x = 5; x < W; x += 13) b.r(x, line - 11, 1, 11, '#94602f'); b.r(0, 0, W, 7, '#7c4a2c').r(0, 7, W, 1, '#5a3420').r(0, 0, W, 1, '#a8703f'); }
  /** 靠墙一架书和罐子。 */
  function shelf(b, x, y) { b.r(x - 23, y - 2, 46, 74, LINE).r(x - 22, y - 1, 44, 72, '#8a5a36').r(x - 19, y + 2, 38, 66, '#5a3a2a'); for (let r = 0; r < 3; r++) { const sy = y + 22 + r * 22; b.r(x - 19, sy, 38, 3, '#b57d48').r(x - 19, sy, 38, 1, '#d7a468'); for (let i = 0, px = x - 18; px < x + 14; i++) { const w = 3 + (i * 7 + r) % 3, h = 10 + (i * 5 + r * 3) % 6; if ((i + r) % 5 === 3) { b.ell(px + 4, sy - 5, 4, 4.6, ['#7fb0a0', '#e8a86a', '#8aa8d8'][r]).r(px + 2, sy - 11, 4, 2, '#f4efe2'); px += 10; continue; } b.r(px, sy - h, w, h, ['#b8474a', '#4f7fb0', '#e8c06a', '#6a9a6a', '#8a6aa0'][(i + r * 2) % 5]).r(px, sy - h, 1, h, 'rgba(255,255,255,.28)').r(px, sy - h + 2, w, 1, '#fbf4e0'); px += w + 1; } } }
  /** 写字的桌子：蜡烛、笔筒、一沓信。 */
  const desk = () => prop('writedesk', 34, 30, (b) => { b.r(1, 13, 32, 3, WOODL).r(1, 15, 32, 1, WOOD).r(2, 16, 30, 4, WOOD).r(2, 16, 30, 1, WOODD).r(9, 17, 6, 2, WOODL).r(20, 17, 6, 2, WOODL).p(12, 18, WOODD).p(23, 18, WOODD).r(3, 20, 3, 10, WOODD).r(28, 20, 3, 10, WOODD).r(3, 20, 1, 10, WOOD).r(28, 20, 1, 10, WOOD); b.r(22, 7, 3, 5, '#fbf4e0').r(22, 7, 1, 5, '#ffffff').r(20, 12, 7, 1, '#f2c84a'); b.r(3, 8, 5, 5, '#7fb0a0').r(3, 8, 2, 5, '#a8d0c0').r(3, 2, 1, 6, '#c9b45a').r(5, 1, 1, 7, '#a8703f').r(7, 3, 1, 5, '#c9b45a').r(5, 0, 1, 2, '#3a2a34'); b.r(10, 10, 10, 3, '#fbf4e0').r(10, 12, 10, 1, '#d8c8a0').r(11, 9, 9, 1, '#fff8ec').r(14, 9, 2, 3, '#d8453a'); });
  const bookstall = () => prop('bookstall', 30, 24, (b) => { b.r(2, 9, 2, 14, WOODD).r(26, 9, 2, 14, WOODD).r(0, 7, 30, 3, WOODL).r(0, 9, 30, 1, WOOD).r(3, 16, 24, 2, WOOD); each([[2, '#b8474a'], [10, '#4f7fb0'], [18, '#6a9a6a']], (x, c) => b.r(x, 3, 7, 4, c).r(x, 2, 7, 1, '#fbf4e0').r(x, 5, 7, 1, '#fbf4e0')); b.r(26, 1, 2, 6, '#7a4c2c').r(25, 0, 4, 2, '#e8d8b0').r(6, 12, 8, 4, '#fbf4e0').r(7, 13, 6, 1, '#6a6070').r(16, 11, 8, 5, '#e8c06a').r(16, 11, 8, 1, '#fbf4e0'); });
  /** 几竿竹子。 */
  function bamboo(b, x, y, n) { for (let i = 0; i < n; i++) { const px = x + i * 5 + hash2(i, 3) * 3, h = 74 + hash2(i, 4) * 30, c = i % 2 ? '#6f9a48' : '#8ab858'; for (let k = 0; k < h; k++) b.r(Math.round(px + Math.sin(k * 0.02 + i) * 3), y - k, 3, 1, k % 14 === 0 ? '#4a6e34' : c).p(Math.round(px + Math.sin(k * 0.02 + i) * 3), y - k, '#c0dc84'); for (let j = 0; j < 9; j++) { const ly = y - h * (0.42 + j * 0.065), d = j % 2 ? 1 : -1; for (let q = 0; q < 8; q++) b.r(Math.round(px + d * (2 + q)), Math.round(ly + q * 0.6), 2, 1, j % 3 ? '#7fb04c' : '#a8d060'); } } }
  /** 更衣的小木屋，露一个檐角，门上挂着布帘。 */
  function hut(b, x, y, snow) { b.r(x - 27, y - 44, 54, 46, LINE).r(x - 26, y - 43, 52, 44, '#b57d48'); for (let i = 0; i < 52; i += 7) b.r(x - 26 + i, y - 43, 1, 44, '#94602f'); b.r(x - 13, y - 34, 26, 35, '#ffcf80').r(x - 13, y - 34, 26, 1, '#5a3420'); for (let i = 0; i < 3; i++) b.r(x - 13 + i * 9, y - 34, 8, 17, '#3f6f9a').r(x - 13 + i * 9, y - 34, 1, 17, '#6f9fc4').r(x - 11 + i * 9, y - 28, 4, 4, '#fbf4e0'); eave(b, x - 38, x + 38, y - 60, 14, 'thatch', snow); }
  /** 一口泉：石头围一圈，水是奶绿的。 */
  function pool(b, x, y, rx, ry) {
    b.ell(x, y, rx, ry, '#8f8d94').ell(x, y, rx - 5, ry - 4, '#3f97a4').ell(x, y + 1, rx - 7, ry - 5, '#62bcc0').ell(x - rx * 0.1, y + 2, rx * 0.78, ry - 8, '#8fdcd4').ell(x - rx * 0.2, y + 2, rx * 0.4, Math.max(1, ry - 11), '#bdf0e4');
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, px = x + Math.cos(a) * (rx - 1), py = y + Math.sin(a) * (ry - 1), r = 5 + hash2(i, 3) * 3; b.ell(px, py, r + 1, r * 0.66 + 1, LINE).ell(px, py, r, r * 0.66, i % 3 ? '#a9a4aa' : '#b8b2b4').ell(px - 1, py - 1, r * 0.64, r * 0.36, '#d2ccca'); }
  }
  const stonelamp = () => prop('stonelamp', 17, 28, (b) => b.r(7, 0, 3, 2, '#c8c2c0').r(3, 2, 11, 2, '#c8c2c0').r(1, 4, 15, 2, '#a9a4a4').r(4, 6, 9, 7, '#a9a4a4').r(6, 7, 5, 5, '#ffe08a').r(8, 7, 1, 5, '#a9782e').r(3, 13, 11, 2, '#c8c2c0').r(6, 15, 5, 9, '#a9a4a4').r(6, 15, 2, 9, '#c8c2c0').r(3, 24, 11, 3, '#8f8a8e').r(3, 24, 11, 1, '#c8c2c0'));
  const duck = () => prop('bathduck', 12, 10, (b) => b.ell(5, 6.5, 5, 3, '#ffd84e').ell(8, 3.4, 3, 2.8, '#ffe27a').r(10, 3, 2, 1, '#ff8a3c').p(8, 2, LINE).r(2, 5, 4, 2, '#f0b83c'));
  /** 一团团热气往上飘，越高越散。 */
  function plumes(g, L, t, y, a) { for (let i = 0; i < 16; i++) { const q = wrap(hash2(i, 8) + t * (0.09 + hash2(i, 9) * 0.05), 1), x = hash2(i, 7) * (L.W + 30) - 15 + Math.sin(t * 0.7 + i) * 7, r = 5 + q * 13; g.globalAlpha = a * Math.sin(q * Math.PI); g.drawImage(part('steamball', () => Px.gen(32, 24, (px, py) => { const dx = (px - 15.5) / 16, dy = (py - 11.5) / 12, d = dx * dx + dy * dy; return d < 1 ? [255, 255, 255, Math.round((1 - d) * 200 / 40) * 40] : null; })), Math.round(x - r), Math.round(y - q * 62), Math.round(r * 2), Math.round(r * 1.4)); } g.globalAlpha = 1; }
  /** 供桌，桌上一对红烛、一盘枣子桂圆。 */
  const altar = (s) => prop('altar:' + s, 28, 34, (b) => { b.r(1, 17, 26, 3, '#a8432f').r(1, 17, 26, 1, '#e88a6a').r(2, 20, 24, 14, '#c8302e').r(2, 20, 24, 2, '#f2c84a'); for (let i = 4; i < 26; i += 5) b.r(i, 23, 1, 10, '#a02426'); for (const x of [4, 19]) b.r(x + 1, 3, 3, 13, '#e8483a').r(x + 1, 3, 1, 13, '#ff8a6a').r(x + 1, 6, 3, 1, '#ffd65a').r(x + 1, 10, 3, 1, '#ffd65a').r(x, 15, 5, 2, '#f2c84a'); b.r(11, 14, 6, 3, '#f4efe2').ell(12, 12.6, 1.8, 1.8, '#c0322a').ell(15.4, 12.8, 1.8, 1.8, '#a8703f').ell(13.6, 11, 1.8, 1.8, '#d8453a'); });
  /** 烛火。 */
  function flame(g, x, y, t) { const w = Math.sin(t * 7) * 0.8, X0 = Math.round(x), Y = Math.round(y); g.fillStyle = '#ff8a2e'; g.fillRect(X0 - 2, Y - 5, 4, 6); g.fillRect(X0 - 1 + Math.round(w), Y - 8, 2, 3); g.fillStyle = '#ffd65a'; g.fillRect(X0 - 1, Y - 5, 2, 5); g.fillStyle = '#fff6d0'; g.fillRect(X0 - 1, Y - 3, 2, 3); }

  /** 从 (x0, y0) 往 (x1, y1) 伸的一根粗枝。 */
  function limb(b, x0, y0, x1, y1, w) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) { const k = i / n, q = Math.max(2, Math.round(w * (1 - k * 0.6))), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + Math.sin(k * 5 + x1) * 2; b.r(Math.round(x), Math.round(y), 2, q, '#6b4630').r(Math.round(x), Math.round(y), 2, 1, '#8f6442'); }
  }
  /** 老树的干：底下张开成根，皮一道一道的。 */
  function trunk(b, x, y0, half, y1) {
    for (let y = 0; y < y1; y++) {
      const k = y / y1, flare = Math.pow(k, 7) * 26 + Math.pow(1 - k, 3) * 6, l = Math.round(x - half - flare + Math.sin(y * 0.12) * 1.6), r = Math.round(x + half + flare + Math.sin(y * 0.1 + 2) * 1.6), w = r - l;
      b.r(l, y, w, 1, '#7a5238').r(l, y, Math.round(w * 0.22), 1, '#9a7048').r(l + Math.round(w * 0.72), y, w - Math.round(w * 0.72), 1, '#5e3d2c').p(l, y, '#c09460').p(r - 1, y, '#46291f');
    }
    for (let i = 0; i < 46; i++) { const px = x - half + 3 + hash2(i, 21) * (half * 2 - 8), py = hash2(i, 22) * (y1 - 14), l = 5 + hash2(i, 23) * 12; for (let j = 0; j < l; j++) b.p(Math.round(px + Math.sin((py + j) * 0.2 + i) * 1.4), Math.round(py + j), i % 3 ? '#5a3a2a' : '#a87c52'); }
    b.ell(x - 6, y1 - 58, 5, 7, '#46291f').ell(x - 6, y1 - 57, 3.6, 5.4, '#2f1c1a').r(x - 11, y1 - 66, 10, 2, '#a87c52');      // 树洞
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) b.r(Math.round(x + s * (half + 8 + i)), Math.round(y1 - 5 + i * 0.22), 2, Math.max(1, 5 - Math.round(i / 6)), '#6b4630').p(Math.round(x + s * (half + 8 + i)), Math.round(y1 - 5 + i * 0.22), '#9a7048');
    b.r(x - half, y1 - 36, half * 2, 3, '#d8322c').r(x - half, y1 - 36, half * 2, 1, '#f0604a').r(x - half, y1 - 33, half * 2, 1, '#8f2630');      // 腰上扎的红布
    b.r(x + 4, y1 - 37, 6, 5, '#d8322c').r(x + 4, y1 - 32, 2, 8, '#c02a2a').r(x + 8, y1 - 32, 2, 6, '#d8322c');
  }
  /** 村口那块木牌。 */
  const sign = () => prop('villagesign', 22, 27, (b) => b.r(4, 8, 2, 18, WOODD).r(16, 8, 2, 18, WOODD).r(4, 8, 1, 18, WOOD).r(16, 8, 1, 18, WOOD).r(0, 3, 22, 12, WOOD).r(0, 3, 22, 1, WOODL).r(0, 14, 22, 1, '#5a3420').r(2, 5, 18, 8, '#ecd6a4').r(5, 7, 4, 1, '#5a3420').r(6, 7, 1, 4, '#5a3420').r(4, 10, 5, 1, '#5a3420').r(12, 7, 5, 1, '#5a3420').r(14, 6, 1, 6, '#5a3420').r(12, 10, 5, 1, '#5a3420').r(2, 0, 18, 3, '#6a8a5a').r(1, 2, 20, 1, '#4c6a44'));
})(globalThis.G = globalThis.G || {});
