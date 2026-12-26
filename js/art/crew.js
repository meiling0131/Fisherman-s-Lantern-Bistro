// 雇人开的渔船：四级船（俯视，十六个朝向，帆一截一截升起来）、栈桥、沙滩上晾网卸货的场子。
// 盖了船才用得着，跟着晚到的那一批下载。搭船的手法借 art/sea.js 的 A.kit；规则在 village/crew.js，摆到画面里在 ui/crew.js。
(function (G) {
  'use strict';

  const { Px, PAL, Sprites: S, Objects: O, TILE } = G, { dim } = G.Color, { out } = Px, { solid, span, pole, cord, box, orb, hull, canopy, BAMBOO } = G.SeaArt.kit;
  const A = (G.CrewArt = {}), memo = Px.memo();
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a', RED = '#d8503e', FLOOR = '#c09560';

  // ---------- 船 ----------
  // 一级一个样：光板舢板、竹篷船、双帆、带船楼的大船。w h 画布多大，ox oy 船心在哪，其余同 kit 的 hull
  const RIG = [null,
    { w: 88, h: 82, ox: 44, oy: 54, L: 44, B: 7.4, rim: 4.4, bow: 4.8, stern: 3.4, blunt: 0.3, tail: 0.5, col: ['#d6ac74', '#b58852', '#8a623c'], edge: '#f4dcaa', floor: FLOOR },
    { w: 96, h: 92, ox: 48, oy: 62, L: 52, B: 9, rim: 5, bow: 6, stern: 4, blunt: 0.26, tail: 0.5, col: ['#c08a54', '#a06c3e', '#774a2e'], edge: PALE, floor: FLOOR, band: '#3f9a92' },
    { w: 116, h: 114, ox: 58, oy: 80, L: 60, B: 10.8, rim: 6.4, bow: 8, stern: 6, blunt: 0.22, tail: 0.52, col: ['#86b8ac', '#5e928a', '#3e6a6c'], edge: '#f4dfae', floor: FLOOR, band: RED },
    { w: 132, h: 138, ox: 66, oy: 98, L: 70, B: 12.8, rim: 8, bow: 11, stern: 8, blunt: 0.2, tail: 0.58, col: ['#6a9ac4', '#4a78a4', '#30557f'], edge: GOLD, floor: '#c89a64', band: RED },
  ];
  const CLOTH = ['#e08a52', '#cc6e40', '#a8512f', '#f4bc84'];      // 薯莨染过的帆：亮、暗、竹撑、边
  const NET = ['#8fc4b8', '#5f9a92', '#3f7270'], FISH = ['#dce8f2', '#a4bdd4', '#7593b2'];
  /** 一堆网，上头几只浮子。 */
  const nets = (dot, u, v, z, r, f) => {
    orb(dot, u, v, z, r, r * 0.42, NET, f);
    for (let i = 0; i < 5; i++) { const a = i * 1.4 + 0.5; orb(dot, u + Math.cos(a) * r * 0.66, v + Math.sin(a) * r * 0.66, z + r * 0.62, 0.9, 0.8, ['#ffd08a', '#f0903a', '#b8602a'], f); }
  };
  /** 一只鱼篓，冒着尖。 */
  const creel = (dot, u, v, z, r, f) => {
    orb(dot, u, v, z, r, r * 0.72, ['#e8c880', '#c49e54', '#94703a'], f); orb(dot, u, v, z + r * 0.9, r * 0.84, r * 0.34, FISH, f);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, x = u + Math.cos(a) * r * 0.5, y = v + Math.sin(a) * r * 0.5; span(0, 2.2, 0.4, (q) => { for (const e of [-1, 1]) dot(x + e * q * 0.5, y, z + r * 1.5 + q, i ? '#5f7fa4' : '#f0a0ae'); }); }      // 露在外头的鱼尾巴
  };
  /** 一摞食盒：夜里去送晚饭，鱼篓换成它。和她自己那条船上的是一个样子。 */
  const tiffin = (dot, u, v, z, r) => box(dot, u, v, z, r * 1.7, r * 1.6, r * 1.8, '#e8705a', '#b83a34', GOLD);
  /**
   * 一面硬帆，一格一格竹撑着：m 桅杆在哪，w 帆多宽，z0 到 z1 多高，k 升了几成（0 是卷在桁上）。t = { cos, sin } 帆往哪边撇，lit 是不是亮的那面，mark 画一条白鱼。
   */
  function sail(dot, m, w, z0, z1, k, t, lit, mark) {
    pole(dot, [m, 0, 2], [m, 0, z1 + 4], WOODD, 1);
    const top = z0 + Math.max(4.8, (z1 - z0) * k), furl = k < 0.1;
    span(-0.3, 0.7, 0.42 / w, (a) => {
      const peak = furl ? top - Math.abs(Math.sin(a * 13)) * 1.4 : top + (a < 0 ? a * 12 : -a * 8), puff = furl ? 0 : Math.sin((a + 0.3) * Math.PI) * 2.6 * k;
      span(z0, peak, 0.42, (z) => {
        const h = z - z0, y = h - (z1 - z0) * 0.5, x = (a - 0.2) * w, rib = !furl && Math.floor(h) % 7 === 0;
        const fish = mark && k > 0.9 && ((Math.pow(x / (w * 0.27), 2) + Math.pow(y / 5.4, 2) < 1 && !(Math.abs(x + w * 0.16) < 0.9 && Math.abs(y - 1.4) < 0.9)) || (x > w * 0.22 && x < w * 0.38 && Math.abs(y) < (x - w * 0.18) * 0.7));
        dot(m + t.u * a * w + t.v * puff * 0.2, t.v * a * w + puff * t.side, z, z > peak - 0.9 || a > 0.67 || a < -0.28 ? CLOTH[3] : fish ? '#fff6e0' : rib ? CLOTH[2] : furl ? CLOTH[z < z0 + 2 ? 2 : Math.floor(a * 13 / Math.PI) & 1] : lit ? CLOTH[0] : CLOTH[1]);
      });
      if (furl) dot(m + t.u * a * w, t.v * a * w, z0 - 0.6, WOODD);
    });
    span(0, 5, 0.4, (q) => { for (const e of [0, 1]) dot(m - q, 0, z1 + 3.4 - e - Math.abs(Math.sin(q)) * 0.8, RED); });      // 桅顶一面小旗
  }
  /** 船尾的楼：两扇亮窗，瓦顶，顶上站得了人。 */
  function castle(dot, h, u0, u1, z0, z1) {
    span(u0, u1, 0.45, (u) => {
      const b = h.half(u) - 1.4, k = Math.round(u - u0);
      span(-b, b, 0.45, (v) => dot(u, v, z1, Math.abs(Math.round(v)) % 4 === 1 ? '#96603a' : '#b98050'));
      for (const s of [-1, 1]) {
        span(z0, z1, 0.45, (z) => dot(u, s * b, z, z > z1 - 1.6 ? RED : z > z0 + 3.4 && z < z0 + 7.6 && k % 7 > 1 && k % 7 < 6 ? (k % 7 === 3 ? '#fff2b8' : '#ffcf6a') : z < z0 + 1.4 ? dim('#c88a58', 0.3) : '#c88a58'));
        if (k % 4 === 0) span(z1, z1 + 4, 0.45, (z) => dot(u, s * b, z, GOLD));
        dot(u, s * b, z1 + 4, '#ffe9a8');
      }
    });
    for (const u of [u0, u1]) { const b = h.half((u0 + u1) / 2) - 1.4; span(-b, b, 0.45, (v) => { span(z0, z1, 0.45, (z) => dot(u, v, z, z > z1 - 1.6 ? RED : u === u1 && Math.abs(v) < 3 && z < z1 - 3 ? '#4a2c2c' : '#a86c44')); if (u === u0) dot(u, v, z1 + 4, '#ffe9a8'); }); }
  }
  A.HEADINGS = 16;
  const turn = (ang) => G.wrap(Math.round(ang / (Math.PI * 2 / A.HEADINGS)), A.HEADINGS);
  const FACE = (ang) => { const a = Math.atan2(Math.sin(ang), Math.cos(ang)); return Math.abs(a) < 0.9 ? 'right' : Math.abs(a) > Math.PI - 0.9 ? 'left' : a > 0 ? 'down' : 'up'; };
  // 人站在哪：[离船心多远（船长一半的几成）, 靠哪边, 站多高]。头一位在船尾掌着
  const SEATS = [null, [[-0.62, 0, 1.4]], [[-0.68, 0, 1.4], [0.6, 0, 1.4]], [[-0.7, 0, 1.4], [0.64, 0, 1.4], [0.08, 0.5, 1.4]], [[-0.72, 0, 19], [0.7, 0, 5], [0.02, 0.6, 5]]];
  /**
   * 渔船。o = { lv, ang 朝向, hoist 帆升了几成 0–1, k 两帧, crew [船上人的样子], load 鱼篓 0–3, meal 装的不是鱼是食盒, front 近处的船帮单剪一张（剧情画用） }
   * 返回 { c, ax, ay 船心, lamp 船头灯离船心多远 }。
   */
  A.ship = (o) => {
    const { lv } = o, i = turn(o.ang), up = Math.round((o.hoist || 0) * 4) / 4, k = o.k ? 1 : 0, load = o.load || 0, crew = o.crew || [], stow = o.meal ? tiffin : creel;
    return memo(['ship', lv, i, up, k, load, o.meal && load ? 1 : 0, o.front ? 1 : 0, JSON.stringify(crew)].join(':'), () => {
      const q = RIG[lv], ang = i * Math.PI * 2 / A.HEADINGS, R = q.L / 2, cos = Math.cos(ang), sin = Math.sin(ang), toward = cos >= 0 ? 1 : -1;
      // 横着开，帆顺着船身；竖着开，帆横过来。都挑看得见整面的那一边
      const tilt = 0.24 + 1.02 * sin * sin, side = Math.abs(Math.cos(ang - tilt)) >= Math.abs(Math.cos(ang + tilt)) ? 1 : -1, t = { u: -Math.cos(tilt), v: side * Math.sin(tilt), side }, lit = t.u * sin + t.v * cos <= 0;
      const flat = Math.abs(sin) < 0.75, deck = lv > 3 ? 5 : 1.4, lamp = [R - 3, 0, lv > 2 ? 18 : 14];
      const c = solid(q.w, q.h, q.ox, q.oy, ang, (dot, man, f) => {
        const h = hull(dot, q, f);
        if (lv > 3) span(-R + 3, R - 5, 0.5, (u) => { const b = h.half(u) - 1.6; span(-b, b, 0.5, (v) => dot(u, v, deck, Math.abs(Math.round(v)) % 4 === 1 ? '#a87a48' : '#c89a64')); });
        else for (const u of lv === 1 ? [-0.1, 0.62] : [0.7]) span(u * R - 1.3, u * R + 1.3, 0.4, (a) => span(-h.half(a) + 1, h.half(a) - 1, 0.4, (v) => dot(a, v, q.rim - 1.4, WOODL)));      // 坐板
        for (const s of [-1, 1]) span(0, 6.3, 0.2, (a) => span(0, 1.5, 0.4, (r) => dot(R * 0.74 + Math.cos(a) * r, s * (h.half(R * 0.74) + 1.2), h.top(R * 0.74) - 3.4 + Math.sin(a) * r, r > 0.8 ? '#fff8e8' : PAL.line)));      // 船眼
        // 网、鱼篓
        if (lv === 1) { nets(dot, R * 0.34, 0, 1.4, 4.4, f); if (load) stow(dot, -R * 0.24, 0, 1.4, 3.4, f); }
        if (lv === 2) { nets(dot, R * 0.36, 0, 1.4, 3.6, f); for (let n = 0; n < load; n++) stow(dot, R * (0.36 - n * 0.02) + n * 1.2, (n - 1) * 5, 1.6, 2.9, f); canopy(dot, h, -R * 0.46, R * 0.2, q.rim - 0.4, 9, BAMBOO, f); }
        if (lv === 3) { nets(dot, R * 0.42, 0, 1.4, 4, f); for (let n = 0; n < load; n++) stow(dot, R * (0.18 - n * 0.2), -toward * 5, 1.6, 3.2, f); canopy(dot, h, -R * 0.58, -R * 0.26, q.rim - 0.6, 7.6, BAMBOO, f); }
        if (lv === 4) { nets(dot, R * 0.5, -toward * 3, deck, 4.6, f); for (let n = 0; n < load; n++) stow(dot, R * (0.28 - n * 0.2), toward * 7, deck, 3.6, f); box(dot, -R * 0.2, -toward * 6.4, deck, 8, 6, 5, '#d7a468', '#a8703f', '#f2d4a0'); castle(dot, h, -R + 3, -R * 0.44, deck, 19); }
        // 帆
        if (lv === 2) { pole(dot, [R * 0.34, 0, 1.4], [R * 0.34, 0, 27], WOODD, 1); span(0, 7, 0.4, (a) => span(0, 3.6 - a * 0.5, 0.4, (z) => dot(R * 0.34 - a, 0, 26 - z + Math.sin(a + k * 2) * 0.6, RED))); if (flat) cord(dot, [R * 0.34, 0, 26], [R - 1, 0, h.top(R)], '#cbb890'); }
        if (lv === 3) { sail(dot, R * 0.32, 27, 13, 40, up, t, lit); sail(dot, -R * 0.3, 22, 15, 37, up, t, lit); }
        if (lv === 4) { sail(dot, R * 0.5, 24, 17, 47, up, t, lit); sail(dot, -R * 0.1, 36, 18, 60, up, t, lit, true); }
        if (lv > 2 && flat) cord(dot, [R * (lv > 3 ? 0.5 : 0.32), 0, lv > 3 ? 49 : 42], [R - 1, 0, h.top(R)], '#cbb890');
        if (lv === 4) for (let n = 0; n < 9; n++) { const u = -R * 0.36 + n * R * 0.13; orb(dot, u, h.half(u) + 0.4, h.top(u) - 4.6, 1.3, 1.2, ['#fff2a0', '#ffb04a', '#e8703a'], f); orb(dot, u, -h.half(u) - 0.4, h.top(u) - 4.6, 1.3, 1.2, ['#fff2a0', '#ffb04a', '#e8703a'], f); }      // 船帮上一溜小灯
        // 船灯
        const [lu, , lz] = lamp;
        pole(dot, [lu - 1.4, 0, h.top(lu) - 1], [lu - 1.4, 0, lz + 3], WOODD); pole(dot, [lu - 1.4, 0, lz + 3], [lu + 0.8, 0, lz + 3], WOODD);
        orb(dot, lu + 0.6, 0, lz - 2.4, lv > 3 ? 2.6 : 2.1, lv > 3 ? 2.4 : 2, ['#ffe27a', '#ffa04a', '#e8603a'], f);
        // 船尾一支大橹，摇起来左右摆
        if (lv < 4) { const w = k ? 4 : -3; pole(dot, [-R + 7, 0, 12], [-R - 9, w, -1], '#c89458'); span(0.7, 1, 0.03, (a) => { for (const e of [-0.9, 0, 0.9]) dot(-R + 7 - 16 * a, w * a + e, 12 - 13 * a, e < 0 ? PALE : WOODL); }); }
        // 人
        SEATS[lv].slice(0, crew.length).forEach(([u, v, z], n) => man(u * R, v * h.half(u * R) * toward, z + ((n + k) % 2 && up > 0 && up < 1 ? 1.4 : 0), S.char(crew[n])[n === 2 && Math.abs(cos) > 0.4 ? 'down' : FACE(ang)][0]));
      }, o.front ? (u, v) => v * toward > q.B * 0.5 : null);
      const [lu, lv0, lz] = lamp;
      return { c, ax: q.ox, ay: q.oy, lamp: { x: Math.round(lu * cos - lv0 * sin), y: Math.round(lu * sin + lv0 * cos - lz) } };
    });
  };
  /** 船多长、多宽（像素）。 */
  A.size = (lv) => ({ L: RIG[lv].L, B: RIG[lv].B });
  /** 船上第 i 个人的脚，离船心多远（像素）：剧情里人单画，好说话、扭头。 */
  A.seat = (lv, i, ang) => { const [u, v, z] = SEATS[lv][i], { L, B } = RIG[lv], c = Math.cos(ang), q = Math.sin(ang), w = v * B * (c >= 0 ? 1 : -1); return { x: u * L / 2 * c - w * q, y: u * L / 2 * q + w * c - z }; };

  // ---------- 栈桥、场子 ----------
  /** 栈桥：一格宽，三格长，从沙滩伸到船跟前。snow 是板上积着雪。 */
  const jetty = (lv, snow) => memo(`jetty:${lv}:${snow ? 1 : 0}`, () => {
    const W = 26, H = 60, b = Px.brush(W, H), x0 = 4, w = 18, board = lv > 1 ? ['#dcae72', '#c89458'] : ['#cda06a', '#b98650'];
    b.r(x0 + 1, 8, w - 2, H - 14, 'rgba(12,38,74,0.34)');                 // 桥底下的影子
    for (let y = 0, i = 0; y < H - 10; y += 4, i++) {
      const d = lv > 1 ? 0 : [0, 1, 0, -1, 0, 1, -1][i % 7];
      b.r(x0 + d, y, w, 3, board[i % 2]).r(x0 + d, y, w, 1, '#f0d09a').r(x0 + d, y + 3, w, 1, WOODD).p(x0 + d + 2, y + 1, '#8a5a36').p(x0 + d + w - 3, y + 1, '#8a5a36');
    }
    if (snow) for (let i = 0; i < 26; i++) b.r(x0 + 1 + Math.floor(G.hash2(i, 3) * (w - 5)), Math.floor(G.hash2(i, 4) * 12) * 4 + (i % 3 ? 0 : 1), 2 + Math.floor(G.hash2(i, 5) * 3), i % 4 ? 1 : 2, '#f6fafd');
    for (const y of [4, 24, 44]) for (const x of [x0 - 2, x0 + w - 1]) b.r(x, y, 3, 12, WOOD).r(x, y, 1, 12, WOODL).r(x + 2, y, 1, 12, WOODD).r(x, y, 3, snow ? 2 : 1, snow ? '#ffffff' : PALE).r(x, y + 3, 3, 2, '#ecd8a0').r(x - 1, y + 12, 5, 1, 'rgba(240,253,255,0.8)');      // 桩子，绕着缆绳
    if (lv > 1) b.ell(x0 + 5, 40, 3.4, 2.2, '#c9a86a').ell(x0 + 5, 40, 1.6, 0.9, '#7a5a34').r(x0 + 2, 39, 6, 1, '#ecd8a0');      // 一盘绳子
    if (lv > 2) for (const x of [x0 - 1, x0 + w]) for (let y = 6; y < 44; y++) b.p(x, y + Math.round(Math.sin((y - 6) / 20 * Math.PI) ** 2 * 2), y % 3 ? '#ecd8a0' : '#b89a58');      // 扶手绳
    if (lv > 3) for (const x of [x0 - 2, x0 + w - 1]) b.r(x, 24, 3, 2, RED).r(x, 44, 3, 2, RED).r(x, 4, 3, 2, RED);
    const c = b.c; c.flat = true; c.down = 3;
    return c;
  });
  /** 晾着的网：两根竹竿撑一道横杆，网挂下来，底下坠着小石头。 */
  function rack(b, x, y, w, h, sway) {
    for (let i = 1; i < w - 1; i++) {
      const drop = Math.round(h * (0.66 + 0.16 * Math.sin(i / w * Math.PI * 2 + 0.6)) + (sway && i % 5 < 2 ? 1 : 0));
      for (let j = 2; j < drop; j++) b.p(x + i, y + j, (i + j) % 4 === 0 || (i - j + 80) % 4 === 0 ? (j > drop - 4 ? NET[1] : NET[0]) : j > drop - 4 ? '#35605f' : NET[2]);
      if (i % 4 === 1) b.p(x + i, y + drop, '#8d8494');
      if (i % 6 === 3) b.r(x + i, y + 1, 2, 2, '#f0903a').p(x + i, y + 1, '#ffd08a');
    }
    b.r(x - 1, y, w + 2, 2, '#c9b45a').r(x - 1, y, w + 2, 1, '#ece09a');
    for (const q of [x, x + w - 2]) b.r(q, y - 3, 2, h + 4, '#c9b45a').r(q + 1, y - 3, 1, h + 4, '#94803a');
  }
  const basket = (b, x, y, full) => { b.ell(x, y, 4, 2.8, '#94703a').r(x - 4, y - 4, 8, 4, '#c49e54').r(x - 4, y - 4, 2, 4, '#e8c880').r(x - 4, y - 2, 8, 1, '#94703a').ell(x, y - 4, 4, 1.8, '#e8c880').ell(x, y - 4, 3, 1.1, full ? '#b7cbe2' : '#6a5030'); if (full) b.r(x - 2, y - 6, 4, 2, '#dfeaf4').p(x + 1, y - 6, PAL.line).p(x - 3, y - 5, '#8aa3c2').p(x + 3, y - 5, '#8aa3c2'); };
  /** 场子：晾网的架子，家伙一级比一级齐；n 是地上码着几篓刚卸下来的鱼。底边对着格子底。 */
  const yard = (lv, n, k) => memo(`yard:${lv}:${n}:${k}`, () => {
    const W = 40, H = 62, b = Px.brush(W, H), y = H - 6;
    if (lv < 4) rack(b, 3, y - 40, 34, 30, k);
    else {                                                                // 小船屋：红瓦，门口挂着一杆大秤
      b.r(1, y - 34, 20, 26, '#e6cf9a'); for (let x = 4; x < 20; x += 4) b.r(x, y - 34, 1, 26, '#c8ae78');
      b.r(1, y - 34, 2, 26, WOOD).r(19, y - 34, 2, 26, WOODD).r(5, y - 24, 11, 16, '#5f3b2c').r(5, y - 24, 11, 2, '#46291f').r(8, y - 14, 5, 6, '#c49e54').r(8, y - 14, 5, 1, '#e8c880').r(1, y - 8, 20, 1, '#b7ab9c');
      G.Objects.kit.roofAt(b, 0, y - 46, 22, 14, 4, '#c8553d', 'tile');
      rack(b, 22, y - 40, 16, 28, k);
    }
    // 靠左：木盆，往后添箱子、浮子、一杆旗
    b.ell(7, y - 2, 6, 3.4, WOODD).r(1, y - 6, 12, 4, WOOD).r(1, y - 6, 3, 4, WOODL).r(1, y - 4, 12, 1, '#6b5a48').ell(7, y - 6, 6, 2.6, WOODL).ell(7, y - 6, 4.8, 1.8, '#5fb8d0').p(5, y - 6, '#e8fbff').p(9, y - 7, '#e8fbff');
    if (lv > 1) b.r(1, y - 16, 10, 7, '#c08a54').r(1, y - 16, 10, 1, PALE).r(1, y - 13, 10, 1, WOODD).r(1, y - 10, 10, 1, WOODD).r(5, y - 16, 1, 7, WOODD);
    if (lv > 2) { b.r(38, y - 34, 1, 34, WOODD).r(37, y - 34, 1, 34, WOODL); for (let i = 0; i < 9; i++) b.r(28 + i, y - 34 + (i < 4 ? 3 - i : 0) + (k && i % 3 === 0 ? 1 : 0), 1, 7 - (i < 4 ? (3 - i) * 2 : 0), i > 2 && i < 7 ? '#fff6e0' : RED); }
    // 靠右：刚卸下来的一篓篓，没有的时候倒扣着一只空的
    const at = [[34, y - 1], [25, y - 1], [30, y - 6], [21, y - 6], [35, y - 9], [26, y - 11]];
    if (!n) basket(b, 33, y - 1); else at.slice(0, n).reverse().forEach(([x, q]) => basket(b, x, q, true));
    const c = out(b);
    c.snow = O.kit.snowed(c, 2); c.down = c.snow.down = 5;
    return c;
  });
  /** 沙滩上还码着几篓。 */
  A.piles = (s) => { const d = s.daily.crew; return d.on === 2 ? Math.min(6, Math.ceil((G.sum(d.goods) - d.ship) / G.Crew.basket(d))) : 0; };
  A.yard = yard; A.jetty = jetty;
  O.more.jetty = (o, env) => jetty(o.level, env.look === 'snow');
  /** 停着的船，船头朝外海那边：上了船的人、没搬完的鱼、端上来的食盒，都看得见。 */
  A.docked = (s, lv) => {
    const d = s.daily.crew, meal = d.dine.on === 1 && (G.npcs || []).some((n) => n.sea && n.box);
    return A.ship({ lv, ang: Math.PI, crew: A.aboard(), load: meal ? 3 : d.on === 2 ? Math.min(3, Math.ceil(d.ship / G.Crew.basket(d))) : 0, meal });
  };
  O.more.trawler = (o, env) => {
    if (o.kind === 'plot') return yard(o.level, A.piles(env.state), Math.floor(env.time * 1.4) % 2);
    const at = G.Crew.where(env.state), q = A.docked(env.state, o.level);
    q.c.left = q.ax - Math.round((at.x - o.x) * TILE);
    q.c.down = q.c.height - q.ay - Math.round((o.y + o.h - at.y) * TILE) - 1 + Math.round(Math.sin(env.time * 1.4));
    return q.c;
  };
  /** 这会儿在船上的人，什么样子；who 是点名问这几位。 */
  A.aboard = (who) => (G.npcs || []).filter((n) => (who ? who.includes(n.res.id) : n.sea)).map((n) => S.jobLook(S.look(n.res.look), 'sailor'));
  /** 头一回画到要现画，一条船几十毫秒：趁人上船，把一路上要用的先备好。o 里 lv、crew、load、meal 同 A.ship，back 是回来的那一段。返回一串活儿，隔一会儿叫一个。 */
  A.ahead = ({ lv, crew, load, meal, back }) => {
    const list = [], turns = back ? [12, 11, 10, 9, 8] : [8, 7, 6, 5, 4, 3];
    for (const i of turns) for (const k of [0, 1]) for (const hoist of back ? [1] : i > 6 ? [0, 0.25, 0.5, 0.75, 1] : [1]) list.push(() => A.ship({ lv, ang: i * Math.PI / 8, hoist, k, crew, load, meal }));
    if (back && !meal) for (const n of [3, 2, 1, 0]) list.push(() => A.ship({ lv, ang: Math.PI, crew: [], load: n }));      // 靠了岸，一篓一篓少下去
    return list;
  };
  /** 面板里的小图：帆扯满了，斜着开。 */
  A.show = (lv) => A.ship({ lv, ang: 0.4, hoist: 1, load: 2 }).c;

  const VW = 197, VH = 112;                    // 面板顶上那幅多大
  /** 面板顶上那幅：out 出去了，张着帆在外头；停着就靠在栈桥边上。crew 船上的人，load 舱里几篓，meal 装的是食盒，rain 下着雨，snow 岸上积着雪，dark 天黑了，船上点着灯。 */
  A.scene = (o) => memo(`scene:${[o.lv, o.out ? 1 : 0, (o.crew || []).map((q) => q.id || q.shirt).join('.'), o.load || 0, o.meal ? 1 : 0, o.rain ? 1 : 0, o.snow ? 1 : 0, o.dark ? 1 : 0].join(':')}`, () => {
    const b = Px.brush(VW, VH), g = b.c.getContext('2d'), h = (i, n) => G.hash2(i, 60 + n), deep = o.out ? ['#2f7fae', '#358ab6', '#3b95bd', '#43a0c3'] : ['#6cc6d2', '#58bacd', '#48aac6', '#3f9cbf'];
    deep.forEach((q, i) => b.r(0, i * 28, VW, 28, q));
    for (let i = 0; i < 3; i++) for (let x = 0; x < VW; x += 3) if (h(x + i * 200, 1) > 0.45) b.r(x, 27 + i * 28 + (x % 2), 3, 1, deep[i]);      // 深浅两层水，接缝打散
    const glow = [], put = (q, x, y) => { g.drawImage(q.c, Math.round(x - q.ax), Math.round(y - q.ay)); glow.push({ x: x + q.lamp.x, y: y + q.lamp.y, r: 40, a: 0.5 }, { x: x + 4, y: y - 12, r: 46, a: 0.3 }); };
    if (o.out) {
      b.ell(28, 17, 19, 5, '#ecd8a0').ell(26, 13, 14, 6, '#5f9a45').ell(22, 11, 7, 5, '#7fc04f').r(10, 21, 38, 1, 'rgba(240,253,255,0.6)');      // 远处一座小岛
      for (const [x, y] of [[150, 14], [163, 20]]) b.r(x, y, 3, 1, '#ffffff').r(x + 4, y, 3, 1, '#ffffff').p(x + 3, y + 1, '#ffffff').p(x, y - 1, '#ffffff').p(x + 6, y - 1, '#ffffff');
    } else {
      b.r(0, 0, VW, 15, o.snow ? '#eef4fa' : '#f2dca8').r(0, 13, VW, 3, o.snow ? '#ccd9e8' : '#e2c488');
      for (let x = 0; x < VW; x += 4) b.r(x, 16 + Math.round(Math.sin(x / 11) * 1.4), 4, 2, 'rgba(240,253,255,0.85)');
      for (let i = 0; i < 26; i++) b.p(Math.floor(h(i, 2) * VW), Math.floor(h(i, 3) * 12), (i % 3) === 0 ? '#ffffff' : o.snow ? '#d8e3ee' : '#dcc08a');
    }
    for (let i = 0; i < 46; i++) { const y = 22 + Math.floor(h(i, 4) * (VH - 24)), w = 3 + Math.floor(h(i, 5) * 8); b.r(Math.floor(h(i, 6) * VW), y, w, 1, `rgba(240,253,255,${(0.16 + 0.3 * h(i, 7)).toFixed(2)})`); }
    if (o.out) {
      const { L } = A.size(o.lv), x = VW / 2 + 6, y = 78, ca = Math.cos(0.4), sa = Math.sin(0.4);
      for (let i = 0; i < 24; i++) for (const q of [-1, 1]) { const d = L * 0.4 + i * 4, off = 4 + i * 0.9; b.r(Math.round(x - ca * d - sa * off * q), Math.round(y - sa * d + ca * off * q * 0.8), i < 12 ? 3 : 2, 1, `rgba(240,253,255,${(0.8 * (1 - i / 24)).toFixed(2)})`); }
      put(A.ship({ lv: o.lv, ang: 0.4, hoist: 1, crew: o.crew, load: o.load, meal: o.meal }), x, y);
    } else {
      g.drawImage(jetty(o.lv, o.snow), 0, 14, 26, 46, VW / 2 - 12, 6, 26, 46);
      put(A.ship({ lv: o.lv, ang: Math.PI, crew: o.crew, load: o.load, meal: o.meal }), VW / 2 + 6, 56 + A.size(o.lv).B);
    }
    if (o.dark) G.Scenery.kit.night(g, VW, VH, 0.56, glow);
    if (o.rain) for (let i = 0; i < 60; i++) { const x = Math.floor(h(i, 8) * VW), y = Math.floor(h(i, 9) * VH); b.r(x, y, 1, 4, 'rgba(226,240,255,0.55)'); }
    return b.c;
  });

  /** 图鉴用。 */
  A.gallery = () => {
    const list = [], men = [3, 8, 14].map((n) => S.jobLook(S.look(n), 'sailor'));
    for (const lv of [1, 2, 3, 4]) {
      for (const i of [8, 6, 4, 12, 0, 1]) list.push([`渔船 ${lv} 级`, A.ship({ lv, ang: i * Math.PI / 8, hoist: 1, k: i % 2, crew: men.slice(0, G.BUILDINGS.trawler.crew[lv]), load: 2 }).c]);
      list.push([`停着 ${lv} 级`, A.ship({ lv, ang: Math.PI }).c]);
    }
    for (const lv of [1, 2, 3, 4]) list.push([`场子 ${lv} 级`, yard(lv, lv > 1 ? lv + 2 : 0, 0), 'sand'], [`栈桥 ${lv} 级`, jetty(lv), 'water']);
    return list;
  };
})(globalThis.G = globalThis.G || {});
