// 小院的画：天和远处、花墙、篱笆、院门、青砖路，井和柿子树。小屋转到哪一面，后头、两边、跟前就画哪一面。盖到七级才用得上，开局以后才下载；没下到以前院子是一片草色。
// 坐标是院子地面的逻辑像素，(0, 0) 是眼下这一面地面的左上角，也就是后头那道墙的墙脚。朝北那一面宽 W、深 D，院门在 DOOR；别的面都从它换算。
(function (G) {
  'use strict';

  const Rm = G.Room, Px = G.Px, PAL = G.PAL, C = G.Color, L = G.Light, TILE = G.TILE;
  const { lit, mix } = C, { out } = Px, memo = Px.memo(), { hash2 } = G;
  const W = 14 * TILE, D = 13 * TILE, DOOR = 6 * TILE + 8;
  // 第几面，四边各是什么：flower 花墙、bamboo 篱笆、gate 开着院门的篱笆、house 屋子；l t r b 是地面外头左、上、右、下再多画多少，免得一出院子就是黑的
  const FACES = [
    { l: 8, t: 140, r: 160, b: 112, back: 'flower', left: 'house', right: 'bamboo', front: 'gate' },
    { l: 200, t: 140, r: 200, b: 44, back: 'bamboo', left: 'flower', right: 'gate', front: 'house' },
    { l: 160, t: 140, r: 8, b: 112, back: 'gate', left: 'bamboo', right: 'house', front: 'flower' },
    { l: 200, t: 150, r: 200, b: 112, back: 'house', left: 'gate', right: 'flower', front: 'bamboo' },
  ].map((q, v) => { const w = v % 2 ? D : W, h = v % 2 ? W : D; return Object.assign(q, { v, w, h, W: q.l + w + q.r, H: q.t + h + q.b }); });
  /** 朝北那面的一点，在第 v 面的哪儿；un 换回去。 */
  const pt = (v, x, y) => [[x, y], [y, W - x], [W - x, D - y], [D - y, x]][v], un = (v, x, y) => [[x, y], [W - y, x], [W - x, D - y], [y, D - x]][v];
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', HI = '#ecc48a';
  const STONE = ['#d3d0cc', '#b4b1b2', '#918e95', '#6c6975'], TILES = ['#8fa0b8', '#66788f', '#48566b'], BAM = ['#d8c878', '#b8a452', '#8e7c38'], LIME = '#f1e8d4';
  // 四季的草、砖缝里的苔、墙头爬的藤、远处的山
  const LOOK = {
    spring: { grass: ['#a3d768', '#86c654', '#6bad47'], tuft: '#4f9440', vine: ['#7fc04f', '#5fa53f'], dots: ['#ffc4d4', '#fff8e8', '#ffd65a', '#f7a2bc'], bloom: '#f7a2bc', hill: '#8ecb6a', crown: ['#83bd58', '#aeda78'], crop: '#f2d84a' },
    summer: { grass: ['#84c653', '#68b045', '#52983e'], tuft: '#33702f', vine: ['#4f9c46', '#357a38'], dots: ['#fff8e8', '#ffd65a', '#c8b4f0'], bloom: '#c88af0', hill: '#3f8f4a', crown: ['#4c8f45', '#74b45a'], crop: '#a4d066' },
    autumn: { grass: ['#d3c860', '#c5bb55', '#b0a64a'], tuft: '#958c3e', vine: ['#d8643a', '#a8442c'], dots: ['#e2602f', '#f0a03a', '#d2452c'], bloom: '#f0a03a', hill: '#d0a040', crown: ['#d2703a', '#f0a04a'], crop: '#eac24a' },
    snow: { grass: ['#fbfdff', '#edf3f8', '#d9e4ee'], tuft: '#a3b4c0', vine: ['#8a7a6c', '#6c5e56'], dots: ['#ffffff'], bloom: '', hill: '#eef4fa', crown: ['#c4d2de', '#f4f9fd'], crop: '#dfe8f0' },
  };
  LOOK[''] = LOOK.summer;
  const SKY = { day: ['#7cc7ee', '#cfeff6'], rain: ['#7f94a8', '#b9c6cf'], dusk: ['#f08a5a', '#ffd79a'], night: ['#17204a', '#3a4c86'] };
  const SEA = { day: ['#8fd4e6', '#4fa8cc', '#eafcff'], rain: ['#9aafba', '#6d8798', '#c4d2da'], dusk: ['#f6b27c', '#b0708a', '#ffe9b0'], night: ['#33467e', '#1a2756', '#c8d4ff'] };

  /** 一层柔和的噪声，k 像素一格：格点先算好，逐点插值。 */
  const soft = (w, h, k, salt) => {
    const n = Math.ceil(w / k) + 2, a = Float32Array.from({ length: n * (Math.ceil(h / k) + 2) }, (_, i) => hash2(i % n + salt, Math.floor(i / n)));
    return (x, y) => { const i = Math.floor(x / k), j = Math.floor(y / k), u = x / k - i, v = y / k - j, o = j * n + i, p = a[o] + (a[o + 1] - a[o]) * u, q = a[o + n] + (a[o + n + 1] - a[o + n]) * u; return p + (q - p) * v; };
  };
  /** 一支笔，(0, 0) 落在地面的左上角。 */
  const pen = (b, K) => { const q = (x, y, w, h, col) => { b.r(x + K.l, y + K.t, w, h, col); return q; }; return q; };

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], RIM = 36;
  /** 转到一半的时候，院墙外头四边只留这么一圈；挨着屋子的那边不留。 */
  const RING = FACES.map(({ v, w, h, left, right, front }) => { const [l, r, b] = [left, right, front].map((side) => (side === 'house' ? 8 : RIM)); return { v, w, h, l, r, b, t: RIM, W: l + w + r, H: RIM + h + b }; });
  /** 院子外头那一圈，往外一点点化进黑里，别像一张贴上去的画。 */
  const melt = (b, K) => {
    const d = b.g.getImageData(0, 0, b.w, b.h), a = d.data, west = K.l > 8, east = K.r > 8;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < K.W; x++) {
      const dx = Math.max(0, west ? RIM - x : 0, east ? x - K.W + RIM : 0), dy = Math.max(0, RIM - y, y - K.H + RIM);
      if (!dx && !dy) continue;
      const lx = Math.max(0, west ? 0 : 22 - x, east ? 0 : x - K.W + 22) * Math.min(1, dy / 18), k = Math.hypot(dx, dy, lx) / RIM;      // 挨着屋子的那头，只化掉上下两个角
      if (k > 0.1 && (k - 0.1) / 0.9 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) a[(y * b.w + x) * 4 + 3] = 0;
    }
    b.g.putImageData(d, 0, 0);
    return b.c;
  };

  // ---------- 天，天边上的山和海 ----------
  const HORIZON = 26;                                    // 后头是矮篱笆的，望得见远处：天边在地面往上这么高
  const sky = (at, look, step, full, v) => memo(`sky:${at}:${look}:${step}:${full ? 1 : 0}:${v}`, () => {
    const K = FACES[v], CW = K.W, b = Px.brush(CW, K.t - (v ? HORIZON - 4 : 28)), q = LOOK[look], [hi, lo] = SKY[at], night = at === 'night', H = b.h, sea = v === 2;
    for (let y = 0; y < H; y++) b.r(0, y, CW, 1, mix(hi, lo, Math.min(1, y / (H - 30))));
    const many = (list, fn) => { for (const [x, y, w] of list) for (let k = 0; k < CW; k += 280) fn((x + k + v * 73) % (CW + 20) - 10, y, w); };
    if (at === 'day') many([[20, 26, 34], [150, 14, 42], [92, 52, 24], [214, 46, 30]], (x, y, w) => { const u = x + step * 2; b.ell(u + w / 2, y + 4, w / 2, 3.4, '#ffffff').ell(u + w * 0.38, y + 1, w / 5, 3.4, '#ffffff').ell(u + w * 0.62, y, w / 6, 4, '#ffffff').r(u + 3, y + 6, w - 8, 1, '#dcedf6'); });
    if (at === 'rain') many([[8, 14, 60], [96, 30, 70], [190, 12, 64]], (x, y, w) => b.ell(x + step + w / 2, y, w / 2, 6, '#8c9dae').ell(x + step + w / 2, y - 2, w / 2.4, 4, '#a2b1be'));
    if (at === 'dusk') {
      many([[30, 36, 50], [150, 24, 40]], (x, y, w) => b.r(x + step, y, w, 2, '#f8b48a')); many([[110, 52, 62]], (x, y, w) => b.r(x - step, y, w, 2, '#ffc79a'));
      const sun = [196, 0, 0, 86][v];                    // 太阳往西落：朝北看在一边，朝西看在屋角外头，朝东朝南看不见
      if (sun) b.ell(sun, H - 36, 15, 15, '#ffe39a').ell(sun, H - 36, 12, 12, '#fff0b0');
    }
    if (night) {
      for (let i = 0; i < CW / 11; i++) { const x = Math.floor(hash2(i, 3 + v) * CW), y = Math.floor(hash2(i, 9 + v) * 74), on = (i + step) % 4; b.p(x, y, on ? '#c8d0f4' : '#fffdf0'); if (!on && i % 5 === 0) b.p(x - 1, y, '#8fa0d8').p(x + 1, y, '#8fa0d8').p(x, y - 1, '#8fa0d8').p(x, y + 1, '#8fa0d8'); }
      const m = [206, 300, 96, 0][v];
      if (m && full) b.ell(m, 40, 11, 11, '#ffe9a8').ell(m, 40, 9.4, 9.4, '#fff8dc').ell(m - 3, 37, 2, 1.6, '#f4e4b4').ell(m + 3, 43, 2.4, 1.6, '#f4e4b4');
      else if (m) b.ell(m, 40, 8, 8, '#fff6d0').ell(m - 4, 38, 7, 7, mix(hi, lo, 0.4));
    }
    if (sea) {                                           // 南边望得见海：天边一道亮，水上星星点点，远处一片帆
      const [far, near, dot] = SEA[at], y0 = H - 30;
      for (let y = y0; y < H; y++) b.r(0, y, CW, 1, mix(far, near, (y - y0) / 30));
      b.r(0, y0, CW, 1, dot);
      for (let i = 0; i < CW / 7; i++) { const y = y0 + 3 + Math.floor(hash2(i, 13) * 25), x = Math.floor(hash2(13, i) * CW) + (step + i) % 4 * 2; if ((i + step) % 3) b.r(x, y, 2 + ((y - y0) >> 3), 1, dot); }
      const x = 74 + (step >> 1), y = y0 + 6 + step % 2, sail = night ? '#8a96c0' : at === 'dusk' ? '#ffd9b0' : '#fff8ea';
      b.r(x, y, 11, 2, WOODD).r(x + 1, y + 2, 9, 1, '#5a3a30').r(x + 5, y - 11, 1, 11, WOODD); for (let k = 0; k < 9; k++) b.r(x + 6, y - 10 + k, 1 + (k >> 1), 1, sail).r(x + 4 - (k >> 2), y - 9 + k, 1 + (k >> 2), 1, sail);
      if (night) b.r(x + 9, y - 2, 2, 2, '#ffd65a').r(x + 9, y + 5, 2, 1, '#ffb84a').r(x + 8, y + 8, 4, 1, '#c88a4a');
      return melt(b, K);
    }
    const back = mix(q.hill, lo, night ? 0.72 : 0.5), fore = mix(q.hill, night ? '#17203a' : at === 'dusk' ? '#8a5a4a' : at === 'rain' ? '#62788a' : q.hill, night ? 0.72 : 0.4);
    for (let x = 0; x < CW; x++) {
      const t = x + v * 47, h = 22 + Math.round(8 * Math.sin(t / 31 + 1) + 5 * Math.sin(t / 13)), h2 = 12 + Math.round(4 * Math.sin(t / 19 + 4) + 3 * Math.sin(t / 7));
      b.r(x, H - h, 1, h, back).p(x, H - h, lit(back, 0.3)); b.r(x, H - h2, 1, h2, fore);
    }
    if (!v) {                                            // 墙外头探进来的竹梢
      const leaf = CANE(look), shade = (c) => (night ? mix(c, '#141c3a', 0.66) : at === 'dusk' ? mix(c, '#7a4a4a', 0.3) : c);
      for (let i = 0; i < 15; i++) grove((x, y, w, h, c) => b.r(x, y, w, h, shade(c)), 126 + i * 5 + Math.floor(hash2(i, 5) * 4), H, 26 + Math.floor(hash2(i, 7) * 22), i, leaf);
    }
    return melt(b, K);
  });
  /** 一杆竹子，脚在 (x, y)，h 高。 */
  const CANE = (look) => (look === 'snow' ? ['#9fb8a4', '#6f8f7c', '#ffffff'] : ['#7cb85a', '#4f8f46', '']);
  const grove = (r, x, y, h, i, [lt, dk, snow]) => {
    r(x, y - h, 1, h, dk); r(x, y - h + 7, 1, 1, '#b8c878'); r(x, y - h + 16, 1, 1, '#b8c878');
    for (let k = 0; k < 4; k++) { const v = y - h + k * 5, d = (i + k) % 2 ? 1 : -1; r(x + (d > 0 ? 1 : -4), v, 4, 1, k % 2 ? dk : lt); r(x + (d > 0 ? 3 : -5), v + 1, 3, 1, dk); if (snow && k % 2) r(x + (d > 0 ? 1 : -4), v - 1, 3, 1, snow); }
  };

  // ---------- 地面、远处、四边 ----------
  /** 哪儿铺着青砖（朝北那面的坐标）：月洞门进来一条，当中一片坪，再一条通院门，出了院门接着往外铺。gy 是月洞门上沿。 */
  const paved = (x, y, gy) => (y >= D ? Math.abs(x - DOOR) < 17 : (y >= gy && y < gy + 32 && x < DOOR + 16) || (x >= DOOR - 16 && x < DOOR + 16 && y >= Math.min(gy, 64)) || (x >= 48 && x < 160 && y >= 64 && y < 160 && !((x < 56 || x >= 152) && (y < 72 || y >= 152))));
  /** 连墙带地画好的一张；bare 只要地：草、青砖，院墙外头只留一圈，转到一半的时候用。 */
  const land = (look, gy, v, bare) => memo(`land:${look}:${gy}:${v}:${bare ? 1 : 0}`, () => {
    const K = bare ? RING[v] : FACES[v], { w, h, l, t } = K, b = Px.brush(K.W, K.H), r = pen(b, K), q = LOOK[look], white = look === 'snow', X0 = -l, X1 = w + K.r, FULL = X1 - X0;
    const brick = (x, y) => paved(...un(v, x, y), gy), [gx, gz] = pt(v, DOOR, D);                        // gx gz：院门正中
    const veil = (x, y, w1, h1, a) => { b.g.fillStyle = `rgba(40,34,60,${a})`; b.g.fillRect(x + l, y + t, w1, h1); };

    // 草：深一块浅一块，越往天边越淡
    {
      const y0 = t - (v ? HORIZON : 0), H = b.h - y0, d = b.g.getImageData(0, y0, b.w, H), a = d.data, G3 = q.grass.map(C.hex2rgb), pale = C.hex2rgb(mix(q.hill, '#e8f4f0', 0.4)), A = soft(b.w, H, 24, 7), B = soft(b.w, H, 9, 31);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < b.w; x++, i += 4) {
        const n = A(x, y) * 0.7 + B(x, y) * 0.3, k = hash2(x, y), c = G3[k < 0.03 ? 2 : k > 0.98 || n > 0.6 ? 0 : n < 0.36 ? 2 : 1], z = v && y < HORIZON ? (1 - y / HORIZON) * 0.55 : 0;
        a[i] = c[0] + (pale[0] - c[0]) * z; a[i + 1] = c[1] + (pale[1] - c[1]) * z; a[i + 2] = c[2] + (pale[2] - c[2]) * z; a[i + 3] = 255;
      }
      b.g.putImageData(d, 0, y0);
    }
    // 青砖：一块一块铺，边上缺几块，长着草
    const S4 = white ? ['#e2e6ea', '#cfd5dc', '#b9c0ca', '#98a0ac'] : ['#b8bdbf', '#a3a9ad', '#8f969c', '#6d747c'];
    for (let row = 0; row * 5 < h + K.b; row++) for (let n = Math.floor(X0 / 10); n * 10 < X1; n++) {
      const x = n * 10 - (row % 2) * 5, y = row * 5, cx = x + 5, cy = y + 2, k = hash2(n + 40, row);
      if (!brick(cx, cy) || (k < 0.24 && !(brick(cx - 9, cy) && brick(cx + 9, cy) && brick(cx, cy - 6) && brick(cx, cy + 6)))) continue;
      const col = S4[k > 0.72 ? 0 : k > 0.3 ? 1 : 2], seam = k > 0.7 ? mix(S4[3], q.grass[2], 0.6) : S4[3];
      r(x, y, 10, 5, seam)(x, y, 9, 4, col)(x, y, 9, 1, lit(col, 0.2));
      if (white && k > 0.5) r(x + 1 + Math.floor(k * 5), y, 4, 2, '#f4f8fb');
    }
    // 草尖、小花：院子里的跟着院子转，外头的随便撒
    const tuft = (x, y, i) => { const dot = q.dots[i % q.dots.length]; if (i % 3) r(x, y, 1, 3, q.tuft)(x + 2, y - 1, 1, 4, q.tuft)(x + 4, y, 1, 3, q.tuft); else r(x, y, 2, 2, dot)(x, y, 1, 1, lit(dot, 0.4)); };
    for (let i = 0; i < 84; i++) { const [x, y] = pt(v, 6 + hash2(i, 61) * (W - 12), 8 + hash2(61, i) * (D - 14)); if (!brick(x, y) && !brick(x + 4, y + 3) && x < w - 5 && y > 5) tuft(Math.round(x), Math.round(y), i); }
    for (let i = 0; i < 90; i++) { const x = Math.round(X0 + hash2(i, 63) * FULL), y = Math.round(6 + hash2(63, i) * (h + K.b - 10)); if ((x < -22 || x > w + 20 || y > h + 20) && !brick(x, y) && !brick(x + 4, y + 3)) tuft(x, y, i); }
    if (look === 'autumn') for (let i = 0; i < 46; i++) { const k = hash2(i, 77) * 6.28, d = 8 + hash2(i, 78) * 40, [x, y] = pt(v, 56 + Math.cos(k) * d, 50 + Math.sin(k) * d * 0.55); if (y > 4) r(Math.round(x), Math.round(y), 2, 1, ['#e2602f', '#d2452c', '#f0a03a'][i % 3]); }
    if (bare) return melt(b, K);

    // ---- 望出去的 ----
    const [dk, lt] = q.crown, faint = (c, k) => mix(c, '#dcecf0', k);
    const bush = (x, y, k) => { r(x - (k >> 2), y - (k >> 1), k >> 1, k >> 1, faint('#7a5a48', 0.2)); const e = (dx, dy, m, c) => b.ell(x + l + dx, y + t + dy, m, m * 0.82, c); e(0, -k * 0.9, k, faint(dk, 0.22)); e(-k * 0.55, -k * 0.6, k * 0.62, faint(dk, 0.18)); e(k * 0.55, -k * 0.6, k * 0.62, faint(dk, 0.3)); e(-k * 0.25, -k * 1.12, k * 0.56, faint(lt, 0.18)); };
    const rows = (x, y, n, m) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) r(x + i * 4 - j * 3, y + j * 4, 2, 2, faint(i % 2 ? q.crop : dk, 0.2)); };
    if (v === 1) {                                       // 东边：一畦畦的田，两户人家，几棵树
      rows(20, -21, 14, 4); rows(120, -20, 15, 4); rows(-86, -19, 10, 4); rows(w + 52, -21, 12, 4);
      for (const [x, y] of [[88, -14], [w + 34, -12]]) {
        r(x, y - 13, 22, 13, '#efe2c4')(x, y - 13, 22, 1, '#c8b088')(x + 14, y - 9, 5, 9, faint(WOODD, 0.1))(x + 4, y - 9, 6, 5, '#8a6a4a')(x + 5, y - 8, 4, 3, '#ffe9a8');
        for (let k = 0; k < 8; k++) r(x - 3 + (k >> 1), y - 14 - k, 28 - (k >> 1) * 2, 1, white ? (k > 1 ? '#ffffff' : '#d9e4ee') : k % 3 === 2 ? '#a8843a' : PAL.thatch);
      }
      for (const [x, y, k] of [[8, -10, 11], [70, -13, 8], [178, -11, 10], [w + 72, -9, 12], [-60, -8, 12], [-104, -12, 9], [w + 112, -13, 9]]) bush(x, y, k);
    }
    if (v === 2) {                                       // 南边：出了院门一条路，通到渡口，栈桥头上一盏灯
      for (let y = -2; y > -22; y--) { const m = 14 + y * 0.42, x = gx - Math.round((y * y) / 30); r(Math.round(x - m), y, Math.round(m * 2), 1, mix(S4[1], '#dcd8c8', -y / 40)); if (y % 5 === 0) r(Math.round(x - m), y, Math.round(m * 2), 1, S4[2]); }
      for (let x = X0; x < X1; x++) { const k = Math.round(1.6 * Math.sin(x / 11) + Math.sin(x / 5)); r(x, -HORIZON, 1, 5 + k, white ? '#eef3f6' : '#efdca4')(x, -HORIZON, 1, 1, '#ffffff'); }
      const px = gx - 22; r(px, -46, 5, 24, faint(PAL.plank[1], 0.1)); for (let y = -45; y < -23; y += 4) r(px, y, 5, 1, faint(PAL.plank[3], 0.2)); r(px - 1, -40, 1, 9, '#6a4a38')(px + 5, -40, 1, 9, '#6a4a38');
      r(px + 1, -60, 1, 15, WOODD)(px, -60, 5, 1, WOODD)(px + 3, -58, 3, 5, '#ff8a5a')(px + 4, -57, 1, 3, '#ffe9a8');
      for (const [x, y, k] of [[20, -9, 10], [64, -11, 8], [190, -9, 11], [-40, -8, 12], [-92, -10, 9], [-126, -8, 11]]) bush(x, y, k);
    }
    if (v === 3) for (const [x, y, k] of [[-46, -6, 14], [-88, -10, 10], [-120, -7, 13], [w + 46, -6, 13], [w + 84, -9, 11], [w + 122, -7, 13]]) bush(x, y, k);
    // 花墙外头一丛竹子
    const cane = CANE(look), stalk = (x0, x1, y0, y1, n) => Array.from({ length: n }, (_, i) => [x0 + hash2(i, 52) * (x1 - x0), y0 + (y1 - y0) * i / n, i]).forEach(([x, y, i]) => grove(r, Math.round(x), Math.round(y), 28 + Math.floor(hash2(i, 7) * 20), i, cane));
    if (v === 1) stalk(-96, -30, 40, 150, 26);
    if (v === 2) stalk(20, 96, h + 58, h + 84, 18);
    if (v === 3) stalk(w + 36, w + 100, 60, 170, 26);

    // ---- 花墙 ----
    /** 瓦顶，正着看。 */
    const cap = (x, y, n) => {
      r(x, y + 3, n, 7, TILES[1])(x, y + 3, n, 1, TILES[0])(x, y + 9, n, 1, TILES[2])(x, y, n, 3, TILES[2])(x, y, n, 1, TILES[1]);
      for (let i = x; i < x + n - 4; i += 5) r(i, y + 4, 1, 5, TILES[2])(i + 1, y + 8, 3, 2, TILES[0])(i + 2, y + 9, 1, 1, TILES[1]);
      if (white) for (let i = x; i < x + n; i++) r(i, y - 2 - (Math.sin(i / 9) > 0.2 ? 1 : 0), 1, 4 + (Math.sin(i / 5) > 0.5 ? 2 : 0), i % 7 ? '#ffffff' : '#e4eef6');
    };
    const plinth = (x, y, n, m) => { r(x, y, n, m, STONE[1])(x, y, n, 1, STONE[0])(x, y + (m >> 1), n, 1, STONE[2])(x, y + m - 1, n, 1, STONE[3]); for (let i = x + 2; i < x + n - 5; i += 11) r(i, y + 1, 1, (m >> 1) - 1, STONE[2])(i + 5, y + (m >> 1) + 1, 1, m - (m >> 1) - 2, STONE[2]); };
    const specks = (x, y, n, m, k) => { for (let i = 0; i < k; i++) r(x + Math.floor(hash2(i, 15) * (n - 3)), y + Math.floor(hash2(15, i) * m), 2, 1, i % 2 ? '#e4d8bc' : '#fbf5e6'); };
    /** 侧着看：一条瓦脊往跟前来。 */
    const ridge = (x, y0, y1) => {
      const n = y1 - y0;
      r(x, y0, 14, n, TILES[1]);
      for (let y = y0; y < y1; y += 5) r(x, y, 14, 1, TILES[2])(x + 1, y + 2, 3, 2, TILES[0])(x + 10, y + 2, 3, 2, lit(TILES[1], 0.12));
      r(x + 5, y0, 4, n, TILES[2])(x + 5, y0, 1, n, TILES[0])(x + 6, y0, 1, n, TILES[1])(x, y0, 1, n, TILES[2])(x + 13, y0, 1, n, '#3c475a');
      if (white) { for (let y = y0; y < y1; y++) { const a = Math.round(1 + Math.sin(y / 6) + 0.6 * Math.sin(y / 2.7)); r(x + 1 + a, y, 11 - a - (y % 9 > 6 ? 1 : 0), 1, '#ffffff'); } r(x + 9, y0, 2, n, '#dfe9f2'); }
    };
    if (K.back === 'flower') {                           // 青瓦压顶，白灰墙面，开着花窗，底下几层砖
      r(X0, -34, FULL, 34, LIME)(X0, -30, FULL, 2, '#dccfae'); plinth(X0, -8, FULL, 8); specks(X0, -27, FULL, 17, 40);
      const pane = q.hill, bar = '#5a6474';
      const pierced = (cx, shape) => {                   // 花窗：框里透出外头的绿
        for (let y = -9; y <= 9; y++) for (let x = -15; x <= 15; x++) {
          const d = shape === 'fan' ? (Math.hypot(x, y + 16) > 24 || Math.hypot(x, y + 16) < 9 || Math.abs(x) > (y + 16) * 0.72 ? 2 : Math.hypot(x, y + 16) > 22 || Math.hypot(x, y + 16) < 11 || Math.abs(x) > (y + 16) * 0.72 - 2 ? 1 : 0)
            : shape === 'plum' ? Math.min(...[0, 1, 2, 3, 4].map((k) => Math.hypot(x - 5 * Math.sin(k * 1.257), y + 5 * Math.cos(k * 1.257)))) - 3.4 : Math.max(Math.abs(x) * 0.866 + Math.abs(y) * 0.5, Math.abs(y)) - 7;
          if (d >= 2) continue;
          r(cx + x, y - 19, 1, 1, d >= 1 ? bar : ((x + y) % 5 === 0 || (x - y) % 5 === 0) ? '#8a94a2' : mix(pane, '#ffffff', 0.25 + 0.03 * ((x * 7 + y * 3) % 4)));
        }
      };
      pierced(20, 'six'); pierced(116, 'fan'); pierced(209, 'plum');
      cap(X0, -43, FULL);
      for (let i = 0; i < 70; i++) {                     // 墙角爬上来的藤
        const k = hash2(i, 33), x = 150 + (i * 1.9) % 46 + k * 10, y = -8 - Math.pow(hash2(33, i), 0.7) * 34 * (1 - Math.abs(x - 178) / 44);
        if (x > 194 || (white && i % 3)) continue;
        r(x, y, 3, 2, q.vine[i % 2])(x, y, 1, 1, lit(q.vine[0], 0.3)); if (q.bloom && i % 6 === 0) r(x + 1, y, 2, 2, q.bloom)(x + 1, y, 1, 1, '#fff8e8');
      }
    }
    if (K.back === 'house') {                            // 朝西：厢房的外墙。檐口一溜瓦，白墙木柱，两边各一扇花格窗，当中的圆门通进去
      const x0 = -12, n = w + 24, cx = gx + D - gy - 16;
      r(x0, -104, n, 104, LIME); specks(x0, -76, n, 62, 70); plinth(x0, -11, n, 11);
      cap(x0 - 3, -107, n + 6); r(x0 - 3, -97, n + 6, 4, TILES[1])(x0 - 3, -94, n + 6, 1, TILES[2]); for (let x = x0 - 1; x < x0 + n; x += 6) r(x, -97, 4, 5, TILES[0])(x + 1, -96, 2, 3, TILES[2]);
      veil(x0, -92, n, 4, 0.24); veil(x0, -88, n, 3, 0.1); r(x0, -85, n, 4, WOOD)(x0, -85, n, 1, WOODL)(x0, -82, n, 1, WOODD);
      for (const x of [x0, x0 + n - 6]) r(x, -81, 6, 81, WOOD)(x, -81, 1, 81, WOODL)(x + 5, -81, 1, 81, WOODD)(x - 1, -5, 8, 5, STONE[1])(x - 1, -5, 8, 1, STONE[0]);
      for (const wx of [cx - 74, cx + 46]) {
        if (wx < x0 + 10 || wx + 28 > x0 + n - 10) continue;
        r(wx, -58, 28, 28, WOODD)(wx + 1, -57, 26, 26, WOOD)(wx + 3, -55, 22, 22, '#ffeeb8')(wx - 2, -30, 32, 3, WOODL)(wx - 2, -28, 32, 1, WOODD);
        for (const k of [7, 14]) r(wx + 3 + k, -55, 1, 22, WOODD)(wx + 3, -55 + k, 22, 1, WOODD); r(wx + 10, -48, 8, 8, WOODD)(wx + 11, -47, 6, 6, '#fff8dc');
        for (let i = 0; i < 9; i++) r(wx + i * 3, -33 + (i % 2), 3, 3, white ? '#ffffff' : q.vine[i % 2]), q.bloom && i % 3 === 1 && r(wx + i * 3, -34, 2, 2, q.bloom);
      }
      Rm.arch(r, cx, 0);
      veil(x0, 0, n, 4, 0.2);
    }
    if (K.back === 'flower') { veil(X0, 0, FULL, 4, 0.2); veil(X0, 4, FULL, 3, 0.08); }

    // ---- 篱笆：竹片一根挨一根，两道横杆 ----
    const slat = (x, y, i) => r(x, y, 3, 18, BAM[1])(x, y, 1, 18, BAM[0])(x + 2, y, 1, 18, BAM[2])(x, y + 4 + (i % 3) * 3, 3, 1, BAM[2])(x, y - 1, 3, 1, white ? '#ffffff' : BAM[0]);
    const fence = (foot, gap) => {                       // 正着看，foot 是脚在哪一行，gap 是开着门的正中
      veil(X0 < -100 && w > 0 ? -6 : -4, foot, w + 12, 3, 0.18);
      for (let x = -8, i = 0; x < w + 8; x += 4, i++) if (gap == null || Math.abs(x + 1 - gap) > 15) slat(x, foot - 18 - (i % 2), i);
      for (const [x0, x1] of gap == null ? [[-8, w + 8]] : [[-8, gap - 15], [gap + 16, w + 8]]) for (const y of [foot - 14, foot - 6]) r(x0, y, x1 - x0, 2, WOODL)(x0, y + 1, x1 - x0, 1, WOODD);
    };
    const rail = (x, gap) => {                           // 侧着看
      for (let y = 2; y < h + 8; y += 8) if (gap == null || Math.abs(y - gap) > 17) r(x, y, 6, 2, WOODD)(x + 1, y - 6, 4, 9, BAM[1])(x + 1, y - 6, 1, 9, BAM[0])(x + 4, y - 6, 1, 9, BAM[2])(x + 1, y - 7, 4, 1, white ? '#ffffff' : BAM[0]);
      for (const [y0, y1] of gap == null ? [[-4, h + 8]] : [[-4, gap - 17], [gap + 16, h + 8]]) r(x - 1, y0, 1, y1 - y0, WOODL)(x + 6, y0, 1, y1 - y0, WOODD);
      if (gap != null) for (const foot of [gap - 15, gap + 19]) {      // 两扇柴门往外开着
        const u = x < 0 ? x - 14 : x + 9;
        veil(u, foot, 13, 2, 0.2);
        for (let i = 0; i < 4; i++) r(u + i * 3, foot - 16, 2, 16, BAM[1])(u + i * 3, foot - 16, 1, 16, BAM[0])(u + i * 3, foot - 17, 2, 1, white ? '#ffffff' : BAM[2]);
        for (const y of [foot - 13, foot - 5]) r(u - 1, y, 13, 2, WOODL)(u - 1, y + 1, 13, 1, WOODD);
      }
    };
    const side = (kind, x) => { if (kind === 'flower') ridge(x < 0 ? -18 : w + 4, -43, K.front === 'house' ? h + 3 : h + 6); else if (kind !== 'house') rail(x < 0 ? -9 : w + 2, kind === 'gate' ? gz : null); };
    if (K.back === 'bamboo' || K.back === 'gate') fence(2, K.back === 'gate' ? gx : null);
    side(K.left, -1); side(K.right, 1);
    if (K.front === 'gate') fence(h + 14, gx);
    if (K.front === 'bamboo') fence(h + 14);
    if (K.front === 'flower') { r(X0, h + 14, X1 - X0 - 4, 8, LIME); specks(X0, h + 15, FULL - 8, 4, 30); plinth(X0, h + 20, X1 - X0 - 4, 5); veil(X0, h + 25, FULL - 4, 3, 0.18); cap(X0, h + 5, X1 - X0 - 4); }      // 从墙头上看过去，只见瓦脊
    if (K.right === 'flower') { r(w + 6, h + 6, 10, 14, LIME)(w + 6, h + 6, 10, 2, '#c9bda0')(w + 15, h + 6, 1, 14, '#d9c9a4'); plinth(w + 6, h + 15, 10, 6); }      // 墙的这一头
    return melt(b, K);
  });

  /** 院门两边的柱子，各挂一盏灯：人从当中过，排在人前头。 */
  const post = (white, on) => memo(`post:${white ? 1 : 0}:${on ? 1 : 0}`, () => {
    const b = Px.brush(12, 38);
    b.r(4, 3, 4, 35, WOOD).r(4, 3, 1, 35, WOODL).r(7, 3, 1, 35, WOODD).r(3, 34, 6, 4, STONE[1]).r(3, 34, 6, 1, STONE[0]).r(2, 1, 8, 3, WOODD).r(2, 1, 8, 1, white ? '#ffffff' : WOODL);
    b.r(1, 7, 10, 1, WOODD).r(4, 8, 4, 1, '#f2c84a').r(3, 9, 6, 8, on ? '#ff7a4a' : '#e2483a').r(4, 9, 2, 8, on ? '#ffd28a' : '#ff8a6a').r(8, 9, 1, 8, '#b0342c').r(4, 17, 4, 1, '#f2c84a').r(5, 18, 2, 3, '#f2c84a');
    return out(b);
  });

  // ---------- 柿子树、井 ----------
  const CROWN = {      // 树冠的颜色：暗、中、亮；果子
    spring: { leaf: ['#5f9a45', '#83bd58', '#aeda78'], dot: '#fff2b0' }, summer: { leaf: ['#356f3a', '#4c8f45', '#74b45a'], dot: '#9fc85a' },
    autumn: { leaf: ['#a8482c', '#d2703a', '#f0a04a'], dot: '#ff8a2a' }, snow: { leaf: null, dot: '#ff8a2a' },
  };
  CROWN[''] = CROWN.summer;
  const tree = (look, bare) => memo(`tree:${look}:${bare ? 1 : 0}`, () => {
    const b = Px.brush(66, 78), { leaf, dot } = CROWN[look], bark = '#7a5a48', hi = '#a5826a', lo = '#553c36';
    const limb = (x0, y0, x1, y1, w) => { for (let i = 0; i < w; i++) b.line(x0 + i, y0, x1 + i, y1, i ? i === w - 1 ? lo : bark : hi); };
    b.r(29, 48, 8, 29, bark).r(29, 48, 2, 29, hi).r(35, 48, 2, 29, lo).r(27, 72, 3, 5, bark).r(36, 73, 4, 4, lo).r(25, 75, 3, 2, bark).r(39, 75, 3, 2, lo);
    for (let y = 50; y < 74; y += 4) b.r(31 + (y >> 2) % 3, y, 3, 1, lo).p(30 + (y >> 2) % 4, y + 2, lo);      // 裂成一小块一小块的皮
    limb(29, 50, 13, 34, 4); limb(33, 50, 51, 32, 4); limb(31, 50, 31, 22, 4); limb(16, 37, 8, 24, 2); limb(48, 35, 58, 24, 2); limb(32, 34, 42, 16, 3); limb(31, 32, 20, 14, 3);
    if (leaf) {
      const [dk, md, lt] = leaf, puffs = [[14, 32, 13, 10], [50, 31, 14, 11], [32, 22, 17, 13], [20, 18, 13, 11], [45, 17, 13, 11], [33, 11, 13, 9], [32, 37, 14, 8]];
      for (const [x, y, rx, ry] of puffs) b.ell(x, y + 2, rx, ry, dk);
      for (const [x, y, rx, ry] of puffs) b.ell(x - 1, y, rx - 1.6, ry - 2, md);
      for (const [x, y, rx, ry] of puffs) b.ell(x - rx * 0.3, y - ry * 0.36, rx * 0.5, ry * 0.4, lt);
      for (let i = 0; i < 90; i++) { const [x, y, rx, ry] = puffs[i % puffs.length], a = G.hash2(i, 21) * 6.28, d = Math.sqrt(G.hash2(21, i)) * 0.92, u = x + Math.cos(a) * rx * d, v = y + Math.sin(a) * ry * d; b.r(u, v, 2, 1, i % 3 ? (i % 2 ? dk : lt) : md); }
    } else for (let i = 0; i < 26; i++) { const x = 8 + G.hash2(i, 41) * 50, y = 14 + G.hash2(41, i) * 22; b.r(x, y, 3 + i % 3, 1, i % 2 ? bark : lo); if (i % 2) b.r(x, y - 1, 3, 1, '#ffffff'); }
    const fruit = [[10, 30], [18, 24], [26, 34], [40, 35], [50, 27], [57, 33], [34, 26], [22, 12], [44, 14], [33, 8], [14, 38], [48, 38], [29, 17], [38, 21]];
    fruit.forEach(([x, y], i) => {
      if (look === 'snow' ? i % 3 : bare && i % 4) return;
      if (look === 'spring') { b.p(x, y, dot).p(x + 1, y + 1, dot).p(x + 4, y - 2, dot); return; }
      if (look === 'summer' || !look) { b.r(x, y, 2, 2, dot).p(x, y, lit(dot, 0.4)); return; }
      b.r(x, y + 1, 5, 3, dot).r(x + 1, y, 3, 5, dot).p(x + 1, y + 1, '#ffd28a').r(x + 3, y + 4, 1, 1, '#d8601c').p(x + 4, y + 3, '#d8601c').r(x + 1, y, 3, 1, '#6a8a3a');
      if (look === 'snow') b.r(x, y - 1, 5, 1, '#ffffff').r(x + 1, y - 2, 3, 1, '#ffffff');
    });
    if (look === 'snow') b.r(13, 33, 5, 1, '#ffffff').r(50, 31, 6, 1, '#ffffff').r(31, 21, 4, 1, '#ffffff').r(26, 74, 3, 1, '#ffffff').r(20, 13, 4, 1, '#ffffff').r(41, 15, 4, 1, '#ffffff');
    return out(b);
  });
  const well = (look) => memo(`well:${look}`, () => {
    const b = Px.brush(34, 56), snow = look === 'snow';
    b.r(4, 10, 3, 34, WOOD).r(4, 10, 1, 34, WOODL).r(6, 10, 1, 34, WOODD).r(27, 10, 3, 34, WOOD).r(27, 10, 1, 34, WOODL).r(29, 10, 1, 34, WOODD);
    for (let y = 0; y < 11; y++) { const w = 12 + y * 2; b.r(17 - w / 2, y, w, 1, y % 3 === 2 ? '#a8843a' : y % 3 ? PAL.thatch : lit(PAL.thatch, 0.25)); }      // 草顶
    for (let x = 6; x < 30; x += 3) b.r(x, 10, 1, 2, '#a8843a');
    if (snow) for (let y = 0; y < 5; y++) b.r(12 - y, y, 10 + 2 * y, 1, y === 4 ? '#dfeaf2' : '#ffffff');
    b.r(6, 18, 22, 4, WOODL).r(6, 18, 22, 1, HI).r(6, 21, 22, 1, WOODD).r(14, 17, 6, 6, '#c8a878').r(14, 17, 6, 1, '#e8d0a0').r(15, 19, 4, 1, '#a08050').r(15, 21, 4, 1, '#a08050').r(29, 16, 4, 2, WOODD).r(32, 16, 1, 7, WOODD);      // 辘轳
    b.r(16, 23, 1, 9, '#c8a878').r(12, 31, 9, 8, WOOD).r(12, 31, 9, 1, HI).r(12, 31, 1, 8, WOODL).r(20, 31, 1, 8, WOODD).r(12, 33, 9, 1, '#6d6a7c').r(12, 37, 9, 1, '#6d6a7c').r(13, 30, 7, 1, '#6d6a7c');                                      // 吊桶
    b.ell(17, 39, 15.4, 6, STONE[0]).ell(17, 39.5, 11.6, 4, '#2a2436').ell(17, 41, 9, 2, '#3f6f94').r(12, 41, 5, 1, '#8fc8e0');
    b.r(12, 34, 9, 5, WOOD).r(12, 34, 1, 5, WOODL).r(20, 34, 1, 5, WOODD).r(12, 37, 9, 1, '#6d6a7c');
    for (let y = 40; y < 56; y++) { const half = Math.sqrt(Math.max(0, 1 - Math.pow((y - 44) / 13, 2) * 0.35)) * 15.4; for (let x = Math.ceil(17 - half); x < 17 + half; x++) { const front = 39.5 + 6 * Math.sqrt(Math.max(0, 1 - Math.pow((x - 17) / 15.4, 2))); if (y < front) continue; const row = Math.floor((y - front) / 4), u = x + (row % 2) * 4; b.p(x, y, Math.floor(y - front) % 4 === 3 || u % 8 === 7 ? STONE[3] : x < 9 ? STONE[0] : x > 26 ? STONE[2] : STONE[1]); } }
    if (snow) b.r(3, 36, 7, 2, '#ffffff').r(24, 35, 7, 2, '#ffffff');
    return out(b);
  });
  G.join(Rm.extra, {
    persimmon: (s) => tree(G.Year.look(s), !!s.daily.decor.tree),
    well: (s) => well(G.Year.look(s)),
  });
  for (const id of ['persimmon', 'well']) G.Icons.forget('fu_' + id);
  G.Icons.define('pail', (b) => {                        // 动作键上的水桶
    b.line(3, 6, 6, 1, '#6d6a7c').line(10, 6, 7, 1, '#6d6a7c').r(5, 0, 4, 1, '#c8a878');
    for (let y = 0; y < 8; y++) { const k = y >> 2; b.r(2 + k, 6 + y, 10 - 2 * k, 1, WOOD).r(2 + k, 6 + y, 2, 1, WOODL).r(10 - k, 6 + y, 2, 1, WOODD); }
    b.r(2, 5, 10, 2, '#5fb0d0').r(3, 5, 4, 1, '#c8ecf4').r(2, 8, 10, 1, '#6d6a7c').r(3, 12, 8, 1, '#6d6a7c').p(12, 7, '#8fd0e8').p(12, 9, '#5fb0d0');
  });

  // ---------- 从村里看 ----------
  const FRONT = 6;                                       // 比五级的小屋往前多出来几像素
  /** 六级、七级的小屋：东边往前接出一间厢房，一扇圆窗；七级西边再圈一道篱笆，里头一棵柿子树。占的格子不变。base 是五级的样子。 */
  G.Objects.annex = (base, lv, look) => {
    const { house, snowed } = G.Objects.kit, b = Px.brush(Math.max(70, base.width), base.height + FRONT), y1 = b.h, white = look === 'snow';
    b.put(base, (b.w - base.width) >> 1, 0);
    const wing = house({ W: 20, wallH: 16, roofH: 9, inset: 3, wall: PAL.plaster, timber: true, roof: '#d9772f', roofStyle: 'tile', extra: (k, x, y) => {
      k.ell(x + 10, y + 7.5, 5.4, 5.4, WOODD).ell(x + 10, y + 7.5, 4.2, 4.2, '#ffe9a8').r(x + 10, y + 3, 1, 9, '#a8703f').r(x + 6, y + 7, 9, 1, '#a8703f').r(x + 7, y + 5, 2, 1, '#fffaf0');
      k.r(x + 4, y + 13, 12, 2, '#8a5630'); for (let i = 0; i < 6; i++) k.p(x + 4 + i * 2, y + 12, ['#5fae4a', '#f29aa6', '#5fae4a', '#ffd24a'][i % 4]);
    } });
    b.put(wing, b.w - wing.width, y1 - wing.height);
    if (lv > 6) {
      const t = G.FarmArt.fruit('persimmon', look, look === 'autumn'), x1 = 25;
      b.put(t, 0, y1 - t.height - 3);
      for (let x = 1; x < x1; x += 3) b.r(x, y1 - 11, 2, 10, BAM[1]).r(x, y1 - 11, 1, 10, BAM[0]).p(x, y1 - 12, white ? '#ffffff' : BAM[0]);
      b.r(0, y1 - 9, x1, 1, WOODL).r(0, y1 - 8, x1, 1, WOODD).r(0, y1 - 4, x1, 1, WOODL).r(0, y1 - 3, x1, 1, WOODD).r(0, y1 - 1, x1 + 3, 1, PAL.line).r(0, y1 - 11, 1, 10, PAL.line);
      b.r(x1, y1 - 17, 3, 16, WOOD).r(x1, y1 - 17, 1, 16, WOODL).r(x1 + 2, y1 - 17, 1, 16, WOODD).r(x1 - 1, y1 - 18, 5, 1, PAL.line).r(x1 - 1, y1 - 16, 5, 1, '#f2c84a').r(x1 - 1, y1 - 15, 5, 5, '#e2483a').r(x1 - 1, y1 - 15, 1, 5, '#ff8a6a').r(x1 - 1, y1 - 10, 5, 1, '#f2c84a');
    }
    if (white) b.c.snow = Object.assign(snowed(b.c, 2), { down: FRONT });
    return Object.assign(b.c, { down: FRONT });
  };

  // ---------- 一帧 ----------
  /** 第 v 面，不说就是眼下这一面：四边各是什么；院子那张画的左上角在世界里的哪儿。q 见 G.Home.map.rooms。 */
  const facing = (q, v = G.Home.map.frame.v) => { const K = FACES[v]; return Object.assign({ x0: q.x * TILE - K.l, y0: q.y * TILE - K.t }, K); };
  const plot = (v, s) => {
    const look = G.Year.look(s) || '', fest = G.Year.fest(s), { frame, gates } = G.Home.map, K = FACES[v], gy = frame.unrect(gates[1]).y * TILE - 32;
    return { K, sky: sky(Rm.sky(s), look, Math.floor(G.Render.time * 0.6) % 4, !!fest && fest.clear, v), all: land(look, gy, v), ground: () => land(look, gy, v, true), from: K.t - [47, 66, 66, 112][v] };      // from 往上只有天
  };
  /**
   * 第 v 面的院子拆开来，转到一半的时候用：{ K 四边各是什么, sky 天, all 远处、墙、地、篱笆画在一起的, from all 里从哪一行起不光是天,
   * N 院墙外头四边各留多宽, ground 地, back 后头那道墙 { c 连着天的一张, l, r 两头比院子多出来多少, up 多高, wall 是屋子的外墙，没有天 } }。
   */
  Rm.plot = (v, s) => {
    const q = plot(v, s), { K, all, from } = q, N = RING[v], wall = K.back === 'house', l = wall ? 15 : N.l, r = wall ? 15 : N.r, up = wall ? K.t - from : K.t, b = Px.brush(l + K.w + r, up + 2);
    if (!wall) b.g.drawImage(q.sky, l - K.l, 0);
    b.g.drawImage(all, 0, from, K.W, K.t - from + 2, l - K.l, up - K.t + from, K.W, K.t - from + 2);
    return Object.assign(q, { N, ground: q.ground(), back: { c: wall ? b.c : melt(b, Object.assign({}, N, { H: 999 })), l, r, up, wall } });
  };
  /** 院子的底子：天、远处、墙、地、篱笆。q 见 G.Home.map.rooms。 */
  Rm.yard = (q, s) => {
    const { wg, cam, w, h } = G.Render, { x0, y0, v } = facing(q), { K, sky, all, from } = plot(v, s), x = x0 - cam.x, y = y0 - cam.y;      // 地最费工夫：一进屋、一转过来就画好，走到院门口不顿
    if (x > w || y > h || x + K.W < 0 || y + K.H < 0) return;
    wg.drawImage(sky, x, y);
    wg.drawImage(all, 0, from, K.W, K.H - from, x, y + from, K.W, K.H - from);
  };
  /** 院门的两根柱子，人从当中过。v 是第几面。 */
  Rm.posts = (q, s, v) => {
    const K = facing(q, v), c = post(G.Year.look(s) === 'snow', s.clock >= 18), [gx, gy] = pt(K.v, DOOR, D), fx = gx ? K.w + 6 : -5;
    return (K.v % 2 ? [[fx, gy - 14], [fx, gy + 20]] : [[gx - 15, gy ? K.h + 16 : 3], [gx + 18, gy ? K.h + 16 : 3]]).map(([x, foot]) => ({ sort: q.y * TILE + foot - 1, c, x: q.x * TILE + x - 7, y: q.y * TILE + foot - c.height }));
  };

  // ---------- 院子里的猫和蝴蝶 ----------

  const WING = [['yy...yy', 'yoykyoy', '.yykyy.', '.oy.yo.'], ['..y.y..', '..yky..', '..yky..', '...k...']], TINT = [['#ffd65a', '#f08a3c'], ['#fff8e8', '#8fc7e8'], ['#f7a2bc', '#c8507a']];
  const moth = (tint, step) => memo(`moth:${tint}:${step}`, () => Px.map(WING[step], { y: TINT[tint][0], o: TINT[tint][1], k: '#4a3a4c' }));
  const speck = memo.bind(null, 'speck', () => Px.brush(5, 2).r(1, 0, 3, 2, PAL.shadow).r(0, 0, 5, 1, PAL.shadow).c);
  /** 这会儿是什么姿势：[姿势, 第几帧, 朝左]，见 art/wear.js 的 G.CatArt。 */
  const pose = (c, t) => (c.hop ? ['pounce', 1, c.left] : c.actor.moving ? ['walk', Math.floor(c.actor.anim * 9) % 2, c.left] : c.glad > 0 ? ['happy', 0, false]
    : !c.there || c.hold > 0 ? ['front', 0, false] : c.act === 'sun' ? ['nap', Math.floor(t * 0.8) % 2, false] : c.act === 'groom' && Math.floor(t * 0.4) % 3 ? ['groom', Math.floor(t * 3) % 2, false]
    : c.act === 'hunt' && c.crouch > 0 ? ['pounce', Math.floor(t * 8) % 2, c.left] : ['front', 0, false]);
  /** 猫、蝴蝶和它们的影子，排进这一帧。cat、fly 见 places/furnfolk.js。 */
  Rm.pets = ({ cat, fly }, t) => {
    const out = [];
    if (cat) {
      const a = cat.actor, up = cat.hop ? Math.sin(Math.PI * cat.hop.t) * 9 : 0, c = G.CatArt(...pose(cat, t), cat.coat, cat.kid);
      out.push({ sort: a.y - 0.2, c: G.WearArt.shade(cat.kid), x: Math.round(a.x) - 6, y: Math.round(a.y) - 1 }, { sort: a.y, c, x: Math.round(a.x - c.width / 2), y: Math.round(a.y - c.height + 2 - up) });
    }
    if (fly) {
      const x = Math.round(fly.x + Math.sin(t * 2.3) * 4), y = Math.round(fly.y - 11 + Math.sin(t * 3.1) * 3);
      out.push({ sort: fly.y - 0.2, c: speck(), x: x - 2, y: Math.round(fly.y) }, { sort: fly.y + 0.2, c: moth(G.state.day % 3, Math.floor(t * 7) % 2), x: x - 3, y });
    }
    return out;
  };

  /** 院子上头飘的：雨、雪、花瓣、萤火虫，只落在露天的地方。 */
  Rm.air = (q, s) => {
    const { wg, cam } = G.Render, K = facing(q), x = K.x0 - cam.x, y = K.y0 - cam.y + (K.back === 'house' ? K.t - 104 : 0), h = K.back === 'house' ? K.H - K.t + 104 : K.front === 'house' ? K.t + K.h : K.H;
    if (x > G.Render.w || y > G.Render.h || y + h < 0 || x + K.W < 0) return;
    wg.save();
    wg.beginPath(); wg.rect(x + (K.left === 'house' ? 4 : 0), y, K.W - (K.left === 'house' || K.right === 'house' ? 4 : 0), h); wg.clip();
    Rm.weather(s);
    wg.restore();
  };
  /** 天上落下来的，盖着整个画面。 */
  Rm.weather = (s) => { const at = G.Year.sky(s); L.drift(G.Year.look(s), at, s.clock); if (at === '小雨') L.rain(); };
})(globalThis.G = globalThis.G || {});
