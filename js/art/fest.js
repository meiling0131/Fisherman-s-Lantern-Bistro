// 过节和四季的美术：节庆台、街灯之间拉着的彩串、门口挂的、广场上摆的，平日四季的小东西，漂在水上的荷叶。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, X = G.Extras;
  const A = (G.FestArt = {});
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', RED = '#e2483a', GOLD = '#f2c84a';
  const out = (b) => Px.outline(b.c || b, PAL.line);

  // ---------- 挂在彩串上的 ----------

  const ORN = {
    red: () => X.lamp(),
    /** 冬至：小暖灯和雪花。 */
    warm: () => { const b = Px.brush(6, 9); b.r(2, 0, 2, 2, WOODD).ell(3, 5, 2.8, 3, '#ffb84d').ell(3, 5, 1.6, 2, '#fff2a0'); return out(b); },
    flake: () => { const b = Px.brush(9, 10); b.r(4, 0, 1, 10, '#ffffff').r(0, 5, 9, 1, '#ffffff').line(1, 2, 7, 8, '#dff0ff').line(7, 2, 1, 8, '#dff0ff').r(3, 4, 3, 3, '#ffffff'); return Px.outline(b.c, '#7a9ac0'); },
    /** 元宵：兔子、金鱼、荷花、星星、绣球。 */
    rabbit: () => out(Px.brush(12, 14).r(5, 0, 1, 2, WOODD).r(3, 2, 2, 5, '#fffaf0').r(7, 2, 2, 5, '#fffaf0').p(3, 4, '#ffb0c0').p(8, 4, '#ffb0c0').ell(6, 9, 5.4, 3.6, '#fffaf0').ell(6, 9.6, 3, 2, '#ffe9a8').p(4, 8, RED).p(7, 8, RED).r(3, 13, 6, 1, RED)),
    goldfish: () => out(Px.brush(14, 12).r(6, 0, 1, 2, WOODD).ell(6, 6, 5, 3.6, '#f08a3a').ell(5.4, 5, 3, 1.6, '#ffc470').line(10, 6, 13, 2, '#f08a3a').line(10, 6, 13, 10, '#f08a3a').r(11, 4, 2, 5, '#f08a3a').p(3, 5, PAL.line).r(5, 6, 1, 3, '#d86a2a').r(7, 5, 1, 3, '#d86a2a')),
    lotus: () => out(Px.brush(13, 11).r(6, 0, 1, 2, WOODD).ell(6.5, 6, 2.4, 3.6, '#ff9ac0').ell(3.4, 7, 2.6, 2.4, '#ffb8d4').ell(9.6, 7, 2.6, 2.4, '#ffb8d4').ell(6.5, 7, 1.4, 2, '#fff2a0').r(2, 9, 9, 1, '#5fae4a')),
    star: () => out(Px.map(['....y....', '....y....', '...yyy...', 'yyywywyyy', '.yywwwyy.', '..yywyy..', '..yy.yy..', '.yy...yy.'], { y: '#ffd342', w: '#fff8d0' })),
    ball: () => out(Px.brush(9, 12).r(4, 0, 1, 2, WOODD).ell(4.5, 5.5, 4.2, 4, '#b06ad0').r(4, 2, 1, 8, '#e0b0f0').r(1, 5, 7, 1, '#e0b0f0').r(4, 10, 1, 2, GOLD)),
    /** 清明：柳枝和纸花。 */
    willow: () => { const b = Px.brush(9, 15); for (const [x, n] of [[1, 9], [4, 14], [7, 11]]) { b.r(x, 0, 1, n, '#6f9a4a'); for (let y = 2; y < n; y += 3) b.p(x - 1, y, '#a4d06a').p(x + 1, y + 1, '#8fc05a'); } return b.c; },
    paper: () => out(Px.brush(7, 9).r(3, 0, 1, 2, WOODD).ell(3.5, 5, 3.2, 3, '#ffffff').ell(3.5, 5, 1.6, 1.5, '#ffe08a')),
    /** 端午：五色旗和香包。 */
    flag0: () => flag(RED), flag1: () => flag(GOLD), flag2: () => flag('#4f9ad0'), flag3: () => flag('#5fae4a'),
    pouch: () => out(Px.brush(9, 14).r(4, 0, 1, 3, RED).r(2, 3, 5, 2, GOLD).ell(4.5, 7, 4, 3.2, '#d8508a').p(3, 6, '#ffb0d0').p(5, 8, GOLD).r(3, 10, 1, 4, GOLD).r(5, 10, 1, 4, GOLD)),
    /** 中秋：月亮灯。 */
    moon: () => out(Px.brush(11, 13).r(5, 0, 1, 2, WOODD).ell(5.5, 7, 5.2, 5, '#ffd95e').ell(4.8, 6.2, 3.4, 3.2, '#fff6c8').p(7, 8, '#e8b23a').p(4, 9, '#e8b23a')),
  };
  const flag = (col) => out(Px.map(['ccccccc', 'ccccccc', '.ccccc.', '.ccccc.', '..ccc..', '...c...'], { c: col }));
  A.orn = (k) => memo('orn:' + k, ORN[k]);
  /** 每个节街上挂什么，轮着来。 */
  const HANG = {
    solstice: ['warm', 'flake'], eve: ['red'], newyear: ['red'], lantern: ['rabbit', 'red', 'goldfish', 'lotus', 'star', 'ball'],
    qingming: ['willow', 'paper'], dragon: ['flag0', 'pouch', 'flag1', 'flag2', 'pouch', 'flag3'], seven: ['star', 'lotus', 'ball'], moon: ['rabbit', 'moon', 'red'],
  };
  A.hang = (id, i) => { const set = HANG[id]; return A.orn(set[i % set.length]); };
  /** 晚上亮不亮：清明和端午挂的不是灯。 */
  A.glows = (id) => id !== 'qingming' && id !== 'dragon';

  // ---------- 节庆台 ----------

  const CLOTH = {
    solstice: ['#4f7fb0', '#f6f1e6'], eve: [RED, '#ffd98a'], newyear: ['#d8403a', '#ffe9a8'], lantern: ['#e8902e', '#fff2c8'],
    qingming: ['#5fa84e', '#f6f1e6'], dragon: ['#2f8a5a', '#ffd65a'], seven: ['#8a62c0', '#ffd0e4'], moon: ['#3a5698', '#ffe9a0'],
  };
  const GOODS = {
    solstice: ['flour', 'dumplings', 'shrimp'], eve: ['rocket', 'rocket', 'rocket'], newyear: ['redbag', 'redbag', 'redbag'], lantern: ['scroll', 'tangyuan', 'scroll'],
    qingming: ['kite', 'qingtuan', 'kite'], dragon: ['drum', 'zongzi', 'mugwort'], seven: ['lotus', 'qiaoguo', 'lotus'], moon: ['mooncake', 'osmanthus', 'mooncake'],
  };
  const EMBLEM = { eve: 'rocket', newyear: 'redbag', qingming: 'kite', dragon: 'drum', seven: 'lotus', moon: 'mooncake', solstice: 'dumplings', lantern: 'lantern' };
  /** 这个节的标记：台子顶上的圆匾、提醒的气泡、界面上的按钮都用它。 */
  A.emblem = (id) => EMBLEM[id];
  /** ready 为假是前一天刚搭好，台面上还空着。 */
  A.stall = (id, ready) => memo(`stall:${id}:${ready ? 1 : 0}`, () => {
    const W = 54, H = 62, b = Px.brush(W, H), [c0, c1] = CLOTH[id];
    b.r(5, 16, W - 10, 28, '#4a3040');                                           // 台子里头的暗处
    b.r(3, 14, 3, H - 16, WOODD).r(W - 6, 14, 3, H - 16, WOODD).r(3, 14, 1, H - 16, WOOD).r(W - 6, 14, 1, H - 16, WOOD);
    // 棚布：一条一条，下沿是圆的
    for (let x = 0, i = 0; x < W; x += 6, i++) {
      const col = i % 2 ? c1 : c0;
      b.r(x, 8, 6, 13, col).r(x, 8, 6, 2, C.lit(col, 0.35)).r(x, 18, 6, 1, C.dim(col, 0.2)).r(x + 1, 21, 4, 1, col).r(x + 2, 22, 2, 1, C.dim(col, 0.2));
    }
    b.r(0, 6, W, 2, WOODL).r(0, 6, W, 1, PALE);
    // 棚顶正中的圆匾
    b.ell(W / 2, 9, 10, 9, WOODD).ell(W / 2, 9, 9, 8, GOLD).ell(W / 2, 9, 7.6, 6.8, '#fff8e8');
    // 台面和围布
    b.r(1, 40, W - 2, 4, WOODL).r(1, 40, W - 2, 1, PALE).r(1, 43, W - 2, 1, C.dim(WOODL, 0.3));
    b.r(2, 44, W - 4, H - 45, c0).r(2, 44, W - 4, 1, C.dim(c0, 0.3)).r(2, 55, W - 4, 3, c1).r(2, H - 2, W - 4, 1, C.dim(c0, 0.35));
    for (let x = 8; x < W - 4; x += 10) b.r(x, 45, 1, H - 47, C.dim(c0, 0.2));
    for (let x = 12; x < W; x += 15) b.p(x, 49, GOLD).p(x - 1, 50, GOLD).p(x + 1, 50, GOLD).p(x, 51, GOLD);
    const c = out(b), g = c.getContext('2d');
    if (!ready) { g.fillStyle = PAL.line; g.fillRect(11, 36, 34, 6); g.fillStyle = c1; g.fillRect(12, 37, 32, 4); g.fillStyle = C.dim(c1, 0.2); g.fillRect(12, 40, 32, 1); }      // 叠好的桌布
    else GOODS[id].forEach((k, i) => g.drawImage(G.Icons.get(k), 5 + i * 15, 27));
    g.drawImage(G.Icons.get(EMBLEM[id]), 20, 2);
    return c;
  });

  // ---------- 广场上摆的 ----------

  const PIECE = {
    /** 冬至：一盆旺火，边上煨着一壶。 */
    solstice: (f) => {
      const b = Px.brush(38, 40);
      b.line(8, 38, 13, 26, WOODD).line(9, 38, 14, 26, PAL.iron).line(29, 38, 24, 26, WOODD).line(28, 38, 23, 26, PAL.iron).r(18, 28, 2, 11, PAL.iron);
      b.ell(19, 25, 14, 5.4, '#4a4654').ell(19, 23, 13, 3.6, '#7a2a18').r(6, 22, 27, 2, '#6d6a7c');
      const up = f ? [6, 13, 17, 11, 7] : [8, 11, 18, 14, 5];
      up.forEach((h, i) => { const x = 9 + i * 5; b.ell(x, 22 - h * 0.45, 3.6, h * 0.62, '#e2582a').ell(x, 22 - h * 0.34, 2.4, h * 0.42, '#ff9a3c').ell(x, 22 - h * 0.2, 1.4, h * 0.26, '#ffe27a'); });
      b.p(f ? 10 : 26, 2, '#ffb84d').p(f ? 24 : 14, 5, '#ff9a3c').r(32, 32, 6, 6, '#8a5a3c').r(32, 32, 6, 1, '#c08a52').r(31, 33, 1, 2, '#8a5a3c');
      return out(b);
    },
    /** 除夕：一挂红鞭炮，底下几块爆竹纸。 */
    eve: (f) => {
      const b = Px.brush(30, 58);
      b.r(6, 2, 2, 55, WOODD).r(6, 2, 1, 55, WOODL).line(7, 3, 21, 6, WOODD).line(7, 4, 21, 7, WOODD).r(2, 55, 10, 3, WOODD);
      b.r(20, 7, 1, 40, GOLD);
      for (let y = 9; y < 46; y += 4) { b.r(15, y, 5, 3, RED).r(15, y, 5, 1, '#ff8a6a').p(14, y + 1, GOLD).r(21, y + 1, 5, 3, '#c8342a').r(21, y + 1, 5, 1, '#ff8a6a').p(26, y + 2, GOLD); }
      b.r(17, 46, 7, 4, GOLD).r(17, 46, 7, 1, '#fff2a0');
      if (f) b.p(20, 51, '#fff6c8').p(18, 52, '#ffb84d').p(22, 53, '#ffb84d').p(20, 54, '#fff6c8');
      for (const [x, y] of [[13, 56], [17, 57], [22, 56], [27, 57], [25, 54]]) b.r(x, y, 2, 1, RED);
      return out(b);
    },
    /** 新年：一盆金桔，挂着红包。 */
    newyear: () => {
      const b = Px.brush(36, 48);
      b.r(17, 26, 3, 10, WOODD).ell(18, 17, 15, 13, '#3f8544').ell(15, 13, 10, 8, '#5fae4a').ell(23, 21, 8, 6, '#357a3c');
      for (const [x, y] of [[8, 12], [14, 7], [21, 9], [27, 14], [11, 20], [18, 16], [25, 22], [16, 25], [6, 17], [30, 19]]) b.ell(x, y, 2.2, 2.1, '#f29a2e').p(x - 1, y - 1, '#ffd98a');
      for (const [x, y] of [[10, 25], [25, 27], [20, 12]]) b.r(x, y, 4, 6, RED).r(x, y + 1, 4, 1, GOLD).p(x + 1, y + 3, GOLD).p(x + 2, y + 3, GOLD);
      b.r(8, 35, 21, 12, RED).r(8, 35, 21, 2, '#ff8a6a').r(6, 34, 25, 2, GOLD).r(10, 46, 17, 2, '#a82a20').r(15, 39, 7, 5, GOLD).r(17, 40, 3, 3, RED);
      return out(b);
    },
    /** 元宵：三层花灯塔。 */
    lantern: (f) => {
      const b = Px.brush(40, 66), tier = (x, y, w, h, col) => {
        b.r(x, y, w, h, col).r(x, y, w, 1, C.lit(col, 0.4)).r(x - 2, y - 2, w + 4, 2, GOLD).r(x - 3, y - 3, w + 6, 1, '#c8902a').r(x, y + h - 1, w, 1, C.dim(col, 0.3));
        for (let i = 0; i < 3; i++) b.r(x + 2 + i * ((w - 4) / 3 | 0), y + 3, ((w - 4) / 3 | 0) - 1, h - 6, (i + f) % 2 ? '#ffe9a0' : '#fff8d8');
      };
      b.r(19, 0, 2, 5, GOLD).p(18, 3, '#fff2a0').p(21, 3, '#fff2a0');
      tier(13, 8, 14, 13, '#e2483a'); tier(9, 25, 22, 14, '#e8902e'); tier(5, 43, 30, 16, '#c8507a');
      b.r(8, 59, 24, 4, WOODD).r(5, 62, 30, 3, WOOD).r(5, 62, 30, 1, WOODL);
      for (const [x, y] of [[9, 9], [29, 9], [5, 26], [33, 26], [1, 44], [37, 44]]) b.r(x, y, 2, 5, RED).p(x, y + 5, GOLD);
      return out(b);
    },
    /** 清明：风筝架，插着柳枝。 */
    qingming: () => {
      const b = Px.brush(40, 46);
      b.r(4, 14, 2, 31, WOODD).r(33, 14, 2, 31, WOODD).r(2, 16, 36, 2, WOOD).r(2, 16, 36, 1, WOODL).r(2, 30, 36, 2, WOOD).r(2, 30, 36, 1, WOODL);
      const kite = (x, y, c0, c1) => { b.line(x, y, x - 8, y + 4, c0).line(x, y + 1, x - 8, y + 5, c0).line(x, y + 2, x - 7, y + 6, c1).line(x, y, x + 8, y + 4, c0).line(x, y + 1, x + 8, y + 5, c0).line(x, y + 2, x + 7, y + 6, c1).r(x - 1, y - 2, 3, 8, c1).p(x - 1, y - 1, PAL.line).p(x + 1, y - 1, PAL.line).line(x - 1, y + 6, x - 4, y + 11, c0).line(x + 1, y + 6, x + 4, y + 11, c0); };
      kite(12, 19, '#3a4a6a', RED); kite(27, 21, '#d8508a', GOLD);
      for (const [x, n] of [[5, 13], [2, 10], [8, 11], [34, 13], [37, 10], [31, 11]]) { b.line(x, 2, x + (x < 20 ? -1 : 1), 2 + n, '#6f9a4a'); for (let y = 3; y < n; y += 3) b.p(x + 1, y, '#a4d06a').p(x - 1, y + 1, '#8fc05a'); }
      return out(b);
    },
    /** 端午：架着的大鼓，两边是菖蒲。 */
    dragon: () => {
      const b = Px.brush(44, 44);
      for (const s of [0, 1]) for (let i = 0; i < 5; i++) { const x = s ? 39 : 4; b.line(x, 43, x + (i - 2) * 2, 12 + Math.abs(i - 2) * 5, i % 2 ? '#5fae4a' : '#3f8544'); }
      b.line(11, 43, 15, 26, WOODD).line(12, 43, 16, 26, WOOD).line(32, 43, 28, 26, WOODD).line(31, 43, 27, 26, WOOD).r(12, 34, 20, 2, WOODD);
      b.ell(22, 20, 14, 13, '#a82a20').ell(22, 20, 12, 11, '#d8403a').ell(22, 19.6, 10, 9.4, '#fff2d8').ell(22, 19.6, 4, 3.8, GOLD).ell(22, 19.6, 2, 2, RED);
      for (let i = 0; i < 12; i++) b.p(Math.round(22 + 11 * Math.cos(i * Math.PI / 6)), Math.round(20 + 10 * Math.sin(i * Math.PI / 6)), GOLD);
      b.r(20, 4, 4, 4, GOLD).line(22, 5, 12, 9, RED).line(22, 5, 32, 9, RED).line(27, 28, 38, 20, WOODL).r(37, 18, 3, 3, RED);
      return out(b);
    },
    /** 七夕：许愿竹，系满彩条。 */
    seven: (f) => {
      const b = Px.brush(44, 64);
      b.line(21, 63, 23, 4, '#5f9a4a').line(22, 63, 24, 4, '#8fc870');
      for (const y of [16, 28, 40, 52]) b.r(20 + (y < 30 ? 1 : 0), y, 4, 1, '#3f7a3c');
      const leaf = (x, y, d) => b.line(x, y, x + d * 9, y + 4, '#5fae4a').line(x, y + 1, x + d * 8, y + 6, '#8fd46a');
      for (const [x, y, d] of [[23, 6, 1], [23, 7, -1], [23, 15, -1], [23, 18, 1], [22, 27, 1], [22, 30, -1], [22, 40, -1], [22, 43, 1]]) leaf(x, y, d);
      const strip = [['#ff8ab0', 13, 13], ['#ffd342', 31, 12], ['#7ac0ff', 14, 22], ['#c890f0', 31, 25], ['#ff9a5a', 32, 35], ['#8fe0a0', 13, 37], ['#ffd342', 14, 48], ['#ff8ab0', 31, 50]];
      strip.forEach(([col, x, y], i) => { const dx = (i + f) % 2; b.r(x + dx, y, 3, 8, col).r(x + dx, y, 3, 1, '#ffffff').p(x + 1 + dx, y + 3, C.dim(col, 0.4)).p(x + 1 + dx, y + 5, C.dim(col, 0.4)); });
      b.ell(22, 61, 9, 3, '#8a6a4a').ell(22, 60, 7, 1.6, '#a88460');
      return out(b);
    },
    /** 中秋：拜月的供桌，月饼、柚子和一盏兔子灯。 */
    moon: () => {
      const b = Px.brush(48, 36);
      b.r(3, 16, 42, 4, WOODL).r(3, 16, 42, 1, PALE).r(4, 20, 40, 9, RED).r(4, 20, 40, 1, '#a82a20').r(4, 27, 40, 2, GOLD).r(6, 29, 3, 7, WOODD).r(39, 29, 3, 7, WOODD);
      for (const [x, y] of [[8, 13], [14, 13], [11, 9]]) b.ell(x, y, 3.4, 2.6, '#a8602a').ell(x, y - 0.8, 3, 2, '#e8ac52');
      b.ell(23, 10.5, 5, 5, '#c8d45a').ell(21.6, 9, 2.2, 2, '#e8f0a0').p(23, 5, '#5fae4a').p(24, 4, '#5fae4a');
      b.ell(37, 11, 5.4, 4.6, '#fffaf0').r(33, 1, 2, 6, '#fffaf0').r(38, 1, 2, 6, '#fffaf0').p(33, 3, '#ffb0c0').p(39, 3, '#ffb0c0').ell(37, 12, 3, 2.2, '#ffe9a8').p(35, 10, RED).p(38, 10, RED);
      return out(b);
    },
  };
  /** 广场上这个节摆什么；step 是动画的第几格（0 或 1）。 */
  A.piece = (id, step) => memo(`piece:${id}:${step}`, () => PIECE[id](step));
  A.PIECE_LIGHT = { solstice: 66, lantern: 62, moon: 40, newyear: 0, eve: 34, seven: 30 };

  // ---------- 门口 ----------

  /** 门联：红纸金边，几笔墨。side 0 左联，1 右联。 */
  A.couplet = (side) => memo('couplet:' + side, () => {
    const b = Px.brush(7, 26);
    b.r(0, 0, 7, 26, RED).r(0, 0, 7, 1, GOLD).r(0, 25, 7, 1, GOLD).r(0, 0, 1, 26, '#c8342a').r(6, 0, 1, 26, '#c8342a');
    const ink = ['.#.', '###', '#.#', '.#.', '###', '.#.', '#.#', '###'];
    for (let k = 0; k < 4; k++) for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) if (ink[(k * 3 + y * (side + 1)) % 8][(x + k * side) % 3] === '#') b.p(2 + x, 3 + k * 5 + y, '#3a1c22');
    return out(b);
  });
  A.banner = () => memo('banner', () => {
    const b = Px.brush(36, 8);
    b.r(0, 0, 36, 8, RED).r(0, 0, 36, 1, GOLD).r(0, 7, 36, 1, GOLD);
    for (let k = 0; k < 4; k++) b.r(4 + k * 8, 2, 4, 1, '#ffe08a').r(4 + k * 8, 4, 4, 1, '#ffe08a').r(5 + k * 8 + (k % 2), 2, 1, 4, '#ffe08a');
    return out(b);
  });
  /** 端午挂在门边的艾草和菖蒲。 */
  A.herbs = () => memo('herbs', () => {
    const b = Px.brush(13, 24);
    for (const [x, h, col] of [[2, 18, '#5f9a5a'], [4, 22, '#3f8544'], [6, 23, '#7fb878'], [8, 21, '#5fae4a'], [10, 17, '#3f8544']]) b.line(6, 4, x, h, col).line(7, 4, x + 1, h, col);
    b.r(4, 6, 5, 3, RED).r(4, 6, 5, 1, '#ff8a6a').line(4, 9, 2, 14, RED).line(8, 9, 10, 14, RED).r(5, 1, 3, 4, '#7a9a4a');
    return out(b);
  });

  // ---------- 河上和海上 ----------

  /** 龙舟：从上往下看，船头朝北。 */
  A.dragonBoat = (step) => memo('dragonBoat:' + step, () => {
    const b = Px.brush(34, 70);
    for (let y = 16; y < 62; y++) { const w = Math.round(6 * Math.sin(Math.PI * G.clamp((y - 12) / 56, 0.12, 0.88))); b.r(17 - w, y, w * 2, 1, '#2f8a5a').r(17 - w, y, 1, 1, '#5fc88a').r(17 + w - 1, y, 1, 1, '#1f5a3c'); if (w > 3) b.r(17 - w + 2, y, w * 2 - 4, 1, '#8a5a32'); }
    for (let i = 0; i < 6; i++) {
      const y = 22 + i * 6, k = step ? 2 : -1;
      b.line(13, y + 1, 4, y + 1 + k, WOODL).r(2, y + k, 3, 2, PALE).line(20, y + 1, 29, y + 1 + k, WOODL).r(29, y + k, 3, 2, PALE);
      b.ell(14.6, y, 2, 1.8, i % 2 ? RED : '#f2c84a').ell(19.4, y, 2, 1.8, i % 2 ? RED : '#f2c84a').p(14, y - 1, '#5b3426').p(19, y - 1, '#5b3426');
    }
    b.ell(17, 9, 5.6, 6, '#2f8a5a').ell(17, 6, 4, 4, '#4fb87a').r(13, 11, 8, 4, GOLD).line(13, 6, 9, 1, GOLD).line(20, 6, 24, 1, GOLD).p(14, 5, '#ffffff').p(19, 5, '#ffffff').p(14, 4, PAL.line).p(19, 4, PAL.line).r(15, 1, 4, 2, RED).p(12, 9, RED).p(21, 9, RED);
    b.line(17, 62, 14, 68, '#4fb87a').line(17, 62, 20, 68, '#4fb87a').r(16, 60, 3, 6, '#2f8a5a').p(13, 69, GOLD).p(20, 69, GOLD);
    b.ell(17, 58, 3, 2.6, RED).ell(17, 58, 2, 1.6, '#fff2d8');
    return out(b);
  });

  // ---------- 平日四季 ----------

  const SEASON = {
    /** 秋天：稻草垛和一筐柿子。 */
    autumn: () => {
      const b = Px.brush(38, 32);
      b.ell(14, 18, 13, 12, '#d8a83a').ell(12, 13, 9, 7, '#f0c85a').ell(17, 25, 11, 5, '#b8862a');
      for (let i = 0; i < 16; i++) b.line(4 + (i * 7) % 20, 9 + (i * 5) % 18, 6 + (i * 7) % 20, 13 + (i * 5) % 18, i % 2 ? '#fff0a8' : '#b8862a');
      b.r(4, 18, 21, 2, '#a8602a').r(13, 2, 3, 6, '#d8a83a');
      b.r(25, 21, 12, 10, '#a8703f').r(25, 21, 12, 1, '#d7a468').r(25, 25, 12, 1, '#7a4c2c').r(28, 21, 1, 10, '#7a4c2c').r(33, 21, 1, 10, '#7a4c2c');
      for (const [x, y] of [[27, 19], [31, 18], [35, 19], [29, 16], [33, 15]]) b.ell(x, y, 2.4, 2.1, '#f08a2e').p(x - 1, y - 1, '#ffc470').p(x, y - 2, '#5f8a3a');
      return out(b);
    },
    /** 冬天：戴草帽、围红围巾的雪人。 */
    snow: () => {
      const b = Px.brush(28, 38);
      b.ell(14, 29, 11, 8.6, '#e6eef8').ell(12.6, 27, 8.6, 6.6, '#ffffff').ell(14, 15, 7.6, 7, '#e6eef8').ell(13, 14, 6, 5.6, '#ffffff');
      b.ell(14, 8.4, 10, 2.4, '#d8a83a').ell(14, 6, 5.4, 3.8, '#f0c85a').r(9, 7, 11, 1, RED);
      b.p(11, 14, PAL.line).p(11, 15, PAL.line).p(17, 14, PAL.line).p(17, 15, PAL.line).r(13, 16, 6, 2, '#f08a3a').r(12, 19, 5, 1, '#8a8496');
      b.r(7, 20, 14, 3, RED).r(7, 20, 14, 1, '#ff8a6a').r(18, 22, 3, 8, RED).r(18, 29, 3, 1, GOLD).p(13, 26, PAL.line).p(13, 30, PAL.line);
      b.line(4, 26, 0, 18, WOODD).line(1, 21, 0, 23, WOODD).line(23, 26, 27, 18, WOODD).line(26, 21, 27, 23, WOODD);
      return out(b);
    },
    /** 春天：一车花。 */
    spring: () => {
      const b = Px.brush(38, 32);
      b.r(6, 17, 25, 8, WOOD).r(6, 17, 25, 1, WOODL).r(6, 21, 25, 1, WOODD).line(31, 19, 37, 15, WOODD).line(31, 20, 37, 16, WOOD);
      b.ell(12, 27, 4.4, 4.4, WOODD).ell(12, 27, 2.8, 2.8, WOODL).r(11, 23, 2, 8, WOODD).r(8, 26, 8, 2, WOODD).r(27, 25, 2, 6, WOODD);
      b.ell(18, 13, 13, 6, '#5fae4a').ell(16, 11, 9, 4, '#8fd46a');
      for (const [x, y, col] of [[7, 13, '#ff8ab0'], [12, 9, '#ffffff'], [17, 7, '#ffd342'], [22, 9, '#ff8ab0'], [27, 12, '#b088f0'], [14, 14, '#ff6a6a'], [20, 13, '#ffffff'], [25, 16, '#ffd342'], [10, 16, '#b088f0']])
        b.ell(x, y, 2.4, 2.2, col).p(x, y, col === '#ffd342' ? '#e8902e' : '#ffd342').p(x - 1, y - 1, C.lit(col, 0.5));
      return out(b);
    },
    /** 夏天：一缸荷花。 */
    summer: () => {
      const b = Px.brush(36, 38);
      b.line(12, 24, 9, 12, '#3f8544').line(24, 24, 27, 9, '#3f8544').line(18, 24, 18, 6, '#3f8544');
      b.ell(8, 12, 7.4, 4, '#4f9a5a').ell(7, 11, 5, 2.4, '#8fd894').ell(28, 14, 7, 3.8, '#4f9a5a').ell(27, 13, 4.6, 2.2, '#8fd894');
      b.ell(18, 6, 3, 5, '#ff9ac0').ell(14, 7, 3, 3.6, '#ffb8d4').ell(22, 7, 3, 3.6, '#ffb8d4').ell(18, 7, 1.6, 2.4, '#ffe0ec').p(18, 6, '#ffd342').ell(27, 6, 2, 3.4, '#ff9ac0');
      b.ell(18, 27, 13, 9, '#4f7f9c').ell(18, 34, 10, 3, '#3a6480').r(5, 23, 26, 4, '#4f7f9c').ell(18, 23, 13.4, 3.4, '#8fbdd2').ell(18, 23.2, 11.4, 2.4, '#2f6a8a').ell(14, 23, 3, 1, '#6fbf72').ell(23, 23.6, 2.6, 0.9, '#6fbf72');
      b.r(8, 28, 2, 5, '#7fb0c8').line(13, 31, 23, 31, '#8fbdd2');
      return out(b);
    },
  };
  A.season = (look) => memo('season:' + look, SEASON[look]);

  /** 漂在水上的荷叶。 */
  A.pad = (i) => memo('pad:' + i % 2, () => {
    const b = Px.brush(16, 12);
    b.ell(8, 7.5, 7.6, 3.8, '#3f8544').ell(7.6, 7, 6.4, 2.8, '#6fbf72').line(8, 7, 2, 6, '#4f9a5a').line(8, 7, 5, 10, '#4f9a5a').line(8, 7, 11, 5, '#4f9a5a').line(8, 7, 14, 7, '#4f9a5a').clear(9, 8, 3, 1).clear(10, 9, 3, 2);
    b.p(5, 5, '#d8f4ee').p(6, 5, '#d8f4ee');
    if (i % 2) b.ell(10, 3, 1.8, 2.8, '#ff9ac0').ell(12, 4, 1.6, 2, '#ffb8d4').p(10, 1, '#ffe0ec');
    return out(b);
  });

  A.gallery = () => Object.keys(CLOTH).map((id) => [G.FESTS[id].name + '台子', A.stall(id, true)])
    .concat([['前一天', A.stall('moon', false)]])
    .concat(Object.keys(PIECE).map((id) => [G.FESTS[id].name, A.piece(id, 0)]))
    .concat([['秋', A.season('autumn')], ['冬', A.season('snow')], ['春', A.season('spring')], ['夏', A.season('summer')], ['门联', A.couplet(0)], ['横批', A.banner()], ['艾草', A.herbs()], ['龙舟', A.dragonBoat(0)], ['荷叶', A.pad(0)], ['荷叶', A.pad(1)]])
    .concat(Object.keys(ORN).map((k) => [k, A.orn(k)]));
})(globalThis.G = globalThis.G || {});
