// 自家摊位名气五级往上的样子：五格货台、金字招牌、摊边挂灯的迎客松；讲价小窗里高出来的那一格、换了样的棚檐和柜台；大主顾、小厮、挑食盒的脚夫。
// 晚到的：没下到以前，还是原来那个摊子（art/bazaar.js、art/play.js）。什么时候画在哪儿见 ui/oldstall.js。
(function (G) {
  'use strict';

  const A = (G.StallArt = {}), Px = G.Px, PAL = G.PAL, T = G.TownArt.kit, K = G.Objects.kit, Y = G.PlayArt, memo = Px.memo(), { out } = Px, { lit, dim } = G.Color;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#e8b23a', SHINE = '#ffe27a', DEEP = '#a8741e', CREAM = '#fff3dc', INK = '#2c1e2c';
  const RED = ['#b8382c', '#e0634a', '#84241f'], CLOTH = ['#c8362c', '#ec6a4c', '#94231f'];

  // ---------- 零件 ----------

  /** 圆灯笼：r 多大，(x, y) 是挂绳的上头。 */
  function lamp(b, x, y, r, col) {
    const c = col || '#e8452f', cy = y + 3 + r;
    b.r(x, y, 1, 3, WOODD).r(x - 1, y + 2, 3, 1, GOLD).ell(x + 0.5, cy, r + 0.6, r, c).ell(x - r * 0.3, cy - r * 0.3, r * 0.36, r * 0.4, lit(c, 0.55)).r(x, y + 3, 1, r * 2 - 1, dim(c, 0.2)).r(x - 1, cy + r - 1, 3, 1, GOLD).r(x, cy + r, 1, 3, SHINE);
  }
  /** 金字招牌：黑漆底、金边，当中一条金鱼，两边搭着红绸。 */
  function board(b, x, y) {
    b.r(x, y, 34, 14, DEEP).r(x, y, 34, 1, SHINE).r(x + 1, y + 1, 32, 12, GOLD).r(x + 2, y + 2, 30, 10, INK).r(x + 2, y + 2, 30, 1, '#4a364a');
    b.ell(x + 16, y + 7, 5, 2.8, GOLD).ell(x + 15, y + 6.2, 3, 1.2, SHINE).r(x + 21, y + 5, 2, 5, GOLD).r(x + 23, y + 4, 2, 2, GOLD).r(x + 23, y + 9, 2, 2, GOLD).p(x + 12, y + 6, INK).r(x + 14, y + 3, 4, 1, GOLD);
    for (const u of [6, 27]) b.p(x + u + 1, y + 3, GOLD).r(x + u, y + 5, 3, 4, GOLD).p(x + u, y + 4, GOLD).p(x + u + 1, y + 4, GOLD).p(x + u - 1, y + 7, GOLD).r(x + u, y + 9, 3, 1, DEEP).r(x + u + 1, y + 6, 1, 3, SHINE);      // 渔火：鱼两边各一团火
    for (const [u, k] of [[-3, 1], [33, -1]]) b.ell(x + u + 2, y + 2, 3, 2.6, CLOTH[0]).ell(x + u + 1.4, y + 1.4, 1.4, 1, CLOTH[1]).r(x + u + 1, y + 4, 2, 9, CLOTH[0]).r(x + u + 1, y + 4, 1, 9, CLOTH[1]).r(x + u + 1 + k, y + 11, 2, 3, CLOTH[2]);
  }

  // ---------- 摊子 ----------

  const W = 56;
  /** 五格货台上的货：前头三样，后头高一层两样。x 是摊子的左边，cy 是柜台顶。 */
  const FRONT = { 1: [20], 2: [10, 30], 3: [4, 20, 36] }, BACK = { 1: [20], 2: [12, 28] }, RISE = 12;
  const lay = (b, items, spots, x, y) => items.forEach((id, i) => b.put(G.Icons.get(id), x + spots[items.length][i], y - 13));
  function shelf(b, items, x, cy, [mid, hi, low]) {
    const y = cy - RISE;
    b.r(x + 5, y, W - 10, RISE, low).r(x + 5, y, W - 10, 2, hi).r(x + 5, y + 2, W - 10, 1, mid);
    for (let u = 14; u < W - 8; u += 9) b.r(x + u, y + 3, 1, RISE - 3, mid);
    lay(b, items.slice(3, 5), BACK, x, y);
  }
  const front = (b, items, x, cy) => lay(b, items.slice(0, 3), FRONT, x, cy);
  /** 五级：还是原来的棚子，抬高一截，多一层货台。 */
  function plain(items) {
    const H = 66, b = Px.brush(W, H), top = 9, cy = H - 21;
    b.r(4, top + 9, W - 8, 32, '#6a4650').r(4, top + 9, W - 8, 4, '#4e3440');
    shelf(b, items, 0, cy, [WOOD, WOODL, WOODD]);
    for (const x of [2, W - 5]) b.r(x, top + 8, 3, H - top - 9, WOOD).r(x, top + 8, 1, H - top - 9, WOODL);
    T.awning(b, 0, top, W, 11, '#ee9a3a', CREAM);
    b.r(1, cy, W - 2, 20, WOOD).r(1, cy, W - 2, 2, PALE).r(1, cy + 2, W - 2, 1, WOODD).r(1, H - 3, W - 2, 2, WOODD);
    for (let x = 8; x < W - 4; x += 8) b.r(x, cy + 3, 1, 15, dim(WOOD, 0.22));
    b.r(6, cy + 6, W - 12, 8, '#ee9a3a').r(6, cy + 6, W - 12, 1, '#ffc87a'); for (let i = 0; i < W - 12; i++) b.r(6 + i, cy + 14, 1, [1, 2, 3, 3, 2, 1][i % 6], '#ee9a3a');
    front(b, items, 0, cy);
    b.r(W / 2 - 9, 0, 18, 12, WOODD).r(W / 2 - 8, 1, 16, 10, '#7a3326').r(W / 2 - 8, 1, 16, 1, '#b8604a').ell(W / 2, 6.4, 3.6, 3.4, '#ffb84a').r(W / 2 - 2, 2, 5, 1, GOLD).r(W / 2 - 2, 10, 5, 1, GOLD).r(W / 2 - 1, 4, 2, 4, '#fff2a0');
    return out(b);
  }
  /** 六级往上：瓦檐、红漆柱、金边红棚子，正当中挂着金字招牌，两头一对大灯笼。 */
  function grand(items) {
    const H = 78, b = Px.brush(W + 8, H), cy = H - 21, X = 4;
    b.r(X + 4, 26, W - 8, 34, '#5a3038').r(X + 4, 26, W - 8, 5, '#43222c');
    shelf(b, items, X, cy, RED);
    for (const x of [X + 1, X + W - 5]) b.r(x, 22, 4, H - 23, RED[0]).r(x, 22, 1, H - 23, RED[1]).r(x + 3, 22, 1, H - 23, RED[2]).r(x, 40, 4, 1, GOLD).r(x, H - 5, 4, 4, '#bdb4a8').r(x, H - 5, 4, 1, '#d9d0c4');
    K.roofAt(b, 0, 5, W + 8, 12, 8, '#3f8f86', 'tile');
    b.r(7, 4, W - 6, 2, '#6fc0b0').r(5, 3, 4, 3, GOLD).r(W - 1, 3, 4, 3, GOLD).r(0, 16, W + 8, 1, '#2a5f5a');
    T.awning(b, X - 1, 17, W + 2, 9, CLOTH[0], '#f6c64a');
    b.r(X + 1, cy, W - 2, 20, RED[0]).r(X + 1, cy, W - 2, 2, PALE).r(X + 1, cy + 2, W - 2, 1, GOLD).r(X + 1, H - 3, W - 2, 2, RED[2]);
    for (let x = 8; x < W - 4; x += 8) b.r(X + x, cy + 3, 1, 15, RED[2]);
    b.r(X + 6, cy + 5, W - 12, 9, '#f2c04a').r(X + 6, cy + 5, W - 12, 1, '#fff0a8').r(X + 6, cy + 12, W - 12, 1, DEEP); for (let i = 0; i < W - 12; i++) b.r(X + 6 + i, cy + 14, 1, [1, 2, 3, 3, 2, 1][i % 6], '#f2c04a');
    for (const x of [14, 28, 42]) b.ell(X + x, cy + 9, 2.6, 2.4, CLOTH[0]).r(X + x - 1, cy + 8, 2, 2, '#f2c04a');
    front(b, items, X, cy);
    board(b, X + 11, 1);
    lamp(b, X + 1, 24, 4.4); lamp(b, X + W - 2, 24, 4.4);
    return out(b);
  }
  /** 摊子现在的样子；items 是摊上还有货的几样，lv 名气几级。 */
  A.stall = (items, lv) => memo(`stall:${lv > 5}:${items.join()}`, () => (lv > 5 ? grand(items) : plain(items)));
  /** 气泡跟着往上挪多少：摊子高了；金字招牌要露出来，不能让它盖住。 */
  A.up = (lv) => (lv > 5 ? 38 : lv > 4 ? 8 : 0);
  /** 大灯笼在摊子底边正中往哪边、往上多少。 */
  A.LAMPS = [[-27, -46, '#ffb04a'], [26, -46, '#ffb04a']];

  // ---------- 迎客松 ----------

  const LEAF = ['#24513c', '#357350', '#559a68', '#8cc98a'];
  /** 树根在 (18, 底边)，长臂往右伸到路上；挂了几盏小灯笼、几条红绸。 */
  A.pine = () => memo('pine', () => {
    const b = Px.brush(62, 70), limb = (pts, w) => { for (let i = 1; i < pts.length; i++) for (let k = 0; k < w; k++) b.line(pts[i - 1][0] + k, pts[i - 1][1], pts[i][0] + k, pts[i][1], k === 0 ? '#a87850' : k === w - 1 ? '#5a3826' : '#7f5438'); };
    b.ell(18, 64, 14, 5, '#8f8a8c').ell(18, 62.6, 13, 4.4, '#c4bdb8').ell(18, 62.4, 10.5, 3.2, '#7a5a3a');                                   // 一圈石头围着
    for (let i = 0; i < 7; i++) b.r(5 + i * 4, 64 + Math.round(2.4 * Math.sin(Math.PI * (i + 0.5) / 7)), 1, 3, '#7a7478');
    limb([[15, 62], [14, 50], [19, 40], [16, 28], [20, 16]], 6);
    limb([[19, 41], [30, 36], [44, 34], [54, 30]], 3); limb([[16, 33], [8, 28]], 3); limb([[18, 24], [30, 18]], 2);
    const pad = (x, y, w) => b.ell(x, y + 2, w, 4, LEAF[0]).ell(x, y, w, 4, LEAF[1]).ell(x - 1, y - 1.2, w * 0.82, 2.6, LEAF[2]).ell(x - w * 0.2, y - 2.4, w * 0.46, 1.3, LEAF[3]);
    pad(20, 9, 13); pad(33, 16, 9); pad(8, 24, 8); pad(27, 26, 7); pad(52, 27, 9); pad(39, 31, 8);
    for (const [x, y] of A.PINE) lamp(b, x, y, 2.6);
    for (const [x, y, n] of [[13, 27, 7], [46, 33, 8], [24, 12, 6]]) b.r(x, y, 1, n, CLOTH[1]).r(x + 1, y + 1, 1, n, CLOTH[0]);
    return out(b);
  });
  A.PINE = [[6, 27], [30, 19], [36, 35], [55, 31], [12, 13]];
  A.ROOT = 18;

  // ---------- 讲价小窗 ----------

  const V = 150;
  /** 高出来的那一格：摆在柜台左手后头。 */
  A.rack = (gold) => memo('rack' + gold, () => {
    const b = Px.brush(34, 15), [mid, hi, low] = gold ? RED : [WOOD, WOODL, WOODD];
    b.r(1, 2, 32, 13, low).r(0, 0, 34, 2, gold ? '#f2c04a' : PALE).r(0, 2, 34, 1, hi).r(0, 3, 34, 1, dim(low, 0.3)).r(1, 4, 3, 11, mid).r(30, 4, 3, 11, mid).r(1, 4, 1, 11, hi);
    for (let x = 9; x < 30; x += 7) b.r(x, 5, 1, 10, dim(low, 0.25));
    return out(b);
  });
  /** 换了样的棚檐、柱子：红漆描金。 */
  A.counter = () => memo('counter', () => {
    const b = Px.brush(V, Y.counter().height), h = b.c.height;
    b.put(Y.counter(), 0, 0);
    for (const x of [0, V - 8]) b.r(x, 0, 8, h, RED[0]).r(x, 0, 2, h, RED[1]).r(x + 6, 0, 2, h, RED[2]).r(x, 22, 8, 2, GOLD).r(x, 44, 8, 2, GOLD);
    T.awning(b, 0, 0, V, 7, CLOTH[0], '#f6c64a');
    for (const x of [24, 126]) lamp(b, x, 9, 5);
    b.r(8, 10, V - 16, 1, DEEP);
    return b.c;
  });
  A.desk = () => memo('desk', () => {
    const b = Px.brush(V, 18);
    b.r(0, 0, V, 18, RED[0]).r(0, 0, V, 3, PALE).r(0, 3, V, 1, GOLD); for (let x = 12; x < V; x += 18) b.r(x, 5, 1, 13, RED[2]);
    for (let i = 0; i < V; i++) b.r(i, 4, 1, 6 + [1, 2, 3, 3, 2, 1][i % 6], '#f2c04a'); b.r(0, 4, V, 1, '#fff0a8').r(0, 9, V, 1, DEEP);
    return b.c;
  });

  // ---------- 大主顾那几个人 ----------

  // 次序跟 G.Patron.WHO 对着
  A.WHO = [
    { skin: 0, hair: 4, style: 'short', shirtColor: '#c08a34', pantsColor: '#a06e24', cut: 'robe', hat: 'cap', hatColor: '#5a3a2a', beard: true },
    { skin: 2, hair: 1, style: 'short', shirtColor: '#2f6a86', pants: 0, hat: 'band', hatColor: '#d8503e', beard: true },
    { skin: 0, hair: 4, style: 'bun', shirtColor: '#d83a34', pantsColor: '#a8262a', cut: 'dress', trim: '#ffcf4d' },
    { skin: 1, hair: 0, style: 'short', shirtColor: '#4a4a62', pantsColor: '#33334a', cut: 'coat', fur: '#d8c8a8', hat: 'turban', hatColor: '#8a3030', beard: true },
    { skin: 0, hair: 4, style: 'short', shirtColor: '#7fa294', pantsColor: '#64867a', cut: 'robe', hat: 'scholar', hatColor: '#2f3a36', beard: true },
  ];
  A.BOY = { skin: 1, hair: 0, style: 'short', shirtColor: '#5a86c8', pants: 1, hat: 'cap', hatColor: '#3f4a66' };
  A.PORTER = { skin: 2, hair: 0, style: 'short', shirtColor: '#d8c39a', pants: 1, hat: 'straw', hatColor: '#d9a45a' };
  /** 一根扁担两摞食盒，中点搭在肩上，盒底着地。full 是装满了：盖子边上冒热气，f 是哪一拍。 */
  A.pole = (full, f) => memo(`pole:${full}:${full ? f : 0}`, () => {
    const b = Px.brush(38, 21), box = (x) => {
      b.r(x + 4, 8, 1, 3, '#e8c890').r(x + 1, 10, 7, 1, DEEP).r(x, 11, 9, 9, RED[0]).r(x, 11, 1, 9, RED[1]).r(x + 8, 11, 1, 9, RED[2]);
      for (const y of [11, 15]) b.r(x, y, 9, 1, GOLD); b.r(x, 19, 9, 1, RED[2]).r(x + 3, 13, 3, 1, SHINE).r(x + 3, 17, 3, 1, SHINE);
    };
    box(1); box(28);
    b.r(2, 7, 34, 2, '#b98a52').r(2, 7, 34, 1, '#e0b87a').r(0, 6, 3, 2, '#b98a52').r(35, 6, 3, 2, '#b98a52');
    const c = out(b);
    if (full) { const g = c.getContext('2d'); g.fillStyle = 'rgba(255,250,236,0.85)'; for (const x of [5, 32]) for (const [dx, dy] of f ? [[0, 4], [1, 3], [1, 2]] : [[1, 4], [0, 3], [0, 1]]) g.fillRect(x + dx + 1, dy, 1, 1); }
    return c;
  });

  /** 图鉴用。 */
  A.gallery = () => [['五格货台', A.stall(['tuna', 'wood', 'grilled_fish', 'lobster', 'crab'], 5), 'sand'], ['金字招牌', A.stall(['tuna', 'wood', 'grilled_fish', 'lobster', 'crab'], 6), 'sand'], ['空的金摊子', A.stall([], 6), 'sand'], ['迎客松', A.pine(), 'sand'], ['食盒', A.pole(false, 0), 'sand'], ['装满的食盒', A.pole(true, 0), 'sand']]
    .concat(A.WHO.map((l, i) => [G.Patron.WHO[i].name, G.Sprites.char(l).down[0], 'sand']), [['小厮', G.Sprites.char(A.BOY).down[0], 'sand'], ['脚夫', G.Sprites.char(A.PORTER).down[0], 'sand']]);
})(globalThis.G = globalThis.G || {});
