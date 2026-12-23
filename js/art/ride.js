// 路上：坐车去邻镇、坐车回村那几秒的画面，还有驿站面板上两镇的小画。
// 用法：G.RideArt.draw(g, W, H, v)，v.l = { to 去哪个镇, back 是不是往回走 }，别的和 scenery.js 一样。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, O = G.Objects, A = G.TownArt, K = A.kit;
  const V = (G.RideArt = {});
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const out = (b) => Px.outline(b.c || b, PAL.line);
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

  // 每一处景：天（整屏的一张）、远山（慢慢退）、路和近处（快快退）、眼前（退得最快）
  const LANDS = {
    home: (look) => ({
      sky: (b, hz) => { K.sky(b, b.w, hz + 2, look === 'snow' ? ['#9fc4da', '#c4dbe6', '#e6eff2'] : ['#7cc4de', '#a9dde4', '#d9f0dc', '#f6efc8']); for (const [x, y, r] of [[0.2, 0.3, 13], [0.27, 0.36, 9], [0.7, 0.2, 14], [0.77, 0.26, 9]]) K.puff(b, x * b.w, y * hz, r, '#ffffff', '#dfeef2'); },
      far: (b, hz) => { hills(b, hz, 24, look === 'snow' ? '#b7cadb' : '#9cc3b4', 1, hz + 8); hills(b, hz + 4, 15, SEASON[look][2], 3.4, hz + 10); },
      near: (b, hz, gy) => {
        hills(b, hz + 11, 5, SEASON[look][1], 2, b.h, C.lit(SEASON[look][1], 0.25));
        for (const [x, v, d] of [[16, 0, 4], [52, 1, 0], [90, 2, 5], [128, 0, 1], [170, 1, 5], [208, 0, 0]]) plant(b, tree(look, v), x, gy - 6 - d);
        b.r(0, gy - 3, b.w, b.h, SEASON[look][0]);
        for (let i = 0; i < 90; i++) b.p(Math.floor(G.hash2(i, 61) * b.w), gy - 2 + Math.floor(G.hash2(i, 63) * (b.h - gy)), C.dim(SEASON[look][0], i % 2 ? 0.16 : -0.1));
        road(b, gy + 1, '#c0905a', '#dcb27a', '#9c6e3f');
      },
    }),
    sand: () => ({
      sky: (b, hz) => { K.sky(b, b.w, hz + 2, ['#79c3dc', '#a9dbe0', '#dfeccf', '#fbe3b0', '#f9d398']); b.ell(b.w * 0.76, hz * 0.34, 10, 10, '#fff3c4').ell(b.w * 0.76, hz * 0.34, 7, 7, '#fffbe6'); },
      far: (b, hz) => {
        const far = ['#f0c98c', '#e7ba7c', '#cf9a64', '#fbe0ac'], mid = ['#f2c97e', '#e9ba6c', '#c98d52', '#ffe7b0'];
        for (const [x, w, h] of [[30, 60, 24], [120, 74, 30], [200, 60, 22]]) for (const q of [x, x - b.w, x + b.w]) K.dune(b, q, hz + 6, w, h, 0.6, far);
        for (const [x, w, h] of [[-6, 62, 18], [74, 64, 16], [160, 66, 20], [234, 62, 18]]) K.dune(b, x, hz + 12, w, h, 0.7, mid);
        b.r(0, hz + 11, b.w, 6, '#eecb84');
        for (let i = 0; i < 4; i++) { const x = 97 + i * 13, y = Math.round(hz + 1 - 30 * Math.pow(Math.cos((Math.abs(x + 3 - 120) / 74) * Math.PI / 2), 1.3)); b.r(x, y, 7, 3, '#8a5a3c').p(x + 1, y - 1, '#8a5a3c').p(x + 5, y - 1, '#8a5a3c').r(x + 8, y - 3, 1, 4, '#8a5a3c').r(x + 8, y - 4, 3, 1, '#8a5a3c').r(x + 1, y + 3, 1, 3, '#8a5a3c').r(x + 5, y + 3, 1, 3, '#8a5a3c'); }      // 远处一队骆驼
      },
      near: (b, hz, gy) => {
        hills(b, hz + 16, 5, '#efca80', 2, b.h, '#ffe9b4');
        for (let y = hz + 12; y < b.h; y++) for (let x = 0; x < b.w; x++) if ((y + Math.round(3 * Math.sin(x * Math.PI / 30) + 2 * Math.sin(x * Math.PI / 12))) % 7 === 0 && b.g.getImageData) b.p(x, Math.max(y, hz + 17), 'rgba(196,140,78,0.42)');
        for (const [x, v] of [[36, 0], [118, 2], [196, 1]]) plant(b, K.palm(v), x, gy - 3);
        plant(b, K.camel(1, 0), 78, gy - 2);
        road(b, gy + 1, '#d9ae74', '#f2d19a', '#b58550');
      },
    }),
    snow: () => ({
      sky: (b, hz) => K.sky(b, b.w, hz + 2, ['#6fb0dc', '#9ccbe8', '#cbe4f2', '#eef6fa']),
      far: (b, hz) => {
        const far = ['#eaf3fb', '#c2d5ea', '#a9bdd8', '#8fa6c8'], near = ['#ffffff', '#cfdff0', '#8ea2be', '#6f84a6'];
        for (const [x, w, h, s] of [[40, 44, 42, 1], [130, 48, 48, 2], [214, 42, 38, 3]]) for (const q of [x, x - b.w, x + b.w]) K.peak(b, q, hz + 8, w, h, s, far);
        for (const [x, w, h, s] of [[0, 44, 34, 7], [84, 46, 40, 8], [172, 48, 38, 9], [240, 44, 34, 7]]) K.peak(b, x, hz + 13, w, h, s, near);
        for (let i = 0; i < 14; i++) K.puff(b, (i * 47) % b.w, hz + 4 + G.hash2(i, 9) * 5, 10 + G.hash2(i, 7) * 7, '#ffffff', '#dbe8f3');
        b.r(0, hz + 11, b.w, 8, '#f1f6fb');
      },
      near: (b, hz, gy) => {
        for (let i = 0; i < 34; i++) K.smallPine(b, i * 7.06 + 3, hz + 18 + G.hash2(i, 5) * 4, 14 + G.hash2(i, 8) * 7, i % 3 ? '#3f7a72' : '#356a66');
        hills(b, hz + 20, 4, '#f4f8fc', 2, b.h, '#ffffff');
        for (const [x, v] of [[26, 0], [92, 1], [156, 2], [220, 1]]) plant(b, K.pine(v), x, gy - 3);
        road(b, gy + 1, '#cfcad6', '#e6e3ec', '#a9a3b4');
      },
    }),
  };

  let size = '', kept = {};
  /** 一处景的三张布景，换了尺寸重画。 */
  function land(kind, look, W, H, hz, gy) {
    if (size !== W + 'x' + H) { size = W + 'x' + H; kept = {}; }
    const key = kind + ':' + look;
    if (kept[key]) return kept[key];
    const L = LANDS[kind](look), make = (w, fn) => { const b = Px.brush(w, H); fn(b, hz, gy); return b.c; };
    return (kept[key] = { sky: make(W, L.sky), far: make(LONG, L.far), near: make(LONG, L.near) });
  }
  const strip = (g, c, x, W) => { for (let q = -(((x % LONG) + LONG) % LONG); q < W; q += LONG) g.drawImage(c, Math.round(q), 0); };
  function view(g, l, W, run) { g.drawImage(l.sky, 0, 0); strip(g, l.far, run * 0.12, W); strip(g, l.near, run, W); }

  let blend = null;
  V.draw = (g, W, H, v) => {
    const gy = Math.round(H * 0.6), hz = Math.round(H * 0.4), t = v.t, o = v.l || {}, to = o.to || 'sand', s = v.s;
    const run = t * SPEED, look = G.Year.look(s), k = G.clamp((t - TURN[0]) / (TURN[1] - TURN[0]), 0, 1), mix = k * k * (3 - 2 * k);
    const a = land(o.back ? to : 'home', o.back ? '' : look, W, H, hz, gy), z = land(o.back ? 'home' : to, o.back ? look : '', W, H, hz, gy);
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
    // 车马：走一步一颠，灯笼跟着晃
    const f = Math.floor(t * 9) % 4, bump = Math.floor(t * 9) % 2, x = Math.round(W / 2 - 46), y = gy + 11;
    g.fillStyle = 'rgba(60,40,50,0.28)';
    g.fillRect(x + 2, y - 1, 40, 3); g.fillRect(x + 54, y - 1, 34, 3);
    g.drawImage(horse(f), x + 50, y - 36);
    g.drawImage(S.char(S.her(s)).right[0], 0, 0, 16, 18, x + 36, y - 38 + bump, 16, 18);
    g.drawImage(wagon(Math.floor(t * 22) % 4), x, y - 38 + bump);
    g.fillStyle = WOODD; g.fillRect(x + 38, y - 14 + bump, 26, 2); g.fillStyle = WOOD; g.fillRect(x + 38, y - 14 + bump, 26, 1);      // 车辕
    g.fillStyle = '#d2453a'; for (let i = 0; i < 26; i++) g.fillRect(x + 50 + i, y - 22 + bump - Math.round(i * 0.28 - 3 * Math.sin((i / 26) * Math.PI)), 1, 1);      // 缰绳
    g.fillStyle = WOODD;                                                                 // 车头斜挑出去一根竿，竿头挂着灯
    for (let i = 0; i < 22; i++) g.fillRect(x + 44 + Math.round(12 * Math.sin((i / 22) * 1.35)), y - 15 - i + bump, 1, 2);
    g.fillRect(x + 55, y - 38 + bump, 5, 1);
    g.drawImage(X.lamp(), x + 55, y - 37 + bump + (f > 1 ? 1 : 0));
    // 车轮扬起来的土、风里的沙、落下来的雪
    const dusty = to === 'snow' && (o.back ? mix < 0.5 : mix > 0.5) ? '245,250,255' : '236,206,150';
    for (let i = 0; i < 9; i++) {
      const p = (t * 1.5 + i / 9) % 1, r = 1 + Math.floor(p * 4);
      g.fillStyle = `rgba(${dusty},${(0.6 * (1 - p)).toFixed(2)})`;
      g.fillRect(Math.round(x + 6 - p * 26 - G.hash2(i, 4) * 6), Math.round(y - 2 - p * 9 * G.hash2(i, 6)), r + 1, r);
    }
    weather(g, W, H, t, to, o.back ? 1 - mix : mix);
    const dark = G.clamp((s.clock - 18.4) / 1.6, 0, 1);
    if (dark) {
      G.Scenery.night(g, W, H, 0.62 * dark, [{ x: x + 58, y: y - 30, r: 46, a: 0.24 }]);
      for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,250,230,${(dark * (0.4 + 0.4 * Math.sin(t * 2 + i))).toFixed(2)})`; g.fillRect(Math.floor(G.hash2(i, 81) * W), Math.floor(Math.pow(G.hash2(i, 83), 1.4) * hz * 0.8), i % 8 ? 1 : 2, 1); }
    }
    g.restore();
  };
  function weather(g, W, H, t, to, k) {
    if (k <= 0) return;
    for (let i = 0; i < 30; i++) {
      const a = G.hash2(i, 71), c = G.hash2(i, 73);
      if (to === 'snow') {
        g.fillStyle = `rgba(255,255,255,${(0.85 * k).toFixed(2)})`;
        const x = (((a * W - t * (40 + 30 * c) + 6 * Math.sin(t * 1.4 + i)) % W) + W) % W, y = (c * H + t * (22 + 16 * a)) % H;
        g.fillRect(Math.round(x), Math.round(y), i % 4 ? 1 : 2, i % 4 ? 1 : 2);
      } else if (i < 14) {
        g.fillStyle = `rgba(255,240,200,${(0.6 * k * (0.5 + 0.5 * Math.sin(t * 2 + i))).toFixed(2)})`;
        g.fillRect(Math.round((((a * W - t * (120 + 60 * c)) % W) + W) % W), Math.round(H * 0.3 + c * H * 0.42), 5 + (i % 4) * 4, 1);
      }
    }
  }

  // ---------- 驿站面板上的小画 ----------
  /** 176 × 88：远景前头立着镇上最像样的几样东西。 */
  V.card = (id) => memo('card:' + id, () => {
    const W = 176, H = 88, b = Px.brush(W, H), far = A.backdrop(id);
    b.r(0, 0, W, H, id === 'sand' ? '#e9bd72' : '#f1f6fb').put(far, id === 'sand' ? -150 : -88, 8).r(0, 0, W, 9, id === 'sand' ? '#79c3dc' : '#6fb0dc');
    const y0 = 78;
    b.r(0, y0 + 2, W, H - y0 - 2, id === 'sand' ? '#eecb84' : '#e6eff7');
    const at = (c, x, y) => b.put(c, Math.round(x - c.width / 2), y - c.height);
    if (id === 'sand') { at(K.adobe(1), 36, 81); at(K.palm(0), 10, 84); at(K.pavilion(), 104, 84); at(K.camel(1, 0), 156, 86); }
    else { at(K.pine(1), 14, 84); at(K.cabin(0), 60, 82); at(K.pine(0), 106, 82); at(K.snowman(), 130, 85); at(K.pine(2), 160, 86); }
    return b.c;
  });
})(globalThis.G = globalThis.G || {});
