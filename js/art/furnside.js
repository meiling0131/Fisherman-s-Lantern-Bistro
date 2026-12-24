// 家具转过去的样子：侧面和背面。正面在 art/decor.js；开局以后才下来，没到以前拿正面顶着。
// 一件一条 { l 朝左, r 朝右, b 背过去, sit 人坐在哪儿 }，一张画写成 [宽, 高, 画法(画笔, 第几帧, more), 热气]。没写 r 的照着 l 对翻，亮的还是左手边。
// 侧面是从侧边看过去：高矮不变，窄而深，上头看得见一长条台面；正面那一侧露一道边，一眼看得出朝哪边。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, A = G.DecorArt, S = G.Sprites;
  const { lit, dim, mix } = G.Color, { out } = Px;
  const { legs, bloom, steam, folding, SEASON } = A.kit, { WOODL, HI, GOLD, RED, BAM, BAML, BAMD, ROSE, ROSEL, ROSED } = A.kit.LIT;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, F = PAL.fire, INK = PAL.line;

  /** 一块立着的面：左手边亮，右手边暗，对翻着画也一样。 */
  const face = (b, x, y, w, h, col) => { const [a, z] = b.flip ? [x + w - 1, x] : [x, x + w - 1]; return b.r(x, y, w, h, col).r(z, y, 1, h, dim(col, 0.3)).r(a, y, 1, h, lit(col, 0.28)); };
  /** 一块朝上的台面，往里深 h：里头那道边最亮，左手边也亮，右手边暗一点。 */
  const deck = (b, x, y, w, h, col) => { const [a, z] = b.flip ? [x + w - 1, x] : [x, x + w - 1]; return b.r(x, y, w, h, col).r(z, y, 1, h, dim(col, 0.14)).r(a, y, 1, h, lit(col, 0.24)).r(x, y, w, 1, lit(col, 0.45)); };
  /** 立面上凹进去的一块板。 */
  const panel = (b, x, y, w, h, col) => b.r(x, y, w, h, dim(col, 0.16)).r(x, y, w, 1, dim(col, 0.36)).r(x, y + h - 1, w, 1, lit(col, 0.24));
  /** 台面上的木纹，顺着往里走。 */
  const grain = (b, x, y, h, col) => b.r(x, y, 1, h, dim(col, 0.13));
  /** 折着的屏风从侧边看：四扇来回折，正对着人的那两扇看得见画心，另两扇是背面。paint(b, x, y, i, k) 画第 i 扇的第 k 列（25 高）。 */
  function zig(b, frame, paint, back) {
    for (let i = 0; i < 4; i++) for (let c = 0; c < 12; c++) {
      const front = i % 2, k = front ? c : 11 - c, x = 1 + k, y = Math.round(i * 8 + c * 8 / 11), edge = c === 0 || c === 11, light = front === (b.flip ? 0 : 1);
      const col = light ? frame : dim(frame, 0.2);
      b.r(x, y, 1, 36, edge ? dim(col, 0.24) : col).r(x, y, 1, 2, lit(col, 0.45));
      if (edge) { b.r(x, y + 36, 1, 2, dim(frame, 0.45)); continue; }
      if (c > 1 && c < 10) {
        if (front) paint(b, x, y + 4, (i - 1) + (c > 5 ? 1 : 0), c > 5 ? c - 6 : c - 2, c - 2, i); else b.r(x, y + 4, 1, 25, c === 5 || c === 6 ? dim(back, 0.3) : back).r(x, y + 12, 1, 1, dim(back, 0.3)).r(x, y + 20, 1, 1, dim(back, 0.3));
        b.r(x, y + 31, 1, 3, dim(col, 0.22));
      }
    }
  }
  /** 屏风的背面：素纸，格子棂。 */
  const plain = (frame, paper) => (b) => folding(b, 4, dim(frame, 0.08), (q, x, y, i, w) => {
    q.r(x, y, w, 25, paper).r(x, y, w, 1, dim(paper, 0.25));
    for (const k of [6, 13, 19]) q.r(x, y + k, w, 1, dim(frame, 0.05));
    q.r(x + (w >> 1), y, 1, 25, dim(frame, 0.05)).r(x + (w >> 1) + 2, y + 9, 2, 1, lit(paper, 0.5));
  });

  const V = {};

  // ---------- 家常 ----------
  V.teatable = {
    l: [14, 34, (b) => {
      legs(b, 1, 13, 25, 9, ROSED); b.r(3, 25, 8, 2, ROSED);
      b.r(0, 20, 14, 6, ROSE).r(0, 25, 14, 1, ROSED); deck(b, 0, 3, 14, 19, ROSEL).r(2, 5, 10, 15, dim(ROSEL, 0.12));
      b.ell(7.5, 12.4, 4.2, 3.9, '#8a5a44').ell(6.6, 11.4, 2.4, 1.9, '#b98468').r(6, 7, 3, 2, '#6b4030').p(7, 6, '#b98468').r(7, 16, 2, 2, '#8a5a44').p(7, 17, '#6b4030');
      for (const y of [4, 18]) b.r(3, y, 4, 3, '#f4f8ff').r(3, y, 4, 1, '#8a5a34').r(3, y + 2, 4, 1, '#c4d2e6');
    }, (b, f) => { if (f) { steam(b, 4, 3, f); steam(b, 4, 16, f + 1); } }],
  };
  V.bench = {
    l: [13, 30, (b) => {
      b.r(0, 27, 3, 3, WOODD).r(1, 21, 3, 7, WOODD).r(1, 21, 1, 7, WOOD).r(10, 27, 3, 3, WOODD).r(9, 21, 3, 7, WOODD).r(4, 25, 5, 1, WOODD);
      b.r(1, 17, 11, 5, WOOD).r(1, 21, 11, 1, WOODD); deck(b, 1, 0, 11, 19, WOODL); grain(b, 4, 2, 7, WOODL); grain(b, 8, 8, 8, WOODL); b.r(3, 2, 1, 1, WOODD).r(9, 16, 1, 1, WOODD);
    }],
    sit: { l: [0, 12] },
  };
  V.mill = {
    l: [16, 40, (b, f) => {
      const S1 = '#a9a4a4', S2 = '#c9c4c0', S3 = '#7f7a80', L = b.flip ? 15 : 0;
      legs(b, 1, 15, 32, 8, WOODD, 3); b.r(5, 35, 6, 2, WOOD);
      b.ell(8, 27, 8, 7.4, S3).r(0, 14, 16, 14, S3).ell(8, 24, 8, 7.4, S2).r(0, 12, 16, 12, S2).ell(8, 12, 8, 6, S2).r(L, 12, 1, 12, '#e8e2dc').ell(8, 21.4, 6.8, 7, S3).ell(8, 21, 6.4, 6.4, dim(S3, 0.18));      // 底盘：窄长的一圈，磨膛是深深的一道槽
      b.r(2, 8, 12, 12, S1).ell(8, 20, 6, 4, S1); face(b, 2, 8, 12, 12, S1);
      for (let x = 3; x < 13; x += 3) b.r(x + (f % 2), 14 + (x > 5 && x < 11 ? 2 : 0), 1, 5, S3);
      b.ell(8, 8, 6, 5, S2).ell(7, 7, 3.8, 2.8, lit(S2, 0.5)).ell(8, 8.4, 1.6, 1.3, '#4a4450').line(4, 5, 6, 7, S3).line(12, 11, 10, 10, S3);
      const q = f * Math.PI / 2 + 2.7, hx = Math.round(8 + Math.cos(q) * 5), hy = Math.round(8 + Math.sin(q) * 3.6);
      b.r(hx - 1, hy - 7, 2, 7, WOODD).r(hx - 1, hy - 7, 1, 7, WOODL);
      if (f) b.p(3, 28, '#fff2c0').p(7, 30, '#fff2c0').p(12, 28, '#fff2c0').p(2, 25, '#fff2c0');
    }],
  };
  V.vanity = {
    l: [14, 53, (b) => {
      legs(b, 1, 14, 44, 9, ROSED);
      deck(b, 0, 14, 14, 21, ROSEL); face(b, 1, 34, 13, 12, ROSE); b.r(1, 45, 13, 1, ROSED); panel(b, 4, 36, 8, 7, ROSE);
      b.r(0, 35, 2, 9, ROSED).r(0, 36, 1, 3, '#a85a42').r(0, 40, 1, 3, '#a85a42').p(0, 37, GOLD).p(0, 41, GOLD);                                // 抽屉在左手那面，露着铜钮
      b.r(8, 23, 4, 3, ROSED).r(9, 19, 2, 5, ROSED).ell(10, 11, 3.4, 9, ROSED).ell(9.6, 11, 2.6, 8, GOLD).ell(9, 11, 1.7, 6.6, '#bfe0e4').r(8, 8, 1, 4, '#e8f8fa').p(10, 2, RED);      // 铜镜立着，只看见窄窄一条镜面
      b.r(3, 13, 4, 5, '#f4f8ff').r(3, 13, 4, 1, '#c4d2e6').p(4, 15, '#5a86c8').p(6, 15, '#5a86c8').p(5, 12, '#6fa85a'); bloom(b, 5, 10, '#f29aa6');
      b.r(3, 28, 4, 3, '#e2634a').r(3, 28, 4, 1, '#f08a6a').r(9, 28, 1, 5, '#f0dcae').p(10, 28, '#f0dcae').p(10, 30, '#f0dcae').p(10, 32, '#f0dcae');
    }],
    b: [30, 38, (b) => {
      legs(b, 1, 29, 30, 8, ROSED);
      b.ell(15, 8, 9, 8, ROSED).ell(15, 8, 8, 7.2, ROSE).ell(13.6, 6.6, 5.4, 4.4, lit(ROSE, 0.1)).ell(15, 8, 3, 2.6, ROSED).ell(15, 8, 2, 1.8, GOLD).p(15, 0, RED).p(14, 0, RED);      // 镜子背面，正中一只铜钮
      b.r(14, 14, 2, 5, ROSED).r(10, 16, 10, 3, ROSED).r(10, 16, 10, 1, ROSE);
      b.r(23, 14, 4, 5, '#f4f8ff').r(23, 14, 4, 1, '#c4d2e6').p(24, 16, '#5a86c8').p(26, 16, '#5a86c8').p(25, 13, '#6fa85a'); bloom(b, 25, 12, '#f29aa6'); b.r(4, 16, 4, 3, '#e2634a').r(4, 16, 4, 1, '#f08a6a');
      b.r(0, 18, 30, 5, ROSEL).r(0, 18, 30, 1, lit(ROSEL, 0.5)); face(b, 0, 22, 30, 11, ROSE); b.r(0, 32, 30, 1, ROSED); panel(b, 3, 24, 24, 6, ROSE).r(3, 24, 24, 1, ROSED);
    }],
  };
  const W1 = '#f0e2c4', W2 = '#d8c49a', BRICK = (b, list) => { for (const [x, y] of list) b.r(x, y, 4, 2, '#c56a4a').r(x, y, 4, 1, '#e08a68'); };
  V.stovelet = {
    l: [16, 46, (b, f) => {
      face(b, 0, 27, 16, 19, W1); b.r(0, 44, 16, 2, '#a89c8e'); BRICK(b, [[5, 31], [10, 36], [4, 40]]);
      deck(b, 0, 6, 16, 22, '#b98a6a').r(0, 28, 16, 1, '#8a5a44');
      b.r(0, 33, 2, 10, '#8a5a44').r(0, 34, 1, 8, f ? F[2] : '#2a1c24'); if (f) b.r(0, 36 + (f % 2), 1, 4, F[1]).p(0, 41, F[3]);                    // 灶口在左手那面
      b.ell(8.4, 17.6, 7, 6.4, '#2f2b38').ell(8.4, 16.6, 7, 6.2, '#5b5866').ell(8.4, 16.4, 5.6, 4.9, f ? '#e8b060' : '#8a6a4a').ell(7, 15, 2.6, 1.6, f ? '#ffd890' : '#a8845c');
      if (f) b.p(6 + f, 16, '#fff2c0').p(11 - f, 18, '#fff2c0').p(9, 14, '#6fb55a').p(10, 19, '#e2634a');
      b.r(3, 3, 5, 6, '#5a86c8').r(3, 3, 5, 1, '#9ab8e8').r(4, 2, 3, 1, '#d6e4f8').r(12, 21, 1, 6, WOODL).r(14, 20, 1, 7, WOODL);
    }, (b, f) => { if (f) { steam(b, 5, 13, f); steam(b, 10, 12, f + 1); } }],
    b: [32, 34, (b, f) => {
      b.r(0, 12, 32, 5, '#b98a6a').r(0, 12, 32, 1, '#dcb090'); face(b, 0, 16, 32, 18, W1); b.r(0, 16, 32, 1, '#8a5a44').r(0, 32, 32, 2, '#a89c8e');
      BRICK(b, [[3, 20], [12, 25], [22, 19], [26, 28], [6, 29], [17, 21]]); b.r(24, 23, 5, 4, W2).r(24, 23, 5, 1, dim(W2, 0.25)).r(25, 24, 3, 2, '#6b5a4a');                  // 后头是整面墙，留一个透气的眼
      b.ell(16, 11.6, 11, 4, '#2f2b38').ell(16, 10.4, 11, 3.6, '#5b5866').ell(16, 10, 9.4, 2.8, f ? '#e8b060' : '#8a6a4a').ell(13, 9.4, 4, 1, f ? '#ffd890' : '#a8845c');
      if (f) b.p(13 + f, 10, '#fff2c0').p(20 - f, 9, '#fff2c0').p(15, 11, '#6fb55a').p(10, 10, '#e2634a');
      b.r(24, 8, 5, 5, '#5a86c8').r(24, 8, 5, 1, '#9ab8e8').r(25, 7, 3, 1, '#d6e4f8').r(5, 6, 1, 7, WOODL).r(3, 5, 1, 8, WOODL);
    }, (b, f) => { if (f) { steam(b, 12, 6, f); steam(b, 19, 5, f + 1); } }],
  };
  const BOOKS = ['#5a86c8', '#d8604a', '#4aa3a0', '#f0a43c', '#8b6fc0', '#6fb55a', '#f4ead2'];
  V.bookcase = {
    l: [14, 58, (b) => {
      face(b, 2, 15, 12, 41, WOOD); panel(b, 5, 19, 6, 14, WOOD); panel(b, 5, 37, 6, 15, WOOD); b.r(3, 56, 10, 2, WOODD);
      b.r(0, 15, 2, 41, '#4a2c22');
      for (let k = 0; k < 4; k++) { const y = 17 + k * 10, col = BOOKS[(k * 3 + 1) % 7], c2 = BOOKS[(k * 2 + 3) % 7]; b.r(0, y + 1, 2, 6, col).r(0, y + 1, 1, 6, lit(col, 0.35)).r(0, y + 2, 2, 1, '#fff3d0').r(1, y + 4, 1, 3, c2).r(0, y + 7, 3, 2, WOODL).r(0, y + 8, 3, 1, WOODD); }      // 书脊从左手那面露出来
      deck(b, 0, 0, 14, 16, WOODL); grain(b, 4, 2, 12, WOODL); grain(b, 10, 1, 9, WOODL);
      b.r(6, 2, 3, 9, '#f0dcae').r(6, 2, 1, 9, '#fff3d0').r(6, 5, 3, 1, RED).r(6, 1, 3, 1, WOODD).r(6, 11, 3, 1, WOODD);                       // 顶上搁着一卷画
    }],
    b: [30, 45, (b) => {
      face(b, 0, 0, 30, 44, WOOD); b.r(0, 0, 30, 2, WOODL).r(0, 0, 30, 1, HI).r(1, 43, 28, 2, WOODD);
      for (let i = 0; i < 5; i++) { const c = i % 2 ? WOOD : dim(WOOD, 0.12), x = 2 + i * 5.2; b.r(x, 3, 5, 38, c).r(x, 3, 1, 38, lit(c, 0.16)).r(x + 4, 3, 1, 38, dim(c, 0.3)); }
      for (const y of [9, 32]) b.r(1, y, 28, 3, WOODL).r(1, y, 28, 1, HI).r(1, y + 2, 28, 1, WOODD).p(4, y + 1, WOODD).p(15, y + 1, WOODD).p(25, y + 1, WOODD);
      b.p(9, 20, WOODD).p(10, 20, dim(WOOD, 0.4)).p(9, 21, dim(WOOD, 0.4)).p(20, 26, WOODD).p(21, 26, dim(WOOD, 0.4));                           // 木节
    }],
  };
  V.curio = {
    l: [14, 59, (b) => {
      face(b, 2, 14, 12, 43, ROSE); b.r(3, 57, 3, 2, ROSED).r(10, 57, 3, 2, ROSED);
      b.r(5, 18, 6, 34, dim(ROSE, 0.2)).r(5, 18, 6, 1, ROSED).r(5, 51, 6, 1, ROSEL); for (const y of [22, 33, 44]) b.r(7, y, 2, 1, ROSEL).r(6, y + 1, 1, 2, ROSEL).r(9, y + 1, 1, 2, ROSEL).r(7, y + 3, 2, 1, ROSEL);      // 侧板上雕着连环
      b.r(0, 14, 2, 43, '#4a2824');
      b.ell(1, 23, 2, 3, '#f4f8ff').r(0, 23, 2, 1, '#5a86c8').r(0, 27, 3, 1, ROSEL).ell(1, 35, 2, 3, '#e2634a').p(0, 32, GOLD).r(0, 38, 3, 1, ROSEL).ell(1, 45, 2, 2.6, '#4aa3a0').r(0, 48, 3, 1, ROSEL).r(0, 51, 1, 4, '#d8604a').r(1, 52, 1, 3, '#5a86c8');
      deck(b, 0, 0, 14, 15, ROSEL); b.r(3, 3, 8, 9, dim(ROSEL, 0.1)).r(3, 3, 8, 1, dim(ROSEL, 0.25)).ell(7, 6.6, 2.8, 2.4, '#6fb09a').ell(6.4, 5.8, 1.5, 1.1, '#a8dcc8').r(5, 9, 4, 1, '#8a5630');
    }],
    b: [30, 46, (b) => {
      face(b, 0, 0, 30, 45, ROSE); b.r(0, 0, 30, 2, ROSEL).r(0, 0, 30, 1, lit(ROSEL, 0.5)).r(2, 44, 3, 2, ROSED).r(25, 44, 3, 2, ROSED);
      panel(b, 3, 4, 24, 37, ROSE).r(3, 4, 1, 37, dim(ROSE, 0.36)).r(26, 4, 1, 37, lit(ROSE, 0.2));
      b.ell(15, 22, 8, 9, ROSEL).ell(15, 22, 7, 8, dim(ROSE, 0.16)).ell(15, 22, 3.6, 4.2, ROSEL).ell(15, 22, 2.4, 3, dim(ROSE, 0.16)).r(14, 13, 2, 5, ROSEL).r(14, 26, 2, 5, ROSEL).r(7, 21, 5, 2, ROSEL).r(18, 21, 5, 2, ROSEL);      // 背板上一朵团花
      for (const [x, y] of [[5, 6], [24, 6], [5, 38], [24, 38]]) b.p(x, y, GOLD);
    }],
  };
  V.screen = {
    l: [14, 70, (b) => zig(b, ROSE, (q, x, y, i, k, c, n) => {
      const u = n * 11 + c, h = Math.round(7 + 4 * Math.sin(u / 4.2) + 2 * Math.sin(u / 1.7));
      q.r(x, y, 1, 25, '#f6eccf').r(x, y + 14 - h, 1, h, '#a8c4bc').r(x, y + 14 - h, 1, 2, '#6f9c94').r(x, y + 14, 1, 11, '#b8dce0').p(x, y + 16 + ((u * 3) % 8), '#ffffff');
      if (n === 3) { if (c === 5) q.r(x, y + 14, 1, 9, '#6b4a34'); if (c > 2) q.r(x, y + 10 + Math.abs(c - 5), 1, 5 - Math.abs(c - 5), '#f0a0a8').p(x, y + 12, '#f8c0c4'); } else if (c > 1 && c < 5) q.r(x, y + 2 + Math.abs(c - 3), 1, 4 - 2 * Math.abs(c - 3), '#e2634a');
    }, '#e4d6b4')],
    b: [46, 38, plain(ROSE, '#ead9b6')],
  };
  V.daybed = {
    // 头在里头那边：先看见搁脚的一截，靠背从里头斜着立起来
    l: [14, 39, (b) => {
      b.line(1, 37, 5, 31, BAMD).line(12, 37, 8, 31, BAMD).line(1, 31, 5, 37, BAMD).line(12, 31, 8, 37, BAMD).r(1, 30, 2, 8, BAMD).r(11, 30, 2, 8, BAMD);
      for (let y = 1; y < 33; y++) { const c = y % 3 === 1 ? BAM : BAML, q = y < 14 ? lit(c, 0.18) : y < 17 ? dim(c, 0.12) : c; b.r(1, y, 12, 1, q).p(b.flip ? 12 : 1, y, '#fff6c8').p(b.flip ? 1 : 12, y, BAMD); }
      b.r(1, 32, 12, 2, BAMD).r(1, 0, 12, 2, BAM).r(1, 0, 12, 1, '#fff6c8');
      b.r(2, 3, 10, 6, '#6fa8c0').r(2, 3, 10, 1, '#a8d4e4').r(2, 8, 10, 1, '#4a7f98');
      for (const x of [0, 12]) b.r(x, 13, 2, 11, BAM).r(x, 13, 1, 11, '#fff6c8').r(x, 24, 2, 2, BAMD);
    }],
    // 头在外头这边：看见靠背的背面，搁脚的一截在后头
    r: [14, 39, (b) => {
      for (let y = 1; y < 22; y++) { const c = y % 3 === 1 ? BAM : BAML; b.r(1, y, 12, 1, c).p(1, y, '#fff6c8').p(12, y, BAMD); }
      b.r(1, 0, 12, 1, '#fff6c8'); for (const x of [0, 12]) b.r(x, 8, 2, 11, BAM).r(x, 8, 1, 11, '#fff6c8');
      b.r(2, 17, 10, 4, '#6fa8c0').r(2, 17, 10, 1, '#a8d4e4');
      b.r(1, 20, 12, 13, BAM).r(1, 20, 12, 2, '#fff6c8').r(1, 21, 12, 1, BAML); for (let x = 2; x < 12; x += 2) b.r(x, 22, 1, 10, dim(BAM, 0.18)); b.r(1, 26, 12, 1, BAMD).r(1, 32, 12, 1, BAMD).r(12, 21, 1, 12, BAMD);
      b.r(1, 33, 2, 5, BAMD).r(11, 33, 2, 5, BAMD).line(2, 37, 11, 33, BAMD);
    }],
    sit: { l: [0, 40], r: [0, 40, 20] },
    /** 躺在上头：r 是 1 头在里头，3 头在外头。画布 24 × 42，底边比家具的底边低 2 像素。 */
    lie: (look, r) => {
      const b = Px.brush(10, r === 1 ? 24 : 18), all = Px.brush(24, 42);
      for (let y = 0; y < b.h; y++) b.r(0, y, 10, 1, y % 6 === 3 ? '#a8d4e4' : '#6fa8c0').p(0, y, '#d4eef6').p(9, y, '#4a7f98');
      b.r(0, 0, 10, 2, '#fff8e8').ell(5, r === 1 ? 19 : 4, 4, 2.4, '#8fc0d4');
      all.put(out(b), 6, r === 1 ? 11 : 4);
      all.g.drawImage(S.char(look)[r === 1 ? 'down' : 'up'][0], 0, 0, 16, 14, 4, r === 1 ? 0 : 11, 16, 14);
      return all.c;
    },
  };
  const P = '#c8566a', PL = '#e88a92';
  V.couch = {
    l: [15, 59, (b) => {
      b.r(1, 53, 4, 6, ROSED).r(10, 53, 4, 6, ROSED).r(1, 53, 1, 6, ROSEL);
      b.r(9, 5, 6, 42, ROSED).r(9, 9, 2, 36, P).r(9, 9, 1, 36, PL).r(12, 4, 3, 30, ROSE).r(12, 4, 1, 30, ROSEL); for (let i = 0; i < 12; i++) b.r(12, 34 + i, 3, 1, i % 4 ? ROSE : ROSED);      // 靠背在右手，越往外越矮
      b.r(0, 9, 10, 38, PL).r(0, 9, 1, 38, '#ffc0bc'); b.r(8, 9, 2, 38, dim(PL, 0.12)); for (let y = 16; y < 46; y += 8) bloom(b, 4, y, '#fff0dc', '#c8566a');
      b.r(0, 0, 12, 11, ROSE).r(0, 0, 12, 3, ROSEL).r(0, 0, 12, 1, lit(ROSEL, 0.4)).r(0, 10, 12, 1, ROSED).p(5, 1, GOLD);                      // 高扶手在里头
      b.ell(5, 14.6, 4.6, 4.2, GOLD).ell(4.4, 13.4, 3, 2.4, '#ffe48a').p(2, 17, RED).p(8, 17, RED);
      b.r(0, 45, 10, 3, P); face(b, 0, 47, 15, 7, ROSE); b.r(0, 47, 15, 1, ROSEL).r(3, 49, 9, 3, ROSED).p(5, 50, GOLD).p(7, 50, GOLD).p(9, 50, GOLD);
    }],
    r: [15, 59, (b) => {
      b.r(1, 53, 4, 6, ROSED).r(10, 53, 4, 6, ROSED).r(1, 53, 1, 6, ROSEL);
      for (let i = 0; i < 12; i++) b.r(0, 2 + i, 3, 1, i % 4 ? ROSE : ROSED);
      b.r(0, 14, 6, 32, ROSED).r(0, 13, 3, 32, ROSE).r(0, 13, 1, 32, ROSEL).r(4, 8, 2, 36, P).r(5, 8, 1, 36, PL);
      b.r(5, 2, 10, 42, PL).r(14, 2, 1, 42, P).r(5, 2, 10, 1, '#ffc0bc'); for (let y = 7; y < 34; y += 8) bloom(b, 10, y, '#fff0dc', '#c8566a');
      b.ell(9.6, 33, 4.6, 4.4, GOLD).ell(9, 31.6, 3, 2.4, '#ffe48a').p(7, 29, RED).p(13, 30, RED);
      face(b, 2, 36, 13, 18, ROSE); b.r(2, 36, 13, 3, ROSEL).r(2, 36, 13, 1, lit(ROSEL, 0.45)).r(5, 42, 7, 8, ROSED).r(6, 43, 5, 6, dim(ROSE, 0.1)).p(8, 45, GOLD).p(8, 46, GOLD).p(7, 37, GOLD);      // 高扶手在外头，挡着枕头
      b.r(0, 47, 15, 7, ROSE).r(0, 47, 15, 1, ROSEL).r(0, 53, 15, 1, ROSED);
    }],
    b: [46, 30, (b) => {
      for (const x of [2, 40]) b.r(x, 24, 4, 6, ROSED).r(x, 24, 1, 6, ROSEL);
      b.r(41, 2, 5, 19, ROSE).r(41, 2, 1, 19, ROSEL).ell(43, 2.4, 3.4, 2.4, ROSEL).p(43, 2, GOLD);
      for (let i = 0; i < 6; i++) b.r(6 - i, 6 + i * 2, 1, 16 - i * 2, i > 4 ? ROSEL : ROSE);
      b.r(7, 5, 34, 17, ROSE).r(7, 5, 34, 1, ROSEL).r(7, 6, 34, 1, lit(ROSE, 0.12)); panel(b, 9, 9, 14, 10, ROSE); panel(b, 25, 9, 14, 10, ROSE);
      for (const x of [16, 32]) b.r(x - 3, 13, 7, 1, ROSEL).r(x - 1, 11, 3, 5, ROSEL).r(x, 12, 1, 3, ROSED);
      b.r(0, 20, 46, 6, ROSE).r(0, 20, 46, 1, ROSEL).r(0, 25, 46, 1, ROSED);
    }],
    sit: { l: [-1, 21], r: [2, 25, 23], b: [-6, 14, 27] },
  };

  // ---------- 好玩的 ----------
  const SEATB = ['#b8dcec', '#7fb0d0', '#4f7fa8', '#35607f'];
  /** 摇椅底下那两根弯木头，侧着看是长长一条弧；d 1 往后仰，-1 往前倾。 */
  const rail = (b, y, d, c, c2) => b.line(0, y - 3 - d, 5, y, c2).line(5, y, 17, y, c2).line(17, y, 22, y - 3 + d, c2).line(0, y - 4 - d, 5, y - 1, c).line(5, y - 1, 17, y - 1, c).line(17, y - 1, 22, y - 4 + d, c);
  V.rocker = {
    l: [23, 32, (b, f) => {
      const d = 1 - f, back = (y) => 15 + Math.round((18 - y) * (2.4 + d) / 18);
      b.r(6, 20, 2, 9, dim(WOODD, 0.25)).r(16, 20, 2, 8, dim(WOODD, 0.25)); rail(b, 31, d, WOOD, WOODD); b.r(4, 20, 2, 10, WOODD).r(4, 20, 1, 10, WOOD).r(15, 20, 2, 10, WOODD);
      for (let y = 1; y < 20; y++) b.r(back(y), y, 4, 1, WOOD).p(back(y), y, WOODL).p(back(y) + 3, y, WOODD);
      b.r(back(0) - 1, 0, 6, 3, WOODL).r(back(0) - 1, 0, 6, 1, HI);
      b.r(3, 15, 13, 1, SEATB[0]).r(3, 16, 13, 3, SEATB[1]).r(3, 18, 13, 1, SEATB[2]).r(2, 19, 16, 2, WOOD).r(2, 19, 16, 1, WOODL).r(2, 20, 16, 1, WOODD);
      b.r(4, 11, 1, 8, WOODL).r(5, 11, 1, 8, WOODD).r(2, 10, 15, 2, WOODL).r(2, 10, 15, 1, HI).r(2, 11, 15, 1, WOOD);
    }],
    b: [24, 32, (b, f) => {
      const d = 1 - f, y0 = d > 0 ? 1 : 0;
      b.line(1, 28, 6, 30, WOODD).line(6, 30, 17, 30, WOODD).line(17, 30, 22, 28, WOODD).line(1, 29, 6, 31, WOOD).line(6, 31, 17, 31, WOOD).line(17, 31, 22, 29, WOOD);
      b.r(4, 21, 2, 9, WOODD).r(18, 21, 2, 9, WOODD).r(4, 21, 1, 9, WOOD).r(18, 21, 1, 9, WOOD).r(6, 25, 12, 1, WOODD);
      b.r(1, 13, 3, 2, WOOD).r(20, 13, 3, 2, WOOD).r(1, 15, 2, 5, WOODD).r(21, 15, 2, 5, WOODD);
      for (let i = 0; i < 4; i++) b.r(7 + i * 3, 4 + y0, 2, 15 - y0, WOOD).r(7 + i * 3, 4 + y0, 1, 15 - y0, WOODL);
      b.r(3, 2 + y0, 2, 19 - y0, WOOD).r(19, 2 + y0, 2, 19 - y0, WOOD).r(3, 2 + y0, 1, 19 - y0, WOODL).r(3, 1 + y0, 18, 4, WOOD).r(3, 1 + y0, 18, 1, WOODL).r(6, y0, 12, 1, HI).r(9, 2 + y0, 6, 2, WOODD).r(10, 2 + y0, 4, 1, WOODL);
      b.r(3, 18, 18, 4, WOOD).r(3, 18, 18, 1, WOODL).r(3, 21, 18, 1, WOODD).r(4, 17, 16, 1, SEATB[2]);
    }],
    sit: { l: [-1, 12, 22, [[1, 0], [0, 0], [-1, 0]]], b: [0, 13, 32, [[0, 1], [0, 0], [0, 0]]] },
  };
  /** 秋千的一副架子，脚在 y 那么低：两条腿往外岔着，人坐在当中看得见。c 是木头的颜色。 */
  const frame = (b, y, c) => {
    for (let i = 0; i < 44; i++) { const k = Math.round(i * 3 / 44); b.r(3 - k, y - 44 + i, 2, 1, c).p(b.flip ? 4 - k : 3 - k, y - 44 + i, lit(c, 0.3)).r(12 + k, y - 44 + i, 2, 1, dim(c, 0.12)).p(b.flip ? 12 + k : 13 + k, y - 44 + i, dim(c, 0.32)); }
    b.r(2, y - 46, 13, 4, c).r(2, y - 46, 13, 1, lit(c, 0.42)).r(2, y - 43, 13, 1, dim(c, 0.3)).r(2, y - 6, 13, 2, dim(c, 0.1)).r(2, y - 6, 13, 1, lit(c, 0.2)).r(0, y - 2, 4, 2, dim(c, 0.35)).r(13, y - 2, 4, 2, dim(c, 0.35));
  };
  const rope = (b, y, x, y1) => b.line(8, y, x, y1, '#a8884a').line(9, y, x + 1, y1, '#d8c08a');
  /** 近处那副架子和那根绳子：人坐上去，挡在人前头。 */
  const near = (b, f) => {
    frame(b, 72, WOOD);
    b.ell(12, 29, 3, 2, '#5fae4a').ell(11.4, 28.4, 2, 1.2, '#7fc04f').ell(4, 28.6, 2.6, 1.8, '#7fc04f').line(3, 30, 2, 38, '#5fae4a').p(1, 34, '#7fc04f').p(3, 36, '#7fc04f').line(13, 30, 14, 35, '#5fae4a'); bloom(b, 4, 28, '#fff0dc', '#e2634a'); bloom(b, 13, 29, '#f29aa6', '#e2634a');
  };
  V.swing = {
    l: [17, 72, (b, f) => {
      frame(b, 46, dim(WOOD, 0.34));
      const x = [7, 3, 11][f], y = [48, 46, 46][f];                                                                                            // 荡出去，板子就高一点
      rope(b, 12, x, y - 1);
      b.r(x - 2, y, 6, 14, WOODL).r(x - 2, y, 6, 1, HI).r(b.flip ? x + 3 : x - 2, y, 1, 14, HI).r(x - 2, y + 14, 6, 2, WOODD); rope(b, 26, x, y + 11);
      b.r(6, 2, 5, 26, WOODL).r(b.flip ? 10 : 6, 2, 1, 26, HI).r(b.flip ? 6 : 10, 2, 1, 26, WOODD).r(6, 1, 5, 1, HI);
      for (let i = 0; i < 7; i++) b.ell(8 + (i % 2 ? 1.6 : -1.4), 3.4 + i * 3.6, 2.4, 1.8, i % 2 ? '#5fae4a' : '#7fc04f');
      for (const [q, r, c] of [[6, 4, '#f29aa6'], [11, 9, '#fff0dc'], [7, 14, '#ffd65a'], [11, 20, '#f29aa6']]) bloom(b, q, r, c, '#e2634a');
      near(b, f);
    }],
    sit: { l: [0, 18, [17, 72, near], [[0, 0], [-4, -2], [4, -2]]] },
  };
  V.guqin = {
    l: [14, 38, (b, f) => {
      legs(b, 1, 13, 28, 10, ROSED); b.r(3, 29, 8, 1, ROSED);
      b.r(0, 23, 14, 6, ROSE).r(0, 28, 14, 1, ROSED); deck(b, 0, 1, 14, 24, ROSEL);
      b.r(4, 25, 7, 2, '#241820').r(4, 0, 7, 25, '#3a2a30').r(3, 3, 9, 19, '#3a2a30').r(b.flip ? 11 : 3, 3, 1, 19, '#6a5058').r(4, 0, 7, 1, '#6a5058');
      for (let i = 0; i < 4; i++) for (let y = 2; y < 24; y++) if ((y + i + f) % (f ? 5 : 40)) b.p(4 + i * 2, y, i % 2 ? '#8a7078' : '#d8ccc0');
      for (let y = 5; y < 22; y += 4) b.p(3, y, '#fff3d0');
      b.r(4, 3, 7, 2, GOLD).r(7, 25, 1, 5, RED).r(6, 29, 3, 3, RED).p(7, 32, RED);
    }],
  };
  V.loom = {
    l: [17, 58, (b, f) => {
      b.r(8, 12, 3, 28, dim(WOODD, 0.15)).r(0, 30, 3, 11, dim(WOODD, 0.15));                                                                    // 里头那片架子
      for (let k = 0; k < 14; k++) {                                                                                                            // 经线从右上的卷轴斜着拉到左下的卷轴，越往前越靠下
        const x0 = 10, y0 = 5 + k, x1 = 2, y1 = 31 + k;
        b.line(x0, y0, x1, y1, k % 2 ? '#fff8e8' : '#d8ccb0');
        for (let i = 0; i < 4; i++) b.p(x1 + i, y1 - 3 * i, (k + i * 2) % 5 === 1 ? '#ffffff' : '#4f74b0').p(x1 + i, y1 - 3 * i + 1, '#4f74b0').p(x1 + i, y1 - 3 * i - 1, '#4f74b0');
      }
      const y = f % 2 ? 24 : 20; b.line(5, y - 6, 5, y + 11, WOOD).line(6, y - 7, 6, y + 10, WOODL);                                             // 筘，上下打
      deck(b, 9, 1, 5, 18, WOODL); b.r(9, 18, 5, 2, WOODD); deck(b, 0, 30, 4, 16, WOODL); b.r(0, 45, 4, 2, WOODD);
      b.r(10, 20, 4, 36, WOOD).r(b.flip ? 13 : 10, 20, 1, 36, WOODL).r(b.flip ? 10 : 13, 20, 1, 36, WOODD); face(b, 0, 46, 3, 10, WOOD); b.r(2, 48, 9, 2, WOOD).r(2, 48, 9, 1, WOODL).line(3, 46, 9, 30, WOODD);
      b.r(0, 55, 17, 3, WOODD).r(0, 55, 17, 1, WOOD); if (f) b.r(2, 36 + (f * 5) % 9, 3, 2, '#e2634a');
    }],
    b: [32, 42, (b, f) => {
      for (let x = 5; x < 27; x++) b.r(x, 6, 1, 24, x % 2 ? '#e8dcc0' : '#c4b694');
      b.r(4, 12 + (f % 2) * 2, 24, 2, WOODD).r(4, 12 + (f % 2) * 2, 24, 1, WOOD);
      b.r(3, 24, 26, 7, WOOD).r(3, 24, 26, 1, WOODL).r(5, 25, 22, 5, '#fff8e8').r(5, 29, 22, 1, '#c4b694'); for (let x = 6; x < 27; x += 2) b.r(x, 25, 1, 4, '#d8ccb0');      // 后头的卷轴，绕满了线
      b.r(3, 31, 26, 1, WOODD).r(4, 36, 24, 2, WOODD).line(6, 32, 14, 39, WOODD).line(25, 32, 17, 39, WOODD);
      b.r(1, 6, 3, 36, WOOD).r(1, 6, 1, 36, WOODL).r(3, 6, 1, 36, WOODD).r(28, 6, 3, 36, WOOD).r(28, 6, 1, 36, WOODL).r(30, 6, 1, 36, WOODD).r(0, 39, 5, 3, WOODD).r(27, 39, 5, 3, WOODD);
      b.r(0, 2, 32, 4, WOODL).r(0, 2, 32, 1, HI).r(0, 5, 32, 1, WOODD).r(12, 3, 8, 1, WOOD);
    }],
  };
  const M = '#8fb0a0', ML = '#bcd4c4', R1 = '#e0c890', R2 = '#b8985a';
  const pole = (b, x, y, h) => { b.r(x, y, 4, h, R1).r(b.flip ? x : x + 3, y, 1, h, R2); for (let i = 0; i < h; i += 2) b.r(x, y + i, 4, 1, R2); };
  const nest = (b, y) => b.ell(9, y + 1, 8, 4.4, dim(M, 0.3)).ell(9, y, 8, 4.2, M).ell(9, y - 0.6, 6.2, 2.6, '#e8907a').ell(8, y - 1.2, 4, 1.4, '#ffb8a0').p(1, y - 3, M).p(2, y - 4, M).p(16, y - 3, M).p(15, y - 4, M);
  V.cattree = {
    // 矮的那层在前头
    l: [18, 48, (b, f) => {
      b.r(0, 44, 18, 4, dim(M, 0.25)).r(0, 38, 18, 7, M).r(0, 38, 18, 1, ML); pole(b, 7, 13, 26); b.r(4, 11, 10, 3, M).r(4, 11, 10, 1, ML).r(4, 14, 10, 1, dim(M, 0.3)); nest(b, 5.6);
      pole(b, 7, 30, 14); b.r(2, 23, 14, 6, M).r(2, 23, 14, 1, ML).r(b.flip ? 15 : 2, 23, 1, 6, ML).r(2, 29, 14, 2, dim(M, 0.3)); b.r(3 + f, 31, 1, 5, '#8a7a6a').r(2 + f, 36, 3, 3, RED).p(2 + f, 36, '#ff9a9a');
    }],
    // 高的那根在前头，挡着矮的
    r: [18, 48, (b, f) => {
      b.r(0, 44, 18, 4, dim(M, 0.25)).r(0, 38, 18, 7, M).r(0, 38, 18, 1, ML); pole(b, 8, 28, 12); b.r(1, 20, 16, 6, M).r(1, 20, 16, 1, ML).r(1, 26, 16, 2, dim(M, 0.3)).r(14 + (f > 1 ? 1 : 0), 28, 1, 5, '#8a7a6a').r(13 + (f > 1 ? 1 : 0), 33, 3, 3, RED);
      pole(b, 7, 15, 29); b.r(4, 13, 10, 3, M).r(4, 13, 10, 1, ML).r(4, 16, 10, 1, dim(M, 0.3)); nest(b, 7.6);
    }],
  };
  /** 雪人的身子和帽子；头脸另画。 */
  const snow = (b, x) => {
    b.ell(x + 0.5, 19, 7.6, 6.6, '#c4d4ec').ell(b.flip ? x + 1 : x, 18.4, 7, 6, '#ffffff').ell(x + 0.5, 9, 5.6, 5.2, '#c4d4ec').ell(b.flip ? x + 1 : x, 8.6, 5, 4.6, '#ffffff');
    b.r(x - 4, 1, 9, 3, RED).r(x - 2, 0, 5, 1, '#f07a6a').r(x - 5, 4, 11, 1, dim(RED, 0.25)).p(x, 0, GOLD);
  };
  V.snowman = {
    l: [18, 26, (b, f) => {
      snow(b, 9); b.r(1, 9, 4, 1, '#f08a3a').r(3, 8, 2, 1, '#f08a3a').p(1, 9, '#ffc07a').p(6, 8, INK).p(5, 11, '#8a94b0').p(6, 12, '#8a94b0');       // 鼻子朝外支着
      b.r(5, 13, 9, 2, '#4aa3a0').r(5, 13, 9, 1, '#8fd8d0').r(12, 14, 3, 2, '#4aa3a0').r(14, 15, 2, 4, '#4aa3a0').r(14, 15, 1, 4, '#8fd8d0').p(3, 17, INK).p(3, 20, INK);
      b.line(9, 17, 6, 12 + (f ? -1 : 0), WOODD).line(10, 17, 7, 12 + (f ? -1 : 0), WOOD).p(5, 11, WOODD).p(8, 11, WOODD);
    }],
    b: [17, 26, (b, f) => {
      snow(b, 8); b.r(4, 13, 9, 2, '#4aa3a0').r(4, 13, 9, 1, '#8fd8d0').r(6, 15, 3, 5, '#4aa3a0').r(6, 15, 1, 5, '#8fd8d0').p(6, 20, '#4aa3a0').p(8, 20, '#4aa3a0');       // 围巾的两头搭在背后
      b.line(1, 15, 0, 11 + (f ? -1 : 0), WOODD).line(15, 16, 16, 12, WOODD).p(1, 11, WOODD).ell(11, 20, 2, 1.6, '#e4ecf8');
    }],
  };
  /** 船模从船头、船尾看：窄窄一条，帆成了一道边。 */
  const hull = (b) => {
    legs(b, 2, 12, 26, 5, ROSED); b.r(1, 23, 12, 4, ROSE).r(1, 23, 12, 1, ROSEL).r(3, 21, 1, 2, ROSED).r(10, 21, 1, 2, ROSED);
    for (let i = 0; i < 7; i++) b.r(2 + (i >> 1), 15 + i, 10 - (i >> 1) * 2, 1, i < 3 ? '#c8553d' : '#8a5630'); b.r(1, 13, 12, 2, '#a8703f').r(1, 13, 12, 1, HI);
    b.r(6, 1, 1, 13, WOODD); for (let y = 0; y < 11; y++) { const w = 1 + Math.round(3.4 * Math.sin((y + 1) / 12 * Math.PI)); b.r(7, 2 + y, w, 1, y % 3 === 2 ? '#d8c49a' : '#fff3d8').p(6 + w, 2 + y, '#e4d0a4'); } b.r(6, 0, 3, 1, RED);
  };
  V.ship_model = {
    l: [14, 31, (b, f) => { hull(b); b.r(6, 14, 2, 8, '#a8703f').r(6, 14, 1, 8, WOODL).r(5, 9, 3, 1, WOODD).r(5, 10, 3, 3, f ? '#ffe27a' : '#8a7a6a').p(6, 11, f ? '#fffbe0' : '#a89a8a').p(4, 16, '#ffffff').p(9, 16, '#ffffff'); }],
    r: [14, 31, (b, f) => { hull(b); b.r(3, 14, 8, 6, '#a8703f').r(3, 14, 8, 1, HI).r(4, 16, 2, 2, f ? '#ffe27a' : '#4a3034').r(8, 16, 2, 2, f ? '#ffe27a' : '#4a3034').r(6, 18, 2, 4, WOODD).r(1, 10, 1, 3, WOODD).r(12, 10, 1, 3, WOODD).r(1, 10, 12, 1, WOOD); }],
  };
  /** 小木马底下那两根弯木头，一头朝着人。 */
  const HB = '#5a3520', HB2 = '#7a4c2c';
  V.wood_horse = {
    l: [16, 31, (b, f) => {
      const y = [0, 1, -1][f];
      b.r(1, 27, 3, 3, WOODD).r(12, 27, 3, 3, WOODD).r(1, 27, 3, 1, WOODL).r(12, 27, 3, 1, WOODL).r(3, 28, 10, 1, WOODD);
      b.r(3, 20, 3, 8, WOOD).r(10, 20, 3, 8, WOOD).r(3, 20, 1, 8, WOODL).r(12, 20, 1, 8, WOODD).r(6, 21, 4, 5, dim(WOODD, 0.25));
      b.ell(8, 16 + y / 2, 6, 5.6, WOOD).ell(7, 14.4 + y / 2, 4, 3, WOODL).r(3, 10 + y, 3, 4, '#d8443a').r(10, 10 + y, 3, 4, '#d8443a').r(3, 13 + y, 3, 1, GOLD).r(10, 13 + y, 3, 1, GOLD);
      b.r(5, 5 + y, 6, 11, WOOD).r(5, 5 + y, 1, 11, WOODL).r(10, 5 + y, 1, 11, WOODD).r(4, 2 + y, 8, 8, WOOD).r(4, 2 + y, 8, 1, WOODL).r(4, 2 + y, 1, 8, WOODL).r(11, 2 + y, 1, 8, WOODD);
      b.r(4, y - 0, 2, 2, HB).r(10, y - 0, 2, 2, HB).r(7, 1 + y, 2, 5, HB).p(7, 2 + y, HB2).r(4, 4 + y, 2, 2, INK).r(10, 4 + y, 2, 2, INK).p(4, 4 + y, '#ffffff').p(10, 4 + y, '#ffffff');
      b.r(5, 7 + y, 6, 5, dim(WOOD, 0.14)).r(5, 7 + y, 6, 1, WOODL).p(6, 9 + y, INK).p(9, 9 + y, INK).r(4, 7 + y, 8, 1, '#c8583a').r(5, 12 + y, 6, 1, '#c8583a');
    }],
    r: [16, 31, (b, f) => {
      const y = [0, -1, 1][f];
      b.r(1, 27, 3, 3, WOODD).r(12, 27, 3, 3, WOODD).r(1, 27, 3, 1, WOODL).r(12, 27, 3, 1, WOODL).r(3, 28, 10, 1, WOODD);
      b.r(5, 3 + y, 6, 12, WOOD).r(5, 2 + y, 6, 2, WOODL).r(4, 1 + y, 2, 3, HB).r(10, 1 + y, 2, 3, HB).r(6, 2 + y, 4, 13, HB).r(6, 3 + y, 1, 11, HB2);      // 后脑勺，一溜鬃毛
      b.r(3, 20, 3, 8, WOOD).r(10, 20, 3, 8, WOOD).r(3, 20, 1, 8, WOODL).r(12, 20, 1, 8, WOODD).r(9, 25, 5, 3, '#e8c890').r(9, 25, 5, 1, '#fff0d0');                              // 垫着的那块木片
      b.ell(8, 17 + y / 2, 6, 6, WOOD).ell(7, 15.4 + y / 2, 4, 3.4, WOODL).r(3, 11 + y, 10, 3, '#d8443a').r(3, 11 + y, 10, 1, '#f08a6a').r(3, 13 + y, 10, 1, GOLD);
      b.r(7, 15 + y, 2, 9, HB).r(6, 17 + y, 1, 6, HB2).p(9, 22 + y, HB).p(7, 24 + y, HB);
    }],
    sit: { l: [0, 19, 32, [[0, 0], [0, 1], [0, -1]]], r: [0, 11, 14, [[0, 0], [0, -1], [0, 1]]] },
  };
  V.radish_pillow = {
    // 转过来：缨子在里头，根尖冲着人，脸朝着左边
    l: [17, 25, (b, f) => {
      const y = f ? 1 : 0;
      for (const [x1, y1] of [[1, 3], [5, 0], [11, 0], [15, 4]]) b.line(8, 10 + y, x1, y1 + y, '#3f8a3c').line(9, 10 + y, x1 + 1, y1 + y, '#7cc05a').r(x1 - 1, y1 + 1 + y, 3, 1, '#5a9f45');
      b.r(8, 22, 2, 3, '#e0d4c0').ell(8.5, 15.6 + y, 7.4, 8 - y, '#cfc0a8').ell(b.flip ? 9 : 8, 14.8 + y, 6.8, 7.4 - y, '#fffaf0').ell(8.5, 9 + y, 5.4, 2, '#cfe2a0').ell(b.flip ? 11 : 6, 13 + y, 2.6, 2.6, '#ffffff');
      b.r(3, 13 + y, 1, 2, INK).r(2, 17 + y, 2, 1, '#c8583a').r(4, 17 + y, 2, 1, '#f8b0a8').p(13, 14, '#b8a88e').p(12, 18, '#b8a88e').p(11, 21, '#b8a88e');
    }],
    b: [26, 15, (b, f) => {
      const y = f ? 1 : 0;
      for (const [x1, y1] of [[0, 1], [0, 5 + y], [1, 9], [3, 12]]) b.line(7, 7 + y, x1, y1 + y, '#3f8a3c').line(7, 6 + y, x1, y1 - 1 + y, '#7cc05a').r(x1, y1 - 1 + y, 1, 3, '#5a9f45');
      b.ell(15.5, 8 + y, 9.6, 6 - y, '#cfc0a8').ell(15, 7.4 + y, 9, 5.2 - y, '#fffaf0').ell(13, 5 + y, 4.4, 1.6, '#ffffff').r(23, 7 + y, 3, 2, '#e0d4c0').ell(8, 7.6 + y, 1.8, 4.4 - y, '#cfe2a0');
      for (const x of [11, 15, 19, 22]) b.p(x, 6 + (x % 3) * 2 + y, '#b8a88e').p(x + 1, 6 + (x % 3) * 2 + y, '#b8a88e');
    }],
    sit: { l: [-1, 6, 6], b: [1, 3, 8] },
  };

  // ---------- 灯火花草 ----------
  const PUMP = (on) => (on ? ['#c85c1e', '#e8742a', '#ff9a3c', '#ffbe6a'] : ['#a8481c', '#d8662a', '#f08a3c', '#ffb46a']);
  /** 南瓜的身子：一棱一棱，从中间往两边暗下去。 */
  const pumpkin = (b, T) => {
    b.ell(10, 11.6, 10, 7.2, T[0]);
    for (const [x, rx, c] of [[4, 4, 1], [16, 4, 0], [7, 4.4, 1], [13, 4.4, 1], [10, 4.4, 2]]) b.ell(b.flip ? 20 - x : x, 11.4, rx, 7, dim(T[c], 0.14)).ell((b.flip ? 20 - x : x) - (b.flip ? -0.5 : 0.5), 11, rx - 0.9, 6.4, T[c]);
    b.ell(b.flip ? 14 : 6, 8.4, 1.6, 2.6, T[3]).ell(b.flip ? 10.6 : 9.4, 7.6, 1.4, 2.4, T[3]);
    b.r(5, 17, 11, 2, T[0]).r(9, 1, 3, 4, '#6f8a3a').r(9, 1, 1, 4, '#a4b85a').r(11, 0, 2, 2, '#6f8a3a').ell(14.5, 3.6, 2.6, 1.4, '#4f9a3c').p(13, 3, '#8cc65a');
  };
  V.pumpkin_lamp = {
    l: [20, 19, (b, f) => {
      const on = f > 0, g = on ? (f === 2 ? '#ffe27a' : '#fff0a0') : '#6a3420', T = PUMP(on);
      pumpkin(b, T);
      b.line(2, 9, 4, 7, g).r(1, 9, 4, 1, g).r(2, 10, 3, 1, g).p(0, 12, g).p(1, 12, g).r(1, 14, 6, 1, g).r(2, 15, 6, 1, g).p(4, 14, T[2]).p(6, 15, T[2]);                    // 半张脸，在侧边笑
      if (on) b.p(2, 9, '#fffbe0').r(2, 14, 2, 1, '#fffbe0');
    }],
    b: [20, 19, (b, f) => { const T = PUMP(f > 0); pumpkin(b, T); if (f) b.r(8, 5, 5, 1, '#fff0a0').r(9, 5, 3, 1, '#fffbe0'); else b.r(8, 5, 5, 1, T[0]); }],
  };
  const ST1 = '#8a8e96', ST2 = '#b4b8bc', ST3 = '#5f626c';
  const basin = (b) => {
    b.ell(16, 38, 16, 9.4, ST3).ell(16, 36, 16, 9.4, ST1).ell(16, 35, 15.4, 8.6, ST2).ell(16, 35.4, 13.4, 7, '#2f84b4').ell(16, 36, 12.6, 6.2, '#4fb5cb');
    for (let i = 0; i < 9; i++) { const q = i / 9 * Math.PI * 2 + 0.3; b.ell(16 + Math.cos(q) * 14.4, 35 + Math.sin(q) * 7.8, 2.6, 1.8, i % 2 ? ST1 : ST2).p(15 + Math.cos(q) * 14.4, 34 + Math.sin(q) * 7.8, '#dfe2e4'); }
  };
  const rock = (b, x, y, w, h, c) => { for (let i = 0; i < h; i++) { const q = Math.round(w * (0.3 + 0.7 * i / h)) + (i % 3 === 1 ? 1 : 0); b.r(x - (q >> 1), y + i, q, 1, c); } const [m, n] = b.flip ? [0.16, -0.2] : [-0.2, 0.16]; b.r(x + Math.round(w * m), y + 2, 2, h - 4, lit(c, 0.35)).r(x + Math.round(w * n), y + 4, 1, h - 7, dim(c, 0.3)); };
  const koi = (b, f, x0, y0, rx) => [['#f2603a', '#ffe0c0', 0], ['#fffaf0', '#f2603a', 2]].forEach(([c, c2, d], i) => { const q = (f / 4 + d) * 1.57 + i, x = Math.round(x0 + Math.cos(q) * rx), y = Math.round(y0 + Math.sin(q) * 2); b.r(x, y, 5, 2, c).p(x + 2, y, c2).p(x - 1, y + (f % 2), c); });
  V.pond = {
    // 石头站在右手边，水往左流
    l: [32, 48, (b, f) => {
      basin(b); b.ell(10, 38, 6, 2, '#8fe0df'); koi(b, f, 7, 37, 4);
      rock(b, 21, 6, 9, 24, ST3); rock(b, 27, 12, 9, 24, ST1); rock(b, 23, 1, 12, 34, ST1); rock(b, 28, 24, 8, 16, ST1); rock(b, 24, 31, 7, 11, ST3);
      for (let i = 0; i < 24; i++) { const x = Math.round(18 - 3.4 * Math.sqrt(i / 3)), y = 11 + i; b.r(x, y, 4, 1, '#8fe0df').p(x + ((i + 8 - f) % 4 < 2 ? 0 : 3), y, '#ffffff').p(x + 1, y, (i + 8 - f * 2) % 5 < 2 ? '#ffffff' : '#c8f4f4'); }      // 水从石头左边跳下来
      b.ell(10, 34.6, 4, 1.6, '#e8fbfb').p(5 - (f % 2), 33, '#ffffff').p(15 + (f % 2), 34, '#ffffff');
      b.ell(20, 6, 4, 2.2, '#4f9a5a').ell(19, 5.4, 2.6, 1.2, '#7fc04f').ell(28, 13, 3, 1.8, '#4f9a5a').ell(29, 25, 3, 1.6, '#5fae4a').line(23, 2, 27, 0, WOODD).ell(28, 1.4, 3, 1.5, '#3f8f64').ell(27.4, 1, 1.8, 0.8, '#6fc08a').ell(14, 41, 3, 1.4, '#4f9a5a'); bloom(b, 16, 40, '#ffb8c4', '#ffe27a');
    }],
    // 石头在前头，只看得见后背，水声在那一边
    b: [32, 48, (b, f) => {
      basin(b); b.ell(4, 35, 3, 1, '#8fe0df').ell(28, 35, 3, 1, '#8fe0df').p(3 + (f % 2), 34, '#ffffff').p(28 - (f % 2), 36, '#ffffff').r(29, 37, 2, 1, '#f2603a').p(28, 37 + (f % 2), '#f2603a');
      rock(b, 9, 13, 12, 28, ST3); rock(b, 25, 16, 11, 26, ST1); rock(b, 17, 1, 14, 42, ST1); rock(b, 6, 24, 9, 19, ST1); rock(b, 22, 29, 9, 16, ST3); rock(b, 13, 33, 8, 13, ST3);
      b.ell(20, 6, 4, 2.2, '#4f9a5a').ell(19, 5.4, 2.6, 1.2, '#7fc04f').ell(7, 14, 3.4, 2, '#4f9a5a').ell(26, 18, 3, 1.8, '#5fae4a').ell(5, 25, 2.6, 1.6, '#4f9a5a').line(18, 2, 13, 0, WOODD).ell(12, 1.4, 3.4, 1.6, '#3f8f64').ell(11.4, 1, 2, 0.8, '#6fc08a');
      for (const [x, y] of [[15, 14], [19, 22], [14, 27], [24, 25], [9, 30]]) b.r(x, y, 2, 1, '#6f8a5a').p(x, y + 1, '#5fae4a');
    }],
  };
  V.globe = {
    l: [17, 48, (b, f) => {
      const cx = 8, cy = 15, R = 13.4, B1 = '#d8a03a', B2 = '#ffe08a', B3 = '#8f6420';
      const ring = (rx, ry, rot, col, w) => { for (let i = 0; i < 120; i++) { const q = i / 120 * Math.PI * 2, x = Math.cos(q) * rx, y = Math.sin(q) * ry, c = Math.cos(rot), n = Math.sin(rot); b.r(Math.round(cx + x * c - y * n), Math.round(cy + x * n + y * c), w || 1, w || 1, col); } };
      b.r(0, 44, 17, 4, ROSED).r(0, 41, 17, 4, ROSE); deck(b, 1, 27, 15, 15, ROSEL); b.ell(8.5, 35, 5.6, 5, ROSED).ell(8.5, 34.6, 4.6, 4, dim(ROSEL, 0.12)).p(3, 29, GOLD).p(13, 29, GOLD).p(3, 39, GOLD).p(13, 39, GOLD);
      b.line(3, 31, 7, 28, B3).line(13, 31, 9, 28, B3).line(3, 38, 7, 30, B1).line(13, 38, 9, 30, B1).line(4, 38, 8, 30, B3); b.r(7, 27, 3, 8, B3).r(7, 27, 1, 8, B1);      // 四条龙柱
      const u = [0.12, 0.45, 0.8, 1, 0.8, 0.45][f];
      ring(4.6, R, 0, B3, 2); ring(4, R - 0.6, 0, B1); ring(R * 0.56 * u, R * 0.86, 0.12, B2); ring(7.4, 3.2, -0.2, B1); ring(6.4 * (1.12 - u), R * 0.62, 0.3, '#f4c860');
      b.ell(cx + 0.5, cy + 0.5, 2.8, 2.8, '#5a86c8').ell(cx, cy - 0.4, 1.4, 1.2, '#a8ccf0').p(8, 1, B2).p(9, 1, B2);
      for (const [x, y] of [[3, 9], [12, 11], [5, 22], [11, 21]]) b.p(x + (f % 2), y, '#fff8d8');
    }],
  };
  const FISHY = { red: ['#f2603a', '#ffb08a'], white: ['#fffaf0', '#f2603a'], black: ['#4a4458', '#8a84a0'], calico: ['#fff0d8', '#f2803a'], lion: ['#ff9a2e', '#ffe27a'], wild: ['#7a94a0', '#c4d4d8'] };
  V.tank = {
    l: [17, 42, (b, k, kinds) => {
      b.r(3, 39, 11, 3, WOODD); b.ell(8.5, 28, 8.2, 11, '#c4d2e6').ell(8.5, 36, 5.6, 4, '#a8b8d4').ell(8, 27, 8, 11, '#f4f8ff').ell(8, 34, 5.6, 4, '#dfe8f6');
      for (let i = 0; i < 4; i++) { const x = 2 + i * 4, y = 31 + (i % 3 ? 3 : 0); b.r(x, y, 2, 3, '#5a86c8').p(x - 1, y + 1, '#8fb0e0').p(x + 2, y + 1, '#8fb0e0'); }
      b.ell(8.5, 14.6, 8.5, 13.4, '#dfe8f6').ell(8.5, 14, 8.5, 13.2, '#ffffff').ell(8.5, 14.4, 6.8, 11.4, '#3f9cc4').ell(8.5, 15, 6, 10.6, '#6ccdd6').ell(6.6, 8, 2.6, 3, '#a8ecec');
      b.ell(10, 21, 3, 2.2, '#4f9a5a').ell(9.4, 20.6, 2, 1.4, '#7fc04f').p(10, 21, '#6ccdd6'); bloom(b, 7, 22, '#ffb8c4', '#ffe27a');
      kinds.forEach((q, i) => {
        const a = (k / 8 + i / kinds.length) * Math.PI * 2, x = Math.round(7.6 + Math.sin(a) * 3.4), y = Math.round(14 + Math.cos(a) * 7), d = Math.sin(a) > 0 ? -1 : 1, [c, c2] = FISHY[q];      // 顺着缸，竖着游
        b.r(x, y - 1, 2, 4, c).p(x, y + (d > 0 ? 3 : -2), c).p(x - (k % 2), y + (d > 0 ? -2 : 3), c2).p(x + 1, y + (d > 0 ? -2 : 3), c2).p(x, y, c2);
      });
    }],
  };

  // ---------- 送的 ----------
  V.term_screen = {
    l: [14, 70, (b) => zig(b, '#6b4a34', (q, x, y, i, k, c, n) => {
      const [c1, c2] = SEASON[n];
      q.r(x, y, 1, 25, '#5e2c2a'); if (c === 3) return;
      for (let j = 0; j < 3; j++) { const Y = y + j * 8 + 1; q.r(x, Y, 1, 5, mix(c1, '#fffaec', 0.4 + ((j + c) % 3) * 0.1)).r(x, Y + 5, 1, 2, mix(c2, c1, 0.3)); if ((c + j) % 3 === 1) q.p(x, Y + 2, n === 1 ? c2 : '#c8302a').p(x, Y + 3, n === 1 ? '#ffd24a' : '#e8803a'); }
    }, '#d8c8a4')],
    b: [46, 38, plain('#6b4a34', '#e0d0ac')],
  };
  const CANE = ['#a88438', '#d8bc6a', '#f0dca0', '#fff6d0'], BD = '#5a4a3c', BE = '#3c3028', LEAFG = ['#2f6a3a', '#4f9a4a', '#8fca62'];
  const weave = (b, x0, x1) => { for (let y = 3; y < 23; y += 2) for (let x = x0 + (y & 2); x < x1; x += 4) b.r(x, y, 2, 1, y < 6 || y > 13 ? CANE[1] : CANE[3]); };
  V.grovebear = {
    l: [18, 24, (b) => {
      b.ell(13, 3.6, 2.6, 2.6, BD).ell(12.6, 3.6, 1.2, 1.2, '#7a6652').ell(6.6, 2.8, 1.8, 1.8, BD);
      b.ell(10, 17.4, 6.6, 6.2, CANE[1]).ell(b.flip ? 10.4 : 9.4, 17, 4.6, 4.6, CANE[2]).ell(9, 8, 6.8, 6, CANE[1]).ell(b.flip ? 9.4 : 8.4, 7.2, 5.6, 4.8, CANE[2]).ell(3.4, 10, 3, 2.4, CANE[2]).ell(3, 9.4, 2, 1.4, CANE[3]);
      weave(b, 5, 15); b.ell(6, 8.4, 1.8, 2.2, BD).p(5, 8, '#ffffff').r(0, 9, 2, 1, BE).p(2, 11, BE).ell(10, 14.4, 5, 1.2, BD).ell(8.6, 17.6, 2.6, 3, BD).ell(6, 22, 3.8, 2, BD).ell(3.4, 21.6, 1.2, 1.2, CANE[1]).ell(16, 19, 1.4, 1.4, CANE[2]);
      b.line(5, 20, 1, 8, LEAFG[1]).line(6, 20, 2, 8, LEAFG[2]).r(0, 6, 3, 1, LEAFG[2]).r(2, 5, 2, 1, LEAFG[1]);
    }],
    b: [18, 24, (b) => {
      for (const x of [3, 15]) b.ell(x, 3.4, 2.6, 2.6, BD);
      b.ell(9, 17.4, 7, 6.2, CANE[1]).ell(8.4, 17, 5, 4.6, CANE[2]).ell(9, 8, 7.2, 6, CANE[1]).ell(8.4, 7.2, 6, 4.8, CANE[2]); weave(b, 4, 15);
      b.ell(9, 14.4, 6, 1.4, BD).ell(2.6, 17, 2, 3, BD).ell(15.4, 17, 2, 3, BD).ell(9, 20.4, 2, 1.8, CANE[3]).ell(4.4, 22.4, 2.8, 1.4, BD).ell(13.6, 22.4, 2.8, 1.4, BD).line(14, 14, 16, 9, LEAFG[1]).r(15, 8, 3, 1, LEAFG[2]);
    }],
  };
  /** 木头小鸭的两只轮子，从前头后头看都是两道窄边。 */
  const wheels = (b, d) => { for (const x of [0, 11]) b.r(x, 13, 3, 5, '#c8483a').r(x, 13, 1, 5, d ? '#ffffff' : '#f08a6a'); b.r(2, 13, 10, 2, WOOD).r(2, 13, 10, 1, WOODL); };
  V.mpwoodduck = {
    l: [14, 18, (b, f) => {
      const y = f === 1 ? 1 : 0; wheels(b, f % 2);
      b.ell(7, 9.4, 6, 4.4, '#e0a84e').ell(6.4, 8.6, 4.6, 3, '#f8d488').ell(1.8, 9.4, 1.6, 2.6, '#c8863a').ell(12.2, 9.4, 1.6, 2.6, '#c8863a').r(5, 5 + y, 4, 4, '#4f8f6a').r(4, 8, 6, 1, '#ffffff');
      b.ell(7, 3.4 + y, 3.2, 3, '#4f8f6a').ell(6.4, 2.4 + y, 1.8, 1.2, '#8fc89a').p(5, 3 + y, INK).p(9, 3 + y, INK).r(6, 4 + y, 3, 2, '#f0903a').r(6, 4 + y, 3, 1, '#ffc07a');
    }],
    r: [14, 18, (b, f) => {
      const y = f === 1 ? 1 : 0; wheels(b, f % 2);
      b.ell(7, 3.4 + y, 3.2, 3, '#4f8f6a').ell(6.4, 2.4 + y, 1.8, 1.2, '#8fc89a').r(5, 5 + y, 4, 2, '#4f8f6a').r(4, 6, 6, 1, '#ffffff');
      b.ell(7, 9.8, 6, 4.2, '#e0a84e').ell(6.4, 9, 4.6, 2.8, '#f8d488').ell(1.8, 9.6, 1.6, 2.6, '#c8863a').ell(12.2, 9.6, 1.6, 2.6, '#c8863a').r(6, 6, 3, 5, '#e0a84e').r(6, 6, 1, 5, '#f8d488').r(7, 5, 1, 2, '#c8863a');
    }],
  };
  V.sledstool = {
    l: [15, 28, (b) => {
      const SR = '#8a93a8', SL = '#dfe8f2';
      b.r(1, 9, 2, 17, SR).r(12, 9, 2, 17, SR).r(1, 25, 3, 2, SR).r(11, 25, 3, 2, SR).r(1, 25, 3, 1, SL).r(11, 25, 3, 1, SL).p(1, 23, SL).p(12, 23, SL).r(3, 20, 2, 5, WOOD).r(10, 20, 2, 5, WOODD);
      b.r(1, 16, 13, 5, '#c8483a').r(1, 20, 13, 1, '#8f2f2a').r(5, 18, 1, 2, '#8f2f2a').r(9, 18, 1, 2, '#8f2f2a'); deck(b, 1, 0, 13, 17, '#d8584a');
      b.r(2, 2, 11, 14, '#efe2c4').r(2, 2, 11, 1, '#fffaf0').r(2, 15, 11, 1, '#cdbb94').r(b.flip ? 12 : 2, 2, 1, 14, '#fffaf0').r(2, 7, 11, 2, '#5a86c8').r(2, 7, 11, 1, '#8fb0e0');
    }],
  };

  // ---------- 铺的：转九十度，花样照着竖过来画 ----------
  V.mat = {
    l: [30, 32, (b) => {
      b.r(2, 0, 26, 32, '#c8a85a').r(2, 1, 25, 30, '#e2c87e');
      for (let x = 3; x < 27; x += 2) b.r(x, 1, 1, 30, x % 4 === 3 ? '#d4b464' : '#ecd694');
      for (const y of [6, 16, 26]) b.r(2, y, 26, 1, '#b08a3e');
      for (let y = 0; y < 32; y += 2) b.p(1, y, '#d4b464').p(28, y + 1, '#c8a85a').p(29, y, '#d4b464').p(0, y + 1, '#e2c87e');
    }],
  };
  V.bluerug = {
    l: [31, 47, (b) => {
      const B1 = '#35568f', B2 = '#4f74b0', W = '#f4f8ff';
      b.r(1, 0, 29, 47, B1).r(2, 1, 27, 45, B2).r(4, 3, 23, 41, W).r(5, 4, 21, 39, B2);
      for (let y = 5; y < 43; y += 4) b.p(3, y, W).p(27, y, W); for (let x = 6; x < 26; x += 4) b.p(x, 2, W).p(x, 44, W);
      const flower = (x, y, r) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.ell(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, r * 0.52, r * 0.44, W); } b.ell(x, y, r * 0.5, r * 0.42, B2).p(x, y, W); };
      flower(15.5, 23.5, 6); for (const y of [10, 37]) { flower(10, y, 2.6); flower(21, y, 2.6); }
      for (const [x, y, d] of [[13, 15, 1], [18, 15, -1], [13, 32, 1], [18, 32, -1]]) b.r(x, y, 2, 1, W).p(x + d, y - 1, W).p(x - d, y + 1, W);
      for (let y = 0; y < 47; y += 2) b.p(0, y, W).p(30, y, W);
    }],
  };
  V.peonyrug = {
    l: [48, 62, (b) => {
      const R1 = '#8a2438', R2 = '#b8384a', Q = ['#f8c0c8', '#f090a0', '#e0607a', '#c03a5a'], X = 24, Y = 31;
      b.r(1, 0, 46, 62, '#5e1a2c').r(2, 1, 44, 60, R1).r(4, 3, 40, 56, GOLD).r(5, 4, 38, 54, R2).r(7, 6, 34, 50, dim(GOLD, 0.15)).r(8, 7, 32, 48, R1);
      for (let x = 8; x < 41; x += 5) b.r(x, 5, 2, 1, '#ffe48a').r(x, 56, 2, 1, '#ffe48a'); for (let y = 9; y < 54; y += 5) b.r(5, y, 1, 2, '#ffe48a').r(42, y, 1, 2, '#ffe48a');
      const leaf = (x, y, w, h, c) => b.ell(x, y, w, h, c).r(x - w + 1, y, w * 2 - 2, 1, lit(c, 0.3));
      leaf(24, 18, 4, 4, '#4f8c4a'); leaf(24, 45, 4, 4, '#4f8c4a'); leaf(13, 24, 4, 3, '#5f9c52'); leaf(35, 24, 4, 3, '#5f9c52'); leaf(13, 38, 4, 3, '#3f7440'); leaf(35, 38, 4, 3, '#3f7440');
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; b.ell(X + Math.cos(a) * 9, Y + Math.sin(a) * 7.6, 4.6, 3.8, i % 2 ? Q[2] : Q[1]); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.4; b.ell(X + Math.cos(a) * 5, Y + Math.sin(a) * 4, 3.4, 2.8, i % 2 ? Q[1] : Q[0]); }
      b.ell(X, Y, 3.6, 3, Q[3]).ell(X, Y - 0.4, 2.4, 1.8, GOLD).p(X - 1, Y - 1, '#fff3c0').p(X + 1, Y, '#fff3c0');
      for (const [x, y] of [[13, 12], [35, 12], [13, 50], [35, 50]]) b.ell(x, y, 3, 2.6, Q[1]).ell(x, y, 1.8, 1.4, Q[0]).p(x, y, GOLD);
      for (let y = 1; y < 62; y += 2) b.p(0, y, '#ffe48a').p(47, y, '#ffe48a');
    }],
  };
  V.moonrug = {
    l: [30, 48, (b) => {
      for (let x = 1; x < 30; x += 2) b.r(x, 0, 1, 3, '#f4e6c4').r(x, 45, 1, 3, '#f4e6c4');
      b.r(0, 3, 30, 42, '#a83a34').r(1, 4, 28, 40, '#f0b83c').r(2, 5, 26, 38, '#a83a34').r(5, 8, 20, 32, '#f0b83c').r(6, 9, 18, 30, '#2f4a86');
      for (let y = 7; y < 42; y += 5) b.r(3, y, 1, 2, '#fff3dc').r(26, y, 1, 2, '#fff3dc'); for (let x = 7; x < 24; x += 4) b.r(x, 6, 2, 1, '#fff3dc').r(x, 41, 2, 1, '#fff3dc');
      b.ell(15, 24, 7.4, 7.4, '#ffe9a8').ell(14, 23.4, 5, 6, '#fff8d8').ell(18, 22, 6.4, 6.4, '#2f4a86');
      for (const [x, y] of [[9, 12], [20, 13], [9, 35], [20, 35], [21, 24]]) b.r(x - 1, y, 3, 1, '#ffd65a').r(x, y - 1, 1, 3, '#ffd65a');
      for (let y = 5; y < 43; y += 2) b.r(2, y, 26, 1, 'rgba(40,20,50,.07)');
    }],
  };
  // ---------- 原来就有的那几件：q 是这会儿什么情形，见 art/room.js ----------
  const QUILT = '#5a86c8', quilt = (b, x, y, w, h) => b.r(x, y, w, h, QUILT).r(x, y, w, 1, lit(QUILT, 0.25)).r(x, y + h - 1, w, 1, dim(QUILT, 0.3));
  V.bed = {
    // 头在右手，脚在左手
    l: [32, 44, (b, f, q) => {
      b.r(28, 4, 4, 38, WOOD).r(28, 4, 4, 2, HI).r(28, 6, 1, 36, b.flip ? WOODD : WOODL).r(31, 6, 1, 36, b.flip ? WOODL : WOODD).r(28, 2, 4, 3, WOODL).r(28, 2, 4, 1, HI);
      b.r(2, 11, 27, 24, '#fff8e8').r(2, 35, 27, 2, '#d6cfc4').r(2, 37, 27, 4, WOOD).r(2, 37, 27, 1, HI).r(2, 40, 27, 1, WOODD);
      b.r(18, 13, 10, 19, '#ffffff').r(18, 13, 1, 19, '#e6dfd2').r(18, 31, 10, 1, '#d6cfc4').r(27, 13, 1, 19, '#e6dfd2');
      quilt(b, 2, 11, 14, 25); b.r(14, 11, 3, 25, '#fff8e8').r(13, 11, 1, 25, '#d6dcea');
      for (const x of [10, 5]) b.r(x, 11, 2, 25, '#f4ead2').r(x - 1, 11, 1, 25, dim(QUILT, 0.22));
      if (q.who) b.ell(8, 22, 6, 6, lit(QUILT, 0.28)).ell(8, 23.4, 6, 5.4, QUILT).r(5, 18, 2, 11, '#fffaf0').r(10, 18, 2, 11, '#fffaf0').put(G.Room.head(q.look, q.who === 'awake'), 14, 13);      // 鼓起来的被窝
      b.r(0, 14, 3, 28, WOOD).r(0, 14, 3, 2, HI).r(b.flip ? 2 : 0, 16, 1, 26, WOODL).r(b.flip ? 0 : 2, 16, 1, 26, WOODD).r(0, 41, 3, 3, WOODD).r(28, 41, 4, 3, WOODD);
    }],
    // 头冲着人：看得见床头的后背，和枕头上的后脑勺
    b: [30, 46, (b, f, q) => {
      b.r(0, 2, 30, 5, WOOD).r(0, 2, 30, 1, HI).r(0, 0, 3, 8, WOODD).r(27, 0, 3, 8, WOODD).r(0, 0, 3, 1, HI).r(27, 0, 3, 1, HI);
      b.r(2, 6, 26, 30, '#fff8e8'); quilt(b, 2, 6, 26, 19); for (const y of [11, 18]) b.r(2, y, 26, 2, '#f4ead2').r(2, y + 2, 26, 1, dim(QUILT, 0.22));
      b.r(2, 23, 26, 3, '#fff8e8').r(2, 23, 26, 1, '#d6dcea').r(5, 26, 20, 9, '#ffffff').r(5, 26, 1, 9, '#e6dfd2').r(24, 26, 1, 9, '#e6dfd2');
      if (q.who) { b.ell(15, 17, 8, 5, lit(QUILT, 0.28)).ell(15, 18.4, 8, 4, QUILT).r(8, 18, 14, 2, '#fffaf0'); b.g.drawImage(S.char(q.look).up[0], 0, 0, 16, 14, 7, 21, 16, 14); }
      b.r(2, 7, 1, 18, lit(QUILT, 0.25)).r(27, 7, 1, 18, dim(QUILT, 0.3));
      b.r(0, 32, 30, 12, WOOD).r(2, 30, 26, 3, WOODL).r(2, 30, 26, 1, HI).r(0, 43, 30, 1, WOODD); panel(b, 5, 35, 20, 6, WOOD); b.r(0, 30, 3, 16, WOODD).r(27, 30, 3, 16, WOODD).r(0, 29, 3, 2, HI).r(27, 29, 3, 2, HI).r(0, 31, 1, 15, WOOD).r(27, 31, 1, 15, WOOD);
    }],
  };
  /** 桌上那盏油灯、那只茶缸，脚底在 (x, y)。 */
  const lampOn = (b, x, y) => b.r(x, y - 2, 6, 2, PAL.iron).r(x + 1, y - 10, 4, 8, '#ffe9a0').r(x + 2, y - 9, 2, 6, '#fff8dc').r(x + 2, y - 6, 2, 2, '#ffb04a').r(x, y - 11, 6, 1, PAL.iron).r(x + 2, y - 13, 2, 2, PAL.iron);
  const mug = (b, x, y) => b.r(x, y - 5, 4, 5, '#4aa3a0').r(x, y - 5, 4, 1, '#8fd8d0').p(x - 1, y - 3, '#4aa3a0').r(x + 1, y - 4, 2, 1, '#6b422c');
  V.table = {
    l: [15, 43, (b, f, q) => {
      b.r(1, 33, 3, 9, WOODD).r(11, 33, 3, 9, WOODD).r(1, 33, 1, 9, WOOD); b.r(0, 30, 15, 4, WOOD).r(0, 33, 15, 1, WOODD); deck(b, 0, 7, 15, 24, WOODL); grain(b, 4, 12, 7, WOODL); grain(b, 10, 20, 7, WOODL);
      lampOn(b, 5, 14); mug(b, 8, 29);
      if (q.note === 'letter') b.r(3, 17, 9, 7, '#fffdf4').r(3, 23, 9, 1, '#d6c49a').line(3, 17, 7, 20, '#d6c49a').line(11, 17, 8, 20, '#d6c49a').r(7, 19, 1, 2, '#d8404a');
      else if (q.note) { b.r(3, 16, 7, 6, '#fffdf4').r(4, 18, 5, 1, '#b9a58a').r(4, 20, 4, 1, '#b9a58a').p(6, 16, '#d8404a'); if (q.note === 'notes') b.r(6, 21, 7, 5, '#ffeeb0').r(7, 23, 5, 1, '#b98f4a').p(9, 21, '#4f8fb8'); }
    }],
    b: [32, 27, (b, f, q) => {
      b.r(2, 18, 3, 8, WOODD).r(27, 18, 3, 8, WOODD).r(2, 18, 1, 8, WOOD).r(0, 8, 32, 9, WOODL).r(0, 8, 32, 1, HI).r(0, 17, 32, 5, WOOD).r(0, 17, 32, 1, dim(WOOD, 0.1)).r(0, 21, 32, 1, WOODD).r(4, 18, 24, 2, dim(WOOD, 0.2));      // 后头多一条横板
      for (let x = 4; x < 28; x += 9) b.r(x, 14, 5, 1, dim(WOODL, 0.14));
      if (q.note === 'letter') b.r(9, 9, 12, 7, '#fffdf4').r(9, 9, 12, 1, '#d6c49a').line(9, 15, 14, 12, '#d6c49a').line(20, 15, 15, 12, '#d6c49a').r(14, 11, 2, 3, '#d8404a');
      else if (q.note) { b.r(15, 9, 7, 7, '#fffdf4').r(16, 13, 5, 1, '#b9a58a').r(17, 11, 4, 1, '#b9a58a').p(18, 15, '#d8404a'); if (q.note === 'notes') b.r(7, 9, 7, 7, '#ffeeb0').r(8, 13, 5, 1, '#b98f4a').p(10, 15, '#4f8fb8'); }
      lampOn(b, 24, 14); mug(b, 3, 13);
    }],
  };
  V.shelf = {
    l: [15, 49, (b) => {
      face(b, 2, 15, 13, 33, WOOD); panel(b, 5, 19, 7, 11, WOOD); panel(b, 5, 34, 7, 10, WOOD); b.r(0, 15, 2, 33, '#4a2c22');
      for (let k = 0; k < 3; k++) { const y = 17 + k * 10, c = BOOKS[(k * 3 + 1) % 7]; b.r(0, y + 1, 2, 7, c).r(0, y + 1, 1, 7, lit(c, 0.4)).r(0, y + 3, 2, 1, '#fff3d0').r(0, y + 8, 3, 2, WOODL).r(0, y + 9, 3, 1, WOODD); }
      deck(b, 0, 0, 15, 16, WOODL); grain(b, 4, 3, 10, WOODL); b.ell(8.5, 7.6, 4, 3, '#4f8fb8').ell(8, 7, 2.8, 1.8, '#8fc4e0').r(12, 6, 2, 1, '#4f8fb8').r(12, 9, 2, 1, '#4f8fb8').p(6, 7, INK);      // 顶上一只瓷鱼
    }],
    b: [16, 35, (b) => {
      face(b, 0, 0, 16, 34, WOOD); b.r(0, 0, 16, 1, HI); for (const x of [5, 10]) b.r(x, 2, 1, 30, dim(WOOD, 0.3)).r(x + 1, 2, 1, 30, lit(WOOD, 0.14));
      for (const y of [7, 25]) b.r(1, y, 14, 3, WOODL).r(1, y, 14, 1, HI).r(1, y + 2, 14, 1, WOODD).p(3, y + 1, WOODD).p(12, y + 1, WOODD); b.p(7, 17, WOODD).p(8, 17, dim(WOOD, 0.4));
    }],
  };
  const CB = '#a8683c', CL = '#6b422c';
  /** 橱顶上摞的头饰匣子。 */
  const boxes = (b, x, y) => b.r(x, y, 7, 5, '#c8304a').r(x, y, 7, 1, '#f0566a').r(x + 3, y, 1, 5, '#ffd04a');
  V.wardrobe = {
    l: [17, 55, (b, f, q) => {
      face(b, 2, 22, 15, 30, CB); panel(b, 5, 26, 9, 9, CB); panel(b, 5, 38, 9, 10, CB); b.r(2, 49, 15, 3, CL).r(2, 49, 15, 1, WOODL).r(3, 52, 3, 2, CL).r(13, 52, 3, 2, CL);
      b.r(0, 22, 2, 27, '#4a2c22').r(0, 24, 2, 13, '#e2503c').r(0, 24, 1, 13, '#ff8a6a').r(0, 37, 3, 3, '#e2503c').r(0, 41, 1, 6, WOODL);                         // 门缝里露着红裙子
      deck(b, 0, 5, 17, 16, WOODL); b.r(0, 20, 17, 2, CL).r(0, 20, 17, 1, WOOD); b.r(8, 11, 5, 5, '#4a8fae').r(8, 11, 5, 1, '#8fcbe0'); boxes(b, 4, 5);
      if (q.fresh) b.r(2, 30, 15, 2, '#e2483a').r(2, 30, 15, 1, '#ff7a66').r(0, 30, 2, 2, '#c8304a');
    }],
    b: [18, 40, (b, f, q) => {
      boxes(b, 8, 1); b.r(3, 3, 5, 3, '#4a8fae').r(3, 3, 5, 1, '#8fcbe0'); b.r(0, 6, 18, 3, WOODL).r(0, 6, 18, 1, HI).r(0, 8, 18, 1, CL); face(b, 1, 9, 16, 28, CB);
      for (const x of [6, 11]) b.r(x, 10, 1, 24, dim(CB, 0.3)).r(x + 1, 10, 1, 24, lit(CB, 0.14)); for (const y of [14, 28]) b.r(2, y, 14, 2, WOODL).r(2, y, 14, 1, HI).p(4, y + 1, CL).p(13, y + 1, CL);
      b.r(1, 34, 16, 3, CL).r(1, 34, 16, 1, WOODL).r(2, 37, 3, 2, CL).r(13, 37, 3, 2, CL); if (q.fresh) b.r(1, 20, 16, 2, '#e2483a').r(1, 20, 16, 1, '#ff7a66');
    }],
  };

  Object.assign(A.kit, { face, deck, panel, grain });       // 后头那几件家具也这么画
  A.sides(V);
})(globalThis.G = globalThis.G || {});
