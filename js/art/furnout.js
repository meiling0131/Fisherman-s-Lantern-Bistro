// 院子里那八件家具的画：正面、侧面、背面，和躺在吊床上的人。规则在 places/furnmore.js；开局以后才下来，没到以前盖着一块布。写法同 art/furnmore.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, A = G.DecorArt, S = G.Sprites;
  const { lit, dim } = G.Color, { out } = Px;
  const { bloom, face, deck } = A.kit, { WOODL, HI, GOLD, RED, BAM, BAML, BAMD } = A.kit.LIT;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, INK = '#3a3648', WATER = '#5fb4cc', WHITE = '#fff8ee';
  const STONE = '#c4c0c0', STONEL = '#e4e0dc', STONED = '#8c8890', CLAY = '#b8694a';
  const FRONT = {}, V = {}, VARY = {};
  const live = (o, secs) => o.t < secs, turnFrame = (n, slow, fast) => (o, t) => Math.floor(t * (live(o, 2.4) ? fast : slow)) % n;
  const hash = (a, c) => G.hash2(a, c);
  /** 竖着的一根竹竿，一节一节。 */
  const pole = (b, x, y, h, w = 2) => { b.r(x, y, w, h, BAM).r(x, y, 1, h, BAML).r(x + w - 1, y, 1, h, BAMD); for (let k = y + 6; k < y + h - 1; k += 9) b.r(x, k, w, 1, BAMD); };

  // ---------- 一担水桶 ----------
  const bucket = (b, x, y) => {
    b.r(x, y + 3, 12, 9, WOOD).r(x + 1, y + 12, 10, 1, WOODD).r(x, y + 3, 1, 9, WOODL).r(x + 11, y + 3, 1, 9, WOODD); for (const k of [3, 6, 9]) b.r(x + k, y + 4, 1, 8, dim(WOOD, 0.22));
    b.r(x, y + 6, 12, 1, '#a8a4ac').r(x, y + 10, 12, 1, '#7c7884').ell(x + 6, y + 3, 6, 2.8, WOODL).ell(x + 6, y + 3.2, 4.8, 2, WATER).r(x + 3, y + 2, 4, 1, '#c8f0f4');
  };
  FRONT.pails = [30, 20, (b, f) => {
    bucket(b, 0, 6); bucket(b, 18, 6); b.r(19, 8, 3, 1, '#8fc46a').p(22, 7, '#5f9a45');
    for (const x of [0, 18]) b.line(x + 1, 8, x + 6, 3, '#8a6a44').line(x + 10, 8, x + 6, 3, '#8a6a44');
    b.r(0, 2, 30, 2, BAM).r(0, 2, 30, 1, BAML).r(0, 3, 30, 1, BAMD).r(8, 2, 1, 2, BAMD).r(21, 2, 1, 2, BAMD).r(13, 1, 4, 1, BAM);
    if (f) { const x = 4 + f * 3; b.ell(x + 1, 6, 2.4, 1.8, '#c8a450').ell(x + 1, 5.4, 1.6, 1, '#c8f0f4').line(x + 3, 5, x + 8, 1, '#8a6a44').p(x, 9, '#dff6f2').p(x + 2, 11, '#dff6f2'); }      // 舀水的瓢
  }, (o, t) => (live(o, 1.6) ? 1 + Math.floor(t * 4) % 2 : 0)];
  V.pails = { l: [14, 36, (b, f) => {
    bucket(b, 1, 4); b.line(2, 6, 7, 1, '#8a6a44').line(11, 6, 7, 1, '#8a6a44'); bucket(b, 1, 22); b.r(3, 24, 3, 1, '#8fc46a'); b.line(2, 24, 7, 19, '#8a6a44').line(11, 24, 7, 19, '#8a6a44');
    b.r(6, 0, 2, 25, BAM).r(6, 0, 1, 25, BAML).r(6, 8, 2, 1, BAMD).r(6, 17, 2, 1, BAMD);
    if (f) b.ell(5, 21 + f, 2.4, 1.8, '#c8a450').ell(5, 20.4 + f, 1.6, 1, '#c8f0f4').line(7, 20 + f, 11, 16 + f, '#8a6a44');
  }] };

  // ---------- 晾衣竿 ----------
  const PRINT = '#4a7ab0', APRON = '#f0b04a';
  /** 挂着的一块布，风一吹底边起伏。paint(c, r) 说第 c 列第 r 行是什么颜色。 */
  const cloth = (b, x, y, w, h, f, paint) => { for (let c = 0; c < w; c++) { const wave = Math.sin((c / w * 1.6 + f / 4) * Math.PI * 2), len = h + Math.round(wave), tone = wave > 0.45 ? 0.16 : wave < -0.45 ? -0.14 : 0; for (let r = 0; r < len; r++) { const col = paint(c, r, len); b.p(x + c, y + r, tone > 0 ? lit(col, tone) : tone < 0 ? dim(col, -tone) : col); } } };
  const print = (w) => (c, r, len) => (r === len - 1 || r === 0 ? WHITE : (c % 7 === 3 && r % 7 === 3) || (Math.abs(c % 7 - 3) + Math.abs(r % 7 - 3) === 1) ? WHITE : c === 0 || c === w - 1 ? dim(PRINT, 0.2) : PRINT);
  const apron = (c, r, len) => (r < 3 && (c < 2 || c > 7) ? WHITE : r > 7 && r < 14 && c > 2 && c < 7 ? (r === 8 ? WHITE : '#d8803a') : r === len - 1 ? '#c86a2e' : APRON);
  const sock = (c, r) => (r > 6 && c < 3 && r < 10 ? '#d8505a' : r % 4 < 2 ? '#d8505a' : WHITE);
  const sway = turnFrame(4, 1.6, 6);
  FRONT.clothesline = [46, 42, (b, f) => {
    for (const x of [3, 41]) { b.line(x, 28, x - 3, 40, BAMD).line(x + 1, 28, x + 4, 40, BAMD).line(x + 1, 28, x - 2, 40, BAM).line(x, 28, x + 3, 40, BAM); pole(b, x, 1, 39); }
    b.r(0, 5, 46, 2, BAM).r(0, 5, 46, 1, BAML).r(0, 6, 46, 1, BAMD);
    cloth(b, 7, 6, 15, 21, f, print(15)); cloth(b, 24, 6, 10, 17, f + 1, apron); cloth(b, 36, 7, 3, 7, f, sock); b.r(37, 13, 4, 3, '#d8505a').r(40, 13, 1, 3, WHITE);
    for (const x of [8, 20, 25, 32, 37]) b.r(x, 4, 1, 4, '#8a5a34').p(x, 4, HI);                                                                  // 一只只竹夹子
  }, sway];
  V.clothesline = { l: [14, 74, (b, f) => {
    const w = f % 2;
    b.line(2, 38, 8, 2, BAMD).line(11, 38, 5, 2, BAM);
    const hang = (y, deep, h, col, edge) => { b.r(3 - w, y, 8 + w, deep + h, col).r(3 - w, y, 1, deep + h, lit(col, 0.4)).r(7, y, 4, deep + h, dim(col, 0.14)).r(10, y, 1, deep + h, dim(col, 0.32)).r(3 - w, y + deep + h - 1, 8 + w, 1, edge); };
    hang(5, 13, 20, PRINT, WHITE); for (const [x, y] of [[4, 9], [9, 12], [4, 17]]) b.p(x, y - 1, WHITE).p(x - 1, y, WHITE).p(x + 1, y, WHITE).p(x, y + 1, WHITE);
    hang(21, 8, 17, APRON, '#c86a2e'); b.r(5, 35, 4, 6, '#d8803a').r(5, 35, 4, 1, WHITE);
    b.r(6, 31, 3, 9, '#d8505a').r(6, 33, 3, 2, WHITE).r(6, 37, 3, 2, WHITE).r(4, 39, 5, 3, '#d8505a').r(4, 39, 1, 3, WHITE);
    b.r(6, 1, 2, 38, BAM).r(6, 1, 1, 38, BAML); for (const y of [9, 20, 30]) b.r(6, y, 2, 1, BAMD);
    b.line(1, 72, 8, 36, BAMD).line(12, 72, 5, 36, BAMD).line(2, 72, 9, 36, BAM).line(11, 72, 4, 36, BAML);
  }] };

  // ---------- 风车架 ----------
  const WHEELS = [[6, 5, '#e2503c', '#ffd24a'], [7, 16, '#5a9ac8', '#f4f8ff'], [6, 27, '#6fb55a', '#fff3a0']];
  /** 四片叶子的风车，正中在 (x, y)；k 转到第几下，四下转过一片。 */
  const wheel = (b, x, y, c1, c2, k) => {
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const r = Math.hypot(i, j), q = ((Math.atan2(j, i) / Math.PI * 2 + 8 + r * 0.11 - k / 4) % 1 + 1) % 1;
      if (r < 5.4 && q < 0.72) b.p(x + i, y + j, q < 0.14 ? lit(c1, 0.35) : q < 0.42 ? c1 : c2);
    }
    b.r(x - 1, y - 1, 2, 2, GOLD).p(x - 1, y - 1, '#fff0a8');
  };
  const stand = (b) => { b.r(2, 37, 10, 3, WOODD).r(2, 37, 10, 1, WOODL); pole(b, 6, 2, 36); };
  FRONT.pinwheel = [14, 40, (b, f) => { stand(b); WHEELS.forEach(([x, y, c1, c2], i) => wheel(b, x, y, c1, c2, f + i)); }, turnFrame(4, 2.4, 14)];
  V.pinwheel = {
    l: [14, 40, (b, f) => { stand(b); WHEELS.forEach(([, y, c1, c2], i) => { const k = (f + i) % 4; b.r(4, y, 3, 1, WOODD).r(2, y - 5, 2, 11, c1).r(2, y - 5, 1, 11, lit(c1, 0.35)).r(2, y - 5 + k, 2, 2, c2).r(2, y + 1 + k, 2, 2, c2).p(1, y, GOLD); }); }],
    b: [14, 40, (b, f) => { WHEELS.forEach(([x, y, c1, c2], i) => wheel(b, 13 - x, y, dim(c1, 0.2), dim(c2, 0.2), 3 - (f + i) % 4)); stand(b); for (const [, y] of WHEELS) b.r(5, y - 1, 4, 3, WOODD).r(5, y - 1, 4, 1, WOOD); }],
  };

  // ---------- 石桌石凳：三只鼓凳，空着的那面朝外 ----------
  const DRUM = '#8fa0a8', drum = (b, x, y) => b.r(x - 5, y, 10, 7, DRUM).ell(x, y + 7, 5, 2.4, dim(DRUM, 0.36)).r(x - 5, y, 10, 7, DRUM).r(x - 5, y, 1, 7, lit(DRUM, 0.4)).r(x + 3, y, 2, 7, dim(DRUM, 0.24)).r(x - 4, y + 6, 9, 1, dim(DRUM, 0.3)).ell(x, y, 5, 2.8, lit(DRUM, 0.62)).ell(x + 0.4, y + 0.4, 3.8, 1.8, lit(DRUM, 0.36));
  /** 桌上的跟着季节：春天茶，夏天西瓜，秋天柿子，冬天热茶。 */
  const treat = (b, x, y, look) => {
    if (look === 'summer') b.ell(x - 1, y, 6, 3.4, '#3f8f4a').ell(x - 1, y - 1, 5.4, 2.6, '#f4f8ff').ell(x - 1, y - 1.2, 4.6, 2, '#e8505a').p(x - 3, y - 2, INK).p(x, y - 1, INK).p(x + 1, y - 2, INK).p(x - 1, y - 1, INK).r(x + 6, y + 1, 4, 2, '#e8505a').r(x + 6, y + 3, 4, 1, '#3f8f4a');
    else if (look === 'autumn') { b.ell(x, y + 1.6, 6, 2.2, '#8a5630').ell(x, y + 1, 5.4, 1.6, WOODL); for (const [i, j] of [[-3, 0], [1, 0], [-1, -2]]) b.ell(x + i + 0.6, y + j, 2.2, 1.9, '#f08a3c').p(x + i, y + j - 1, '#ffc88a').p(x + i + 1, y + j - 2, '#5f9a45'); }
    else { b.r(x - 4, y - 2, 6, 5, '#4aa3a0').r(x - 4, y - 2, 2, 3, '#8fd8d0').r(x - 3, y - 3, 4, 1, '#2f7674').p(x - 1, y - 4, '#8fd8d0').r(x + 2, y - 1, 2, 1, '#4aa3a0').p(x + 4, y - 2, '#4aa3a0').r(x - 6, y - 1, 2, 1, '#2f7674').r(x - 6, y + 1, 2, 1, '#2f7674'); for (const k of [5, -10]) b.r(x + k, y + 1, 3, 2, '#f4f8ff').r(x + k, y + 1, 3, 1, '#a8c46a'); }
  };
  const slab = (b, x, y, rx, look) => {
    b.r(x - 5, y + 6, 10, 13, STONE).r(x - 5, y + 6, 1, 13, STONEL).r(x + 4, y + 6, 1, 13, STONED).ell(x, y + 19, 7, 2.6, STONED).ell(x, y + 18, 7, 2.6, STONE).r(x - 3, y + 11, 6, 5, dim(STONE, 0.16)).r(x - 3, y + 11, 6, 1, STONED);
    b.ell(x, y + 4, rx, 7.4, STONED).r(x - rx, y, rx * 2, 4, STONED).ell(x, y + 3, rx, 7.4, dim(STONE, 0.1)).ell(x, y, rx, 7.4, STONEL).ell(x + 0.5, y + 0.6, rx - 1.6, 6.2, STONE); b.r(x - 8, y + 4, 4, 1, dim(STONE, 0.14)).r(x + 3, y - 4, 5, 1, dim(STONE, 0.14)); treat(b, x, y, look);
  };
  VARY.stone_table = (s) => (s ? G.Year.look(s) : 'summer');
  VARY.arbor = (s) => (s ? G.Year.look(s) : 'autumn') || 'summer';
  const wide = (seats) => (b, f, look) => { if (seats.includes('f')) drum(b, 23, 4); drum(b, 5, 17); drum(b, 41, 17); slab(b, 23, 12, 14, look); if (seats.includes('b')) drum(b, 23, 27); };
  FRONT.stone_table = [46, 36, wide('f')];
  V.stone_table = {
    l: [30, 52, (b, f, look) => { drum(b, 13, 7); drum(b, 25, 24); slab(b, 12, 21, 12, look); drum(b, 13, 43); }], b: [46, 36, wide('b')],
    sit: { f: [0, 25, 33], l: [9, 18], b: [0, 5] },
  };

  // ---------- 鸡窝：没摸过的早上，窝里躺着两个蛋 ----------
  const STRAW = '#e0b85c', STRAWL = '#f6dc90', STRAWD = '#a87a30';
  const thatch = (b, x, y, w, h) => { for (let r = 0; r < h; r++) { const q = Math.round((h - 1 - r) * w * 0.32 / h); for (let c = q; c < w - q; c++) b.p(x + c, y + r, r === 0 ? STRAWL : (c * 5 + r * 3) % 7 === 0 ? STRAWD : (c + r * 2) % 5 === 0 ? STRAWL : STRAW); } b.r(x, y + h, w, 1, STRAWD); for (let c = 1; c < w; c += 3) b.p(x + c, y + h + 1, STRAW); };
  const planks = (b, x, y, w, h) => { face(b, x, y, w, h, WOOD); for (let c = 4; c < w; c += 5) b.r(x + c, y, 1, h, WOODD).r(x + c + 1, y, 1, h, dim(WOODL, 0.1)); b.r(x, y + h - 1, w, 1, WOODD); };
  /** 母鸡，三个样子：站着，低头啄，抬头看。脸朝左，自己描一圈边。 */
  const HEN = [
    ['.rr.........', 'rrrr......w.', '.www.....ww.', 'ykww....wwws', 'yywww..wwwws', '.rwwwwwwwwss', '..wwwwwwwws.', '..wwwgggwws.', '..wwwwwwws..', '...wwwwss...', '....o..o....', '...oo.oo....'],
    ['............', '............', '..........w.', '.........ww.', '....wwwwwwws', '...wwwwwwwws', 'rrwwwwwwwwss', 'rwwwwgggwws.', 'wkwwwwwwws..', 'yywwwwwss...', 'y.r.o..o....', '...oo.oo....'],
    ['.rr.........', 'rrrr........', '.www......w.', 'ykww.....ww.', 'yyww....wwws', '.rwww..wwwws', '..wwwwwwwwss', '..wwwgggwws.', '..wwwwwwws..', '...wwwwss...', '....o..o....', '...oo.oo....'],
  ].map((rows) => { const q = Px.brush(12, 12), ink = { w: '#fffaf0', s: '#d8c8b8', g: '#e4d8c8', r: RED, y: '#ffb020', o: '#f08a2c', k: INK }; rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && q.p(x, y, ink[c]))); return out(q); });
  const hen = (b, x, y, k, back) => b.put(back ? Px.flipX(HEN[k]) : HEN[k], x - 7, y - 12);
  const nest = (b, x, y, eggs) => { b.ell(x + 5, y + 4.4, 5, 4.8, WOODD).ell(x + 5, y + 5, 4, 4, '#2a1c24').r(x + 1, y + 5, 8, 4, '#2a1c24').r(x + 1, y + 7, 8, 3, STRAW).r(x + 1, y + 7, 8, 1, STRAWL).p(x, y + 9, STRAWD).p(x + 9, y + 8, STRAW); if (eggs) b.ell(x + 3.6, y + 6.4, 1.6, 2, '#fff3e0').ell(x + 6.8, y + 6.6, 1.6, 2, '#f4d8b8').p(x + 3, y + 5, '#ffffff'); };
  VARY.henhouse = (s) => (s && s.daily.decor.got.henhouse ? '' : 'eggs');
  const peck = (o, t) => (live(o, 1.2) ? 2 : [0, 0, 1, 0, 1, 2, 0, 0][Math.floor(t * 2.2) % 8]);
  FRONT.henhouse = [30, 30, (b, f, eggs) => { b.r(2, 27, 3, 3, WOODD).r(25, 27, 3, 3, WOODD); planks(b, 1, 12, 28, 15); thatch(b, 0, 0, 30, 12); nest(b, 3, 15, eggs); hen(b, 22, 29, f); }, peck];
  V.henhouse = {
    l: [14, 46, (b, f, eggs) => {
      b.r(2, 42, 3, 4, WOODD).r(10, 42, 3, 4, WOODD); planks(b, 1, 26, 13, 16);
      for (let r = 0; r < 26; r++) for (let c = 0; c < 14; c++) b.p(c, r, c === 0 ? STRAWL : r % 6 === 5 ? STRAWD : (c * 3 + r * 5) % 7 === 0 ? STRAWD : (c + r) % 4 === 0 ? STRAWL : STRAW); b.r(0, 26, 14, 1, STRAWD); for (let c = 1; c < 14; c += 3) b.p(c, 27, STRAW);
      b.r(1, 29, 2, 10, '#2a1c24').r(1, 36, 2, 3, STRAW); if (eggs) b.r(1, 34, 2, 3, '#fff3e0'); hen(b, 8, 45, f);
    }],
    b: [30, 30, (b, f) => { hen(b, 23, 28, f, true); b.r(2, 27, 3, 3, WOODD).r(23, 27, 3, 3, WOODD); planks(b, 1, 12, 26, 15); thatch(b, 0, 0, 28, 12); b.r(6, 17, 15, 2, WOODL).r(6, 17, 15, 1, HI).r(6, 22, 15, 2, WOODL).r(6, 22, 15, 1, HI); }],
  };

  // ---------- 灯串 ----------
  const BULBS = ['#e2503c', '#ffc22e', '#6fb55a', '#5a9ac8', '#e88aa8', '#ffc22e', '#e2503c'];
  const bulb = (b, x, y, c, on) => { b.r(x, y, 1, 2, WOODD).r(x - 1, y + 2, 3, 1, WOODD).r(x - 2, y + 3, 5, 4, on ? c : dim(c, 0.34)).r(x - 1, y + 7, 3, 1, on ? c : dim(c, 0.34)).r(x - 2, y + 3, 1, 4, on ? lit(c, 0.5) : dim(c, 0.2)); if (on) b.r(x - 1, y + 4, 3, 3, lit(c, 0.6)).r(x, y + 4, 1, 3, '#fffbe8'); b.p(x, y + 8, GOLD); };
  const halo = (b, x, y) => { b.ell(x + 0.5, y + 5, 5, 5, 'rgba(255,224,150,0.2)').ell(x + 0.5, y + 5, 3.4, 3.6, 'rgba(255,240,190,0.24)'); };
  const swag = Array.from({ length: 7 }, (_, i) => [5 + i * 6, Math.round(6 + 9 * Math.sin((i + 0.5) / 7 * Math.PI))]);
  const rope = swag.map((_, i) => { const k = (i + 0.5) / 7; return Math.round(6 + 33 * k + 8 * Math.sin(k * Math.PI)); });
  const jarFoot = (b, x, y) => b.ell(x + 1, y + 1.6, 5, 2, CLAY).r(x - 4, y + 1, 10, 6, CLAY).r(x - 4, y + 1, 1, 6, lit(CLAY, 0.4)).r(x + 5, y + 1, 1, 6, dim(CLAY, 0.3)).r(x - 3, y + 7, 8, 1, dim(CLAY, 0.4)).ell(x + 1, y + 1.4, 3.6, 1.2, '#5e4434');
  const twinkle = (o, t) => (o.put.off ? 0 : 1 + Math.floor(t * 1.5) % 2);
  FRONT.string_lights = [46, 50, (b, f) => {
    for (const x of [3, 41]) { jarFoot(b, x, 41); pole(b, x, 2, 41); } b.r(1, 1, 6, 2, RED).r(39, 1, 6, 2, RED);
    for (let x = 4; x < 42; x++) b.r(x, Math.round(5 + 10 * Math.sin((x - 3) / 39 * Math.PI)), 1, 1, '#6b4a34');
    swag.forEach(([x, y], i) => bulb(b, x, y, BULBS[i], f && (i + f) % 3));
  }, twinkle, (b, f) => { if (f) for (const [i, [x, y]] of swag.entries()) if ((i + f) % 3) halo(b, x, y); }];
  V.string_lights = { l: [14, 82, (b, f) => {
    jarFoot(b, 6, 40); pole(b, 6, 2, 40); b.r(4, 1, 6, 2, RED);
    for (let i = 0; i < 7; i++) bulb(b, i % 2 ? 4 : 9, rope[i], BULBS[i], f && (i + f) % 3);
    b.line(6, 4, 4, 20, '#6b4a34').line(4, 20, 6, 38, '#6b4a34'); jarFoot(b, 6, 73); pole(b, 6, 35, 40); b.r(4, 34, 6, 2, RED);
  }, (b, f) => { if (f) for (let i = 0; i < 7; i++) if ((i + f) % 3) halo(b, i % 2 ? 4 : 9, rope[i]); }] };

  // ---------- 吊床 ----------
  const NET = ['#e8604a', '#fff3d8', '#5a9ac8', '#fff3d8'];
  const post = (b, x, y, h) => b.r(x, y, 3, h, WOOD).r(x, y, 1, h, WOODL).r(x + 2, y, 1, h, WOODD).r(x - 1, y + h - 2, 5, 2, WOODD).ell(x + 1.5, y + 0.6, 2, 1.2, HI);
  /** 吊床的布在第 x 列垂到哪儿；k 是晃到哪边。 */
  const sagAt = (x, k) => Math.round(8 + 9 * Math.sin((x - 5) / 36 * Math.PI) + k);
  const lip = (b, k, from, h) => { for (let x = 6; x < 41; x++) { const y = sagAt(x, k), c = NET[Math.floor((x - 6) / 3) % 4]; b.r(x, y + from, 1, h, c).p(x, y + from, lit(c, 0.4)).p(x, y + from + h - 1, dim(c, 0.3)); } };
  const SWINGS = [0, 1, 0, -1];
  const rocking = (o, t) => (o.busy || live(o, 3) ? Math.floor(t * 2.4) % 4 : 0);
  FRONT.hammock = [46, 28, (b, f) => {
    const k = SWINGS[f]; post(b, 1, 0, 28); post(b, 42, 0, 28);
    for (const [x, x2] of [[4, 8], [41, 37]]) b.line(x, 4, x2, sagAt(x2, k), '#8a6a44').line(x, 6, x2, sagAt(x2, k) + 4, '#8a6a44');
    lip(b, k, -3, 4); lip(b, k, 0, 7); for (let x = 9; x < 39; x += 3) b.r(x, sagAt(x, k) + 7, 1, 2, '#fff3d8'); b.r(9, sagAt(10, k) - 3, 7, 5, '#ffd24a').r(9, sagAt(10, k) - 3, 7, 1, '#fff0a8');      // 一头搁着枕头
  }, rocking];
  const CLOTHY = [10, 47];                       // 竖着放的时候，布从哪一行到哪一行
  const strip = (b, k, x, w) => { for (let y = CLOTHY[0]; y < CLOTHY[1]; y++) { const c = NET[Math.floor((y - CLOTHY[0]) / 3) % 4], q = y < 14 ? 14 - y : y > 42 ? y - 42 : 0; b.r(x + k + (x < 4 ? q : 0), y, w - q, 1, c); } };
  V.hammock = {
    l: [14, 60, (b, f) => {
      const k = SWINGS[f]; post(b, 6, 0, 24); b.line(7, 5, 3 + k, 13, '#8a6a44').line(7, 5, 11 + k, 13, '#8a6a44');
      strip(b, k, 1, 12); b.r(5 + k, 14, 4, 29, 'rgba(60,30,50,0.14)').r(1 + k, 14, 2, 29, 'rgba(255,255,255,0.35)').r(11 + k, 14, 2, 29, 'rgba(60,30,50,0.2)').r(3 + k, 13, 8, 5, '#ffd24a').r(3 + k, 13, 8, 1, '#fff0a8');
      b.line(3 + k, 46, 7, 40, '#8a6a44').line(11 + k, 46, 7, 40, '#8a6a44'); post(b, 6, 37, 23);
    }],
    /** 躺在里头：露着脑袋，身子陷下去，近处的布边挡着。 */
    lie: (look, r, f) => {
      const k = SWINGS[f], deep = r % 2, b = Px.brush(deep ? 16 : 48, deep ? 62 : 30), head = S.char(look).down[0];
      if (deep) {
        b.g.drawImage(head, 0, 0, 16, 14, k, 9, 16, 14); const q = Px.brush(10, 20); q.r(0, 1, 10, 19, '#6fa8c0').r(1, 0, 8, 1, '#a8d4e4').r(0, 1, 10, 2, WHITE).r(9, 3, 1, 17, '#4a7f98'); for (const y of [7, 13]) bloom(q, 3, y, WHITE), bloom(q, 7, y + 3, WHITE); b.put(out(q), 2 + k, 21);
        b.r(7, 39, 3, 22, WOOD).r(7, 39, 1, 22, WOODL).r(9, 39, 1, 22, WOODD);
        return b.c;
      }
      b.g.drawImage(head, 0, 0, 16, 14, 8, sagAt(14, k) - 11, 16, 14);
      const q = Px.brush(46, 28); for (let x = 20; x < 36; x++) { const top = sagAt(x, k) - Math.round(6 * Math.sin((x - 17) / 20 * Math.PI)); q.r(x, top, 1, 8, x < 22 ? WHITE : '#6fa8c0').p(x, top, x < 22 ? '#ffffff' : '#a8d4e4'); if (x % 5 === 4) q.p(x, top + 3, WHITE); }
      b.put(out(q), 0, 0); const n = Px.brush(46, 28); lip(n, k, 1, 6); b.put(n.c, 1, 1);
      return r === 2 ? Px.flipX(b.c) : b.c;
    },
  };

  // ---------- 葡萄架 ----------
  const VINE = {
    spring: { leaf: ['#9ad06a', '#c4ec90', '#6fae4c'], n: 0.5 }, summer: { leaf: ['#4f9a48', '#86c860', '#35763a'], n: 1, fruit: ['#9ac850', '#d4f08a', '#6a9a34'] },
    autumn: { leaf: ['#b8a83c', '#e8cc58', '#8a7a2c'], n: 0.9, fruit: ['#6a3f8f', '#b48ad8', '#43265e'] }, snow: { leaf: ['#8a6a4c', '#a88a68', '#6b4a34'], n: 0 },
  };
  const bunch = (b, x, y, [c, hi, lo]) => { b.r(x + 2, y - 1, 1, 2, '#6b4a34'); [[0, 5], [0, 5], [1, 4], [1, 3], [2, 1]].forEach(([dx, w], r) => { for (let i = 0; i < w; i++) b.p(x + dx + i, y + 1 + r, (i + r) % 3 === 0 ? hi : (i + r) % 3 === 1 ? c : lo); }); };
  /** 顶上一片：w 宽、h 深的木格子，爬着藤叶；底边挂下来的果子一串一串。 */
  function canopy(b, w, h, look) {
    const v = VINE[look] || VINE.summer;
    b.r(0, h - 1, w, 4, WOOD).r(0, h - 1, w, 1, WOODL).r(0, h + 2, w, 1, WOODD);
    for (let y = 1; y < h; y += 6) b.r(0, y, w, 2, WOODL).r(0, y, w, 1, HI).r(0, y + 2, w, 1, dim(WOOD, 0.3)); for (let x = 1; x < w; x += 9) b.r(x, 0, 2, h, WOOD).r(x, 0, 1, h, WOODL);
    for (let i = 0; i < w * h / 26; i++) { const x = Math.floor(hash(i, 3) * w), y = Math.floor(hash(7, i) * (h - 1)); b.r(x, y, 4, 1, '#6b4a34').p(x + 4, y + 1, '#6b4a34'); }
    for (let i = 0; i < w * h / 15 * v.n; i++) { const x = 2 + hash(i, 11) * (w - 4), y = 2 + hash(13, i) * (h - 2), c = v.leaf[i % 3 === 0 ? 2 : 0]; b.ell(x, y, 2.6 + hash(i, 5), 2.2, c).r(x - 1, y - 1, 2, 1, v.leaf[1]); }
    for (let x = 1; x < w - 3 && v.n; x += 3) if (hash(x, 29) < v.n) b.r(x, h + 1, 3, 2 + Math.floor(hash(x, 31) * 3), v.leaf[x % 2 ? 0 : 2]).p(x + 1, h + 1, v.leaf[1]);
    if (v.fruit) for (let x = 5, i = 0; x < w - 7; x += 9, i++) bunch(b, x, h + 2 + (i % 2) * 2, v.fruit);
    if (look === 'spring') for (let x = 6; x < w - 4; x += 11) bloom(b, x, h - 6 - (x % 5), '#fff6d8');
  }
  const seatPlank = (b, x, y, w) => { b.r(x + 2, y + 4, 2, 7, WOODD).r(x + w - 4, y + 4, 2, 7, WOODD).r(x, y, w, 4, WOODL).r(x, y, w, 1, HI).r(x, y + 4, w, 1, WOODD); };
  const leg = (b, x, y, h) => b.r(x, y, 3, h, WOOD).r(x, y, 1, h, WOODL).r(x + 2, y, 1, h, WOODD);
  const vineLeg = (b, x, y, h, look) => { leg(b, x, y, h); const v = VINE[look] || VINE.summer; for (let k = 0; k < h - 6; k += 4) b.p(x + (k % 8 ? 0 : 2), y + k, '#6b4a34').p(x + 1, y + k + 1, '#6b4a34'); if (v.n) for (let k = 5; k < h - 8; k += 9) b.r(x - 1 + (k % 2) * 3, y + k, 2, 2, v.leaf[k % 2]); };
  FRONT.arbor = [46, 74, (b, f, look) => { leg(b, 6, 26, 28); leg(b, 37, 26, 28); b.r(9, 47, 28, 3, WOOD).r(9, 47, 28, 1, WOODL); seatPlank(b, 9, 52, 28); vineLeg(b, 1, 28, 46, look); vineLeg(b, 42, 28, 46, look); canopy(b, 46, 28, look); }];
  V.arbor = {
    l: [30, 90, (b, f, look) => { leg(b, 4, 44, 22); leg(b, 23, 44, 22); deck(b, 17, 52, 6, 18, WOODL); b.r(17, 70, 6, 2, WOODD).r(18, 72, 2, 5, WOODD).r(22, 72, 1, 5, WOODD).r(23, 48, 2, 22, WOOD).r(23, 48, 1, 22, WOODL); vineLeg(b, 1, 48, 42, look); vineLeg(b, 26, 48, 42, look); canopy(b, 30, 48, look); }],
    b: [46, 74, (b, f, look) => { leg(b, 6, 26, 28); leg(b, 37, 26, 28); seatPlank(b, 9, 54, 28); b.r(9, 46, 28, 4, WOOD).r(9, 46, 28, 1, WOODL).r(9, 49, 28, 1, WOODD).r(12, 50, 2, 5, WOODD).r(32, 50, 2, 5, WOODD); vineLeg(b, 1, 28, 46, look); vineLeg(b, 42, 28, 46, look); canopy(b, 46, 28, look); }],
    sit: { f: [0, 14], l: [4, 16], b: [0, 13, [46, 34, (b) => b.r(9, 6, 28, 4, WOOD).r(9, 6, 28, 1, WOODL).r(9, 9, 28, 1, WOODD).r(12, 10, 2, 5, WOODD).r(32, 10, 2, 5, WOODD)]] },
  };

  A.add(FRONT, VARY);
  A.sides(V);
})(globalThis.G = globalThis.G || {});
