// 相框和小张：八样底纸各自的边和角花、相册里的小张、还没照的那张草稿、挂在墙上的小相框。跟着 art/album*.js 一起晚到。
// G.AlbumArt.photo(g, 宽, 高, 格子, 相片, 秒, 底下留几格写字)  连框带画
// G.AlbumArt.card(宽, 高, 相框, 底下留几格)  只有框，中间空着；hole(…) 是中间那块在哪儿
// G.AlbumArt.thumb(格子, 相片)  相册里的小张；draft(格子) 还空着的，淡墨勾个样子；mini(格子或者相片) 挂在墙上看的，30 × 22
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, A = G.AlbumArt, K = A.kit, { hash2 } = G, { bough, eave, clump, LEAF, LINE } = K;
  const M = 7;                                   // 边有几格宽

  /** 一张纸：亮边在左上，暗边在右下，散着几道纸纹，四个角磨圆一点。cols = [纸, 亮, 暗, 纹]。 */
  function paper(b, cols) {
    const { w, h } = b;
    b.r(0, 0, w, h, cols[0]);
    for (let i = 0; i < w * h / 130; i++) b.r(hash2(i, 5) * w, hash2(i, 6) * h, 2 + i % 3, 1, i % 2 ? cols[1] : cols[3]);
    b.r(0, 0, w, 1, cols[1]).r(0, 0, 1, h, cols[1]).r(0, h - 1, w, 1, cols[2]).r(w - 1, 0, 1, h, cols[2]);
  }
  const round = (b) => { for (const [x, y] of [[0, 0], [b.w - 1, 0], [0, b.h - 1], [b.w - 1, b.h - 1]]) b.clear(x, y, 1, 1); };
  /** 画四周勾两道线：外头一道 out，挨着画的一道 inn。 */
  const lines = (b, q, out, inn) => { b.r(q.x - 3, q.y - 3, q.w + 6, 1, out).r(q.x - 3, q.y + q.h + 2, q.w + 6, 1, out).r(q.x - 3, q.y - 3, 1, q.h + 6, out).r(q.x + q.w + 2, q.y - 3, 1, q.h + 6, out).r(q.x - 1, q.y - 1, q.w + 2, q.h + 2, inn); };
  /** 雪花：六个尖，r 多大。 */
  function flake(b, x, y, r, col) { for (let i = -r; i <= r; i++) { b.p(x + i, y, col).p(x, y + i, col); if (Math.abs(i) < r * 0.75) b.p(x + i, y + i, col).p(x + i, y - i, col); } for (const s of [-1, 1]) b.p(x + s * (r - 1), y - 1, col).p(x + s * (r - 1), y + 1, col).p(x - 1, y + s * (r - 1), col).p(x + 1, y + s * (r - 1), col); }
  /** 一片荷叶：圆的，一道缺口，叶脉从当中散开。 */
  function pad(b, x, y, r, dark) {
    const c = dark ? ['#6fae5e', '#4d9152', '#35744a'] : ['#a8d878', '#74b85e', '#4d9152'];
    b.ell(x, y, r, r * 0.62, c[2]).ell(x, y - 1, r - 0.6, r * 0.58, c[1]).ell(x - r * 0.2, y - r * 0.16, r * 0.62, r * 0.34, c[0]);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3; for (let k = 2; k < r - 1; k++) if (k % 5) b.p(Math.round(x + Math.cos(a) * k), Math.round(y - 1 + Math.sin(a) * k * 0.6), c[2]); }
    b.p(x, y - 1, '#e8f8c0');
  }
  /** 荷花，半开的。 */
  function lotus(b, x, y, k) { b.r(x, y, 1, 14, '#5a9a4e').r(x + 1, y + 2, 1, 12, '#3f7a42'); for (const [dx, w, h, c] of [[-5, 5, 6, '#f294b0'], [6, 5, 6, '#e8809e'], [-3, 5, 8, '#ffb8cc'], [3, 5, 8, '#ffa8c0'], [0, 5, 10, '#ffd6e2']]) b.ell(x + dx * k + 0.5, y - h * 0.4 * k, w * 0.6 * k, h * 0.55 * k, c); b.ell(x + 0.5, y - 4 * k, 1.6, 3, '#fff0f4'); }
  /** 一格一格的水纹：几道同心的弧，一行错开半格。 */
  function waves(b) { b.r(0, 0, b.w, b.h, '#2f6fa8'); for (let r = -1; r < b.h / 5 + 1; r++) for (let i = -1; i < b.w / 12 + 1; i++) { const x = i * 12 + (r % 2 ? 6 : 0) + 6, y = r * 5 + 7; b.ell(x, y, 6.4, 6.4, '#2a5f98').ell(x, y, 5.6, 5.6, '#8ccbe4').ell(x, y, 4.4, 4.4, '#3f86b8').ell(x, y, 3.2, 3.2, '#c4ecf4').ell(x, y, 2, 2, '#3f86b8'); } }
  /** 织锦：菱格里一朵一朵小花。 */
  function brocade(b) { b.r(0, 0, b.w, b.h, '#b8302e'); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const u = (x + y) % 14, v = ((x - y) % 14 + 14) % 14; if (!u || !v) b.p(x, y, '#e8a83c'); } for (let r = 0; r < b.h / 7 + 1; r++) for (let i = 0; i < b.w / 14 + 1; i++) { const x = i * 14 + (r % 2 ? 0 : 7), y = r * 7; b.r(x - 1, y, 3, 1, '#ffd86a').r(x, y - 1, 1, 3, '#ffd86a').p(x, y, '#fff6d0'); } }

  // 每一样：back 底纸；hole 中间不是方的，自己挖；front 挖空以后压在上头的角花；label 底下写字的地方垫一条白纸，边是什么颜色
  const FRAME = {
    plain: {
      back: (b, q) => { paper(b, ['#fbf3df', '#fffdf4', '#d8c6a0', '#efe2c4']); lines(b, q, '#e0cda2', '#a8875a'); },
      front: (b, q) => { for (const [x, y, dx, dy] of [[q.x, q.y, 1, 1], [q.x + q.w - 1, q.y, -1, 1], [q.x, q.y + q.h - 1, 1, -1], [q.x + q.w - 1, q.y + q.h - 1, -1, -1]]) for (let i = 0; i < 9; i++) { const w = 9 - i, y1 = y - dy + dy * i; b.r(dx > 0 ? x - 1 : x + 2 - w, y1, w, 1, i ? '#c89a62' : '#e8c48c').p(dx > 0 ? x - 2 + w : x + 2 - w, y1, '#7a5632'); } },      // 贴相片的四个纸角
    },
    gui: {
      back: (b, q) => { paper(b, ['#fff0c4', '#fffae2', '#dcbc74', '#f8dfa0']); for (let i = 0; i < b.w * b.h / 210; i++) b.r(hash2(i, 15) * b.w, hash2(i, 16) * b.h, 1, 1, '#f0b43a'); lines(b, q, '#e8b850', '#b8863a'); },
      front: (b, q, k) => { bough(b, -3, 5, 1, 50 * k, 12 * k, 'osmanthus', 6 * k + 1, 3); bough(b, b.w + 3, q.y + q.h + 2, -1, 40 * k, -8 * k, 'osmanthus', 5 * k + 1, 8); },
    },
    xue: {
      back: (b, q) => { paper(b, ['#e2eefb', '#ffffff', '#a8c0e0', '#cfe0f4']); for (let i = 0; i < (b.w + b.h) / 11; i++) { const x = hash2(i, 25) * b.w, y = hash2(i, 26) * b.h; flake(b, Math.round(x), Math.round(y), 2, '#ffffff'); } lines(b, q, '#b4cdea', '#6f8fc0'); },
      front: (b, q, k) => {
        for (let x = 0; x < b.w; x++) { const d = Math.round(3 + Math.sin(x * 0.16) * 1.4 + Math.sin(x * 0.053 + 1) * 2.2); b.r(x, 0, 1, d + 1, '#ffffff').p(x, d + 1, '#b8d0ee'); if (x % 17 === 9) for (let j = 0; j < 5 * k + 2; j++) b.r(x - (j < 3 ? 1 : 0), d + 1 + j, j < 3 ? 2 : 1, 1, j % 3 ? '#e8f4ff' : '#b8d8f4'); }
        for (const [x, y, r] of [[q.x + 4, q.y + q.h - 5, 8], [q.x + 19, q.y + q.h + 1, 4], [q.x + q.w - 3, q.y + 9, 6], [q.x + q.w - 14, q.y + 2, 3]]) { const R = Math.max(2, Math.round(r * k)); flake(b, Math.round(x) + 1, Math.round(y) + 1, R, '#6f8fc0'); flake(b, Math.round(x), Math.round(y), R, '#ffffff'); }
      },
    },
    tao: {
      back: (b, q) => { paper(b, ['#ffe4ea', '#fff6f8', '#e0a4b4', '#ffd0da']); for (let i = 0; i < (b.w + b.h) / 9; i++) b.r(hash2(i, 35) * b.w, hash2(i, 36) * b.h, 2, 2, '#ffb8c8').p(hash2(i, 35) * b.w, hash2(i, 36) * b.h, '#ffffff'); lines(b, q, '#f4b4c4', '#c06a84'); },
      front: (b, q, k) => { bough(b, b.w + 3, 4, -1, 56 * k, 14 * k, 'spring', 6 * k + 1, 5); bough(b, -3, q.y + q.h + 3, 1, 34 * k, -8 * k, 'spring', 5 * k + 1, 11); for (let i = 0; i < 7; i++) b.r(q.x + 8 + hash2(i, 45) * (q.w - 16), q.y + q.h - 1 + hash2(i, 46) * 7, 3, 2, i % 2 ? '#ffb0c6' : '#fff0f4'); },
    },
    he: {
      back: (b, q) => { paper(b, ['#e0f2dc', '#f6fdf2', '#98bf94', '#cbe6c6']); for (let i = 0; i < (b.w + b.h) / 16; i++) b.r(hash2(i, 55) * b.w, hash2(i, 56) * b.h, 6, 1, '#b4d8c4'); lines(b, q, '#a4cf9c', '#5a8a5e'); },
      front: (b, q, k) => { const y = q.y + q.h; pad(b, 27 * k, y + 1, 11 * k + 1, true); pad(b, 11 * k, y - 3, 15 * k + 1); lotus(b, Math.round(34 * k), Math.round(y - 13 * k), 0.5 + 0.5 * k); pad(b, b.w - 12 * k, y + 1, 12 * k + 1); pad(b, b.w - 4 * k, q.y + 1, 9 * k + 1, true); },
    },
    lang: {
      label: '#8a6a3c',
      back: (b, q) => { waves(b); b.r(q.x - 4, q.y - 4, q.w + 8, q.h + 8, '#fff6dc').r(q.x - 3, q.y - 3, q.w + 6, q.h + 6, '#e8d09a').r(q.x - 1, q.y - 1, q.w + 2, q.h + 2, '#8a6a3c'); },
      front: (b, q, k) => {
        const y = q.y + q.h; for (let x = q.x; x < q.x + q.w; x++) { const d = Math.round(2 + (Math.sin(x * 0.14) + 1) * 2.4 * k + (x < q.x + 26 * k ? (26 * k - x + q.x) * 0.3 : 0) + (x > q.x + q.w - 26 * k ? (x - q.x - q.w + 26 * k) * 0.3 : 0)); b.r(x, y - d, 1, d, '#5fb4d8').r(x, y - d, 1, 2, '#ffffff').r(x, y - d + 3, 1, 1, '#c4ecf4'); }      // 浪拍上来一点
        const s = Math.round(b.w - 13 * k), t = Math.round(y - 1); b.ell(s, t, 7 * k, 5.4 * k, LINE).ell(s, t, 6.2 * k, 4.6 * k, '#ffd0b0').ell(s - 1, t - 1, 4 * k, 2.8 * k, '#fff0dc'); for (const d of [-3, 0, 3]) b.line(s, t + 4 * k, s + d * k, t - 4 * k, '#e89a78');      // 一枚贝壳
      },
    },
    jin: {
      label: '#f2c04a',
      back: (b, q) => { brocade(b); b.r(0, 0, b.w, 1, '#ffd86a').r(0, 0, 1, b.h, '#ffd86a').r(0, b.h - 1, b.w, 1, '#7a1c22').r(b.w - 1, 0, 1, b.h, '#7a1c22').r(q.x - 3, q.y - 3, q.w + 6, q.h + 6, '#6a1a20').r(q.x - 2, q.y - 2, q.w + 4, q.h + 4, '#f2c04a').r(q.x - 1, q.y - 1, q.w + 2, q.h + 2, '#8a561f'); },
      front: (b, q, k) => { for (const [x, y, dx, dy] of [[q.x - 3, q.y - 3, 1, 1], [q.x + q.w + 2, q.y - 3, -1, 1], [q.x - 3, q.y + q.h + 2, 1, -1], [q.x + q.w + 2, q.y + q.h + 2, -1, -1]]) { const n = Math.round(15 * k + 2); for (let i = 0; i < n; i++) { const w = Math.round((1 - Math.pow(i / n, 0.7)) * n); if (w < 1) continue; const l = dx > 0 ? x : x + 1 - w, y1 = y + dy * i; b.r(l, y1, w, 1, i % 4 === 3 ? '#c8862a' : '#f2c04a').p(dx > 0 ? l + w - 1 : l, y1, '#7a4a1c'); } b.r(x + dx * 3 - 1, y + dy * 3 - 1, 3, 3, '#b8302e').p(x + dx * 3, y + dy * 3, '#ffe9a0'); } },
    },
    yue: {
      back: (b) => { b.r(0, 0, b.w, b.h, '#efe8dc'); for (let i = 0; i < b.w * b.h / 90; i++) b.r(hash2(i, 65) * b.w, hash2(i, 66) * b.h, 3 + i % 4, 1, i % 2 ? '#fbf6ec' : '#ded4c4'); },
      hole: (b, q) => { const { x, y, rx, ry } = moongate(q); b.ell(x, y, rx + 6, ry + 6, '#6c687a').ell(x, y, rx + 5, ry + 5, '#a8a4b0').ell(x - 0.6, y - 1, rx + 3.6, ry + 3.6, '#d4d0d8').ell(x, y, rx + 1.4, ry + 1.4, '#6c687a'); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; b.line(Math.round(x + Math.cos(a) * (rx + 2)), Math.round(y + Math.sin(a) * (ry + 2)), Math.round(x + Math.cos(a) * (rx + 5)), Math.round(y + Math.sin(a) * (ry + 5)), '#8a8696'); } K.hole(b, x, y, rx, ry); },
      front: (b, q, k) => {
        eave(b, 0, b.w, -2, Math.round(5 + 4 * k), 'grey');
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = s < 0 ? 3 + i * 5 * k : b.w - 5 - i * 5 * k, h = (62 - i * 13) * k, y0 = q.y + q.h + 3; if (s > 0 && i > 1) continue; for (let j = 0; j < h; j++) b.p(x0 + Math.sin(j * 0.05) * 2, y0 - j, j % 9 === 0 ? '#c4dc82' : '#6f9a44'); for (let j = 1; j < 6; j++) { const y1 = y0 - h * (0.3 + j * 0.14), X = x0 + Math.sin(h * 0.05) * 2; for (const d of [-1, 1]) for (let n = 0; n < 7 * k + 2; n++) b.r(X + d * n, y1 + n * 0.5 + (d > 0 ? 2 : 0), 2, 1, n % 3 ? '#7fb04c' : '#a8cc5a'); } }      // 墙根几竿竹子
      },
    },
  };
  /** 月洞：在那块方的正中，矮的那边撑满。 */
  const moongate = (q) => { const ry = q.h / 2 - 1, rx = Math.min(q.w / 2 - 1, ry * 1.24); return { x: q.x + q.w / 2, y: q.y + q.h / 2, rx, ry }; };

  /** 画露出来的那块：{ x, y, w, h }。底下留 low 格写字。 */
  A.hole = (W, H, frame, low) => { const top = frame === 'yue' ? M + 6 : M; return { x: M, y: top, w: W - M * 2, h: H - top - M - (low || 0) }; };
  /** 一只框，中间挖空。小的那种，角花跟着小一圈。 */
  A.card = (W, H, frame, low) => K.part(`card:${W}:${H}:${frame}:${low || 0}`, () => {
    const b = Px.brush(W, H), q = A.hole(W, H, frame, low), F = FRAME[frame] || FRAME.plain, k = G.clamp(Math.min(W / 176, H / 130), 0.62, 1.15);
    F.back(b, q);
    if (F.hole) F.hole(b, q); else { b.clear(q.x, q.y, q.w, q.h); b.g.fillStyle = 'rgba(40,22,50,.3)'; b.g.fillRect(q.x, q.y, q.w, 1); b.g.fillRect(q.x, q.y, 1, q.h); }
    if (F.label && low) { const y = q.y + q.h + 4, h = H - y - 3; b.r(q.x + 1, y - 1, q.w - 2, h + 2, F.label).r(q.x + 2, y, q.w - 4, h, '#fff6dc').r(q.x + 2, y, q.w - 4, 1, '#fffdf4').r(q.x + 2, y + h - 1, q.w - 4, 1, '#dcc698'); }      // 花边上写字看不清，垫一条白纸
    F.front(b, q, k);
    round(b);
    return b.c;
  });

  /** 连框带画，见文件开头。 */
  A.photo = (g, W, H, id, pic, t, low) => {
    const q = A.hole(W, H, pic.frame, low);
    g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); g.translate(q.x, q.y);
    A.draw(g, q.w, q.h, id, pic, t);
    g.restore();
    g.drawImage(A.card(W, H, pic.frame, low), 0, 0);
  };

  // ---------- 小张 ----------
  A.TW = 176; A.TH = 118;                       // 相册里的小张多大
  const small = new Map(), FEW = 90;
  const keep = (key, make) => { let c = small.get(key); if (c) small.delete(key); else { c = make(); if (small.size >= FEW) small.delete(small.keys().next().value); } small.set(key, c); return c; };
  /** 相片换了没有：日子、穿戴、相框……有一样不同就是另一张。 */
  const mark = A.mark = (pic) => JSON.stringify([pic.day, pic.at, pic.sky, pic.theme, pic.her, pic.him, pic.pose, pic.frame]);
  const T0 = 2.4;                                // 小张停在第几秒：眼睛睁着，灯不歪
  A.thumb = (id, pic) => keep(`t:${id}:${mark(pic)}`, () => { const c = Px.make(A.TW, A.TH); A.photo(c.getContext('2d'), A.TW, A.TH, id, pic, T0, 0); return c; });
  /** 画好了没有。没画好的一帧画一张，翻页就不卡。 */
  A.has = (id, pic) => small.has(pic ? `t:${id}:${mark(pic)}` : 'd:' + id);
  /** 还空着的格子：淡墨在黄纸上勾个样子，人是虚的。 */
  A.draft = (id) => keep('d:' + id, () => {
    const w = A.TW, h = A.TH, c = Px.make(w, h), g = c.getContext('2d'), d = G.ALBUM[id];
    A.draw(g, w, h, id, { her: ['', ''], him: null, sky: '晴天', at: 11, theme: d.themes && Object.keys(d.themes)[0] }, T0);
    const im = g.getImageData(0, 0, w, h), q = im.data, lum = (i) => (q[i] * 0.3 + q[i + 1] * 0.59 + q[i + 2] * 0.11) / 255, L = new Float32Array(w * h);
    for (let i = 0; i < L.length; i++) L[i] = lum(i * 4);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {      // 颜色一换就是一道墨线，暗的地方淡淡染一层
      const e = Math.abs(L[i] - L[x ? i - 1 : i]) + Math.abs(L[i] - L[y ? i - w : i]), ink = Math.min(1, e * 1.5) * 0.62 + (1 - L[i]) * 0.2, edge = Math.min(x, y, w - 1 - x, h - 1 - y), a = Math.max(0, ink) * Math.min(1, edge / 14);
      q[i * 4] = 244 - 128 * a; q[i * 4 + 1] = 232 - 142 * a; q[i * 4 + 2] = 204 - 136 * a; q[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  });

  const RIM = { plain: ['#e8c48c', '#8a5a34'], gui: ['#ffd65a', '#a8701f'], xue: ['#ffffff', '#6f8fc0'], tao: ['#ffc0d0', '#b85a7c'], he: ['#a8d878', '#3f7a42'], lang: ['#8ccbe4', '#2a5f98'], jin: ['#f2c04a', '#8f2226'], yue: ['#e0dce2', '#5f5b6c'] };
  /** 挂在墙上看的小张，30 × 22 带框：把两个人跟前那一块缩四成一。认得格子，也认得相片。 */
  A.mini = (one) => {
    const { pics } = G.state.album, id = typeof one === 'string' ? one : Object.keys(pics).find((k) => pics[k] === one), pic = pics[id];
    if (!pic) return null;
    return keep(`m:${id}:${mark(pic)}`, () => {
      const W = 176, H = 118, c = Px.make(W, H), g = c.getContext('2d');
      A.draw(g, W, H, id, pic, T0);
      const x0 = (W - 104) >> 1, y0 = H - 72 - 9, d = g.getImageData(x0, y0, 104, 72).data, b = Px.brush(30, 22), [hi, lo] = RIM[pic.frame] || RIM.plain;
      b.r(0, 0, 30, 22, lo).r(0, 0, 30, 1, hi).r(0, 0, 1, 22, hi).r(1, 1, 28, 20, hi).r(2, 2, 26, 18, lo);
      for (let y = 0; y < 18; y++) for (let x = 0; x < 26; x++) {
        let r = 0, q = 0, l = 0;
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const n = ((y * 4 + j) * 104 + x * 4 + i) * 4; r += d[n]; q += d[n + 1]; l += d[n + 2]; }
        const up = (v) => Math.max(0, Math.min(255, (v / 16 - 128) * 1.16 + 136));      // 缩小了发灰，提一提
        b.p(x + 2, y + 2, `rgb(${up(r) | 0},${up(q) | 0},${up(l) | 0})`);
      }
      return b.c;
    });
  };
  Px.onLost(() => { small.clear(); });
})(globalThis.G = globalThis.G || {});
