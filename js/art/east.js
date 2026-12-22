// 村口外头的美术：跨着大路的门楼、东山路口的落石、山崖、伐木风车、采石吊架、没修路时罩着山的雾。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, K = G.Objects.kit;
  const E = (G.East = {});
  const TILE = G.TILE;
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a';
  const ROCK = PAL.stone, ROCKL = C.lit(PAL.stone, 0.4), ROCKD = C.dim(PAL.stone, 0.3);

  /** 一块大石头。 */
  function boulder(b, x, y, rx, ry, col) {
    const c = col || ROCK;
    b.ell(x, y, rx, ry, c).ell(x - rx * 0.3, y - ry * 0.35, rx * 0.5, ry * 0.4, C.lit(c, 0.4)).ell(x + rx * 0.3, y + ry * 0.5, rx * 0.6, ry * 0.35, C.dim(c, 0.28));
    b.line(Math.round(x + 1), Math.round(y - ry * 0.7), Math.round(x + 2), Math.round(y + ry * 0.2), C.dim(c, 0.4));
  }
  /** 小灯笼：挂绳在上头正中。 */
  function lantern(b, x, y, col) {
    b.r(x, y - 2, 1, 2, WOODD).r(x - 1, y, 3, 1, '#e8b23a').ell(x + 0.5, y + 3.5, 3.4, 3, col || '#e2483a').r(x - 1, y + 2, 1, 3, C.lit(col || '#e2483a', 0.45)).r(x - 1, y + 6, 3, 1, '#e8b23a').p(x, y + 8, '#e8b23a');
  }

  // ---------- 门楼 ----------
  /** 大路从它底下东西穿过去：看见的是南边的山墙，上头是一左一右两面坡的瓦顶。底边对着第 24 行底。 */
  E.gate = () => memo('gate', () => {
    const W = 60, wallH = 27, deep = 64, rise = 15, H = rise + deep + wallH, b = Px.brush(W, H);
    const mid = W / 2, x0 = 6, roof = '#5f8f8a', dk = C.dim(roof, 0.28), lt = C.lit(roof, 0.28);
    const lift = (x) => Math.round(rise * (1 - Math.abs(x + 0.5 - mid) / mid));
    // 门洞的暗处：路从左右两边钻进去
    b.r(1, H - 42, 7, 30, '#3a2a36').r(W - 8, H - 42, 7, 30, '#3a2a36');
    // 南山墙：石脚、灰墙、木架，正中一块匾
    const wy = H - wallH;
    b.r(x0, wy - 2, W - 12, wallH + 2, '#f2e2c0');
    for (let x = x0; x < W - x0; x++) b.r(x, wy - lift(x), 1, lift(x) + 1, '#ead6ae');
    K.bricks(b, x0, H - 9, W - 12, 9, '#cfc6ba', '#a89c8e');
    b.r(x0, wy - 1, W - 12, 3, WOODD).r(x0, wy - 1, W - 12, 1, WOOD).r(x0, wy, 3, wallH - 9, WOODD).r(W - x0 - 3, wy, 3, wallH - 9, WOODD).r(x0, H - 10, W - 12, 1, WOODD);
    b.r(mid - 11, wy + 4, 22, 11, PAL.line).r(mid - 10, wy + 5, 20, 9, '#7a3326').r(mid - 10, wy + 5, 20, 1, '#a04a34');
    for (const [dx, dy, w, h] of [[-7, 7, 5, 1], [-5, 6, 1, 6], [-7, 9, 5, 1], [-7, 11, 5, 1], [2, 6, 1, 6], [2, 7, 5, 1], [6, 7, 1, 5], [4, 6, 1, 5], [2, 11, 5, 1]]) b.r(mid + dx, wy + dy, w, h, '#ffe27a');      // 匾上两个字，远看像那么回事
    b.ell(mid, wy - 6, 4.5, 4, WOODD).ell(mid, wy - 6, 3.2, 2.8, '#ffe9a8').r(mid - 1, wy - 10, 1, 8, WOODD).r(mid - 4, wy - 7, 8, 1, WOODD);
    // 两面坡：左边迎光，右边背光；瓦垄顺着坡往下淌
    for (let x = 0; x < W; x++) {
      const up = lift(x), left = x < mid, k = Math.floor(Math.abs(x + 0.5 - mid) / 4);
      const base = left ? roof : C.dim(roof, 0.14);
      for (let y = 0; y < deep; y++) {
        const yy = rise - up + y, on = (y + (k % 2) * 3) % 6;
        const seam = Math.floor(Math.abs(x + 0.5 - mid)) % 4 === 3;
        b.p(x, yy, seam ? dk : on === 0 ? (left ? lt : roof) : on === 5 ? C.dim(base, 0.14) : base);
      }
      b.r(x, rise - up + deep, 1, 3, x % 4 === 3 ? WOODD : WOODL);                  // 檐口的滴水
    }
    b.r(mid - 2, 0, 4, deep + 2, C.lit(roof, 0.42)).r(mid + 1, 0, 1, deep + 2, dk).r(mid - 3, 0, 6, 2, lt).r(mid - 3, deep, 6, 3, '#e8b23a').p(mid - 3, deep, '#fff6c8');
    lantern(b, x0 + 8, wy + 3); lantern(b, W - x0 - 9, wy + 3);
    return Px.outline(b.c, PAL.line);
  });

  // ---------- 东山路口的落石 ----------
  E.slide = () => memo('slide', () => {
    const b = Px.brush(46, 34);
    boulder(b, 10, 24, 9, 8.5); boulder(b, 34, 25, 10, 8, '#b8aea2'); boulder(b, 22, 18, 9, 8.5); boulder(b, 23, 28, 6, 4.5, '#b8aea2');
    b.line(3, 12, 30, 25, WOODD).line(3, 13, 30, 26, WOOD).line(3, 14, 30, 27, WOODD);                      // 砸断的树
    b.ell(5, 11, 5, 4, '#6f9a4a').ell(3, 9, 3, 2.5, '#8fbf5a');
    b.r(38, 6, 2, 18, WOODD).r(31, 2, 15, 10, WOODL).r(31, 2, 15, 1, PALE).r(31, 11, 15, 1, WOODD);         // 「修路」的牌子：一把镐
    b.line(35, 9, 41, 4, WOODD).line(37, 3, 43, 6, PAL.iron).line(37, 4, 42, 7, PAL.iron);
    return Px.outline(b.c, PAL.line);
  });

  /** 建造面板里「东山路」的小图：1 上山，2 去大漠，3 去雪岭。 */
  E.road = (lv) => memo('road:' + lv, () => {
    const b = Px.brush(40, 34), sky = ['', '#bfe3ea', '#f7dca0', '#b9cfe6'][lv], land = ['', '#8fc65a', '#e8c06a', '#f2f7fb'][lv], hill = ['', '#5f9a42', '#d39a4a', '#8fa8c0'][lv];
    b.r(0, 0, 40, 34, sky);
    for (let x = 0; x < 40; x++) b.r(x, Math.round(15 - 6 * Math.sin(x / 7 + lv) - 3 * Math.sin(x / 3.1)), 1, 20, hill);
    if (lv === 3) for (let x = 0; x < 40; x++) { const y = Math.round(15 - 6 * Math.sin(x / 7 + lv) - 3 * Math.sin(x / 3.1)); b.r(x, y, 1, 4 + (x % 3), '#ffffff'); }
    if (lv === 2) b.ell(31, 6, 3.5, 3.5, '#fff6c8');
    b.r(0, 20, 40, 14, land);
    for (let y = 20; y < 34; y++) { const c = 20 + Math.round(6 * Math.sin((34 - y) / 4)), half = 1 + (y - 20) * 0.55; b.r(Math.round(c - half), y, Math.round(half * 2), 1, '#d9b27c').r(Math.round(c - half), y, 1, 1, '#a8824f'); }
    return Px.outline(b.c, PAL.line);
  });

  // ---------- 山崖 ----------
  /** 采石场背后的一面石崖，w 格宽、2 格高，上头长着草。 */
  E.cliff = (w) => memo('cliff:' + w, () => {
    const W = w * TILE, H = 34, b = Px.brush(W, H);
    for (let x = 0; x < W; x++) {
      const top = 3 + Math.round(2 * Math.sin(x / 13) + Math.sin(x / 5.3 + 2)), low = H - 1 - Math.round(1.5 + 1.5 * Math.sin(x / 9 + 1));
      for (let y = top; y < low; y++) {
        const col = Math.floor((x + 3 * Math.sin(y / 5)) / 15), k = G.hash2(col, Math.floor((y + col * 5) / 11));
        const seam = Math.floor(x + 3 * Math.sin(y / 5)) % 15 === 0 || (y + col * 5) % 11 === 0;
        b.p(x, y, y < top + 6 ? (y < top + 3 ? '#8fc65a' : '#5f9a42') : seam ? ROCKD : k < 0.33 ? ROCKL : k < 0.7 ? ROCK : C.dim(ROCK, 0.12));
      }
      if (G.hash2(x, 3) < 0.3) b.r(x, top + 6, 1, 3, '#5f9a42');
    }
    return Px.outline(b.c, PAL.line);
  });

  // ---------- 伐木风车 ----------
  const SAWS = [null,
    { arm: 15, sail: '#f4ead2', cap: PAL.thatch, style: 'thatch', wall: '#b98952' },
    { arm: 17, sail: '#fff3dc', cap: '#a8703f', style: 'tile', wall: '#c89a62' },
    { arm: 19, sail: '#ffd9a0', cap: '#d8604a', style: 'tile', wall: '#d2a76a', two: true },
    { arm: 21, sail: '#bfe0ea', cap: '#4f8fb8', style: 'tile', wall: '#e0b67c', two: true },
    { arm: 22, sail: '#ffe9a8', cap: '#3f8f86', style: 'tile', wall: '#f0dcb4', two: true, gold: true },
  ];
  /** 一垛锯好的木头：n 根，三层码着，露出一圈圈的木纹。底边是 y。 */
  function pile(b, x, y, n) {
    const rows = n > 6 ? [4, 3, 2] : n > 3 ? [3, 2] : [n];
    rows.forEach((k, r) => { for (let i = 0; i < k; i++) { const cx = x + i * 6 + r * 3 + 3, cy = y - 3 - r * 5; b.ell(cx, cy, 3, 3, PALE).ell(cx, cy, 1.8, 1.8, WOODL).p(Math.round(cx) - 1, Math.round(cy) - 1, WOODD); } });
  }
  /** step 0–5 是风车转到哪、锯子走到哪；full 0–3 是木头垛多高。 */
  E.mill = (lv, step, full) => memo(`mill:${lv}:${step}:${full}`, () => {
    const m = SAWS[lv], W = 82, H = 82, b = Px.brush(W, H), base = H - 2;
    // 工棚：四根柱子一面坡，里头架着锯
    const sx = 30, sw = 48, top = base - 34;
    b.r(sx + 2, top + 8, sw - 4, 20, '#4a3440');
    if (m.two) b.r(sx + 2, top + 8, sw - 4, 4, '#5a4250');
    b.r(sx + 3, base - 9, sw - 22, 3, WOODD).r(sx + 5, base - 6, 2, 6, WOODD).r(sx + sw - 24, base - 6, 2, 6, WOODD);      // 锯台
    const cut = step * 3;
    b.r(sx + 1 + cut % 9, base - 14, 26, 5, WOOD).r(sx + 1 + cut % 9, base - 14, 26, 1, WOODL).ell(sx + 2 + cut % 9, base - 11.5, 2, 2.5, PALE);      // 正在锯的木头
    for (const at of m.two ? [sx + 11, sx + 19] : [sx + 15]) b.r(at, base - 21 + (step % 2) * 3, 2, 14, m.gold ? '#ffe27a' : '#e4eef4').r(at + 1, base - 21 + (step % 2) * 3, 1, 14, '#8fa0b0');
    for (let i = 0; i < 5; i++) b.p(sx + 12 + ((i * 5 + step * 3) % 14), base - 4 + (i % 4), '#f4dfa8');                    // 锯末
    for (const x of [sx + 1, sx + sw - 4]) b.r(x, top + 6, 3, base - top - 6, WOOD).r(x, top + 6, 1, base - top - 6, WOODL);
    K.roofAt(b, sx - 3, top - 4, sw + 6, 14, 4, m.cap, m.style);
    pile(b, sx + sw - 24, base, [0, 3, 6, 9][full]);
    // 风车塔
    const tx = 17, ty = base - 44;
    for (let y = ty; y < base; y++) { const half = Math.round(7 + (y - ty) / 10); b.r(tx - half, y, half * 2, 1, (y - ty) % 5 === 4 ? C.dim(m.wall, 0.25) : m.wall).r(tx - half, y, 2, 1, C.lit(m.wall, 0.25)).r(tx + half - 2, y, 2, 1, C.dim(m.wall, 0.3)); }
    K.roofAt(b, tx - 10, ty - 9, 20, 11, 7, m.cap, m.style);
    K.doorAt(b, tx - 4, base - 12, 8, 12, '#7a4c2c');
    if (m.gold) b.r(tx - 1, ty - 12, 3, 3, '#ffe27a').p(tx, ty - 13, '#fff6c8');
    const body = Px.outline(b.c, PAL.line);
    // 四片风帆，盖在塔前头
    const f = Px.brush(body.width, body.height), cx = tx + 1, cy = ty + 5;
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + step * Math.PI / 12 + 0.12, ux = Math.cos(a), uy = Math.sin(a);
      for (let k = 4; k < m.arm; k += 0.5) for (let q = 0; q <= 5.5; q += 0.5) f.p(Math.round(cx + ux * k - uy * q), Math.round(cy + uy * k + ux * q), q > 4.8 || k < 4.6 || k > m.arm - 0.8 ? WOODD : (Math.floor(k / 4) + Math.floor(q / 3)) % 2 ? m.sail : C.dim(m.sail, 0.08));
      for (let k = 0; k < m.arm + 1; k += 0.5) f.p(Math.round(cx + ux * k), Math.round(cy + uy * k), WOOD);
    }
    f.ell(cx, cy, 2.4, 2.4, m.gold ? '#ffe27a' : WOODD);
    const all = Px.brush(body.width + 2, body.height + 2);
    all.put(body, 1, 1).put(Px.outline(f.c, PAL.line), 0, 0);
    all.c.left = 9; all.c.down = 0;
    return all.c;
  });

  // ---------- 采石吊架 ----------
  const RIGS = [null,
    { mast: 44, pole: WOOD }, { mast: 48, pole: WOOD, tread: true }, { mast: 52, pole: '#b3703a', tread: true, cart: true },
    { mast: 56, pole: '#b3703a', tread: true, cart: true, deck: '#cfc6ba' }, { mast: 58, pole: '#c98a3a', tread: true, cart: true, deck: '#d9d0c0', gold: true },
  ];
  /** step 0–5：石头吊起来、放下去；踩轮跟着转。 */
  E.rig = (lv, step, full) => memo(`rig:${lv}:${step}:${full}`, () => {
    const m = RIGS[lv], W = 82, H = 82, b = Px.brush(W, H), base = H - 2;
    // 采到一半的石坑：切得方方正正的石面
    for (const [x, y, w, h] of [[2, base - 26, 24, 20], [18, base - 18, 18, 14]]) {
      b.r(x, y, w, h, ROCK).r(x, y, w, 4, ROCKL).r(x, y + 4, w, 1, ROCKD).r(x + w - 3, y + 4, 3, h - 4, ROCKD);
      for (let i = 1; i * 7 < h; i++) b.r(x, y + 4 + i * 7, w, 1, ROCKD);
      for (let i = 1; i * 8 < w; i++) b.r(x + i * 8 - (i % 2) * 3, y + 5, 1, 6, ROCKD);
    }
    if (m.deck) K.bricks(b, 26, base - 6, 54, 6, m.deck, '#a89c8e'); else b.r(28, base - 3, 48, 3, WOODD).r(28, base - 4, 48, 1, WOODL);
    // 桅杆和吊臂
    const mx = 48, my = base - 5, tip = my - m.mast, ax = 14, ay = tip + 14;
    b.line(mx - 13, my, mx, tip + 4, WOODD).line(mx - 12, my, mx + 1, tip + 4, m.pole).line(mx + 13, my, mx, tip + 4, WOODD).line(mx + 12, my, mx - 1, tip + 4, m.pole);
    b.r(mx - 1, tip, 3, m.mast, m.pole).r(mx - 1, tip, 1, m.mast, C.lit(m.pole, 0.3)).r(mx - 9, my - 15, 19, 2, WOODD);
    b.line(mx, my - 12, ax, ay, WOODD).line(mx, my - 13, ax, ay - 1, m.pole).line(mx, my - 14, ax, ay - 2, C.lit(m.pole, 0.3));
    b.line(mx, tip + 1, ax, ay - 1, '#e6cf9a');
    b.ell(mx + 0.5, tip + 1, 2.5, 2.5, m.gold ? '#ffe27a' : PAL.iron).ell(ax, ay, 2.6, 2.6, m.gold ? '#ffe27a' : PAL.iron);
    // 吊着的石头
    const down = [18, 12, 6, 3, 6, 12][step], sy = ay + down;
    b.r(ax, ay + 2, 1, down - 1, '#e6cf9a').line(ax, sy, ax - 5, sy + 4, '#e6cf9a').line(ax, sy, ax + 5, sy + 4, '#e6cf9a');
    b.r(ax - 6, sy + 4, 13, 8, ROCK).r(ax - 6, sy + 4, 13, 2, ROCKL).r(ax - 6, sy + 11, 13, 1, ROCKD).r(ax + 5, sy + 5, 2, 6, ROCKD).r(ax - 1, sy + 4, 2, 8, '#e6cf9a');
    // 踩轮：人在里头走，带着绞盘
    if (m.tread) {
      const cx = mx + 14, cy = my - 9, r = 10;
      for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2; b.r(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 2, 2, a < 24 ? WOODD : WOODL); }
      for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3 + step * Math.PI / 18; b.line(cx, cy, Math.round(cx + Math.cos(t) * (r - 1)), Math.round(cy + Math.sin(t) * (r - 1)), WOOD); }
      b.ell(cx + 0.5, cy + 0.5, 2, 2, m.gold ? '#ffe27a' : WOODD);
    }
    if (m.cart) {
      const x = 28 + [0, 1, 2, 3, 2, 1][step];
      b.r(24, base - 2, 30, 1, PAL.iron).r(x, base - 11, 15, 7, WOOD).r(x, base - 11, 15, 1, PALE).r(x, base - 5, 15, 1, WOODD).ell(x + 3.5, base - 3, 2.4, 2.4, PAL.iron).ell(x + 11.5, base - 3, 2.4, 2.4, PAL.iron);
      b.ell(x + 4, base - 12, 3, 2.4, ROCK).ell(x + 10, base - 12.5, 3.4, 2.8, ROCKL);
    }
    // 码好的石头
    const stack = [[0, 0], [9, 0], [4, 1], [-5, 1], [1, 2], [-3, 0]].slice(0, [0, 2, 4, 6][full]);
    for (const [dx, r] of stack) b.r(66 + dx - 5, base - 7 - r * 6, 9, 6, ROCK).r(66 + dx - 5, base - 7 - r * 6, 9, 2, ROCKL).r(66 + dx - 5, base - 2 - r * 6, 9, 1, ROCKD).r(66 + dx + 3, base - 6 - r * 6, 1, 5, ROCKD);
    const c = Px.outline(b.c, PAL.line);
    c.left = 9;
    return c;
  });

  // ---------- 雾 ----------
  /** 罩住东山的雾：w×h 像素，左边和下边毛茸茸的。layer 0 是底，1 是上头飘着的一层。 */
  E.fog = (w, h, layer) => memo(`fog:${w}:${h}:${layer}`, () => {
    const pad = 22, b = Px.brush(w + pad, h + pad), tone = layer ? ['#f6fafc', '#e6eff4'] : ['#e2ebf0', '#cfdde6'];
    const puff = (x, y, r, i) => b.ell(x, y, r, r * 0.72, tone[1]).ell(x - r * 0.12, y - r * 0.16, r * 0.86, r * 0.58, tone[0]).ell(x - r * 0.3, y - r * 0.32, r * 0.3, r * 0.16, i % 3 ? tone[0] : '#ffffff');
    if (!layer) {
      b.r(pad, 0, w, h, tone[0]);
      for (let i = 0; i < 90; i++) puff(pad + 10 + G.hash2(i, 5) * w, G.hash2(i, 9) * h, 12 + G.hash2(i, 13) * 18, i);
      for (let y = 0, i = 0; y < h + 6; y += 11, i++) puff(pad + 3 - G.hash2(i, 21) * 7, y, 11 + G.hash2(i, 23) * 7, i);
      for (let x = pad, i = 0; x < w + pad; x += 12, i++) puff(x, h + 2 + G.hash2(i, 31) * 7, 11 + G.hash2(i, 33) * 6, i);
    } else for (let i = 0; i < 26; i++) puff(pad + 24 + G.hash2(i, 45) * (w - 40), 8 + G.hash2(i, 49) * (h - 14), 10 + G.hash2(i, 53) * 13, i);
    b.c.pad = pad;
    return b.c;
  });

  /** 图鉴用。 */
  E.gallery = () => {
    const list = [['门楼', E.gate()], ['落石', E.slide()], ['石崖', E.cliff(6)]];
    for (const lv of [1, 2, 3, 4, 5]) list.push(['伐木' + lv, E.mill(lv, lv, Math.min(3, lv - 1))]);
    for (const lv of [1, 2, 3, 4, 5]) list.push(['采石' + lv, E.rig(lv, lv, Math.min(3, lv - 1))]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
