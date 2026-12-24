// 支线「她的地」的画：荒着的地、桌上那碗青菜、田埂上的一坛酒。画法和零件跟 scenery.js 一样，台词在 story/farmlore.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, F = G.FarmArt, T = G.TownArt.kit;
  const { NIGHT, still, part, fade, ridge, stars, moon, mist, night, hop, bank, treeAt, pole, stand, lay, ease, wrap, out, cast, since, indoors } = G.Scenery.kit;
  const { lit, dim } = C;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', LINE = PAL.line;

  // ---------- 人 ----------
  const HER = G.Story.HER, HIM = G.Story.HIM, OLD = '老周', { look, put } = cast(() => S.OLD_ZHOU);
  /** 说到那句以后，secs 秒里从 0 长到 1。 */
  const grow = (v, name, secs) => { const t = since(v, name); return t < 0 ? 0 : ease(t / (secs || 0.5)); };
  /** 坐着的人，18 × 25，脸朝 dir：down left right。 */
  const seated = (who, dir) => part(`farm:sit:${JSON.stringify(who)}:${dir}`, () => {
    const from = S.char(who), b = Px.brush(18, 25), cloth = who.pantsColor || PAL.pants[who.pants % PAL.pants.length];
    b.g.drawImage(from.down[0], 0, 14, 16, 6, 1, 14, 16, 6);
    b.r(3, 19, 12, 5, LINE).r(4, 19, 10, 3, cloth).r(4, 19, 10, 1, lit(cloth, 0.2)).r(8, 20, 2, 3, dim(cloth, 0.35)).r(4, 22, 4, 2, dim(cloth, 0.25)).r(10, 22, 4, 2, dim(cloth, 0.25)).r(4, 24, 4, 1, LINE).r(10, 24, 4, 1, LINE);
    b.g.drawImage(from[dir][0], 0, 0, 16, 15, 1, 0, 16, 15);
    return b.c;
  });
  const sit = (g, v, n, dir, x, y) => { g.fillStyle = PAL.shadow; g.fillRect(Math.round(x) - 8, Math.round(y) - 1, 16, 2); g.drawImage(seated(look(v, n), dir), Math.round(x) - 9, Math.round(y) - 24 - hop(v, n)); };

  // ---------- 那块地 ----------
  // 五垄，从跟前一直伸到林子边上，越远越窄。far 是最远那头，gy 是跟前的田埂，wide 是跟前一垄有多宽。
  const acre = (W, H) => ({ gy: lay(W, H).gy, far: Math.round(H * 0.33), cx: W >> 1, wide: G.clamp(W * 0.15, 22, 34) });
  const span = (q, y) => q.wide * (0.24 + 0.76 * (y - q.far) / (q.gy - q.far));
  const season = (v) => G.Year.look(v.s) || 'autumn';
  const SKY = { day: ['#6fb2dc', '#9ccbe2', '#d4e2dc', '#f6e2b4', '#ffd090'], night: NIGHT };
  const GRASS = { spring: ['#79b253', '#4f8a3c', '#b4dc7a'], summer: ['#5fa14a', '#3a7a36', '#9ccf62'], autumn: ['#a39a4e', '#7a7038', '#dcc86e'], snow: ['#dfe9f2', '#a39a8a', '#ffffff'] };      // 草地、草的暗面、亮面
  /** 天、林子、草地和跟前的田埂。 */
  const land = (W, H, v, when) => still(`farm:land:${when}:${season(v)}`, W, H, (b) => {
    const q = acre(W, H), at = season(v), dark = when === 'night', grass = !dark ? GRASS[at][0] : at === 'snow' ? '#7f8fae' : '#3c5a44', mx = Math.round(W * 0.8);
    fade(b, 0, q.far + 2, SKY[when]);
    if (dark) { stars(b, Math.round(q.far * 0.8), 46); moon(b, mx, Math.round(H * 0.12), Math.round(G.clamp(W * 0.08, 7, 11))); }
    else for (const [x, y, r] of [[0.2, 0.24, 11], [0.32, 0.34, 7], [0.86, 0.2, 12]]) T.puff(b, W * x, q.far * y, r, '#fffaf0', '#f0dcc0');
    ridge(b, q.far + 3, q.far * 0.42, dark ? '#1d2856' : '#a8b8a8', 2.2, q.far + 6);
    for (let i = 0, x = -4; x < W + 16; x += 19, i++) if (!dark || Math.abs(x - mx) > 17 || H > W) treeAt(b, i % 4 === 1 ? 2 : i % 2, at, x, q.far + 4 - (i % 2) * 3);
    bank(b, 0, W, q.far + 3, H, grass);
    const path = dim('#b98952', dark ? 0.3 : 0);
    b.r(0, q.gy, W, 13, path).r(0, q.gy - 1, W, 1, lit(path, 0.3)).r(0, q.gy + 13, W, 1, dim(path, 0.3));
    for (let i = 0; i < W / 4; i++) b.p(Math.floor(G.hash2(i, 77) * W), q.gy + 2 + Math.floor(G.hash2(i, 78) * 10), dim(path, 0.18));
    for (let i = 0; i < W / 3; i++) { const x = Math.floor(G.hash2(i, 87) * W), y = q.gy + 18 + Math.floor(G.hash2(i, 88) * (H - q.gy - 18)), c = i % 3 ? dim(grass, 0.14) : lit(grass, 0.12); b.p(x, y, c).p(x + 2, y, c).p(x + 1, y + 1, c); }
    return b.c;
  });
  /** 五垄土：左边亮，右边一道沟。 */
  const beds = (W, H, when) => still('farm:beds:' + when, W, H, (b) => {
    const q = acre(W, H), [lt, md, dk] = when === 'night' ? ['#8a6450', '#6f4c40', '#4a3034'] : ['#ead2a4', '#cfae7c', '#8f6a48'];
    for (let y = q.far + 5; y < q.gy - 1; y++) for (let i = 0; i < 5; i++) {
      const w = span(q, y), a = Math.round(q.cx + (i - 2.42) * w), z = Math.round(q.cx + (i - 1.58) * w), e = Math.max(1, Math.round(w * 0.14)), h = G.hash2(y * 3 + i, 5);
      b.r(a, y, z - a, 1, md).r(a, y, e, 1, lt).r(z - e, y, e, 1, dk);
      if (h < 0.34) b.r(a + e + Math.floor(G.hash2(y, i * 7 + 2) * Math.max(1, z - a - e * 2 - 2)), y, w > 16 ? 2 : 1, 1, h < 0.2 ? lt : dk);
    }
    return b.c;
  });
  /** 荒地里一丛一丛的草：远处的矮，跟前的齐腰。on 是长在垄面上的，矮一截，所以草底下隐约看得出一垄一垄。 */
  const tufts = (W, H) => still('farm:tufts', W, H, () => {
    const q = acre(W, H), list = [];
    for (let r = 0; r < 11; r++) {
      const k = Math.pow((r + 0.5) / 11, 1.3), y = q.far + 5 + k * (q.gy - q.far - 6), w = span(q, y);
      for (let i = 0; i < 40; i++) {
        const x = q.cx + (i - 19.5 + (G.hash2(i, r * 3 + 1) - 0.5) * 0.9) * w / 3, u = (((x - q.cx) / w + 2.5) % 1 + 1) % 1;
        if (x > -8 && x < W + 8) { const on = Math.abs(x - q.cx) < w * 2.45 && u > 0.12 && u < 0.88, v = Math.floor(G.hash2(i, r + 9) * 2); list.push({ x, y: y + (G.hash2(i, r + 40) - 0.5) * 3, on, mine: Math.abs(x - q.cx) < w * 2.7, near: k > 0.66, h: (on ? 2 : 4) + Math.round(k * 4) * 2, v: on ? v * 3 : 1 + v }); }
      }
    }
    return list.sort((a, b) => a.y - b.y);
  });
  /** 远处的一丛草，h 高，往 lean 那边歪。 */
  const blades = (at, h, v, lean) => part(`farm:blades:${at}:${h}:${v}:${lean}`, () => {
    const b = Px.brush(11, h + 1), [grass, dk, lt] = GRASS[at];
    for (let i = 0; i < 5; i++) b.line(3 + i, h, 3 + i + lean + Math.sign(i - 2), h - Math.round(h * (0.5 + 0.5 * G.hash2(i, v + 3))), [dk, dim(grass, 0.18), lt, grass, dk][i]);
    return b.c;
  });
  /** 荒地当中那根竹竿，on 是挂着点亮的灯。返回灯在哪儿。 */
  function cane(g, W, H, t, on) {
    const q = acre(W, H), x = Math.round(q.cx + q.wide * 0.42), y = Math.round(q.far + (q.gy - q.far) * 0.52);
    g.drawImage(F.pole(), x - 5, y - 40);
    if (on) g.drawImage(X.lamp(), x + 3 + Math.round(Math.sin(t * 1.6) * 0.8), y - 34);
    return { x: x + 7, y: y - 28 };
  }

  const PICS = {
    /** 荒着的地。ridge：风从跟前吹过去，草倒下去，露出一垄一垄的土；sickle：老周递过来一把镰刀。 */
    field(g, W, H, v) {
      const q = acre(W, H), t = v.t, at = season(v), k = since(v, 'ridge') < 0 ? 0 : ease(since(v, 'ridge') / 1.6), edge = G.lerp(q.gy + 4, q.far, k), x = q.cx - Math.min(42, Math.round(W * 0.2));
      g.drawImage(land(W, H, v, 'day'), 0, 0);
      g.globalAlpha = 0.3; g.drawImage(beds(W, H, 'day'), 0, 0); g.globalAlpha = 1;
      if (k) { const y = Math.round(edge); g.drawImage(beds(W, H, 'day'), 0, y, W, q.gy - y + 1, 0, y, W, q.gy - y + 1); }
      let stuck = false;
      for (const p of tufts(W, H)) {
        const past = k && p.y > edge, gust = k && k < 1 && Math.abs(p.y - edge) < 9 ? 2 : 0;
        if (!stuck && p.y > q.far + (q.gy - q.far) * 0.52) { stuck = true; cane(g, W, H, t); }
        if (past && p.on) continue;
        if (p.near) { const c = F.weed(past && p.mine ? 0 : p.v, at); g.drawImage(c, Math.round(p.x) - 8 + gust, Math.round(p.y) - c.height + 2); }
        else g.drawImage(blades(at, p.h, p.v, gust || Math.round(Math.sin(t * 1.1 + p.x * 0.05 + p.y * 0.1))), Math.round(p.x) - 5, Math.round(p.y) - p.h);
      }
      stand(g, F.rock(0, 0), q.cx + q.wide * 1.5, q.gy - 3); stand(g, F.stump(1, 0), Math.max(11, q.cx - q.wide * 1.9), q.gy - 9);
      const give = grow(v, 'sickle', 0.7), turned = give || v.who === OLD;
      put(g, v, HER, turned ? 'right' : 'up', x, q.gy + 9);
      put(g, v, OLD, turned ? 'left' : 'up', x + 30, q.gy + 9);
      if (give) {
        g.drawImage(sickle(), Math.round(G.lerp(x + 17, x + 8, give)), q.gy - 13);
        if (Math.floor(t * 3) % 4 === 0) { g.fillStyle = '#ffffff'; g.fillRect(x + 18, q.gy - 13, 1, 3); g.fillRect(x + 17, q.gy - 12, 3, 1); }
      }
      g.fillStyle = '#fff6dc';                                          // 风里飘着的草籽
      for (let i = 0; i < 9; i++) g.fillRect(Math.round(wrap(G.hash2(i, 5) * W + t * (5 + 4 * G.hash2(i, 6)), W)), Math.round(q.far + 4 + G.hash2(i, 7) * (q.gy - q.far) + Math.sin(t + i * 2) * 3), 1, 1);
      g.fillStyle = 'rgba(255, 178, 84, 0.13)'; g.fillRect(0, 0, W, H);
    },

    /** 小馆里一张矮桌，一碗青菜。empty：碗空了。 */
    bowl(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, cx = W >> 1, tall = H > W, wx = tall ? cx : cx - 66, wy = tall ? 34 : 20, sx = tall ? cx : cx + 66, sy = tall ? 92 : 50, left = v.mem.empty == null ? 3 : Math.max(0, 2 - Math.floor(since(v, 'empty') / 0.3));
      g.drawImage(still('farm:bowl', W, H, (b) => {
        indoors(b, gy, ['#a8744a', '#8a5a36', '#b98658', '#7a4c2c', '#8f5f3a', '#9c6a42', '#7f5234', '#6a4228', '#5a3520']);
        const w = Px.brush(46, 28);                                      // 窗外是夜里的林子
        fade(w, 0, 28, ['#121a48', '#1b2559', '#2c3a74']); stars(w, 16, 10); moon(w, 33, 9, 5); ridge(w, 22, 9, '#162049', 1, 28); ridge(w, 27, 6, '#101a3c', 4, 28);
        w.r(22, 0, 1, 28, '#5a3520').r(0, 13, 46, 1, '#5a3520');
        b.r(wx - 26, wy - 3, 52, 34, '#5a3520').r(wx - 25, wy - 2, 50, 32, WOODL).put(w.c, wx - 23, wy).r(wx - 28, wy + 30, 56, 3, '#5a3520').r(wx - 28, wy + 30, 56, 1, WOODL);
        b.r(sx - 27, sy, 54, 3, WOODL).r(sx - 27, sy, 54, 1, PALE).r(sx - 27, sy + 3, 54, 1, WOODD).r(sx - 22, sy + 4, 2, 5, WOODD).r(sx + 20, sy + 4, 2, 5, WOODD);      // 架子上：她的种子罐子、几包种子
        b.put(pot(), sx - 24, sy - 20).put(F.packet('radish'), sx + 7, sy - 15).put(F.packet('greens'), sx - 5, sy - 15);
        return b.c;
      }), 0, 0);
      if (!tall) stand(g, crate(), cx + 72, gy + 10);
      if (v.s.cat.home) stand(g, X.cat('front'), cx - (tall ? 12 : 72), gy + (tall ? 26 : 10));
      const lx = cx + Math.round(Math.sin(t * 1.1) * 1.2), ly = tall ? 40 : 10;
      g.fillStyle = '#5a3520'; g.fillRect(cx, 5, 1, ly - 3);
      g.drawImage(part('farm:lamp', () => Px.scale(X.lamp(), 2)), lx - 9, ly);
      sit(g, v, HER, 'right', cx - 32, gy + 10); sit(g, v, OLD, 'left', cx + 32, gy + 10);
      stand(g, board(), cx, gy + 14); stand(g, dish(left), cx, gy + 2);
      if (left === 3) for (let i = 0; i < 6; i++) {                      // 热气
        const k = wrap(t * 0.4 + i / 6, 1);
        g.fillStyle = `rgba(255, 250, 232, ${0.7 * (1 - k) * Math.min(1, k * 5)})`;
        g.fillRect(Math.round(cx - 6 + (i % 3) * 6 + Math.sin(k * 6 + i) * 3), Math.round(gy - 14 - k * 22), k > 0.5 ? 2 : 3, 3);
      }
      night(g, W, H, 0.42, [{ x: lx, y: ly + 13, r: Math.max(58, gy * 0.62) }, { x: cx, y: gy - 6, r: 62 }, { x: wx, y: wy + 14, r: 30, cool: true }, { x: sx, y: sy - 6, r: 34, a: 0.12 }].concat(tall ? [] : [{ x: cx + 72, y: gy, r: 34, a: 0.14 }]));
    },

    /** 夜里的田埂。hand：缠着布条的锄头；pole：地当中那根竹竿，灯亮了；bowls：两只碗、一坛酒。three：三个人都坐下了；open：酒开了封。 */
    fieldwine(g, W, H, v) {
      const q = acre(W, H), t = v.t, three = v.mem.three != null, gap = three ? 31 : 20, lights = [{ x: W * 0.8, y: H * 0.12, r: 24, cool: true }], y = q.gy + 8;
      g.drawImage(land(W, H, v, 'night'), 0, 0);
      g.drawImage(beds(W, H, 'night'), 0, 0);
      g.drawImage(crops(W, H, season(v)), 0, 0);
      const on = three ? 1 : grow(v, 'pole', 1.2), at = cane(g, W, H, t, on > 0);
      if (on) lights.push({ x: at.x, y: at.y, r: (Math.min(W, 150) * 0.36 + Math.sin(t * 7) * 0.8) * on, a: 0.4 });
      mist(g, W, q.far - 6, t, '#9fb0e0', 0.14);
      const mid = three ? q.cx + 16 : q.cx, set = three ? 1 : grow(v, 'bowls', 0.4), old = q.cx + gap, open = v.mem.open != null, pour = grow(v, 'open', 0.6);
      sit(g, v, HER, 'right', q.cx - gap, y);
      if (three) sit(g, v, HIM, v.who === HER ? 'left' : v.who === OLD ? 'right' : 'down', q.cx, y);
      sit(g, v, OLD, 'left', old, y);
      const hoe = grow(v, 'hand', 0.4);
      if (hoe) { g.globalAlpha = hoe; g.drawImage(F.relic('hoe', true), Math.min(old - 1, W - 31), y - 28 - Math.round((1 - hoe) * 4)); g.globalAlpha = 1; }
      if (set) {
        const drop = Math.round((1 - set) * 5);
        g.globalAlpha = set;
        stand(g, jar(open), mid, y + 1 - drop);
        for (const x of three ? [-16, 1, 31] : [-12, 12]) stand(g, riceBowl(three ? open : true), q.cx + x, y + 6 - drop);
        g.globalAlpha = 1;
      }
      if (open) for (let i = 0; i < 7; i++) {                             // 酒香
        const k = wrap(t * 0.3 + i / 7, 1);
        g.fillStyle = `rgba(255, 232, 170, ${0.8 * (1 - k) * Math.min(1, k * 5) * pour})`;
        g.fillRect(Math.round(mid + Math.sin(k * 7 + i) * (2 + k * 5)), Math.round(y - 14 - k * 26), 2, 2);
      }
      lights.push(Object.assign(pole(g, Math.max(4, q.cx - gap - 18), y + 1, 27), { r: 46, a: 0.2 }), { x: mid, y: y - 6, r: three ? 44 : 34, a: 0.16 + 0.2 * pour });
      night(g, W, H, 0.42, lights);
    },
  };

  // ---------- 东西 ----------
  const sickle = () => part('farm:sickle', () => out(Px.map([
    '.....bbbbb....', '...bbBBBBBb...', '..bBBsssssBb..', '..bBs.....sb..', '.bBBs......b..', '.bBs..........', '.bBs..........', '.BBs..........', '.WWs..........', '.Ww...........', 'WWw...........', 'Ww............', 'Ww............',
  ], { b: '#f0eef6', B: '#b8b4c4', s: '#6d6a7c', W: WOODL, w: WOODD })));
  /** 种子罐子，贴着红纸。 */
  const pot = () => part('farm:pot', () => { const b = Px.brush(16, 20); T.jar(b, 8, 19, 7.4, '#8a6a54'); b.r(4, 1, 8, 2, '#c9b48a').r(3, 3, 10, 1, '#e6cf9a').r(5, 8, 6, 7, '#c8353f').r(5, 8, 6, 1, '#f08a6a').r(6, 10, 4, 1, PAL.gold).r(7, 9, 1, 4, PAL.gold).r(6, 13, 4, 1, PAL.gold); return out(b); });
  const riceBowl = (full) => part('farm:bowl:' + full, () => { const b = Px.brush(9, 6); b.r(0, 0, 9, 2, '#fff8e8').r(0, 2, 9, 2, '#6f9fc4').r(2, 4, 5, 2, '#5b88ae'); if (full) b.r(1, 1, 7, 1, '#f0c860'); return out(b); });
  /** 一筐刚收的菜。 */
  const crate = () => part('farm:crate', () => {
    const b = Px.brush(28, 21);
    b.put(G.Icons.get('radish'), 13, 0).put(G.Icons.get('veg'), 0, 1).put(G.Icons.get('veg'), 7, 2);
    b.r(0, 12, 28, 9, '#c9a050').r(0, 12, 28, 2, '#e8c878').r(0, 20, 28, 1, '#a8813f');
    for (let y = 14; y < 20; y++) for (let x = 0; x < 28; x++) if ((x + (y >> 1) * 2) % 4 < 2) b.p(x, y, y % 2 ? '#a8813f' : '#e8c878');
    return out(b);
  });
  const board = () => part('farm:board', () => { const b = Px.brush(42, 14); b.r(0, 0, 42, 4, WOODL).r(0, 0, 42, 1, PALE).r(0, 4, 42, 2, WOODD).r(3, 6, 4, 8, WOOD).r(35, 6, 4, 8, WOOD).r(6, 6, 1, 8, WOODD).r(38, 6, 1, 8, WOODD); return out(b); });
  /** 那碗青菜，left 是还剩几成：3 满着，叶子上看得见虫眼；0 空了，筷子搁在碗上。 */
  const dish = (left) => part('farm:dish:' + left, () => {
    const b = Px.brush(26, 17);
    b.ell(12.5, 8.4, 9, 3, '#fff8e8').ell(12.5, 8.6, 7.6, 2.1, left ? '#cfe0a0' : '#eadcc0');
    if (left) for (const [x, y, rx, ry, n] of [[8, 7, 4, 2.6, 1], [16, 7, 4.4, 2.6, 2], [12, 4.6, 5, 3, 3], [17, 3.6, 3.4, 2.2, 3]]) if (n <= left) b.ell(x, y, rx, ry, '#3f8a3c').ell(x - 0.6, y - 0.6, rx - 1, ry - 0.8, '#7cc858').r(Math.round(x) - 1, Math.round(y), 3, 1, '#f6f1d8');
    if (left === 3) for (const [x, y] of [[8, 4], [13, 3], [18, 4], [6, 7], [15, 7]]) b.r(x, y, 2, 1, '#1f4426').p(x, y + 1, '#1f4426');
    b.r(4, 9, 17, 3, '#6f9fc4').ell(12.5, 12, 7.6, 3.4, '#6f9fc4').r(4, 9, 17, 1, '#fff8e8').r(9, 14, 7, 2, '#5b88ae');
    if (left) b.line(24, 1, 17, 8, WOODD).line(25, 3, 18, 8, WOOD); else b.r(1, 7, 24, 1, WOOD).r(2, 6, 23, 1, WOODL);
    return out(b);
  });
  const jar = (open) => part('farm:jar:' + open, () => {
    if (!open) return F.relic('wine');
    const b = Px.brush(16, 16);
    return b.put(F.relic('wine'), 0, 0).clear(0, 0, 16, 5).r(5, 3, 6, 1, LINE).r(3, 4, 10, 2, LINE).r(4, 4, 8, 1, '#8a5a40').r(5, 5, 6, 1, '#f0c860').c;
  });
  // 五垄都开了，一季种五样
  const GROWN = { spring: ['greens', 'bean', 'radish', 'chive', 'potato'], summer: ['tomato', 'corn', 'cuke', 'eggplant', 'melon'], autumn: ['napa', 'greens', 'pumpkin', 'radish', 'taro'], snow: ['napa', 'greens', 'radish', 'cress', 'napa'] };
  const crops = (W, H, at) => still('farm:crops:' + at, W, H, (b) => {
    const q = acre(W, H);
    for (let r = 0; r < 9; r++) {
      const k = Math.pow((r + 0.7) / 9, 1.25), y = Math.round(q.far + 6 + k * (q.gy - q.far - 7)), w = span(q, y) / 2;
      for (let i = 0; i < 10; i++) {
        const id = GROWN[at][i >> 1], [leaf, fruit] = F.tint(id), x = q.cx + (i - 4.5) * w * 0.94, n = Math.max(3, Math.round(w * 0.8));
        if (k > 0.62) { const c = F.crop(id, 4, (i + r) % 2); b.put(c, Math.round(x) - 8, y - c.height); continue; }
        b.ell(x, y - n * 0.45, n / 2, n * 0.45, dim(leaf, 0.35)).ell(x - 0.4, y - n * 0.55, n / 2 - 0.8, n * 0.36, leaf).r(Math.round(x) - 1, y - Math.max(1, Math.round(n * 0.3)), n > 5 ? 3 : 2, 1, fruit);
      }
    }
    return b.c;
  });

  G.Scenery.add(PICS, {
    /** 中秋回家路上：自家的地，田头站着那匹小木马。 */
    field(g, x, y, t) {
      for (let i = 0; i < 4; i++) { g.drawImage(F.soil(i, true), x - 34 + i * 16, y - 12); const c = F.crop('radish', 4, i & 1); g.drawImage(c, x - 34 + i * 16, y - c.height); }
      stand(g, F.furn('wood_horse', 0), x + 2, y + 2);
      g.drawImage(F.pole(), x + 31, y - 40);
      g.drawImage(X.lamp(), x + 39 + Math.round(Math.sin(t * 1.6) * 0.8), y - 34);
      return [{ x: x + 43, y: y - 28, r: 52 }];
    },
  });

  // ---------- 图鉴 ----------
  /** [[说明, 画布]…]：每幅画挑几个时候，横的一张、竖的一张。 */
  const MOMENTS = [
    ['field', '荒着'], ['field', '看得出垄', 'ridge', 2.4], ['field', '递镰刀', 'ridge sickle', 1.8], ['bowl', '一碗青菜'], ['bowl', '空了', 'empty', 1.4],
    ['fieldwine', '坐在田埂上'], ['fieldwine', '锄头柄', 'hand', 1.2], ['fieldwine', '竹竿上的灯', 'hand pole', 1.6], ['fieldwine', '两只碗', 'hand pole bowls', 1.2], ['fieldwine', '三个人', 'three', 1.6], ['fieldwine', '开了封', 'three open', 1.6],
  ];
  const gallery = () => {
    const list = [], s = G.state = G.state || G.newState();
    for (const [W, H] of [[236, 142], [98, 211]]) for (const [pic, cap, names, sec] of MOMENTS) {
      const v = { id: 'field', pic, s, t: 0, dt: 0, i: 0, lt: 9, who: null, stops: [], mem: {} }, c = Px.make(W, H), g = c.getContext('2d');
      const draw = (dt) => { v.dt = dt; v.t += dt; v.lt += dt; G.Scenery.draw(g, W, H, v); };
      draw(0.05);
      for (const n of (names || '').split(' ').filter(Boolean)) { v.mem[n] = v.t; draw(0.05); draw(sec); }
      list.push([`${pic} ${cap}`, c]);
    }
    return list;
  };
  G.FarmLoreArt = { PICS, gallery, MOMENTS, kit: { season, GRASS, GROWN, land, beds, crops, blades, cane, sit, look, put, grow } };      // kit 是给 art/farmknots.js 用的零件
})(globalThis.G = globalThis.G || {});
