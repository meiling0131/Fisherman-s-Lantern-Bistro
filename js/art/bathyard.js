// 温泉馆的院子：地上铺的、四口池子的石沿和水面、竹篱、门头、更衣的木屋、暖阁（五级是观雪楼）、池边那棵树；1–5 级、四季各是什么样。
// 一帧一帧会动的（热气、水光、落进水里就化的雪）在 view/bathview.js，泡着的人和半夜的小家伙在 art/bathfolk.js。晚到的。
// 坐标都从院子的左上角（第 1 格、第 9 格）算起，一格 16 像素；地上那张图四边各多出一截 PAD。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, O = G.Objects, K = O.kit;
  const A = (G.BathArt = {});
  const memo = Px.memo(), { out } = Px, { lit, dim } = C;
  const PAD = (A.PAD = { l: 12, t: 8, r: 14, b: 10 }), W = 96, H = 128;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#e8b23a', LINE = PAL.line;
  const BOARD = ['#e0b67c', '#cf9f66', '#b98550', '#8a5c36'], BAMBOO = ['#e3dc92', '#c3bd68', '#98964a', '#6a6a34'], SLATE = ['#8fa0b8', '#66768f', '#4d5b75', '#38435a'];
  const STONES = [['#e4e0dc', '#bcb6b8', '#918b95', '#6a6473'], ['#dcd3c4', '#b8ab9c', '#8f8279', '#68595c'], ['#cfd6dc', '#a3adb8', '#7a8494', '#565d70']];

  /** 柔和的噪声：cell 是一小格几个像素。 */
  const noise = (cell, salt) => (x, y) => {
    const X = Math.floor(x / cell), Y = Math.floor(y / cell), tx = x / cell - X, ty = y / cell - Y, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty), at = (i, j) => G.hash2(X + i + salt, Y + j);
    return G.lerp(G.lerp(at(0, 0), at(1, 0), sx), G.lerp(at(0, 1), at(1, 1), sx), sy);
  };
  /** 整个院子那么大的一张透明纸，原点在院子左上角。 */
  const sheet = () => { const b = Px.brush(W + PAD.l + PAD.r, H + PAD.t + PAD.b); b.g.translate(PAD.l, PAD.t); return b; };

  // ---------- 石头 ----------

  /** 一块圆石头，中心 (x, y)，半径 rx × ry；look 是雪天就顶一层雪，moss 长青苔。 */
  function boulder(b, x, y, rx, ry, seed, look, moss) {
    const [hi, mid, low, dark] = STONES[Math.floor(G.hash2(seed, 7) * 3)];
    b.ell(x, y, rx + 1, ry + 1, LINE).ell(x, y, rx, ry, dark).ell(x - 0.3, y - ry * 0.16, rx * 0.94, ry * 0.82, low).ell(x - rx * 0.14, y - ry * 0.26, rx * 0.76, ry * 0.64, mid).ell(x - rx * 0.28, y - ry * 0.46, rx * 0.44, ry * 0.32, hi);
    if (look === 'snow') b.ell(x, y - ry * 0.5, rx * 0.86, ry * 0.52, '#d3e2ef').ell(x - 0.4, y - ry * 0.62, rx * 0.78, ry * 0.42, '#ffffff');
    else if (moss) b.ell(x + rx * 0.2, y - ry * 0.55, rx * 0.5, ry * 0.32, '#7fb04a').p(Math.round(x + rx * 0.1), Math.round(y - ry * 0.8), '#a5cf62');
  }
  Object.assign(A, { boulder, BAMBOO });          // 剧情画也用，见 art/bathlore.js

  // ---------- 四口池子 ----------

  // 水面的样子：中心、半径；box 是木头方池；wob 是歪一点的边 [[几个瓣, 歪多少, 从哪儿起]]
  const SHAPE = (A.SHAPE = {
    spring: { x: 15.5, y: 94, rx: 16, ry: 12.5, wob: [[3, 0.06, 1], [5, 0.04, 0]] },
    fence: { x: 80, y: 94, rx: 13.5, ry: 12, box: true },
    herb: { x: 15.5, y: 50, rx: 14, ry: 11.5 },
    big: { x: 73.5, y: 43, rx: 24, ry: 18.5, pow: 2.5, wob: [[3, 0.05, 2], [4, 0.05, 0.6], [7, 0.025, 0]] },
  });
  /** 离池子中心多远：1 是水边，小于 1 在水里。 */
  const reach = (A.reach = (p, x, y) => {
    const dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry;
    if (p.box) return Math.max(Math.abs(dx), Math.abs(dy));
    const n = p.pow || 2, a = Math.atan2(dy, dx), far = Math.pow(Math.pow(Math.abs(dx), n) + Math.pow(Math.abs(dy), n), 1 / n);
    return far / (p.wob || []).reduce((k, [m, by, at]) => k + by * Math.sin(m * a + at), 1);
  });
  /** 天然的石沿：沿着水边摆一圈大小不一的石头，后头的先画。 */
  function rocks(p, look, seed, big) {
    const b = sheet(), list = [];
    for (let a = 0; a < Math.PI * 2;) {
      const r = (big ? 3.4 : 2.9) + G.hash2(Math.round(a * 97), seed) * (big ? 2.4 : 1.6);
      let k = 1; while (reach(p, p.x + Math.cos(a) * p.rx * k, p.y + Math.sin(a) * p.ry * k) < 1) k += 0.02;
      list.push([p.x + Math.cos(a) * (p.rx * k + r * 0.55), p.y + Math.sin(a) * (p.ry * k + r * 0.5), r * 1.12, r * (Math.sin(a) > 0.2 ? 0.84 : 0.96), Math.round(a * 131) + seed]);
      a += (r * 1.55) / Math.hypot(Math.sin(a) * p.rx, Math.cos(a) * p.ry);
    }
    list.sort((q, t) => q[1] - t[1]).forEach(([x, y, rx, ry, s], i) => boulder(b, x, y, rx, ry, s, look, i % 4 === 1));
    return b.c;
  }
  /** 一圈凿平了的石条，中间是药汤。 */
  function slabs(p, look) {
    const b = sheet(), [hi, mid, low, dark] = STONES[2], snow = look === 'snow';
    b.ell(p.x, p.y + 2.5, p.rx + 6, p.ry + 5.4, LINE).ell(p.x, p.y + 2, p.rx + 5, p.ry + 4.6, dark).ell(p.x, p.y, p.rx + 5, p.ry + 4.4, low).ell(p.x - 0.4, p.y - 0.8, p.rx + 4.2, p.ry + 3.6, mid);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2; b.line(p.x + Math.cos(a) * (p.rx + 1), p.y + Math.sin(a) * (p.ry + 1), p.x + Math.cos(a) * (p.rx + 5), p.y + Math.sin(a) * (p.ry + 4.4), low); }
    for (let i = 0; i < 40; i++) { const a = Math.PI + (i / 40) * Math.PI; b.p(p.x + Math.cos(a) * (p.rx + 4), p.y + Math.sin(a) * (p.ry + 3.4), snow ? '#ffffff' : hi); if (snow) b.p(p.x + Math.cos(a) * (p.rx + 3), p.y + Math.sin(a) * (p.ry + 2.6), '#ffffff'); }
    b.ell(p.x, p.y, p.rx + 0.8, p.ry + 0.8, LINE);
    b.g.globalCompositeOperation = 'destination-out'; b.ell(p.x, p.y, p.rx, p.ry, '#000');
    return b.c;
  }
  /** 刨平了的木头方池，四角包铜。 */
  function tub(p, look) {
    const b = sheet(), x = p.x - p.rx - 4, y = p.y - p.ry - 4, w = p.rx * 2 + 8, h = p.ry * 2 + 8;
    b.r(x - 1, y - 1, w + 2, h + 6, LINE).r(x, y, w, h + 4, BOARD[3]).r(x, y, w, h, BOARD[1]).r(x, y, w, 1, BOARD[0]).r(x, y, 1, h, BOARD[0]).r(x + w - 1, y + 1, 1, h - 1, BOARD[2]).r(x, y + h - 1, w, 1, BOARD[2]);
    for (let i = 6; i < w; i += 7) b.r(x + i, y + h, 1, 4, dim(BOARD[3], 0.35));
    b.r(x, y + h + 1, w, 1, '#5f5a66');
    for (const cx of [x, x + w - 4]) for (const cy of [y, y + h - 4]) b.r(cx, cy, 4, 4, '#c08a3a').r(cx, cy, 4, 1, '#f0c868').p(cx + 1, cy + 2, '#7a4c2c');
    if (look === 'snow') b.r(x + 4, y, w - 8, 2, '#ffffff').r(x, y + 4, 2, h - 8, '#ffffff').r(x + 4, y + 2, w - 8, 1, '#d3e2ef');
    b.r(x + 3, y + 3, w - 6, h - 6, LINE).clear(x + 4, y + 4, w - 8, h - 8);
    return b.c;
  }
  const RIM = { spring: (l) => rocks(SHAPE.spring, l, 11), fence: (l) => tub(SHAPE.fence, l), herb: (l) => slabs(SHAPE.herb, l), big: (l) => rocks(SHAPE.big, l, 47, true) };
  const rim = (id, look) => memo(`rim:${id}:${look === 'snow' ? 1 : 0}`, () => RIM[id](look));

  // 水的颜色：亮、面、底、深。撒了药各是什么颜色
  const WATER = (A.WATER = ['#e4fbf4', '#a9e6df', '#83d0cd', '#5fb2b9']);
  A.HERB = {
    mugwort: ['#e6f5c4', '#b4d58a', '#92bb6a', '#6d9650'], ginger: ['#fff0c0', '#f0cd84', '#dbae5e', '#b98a42'], osmanthus: ['#fff6bc', '#f7de80', '#e8c454', '#c79c3a'],
    leaf: ['#dcf8d8', '#a4e0b4', '#7cc898', '#58a47c'], mint: ['#d6fbff', '#94e2ee', '#68c8dc', '#48a2c0'], root: ['#f8dcc0', '#dca47c', '#c08058', '#965c40'],
  };
  const FRAMES = (A.FRAMES = 8);
  /** 第 f 张水面。herb 是撒了哪包药（空的是清水）。返回 { c, x, y 左上角 }。 */
  A.water = (id, f, herb) => memo(`water:${id}:${f}:${herb}`, () => {
    const p = SHAPE[id], cols = (A.HERB[herb] || WATER).map(C.hex2rgb), x0 = Math.floor(p.x - p.rx * 1.12), y0 = Math.floor(p.y - p.ry * 1.12), w = Math.ceil(p.rx * 2.24) + 1, h = Math.ceil(p.ry * 2.24) + 1, turn = (f / FRAMES) * Math.PI * 2;
    const wave = (x, y) => Math.sin(y * 0.92 + Math.sin(x * 0.21 + turn) * 1.5 + turn) * 0.9 + Math.sin(x * 0.19 - y * 0.34 + 1.7 - turn) * 0.8, mid = C.hex2rgb(C.mix((A.HERB[herb] || WATER)[1], (A.HERB[herb] || WATER)[2], 0.5));
    const c = Px.gen(w, h, (i, j) => {
      const x = x0 + i, y = y0 + j, d = reach(p, x + 0.5, y + 0.5);
      if (d >= 1.05) return null;
      const v = wave(x, y), top = reach(p, x + 0.5, y - 2.5) >= 1;
      if (top) return cols[3];
      if (v > 1.32 || (d > 0.92 && y > p.y)) return cols[0];
      return v < -0.95 && d < 0.8 ? cols[2] : v < -0.35 && d < 0.88 ? mid : cols[1];
    });
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(rim(id, ''), -x0 - PAD.l, -y0 - PAD.t);
    return { c, x: x0, y: y0 };
  });

  // ---------- 地上 ----------

  /** 一段木栈道，板子横着铺。 */
  function boards(b, x, y, w, h, look) {
    b.r(x - 1, y - 1, w + 2, h + 3, LINE).r(x, y, w, h + 1, BOARD[3]);
    for (let i = 0; i < h; i += 4) {
      const n = Math.min(4, h - i), tone = G.hash2(x + 3, y + i) < 0.5 ? 0 : 1;
      b.r(x, y + i, w, n, BOARD[tone + (n > 3 ? 0 : 1)]).r(x, y + i, w, 1, lit(BOARD[tone], 0.35)).r(x, y + i + n - 1, w, 1, BOARD[2]);
      for (let k = 0; k < w / 14; k++) b.r(x + 2 + Math.floor(G.hash2(y + i, k * 9 + x) * (w - 6)), y + i + 2, 3, 1, BOARD[2]);
      b.p(x + 1, y + i + 1, BOARD[3]).p(x + w - 2, y + i + 1, BOARD[3]);
    }
    if (look === 'snow') for (let i = 0; i < h; i++) { const l = Math.floor(G.hash2((y + i) >> 1, x) * 3), r = Math.floor(G.hash2(x, (y + i) >> 1) * 3); b.r(x, y + i, l, 1, '#f4f8fc').r(x + w - r, y + i, r, 1, '#dbe7f2'); }
  }
  /** 一块踏脚石。 */
  const flag = (b, x, y, w, h, look) => { b.ell(x, y + 0.6, w / 2 + 1, h / 2 + 1, '#7d7684').ell(x, y, w / 2, h / 2, '#c4bec2').ell(x - 1, y - 0.7, w / 2 - 1.4, h / 2 - 1.2, look === 'snow' ? '#ffffff' : '#dfdad9'); };
  /** 一丛草、蕨。 */
  function fern(b, x, y, look, n) {
    const col = look === 'autumn' ? ['#c98a3a', '#e0b052'] : look === 'snow' ? ['#5f8f6a', '#8fb894'] : ['#4a8f42', '#7cc25a'];
    for (let i = 0; i < n; i++) { const a = -Math.PI * (0.12 + 0.76 * (i / (n - 1))), l = 4 + (i % 2) * 2; b.line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, col[i % 2]); }
  }
  /** 木桶、摞好的手巾。 */
  function bucket(b, x, y) { b.r(x, y, 8, 7, LINE).r(x + 1, y + 1, 6, 5, WOODL).r(x + 1, y + 1, 1, 5, PALE).r(x + 1, y + 4, 6, 1, '#8f7a5a').r(x + 1, y, 6, 2, '#8fd8d4').r(x + 1, y, 6, 1, LINE); }
  function towels(b, x, y) { b.r(x - 1, y - 1, 10, 8, LINE); [['#ffffff', 0], ['#f7c4cc', 2], ['#bfe0ee', 4]].forEach(([c, i]) => b.r(x, y + i, 8, 2, c).r(x, y + i + 1, 8, 1, dim(c, 0.16))); }

  /** 引水的竹筒：架在池子后沿，拖闸门的时候水从口子里出来。[x, y] 是口子的正中、底下。 */
  A.SPOUT = { spring: [11, 87], fence: [80, 88], herb: [15, 45], big: [66, 31] };
  function spout(b, [x, y], look) {
    b.r(x - 4, y - 13, 2, 11, LINE).r(x + 3, y - 13, 2, 11, LINE).r(x - 3, y - 13, 1, 9, BAMBOO[2]).r(x + 3, y - 13, 1, 9, BAMBOO[2]).r(x - 6, y - 10, 13, 4, LINE).r(x - 5, y - 9, 11, 2, BAMBOO[1]).r(x - 5, y - 9, 11, 1, BAMBOO[0]);
    b.r(x - 3, y - 12, 7, 12, LINE).r(x - 2, y - 11, 5, 9, BAMBOO[1]).r(x - 2, y - 11, 1, 9, BAMBOO[0]).r(x + 2, y - 11, 1, 9, BAMBOO[2]).r(x - 2, y - 7, 5, 1, BAMBOO[3]).r(x - 2, y - 11, 5, 1, look === 'snow' ? '#ffffff' : BAMBOO[0]).r(x - 1, y - 2, 3, 1, '#3a2a2a');
  }

  const soft = noise(9, 31), pebble = noise(5, 77);
  /** 这一点算不算院子：几级圈到哪儿，边上毛毛的。大于 0 是里头，越大越靠里（像素）。 */
  function yard(lv, x, y) {
    const blob = (cx, cy, rx, ry) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry), box = (l, t, r, foot) => Math.min(x - l, r - x, y - t, foot - y);
    let k = Math.max(blob(16, 98, 34, 27) * 16, box(38, 92, 60, 134) + 1);
    if (lv >= 2) k = Math.max(k, box(-6, 62, 102, 116));
    if (lv >= 3) k = Math.max(k, box(-6, 14, 50, 116));
    if (lv >= 4) k = Math.max(k, box(-6, 4, 104, 116));
    return k + (soft(x, y) - 0.5) * 9;
  }
  const GRASS = { '': ['#8cc95a', '#74b54a', '#5c9d40'], summer: ['#6fb84a', '#5aa340', '#468a38'], autumn: ['#c3b850', '#b0a648', '#948c40'], snow: ['#8fb06a', '#789a58', '#61824a'] };
  /**
   * 院子地上铺的一整张：碎石、木栈道、踏脚石、几口池子的石沿。
   * 冬天院子外头是雪，里头化得干干净净，边上一圈草还绿着。
   */
  A.ground = (lv, look) => memo(`ground:${lv}:${look}`, () => {
    const snow = look === 'snow', b = sheet(), gravel = snow ? ['#c9c5c8', '#b7b2b8', '#a39da6', '#8d8792'] : ['#ddd8ce', '#cfc8bc', '#bdb5a8', '#a39a8e'], soil = snow ? ['#a88a68', '#95785a', '#7f664e'] : ['#dcb884', '#cda56e', '#b98f5a'], grass = GRASS[look] || GRASS[''];
    for (let y = -PAD.t; y < H + PAD.b; y++) for (let x = -PAD.l; x < W + PAD.r; x++) {
      const k = yard(lv, x, y), h = G.hash2(x + 40, y + 40), n = pebble(x, y);
      if (k < 0) continue;
      if (k < 1.5) { if (snow) b.p(x, y, h < 0.5 ? '#dfe8f0' : '#a9b08a'); else if (h < 0.7) b.p(x, y, grass[2]); }
      else if (lv >= 2 && k > 5 + n * 5) b.p(x, y, h < 0.05 ? gravel[3] : h < 0.2 ? gravel[2] : h > 0.86 || n > 0.6 ? gravel[0] : gravel[1]);
      else if (lv < 2 && k > 7) b.p(x, y, soil[h < 0.09 ? 2 : n > 0.55 ? 0 : 1]);                    // 头一级还是草地，踩出来一圈土
      else b.p(x, y, grass[h < 0.12 ? 2 : n > 0.5 ? 0 : 1]);
    }
    for (let i = 0; i < 26; i++) {                                    // 沿着边长的草和花
      const x = Math.round(G.hash2(i, 5) * 116 - 10), y = Math.round(G.hash2(5, i) * 136 - 4), k = yard(lv, x, y);
      if (k > 1 && k < 6) fern(b, x, y + 3, look, 4 + (i % 2));
      else if (!snow && k > 1 && k < 9 && look !== 'autumn') b.p(x, y, look === 'spring' ? '#ffc4d4' : '#fff8e8').p(x + 1, y, '#ffffff').p(x, y + 1, '#ffd65a');
    }
    if (lv < 2) for (const [x, y] of [[56, 124], [55, 115], [50, 107], [42, 100]]) flag(b, x, y, 11, 7, look);
    else {
      boards(b, 0, 66, 96, 11, look);                                  // 横着一条，东头通到河边
      if (lv >= 3) { boards(b, 35, 16, 11, 50, look); boards(b, 0, 17, 36, 11, look); }
      boards(b, 35, 66, 27, 62, look);                                 // 从门口往里
      if (lv < 4) for (const [x, y] of [[57, 58], [66, 52], [76, 56], [86, 50]]) flag(b, x, y, 9, 6, look);
    }
    for (const { id, lv: from } of G.Bath.POOLS) if (from <= lv) { const q = SHAPE[id]; b.ell(q.x, q.y + 4, q.rx + 7, q.ry + 6, 'rgba(58,36,52,0.18)'); b.g.drawImage(rim(id, look), -PAD.l, -PAD.t); if (id !== 'big' || lv < 5) spout(b, A.SPOUT[id], look); }
    bucket(b, 1, 114); towels(b, 24, 114);
    if (lv >= 2) bucket(b, 88, 115);
    if (lv >= 4) towels(b, 47, 61);
    return b.c;
  });

  // ---------- 叠石小瀑布 ----------

  /** 五级：大池的角上叠几块大石头，水从石头缝里一道一道挂下来。f 是第几拍。底边正中对着 A.FALLS。 */
  A.FALLS = [92, 35];
  A.falls = (look, f) => memo(`falls:${look}:${f}`, () => {
    const b = Px.brush(40, 46), top = look === 'snow' ? 'snow' : '';
    for (const [x, y, rx, ry, s] of [[20, 9, 8, 6, 3], [9, 17, 7, 7, 8], [31, 16, 8, 7, 12], [20, 20, 9, 8, 21], [7, 30, 6.5, 6.5, 5], [34, 30, 6, 7, 30], [20, 32, 10, 8, 14]]) boulder(b, x, y, rx, ry, s, top, s % 3 === 0);
    const water = (x, y, w, h, salt) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const v = G.hash2(i + salt, Math.floor((j - f * 3 + 60) / 3)); b.p(x + i, y + j, v < 0.36 ? '#ffffff' : v < 0.72 ? '#d4f4f0' : '#9fdcd8'); } b.r(x - 1, y, 1, h, '#6fb4b8').r(x + w, y, 1, h, '#6fb4b8'); };
    water(16, 9, 8, 13, 3); water(13, 21, 14, 3, 9); water(14, 24, 5, 17, 5); water(21, 24, 6, 17, 7);
    for (let i = 0; i < 22; i++) { const h = G.hash2(i, f); b.p(10 + i, 39 + Math.floor(h * 4), h < 0.6 ? '#ffffff' : '#d4f4f0'); if (h > 0.4) b.p(10 + i, 42, '#ffffff'); }
    fern(b, 6, 24, look, 5); fern(b, 34, 23, look, 6); fern(b, 29, 9, look, 4);
    return b.c;
  });

  // ---------- 竹篱、门头 ----------

  /** 竹篱笆：n 格宽。 */
  A.fence = (n, look) => memo(`fence:${n}:${look === 'snow' ? 1 : 0}`, () => {
    const w = n * 16 - 2, b = Px.brush(w, 22);
    for (let x = 0; x < w; x += 4) { const up = G.hash2(x, n) < 0.4 ? 0 : 1; b.r(x, 2 + up, 4, 20 - up, BAMBOO[1]).r(x, 2 + up, 1, 20 - up, BAMBOO[0]).r(x + 3, 2 + up, 1, 20 - up, BAMBOO[2]).r(x, 9 + (x * 3) % 7, 4, 1, BAMBOO[2]).r(x, 1 + up, 4, 1, BAMBOO[0]); }
    for (const y of [6, 16]) { b.r(0, y, w, 2, BAMBOO[3]).r(0, y, w, 1, BAMBOO[2]); for (let x = 3; x < w; x += 8) b.r(x, y - 1, 2, 4, '#5a4030'); }
    const c = out(b);
    return look === 'snow' ? K.snowed(c, 2) : c;
  });

  const TANG = ['#..#####.', '.#....#..', '.....#...', '#...#####', '.#.#.#..#', '...#.#..#', '..#.#...#', '.#..#...#', '#..#..##.'];      // 「汤」
  const glyph = (b, x, y, col) => TANG.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') b.p(x + i, y + j, col); }));
  /** 纸灯笼，正中在 x，上头在 y。 */
  function lantern(b, x, y, col, r = 4) { b.r(x, y - 3, 1, 3, WOODD).r(x - 2, y, 5, 1, WOODD).ell(x + 0.5, y + r + 0.6, r, r - 0.2, col).ell(x + 0.2, y + r + 0.4, r * 0.56, r * 0.6, lit(col, 0.6)).r(x - r + 1, y + r, r * 2 - 1, 1, dim(col, 0.14)).r(x - 2, y + r * 2, 5, 1, WOODD).r(x, y + r * 2 + 1, 1, 2, '#c8483a'); }
  /** 翘角的瓦顶：正中在 cx，顶在 y，檐口 w 宽，h 高，檐角翘起 lift。 */
  function tiles(b, cx, y, w, h, look, lift = 3) {
    const row = (i) => { const half = w / 2 - (1 - Math.pow(i / (h - 1), 1.5)) * w * 0.2, x = Math.round(cx - half); return [x, Math.round(half * 2)]; };
    for (let i = 0; i < h; i++) { const [x0, n] = row(i); for (let k = 0; k < n; k++) { const m = (k + (x0 & 3)) % 4; b.p(x0 + k, y + i, m === 0 ? SLATE[3] : m === 1 ? (i % 4 ? SLATE[1] : SLATE[0]) : SLATE[i % 4 === 3 ? 3 : 2]); } }
    const x0 = Math.round(cx - w / 2), end = y + h, top = Math.round(w * 0.6), l = Math.round(cx - top / 2), r = Math.round(cx + top / 2);
    b.r(x0, end, w, 2, SLATE[3]); for (let k = 1; k < w - 1; k += 4) b.r(x0 + k, end, 2, 2, SLATE[0]);
    for (const [x, d] of [[x0, -1], [x0 + w - 1, 1]]) for (let i = 0; i < 5; i++) b.r(x + d * i - (d < 0 ? 1 : 0), end - 1 - Math.round((i * i) / 25 * lift) - (i > 2 ? 1 : 0), 2, 3, SLATE[i > 3 ? 1 : 3]);
    b.r(l, y - 3, top, 4, SLATE[3]).r(l, y - 3, top, 1, SLATE[0]).r(l - 2, y - 5, 4, 6, SLATE[2]).r(r - 2, y - 5, 4, 6, SLATE[2]);
    if (look !== 'snow') return;
    for (let i = 0; i < h - 2; i++) { const [x, n] = row(i), edge = i > h - 5; for (let k = 0; k < n; k++) if (!edge || G.hash2((x + k) >> 1, i) < 0.75 - (i - h + 5) * 0.2) b.p(x + k, y + i, k > n * 0.62 ? '#dde8f2' : '#ffffff'); }
    b.r(l, y - 5, top, 4, '#ffffff').r(l - 2, y - 7, 4, 3, '#ffffff').r(r - 2, y - 7, 4, 3, '#ffffff');
    for (let k = 2; k < w - 2; k += 3) b.r(x0 + k, end + 2, 1, 1 + Math.floor(G.hash2(k, w) * 3), '#e2f2fb');      // 冰凌
  }
  A.GATE = [0, 21, 25, 28, 31, 35];                                     // 每一级，牌匾的正中离地多高
  /** 门头：一级两根原木挂块板子，往上添屋顶、灯笼、暖帘，五级是翘角的瓦门楼。匾上的字由界面写，见 view/bathview.js。 */
  A.gate = (lv, look, f = 0) => memo(`gate:${lv}:${look === 'snow' ? 1 : 0}:${f}`, () => {
    const w = [0, 48, 64, 66, 66, 78][lv], h = [0, 34, 44, 50, 54, 62][lv], b = Px.brush(w, h), cx = w / 2, L = cx - 16, R = cx + 16, at = h - A.GATE[lv];
    const post = lv >= 5 ? '#a8432f' : lv >= 4 ? '#8a5230' : WOOD, pw = lv >= 4 ? 5 : 4, top = [0, 6, 13, 16, 16, 22][lv];
    for (const x of [L, R]) {
      b.r(x - (pw >> 1), top, pw, h - top, post).r(x - (pw >> 1), top, 1, h - top, lit(post, 0.35)).r(x + (pw >> 1), top, 1, h - top, dim(post, 0.35));
      if (lv >= 4) b.r(x - 4, h - 5, 8, 5, STONES[0][1]).r(x - 4, h - 5, 8, 1, STONES[0][0]).r(x - 4, h - 1, 8, 1, STONES[0][3]);
    }
    b.r(L - 5, top, R - L + 10, 3, dim(post, 0.12)).r(L - 5, top, R - L + 10, 1, lit(post, 0.3));
    if (lv === 1) b.r(L - 7, top + 1, 3, 2, WOODD).r(R + 5, top + 1, 3, 2, WOODD).r(L + 4, top + 3, 1, at - top - 8, '#e6cf9a').r(R - 4, top + 3, 1, at - top - 8, '#e6cf9a');
    if (lv === 2) {
      K.roofAt(b, 2, 1, w - 4, 12, 7, PAL.thatch, 'thatch'); b.r(2, 12, w - 4, 2, '#9c7a34');
      if (look === 'snow') for (let i = 0; i < 8; i++) b.r(9 - i, 1 + i, w - 18 + i * 2, 1, i > 5 ? '#dde8f2' : '#ffffff');
    }
    if (lv >= 3) {
      tiles(b, cx, 7, w - 12, lv >= 5 ? 13 : 8, look, lv >= 5 ? 5 : 3);
      const y = at + 7; b.r(cx - 14, y - 1, 28, 1, WOODD);                // 暖帘
      for (let i = 0; i < 26; i++) if (i !== 12 && i !== 13) b.r(cx - 13 + i, y, 1, 9 + Math.round(Math.sin(i * 0.5 + f * 1.6) * 0.6), i % 13 === 0 || i % 13 === 12 ? '#24405e' : '#33597f');
    }
    const [bw, bh] = lv >= 5 ? [44, 13] : lv >= 3 ? [40, 12] : [38, 11], bx = cx - bw / 2, by = Math.round(at - bh / 2), face = lv >= 5 ? '#3a2a3a' : lv >= 3 ? '#5a3524' : WOODL;
    b.r(bx - 1, by - 1, bw + 2, bh + 2, lv >= 3 ? GOLD : WOODD).r(bx, by, bw, bh, face).r(bx, by, bw, 1, lit(face, lv >= 3 ? 0.18 : 0.45)).r(bx, by + bh - 1, bw, 1, dim(face, 0.3));
    if (lv >= 2) for (const x of [L - 9, R + 9]) lantern(b, x, top + 5, lv >= 5 ? '#ff7a4a' : '#ffc46a', lv >= 4 ? 5 : 4);
    return out(b);
  });

  // ---------- 木屋、暖阁 ----------

  /** 纸窗：格子里透着光。 */
  function paper(b, x, y, w, h, step) { b.r(x - 1, y - 1, w + 2, h + 2, '#5a3524').r(x, y, w, h, '#ffe2a2').r(x, y, w, 2, '#fff2cc'); for (let i = step; i < w; i += step) b.r(x + i, y, 1, h, '#b9824e'); for (let i = step; i < h; i += step) b.r(x, y + i, w, 1, '#d9a868'); }
  /** 更衣的小木屋：三级盖茅草，五级换了瓦；门口挂着「汤」字帘子，绳上晾着手巾。 */
  A.hut = (lv, look) => memo(`hut:${lv >= 5 ? 5 : 3}:${look === 'snow' ? 1 : 0}`, () => {
    const b = Px.brush(44, 50), y = 22;
    b.r(5, y, 34, 28, '#a87344'); for (let i = 0; i < 34; i += 5) b.r(5 + i, y, 1, 28, '#8a5a34').r(6 + i, y, 1, 28, '#c08a56');
    b.r(4, y, 2, 28, WOODD).r(38, y, 2, 28, WOODD).r(5, 48, 34, 2, WOODD);
    b.r(8, 30, 15, 19, '#4a2f2c').r(8, 30, 15, 1, WOODD);
    for (let i = 0; i < 15; i++) if (i !== 7) b.r(8 + i, 30, 1, 11 + (i % 5 === 2 ? 1 : 0), i % 7 === 0 ? '#a83a34' : '#c84a40');
    glyph(b, 11, 31, '#fff3dc');
    paper(b, 27, 31, 9, 8, 3);
    b.r(24, 43, 14, 1, '#e6cf9a'); for (const [x, c] of [[25, '#ffffff'], [30, '#f7c4cc'], [34, '#bfe0ee']]) b.r(x, 43, 3, 5, c).r(x + 2, 44, 1, 4, dim(c, 0.16));
    if (lv >= 5) { tiles(b, 22, 7, 38, 14, look); return out(b); }
    K.roofAt(b, 0, 4, 44, 18, 8, '#d3ab58', 'thatch'); b.r(9, 3, 26, 3, '#a87e3a').r(9, 3, 26, 1, '#ecca7c').r(0, 21, 44, 2, '#8f6a30');
    if (look === 'snow') for (let i = 0; i < 14; i++) { const ins = Math.round((1 - i / 17) * 8); for (let x = ins; x < 44 - ins; x++) if (i < 11 || G.hash2(x >> 1, i) < 0.5) b.p(x, 3 + i, x > 27 ? '#dde8f2' : '#ffffff'); }
    return out(b);
  });
  /** 暖阁：四级一层，朝池子一溜纸门；五级往上再起一层，能凭栏看雪。 */
  A.house = (lv, look) => memo(`house:${lv >= 5 ? 5 : 4}:${look === 'snow' ? 1 : 0}`, () => {
    const two = lv >= 5, h = two ? 92 : 58, b = Px.brush(66, h), g = h - 30, wall = '#f2e2c2', beam = '#7a3f2c';
    const storey = (y, x0, n, hh) => { b.r(x0, y, n, hh, wall).r(x0, y, n, 2, dim(wall, 0.4)); for (let i = 0; i <= 4; i++) { const x = Math.round(x0 + (n - 3) * (i / 4)); b.r(x, y, 3, hh, beam).r(x, y, 1, hh, lit(beam, 0.3)); } };
    storey(g, 6, 54, 26);
    for (const x of [10, 23, 36, 49]) paper(b, x, g + 6, 8, 16, 4);
    b.r(3, g + 24, 60, 4, BOARD[1]).r(3, g + 24, 60, 1, BOARD[0]).r(3, g + 27, 60, 1, BOARD[2]).r(4, g + 28, 58, 2, '#4a3434');       // 廊子
    for (let x = 5; x < 62; x += 8) b.r(x, g + 28, 2, 2, BOARD[3]);
    tiles(b, 33, g - 11, 56, 13, look);
    for (const x of [20, 46]) lantern(b, x, g + 6, '#ff9a5a', 3);
    if (two) {
      const y = g - 34; storey(y, 12, 42, 22);
      for (const x of [16, 26, 36, 46]) paper(b, x, y + 5, 6, 10, 3);
      b.r(8, y + 15, 50, 2, '#a8432f').r(8, y + 15, 50, 1, '#d8684a').r(8, y + 21, 50, 2, '#8a3428'); for (let x = 9; x < 58; x += 4) b.r(x, y + 17, 1, 4, '#c0543c');      // 栏杆
      tiles(b, 33, y - 14, 50, 15, look, 5);
      b.r(31, y - 19, 5, 2, SLATE[2]).ell(33.5, y - 21, 2.2, 2, GOLD).p(33, y - 23, '#ffe28a').p(32, y - 22, '#ffe28a');
      lantern(b, 11, y + 3, '#ffc46a', 3); lantern(b, 55, y + 3, '#ffc46a', 3);
    }
    return out(b);
  });

  // ---------- 池边那棵树 ----------

  const LEAF = { '': ['#8ccf5e', '#62b04c', '#458c3f', '#32683a'], spring: ['#ffe6ee', '#f9bfd2', '#ee97b4', '#c56d92'], summer: ['#7cc552', '#4f9f45', '#387f3c', '#295c36'], autumn: ['#ffb45a', '#ee6a36', '#cf4430', '#94302e'], snow: ['#ffffff', '#eaf2f9', '#c9d9e8', '#a3b7cc'] };
  /** 跟着温泉馆一级一级长大：苗、小树……满级是一棵搭在大池上头的大树。春天开花，秋天红叶，冬天枝上托着雪、点着红梅。 */
  A.tree = (lv, look) => memo(`tree:${lv}:${look}`, () => {
    const r = [0, 6, 10, 14, 18, 25][lv], w = r * 2 + 8, h = Math.round(r * [0, 2.1, 2.2, 2.5, 2.7, 2.5][lv]) + 10, b = Px.brush(w, h), cx = w / 2, cy = r * 0.78 + 3, tw = Math.max(2, Math.round(r / 6)), th = h - Math.round(cy), [hi, mid, low, dark] = LEAF[look] || LEAF[''], bark = '#6a4636';
    b.r(cx - tw, h - th, tw * 2, th, bark).r(cx - tw, h - th, 1, th, lit(bark, 0.28)).r(cx + tw - 1, h - th, 1, th, dim(bark, 0.35)).r(cx - tw - 1, h - 2, tw * 2 + 2, 2, bark);
    for (const [dx, dy] of [[-0.62, -0.5], [0.66, -0.55], [-0.24, -0.9], [0.3, -0.85]]) for (let k = 0; k <= 1; k += 0.05) b.r(cx + dx * r * k, cy + r * 0.62 + dy * r * k, Math.max(1, Math.round(tw * (1 - k * 0.6))), 2, bark);
    const n = lv < 2 ? 5 : 6 + lv * 3, blobs = [];
    for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.4) / n); blobs.push([cx + Math.cos(a) * d * r * 0.78, cy + Math.sin(a) * d * r * 0.48, r * (0.34 + G.hash2(i, lv) * 0.12)]); }
    if (look === 'snow') {
      for (const [x, y, q] of blobs) for (let k = 0; k < 6; k++) { const a = k * 1.05 + x; b.line(cx, cy + r * 0.5, x + Math.cos(a) * q * 0.8, y + Math.sin(a) * q * 0.5, bark); }
      for (const [x, y, q] of blobs) b.ell(x, y, q * 0.8, q * 0.4, low).ell(x, y - 1, q * 0.74, q * 0.34, hi);
      for (let i = 0; i < lv * 4; i++) { const [x, y, q] = blobs[i % blobs.length], px = x + (G.hash2(i, 3) - 0.5) * q * 1.6, py = y + 2 + G.hash2(3, i) * 3; b.r(px, py, 2, 2, '#e2486a').p(px, py, '#ff9ab0'); }
      return out(b);
    }
    blobs.sort((p, q) => p[1] - q[1]);
    for (const [x, y, q] of blobs) b.ell(x, y + 1.5, q, q * 0.82, dark);
    for (const [x, y, q] of blobs) b.ell(x, y, q * 0.96, q * 0.74, low).ell(x - q * 0.12, y - q * 0.14, q * 0.78, q * 0.56, mid).ell(x - q * 0.3, y - q * 0.34, q * 0.4, q * 0.26, hi);
    for (let i = 0; i < r * 5; i++) { const [x, y, q] = blobs[i % blobs.length]; b.r(x + (G.hash2(i, 11) - 0.5) * q * 1.7, y + (G.hash2(11, i) - 0.5) * q * 1.3, 1 + (i % 2), 1, i % 3 === 0 ? hi : i % 3 === 1 ? low : mid); }
    return out(b);
  });

  /** 动工以前的那块地：冬天别处白了，就这儿绿着；挖开以后，一眼冒气的小水坑。 */
  A.patch = (look, dug) => memo(`patch:${look}:${dug}`, () => {
    const b = sheet(), grass = GRASS[look] || GRASS[''], blob = (x, y, rx, ry) => (1 - Math.hypot((x - 25) / rx, (y - 98) / ry)) * 14 + (soft(x, y) - 0.5) * 9;
    if (look === 'snow') for (let y = 60; y < H + 6; y++) for (let x = -10; x < 66; x++) {
      const k = blob(x, y, 33, 28), h = G.hash2(x + 40, y + 40);
      if (k > 0) b.p(x, y, k < 1.4 ? (h < 0.5 ? '#dfe8f0' : '#a9b08a') : grass[h < 0.12 ? 2 : pebble(x, y) > 0.5 ? 0 : 1]);
    }
    for (let i = 0; i < 7; i++) fern(b, 6 + G.hash2(i, 9) * 40, 88 + G.hash2(9, i) * 24, look, 5);
    if (!dug) return b.c;
    b.ell(25, 100, 13, 9, '#8d6a4a').ell(25, 99, 11, 7.4, '#6f5038').ell(25, 100, 8.4, 5, LINE).ell(25, 100, 7.6, 4.3, WATER[1]).ell(23.4, 98.8, 4.2, 1.8, WATER[0]).ell(27.6, 101.6, 3.4, 1.4, WATER[2]);
    for (const [x, y, r] of [[14, 104, 3], [36, 105, 3.4], [37, 95, 2.4]]) boulder(b, x, y, r, r * 0.8, x, look);
    return b.c;
  });

  /** 还没挖开的那几处：石头缝里冒着气。 */
  A.stone = (id, look) => memo(`stone:${id}:${look === 'snow' ? 1 : 0}`, () => {
    const b = Px.brush(20, 16); boulder(b, 7, 9, 5.4, 4.6, id * 7 + 3, look, true); boulder(b, 14, 11, 4, 3.4, id * 5 + 9, look); boulder(b, 9, 13, 2.6, 2, id + 21, ''); return b.c;
  });

  /** 整个院子缩在一张小图里：建造面板、名片、画廊用。 */
  A.preview = (lv, look = '') => memo(`preview:${lv}:${look}`, () => {
    const up = [0, 30, 30, 34, 50, 84][lv], b = Px.brush(W + 8, H + up + 6), base = (c, x, foot) => b.g.drawImage(c, Math.round(x + 4 - c.width / 2), foot + up - c.height + 1);
    b.g.drawImage(A.ground(lv, look), 4 - PAD.l, up - PAD.t);
    for (const { id, lv: from } of G.Bath.POOLS) if (from <= lv) { const w = A.water(id, 1, ''); b.g.drawImage(w.c, w.x + 4, w.y + up); }
    if (lv < 4) for (const [x, y, id] of [[72, 32, 0], [56, 64, 1], [88, 64, 2]]) base(A.stone(id, look), x, y);
    if (lv >= 3) base(A.hut(lv, look), 16, 16); else base(A.stone(3, look), 8, 32);
    if (lv >= 4) base(A.house(lv, look), 72, 16);
    base(A.tree(lv, look), 40, 16);
    if (lv >= 5) base(A.falls(look, 0), A.FALLS[0], A.FALLS[1] + 7);
    if (lv >= 2) { base(A.fence(2, look), 80, 78); base(A.fence(2, look), 16, 128); base(A.fence(1, look), 88, 128); }
    base(A.gate(lv, look), 56, 128);
    return b.c;
  });

  // ---------- 登记给 art/objects.js：一样东西眼下是哪张图 ----------

  A.EMPTY = Px.make(1, 1);
  O.more.bath = (o, env) => {
    const look = env.look, lv = Math.max(1, o.level);
    if (o.part === 'fence') return A.fence(o.w, look);
    if (o.part === 'tree') return A.tree(lv, look);
    if (o.part === 'hut') return A.hut(lv, look);
    if (o.part === 'house') return A.house(lv, look);
    if (o.part === 'rock') return A.stone(o.id, look);
    if (o.part === 'scaffold') return memo(`scaffold:${o.w}`, () => K.scaffold(o.w * 16 - 2, o.h * 16 + 6));
    return A.EMPTY;                                                     // 池子贴着地，门头要会变淡，都在 view/bathview.js 里画
  };
})(globalThis.G = globalThis.G || {});
