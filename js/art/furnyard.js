// 小院的画：露天的天和远山、花墙、青砖路、篱笆、院门，井和柿子树。小屋盖到七级才用得上，开局以后才下载；没下到以前院子是一片草色。
// 坐标是院子里的逻辑像素：x 从月洞门那道墙的里沿数起，y 跟屋里一样，后墙底是 32。
(function (G) {
  'use strict';

  const Rm = G.Room, Px = G.Px, PAL = G.PAL, C = G.Color, L = G.Light, TILE = G.TILE;
  const { lit, mix } = C, { out } = Px, memo = Px.memo();
  const TOP = 60, MORE = 48, EAST = 144, SOUTH = 96;      // 后墙连天多高；院子外头上边、东边、下边再多画这么宽，免得一出篱笆就是黑的。手机横着拿，右边那几个按钮压在东边这截上；竖着拿，压在下边这截上
  const W = 14 * TILE, F = 15 * TILE, DOOR = 6 * TILE + 8, CW = W + 24 + EAST, CH = TOP + F + 16 + MORE + SOUTH;      // 院子多宽、篱笆在哪一行、院门正中；一整张多大
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', HI = '#ecc48a';
  const STONE = ['#d3d0cc', '#b4b1b2', '#918e95', '#6c6975'], TILES = ['#8fa0b8', '#66788f', '#48566b'], BAM = ['#d8c878', '#b8a452', '#8e7c38'];
  // 四季的草、砖缝里的苔、墙头爬的藤
  const LOOK = {
    spring: { grass: ['#a3d768', '#86c654', '#6bad47'], tuft: '#4f9440', vine: ['#7fc04f', '#5fa53f'], dots: ['#ffc4d4', '#fff8e8', '#ffd65a', '#f7a2bc'], bloom: '#f7a2bc', hill: '#8ecb6a' },
    summer: { grass: ['#84c653', '#68b045', '#52983e'], tuft: '#33702f', vine: ['#4f9c46', '#357a38'], dots: ['#fff8e8', '#ffd65a', '#c8b4f0'], bloom: '#c88af0', hill: '#3f8f4a' },
    autumn: { grass: ['#d3c860', '#c5bb55', '#b0a64a'], tuft: '#958c3e', vine: ['#d8643a', '#a8442c'], dots: ['#e2602f', '#f0a03a', '#d2452c'], bloom: '#f0a03a', hill: '#d0a040' },
    snow: { grass: ['#fbfdff', '#edf3f8', '#d9e4ee'], tuft: '#a3b4c0', vine: ['#8a7a6c', '#6c5e56'], dots: ['#ffffff'], bloom: '', hill: '#eef4fa' },
  };
  LOOK[''] = LOOK.summer;
  const SKY = { day: ['#7cc7ee', '#cfeff6'], rain: ['#7f94a8', '#b9c6cf'], dusk: ['#f08a5a', '#ffd79a'], night: ['#17204a', '#3a4c86'] };

  /** 一层柔和的噪声：k 像素一格。 */
  const soft = (x, y, k, salt) => {
    const x0 = Math.floor(x / k), y0 = Math.floor(y / k), u = x / k - x0, v = y / k - y0, a = G.hash2(x0 + salt, y0), b = G.hash2(x0 + 1 + salt, y0), c = G.hash2(x0 + salt, y0 + 1), d = G.hash2(x0 + 1 + salt, y0 + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  /** 一支笔，(0, 0) 落在院子的 (0, 0)。 */
  const pen = (b) => { const q = (x, y, w, h, col) => { b.r(x + 8, y + TOP + MORE, w, h, col); return q; }; return q; };

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], RIM = 36;
  /** 院子外头那一圈，往外一点点化进黑里，别像一张贴上去的画。 */
  const melt = (b) => {
    const d = b.g.getImageData(0, 0, b.w, b.h), a = d.data;
    for (let y = 0; y < b.h; y++) for (let x = 0; x < CW; x++) {
      const dx = Math.max(0, x - CW + RIM), dy = Math.max(0, RIM - y, y - CH + RIM), lx = Math.max(0, 22 - x) * Math.min(1, dy / 18), k = Math.hypot(dx, dy, lx) / RIM;
      if (k > 0.1 && (k - 0.1) / 0.9 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) a[(y * b.w + x) * 4 + 3] = 0;
    }
    b.g.putImageData(d, 0, 0);
    return b.c;
  };

  // ---------- 天、远山、墙外头的树梢 ----------
  const sky = (at, look, step, full) => memo(`sky:${at}:${look}:${step}:${full ? 1 : 0}`, () => {
    const b = Px.brush(CW, TOP + MORE + 4), q = LOOK[look], [hi, lo] = SKY[at], night = at === 'night', H = b.h;
    for (let y = 0; y < H; y++) b.r(0, y, CW, 1, mix(hi, lo, Math.min(1, y / (H - 30))));
    if (at === 'day') for (const [x, y, w] of [[20, 26, 34], [150, 14, 42], [92, 52, 24], [214, 46, 30]]) { const u = x + step * 2; b.ell(u + w / 2, y + 4, w / 2, 3.4, '#ffffff').ell(u + w * 0.38, y + 1, w / 5, 3.4, '#ffffff').ell(u + w * 0.62, y, w / 6, 4, '#ffffff').r(u + 3, y + 6, w - 8, 1, '#dcedf6'); }
    if (at === 'rain') for (const [x, y, w] of [[8, 14, 60], [96, 30, 70], [190, 12, 64]]) b.ell(x + step + w / 2, y, w / 2, 6, '#8c9dae').ell(x + step + w / 2, y - 2, w / 2.4, 4, '#a2b1be');
    if (at === 'dusk') b.ell(196, 76, 15, 15, '#ffe39a').ell(196, 76, 12, 12, '#fff0b0').r(30 + step, 36, 50, 2, '#f8b48a').r(110 - step, 52, 62, 2, '#ffc79a').r(150 + step, 24, 40, 1, '#f8a47a');
    if (night) {
      for (let i = 0; i < 34; i++) { const x = Math.floor(G.hash2(i, 3) * CW), y = Math.floor(G.hash2(i, 9) * 70), on = (i + step) % 4; b.p(x, y, on ? '#c8d0f4' : '#fffdf0'); if (!on && i % 5 === 0) b.p(x - 1, y, '#8fa0d8').p(x + 1, y, '#8fa0d8').p(x, y - 1, '#8fa0d8').p(x, y + 1, '#8fa0d8'); }
      if (full) b.ell(206, 34, 11, 11, '#ffe9a8').ell(206, 34, 9.4, 9.4, '#fff8dc').ell(203, 31, 2, 1.6, '#f4e4b4').ell(209, 37, 2.4, 1.6, '#f4e4b4');
      else b.ell(206, 34, 8, 8, '#fff6d0').ell(202, 32, 7, 7, mix(hi, lo, 0.4));
    }
    const far = mix(q.hill, lo, night ? 0.72 : 0.5), near = mix(q.hill, night ? '#17203a' : at === 'dusk' ? '#8a5a4a' : at === 'rain' ? '#62788a' : q.hill, night ? 0.72 : 0.4);
    for (let x = 0; x < CW; x++) {
      const h = 22 + Math.round(8 * Math.sin(x / 31 + 1) + 5 * Math.sin(x / 13)), h2 = 12 + Math.round(4 * Math.sin(x / 19 + 4) + 3 * Math.sin(x / 7));
      b.r(x, H - h, 1, h, far).p(x, H - h, lit(far, 0.3)); b.r(x, H - h2, 1, h2, near);
    }
    // 墙外头探进来的竹梢
    const leaf = look === 'snow' ? ['#9fb8a4', '#6f8f7c'] : ['#7cb85a', '#4f8f46'], shade = (c) => (night ? mix(c, '#141c3a', 0.66) : at === 'dusk' ? mix(c, '#7a4a4a', 0.3) : c);
    for (let i = 0; i < 15; i++) {
      const x = 126 + i * 5 + Math.floor(G.hash2(i, 5) * 4), h = 26 + Math.floor(G.hash2(i, 7) * 22);
      b.r(x, H - h, 1, h, shade(leaf[1])).p(x, H - h + 7, shade('#b8c878')).p(x, H - h + 16, shade('#b8c878'));
      for (let k = 0; k < 4; k++) { const y = H - h + k * 5, d = (i + k) % 2 ? 1 : -1; b.r(x + (d > 0 ? 1 : -4), y, 4, 1, shade(leaf[k % 2])).r(x + (d > 0 ? 3 : -5), y + 1, 3, 1, shade(leaf[1])); if (look === 'snow' && k % 2) b.r(x + (d > 0 ? 1 : -4), y - 1, 3, 1, shade('#ffffff')); }
    }
    return melt(b);
  });

  // ---------- 地面、花墙、篱笆 ----------
  /** 哪儿铺着青砖：月洞门进来一条，当中一片坪，再一条通院门。 */
  const paved = (x, y, gy) => (y >= gy && y < gy + 32 && x < DOOR + 16) || (x >= DOOR - 16 && x < DOOR + 16 && y >= Math.min(gy, 96)) || (x >= 48 && x < 160 && y >= 96 && y < 192 && !((x < 56 || x >= 152) && (y < 104 || y >= 184)));
  const land = (look, gy) => memo(`land:${look}:${gy}`, () => {
    const b = Px.brush(CW, CH), r = pen(b), q = LOOK[look], white = look === 'snow', K = white ? ['#e2e6ea', '#cfd5dc', '#b9c0ca', '#98a0ac'] : ['#b8bdbf', '#a3a9ad', '#8f969c', '#6d747c'];
    // 草和砖，院墙外头也是草
    for (let y = 32; y < F + 16 + SOUTH; y++) for (let x = -8; x < CW - 8; x++) {
      const n = soft(x, y, 24, 7) * 0.7 + soft(x, y, 9, 31) * 0.3, h = G.hash2(x, y);
      let col = n > 0.6 ? q.grass[0] : n < 0.36 ? q.grass[2] : q.grass[1];
      if (h < 0.03) col = q.grass[2]; else if (h > 0.98) col = q.grass[0];
      const row = Math.floor(y / 5), u = x + (row % 2) * 5, bx = Math.floor(u / 10), cx = bx * 10 + 5 - (row % 2) * 5, out = y > F && Math.abs(x - DOOR) < 17;
      if ((y < F ? paved(cx, row * 5 + 2, gy) : out) && x > -8) {                                          // 一块一块的砖，边上缺几块，长着草
        const rim = !(y < F ? paved(cx - 9, row * 5 + 2, gy) && paved(cx + 9, row * 5 + 2, gy) && paved(cx, row * 5 - 4, gy) && paved(cx, row * 5 + 8, gy) : Math.abs(cx - DOOR) < 12), t = G.hash2(bx + 40, row);
        if (!(rim && t < 0.24)) col = ((u % 10) + 10) % 10 === 9 || ((y % 5) + 5) % 5 === 4 ? (t > 0.7 ? mix(K[3], q.grass[2], 0.6) : K[3]) : ((y % 5) + 5) % 5 === 0 ? lit(K[t > 0.5 ? 0 : 1], 0.2) : K[t > 0.72 ? 0 : t > 0.3 ? 1 : 2];
        if (white && h < 0.2 && soft(x, y, 12, 90) > 0.45) col = '#f4f8fb';
      }
      r(x, y, 1, 1, col);
    }
    for (let i = 0; i < 160; i++) {                                                                      // 草尖、小花、落叶
      const x = Math.floor(G.hash2(i, 61) * (i < 110 ? W + MORE : EAST)) + (i < 110 ? 0 : W + 12), y = 40 + Math.floor(G.hash2(61, i) * (F + 30 - 40)), dot = q.dots[i % q.dots.length];
      if (paved(x, y, gy) || paved(x + 4, y + 3, gy) || Math.abs(y - F - 2) < 12 || Math.abs(x - W - 4) < 8) continue;
      if (i % 3) r(x, y, 1, 3, q.tuft)(x + 2, y - 1, 1, 4, q.tuft)(x + 4, y, 1, 3, q.tuft); else r(x, y, 2, 2, dot)(x, y, 1, 1, lit(dot, 0.4));
    }
    if (look === 'autumn') for (let i = 0; i < 46; i++) { const a = G.hash2(i, 77) * 6.28, d = 8 + G.hash2(i, 78) * 40, x = 56 + Math.cos(a) * d, y = 82 + Math.sin(a) * d * 0.55; if (y > 36) r(x, y, 2, 1, ['#e2602f', '#d2452c', '#f0a03a'][i % 3]); }
    // 后头的花墙：青瓦压顶，白灰墙面，开着花窗，底下几层砖
    r(-8, -2, CW, 34, '#f1e8d4')(-8, 2, CW, 2, '#dccfae')(-8, 24, CW, 8, STONE[1])(-8, 24, CW, 1, STONE[0])(-8, 28, CW, 1, STONE[2])(-8, 31, CW, 1, STONE[3]);
    for (let x = -6; x < CW; x += 11) r(x, 25, 1, 3, STONE[2])(x + 5, 29, 1, 2, STONE[2]);
    for (let i = 0; i < 40; i++) r(Math.floor(G.hash2(i, 15) * (CW - 12)), 5 + Math.floor(G.hash2(15, i) * 17), 2, 1, i % 2 ? '#e4d8bc' : '#fbf5e6');
    const pane = q.hill, bar = '#5a6474';
    const pierced = (cx, shape) => {                                                                     // 花窗：框里透出外头的绿
      for (let y = -9; y <= 9; y++) for (let x = -15; x <= 15; x++) {
        const d = shape === 'fan' ? (Math.hypot(x, y + 16) > 24 || Math.hypot(x, y + 16) < 9 || Math.abs(x) > (y + 16) * 0.72 ? 2 : Math.hypot(x, y + 16) > 22 || Math.hypot(x, y + 16) < 11 || Math.abs(x) > (y + 16) * 0.72 - 2 ? 1 : 0)
          : shape === 'plum' ? Math.min(...[0, 1, 2, 3, 4].map((k) => Math.hypot(x - 5 * Math.sin(k * 1.257), y + 5 * Math.cos(k * 1.257)))) - 3.4 : Math.max(Math.abs(x) * 0.866 + Math.abs(y) * 0.5, Math.abs(y)) - 7;
        if (d >= 2) continue;
        r(cx + x, 13 + y, 1, 1, d >= 1 ? bar : ((x + y) % 5 === 0 || (x - y) % 5 === 0) ? '#8a94a2' : mix(pane, '#ffffff', 0.25 + 0.03 * ((x * 7 + y * 3) % 4)));
      }
    };
    pierced(20, 'six'); pierced(116, 'fan'); pierced(209, 'plum');
    r(-8, -8, CW, 7, TILES[1])(-8, -8, CW, 1, TILES[0])(-8, -2, CW, 1, TILES[2])(-8, -11, CW, 3, TILES[2])(-8, -11, CW, 1, TILES[1]);      // 瓦
    for (let x = -8; x < CW; x += 5) r(x, -7, 1, 5, TILES[2])(x + 1, -3, 3, 2, TILES[0])(x + 2, -2, 1, 1, TILES[1]);
    if (white) for (let x = -8; x < CW - 8; x++) r(x, -13 - (Math.sin(x / 9) > 0.2 ? 1 : 0), 1, 4 + (Math.sin(x / 5) > 0.5 ? 2 : 0), x % 7 ? '#ffffff' : '#e4eef6');
    for (let i = 0; i < 70; i++) {                                                                       // 墙角爬上来的藤
      const k = G.hash2(i, 33), x = 150 + (i * 1.9) % 46 + k * 10, y = 24 - Math.pow(G.hash2(33, i), 0.7) * 34 * (1 - Math.abs(x - 178) / 44);
      if (x > 194 || white && i % 3) continue;
      r(x, y, 3, 2, q.vine[i % 2])(x, y, 1, 1, lit(q.vine[0], 0.3)); if (q.bloom && i % 6 === 0) r(x + 1, y, 2, 2, q.bloom)(x + 1, y, 1, 1, '#fff8e8');
    }
    b.g.fillStyle = 'rgba(40,34,60,0.2)'; b.g.fillRect(0, 32 + TOP + MORE, CW, 4); b.g.fillStyle = 'rgba(40,34,60,0.08)'; b.g.fillRect(0, 36 + TOP + MORE, CW, 3);
    // 篱笆：竹片一根挨一根，两道横杆
    const cane = (x, y, h, i) => r(x, y, 3, h, BAM[1])(x, y, 1, h, BAM[0])(x + 2, y, 1, h, BAM[2])(x, y + 4 + (i % 3) * 3, 3, 1, BAM[2])(x, y - 1, 3, 1, white ? '#ffffff' : BAM[0]);
    for (let y = 34, i = 0; y < F + 8; y += 8, i++) { r(W + 2, y, 6, 2, WOODD)(W + 3, y - 6, 4, 9, BAM[1])(W + 3, y - 6, 1, 9, BAM[0])(W + 6, y - 6, 1, 9, BAM[2])(W + 3, y - 7, 4, 1, white ? '#ffffff' : BAM[0]); }
    r(W + 1, 30, 1, F - 26, WOODL)(W + 8, 30, 1, F - 26, WOODD);
    b.g.fillStyle = 'rgba(40,34,60,0.18)'; b.g.fillRect(8, F + 14 + TOP + MORE, W + 10, 3);
    for (let x = -8, i = 0; x < W + 8; x += 4, i++) if (Math.abs(x + 1 - DOOR) > 15) cane(x, F - 4 - (i % 2), 18, i);
    for (const [x0, x1] of [[-8, DOOR - 15], [DOOR + 16, W + 8]]) for (const y of [F, F + 8]) r(x0, y, x1 - x0, 2, WOODL)(x0, y + 1, x1 - x0, 1, WOODD);
    return melt(b);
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
  /** 院子的底子：天、墙、地、篱笆。yard 见 G.Home.rooms，(x0, y0) 是它在画面上的左上角。 */
  Rm.yard = ({ x }, s) => {
    const { wg, cam, time } = G.Render, look = G.Year.look(s) || '', fest = G.Year.fest(s), x0 = x * TILE - 8 - cam.x, y0 = -TOP - MORE - cam.y;
    const c = land(look, G.Home.map.gates[1].y * TILE), from = TOP + MORE - 14;      // 地最费工夫：一进屋就画好，走到院门口不顿
    if (x0 > G.Render.w) return;
    wg.drawImage(sky(Rm.sky(s), look, Math.floor(time * 0.6) % 4, !!fest && fest.clear), x0, y0);
    wg.drawImage(c, 0, from, CW, CH - from, x0, y0 + from, CW, CH - from);
  };
  /** 院子里要排在人前头的：院门的两根柱子。 */
  Rm.posts = ({ x }, s) => [-22, 11].map((dx) => ({ sort: F + 15, c: post(G.Year.look(s) === 'snow', s.clock >= 18), x: x * TILE + DOOR + dx, y: F - 24 }));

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

  /** 院子上头飘的：雨、雪、花瓣、萤火虫，只落在院子里。 */
  Rm.air = ({ x }, s) => {
    const { wg, cam } = G.Render, x0 = x * TILE - cam.x;
    if (x0 > G.Render.w) return;
    const at = G.Year.sky(s);
    wg.save();
    wg.beginPath(); wg.rect(x0, -TOP - MORE - cam.y, CW - 8, CH); wg.clip();
    L.drift(G.Year.look(s), at, s.clock);
    if (at === '小雨') L.rain();
    wg.restore();
  };
})(globalThis.G = globalThis.G || {});
