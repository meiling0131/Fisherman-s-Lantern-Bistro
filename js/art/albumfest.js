// 相册里「过节」那八格的布景，一格三样，共二十四幅。写法见 art/album.js。出门过节时说话的底子也用它们（ui/together.js）。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, X = G.Extras, A = G.AlbumArt, K = A.kit, { hash2, wrap } = G;
  const { x2, part, each, prop, set, tree, clump, bough, canopy, willow, lantern, garland, strung, table, bowl, steam, eave, gate, hall, turf, road, slabs, boards, water, SEA, hole, orb, reeds, scroll, glyph, lucky, couplet, jar, pot, stars, moon, ridge, glints, shine, mist, fireflies, shade, figure, stand, hollow, WOOD, WOODD, WOODL, LINE } = K;
  const RED = '#d8322c', GOLD = '#f2c84a';
  const wide = (L, w) => Math.min(w, L.W - 2);

  // ---------- 屋里 ----------
  /** 墙上挖一扇方窗，看得见外头。 */
  function pane(b, x, y, w, h, snow) {
    const l = Math.round(x - w / 2);
    b.r(l - 4, y - 4, w + 8, h + 8, LINE).r(l - 3, y - 3, w + 6, h + 6, WOOD).r(l - 3, y - 3, w + 6, 1, WOODL).r(l - 1, y - 1, w + 2, h + 2, WOODD); b.clear(l, y, w, h);
    b.r(l + (w >> 1) - 1, y, 2, h, WOODD).r(l, y + Math.round(h * 0.42), w, 2, WOODD); for (const k of [0.25, 0.75]) b.r(Math.round(l + w * k), y, 1, Math.round(h * 0.42), WOODD); b.r(l - 6, y + h + 3, w + 12, 4, WOODL).r(l - 6, y + h + 6, w + 12, 1, WOODD);
    if (snow) for (let i = 0; i < w; i++) { const d = Math.round(3 + Math.sin(i * 0.4) * 1.2 + (i < 5 || i > w - 6 ? 3 : 0)); b.r(l + i, y + h - d, 1, d, '#ffffff'); }
    return b;
  }
  /** 冬天的屋里：两边两扇窗，挂着辣椒、蒜、玉米；中间空着给人。 */
  function cosy(b, L, o) {
    const q = o || {}, { cx, gy } = L, d = L.tall ? 24 : 78, y = gy - (L.tall ? 100 : 84);
    hall(b, L, { wall: q.wall || '#e8cfa2', base: q.base, floor: q.floor });
    if (q.windows !== false) for (const s of [-1, 1]) pane(b, cx + s * d, y, L.tall ? 28 : 36, 38, true);
    if (q.strings !== false && !L.tall) each([[-47, 'garlic'], [47, 'chili']], (dx, kind) => set(b, string(kind), cx + dx, 9 + string(kind).height));
  }
  const string = (kind) => prop('string:' + kind, 7, 22, (b) => { b.r(3, 0, 1, 20, '#c9a45a'); for (let i = 0; i < 6; i++) { const y = 2 + i * 3; if (kind === 'chili') b.r(i % 2 ? 4 : 0, y, 3, 2, i % 3 ? '#e2382c' : '#ff6a4a').p(i % 2 ? 6 : 0, y + 2, '#b02a24').p(3, y - 1, '#5fa244'); else if (kind === 'garlic') b.ell(i % 2 ? 5 : 2, y + 1, 1.8, 1.8, '#fbf4e8').p(i % 2 ? 5 : 2, y - 1, '#c8b8d0'); else b.r(i % 2 ? 4 : 0, y, 3, 3, i % 3 ? '#ffc93a' : '#ffe07a').p(i % 2 ? 4 : 2, y + 1, '#d89a28'); } });

  // ---------- 桌上的 ----------
  /** 人前头一张桌，桌上的东西从左到右摆开：[[样子, 离正中几格, 往下几格], …]。都靠桌子前沿摆，不挡着身上的衣裳。 */
  function spread(b, L, w, cloth, list) { const { cx, gy } = L, y = gy - 1; table(b, cx, y, wide(L, w), cloth); for (const [c, dx, dy] of list) if (Math.abs(dx) < L.W / 2 + 6) set(b, c, cx + dx, y + 14 + (dy || 0)); }
  const dish = (kind) => prop('dish:' + kind, 21, 11, (b) => {
    b.ell(10.5, 7, 10, 3.6, '#d8d2c4').ell(10.5, 6.2, 10, 3.4, '#fffdf6').ell(10.5, 6.2, 8, 2.4, '#e8f0f4').ell(10.5, 6.2, 9.4, 3, '#fffdf6').r(2, 6, 1, 1, '#6f9ed0').r(18, 6, 1, 1, '#6f9ed0');
    const D = {
      fish: () => b.ell(10, 5, 7, 2.6, '#d8703a').ell(9, 4.4, 5, 1.6, '#f09a5a').r(16, 2, 3, 2, '#c85a2e').r(16, 6, 3, 2, '#c85a2e').p(5, 4, LINE).r(8, 3, 1, 3, '#a8432a').r(11, 3, 1, 3, '#a8432a').r(7, 2, 2, 1, '#6fb450').r(12, 6, 2, 1, '#6fb450').p(10, 2, '#e2382c'),
      dumpling: () => { each([[5, 5], [9, 6], [13, 5], [7, 3], [11, 3], [9, 1]], (x, y) => b.r(x, y + 1, 4, 2, '#f8ecd0').r(x + 1, y, 2, 1, '#fffaf0').p(x + 1, y + 2, '#d8c4a0')); },
      meat: () => { each([[5, 4], [9, 4], [13, 4], [7, 2], [11, 2]], (x, y) => b.r(x, y, 4, 3, '#a8432a').r(x, y, 4, 1, '#e87a4a').r(x, y + 1, 4, 1, '#f4d0a8')); b.r(9, 1, 3, 1, '#6fb450'); },
      greens: () => { each([[5, 4], [8, 3], [11, 4], [14, 4], [7, 5], [12, 5]], (x, y) => b.r(x, y, 3, 2, '#4d9a44').p(x + 1, y, '#a8dc6a')); b.p(9, 4, '#fff6d8').p(13, 4, '#e2382c'); },
      chicken: () => b.ell(10, 4.4, 6, 3.4, '#e8a04a').ell(9, 3.4, 4, 2, '#ffd08a').r(15, 3, 4, 2, '#c87a2e').r(18, 2, 2, 1, '#fffdf6').r(4, 5, 3, 2, '#c87a2e').r(8, 6, 5, 1, '#6fb450'),
      shrimp: () => { each([[5, 4], [9, 3], [13, 4], [7, 5], [11, 5]], (x, y) => b.r(x, y, 3, 1, '#ff8a5a').p(x, y + 1, '#ff8a5a').p(x + 2, y + 1, '#ffc0a0').p(x + 3, y - 1, '#e2583a')); },
      mooncake: () => { each([[4, 4], [10, 4], [7, 1]], (x, y) => b.r(x, y, 6, 3, '#c8803a').r(x, y, 6, 1, '#f0b86a').r(x + 2, y + 1, 2, 1, '#8f5424')); b.r(15, 5, 3, 2, '#c8803a').r(15, 5, 3, 1, '#f4d48a').p(16, 6, '#ff9a2e'); },
      fruit: () => b.ell(6, 4, 2.6, 2.6, '#e2483a').ell(11, 4, 2.8, 2.8, '#ffb43a').ell(15, 4.6, 2.2, 2.2, '#e2483a').ell(8.6, 2, 2.4, 2.2, '#ffb43a').ell(13, 2, 2.2, 2, '#9ac84a').p(6, 1, '#4d9a44').p(8, 0, '#4d9a44'),
      melon: () => { b.r(3, 4, 7, 2, '#e8403c').r(3, 6, 7, 1, '#fff6d8').r(3, 7, 7, 1, '#3f8a40').r(4, 3, 5, 1, '#e8403c').r(5, 2, 3, 1, '#e8403c').r(11, 4, 7, 2, '#e8403c').r(11, 6, 7, 1, '#fff6d8').r(11, 7, 7, 1, '#3f8a40').r(12, 3, 5, 1, '#e8403c').r(13, 2, 3, 1, '#e8403c'); each([[5, 5], [7, 4], [13, 5], [15, 4]], (x, y) => b.p(x, y, '#3a2434')); },
      zongzi: () => { each([[4, 3], [10, 3], [7, 0], [14, 4]], (x, y) => { for (let r = 0; r < 5; r++) b.r(x + 2 - (r >> 1), y + r, 1 + (r >> 1) * 2 + 1, 1, r % 2 ? '#4d9a44' : '#6fb450'); b.r(x + 1, y + 3, 4, 1, '#e8d8a0'); }); },
      cakes: () => { each([[4, 4, '#c8e08a'], [9, 5, '#ffc0cc'], [14, 4, '#fff0c8'], [6, 2, '#ffc0cc'], [11, 2, '#c8e08a']], (x, y, c) => b.r(x, y, 4, 2, c).r(x, y, 4, 1, C.lit(c, 0.5)).p(x + 1, y + 1, '#e2483a')); },
    };
    D[kind]();
  });
  /** 砂锅、大盆。 */
  const claypot = () => prop('claypot', 21, 15, (b) => b.ell(10.5, 9, 9.6, 5.4, '#7a4630').ell(9, 8, 7, 3.6, '#9a5e40').r(0, 7, 3, 3, '#7a4630').r(18, 7, 3, 3, '#7a4630').ell(10.5, 5, 9, 3, '#5a3020').ell(10.5, 5, 7.6, 2.2, '#f4ead4').r(5, 4, 4, 2, '#c87850').r(11, 4, 4, 2, '#b8683e').r(8, 5, 3, 1, '#d88a60').p(7, 4, '#6fb450').p(12, 6, '#6fb450').p(10, 4, '#6fb450').p(14, 5, '#e2382c').r(5, 14, 11, 1, '#4a2a1e'));
  const winepot = () => prop('winepot', 13, 14, (b) => b.ell(6, 9, 5, 4.6, '#7fb0a0').ell(5, 8, 3, 2.8, '#b8dcd0').r(4, 2, 4, 4, '#7fb0a0').r(4, 1, 4, 1, '#d8453a').r(10, 6, 3, 1, '#7fb0a0').r(12, 4, 1, 2, '#7fb0a0').r(4, 13, 5, 1, '#5f8a80'));
  const cup = () => prop('winecup', 6, 5, (b) => b.r(0, 0, 6, 2, '#fffdf6').r(1, 0, 4, 1, '#c8e0d8').r(1, 2, 4, 2, '#e8e0d0').r(2, 4, 2, 1, '#c8bfae'));
  const packet = () => prop('redpacket', 9, 11, (b) => b.r(0, 0, 9, 11, '#d8322c').r(0, 0, 9, 1, '#ff7a5a').r(0, 3, 9, 1, '#f2c84a').ell(4.5, 6.4, 2.4, 2.4, '#f2c84a').r(4, 6, 1, 1, '#d8322c').r(0, 10, 9, 1, '#a02426'));

  // ---------- 烟火、灯、纸屑 ----------
  /** 天上的烟火：[[x, y, 颜色, 错开多久], …]，一朵接一朵。 */
  function fireworks(g, t, list, r) {
    g.globalCompositeOperation = 'lighter';
    each(list, (x, y, c, k) => {
      const q = wrap(t * 0.42 + k, 1);
      if (q < 0.2) { const u = q / 0.2; g.globalAlpha = 0.9; g.fillStyle = '#ffe9b0'; for (let i = 0; i < 5; i++) g.fillRect(Math.round(x + Math.sin(i) * 0.6), Math.round(y + (1 - u) * 46 + i * 2), 1, 2); return; }
      const u = (q - 0.2) / 0.8, size = (r || 24) * (1 - Math.pow(1 - u, 2.6)), a = 1 - Math.pow(u, 2.6);
      if (u < 0.09) { for (let i = 0; i < 8; i++) for (let d = 0, n = (3 + u * 60) * (i % 2 ? 0.6 : 1); d < n; d++) { g.globalAlpha = 1 - d / (n + 1); g.fillStyle = d < 2 ? '#fff8e0' : c; g.fillRect(Math.round(x + Math.cos(i * 0.7854) * d), Math.round(y + Math.sin(i * 0.7854) * d), 1, 1); } return; }      // 刚炸开：八道短芒
      for (let i = 0; i < 28; i++) { const an = i / 14 * 6.283 + (i > 13 ? 0.22 : 0), far = i > 13 ? 0.58 : 1, len = 4 + (1 - u) * 5; for (let j = 0; j < len; j++) { const d = size * far - j * 1.5; if (d < size * far * 0.36) break; const fall = u * u * 15 * (d / size), hot = !j && size * far > 10; g.globalAlpha = a * (1 - j / len) * (hot ? 1 : 0.8); g.fillStyle = hot ? '#fff8e0' : c; g.fillRect(Math.round(x + Math.cos(an) * d), Math.round(y + Math.sin(an) * d * 0.94 + fall), hot ? 2 : 1, hot ? 2 : 1); } }
    });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  /** 红红金金的纸屑。 */
  function confetti(g, L, t, n) { for (let i = 0; i < n * L.W / 200; i++) { const v = 0.6 + hash2(i, 15) * 0.8, y = wrap(hash2(i, 16) * L.H + t * 17 * v, L.H + 12) - 6, x = hash2(i, 17) * L.W + Math.sin(t * v + i) * 10, k = Math.floor(t * 4 * v + i) % 3; g.fillStyle = ['#ff5a4a', '#ffd65a', '#ff9a8a', '#fff0b0'][i % 4]; g.fillRect(Math.round(x), Math.round(y), k ? 3 : 1, k === 2 ? 1 : 2); } }
  /** 远处一排雪顶的人家，窗里亮着。 */
  function hamlet(b, L, y, snow) { each([[-122, 26], [-92, 22], [-66, 28], [-34, 20], [-10, 24], [18, 22], [44, 28], [76, 22], [102, 26]], (dx, w) => { const x = L.cx + dx, up = Math.abs(dx) % 5; b.r(x, y - 10 - up, w, 11 + up, '#d8c4a8').r(x + 4, y - 7 - up, 4, 4, '#ffe39a').r(x + w - 8, y - 7 - up, 4, 4, '#ffe39a').r(x + (w >> 1) - 2, y - 6, 4, 7, '#7a4c3c'); for (let r = 0; r < 7; r++) b.r(Math.round(x - 3 + r), y - 11 - up - r, w + 6 - r * 2, 1, snow ? (r < 1 ? '#a8b8d4' : '#ffffff') : r % 2 ? '#6a7088' : '#7c829a'); }); }
  /** 街两边的铺子和布篷，过节的街。 */
  function street(b, L) {
    const { gy, cx } = L, top = gy - 62;
    for (const s of [-1, 1]) each([[14, 24, 26], [38, 36, 42], [78, 50, 60]], (d, w, h, i) => { const x = s < 0 ? cx - d - w : cx + d, y = gy - 14 + i * 3; b.r(x, y - h, w, h, ['#c8a084', '#d8b490', '#c89a78'][i]).r(x, y - h, w, 2, '#8a5a40'); for (let r = 0; r < 8; r++) b.r(Math.round(x - 3 + r * 0.8), y - h - 1 - r, Math.round(w + 6 - r * 1.6), 1, r % 3 === 2 ? '#4c5268' : r % 3 ? '#6b7288' : '#8e96ac'); for (let k = 0; k < w / 15; k++) b.r(x + 4 + k * 15, y - h + 8, 9, 9, '#8a5a40').r(x + 5 + k * 15, y - h + 9, 7, 7, '#ffd88a').r(x + 8 + k * 15, y - h + 9, 1, 7, '#8a5a40'); const cl = [['#e2583a', '#fff0d8'], ['#4f8fb8', '#f4f8f4'], ['#e8a03a', '#fff4dc']][(i + (s > 0 ? 1 : 0)) % 3]; for (let k = 0; k < w; k++) b.r(x + k, y - 20 - i, 1, 6 + (k % 6 < 3 ? 1 : 2), cl[Math.floor(k / 6) % 2]); b.r(x, y - 21 - i, w, 1, '#7a4c2c').r(x + 2, y - 8, w - 4, 8, '#a87848').r(x + 2, y - 8, w - 4, 1, '#e0b47c'); for (let k = 0; k < w / 7; k++) b.r(x + 4 + k * 7, y - 11, 4, 3, ['#ffd65a', '#ff8a6a', '#a8dc6a'][k % 3]); });
    slabs(b, gy - 14, ['#d8ccc8', '#b6aaa8', '#8c8084']);
    return top;
  }
  /** 街上看热闹的人，远远的，只见个头。 */
  function crowd(b, L, y, n) { for (let i = 0; i < n; i++) { const x = (i + 0.5 + (hash2(i, 3) - 0.5) * 0.5) * L.W / n; if (Math.abs(x - L.cx) < 14) continue; b.put(G.Sprites.char({ skin: i % 2, hair: i % 4, style: i % 3 ? 'short' : 'twin', shirtColor: ['#7fb069', '#d8604a', '#5b88c8', '#e8a04a', '#8a6aa8'][i % 5], pantsColor: '#5a5a7a', cut: 'robe', hatColor: '#e2483a' })[['down', 'right', 'left'][i % 3]][0], Math.round(x) - 8, y - 22 + (i % 3)); } }

  // ---------- 院子 ----------
  /** 粉墙黛瓦，中间一个月洞门，望进去是花园。 */
  function courtyard(b, L, o) {
    const q = o || {}, { W, H, gy, cx } = L, top = gy - 66, line = gy - 12, r = 31, my = line - 27;
    b.r(0, top, W, line - top, '#efe8dc'); for (let i = 0; i < W / 5; i++) b.r(hash2(i, 81) * W, top + 12 + hash2(i, 82) * 34, 4 + i % 5, 1, i % 2 ? '#fbf6ec' : '#dfd6c8'); b.r(0, line - 9, W, 9, '#b4b0b8').r(0, line - 9, W, 1, '#d8d4dc');
    b.ell(cx, my, r + 5, r + 5, '#8f8b9a').ell(cx, my, r + 3.6, r + 3.6, '#c8c4cc').ell(cx, my, r + 1, r + 1, '#7c788a'); hole(b, cx, my, r); b.r(0, line, W, H, '#c0b8b4');
    b.r(cx - 26, line - 3, 52, 4, '#c8c4cc').r(cx - 26, line - 3, 52, 1, '#e8e4ea');
    eave(b, 0, W, top - 12, 12, 'grey');
    slabs(b, line, q.floor || ['#d8d0cc', '#bab2b0', '#928a8e']);
    for (const s of [-1, 1]) { const x = cx + s * 82; b.r(x - 15, top + 16, 30, 26, '#8f8b9a').r(x - 13, top + 18, 26, 22, '#5a6a78'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.ell(x - 9 + i * 6, top + 22 + j * 7, 3, 3, '#d8d4dc').ell(x - 9 + i * 6, top + 22 + j * 7, 1.8, 1.8, '#5a6a78'); }
    return { my, r, line, top };
  }
  /** 月洞门那头的花园：画在天那一层，自己照时辰挑颜色。 */
  function garden(b, L, tone) { const { cx, gy } = L, y = gy - 40, sh = (c) => shade(c, L.night ? [92, 108, 176] : L.phase === 'dusk' ? [255, 200, 176] : [255, 255, 255]); b.r(0, y + 12, L.W, 60, sh('#8cc060')); for (let i = 0; i < 9; i++) clump(b, cx - 34 + i * 8.5, y + 8 + (i % 3) * 3, 8, (tone || K.LEAF.green).map(sh), i * 7); b.r(cx - 3, y + 22, 9, 30, sh('#d8c8a0')); b.ell(cx + 18, y + 20, 11, 3, sh('#5fb0c8')); }

  // ---------- 门口：贴春联、插柳、挂艾 ----------
  const doorway = (b, L, o) => { const f = gate(b, L, o); slabs(b, L.gy + 3, L.look === 'snow' ? ['#ffffff', '#e2ebf6', '#b8c6dc'] : ['#dcd2c8', '#c0b4aa', '#988c88']); if (L.look === 'snow') for (let i = 0; i < L.W / 3; i++) { const y = L.gy + 4 + hash2(i, 9) * 30; b.r(hash2(i, 8) * L.W, y, 6 + i % 7, 2, i % 3 ? '#ffffff' : '#d2e0f2'); } return f; };
  const frameOf = (L) => { const top = Math.round(L.gy * 0.2), dw = 62, dh = Math.min(70, L.gy - top - 12); return { x: Math.round(L.cx - dw / 2), y: L.gy - 7 - dh, w: dw, h: dh }; };
  const lamps2 = (L) => { const f = frameOf(L); return [-1, 1].map((s) => ({ x: L.cx + s * Math.min(62, L.W * 0.42), y: f.y - 6 })); };
  const hang2 = (g, L, t) => lamps2(L).forEach((p, i) => lantern(g, p.x, p.y, 4, t, 2, i));
  const glow2 = (L) => lamps2(L).map((p) => ({ x: p.x, y: p.y + 16, r: 64, k: 0.96 })).concat({ x: L.cx, y: L.gy - 20, r: 86, k: 0.82, dark: 1 });

  /** 有他的时候一个贴、一个看；他不在，她自己踩着凳子贴，旁边给他留着。 */
  function paste(g, L, q, t, hold) {
    const { cx, gy } = L, up = 15, a = q.him ? q.him : q.her, b2 = q.him ? q.her : q.shape, X1 = cx - 24, X2 = cx + 24;
    g.drawImage(K.tint(part('pastestool', () => prop('pastestool', 19, 8, (b) => b.r(0, 0, 19, 2, WOODL).r(0, 1, 19, 1, WOOD).r(1, 2, 3, 6, WOOD).r(15, 2, 3, 6, WOODD).r(4, 4, 11, 1, WOODD))), q.tone), X1 - 21, gy - 14);
    stand(g, figure(a, 'up', { l: 'up', r: 'up', busy: true }), X1, gy, { t, tone: q.tone, seed: 2, dir: 'up', lift: up });
    const c = figure(b2, 'left', { r: 'raise', hold, key: hold ? 'h' + hold[5] : '' });
    if (q.him) stand(g, c, X2, gy, { t, tone: q.tone, seed: 1, dir: 'left', mood: t % 5 > 3.2 ? 'joy' : 'open' }); else hollow(g, c, X2, gy, q.night, t);
  }

  A.add({
    // ==================== 冬至 ====================
    'fest_solstice:lamb': {
      far: 44, foot: 0.76, look: 'snow', inside: true,
      sky(b, L) { hamlet(b, L, L.gy - 46, true); b.r(0, L.gy - 46, L.W, 60, L.night ? '#8fa2d0' : '#eef4fc'); },
      back(b, L) { cosy(b, L); const x = L.cx - Math.min(98, L.W * 0.62); hearth(b, x, L.gy - 6); },
      live(g, L, t) { const x = L.cx - Math.min(98, L.W * 0.62); licks(g, x, L.gy - 11, t); steam(g, x, L.gy - 52, t, 3); lantern(g, L.cx, 0, L.tall ? 30 : 9, t, 2, 1); },
      front(b, L) { spread(b, L, 168, '', [[claypot(), -62, -1], [bowl('#f4e6cc', 6), -20, 2], [cup(), 0, 3], [bowl('#f4e6cc', 6), 20, 2], [dish('dumpling'), 58, 1]]); },
      over(g, L, t) { steam(g, L.cx - 62, L.gy - 17, t, 4); steam(g, L.cx - 20, L.gy - 3, t + 3, 1); steam(g, L.cx + 20, L.gy - 3, t + 5, 1); },
      lights: (L) => [{ x: L.cx, y: L.tall ? 46 : 26, r: 130, k: 0.98 }, { x: L.cx - Math.min(98, L.W * 0.62), y: L.gy - 16, r: 70, k: 0.98 }, { x: L.cx, y: L.gy, r: 110, k: 0.86, dark: 1 }],
    },
    'fest_solstice:nine': {
      far: 44, foot: 0.78, look: 'snow', inside: true,
      sky(b, L) { hamlet(b, L, L.gy - 46, true); b.r(0, L.gy - 46, L.W, 60, L.night ? '#8fa2d0' : '#eef4fc'); },
      back(b, L) {
        const { cx, gy, W } = L; cosy(b, L, { wall: '#e4dccb', base: '#7a5a4a', strings: false, windows: !L.tall });
        scroll(b, cx, Math.max(3, gy - 108), 60, 46, (q, x, y, w, h) => { for (let i = 0; i < 46; i++) q.r(x + 3 + i, Math.round(y + h - 5 - i * 0.62 - Math.sin(i * 0.2) * 3), 2, i < 18 ? 3 : 2, '#4a3a40'); for (let i = 0; i < 18; i++) q.p(x + 22 + i, Math.round(y + h - 19 + i * 0.3), '#4a3a40').p(x + 14 - Math.round(i * 0.3), y + h - 13 - i, '#4a3a40'); each([[11, 8], [8, 18], [21, 12], [30, 7], [40, 4], [46, 12], [36, 17], [27, 24], [42, 27]], (dx, dy) => blossom(q, x + dx, y + dy, [[11, 8], [8, 18], [21, 12], [30, 7]].some(([a, b2]) => a === dx && b2 === dy))); q.r(x + w - 8, y + h - 9, 5, 5, '#d8322c').r(x + w - 7, y + h - 8, 1, 3, '#ffd0c0').r(x + w - 5, y + h - 8, 1, 3, '#ffd0c0'); });
        const vx = cx + Math.min(86, W * 0.44); set(b, prop('plumvase', 17, 38, (q) => { q.ell(8.5, 31, 5.6, 6, '#7fb0a0').ell(7, 30, 3, 4, '#b8dcd0').r(6, 22, 5, 5, '#7fb0a0').r(5, 21, 7, 2, '#b8dcd0').r(5, 37, 7, 1, '#5f8a80'); for (let i = 0; i < 20; i++) q.p(8 + Math.round(Math.sin(i * 0.3) * 2 + i * 0.2), 21 - i, '#5a4048').p(8 - Math.round(i * 0.4), 20 - Math.round(i * 0.7), '#5a4048'); each([[11, 2], [14, 7], [8, 8], [4, 9], [1, 6], [10, 13], [5, 15]], (x, y) => q.r(x - 1, y, 3, 1, '#f0506a').r(x, y - 1, 1, 3, '#f0506a').p(x, y, '#ffe27a')); }), vx, gy - 2);
      },
      live(g, L, t) { if (!L.tall) lantern(g, L.cx - 50, 6, 10, t, 2, 1); },
      group(g, L, q, t) { const brush = part('inkbrush', () => Px.brush(3, 10).r(1, 0, 1, 3, '#d8322c').p(1, 0, '#8f2630').r(1, 3, 1, 7, '#c9b45a').c); stand(g, figure(q.her, 'down', { r: 'up', hold: [brush, 14, -1, 1], key: 'brush' }), L.cx - 17, L.gy, { t, tone: q.tone, seed: 1, mood: t % 6 > 4 ? 'joy' : 'open' }); const c = figure(q.him || q.shape, 'down', { l: 'lift' }); if (q.him) stand(g, c, L.cx + 17, L.gy, { t, tone: q.tone, seed: 2, mood: t % 7 > 5 ? 'left' : 'open' }); else hollow(g, c, L.cx + 17, L.gy, q.night, t); },
      front(b, L) { spread(b, L, 128, '', [[prop('inkstone', 13, 6, (q) => q.r(0, 1, 13, 5, '#4a4a5a').r(0, 1, 13, 1, '#7a7a8a').ell(5, 3, 3.6, 1.4, '#1e1a28').r(9, 0, 3, 3, '#2a2632')), -34, 2], [prop('rougedish', 11, 6, (q) => q.ell(5.5, 3.4, 5.4, 2.6, '#fffdf6').ell(5.5, 3, 3.8, 1.6, '#e2384e')), 30, 2], [prop('papers', 20, 7, (q) => q.r(0, 1, 18, 6, '#fbf4e0').r(0, 1, 18, 1, '#ffffff').r(2, 0, 18, 2, '#f4e8c8').r(4, 3, 9, 1, '#a89a90').r(4, 5, 6, 1, '#a89a90')), 0, 3]]); },
      lights: (L) => [{ x: L.cx - 50, y: 28, r: 130, k: 0.98 }, { x: L.cx + 10, y: L.gy - 40, r: 130, k: 0.86, dark: 1 }],
    },
    'fest_solstice:stove': {
      far: 44, foot: 0.74, look: 'snow', inside: true,
      sky(b, L) { hamlet(b, L, L.gy - 46, true); b.r(0, L.gy - 46, L.W, 60, L.night ? '#8fa2d0' : '#eef4fc'); },
      back(b, L) { cosy(b, L, { wall: '#dcb884', base: '#8a5230' }); const { cx, gy } = L; for (let y = gy - 5; y < L.H; y++) { const w = 56 + (y - gy) * 1.1; b.r(cx - w, y, w * 2, 1, '#8a5a7a').r(cx - w + 3, y, 2, 1, '#e8b86a').r(cx + w - 5, y, 2, 1, '#e8b86a'); } },
      live(g, L, t) { if (!L.tall) lantern(g, L.cx + 4, 0, 6, t, 2, 1); if (G.state.cat.home && L.pose !== 'cat') set(g, x2(G.CatArt('nap', 0, false, 'orange')), L.cx + Math.min(72, L.W * 0.4), L.gy + 9); },
      front(b, L) { set(b, brazier(), L.cx, L.H + 14); set(b, prop('orangebasket', 19, 13, (q) => { each([[4, 4], [9, 3], [14, 4], [7, 1], [12, 1]], (x, y) => q.ell(x + 0.5, y + 1, 2.6, 2.4, '#ff9a2e').p(x, y, '#ffd08a').p(x + 1, y - 1, '#4d9a44')); q.r(1, 6, 17, 6, '#c8985a').r(1, 6, 17, 1, '#e8c48c'); for (let i = 1; i < 18; i += 3) q.r(i, 8, 1, 3, '#96683a'); }), L.cx - Math.min(66, L.W * 0.36), L.H - 3); },
      over(g, L, t) { embers(g, L.cx, L.H - 8, t); steam(g, L.cx + 38, L.H - 32, t, 1); },
      lights: (L) => [{ x: L.cx, y: L.H - 20, r: 116, k: 1, a: 0.5 }, { x: L.cx + 4, y: L.tall ? 60 : 20, r: 104, k: 0.86 }],
      fall: 'spark',
    },

    // ==================== 除夕 ====================
    'fest_eve:couplet': {
      far: 30, look: 'snow', clear: true,
      back(b, L) { const f = doorway(b, L, { door: '#a8432f' }); lucky(b, f.x + 15, f.y + 36); lucky(b, f.x + f.w - 16, f.y + 36); couplet(b, f.x + f.w + 9, f.y + 2, 54); tilted(b, f.x - 21, f.y + 5, 54); b.r(f.x + 4, f.y - 23, f.w - 8, 12, LINE).r(f.x + 5, f.y - 22, f.w - 10, 10, RED).r(f.x + 5, f.y - 22, f.w - 10, 1, '#ff7a5a'); for (let i = 0; i < 4; i++) b.r(f.x + 10 + i * 12, f.y - 20, 6, 1, '#2a1a24').r(f.x + 12 + i * 12, f.y - 21, 1, 7, '#2a1a24').r(f.x + 10 + i * 12, f.y - 17 + i % 2, 6, 1, '#2a1a24'); },
      live: hang2, group: (g, L, q, t) => paste(g, L, q, t),
      front(b, L) { set(b, prop('pastebucket', 13, 13, (q) => q.r(1, 4, 11, 8, WOOD).r(1, 4, 2, 8, WOODL).r(1, 6, 11, 1, '#5a3420').ell(6.5, 4, 5, 1.6, '#fbf4e0').r(8, 0, 2, 5, '#c9b45a').r(7, 3, 4, 2, '#e8d8b0')), L.cx + 4, L.gy + 16); },
      lights: glow2,
    },
    'fest_eve:feast': {
      far: 48, foot: 0.75, look: 'snow', inside: true, only: 'night', clear: true,
      sky(b, L) { hamlet(b, L, L.gy - 46, true); b.r(0, L.gy - 46, L.W, 60, '#8fa2d0'); },
      air(g, L, t) { const d = L.tall ? 24 : 78, y = L.gy - (L.tall ? 84 : 68); fireworks(g, t, [[L.cx - d - 6, y, '#ff8a6a', 0], [L.cx + d + 4, y + 2, '#8ae0ff', 0.4], [L.cx - d + 8, y + 6, '#ffd65a', 0.62], [L.cx + d - 8, y - 4, '#ff9ad0', 0.85]], 17); },
      back(b, L) { cosy(b, L, { wall: '#e2a878', base: '#8a3a30', strings: false }); const { cx, gy } = L, y = Math.max(4, gy - 98), w = L.tall ? 15 : 24; b.r(cx - w, y, w * 2, 34, LINE).r(cx - w + 1, y + 1, w * 2 - 2, 32, GOLD).r(cx - w + 3, y + 3, w * 2 - 6, 28, RED); glyph(b, 'fu', cx - 11, y + 6, '#ffe08a', 2); },
      live(g, L, t) { if (!L.tall) for (const s of [-1, 1]) lantern(g, L.cx + s * 44, 6, 6, t, 2, s); },
      front(b, L) { spread(b, L, 190, '#d8403a', [[dish('chicken'), -70, -1], [dish('shrimp'), 48, -2], [dish('dumpling'), -45, 2], [winepot(), 76, -1], [dish('fish'), 0, 3], [dish('meat'), -23, 6], [dish('greens'), 24, 6]]); },
      over(g, L, t) { steam(g, L.cx - 70, L.gy - 9, t, 2); steam(g, L.cx + 48, L.gy - 9, t + 4, 2); },
      lights: (L) => [-1, 1].map((s) => ({ x: L.cx + s * 44, y: 26, r: 110, k: 0.98 })).concat({ x: L.cx, y: L.gy - 6, r: 130, k: 0.9, dark: 1 }),
    },
    'fest_eve:vigil': {
      far: 40, look: 'snow', only: 'night', clear: true, dry: true,
      sky(b, L) { ridge(b, L.hz + 4, 22, '#25305e', 2.4, L.H); },
      air(g, L, t) { const { cx, hz, W } = L, d = Math.min(74, W * 0.36); fireworks(g, t, [[cx - d, hz * 0.52, '#ff7a6a', 0], [cx + d, hz * 0.44, '#7ad8ff', 0.36], [cx + 8, hz * 0.34, '#ffd65a', 0.62], [cx - d * 0.5, hz * 0.3, '#c89aff', 0.86], [cx + d * 0.55, hz * 0.66, '#9af08a', 0.18]], 25); },
      back(b, L) {
        const { W, H, gy, cx } = L; hamlet(b, L, gy - 30, true); b.r(0, gy - 30, W, H, '#eaf1fb'); for (let i = 0; i < W / 4; i++) b.r(hash2(i, 5) * W, gy - 28 + hash2(i, 6) * 20, 7, 1, '#cfdcf0');
        boards(b, gy - 9, ['#c08a5a', '#a06c42', '#74492e']); b.r(0, gy - 10, W, 2, '#e0b07c'); for (let x = 6; x < W; x += 26) b.r(x, gy - 27, 3, 18, '#8a5230').r(x, gy - 27, 1, 18, '#b57d48'); b.r(0, gy - 28, W, 4, '#a8683c').r(0, gy - 28, W, 1, '#d7a468'); for (let x = 0; x < W; x++) b.r(x, gy - 30 + Math.round(Math.sin(x * 0.2)), 1, 3, '#ffffff');
        for (const x of [cx - 90, cx + 82]) b.r(x - 1, 0, 10, gy - 6, LINE).r(x, 0, 8, gy - 6, '#a03a30').r(x, 0, 2, gy - 6, '#d0604a');
      },
      front(b, L) { const { W } = L; eave(b, 0, W, -8, 14, 'grey', true); set(b, firepan(), L.cx + Math.min(66, W * 0.38), L.gy + 5); },
      over(g, L, t) { const d = L.tall ? 36 : 62; for (const s of [-1, 1]) lantern(g, L.cx + s * d, 9, 4, t, 2, s); licks(g, L.cx + Math.min(66, L.W * 0.38), L.gy - 9, t); embers(g, L.cx + Math.min(66, L.W * 0.38), L.gy - 16, t); },
      lights: (L) => { const d = L.tall ? 36 : 62; return [-1, 1].map((s) => ({ x: L.cx + s * d, y: 26, r: 66, k: 0.94 })).concat({ x: L.cx + Math.min(66, L.W * 0.38), y: L.gy - 8, r: 84, k: 1 }, { x: L.cx, y: L.gy - 14, r: 96, k: 0.8, dark: 1 }); },
    },

    // ==================== 新年 ====================
    'fest_newyear:snow': {
      far: 34, look: 'snow', dx: -22,
      sky(b, L) { ridge(b, L.hz, 26, C.mix(L.cols[3], '#8fa8cc', 0.5), 1.7, L.H); },
      back(b, L) {
        const { W, gy, cx } = L; hamlet(b, L, gy - 24, true); turf(b, L, gy - 26, 'snow');
        each([[-104, 0], [112, 1], [92, 2]], (dx, v) => set(b, tree(v, 'snow'), cx + dx + 22, gy - 8));
        for (const [x, k] of [[cx - 20, 40], [cx + 60, 60]]) for (let i = 0; i < k; i++) b.p(Math.round(x + (hash2(i, 3) - 0.5) * 70), Math.round(gy + 4 + hash2(i, 4) * 22), '#b8cae6');
        set(b, snowman(0), cx + 56, gy + 4); set(b, snowman(1), cx + 92, gy + 8);
        set(b, prop('snowshovel', 9, 26, (q) => q.r(4, 0, 2, 17, WOODL).r(4, 0, 1, 17, '#f0d0a0').r(1, 16, 8, 9, '#7a8aa8').r(1, 16, 8, 1, '#c0d0e4').r(1, 24, 8, 1, '#ffffff')), cx - Math.min(60, W * 0.34), gy + 5);
      },
      front(b, L) { const { W, H } = L; for (let x = 0; x < W; x++) { const y = Math.round(H - 9 + Math.sin(x * 0.06) * 4); b.r(x, y, 1, 12, '#ffffff').r(x, y + 4, 1, 12, '#dfe9f7'); } bough(b, -4, 6, 1, Math.min(70, W * 0.36), 16, 'plum', 9, 5); },
      over(g, L, t) { if (!L.wet) for (let i = 0; i < 30; i++) { g.fillStyle = '#ffffff'; g.fillRect(Math.round(wrap(hash2(i, 62) * L.W + Math.sin(t * 0.8 + i) * 5, L.W)), Math.round(wrap(hash2(i, 63) * L.H + t * 11 * (0.6 + hash2(i, 61)), L.H)), hash2(i, 61) > 0.7 ? 2 : 1, hash2(i, 61) > 0.7 ? 2 : 1); } },
      lights: (L) => [{ x: L.cx + 20, y: L.gy - 18, r: 104, k: 0.7, dark: 1 }],
    },
    'fest_newyear:coin': {
      far: 44, look: 'snow', inside: true,
      sky(b, L) { hamlet(b, L, L.gy - 46, true); b.r(0, L.gy - 46, L.W, 60, L.night ? '#8fa2d0' : '#eef4fc'); },
      back(b, L) {
        const { gy, cx } = L; cosy(b, L, { wall: '#f0d8b4', base: '#a8603c', strings: false });
        const w = wide(L, 172), x = Math.round(cx - w / 2);
        b.r(x - 1, gy - 50, w + 2, 48, LINE).r(x, gy - 49, w, 46, '#8a4a30').r(x, gy - 49, w, 2, '#c07a4c'); for (let i = 6; i < w - 10; i += 20) b.r(x + i, gy - 45, 15, 8, '#6f3826').r(x + i + 5, gy - 43, 5, 4, GOLD);
        b.r(x + 3, gy - 36, w - 6, 24, '#d83c38').r(x + 3, gy - 36, w - 6, 3, '#f4705a').r(x + 3, gy - 15, w - 6, 3, '#a82a2c'); for (let i = 0; i < w / 16 - 1; i++) { const px = x + 13 + i * 16, py = gy - 28 + (i % 2) * 8; b.r(px - 2, py, 5, 1, GOLD).r(px, py - 2, 1, 5, GOLD).p(px, py, '#fff2b0'); }
        for (const s of [-1, 1]) { const px = cx + s * Math.min(60, w * 0.36); b.ell(px, gy - 38, 17, 7, LINE).ell(px, gy - 38, 16, 6, '#fbf4e8').ell(px - 2, gy - 40, 12, 3, '#ffffff').r(px - 14, gy - 39, 3, 3, '#e2483a').r(px + 12, gy - 39, 3, 3, '#e2483a'); set(b, packet(), px + 6 * s, gy - 34); }
        b.r(x, gy - 12, w, 9, '#a8603c').r(x, gy - 12, w, 1, '#d89a68');
      },
      live(g, L, t) { if (!L.tall) lantern(g, L.cx, 5, 8, t, 2, 1); },
      group(g, L, q, t) { const small = part('smallpacket', () => { const b = Px.brush(6, 7); b.r(0, 0, 6, 7, '#d8322c').r(0, 0, 6, 1, '#ff7a5a').r(0, 2, 6, 1, GOLD).r(2, 3, 2, 2, GOLD); return b.c; }); stand(g, figure(q.her, 'right', { r: 'give', hold: [small, 12, 12], key: 'pk' }), L.cx - 20, L.gy, { t, tone: q.tone, seed: 1, dir: 'right', mood: 'joy' }); const c = figure(q.him || q.shape, 'left', { r: 'reach' }); if (q.him) stand(g, c, L.cx + 21, L.gy, { t, tone: q.tone, seed: 2, dir: 'left' }); else hollow(g, c, L.cx + 21, L.gy, q.night, t); },
      front(b, L) { set(b, coins(), L.cx - Math.min(74, L.W * 0.36), L.H - 4); set(b, prop('sweetbox', 23, 12, (q) => { q.r(0, 3, 23, 8, '#a02a2c').r(0, 3, 23, 1, '#e8604a').r(0, 10, 23, 1, '#6a1a20'); each([[2, '#ffd65a'], [7, '#ff9ab0'], [12, '#a8dc6a'], [17, '#fff0c8']], (x, c) => q.r(x, 1, 4, 3, c).r(x, 1, 4, 1, C.lit(c, 0.5))); q.r(9, 6, 5, 3, GOLD); }), L.cx + Math.min(74, L.W * 0.36), L.H - 4); },
      lights: (L) => [{ x: L.cx, y: 28, r: 140, k: 0.98 }, { x: L.cx, y: L.gy - 10, r: 120, k: 0.88, dark: 1 }],
    },
    'fest_newyear:lion': {
      far: 34, look: 'snow', dx: -40,
      sky(b, L) { ridge(b, L.hz, 20, C.mix(L.cols[3], '#8a94b8', 0.5), 1.7, L.H); },
      back(b, L) { street(b, Object.assign({}, L, { cx: L.cx + 34 })); crowd(b, L, L.gy - 15, Math.round(L.W / 19)); },
      live(g, L, t) {
        garland(g, -4, L.W + 4, 6, Math.round(L.W / 26), 11, t, 1);
        const up = Math.abs(Math.sin(t * 3.2)) * 7, X0 = L.cx + 78; g.fillStyle = 'rgba(30,18,44,.26)'; g.fillRect(X0 - 48, L.gy + 6, 104, 4);
        set(g, K.tint(lion(Math.floor(t * 3.2 / Math.PI * 2) % 2), L.tone), X0, L.gy + 9 - Math.round(up));
        const dy = Math.floor(t * 6.4) % 2; set(g, K.tint(drum(), L.tone), L.cx - 58, L.gy + 9);
        g.fillStyle = shade('#e8c48c', L.tone); for (const s of [-1, 1]) { const k = (dy ? s : -s) > 0 ? 9 : 1; for (let i = 0; i < 15; i++) g.fillRect(Math.round(L.cx - 58 + s * (4 + i * 0.6)), L.gy - 23 - i + (k > 4 ? 3 : -3), 2, 1); }
      },
      over(g, L, t) { confetti(g, L, t, 46); },
      lights: (L) => strung(-4, L.W + 4, 6, Math.round(L.W / 26), 11).map((p) => ({ x: p.x, y: p.y + 8, r: 40, k: 0.9 })).concat({ x: L.cx + 34, y: L.gy - 18, r: 130, k: 0.84, dark: 1 }),
    },

    // ==================== 元宵 ====================
    'fest_lantern:walk': {
      far: 46, only: 'night', dry: true, clear: true, look: 'snow',
      sky(b, L) { moon(b, Math.round(L.cx), Math.round(L.hz * 0.34), 13); water(b, L.hz, L.H, SEA.night); },
      air(g, L, t) { shine(g, L.cx, L.hz + 2, L.gy, 12, t, '#ffeeb8'); glints(g, L.W, L.hz, L.gy, t, '#8fa6e8', 18); for (let i = 0; i < 9; i++) g.drawImage(X.float(Math.floor(t * 5 + i) % 6 === 0), Math.round(wrap(hash2(i, 3) * L.W + t * 2, L.W + 20) - 10), Math.round(L.hz + 7 + hash2(i, 4) * 16)); },
      back(b, L) {
        const { W, H, gy, cx } = L; const top = (x) => Math.round(gy - 12 + Math.pow((x - cx) / 120, 2) * 22);
        hamlet(b, L, L.hz + 1, false);
        for (let x = 0; x < W; x++) { const y = top(x); b.r(x, y, 1, H - y, '#b08a62').r(x, y, 1, 2, '#e8c494').r(x, y + 2, 1, 1, '#7a5638'); if (x % 9 === 0) b.r(x, y + 3, 1, H, '#8f6a48'); }
        for (let y = gy + 3, k = 0; y < H; y += 7, k++) for (let x = 0; x < W; x++) if ((x + k * 5) % 40 < 39) b.p(x, y + Math.round(Math.pow((x - cx) / 120, 2) * 22), '#946e4a');
        for (let x = 0; x < W; x++) { const y = top(x) - 14; b.r(x, y, 1, 3, '#d0503e').r(x, y, 1, 1, '#f08a6a').r(x, y + 7, 1, 2, '#b03c32'); if (x % 24 === 0) b.r(x - 2, y - 4, 5, 20, '#d0503e').r(x - 2, y - 4, 1, 20, '#f08a6a').r(x - 3, y - 6, 7, 3, GOLD); }
      },
      live(g, L, t) { garland(g, -4, L.W + 4, Math.max(2, L.gy - 104), Math.round(L.W / 24), 17, t, 1); },
      group(g, L, q, t) {
        const w = Math.sin(t * 1.8) > 0 ? 'out' : 'low', a = figure(q.her, 'down', { r: w, l: 'point' }), c = figure(q.him || q.shape, 'down', { l: w, r: 'point', busy: true });
        if (q.him) stand(g, c, L.cx + 18, L.gy, { t, tone: q.tone, seed: 2 }); else hollow(g, c, L.cx + 18, L.gy, true, t);
        stand(g, a, L.cx - 18, L.gy, { t, tone: q.tone, seed: 1, mood: t % 6 > 4.4 ? 'joy' : 'open' });
        handlamp(g, L.cx - 40, L.gy - 26, t, 'rabbit'); if (q.him) handlamp(g, L.cx + 40, L.gy - 26, t + 1, 'round');
      },
      lights: (L) => [{ x: L.cx - 40, y: L.gy - 12, r: 60, k: 0.98 }, { x: L.cx + 40, y: L.gy - 12, r: 60, k: 0.98 }, { x: L.cx, y: L.gy - 8, r: 90, k: 0.84, dark: 1 }].concat(strung(-4, L.W + 4, Math.max(2, L.gy - 104), Math.round(L.W / 24), 17).map((p) => ({ x: p.x, y: p.y + 8, r: 34, k: 0.9 }))),
    },
    'fest_lantern:tangyuan': {
      far: 34, foot: 0.76, only: 'night', dry: true, clear: true, look: 'snow',
      sky(b, L) { moon(b, L.cx, Math.round(Math.max(20, L.gy - 100)), 11); },
      back(b, L) { street(b, L); crowd(b, L, L.gy - 14, Math.round(L.W / 21)); },
      live(g, L, t) { garland(g, -4, L.W + 4, 2, Math.round(L.W / 22), 15, t, 1); if (!L.tall) for (const s of [-1, 1]) lantern(g, L.cx + s * 58, L.gy - 78, 8, t, 2, s); },
      front(b, L) { spread(b, L, 158, '', [[tangyuan(), -56, 0], [bowl('#fff6ec', 6), -18, 3], [bowl('#fff6ec', 6), 18, 3], [dish('fruit'), 50, 1], [prop('sugarbowl', 11, 8, (q) => q.r(1, 3, 9, 5, '#6f9ed0').r(1, 3, 9, 1, '#b8d8f0').ell(5.5, 2.6, 4.4, 2, '#ffffff').r(8, 0, 1, 3, '#c8bfae')), 76, 1]]); },
      over(g, L, t) { steam(g, L.cx - 56, L.gy - 13, t, 4); steam(g, L.cx - 18, L.gy - 3, t + 3, 1); steam(g, L.cx + 18, L.gy - 3, t + 6, 1); },
      lights: (L) => [-1, 1].map((s) => ({ x: L.cx + s * 58, y: L.gy - 56, r: 78, k: 0.98 })).concat({ x: L.cx, y: L.gy, r: 110, k: 0.88, dark: 1 }, strung(-4, L.W + 4, 2, Math.round(L.W / 22), 15).map((p) => ({ x: p.x, y: p.y + 8, r: 34, k: 0.9 }))),
    },
    'fest_lantern:rabbit': {
      far: 44, foot: 0.76, look: 'snow', inside: true, only: 'night',
      sky(b, L) { hamlet(b, L, L.gy - 46, true); b.r(0, L.gy - 46, L.W, 60, '#8fa2d0'); },
      back(b, L) { cosy(b, L, { wall: '#d8b890', base: '#7a4c38', strings: false }); b.r(0, 11, L.W, 1, '#c9a45a'); },
      live(g, L, t) { const ids = ['fish', 'star', 'lotus', 'round', 'star', 'fish'], xs = L.tall ? [-32, 0, 32] : [-104, -44, -14, 16, 46, 104]; xs.forEach((dx, i) => { const sw = Math.sin(t * 1.1 + i * 1.7) * 2; g.fillStyle = '#6a4a34'; g.fillRect(Math.round(L.cx + dx), 11, 1, 5 + (i % 2) * 4); g.drawImage(lampOf(ids[i]), Math.round(L.cx + dx + sw - lampOf(ids[i]).width / 2), 14 + (i % 2) * 4); }); },
      front(b, L) { spread(b, L, 164, '', [[prop('bamboostrips', 24, 9, (q) => { for (let i = 0; i < 6; i++) q.r(i, 1 + i, 20, 1, i % 2 ? '#d8cc7a' : '#b0a04c'); q.r(9, 0, 3, 8, RED); }), 6, 4], [prop('scissors', 13, 8, (q) => q.ell(2.5, 2, 2.2, 1.8, RED).ell(2.5, 6, 2.2, 1.8, RED).p(2, 2, '#c99058').p(2, 6, '#c99058').r(4, 3, 8, 1, '#c8ccd8').r(4, 5, 8, 1, '#9aa0b4').r(5, 4, 3, 1, '#6a7088')), -24, 4], [prop('paperroll', 17, 8, (q) => q.r(1, 1, 15, 6, '#fff4f0').r(1, 1, 15, 1, '#ffffff').r(1, 6, 15, 1, '#d8c8c0').ell(1.5, 4, 1.4, 3, '#e8dcd4').r(6, 2, 4, 3, '#ffb0b8')), 38, 3], [bowl('#f4ecd8', 5), 62, 2]]); },
      over(g, L, t) { const c = rabbitlamp(), x = L.cx - Math.min(62, L.W * 0.34), y = L.gy + 14; set(g, c, x, y); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.26 + 0.04 * Math.sin(t * 6); g.drawImage(K.glow.warm(30), x - 30, y - 42); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
      lights: (L) => (L.tall ? [-32, 0, 32] : [-104, -44, 16, 104]).map((dx) => ({ x: L.cx + dx, y: 26, r: 76, k: 0.94 })).concat({ x: L.cx - 30, y: L.gy - 6, r: 104, k: 0.98, a: 0.2 }),
    },

    // ==================== 清明 ====================
    'fest_qingming:willow': {
      far: 30, look: 'spring', clear: true,
      back(b, L) { const f = doorway(b, L, { door: '#8a5a3a', wall: '#f0e8da' }); for (const s of [-1, 1]) sprig(b, s < 0 ? f.x - 3 : f.x + f.w + 3, f.y + 8, s, 'willow'); for (let i = 0; i < 5; i++) sprig(b, f.x + 6 + i * 13, f.y - 5, i % 2 ? 1 : -1, 'willow', 10); for (const s of [-1, 1]) set(b, pot('spring'), L.cx + s * Math.min(84, L.W * 0.52), L.gy + 4); },
      group: (g, L, q, t) => paste(g, L, q, t, [part('willowtwig', () => { const b = Px.brush(9, 9); for (let i = 0; i < 9; i++) b.p(i, 8 - i, '#7a5a3a').r(i, 6 - i, 2, 1, i % 2 ? '#8ed05a' : '#5fa244').p(i + 1, 9 - i, '#8ed05a'); return b.c; }), 11, 3, 1, 0, 'willow']),
      over(g, L, t) { const { W } = L; willow(g, t, -4, W * 0.24, 0, 13, L.gy * 0.72, 'spring', L.tone); willow(g, t + 2, W * 0.78, W + 6, 0, 13, L.gy * 0.78, 'spring', L.tone); swallows(g, L, t); },
      lights: (L) => [{ x: L.cx, y: L.gy - 24, r: 92, k: 0.7, dark: 1 }],
    },
    'fest_qingming:picnic': {
      far: 30, look: 'spring', fall: 'petal',
      sky(b, L) { ridge(b, L.hz - 2, 26, C.mix(L.cols[3], '#6fa0a8', 0.45), 1.2, L.H); ridge(b, L.hz + 4, 16, C.mix(L.cols[3], '#6fae78', 0.6), 4.2, L.H); },
      air(g, L, t) { const { cx } = L, d = 34; kite(g, cx + d + Math.sin(t * 0.5) * 6, 20 + Math.sin(t * 0.8) * 4, 'swallow', t, L.tone); kite(g, cx - d * 0.9 + Math.sin(t * 0.4 + 2) * 7, 26 + Math.sin(t * 0.7 + 1) * 4, 'fish', t + 2, L.tone); },
      back(b, L) {
        const { W, gy, cx } = L; turf(b, L, gy - 25, 'spring');
        for (let i = 0; i < W / 3; i++) { const x = hash2(i, 41) * W, y = gy - 21 + Math.pow(hash2(i, 42), 1.4) * 18; b.r(x, y, 2, 1, ['#ffe04a', '#ffffff', '#ff9ab8'][i % 3]); }
        each([[-98, 1], [94, 1], [-62, 0]], (dx, v) => set(b, tree(v, 'spring'), cx + dx, gy - 12 - (v ? 0 : 6)));
        for (let y = gy - 2; y < gy + (L.tall ? 32 : 21); y++) { const w = 62 + (y - gy) * 1.2; for (let x = -Math.floor(w); x < w; x++) { const u = Math.floor((x / w) * 6 + 6), v = Math.floor((y - gy + 2) / 4); b.p(cx + x, y, (u + v) % 2 ? '#f4f0e4' : '#e8705a'); } }
      },
      front(b, L) { const { cx } = L, d = L.tall ? 26 : 44, gy = L.gy + (L.tall ? 12 : 0); set(b, dish('cakes'), cx - d, gy + 17); set(b, prop('foodbox', 19, 17, (q) => { q.r(1, 5, 17, 12, '#a8432f').r(1, 5, 17, 1, '#e88a6a').r(1, 9, 17, 1, '#6a2428').r(1, 13, 17, 1, '#6a2428').r(3, 0, 1, 6, WOODD).r(15, 0, 1, 6, WOODD).r(3, 0, 13, 1, WOOD).r(8, 6, 3, 2, GOLD); }), cx + d, gy + 19); set(b, winepot(), cx + 4, gy + 21); set(b, dish('fruit'), cx - 6, gy + 26); for (let i = 0; i < L.W / 6; i++) { const x = i * 6 + hash2(i, 3) * 4, h = 4 + hash2(i, 4) * 7; if (Math.abs(x - cx) < 58) continue; for (let k = 0; k < h; k++) b.p(Math.round(x + (i % 2 ? 1 : -1) * k * 0.3), L.H - k, i % 3 ? '#4f9a40' : '#8cc858'); if (i % 3 === 0) b.r(x - 1, L.H - h - 2, 3, 3, ['#ffe04a', '#ff9ab8', '#ffffff'][i % 9 / 3]).p(x, L.H - h - 1, '#e8a03a'); } },
      over(g, L, t) { each([[-54, -28, '#ffffff', 0], [50, -18, '#ffe04a', 2]], (dx, dy, c, k) => { const x = Math.round(L.cx + dx + Math.sin(t * 0.7 + k) * 13), y = Math.round(L.gy + dy + Math.sin(t * 1.9 + k) * 6), w = Math.floor(t * 9 + k) % 2 ? 3 : 1; g.fillStyle = shade(c, L.tone); g.fillRect(x - w, y - 1, w, 3); g.fillRect(x + 1, y - 1, w, 3); g.fillStyle = '#4a3040'; g.fillRect(x, y - 1, 1, 3); }); },
      lights: (L) => [{ x: L.cx, y: L.gy - 18, r: 100, k: 0.7, dark: 1 }],
    },
    'fest_qingming:swing': {
      far: 30, look: 'spring', fall: 'petal',
      sky(b, L) { ridge(b, L.hz - 2, 26, C.mix(L.cols[3], '#6fa0a8', 0.45), 2.8, L.H); ridge(b, L.hz + 4, 16, C.mix(L.cols[3], '#6fae78', 0.6), 5.2, L.H); },
      back(b, L) {
        const { H, gy, cx } = L; turf(b, L, gy - 23, 'spring'); road(b, cx, gy - 24, H + 2, 12, 90, ['#f0dca8', '#dcc084', '#b89a5c'], 60);
        each([[-108, 0], [104, 1]], (dx, v) => set(b, tree(v, 'spring'), cx + dx, gy - 10));
        for (const s of [-1, 1]) for (let i = 0; i < gy + 4; i++) { const x = cx + s * (52 + i * 0.05); b.r(x - 4, i, 9, 1, '#8f6442').r(x - 4, i, 2, 1, '#b88a5c').r(x + 3, i, 2, 1, '#5e3d2c'); }
        b.r(cx - 62, 10, 124, 8, '#8f6442').r(cx - 62, 10, 124, 2, '#b88a5c').r(cx - 62, 17, 124, 1, '#5e3d2c'); for (const s of [-1, 1]) b.r(cx + s * 30 - 3, 9, 7, 10, '#e6cf9a').r(cx + s * 30 - 3, 12, 7, 1, '#b8975a').r(cx + s * 30 - 3, 15, 7, 1, '#b8975a');
      },
      live(g, L, t) { if (L.pose !== 'side') swing(g, L, Math.sin(t * 1.3) * 5, null, t); },
      group(g, L, q, t) { swing(g, L, Math.sin(t * 1.7) * 15, q, t); },
      front(b, L) { canopy(b, L, 'spring', 22, 7); },
      over(g, L, t) { swallows(g, L, t); },
      lights: (L) => [{ x: L.cx, y: L.gy - 24, r: 90, k: 0.7, dark: 1 }],
    },

    // ==================== 端午 ====================
    'fest_dragon:zongzi': {
      far: 44, foot: 0.76, look: 'summer',
      sky(b, L) { ridge(b, L.hz, 22, C.mix(L.cols[3], '#5f98a0', 0.45), 1.2, L.H); water(b, L.hz, L.H, SEA[L.phase]); },
      air(g, L, t) { glints(g, L.W, L.hz, L.gy, t, '#ffffff', 16); dragonboat(g, L, L.hz + 12, t, 0.5); },
      back(b, L) { const { W, gy } = L; boards(b, gy - 10, ['#d8a068', '#bd8248', '#94602f']); b.r(0, gy - 11, W, 2, '#e8bc84'); pavilion(b, L); },
      live(g, L, t) { const xs = L.tall ? [-34, 34] : [-74, -43, 43, 74]; xs.forEach((dx, i) => { const sw = Math.sin(t * 1.1 + i) * 1.6; g.fillStyle = '#d8cc8a'; for (let j = 0; j < 8; j++) g.fillRect(Math.round(L.cx + dx + sw * j / 8), 16 + j, 1, 1); const c = K.tint(zongzis(), L.tone); g.drawImage(c, Math.round(L.cx + dx + sw - c.width / 2), 22); }); },
      front(b, L) { spread(b, L, 176, '', [[prop('leafpile', 25, 10, (q) => { for (let i = 0; i < 6; i++) q.r(i, 1 + i, 20 - (i % 2) * 3, 2, ['#4d9a44', '#6fb450', '#3f8544'][i % 3]).r(i + 2, 1 + i, 14, 1, '#a8dc6a'); }), -26, 2], [ricebasin(), -66, 1], [dish('zongzi'), 12, 4], [bowl('#8a2a34', 6), 42, 2], [prop('threadreel', 11, 10, (q) => { q.r(1, 1, 9, 2, WOOD).r(1, 8, 9, 2, WOOD); each([[0, '#e2483a'], [1, '#ffd65a'], [2, '#4f9ad8'], [3, '#6fb450'], [4, '#ffffff']], (i, c) => q.r(3, 3 + i, 5, 1, c)); }), 66, 0]]); },
      lights: (L) => [{ x: L.cx, y: L.gy - 18, r: 110, k: 0.76, dark: 1 }],
    },
    'fest_dragon:thread': {
      far: 42, look: 'summer', only: 'day',
      sky(b, L) { ridge(b, L.hz, 24, C.mix(L.cols[3], '#5f98a0', 0.45), 3.2, L.H); ridge(b, L.hz + 1, 11, C.mix(L.cols[3], '#5fa878', 0.6), 6.1, L.hz + 2); water(b, L.hz, L.H, SEA[L.phase]); },
      air(g, L, t) { glints(g, L.W, L.hz, L.gy, t, '#ffffff', 26); dragonboat(g, L, L.hz + 9, t, 0); dragonboat(g, L, L.hz + 22, t + 3.4, 1); },
      back(b, L) { const { W, gy } = L; for (let x = 0; x < W; x++) { const y = Math.round(gy - 9 + Math.sin(x * 0.04) * 3); b.r(x, y - 2, 1, 3, '#f8f0d0'); } turf(b, L, gy - 8, 'summer'); for (const s of [-1, 1]) banner(b, L.cx + s * Math.min(80, W * 0.44), gy - 1, s); },
      group(g, L, q, t) {
        const a = figure(q.her, 'down', { r: 'out', l: 'lift' }), c = figure(q.him || q.shape, 'down', { l: 'out', r: 'lift' }), { cx, gy } = L;
        if (q.him) stand(g, c, cx + 22, gy, { t, tone: q.tone, seed: 2, mood: t % 6 > 4 ? 'left' : 'open' }); else hollow(g, c, cx + 22, gy, q.night, t);
        stand(g, a, cx - 22, gy, { t, tone: q.tone, seed: 1, mood: 'joy' });
        ['#e2483a', '#ffd65a', '#4f9ad8', '#5fb450', '#ffffff'].forEach((col, i) => { g.fillStyle = shade(col, q.tone); for (let x = -9; x <= 9; x++) g.fillRect(cx + x, Math.round(gy - 11 + i + Math.sin((x + 9) / 18 * 3.14) * (2 + Math.sin(t * 2 + i) * 1.4)), 1, 1); });
      },
      over(g, L, t) { reeds(g, -3, L.H + 5, 1, L.W > 150 ? 9 : 4, 46, t, L.tone); reeds(g, L.W + 2, L.H + 5, -1, L.W > 150 ? 9 : 4, 50, t + 2, L.tone); confetti(g, L, t * 0.6, 12); },
      lights: () => [],
    },
    'fest_dragon:herb': {
      far: 30, look: 'summer', clear: true,
      back(b, L) { const f = doorway(b, L, { door: '#4f7a68', wall: '#f2ecdc' }); for (const s of [-1, 1]) { const x = s < 0 ? f.x - 14 : f.x + f.w + 14; herbs(b, x, f.y + 4); } b.r(f.x + 8, f.y - 6, f.w - 16, 3, '#e2483a'); each([[14, '#e2483a'], [26, '#ffd65a'], [38, '#4f9ad8'], [50, '#a86ac8']], (dx, c) => b.r(f.x + dx, f.y - 3, 1, 6, '#fff0c8').ell(f.x + dx, f.y + 6, 3.4, 3.4, LINE).ell(f.x + dx, f.y + 6, 2.6, 2.6, c).p(f.x + dx - 1, f.y + 5, '#fff6e0').r(f.x + dx, f.y + 9, 1, 5, c)); for (const s of [-1, 1]) set(b, pot('summer'), L.cx + s * Math.min(86, L.W * 0.52), L.gy + 4); },
      group: (g, L, q, t) => paste(g, L, q, t, [part('herbtwig', () => { const b = Px.brush(8, 13); b.r(3, 2, 1, 11, '#5a7a4a').r(5, 0, 1, 12, '#3f8a4c').p(6, 0, '#7cc07a'); for (let i = 0; i < 5; i++) b.r(i % 2 ? 4 : 0, 1 + i * 2, 3, 1, i % 2 ? '#8ab88a' : '#a8d0a0'); b.r(2, 9, 5, 2, '#e2483a'); return b.c; }), 10, 0, 1, 0, 'herb']),
      front(b, L) { bough(b, -4, 4, 1, Math.min(64, L.W * 0.32), 18, 'summer', 10, 3); bough(b, L.W + 4, 8, -1, Math.min(60, L.W * 0.3), 16, 'summer', 10, 8); },
      over(g, L, t) { if (!L.wet && !L.night) each([[-70, 26, 0], [74, 38, 2]], (dx, y, k) => { const x = Math.round(L.cx + dx + Math.sin(t * 0.9 + k) * 12), Y = Math.round(y + Math.sin(t * 1.4 + k) * 5), f = Math.floor(t * 12) % 2; g.fillStyle = shade('#e2583a', L.tone); g.fillRect(x - 5, Y, 9, 1); g.fillRect(x + 3, Y - 1, 2, 2); g.fillStyle = 'rgba(230,244,255,.75)'; g.fillRect(x - 1, Y - (f ? 4 : 1), 2, f ? 4 : 1); g.fillRect(x + 1, Y - (f ? 3 : 1), 2, f ? 3 : 1); }); },
      lights: (L) => [{ x: L.cx, y: L.gy - 24, r: 92, k: 0.7, dark: 1 }],
    },

    // ==================== 七夕 ====================
    'fest_seven:star': {
      far: 24, look: 'summer', only: 'night', dry: true, clear: true,
      cols: { night: ['#070b26', '#0c1238', '#151d50', '#222e6c', '#35458a'] },
      sky(b, L) { galaxy(b, L); ridge(b, L.hz + 2, 18, '#16204c', 1.9, L.H); },
      air(g, L, t) { twinkle(g, L, t); magpies(g, L, t); const k = wrap(t * 0.16, 1); if (k < 0.12) { const u = k / 0.12, x = L.W * (0.2 + u * 0.4), y = 12 + u * 26; g.fillStyle = '#ffffff'; for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * (1 - u * 0.5); g.fillRect(Math.round(x - i * 1.6), Math.round(y - i * 0.9), 2, 1); } g.globalAlpha = 1; } },
      back(b, L) {
        const { W, H, gy, cx } = L; for (let x = 0; x < W; x++) { const y = Math.round(gy - 9 + Math.pow((x - cx) / 120, 2) * 24 + Math.sin(x * 0.1)); b.r(x, y, 1, H, '#5fa04c').r(x, y, 1, 1, '#a8dc78').r(x, y + 14, 1, H, '#4a8a40'); if (hash2(x, 3) > 0.6) { const h = 2 + hash2(x, 4) * 4; b.r(x, y - h, 1, h, '#7cc05c'); } }
        for (let i = 0; i < W / 9; i++) { const x = hash2(i, 5) * W, y = gy + 2 + Math.pow((x - cx) / 120, 2) * 24 + hash2(i, 6) * 22; b.r(x, y, 2, 2, i % 2 ? '#fff6d8' : '#c8a8ff'); }
        set(b, lampstone(), cx - Math.min(58, W * 0.4), gy + 9); set(b, dish('melon'), cx + Math.min(58, W * 0.36), gy + 14);
      },
      over(g, L, t) { fireflies(g, t, Array.from({ length: 13 }, (_, i) => [hash2(i, 41) * L.W, L.gy - 30 + hash2(i, 42) * 50])); },
      lights: (L) => [{ x: L.cx - Math.min(58, L.W * 0.4), y: L.gy, r: 72, k: 0.96 }, { x: L.cx, y: L.gy - 14, r: 88, k: 0.7, dark: 1 }],
    },
    'fest_seven:needle': {
      far: 44, foot: 0.77, look: 'summer', only: 'night', dry: true, clear: true,
      sky(b, L) { stars(b, L.hz, 24); moon(b, L.cx, L.gy - 50, 17); garden(b, L); },
      back(b, L) { courtyard(b, L); for (const s of [-1, 1]) set(b, pot('summer'), L.cx + s * Math.min(98, L.W * 0.5), L.gy - 2); },
      live(g, L, t) { if (!L.tall) for (const s of [-1, 1]) lantern(g, L.cx + s * 50, L.gy - 66, 3, t, 2, s); },
      group(g, L, q, t) { const { cx, gy } = L, a = figure(q.her, 'down', { r: 'lift', l: 'lift' }), c = figure(q.him || q.shape, 'down', { l: 'lift', r: 'lift', busy: true }); if (q.him) stand(g, c, cx + 18, gy, { t, tone: q.tone, seed: 2, mood: 'shut' }); else hollow(g, c, cx + 18, gy, true, t); stand(g, a, cx - 18, gy, { t, tone: q.tone, seed: 1, mood: 'shut' }); each(q.him ? [[-18, '#ff8ab0'], [18, '#8ad0ff']] : [[-18, '#ff8ab0']], (dx, col) => { const x = cx + dx; g.fillStyle = '#f4f8ff'; g.fillRect(x + 12, gy - 27, 1, 8); g.fillStyle = col; for (let i = -11; i <= 12; i++) g.fillRect(x + i, Math.round(gy - 16 + Math.sin((i + 11) / 23 * 3.14) * (5 + Math.sin(t * 2 + dx))), 1, 1); if (Math.sin(t * 3 + dx) > 0.3) { g.fillStyle = '#ffffff'; g.fillRect(x + 11, gy - 29, 3, 1); g.fillRect(x + 12, gy - 30, 1, 3); } }); },
      front(b, L) { spread(b, L, 138, '#6a7ac8', [[dish('melon'), -46, 1], [prop('needles', 17, 8, (q) => { q.r(0, 4, 17, 4, '#fbf4e8').r(0, 4, 17, 1, '#ffffff'); each([[1, '#e2483a'], [4, '#ffd65a'], [7, '#4f9ad8'], [10, '#5fb450'], [13, '#c88ae0']], (x, c) => q.r(x + 1, 0, 1, 5, '#e8f0fc').r(x, 5, 3, 2, c)); }), 0, 3], [dish('cakes'), 44, 1]]); },
      over(g, L, t) { fireflies(g, t, Array.from({ length: 6 }, (_, i) => [hash2(i, 41) * L.W, L.gy - 60 + hash2(i, 42) * 60])); },
      lights: (L) => [-1, 1].map((s) => ({ x: L.cx + s * 50, y: L.gy - 48, r: 64, k: 0.95 })).concat({ x: L.cx, y: L.gy - 6, r: 104, k: 0.84, dark: 1 }),
    },
    'fest_seven:grape': {
      far: 38, look: 'summer', only: 'night', dry: true, clear: true,
      sky(b, L) { galaxy(b, L); ridge(b, L.hz, 18, '#1a2650', 1.9, L.H); },
      air: (g, L, t) => twinkle(g, L, t),
      back(b, L) {
        const { W, gy, cx } = L; turf(b, L, gy - 20, 'summer'); for (let x = -3; x < W; x += 12) b.r(x, gy - 32, 8, 20, '#b08a5a').r(x, gy - 32, 1, 20, '#d8b480').r(x + 2, gy - 34, 4, 2, '#b08a5a').r(x + 7, gy - 32, 1, 20, '#7c5a38'); b.r(0, gy - 27, W, 2, '#8a6844').r(0, gy - 18, W, 2, '#8a6844');
        for (const s of [-1, 1]) { const x = cx + s * Math.min(88, W * 0.46); b.r(x - 4, 0, 9, gy - 1, LINE).r(x - 3, 0, 7, gy - 2, '#a87848').r(x - 3, 0, 2, gy - 2, '#d0a068'); for (let i = 0; i < 9; i++) clump(b, x + Math.sin(i) * 5, 12 + i * 11, 6, K.LEAF.grape, i * 3 + (s > 0 ? 40 : 0)); }
        set(b, prop('vinebench', 44, 11, (q) => q.r(0, 0, 44, 3, WOODL).r(0, 2, 44, 1, WOOD).r(4, 3, 3, 8, WOOD).r(37, 3, 3, 8, WOODD).r(7, 6, 30, 1, WOODD)), cx, gy - 5);
      },
      front(b, L) { const { W } = L; b.r(0, 5, W, 5, '#a87848').r(0, 5, W, 1, '#d0a068').r(0, 9, W, 1, '#6a4830'); for (let x = -4; x < W; x += 22) b.r(x, 0, 5, 14, '#a87848').r(x, 0, 1, 14, '#d0a068').r(x + 4, 0, 1, 14, '#6a4830'); for (let i = 0; i < W / 7; i++) clump(b, i * 7 + hash2(i, 3) * 5, 3 + hash2(i, 4) * 11, 7, K.LEAF.grape, i * 5); for (let i = 0; i < W / 20; i++) { const x = 8 + i * 20 + hash2(i, 5) * 8, y = 12 + hash2(i, 6) * 9; set(b, grapes(i % 3 === 2 ? 1 : 0), x, y + 27); } },
      live(g, L, t) { if (!L.tall) lantern(g, L.cx + 66, 10, 38, t, 2, 1); if (G.state.cat.home && L.pose !== 'cat') set(g, x2(G.CatArt('peek', 0, false, 'orange')), L.cx + Math.min(50, L.W * 0.32), L.gy - 26); },
      over(g, L, t) { fireflies(g, t, Array.from({ length: 11 }, (_, i) => [hash2(i, 41) * L.W, L.gy - 46 + hash2(i, 42) * 60])); },
      lights: (L) => [{ x: L.cx + 66, y: 60, r: 104, k: 0.98 }, { x: L.cx, y: L.gy - 14, r: 100, k: 0.82, dark: 1 }],
    },

    // ==================== 中秋 ====================
    'fest_moon:roof': {
      far: 26, foot: 0.74, look: 'autumn', only: 'night', dry: true, clear: true,
      sky(b, L) { const y = L.gy - 42, r = L.tall ? 38 : 40; b.ell(L.cx, y, r + 9, r + 9, '#232f68').ell(L.cx, y, r + 4, r + 4, '#46508c').ell(L.cx, y, r, r, '#fff0c0').ell(L.cx - 3, y - 3, r - 4, r - 4, '#fff9de').ell(L.cx + 15, y - 14, 8, 6, '#f4e2ac').ell(L.cx - 19, y - 8, 6, 5, '#f4e2ac').ell(L.cx - 24, y + 11, 4, 3, '#f4e2ac').ell(L.cx + 24, y + 6, 5, 4, '#f4e2ac').ell(L.cx + 2, y - 28, 5, 3, '#f4e2ac'); },
      air(g, L, t) { mist(g, L.W, L.gy - 36, t, '#8f9cd8', 0.16); mist(g, L.W, L.gy - 74, t + 20, '#8f9cd8', 0.1); },
      back(b, L) { const { cx, gy } = L; each([[-112, 24, 18], [-84, 30, 14], [66, 28, 15], [96, 30, 20]], (dx, w, up) => { const x = cx + dx, y = gy + 10; b.r(x, y - up, w, up + 20, '#c8b8a8').r(x + 5, y - up + 6, 5, 5, '#ffe39a').r(x + w - 10, y - up + 6, 5, 5, '#ffe39a'); for (let r = 0; r < 9; r++) b.r(Math.round(x - 4 + r * 1.2), y - up - r, Math.round(w + 8 - r * 2.4), 1, r % 3 === 2 ? '#4c5268' : '#6b7288'); }); ridgeline(b, L); },
      group(g, L, q, t) { const { cx, gy } = L, c = figure(q.him || q.shape, 'down', { l: 'low' }), a = figure(q.her, 'down', { r: 'low' }); if (q.him) stand(g, c, cx + 17, gy + 3, { t, tone: q.tone, seed: 2, sit: true, mood: t % 6 > 4 ? 'left' : 'open' }); else hollow(g, c, cx + 17, gy + 3, true, t); stand(g, a, cx - 17, gy + 3, { t, tone: q.tone, seed: 1, sit: true, mood: t % 8 > 5 ? 'shut' : 'open' }); },
      live(g, L, t) { if (G.state.cat.home && L.pose !== 'cat') set(g, x2(G.CatArt('back', 0, false, 'orange')), L.cx + Math.min(62, L.W * 0.4), L.gy - 1); },
      front(b, L) { tiles(b, L); set(b, jar(), L.cx - Math.min(56, L.W * 0.38), L.gy + 6); if (!L.tall) set(b, dish('mooncake'), L.cx + 86, L.gy + 9); },
      over(g, L, t) { K.flurry(g, L, 'osmanthus', t); },
      lights: (L) => [{ x: L.cx, y: L.gy - 30, r: 110, k: 0.74, cool: 1, dark: 1 }, { x: L.cx, y: L.gy + 6, r: Math.max(90, L.W * 0.5), k: 0.42, flat: 0.5, dark: 1 }],
    },
    'fest_moon:cake': {
      far: 44, foot: 0.77, look: 'autumn', only: 'night', dry: true, clear: true, fall: 'osmanthus',
      sky(b, L) { stars(b, L.hz, 18); moon(b, L.cx, L.gy - 52, 19); garden(b, L, K.LEAF.osmanthus); },
      back(b, L) { courtyard(b, L); set(b, pot('autumn'), L.cx + Math.min(100, L.W * 0.5), L.gy - 2); set(b, pot('autumn'), L.cx - Math.min(100, L.W * 0.5), L.gy - 2); },
      live(g, L, t) { if (!L.tall) for (const s of [-1, 1]) lantern(g, L.cx + s * 50, L.gy - 66, 3, t, 2, s); },
      front(b, L) { bough(b, L.W + 4, 2, -1, Math.min(84, L.W * 0.3), 16, 'osmanthus', 9, 6); spread(b, L, 156, '', [[prop('pomelo', 15, 14, (q) => q.ell(7.5, 8, 7, 5.8, '#c8d85a').ell(6, 6.6, 4.4, 3.4, '#e8f08a').r(7, 1, 1, 2, '#6a4a30').r(8, 0, 4, 2, '#5fa244')), -58, 1], [cup(), -32, 3], [dish('mooncake'), 0, 3], [cup(), 32, 3], [winepot(), 54, 0]]); },
      over(g, L, t) { steam(g, L.cx + 32, L.gy - 1, t, 1); },
      lights: (L) => [-1, 1].map((s) => ({ x: L.cx + s * 50, y: L.gy - 48, r: 66, k: 0.96 })).concat({ x: L.cx, y: L.gy - 4, r: 108, k: 0.84, dark: 1 }),
    },
    'fest_moon:osmanthus': {
      far: 32, look: 'autumn', fall: 'osmanthus',
      sky(b, L) { ridge(b, L.hz, 24, C.mix(L.cols[3], '#6a88a0', 0.45), 2.1, L.H); orb(b, L, L.cx - 58, Math.round(L.hz * 0.44), 12); },
      back(b, L) {
        const { W, H, gy, cx } = L, tx = cx + Math.min(70, W * 0.4); turf(b, L, gy - 24, 'autumn');
        hamlet(b, L, gy - 23, false);
        for (let y = 0; y < gy + 2; y++) { const k = y / gy, f = Math.pow(k, 9) * 13; b.r(tx - 8 - f, y, 17 + f * 2, 1, '#7a5a44').r(tx - 8 - f, y, 4, 1, '#a8846a').r(tx + 5 + f, y, 4, 1, '#54392c'); }
        for (let i = 0; i < 24; i++) b.r(tx - 6 + hash2(i, 3) * 11, 40 + hash2(i, 4) * (gy - 46), 1, 4 + i % 5, i % 2 ? '#54392c' : '#94725a');
        for (let i = 0; i < 70; i++) { const y = gy - 2 + hash2(i, 6) * (H - gy); b.r(tx - 60 + hash2(i, 5) * 116, y, 2, 1, i % 3 ? '#ffc840' : '#fff0a0'); }
        for (let y = gy + 1; y < gy + 15; y++) { const w = 27 + (y - gy) * 0.7; b.r(tx - 10 - w, y, w * 2, 1, (y - gy) % 6 < 1 ? '#7f9ad0' : '#a8c0e8'); } for (let i = 0; i < 60; i++) b.r(tx - 38 + hash2(i, 7) * 54, gy + 2 + hash2(i, 8) * 12, 2, 1, i % 3 ? '#ffc93a' : '#fff2a8');
        set(b, prop('ladder', 13, 40, (q) => { q.r(1, 0, 2, 40, WOODL).r(10, 0, 2, 40, WOOD); for (let y = 4; y < 40; y += 6) q.r(3, y, 7, 2, '#c99058').r(3, y + 1, 7, 1, WOODD); }), tx + 24, gy + 1);
      },
      front(b, L) {
        const { W, cx, gy } = L, tx = cx + Math.min(70, W * 0.4), top = gy - 72, c = ['#a8d060', '#5fa244', '#4a8a3e', '#2f6238'], blooms = [];
        for (let i = 0; i < W * Math.max(30, top) / 165; i++) { const x = hash2(i, 31) * (W + 60) - 10, y = hash2(i, 32) * (top + 6) - 8, d = Math.abs(x - tx) / 150; if (y > top - d * 34 + 6) continue; clump(b, x, y, 9 + hash2(i, 33) * 5, c, 40 + i * 3); blooms.push([x, y]); }
        for (const [x, y] of blooms) for (let j = 0; j < 5; j++) { const bx = Math.round(x + (hash2(j, x) - 0.5) * 19), by = Math.round(y + (hash2(j, y + 3) - 0.5) * 13); b.r(bx, by, 3, 2, '#ffb428').r(bx, by, 2, 1, '#ffe27a').p(bx + 1, by + 2, '#e8901e'); }
        set(b, prop('flowerbasket', 19, 13, (q) => { q.ell(9.5, 5, 8.4, 3.6, '#ffc93a'); for (let i = 0; i < 16; i++) q.p(2 + hash2(i, 1) * 15, 2 + hash2(i, 2) * 5, i % 2 ? '#fff2a8' : '#e8941e'); q.r(1, 6, 17, 6, '#c8985a').r(1, 6, 17, 1, '#e8c48c'); for (let i = 1; i < 18; i += 3) q.r(i, 8, 1, 3, '#96683a'); }), cx - Math.min(60, W * 0.34), gy + (L.tall ? 27 : 14));
      },
      lights: (L) => [{ x: L.cx, y: L.gy - 22, r: 100, k: 0.72, dark: 1 }],
    },
  });

  // ---------- 零件 ----------
  const blossom = (b, x, y, done) => { const c = done ? '#e2384e' : '#fff8f0', e = done ? '#ff9aa8' : '#c8a0a0'; b.r(x - 1, y - 2, 3, 5, e).r(x - 2, y - 1, 5, 3, e).r(x - 1, y - 1, 3, 3, c).p(x, y, '#ffd65a'); };
  /** 贴歪了的那一条春联。 */
  const tilted = (b, x, y, h) => { const c = part('tiltcouplet:' + h, () => couplet(Px.brush(14, h + 4), 2, 2, h).c); for (let r = 0; r < h + 4; r += 1) b.g.drawImage(c, 0, r, 14, 1, Math.round(x + (r / h) * 5), y + r, 14, 1); };
  /** 灶：砖砌的，灶眼里有火，锅上冒气。 */
  function hearth(b, x, y) { b.r(x - 31, y - 34, 62, 36, LINE).r(x - 30, y - 33, 60, 34, '#c08a68'); for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) b.r(x - 30 + i * 11 - (r % 2) * 5, y - 27 + r * 6, 10, 5, (i + r) % 3 ? '#b07856' : '#cc9a78'); b.r(x - 32, y - 36, 64, 5, '#d8b498').r(x - 32, y - 36, 64, 1, '#f0d8c0').r(x - 13, y - 22, 26, 23, LINE).r(x - 12, y - 21, 24, 22, '#3a2028').ell(x, y - 38, 18, 6, LINE).ell(x, y - 38, 17, 5, '#4a4654').ell(x, y - 40, 15, 3.4, '#f0e4cc').r(x - 8, y - 41, 6, 2, '#c87850').r(x + 3, y - 40, 5, 2, '#b8683e').p(x, y - 41, '#6fb450').p(x + 9, y - 40, '#6fb450'); }
  /** 火苗。 */
  function licks(g, x, y, t) { each([[-8, 7, '#ff7a2e'], [-3, 12, '#ff8a2e'], [3, 10, '#ff8a2e'], [8, 6, '#ff7a2e'], [-5, 6, '#ffc44d'], [1, 8, '#ffc44d'], [5, 5, '#ffc44d'], [0, 4, '#fff2a0']], (dx, h, c) => { const q = Math.round(h * (0.8 + 0.28 * Math.sin(t * 9 + dx * 3))); g.fillStyle = c; g.fillRect(Math.round(x + dx - 1), Math.round(y - q), 3, q); }); }
  /** 蹦上来的火星。 */
  function embers(g, x, y, t) { g.fillStyle = '#ffd27a'; for (let i = 0; i < 11; i++) { const k = wrap(t * 0.5 + hash2(i, 3), 1); g.globalAlpha = 1 - k; g.fillRect(Math.round(x + (hash2(i, 5) - 0.5) * 24 + Math.sin(i * 3 + t * 2) * 8 * k), Math.round(y - k * 40), 1, 1); } g.globalAlpha = 1; }
  /** 炭炉子：上头架着网，烤橘子、烤年糕，坐着一把壶。 */
  const brazier = () => prop('brazier', 46, 23, (b) => { b.ell(23, 15, 20, 7, '#5a4a54').ell(23, 13, 20, 6, '#8a7480').ell(23, 11, 19, 5, '#3a2430').ell(23, 11, 16, 3.6, '#e2582a').ell(21, 11, 11, 2.4, '#ff9a3c').ell(20, 11, 6, 1.4, '#ffe08a').r(8, 19, 4, 4, '#5a4a54').r(34, 19, 4, 4, '#5a4a54'); for (let x = 6; x < 41; x += 4) b.r(x, 8, 2, 1, '#8a8494'); b.r(5, 9, 36, 1, '#a8a2b0'); each([[10, 5], [17, 4], [13, 8]], (x, y) => b.ell(x + 0.5, y + 1, 3, 2.8, '#ff9a2e').ell(x - 0.4, y, 1.6, 1.4, '#ffc87a').p(x, y - 2, '#4d9a44').p(x + 2, y + 2, '#a8541a')); b.r(20, 7, 4, 2, '#fff4dc').r(20, 7, 4, 1, '#ffffff').p(22, 8, '#d8a060'); b.ell(33, 5, 6, 4, '#6a6478').ell(31, 4, 3, 2, '#a8a2b8').r(39, 3, 3, 1, '#6a6478').r(41, 1, 1, 2, '#6a6478').r(29, 0, 8, 1, '#4a4454').r(28, 0, 1, 3, '#4a4454').r(37, 0, 1, 3, '#4a4454'); });
  const firepan = () => prop('firepan', 23, 10, (b) => b.ell(11.5, 4, 11, 3.6, '#8a7480').ell(11.5, 3.4, 9, 2.4, '#3a2430').ell(11.5, 3.4, 7, 1.6, '#e2582a').r(3, 6, 17, 2, '#6a5864').r(4, 7, 2, 3, '#4a3c48').r(17, 7, 2, 3, '#4a3c48'));
  /** 雪人：0 胖的戴草帽，1 小的扎两个揪。 */
  const snowman = (v) => prop('snowman:' + v, 25, 36, (b) => {
    const k = v ? 0.82 : 1, y = v ? 7 : 0; b.ell(12.5, 27 + y * 0.2, 11 * k, 8.6 * k, '#ffffff').ell(15, 29, 8 * k, 6 * k, '#d4e2f4').ell(11, 25, 8 * k, 5 * k, '#ffffff').ell(12.5, 13 + y, 8 * k, 7.4 * k, '#ffffff').ell(14.5, 14.6 + y, 5.6 * k, 5 * k, '#dfeaf8').ell(11.6, 12 + y, 5.6 * k, 4.6 * k, '#ffffff');
    b.r(9, 11 + y, 2, 2, LINE).r(15, 11 + y, 2, 2, LINE).r(12, 13 + y, 5, 2, '#ff8a2e').r(12, 13 + y, 5, 1, '#ffb870').p(10, 16 + y, LINE).r(11, 17 + y, 3, 1, LINE).p(14, 16 + y, LINE).r(6, 19 + y * 0.8, 13, 3, v ? '#4f8fc8' : '#e2483a').r(6, 19 + y * 0.8, 13, 1, v ? '#8ac0e8' : '#ff8a6a').r(16, 21 + y * 0.8, 3, 7, v ? '#4f8fc8' : '#e2483a').r(12, 25, 1, 1, LINE).r(12, 29, 1, 1, LINE);
    if (v) b.ell(6, 8 + y - 2, 3, 3, '#ffffff').ell(19, 8 + y - 2, 3, 3, '#ffffff').r(4, 9 + y - 1, 4, 1, '#e2483a').r(17, 9 + y - 1, 4, 1, '#e2483a'); else b.r(2, 6, 21, 2, '#d8b45c').r(2, 6, 21, 1, '#f0d890').r(7, 1, 11, 5, '#e0bd62').r(7, 1, 3, 5, '#f0d890').r(7, 5, 11, 1, '#e2483a');
    b.line(1, 18 + y * 0.6, 5, 23, '#7a5638').line(24, 18 + y * 0.6, 20, 23, '#7a5638');
  });
  const coins = () => prop('coinstring', 21, 13, (b) => { each([[4, 8], [8, 7], [12, 8], [16, 7], [6, 4], [10, 3], [14, 4]], (x, y) => b.ell(x + 0.5, y + 1, 3, 2.6, '#e8b03a').ell(x, y + 0.4, 2, 1.6, '#ffe08a').p(x, y + 1, '#8a561f')); b.r(1, 10, 19, 1, RED).r(0, 9, 2, 4, RED).r(19, 9, 2, 4, RED); });
  /** 舞狮：狮头大、披着毛边，底下露着两双腿。k 是两帧里的哪一帧。 */
  const lion = (k) => prop('lion:' + k, 56, 46, (b) => {
    const R = '#e2382c', W2 = '#fff6e4', y = k ? 0 : 1;
    for (const [x, d] of [[13, k], [20, 1 - k], [38, 1 - k], [46, k]]) b.r(x, 37 - d * 2, 5, 7, '#f2a83a').r(x, 37 - d * 2, 2, 7, '#ffd27a').r(x, 35 - d * 2, 5, 2, W2).r(x - 1, 43 - d * 2, 7, 3, '#2f2536');
    b.ell(39, 27, 16, 11, '#c02a26').ell(37, 24, 14, 8, R).ell(34, 21, 9, 4, '#ff6a4a'); for (let i = 0; i < 12; i++) b.r(24 + i * 2.6, 35 + (i % 2), 2, 3, i % 2 ? W2 : GOLD); for (let i = 0; i < 6; i++) b.r(28 + i * 4, 19 + Math.abs(i - 2), 2, 14, i % 2 ? GOLD : '#ff8a5a'); b.r(53, 16, 3, 8, W2).r(51, 14, 3, 4, GOLD);
    b.ell(16, 18 + y, 15.4, 14, W2); for (let i = 0; i < 20; i++) b.ell(16 + Math.cos(i * 0.314) * 14, 18 + y + Math.sin(i * 0.314) * 12.6, 2.6, 2.6, i % 2 ? W2 : '#f0dcc0');
    b.ell(16, 17 + y, 12.4, 11, R).ell(14, 14 + y, 8, 6, '#ff6a4a').ell(16, 9 + y, 4, 3, GOLD).r(15, 4 + y, 3, 5, GOLD).ell(16.5, 3 + y, 2, 2, '#5fd0c0');
    b.ell(9, 14 + y, 4.4, 4.2, W2).ell(23, 14 + y, 4.4, 4.2, W2).ell(9.6, 14.6 + y, 2.4, 2.6, LINE).ell(22.6, 14.6 + y, 2.4, 2.6, LINE).p(8, 13 + y, '#ffffff').p(21, 13 + y, '#ffffff').r(4, 9 + y, 9, 2, '#5fb450').r(19, 9 + y, 9, 2, '#5fb450');
    b.ell(16, 19 + y, 4, 2.6, GOLD).p(14, 19 + y, LINE).p(18, 19 + y, LINE).r(6, 23 + y, 21, k ? 6 : 3, '#6a1a20').r(6, 22 + y, 21, 2, GOLD).r(9, 24 + y, 3, 2, W2).r(15, 24 + y, 3, 2, W2).r(21, 24 + y, 3, 2, W2); for (let i = 0; i < 8; i++) b.r(6 + i * 2.7, 26 + y + (k ? 3 : 0), 2, 6 + (i % 2) * 2, i % 2 ? W2 : '#f0dcc0');
    b.ell(2, 12 + y, 2.6, 3, R).ell(30, 12 + y, 2.6, 3, R);
  });
  const drum = () => prop('bigdrum', 23, 22, (b) => { b.r(2, 7, 19, 11, '#c8302e').r(2, 7, 4, 11, '#e8604a').r(17, 7, 4, 11, '#8f2226').ell(11.5, 6, 10.4, 4, '#8f5a34').ell(11.5, 5.4, 9.6, 3.4, '#fbf0d8').ell(10, 5, 5, 1.6, '#ffffff'); for (let i = 0; i < 7; i++) b.r(2 + i * 3, 10, 2, 2, GOLD).r(2 + i * 3, 16, 2, 2, GOLD); b.r(3, 18, 3, 4, WOODD).r(17, 18, 3, 4, WOODD); });

  /** 手里提的灯：一根杆子从 (x, y) 斜斜挑出去，灯挂在杆头。 */
  function handlamp(g, x, y, t, kind) { const c = kind === 'rabbit' ? rabbitlamp(true) : lampOf('round'), dx = Math.sin(t * 1.8) * 2; g.fillStyle = '#c9a45a'; g.fillRect(x - 1, y - 4, 2, 6); g.fillStyle = '#6a4a34'; g.fillRect(Math.round(x + dx * 0.5), y + 1, 1, 4); g.drawImage(c, Math.round(x + dx - c.width / 2), y + 4); }
  /** 兔子灯：白纸糊的，一只耳朵高一只低，底下四个轮子。small 是手里提的那种，没轮子。 */
  const rabbitlamp = (small) => prop('rabbitlamp:' + (small ? 1 : 0), small ? 13 : 20, small ? 11 : 16, (b) => {
    if (small) { b.ell(7, 7, 5.4, 3.6, '#fff0dc').ell(7, 7, 3.4, 2.2, '#ffd27a').ell(3, 5, 2.8, 2.6, '#fff8ee').r(2, 0, 2, 4, '#fff8ee').r(5, 1, 2, 3, '#fff8ee').p(2, 1, '#ff9ab0').p(5, 2, '#ff9ab0').p(2, 5, '#e2384e').r(11, 5, 2, 2, '#ffffff'); return; }
    b.ell(12, 9, 7.4, 4.4, '#fff0dc').ell(12, 9, 5, 2.8, '#ffdc92').ell(12, 9, 2.6, 1.6, '#fff6c8').ell(5, 7, 4, 3.6, '#fff8ee').ell(4.4, 6.4, 2.4, 2, '#ffffff').r(3, 0, 2, 5, '#fff8ee').r(6, 2, 3, 3, '#fff8ee').r(4, 1, 1, 3, '#ff9ab0').p(7, 3, '#ff9ab0').r(3, 6, 1, 2, '#e2384e').p(1, 8, '#ff9ab0').r(5, 9, 2, 1, '#ffb0b8').ell(19, 7.4, 1.4, 1.4, '#ffffff'); for (const x of [7, 15]) b.ell(x, 14, 1.8, 1.8, WOOD).p(x, 14, WOODL); b.r(5, 12, 13, 1, '#e2483a');
  });
  /** 各样花灯：鱼、五角、荷花、圆的。 */
  const lampOf = (kind) => prop('lamp:' + kind, 17, 17, (b) => {
    if (kind === 'fish') b.ell(7, 7, 6.4, 4.6, '#ff7a4a').ell(6, 6, 4.4, 2.6, '#ffc07a').r(13, 3, 3, 3, '#ff9a5a').r(13, 8, 3, 3, '#ff9a5a').r(12, 6, 2, 3, '#e2583a').r(3, 6, 2, 2, LINE).p(3, 6, '#ffffff').r(7, 5, 1, 4, '#e2583a').r(10, 5, 1, 4, '#e2583a').r(6, 12, 1, 4, GOLD).r(9, 12, 1, 5, '#e2483a');
    else if (kind === 'star') { for (let r = 0; r < 14; r++) { const w = r < 4 ? r * 0.7 : r < 7 ? 7 - (r - 4) * 1.4 + 0.6 : r < 10 ? 3.4 + (r - 7) * 0.5 : 5; if (r < 10) b.r(Math.round(8 - w), r, Math.round(w * 2) + 1, 1, r < 4 ? '#ffe27a' : '#ffd04a'); else b.r(Math.round(8 - w + (r - 10) * 0.2), r, 3, 1, '#f0b03a').r(Math.round(8 + w - 3), r, 3, 1, '#f0b03a'); } b.ell(8.5, 6.4, 2.6, 2.4, '#fff6d0').r(8, 14, 1, 3, '#e2483a'); }
    else if (kind === 'lotus') { b.ell(8.5, 7, 7.4, 4.4, '#ff8ab0').ell(8.5, 6, 3, 5.4, '#ffd0dc').ell(4, 6, 2.6, 4, '#ffb0c8').ell(13, 6, 2.6, 4, '#ffb0c8').ell(8.5, 8, 2.6, 2, '#ffe27a').r(4, 11, 9, 2, '#6fb450').r(8, 13, 1, 4, '#e2483a'); }
    else b.r(6, 0, 5, 1, WOODD).ell(8.5, 6.4, 6, 5.2, '#ff5a3a').ell(7, 5.4, 3.6, 3.4, '#ffb05a').ell(7.4, 6, 1.8, 1.8, '#fff0a0').r(5, 2, 1, 9, '#e2382c').r(11, 2, 1, 9, '#e2382c').r(6, 12, 5, 1, GOLD).r(7, 13, 1, 3, GOLD).r(9, 13, 1, 4, GOLD);
  });
  const tangyuan = () => prop('tangyuanbowl', 25, 14, (b) => { b.r(0, 4, 25, 2, '#fbf6ea').ell(12.5, 5, 12.4, 3.6, '#fffdf6').ell(12.5, 5, 10.6, 2.6, '#f0e0c0'); each([[5, 4], [9, 5], [13, 4], [17, 5], [11, 2], [15, 2], [7, 2]], (x, y) => b.ell(x + 0.6, y + 0.4, 2.3, 2, '#ffffff').p(x, y - 1, '#ffffff').p(x + 2, y + 1, '#d8ccc0')); b.ell(9.6, 5.4, 2.2, 1.8, '#ffb8c4'); for (let y = 7; y < 13; y++) { const k = Math.round(12 * Math.sqrt(1 - Math.pow((y - 5) / 9, 2))); b.r(12 - k, y, k * 2 + 1, 1, y === 9 ? '#6f9ed0' : '#f4efe2'); } b.r(8, 13, 9, 1, '#c8bfae'); });
  /** 插在门上的柳枝、艾草。 */
  function sprig(b, x, y, s, kind, len) { const l = len || 34; for (let i = 0; i < 4; i++) { const h = l * (0.6 + hash2(i, x) * 0.5); for (let k = 0; k < h; k++) { const px = Math.round(x + s * (i * 2 + Math.sin(k * 0.08 + i) * 2.4 + k * 0.12 * (i - 1))), py = Math.round(y - 6 + k); b.p(px, py, '#6f9a44'); if (k % 2) b.r(px + (k % 4 < 2 ? 1 : -2), py, 2, 1, i % 2 ? '#a8dc5e' : '#6fb44a'); } } }
  /** 门边一大把艾草和菖蒲，红绳扎着。 */
  function herbs(b, x, y) { for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.13, l = 30 + hash2(i, 3) * 12; for (let k = 0; k < l; k++) { const px = Math.round(x + Math.sin(a) * k), py = y + 42 - k; if (i % 3 === 1) b.r(px, py, 2, 1, '#3f8a4c').p(px, py, '#7cc07a'); else { b.p(px, py, '#6f8a5a'); if (k > 8 && k % 3 === 0) b.r(px + (k % 6 ? 1 : -3), py, 3, 1, i % 2 ? '#a8d0a0' : '#7fae84'); } } } b.r(x - 5, y + 34, 11, 4, '#e2483a').r(x - 5, y + 34, 11, 1, '#ff8a6a').r(x - 7, y + 38, 2, 9, '#e2483a').r(x + 5, y + 38, 2, 7, '#e2483a'); }
  /** 两只燕子剪来剪去。 */
  function swallows(g, L, t) { if (L.night || L.wet) return; for (let i = 0; i < 2; i++) { const a = t * 0.8 + i * 2.4, x = L.cx + Math.sin(a) * L.W * 0.34, y = 30 + Math.sin(a * 2 + i) * 14, d = Math.cos(a) > 0 ? 1 : -1, X0 = Math.round(x), Y = Math.round(y), f = Math.floor(t * 8 + i) % 2; g.fillStyle = shade('#2f3450', L.tone); g.fillRect(X0 - 3, Y, 7, 2); g.fillRect(X0 + d * 4, Y - 1, 2, 2); g.fillRect(X0 - d * 6, Y - 1, 3, 1); g.fillRect(X0 - d * 6, Y + 2, 3, 1); g.fillRect(X0 - 1, Y - (f ? 4 : -2), 2, 4); g.fillStyle = shade('#e2583a', L.tone); g.fillRect(X0 + d * 3, Y + 1, 2, 1); g.fillStyle = '#ffffff'; g.fillRect(X0 - 1, Y + 1, 3, 1); } }
  /** 风筝，拖着尾巴和线。 */
  function kite(g, x, y, kind, t, tone) {
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 60; i++) g.fillRect(Math.round(x + i * 0.5 * (kind === 'fish' ? 1 : -1) + Math.sin(i * 0.05) * 5), Math.round(y + 8 + i), 1, 1);
    const c = prop('kite:' + kind, 21, 15, (b) => { if (kind === 'swallow') b.r(0, 2, 21, 4, '#3a4a78').r(0, 2, 21, 1, '#6a80b8').ell(10.5, 5, 3, 5, '#3a4a78').ell(10.5, 4, 2, 2.4, '#ffffff').r(8, 9, 2, 6, '#3a4a78').r(12, 9, 2, 6, '#3a4a78').r(3, 3, 3, 2, '#e2483a').r(15, 3, 3, 2, '#e2483a').r(9, 3, 1, 1, LINE).r(11, 3, 1, 1, LINE); else b.ell(9, 6, 8, 5, '#ff8a3c').ell(7, 5, 5, 3, '#ffd27a').r(16, 1, 4, 4, '#e2483a').r(16, 7, 4, 4, '#e2483a').r(4, 5, 2, 2, LINE).r(9, 3, 1, 6, '#e2483a').r(12, 3, 1, 6, '#e2483a'); });
    g.drawImage(K.tint(c, tone), Math.round(x - c.width / 2), Math.round(y - c.height / 2)); g.fillStyle = shade('#e2483a', tone); for (let i = 0; i < 16; i++) g.fillRect(Math.round(x + Math.sin(t * 3 - i * 0.5) * (1 + i * 0.2)), Math.round(y + c.height / 2 + i), i % 5 ? 1 : 4, 1);
  }
  /** 秋千：两根绳、一块板，人坐上头。sw 是荡到哪儿了。 */
  function swing(g, L, sw, q, t) {
    const { cx, gy } = L, y0 = 18, y1 = gy - 8 - Math.round(Math.abs(sw) * 0.35), at = (k) => sw * k, rope = shade('#e6cf9a', L.tone), rope2 = shade('#a88850', L.tone);
    for (const s of [-1, 1]) for (let y = y0; y < y1; y++) { const k = (y - y0) / (y1 - y0), x = Math.round(cx + s * (30 + 4 * k) + at(k)); g.fillStyle = y % 4 < 2 ? rope : rope2; g.fillRect(x, y, 2, 1); }
    if (q) { const X0 = cx + sw, c = figure(q.him || q.shape, 'down', { r: 'up', l: 'low', busy: true }), a = figure(q.her, 'down', { l: 'up', r: 'low' }); if (q.him) stand(g, c, X0 + 16, y1 + 5, { t, tone: q.tone, seed: 2, sit: true, mood: 'open' }); else hollow(g, c, X0 + 16, y1 + 5, q.night, t); stand(g, a, X0 - 16, y1 + 5, { t, tone: q.tone, seed: 1, sit: true, mood: 'joy' }); }
    const b = K.tint(prop('swingboard', 40, 3, (r) => r.r(0, 0, 40, 3, WOODL).r(0, 0, 40, 1, '#f0d0a0').r(0, 2, 40, 1, WOOD)), L.tone); g.drawImage(b, Math.round(cx + sw - b.width / 2), y1 - 3);
    if (!q) return; g.fillStyle = shade('#3a2434', L.tone); for (const dx of [-21, -12, 11, 20]) g.fillRect(Math.round(cx + sw + dx - 2 + sw * 0.15), y1 + 6, 5, 5);      // 板底下晃着的脚
  }

  // ---------- 端午 ----------
  /** 龙舟：龙头、一溜划桨的、舵手。 */
  function dragonboat(g, L, y, t, k) {
    const c = part('dragonboat:' + k + ':' + (Math.floor(t * 4) % 2), () => { const b = Px.brush(86, 26), f = Math.floor(t * 4) % 2, col = k ? ['#3f8fb8', '#8ad0e8'] : ['#d8402e', '#ff8a5a']; for (let i = 0; i < 9; i++) { const x = 16 + i * 6; b.r(x, 8, 4, 5, ['#f0d8b0', '#e8c8a0'][i % 2]).r(x, 7, 4, 2, '#3a2a34').r(x, 9, 4, 1, k ? '#ffd65a' : '#ffffff').r(x, 12, 4, 4, k ? '#ffd65a' : '#f4f0e4'); for (let j = 0; j < 8; j++) b.p(x + 2 + (f ? j * 0.7 : -j * 0.3), 14 + j, '#8a5c38'); } b.r(71, 5, 4, 5, '#f0d8b0').r(71, 4, 4, 2, '#3a2a34').r(71, 10, 4, 6, '#ffffff').r(9, 5, 5, 4, '#e2483a').r(9, 5, 5, 1, '#fff0d8'); b.r(6, 15, 72, 5, col[0]).r(6, 15, 72, 1, col[1]).r(10, 20, 64, 1, C.dim(col[0], 0.4)); for (let i = 0; i < 14; i++) b.r(9 + i * 5, 17, 3, 2, GOLD); b.r(77, 10, 4, 8, col[0]).r(79, 5, 3, 7, GOLD); b.r(2, 8, 6, 10, col[0]).r(0, 6, 8, 5, col[0]).r(0, 6, 8, 1, col[1]).r(0, 10, 4, 1, '#fff6e0').p(3, 7, '#ffffff').p(4, 7, LINE).r(5, 2, 1, 4, GOLD).r(7, 3, 1, 4, GOLD).r(0, 11, 2, 3, '#ffffff'); return b.c; });
    const x = L.W + 20 - wrap(t * (13 + k * 4) + k * 60, L.W + 130); g.drawImage(K.tint(c, L.tone), Math.round(x), Math.round(y - 20 + Math.sin(t * 5) * 0.6)); g.fillStyle = '#ffffff'; g.globalAlpha = 0.7; for (let i = 0; i < 14; i++) g.fillRect(Math.round(x + 6 + i * 6 + Math.sin(t * 9 + i) * 2), Math.round(y + (i % 2)), 4, 1); g.globalAlpha = 1;
  }
  /** 江边的彩旗。 */
  function banner(b, x, y, s) { b.r(x - 1, y - 74, 4, 76, LINE).r(x, y - 74, 2, 76, WOODL); for (let i = 0; i < 46; i++) { const w = 17 + Math.round(Math.sin(i * 0.24) * 2); b.r(s > 0 ? x - w : x + 2, y - 72 + i, w, 1, i % 12 < 6 ? '#e2483a' : '#ffd65a').r(s > 0 ? x - w : x + 2 + w - 3, y - 72 + i, 3, 1, i % 4 < 2 ? '#fff6e0' : '#e2483a'); } b.ell(x + (s > 0 ? -8 : 11), y - 50, 6, 6, '#fff6e0').ell(x + (s > 0 ? -8 : 11), y - 50, 4, 4, '#e2483a'); }
  /** 水边的亭子：两根柱子、一道梁、一溜竹帘。 */
  function pavilion(b, L) { const { W, gy, cx } = L; for (const s of [-1, 1]) { const x = cx + s * Math.min(92, W * 0.47); b.r(x - 5, 0, 10, gy - 6, LINE).r(x - 4, 0, 8, gy - 7, '#a8432f').r(x - 4, 0, 2, gy - 7, '#d8705a').r(x - 7, gy - 10, 14, 6, '#b8b4bc').r(x - 7, gy - 10, 14, 1, '#e0dce2'); } b.r(0, gy - 26, W, 3, '#a8432f').r(0, gy - 26, W, 1, '#d8705a'); for (let x = 3; x < W; x += 9) b.r(x, gy - 23, 2, 13, '#a8432f').r(x, gy - 23, 1, 13, '#d8705a'); b.r(0, 0, W, 9, '#8a5a3a').r(0, 8, W, 2, '#5a3420'); for (let x = 0; x < W; x++) if (x % 3) b.r(x, 10, 1, 6 + (Math.floor(x / 26) % 2) * 3, x % 3 === 1 ? '#c8b86a' : '#a8984c'); b.r(0, 13, W, 1, '#7c6c38'); }
  /** 一串三只粽子，长长短短吊着。 */
  /** 一串三只粽子：尖朝上拴着，肚子上勒一道线。 */
  const zongzis = () => prop('zongzistring', 23, 25, (b) => {
    for (const [x, y] of [[5, 5], [17, 7], [11, 15]]) {
      b.line(11, 0, x, y, '#e8d8a0');
      [1, 3, 4, 6, 7, 9, 10, 9].forEach((w, r) => { const l = Math.round(x - w / 2 + 0.5); b.r(l, y + r, w, 1, '#5aa048').r(l, y + r, Math.ceil(w * 0.4), 1, '#8cc860').r(l + w - Math.floor(w * 0.3), y + r, Math.floor(w * 0.3), 1, '#3f7a3a'); });
      b.r(x - 2, y + 4, 6, 1, '#f0e0a8').p(x, y + 5, '#f0e0a8').p(x + 1, y + 3, '#f0e0a8');
    }
  });
  const ricebasin = () => prop('ricebasin', 25, 13, (b) => { b.ell(12.5, 8, 12, 4.6, WOOD).r(1, 5, 23, 4, WOOD).ell(12.5, 5, 12, 3.8, WOODL).ell(12.5, 5, 10.4, 2.8, '#ffffff').ell(11, 4.4, 6, 1.6, '#f4f0e8'); each([[6, 5], [15, 4], [18, 6], [10, 6]], (x, y) => b.r(x, y, 2, 1, '#a8323a')); b.r(17, 0, 2, 5, '#e8d0a0'); });

  // ---------- 七夕、中秋 ----------
  /** 天河：斜斜一道，密密的星。 */
  function galaxy(b, L) {
    const { W } = L, H = L.hz + 6, mid = (x) => H * 0.86 - (x / W) * H * 0.72;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {      // 一条发亮的雾，边上毛毛的，当中有几道暗缝
      const d = (y - mid(x)) / (H * 0.3) + Math.sin(x * 0.07) * 0.12, v = 1 - d * d - Math.max(0, Math.sin(x * 0.05 + y * 0.11) - 0.6) * 0.9 + ((x + y) % 2 ? 0.07 : -0.07) + (hash2(x >> 1, y >> 1) - 0.5) * 0.3;
      if (v > 0.12) b.p(x, y, v > 0.92 ? '#6670bc' : v > 0.7 ? '#4a55a4' : v > 0.42 ? '#343f8a' : '#232d6e');
    }
    for (let i = 0; i < W * 1.7; i++) { const x = hash2(i, 71) * W, y = mid(x) + (hash2(i, 72) + hash2(i, 73) + hash2(i, 74) - 1.5) * H * 0.44; if (y > 0 && y < H) b.p(x, y, ['#ffffff', '#c8d0ff', '#e0c8ff', '#ffe8c8'][i % 4]); }
    for (const [x, y] of heroes(L)) b.r(x - 1, y, 4, 2, '#ffffff').r(x, y - 1, 2, 4, '#ffffff').r(x - 4, y, 10, 1, 'rgba(200,216,255,.6)').r(x, y - 4, 1, 10, 'rgba(200,216,255,.6)');
  }
  /** 织女、牛郎，隔着天河。 */
  const heroes = (L) => [[Math.round(L.cx - Math.min(66, L.W * 0.32)), Math.round(L.hz * 0.2)], [Math.round(L.cx + Math.min(66, L.W * 0.32)), Math.round(L.hz * 0.66)]];
  function twinkle(g, L, t) { heroes(L).forEach(([x, y], i) => { const k = 0.5 + 0.5 * Math.sin(t * 2.2 + i * 2); g.globalAlpha = k; g.fillStyle = i ? '#ffe0a8' : '#c8e0ff'; g.fillRect(x - 7, y, 16, 1); g.fillRect(x, y - 7, 1, 16); g.globalAlpha = 1; }); }
  /** 喜鹊，一只挨一只，搭成一道弯弯的桥。 */
  function magpies(g, L, t) { const [a, z] = heroes(L), n = 11; for (let i = 1; i < n; i++) { const k = i / n, x = Math.round(a[0] + (z[0] - a[0]) * k), y = Math.round(a[1] + (z[1] - a[1]) * k - Math.sin(k * Math.PI) * 13 + Math.sin(t * 2 + i) * 1.2), f = Math.floor(t * 6 + i * 1.7) % 2; g.fillStyle = '#0a0c20'; g.fillRect(x - 3, y, 6, 2); g.fillRect(x + 3, y - 1, 2, 2); g.fillRect(x - 6, y + 1, 3, 1); g.fillRect(x - 1, y - (f ? 3 : -1), 2, 3); g.fillStyle = '#e8ecff'; g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x, y - (f ? 2 : -2), 1, 1); } }
  const lampstone = () => prop('grasslamp', 13, 17, (b) => b.r(5, 0, 3, 1, WOODD).r(2, 1, 9, 2, '#8f2630').r(3, 3, 7, 8, '#ff9a4a').r(4, 4, 5, 6, '#ffd88a').r(6, 5, 1, 4, '#fff6d0').r(2, 11, 9, 2, '#8f2630').r(3, 13, 1, 4, WOODD).r(9, 13, 1, 4, WOODD));
  const grapes = (v) => prop('grapes:' + v, 11, 13, (b) => { const c = v ? ['#8ab84a', '#c8e88a', '#5f8a34'] : ['#7a4aa0', '#c89ae0', '#502f74']; each([[2, 2], [5, 1], [8, 2], [1, 5], [4, 4], [7, 5], [3, 7], [6, 8], [5, 11]], (x, y) => b.ell(x + 0.6, y + 0.6, 1.9, 1.9, c[0]).p(x, y, c[1]).p(x + 1, y + 2, c[2])); b.r(5, 0, 1, 2, '#6a4a30'); });
  /** 屋脊：人坐的那一道。 */
  function ridgeline(b, L) { const { W, gy } = L; b.r(0, gy - 5, W, 9, '#5a6078').r(0, gy - 5, W, 1, '#98a0b8').r(0, gy - 1, W, 1, '#3f4458'); for (let x = 0; x < W; x += 12) b.r(x, gy - 4, 1, 8, '#3f4458'); for (const s of [-1, 1]) { const x = L.cx + s * Math.min(112, W * 0.5); for (let i = 0; i < 15; i++) b.r(x + (s > 0 ? -i : i) - 2, gy - 5 - Math.round(Math.pow(1 - i / 15, 2) * 15), 4, 12, '#5a6078').r(x + (s > 0 ? -i : i) - 2, gy - 5 - Math.round(Math.pow(1 - i / 15, 2) * 15), 4, 1, '#98a0b8'); } }
  /** 屋脊往眼前铺下来的一垄垄瓦。 */
  function tiles(b, L) { const { W, H, gy, cx } = L; for (let x = -8; x < W + 8; x += 1) { const u = x - cx; for (let y = gy + 3; y < H; y++) { const k = 1 + (y - gy) * 0.012, v = ((u / k) % 12 + 12) % 12, r = Math.floor((y - gy) / 6 + (v < 6 ? 0 : 0.5)); b.p(x, y, v < 1 ? '#3f4458' : v < 2 ? '#98a0b8' : v < 5 ? '#6f7690' : v < 6 ? '#565c74' : (y - gy + 3) % 6 < 1 ? '#363a4e' : r % 2 ? '#4a5068' : '#444a60'); } } }
})(globalThis.G = globalThis.G || {});
