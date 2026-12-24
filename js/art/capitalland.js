// 京城的地面和满城的屋顶：西山、宫墙、一排排人家、石板路、河和桥、城墙；夜里一扇扇亮起来的窗，满街的灯笼，广场上的鸽子。
// 摆在地上的东西在 art/capital.js。规则和地图在 places/capital.js。都只画窗里的那一块，见 pixel.js 的 Px.window。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, A = G.TownArt, K = A.kit, H = G.RideArt.kit, me = A.of('capital'), { hash2 } = G, { lit, dim } = C;
  const { flying, gable, post, beam, bracket, lamp, lattice, bricks, tower, shade, GILT, GREY, JADE, SNOW, RED, BRICK } = me.parts;
  const memo = Px.memo(), WOOD = '#a9713f', WOODL = '#d7a468', GOLD = '#ffd65a', INK = '#3a2c34', WIDE = 1280;
  const each = (list, fn) => list.forEach((q) => fn(...q)), times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); }, pick = (list, a, b) => list[Math.floor(hash2(a, b) * list.length)];
  const plant = (kind, v, look) => me.sprites[kind]({ v }, 0, { look });      // 一棵树

  // ---------- 天边 ----------
  const HILL = { spring: ['#a9bccb', '#8fb09a'], summer: ['#a2bac8', '#7da48c'], autumn: ['#b4adbd', '#bf8262'], snow: ['#c4d2e0', '#e6eef6'] };      // 西山：秋天是红的，冬天是白的
  /** 白塔。 */
  const stupa = () => memo('stupa', () => { const b = Px.brush(26, 44); b.r(3, 36, 20, 8, '#dfe3ea').r(5, 33, 16, 3, '#c4ccd8').ell(13, 27, 9, 7.4, '#f4f6fa').ell(16, 28, 6, 6, '#d5dce6').r(10, 17, 6, 4, '#c4ccd8'); times(7, (i) => b.r(12 - ((7 - i) >> 2), 16 - i * 2, 3 + ((7 - i) >> 2) * 2 - 1, 2, i % 2 ? '#e6eaf0' : '#b8c0ce')); return b.r(8, 2, 10, 1, GILT[2]).r(12, 0, 2, 2, GILT[1]).c; });
  function horizon(b, W, look) {
    const [far, near] = HILL[look], q = Math.PI / 272;
    K.sky(b, W, 64, look === 'snow' ? ['#9db8cc', '#bdd0dc', '#dbe4e8', '#efe9df'] : ['#84adc8', '#a6c6d5', '#cbdcdf', '#efe8d4']);
    each([[60, 13, 12], [150, 24, 9], [330, 10, 14], [470, 22, 10]], (x, y, r) => K.again(W, (X) => K.puff(b, X + x, y, r, '#f4f4ee', '#d8e2e6')));
    K.again(W, (X) => times(544, (x) => {
      const a = Math.round(17 + 8 * Math.sin(x * q * 2 + 1) + 4 * Math.sin(x * q * 7) + 2 * Math.sin(x * q * 19)), c = Math.round(9 + 6 * Math.sin(x * q * 3 + 4) + 2 * Math.sin(x * q * 13));
      b.r(X + x, 56 - a, 1, a, far).r(X + x, 56 - c, 1, c + 10, near).p(X + x, 56 - c, lit(near, 0.2));
    }));
    K.again(W, (X) => { b.put(stupa(), X + 236, 18).put(stupa(), X + 96, 26); });
    // 远处的屋脊，一层比一层清楚
    each([[56, '#8d9db0', '#a3b1c0'], [63, '#7a889e', '#93a1b4']], (y, wall, roof) => times(W / 15, (i) => { const x = i * 15 + hash2(i, y) * 8, w = 13 + hash2(y, i) * 12, h = 3 + hash2(i, y + 1) * 4; b.r(x, y, w, 12, wall).r(x - 1, y - h + 2, w + 2, h, roof).r(x + 1, y - h, w - 2, 2, look === 'snow' ? '#f0f4f8' : lit(roof, 0.2)); }));
  }

  // ---------- 人家 ----------
  const OLD = ['#5c4f56', '#7d6c70', '#9b8a8a', '#c0b2ac'], SLATE = ['#3f4a5c', '#5a6880', '#76869e', '#a0aec2'];
  /** 一座人家，w 宽，底边对着街；low 是南北两条街当中那一排矮的。top 是屋顶上有什么：砌着烟囱，晒着辣椒，睡着一只猫。 */
  const house = (w, v, low, top, look) => memo(`house:${[w, v, low, top, look]}`, () => {
    const h = low ? 32 : 48 + (top % 3) * 4, r = low ? 20 : h - 18, b = Px.brush(w, h), wall = ['#dccdae', '#96604a', '', '#cbb491', '#8a4f44', ''][v], n = w >> 4, snow = look === 'snow';
    if (wall) b.r(2, r - 1, w - 4, h - r + 1, wall).r(2, h - 3, w - 4, 3, dim(wall, 0.25)); else bricks(b, 2, r - 1, w - 4, h - r + 1);
    b.r(2, r, w - 4, 2, 'rgba(50,30,50,.4)');
    times(n, (i) => { const x = i * 16 + 4; if (i === n >> 1) b.r(x, h - (low ? 9 : 13), 9, low ? 9 : 13, RED[v & 1]).r(x + 4, h - (low ? 9 : 13), 1, 13, RED[0]).p(x + 3, h - 5, GOLD); else b.r(x, r + 2, 9, low ? 5 : 8, RED[0]).r(x + 1, r + 3, 7, low ? 3 : 6, '#ffe2a0').r(x + 4, r + 3, 1, 6, '#b0604a'); });
    b.put(v === 4 && w > 40 && top > 5 ? flying(w, r - 3, 0.8, 3, JADE, snow) : gable(w, r, snow, [GREY, OLD, SLATE][(v + top) % 3]), 0, 0);
    if (top === 1) b.r(w - 15, 3, 7, 10, BRICK[1]).r(w - 15, 3, 2, 10, BRICK[3]).r(w - 16, 2, 9, 2, BRICK[0]);
    else if (top === 2 && !snow) b.r(9, 11, 17, 9, WOOD).r(10, 12, 15, 7, '#e8c884').ell(15, 15, 4, 2, '#d8432e').ell(21, 15.5, 3, 2, '#e8a83a');
    else if (top === 3 && w > 40 && !snow) b.ell(w - 14, 6, 5, 3, '#e8964a').ell(w - 19, 5, 2.6, 2.4, '#e8964a').p(w - 21, 2, '#e8964a').p(w - 18, 2, '#e8964a').line(w - 9, 6, w - 6, 9, '#c8762e').r(w - 16, 4, 1, 3, '#fff3dc');
    return b.c;
  });
  // 一排人家：[底边, 从哪儿, 到哪儿, 是不是矮的]，从远到近
  const ROWS = [
    [84, 0, 448], [84, 832, WIDE], [120, 0, 448], [116, 832, WIDE], [160, 0, 448], [148, 832, WIDE], [184, 832, 960], [200, 0, 448], [200, 1248, WIDE], [240, 0, 448], [240, 832, 880], [240, 1248, WIDE], [272, 320, 528], [272, 752, 880], [280, 0, 160], [280, 1248, WIDE], [304, 320, 528], [304, 752, 880],
    [316, 0, 160], [316, 1248, WIDE], [336, 320, 528], [352, 0, 160], [352, 1248, WIDE],
    [480, 0, 544, 1], [480, 752, 784, 1], [480, 960, WIDE, 1], [512, 0, 64], [512, 752, 784], [520, 960, WIDE], [544, 0, 64], [544, 752, 784], [552, 960, WIDE], [576, 0, 544, 1], [576, 752, 880, 1], [576, 960, WIDE, 1],
  ];
  /** 满城的房子，一座座排好：{ x, y 底边, w, v, low }。 */
  const homes = () => memo('homes', () => ROWS.flatMap(([y, x0, x1, low]) => { const list = []; for (let x = x0, w; x < x1; x += w) { w = pick([48, 64, 80], x, y); if (x1 - x - w < 32) w = x1 - x; if (w > 96) w = 48; list.push({ x, y, w, v: Math.floor(hash2(y, x) * 6), low: low || 0, top: Math.floor(hash2(x + 7, y) * 14) }); } return list; }));
  /** 夹在一排排房子当中的树：[中间在哪, 脚在哪]，后一排的房子挡住树根。 */
  const TREES = [[28, 84], [214, 84], [150, 120], [372, 120], [64, 160], [286, 160], [408, 200], [190, 200], [96, 240], [340, 240], [24, 280], [120, 316], [410, 272], [1010, 84], [1206, 84], [1090, 116], [1246, 116], [1150, 148], [980, 148], [864, 272], [770, 272], [1040, 480], [1200, 480], [1110, 520], [986, 520], [1236, 552], [1066, 552], [20, 512]];
  /** 夜里亮着的窗：[x, y, 宽, 高]，越靠后越晚亮。叫前头的房子、树、楼挡住了的不算。 */
  const FRONT = [[333, 204, 166, 336], [16, 268, 144, 352], [749, 270, 86, 352], [404, 14, 88, 118], [788, 14, 88, 118], [864, 24, 96, 118], [976, 112, 288, 200], [992, 224, 100, 280], [1150, 224, 100, 280]];
  const panes = () => memo('panes', () => {
    const hid = (x, y, foot) => FRONT.some(([l, t, w, d]) => d > foot && x > l && x < l + w && y > t) || TREES.some(([X, d]) => d >= foot && Math.abs(x - X) < 26 && y > d - 66 && y < d - 28) || homes().some((q) => q.y > foot && x > q.x && x < q.x + q.w && y > q.y - (q.low ? 32 : 48 + (q.top % 3) * 4));
    return homes().filter((q) => q.y < 570).flatMap(({ x, y, w, low }) => Array.from({ length: w >> 4 }, (_, i) => i).filter((i) => i !== w >> 5 && hash2(x + i, y) < 0.8 && !hid(x + i * 16 + 8, y - 12, y)).map((i) => [x + i * 16 + 5, y - (low ? 9 : 15), 7, low ? 3 : 6]))
      .concat(Array.from({ length: 170 }, (_, i) => [Math.floor(hash2(i, 3) * WIDE), 50 + Math.floor(hash2(i, 5) * 12), 2, 1 + (i % 2)]).filter(([x, y]) => (x < 420 || x > 860) && !hid(x, y, 0))).sort((a, b) => hash2(a[0], a[1]) - hash2(b[0], b[1]));
  });

  // ---------- 街 ----------
  const LAY = { '': ['#b4b8c2', '#a6aab6', '#989da9', '#7c818e'], snow: ['#eef2f7', '#e2e8f0', '#d3dbe6', '#a9b4c4'] };
  /** 石板：64 见方一块，错着缝。big 是御道，又大又白。 */
  const slabs = (look, big) => memo(`slabs:${look}:${big}`, () => {
    const b = Px.brush(64, 64), q = (LAY[look] || LAY['']).map((c) => (big ? lit(c, 0.42) : c)), h = big ? 16 : 8, w = big ? 32 : 16;
    for (let y = 0; y < 64; y += h) for (let x = -w; x < 64; x += w) { const X = x + ((y / h) % 2 ? w / 2 : 0), c = Math.floor(hash2((X + 64) % 64, y + w) * 3); b.r(X, y, w, h, q[c]).r(X, y, w, 1, lit(q[c], 0.3)).r(X, y + h - 1, w, 1, q[3]).r(X + w - 1, y, 1, h, q[3]); if (c === 2) b.p(X + 5, y + 3, q[3]).p(X + 6, y + 4, q[3]); }
    return b.c;
  });
  /** 方砖地，只画缝。 */
  const joints = () => memo('joints', () => { const b = Px.brush(64, 64); for (let y = 0; y < 64; y += 8) { b.r(0, y + 7, 64, 1, 'rgba(110,86,70,.2)'); for (let x = (y / 8) % 2 ? 8 : 0; x < 64; x += 16) b.r(x, y, 1, 7, 'rgba(110,86,70,.2)').r(x + 1, y, 1, 7, 'rgba(255,250,235,.14)'); } return b.c; });
  /** 拿一张 64 见方的铺满一块。 */
  function tiled(b, c, x, y, w, h) { b.g.save(); b.g.beginPath(); b.g.rect(x, y, w, h); b.g.clip(); for (let Y = y; Y < y + h; Y += 64) for (let X = x; X < x + w; X += 64) b.put(c, X, Y); b.g.restore(); }
  function road(b, look, x, y, w, h, big) { b.r(x - 2, y - 2, w + 4, h + 4, dim(LAY[look] ? LAY[look][3] : LAY[''][3], 0.1)); tiled(b, slabs(look, big), x, y, w, h); }
  /** 墙头：一道瓦檐，底下是砖。 */
  function coping(b, x, y, w, h, cols, body) { if (body) b.r(x, y, w, h, body).r(x, y + h - 3, w, 3, '#d8d4cc'); else bricks(b, x, y, w, h); b.r(x, y, w, 7, cols[1]).r(x, y, w, 1, cols[3]).r(x, y + 1, w, 1, cols[2]).r(x, y + 6, w, 1, cols[0]).r(x, y + 7, w, 2, 'rgba(40,20,40,.35)'); for (let i = Math.max(0, (b.x - x) & ~3); i < Math.min(w, b.x + b.w - x); i += 4) b.r(x + i, y + 2, 1, 5, cols[0]).r(x + i + 1, y + 2, 1, 4, cols[2]); }
  /** 半个拱，立在 y 上。 */
  const arch = (b, cx, y, rx, ry, col) => { for (let i = -rx; i < rx; i++) { const h = Math.round(ry * Math.sqrt(1 - ((i + 0.5) / rx) ** 2)); b.r(cx + i, y - h, 1, h, col); } };
  const water = (b, x, y, w, h) => { b.r(x, y, w, h, '#3f7f98'); times(w * h / 60, (i) => b.r(x + hash2(i, 5) * (w - 8), y + hash2(i, 6) * h, 4 + (i % 4), 1, i % 3 ? '#356d88' : '#6fb0bd')); };

  /** 宫墙：红墙黄瓦，里头一座大殿、两座偏殿，两头各一座角楼。 */
  function palace(b, snow) {
    const roof = snow ? SNOW : GILT;
    b.r(448, 66, 384, 46, '#6f7d90'); times(17, (i) => b.ell(456 + i * 23, 88 + (i % 3) * 5, 14, 13, snow ? '#c8d6e2' : '#48705a').ell(453 + i * 23, 84 + (i % 3) * 5, 9, 7, snow ? '#f4f8fc' : '#5f8a68'));
    each([[494], [786]], (x) => { b.r(x - 44, 84, 88, 24, RED[0]); times(5, (i) => post(b, x - 44 + i * 21, 84, 24)); beam(b, x - 46, 84, 92); b.put(flying(112, 26, 0.7, 6, GILT, snow), x - 56, 54); });
    tower(b, 640, 116, 226, snow, GILT);
    coping(b, 448, 104, 384, 40, roof, '#b04438'); b.r(448, 113, 384, 1, '#c85a48');
    times(24, (i) => { if (Math.abs(i - 11.5) > 2) b.r(452 + i * 16, 118, 7, 14, '#a23c34').r(453 + i * 16, 119, 5, 12, '#bb5044'); });
    b.r(596, 106, 88, 36, RED[1]); each([[596], [676]], (x) => post(b, x, 106, 36, 6)); beam(b, 594, 104, 92, 7); b.put(flying(108, 15, 0.8, 6, GILT, snow), 586, 85);
  }
  /** 城墙：女墙、走道、垛口、墙面；河打墙底下一个洞里过。 */
  const face = () => memo('face', () => { const b = Px.brush(96, 50); bricks(b, 0, 0, 96, 50); b.r(0, 46, 96, 4, BRICK[0]); times(9, (i) => b.r(hash2(i, 1) * 90, 5 + hash2(i, 2) * 38, 7, 3, i % 2 ? BRICK[2] : '#80828e')); return b.c; });
  function wall(b, x, w, snow) {
    b.r(x, 560, w, 16, BRICK[2]).r(x, 560, w, 2, snow ? '#ffffff' : BRICK[3]).r(x, 566, w, 1, BRICK[1]).r(x, 574, w, 2, BRICK[0]);
    tiled(b, slabs(snow ? 'snow' : '', 0), x, 576, w, 32);
    for (let X = x; X < x + w; X += 96) b.put(face(), X, 622);
    b.r(x, 608, w, 14, BRICK[1]); for (let X = x; X < x + w; X += 16) b.r(X, 604, 11, 17, BRICK[2]).r(X, 604, 11, 2, snow ? '#ffffff' : BRICK[3]).r(X + 10, 606, 1, 15, BRICK[0]).r(X + 4, 611, 3, 4, INK).r(X + 11, 612, 5, 9, dim(BRICK[1], 0.2)).r(X + 11, 612, 5, 1, BRICK[3]);
  }
  /** 石桥，铺在木板上头：桥面、两道栏杆，南边看得见三个洞。 */
  const bridge = (snow) => memo('bridge:' + snow, () => {
    const b = Px.brush(96, 112), S = ['#a8aab4', '#c6c8d0', '#e2e3e8', '#fafafa'];
    b.put(slabs(snow ? 'snow' : '', 1), 0, 14).put(slabs(snow ? 'snow' : '', 1), 64, 14).r(0, 14, 96, 2, S[1]);
    const rail = (y) => { b.r(0, y + 4, 96, 9, S[1]).r(0, y + 4, 96, 2, S[3]).r(0, y + 12, 96, 1, S[0]); times(9, (i) => b.r(4 + i * 11, y + 7, 6, 3, S[0])); times(7, (i) => b.r(i * 15 + 1, y + 1, 4, 13, S[2]).r(i * 15 + 4, y + 1, 1, 13, S[0]).ell(i * 15 + 3, y + 1, 2.4, 2.4, S[3]).p(i * 15 + 4, y + 2, S[0])); };
    rail(0); rail(77);
    b.r(4, 91, 88, 14, S[0]).r(4, 91, 88, 2, S[1]); each([[20, 8], [48, 13], [76, 8]], (x, r) => b.ell(x, 106, r + 2, r > 9 ? 13 : 10, S[2]).ell(x, 106, r, r > 9 ? 11 : 8, '#26485c').r(x - r, 104, r * 2, 2, '#3f7f98'));
    b.clear(0, 105, 96, 7).r(8, 105, 80, 2, 'rgba(20,40,60,.35)'); return b.c;
  });

  function land(b, W, Hh, map, look) {
    const snow = look === 'snow', walk = (x, y, w, h) => tiled(b, joints(), x, y, w, h);
    walk(0, 144, 880, 416); walk(960, 144, 320, 416);
    road(b, look, 0, 368, 880, 64); road(b, look, 960, 368, 320, 64); road(b, look, 592, 144, 112, 416, 1); road(b, look, 624, 560, 48, 112, 1); road(b, look, 608, 672, 80, 96);
    each([[590], [702]], (x) => { for (let y = 144; y < 560; y += 32) if (y < 352 || y > 432) b.r(x, y, 4, 32, '#8f94a2').r(x, y, 1, 32, '#dfe2e8'); });
    each([[1012, 80], [1148, 80]], (x, w) => b.r(x, 214, w, 20, FIELD[look][2]).r(x, 214, w, 19, FIELD[look][1])); times(30, (i) => b.r((i % 2 ? 1016 : 1152) + hash2(i, 31) * 70, 216 + hash2(i, 33) * 14, 3, 1, FIELD[look][i % 3 ? 0 : 3])); road(b, look, 1104, 192, 32, 176);
    palace(b, snow);
    // 河岸
    each([[208, 144], [448, 112], [672, 96]], (y, h) => { if (y > 640) water(b, 880, 720, 80, 48); each([[874], [956]], (x) => { b.r(x, y, 10, h, BRICK[2]).r(x, y, 1, h, BRICK[3]).r(x + 9, y, 1, h, BRICK[0]); for (let i = 0; i < h; i += 12) b.r(x, y + i, 10, 1, BRICK[1]); if (x < 900) b.r(x + 10, y, 4, h, 'rgba(24,50,76,.4)'); }); });
    bricks(b, 872, 184, 96, 26); b.r(872, 184, 96, 2, BRICK[3]); arch(b, 920, 210, 31, 20, BRICK[3]); arch(b, 920, 210, 28, 17, '#1e3a4e');
    /** 房子和树，底边在 y0 到 y1 当中的，从远到近。 */
    const rows = (y0, y1) => {
      for (const y of [...new Set(ROWS.map((q) => q[0]))]) {
        if (y < y0 || y >= y1 || y - 72 > b.y + b.h || y < b.y) continue;
        for (const q of homes()) if (q.y === y && q.x < b.x + b.w && q.x + q.w > b.x) { const c = house(q.w, q.v, q.low, q.top, look); b.put(c, q.x, y - c.height); }
        for (const [x, foot] of TREES) if (foot === y) { const c = plant('capitaltree', x & 1, look); b.put(c, x - 30, y - c.height); }
      }
    };
    rows(0, 118); tower(b, 912, 128, 96, snow, GREY); rows(118, 150); each([[448], [832]], (x) => { bricks(b, x - 26, 112, 52, 32); tower(b, x, 118, 88, snow, GILT); }); rows(150, 600);
    // 贡院、灶房院子的墙，河边一溜树
    coping(b, 976, 144, 288, 18, GREY); each([[992, 112], [1136, 128]], (x, w) => coping(b, x, 336, w, 16, snow ? SNOW : GREY)); each([[160, 64], [256, 64]], (x, w) => coping(b, x, 336, w, 16, snow ? SNOW : GREY));
    b.r(960, 162, 32, 160, FIELD[look][1]); b.r(984, 162, 8, 158, GREY[1]).r(984, 162, 2, 158, GREY[3]).r(990, 162, 2, 158, GREY[0]);
    each([[968, 214], [972, 262], [966, 312]], (x, y) => { const c = plant('capitalwillow', y & 1, look); b.put(c, x - 28, y - c.height); });
    b.r(512, 338, 16, 12, BRICK[1]).r(512, 338, 16, 2, BRICK[3]).ell(520, 335, 9, 6, snow ? '#e8eef4' : '#4f8f4a').ell(518, 333, 6, 4, snow ? '#ffffff' : '#7ab85c').p(515, 333, '#ff8a9a').p(522, 331, '#ff8a9a').p(520, 336, '#ff8a9a');      // 墙根一盆花
    each([[0, 560], [736, 144], [960, 320]], (x, w) => wall(b, x, w, snow)); each([[560, 64], [672, 64]], (x, w) => wall(b, x, w, snow));
    wall(b, 880, 80, snow); arch(b, 920, 672, 32, 36, BRICK[3]); arch(b, 920, 672, 29, 33, '#1e3a4e'); times(6, (i) => b.r(897 + i * 9, 644, 1, 28, '#4a5468')); b.r(891, 652, 58, 1, '#4a5468');
    b.r(0, 672, 608, 3, 'rgba(50,40,60,.25)').r(688, 672, 192, 3, 'rgba(50,40,60,.25)');
    each([[0], [WIDE - 6]], (x) => times(12, (i) => b.r(x, 354 + i * 8, 5, 6, WOOD).r(x, 354 + i * 8, 5, 1, WOODL)));      // 街两头的木栅
  }
  /** 城外：底下一溜树，东边一片林子，城墙根几畦菜。 */
  function rim(b, W, Hh, map, look) {
    if (b.y + b.h <= 640) return;
    const [lt, md, , line] = FIELD[look], snow = look === 'snow';
    each([[40, 8], [204, 6], [388, 8], [782, 5]], (x, n) => times(3, (k) => { const y = 684 + k * 10; b.r(x, y, n * 14, 7, snow ? '#d3dfea' : '#a07a54').r(x, y, n * 14, 1, snow ? '#ffffff' : '#c49a70').r(x, y + 6, n * 14, 1, snow ? '#b9c9d8' : '#7e5c40'); times(n * 2, (i) => b.r(x + 2 + i * 7, y - 1, 4, 3, md).r(x + 3 + i * 7, y - 2, 2, 2, lt).p(x + 2 + i * 7, y + 2, line)); }));
    each([[1010, 716], [1078, 706], [1150, 718], [1226, 708], [984, 742], [1046, 748], [1112, 740], [1184, 750], [1256, 744]], (x, y) => { const c = plant('capitaltree', y & 1, look); b.put(c, x - 30, y - c.height + 6); });
    times(W / 38 + 1, (i) => { const x = i * 38 + hash2(i, 3) * 14; if (Math.abs(x - 648) < 72 || Math.abs(x - 920) < 74) return; const c = plant(hash2(3, i) < 0.4 ? 'capitalwillow' : 'capitaltree', i & 1, look); b.put(c, x - c.width / 2, 724 + hash2(i, 4) * 10); });
  }

  // ---------- 会动的 ----------
  /** 街上横着拉的绳，挂一溜灯笼：[从, 到, 多高, 夜里才挂]。 */
  const ROPES = [[536, 756, 452], [536, 756, 506], [500, 780, 344], [60, 330, 470, 1], [300, 552, 474, 1], [16, 330, 356], [790, 1010, 356], [1010, 1270, 354]];
  const bulb = (on) => memo('bulb:' + on, () => { const b = Px.brush(11, 15); if (on) b.ell(5.5, 7, 4.4, 4.4, '#ff6a3a').ell(5.5, 7, 2.6, 4, '#ffcf72').r(4, 2, 3, 1, GOLD).r(4, 11, 3, 1, GOLD).r(5, 12, 1, 2, GOLD); else lamp(b, 5, -1, 4); return b.c; });
  const GLOW = Px.halo([[0, '255,150,70', 0.5], [1, '255,120,60', 0]]);
  function strings(wg, cam, time, on) {
    for (const [x0, x1, y, late] of ROPES) {
      if (!G.Render.onScreen(x0, y - 10, x1 - x0, 40)) continue;
      const n = Math.round((x1 - x0) / 27), at = (k) => y + Math.round(13 * Math.sin(k * Math.PI));
      if (!on) { wg.fillStyle = '#6a4a40'; for (let x = x0; x < x1; x += 2) wg.fillRect(x - cam.x, at((x - x0) / (x1 - x0)) - cam.y, 2, 1); }
      times(n - 1, (i) => { const k = (i + 1) / n, x = Math.round(x0 + (x1 - x0) * k + Math.sin(time * 1.5 + i * 0.9) * 1.2) - cam.x, Y = at(k) - cam.y; if (on) wg.drawImage(GLOW(15), x - 15, Y - 8); wg.drawImage(bulb(on), x - 5, Y); });
    }
  }
  /** 一群鸽子绕着广场转，影子跟着在地上掠过去。 */
  function over(wg, cam, time) {
    strings(wg, cam, time, 0);
    const { clock } = G.state;
    if (clock < 6 || clock > 18.4 || !G.Render.onScreen(480, 20, 330, 200)) return;
    times(17, (i) => {
      const a = time * 0.5 - i * 0.13 - hash2(i, 2) * 0.5, x = 640 + Math.cos(a) * (128 + 26 * hash2(i, 3)) - cam.x, y = 118 + Math.sin(a) * (34 + 16 * hash2(i, 4)) - 16 * hash2(i, 5) - cam.y, up = Math.floor(time * 7 + i * 1.7) % 3, d = Math.sin(a) > 0 ? -1 : 1, px = (dx, dy, w, h) => wg.fillRect(Math.round(x) + dx, Math.round(y) + dy, w, h);
      wg.fillStyle = 'rgba(50,40,60,.2)'; px(-2, 56, 5, 2);
      wg.fillStyle = i % 3 ? '#76829a' : '#ffffff'; px(-2, 0, 5, 2); px(d > 0 ? 3 : -3, -1, 1, 2); wg.fillStyle = i % 3 ? '#a9b4c8' : '#dfe6f0'; px(-1, [-3, -1, 1][up], 3, up === 1 ? 1 : 3);
    });
  }
  /** 天黑了，一扇一扇的窗亮起来；灯笼也亮了。 */
  function night(wg, cam, time, k) {
    const list = panes(), n = list.length * Math.min(1, k * 1.15);
    for (let i = 0; i < n; i++) { const [x, y, w, h] = list[i]; if (!G.Render.onScreen(x, y, w, h)) continue; wg.fillStyle = `rgba(255,${180 + (i % 5) * 12},96,${0.62 + 0.18 * Math.sin(time * 0.7 + i)})`; wg.fillRect(x - cam.x, y - cam.y, w, h); }
    wg.globalAlpha = k; strings(wg, cam, time, 1); wg.globalAlpha = 1;
    if (G.Render.onScreen(880, 448, 80, 110)) times(16, (i) => { const x = 892 + (i % 4) * 18 + Math.sin(time * 2 + i) * 2, y = 456 + ((i * 23 + time * 4) % 96); wg.fillStyle = `rgba(255,190,110,${(0.5 * k * (1 - (y - 456) / 110)).toFixed(2)})`; wg.fillRect(Math.round(x) - cam.x, Math.round(y) - cam.y, 7, 1); });      // 桥上的灯落在水里
  }

  // ---------- 路上、驿站里的小画 ----------
  /** 远远望见的城门，84 × 68；故事里也用。 */
  const far = (snow) => memo('far:' + snow, () => {
    const b = Px.brush(84, 68), row = (x, y, w, h, n) => { b.r(x, y, w, h, RED[0]).r(x, y, w, 2, '#3f9a80'); times(n, (i) => b.r(x + 4 + i * (w - 6) / n, y + 4, 5, h - 6, '#ffe2a0')); times(n + 1, (i) => b.r(x + i * (w - 2) / n, y, 2, h, RED[2])); };
    bricks(b, 0, 46, 84, 22); row(16, 31, 52, 13, 5); row(26, 16, 32, 9, 3);
    b.put(flying(68, 10, 0.74, 4, GILT, snow), 8, 20).put(flying(54, 14, 0.42, 5, GILT, snow), 15, 0);
    times(11, (i) => b.r(i * 8, 42, 5, 6, BRICK[2]).r(i * 8, 42, 5, 1, snow ? '#ffffff' : BRICK[3])); arch(b, 42, 68, 9, 16, BRICK[3]); arch(b, 42, 68, 8, 14, '#2e2632'); lamp(b, 30, 52, 2); lamp(b, 53, 52, 2);
    return Px.out(b);
  });
  const FIELD = { spring: ['#a8cc74', '#8fba5e', '#78a24c', '#5c8240'], summer: ['#8cc25c', '#72ad4a', '#5a943e', '#437634'], autumn: ['#dcc878', '#ccb562', '#b39c50', '#8c7840'], snow: ['#fbfdff', '#edf3f8', '#d9e4ee', '#b3c4d4'] };
  const out = (look) => [{ at: [0, 42, 80, 6], grass: FIELD[look], tuft: dim(FIELD[look][3], 0.1), flowers: look === 'spring' ? ['#ffffff', '#ffd65a', '#f29aa6', '#c8b4f0'] : FIELD[look], more: 0.8 }];
  A.add('capital', {
    parts: Object.assign(me.parts, { far, slabs, panes }),
    cards: { gate: (b, s) => { const q = A.look('capital', s), S = G.Sprites; K.sky(b, 116, 66, ['#84adc8', '#a6c6d5', '#f2e6cc']); b.r(0, 60, 116, 16, FIELD[q][1]); road(b, q, 42, 60, 32, 20); return b.put(far(q === 'snow'), 15, -3).put(plant('capitaltree', 0, q), -26, -4).put(plant('capitaltree', 0, q), 84, -4).put(S.char(S.her(s)).up[0], 43, 50).put(S.char(S.ZHOU).up[0], 57, 50).c; } },
    seasons: true, song: 'capitalstreet',
    sounds: { capitalstreet: (_, k) => { k.run([587, 659, 784, 880, 784, 1175], 'triangle', 0.12, 0.34, 0.1); k.tone('sine', 196, 188, 1.3, 0.12, 0.1); each([[0], [0.36], [0.54]], (d) => k.noise(0.06, 0.16, 240, 1.1, d)); } },
    ground: {
      grass: ['#dbcfb6', '#cfc2a8', '#c0b296', '#a49478'], tuft: '#b3a488', flowers: ['#e6dcc6', '#e6dcc6', '#b3a488', '#e6dcc6'], more: 0.9,
      dirt: ['#b8bcc6', '#a9adb9', '#9a9fab', '#7c818e'], pebble: '#8b909c', shallow: ['#8cccd0', '#5fa8b6', '#4b8fa2'], deep: ['#437f98', '#376d88', '#2c5a74'], foam: '#d8ecec',
      looks: { ...Object.fromEntries(Object.keys(FIELD).map((k) => [k, { parts: out(k) }])), snow: { parts: out('snow'), grass: ['#f7f4ee', '#ece8e2', '#dcd8d2', '#b9b4b0'], tuft: '#cfcac4', flowers: ['#ffffff'], dirt: ['#eef2f7', '#e2e8f0', '#d3dbe6', '#a9b4c4'], pebble: '#bcc6d4' } },
    },
    horizon, land, rim, over, night, under: (wg, cam) => { if (G.Render.onScreen(872, 352, 96, 112)) wg.drawImage(bridge(A.look('capital') === 'snow'), 872 - cam.x, 354 - cam.y); },
    ride: {
      sky: (b, hz, look) => K.sky(b, b.w, hz + 2, look === 'snow' ? ['#9db8cc', '#bdd0dc', '#efe9df'] : ['#84adc8', '#a6c6d5', '#cbdcdf', '#f2e6cc']),
      far: (b, hz, look) => { H.hills(b, hz + 2, 22, HILL[look][0], 1, hz + 12); H.hills(b, hz + 8, 9, HILL[look][1], 3.4, hz + 16); times(15, (i) => b.r(i * 16, hz + 2, 11, 5, BRICK[2])); b.r(0, hz + 6, b.w, 12, BRICK[1]).r(0, hz + 6, b.w, 1, BRICK[3]); H.plant(b, far(look === 'snow'), 150, hz + 14); },
      near: (b, hz, gy, look) => {
        H.hills(b, hz + 15, 4, FIELD[look][1], 2, b.h, FIELD[look][0]); each([[44, 0, 5], [212, 1, 3]], (x, v, d) => H.plant(b, plant(v ? 'capitalwillow' : 'capitaltree', v, look), x, gy - 5 - d)); times(9, (i) => H.plant(b, Px.brush(9, 12).r(1, 0, 6, 12, BRICK[2]).r(1, 0, 6, 1, BRICK[3]).r(6, 1, 1, 11, BRICK[0]).c, 70 + i * 14, gy - 2));
        b.r(0, gy - 3, b.w, b.h, FIELD[look][0]); times(60, (i) => b.r(hash2(i, 61) * b.w, gy + 18 + (i % 6) * 5, 5, 1, FIELD[look][2])); H.road(b, gy + 1, '#c4b79e', '#e8dcc2', '#9f9078');
      },
      dust: '226,212,184',
    },
    card: (look) => ({ from: 176, sky: look === 'snow' ? '#9db8cc' : '#84adc8', under: '#93a1b4', ground: LAY[look] ? LAY.snow[0] : '#c6bba4', put: (at) => { at(plant('capitaltree', 0, look), 18, 84); at(far(look === 'snow'), 90, 84); at(me.sprites.capitalsnack({ id: 1 }, 0), 154, 86); } }),
    smoke: [[250, 226, 34], [338, 252, 26], [343, 392, 20], [92, 112, 20], [1100, 90, 22], [1150, 466, 22]],
    gallery: () => [['远处的城门', far(false)], ['白塔', stupa()], ['石桥', bridge(false)], ...[0, 1, 2, 3, 4, 5].map((v) => ['人家', house(64, v, 0, v, 'summer')]), ['矮房', house(64, 3, 1, 4, 'autumn')], ['雪里的人家', house(80, 1, 0, 1, 'snow')], ['灯笼', bulb(0)], ['灯笼夜', bulb(1)]],
  });
})(globalThis.G = globalThis.G || {});
