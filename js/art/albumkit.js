// 相册布景的零件：草地雪地、树和伸到眼前来的枝条、柳丝、灯笼、桌子、门面、屋里头、水。都照白天的颜色画，时辰和灯光由舞台（art/album.js）来调。
// 眼前的东西照 1 倍画好、描边、放大（prop），跟小人一样粗细；远处的直接一格一格画，不描边。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, X = G.Extras, A = G.AlbumArt, K = A.kit, { x2, part, each, ridge, moon, shine } = K, { hash2, clamp, wrap } = G;
  const LINE = PAL.line, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468';

  /** 眼前的一样东西：fn 往 w × h 的小画布上画，描一圈边，放大一倍。 */
  const prop = (name, w, h, fn, bare) => part('prop:' + name, () => { const b = Px.brush(w, h); fn(b); return x2(bare ? b.c : Px.out(b)); });
  /** 摆上：(x, y) 是底边正中。 */
  const set = (g, c, x, y) => (g.g || g).drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height));
  /** 游戏里那张小图标，k 倍大，(x, y) 是底边正中。 */
  const icon = (g, id, x, y, k) => set(g, k === 2 ? x2(G.Icons.get(id)) : G.Icons.get(id), x, y);
  const cols3 = (c) => [C.lit(c, 0.3), c, C.dim(c, 0.26)];

  // ---------- 地 ----------
  const TURF = { spring: ['#c4e886', '#93cc5a', '#6fae48', '#4c8a3e'], summer: ['#a4dc68', '#76be4e', '#55a044', '#397c3a'], autumn: ['#e8dc84', '#c9b858', '#a0983f', '#757634'], snow: ['#ffffff', '#eef5fc', '#d2e0f2', '#acc2e0'] };
  /** 一片草地（雪地）：从 top 起往下，越近越深；散着草、花、落叶。 */
  function turf(b, L, top, look, bare) {
    const cols = TURF[look || L.look], { W, H } = b.c ? { W: b.w, H: b.h } : L, wave = (x) => Math.round(top + Math.sin(x * 0.05 + top) * 1.6 + Math.sin(x * 0.13) * 1);
    const shade = Px.bands(W, Math.max(2, H - top + 4), [cols[1], cols[1], cols[2]], 0.28);
    for (let x = 0; x < W; x++) { const y = wave(x); b.g.drawImage(shade, x, 0, 1, H - y, x, y, 1, H - y); b.r(x, y, 1, 1, cols[0]); }
    for (let i = 0; i < W * (H - top) / 90; i++) {
      const x = Math.floor(hash2(i, top) * W), q = hash2(i, top + 1), y = Math.round(top + 5 + q * (H - top - 6)), snow = cols === TURF.snow;
      if (snow) { b.r(x, y, 3 + (i % 4), 1, i % 3 ? cols[2] : cols[0]); continue; }
      b.p(x, y, cols[3]).p(x + 2, y, cols[3]).p(x + 1, y - 1, cols[0]).p(x, y - 1, cols[0]).p(x + 2, y - 1, cols[2]);
      if (bare || i % 5) continue;
      const kind = look || L.look;
      if (kind === 'spring') b.r(x + 4, y - 2, 2, 2, ['#fff6fa', '#ffd84e', '#ff9ab8'][i % 3]).p(x + 4, y, cols[3]);
      else if (kind === 'autumn') b.r(x + 4, y - 1, 3, 2, ['#e2602e', '#f0943a', '#c8402a'][i % 3]);
      else if (i % 2) b.r(x + 4, y - 2, 2, 2, '#fff6d8').p(x + 4, y, cols[3]);
    }
    return b;
  }
  /** 一条路，往远处收窄：y0 是远的那头，w0、w1 两头多宽。 */
  function road(b, cx, y0, y1, w0, w1, cols, skew) {
    for (let y = y0; y < y1; y++) { const k = (y - y0) / Math.max(1, y1 - y0), w = w0 + (w1 - w0) * k, x = cx + (skew || 0) * (1 - k); const l = Math.round(x - w / 2 + Math.sin(y * 0.4) * 1.2), r = Math.round(x + w / 2 + Math.sin(y * 0.33 + 2) * 1.2); b.r(l, y, r - l, 1, cols[1]).r(l, y, 2, 1, cols[2]).r(r - 2, y, 2, 1, cols[0]); }
    for (let i = 0; i < (y1 - y0) * 0.8; i++) { const q = Math.sqrt(hash2(i, 91)), y = Math.round(y0 + q * (y1 - y0)), k = q, w = w0 + (w1 - w0) * k; b.r(Math.round(cx + (skew || 0) * (1 - k) + (hash2(i, 92) - 0.5) * w * 0.8), y, 2 + Math.round(k * 2), 1, i % 2 ? cols[2] : cols[0]); }
    return b;
  }
  /** 青石板地：越近的石板越大。 */
  function slabs(b, top, cols) {
    b.r(0, top, b.w, b.h - top, cols[1]);
    for (let y = top, h = 4, k = 0; y < b.h; y += h, h += 2, k++) { b.r(0, y, b.w, 1, cols[2]).r(0, y + 1, b.w, 1, cols[0]); const w = 15 + h * 2.6; for (let x = (k % 2) * w * 0.5 - w; x < b.w; x += w) b.r(Math.round(x), y, 1, h, cols[2]).r(Math.round(x) + 1, y + 1, 1, h - 1, cols[0]); }
    return b;
  }
  /** 木板地：从人站的地方往眼前铺。 */
  function boards(b, top, cols) {
    b.r(0, top, b.w, b.h - top, cols[1]).r(0, top, b.w, 1, cols[0]);
    for (let y = top + 6, h = 6, k = 0; y < b.h; y += h, h += 1, k++) { b.r(0, y, b.w, 1, cols[2]).r(0, y + 1, b.w, 1, cols[0]); for (let x = 20 + (k * 37) % 50; x < b.w; x += 72) b.r(x, y - h + 1, 1, h - 1, cols[2]).p(x - 3, y - 2, cols[2]).p(x + 3, y - 2, cols[2]); }
    return b;
  }
  /** 水：从 y0 到 y1，远的亮、近的深。 */
  function water(b, y0, y1, cols, x0, x1) { const w = (x1 == null ? b.w : x1) - (x0 || 0); b.g.drawImage(Px.bands(w, Math.max(1, y1 - y0), cols, 0.3), x0 || 0, y0); return b; }
  const SEA = { dawn: ['#e6b4b4', '#a898c4', '#6a80ba', '#46629c'], day: ['#a6e2ea', '#62c2d8', '#3a9cc4', '#2a7cac'], dusk: ['#f8b07a', '#c47c8e', '#76609c', '#423f7c'], night: ['#3c4c88', '#26356c', '#182352', '#10183e'] };

  // ---------- 树、枝条 ----------
  const tree = (v, look) => part(`tree:${v}:${look}`, () => { const b = Px.brush(28, 36); G.Scenery.kit.treeAt(b, v, look, 13, 31); return x2(b.c); });
  const LEAF = {
    spring: ['#fff2f6', '#ffc6d6', '#f294b0', '#b85a7c'], summer: ['#c2ec7a', '#7cc454', '#4d9a44', '#2f6e3c'], autumn: ['#ffd06a', '#f0913a', '#d8542e', '#9a3426'], snow: ['#ffffff', '#f0f6fd', '#ccdcf0', '#93abcf'],
    ginkgo: ['#fff0a0', '#f8cc48', '#e0a22c', '#a8701f'], green: ['#c2ec7a', '#7cc454', '#4d9a44', '#2f6e3c'], pine: ['#7cc08a', '#3f8f64', '#2c6f54', '#1c4c42'], plum: ['#ffb0b8', '#f0506a', '#c8304e', '#8a1c3a'], osmanthus: ['#fff2a0', '#ffc840', '#e89a28', '#3f7a3c'], grape: ['#b4dc6a', '#74b04a', '#4c8a3e', '#2f5f34'],
  };
  /** 一团叶子：里头深、左上亮，边上毛毛的。 */
  function clump(b, x, y, r, cols, seed) {
    const X = Math.round(x), Y = Math.round(y), n = Math.round(r * 2.6);
    b.ell(X, Y, r * 0.92, r * 0.72, cols[3]).ell(X, Y - 1, r * 0.84, r * 0.62, cols[2]).ell(X - r * 0.14, Y - r * 0.16, r * 0.68, r * 0.48, cols[1]);
    for (let i = 0; i < n; i++) {      // 边上一片片支出来，里头几笔亮的、几笔暗的
      const a = (i + hash2(i, seed) * 0.8) / n * 6.283, edge = i % 3 !== 2, d = edge ? r * (0.78 + hash2(i, seed + 1) * 0.24) : r * (0.2 + hash2(i, seed + 1) * 0.45), dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.78, k = (dx * -0.45 + dy * -0.95) / r;
      const c = edge ? (k > 0.35 ? cols[0] : k > -0.25 ? cols[1] : k > -0.6 ? cols[2] : cols[3]) : k > 0.05 ? cols[0] : cols[2];
      b.r(Math.round(X + dx) - 1, Math.round(Y + dy) - 1, 3, 2, c).p(Math.round(X + dx) + (i % 2 ? 2 : -2), Math.round(Y + dy), c);
    }
    return b;
  }
  /**
   * 从画外头伸进来的一根枝：从 (x, y) 往 dir 那边伸 len 长，越伸越细，往下垂 drop；look 是 LEAF 里的哪样，r 叶子一团多大。
   */
  function bough(b, x, y, dir, len, drop, look, r, seed) {
    const cols = LEAF[look] || LEAF.summer, bark = look === 'snow' || look === 'plum' ? '#5a4048' : '#6b4630', q = seed || 1, at = (k) => [x + dir * len * k, y + drop * k * k + Math.sin(k * 7 + q) * 2.4], tufts = [];
    for (let i = 0; i <= len; i++) { const k = i / len, [px, py] = at(k), w = Math.max(1, Math.round((1 - k) * 4.6)); b.r(Math.round(px), Math.round(py), 1, w, bark).p(Math.round(px), Math.round(py), C.lit(bark, 0.25)); }
    for (let i = 0; i < len / 11; i++) {
      const k = 0.12 + (i + hash2(i, q)) / (len / 11) * 0.88, [px, py] = at(Math.min(1, k)), up = i % 2 ? 1 : -1, l = 6 + hash2(i, q + 1) * 9;
      for (let j = 0; j < l; j++) b.p(Math.round(px + dir * j * 0.8), Math.round(py + up * j * 0.55), bark);
      tufts.push([px + dir * l * 0.8, py + up * l * 0.55, r * (0.7 + hash2(i, q + 2) * 0.5)]);
    }
    tufts.push([...at(1), r * 0.8]);
    if (look === 'plum' || look === 'snow') {      // 梅花：一朵一朵开在枝上，枝上压着雪
      for (let i = 0; i <= len; i++) { const [px, py] = at(i / len); if (Math.sin(i * 0.5 + q) > -0.5) b.r(Math.round(px), Math.round(py) - 1, 1, 2, '#ffffff'); }
      const p = LEAF.plum;
      for (const [tx, ty] of tufts) for (let j = 0; j < 3; j++) { const fx = Math.round(tx + (hash2(j, tx) - 0.5) * r * 1.5), fy = Math.round(ty + (hash2(j, ty) - 0.5) * r * 1.2); b.r(fx - 1, fy, 5, 2, p[1]).r(fx, fy - 1, 3, 4, p[1]).r(fx, fy - 1, 2, 1, p[0]).r(fx + 1, fy, 1, 1, '#ffe27a').p(fx + 3, fy + 1, p[2]); }
    } else tufts.forEach(([tx, ty, tr], i) => clump(b, tx, ty, tr, cols, q * 13 + i));
    return b;
  }
  /** 顶上压下来的一片叶子，两边低、中间高，像从树底下望出去。 */
  function canopy(b, L, look, depth, seed) {
    const cols = LEAF[look], { W } = L;
    for (let i = 0; i < W / 9; i++) { const x = (i + hash2(i, seed)) * 9, k = Math.abs(x - W / 2) / (W / 2), y = -4 + depth * (0.25 + 0.75 * k * k) * (0.6 + hash2(i, seed + 1) * 0.5); clump(b, x, y, 9 + hash2(i, seed + 2) * 5, cols, seed + i * 3); if (i % 2) clump(b, x, y - 12, 12, [cols[1], cols[2], cols[2], cols[3]], seed + i * 7); }
    return b;
  }
  /** 垂下来的柳丝，风一过一起晃。n 根，从 x0 到 x1，长短不齐。 */
  function willow(g, t, x0, x1, y, n, len, look, tone) {
    const cols = look === 'snow' ? ['#c8b890', '#a89468'] : look === 'autumn' ? ['#e8cc5a', '#b89a3c'] : ['#a8dc5e', '#5fa244'];
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i + hash2(i, 71) * 0.7) / n, l = len * (0.55 + hash2(i, 72) * 0.55), ph = i * 0.35;
      for (let k = 0; k < l; k += 1) { const q = k / l, sx = Math.round(x + Math.sin(t * 1.1 + ph - q * 1.6) * q * q * 7 + q * q * 3), c = cols[(i + (k >> 2)) % 3 ? 1 : 0]; g.fillStyle = tone ? shade(c, tone) : c; g.fillRect(sx, Math.round(y + k), 1, 1); if (k % 3 === 0) g.fillRect(sx + (k % 2 ? 1 : -2), Math.round(y + k), 2, 1); }
    }
  }
  const shades = {};
  /** 一个颜色乘上 tone，给会动的那些用。 */
  const shade = (c, tone) => { const key = c + tone.map((v) => v >> 3).join(); return shades[key] || (shades[key] = (([r, q, l]) => C.rgb2hex(r * tone[0] / 255, q * tone[1] / 255, l * tone[2] / 255))(C.hex2rgb(c))); };

  // ---------- 灯 ----------
  /** 挂着的灯笼：绳子从 (x, y) 垂 l 长，风里轻轻晃；k 是 1（远的）或 2。灯肚子大约在 (x, y + l + 6k)。 */
  function lantern(g, x, y, l, t, k, i) {
    const c = k === 1 ? X.lamp() : x2(X.lamp()), dx = Math.sin(t * 1.2 + (i || 0) * 1.9) * (0.6 + l * 0.05) * (k || 2) * 0.7;
    g.fillStyle = '#5a3a2c';
    for (let j = 0; j < l; j++) g.fillRect(Math.round(x + dx * j / l), Math.round(y + j), 1, 1);
    g.drawImage(c, Math.round(x + dx - c.width / 2), Math.round(y + l) - 1);
  }
  /** 一根绳子上挂一溜灯：从 (x0, y) 到 (x1, y)，中间垂 sag。返回每盏在哪儿。 */
  const strung = (x0, x1, y, n, sag) => Array.from({ length: n }, (_, i) => { const k = (i + 0.5) / n; return { x: x0 + (x1 - x0) * k, y: y + Math.sin(k * Math.PI) * sag }; });
  function garland(g, x0, x1, y, n, sag, t, k) {
    g.fillStyle = '#4a3040';
    for (let x = Math.round(x0); x < x1; x++) g.fillRect(x, Math.round(y + Math.sin((x - x0) / (x1 - x0) * Math.PI) * sag), 1, 1);
    strung(x0, x1, y, n, sag).forEach((p, i) => lantern(g, p.x, p.y, 2, t, k || 1, i));
  }

  // ---------- 桌子、碗碟 ----------
  /** 眼前的一张桌：y 是桌面后沿，w 多宽；人站在后头，就像坐着。cloth 是桌布颜色，不写是木头的。 */
  function table(b, cx, y, w, cloth) {
    const c = cloth || WOOD, [hi, mid, low] = cols3(c), x = Math.round(cx - w / 2), top = 13;
    b.r(x - 1, y - 1, w + 2, top + 2, LINE);
    b.r(x, y, w, top, cloth ? hi : '#c99058').r(x, y, w, 1, cloth ? C.lit(hi, 0.4) : '#e8bc84').r(x, y + top - 1, w, 1, mid);
    if (!cloth) for (let i = 0; i < w / 26; i++) b.r(x + 6 + i * 26, y + 4 + (i % 3) * 3, 14, 1, '#b57d48');
    b.r(x - 1, y + top, w + 2, 3, cloth ? low : WOODD).r(x, y + top, w, 1, cloth ? mid : '#94602f');
    b.r(x + (cloth ? 0 : 5), y + top + 3, cloth ? w : w - 10, b.h, cloth ? mid : '#8a5a34');
    if (cloth) { for (let i = 0; i < w; i += 9) b.r(x + i, y + top + 3, 2, b.h, low).r(x + i + 5, y + top + 3, 1, b.h, hi); b.r(x, y + top + 6, w, 2, '#f2c84a'); } else { b.r(x + 5, y + top + 3, w - 10, 3, '#6a4228'); for (let i = 12; i < w - 12; i += 18) b.r(x + i, y + top + 9, 12, 1, '#a8703f').r(x + i, y + top + 10, 12, 8, '#7a4c2c'); }
    return b;
  }
  /** 青花大碗：里头盛什么颜色的，r 多大。 */
  const bowl = (fill, r) => prop(`bowl:${fill}:${r || 6}`, (r || 6) * 2 + 1, (r || 6) + 3, (b) => { const n = r || 6; b.r(0, 2, n * 2 + 1, 2, '#fbf6ea').ell(n + 0.5, 3, n + 0.5, 2.6, '#fffdf6').ell(n + 0.5, 3, n - 1, 1.6, fill); for (let y = 4; y < n + 2; y++) { const k = Math.round(n * Math.sqrt(1 - Math.pow((y - 3) / (n), 2))); b.r(n - k, y, k * 2 + 1, 1, y % 3 ? '#f4efe2' : '#6f9ed0'); } b.r(n - 2, n + 2, 5, 1, '#c8bfae'); });
  /** 往上冒的热气。 */
  function steam(g, x, y, t, n, col) {
    g.fillStyle = col || '#ffffff';
    for (let i = 0; i < (n || 3); i++) for (let k = 0; k < 14; k++) { const q = wrap(k / 14 + t * 0.32 + i * 0.37, 1); g.globalAlpha = 0.34 * Math.sin(q * Math.PI); g.fillRect(Math.round(x + (i - ((n || 3) - 1) / 2) * 5 + Math.sin(q * 6 + t * 1.6 + i * 2) * 2.4), Math.round(y - q * 22), q > 0.5 ? 3 : 2, 2); }
    g.globalAlpha = 1;
  }

  /** 一坛酒，一盆花。 */
  const jar = () => prop('winejar', 13, 15, (b) => b.r(4, 0, 5, 2, '#d8453a').r(3, 2, 7, 2, '#b83a34').ell(6.5, 9, 6, 5.6, '#9a5a3a').ell(5.6, 8, 4.4, 4.2, '#b8744a').r(4, 6, 5, 5, '#d8453a').r(5, 7, 3, 1, '#ffe08a').r(5, 9, 3, 1, '#ffe08a').r(3, 14, 7, 1, '#6a3c28'));
  const pot = (look) => prop('flowerpot:' + look, 15, 18, (b) => { b.r(3, 11, 9, 6, '#4f7fb0').r(3, 11, 9, 1, '#8ab4dc').r(2, 10, 11, 2, '#6f9ed0').r(4, 14, 7, 1, '#3c6694'); clump(b, 7, 6, 6, LEAF.green, 5); each([[3, 3], [8, 1], [11, 5], [5, 7]], (x, y) => b.r(x, y, 2, 2, look === 'autumn' ? '#ffc93a' : look === 'snow' ? '#f0506a' : '#ff9ab8').p(x, y, '#fff6e0')); });

  // ---------- 房子 ----------
  const TILE = { grey: ['#8e96ac', '#6b7288', '#4c5268', '#353a4e'], red: ['#e88a6a', '#c85a44', '#9a3e34', '#6a2a2a'], gold: ['#ffe28a', '#f0b83c', '#c8862a', '#8a561f'], thatch: ['#f0d890', '#d8b45c', '#b08a3e', '#7c5c2c'] };
  /** 屋檐：从 y 起往下 h 高，一垄一垄的瓦，檐口一排瓦当；雪天压一层雪。 */
  function eave(b, x0, x1, y, h, kind, snow) {
    const c = TILE[kind || 'grey'];
    b.r(x0, y, x1 - x0, h, c[1]);
    for (let x = x0; x < x1; x += 7) b.r(x, y, 2, h, c[0]).r(x + 2, y, 1, h, c[1]).r(x + 5, y, 2, h, c[2]);
    for (let r = y + 4; r < y + h; r += 5) for (let x = x0; x < x1; x++) if (x % 7 > 1) b.p(x, r, c[3]);
    b.r(x0, y + h, x1 - x0, 2, c[3]);
    for (let x = x0; x < x1; x += 7) b.ell(x + 1.5, y + h + 1.5, 2.4, 2.4, c[2]).p(x + 1, y + h + 1, c[0]);
    if (snow) for (let x = x0; x < x1; x++) { const d = 5 + Math.round(Math.sin(x * 0.21) * 1.6 + Math.sin(x * 0.07) * 2); b.r(x, y, 1, d, '#ffffff').p(x, y + d, '#c4d4ec'); if (x % 7 < 3) b.r(x, y + h, 1, 1, '#ffffff'); }
    return b;
  }
  /** 格子窗：里头透着光（或者外头的天）。 */
  function lattice(b, x, y, w, h, pane, frame) {
    const f = frame || WOODD;
    b.r(x - 2, y - 2, w + 4, h + 4, f).r(x - 2, y - 2, w + 4, 1, C.lit(f, 0.3)).r(x, y, w, h, pane);
    for (let i = 6; i < w; i += 7) b.r(x + i, y, 1, h, f); for (let i = 6; i < h; i += 7) b.r(x, y + i, w, 1, f);
    return b;
  }
  /**
   * 一户人家的大门正面，占满整个后景：墙、门、门槛、台阶、檐。o = { wall 墙色, door 门色, open 门开着, sign 匾上几个字, tile 瓦 }。返回门框 { x, y, w, h }。
   */
  function gate(b, L, o) {
    const q = o || {}, { W, gy } = L, top = Math.round(gy * 0.2), wall = q.wall || '#eadcc0', dw = q.w || 62, dh = Math.min(70, gy - top - 12), x = Math.round((q.x || L.cx) - dw / 2), y = gy - 7 - dh, door = q.door || '#a8432f', snow = L.look === 'snow' || L.wet === 'snow';
    b.r(0, top, W, gy - top, wall);
    for (let i = 0; i < W / 4; i++) b.r(Math.floor(hash2(i, 81) * W), top + 8 + Math.floor(hash2(i, 82) * (gy - top - 12)), 3 + (i % 4), 1, i % 2 ? C.lit(wall, 0.35) : C.dim(wall, 0.09));
    b.r(0, gy - 20, W, 20, '#a8a0a0'); for (let r = 0; r < 3; r++) for (let i = -1; i < W / 16; i++) b.r(i * 16 + (r % 2) * 8, gy - 20 + r * 6, 15, 5, (i + r) % 3 ? '#bab2ae' : '#aca4a2').r(i * 16 + (r % 2) * 8, gy - 20 + r * 6, 15, 1, '#d2cac4');
    for (const s of [-1, 1]) { const wx = L.cx + s * (dw / 2 + 30) - 11; lattice(b, Math.round(wx), y + 14, 22, 26, q.lit ? '#ffd88a' : '#7c8ca0'); }
    b.r(x - 7, y - 9, dw + 14, dh + 9, LINE).r(x - 6, y - 8, dw + 12, dh + 8, WOODD).r(x - 6, y - 8, dw + 12, 1, WOODL).r(x - 6, y - 8, 2, dh + 8, WOOD).r(x + dw + 4, y - 8, 2, dh + 8, '#5a3420');
    b.r(x, y, dw, dh, door);
    const h2 = dw >> 1, [hi, , lo] = cols3(door);
    if (q.open) { b.r(x, y, dw, dh, '#4a2c2a').r(x + 4, y + 4, dw - 8, dh - 4, q.lit === false ? '#5a3a34' : '#ffcf80'); for (let i = 0; i < 5; i++) b.r(x + 4 + i * ((dw - 8) / 5), y + 4, 1, dh - 4, '#e8a85a'); b.r(x, y, 9, dh, door).r(x, y, 1, dh, hi).r(x + dw - 9, y, 9, dh, door).r(x + dw - 9, y, 1, dh, hi); }
    else for (const s of [0, 1]) { const dx = x + s * h2; b.r(dx, y, 1, dh, hi).r(dx + h2 - 1, y, 1, dh, lo).r(dx + 5, y + 6, h2 - 10, dh * 0.42, lo).r(dx + 6, y + 7, h2 - 12, dh * 0.42 - 2, C.dim(door, 0.1)).r(dx + 5, y + dh * 0.62, h2 - 10, dh * 0.28, lo).r(dx + 6, y + dh * 0.62 + 1, h2 - 12, dh * 0.28 - 2, C.dim(door, 0.1)); const rx = s ? dx + 3 : dx + h2 - 6; b.ell(rx + 1.5, y + dh * 0.55, 2.5, 2.5, '#f2c84a').r(rx + 1, Math.round(y + dh * 0.55) + 2, 1, 3, '#c8922e'); }
    b.r(x - 10, gy - 7, dw + 20, 4, '#d8d0c6').r(x - 10, gy - 7, dw + 20, 1, '#f0eae0').r(x - 10, gy - 3, dw + 20, 1, '#8a8284').r(x - 15, gy - 3, dw + 30, 5, '#c4bab2').r(x - 15, gy - 3, dw + 30, 1, '#e4dcd2').r(x - 15, gy + 2, dw + 30, 1, '#8a8284');
    b.r(0, top + 2, W, 5, 'rgba(60,36,50,.32)'); eave(b, 0, W, 0, top, q.tile, snow);
    return { x, y, w: dw, h: dh };
  }
  /** 屋里头：墙、柱子、梁、墙裙、地板。o = { wall, base, floor }。 */
  function hall(b, L, o) {
    const q = o || {}, { W, gy } = L, wall = q.wall || '#e8cfa2', floor = q.floor || ['#d8a068', '#bd8248', '#94602f'], line = gy - 8;
    b.r(0, 0, W, line, wall);
    for (let i = 0; i < W * 0.5; i++) b.r(Math.floor(hash2(i, 85) * W), Math.floor(hash2(i, 86) * line), 2 + (i % 5), 1, i % 2 ? C.lit(wall, 0.2) : C.dim(wall, 0.06));
    const base = q.base || '#9a6238', [hi, , lo] = cols3(base);
    b.r(0, line - 20, W, 20, base).r(0, line - 21, W, 2, lo).r(0, line - 19, W, 1, hi); for (let x = -4; x < W; x += 22) b.r(x, line - 16, 18, 12, lo).r(x + 1, line - 15, 16, 10, C.dim(base, 0.1)).r(x + 1, line - 15, 16, 1, hi); b.r(0, line - 2, W, 2, lo);
    boards(b, line, floor);
    const p = q.post || '#7c4a2c', [ph, , pl] = cols3(p);
    for (const x of [Math.max(3, Math.round(L.cx - 84)), Math.min(W - 11, Math.round(L.cx + 76))]) b.r(x - 1, 0, 10, line + 2, LINE).r(x, 0, 8, line + 1, p).r(x, 0, 2, line + 1, ph).r(x + 6, 0, 2, line + 1, pl).r(x - 3, line - 1, 14, 5, '#a8a0a0').r(x - 3, line - 1, 14, 1, '#d2cac4');
    b.r(0, 0, W, 9, p).r(0, 0, W, 1, ph).r(0, 8, W, 2, pl);
    return b;
  }
  /** 在这一层上挖一个洞，露出后头的天。 */
  const hole = (b, x, y, rx, ry) => { b.g.globalCompositeOperation = 'destination-out'; b.ell(x, y, rx, ry || rx, '#000'); b.g.globalCompositeOperation = 'source-over'; return b; };
  /** 墙上一扇圆窗，挖空的。bars 是窗棂的花样：每一项 [x0, y0, x1, y1]，照半径的几成写。 */
  function roundWindow(b, x, y, r, frame, bars) {
    const f = frame || WOODD;
    hole(b.ell(x, y, r + 6, r + 6, LINE).ell(x, y, r + 5, r + 5, f).ell(x - 0.5, y - 1, r + 3.4, r + 3.4, C.lit(f, 0.28)).ell(x, y, r + 1.6, r + 1.6, C.dim(f, 0.35)), x, y, r);
    for (const [x0, y0, x1, y1] of bars || []) b.line(Math.round(x + x0 * r), Math.round(y + y0 * r), Math.round(x + x1 * r), Math.round(y + y1 * r), f);
    return b;
  }
  /** 夜里的月亮、早晚的太阳；正午没有。水里的倒影是 track。 */
  const orb = (b, L, x, y, r) => { if (L.wet) return b; if (L.night) return moon(b, Math.round(x), Math.round(y), r); if (L.phase === 'day') return b; const c = L.phase === 'dusk' ? ['#ffb870', '#ffe0a0', '#fff6d8'] : ['#ffd8c0', '#fff0d8', '#fffaf0']; return b.ell(x, y, r + 5, r + 5, C.mix(c[0], L.cols[3], 0.5)).ell(x, y, r + 2, r + 2, c[0]).ell(x, y, r, r, c[1]).ell(x, y, r - 2, r - 2, c[2]); };
  const track = (g, L, x, w, t) => { if (!L.wet && L.phase !== 'day') shine(g, x, L.hz + 2, L.H, w, t, L.night ? '#ffeeb8' : '#fff0c8'); };
  /** 一丛芦苇，从底下长上来：(x, y) 是根，dir 往哪边倒，n 根，h 高。 */
  function reeds(g, x, y, dir, n, h, t, tone, white) {
    for (let i = 0; i < n; i++) {
      const rx = x + dir * i * 3.1 + hash2(i, 2) * 3, l = h * (0.62 + hash2(i, 4) * 0.4), sw = (dir * 5 + Math.sin(t * 0.9 + i * 0.7) * 2.4) * (0.6 + hash2(i, 5) * 0.8), at = (k) => Math.round(rx + sw * k * k);
      g.fillStyle = shade(i % 2 ? '#6f8a3c' : '#8aa04a', tone); for (let k = 0; k < l; k++) g.fillRect(at(k / l), Math.round(y - k), k < l * 0.5 ? 2 : 1, 1);
      const f = l * (0.45 + hash2(i, 6) * 0.2), d = i % 2 ? 1 : -1; for (let k = 0; k < 9; k++) g.fillRect(at(f / l) + d * (k + 1), Math.round(y - f - (k < 5 ? k * 0.8 : 8 - k)), 1, 1);
      g.fillStyle = shade(white ? '#f4ecdc' : '#c89a5c', tone); for (let k = 0; k < 9; k++) g.fillRect(at(1) - (k > 1 ? 1 : 0) + Math.round(k * 0.12 * dir), Math.round(y - l + k - 3), k > 1 && k < 7 ? 3 : 1, 1);
    }
  }
  /** 伸到水里的木头台子，从远的那头往眼前铺：y0 远边，w0、w1 远近各半宽。 */
  function deck(b, L, y0, w0, w1) {
    const { cx, H } = L, half = (y) => w0 + (w1 - w0) * (y - y0) / (H - y0);
    for (const s of [-1, 1]) for (const k of [0, 0.42, 0.86]) { const y = y0 + (H - y0) * k, x = Math.round(cx + s * (half(y) - 3)); b.r(x - 2, y - 2, 6 + k * 3, 30, '#5a3a2a').r(x - 2, y - 2, 2, 30, '#8a5c38'); }
    for (let y = y0; y < H; y++) { const w = Math.round(half(y)); b.r(cx - w, y, w * 2, 1, PAL.plank[1]); }
    for (let y = y0, h = 5, i = 0; y < H; y += h, h += 1.1, i++) { const Y = Math.round(y), w = Math.round(half(Y)); b.r(cx - w, Y, w * 2, 1, PAL.plank[3]).r(cx - w, Y + 1, w * 2, 1, PAL.plank[0]); for (let q = 0; q < 3; q++) b.r(Math.round(cx - w + hash2(i, q + 4) * w * 1.8), Y + 2 + Math.floor(hash2(i, q + 9) * (h - 3)), 9 + q * 4, 1, PAL.plank[2]); for (const s of [-1, 1]) b.p(cx + s * (w - 5), Y + Math.round(h / 2), PAL.plank[3]); }
    for (const s of [-1, 1]) for (let y = y0; y < H; y++) b.r(Math.round(cx + s * half(y)) - (s > 0 ? 2 : 0), y, 2, 1, s > 0 ? PAL.plank[3] : PAL.plank[0]);
    return b;
  }
  /** 台子边上的木桩，h 高，顶上缠着绳。 */
  const post = (h) => prop('post:' + h, 7, h, (b) => b.r(1, 0, 5, h, WOOD).r(1, 0, 1, h, WOODL).r(5, 0, 1, h, WOODD).r(0, 0, 7, 2, WOODL).r(0, 2, 7, 1, WOODD).r(0, 5, 7, 3, '#e6cf9a').r(0, 6, 7, 1, '#b8975a'));
  /** 伸着胳膊的灯杆，灯笼另外挂在 (x + dir × 14, y - h × 2 + 6)。 */
  const lamppost = (h, dir) => part(`lamppost:${h}:${dir}`, () => { const b = Px.brush(16, h); b.r(4, 2, 3, h - 2, WOOD).r(4, 2, 1, h - 2, WOODL).r(3, 1, 12, 2, WOODD).r(3, 1, 12, 1, WOOD).r(7, 3, 1, 3, WOODD).r(8, 3, 1, 1, WOODD).r(2, h - 3, 7, 3, WOODD); return x2(Px.out(dir < 0 ? Px.flipX(b.c) : b.c)); });
  /** 一幅挂轴，(x, y) 是上头正中。fn(b, x, y, w, h) 画心。 */
  function scroll(b, x, y, w, h, fn) {
    const l = Math.round(x - w / 2);
    b.r(Math.round(x), y - 6, 1, 6, '#5a3a2c').r(l - 4, y - 1, w + 8, 3, WOODD).r(l - 4, y - 1, w + 8, 1, WOODL).r(l - 1, y + 2, w + 2, h + 6, LINE).r(l, y + 2, w, h + 5, '#d8c090').r(l + 3, y + 5, w - 6, h - 1, '#fbf4e0').r(l - 4, y + h + 6, w + 8, 4, WOODD).r(l - 4, y + h + 6, w + 8, 1, WOODL).r(l - 6, y + h + 7, 2, 2, '#f2c84a').r(l + w + 4, y + h + 7, 2, 2, '#f2c84a');
    if (fn) fn(b, l + 3, y + 5, w - 6, h - 1);
    return b;
  }
  /** 字太小，画个大概：福、囍、春这几个要认得出来的，一格一格照着描。 */
  const GLYPH = {
    fu: ['.x..xxxxxxx', '..x........', 'xxxx.xxxxx.', '...x.x...x.', '..x..xxxxx.', '.xxx.......', 'x.xx.xxxxx.', '..x..x.x.x.', '..x..xxxxx.', '..x..x.x.x.', '..x..xxxxx.'],
    xi: ['..x....x..', 'xxxxxxxxxx', '..x....x..', '.xxx..xxx.', '.x.x..x.x.', '.xxx..xxx.', 'x...xx...x', 'xxxxxxxxxx', '.xxx..xxx.', '.x.x..x.x.', '.xxx..xxx.'],
    chun: ['....x....', '.xxxxxxx.', '....x....', '..xxxxx..', '...x.....', 'xxxxxxxxx', '..x...x..', '.xxxxxxx.', 'x.x...x.x', '..xxxxx..', '..x...x..', '..xxxxx..'],
    xiao: ['...x...', '...x...', '.x.x.x.', '.x.x..x', 'x..x..x', '...x...', '...x...', '..xx...'],
    deng: ['..x......', '..x.xxxxx', 'x.xx..x..', 'x.x...x..', '..x...x..', '..x...x..', '.x.x..x..', 'x...xxx..'],
    hao: ['.xxxxx.', '.x...x.', '.xxxxx.', 'xxxxxxx', '..x....', '..xxxx.', '.....x.', '...xx..'],
    xue: ['x..x...x', '.x..x.x.', 'xxxxxxxx', 'x......x', '..xxxx..', '....x...', 'xxxxxxxx', '....x...', '...xx...'],
    tang: ['..x.x.x..', 'xxxxxxxxx', 'x.xxxxx.x', '..x...x..', '..xxxxx..', '....x....', '..xxxxx..', '....x....', 'xxxxxxxxx'],
    jiu: ['..x......', '..x......', 'xxxxxx...', '..x..x...', '..x..x...', '..x..x...', '..x..x..x', '.x...x..x', 'x.....xxx'],
  };
  const glyph = (b, id, x, y, col, k) => { GLYPH[id].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === 'x') b.r(Math.round(x + i * (k || 1)), Math.round(y + j * (k || 1)), k || 1, k || 1, col); }); return b; };
  /** 菱形红纸上一个「福」，(x, y) 是正中。 */
  const lucky = (b, x, y) => { for (let i = -11; i <= 11; i++) { const w = 11 - Math.abs(i); b.r(x - w, y + i, w * 2 + 1, 1, '#d8322c').p(x - w, y + i, '#f2c84a').p(x + w, y + i, '#f2c84a'); } return glyph(b, 'fu', x - 5, y - 5, '#ffe08a'); };
  /** 一条对联：红纸，上头几个墨点子算是字。 */
  const couplet = (b, x, y, h) => { b.r(x - 1, y - 1, 12, h + 2, LINE).r(x, y, 10, h, '#d8322c').r(x, y, 10, 1, '#f0604a').r(x + 1, y + 1, 1, h - 2, '#f2a83a').r(x + 8, y + 1, 1, h - 2, '#f2a83a'); for (let j = 0, k = 0; j + 7 < h - 3; j += 8, k++) { const Y = y + 4 + j; b.r(x + 3, Y, 4, 1, '#2a1a24').r(x + 3 + (k % 2) * 2, Y, 1, 5, '#2a1a24').r(x + 3, Y + 2 + (k % 3 ? 0 : 1), 4, 1, '#2a1a24').r(x + 3 + (k % 3), Y + 4, 3, 1, '#2a1a24'); } return b; };

  Object.assign(K, { prop, set, icon, cols3, TURF, turf, road, slabs, boards, water, SEA, tree, LEAF, clump, bough, canopy, willow, shade, lantern, strung, garland, table, bowl, steam, TILE, eave, lattice, gate, hall, hole, roundWindow, orb, track, reeds, deck, post, lamppost, scroll, glyph, lucky, couplet, jar, pot, WOOD, WOODD, WOODL, LINE });
})(globalThis.G = globalThis.G || {});
