// 厢房里那八件家具的画：正面、侧面、背面，和坐着躺着的人。规则在 places/furnmore.js；开局以后才下来，没到以前盖着一块布。
// 写法同 art/decor.js（正面）和 art/furnside.js（侧面、背面）；底边贴着占的那几格的下沿。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, A = G.DecorArt, S = G.Sprites;
  const { lit, dim } = G.Color, { out } = Px;
  const { legs, bloom, steam, face, deck, panel, grain } = A.kit, { WOODL, HI, GOLD, RED, BAM, BAMD, ROSE, ROSEL, ROSED } = A.kit.LIT;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, FIRE = PAL.fire, INK = '#3a3648', PAPER = '#fffdf4';
  const FRONT = {}, V = {}, VARY = {};
  const live = (o, secs) => o.t < secs;

  /** 青瓷茶壶，肚子正中在 (x, y)。 */
  const pot = (b, x, y) => b.r(x - 3, y - 2, 6, 5, '#4aa3a0').r(x - 2, y + 3, 4, 1, '#2f7674').r(x - 3, y - 2, 2, 3, '#8fd8d0').r(x - 2, y - 3, 4, 1, '#2f7674').p(x, y - 4, '#8fd8d0').r(x + 3, y - 1, 2, 1, '#4aa3a0').p(x + 5, y - 2, '#4aa3a0').r(x - 5, y - 1, 2, 1, '#2f7674').p(x - 5, y, '#2f7674').r(x - 5, y + 1, 2, 1, '#2f7674');

  // ---------- 樟木箱 ----------
  const CAM = '#b06a3e', CAML = '#d0915c', CAMD = '#74402a', SHINY = '#ffe9a0';
  FRONT.camphor = [30, 22, (b) => {
    b.r(2, 20, 4, 2, CAMD).r(24, 20, 4, 2, CAMD);
    b.r(0, 0, 30, 8, CAML).r(0, 0, 30, 1, lit(CAML, 0.5)).r(9, 3, 7, 1, dim(CAML, 0.14)).r(12, 5, 9, 1, dim(CAML, 0.14));
    b.r(0, 7, 30, 4, CAM).r(0, 7, 30, 1, lit(CAM, 0.3)).r(0, 10, 30, 1, CAMD); face(b, 0, 11, 30, 9, CAM); b.r(0, 19, 30, 1, CAMD);
    for (const x of [5, 23]) { b.r(x, 0, 2, 20, CAMD).r(x, 0, 1, 20, lit(CAMD, 0.22)); for (const y of [2, 8, 13, 17]) b.p(x, y, GOLD); }
    for (const x of [0, 28]) b.r(x, 7, 2, 2, GOLD).r(x, 18, 2, 2, GOLD);
    b.r(18, 10, 4, 3, '#6fa8c0').r(18, 10, 4, 1, '#a8d4e4').r(19, 13, 2, 1, '#6fa8c0');                                                    // 盖子底下夹着一角蓝布
    b.ell(15, 11.6, 3.2, 3.2, GOLD).ell(14.4, 10.8, 1.8, 1.5, SHINY).r(14, 12, 2, 4, '#c8922e').r(14, 15, 2, 1, '#8a5a1c');                  // 铜锁
  }];
  V.camphor = {
    l: [14, 38, (b) => {
      b.r(2, 36, 3, 2, CAMD).r(10, 36, 3, 2, CAMD); face(b, 1, 25, 13, 11, CAM); b.r(1, 35, 13, 1, CAMD);
      deck(b, 0, 0, 14, 22, CAML); grain(b, 4, 7, 9, CAML); grain(b, 10, 9, 6, CAML); b.r(0, 21, 14, 4, CAM).r(0, 21, 14, 1, lit(CAM, 0.3)).r(0, 24, 14, 1, CAMD);
      for (const y of [3, 16]) b.r(0, y, 14, 2, CAMD).r(0, y, 14, 1, lit(CAMD, 0.22)).p(3, y, GOLD).p(10, y, GOLD);
      b.r(5, 28, 5, 1, GOLD).r(5, 28, 1, 3, GOLD).r(9, 28, 1, 3, GOLD).r(5, 31, 5, 1, '#c8922e'); b.r(1, 25, 1, 10, GOLD).r(0, 9, 1, 4, GOLD).r(0, 12, 1, 3, '#c8922e');      // 提手；锁在左手那面，露着一点
    }],
    b: [30, 22, (b) => {
      b.r(2, 20, 4, 2, CAMD).r(24, 20, 4, 2, CAMD);
      b.r(0, 0, 30, 8, CAML).r(0, 0, 30, 1, lit(CAML, 0.5)).r(9, 4, 9, 1, dim(CAML, 0.14)); b.r(0, 7, 30, 4, CAM).r(0, 7, 30, 1, lit(CAM, 0.3)).r(0, 10, 30, 1, CAMD); face(b, 0, 11, 30, 9, CAM); b.r(0, 19, 30, 1, CAMD);
      for (const x of [5, 23]) { b.r(x, 0, 2, 20, CAMD).r(x, 0, 1, 20, lit(CAMD, 0.22)); b.r(x - 1, 8, 4, 5, GOLD).r(x - 1, 8, 4, 1, SHINY).r(x - 1, 10, 4, 1, '#8a5a1c'); }      // 后头是两副合页
      for (const x of [0, 28]) b.r(x, 18, 2, 2, GOLD); b.r(11, 15, 8, 1, dim(CAM, 0.2));
    }],
  };

  // ---------- 衣架 ----------
  const ROBE = '#c2506a', ROBEL = '#e8889a', ROBED = '#8a3048', INNER = '#fff3e0';
  const rack = (b) => {
    for (const x of [4, 24]) b.r(x - 3, 41, 8, 3, ROSED).r(x - 3, 41, 8, 1, ROSE).r(x, 4, 2, 38, ROSE).r(x, 4, 1, 38, ROSEL).r(x - 1, 38, 4, 3, ROSED);
    b.r(4, 35, 22, 2, ROSE).r(4, 35, 22, 1, ROSEL).r(0, 5, 30, 2, ROSE).r(0, 5, 30, 1, ROSEL).r(0, 3, 2, 3, ROSE).r(28, 3, 2, 3, ROSE).p(0, 2, GOLD).p(29, 2, GOLD);
  };
  const robe = (b) => {
    b.r(3, 6, 24, 9, ROBE).r(3, 6, 24, 1, ROBEL).r(3, 13, 5, 3, INNER).r(22, 13, 5, 3, INNER).r(3, 15, 5, 1, dim(INNER, 0.2)).r(22, 15, 5, 1, dim(INNER, 0.2)).r(8, 9, 1, 7, ROBED).r(21, 9, 1, 7, ROBED);
    b.r(9, 7, 12, 14, ROBE).r(8, 19, 14, 13, ROBE).r(8, 19, 1, 13, ROBEL).r(21, 20, 1, 12, ROBED).r(12, 21, 1, 10, ROBED).r(17, 21, 1, 10, ROBED).r(8, 31, 14, 1, INNER);
    bloom(b, 10, 27, '#ffd0c8'); bloom(b, 19, 24, '#ffd0c8'); bloom(b, 15, 29, '#ffd0c8'); bloom(b, 5, 10, '#ffd0c8'); bloom(b, 24, 10, '#ffd0c8');
  };
  FRONT.coatrack = [30, 44, (b) => {
    rack(b); robe(b);
    b.r(13, 5, 4, 4, ROBED); for (let i = 0; i < 10; i++) b.p(12 + (i >> 1), 6 + i, INNER).p(17 - (i >> 1), 6 + i, INNER); b.r(9, 17, 12, 3, GOLD).r(9, 17, 12, 1, SHINY).r(14, 20, 2, 5, GOLD).r(15, 20, 1, 6, '#c8922e').r(13, 5, 4, 1, ROSEL);
    b.ell(27, 3, 3, 1.6, '#c8a450').ell(27, 2, 1.8, 1.6, '#e8cc80');                                                                          // 杆头上扣着顶小草帽
  }];
  V.coatrack = {
    l: [14, 60, (b) => {
      b.r(5, 1, 3, 41, ROSED).r(1, 56, 12, 3, ROSED).r(1, 56, 12, 1, ROSE).r(3, 53, 8, 3, ROSED).r(6, 18, 2, 38, ROSE).r(6, 18, 1, 38, ROSEL);
      b.r(2, 5, 11, 38, ROBE).r(2, 5, 1, 38, ROBEL).r(8, 5, 5, 38, dim(ROBE, 0.2)).r(12, 5, 1, 38, ROBED).r(2, 42, 11, 2, INNER).r(7, 32, 1, 10, ROBED).r(4, 34, 1, 8, dim(ROBE, 0.2)); bloom(b, 4, 38, '#ffd0c8'); bloom(b, 10, 36, '#ffd0c8'); bloom(b, 10, 9, '#ffd0c8');
      b.r(5, 2, 4, 18, ROSE).r(5, 2, 1, 18, ROSEL).r(5, 1, 4, 2, GOLD).r(5, 18, 4, 3, GOLD).r(5, 18, 4, 1, SHINY);                              // 横杆朝里伸着
      b.r(4, 19, 7, 11, ROBE).r(4, 19, 1, 11, ROBEL).r(10, 19, 1, 11, ROBED).r(4, 27, 7, 3, INNER).r(4, 29, 7, 1, dim(INNER, 0.24)); bloom(b, 7, 23, '#ffd0c8'); b.r(2, 24, 1, 5, GOLD);              // 近处垂着一只袖子
    }],
    b: [30, 44, (b) => {
      rack(b); robe(b); b.r(9, 17, 12, 3, GOLD).r(9, 17, 12, 1, SHINY);
      b.ell(14, 12, 3.6, 2.2, SHINY).r(17, 10, 2, 1, SHINY).r(17, 13, 2, 1, SHINY).p(18, 9, SHINY).p(18, 14, SHINY).p(12, 11, ROBED).r(13, 5, 4, 1, ROSEL);      // 背后绣着一条鱼
      b.ell(3, 3, 3, 1.6, '#c8a450').ell(3, 2, 1.8, 1.6, '#e8cc80');
    }],
  };

  // ---------- 鱼竿架 ----------
  /** 一根竿：底下粗，梢上细，线收着，浮漂别在竿上。 */
  const rod = (b, x, y, top, lean, col, float) => {
    b.line(x, y, x + lean, top, col).line(x + 1, y, x + 1 + lean * 0.6, (y + top) / 2, col).r(x, y - 9, 2, 9, '#5e3a28').r(x, y - 9, 1, 9, '#8a5a40').r(x, y - 10, 2, 1, GOLD);
    b.r(x + 2, y - 8, 2, 3, '#8a8a92').p(x + 2, y - 8, '#d8d8de');
    if (float) b.r(x, float, 2, 2, RED).r(x, float + 2, 2, 2, '#ffffff');
  };
  const creel = (b, x, y) => { b.ell(x, y, 5, 5, '#a87a3c').ell(x - 0.6, y - 0.4, 4, 4.2, '#d0a058').ell(x, y - 4, 3.4, 1.4, '#6b4a24'); for (const d of [-2, 1]) b.r(x - 4, y + d, 8, 1, '#a87a3c'); for (const d of [-2, 1]) b.r(x + d, y - 2, 1, 6, '#a87a3c'); b.r(x - 5, y - 5, 1, 5, '#8a5a40'); };
  FRONT.rodrack = [30, 44, (b) => {
    b.r(1, 41, 4, 3, WOODD).r(25, 41, 4, 3, WOODD).r(1, 14, 2, 24, WOOD).r(27, 14, 2, 24, WOODD).r(1, 14, 1, 24, WOODL);
    b.r(0, 33, 30, 4, WOODL).r(0, 33, 30, 1, HI);
    rod(b, 5, 36, 1, 1, BAM, 21); rod(b, 12, 36, 4, 0, '#c86a4a', 0); rod(b, 20, 36, 0, -2, '#7a9a5a', 20);
    b.r(0, 16, 30, 3, WOODL).r(0, 16, 30, 1, HI).r(0, 18, 30, 1, WOODD); for (const x of [6, 13, 20]) b.r(x - 1, 17, 1, 3, WOODD).r(x + 2, 17, 1, 3, WOODD);
    b.r(0, 36, 30, 6, WOOD).r(0, 36, 30, 1, lit(WOOD, 0.3)).r(0, 41, 30, 1, WOODD); creel(b, 24, 38);
  }];
  V.rodrack = {
    l: [14, 60, (b) => {
      b.r(10, 12, 2, 26, WOODD); deck(b, 1, 30, 12, 18, WOODL); face(b, 1, 48, 12, 9, WOOD); b.r(1, 56, 12, 1, WOODD).r(2, 57, 3, 3, WOODD).r(9, 57, 3, 3, WOODD);
      b.r(10, 12, 3, 17, WOODL).r(10, 12, 1, 17, HI).r(10, 28, 3, 2, WOODD).r(10, 30, 2, 18, WOOD).r(10, 30, 1, 18, WOODL);      // 横档在里手，朝里伸着；近处一根立柱
      for (const [y, top, col] of [[35, 0, BAM], [40, 7, '#c86a4a'], [45, 13, '#7a9a5a']]) b.line(4, y, 10, top, col).line(5, y, 10, top + 9, col).r(3, y - 8, 2, 8, '#5e3a28').r(3, y - 8, 1, 8, '#8a5a40').r(3, y - 9, 2, 1, GOLD).r(1, y - 6, 2, 3, '#8a8a92').p(1, y - 6, '#d8d8de');
      creel(b, 8, 53);
    }],
    b: [30, 44, (b) => {
      b.r(1, 41, 4, 3, WOODD).r(25, 41, 4, 3, WOODD); rod(b, 8, 36, 0, 2, '#7a9a5a', 0); rod(b, 16, 36, 4, 0, '#c86a4a', 0); rod(b, 23, 36, 1, -1, BAM, 0);
      b.r(1, 12, 2, 28, WOOD).r(27, 12, 2, 28, WOODD).r(1, 12, 1, 28, WOODL); for (const y of [16, 33]) b.r(0, y, 30, 4, WOODL).r(0, y, 30, 1, HI).r(0, y + 3, 30, 1, WOODD).p(2, y + 1, WOODD).p(27, y + 1, WOODD); b.r(0, 37, 30, 5, WOOD).r(0, 41, 30, 1, WOODD);
      b.ell(15, 25, 6, 6.4, WOODD); for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (Math.hypot(x - 5, y - 5.4) < 5) b.p(10 + x, 20 + y, (x + y) % 3 === 0 || (x - y + 9) % 3 === 0 ? '#e8e0cc' : '#a88a5c'); b.r(14, 31, 2, 8, WOOD);      // 背面挂着抄网
    }],
  };

  // ---------- 书案 ----------
  const brushes = (b, x, y) => { b.r(x, y, 9, 1, ROSED).r(x, y, 1, 10, ROSED).r(x + 8, y, 1, 10, ROSED).r(x - 1, y + 9, 11, 1, ROSED); for (const [i, c] of [[2, BAM], [4, '#c86a4a'], [6, BAM]]) b.r(x + i, y + 1, 1, 4, c).r(x + i, y + 5, 1, 2, '#fff6e6').p(x + i, y + 7, INK); };
  const stack = (b, x, y) => b.r(x, y + 4, 7, 2, '#d8604a').r(x, y + 4, 7, 1, '#f08a6a').r(x + 1, y + 2, 6, 2, '#5a86c8').r(x + 1, y + 2, 6, 1, '#9ab8e8').r(x, y, 6, 2, '#4aa3a0').r(x, y, 6, 1, '#8fd8d0');
  FRONT.desk = [30, 30, (b, f) => {
    legs(b, 1, 29, 22, 8, ROSED); b.r(0, 8, 30, 8, ROSEL).r(0, 8, 30, 1, lit(ROSEL, 0.5)).r(0, 15, 30, 7, ROSE).r(0, 15, 30, 1, dim(ROSE, 0.1)).r(0, 21, 30, 1, ROSED);
    for (const x of [2, 16]) b.r(x, 16, 12, 5, ROSED).r(x + 1, 17, 10, 3, '#a85a42').r(x + 1, 17, 10, 1, '#c07858').r(x + 5, 18, 2, 1, GOLD);
    b.r(10, 9, 10, 6, PAPER).r(10, 14, 10, 1, '#d8cfb4').r(12, 10, 1, 3, INK).r(11, 11, 3, 1, INK).r(15, 10, 3, 1, INK).r(16, 10, 1, 4, INK).r(15, 12, 3, 1, INK);
    brushes(b, 1, 0); b.r(20, 11, 4, 3, INK).r(21, 11, 2, 1, '#7a7a96'); stack(b, 23, 4);
    if (f) b.line(13 + f * 2, 11, 17 + f * 2, 3, BAMD).line(14 + f * 2, 11, 18 + f * 2, 3, BAM).r(13 + f * 2, 10, 2, 2, '#fff6e6').p(13 + f * 2, 12, INK);
  }, (o, t) => (live(o, 2.4) ? 1 + Math.floor(t * 5) % 2 : 0)];
  V.desk = {
    l: [14, 46, (b, f) => {
      legs(b, 1, 13, 37, 9, ROSED); deck(b, 0, 8, 14, 23, ROSEL); grain(b, 11, 12, 14, ROSEL); face(b, 1, 30, 12, 8, ROSE); b.r(1, 37, 12, 1, ROSED).r(0, 31, 2, 6, ROSED).p(0, 33, GOLD).p(0, 34, GOLD);
      b.r(2, 13, 7, 10, PAPER).r(2, 22, 7, 1, '#d8cfb4').r(4, 15, 3, 1, INK).r(5, 14, 1, 4, INK).r(3, 19, 1, 3, INK).r(5, 19, 2, 1, INK).r(6, 19, 1, 3, INK);
      b.r(2, 25, 3, 4, INK).r(2, 25, 2, 2, '#7a7a96'); stack(b, 6, 2); b.r(11, 13, 1, 12, ROSED).r(11, 13, 1, 1, ROSE); for (const [y, c] of [[16, BAM], [19, '#c86a4a'], [22, BAM]]) b.r(10, y, 1, 3, c).p(10, y + 3, '#fff6e6').p(10, y + 4, INK); b.r(10, 25, 3, 1, ROSED);
      if (f) b.line(5, 17 + f * 2, 9, 9 + f * 2, BAMD).line(6, 17 + f * 2, 10, 9 + f * 2, BAM).r(4, 17 + f * 2, 2, 1, '#fff6e6').p(4, 18 + f * 2, INK);
    }],
    b: [30, 30, (b, f) => {
      legs(b, 1, 29, 22, 8, ROSED); b.r(0, 8, 30, 8, ROSEL).r(0, 8, 30, 1, lit(ROSEL, 0.5)); face(b, 0, 15, 30, 10, ROSE); b.r(0, 24, 30, 1, ROSED); panel(b, 3, 17, 24, 5, ROSE).r(12, 19, 6, 1, ROSEL);
      b.r(10, 9, 10, 5, PAPER).r(10, 13, 10, 1, '#d8cfb4').r(12, 11, 1, 2, INK).r(14, 10, 4, 1, INK).r(15, 10, 1, 3, INK); b.r(6, 11, 4, 3, INK).r(7, 11, 2, 1, '#7a7a96'); stack(b, 0, 4); brushes(b, 20, 2);
      if (f) b.line(16 - f * 2, 11, 12 - f * 2, 3, BAMD).line(17 - f * 2, 11, 13 - f * 2, 3, BAM).p(16 - f * 2, 12, INK);
    }],
  };

  // ---------- 八仙桌：一张桌、一把椅、三条凳。椅子是主位，桌子转到哪边，它就在哪边 ----------
  /** 横着的一条凳，凳面左上角在 (x, y)。 */
  const longBench = (b, x, y) => { b.r(x + 2, y + 4, 2, 7, WOODD).r(x + 18, y + 4, 2, 7, WOODD).r(x, y, 22, 4, WOODL).r(x, y, 22, 1, HI).r(x, y + 4, 22, 1, WOODD).r(x + 5, y + 2, 7, 1, dim(WOODL, 0.16)); };
  /** 竖着的一条凳。 */
  const deepBench = (b, x, y) => { b.r(x + 1, y + 18, 2, 6, WOODD).r(x + 5, y + 18, 1, 6, WOODD); deck(b, x, y, 7, 17, WOODL); b.r(x, y + 17, 7, 2, WOOD).r(x, y + 18, 7, 1, WOODD); grain(b, x + 3, y + 3, 8, WOODL); };
  /** 有靠背的那把椅子：正冲着人、背对着人、冲着左边。 */
  const CHAIR = {
    f: (b, x, y) => { b.r(x, y, 2, 24, ROSE).r(x + 12, y, 2, 24, ROSED).r(x, y, 1, 24, ROSEL).r(x - 1, y, 16, 3, ROSE).r(x - 1, y, 16, 1, ROSEL).p(x - 1, y, GOLD).p(x + 14, y, GOLD).r(x + 5, y + 3, 4, 10, ROSE).r(x + 5, y + 3, 1, 10, ROSEL).r(x + 6, y + 6, 2, 3, GOLD).r(x, y + 13, 14, 5, '#c8506a').r(x, y + 13, 14, 1, '#f08a98'); },
    b: (b, x, y) => { b.r(x, y + 8, 2, 16, ROSE).r(x + 12, y + 8, 2, 16, ROSED).r(x, y + 12, 14, 5, ROSE).r(x, y + 16, 14, 1, ROSED); CHAIR.back(b, x, y); },
    back: (b, x, y) => { b.r(x, y, 2, 14, ROSE).r(x, y, 1, 14, ROSEL).r(x + 12, y, 2, 14, ROSED).r(x - 1, y, 16, 3, ROSEL).r(x - 1, y, 16, 1, lit(ROSEL, 0.4)).p(x - 1, y, GOLD).p(x + 14, y, GOLD).r(x + 5, y + 3, 4, 11, ROSE).r(x + 5, y + 3, 1, 11, ROSEL); },
    l: (b, x, y) => { b.r(x, y + 20, 2, 7, ROSED).r(x + 7, y + 20, 2, 7, ROSED).r(x, y + 9, 8, 11, '#c8506a').r(x, y + 9, 8, 1, '#f08a98').r(x, y + 9, 1, 11, '#e8788a').r(x, y + 19, 9, 2, ROSE); b.r(x + 6, y - 5, 3, 20, ROSE).r(x + 6, y - 5, 1, 20, ROSEL).r(x + 6, y + 13, 3, 8, ROSED).r(x + 6, y - 6, 3, 2, GOLD); },
  };
  /** 桌子和上头的茶水碗筷。 */
  const feast = (b) => {
    b.r(9, 40, 3, 14, WOODD).r(34, 40, 3, 14, WOODD).r(9, 40, 1, 14, WOOD).r(34, 40, 1, 14, WOOD);
    b.r(7, 17, 32, 20, WOODL).r(7, 17, 32, 1, HI).r(7, 17, 1, 20, HI).r(38, 17, 1, 20, WOOD).r(7, 37, 32, 5, WOOD).r(7, 37, 32, 1, lit(WOOD, 0.24)).r(7, 41, 32, 1, WOODD).r(10, 39, 26, 1, WOODD);
    for (const [x, y, w] of [[10, 21, 9], [25, 24, 11], [12, 33, 12]]) b.r(x, y, w, 1, dim(WOODL, 0.13));
    b.ell(23, 28, 6.4, 4.6, dim(WOODL, 0.2)); pot(b, 23, 27);
    for (const [x, y] of [[20, 18], [10, 26], [32, 26], [20, 33]]) b.r(x, y, 6, 2, '#f4f8ff').r(x + 1, y + 2, 4, 1, '#c4d2e6').r(x + 1, y, 4, 1, '#e8b060').p(x, y + 1, '#5a86c8').p(x + 5, y + 1, '#5a86c8').p(x + 2, y + 1, '#5a86c8');
  };
  /** at：椅子在哪一边（f 靠里、b 靠外、l 在右手边冲着左）。 */
  const eight = (at) => (b) => {
    if (at === 'f') CHAIR.f(b, 16, 0); else longBench(b, 12, 11);
    deepBench(b, 0, 20); if (at === 'l') CHAIR.l(b, 37, 18); else deepBench(b, 39, 20);
    feast(b);
    if (at === 'l') CHAIR.l(b, 37, 18);
    if (at === 'b') CHAIR.b(b, 16, 35); else longBench(b, 12, 47);
  };
  FRONT.eight_table = [46, 60, eight('f')];
  V.eight_table = {
    l: [46, 60, eight('l')], b: [46, 60, eight('b')],
    sit: { f: [0, 36, 43], l: [17, 21], b: [0, 8, [46, 26, (b) => CHAIR.back(b, 16, 1)]] },
  };

  // ---------- 皮影台 ----------
  const RD = '#a8323c', RDL = '#d8605a', RDD = '#6e1e2c', DARK = '#6a2e26';
  /** 幕布上的影子：左边打鱼的，右边那条大鱼；k 是演到第几下。 */
  function shadows(b, x, y, k) {
    const up = [0, -3, -5, -2][k], pull = [0, 1, 1, 0][k];
    b.r(x + 1, y + 14, 9, 2, DARK).r(x, y + 13, 1, 1, DARK).r(x + 10, y + 13, 1, 1, DARK);                                                       // 小船
    b.r(x + 3, y + 8, 3, 6, DARK).r(x + 3, y + 5, 3, 3, DARK).r(x + 1, y + 5, 7, 1, DARK).r(x + 3, y + 4, 3, 1, DARK).line(x + 6, y + 9, x + 11, y + 4 - pull, DARK).line(x + 11, y + 4 - pull, x + 15, y + 8 + up, DARK);
    b.ell(x + 16.5, y + 10 + up, 3.4, 2.2, DARK).r(x + 19, y + 8 + up, 2, 1, DARK).r(x + 19, y + 11 + up, 2, 1, DARK).p(x + 20, y + 7 + up, DARK).p(x + 20, y + 12 + up, DARK).p(x + 15, y + 9 + up, '#fff6d8');
    for (let i = 0; i < 22; i += 4) b.r(x + i + (k % 2) * 2, y + 16, 2, 1, DARK);
  }
  const screen = (b, x, y, w, h, on) => { b.r(x, y, w, h, on ? '#ffdf94' : '#cbb894'); if (on) b.ell(x + w / 2, y + h / 2 + 1, w * 0.4, h * 0.42, '#fff2c4'); };
  const skirt = (b, x, y, w, h) => { b.r(x, y, w, h, RD).r(x, y, w, 1, GOLD).r(x, y + h - 2, w, 1, GOLD).r(x, y + h - 1, w, 1, RDD); for (let i = 3; i < w; i += 5) b.r(x + i, y + 1, 1, h - 3, RDD).r(x + i + 1, y + 1, 1, h - 3, RDL); };
  const valance = (b, x, y, w) => { b.r(x, y, w, 6, RD).r(x, y, w, 1, RDL).r(x, y + 5, w, 1, GOLD); for (let i = 0; i < w; i += 6) b.r(x + i, y + 6, 5, 2, RD).r(x + i + 1, y + 8, 3, 1, RD).p(x + i + 2, y + 9, GOLD); };
  const show = (o, t) => (o.put.off ? 0 : 1 + Math.floor(t * 2.6) % 4);
  FRONT.puppet = [30, 46, (b, f) => {
    b.r(0, 3, 30, 41, RDD).r(0, 3, 2, 41, RD).r(28, 3, 2, 41, RD); screen(b, 3, 9, 24, 20, f); if (f) shadows(b, 4, 11, f - 1); else b.r(6, 25, 9, 2, dim('#cbb894', 0.3)).ell(21, 26, 3.4, 1.6, dim('#cbb894', 0.3));
    b.r(2, 28, 26, 2, WOODL).r(2, 28, 26, 1, HI); skirt(b, 0, 30, 30, 14); valance(b, 0, 0, 30); b.r(1, 44, 4, 2, WOODD).r(25, 44, 4, 2, WOODD);
    b.r(12, 33, 6, 6, GOLD).r(13, 34, 4, 4, RD).r(14, 34, 2, 4, SHINY).r(13, 35, 4, 1, SHINY);
  }, show];
  V.puppet = {
    l: [14, 62, (b, f) => {
      deck(b, 0, 0, 14, 18, RD); b.r(0, 0, 14, 1, RDL).r(3, 3, 8, 12, RDD).r(4, 4, 6, 10, RD).ell(7, 9, 2, 3, GOLD); b.r(0, 17, 14, 6, RD).r(0, 22, 14, 1, GOLD); for (const x of [0, 5, 10]) b.r(x, 23, 4, 2, RD).p(x + 1, 25, GOLD).p(x + 2, 25, GOLD);
      face(b, 2, 25, 12, 34, RDD); for (let x = 4; x < 13; x += 3) b.r(x, 26, 1, 32, RD); b.r(2, 44, 12, 1, GOLD).r(2, 57, 12, 1, GOLD).r(2, 59, 3, 3, WOODD).r(10, 59, 3, 3, WOODD);
      b.r(0, 25, 2, 18, f ? '#ffdf94' : '#cbb894').r(0, 43, 3, 2, WOODL).r(0, 45, 2, 13, RD); if (f) b.r(0, 28 + (f % 3), 1, 5, DARK).r(0, 36, 1, 3, DARK);                                         // 幕在左手那面，只看见一道亮边
    }],
    b: [30, 46, (b, f) => {
      b.r(0, 3, 30, 41, RDD).r(2, 8, 26, 21, f ? '#8a5a34' : '#4a2c26'); if (f) b.ell(15, 18, 11, 9, '#c88a48').ell(15, 18, 7, 6, '#f0bc68');
      b.r(3, 11, 24, 1, WOODL); for (const [x, c] of [[6, '#5a86c8'], [11, RDL], [20, '#6fb55a'], [25, GOLD]]) b.r(x - 1, 12, 3, 5, c).r(x - 1, 12, 3, 1, lit(c, 0.4)).p(x, 11, INK).r(x, 17, 1, 5, WOODL).p(x - 1, 17, INK);              // 后头挂着一排皮影，连着小棍
      b.r(13, 24, 5, 3, PAL.iron).r(14, 20, 3, 4, f ? '#ffe9a0' : '#6a5a5a'); if (f) b.p(15, 19, '#fff8dc').p(15, 21, '#ffb04a').p(15, 18 - (f % 2), '#ffd87a');
      b.r(0, 3, 2, 41, RD).r(28, 3, 2, 41, RD).r(2, 28, 26, 2, WOODL).r(2, 28, 26, 1, HI); skirt(b, 0, 30, 30, 14); valance(b, 0, 0, 30); b.r(1, 44, 4, 2, WOODD).r(25, 44, 4, 2, WOODD);
    }],
  };

  // ---------- 暖炕 ----------
  const MUD = '#c49a78', BR = '#a86a50', MAT = '#e6d29a', Q1 = '#d8505a', Q2 = '#5a86c8', Q3 = '#f0b84a';
  const bricks = (b, x, y, w, h) => { b.r(x, y, w, h, MUD); for (let j = 0, k = 0; j < h; j += 4, k++) for (let i = k % 2 ? -4 : 0; i < w; i += 8) { const a = Math.max(0, i), q = Math.min(w, i + 7) - a; if (q > 0) b.r(x + a, y + j, q, Math.min(3, h - j), BR).r(x + a, y + j, q, 1, lit(BR, 0.24)); } };
  const mat = (b, x, y, w, h) => { b.r(x, y, w, h, MAT).r(x, y, w, 1, lit(MAT, 0.5)); for (let j = 2; j < h; j += 3) for (let i = (j % 2) * 3; i < w; i += 6) b.r(x + i, y + j, Math.min(3, w - i), 1, dim(MAT, 0.12)); };
  const mouth = (b, x, y, f) => { b.ell(x + 4.5, y + 3, 5.5, 4, '#7a4a3c').r(x - 1, y + 3, 11, 8, '#7a4a3c').ell(x + 4.5, y + 3.6, 4, 3, '#2a1c24').r(x + 1, y + 3, 8, 8, '#2a1c24').r(x + 1, y + 7, 7, 4, FIRE[3]).r(x + 2, y + 6 - (f % 2), 5, 4, FIRE[2]).r(x + 3 + (f % 2), y + 5, 2, 4, FIRE[1]).p(x + 4, y + 9, FIRE[0]); };
  /** 叠着的三床被：从底下往上，一床一个颜色。 */
  const quilts = (b, x, y, w) => { for (const [i, c, c2] of [[2, Q2, '#fff6e6'], [1, Q3, RED], [0, Q1, '#ffd0c8']]) { const top = y + i * 5; b.r(x, top, w, 6, c).r(x, top, w, 1, lit(c, 0.5)).r(x, top + 5, w, 1, dim(c, 0.34)); for (let k = 2; k < w - 1; k += 4) b.p(x + k, top + 2 + (k % 8 ? 1 : 0), c2); } };
  /** 炕上的小桌，壶和杯子。 */
  const lowTable = (b, x, y) => { b.r(x, y + 7, 2, 3, ROSED).r(x + 11, y + 7, 2, 3, ROSED).r(x, y, 13, 7, ROSEL).r(x, y, 13, 1, lit(ROSEL, 0.5)).r(x, y + 7, 13, 1, ROSED).r(x + 9, y + 3, 3, 2, '#f4f8ff').r(x + 9, y + 3, 3, 1, '#8a5a34'); pot(b, x + 5, y + 2); };
  const glow = (o, t) => Math.floor(t * 4) % 2;
  FRONT.kang = [46, 40, (b, f) => {
    bricks(b, 0, 24, 46, 16); b.r(0, 39, 46, 1, dim(BR, 0.4)); mouth(b, 18, 29, f); mat(b, 0, 2, 46, 20); b.r(0, 21, 46, 4, WOODL).r(0, 21, 46, 1, HI).r(0, 24, 46, 1, WOODD);
    quilts(b, 1, 0, 14); lowTable(b, 31, 6);
  }, glow, (b, f) => steam(b, 41, 6, f)];
  V.kang = {
    l: [30, 56, (b, f) => {
      bricks(b, 0, 41, 30, 15); b.r(0, 55, 30, 1, dim(BR, 0.4)).r(0, 41, 30, 1, WOODD); mat(b, 0, 2, 30, 39); b.r(0, 2, 4, 39, WOODL).r(0, 2, 1, 39, HI).r(3, 2, 1, 39, WOODD);
      b.r(0, 41, 2, 14, dim(BR, 0.25)).r(0, 45, 1, 8, f ? FIRE[2] : FIRE[3]); quilts(b, 8, 0, 20); lowTable(b, 11, 29); panel(b, 11, 45, 8, 7, BR);                                      // 灶口在左手那面，露着一点火光
    }, null, (b, f) => steam(b, 21, 28, f)],
    b: [46, 40, (b) => {
      bricks(b, 0, 22, 46, 18); b.r(0, 39, 46, 1, dim(BR, 0.4)); mat(b, 0, 2, 46, 19); b.r(0, 20, 46, 3, MUD).r(0, 20, 46, 1, lit(MUD, 0.4)).r(0, 22, 46, 1, dim(MUD, 0.3));
      quilts(b, 31, 0, 14); lowTable(b, 2, 6); b.r(20, 26, 6, 5, '#7a4a3c').r(21, 27, 4, 3, '#2a1c24').r(20, 25, 6, 1, lit(MUD, 0.3)).p(22, 28, '#5a4a4a');      // 后头只留一个出烟的眼
    }, (b, f) => steam(b, 12, 6, f)],
    /** 躺在炕上：头挨着被垛，盖一条花被。 */
    lie: (look, r) => {
      const deep = r % 2, b = Px.brush(deep ? 32 : 48, deep ? 58 : 42), g = b.g, head = S.char(look)[r === 2 ? 'down' : 'down'][0];
      const cover = Px.brush(deep ? 15 : 21, deep ? 17 : 13);
      cover.r(0, 1, cover.w, cover.h - 1, Q1).r(1, 0, cover.w - 2, 1, lit(Q1, 0.5)).r(0, 1, cover.w, 2, INNER).r(0, cover.h - 2, cover.w, 2, dim(Q1, 0.3)); for (let y = 5; y < cover.h - 2; y += 4) for (let x = 3 + (y % 8 ? 0 : 3); x < cover.w - 1; x += 6) bloom(cover, x, y, '#ffd0c8');
      if (deep) { g.drawImage(head, 0, 0, 16, 14, 11, 9, 16, 14); b.put(out(cover.c || cover), 10, 21); if (r === 3) return Px.flipX(b.c); return b.c; }
      const side = Px.brush(21, 13);
      for (let x = 0; x < 21; x++) { const top = Math.round(2 - 1.8 * Math.sin((x + 2) / 24 * Math.PI)); side.r(x, top, 1, 13 - top, x < 3 ? INNER : x % 7 === 5 ? dim(Q1, 0.16) : Q1).p(x, top, lit(x < 3 ? INNER : Q1, 0.5)).p(x, 12, dim(Q1, 0.34)); if (x > 4 && x % 6 === 0) bloom(side, x, 6 + (x % 12 ? 2 : 0), '#ffd0c8'); }
      g.drawImage(head, 0, 0, 16, 14, 11, 5, 16, 14); b.put(out(side), 23, 8);
      return r === 2 ? Px.flipX(b.c) : b.c;
    },
  };

  // ---------- 多宝格：九格，摆上了哪几样由 more 说 ----------
  const TOY = {
    fish: (b, x, y) => b.r(x + 3, y + 9, 6, 1, '#8a5630').r(x + 5, y + 7, 2, 2, '#8a5630').ell(x + 5, y + 5, 4, 2.6, '#c8843c').ell(x + 4.4, y + 4.4, 2.6, 1.4, '#f0b868').r(x + 9, y + 3, 1, 5, '#c8843c').p(x + 10, y + 2, '#c8843c').p(x + 10, y + 7, '#c8843c').p(x + 2, y + 4, INK),
    cat: (b, x, y) => b.ell(x + 6, y + 7.6, 3.4, 3, '#fff8ee').ell(x + 6, y + 3.6, 3, 2.6, '#fff8ee').p(x + 3, y + 1, '#fff8ee').p(x + 8, y + 1, '#fff8ee').p(x + 4, y + 3, INK).p(x + 7, y + 3, INK).p(x + 6, y + 4, '#f29aa6').r(x + 4, y + 6, 4, 1, RED).p(x + 6, y + 7, GOLD).ell(x + 8, y + 8, 1.6, 1.6, '#f0a04a'),
    medal: (b, x, y) => b.r(x + 1, y + 2, 10, 7, GOLD).r(x + 1, y + 2, 10, 1, SHINY).r(x + 2, y + 3, 8, 5, '#4a2c22').r(x + 3, y + 4, 2, 3, GOLD).r(x + 6, y + 4, 3, 1, GOLD).r(x + 7, y + 4, 1, 3, GOLD).r(x + 3, y + 9, 1, 1, ROSED).r(x + 8, y + 9, 1, 1, ROSED),
    lamp: (b, x, y) => b.r(x + 5, y, 2, 1, PAL.iron).r(x + 3, y + 1, 6, 1, PAL.iron).r(x + 3, y + 2, 6, 6, '#ffd87a').r(x + 4, y + 3, 3, 4, '#fff6d0').r(x + 3, y + 2, 1, 6, PAL.iron).r(x + 8, y + 2, 1, 6, PAL.iron).r(x + 2, y + 8, 8, 2, PAL.iron),
    sand: (b, x, y) => b.r(x + 5, y, 2, 2, '#8a5a1c').ell(x + 6, y + 4.4, 3, 3, '#d0982e').r(x + 3, y + 5, 6, 3, '#d0982e').r(x + 2, y + 8, 8, 1, '#f0c860').r(x + 4, y + 3, 1, 5, SHINY).r(x + 5, y + 9, 2, 1, '#8a5a1c'),
    snow: (b, x, y) => b.r(x + 5, y, 2, 3, WOODL).ell(x + 6, y + 4.4, 4.4, 2, '#e2634a').r(x + 2, y + 4, 8, 1, '#ffd24a').ell(x + 6, y + 6.6, 3, 1.6, '#f0dcae').r(x + 5, y + 8, 2, 2, '#8a5630'),
    maple: (b, x, y) => b.r(x + 5, y + 7, 2, 4, WOODL).ell(x + 6, y + 4, 3.8, 3.8, '#c8304a').ell(x + 6, y + 4, 2.8, 2.8, '#fff3d0').p(x + 6, y + 4, RED).p(x + 5, y + 3, RED).line(x + 2, y + 4, x + 1, y + 7, INK).line(x + 10, y + 4, x + 11, y + 7, INK).p(x + 1, y + 7, GOLD).p(x + 11, y + 7, GOLD),
    grove: (b, x, y) => { b.ell(x + 6, y + 4, 4, 4, BAMD).ell(x + 6, y + 4.4, 3, 3.4, '#4a2824').r(x + 2, y + 5, 8, 5, BAM).r(x + 2, y + 5, 8, 1, '#f0e09a').r(x + 2, y + 9, 8, 1, BAMD); for (const k of [3, 6]) b.r(x + 2 + k, y + 6, 1, 3, BAMD); b.p(x + 4, y + 4, RED).p(x + 6, y + 4, RED).p(x + 7, y + 4, '#e2634a'); },
    capital: (b, x, y) => b.ell(x + 6, y + 7, 3.4, 3, '#d8a04a').ell(x + 5.4, y + 6.2, 1.8, 1.4, '#ffe0a0').r(x + 3, y + 1, 2, 4, '#c86a4a').r(x + 5, y, 2, 5, '#e08a5a').r(x + 7, y + 1, 2, 4, '#c86a4a').p(x + 3, y + 1, INK).p(x + 5, y, INK).p(x + 7, y + 1, INK),
  };
  const CELLS = { fish: [2, 3, 13, 12], cat: [2, 18, 13, 13], sand: [2, 34, 13, 13], lamp: [17, 3, 12, 16], medal: [17, 22, 12, 11], snow: [17, 36, 12, 11], maple: [31, 3, 13, 14], grove: [31, 20, 13, 12], capital: [31, 35, 13, 12] };
  VARY.treasure = (s) => (s ? G.Decor.trove(s).filter((q) => q.has).map((q) => q.id) : Object.keys(CELLS));
  FRONT.treasure = [46, 52, (b, f, has) => {
    face(b, 0, 0, 46, 50, ROSE); b.r(0, 0, 46, 2, ROSEL).r(0, 0, 46, 1, lit(ROSEL, 0.5)).r(2, 50, 4, 2, ROSED).r(40, 50, 4, 2, ROSED).p(1, 1, GOLD).p(44, 1, GOLD);
    for (const [id, [x, y, w, h]] of Object.entries(CELLS)) { b.r(x, y, w, h, '#4a2824').r(x, y, w, 1, '#341a1c').r(x, y + h, w, 1, ROSEL); if (has.includes(id)) TOY[id](b, x + ((w - 12) >> 1), y + h - 11); else b.r(x + 4, y + h - 1, w - 8, 1, '#5e3a30'); }
  }];
  V.treasure = {
    l: [14, 68, (b, f, has) => {
      face(b, 2, 18, 12, 48, ROSE); b.r(3, 66, 3, 2, ROSED).r(10, 66, 3, 2, ROSED); panel(b, 5, 22, 6, 18, ROSE); panel(b, 5, 44, 6, 18, ROSE); for (const y of [27, 49]) b.r(7, y, 2, 2, GOLD).r(6, y + 2, 4, 3, GOLD).r(7, y + 5, 2, 2, GOLD);
      b.r(0, 18, 2, 48, '#4a2824'); for (const y of [32, 48, 65]) b.r(0, y, 3, 1, ROSEL);
      const col = { fish: '#c8843c', cat: '#fff8ee', sand: '#d0982e' }; ['fish', 'cat', 'sand'].forEach((id, i) => { if (has.includes(id)) b.r(0, 25 + i * 16, 2, 7, col[id]).r(0, 25 + i * 16, 1, 7, lit(col[id], 0.4)); });
      deck(b, 0, 0, 14, 18, ROSEL); grain(b, 4, 2, 12, ROSEL); grain(b, 9, 4, 11, ROSEL); b.p(1, 1, GOLD).p(12, 1, GOLD);
    }],
    b: [46, 52, (b) => {
      face(b, 0, 0, 46, 50, ROSE); b.r(0, 0, 46, 2, ROSEL).r(0, 0, 46, 1, lit(ROSEL, 0.5)).r(2, 50, 4, 2, ROSED).r(40, 50, 4, 2, ROSED);
      for (const x of [3, 17, 31]) { panel(b, x, 5, 12, 40, ROSE); b.r(x, 5, 1, 40, dim(ROSE, 0.36)); }
      for (const x of [9, 37]) b.ell(x, 25, 3.4, 5, ROSEL).ell(x, 25, 2.2, 3.6, dim(ROSE, 0.16)); b.ell(23, 25, 4.4, 6, ROSEL).ell(23, 25, 3.2, 4.8, dim(ROSE, 0.16)).ell(22, 24, 2, 1.2, GOLD).p(25, 23, GOLD).p(25, 25, GOLD).r(23, 27, 1, 3, GOLD);      // 正中一尾鱼
    }],
  };

  A.add(FRONT, VARY);
  A.sides(V);
})(globalThis.G = globalThis.G || {});
