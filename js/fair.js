// 节庆台的小窗：八个节日八样玩法，把 fest.js 的规则画出来，接住手指和键盘。
// 先看一眼怎么玩（intro）→ 玩（play）→ 看成绩、领节礼（done）；节前一天来只看得见搭好的台子（eve）。
(function (G) {
  'use strict';

  const V = (G.Fair = {});
  const F = G.Fest, A = G.FestArt, PAL = G.PAL, Px = G.Px, S = G.Sprites, C = G.Color;
  const W = 150, H = 104;                   // 画面大小（逻辑像素），和掌勺小窗一样
  const GOLD = '#ffd342', GREEN = '#6fbf55', DARK = '#4a3444';
  const TAU = Math.PI * 2;

  let c = null, clock = 0, job = null;      // job 是正开着的小窗
  const { rect, oval, frame } = G.Arcade.pens(() => c);
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const icon = (id, x, y, k) => c.drawImage(k === 2 ? memo('big:' + id, () => Px.scale(G.Icons.get(id), 2)) : G.Icons.get(id), Math.round(x), Math.round(y));
  const out = (b) => Px.outline(b.c, PAL.line);
  /** 一个人站在 (x, y)（脚底）。 */
  const person = (look, x, y, dir) => c.drawImage(S.char(look)[dir || 'down'][0], Math.round(x - S.CHAR_AX), Math.round(y - S.CHAR_AY));
  const pixel = { p: (x, y, col) => { rect(x, y, 1, 1, col); return pixel; } };
  /** 描了边的数字。 */
  function number(text, x, y, col) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) G.Room.digits(pixel, text, x + dx, y + dy, PAL.line);
    G.Room.digits(pixel, text, x, y, col);
  }

  // ---------- 背景 ----------

  const stars = (b, n, h, seed) => { for (let i = 0; i < n; i++) b.p(G.hash2(i, seed) * W, G.hash2(i, seed + 5) * h, i % 4 ? '#8f8cc0' : '#fff6d8'); };
  const BACK = {
    /** 案板：做饺子、压月饼。 */
    table: () => {
      const b = Px.brush(W, H);
      b.r(0, 0, W, H, '#c08a52');
      for (let y = 0; y < H; y += 21) { b.r(0, y, W, 1, '#8f5c34').r(0, y + 1, W, 1, '#d7a468'); for (let i = 0; i < 9; i++) b.r(G.hash2(i, y) * W, y + 4 + G.hash2(y, i) * 14, 8 + G.hash2(i, y + 3) * 12, 1, '#b27d48'); }
      for (let i = 0; i < 70; i++) b.p(G.hash2(i, 3) * W, G.hash2(i, 9) * H, '#e8c89a');
      return b.c;
    },
    /** 除夕的海边。 */
    sea: () => {
      const b = Px.brush(W, H);
      for (let y = 0; y < 78; y++) b.r(0, y, W, 1, C.mix('#171a3c', '#4a3f78', y / 78));
      stars(b, 46, 56, 11);
      b.r(0, 74, W, 14, '#23406e').r(0, 74, W, 1, '#6f8ab8').r(0, 88, W, H - 88, '#6a5a58').r(0, 88, W, 1, '#8f7a6c');
      for (let i = 0; i < 26; i++) b.r(G.hash2(i, 21) * W, 76 + G.hash2(i, 22) * 11, 5, 1, '#33568c');
      return b.c;
    },
    /** 新年的村口：檐下挂着灯笼。 */
    street: () => {
      const b = Px.brush(W, H);
      b.r(0, 0, W, 26, '#8f3a34').r(0, 22, W, 4, '#6a2a28').r(0, 26, W, H - 26, '#d8b483').r(0, 26, W, 2, '#b08a5a');
      for (let x = 4; x < W; x += 9) b.r(x, 0, 1, 22, '#7a302c');
      for (let i = 0; i < 60; i++) b.r(G.hash2(i, 31) * W, 30 + G.hash2(i, 32) * 72, 2, 1, i % 3 ? '#c49e6c' : '#e2483a');
      b.r(0, 60, W, 1, '#c49e6c');
      return b.c;
    },
    /** 元宵的夜街。 */
    night: () => {
      const b = Px.brush(W, H);
      for (let y = 0; y < H; y++) b.r(0, y, W, 1, C.mix('#1f1c40', '#5a4070', y / H));
      stars(b, 34, 40, 41);
      for (const [x, w, h] of [[0, 34, 26], [40, 30, 20], [78, 36, 30], [120, 30, 22]]) { b.r(x, H - h, w, h, '#2f2648').r(x - 2, H - h - 4, w + 4, 5, '#443660'); for (let i = 4; i < w - 5; i += 9) b.r(x + i, H - h + 8, 5, 6, '#ffc86a'); }
      return b.c;
    },
    /** 清明的天。 */
    sky: () => {
      const b = Px.brush(W, H);
      for (let y = 0; y < H; y++) b.r(0, y, W, 1, C.mix('#7ec4ee', '#d8f0f4', Math.min(1, y / 74)));
      for (const [x, y, r] of [[30, 16, 9], [106, 26, 11], [70, 8, 7]]) b.ell(x, y, r * 1.8, r * 0.5, '#f4fbff').ell(x - r * 0.4, y - r * 0.4, r * 0.8, r * 0.6, '#ffffff').ell(x + r * 0.6, y - r * 0.2, r * 0.7, r * 0.5, '#ffffff');
      b.ell(20, 96, 60, 22, '#8fcf6a').ell(120, 100, 64, 24, '#7cbf5c').r(0, 88, W, 16, '#6fb24e');
      for (let i = 0; i < 40; i++) b.p(G.hash2(i, 51) * W, 86 + G.hash2(i, 52) * 16, i % 3 ? '#8fd46a' : '#ffd6e8');
      return b.c;
    },
    /** 端午的河：两条水道，尽头拉着彩旗。 */
    river: () => {
      const b = Px.brush(W, H);
      b.r(0, 0, W, 12, '#7cbf5c').r(0, 11, W, 2, '#d8c088').r(0, 13, W, 62, '#4f9fd0').r(0, 75, W, 2, '#d8c088').r(0, 77, W, H - 77, '#6fb24e');
      for (let i = 0; i < 52; i++) b.r(G.hash2(i, 61) * W, 15 + G.hash2(i, 62) * 58, 6, 1, i % 2 ? '#7ac0e4' : '#3f86b8');
      for (let x = 2; x < W; x += 6) b.r(x, 44, 3, 1, '#d8ecf4');
      for (let y = 13; y < 75; y += 4) b.r(136, y, 4, 2, '#ffffff').r(136, y + 2, 4, 2, '#e2483a');
      for (let x = 6, i = 0; x < W; x += 11, i++) b.ell(x, 6, 3, 3, ['#ffd9b8', '#e8b48c', '#c98a5e'][i % 3]).r(x - 3, 8, 6, 4, ['#e2483a', '#ffd342', '#5f9ad0', '#8a62c0'][i % 4]).r(x - 3, 2, 6, 2, '#4a3434');
      return b.c;
    },
    /** 七夕的河：银河倒在水里。 */
    milky: () => {
      const b = Px.brush(W, H);
      for (let y = 0; y < H; y++) b.r(0, y, W, 1, y < 38 ? C.mix('#1b1c48', '#4a3a7c', y / 38) : C.mix('#2a3a78', '#1c2450', (y - 38) / 66));
      for (let i = 0; i < 150; i++) { const x = G.hash2(i, 71) * W, y = 26 - x * 0.12 + (G.hash2(i, 72) - 0.5) * 18; if (y > 0 && y < 37) b.p(x, y, i % 3 ? '#a8a0e0' : '#fff6e8'); }
      b.r(0, 37, W, 2, '#141636');
      for (let i = 0; i < 40; i++) b.r(G.hash2(i, 75) * W, 42 + G.hash2(i, 76) * 58, 4 + G.hash2(i, 77) * 8, 1, '#4a5aa8');
      return b.c;
    },
  };
  const back = (k) => c.drawImage(memo('back:' + k, BACK[k]), 0, 0);

  // ---------- 右边竖着的力道表：点火、压月饼 ----------

  function gauge(g, r) {
    const x = 127, y0 = 12, w = 10, h = 78, at = (v) => Math.round(y0 + (1 - G.clamp(v, 0, 1)) * h);
    frame(x, y0, w, h);
    rect(x, y0, w, h, DARK);
    rect(x, at(g.line + r.green), w, at(g.line - r.green) - at(g.line + r.green), GREEN);
    rect(x, at(g.line + r.gold), w, at(g.line - r.gold) - at(g.line + r.gold), GOLD);
    rect(x + 3, at(g.v), w - 6, y0 + h - at(g.v), 'rgba(255,255,255,0.6)');
    rect(x - 5, at(g.v) - 2, w + 10, 5, PAL.line); rect(x - 4, at(g.v) - 1, w + 8, 3, '#ffffff');
  }
  /** 下面横着的进度条，两道线是「不错」和「最好」。 */
  function meter(x, w, frac, r) {
    frame(x, 90, w, 7);
    rect(x, 90, w, 7, DARK);
    rect(x, 90, w * Math.min(1, frac), 7, frac >= r.perfect ? GOLD : frac >= r.good ? GREEN : '#d8903a');
    rect(x + w * r.good, 90, 1, 7, '#c8f0a0'); rect(x + w * r.perfect - 1, 90, 2, 7, '#fff2a0');
  }

  // ---------- 八样玩法各怎么画 ----------

  const DUMPLING = { x: 75, y: 74, rx: 46, ry: 46 };
  /** 饺子边上第 u 成的地方；far 是离边多远。 */
  const rim = (u, far) => ({ x: DUMPLING.x - (DUMPLING.rx + far) * Math.cos(Math.PI * u), y: DUMPLING.y - (DUMPLING.ry + far) * Math.sin(Math.PI * u) });
  /** 沿着饺子边画一截带子。 */
  function band(u0, u1, far, size, col) {
    for (let u = Math.max(0, u0); u <= Math.min(1, u1); u += 0.006) { const q = rim(u, far); rect(q.x - size / 2, q.y - size / 2, size, size, col); }
  }
  /** 饺子皮：上半圆的边，底下鼓一点。d 是往外多画几像素。 */
  function dough(d, col, dy) {
    for (let y = -DUMPLING.ry - d; y <= 11 + d; y++) {
      const k = y < 0 ? y / (DUMPLING.ry + d) : y / (12 + d), half = (DUMPLING.rx + d) * Math.sqrt(Math.max(0, 1 - k * k));
      if (half > 0) rect(DUMPLING.x - half, DUMPLING.y + y + (dy || 0), half * 2, 1, col);
    }
  }

  const cakeArt = (mark) => memo('cake:' + mark, () => {
    const b = Px.brush(44, 44);
    for (let i = 0; i < 12; i++) b.ell(22 + 16 * Math.cos(i * TAU / 12), 22 + 16 * Math.sin(i * TAU / 12), 5, 5, '#b8702e');
    b.ell(22, 22, 17, 17, '#d8963e').ell(21, 21, 15, 15, '#ecb452');
    const ink = mark === 2 ? '#9a5a22' : mark === 1 ? '#c08034' : '#dca044';
    for (let i = 0; i < 44; i++) b.p(22 + 13 * Math.cos(i * TAU / 44), 22 + 13 * Math.sin(i * TAU / 44), mark || i % 3 ? ink : '#ecb452');
    for (let i = 0; i < 8; i++) {
      if (!mark && i % 3 === 0) continue;                                      // 压糊了的缺几瓣
      const a = i * TAU / 8;
      for (let k = 0; k < 14; k++) { const t = k * TAU / 14; b.p(22 + 8 * Math.cos(a) + 3.2 * Math.cos(t), 22 + 8 * Math.sin(a) + 3.2 * Math.sin(t), ink); }
    }
    b.ell(22, 22, 3, 3, ink).ell(22, 22, 1.6, 1.6, '#ffe08a');
    if (mark === 2) b.p(13, 12, '#fff2c0').p(14, 11, '#fff2c0').p(12, 14, '#fff2c0');
    return out(b);
  });

  /** 从旁边看的龙舟：龙头朝右，六个人划桨。 */
  const boatArt = (mine, step) => memo(`boat:${mine ? 1 : 0}:${step}`, () => {
    const b = Px.brush(50, 24), hull = mine ? '#d8403a' : '#4a72a8', lit = mine ? '#ff8a6a' : '#8fb4dc', man = mine ? '#ffd342' : '#dfe8f0';
    b.line(5, 13, 1, 6, hull).line(6, 13, 2, 6, hull).line(1, 6, 4, 4, hull).line(3, 8, 0, 9, GOLD);
    b.r(5, 13, 34, 5, hull).r(5, 13, 34, 1, lit).r(8, 18, 28, 1, C.dim(hull, 0.35));
    for (let x = 9; x < 36; x += 5) b.r(x, 15, 3, 1, GOLD);
    b.line(38, 14, 43, 8, hull).line(39, 15, 44, 9, hull).ell(44, 7, 4, 3.4, hull).r(46, 6, 4, 3, hull).p(45, 5, '#ffffff').p(46, 5, PAL.line).line(41, 4, 39, 0, GOLD).line(43, 3, 43, 0, GOLD).p(49, 9, '#ff8a6a').r(41, 10, 3, 2, GOLD);
    for (let i = 0; i < 6; i++) { const x = 9 + i * 5; b.r(x, 9, 3, 5, man).ell(x + 1.5, 7, 1.8, 2, '#f0c49a').r(x, 5, 3, 1, '#4a3434').line(x + 2, 12, x + (step ? 5 : 0), 21, '#d7a468').r(x + (step ? 4 : -1), 20, 2, 3, '#ecc48a'); }
    return out(b);
  });

  /** 挂着的灯：lit 1 点着，0 还没轮到；mark 是答对没有。 */
  const riddleLamp = (state) => memo('riddle:' + state, () => {
    const b = Px.brush(30, 42), on = state !== 'dim' && state !== 'no', col = state === 'no' ? '#7a6a80' : state === 'dim' ? '#a8504a' : '#e2483a';
    b.r(14, 0, 2, 5, '#c8902a').r(9, 5, 12, 3, GOLD).ell(15, 19, 14, 11.6, col).ell(15, 19, 9, 11, C.lit(col, on ? 0.25 : 0.08)).ell(15, 19, 4, 11, C.lit(col, on ? 0.5 : 0.14)).r(9, 30, 12, 3, GOLD).r(14, 33, 2, 8, '#e2483a').r(12, 36, 1, 5, '#e2483a').r(17, 36, 1, 5, '#e2483a');
    if (on) b.ell(15, 19, 6, 6, '#ffe9a0');
    if (state === 'yes') b.line(11, 19, 14, 22, '#3f7e34').line(11, 20, 14, 23, '#3f7e34').line(14, 22, 20, 15, '#3f7e34').line(14, 23, 20, 16, '#3f7e34');
    if (state === 'no') b.line(11, 15, 19, 23, '#e8dcd0').line(19, 15, 11, 23, '#e8dcd0').line(12, 15, 20, 23, '#e8dcd0').line(20, 15, 12, 23, '#e8dcd0');
    return out(b);
  });

  /** 六个红包各在哪儿（中心）。 */
  const GIFTS = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 26 + (i % 3) * 49, y: 45 + Math.floor(i / 3) * 44 }));
  const HOSTS = [131, 412, 640, 7, 23, 58];              // 封红包的六位街坊

  const DRAW = {
    crimp(j) {
      const g = j.g, r = F.RULES.crimp, n = g.marks.length;
      back('table');
      oval(75, 88, 52, 7, 'rgba(70,36,20,0.35)');
      dough(1, PAL.line); dough(0, '#f6e4c0'); dough(-3, '#fff6e2', -1);
      for (let y = 2; y < 11; y++) rect(DUMPLING.x - 40 + y, DUMPLING.y + y, 80 - y * 2, 1, y > 6 ? '#e6cfa4' : '#f0dcb4');
      // 捏好的褶子
      g.notches.forEach((u, i) => {
        if (i >= n) return;
        const q = rim(u, -5), m = g.marks[i];
        if (!m) { oval(q.x, q.y, 6, 5, PAL.line); oval(q.x, q.y, 5, 4, '#e88a72'); oval(q.x - 1, q.y - 1, 2, 1, '#ffc0a8'); return; }
        for (let k = -1; k <= 1; k++) { const a = rim(u + k * 0.035, -2), b = rim(u + k * 0.022, -13); for (let t = 0; t <= 8; t++) rect(G.lerp(a.x, b.x, t / 8), G.lerp(a.y, b.y, t / 8), 2, 2, m === 2 ? '#d8a860' : '#e4c48c'); }
      });
      // 要走的道：绿的能行，金的正好
      band(0, 1, 7, 7, PAL.line); band(0, 1, 7, 5, DARK);
      g.notches.forEach((u, i) => { if (i < n) return; band(u - r.green, u + r.green, 7, 5, GREEN); band(u - r.gold, u + r.gold, 7, 5, GOLD); });
      const q = rim(Math.min(1, g.u), 7);
      rect(q.x - 4, q.y - 4, 8, 8, PAL.line); rect(q.x - 3, q.y - 3, 6, 6, '#ffffff');
      icon('hand', q.x - 7, q.y + 3 - (j.hitT < 0.12 ? 2 : 0));
    },
    press(j) {
      const g = j.g, r = F.RULES.press;
      back('table');
      oval(58, 80, 40, 10, 'rgba(70,36,20,0.35)');
      oval(58, 76, 40, 11, PAL.line); oval(58, 75, 39, 10, '#a8703f'); oval(58, 73, 39, 10, '#d7a468'); oval(58, 73, 34, 8, '#c08a52');      // 垫板
      if (g.rest) {                                                            // 提起来：看看花纹
        const k = Math.min(1, j.hitT / 0.25), m = g.marks[g.marks.length - 1];
        c.drawImage(cakeArt(m), 58 - 23, Math.round(38 + 6 * (1 - k)));
        rect(28, 0, 60, Math.round(26 * (1 - k)), '#8a5a3c');
        return gauge(g, r);
      }
      const down = 14 + g.v * 22, flat = 10 - g.v * 5;
      oval(58, 70 - flat / 2, 17 + g.v * 6, Math.round(flat), PAL.line); oval(58, 70 - flat / 2, 16 + g.v * 6, Math.round(flat - 1), '#f0cf96'); oval(54, 67 - flat / 2, 6, Math.max(1, Math.round(flat / 3)), '#fff0cc');
      rect(50, down - 24, 16, 24, PAL.line); rect(51, down - 24, 14, 24, '#c08a52'); rect(52, down - 24, 3, 24, '#e0b078');
      rect(31, down - 1, 54, 24, PAL.line); rect(32, down, 52, 22, '#a8703f'); rect(32, down, 52, 3, '#d7a468'); rect(34, down + 5, 4, 15, '#c08a52'); rect(32, down + 19, 52, 3, '#7a4c2c');
      for (let x = 36; x < 82; x += 8) oval(x, down + 22, 3, 2, '#7a4c2c');
      gauge(g, r);
    },
    rocket(j) {
      const g = j.g;
      back('sea');
      if (g.phase === 'choose') {
        const kinds = Object.keys(F.ROCKETS), t = (clock - j.t0) % (kinds.length * 2.6), i = Math.floor(t / 2.6);
        G.Dress.burst(c, kinds[i], 2, t - i * 2.6 + 0.2, 75, 36, 88, 32);
        j.name = F.ROCKETS[kinds[i]];
      } else j.name = '';
      const left = g.phase === 'choose' ? g.kinds.length : 3 - g.marks.length;
      for (let i = 0; i < 3; i++) { rect(24 + i * 24, 92, 14, 3, PAL.line); rect(25 + i * 24, 92, 12, 2, '#a8703f'); if (g.phase === 'choose' ? i < left : i >= 3 - left) icon('rocket', 24 + i * 24, 79); }
      if (g.phase !== 'fire') return;
      const now = g.marks.length;
      if (!g.rest && now < 3) {
        const x = 27 + now * 24, y = 93;
        if (g.hold && Math.random() < 0.7) j.fx.spark(x, y, 2, ['#fff6c8', GOLD, '#ff9a3c'], 30, 14);
        rect(x - 1, y - 1, 3, 3, g.hold ? '#ffffff' : '#ff9a3c');
        gauge(g, F.RULES.rocket);
      }
    },
    pick(j) {
      const g = j.g;
      back('street');
      for (let x = 14; x < W; x += 24) c.drawImage(G.Extras.lamp(), x, 6);
      GIFTS.forEach((q, i) => {
        person(S.look(HOSTS[i]), q.x, q.y + 8);
        const t = j.opened[i];
        if (t == null) { icon('redbag', q.x - 7, q.y + 1 + Math.round(Math.sin(clock * 3 + i) * 1.2)); return; }
        const k = Math.min(1, t / 0.4);
        rect(q.x - 6, q.y + 3, 12, 11, PAL.line); rect(q.x - 5, q.y + 4, 10, 9, '#a82a20'); rect(q.x - 5, q.y + 1, 10, 3, '#e2483a');
        const text = String(j.worth[i]), wide = 15 + text.length * 4, y = q.y - 17 - Math.round(8 * k);      // 钱数从头顶冒上来
        icon('coin', q.x - wide / 2, y);
        number(text, Math.round(q.x - wide / 2 + 16), y + 5, GOLD);
      });
    },
    riddle(j) {
      const g = j.g;
      back('night');
      for (let x = 0; x <= W; x += 2) rect(x, 8 + 5 * Math.sin((x / W) * Math.PI), 2, 1, PAL.line);
      for (let i = 0; i < 3; i++) {
        const done = i < g.marks.length, now = i === g.i && !g.done, x = 25 + i * 50 + (now ? Math.round(Math.sin(clock * 2.2) * 2) : 0);
        const lamp = riddleLamp(done ? (g.marks[i] ? 'yes' : 'no') : now ? 'now' : 'dim');
        if (now) for (let r = 26; r > 14; r -= 4) oval(x, 38, r, r - 2, `rgba(255,214,120,${0.07 + (26 - r) * 0.006})`);
        c.drawImage(lamp, x - 16, 14);
      }
    },
    kite(j) {
      const g = j.g, r = F.RULES.kite, at = (v) => 76 - v * 66;
      back('sky');
      // 那股风：一道道往右吹的白线
      const top = at(g.center + r.band), bot = at(g.center - r.band);
      rect(0, top, W, bot - top, g.ok ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.22)');
      for (let i = 0; i < 9; i++) { const x = ((clock * 46 + i * 41) % (W + 40)) - 30, y = top + 2 + ((i * 7) % Math.max(1, bot - top - 4)); rect(x, y, 16 + (i % 3) * 6, 1, '#ffffff'); }
      const x = 92 + Math.sin(clock * 1.7) * 5, y = at(g.v);
      for (let i = 0; i <= 40; i++) { const u = i / 40; rect(G.lerp(27, x, u), G.lerp(72, y, u) + 16 * u * (1 - u), 1, 1, '#7a6a80'); }
      person(S.her(G.state), 20, 86, 'right');
      icon('kite', x - 16, y - 13, 2);
      if (g.ok && Math.random() < 0.2) j.fx.spark(x, y, 1, ['#fff6c8', GOLD], 24, 6);
      meter(38, 96, g.frac, r);
      rect(38, 95, 96 * Math.max(0, 1 - g.t / r.dur), 2, '#ffffff');
    },
    drum(j) {
      const g = j.g, r = F.RULES.drum, q = F.race(g), LANE = { x: 34, v: 74, y: 92 };
      back('river');
      const beat = j.hitT < 0.2 ? 1 : 0, go = (k) => 2 + G.clamp(k, 0, 1) * 84;
      for (const [k, y, mine, step] of [[q.rival, 18, false, Math.floor(clock * 3.2) % 2], [q.me, 49, true, beat]]) {
        const x = go(k), bob = Math.round(Math.sin(clock * 5 + y));
        for (let i = 0; i < 5; i++) rect(x - 4 - i * 5 - ((clock * 30) % 5), y + 18 + (i % 2) * 2, 4, 1, 'rgba(255,255,255,0.7)');
        c.drawImage(boatArt(mine, step), Math.round(x), y + bob);
      }
      frame(13, LANE.y - 5, 124, 9);
      rect(13, LANE.y - 5, 124, 9, DARK);
      rect(LANE.x - r.green * LANE.v, LANE.y - 5, r.green * 2 * LANE.v, 9, GREEN);
      rect(LANE.x - r.gold * LANE.v, LANE.y - 5, r.gold * 2 * LANE.v, 9, GOLD);
      if (j.hits && j.hitT < 0.14) rect(LANE.x - 8, LANE.y - 8, 16, 15, ['#8a8496', '#c8f0a0', '#ffffff'][j.last]);
      for (let i = g.marks.length; i < g.beats.length; i++) {
        const x = LANE.x + (g.beats[i] - g.t) * LANE.v;
        if (x > 132 || x < 17) continue;
        oval(x, LANE.y - 1, 5, 5, PAL.line); oval(x, LANE.y - 1, 4, 4, '#d8403a'); oval(x, LANE.y - 1, 2, 2, '#fff2d8');
      }
    },
    wish(j) { floats(j, 0); },
  };
  /** 河灯顺水漂；away 是自己那盏漂出去多远（0–1）。 */
  function floats(j, away) {
    back('milky');
    for (let i = 0; i < 7; i++) {
      const x = ((clock * (3 + (i % 3)) + i * 27) % (W + 20)) - 10, y = 46 + ((i * 17) % 38);
      oval(x, y + 7, 7, 2, 'rgba(255,190,110,0.28)');
      c.drawImage(G.Extras.float(Math.floor(clock * 2 + i) % 2), Math.round(x - 5), y);
    }
    const x = 75 + away * 48, y = 72 - away * 26, k = away < 0.6 ? 2 : 1;
    oval(x, y + 14 * k / 2, 11 * k, 3 * k, 'rgba(255,200,120,0.34)');
    c.drawImage(memo('float2:' + k + (Math.floor(clock * 3) % 2), () => Px.scale(G.Extras.float(Math.floor(clock * 3) % 2), k)), Math.round(x - 5.5 * k), Math.round(y - 4 * k));
  }

  // ---------- 进门看见的、玩完看见的 ----------

  const NIGHT = { eve: 1, lantern: 1, seven: 1, moon: 1 };
  /** 台子前头：背后是村子，彩串挂在上头。 */
  function scene(id, ready) {
    const bg = memo('scene:' + id, () => {
      const b = Px.brush(W, H), dark = NIGHT[id], snow = id === 'solstice' || id === 'eve';
      for (let y = 0; y < 60; y++) b.r(0, y, W, 1, dark ? C.mix('#1c1c44', '#54407a', y / 60) : C.mix('#8accee', '#dcf0ee', y / 60));
      if (dark) stars(b, 40, 44, 81);
      if (id === 'moon') b.ell(118, 20, 13, 13, '#fff2b4').ell(118, 20, 11, 11, '#fffbe0').ell(114, 18, 3, 2, '#f2e2a0').ell(122, 24, 2, 2, '#f2e2a0');
      const ground = snow ? (dark ? '#8f9cc4' : '#eef4fb') : dark ? '#4a6a5a' : '#8fcf6a';
      b.ell(24, 66, 56, 18, C.dim(ground, 0.18)).ell(128, 68, 50, 18, C.dim(ground, 0.12)).r(0, 62, W, H - 62, ground);
      for (let i = 0; i < 46; i++) b.p(G.hash2(i, 91) * W, 64 + G.hash2(i, 92) * 38, C.dim(ground, 0.12));
      b.r(0, 90, W, 14, dark ? '#7a6456' : '#d8b483').r(0, 90, W, 1, dark ? '#5c4a44' : '#b08a5a');
      return b.c;
    });
    c.drawImage(bg, 0, 0);
    for (let x = 0; x <= W; x += 1) rect(x, 5 + 7 * Math.sin((x / W) * Math.PI), 1, 1, PAL.line);
    for (let i = 0; i < 7; i++) { const x = 11 + i * 21, o = A.hang(id, i); c.drawImage(o, Math.round(x - o.width / 2 + Math.sin(clock * 1.6 + i) * 1.1), Math.round(6 + 7 * Math.sin((x / W) * Math.PI))); }
    const stall = A.stall(id, ready), piece = ready ? A.piece(id, Math.floor(clock * (id === 'solstice' ? 6 : 1.4)) % 2) : null;
    oval(48, 92, 30, 3, 'rgba(43,34,51,0.3)');
    c.drawImage(stall, 20, 94 - stall.height);
    if (piece) { oval(114, 93, piece.width / 2, 3, 'rgba(43,34,51,0.3)'); c.drawImage(piece, Math.round(114 - piece.width / 2), 95 - piece.height); }
  }

  /** 玩完了：成品亮相。 */
  function drawDone(j) {
    const id = j.id, k = Math.min(1, j.doneT / 0.3), n = j.g.grade;
    if (j.kind === 'rocket') {
      back('sea');
      const t = j.doneT % 6.4;
      j.g.kinds.forEach((kind, i) => G.Dress.burst(c, kind, j.g.marks[i], t - i * 1.7, [38, 112, 75][i], [34, 30, 42][i], 88, 30));
      return;
    }
    if (j.kind === 'wish') { floats(j, Math.min(1, j.doneT / 2.4)); return; }
    if (j.kind === 'pick') { DRAW.pick(j); return; }
    back(j.kind === 'kite' ? 'sky' : j.kind === 'drum' ? 'river' : j.kind === 'riddle' ? 'night' : 'table');
    if (n === 2) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + clock * 0.7; for (let r = 24; r < 24 + 22 * k; r += 3) rect(75 + Math.cos(a) * r, 40 + Math.sin(a) * r * 0.8, 2, 2, r % 2 ? '#ffb84d' : '#ffe27a'); }
    const s = Math.round(48 * (0.6 + 0.4 * k)), y = 40 + Math.round(Math.sin(clock * 3) * 1.4);
    oval(75, 68, 26, 4, 'rgba(43,34,51,0.4)');
    c.drawImage(j.kind === 'press' ? cakeArt(n) : G.Icons.get(F.dish(id) || A.emblem(id)), 75 - s / 2, y - s / 2, s, s);
    if (n === 2 && Math.random() < 0.25) j.fx.spark(40 + Math.random() * 70, 20 + Math.random() * 30, 1, ['#fff6c8', GOLD], 10, 4);
  }

  // ---------- 窗口里的字和按钮 ----------

  const q = (sel) => job.root.querySelector(sel);
  const esc = (v) => G.UI.esc(v);
  const GRADE = ['热闹就好', '不错', '漂亮！'];
  const TIMED = new Set(['crimp', 'drum', 'kite', 'press']);         // 手上不能停的几样，玩到一半关不掉
  const busy = () => !!job && job.phase === 'play' && (TIMED.has(job.kind) || job.g.phase === 'fire');

  const TOTAL = { crimp: 5, press: 3, rocket: 3 };
  /** 每一下得了多少。 */
  function pips() {
    const g = job.g, node = q('.pips');
    if (!node) return;
    if (g.kind === 'kite') { node.innerHTML = `<b class="${g.frac >= F.RULES.kite.perfect ? 'm2' : ''}">待在风里 ${Math.round(100 * Math.min(1, g.frac))}%</b>`; return; }
    if (g.kind === 'drum') { const r = F.race(g); node.innerHTML = `<b class="${r.me > r.rival ? 'm2' : ''}">${r.me > r.rival ? '领先' : '落后'} ${Math.round(Math.abs(r.me - r.rival) * 100)} 尺</b>`; return; }
    let h = '';
    for (let i = 0; i < TOTAL[g.kind]; i++) h += `<i class="${i < g.marks.length ? 'm' + g.marks[i] : ''}">${i < g.marks.length ? ['×', '✓', '★'][g.marks[i]] : ''}</i>`;
    node.innerHTML = h;
  }

  /** 进场时说一句能得什么。 */
  function prize(id) {
    const dish = F.dish(id), r = dish && G.RECIPES[dish];
    if (F.played(G.state)) return '今天的节礼领过了，再玩图个热闹';
    return `有节礼：金币${dish ? `、几份${r.name}` : ''}${dish && r.fest && !G.state.known[dish] ? '，还学会怎么做' : ''}`;
  }
  /** 玩完得了什么。 */
  function gains(o) {
    const s = G.state, bits = [];
    if (o.coins) bits.push(`${G.Icons.img('coin', 's')}<b>+${o.coins}</b>`);
    if (o.n) bits.push(`${G.Icons.img(o.dish, 's')}<b>${esc(G.RECIPES[o.dish].name)} ×${o.n}</b>`);
    const more = o.learned ? `学会了「${G.RECIPES[o.dish].name}」，过节这几天都能做来卖`
      : !o.first ? '节礼今天领过了' : o.id === 'eve' ? '晚上八点在海边放，看过的客人小费多五成'
        : o.id === 'seven' ? F.WISHES[job.g.wish].desc + '，今晚睡一觉就应验' : o.dish ? `${G.RECIPES[o.dish].name}已经在出餐台上了` : '';
    const also = o.learned && o.id === 'eve' ? '晚上八点在海边放，看过的客人小费多五成' : o.learned && o.id === 'seven' ? F.WISHES[job.g.wish].desc + '，今晚睡一觉就应验' : '';
    return `${bits.length ? `<div class="fair-gain">${bits.map((h) => `<span>${h}</span>`).join('')}</div>` : ''}${more ? `<div>${G.UI.phrases(more)}</div>` : ''}${also ? `<div>${G.UI.phrases(also)}</div>` : ''}`;
  }

  function show() {
    const j = job, id = j.id, f = G.FESTS[id], g = j.g;
    j.root.className = `wok fair at-${j.phase} k-${j.kind}${busy() ? ' busy' : ''}`;
    const tip = q('.wok-tip'), foot = q('.wok-foot'), grade = q('.wok-grade');
    grade.textContent = '';
    grade.className = 'wok-grade';
    if (j.phase === 'eve') {
      tip.innerHTML = `<b>明天是${f.name}</b>${G.UI.phrases(`台子先搭起来，明天来${f.play}`)}`;
      foot.innerHTML = '<button class="act go" data-a="close">好</button>';
    } else if (j.phase === 'intro') {
      tip.innerHTML = `<b>${f.play}</b>${G.UI.phrases(f.how)}`;
      foot.innerHTML = `<button class="act go" data-a="go">开始<small>${G.UI.phrases(prize(id))}</small></button>`;
    } else if (j.phase === 'play') {
      if (j.kind === 'riddle') {
        const r = g.list[g.i];
        tip.innerHTML = `<b>${G.UI.phrases(r.q)}</b><span>第 ${g.i + 1} 道，猜一样东西</span>`;
        foot.innerHTML = r.options.map((o, i) => `<button class="act alt" data-a="pick" data-i="${i}">${esc(o)}</button>`).join('');
      } else if (j.kind === 'wish') {
        tip.innerHTML = '<b>许哪个愿？</b>';
        foot.innerHTML = F.WISHES.map((w, i) => `<button class="act alt" data-a="pick" data-i="${i}">${G.Icons.img(w.icon, 's')} ${esc(w.name)}<small>${G.UI.phrases(w.desc)}</small></button>`).join('');
      } else if (j.kind === 'rocket' && g.phase === 'choose') {
        tip.innerHTML = `<b>还要挑 ${3 - g.kinds.length} 支</b><span>${g.kinds.length ? '挑了 ' + g.kinds.map((k) => F.ROCKETS[k]).join('、') : '能挑重样的'}</span>`;
        foot.innerHTML = Object.keys(F.ROCKETS).map((k) => `<button class="act alt" data-a="kind" data-k="${k}">${F.ROCKETS[k]}</button>`).join('');
      } else if (j.kind === 'pick') {
        tip.innerHTML = `<b>还能拆 ${3 - g.open.length} 个</b><span>点红包拆开</span>`;
        foot.innerHTML = '';
      } else {
        tip.innerHTML = `<span>${G.UI.phrases(f.how)}</span>`;
        foot.innerHTML = '<div class="pips" aria-live="off"></div>';
        pips();
      }
    } else {
      grade.className = 'wok-grade g' + g.grade;
      grade.textContent = j.kind === 'pick' ? '' : j.kind === 'wish' ? '许好了' : GRADE[g.grade];
      tip.innerHTML = `${j.kind === 'wish' ? '' : `<b>${G.UI.phrases(j.kind === 'pick' ? '新年好！' : f.win[g.grade])}</b>`}${gains(j.out)}`;
      foot.innerHTML = '<button class="act alt" data-a="go">再玩一次</button><button class="act go" data-a="close">好了</button>';
    }
  }

  function begin() {
    const j = job, E = G.Evening.EARN_GOAL[G.state.buildings.restaurant];
    j.g = F.start(j.id);
    Object.assign(j, { phase: 'play', hits: 0, hitT: 9, last: 0, out: null, doneT: 0, opened: {}, shells: [], t0: clock, name: '' });
    if (j.kind === 'pick') j.worth = j.g.gifts.map((v) => Math.round(E * v));
    show();
  }
  function finish() {
    const j = job;
    j.out = F.finish(G.state, j.g);
    j.phase = 'done';
    j.doneT = 0;
    if (j.g.grade && j.kind !== 'rocket') j.fx.spark(75, 44, j.g.grade === 2 ? 34 : 14, j.g.grade === 2 ? ['#fff6c8', GOLD, '#ff9a3c'] : ['#fff6c8', '#c8f0a0'], j.g.grade === 2 ? 90 : 50, 40);
    show();
  }

  // ---------- 手指 ----------

  /** 新得了一下分：火花、声音、烟花升空。 */
  function scored(m) {
    const j = job, g = j.g;
    j.hits++; j.hitT = 0; j.last = m;
    G.bus.emit('fair:hit', { mark: m, kind: j.kind });
    const cols = m === 2 ? ['#fff6c8', GOLD, '#ff9a3c'] : m ? ['#c8f0a0', '#fff6c8'] : ['#8a8496'], n = [3, 8, 16][m], v = [24, 44, 70][m];
    if (j.kind === 'crimp') { const p = rim(g.notches[g.marks.length - 1], 0); j.fx.spark(p.x, p.y, n, cols, v, 20); }
    else if (j.kind === 'press') j.fx.spark(58, 60, n, cols, v, 26);
    else if (j.kind === 'drum') j.fx.spark(34, 86, n, cols, v, 20);
    else if (j.kind === 'rocket') { const i = g.marks.length - 1; j.shells.push({ kind: g.kinds[i], mark: m, t: 0, x: [48, 86, 64][i], y: [36, 32, 40][i] }); G.bus.emit('fair:launch', { mark: m }); }
    pips();
  }
  /** 按下去。at 是手指在画面里的位置（逻辑像素），拆红包要用。 */
  function press(at) {
    if (!job || job.phase !== 'play') return;
    const j = job, g = j.g, n = g.marks.length;
    if (j.kind === 'riddle' || j.kind === 'wish' || (j.kind === 'rocket' && g.phase === 'choose')) return;      // 这几样点按钮
    if (j.kind === 'pick') {
      if (at) GIFTS.forEach((o, i) => { if (Math.abs(at.x - o.x) < 23 && Math.abs(at.y - o.y) < 21) unwrap(i); });
      return;
    }
    F.press(g);
    if (j.kind === 'drum') G.bus.emit('fair:drum', {});
    if (g.marks.length > n) scored(g.marks[n]);
  }
  function unwrap(i) {
    const j = job, n = j.g.open.length;
    F.press(j.g, i);
    if (j.g.open.length === n) return;
    j.opened[i] = 0;
    j.fx.spark(GIFTS[i].x, GIFTS[i].y + 6, 14, ['#fff6c8', GOLD, '#e2483a'], 60, 30);
    G.bus.emit('fair:open', {});
    if (!j.g.done) show();
  }
  function release() {
    if (!job || job.phase !== 'play') return;
    const g = job.g, n = g.marks.length;
    F.release(g);
    if (g.marks.length > n) scored(g.marks[n]);
  }
  function choose(arg) {
    const j = job, g = j.g, n = g.marks.length;
    if (g.rest || g.done) return;
    F.press(g, arg);
    if (j.kind === 'riddle' && g.marks.length > n) {
      const r = g.list[g.i];
      q('.wok-foot').querySelectorAll('button').forEach((b, i) => { b.disabled = true; b.classList.add(i === r.answer ? 'right' : i === arg ? 'wrong' : 'off'); });
      G.bus.emit('fair:hit', { mark: g.marks[n], kind: j.kind });
    } else if (j.kind === 'rocket') { G.bus.emit('fair:open', {}); show(); }
  }

  G.Panels.define('fair', {
    title: () => { const s = G.state, id = F.today(s) || F.next(s); return id ? `${G.FESTS[id].name} · ${G.FESTS[id].play}` : '节庆台'; },
    sub: () => (F.today(G.state) ? (F.played(G.state) ? '今天玩过了' : '玩的时候钟停着') : '明天开玩'),
    dialog: true,
    cls: 'wok-sheet fair-sheet',
    locked: busy,
    render: () => `<div class="wok fair">
      <div class="wok-view"><canvas width="${W}" height="${H}"></canvas><div class="fair-name" aria-hidden="true"></div><div class="wok-grade" aria-live="polite"></div></div>
      <div class="wok-side"><div class="wok-tip"></div><div class="wok-foot"></div></div></div>`,
    onOpen: (body) => {
      const s = G.state, id = F.today(s) || F.next(s), root = body.querySelector('.wok'), cv = root.querySelector('canvas');
      if (!id) return;
      job = { id, kind: G.FESTS[id].kind, phase: F.today(s) ? 'intro' : 'eve', root, cv, fx: G.Arcade.sparks(rect), g: null, out: null, hits: 0, hitT: 9, last: 0, doneT: 0, opened: {}, shells: [], t0: clock, name: '', shown: '' };
      c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      G.Arcade.fit(cv);
      show();
      const sheet = body.parentElement;
      sheet.addEventListener('pointerdown', (e) => {
        if (e.button || !job) return;
        const r = job.cv.getBoundingClientRect();
        press({ x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H });
      });
      for (const evt of ['pointerup', 'pointercancel', 'pointerleave']) sheet.addEventListener(evt, release);
    },
    onClose: () => { job = null; },
    on: (a, d) => {
      const j = job;
      if (!j || (j.phase === 'done' && j.doneT < 0.45)) return;                 // 手还没停下来，先不认
      if (a === 'close') G.Panels.close();
      else if (a === 'go' && j.phase !== 'play') begin();
      else if (a === 'pick') choose(+d.i);
      else if (a === 'kind') choose(d.k);
    },
  });

  // ---------- 每帧和键盘 ----------

  function step(dt) {
    const j = job, g = j.g;
    j.hitT += dt;
    for (const i of Object.keys(j.opened)) j.opened[i] += dt;
    if (j.phase === 'play') {
      const n = g.marks.length, i = g.i;
      if (g.done) { if ((j.doneT += dt) > (j.kind === 'pick' ? 0.9 : 0.35)) finish(); }       // 最后一下看清楚了再翻页
      else {
        F.update(g, dt);
        for (let k = n; k < g.marks.length; k++) scored(g.marks[k]);
        if (j.kind === 'riddle' && g.i !== i) show();                          // 换下一道
        if (j.kind === 'kite' || j.kind === 'drum') pips();
      }
      if (!job) return;
    } else j.doneT += dt;
    if (j.phase === 'eve' || j.phase === 'intro') scene(j.id, j.phase === 'intro');
    else if (j.phase === 'done') drawDone(j);
    else DRAW[j.kind](j);
    for (const f of j.shells) { f.t += dt; G.Dress.burst(c, f.kind, f.mark, f.t, f.x, f.y, 88, 30); if (f.t >= G.Dress.RISE && !f.boom) { f.boom = 1; G.bus.emit('fair:boom', { mark: f.mark }); } }
    j.shells = j.phase === 'play' ? j.shells.filter((f) => f.t < G.Dress.LAST) : [];
    j.fx.draw(dt);
    const name = j.phase === 'play' ? j.name : '';
    if (name !== j.shown) { j.shown = name; q('.fair-name').textContent = name; }
  }
  /** 每帧调用（面板开着、世界停着的时候也要走）。 */
  V.update = (dt) => { clock += dt; if (job) step(dt); };
  /** 正开着的小窗（测试用）。 */
  V.current = () => job;

  V.init = () => {
    const refit = () => { if (job) G.Arcade.fit(job.cv); };
    window.addEventListener('resize', refit);
    window.addEventListener('orientationchange', () => setTimeout(refit, 250));
    window.addEventListener('keydown', (e) => {
      if (!job || job.phase !== 'play') return;
      if (/^[1-6]$/.test(e.key)) {                                             // 数字键：拆第几个红包、选第几个
        if (job.kind === 'pick') unwrap(e.key - 1);
        else { const b = q('.wok-foot').querySelectorAll('button:not(:disabled)')[e.key - 1]; if (b) b.click(); }
        return;
      }
      if ((e.key !== ' ' && e.key !== 'Enter') || !busy()) return;
      e.preventDefault();
      if (!e.repeat) press();
    });
    window.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') release(); });
    window.addEventListener('blur', release);
  };
})(globalThis.G = globalThis.G || {});
