// 小屋里面的画：屋子的壳、窗外的天色，和一件件家具。
// 坐标都是小屋地图里的逻辑像素；后墙比第 0 行还高出一截，所以有负的 y。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras;
  const TILE = G.TILE;
  const Rm = (G.Room = {});
  const memo = Px.memo(), { out } = Px;
  const { lit, dim, mix } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', HI = '#ecc48a';
  /** 后墙高出第 0 行多少：挂 rows 排东西，最上面再留一截挂灯笼。 */
  const top = (rows) => 28 + (rows - 1) * G.Home.ROW;

  /** 整间屋子占的范围。屋子是 { w 几格宽, h 几格高（连墙算）, rows 后墙挂几排 }，小屋的地图就是。 */
  Rm.box = ({ w, h, rows }) => ({ x: 7, y: -top(rows) - 1, w: w * TILE - 14, h: h * TILE - 5 + top(rows) });

  // ---------- 屋子的壳 ----------
  // 地板和墙纸的花样在 art/decor.js；没换过就是松木板、白灰墙。
  const PINE = (r, x0, x1, rows) => {                    // 一条条错开的木板
    const fw = PAL.floorWood;
    for (let row = 0; row < rows; row++) {
      const y = 32 + row * 8;
      for (let x = x0, i = 0; x < x1; i++) {
        const w = Math.min(x1 - x, i ? 29 : 9 + (row * 13) % 21), base = mix(fw[0], fw[1], G.hash2(row * 5 + 3, i * 7 + 1) * 0.7);
        r(x, y, w, 8, base); r(x, y, w, 1, lit(base, 0.22)); r(x, y + 7, w, 1, fw[2]); r(x + w - 1, y, 1, 8, fw[2]);
        if (w > 8) { r(x + 1, y + 3, 1, 1, fw[2]); r(x + w - 3, y + 3, 1, 1, fw[2]); }
        x += w;
      }
    }
  };
  const LIME = (r, x0, x1, y0, y1, rows) => {            // 抹灰，星星点点
    const W = x1 - x0;
    r(x0, y0, W, y1 - y0 + 1, '#f3e3bd');
    for (let i = 0; i < Math.round(W * 60 / 112) * rows; i++) { const x = x0 + 2 + Math.floor(G.hash2(i, 5) * (W - 6)), y = y0 + 5 + Math.floor(G.hash2(5, i) * (y1 - y0 - 6)); r(x, y, 2, 1, i % 2 ? '#e8d3a4' : '#fbf0d4'); }
  };
  Object.assign(Rm, { PINE, LIME });
  const BRICK = ['#c9ced6', '#98a1ae', '#6d7684', '#4a5160'], TILES = ['#8fa0b8', '#66788f', '#48566b'];      // 门洞一圈的青砖，墙头的瓦
  /** 月洞门：一小片白墙，顶上压着瓦，两角挂灯笼，当中圆圆一个门洞。lower 只要门槛那一截，挡在人前头。 */
  const moon = (lower) => memo(`moon:${lower ? 1 : 0}`, () => {
    const b = Px.brush(34, 70), r = b.r, inside = (x, y, rx, ry) => Math.hypot((x - 16.5) / rx, (y - 41) / ry) <= 1;
    r(1, 7, 32, 61, '#f6ead0'); r(1, 7, 1, 61, '#fffaf0'); r(31, 7, 2, 61, '#d9c9a4'); r(1, 62, 32, 6, BRICK[1]); r(1, 62, 32, 1, BRICK[0]); r(1, 67, 32, 1, BRICK[2]);
    for (let x = 4; x < 33; x += 7) r(x, 63, 1, 4, BRICK[2]);
    for (let y = 14; y < 68; y++) for (let x = 2; x < 32; x++) {
      if (!inside(x, y, 13.4, 25.6)) continue;
      const turn = Math.atan2((y - 41) / 25, (x - 16.5) / 13) * 4.2, seam = ((turn % 1) + 1) % 1 < 0.14;
      if (!inside(x, y, 10.9, 22.6)) b.p(x, y, seam ? BRICK[2] : y < 30 || x < 7 ? BRICK[0] : BRICK[1]);      // 一圈砖
      else if (!inside(x - 2.4, y, 10.9, 22.6)) b.p(x, y, y % 5 ? BRICK[3] : BRICK[2]);                             // 门洞里头，墙的厚
      else b.g.clearRect(x, y, 1, 1);
    }
    for (const x of [3, 27]) r(x + 1, 12, 2, 1, '#f2c84a').r(x, 13, 4, 5, '#e2483a').r(x, 13, 1, 5, '#ff8a6a').r(x + 3, 13, 1, 5, '#b0342c').r(x + 1, 18, 2, 1, '#f2c84a').r(x + 1, 19, 1, 2, '#f2c84a');
    r(0, 3, 34, 5, TILES[1]).r(0, 3, 34, 1, TILES[0]).r(1, 8, 32, 1, '#b9a882').r(3, 1, 28, 2, TILES[2]).r(3, 1, 28, 1, TILES[1]);                                                     // 墙头的瓦
    for (let x = 1; x < 34; x += 4) r(x, 4, 1, 4, TILES[2]).r(x + 1, 6, 2, 2, TILES[0]);
    r(0, 1, 2, 3, TILES[1]).r(32, 1, 2, 3, TILES[1]);
    const c = Px.outline(b.c, PAL.line, true);
    if (lower) c.getContext('2d').clearRect(0, 0, 40, 64);
    return c;
  });
  /** 门槛那一截，排在人前头。(x, y) 是门洞上头那一格。 */
  Rm.sill = ({ x, y }) => ({ sort: (y + 2) * TILE + 1, c: moon(true), x: x * TILE - 10, y: (y + 2) * TILE - 67 });
  /** 屋子同上；paper、board 是换上的墙纸、地板（空串是原来那样）。院子不归这儿画，见 art/furnyard.js。 */
  Rm.shell = ({ h, rows, rooms, gates }, paper, board) => memo(`shell:${rooms.map((q) => q.w)}:${gates.map((g) => g.y)}:${h}:${rows}:${paper || ''}:${board || ''}`, () => {
    const last = rooms.filter((q) => !q.out).pop(), w = last.x + last.w + 1;
    const TOP = top(rows), R = (w - 1) * TILE, F = (h - 1) * TILE, W = R - 16;      // 右墙、前墙在哪；屋里多宽
    const b = Px.brush(R + (rooms[rooms.length - 1].out ? 16 : 0), F + 9 + TOP);      // 左上角是 (8, -TOP)；挨着院子的那道墙厚一点
    const r = (x, y, w, h, col) => b.r(x - 8, y + TOP, w, h, col);
    const veil = (x, y, w, h, a) => r(x, y, w, h, `rgba(58,36,52,${a})`);
    const A = G.DecorArt;
    ((A.BOARDS && A.BOARDS[board]) || PINE)(r, 16, R, (h - 3) * 2 + 1);
    // 后墙：横梁、墙面、护墙板
    ((A.PAPERS && A.PAPERS[paper]) || LIME)(r, 16, R, 4 - TOP, 13, rows);
    r(16, 4 - TOP, W, 4, WOOD); r(16, 4 - TOP, W, 1, HI); r(16, 7 - TOP, W, 1, WOODD); veil(16, 8 - TOP, W, 2, 0.16);
    r(16, 14, W, 16, '#c08a54');
    for (let x = 16; x < R; x += 7) { r(x, 16, 1, 13, '#a0703f'); r(x + 1, 16, 1, 13, '#d3a06a'); }
    r(16, 13, W, 3, WOODL); r(16, 13, W, 1, HI); r(16, 15, W, 1, WOODD);
    r(16, 29, W, 3, WOODD);
    veil(16, 32, W, 4, 0.2); veil(16, 36, W, 2, 0.08); veil(16, 38, 2, F - 38, 0.14); veil(R - 2, 38, 2, F - 38, 0.08);
    // 墙头：两侧和前面，中间留着门
    const cap = (x, y, w, h) => { r(x, y, w, h, '#7d5238'); r(x, y, w, 1, '#a8764c'); r(x, y, 1, h, '#a8764c'); };
    cap(8, -TOP, 8, F + 9 + TOP); cap(R, -TOP, 8, F + 9 + TOP); cap(8, -TOP, R, 4); cap(8, F, 54, 9); cap(82, F, R - 74, 9);
    r(15, 4 - TOP, 1, F - 4 + TOP, '#5a3520'); r(R, 4 - TOP, 1, F - 4 + TOP, '#5a3520'); r(16, F, 46, 1, '#5a3520'); r(82, F, R - 82, 1, '#5a3520');
    r(62, F - 2, 2, 11, WOODD); r(80, F - 2, 2, 11, WOODD); r(64, F + 6, 16, 3, '#cfc6ba'); r(64, F + 6, 16, 1, '#ece4d6');
    // 隔着一间一间的墙：一道墙头直通到底，当中开个月洞门；门洞上头看得见墙的厚
    for (const { x: gx, y: gy } of gates) {
      const x = gx * TILE, y0 = gy * TILE, y1 = y0 + 2 * TILE;
      cap(x, -TOP, 16, F + 9 + TOP); r(x + 15, 4 - TOP, 1, F + 5 + TOP, '#5a3520'); r(x, 4 - TOP, 1, F - 4 + TOP, '#5a3520'); r(x + 7, 4 - TOP, 1, F + TOP, '#8f6242');
      veil(x + 16, 32, 3, F - 32, 0.14); veil(x - 3, 32, 3, F - 32, 0.08);
      r(x - 4, y0 - 18, 24, 50, '#b9b2ac');                                                            // 门洞里铺的石板
      for (let y = y0 - 14; y < y1; y += 9) { r(x - 4, y, 24, 1, '#8f8890'); r(x - 4, y + 1, 24, 1, '#d8d2cb'); }
      veil(x - 4, y0 - 18, 24, 8, 0.3); veil(x - 4, y0 - 10, 24, 4, 0.14);
      b.put(moon(false), x - 10 - 8, y1 - 67 + TOP);
    }
    return Px.outline(b.c, PAL.line, true);
  });

  // 院子和里头的井、柿子树画在晚到的 art/furnyard.js：没下到以前先铺一片草色，井和树先不见
  Rm.extra = {};                                         // 摆设 → 画法 (s)
  Rm.yard = ({ x }, s) => { const { wg, cam } = G.Render, look = G.Year.look(s); wg.fillStyle = look === 'snow' ? '#edf3f8' : look === 'autumn' ? '#c5bb55' : '#7fc04f'; wg.fillRect(x * TILE - 8 - cam.x, 32 - cam.y, 290, 270); };
  Rm.posts = () => [];
  Rm.air = () => {};
  Rm.pets = () => [];

  // ---------- 窗 ----------
  const SKIES = {
    day: ['#7cc7ee', '#cfeff6', '#4f9a55'], rain: ['#7f94a8', '#b9c6cf', '#4b7a58'],
    dusk: ['#f08a5a', '#ffd79a', '#5a6a4a'], night: ['#17204a', '#33457e', '#1f3a40'],
  };
  const HILLS = { spring: '#8ecb6a', summer: '#3f8f4a', autumn: '#d0a040', snow: '#eef4fa' };      // 窗外的山，跟着季节换颜色
  /** 窗外是什么天：day | rain | dusk | night。 */
  Rm.sky = (s) => (s.clock >= 19 ? 'night' : s.clock >= 17 ? 'dusk' : s.daily.weather === '小雨' ? 'rain' : 'day');
  /** wet：下着雨（雪天是雪）；look 是季节；full 是满月。 */
  const windowArt = (sky, wet, step, look, full) => memo(`window:${sky}:${wet ? 1 : 0}:${step}:${look || ''}:${full ? 1 : 0}`, () => {
    const b = Px.brush(32, 25), [hi, lo, base] = SKIES[sky];
    const hill = !HILLS[look] ? base : sky === 'day' ? HILLS[look] : mix(HILLS[look], base, sky === 'night' ? 0.72 : 0.5);
    b.r(2, 1, 28, 20, WOODD).r(3, 2, 26, 18, WOODL);
    for (let y = 0; y < 16; y++) b.r(4, 3 + y, 24, 1, mix(hi, lo, y / 15));
    if (sky === 'day') { b.ell(23, 6, 2.6, 2.6, '#fff6c0'); const x = 5 + step; b.r(x, 6, 7, 2, '#ffffff').r(x + 2, 5, 3, 1, '#ffffff').r(x + 9, 9, 5, 1, '#f4fbff'); }
    if (sky === 'dusk') b.ell(20, 12, 3.4, 3.4, '#fff0b0');
    if (sky === 'night') { if (full) b.ell(21, 7, 4.2, 4.2, '#ffe9a8').ell(21, 7, 3.4, 3.4, '#fff8dc'); else b.ell(22, 6, 2.6, 2.6, '#fff6d0').ell(21, 5.4, 2, 2, hi); for (const [x, y, k] of [[7, 5, 0], [11, 8, 1], [17, 4, 0], [9, 11, 1], [25, 11, 0]]) b.p(x, y, (k + step) % 2 ? '#fff8e8' : '#8fa0d8'); }
    for (let x = 0; x < 24; x++) { const h = 3 + Math.round(1.4 * Math.sin(x * 0.55 + 1) + 1.1 * Math.sin(x * 1.3)); b.r(4 + x, 19 - h, 1, h, hill).p(4 + x, 19 - h, lit(hill, 0.18)); }
    if (wet) for (let i = 0; i < 9; i++) { const x = 5 + (i * 7) % 22, y = 3 + ((i * 5 + step * 4) % 13); if (look === 'snow') b.r(x, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#ffffff'); else b.r(x, y, 1, 3, sky === 'night' ? '#6f82b8' : '#e4f2fa'); }
    b.r(15, 3, 2, 16, WOODD).r(4, 10, 24, 1, WOODD);
    for (const [x, d] of [[2, 1], [25, -1]]) {                                             // 两边的窗帘
      b.r(x, 2, 5, 18, '#d8604a').r(x + 1, 2, 1, 18, '#f08a6a').r(x + 3, 2, 1, 18, '#b0453c').r(x, 13, 5, 1, '#f2c84a');
      b.r(d > 0 ? x + 4 : x, 14, 1, 6, WOODL);
    }
    b.r(0, 0, 32, 1, WOODD).p(0, 0, '#f2c84a').p(31, 0, '#f2c84a');
    b.r(0, 21, 32, 3, WOODL).r(0, 21, 32, 1, HI).r(0, 23, 32, 1, WOOD);
    b.r(8, 17, 5, 4, '#c56a4a').r(8, 17, 5, 1, '#e08a68').ell(10.5, 14.6, 3, 2.2, '#5fae4a').p(9, 13, '#ffd65a').p(12, 14, '#f29aa6').p(11, 12, '#f29aa6');      // 窗台上的花
    return out(b);
  });

  /** 看海的落地窗：两扇玻璃门，外头是海。step 是浪和帆走到哪。 */
  const seaview = (sky, wet, step, look) => memo(`seaview:${sky}:${wet ? 1 : 0}:${step}:${look || ''}`, () => {
    const b = Px.brush(48, 88), [hi, lo, base] = SKIES[sky], SEA = { day: ['#4fb5cb', '#2f84b4'], rain: ['#6f93a6', '#4a6f88'], dusk: ['#e89a6a', '#6a5a8a'], night: ['#24407a', '#14264e'] }[sky], night = sky === 'night';
    const hill = HILLS[look] ? mix(HILLS[look], base, sky === 'day' ? 0.25 : night ? 0.8 : 0.55) : base;
    b.r(0, 1, 48, 87, WOODD).r(1, 2, 46, 85, WOODL).r(2, 3, 44, 83, WOODD);
    for (let y = 0; y < 42; y++) b.r(3, 4 + y, 42, 1, mix(hi, lo, y / 41));
    for (let y = 0; y < 39; y++) b.r(3, 46 + y, 42, 1, mix(SEA[0], SEA[1], y / 38));
    if (sky === 'day') { b.ell(35, 14, 4, 4, '#fff6c0').ell(35, 14, 3, 3, '#fffbe0'); b.r(7 + step, 13, 11, 3, '#ffffff').r(10 + step, 11, 5, 2, '#ffffff').r(9 + step, 16, 12, 1, '#dff1f8').r(26 - step, 26, 11, 2, '#f4fbff').r(29 - step, 25, 5, 1, '#f4fbff'); }
    if (sky === 'dusk') b.ell(25, 43, 8, 8, '#ffe39a').ell(25, 43, 6.5, 6.5, '#fff0b0').r(6 + step, 20, 13, 2, '#f8b48a').r(28 - step, 28, 12, 1, '#ffd0a0');
    if (night) { b.ell(33, 14, 4.4, 4.4, '#fff6d0'); for (const [x, y, k] of [[7, 9, 0], [13, 18, 1], [21, 8, 0], [10, 30, 1], [40, 27, 0], [24, 24, 1], [18, 36, 0], [41, 9, 1], [35, 35, 1]]) b.p(x, y, (k + step) % 2 ? '#fff8e8' : '#8fa0d8'); }
    for (let x = 0; x < 15; x++) { const h = Math.round(6 * Math.sin((x + 3) / 18 * Math.PI)); b.r(3 + x, 46 - h, 1, h, hill).p(3 + x, 46 - h, lit(hill, 0.2)); }                          // 远处的岬角
    b.r(3, 46, 42, 1, night ? '#5a78b8' : sky === 'dusk' ? '#ffd79a' : '#c8f0f4');                                                                                             // 海平线
    if (sky === 'dusk') for (let y = 0; y < 26; y += 2) b.r(20 + ((y / 2 + step) % 3), 48 + y, 9 - (y >> 2), 1, '#ffd79a');
    if (night) for (let y = 0; y < 22; y += 2) b.r(30 + ((y / 2 + step) % 2), 48 + y, 6 - (y >> 3), 1, '#8fa0d8');
    for (let i = 0; i < 17; i++) b.r(4 + ((i * 13 + step * 2) % 36), 50 + ((i * 7) % 26), 3 + (i % 3), 1, night ? '#4a68a8' : lit(SEA[0], 0.42));
    if (sky !== 'rain') { const x = 27 + step * 2, up = sky === 'dusk' ? '#ffd79a' : night ? '#4a5688' : '#fff8e8'; b.r(x, 47, 10, 2, night ? '#1a1430' : WOODD).r(x + 1, 49, 8, 1, night ? '#1a1430' : WOODD).r(x + 4, 37, 1, 10, WOODD).r(x + 5, 38, 2, 8, up).r(x + 7, 40, 2, 6, up).r(x + 2, 41, 2, 5, dim(up, 0.12)); if (night) b.p(x + 1, 46, '#ffd24a').p(x + 1, 50, '#a87a3a'); }
    if (look === 'snow' || wet) for (let i = 0; i < 26; i++) { const x = 4 + (i * 11) % 40, y = 4 + ((i * 17 + step * 6) % 74); if (look === 'snow') b.r(x, y, 1 + (i % 2), 1 + (i % 2), '#ffffff'); else b.r(x, y, 1, 4, night ? '#6f82b8' : '#e4f2fa'); }
    b.r(3, 79, 42, 6, night ? '#3a3a5a' : look === 'snow' ? '#f2f0e6' : '#efd898').r(3, 77 + (step % 2), 42, 1, night ? '#6a78a8' : '#f0fdff').r(3 + step, 79, 9, 1, night ? '#6a78a8' : '#f0fdff').r(26 - step, 79, 12, 1, night ? '#6a78a8' : '#f0fdff');                      // 沙滩
    if (!night) b.p(12, 82, '#e8866a').p(33, 81, '#ffffff').p(34, 81, '#e6cbb0').p(21, 83, '#cdb478').p(39, 83, '#cdb478');
    b.r(23, 3, 2, 83, WOODD).r(23, 3, 1, 83, WOOD);
    for (const y of [28, 60]) b.r(3, y, 42, 1, WOODD).r(3, y - 1, 42, 1, WOOD);
    b.r(21, 50, 1, 5, '#f2c84a').r(26, 50, 1, 5, '#f2c84a').r(1, 85, 46, 2, WOODL).r(1, 85, 46, 1, HI).r(0, 0, 48, 2, WOOD).r(0, 0, 48, 1, HI);
    for (const [x, d] of [[0, 0], [41, 1]]) {                                                                                                                                   // 白纱帘，半腰拿带子一束
      for (let y = 2; y < 80; y++) { const w = y < 44 ? 7 - Math.round(3 * Math.pow(y / 44, 3)) : 4 + Math.round(1.6 * Math.min(1, (y - 44) / 12)), l = d ? x + 7 - w : x; b.r(l, y, w, 1, '#f4ead2').p(l + 1, y, '#fffaf0').p(l + w - 1, y, '#d6c9a8'); if (w > 5) b.p(l + 3, y, '#e2d6b8'); }
      b.r(d ? 43 : 0, 43, 5, 2, '#f2c84a').r(d ? 42 : 0, 80, 6, 1, '#d6c9a8');
    }
    return out(b);
  });

  /** 从窗子照到地板上的光：窗开在哪儿就从哪儿照下来，门口也漏进一点。 */
  const BEAM = { day: ['255,246,190', 0.3], rain: ['214,232,246', 0.12], dusk: ['255,170,90', 0.24], night: ['150,180,255', 0.13] };
  Rm.beam = (g, ox, oy, s, map) => {
    const [rgb, a] = BEAM[Rm.sky(s)], F = (map.h - 1) * TILE;
    /** 两扇窗的光：从 x 起，每扇宽 w，隔 2 像素；往下 n 行，一行斜 lean 像素。照到墙上了就换一边斜。 */
    const cast = (x, w, y0, n, fade, k, lean, skip) => {
      const far = x + lean * n, q = map.rooms.find((t) => x < (t.x + t.w) * TILE), dir = far < q.x * TILE || far + 2 * w + 2 > (q.x + q.w) * TILE ? -lean : lean;
      for (let y = 0; y < n; y++) {
        if (skip && (y === 19 || y === 20)) continue;                                       // 窗棂的影子
        const at = x + Math.round(y * dir) - ox;
        g.fillStyle = `rgba(${rgb},${k * (1 - y / fade)})`;
        g.fillRect(at, y0 + y - oy, w, 1); g.fillRect(at + w + 2, y0 + y - oy, w, 1);
      }
    };
    for (const o of map.objects) {
      if (o.kind === 'window') cast(o.x * TILE + (o.y ? 3 : 11), 12, o.y ? 33 : 50, 40, 52, a, 0.45, true);      // 开在上排的，照得远一点
      if (o.kind === 'seaview') cast(o.x * TILE + 2, 21, 33, 96, 104, a * 0.9, -0.5);                           // 落地窗：一大片，直照到屋子当中
    }
    g.fillStyle = `rgba(${rgb},${a * 0.7})`;
    for (let y = 0; y < 14; y++) g.fillRect(64 + (y >> 2) - ox, F + 5 - y - oy, 16 - (y >> 2) * 2, 1);
  };

  // ---------- 床 ----------
  /** 主角枕在枕头上的脑袋。awake 是睁着眼。 */
  Rm.head = head;
  function head(look, awake) {
    const b = Px.brush(16, 17), skin = PAL.skin[look.skin];
    b.g.drawImage(S.char(look).down[0], 0, 0, 16, 17, 0, 0, 16, 17);
    if (awake) return b.c;
    const d = b.g.getImageData(0, 0, 16, 17).data, eye = C.hex2rgb(PAL.line);
    for (const y of [10, 11]) for (let x = 3; x < 13; x++) {
      const i = (y * 16 + x) * 4;
      if (d[i] !== eye[0] || d[i + 1] !== eye[1] || d[i + 2] !== eye[2]) continue;
      b.p(x, y, skin);
      if (y === 11) b.r(x - 1, y, 3, 1, dim(skin, 0.5));
    }
    return b.c;
  }
  /** who：'' 床空着 | 'asleep' 睡着 | 'awake' 醒了还赖着。 */
  const bed = (who, look) => memo(`bed:${who}:${look.shirtColor}`, () => {
    const b = Px.brush(30, 46), quilt = '#5a86c8';
    b.r(0, 3, 30, 13, WOOD).r(2, 1, 26, 3, WOODL).r(2, 1, 26, 1, HI).r(4, 6, 22, 6, dim(WOOD, 0.12)).r(0, 1, 3, 18, WOODD).r(27, 1, 3, 18, WOODD).r(0, 0, 3, 2, HI).r(27, 0, 3, 2, HI);
    b.r(2, 12, 26, 28, '#fff8e8');
    b.r(5, 11, 20, 9, '#ffffff').r(5, 19, 20, 1, '#d6cfc4').r(5, 11, 1, 9, '#e6dfd2').r(24, 11, 1, 9, '#e6dfd2');
    if (who) b.put(head(look, who === 'awake'), 7, 3);
    b.r(2, 19, 26, 21, quilt).r(2, 19, 26, 3, '#fff8e8').r(2, 21, 26, 1, '#d6dcea');
    for (const y of [26, 33]) b.r(2, y, 26, 2, '#f4ead2').r(2, y + 2, 26, 1, dim(quilt, 0.22));
    if (who) b.ell(15, 25, 8, 3, lit(quilt, 0.28)).ell(15, 26.5, 8, 2.4, quilt).r(8, 26, 14, 2, '#fffaf0').ell(15, 35.5, 5, 2, lit(quilt, 0.22));      // 鼓起来的被窝
    b.r(2, 22, 1, 18, lit(quilt, 0.25)).r(27, 22, 1, 18, dim(quilt, 0.3));
    b.r(0, 39, 30, 6, WOOD).r(0, 39, 30, 1, HI).r(0, 44, 30, 1, WOODD).r(0, 37, 3, 9, WOODD).r(27, 37, 3, 9, WOODD).r(0, 37, 3, 1, HI).r(27, 37, 3, 1, HI);
    return out(b);
  });

  // ---------- 墙上挂的 ----------
  const DIGITS = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71222', '75757', '75717'];
  /** 三乘五的小数字和加号，一行一个八进制数。 */
  Rm.digits = digits;
  function digits(b, text, x, y, col) {
    for (const ch of text) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (((ch === '+' ? '02720' : DIGITS[+ch])[r] >> (2 - c)) & 1) b.p(x + c, y + r, col);
      x += 4;
    }
  }
  const calendar = (day) => memo('calendar:' + day, () => {
    const b = Px.brush(15, 19), t = String(day);
    b.r(0, 2, 15, 16, '#fffaf0').r(0, 2, 15, 5, '#d8604a').r(0, 2, 15, 1, '#f08a6a').r(3, 0, 1, 4, WOODD).r(11, 0, 1, 4, WOODD);
    b.r(0, 17, 15, 1, '#d6cfc4').p(14, 16, '#e6d2a2').p(13, 17, '#e6d2a2');
    digits(b, t, Math.round((15 - (t.length * 4 - 1)) / 2), 10, PAL.ui.ink);
    return out(b);
  });
  /** 床头挂最大的那条鱼；还没有就是一块空木牌，上面刻着鱼的影子。 */
  const trophy = (sp) => memo('trophy:' + sp, () => {
    const b = Px.brush(30, 19);
    b.ell(15, 9.5, 15, 9.4, WOODD).ell(15, 9, 13.8, 8.2, WOODL).ell(15, 9.4, 12.4, 7, sp ? '#e6c48e' : '#cf9a5e');
    const icon = G.Icons.get(sp || 'crucian');
    if (sp) b.put(icon, 7, 1);
    else {
      const m = Px.brush(16, 16);
      m.put(icon, 0, 0);
      m.g.globalCompositeOperation = 'source-in';
      m.r(0, 0, 16, 16, '#b98250');
      b.put(m.c, 7, 1);
    }
    return out(b);
  });
  const METAL = ['', '#d08a56', '#d3d9e4', '#f2c03a'];
  /** 鱼宴得的匾，一个主题一块；没得的只有一颗钉子。 */
  const medals = (list) => memo('medals:' + list.join(''), () => {
    const c = Px.brush(26, 26);
    list.forEach((m, i) => {
      const x = (i % 3) * 8 + 1, y = Math.floor(i / 3) * 8 + 1;
      if (!m) return c.p(x + 2, y + 1, '#c9a877').p(x + 2, y + 2, '#a88a5e');
      const b = Px.brush(5, 5);
      b.r(0, 0, 5, 5, METAL[m]).r(0, 0, 5, 1, lit(METAL[m], 0.5)).r(0, 4, 5, 1, dim(METAL[m], 0.3)).r(2, 2, 1, 1, '#c8353f');
      return c.put(out(b), x - 1, y - 1);
    });
    return c.c;
  });
  /** 心愿单：一根绳上十二盏小灯笼，做成一桩点亮一盏。on 是每一盏亮没亮。 */
  const lamps = (on) => memo('lamps:' + on.map(Number).join(''), () => {
    const b = Px.brush(112, 13), sag = (x) => Math.round(2.4 * Math.abs(Math.sin((x / 37.4) * Math.PI)));
    for (let x = 0; x < 112; x++) b.r(x, sag(x), 1, 1, WOODD);
    on.forEach((v, i) => { const x = 1 + Math.round(i * 9.35); b.put(X.bulb(v), x, sag(x + 3)); });
    return b.c;
  });
  /** 六级小馆的家里，立着一盏落地宫灯。 */
  const palace = () => memo('palace', () => {
    const b = Px.brush(14, 34), red = '#d8404a';
    b.r(6, 0, 2, 4, WOODD).r(2, 3, 10, 2, WOODD).p(1, 2, '#f2c84a').p(12, 2, '#f2c84a').r(2, 5, 10, 11, '#ffe9a0').r(4, 5, 2, 11, '#fff8dc').r(8, 5, 2, 11, '#fff8dc');
    b.r(2, 5, 1, 11, red).r(11, 5, 1, 11, red).r(6, 5, 2, 11, red).r(2, 9, 10, 1, red).r(2, 16, 10, 2, WOODD).r(3, 18, 1, 4, '#f2c84a').r(10, 18, 1, 4, '#f2c84a');
    b.r(6, 18, 2, 13, WOOD).r(6, 18, 1, 13, WOODL).r(2, 31, 10, 2, WOODD).r(4, 30, 6, 1, WOOD);
    return out(b);
  });

  // ---------- 家具 ----------
  /** 签筒。ready 是今天还没抽：有一根签自己往上跳。 */
  const lots = (ready, step) => memo(`lots:${ready ? 1 : 0}:${ready ? step : 0}`, () => {
    const b = Px.brush(14, 27), tube = '#c9b04e';
    b.r(2, 19, 2, 7, WOODD).r(10, 19, 2, 7, WOODD).ell(7, 18.6, 7, 3, WOODD).ell(7, 17.6, 7, 3, WOODL).ell(5.5, 16.8, 3, 1, HI);
    [[3, 3], [5, 1], [6, 3], [8, 0], [10, 2]].forEach(([x, y], i) => { const up = ready && i === 3 ? 1 + step : 0; b.r(x, y + 1 - up, 1, 8, '#f4deb0').p(x, y + 1 - up, '#e2483a').p(x, y + 2 - up, '#e2483a'); });
    b.r(3, 7, 8, 10, tube).r(3, 7, 2, 10, lit(tube, 0.4)).r(9, 7, 2, 10, dim(tube, 0.28)).r(3, 9, 8, 1, dim(tube, 0.2)).r(3, 15, 8, 1, dim(tube, 0.2)).r(5, 11, 4, 3, '#d8404a').r(6, 12, 2, 1, '#ffe9a0');
    return out(b);
  });
  /** 桌子。note：'' 空着 | 'letter' 一封信 | 'notes' 两张条子 | 'note' 接下的那张。 */
  const desk = (note) => memo('desk:' + note, () => {
    const b = Px.brush(32, 27);
    b.r(2, 18, 3, 8, WOODD).r(27, 18, 3, 8, WOODD).r(0, 8, 32, 9, WOODL).r(0, 8, 32, 1, HI).r(0, 17, 32, 2, WOOD).r(0, 19, 32, 1, WOODD);
    for (let x = 6; x < 30; x += 9) b.r(x, 11, 5, 1, dim(WOODL, 0.14));
    b.r(2, 12, 6, 2, PAL.iron).r(3, 4, 4, 8, '#ffe9a0').r(4, 5, 2, 6, '#fff8dc').r(4, 8, 2, 2, '#ffb04a').r(2, 3, 6, 1, PAL.iron).r(4, 1, 2, 2, PAL.iron);      // 油灯
    b.r(26, 8, 4, 5, '#4aa3a0').r(26, 8, 4, 1, '#8fd8d0').p(30, 10, '#4aa3a0').r(27, 9, 2, 1, '#6b422c');                                                      // 茶缸
    if (note === 'letter') return out(b.r(11, 9, 12, 7, '#fffdf4').r(11, 15, 12, 1, '#d6c49a').line(11, 9, 16, 12, '#d6c49a').line(22, 9, 17, 12, '#d6c49a').r(16, 11, 2, 3, '#d8404a'));
    if (note) b.r(10, 9, 7, 7, '#fffdf4').r(11, 11, 5, 1, '#b9a58a').r(11, 13, 4, 1, '#b9a58a').p(13, 9, '#d8404a');
    if (note === 'notes') b.r(18, 10, 7, 7, '#ffeeb0').r(19, 12, 5, 1, '#b98f4a').r(19, 14, 3, 1, '#b98f4a').p(21, 10, '#4f8fb8');
    return out(b);
  });
  /** 猫窝。猫住下以后在里头打盹。 */
  /** cat 是睡在里头的那只 { coat, kid }，空着是 null。 */
  const basket = (cat) => memo('basket:' + (cat ? cat.coat + (cat.kid ? 1 : 0) : ''), () => {
    const b = Px.brush(18, 17);
    b.ell(9, 11.5, 9, 5, WOODD).ell(9, 11, 8.4, 4.4, '#c99a5c').ell(9, 10.4, 6.8, 3, '#a8453a').ell(8.4, 9.8, 5, 1.8, '#e07a62');
    if (cat) { const c = X.cat('nap', 0, false, cat.coat, cat.kid); b.put(c, 9 - (c.width >> 1), 13 - c.height); }
    for (let x = 1; x < 17; x++) b.p(x, 13 + (x > 3 && x < 14 ? 1 : 0), x % 3 ? HI : WOOD);
    return out(b);
  });
  const rug = () => memo('rug', () => {
    const b = Px.brush(50, 38);
    b.ell(25, 19, 25, 19, '#8f3a3a').ell(25, 18.6, 24, 18, '#d8604a').ell(25, 18.6, 20.5, 14.6, '#f4e0b4').ell(25, 18.6, 18.6, 13, '#4aa3a0').ell(25, 18.6, 9, 6, '#f4e0b4').ell(25, 18.6, 7, 4.4, '#d8604a');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.r(Math.round(25 + Math.cos(a) * 14) - 1, Math.round(18.6 + Math.sin(a) * 9.6) - 1, 2, 2, '#ffe9a0'); }
    return b.c;
  });
  const plant = () => memo('plant', () => {
    const b = Px.brush(18, 30), g = '#5fae4a';
    b.r(5, 21, 8, 8, '#c56a4a').r(4, 20, 10, 2, '#e08a68').r(11, 22, 2, 7, '#a04f36').r(8, 12, 1, 9, '#7a5a34');
    b.ell(9, 8, 5, 6, dim(g, 0.22)).ell(5, 12, 4.6, 3.6, g).ell(13, 11.5, 4.4, 3.8, g).ell(9, 6, 4, 5, g).ell(8, 4, 2, 2.4, lit(g, 0.35)).ell(4, 11, 2, 1.4, lit(g, 0.35)).ell(12.6, 10, 2, 1.4, lit(g, 0.35)).ell(9, 15.5, 4, 2.6, dim(g, 0.15));
    return out(b);
  });
  const shelf = () => memo('shelf', () => {
    const b = Px.brush(16, 35), COL = ['#d8604a', '#5a86c8', '#f0a43c', '#6fb55a', '#8b6fc0', '#4aa3a0', '#f4ead2'];
    b.r(0, 0, 16, 34, WOOD).r(0, 0, 16, 1, HI).r(0, 0, 1, 34, WOODL).r(15, 0, 1, 34, WOODD).r(2, 3, 12, 29, '#4a2c22');
    for (let k = 0; k < 3; k++) {
      const y = 12 + k * 10;
      b.r(1, y, 14, 2, WOODL).r(1, y + 1, 14, 1, WOODD);
      for (let x = 2, i = k * 4; x < (k === 1 ? 8 : 13); i++) { const h = 6 + ((i * 3) % 3), col = COL[i % 7]; b.r(x, y - h, 2, h, col).p(x, y - h + 1, lit(col, 0.5)); x += i % 4 === 3 ? 3 : 2; }
    }
    b.r(10, 18, 3, 4, '#8fd8d0').p(11, 17, '#8fd8d0').r(10, 18, 1, 4, '#d8f5f0');        // 一只小瓶子
    return out(b);
  });
  const heater = (step) => memo('heater:' + step, () => {
    const b = Px.brush(14, 44), iron = '#5b5866', F = PAL.fire;
    b.ell(7, 5, 5.4, 4.8, '#6d6a7c').ell(7, 5, 4, 3.4, '#3f3c4a');                                  // 烟管从墙上的圆洞出去
    b.r(5, 5, 4, 17, iron).r(5, 5, 1, 17, '#8a8798').r(8, 5, 1, 17, '#3f3c4a').r(4, 14, 6, 2, '#6d6a7c');
    b.r(1, 22, 12, 19, iron).r(1, 22, 2, 19, '#7d7a8c').r(11, 22, 2, 19, '#3f3c4a').r(0, 20, 14, 3, '#6d6a7c').r(0, 20, 14, 1, '#9a98a8').r(1, 41, 3, 3, '#3f3c4a').r(10, 41, 3, 3, '#3f3c4a');
    b.r(3, 27, 8, 9, '#2a1c24').r(4, 32, 6, 4, F[3]).r(5, step ? 29 : 30, 4, 5, F[2]).r(6, step ? 31 : 30, 2, 4, F[1]).p(step ? 5 : 8, 28, F[2]).p(6, 34, F[0]);
    return out(b);
  });
  const mat = () => memo('mat', () => {
    const b = Px.brush(18, 9);
    b.r(0, 0, 18, 9, '#6fa85a').r(0, 0, 18, 1, '#9bd25f').r(0, 8, 18, 1, '#4f7a42').r(2, 2, 14, 5, '#f4ead2').r(6, 4, 5, 2, '#4f8fb8').p(5, 3, '#4f8fb8').p(5, 6, '#4f8fb8').p(11, 4, '#4f8fb8').p(9, 4, PAL.line);
    return out(b);
  });

  // ---------- 挑图与摆放 ----------
  const HUNG = { trophy: [1, -9], calendar: [0, -7], window: [-1, -10], medals: [3, -11], lamps: [0, 4], seaview: [-1, 4] };      // 挂着的：左上角比那一格往右几像素、在哪一行；梁上的、落地窗从墙顶量起
  /** 桌上放着什么。 */
  Rm.note = (s) => {
    const o = G.Booking.today(s);
    return G.Tale.mail(s) || G.Zhou.mail(s) ? 'letter' : G.Booking.offer(s).length ? 'notes' : o && !o.state ? 'note' : '';
  };
  /** 返回 { c, x, y, sort }。o 是小屋地图上的一件；env: { state, time, who 床上的人 }。 */
  Rm.sprite = (o, env) => {
    if (o.kind === 'furn') return G.DecorArt.sprite(o, env);
    const s = env.state, slow = Math.floor(env.time * 1.6) % 2, quick = Math.floor(env.time * 6) % 2;
    const sky = o.kind === 'window' ? Rm.sky(s) : '', wet = s.daily.weather === '小雨', fest = G.Year.fest(s);
    const c = (o.r && G.DecorArt.turned(o.kind, o.r, o.kind === 'bed' ? (env.who || '') + S.her(s).shirtColor : o.kind === 'table' ? Rm.note(s) : s.wear.seen ? 1 : 0, { who: env.who || '', look: S.her(s), note: Rm.note(s), fresh: !s.wear.seen })) || ({      // 转过去的，画在 art/furnside.js
      trophy: () => { const f = G.Home.biggest(s); return trophy(f ? f.sp : ''); },
      calendar: () => calendar(s.day),
      window: () => windowArt(sky, wet, sky === 'day' && !wet ? Math.floor(env.time * 0.5) % 5 : wet ? Math.floor(env.time * (G.Year.look(s) === 'snow' ? 3 : 8)) % 3 : slow, G.Year.look(s), !!fest && fest.clear),
      medals: () => medals(Object.keys(G.THEMES).map((id) => s.plaques[id] || 0)),
      lamps: () => lamps(G.Tale.hopes(s).map((h) => h.day > 0)), palace, bed: () => bed(env.who || '', S.her(s)), lots: () => lots(s.lots > 0, Math.floor(env.time * 3) % 2), table: () => desk(Rm.note(s)),
      basket: () => basket(G.Cats.guest(s)), rug, plant, shelf, heater: () => heater(quick), door: () => (o.x > 4 ? Px.make(1, 1) : mat()), wardrobe: () => G.WearArt.closet(!s.wear.seen),
      seaview: () => seaview(Rm.sky(s), wet, Math.floor(env.time * (wet ? 4 : 0.7)) % 3, G.Year.look(s)),
    }[o.kind] || (() => (Rm.extra[o.kind] ? Rm.extra[o.kind](s) : Px.make(1, 1))))();
    const hung = HUNG[o.kind], flat = o.kind === 'rug' || o.kind === 'door';
    if (hung) return { c, x: o.x * TILE + hung[0], y: hung[1] - (o.on === 'beam' || o.h > 1 ? top(G.Home.rows(s)) : o.y ? 0 : G.Home.ROW), sort: o.on === 'beam' ? -48 : -50 };
    const x = o.x * TILE + Math.round((o.w * TILE - c.width) / 2), bottom = (o.y + o.h) * TILE;
    if (o.kind === 'door') return { c, x, y: bottom - 27, sort: -40 };
    if (o.kind === 'rug') return { c, x, y: o.y * TILE + Math.round((o.h * TILE - c.height) / 2), sort: -45 };
    return { c, x, y: bottom - c.height + 1, sort: flat ? -40 : bottom - 1 };
  };

  // 布置的时候，影子边上那个圆钮：转一圈的箭头
  G.Icons.defineMap('turn', ['....hhhhh....h', '..hhhhhhhhh.hO', '.hhhh...hhhhOO', '.hhh.....hhOOO', 'hhh.....hhOOOO', 'hh.....hOOOOOO', 'OO............', 'OO..........OO', 'OOO........OOO', '.OO........OO.', '.OOO......OOO.', '..OOOO..OOOO..', '...dddddddd...', '.....dddd.....'], { h: '#ffb060', O: '#e8803a', d: '#c0562a' });

  /** 图鉴用。 */
  Rm.gallery = () => [
    ['屋子', Rm.shell({ h: 9, rows: 1, rooms: [{ x: 1, w: 7 }], gates: [] })], ['扩到最大', Rm.shell({ h: 16, rows: 2, rooms: [{ x: 1, w: 22 }], gates: [] })], ['接上厢房', Rm.shell({ h: 16, rows: 2, rooms: [{ x: 1, w: 22 }, { x: 24, w: 12 }], gates: [{ x: 23, y: 7 }] })], ['看海', seaview('day', false, 1)], ['看海', seaview('dusk', false, 0)], ['看海', seaview('night', false, 1)], ['晴', windowArt('day', false, 1)], ['雨', windowArt('rain', true, 1)], ['傍晚', windowArt('dusk', false, 0)], ['夜', windowArt('night', false, 0)], ['雪', windowArt('rain', true, 1, 'snow')], ['满月', windowArt('night', false, 0, 'autumn', true)],
    ['床', bed('', S.her(G.newState()))], ['睡着', bed('asleep', S.her(G.newState()))], ['醒了', bed('awake', S.her(G.newState()))], ['日历', calendar(1)], ['日历', calendar(28)], ['空牌', trophy('')], ['大鱼', trophy('carp')],
    ['匾', medals([0, 0, 0, 0, 0, 0, 0])], ['匾', medals([1, 2, 3, 3, 0, 1, 2])], ['灯串', lamps([1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1])], ['宫灯', palace()], ['签筒', lots(false, 0)], ['还没抽', lots(true, 0)], ['还没抽', lots(true, 1)],
    ['桌子', desk('')], ['信', desk('letter')], ['条子', desk('notes')], ['空窝', basket(false)], ['有猫', basket(true)], ['地毯', rug()], ['盆栽', plant()], ['书架', shelf()], ['炉子', heater(0)], ['炉子', heater(1)], ['脚垫', mat()],
  ];
})(globalThis.G = globalThis.G || {});
