// 外头玩法的画：要挖的土堆、坡上的亮片、石头和坎、坐的板子、小船，坡道怎么铺在地上。规则在 places/outing.js，动起来的在 view/outing.js。
// 各处自己的样子写在 TownArt.add 的 out 里，没写的用这儿的：
//   mound(v) 要挖的那一处，v 是 0 或 1；soil [色, …] 挖的时候溅起来的
//   gems [[暗, 本, 亮], …] 坡上的亮片，一片挨一片换着颜色；gem([暗, 本, 亮], f) 换个样子画，11×11，f 0–3，不写是圆圆的一颗；rock(v) 坡上的石头，v 是 0–2；ridge [亮, 本, 暗] 横在路上的坎
//   flag(side, done, f) 旗门的一根旗杆，side 0 是左手边那根，done 是穿过去了，f 是飘的两帧
//   board(way) 人底下的，way 是 side（头朝左）、up、down；stand 人站着滑，不写是坐着；dust [色, …] 往后扬起来的；mark [暗, 亮] 滑过去留下的印子
//   lane [亮, 本, 纹, 边, 影] 坡道铺成什么颜色；自己在 land 里画的写 null
//   steed 骑着的脚力：{ draw(step, way) 头朝左，step 0 站着、1–4 迈步, seat 人坐多高（像素）, low(way) 画的底边比人的脚低多少，不写是 3 }
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, T = G.TownArt;
  const A = (G.OutingArt = {});
  const memo = Px.memo(), { out } = Px, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a';

  // ---------- 小东西 ----------
  /** 一个小土堆，露出一角亮的。 */
  const mound = (v) => memo('mound:' + v, () => {
    const b = Px.brush(16, 9), [lt, md, dk] = ['#d9b078', '#b98a54', '#8a6038'];
    b.ell(8, 6, 7, 3, dk).ell(7.5, 5, 6, 3.2, md).ell(6.5, 4, 3.6, 1.8, lt).r(2, 7, 2, 1, md).r(12, 7, 2, 1, dk);
    b.r(8, v ? 1 : 2, 2, 3, '#fff6c8').p(9, v ? 0 : 1, '#ffffff').p(10, 3, '#ffd65a');
    return b.c;
  });
  /** 坡上的一片亮片；f 0–3，转到 3 的时候闪一下。 */
  A.gem = ([dk, md, lt], f) => memo(`gem:${md}:${f}`, () => {
    const b = Px.brush(11, 11);
    b.ell(5.5, 6, 3.4, 4, PAL.line).ell(5.5, 6, 2.5, 3.2, md).r(5, 8, 3, 1, dk).r(7, 5, 1, 3, dk).r(4, 4, 2, 2, lt).p(4, 3 + (f % 2), '#ffffff');
    if (f === 3) b.r(7, 1, 1, 5, '#ffffff').r(5, 3, 5, 1, '#ffffff');
    return b.c;
  });
  const rock = (v) => memo('rock:' + v, () => {
    const b = Px.brush(16, 12), w = 6 + v * 0.7;
    b.ell(8, 7, w, 4.6, '#8a8496').ell(7, 5.4, w * 0.72, 3, '#b4aebc').ell(6, 4.4, w * 0.36, 1.4, '#dcd8e0').r(9, 8, 4, 1, '#6a6478').r(3 + v, 9, 3, 1, '#6a6478');
    return out(b);
  });
  const board = (way) => memo('board:' + way, () => {
    if (way === 'side') return out(Px.brush(22, 5).r(1, 1, 20, 3, WOOD).r(1, 1, 20, 1, PALE).r(0, 0, 2, 2, WOODL).r(6, 2, 1, 2, WOODD).r(15, 2, 1, 2, WOODD));
    const b = Px.brush(12, 13);
    b.r(1, 1, 10, 11, WOOD).r(1, 1, 10, 1, PALE).r(4, 2, 1, 10, WOODD).r(8, 2, 1, 10, WOODD).r(1, way === 'up' ? 0 : 11, 10, 2, WOODL);
    return out(b);
  });
  /** 一条小船，头朝左；up、down 是竖过来的。 */
  A.skiff = (way) => memo('skiff:' + way, () => {
    if (way === 'side') {
      const b = Px.brush(36, 13);
      for (let y = 0; y < 11; y++) { const k = y / 10, x0 = Math.round(1 + 7 * k * k), x1 = Math.round(35 - 5 * k * k); b.r(x0, y + 1, x1 - x0, 1, y < 2 ? WOODL : y < 7 ? WOOD : WOODD); }
      b.r(6, 2, 24, 3, '#5a3a30').r(0, 0, 4, 2, PALE).r(32, 0, 4, 2, PALE).r(13, 2, 9, 2, PALE).r(4, 6, 27, 1, C.lit(WOOD, 0.18));
      return out(b);
    }
    const b = Px.brush(16, 28);
    b.ell(8, 14, 7.4, 13.6, WOOD).ell(8, 14, 5.6, 11.4, '#5a3a30').r(2, 12, 12, 4, PALE).r(2, 15, 12, 1, WOODD).r(way === 'up' ? 7 : 7, way === 'up' ? 0 : 25, 2, 3, PALE);
    return out(b);
  });

  const flag = (side, done, f) => memo(`flag:${side}:${done ? 1 : 0}:${f}`, () => {
    const b = Px.brush(13, 24), [md, lt] = done ? ['#ffd65a', '#fff6c8'] : side ? ['#3f78c8', '#8ab8f0'] : ['#d8453a', '#f28a72'];
    b.r(1, 0, 2, 23, '#f4ead2').r(1, 0, 1, 23, '#ffffff').r(1, 8, 2, 3, md).r(1, 16, 2, 3, md);
    for (let i = 0; i < 9; i++) b.r(3 + i, 1 + Math.round(i * 0.3 + Math.sin(i / 1.6 + f * 2.4) * 0.9), 1, 7 - Math.round(i * 0.55), i % 4 === 3 ? lt : md);
    return out(b);
  });

  const PLAIN = {
    mound, flag, gem: A.gem, soil: ['#d9b078', '#b98a54', '#8a6038'], gems: [['#c98f2e', '#ffd65a', '#fff6c8']], rock, ridge: ['#f4dcae', '#d9b078', '#a87c4a'],
    board, dust: ['#f4e6c4', '#e2c48c', '#fff6dc'], mark: ['rgba(120,84,44,.5)', 'rgba(255,248,220,.6)'], lane: ['#f0d8a4', '#e6c88c', '#d8b674', '#fff0c8', '#a87c4a'], steed: null, stand: false,
  };
  const looks = {};
  /** 这一处的样子，没写的补上。 */
  A.of = (id) => { const look = T.look(id), key = id + look; return looks[key] || (looks[key] = Object.assign({}, PLAIN, T.tint(T.of(id).out || {}, look))); };

  // ---------- 坡道 ----------
  /** 一条坡铺在哪些点上：{ x0, y0, w, h, near(x, y) -> { u 离路中间多远（带正负）, s 往前多少 } | null }。pad 是路外头再算几像素。 */
  A.lane = (id, half, pad) => {
    const L = G.Outing.trail(id), r = half + pad, n = L.len / 2, pts = Array.from({ length: n + 1 }, (_, i) => L.at(i * 2));
    const x0 = Math.floor(Math.min(...pts.map((p) => p.x)) - r), y0 = Math.floor(Math.min(...pts.map((p) => p.y)) - r), w = Math.ceil(Math.max(...pts.map((p) => p.x)) + r) - x0, h = Math.ceil(Math.max(...pts.map((p) => p.y)) + r) - y0;
    const far = new Float32Array(w * h).fill(r * r), who = new Int16Array(w * h).fill(-1);
    pts.forEach((p, i) => {
      const cx = p.x - x0, cy = p.y - y0;
      for (let y = Math.max(0, Math.floor(cy - r)); y < Math.min(h, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r)); x < Math.min(w, cx + r); x++) {
        const d = (x - cx) * (x - cx) + (y - cy) * (y - cy), k = y * w + x;
        if (d < far[k]) { far[k] = d; who[k] = i; }
      }
    });
    return { x0, y0, w, h, near: (x, y) => { const k = (y - y0) * w + x - x0, i = x < x0 || y < y0 || x >= x0 + w || y >= y0 + h ? -1 : who[k]; if (i < 0) return null; const p = pts[i]; return { u: Math.sqrt(far[k]) * ((x - p.x) * p.nx + (y - p.y) * p.ny < 0 ? -1 : 1), s: i * 2, at: p }; } };
  };
  /** 从 (x0, y0) 起 w × h 的一片，逐像素上色，只算画笔的窗里看得见的；fn(x, y) 给颜色 [r, g, b, 浓淡] 或 null。land 里大片的画用这个。 */
  A.patch = (b, x0, y0, w, h, fn) => {
    const l = Math.max(b.x, x0), t = Math.max(b.y, y0), r = Math.min(b.x + b.w, x0 + w), d = Math.min(b.y + b.h, y0 + h);
    if (r > l && d > t) b.put(Px.gen(r - l, d - t, (x, y) => fn(x + l, y + t)), l, t);
  };
  /** 把这一处的坡道铺到底图上：路面压得平平的，隔一截一道浅沟，两边各一道棱。 */
  A.lanes = (b, id) => {
    const { lane } = A.of(id);
    if (!lane) return;
    const [lt, md, rib, edge, shade] = lane.map(C.hex2rgb);
    for (const q of G.TOWNS[id].out.slopes) {
      const f = memo(`lane:${q.id}`, () => A.lane(q.id, q.w, 6));
      A.patch(b, f.x0, f.y0, f.w, f.h, (x, y) => {
        const n = f.near(x, y);
        if (!n) return null;
        const d = Math.abs(n.u) - q.w;
        if (d > 0) return d > 4 ? null : (n.at.ny * n.u < 0) === (d > 2) ? edge : shade;
        return (n.s + Math.round(n.u * n.u / 60)) % 22 < 2 ? rib : Math.abs(Math.abs(n.u) - 9) < 1.5 || G.hash2(x, y) > 0.94 ? lt : md;
      });
    }
  };
  /** 横在路上的坎：一头高起来，过去就飞。nx、ny 是路右手边的方向，w 是路的半宽。 */
  A.ridge = (cols, nx, ny, w) => memo(`ridge:${cols[0]}:${Math.round(nx * 12)}:${Math.round(ny * 12)}:${w}`, () => {
    const n = w * 2 + 16, m = n / 2, b = Px.brush(n, n), tx = ny, ty = -nx, half = w - 2;
    for (let u = -half; u <= half; u += 0.5) for (let t = -9; t <= 4; t += 0.5) {
      const bow = 3 * (u / half) * (u / half), x = m + nx * u + tx * (t - bow), y = m + ny * u + ty * (t - bow);
      b.p(Math.round(x), Math.round(y), t > 1 ? cols[2] : t > -1.5 ? cols[0] : t < -6 && Math.round(u + t) % 2 ? cols[1] : cols[1]);
    }
    return b.c;
  });

  // ---------- 大块的坡、崖 ----------
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], CELL = 32, LAND = 80;      // 天边画到第 80 行为止，往下才铺着地面
  const grain = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  /**
   * 一片高低起伏的沙丘、雪坡，画在 land 里：光从左上来，照着坡朝哪边挑颜色，平的地方不画，露着底下的地面。
   * crests 是几道脊，每道 { at: [[x, y, 高], …], up 迎光那边铺多宽, down 背光那边铺多宽, edge: false 不描脊线 }，叠着的地方谁高算谁的，三十以下的矮坡颜色淡；哪一点想宽些窄些，接着写第四、第五个数盖掉 up、down；
   * cols [暗, …, 平, …, 亮] 单数个，正中那个是平地的颜色；o.rim 脊线的颜色；o.wave(x, y, d, tone) 波纹：往暗里拨 -1、往亮里拨 1、不动 0，d 是离脊多远，tone 是眼下多亮；
   * o.sky(x) 山顶露在天边前头，从哪一行起是山，再往上不画。
   */
  A.relief = (b, crests, cols, o) => {
    const ink = cols.map(C.hex2rgb), rim = C.hex2rgb(o.rim), mid = (cols.length - 1) / 2, segs = [];
    crests.forEach((c, k) => { for (let i = 1; i < c.at.length; i++) { const [ax, ay, ah, au = c.up, ad = c.down] = c.at[i - 1], [bx, by, bh, bu = c.up, bd = c.down] = c.at[i], dx = bx - ax, dy = by - ay; segs.push({ c, k, ax, ay, ah, au, ad, dx, dy, dh: bh - ah, du: bu - au, dd: bd - ad, wide: Math.max(au, ad, bu, bd), n: dx * dx + dy * dy, sun: dx * 0.8 - dy * 0.6 }); } });
    const far = (s, x, y) => { const t = G.clamp(((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.n, 0, 1); return Math.hypot(x - s.ax - s.dx * t, y - s.ay - s.dy * t); };
    const cells = {};                            // 一小块一小块先挑出够得着的几段，一个点一个点算的时候就快
    const near = (cx, cy) => cells[cx + ',' + cy] || (cells[cx + ',' + cy] = (() => {
      const r = CELL * 0.71, d = segs.map((s) => far(s, (cx + 0.5) * CELL, (cy + 0.5) * CELL)), least = crests.map((_, k) => Math.min(...d.filter((_, i) => segs[i].k === k)));
      return segs.filter((s, i) => d[i] - r <= least[s.k] + r && d[i] - r < s.wide);
    })());
    let at = null, cx = NaN, cy = NaN;
    A.patch(b, b.x, b.y, b.w, b.h, (x, y) => {
      if (x >> 5 !== cx || y >> 5 !== cy) at = near(cx = x >> 5, cy = y >> 5);
      if (!at.length || (o.sky && y < o.sky(x))) return null;
      const best = [];
      for (const s of at) {
        const t = G.clamp(((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.n, 0, 1), ex = x - s.ax - s.dx * t, ey = y - s.ay - s.dy * t, d = Math.hypot(ex, ey), was = best[s.k];
        if (was === undefined || d < was.d) best[s.k] = { d, s, t, ex, ey };
      }
      let top = 0, tone = 0, dist = 0, crest = false;
      for (const q of best) {
        if (!q) continue;
        const { s, d, t } = q, lit = (q.ex * s.dy - q.ey * s.dx > 0) === (s.sun > 0), u = d / (lit ? s.au + s.du * t : s.ad + s.dd * t), tall = s.ah + s.dh * t;      // 迎光还是背光：看在脊的哪一边
        if (u >= 1) continue;
        const z = tall * (1 - u) * (1 - u);
        if (z <= top) continue;
        const deep = Math.min(1, tall / 30);
        top = z; dist = d; tone = (lit ? deep : -deep) * (1 - u) * (0.45 + 0.55 * Math.abs(s.sun) / Math.sqrt(s.n)); crest = d < 1.4 && tall > 20 && s.c.edge !== false;
      }
      if (!top) return null;
      if (crest || (o.sky && y < o.sky(x) + 2 && tone > 0.1)) return rim;
      const k = G.clamp(Math.floor(mid + tone * mid + (o.wave ? o.wave(x, y, dist, tone) : 0) + grain(x, y)), 0, cols.length - 1);
      return k === mid && y >= LAND ? null : ink[k];
    });
  };
  /** 一条弯弯的线，0 到 1 之间，cell 是多宽一个弯。 */
  const sway = (x, cell, seed) => { const i = Math.floor(x / cell), t = x / cell - i, a = G.hash2(i, seed); return a + (G.hash2(i + 1, seed) - a) * t * t * (3 - 2 * t); };
  /**
   * 一面朝南的崖，画在 land 里：从 (x0, top) 到 (x1, foot)，一根一根石柱挨着，柱子左边亮右边暗，横着一层一层的岩，脚下压一道影子。
   * cols [缝, 暗, 半暗, 本, 亮, 顶上的亮边]；o.seed 换个样子，o.lay 一层岩多厚，o.wide 一根柱子多宽，o.shade 脚下影子什么颜色。
   */
  A.bluff = (b, x0, top, x1, foot, cols, o) => {
    const ink = cols.map(C.hex2rgb), { seed = 1, lay = 9, wide = 20, shade: [sr, sg, sb] = [92, 54, 32] } = o || {}, posts = [], of = new Uint16Array(x1 - x0 + 8);
    for (let x = x0 - 4, i = 0; x < x1 + 4; i++) {
      const h = (k) => G.hash2(i, seed + k), w = Math.round(wide * (0.4 + h(0) * h(0) * 1.7)), back = h(4) < 0.36 ? 1 : 0;      // back 缩在后头的，暗一档，脚也高一截
      of.fill(i, x - x0 + 4, x - x0 + 4 + w);
      posts.push({ x, w, back, t: top + Math.round(h(1) * 9 - 3), f: foot - Math.round(h(2) * 4) - back * 5, off: h(3) * 4 });
      x += w;
    }
    A.patch(b, x0, top - 5, x1 - x0, foot - top + 11, (x, y) => {
      const bend = Math.round(sway(y + x * 0.2, 15, seed + 9) * 3 - 1.5), q = posts[of[G.clamp(x + bend - x0 + 4, 0, of.length - 1)]], l = x + bend - q.x, r = q.w - 1 - l, e = Math.min(x - x0, x1 - 1 - x);
      const t = q.t + (l < 2 || r < 2 ? 2 : l < 4 || r < 3 ? 1 : 0) + (e < 9 ? Math.round((9 - e) * (9 - e) * 0.16) : 0);
      if (y < t) return null;
      if (y >= q.f) return y < q.f + 6 ? [sr, sg, sb, 120 - (y - q.f) * 19] : null;
      if (y < t + 2) return ink[5];
      if (l < 1) return ink[0];
      const v = (y + q.off + sway(x, 80, seed + 4) * 14) / lay, i = Math.floor(v), k = (v - i) * lay, n = G.hash2(i * 3 + q.x, seed), band = (G.hash2(i, seed + 8) - 0.5) * 1.1 + sway(x, 64, seed + 6) * 1.2 - 0.6;
      let c = y < t + 4 ? 1.3 : l < 3 ? 4 : l < q.w * 0.5 ? 3.1 : l < q.w * 0.74 ? 2.3 : 1.2;
      if (n > 0.3 && l < q.w * (0.35 + n * 0.75)) c += k < 1 ? -1.3 : k < 2 ? 0.8 : 0;      // 岩层：一道暗、底下一道亮，断断续续
      return ink[G.clamp(Math.floor(c + band - q.back * 0.8 - (y - t) / (q.f - t) * 0.5 + grain(x, y) * 0.8), 0, 4)];
    });
  };

  // ---------- 摆到地图上 ----------
  Object.assign(T.COMMON, {
    dig: (o, t) => A.of(G.map.town).mound(Math.floor(t * 1.6 + o.x * 0.37) % 3 === 0 ? 1 : 0),
    wild: (o) => G.Icons.get(o.item),
    skiff: () => A.skiff('side'),
  });

  G.Icons.define('slide', (b) => b.line(0, 4, 13, 11, '#e6c88c').line(0, 5, 13, 12, '#c98f5a').line(0, 6, 13, 13, '#a87c4a').ell(6, 2.6, 2.4, 2.4, '#f2c9a0').r(4, 0, 5, 2, '#5a3a30').r(4, 4, 4, 3, '#d8503e').line(8, 5, 11, 7, '#d8503e').line(3, 7, 9, 10, WOODD).p(1, 1, '#fff6dc').p(0, 2, '#fff6dc').p(12, 6, '#fff6dc'));
  G.Icons.define('shovel', (b) => b.line(11, 0, 5, 7, WOODL).line(12, 1, 6, 8, WOOD).r(10, 0, 4, 2, WOODD).ell(3.6, 9.6, 3.2, 3.4, PAL.iron).ell(3, 9, 1.8, 2, '#c9c4d0'));
  G.Icons.define('journal', (b) => b.r(1, 1, 12, 12, '#8a4a3a').r(1, 1, 2, 12, '#5f3030').r(4, 3, 7, 6, '#fff3dc').r(5, 4, 5, 4, '#7ecbe0').ell(9, 7, 2, 1.4, '#7fbf5a').r(5, 10, 5, 1, '#e8c98a').p(8, 5, '#ffd65a'));

  A.gallery = () => [['要挖的', mound(0), 'sand'], ['亮片', A.gem(PLAIN.gems[0], 3), 'sand'], ...[0, 1, 2].map((v) => ['坡上石', rock(v), 'sand']), ...['side', 'down', 'up'].map((w) => ['滑板', board(w), 'sand']), ...['side', 'down'].map((w) => ['小船', A.skiff(w)]), ['旗杆', flag(0, false, 0), 'sand'], ['坎', A.ridge(PLAIN.ridge, 0, 1, 26), 'sand']];
})(globalThis.G = globalThis.G || {});
