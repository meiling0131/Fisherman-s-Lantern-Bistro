// 京城摆在地上的东西。地面和屋顶在 capitalland.js；登记的各项见 town.js 开头。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, K = A.kit, O = G.Objects.kit;
  const { awning, jar, fire, slow } = K, { hash2 } = G, { lit, dim } = C, rgb = C.hex2rgb;
  const memo = Px.memo(), { out } = Px, FIRE = PAL.fire, INK = '#3a2c34', DARK = '#2a2430';
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a', IRON = PAL.iron;
  // 从暗到亮
  const GILT = ['#a4641c', '#dc982c', '#f6c452', '#ffeb9c'], GREY = ['#4c5468', '#69738a', '#8791a6', '#aeb8c8'], JADE = ['#2c5f58', '#3f8878', '#62ae96', '#a8dcc0'], SNOW = ['#b4c6dc', '#e2ebf5', '#ffffff', '#ffffff'];
  const RED = ['#8a2f30', '#b8443a', '#d86450', '#f08a6a'], BRICK = ['#6c6e7a', '#888a96', '#a2a4ae', '#bcbec6'], CLAY = ['#7a4a3c', '#b0705a', '#cc9074', '#e0b090'], BLUE = '#2f6f9a', TEAL = '#3f9a80', PAPER = '#f4e8cc', HOT = '#d8453a', WHITE = '#ffffff';
  const each = (list, fn) => list.forEach((q) => fn(...q)), times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };

  // 画笔添三样：方块、圆球、台面
  const MORE = {
    box(x, y, w, h, c) { return this.r(x, y, w, h, c).r(x, y, w, 1, lit(c, 0.42)).r(x, y + h - 1, w, 1, dim(c)); },
    ball(x, y, rx, ry, c) { return this.ell(x, y, rx, ry, dim(c)).ell(x - rx * 0.1, y - ry * 0.12, rx * 0.84, ry * 0.8, c).ell(x - rx * 0.32, y - ry * 0.4, rx * 0.38, ry * 0.34, lit(c, 0.45)); },
    desk(x, y, w, h) { this.r(x, y, w, h, WOOD).r(x, y, w, 2, PALE).r(x, y + h - 2, w, 2, WOODD); for (let i = 5; i < w; i += 8) this.r(x + i, y + 3, 1, h - 5, WOODD); return this; },
  };
  const grow = (b) => Object.assign(b, MORE), brush = (w, h) => grow(Px.brush(w, h)), draw = {};
  /** 一样东西：名字、大小、画法、用哪几个数。fn 返回画布的，外头不再描边。 */
  const thing = (name, w, h, fn, use = () => []) => {
    const get = (...v) => memo(name + v, () => { const b = brush(w, h); return fn(b, ...v) || out(b); });
    draw['capital' + name] = (o, t, e) => get(...use(o, t, e));
  };
  const snowy = (o, t, env) => [env.look === 'snow'], dark = (env) => G.Capital.dark(env.state);

  // 屋顶
  const tile = (P, t, y) => P[Math.max(0, (t < 0.28 ? 2 : t < 0.68 ? 1 : 0) - (((y % 6) + 6) % 6 > 4 ? 1 : 0))];
  /** 飞檐：屋脊占 top 成宽，两头翘起 lift。 */
  const flying = (w, h, top, lift, cols, snow) => memo('fly' + [w, h, top, lift, cols[1], snow], () => {
    const P = cols.map(rgb), N = SNOW.map(rgb), m = w / 2, edge = rgb(dim(cols[0], 0.35));
    const c = Px.gen(w, h + lift, (x, y) => {
      const dx = x + 0.5 - m, u = Math.abs(dx) / m, v = y - lift + lift * Math.pow(u, 5), d = m * (top + (1 - top) * Math.pow(v / h, 1.8)) - Math.abs(dx);
      if (v < 0 || v >= h || d < 0) return null;
      if (v >= h - 1) return edge;
      if (v >= h - 4) return P[(x >> 1) % 2 ? (v >= h - 2 ? 1 : 2) : v >= h - 2 ? 0 : 3];
      const Q = snow && v < h * 0.74 + 4 * hash2(x >> 2, w) ? N : P;
      if (v < 3) return Q[v < 1 ? 3 : v < 2 ? 2 : 0];
      if (top < 0.95 && d < 3) return Q[d < 1 ? 0 : dx < 0 ? 3 : 2];
      return tile(Q, (x % 4) / 4, Math.floor(v));
    });
    const g = c.getContext('2d'), a = Math.round(m - m * top);
    g.fillStyle = snow ? WHITE : cols[3]; for (const x of [a, w - a - 3]) { g.fillRect(x, Math.max(0, lift - 3), 3, 3); g.fillRect(x + (x < m ? 0 : 1), Math.max(0, lift - 4), 2, 1); }
    return c;
  });
  const gable = (w, h, snow, cols = GREY) => memo('gable' + [w, h, snow, cols[1]], () => {
    const P = cols.map(rgb), N = SNOW.map(rgb), edge = rgb(dim(cols[0], 0.35));
    return Px.gen(w, h, (x, y) => {
      if (y === h - 1) return edge;
      if (y > h - 4) return P[(x >> 1) % 2 ? 1 : 3];
      const Q = snow && y < h * 0.76 + 5 * hash2(x >> 2, w + h) ? N : P;
      if (y < 3) return Q[3 - y];
      if (x < 2 || x > w - 3) return Q[x === 0 || x === w - 1 ? 0 : 3];
      return tile(Q, (x % 4) / 4, y);
    });
  });

  // 木作
  const post = (b, x, y, h, w = 4) => b.r(x, y, w, h, RED[1]).r(x, y, 1, h, RED[3]).r(x + w - 1, y, 1, h, RED[0]);
  const beam = (b, x, y, w, h = 5) => { b.r(x, y, w, h, BLUE); for (let i = 0; i < w; i += 16) b.r(x + i, y + 1, Math.min(8, w - i), h - 2, TEAL).r(x + i + 3, y + 1, 2, h - 2, GOLD); b.r(x, y, w, 1, '#7ac0d8').r(x, y + h - 1, w, 1, GILT[1]); };
  const bracket = (b, x, y, w) => { b.r(x, y, w, 3, '#24505e'); for (let i = 1; i < w - 1; i += 4) b.r(x + i, y, 3, 1, TEAL).r(x + i, y + 1, 1, 2, GOLD).p(x + i + 1, y + 1, '#7ac0d8'); };
  const lamp = (b, x, y, r = 3) => b.r(x, y, 1, 2, WOODD).r(x - 1, y + 2, 3, 1, GOLD).ell(x + 0.5, y + 3 + r, r + 0.6, r, '#d8402e').ell(x + 0.5, y + 3 + r, r * 0.4, r, '#ff9a5a').r(x - 1, y + 3 + r * 2, 3, 1, GOLD).r(x, y + 4 + r * 2, 1, 2, GOLD);
  const lattice = (b, x, y, w, h) => { b.r(x - 1, y - 1, w + 2, h + 2, RED[0]).r(x, y, w, h, '#ffeb9c').r(x, y, w, 1, '#fff6d0'); for (let i = 2; i < w; i += 3) b.r(x + i, y, 1, h, '#b0604a'); for (let j = 3; j < h; j += 4) b.r(x, y + j, w, 1, '#b0604a'); };
  // 招牌上的字
  const WORD = {
    京: ['...x...', 'xxxxxxx', '..xxx..', '..x.x..', '..xxx..', 'x..x..x', 'x.xx..x'], 城: ['.x...x.', '.x.xxxx', 'xxxx.x.', '.x.xxx.', '.x.x.xx', '.xxx.x.', 'xx.x.xx'], 茶: ['.x...x.', 'xxxxxxx', '.x.x.x.', '..x.x..', 'xxxxxxx', '...x...', 'x..x..x'],
    酒: ['x.xxxxx', '...x.x.', 'x.xxxxx', '..xx.xx', '.xx...x', 'x.xxxxx', 'x.xxxxx'], 鱼: ['..xxx..', '.x..x..', 'xxxxxxx', 'x..x..x', 'xxxxxxx', 'x..x..x', 'xxxxxxx'], 金: ['...x...', '..x.x..', 'xx...xx', '.xxxxx.', '...x...', '.x.x.x.', 'xxxxxxx'], 贡: ['xxxxxxx', '...x...', 'xxxxxxx', '.x...x.', '.x.x.x.', '...x...', 'xxx.xxx'], 院: ['xx..x..', 'x.xxxxx', 'xxx...x', 'x..xxx.', 'x.xxxxx', 'xx.x.x.', 'x.xx.xx'], 榜: ['.x..x..', 'xxxxxxx', '.x.x.x.', 'xxxxxxx', 'xx.xxxx', '.x.x..x', '.xx..xx'],
  };
  const write = (b, word, x, y, ink) => WORD[word].forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === 'x') b.p(x + i, y + j, ink); });
  const board = (b, x, y, words, ground, ink) => { const w = words.length * 9 + 3; b.r(x, y, w, 11, GILT[1]).r(x, y, w, 1, GILT[3]).r(x + 1, y + 1, w - 2, 9, ground); [...words].forEach((c, i) => write(b, c, x + 2 + i * 9, y + 2, ink)); };
  const bricks = (b, x, y, w, h, P = BRICK) => { b.r(x, y, w, h, P[1]); for (let j = 0, n; j < h; j += 5) { n = Math.min(5, h - j); b.r(x, y + j, w, 1, P[2]).r(x, y + j + 4, w, n >> 2, P[0]); for (let i = (j / 5) % 2 ? 6 : 0; i < w; i += 12) b.r(x + i, y + j, 1, n, P[0]); } };
  const teeth = (b, x, y, w, snow) => { for (let i = x; i < x + w; i += 16) b.r(i, y, 11, 16, BRICK[2]).r(i, y, 11, 2, snow ? WHITE : BRICK[3]).r(i + 10, y + 2, 1, 14, BRICK[0]).r(i + 4, y + 6, 3, 4, INK).r(i + 11, y + 8, 5, 8, BRICK[1]).r(i + 11, y + 8, 5, 1, BRICK[3]); };
  const who = (look, dir = 'down') => S.char(look)[dir][0], man = (n, hat) => who({ ...S.plain(n), apron: true, hat, hatColor: HOT });
  const steam = (b, x, y, f) => b.p(x + f, y, '#fffaf0').p(x + 1 - f, y - 2, '#fffaf0').p(x + f, y - 4, '#fffaf0');
  const flame = (b, x, y, f) => times(4, (i) => b.r(x + i * 3, y - (i + f) % 2 * 2, 2, 6, FIRE[(i + f) % 3 + 1]));

  /** 城楼：w 是大檐的宽，写了 cols 的不挂匾。 */
  function tower(b, cx, by, w, snow, cols) {
    const P = cols || GILT, tier = (n, y, h, size, door) => {
      const x = cx - n / 2, bays = Math.max(3, Math.round(n / size)), step = n / bays;
      b.r(x, y - h, n, h, RED[0]).r(x, y - h, n, 5, '#5a2026');
      times(bays, (i) => { const q = Math.round(x + i * step); if (door && i === (bays - 1) / 2) O.doorAt(b, q + 5, y - 20, Math.round(step) - 7, 20, RED[1]); else lattice(b, q + 6, y - h + 11, Math.round(step) - 9, h - 22 + (door ? 1 : 10)); });
      times(bays + 1, (i) => post(b, Math.round(x + i * step) - 2, y - h, h)); beam(b, x - 2, y - h + 2, n + 4); bracket(b, x - 4, y - h - 1, n + 8);
    };
    tier(w - 40, by, 32, 22, 1); tier(w - 66, by - 42, 22, 20);
    b.put(flying(w, 20, 0.72, 6, P, snow), cx - w / 2, by - 56).put(flying(w - 18, 34, 0.42, 8, P, snow), cx - w / 2 + 9, by - 108);
    if (!cols) board(b, cx - 10, by - 60, '京城', '#23486e', GOLD);
  }
  thing('gate', 176, 190, (b, snow) => {
    bricks(b, 0, 112, 176, 14, BRICK.map((c) => lit(c, 0.16))); tower(b, 88, 125, 148, snow); teeth(b, 0, 126, 176, snow); bricks(b, 0, 138, 176, 52);
    times(48, (i) => { const x = 64 + i, h = Math.round(18 + Math.sqrt(1 - ((i - 23.5) / 24) ** 2) * 22); b.clear(x, 190 - h, 1, h).r(x, 190 - h, 1, h, 'rgba(38,24,44,.62)').r(x, 187 - h, 1, 3, BRICK[i % 6 ? 3 : 0]); });      // 门洞
    lamp(b, 58, 150, 4); lamp(b, 117, 150, 4);
  }, snowy);

  thing('arch', 226, 74, (b, snow) => {
    for (const x of [6, 56, 164, 214]) post(b, x, 20, 46, 6).ell(x + 3, 66, 6, 5, BRICK[3]).ell(x + 3, 67, 4, 3, BRICK[2]).box(x - 4, 68, 14, 6, BRICK[2]);      // 抱鼓石
    const panel = (x, y, w, h, n) => { b.box(x, y, w, h, RED[1]); beam(b, x, y - 5, w, 6); beam(b, x, y + h - 1, w, 6); bracket(b, x, y - 8, w); times(n, (i) => b.r(x + 6 + i * 11, y + 2, 6, h - 4, i % 2 ? TEAL : BLUE).r(x + 8 + i * 11, y + 4, 2, h - 8, GOLD)); };
    panel(4, 34, 60, 10, 5); panel(162, 34, 60, 10, 5); panel(54, 22, 118, 14, 10); board(b, 103, 24, '京城', '#23486e', GOLD);
    const s = flying(68, 14, 0.7, 5, GILT, snow); b.put(s, -4, 9).put(s, 162, 9).put(flying(132, 15, 0.8, 5, GILT, snow), 47, -3);
    each([[78, 40, 4], [147, 40, 4], [33, 47], [192, 47]], (x, y, r) => lamp(b, x, y, r));
  }, snowy);

  // 客栈
  const goldfish = (b, x, y) => {
    b.r(x, y, 50, 19, GILT[0]).box(x + 1, y + 1, 48, 17, GILT[2]).r(x + 3, y + 3, 44, 13, '#ffeb9c').ell(x + 23, y + 9.5, 11, 5, DARK).ell(x + 21, y + 8, 8, 2.4, '#4a4252').r(x + 33, y + 8, 3, 3, DARK).r(x + 40, y + 5, 2, 10, DARK);
    each([[8, 4], [9, 5], [10, 14], [11, 15]], (p, q) => b.line(x + 35, y + p, x + 41, y + q, DARK)); b.r(x + 14, y + 7, 3, 3, WHITE).p(x + 15, y + 8, INK); each([[24, 12], [28, 9], [20, 13]], (p, q) => b.p(x + p, y + q, '#e2602a')); return b;
  };
  thing('inn', 166, 130, (b, snow, f) => {
    const y1 = 84, y2 = 46;
    b.r(8, y1, 150, 46, '#7a4a3c'); bricks(b, 8, 120, 150, 10); b.r(48, y1 + 6, 70, 40, '#5a342e').r(52, y1 + 14, 62, 26, '#8a5a48');
    times(6, (i) => b.r(92 + i * 4, y1 + 34 - i * 4, 22 - i * 4, 4, i % 2 ? WOOD : WOODL)); each([[58, 118], [76, 116]], (x, y) => b.r(x, y, 14, 2, WOODL).r(x + 2, y + 2, 2, 8, WOODD).r(x + 10, y + 2, 2, 8, WOODD).r(x + 3, y - 3, 3, 3, '#7fb0c8'));      // 店堂
    for (const x of [14, 31, 122, 139]) lattice(b, x, y1 + 12, 13, 18);
    for (const x of [8, 46, 116, 154]) post(b, x, y1, 46);
    b.r(12, y2, 142, 38, '#8a5a48'); times(6, (i) => lattice(b, 18 + i * 24, y2 + 9, 14, 13)); times(7, (i) => post(b, 11 + i * 23, y2, 38, 3));
    b.r(8, 71, 150, 2, WOODL).r(8, 80, 150, 3, WOOD); times(30, (i) => b.r(9 + i * 5, 73, 2, 8, RED[2]));      // 栏杆
    beam(b, 8, y1 + 2, 150, 6); beam(b, 10, y2 + 1, 146); bracket(b, 8, y2 - 2, 150);
    b.put(flying(166, 38, 0.66, 8, GREY, snow), 0, 4).put(flying(166, 11, 0.93, 4, GREY, snow), 0, 74); goldfish(b, 58, 63);
    each([[20, 87, 4], [142, 87, 4], [52, 89], [111, 89]], (x, y, r) => lamp(b, x, y, r));
    b.r(2, 52, 9, 2, WOODD).box(2 + f, 54, 11, 24, '#2f5f96').r(2 + f, 74, 11, 1, GOLD); write(b, '酒', 4 + f, 60, PAPER);
  }, (o, t, e) => [e.look === 'snow', slow(t, 0)]);
  thing('host', 34, 34, (b, f) => { b.put(who(A.LOOKS.capitalhu), 9, f).desk(0, 17, 34, 17).box(3, 14, 11, 4, GILT[1]).box(23, 13, 7, 5, PAPER).line(29, 10, 27, 13, INK); }, (o, t) => [slow(t * 1.6, 3)]);

  // 市集、小吃
  thing('market', 118, 82, (b, snow, f) => {
    b.r(6, 32, 106, 50, '#5a342e'); each([[12, '#d8604a'], [22, '#e8b84a'], [32, '#5f9a8a'], [84, '#7a6ab8'], [94, '#e08a9a'], [102, '#4f86a8']], (x, c) => b.r(x, 40, 8, 22, c).r(x, 40, 2, 22, lit(c, 0.35)).r(x + 6, 40, 2, 22, dim(c, 0.2)));      // 绸缎
    b.r(44, 40, 34, 24, WOODD); times(12, (i) => { const x = 45 + (i % 4) * 8, y = 41 + (i >> 2) * 8; b.box(x, y, 7, 7, WOOD); if (i < 8) jar(b, x + 3, y + 6, 2.4, ['#c8a468', '#a8542e', '#e8dcc0', '#6a8f5a'][i * 3 % 4]); else b.p(x + 3, y + 3, GOLD); });      // 料抽屉
    b.put(man(8), 52, 43 + f); for (const x of [4, 38, 80, 110]) post(b, x, 32, 50);
    beam(b, 4, 33, 110, 6); bracket(b, 4, 30, 110); b.put(flying(118, 30, 0.82, 6, JADE, snow), 0, 0).desk(4, 66, 110, 16);
    each([[8, '#e8d8b4'], [24, '#8a4a2a'], [84, '#5a4a4a'], [100, '#e8503a']], (x, c) => b.box(x, 60, 13, 7, WOODD).ball(x + 6.5, 60, 5.6, 2.8, c));
    lamp(b, 20, 38); lamp(b, 97, 38); board(b, 48, 31, '茶酒', '#5a2026', GOLD);
  }, (o, t, e) => [e.look === 'snow', slow(t * 1.6, 1)]);
  /** 小吃摊：[棚子, 谁, 戴什么]。 */
  const SNACK = [['#4f86a8', 27], [HOT, 63, 'band'], ['#3f8878', 69, 'cap'], ['#e08a2e', 0]];
  thing('snack', 54, 42, (b, v, f) => {
    const [col, n, hat] = SNACK[v]; for (const x of [2, 49]) b.r(x, 8, 3, 34, WOOD).r(x, 8, 1, 34, WOODL);
    b.put(man(n, hat), 19, 7 + (f && v % 2)).desk(1, 27, 52, 14).box(18, 30, 17, 8, col);
    if (v === 0) { for (const x of [5, 14, 38]) b.r(x, 26, 9, 1, '#a8cce0').r(x + 1, 25, 7, 1, WHITE); times(3, (i) => { const y = 22.6 - (i % 2) * 2; b.ell(7 + i * 2.4, y, 1.7, 1.5, '#d7a468').ell(17 + i * 2.4, y, 1.7, 1.6, PAPER).p(17 + i * 2, y - 1.6, HOT).ell(41 + i * 2.2, y, 1.7, 1.6, '#e08a2e'); }); }
    if (v === 1) { b.ball(12, 26, 9, 2.6, IRON); times(4, (i) => b.r(6 + i * 3, 24 + (i % 2), 3, 1, i % 2 ? '#f0b8a0' : '#e08a70')); b.ball(42, 24, 7, 3.4, '#e8b45a'); times(5, (i) => b.p(37 + i * 2, 22 + (i % 2), PAPER)); steam(b, 10, 22, f); }
    if (v === 2) { b.ball(12, 20, 8, 8, '#dc9448').box(9, 7, 6, 4, '#dc9448').line(19, 18, 24, 12, '#a8602a').line(19, 19, 24, 13, '#dc9448'); times(3, (i) => b.box(35 + i * 5, 24, 4, 3, '#cfe4f4')); steam(b, 24, 9, f); steam(b, 41, 20, 1 - f); }
    if (v === 3) { b.ball(13, 25, 10, 3.4, IRON); times(11, (i) => b.r(6 + (i * 5 + f * 2) % 14, 22 + (i * 3) % 4, 2, 2, i % 3 ? '#8a4a2a' : '#c07a3c')); b.line(20, 24, 26, 15, WOODL).box(38, 16, 12, 11, '#8a5a44').r(41, 21, 6, 5, DARK).r(42, 23, 4, 3, FIRE[2 - f]).ball(41, 15, 3, 2, '#c86a44').ball(46, 15, 3, 2, '#c86a44'); steam(b, 44, 12, f); }
    awning(b, 0, 2, 54, 6, '#fff6d0', col);
  }, (o, t) => [o.id, slow(t * 3, o.id)]);

  // 擂台
  thing('stage', 136, 96, (b, snow, f) => {
    post(b, 3, 14, 66); post(b, 129, 14, 66); b.r(6, 18, 124, 34, '#8a2f3a'); for (let x = 6; x < 130; x += 6) b.r(x, 18, 2, 34, '#a83e46');
    times(124, (i) => { const s = Math.round(5 * Math.abs(Math.sin(i / 124 * Math.PI * 4))); b.r(6 + i, 18, 1, 5 + s, '#e8b23a').p(6 + i, 23 + s, '#fff0a0'); });
    b.ell(68, 37, 13, 9, GILT[1]).ell(68, 37, 11.6, 7.8, '#fff0c0').ell(66, 37, 6, 3, HOT).r(72, 34, 2, 6, HOT).p(63, 36, WHITE);
    beam(b, 2, 12, 132, 6); bracket(b, 0, 9, 136); b.put(flying(136, 11, 0.94, 5, JADE, snow), 0, -5);
    times(30, (y) => b.r(2 - (y >> 4), 52 + y, 132 + (y >> 3), 1, y % 7 === 6 ? '#a8362e' : '#c8483a')); b.r(0, 52, 136, 1, RED[3]); each([[8, 54, 120, 1], [8, 79, 120, 1], [8, 54, 1, 26], [127, 54, 1, 26]], (...q) => b.r(...q, GOLD));
    times(4, (i) => { const x = 14 + i * 29; b.box(x, 60, 21, 13, '#888a96').r(x + 7, 66, 7, 6, DARK).r(x + 8, 68, 5, 4, FIRE[(i + f) % 2 ? 1 : 2]).ball(x + 10.5, 59, 8, 2.8, IRON).line(x + 18, 58, x + 24, 55, WOOD); });
    b.desk(0, 82, 136, 14); times(3, (i) => b.box(54 - i * 2, 82 + i * 5, 28 + i * 4, 5, WOODL)); lamp(b, 12, 18, 5); lamp(b, 122, 18, 5);
  }, (o, t, e) => [e.look === 'snow', fire(t)]);
  thing('gong', 32, 40, (b, f) => { post(b, 2, 4, 36, 3); post(b, 27, 4, 36, 3); b.box(0, 3, 32, 3, RED[2]).r(12, 6, 1, 3, INK).r(19, 6, 1, 3, INK).ell(16 + f, 19, 10.4, 10.4, GILT[0]); [9, 6.4, 2.6].forEach((r, i) => b.ell(15.4 + f, 18.4, r, r, GILT[i + 1])); for (const x of [1, 24]) b.r(x, 37, 7, 3, WOODD).r(x < 9 ? 0 : 29, 1, 3, 3, GOLD); b.line(24, 31, 29, 24, WOODL).r(22, 30, 4, 4, HOT); }, (o, t) => [slow(t, 2)]);
  thing('judges', 38, 46, (b) => { b.box(0, 26, 38, 4, PALE).box(0, 30, 38, 16, RED[1]).r(0, 43, 38, 1, GOLD); times(3, (i) => { const x = 4 + i * 12; b.r(x - 1, 14, 8, 5, WOODD).box(x, 19, 7, 8, PAPER).r(x + 2, 21, 3, 4, HOT).ell(x + 3.5, 37, 3, 3, GILT[1]); }); });

  // 街上零碎
  thing('lion', 18, 28, (b, v) => { b.box(1, 18, 16, 10, BRICK[2]).ball(9, 13, 5.4, 6, BRICK[3]); b.ell(8.6, 6, 6, 5.4, BRICK[1]).ell(8.2, 5.8, 5, 4.6, BRICK[3]); each([[3, 3], [6, 1], [10, 1], [13, 3], [14, 6], [3, 8]], (x, y) => b.ell(x, y, 1.6, 1.6, BRICK[2]).p(x - 1, y - 1, '#e2e8f0')); b.p(6, 6, INK).p(10, 6, INK).r(7, 8, 3, 2, '#8a4a4a').r(7, 8, 3, 1, INK).r(4, 15, 3, 4, BRICK[3]).r(10, 15, 3, 4, BRICK[2]); return v && Px.flipX(out(b)); }, (o) => [o.v]);
  thing('cote', 34, 42, (b, f) => { b.r(8, 26, 3, 16, WOOD).r(23, 26, 3, 16, WOOD).box(4, 10, 26, 17, WOODL); times(6, (i) => b.ell(9.5 + (i % 3) * 8, 15 + (i >> 1 & 2) * 4, 2.6, 2.8, INK)); b.put(gable(34, 11), 0, 0); each([[8, 14, WHITE], [24, 22, GREY[2]], [26 + f, 7, GREY[2]], [2, 9, WHITE], [14, 38, GREY[2]]], (x, y, c) => b.ell(x + 1, y, 2.6, 1.6, c).r(x - 2, y - 3, 2, 3, c).p(x - 3, y - 2, '#f0a040').p(x - 2, y - 3, INK)); }, (o, t) => [slow(t * 2, 1)]);
  thing('desk', 48, 30, (b) => { b.box(0, 13, 48, 4, PALE).r(3, 17, 3, 13, WOOD).r(42, 17, 3, 13, WOOD).box(3, 9, 22, 6, '#fffaf0').r(28, 11, 6, 3, INK).box(36, 6, 5, 8, '#7fb0c8').line(37, 1, 38, 6, WOODL).line(40, 0, 39, 6, WOODL).r(36, 0, 2, 2, INK); write(b, '鱼', 5, 7, INK); b.r(15, 9, 7, 1, INK).r(18, 9, 1, 5, INK); each([[7, 19, HOT], [18, 21, '#2f5f96'], [30, 19, INK]], (x, y, c) => b.box(x, y, 10, 11, c).r(x + 3, y + 3, 4, 1, GOLD).r(x + 4, y + 3, 1, 5, GOLD).r(x + 3, y + 6, 4, 1, GOLD)); });
  thing('oven', 38, 46, (b, f) => { bricks(b, 2, 14, 34, 32, CLAY); b.box(0, 11, 38, 4, '#8a5a48').box(12, 2, 14, 10, '#8a5a48').box(10, 0, 18, 3, '#6a3f38').ell(19, 33, 11, 11, DARK).r(8, 33, 22, 9, DARK).r(8, 22, 22, 1, IRON); times(3, (i) => b.r(11 + i * 7, 23, 1, 2, IRON).ball(11.5 + i * 7, 29, 2.8, 4.4, '#d87a34')); flame(b, 10, 37, f); flame(b, 17, 36, 1 - f); steam(b, 18, 5, f); }, (o, t) => [fire(t)]);
  thing('tea', 38, 40, (b, f) => { b.r(2, 8, 2, 32, WOOD).r(34, 8, 2, 32, WOOD).desk(0, 26, 38, 14).ball(11, 20, 5.6, 5, '#e0a04a').line(16, 20, 20, 16, '#a8602a').line(6, 16, 11, 11, INK).line(11, 11, 16, 16, INK); times(3, (i) => b.box(23 + i * 4, 23, 3, 3, i % 2 ? '#7fb0c8' : PAPER)); awning(b, 0, 2, 38, 5, PAPER, '#4f8a72'); b.r(13, 30, 11, 9, PAPER); write(b, '茶', 15, 31, '#4a6a4a'); steam(b, 21, 14, f); }, (o, t) => [slow(t * 3, 2)]);

  thing('curtain', 36, 34, (b) => { post(b, 0, 4, 30); post(b, 32, 4, 30); b.box(0, 2, 36, 5, RED[2]).r(4, 7, 28, 22, '#2f5f96'); times(4, (i) => b.r(4 + i * 7, 7, 1, 22, '#23486e').r(5 + i * 7, 7, 1, 21, '#4f86b8')); b.ell(18, 17, 6.6, 6.6, PAPER); write(b, '鱼', 15, 14, '#23486e'); });
  thing('stove', 50, 38, (b, f, on) => {
    bricks(b, 0, 16, 50, 22, CLAY); b.box(0, 14, 50, 4, '#c8c0b8').box(38, 0, 9, 15, '#8a5a48').box(37, 0, 11, 2, '#6a3f38').r(9, 24, 12, 11, DARK).r(29, 26, 9, 9, DARK).r(10, 32, 10, 3, '#e2602a');
    if (on) flame(b, 10, 29, f);
    b.ell(15, 14, 11, 4, '#17121a').ell(15, 12.4, 10.4, 3, IRON).ell(15, 12, 8.6, 2, DARK).r(3, 14, 24, 2, '#17121a').ball(33, 12, 6, 2, WOODL).r(32, 9, 2, 3, WOODD);
    each([[1, 3], [5, 1]], (x, y) => b.r(x, y, 1, 8, WOOD).r(x - 1, y + 7, 3, 3, IRON)); steam(b, 12, 8, f);
  }, (o, t, e) => [fire(t), !!e.state && G.Capital.lit(e.state)]);
  thing('note', 14, 18, (b) => { b.box(0, 0, 14, 17, '#e8d4a0').r(6, 0, 2, 2, HOT); each([[3, 8], [6, 10], [9, 6], [12, 7]], (y, w) => b.r(2, y, w, 1, '#6a5040')); b.ell(9, 10, 2, 1.6, 'rgba(150,90,30,.45)').p(11, 4, '#8a5a2a'); });
  thing('table', 80, 30, (b) => { b.box(2, 22, 76, 3, WOODL).r(8, 25, 3, 5, WOODD).r(68, 25, 3, 5, WOODD).r(0, 8, 80, 8, PALE).r(0, 15, 80, 3, WOOD).r(4, 18, 3, 6, WOODD).r(73, 18, 3, 6, WOODD).ell(40, 11, 8, 2.6, WHITE).ell(40, 10.4, 5, 1.6, DARK).r(45, 8, 2, 4, DARK); for (const x of [6, 18, 27, 54, 68]) b.ell(x + 3, 12, 3.4, 1.8, '#7fb0c8').ell(x + 3, 11.4, 2.6, 1, WHITE).r(x + 7, 9, 1, 5, '#8a4a2a'); b.box(61, 4, 4, 7, HOT); });
  thing('jars', 34, 26, (b) => { each([[9, '#8a4a2a'], [25, '#6a3f38']], (x, c) => { jar(b, x, 25, 8, c); b.ball(x, 8.6, 5, 2.6, HOT); }); b.r(5, 13, 9, 9, PAPER); write(b, '酒', 6, 14, INK); });
  thing('wood', 18, 38, (b) => times(21, (i) => { const j = i / 3 | 0, x = 4 + (i % 3) * 5 + (j % 2); b.ell(x, 35 - j * 5, 2.8, 2.6, i % 2 ? PALE : WOODL).ell(x, 35 - j * 5, 1.4, 1.2, WOOD); }));

  // 夜市
  const shade = (b, x, y, kind, on) => {
    const q = (day, night) => (on ? night : day), G2 = q('#e8d8b4', '#fff0c0'), O2 = q('#d88a4a', '#ff9a3a');
    b.r(x, y - 3, 1, 3, WOODD);
    if (kind === 0) b.ell(x + 0.5, y + 4, 5, 4.4, q('#c8584a', '#ff5a3a')).ell(x + 0.5, y + 4, 2.2, 4, q('#dc8a72', '#ffc46a')).r(x - 2, y - 1, 5, 1, GOLD).r(x - 2, y + 8, 5, 1, GOLD);
    else if (kind === 1) b.ell(x + 1, y + 4, 5.4, 3.2, O2).ell(x, y + 3.4, 3, 1.8, G2).r(x + 6, y + 1, 2, 6, O2).p(x - 3, y + 3, INK);
    else if (kind === 2) b.ell(x + 0.5, y + 5, 4.4, 3.6, G2).ell(x - 1, y + 1, 1.4, 3, G2).ell(x + 2.6, y + 1, 1.4, 3, G2).p(x - 1, y + 4, HOT).p(x + 2, y + 4, HOT);
    else if (kind === 3) { each([[-4, 5], [4, 5], [-2, 3], [2, 3], [0, 2]], (dx, dy) => b.ell(x + 0.5 + dx, y + dy + 2, 2, 3, q('#d89aa8', '#ff9ab0'))); b.ell(x + 0.5, y + 5, 2, 2, G2).r(x - 4, y + 9, 9, 1, q('#7aa07a', '#8adc8a')); }
    else b.r(x - 3, y, 7, 9, q('#7a9ab0', '#8ad0f0')).r(x - 2, y + 1, 5, 7, G2).r(x - 3, y, 7, 1, GOLD).r(x - 3, y + 8, 7, 1, GOLD);
  };
  thing('riddle', 68, 50, (b, on, f) => {
    post(b, 0, 6, 44); post(b, 64, 6, 44); b.box(0, 4, 68, 4, RED[2]).box(4, 22, 60, 2, WOOD).r(0, 1, 4, 4, GOLD).r(64, 1, 4, 4, GOLD).r(2, 47, 64, 3, WOODD);
    times(5, (i) => shade(b, 10 + i * 12, 11, (i * 3 + 1) % 5, on));
    times(6, (i) => { const x = 7 + i * 10 + (f && i % 2); b.box(x, 24, 5, 15, i % 2 ? '#f4c8b8' : PAPER).r(x + 1, 27, 3, 1, INK).r(x + 2, 29, 1, 3, INK).r(x + 1, 33, 3, 1, INK); });
  }, (o, t, e) => [dark(e), slow(t * 2, 0)]);
  thing('swap', 50, 38, (b, f) => { b.put(who({ ...S.plain(25), hat: 'straw', beard: true }), 17, f).box(0, 20, 50, 18, '#2f3c74').r(0, 20, 50, 3, '#5a6aa0'); times(6, (i) => b.r(3 + i * 8, 26, 3, 3, GOLD).p(4 + i * 8, 27, INK)); jar(b, 7, 21, 4, '#5f9ab8'); b.box(13, 17, 5, 4, '#a8dcc0').box(35, 15, 8, 6, '#c89a4a').line(45, 11, 45, 20, PAPER).ell(45, 11, 1.6, 2, HOT).box(20, 29, 11, 8, PAPER).line(22, 32, 28, 32, HOT).line(23, 35, 28, 35, BLUE); }, (o, t) => [slow(t, 5)]);
  thing('booth', 52, 42, (b, v, on, f) => {
    if (v === 3) { b = brush(34, 42).put(man(58, 'band'), 12, 9).desk(0, 27, 34, 14).ball(9, 26, 8, 3, IRON).ell(9, 25, 6.6, 2.2, PAPER).r(6, 32, 7, 6, DARK).r(7, 34, 5, 4, FIRE[2 - f]).box(24, 24, 4, 3, '#7fb0c8').box(29, 24, 4, 3, '#7fb0c8').r(2, 8, 1, 19, WOODD); steam(b, 8, 21, f); steam(b, 12, 18, 1 - f); shade(b, 3, 8, 0, on); return out(b); }
    for (const x of [1, 48]) b.r(x, 6, 3, 36, WOOD).r(x, 6, 1, 36, WOODL);
    if (v === 0) { b.put(man(4), 18, 17 + f).desk(1, 34, 50, 8); times(7, (i) => shade(b, i < 4 ? 8 + i * 12 : [8, 37, 43][i - 4], i < 4 ? 12 : 25, (i < 4 ? i : i - 2) % 5, on)); }
    if (v === 1) { b.r(4, 8, 44, 24, DARK).r(6, 10, 40, 20, on ? '#ffeb9c' : '#e8dcc0').box(0, 32, 52, 10, RED[1]).r(0, 39, 52, 1, GOLD); each([[12 + f * 2, 1, '#a8362e', '#2f6f5a'], [35 - f * 2, -1, '#2f4a86', '#c87a2a']], (x, d, c, e) => b.r(x - 1, 16, 4, 4, c).r(x - 2, 20, 6, 6, e).line(x + d * 4, 21, x + d * 8, 18, c).r(x - 1, 26, 1, 3, INK).r(x + 2, 26, 1, 3, INK)); }
    if (v === 2) { b.put(man(65, 'cap'), 18, 12).desk(1, 30, 50, 12); each([[8, PAPER, HOT], [40, '#e8b84a', '#2f4a86']], (x, c, e) => b.ell(x, 17, 4.4, 5, c).r(x - 3, 15, 2, 2, INK).r(x + 1, 15, 2, 2, INK).r(x - 2, 19, 4, 1, e).p(x, 13, e)); each([[8, 28, HOT], [16, 27, '#5fb0e0'], [36, 27, GOLD], [44, 28, '#86c46a']], (x, y, c) => { b.r(x, y - 1, 1, 6, WOODD); if (f) b.r(x - 2, y - 3, 5, 1, c).r(x, y - 5, 1, 5, c); else b.line(x - 2, y - 5, x + 2, y - 1, c).line(x + 2, y - 5, x - 2, y - 1, c); }); }
    awning(b, 0, 1, 52, 5, '#fff6d0', ['#8a5a9a', '#5a4a8a', BLUE][v]);
  }, (o, t, e) => [o.v, dark(e), slow(t * (o.v === 2 ? 6 : 2), o.v)]);
  thing('rope', 12, 76, (b) => { for (const y of [4, 34, 64]) post(b, 4, y, 12); times(2, (j) => { times(20, (i) => b.p(6 + 3 * Math.sin(i / 19 * Math.PI), 14 + j * 30 + i, WOODL)); times(3, (i) => b.r(8, 17 + j * 30 + i * 5, 4, 3, i % 2 ? GOLD : HOT)); }); });

  // 贡院
  thing('hall', 134, 62, (b, snow) => {
    bricks(b, 6, 24, 122, 38); b.clear(51, 36, 32, 26).r(49, 34, 36, 3, RED[2]); post(b, 47, 24, 38); post(b, 83, 24, 38);
    for (const x of [18, 104]) { b.r(x - 2, 34, 16, 28, BRICK[0]); O.doorAt(b, x, 36, 12, 26, RED[0]); times(6, (i) => b.p(x + 3 + (i % 3) * 3, 42 + (i >> 1) * 6, GOLD)); }
    beam(b, 5, 23, 124, 6); bracket(b, 4, 20, 126); b.put(flying(134, 20, 0.84, 6, GREY, snow), 0, 0); board(b, 56, 22, '贡院', DARK, GOLD);
  }, snowy);
  thing('bar', 34, 38, (b) => { b.r(0, 0, 34, 38, RED[0]); for (const x of [1, 18]) { b.r(x, 1, 15, 37, RED[1]).r(x, 1, 1, 37, RED[2]); times(12, (i) => b.r(x + 3 + (i % 3) * 4, 5 + (i / 3 | 0) * 8, 2, 2, GOLD)); } times(30, (i) => b.r(2 + i, 6 + i * 0.8, 1, 4, PAPER).r(31 - i, 6 + i * 0.8, 1, 4, PAPER)); b.r(12, 13, 10, 10, PAPER).r(14, 15, 6, 6, HOT).r(16, 17, 2, 2, PAPER); });
  /** 号舍；his 是他那间。 */
  const cells = (w, v, snow, on, his) => memo('cells' + [w, v, snow, on, his], () => {
    const b = brush(w, 46); bricks(b, 0, 18, w, 28); b.put(gable(w, 21, snow), 0, 0);
    if (his) b.r(2, 23, 28, 22, '#4a3438').r(3, 38, 26, 3, PALE).r(3, 41, 26, 1, WOODD).box(3, 31, 16, 3, WOODL).ell(23, 30, 3, 3.4, '#f6d068').ell(23, 30.6, 1.4, 1.8, '#fffbe0').r(6, 27, 6, 4, PAPER).r(7, 28, 4, 1, INK).line(14, 26, 16, 30, WOODL).r(13, 18, 7, 6, INK).r(14, 19, 5, 4, '#ffeb9c').r(15, 20, 3, 1, RED[1]).r(16, 20, 1, 3, RED[1]);
    else times(w / 16, (i) => {
      const x = i * 16 + 2, k = hash2(i + v * 5, 7); b.r(x, 23, 12, 22, INK).box(x + 1, 38, 10, 3, WOODL).r(x + 1, 32, 10, 1, WOOD);
      if (k < 0.24) b.r(x + 3, 35, 3, 3, '#7fb0c8'); else if (k < 0.45) b.r(x + 6, 34, 4, 4, PAPER); else if (k < 0.6) b.ell(x + 6, 43, 3, 2, IRON).p(x + 6, 42, FIRE[2]); else if (k < 0.75) b.line(x + 9, 27, x + 7, 37, WOODL).r(x + 5, 36, 4, 2, '#d8c48a');
      if (on && k > 0.7) b.r(x + 4, 28, 3, 3, GOLD).p(x + 5, 27, WHITE);
    });
    return out(b);
  });
  draw.capitalcells = (o, t, e) => cells(o.w * 16, o.v, e.look === 'snow', dark(e)); draw.capitalcell = (o, t, e) => cells(32, 0, e.look === 'snow', 1, 1);

  const LEAF = { spring: ['#5f9a4a', '#86bc5a', '#b4dc7e'], summer: ['#3f7f45', '#5a9e52', '#86c46a'], autumn: ['#b87a24', '#e0a63a', '#f6d068'], snow: ['#8a7a72', '#a89a92', WHITE] }, BARK = '#7a5a44';
  const CROWN = [[14, 28, 13, 11, 0], [44, 27, 13, 11, 0], [29, 17, 18, 15, 0], [22, 34, 12, 8, 0], [38, 35, 12, 8, 0], [12, 25, 10, 8, 1], [42, 24, 10, 8, 1], [27, 13, 14, 11, 1], [22, 31, 9, 6, 1], [9, 21, 5, 4, 2], [23, 8, 8, 5, 2], [39, 20, 5, 4, 2]];
  thing('tree', 58, 68, (b, v, look) => {
    const L = LEAF[look || 'summer']; b.r(26, 40, 7, 28, BARK).r(26, 40, 2, 28, '#a8846a').r(31, 40, 2, 28, '#5a342e').r(23, 64, 13, 4, BARK);
    let c;
    if (look === 'snow') {      // 枝条不描边，免得黑成一团
      each([[28, 44, 17, 30], [30, 44, 41, 28], [29, 40, 29, 20]], (...q) => b.line(...q, BARK).line(q[0] + 1, q[1], q[2] + 1, q[3], BARK)); c = out(b);
      const g = c.getContext('2d'), dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); }, twig = (x, y, a, n) => times(n, (i) => { const X = Math.round(x + Math.cos(a) * i), Y = Math.round(y - Math.sin(a) * i); dot(X + 1, Y + 1, '#8a6a54'); dot(X + 1, Y, WHITE); if (n > 8 && i % 5 === 4) twig(X, Y, a + (i % 2 ? 0.7 : -0.7), n * 0.5); });
      each([[16, 30, 2.5, 15], [17, 30, 1.8, 17], [42, 28, 0.7, 16], [41, 28, 1.3, 17], [29, 21, 1.9, 17], [30, 21, 1.2, 18], [23, 37, 2.7, 15], [36, 36, 0.4, 16]], twig);
    } else {
      each(CROWN, (x, y, rx, ry, k) => b.ell(x, y, rx, ry, L[k])); b.g.globalCompositeOperation = 'source-atop';
      times(60, (i) => b.r(3 + hash2(i, v + 3) * 51, 4 + hash2(v + 9, i) * 37, 2, 1, look === 'spring' && i % 2 ? '#fffaf0' : L[i % 3 ? 2 : 0])); c = out(b);
    }
    return v ? Px.flipX(c) : c;
  }, (o, t, e) => [o.v, e.look]);
  thing('willow', 56, 60, (b, v, look, f) => {
    const [d, m, l] = LEAF[look || 'summer'], bare = look === 'snow'; b.r(25, 26, 6, 34, '#6a5040').r(25, 26, 2, 34, '#94765e').r(22, 57, 12, 3, '#6a5040').line(28, 28, 16, 14, '#6a5040').line(28, 28, 40, 13, '#6a5040').line(28, 26, 28, 10, '#6a5040');
    if (!bare) b.ell(28, 14, 20, 11, d).ell(26, 11, 17, 8, m).ell(22, 8, 9, 4, l);
    const c = out(b), g = c.getContext('2d');
    times(34, (i) => { const n = 20 + 19 * hash2(i, v + 21); g.fillStyle = bare ? (i % 2 ? d : l) : [d, m, l, d][i % 4]; for (let y = bare ? 0 : 4; y < n; y++) if (!bare || y % 4) g.fillRect(Math.round(5 + i * 1.45 + (y / n) ** 2 * (f ? 3 : 1) + (i - 17) * y * 0.006), Math.round(10 + Math.abs(i - 17) * 0.55 + y), 1, 1); });
    return c;
  }, (o, t, e) => [o.v, e.look, slow(t * 1.4, o.v * 3)]);

  // 桥头、城墙上
  const wheel = (b, x, y, r) => { b.ell(x, y, r, r, WOODD).ell(x, y, r - 1.6, r - 1.6, '#c8a468'); times(4, (i) => { const c = Math.cos(i * 0.785) * (r - 1), s = Math.sin(i * 0.785) * (r - 1); b.line(Math.round(x - c), Math.round(y - s), Math.round(x + c), Math.round(y + s), WOOD); }); return b.ell(x, y, 1.6, 1.6, IRON); };
  thing('broken', 98, 34, (b) => { times(7, (i) => b.line(10 + i * 9, 10 + i * 1.4, 44 + i * 8, 6 + i * 2, i % 2 ? WOODL : WOOD).line(10 + i * 9, 11 + i * 1.4, 44 + i * 8, 7 + i * 2, WOODD)); wheel(b.box(20, 15, 52, 8, WOOD).line(18, 24, 2, 31, WOOD).line(18, 25, 2, 32, WOODD), 34, 25, 8).ell(84, 28, 9, 4, WOODD).ell(84, 27, 7.4, 2.8, '#c8a468').line(77, 27, 91, 27, WOOD).r(62, 24, 7, 3, PALE); });
  thing('rick', 40, 34, (b) => { wheel(b.box(8, 14, 24, 8, RED[1]).box(9, 2, 22, 3, '#2f5f96').r(10, 5, 2, 10, WOODD).r(28, 5, 2, 10, WOODD).box(11, 11, 18, 4, '#e8b84a').line(32, 19, 39, 25, WOOD).line(32, 20, 39, 26, WOODD), 20, 25, 8); });
  thing('creel', 20, 22, (b, f) => { b.ball(10, 14, 8, 7, '#d8b46a'); times(4, (i) => b.r(3, 9 + i * 3, 14, 1, '#a87c3c').r(5 + i * 3, 9, 1, 11, '#a87c3c')); b.ell(10, 7, 6, 2.4, INK).line(3, 7, 8, 0, '#a87c3c').line(8, 0, 17, 7, '#a87c3c'); if (f) b.line(9, 6, 7, 1, GREY[2]).r(6, 0, 3, 2, GREY[3]); }, (o, t) => [slow(t * 2, 4)]);
  thing('boat', 56, 30, (b, f) => { const y = 14 + f; times(12, (i) => { const k = (i / 11) ** 2; b.r(Math.round(2 + 8 * k), y + i, Math.round(52 - 16 * k), 1, i < 2 ? PALE : i < 8 ? WOOD : WOODD); }); b.r(6, y + 2, 44, 2, INK).ell(28, y + 2, 13, 11, '#b89a5c').r(12, y + 2, 34, 11, WOOD).r(24, y - 4, 8, 6, DARK).r(12, y + 2, 34, 1, PALE).r(48, y - 10, 1, 13, WOODD); lamp(b, 48, y - 10, 2); }, (o, t) => [slow(t, 1)]);
  thing('ramp', 34, 30, (b) => { post(b, 0, 0, 30); post(b, 30, 0, 30); b.box(4, 6, 26, 3, WOODL).box(4, 20, 26, 3, WOODL); times(5, (i) => b.r(6 + i * 5, 3, 2, 25, WOOD).r(6 + i * 5, 3, 1, 25, WOODL)); b.r(13, 10, 9, 8, PAPER).r(15, 12, 5, 1, HOT).r(17, 12, 1, 5, HOT); });
  thing('lamp', 18, 28, (b, on, f) => { b.box(1, 14, 16, 14, BRICK[2]).r(1, 20, 16, 1, BRICK[1]); if (on) b.r(5, 12, 8, 2, WOOD).ell(9, 7, 4.6, 5, '#ff9a4a').ell(9, 7.4, 3, 3.6, '#ffe08a').ell(9 + f * 0.6, 8, 1.4, 2.2, '#fffaf0').r(6, 1, 6, 1, GILT[1]).r(6, 12, 6, 1, GILT[1]); }, (o, t, e) => [!!e.state && G.Side.past(e.state, 'capital5'), fire(t * 0.6)]);
  thing('drum', 34, 38, (b) => { for (const x of [5, 22]) b.line(x < 9 ? 5 : 29, 37, x < 9 ? 13 : 21, 26, WOOD).line(x < 9 ? 4 : 30, 37, x < 9 ? 12 : 22, 26, WOODD); b.ell(17, 16, 14.6, 14.6, RED[0]).ell(17, 16, 13, 13, GOLD).ell(17, 16, 12, 12, PAPER).ell(15, 14, 8, 8, '#fffbe0').ell(17, 16, 3, 3, PALE); times(12, (i) => b.p(17 + Math.cos(i * 0.524) * 13.6, 16 + Math.sin(i * 0.524) * 13.6, INK)); });
  thing('bench', 32, 13, (b) => { b.box(0, 2, 32, 5, BRICK[2]).r(4, 7, 5, 6, BRICK[1]).r(23, 7, 5, 6, BRICK[1]); });
  thing('flag', 34, 56, (b, v, f) => { const [c, e] = [['#e8b23a', HOT], ['#c8483a', GOLD], ['#2f5f96', PAPER], ['#e8b23a', '#2f5f96']][v]; b.r(2, 2, 2, 54, WOOD).r(2, 2, 1, 54, WOODL).ell(3, 1.6, 2, 2, GOLD); times(28, (x) => { const s = Math.round(2.4 * Math.sin(x / 4.2 - f * 2.1) * (x / 28)), h = 20 - Math.round(x * 0.2); b.r(4 + x, 6 + s, 1, h, e); if (x < 27) b.r(4 + x, 7 + s, 1, h - 2, s > 0 ? dim(c, 0.14) : c); }); b.ell(15, 15, 4, 4, e).ell(15, 15, 2, 2, c); }, (o, t) => [o.v, Math.floor(t * 4 + o.v) % 3]);
  thing('palace', 64, 32, (b) => { b.r(0, 0, 64, 32, GILT[1]).r(2, 2, 60, 26, RED[0]); for (const x of [3, 33]) { b.r(x, 3, 28, 25, RED[1]).r(x, 3, 1, 25, RED[2]); times(20, (i) => b.r(x + 3 + (i % 5) * 5, 5 + (i / 5 | 0) * 6, 2, 2, GOLD)); } return b.ell(28, 17, 2, 2, GILT[2]).ell(36, 17, 2, 2, GILT[2]).box(0, 28, 64, 4, '#e8e6e0').c; });
  const shop = () => memo('shop', () => { const b = brush(86, 82); b.r(6, 44, 74, 38, '#8a5a48'); bricks(b, 6, 70, 74, 12); for (const x of [5, 37, 77]) post(b, x, 44, 38); lattice(b, 16, 60, 14, 11); O.doorAt(b, 53, 59, 13, 23, RED[1]); beam(b, 5, 45, 76, 6); bracket(b, 5, 42, 76); return b.put(flying(86, 38, 0.76, 6, GREY, false), 0, 0).c; });

  A.add('capital', {
    parts: { flying, gable, post, beam, lamp, board, bricks, teeth, tower, shade, goldfish, brush, grow, GILT, GREY, JADE, SNOW, RED, BRICK },
    sprites: Object.assign(draw, { branch: (o, t, e) => { const c = A.COMMON.branch(o, t); return e.look === 'snow' ? c.white || (c.white = Px.brush(c.width, c.height).put(c, 0, 0).put(flying(86, 38, 0.76, 6, GREY, true), 1, 1).c) : c; } }),
    foot: { capitallion: 8, capitaltree: 9, capitalwillow: 8, capitaldesk: 20, capitaltea: 16, capitalcote: 12, capitalcreel: 8, capitaldrum: 13, capitalrick: 14, capitalbroken: 40, capitalflag: 3 },
    snow: { capitalsnack: 2, capitaltea: 2, capitalbooth: 2, capitallion: 1, capitalcote: 1, capitaloven: 2, capitalwillow: 1, capitaldrum: 1, capitalrick: 1, capitalwood: 2 },
    shop: { house: shop, front: [7, 45, 74, 5, 10, 32], door: [53, 23], window: [17, 60], note: 38, clerk: { ...S.plain(32), apron: true } },
    post: { lamp: '#ff8a4a', foot: BRICK[2], cap: (b) => b.r(4, 3, 7, 3, GILT[1]).r(4, 3, 7, 1, GILT[3]).r(6, 1, 3, 2, RED[1]) },
    cart: (b) => K.wagon(b, 6, 2, '#3f6a9a'),
    gallery: () => Object.keys(LEAF).flatMap((look, v) => Object.keys(draw).filter((k) => k !== 'branch').map((k) => [k, draw[k]({ id: v, v, w: 4, x: 0, y: 0 }, 0, { look, state: Object.assign(G.newState(), { clock: 8 + v * 4 }) })])),
  });
})(globalThis.G = globalThis.G || {});
