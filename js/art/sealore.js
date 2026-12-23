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
  const open = (W, H, when) => still('sea:' + when, W, H, (b) => {
    const { hz } = lay(W, H);
    fade(b, 0, hz + 1, SKY[when]);
    if (when === 'night') { stars(b, Math.round(hz * 0.92), Math.round(W * 0.2)); moon(b, Math.round(W * 0.84), Math.round(hz * 0.26), Math.round(G.clamp(W * 0.07, 6, 10))); }
    if (when === 'day' || when === 'dawn') for (const [x, y, r] of [[0.14, 0.4, 12], [0.26, 0.52, 8], [0.78, 0.3, 13]]) T.puff(b, W * x, hz * y, r, '#fffaf4', when === 'day' ? '#d4e6ee' : '#f0d8c8');
    if (when === 'dawn') b.ell(W * 0.3, hz, 9, 9, '#fff0c8').ell(W * 0.3, hz, 7, 7, '#fffbe6');
    fade(b, hz, H, SEA[when]);
    return b.c;
  });
  /** 一片海：天、水、一道道慢慢挪的波纹。 */
  function sea(g, W, H, v, when, o) {
    const q = o || {}, { hz } = lay(W, H), t = v.t;
    g.drawImage(open(W, H, when), 0, 0);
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
  const BOWLS = { hot: ['#e2502a', '#ffb07a'], mild: ['#fff2d0', '#ffffff'], soup: ['#ffe6a4', '#fff8dc'], red: ['#f0903a', '#ffd08a'], sweet: ['#f0708a', '#ffd0dc'] };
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
  const slip = (n, done, seventh) => part(`sea:slip:${n}:${done || 0}:${seventh || 0}`, () => {
    const b = Px.brush(88, 90);
    b.r(0, 2, 88, 86, '#f6ead0').r(0, 2, 88, 1, '#fffaf0').r(87, 2, 1, 86, '#d8c39a').r(0, 87, 88, 1, '#c8b080').r(29, 2, 1, 85, '#e6d6b0').r(58, 2, 1, 85, '#e6d6b0').r(0, 44, 88, 1, '#e6d6b0');      // 折过的印子
    b.clear(0, 2, 2, 1).clear(86, 2, 2, 1).clear(0, 86, 1, 2).clear(87, 87, 1, 1);
    for (let i = 0; i < 7; i++) {
      const y = 8 + i * 11;
      b.r(5, y + 7, 78, 1, '#dcc8a0');
      if (i >= n || (i === 6 && !seventh)) continue;
      const [ink, word, sign] = i === 6 ? ['#c0502a', seventh > 1 ? [3, 2, 4] : [2, 3, 3, 4], seventh > 1 ? 'all' : 'soup'] : HANDS[i];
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
    if (sign === 'all') for (let i = 0; i < 3; i++) b.r(x + i * 5, y + 1, 3, 3, '#e8b898').r(x + i * 5, y, 3, 1, '#5a3a2a').r(x - 1 + i * 5, y + 4, 5, 3, ['#c8433a', '#4f86b8', '#7fa04f'][i]);
  }
  const card = (g, c, W, y, k) => { const h = Math.round(c.height * k); if (h > 0) g.drawImage(c, 0, 0, c.width, c.height, Math.round((W - c.width) / 2), Math.round(y + (c.height - h) / 2), c.width, h); };

  const radish = () => part('sea:radish', () => { const b = Px.brush(9, 14); b.r(2, 0, 1, 5, '#4f9a4a').r(4, 0, 1, 5, '#7fc04f').r(6, 1, 1, 4, '#4f9a4a').r(3, 3, 3, 2, '#4f9a4a').ell(4.5, 7.5, 3.6, 3.4, '#fff8f0').ell(3.6, 7, 1.6, 2, '#ffffff').r(3, 10, 3, 2, '#f0dce0').r(4, 12, 1, 2, '#e0c4cc').r(1, 6, 7, 1, '#f0c8d4'); return out(b); });
  /** 账本上那一笔：汤，一锅，白送的。「白送」两个字描得又黑又粗。 */
  const page = () => part('sea:page', () => {
    const b = Px.brush(78, 58), ink = '#5a3a1e';
    b.r(0, 0, 78, 58, '#4f6a9a').r(2, 1, 74, 55, '#fbf2dc').r(2, 1, 74, 1, '#ffffff').r(38, 1, 1, 55, '#e0d0a8').r(39, 1, 1, 55, '#fffaf0');
    for (let i = 0; i < 5; i++) { b.r(6, 11 + i * 9, 28, 1, '#e2d2ac').r(44, 11 + i * 9, 28, 1, '#e2d2ac'); for (let k = 0; k < 4 && i < 5; k++) if (k < 3 || i % 2) for (let q = 0; q < 6; q++) b.p(7 + k * 6 + Math.floor(G.hash2(i * 5 + k, q) * 5), 5 + i * 9 + Math.floor(G.hash2(q, i * 7 + k) * 5), '#8a7a6a'); }
    b.r(45, 6, 9, 1, '#fff8e8').r(45, 7, 9, 3, '#6f9fc4').r(47, 10, 5, 1, '#4f7a9c').r(46, 5, 7, 1, '#ffd98a');      // 汤，画的
    const BAI = ['.....#....', '....#.....', '.########.', '.#......#.', '.#......#.', '.#......#.', '.########.', '.#......#.', '.#......#.', '.#......#.', '.########.'], SONG = ['#...#...#.', '.#...#.#..', '....#####.', '......#...', '##.#######', '.#....#...', '.#...#.#..', '.#..#...#.', '.#........', '#.#.......', '#..#######'];
    [[BAI, 44], [SONG, 58]].forEach(([rows, x]) => { for (const [dx, dy] of [[0, 0], [1, 0]]) rows.forEach((row, y) => [...row].forEach((c, i) => { if (c === '#') b.p(x + i + dx, 20 + y + dy, ink); })); });      // 描了三遍
    b.r(44, 35, 24, 1, '#a8322c').r(46, 37, 20, 1, '#a8322c');
    return out(b);
  });
  const roll = () => part('sea:roll', () => { const b = Px.brush(16, 9); b.r(1, 2, 14, 5, '#f0dfb4').r(1, 2, 14, 1, '#fff6d8').r(1, 6, 14, 1, '#c8a870').r(0, 1, 2, 7, '#a86a48').r(14, 1, 2, 7, '#a86a48').r(7, 1, 2, 7, '#c8353f'); return out(b); });
  /** 船老大的短褂，叠着。 */
  const coat = () => part('sea:coat', () => { const b = Px.brush(15, 13); b.r(1, 2, 13, 10, '#2f3a5e').r(1, 2, 13, 1, '#56679a').r(0, 3, 3, 7, '#3a4670').r(12, 3, 3, 7, '#26304e').r(5, 0, 5, 3, '#c8433a').r(6, 3, 3, 9, '#f2e8d8').r(5, 3, 1, 9, '#1e2742').r(9, 3, 1, 9, '#1e2742').p(4, 5, GOLD).p(4, 8, GOLD).p(10, 5, GOLD).p(10, 8, GOLD).r(1, 11, 13, 1, '#1e2742'); return out(b); });
  const cake = () => part('sea:cake', () => { const b = Px.brush(10, 7); b.ell(5, 5.5, 5, 5, '#e0a858').clear(0, 6, 10, 1).ell(5, 5.6, 3.6, 3.6, '#f4cc84').clear(0, 6, 10, 1).p(3, 3, '#fff3d0').p(5, 2, '#fff3d0').p(7, 4, '#fff3d0').p(5, 4, '#fff3d0').r(0, 5, 10, 1, '#b87a34'); return out(b); });
  /** 靠岸的六条船，远一点看，各有各的样子。lx、ly 是灯离船底当中多远。 */
  const mini = (i) => part('sea:mini:' + i, () => {
    const w = [24, 20, 40, 24, 28, 18][i], h = [22, 22, 34, 26, 34, 22][i], [col, edge] = [['#7fa39c', '#e2cf9e'], ['#c08a50', '#ffe6b0'], ['#96593a', GOLD], ['#83769a', '#e8dcf0'], ['#4e4354', '#c8433a'], ['#7a84a4', '#c4cde4']][i], b = Px.brush(w, h), y = h - 1;
    for (let x = 0; x < w; x++) { const u = Math.abs((x - (w - 1) / 2) / ((w - 1) / 2)), top = y - 5 - Math.round(3 * Math.pow(u, 2.4)), low = y - Math.round(4 * Math.pow(u, 3)); b.r(x, top, 1, low - top + 1, col).p(x, top, edge).p(x, low, dim(col, 0.35)); }
    const lamp = (x, yy) => { b.r(x, yy, 1, y - 5 - yy, WOODD).r(x + 1, yy + 1, 3, 4, '#ff8a3a').r(x + 1, yy + 1, 1, 4, '#ffe27a'); b.c.lx = x + 2 - (w >> 1); b.c.ly = y - yy - 1; };
    if (i === 0) { b.r(4, y - 12, 8, 7, '#d9b36a').r(4, y - 12, 8, 1, '#f4dc9a').r(5, y - 13, 6, 1, '#c9a050'); lamp(15, y - 19); }
    if (i === 1) lamp(12, y - 19);
    if (i === 2) { for (const [x, sh] of [[7, 17], [18, 25], [29, 16]]) b.r(x, y - sh - 2, 1, sh, WOODD).r(x - 3, y - sh, 9, sh - 8, '#e0b478').r(x - 3, y - sh + 4, 9, 1, '#a8603c').r(x - 3, y - sh + 9, 9, 1, '#a8603c'); lamp(35, y - 17); }
    if (i === 3) { b.r(14, y - 20, 1, 15, '#8a6430').r(7, y - 19, 15, 2, '#fff6e0').r(9, y - 21, 11, 2, '#fff6e0').r(7, y - 18, 15, 1, '#8fa8d8').r(12, y - 22, 5, 1, '#c98a5e'); lamp(3, y - 17); }
    if (i === 4) { b.r(10, y - 32, 1, 27, WOODD).r(11, y - 31, 12, 8, '#262133').r(14, y - 28, 6, 1, '#f4eee0').r(15, y - 29, 1, 3, '#f4eee0').r(18, y - 29, 1, 3, '#f4eee0'); lamp(22, y - 18); }
    if (i === 5) lamp(9, y - 20);
    const c = out(b); c.lx = b.c.lx; c.ly = b.c.ly + 1; return c;
  });

  // ---------- 几幅画都用得着的 ----------
  /** 天边的几点灯：别人家的都晃，说到那一盏，它才显出来，稳稳的。at 是它在哪儿（宽的几成）。返回照亮的几处。 */
  function afar(g, W, hz, v, name, at) {
    const t = v.t, k = ease(since(v, name) / 1.4), x = Math.round(W * (at || 0.3)), L = [];
    for (let i = 0; i < 3; i++) {
      const lx = Math.round(W * [0.07, 0.5, 0.95][i] + Math.sin(t * (0.8 + i * 0.24) + i * 2) * 2.6), ly = Math.round(hz + 3 + Math.sin(t * 1.4 + i * 2) * 1.3);
      g.globalAlpha = 0.55 + 0.3 * Math.sin(t * 2.6 + i * 2.1); g.fillStyle = '#f0a050'; g.fillRect(lx, ly, 1, 1); g.globalAlpha *= 0.4; g.fillRect(lx, ly + 2, 1, 1); g.globalAlpha = 1;
    }
    if (k <= 0) return L;
    g.globalAlpha = k; g.fillStyle = '#ffcf78'; g.fillRect(x - 1, hz, 4, 2); g.fillRect(x, hz - 1, 2, 4); g.fillStyle = '#fffbe0'; g.fillRect(x, hz, 2, 2);
    for (let i = 0; i < 4; i++) { g.globalAlpha = k * (0.5 - i * 0.11); g.fillStyle = '#ffd890'; g.fillRect(x - (i % 2), hz + 5 + i * 2, 2 + (i % 2) * 2, 1); }
    g.globalAlpha = 1;
    return [{ x: x + 1, y: hz + 1, r: 6 + 15 * k, a: 0.34 }];
  }
  /** 送给她的东西，一样一样冒出来，飘在头顶上。list 里是图标的名字，或者画布。 */
  function gift(g, v, name, x, y, list) {
    const q = since(v, name);
    if (q < 0) return;
    x = Math.max(x, 11 + (list.length - 1) * 8.5);
    list.forEach((it, i) => {
      const k = ease((q - i * 0.22) / 0.32), c = typeof it === 'string' ? G.Icons.get(it) : it, ix = Math.round(x + (i - (list.length - 1) / 2) * 17), iy = Math.round(y - 9 * k + Math.sin(v.t * 2.2 + i) * 0.9);
      if (k <= 0) return;
      g.globalAlpha = k; g.drawImage(c, ix - (c.width >> 1), iy - (c.height >> 1));
      g.fillStyle = '#fff6d0';
      for (let j = 0; j < 3; j++) { const a = wrap(q * 0.9 + j * 0.33 + i * 0.2, 1), s = Math.sin(a * Math.PI) * k; g.globalAlpha = s; const sx = ix + Math.round(Math.cos(j * 2.1 + i) * 11), sy = iy + Math.round(Math.sin(j * 2.1 + i) * 9); g.fillRect(sx - 1, sy, 3, 1); g.fillRect(sx, sy - 1, 1, 3); }
      g.globalAlpha = 1;
    });
  }
  /** 纸铺开的时候，后头暗一层。 */
  const shade = (g, W, H, k) => { g.fillStyle = `rgba(43,34,51,${0.34 * k})`; g.fillRect(0, 0, W, H); };
  /** 从 a 亮起、到 b 收走的一张纸，现在开到几成。 */
  const paperOpen = (v, a, b) => (since(v, b) >= 0 ? 1 - ease(since(v, b) / 0.26) : popIn(v, a));
  const paperAt = (gy, c) => Math.max(1, gy - 4 - c.height);
  const bowlDown = () => part('sea:bowldown', () => { const b = Px.brush(10, 6); b.r(3, 0, 4, 1, '#4f7a9c').r(1, 1, 8, 2, '#6f9fc4').r(1, 1, 8, 1, '#a8cce4').r(0, 3, 10, 2, '#fff8e8'); return out(b); });
  const hot = () => !!(G.Sea.trip && G.Sea.trip.hot);

  // ---------- 每一幅 ----------
  // 跟着台词变的（mem 里的名字）写在 js/sealore.js 的 show 里

  const PICS = {
    /** 退潮了，码头底下卡着一盏小灯，底下压着一张单子。open 单子打开，zhou 老周来了。 */
    drift(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, px = Math.round(W * 0.36), top = gy - 40;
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
          b.r(x + 1, gy - 13, 1, 6, '#4f8a5a').r(x + 4, gy - 13, 1, 9, '#3f7048').r(x - 2, gy + 8, 10, 2, '#a88a68');
        }
        b.r(px, top, W, 9, PAL.plank[1]).r(px, top, W, 1, PAL.plank[0]).r(px, top + 9, W, 4, PAL.plank[2]).r(px, top + 13, W, 1, PAL.plank[3]).r(px, top, 1, 14, PAL.plank[3]);
        for (let x = px + 6; x < W; x += 8) b.r(x, top, 1, 9, PAL.plank[2]);
        b.r(px, top + 14, W, 9, 'rgba(40,28,50,0.28)').r(px, top + 23, W, 7, 'rgba(40,28,50,0.14)');
        const star = (x, y, c) => b.r(x + 2, y, 1, 5, c).r(x, y + 1, 5, 1, c).p(x + 1, y + 3, c).p(x + 3, y + 3, c);
        star(Math.round(W * 0.14), gy + 4, '#e8705a'); star(Math.round(W * 0.78), gy + 14, '#f0a04a');
        for (const [x, y] of [[0.3, 7], [0.7, 6], [0.92, 17]]) b.r(Math.round(W * x), gy + y, 4, 2, '#f6ead6').r(Math.round(W * x) + 1, gy + y - 1, 2, 1, '#fffaf0').p(Math.round(W * x) + 2, gy + y, '#d6aec4');
        return b.c;
      }), 0, 0);
      g.drawImage(S.crab(Math.floor(t * 6) % 2), Math.round(W * 0.2 + Math.sin(t * 0.4) * 14), gy + 16);      // 一只横着走的小螃蟹
      const lx = cx + 10, z = m.zhou == null ? null : go(v, m.zhou, W + 10, cx + 32, 54), her = go(v, 0, cx - 46, cx - 9, 34);
      if (m.open == null) { g.drawImage(folded(), lx - 4, gy + 3); g.drawImage(smallLamp(false, true), lx - 6, gy - 7); } else g.drawImage(smallLamp(false), lx - 5, gy - 6);
      put(g, v, HER, 'right', her.x, gy + 6, { walk: her.walk });
      if (z) put(g, v, '老周', 'left', z.x, gy + 7, { walk: z.walk });
      if (m.zhou != null) g.drawImage(folded(), cx - 6, gy - 10);
      const k = paperOpen(v, 'open', 'zhou'), c = slip(Math.min(7, 1 + Math.floor(since(v, 'open') / 0.5)));
      if (k > 0) { shade(g, W, H, k); card(g, c, W, paperAt(gy, c), k); }
    },

    /** 沙滩上，老周敲完最后一颗钉子；船往左边歪着。slide 下水，model 削了条小的，lamp 天黑先找咱家那盏灯。 */
    launch(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, sx = Math.round(W * 0.6), wide = W > 150;
      const on = ease(since(v, 'lamp') / 1.2);
      sea(g, W, H, v, 'day');
      if (on > 0) { g.globalAlpha = on; g.drawImage(open(W, H, 'dusk'), 0, 0); g.globalAlpha = 1; }      // 说到天黑，天就暗下来
      const home = still('launch', W, H, (b) => {
        for (let x = 0; x < W; x++) { const y = Math.round(gy - 10 + Math.max(0, (x - sx) * 0.34) + 1.6 * Math.sin(x * 0.08) + Math.sin(x * 0.21)); b.r(x, y - 2, 1, 2, '#f4fbf4').r(x, y, 1, H - y, '#ecd29a').r(x, y, 1, 3, '#d2b47c'); }
        for (let i = 0; i < W * 0.8; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 3 + Math.floor(G.hash2(i, 78) * (H - gy)), i % 3 ? '#dcc088' : '#fbecc4');
        for (let i = 0; i < 9; i++) { const x = cx - 30 + i * 11, y = gy + 4 + Math.round(i * 1.1); b.r(x, y - 1, 4, 8, '#8a5630').r(x, y - 1, 4, 1, WOODL); }      // 枕木和滑轨，斜斜地伸进水里
        for (let x = cx - 34; x < W; x++) { const y = gy + 4 + Math.round((x - cx + 30) * 0.1); b.r(x, y, 1, 2, '#c89458').p(x, y, PALE); }
        if (wide) b.put(A().dock(2, 0), cx - 98, gy - 63);
        return b.c;
      });
      g.drawImage(home, 0, 0);
      const px = wide ? 11 : 8, light = pole(g, px, gy - 2, 46), q = since(v, 'slide');      // 最左边，家门口那盏灯
      const slid = q < 0 ? 0 : ease(q / 1.6), afloat = slid >= 1, bx = cx + 14 + slid * Math.min(50, W * 0.16), by = gy + 7 + slid * 6 + (afloat ? rock(t) : 0), knock = q < 0 && Math.floor(t * 2.4) % 4 === 0 && t < 3;
      const b = part('sea:newboat', () => A().boat({ lv: 1, ang: 0.18, step: -1 }));
      if (afloat) wash(g, bx, by, 24, t, 'day');
      for (let x = 0; x < b.c.width; x++) g.drawImage(b.c, x, 0, 1, b.c.height, Math.round(bx - b.ax + x), Math.round(by - b.ay + (b.ax - x) * (afloat ? 0.05 + 0.03 * Math.sin(t * 1.3) : 0.09)), 1, b.c.height);      // 歪着：左边低一点
      if (q > 0.7 && q < 2.4) { const c = A().splash(G.clamp((q - 0.7) / 1.5, 0, 0.99)); g.drawImage(c, Math.round(bx + 10), Math.round(by - 18)); g.drawImage(c, Math.round(bx - 26), Math.round(by - 14)); }
      const zx = cx - (wide ? 24 : 16);
      put(g, v, '老周', since(v, 'lamp') >= 0 || v.who === '老周' && q > 3 ? 'left' : 'right', zx, gy + 9);
      if (q < 0) {                                                        // 锤子
        const u = knock ? 3 : 0;
        g.fillStyle = WOODD; g.fillRect(zx + 6, gy - 5 - u, 1, 7); g.fillStyle = PAL.iron; g.fillRect(zx + 4, gy - 8 - u, 6, 3); g.fillStyle = '#b8b4c8'; g.fillRect(zx + 4, gy - 8 - u, 6, 1);
        if (knock) { g.fillStyle = '#fff2a0'; g.fillRect(zx + 11, gy - 6, 2, 1); g.fillRect(zx + 10, gy - 10, 1, 2); }
      }
      put(g, v, HER, since(v, 'lamp') >= 0 ? 'left' : 'right', zx - 19, gy + 11);
      const k = popIn(v, 'model');                                        // 削了条小的，也往左边歪
      if (k) { g.save(); g.translate(Math.round(zx - 9), Math.round(gy - 20 - 3 * (1 - k))); g.rotate(-0.16); g.drawImage(G.Icons.get('sloop'), -8, -8); g.restore(); }
      if (on > 0) night(g, W, H, 0.4 * on, [{ x: light.x, y: light.y, r: 8 + 44 * on, a: 0.36 }]);
    },

    /** 夜里，一条一丈长的船，两个人背对背坐着钓墨鱼。bowls 端出两碗，swap 端反了、他们自己换过来，eat 埋头吃，far 天边多了一盏，gift 几条带鱼。 */
    squid(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, bx = cx + 17, y = gy + 8, hx = cx - Math.min(48, W * 0.44), sw = m.swap != null, given = sw || m.eat != null, at = sw ? ease((since(v, 'swap') - 0.7) / 0.7) : 1;
      const { hz } = sea(g, W, H, v, 'night'), L = afar(g, W, hz, v, 'far', 0.13);
      shine(g, bx + 4, y + 6, H - 8, 9, t, '#ffcf80');
      L.push(...ship(g, 'zheng', bx, y, v, (up) => {
        const eating = given && m.far == null && Math.floor(t * 2) % 2;
        put(g, v, '郑伯', given ? 'right' : 'left', bx - 9, y + up + (eating ? 1 : 0), { flat: true });
        put(g, v, '郑婆', given ? 'left' : 'right', bx + 13, y + 2 + up, { flat: true });
        if (!given) return;                                               // 两只碗：不辣的给他，辣的给她
        const lift = sw ? Math.sin(at * Math.PI) * 5 : 0;
        serve(g, G.lerp(bx - 1, bx + 6, at), y + 4 + up - lift, 'hot', t); serve(g, G.lerp(bx + 6, bx - 1, at), y + 6 + up + lift * 0.4, 'mild', t + 1);
      }, { half: 30 }));
      if (!given) for (const [d, w] of [[-1, 0], [1, 1]]) {                // 两根鱼竿
        const x0 = bx + (d < 0 ? -14 : 19), x1 = x0 + d * Math.min(27, W * 0.13), y0 = y - 10, y1 = y - 27 + rock(t, w); g.fillStyle = '#d9a45c';
        for (let i = 0; i <= 26; i++) g.fillRect(Math.round(G.lerp(x0, x1, i / 26)), Math.round(G.lerp(y0, y1, i / 26)), 1, 1);
        g.fillStyle = 'rgba(200,222,255,0.6)'; g.fillRect(x1, y1, 1, y + 9 - y1);
      }
      L.push(hers(g, v, hx, y + 6, { food: given ? 0 : 2 }));
      if (m.bowls != null && !given) { const k = popIn(v, 'bowls'), up = rock(t, 1.3); serve(g, hx + 23, y - 4 + up - k * 2, 'hot', t); serve(g, hx + 15, y + 1 + up - k * 2, 'mild', t + 1); }
      night(g, W, H, 0.36, L.concat([{ x: bx, y: y - 8, r: 52, a: 0.2 }]));
      gift(g, v, 'gift', hx + 12, y - 22, ['hairtail', 'salt_hairtail']);
    },

    /** 珠湾：灯底下没有人，只有一根绷得直直的绳子。bubble 冒泡，up 她上来了，bowl 捧着碗，pearls 一百多颗，far 远处一动不动的那盏，gift 海胆。 */
    pearl(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, bx = cx + 16, y = gy + 4, hx = cx - Math.min(44, W * 0.42), rise = since(v, 'up'), up = rise >= 0, aboard = rise >= 1.1, deep = H - 4;
      const { hz } = sea(g, W, H, v, 'night', { glints: 8 }), L = afar(g, W, hz, v, 'far', 0.13);
      g.drawImage(still('pearl', W, H, (b) => {                            // 水面以下切开来看：越往下越黑，底下有珊瑚和蚌
        const top = y + 6; fade(b, top, H, ['#2a4a86', '#1c3470', '#122455', '#0b1840']);
        for (let x = 0; x < W; x++) b.p(x, top + Math.round(Math.sin(x * 0.16) * 0.8), '#9fc0f0').p(x, top + 1 + Math.round(Math.sin(x * 0.16) * 0.8), '#4f74b8');
        for (let i = 0; i < W / 13; i++) { const x = Math.floor(G.hash2(i, 41) * W), h = 6 + Math.floor(G.hash2(i, 43) * 14), c = ['#7a3a6a', '#2f6a6e', '#8a5a3a', '#4a3a7a'][i % 4]; for (let q = 0; q < h; q++) b.p(x + Math.round(Math.sin(q * 0.5 + i) * 1.4), H - 1 - q, lit(c, q / h * 0.3)).p(x + 1 + Math.round(Math.sin(q * 0.5 + i) * 1.4), H - 1 - q, c); }
        for (let i = 0; i < W / 26; i++) { const x = Math.floor(G.hash2(i, 51) * W), yy = H - 3 - Math.floor(G.hash2(i, 53) * 5); b.ell(x, yy, 4, 2.4, '#8a94b8').ell(x - 1, yy - 0.6, 2.6, 1.2, '#c4cce8').p(x, yy, '#ffffff'); }
        return b.c;
      }), 0, 0);
      const rope = (x0, y0, x1, y1) => { for (let i = 0; i <= 40; i++) { g.fillStyle = i % 4 < 2 ? '#f2dc9a' : '#c0a060'; g.fillRect(Math.round(G.lerp(x0, x1, i / 40)), Math.round(G.lerp(y0, y1, i / 40)), 1, Math.ceil(Math.abs(y1 - y0) / 40) + 1); } };
      g.globalAlpha = 0.2; g.fillStyle = '#ffd98a'; for (let q = 0; q < H - y; q += 2) g.fillRect(Math.round(bx + 14 - 6 - q * 0.28 + Math.sin(t + q * 0.2)), y + 8 + q, Math.round(12 + q * 0.56), 1); g.globalAlpha = 1;      // 灯从水面照下去的一道光
      const dx = bx - 2, dy = up ? G.lerp(deep - 16, y + 8, ease(rise / 1.1)) : deep - 12 + Math.sin(t * 0.7) * 3;
      if (!aboard) {
        rope(bx + 1, y + 5, dx + 3, dy - 14);
        g.globalAlpha = 0.9; g.drawImage(S.char(A().WHO.阿螺)[up ? 'up' : 'right'][Math.floor(t * 4) % 3], Math.round(dx - 8), Math.round(dy - 22)); g.globalAlpha = 1;
        for (let i = 0; i < (m.bubble != null ? 10 : 3); i++) { const k = wrap(t * 0.34 + i * 0.143, 1), by = G.lerp(dy - 24, y + 7, k), r = i % 3 ? 1 : 2; g.fillStyle = `rgba(200,230,255,${0.9 - k * 0.3})`; g.fillRect(Math.round(dx + 4 + Math.sin(t * 2 + i * 2) * 3), Math.round(by), r, r); }
        if (m.bubble != null) for (let i = 0; i < 5; i++) { const k = wrap(t * 0.8 + i * 0.2, 1); g.fillStyle = `rgba(230,244,255,${0.8 * (1 - k)})`; g.fillRect(Math.round(dx + 1 - k * 6), y + 6, 3, 1); g.fillRect(Math.round(dx + 5 + k * 6), y + 6, 3, 1); }
      }
      const facing = v.who === '阿螺' && m.bowl != null ? 'left' : m.far != null && m.gift == null ? 'left' : 'down', warm = hot();
      L.push(...ship(g, 'luo', bx, y, v, (q) => {
        if (!aboard) return;
        put(g, v, '阿螺', facing, bx - 4, y + 1 + q, { flat: true });
        if (m.bowl != null) serve(g, bx - (facing === 'left' ? 9 : 4), y - 3 + q, 'soup', warm ? t : null);
      }, { half: 24, phase: 0.7 }));
      if (m.pearls != null) for (let i = 0; i < 11; i++) {                 // 船舱里那一堆珠子，亮晶晶地冒出来
        const k = ease((since(v, 'pearls') - i * 0.05) / 0.3), px = Math.round(bx - 23 + (i % 4) * 3 + (i >> 2)), py = Math.round(y - (i >> 2) * 3 + rock(t, 0.7));
        if (k <= 0) continue;
        g.fillStyle = '#d6aec4'; g.fillRect(px, py - Math.round(k * 3), 3, 3); g.fillStyle = '#fffaf6'; g.fillRect(px, py - Math.round(k * 3), 2, 2);
        if (Math.sin(t * 3 + i * 1.7) > 0.75) { g.fillStyle = 'rgba(255,250,255,0.8)'; g.fillRect(px - 1, py - 3, 4, 1); g.fillRect(px, py - 5, 1, 4); }
      }
      L.push(hers(g, v, hx, y + 4, { food: m.bowl != null ? 0 : 1 }));
      if (up && m.bowl == null) serve(g, hx + 22, y - 5, 'soup', warm ? t : null);
      night(g, W, H, 0.3, L.concat([{ x: bx + 10, y: y - 8, r: 50, a: 0.18 }, { x: dx + 2, y: aboard ? y : dy - 10, r: 26, a: 0.1 }]));
      gift(g, v, 'gift', hx + 12, y - 24, ['urchin', 'urchin_rice']);
    },

    /** 广顺号：船边上三十个人，一人一只碗，敲得震天响。food 十二份菜递上去，book 记账，lots 抓阄，far 远处一盏灯，gift 胡椒和方子。 */
    ship(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, slim = W < 150, bx = cx + (slim ? 42 : 38), y = gy + 2, hx = slim ? 25 : cx - 66, hy = gy + (slim ? 26 : 17), fed = m.food != null;
      const { hz } = sea(g, W, H, v, 'dusk'), L = afar(g, W, hz, v, 'far', 0.12);
      const crowd = part('sea:crowd', () => Array.from({ length: 30 }, (_, i) => { const r = Math.floor(i / 10); return { u: -41 + (i % 10) * 11 + (r % 2) * 5 + Math.round(G.hash2(i, 4) * 2), v: -3 + r * 6 - (i % 2), look: A().hand(i), i }; }));
      L.push(...ship(g, 'qian', bx, y, v, (up) => {
        for (const p of crowd) {
          const x = bx + p.u, py = y + p.v - 9 + Math.round(p.u * 0.05) + up, dish = fed && p.i % 5 < 2, beat = !fed && Math.floor(t * 5 + p.i * 1.7) % 4 === 0 ? 1 : 0;
          if (x < -8 || x > W + 8) continue;
          person(g, p.look, fed ? 'down' : p.u < 20 ? 'left' : 'down', x, py, { flat: true, hop: beat });
          const cx2 = Math.round(x) + (fed || p.u >= 20 ? -3 : -9), cy = Math.round(py) - 9 - beat;
          g.fillStyle = LINE; g.fillRect(cx2 - 1, cy - 1, 8, 5); g.fillStyle = '#fff8e8'; g.fillRect(cx2, cy, 6, 1); g.fillStyle = dish ? '#e2703a' : '#c8b8a0'; g.fillRect(cx2 + 1, cy, 4, 1); g.fillStyle = '#6f9fc4'; g.fillRect(cx2, cy + 1, 6, 1); g.fillRect(cx2 + 1, cy + 2, 4, 1);
          if (dish && p.i % 4 === 0) steam(g, cx2 + 3, cy - 1, t + p.i);
        }
        put(g, v, '钱管事', 'left', bx - 50, y - 23 + up, { flat: true });      // 站在船尾楼上，手里捧着账本
        const book = part('sea:ledger', () => { const b = Px.brush(8, 9); b.r(0, 0, 8, 9, '#4f6a9a').r(1, 0, 7, 8, '#fffaf0').r(2, 2, 4, 1, '#8a7a8a').r(2, 4, 5, 1, '#8a7a8a').r(2, 6, 3, 1, '#8a7a8a'); return out(b); });
        g.drawImage(book, Math.round(bx - 64), Math.round(y - 32 + up));
      }, { half: 70, when: 'dusk' }));
      L.push(hers(g, v, hx, hy, { food: fed ? 0 : 3, when: 'dusk' }));
      if (fed && since(v, 'food') < 1.1) for (let i = 0; i < 6; i++) { const k = ease((since(v, 'food') - i * 0.1) / 0.6); if (k > 0 && k < 1) serve(g, G.lerp(hx + 14, bx - 30 + i * 12, k), G.lerp(hy - 8, y - 14, k) - Math.sin(k * Math.PI) * 14, i % 2 ? 'red' : 'soup', null); }
      if (m.lots != null) {                                               // 赢来的三根萝卜、半包胡椒，又还回去
        const q = since(v, 'lots'), back = ease((q - 2.6) / 0.9);
        ['radish', 'radish', 'radish', 'pepper'].forEach((it, i) => { const k = ease((q - i * 0.18) / 0.3), c = it === 'radish' ? radish() : G.Icons.get(it); if (k <= 0 || back >= 1) return; g.globalAlpha = k * (1 - back * 0.4); g.drawImage(c, Math.round(G.lerp(hx - 16 + i * 14, bx - 40 + i * 10, back)), Math.round(hy - 40 - 5 * k - Math.sin(back * Math.PI) * 10 + (back ? (y - 20 - hy + 40) * back : 0))); g.globalAlpha = 1; });
      }
      night(g, W, H, 0.24, L);
      const k = popIn(v, 'book') * (1 - ease((since(v, 'book') - 4.2) / 0.3) * (m.far != null ? 1 : 0)), c = page();
      if (k > 0 && m.far == null) { shade(g, W, H, k * 0.7); card(g, c, W, paperAt(gy, c), k); }
      gift(g, v, 'gift', hx + 12, hy - 34, ['pepper', 'croaker_noodle']);
    },

    /** 雾里先看见一把伞，再看见一张桌子，最后才看见船。man 从雾里显出来，star 图上那颗星，smudge 糊了，gift 图给她。 */
    chart(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, bx = cx + 20, y = gy + 8, hx = cx - Math.min(46, W * 0.44);
      const { hz } = sea(g, W, H, v, 'fog', { glints: 6 });
      mist(g, W, hz - 6, t, '#eef2f5', 0.5); mist(g, W, hz + 6, t * 0.7 + 30, '#e6ecf0', 0.5);
      const tmp = part(`sea:fog:${W}x${H}`, () => Px.make(W, H, true)), q = tmp.getContext('2d'), line = -4 + 118 * G.clamp((m.man == null ? t : since(v, 'man')) / 4.2, 0, 1);
      q.clearRect(0, 0, W, H);
      const L = ship(q, 'mo', bx, y, v, (up) => put(q, v, '墨先生', m.star != null && v.who === '墨先生' ? 'left' : 'down', bx + 1, y - 9 + up, { flat: true }), { half: 28, when: 'day', phase: 0.4 });
      const top = y - 68;                                                  // 从上往下，一行一行从雾里显出来
      for (let r = 0; r < 100; r += 2) { const a = G.clamp((line - r) / 16, 0, 1); if (a <= 0) break; g.globalAlpha = a; g.drawImage(tmp, 0, top + r, W, 2, 0, top + r, W, 2); }
      g.globalAlpha = 1;
      hers(g, v, hx, y + 7, { food: 1, when: 'day' });
      mist(g, W, y + 2, t * 1.2 + 11, '#f2f5f7', 0.42); mist(g, W, gy - 34, t * 0.8 + 50, '#e8eef2', 0.4 - 0.2 * line / 110); mist(g, W, H - 24, t, '#eef2f5', 0.4);
      if (line > 50) night(g, W, H, 0.05, L.map((l) => Object.assign({}, l, { r: 26, a: 0.02 + 0.16 * G.clamp((line - 50) / 40, 0, 1) })));
      const k = paperOpen(v, 'star', 'gift');
      if (k > 0) {                                                        // 海图：从那颗星拉出去几根线，一盏一盏量过去
        const cw = Math.min(118, W - 8), c = A().chart(cw, 88, { n: 6, star: true, smear: m.smudge != null }), yy = paperAt(gy, c), x0 = (W - c.width) >> 1, star = c.at(G.SeaMap.START.x, 20), n = since(v, 'star');
        shade(g, W, H, k); card(g, part('sea:frame:' + cw, () => { const b = Px.brush(cw + 4, 92); b.r(0, 0, cw + 4, 92, '#8a5a36').r(1, 1, cw + 2, 90, '#c98a5e'); return b.c; }), W, yy - 2, k); card(g, c, W, yy, k);
        if (k > 0.98) G.SeaMap.LIGHTS.forEach((l, i) => {
          const p = c.at(l.x, l.y), r = ease((n - 0.5 - i * 0.28) / 0.4);
          if (r <= 0) return;
          g.fillStyle = '#a8432f'; const far = Math.hypot(p.x - star.x, p.y - star.y); for (let d = 6; d < far * r; d += 3) g.fillRect(Math.round(x0 + G.lerp(star.x, p.x, d / far)), Math.round(yy + G.lerp(star.y, p.y, d / far)), 1, 1);
          if (r >= 1) { g.fillStyle = LINE; g.fillRect(x0 + p.x - 2, yy + p.y - 2, 4, 4); g.fillStyle = '#ff8a3a'; g.fillRect(x0 + p.x - 1, yy + p.y - 1, 2, 2); }
        });
      }
      gift(g, v, 'gift', hx + 14, y - 22, [roll(), 'flyfish', 'flyfish_ball']);
    },

    /** 乱礁：插黑旗的船，五个人排得齐齐的。dish 她端出来的，look 五个人一齐看他，pay 钱压在碗底下，reef 底下全是暗礁，far，again 又一齐看他，gift 石斑和短褂。 */
    flag(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, bx = cx + Math.round(Math.min(26, W * 0.2)), y = gy + 5, hx = Math.max(22, cx - 58), hy = y + 9, reef = ease(since(v, 'reef') / 1.2);
      const { hz } = sea(g, W, H, v, 'night'), L = afar(g, W, hz, v, 'far', 0.13);
      for (const [x, yy, r, i, k] of [[0.02, 5, 1.7, 0, 0], [0.98, -4, 1.4, 2, 0], [0.42, 28, 1.2, 1, 1], [0.7, 36, 1.7, 3, 1], [0.16, 34, 1.4, 2, 1], [0.9, 26, 1.1, 0, 1]]) {      // 露头的几块；水底下的，说到了才看得出来
        const c = A().rock(r, i), px = Math.round(W * x), py = Math.round(gy + yy);
        if (!k) { const f = A().foam(r * 11, r * 5, Math.floor(t * 3 + i) % 4, 1); g.drawImage(f, px - (f.width >> 1), py - (f.height >> 1) + 2); g.drawImage(c.c, px - c.ax, py - c.ay); continue; }
        if (reef <= 0) continue;
        g.globalAlpha = 0.5 * reef; g.drawImage(A().dark(c.c), px - c.ax, py - c.ay); g.globalAlpha = 0.6 * reef; g.fillStyle = '#a8c4f0';
        for (let j = 0; j < 4; j++) g.fillRect(Math.round(px - r * 9 + j * r * 5 + Math.sin(t * 1.4 + j) * 2), py - 4 + (j % 2) * 4, 5, 1);
        g.globalAlpha = 1;
      }
      const turn = (m.look != null && since(v, 'look') < 60 && m.pay == null) || (m.again != null && m.gift == null), q = m.again != null ? since(v, 'again') : since(v, 'look');
      L.push(...ship(g, 'cai', bx, y, v, (up) => {
        [[-34, 1], [-23, 5], [-12, 1], [16, 5], [27, 1]].forEach(([u, w], i) => person(g, A().mate(i), turn && q > i * 0.06 ? (u < 0 ? 'right' : 'left') : 'left', bx + u, y + w - 4 + Math.round(u * 0.08) + up, { flat: true, hop: turn && q > i * 0.06 && q < i * 0.06 + 0.16 ? 1 : 0 }));
        put(g, v, '海上飞', turn ? 'down' : 'left', bx + 2, y + 5 + up, { flat: true });
        if (m.pay == null && m.look != null) serve(g, bx - 8, y + 2 + up, 'sweet', t);
      }, { half: 42 }));
      if (m.pay != null) {                                                // 碗倒扣在船帮上，底下压着钱
        const up = rock(t), px = bx - 19, py = y + 4 + up, n = Math.min(4, Math.floor(since(v, 'pay') / 0.22));
        for (let i = 0; i < n; i++) { g.fillStyle = LINE; g.fillRect(px - 3 + i * 5, py + 5 + (i % 2), 5, 4); g.fillStyle = '#ffd65a'; g.fillRect(px - 2 + i * 5, py + 6 + (i % 2), 3, 1); g.fillStyle = '#c8901e'; g.fillRect(px - 2 + i * 5, py + 7 + (i % 2), 3, 1); }
        g.drawImage(bowlDown(), px, py - 1);
      }
      L.push(hers(g, v, hx, hy, { food: m.dish != null ? 0 : 2 }));
      if (m.dish != null && m.look == null) serve(g, hx + 22, hy - 9 - popIn(v, 'dish') * 2, 'sweet', t);
      night(g, W, H, 0.32, L.concat([{ x: bx, y: y - 10, r: 48, a: 0.14 }]));
      gift(g, v, 'gift', hx + 12, hy - 30, ['grouper', coat()]);
    },

    /** 石头塔里：一口大灯，一口钟。in 她推门进来，soup 一碗汤，empty 碗倒过来，bell 敲了一宿，turn 擦灯罩，up 上去看。 */
    tower(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, k = G.clamp((W - 98) / 138, 0, 1), at = (a, b) => Math.round(cx + G.lerp(a, b, k)), floor = gy - 2;
      const LAMP = at(24, 30), BELL = at(-22, 78), STEP = at(44, 104), DOOR = at(-60, -104), bellY = Math.round(G.lerp(floor - 92, floor - 62, k));
      g.drawImage(still('tower', W, H, (b) => {
        b.r(0, 0, W, H, '#2a2e48');
        for (let y = -2, r = 0; y < floor; y += 8, r++) for (let x = -(r % 2) * 9; x < W; x += 18) {      // 一圈石墙：两头暗，当中亮
          const d = Math.abs(x + 9 - cx) / (W * 0.62), n = G.hash2(x + 99, r), c = C.mix(n < 0.3 ? '#6a7290' : n < 0.75 ? '#5c6484' : '#525a78', '#20233c', G.clamp(d * d * 1.1, 0, 0.92));
          b.r(x, y, 17, 7, c).r(x, y, 17, 1, lit(c, 0.14)).r(x, y + 6, 17, 1, dim(c, 0.2));
        }
        b.r(0, floor, W, H - floor, '#7a5540').r(0, floor, W, 1, '#c98f62').r(0, floor + 1, W, 1, '#a87450');      // 木地板
        for (let i = 0, y = floor + 6; y < H; i++, y += 6 + i) { b.r(0, y, W, 1, '#5c3c30'); for (let x = (i * 37) % 50; x < W; x += 50) b.r(x, y - 5 - i, 1, 5 + i, '#5c3c30'); }
        for (let y = floor; y < H; y++) b.r(0, y, W, 1, `rgba(24,20,44,${G.clamp((y - floor) / (H - floor), 0, 1) * 0.5})`);
        const win = (x, y, w, h) => {                                        // 拱窗，外头是海
          b.r(x - 3, y - 1, w + 6, h + 4, '#3c425e').ell(x + w / 2 - 0.5, y, w / 2 + 3, 7, '#3c425e').ell(x + w / 2 - 0.5, y + 1, w / 2, 5.4, '#2a3a78').r(x, y + 1, w, h, '#22306a').r(x, y + Math.round(h * 0.55), w, Math.ceil(h * 0.45), '#16245a').r(x, y + Math.round(h * 0.55), w, 1, '#5f7cc0');
          b.r(x + (w >> 1), y - 4, 1, h + 4, '#3a2a34').r(x, y + Math.round(h * 0.4), w, 1, '#3a2a34').r(x - 4, y + h, w + 8, 3, '#7a84a4').r(x - 4, y + h, w + 8, 1, '#a4aecb');
          b.p(x + 3, y + 3, '#ffffff').p(x + w - 4, y + 5, '#c8d4ff').p(x + 5, y - 2, '#c8d4ff');
        };
        win(at(-8, -36), floor - 52, 20, 26);
        // 门：开着一半，外头黑
        if (k > 0.3) b.r(DOOR - 13, floor - 38, 26, 38, '#3c425e').ell(DOOR, floor - 38, 13, 8, '#3c425e').r(DOOR - 10, floor - 36, 20, 36, '#141a40').ell(DOOR, floor - 36, 10, 6, '#141a40').r(DOOR + 6, floor - 38, 6, 38, '#8a5a3a').r(DOOR + 6, floor - 38, 1, 38, '#b98052').r(DOOR + 7, floor - 20, 1, 2, GOLD);
        // 往上走的梯子和天窗
        b.r(STEP - 11, 0, 22, 7, '#141a40').r(STEP - 13, 6, 26, 2, '#8a5a3a').r(STEP - 13, 6, 26, 1, '#b98052');
        for (const s of [-8, 7]) b.r(STEP + s, 4, 2, floor + 4, WOODD).r(STEP + s, 4, 1, floor + 4, WOOD);
        for (let y = 12; y < floor + 5; y += 8) b.r(STEP - 8, y, 16, 2, '#b98052').r(STEP - 8, y + 1, 16, 1, WOODD);
        // 架子：灯油、备用的灯芯、一只杯子
        const sx = at(-46, -70); b.r(sx, floor - 30, 30, 2, WOOD).r(sx, floor - 30, 30, 1, PALE).r(sx + 3, floor - 28, 1, 4, WOODD).r(sx + 26, floor - 28, 1, 4, WOODD);
        for (const [x, h, c] of [[2, 9, '#c8553d'], [9, 6, '#7fa8b8'], [15, 8, '#8a9a5a'], [23, 5, '#fff8e8']]) b.r(sx + x, floor - 30 - h, 5, h, c).r(sx + x, floor - 30 - h, 1, h, lit(c, 0.3)).r(sx + x + 1, floor - 31 - h, 3, 1, dim(c, 0.3));
        return b.c;
      }), 0, 0);
      const swing = since(v, 'bell'), sw = swing >= 0 && swing < 5 ? Math.sin(swing * 4.2) * 3 * Math.exp(-swing * 0.5) : 0, beam = part('sea:beam', () => { const b = Px.brush(40, 5); b.r(0, 0, 40, 5, WOOD).r(0, 0, 40, 1, PALE).r(0, 4, 40, 1, WOODD); return out(b); });
      g.drawImage(beam, BELL - 21, bellY - 4);
      const bell = part('sea:bell', () => { const b = Px.brush(20, 21); b.r(8, 0, 4, 3, '#8a6430').ell(10, 8, 6.4, 6, '#d9a23a').r(4, 7, 12, 9, '#d9a23a').r(2, 15, 16, 3, '#b8801e').r(2, 15, 16, 1, '#f2cc6a').r(5, 5, 2, 10, '#ffe49a').r(14, 6, 2, 9, '#a8701a').r(8, 18, 4, 3, '#5a3a20'); return out(b); });
      g.save(); g.translate(BELL, bellY); g.rotate(sw * 0.06); g.drawImage(bell, -11, 0); g.fillStyle = '#e8d8a8'; g.fillRect(0, 20, 1, k > 0.3 ? 16 : 26); g.restore();
      if (swing >= 0 && swing < 4) for (let i = 0; i < 3; i++) { const r = wrap(swing * 0.8 + i * 0.33, 1); g.globalAlpha = 0.4 * (1 - r); g.strokeStyle = '#ffe9a8'; g.beginPath(); g.arc(BELL + 0.5, bellY + 12.5, 12 + r * 22, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
      // 大灯：铜座、玻璃罩，里头一明一灭
      const beat = 0.5 + 0.5 * Math.sin(t * 1.5), lamp = part('sea:biglamp', () => { const b = Px.brush(30, 52); b.r(9, 0, 12, 3, '#8a6430').ell(15, 5, 10, 3.6, '#d9a23a').ell(13, 4, 5, 1.6, '#ffe49a').r(5, 7, 20, 26, '#ffe9a8').r(5, 7, 5, 26, '#fff8dc').r(21, 7, 4, 26, '#f2c060').r(11, 14, 8, 15, '#fffdf0').r(4, 7, 1, 26, '#8a6430').r(25, 7, 1, 26, '#8a6430').r(14, 7, 1, 26, '#c8963a').r(3, 32, 24, 4, '#d9a23a').r(3, 32, 24, 1, '#ffe49a').r(3, 35, 24, 1, '#8a6430').r(10, 36, 10, 10, '#7a5a34').r(10, 36, 3, 10, '#a8804a').r(5, 46, 20, 5, '#8a6430').r(5, 46, 20, 1, '#d9a23a'); return out(b); });
      g.drawImage(lamp, LAMP - 16, floor - 48);
      g.globalAlpha = 0.35 * (1 - beat); g.fillStyle = '#8a5a2a'; g.fillRect(LAMP - 10, floor - 40, 20, 25); g.globalAlpha = 1;
      // 小桌和两个人
      const TABLE = at(-20, -24), tx = at(-3, -2), come = go(v, m.in == null ? 0 : m.in, k > 0.3 ? DOOR + 4 : -12, at(-38, -46), 34), climb = since(v, 'up');
      g.drawImage(part('sea:stool', () => { const b = Px.brush(24, 15); b.r(0, 0, 24, 4, WOODL).r(0, 0, 24, 1, PALE).r(0, 3, 24, 1, WOODD).r(3, 4, 3, 11, WOOD).r(18, 4, 3, 11, WOOD); return out(b); }), TABLE - 13, gy - 9);
      if (m.soup != null && m.empty == null) serve(g, TABLE, gy - 6, 'soup', hot() ? t : null);
      if (m.empty != null) g.drawImage(bowlDown(), TABLE - 6, gy - 14);
      const wipe = m.turn != null && climb < 0, f = m.turn == null ? { x: tx, walk: 0 } : climb >= 0 ? go(v, m.up, LAMP - 15, STEP, 30) : go(v, m.turn, tx, LAMP - 15, 22), her = climb >= 0 ? go(v, m.up + 0.5, at(-38, -46), STEP - 17, 34) : come;
      put(g, v, '冯伯', climb >= 0 ? (f.walk ? 'right' : 'up') : wipe ? (f.walk ? 'right' : v.who === '冯伯' && v.lt > 0 && m.turn != null && since(v, 'turn') > 5 ? 'left' : 'up') : 'left', f.x, gy + (wipe || climb >= 0 ? 3 : 5) - (climb >= 0 && !f.walk ? Math.min(16, (climb - 1.6) * 9) : 0), { walk: f.walk || (climb >= 0 ? t : 0), flat: climb >= 0 && !f.walk });
      if (wipe && !f.walk) { g.fillStyle = '#fff8e8'; g.fillRect(LAMP - 9 + Math.round(Math.sin(t * 5) * 2), floor - 26 + Math.round(Math.cos(t * 5) * 2), 5, 3); }
      put(g, v, HER, 'right', her.x, gy + 7, { walk: her.walk });
      night(g, W, H, 0.42, [{ x: LAMP, y: floor - 28, r: 74 + beat * 16, a: 0.26 + beat * 0.14 }, { x: at(2, -26), y: floor - 38, r: 20, cool: true }].concat(climb >= 0 ? [{ x: STEP, y: 6, r: 26, cool: true }] : []));
    },

    /** 塔顶上往北看。six 五盏在水上晃着、挪着，脚底下这盏一明一灭；north 最北边那盏，一动不动；words 一路上托她带的话；cake 半块饼。 */
    seven(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, hz = Math.round(gy - 27), beat = 0.5 + 0.5 * Math.sin(t * 1.5), L = [];
      g.drawImage(still('seven', W, H, (b) => {
        fade(b, 0, hz + 1, ['#0b1032', '#141c4a', '#1f2a62', '#2c3a78']);
        stars(b, Math.round(hz * 0.95), Math.round(W * 0.34));
        ridge(b, hz + 1, hz * 0.12 + 3, '#1a2450', 1.1, hz + 2); ridge(b, hz + 1, hz * 0.07 + 2, '#131b40', 4.2, hz + 2);
        fade(b, hz + 1, H, ['#1a2656', '#121c48', '#0c1438', '#080e2a']);
        b.r(0, hz + 1, W, 1, '#3f5090');
        return b.c;
      }), 0, 0);
      glints(g, W, hz + 3, gy, t, '#5f78c0', Math.round(W * 0.1));
      const home = { x: Math.round(W * 0.47), y: hz }, on = ease(since(v, 'north') / 1.6), say = since(v, 'words');
      [[0.35, 6, 0.9], [0.63, 8, 1.2], [0.24, 13, 0.7], [0.82, 15, 1.1], [0.1, 20, 0.85]].forEach(([fx, dy, w], i) => {
        const a = ease((since(v, 'six') - i * 0.3) / 0.6);
        if (a <= 0) return;
        const x = Math.round(W * fx + Math.sin(t * w + i * 2) * 3 + (i % 2 ? Math.sin(t * 0.16 + i) * 8 : 0)), y = Math.round(hz + dy + Math.sin(t * 1.3 + i * 1.6) * 1.2), near = dy > 10, flare = say >= 0 ? Math.max(0, 1 - Math.abs(say - 0.6 - i * 0.75) / 0.6) : 0;
        g.globalAlpha = a * (0.75 + 0.25 * Math.sin(t * 2.4 + i * 1.9));
        g.fillStyle = '#ffb04a'; g.fillRect(x - 1, y, near ? 4 : 3, near ? 3 : 2); g.fillStyle = '#fff0b0'; g.fillRect(x, y, near ? 2 : 1, near ? 2 : 1);
        for (let q = 0; q < 5 + dy * 0.3; q++) { g.globalAlpha = a * (0.4 - q * 0.05); g.fillStyle = '#f0a050'; if (0.4 - q * 0.05 > 0) g.fillRect(Math.round(x - 1 + Math.sin(t * 2 + q + i) * 1.4), y + 4 + q * 2, near ? 4 : 2, 1); }
        g.globalAlpha = 1;
        L.push({ x: x + 1, y: y + 1, r: (near ? 17 : 12) + flare * 14, a: 0.24 + flare * 0.3 });
        if (say >= 0) {                                                    // 他们托她带的话，一点一点往最北边去
          const s = say - 0.6 - i * 0.75;
          for (let q = 0; q < 7; q++) { const p = G.clamp(s * 0.5 - q * 0.07, 0, 1); if (p <= 0 || p >= 1) continue; g.globalAlpha = 0.9 - q * 0.11; g.fillStyle = '#ffe9a8'; g.fillRect(Math.round(G.lerp(x, home.x, p)), Math.round(G.lerp(y, home.y, p) - Math.sin(p * Math.PI) * 7), 1, 1); }
          g.globalAlpha = 1;
        }
      });
      if (on > 0) {                                                         // 就它不动
        const { x, y } = home, more = say >= 0 ? ease((say - 2) / 3) : 0;
        g.globalAlpha = on; g.fillStyle = '#ffc860'; g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = '#fffdf0'; g.fillRect(x, y, 2, 2);
        for (let q = 0; q < 8; q++) { g.globalAlpha = on * (0.6 - q * 0.07); g.fillStyle = '#ffd890'; g.fillRect(x - (q % 2), y + 6 + q * 2, 2 + (q % 2) * 2, 1); }
        g.globalAlpha = 1;
        L.push({ x: x + 1, y: y + 1, r: 8 + on * 18 + more * 8, a: 0.4 + more * 0.12 });
      }
      // 塔顶：一圈石栏杆，脚底下的灯一明一灭，把石头底沿照亮
      const py = gy - 4;
      g.fillStyle = `rgba(255,190,96,${0.1 + 0.22 * beat})`; g.fillRect(0, py - 6, W, 6); g.fillStyle = `rgba(255,210,130,${0.1 + 0.2 * beat})`; g.fillRect(0, py - 3, W, 3);
      g.drawImage(still('parapet', W, H, (b) => {
        b.r(0, py, W, H - py, '#3a4160').r(0, py, W, 5, '#8a94b4').r(0, py, W, 1, '#c4cde4').r(0, py + 4, W, 1, '#4a5274').r(0, py + 5, W, 9, '#596284');
        for (let x = -4; x < W; x += 15) b.r(x, py, 1, 5, '#5c6688').r(x + 7, py + 5, 1, 9, '#454d6e');
        b.r(0, py + 14, W, 1, '#2c3250');
        for (let y = py + 15, r = 0; y < H; y += 9, r++) for (let x = -(r % 2) * 13; x < W; x += 26) { const c = G.hash2(x + 50, r) < 0.4 ? '#4d5576' : '#454d6c'; b.r(x, y, 25, 8, c).r(x, y, 25, 1, lit(c, 0.12)); }
        return b.c;
      }), 0, 0);
      const talk = m.cake != null, a = cx - 13, z = cx + 13, y = gy + 13;
      put(g, v, '冯伯', talk ? 'left' : 'up', z, y); put(g, v, HER, talk ? 'right' : 'up', a, y);
      if (talk) { const k = popIn(v, 'cake'); g.drawImage(cake(), cx - 5, Math.round(y - 14 - k * 2)); steam(g, cx, y - 15, t); }
      L.push({ x: cx, y: H + 6, r: 60 + beat * 34, a: 0.1 + 0.2 * beat }, { x: cx, y: y - 10, r: 34, a: 0.1 });
      night(g, W, H, 0.3, L);
    },

    /** 灯排着队往岸上来了。boats 六条船靠岸，cai qian mo feng luo 各人的话，zhou 老周端汤过去，pot 一大锅，paper 单子，sleeve、soup 谁来做，write 第七行写上了，seven 从海上看。 */
    shore(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, k = G.clamp((W - 98) / 138, 0, 1), s = v.s, hz = gy - 46, home = s.tale.home > 0, lv = s.buildings.restaurant, L = [];
      const at = (a, b) => Math.round(cx + G.lerp(a, b, k)), last = ease(since(v, 'seven') / 2);
      g.drawImage(still('shore9', W, H, (b) => {
        fade(b, 0, hz + 1, NIGHT); stars(b, Math.round(hz * 0.92), Math.round(W * 0.22)); moon(b, Math.round(W * 0.87), Math.round(hz * 0.3), Math.round(G.clamp(W * 0.06, 6, 9)));
        fade(b, hz + 1, gy - 14, ['#33457e', '#24356e', '#1b2a5c']);
        for (let x = 0; x < W; x++) { const y = gy - 23 + Math.round(2 * Math.sin(x * 0.07) + Math.sin(x * 0.19)); b.r(x, y - 1, 1, 1, '#9fb4e4').r(x, y, 1, H - y, '#a89078').r(x, y, 1, 3, '#806c68'); }
        for (let i = 0; i < W * 0.7; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 17 + Math.floor(G.hash2(i, 78) * (H - gy + 16)), i % 3 ? '#95806c' : '#c0a88c');
        return b.c;
      }), 0, 0);
      glints(g, W, hz + 2, gy - 24, t, '#7f97d8', Math.round(W * 0.09));
      // 六条船，一条跟着一条，从右边进来，靠成一排
      const q = m.boats == null ? -1 : since(v, 'boats');
      if (q >= 0) for (let i = 5; i >= 0; i--) {
        const c = mini(i), to = Math.round(W * (0.36 + 0.115 * i) - (i ? 0 : 2)), p = ease((q - i * 0.45) / 2.6), x = Math.round(G.lerp(W + 30 + i * 16, to, p)), y = gy - 25 + (i % 2) * 2 + rock(t, i);
        g.drawImage(c, x - (c.width >> 1), y - c.height + 3);
        L.push({ x: x + c.lx, y: y - c.ly, r: 14 + last * 5, a: 0.24 + last * 0.14 });
        g.fillStyle = 'rgba(255,190,100,0.35)'; g.fillRect(x + c.lx - 2 + Math.round(Math.sin(t * 2 + i)), y + 5, 4, 1);
      }
      // 小馆在左边，门口那盏灯
      const sh = shop(lv), sx = at(-54, -96), left = Math.round(sx - sh.width / 2), top = gy - 9 - sh.height;
      g.drawImage(sh, left, top); L.push(...sh.lights.map((l) => ({ x: left + l.x, y: top + l.y, r: l.r * 0.72, a: 0.24 })));
      const px = at(-24, -48), pl = pole(g, px, gy - 7, 42); L.push({ x: pl.x, y: pl.y, r: 34 + last * 46, a: 0.36 + last * 0.24 });
      // 人：后头一排、桌子、前头一排
      const eyes = m.luo != null && m.write == null, side = (x) => (eyes ? (x > at(-26, -34) ? 'left' : 'right') : null), done = [];
      const seat = (who, name, x, y, dir, from) => {
        const w = go(v, name ? (m[name] == null ? null : m[name]) : q < 0 ? null : m.boats + 1.6, from == null ? W + 14 : from, x, 62), show = name ? m[name] != null || late(name) : q >= 1.6;
        if (show) done.push([who, late(name) ? { x, walk: 0 } : w, y, side(x) || dir]);
      };
      const order = ['cai', 'qian', 'mo', 'feng'], now = order.reduce((a, n, i) => (m[n] != null ? i : a), -1), late = (n) => order.indexOf(n) >= 0 && order.indexOf(n) < now && since(v, n) > 3;
      seat('郑婆', '', at(-18, -20), gy - 10, 'down'); seat('郑伯', '', at(-2, -4), gy - 10, 'down');
      seat('钱管事', 'qian', at(14, 14), gy - 10, 'down'); seat('墨先生', 'mo', at(28, 31), gy - 10, 'down'); seat('海上飞', 'cai', at(41, 49), gy - 8, 'left');
      for (const [who, w, y, dir] of done) put(g, v, who, w.walk ? 'left' : dir, w.x, y, { walk: w.walk });
      const tw = Math.round(G.lerp(46, 66, k)), ty = gy - 9;
      g.drawImage(part('sea:table:' + tw, () => { const b = Px.brush(tw, 15); b.r(0, 0, tw, 7, WOODL).r(0, 0, tw, 1, PALE).r(0, 6, tw, 2, WOODD).r(3, 8, 4, 7, WOOD).r(tw - 7, 8, 4, 7, WOOD); for (let x = 9; x < tw; x += 11) b.r(x, 1, 1, 5, '#c08a50'); return out(b); }), at(8, 6) - (tw >> 1), ty);
      if (m.pot != null) {                                                  // 一家凑一样，炖了一大锅
        const e = popIn(v, 'pot'), x = at(8, 6), c = part('sea:cauldron', () => { const b = Px.brush(26, 17); b.r(0, 5, 2, 4, '#5a4a5a').r(24, 5, 2, 4, '#5a4a5a').ell(13, 9, 11, 7, '#4a3f52').ell(11, 11, 8, 4, '#6a5a70').ell(13, 5, 11, 3.6, '#7a6a80').ell(13, 5, 9.4, 2.6, '#f0b45a').ell(11, 4.6, 5, 1.2, '#ffe0a0').r(8, 3, 3, 2, '#e2607a').r(15, 5, 3, 1, '#fff8e8').r(17, 3, 2, 2, '#7fc04f'); return out(b); });
        g.drawImage(c, x - 14, Math.round(ty - 11 + (1 - e) * 4)); steam(g, x - 5, ty - 10, t); steam(g, x + 5, ty - 11, t + 0.7); L.push({ x, y: ty - 4, r: 26, a: 0.2 });
        const n = since(v, 'pot'); if (n < 2.6) ['hairtail', 'croaker', 'urchin', 'grouper'].forEach((id, i) => { const z = ease((n - i * 0.24) / 0.5); if (z > 0 && z < 1) g.drawImage(G.Icons.get(id), Math.round(x - 30 + i * 17 + (x - (x - 23 + i * 17)) * z * 0.8 - 1), Math.round(ty - 34 + z * 22)); });
      }
      const y1 = gy + 8, her = at(-25, -33), chef = m.sleeve != null || m.soup != null, zx = m.zhou == null ? { x: at(-42, -62), walk: 0 } : chef && !home ? go(v, m.soup, at(26, 34), at(8, 6), 40) : go(v, m.zhou, at(-42, -62), at(26, 34), 44);
      const fx = go(v, m.feng, W + 14, at(41, 52), 62), luo = q >= 2.2 ? go(v, m.boats + 2.2, W + 14, at(-8, -14), 62) : null;
      if (m.feng != null) put(g, v, '冯伯', fx.walk || !eyes ? 'left' : 'left', fx.x, y1, { walk: fx.walk });
      if (luo) put(g, v, '阿螺', luo.walk || m.luo != null ? 'left' : 'up', luo.x, y1, { walk: luo.walk });
      put(g, v, '老周', zx.walk ? 'right' : chef && !home ? 'up' : m.zhou != null ? 'right' : 'right', zx.x, y1 + (zx.walk ? 3 : 1), { walk: zx.walk });
      if (m.zhou != null && since(v, 'zhou') < 9 && !chef) serve(g, zx.walk ? zx.x + 8 : (zx.x + fx.x) / 2, y1 - 6, 'soup', t);
      if (home) { const a = go(v, m.sleeve, at(-40, -50), at(8, 6), 40); put(g, v, '阿舟', a.walk ? 'right' : m.sleeve != null ? 'up' : 'right', a.x, y1 + (a.walk ? 3 : 0), { walk: a.walk }); }
      put(g, v, HER, 'right', her, y1);
      if (m.write != null || (chef && since(v, home ? 'sleeve' : 'soup') > 2.4)) serve(g, her + 10, y1 - 5, 'soup', t);
      night(g, W, H, 0.34 + 0.12 * last, L);
      const c1 = paperOpen(v, 'paper', 'luo'), c2 = paperOpen(v, 'write', 'seven'), mine = home || (s.side.pick.seventh || 0) === 0 ? 1 : 2;
      if (c1 > 0) { const c = slip(7, Math.min(6, Math.floor((since(v, 'paper') - 0.5) / 0.28))); shade(g, W, H, c1); card(g, c, W, paperAt(gy, c), c1); }
      if (c2 > 0) { const c = slip(7, 6, since(v, 'write') > 0.8 ? mine : 0); shade(g, W, H, c2); card(g, c, W, paperAt(gy, c), c2); }
    },
  };
  /** 一篮鸡蛋，插着一面小黑旗：海上飞倒贴的那篮。 */
  const eggs = () => part('sea:eggs', () => {
    const b = Px.brush(30, 34);
    b.r(22, 0, 1, 24, WOODD).r(9, 1, 13, 9, '#262133').r(8, 3, 1, 5, '#262133').r(11, 5, 8, 1, '#f4eee0').r(12, 4, 1, 3, '#f4eee0').r(15, 4, 1, 3, '#f4eee0').p(18, 4, '#f4eee0').p(18, 6, '#f4eee0');      // 鱼骨头旗
    for (const [x, y, c] of [[9, 17, '#f0c08e'], [16, 16, '#ffeed2'], [5, 20, '#ffeed2'], [20, 19, '#e8b080'], [13, 20, '#fff6e4']]) b.ell(x, y, 4, 4.6, '#a8744c').ell(x, y, 3, 3.6, c).p(x - 1, y - 2, '#ffffff');
    b.r(2, 22, 23, 11, '#d9b36a').r(3, 32, 21, 1, '#a8813f').r(2, 22, 23, 2, '#c9a050').r(2, 22, 23, 1, '#f0d088');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 23; x++) if ((x + (y >> 1) * 2) % 4 < 2) b.p(2 + x, 24 + y, y % 2 ? '#b8904a' : '#f0d088');
    return out(b);
  });
  G.Scenery.add(PICS, {
    /** 中秋回家路上：插黑旗的船泊在水边，非要给他引路，还倒贴一篮鸡蛋。 */
    sea(g, x, y, t) {
      const c = mini(4), bx = x - 28, by = y - 9 + rock(t, 2);
      g.fillStyle = 'rgba(8,12,40,0.45)'; g.fillRect(bx - 15, y - 9, 30, 2);
      g.drawImage(c, bx - (c.width >> 1), by - c.height + 3);
      g.fillStyle = 'rgba(255,190,100,0.4)'; for (let i = 0; i < 2; i++) g.fillRect(Math.round(bx + c.lx - 2 + Math.sin(t * 2 + i * 2) * 2), y - 6 + i * 2, 4, 1);
      stand(g, eggs(), x + 30, y + 2);
      return [pole(g, Math.round(x) + 9, y, 48), { x: bx + c.lx, y: by - c.ly, r: 30, a: 0.3 }, { x: x + 30, y: y - 12, r: 26, a: 0.2 }];
    },
  });

  // ---------- 图鉴 ----------
  /** [[说明, 画布]…]：每幅画挑几个时候，横的一张、竖的一张。 */
  const MOMENTS = [
    ['drift', '退潮'], ['drift', '单子', 'open', 4], ['drift', '老周来了', 'open zhou'], ['launch', '歪着'], ['launch', '下水', 'slide model', 2], ['launch', '咱家那盏灯', 'slide model lamp', 2],
    ['squid', '背对背'], ['squid', '端反了', 'bowls swap', 1.6], ['squid', '多了一盏', 'bowls eat far gift', 1.6], ['pearl', '绳子绷得直直的', 'bubble', 1], ['pearl', '焐手', 'bubble up bowl', 1.6], ['pearl', '一百多颗', 'bubble up bowl pearls far gift', 1.6],
    ['ship', '敲盆'], ['ship', '没声了', 'food', 2], ['ship', '白送的', 'food book', 1.6], ['ship', '抓阄', 'food lots', 1.6], ['ship', '欠着二两', 'food book far gift', 1.6], ['chart', '先看见伞', '', 0.1], ['chart', '再看见船', 'man', 4], ['chart', '那颗星', 'man star', 4], ['chart', '糊了', 'man star smudge', 2], ['chart', '图给她', 'man star gift', 2],
    ['flag', '站住'], ['flag', '一齐看他', 'dish look', 1.4], ['flag', '有礁', 'dish look pay reef far', 1.6], ['flag', '又一齐看他', 'dish look pay reef far again', 1.4], ['flag', '行头', 'dish look pay reef far again gift', 1.4],
    ['tower', '门没锁', 'in', 1], ['tower', '一碗热汤', 'in soup', 2], ['tower', '钟', 'in soup empty bell', 0.8], ['tower', '擦灯罩', 'in soup empty bell turn', 2], ['tower', '上来看', 'in soup empty bell turn up', 1.6], ['seven', '六盏', 'six', 3], ['seven', '最北边', 'six north', 3], ['seven', '托的话', 'six north words', 1.6], ['seven', '半块饼', 'six north words cake', 2],
    ['shore', '排着队', 'boats', 1.5], ['shore', '都上岸了', 'boats cai qian mo feng', 2.6], ['shore', '一大锅', 'boats cai qian mo feng zhou pot', 2.6], ['shore', '六行都划掉了', 'boats cai qian mo feng zhou pot paper', 3], ['shore', '你点什么', 'boats cai qian mo feng zhou pot paper luo', 2.6], ['shore', '写满了', 'boats cai qian mo feng zhou pot paper luo sleeve write', 2.6], ['shore', '你才是', 'boats cai qian mo feng zhou pot paper luo sleeve write seven', 3],
  ];
  const gallery = (sizes) => {
    const list = [], s = G.state = G.state || G.newState();
    for (const [W, H] of sizes || [[236, 142], [98, 211]]) for (const [pic, cap, names, sec] of MOMENTS) {
      const v = { id: 'sea', pic, s, t: 0, dt: 0, i: 0, lt: 9, who: null, stops: [], mem: {} }, c = Px.make(W, H), g = c.getContext('2d');
      const draw = (dt) => { v.dt = dt; v.t += dt; v.lt += dt; G.Scenery.draw(g, W, H, v); };
      draw(0.05);
      for (const n of (names || '').split(' ').filter(Boolean)) { v.mem[n] = v.t; draw(0.05); draw(sec || 1.4); }
      if (!names) draw(sec || 1.4);
      list.push([`${pic} ${cap}`, c]);
    }
    return list;
  };
  G.SeaLoreArt = { PICS, slip, smallLamp, folded, gallery };
})(globalThis.G = globalThis.G || {});
