// 彩头铺「这一季」的画：小屋里的十二件新家具，四面都有。规则在 places/prize.js；开了局才下载，没到以前盖着一块布。
// 写法同 art/decor.js（正面）和 art/furnside.js（侧面、背面）；底边贴着占的那几格的下沿。圆的、一丛一丛的（桃树、碗莲），照着一圈的位置转过去画。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, A = G.DecorArt;
  const { lit, dim, mix } = G.Color;
  const { bloom, steam, face, deck, legs } = A.kit, { WOODL, HI, GOLD, RED, BAM, BAML, BAMD, ROSE, ROSEL, ROSED } = A.kit.LIT;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, INK = PAL.line, PAPER = '#fffaf0';
  const FRONT = {}, V = {}, VARY = {};
  const night = () => !!G.state && (G.state.clock >= 18 || G.state.clock < 6);
  const live = (o, secs) => o.t < secs;

  // ---------- 秋：捣药的月兔 ----------
  const FUR = '#fffaf4', FURD = '#dcd0e0', PINK = '#ffb3c4', JADE = '#5fae92', JADEL = '#a8e0c8', JADED = '#2f7a62';
  /** 石臼和插在里头的杵，臼口正中在 (x, y)，杵头在 top：先画臼口，再画杵，臼身挡在杵前头。 */
  const mortar = (b, x, y, top) => {
    b.r(x - 4, y - 1, 9, 2, JADEL).r(x - 3, y - 1, 7, 1, JADED);
    b.r(x - 1, top, 2, y + 1 - top, WOOD).r(x - 1, top, 1, y + 1 - top, WOODL).r(x - 2, top - 1, 4, 3, WOODL).r(x - 2, top - 1, 4, 1, HI);
    b.r(x - 4, y, 9, 1, JADEL).r(x - 3, y + 1, 7, 6, JADE).r(x - 3, y + 1, 1, 6, JADEL).r(x + 3, y + 1, 1, 6, JADED).r(x - 2, y + 7, 5, 1, JADED).r(x - 1, y + 3, 2, 2, JADEL).p(x + 1, y + 3, JADEL);
  };
  /** 脚底下一轮满月。 */
  const disc = (b) => b.ell(9, 26.4, 9, 3.4, '#c8962e').ell(9, 25.4, 9, 3.2, '#ffe08a').ell(8, 24.8, 6.6, 2, '#fff3b8').p(13, 26, '#eec25a').p(4, 26, '#eec25a');
  const ear = (b, x, y, h, bend) => { b.r(x, y, 3, h, FUR).r(x + 1, y + 1, 1, h - 2, PINK).r(x + 2, y + 1, 1, h - 1, FURD); if (bend) b.r(x + 2, y, 3, 2, FUR).r(x + 4, y + 1, 1, 2, FURD).clear && b.r(x + 2, y + 2, 1, h - 2, FURD); };
  const pound = (o, time) => (live(o, 2.2) ? Math.floor(o.t / 0.19) % 2 : time % 7 < 1.6 ? Math.floor(time / 0.27) % 2 : 0);
  FRONT.pz_rabbit = [18, 29, (b, f) => {
    disc(b); const d = f ? 1 : 0;
    ear(b, 2, d, 8); ear(b, 7, d, 8, true);
    b.ell(6.4, 20, 5, 5.2, FURD).ell(6, 19.6, 4.6, 4.8, FUR);                                                                                // 身子、头
    b.ell(6.4, 11 + d, 5.6, 4.9, FURD).ell(6, 10.6 + d, 5.2, 4.5, FUR).p(3, 10 + d, '#c8304a').p(8, 10 + d, '#c8304a').p(3, 11 + d, INK).p(8, 11 + d, INK).r(5, 12 + d, 2, 1, PINK).p(2, 12 + d, PINK).p(9, 12 + d, PINK);
    b.r(2, 15 + d, 8, 2, RED).r(2, 15 + d, 8, 1, '#ff8a80').r(3, 17, 2, 4 - d, RED).r(3, 24, 3, 2, FUR).r(7, 24, 3, 2, FUR).r(3, 25, 3, 1, FURD).r(7, 25, 3, 1, FURD);
    const y = f ? 8 : 4; mortar(b, 14, 18, y);
    b.r(10, y + 7, 4, 3, FUR).r(10, y + 9, 4, 1, FURD).r(8, y + 8 + (f ? 0 : 3), 3, 3, FUR);
    if (f) b.p(10, 15, GOLD).p(17, 14, GOLD).p(16, 11, '#fff0a0');
  }, pound];
  V.pz_rabbit = {
    l: [18, 29, (b, f) => {
      disc(b); const d = f ? 1 : 0;
      b.ell(12.6, 19.6, 4.6, 5.4, FURD).ell(12, 19.2, 4.2, 5, FUR).ell(16.4, 21.4, 1.8, 1.8, FUR).p(17, 22, FURD);                                 // 侧着：圆尾巴在后头
      b.r(11, d, 3, 8, FUR).r(12, 1 + d, 1, 6, PINK).r(14, 2 + d, 3, 6, FURD).r(14, 2 + d, 2, 5, FUR);
      b.ell(11.4, 10.8 + d, 4.8, 4.5, FURD).ell(11, 10.4 + d, 4.4, 4.1, FUR).ell(7.6, 12 + d, 1.8, 1.6, FUR).p(6, 11 + d, PINK).p(9, 9 + d, '#c8304a').p(9, 10 + d, INK).p(9, 12 + d, PINK);
      b.r(9, 14 + d, 7, 2, RED).r(9, 14 + d, 7, 1, '#ff8a80').r(14, 16 + d, 2, 4, RED).r(9, 24, 5, 2, FUR).r(9, 25, 5, 1, FURD);
      const y = f ? 8 : 4; mortar(b, 4, 18, y);
      b.r(4, y + 7, 7, 3, FUR).r(4, y + 9, 7, 1, FURD);
      if (f) b.p(0, 15, GOLD).p(7, 14, GOLD).p(1, 12, '#fff0a0');
    }],
    b: [18, 29, (b, f) => {
      disc(b); const d = f ? 1 : 0, y = f ? 8 : 4;
      mortar(b, 4, 18, y); b.r(4, y + 8, 5, 3, FUR);
      b.r(8, d, 3, 8, FUR).r(10, 1 + d, 1, 7, FURD).r(13, d, 3, 8, FUR).r(15, 1 + d, 1, 7, FURD);
      b.ell(12.4, 20, 5, 5.2, FURD).ell(12, 19.6, 4.6, 4.8, FUR).ell(12.4, 11 + d, 5.6, 4.9, FURD).ell(12, 10.6 + d, 5.2, 4.5, FUR);
      b.r(8, 15 + d, 8, 2, RED).r(8, 15 + d, 8, 1, '#ff8a80').r(11, 14 + d, 3, 3, RED).p(12, 14 + d, '#ff8a80').ell(12.4, 22, 2.6, 2.4, FURD).ell(12, 21.6, 2.2, 2, '#ffffff');      // 背后一团尾巴
      if (f) b.p(0, 15, GOLD).p(7, 14, GOLD);
    }],
  };

  // ---------- 秋：蛐蛐罐 ----------
  const CEL = '#8fbf9e', CELL = '#cfeacf', CELD = '#4f8468', BUG = '#8a5230', BUGL = '#d09a5c', FEEL = '#3a2028';
  const jarbody = (b) => {
    b.r(2, 18, 12, 2, ROSED).r(1, 17, 14, 2, ROSE).r(1, 17, 14, 1, ROSEL);
    b.ell(8, 12.6, 7.4, 5.4, CELD).ell(7.6, 12.2, 7, 5, CEL).ell(5, 10.6, 3, 2.4, lit(CEL, 0.3)).ell(8, 8.2, 5.8, 2, CELD).ell(8, 7.4, 5.8, 1.9, CELL).ell(8, 7.4, 4.4, 1.2, CELD);
  };
  /** 趴在盖子上的蛐蛐，正中在 x，头朝 way（-1 左、1 右、0 冲着人）；f 是叫起来翅膀抖的那两帧。须子和腿太细，不描边，在 feelers 里。 */
  const cricket = (b, x, y, way, f) => {
    if (!way) { b.r(x - 2, y, 4, 3, BUG).r(x - 2, y, 4, 1, BUGL).p(x - 2, y + 1, '#fff6d0').p(x + 1, y + 1, '#fff6d0'); if (f) b.r(x - 3, y - f, 2, 2, '#f0d09a').r(x + 1, y - f, 2, 2, '#f0d09a'); return; }
    const X = (k, w) => (way < 0 ? x + k : x - k - w);
    b.r(X(-3, 7), y, 7, 3, BUG).r(X(-2, 6), y, 6, 1, BUGL).r(X(-4, 2), y + 1, 2, 2, BUG).p(X(-4, 1), y + 1, '#fff6d0'); if (f) b.r(X(-1, 4), y - f, 4, 2, '#f0d09a');
  };
  const feelers = (x, y, way) => (b, f) => {
    const k = f > 1 ? 1 : 0, q = way || -1;
    b.line(x + (way ? way * 4 : -1), y, x + (way ? way * 6 : -4), y - 4 - k, FEEL).line(x + (way ? way * 3 : 1), y - 1, x + (way ? way * 2 : 3), y - 5 + k, FEEL);
    if (way) b.line(x - q * 2, y + 1, x - q * 4, y - 2, FEEL).line(x - q * 4, y - 2, x - q * 6, y + 2, FEEL);
    waves(x, y + 1)(b, f);
  };
  const chirp = (o, time) => (live(o, 1.7) || (night() && time % 4 < 2.2) ? 1 + Math.floor(time * 9) % 2 : 0);
  /** 叫声：两边各两道弧，不描边。 */
  const waves = (x, y) => (b, f) => { if (f) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const r = 6 + i * 2 + f, q = x + s * r; b.r(q, y - 1 - i, 1, 3 + i * 2, i ? 'rgba(255,240,170,0.45)' : 'rgba(255,240,170,0.8)'); } };
  FRONT.pz_cricket = [16, 20, (b, f) => { jarbody(b); b.r(6, 10, 3, 1, '#ffe9a0').r(5, 11, 2, 3, '#ffe9a0').r(6, 14, 4, 1, '#ffe9a0').p(9, 13, '#ffe9a0').line(2, 14, 4, 11, CELD).line(12, 15, 11, 11, CELD).line(13, 14, 14, 11, CELD); cricket(b, 8, 5, -1, f); }, chirp, feelers(8, 5, -1)];
  V.pz_cricket = {
    l: [16, 20, (b, f) => { jarbody(b); for (const [x, h] of [[3, 4], [5, 6], [7, 3], [9, 6], [11, 5]]) b.line(x, 16, x + (x > 7 ? 1 : -1), 16 - h, CELD); b.p(5, 10, GOLD).p(10, 10, GOLD); cricket(b, 8, 5, 0, f); }, null, feelers(8, 5, 0)],
    b: [16, 20, (b, f) => { jarbody(b); b.r(6, 11, 5, 5, CELL).r(6, 11, 5, 1, CELD).r(7, 12, 3, 1, CELD).r(8, 13, 1, 2, CELD).p(7, 14, CELD).p(9, 14, CELD); cricket(b, 8, 5, 1, f); }, null, feelers(8, 5, 1)],
  };

  // ---------- 秋：月亮椅 ----------
  const MOON = '#ffd968', MOONL = '#fff2b4', MOOND = '#e0a63c', MOONX = '#b87c28', PAD = '#4f6cc0', PADL = '#8fa6ec', PADD = '#33488c';
  /** 一牙月亮：大圆减去偏在右上角的小圆。a 是往前往后晃了多少（弧度），back 是背面。 */
  const HX = 23, HY = 22, HR = 22, IR = 17.6, OFF = 9.4;
  const horn = (a) => { const q = -0.86 + a; return [HX + OFF * Math.cos(q), HY + OFF * Math.sin(q)]; };
  function crescent(b, a, back) {
    const [ix, iy] = horn(a);
    b.each((x, y) => {
      const X = back ? 47 - x : x, dx = X + 0.5 - HX, dy = y + 0.5 - HY, r = Math.sqrt(dx * dx + dy * dy), q = Math.sqrt((X + 0.5 - ix) ** 2 + (y + 0.5 - iy) ** 2);
      if (r > HR || q < IR) return null;
      const edge = HR - r, inn = q - IR, k = (dx * (back ? -1 : 1) * 0.55 + dy) / HR;
      if (edge < 1.2) return k > 0.25 ? MOONX : k < -0.4 ? MOONL : MOOND;
      if (inn < 1.2) return MOONL;
      return k > 0.72 ? MOOND : edge < 3.4 && k > 0.1 ? MOOND : k < -0.1 || inn < 3 ? lit(MOON, 0.34) : MOON;
    });
  }
  const cloud = (b, x, y, w) => b.ell(x, y, w, w * 0.42, '#c4c0e4').ell(x - 0.6, y - 1, w - 0.6, w * 0.4, '#f4f2ff').ell(x - w * 0.4, y - 2, w * 0.42, w * 0.3, '#ffffff');
  const starlet = (b, x, y) => b.line(x, y - 10, x, y - 3, '#c8922e').r(x - 1, y - 2, 3, 5, '#fff6c8').r(x - 2, y - 1, 5, 3, '#ffe27a').p(x, y, '#ffffff').p(x, y - 3, '#ffe27a').p(x, y + 3, '#ffe27a').r(x, y + 4, 1, 3, RED);
  const SWING = [0, -0.09, 0.09];
  /** 顺着月亮肚子铺一条软垫。 */
  const pad = (b, ix, iy) => {
    for (let x = 15; x < 41; x++) {
      const y = Math.round(iy + Math.sqrt(Math.max(0, IR * IR - (x + 0.5 - ix) ** 2))), end = x === 15 || x === 40;
      b.r(x, y - 2 + (end ? 1 : 0), 1, 5 - (end ? 2 : 0), PAD).r(x, y - 2 + (end ? 1 : 0), 1, 1, PADL).r(x, y + 2 - (end ? 1 : 0), 1, 1, PADD);
      if (x % 6 === 2) b.p(x, y, '#ffe9a0');
    }
  };
  /** 侧着看，翘在跟前的那一头和底下的云。 */
  const near = (b) => {
    cloud(b, 8, 74, 8);
    for (let y = 48; y < 70; y++) { const w = Math.round(y < 58 ? 4 + 10 * Math.sin((y - 47) / 11 * Math.PI / 2) : 14 - (y - 58) * 0.5), x = 8 - (w >> 1); b.r(x, y, w, 1, y < 51 ? MOONL : y < 60 ? MOON : MOOND).p(b.flip ? x + w - 1 : x, y, y < 62 ? MOONL : MOON).p(b.flip ? x : x + w - 1, y, MOONX); }
    b.ell(9, 60, 2, 1.6, MOOND); cloud(b, 8, 73, 7);
  };
  FRONT.pz_moon = [48, 46, (b, f) => {
    cloud(b, 12, 43, 10); cloud(b, 36, 43, 10);
    const a = SWING[f], [ix, iy] = horn(a); crescent(b, a);
    b.ell(8, 15, 2, 1.6, MOOND).ell(6.4, 21, 1.4, 1.2, MOOND);
    b.r(6, 28, 1, 1, MOONX).r(7, 29, 3, 1, MOONX).r(10, 28, 1, 1, MOONX).ell(6, 32, 1.6, 1.2, '#ffa68a').r(11, 32, 1, 1, MOONX).r(12, 33, 2, 1, MOONX).p(14, 32, MOONX);      // 眯着眼笑
    pad(b, ix, iy); starlet(b, 19 + [0, -2, 1][f], 11); cloud(b, 24, 44, 9);
  }, (o, time) => (o.busy || live(o, 1.6) ? [0, 1, 0, 2][Math.floor(time * 2.4) % 4] : 0)];
  const ROCK = [[0, 0], [-1, 0], [1, 0]];
  V.pz_moon = {
    // 从短的那头看过去：长长一条，高高的尖在里头弯过来，软垫铺在当中，短的那头翘在跟前。朝右的照着对翻，免得高的那头挡着人
    l: [16, 78, (b, f) => {
      cloud(b, 8, 73, 8); cloud(b, 8, 66, 7);
      for (let y = 5; y < 56; y++) {                                                                                                            // 里头的尖、月亮肚子
        const w = Math.round(y < 26 ? 4 + 10 * Math.sin((y - 4) / 22 * Math.PI / 2) : 14), x = 8 - (w >> 1), c = y < 9 ? MOONL : y < 25 ? lit(MOON, 0.34) : MOON;
        b.r(x, y, w, 1, c).p(b.flip ? x + w - 1 : x, y, MOONL).p(b.flip ? x : x + w - 1, y, MOOND);
      }
      b.ell(9, 17, 1.8, 1.4, MOOND).ell(6, 22, 1.2, 1, MOOND);
      b.r(2, 27, 12, 25, PAD).r(2, 27, 12, 1, PADL).r(b.flip ? 13 : 2, 27, 1, 25, PADL).r(b.flip ? 2 : 13, 27, 1, 25, PADD); for (const [x, y] of [[5, 30], [10, 34], [5, 39], [10, 44]]) b.p(x, y, '#ffe9a0');
      b.ell(8 + [0, -1, 1][f], 14, 4, 5, MOOND); starlet(b, 8 + [0, -1, 1][f], 14);
      near(b);
    }],
    b: [48, 46, (b, f) => {
      cloud(b, 12, 43, 10); cloud(b, 36, 43, 10);
      const a = SWING[f], [ix, iy] = horn(a);
      for (let x = 9; x < 33; x++) { const y = Math.round(iy + Math.sqrt(Math.max(0, IR * IR - (47.5 - x - ix) ** 2))); b.r(x, y - 2, 1, 4, PADD).r(x, y - 2, 1, 1, PAD); }      // 只看得见软垫的后沿
      crescent(b, a, true); b.ell(40, 15, 2, 1.6, MOOND).ell(42, 22, 1.4, 1.2, MOOND).ell(37, 29, 2.4, 1.8, MOOND).ell(36.6, 28.6, 1.6, 1.1, dim(MOON, 0.06)).ell(28, 37, 1.8, 1.2, MOOND).ell(41, 33, 1.2, 1, MOOND);
      starlet(b, 28 + [0, 2, -1][f], 11); cloud(b, 24, 44, 9);
    }],
    sit: { f: [-4, 12, 16, ROCK], l: [-1, 44, [16, 78, (b) => near(b)], ROCK], b: [4, 12, 16, ROCK] },
    mate: { f: [10, 12, 16, ROCK], l: [-1, 26, [16, 78, (b) => near(b)], ROCK], b: [-10, 12, 16, ROCK] },
  };

  // ---------- 冬：小狐狸手炉 ----------
  const FOX = '#e8803a', FOXL = '#ffb070', FOXD = '#a84e20', CREAM = '#fff4e2', CREAMD = '#e4cdb4', SOCK = '#6b3420', COAL = ['#5a2e28', '#ff9a3c', '#ffc040'], GLOW = ['#6b4030', '#ffd27a', '#fff0b0'];
  /** 肚子上一扇圆圆的炉窗，铜条后头透出炭火。 */
  const grate = (b, x, y, rx, ry, f) => b.ell(x, y, rx, ry, '#9a6418').ell(x - 0.2, y - 0.2, rx - 0.5, ry - 0.5, '#f0c050').ell(x, y, rx - 1, ry - 1, COAL[f]).ell(x, y + 0.6, rx - 1.7, ry - 1.7, GLOW[f]).r(x, y - ry + 1, 1, ry * 2 - 2, '#c8902c').r(x - rx + 1, y, rx * 2 - 2, 1, '#c8902c');
  /** 一只尖耳朵，尖在 (x, y)，五行高。 */
  const point = (b, x, y, c, inner) => { for (let i = 0; i < 5; i++) { b.r(x - (i >> 1), y + i, i + 1, 1, c); if (inner && i > 1) b.r(x - (i >> 1) + 1, y + i, i - 1, 1, inner); } };
  const base = (b) => b.r(3, 23, 11, 2, '#8a5a1c').r(3, 23, 11, 1, '#e0a840').p(4, 25, '#8a5a1c').p(12, 25, '#8a5a1c');
  const warmth = (o, time) => (o.put.off ? 0 : 1 + (Math.floor(time * 2.6) % 2));
  const heat = (x, y) => (b, f) => { if (f) { steam(b, x, y, f); steam(b, x + 6, y - 1, f + 1); } };
  FRONT.pz_fox = [18, 26, (b, f) => {
    b.ell(14.4, 17.6, 3.6, 6.2, FOXD).ell(14, 17.2, 3.2, 5.8, FOX).ell(13.4, 15, 1.6, 3, FOXL).ell(14.6, 11.6, 2.5, 2.7, CREAMD).ell(14.3, 11.2, 2.1, 2.3, CREAM);          // 尾巴在一边翘着，尖上是白的
    base(b); b.ell(8, 18.4, 6, 5.4, FOXD).ell(7.6, 18, 5.6, 5, FOX).ell(4.6, 15.6, 1.8, 2.2, FOXL).ell(8, 19, 3.8, 3.6, CREAM); grate(b, 8, 19.2, 3.4, 3.2, f);
    point(b, 3, 1, FOX, SOCK); point(b, 12, 1, FOX, SOCK);
    b.ell(8, 9.6, 6.6, 4.8, FOXD).ell(7.8, 9.2, 6.2, 4.4, FOX).r(5, 6, 5, 1, FOXL);
    b.ell(3.8, 11.2, 2.4, 1.9, CREAM).ell(12, 11.2, 2.4, 1.9, CREAM).ell(8, 12.2, 2.4, 1.5, CREAM).r(7, 11, 2, 1, INK).r(4, 14, 8, 1, RED).r(5, 15, 6, 1, dim(RED, 0.2)).p(8, 15, GOLD);
    if (f) b.p(3, 9, INK).p(4, 8, INK).p(5, 9, INK).p(10, 9, INK).p(11, 8, INK).p(12, 9, INK).p(3, 11, PINK).p(12, 11, PINK); else b.r(4, 8, 2, 2, INK).r(10, 8, 2, 2, INK).p(4, 8, '#ffffff').p(10, 8, '#ffffff');      // 点着了就眯起眼
  }, warmth, heat(5, 0)];
  V.pz_fox = {
    l: [18, 26, (b, f) => {
      b.ell(14, 18, 3.8, 5.6, FOXD).ell(13.8, 17.6, 3.4, 5.2, FOX).ell(14.8, 12.4, 2.5, 2.7, CREAMD).ell(14.5, 12, 2.1, 2.3, CREAM);
      base(b); b.ell(8.6, 18.4, 5.4, 5.4, FOXD).ell(8.2, 18, 5, 5, FOX).ell(11, 16, 2, 2.4, FOXL).ell(5.6, 19, 2.6, 3.4, CREAM); grate(b, 5.2, 19.2, 2.2, 3, f);
      point(b, 11, 1, FOXD); point(b, 8, 1, FOX, SOCK);
      b.ell(9, 9.6, 5.6, 4.6, FOXD).ell(8.6, 9.2, 5.2, 4.2, FOX).r(7, 6, 4, 1, FOXL).ell(4.6, 11.4, 2.8, 1.5, CREAM).ell(8, 12, 3, 1.6, CREAM).p(1, 11, INK).p(2, 10, INK).r(5, 14, 7, 1, RED).r(6, 15, 5, 1, dim(RED, 0.2)).p(6, 15, GOLD);
      if (f) b.p(5, 9, INK).p(6, 8, INK).p(7, 9, INK).p(7, 11, PINK); else b.r(5, 8, 2, 2, INK).p(5, 8, '#ffffff');
    }, null, heat(6, 0)],
    b: [18, 26, (b, f) => {
      base(b); b.ell(9.4, 18.4, 6, 5.4, FOXD).ell(9, 18, 5.6, 5, FOX).ell(11, 16, 2.4, 2, FOXL);
      point(b, 5, 1, FOX); point(b, 14, 1, FOX);
      b.ell(9.8, 9.6, 6.6, 4.8, FOXD).ell(9.4, 9.2, 6.2, 4.4, FOX).ell(7.4, 7.4, 3, 1.6, FOXL).r(5, 14, 8, 1, RED).r(6, 15, 6, 1, dim(RED, 0.2));
      b.ell(6, 19, 4.6, 4.6, FOXD).ell(5.6, 18.6, 4.2, 4.2, FOX).ell(4.6, 17, 2, 2, FOXL).ell(8.6, 15, 2.7, 2.5, CREAMD).ell(8.4, 14.6, 2.3, 2.1, CREAM); if (f) b.r(12, 20, 2, 1, GLOW[f]).p(13, 18, COAL[f]);      // 大尾巴搭在背后
    }, null, heat(6, 0)],
  };

  // ---------- 冬：冰花灯 ----------
  const ICE = '#bfe4f2', ICEL = '#f2fcff', ICED = '#7fb4d2', TWIG = '#6b4034', PLUM = '#e2364e';
  /** 冰里的一枝梅花：way 是枝子拐的几个弯，花开在 at。 */
  const sprig = (b, way, at, f) => { for (let i = 1; i < way.length; i++) b.line(way[i - 1][0], way[i - 1][1], way[i][0], way[i][1], TWIG); for (const [x, y] of at) b.r(x - 1, y, 3, 1, PLUM).r(x, y - 1, 1, 3, PLUM).p(x, y, f ? '#fff0a0' : '#ffb0a8'); };
  /** 掏空了的一桶冰，草绳拎着，里头坐一支蜡。way、at 是冻在冰里那枝花，seam 是冰上的亮纹，朝哪边看都不一样。 */
  const ice = (way, at, seam) => (b, f) => {
    for (const [x, y] of [[1, 8], [1, 7], [2, 6], [2, 5], [3, 4], [4, 3], [5, 2], [6, 2], [9, 2], [10, 2], [11, 3], [12, 4], [13, 5], [13, 6], [14, 7], [14, 8]]) b.p(x, y, (x + y) % 3 ? '#d8ac68' : '#9a6c38');      // 草绳
    b.r(6, 1, 4, 2, RED).p(5, 0, RED).p(10, 0, RED).p(6, 3, dim(RED, 0.2)).p(9, 3, dim(RED, 0.2)).p(7, 1, '#ff9a90');
    b.r(1, 30, 14, 2, WOOD).r(1, 30, 14, 1, WOODL).r(2, 32, 3, 1, WOODD).r(11, 32, 3, 1, WOODD);
    b.r(1, 11, 14, 18, ICE).r(1, 11, 1, 18, ICEL).r(14, 11, 1, 18, ICED).r(13, 12, 1, 16, mix(ICE, ICED, 0.5));
    if (f) b.ell(8, 21, 5.6, 7.6, f > 1 ? '#ffe08a' : '#ffeaa8').ell(8, 21.6, 3.8, 5.8, '#fff6d4'); else b.ell(8, 20.6, 4.6, 7, '#dcf3fa');
    for (const x of seam) b.r(x, 14, 1, 13, f ? '#fffdf0' : '#a4d4e8');
    b.r(7, 23, 2, 6, '#fff4dc').r(8, 23, 1, 6, '#e4cdb4'); if (f) b.r(7, 19, 2, 3, '#ffa030').p(f > 1 ? 7 : 8, 18, '#ffa030').r(7, 21, 2, 1, '#fff8dc'); else b.p(7, 22, INK);
    sprig(b, way, at, f);
    b.r(4, 8, 8, 1, ICEL).r(2, 9, 12, 1, ICEL).r(1, 10, 14, 2, ICEL).r(2, 12, 12, 1, ICEL).r(4, 13, 8, 1, '#dcf0f8');                                                                       // 桶口一圈
    b.r(5, 9, 6, 1, f ? '#e89a30' : '#5c94b8').r(3, 10, 10, 1, f ? '#ffc04a' : '#6ea4c4').r(4, 11, 8, 1, f ? '#ffe9a0' : '#8fc0da');
    b.r(3, 14, 1, 5, '#ffffff').r(3, 24, 1, 2, '#ffffff').p(12, 16, '#ffffff').p(11, 26, '#ffffff');
    b.r(0, 29, 6, 1, '#ffffff').r(1, 28, 3, 1, '#ffffff').r(10, 28, 4, 1, '#ffffff').r(9, 29, 7, 1, '#ffffff').r(6, 29, 3, 1, '#e4f2fa').r(0, 30, 16, 1, '#d8ecf6').p(4, 31, '#ffffff').p(11, 31, '#ffffff');      // 底下垫着雪
  };
  const wick = (o, time) => (o.put.off ? 0 : 1 + (Math.floor(time * 3.2) % 2));
  FRONT.pz_icelamp = [16, 34, ice([[3, 27], [4, 21], [6, 17], [10, 15]], [[10, 15], [5, 17], [12, 20], [4, 23]], [5]), wick];
  V.pz_icelamp = {
    l: [16, 34, ice([[12, 27], [12, 21], [10, 17], [5, 14]], [[5, 15], [11, 18], [3, 20]], [4, 10])],
    r: [16, 34, ice([[4, 27], [4, 22], [7, 18], [6, 14]], [[6, 15], [10, 17], [4, 21], [11, 24]], [11])],
    b: [16, 34, ice([[12, 27], [11, 20], [9, 16]], [[9, 16], [5, 18], [12, 21], [4, 24]], [10])],
  };

  // ---------- 冬：雪夜小帐 ----------
  const TENT = '#4a6aa8', TENTL = '#7c9cd8', TENTD = '#2f4880', SNOW = '#ffffff', SNOWD = '#d4e4f2', BULB = ['#ff6a5c', '#ffd84a', '#7fd88a', '#ff9ec8'];
  /** 边上一串小灯：两帧轮着亮。pts 是一颗颗挂在哪儿。 */
  const bulbs = (b, pts, f) => pts.forEach(([x, y], i) => { const on = (i + f) % 2; b.r(x, y, 2, 2, on ? BULB[i % 4] : dim(BULB[i % 4], 0.35)); if (on) b.p(x, y, '#ffffff'); });
  const twinkle = (o, time) => (Math.floor(time * 1.6) % 2) + (o.busy ? 2 : 0);
  const EDGE = (y) => (y - 8) * 0.415;                                          // 帐顶到地，一边宽出去多少
  /** 帐顶两边压着的雪，这一行有多宽。 */
  const snowy = (b, y, s, thin, low) => { const e = EDGE(y) + 2, n = Math.max(1, Math.min(y < 12 ? 9 : 4 - (thin ? 1 : 0) - (low ? 1 : 0), Math.round(e) + 1)); b.r(s < 0 ? Math.round(23 - e) : Math.round(23 + e) - n, y, n, 1, SNOW); };
  /** 帐子正面：先画里头，两片帘子挽在两边。only 是只要挡在人前头的那几样。 */
  function tent(b, f, only) {
    const lit2 = f % 2;
    if (!only) {
      for (let y = 6; y < 61; y++) { const w = EDGE(y) + 2, x = Math.round(23 - w); b.r(x, y, Math.round(w * 2), 1, y > 54 ? TENTD : TENT); }
      for (let y = 15; y < 60; y++) { const w = Math.max(1, (y - 13) * 0.36), x = Math.round(23 - w); b.r(x, y, Math.round(w * 2), 1, y < 24 ? '#7a3f2a' : y < 34 ? '#a85c34' : y < 46 ? '#d08444' : '#e8a85c'); }      // 里头让灯照得黄黄的
      b.ell(23, 36, 9, 11, '#f0b464').ell(23, 33, 5, 7, '#ffd488');
      b.r(23, 15, 1, 5, WOODD).r(21, 20, 5, 7, lit2 ? '#ffe9a0' : '#ffdc80').r(21, 20, 5, 1, RED).r(21, 26, 5, 1, RED).r(22, 22, 2, 3, '#fffbe4').r(23, 27, 1, 3, GOLD);
      b.r(9, 48, 28, 11, '#c8465a').r(9, 48, 28, 1, '#e87a88'); for (let x = 11; x < 36; x += 6) b.r(x, 51, 3, 1, '#ffd0a8').r(x + 3, 55, 3, 1, '#ffd0a8');                                  // 厚毯子
      b.r(10, 43, 7, 6, '#fff0d8').r(10, 43, 7, 1, SNOW).r(16, 44, 1, 5, '#e0c4a4').r(29, 43, 7, 6, '#a8d0a0').r(29, 43, 7, 1, '#d0ecc4').r(29, 44, 1, 5, '#7ca878');                       // 靠垫
    }
    for (const s of [-1, 1]) for (let y = 14; y < 60; y++) {                                                                                                                              // 两片挽起来的帘子：腰上一束，底下散开
      const out2 = EDGE(y) + 1, inn = y < 36 ? Math.max(1, (y - 12) * 0.3) : y < 41 ? (36 - 12) * 0.3 + (y - 36) * 1.5 : Math.min(out2 - 3, 14.2 + (y - 41) * 0.28), w = Math.round(out2 - inn);
      if (w > 0) { const x = s < 0 ? Math.round(23 - out2) : Math.round(23 + inn); if (!only || y > 40) b.r(x, y, w, 1, y % 9 === 4 && y > 42 ? TENTL : TENT).p(s < 0 ? x + w - 1 : x, y, TENTL).p(s < 0 ? x : x + w - 1, y, TENTD); }
    }
    for (const x of [7, 37]) b.r(x, 40, 3, 2, GOLD).p(x + 1, 42, '#c8922e');
    b.r(3, 58, 40, 4, '#a83a4c').r(3, 58, 40, 1, '#e87a88'); for (let x = 4; x < 43; x += 3) b.p(x, 61, '#ffd0a8');
    b.ell(5, 61, 6, 2.6, SNOWD).ell(5, 60.4, 5.6, 2.2, SNOW).ell(41, 61, 6, 2.6, SNOWD).ell(41, 60.4, 5.6, 2.2, SNOW);                                                                 // 帐脚堆着雪
    if (only) return;
    for (let y = 4; y < 26; y++) for (const s of [-1, 1]) { snowy(b, y, s, (y * 7) % 5 > 2, y > 20); }      // 顶上压着雪
    b.ell(23, 7, 5, 4.4, SNOWD).ell(22.6, 6.4, 4.6, 4, SNOW).r(18, 12, 2, 2, SNOW).r(25, 12, 3, 1, SNOW).p(26, 13, SNOWD).p(21, 11, SNOWD);
    b.r(22, 0, 2, 4, WOODD).r(20, 0, 6, 1, WOOD).p(23, 0, GOLD);
    bulbs(b, [[14, 24], [11, 31], [8, 38], [5, 46], [30, 24], [33, 31], [36, 38], [39, 46]], f);
  }
  const flake = (b, x, y, c) => b.p(x, y, c).p(x - 1, y, c).p(x + 1, y, c).p(x, y - 1, c).p(x, y + 1, c);
  /** 侧着：一整面斜下来的帐布，帐口在左边，露出里头一条亮的。only 是盖在人前头的帐布。 */
  function tentSide(b, f, only) {
    if (!only) {
      for (let y = 14; y < 62; y++) b.r(2, y, 13, 1, y < 22 ? '#7a3f2a' : y < 32 ? '#a85c34' : y < 46 ? '#d08444' : '#e8a85c');
      b.ell(7, 42, 6, 15, '#f0b464').ell(7, 38, 4, 9, '#ffd488');
      b.r(0, 60, 15, 14, '#c8465a').r(0, 60, 15, 1, '#e87a88').r(3, 63, 3, 1, '#ffd0a8').r(8, 67, 3, 1, '#ffd0a8').r(6, 20, 1, 4, WOODD).r(4, 24, 5, 6, '#ffe9a0').r(4, 24, 5, 1, RED).r(4, 29, 5, 1, RED).r(5, 26, 2, 2, '#fffbe4');
    }
    for (let y = 8; y < 76; y++) {                                                                                                                                                       // 帐布：帐口那一边挽成一道弧
      const x = y < 40 ? 6 + Math.round((y - 8) * 0.16) : y < 45 ? 11 + (y - 40) : Math.max(6, 16 - Math.round((y - 45) * 0.36)), w = 31 - x + (y > 60 ? 1 : 0);
      if (!only || y > 14) b.r(x, y, w, 1, y < 26 ? lit(TENT, 0.12) : y > 66 ? TENTD : TENT).r(x, y, 2, 1, TENTL).p(x + w - 1, y, TENTD);
    }
    for (const x of [18, 25]) b.r(x, 18, 1, 54, dim(TENT, 0.14));
    for (const [x, y] of [[20, 32], [27, 42], [15, 54], [22, 62], [28, 24]]) flake(b, x, y, '#a8c4f0');
    b.r(11, 41, 4, 2, GOLD);
    b.r(1, 8, 30, 5, SNOW).r(2, 6, 28, 2, SNOW).r(3, 5, 25, 1, SNOWD); for (const [x, h] of [[4, 3], [9, 5], [14, 2], [19, 6], [24, 3], [28, 5]]) b.r(x, 13, 3, h, SNOW).p(x + 2, 12 + h, SNOWD);
    b.r(1, 2, 2, 5, WOODD).p(1, 1, GOLD).r(28, 2, 2, 5, WOODD).p(28, 1, GOLD); if (!only) b.r(1, 13, 2, 62, WOOD).r(1, 13, 1, 62, WOODL).r(3, 14, 2, 26, TENTL).r(3, 40, 1, 20, TENTL).r(5, 14, 1, 18, TENT);
    b.r(16, 74, 16, 3, SNOW).ell(24, 74, 8, 2.6, SNOW).r(0, 75, 32, 2, SNOWD).ell(6, 75, 5, 2, SNOW);
    bulbs(b, [[8, 17], [13, 20], [18, 19], [23, 21], [28, 19]], f);
  }
  /** 背面：帐布合着，一块补丁、一扇圆窗；里头有人，影子就映在帐子上。 */
  function tentBack(b, f) {
    for (let y = 6; y < 61; y++) { const w = EDGE(y) + 2, x = Math.round(23 - w), n = Math.round(w * 2); b.r(x, y, n, 1, y > 56 ? TENTD : TENT).p(x, y, TENTL).p(x + n - 1, y, TENTD); }
    if (f > 1) b.ell(23, 44, 14, 15, '#6f86b0').ell(23, 46, 10, 12, '#98a0ac'); b.r(23, 14, 1, 46, TENTD);
    if (f > 1) for (const [x, y] of [[16, 0], [30, 2]]) b.ell(x, 40 + y, 4.8, 4.6, '#3c4f7c').ell(x, 34.8 + y, 2.2, 2, '#3c4f7c').ell(x, 51 + y, 6, 7.6, '#3c4f7c').r(x - 6, 52 + y, 12, 5 - y, '#3c4f7c');
    b.ell(23, 27, 5, 5, WOODD).ell(23, 27, 4, 4, f % 2 ? '#ffe9a0' : '#ffdc80').r(23, 23, 1, 8, WOODD).r(19, 27, 8, 1, WOODD).p(21, 25, '#fffbe4');
    b.r(31, 50, 7, 6, '#c8465a').r(31, 50, 7, 1, '#e87a88'); for (const [x, y] of [[30, 49], [34, 49], [38, 49], [30, 53], [38, 53], [30, 56], [34, 56], [38, 56]]) b.p(x, y, '#ffe0b0');
    for (const [x, y] of [[13, 44], [10, 52], [34, 42], [17, 53]]) flake(b, x, y, '#a8c4f0');
    for (let y = 4; y < 28; y++) for (const s of [-1, 1]) { snowy(b, y, s, (y * 5) % 7 > 3, y > 22); }
    b.ell(23, 7, 5, 4.4, SNOWD).ell(22.6, 6.4, 4.6, 4, SNOW).r(19, 12, 3, 2, SNOW).r(25, 12, 2, 2, SNOW).r(22, 0, 2, 4, WOODD).r(20, 0, 6, 1, WOOD).p(23, 0, GOLD);
    b.r(1, 60, 44, 2, SNOWD).ell(8, 60.4, 8, 2.4, SNOW).ell(36, 60.4, 9, 2.6, SNOW).ell(22, 61, 7, 1.8, SNOW);
    bulbs(b, [[14, 24], [11, 31], [8, 38], [5, 46], [30, 24], [33, 31], [36, 38], [39, 46]], f);
  }
  FRONT.pz_tent = [46, 63, (b, f) => tent(b, f), twinkle];
  V.pz_tent = {
    l: [32, 79, (b, f) => tentSide(b, f)], b: [46, 63, tentBack],
    sit: { f: [-7, 7, [46, 63, (b, f) => tent(b, f, true)]], l: [-9, 38, [32, 79, (b, f) => tentSide(b, f, true)]], b: [7, 8, [46, 63, tentBack]] },
    mate: { f: [8, 7, [46, 63, (b, f) => tent(b, f, true)]], l: [-9, 16, [32, 79, (b, f) => tentSide(b, f, true)]], b: [-7, 8, [46, 63, tentBack]] },
  };

  // ---------- 春：燕子窝（挂墙） ----------
  const SWAL = '#2f3f6e', SWALL = '#5a78b8', MUD = '#a87a50', MUDL = '#c89a6c', MUDD = '#7a5434';
  const BIRD = { B: SWAL, b: SWALL, W: '#fff6ea', R: '#c8482f', Y: '#ffd040', k: '#ffffff', L: '#8a5a3a' };
  const PERCH = ['..BBB......', '.BkBBb.....', 'YRRBBBb....', '.RRWBBBb...', '..WWWBBBb..', '..WWWWBBBB.', '...WWWWBBBb', '....WWWBBB.', '....L.L.BBb', '.........B.', '..........b'];
  const WING = [['........bB...', '.......bBB...', '......bBBB...', '.BBB.bBBB....', 'YRkBBBBBB....', '.RRWBBBBBBB..', '..WWWWWBBBBBB', '....WWWWBB..b', '........BBb..', '..........Bb.'], ['.BBB.........', 'YRkBBBBBB....', '.RRWBBBBBBB..', '..WWWWWBBBBBB', '....WbBBBB..b', '.....bBBBBb..', '......bBB..Bb', '......bB.....', '.......b.....', '.............']];
  /** 探头的小燕：张着嘴讨食的，闭着嘴的。 */
  const GAPE = ['..BBB..', '.BBBBB.', 'BYYYYYB', 'BYRRRYB', 'kBYRYBk', '.BBYBB.', '.WWWWW.'], HUSH = ['..bbb..', '.bBBBB.', '.BBBBB.', 'BkBBBkB', 'BBYYYBB', '.WBYBW.', '.WWWWW.'];
  const chick = (b, x, y, open) => b.put(Px.map(open ? GAPE : HUSH, BIRD), x - 3, y - 4);
  // 四只小的：[在哪儿, 多高, 哪几帧张着嘴]；帧 1 到 3 是嚷着要吃，大燕子飞起来绕着
  const BROOD = [[5, 8, [1, 3]], [10, 6, [1, 2]], [16, 6, [1, 3]], [20, 8, [2, 3]]];
  FRONT.pz_swallow = [34, 27, (b, f) => {
    b.r(0, 20, 34, 2, WOOD).r(0, 20, 34, 1, HI).r(0, 21, 34, 1, WOODD); for (const [x, d] of [[4, 0], [27, 1]]) for (let i = 0; i < 4; i++) b.r(d ? x + i : x, 22 + i, 4 - i, 1, i ? WOODD : WOOD);
    for (const [x, y, when] of BROOD) { const on = when.includes(f); chick(b, x, y - (on ? 1 : 0), on); }
    b.r(1, 11, 23, 1, MUDL).r(1, 12, 23, 4, MUD).r(2, 16, 21, 2, MUD).r(4, 18, 17, 2, MUDD).r(1, 14, 1, 3, MUDD).r(23, 12, 1, 4, MUDD);
    for (const [x, y] of [[2, 12], [6, 13], [10, 12], [14, 13], [18, 12], [21, 14], [4, 16], [8, 16], [12, 16], [16, 16], [20, 17]]) b.r(x, y, 3, 1, MUDL).r(x, y + 1, 3, 1, MUDD);
    b.line(2, 11, 0, 8, '#ecd696').line(8, 15, 5, 18, '#ecd696').line(16, 14, 19, 18, '#ecd696').line(22, 11, 24, 9, '#ecd696').line(11, 17, 14, 19, '#ecd696');                         // 泥里夹着的草
    if (f < 2) b.put(Px.map(PERCH, BIRD), 23, 9); else b.put(Px.map(WING[f - 2], BIRD), f === 2 ? 21 : 19, f === 2 ? 1 : 0);
  }, (o, time) => (live(o, 2.8) ? 1 + Math.floor(o.t / 0.22) % 3 : time % 9 < 0.9 ? 1 : 0)];

  // ---------- 春：打鼓的青蛙 ----------
  const FROG = '#6fbf52', FROGL = '#a6e07c', FROGD = '#3f8438', BELLY = '#f2f6c8';
  const stick = (b, x0, y0, x1, y1) => b.line(x0, y0, x1, y1, '#f0d8a0').r(x1 - 1, y1 - 1, 3, 2, RED);
  const drum = (b, x, y, w) => { b.r(x, y + 2, w, 7, RED).r(x + 1, y + 9, w - 2, 1, dim(RED, 0.3)).r(x, y + 2, 1, 7, '#ff9a90').r(x + w - 1, y + 2, 1, 7, dim(RED, 0.3)).ell(x + w / 2, y + 1.6, w / 2 + 0.5, 1.8, GOLD).ell(x + w / 2, y + 1.2, w / 2 - 0.5, 1.2, '#fff4dc'); for (let i = 1; i < w - 1; i += 3) b.p(x + i, y + 4, '#ffe08a').p(x + i, y + 8, '#ffe08a'); };
  const beat = (o, time) => (live(o, 2.6) ? [1, 2, 1, 2, 2, 1][Math.floor(o.t / 0.2) % 6] : time % 11 < 1.2 ? 1 + Math.floor(time / 0.3) % 2 : 0);
  FRONT.pz_frog = [18, 27, (b, f) => {
    b.ell(9, 16, 7.4, 7, FROGD).ell(8.8, 15.6, 7, 6.6, FROG).ell(9, 17, 4.6, 5, BELLY);                                                                // 身子坐在鼓后头
    b.ell(5, 3.6, 2.8, 2.8, FROG).ell(13, 3.6, 2.8, 2.8, FROG).ell(9, 7.6, 7.4, 4.6, FROGD).ell(8.8, 7.2, 7, 4.2, FROG).r(5, 4, 8, 1, FROGL);
    for (const x of [4, 12]) { b.r(x, 2, 3, 3, '#ffffff'); if (f) b.r(x, 3, 3, 1, INK); else b.r(x + 1, 3, 1, 2, INK).p(x + 1, 2, INK); }
    b.r(5, 9, 8, 1, FROGD).p(4, 8, FROGD).p(13, 8, FROGD).p(3, 9, '#ffa08a').p(14, 9, '#ffa08a'); if (f) b.ell(3, 10.6, 2.4, 2.2, FROGL).ell(15, 10.6, 2.4, 2.2, FROGL).r(7, 9, 4, 2, '#b8404a');
    b.ell(3, 23.6, 3.4, 2, FROGD).ell(3, 23, 3, 1.6, FROG).ell(15, 23.6, 3.4, 2, FROGD).ell(15, 23, 3, 1.6, FROG); drum(b, 4, 15, 10);
    stick(b, 3, 15, f === 2 ? 1 : 6, f === 2 ? 10 : 15); stick(b, 15, 15, f === 1 ? 16 : 12, f === 1 ? 10 : 15); b.r(2, 14, 3, 3, FROGL).r(14, 14, 3, 3, FROGL);
    if (f === 1) b.p(5, 12, GOLD).p(7, 12, GOLD); if (f === 2) b.p(11, 12, GOLD).p(13, 12, GOLD);
  }, beat];
  V.pz_frog = {
    l: [18, 27, (b, f) => {
      b.ell(12, 16.4, 5.6, 7, FROGD).ell(11.6, 16, 5.2, 6.6, FROG).ell(8.4, 18, 2, 4.4, BELLY).ell(14, 14, 2, 3, FROGL);
      b.ell(10, 3.6, 2.8, 2.8, FROG).ell(10.6, 7.6, 6.2, 4.6, FROGD).ell(10.2, 7.2, 5.8, 4.2, FROG).r(8, 4, 6, 1, FROGL).r(8, 2, 3, 3, '#ffffff'); if (f) b.r(8, 3, 3, 1, INK); else b.r(8, 2, 1, 3, INK);
      b.r(4, 9, 6, 1, FROGD).p(10, 8, FROGD).p(11, 10, '#ffa08a'); if (f) b.ell(9, 11.4, 3, 2.2, FROGL);
      b.ell(13, 23.6, 4.6, 2.2, FROGD).ell(12.6, 23, 4.2, 1.8, FROG).r(6, 24, 5, 1, FROGL); drum(b, 0, 15, 9);
      stick(b, 10, 15, f === 2 ? 2 : 3, f === 2 ? 8 : 15); stick(b, 11, 16, f === 1 ? 5 : 7, f === 1 ? 10 : 15); b.r(9, 14, 3, 3, FROGL);
      if (f) b.p(f === 1 ? 1 : 6, 13, GOLD).p(f === 1 ? 3 : 8, 12, GOLD);
    }],
    b: [18, 27, (b, f) => {
      drum(b, 4, 12, 10); stick(b, 3, 15, f === 2 ? 1 : 6, f === 2 ? 8 : 12); stick(b, 15, 15, f === 1 ? 16 : 12, f === 1 ? 8 : 12);
      b.ell(9, 17.4, 7.4, 7, FROGD).ell(8.8, 17, 7, 6.6, FROG).ell(6.4, 14.6, 2.6, 2.4, FROGL).p(9, 14, FROGD).p(11, 17, FROGD).p(7, 19, FROGD).r(10, 20, 2, 1, FROGD);
      b.ell(5, 3.6, 2.8, 2.8, FROG).ell(13, 3.6, 2.8, 2.8, FROG).ell(9, 7.6, 7.4, 4.6, FROGD).ell(8.8, 7.2, 7, 4.2, FROG).r(5, 5, 6, 1, FROGL).p(6, 9, FROGD).p(11, 10, FROGD);
      b.ell(3.4, 24, 3.8, 2, FROGD).ell(3.4, 23.4, 3.4, 1.6, FROG).ell(14.6, 24, 3.8, 2, FROGD).ell(14.6, 23.4, 3.4, 1.6, FROG).r(1, 15, 3, 3, FROGL).r(14, 15, 3, 3, FROGL);
    }],
  };

  // ---------- 春：会落花的桃树 ----------
  const BLO = ['#d85c86', '#f088a8', '#ffb2c8', '#ffdbe6'], BARK = '#7a5040', BARKL = '#a87258', BARKD = '#523328';
  // 一团团花绕着树干长：[朝哪个方向（圈）, 离树干多远, 多高（树根往上）, 多大]；四面都从这一张表转出来
  const PUFFS = [[0.02, 13, 40, 7], [0.16, 14, 46, 7], [0.29, 13, 38, 7], [0.43, 14, 45, 7], [0.56, 13, 39, 7], [0.7, 14, 47, 7], [0.86, 13, 41, 7], [0.1, 8, 54, 7], [0.35, 8, 55, 7], [0.6, 8, 54, 7], [0.85, 8, 56, 7], [0.22, 16, 33, 5], [0.55, 17, 34, 5], [0.93, 17, 36, 5], [0.45, 2, 61, 6], [0, 0, 48, 9]];
  const PETALS = Array.from({ length: 26 }, (_, i) => [G.hash2(i, 31), G.hash2(i, 57), G.hash2(i, 83)]);
  /** 桃树。turn 是转了几个四分之一圈；k 是碰了一下抖到哪儿（-1、0、1）。 */
  function peach(turn) {
    return (b, f) => {
      const k = f > 7 ? [1, -1, 1, -1, 1, 0, -1, 0][f - 8] : 0, X = 22, Y = 66, all = [];
      b.ell(X, 68, 15.4, 4.8, '#77778a').ell(X, 66.6, 13, 3.2, '#6b8a4a').ell(X, 66, 12.4, 2.8, '#8cb060');                                                                   // 一圈石头围着的土
      for (let i = 0; i < 12; i++) { const q = ((i + 0.5) / 12) * Math.PI * 2, x = Math.round(X + 14 * Math.cos(q)), y = Math.round(67.4 + 3.4 * Math.sin(q)); if (y > 65) b.r(x - 2, y - 1, 5, 4, '#a4a4b4').r(x - 2, y - 1, 5, 1, '#dcdce8').r(x - 2, y, 1, 2, '#c8c8d6').r(x + 2, y, 1, 3, '#77778a').r(x - 1, y + 3, 3, 1, '#77778a'); }
      for (let y = 32; y < 67; y++) { const w = y > 63 ? 8 : y > 59 ? 6 : y > 48 ? 5 : 4, q = Math.round(Math.sin((y - 32) / 9 + turn * 1.6) * 1.6); b.r(X - (w >> 1) + q, y, w, 1, BARK).p(X - (w >> 1) + q, y, BARKL).r(X + w - (w >> 1) - 1 + q, y, 1, 1, BARKD); if (y % 5 === 2) b.p(X + q, y, BARKD); }
      for (const [a, r, h, s] of PUFFS) { const q = (a + turn / 4) * Math.PI * 2; all.push([X + r * Math.sin(q), Y - h - (r * Math.cos(q)) * -0.28, r * Math.cos(q), s, a]); }
      all.sort((p, q) => p[2] - q[2]);
      for (const [x, y, z] of all) if (z > -6) b.line(X, 44, x, y + 3, z > 0 ? BARK : BARKD).line(X + 1, 44, x + 1, y + 3, BARKD);
      for (const [x0, y, z, s, a] of all) {
        const x = x0 + k * (0.6 + (66 - y) / 60), back = z < -4;
        b.ell(x, y, s, s * 0.86, back ? BLO[0] : BLO[1]).ell(x - 0.6, y - 0.8, s - 1, s * 0.86 - 1, back ? BLO[1] : BLO[2]); if (!back) b.ell(x - 1.6, y - 2, s * 0.56, s * 0.42, BLO[3]);
        for (let i = 0; i < 3; i++) { const u = G.hash2(Math.round(a * 100), i + 5), w = G.hash2(i + 9, Math.round(a * 100)), px = Math.round(x + (u - 0.5) * s * 1.5), py = Math.round(y + (w - 0.5) * s); if (back) b.p(px, py, BLO[2]); else b.p(px, py, '#e2486e').p(px - 1, py, '#fff4f8').p(px + 1, py, '#fff4f8').p(px, py - 1, '#fff4f8').p(px, py + 1, '#fff4f8'); }
        if (!back && s > 5) b.r(x + s * 0.5, y + s * 0.4, 2, 1, '#8cc060').p(x + s * 0.5 + 1, y + s * 0.4 - 1, '#b4dc80');
      }
      for (const [x, y] of [[12, 66], [15, 68], [18, 67], [27, 67], [31, 66], [24, 69], [13, 64], [33, 69], [9, 70], [29, 71]]) b.p(turn % 2 ? 43 - x : x, y, BLO[2]).p((turn % 2 ? 43 - x : x) + 1, y, BLO[3]);
    };
  }
  /** 落着的花瓣：平时零零星星，碰了一下落一大把。不描边。 */
  const fall = (b, f) => { const n = f > 7 ? 26 : 9, t2 = (f % 8) / 8; for (let i = 0; i < n; i++) { const [u, v, w] = PETALS[i], q = (t2 + v) % 1, x = 4 + u * 35 + Math.sin((q + w) * 7) * 2.4, y = 20 + q * 49; b.p(x, y, i % 3 ? BLO[3] : BLO[2]); if (i % 2) b.p(x + 1, y + (f + i) % 2, BLO[1]); } };
  FRONT.pz_tree = [44, 73, peach(0), (o, time) => (live(o, 1.6) ? 8 + Math.floor(o.t / 0.1) % 8 : Math.floor(time * 5) % 8), fall];
  V.pz_tree = { l: [44, 73, peach(1), null, fall], b: [44, 73, peach(2), null, fall], r: [44, 73, peach(3), null, fall] };

  // ---------- 夏：一缸碗莲 ----------
  const PAD_ = '#5a9a5c', PADL_ = '#96cc84', PADD_ = '#39704a', LOTUS = { p: '#ffc4d6', P: '#ff9cbc', d: '#e0648e', y: '#ffd850', w: '#fff0f6', g: '#5a9a5c' };
  const OPEN = Px.map(['....p....', '..p.w.p..', '.pwpwpwp.', 'pPwPyPwPp', '.dPPyPPd.', '..ddddd..'], LOTUS), BUD = Px.map(['..p..', '.pwP.', '.pwP.', 'pwPPd', '.PPd.', '..g..'], LOTUS);
  // 缸里的东西：[朝哪个方向（圈）, 离当中多远, 出水多高, 是什么]；四面从这一张表转出来
  const POND = [[0.05, 4.6, 0, 'pad'], [0.38, 5, 0, 'pad'], [0.7, 4.8, 0, 'pad'], [0.2, 3, 9, 'leaf'], [0.62, 4.4, 6, 'leaf'], [0.92, 1.6, 12, 'flower'], [0.47, 4, 4, 'small']];
  const pond = (turn) => (b, f, more) => {
    const shut = more === 'shut', X = 9, W = 15, wet = f > 1, all = POND.map(([a, r, h, k]) => { const q = (a + turn / 4) * Math.PI * 2; return [X + r * Math.sin(q) * 1.15, W + r * Math.cos(q) * 0.42, h, k]; }).sort((p, q) => p[1] - q[1]);
    for (let y = W; y < 28; y++) { const w = Math.round(y < 18 ? 17 : y < 23 ? 16 : 16 - (y - 22) * 1.2), x = Math.round(X - w / 2); b.r(x, y, w, 1, '#e8f2f6').r(x, y, 2, 1, '#ffffff').r(x + w - 3, y, 3, 1, '#b4ccd8'); }                                        // 青花缸
    b.r(1, 18, 16, 1, '#3f6cb0').r(3, 26, 12, 1, '#3f6cb0');
    for (let i = 0; i < 4; i++) { const x = 2 + ((i * 4 + turn * 3) % 14); if (turn % 2) b.r(x, 21, 3, 1, '#3f6cb0').p(x - 1, 22, '#3f6cb0').p(x + 3, 22, '#3f6cb0').p(x + 1, 23, '#7aa4dc'); else b.r(x, 20, 2, 2, '#3f6cb0').p(x + 2, 22, '#7aa4dc').p(x - 1, 22, '#7aa4dc').p(x, 23, '#3f6cb0'); }
    b.ell(X, W, 8.6, 3.4, '#b4ccd8').ell(X, W - 0.4, 8.4, 3, '#ffffff').ell(X, W, 7.4, 2.4, '#2f6a80').ell(X, W + 0.3, 6.8, 1.8, '#4f94a4');
    if (wet) { const r = (f - 1) * 1.6; b.ell(X + 2, W + 0.4, r + 1.4, r * 0.4 + 0.6, '#c4ecf4').ell(X + 2, W + 0.4, r + 0.4, r * 0.4, '#4f94a4'); }
    for (const [x, y, h, k] of all) {
      if (k === 'pad') { b.ell(x, y + 0.6, 3.4, 1.4, PADD_).ell(x, y, 3.2, 1.3, PAD_).p(x - 1, y - 1, PADL_).p(x, y - 1, PADL_).p(x + 1, y, PADD_); continue; }
      b.line(x, y, x, y - h, PADD_);
      if (k === 'leaf') b.ell(x, y - h, 4, 2.2, PADD_).ell(x, y - h - 0.6, 3.8, 1.9, PAD_).ell(x - 0.8, y - h - 1, 2, 0.9, PADL_).p(x, y - h, PADD_);
      else if (k === 'small') b.ell(x, y - h, 1.8, 2.2, '#e0648e').ell(x - 0.4, y - h - 0.4, 1.3, 1.8, '#ff9cbc').p(x - 1, y - h - 1, '#ffc4d6');
      else if (shut) b.put(BUD, Math.round(x) - 2, Math.round(y - h) - 4); else b.put(OPEN, Math.round(x) - 4, Math.round(y - h) - 4);
    }
    if (wet) { const [x, y] = [[13, 9], [15, 7], [16, 10], [15, 13]][f - 2]; b.ell(x, y, 2, 1.4, '#ff7a4a').p(x - 1, y - 1, '#ffb08a').p(x - (f < 4 ? 3 : -2), y + (f < 4 ? 1 : -2), '#ffb08a').p(x + (f < 4 ? 1 : -1), y, INK); b.p(11, 12, '#e4f8fc').p(16, 12, '#e4f8fc'); }      // 底下那条小鱼跳了一下
  };
  FRONT.pz_lotus = [18, 28, pond(0), (o, time) => (live(o, 0.9) ? 2 + Math.min(3, Math.floor(o.t / 0.2)) : 0)];
  VARY.pz_lotus = (s) => (s && (s.clock >= 18 || s.clock < 6) ? 'shut' : 'open');
  V.pz_lotus = { l: [18, 28, pond(1)], b: [18, 28, pond(2)], r: [18, 28, pond(3)] };

  // ---------- 夏：西瓜船 ----------
  const RIND = '#4f9a48', RINDL = '#8cc870', RINDD = '#2c6a38', FLESH = '#ff5a5c', FLESHL = '#ff9a90', SEA = '#5aa8cc', SEAL = '#c4ecf6';
  const DUCK = ['...ww...', '..wwwb..', '..yyy...', '.ykyyy..', 'ooyyyy..', '..yyyyyy', '.yyyyyYy', '..YYYYY.'], DYE = { w: '#ffffff', b: '#5a8ad0', y: '#ffd84a', Y: '#e8a82c', k: PAL.line, o: '#ff8a3c' };
  /** 一叶船晃到第 k 帧：两头一起一伏，当中不动。画好了整张按列挪。 */
  const heave = (b, w, h, k, fn) => { const q = Px.brush(w, h); fn(q); if (!k) { b.put(q.c, 0, 0); return; } const c = Px.brush(w, h); for (let x = 0; x < w; x++) c.g.drawImage(q.c, x, 0, 1, h, x, Math.round((x - w / 2) / (w / 2) * 1.6 * (k === 1 ? 1 : -1)), 1, h); b.put(c.c, 0, 0); };
  const ripples = (b, cx, y, r) => { b.ell(cx, y, r, 2.4, SEA).ell(cx, y - 0.6, r - 1, 1.6, '#7cc4e0'); for (let x = cx - r + 3; x < cx + r - 3; x += 6) b.r(x, y - 1, 3, 1, SEAL).r(x + 2, y + 1, 3, 1, SEAL); };
  const rockme = (o, time) => (live(o, 2.4) ? [1, 0, 2, 0][Math.floor(o.t / 0.28) % 4] : 0);
  FRONT.pz_melon = [32, 32, (b, f) => {
    ripples(b, 16, 29, 16);
    heave(b, 32, 32, f, (q) => {
      q.r(17, 1, 2, 18, '#e0b070').r(17, 1, 1, 18, '#f8dca4').r(17, 1, 2, 2, RED);                                                                                  // 筷子当桅杆
      for (let y = 4; y < 17; y++) { const w = Math.round(10 * Math.sin((y - 2) / 16 * Math.PI)); q.r(19, y, w, 1, PAD_).p(19 + w - 1, y, PADD_).p(19, y, PADL_); }
      q.line(19, 10, 27, 9, PADL_).line(21, 10, 24, 6, PADL_).line(21, 10, 24, 14, PADL_);                                                                            // 叶子当帆
      q.ell(16, 21.4, 14.6, 7.2, RINDD).ell(15.8, 21, 14.2, 6.8, RIND); for (const x of [4, 9, 14, 19, 24, 28]) q.line(x, 20, x + (x < 15 ? 2 : -2), 27, RINDD).line(x + 1, 20, x + (x < 15 ? 3 : -1), 26, RINDL);
      q.ell(16, 18.4, 14.8, 3.8, RINDL).ell(16, 18, 14, 3.4, '#f4fbe0').ell(16, 18.2, 12.8, 2.8, FLESH).ell(13, 17.6, 7, 1.4, FLESHL);
      for (const [x, y] of [[13, 18], [20, 17], [23, 19], [26, 18], [17, 20], [11, 20]]) q.p(x, y, '#3a2028');
      q.r(17, 14, 2, 5, '#e0b070').r(17, 14, 1, 5, '#f8dca4'); q.put(Px.map(DUCK, DYE), 3, 10);
    });
  }, rockme];
  /** 船头冲着这边或那边：near 是小鸭子坐在跟前那一头。 */
  const melonEnd = (near) => (b, f) => {
    const k = f === 1 ? 1 : f === 2 ? -1 : 0, X = 9 + k, duck = Px.map(near ? ['..ww..', '.wwwb.', '.yyyy.', 'ykyyky', '.yooy.', 'yyyyyy', 'yYyyYy', '.YYYY.'] : ['..ww..', '.bwww.', '.yyyy.', 'yyyyyy', 'yyyyyy', 'yyyyyy', 'yYyyYy', '..YY..'], DYE);
    ripples(b, 9, 45, 9); b.ell(X, 34, 8.4, 12, RINDD).ell(X, 33.4, 8, 11.6, RIND); for (const x of [-6, -2, 2, 6]) b.line(X + x, 34, X + x * 0.7, 45, x > 0 ? RINDD : RINDL);
    b.ell(X, 26, 8.2, 13, RINDL).ell(X, 25.6, 7.6, 12.4, '#f4fbe0').ell(X, 25.6, 6.6, 11.2, FLESH).ell(X - 1.6, 23, 2.6, 7, FLESHL); for (const [x, y] of [[-3, 20], [3, 18], [4, 26], [-4, 29], [2, 33], [-1, 24]]) b.p(X + x, y, '#3a2028');
    if (!near) b.put(duck, X - 6, 10); b.r(X, 4, 2, 22, '#e0b070').r(X, 4, 1, 22, '#f8dca4').r(X, 4, 2, 2, RED);
    for (let y = 7; y < 20; y++) { const w = Math.round(3.4 * Math.sin((y - 5) / 16 * Math.PI)); b.r(X + 2, y, w, 1, PAD_).p(X + 1 + w, y, PADD_); } b.line(X + 2, 9, X + 3, 17, PADL_);
    if (near) b.put(duck, X - 3, 28);
  };
  V.pz_melon = { l: [18, 48, melonEnd(false)], r: [18, 48, melonEnd(true)] };

  // ---------- 夏：乌篷小船 ----------
  const HULL = '#5a4238', HULLL = '#8a6a54', HULLD = '#3a2a2c', MAT = '#4a4450', MATL = '#7c7488', MATD = '#332e3a', DECK = '#c8965c', DECKL = '#e6bc80';
  const lampion = (b, x, y, on) => b.r(x + 1, y - 2, 1, 2, WOODD).r(x, y, 3, 5, on ? '#ffe9a0' : '#ffdc80').r(x, y, 3, 1, RED).r(x, y + 4, 3, 1, RED).p(x + 1, y + 2, '#fffbe4').p(x + 1, y + 5, GOLD);
  const rowing = (o, time) => (o.busy || live(o, 2) ? [0, 1, 0, 2][Math.floor(time * 1.7) % 4] : 0);
  const GUNWALE = (x) => 33 - Math.round(Math.max(0, Math.abs(x - 23) - 12) ** 1.5 * 0.27);                                                                     // 船帮这一列有多高：两头翘
  /** 横着的船。only 是只要船帮子（挡在人前头的），back 是从那一面看。 */
  const hull = (back, only) => (b, f) => {
    if (!only) ripples(b, 23, 51, 23);
    heave(b, 46, 55, f, (q) => {
      if (!only) {
        for (let x = 2; x < 44; x++) { const y = GUNWALE(x); q.r(x, y - 3, 1, 5, DECK).p(x, y - 3, HULLL).p(x, y - 2, DECKL); }                                                              // 舱板
        if (back) q.line(41, 24, 45, 46, WOODL).line(42, 24, 46, 46, WOOD); else q.line(4, 20, 0, 44, WOODL).line(5, 20, 1, 44, WOOD);                                                         // 一支橹
        for (let y = 10; y < 34; y++) { const w = y < 12 ? 20 : y < 14 ? 23 : 24, x = 23 - (w >> 1); q.r(x, y, w, 1, y < 13 ? '#9a92a8' : y < 17 ? MATL : y < 27 ? MAT : MATD); }                   // 乌篷：顶上亮，往下一层层暗
        for (const y of [16, 20, 24, 28, 32]) q.r(11, y, 24, 1, y < 20 ? MAT : MATD); for (let y = 13; y < 33; y++) for (let x = 12; x < 34; x++) if ((x + (y >> 2) * 3) % 6 === 0 && y % 4) q.p(x, y, y < 17 ? '#b4acc0' : y < 25 ? MATL : '#5e5668');
        for (const x of [11, 19, 26, 34]) q.r(x, x % 2 ? 12 : 11, 1, 22, x < 12 ? BAML : BAMD);
        if (!back) { q.r(20, 19, 6, 8, HULLD).r(21, 20, 4, 6, f ? '#fff0b0' : '#ffdc80').r(23, 20, 1, 6, HULLD).r(20, 22, 6, 1, HULLD); }                                                      // 篷上一扇亮着的小窗
        lampion(q, back ? 7 : 36, 13, f); q.r(back ? 7 : 35, 10, 4, 1, BAMD);
      }
      for (let x = 1; x < 45; x++) {                                                                                                                                                      // 船帮
        const y = GUNWALE(x), d = Math.abs(x - 23), end = Math.round(49 - Math.max(0, d - 14) ** 1.6 * 0.36);
        if (end > y) q.r(x, y, 1, end - y, HULL).r(x, y, 1, 2, HULLL).p(x, y, '#b08c70').r(x, end - 2, 1, 2, HULLD); if (d < 18 && end - y > 9) q.p(x, y + 5, HULLD).p(x, y + 10, HULLD);
      }
      for (const x of [9, 16, 23, 30, 37]) q.p(x, GUNWALE(x) + 7, HULLL); q.r(1, GUNWALE(1), 2, 3, RED).r(43, GUNWALE(43), 2, 3, RED);
      if (!back) q.r(20, 38, 7, 5, PAPER).r(20, 38, 7, 1, '#e4d6bc').r(22, 39, 3, 1, RED).r(23, 40, 1, 2, RED).p(21, 41, RED).p(25, 41, RED);                                                      // 船帮上贴一张红字
    });
    for (const x of [14, 26]) b.r(x, 50, 5, 1, SEAL).r(x + 2, 52, 5, 1, SEAL);
    const side = back ? 38 : 8; b.ell(side, 51.4, 6, 2.2, PADD_).ell(side, 51, 5.6, 1.9, PAD_).ell(side - 1.4, 50.6, 3, 0.9, PADL_).ell(46 - side, 52.4, 4.6, 1.8, PADD_).ell(46 - side, 52, 4.2, 1.5, PAD_).p(45 - side, 51, PADL_); b.put(OPEN, side - 1, 46);      // 水边两片荷叶、一朵花
  };
  /** 竖着的船：船头冲着人，篷在当中，前后各坐得下一个。part 是只画挡住哪个人的那一截：1 跟前船头的帮子，2 篷和它跟前的。 */
  const along = (part) => (b, f) => {
    const k = f === 1 ? 1 : f === 2 ? -1 : 0, X = 16 + k, HALF = (y) => (y < 14 ? 3 + (y - 3) * 0.75 : y < 52 ? 11.4 + Math.min(1.6, (y - 14) * 0.08) : 13 - Math.max(0, y - 52) ** 1.35 * 0.36);
    if (!part) { ripples(b, 16, 66, 15); b.ell(16, 30, 15.4, 30, SEA).ell(16, 30, 14, 29, '#7cc4e0'); for (const [x, y] of [[2, 14], [28, 20], [1, 34], [29, 42], [2, 52], [28, 58]]) b.r(x, y, 3, 1, SEAL); }
    const board = (y0, y1) => { for (let y = y0; y < y1; y++) { const h = HALF(y); b.r(X - h, y, h * 2, 1, HULL).r(X - h, y, 2, 1, HULLL).r(X + h - 2, y, 2, 1, HULLD); if (h > 4) b.r(X - h + 2, y, h * 2 - 4, 1, y % 4 ? DECK : '#a87844').p(X - h + 2, y, DECKL); } };
    if (!part) { board(3, 62); b.r(X - 2, 1, 4, 3, RED); }
    if (part !== 1) {
      for (let y = 17; y < 46; y++) { const w = y < 19 ? 18 : y < 22 ? 22 : 24; b.r(X - w / 2, y, w, 1, y < 21 ? MATL : MAT).p(X - w / 2, y, MATL).p(X + w / 2 - 1, y, MATD); }                      // 篷顶
      for (const y of [22, 26, 30]) b.r(X - 12, y, 24, 1, y % 4 ? MATD : BAMD); for (let y = 19; y < 33; y++) for (let x = -10; x < 11; x++) if ((x + 20 + (y >> 1) * 2) % 5 === 0) b.p(X + x, y, '#8a8296');
      b.r(X - 12, 32, 24, 1, BAML); b.r(X - 10, 33, 20, 13, HULLD).ell(X, 38, 9, 6, '#3a2a2c').r(X - 9, 36, 18, 10, f ? '#a8683c' : '#985c36').ell(X, 41, 6, 5, f ? '#f0b464' : '#e0a050').r(X - 9, 44, 18, 2, '#c8465a').r(X - 9, 44, 18, 1, '#e87a88');
      for (const s of [-12, 10]) b.r(X + s, 32, 2, 14, s < 0 ? BAML : BAMD); lampion(b, X - 1, 35, f);
      board(46, 62);
    }
    for (let y = 56; y < 68; y++) { const h = Math.max(1.5, 12.4 - Math.max(0, y - 57) ** 1.5 * 0.34); b.r(X - h, y, h * 2, 1, HULL).r(X - h, y, 2, 1, HULLL).r(X + h - 2, y, 2, 1, HULLD); if (y === 56) b.r(X - h, y, h * 2, 1, '#b08c70'); if (y === 60) b.r(X - h + 1, y, h * 2 - 2, 1, HULLD); }
    b.r(X - 2, 54, 4, 4, RED).r(X - 2, 54, 4, 1, '#ff9a90').r(X - 2, 61, 4, 3, PAPER).p(X - 1, 62, RED).p(X, 62, RED); b.r(4, 68, 6, 1, SEAL).r(20, 69, 6, 1, SEAL);
  };
  const LIFT = [[0, 0], [0, 1], [0, -1]], DROP = [[0, 0], [0, -1], [0, 1]], BOB = [[0, 0], [1, 0], [-1, 0]];
  FRONT.pz_boat = [46, 55, hull(false), rowing];
  V.pz_boat = {
    l: [32, 71, along(0)], b: [46, 55, hull(true)],
    sit: { f: [-15, 21, [46, 55, hull(false, true)], DROP], l: [0, 55, [32, 71, along(2)], BOB], b: [15, 21, [46, 55, hull(true, true)], LIFT] },
    mate: { f: [15, 21, [46, 55, hull(false, true)], LIFT], l: [0, 16, [32, 71, along(1)], BOB], b: [-15, 21, [46, 55, hull(true, true)], DROP] },
  };

  // ---------- 大堂里的四样 ----------
  const JAR = '#5f8f9a', LEAFY = '#6fb55a', FRUIT = (b, x, y, r, c) => b.ell(x, y, r, r, dim(c, 0.2)).ell(x - 0.3, y - 0.3, r - 0.5, r - 0.5, c).p(x - 1, y - 1, lit(c, 0.5));
  /** 一面风筝：k 是往哪边飘。 */
  const KITES = {
    swallow: ['..rrr..........rrr..', '.rwwwrr..kk..rrwwwr.', '.rwbbwwrkkkkrwwbbwr.', '..rrwbwwkykywwbwrr..', '....rrrrkkkkrrrr....', '.......rwwwwr.......', '.......rwbbwr.......', '......rwwrrwwr......', '.....rwwr..rwwr.....', '.....rrr....rrr.....'],
    butterfly: ['.oo.......oo.', 'oyyo.k.k.oyyo', 'oyryo.k.oyryo', '.oyyyokoyyyo.', '..oooPkPooo..', '.oPPPokoPPPo.', '.oPyPo.oPyPo.', '..ooo...ooo..'],
    fish: ['...ooooo....r', '..oyyyyyo..rr', '.oywwyyyyorr.', 'oyykwyoyyyrr.', 'oyywwyyoyyrr.', '.oyyyyyyyorr.', '..oyyyyyo..rr', '...ooooo....r'],
  };
  const PAINT = { r: '#d8403a', w: '#fffaf0', b: '#3f6cb0', k: '#3a2a36', y: '#ffd24a', o: '#e8783a', P: '#c86ab0' };
  G.BazaarArt.hall({
    /** 一树桂花：栽在青瓷盆里，底下落着几点金黄。 */
    osmanthus: (k, f) => {
      const b = Px.brush(28, 42);
      b.line(13, 32, 12, 18, WOODD).line(14, 32, 13, 18, WOOD).line(15, 32, 14, 18, WOODD).line(13, 24, 7, 16, WOODD).line(14, 23, 21, 15, WOODD);
      for (const [x, y, r] of [[8, 16, 6], [20, 16, 6.4], [14, 18, 6], [6, 10, 5], [22, 10, 5], [14, 6, 6], [10, 9, 6], [18, 9, 6], [14, 13, 6.4]]) b.ell(x, y, r, r * 0.82, '#2c5a3a').ell(x - 0.5, y - 0.8, r - 1, r * 0.82 - 1, '#3f7f4c').ell(x - 1.4, y - 1.8, r * 0.5, r * 0.36, '#6fae62');
      for (let i = 0; i < 34; i++) { const q = i * 2.4, r = Math.sqrt((i + 0.5) / 34), x = Math.round(14 + 11.4 * r * Math.cos(q)), y = Math.round(11.6 + 9 * r * Math.sin(q)); b.p(x, y, '#ffb52e').p(x + 1, y, '#ffd65a').p(x, y + 1, '#f09a20'); if (i % 3 === f) b.p(x + 1, y - 1, '#fff3b0'); }
      b.r(8, 32, 12, 1, lit(JAR, 0.5)).r(7, 33, 14, 1, lit(JAR, 0.3)).r(8, 34, 12, 6, JAR).r(8, 34, 2, 6, lit(JAR, 0.3)).r(18, 34, 2, 6, dim(JAR, 0.25)).r(9, 40, 10, 1, dim(JAR, 0.35)).r(11, 35, 6, 4, RED).r(12, 36, 4, 1, GOLD).r(13, 37, 2, 1, GOLD);
      const c = Px.brush(30, 44); c.put(Px.out(b), 0, 0);
      for (const [x, y] of [[3, 41], [6, 43], [23, 42], [26, 40], [f ? 4 : 25, f ? 30 : 32], [f ? 24 : 5, f ? 36 : 25]]) c.p(x, y, '#ffc53a').p(x + 1, y, '#ffe27a');
      return c.c;
    },
    /** 冰雕小船：整块冰刻的，搁在铺蓝布的木座上。 */
    iceboat: (k, f) => {
      const b = Px.brush(18, 32);
      b.r(2, 22, 14, 2, '#4f6cc0').r(2, 22, 14, 1, '#8fa6ec').r(3, 24, 12, 4, '#4f6cc0').r(3, 27, 12, 1, '#33488c').p(4, 25, '#ffe9a0').p(8, 25, '#ffe9a0').p(12, 25, '#ffe9a0').r(3, 28, 3, 3, WOOD).r(12, 28, 3, 3, WOOD).r(3, 28, 1, 3, WOODL).r(12, 28, 1, 3, WOODL);
      for (let y = 15; y < 22; y++) { const w = y < 17 ? 16 : 16 - (y - 16) * 1.6; b.r(9 - w / 2, y, w, 1, y < 17 ? ICEL : y < 20 ? ICE : mix(ICE, ICED, 0.6)); }
      b.r(1, 12, 3, 4, ICE).r(1, 12, 1, 4, ICEL).r(0, 11, 2, 2, ICEL).r(14, 13, 3, 3, ICE).r(16, 13, 1, 3, ICED).r(4, 18, 10, 1, ICED).r(5, 20, 8, 1, '#ffffff').p(6, 17, ICED).p(9, 17, ICED).p(12, 17, ICED);
      b.r(9, 1, 1, 14, ICED).r(8, 1, 1, 14, ICEL);
      for (let y = 2; y < 14; y++) { const w = Math.round(6.4 * Math.sin((y + 1) / 15 * Math.PI)), q = Math.round(4 * Math.sin(y / 14 * Math.PI)); b.r(10, y, w, 1, y % 3 ? ICE : ICEL).p(9 + w, y, ICED); if (y > 3) b.r(8 - q, y, q, 1, y % 3 ? '#dcf3fa' : '#ffffff'); }
      b.r(9, 0, 4, 2, RED);
      const c = Px.brush(20, 34); c.put(Px.out(b), 0, 0); for (const [x, y] of f ? [[15, 5], [4, 18]] : [[6, 7], [16, 16]]) c.p(x, y, '#ffffff').p(x - 1, y, '#ffffff').p(x + 1, y, '#ffffff').p(x, y - 1, '#ffffff').p(x, y + 1, '#ffffff');
      return c.c;
    },
    /** 冰盆：铜盆里堆着冰，镇着西瓜、桃子、李子。冷气一缕一缕往外漫。 */
    icebowl: (k, f) => {
      const b = Px.brush(20, 20);
      for (const [x, y, w] of [[4, 6, 5], [11, 5, 5], [8, 3, 5], [2, 9, 4], [14, 8, 4]]) b.r(x, y, w, 5, ICE).r(x, y, w, 1, '#ffffff').r(x, y, 1, 5, ICEL).r(x + w - 1, y + 1, 1, 4, ICED);
      for (let i = 0; i < 5; i++) b.r(6 - i * 0.5, 4 + i, 2 + i, 1, FLESH); b.r(3, 9, 7, 1, '#f4fbe0').r(3, 10, 7, 1, RIND).p(6, 7, INK).p(5, 8, INK).p(7, 8, INK);
      FRUIT(b, 12, 8.4, 2.6, '#ffa890'); FRUIT(b, 16, 9.6, 2, '#8a5ac0'); FRUIT(b, 10, 10, 1.8, '#ffd24a'); b.r(12, 5, 2, 1, LEAFY);
      b.r(1, 11, 18, 2, '#f0c050').r(1, 11, 18, 1, '#ffe9a0').r(2, 13, 16, 3, '#c8902c').r(2, 13, 2, 3, '#f0c050').r(15, 13, 3, 3, '#9a6418').r(4, 16, 12, 1, '#9a6418').r(4, 17, 2, 2, '#9a6418').r(14, 17, 2, 2, '#9a6418'); for (let x = 5; x < 15; x += 3) b.p(x, 14, '#ffe9a0').p(x + 1, 14, '#9a6418');
      const c = Px.brush(22, 22), v = 'rgba(236,248,255,0.7)'; c.put(Px.out(b), 0, 0); c.r(f ? 1 : 2, 13, 4, 1, v).r(f ? 0 : 1, 14, 3, 1, v).r(f ? 17 : 16, 13, 4, 1, v).r(f ? 19 : 18, 15, 3, 1, v).r(f ? 8 : 6, 1, 3, 1, v);
      return c.c;
    },
    /** 一墙风筝：一根绳上拴着五只，轻轻地晃。 */
    kites: (k, f) => {
      const b = Px.brush(86, 24), at = (n) => Math.round(1 + 4 * Math.sin(n / 85 * Math.PI)), put = (id, x, y) => { b.line(x, at(x), x, y, '#c89a58'); const c = Px.out(Px.map(KITES[id], PAINT)); b.put(c, x - (c.width >> 1), y); };
      for (let x = 0; x < 86; x++) b.r(x, at(x), 1, 1, x % 3 ? '#e8cf90' : '#a87a40');
      const tail = (x, y, c) => { for (let i = 0; i < 6; i++) b.p(x + ((i + f) % 4 < 2 ? 0 : 1), y + i, i % 2 ? c : '#fffaf0'); };
      tail(9, 14, '#e8783a'); tail(76, 15, '#c86ab0'); tail(28, 15, '#d8403a'); tail(59, 15, '#ffd24a');
      put('fish', 10, 5 + f); put('butterfly', 28, 7 - f); put('swallow', 44, 7 + f); put('fish', 60, 7 - f); put('butterfly', 76, 6 + f);
      return b.c;
    },
  });

  A.add(FRONT, VARY);
  A.sides(V);
})(globalThis.G = globalThis.G || {});
