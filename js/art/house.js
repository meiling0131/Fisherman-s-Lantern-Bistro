// 小馆从外头看的整栋楼（一层、两层），掀开屋顶看到的二楼，和楼上的家具。
// 木楼是小馆 3–4 级（stage B），白墙青瓦是 5–6 级（stage C）。坐标都按世界像素算，画布左上角在 Ho.AT。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, S = G.Sprites, TILE = G.TILE;
  const Ho = (G.House = {});
  const { bricks, planksV } = G.Objects.kit;
  const { lit, dim, mix } = G.Color;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const out = (b) => Px.outline(b.c || b, PAL.line);
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', HI = '#ecc48a', GOLD = '#f2c84a';

  const X0 = 266, W = 236, BASE = 336;            // 屋檐左边、连屋檐多宽、墙脚
  const MID = 118;                                // 大门正中（画布里的 x）
  const TOPS = { 1: 150, 2: 142 };                // 一层、两层的画布从哪一行起
  const UP = 120;                                 // 二楼那张从哪一行起
  const LOOK = {
    B: { wall: '#c89a62', seam: '#a87a48', post: '#7a4c2c', roof: '#d8604a', ridge: '#96433a', cloth: '#3f6fa8', in: '#b98a58' },
    C: { wall: '#f4ead6', seam: '#dccdb0', post: '#a8423a', roof: '#4f6f9a', ridge: '#364d70', cloth: '#c8453a', in: '#f0e2c4' },
  };
  Ho.at = (floors) => ({ x: X0 - 1, y: TOPS[floors] - 1 });
  Ho.UP = { x: X0 - 1, y: UP - 1 };

  // ---------- 屋顶 ----------

  /** 一面坡的瓦。o: { col, a 上头两边各收进多少, b 下头, row 一排瓦多高, curl 檐角翘几像素, snow, seed } */
  function slope(b, x, y, w, h, o) {
    const dk = dim(o.col, 0.3), lt = lit(o.col, 0.26), mid = dim(o.col, 0.1), row = o.row || 5;
    for (let i = 0; i < w; i++) {
      const end = Math.min(i, w - 1 - i), up = Math.round((o.curl || 0) * Math.pow(Math.max(0, 1 - end / 18), 2));
      const drift = 3 + G.hash2(i >> 2, 11 + o.seed) * 5;                            // 檐口露出几像素没盖住雪的瓦
      for (let j = 0; j < h; j++) {
        if (end < Math.round(o.a + (o.b - o.a) * j / (h - 1))) continue;
        const r = Math.floor(j / row), k = j % row, q = i + (r % 2) * 4, at = q % 8, n = G.hash2((q >> 3) + o.seed, r * 3 + o.seed);
        let c = k === row - 1 ? dk : k === 0 ? lt : at === 0 ? dk : at === 1 || n < 0.13 ? mid : n > 0.91 ? lt : o.col;
        if (o.snow && j < h - drift) c = k === row - 1 ? '#cddbea' : at === 0 && n < 0.5 ? '#dbe6f1' : k === 0 ? '#ffffff' : '#f1f7fd';
        b.p(x + i, y + j - up, c);
      }
    }
  }
  /** 屋脊：一根长梁，两头翘起来，正中站一条鱼。 */
  function ridge(b, x, y, w, col, snow) {
    b.r(x, y, w, 6, col).r(x, y, w, 2, snow ? '#ffffff' : lit(col, 0.4)).r(x, y + 5, w, 1, dim(col, 0.4));
    for (let i = 8; i < w - 6; i += 10) b.r(x + i, y + 2, 1, 3, dim(col, 0.28));
    for (const s of [0, 1]) {
      const at = (dx, dy, ww, hh, c) => b.r(s ? x + w - dx - ww : x + dx, y + dy, ww, hh, c);
      at(-1, -3, 6, 9, col); at(-3, -6, 4, 5, col); at(-3, -6, 4, 1, snow ? '#ffffff' : lit(col, 0.45)); at(0, -3, 4, 1, lit(col, 0.3)); at(-3, -2, 1, 2, dim(col, 0.3));
    }
    const m = x + (w >> 1);
    b.r(m, y - 7, 1, 7, WOODD).r(m - 4, y - 11, 7, 4, GOLD).r(m - 5, y - 10, 1, 2, GOLD).r(m + 3, y - 11, 2, 1, GOLD).r(m + 3, y - 8, 2, 1, GOLD).r(m - 3, y - 11, 5, 1, '#fff0b0').p(m - 3, y - 10, PAL.line);
  }
  /** 老虎窗：坡上探出来的一扇小窗。 */
  function dormer(b, x, y, k, snow) {
    b.r(x + 4, y + 8, 16, 13, k.wall).r(x + 4, y + 8, 2, 13, k.post).r(x + 18, y + 8, 2, 13, k.post).r(x + 4, y + 9, 16, 2, dim(k.wall, 0.35));
    b.put(pane(8, 8, false), x + 7, y + 11);
    for (let i = 0; i < 9; i++) { const half = 3 + i * 1.15; b.r(Math.round(x + 12 - half), y + i, Math.round(half * 2), 1, snow && i < 7 ? (i % 3 === 2 ? '#dbe6f1' : '#f6fafe') : i % 3 === 2 ? dim(k.roof, 0.3) : i % 3 === 0 ? lit(k.roof, 0.26) : k.roof); }
    b.r(x + 10, y - 1, 4, 2, k.ridge);
  }
  function chimney(b, x, y, h, snow) {
    bricks(b, x, y, 11, h, dim(PAL.brick, 0.1), dim(PAL.brick, 0.42));
    b.r(x - 1, y - 2, 13, 3, snow ? '#ffffff' : '#cfc6ba').r(x - 1, y, 13, 1, '#9a9088').r(x + 2, y - 2, 7, 1, '#4a4048');
  }

  // ---------- 墙、窗、门 ----------

  /** 花格窗。on 是里头点着灯。 */
  const pane = (w, h, on) => memo(`pane:${w}:${h}:${on ? 1 : 0}`, () => {
    const b = Px.brush(w + 2, h + 2), a = on ? '#ffe08a' : '#a9bcc4', hi = on ? '#fff3c4' : '#cfdde0', bar = on ? '#a8642f' : '#6a4a38';
    b.r(0, 0, w + 2, h + 2, WOODD).r(1, 1, w, h, a).r(1, 1, w, Math.max(2, h >> 2), hi);
    for (let x = 5; x < w; x += 5) b.r(x, 1, 1, h, bar);
    b.r(1, 1 + (h >> 1), w, 1, bar);
    if (w > 16) b.r(1 + (w >> 1) - 3, 1 + (h >> 1) - 2, 6, 5, bar).r(1 + (w >> 1) - 2, 1 + (h >> 1) - 1, 4, 3, hi);
    return b.c;
  });
  Ho.pane = pane;
  /** 每扇窗在哪（世界像素）。一楼四扇，二楼对着三间南房：ROOMS 的第 2、4、3 间。 */
  Ho.WINDOWS = {
    one: [[19, 26], [59, 26], [151, 26], [191, 26]].map(([x, w]) => ({ x: X0 + x - 1, y: 311, w, h: 14 })),
    two: [[2, 33, 26], [4, 101, 34], [3, 177, 26]].map(([room, x, w]) => ({ room, x: X0 + x - 1, y: 267, w, h: 13 })),
  };
  /** 北边两间的窗开在屋顶上：两扇老虎窗。 */
  const DORMER = [44, W - 68];
  Ho.windowOf = (room) => Ho.WINDOWS.two.find((w) => w.room === room) || { room, x: X0 + DORMER[room] + 6, y: 226, w: 8, h: 8 };
  const DOOR = { x: MID - 16, w: 32, h: 28 };

  function wall(b, y, h, k, stage, ground) {
    if (stage === 'B') planksV(b, 8, y, W - 16, h, k.wall, k.seam, 4);
    else {
      b.r(8, y, W - 16, h, k.wall);
      for (let i = 0; i < 34; i++) b.r(12 + Math.floor(G.hash2(i, y) * (W - 28)), y + 3 + Math.floor(G.hash2(y, i) * (h - 6)), 2, 1, k.seam);
      if (ground) bricks(b, 8, y + h - 9, W - 16, 9, '#b9afa4', '#8f857c');
    }
    b.r(8, y, W - 16, 4, dim(k.wall, 0.42)).r(8, y + 4, W - 16, 1, dim(k.wall, 0.22));         // 屋檐投下的影子
    if (ground) b.r(8, y + h - 2, W - 16, 2, dim(k.wall, 0.45));
  }
  const post = (b, x, y, h, k) => b.r(x, y, 5, h, k.post).r(x, y, 1, h, lit(k.post, 0.3)).r(x + 4, y, 1, h, dim(k.post, 0.35));
  /** 檐下挂的灯笼。 */
  function lamp(b, x, y) {
    b.r(x + 4, y, 1, 3, WOODD).r(x + 2, y + 3, 5, 1, GOLD).ell(x + 4.5, y + 7.5, 4.6, 3.8, '#e2483a').r(x + 3, y + 5, 3, 5, '#ff9a4a').r(x + 4, y + 6, 1, 3, '#ffe08a').r(x + 2, y + 11, 5, 1, GOLD).r(x + 4, y + 12, 1, 3, GOLD);
  }
  function door(b, k) {
    const { x, w, h } = DOOR, y = b.h - h;
    b.r(x, y, w, h, '#4a2c22').r(x, y + 12, w, h - 12, '#6b4028').r(x + 3, y + 14, w - 6, h - 14, '#9a6438').r(x + 7, y + 17, w - 14, h - 17, '#cc9c62').r(x + 11, y + 21, w - 22, h - 21, '#ecc48a');      // 里头透出来的光
    for (let i = 0; i < 4; i++) {                                                                // 门帘
      const cx = x + i * 8, len = i === 0 || i === 3 ? 15 : 12;
      b.r(cx, y, 8, len, k.cloth).r(cx, y, 1, len, lit(k.cloth, 0.25)).r(cx + 7, y, 1, len, dim(k.cloth, 0.35)).r(cx, y + len - 1, 8, 1, dim(k.cloth, 0.3));
    }
    b.r(x + 9, y + 5, 10, 4, '#fff8e8').r(x + 8, y + 6, 1, 2, '#fff8e8').r(x + 19, y + 6, 1, 2, '#fff8e8').r(x + 20, y + 4, 2, 2, '#fff8e8').r(x + 20, y + 8, 2, 2, '#fff8e8').p(x + 10, y + 6, PAL.line);
    b.r(x - 1, y - 2, w + 2, 2, WOODD);
    post(b, x - 5, y - 2, h + 2, k); post(b, x + w, y - 2, h + 2, k);
    b.r(x - 2, b.h - 2, w + 4, 2, '#cfc6ba');
  }
  /** 门上的匾：一条鱼、一团火。 */
  function plaque(b, y) {
    b.r(MID - 24, y, 48, 14, GOLD).r(MID - 23, y + 1, 46, 12, '#4a2432').r(MID - 23, y + 1, 46, 1, '#6b3a48');
    b.ell(MID - 10, y + 7, 7, 3.4, '#ffe9a8').r(MID - 3, y + 6, 2, 3, '#ffe9a8').r(MID - 1, y + 4, 2, 2, '#ffe9a8').r(MID - 1, y + 9, 2, 2, '#ffe9a8').p(MID - 14, y + 6, '#4a2432').r(MID - 9, y + 5, 1, 4, '#d8a04a');
    b.ell(MID + 11.5, y + 8, 4, 3.8, '#ff8a2e').r(MID + 10, y + 3, 3, 3, '#ff8a2e').p(MID + 13, y + 2, '#ff8a2e').ell(MID + 11.5, y + 9, 2.4, 2.4, '#ffd65a').p(MID + 11, y + 6, '#ffd65a');
  }

  /** 整栋楼。floors 是几层；look 是季节（冬天屋顶积雪）。 */
  Ho.front = (stage, floors, look) => memo(`front:${stage}:${floors}:${look === 'snow' ? 1 : 0}`, () => {
    const k = LOOK[stage], snow = look === 'snow', H = BASE - TOPS[floors], b = Px.brush(W, H);
    const at = (y) => y - TOPS[floors], two = floors === 2;
    // 一楼的门脸
    wall(b, at(302), 34, k, stage, true);
    for (const x of [8, 50, 181, W - 13]) post(b, x, at(302), 34, k);
    for (const w of Ho.WINDOWS.one) b.put(pane(w.w, w.h, false), w.x - X0, at(w.y));
    door(b, k);
    const eave = two ? 304 : 306;
    if (two) {
      // 二楼的墙和栏杆
      wall(b, at(260), 32, k, stage, false);
      for (const x of [8, 76, 155, W - 13]) post(b, x, at(260), 32, k);
      for (const w of Ho.WINDOWS.two) b.put(pane(w.w, w.h, false), w.x - X0, at(w.y));
      b.r(8, at(283), W - 16, 2, k.post).r(8, at(283), W - 16, 1, lit(k.post, 0.35));
      for (let x = 10; x < W - 10; x += 6) b.r(x, at(285), 2, 6, k.post).r(x, at(285), 1, 6, lit(k.post, 0.2));
      slope(b, 0, at(290), W, 14, { col: k.roof, a: 5, b: 0, row: 5, curl: 3, snow, seed: 5 });
    }
    lamp(b, MID - 32, at(eave)); lamp(b, MID + 23, at(eave));
    // 大屋顶：前坡、后坡、屋脊
    const foot = two ? 264 : 306, h1 = two ? 74 : 92, y1 = foot - h1, back = TOPS[floors] + 12;
    slope(b, 2, at(back), W - 4, y1 - 5 - back, { col: dim(k.roof, 0.24), a: 0, b: 13, row: 4, snow, seed: 2 });
    chimney(b, 27, at(back - 6), two ? 30 : 38, snow);
    slope(b, 0, at(y1), W, h1, { col: k.roof, a: 13, b: 0, row: 6, curl: 4, snow, seed: 9 });
    ridge(b, 13, at(y1 - 6), W - 26, k.ridge, snow);
    for (const x of DORMER) dormer(b, x, at(y1 + (two ? 26 : 34)), k, snow);
    plaque(b, at(two ? 288 : 291));
    return out(b);
  });
  /** 门两边挂的灯笼在哪（世界像素），照亮用。 */
  Ho.LAMPS = [X0 + MID - 27, X0 + MID + 27].map((x) => ({ x, y: 313 }));
  /** 正在加盖：楼前搭着竹架子。 */
  Ho.scaffold = (floors) => memo('scaffold:' + floors, () => {
    const top = floors === 2 ? 262 : 300, h = BASE - top, b = Px.brush(W, h), BAM = '#c9b45a', LOW = '#97853c', HIB = '#e6d68a';
    for (const y of floors === 2 ? [8, 40] : [6]) b.r(2, y, W - 4, 3, WOODL).r(2, y, W - 4, 1, HI).r(2, y + 2, W - 4, 1, WOOD);
    for (const x of [5, 45, 88, 145, 188, W - 8]) { b.r(x, 0, 3, h, BAM).r(x, 0, 1, h, HIB).r(x + 2, 0, 1, h, LOW); for (let y = 9; y < h; y += 13) b.r(x, y, 3, 1, LOW); }
    b.line(48, h - 2, 88, 4, BAM).line(49, h - 2, 89, 4, LOW).line(188, h - 2, 148, 4, BAM).line(189, h - 2, 149, 4, LOW);
    return out(b);
  });
  Ho.scaffoldAt = (floors) => ({ x: X0 - 1, y: (floors === 2 ? 262 : 300) - 1 });
  /** 烟囱口在哪（世界像素），冒烟用。 */
  Ho.smoke = (floors) => ({ x: X0 + 32, y: TOPS[floors] + 3 });

  // ---------- 二楼：掀开屋顶往下看 ----------

  /** 二楼后墙两扇窗在哪（世界像素）；天黑以后窗外的样子。 */
  Ho.SKY = [302, 446];
  Ho.nightSky = () => memo('nightSky', () => {
    const b = Px.brush(20, 11);
    b.r(0, 0, 20, 11, '#2a3568').r(0, 0, 20, 4, '#222a58').r(0, 8, 20, 3, '#26433f').r(9, 0, 2, 11, WOODD);
    b.p(3, 2, '#fff6c8').p(6, 5, '#cdd8ff').p(13, 5, '#fff6c8').r(15, 1, 3, 3, '#fff0b0').p(15, 1, '#222a58').p(14, 6, '#cdd8ff');
    return b.c;
  });
  const RUGS = ['#7fa8c8', '#d08a9a', '#8fb878', '#d8b060', '#c8604e'];
  Ho.upper = (stage, n, look) => memo(`upper:${stage}:${n}:${look === 'snow' ? 1 : 0}`, () => {
    const k = LOOK[stage], b = Px.brush(W, BASE - UP), fw = PAL.floorWood;
    const r = (x, y, w, h, col) => b.r(x - X0, y - UP, w, h, col);
    const veil = (x, y, w, h, a) => r(x, y, w, h, `rgba(58,36,52,${a})`);
    const f = Ho.front(stage, 2, look);                                                    // 底下露出一楼的门脸和腰檐
    b.g.drawImage(f, 1, f.height - 49, W, 48, 0, BASE - UP - 48, W, 48);
    // 地板
    for (let row = 0; row < 16; row++) for (let x = 286, i = 0; x < 482; i++) {
      const y = 160 + row * 8, w = Math.min(482 - x, i ? 31 : 9 + (row * 13) % 23), base = mix(fw[0], fw[1], G.hash2(row * 5 + 3, i * 7 + 1) * 0.7);
      r(x, y, w, 8, base); r(x, y, w, 1, lit(base, 0.22)); r(x, y + 7, w, 1, fw[2]); r(x + w - 1, y, 1, 8, fw[2]);
      x += w;
    }
    // 走廊里的长地毯
    r(290, 211, 188, 26, '#a8423a'); r(290, 211, 188, 1, '#c8604e'); r(292, 213, 184, 22, '#c8553d'); r(294, 215, 180, 18, '#a8423a');
    for (let x = 298; x < 472; x += 12) { r(x, 223, 4, 2, GOLD); r(x + 1, 222, 2, 4, GOLD); }
    // 每一间：小地毯；还没开的堆着箱子、蒙着布
    G.Inn.ROOMS.forEach((q, i) => {
      const x = q.x * TILE, y = q.y * TILE - G.Inn.LIFT, w = q.w * TILE;
      if (i < n) { const [ax, ay] = q.at, cx = ax * TILE - (w > 60 ? 8 : 0); r(cx - 1, ay * TILE - 32 + 1, w > 60 ? 34 : 18, 13, dim(RUGS[i], 0.2)); r(cx, ay * TILE - 32 + 2, w > 60 ? 32 : 16, 11, RUGS[i]); r(cx + 2, ay * TILE - 32 + 4, w > 60 ? 28 : 12, 7, lit(RUGS[i], 0.25)); return; }
      veil(x - 2, y, w + 4, 32, 0.34);
      for (const [dx, dy, s] of [[4, 6, 14], [20, 10, 12], [8, 18, 11]]) { r(x + dx, y + dy, s, s - 2, '#a8804f'); r(x + dx, y + dy, s, 2, '#c9a066'); r(x + dx, y + dy + s - 3, s, 1, '#6b4a30'); r(x + dx + (s >> 1) - 1, y + dy, 2, s - 2, '#8a6640'); }
      r(x + 34, y + 8, 11, 18, '#d8d0c4'); r(x + 34, y + 8, 11, 2, '#efe8dc'); r(x + 38, y + 10, 1, 16, '#b8aea2');
    });
    // 后墙：窗外看得见天
    r(286, 128, 196, 32, k.in); r(286, 128, 196, 3, WOOD); r(286, 131, 196, 2, dim(k.in, 0.35)); r(286, 149, 196, 11, stage === 'B' ? '#9a6a3c' : '#c08a54'); r(286, 148, 196, 2, WOODL); r(286, 158, 196, 2, WOODD);
    for (let x = 290; x < 482; x += 7) r(x, 150, 1, 8, stage === 'B' ? '#83582f' : '#a0703f');
    for (const x of Ho.SKY) {
      r(x - 2, 133, 24, 15, WOODD); r(x, 135, 20, 11, '#8fd0ee'); r(x, 135, 20, 3, '#c8ecf6'); r(x, 142, 20, 4, look === 'snow' ? '#eef4fa' : look === 'autumn' ? '#d0a040' : '#6cae5a'); r(x + 9, 135, 2, 11, WOODD); r(x - 3, 147, 26, 2, HI);
      r(x - 2, 133, 4, 14, '#d8604a'); r(x + 18, 133, 4, 14, '#d8604a'); r(x - 2, 133, 1, 14, '#f08a6a'); r(x + 18, 133, 1, 14, '#f08a6a');
    }
    veil(286, 160, 196, 3, 0.2);
    // 横着的隔墙：北房朝走廊的一面、南房靠走廊的一面；门洞空着
    const cap = (x, y, w, h) => { r(x, y, w, h, '#7d5238'); r(x, y, w, 1, '#a8764c'); r(x, y, 1, h, '#a8764c'); r(x + w - 1, y, 1, h, '#5a3520'); };
    const across = (x, w, y) => {
      r(x, y, w, 16, k.in); r(x, y + 9, w, 7, stage === 'B' ? '#9a6a3c' : '#c08a54'); r(x, y + 8, w, 1, WOODL); r(x, y + 14, w, 2, WOODD);
      cap(x, y - 5, w, 6); veil(x, y + 16, w, 3, 0.18);
    };
    const doorway = (tx, y, i) => {
      const x = tx * TILE;
      if (i < n) { r(x, y - 5, 2, 21, WOODD); r(x + 14, y - 5, 2, 21, WOODD); r(x + 2, y - 5, 12, 21, lit(RUGS[i], 0.12)); r(x + 2, y - 5, 12, 1, dim(RUGS[i], 0.3)); r(x + 2, y + 13, 12, 3, HI); return; }
      across(x, 16, y);
      r(x + 1, y - 3, 14, 19, WOODD); r(x + 2, y - 2, 12, 17, '#8a6640'); r(x + 2, y - 2, 1, 17, '#a8804f');      // 关着，钉了两根木条
      b.line(x + 1 - X0, y + 2 - UP, x + 14 - X0, y + 11 - UP, '#d7a468').line(x + 1 - X0, y + 3 - UP, x + 14 - X0, y + 12 - UP, WOODD).line(x + 14 - X0, y + 2 - UP, x + 1 - X0, y + 11 - UP, '#d7a468').line(x + 14 - X0, y + 3 - UP, x + 1 - X0, y + 12 - UP, WOODD);
    };
    across(286, 18, 192); doorway(19, 192, 0); across(320, 32, 192);
    across(416, 32, 192); doorway(28, 192, 1); across(464, 18, 192);
    across(286, 18, 240); doorway(19, 240, 2); across(320, 64, 240); doorway(24, 240, 4); across(400, 48, 240); doorway(28, 240, 3); across(464, 18, 240);
    // 竖着的隔墙，只看得到墙头
    for (const [x, y, h] of [[340, 160, 32], [420, 160, 32], [340, 254, 32], [420, 254, 32]]) { cap(x, y - 2, 8, h); veil(x + 8, y, 2, h - 2, 0.18); }
    // 门牌
    for (const [i, x, y] of [[0, 324, 195], [1, 440, 195], [2, 324, 243], [4, 404, 243], [3, 440, 243]]) if (i < n) { r(x, y, 5, 7, WOODD); r(x + 1, y + 1, 3, 5, RUGS[i]); r(x + 2, y + 2, 1, 1, '#fff8e8'); }
    // 楼梯口：一级一级往下，越往下越暗
    r(366, 160, 36, 32, WOODD);
    for (let i = 0; i < 7; i++) { const c = mix('#3a2434', '#d0a066', i / 6); r(369, 160 + i * 4 + (i ? 1 : 0), 30, 5, c); r(369, 160 + i * 4 + (i ? 1 : 0), 30, 1, lit(c, 0.25)); r(369, 164 + i * 4, 30, 1, dim(c, 0.35)); }
    for (const x of [365, 399]) { r(x, 154, 4, 39, '#7d5238'); r(x, 154, 1, 39, '#a8764c'); r(x - 1, 152, 6, 3, HI); r(x - 1, 189, 6, 5, WOOD); r(x - 1, 188, 6, 2, HI); }
    // 柜台：账本、一排钥匙；另一边一盆绿萝
    r(404, 170, 14, 18, WOOD); r(403, 167, 16, 5, WOODL); r(403, 167, 16, 1, HI); r(404, 186, 14, 2, WOODD); r(405, 165, 9, 5, '#fff8e8'); r(409, 165, 1, 5, '#c9b9a0'); r(415, 163, 2, 5, '#e2483a');
    r(406, 137, 10, 8, WOODD); for (let i = 0; i < 6; i++) r(407 + (i % 3) * 3, 138 + (i > 2 ? 4 : 0), 1, 2, GOLD);
    r(352, 176, 10, 12, '#c56a4a'); r(351, 175, 12, 3, '#e08a68'); b.ell(357 - X0, 167 - UP, 8, 8, '#4f9a45').ell(354 - X0, 164 - UP, 4, 4, '#7cc75e').ell(361 - X0, 169 - UP, 4, 4, '#3f8544').p(352 - X0, 171 - UP, '#7cc75e').p(362 - X0, 162 - UP, '#7cc75e');
    // 外墙的墙头
    cap(274, 123, 12, 166); cap(482, 123, 12, 166); cap(274, 123, 220, 6); cap(274, 283, 220, 7);
    r(286, 129, 1, 154, '#5a3520'); r(481, 129, 1, 154, '#5a3520');
    return out(b);
  });

  // ---------- 家具 ----------

  /** 床。st：made 铺好了 | mess 没收拾 | in 有人睡着（look 是谁）。 */
  Ho.bed = (i, st, look) => memo(`bed:${i}:${st}:${look ? look.id || look.shirt + '.' + look.hair + '.' + look.style + '.' + look.skin : ''}`, () => {
    const b = Px.brush(14, 30), q = RUGS[i];
    b.r(0, 0, 14, 5, WOOD).r(0, 0, 14, 1, HI).r(0, 4, 14, 1, WOODD).r(0, 0, 2, 7, WOODD).r(12, 0, 2, 7, WOODD);
    b.r(1, 5, 12, 23, '#fff8e8');
    if (st === 'mess') {
      b.r(3, 7, 7, 4, '#ffffff').r(3, 10, 7, 1, '#d6cfc4').r(2, 16, 6, 11, q).r(6, 13, 6, 9, q).r(6, 13, 6, 1, lit(q, 0.35)).r(2, 16, 4, 1, lit(q, 0.35)).r(8, 21, 4, 1, dim(q, 0.3)).r(3, 20, 1, 6, dim(q, 0.25)).r(10, 24, 2, 3, '#e6dfd2');
    } else {
      b.r(2, 6, 10, 5, '#ffffff').r(2, 10, 10, 1, '#d6cfc4');
      if (st === 'in' && look) b.g.drawImage(G.Room.head(look), 0, 0, 16, 13, -1, 0, 16, 13);      // 枕着枕头，闭着眼
      b.r(1, 13, 12, 15, q).r(1, 13, 12, 2, '#fff8e8').r(1, 15, 12, 1, dim(q, 0.2)).r(1, 21, 12, 1, lit(q, 0.4)).r(1, 25, 12, 1, lit(q, 0.4)).r(1, 15, 1, 13, lit(q, 0.25)).r(12, 15, 1, 13, dim(q, 0.3));
      if (st === 'in') b.ell(7, 20, 4.4, 4, lit(q, 0.16));
    }
    b.r(0, 27, 14, 3, WOOD).r(0, 27, 14, 1, HI).r(0, 29, 14, 1, WOODD);
    return out(b);
  });
  /** 小桌：茶壶和一盏灯。on 是灯点着。 */
  Ho.table = (on) => memo('table:' + (on ? 1 : 0), () => {
    const b = Px.brush(13, 17);
    b.r(1, 10, 2, 7, WOODD).r(10, 10, 2, 7, WOODD).r(0, 7, 13, 4, WOODL).r(0, 7, 13, 1, HI).r(0, 10, 13, 1, WOODD);
    b.r(2, 2, 4, 5, on ? '#ffe9a0' : '#e8dcc0').r(2, 1, 4, 1, WOODD).r(2, 7, 4, 1, WOODD).p(3, 4, on ? '#fff6c8' : '#cfc0a0');
    b.r(8, 5, 4, 3, '#5a86c8').r(8, 4, 3, 1, '#7fa8e0').p(12, 5, '#5a86c8').p(7, 6, '#5a86c8');
    return out(b);
  });
  /** 一楼后墙的楼梯，占两格宽。 */
  Ho.stairs = (stage) => memo('stairs:' + stage, () => {
    const b = Px.brush(32, 47), k = LOOK[stage] || LOOK.B, step = stage === 'C' ? '#c2885a' : '#cc9c62';
    b.r(3, 0, 26, 12, '#3a2434').r(5, 2, 22, 9, '#6b4028').r(8, 5, 16, 6, '#a8703f').r(11, 8, 10, 3, '#ffd98a');       // 楼上透下来的光
    for (let i = 0; i < 9; i++) { const y = 10 + i * 4, c = mix(dim(step, 0.3), lit(step, 0.18), i / 8); b.r(3, y, 26, 4, c).r(3, y, 26, 1, lit(c, 0.35)).r(3, y + 3, 26, 1, dim(c, 0.4)); }
    b.r(9, 10, 14, 36, k.cloth); for (let i = 0; i < 9; i++) b.r(9, 10 + i * 4, 14, 1, lit(k.cloth, 0.25)).r(9, 13 + i * 4, 14, 1, dim(k.cloth, 0.35)); b.r(9, 10, 1, 36, GOLD).r(22, 10, 1, 36, GOLD);
    for (const x of [0, 29]) b.r(x, 4, 3, 43, k.post).r(x, 4, 1, 43, lit(k.post, 0.35)).r(x, 1, 3, 4, HI).r(x, 41, 3, 6, dim(k.post, 0.2));
    return out(b);
  });

  /** 建造面板里的小图：一间客房，房多了床也多。 */
  Ho.sign = (lv) => memo('sign:' + lv, () => {
    const w = 50, b = Px.brush(w, 46), k = LOOK[lv > 2 ? 'C' : 'B'];
    slope(b, 0, 2, w, 15, { col: k.roof, a: 7, b: 0, row: 5, curl: 3, seed: 5 });
    b.r(6, 0, w - 12, 4, k.ridge).r(6, 0, w - 12, 1, lit(k.ridge, 0.4));
    b.r(3, 17, w - 6, 29, k.in).r(3, 17, w - 6, 3, dim(k.in, 0.35)).r(3, 40, w - 6, 6, PAL.floorWood[1]).r(3, 40, w - 6, 1, WOODL);
    b.put(pane(12, 9, true), 18, 21);
    const beds = lv >= 4 ? [6, 31] : [6];
    beds.forEach((x, i) => b.r(x, 31, 13, 3, '#fff8e8').r(x, 34, 13, 7, RUGS[(lv + i * 2) % 5]).r(x, 34, 13, 1, lit(RUGS[(lv + i * 2) % 5], 0.35)).r(x, 41, 13, 2, WOOD).r(x, 29, 2, 15, WOODD).r(x + 12, 32, 1, 12, WOODD));
    if (lv < 4) b.put(Ho.table(true), 32, 26);
    b.r(3, 17, 3, 29, k.post).r(w - 6, 17, 3, 29, k.post).r(3, 17, 1, 29, lit(k.post, 0.3));
    return out(b);
  });

  /** 图鉴用。 */
  Ho.gallery = () => {
    const list = [];
    for (const st of ['B', 'C']) for (const f of [1, 2]) list.push([`${st === 'B' ? '木楼' : '青瓦楼'}${f} 层`, Ho.front(st, f, '')]);
    list.push(['青瓦楼 冬', Ho.front('C', 2, 'snow')], ['二楼 2 间', Ho.upper('B', 2, '')], ['二楼 5 间', Ho.upper('C', 5, '')], ['楼梯 木', Ho.stairs('B')], ['楼梯 砖', Ho.stairs('C')]);
    for (const st of ['made', 'mess', 'in']) list.push(['床 ' + st, Ho.bed(st === 'made' ? 0 : st === 'mess' ? 1 : 2, st, S.look(7))]);
    list.push(['桌 灭', Ho.table(false)], ['桌 亮', Ho.table(true)], ['竹架子', Ho.scaffold(2)]);
    for (const lv of [1, 3, 5]) list.push(['客栈' + lv, Ho.sign(lv)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
