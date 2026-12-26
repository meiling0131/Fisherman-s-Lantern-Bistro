// 小屋里的家具、墙纸和地板：一件一个画法，跟原来那间屋子一个画风（斜着往下看，左上来的光，深色描边）。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, TILE = G.TILE;
  const A = (G.DecorArt = {});
  const memo = Px.memo(), { out } = Px;
  const { lit, dim, mix } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', HI = '#ecc48a', GOLD = '#f2c84a', RED = '#d8404a', INK = PAL.line;
  const BAM = '#d8c06a', BAML = '#f0e09a', BAMD = '#9a8236';                    // 竹子
  const ROSE = '#8f4a38', ROSEL = '#b8694c', ROSED = '#5e2c2a';                 // 红木
  const F = PAL.fire;

  /** 一块木面：上头一道亮边，底下一道暗边。 */
  const plank = (b, x, y, w, h, col) => b.r(x, y, w, h, col).r(x, y, w, 1, lit(col, 0.4)).r(x, y + h - 1, w, 1, dim(col, 0.35));
  /** 两条腿。 */
  const legs = (b, x0, x1, y, h, col, w = 2) => b.r(x0, y, w, h, col).r(x1 - w, y, w, h, col).r(x0, y, 1, h, lit(col, 0.25));
  /** 一只坛子、罐子：肚子、脖子、左边的亮光。 */
  function jar(b, cx, top, w, h, col) {
    const cy = top + h * 0.55, rx = w / 2;
    b.ell(cx, cy, rx, h * 0.46, col).ell(cx, top + h - 2.5, rx * 0.66, 2.5, dim(col, 0.3)).ell(cx + rx * 0.35, cy + 1, rx * 0.6, h * 0.36, dim(col, 0.16)).ell(cx - rx * 0.1, cy, rx * 0.78, h * 0.38, col);
    b.ell(cx, top + 2, rx * 0.72, 2, dim(col, 0.4)).ell(cx, top + 1.4, rx * 0.72, 1.6, lit(col, 0.3));
    b.r(cx - rx * 0.62, cy - h * 0.2, 1, h * 0.34, lit(col, 0.55)).r(cx - rx * 0.62 + 1, cy - h * 0.26, 1, 3, lit(col, 0.4));
  }
  /** 小花：四瓣一蕊。 */
  const bloom = (b, x, y, col, eye) => b.p(x, y - 1, col).p(x - 1, y, col).p(x + 1, y, col).p(x, y + 1, col).p(x, y, eye || GOLD);
  /** 冒的热气，k 是第几帧。 */
  const steam = (b, x, y, k) => { for (let i = 0; i < 3; i++) b.p(x + ((i + k) % 2 ? 1 : 0), y - i * 2, i === 2 ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.8)').p(x + ((i + k) % 2 ? 1 : 0), y - i * 2 - 1, 'rgba(255,255,255,0.6)'); };

  /** 五乘五的小字，一行一个二进制数：写在字画、春联上。 */
  const GLYPH = { 山: [4, 21, 21, 21, 31], 水: [4, 21, 14, 21, 4], 人: [4, 4, 10, 10, 17], 天: [31, 4, 31, 10, 17], 上: [4, 7, 4, 4, 31], 中: [4, 31, 21, 31, 4], 月: [15, 9, 15, 9, 19], 火: [4, 21, 14, 10, 17], 木: [4, 31, 14, 21, 4], 日: [15, 9, 15, 9, 15], 大: [4, 31, 4, 10, 17], 小: [4, 21, 21, 4, 12], 王: [31, 4, 14, 4, 31], 一: [0, 0, 31, 0, 0] };
  const write = (b, text, x, y, col, step = 6) => [...text].forEach((ch, i) => GLYPH[ch].forEach((row, r) => { for (let c = 0; c < 5; c++) if ((row >> (4 - c)) & 1) b.p(x + c, y + i * step + r, col); }));

  // ---------- 家具 ----------
  // 名字: [宽, 高, 画法(b, 帧), 眼下是哪一帧(o, 时间秒)]。底边贴着占的那几格的下沿；o.t 是碰过以后过了几秒，o.n 碰过几回，o.put.off 熄着。
  const ART = {};
  const live = (o, secs) => o.t < secs;                                        // 刚碰过，还在动

  // 家常
  ART.stool = [15, 14, (b) => {
    legs(b, 1, 14, 5, 9, BAMD); legs(b, 4, 11, 6, 7, dim(BAMD, 0.25)); b.r(2, 9, 11, 1, BAMD);
    b.ell(7.5, 4.8, 7.5, 3.6, BAMD).ell(7.5, 3.8, 7.5, 3.6, BAM).ell(7.5, 3.6, 6.4, 2.8, BAML);
    for (let x = 3; x < 13; x += 3) b.r(x, 1 + (x < 4 || x > 11 ? 1 : 0), 1, 5, BAM);
  }];
  ART.ricejar = [16, 23, (b, f) => {
    const y = f ? 5 : 3;
    jar(b, 8, y, 16, 23 - y, '#5f8296');
    for (let i = 0; i < 5; i++) b.r(8 - i - 1, y + 7 + i, 2 + i * 2, 1, RED).r(8 - i - 1, y + 16 - i, 2 + i * 2, 1, RED);                     // 斗方红纸，上头一个「米」
    b.r(7, y + 9, 1, 6, '#ffe9a0').r(5, y + 11, 5, 1, '#ffe9a0').p(5, y + 9, '#ffe9a0').p(9, y + 9, '#ffe9a0').p(6, y + 13, '#ffe9a0').p(5, y + 14, '#ffe9a0').p(8, y + 13, '#ffe9a0').p(9, y + 14, '#ffe9a0');
    if (f) b.ell(8, y + 1.6, 5, 1.4, '#fffaf0').p(5, y + 1, '#ffffff').p(10, y + 1, '#ffffff');
    const l = f ? 0 : 2;
    b.ell(8 + (f ? 2 : 0), l + 1.6, 6.6, 2, WOODD).ell(8 + (f ? 2 : 0), l + 1, 6.6, 1.8, WOODL).r(7 + (f ? 2 : 0), l - 1, 2, 1, WOOD);
  }, (o) => (live(o, 1.4) ? 1 : 0)];
  ART.vat = [16, 22, (b, f) => {
    jar(b, 8, 6, 16, 16, '#7a4a34');
    b.r(1, 12, 14, 1, dim('#7a4a34', 0.25)).r(2, 14, 1, 4, lit('#7a4a34', 0.4));
    if (f) {                                                                    // 掀开斗笠，拿木棍搅
      b.ell(8, 7.4, 5.6, 1.6, '#3a1c18').ell(7 + (f % 2) * 2, 7.2, 2.4, 0.8, '#6b3420');
      b.line(8 + (f % 2) * 2, 7, 12 - (f % 2), 0, WOODD).line(9 + (f % 2) * 2, 7, 13 - (f % 2), 0, WOODL);
    } else {
      for (let i = 0; i < 6; i++) b.r(8 - 1 - Math.round(i * 1.3), 1 + i, 2 + Math.round(i * 2.6), 1, i % 2 ? '#d9b45a' : '#edcf80');
      b.r(0, 7, 16, 1, '#b98f3c').r(7, 0, 2, 1, '#b98f3c').line(8, 1, 13, 6, '#b98f3c').line(7, 1, 3, 6, '#f8e4a8');
    }
  }, (o, t) => (live(o, 1.8) ? 1 + Math.floor(t * 5) % 2 : 0)];
  ART.teatable = [32, 20, (b, f) => {
    legs(b, 1, 31, 12, 8, ROSED); b.r(3, 13, 26, 2, ROSED);
    b.r(0, 7, 32, 6, ROSE).r(0, 6, 32, 5, ROSEL).r(0, 6, 32, 1, lit(ROSEL, 0.45)).r(2, 8, 28, 2, dim(ROSEL, 0.12));
    b.ell(16, 6.4, 4.6, 3.6, '#8a5a44').ell(15, 5.4, 2.6, 1.8, '#b98468').r(14, 2, 4, 1, '#6b4030').p(15, 1, '#6b4030').p(16, 1, '#b98468').line(20, 6, 23, 3, '#8a5a44').r(10, 4, 1, 4, '#6b4030').r(11, 3, 1, 1, '#6b4030').r(11, 8, 1, 1, '#6b4030');
    for (const x of [4, 25]) b.r(x, 6, 4, 3, '#f4f8ff').r(x, 6, 4, 1, '#8a5a34').r(x, 8, 4, 1, '#c4d2e6');
  }, (o, t) => (live(o, 4) ? 1 + Math.floor(t * 4) % 2 : 0), (b, f) => { if (f) { steam(b, 5, 4, f); steam(b, 26, 4, f + 1); } }];
  ART.bench = [32, 14, (b) => {
    legs(b, 3, 29, 5, 9, WOODD, 3); legs(b, 6, 26, 6, 6, dim(WOODD, 0.25)); b.r(5, 9, 22, 1, WOODD);
    b.r(0, 1, 32, 5, WOOD).r(0, 0, 32, 4, WOODL).r(0, 0, 32, 1, HI).r(4, 2, 9, 1, dim(WOODL, 0.16)).r(18, 2, 10, 1, dim(WOODL, 0.16)).r(0, 5, 32, 1, WOODD);
  }];
  ART.mill = [30, 26, (b, f) => {
    const S1 = '#a9a4a4', S2 = '#c9c4c0', S3 = '#7f7a80';
    legs(b, 4, 26, 18, 8, WOODD, 3); b.r(6, 20, 18, 2, WOOD);
    b.ell(15, 17, 15, 5.4, S3).ell(15, 15.4, 15, 5.2, S1).ell(15, 15, 13, 4.2, dim(S1, 0.18)).r(26, 16, 3, 5, S3);                          // 底盘，出一个嘴
    b.r(5, 7, 20, 7, S1).ell(15, 13.6, 10, 3.8, S3).r(5, 7, 20, 6, S1).ell(15, 13, 10, 3.6, S1).ell(15, 7, 10, 3.8, S2).ell(13, 6.4, 6, 2, lit(S2, 0.5));
    b.ell(15, 7, 2.4, 1.2, '#4a4450');
    const a = f * Math.PI / 2, hx = Math.round(15 + Math.cos(a) * 9), hy = Math.round(7 + Math.sin(a) * 3);
    for (let i = 0; i < 4; i++) { const q = a + 0.7 + i * Math.PI / 2; b.line(15 + Math.cos(q) * 4, 7 + Math.sin(q) * 1.6, 15 + Math.cos(q) * 8, 7 + Math.sin(q) * 3, S3); }
    b.r(hx - 1, hy - 7, 2, 7, WOODD).r(hx - 1, hy - 7, 1, 7, WOODL);
    for (let x = 6; x < 25; x += 3) b.r(x + (f % 2), 11 + (x > 10 && x < 20 ? 2 : 0), 1, 3, S3);
    if (f) b.p(7, 17, '#fff2c0').p(12, 19, '#fff2c0').p(20, 19, '#fff2c0').p(27, 19, '#fff2c0');
  }, (o, t) => (live(o, 2.4) ? Math.floor(t * 7) % 4 : 0)];
  ART.vanity = [30, 38, (b) => {
    legs(b, 1, 29, 30, 8, ROSED);
    b.r(0, 22, 30, 11, ROSE).r(0, 18, 30, 5, ROSEL).r(0, 18, 30, 1, lit(ROSEL, 0.5)).r(0, 32, 30, 1, ROSED);
    for (const x of [2, 11, 20]) b.r(x, 24, 8, 7, ROSED).r(x + 1, 25, 6, 5, '#a85a42').r(x + 3, 27, 2, 1, GOLD);
    b.r(10, 17, 10, 3, ROSED).r(14, 14, 2, 4, ROSED);                                                                                            // 铜镜
    b.ell(15, 8, 9, 8, ROSED).ell(15, 8, 8, 7.2, GOLD).ell(15, 8, 6.8, 6, '#bfe0e4').ell(13, 6, 3, 2.4, '#e8f8fa').line(17, 12, 20, 8, '#e8f8fa').p(15, 0, RED).p(14, 0, RED).p(15, 1, GOLD);
    b.r(3, 15, 4, 4, '#f4f8ff').r(3, 15, 4, 1, '#c4d2e6').p(4, 17, '#5a86c8').p(6, 17, '#5a86c8'); bloom(b, 5, 13, '#f29aa6'); b.p(5, 14, '#6fa85a');
    b.r(23, 17, 4, 2, '#e2634a').r(23, 16, 4, 1, '#f08a6a').r(22, 20, 6, 1, '#f0dcae').p(22, 21, '#f0dcae').p(24, 21, '#f0dcae').p(26, 21, '#f0dcae');      // 胭脂盒、梳子
  }];
  ART.stovelet = [32, 34, (b, f) => {
    const W1 = '#f0e2c4', W2 = '#d8c49a';
    b.r(0, 14, 32, 20, W2).r(0, 14, 31, 18, W1).r(0, 12, 32, 5, '#b98a6a').r(0, 12, 32, 1, '#dcb090').r(0, 16, 32, 1, '#8a5a44').r(0, 32, 32, 2, '#a89c8e');
    for (const [x, y] of [[2, 19], [24, 20], [26, 27], [3, 28]]) b.r(x, y, 4, 2, '#c56a4a').r(x, y, 4, 1, '#e08a68');
    b.r(11, 21, 11, 10, '#8a5a44').ell(16.5, 22, 5.5, 3.4, '#8a5a44').r(12, 22, 9, 9, '#2a1c24').ell(16.5, 22.6, 4.5, 2.6, '#2a1c24');
    if (f) { b.r(13, 28, 7, 3, F[3]).r(14, 26 - (f % 2), 5, 4, F[2]).r(15 + (f % 2), 25, 2, 4, F[1]).p(16, 29, F[0]).p(13 + (f % 2) * 6, 26, F[2]); }
    else b.r(13, 29, 7, 2, '#4a3a3a').p(15, 29, '#6a5a5a');
    b.ell(16, 11.6, 11, 4, '#2f2b38').ell(16, 10.4, 11, 3.6, '#5b5866').ell(16, 10, 9.4, 2.8, f ? '#e8b060' : '#8a6a4a').ell(13, 9.4, 4, 1, f ? '#ffd890' : '#a8845c');      // 锅，里头炖着
    if (f) b.p(12 + f, 10, '#fff2c0').p(19 - f, 9, '#fff2c0').p(16, 11, '#6fb55a').p(21, 10, '#e2634a');
    b.r(3, 8, 5, 5, '#5a86c8').r(3, 8, 5, 1, '#9ab8e8').r(4, 7, 3, 1, '#d6e4f8').r(26, 6, 1, 7, WOODL).r(28, 5, 1, 8, WOODL);
  }, (o, t) => (o.put.off ? 0 : 1 + Math.floor(t * 5) % 2), (b, f) => { if (f) { steam(b, 12, 6, f); steam(b, 19, 5, f + 1); } }];
  ART.bookcase = [30, 45, (b) => {
    const COL = ['#5a86c8', '#d8604a', '#4aa3a0', '#f0a43c', '#8b6fc0', '#6fb55a', '#f4ead2'];
    b.r(0, 0, 30, 44, WOOD).r(0, 0, 30, 2, WOODL).r(0, 0, 30, 1, HI).r(0, 0, 1, 44, WOODL).r(29, 0, 1, 44, WOODD).r(2, 3, 26, 38, '#4a2c22').r(1, 43, 28, 2, WOODD);
    for (let k = 0; k < 4; k++) {
      const y = 11 + k * 10;
      b.r(1, y, 28, 2, WOODL).r(1, y + 1, 28, 1, WOODD);
      if (k === 1) {                                                                                                                            // 一格卷轴，一只小瓶
        for (const [x, up] of [[3, 0], [8, 0], [13, 0], [5, 4], [10, 4]]) b.r(x, y - 4 - up, 4, 4, '#f0dcae').r(x, y - 4 - up, 4, 1, '#fff3d0').r(x + 1, y - 3 - up, 2, 2, '#a8703f').r(x + 3, y - 4 - up, 1, 4, '#b98f5c');
        b.r(21, y - 5, 5, 5, '#f4f8ff').r(21, y - 5, 1, 5, '#ffffff').r(22, y - 3, 3, 1, '#5a86c8').r(22, y - 6, 3, 1, '#c4d2e6').p(23, y - 7, '#6fa85a'); bloom(b, 23, y - 8, '#f29aa6');
        continue;
      }
      for (let x = 2, i = k * 5; x < 27; i++) {
        const flat = i % 9 === 4, h = 5 + ((i * 3) % 3), col = COL[(i * 3 + k) % 7];
        if (flat && x < 21) { b.r(x, y - 2, 6, 2, col).r(x, y - 4, 6, 2, COL[(i + 2) % 7]).r(x, y - 2, 6, 1, lit(col, 0.4)).r(x, y - 4, 6, 1, lit(COL[(i + 2) % 7], 0.4)); x += 7; continue; }
        b.r(x, y - h, 2, h, col).r(x, y - h, 1, h, lit(col, 0.35)).p(x, y - h + 2, '#fff3d0'); x += i % 5 === 3 ? 3 : 2;
      }
    }
  }];
  /** 几扇折着的屏风。draw(b, x, y, i) 画每一扇的画心（8 宽 25 高）。 */
  function folding(b, n, frame, draw) {
    for (let i = 0; i < n; i++) {
      const w = 46 / n, x = Math.round(i * w), up = i % 2 ? 0 : 2, pw = Math.round((i + 1) * w) - x;
      b.r(x, up, pw, 36, dim(frame, 0.3)).r(x, up, pw - 1, 36, frame).r(x, up, pw, 1, lit(frame, 0.45)).r(x, up, 1, 36, lit(frame, 0.25));
      b.g.save(); b.g.beginPath(); b.g.rect(x + 2, up + 3, pw - 4, 25); b.g.clip();                                                          // 画心画多大是多大，不压到框上
      draw(b, x + 2, up + 3, i, pw - 4);
      b.g.restore();
      b.r(x + 2, up + 30, pw - 4, 4, dim(frame, 0.2)).r(x + 3, up + 31, pw - 6, 1, lit(frame, 0.2)).r(x, up + 36, 2, 2, dim(frame, 0.4)).r(x + pw - 2, up + 36, 2, 2, dim(frame, 0.4));
    }
  }
  ART.screen = [46, 38, (b) => {
    folding(b, 4, ROSE, (q, x, y, i, w) => {
      q.r(x, y, w, 25, '#f6eccf');
      for (let k = 0; k < w; k++) {                                                                                                           // 远山、近水，四扇连着
        const u = i * 11 + k, h = Math.round(7 + 4 * Math.sin(u / 4.2) + 2 * Math.sin(u / 1.7));
        q.r(x + k, y + 14 - h, 1, h, '#a8c4bc').r(x + k, y + 14 - h, 1, 2, '#6f9c94').r(x + k, y + 14, 1, 11, '#b8dce0').p(x + k, y + 16 + ((u * 3) % 8), '#ffffff');
      }
      if (i === 0) q.r(x + 1, y + 12, 1, 11, '#6b4a34').ell(x + 2, y + 11, 3, 2.4, '#5f9a5a').ell(x + 4, y + 14, 2.4, 1.6, '#7ab56a');
      if (i === 1) q.ell(x + 4, y + 4, 2, 2, '#e2634a');
      if (i === 2) q.r(x + 1, y + 19, 6, 2, '#8a5630').r(x + 3, y + 13, 1, 6, '#8a5630').r(x + 4, y + 14, 3, 4, '#ffffff');
      if (i === 3) q.r(x + 5, y + 14, 1, 9, '#6b4a34').ell(x + 5, y + 13, 2.6, 2, '#f0a0a8').ell(x + 3, y + 16, 2, 1.4, '#f8c0c4').p(x + 1, y + 20, '#f0a0a8');
    });
  }];
  ART.daybed = [32, 24, (b) => {
    // 躺椅，头朝左：高靠背斜着下来，前头一截搁脚
    b.line(4, 21, 12, 13, BAMD).line(5, 21, 13, 13, BAMD).line(28, 22, 20, 14, BAMD).line(27, 22, 19, 14, BAMD).line(3, 22, 16, 22, BAMD).line(16, 22, 29, 22, BAMD);
    for (let i = 0; i < 12; i++) b.r(1 + i, 2 + i, 1, 8, i % 3 === 1 ? BAM : BAML).p(1 + i, 2 + i, '#fff6c8').p(1 + i, 10 + i > 21 ? 21 : 10 + i, BAMD);
    for (let i = 0; i < 18; i++) b.r(13 + i, 13 + (i > 12 ? 1 : 0), 1, 6, i % 3 === 1 ? BAM : BAML).p(13 + i, 13 + (i > 12 ? 1 : 0), '#fff6c8').p(13 + i, 19 + (i > 12 ? 1 : 0), BAMD);
    b.r(1, 1, 3, 3, BAM).r(2, 4, 7, 4, '#6fa8c0').r(2, 4, 7, 1, '#a8d4e4').r(3, 7, 6, 1, '#4a7f98');                                             // 枕头
    b.r(10, 10, 10, 2, BAM).r(10, 10, 10, 1, '#fff6c8').r(11, 12, 1, 3, BAMD).r(18, 12, 1, 2, BAMD);
  }];
  ART.couch = [46, 30, (b) => {
    const P = '#c8566a', PL = '#e88a92';
    for (const x of [2, 40]) b.r(x, 24, 4, 6, ROSED).r(x, 24, 1, 6, ROSEL);
    b.r(0, 19, 46, 7, ROSE).r(0, 19, 46, 1, ROSEL).r(0, 25, 46, 1, ROSED).r(8, 21, 30, 3, ROSED); for (let x = 10; x < 37; x += 5) b.p(x, 22, GOLD).p(x + 1, 22, GOLD);
    b.r(0, 2, 5, 19, ROSE).r(0, 2, 1, 19, ROSEL).ell(3, 2.4, 3.4, 2.4, ROSEL).p(2, 2, GOLD);                                                   // 左头一只高扶手
    b.r(5, 5, 34, 9, ROSED).r(6, 6, 32, 7, P).r(6, 6, 32, 1, PL); for (let x = 9; x < 38; x += 7) bloom(b, x, 9, '#ffd0c8');
    for (let i = 0; i < 6; i++) b.r(39 + i, 6 + i * 2, 1, 14 - i * 2, i ? ROSE : ROSED);
    b.r(5, 13, 40, 7, PL).r(5, 13, 40, 1, '#ffc0bc').r(5, 18, 40, 2, P); for (let x = 11; x < 44; x += 8) bloom(b, x, 16, '#fff0dc', '#c8566a');
    b.ell(9, 11.6, 5, 4.2, GOLD).ell(8.4, 10.6, 3.6, 2.6, '#ffe48a').p(5, 15, RED).p(13, 14, RED).p(9, 12, '#d8903a');                            // 靠枕
  }];
  ART.curio = [30, 46, (b) => {
    const back = '#4a2824';
    b.r(0, 0, 30, 45, ROSE).r(0, 0, 30, 2, ROSEL).r(0, 0, 30, 1, lit(ROSEL, 0.5)).r(0, 0, 1, 45, ROSEL).r(29, 0, 1, 45, ROSED).r(2, 44, 3, 2, ROSED).r(25, 44, 3, 2, ROSED);
    const box = (x, y, w, h) => b.r(x, y, w, h, back).r(x, y + h, w, 1, ROSEL);
    box(2, 3, 10, 12); box(14, 3, 14, 8); box(2, 17, 7, 10); box(11, 17, 8, 14); box(14, 13, 5, 3); box(21, 13, 7, 12); box(2, 29, 7, 10); box(11, 33, 17, 6); box(21, 27, 7, 4);
    b.ell(7, 11, 3, 3.4, '#f4f8ff').r(6, 5, 2, 4, '#f4f8ff').r(5, 5, 4, 1, '#c4d2e6').r(5, 11, 4, 1, '#5a86c8').p(5, 9, '#ffffff');               // 青花瓶
    b.r(16, 9, 10, 2, '#8a5630').ell(21, 6.6, 4, 2, '#6fb09a').ell(20, 6, 2, 1, '#a8dcc8').p(25, 5, '#6fb09a').p(17, 5, '#6fb09a');                  // 玉船
    b.ell(5, 23, 2.6, 3, '#e2634a').p(4, 21, '#ffb09a').r(4, 19, 3, 1, '#ffd24a');                                                                  // 红漆葫芦
    b.r(14, 27, 2, 3, '#8a5630').ell(15, 23, 3, 4, '#ffc22e').ell(14, 22, 1.6, 2, '#ffe88a').r(13, 30, 4, 1, '#8a5630');                              // 金蛋
    b.r(22, 22, 5, 3, '#8b6fc0').r(23, 17, 3, 5, '#8b6fc0').r(23, 17, 1, 5, '#b8a0e0').p(24, 15, '#f29aa6').p(23, 16, '#6fa85a').p(25, 16, '#6fa85a');
    b.ell(5, 36, 2.8, 2.4, '#4aa3a0').ell(4.4, 35, 1.4, 1, '#a0e0d8').r(4, 33, 3, 1, '#4aa3a0');
    b.r(13, 36, 5, 3, '#f0dcae').r(13, 36, 5, 1, '#fff3d0').r(20, 35, 1, 4, '#f4ead2').r(22, 34, 2, 5, '#d8604a').r(24, 35, 2, 4, '#5a86c8').r(22, 28, 5, 3, '#ffd6dc').p(23, 28, '#ffffff').p(25, 29, '#e8a0b0');
  }];

  // 好玩的
  ART.rocker = [24, 32, (b, f) => {
    const d = f - 1;                                                           // f：0 往后仰 1 正中 2 往前倾
    b.line(1, 27 + (d < 0 ? 1 : 0), 6, 30, WOODD).line(6, 30, 17, 30, WOODD).line(17, 30, 22, 27 + (d > 0 ? 1 : 0), WOODD).line(1, 28 + (d < 0 ? 1 : 0), 6, 31, WOOD).line(6, 31, 17, 31, WOOD).line(17, 31, 22, 28 + (d > 0 ? 1 : 0), WOOD);
    b.r(4, 19, 2, 11, WOODD).r(18, 19, 2, 11, WOODD).r(8, 21, 1, 8, dim(WOODD, 0.2)).r(15, 21, 1, 8, dim(WOODD, 0.2));
    const x = d;
    b.r(3 + x, 2, 2, 18, WOOD).r(19 + x, 2, 2, 18, WOOD).r(3 + x, 2, 1, 18, WOODL).r(3 + x, 1, 18, 4, WOODL).r(3 + x, 1, 18, 1, HI).r(6 + x, 0, 12, 1, HI).r(3 + x, 4, 18, 1, WOODD);
    for (let i = 0; i < 4; i++) b.r(7 + i * 3 + x, 5, 1, 12, WOODL).r(8 + i * 3 + x, 5, 1, 12, WOODD);
    b.r(1 + (x >> 1), 13, 3, 2, WOODL).r(20 + (x >> 1), 13, 3, 2, WOODL).r(1 + (x >> 1), 15, 2, 5, WOOD).r(21 + (x >> 1), 15, 2, 5, WOOD);
    b.r(3, 17, 18, 5, '#4f7fa8').r(3, 16, 18, 4, '#7fb0d0').r(3, 16, 18, 1, '#b8dcec').r(3, 21, 18, 1, '#35607f'); for (const q of [6, 12, 18]) b.p(q, 18, '#ffffff');
  }, (o, t) => (o.busy || live(o, 0.4) ? [0, 1, 2, 1][Math.floor(t * 3) % 4] : 1)];
  ART.swing = [32, 50, (b, f) => {
    b.r(1, 4, 3, 46, WOOD).r(1, 4, 1, 46, WOODL).r(3, 4, 1, 46, WOODD).r(28, 4, 3, 46, WOOD).r(28, 4, 1, 46, WOODL).r(30, 4, 1, 46, WOODD).r(0, 47, 5, 3, WOODD).r(27, 47, 5, 3, WOODD);
    plank(b, 0, 1, 32, 4, WOOD); b.r(0, 1, 32, 1, HI);
    const y = [40, 42, 37][f], w = [16, 18, 14][f], x = 16 - w / 2;            // 荡过来大一点，荡过去小一点
    b.line(10, 5, x + 1, y, '#d8c08a').line(21, 5, x + w - 2, y, '#d8c08a').line(9, 5, x, y, '#a8884a').line(22, 5, x + w - 1, y, '#a8884a');
    b.r(x - 1, y, w + 2, 2, WOODL).r(x - 1, y, w + 2, 1, HI).r(x - 1, y + 2, w + 2, 1, WOODD);
    for (let i = 0; i < 9; i++) b.ell(2 + i * 3.5, 3.4 + (i % 3) * 0.8, 2, 1.6, i % 2 ? '#5fae4a' : '#7fc04f');                                  // 梁上爬着花藤
    for (const [q, r, c] of [[3, 3, '#f29aa6'], [11, 4, '#fff0dc'], [18, 2, '#f29aa6'], [26, 4, '#ffd65a'], [30, 9, '#f29aa6'], [2, 11, '#fff0dc']]) bloom(b, q, r, c, '#e2634a');
    b.line(2, 6, 3, 16, '#5fae4a').line(29, 6, 28, 13, '#5fae4a').p(1, 9, '#7fc04f').p(4, 13, '#7fc04f').p(27, 10, '#7fc04f');
  }, (o, t) => (o.busy || live(o, 0.4) ? [0, 1, 0, 2][Math.floor(t * 3) % 4] : 0)];
  ART.guqin = [32, 23, (b, f) => {
    legs(b, 2, 30, 11, 12, ROSED); b.r(4, 13, 24, 1, ROSED).r(5, 14, 2, 2, ROSED).r(25, 14, 2, 2, ROSED);
    b.r(0, 6, 32, 6, ROSE).r(0, 5, 32, 4, ROSEL).r(0, 5, 32, 1, lit(ROSEL, 0.45)).r(0, 11, 32, 1, ROSED);
    b.r(2, 2, 28, 5, '#3a2a30').r(1, 3, 30, 3, '#3a2a30').r(2, 2, 28, 1, '#6a5058').r(2, 6, 28, 1, '#241820');                                    // 琴，黑漆，七根弦
    for (let i = 0; i < 3; i++) for (let x = 3; x < 29; x++) if ((x + i + f) % (f ? 5 : 40)) b.p(x, 3 + i, i % 2 ? '#8a7078' : '#d8ccc0');
    for (let x = 5; x < 27; x += 4) b.p(x, 2, '#fff3d0');
    b.r(26, 1, 2, 6, GOLD).r(4, 7, 1, 5, RED).r(3, 11, 3, 3, RED).p(4, 14, RED);
  }, (o, t) => (live(o, 2.2) ? 1 + Math.floor(t * 9) % 4 : 0)];
  ART.chess = [22, 23, (b, f) => {
    legs(b, 2, 20, 13, 10, WOODD); legs(b, 5, 17, 14, 7, dim(WOODD, 0.25));
    b.r(0, 12, 22, 3, WOOD).r(0, 14, 22, 1, WOODD).r(0, 1, 22, 12, '#e8c078').r(0, 1, 22, 1, '#fbe0a8');
    for (let i = 0; i < 6; i++) b.r(2 + i * 3.6, 2, 1, 10, '#b98a4a');
    for (let i = 0; i < 4; i++) b.r(2, 3 + i * 2.6, 18, 1, '#b98a4a');
    [[2, 2, 0], [8, 5, 1], [15, 2, 0], [12, 7, 1], [5, 7, 0], [15, 6, 1], [9, 1, 0], [2, 9, 1]].slice(0, 3 + f).forEach(([x, y, w]) => b.r(x, y, 3, 2, w ? '#ffffff' : '#2f2b38').r(x, y + 2, 3, 1, w ? '#c4c4d4' : '#16141c').p(x, y, w ? '#ffffff' : '#6a6478'));
    b.ell(3, 0.6, 2.6, 1.2, '#8a5630').ell(19, 0.6, 2.6, 1.2, '#8a5630').r(18, 0, 3, 1, '#ffffff').r(2, 0, 3, 1, '#2f2b38');                        // 两只棋罐
  }, (o) => o.n % 6];
  ART.loom = [32, 42, (b, f) => {
    b.r(1, 6, 3, 36, WOOD).r(1, 6, 1, 36, WOODL).r(3, 6, 1, 36, WOODD).r(28, 6, 3, 36, WOOD).r(28, 6, 1, 36, WOODL).r(30, 6, 1, 36, WOODD).r(0, 39, 5, 3, WOODD).r(27, 39, 5, 3, WOODD);
    plank(b, 0, 2, 32, 4, WOODL); b.r(4, 36, 24, 2, WOODD);
    for (let x = 5; x < 27; x++) b.r(x, 6, 1, 18, x % 2 ? '#fff8e8' : '#d8ccb0');                                                                  // 经线
    const y = f % 2 ? 14 : 11;
    plank(b, 3, y, 26, 3, WOOD); b.r(4, 18 - (f % 2) * 2, 24, 2, WOODD);
    b.r(5, 22, 22, 10, '#4f74b0').r(5, 22, 22, 1, '#8fb0e0'); for (let q = 0; q < 2; q++) for (let x = 7; x < 26; x += 4) bloom(b, x + (q ? 2 : 0), 25 + q * 4, '#ffffff', '#ffffff');      // 织好的布
    b.r(3, 32, 26, 4, WOODL).r(3, 32, 26, 1, HI).r(5, 32, 22, 3, '#35568f').r(5, 32, 22, 1, '#5f88c4').r(3, 35, 26, 1, WOODD);
    const sx = f ? 6 + ((f * 7) % 16) : 20; b.r(sx, 20, 6, 2, '#e2634a').r(sx, 20, 6, 1, '#ffb09a');                                               // 梭子
  }, (o, t) => (live(o, 2.4) ? 1 + Math.floor(t * 7) % 4 : 0)];
  ART.cattree = [18, 46, (b, f) => {
    const M = '#8fb0a0', ML = '#bcd4c4', R1 = '#e0c890', R2 = '#b8985a';
    const pole = (x, y, h) => { b.r(x, y, 4, h, R1).r(x + 3, y, 1, h, R2); for (let i = 0; i < h; i += 2) b.r(x, y + i, 4, 1, R2); };
    b.r(0, 42, 18, 4, dim(M, 0.25)).r(0, 41, 18, 3, M).r(0, 41, 18, 1, ML);
    pole(3, 27, 14); pole(11, 13, 28);
    b.r(0, 24, 11, 3, M).r(0, 24, 11, 1, ML).r(0, 27, 11, 1, dim(M, 0.3));
    b.r(8, 11, 10, 3, M).r(8, 11, 10, 1, ML).r(8, 14, 10, 1, dim(M, 0.3));
    b.ell(9, 6.6, 8, 4.4, dim(M, 0.3)).ell(9, 5.6, 8, 4.2, M).ell(9, 5, 6.2, 2.6, '#e8907a').ell(8, 4.4, 4, 1.4, '#ffb8a0').p(1, 3, M).p(2, 2, M).p(16, 3, M).p(15, 2, M);      // 顶上一只窝，带两只耳朵
    b.r(2 + f, 28, 1, 5, '#8a7a6a').r(1 + f, 33, 3, 3, RED).p(1 + f, 33, '#ff9a9a');
  }, (o, t) => (live(o, 1.6) ? Math.floor(t * 6) % 3 : 0)];
  ART.cage = [17, 42, (b, f) => {
    b.r(8, 0, 1, 3, WOODD).r(6, 0, 5, 1, WOODD);
    b.r(7, 24, 3, 15, WOOD).r(7, 24, 1, 15, WOODL).r(3, 38, 11, 3, WOODD).r(3, 38, 11, 1, WOODL).r(1, 40, 3, 2, WOODD).r(13, 40, 3, 2, WOODD);
    b.r(1, 8, 15, 14, 'rgba(255,248,224,0.55)').ell(8.5, 8, 7.5, 5.4, 'rgba(255,248,224,0.55)');
    const y = 14 - (f % 2);                                                                                                                       // 黄雀
    b.ell(8, y, 3, 2.6, '#ffd24a').ell(7.4, y - 0.6, 1.8, 1.2, '#fff0a0').r(9, y - 3, 3, 3, '#ffd24a').p(11, y - 2, INK).p(12, y - 1, '#e2803a').r(4, y - 1, 2, 1, '#d8a02a').p(8, y + 3, '#e2803a');
    if (f > 1) b.p(12, y - 2, '#e2803a').p(12, y, '#e2803a');
    b.r(3, 17, 11, 1, WOODD);
    for (let i = 0; i < 6; i++) { const x = 1 + i * 2.8, u = (x - 8) / 7.6, h = Math.round(5.4 * Math.sqrt(Math.max(0, 1 - u * u))); b.r(x, 8 - h, 1, 14 + h, BAMD); }
    b.r(1, 8, 15, 1, BAM).r(0, 21, 17, 3, BAM).r(0, 21, 17, 1, BAML).r(0, 23, 17, 1, BAMD).r(2, 19, 2, 2, '#5a86c8');
  }, (o, t) => (live(o, 1.8) ? 2 + Math.floor(t * 8) % 2 : Math.floor(t * 0.9) % 5 === 0 ? 1 : 0)];
  /** 大鱼缸：青花瓷，水面上看得见金鱼转圈。k 是第几帧，kinds 养着哪几种。 */
  const FISHY = { red: ['#f2603a', '#ffb08a'], white: ['#fffaf0', '#f2603a'], black: ['#4a4458', '#8a84a0'], calico: ['#fff0d8', '#f2803a'], lion: ['#ff9a2e', '#ffe27a'], wild: ['#7a94a0', '#c4d4d8'] };
  ART.tank = [32, 29, (b, k, kinds) => {
    b.ell(16, 17, 15.6, 9, '#c4d2e6').ell(16, 25, 10, 3.6, '#a8b8d4').ell(16, 16, 15.6, 9, '#f4f8ff').ell(16, 22, 11, 4, '#dfe8f6').r(6, 27, 20, 2, WOODD);
    for (let i = 0; i < 7; i++) { const x = 3 + i * 4.2, y = 17 + Math.round(5 * Math.sin(Math.PI * i / 6)); b.r(x, y, 2, 3, '#5a86c8').p(x - 1, y + 1, '#8fb0e0').p(x + 2, y + 1, '#8fb0e0'); }      // 青花
    b.ell(16, 8.6, 16, 7.4, '#dfe8f6').ell(16, 8, 16, 7.2, '#ffffff').ell(16, 8.4, 14, 5.8, '#3f9cc4').ell(16, 9, 13, 5, '#6ccdd6').ell(11, 6.4, 6, 1.4, '#a8ecec');
    b.ell(24, 6.6, 3.6, 1.8, '#4f9a5a').ell(23.4, 6.2, 2.4, 1, '#7fc04f').p(24, 6, '#6ccdd6'); bloom(b, 21, 5, '#ffb8c4', '#ffe27a');                                                                // 一片荷叶
    kinds.forEach((q, i) => {
      const a = (k / 8 + i / kinds.length) * Math.PI * 2, x = Math.round(15 + Math.cos(a) * 8.4), y = Math.round(9 + Math.sin(a) * 2.8), d = Math.sin(a) > 0 ? -1 : 1, [c, c2] = FISHY[q];
      b.r(x - 1, y, 4, 2, c).p(x + (d > 0 ? 3 : -2), y, c).p(x + (d > 0 ? -2 : 3), y - (k % 2), c2).p(x + (d > 0 ? -2 : 3), y + 1, c2).p(x, y, c2);
    });
  }, (o, t) => Math.floor(t * (live(o, 3) ? 5 : 1.6)) % 8];
  /** 浑天仪：铜圈一层套一层，转起来有的扁有的圆。 */
  ART.globe = [32, 40, (b, f) => {
    const cx = 16, cy = 14, R = 13.4, B1 = '#d8a03a', B2 = '#ffe08a', B3 = '#8f6420';
    const ring = (rx, ry, rot, col, w) => { for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); b.r(Math.round(cx + x * c - y * s), Math.round(cy + x * s + y * c), w || 1, w || 1, col); } };
    b.r(14, 27, 4, 7, B3).r(14, 27, 2, 7, B1); for (const [x, d] of [[5, 1], [26, -1]]) b.line(x, 34, x + d * 5, 27, B3).line(x + d, 34, x + d * 6, 27, B1);                                             // 四条龙柱托着
    b.r(3, 33, 26, 4, ROSE).r(3, 33, 26, 1, ROSEL).r(1, 36, 30, 3, ROSED).r(1, 36, 30, 1, ROSE);
    ring(R, R, 0, B3, 2); ring(R - 0.6, R - 0.6, 0, B1);
    const u = [1, 0.8, 0.45, 0.12, 0.45, 0.8][f];
    ring(R * u * 0.86, R * 0.86, 0.3, B2); ring(R * 0.9, R * 0.3, -0.35, B1); ring(R * 0.62, R * 0.62 * (1.12 - u), 0.5, '#f4c860');
    b.ell(cx + 0.5, cy + 0.5, 3, 3, '#5a86c8').ell(cx, cy - 0.4, 1.6, 1.4, '#a8ccf0').p(15, 0, B2).p(16, 0, B2);
    for (const [x, y] of [[8, 8], [23, 10], [11, 21], [21, 20]]) b.p(x + (f % 2), y, '#fff8d8');
  }, (o, t) => Math.floor(t * (live(o, 3.5) ? 6 : 0.8)) % 6];

  // 灯火花草
  ART.orchid = [17, 30, (b, f) => {
    b.r(4, 21, 9, 8, '#4f7fa8').r(4, 21, 2, 8, '#8fb8d8').r(12, 21, 1, 8, '#35607f').r(3, 20, 11, 2, '#6f9fc4').r(3, 20, 11, 1, '#b8dcec').r(6, 24, 5, 2, '#f4f8ff');
    const leaf = (x, y, x2, y2, c) => b.line(8, 20, x, y, c).line(x, y, x2, y2, c).line(9, 20, x + 1, y, dim(c, 0.2));
    leaf(4, 11, 0, 13, '#5fae4a'); leaf(12, 10, 16, 12, '#4f9a45'); leaf(5, 6, 2, 5, '#7fc04f'); leaf(11, 14, 15, 18, '#5fae4a'); leaf(3, 16, 0, 19, '#4f9a45');
    b.line(8, 19, 9, 6, '#7a9a4a').line(9, 6, 12, 2, '#7a9a4a');
    for (const [x, y] of [[12, 3], [9, 7], [13, 7]]) b.ell(x + 0.5, y + 0.5, 2.6, 2.2, '#f4e0f4').p(x, y, '#c05a9a').p(x + 1, y, '#ffd24a').p(x - 1, y - 1, '#ffffff');
    if (f) b.p(5, 18, '#a8ecec').p(11, 17, '#a8ecec').p(7, 13, '#a8ecec');
  }, (o) => (live(o, 1.2) ? 1 : 0)];
  ART.brazier = [18, 20, (b, f) => {
    b.r(1, 10, 2, 9, '#6b4a2a').r(15, 10, 2, 9, '#6b4a2a').r(8, 14, 2, 6, '#6b4a2a');
    b.ell(9, 11, 9, 5, '#8a6230').ell(9, 9.6, 9, 4.4, '#c89040').ell(9, 9, 9, 4, '#e8b860').ell(9, 9.2, 7.2, 3, '#3a2430');
    for (const [x, y, k] of [[4, 8, 0], [7, 9, 1], [10, 8, 0], [12, 9, 1], [6, 10, 1], [9, 10, 0], [9, 7, 1]]) b.r(x, y, 3, 2, f ? ((k + f) % 2 ? F[3] : '#b8342a') : '#6a5f66').p(x, y, f ? ((k + f) % 2 ? F[1] : F[2]) : '#8a7f86');
    if (f) b.r(7 + (f % 2) * 2, 5 - (f % 2), 2, 4, F[2]).p(8 + (f % 2) * 2, 4 - (f % 2), F[1]).p(6, 6, F[2]).p(12, 5 + (f % 2), F[2]);
    b.p(0, 9, '#c89040').p(17, 9, '#c89040');
  }, (o, t) => (o.put.off ? 0 : 1 + Math.floor(t * 5) % 2)];
  ART.bamboo_pot = [20, 42, (b, f) => {
    b.r(3, 34, 14, 7, '#6fa89a').r(3, 34, 14, 1, '#b8dcd0').r(16, 34, 1, 7, '#4a7a70').r(4, 41, 2, 1, '#4a7a70').r(14, 41, 2, 1, '#4a7a70').r(4, 33, 12, 1, '#7a5a34').r(6, 37, 8, 1, '#a8d0c4');
    for (const [x, y, h, c] of [[6, 10, 24, '#7fb04f'], [10, 3, 31, '#6aa045'], [13, 14, 20, '#8fc05a']]) { b.r(x, y, 2, h, c).r(x, y, 1, h, lit(c, 0.35)); for (let q = y + 4; q < y + h; q += 6) b.r(x, q, 2, 1, dim(c, 0.4)); }
    const L = (x, y, d, c) => b.r(x, y, 4, 1, c).r(x + (d > 0 ? 1 : -1), y + 1, 4, 1, c).p(x + (d > 0 ? 5 : -2), y + 2, c);
    const w = f % 2;
    L(1, 9 + w, -1, '#5fae4a'); L(8, 7, 1, '#7fc04f'); L(12, 2 + w, 1, '#5fae4a'); L(6, 3, -1, '#7fc04f'); L(14, 13, 1, '#5fae4a'); L(3, 15, -1, '#4f9a45'); L(12, 9 + w, 1, '#4f9a45'); L(2, 20 + w, -1, '#5fae4a'); L(15, 20, 1, '#7fc04f'); L(7, 0, 1, '#5fae4a');
    b.r(8, 31, 2, 3, '#c8a86a').p(8, 30, '#e8d09a');
  }, (o, t) => (live(o, 2) ? Math.floor(t * 5) % 2 : Math.floor(t * 0.7) % 4 === 0 ? 1 : 0)];
  ART.bonsai = [24, 29, (b) => {
    b.r(3, 23, 18, 5, '#8a5a44').r(3, 23, 18, 1, '#c08a6a').r(20, 23, 1, 5, '#5a3a2c').r(4, 28, 3, 1, '#5a3a2c').r(17, 28, 3, 1, '#5a3a2c').r(4, 22, 16, 1, '#6fa85a').r(14, 20, 4, 2, '#a9a4a4').r(14, 20, 4, 1, '#d0ccc8');
    b.line(9, 22, 7, 17, WOODD).line(10, 22, 8, 17, WOOD).line(11, 22, 9, 17, WOOD).line(8, 17, 14, 12, WOODD).line(9, 17, 15, 12, WOOD).line(14, 12, 11, 7, WOOD).line(8, 16, 4, 14, WOODD);
    const pad = (x, y, rx, ry) => b.ell(x, y + 1, rx, ry, '#2f6a48').ell(x, y, rx, ry, '#3f8f64').ell(x - 1, y - 0.8, rx * 0.66, ry * 0.5, '#6fc08a');
    pad(4.5, 13, 4.4, 2.6); pad(18, 11.4, 5.4, 3); pad(11, 5.4, 6.4, 3.8); pad(14, 9.6, 3.4, 1.8);
  }];
  ART.censer = [20, 33, (b) => {
    const Q = '#b08a3e', Q1 = '#e0bc68', Q2 = '#6e5222';
    for (const [x, d] of [[4, -1], [14, 1]]) b.r(x, 26, 2, 4, Q2).r(x + d, 30, 2, 3, Q2).r(x + (d < 0 ? 0 : 1), 26, 1, 4, Q);
    b.r(9, 27, 2, 5, Q2);
    b.ell(10, 23, 7.6, 4.8, Q2).ell(10, 22, 7.6, 4.8, Q).ell(9, 21, 5.4, 3, Q1).ell(10, 21.6, 5, 2.4, Q).r(6, 23, 8, 1, Q2).p(7, 21, Q2).p(10, 21, Q2).p(13, 21, Q2).p(4, 20, '#fff0c0');
    b.r(2, 18, 16, 2, Q1).r(2, 19, 16, 1, Q2).r(1, 14, 2, 5, Q).r(1, 14, 1, 5, Q1).r(17, 14, 2, 5, Q2).r(17, 14, 1, 5, Q);                      // 两只立耳
    b.ell(10, 16.4, 5.6, 2.8, Q2).ell(10, 15.6, 5.6, 2.8, Q).ell(9, 14.8, 3.4, 1.4, Q1).p(7, 16, '#3a2a18').p(10, 17, '#3a2a18').p(13, 16, '#3a2a18').ell(10, 12, 1.6, 1.6, Q1).p(10, 11, '#fff0c0');
  }, (o, t) => (o.put.off ? 0 : 1 + Math.floor(t * 4) % 4), (b, f) => {                                                                        // 一缕烟，弯弯的
    if (f) for (let y = 0; y < 9; y++) b.r(9 + Math.round(1.7 * Math.sin((y + f * 2.2) / 1.7)), y, y < 3 ? 1 : 2, 1, `rgba(240,240,250,${0.2 + y * 0.07})`);
  }];
  ART.lantern = [20, 42, (b, f) => {
    const on = f, P1 = on ? '#ffe9a0' : '#d8c8a8', P2 = on ? '#fff8dc' : '#e8dcc0';
    b.r(9, 30, 3, 9, ROSED).r(9, 30, 1, 9, ROSEL).r(3, 38, 15, 3, ROSED).r(3, 38, 15, 1, ROSEL).r(2, 40, 3, 2, ROSED).r(16, 40, 3, 2, ROSED).r(7, 34, 7, 1, ROSE);
    b.r(9, 0, 2, 3, GOLD).r(5, 3, 10, 2, RED).r(2, 5, 16, 2, dim(RED, 0.2)).r(2, 5, 16, 1, '#f07a6a').p(1, 6, GOLD).p(18, 6, GOLD).p(0, 7, GOLD).p(19, 7, GOLD);                    // 六角的顶，挑着尖
    b.r(3, 7, 14, 17, P1).r(4, 7, 3, 17, P2).r(8, 7, 5, 17, P2).r(3, 7, 1, 17, ROSED).r(7, 7, 1, 17, ROSED).r(13, 7, 1, 17, ROSED).r(16, 7, 1, 17, ROSED);
    bloom(b, 10, 12, RED); b.line(10, 21, 10, 14, '#6fa85a').p(9, 17, '#6fa85a').p(11, 19, '#6fa85a'); bloom(b, 5, 17, '#f29aa6'); bloom(b, 15, 11, '#f29aa6');
    b.r(2, 24, 16, 2, RED).r(2, 24, 16, 1, '#f07a6a').r(5, 26, 10, 2, dim(RED, 0.25)).r(8, 28, 5, 2, ROSED);
    for (const x of [1, 18]) b.r(x, 8, 1, 6, GOLD).r(x, 14, 1, 5, RED);
  }, (o) => (o.put.off ? 0 : 1)];
  const SPRAY = {                                                                                                                              // 大瓷瓶里插的：枝子、花
    腊梅: ['#6b4a34', '#ffd24a', '#fff0a0'], 桃花: ['#7a5a44', '#f8a0b0', '#fff0f4'], 荷花: ['#5a8a4a', '#ffb0c4', '#fff4f8'], 桂花: ['#6a7a3a', '#f0a030', '#ffd87a'],
  };
  ART.vase = [22, 46, (b, f, kind) => {
    const [stem, c, c2] = SPRAY[kind] || SPRAY.桂花;
    if (kind === '荷花') {
      b.line(10, 22, 6, 9, stem).line(11, 22, 15, 5, stem).line(11, 22, 18, 13, stem);
      b.ell(5, 9, 5, 2.8, '#4f9a5a').ell(4.4, 8.4, 3.4, 1.6, '#7fc04f').ell(15.5, 5, 3.4, 3.6, c).ell(15, 4.4, 1.8, 2.4, c2).r(12, 6, 2, 2, c).r(18, 6, 2, 2, c).ell(18.5, 13, 2, 2.6, c).p(18, 12, c2);
    } else {
      b.line(10, 22, 5, 12, stem).line(5, 12, 2, 3, stem).line(11, 22, 13, 10, stem).line(13, 10, 18, 2, stem).line(12, 14, 19, 10, stem).line(6, 13, 9, 5, stem);
      if (kind === '桂花' || kind === '桃花') for (const [x, y] of [[3, 8], [16, 6], [11, 14], [17, 12], [7, 8]]) b.r(x, y, 3, 1, '#5fae4a').p(x + 1, y - 1, '#7fc04f');
      for (const [x, y] of [[2, 4], [4, 9], [6, 13], [9, 5], [13, 10], [15, 6], [18, 3], [18, 10], [12, 15], [8, 9]]) { if (kind === '桂花') b.p(x, y, c).p(x + 1, y, c2).p(x, y + 1, c2).p(x + 1, y + 1, c); else { bloom(b, x, y, c, c2); b.p(x - 1, y - 1, c2); } }
    }
    b.ell(11, 34, 8, 9.4, '#c4d2e6').ell(10.6, 33.6, 7.6, 9, '#f4f8ff').ell(8, 31, 2.4, 5, '#ffffff').r(8, 20, 6, 7, '#f4f8ff').r(13, 20, 1, 7, '#c4d2e6').r(7, 20, 8, 2, '#5a86c8').r(7, 20, 8, 1, '#8fb0e0');
    b.r(4, 28, 14, 1, '#5a86c8').r(4, 41, 14, 1, '#5a86c8').r(6, 43, 10, 3, '#dfe8f6').r(6, 45, 10, 1, '#5a86c8');
    b.ell(11, 34.6, 3.4, 3.6, '#5a86c8').ell(11, 34.6, 2, 2.2, '#f4f8ff').p(11, 34, '#5a86c8').p(5, 33, '#5a86c8').p(6, 36, '#5a86c8').p(16, 33, '#5a86c8').p(16, 37, '#5a86c8').p(5, 38, '#8fb0e0');
  }];
  ART.runlamp = [20, 44, (b, f) => {
    const on = f > 0, k = on ? f - 1 : 0, P1 = on ? '#ffd890' : '#d8c4a0', P2 = on ? '#fff3c4' : '#e6d8ba', HORSE = on ? '#a8442a' : '#8a6a54';
    b.r(9, 32, 2, 8, WOODD).r(9, 32, 1, 8, WOODL).r(4, 39, 12, 3, WOODD).r(4, 39, 12, 1, WOODL).r(3, 41, 3, 3, WOODD).r(14, 41, 3, 3, WOODD);
    b.r(9, 0, 2, 3, GOLD).ell(10, 5, 7, 2.6, '#c8453a').ell(10, 4.4, 5, 1.6, '#f07a5a').r(1, 6, 18, 2, '#8a2a2a').r(1, 6, 18, 1, '#e8604a');
    b.r(2, 8, 16, 20, P1).r(4, 8, 8, 20, P2).r(2, 8, 1, 20, '#8a2a2a').r(17, 8, 1, 20, '#8a2a2a').r(1, 28, 18, 2, '#e8604a').r(1, 29, 18, 1, '#8a2a2a').r(4, 30, 12, 2, '#c8453a');
    const horse = (x, y, s) => { b.r(x, y, 6, 3, HORSE).r(x + 5, y - 2, 2, 3, HORSE).p(x + 7, y - 1, HORSE).p(x - 1, y, HORSE).p(x + 5, y - 3, HORSE).r(x + (s ? 0 : 1), y + 3, 1, 2, HORSE).r(x + (s ? 5 : 4), y + 3, 1, 2, HORSE); };
    b.g.save(); b.g.beginPath(); b.g.rect(3, 8, 14, 20); b.g.clip();                                                                          // 马从左跑到右，一圈一圈
    for (const [y, d] of [[12, 0], [21, 9]]) for (const q of [-18, 0, 18]) horse(((k * 3 + d) % 18) + q, y, k % 2);
    b.g.restore();
    for (const x of [0, 19]) b.r(x, 8, 1, 5, GOLD).r(x, 13, 1, 5, RED);
  }, (o, t) => (o.put.off ? 0 : 1 + Math.floor(t * 5) % 6)];
  ART.pond = [32, 48, (b, f) => {
    const S1 = '#8a8e96', S2 = '#b4b8bc', S3 = '#5f626c';
    b.ell(16, 38, 16, 9.4, S3).ell(16, 36, 16, 9.4, S1).ell(16, 35, 15.4, 8.6, S2).ell(16, 35.4, 13.4, 7, '#2f84b4').ell(16, 36, 12.6, 6.2, '#4fb5cb').ell(20, 39, 7, 2, '#8fe0df');
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; b.ell(16 + Math.cos(a) * 14.4, 35 + Math.sin(a) * 7.8, 2.6, 1.8, i % 2 ? S1 : S2).p(15 + Math.cos(a) * 14.4, 34 + Math.sin(a) * 7.8, '#dfe2e4'); }
    const rock = (x, y, w, h, c) => { for (let i = 0; i < h; i++) { const q = Math.round(w * (0.3 + 0.7 * i / h)) + (i % 3 === 1 ? 1 : 0); b.r(x - (q >> 1), y + i, q, 1, c); } b.r(x - Math.round(w * 0.2), y + 2, 2, h - 4, lit(c, 0.35)).r(x + Math.round(w * 0.16), y + 4, 1, h - 7, dim(c, 0.3)); };
    rock(23, 9, 12, 24, S3); rock(7, 14, 10, 18, S1); rock(15, 1, 13, 30, S1); rock(27, 21, 8, 12, S1);
    b.ell(12, 6, 4, 2.2, '#4f9a5a').ell(11, 5.4, 2.6, 1.2, '#7fc04f').ell(25, 10, 3.4, 2, '#4f9a5a').ell(5, 16, 3, 1.8, '#5fae4a').line(14, 2, 19, 0, WOODD).ell(20, 1.4, 3.4, 1.6, '#3f8f64').ell(19.4, 1, 2, 0.8, '#6fc08a');
    for (let y = 8; y < 34; y++) { const x = 16 + (y > 18 ? 1 : 0); b.r(x, y, 3, 1, '#8fe0df').p(x + ((y + 8 - f) % 4 < 2 ? 0 : 2), y, '#ffffff').p(x + 1, y, (y + 8 - f * 2) % 5 < 2 ? '#ffffff' : '#c8f4f4'); }      // 水帘
    b.ell(17.5, 34, 3.4, 1.4, '#e8fbfb').p(13 - (f % 2), 33, '#ffffff').p(22 + (f % 2), 33, '#ffffff');
    [['#f2603a', '#ffe0c0', 0], ['#fffaf0', '#f2603a', 2]].forEach(([c, c2, d], i) => { const a = (f / 4 + d) * 1.57 + i, x = Math.round(15 + Math.cos(a) * 9), y = Math.round(38 + Math.sin(a) * 2); b.r(x, y, 5, 2, c).p(x + 2, y, c2).p(x - 1, y + (f % 2), c); });
    b.ell(6, 39, 3, 1.4, '#4f9a5a').p(6, 38, '#7fc04f'); bloom(b, 8, 37, '#ffb8c4', '#ffe27a');
  }, (o, t) => Math.floor(t * (live(o, 3) ? 9 : 5)) % 4];

  // 铺的：平的，不描粗边
  ART.mat = [32, 30, (b) => {
    b.r(0, 2, 32, 26, '#c8a85a').r(1, 2, 30, 25, '#e2c87e');
    for (let y = 3; y < 27; y += 2) b.r(1, y, 30, 1, y % 4 === 3 ? '#d4b464' : '#ecd694');
    for (const x of [6, 16, 26]) b.r(x, 2, 1, 26, '#b08a3e');
    for (let x = 0; x < 32; x += 2) b.p(x, 1, '#d4b464').p(x + 1, 28, '#c8a85a').p(x, 29, '#d4b464').p(x + 1, 0, '#e2c87e');
  }];
  ART.bluerug = [48, 31, (b) => {
    const B1 = '#35568f', B2 = '#4f74b0', W = '#f4f8ff';
    b.r(0, 1, 48, 29, B1).r(1, 2, 46, 27, B2).r(3, 4, 42, 23, W).r(4, 5, 40, 21, B2);
    for (let x = 6; x < 44; x += 4) b.p(x, 3, W).p(x, 27, W); for (let y = 6; y < 26; y += 4) b.p(2, y, W).p(45, y, W);
    const flower = (x, y, r) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.ell(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, r * 0.52, r * 0.44, W); } b.ell(x, y, r * 0.5, r * 0.42, B2).p(x, y, W); };
    flower(24, 15.5, 6); flower(10.5, 10, 2.6); flower(37.5, 10, 2.6); flower(10.5, 21, 2.6); flower(37.5, 21, 2.6);
    for (const [x, y, d] of [[15, 13, 1], [33, 13, -1], [15, 18, 1], [33, 18, -1]]) b.r(x, y, 2, 1, W).p(x + d, y - 1, W).p(x - d, y + 1, W);
    for (let x = 0; x < 48; x += 2) b.p(x, 0, W).p(x, 30, W);
  }];
  ART.peonyrug = [64, 46, (b) => {
    const R1 = '#8a2438', R2 = '#b8384a', P = ['#f8c0c8', '#f090a0', '#e0607a', '#c03a5a'];
    b.r(0, 1, 64, 44, '#5e1a2c').r(1, 2, 62, 42, R1).r(3, 4, 58, 38, GOLD).r(4, 5, 56, 36, R2).r(6, 7, 52, 32, dim(GOLD, 0.15)).r(7, 8, 50, 30, R1);
    for (let x = 7; x < 58; x += 5) b.r(x, 5, 2, 1, '#ffe48a').r(x, 40, 2, 1, '#ffe48a'); for (let y = 9; y < 38; y += 5) b.r(4, y, 1, 2, '#ffe48a').r(59, y, 1, 2, '#ffe48a');
    const leaf = (x, y, w, h, c) => b.ell(x, y, w, h, c).r(x - w + 1, y, w * 2 - 2, 1, lit(c, 0.3));
    leaf(17, 23, 6, 3, '#4f8c4a'); leaf(47, 23, 6, 3, '#4f8c4a'); leaf(23, 34, 5, 2.6, '#3f7440'); leaf(41, 34, 5, 2.6, '#3f7440'); leaf(22, 12.6, 5, 2.4, '#5f9c52'); leaf(42, 12.6, 5, 2.4, '#5f9c52');
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; b.ell(32 + Math.cos(a) * 9, 23 + Math.sin(a) * 7, 4.6, 3.8, i % 2 ? P[2] : P[1]); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.4; b.ell(32 + Math.cos(a) * 5, 23 + Math.sin(a) * 4, 3.4, 2.8, i % 2 ? P[1] : P[0]); }
    b.ell(32, 23, 3.6, 3, P[3]).ell(32, 22.6, 2.4, 1.8, GOLD).p(31, 22, '#fff3c0').p(33, 23, '#fff3c0');
    for (const [x, y] of [[11, 12], [53, 12], [11, 34], [53, 34]]) { b.ell(x, y, 3, 2.6, P[1]).ell(x, y, 1.8, 1.4, P[0]).p(x, y, GOLD); }
    for (let x = 1; x < 64; x += 2) b.p(x, 0, '#ffe48a').p(x, 45, '#ffe48a');
  }];
  const FLAT = { mat: 1, bluerug: 1, peonyrug: 1 };

  // 墙上的
  const nail = (b, x) => b.p(x, 0, '#8a8798');
  ART.chili = [13, 27, (b) => {
    nail(b, 6); b.line(6, 1, 6, 5, '#c8a86a');
    for (let i = 0; i < 6; i++) for (const [d, k] of [[-1, 0], [1, 1], [-1, 2], [1, 2]]) {
      const y = 4 + i * 3 + (k ? 1 : 0), x = 6 + d * (k === 2 ? 1 : 2), c = (i + k) % 3 ? '#d8302a' : '#b0201e';
      b.r(d < 0 ? x - 2 : x, y, 3, 2, c).r(d < 0 ? x - 3 : x + 2, y + 2, 2, 2, c).p(d < 0 ? x - 1 : x + 1, y, '#ff7a5a').p(x, y - 1, '#5fae4a');
    }
    b.r(5, 24, 3, 2, '#d8302a').p(6, 26, '#b0201e');
  }];
  ART.hat = [20, 20, (b) => {
    b.ell(10, 10, 10, 9.6, '#b98f3c').ell(10, 9.6, 9.2, 8.8, '#dcb860').ell(9, 8.6, 6, 5.6, '#ecd080');
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.line(10 + Math.cos(a) * 3, 9.6 + Math.sin(a) * 3, 10 + Math.cos(a) * 9, 9.6 + Math.sin(a) * 8.6, '#c49c48'); }
    b.ell(10, 9.6, 6.2, 5.8, '#d0a850').ell(10, 9.6, 5.4, 5, '#ecd080').ell(9.6, 9, 2.4, 2.2, '#f8e8b0').p(10, 9, '#b98f3c').line(3, 16, 6, 19, RED).line(16, 16, 13, 19, RED);
  }];
  ART.nianhua = [16, 24, (b) => {
    b.r(0, 0, 16, 24, '#c8303a').r(1, 1, 14, 22, '#ffe9b0').r(2, 2, 12, 20, '#f8d078');
    b.ell(8, 7, 4, 3.8, '#f9d9b4').r(6, 2, 4, 2, '#2f2536').r(3, 4, 2, 3, '#2f2536').r(11, 4, 2, 3, '#2f2536').p(6, 7, INK).p(9, 7, INK).p(5, 9, '#f08a8a').p(10, 9, '#f08a8a').r(7, 9, 2, 1, '#c8303a').p(3, 3, RED).p(12, 3, RED);      // 胖娃娃
    b.ell(8, 14, 5, 3.6, '#e2483a').r(6, 12, 4, 4, '#5fae4a').p(7, 13, GOLD).p(8, 14, GOLD).ell(4, 13, 1.6, 1.4, '#f9d9b4').ell(12, 13, 1.6, 1.4, '#f9d9b4');
    b.ell(8, 18, 5.6, 2.8, '#f2803a').ell(7, 17.4, 3.6, 1.4, '#ffc07a').r(1, 17, 3, 3, '#f2803a').p(12, 17, INK).p(9, 18, '#ffe0a0').p(6, 18, '#ffe0a0').r(3, 21, 10, 1, '#5fae4a');                            // 抱着大鲤鱼
  }];
  ART.fan = [32, 20, (b) => {
    for (let x = 0; x < 32; x++) for (let y = 0; y < 20; y++) {
      const dx = x - 15.5, dy = 19 - y, d = Math.hypot(dx, dy * 0.96), a = Math.atan2(dy, dx);
      if (a < 0.12 || a > Math.PI - 0.12 || d > 16.4) continue;
      if (d < 5) { if (Math.floor(a * 9) % 2 || d < 2) b.p(x, y, '#8a5630'); continue; }
      const fold = Math.floor(a * 9) % 2, sky = d > 12.4 ? '#fdf4dc' : d > 9.6 ? '#dcecec' : '#9cc4cc';
      b.p(x, y, fold ? sky : dim(sky, 0.08));
    }
    for (let x = 4; x < 28; x++) { const h = Math.round(2 + 1.8 * Math.sin(x / 2.4) + Math.sin(x)); const y = 9 - Math.round(3 * Math.sin((x - 4) / 24 * Math.PI)); b.r(x, y - h + 2, 1, h, '#7aa89a'); }
    b.r(20, 8, 1, 4, WOODD).r(21, 8, 2, 3, '#ffffff').r(18, 12, 5, 1, WOODD).ell(9, 5, 1.6, 1.6, '#e2634a').r(14, 17, 3, 3, '#5e2c2a').p(15, 18, GOLD);
  }];
  ART.scroll = [15, 32, (b) => {
    nail(b, 7); b.line(7, 1, 3, 3, '#8a7a6a').line(7, 1, 11, 3, '#8a7a6a');
    b.r(0, 3, 15, 2, ROSED).r(0, 29, 15, 2, ROSED).r(0, 3, 1, 2, GOLD).r(14, 3, 1, 2, GOLD).r(0, 29, 1, 2, GOLD).r(14, 29, 1, 2, GOLD);
    b.r(1, 5, 13, 24, '#a8bcae').r(1, 7, 13, 20, '#fffaec');
    write(b, '山月小', 8, 8, '#2f2b38'); write(b, '人火大', 2, 8, '#2f2b38');
    b.r(2, 25, 2, 2, RED);
  }];
  ART.tapestry = [31, 31, (b) => {
    b.r(0, 0, 31, 2, WOODD).r(0, 0, 31, 1, WOODL).p(0, 0, GOLD).p(30, 0, GOLD).r(1, 2, 29, 24, '#a83a2e').r(2, 3, 27, 22, '#e8b84a').r(3, 4, 25, 20, '#2f3f6e');
    for (let y = 4; y < 14; y++) b.r(3, y, 25, 1, mix('#2f3f6e', '#8a5a8a', (y - 4) / 10));
    b.ell(21, 8, 3.4, 3.4, '#ffe9a8').ell(20.4, 7.4, 2, 2, '#fffbe0').p(6, 6, '#ffffff').p(11, 8, '#ffffff').p(15, 5, '#ffffff').p(26, 12, '#ffffff');
    for (let x = 3; x < 28; x++) { const h = Math.round(8 + 2 * Math.sin(x / 4) + Math.sin(x / 1.8)); b.r(x, 24 - h, 1, h, '#d89a4a').p(x, 24 - h, '#f0c070'); }
    for (const [x, y] of [[3, 17], [12, 16], [21, 17]]) {                                                                                      // 一队骆驼，驮着东西
      const K = '#5e3424';
      b.r(x, y, 5, 2, K).r(x + 1, y - 2, 3, 2, K).r(x + 1, y - 2, 3, 1, RED).r(x + 5, y - 1, 1, 2, K).r(x + 6, y - 4, 1, 4, K).r(x + 6, y - 5, 2, 1, K).p(x + 7, y - 4, K).p(x - 1, y, K);
      b.r(x, y + 2, 1, 3, K).r(x + 4, y + 2, 1, 3, K).p(x + 1, y + 2, K).p(x + 3, y + 2, K);
    }
    for (let x = 1; x < 30; x += 3) b.r(x, 26, 2, 3, x % 2 ? '#a83a2e' : '#e8b84a').p(x, 29, '#e8b84a').p(x + 1, 30, '#a83a2e');
  }];

  // 送的
  const SEASON = [['#f8c0cc', '#8ecb6a'], ['#8fd0a0', '#3f9a5a'], ['#f4c070', '#c8702e'], ['#c8dcf0', '#ffffff']];
  ART.term_screen = [46, 38, (b) => {
    folding(b, 4, '#6b4a34', (q, x, y, i, w) => {                                                                                             // 一扇一季，一季六格
      const [c, c2] = SEASON[i];
      q.r(x, y, w, 25, '#5e2c2a');
      for (let k = 0; k < 6; k++) {
        const X0 = x + (k % 2) * 4, Y0 = y + (k >> 1) * 8 + 1, W = k % 2 ? w - 4 : 3;
        q.r(X0, Y0, W, 7, mix(c, '#fffaec', 0.35 + (k % 3) * 0.12)).r(X0, Y0 + 5, W, 2, mix(c2, c, 0.3));
        if (i === 0) q.p(X0 + 1, Y0 + 2, '#e8607a').p(X0 + 2, Y0 + 3, '#fff0f4');
        if (i === 1) q.r(X0 + 1, Y0 + 3, 2, 2, c2).p(X0 + 1, Y0 + 1, k === 2 ? '#ffd24a' : '#ffffff');
        if (i === 2) q.p(X0 + 1, Y0 + 2, '#c8302a').p(X0 + 2, Y0 + 4, '#e8803a').p(X0 + 2, Y0 + 1, '#f0a030');
        if (i === 3) q.p(X0, Y0 + 1, '#ffffff').p(X0 + 2, Y0 + 2, '#ffffff').p(X0 + 1, Y0 + 4, '#ffffff').r(X0 + 1, Y0 + 3, 1, 2, k % 3 ? '#8a6a5a' : '#d8404a');
      }
    });
    for (let i = 0; i < 4; i++) b.r(5 + i * 11.5, 33 + (i % 2 ? 0 : 1), 3, 2, GOLD);
  }];
  ART.firefly_jar = [14, 22, (b, f) => {
    b.r(4, 0, 6, 2, '#c8a86a').r(3, 2, 8, 2, '#a8884a').r(3, 2, 8, 1, '#e0c88a').p(2, 3, RED).p(11, 3, RED).r(12, 4, 1, 3, RED);
    b.r(2, 5, 10, 15, '#3f6a5a').r(1, 7, 12, 11, '#3f6a5a').r(3, 5, 8, 15, '#5a8f78').r(2, 8, 1, 8, '#c8f0e0').r(3, 6, 1, 2, '#c8f0e0').r(3, 17, 8, 3, '#6fa85a').p(5, 16, '#7fc04f').p(9, 16, '#7fc04f').r(2, 20, 10, 1, '#2f5044');
    const G1 = '#e8ff8a', G2 = '#fffbe0', on = [[4, 9, 0], [9, 7, 1], [7, 12, 2], [10, 14, 0], [5, 15, 1], [8, 10, 3]];
    for (const [x, y, k] of on) if ((k + f) % 4 < 2) b.ell(x + 0.5, y + 0.5, 1.5, 1.5, '#b8d860').p(x, y, G2); else b.p(x, y, G1);
  }, (o, t) => Math.floor(t * (live(o, 3) ? 5 : 1.4)) % 4];
  ART.snowman = [17, 26, (b, f) => {
    b.ell(8.5, 19, 7.6, 6.6, '#c4d4ec').ell(8, 18.4, 7, 6, '#ffffff').ell(8.5, 9, 5.6, 5.2, '#c4d4ec').ell(8, 8.6, 5, 4.6, '#ffffff');
    b.r(4, 1, 9, 3, RED).r(6, 0, 5, 1, '#f07a6a').r(3, 4, 11, 1, dim(RED, 0.25)).p(8, 0, GOLD);                                              // 小红帽
    b.p(6, 8, INK).p(10, 8, INK).r(8, 10, 4, 1, '#f08a3a').p(8, 9, '#f08a3a').p(6, 11, '#8a94b0').p(7, 12, '#8a94b0').p(9, 12, '#8a94b0');
    b.r(4, 13, 9, 2, '#4aa3a0').r(4, 13, 9, 1, '#8fd8d0').r(10, 15, 2, 4, '#4aa3a0').p(8, 17, INK).p(8, 20, INK).line(1, 15, 0, 11 + (f ? -1 : 0), WOODD).line(15, 16, 16, 12, WOODD).p(1, 11, WOODD);
  }, (o, t) => (live(o, 1.2) ? Math.floor(t * 6) % 2 : 0)];
  ART.ship_model = [24, 31, (b, f) => {
    legs(b, 3, 21, 26, 5, ROSED); b.r(1, 23, 22, 4, ROSE).r(1, 23, 22, 1, ROSEL).r(6, 21, 2, 2, ROSED).r(16, 21, 2, 2, ROSED);
    for (let i = 0; i < 5; i++) b.r(2 + i, 16 + i, 20 - i * 2, 1, i < 2 ? '#c8553d' : '#8a5630'); b.r(0, 14, 24, 2, '#a8703f').r(0, 14, 24, 1, HI).p(0, 13, '#a8703f').p(23, 13, '#a8703f');
    b.r(11, 1, 1, 13, WOODD); for (let y = 0; y < 11; y++) b.r(12, 2 + y, Math.round(3 + y * 0.6), 1, y % 3 === 2 ? '#d8c49a' : '#fff3d8'); for (let y = 0; y < 8; y++) b.r(10 - Math.round(y * 0.7), 5 + y, Math.round(y * 0.7) + 1, 1, '#f4e0b8');
    b.r(11, 0, 3, 1, RED).r(3, 11, 5, 3, '#c8a86a').r(3, 11, 5, 1, '#f0dcae');
    b.r(21, 9, 1, 5, WOODD).r(20, 9, 3, 3, f ? '#ffe27a' : '#8a7a6a').p(21, 10, f ? '#fffbe0' : '#a89a8a');
  }, (o) => (o.put.off ? 0 : 1)];
  ART.wine_jar = [17, 24, (b) => {
    jar(b, 8.5, 5, 17, 19, '#5a4238');
    b.ell(8.5, 6, 5.4, 3, '#a8453a').ell(8, 5, 4.4, 2, '#d8604a').r(4, 7, 9, 2, '#c8a86a').r(4, 7, 9, 1, '#f0dcae').p(12, 9, '#c8a86a').p(13, 10, '#c8a86a');                       // 泥封，红布，麻绳
    for (let i = 0; i < 5; i++) b.r(8 - i, 10 + i, 1 + i * 2, 1, RED).r(8 - i, 18 - i, 1 + i * 2, 1, RED);
    b.r(6, 12, 1, 5, '#ffe9a0').r(8, 12, 3, 1, '#ffe9a0').r(8, 14, 3, 1, '#ffe9a0').r(8, 16, 3, 1, '#ffe9a0').r(8, 14, 1, 3, '#ffe9a0').r(10, 14, 1, 3, '#ffe9a0').p(5, 13, '#ffe9a0');
  }];
  ART.kid_drawing = [16, 18, (b) => {
    b.r(0, 1, 16, 17, '#e0d0b0').r(0, 1, 16, 16, '#fffdf4').r(7, 0, 2, 2, RED).p(15, 17, '#c8b890');
    b.ell(3, 4, 1.8, 1.6, '#ffb02a').ell(13, 4, 1.4, 1.3, '#ff8a3a');                                                                          // 两个太阳
    b.r(3, 8, 2, 2, '#f0a878').p(3, 7, '#2f2536').p(4, 7, '#2f2536').r(3, 10, 2, 3, '#e2634a').p(2, 11, '#e2634a').p(5, 11, '#e2634a').p(3, 13, '#4f6590').p(4, 13, '#4f6590');
    b.ell(10, 10.6, 3.6, 2.8, '#f0a43c').r(7, 6, 1, 2, '#f0a43c').r(10, 6, 1, 2, '#f0a43c').ell(9, 8.4, 2.4, 1.8, '#f0a43c').p(8, 8, INK).p(10, 8, INK).line(13, 11, 14, 7, '#f0a43c').p(8, 13, '#c8782a').p(11, 13, '#c8782a');      // 猫最大
    b.r(4, 15, 4, 1, '#4f8fb8').p(8, 14, '#4f8fb8').p(8, 16, '#4f8fb8').p(3, 15, '#4f8fb8');
  }];
  ART.couplet = [31, 31, (b) => {
    for (const [x, t] of [[0, '人中水火小'], [24, '天上日月大']]) { b.r(x, 0, 7, 31, '#a81c28').r(x, 0, 7, 30, '#e2403a').r(x, 0, 7, 1, '#ff8a6a'); write(b, t, x + 1, 1, '#2a1a1e'); }
    for (let i = 0; i < 7; i++) b.r(15 - i, 8 + i, 1 + i * 2, 1, '#e2403a').r(15 - i, 21 - i, 1 + i * 2, 1, '#e2403a'); b.line(15, 8, 9, 14, '#ff8a6a');                              // 倒贴的福
    b.r(12, 12, 1, 5, GOLD).r(14, 12, 4, 1, GOLD).r(14, 14, 4, 1, GOLD).r(15, 16, 3, 1, GOLD).p(14, 13, GOLD).p(17, 13, GOLD).p(11, 14, GOLD).p(13, 16, GOLD);
  }];
  ART.village_photo = [32, 25, (b) => {
    b.r(0, 0, 32, 25, '#6b3f24').r(0, 0, 32, 1, HI).r(1, 1, 30, 23, WOOD).r(3, 3, 26, 19, '#fff3d8').r(4, 4, 24, 17, '#bfe0ea');
    b.r(4, 12, 24, 9, '#8ecb6a').r(16, 5, 11, 8, '#f4e6c6').r(15, 4, 13, 3, '#d8604a').r(20, 9, 3, 4, '#8a5a34').p(18, 8, '#ffe27a').p(25, 8, '#ffe27a');                                // 小馆门前
    const face = (x, y, hair, cloth, k) => b.r(x, y, 3, 3, PAL.skin[k || 0]).r(x, y - 1, 3, 1, hair).p(x, y, hair).r(x, y + 3, 3, 3, cloth);
    [['#5b3826', '#8b6fc0'], ['#8a7f85', '#5a86c8'], ['#2f2536', '#6fb55a'], ['#b5522f', '#f0a43c'], ['#d8d0d4', '#7b5a44'], ['#2f2536', '#4aa3a0']].forEach(([h, c], i) => face(5 + i * 4, 10 + (i % 2), h, c, i % 3 ? 0 : 1));
    [['#2f2536', '#e2634a'], ['#5b3826', '#f2d45c'], ['#3a2a3a', '#d97aa6'], ['#2f2536', '#5a86c8'], ['#8a7f85', '#c56a4a']].forEach(([h, c], i) => face(7 + i * 4, 15, h, c, 0));
    b.p(6, 13, INK).p(16, 17, '#ff9a9a').r(3, 21, 26, 1, '#d8c49a');
  }];
  ART.old_kite = [32, 30, (b) => {
    b.ell(16, 10, 3, 6, '#3a3450').ell(16, 5, 3, 3, '#3a3450').p(15, 4, '#ffffff').p(17, 4, '#ffffff').p(16, 6, '#f08a3a');                                                              // 沙燕
    for (let i = 0; i < 12; i++) { const h = Math.round(6 - i * 0.36), y = 8 - Math.round(3 * Math.sin(i / 11 * 2.4)); b.r(13 - i, y, 1, h, i % 4 === 3 ? '#e2634a' : '#3a3450').r(18 + i, y, 1, h, i % 4 === 3 ? '#e2634a' : '#3a3450'); if (i % 4 === 1) b.p(13 - i, y + 2, '#ffd24a').p(18 + i, y + 2, '#ffd24a'); }
    b.r(14, 9, 5, 4, '#fff3dc').p(16, 10, '#e2634a').p(15, 11, '#e2634a').p(17, 11, '#e2634a');
    for (let i = 0; i < 7; i++) b.r(14 - (i >> 1) - 1, 15 + i, 2, 1, i % 3 === 2 ? '#e2634a' : '#3a3450').r(17 + (i >> 1), 15 + i, 2, 1, i % 3 === 2 ? '#e2634a' : '#3a3450');
    b.line(16, 16, 14, 21, '#b8a890').line(14, 21, 17, 25, '#b8a890').line(17, 25, 15, 29, '#b8a890').r(12, 20, 4, 1, '#f2c84a').r(16, 24, 3, 1, '#e2634a');                                 // 短了一截的尾巴
    b.r(23, 6, 4, 3, '#f4e0b8').r(23, 6, 4, 1, '#c8b088');                                                                                      // 补过一块
  }];
  ART.sea_chart = [32, 25, (b) => {
    b.r(0, 1, 32, 23, '#c49a5a').r(1, 1, 30, 22, '#f0dcae').r(1, 1, 30, 1, '#fff0cc').r(0, 0, 2, 25, WOODD).r(30, 0, 2, 25, WOODD).r(0, 0, 1, 25, WOODL).r(30, 0, 1, 25, WOODL).p(5, 23, '#c49a5a').p(20, 1, '#c49a5a');
    b.r(3, 3, 26, 18, '#a8d0d0').r(3, 3, 7, 18, '#cfc07a').r(3, 3, 9, 6, '#cfc07a').r(3, 14, 8, 7, '#cfc07a').r(9, 4, 1, 17, '#8fb09a');
    for (const [x, y, w, h] of [[16, 6, 4, 2], [22, 12, 4, 3], [15, 16, 3, 2], [25, 5, 3, 2]]) b.ell(x, y, w, h, '#8a9a5a').ell(x, y - 0.4, w - 1, h - 0.8, '#cfc07a');
    for (const [x, y] of [[8, 12], [11, 11], [13, 10], [15, 8], [18, 10], [20, 11], [20, 14], [18, 15]]) b.p(x, y, RED);
    for (const [x, y] of [[16, 5], [22, 11], [15, 15]]) b.r(x, y, 2, 2, '#ffd24a').p(x, y, '#fffbe0');
    b.r(26, 16, 1, 5, '#8a5630').r(24, 18, 5, 1, '#8a5630').p(26, 15, RED).p(12, 18, '#ffffff').p(13, 18, '#ffffff').p(26, 9, '#ffffff').p(27, 9, '#ffffff');                                 // 罗盘
  }];

  // ---------- 墙纸和地板 ----------
  // 画法接到 Room.shell 里：r(x, y, 宽, 高, 颜色)；墙从 x0 到 x1、y0 到 y1（护墙板往上），挂 n 排东西就有 n 排高；地从 y 32 往下，rows 条、每条 8 像素。
  const hash = G.hash2;
  A.PAPERS = {
    w_bamboo: (r, x0, x1, y0, y1) => {
      r(x0, y0, x1 - x0, y1 - y0 + 1, '#dce8bc');
      for (let x = x0; x < x1; x += 2) r(x, y0, 1, y1 - y0 + 1, '#d4e2b2');
      for (let x = x0 + 5, i = 0; x < x1 - 4; x += 13 + Math.floor(hash(i, 3) * 6), i++) {
        const c = i % 2 ? '#a8c47a' : '#94b468';
        r(x, y0, 2, y1 - y0 + 1, c); r(x, y0, 1, y1 - y0 + 1, lit(c, 0.4));
        for (let y = y0 + 6 + (i % 3) * 2; y < y1; y += 9) { r(x, y, 2, 1, dim(c, 0.3)); const d = (i + y) % 2 ? 1 : -1; for (let k = 0; k < 4; k++) if (x + (d > 0 ? 2 + k : -1 - k) > x0 && x + 2 + k < x1) r(x + (d > 0 ? 2 + k : -1 - k), y + 1 + (k >> 1), 1, k ? 2 : 1, '#8ab05e'); }
      }
    },
    w_peach: (r, x0, x1, y0, y1, n) => {
      r(x0, y0, x1 - x0, y1 - y0 + 1, '#fbe3dc');
      for (let i = 0; i < (x1 - x0) / 3 * n; i++) r(x0 + Math.floor(hash(i, 11) * (x1 - x0 - 2)), y0 + Math.floor(hash(11, i) * (y1 - y0)), 2, 1, i % 2 ? '#f6d2cc' : '#fff2ee');
      for (let k = 0; k < n; k++) for (let x = x0 + 2 + k * 11, i = 0; x < x1 - 14; x += 26, i++) {
        const y = y0 + 9 + (i % 2) * 13 + k * 32;
        for (let k = 0; k < 18; k++) r(x + k, y + 4 - Math.round(k * 0.3 + Math.sin(k / 3)), 1, 1, '#a87a68');
        for (const [dx, dy, s] of [[3, 1, 1], [8, -1, 0], [12, 2, 1], [16, -3, 0], [6, 6, 0]]) { const X0 = x + dx, Y0 = y + dy, c = s ? '#f08aa0' : '#f6aab8'; r(X0 - 1, Y0, 3, 1, c); r(X0, Y0 - 1, 1, 3, c); r(X0, Y0, 1, 1, '#ffe9a0'); }
        r(x + 10, y + 12, 2, 1, '#f6aab8'); r(x + 15, y + 9, 1, 2, '#f6aab8');
      }
    },
    w_cloud: (r, x0, x1, y0, y1, n) => {
      for (let y = y0; y <= y1; y++) r(x0, y, x1 - x0, 1, mix('#7ab4d0', '#c4e4ea', (y - y0) / (y1 - y0)));
      const cloud = (x, y, s) => { for (const [dx, dy, w] of [[2, 0, 5], [0, 1, 11], [-3, 2, 18], [-1, 3, 13]]) { const a = Math.max(x0, x + dx), z = Math.min(x1, x + dx + w); if (z > a) r(a, y + dy, z - a, 1, dy > 2 ? '#d4ecf0' : '#ffffff'); } if (x + 3 < x1 && x + 3 > x0) { r(x + 3, y + 1, 2, 1, s); r(x + 5, y + 2, 1, 1, s); } };
      for (let k = 0; k < n; k++) for (let x = x0 + 4 + k * 9, i = 0; x < x1; x += 17, i++) cloud(x, y0 + 8 + ((i * 11) % 24) + k * 32, '#a8d0e0');
      for (let i = 0; i < (x1 - x0) / 38; i++) { const x = x0 + 20 + i * 38, y = y0 + 12 + (i % 2) * 7; if (x + 8 < x1) { r(x, y, 4, 1, '#ffffff'); r(x + 4, y - 1, 2, 1, '#ffffff'); r(x + 1, y + 1, 2, 1, '#5a6a80'); r(x - 2, y, 2, 1, '#e2634a'); r(x + 1, y - 2, 1, 2, '#ffffff'); } }      // 一只白鹤
    },
    w_lotus: (r, x0, x1, y0, y1) => {
      for (let y = y0; y <= y1; y++) r(x0, y, x1 - x0, 1, mix('#e4f0d8', '#8cc4b4', Math.max(0, (y - y0 - 8) / (y1 - y0 - 8))));
      const span = (x, y, w, c) => { const a = Math.max(x0, x), z = Math.min(x1, x + w); if (z > a) r(a, y, z - a, 1, c); };
      for (let x = x0 - 3, i = 0; x < x1; x += 15, i++) {
        const y = y1 - 5 - (i * 5) % 9;
        for (let q = y; q <= y1; q++) span(x + 7, q, 1, '#4f8c5a');
        span(x + 3, y - 2, 8, '#6fb07a'); span(x, y - 1, 14, '#5a9c68'); span(x, y, 14, '#4f8c5a'); span(x + 3, y + 1, 8, '#3f7a50'); span(x + 4, y - 1, 5, '#8cc88a');
        if (i % 2) { const u = y - 9; for (let q = u + 4; q < y; q++) span(x + 11, q, 1, '#4f8c5a'); span(x + 10, u, 3, '#ffd8e0'); span(x + 9, u + 1, 5, '#f8a0b8'); span(x + 8, u + 2, 7, '#f8a0b8'); span(x + 9, u + 3, 5, '#e8809c'); span(x + 11, u + 2, 1, '#ffe27a'); }
      }
      for (let i = 0; i < 1 + (x1 - x0) / 140; i++) { const x = x0 + 62 + i * 84, y = y1 - 17; if (x + 9 > x1) break; r(x, y, 3, 2, '#ffffff'); r(x + 3, y, 3, 1, '#e8b040'); r(x, y + 2, 1, 5, '#ffffff'); r(x - 5, y + 6, 7, 4, '#ffffff'); r(x - 7, y + 7, 3, 2, '#dfe8ec'); r(x - 2, y + 10, 1, 7, '#8a7a5a'); r(x, y + 10, 1, 7, '#8a7a5a'); r(x + 1, y, 1, 1, '#3a2434'); }      // 鹭
    },
    w_gold: (r, x0, x1, y0, y1, n) => {
      r(x0, y0, x1 - x0, y1 - y0 + 1, '#a83a34');
      for (let x = x0, i = 0; x < x1; x += 8, i++) for (let y = y0, k = 0; y < y1; y += 8, k++) {
        const on = (i + k) % 2, cx = x + 4, cy = y + 4;
        if (cx + 2 >= x1 || cy + 2 > y1) continue;
        if (on) { r(cx - 1, cy, 3, 1, '#f0c860'); r(cx, cy - 1, 1, 3, '#f0c860'); r(cx, cy, 1, 1, '#fff3c0'); } else r(cx, cy, 1, 1, '#c8604a');
      }
      for (let i = 0; i < (x1 - x0) * 0.9 * n; i++) r(x0 + Math.floor(hash(i, 23) * (x1 - x0 - 1)), y0 + Math.floor(hash(23, i) * (y1 - y0)), hash(i, 7) > 0.8 ? 2 : 1, 1, hash(i, 9) > 0.5 ? '#ffd87a' : '#d89a48');
      r(x0, y1 - 3, x1 - x0, 1, '#f0c860'); r(x0, y1 - 1, x1 - x0, 1, '#f0c860');
    },
  };
  A.BOARDS = {
    f_ship: (r, x0, x1, rows) => {
      const T = ['#a89a88', '#978876', '#b4a690', '#8c7c6c'];
      for (let row = 0; row < rows; row++) {
        const y = 32 + row * 8;
        for (let x = x0, i = 0; x < x1; i++) {
          const w = Math.min(x1 - x, i ? 41 : 13 + (row * 17) % 27), c = T[Math.floor(hash(row * 3 + 1, i * 5 + 2) * 4)];
          r(x, y, w, 8, c); r(x, y, w, 1, lit(c, 0.25)); r(x, y + 7, w, 1, '#5e5248'); r(x + w - 1, y, 1, 8, '#5e5248');
          for (let k = 0; k < w / 9; k++) r(x + 2 + Math.floor(hash(row + k, i) * Math.max(1, w - 9)), y + 2 + Math.floor(hash(k, row * 7 + i) * 4), 5, 1, dim(c, 0.18));
          if (w > 10) { r(x + 1, y + 2, 1, 1, '#4a4038'); r(x + 1, y + 5, 1, 1, '#4a4038'); r(x + w - 3, y + 2, 1, 1, '#4a4038'); r(x + w - 3, y + 5, 1, 1, '#4a4038'); }
          if (hash(row * 13, i * 3) > 0.86 && w > 20) { r(x + 7, y + 1, 9, 5, '#7a9aa0'); r(x + 7, y + 1, 9, 1, '#a8c4c8'); r(x + 8, y + 2, 1, 1, '#3f5a60'); r(x + 14, y + 4, 1, 1, '#3f5a60'); }      // 一块补过的铁皮
          x += w;
        }
      }
    },
    f_brick: (r, x0, x1, rows) => {
      const T = ['#8a94a0', '#7c8692', '#98a2ac', '#838d9a'];
      for (let row = 0; row < rows; row++) {
        const y = 32 + row * 8;
        for (let x = x0 - (row % 2 ? 8 : 0), i = 0; x < x1; x += 16, i++) {
          const a = Math.max(x, x0), w = Math.min(x + 16, x1) - a, c = T[Math.floor(hash(row * 5, i * 3 + row) * 4)];
          r(a, y, w, 8, c); r(a, y, w, 1, lit(c, 0.28)); r(a, y + 7, w, 1, '#5a6270'); r(a + w - 1, y, 1, 8, '#5a6270');
          if (hash(i * 7, row * 11) > 0.72 && w > 8) { r(a + 3, y + 3, 3, 1, dim(c, 0.2)); r(a + 6, y + 4, 2, 1, dim(c, 0.2)); }
          if (hash(i * 3, row * 5) > 0.9 && w > 8) r(a + w - 5, y + 6, 4, 1, '#7a9a6a');
        }
      }
    },
    f_mat: (r, x0, x1, rows) => {
      const h = rows * 8;
      for (let y = 0, k = 0; y < h; y += 16, k++) for (let x = x0, i = 0; x < x1; x += 16, i++) {
        const w = Math.min(16, x1 - x), q = Math.min(16, h - y), across = (i + k) % 2, c = across ? '#dcc88a' : '#d0ba78';
        r(x, 32 + y, w, q, c);
        for (let n = 1; n < 16; n += 3) { if (across) { if (n < q) { r(x, 32 + y + n, w, 1, '#ecdca4'); if (n + 1 < q) r(x, 33 + y + n, w, 1, '#c4ac68'); } } else if (n < w) { r(x + n, 32 + y, 1, q, '#e4d090'); if (n + 1 < w) r(x + n + 1, 32 + y, 1, q, '#b8a060'); } }
        r(x, 32 + y, w, 1, '#a89050'); r(x, 32 + y, 1, q, '#a89050');
      }
    },
    f_tile: (r, x0, x1, rows) => {
      const h = rows * 8, B1 = '#6c94c0', C1 = '#f1e7d0', C2 = '#dccfb0';
      for (let y = 0; y < h; y += 16) for (let x = x0; x < x1; x += 16) {
        r(x, 32 + y, 16, Math.min(16, h - y), C1);
        const s = (dx, dy, w, q, c) => { if (y + dy < h && x + dx < x1) r(x + dx, 32 + y + dy, Math.min(w, x1 - x - dx), Math.min(q, h - y - dy), c); };
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {                                                                             // 四角各一瓣，四块拼一朵
          const X0 = a ? 15 : 0, Y0 = b ? 15 : 0, d = (n) => (a ? -n : n), e = (n) => (b ? -n : n);
          for (let i = 0; i < 6; i++) { s(X0 + d(i) - (a ? 0 : 0), Y0 + e(5 - i), 1, 1, B1); if (i < 5) s(X0 + d(i), Y0 + e(4 - i), 1, 1, '#a6c2dc'); if (i < 3) s(X0 + d(i), Y0 + e(2 - i), 1, 1, '#e6a27c'); }
          s(X0, Y0, 1, 1, '#f4d88a');
        }
        s(7, 5, 2, 6, B1); s(5, 7, 6, 2, B1); s(7, 7, 2, 2, '#f4d88a'); s(4, 4, 1, 1, '#e6b496'); s(11, 4, 1, 1, '#e6b496'); s(4, 11, 1, 1, '#e6b496'); s(11, 11, 1, 1, '#e6b496');
        s(0, 15, 16, 1, C2); s(15, 0, 1, 16, C2);
      }
    },
    f_lacquer: (r, x0, x1, rows) => {
      const T = ['#8e3a2c', '#9c4432', '#823226'];
      for (let row = 0; row < rows; row++) {
        const y = 32 + row * 8;
        for (let x = x0, i = 0; x < x1; i++) {
          const w = Math.min(x1 - x, i ? 47 : 17 + (row * 19) % 31), c = T[Math.floor(hash(row * 7, i * 3 + 1) * 3)];
          r(x, y, w, 8, c); r(x, y, w, 1, lit(c, 0.3)); r(x, y + 7, w, 1, '#54201c'); r(x + w - 1, y, 1, 8, '#54201c');
          x += w;
        }
        for (let x = x0 + 6; x < x1 - 4; x += 48) { const q = x + ((rows - row) * 3) % 24; if (q + 12 < x1) { r(q, y + 2, 11, 1, 'rgba(255,220,190,0.34)'); r(q + 3, y + 4, 7, 1, 'rgba(255,220,190,0.2)'); } }      // 亮漆映着光
      }
    },
  };

  // ---------- 摆到屋里 ----------
  // 样子还跟着别的东西变的：鱼缸里养着哪几种金鱼，瓷瓶里插什么花。别的文件里的跟着 A.add 一起登记
  const MORE = { tank: (s) => { const k = s ? Object.keys(G.GOLDFISH).filter((q) => s.bazaar.fish[q]) : []; return k.length ? k : ['wild', 'wild']; }, vase: (s) => (s ? G.Decor.flower(s) : '桃花') };
  // 侧面、背面：{ 家具 -> { l 朝左, r 朝右, b 背过去, sit 人坐在哪儿 } }，一张画写成 [宽, 高, 画法(画笔, 第几帧, more), 热气]。
  // 画在 art/furnside.js，开局以后才下来，没到以前拿正面顶着。没写 r 的照着 l 对翻，没写 b 的照着正面对翻。
  const VIEW = {};
  A.sides = (more) => { G.join(VIEW, more); };
  /** 左右对翻着落笔：画法照朝左的写，画出来朝右。画法里问 b.flip，亮的那一边就还在左手。 */
  const mirror = (b) => {
    const W = b.w, q = { c: b.c, g: b.g, w: W, h: b.h, flip: true };
    q.r = (x, y, w, h, col) => { b.r(W - (x | 0) - (w | 0), y, w, h, col); return q; };
    q.p = (x, y, col) => { b.p(W - 1 - (x | 0), y, col); return q; };
    q.ell = (cx, cy, rx, ry, col) => { b.ell(W - cx, cy, rx, ry, col); return q; };
    q.line = (x0, y0, x1, y1, col) => { b.line(W - 1 - (x0 | 0), y0, W - 1 - (x1 | 0), y1, col); return q; };
    q.put = (src, x, y) => { b.put(Px.flipX(src), W - x - src.width, y); return q; };
    return q;
  };
  const aside = (id) => !!(G.FURNITURE[id] || {}).aside;
  /** 朝着 r 照哪张画：[那张画, 怎么翻（1 落笔的时候就翻着，2 画完了整张翻过来）]；还没下到的是 null。 */
  function look(id, r) {
    const v = VIEW[id];
    if (r === 4 || (r === 2 && (aside(id) || (v && !v.b)))) return ART[id] && [ART[id], 2];
    return v ? { 1: [v.l], 2: [v.b], 3: v.r ? [v.r] : [v.l, 1] }[r] : null;
  }
  /** 照画法画出来、描上边。热气和烟不描边，最后再画。 */
  function ink([w, h, fn, , late], flat, f, more, flip) {
    const pen = (b) => (flip ? mirror(b) : b), b = Px.brush(w, h);
    fn(pen(b), f, more);
    if (flat) return b.c;
    const c = out(b);
    if (!late) return c;
    const top = Px.brush(w, h), all = Px.brush(c.width, c.height);
    late(pen(top), f);
    return all.put(c, 0, 0).put(top.c, 1, 1).c;
  }
  /** 画还没下到的家具：盖着一块布，先占着地方。 */
  function covered(id, r) {
    const [w, h] = G.Decor.dims(id, r || 0), W = w * TILE - 2, H = h * TILE + Math.min(G.FURNITURE[id].tall, 18);
    return memo(`cover:${w}:${H}`, () => {
      const b = Px.brush(W, H), col = '#e6dcc6';
      b.r(1, 1, W - 2, H - 2, col).r(0, 5, W, H - 5, col).r(1, 1, W - 2, 1, lit(col, 0.6)).r(0, H - 5, W, 5, dim(col, 0.14));
      for (let x = 4; x < W; x += 7) b.r(x, 6, 1, H - 6, dim(col, 0.12)).r(x + 1, H - 2, 3, 2, 'rgba(0,0,0,0.12)');
      return out(b);
    });
  }
  /** 这一件的画布。f 是第几帧，r 朝哪边，s 是这一局（图鉴里没有）。 */
  A.draw = (id, f = 0, r, s) => {
    if (!ART[id]) return covered(id, r);
    const more = MORE[id] ? MORE[id](s) : '', v = r ? look(id, r) : null, k = v ? r : 0;
    return memo(`${id}:${f}:${k}:${more}`, () => (!k ? ink(ART[id], FLAT[id], f, more) : v[1] === 2 ? Px.flipX(A.draw(id, f, 0, s)) : ink(v[0], FLAT[id], f, more, v[1])));
  };
  /** 原来就有的摆设（床、小桌……）转过去的样子：key、more 说这会儿是什么情形；没有这张画是 null，照旧画正面。 */
  A.turned = (kind, r, key, more) => { const v = r ? look(kind, r) : null; return v && v[0] ? memo(`${kind}:${key}:${r}`, () => ink(v[0], false, 0, more, v[1])) : null; };
  const HANG = A.HANG = -3;                                                    // 墙上的，正中在哪一行
  const frame = (o, time) => { const a = ART[o.id]; return a && a[3] ? a[3](o, time) : 0; };
  /** 返回 { c, x, y, sort }，和 Room.sprite 一样。env.snowy：外头落着雪，从第几列起是露天的。 */
  A.sprite = (o, env) => {
    let c = A.draw(o.id, frame(o, env.time), o.r, env.state);
    if (o.on === 'floor' && env.snowy && o.x >= env.snowy) c = c.snow || (c.snow = G.Objects.kit.snowed(c, 2));      // 院子里的落着雪
    const x = o.x * TILE + Math.round((o.w * TILE - c.width) / 2), bottom = (o.y + o.h) * TILE;
    if (o.on === 'wall') return { c, x, y: HANG - (o.y ? 0 : G.Home.ROW) - (c.height >> 1), sort: -49 };
    if (o.on === 'rug') return { c, x, y: o.y * TILE + Math.round((o.h * TILE - c.height) / 2), sort: -44 };
    return { c, x, y: bottom - c.height + 1, sort: bottom - 1 };
  };
  A.IDS = () => Object.keys(ART);

  // ---------- 坐着的人 ----------
  // 离家具正中往右几像素、脚离底边多高；摇椅、秋千再跟着帧数挪一点
  const SEAT = { stool: [0, 3], bench: [-7, 3], rocker: [0, 6], swing: [0, 7], couch: [6, 5], melon_stool: [0, 5], taro_stool: [0, 5], king_stool: [0, 5], napa_cushion: [0, 3], radish_pillow: [-1, 3], wood_horse: [-1, 7] };
  const SWAY = { rocker: [[-1, 0], [0, 0], [1, 0]], swing: [[0, 0], [0, 1], [0, -3]], wood_horse: [[0, 0], [-1, 0], [1, 0]] };
  /**
   * 坐在 o 上的人画在哪儿：{ x, y 脚底, sort, dir 脸朝哪边, over 挡在人前头的那一截 }；躺着的给一张画布 { c, x, y, sort, over }。look 是人的样子。
   * 转过来的坐哪儿写在 VIEW 的 sit 里：[往右几像素, 脚离底边多高, 底下多高一截挡在人前头, 摇起来一帧帧往哪儿挪]。
   * 坐得下两个人的，她坐 sit 那头，别人坐的写在 mate 里，写法一样；朝右的照着朝左的对翻，两位正好换一头。
   */
  A.seat = (o, time, look) => {
    const r = o.r || 0, f = frame(o, time), v = VIEW[o.id] || {}, dir = G.Decor.face(o), cx = (o.x + o.w / 2) * TILE, bottom = (o.y + o.h) * TILE;
    const two = !!v.mate, sit = two && (look !== G.Sprites.her(G.state)) !== (r === 3) ? v.mate : v.sit, at = sit && (sit['flbr'[r % 4]] || (r === 3 && sit.l && [-sit.l[0], ...sit.l.slice(1)]));
    const hide = (n) => {                                                     // n 是底下多高一截；写成一张画的，照着画
      const c = memo(`over:${o.id}:${f}:${r}:${sit === v.sit}`, () => {
        if (Array.isArray(n)) return ink(n, false, f, '', r === 3 && !sit.r);
        const all = A.draw(o.id, f, r, G.state), b = Px.brush(all.width, Math.min(n, all.height));
        b.g.drawImage(all, 0, b.h - all.height);
        return b.c;
      });
      return { c, x: o.x * TILE + Math.round((o.w * TILE - c.width) / 2), y: bottom - c.height + 1, sort: bottom - (two ? 0.499 + at[1] / 500 : 0.4) };      // 两个人的：靠里那位先画，连挡着他的一起
    };
    if (at && o.id !== 'daybed') {
      const [dx, dy] = (at[3] || SWAY[o.id] || [])[f] || [0, 0];
      return { x: cx + at[0] + (r === 3 && !sit.r ? -dx : dx), y: bottom - at[1] + dy, sort: bottom - 0.5 - (two ? at[1] / 500 : 0), dir, over: at[2] ? hide(at[2]) : null };
    }
    const seat = SEAT[o.id] || [0, 4], [dx, dy] = (SWAY[o.id] || [])[f] || [0, 0], left = r === 4 || r === 2;
    if (o.id !== 'daybed' && v.lie) {                                          // 别处画的躺着的：整张盖在家具上
      const c = memo(`lie:${o.id}:${r}:${f}:${JSON.stringify(look)}`, () => v.lie(look, r, f));
      return { c, x: o.x * TILE + Math.round((o.w * TILE - c.width) / 2), y: bottom - c.height + 1, sort: bottom - 0.5 };
    }
    if (o.id !== 'daybed') return { x: cx + (left ? -seat[0] : seat[0]) + dx, y: bottom - seat[1] + dy, sort: bottom - 0.5, dir };
    if (at) return { c: memo(`lie:v${r}:${JSON.stringify(look)}`, () => VIEW.daybed.lie(look, r)), x: o.x * TILE - 4, y: bottom - at[1], sort: bottom - 0.5, over: at[2] ? hide(at[2]) : null };
    const c = memo(`lie:${left ? 1 : 0}:${JSON.stringify(look)}`, () => {      // 躺下：头靠着枕头，一条薄被从肩膀盖到脚
      const b = Px.brush(32, 24), all = Px.brush(40, 34);
      for (let i = 2; i < 31; i++) {
        const top = i < 10 ? 6 : i < 14 ? i - 4 : 10 - Math.round(1.6 * Math.sin((i - 14) / 16 * Math.PI)) + (i > 28 ? 1 : 0);
        b.r(i, top, 1, Math.min(19, i + 9) - top, i % 6 === 2 ? '#a8d4e4' : '#6fa8c0').p(i, top, '#d4eef6');
      }
      all.put(out(b), 3, 7);
      all.g.drawImage(G.Sprites.char(look).down[0], 0, 0, 16, 14, 2, 2, 16, 14);
      return left ? Px.flipX(all.c) : all.c;
    });
    return { c, x: o.x * TILE - 4, y: bottom - 32, sort: bottom - 0.5 };
  };

  // ---------- 家具册里的小样、图标 ----------
  /** 墙纸、地板的一小块。id 是 'paper'、'board' 时，给原来那种。 */
  A.swatch = (id) => memo('swatch:' + id, () => {
    const f = G.FURNITURE[id], b = Px.brush(46, 32), on = f ? f.on : id, r = (x, y, w, h, c) => b.r(x, on === 'paper' ? y : y - 32, w, h, c);
    if (on === 'paper') { if (f) A.PAPERS[id](r, 0, 46, 0, 31, 1); else G.Room.LIME(r, 0, 46, 0, 31, 1); } else if (f) A.BOARDS[id](r, 0, 46, 4); else G.Room.PINE(r, 0, 46, 4);
    return out(b);
  });
  const urls = new WeakMap();
  /** 原来就有的那件摆设，这会儿的样子。 */
  const fixture = (id, s) => G.Room.sprite(G.FIXTURES[id], { state: s, time: 0, who: '' }).c;
  /** 家具册里那张画：一段图的网址，和它的宽高。 */
  A.pic = (id, s) => {
    const c = G.FURNITURE[id] && G.FURNITURE[id].w ? A.draw(id, 0, 0, s) : G.FIXTURES[id] ? fixture(id, s) : A.swatch(id);
    if (!urls.has(c)) urls.set(c, c.toDataURL());
    return { url: urls.get(c), w: c.width, h: c.height };
  };
  /** 图标：整件缩到 14 × 14 以内，边上不要半透明的，外头再描一圈边。 */
  function small(b, id) {
    let c = null, m = 0;
    if (ART[id]) { const q = Px.brush(ART[id][0], ART[id][1]); ART[id][2](q, 0, MORE[id] ? MORE[id](null) : ''); c = q.c; }
    else if (G.FURNITURE[id] && G.FURNITURE[id].w) { c = covered(id); m = 1; }
    else if (G.FIXTURES[id]) { c = fixture(id, G.state || G.newState()); m = 1; }      // 这张已经描过边了，去掉那一圈
    else { const [x, y] = id === 'w_lotus' ? [15, 18] : [6, 6]; b.g.drawImage(A.swatch(id), x, y, 14, 14, 0, 0, 14, 14); return; }
    const w0 = c.width - 2 * m, h0 = c.height - 2 * m, k = Math.min(1, 14 / w0, 14 / h0), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    b.g.imageSmoothingEnabled = true; b.g.imageSmoothingQuality = 'high';
    b.g.drawImage(c, m, m, w0, h0, (14 - w) >> 1, 14 - h, w, h);
    const d = b.g.getImageData(0, 0, 14, 14);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 90 ? 255 : 0;
    b.g.putImageData(d, 0, 0);
  }
  for (const id of Object.keys(G.FURNITURE).concat(Object.keys(G.FIXTURES))) {
    G.Icons.define('fu_' + id, (b) => small(b, id));
    if (G.FURNITURE[id] && !G.FURNITURE[id].price && !G.Icons.has(id)) G.Icons.define(id, (b) => small(b, id));      // 送的那十件，别的包直接拿名字当图标用
  }
  /** 别的文件画的家具（自家地里种出来的那几件，在 art/farm.js）从这儿登记，写法同 ART；vary 同 MORE。晚到的，先前画过的小样不要了。 */
  A.add = (more, vary) => { G.join(ART, more); G.join(MORE, vary || {}); for (const id of Object.keys(more)) { G.Icons.forget(id); G.Icons.forget('fu_' + id); } };
  /** 画家具用的几样小工具，别的文件里的家具也拿这些。 */
  A.kit = { plank, legs, jar, bloom, steam, folding, SEASON, LIT: { WOODL, HI, GOLD, RED, BAM, BAML, BAMD, ROSE, ROSEL, ROSED } };
  /** 图鉴页用。 */
  A.gallery = () => Object.keys(G.FURNITURE).map((id) => [G.FURNITURE[id].name, ART[id] ? A.draw(id, ART[id][3] ? 1 : 0) : A.swatch(id)]);
})(globalThis.G = globalThis.G || {});
