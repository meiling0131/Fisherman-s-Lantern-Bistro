// 京城的画：城门楼、牌坊、客栈、擂台、小吃摊、夜市、贡院的号舍、桥头，树、车、路上的景。地面、城墙、满城的屋顶在 art/capitalland.js。
// 尺寸跟着地图里占的格子走，底边对齐，高出来的往上长。登记的每一项是什么意思，见 art/town.js 开头。规则和地图在 places/capital.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, K = A.kit, O = G.Objects.kit;
  const { awning, jar, fire, slow } = K, { hash2, clamp } = G, { lit, dim } = C, rgb = C.hex2rgb;
  const memo = Px.memo(), { out } = Px, FIRE = PAL.fire, INK = '#3a2c34';
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a', IRON = PAL.iron;
  // 瓦：暗、本、亮、最亮；墙；彩画
  const GILT = ['#a4641c', '#dc982c', '#f6c452', '#ffeb9c'], GREY = ['#4c5468', '#69738a', '#8791a6', '#aeb8c8'], JADE = ['#2c5f58', '#3f8878', '#62ae96', '#a8dcc0'], SNOW = ['#b4c6dc', '#e2ebf5', '#ffffff', '#ffffff'];
  const RED = ['#8a2f30', '#b8443a', '#d86450', '#f08a6a'], BRICK = ['#6c6e7a', '#888a96', '#a2a4ae', '#bcbec6'], BLUE = '#2f6f9a', TEAL = '#3f9a80', PAPER = '#f4e8cc';
  const each = (list, fn) => list.forEach((q) => fn(...q)), times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };

  // ---------- 屋顶 ----------
  /** 瓦垄上的一点：t 是一垄里从左到右 0 到 1，y 是第几排。 */
  const tile = (P, t, y) => P[Math.max(0, (t < 0.28 ? 2 : t < 0.68 ? 1 : 0) - (((y % 6) + 6) % 6 > 4 ? 1 : 0))];
  /** 飞檐：w 宽、h 高，屋脊占 top 成宽，越往下张得越开，两头翘起 lift 个像素。画布高 h + lift。 */
  const flying = (w, h, top, lift, cols, snow) => memo(`fly:${[w, h, top, lift, cols[1], snow ? 1 : 0]}`, () => {
    const P = cols.map(rgb), N = SNOW.map(rgb), m = w / 2, half = (k) => m * (top + (1 - top) * Math.pow(k, 1.8)), edge = rgb(dim(cols[0], 0.35));
    const c = Px.gen(w, h + lift, (x, y) => {
      const dx = x + 0.5 - m, u = Math.abs(dx) / m, v = y - lift + lift * Math.pow(u, 5), k = v / h;
      if (v < 0 || v >= h) return null;
      const far = half(k), d = far - Math.abs(dx);
      if (d < 0) return null;
      if (v >= h - 1) return edge;
      if (v >= h - 4) return ((x >> 1) % 2 ? P[v >= h - 2 ? 1 : 2] : P[v >= h - 2 ? 0 : 3]);                        // 檐口一溜瓦当
      const white = snow && v < h * 0.74 + 4 * hash2(x >> 2, w);
      if (v < 3) return (white ? N : P)[v < 1 ? 3 : v < 2 ? 2 : 0];                                                  // 正脊
      if (top < 0.95 && d < 3) return (white ? N : P)[d < 1 ? 0 : dx < 0 ? 3 : 2];                                    // 垂脊
      return tile(white ? N : P, (x % 4) / 4, Math.floor(v));
    });
    const g = c.getContext('2d'), a = Math.round(m - m * top);
    g.fillStyle = snow ? '#ffffff' : cols[3]; for (const x of [a, w - a - 3]) { g.fillRect(x, Math.max(0, lift - 3), 3, 3); g.fillRect(x + (x < m ? 0 : 1), Math.max(0, lift - 4), 2, 1); }      // 脊上两只吻兽
    return c;
  });
  /** 灰瓦的硬山顶，一般人家的。 */
  const gable = (w, h, snow, cols) => memo(`gable:${[w, h, snow ? 1 : 0, (cols || GREY)[1]]}`, () => {
    const P = (cols || GREY).map(rgb), N = SNOW.map(rgb), edge = rgb(dim((cols || GREY)[0], 0.35));
    return Px.gen(w, h, (x, y) => {
      if (y === h - 1) return edge;
      if (y > h - 4) return P[(x >> 1) % 2 ? 1 : 3];
      const Q = snow && y < h * 0.76 + 5 * hash2(x >> 2, w + h) ? N : P;
      if (y < 3) return Q[3 - y];
      if (x < 2 || x > w - 3) return Q[x === 0 || x === w - 1 ? 0 : 3];
      return tile(Q, (x % 4) / 4, y);
    });
  });

  // ---------- 木作 ----------
  const post = (b, x, y, h, w = 4) => b.r(x, y, w, h, RED[1]).r(x, y, 1, h, RED[3]).r(x + w - 1, y, 1, h, RED[0]);
  /** 檐下的彩画：蓝一段绿一段，描着金。 */
  const beam = (b, x, y, w, h = 5) => { b.r(x, y, w, h, BLUE); for (let i = 0; i < w; i += 16) b.r(x + i, y + 1, Math.min(8, w - i), h - 2, TEAL).r(x + i + 3, y + 1, 2, h - 2, GOLD); b.r(x, y, w, 1, '#7ac0d8').r(x, y + h - 1, w, 1, GILT[1]); };
  /** 一排斗拱。 */
  const bracket = (b, x, y, w) => { b.r(x, y, w, 3, '#24505e'); for (let i = 1; i < w - 1; i += 4) b.r(x + i, y, 3, 1, TEAL).r(x + i, y + 1, 1, 2, GOLD).r(x + i + 1, y + 1, 1, 1, '#7ac0d8'); };
  /** 红灯笼，r 多大。 */
  const lamp = (b, x, y, r = 3) => b.r(x, y, 1, 2, WOODD).r(x - 1, y + 2, 3, 1, GOLD).ell(x + 0.5, y + 3 + r, r + 0.6, r, '#e2402e').ell(x + 0.5, y + 3 + r, r * 0.4, r, '#ff9a5a').r(x - 1, y + 3 + r * 2, 3, 1, GOLD).r(x, y + 4 + r * 2, 1, 2, GOLD);
  /** 格子窗，夜里透着光。 */
  const lattice = (b, x, y, w, h) => { b.r(x - 1, y - 1, w + 2, h + 2, RED[0]).r(x, y, w, h, '#ffe2a0').r(x, y, w, 1, '#fff6d0'); for (let i = 2; i < w; i += 3) b.r(x + i, y, 1, h, '#b0604a'); for (let j = 3; j < h; j += 4) b.r(x, y + j, w, 1, '#b0604a'); };
  // 招牌上的字，七个点见方
  const WORD = {
    店: ['...x...', 'xxxxxxx', 'x..x...', 'x..xxx.', 'x.xxxxx', 'x.x...x', 'x.xxxxx'], 京: ['...x...', 'xxxxxxx', '..xxx..', '..x.x..', '..xxx..', 'x..x..x', 'x.xx..x'], 城: ['.x...x.', '.x.xxxx', 'xxxx.x.', '.x.xxx.', '.x.x.xx', '.xxx.x.', 'xx.x.xx'], 茶: ['.x...x.', 'xxxxxxx', '.x.x.x.', '..x.x..', 'xxxxxxx', '...x...', 'x..x..x'],
    酒: ['x.xxxxx', '...x.x.', 'x.xxxxx', '..xx.xx', '.xx...x', 'x.xxxxx', 'x.xxxxx'], 鱼: ['..xxx..', '.x..x..', 'xxxxxxx', 'x..x..x', 'xxxxxxx', 'x..x..x', 'xxxxxxx'], 金: ['...x...', '..x.x..', 'xx...xx', '.xxxxx.', '...x...', '.x.x.x.', 'xxxxxxx'], 贡: ['xxxxxxx', '...x...', 'xxxxxxx', '.x...x.', '.x.x.x.', '...x...', 'xxx.xxx'], 院: ['xx..x..', 'x.xxxxx', 'xxx...x', 'x..xxx.', 'x.xxxxx', 'xx.x.x.', 'x.xx.xx'], 榜: ['.x..x..', 'xxxxxxx', '.x.x.x.', 'xxxxxxx', 'xx.xxxx', '.x.x..x', '.xx..xx'],
  };
  const write = (b, word, x, y, ink) => WORD[word].forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'x') b.p(x + i, y + j, ink); });
  /** 匾：字横着写。 */
  const board = (b, x, y, words, ground, ink) => { const w = words.length * 9 + 3; b.r(x, y, w, 11, GILT[1]).r(x, y, w, 1, GILT[3]).r(x + 1, y + 1, w - 2, 9, ground); [...words].forEach((c, i) => write(b, c, x + 2 + i * 9, y + 2, ink)); };
  const bricks = (b, x, y, w, h, P = BRICK) => { b.r(x, y, w, h, P[1]); for (let j = 0; j < h; j += 5) { b.r(x, y + j, w, 1, P[2]).r(x, y + j + 4, w, 1, P[0]); for (let i = (j / 5) % 2 ? 6 : 0; i < w; i += 12) b.r(x + i, y + j, 1, 5, P[0]); } };
  const who = (look, dir) => S.char(look)[dir || 'down'][0];
  /** 热气：两帧来回。 */
  const steam = (b, x, y, f) => b.p(x + f, y, '#fff8e8').p(x + 1 - f, y - 2, '#fff8e8').p(x + f, y - 4, '#fff8e8');

  // ---------- 城门楼 ----------
  /** 一座城楼：两层飞檐，w 是大檐多宽。画在 b 上，底边中点在 (cx, by)。瓦换了颜色的，不挂「京城」的匾。 */
  function tower(b, cx, by, w, snow, cols) {
    const n = w - 40, x = cx - n / 2, up = w - 66, X = cx - up / 2, h1 = 32, r1 = flying(w, 20, 0.72, 6, cols || GILT, snow), r2 = flying(w - 18, 34, 0.42, 8, cols || GILT, snow);
    b.r(x, by - h1, n, h1, RED[0]).r(x, by - h1, n, 5, '#5a2026');
    const bays = Math.max(3, Math.round(n / 22)), step = n / bays;
    times(bays, (i) => { const q = Math.round(x + i * step); if (i === (bays - 1) / 2) O.doorAt(b, q + 5, by - 20, Math.round(step) - 7, 20, RED[1]); else lattice(b, q + 6, by - 20, Math.round(step) - 9, 11); });
    times(bays + 1, (i) => post(b, Math.round(x + i * step) - 2, by - h1, h1));
    beam(b, x - 2, by - h1 + 2, n + 4); bracket(b, x - 4, by - h1 - 1, n + 8);
    const y2 = by - h1 - 14, h2 = 20;
    b.r(X, y2 - h2, up, h2 + 4, RED[0]); const k = Math.max(3, Math.round(up / 20)), s2 = up / k; times(k, (i) => lattice(b, Math.round(X + i * s2) + 5, y2 - h2 + 9, Math.round(s2) - 8, 8)); times(k + 1, (i) => post(b, Math.round(X + i * s2) - 2, y2 - h2, h2 + 2));
    beam(b, X - 2, y2 - h2 + 1, up + 4); bracket(b, X - 4, y2 - h2 - 2, up + 8);
    b.put(r1, cx - w / 2, by - h1 - 24).put(r2, cx - (w - 18) / 2, y2 - h2 - 42);
    if (!cols) board(b, cx - 10, y2 - h2 + 6, '京城', '#23486e', GOLD);
  }
  const gate = (snow) => memo('gate:' + snow, () => {
    const W = 176, H = 190, b = Px.brush(W, H), top = 126;
    bricks(b, 0, top - 14, W, 14, BRICK.map((c) => lit(c, 0.16)));                      // 城台顶上
    tower(b, 88, top - 1, 148, snow);
    bricks(b, 0, top + 12, W, H - top - 12);
    for (let x = 0; x < W; x += 16) b.r(x, top, 11, 13, BRICK[2]).r(x, top, 11, 2, snow ? '#ffffff' : BRICK[3]).r(x + 10, top + 2, 1, 11, BRICK[0]).r(x + 4, top + 5, 3, 4, INK).r(x + 11, top + 8, 5, 5, BRICK[1]).r(x + 11, top + 8, 5, 1, BRICK[3]);      // 垛口
    b.r(0, H - 4, W, 4, BRICK[0]);
    for (let i = 0; i < 48; i++) { const h = Math.round(18 + Math.sqrt(1 - Math.pow((i - 23.5) / 24, 2)) * 22); b.clear(64 + i, H - h, 1, h); b.g.fillStyle = 'rgba(38,24,44,.62)'; b.g.fillRect(64 + i, H - h, 1, h); b.r(64 + i, H - h - 3, 1, 3, i % 6 ? BRICK[3] : BRICK[0]); }      // 门洞
    each([[60, 0], [112, 0]], (x) => b.r(x, H - 20, 4, 20, BRICK[3]).r(x + 3, H - 20, 1, 20, BRICK[0]));
    lamp(b, 58, H - 40, 4); lamp(b, 117, H - 40, 4);
    return out(b);
  });

  // ---------- 牌坊 ----------
  const arch = (snow) => memo('arch:' + snow, () => {
    const W = 226, H = 74, b = Px.brush(W, H), xs = [6, 56, 164, 214];
    xs.forEach((x, i) => { const y = i % 3 ? 14 : 28; post(b, x, y, H - y - 8, 6); b.ell(x + 3, H - 8, 6, 5, BRICK[3]).ell(x + 3, H - 7, 4, 3, BRICK[2]).r(x - 4, H - 6, 14, 6, BRICK[2]).r(x - 4, H - 6, 14, 1, '#e4e4e8').r(x - 4, H - 1, 14, 1, BRICK[0]); });      // 柱子和抱鼓石
    each([[4, 34, 60], [162, 34, 60]], (x, y, w) => { b.r(x, y, w, 10, RED[1]).r(x, y + 9, w, 1, RED[0]); beam(b, x, y - 5, w, 6); beam(b, x, y + 9, w, 5); times(5, (i) => b.r(x + 6 + i * 11, y + 2, 6, 6, i % 2 ? TEAL : BLUE).r(x + 8 + i * 11, y + 4, 2, 2, GOLD)); bracket(b, x, y - 8, w); });
    b.r(54, 22, 118, 14, RED[1]).r(54, 35, 118, 1, RED[0]); beam(b, 54, 18, 118, 6); beam(b, 54, 35, 118, 6); bracket(b, 54, 15, 118);
    times(4, (i) => b.r(62 + i * 11, 25, 7, 8, i % 2 ? BLUE : TEAL).r(64 + i * 11, 27, 3, 4, GOLD).r(124 + i * 11, 25, 7, 8, i % 2 ? TEAL : BLUE).r(126 + i * 11, 27, 3, 4, GOLD));
    board(b, 103, 24, '京城', '#23486e', GOLD);
    const s = flying(68, 14, 0.7, 5, GILT, snow), m = flying(132, 15, 0.8, 5, GILT, snow);
    b.put(s, -4, 9).put(s, W - 64, 9).put(m, 47, -3);
    lamp(b, 78, 40, 4); lamp(b, 147, 40, 4); lamp(b, 33, 47, 3); lamp(b, 192, 47, 3);
    return out(b);
  });

  // ---------- 客栈 ----------
  /** 金榜鱼：金底黑鱼，从头糊到尾。 */
  const goldfish = (b, x, y) => b.r(x, y, 50, 19, GILT[0]).r(x + 1, y + 1, 48, 17, GILT[2]).r(x + 1, y + 1, 48, 1, GILT[3]).r(x + 3, y + 3, 44, 13, '#ffe9a8').ell(x + 23, y + 9.5, 11, 5, '#2a2430').ell(x + 21, y + 8, 8, 2.4, '#4a4252').r(x + 33, y + 8, 3, 3, '#2a2430').line(x + 35, y + 8, x + 41, y + 4, '#2a2430').line(x + 35, y + 9, x + 41, y + 5, '#2a2430').line(x + 35, y + 10, x + 41, y + 14, '#2a2430').line(x + 35, y + 11, x + 41, y + 15, '#2a2430').r(x + 40, y + 5, 2, 10, '#2a2430').r(x + 14, y + 7, 3, 3, '#fff').p(x + 15, y + 8, INK).r(x + 11, y + 11, 3, 1, '#ffe9a8').p(x + 24, y + 12, '#e2602a').p(x + 28, y + 9, '#e2602a').p(x + 20, y + 13, '#e2602a');
  const inn = (snow, f) => memo(`inn:${snow}:${f}`, () => {
    const W = 166, H = 130, b = Px.brush(W, H), y1 = H - 46, y2 = y1 - 38;
    b.r(8, y1, 150, 46, '#7a4a3c').r(8, y1, 150, 7, '#54302c'); bricks(b, 8, H - 10, 150, 10);
    b.r(48, y1 + 6, 70, 40, '#5a342e').r(52, y1 + 14, 62, 26, '#8a5a3c').r(52, y1 + 14, 62, 1, '#c98f58');                          // 敞着的店堂：里头的桌子、楼梯
    times(6, (i) => b.r(92 + i * 4, y1 + 34 - i * 4, 22 - i * 4, 4, i % 2 ? WOOD : WOODL)); each([[58, 34], [76, 32]], (x, y) => b.r(x, y1 + y, 14, 2, WOODL).r(x + 2, y1 + y + 2, 2, 8, WOODD).r(x + 10, y1 + y + 2, 2, 8, WOODD).r(x + 3, y1 + y - 3, 3, 3, '#7fb0c8').p(x + 9, y1 + y - 1, '#fff'));
    lattice(b, 14, y1 + 12, 13, 18); lattice(b, 31, y1 + 12, 13, 18); lattice(b, 122, y1 + 12, 13, 18); lattice(b, 139, y1 + 12, 13, 18);
    each([[8], [46], [116], [154]], (x) => post(b, x, y1, 46));
    b.r(12, y2, 142, 38, '#8a5644').r(12, y2, 142, 6, '#54302c'); times(6, (i) => lattice(b, 18 + i * 24, y2 + 9, 14, 13)); times(7, (i) => post(b, 11 + i * 23 + (i > 3 ? 1 : 0), y2, 38, 3));
    b.r(8, y1 - 13, 150, 2, WOODL).r(8, y1 - 4, 150, 3, WOOD).r(8, y1 - 4, 150, 1, PALE); for (let x = 9; x < 157; x += 5) b.r(x, y1 - 11, 2, 8, RED[2]).r(x + 1, y1 - 11, 1, 8, RED[0]);                          // 楼上的栏杆
    beam(b, 8, y1 + 2, 150, 6); beam(b, 10, y2 + 1, 146, 5); bracket(b, 8, y2 - 2, 150);
    b.put(flying(166, 38, 0.66, 8, GREY, snow), 0, y2 - 42);
    b.put(flying(166, 11, 0.93, 4, GREY, snow), 0, y1 - 10);
    b.r(56, y1 - 24, 1, 6, WOODD).r(108, y1 - 24, 1, 6, WOODD); goldfish(b, 58, y1 - 21);
    each([[20, 0], [142, 0]], (x) => lamp(b, x, y1 + 3, 4)); each([[52, 1], [111, 1]], (x) => lamp(b, x, y1 + 5, 3));
    b.r(2, y2 + 6, 9, 2, WOODD).r(2, y2 + 8, 11, 34, '#2f5f96').r(2, y2 + 8, 11, 1, '#7ab0d8').r(2 + f, y2 + 42, 10, 2, '#24486e').r(3, y2 + 9, 1, 31, '#4f86b8'); write(b, '酒', 4, y2 + 14, PAPER); write(b, '店', 4, y2 + 25, PAPER);
    return out(b);
  });
  /** 胡掌柜站在小柜台后头，手边一把算盘。 */
  const host = (f) => memo('host:' + f, () => { const b = Px.brush(34, 34); b.put(who(A.LOOKS.capitalhu), 9, 0 + f).r(0, 17, 34, 17, WOOD).r(0, 17, 34, 3, PALE).r(0, 19, 34, 1, WOODL).r(0, 32, 34, 2, WOODD); times(4, (i) => b.r(3 + i * 8, 22, 5, 8, WOODL).r(3 + i * 8, 22, 5, 1, PALE)); b.r(3, 14, 11, 4, WOODD).r(4, 15, 9, 1, '#e2b04a').r(4, 16, 3, 1, '#e2b04a').r(9, 16, 4, 1, '#e2b04a').r(23, 13, 7, 5, '#fff3dc').r(23, 13, 7, 1, '#fff').r(24, 15, 5, 1, '#8a7a6a').line(29, 10, 27, 13, INK); return out(b); });

  // ---------- 市集、小吃 ----------
  const market = (snow, f) => memo(`market:${snow}:${f}`, () => {
    const W = 118, H = 82, b = Px.brush(W, H), y1 = 32;
    b.r(6, y1, 106, 50, '#6a3f36').r(6, y1, 106, 6, '#4a2a2a');
    each([[12, '#d8604a'], [22, '#e8b84a'], [32, '#5f9a8a'], [84, '#7a6ab8'], [94, '#e08a9a'], [102, '#4f86a8']], (x, c) => b.r(x, y1 + 8, 8, 22, c).r(x, y1 + 8, 2, 22, lit(c, 0.35)).r(x + 6, y1 + 8, 2, 22, dim(c, 0.2)).r(x, y1 + 28 - (x % 3), 8, 1, GOLD));                       // 挂着的绸缎
    b.r(44, y1 + 8, 34, 24, WOODD); for (let j = 0; j < 3; j++) times(4, (i) => { const c = ['#c8a468', '#a8542e', '#e8dcc8', '#6a8f5a'][(i + j) % 4]; b.r(45 + i * 8, y1 + 9 + j * 8, 7, 7, WOOD).r(45 + i * 8, y1 + 9 + j * 8, 7, 1, WOODL); if (j < 2) jar(b, 48 + i * 8, y1 + 15 + j * 8, 2.4, c); else b.p(48 + i * 8, y1 + 28, GOLD); });      // 一墙的料抽屉
    b.put(who({ skin: 1, hair: 1, style: 'bun', shirtColor: '#4f8a72', pantsColor: '#345a4a', cut: 'dress' }), 52, y1 + 11 + f);
    each([[4], [38], [80], [110]], (x) => post(b, x, y1, 50));
    beam(b, 4, y1 + 1, 110, 6); bracket(b, 4, y1 - 2, 110); b.put(flying(118, 30, 0.82, 6, JADE, snow), 0, 0);
    b.r(4, 66, 110, 16, WOOD).r(4, 66, 110, 2, PALE).r(4, 80, 110, 2, WOODD); times(9, (i) => b.r(6 + i * 12, 69, 10, 10, WOODL).r(6 + i * 12, 69, 10, 1, PALE));
    each([[8, '#f0dcb0', '#fff6dc'], [24, '#6a3420', '#a05a34'], [84, '#4a3a3a', '#7a6a6a'], [100, '#e8503a', '#ff9a7a']], (x, c, l) => b.r(x, 60, 13, 7, WOODD).r(x, 60, 13, 1, WOODL).ell(x + 6.5, 60, 5.6, 2.6, c).ell(x + 5, 59, 2.6, 1.2, l));
    lamp(b, 20, y1 + 6, 3); lamp(b, 97, y1 + 6, 3); board(b, 48, y1 - 1, '茶酒', '#5a2026', GOLD);
    return out(b);
  });
  const SNACK = [
    { a: '#fff3dc', c: '#4f86a8', look: { skin: 1, hair: 4, style: 'bun', shirtColor: '#c86f8a', pantsColor: '#7a4f7a', cut: 'dress', apron: true } }, { a: '#fff3dc', c: '#d2453a', look: { skin: 2, hair: 1, style: 'short', shirtColor: '#5f8a5a', pants: 1, apron: true, hat: 'band', hatColor: '#f4ecd8' } },
    { a: '#ffe9b0', c: '#3f8878', look: { skin: 1, hair: 1, style: 'short', shirtColor: '#6a7488', pants: 1, apron: true, hat: 'cap', hatColor: '#3a4a50', beard: true } }, { a: '#fff3dc', c: '#d8862e', look: { skin: 2, hair: 0, style: 'long', shirtColor: '#e8a83c', pantsColor: '#a8542e', cut: 'dress', apron: true } },
  ];
  /** 四个小吃摊：点心、煎的、一把大铜壶、炒栗子。 */
  const snack = (v, f) => memo(`snack:${v}:${f}`, () => {
    const W = 54, H = 42, b = Px.brush(W, H), q = SNACK[v];
    b.r(2, 8, 3, 34, WOOD).r(2, 8, 1, 34, WOODL).r(49, 8, 3, 34, WOOD).r(49, 8, 1, 34, WOODL).put(who(q.look), 19, 7 + (f && v % 2 ? 1 : 0));
    b.r(1, 27, 52, 14, WOOD).r(1, 27, 52, 2, PALE).r(1, 39, 52, 2, WOODD); for (let i = 5; i < 52; i += 8) b.r(i, 30, 1, 9, WOODD); b.r(18, 30, 17, 8, q.c).r(18, 30, 17, 1, lit(q.c, 0.4));
    if (v === 0) { each([[5, 23], [14, 23], [38, 23]], (x, y) => b.r(x, y + 3, 9, 1, '#a8cce0').r(x + 1, y + 2, 7, 1, '#fff')); times(3, (i) => b.ell(7 + i * 2.4, 22.6 - (i % 2) * 2, 1.7, 1.5, '#d8a45a').ell(17 + i * 2.4, 22.6 - (i % 2) * 2, 1.7, 1.6, '#fffaf0').p(17 + i * 2, 21 - (i % 2) * 2, '#e8403a').ell(41 + i * 2.2, 22.4 - (i % 2) * 2, 1.7, 1.6, '#e08a2e')); }
    if (v === 1) { b.ell(12, 26, 9, 2.4, IRON).ell(12, 25.2, 7.6, 1.7, '#4a4656'); times(4, (i) => b.r(6 + i * 3, 24 + (i % 2), 3, 1, i % 2 ? '#f0b8a0' : '#e08a70')); b.ell(42, 24, 7, 3, '#d8a048').ell(41, 23, 5, 2, '#f4cc7a'); times(5, (i) => b.p(37 + i * 2, 22 + (i % 2), '#fff6dc')); steam(b, 10, 22, f); }
    if (v === 2) { b.ell(12, 20, 8, 8, '#a8622a').ell(10.6, 18, 6, 6, '#dc9448').ell(9, 15, 2.4, 2.6, '#ffdc9a').r(8, 9, 8, 3, '#a8622a').r(10, 6, 4, 3, '#dc9448').line(19, 18, 24, 12, '#a8622a').line(19, 19, 24, 13, '#dc9448').r(5, 26, 14, 2, '#7a4420').p(11, 24, FIRE[2]).p(13, 24, FIRE[1]); times(3, (i) => b.r(35 + i * 5, 24, 4, 3, i % 2 ? '#fff' : '#cfe4f4').p(36 + i * 5, 23, '#f6d88a')); steam(b, 24, 9, f); steam(b, 41, 20, 1 - f); }
    if (v === 3) { b.ell(13, 25, 10, 3.4, IRON).ell(13, 24, 8.4, 2.6, '#3a3238'); times(11, (i) => b.r(6 + (i * 5 + f * 2) % 14, 22 + (i * 3) % 4, 2, 2, i % 3 ? '#8a4a24' : '#c07a3c')); b.line(20, 24, 26, 15, WOODL); b.r(38, 16, 12, 11, '#8a5a44').r(38, 16, 12, 1, '#c8865a').r(41, 21, 6, 5, '#3a2430').r(42, 23, 4, 3, FIRE[f ? 1 : 2]).ell(41, 15, 3, 1.8, '#a8543a').ell(46, 14.6, 3, 1.8, '#c86a44').p(45, 14, '#ffd08a'); steam(b, 44, 12, f); }
    awning(b, 0, 2, W, 6, q.a, q.c);
    return out(b);
  });

  // ---------- 擂台 ----------
  /** 台子：红毡、四口灶、幕布。 */
  const stage = (snow, f) => memo(`stage:${snow}:${f}`, () => {
    const W = 136, H = 96, b = Px.brush(W, H);
    each([[3], [129]], (x) => post(b, x, 14, 66)); b.r(6, 18, 124, 34, '#8a2f3a'); for (let x = 6; x < 130; x += 6) b.r(x, 18, 2, 34, '#a83e46').r(x + 4, 18, 1, 34, '#6a2430');
    for (let i = 0; i < 124; i++) { const s = Math.round(5 * Math.abs(Math.sin(i / 124 * Math.PI * 4))); b.r(6 + i, 18, 1, 5 + s, '#e8b23a').p(6 + i, 23 + s, '#fff0a0').p(6 + i, 18, '#c88a24'); }                                                      // 金色的帷子
    b.ell(68, 37, 13, 9, GILT[1]).ell(68, 37, 11.6, 7.8, '#fff0c0').ell(66, 37, 6, 3, '#d8453a').r(72, 34, 2, 6, '#d8453a').p(63, 36, '#fff').r(66, 35, 1, 4, '#ff9a7a');      // 幕上一条红鱼
    beam(b, 2, 12, 132, 6); bracket(b, 0, 9, 136); b.put(flying(136, 11, 0.94, 5, JADE, snow), 0, -5);
    for (let y = 0; y < 30; y++) b.r(2 - (y >> 4), 52 + y, 132 + (y >> 3), 1, y % 7 === 6 ? '#a8362e' : '#cc4a3c'); b.r(0, 52, 136, 1, '#e8806a').r(8, 54, 120, 1, GOLD).r(8, 79, 120, 1, GOLD).r(8, 54, 1, 26, GOLD).r(127, 54, 1, 26, GOLD);
    times(4, (i) => { const x = 14 + i * 29; b.r(x, 60, 21, 13, '#8a8a94').r(x, 60, 21, 2, '#c4c4cc').r(x, 72, 21, 1, '#5a5a66').r(x + 7, 66, 7, 6, '#3a2430').r(x + 8, 68, 5, 4, FIRE[(i + f) % 2 ? 1 : 2]).ell(x + 10.5, 59, 8, 2.8, IRON).ell(x + 10.5, 58.2, 6.6, 2, '#3a3644').line(x + 18, 58, x + 24, 55, WOOD); });
    b.r(0, 82, 136, 14, WOOD).r(0, 82, 136, 2, PALE).r(0, 94, 136, 2, WOODD); for (let x = 4; x < 136; x += 9) b.r(x, 84, 1, 10, WOODD); b.r(54, 82, 28, 5, WOODL).r(54, 82, 28, 1, PALE).r(52, 87, 32, 5, WOODL).r(52, 87, 32, 1, PALE).r(50, 92, 36, 4, WOODL).r(50, 92, 36, 1, PALE);
    each([[12, 0], [122, 0]], (x) => lamp(b, x, 18, 5));
    return out(b);
  });
  const gong = (f) => memo('gong:' + f, () => { const b = Px.brush(32, 40); post(b, 2, 4, 36, 3); post(b, 27, 4, 36, 3); b.r(0, 3, 32, 3, RED[2]).r(0, 3, 32, 1, RED[3]).r(0, 1, 3, 3, GOLD).r(29, 1, 3, 3, GOLD).r(12, 6, 1, 3, INK).r(19, 6, 1, 3, INK).ell(16 + f, 19, 10.4, 10.4, GILT[0]).ell(15.6 + f, 18.6, 9, 9, GILT[1]).ell(15 + f, 18, 6.4, 6.4, GILT[2]).ell(15 + f, 18, 2.6, 2.6, GILT[3]).r(1, 37, 7, 3, WOODD).r(24, 37, 7, 3, WOODD).line(24, 31, 29, 24, WOODL).r(22, 30, 4, 4, '#e8503a'); return out(b); });
  /** 三位街坊的桌子：红桌围，三块牌子。 */
  const judges = () => memo('judges', () => { const b = Px.brush(38, 46); times(3, (i) => b.r(3 + i * 12, 14, 8, 14, WOODD).r(3 + i * 12, 14, 8, 2, WOODL)); b.r(0, 26, 38, 4, PALE).r(0, 29, 38, 1, WOOD).r(0, 30, 38, 16, RED[1]).r(0, 30, 38, 2, RED[2]).r(0, 43, 38, 1, GOLD).r(0, 45, 38, 1, RED[0]); times(3, (i) => b.r(4 + i * 12, 19, 7, 8, PAPER).r(4 + i * 12, 19, 7, 1, '#fff').r(6 + i * 12, 21, 3, 4, '#d8453a').r(7 + i * 12, 27, 1, 1, WOODD).ell(7.5 + i * 12, 37, 3, 3, GILT[1])); return out(b); });

  // ---------- 街上零碎 ----------
  const lion = (v) => memo('lion:' + v, () => { const b = Px.brush(18, 28), q = BRICK; b.r(1, 18, 16, 10, q[2]).r(1, 18, 16, 2, '#dcdce2').r(1, 26, 16, 2, q[0]).r(4, 21, 10, 3, q[1]).ell(9, 13, 5.4, 6, q[2]).ell(8, 12, 4, 5, q[3]).ell(8.6, 6, 6, 5.4, q[1]).ell(8.2, 5.8, 5, 4.6, q[3]); each([[3, 3], [6, 1], [10, 1], [13, 3], [14, 6], [3, 8]], (x, y) => b.ell(x, y, 1.6, 1.6, q[2]).p(x - 1, y - 1, '#e4e4ea')); b.p(6, 6, INK).p(10, 6, INK).r(7, 8, 3, 2, '#8a4a4a').r(7, 8, 3, 1, INK).r(4, 15, 3, 4, q[3]).r(10, 15, 3, 4, q[2]).ell(13, 17, 2, 2, q[3]); return v ? Px.flipX(out(b)) : out(b); });
  const cote = (f) => memo('cote:' + f, () => { const b = Px.brush(34, 42), g = '#8a94a8'; b.r(8, 26, 3, 16, WOOD).r(23, 26, 3, 16, WOOD).r(4, 10, 26, 17, WOODL).r(4, 10, 26, 1, PALE).r(4, 26, 26, 1, WOODD); times(3, (i) => b.ell(9.5 + i * 8, 15, 2.6, 2.8, '#4a3034').ell(9.5 + i * 8, 23, 2.6, 2.8, '#4a3034')); b.put(gable(34, 11, false), 0, 0); each([[8, 14, '#ffffff'], [24, 22, g], [f ? 27 : 26, 7, g], [2, 9, '#e8ecf2'], [14, 38, g]], (x, y, c) => b.ell(x + 1, y, 2.6, 1.6, c).r(x - 2, y - 3, 2, 3, c).p(x - 3, y - 2, '#f0a040').p(x - 2, y - 3, INK).r(x + 3, y, 2, 1, dim(c, 0.3))); return out(b); });
  const desk = () => memo('desk', () => { const b = Px.brush(48, 30); b.r(0, 13, 48, 3, PALE).r(0, 15, 48, 2, WOODL).r(3, 17, 3, 13, WOOD).r(42, 17, 3, 13, WOOD).r(6, 20, 36, 1, WOODD).r(3, 9, 22, 6, '#fffaf0').r(3, 14, 22, 1, '#d8c8a8'); write(b, '鱼', 5, 7, INK); b.r(15, 9, 7, 1, INK).r(18, 9, 1, 5, INK).r(28, 11, 6, 3, '#4a4a5a').r(29, 11, 4, 1, INK).r(36, 6, 5, 8, '#7fb0c8').r(36, 6, 1, 8, '#cfe8f4').line(37, 1, 38, 6, WOODL).line(40, 0, 39, 6, WOODL).r(36, 0, 2, 2, INK); each([[7, 19, '#c8483a'], [18, 21, '#2f5f96'], [30, 19, '#4a3a34']], (x, y, c) => b.r(x, y, 10, 11, c).r(x, y, 10, 1, lit(c, 0.4)).r(x + 3, y + 3, 4, 1, GOLD).r(x + 4, y + 3, 1, 5, GOLD).r(x + 3, y + 6, 4, 1, GOLD)); return out(b); });
  const oven = (f) => memo('oven:' + f, () => { const b = Px.brush(38, 46); bricks(b, 2, 14, 34, 32, ['#7a3f34', '#b8644a', '#d88a68', '#f0b090']); b.r(0, 11, 38, 4, '#8a5a48').r(0, 11, 38, 1, '#d8a080').r(12, 2, 14, 10, '#8a5a48').r(12, 2, 3, 10, '#b8806a').r(10, 0, 18, 3, '#6a3f38'); for (let i = 0; i < 22; i++) { const h = Math.round(9 + Math.sqrt(1 - Math.pow((i - 10.5) / 11, 2)) * 11); b.r(8 + i, 42 - h, 1, h, '#2e1a22'); } b.r(8, 22, 22, 1, IRON); times(3, (i) => b.r(11 + i * 7, 23, 1, 2, IRON).ell(11.5 + i * 7, 29, 2.8, 4.4, ['#b85a26', '#d87a34', '#a84a1e'][i]).ell(10.8 + i * 7, 27.6, 1.2, 2.2, '#f8b46a')); times(6, (i) => b.r(9 + i * 3 + (i + f) % 2, 38 - (i * 5 + f * 3) % 4, 2, 5, FIRE[(i + f) % 3 + 1])); b.r(6, 42, 26, 2, '#8a5a48'); steam(b, 18, -1 + 6, f); return out(b); });
  const tea = (f) => memo('tea:' + f, () => { const b = Px.brush(38, 40); b.r(2, 8, 2, 32, WOOD).r(34, 8, 2, 32, WOOD).r(0, 26, 38, 3, PALE).r(0, 28, 38, 1, WOODL).r(2, 29, 34, 11, WOOD).r(2, 38, 34, 2, WOODD).ell(11, 20, 5.6, 5, '#a8622a').ell(10, 19, 4, 3.6, '#e0a050').line(16, 20, 20, 16, '#a8622a').r(9, 13, 4, 3, '#a8622a').line(6, 16, 11, 11, INK).line(11, 11, 16, 16, INK); times(3, (i) => b.r(23 + i * 4, 23, 3, 3, i % 2 ? '#7fb0c8' : '#fff').p(24 + i * 4, 22, '#c8a04a')); awning(b, 0, 2, 38, 5, '#f4e8cc', '#4f8a72'); b.r(13, 30, 11, 9, '#f4e8cc'); write(b, '茶', 15, 31, '#4a6a4a'); steam(b, 21, 14, f); return out(b); });

  // ---------- 灶房 ----------
  const curtain = () => memo('curtain', () => { const b = Px.brush(36, 34); post(b, 0, 4, 30); post(b, 32, 4, 30); b.r(0, 2, 36, 5, RED[2]).r(0, 2, 36, 1, RED[3]).r(4, 7, 28, 22, '#2f5f96'); times(4, (i) => b.r(4 + i * 7, 7, 1, 22, '#24486e').r(5 + i * 7, 7, 1, 21, '#4f86b8').p(4 + i * 7, 28, '#2a1c2a')); b.ell(18, 17, 6.6, 6.6, PAPER); write(b, '鱼', 15, 14, '#24486e'); return out(b); });
  /** 他下厨的那口灶：锅底一圈黑，没人舍得刷。 */
  const stove = (f, on) => memo(`stove:${f}:${on}`, () => {
    const b = Px.brush(50, 38); bricks(b, 0, 16, 50, 22, ['#7a4a3c', '#b0705a', '#cc9074', '#e0b090']); b.r(0, 14, 50, 4, '#c8c0b8').r(0, 14, 50, 1, '#f0e8dc');
    b.r(38, 0, 9, 15, '#8a5a48').r(38, 0, 3, 15, '#b8806a').r(37, 0, 11, 2, '#6a3f38').r(9, 24, 12, 11, '#2e1a22').r(29, 26, 9, 9, '#2e1a22').r(30, 32, 7, 3, '#6a3a2a');
    if (on) times(4, (i) => b.r(10 + i * 3, 29 - (i + f) % 2 * 2, 2, 6, FIRE[(i + f) % 3 + 1])); else b.r(10, 32, 10, 3, '#e2602a').r(12, 32, 3, 1, FIRE[1]);
    b.ell(15, 14, 11, 4, '#17121a').ell(15, 12.4, 10.4, 3, IRON).ell(15, 12, 8.6, 2, '#2a2430').r(3, 14, 24, 2, '#17121a').ell(33, 13, 6, 2, '#8a5a34').ell(33, 12, 5, 1.4, WOODL).r(32, 9, 2, 3, WOODD);
    each([[1, 3], [5, 1]], (x, y) => b.r(x, y, 1, 8, WOOD).r(x - 1, y + 7, 3, 3, IRON)); steam(b, 12, 8, f);
    return out(b);
  });
  const note = () => memo('note', () => { const b = Px.brush(14, 18); b.r(0, 0, 14, 17, '#e8d4a0').r(0, 0, 14, 1, '#fff6d8').r(12, 14, 2, 3, '#c8a868').r(6, 0, 2, 2, '#d8302e'); each([[2, 3, 8], [2, 6, 10], [2, 9, 6], [2, 12, 7]], (x, y, w) => b.r(x, y, w, 1, '#6a4a3a')); b.ell(9, 10, 2, 1.6, 'rgba(150,90,30,.45)').ell(4, 7, 1.4, 1.2, 'rgba(150,90,30,.4)').p(11, 4, '#8a5a2a'); return out(b); });
  const table = () => memo('table', () => { const b = Px.brush(80, 30); b.r(2, 22, 76, 3, WOODL).r(2, 24, 76, 1, WOODD).r(8, 25, 3, 5, WOODD).r(68, 25, 3, 5, WOODD).r(0, 8, 80, 8, PALE).r(0, 8, 80, 1, '#ffe4b8').r(0, 15, 80, 3, WOOD).r(4, 18, 3, 6, WOODD).r(73, 18, 3, 6, WOODD); b.ell(40, 11, 8, 2.6, '#fff').ell(40, 10.4, 5, 1.6, '#2a2430').r(45, 8, 2, 4, '#2a2430'); times(5, (i) => { const x = [6, 18, 27, 54, 68][i]; b.ell(x + 3, 12, 3.4, 1.8, '#7fb0c8').ell(x + 3, 11.4, 2.6, 1, '#fff').r(x + 7, 9, 1, 5, '#8a4a2a'); }); b.r(61, 5, 4, 6, '#c8483a').r(62, 3, 2, 2, '#c8483a').p(61, 6, '#ff9a7a'); return out(b); });
  const jars = () => memo('jars', () => { const b = Px.brush(34, 26); each([[9, 25, '#8a5034'], [25, 25, '#6a4438']], (x, y, c) => { jar(b, x, y, 8, c); b.ell(x, y - 17, 5, 2.4, '#d8453a').r(x - 5, y - 16, 10, 2, RED[0]); }); b.r(5, 13, 9, 9, PAPER); write(b, '酒', 6, 14, INK); return out(b); });
  const wood = () => memo('wood', () => { const b = Px.brush(18, 38); times(7, (j) => times(3, (i) => b.ell(4 + i * 5 + (j % 2), 35 - j * 5, 2.8, 2.6, [PALE, WOODL, '#e0b482'][(i + j) % 3]).ell(4 + i * 5 + (j % 2), 35 - j * 5, 1.4, 1.2, WOOD))); return out(b); });

  // ---------- 夜市 ----------
  /** 灯：样式、颜色，lit 是点着了没有。 */
  const shade = (b, x, y, kind, on) => {
    const q = (day, night) => (on ? night : day), G2 = q('#e8d8b4', '#fff6c8');
    b.r(x, y - 3, 1, 3, WOODD);
    if (kind === 0) b.ell(x + 0.5, y + 4, 5, 4.4, q('#c8584a', '#ff5a3a')).ell(x + 0.5, y + 4, 2.2, 4, q('#dc8a72', '#ffc46a')).r(x - 2, y - 1, 5, 1, GOLD).r(x - 2, y + 8, 5, 1, GOLD);
    else if (kind === 1) b.ell(x + 1, y + 4, 5.4, 3.2, q('#d88a4a', '#ff9a3a')).ell(x, y + 3.4, 3, 1.8, G2).r(x + 6, y + 1, 2, 6, q('#d88a4a', '#ff9a3a')).p(x - 3, y + 3, INK);                              // 鱼灯
    else if (kind === 2) b.ell(x + 0.5, y + 5, 4.4, 3.6, G2).ell(x - 1, y + 1, 1.4, 3, G2).ell(x + 2.6, y + 1, 1.4, 3, G2).p(x - 1, y + 4, '#d8453a').p(x + 2, y + 4, '#d8453a');                                      // 兔儿灯
    else if (kind === 3) { each([[-4, 5], [4, 5], [-2, 3], [2, 3], [0, 2]], (dx, dy) => b.ell(x + 0.5 + dx, y + dy + 2, 2, 3, q('#d89aa8', '#ff9ab0'))); b.ell(x + 0.5, y + 5, 2, 2, G2).r(x - 4, y + 9, 9, 1, q('#7aa07a', '#8adc8a')); }      // 莲花灯
    else b.r(x - 3, y, 7, 9, q('#7a9ab0', '#8ad0f0')).r(x - 2, y + 1, 5, 7, G2).r(x - 3, y, 7, 1, GOLD).r(x - 3, y + 8, 7, 1, GOLD);
  };
  const riddle = (on, f) => memo(`riddle:${on}:${f}`, () => {
    const b = Px.brush(68, 50); post(b, 0, 6, 44, 4); post(b, 64, 6, 44, 4); b.r(0, 4, 68, 4, RED[2]).r(0, 4, 68, 1, RED[3]).r(4, 22, 60, 2, WOOD).r(4, 22, 60, 1, WOODL).r(0, 1, 4, 4, GOLD).r(64, 1, 4, 4, GOLD);
    times(5, (i) => shade(b, 10 + i * 12, 11, (i * 3 + 1) % 5, on));
    times(6, (i) => { const x = 7 + i * 10 + ((i + f) % 2 ? 0 : (f ? 1 : 0)); b.r(x, 24, 5, 15, i % 2 ? '#f4c8b8' : PAPER).r(x, 24, 5, 1, '#fff').r(x + 1, 27, 3, 1, INK).r(x + 2, 29, 1, 3, INK).r(x + 1, 33, 3, 1, INK).p(x + 2, 35, INK); });
    b.r(2, 47, 64, 3, WOODD); return out(b);
  });
  const PEDDLER = { skin: 1, hair: 4, style: 'short', shirtColor: '#4a4a6a', pantsColor: '#34344e', cut: 'robe', hat: 'straw', beard: true };
  const swap = (f) => memo('swap:' + f, () => { const b = Px.brush(50, 38); b.put(who(PEDDLER), 17, f).r(0, 20, 50, 18, '#34406a').r(0, 20, 50, 3, '#5a6aa0').r(0, 36, 50, 2, '#22294a'); times(6, (i) => b.r(3 + i * 8, 26, 3, 3, GOLD).p(4 + i * 8, 27, '#34406a')); jar(b, 7, 21, 4, '#5f9ab8'); b.r(13, 17, 5, 4, '#a8d8c0').r(14, 18, 3, 2, '#6ab090').r(35, 15, 8, 6, WOODD).r(36, 16, 6, 4, '#e8c86a').p(39, 17, INK).line(45, 11, 45, 20, '#d8c4a0').ell(45, 11, 1.6, 2, '#e8503a').r(20, 29, 11, 8, PAPER).r(20, 29, 11, 1, '#fff').line(22, 32, 28, 32, '#d8453a').p(27, 31, '#d8453a').line(23, 35, 28, 35, '#2f6f9a').p(23, 34, '#2f6f9a'); return out(b); });
  /** 夜市的摊子：卖灯的、皮影、耍货、馄饨挑子。 */
  const booth = (v, on, f) => memo(`booth:${v}:${on}:${f}`, () => {
    const W = v === 3 ? 34 : 52, b = Px.brush(W, 42);
    if (v === 3) { b.put(who({ skin: 2, hair: 1, style: 'short', shirtColor: '#7a6a8a', pants: 1, apron: true, hat: 'band', hatColor: '#d8453a' }), 12, 9).r(0, 27, 34, 14, WOOD).r(0, 27, 34, 2, PALE).r(0, 39, 34, 2, WOODD).ell(9, 26, 8, 3, IRON).ell(9, 25, 6.6, 2.2, '#f4e8cc'); times(4, (i) => b.r(5 + (i * 3 + f) % 8, 24 + (i % 2), 2, 1, '#fff')); b.r(6, 32, 7, 6, '#2e1a22').r(7, 34, 5, 4, FIRE[f ? 1 : 2]); times(2, (i) => b.r(24 + i * 5, 24, 4, 3, '#7fb0c8').r(24 + i * 5, 24, 4, 1, '#fff')); steam(b, 8, 21, f); steam(b, 12, 18, 1 - f); b.line(2, 8, 2, 27, WOODD); shade(b, 3, 8, 0, on); return out(b); }
    b.r(1, 6, 3, 36, WOOD).r(48, 6, 3, 36, WOOD).r(1, 6, 1, 36, WOODL).r(48, 6, 1, 36, WOODL);
    if (v === 0) { b.put(who({ skin: 1, hair: 1, style: 'long', shirtColor: '#d87a8a', pantsColor: '#8a3a5a', cut: 'dress' }), 18, 17 + f).r(1, 34, 50, 8, WOOD).r(1, 34, 50, 2, PALE); times(4, (i) => shade(b, 8 + i * 12, 12, i, on)); times(3, (i) => shade(b, i > 1 ? 43 : 8 + i * 29, 25, (i + 2) % 5, on)); }
    if (v === 1) { b.r(4, 8, 44, 24, '#3a2430').r(6, 10, 40, 20, on ? '#ffe9a8' : '#e8dcc0').r(6, 10, 40, 1, on ? '#fffbe0' : '#fff'); const q = f ? 2 : 0; b.r(12 + q, 16, 4, 4, '#a8362e').r(11 + q, 20, 6, 6, '#2f6f5a').line(17 + q, 21, 21 + q, 18, '#a8362e').r(12 + q, 26, 1, 3, INK).r(15 + q, 26, 1, 3, INK).r(33 - q, 16, 4, 4, '#2f4a86').r(32 - q, 20, 6, 6, '#c87a2a').line(32 - q, 21, 28 - q, 17, '#2f4a86').r(33 - q, 26, 1, 3, INK).r(36 - q, 26, 1, 3, INK); b.r(0, 32, 52, 10, RED[1]).r(0, 32, 52, 2, RED[2]).r(0, 39, 52, 1, GOLD); }
    if (v === 2) { b.put(who({ skin: 2, hair: 2, style: 'short', shirtColor: '#5fa86a', pants: 1, hat: 'cap', hatColor: '#d8453a' }), 18, 12).r(1, 30, 50, 12, WOOD).r(1, 30, 50, 2, PALE).r(1, 40, 50, 2, WOODD); each([[8, '#fff3dc', '#d8453a'], [40, '#e8b84a', '#2f4a86']], (x, c, e) => b.ell(x, 17, 4.4, 5, c).r(x - 3, 15, 2, 2, INK).r(x + 1, 15, 2, 2, INK).r(x - 2, 19, 4, 1, e).p(x, 13, e)); each([[8, 28, '#e2483a'], [16, 27, '#5fb0e0'], [36, 27, '#f2c84a'], [44, 28, '#7ac86a']], (x, y, c) => { b.r(x, y - 1, 1, 6, WOODD); if (f) b.r(x - 2, y - 3, 5, 1, c).r(x, y - 5, 1, 5, c); else b.line(x - 2, y - 5, x + 2, y - 1, c).line(x + 2, y - 5, x - 2, y - 1, c); }); }
    awning(b, 0, 1, 52, 5, ['#fff3dc', '#e8d8f4', '#fff3dc'][v], ['#8a5a9a', '#5a4a8a', '#2f6f9a'][v]);
    return out(b);
  });
  const rope = () => memo('rope', () => { const b = Px.brush(12, 76); each([[2, 4], [2, 34], [2, 64]], (x, y) => post(b, x + 2, y, 12, 4)); times(2, (j) => { for (let i = 0; i < 20; i++) b.p(6 + Math.round(3 * Math.sin(i / 19 * Math.PI)), 14 + j * 30 + i, WOODL); times(3, (i) => b.r(8, 17 + j * 30 + i * 5, 4, 3, i % 2 ? GOLD : '#e2483a')); }); return out(b); });

  // ---------- 贡院 ----------
  const hall = (snow) => memo('hall:' + snow, () => {
    const W = 134, H = 62, b = Px.brush(W, H); bricks(b, 6, 24, 122, 38); b.clear(51, 36, 32, 26).r(49, 34, 36, 3, RED[2]); post(b, 47, 24, 38); post(b, 83, 24, 38);
    each([[18, 0], [104, 0]], (x) => { b.r(x - 2, 34, 16, 28, BRICK[0]); O.doorAt(b, x, 36, 12, 26, '#8a2f30'); times(6, (i) => b.p(x + 3 + (i % 3) * 3, 42 + (i >> 1) * 6, GOLD)); });
    beam(b, 5, 23, 124, 6); bracket(b, 4, 20, 126); b.put(flying(134, 20, 0.84, 6, GREY, snow), 0, 0); board(b, 56, 22, '贡院', '#2a2430', GOLD); return out(b);
  });
  const bar = () => memo('bar', () => { const b = Px.brush(34, 38); b.r(0, 0, 34, 38, RED[0]).r(1, 1, 15, 37, RED[1]).r(18, 1, 15, 37, RED[1]).r(1, 1, 1, 37, RED[2]).r(18, 1, 1, 37, RED[2]); times(12, (i) => b.r(4 + (i % 3) * 4, 5 + Math.floor(i / 3) * 8, 2, 2, GOLD).r(21 + (i % 3) * 4, 5 + Math.floor(i / 3) * 8, 2, 2, GOLD)); for (let i = 0; i < 30; i++) b.r(2 + i, 6 + Math.round(i * 0.8), 1, 4, PAPER).r(31 - i, 6 + Math.round(i * 0.8), 1, 4, '#fff8e8'); b.r(12, 13, 10, 10, '#fff8e8').r(14, 15, 6, 6, '#d8453a').r(16, 17, 2, 2, '#fff8e8'); return out(b); });
  /** 一排号舍：矮得直不起腰，两块木板。his 是他那一间。 */
  const cells = (w, v, snow, on, his) => memo(`cells:${[w, v, snow, on, his]}`, () => {
    const b = Px.brush(w, 46); bricks(b, 0, 18, w, 28); b.put(gable(w, 21, snow), 0, 0);
    times(w / 16, (i) => {
      const x = i * 16 + 2, k = hash2(i + v * 5, 7); if (his) return; b.r(x, 23, 12, 22, '#3a2c34').r(x, 23, 12, 2, '#251a22').r(x + 1, 38, 10, 2, WOODL).r(x + 1, 40, 10, 1, WOODD).r(x + 1, 32, 10, 1, WOOD);
      if (k < 0.24) b.r(x + 3, 35, 3, 3, '#7fb0c8'); else if (k < 0.45) b.r(x + 6, 34, 4, 4, PAPER).p(x + 7, 35, INK); else if (k < 0.6) b.ell(x + 6, 43, 3, 2, IRON).p(x + 6, 42, FIRE[2]); else if (k < 0.75) b.line(x + 9, 27, x + 7, 37, WOODL).r(x + 5, 36, 4, 2, '#d8c48a');
      if (on && k > 0.7) b.r(x + 4, 28, 3, 3, '#ffd65a').p(x + 5, 27, '#fff6c8');
    });
    if (his) { b.r(2, 23, 28, 22, '#4a3438').r(2, 23, 28, 2, '#2a1c24').r(3, 38, 26, 3, PALE).r(3, 41, 26, 1, WOODD).r(3, 31, 16, 2, WOODL).r(3, 33, 16, 1, WOODD).ell(23, 30, 3, 3.4, '#ffcf6a').ell(23, 30.6, 1.4, 1.8, '#fffbe0').r(22, 34, 3, 1, GILT[0]).r(6, 27, 6, 4, PAPER).r(7, 28, 4, 1, INK).p(8, 30, INK).line(14, 26, 16, 30, WOODL).r(13, 18, 7, 6, '#5a3a30').r(14, 19, 5, 4, '#ffe9a8').r(15, 20, 3, 1, RED[1]).r(16, 20, 1, 3, RED[1]); }
    return out(b);
  });

  // ---------- 树 ----------
  const LEAF = { spring: ['#5f9a4a', '#86bc5a', '#b4dc7e'], summer: ['#3f7f45', '#5a9e52', '#86c46a'], autumn: ['#b87a24', '#e0a63a', '#f6d068'], snow: ['#8a7a72', '#a89a92', '#ffffff'] };
  /** 老槐树：春天挂花，夏天一地荫凉，冬天光着枝子。 */
  const tree = (v, look) => memo(`tree:${v}:${look}`, () => {
    const b = Px.brush(58, 68), [d, m, l] = LEAF[look || 'summer']; b.r(26, 40, 7, 28, '#7a5a44').r(26, 40, 2, 28, '#a8846a').r(31, 40, 2, 28, '#54392e').r(23, 64, 13, 4, '#7a5a44').line(27, 44, 16, 30, '#7a5a44').line(28, 44, 17, 30, '#7a5a44').line(31, 44, 42, 28, '#54392e').line(30, 44, 41, 28, '#7a5a44').line(29, 40, 29, 20, '#7a5a44').line(30, 40, 30, 20, '#7a5a44');
    if (look === 'snow') {                                   // 细枝子不描边，描了就黑成一团
      const c = out(b), q = { g: c.getContext('2d') }, twig = (x, y, a, n) => { for (let i = 0; i < n; i++) { const X = Math.round(x + Math.cos(a) * i) + 1, Y = Math.round(y - Math.sin(a) * i) + 1; q.g.fillStyle = '#8a6a54'; q.g.fillRect(X, Y, 1, 1); q.g.fillStyle = '#ffffff'; q.g.fillRect(X, Y - 1, 1, 1); if (n > 8 && i % 5 === 4) twig(X - 1, Y - 1, a + (i % 2 ? 0.7 : -0.7), n * 0.5); } };
      each([[16, 30, 2.5, 15], [17, 30, 1.8, 17], [42, 28, 0.7, 16], [41, 28, 1.3, 17], [29, 21, 1.9, 17], [30, 21, 1.2, 18], [23, 37, 2.7, 15], [36, 36, 0.4, 16]], twig);
      return v ? Px.flipX(c) : c;
    }
    each([[14, 28, 13, 11], [44, 27, 13, 11], [29, 17, 18, 15], [22, 34, 12, 8], [38, 35, 12, 8]], (x, y, rx, ry) => b.ell(x, y, rx, ry, d)); each([[12, 25, 10, 8], [42, 24, 10, 8], [27, 13, 14, 11], [22, 31, 9, 6]], (x, y, rx, ry) => b.ell(x, y, rx, ry, m)); each([[9, 21, 5, 4], [23, 8, 8, 5], [39, 20, 5, 4]], (x, y, rx, ry) => b.ell(x, y, rx, ry, l));
    for (let i = 0; i < 60; i++) { const x = 3 + hash2(i, v + 3) * 51, y = 4 + hash2(v + 9, i) * 37, q = b.g.getImageData(x | 0, y | 0, 1, 1).data[3]; if (q) b.r(x, y, 2, 1, look === 'spring' && i % 2 ? '#fffdf0' : i % 3 ? l : d); }
    return v ? Px.flipX(out(b)) : out(b);
  });
  /** 柳树：枝条细，描了边就黑成一片，所以描完边再挂上去。 */
  const willow = (v, look, f) => memo(`willow:${v}:${look}:${f}`, () => {
    const b = Px.brush(56, 60), [d, m, l] = LEAF[look || 'summer'], bare = look === 'snow'; b.r(25, 26, 6, 34, '#6a5040').r(25, 26, 2, 34, '#94765e').r(22, 57, 12, 3, '#6a5040').line(27, 28, 16, 14, '#6a5040').line(28, 28, 40, 13, '#6a5040').line(28, 26, 28, 10, '#6a5040');
    if (!bare) b.ell(28, 14, 20, 11, d).ell(26, 11, 17, 8, m).ell(22, 8, 9, 4, l);
    const c = out(b), g = c.getContext('2d');
    times(34, (i) => { const x = 5 + i * 1.45, top = 10 + Math.abs(i - 17) * 0.55, n = 20 + 19 * hash2(i, v + 21); g.fillStyle = bare ? (i % 2 ? '#8a7a72' : '#ffffff') : [d, m, l, dim(d, 0.12)][i % 4]; for (let y = bare ? 0 : 4; y < n; y++) if (!bare || y % 4) g.fillRect(Math.round(x + (y / n) * (y / n) * (f ? 3 : 1) + (i - 17) * y * 0.006), Math.round(top + y), 1, 1); });
    return c;
  });

  // ---------- 桥头、城墙上 ----------
  const wheel = (b, x, y, r) => { b.ell(x, y, r, r, WOODD).ell(x, y, r - 1.6, r - 1.6, '#caa06a'); times(4, (i) => { const a = i * Math.PI / 4, c = Math.cos(a) * (r - 1), s = Math.sin(a) * (r - 1); b.line(Math.round(x - c), Math.round(y - s), Math.round(x + c), Math.round(y + s), WOOD); }); b.ell(x, y, 1.6, 1.6, IRON); };
  const broken = () => memo('broken', () => { const b = Px.brush(98, 34); times(7, (i) => b.line(10 + i * 9, 10 + i * 1.4, 44 + i * 8, 6 + i * 2, i % 2 ? WOODL : WOOD).line(10 + i * 9, 11 + i * 1.4, 44 + i * 8, 7 + i * 2, WOODD)); b.r(20, 15, 52, 8, WOOD).r(20, 15, 52, 1, PALE).r(20, 22, 52, 1, WOODD).line(18, 24, 2, 31, WOOD).line(18, 25, 2, 32, WOODD); wheel(b, 34, 25, 8); b.ell(84, 28, 9, 4, WOODD).ell(84, 27, 7.4, 2.8, '#caa06a').line(77, 27, 91, 27, WOOD).line(84, 24, 84, 30, WOOD).r(62, 24, 7, 3, PALE).r(70, 27, 5, 2, PALE); return out(b); });
  const rick = () => memo('rick', () => { const b = Px.brush(40, 34); b.r(8, 14, 24, 8, RED[1]).r(8, 14, 24, 1, RED[3]).r(8, 21, 24, 1, RED[0]).r(9, 2, 22, 3, '#2f5f96').r(9, 2, 22, 1, '#6aa0cc').r(10, 5, 2, 10, WOODD).r(28, 5, 2, 10, WOODD).r(11, 11, 18, 4, '#e8b84a').line(32, 19, 39, 25, WOOD).line(32, 20, 39, 26, WOODD); wheel(b, 20, 25, 8); return out(b); });
  const creel = (f) => memo('creel:' + f, () => { const b = Px.brush(20, 22); b.ell(10, 14, 8, 7, '#a87c3c').ell(9, 13, 6.4, 5.6, '#d8b46a'); for (let y = 9; y < 20; y += 3) b.r(3, y, 14, 1, '#a87c3c'); for (let x = 5; x < 16; x += 4) b.r(x, 8, 1, 12, '#a87c3c'); b.ell(10, 7, 6, 2.4, '#6a4420').ell(10, 6.6, 4.8, 1.6, '#3a2430').line(3, 7, 8, 0, '#a87c3c').line(8, 0, 17, 7, '#a87c3c'); if (f) b.line(9, 6, 7, 1, '#8791a6').r(6, 0, 3, 2, '#aeb8c8'); return out(b); });
  const boat = (f) => memo('boat:' + f, () => { const b = Px.brush(56, 30), y = 14 + f; for (let i = 0; i < 12; i++) { const k = i / 11; b.r(Math.round(2 + 8 * k * k), y + i, Math.round(52 - 16 * k * k), 1, i < 2 ? PALE : i < 8 ? WOOD : WOODD); } b.r(6, y + 2, 44, 2, '#4a3034').ell(28, y + 2, 13, 11, '#a88a50').r(12, y + 2, 34, 11, WOOD); for (let i = 0; i < 26; i += 3) b.r(16 + i, y - 6, 1, 8, '#c8a868'); b.r(24, y - 4, 8, 6, '#3a2430').r(12, y + 2, 34, 1, PALE).r(48, y - 10, 1, 13, WOODD); lamp(b, 48, y - 10, 2); return out(b); });
  const ramp = () => memo('ramp', () => { const b = Px.brush(34, 30); post(b, 0, 0, 30); post(b, 30, 0, 30); b.r(4, 6, 26, 3, WOODL).r(4, 8, 26, 1, WOODD).r(4, 20, 26, 3, WOODL).r(4, 22, 26, 1, WOODD); times(5, (i) => b.r(6 + i * 5, 3, 2, 25, WOOD).r(6 + i * 5, 3, 1, 25, WOODL)); b.r(13, 10, 9, 8, PAPER).r(15, 12, 5, 1, '#d8453a').r(17, 12, 1, 5, '#d8453a'); return out(b); });
  /** 垛口上那盏小灯，讲过那一夜才有。 */
  const light = (on, f) => memo(`light:${on}:${f}`, () => { const b = Px.brush(18, 28); b.r(1, 14, 16, 14, BRICK[2]).r(1, 14, 16, 2, BRICK[3]).r(1, 26, 16, 2, BRICK[0]).r(1, 20, 16, 1, BRICK[1]).r(9, 16, 1, 4, BRICK[1]); if (on) b.r(5, 12, 8, 2, WOOD).ell(9, 7, 4.6, 5, '#ff9a4a').ell(9, 7.4, 3, 3.6, '#ffe08a').ell(9 + f * 0.6, 8, 1.4, 2.2, '#fffdf0').r(6, 1, 6, 1, GILT[1]).r(8, 0, 2, 1, WOODD).r(6, 12, 6, 1, GILT[1]); return out(b); });
  const drum = () => memo('drum', () => { const b = Px.brush(34, 38); b.line(4, 37, 12, 26, WOODD).line(5, 37, 13, 26, WOOD).line(30, 37, 22, 26, WOODD).line(29, 37, 21, 26, WOOD).ell(17, 16, 14.6, 14.6, RED[0]).ell(17, 16, 13, 13, GOLD).ell(17, 16, 12, 12, '#f4e4c0').ell(15, 14, 8, 8, '#fff6dc').ell(17, 16, 3, 3, '#e8c888'); times(12, (i) => b.p(17 + Math.cos(i * 0.524) * 13.6, 16 + Math.sin(i * 0.524) * 13.6, INK)); return out(b); });
  const bench = () => memo('bench', () => { const b = Px.brush(32, 13); b.r(0, 2, 32, 5, BRICK[2]).r(0, 2, 32, 1, '#dcdce2').r(0, 6, 32, 1, BRICK[0]).r(4, 7, 5, 6, BRICK[1]).r(23, 7, 5, 6, BRICK[1]); return out(b); });
  const flag = (v, f) => memo(`flag:${v}:${f}`, () => { const b = Px.brush(34, 56), [c, e] = [['#e8b23a', '#d8453a'], ['#c8483a', '#f2c84a'], ['#2f5f96', '#f4e8cc'], ['#e8b23a', '#2f5f96']][v]; b.r(2, 2, 2, 54, WOOD).r(2, 2, 1, 54, WOODL).ell(3, 1.6, 2, 2, GOLD); for (let x = 0; x < 28; x++) { const s = Math.round(2.4 * Math.sin(x / 4.2 - f * 2.1) * (x / 28)), h = 20 - Math.round(x * 0.2); b.r(4 + x, 6 + s, 1, h, s > 0 ? dim(c, 0.14) : c).p(4 + x, 6 + s, e).p(4 + x, 5 + s + h, e); if (x > 26) b.r(4 + x, 6 + s, 1, h, e); } b.ell(15, 15, 4, 4, e).ell(15, 15, 2, 2, c); return out(b); });
  const door = () => memo('palace', () => { const b = Px.brush(64, 32); b.r(0, 0, 64, 32, GILT[1]).r(2, 2, 60, 26, RED[0]); each([[3], [33]], (x) => { b.r(x, 3, 28, 25, RED[1]).r(x, 3, 1, 25, RED[2]); times(20, (i) => b.r(x + 3 + (i % 5) * 5, 5 + (i / 5 | 0) * 6, 2, 2, GOLD).p(x + 3 + (i % 5) * 5, 5 + (i / 5 | 0) * 6, '#fff6c8')); }); b.ell(28, 17, 2, 2, GILT[2]).ell(36, 17, 2, 2, GILT[2]).r(0, 28, 64, 4, '#e8e6e0').r(0, 28, 64, 1, '#fff').r(0, 31, 64, 1, '#a8a4a0'); return b.c; });
  const shop = () => memo('shop', () => { const W = 86, H = 82, b = Px.brush(W, H), y = H - 38; b.r(6, y, 74, 38, '#8a5644'); bricks(b, 6, H - 12, 74, 12); each([[5], [37], [77]], (x) => post(b, x, y, 38)); lattice(b, 16, 60, 14, 11); O.doorAt(b, 53, H - 23, 13, 23, RED[1]); beam(b, 5, y + 1, 76, 6); bracket(b, 5, y - 2, 76); b.put(flying(86, 38, 0.76, 6, GREY, false), 0, 0); return b.c; });

  // ---------- 登记 ----------
  const snowy = (env) => env.look === 'snow', dark = (env) => G.Capital.dark(env.state);
  A.add('capital', {
    parts: { flying, gable, post, beam, bracket, lamp, lattice, board, write, bricks, tower, wheel, shade, goldfish, steam, GILT, GREY, JADE, SNOW, RED, BRICK },
    sprites: {
      branch: (o, t, e) => { const c = A.COMMON.branch(o, t); return snowy(e) ? c.white || (c.white = Px.brush(c.width, c.height).put(c, 0, 0).put(flying(86, 38, 0.76, 6, GREY, true), 1, 1).c) : c; },      // 分店：雪天换上落了雪的瓦
      capitalgate: (o, t, e) => gate(snowy(e)), capitalarch: (o, t, e) => arch(snowy(e)), capitalinn: (o, t, e) => inn(snowy(e), slow(t, 0)), capitalhost: (o, t) => host(slow(t * 1.6, 3)), capitalmarket: (o, t, e) => market(snowy(e), slow(t * 1.6, 1)),
      capitalsnack: (o, t) => snack(o.id, slow(t * 3, o.id)), capitalstage: (o, t, e) => stage(snowy(e), fire(t)), capitalgong: (o, t) => gong(slow(t, 2)), capitaljudges: judges, capitallion: (o) => lion(o.v), capitalcote: (o, t) => cote(slow(t * 2, 1)), capitalpalace: door,
      capitaldesk: desk, capitaloven: (o, t) => oven(fire(t)), capitaltea: (o, t) => tea(slow(t * 3, 2)), capitalcurtain: curtain, capitalstove: (o, t, e) => stove(fire(t), !!e.state && G.Capital.lit(e.state)), capitalnote: note, capitaltable: table, capitaljars: jars, capitalwood: wood,
      capitalrope: rope, capitalriddle: (o, t, e) => riddle(dark(e), slow(t * 2, 0)), capitalswap: (o, t) => swap(slow(t, 5)), capitalbooth: (o, t, e) => booth(o.v, dark(e), slow(t * (o.v === 2 ? 6 : 2), o.v)),
      capitalhall: (o, t, e) => hall(snowy(e)), capitalbar: bar, capitalcells: (o, t, e) => cells(o.w * 16, o.v, snowy(e), dark(e)), capitalcell: (o, t, e) => cells(32, 0, snowy(e), true, true), capitaltree: (o, t, e) => tree(o.v, e.look), capitalwillow: (o, t, e) => willow(o.v, e.look, slow(t * 1.4, o.v * 3)),
      capitalbroken: broken, capitalrick: rick, capitalcreel: (o, t) => creel(slow(t * 2, 4)), capitalboat: (o, t) => boat(slow(t, 1)), capitalramp: ramp, capitallamp: (o, t, e) => light(!!e.state && G.Side.past(e.state, 'capital5'), fire(t * 0.6)), capitaldrum: drum, capitalbench: bench, capitalflag: (o, t) => flag(o.v, Math.floor(t * 4 + o.v) % 3),
    },
    foot: { capitallion: 8, capitaltree: 9, capitalwillow: 8, capitaldesk: 20, capitaltea: 16, capitalcote: 12, capitalcreel: 8, capitaldrum: 13, capitalrick: 14, capitalbroken: 40, capitalflag: 3 },
    snow: { capitalsnack: 2, capitaltea: 2, capitalbooth: 2, capitallion: 1, capitalcote: 1, capitaloven: 2, capitalwillow: 1, capitaldrum: 1, capitalrick: 1, capitalwood: 2 },
    shop: { house: shop, front: [7, 45, 74, 5, 10, 32], door: [53, 23], window: [17, 60], note: 38, clerk: { skin: 1, hair: 1, style: 'bun', shirtColor: '#c8483a', pants: 1, apron: true, apronColor: '#fff3dc' } },
    post: { lamp: '#ff8a4a', foot: BRICK[2], cap: (b) => b.r(4, 3, 7, 3, GILT[1]).r(4, 3, 7, 1, GILT[3]).r(6, 1, 3, 2, RED[1]) },
    cart: (b) => K.wagon(b, 6, 2, '#3f6a9a'),
    gallery: () => { const { sprites } = A.of('capital'), q = { id: 1, v: 1, w: 4, x: 0, y: 0 }; return Object.keys(sprites).filter((k) => k !== 'branch').flatMap((k) => [[k, 'summer', 10], ['雪夜 ' + k, 'snow', 20]].map(([name, look, clock]) => [name, sprites[k](q, 0, { look, state: Object.assign(G.newState(), { clock }) })])).concat([0, 1, 2, 3].flatMap((v) => [['小吃摊', snack(v, 0)], ['夜市', booth(v, true, 0)], ['旗', flag(v, 1)]])); },
  });
})(globalThis.G = globalThis.G || {});
