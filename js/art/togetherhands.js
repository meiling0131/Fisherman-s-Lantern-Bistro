// 过节手上做一做的八样：剥橘子、贴春联、插鼻子、扎兔子灯、推秋千、系五色线、穿针、切月饼。点一两下就好，不输不赢；做成什么样，后头几句话里就是什么样。
// 一样一个小框，盖在布景上头；ui/scenes.js 的 Sc.hands 照名字来拿。开了局才下载。
(function (G) {
  'use strict';

  const Px = G.Px, S = G.Sprites, A = G.TogetherArt, C = G.Color, { clamp } = G;
  const W = 92, H = 64, LINE = G.PAL.line, SKIN = '#f8d2a8', PINK = '#e8a47c';
  const ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k;

  /**
   * 一样小事。opts 按钮上写什么；need 点几下；beat 一下演几秒；stay 做完了再摆几句话；tap(q, i) 点了第 i 个按钮，返回 false 是这一下先记着；tick(q, dt) 自己走的；draw(b, q)。
   * q = { n 做了几下, k 眼下这一下演到几成, t 过了几秒, m 自己记的, stay 还摆几句, over 做完了 }
   */
  const HANDS = {};
  const REST = 0.7;                              // 做完了停一停，看一眼再往下说（秒）
  const make = (id, { opts, need, beat = 0.42, stay = 1, begin, tap, tick, draw }) => {
    HANDS[id] = () => {
      let end = 0;
      const q = { id, opts, stay, n: 0, k: 1, t: 0, m: begin ? begin() : {}, over: false, draw };
      q.go = () => { q.n++; q.k = 0; G.bus.emit('together:hand', { id, n: q.n }); };
      q.tap = (i) => { if (q.n < need && q.k > 0.6 && !(tap && tap(q, i) === false)) q.go(); };
      q.frame = (dt) => {
        q.t += dt; q.k = Math.min(1, q.k + dt / beat);
        if (tick) tick(q, dt);
        if (q.n >= need && q.k >= 1) { q.over = true; end += dt; }
        return end > REST;
      };
      return q;
    };
  };

  // ---------- 零件 ----------
  /** 一只手：(x, y) 是手心，袖子往 way 那边伸出去（left right up down）。 */
  function mitt(b, x, y, way, him) {
    const col = S.pal(him ? S.him(G.state) : S.her(G.state)).c, dark = C.dim(col, 0.28), v = way === 'up' || way === 'down', d = way === 'left' || way === 'up' ? -1 : 1;
    if (v) b.r(x - 4, d > 0 ? y + 3 : y - 19, 9, 17, LINE).r(x - 3, d > 0 ? y + 4 : y - 19, 7, 15, col).r(x + 2, d > 0 ? y + 4 : y - 19, 2, 15, dark);
    else b.r(d > 0 ? x + 3 : x - 19, y - 4, 17, 9, LINE).r(d > 0 ? x + 4 : x - 19, y - 3, 15, 7, col).r(d > 0 ? x + 4 : x - 19, y + 2, 15, 2, dark);
    b.ell(x + 0.5, y + 0.5, 5.4, 5, LINE).ell(x + 0.5, y + 0.5, 4.2, 3.9, SKIN).r(x - 2, y + 2, 5, 1, PINK);
  }
  const steam = (b, x, y, t, n) => { for (let i = 0; i < n; i++) { const u = (t * 0.5 + i / n) % 1; b.r(x + (i - (n - 1) / 2) * 8 + Math.sin(t * 2 + i * 2 + u * 4) * 2, y - u * 16, 2, 3, `rgba(255,255,255,${(0.75 * (1 - u)).toFixed(2)})`); } };
  const fill = (b, col) => b.r(0, 0, W, H, col);

  // ---------- 剥橘子 ----------
  make('peel', { opts: ['剥一瓣'], need: 4, stay: 1, draw(b, q) {
    fill(b, '#5a3a34').r(0, 50, W, 14, '#432a2a').r(0, 50, W, 1, '#7a5044');
    b.ell(46, 66, 40, 14, '#ff9a3c').ell(46, 67, 34, 11, '#ffc46a');                       // 底下一炉炭火
    const done = q.n >= 4, u = (q.t * 1.5) % 1, side = Math.floor(q.t * 1.5) % 2 ? -1 : 1, x = done ? 46 : Math.round(lerp(-side, side, ease(u)) * 13 + 46), y = done ? 36 : Math.round(38 - Math.sin(u * Math.PI) * 12);
    mitt(b, done ? 32 : 31, done ? 50 : 52, 'down', true); mitt(b, done ? 60 : 61, done ? 50 : 52, 'down', true);
    const R = 14, open = (i) => (i < q.n - 1 ? 1 : i === q.n - 1 ? ease(q.k) : 0);
    for (let i = 0; i < 4; i++) { const k = open(i); if (!k) continue; const dx = (i % 2 ? 1 : -1) * k * 11, dy = i < 2 ? -k * 6 : k * 8; b.ell(x + dx, y + dy, 7, 6, '#c8601a').ell(x + dx, y + dy, 5.6, 4.6, '#ffe4b8'); }      // 掀开的皮，里头是白的
    b.ell(x, y, R - 2, R - 2, '#f59a2e').ell(x, y - 0.5, R - 3.4, R - 3.4, '#ffc04e');
    for (let i = 0; i < 6; i++) b.line(x, y, x + Math.cos(i * 1.047 + 0.3) * 9, y + Math.sin(i * 1.047 + 0.3) * 9, '#ffe9bc');
    b.r(x - 5, y - 6, 3, 2, '#fff3cf');
    for (let dy = -R; dy <= R; dy++) {
      const w = Math.round(Math.sqrt(R * R - dy * dy));
      for (const r of [0, 1]) { if (open((dy < 0 ? 0 : 2) + r)) continue; b.r(r ? x : x - w, y + dy, w, 1, dy < -8 ? '#ffa648' : dy > 7 ? '#c8601a' : '#ee8428').r(r ? x + w - 1 : x - w, y + dy, 1, 1, LINE); }
    }
    for (const [dx, dy, i] of [[-8, -4, 0], [6, -8, 1], [-6, 6, 2], [7, 5, 3], [-3, 9, 2]]) if (!open(i)) b.r(x + dx, y + dy, 3, 2, '#6a3418');      // 烤焦的几块
    if (!open(0) || !open(1)) b.r(x - 1, y - R - 2, 3, 3, '#4c7a3a');
    steam(b, x, y - 13, q.t, done ? 4 : 2);
  } });

  // ---------- 贴春联 ----------
  const STROKE = [[[0, 1, 7, 1], [3, 0, 1, 7], [0, 6, 7, 1], [1, 3, 5, 1]], [[0, 0, 7, 1], [0, 0, 1, 7], [6, 0, 1, 7], [2, 2, 3, 1], [3, 2, 1, 4], [0, 6, 7, 1]], [[3, 0, 1, 7], [0, 2, 7, 1], [1, 4, 1, 3], [5, 4, 1, 3]], [[1, 0, 5, 1], [3, 0, 1, 7], [0, 3, 7, 1], [1, 6, 5, 1]]];
  make('couplet', { opts: ['往左一点', '往右一点'], need: 3, beat: 0.55, stay: 0, begin: () => ({ a: 9, from: 9, to: 9 }),
    tap(q, i) { const { m } = q; m.from = m.a; m.to = (i ? 1 : -1) * [8, 5, 3][q.n]; },      // 推一下就过头，回回如此；末了还歪着一点
    tick(q) { const { m } = q, k = q.k; m.a = lerp(m.from, m.to, ease(k)) + (k < 1 ? Math.sin(k * 9) * (1 - k) * 2.4 : 0); },
    draw(b, q) {
      fill(b, '#ead2a4'); for (let y = 6; y < H; y += 9) b.r((y * 7) % 20, y, 14, 1, '#dcbf8c').r(70 + (y * 5) % 14, y, 12, 1, '#dcbf8c');
      b.r(38, 0, 54, H, LINE).r(39, 0, 10, H, '#7a4a2c').r(39, 0, 2, H, '#94603a').r(51, 6, 41, H, '#5a3222').r(38, 0, 54, 8, LINE).r(38, 0, 54, 6, '#8a5432').r(38, 0, 54, 1, '#a8703f');      // 门框、门
      for (let x = 56; x < W; x += 12) b.r(x, 8, 1, H, '#472618');
      b.ell(62, 38, 3, 3, '#e8b84a').ell(62, 38, 1.4, 1.4, '#7a5a1c').r(61, 41, 2, 5, '#c8943a');
      const top = 12, tall = 44, wide = 13, x0 = 37;                                        // 红纸：上头按住了，底下甩来甩去
      for (let y = 0; y < tall; y++) { const x = Math.round(x0 + (q.m.a * y) / tall); b.r(x - 1, top + y, wide + 2, 1, LINE).r(x, top + y, wide, 1, y % 11 === 10 ? '#c22a26' : '#e03c32').r(x, top + y, 1, 1, '#f8a03a').r(x + wide - 1, top + y, 1, 1, '#f8a03a'); }
      STROKE.forEach((rows, i) => rows.forEach(([sx, sy, w, h]) => { for (let y = 0; y < h; y++) { const at = 2 + i * 10 + sy + y; b.r(x0 + 3 + sx + Math.round((q.m.a * at) / tall), top + at, w, 1, '#2a1a1c'); } }));
      mitt(b, 36, 13, 'left', true); mitt(b, 52, 12, 'up', true);
    } });

  // ---------- 插鼻子 ----------
  make('nose', { opts: ['插上去'], need: 1, beat: 0.35, stay: 3,
    tap(q) { const d = Math.sin(q.t * 2.6) * 15; q.m.dx = (d < 0 ? -1 : 1) * clamp(Math.abs(d), 4, 10); },
    draw(b, q) {
      b.put(Px.bands(W, H, ['#9fd0ee', '#c8e6f6', '#eef8fc'], 0.3), 0, 0).r(0, 54, W, 10, '#ffffff').r(0, 54, W, 1, '#d6e6f4');
      for (let i = 0; i < 14; i++) b.r(G.hash2(i, 5) * W, (G.hash2(i, 6) * H + q.t * (5 + (i % 3) * 3)) % H, 2, 2, '#ffffff');
      b.ell(46, 37, 24, 22, '#b9cfe4').ell(45, 36, 23, 21, '#ffffff').ell(51, 45, 14, 10, '#e8f1fa').ell(44, 35, 17, 15, '#ffffff');
      const wink = q.over && q.t % 2.6 < 0.16, look = q.n ? clamp(q.m.dx / 5, -1, 1) : Math.sin(q.t * 2.6);      // 眼珠跟着胡萝卜走
      for (const x of [36, 54]) if (wink) b.r(x - 2, 31, 5, 1, LINE); else b.ell(x, 30, 3, 3.4, LINE).r(x - 1 + Math.round(look), 29, 1, 1, '#ffffff');
      [[35, 47], [39, 50], [44, 51], [49, 51], [54, 49]].forEach(([x, y]) => b.r(x, y, 3, 2, LINE));
      const at = 46 + (q.n ? q.m.dx : Math.sin(q.t * 2.6) * 15), k = q.n ? ease(q.k) : 0, y = Math.round(lerp(43, 39, k)), x = Math.round(at), way = at < 46 ? -1 : 1;
      if (!q.n || q.k < 0.6) mitt(b, x, y + 7, 'down', false);
      for (let i = 0; i < 12; i++) { const h = Math.max(1, Math.round((12 - i) / 2.4)); b.r(x + way * i - (way < 0 ? 1 : 0), y - (h >> 1) + (i >> 2) - 1, 1, h + 2, LINE).r(x + way * i - (way < 0 ? 1 : 0), y - (h >> 1) + (i >> 2), 1, h, i % 4 === 2 ? '#d8661e' : '#f58a2c'); }
    } });

  // ---------- 扎兔子灯 ----------
  const slide = (t, i) => 16 + Math.sin(t * 2.3 + i * 1.9) * 5;
  make('bind', { opts: ['扎上'], need: 2, beat: 0.3, stay: 3, begin: () => ({ y: [] }),
    tap(q) { const { y } = q.m, i = y.length, v = slide(q.t, i), d = i ? v - y[0] : 9; y.push(Math.abs(d) < 6 ? y[0] + (y[0] > 16 ? -6 : 6) : v); },      // 两只不会一样高
    draw(b, q) {
      const lit = q.over && q.stay < 3, k = lit ? 0.9 + 0.1 * Math.sin(q.t * 7) : 0, paper = lit ? '#ffe9b0' : '#f6ecd8', rib = lit ? '#e8a85a' : '#c8b48c';
      fill(b, lit ? '#4a2c44' : '#6a4a3c').r(0, 54, W, 10, lit ? '#3a2036' : '#533628').r(0, 54, W, 1, lit ? '#8a5a4a' : '#8a6248');
      if (lit) { b.g.globalAlpha = k; b.put(A.glow(44), 2, -8); b.g.globalAlpha = 1; }
      for (const i of [0, 1]) {
        const y = Math.round(q.m.y[i] == null ? slide(q.t, i) : q.m.y[i]), x = i ? 54 : 38, held = q.m.y.length === i;
        b.ell(x, y, 5, 13, LINE).ell(x, y, 4, 12, paper).ell(x, y + 1, 2, 8, lit ? '#ffb0a0' : '#f0b8b0').r(x, y - 11, 1, 23, rib);
        if (held) mitt(b, x + (i ? 6 : -6), y - 4, i ? 'right' : 'left', !!i);
      }
      b.ell(46, 47, 23, 13, LINE).ell(46, 47, 22, 12, paper).ell(46, 32, 14, 12, LINE).ell(46, 32, 13, 11, paper);
      for (const x of [32, 39, 46, 53, 60]) b.r(x, 40, 1, 17, rib);
      b.r(40, 30, 3, 4, '#d8362e').r(50, 30, 3, 4, '#d8362e').r(40, 30, 1, 1, '#fff').r(50, 30, 1, 1, '#fff').r(45, 35, 3, 2, '#e8707a').r(46, 37, 1, 2, '#c8505a');
      b.r(29, 55, 6, 5, LINE).r(30, 56, 4, 3, '#c8433a').r(57, 55, 6, 5, LINE).r(58, 56, 4, 3, '#c8433a');      // 底下两个小轮子
    } });

  // ---------- 推秋千 ----------
  const SWAY = [0.14, 0.42, 0.74, 1.02], PACE = 3.3;
  make('push', { opts: ['推'], need: 3, beat: 0.5, stay: 5, begin: () => ({ a: 0.14, p: 0, want: 0, reach: 0 }),
    tap(q) { q.m.want = 1; return false; },      // 早点晚点都行，记着，荡回来他就推
    tick(q, dt) {
      const { m } = q, was = Math.cos(m.p);
      m.p += dt * PACE; m.a += (SWAY[q.n] - m.a) * Math.min(1, dt * 2.4); m.reach = Math.max(0, m.reach - dt * 3);
      if (m.want && q.n < 3 && was < 0 && Math.cos(m.p) >= 0 && Math.sin(m.p) < 0) { m.want = 0; m.reach = 1; q.go(); }
    },
    draw(b, q) {
      b.put(Px.bands(W, H, ['#a8dcf4', '#cfeef2', '#f4f6dc'], 0.3), 0, 0).ell(14, 62, 40, 12, '#8ec85a').ell(74, 64, 44, 12, '#7ab84e').r(0, 58, W, 6, '#6aa844');
      b.r(70, 48, 5, 4, '#b8462e').r(68, 46, 9, 3, '#d8604a').r(80, 50, 12, 3, '#6ab8d8').r(82, 44, 1, 6, '#6b4630').r(83, 44, 5, 4, '#fff6e2');      // 小馆的屋顶、河湾里一张帆
      b.r(0, 0, W, 5, '#6b4630').r(0, 0, W, 1, '#8a6242'); for (let i = 0; i < 12; i++) b.ell(i * 9 + 2, 3 + (i % 3), 6, 4, i % 2 ? '#f6a8c4' : '#e27fa6');
      const a = Math.sin(q.m.p) * q.m.a, L = 35, ox = 50, oy = 5, x = ox + Math.sin(a) * L, y = oy + Math.cos(a) * L, her = S.char(S.her(G.state)).right[0], him = S.char(S.him(G.state)).right[q.m.reach > 0.3 ? 1 : 0];
      for (const d of [-3, 3]) b.line(ox + d, oy, x + d, y + 1, '#a87848');
      b.g.drawImage(her, 0, 0, 16, 19, Math.round(x) - 8, Math.round(y) - 17, 16, 19);
      b.r(x - 6, y + 2, 12, 2, '#8a5a36').r(x + 1, y + 3, 5, 2, '#5a4048');
      const lean = Math.round(q.m.reach * 4);
      b.put(him, 8 + lean, 40); A.arm(b.g, S.him(G.state), 19 + lean, 50, 5 + lean, -2);
      if (q.m.want && !q.over) b.r(12, 34, 3, 3, '#ffd84a').r(13, 30, 1, 3, '#ffd84a');      // 听见了，等着呢
    } });

  // ---------- 系五色线 ----------
  const FIVE = ['#3f9a5a', '#d8362e', '#fffaf0', '#3a3444', '#eab62e'];
  make('tie', { opts: ['绕过去'], need: 3, beat: 0.5, stay: 2, draw(b, q) {
    fill(b, '#f4e2b8'); for (let i = 0; i < 7; i++) b.r(0, 5 + i * 9, W, 1, '#ead2a0');
    const pal = S.pal(S.her(G.state)), k = (i) => (q.n > i + 1 ? 1 : q.n > i ? ease(q.k) : 0), tight = k(2), pinch = Math.round(tight * 2);
    b.r(0, 23, 60, 20, LINE).r(0, 24, 60, 18, SKIN).r(0, 38, 60, 4, PINK).ell(66, 33, 12, 11, LINE).ell(66, 33, 11, 10, SKIN).r(72, 27, 14, 4, SKIN).r(73, 32, 14, 4, SKIN).r(72, 37, 11, 4, SKIN).r(74, 31, 12, 1, PINK).r(74, 36, 12, 1, PINK);
    b.r(0, 19, 20, 28, LINE).r(0, 20, 19, 26, pal.c).r(0, 40, 19, 6, C.dim(pal.c, 0.25)).r(16, 20, 3, 26, pal.r || '#fff');
    const cord = (fn) => FIVE.forEach((c, i) => fn(i, c)), at = 40, top = 22 + pinch, low = 44 - pinch, end = k(0);
    if (q.n === 0) { cord((i, c) => { for (let x = 26; x < 62; x++) b.r(x, 8 + i + Math.sin(x * 0.2 + q.t * 2) * 2, 1, 1, c); }); mitt(b, 24, 10, 'left', true); mitt(b, 64, 10, 'right', true); return; }
    cord((i, c) => b.r(at - 4 + i * 2, top, 2, Math.round((low - top) * end), c));                      // 绕在手腕上的一圈
    b.r(at - 5, top, 1, Math.round((low - top) * end), LINE).r(at + 6, top, 1, Math.round((low - top) * end), LINE);
    const cross = k(1), pull = q.over ? 7 : 8 + tight * 12, drop = q.over ? 1.1 : (1 - tight) * 0.5;      // 系好了，两头垂下来一小截
    if (q.n >= 2) for (const d of [-1, 1]) cord((i, c) => { for (let u = 0; u < pull; u++) b.r(at + 1 + d * (u * 1.5 + 2) * cross, 32 + i - 2 + (tight ? 0 : Math.sin(u * 0.5) * 3) + u * drop, 2, 1, c); });
    if (q.n >= 2) b.ell(at + 1, 32, 4.4 - tight, 4.4 - tight, LINE).ell(at + 1, 32, 3.4 - tight, 3.4 - tight, '#d8362e').r(at, 31, 1, 1, '#fffaf0');
    if (!q.over) { const d = q.n < 2 ? 12 : 14 + tight * 15; mitt(b, Math.round(at - d), q.n < 2 ? 50 : 38, q.n < 2 ? 'down' : 'left', true); mitt(b, Math.round(at + d), q.n < 2 ? 50 : 38, q.n < 2 ? 'down' : 'right', true); }
    else for (const [x, y] of [[at - 11, 27], [at - 13, 32], [at + 14, 27], [at + 16, 32]]) b.r(x, y, 3, 1, LINE);
  } });

  // ---------- 穿针 ----------
  make('needle', { opts: ['穿'], need: 2, beat: 0.6, stay: 3, draw(b, q) {
    b.put(Px.bands(W, H, ['#0e1640', '#1b2860', '#34407c'], 0.3), 0, 0);
    for (let i = 0; i < 16; i++) b.r(G.hash2(i, 9) * W, G.hash2(i, 8) * 40, 1, 1, Math.sin(q.t * 2 + i) > 0 ? '#fff6d8' : '#8a96c8');
    b.ell(18, 20, 12, 12, '#fff0b8').ell(18, 20, 10.4, 10.4, '#ffe9a8').ell(14, 17, 2.4, 2, '#f0cf80').ell(21, 24, 1.8, 1.4, '#f0cf80');
    b.r(0, 24, 40, 40, '#232c5e').r(0, 23, 40, 2, LINE); for (let x = 0; x < 40; x += 6) b.ell(x + 3, 24, 3.4, 2.6, LINE).ell(x + 3, 23.6, 2.4, 1.8, '#5a6498');      // 月亮刚爬过墙头
    const through = q.over && q.stay <= 0, nx = 64, ey = 25;
    mitt(b, nx, 58, 'down', through);
    b.r(nx - 2, 14, 5, 40, LINE).r(nx - 1, 15, 3, 38, '#dfe6f2').r(nx + 1, 15, 1, 38, '#98a4bc').ell(nx + 0.5, ey, 4.4, 7.4, LINE).ell(nx + 0.5, ey, 3.4, 6.4, '#dfe6f2').ell(nx + 0.5, ey, 1.8, 4.6, '#2a3670');
    const miss = q.n && q.k < 1, dir = q.n === 1 ? -1 : 1, far = miss ? Math.sin(q.k * Math.PI) : 0, wob = Math.sin(q.t * 4.4) * 5 + Math.sin(q.t * 11) * 1.4;
    const tx = through ? 88 : 36 + far * 25, ty = through ? 34 + Math.sin(q.t * 2) * 2 : miss ? lerp(ey + wob * 0.3, ey + dir * 11, clamp(far * 1.6 - 0.6, 0, 1)) : ey + wob;
    for (let i = 0; i <= 60; i++) { const u = i / 60, x = lerp(4, tx, u), y = through ? (u < 0.7 ? lerp(52, ey, Math.sin((u / 0.7) * 1.57)) : lerp(ey, ty, (u - 0.7) / 0.3)) : lerp(54, ty, ease(u)); b.r(x, y, 2, 1, '#e8484a').r(x, y + 1, 2, 1, '#9a2430'); }
    if (through) b.r(nx - 2, 19, 2, 12, '#dfe6f2'); else mitt(b, Math.round(tx - 12), Math.round(lerp(54, ty, ease(0.75))) + 4, 'left', false);
    if (through) for (const [x, y] of [[nx - 9, 15], [nx + 9, 17], [nx, 8]]) b.r(x, y, 1, 3, '#fff6c8').r(x - 1, y + 1, 3, 1, '#fff6c8');
  } });

  // ---------- 切月饼 ----------
  make('cut', { opts: ['切'], need: 1, beat: 0.5, stay: 2,
    tap(q) { const d = Math.sin(q.t * 2.4) * 13; q.m.x = Math.round((d < 0 ? -1 : 1) * clamp(Math.abs(d), 5, 9)); },
    draw(b, q) {
      fill(b, '#8a5432'); for (let y = 4; y < H; y += 12) b.r(0, y, W, 1, '#6f4026').r((y * 13) % 60, y - 5, 22, 1, '#9a6440');
      b.ell(46, 46, 36, 14, LINE).ell(46, 45, 35, 13, '#f4f8fc').ell(46, 45, 29, 10, '#dbe8f4').ell(46, 44, 27, 9, '#f8fbff'); for (let i = 0; i < 14; i++) b.r(46 + Math.cos(i * 0.449) * 32 - 1, 45 + Math.sin(i * 0.449) * 11.4, 3, 1, '#4f7ac0');
      const cut = q.n ? 46 + q.m.x : 0, gap = q.n ? Math.round(ease(clamp(q.k * 2 - 1, 0, 1)) * 4) : 0, split = gap > 0;
      const cake = (from, to, dx) => { for (let x = -21; x <= 21; x++) { const X = 46 + x; if (X < from || X >= to) continue; const h = Math.round(Math.sqrt(1 - Math.pow(x / 21.5, 2)) * 10), top = 36 - h, low = 36 + h; b.r(X + dx, top - 1, 1, 1, LINE).r(X + dx, top, 1, h * 2, '#e0a044').r(X + dx, low, 1, 7, '#b06a24').r(X + dx, low + 7, 1, 1, LINE); if (x % 5 === 0) b.r(X + dx, low + 1, 1, 5, '#8a4e18'); } };
      const face = (from, to, dx) => { const put = (x, y, w, h, c) => { const l = Math.max(x, from), r = Math.min(x + w, to); if (r > l) b.r(l + dx, y, r - l, h, c); }; put(28, 36, 36, 1, '#b06a24'); put(45, 28, 2, 16, '#b06a24'); for (const [x, y] of [[36, 31], [52, 31], [36, 39], [52, 39]]) put(x, y, 4, 3, '#b06a24'); put(33, 29, 6, 1, '#f4c878'); put(41, 33, 10, 6, '#c8802e'); put(43, 34, 6, 4, '#f0bc64'); };
      if (!split) { cake(0, W, 0); face(0, W, 0); } else {
        cake(0, cut, -gap); face(0, cut, -gap); cake(cut, W, gap); face(cut, W, gap);
        const h = Math.round(Math.sqrt(1 - Math.pow(q.m.x / 21.5, 2)) * 10);
        b.r(cut - gap - 1, 37 - h, 2, h * 2 + 4, '#6a2c2a').r(cut + gap - 1, 37 - h, 2, h * 2 + 4, '#6a2c2a').r(cut - gap - 1, 35, 2, 5, '#ffb43a').r(cut + gap - 1, 35, 2, 5, '#ffb43a');
      }
      if (q.over) return;
      const fall = q.n ? Math.sin(Math.min(1, q.k * 1.2) * Math.PI) : 0, x = Math.round(q.n ? cut : 46 + Math.sin(q.t * 2.4) * 13), y = Math.round(fall * 24) - 6;
      b.r(x - 1, y - 12, 3, 32, LINE).r(x, y - 12, 1, 31, '#f4f8fc').r(x + 1, y - 12, 1, 31, '#a8b4c8'); mitt(b, x, y - 1, 'up', false);
    } });

  // ---------- 摆在布景上头 ----------
  const sheet = Px.brush(W, H, true), PAIR = 56;      // 两个人（连凳子、灯笼）一边占多宽
  A.FOOT = 0.72;                                 // 竖屏的时候，人脚踩在几成高的地方
  /** 横屏：小框在左边，两个人往右让几个像素才不挡着；竖屏框在头顶上，不用让。 */
  A.aside = (w, h) => (h > w ? 0 : Math.max(0, Math.round(W + 8 + PAIR - w / 2)));
  /** 小框摆哪儿：横屏放在两个人左边，竖屏放在他们头顶上。 */
  A.hand = (g, w, h, q) => {
    const tall = h > w, x = tall ? Math.round((w - W) / 2) : Math.round(w / 2) + A.aside(w, h) - PAIR - W, y = tall ? Math.max(14, Math.round(h * A.FOOT) - 56 - H) : Math.round(h * 0.1);
    q.draw(sheet, q);
    g.fillStyle = 'rgba(20,10,30,.35)'; g.fillRect(x - 1, y + 1, W + 4, H + 4);
    g.fillStyle = LINE; g.fillRect(x - 3, y - 3, W + 6, H + 6);
    g.fillStyle = '#c8965c'; g.fillRect(x - 2, y - 2, W + 4, H + 4);
    g.fillStyle = '#8a5a36'; g.fillRect(x - 1, y - 1, W + 2, H + 2);
    g.drawImage(sheet.c, x, y);
  };
  A.HANDS = HANDS;
  if (G.Scenes) G.join(G.Scenes.hands, HANDS);
})(globalThis.G = globalThis.G || {});
