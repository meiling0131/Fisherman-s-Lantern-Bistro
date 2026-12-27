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
  const top = G.Home.TOP;                                // 后墙高出第 0 行多少
  const EDGE = 4;                                        // 四边留一道边：家具贴着边放，离墙还有这么宽，不叫墙头压着

  /** 这间在画面里直接压在别的屋子上头（朝东朝西看，远的那间）：前面那道墙，就是底下那间后墙的墙头。 */
  const above = (rooms, q) => rooms.some((t) => t !== q && t.x === q.x && t.y > q.y);
  /** 占的范围（世界里，像素），连墙算。map 是小屋的地图；indoor：院子不算。 */
  Rm.box = ({ rooms, rows }, indoor) => {
    const list = indoor ? rooms.filter((q) => !q.out) : rooms, x0 = Math.min(...list.map((q) => q.x)) * TILE - 13, y0 = Math.min(...list.map((q) => q.y)) * TILE - 35 - top(rows);
    const low = list.reduce((m, q) => (q.y > m.y ? q : m));
    return { x: x0, y: y0, w: Math.max(...list.map((q) => q.x + q.w)) * TILE + 13 - x0, h: (low.y + low.h) * TILE + (indoor && above(rooms, low) ? 9 : 14) - y0 };
  };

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
      else if (lower) b.g.clearRect(x, y, 1, 1);
      else b.p(x, y, mix(y % 9 === 4 ? '#8f8890' : y % 9 === 5 ? '#d8d2cb' : '#b9b2ac', '#4a3a48', Math.max(0, 28 - y) / 24));                             // 门洞里铺的石板
    }
    for (const x of [3, 27]) r(x + 1, 12, 2, 1, '#f2c84a').r(x, 13, 4, 5, '#e2483a').r(x, 13, 1, 5, '#ff8a6a').r(x + 3, 13, 1, 5, '#b0342c').r(x + 1, 18, 2, 1, '#f2c84a').r(x + 1, 19, 1, 2, '#f2c84a');
    r(0, 3, 34, 5, TILES[1]).r(0, 3, 34, 1, TILES[0]).r(1, 8, 32, 1, '#b9a882').r(3, 1, 28, 2, TILES[2]).r(3, 1, 28, 1, TILES[1]);                                                     // 墙头的瓦
    for (let x = 1; x < 34; x += 4) r(x, 4, 1, 4, TILES[2]).r(x + 1, 6, 2, 2, TILES[0]);
    r(0, 1, 2, 3, TILES[1]).r(32, 1, 2, 3, TILES[1]);
    const c = Px.outline(b.c, PAL.line, true);
    if (lower) c.getContext('2d').clearRect(0, 0, 40, 64);
    return c;
  });
  /** 侧着看的门洞：lower 只要门槛那一截，排在人前头；整个的垫在人后头。(x, y) 是门洞上头那一格。 */
  Rm.gate = ({ x, y }, lower) => ({ sort: lower ? (y + 2) * TILE + 1 : -60, c: moon(lower), x: x * TILE - 10, y: (y + 2) * TILE - 67 });

  // 月洞门正对着看，是墙上一个圆洞：圆心离地 UP，半径 IN，外头一圈青砖
  const IN = 20, UP = 17, OUT = 24.6;
  /** 圆洞在离地 k 像素的地方，左右各有多宽；没有洞是 0。 */
  const open = (k) => Math.sqrt(Math.max(0, IN * IN - (k - UP) * (k - UP)));
  /** 正面的月洞门。r 是一支画笔，cx 是正中，foot 是墙根。 */
  Rm.arch = (r, cx, foot) => {
    for (let y = foot - UP - 25; y < foot; y++) for (let x = cx - 25; x < cx + 25; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - foot + UP, d = Math.hypot(dx, dy);
      if (d > OUT) continue;
      const turn = Math.atan2(dy, dx) * 4.2, seam = ((turn % 1) + 1) % 1 < 0.13, k = foot - y;
      if (d > IN) r(x, y, 1, 1, d > OUT - 1.2 ? BRICK[3] : seam ? BRICK[2] : dy < -8 || dx < -14 ? BRICK[0] : BRICK[1]);
      else if (Math.hypot(dx, dy + 4) > IN) r(x, y, 1, 1, (x + y) % 6 ? BRICK[3] : BRICK[2]);                // 洞口底下看得见墙的厚
      else r(x, y, 1, 1, mix(k % 9 === 8 ? '#8f8890' : k % 9 === 7 ? '#d8d2cb' : (x + (Math.floor(k / 9) % 2) * 9) % 18 === 0 ? '#a29aa0' : '#b9b2ac', '#3a2c3c', Math.min(0.62, Math.max(0, k - 5) / 40)));      // 石板往里铺，越远越暗
    }
    for (const x of [cx - 34, cx + 28]) r(x + 2, foot - 44, 2, 4, WOODD), r(x + 1, foot - 40, 4, 1, '#f2c84a'), r(x, foot - 39, 6, 7, '#e2483a'), r(x, foot - 39, 1, 7, '#ff8a6a'), r(x + 5, foot - 39, 1, 7, '#b0342c'), r(x + 1, foot - 32, 4, 1, '#f2c84a'), r(x + 2, foot - 31, 2, 3, '#f2c84a');      // 两边的灯笼
  };
  /**
   * 正从墙上那个门洞里穿过去的人：到了墙后头就看不见，走近洞口往正中靠。(x, y) 是脚底；不在门洞里是 null。
   * 返回 { x 画在哪儿, clip 看得见的几块 [x, y, w, h]（世界里）}。
   */
  Rm.through = (map, x, y) => {
    const g = map.gates.find((q) => q.w > 1 && x >= q.x * TILE && x <= (q.x + q.w) * TILE && y > q.y * TILE && y < (q.y + q.h) * TILE);
    if (!g) return null;
    const cx = (g.x + 1) * TILE, foot = (g.y + g.h) * TILE, roof = g.y * TILE + 2, k = Math.min(1, Math.min(foot - y, y - g.y * TILE) / 12), clip = [[cx - 30, roof - 60, 60, 60]];
    for (let n = 0; n < IN + UP; n++) { const w = Math.floor(open(n + 0.5)); clip.push([cx - w, foot - n - 1, w * 2, 1]); }
    return { x: x + (cx - x) * k, clip };
  };
  /** 从屋里看的大门：两扇对开的板门，上半截糊着窗纸。 */
  const leaves = (r, cx, foot) => {
    r(cx - 16, foot - 46, 32, 46, WOODD); r(cx - 16, foot - 46, 32, 1, WOODL); r(cx - 16, foot - 46, 1, 46, WOOD); r(cx - 17, foot - 48, 34, 3, WOOD); r(cx - 17, foot - 48, 34, 1, HI);
    for (const x of [cx - 13, cx + 1]) {
      r(x, foot - 42, 12, 40, WOOD); r(x, foot - 42, 1, 40, WOODL); r(x, foot - 42, 12, 1, WOODL); r(x + 11, foot - 42, 1, 40, WOODD);
      r(x + 2, foot - 39, 8, 17, '#fbeecb'); for (const k of [2, 5]) r(x + 2 + k, foot - 39, 1, 17, WOODD); for (const k of [4, 9, 14]) r(x + 2, foot - 39 + k, 8, 1, WOODD);
      r(x + 2, foot - 18, 8, 13, dim(WOOD, 0.14)); r(x + 2, foot - 18, 8, 1, WOODD); r(x + 2, foot - 18, 1, 13, WOODD); r(x + 9, foot - 17, 1, 12, WOODL); r(x + 3, foot - 5, 7, 1, WOODL);
    }
    r(cx - 1, foot - 42, 2, 40, '#5a3520'); r(cx - 4, foot - 21, 2, 3, '#f2c84a'); r(cx + 2, foot - 21, 2, 3, '#f2c84a'); r(cx - 4, foot - 19, 2, 1, '#b8822a'); r(cx + 2, foot - 19, 2, 1, '#b8822a');
    r(cx - 5, foot - 37, 10, 10, '#d8483a'); r(cx - 5, foot - 37, 10, 1, '#f08a6a'); r(cx - 3, foot - 35, 6, 1, '#f2c84a'); r(cx - 1, foot - 36, 2, 7, '#f2c84a'); r(cx - 3, foot - 31, 6, 1, '#f2c84a'); r(cx - 3, foot - 33, 1, 4, '#f2c84a'); r(cx + 2, foot - 33, 1, 4, '#f2c84a');      // 门上贴的福
    r(cx - 16, foot - 2, 32, 2, '#5a3520'); r(cx - 16, foot - 3, 32, 1, WOODL);
  };
  /**
   * 眼下这一面的屋子：地板、后墙、四边的墙头，墙上开的门。paper、board 是换上的墙纸、地板（空串是原来那样）。院子不归这儿画，见 art/furnyard.js。
   * 每间都是一样的一个盒子：横着排的，当中那堵墙两间共用；竖着排的，近的那间的后墙挡在远的那间跟前。
   */
  Rm.shell = (map, paper, board) => {
    const { rows, rooms, gates, doors } = map, key = JSON.stringify([rows, rooms.map((q) => [q.x, q.y, q.w, q.h, !!q.out]), gates.map((g) => [g.x, g.y, g.w]), doors.map((d) => [d.x, d.y]), paper || '', board || '']);
    return memo('shell:' + key, () => {
      const box = Rm.box(map, true), b = Px.brush(box.w - 2, box.h - 2), r = (x, y, w, h, col) => b.r(x - box.x - 1, y - box.y - 1, w, h, col), side = rooms.length > 1 && rooms[0].x === rooms[1].x;
      const veil = (x, y, w, h, a) => r(x, y, w, h, `rgba(58,36,52,${a})`), A = G.DecorArt, turned = map.frame ? map.frame.v % 2 : 0;
      const cap = (x, y, w, h) => { r(x, y, w, h, '#7d5238'); r(x, y, w, 1, '#a8764c'); r(x, y, 1, h, '#a8764c'); };
      for (const q of rooms) {
        if (q.out) continue;
        const X0 = q.x * TILE - EDGE, X1 = (q.x + q.w) * TILE + EDGE, foot = q.y * TILE, F = (q.y + q.h) * TILE, W = X1 - X0, roof = foot - 32 - top(rows), under = above(rooms, q), end = under ? F + 8 : F + 13;
        const lay = (A.BOARDS && A.BOARDS[board]) || PINE, on = (x, y, w, h, col) => r(x, y + foot - 32, w, h, col);
        if (turned) lay((x, y, w, h, col) => r(X0 + y - 32, x, h, w, col), foot, F + EDGE, Math.ceil(W / 8)); else lay(on, X0, X1, q.h * 2 + 1);      // 侧过来看，木板也是侧着的
        // 后墙：梁，楣板，墙面，护墙板
        const rail = 20 - top(rows);
        ((A.PAPERS && A.PAPERS[paper]) || LIME)(on, X0, X1, rail, 13, rows);
        r(X0, roof + 4, W, 16, '#ead6a8'); r(X0, roof + 4, W, 4, WOOD); r(X0, roof + 4, W, 1, HI); r(X0, roof + 7, W, 1, WOODD); veil(X0, roof + 8, W, 2, 0.2);
        for (let x = X0 + 6; x < X1 - 6; x += 14) { r(x, roof + 12, 8, 3, '#d8bf88'); r(x, roof + 12, 8, 1, '#f6ead0'); r(x + 3, roof + 11, 2, 5, '#d8bf88'); }
        r(X0, roof + 18, W, 3, WOODL); r(X0, roof + 18, W, 1, HI); r(X0, roof + 20, W, 1, WOODD); veil(X0, roof + 21, W, 1, 0.12);
        r(X0, foot - 18, W, 16, '#c08a54');
        for (let x = X0; x < X1; x += 7) { r(x, foot - 16, 1, 13, '#a0703f'); r(x + 1, foot - 16, 1, 13, '#d3a06a'); }
        r(X0, foot - 19, W, 3, WOODL); r(X0, foot - 19, W, 1, HI); r(X0, foot - 17, W, 1, WOODD); r(X0, foot - 3, W, 3, WOODD);
        for (const g of gates) if (side && g.y + g.h === q.y) Rm.arch(r, (g.x + 1) * TILE, foot);
        for (const d of doors) if (d.side === 'up' && H0(d, q)) leaves(r, d.x * TILE + 8, foot);
        veil(X0, foot, W, 4, 0.2); veil(X0, foot + 4, W, 2, 0.08); veil(X0, foot + 6, 2, F - foot - 2, 0.14); veil(X1 - 2, foot + 6, 2, F - foot - 2, 0.08);
        // 墙头：后头、两侧、跟前
        cap(X0 - 8, roof - 2, 8, end - roof + 2); cap(X1, roof - 2, 8, end - roof + 2); cap(X0 - 8, roof - 2, W + 16, 6);
        r(X0 - 1, roof + 4, 1, end - roof - 9, '#5a3520'); r(X1, roof + 4, 1, end - roof - 9, '#5a3520');
        if (under) cap(X0 - 8, F + 2, W + 16, 6); else { cap(X0 - 8, F + EDGE, W + 16, 9); r(X0, F + EDGE, W, 1, '#5a3520'); }
      }
      // 开在侧面、跟前的门：墙头断开一截，铺着石头门槛
      const STEP = ['#cfc6ba', '#ece4d6'];
      for (const d of doors) {
        const q = rooms.find((t) => H0(d, t));
        if (!q || q.out || d.side === 'up') continue;
        const x = d.x * TILE, y = d.y * TILE;
        if (d.side === 'down') { r(x, y + EDGE, 16, 9, STEP[0]); r(x, y + EDGE, 16, 6, '#b9a48c'); r(x, y + EDGE + 6, 16, 1, STEP[1]); for (const k of [x - 2, x + 16]) r(k, y + 2, 2, 11, WOODD), r(k, y + 2, 2, 1, WOODL); continue; }
        const X = d.side === 'right' ? x + EDGE : x + 16 - EDGE - 8;
        r(X, y, 8, 18, STEP[0]); r(d.side === 'right' ? X : X + 1, y, 7, 18, '#b9a48c'); r(d.side === 'right' ? X + 6 : X + 1, y, 1, 18, STEP[1]);
        for (const k of [y - 3, y + 17]) r(X - 1, k, 10, 3, WOODD), r(X - 1, k, 10, 1, WOODL);
      }
      // 横着排的，隔着一间一间的那堵墙上开着月洞门：门洞上头看得见墙的厚
      if (!side) for (const { x: gx, y: gy } of gates) {
        const x = gx * TILE, y0 = gy * TILE, y1 = y0 + 2 * TILE;
        r(x - 4, y0 - 18, 24, 50, '#b9b2ac');                                                            // 门洞里铺的石板
        for (let y = y0 - 14; y < y1; y += 9) { r(x - 4, y, 24, 1, '#8f8890'); r(x - 4, y + 1, 24, 1, '#d8d2cb'); }
        veil(x - 4, y0 - 18, 24, 8, 0.3); veil(x - 4, y0 - 10, 24, 4, 0.14);
      }
      return Px.outline(b.c, PAL.line, true);
    });
  };
  /** 门 d 开在 q 这间的墙上。 */
  const H0 = (d, q) => G.Home.within(q, d.inside.x, d.inside.y);

  // 院子和里头的井、柿子树画在晚到的 art/furnyard.js：没下到以前先铺一片草色，井和树先不见
  Rm.extra = {};                                         // 摆设 → 画法 (s)
  Rm.yard = (q, s) => { const { wg, cam } = G.Render, look = G.Year.look(s); wg.fillStyle = look === 'snow' ? '#edf3f8' : look === 'autumn' ? '#c5bb55' : '#7fc04f'; wg.fillRect(q.x * TILE - 12 - cam.x, q.y * TILE - 4 - cam.y, q.w * TILE + 24, q.h * TILE + 16); };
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
    const [rgb, a] = BEAM[Rm.sky(s)];
    /** 两扇窗的光：从 x 起，每扇宽 w，隔 2 像素；往下 n 行，一行斜 lean 像素。照到墙上了就换一边斜。 */
    const cast = (x, w, y0, n, fade, k, lean, skip) => {
      const far = x + lean * n, q = map.rooms.find((t) => G.Home.within(t, x / TILE, y0 / TILE + 0.5)) || map.rooms[0], dir = far < q.x * TILE || far + 2 * w + 2 > (q.x + q.w) * TILE ? -lean : lean;
      for (let y = 0; y < n; y++) {
        if (skip && (y === 19 || y === 20)) continue;                                       // 窗棂的影子
        const at = x + Math.round(y * dir) - ox;
        g.fillStyle = `rgba(${rgb},${k * (1 - y / fade)})`;
        g.fillRect(at, y0 + y - oy, w, 1); g.fillRect(at + w + 2, y0 + y - oy, w, 1);
      }
    };
    for (const o of map.objects) {
      const foot = (o.base || 0) * TILE + 1, up = Math.round((1 - o.y) * 17);                                    // 开得高的，照得远一点
      if (o.kind === 'window') cast(o.x * TILE + 3 + (up >> 1), 12, foot + up, 40, 52, a, 0.45, true);
      if (o.kind === 'seaview') cast(o.x * TILE + 2, 21, foot, 96, 104, a * 0.9, -0.5);                         // 落地窗：一大片，直照到屋子当中
    }
    g.fillStyle = `rgba(${rgb},${a * 0.7})`;
    const { x, y, side } = map.doors[0], X = x * TILE - ox, Y = y * TILE - oy;                                   // 门口漏进来的一点
    for (let k = 0; k < 14; k++) { const w = 16 - (k >> 2) * 2, m = k >> 2; if (side === 'down') g.fillRect(X + m, Y + 9 - k, w, 1); else if (side === 'right') g.fillRect(X + 9 - k, Y + m, 1, w); else if (side === 'left') g.fillRect(X + 6 + k, Y + m, 1, w); }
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
  /** flue 是烟管往哪边出去：back 后墙、left、right 旁边那道墙，'' 直着往上。 */
  const heater = (step, flue) => memo(`heater:${step}:${flue}`, () => {
    const b = Px.brush(14, 44), iron = '#5b5866', F = PAL.fire;
    if (flue === 'back') b.ell(7, 5, 5.4, 4.8, '#6d6a7c').ell(7, 5, 4, 3.4, '#3f3c4a');              // 烟管从墙上的圆洞出去
    else if (flue) { const l = flue === 'left', x = l ? 0 : 5; b.r(x, 3, 9, 4, iron).r(x, 3, 9, 1, '#8a8798').r(x, 6, 9, 1, '#3f3c4a').r(l ? 0 : 12, 1, 2, 8, '#6d6a7c').r(l ? 0 : 12, 1, 2, 1, '#9a98a8'); }
    else b.r(3, 0, 8, 2, '#6d6a7c').r(3, 0, 8, 1, '#9a98a8').r(5, 2, 4, 4, iron).r(5, 2, 1, 4, '#8a8798').r(8, 2, 1, 4, '#3f3c4a');
    b.r(5, 5, 4, 17, iron).r(5, 5, 1, 17, '#8a8798').r(8, 5, 1, 17, '#3f3c4a').r(4, 14, 6, 2, '#6d6a7c');
    b.r(1, 22, 12, 19, iron).r(1, 22, 2, 19, '#7d7a8c').r(11, 22, 2, 19, '#3f3c4a').r(0, 20, 14, 3, '#6d6a7c').r(0, 20, 14, 1, '#9a98a8').r(1, 41, 3, 3, '#3f3c4a').r(10, 41, 3, 3, '#3f3c4a');
    b.r(3, 27, 8, 9, '#2a1c24').r(4, 32, 6, 4, F[3]).r(5, step ? 29 : 30, 4, 5, F[2]).r(6, step ? 31 : 30, 2, 4, F[1]).p(step ? 5 : 8, 28, F[2]).p(6, 34, F[0]);
    return out(b);
  });
  /** 脚垫。side：侧着铺在旁边那道门里头。 */
  const mat = (side) => memo('mat:' + !!side, () => {
    const b = Px.brush(side ? 9 : 18, side ? 18 : 9);
    if (side) { b.r(0, 0, 9, 18, '#6fa85a').r(0, 0, 1, 18, '#9bd25f').r(8, 0, 1, 18, '#4f7a42').r(0, 0, 9, 1, '#9bd25f').r(0, 17, 9, 1, '#4f7a42').r(2, 2, 5, 14, '#f4ead2').r(3, 6, 2, 5, '#4f8fb8').p(2, 5, '#4f8fb8').p(5, 5, '#4f8fb8').p(4, 11, '#4f8fb8').p(4, 9, PAL.line); return out(b); }
    b.r(0, 0, 18, 9, '#6fa85a').r(0, 0, 18, 1, '#9bd25f').r(0, 8, 18, 1, '#4f7a42').r(2, 2, 14, 5, '#f4ead2').r(6, 4, 5, 2, '#4f8fb8').p(5, 3, '#4f8fb8').p(5, 6, '#4f8fb8').p(11, 4, '#4f8fb8').p(9, 4, PAL.line);
    return out(b);
  });

  // ---------- 挑图与摆放 ----------
  /** 桌上放着什么。 */
  Rm.note = (s) => {
    const o = G.Booking.today(s);
    return G.Tale.mail(s) || G.Zhou.mail(s) ? 'letter' : G.Booking.offer(s).length ? 'notes' : o && !o.state ? 'note' : '';
  };
  /** 返回 { c, x, y, sort }。o 是小屋地图上的一件；env: { state, time, who 床上的人 }。 */
  /** 挂着的画在哪儿起（像素）：对着它占的几格居中；挂在隔墙上的，不探出墙的两头。w 是画多宽。 */
  Rm.across = (o, w) => { const x = o.x * TILE + Math.round((o.w * TILE - w) / 2), [a, z] = o.edge || [-Infinity, Infinity]; return z - a < w ? x : G.clamp(x, a, z - w); };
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
      basket: () => basket(G.Cats.guest(s)), rug, plant, shelf, heater: () => heater(quick, o.flue == null ? 'back' : o.flue), door: () => (o.i ? Px.make(1, 1) : mat(o.side === 'left' || o.side === 'right')), wardrobe: () => G.WearArt.closet(!s.wear.seen),
      seaview: () => seaview(Rm.sky(s), wet, Math.floor(env.time * (wet ? 4 : 0.7)) % 3, G.Year.look(s)),
    }[o.kind] || (() => (Rm.extra[o.kind] ? Rm.extra[o.kind](s) : Px.make(1, 1))))();
    const x = o.x * TILE + Math.round((o.w * TILE - c.width) / 2), bottom = (o.y + o.h) * TILE;
    if (o.box) return { c, x: Rm.across(o, c.width), y: Math.round(o.on === 'beam' ? o.box[0] : (o.box[0] + o.box[1] - c.height) / 2), sort: o.low ? o.base * TILE - 0.6 : o.on === 'beam' ? -48 : -50 };
    if (o.kind === 'door') { const [dx, dy] = { down: [0, -14], up: [0, 14], right: [-14, 0], left: [14, 0] }[o.side || 'down']; return { c, x: x + dx, y: o.y * TILE + Math.round((TILE - c.height) / 2) + dy, sort: -40 }; }
    if (o.kind === 'rug') return { c, x, y: o.y * TILE + Math.round((o.h * TILE - c.height) / 2), sort: -45 };
    return { c, x, y: bottom - c.height + 1, sort: bottom - 1 };
  };

  // 布置的时候，影子边上那个圆钮：转一圈的箭头
  for (const [name, m] of [['viewr', (x, w) => x], ['viewl', (x, w) => 14 - x - w]]) G.Icons.define(name, (b) => {      // 转视角：一间小屋，上头一道弯箭头
    const r = (x, y, w, h, c) => b.r(m(x, w), y, w, h, c), A = '#d9482e', B = '#ff8a5c';
    r(3, 0, 6, 2, A); r(2, 1, 2, 2, A); r(1, 2, 2, 3, A); r(0, 4, 2, 4, A); r(8, 1, 3, 2, A); r(10, 2, 2, 2, A); r(8, 4, 6, 1, A); r(9, 5, 4, 1, A); r(10, 6, 2, 1, A); r(3, 0, 5, 1, B); r(0, 4, 1, 3, B); r(8, 4, 5, 1, B);
    r(6, 6, 2, 1, '#c8782e'); r(5, 7, 4, 1, '#c8782e'); r(4, 8, 6, 1, '#a8562a'); r(3, 9, 8, 1, '#8a4224'); r(4, 10, 6, 4, '#fff3d0'); r(9, 10, 1, 4, '#e0c896'); r(6, 11, 2, 3, WOODD);
  });
  G.Icons.defineMap('turn', ['....hhhhh....h', '..hhhhhhhhh.hO', '.hhhh...hhhhOO', '.hhh.....hhOOO', 'hhh.....hhOOOO', 'hh.....hOOOOOO', 'OO............', 'OO..........OO', 'OOO........OOO', '.OO........OO.', '.OOO......OOO.', '..OOOO..OOOO..', '...dddddddd...', '.....dddd.....'], { h: '#ffb060', O: '#e8803a', d: '#c0562a' });

  /** 图鉴用。 */
  Rm.gallery = () => [
    ...['朝北', '朝东', '朝南', '朝西'].map((name, v) => [name, Rm.shell(Object.assign(G.Spin.frame({ w: 24, h: 16, rooms: [{ id: 'main', x: 1, w: 22 }], gates: [] }, v, [{ x: 4, y: 15 }]), { rows: 2 }))]), ['接上厢房', Rm.shell(Object.assign(G.Spin.frame({ w: 37, h: 16, rooms: [{ id: 'main', x: 1, w: 22 }, { id: 'wing', x: 24, w: 12 }], gates: [{ x: 23, y: 7 }] }, 1, [{ x: 4, y: 15 }]), { rows: 2 }))], ['看海', seaview('day', false, 1)], ['看海', seaview('dusk', false, 0)], ['看海', seaview('night', false, 1)], ['晴', windowArt('day', false, 1)], ['雨', windowArt('rain', true, 1)], ['傍晚', windowArt('dusk', false, 0)], ['夜', windowArt('night', false, 0)], ['雪', windowArt('rain', true, 1, 'snow')], ['满月', windowArt('night', false, 0, 'autumn', true)],
    ['床', bed('', S.her(G.newState()))], ['睡着', bed('asleep', S.her(G.newState()))], ['醒了', bed('awake', S.her(G.newState()))], ['日历', calendar(1)], ['日历', calendar(28)], ['空牌', trophy('')], ['大鱼', trophy('carp')],
    ['匾', medals([0, 0, 0, 0, 0, 0, 0])], ['匾', medals([1, 2, 3, 3, 0, 1, 2])], ['灯串', lamps([1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1])], ['宫灯', palace()], ['签筒', lots(false, 0)], ['还没抽', lots(true, 0)], ['还没抽', lots(true, 1)],
    ['桌子', desk('')], ['信', desk('letter')], ['条子', desk('notes')], ['空窝', basket(false)], ['有猫', basket(true)], ['地毯', rug()], ['盆栽', plant()], ['书架', shelf()], ['炉子', heater(0)], ['炉子', heater(1)], ['脚垫', mat()],
  ];
})(globalThis.G = globalThis.G || {});
