// 海湾大集的美术：木栈道、牌坊、九个摊子、戏台、观海轮、沙滩上的小摆设；还有换来摆进大堂的摆设、金鱼和鱼缸。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, K = G.Objects.kit, T = G.TownArt.kit;
  const Z = (G.BazaarArt = {});
  const TILE = G.TILE;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const { lit, dim } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#e8b23a', CREAM = '#fff3dc', RED = '#d8432f', INK = '#4a2f27';
  const out = (b) => Px.outline(b.c || b, PAL.line);

  // ---------- 小零件 ----------
  /** 红灯笼，(x, y) 是挂绳的上头。 */
  function lantern(b, x, y, col) {
    const c = col || '#e2483a';
    b.r(x, y, 1, 3, WOODD).r(x - 2, y + 3, 5, 1, GOLD).ell(x + 0.5, y + 7, 4, 3.6, c).r(x - 2, y + 5, 1, 4, lit(c, 0.5)).r(x + 1, y + 4, 1, 6, dim(c, 0.18)).r(x - 1, y + 10, 3, 1, GOLD).r(x, y + 11, 1, 3, '#f2c84a');
  }
  /** 一把小旗。 */
  function flag(b, x, y, col, f) { b.r(x, y, 1, 16, WOODD); for (let i = 0; i < 9; i++) b.r(x + 1 + i, y + 1 + ((i >> 1) + f) % 2, 1, 7 - Math.floor(i * 0.6), i % 3 === 2 ? dim(col, 0.12) : col); }
  /** 木箱，里头装着 fill 颜色的东西。 */
  function crate(b, x, y, w, h, fill) {
    b.r(x, y, w, h, WOODL).r(x, y, w, 1, PALE).r(x, y + h - 1, w, 1, WOODD).r(x, y, 1, h, WOODD).r(x + w - 1, y, 1, h, WOODD).r(x, y + (h >> 1), w, 1, dim(WOODL, 0.25));
    if (fill) for (let i = 0; i < w - 2; i++) b.r(x + 1 + i, y - 2 - (i % 3 === 1 ? 1 : 0), 1, 3, i % 4 === 0 ? lit(fill, 0.35) : i % 4 === 3 ? dim(fill, 0.2) : fill);
  }
  function barrel(b, x, y, col) { b.r(x + 1, y, 8, 11, col || WOOD).r(x, y + 2, 10, 7, col || WOOD).r(x + 2, y, 2, 11, lit(col || WOOD, 0.3)).r(x, y + 3, 10, 1, PAL.iron).r(x, y + 8, 10, 1, PAL.iron).r(x + 1, y, 8, 1, PALE); }
  function sack(b, x, y, col, top) { b.ell(x + 5, y + 7, 5.4, 5, col).ell(x + 3.4, y + 5.4, 2, 2.4, lit(col, 0.35)).r(x + 2, y + 1, 6, 2, dim(col, 0.2)).ell(x + 5, y + 1.4, 3.2, 1.6, top); }
  /** 招牌：木框里画着卖什么。draw(b, x, y) 画在 13×9 的框里。 */
  function plaque(b, cx, y, col, draw) { b.r(cx - 9, y, 18, 12, WOODD).r(cx - 8, y + 1, 16, 10, col).r(cx - 8, y + 1, 16, 1, lit(col, 0.45)); draw(b, cx - 7, y + 2); }

  // ---------- 三格宽的摊子 ----------
  const W3 = 56, H3 = 58;
  /** o：a/c 棚子两色，dark 棚里的暗处，keeper 掌柜，sign 招牌颜色和图样，back 背后挂的，goods 柜台上摆的（b, 柜台顶 y）。 */
  function booth(o, f) {
    const b = Px.brush(W3, H3), top = 9, cy = H3 - 21;
    b.r(4, top + 9, W3 - 8, 24, o.dark || '#6a4650').r(4, top + 9, W3 - 8, 4, dim(o.dark || '#6a4650', 0.35));
    if (o.back) o.back(b, top + 14);
    b.put(S.char(o.keeper).down[0], o.at == null ? 20 : o.at, top + 7 + f);
    for (const x of [2, W3 - 5]) b.r(x, top + 8, 3, H3 - top - 9, WOOD).r(x, top + 8, 1, H3 - top - 9, WOODL);
    T.awning(b, 0, top, W3, 12, o.a, o.c);
    b.r(1, cy, W3 - 2, 20, WOOD).r(1, cy, W3 - 2, 2, PALE).r(1, cy + 2, W3 - 2, 1, WOODD).r(1, H3 - 3, W3 - 2, 2, WOODD);
    for (let x = 8; x < W3 - 4; x += 8) b.r(x, cy + 3, 1, 15, dim(WOOD, 0.22));
    b.r(6, cy + 6, W3 - 12, 8, o.a).r(6, cy + 6, W3 - 12, 1, lit(o.a, 0.4)); for (let i = 0; i < W3 - 12; i++) b.r(6 + i, cy + 14, 1, [1, 2, 3, 3, 2, 1][i % 6], o.a);      // 柜台前搭的布
    o.goods(b, cy);
    plaque(b, W3 / 2, 0, o.sign[0], o.sign[1]);
    return out(b);
  }
  const STALL = {
    buy: {
      a: '#4f86b8', c: CREAM, at: 21, sign: ['#7a3326', (b, x, y) => b.ell(x + 7, y + 4, 4, 4, '#ffd24a').ell(x + 7, y + 4, 2.6, 2.6, '#f2a92e').r(x + 6, y + 3, 2, 2, '#7a3326')],
      keeper: { skin: 1, hair: 4, style: 'short', shirtColor: '#5b7fae', pants: 1, hat: 'cap', hatColor: '#3f4a66', beard: true },
      back: (b, y) => { for (const x of [7, 40]) { b.r(x, y, 10, 13, WOODD); for (let i = 0; i < 3; i++) b.r(x + 1, y + 1 + i * 4, 8, 3, i % 2 ? '#8a5a3a' : '#a8703f').r(x + 4, y + 2 + i * 4, 2, 1, GOLD); } },
      goods: (b, cy) => {
        crate(b, 4, cy - 8, 13, 9, '#8fb4c8');
        b.r(43, cy - 15, 1, 15, '#8a6a2a').r(36, cy - 14, 15, 1, GOLD).r(37, cy - 13, 1, 5, GOLD).r(49, cy - 13, 1, 5, GOLD).r(34, cy - 8, 7, 2, GOLD).r(46, cy - 8, 7, 2, GOLD).r(40, cy - 1, 7, 1, GOLD);      // 秤
        b.r(35, cy - 10, 4, 2, '#a9a4a4');
      },
    },
    fresh: {
      a: '#5fa85a', c: CREAM, at: 20, sign: ['#2f5a48', (b, x, y) => b.ell(x + 7, y + 4.5, 4.4, 2.6, '#8fd0e8').r(x + 1, y + 2, 2, 5, '#8fd0e8').p(x + 9, y + 3, INK)],
      keeper: { skin: 1, hair: 3, style: 'bun', shirtColor: '#f2d45c', pants: 0, apron: true, hat: 'band', hatColor: '#5fa85a' },
      back: (b, y) => { for (let i = 0; i < 5; i++) b.r(8 + i * 3, y - 2, 1, 4 + (i * 5) % 4, '#c94a3a').r(41 + i * 2, y - 2, 1, 6 + (i * 3) % 4, '#e8e0c8'); },
      goods: (b, cy) => {
        crate(b, 3, cy - 6, 15, 8, '#7fc04f'); crate(b, 37, cy - 6, 16, 8, '#e8f6fd');
        b.ell(8, cy - 8, 2.6, 2.2, '#e2634a').ell(13, cy - 9, 2.4, 2, '#f0a43c');
        for (const [x, c] of [[41, '#7fa8c8'], [46, '#e8907a']]) b.ell(x + 2, cy - 8, 3.6, 1.7, c).r(x - 3, cy - 10, 2, 4, c).p(x + 4, cy - 9, INK);
      },
    },
    cloth: {
      a: '#b56ab0', c: '#ffe3ec', at: 24, dark: '#7a5068', sign: ['#5a3f7a', (b, x, y) => b.r(x + 3, y + 1, 8, 7, '#ff9ab8').r(x + 1, y + 1, 3, 3, '#ff9ab8').r(x + 10, y + 1, 3, 3, '#ff9ab8').r(x + 6, y + 1, 2, 2, '#5a3f7a')],
      keeper: { skin: 0, hair: 5, style: 'long', shirtColor: '#e8a0c0', pantsColor: '#8b5a9c', cut: 'dress' },
      back: (b, y) => { [['#e2634a', '#ffd24a'], ['#5a86c8', '#dfe8f6'], ['#6fb55a', '#e8f0c8']].forEach(([c, d], i) => { const x = 6 + i * 6; b.r(x, y - 1, 5, 17, c).r(x, y - 1, 1, 17, lit(c, 0.3)); for (let k = 0; k < 4; k++) b.p(x + 1 + (k % 2) * 2, y + 1 + k * 4, d); }); b.r(43, y - 2, 7, 3, '#8a5a3a').r(42, y + 1, 9, 10, '#ffd6dc').r(41, y + 9, 11, 6, '#e07f95').r(46, y + 1, 1, 13, '#e07f95'); },
      goods: (b, cy) => { [['#4aa3a0', 4], ['#f0a43c', 14]].forEach(([c, x]) => b.r(x, cy - 5, 9, 5, c).ell(x + 1, cy - 2.5, 1.8, 2.6, lit(c, 0.4)).r(x, cy - 5, 9, 1, lit(c, 0.35))); b.r(42, cy - 4, 9, 4, '#8b6fc0').r(42, cy - 4, 9, 1, '#b8a0e0'); },
    },
    prize: {
      a: '#d8432f', c: '#ffd24a', at: 20, dark: '#7a3a38', sign: ['#7a2a26', (b, x, y) => { b.r(x + 6, y, 2, 9, '#ffe27a').r(x + 2, y + 3, 10, 2, '#ffe27a').r(x + 4, y + 1, 6, 6, '#ffe27a').r(x + 3, y + 7, 2, 2, '#ffe27a').r(x + 9, y + 7, 2, 2, '#ffe27a'); }],
      keeper: { skin: 2, hair: 1, style: 'fringe', shirtColor: '#f2d45c', pants: 1, hat: 'cap', hatColor: '#d8432f' },
      back: (b, y) => { for (const x of [6, 39]) b.r(x, y + 5, 12, 1, PALE).r(x, y + 14, 12, 1, PALE); b.ell(10, y + 2, 2.6, 3, '#7fb0e0').r(9, y - 2, 2, 2, '#7fb0e0').r(14, y + 1, 3, 4, '#6fb55a').ell(43, y + 2, 2.4, 2.8, '#ff9a5a').r(47, y, 3, 5, '#fff8e8').r(48, y + 1, 1, 2, RED); },
      goods: (b, cy) => { b.put(Z.decorIcon('cat'), 3, cy - 14).put(Z.decorIcon('vase'), 39, cy - 14); },
    },
  };
  /** 自家摊位：柜台上摆着正卖的东西。 */
  function mine(items, f) {
    const b = Px.brush(W3, H3), top = 9, cy = H3 - 21;
    b.r(4, top + 9, W3 - 8, 24, '#6a4650').r(4, top + 9, W3 - 8, 4, '#4e3440');
    for (const [x, c] of [[8, '#ffc44d'], [42, '#ffc44d']]) lantern(b, x + 3, top + 10, c);
    b.r(19, top + 14, 18, 14, '#f7e9c4').r(19, top + 14, 18, 1, '#fff8e0').r(22, top + 17, 12, 1, INK).r(22, top + 20, 9, 1, INK).r(22, top + 23, 11, 1, INK).r(18, top + 13, 20, 1, WOODD);      // 价目
    for (const x of [2, W3 - 5]) b.r(x, top + 8, 3, H3 - top - 9, WOOD).r(x, top + 8, 1, H3 - top - 9, WOODL);
    T.awning(b, 0, top, W3, 12, '#ee9a3a', CREAM);
    b.r(1, cy, W3 - 2, 20, WOOD).r(1, cy, W3 - 2, 2, PALE).r(1, cy + 2, W3 - 2, 1, WOODD).r(1, H3 - 3, W3 - 2, 2, WOODD);
    for (let x = 8; x < W3 - 4; x += 8) b.r(x, cy + 3, 1, 15, dim(WOOD, 0.22));
    b.r(6, cy + 6, W3 - 12, 8, '#ee9a3a').r(6, cy + 6, W3 - 12, 1, '#ffc87a'); for (let i = 0; i < W3 - 12; i++) b.r(6 + i, cy + 14, 1, [1, 2, 3, 3, 2, 1][i % 6], '#ee9a3a');
    items.forEach((id, i) => { const c = G.Icons.get(id); b.put(c, Math.round(4 + i * (items.length > 1 ? (W3 - 22) / (items.length - 1) : 0) + (items.length > 1 ? 0 : 17)), cy - 13 + ((i + f) % 4 === 0 ? 0 : 0)); });
    if (!items.length) crate(b, 21, cy - 7, 14, 8);
    plaque(b, W3 / 2, 0, '#7a3326', (q, x, y) => q.ell(x + 7, y + 4.4, 3.6, 3.4, '#ffb84a').r(x + 5, y, 5, 1, GOLD).r(x + 5, y + 8, 5, 1, GOLD).r(x + 6, y + 2, 2, 4, '#fff2a0'));
    return out(b);
  }

  // ---------- 牌坊、招商的牌子 ----------
  /** 还没开集，路边的一块牌子。 */
  Z.post = () => memo('post', () => {
    const b = Px.brush(30, 36);
    b.r(13, 14, 4, 22, WOODD).r(13, 14, 1, 22, WOOD);
    T.awning(b, 1, 0, 28, 5, '#d8503e', CREAM);
    b.r(2, 8, 26, 15, WOODL).r(2, 8, 26, 1, PALE).r(2, 22, 26, 1, WOODD).r(2, 8, 1, 15, WOODD).r(27, 8, 1, 15, WOODD);
    b.ell(9.5, 15.5, 4, 4, '#ffd24a').ell(9.5, 15.5, 2.4, 2.4, '#f2a92e').r(9, 14, 1, 3, '#7a3326');
    b.r(16, 12, 9, 1, INK).r(16, 15, 7, 1, INK).r(16, 18, 8, 1, INK);
    return out(b);
  });
  /** 牌坊：四格宽，中间两格过人。lv 越高灯越多；build 是正搭着。 */
  Z.arch = (lv, f, build) => memo(`arch:${Math.min(5, lv)}:${f}:${build ? 1 : 0}`, () => {
    const W = 78, H = 66, b = Px.brush(W, H), top = 16;
    for (const x of [6, W - 16]) { b.r(x, top + 8, 10, H - top - 9, '#b8402e').r(x, top + 8, 2, H - top - 9, '#e06a4a').r(x + 8, top + 8, 2, H - top - 9, '#8a2a24').r(x - 1, H - 9, 12, 8, '#bdb4a8').r(x - 1, H - 9, 12, 2, '#d9d0c4').r(x - 1, H - 2, 12, 1, '#8f867c').r(x, top + 14, 10, 2, GOLD); }
    b.r(3, top + 10, W - 6, 5, '#8a2a24').r(3, top + 10, W - 6, 1, '#c8553d');                    // 横梁
    b.r(6, top + 20, W - 12, 3, '#8a2a24');
    K.roofAt(b, 0, top - 7, W, 13, 7, '#3f8f86', 'tile');                                         // 瓦顶
    b.r(3, top - 9, W - 6, 2, '#5fb0a6').r(0, top - 8, 4, 2, GOLD).r(W - 4, top - 8, 4, 2, GOLD).ell(W / 2, top - 10, 4, 3.4, '#ffd24a').ell(W / 2, top - 10, 2.2, 1.8, '#ff9a3a');
    b.r(W / 2 - 17, top + 5, 34, 16, WOODD).r(W / 2 - 16, top + 6, 32, 14, '#2f4a6a').r(W / 2 - 16, top + 6, 32, 1, '#5f7fa8');      // 匾：鱼跃海浪
    for (let i = 0; i < 30; i++) b.r(W / 2 - 15 + i, top + 16 + Math.round(Math.sin(i / 2.4 + f) * 1), 1, 3, i % 5 === 0 ? '#f0fdff' : '#6ccdd6');
    b.ell(W / 2 + 1, top + 11, 6, 2.8, '#ffb84a').r(W / 2 - 8, top + 8, 3, 6, '#ffb84a').r(W / 2 - 6, top + 10, 2, 2, '#ffb84a').p(W / 2 + 4, top + 10, INK).r(W / 2 - 2, top + 8, 4, 1, '#ff8a2e');
    lantern(b, 21, top + 22 + f); lantern(b, W - 22, top + 22 + (1 - f));
    if (lv >= 3) { lantern(b, 30, top + 22 + (1 - f), '#ffb84a'); lantern(b, W - 31, top + 22 + f, '#ffb84a'); }
    if (lv >= 4) for (let i = 0; i < 9; i++) { const x = 17 + i * 5; for (let k = 0; k < 4; k++) b.r(x + (k >> 1), top + 23 + k, 4 - k, 1, ['#ffd24a', '#6fb55a', '#e2634a', '#5a86c8', '#d97aa6'][i % 5]); }
    if (build) { for (const x of [1, 24, W - 26, W - 3]) b.r(x, top + 4, 2, H - top - 5, WOODL); for (const y of [top + 12, top + 28, top + 40]) b.r(1, y, W - 2, 2, WOODL).r(1, y + 1, W - 2, 1, WOODD); }
    return out(b);
  });

  /** 月牙镇赛骆驼的起点：两根彩柱，中间一条格子旗。 */
  Z.track = (f) => memo('track:' + f, () => {
    const b = Px.brush(56, 44);
    for (const x of [4, 48]) b.r(x, 8, 4, 35, '#c8643c').r(x, 8, 1, 35, '#e8945c').r(x, 16, 4, 3, '#f2d45c').r(x, 28, 4, 3, '#4aa3a0').ell(x + 2, 6, 3, 3, '#f2d45c').ell(x + 1.4, 5.4, 1.2, 1.2, '#fff6c8');
    b.r(8, 9, 40, 14, '#fff3dc').r(8, 9, 40, 1, PAL.line).r(8, 22, 40, 1, PAL.line);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 20; x++) if ((x + y) % 2) b.r(8 + x * 2, 10 + y * 2, 2, 2, INK).r(8 + x * 2, 18 + y * 2, 2, 2, INK);
    const c = T.camel(1, 0), q = Px.make(15, 13);
    q.getContext('2d').drawImage(c, 0, 0, 15, 13);
    b.put(q, 21, 10);
    flag(b, 6, 24, '#e2483a', f); flag(b, 40, 24, '#3f9f9a', 1 - f);
    return out(b);
  });

  // ---------- 三样游艺：都是矮的，趴在沙滩上 ----------
  /** 套圈：一张席子，摆着泥人、瓷瓶、元宝；四角插旗，拉着绳。大白鹅另画，会走。 */
  const toss = (f) => memo('toss:' + f, () => {
    const W = 68, H = 40, b = Px.brush(W, H);
    b.r(3, 12, W - 6, 26, '#c8a45e').r(3, 12, W - 6, 1, '#e8cf8e').r(3, 37, W - 6, 1, '#8f6f3a');
    for (let y = 13; y < 37; y++) for (let x = 4; x < W - 4; x++) if ((x + (y >> 1) * 2) % 6 < 1) b.p(x, y, '#b8924c');
    b.r(5, 14, W - 10, 1, RED).r(5, 35, W - 10, 1, RED);
    for (const [x, y] of [[11, 27], [23, 28], [45, 28], [57, 27]]) b.put(Z.peg('clay'), x - 5, y - 8);
    for (const [x, y] of [[17, 21], [34, 22], [51, 21]]) b.put(Z.peg('vase'), x - 4, y - 9);
    b.put(Z.peg('ingot'), 25, 11).put(Z.peg('ingot'), 40, 11);
    for (const [x, c, k] of [[2, '#e2483a', 0], [W - 13, '#f2c84a', 1]]) flag(b, x, 0, c, (f + k) % 2);
    for (let i = 0; i < 5; i++) b.ell(8 + i * 3, 38 - i * 0.6, 4, 2, ['#e2634a', '#f0a43c', '#6fb55a', '#5a86c8', '#d97aa6'][i]).ell(8 + i * 3, 38 - i * 0.6, 2.4, 1, '#c8a45e');      // 一摞竹圈
    return out(b);
  });
  /** 套圈场上的东西：10×11 左右，底边朝下。 */
  Z.peg = (kind, f) => memo(`peg:${kind}:${f || 0}`, () => {
    if (kind === 'clay') { const b = Px.brush(9, 10); b.ell(4.5, 7, 3.6, 2.8, '#e2634a').ell(4.5, 3, 2.8, 2.6, '#f9d9b4').r(2, 0, 5, 2, '#5b3826').p(3, 3, INK).p(6, 3, INK).p(4, 5, '#c8553d').r(3, 6, 3, 1, '#ffd24a'); return out(b); }
    if (kind === 'vase') { const b = Px.brush(8, 11); b.ell(4, 7, 3.6, 3.4, '#f4f8ff').r(3, 0, 2, 4, '#f4f8ff').r(2, 0, 4, 1, '#5a86c8').r(1, 6, 6, 1, '#5a86c8').p(3, 8, '#5a86c8').p(5, 8, '#5a86c8').r(1, 5, 1, 4, '#ffffff'); return out(b); }
    if (kind === 'ingot') { const b = Px.brush(12, 8); b.ell(6, 4.6, 5.4, 2.8, '#ffc22e').r(0, 1, 3, 3, '#ffc22e').r(9, 1, 3, 3, '#ffc22e').ell(6, 3, 3, 2, '#ffe27a').r(3, 6, 6, 1, '#d88a1e'); return out(b); }
    const b = Px.brush(17, 17), s = f || 0;                                                     // 大白鹅，脸朝右
    b.ell(7, 10, 6, 3.8, '#fffaf0').r(0, 7, 3, 3, '#fffaf0').ell(6, 10.6, 3.6, 2, '#e4e0ec').r(10, 3, 3, 7, '#fffaf0').ell(12, 2.8, 2.4, 2.2, '#fffaf0').r(14, 2, 3, 2, '#ff9a2e').p(12, 2, INK).r(11, 0, 2, 1, '#ff9a2e');
    b.r(5 + s, 14, 1, 2, '#ff9a2e').r(9 - s, 14, 1, 2, '#ff9a2e').r(5 + s, 16, 2, 1, '#ff9a2e').r(9 - s, 16, 2, 1, '#ff9a2e');
    return out(b);
  });

  /** 金鱼：kind 见 G.GOLDFISH。f 是摆尾，朝右。 */
  const GOLD_ART = {
    red: { body: '#f2603a', fin: '#ff9a6a', len: 5.4 }, white: { body: '#fffaf0', fin: '#ffd8d0', len: 5.4, spot: '#f2603a' }, black: { body: '#4a4458', fin: '#7a7490', len: 5.8, eye: true },
    calico: { body: '#fff0d8', fin: '#ffd2a0', len: 6, spots: ['#f2803a', '#4a4458', '#f2603a'] }, lion: { body: '#ff8a2e', fin: '#ffd24a', len: 6.6, mane: '#ffc22e' },
  };
  Z.goldfish = (kind, f) => memo(`gold:${kind}:${f || 0}`, () => {
    const a = GOLD_ART[kind], b = Px.brush(20, 13), cx = 11.5, cy = 6.5, w = f ? 1 : 0;
    b.ell(4 - w * 0.6, cy - 2.4 + w, 3.4, 2, a.fin).ell(4 - w * 0.6, cy + 2.4 - w, 3.4, 2, a.fin).ell(3, cy, 2, 1, a.fin);                  // 大尾巴
    b.r(9, 1, 5, 3, a.fin).r(10, 10, 3, 2, a.fin);
    b.ell(cx, cy, a.len, 3.9, a.body).ell(cx - 0.6, cy - 1.6, a.len * 0.62, 1.5, lit(a.body, 0.35)).ell(cx - 1, cy + 2.4, a.len * 0.6, 1.1, dim(a.body, 0.14));
    if (a.spot) b.ell(cx + 1, cy - 2, 2.6, 1.4, a.spot);
    if (a.spots) a.spots.forEach((c, i) => b.ell(cx - 3 + i * 3, cy - 1 + (i % 2) * 2.4, 1.5, 1.2, c));
    if (a.mane) for (const [x, y] of [[14, 3], [16, 4], [17, 6], [16, 9], [14, 10], [13, 2]]) b.ell(x, y, 1.7, 1.6, a.mane);
    if (a.eye) b.ell(cx + 4, cy - 1.6, 2, 2, '#ffe27a').ell(cx + 4, cy + 2, 1.6, 1.6, '#ffe27a').p(cx + 4, cy - 2, INK).p(cx + 4, cy + 2, INK);
    else b.r(Math.round(cx + a.len - 3), 5, 2, 2, '#ffffff').p(Math.round(cx + a.len - 2), 5, INK).p(Math.round(cx + a.len - 2), 6, INK);
    return out(b);
  });

  /** 捞金鱼：大木盆，上头撑一把油纸伞。 */
  const scoop = (f) => memo('scoop:' + f, () => {
    const W = 54, H = 56, b = Px.brush(W, H), y = 40;
    b.ell(27, y + 4, 25, 11, WOODD).ell(27, y + 2, 25, 11, WOOD).ell(27, y, 25, 10.5, WOODL).ell(27, y, 22.5, 8.8, '#3f9cc4').ell(27, y - 0.6, 21, 7.6, '#6ccdd6').ell(20, y - 3, 9, 2, '#a8ecec');
    for (let i = 0; i < 9; i++) b.r(5 + i * 5, y + 9 + Math.round(2.6 * Math.sin(Math.PI * i / 8)), 1, 4, WOODD);
    [['red', 10, 38, 0], ['white', 27, 41, 1], ['lion', 34, 35, 0], ['black', 18, 33, 1]].forEach(([k, x, yy, r]) => { const c = Z.goldfish(k, (f + r) % 2), q = Px.make(13, 8), g = q.getContext('2d'); g.drawImage(r ? Px.flipX(c) : c, 0, 0, 13, 8); b.put(q, x, yy); });
    b.r(26, 8, 2, 22, WOODD);
    for (let i = 0; i < 46; i++) { const u = (i - 22.5) / 23, h = Math.round(13 * Math.sqrt(1 - u * u)), k = Math.floor((i + 1) / 6); b.r(4 + i, 18 - h, 1, h + (Math.abs(i % 6 - 3) < 1 ? 2 : 1), k % 2 ? '#f07a5a' : '#ffd9b0').r(4 + i, 18 - h, 1, 2, k % 2 ? '#ffb090' : '#fff3dc'); }
    b.r(25, 2, 4, 3, GOLD);
    return out(b);
  });

  /** 赛螃蟹：三条沙道，两头插旗；螃蟹另画。 */
  const crab = (f) => memo('crab:' + f, () => {
    const W = 100, H = 40, b = Px.brush(W, H);
    b.r(3, 10, W - 6, 28, '#f2dca0');
    for (let i = 0; i < 90; i++) b.p(4 + Math.floor(G.hash2(i, 3) * (W - 8)), 11 + Math.floor(G.hash2(i, 8) * 26), i % 3 ? '#dfc07a' : '#fff3cc');
    for (const y of [10, 19, 28, 37]) { b.r(3, y, W - 6, 1, '#c9a361'); for (let x = 3; x < W - 4; x += 8) b.r(x, y - 1, 1, 3, WOODD).r(x + 1, y, 7, 1, '#e2634a'); }
    for (let y = 11; y < 37; y++) for (let x = 0; x < 4; x++) b.p(W - 12 + x, y, (x + (y >> 1)) % 2 ? '#fffaf0' : INK);
    b.r(12, 11, 1, 26, '#fffaf0');
    b.ell(40, 24, 3, 2, '#a9a4a4').ell(39, 23, 1.4, 0.8, '#cfcaca').ell(62, 33, 3, 2, '#a9a4a4').ell(66, 15, 3, 2, '#a9a4a4').ell(65, 14, 1.4, 0.8, '#cfcaca');
    flag(b, 1, 0, '#5a86c8', f); flag(b, W - 12, 0, '#e2483a', 1 - f);
    return out(b);
  });
  /** 小螃蟹（赛跑用）：12×9，col 是壳的颜色。 */
  Z.crab = (col, f) => memo(`runner:${col}:${f}`, () => {
    const b = Px.brush(16, 11), s = f ? 1 : 0;
    for (const x of [3, 5, 10, 12]) b.r(x, 7 + ((x + s) % 2), 1, 3, dim(col, 0.2));
    b.ell(8, 6, 5, 3.2, col).ell(7.4, 4.6, 3, 1.2, lit(col, 0.4)).r(1, 2 + s, 3, 3, col).r(12, 2 + (1 - s), 3, 3, col).p(2, 2 + s, lit(col, 0.5)).r(5, 1, 1, 2, col).r(10, 1, 1, 2, col).p(5, 0, INK).p(10, 0, INK);
    return out(b);
  });

  // ---------- 戏台 ----------
  /** 六格宽、三格深。open：幕拉开，露出画着海和月亮的背景。演员另画。 */
  Z.stage = (open, f) => memo(`stage:${open ? 1 : 0}:${f}`, () => {
    const W = 108, H = 92, b = Px.brush(W, H), top = 16, floor = H - 34;
    b.r(8, top + 6, W - 16, floor - top + 8, '#3a2a4a');
    if (open) {
      for (let y = top + 8; y < floor + 4; y++) b.r(20, y, W - 40, 1, y < top + 26 ? C.mix('#2f3a6a', '#6a5a9a', (y - top - 8) / 18) : (y % 3 ? '#2f6a9a' : '#3f86b4'));
      b.ell(W / 2 + 16, top + 16, 5.5, 5.5, '#fff2c0').ell(W / 2 + 14, top + 15, 3, 3, '#fff9e4');
      for (let i = 0; i < 9; i++) b.p(24 + i * 7, top + 10 + (i * 5) % 11, '#fff8d8');
      for (let i = 0; i < 12; i++) b.r(24 + i * 5, top + 29 + (i * 3) % 9, 4, 1, '#8fd0e8');
      b.r(30, top + 23, 16, 3, '#4a3440').r(36, top + 13, 1, 11, '#4a3440'); for (let i = 0; i < 8; i++) b.r(37, top + 14 + i, 8 - i, 1, '#e8dcc8');      // 布景上的帆船
    }
    const drape = (x, w) => { for (let i = 0; i < w; i++) { const c = [RED, '#e8604a', RED, '#a82a24'][i % 4]; b.r(x + i, top + 6, 1, floor - top + 2 + (i % 4 === 1 ? 1 : 0), c); } b.r(x, floor + 1, w, 2, GOLD); };
    if (open) { drape(9, 13); drape(W - 22, 13); b.r(9, floor - 12, 13, 2, GOLD).r(W - 22, floor - 12, 13, 2, GOLD); } else drape(9, W - 18);
    for (let i = 0; i < W - 18; i++) { const h = 5 + Math.round(2 * Math.abs(Math.sin(i / 5.2))); b.r(9 + i, top + 6, 1, h, i % 4 === 3 ? '#a82a24' : '#c83a2c').p(9 + i, top + 5 + h, GOLD); }      // 上头的横幔
    b.r(4, floor + 3, W - 8, 12, '#c89a62'); for (let x = 4; x < W - 6; x += 9) b.r(x, floor + 3, 1, 12, '#a87a48'); b.r(4, floor + 3, W - 8, 1, PALE);      // 台面
    b.r(2, floor + 14, W - 4, 18, '#8a3a2c').r(2, floor + 14, W - 4, 2, PALE).r(2, H - 4, W - 4, 3, '#5a2420');
    for (let i = 0; i < 6; i++) { const x = 8 + i * 16; b.r(x, floor + 19, 12, 9, '#a84a34').r(x + 1, floor + 20, 10, 7, '#c8603f').ell(x + 6, floor + 23.5, 3, 2.4, GOLD).ell(x + 6, floor + 23.5, 1.4, 1, '#c8603f'); }
    b.r(W / 2 - 9, floor + 16, 18, 16, WOOD); for (let i = 0; i < 4; i++) b.r(W / 2 - 9, floor + 16 + i * 4, 18, 1, PALE).r(W / 2 - 9, floor + 19 + i * 4, 18, 1, WOODD);      // 台阶
    for (const x of [3, W - 9]) b.r(x, top + 4, 6, floor - top + 12, '#b8402e').r(x, top + 4, 1, floor - top + 12, '#e06a4a').r(x + 5, top + 4, 1, floor - top + 12, '#8a2a24');
    K.roofAt(b, 0, top - 10, W, 17, 9, '#c8683a', 'tile');
    b.r(6, top - 12, W - 12, 3, '#e8935a').r(0, top + 3, 5, 2, GOLD).r(W - 5, top + 3, 5, 2, GOLD);
    b.r(W / 2 - 13, top - 8, 26, 13, WOODD).r(W / 2 - 12, top - 7, 24, 11, '#2f3a4a').ell(W / 2 - 5, top - 1.5, 3.6, 4, '#fff3dc').ell(W / 2 + 5, top - 1.5, 3.6, 4, '#e2483a').p(W / 2 - 7, top - 2, INK).p(W / 2 - 4, top - 2, INK).r(W / 2 - 6, top + 1, 3, 1, RED).p(W / 2 + 3, top - 2, '#fff').p(W / 2 + 6, top - 2, '#fff').r(W / 2 + 4, top, 3, 2, '#fff3dc');      // 匾上两张脸谱
    lantern(b, 14, top + 6 + f); lantern(b, W - 15, top + 6 + (1 - f));
    return out(b);
  });
  /** 戏台前的条凳。 */
  Z.bench = () => memo('bench', () => { const b = Px.brush(26, 9); b.r(1, 1, 24, 4, WOODL).r(1, 1, 24, 1, PALE).r(1, 4, 24, 1, WOODD).r(3, 5, 2, 4, WOODD).r(21, 5, 2, 4, WOODD); return out(b); });

  // ---------- 观海轮 ----------
  const R = 40, CAB = ['#e2634a', '#f2c84a', '#6fb55a', '#5a86c8', '#d97aa6', '#f0a43c', '#4aa3a0', '#8b6fc0'];
  /** 大木轮：step 0–23 转到哪；lit 晚上点着灯。 */
  Z.sky = (step, on) => memo(`sky:${step}:${on ? 1 : 0}`, () => {
    const W = 96, H = 106, cx = 48, cy = 47, legs = Px.brush(W, H), rim = Px.brush(W, H);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) legs.line(cx + s * (i - 1), cy, cx + s * (25 + i), H - 8, i === 3 ? WOODD : i ? WOOD : WOODL);
    legs.r(cx - 23, H - 26, 47, 3, WOODD).r(cx - 23, H - 26, 47, 1, WOOD).r(12, H - 9, 72, 8, WOOD).r(12, H - 9, 72, 2, PALE).r(12, H - 2, 72, 1, WOODD);
    for (let x = 18; x < 84; x += 9) legs.r(x, H - 7, 1, 5, WOODD);
    legs.r(38, H - 13, 20, 5, '#b8402e').r(38, H - 13, 20, 1, '#e06a4a');
    const ring = (r, a, c) => { for (let i = 0; i < 360; i++) { const t = i * Math.PI / 180; rim.p(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), a && i % 8 < 4 ? a : c); } };
    const turn = step * Math.PI / 96;
    for (let i = 0; i < 8; i++) { const t = turn + i * Math.PI / 4; rim.line(cx, cy, cx + Math.cos(t) * R, cy + Math.sin(t) * R, i % 2 ? WOOD : WOODL).line(cx + 1, cy, cx + 1 + Math.cos(t) * R, cy + Math.sin(t) * R, WOODD); }
    ring(R, null, WOODD); ring(R - 1, null, WOODL); ring(R - 2, null, WOOD); ring(R - 8, null, WOOD); ring(R - 9, null, WOODD);
    rim.ell(cx, cy, 6, 6, '#b8402e').ell(cx, cy, 4, 4, GOLD).ell(cx, cy, 1.8, 1.8, '#fff2a0');
    const wheel = out(rim), all = Px.brush(W + 2, H + 2);
    all.put(out(legs), 0, 0).put(wheel, 0, 0);
    for (let i = 0; i < 16; i++) { const t = turn + i * Math.PI / 8, x = cx + 1 + Math.cos(t) * (R - 1), y = cy + 1 + Math.sin(t) * (R - 1); all.r(x - 1, y - 1, 2, 2, on ? ((i + step) % 2 ? '#fff2a0' : '#ffc44d') : (i % 2 ? '#e8b23a' : '#f7e9c4')); }
    for (let i = 0; i < 8; i++) {                                                                // 吊篮一直是正的
      const t = turn + i * Math.PI / 4, x = Math.round(cx + 1 + Math.cos(t) * R), y = Math.round(cy + 1 + Math.sin(t) * R), c = Px.brush(13, 15), col = CAB[i];
      c.r(6, 0, 1, 3, WOODD).r(2, 3, 9, 2, col).r(1, 4, 11, 1, dim(col, 0.2)).r(2, 5, 1, 5, WOODD).r(10, 5, 1, 5, WOODD).r(3, 5, 7, 5, on ? '#ffe9a0' : '#5a4a5a').r(1, 10, 11, 4, col).r(1, 10, 11, 1, lit(col, 0.45)).r(1, 13, 11, 1, dim(col, 0.25));
      all.put(out(c), x - 7, y - 2);
    }
    return all.c;
  });

  /** 轮子上那一圈灯泡在哪（从图的左上角量），夜里另外点亮。 */
  Z.skyBulbs = (step) => { const turn = step * Math.PI / 96, list = []; for (let i = 0; i < 16; i++) { const t = turn + i * Math.PI / 8; list.push([49 + Math.cos(t) * (R - 1), 48 + Math.sin(t) * (R - 1), (i + step) % 2]); } return list; };

  // ---------- 灯串 ----------
  // 拉在牌坊、棚檐、旗杆、伞顶之间：[从哪一格, 到哪一格, 大集几级拉起来, 脚下在第几行（排前后）]
  Z.STRINGS = [
    [50.9, 24.4, 54.7, 24, 1, 27], [59.3, 24, 61.5, 23.7, 1, 27], [61.5, 23.7, 65.5, 23.7, 3, 27], [54.2, 29.2, 59.8, 29.2, 2, 32], [64.2, 29.7, 69.7, 29.7, 3, 32],
    [46.3, 33.6, 49.7, 33.6, 2, 36], [49.7, 33.6, 52.5, 33, 2, 36], [52.5, 33, 61, 34.5, 2, 36], [61, 34.5, 65, 34.8, 3, 36], [65, 34.8, 70.9, 33.6, 5, 36],
  ];
  Z.BULBS = ['#ffd24a', '#ff8a5a', '#8fe0c8', '#ffb0d0', '#9fd0ff'];
  /** 一串灯：{ c 绳子和没点着的灯泡, x, y, spots 灯泡在哪 }。 */
  Z.string = (i) => memo('string:' + i, () => {
    const [ax, ay, bx, by] = Z.STRINGS[i].map((v) => v * 16), len = Math.hypot(bx - ax, by - ay), sag = Math.min(30, len * 0.3), at = (u) => [ax + (bx - ax) * u, ay + (by - ay) * u + sag * u * (1 - u) * 2];
    const x = Math.floor(ax) - 1, y = Math.floor(Math.min(ay, by)) - 1, b = Px.brush(Math.ceil(bx - ax) + 4, Math.ceil(Math.abs(by - ay) + sag) + 6), n = Math.max(2, Math.round(len / 11)), spots = [];
    for (let k = 0; k <= 240; k++) { const q = at(k / 240); b.p(Math.round(q[0] - x), Math.round(q[1] - y), '#6a4a4a'); }
    for (let k = 0; k < n; k++) { const q = at((k + 0.5) / n), px = Math.round(q[0]), py = Math.round(q[1]) + 1, col = Z.BULBS[(k + i) % 5]; b.r(px - x, py - y, 2, 2, dim(col, 0.18)).p(px - x, py - y, lit(col, 0.4)); spots.push([px, py, col]); }
    return { c: b.c, x, y, spots };
  });
  /** 灯泡周围那一团光。 */
  Z.halo = (col) => memo('halo:' + col, () => { const c = Px.make(18, 18), g = c.getContext('2d'), q = g.createRadialGradient(9, 9, 0.5, 9, 9, 9); q.addColorStop(0, col); q.addColorStop(0.35, col + '66'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 18, 18); return c; });

  // ---------- 栈道和沙滩上的小东西 ----------
  // 每一段栈道：[x0, y0, x1, y1, 大集几级铺上]
  const WALK = [[56, 24, 57, 33, 1], [49, 27, 66, 28, 1], [49, 32, 57, 33, 1], [42, 32, 50, 33, 4], [58, 32, 70, 33, 2], [70, 35, 74, 35, 5], [69, 32, 70, 35, 5], [45, 36, 57, 36, 2], [56, 33, 57, 36, 2]];
  /** 大集的地面：从 (41, 24) 起，35×14 格。snow：栈道上落了雪。 */
  Z.GROUND = { x: 41, y: 24, w: 35, h: 14 };
  Z.ground = (lv, look) => memo(`ground:${lv}:${look === 'snow' ? 1 : 0}`, () => {
    const g = Z.GROUND, b = Px.brush(g.w * TILE, g.h * TILE), on = new Set(), pk = PAL.plank, snow = look === 'snow';
    for (const [x0, y0, x1, y1, need] of WALK) if (lv >= need) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) on.add(x + ',' + y);
    const has = (x, y) => on.has(x + ',' + y);
    const tall = (x, y) => (x === 56 || x === 57) && !(has(x - 1, y) || has(x + 2, y) && x === 57);      // 南北向的那条，板子横着铺
    for (const k of on) {
      const [tx, ty] = k.split(',').map(Number), x = (tx - g.x) * TILE, y = (ty - g.y) * TILE, cross = tx >= 56 && tx <= 57 && !(ty === 27 || ty === 28 || ty === 32 || ty === 33 || ty === 36);
      b.r(x, y, TILE, TILE, pk[1]);
      for (let i = 0; i < TILE; i += 4) {
        const c = G.hash2(cross ? tx * 3 : tx * 4 + i / 4, cross ? ty * 4 + i / 4 : ty >> 1), col = c < 0.25 ? lit(pk[1], 0.18) : c > 0.8 ? dim(pk[1], 0.14) : pk[1];
        if (cross) b.r(x, y + i, TILE, 4, col).r(x, y + i, TILE, 1, pk[0]).r(x, y + i + 3, TILE, 1, pk[2]);
        else b.r(x + i, y, 4, TILE, col).r(x + i, y, 1, TILE, pk[0]).r(x + i + 3, y, 1, TILE, pk[2]);
      }
      // 边：外头一圈深色的木条，偶尔叫沙子盖住一点
      if (!has(tx, ty - 1)) b.r(x, y, TILE, 2, pk[2]).r(x, y, TILE, 1, pk[0]);
      if (!has(tx, ty + 1)) b.r(x, y + TILE - 3, TILE, 3, pk[3]).r(x, y + TILE - 3, TILE, 1, pk[2]);
      if (!has(tx - 1, ty)) b.r(x, y, 2, TILE, pk[2]);
      if (!has(tx + 1, ty)) b.r(x + TILE - 2, y, 2, TILE, pk[3]);
      if (G.hash2(tx * 7, ty * 5) < 0.4) { const sx = x + Math.floor(G.hash2(tx, ty * 3) * 9), sy = y + (has(tx, ty + 1) ? 0 : 9); b.ell(sx + 3, sy + 3, 4, 1.6, snow ? '#f6fbff' : PAL.sand[1]); }
      if (snow) for (let i = 0; i < 9; i++) { const qx = Math.floor(G.hash2(tx * 11 + i, ty * 3) * 15), qy = Math.floor(G.hash2(tx * 2, ty * 13 + i) * 15); b.r(x + qx, y + qy, 2, 1, '#f6fbff'); }
    }
    return b.c;
  });

  /** 摊子之间的小摆设：酒桶、箱子、旗子、躺椅、搁浅的小船。 */
  const PROPS = {
    barrels: () => { const b = Px.brush(20, 22); barrel(b, 0, 10); barrel(b, 10, 11, '#8a5a3a'); barrel(b, 5, 0, '#b98952'); return out(b); },
    crates: () => { const b = Px.brush(24, 21); crate(b, 1, 11, 11, 10, '#f0a43c'); crate(b, 12, 12, 11, 9, '#7fc04f'); crate(b, 6, 2, 12, 9); return out(b); },
    sacks: () => { const b = Px.brush(24, 14); sack(b, 0, 1, '#d8c39a', '#fff8e0'); sack(b, 12, 2, '#c8a878', '#c8553d'); return out(b); },
    pots: () => { const b = Px.brush(20, 16); T.jar(b, 6, 15, 5.4, '#4f7fa8'); T.jar(b, 15, 15.5, 4, '#a85a3a'); return out(b); },
    flags: (f) => { const b = Px.brush(14, 30); b.r(2, 0, 2, 30, WOODD).r(2, 0, 1, 30, WOOD); for (let i = 0; i < 10; i++) b.r(4 + i, 2 + ((i >> 1) + f) % 2, 1, 17 - (i > 7 ? 3 : 0), i % 4 === 3 ? '#c8553d' : '#e8604a').p(4 + i, 2 + ((i >> 1) + f) % 2, '#ffb090'); b.ell(8.5, 10, 2.8, 3, '#ffd24a').r(1, 0, 4, 1, GOLD); return out(b); },
    shade: () => { const b = Px.brush(40, 38); b.r(19, 8, 2, 28, WOODD); for (let i = 0; i < 38; i++) { const u = (i - 18.5) / 19.2, h = Math.round(11 * Math.sqrt(1 - u * u)), k = Math.floor(i / 5); b.r(1 + i, 14 - h, 1, h + (i % 5 === 2 ? 2 : 1), k % 2 ? '#4aa3a0' : CREAM); } b.r(18, 1, 4, 2, GOLD); b.r(3, 30, 20, 4, '#e2634a').r(3, 30, 20, 1, '#ff9a7a').r(20, 24, 3, 8, '#e2634a').r(4, 34, 2, 3, WOODD).r(20, 34, 2, 3, WOODD); return out(b); },
    skiff: () => { const b = Px.brush(40, 18); b.ell(20, 9, 19, 7, WOODD).ell(20, 8, 19, 6.5, '#4f86b8').ell(20, 6.6, 16.5, 4.6, WOODL).ell(20, 7.4, 14.5, 3.4, WOODD).r(13, 5, 2, 6, PALE).r(24, 5, 2, 6, PALE).r(2, 9, 36, 1, CREAM); return out(b); },
    shells: () => { const b = Px.brush(16, 8); b.ell(4, 5, 3.4, 2.6, '#ffd6dc').r(3, 3, 1, 4, '#e8a0b0').r(5, 3, 1, 4, '#e8a0b0').ell(12, 6, 2.4, 1.6, '#f4ead2').p(12, 5, '#c9a361'); return b.c; },
  };
  /** 一件小摆设；f 是旗子飘到哪一帧。 */
  Z.prop = (k, f) => memo(`prop:${k}:${f || 0}`, () => PROPS[k](f || 0));
  /** 摆在哪：[名字, 格 x, 格 y（底边）, 大集几级摆出来]。 */
  Z.PROPS = [['flags', 55.1, 25.8, 1], ['flags', 58.9, 25.8, 1], ['barrels', 50.3, 26.9, 1], ['sacks', 54.4, 26.9, 1], ['crates', 59.4, 27, 1], ['pots', 63.5, 26.9, 2], ['crates', 54.6, 31.9, 2], ['pots', 50.4, 31.9, 1], ['barrels', 63.4, 31.9, 3],
    ['shade', 61, 36.6, 2], ['shade', 65, 36.9, 3], ['skiff', 68.6, 37, 1], ['shells', 59, 36.8, 0], ['shells', 48.6, 37.6, 0], ['shells', 66, 35, 0], ['flags', 67.4, 26.9, 3], ['sacks', 67.9, 27, 4]];

  // ---------- 大堂里的摆设 ----------
  const DECOR = {
    /** 鱼缸：养着几种金鱼就游着几种。 */
    tank: (kinds, f) => {
      const b = Px.brush(32, 32);
      b.r(2, 22, 28, 9, WOOD).r(2, 22, 28, 2, PALE).r(2, 29, 28, 2, WOODD).r(5, 25, 9, 4, dim(WOOD, 0.2)).r(18, 25, 9, 4, dim(WOOD, 0.2)).r(9, 26, 1, 2, GOLD).r(22, 26, 1, 2, GOLD);
      b.r(1, 3, 30, 20, '#dff4fa').r(2, 5, 28, 17, '#7fd0e0').r(2, 5, 28, 2, '#b8f0f4').r(2, 19, 28, 3, '#e8d09a').r(3, 7, 1, 11, '#d8fbff');
      b.r(7, 11, 1, 9, '#4f9a5a').r(8, 9, 1, 11, '#6fb55a').r(24, 12, 1, 8, '#4f9a5a').r(25, 10, 1, 10, '#6fb55a').ell(15, 19, 3, 2, '#a9a4a4');
      kinds.forEach((k, i) => { const c = Z.goldfish(k, (f + i) % 2), q = Px.make(11, 7), g = q.getContext('2d'); g.drawImage((i + (f >> 1)) % 2 ? Px.flipX(c) : c, 0, 0, 11, 7); b.put(q, [4, 17, 9, 18, 5][i] + (f >> 1 ? 1 : 0), [7, 8, 12, 14, 15][i]); });
      return out(b);
    },
    chime: (k, f) => { const b = Px.brush(16, 22); b.r(1, 0, 14, 2, WOODD).r(1, 0, 14, 1, WOOD); [[2, 9, '#ffd6dc'], [5, 13, '#fff8e8'], [8, 10, '#ffe0b0'], [11, 14, '#d8f0ff'], [14, 9, '#ffd6dc']].forEach(([x, l, c], i) => { const d = (i + f) % 2; b.r(x - 1 + d, 2, 1, l - 3, '#cfc6ba').ell(x - 0.5 + d, l, 2, 1.9, c).p(x - 1 + d, l - 1, '#ffffff'); }); return out(b); },
    bonsai: () => { const b = Px.brush(20, 24); b.r(3, 18, 14, 5, '#4f7fa8').r(3, 18, 14, 1, '#8fb8d8').r(5, 23, 2, 1, '#35607f').r(13, 23, 2, 1, '#35607f'); b.line(10, 18, 8, 12, WOODD).line(11, 18, 9, 12, WOOD).line(9, 12, 13, 8, WOODD).line(8, 12, 5, 10, WOODD); for (const [x, y, r] of [[5, 9, 4], [13, 6, 5], [9, 3.6, 4]]) b.ell(x, y, r, r * 0.55, '#3f8f64').ell(x - 1, y - 0.8, r * 0.6, r * 0.3, '#7fc48a'); return out(b); },
    cat: (k, f) => { const b = Px.brush(15, 18); b.ell(7.5, 12, 6, 5.4, '#fffaf0').ell(7.5, 6, 5.4, 4.6, '#fffaf0').r(2, 0, 3, 3, '#fffaf0').r(10, 0, 3, 3, '#fffaf0').p(3, 1, '#ff9ab0').p(11, 1, '#ff9ab0').r(4, 5, 2, 1, INK).r(9, 5, 2, 1, INK).p(7, 7, '#ff8a9a').r(2, 9, 11, 2, RED).ell(7.5, 11, 1.6, 1.6, GOLD).ell(7.5, 14, 3, 2.2, '#ffd24a').r(7, 13, 1, 3, '#c8862a'); b.r(12, f ? 3 : 6, 3, 5, '#fffaf0').r(12, f ? 3 : 6, 3, 1, '#ffe0c8'); b.r(1, 16, 13, 2, '#c8553d'); return out(b); },
    painting: () => { const b = Px.brush(30, 24); b.r(0, 0, 30, 24, WOODD).r(1, 1, 28, 22, '#c8924a').r(3, 3, 24, 18, '#2f3f6e'); for (let y = 3; y < 13; y++) b.r(3, y, 24, 1, C.mix('#2a3563', '#7a6aa8', (y - 3) / 10)); b.r(3, 13, 24, 8, '#2f6a9a').ell(17, 9, 4, 4, '#fff2c0').ell(16, 8, 2.2, 2.2, '#fffbe8'); for (let i = 0; i < 6; i++) b.r(14 + (i % 2), 14 + i, 7 - i, 1, '#ffe9a0'); b.r(5, 11, 7, 2, '#3a2a36').r(8, 6, 1, 5, '#3a2a36').r(9, 7, 3, 3, '#e8dcc8'); return out(b); },
    vase: (k, f) => { const b = Px.brush(16, 28); for (const [x, y, c] of [[4, 6, 0], [8, 2, 1], [12, 5, 2], [7, 8, 1]]) { b.line(8, 14, x, y, '#5a8a4a'); const col = ['#ff9ab0', '#fff3dc', '#e2634a'][c]; b.ell(x + 0.5, y, 2.4, 2.2, col).p(x, y, GOLD); } b.ell(8, 20, 5.6, 5.4, '#f4f8ff').r(6, 12, 4, 5, '#f4f8ff').r(5, 12, 6, 1, '#5a86c8').ell(8, 20, 3, 2.6, '#7fa8e0').ell(8, 20, 1.6, 1.4, '#f4f8ff').r(3, 19, 1, 3, '#ffffff').r(3, 24, 10, 1, '#5a86c8').r(4, 26, 8, 2, WOODD); return out(b); },
    rug: () => { const b = Px.brush(44, 30); b.r(0, 1, 44, 28, '#b8392f').r(2, 3, 40, 24, '#e8b84a').r(3, 4, 38, 22, '#c8483a'); for (let x = 0; x < 44; x += 2) b.p(x, 0, '#f4ead2').p(x, 29, '#f4ead2'); for (let i = 0; i < 9; i++) b.r(5 + i * 4, 6, 2, 1, '#ffe27a').r(5 + i * 4, 23, 2, 1, '#ffe27a'); for (let i = 0; i < 8; i++) b.r(22 - i, 7 + i, i * 2, 1, '#2f5f7a').r(22 - i, 22 - i, i * 2, 1, '#2f5f7a'); b.ell(22, 15, 4, 3.4, '#ffe27a').ell(22, 15, 2, 1.6, '#c8483a'); for (const x of [9, 35]) b.ell(x, 15, 2.6, 2.4, '#f4ead2').ell(x, 15, 1.2, 1, '#2f5f7a'); return b.c; },
    lamp: (k, f) => { const b = Px.brush(18, 32); b.r(8, 24, 2, 5, WOODD).r(4, 29, 10, 2, WOODD).r(3, 4, 12, 2, WOODD).r(8, 0, 2, 4, GOLD).r(2, 6, 14, 17, WOODD).r(3, 7, 12, 15, '#ffe9b0').r(3, 7, 12, 3, '#fff6d8'); const x = [3, 6, 9, 12][f % 4]; for (const q of [x, (x + 7 - 3) % 12 + 3]) if (q < 12) b.r(q, 14, 4, 2, '#c8553d').r(q + 3, 12, 2, 2, '#c8553d').p(q, 16, '#c8553d').p(q + 3, 16, '#c8553d'); b.r(8, 7, 1, 15, '#c8924a').r(2, 23, 14, 2, GOLD).r(3, 25, 1, 3, RED).r(14, 25, 1, 3, RED); return out(b); },
    screen: () => {                                                                               // 两扇折着的屏风
      const b = Px.brush(20, 32);
      for (const [x, up] of [[0, 2], [10, 0]]) b.r(x, up, 10, 30, WOODD).r(x + 1, up + 1, 8, 28, '#a8703f').r(x + 2, up + 2, 6, 23, '#f4ecd8').r(x + 2, up + 26, 6, 2, '#c8924a');
      for (let x = 2; x < 18; x++) { if (x === 8 || x === 9 || x === 10 || x === 11) continue; const h = Math.round(9 + 4 * Math.sin(x / 2.6) + 2 * Math.sin(x)); b.r(x, 21 - h, 1, h, '#8fb0a8').r(x, 21 - h, 1, 3, '#5f8f8a').r(x, 22, 1, 3, x % 4 < 2 ? '#a8c8d8' : '#cfe0e8'); }
      b.ell(15, 5, 2, 2, '#e2634a').p(4, 7, INK).p(5, 6, INK).p(6, 7, INK).r(1, 31, 2, 1, WOODD).r(17, 30, 2, 2, WOODD);
      return out(b);
    },
  };
  /** 摆设的样子：kinds 是鱼缸里养的，f 是动到哪一帧。琵琶姑娘是个人，见 Z.player。 */
  Z.decor = (id, f, kinds) => memo(`decor:${id}:${f || 0}:${(kinds || []).join()}`, () => DECOR[id](kinds || [], f || 0));
  /** 弹琵琶的姑娘：坐在绣墩上，f 是拨弦的手。 */
  Z.pipa = (f) => memo('pipa:' + f, () => {
    const b = Px.brush(22, 28);
    b.ell(11, 22, 7, 4.4, '#c8553d').ell(11, 20, 7, 3, '#f0a43c').r(5, 23, 12, 1, GOLD);
    b.put(S.char({ skin: 0, hair: 1, style: 'bun', shirtColor: '#8fd0c8', pantsColor: '#4f9d93', cut: 'dress' }).down[0], 3, 0);
    b.line(6, 6, 13, 18, WOODD).ell(13, 17, 4, 4.6, WOODD).ell(13, 17, 3, 3.6, '#e0a860').line(8, 9, 14, 19, '#fff3dc').r(12 + f, 16 + f, 3, 2, '#f9d9b4').r(6, 9, 2, 2, '#f9d9b4');
    return out(b);
  });
  /** 彩头铺柜台上、面板里的小图：14×14。 */
  Z.decorIcon = (id) => memo('decorIcon:' + id, () => {
    const c = id === 'pipa' ? Z.pipa(0) : Z.decor(id, 0, id === 'tank' ? ['red', 'white'] : []), k = Math.min(1, 16 / c.width, 16 / c.height), w = Math.max(1, Math.round(c.width * k)), h = Math.max(1, Math.round(c.height * k));
    const q = Px.make(16, 16), g = q.getContext('2d');
    g.drawImage(c, (16 - w) >> 1, 16 - h, w, h);
    return q;
  });

  // ---------- 摆到地图上 ----------
  const SLOW = (t, k) => (Math.floor(t * 1.2 + (k || 0)) % 2);
  /** 大集上的一样东西现在长什么样。 */
  Z.sprite = (o, env) => {
    const t = env.time, st = env.state;
    if (o.kind === 'post') return Z.post();
    switch (o.id) {
      case 'mine': { const on = st.bazaar.tray.filter((id) => G.Bazaar.stock(st, id) > 0); return memo('mine:' + on.join(), () => mine(on, 0)); }
      case 'toss': return toss(SLOW(t, 0));
      case 'scoop': return scoop(SLOW(t, 1));
      case 'crab': return crab(SLOW(t, 0));
      case 'stage': return Z.stage(!!(G.Bazaar.show(st) || (st.daily.bazaar.show && st.clock < G.Bazaar.STAGE[1])), SLOW(t, 0));
      case 'sky': return Z.sky(Math.floor(t * 3) % 24, st.clock >= 17 || st.clock < 6);
      default: { const f = Math.floor(t * 1.1 + o.x) % 5 === 0 ? 1 : 0; return memo(`${o.id}:${f}`, () => booth(STALL[o.id], f)); }
    }
  };

  /** 图鉴用。 */
  Z.gallery = () => {
    const list = [['招商牌', Z.post(), 'sand'], ['牌坊1', Z.arch(1, 0), 'sand'], ['牌坊5', Z.arch(5, 0), 'sand'], ['搭牌坊', Z.arch(0, 0, true), 'sand']];
    for (const [id, name] of [['buy', '收货摊'], ['fresh', '鲜货摊'], ['cloth', '布庄'], ['prize', '彩头铺']]) list.push([name, booth(STALL[id], 0), 'sand']);
    list.push(['自家摊位', mine(['tuna', 'wood', 'grilled_fish', 'lobster'], 0), 'sand'], ['空摊', mine([], 0), 'sand'], ['套圈', toss(0), 'sand'], ['捞金鱼', scoop(0), 'sand'], ['赛螃蟹', crab(0), 'sand'], ['戏台', Z.stage(false, 0), 'sand'], ['开戏', Z.stage(true, 0), 'sand'], ['观海轮', Z.sky(0, false), 'sand'], ['夜里的轮', Z.sky(5, true), 'water'], ['条凳', Z.bench(), 'sand']);
    for (const k of ['clay', 'vase', 'ingot', 'goose']) list.push([{ clay: '泥人', vase: '瓷瓶', ingot: '元宝', goose: '大白鹅' }[k], Z.peg(k), 'sand']);
    for (const k of Object.keys(GOLD_ART)) list.push([G.GOLDFISH[k].name, Z.goldfish(k, 0), 'water']);
    for (const c of ['#e2483a', '#5a86c8', '#f0a43c']) list.push(['赛蟹', Z.crab(c, 0), 'sand']);
    for (const k of Object.keys(PROPS)) list.push([{ barrels: '酒桶', crates: '箱子', sacks: '米袋', pots: '坛子', flags: '旗子', shade: '凉伞', skiff: '小船', shells: '贝壳' }[k], Z.prop(k, 0), 'sand']);
    for (const id of Object.keys(G.DECOR)) list.push([G.DECOR[id].name, id === 'pipa' ? Z.pipa(0) : Z.decor(id, 0, id === 'tank' ? ['red', 'white', 'black', 'calico', 'lion'] : [])]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
