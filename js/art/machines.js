// 渔机和运输线的美术：捞鱼水车、起网机（老式的罾网）、高架竹水槽、索道的杆子和吊篮、曲水流觞的水道。
// 会比自己那块地大一圈的，画布上带着 left（往左伸出多少像素）、down（往下伸出多少像素）。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, K = G.Objects.kit;
  const Mc = (G.Machines = {});
  const TILE = G.TILE;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468';
  const FOAM = PAL.foam, WATER = ['#bfeef2', '#7fd4de', '#4fb5cb'];

  /** 一样东西的小图：鱼是俯视的，蟹和蛤用沙滩上那种，别的把图标缩小。最大不超过 max 像素。 */
  const small = (id, ang, max) => {
    const c = id === 'crab' ? S.crab(0) : id === 'clam' ? S.clam() : S.FISH_ART[id] ? S.fish(id, ang, 0) : G.Icons.get(id);
    const k = Math.min(1, max / Math.max(c.width, c.height));
    return { c, w: Math.round(c.width * k), h: Math.round(c.height * k) };
  };
  const pour = (b, f, cx, cy) => b.g.drawImage(f.c, 0, 0, f.c.width, f.c.height, Math.round(cx - f.w / 2), Math.round(cy - f.h / 2), f.w, f.h);

  /** 装东西的木箱：full 0 空着 | 1 有几条 | 2 过半 | 3 满得冒尖。sp 是冒头的几样。 */
  function crate(b, x, y, full, sp) {
    b.r(x, y, 14, 8, WOOD).r(x, y, 14, 1, '#ecc48a').r(x, y + 7, 14, 1, WOODD).r(x, y + 3, 14, 1, WOODD).r(x, y, 1, 8, WOODL).r(x + 13, y, 1, 8, WOODD).r(x + 1, y + 1, 12, 1, '#3f2c34');
    const spots = [[7, 0], [4, -1], [10, -1], [6, -3], [8, -4]];
    spots.slice(0, [0, 1, 3, 5][full]).forEach(([dx, dy], i) => pour(b, small(sp[i % sp.length], i % 2 ? 0.35 : 2.8, 11), x + dx, y + dy));
    if (full) b.r(x + 1, y + 2, 12, 1, WOODL);
  }

  // ---------- 捞鱼水车 ----------
  const MILL = [null,
    { r: 14, roof: PAL.thatch, style: 'thatch', wall: '#b98952', rim: WOOD },
    { r: 15, roof: '#a8703f', style: 'tile', wall: '#c89a62', rim: WOOD },
    { r: 16, roof: '#d8604a', style: 'tile', wall: '#d2a76a', rim: '#b3703a', stone: true },
    { r: 17, roof: '#4f8fb8', style: 'tile', wall: '#e0b67c', rim: '#c07a3c', stone: true },
    { r: 18, roof: '#3f8f86', style: 'tile', wall: '#f0dcb4', rim: '#d8a23a', stone: true, gold: true },
  ];
  /** 立着的大轮子：step 0–3 是转到哪一帧，挂着的竹筒里有鱼。 */
  function wheelArt(m, step) {
    const r = m.r, n = 2 * r + 8, c = r + 4, b = Px.brush(n, n), turn = (step / 4) * (Math.PI / 4);
    b.each((x, y) => {
      const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - turn;
      const near = Math.abs(a / (Math.PI / 4) - Math.round(a / (Math.PI / 4))) * (Math.PI / 4) * d;      // 离最近的一根辐条多远
      if (d < 3) return m.gold ? '#ffe27a' : WOODD;
      if (d < 4.2) return WOOD;
      if (d > r - 2.6 && d < r) return dx + dy < 0 ? C.lit(m.rim, 0.22) : m.rim;
      if (d > r - 6.4 && d < r - 5.2) return WOODD;
      if (near < 0.9 && d < r - 1) return dx < 0 ? WOODL : WOOD;
      if (near < 1.9 && d >= r - 1 && d < r + 3.2) return WOODL;                 // 伸出去的水斗
      return null;
    });
    return Px.outline(b.c, PAL.line);
  }
  Mc.wheel = (lv, step, full) => memo(`wheel:${lv}:${step}:${full}`, () => {
    const m = MILL[lv], L = 42, W = L + 52, H = 60, b = Px.brush(W, H);
    const w = wheelArt(m, step), cx = L - 17, cy = H - m.r - 4;
    b.r(cx, cy - 1, L - cx + 8, 3, PAL.line).r(cx, cy, L - cx + 8, 1, WOODL);      // 轮轴伸进屋里
    b.put(w, cx - (w.width >> 1), cy - (w.height >> 1));
    // 小屋
    const hut = K.house({
      W: 38, wallH: 17, roofH: 15, inset: 4, over: 3, wall: m.wall, wallStyle: 'plank', roof: m.roof, roofStyle: m.style,
      door: { x: 7, w: 8, h: 11, col: '#7a4c2c' }, wins: lv > 1 ? [[21, 4, 6, 5]] : [],
      extra: (q, ox, wy) => {
        if (m.stone) K.bricks(q, ox, wy + 13, 38, 4, '#cfc6ba', '#a89c8e');
        q.r(ox + 24, wy - 10, 7, 6, WOODD).r(ox + 25, wy - 9, 5, 4, WATER[1]);      // 屋顶上开的水口，水槽从这儿接出去
        if (m.gold) q.r(ox + 17, wy - 17, 3, 2, '#ffe27a').p(ox + 18, wy - 18, '#fff6c8');
      },
    });
    b.put(hut, L + 3, H - hut.height);
    crate(b, L + 33, H - 9, full, ['crucian', 'carp', 'shrimp']);
    // 轮子的下半截没在水里：盖一层水色，翻着白沫（不描边）
    const g = b.g;
    g.fillStyle = 'rgba(79,181,203,0.62)'; g.fillRect(cx - 12, H - 6, 25, 5);
    for (const [dx, dy, k] of [[-15, -6, 6], [-3, -4, 8], [8, -6, 6], [-9, -2, 7], [3, -1, 6]]) b.r(cx + dx + (step % 2 ? 1 : -1), H + dy, k, 1, (step + dx) % 3 ? FOAM : '#c8f0f0');
    for (let i = 0; i < 4; i++) b.p(cx + m.r - 1 + ((i * 3 + step) % 4), cy + 2 + ((i * 7 + step * 4) % 16), FOAM);      // 水斗里洒下来的水
    b.c.left = L;
    return b.c;
  });

  // ---------- 起网机 ----------
  const NETS = [null,
    { rib: '#c9b45a', deck: WOODL }, { rib: '#d8cf78', deck: WOODL }, { rib: '#d8604a', deck: '#cc9c62' },
    { rib: '#4f8fb8', deck: '#cfc6ba' }, { rib: '#e8b23a', deck: '#d9d0c0', gold: true },
  ];
  /** lift 0–4：0 是网提到最高，4 是沉在水里。 */
  Mc.net = (lv, lift, full) => memo(`net:${lv}:${lift}:${full}`, () => {
    const m = NETS[lv], W = 50, UP = 16, DOWN = 40, H = UP + 32 + DOWN, base = UP + 32, b = Px.brush(W, H), cx = 25;
    const top = Px.brush(W, H);
    // 岸上：木台、两根斜撑、绞盘
    K.planksH(top, 9, base - 15, 32, 13, m.deck, C.dim(m.deck, 0.25), 4);
    top.r(9, base - 3, 32, 2, WOODD);
    top.r(cx - 7, base - 13, 14, 6, WOOD).r(cx - 7, base - 13, 14, 1, WOODL).r(cx - 5, base - 14, 10, 8, '#e6cf9a').r(cx - 5, base - 12, 10, 1, '#c9a66c').r(cx - 5, base - 9, 10, 1, '#c9a66c');      // 绞盘上缠着绳
    top.line(12, base - 3, cx - 1, 7, WOODD).line(13, base - 3, cx, 7, WOODL).line(38, base - 3, cx + 1, 7, WOODD).line(37, base - 3, cx, 7, WOOD);
    if (lv >= 4) for (let i = 0; i < 4; i++) {                                    // 小风车带着绞
      const a = i * Math.PI / 2 + lift * 0.4 + 0.3, dx = Math.cos(a), dy = Math.sin(a);
      for (let k = 2; k < 9; k++) top.r(Math.round(cx + dx * k), Math.round(8 + dy * k), k > 3 ? 2 : 1, k > 3 ? 2 : 1, i % 2 ? '#fff8e8' : m.rib);
    }
    top.r(cx - 2, 6, 5, 4, m.gold ? '#ffe27a' : WOODD).p(cx, 7, FOAM);
    const cy = base + 24 - [15, 11, 7, 3, 0][lift], sunk = lift === 4;
    // 吊网的绳，从架子顶上到四根竹撑交叉的地方
    top.line(cx, 10, cx, cy - 15, '#e6cf9a');
    b.put(Px.outline(top.c, PAL.line), -1, -1);
    // 网：四角张开，中间兜下去
    const net = Px.brush(W, H), half = 19, deep = 10;
    for (let y = -deep; y <= deep + 4; y++) for (let x = -half; x <= half; x++) {
      const sag = Math.round(4 * (1 - Math.abs(x) / half));
      if (y > deep - 4 + sag) continue;
      const edge = Math.abs(x) >= half - 1 || y === -deep || y === deep - 4 + sag;
      if (edge) net.p(cx + x, cy + y, m.rib);
      else if ((x + y + 60) % 4 === 0 || (x - y + 60) % 4 === 0) net.p(cx + x, cy + y, sunk ? '#a8dfe4' : '#f4ead2');
    }
    b.g.globalAlpha = sunk ? 0.55 : 1;
    b.put(net.c, 0, 0);
    b.g.globalAlpha = 1;
    if (!sunk && full) [['sardine', -5, 1, 0.3], ['crab', 5, 2, 0], ['bream', 0, -3, 2.8]].slice(0, full).forEach(([sp, dx, dy, a]) => {
      const f = sp === 'crab' ? S.crab(lift % 2) : S.fish(sp, a, lift % 2);
      b.put(f, cx + dx - (f.width >> 1), cy + dy - (f.height >> 1));
    });
    const rib = Px.brush(W, H);
    for (const sx of [-1, 1]) for (const back of [0, 1]) {
      const ex = cx + sx * half, ey = cy + (back ? -deep : deep - 4), px0 = cx, py0 = cy - 15;
      for (let k = 0; k <= 30; k++) { const q = k / 30, x = G.lerp(px0, ex, q), y = G.lerp(py0, ey, q * q); rib.r(Math.round(x), Math.round(y), 1, 2, m.rib); }
    }
    b.put(Px.outline(rib.c, PAL.line), -1, -1);
    if (sunk) for (const [dx, dy, k] of [[-17, 10, 9], [6, 12, 10], [-6, -9, 8], [10, -8, 7]]) b.r(cx + dx, cy + dy, k, 1, FOAM);
    else for (let i = 0; i < 5; i++) b.p(cx - 14 + i * 7, cy + deep + 3 + ((i * 5 + lift * 3) % 9), FOAM);      // 往下滴水
    crate(b, 34, base - 10, full, ['sardine', 'clam', 'crab']);
    b.c.left = 9; b.c.down = DOWN;
    return b.c;
  });

  // ---------- 高架竹水槽 ----------
  /** 一串拐点（格）占多大一块，和一个像素一个像素走过去的路。 */
  function trace(at, pad) {
    const pts = at.map(([x, y]) => [x * TILE, y * TILE]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.floor(Math.min(...xs)) - pad, y0 = Math.floor(Math.min(...ys)) - pad;
    return { pts, x0, y0, w: Math.ceil(Math.max(...xs)) + pad - x0, h: Math.ceil(Math.max(...ys)) + pad - y0 };
  }
  /** 水槽的木脚：站在最下面正中，高 h。 */
  Mc.trestle = (h) => memo('trestle:' + h, () => {
    const b = Px.brush(13, h + 1), x = 6;
    b.line(x - 2, 0, x - 5, h, WOODD).line(x - 1, 0, x - 4, h, WOOD).line(x + 1, 0, x + 4, h, WOOD).line(x + 2, 0, x + 5, h, WOODD).r(x - 4, Math.round(h * 0.6), 9, 1, WOODD);
    return Px.outline(b.c, PAL.line);
  });
  /** 沿着一串拐点（格）铺一条水槽。返回 { c, x, y 左上角（像素）, legs 该架木脚的地方 }。 */
  Mc.pipe = (key, at) => memo('pipe:' + key, () => {
    const { pts, x0, y0, w, h } = trace(at, 8), b = Px.brush(w, h), way = [], legs = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
      for (let k = i > 1 ? 1 : 0; k <= n; k++) way.push([G.lerp(ax, bx, k / n) - x0, G.lerp(ay, by, k / n) - y0]);
    }
    for (let i = 10; i < way.length - 4; i += 32) legs.push([way[i][0] + x0, way[i][1] + y0]);
    const dots = (r, col) => way.forEach(([x, y], i) => b.ell(x, y, r, r, typeof col === 'function' ? col(i) : col));
    dots(4, PAL.line);
    dots(3, (i) => (i % 14 < 2 ? '#8f8a3a' : '#c9b45a'));                         // 一节一节的竹子
    dots(1.9, WATER[1]);
    way.forEach(([x, y], i) => { if (i % 6 < 2) b.p(Math.round(x), Math.round(y), WATER[0]); });
    return { c: b.c, x: x0, y: y0, legs };
  });

  // ---------- 索道 ----------
  /** 两根缆绳：一去一回，各离中线 side；sag(u, len) 是这一段走到 u 时垂下去多少。 */
  Mc.cable = (key, at, side, sag) => memo('cable:' + key, () => {
    const { pts, x0, y0, w, h } = trace(at, 14), b = Px.brush(w, h);
    for (const off of [-side, side]) for (const [dx, dy, col] of [[1, 0, PAL.line], [-1, 0, PAL.line], [0, 1, PAL.line], [0, 0, '#f0dca8']]) for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay), n = Math.ceil(len);
      let last = null;
      for (let k = 0; k <= n; k++) {
        const u = k / n, x = Math.round(G.lerp(ax, bx, u) - x0 + off) + dx, y = Math.round(G.lerp(ay, by, u) - y0 + sag(u, len)) + dy;
        if (last) b.line(last[0], last[1], x, y, col);
        last = [x, y];
      }
    }
    return { c: b.c, x: x0, y: y0 };
  });
  /** 索道的杆子：底在画布最下面正中。 */
  /** 工匠手上的锤子：抡起来、敲下去。left 朝左。 */
  Mc.hammer = (down, left) => memo(`hammer:${down ? 1 : 0}:${left ? 1 : 0}`, () => {
    const b = Px.brush(9, 9);
    if (down) b.r(0, 4, 6, 1, WOODL).r(0, 5, 6, 1, WOOD).r(5, 2, 3, 6, PAL.iron).r(5, 2, 1, 6, '#9a98a8');
    else b.line(1, 8, 4, 4, WOODL).line(2, 8, 5, 4, WOOD).r(2, 1, 6, 3, PAL.iron).r(2, 1, 6, 1, '#9a98a8');
    const c = Px.outline(b.c, PAL.line);
    return left ? Px.flipX(c) : c;
  });
  Mc.post = (gold) => memo('post:' + (gold ? 1 : 0), () => {
    const b = Px.brush(17, 38);
    b.r(7, 3, 3, 33, WOOD).r(7, 3, 1, 33, WOODL).r(9, 3, 1, 33, WOODD);
    b.r(0, 3, 17, 3, WOODL).r(0, 5, 17, 1, WOODD).line(3, 6, 7, 11, WOODD).line(13, 6, 9, 11, WOODD);
    b.r(1, 0, 3, 3, gold ? '#ffe27a' : PAL.iron).r(13, 0, 3, 3, gold ? '#ffe27a' : PAL.iron).p(2, 1, '#fff8e8').p(14, 1, '#fff8e8');
    b.ell(8.5, 35.5, 5, 2.5, PAL.stone).r(5, 34, 3, 1, C.lit(PAL.stone, 0.4));
    return Px.outline(b.c, PAL.line);
  });
  /** 吊篮：吊轮在画布顶上正中。items 是冒头的几样（最多三样），空着就是回程的空篮。 */
  Mc.basket = (items) => memo('basket:' + items.join(','), () => {
    const b = Px.brush(16, 24);
    const goods = Px.brush(16, 24);
    items.slice(0, 3).forEach((id, i) => pour(goods, small(id, [2.7, 0.4, 5.2][i], 11), [8, 5, 11][i], [11, 13, 13][i]));
    b.r(6, 0, 4, 3, PAL.iron).p(7, 1, '#fff8e8').line(7, 3, 2, 14, '#8a5a32').line(8, 3, 13, 14, '#8a5a32');
    b.put(goods.c, 0, 0);
    for (let y = 14; y < 22; y++) for (let x = y > 20 ? 3 : 2; x < (y > 20 ? 13 : 14); x++) b.p(x, y, (Math.floor(x / 2) + y) % 2 ? WOOD : WOODL);
    b.r(1, 14, 14, 1, '#ecc48a').r(2, 18, 12, 1, WOODD);
    return Px.outline(b.c, PAL.line);
  });

  /** 小馆门口的收货筐：帮手们背回来的东西放这儿。full 是刚倒进去、还冒着尖。 */
  Mc.hamper = (full) => memo('hamper:' + !!full, () => {
    const b = Px.brush(30, 24);
    if (full) {
      const goods = Px.brush(30, 24);
      pour(goods, small('crucian', -1.1, 11), 8, 10); pour(goods, small('carp', -2.0, 11), 13, 9); pour(goods, small('shrimp', -1.5, 9), 5, 12);
      b.put(goods.c, 0, 0);
      b.r(20, 8, 9, 3, WOODD).r(20, 8, 9, 1, WOODL).ell(20.5, 9.5, 1.5, 1.5, '#ecc48a').r(21, 5, 8, 3, WOOD).r(21, 5, 8, 1, '#ecc48a').ell(28, 6.5, 1.5, 1.5, WOODL);
    }
    // 左边一只圆竹筐，右边一只木条箱
    for (let y = 11; y < 23; y++) {
      const cut = y > 21 ? 2 : y > 19 ? 1 : 0;
      for (let x = 1 + cut; x < 17 - cut; x++) b.p(x, y, x > 13 ? WOODD : (Math.floor(x / 2) + y) % 2 ? WOOD : WOODL);
    }
    b.r(0, 10, 18, 2, '#ecc48a').r(0, 12, 18, 1, WOODD).r(1, 17, 16, 1, WOODD);
    b.r(19, 11, 11, 12, WOODD).r(19, 11, 11, 3, WOODL).r(19, 15, 11, 3, WOOD).r(19, 19, 11, 3, WOOD).r(19, 11, 11, 1, '#ecc48a').r(20, 11, 1, 12, WOODD).r(28, 11, 1, 12, WOODD);
    return Px.outline(b.c, PAL.line);
  });

  // ---------- 曲水流觞 ----------
  /** 大堂里绕一圈的水道，贴着地。r 是 G.map.restaurant。返回 { c, x, y }。 */
  Mc.stream = (r) => memo(`stream:${r.stage}:${r.tables.length}`, () => {
    const x0 = r.ox * TILE, y0 = r.oy * TILE, b = Px.brush(r.w * TILE, r.h * TILE);
    const ways = [];
    const lx = 0.4 * TILE, rx = (r.w - 0.4) * TILE, up = 2.5 * TILE, low = 5.5 * TILE, from = 4.5 * TILE;
    ways.push([from, 18, from, up], [lx, up, rx, up], [lx, low, rx, low], [lx, up, lx, low], [rx, up, rx, low]);
    for (const t of r.tables) if (t.y - r.oy < 3) { const x = (t.x - r.ox + 0.5) * TILE; ways.push([x, 2 * TILE + 2, x, up]); }
    const lay = (grow, col) => { for (const [ax, ay, bx, by] of ways) b.r(Math.round(ax) - grow, Math.round(ay) - grow, Math.round(bx - ax) + grow * 2, Math.round(by - ay) + grow * 2, col); };
    lay(5, PAL.line); lay(4, r.stage === 'C' ? '#ece4d6' : '#c9b45a'); lay(3, r.stage === 'C' ? '#a89c8e' : '#8f8a3a'); lay(2, WATER[2]);
    for (const [ax, ay, bx, by] of ways) b.r(Math.round(ax) - 1, Math.round(ay) - 1, Math.round(bx - ax) + 2, Math.round(by - ay) + 2, WATER[1]);
    return { c: b.c, x: x0, y: y0 };
  });
  /** 托着菜漂的小木盘。 */
  Mc.raft = () => memo('raft', () => { const b = Px.brush(12, 6); b.ell(6, 3, 6, 2.6, WOODD).ell(6, 2.4, 5.4, 2, WOODL).ell(6, 2.4, 3.6, 1.2, '#ecc48a'); return Px.outline(b.c, PAL.line); });

  /** 建造面板里「运输线」的小图：到这一级添的那一段。 */
  Mc.linePreview = (lv) => {
    const b = Px.brush(46, 40);
    if (lv === 1) {
      const p = Mc.pipe('preview', [[0.5, 0.9], [2.4, 0.9]]), t = Mc.trestle(18);
      b.put(t, 6, 16).put(t, 27, 16).put(p.c, 0, 6).put(S.fish('crucian', 0, 0), 8, 5).put(S.fish('carp', 0, 1), 24, 4);
    } else if (lv === 5) {
      b.ell(23, 22, 22, 13, PAL.line).ell(23, 22, 21, 12, '#ece4d6').ell(23, 22, 18, 9, WATER[2]).ell(23, 22, 10, 4, '#e0b67c');
      for (const [id, x, y] of [['bream_sushi', 2, 6], ['carp_soup', 26, 6], ['tuna_bowl', 15, 20]]) b.put(Mc.raft(), x + 1, y + 11).put(G.Icons.get(id), x, y);
    } else {
      const items = [[], [], ['sardine', 'crab', 'bream'], ['wood', 'stone', 'wood'], ['veg', 'rice', 'spice']][lv];
      b.line(0, 4, 45, 9, PAL.line).line(0, 3, 45, 8, '#e6cf9a').put(Mc.basket(items), 14, 5);
      b.put(Mc.basket(items.slice(1)), 30, 7);
    }
    return b.c;
  };

  /** 图鉴用。 */
  Mc.gallery = () => {
    const list = [];
    for (const lv of [1, 2, 3, 4, 5]) list.push(['水车' + lv, Mc.wheel(lv, lv % 4, Math.min(3, lv - 1)), 'water']);
    for (const lv of [1, 2, 3, 4, 5]) list.push(['起网机' + lv, Mc.net(lv, lv === 2 ? 4 : lv === 3 ? 2 : 0, Math.min(3, lv - 1)), 'water']);
    list.push(['水槽', Mc.pipe('preview', [[0.5, 0.9], [2.4, 0.9]]).c], ['木脚', Mc.trestle(18)], ['收货筐', Mc.hamper()], ['收货筐满', Mc.hamper(1)], ['索道杆', Mc.post()], ['吊篮', Mc.basket(['sardine', 'crab', 'bream'])], ['木头', Mc.basket(['wood', 'stone', 'wood'])], ['空篮', Mc.basket([])]);
    for (const lv of [1, 2, 3, 4, 5]) list.push(['线' + lv, Mc.linePreview(lv)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
