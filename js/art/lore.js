// 支线「十年前那场雨」的画：店里、门口的骆驼、长凳、海湾、四十九盏灯、麻婶的灶、海边、雪山、一桌人；回家路上多出来的四处；村里的长凳、集上的货。
// 画法和零件跟 scenery.js 一样，台词在 lore.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, O = G.Objects, A = G.TownArt, T = A.kit;
  const { NIGHT, still, part, fade, ridge, stars, moon, glints, shine, mist, night, person, hop, held, bank, treeAt, shop, pole, stand, lay, ease, wrap, out } = G.Scenery.kit;
  const L = (G.LoreArt = {});
  const { lit, dim } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', LINE = PAL.line, GOLD = '#ffd65a';

  // ---------- 人 ----------
  Object.assign(A.LOOKS, { man: Object.assign({}, S.CAST[524], { hat: 'turban', hatColor: '#f4e8cc', apron: true }), ling: S.CAST[904], he: S.CAST[903] });
  const WHO = { 老周: S.OLD_ZHOU, 老人: S.CAST[903], 老何: S.CAST[903], 小满: S.CAST[524], 麻婶: A.LOOKS.ma, 书生: S.CAST[77], 阿岭: S.CAST[904], 松伯: A.LOOKS.song, 北叔: A.LOOKS.bei };
  const HER = '阿渔';
  const look = (v, who) => (who === HER ? S.her(v.s) : who === '阿舟' ? S.ZHOU : WHO[who]);
  const put = (g, v, who, dir, x, y, o) => person(g, (o && o.look) || look(v, who), dir, x, y, Object.assign({ hop: hop(v, who) }, o));
  /** 从 a 走到 b：{ x, walk 迈步用的时间，到了是 0 }。since 是几时动身的，speed 一秒几个像素。 */
  const go = (v, since, a, b, speed) => { const t = since == null ? 0 : (v.t - since) * (speed || 26), n = Math.abs(b - a), x = a + Math.sign(b - a) * Math.min(t, n); return { x, walk: since != null && t < n ? v.t : 0 }; };
  const since = (v, name) => (v.mem[name] == null ? -1 : v.t - v.mem[name]);

  /** 坐着的人，朝外，18 × 25。how：'' 醒着，nap 睡着了，quilt 裹着被子睡着，soup 捧着碗睡着。 */
  const seated = (who, how) => part('sit:' + JSON.stringify(who) + how, () => {
    const src = S.char(who).down[0], b = Px.brush(18, 26), cloth = who.pantsColor || PAL.pants[who.pants % PAL.pants.length], nap = how === '' ? 0 : 1;
    b.g.drawImage(src, 0, 14, 16, 6, 1, 14, 16, 6);
    b.r(3, 19, 12, 5, LINE).r(4, 19, 10, 3, cloth).r(4, 19, 10, 1, lit(cloth, 0.2)).r(8, 20, 2, 3, dim(cloth, 0.35)).r(4, 22, 4, 2, dim(cloth, 0.25)).r(10, 22, 4, 2, dim(cloth, 0.25)).r(4, 24, 4, 1, LINE).r(10, 24, 4, 1, LINE);
    b.g.drawImage(src, 0, 0, 16, 15, 1, nap, 16, 15);
    if (nap) { const skin = PAL.skin[who.skin % PAL.skin.length]; for (const x of [6, 11]) b.p(x, 11, skin).p(x, 12, LINE).p(x - 1, 12, LINE); }      // 闭上眼
    if (how === 'quilt') {
      b.r(1, 16, 16, 8, LINE).r(2, 15, 14, 9, '#5f86c0').r(2, 15, 14, 2, '#eaf0f8').r(3, 14, 12, 1, LINE).r(2, 17, 14, 1, '#86a8d8');
      for (const [x, y] of [[4, 19], [9, 20], [13, 18], [6, 22], [12, 22]]) b.p(x, y, '#ffd9e0').p(x + 1, y, '#f090a8');
    } else if (how === 'soup') b.r(5, 17, 8, 1, LINE).r(5, 18, 8, 3, '#6f9fc4').r(6, 17, 6, 1, '#fff2d0').r(6, 21, 6, 1, LINE).r(5, 18, 8, 1, '#fff8e8');
    return b.c;
  });
  const sit = (g, v, who, x, y, how) => g.drawImage(seated(look(v, who), how || ''), Math.round(x) - 9, Math.round(y) - 24 - hop(v, who));
  /** 睡着了，头顶上飘的 z。 */
  function snore(g, x, y, t) {
    for (let i = 0; i < 2; i++) {
      const k = wrap(t * 0.35 + i * 0.5, 1), px = Math.round(x + k * 7), py = Math.round(y - k * 13);
      g.globalAlpha = Math.min(1, k * 4) * (1 - k);
      g.fillStyle = '#f4ecff';
      g.fillRect(px, py, 4, 1); g.fillRect(px + 2, py + 1, 1, 1); g.fillRect(px + 1, py + 2, 1, 1); g.fillRect(px, py + 3, 4, 1);
    }
    g.globalAlpha = 1;
  }

  // ---------- 东西 ----------
  const bench = () => part('lore:bench', () => { const b = Px.brush(30, 10); b.r(0, 0, 30, 3, WOODL).r(0, 0, 30, 1, PALE).r(0, 3, 30, 1, WOODD).r(3, 4, 3, 6, WOOD).r(24, 4, 3, 6, WOOD).r(6, 6, 18, 1, WOODD); return out(b); });
  // 竹牌上的字：叁、贰、柒
  const GLYPH = {
    3: ['.....#.....', '...##..#...', '..#######..', '.....#.....', '.#########.', '....#.#....', '..##...##..', '##..###..##', '...........', '...#####...', '...........', '.#########.'],
    2: ['......#.#..', '..###.#..#.', '......#....', '##########.', '......#....', '.####.#....', '.#..#.#....', '.#..#.#....', '.####..#...', '..##...#..#', '.#..#...#.#', '#....#...##'],
    7: ['.#...#.....', '..#..#..##.', '...######..', '#..#.#.....', '.#...#...#.', '......####.', '..#..#.....', '.#########.', '....###....', '...#.#.#...', '.##..#..##.', '.....#.....'],
  };
  const plate = (n) => part('plate:' + n, () => {
    const b = Px.brush(17, 24);
    b.line(8, 0, 5, 3, '#c8353f').line(8, 0, 11, 3, '#c8353f').r(0, 3, 17, 21, '#d9b36a').r(0, 3, 17, 1, '#f4dc9a').r(0, 3, 1, 21, '#f0d088').r(16, 3, 1, 21, '#a8813f').r(0, 23, 17, 1, '#a8813f').r(7, 4, 3, 2, WOODD);
    GLYPH[n].forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') b.p(3 + x, 8 + y, '#5a2a20'); }));
    return out(b);
  });
  /** 立在地上的一根杆，挂着大牌子。 */
  const post = (g, n, x, y) => { g.fillStyle = WOODD; g.fillRect(x + 9, y + 24, 2, 14); g.fillStyle = WOODL; g.fillRect(x + 9, y + 24, 1, 14); g.drawImage(plate(n), x, y); };
  /** 挂在棚角上的小牌子，只看得出有字。 */
  const tag = (b, x, y) => b.r(x + 1, y, 3, 1, '#c8353f').r(x, y + 1, 5, 7, '#e0bd78').r(x, y + 1, 5, 1, '#f8e4ac').r(x + 1, y + 3, 3, 1, '#5a2a20').r(x + 2, y + 5, 1, 2, '#5a2a20').r(x + 1, y + 5, 3, 1, '#5a2a20');
  const jar = (old) => part('jar:' + (old ? 1 : 0), () => { const b = Px.brush(15, 17), c = old ? '#8a5a40' : '#7fa8b8'; T.jar(b, 7.5, 16, 6.4, c); b.r(3, 1, 9, 2, old ? '#c9b48a' : '#e8dcc0').r(2, 3, 11, 1, '#c8353f'); if (old) b.r(4, 9, 3, 1, dim(c, 0.3)).r(9, 11, 3, 1, dim(c, 0.3)); else b.r(3, 9, 9, 1, '#dff0f4'); return out(b); });
  /** 食盒；开着的看得见里头的虾。 */
  const lunch = (open) => part('lunch:' + (open ? 1 : 0), () => {
    const b = Px.brush(18, 20), y = open ? 12 : 9;
    if (!open) b.r(3, 1, 1, 9, WOODD).r(14, 1, 1, 9, WOODD).r(3, 1, 12, 2, WOODD).r(4, 1, 10, 1, WOODL).r(1, 7, 16, 2, '#e2604a');
    b.r(1, y, 16, 19 - y, '#c8433a').r(1, y, 16, 1, '#ee8a72').r(1, y + 4, 16, 1, '#8f2a28').r(8, y + 1, 2, 3, GOLD).r(1, 18, 16, 1, '#8f2a28');
    if (open) b.put(G.Icons.get('spicy_shrimp'), 1, 0).r(1, y + 2, 16, 2, '#c8433a').r(1, y + 2, 16, 1, '#ee8a72');
    return out(b);
  });
  const basket = (full) => part('basket:' + (full ? 1 : 0), () => {
    const b = Px.brush(19, 18);
    b.ell(9, 7, 8, 6.5, '#a8813f').ell(9, 7, 6.8, 5.4, '#0000').clear(3, 3, 13, 6);
    for (let x = -8; x <= 8; x++) { const h = Math.round(6.6 * Math.sqrt(1 - (x / 8.6) ** 2)); b.p(9 + x, 8 - h, '#c9a050'); }
    b.r(1, 8, 17, 9, '#d9b36a').r(2, 16, 15, 1, '#a8813f');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 17; x++) if ((x + (y >> 1) * 2) % 4 < 2) b.p(1 + x, 8 + y, y % 2 ? '#b8904a' : '#f0d088');
    b.r(1, 8, 17, 2, full ? '#7fd0e8' : '#8a6a34'); if (full) b.r(3, 8, 5, 1, '#e8fbff').r(11, 9, 4, 1, '#e8fbff');
    return out(b);
  });
  const greens = (n) => part('greens:' + n, () => { const b = Px.brush(26, 22); b.r(3, 14, 3, 8, WOOD).r(20, 14, 3, 8, WOOD).r(0, 8, 26, 7, '#d9b36a').r(0, 8, 26, 1, '#f4dc9a'); for (let x = 1; x < 26; x += 3) b.r(x, 10, 1, 4, '#a8813f'); for (let i = 0; i < n; i++) { const x = 3 + i * 5; b.ell(x + 2, 5, 3, 4, '#4f9a4a').ell(x + 1.4, 4, 2, 2.6, '#8fcf6a').r(x + 1, 7, 2, 2, '#f0f8e0'); } return out(b); });
  const hatLoose = () => part('hatLoose', () => { const b = Px.brush(15, 7); b.r(4, 0, 7, 3, PAL.thatch).r(3, 2, 9, 1, '#c8353f').r(0, 3, 15, 2, PAL.thatch).r(1, 5, 13, 1, dim(PAL.thatch, 0.3)); return out(b); });
  const quilt = () => part('quilt', () => { const b = Px.brush(17, 9); b.r(0, 0, 17, 9, '#5f86c0').r(0, 0, 17, 1, '#a8c4e8').r(0, 3, 17, 1, '#eaf0f8').r(0, 6, 17, 1, '#eaf0f8').r(0, 8, 17, 1, '#41639a'); for (const [x, y] of [[3, 1], [10, 4], [5, 7], [14, 1]]) b.p(x, y, '#ffd9e0').p(x + 1, y, '#f090a8'); return out(b); });
  const bowlDown = () => part('bowlDown', () => { const b = Px.brush(12, 7); b.r(4, 0, 4, 1, '#5b88ae').ell(5.5, 5, 5.6, 4.4, '#6f9fc4').ell(4, 3.6, 2, 1.4, '#a8cce4').r(0, 5, 12, 2, '#fff8e8'); return out(b); });
  /** 劈得长长短短的一垛柴；note 是压着张条子。 */
  const firewood = () => part('firewood', () => {
    const b = Px.brush(34, 24);
    [[0, 18, 26], [3, 14, 31], [1, 10, 20], [6, 6, 24], [9, 2, 13]].forEach(([x, y, w], i) => { b.r(x, y, w, 5, LINE).r(x + 1, y, w - 2, 4, i % 2 ? '#b98452' : '#a8703f').r(x + 1, y, w - 2, 1, PALE).r(x + w - 4, y, 3, 4, PALE).p(x + w - 3, y + 2, WOODD); });
    b.r(13, 0, 12, 10, LINE).r(14, 0, 10, 9, '#fff8e8').r(15, 2, 8, 1, '#8a6a5a').r(15, 4, 6, 1, '#8a6a5a').r(15, 6, 7, 1, '#8a6a5a');
    return b.c;
  });

  // ---------- 门口 ----------
  const SKY = {
    morn: ['#7fb0d8', '#a8cde0', '#dfdccf', '#ffd6a0', '#ffc488'],
    day: ['#5fb0dc', '#8fcbe6', '#c4e4ea', '#eef4dc'],
    dusk: ['#3a3f7c', '#6f5490', '#b86a86', '#ee9070', '#ffcf8a'],
    night: NIGHT,
  };
  const LAND = { autumn: ['#8f9a52', '#b98952', '#d0a56b'], snow: ['#dfe9f2', '#e9f0f6', '#ffffff'], spring: ['#79b253', '#b98952', '#d0a56b'], summer: ['#5fa14a', '#b98952', '#d0a56b'] };
  const season = (v) => G.Year.look(v.s) || 'autumn';
  /** 小馆门口的天、海、树和路。 */
  const yard = (g, W, H, v, when) => {
    const { gy } = lay(W, H), hz = gy - 20, at = season(v), [grass, soil, edge] = LAND[at], dark = when === 'night';
    g.drawImage(still(`yard:${when}:${at}`, W, H, (b) => {
      fade(b, 0, hz + 6, SKY[when]);
      if (dark) { stars(b, Math.round(hz * 0.8), 44); moon(b, Math.round(W * 0.84), Math.round(hz * 0.28), Math.round(G.clamp(W * 0.08, 7, 11))); }
      else if (when === 'day') for (const [x, y, r] of [[0.16, 0.24, 11], [0.28, 0.32, 8], [0.86, 0.2, 12]]) T.puff(b, W * x, hz * y, r, '#ffffff', '#d4e6ee');
      ridge(b, hz + 4, hz * 0.2, dark ? '#1d2856' : when === 'day' ? '#8fb6c0' : '#a890a8', 2.2, gy);
      ridge(b, hz + 6, hz * 0.1, dark ? '#162049' : when === 'day' ? '#6f9f9a' : '#8a7894', 5.4, gy);
      for (let i = 0, x = -6; x < W + 16; x += 22, i++) treeAt(b, i % 3 === 0 ? 2 : i % 2, at, x, gy - 7 - (i % 2) * 4);
      const tone = dark ? 0.28 : 0;
      bank(b, 0, W, gy - 8, H, dim(grass, tone));
      b.r(0, gy - 1, W, 15, dim(soil, tone)).r(0, gy - 2, W, 1, dim(edge, tone)).r(0, gy + 14, W, 1, dim(soil, tone + 0.25));
      for (let i = 0; i < W / 4; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy + 1 + Math.floor(G.hash2(i, 78) * 12), dim(soil, tone + 0.16));
      return b.c;
    }), 0, 0);
  };
  /** 摆上小馆的门面，返回它的灯。冬天顶上有雪。 */
  function front(g, v, lv, x, y) {
    const src = shop(lv), white = season(v) === 'snow', c = white ? part('shopSnow:' + lv, () => O.kit.snowed(src, 2)) : src;
    const left = Math.round(x - src.width / 2), top = Math.round(y - src.height);
    g.drawImage(c, left - ((c.width - src.width) >> 1), top - (c.height - src.height));
    return src.lights.map((l) => ({ x: left + l.x, y: top + l.y, r: l.r }));
  }
  /** 下雪、下雨。 */
  function snowfall(g, W, H, t, n) {
    g.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) { const q = G.hash2(i, 5); g.globalAlpha = 0.5 + 0.5 * q; g.fillRect(Math.round(wrap(G.hash2(i, 9) * W + Math.sin(t * 0.8 + i) * 6 - t * 4 * q, W)), Math.round(wrap(G.hash2(i, 13) * H + t * (10 + 14 * q), H)), q > 0.7 ? 2 : 1, q > 0.7 ? 2 : 1); }
    g.globalAlpha = 1;
  }
  function rain(g, W, H, t, a) {
    if (a <= 0) return;
    g.fillStyle = `rgba(20,26,58,${0.55 * a})`; g.fillRect(0, 0, W, H);
    g.fillStyle = `rgba(190,212,245,${0.6 * a})`;
    for (let i = 0; i < W * 0.9; i++) { const x = wrap(G.hash2(i, 3) * (W + 30) - t * 60, W + 30) - 10, y = wrap(G.hash2(i, 7) * H + t * 240, H + 12) - 12; for (let k = 0; k < 6; k++) g.fillRect(Math.round(x - k * 0.4), Math.round(y + k), 1, 1); }
  }
  const camelAt = (g, x, y, pose, t, o) => {
    const q = o || {}, c = T.camel(pose, Math.floor(t * (q.chew ? 5 : 1.6)) % 4 === 0 ? 1 : 0), n = q.right ? Px.flipX(c) : c;
    g.fillStyle = PAL.shadow; g.fillRect(Math.round(x) + 5, Math.round(y) - 1, 34, 2);
    g.drawImage(n, Math.round(x), Math.round(y) - n.height + 1 - (q.up || 0));
  };
  const WHEN = { camel1: 'morn', camel3: 'night' };
  /** 门口那片天上的月亮，别让夜色把它也压暗了。 */
  const moonlight = (W, H) => { const hz = lay(W, H).gy - 20; return { x: Math.round(W * 0.84), y: Math.round(hz * 0.28), r: G.clamp(W * 0.1, 11, 17), cool: true }; };

  // ---------- 海湾 ----------
  const beach = (g, W, H, when) => {
    const { gy } = lay(W, H), hz = gy - 34, cols = { day: ['#5fc0d4', '#7fd4dc', '#a8e6e0'], dusk: ['#f0a07a', '#a8789a', '#5a6a9a'], night: ['#33457e', '#22326a', '#1b2a5c'] }[when], sand = when === 'night' ? '#6f6488' : when === 'dusk' ? '#d8a27a' : '#ecd29a';
    g.drawImage(still('beach:' + when, W, H, (b) => {
      fade(b, 0, hz + 1, SKY[when]);
      if (when === 'night') { stars(b, Math.round(hz * 0.9), 40); moon(b, Math.round(W * 0.86), Math.round(hz * 0.3), Math.round(G.clamp(W * 0.07, 6, 10))); }
      if (when === 'day') for (const [x, y, r] of [[0.14, 0.4, 12], [0.26, 0.5, 8], [0.8, 0.34, 13]]) T.puff(b, W * x, hz * y, r, '#ffffff', '#d4e6ee');
      if (when === 'dusk') b.ell(W * 0.72, hz - 1, 9, 9, '#ffe9a8').ell(W * 0.72, hz - 1, 7, 7, '#fff6d0').r(0, hz + 1, W, 12, cols[0]);
      fade(b, hz + 1, gy - 6, cols);
      for (let x = 0; x < W; x++) { const y = gy - 9 + Math.round(2 * Math.sin(x * 0.07) + Math.sin(x * 0.19)); b.r(x, y - 2, 1, 2, when === 'night' ? '#8fa4d8' : '#f4fbf4').r(x, y, 1, H - y, sand).r(x, y, 1, 3, dim(sand, 0.12)); }
      for (let i = 0; i < W * 0.7; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 2 + Math.floor(G.hash2(i, 78) * (H - gy)), i % 3 ? dim(sand, 0.1) : lit(sand, 0.3));
      return b.c;
    }), 0, 0);
    return { gy, hz };
  };
  const ROOF = [['#d8503e', '#fff3dc'], ['#3f9f9a', '#fff3dc'], ['#e8a83a', '#fff3dc'], ['#4f86b8', '#fff3dc'], ['#b56ab0', '#ffe3ec']];
  /** 一间小棚子，角上挂着牌子；empty 是空着没挂的。 */
  const booth = (i, empty) => part(`lore:booth:${i}:${empty ? 1 : 0}`, () => {
    const b = Px.brush(36, 40), [a, c] = ROOF[i % ROOF.length];
    b.r(3, 12, 30, 17, empty ? '#a8907a' : '#6a4650');
    if (!empty) b.put(S.char(S.plain(i * 13 + 7)).down[0], 10, 10);
    for (const x of [1, 32]) b.r(x, 9, 3, 30, WOOD).r(x, 9, 1, 30, WOODL);
    T.awning(b, 0, 2, 36, 9, a, c);
    b.r(1, 27, 34, 12, WOOD).r(1, 27, 34, 2, PALE).r(1, 37, 34, 2, WOODD); for (let x = 7; x < 34; x += 7) b.r(x, 30, 1, 7, WOODD);
    if (!empty) { for (let k = 0; k < 4; k++) b.ell(7 + k * 7, 26, 3, 2.4, [['#e2634a', '#f0a43c', '#7fc04f'], ['#8fb4c8', '#dfe8ee', '#e8907a'], ['#8a5a3a', '#d7a468', '#f2c84a']][i % 3][k % 3]); tag(b, 27, 14); }
    return out(b);
  });
  /** 一面锣，敲着的时候晃。 */
  function gong(g, x, y, ring, t) {
    const sway = ring > 0 ? Math.round(Math.sin(t * 22) * 2 * ring) : 0;
    g.drawImage(part('gongFrame', () => { const b = Px.brush(26, 34); b.r(1, 2, 3, 32, '#b8402e').r(1, 2, 1, 32, '#e06a4a').r(22, 2, 3, 32, '#b8402e').r(22, 2, 1, 32, '#e06a4a').r(0, 0, 26, 3, '#8a2a24').r(0, 0, 26, 1, '#e06a4a'); return out(b); }), x - 14, y - 35);
    g.drawImage(part('gongDisc', () => { const b = Px.brush(17, 21); b.r(4, 0, 1, 5, WOODD).r(12, 0, 1, 5, WOODD).ell(8.5, 12, 8, 8, '#c8902e').ell(8.5, 12, 6.8, 6.8, '#f0c04a').ell(8.5, 12, 3, 3, '#ffe49a').ell(7, 9.6, 2, 1.4, '#fff6c8'); return out(b); }), x - 10 + sway, y - 32);
    if (ring > 0) for (let i = 0; i < 3; i++) { const r = 12 + i * 5 + (1 - ring) * 8; g.fillStyle = `rgba(255,236,170,${0.8 * ring})`; for (const a of [-0.5, 0, 0.5]) for (const d of [-1, 1]) g.fillRect(Math.round(x - 1 + d * Math.cos(a) * r), Math.round(y - 20 + Math.sin(a) * r), 2, 1); }
  }
  const bamboo = () => part('bamboo', () => { const b = Px.brush(30, 22); b.put(basket(false), 0, 3).put(basket(false), 13, 3); b.ell(15, 5, 7, 4.6, '#c9a050').ell(15, 4, 6, 3, '#f0d088'); for (let i = 0; i < 6; i++) b.r(10 + i * 2, 2, 1, 5, '#b8904a'); return b.c; });
  const salt = () => part('salt', () => { const b = Px.brush(30, 20); for (const [x, c] of [[1, '#c9a27a'], [16, '#d8b58a']]) b.ell(x + 6, 13, 6.4, 6, c).ell(x + 4.4, 11, 2.4, 3, lit(c, 0.35)).r(x + 2, 6, 9, 2, dim(c, 0.22)).ell(x + 6.5, 5.4, 4, 3, '#ffffff').p(x + 5, 4, '#c8dcec').p(x + 8, 5, '#c8dcec'); return out(b); });

  // ---------- 灯 ----------
  const LAMPS = 49;
  /** 四十九盏灯挂在哪儿：按画面多宽排成几串，一串垂下来一点。 */
  function strung(W, top, low) {
    const cols = G.clamp(Math.floor((W - 6) / 13), 7, 17), rows = Math.ceil(LAMPS / cols), list = [];
    for (let i = 0; i < LAMPS; i++) {
      const r = Math.floor(i / cols), n = r === rows - 1 ? LAMPS - r * cols : cols, k = (i % cols + 0.5) / n;
      list.push({ x: 3 + k * (W - 6), y: top + (r + 0.3) * ((low - top) / rows) + Math.sin(k * Math.PI) * 5, r });
    }
    return { list, cols, rows };
  }
  const small = (on) => part('small:' + (on ? 1 : 0), () => { const b = Px.brush(7, 9), c = on ? '#f0553a' : '#6a4048'; b.r(2, 0, 3, 1, on ? '#c9943a' : '#5a4a48').ell(3.5, 4, 3.4, 3.2, c).r(2, 2, 2, 4, on ? '#ffd27a' : '#855058').r(2, 7, 3, 1, on ? '#c9943a' : '#5a4a48').p(3, 8, on ? GOLD : '#5a4a48'); return b.c; });
  /** 一盏一盏亮起来；since 是从哪一秒开始亮，不到时候是负的。返回亮着的那些灯。 */
  function garland(g, W, top, low, t, begun, seconds) {
    const { list } = strung(W, top, low), lights = [];
    for (let r = 0; r <= list[LAMPS - 1].r; r++) {                          // 拴灯的绳子
      const row = list.filter((q) => q.r === r);
      g.fillStyle = '#3a2f4a';
      for (let x = 0; x < W; x++) g.fillRect(x, Math.round(row[0].y - Math.sin(((row[0].x - 3) / (W - 6)) * Math.PI) * 5 + Math.sin((x / W) * Math.PI) * 5) - 1, 1, 1);
    }
    list.forEach((q, i) => {
      const at = (Math.abs(q.x - W / 2) / W) * 0.55 + (q.r / 8) * 0.5, on = begun >= 0 && begun > at * seconds * 1.1;
      const y = q.y + Math.sin(t * 1.3 + i * 0.9) * 0.7;
      g.drawImage(small(on), Math.round(q.x) - 3, Math.round(y));
      if (on) lights.push({ x: q.x, y: y + 4, r: 17, a: 0.2 });
    });
    return lights;
  }

  // ---------- 每一幅 ----------
  const PICS = {
    /** 店里：一张桌子，两个人；客人走到门口，抬头看那盏灯。 */
    counter(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, dx = Math.min(W - 14, cx + 54), tx = Math.min(cx, dx - 44), kid = v.id === 'jar1', who = kid ? '阿岭' : v.id === 'tags2' ? '老周' : '老人', wy = Math.round(gy * 0.3), ww = 40;
      g.drawImage(still('counter', W, H, (b) => {
        b.r(0, 0, W, gy, '#c8935f');
        for (let x = 0; x < W; x += 9) b.r(x, 0, 1, gy, '#a8744a').r(x + 1, 0, 1, gy, '#dcae78');
        b.r(0, gy - 22, W, 2, '#8a5a36').r(0, gy - 20, W, 20, '#a8744a');
        for (let x = 4; x < W; x += 13) b.r(x, gy - 18, 9, 15, '#b98658').r(x, gy - 18, 9, 1, '#dcae78');
        b.r(0, gy, W, H - gy, '#9a6a42'); for (let y = gy + 6; y < H; y += 9) b.r(0, y, W, 1, '#7f5234');
        b.r(0, 0, W, 5, '#6a4028').r(0, 5, W, 1, '#8a5a36');
        const view = (w, h) => { const q = Px.brush(w, h), s = Math.round(h * 0.5); fade(q, 0, s, SKY.day); fade(q, s, h, ['#4fb0cc', '#7fd4dc']); T.puff(q, w * 0.3, s * 0.45, 6, '#ffffff', '#d4e6ee'); return q; };
        const x0 = tx - (ww >> 1);                                          // 窗外是海
        b.r(x0 - 3, wy - 3, ww + 6, 32, '#5a3520').r(x0 - 2, wy - 2, ww + 4, 30, WOODL).put(view(ww, 26).c, x0, wy).r(tx, wy, 1, 26, '#5a3520').r(x0, wy + 13, ww, 1, '#5a3520').r(x0 - 5, wy + 28, ww + 10, 3, '#5a3520').r(x0 - 5, wy + 28, ww + 10, 1, WOODL);
        const out0 = view(24, 46); out0.r(0, 34, 24, 12, '#ecd29a').r(0, 33, 24, 1, '#f4fbf4');      // 敞开的门
        b.r(dx - 15, gy - 50, 30, 51, '#5a3520').r(dx - 14, gy - 49, 28, 50, WOODL).put(out0.c, dx - 12, gy - 46).r(dx - 12, gy - 46, 24, 1, '#5a3520');
        return b.c;
      }), 0, 0);
      const sway = Math.round(Math.sin(t * 1.6)), lamp = part('biglamp', () => Px.scale(X.lamp(), 2));
      g.fillStyle = '#5a3520'; g.fillRect(dx + sway, gy - 46, 1, 3);
      g.drawImage(lamp, dx - 9 + sway, gy - 45);
      put(g, v, HER, 'right', tx - 27, gy + 8);
      const walk = go(v, m.leave, tx + 27, dx, 24), away = m.leave != null, gone = away && !walk.walk;
      if (!away || kid) g.drawImage(part('stool', () => { const b = Px.brush(12, 10); b.r(0, 0, 12, 3, WOODL).r(0, 0, 12, 1, PALE).r(2, 3, 2, 7, WOOD).r(8, 3, 2, 7, WOOD); return out(b); }), Math.round(tx + 21), gy + 1);
      const tb = part('board', () => { const b = Px.brush(40, 26); b.r(0, 6, 38, 4, WOODL).r(0, 6, 38, 1, PALE).r(0, 10, 38, 2, WOODD).r(3, 12, 4, 13, WOOD).r(31, 12, 4, 13, WOOD).r(6, 12, 1, 13, WOODD).r(34, 12, 1, 13, WOODD).r(7, 16, 24, 2, WOOD); return out(b); });
      g.drawImage(tb, tx - 20, gy - 10);
      if (!kid) g.drawImage(part('emptyBowl', () => { const b = Px.brush(16, 9); b.ell(7.5, 2.4, 7, 2.2, '#fff8e8').ell(7.5, 2.6, 5.6, 1.4, '#d8cdb8').r(1, 3, 13, 2, '#6f9fc4').ell(7.5, 5, 6, 3, '#6f9fc4').line(9, 0, 15, 3, WOODD); return out(b); }), tx - 16, gy - 11);
      if (m.token != null) g.drawImage(plate(3), tx + 1, gy - 28 - Math.round(4 * Math.max(0, 1 - since(v, 'token') * 5)));
      const has = kid && m.jar != null, old = v.s.side.pick.pot === 1;
      if (has && !away) g.drawImage(jar(old), tx - 2, gy - 21 - Math.round(4 * Math.max(0, 1 - since(v, 'jar') * 5)));
      if (has && gone) g.drawImage(jar(old), Math.round(walk.x) - 1, gy - 11);
      put(g, v, who, gone ? 'up' : away ? 'right' : 'left', walk.x, gy + 8, { walk: walk.walk });
      if (has && away && !gone) g.drawImage(jar(old), Math.round(walk.x) + 1, gy - 13);
      night(g, W, H, 0.1, [{ x: dx, y: gy - 30, r: 40, a: 0.16 }, { x: tx, y: wy + 13, r: 60, cool: true }]);
    },

    /** 小馆门口，骆驼沙枣。 */
    camel(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, id = v.id, cx = W >> 1, when = WHEN[id] || (v.s.clock >= 18 ? 'night' : 'day'), lv = v.s.buildings.restaurant;
      yard(g, W, H, v, when);
      const lights = front(g, v, lv, cx - 24, gy - 1);
      const kx = cx + 3, pace = (W - cx + 60) / 2.6, off = go(v, m.go, 0, W, pace).x, tail = go(v, m.pole, 0, W, pace * 0.42).x;
      if (id === 'camel1') {
        const down = m.down != null;
        g.drawImage(greens(4 - (m.bite != null ? 1 : 0) - (m.more != null ? 1 : 0) + (m.half != null ? 1 : 0)), cx - 12, gy - 13);
        put(g, v, HER, 'right', cx - 24, gy + 9);
        if (m.zhou != null) put(g, v, '老周', 'right', go(v, m.zhou, -12, cx - 39, 60).x, gy + 7);
        camelAt(g, kx, gy + 9, down ? 0 : 1, t, { chew: !down });
        if (!down && Math.floor(t * 3) % 3) { g.fillStyle = '#6fbf55'; g.fillRect(kx - 1, gy - 19, 4, 2); g.fillStyle = '#f0f8e0'; g.fillRect(kx + 2, gy - 20, 2, 1); }      // 嘴里叼着一棵
      } else if (id === 'camel2') {
        const eaten = m.eat != null, sat = m.sit != null, mx = cx + 1;
        put(g, v, HER, 'right', cx - 24, gy + 9);
        if (sat) { g.drawImage(bench(), cx - 16, gy + 1); sit(g, v, '小满', cx - 1, gy + 10); camelAt(g, kx + 5, gy + 10, 0, t, { chew: true }); }
        else { put(g, v, '小满', 'left', mx, gy + 9, { look: eaten ? BARE : null }); camelAt(g, kx + (m.near != null ? 0 : 7), gy + 10, 1, t, { chew: eaten }); }
        if (eaten && !sat) g.drawImage(hatLoose(), kx - 7, gy - 22 + (Math.floor(t * 5) % 2));
      } else if (id === 'camel6') {
        put(g, v, HER, 'right', cx - 24, gy + 9);
        const moved = m.go != null, after = m.pole != null;
        camelAt(g, kx + 5 + tail, gy + 10, after || (moved && since(v, 'go') > 0.7) ? 1 : 0, t, { right: moved && since(v, 'go') > 0.7, up: after ? Math.floor(t * 6) % 2 : 0 });
        put(g, v, '小满', moved ? 'right' : 'left', cx - 1 + off, gy + 9, { walk: moved ? t : 0 });
        if (!moved) g.drawImage(part('riceBowl', () => { const b = Px.brush(9, 6); b.r(0, 0, 9, 2, '#fff8e8').r(0, 2, 9, 2, '#6f9fc4').r(2, 4, 5, 2, '#5b88ae'); return out(b); }), cx - 12, gy - 8 + (Math.floor(t * 3) % 3 === 0 && m.eat != null ? -2 : 0));
        if (after) { const px = kx + 44 + tail; g.fillStyle = WOODD; g.fillRect(px - 9, gy - 18, 22, 2); for (const k of [-10, 9]) g.drawImage(basket(false), px + k, gy - 17); }
      } else {                                                              // camel3 夜里说心事，camel4 催他动身
        g.drawImage(bench(), cx - 16, gy + 1);
        put(g, v, HER, 'right', cx - 24, gy + 9);
        const push = m.nudge != null && since(v, 'nudge') < 0.5 ? 2 : 0;
        camelAt(g, kx + 5 - push, gy + 10, 0, t);
        sit(g, v, '小满', cx - 1 - push, gy + 10);
        const wet = m.rain == null ? 0 : m.clear == null ? ease(since(v, 'rain') / 0.6) : 1 - ease(since(v, 'clear') / 0.8);
        rain(g, W, H, t, wet);
      }
      if (season(v) === 'snow') snowfall(g, W, H, t, Math.round(W * 0.3));
      if (when === 'night') night(g, W, H, 0.4, lights.concat([{ x: cx + 10, y: gy - 6, r: 44, a: 0.16 }, moonlight(W, H)]));
      else night(g, W, H, when === 'morn' ? 0.12 : 0.03, lights.map((l) => Object.assign({}, l, { r: l.r * 0.6, a: 0.12 })));
    },

    /** 夜里，书生坐在门口的长凳上。 */
    bench(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, lv = v.s.buildings.restaurant, bx = cx + 16, warm = v.s.side.pick.warm, asleep = m.warm != null;
      yard(g, W, H, v, 'night');
      const lights = front(g, v, lv, cx - 26, gy - 1);
      lights.push(pole(g, cx + 37, gy + 6, 46));
      g.drawImage(bench(), bx - 16, gy + 1);
      sit(g, v, '书生', bx + 3, gy + 10, asleep ? (warm === 1 ? 'soup' : 'quilt') : '');
      if (asleep) snore(g, bx + 10, gy - 14, t);
      put(g, v, HER, 'right', asleep ? bx - 24 : bx - 21, gy + 10);
      if (warm === 1 && asleep) { g.fillStyle = 'rgba(255,250,232,0.6)'; for (let i = 0; i < 3; i++) { const k = wrap(t * 0.5 + i / 3, 1); g.fillRect(Math.round(bx + 1 + i * 2), Math.round(gy - 9 - k * 9), 1, 2); } }
      if (season(v) === 'snow') snowfall(g, W, H, t, Math.round(W * 0.35));
      night(g, W, H, 0.44, lights.concat([{ x: bx + 2, y: gy - 4, r: 34, a: 0.12 }, moonlight(W, H)]));
    },

    /** 第二天一早：空凳子，一垛柴。 */
    morning(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, tight = W < 130, bx = cx + (tight ? -8 : 14), up = m.up != null;
      yard(g, W, H, v, 'morn');
      const lights = front(g, v, v.s.buildings.restaurant, cx - 26, gy - 1);
      g.drawImage(bench(), bx - 16, gy + 1);
      const soup = v.s.side.pick.warm === 1, c = soup ? bowlDown() : quilt();
      g.drawImage(c, bx - 1 - (c.width >> 1), gy + 3 - c.height);
      if (m.wood != null) { const f = firewood(); g.drawImage(f, bx + 19, gy + 11 - f.height); }
      put(g, v, HER, up ? 'up' : 'right', bx - 25, gy + 10);
      if (season(v) === 'snow') snowfall(g, W, H, t, Math.round(W * 0.2));
      mist(g, W, gy - 22, t, '#fff0d8', 0.3);
      night(g, W, H, 0.1, lights.map((l) => Object.assign({}, l, { r: l.r * 0.6, a: 0.12 })));
    },

    /** 逢三的海湾。 */
    bay(g, W, H, v) {
      const { gy, hz } = beach(g, W, H, 'day'), t = v.t, m = v.mem, cx = W >> 1, last = v.id === 'jar4';
      glints(g, W, hz + 2, gy - 12, t, '#f0fdff', 18);
      const n = Math.max(3, Math.ceil(W / 40)), full = ease(t / 2), ring = Math.max(0, 1 - Math.min(since(v, 'gong') < 0 ? 9 : since(v, 'gong'), 9) / 1.6);
      for (let i = 0; i < n; i++) g.drawImage(booth(i), Math.round((i + 0.5) * (W / n)) - 19, gy - 43);
      const crowd = Math.round(Math.max(4, W / 22) * full);
      for (let i = 0; i < crowd; i++) { const x = (i + 0.4 + G.hash2(i, 3) * 0.5) * (W / Math.max(4, W / 22)), side = i % 3; person(g, S.plain(i * 17 + 30), ['down', 'left', 'right'][side], x, gy - 1 + (i % 2) * 2, { hop: Math.floor(t * 2 + i) % 7 === 0 ? 1 : 0 }); }
      gong(g, Math.max(14, cx - 78), gy + 6, ring, t);
      const spot = (x) => { g.fillStyle = '#c8a466'; g.fillRect(x - 16, gy + 11, 34, 2); };
      if (last) {
        const step = m.half == null ? 0 : Math.round(Math.sin(Math.min(1, since(v, 'half') / 1.8) * Math.PI) * 6);
        spot(cx - 14); spot(cx + 22);
        post(g, 2, cx - 46, gy - 27); post(g, 3, Math.min(W - 20, cx + 33), gy - 27);
        g.drawImage(salt(), cx - 42, gy - 5); g.drawImage(bamboo(), cx + 27, gy - 6);
        const gaze = m.sea != null && m.zhou == null, face = (d) => (gaze ? 'up' : m.he != null && !m.gong ? d : 'down');
        put(g, v, '北叔', face('right'), cx - 12 + step, gy + 11);
        put(g, v, '老何', face('left'), cx + 14, gy + 11);
        if (m.zhou != null) put(g, v, '老周', 'left', go(v, m.zhou, W + 10, cx + 36, 60).x, gy + 22);
      } else {
        spot(cx + 10);
        const home = m.back != null, hx = go(v, m.back, cx + 6, cx + 12, 14).x;
        if (home) { post(g, 3, Math.min(W - 20, cx + 28), gy - 27); g.drawImage(bamboo(), cx + 21, gy - 5); }
        put(g, v, HER, 'right', cx - 24, gy + 11);
        put(g, v, '老何', home ? 'down' : 'left', hx, gy + 11);
        if (m.basket != null) g.drawImage(basket(m.full != null), cx - 19, gy - 6);
        if (m.full != null) { g.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) if (Math.floor(t * 3 + i) % 3 === 0) g.fillRect(cx - 15 + i * 5, gy - 2 - i % 2, 1, 1); }
        if (m.zhou != null) put(g, v, '老周', 'left', go(v, m.zhou, W + 10, cx + 30, 60).x, gy + 22);
        if (m.empty != null) { g.fillStyle = '#c8a466'; g.fillRect(cx - 50, gy + 11, 18, 2); g.fillStyle = WOODD; g.fillRect(cx - 47, gy - 14, 2, 26); g.fillRect(cx - 47, gy - 14, 8, 1); }      // 空着的位子，一根光杆
      }
    },

    /** 天黑以后，四十九盏灯。 */
    lamps(g, W, H, v) {
      const { gy, hz } = beach(g, W, H, 'night'), t = v.t, m = v.mem, cx = W >> 1, begun = m.bright != null ? 99 : since(v, 'lit');
      shine(g, Math.round(W * 0.86), hz + 2, gy - 12, 6, t, '#cfd0c4');
      glints(g, W, hz + 2, gy - 12, t, '#7f97d8', 16);
      const lights = garland(g, W, 4, Math.max(40, gy - 26), t, begun, 4.4);
      if (lights.length) for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(255,190,100,${0.3 + 0.2 * Math.sin(t * 2 + i)})`; g.fillRect(Math.round(G.hash2(i, 4) * W), hz + 4 + Math.round(G.hash2(i, 6) * (gy - hz - 18)), 5, 1); }
      for (const x of [cx + 2, cx + 14]) g.drawImage(part('chest', () => { const b = Px.brush(15, 12); b.r(0, 0, 15, 12, '#8a5630').r(0, 0, 15, 2, '#b98452').r(0, 5, 15, 1, WOODD).r(6, 4, 3, 3, GOLD).r(0, 11, 15, 1, WOODD); return out(b); }), x - 8, gy - 2);
      if (begun < 0) { for (let i = 0; i < 4; i++) g.drawImage(small(false), cx - 3 + i * 5, gy - 8); }
      const up = begun >= 0 && begun < 99 && !v.who;
      put(g, v, HER, up ? 'up' : 'right', cx - 17, gy + 9);
      put(g, v, '老周', up ? 'up' : 'left', cx + 31, gy + 9);
      if (m.plate != null) g.drawImage(plate(7), cx - 2, gy - 23);
      held(g, cx - 27, gy - 5);
      lights.push({ x: cx - 27, y: gy, r: 36 }, { x: cx + 28, y: gy - 6, r: 22, a: 0.1 }, { x: W * 0.86, y: hz * 0.3, r: 18, cool: true });
      night(g, W, H, 0.46, lights);
    },

    /** 那一年：人都在跑，她站着不动，把灯举高。 */
    then(g, W, H, v) {
      const { gy } = beach(g, W, H, 'night'), t = v.t, cx = W >> 1, m = v.mem, lampX = cx, lampY = gy - 34, MOTHER = { skin: 0, hair: 1, style: 'bun', shirtColor: '#7f9fc4', pantsColor: '#c8d4e4', cut: 'dress', apron: true };
      for (let i = 0; i < Math.ceil(W / 40); i++) g.drawImage(booth(i), Math.round((i + 0.5) * (W / Math.ceil(W / 40))) - 19, gy - 41);
      for (let i = 0; i < Math.ceil(W / 14); i++) {                          // 来来回回跑着找的人
        const way = i % 2 ? 1 : -1, x = wrap(G.hash2(i, 8) * (W + 40) + way * t * (20 + 14 * G.hash2(i, 2)), W + 40) - 20;
        if (Math.abs(x - cx) > 13) person(g, S.plain(i * 11 + 3), way > 0 ? 'right' : 'left', x, gy - 2 + (i % 3) * 5, { walk: t + i });
      }
      person(g, MOTHER, 'down', cx, gy + 8);
      g.fillStyle = WOODD; g.fillRect(cx + 6, lampY - 1, 1, 34); g.fillStyle = '#c9b45a'; g.fillRect(cx + 7, lampY - 1, 1, 34);
      g.drawImage(part('biglamp', () => Px.scale(X.lamp(), 2)), lampX - 2, lampY - 3 + Math.round(Math.sin(t * 1.5)));
      if (m.boy != null) { const far = Math.max(-10, cx - 78), b = go(v, m.boy, far, cx - 13, (cx - 13 - far) / 2.4); person(g, CHILD, 'right', b.x, gy + 10, { walk: b.walk }); }
      g.fillStyle = 'rgba(122,92,58,0.3)'; g.fillRect(0, 0, W, H);
      night(g, W, H, 0.5, [{ x: lampX + 7, y: lampY + 10, r: Math.max(58, gy * 0.72), a: 0.3 }, { x: W * 0.86, y: (gy - 34) * 0.3, r: 17, cool: true }]);
    },

    /** 月牙镇，麻婶的灶台。 */
    stove(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, back = v.id === 'camel7', ox = cx - (back ? 26 : 20);
      g.drawImage(still('stove', W, H, (b) => {
        const cols = ['#f2c97e', '#e9ba6c', '#c98d52', '#ffe7b0'];
        fade(b, 0, gy - 18, ['#79c3dc', '#a9dbe0', '#dfeccf', '#fbe3b0']);
        b.ell(W * 0.84, gy * 0.16, 8, 8, '#fff3c4').ell(W * 0.84, gy * 0.16, 6, 6, '#fffbe6');
        for (let i = 0; i < Math.ceil(W / 60) + 1; i++) T.dune(b, i * 62 - 6, gy - 8, 56, 22 + (i % 3) * 7, 0.6, cols);
        b.r(0, gy - 10, W, H - gy + 10, '#eecb84').r(0, gy - 10, W, 1, '#ffeab8');
        for (let i = 0; i < W * 0.6; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 6 + Math.floor(G.hash2(i, 78) * (H - gy)), i % 3 ? '#e0b96e' : '#ffeab8');
        if (W > 130) { b.put(T.adobe(0), -14, gy - 78).put(T.palm(0), W - 46, gy - 58); if (W > 200) b.put(T.adobe(1), W - 104, gy - 78); }
        else b.put(T.palm(1), W - 30, gy - 60);
        return b.c;
      }), 0, 0);
      const c = T.oven(Math.floor(t * 5) % 2), left = ox, top = gy + 6 - c.height, h = hop(v, '麻婶');
      g.drawImage(c, left, top);
      if (h) { const q = S.char(A.LOOKS.ma).down[0]; g.fillStyle = '#7a4a44'; g.fillRect(left + 35, top + 21, 16, 2); g.drawImage(q, 0, 0, 16, 21, left + 35, top + 21 - h, 16, 21); }
      if (m.turn != null && since(v, 'turn') < 60 && !m.pot) { g.fillStyle = '#7a4a44'; g.fillRect(left + 35, top + 19, 16, 23); g.drawImage(S.char(A.LOOKS.ma).up[0], 0, 0, 16, 21, left + 35, top + 21, 16, 21); }      // 背过身去添柴
      if (back) {
        put(g, v, HER, 'right', left - 8, gy + 12);
        put(g, v, '小满', v.who === '麻婶' ? 'right' : 'left', left + 14, gy + 13, { look: A.LOOKS.man });
        g.drawImage(part('chop', () => { const b = Px.brush(14, 8); b.r(0, 4, 14, 3, PALE).r(0, 6, 14, 1, WOODD).r(2, 1, 5, 3, '#d8604a').r(3, 1, 1, 3, '#f0a08a').r(9, 0, 1, 4, '#cfd8e4').r(10, 0, 3, 1, WOODD); return out(b); }), left + 21, gy - 8);
        camelAt(g, W < 130 ? W - 45 : left + c.width - 7, gy + (W < 130 ? 28 : 13), m.snort != null ? 0 : 1, t, { chew: m.eat != null });
      } else {
        put(g, v, HER, 'right', left - 9, gy + 12);
        const at = go(v, m.box, left - 1, left + 50, 60).x;
        if (m.box != null) g.drawImage(lunch(m.open != null && m.gone == null), Math.round(at), gy - 30);
        else g.drawImage(lunch(false), left - 3, gy - 10);
      }
    },

    /** 傍晚的海边，阿岭和他的罐子。 */
    shore(g, W, H, v) {
      const { gy, hz } = beach(g, W, H, 'dusk'), t = v.t, m = v.mem, cx = W >> 1, old = v.s.side.pick.pot === 1;
      shine(g, Math.round(W * 0.72), hz + 2, gy - 12, 8, t, '#ffeab0');
      glints(g, W, hz + 2, gy - 12, t, '#ffe0c0', 22);
      for (let i = 0; i < 3; i++) { const k = wrap(t * 0.16 + i / 3, 1), y = Math.round(gy - 15 + k * 7); g.fillStyle = `rgba(255,246,232,${0.8 * Math.sin(k * Math.PI)})`; for (let x = 0; x < W; x += 9) g.fillRect(x + Math.round(Math.sin(x * 0.3 + i) * 3), y + Math.round(Math.sin(x * 0.09 + i * 2)), 7, 1); }
      for (const [x, y, c] of [[0.12, 8, '#ffb0a0'], [0.9, 12, '#fff0e0'], [0.34, 16, '#ffd0a0']]) { g.fillStyle = c; g.fillRect(Math.round(W * x), gy + y, 3, 2); }      // 贝壳
      const talk = m.talk != null, tip = !talk && Math.floor(t * 0.7) % 2;
      put(g, v, HER, 'right', cx - 21, gy + 10);
      put(g, v, '阿岭', talk ? 'left' : 'down', cx + 12, gy + 6);
      g.drawImage(jar(old), cx + (talk ? -3 : 4), gy - 14);
      if (tip) { g.fillStyle = '#a8e6f0'; for (let k = 0; k < 6; k++) g.fillRect(cx + 19 + (k >> 1), gy - 6 + k * 2, 1, 2); }
      const snowy = m.home == null ? 0 : m.near == null ? ease(since(v, 'home') / 0.9) : 1 - ease(since(v, 'near') / 0.7);      // 说起雪岭，天边现出山来
      if (snowy > 0) { g.globalAlpha = snowy * 0.9; g.drawImage(still('farPeaks', W, H, (b) => { for (let i = 0; i < Math.ceil(W / 46) + 1; i++) T.peak(b, i * 48 - 8, hz + 1, 34, 26 + (i % 3) * 8, i + 2, ['#fff4ee', '#e0c4d4', '#b89ab8', '#9a82a8']); return b.c; }), 0, 0); g.globalAlpha = 1; }
      night(g, W, H, 0.12, [{ x: W * 0.72, y: hz, r: 60, a: 0.2 }]);
    },

    /** 云顶镇，一罐海水。 */
    peak(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, old = v.s.side.pick.pot === 1;
      g.drawImage(still('peak', W, H, (b) => {
        fade(b, 0, gy - 14, ['#6fb0dc', '#9ccbe8', '#cbe4f2', '#eef6fa']);
        for (let i = 0; i < Math.ceil(W / 60) + 1; i++) T.peak(b, i * 64 - 4, gy - 10, 46, Math.min(gy * 0.62, 44 + (i % 3) * 12), i + 7, ['#ffffff', '#cfdff0', '#8ea2be', '#6f84a6']);
        for (let i = 0; i < W / 9; i++) T.smallPine(b, i * 9 + G.hash2(i, 3) * 4, gy - 7 + G.hash2(i, 5) * 4, 13 + G.hash2(i, 8) * 8, i % 3 ? '#3f7a72' : '#356a66');
        b.r(0, gy - 7, W, H, '#e9f1f8').r(0, gy - 7, W, 2, '#ffffff'); for (let i = 0; i < W * 0.5; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy - 3 + Math.floor(G.hash2(i, 78) * (H - gy)), i % 3 ? '#d3e0ed' : '#ffffff');
        if (W > 130) { b.put(T.cabin(0), -30, gy - 78).put(T.cabin(1), W - 56, gy - 78); }
        return b.c;
      }), 0, 0);
      const line = m.queue != null, len = Math.max(3, Math.floor((W / 2 - 26) / 13));
      if (line) ['shan', 'xue', 'ji', 'po', 'xue', 'shan', 'ji', 'po'].slice(0, len).forEach((id, i) => person(g, A.LOOKS[id], 'right', go(v, m.queue + i * 0.12, -10, cx - 38 - i * 13, 70).x, gy + 9 - (i % 2) * 2, { walk: since(v, 'queue') < 1.2 ? t : 0, hop: Math.floor(t * 2.5 + i * 1.7) % 5 === 0 ? 1 : 0 }));      // 排着队来尝
      put(g, v, '松伯', 'right', cx - 21, gy + 8);
      put(g, v, '阿岭', 'left', cx + 6, gy + 9);
      g.drawImage(jar(old), cx - 13, gy - 11);
      const near = m.near != null, bx = go(v, m.near, Math.min(W - 9, cx + 74), cx + 27, 40);
      if (m.bei != null) put(g, v, '北叔', 'left', bx.x, gy + 9 - (near ? 0 : 3), { walk: bx.walk });
      if (m.plate != null) g.drawImage(plate(2), cx + 9, gy - 40);
      if (m.her != null) put(g, v, HER, 'left', go(v, m.her, W + 10, cx + 42, 60).x, gy + 11);
      snowfall(g, W, H, t, Math.round(W * 0.3));
    },

    /** 二楼的窗子亮了。 */
    upstairs(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, lv = Math.max(5, v.s.buildings.restaurant), on = ease((t - 0.8) / 1.2);
      yard(g, W, H, v, 'night');
      const all = front(g, v, lv, cx - 6, gy - 1), upper = all.filter((l) => l.r === 17 && l.y < gy - 30), rest = all.filter((l) => !upper.includes(l));
      if (on < 1) for (const l of upper) { g.fillStyle = `rgba(38,34,66,${1 - on})`; g.fillRect(l.x - 5, l.y - 4, 8, 6); }
      put(g, v, HER, v.who ? 'right' : 'up', cx - 30, gy + 10);
      if (W > 130) g.drawImage(bench(), cx + 43, gy + 1);
      put(g, v, '老周', v.who ? 'left' : 'up', cx + 32, gy + 10);
      if (season(v) === 'snow') snowfall(g, W, H, t, Math.round(W * 0.3));
      night(g, W, H, 0.46, rest.concat(upper.map((l) => Object.assign({}, l, { r: 6 + 24 * on, a: 0.4 * on })), [{ x: cx - 30, y: gy, r: 20, a: 0.12 }, { x: cx + 32, y: gy - 2, r: 24, a: 0.12 }, moonlight(W, H)]));
    },

    /** 一桌人。 */
    long(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, half = Math.min(66, (W >> 1) - 4), home = v.s.side.how.table ? v.s.side.how.table.home : v.s.tale.home > 0, shu = v.s.side.how.table ? v.s.side.how.table.shu : !!v.s.tale.met.fellow || v.s.tale.home > 0;
      beach(g, W, H, 'night');
      const lights = garland(g, W, 3, Math.max(24, gy - 40), t, 99, 1), y = gy - 2, back = ['老何', '北叔', '松伯', '麻婶', '小满'], step = (half * 2 - 26) / 5, seat = (i) => cx - half + 22 + i * step;
      camelAt(g, cx + half - 9, y + 13, 0, t, { chew: true });
      back.forEach((who, i) => put(g, v, who, 'down', seat(i), y + 2, { flat: true, look: who === '小满' ? A.LOOKS.man : null }));
      if (home) put(g, v, '阿舟', 'down', m.seat != null ? cx - half + 8 : cx - half - 6, y + 2, { flat: true });
      const tb = part('longboard:' + half, () => { const w = half * 2 - 10, b = Px.brush(w, 25); b.r(0, 0, w, 12, '#f4ead2').r(0, 0, w, 1, '#ffffff').r(0, 12, w, 5, '#d8604a').r(0, 12, w, 1, '#ee8a72'); for (let x = 0; x < w; x += 6) b.r(x, 17, 6, 1, '#d8604a').r(x + 1, 18, 4, 1, '#d8604a'); for (let x = 5; x < w; x += Math.floor(w / 4)) b.r(x, 18, 3, 7, WOOD); return out(b); });
      g.drawImage(tb, cx - half, y - 6);
      ['spicy_shrimp', 'fish_soup', 'grilled_fish', 'clam_soup'].forEach((id, i) => g.drawImage(G.Icons.get(id), Math.round(cx - half + 19 + i * ((half * 2 - 48) / 3)), y - 9));
      g.drawImage(part('riceBowl', () => { const b = Px.brush(9, 6); b.r(0, 0, 9, 2, '#fff8e8').r(0, 2, 9, 2, '#6f9fc4').r(2, 4, 5, 2, '#5b88ae'); return out(b); }), cx - half + 3, y - 4);      // 空着的那副碗筷
      g.fillStyle = WOODD; g.fillRect(cx - half + 14, y - 4, 1, 6); g.fillRect(cx - half + 16, y - 4, 1, 6);
      const fore = [[HER, 0.24], ['老周', 0.42], ['阿岭', 0.6]].concat(shu ? [['书生', 0.77]] : []);
      for (const [who, k] of fore) put(g, v, who, v.who === who ? 'left' : 'up', cx - half + k * half * 2, gy + 26);
      lights.push({ x: cx, y: y - 8, r: Math.max(60, half), a: 0.24 });
      night(g, W, H, 0.34, lights);
    },
  };
  const BARE = Object.assign({}, S.CAST[524], { hat: '' });
  const CHILD = { skin: 0, hair: 1, style: 'short', shirtColor: '#6f9fc4', pantsColor: '#5b88ae', cut: 'robe' };

  // ---------- 中秋那晚，回家路上多出来的几处 ----------
  const STOPS = {
    tags(g, x, y, t) {
      stand(g, booth(0), x, y);
      const lights = [];
      for (let i = 0; i < 9; i++) { const px = x - 36 + i * 9, py = y - 48 + Math.round(Math.sin((i / 8) * Math.PI) * 5 + Math.sin(t * 1.4 + i)); g.drawImage(small(true), px - 3, py); if (i % 2 === 0) lights.push({ x: px, y: py + 4, r: 22, a: 0.24 }); }
      g.drawImage(plate(7), Math.round(x) + 20, Math.round(y) - 25);
      return lights.concat([{ x, y: y - 14, r: 34 }]);
    },
    camel(g, x, y, t) { camelAt(g, x - 22, y, 0, t, { chew: true }); g.drawImage(hatLoose(), Math.round(x) - 28, Math.round(y) - 22); return [pole(g, Math.round(x) + 28, y, 42)]; },
    bench(g, x, y) { stand(g, bench(), x, y); g.drawImage(quilt(), Math.round(x) - 9, Math.round(y) - 19); return [pole(g, Math.round(x) + 22, y, 44)]; },
    jar(g, x, y) { for (const [k, old] of [[-24, 0], [-8, 1], [8, 0]]) stand(g, jar(old), x + k, y); return [pole(g, Math.round(x) + 24, y, 40)]; },
  };
  G.Scenery.add(PICS, STOPS);

  // ---------- 村里 ----------
  /** 门口的长凳，凳上可能坐着、睡着书生；赶集日老何、北叔的货。返回画布，底边对着格子底。 */
  L.sprite = (o, env) => {
    if (o.kind === 'wares') return part('wares:' + o.id, () => { const src = o.id === 'he' ? bamboo() : salt(), b = Px.brush(24, 24); b.put(src, -3, 24 - src.height); return b.c; });
    const how = o.asleep ? (env.state.side.pick.warm === 1 ? 'soup' : 'quilt') : '', white = env.look === 'snow';
    if (!o.sit && !o.asleep) return white ? part('benchSnow', () => O.kit.snowed(bench(), 2)) : bench();
    return part('benchWith:' + how, () => { const b = Px.brush(32, 33); b.put(bench(), 0, 21).put(seated(S.CAST[77], how), 8, 6); return b.c; });
  };

  /** 图鉴用。 */
  L.gallery = () => [['长凳', bench()], ['坐着', seated(S.CAST[77], '')], ['裹着被子', seated(S.CAST[77], 'quilt')], ['捧着汤', seated(S.CAST[77], 'soup')], ['叁', plate(3)], ['贰', plate(2)], ['柒', plate(7)],
    ['新罐子', jar(false)], ['腌鱼罐', jar(true)], ['食盒', lunch(false)], ['打开', lunch(true)], ['竹篮', basket(false)], ['满满一篮', basket(true)], ['竹器', bamboo()], ['盐', salt()], ['一垛柴', firewood()], ['灯', small(true)], ['没点的', small(false)], ['小棚', booth(0)], ['小棚', booth(1)], ['空棚', booth(2, true)]];
})(globalThis.G = globalThis.G || {});
