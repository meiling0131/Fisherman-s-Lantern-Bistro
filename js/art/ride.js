// 路上：坐车、坐船去邻镇和回村那几秒的画面，还有驿站面板上各镇的小画。
// 用法：G.RideArt.draw(g, W, H, v)，v.l = { to 去哪个镇, back 是不是往回走, mate 阿舟是不是也在 }，别的和 scenery.js 一样。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, O = G.Objects, A = G.TownArt, K = A.kit;
  const V = (G.RideArt = {});
  const memo = Px.memo(), { out } = Px;
  const WOOD = PAL.wood, WOODD = PAL.woodDark;
  const LONG = 240;                              // 一条布景多长，走完接着从头来
  const SPEED = 74;                              // 路往后退多快（像素/秒）
  const TURN = [0.7, 1.9];                       // 第几秒起、到第几秒，景色从一头换到另一头

  // ---------- 马和车，朝右走 ----------
  /** 马，40 × 36；f 是迈步的四帧。 */
  const horse = (f) => memo('horse:' + f, () => {
    const b = Px.brush(42, 36), fur = '#b0683a', lt = '#cb8450', dk = '#874c2a', mane = '#54301f', up = f % 2;
    const leg = (x, k, c) => {
      const mid = x + k, foot = x + k * 1.5 - (k < 0 ? 1.5 : 0);
      for (const d of [0, 1, 2]) b.line(x + d, 18 + up, Math.round(mid) + Math.min(d, 1), 26 + up, c);
      for (const d of [0, 1]) b.line(Math.round(mid) + d, 26 + up, Math.round(foot) + d, 33 - (k > 0 && up ? 1 : 0), c);
      b.r(Math.round(foot) - 1, 33 - (k > 0 && up ? 1 : 0), 4, 2, mane);
    };
    const k = [3.4, 1, -3.4, -1][f];
    leg(13, -k, dk); leg(26, k, dk);
    b.line(8, 12 + up, 4, 16 + up, mane).line(8, 13 + up, 4, 18 + up, mane).line(4, 16 + up, 3, 24 + up, mane).line(5, 17 + up, 4, 25 + up, mane).line(3, 18 + up, 2, 22 + up, mane);      // 尾巴
    b.ell(19, 15 + up, 11.5, 6, fur).ell(18, 12.5 + up, 9.5, 3, lt).ell(20, 19 + up, 9, 2, dk);
    leg(10, k, fur); leg(28, -k, fur);
    for (let i = 0; i < 8; i++) b.line(24 + i, 15 + up, 30 + Math.round(i * 0.62), 4 + up, i < 2 ? dk : i < 5 ? fur : lt);      // 脖子
    b.ell(34.5, 5 + up, 4.6, 3.6, fur).ell(38, 7.5 + up, 2.9, 2.3, lt).ell(34, 3.6 + up, 3, 1.6, lt).r(31, -1 + up, 2, 4, fur).r(33, 0 + up, 1, 3, dk);      // 头
    b.line(24, 12 + up, 30, 1 + up, mane).line(25, 12 + up, 31, 1 + up, mane).line(23, 13 + up, 28, 4 + up, mane).r(32, 1 + up, 3, 2, mane);      // 鬃毛
    b.p(36, 4 + up, PAL.line).p(40, 7 + up, dk).r(36, 6 + up, 1, 4, '#d2453a').r(30, 9 + up, 7, 1, '#d2453a').line(24, 18 + up, 27, 11 + up, '#d2453a').r(16, 9 + up, 3, 12, '#d2453a').r(16, 9 + up, 3, 1, '#f08a6a');      // 笼头和肚带
    return out(b);
  });
  /** 篷车，朝右；turn 是车轮转到第几格。 */
  const wagon = (turn) => memo('wagon:' + turn, () => {
    const b = Px.brush(44, 40);
    K.wagon(b, 6, 2, '#fff0d4', -turn * Math.PI / 16);
    return Px.flipX(out(b));
  });

  // ---------- 两边的景 ----------
  const SEASON = { autumn: ['#b3a24c', '#c2b04a', '#8f9a5a'], snow: ['#e9f1f8', '#dbe6f0', '#b9cbdc'], spring: ['#8cc05c', '#7fb653', '#93b98a'], summer: ['#6cae4e', '#5fa145', '#7aa97c'], '': ['#84ba58', '#78ae50', '#8ab284'] };
  /** 路面：一条土路，上下各一道边，散着小石子。 */
  function road(b, y, col, edge, dot) {
    b.r(0, y, b.w, 15, col).r(0, y, b.w, 1, edge).r(0, y + 14, b.w, 1, C.dim(col, 0.22));
    for (let i = 0; i < 46; i++) b.r(Math.floor(G.hash2(i, 51) * b.w), y + 2 + Math.floor(G.hash2(i, 53) * 11), 1 + (i % 3 ? 0 : 1), 1, dot);
    for (const k of [5, 10]) for (let x = 0; x < b.w; x++) if (G.hash2(x >> 2, k) < 0.72) b.p(x, y + k, C.dim(col, 0.1));      // 车辙
  }
  const WATER = ['#8ed0da', '#5fb2c6', '#4a9cb6'];
  /** 水面：从 y 一直铺到底，一道一道细波纹；tones 是 [亮, 本, 暗]。坐船去的地方，那一头的景也用它。 */
  function river(b, y, tones = WATER) {
    b.r(0, y, b.w, b.h - y, tones[1]).r(0, y, b.w, 1, tones[0]);
    for (let k = y + 14; k < b.h; k += 2) b.r(0, k, b.w, 2, C.mix(tones[1], tones[2], Math.min(1, (k - y - 14) / 26)));
    for (let i = 0; i < b.w * (b.h - y) / 70; i++) {
      const n = 3 + Math.floor(G.hash2(i, 91) * 7), x = Math.floor(G.hash2(i, 93) * (b.w - n)), k = Math.pow(G.hash2(i, 95), 1.3);
      b.r(x, y + 2 + Math.floor(k * (b.h - y - 3)), n, 1, i % 3 ? C.dim(tones[2], 0.06) : tones[0]);
    }
  }
  /** 首尾接得上的一道起伏。 */
  function hills(b, base, amp, col, seed, to, rim) {
    const q = (Math.PI * 2) / b.w;
    for (let x = 0; x < b.w; x++) {
      const top = Math.round(base - amp * (0.5 + 0.32 * Math.sin(x * q * 2 + seed) + 0.18 * Math.sin(x * q * 5 + seed * 2.3)));
      b.r(x, top, 1, to - top, col);
      if (rim) b.p(x, top, rim);
    }
  }
  const tree = (look, v) => O.sprite({ kind: 'tree', variant: v, x: 0, y: 0, w: 1, h: 1 }, { state: G.state, time: 0, frame: 0, look }).c;
  /** 立在 (x, y) 的一样东西，越过右边界的从左边接回来。 */
  const plant = (b, c, x, y) => { for (const q of [x, x - b.w]) b.put(c, Math.round(q - c.width / 2), Math.round(y - c.height + 1)); };

  // 一处景三张布景：sky(b, hz, look) 天，整屏一张；far(b, hz, look) 远山，慢慢退；near(b, hz, gy, look) 路和近处，快快退。b 是画笔，hz 是天边那条线，gy 是路面。
  // 外镇那头的写在各镇自己的美术文件里，还有 dust 车轮扬起来的颜色（坐船的不用写）、weather(g, W, H, t, k) 一路上飘的（k 从 0 到 1，没有就不写）
  const HOME = (look, sail) => ({
    sky: (b, hz) => { K.sky(b, b.w, hz + 2, look === 'snow' ? ['#9fc4da', '#c4dbe6', '#e6eff2'] : ['#7cc4de', '#a9dde4', '#d9f0dc', '#f6efc8']); for (const [x, y, r] of [[0.2, 0.3, 13], [0.27, 0.36, 9], [0.7, 0.2, 14], [0.77, 0.26, 9]]) K.puff(b, x * b.w, y * hz, r, '#ffffff', '#dfeef2'); },
    far: (b, hz) => { hills(b, hz, 24, look === 'snow' ? '#b7cadb' : '#9cc3b4', 1, hz + 8); hills(b, hz + 4, 15, SEASON[look][2], 3.4, hz + 10); },
    near: (b, hz, gy) => {
      hills(b, hz + 11, 5, SEASON[look][1], 2, b.h, C.lit(SEASON[look][1], 0.25));
      for (const [x, v, d] of [[16, 0, 4], [52, 1, 0], [90, 2, 5], [128, 0, 1], [170, 1, 5], [208, 0, 0]]) plant(b, tree(look, v), x, gy - 6 - d);
      if (sail) {                                                          // 岸在后头，眼前是水，岸脚长着几丛芦苇
        b.r(0, gy - 8, b.w, 4, SEASON[look][0]).r(0, gy - 4, b.w, 2, '#a8794c');
        river(b, gy - 2);
        for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const x = Math.floor(G.hash2(i, 57) * (b.w - 8)) + k * 2, h = 5 + Math.floor(G.hash2(i * 4 + k, 59) * 6); b.r(x, gy - 1 - h, 1, h, k % 2 ? '#6f8f4a' : '#8fae5c').p(x, gy - 2 - h, '#c9a45c'); }
        return;
      }
      b.r(0, gy - 3, b.w, b.h, SEASON[look][0]);
      for (let i = 0; i < 90; i++) b.p(Math.floor(G.hash2(i, 61) * b.w), gy - 2 + Math.floor(G.hash2(i, 63) * (b.h - gy)), C.dim(SEASON[look][0], i % 2 ? 0.16 : -0.1));
      road(b, gy + 1, '#c0905a', '#dcb27a', '#9c6e3f');
    },
  });

  let size = '', kept = {};
  /** 一处景的三张布景，换了尺寸重画。 */
  function land(kind, look, sail, W, H, hz, gy) {
    if (size !== W + 'x' + H) { size = W + 'x' + H; kept = {}; }
    const key = kind + ':' + look + ':' + sail;
    if (kept[key]) return kept[key];
    const L = kind === 'home' ? HOME(look, sail) : A.of(kind).ride, make = (w, fn, ...at) => { const b = Px.brush(w, H); fn(b, hz, ...at, look); return b.c; };
    return (kept[key] = { sky: make(W, L.sky), far: make(LONG, L.far), near: make(LONG, L.near, gy) });
  }
  const strip = (g, c, x, W) => { for (let q = -G.wrap(x, LONG); q < W; q += LONG) g.drawImage(c, Math.round(q), 0); };
  function view(g, l, W, run) { g.drawImage(l.sky, 0, 0); strip(g, l.far, run * 0.12, W); strip(g, l.near, run, W); }

  // 车、船都朝右，停在画面当中；y 是轮子着地、船帮吃水的那条线。返回灯挂在哪儿
  function cart(g, x, y, t, s, mate) {
    const f = Math.floor(t * 9) % 4, bump = Math.floor(t * 9) % 2;                       // 走一步一颠，灯笼跟着晃
    g.fillStyle = 'rgba(60,40,50,0.28)';
    g.fillRect(x + 2, y - 1, 40, 3); g.fillRect(x + 54, y - 1, 34, 3);
    g.drawImage(horse(f), x + 50, y - 36);
    g.drawImage(S.char(S.her(s)).right[0], 0, 0, 16, 18, x + 36, y - 38 + bump, 16, 18);
    g.drawImage(wagon(Math.floor(t * 22) % 4), x, y - 38 + bump);
    if (mate) g.drawImage(S.char(S.him(s)).right[0], 0, 0, 16, 20, x + 20, y - 37 + bump, 16, 20);      // 阿舟坐在篷口
    g.fillStyle = WOODD; g.fillRect(x + 38, y - 14 + bump, 26, 2); g.fillStyle = WOOD; g.fillRect(x + 38, y - 14 + bump, 26, 1);      // 车辕
    g.fillStyle = '#d2453a'; for (let i = 0; i < 26; i++) g.fillRect(x + 50 + i, y - 22 + bump - Math.round(i * 0.28 - 3 * Math.sin((i / 26) * Math.PI)), 1, 1);      // 缰绳
    g.fillStyle = WOODD;                                                                 // 车头斜挑出去一根竿，竿头挂着灯
    for (let i = 0; i < 22; i++) g.fillRect(x + 44 + Math.round(12 * Math.sin((i / 22) * 1.35)), y - 15 - i + bump, 1, 2);
    g.fillRect(x + 55, y - 38 + bump, 5, 1);
    g.drawImage(X.lamp(), x + 55, y - 37 + bump + (f > 1 ? 1 : 0));
    return { x: x + 58, y: y - 30 };
  }
  function row(g, x, y, t, s, mate) {
    const bob = Math.round(Math.sin(t * 1.7)), step = Math.floor(t * 2.2) % 2;
    g.fillStyle = 'rgba(30,60,84,0.3)'; g.fillRect(x + 14, y - 1, 62, 3); g.fillRect(x + 20, y + 2, 48, 1);      // 船底下的影子
    g.drawImage(G.Scenery.kit.boat(S.her(s), true, step, true, mate && S.him(s)), x + 10, y - 45 + bob);
    for (let i = 0; i < 10; i++) {                                                       // 船尾拖着两道水纹，船头推开一点白
      const p = (t * 0.8 + i / 10) % 1;
      g.fillStyle = `rgba(240,252,255,${(0.75 * (1 - p)).toFixed(2)})`;
      g.fillRect(Math.round(x + 14 - p * 58), y - 1 + (i % 2 ? Math.round(p * 7) : -Math.round(p * 3)), 4 + Math.round(p * 9), 1);
    }
    g.fillStyle = 'rgba(245,253,255,0.8)'; g.fillRect(x + 70 + (step ? 1 : 0), y - 2, 7, 1); g.fillRect(x + 66, y, 9 - step, 1);
    return { x: x + 72, y: y - 28 + bob };
  }

  let blend = null;
  V.draw = (g, W, H, v) => {
    const gy = Math.round(H * 0.6), hz = Math.round(H * 0.4), t = v.t, o = v.l || {}, to = o.to || G.Town.IDS[0], s = v.s, sail = G.TOWNS[to].by === 'boat';
    const run = t * SPEED * (sail ? 0.6 : 1), look = G.Year.look(s), k = G.clamp((t - TURN[0]) / (TURN[1] - TURN[0]), 0, 1), mix = k * k * (3 - 2 * k);
    const ends = [land('home', look, sail, W, H, hz, gy), land(to, A.look(to, s), sail, W, H, hz, gy)], [a, z] = o.back ? ends.reverse() : ends;
    if (!blend || blend.width !== W || blend.height !== H) blend = Px.make(W, H, true);
    g.save();
    if (o.back) { g.translate(W, 0); g.scale(-1, 1); }                    // 往回走：整幅左右翻过来
    if (mix < 1) view(g, a, W, run);
    if (mix > 0) {
      const q = blend.getContext('2d');
      q.imageSmoothingEnabled = false;
      q.clearRect(0, 0, W, H);
      view(q, z, W, run);
      g.globalAlpha = mix;
      g.drawImage(blend, 0, 0);
      g.globalAlpha = 1;
    }
    const x = Math.round(W / 2 - 46), y = gy + 11, lamp = (sail ? row : cart)(g, x, y, t, s, o.mate);
    // 车轮扬起来的土、风里的沙、落下来的雪
    const there = A.of(to).ride, dusty = (o.back ? mix < 0.5 : mix > 0.5) ? there.dust : '236,206,150', near = o.back ? 1 - mix : mix;
    if (!sail) for (let i = 0; i < 9; i++) {
      const p = (t * 1.5 + i / 9) % 1, r = 1 + Math.floor(p * 4);
      g.fillStyle = `rgba(${dusty},${(0.6 * (1 - p)).toFixed(2)})`;
      g.fillRect(Math.round(x + 6 - p * 26 - G.hash2(i, 4) * 6), Math.round(y - 2 - p * 9 * G.hash2(i, 6)), r + 1, r);
    }
    if (near > 0) there.weather?.(g, W, H, t, near);
    const dark = G.clamp((s.clock - 18.4) / 1.6, 0, 1);
    if (dark) {
      G.Scenery.night(g, W, H, 0.62 * dark, [{ x: lamp.x, y: lamp.y, r: 46, a: 0.24 }]);
      for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,250,230,${(dark * (0.4 + 0.4 * Math.sin(t * 2 + i))).toFixed(2)})`; g.fillRect(Math.floor(G.hash2(i, 81) * W), Math.floor(Math.pow(G.hash2(i, 83), 1.4) * hz * 0.8), i % 8 ? 1 : 2, 1); }
    }
    g.restore();
  };
  /** 各镇画自己那头的景接着用。 */
  V.kit = { hills, road, river, plant };

  // ---------- 驿站面板上的小画 ----------
  /**
   * 176 × 88：远景前头立着镇上最像样的几样东西。照登记里的 card 来：
   * 有四季的写成 (look) => ({ … })。from 从远景的哪儿截起，sky 顶上那条天的颜色，under 远景底下垫的，ground 眼前的地，put(at) 摆东西，at(画, 中间在哪, 脚在哪)。
   */
  V.card = (id) => memo(`card:${id}:${A.ready(id) ? A.look(id) : 'late'}`, () => {
    const W = 176, H = 88, y0 = 78, b = Px.brush(W, H), far = Px.brush(544, 80), me = A.of(id), look = A.look(id), q = typeof me.card === 'function' ? me.card(look) : me.card;
    if (!A.ready(id)) return b.r(0, 0, W, H, '#dfe3d2').r(0, 58, W, 30, '#c9cdb4').c;      // 画还没到
    me.horizon(far, far.w, look);
    b.r(0, 0, W, H, q.under).put(far.c, -q.from, 8).r(0, 0, W, 9, q.sky).r(0, y0 + 2, W, H - y0 - 2, q.ground);
    q.put((c, x, y) => b.put(c, Math.round(x - c.width / 2), y - c.height));
    return b.c;
  });
})(globalThis.G = globalThis.G || {});
