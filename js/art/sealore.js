// 「第七盏渔火」的十幅画：漂来的小灯、下水、六盏灯各一幅、塔顶上看见的七盏灯、六条船靠岸。台词在 js/sealore.js。
// 画法和零件跟 scenery.js、lore.js 一样；船是 art/sea.js 里那些，不带人的那一版，人在这儿单画，好说话、端碗。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, O = G.Objects, T = G.TownArt.kit;
  const { NIGHT, still, part, fade, ridge, stars, moon, glints, shine, mist, night, person, hop, bank, treeAt, shop, pole, stand, lay, ease, wrap, out } = G.Scenery.kit;
  const { lit, dim } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', LINE = PAL.line, GOLD = '#ffd65a';
  const A = () => G.SeaArt;                                             // art/sea.js 排在后头，画的时候才有

  // ---------- 人 ----------
  const HER = '阿渔';
  const look = (v, who) => (who === HER ? S.her(v.s) : who === '阿舟' ? S.ZHOU : who === '老周' ? S.OLD_ZHOU : A().WHO[who]);
  const put = (g, v, who, dir, x, y, o) => person(g, (o && o.look) || look(v, who), dir, x, y, Object.assign({ hop: hop(v, who) }, o));
  const since = (v, name) => (v.mem[name] == null ? -1 : v.t - v.mem[name]);
  /** 从 a 走到 b，到了 walk 是 0。 */
  const go = (v, at, a, b, speed) => { const t = at == null ? 0 : (v.t - at) * (speed || 26), n = Math.abs(b - a); return { x: a + Math.sign(b - a) * Math.min(t, n), walk: at != null && t < n ? v.t : 0 }; };
  /** 一样东西冒出来的那一下：从 0 弹到 1。 */
  const popIn = (v, name) => { const t = since(v, name); return t < 0 ? 0 : t > 0.3 ? 1 : ease(t / 0.3); };

  // ---------- 海 ----------
  const SKY = {
    dawn: ['#7fa8d0', '#a9c6da', '#e0d6cc', '#ffdcae', '#ffc890'], day: ['#5fb0dc', '#8fcbe6', '#c4e4ea', '#eef4dc'],
    dusk: ['#3a3f7c', '#6f5490', '#b86a86', '#ee9070', '#ffcf8a'], night: NIGHT, fog: ['#aebac8', '#bcc7d2', '#cbd4dc', '#d6dde2'],
  };
  const SEA = { dawn: ['#e8c8a4', '#8fbcc4', '#5fa0b8', '#3f82a8'], day: ['#8fd4dc', '#4fa8cc', '#2f84b4', '#266d9f'], dusk: ['#f0a884', '#a8789a', '#5a6a9a', '#3a4a80'], night: ['#33457e', '#22326a', '#18265a', '#101a46'], fog: ['#ccd5dc', '#b2c0cb', '#98aab8', '#8296a8'] };
  const GLINT = { dawn: '#ffeccc', day: '#e4fbff', dusk: '#ffd9b0', night: '#8fa8e0', fog: '#e6edf2' };
  /** 一片海：天、水、一道道慢慢挪的波纹。 */
  function sea(g, W, H, v, when, o) {
    const q = o || {}, { hz } = lay(W, H), t = v.t;
    g.drawImage(still('sea:' + when, W, H, (b) => {
      fade(b, 0, hz + 1, SKY[when]);
      if (when === 'night') { stars(b, Math.round(hz * 0.92), Math.round(W * 0.2)); moon(b, Math.round(W * 0.84), Math.round(hz * 0.26), Math.round(G.clamp(W * 0.07, 6, 10))); }
      if (when === 'day' || when === 'dawn') for (const [x, y, r] of [[0.14, 0.4, 12], [0.26, 0.52, 8], [0.78, 0.3, 13]]) T.puff(b, W * x, hz * y, r, '#fffaf4', when === 'day' ? '#d4e6ee' : '#f0d8c8');
      if (when === 'dawn') b.ell(W * 0.3, hz, 9, 9, '#fff0c8').ell(W * 0.3, hz, 7, 7, '#fffbe6');
      fade(b, hz, H, SEA[when]);
      return b.c;
    }), 0, 0);
    for (let i = 0, y = hz + 3; y < H; i++, y += 3 + Math.floor(i * 0.6)) {      // 波纹：越近越长、挪得越快
      const k = (y - hz) / (H - hz), len = 5 + k * 16, gap = 15 + k * 30;
      g.fillStyle = GLINT[when];
      g.globalAlpha = (when === 'fog' ? 0.3 : 0.34) * (0.6 + 0.4 * Math.sin(t * 0.8 + i * 1.7));
      for (let x = -gap + wrap(i * 23 + t * (2 + 5 * k) * (i % 2 ? 1 : -0.7), gap * 2); x < W; x += gap * 2) g.fillRect(Math.round(x + Math.sin(t * 0.7 + i) * 2), y, Math.round(len * (0.6 + 0.4 * G.hash2(i, Math.round(x / 40) + 9))), 1);
      g.globalAlpha = 1;
    }
    glints(g, W, hz + 2, H, t, GLINT[when], q.glints == null ? Math.round(W * 0.09) : q.glints);
    return { hz };
  }
  const rock = (t, k) => Math.round(Math.sin(t * 1.5 + (k || 0)) * 1.2);
  /** 船身在水里的一圈：深色的影子，几道亮边。 */
  function wash(g, x, y, half, t, when) {
    g.fillStyle = when === 'night' ? 'rgba(8,12,40,0.45)' : 'rgba(20,50,90,0.32)';
    g.fillRect(Math.round(x - half), Math.round(y), Math.round(half * 2), 3); g.fillRect(Math.round(x - half * 0.8), Math.round(y + 3), Math.round(half * 1.6), 2);
    g.fillStyle = when === 'night' ? 'rgba(160,190,240,0.5)' : 'rgba(240,252,255,0.75)';
    for (let i = 0; i < 6; i++) { const w = 4 + 5 * G.hash2(i, 3), s = Math.sin(t * 1.1 + i * 2); g.fillRect(Math.round(x - half - 5 + i * (half * 2 + 6) / 6 + s * 2), Math.round(y + 2 + (i % 3)), Math.round(w), 1); }
  }
  /** 一条灯船：先画船，再画人（people 里画），最后盖上近处的船帮。返回它的灯。 */
  function ship(g, id, x, y, v, people, o) {
    const q = o || {}, s = A().vessel(id, Math.floor(v.t * 1.4) % 2, false, true), up = rock(v.t, q.phase);
    wash(g, x, y - 1, q.half || 26, v.t, q.when || 'night');
    g.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay + up));
    if (people) people(up);
    g.drawImage(s.c.front, Math.round(x - s.ax), Math.round(y - s.ay + up));
    return s.lamps.map((l) => ({ x: x + l.x, y: y + l.y + up, r: l.r, a: 0.26 }));
  }
  /** 她的船停在左边，船头挨着人家：她站在船头。x 是船心。 */
  function hers(g, v, x, y, o) {
    const q = o || {}, b = A().boat({ lv: Math.max(1, v.s.buildings.dock), ang: 0, step: -1, furl: true, front: true, food: q.food == null ? 1 : q.food }), up = rock(v.t, 1.3);
    wash(g, x, y - 1, 22, v.t, q.when || 'night');
    g.drawImage(b.c, Math.round(x - b.ax), Math.round(y - b.ay + up));
    if (q.mate) put(g, v, '老周', 'right', x - 13, y + up - 1, { flat: true });
    put(g, v, HER, q.dir || 'right', x + (q.at == null ? 12 : q.at), y + 1 + up, { flat: true });
    g.drawImage(b.c.front, Math.round(x - b.ax), Math.round(y - b.ay + up));
    return { x: x + b.lamp.x - b.ax, y: y + b.lamp.y - b.ay + up, r: 32, a: 0.2 };
  }

  // ---------- 东西 ----------
  const BOWLS = { hot: ['#e2502a', '#ffb07a'], mild: ['#fff2d0', '#ffffff'], soup: ['#ffe6a4', '#fff8dc'], red: ['#f0903a', '#ffd08a'] };
  /** 一只碗，9 × 7：里头盛什么看 BOWLS。 */
  const bowl = (kind) => part('sea:bowl:' + kind, () => { const b = Px.brush(10, 6), [a, c] = BOWLS[kind] || ['#d8cdb8', '#efe6d4']; b.r(0, 1, 10, 2, '#fff8e8').r(1, 0, 8, 2, a).r(3, 0, 3, 1, c).r(1, 3, 8, 2, '#6f9fc4').r(1, 3, 8, 1, '#a8cce4').r(3, 5, 4, 1, '#4f7a9c'); return out(b); });
  const steam = (g, x, y, t) => { g.fillStyle = '#fffaf0'; for (let i = 0; i < 3; i++) { const k = wrap(t * 0.55 + i * 0.34, 1); g.globalAlpha = 0.75 * (1 - k); g.fillRect(Math.round(x - 3 + i * 3 + Math.sin(t * 2.4 + i * 2) * 1.2), Math.round(y - 2 - k * 9), 1, 2); } g.globalAlpha = 1; };
  const serve = (g, x, y, kind, t) => { g.drawImage(bowl(kind), Math.round(x) - 6, Math.round(y) - 7); if (kind !== 'empty' && t != null) steam(g, x, y - 6, t); };
  /** 巴掌大的小灯：油纸糊的，竹篾的骨架，底下一块小木板。lean 是歪着（卡住的时候）。 */
  const smallLamp = (on, lean) => part(`sea:lamp:${on ? 1 : 0}:${lean ? 1 : 0}`, () => {
    const b = Px.brush(9, 12), c = on ? '#ffc860' : '#d8c49a', e = on ? '#ffe9a8' : '#efe2be';
    b.r(3, 0, 3, 1, WOODD).r(2, 1, 5, 1, WOOD).r(1, 2, 7, 7, c).r(2, 2, 3, 7, e).r(1, 5, 7, 1, on ? '#e89a3a' : '#b89a6a').r(1, 2, 1, 7, on ? '#c8782a' : '#a8885c').r(7, 2, 1, 7, on ? '#c8782a' : '#a8885c').r(1, 9, 7, 1, WOOD).r(0, 10, 9, 1, WOODL).r(0, 11, 9, 1, WOODD);
    if (on) b.r(3, 4, 3, 4, '#fff8dc');
    if (!lean) return out(b);
    const q = Px.brush(12, 12); for (let y = 0; y < 12; y++) q.g.drawImage(b.c, 0, y, 9, 1, Math.floor((11 - y) / 4), y, 9, 1);
    return out(q);
  });
  const folded = () => part('sea:folded', () => { const b = Px.brush(9, 5); b.r(0, 0, 9, 5, '#f6ead0').r(0, 0, 9, 1, '#ffffff').r(4, 0, 1, 5, '#d8c39a'); return out(b); });

  /** 那张单子：六样笔迹、七行字，第七行空着。n 是写到第几行看得见，done 是划掉几行。 */
  const HANDS = [
    ['#3a2a30', [3, 2, 3, 0, 2, 3, 3, 2], 'pepper2'], ['#2f5f6a', [2, 2, 2], 'hot'], ['#5a3a1e', [3, 3, 1, 0, 2, 2, 3, 3, 0, 3], 'dozen'],
    ['#26263a', [2, 3, 2, 2], 'dry'], ['#a8322c', [4, 4, 0, 3, 4, 3], 'sweet'], ['#4a4a5e', [3, 2, 2, 3], 'soup'],
  ];
  const slip = (n, done) => part(`sea:slip:${n}:${done || 0}`, () => {
    const b = Px.brush(88, 90);
    b.r(0, 2, 88, 86, '#f6ead0').r(0, 2, 88, 1, '#fffaf0').r(87, 2, 1, 86, '#d8c39a').r(0, 87, 88, 1, '#c8b080').r(29, 2, 1, 85, '#e6d6b0').r(58, 2, 1, 85, '#e6d6b0').r(0, 44, 88, 1, '#e6d6b0');      // 折过的印子
    b.clear(0, 2, 2, 1).clear(86, 2, 2, 1).clear(0, 86, 1, 2).clear(87, 87, 1, 1);
    for (let i = 0; i < 7; i++) {
      const y = 8 + i * 11;
      b.r(5, y + 7, 78, 1, '#dcc8a0');
      if (i >= n || i === 6) continue;
      const [ink, word, sign] = HANDS[i];
      let x = 7;
      word.forEach((w, k) => {                                           // 一个个墨团，远看是字
        if (w) for (let q = 0; q < w * 2 + 3; q++) { const a = Math.floor(G.hash2(i * 31 + k * 7 + q, 3) * 5), c = Math.floor(G.hash2(i * 17 + k * 5 + q, 9) * 6), wide = G.hash2(q + k, i + 2) < 0.5; b.r(x + (wide ? Math.min(a, 2) : a), y + c + (i === 4 ? (k % 2) : 0), wide ? 3 : 1, wide ? 1 : 2, ink); }
        x += w ? 6 : 3;
      });
      mark(b, 70, y - 1, sign);
      if (i < (done || 0)) b.r(5, y + 3, 62, 1, '#c8353f').r(8, y + 4, 56, 1, '#c8353f');
    }
    return out(b);
  });
  /** 每行后头画的小样子。 */
  function mark(b, x, y, sign) {
    const cup = (cx, c) => b.r(cx, y + 3, 7, 1, '#fff8e8').r(cx, y + 4, 7, 2, '#6f9fc4').r(cx + 2, y + 6, 3, 1, '#4f7a9c').r(cx + 1, y + 2, 5, 1, c);
    if (sign === 'pepper2') { cup(x - 1, '#e2502a'); cup(x + 7, '#fff2d0'); }
    if (sign === 'hot') { cup(x + 3, '#ffe6a4'); b.p(x + 4, y, '#c8553d').p(x + 5, y + 1, '#c8553d').p(x + 8, y, '#c8553d').p(x + 7, y + 1, '#c8553d'); }
    if (sign === 'dozen') for (let i = 0; i < 12; i++) b.r(x - 1 + (i % 6) * 3, y + 1 + Math.floor(i / 6) * 4, 2, 2, '#6f9fc4').r(x - 1 + (i % 6) * 3, y + Math.floor(i / 6) * 4, 2, 1, '#a8763a');
    if (sign === 'dry') { b.r(x + 5, y, 1, 1, '#4f8fb8').r(x + 4, y + 1, 3, 2, '#4f8fb8').r(x + 3, y + 3, 5, 3, '#4f8fb8').line(x + 1, y + 6, x + 9, y - 1, '#c8353f').line(x + 1, y + 7, x + 9, y, '#c8353f'); }
    if (sign === 'sweet') b.r(x + 3, y + 2, 5, 4, '#f29aa6').r(x + 4, y + 2, 1, 4, '#fff8e8').r(x + 1, y + 1, 2, 2, '#e2607a').r(x + 1, y + 5, 2, 2, '#e2607a').r(x + 8, y + 1, 2, 2, '#e2607a').r(x + 8, y + 5, 2, 2, '#e2607a');
    if (sign === 'soup') { cup(x + 3, '#ffe6a4'); }
  }
  const card = (g, c, W, y, k) => { const h = Math.round(c.height * k); if (h > 0) g.drawImage(c, 0, 0, c.width, c.height, Math.round((W - c.width) / 2), Math.round(y + (c.height - h) / 2), c.width, h); };

  // ---------- 每一幅 ----------
  const PICS = {
    /** 退潮了，码头底下卡着一盏小灯；底下压着一张单子。 */
    drift(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, hz = lay(W, H).hz, px = Math.round(W * 0.36), top = gy - 40;
      sea(g, W, H, v, 'dawn');
      g.drawImage(still('drift', W, H, (b) => {
        for (let x = 0; x < W; x++) {                                     // 露出来的湿沙，水退到了左边
          const y = Math.round(gy - 14 + Math.max(0, (W * 0.34 - x) * 0.16) + 1.6 * Math.sin(x * 0.09) + Math.sin(x * 0.23));
          b.r(x, y - 1, 1, 1, '#f4fbf4').r(x, y, 1, H - y, '#c9a878').r(x, y, 1, 3, '#a88a68');
        }
        for (let i = 0; i < W * 0.8; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 6 + Math.floor(G.hash2(i, 78) * (H - gy)), i % 3 ? '#b59468' : '#dcc096');
        for (const [x, y, r] of [[0.2, 12, 13], [0.62, 20, 16], [0.86, 8, 11]]) b.ell(W * x, gy + y, r, r * 0.3, '#8fb4bc').ell(W * x - 2, gy + y - 0.6, r * 0.7, r * 0.16, '#d8e8e0');      // 水洼
        for (let x = px + 3; x < W + 6; x += 22) {                          // 桩子：上头干、下头挂着海草和藤壶
          b.r(x, top + 8, 6, gy + 5 - top, '#6b4430').r(x, top + 8, 2, gy + 5 - top, '#8f6242').r(x + 5, top + 8, 1, gy + 5 - top, '#4a2c24').r(x, gy - 12, 6, 21, '#4a4238').r(x, gy - 12, 2, 21, '#5f5a4a');
          for (let k = 0; k < 7; k++) b.p(x + Math.floor(G.hash2(x, k) * 6), gy - 10 + Math.floor(G.hash2(k, x) * 16), k % 2 ? '#d8d0c0' : '#a8a090');
          b.r(x + 1, gy - 13, 1, 6, '#4f8a5a').r(x + 4, gy - 13, 1, 9, '#3f7048');
          b.r(x - 2, gy + 8, 10, 2, '#a88a68');
        }
        b.r(px, top, W, 9, PAL.plank[1]).r(px, top, W, 1, PAL.plank[0]).r(px, top + 9, W, 4, PAL.plank[2]).r(px, top + 13, W, 1, PAL.plank[3]).r(px, top, 1, 14, PAL.plank[3]);
        for (let x = px + 6; x < W; x += 8) b.r(x, top, 1, 9, PAL.plank[2]);
        b.r(px, top + 14, W, 9, 'rgba(40,28,50,0.28)').r(px, top + 23, W, 7, 'rgba(40,28,50,0.14)');
        const star = (x, y, c) => b.r(x + 2, y, 1, 5, c).r(x, y + 1, 5, 1, c).p(x + 1, y + 3, c).p(x + 3, y + 3, c);
        star(Math.round(W * 0.14), gy + 4, '#e8705a'); star(Math.round(W * 0.78), gy + 14, '#f0a04a');
        for (const [x, y] of [[0.3, 7], [0.7, 6], [0.92, 17]]) b.r(Math.round(W * x), gy + y, 4, 2, '#f6ead6').r(Math.round(W * x) + 1, gy + y - 1, 2, 1, '#fffaf0').p(Math.round(W * x) + 2, gy + y, '#d6aec4');
        return b.c;
      }), 0, 0);
      const crab = S.crab(Math.floor(t * 6) % 2), kx = W * 0.2 + Math.sin(t * 0.4) * 14;      // 一只横着走的小螃蟹
      g.drawImage(crab, Math.round(kx), gy + 16);
      const took = m.lamp != null || m.note != null, lx = cx + 10;
      if (took) g.drawImage(smallLamp(false), lx - 5, gy - 9);
      else { g.drawImage(folded(), lx - 4, gy + 3); g.drawImage(smallLamp(false, true), lx - 6, gy - 7); }
      put(g, v, HER, 'right', cx - 9, gy + 6);
      const z = go(v, 0, W + 10, cx + 30, 40);
      put(g, v, '老周', 'left', z.x, gy + 7, { walk: z.walk });
      const k = popIn(v, 'note');
      if (k) { g.fillStyle = `rgba(43,34,51,${0.34 * k})`; g.fillRect(0, 0, W, H); const n = m.lines != null ? 7 : Math.min(7, 1 + Math.floor(since(v, 'note') / 0.45)); card(g, slip(m.all != null ? 7 : n), W, Math.max(1, gy - 94), k); }
    },

    /** 沙滩上，老周敲完最后一颗钉子；船往左边歪着，然后下水。 */
    launch(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, sx = Math.round(W * 0.6);
      sea(g, W, H, v, 'day');
      g.drawImage(still('launch', W, H, (b) => {
        for (let x = 0; x < W; x++) { const y = Math.round(gy - 10 + Math.max(0, (x - sx) * 0.34) + 1.6 * Math.sin(x * 0.08) + Math.sin(x * 0.21)); b.r(x, y - 2, 1, 2, '#f4fbf4').r(x, y, 1, H - y, '#ecd29a').r(x, y, 1, 3, '#d2b47c'); }
        for (let i = 0; i < W * 0.8; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 3 + Math.floor(G.hash2(i, 78) * (H - gy)), i % 3 ? '#dcc088' : '#fbecc4');
        for (let i = 0; i < 9; i++) { const x = cx - 30 + i * 11, y = gy + 4 + Math.round(i * 1.1); b.r(x, y - 1, 4, 8, '#8a5630').r(x, y - 1, 4, 1, WOODL); }      // 枕木和滑轨，斜斜地伸进水里
        for (let x = cx - 34; x < W; x++) { const y = gy + 4 + Math.round((x - cx + 30) * 0.1); b.r(x, y, 1, 2, '#c89458').p(x, y, PALE); }
        b.put(A().dock(2, 0), cx - 76, gy - 63);
        return b.c;
      }), 0, 0);
      const slid = m.go == null ? 0 : ease(since(v, 'go') / 1.6), afloat = slid >= 1, bx = cx + 12 + slid * Math.min(52, W * 0.2), by = gy + 7 + slid * 6 + (afloat ? rock(t) : 0), knock = m.go == null && Math.floor(t * 2.4) % 4 === 0 && t < 3;
      const b = part('sea:newboat', () => A().boat({ lv: 1, ang: 0.18, step: -1 }));
      if (afloat) wash(g, bx, by, 24, t, 'day');
      const tip = afloat ? 0 : 1;                                         // 歪着：左边低一点
      for (let x = 0; x < b.c.width; x++) g.drawImage(b.c, x, 0, 1, b.c.height, Math.round(bx - b.ax + x), Math.round(by - b.ay + (tip ? (b.ax - x) * 0.09 : (b.ax - x) * 0.05)), 1, b.c.height);
      if (slid > 0.3 && since(v, 'go') < 2.6) { const c = A().splash(G.clamp((since(v, 'go') - 0.7) / 1.4, 0, 0.99)); g.drawImage(c, Math.round(bx + 10), Math.round(by - 18)); g.drawImage(c, Math.round(bx - 26), Math.round(by - 14)); }
      const zx = cx - 24, name = popIn(v, 'name');
      put(g, v, '老周', slid ? 'right' : 'right', zx, gy + 9);
      if (m.go == null) { g.fillStyle = WOODD; const u = knock ? 3 : 0; g.fillRect(zx + 6, gy - 5 - u, 1, 7); g.fillStyle = PAL.iron; g.fillRect(zx + 4, gy - 8 - u, 6, 3); g.fillStyle = '#b8b4c8'; g.fillRect(zx + 4, gy - 8 - u, 6, 1); if (knock) { g.fillStyle = '#fff2a0'; g.fillRect(zx + 11, gy - 6, 2, 1); g.fillRect(zx + 10, gy - 10, 1, 2); } }
      put(g, v, HER, 'right', zx - 19, gy + 11);
      if (name) g.drawImage(smallLamp(true), Math.round(bx + 13), Math.round(by - 30 - 3 * (1 - name)));      // 起了名字，船头挂上一盏
    },

    /** 夜里，一条一丈长的小船，两个人背对背坐着钓墨鱼。 */
    squid(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, bx = cx + 17, y = gy + 8, given = m.bowl != null, sw = ease(since(v, 'swap') / 0.7), L = [];
      sea(g, W, H, v, 'night');
      shine(g, bx + 4, y + 6, H - 8, 9, t, '#ffcf80');
      L.push(...ship(g, 'zheng', bx, y, v, (up) => {
        put(g, v, '郑伯', given ? 'right' : 'left', bx - 9, y + up, { flat: true });
        put(g, v, '郑婆', given ? 'left' : 'right', bx + 13, y + 2 + up, { flat: true });
        if (given) {                                                       // 两只碗：辣的、不辣的；端错了，他们自己换过来
          const a = m.wrong != null ? 1 : 0, from = a ? [1, 6] : [6, 1], x1 = bx + G.lerp(from[0], from[1], a ? 1 - sw : 1), x2 = bx + G.lerp(from[1], from[0], a ? 1 - sw : 1), lift = Math.sin(Math.min(1, Math.max(0, sw)) * Math.PI) * 5;
          serve(g, x1, y - 1 + up - (a ? lift : 0), 'hot', t); serve(g, x2, y + 5 + up + (a ? lift * 0.3 : 0), 'mild', t + 1);
        }
      }, { half: 30 }));
      if (!given) for (const [d, w] of [[-1, 0], [1, 1]]) {                // 两根鱼竿
        const x0 = bx + (d < 0 ? -14 : 19), x1 = x0 + d * Math.min(27, W * 0.13), y0 = y - 10, y1 = y - 27 + rock(t, w); g.fillStyle = '#d9a45c';
        for (let i = 0; i <= 26; i++) g.fillRect(Math.round(G.lerp(x0, x1, i / 26)), Math.round(G.lerp(y0, y1, i / 26)), 1, 1);
        g.fillStyle = 'rgba(200,222,255,0.6)'; g.fillRect(x1, y1, 1, y + 9 - y1);
      }
      L.push(hers(g, v, cx - Math.min(48, W * 0.44), y + 6, { food: given ? 0 : 2 }));
      if (!given) { serve(g, cx - Math.min(48, W * 0.44) + 22, y - 6 + rock(t, 1.3), 'hot', t); }
      night(g, W, H, 0.36, L.concat([{ x: bx, y: y - 8, r: 52, a: 0.2 }]));
    },

    /** 珠湾：灯底下没有人，只有一根绷得直直的绳子。她从水里上来，捧着碗焐手。 */
    pearl(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, bx = cx + 16, y = gy + 4, rise = since(v, 'up'), up = rise >= 0, deep = H - 4, L = [];
      sea(g, W, H, v, 'night', { glints: 8 });
      g.drawImage(still('pearl', W, H, (b) => {                            // 水面以下切开来看：越往下越黑，底下有珊瑚和蚌
        const top = y + 6; fade(b, top, H, ['#2a4a86', '#1c3470', '#122455', '#0b1840']);
        for (let x = 0; x < W; x++) b.p(x, top + Math.round(Math.sin(x * 0.16) * 0.8), '#9fc0f0').p(x, top + 1 + Math.round(Math.sin(x * 0.16) * 0.8), '#4f74b8');
        for (let i = 0; i < W / 13; i++) { const x = Math.floor(G.hash2(i, 41) * W), h = 6 + Math.floor(G.hash2(i, 43) * 14), c = ['#7a3a6a', '#2f6a6e', '#8a5a3a', '#4a3a7a'][i % 4]; for (let q = 0; q < h; q++) b.p(x + Math.round(Math.sin(q * 0.5 + i) * 1.4), H - 1 - q, lit(c, q / h * 0.3)).p(x + 1 + Math.round(Math.sin(q * 0.5 + i) * 1.4), H - 1 - q, c); }
        for (let i = 0; i < W / 26; i++) { const x = Math.floor(G.hash2(i, 51) * W), yy = H - 3 - Math.floor(G.hash2(i, 53) * 5); b.ell(x, yy, 4, 2.4, '#8a94b8').ell(x - 1, yy - 0.6, 2.6, 1.2, '#c4cce8').p(x, yy, '#ffffff'); }
        return b.c;
      }), 0, 0);
      const rope = (x0, y0, x1, y1) => { for (let i = 0; i <= 40; i++) { g.fillStyle = i % 4 < 2 ? '#f2dc9a' : '#c0a060'; g.fillRect(Math.round(G.lerp(x0, x1, i / 40)), Math.round(G.lerp(y0, y1, i / 40)), 1, Math.ceil((y1 - y0) / 40) + 1); } };
      g.globalAlpha = 0.2; g.fillStyle = '#ffd98a'; for (let q = 0; q < H - y; q += 2) g.fillRect(Math.round(bx + 14 - 6 - q * 0.28 + Math.sin(t + q * 0.2)), y + 8 + q, Math.round(12 + q * 0.56), 1); g.globalAlpha = 1;      // 灯从水面照下去的一道光
      const dive = Math.sin(t * 0.7) * 3, dx = bx - 2, dy = up ? G.lerp(deep - 26, y + 8, ease(rise / 1.1)) : deep - 22 + dive;
      if (!up || rise < 1.1) {
        rope(bx + 1, y + 5, dx + 3, dy - 14);
        g.save(); g.globalAlpha = 0.92; const s = S.char(A().WHO.阿螺)[up ? 'up' : 'right'][Math.floor(t * 4) % 3]; g.drawImage(s, Math.round(dx - 8), Math.round(dy - 22)); g.fillStyle = 'rgba(20,40,96,0.45)'; g.globalCompositeOperation = 'source-over'; g.restore();
      }
      const bubbling = m.bubble != null || !up;
      if (bubbling && !up) for (let i = 0; i < 7; i++) { const k = wrap(t * 0.34 + i * 0.143, 1), by = G.lerp(dy - 24, y + 7, k), r = i % 3 ? 1 : 2; g.fillStyle = `rgba(200,230,255,${0.9 - k * 0.3})`; g.fillRect(Math.round(dx + 4 + Math.sin(t * 2 + i * 2) * 3), Math.round(by), r, r); }
      if (!up) for (let i = 0; i < 5; i++) { const k = wrap(t * 0.8 + i * 0.2, 1); g.fillStyle = `rgba(230,244,255,${0.8 * (1 - k)})`; g.fillRect(Math.round(dx + 3 - 2 - k * 6), y + 6, 3, 1); g.fillRect(Math.round(dx + 5 + k * 6), y + 6, 3, 1); }
      L.push(...ship(g, 'luo', bx, y, v, (q) => {
        if (up && rise >= 1.1) { put(g, v, '阿螺', m.pearl != null || v.who === '阿螺' ? 'left' : 'down', bx - 4, y + 1 + q, { flat: true }); if (m.warm != null || m.cold != null) serve(g, bx - (m.pearl != null || v.who === '阿螺' ? 10 : 4), y - 2 + q, 'soup', m.warm != null ? t : null); }
      }, { half: 24, phase: 0.7 }));
      if (m.pearl != null) { const px = bx - 13, py = y - 24 - popIn(v, 'pearl') * 3; g.fillStyle = 'rgba(255,240,250,0.35)'; g.fillRect(px - 2, py, 7, 3); g.fillRect(px, py - 2, 3, 7); g.fillStyle = '#ffffff'; g.fillRect(px, py, 3, 3); g.fillStyle = '#ffd9ec'; g.fillRect(px + 1, py + 2, 2, 1); }
      L.push(hers(g, v, cx - Math.min(44, W * 0.42), y + 4, { food: up ? 0 : 1 }));
      if (up && m.warm == null && m.cold == null) serve(g, cx - Math.min(44, W * 0.42) + 21, y - 7, 'soup', t);
      night(g, W, H, 0.3, L.concat([{ x: bx + 10, y: y - 8, r: 50, a: 0.18 }, { x: dx + 2, y: dy - 10, r: 26, a: 0.1 }]));
    },
  };
  G.Scenery.add(PICS, {});
  G.SeaLoreArt = { PICS, slip, smallLamp };
})(globalThis.G = globalThis.G || {});
