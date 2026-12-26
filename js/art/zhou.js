// 阿舟那块面板用的画：学堂那一幅，买一样多一样，孩子也多几个；学里十一样东西的小图标；面板里他俩站的那块台子；门口那篮子束脩。开了局才下载。
(function (G) {
  'use strict';

  const A = (G.SchoolArt = { W: 176, H: 96 });
  const Px = G.Px, S = G.Sprites, I = G.Icons, PAL = G.PAL, { lit, dim } = G.Color, { out } = Px, LINE = PAL.line, memo = Px.memo();
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', INK = '#2a2230', PAPER = '#fdf6e4', RED = '#d8402e', GOLD = '#ffd04a', BRONZE = '#c8923a', FLOOR = 60;
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 屋子 ----------

  const HOLES = [[66, 13], [122, 17]];             // 屋顶漏着的两处：[从哪儿起, 多宽]
  const SKY = { 晴: ['#8fd0ee', '#c8ecf6'], 小雨: ['#8a9cb4', '#aebccc'], 飘雪: ['#b8c4d8', '#dfe8f2'] };
  const XUE = ['.x..x..x.', '..x.x.x..', 'xxxxxxxxx', 'x.......x', '..xxxxx..', '.....x...', 'xxxxxxxxx', '....x....', '....x....', '..xx.....'];      // 「学」
  /** 墙、屋顶、门外头、窗：fixed 是屋顶修好了，墙也一道刷过。 */
  const room = (fixed, sky) => memo(`room:${fixed ? 1 : 0}:${sky}`, () => {
    const b = Px.brush(A.W, A.H), [far, near] = SKY[sky] || SKY['晴'], snow = sky === '飘雪', wall = fixed ? '#f2e6cc' : '#cdb58a', shade = dim(wall, 0.16), beam = fixed ? '#b07a48' : '#7a5a40';
    b.r(0, 14, A.W, FLOOR - 14, wall).r(0, FLOOR, A.W, A.H - FLOOR, fixed ? '#c49a68' : '#a88a60');
    // 地：没修的是夯过的泥地，修好了铺着砖
    if (fixed) for (let y = FLOOR; y < A.H; y += 6) { b.r(0, y, A.W, 1, '#b08656'); for (let x = (y / 6) % 2 ? 0 : 9; x < A.W; x += 18) b.r(x, y, 1, 6, '#b08656').r(x + 1, y + 1, 15, 1, '#d4ac78'); }
    else for (let i = 0; i < 90; i++) b.r(G.hash2(i, 3) * A.W, FLOOR + 1 + G.hash2(3, i) * 34, 1 + (i % 3), 1, i % 2 ? '#94784f' : '#b89a70');
    b.r(0, FLOOR - 1, A.W, 1, dim(wall, 0.35));
    if (fixed) b.r(24, FLOOR - 9, A.W - 24, 8, '#b98952').r(24, FLOOR - 9, A.W - 24, 1, '#d7a468');      // 新钉的墙裙
    else {                                                                 // 墙皮掉了几块，漏雨的地方一道道水印
      each([[44, 40, 9, 6], [104, 30, 7, 5], [160, 48, 10, 7]], (x, y, w, h) => { b.ell(x, y, w, h, shade); for (let j = -h + 2; j < h - 1; j += 3) b.r(x - w + 3 + ((j + h) % 2) * 2, y + j, w * 1.3, 2, '#b0805a').r(x - w + 3, y + j + 2, w * 1.3, 1, '#8f6646'); });
      for (const [x, w] of HOLES) for (let i = 0; i < 4; i++) b.r(x + i * (w / 4), 15, 1, 12 + G.hash2(x, i) * 26, shade);
      b.line(84, 16, 88, 30, shade).line(88, 30, 85, 41, shade).line(148, 50, 152, 57, shade);
    }
    // 门开着：看得见外头的坡和一棵树
    const yard = Px.brush(25, FLOOR);
    yard.r(0, 14, 25, FLOOR - 14, far).r(0, 34, 25, 8, near).ell(6, 48, 16, 9, snow ? '#eef4fa' : '#7fb85a').ell(22, 50, 12, 7, snow ? '#dfe8f2' : '#66a04a').r(0, 50, 25, 10, snow ? '#e8eef6' : '#8fc864');
    yard.r(4, 36, 2, 12, WOODD).ell(5, 31, 6, 6, snow ? '#f4f8fc' : '#5a9a48').ell(3, 29, 3, 3, snow ? '#ffffff' : '#7fbf5c').r(0, 54, 25, 6, '#d8b684');
    b.put(yard.c, 0, 0);
    b.r(24, 14, 4, FLOOR - 14, WOOD).r(24, 14, 1, FLOOR - 14, WOODL).r(27, 14, 1, FLOOR - 14, WOODD).r(0, FLOOR - 2, 28, 3, WOODD);
    // 窗：没修的窗纸破了一角
    b.r(140, 20, 28, 24, WOODD).r(141, 21, 26, 22, fixed ? '#fff3d0' : near);
    if (!fixed) b.r(141, 21, 13, 22, '#e8d8b0').r(154, 32, 13, 11, '#e8d8b0').line(154, 21, 150, 30, near).p(153, 32, near);
    for (let i = 1; i < 4; i++) b.r(141 + i * 6.5, 21, 1, 22, WOOD);
    b.r(141, 28, 26, 1, WOOD).r(141, 35, 26, 1, WOOD).r(138, 44, 32, 2, WOODL).r(138, 46, 32, 1, WOODD);
    // 屋顶：一溜椽子，底下一根大梁
    b.r(0, 0, A.W, 12, fixed ? '#8a6444' : '#5a4636');
    for (let x = 0; x < A.W; x += 8) b.r(x, 0, 3, 12, fixed ? '#a87c50' : '#6f5844').r(x, 0, 1, 12, fixed ? '#c49a68' : '#7f6852');
    if (!fixed) for (const [x, w] of HOLES) {
      for (let i = 0; i < w; i++) { const d = 7 + Math.round(G.hash2(x + i, 5) * 4) - (i < 2 || i > w - 3 ? 4 : 0); b.r(x + i, 0, 1, d, far).r(x + i, 0, 1, 2, near).r(x + i, d, 1, 1, '#3f3028'); }
      b.line(x + 3, 0, x + 7, 9, '#6f5844').p(x + w, 9, '#c9a45a').r(x + w - 1, 10, 3, 1, '#c9a45a');
    }
    b.r(0, 12, A.W, 4, beam).r(0, 12, A.W, 1, lit(beam, 0.3)).r(0, 15, A.W, 1, dim(beam, 0.35));
    if (fixed) for (const x of [58, 116]) b.r(x, 12, 3, 4, RED).r(x + 1, 16, 1, 3, RED);                                // 上梁那天系的红布
    // 先生身后一块「学」字，没修的时候挂歪了
    const plate = out(Px.brush(15, 15).r(0, 0, 15, 15, WOODD).r(1, 1, 13, 13, PAPER)), g = b.g;
    XUE.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'x') { const q = plate.getContext('2d'); q.fillStyle = INK; q.fillRect(4 + i, 3 + j, 1, 1); } }));
    g.save(); g.translate(48, 19); if (!fixed) g.rotate(0.12); g.drawImage(plate, 0, 0); g.restore();
    return b.c;
  });

  // ---------- 一样样添的东西 ----------

  /** 先生的桌子：没砚台的时候是一块板搭在两只箱子上。 */
  const desk = (k) => memo(`desk:${['bi', 'mo', 'yan', 'zhi', 'shihe'].map((id) => (k[id] ? 1 : 0)).join('')}`, () => {
    const b = Px.brush(40, 30), y = 14;
    b.r(1, y, 38, 3, WOODL).r(1, y, 38, 1, lit(WOODL, 0.4)).r(1, y + 3, 38, 1, WOODD);
    if (k.yan) b.r(3, y + 4, 34, 9, WOOD).r(3, y + 4, 34, 1, dim(WOOD, 0.3)).r(5, y + 6, 14, 5, dim(WOOD, 0.16)).r(21, y + 6, 14, 5, dim(WOOD, 0.16)).p(12, y + 8, GOLD).p(28, y + 8, GOLD);
    else b.r(3, y + 4, 10, 10, '#b98952').r(3, y + 4, 10, 1, WOODL).line(3, y + 5, 12, y + 13, '#8a6240').r(27, y + 5, 10, 9, '#a87846').r(27, y + 5, 10, 1, WOODL).line(36, y + 6, 27, y + 13, '#7a5434');
    if (k.bi) { b.r(0, 3, 11, 1, WOODD).r(0, 3, 1, 11, WOODD).r(10, 3, 1, 11, WOODD); each([[2, '#c9a25a'], [4, '#d8402e'], [6, '#c9a25a'], [8, '#4f7fb0']], (x, c) => b.r(x, 4, 1, 4, c).r(x, 8, 1, 2, '#f4ead2').p(x, 10, INK)); }
    else b.r(6, 9, 1, 5, '#c9a25a').p(6, 8, INK);                                                         // 就一支，插在破杯子里
    if (!k.bi) b.r(5, 11, 4, 3, '#9a8f86');
    if (k.yan) b.r(17, 11, 9, 3, '#3f3a4a').r(18, 11, 7, 1, '#16121c').p(19, 11, '#7a8ab0').r(17, 13, 9, 1, '#2a2632');
    if (k.mo) b.r(28, 11, 4, 3, INK).p(29, 12, GOLD).p(30, 11, GOLD).r(22, 7, 2, 5, INK).p(22, 8, GOLD);
    else if (!k.yan) b.r(18, 12, 6, 2, '#8a7f86').r(19, 12, 4, 1, '#4a4452');                                // 一只瓦片，将就着磨墨
    if (k.zhi) b.r(14, 12, 3, 2, PAPER);
    return out(b);
  });
  const shelf = () => memo('shelf', () => {
    const b = Px.brush(34, 36), hue = ['#4f7fb0', '#c8553d', '#5f9a5a', '#8b6fc0', '#e8a53a', '#3f8a86'];
    b.r(0, 0, 34, 36, WOODD).r(1, 1, 32, 33, '#5a3a26').r(0, 0, 34, 1, WOODL);
    for (let r = 0; r < 3; r++) {
      const y = 2 + r * 11;
      for (let x = 2, i = r * 5; x < 30; i++) { const w = 2 + Math.floor(G.hash2(i, 8) * 2), h = 6 + Math.floor(G.hash2(8, i) * 3), c = hue[Math.floor(G.hash2(i, 12) * hue.length)]; if (G.hash2(i, 14) > 0.88) { x += 3; continue; } b.r(x, y + 9 - h, w, h, c).r(x, y + 9 - h, 1, h, lit(c, 0.35)).r(x, y + 11 - h, w, 1, '#fff3d6'); x += w; }
      b.r(1, y + 9, 32, 2, WOOD).r(1, y + 9, 32, 1, WOODL);
    }
    return out(b);
  });
  /** 写好的大字贴了一墙：碗、鱼、灯，还有一张没写完的。 */
  const sheets = () => memo('sheets', () => {
    const b = Px.brush(26, 34);
    each([[0, 0, 'bowl'], [9, 2, 'fish'], [18, 0, 'bowl'], [1, 12, 'lamp'], [10, 14, 'bowl'], [18, 12, 'word'], [5, 24, 'fish']], (x, y, what) => {
      b.r(x, y, 7, 9, PAPER).r(x, y + 8, 7, 1, '#d8c8a8').p(x + 3, y, RED);
      if (what === 'bowl') b.r(x + 1, y + 4, 5, 1, INK).r(x + 2, y + 5, 3, 1, INK).p(x + 3, y + 2, '#8a7f96');
      else if (what === 'fish') b.r(x + 1, y + 4, 3, 2, '#3f6a9a').p(x + 5, y + 3, '#3f6a9a').p(x + 5, y + 6, '#3f6a9a').p(x + 4, y + 4, '#3f6a9a');
      else if (what === 'lamp') b.r(x + 2, y + 2, 3, 4, RED).p(x + 3, y + 6, GOLD);
      else b.line(x + 1, y + 2, x + 5, y + 2, INK).line(x + 3, y + 2, x + 3, y + 6, INK);
    });
    return b.c;
  });
  const crate = () => memo('crate', () => { const b = Px.brush(12, 14); b.r(1, 0, 10, 2, PAPER).r(0, 2, 12, 11, '#d2ac62'); for (let y = 3; y < 12; y++) for (let x = 1; x < 11; x++) if ((x + y) % 3 === 0) b.p(x, y, '#a07c40'); b.r(0, 2, 12, 1, '#6b4a2c').r(0, 7, 12, 1, '#6b4a2c').r(0, 12, 12, 1, '#6b4a2c'); return out(b); });
  const box = () => memo('box', () => Px.outline(Px.brush(12, 12).r(4, 0, 4, 1, '#6b4a2c').r(3, 1, 1, 2, '#6b4a2c').r(8, 1, 1, 2, '#6b4a2c').r(0, 3, 12, 8, '#c8302a').r(0, 3, 12, 1, '#ff7a5a').r(0, 7, 12, 1, '#7a1a1c').r(4, 5, 4, 1, GOLD).r(4, 9, 4, 1, GOLD).c, LINE));
  const ream = () => memo('ream', () => { const b = Px.brush(14, 10); for (let i = 0; i < 4; i++) b.r(i % 2, 8 - i * 2, 13, 2, i % 2 ? '#fffaf0' : '#efe4cc').r(i % 2 + 5, 8 - i * 2, 2, 2, RED); return out(b); });
  const bell = () => memo('bell', () => Px.outline(Px.brush(11, 13).r(5, 0, 1, 2, '#6b4a2c').r(4, 2, 3, 1, '#e8b85a').r(3, 3, 5, 2, BRONZE).r(2, 5, 7, 5, BRONZE).r(1, 10, 9, 2, BRONZE).r(3, 4, 1, 6, '#f2d08a').r(2, 7, 7, 1, '#8f6420').r(1, 11, 9, 1, '#8f6420').r(8, 4, 1, 7, '#a87828').c, LINE));
  const lamp = () => memo('lamp', () => Px.outline(Px.brush(7, 9).r(3, 0, 1, 2, '#6b4a2c').r(1, 2, 5, 1, '#6b4a2c').r(1, 3, 5, 4, '#fff0a0').r(1, 3, 1, 4, '#e8a53a').r(5, 3, 1, 4, '#e8a53a').p(3, 5, '#ff9a3c').r(1, 7, 5, 1, '#6b4a2c').c, LINE));
  /** 凳子：ok 是新打的；旧的三只，断腿的拿砖垫着。 */
  const stool = (ok) => memo('stool' + (ok ? 1 : 0), () => {
    const b = Px.brush(12, 6);
    if (ok) b.r(0, 0, 12, 2, '#e0b67c').r(0, 0, 12, 1, '#f4d4a0').r(1, 2, 2, 4, '#b3824e').r(9, 2, 2, 4, '#b3824e');
    else b.r(0, 1, 12, 2, '#8f7258').r(0, 1, 12, 1, '#a88a6c').r(1, 3, 2, 3, '#6f543e').r(8, 4, 4, 2, '#b0604a').line(4, 0, 6, 2, '#5a4434');
    return out(b);
  });

  // ---------- 孩子们 ----------

  const HUE = [['twin', 0, 0, '#e2683a', '#5b6b8a', '#ffd04a'], ['short', 1, 1, '#4f8fc0', '#4a3a6a'], ['bun', 5, 0, '#e8a23c', '#a8562c', '#e2483a'], ['fringe', 2, 1, '#6fae5a', '#4f6b3a'], ['twin', 1, 1, '#f2c84a', '#8a5a3c', '#5fae4a'], ['short', 3, 0, '#d97aa6', '#7a4a6a'], ['bun', 1, 1, '#5fb0a8', '#3f5a6a', '#d97aa6'],
    ['fringe', 0, 0, '#c8553d', '#5a4a4a'], ['short', 0, 1, '#b8a0e0', '#5f4a8a'], ['twin', 3, 0, '#7fc0e0', '#4f6590', '#e2483a']];
  /** 第 i 个孩子的长相：头四个有名有姓。 */
  const child = (i) => (i < 4 ? S.pupil(i + 1) : ((q) => ({ small: true, style: q[0], hair: q[1], skin: q[2], shirtColor: q[3], pantsColor: q[4], hatColor: q[5] || '#e2483a' }))(HUE[(i - 4) % HUE.length]));
  // 坐哪儿：先来的坐得开，后来的补空；[x, 脚在哪一行]
  const SEATS = [[96, 74], [146, 74], [113, 84], [150, 86], [88, 93], [165, 74], [122, 94], [79, 83], [129, 73], [98, 84], [168, 86], [140, 94], [113, 74], [158, 95]];
  /** 学里现在几个孩子。 */
  A.kids = (s) => { const k = s.zhou.kit; return 4 + (k.shihe ? 1 : 0) + (k.shu ? 1 : 0) + (k.wuding ? 2 : 0) + (k.dengzi ? 6 : 0); };
  const MOODS = ['write', 'write', 'read', 'doze', 'hand', 'look', 'write', 'read', 'giggle'];
  function pupil(g, i, k, t, seen) {
    const [x, foot] = SEATS[i], sit = k.dengzi || i < 3, look = S.char(child(i)), beat = Math.floor((t + i * 2.9) / 5.5), mood = seen ? 'look' : i === 1 && beat % 3 === 0 ? 'doze' : MOODS[Math.floor(G.hash2(i * 7 + beat, 31) * MOODS.length)];
    const face = mood === 'look' || (mood === 'giggle' && Math.floor(t * 0.7 + i) % 2) ? 'down' : 'left', nod = mood === 'doze' && Math.sin(t * 1.6 + i) > 0.2 ? 1 : 0, up = mood === 'giggle' ? Math.floor(t * 6 + i) % 2 : 0;
    const top = foot - 20 - (sit ? 3 : 0) + nod - up;
    g.fillStyle = 'rgba(40,24,50,.24)'; g.fillRect(x - 7, foot - 1, 14, 2);
    if (sit) g.drawImage(stool(!!k.dengzi), x - 7, foot - 7);
    g.drawImage(look[face][0], 0, 0, 16, 21, x - 8, top, 16, 21);
    const r = (px, py, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(px), Math.round(py), w, h); }, lap = top + 19;
    if (mood === 'doze') { if (nod) { r(x - 4, top + 13, 1, 1, PAL.skin[child(i).skin]); } const z = (t * 0.6 + i * 0.37) % 1; g.globalAlpha = 1 - z; for (const [a, b, w] of [[0, 0, 3], [2, 1, 1], [1, 2, 1], [0, 3, 3]]) r(x + 5 + a + z * 5, top - 1 + b - z * 9, w, 1, '#5a4a7a'); g.globalAlpha = 1; }
    if (mood === 'hand') { const y = top - (Math.floor(t * 5) % 2), c = child(i); r(x - 8, y - 3, 4, 21, LINE); r(x - 7, y - 2, 2, 4, PAL.skin[c.skin]); r(x - 7, y + 2, 2, 15, c.shirtColor); g.drawImage(look[face][0], 2, 3, 14, 14, x - 6, top + 3, 14, 14); }      // 胳膊举得笔直
    if (face !== 'left') return;
    if (mood === 'read' && k.shu) {                                        // 捧着新书，隔一会儿翻一页
      const c = ['#4f7fb0', '#c8553d', '#5f9a5a', '#8b6fc0'][i % 4], flip = (t * 0.8 + i * 0.3) % 1;
      r(x - 12, lap - 6, 8, 6, LINE); r(x - 11, lap - 5, 6, 4, PAPER); r(x - 11, lap - 5, 1, 4, c); r(x - 6, lap - 5, 1, 4, c); r(x - 9, lap - 4, 1, 1, '#9a8fa8'); r(x - 7, lap - 3, 1, 1, '#9a8fa8');
      if (flip < 0.3) r(x - 10 + Math.round(flip * 14), lap - 7, 1, 5, '#ffffff');
    } else {                                                               // 写字：没纸的在沙盘里划，有纸的写在纸上
      const n = Math.floor((t * 0.5 + i * 0.21) % 1 * 5), wave = Math.floor(t * 4 + i) % 2;
      r(x - 13, lap - 3, 10, 4, LINE); r(x - 12, lap - 2, 8, 2, k.zhi ? PAPER : '#e0c48a');
      for (let j = 0; j < n; j++) r(x - 11 + j * 2 - (j > 2 ? 5 : 0), lap - 2 + (j > 2 ? 1 : 0), 1, 1, k.zhi ? (k.mo ? INK : '#8a7f96') : '#a88450');
      if (mood === 'write') r(x - 8 + wave, lap - 6, 1, 4, k.bi ? '#c9a25a' : '#8a6a4a');
    }
    if (i === 2 && k.mo) r(x - 6, top + 15, 2, 1, INK);                      // 铁蛋舔过一口墨
  }

  // ---------- 整幅 ----------

  /** 学堂的样子：s 看置办了哪几样、今天什么天，t 是过了几秒；seen 是有人在外头看，都扭过头来。 */
  A.draw = (g, s, t, seen) => {
    const k = s.zhou.kit, sky = G.Year.sky(s), rain = sky === '小雨', snow = sky === '飘雪', wet = rain || snow, him = S.him(s, [s.zhou.wear, s.zhou.hat, k.shu || k.zhi ? 'shujuan' : '']);
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    g.drawImage(room(!!k.wuding, sky), 0, 0);
    if (wet) for (let i = 0; i < 10; i++) { const y = (t * (rain ? 60 : 14) + i * 13) % 46 + 14; r(1 + (i * 7) % 22, y, 1, rain ? 3 : 1, rain ? 'rgba(220,236,255,.8)' : '#ffffff'); }      // 门外头
    if (k.zhi) g.drawImage(sheets(), 72, 20);
    if (k.shu) g.drawImage(shelf(), 101, 22);
    if (k.tideng) { const x = 31 + Math.round(Math.sin(t * 1.4) * 0.6); r(28, 26, 7, 1, WOODD); g.drawImage(lamp(), x - 1, 26); g.globalAlpha = 0.2 + 0.05 * Math.sin(t * 5); g.fillStyle = '#ffd27a'; for (const q of [11, 8, 5]) { g.beginPath(); g.arc(x + 3, 32, q, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (k.zhong) {                                                         // 门口的钟，隔一会儿当当两声
      const u = t % 9, on = u < 1.8, w = on ? Math.round(Math.sin(u * 14) * 1.6 * (1 - u / 1.8)) : 0;
      g.drawImage(bell(), 6 + w, 14);
      if (on) { g.globalAlpha = 1 - u / 1.8; for (const q of [0, 1]) { const d = 4 + u * 5 + q * 3; r(12 - d - 2, 24, 1, 4, GOLD); r(12 + d + 2, 24, 1, 4, GOLD); } g.globalAlpha = 1; }
    }
    if (k.zhi) g.drawImage(ream(), 62, 58);
    if (k.shuxiang) g.drawImage(crate(), 25, 58);
    // 先生：站在桌子后头，一会儿看书，一会儿抬头看他们
    const up = Math.floor(t / 4) % 3, dir = seen || up === 1 ? 'down' : 'right', sway = Math.round(Math.sin(t * 0.5) * 2);
    S.figure(g, him, dir, 0, 44 + sway, 40);
    g.drawImage(desk(k), 32, 48);
    if (k.shihe) { g.drawImage(box(), 60, 50); g.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; g.globalAlpha = 1 - u; r(64 + i * 2 + Math.sin(u * 6 + i) * 1.5, 49 - u * 9, 1, 2, '#ffffff'); } g.globalAlpha = 1; }
    if (wet) { r(28, 16, A.W - 28, FLOOR - 16, 'rgba(50,70,120,.12)'); r(0, FLOOR, A.W, A.H - FLOOR, 'rgba(50,70,120,.12)'); }      // 外头阴着，屋里也暗一层
    if (!k.wuding) leak(g, r, t, rain, snow);
    if (!k.dengzi) for (let i = 0; i < 9; i++) { const u = (t * 0.03 + i / 9) % 1; r(150 + u * 26, 90 + Math.round(Math.sin(u * 9) * 1.6), 1, 1, '#4a2e28'); }      // 凳子底下搬家的蚂蚁
    const n = A.kids(s), order = Array.from({ length: n }, (_, i) => i).sort((a, b) => SEATS[a][1] - SEATS[b][1]);
    for (const i of order) pupil(g, i, k, t, seen);
  };
  /** 屋顶漏着：下雨滴进木盆，晴天落下一道光。 */
  function leak(g, r, t, rain, snow) {
    HOLES.forEach(([x, w], i) => {
      const cx = x + w / 2, foot = i ? 68 : 80;
      if (!rain && !snow) {
        g.fillStyle = 'rgba(255,246,190,.22)';
        for (let y = 9; y < foot; y++) { const d = (y - 9) * 0.22; g.fillRect(Math.round(x + 2 - d), y, Math.round(w - 4 + d * 0.8), 1); }
        for (let j = 0; j < 5; j++) { const u = (t * 0.07 + j * 0.21) % 1; r(x + 2 + G.hash2(j, i) * (w - 5) - u * 4, 12 + u * (foot - 16), 1, 1, '#fff8d0'); }
        return;
      }
      r(cx - 8, foot - 5, 16, 6, LINE); r(cx - 7, foot - 4, 14, 4, '#a8703f'); r(cx - 7, foot - 4, 14, 1, '#7fc4e0'); r(cx - 7, foot - 1, 14, 1, '#7a4c2c');
      for (let j = 0; j < 3; j++) { const u = (t * (rain ? 1.3 : 0.35) + j / 3 + i * 0.4) % 1, y = 10 + u * u * (foot - 15); r(cx - 4 + j * 4, y, 1, rain ? 3 : 1, rain ? '#bfe6ff' : '#ffffff'); if (rain && u < 0.14) { r(cx - 6 + j * 4, foot - 7, 1, 1, '#dff4ff'); r(cx - 2 + j * 4, foot - 7, 1, 1, '#dff4ff'); } }
    });
  }

  // ---------- 学里十一样的小图标 ----------

  const KIT = {
    bi: (b) => { b.r(1, 0, 12, 1, WOODD).r(1, 0, 1, 14, WOODD).r(12, 0, 1, 14, WOODD).r(0, 13, 14, 1, WOODD); each([[3, '#d2ac62'], [5, RED], [7, '#d2ac62'], [9, '#4f7fb0']], (x, c) => b.r(x, 1, 2, 6, c).r(x, 1, 1, 6, lit(c, 0.4)).r(x, 7, 2, 2, '#fff8e8').r(x, 9, 1, 2, INK)); },
    mo: (b) => b.r(1, 3, 12, 10, '#a8322a').r(1, 3, 12, 1, '#e2604a').r(3, 0, 3, 11, INK).r(3, 0, 1, 11, '#5a5268').r(8, 1, 3, 10, INK).r(8, 1, 1, 10, '#5a5268').p(4, 3, GOLD).p(4, 5, GOLD).p(9, 4, GOLD).p(9, 6, GOLD).p(4, 7, GOLD).r(1, 11, 12, 2, '#7a2020'),
    zhi: (b) => { for (let i = 0; i < 5; i++) b.r(i % 2, 11 - i * 2, 13, 2, i % 2 ? '#ffffff' : '#efe4cc').r(i % 2, 12 - i * 2, 13, 1, '#d8c8a8'); b.r(5, 2, 3, 11, RED).r(5, 2, 1, 11, '#ff7a5a'); },
    yan: (b) => b.ell(7, 8, 6.6, 5, '#4a4458').ell(7, 7, 6, 4.4, '#6a6278').ell(6, 7.4, 3.6, 2.8, '#1c1824').p(4, 6, '#9ab0e0').r(9, 2, 3, 4, '#5a5268').ell(10.5, 3, 2, 1.6, '#7f7690').r(10, 0, 2, 6, INK).p(10, 1, GOLD),
    shuxiang: (b) => { b.r(2, 0, 4, 2, PAPER).r(7, 0, 4, 2, '#efe4cc').r(1, 2, 12, 11, '#d2ac62'); for (let y = 3; y < 13; y++) for (let x = 2; x < 12; x++) if ((x + y) % 3 === 0) b.p(x, y, '#a07c40'); b.r(1, 2, 12, 1, '#6b4a2c').r(1, 7, 12, 1, '#6b4a2c').r(1, 12, 12, 1, '#6b4a2c').r(1, 2, 1, 11, '#6b4a2c').r(12, 2, 1, 11, '#6b4a2c'); },
    shihe: (b) => b.line(3, 4, 5, 0, WOODD).line(10, 4, 8, 0, WOODD).r(5, 0, 4, 1, WOODD).r(1, 4, 12, 9, '#c8302a').r(1, 4, 12, 1, '#ff7a5a').r(1, 8, 12, 1, '#7a1a1c').r(5, 6, 4, 1, GOLD).r(5, 10, 4, 1, GOLD).r(0, 13, 14, 1, WOODD),
    tideng: (b) => b.line(4, 3, 7, 0, WOODD).line(10, 3, 7, 0, WOODD).r(2, 3, 10, 2, WOOD).r(3, 5, 8, 7, '#fff0a0').r(4, 6, 6, 5, '#fff8d8').ell(7, 9, 1.6, 2.2, '#ffb03c').p(6, 8, '#e2502a').r(3, 5, 1, 7, WOOD).r(10, 5, 1, 7, WOOD).r(7, 5, 1, 2, '#e8c87a').r(2, 12, 10, 2, WOODD),
    shu: (b) => { b.r(0, 6, 14, 8, WOOD).r(0, 6, 14, 1, WOODL).r(0, 10, 14, 1, WOODD); each([[1, 1, '#4f7fb0'], [4, 0, '#c8553d'], [7, 2, '#5f9a5a'], [10, 1, '#8b6fc0']], (x, y, c) => b.r(x, y, 3, 6 - y, c).r(x, y, 1, 6 - y, lit(c, 0.4)).r(x, y + 1, 3, 1, '#fff3d6')); b.p(7, 9, GOLD); },
    dengzi: (b) => { for (const [x, y] of [[0, 0], [5, 4], [1, 8]]) b.r(x, y, 8, 2, '#e0b67c').r(x, y, 8, 1, '#f4d4a0').r(x + 1, y + 2, 1, 4, '#b3824e').r(x + 6, y + 2, 1, 4, '#b3824e'); },
    zhong: (b) => b.r(6, 0, 2, 2, WOODD).r(5, 2, 4, 1, '#f2d08a').r(4, 3, 6, 2, BRONZE).r(3, 5, 8, 5, BRONZE).r(2, 10, 10, 2, BRONZE).r(4, 4, 1, 7, '#f2d08a').r(3, 7, 8, 1, '#8f6420').r(2, 11, 10, 1, '#8f6420').r(9, 4, 1, 7, '#a87828').r(6, 12, 2, 2, '#8f6420'),
    wuding: (b) => { for (let y = 0; y < 7; y++) b.r(6 - y, 2 + y, 2 + y * 2, 1, y % 2 ? '#4a6a94' : '#5f86b4'); b.r(6, 0, 2, 2, '#7fa8d0').r(0, 8, 14, 1, '#34507a').r(2, 9, 10, 5, '#f2e6cc').r(5, 10, 4, 4, WOODD).r(2, 9, 10, 1, '#d8c8a8'); },
  };
  for (const id of Object.keys(KIT)) I.define('zhou_' + id, KIT[id]);
  // 学生送来的那幅字、那块匾
  I.define('zhou_words', (b) => b.r(0, 1, 14, 12, WOODD).r(1, 2, 12, 10, PAPER).r(2, 4, 4, 1, INK).r(3, 3, 1, 4, INK).r(8, 3, 4, 1, INK).r(9, 4, 2, 3, INK).r(2, 8, 4, 3, INK).p(3, 9, PAPER).r(8, 8, 1, 3, INK).r(10, 8, 2, 1, INK).r(10, 10, 2, 1, INK).p(12, 11, RED));
  I.define('zhou_plaque', (b) => b.r(0, 2, 14, 10, GOLD).r(1, 3, 12, 8, '#3a2434').r(3, 5, 1, 4, GOLD).r(2, 6, 3, 1, GOLD).r(5, 5, 1, 4, GOLD).r(9, 4, 3, 1, GOLD).r(10, 4, 1, 3, GOLD).r(9, 8, 3, 1, GOLD).r(10, 7, 1, 3, GOLD).r(6, 0, 2, 2, RED));
  /** 门口的一篮子束脩：青菜冒着头，压着张条子。 */
  A.basket = () => memo('basket', () => {
    const b = Px.brush(18, 15);
    b.line(2, 7, 5, 1, WOODD).line(15, 7, 12, 1, WOODD).r(5, 0, 8, 1, WOODD).ell(5, 6, 3, 3, '#5f9a4a').ell(9, 5, 3.4, 3.4, '#7fbf5c').ell(13, 6, 3, 3, '#5f9a4a').p(8, 3, '#b8e08a').p(4, 5, '#b8e08a').ell(11.5, 7, 1.8, 1.6, '#fff3dc').ell(7, 7.4, 1.8, 1.4, '#f4d0a8');
    b.r(1, 8, 16, 6, '#d2ac62').r(1, 8, 16, 1, '#f0d28a').r(1, 13, 16, 1, '#8a6a34'); for (let y = 9; y < 13; y++) for (let x = 2; x < 16; x++) if ((x + y) % 3 === 0) b.p(x, y, '#a07c40');
    b.r(12, 7, 5, 5, PAPER).r(13, 8, 3, 1, INK).r(13, 10, 2, 1, INK);
    return out(b);
  });

  /** 买回来摆在哪儿：面板上冒亮光用，[x, y]。 */
  A.SPOT = { bi: [38, 56], mo: [62, 58], zhi: [84, 36], yan: [52, 66], shuxiang: [31, 65], shihe: [66, 56], tideng: [34, 31], shu: [118, 40], dengzi: [122, 86], zhong: [12, 21], wuding: [94, 8] };

  // ---------- 面板里他俩站的那块 ----------

  A.STAGE = { w: 48, h: 42, him: 15, her: 34, foot: 38 };
  /** 墙、地板、一块长毯：左边搁着他的书，右边是她那只衣橱。 */
  A.stage = () => memo('stage', () => {
    const { w, h } = A.STAGE, b = Px.brush(w, h), wood = PAL.floorWood;
    b.r(0, 0, w, 30, '#dfe8d8');
    for (let x = 2; x < w; x += 6) for (let y = 3 + (x % 12 > 5 ? 3 : 0); y < 26; y += 6) b.p(x, y, '#c6d6c0').p(x, y + 1, '#c6d6c0');
    b.r(0, 27, w, 2, '#c08a54').r(0, 27, w, 1, '#ecc48a').r(0, 29, w, 1, PAL.woodDark).r(0, 30, w, 12, wood[0]);
    for (const [x, y, q] of [[0, 30, 26], [26, 30, 22], [0, 34, 14], [14, 34, 34], [0, 38, 32], [32, 38, 16]]) b.r(x, y, q, 1, lit(wood[0], 0.22)).r(x + q - 1, y, 1, 4, wood[2]).r(x, y + 3, q, 1, wood[2]);
    b.ell(24.5, 37.4, 22, 4, '#34567a').ell(24.5, 37.1, 21, 3.4, '#4f7fb0').ell(24.5, 37.1, 18.6, 2.6, '#f4e0b4').ell(24.5, 37.1, 17, 2, '#4aa3a0');
    b.r(0, 12, 5, 1, WOODD).r(0, 11, 5, 1, WOODL).r(0, 5, 2, 6, '#4f7fb0').r(2, 4, 2, 7, '#c8553d').r(4, 6, 1, 5, '#5f9a5a').r(0, 21, 4, 1, WOODD).r(0, 20, 4, 1, WOODL).r(0, 17, 3, 3, PAPER);      // 左边一格架子：书、一摞作业
    b.r(43, 3, 5, 28, PAL.woodDark).r(44, 4, 4, 26, '#6b422c').r(43, 3, 5, 1, '#ecc48a').r(44, 7, 4, 1, GOLD);
    for (const [x, c] of [[44, '#8fbf6a'], [46, '#e2503c']]) b.r(x, 8, 2, 13, c).r(x, 8, 1, 13, lit(c, 0.25)).r(x, 20, 2, 1, dim(c, 0.25));
    return b.c;
  });
  /** 穿成一对的记号：墙当中挂的同心结。 */
  A.knot = () => memo('knot', () => {
    const b = Px.brush(13, 15), D = '#a81e22', K = ['......y......', '......y......', '....rr.rr....', '...r..r..r...', '..rrrdrdrrr..', '.r..dr.rd..r.', '.r.rr.y.rr.r.', '.r..dr.rd..r.', '..rrrdrdrrr..', '...r..r..r...', '....rr.rr....', '......y......', '.....rrr.....', '.....rlr.....', '.....r.r.....'];
    K.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') b.p(x, y, { r: RED, d: D, y: GOLD, l: '#ff9a8a' }[c]); }));
    return out(b);
  });
})(globalThis.G = globalThis.G || {});
