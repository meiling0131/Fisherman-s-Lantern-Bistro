// 泡在池子里的人（头顶一块手巾，脸上看得出舒坦几分）、头顶的热气花、水温条、蛋篮、药包；半夜来偷泡的八样小家伙。晚到的。
// 泡着的都是「露在水面上的那一截」：图的底边就是水面，摆的时候底边对着人的脚。什么时候画哪张见 view/bathshow.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.BathArt;
  const memo = Px.memo(), { out } = Px, { lit, dim, mix } = C, LINE = PAL.line;

  // ---------- 人 ----------

  A.PO = { skin: 1, hair: 4, style: 'bun', shirtColor: '#8b6fc0', pantsColor: '#5f4a8a', cut: 'dress', apron: true };      // 守温泉的温婆婆
  // 脸上：[x, y] 是哪几个点，图里左眼在 (5, 10–11)、右眼在 (10, 10–11)
  const FACE = {
    bliss: { eyes: [[4, 11], [5, 10], [6, 11], [9, 11], [10, 10], [11, 11]], mouth: [[7, 13], [8, 13]], red: 0.55 },      // 眯起来笑
    good: { eyes: [[4, 11], [5, 11], [6, 11], [9, 11], [10, 11], [11, 11]], mouth: [[7, 13], [8, 13]], red: 0.4 },       // 闭着眼
    so: { mouth: [[7, 13], [8, 13]], red: 0.2 },
    cold: { eyes: [[4, 10], [5, 11], [6, 11], [9, 11], [10, 11], [11, 10]], teeth: true, red: 0, tint: '#b4cdf0', k: 0.3 },
    hot: { eyes: [[4, 10], [5, 11], [4, 12], [11, 10], [10, 11], [11, 12]], mouth: [[7, 13], [8, 13], [7, 14], [8, 14]], red: 0.9, tint: '#f0705a', k: 0.34 },
  };
  A.FACE = FACE;
  // 来过的人各有各的长相，画过就全留着会越攒越多：只留最近这么多张
  const KEEP = 160, kept = new Map();
  const recent = (key, make) => { const c = kept.get(key) || make(); kept.delete(key); kept.set(key, c); if (kept.size > KEEP) kept.delete(kept.keys().next().value); return c; };
  /** 泡着的一位：肩膀以上。look 是平时的长相，mood 见 FACE，f 是喘气的那一下。18 × 21，水面在最底下一排。 */
  A.bather = (look, mood, f = 0) => {
    const who = Object.assign({}, look, { hat: '', cape: '', pin: '', suit: '', print: null });
    return recent(`${JSON.stringify([who.skin, who.hair, who.style, who.beard])}:${mood}:${f}`, () => {
      const b = Px.brush(18, 21), head = S.char(who).down[0], q = FACE[mood] || FACE.so, base = PAL.skin[(who.skin || 0) % PAL.skin.length], skin = q.tint ? mix(base, q.tint, q.k) : base, low = dim(skin, 0.22), y0 = 1 - f, twin = who.style === 'twin', bun = who.style === 'bun';
      b.r(4, 16, 10, 5, LINE).r(3, 17, 12, 4, LINE).r(2, 18, 14, 3, LINE).r(5, 16, 8, 5, skin).r(4, 17, 10, 4, skin).r(3, 18, 12, 3, skin).r(13, 18, 2, 3, low).r(12, 17, 1, 4, low).r(6, 16, 6, 1, low).r(6, 19, 2, 1, low).r(10, 19, 2, 1, low);      // 肩膀、锁骨
      b.g.drawImage(head, 0, 0, 16, 15, 1, y0 + 1, 16, 15);
      const put = (pts, col) => { for (const [x, y] of pts) b.p(x + 1, y + y0 + 1, col); };
      if (q.eyes) { put([[5, 10], [5, 11], [10, 10], [10, 11]], skin); put(q.eyes, LINE); }
      if (q.red) put([[3, 12], [4, 12], [11, 12], [12, 12]], mix(base, '#e8604a', q.red));
      if (q.teeth) { put([[6, 13], [7, 13], [8, 13], [9, 13]], LINE); put([[6, 14], [8, 14]], '#ffffff'); put([[7, 14], [9, 14]], LINE); } else put(q.mouth, mix(base, '#a83a3a', 0.72));
      if (q.tint) for (let x = 5; x <= 12; x++) for (let y = 9; y <= 14; y++) { const d = b.g.getImageData(x, y + y0 + 1, 1, 1).data; if (C.rgb2hex(d[0], d[1], d[2]) === base) b.p(x, y + y0 + 1, skin); }
      const [tx, tw, ty] = twin ? [5, 8, y0 + 4] : [4, 10, y0 + (bun ? 2 : 4)];                        // 叠好的手巾，搭在头顶上，一边垂下来一点
      b.r(tx + 1, ty - 1, tw - 2, 1, LINE).r(tx, ty, tw, 3, LINE).r(tx + 1, ty, tw - 2, 1, '#ffffff').r(tx + 1, ty + 1, tw - 2, 1, '#d3e4f0').r(tx + 1, ty + 2, tw - 2, 1, '#ffffff').r(tx + tw - 4, ty, 1, 3, '#7fbfe0').r(tx + tw - 1, ty + 1, 1, 3, '#ffffff').r(tx + tw, ty, 1, 4, LINE).p(tx + tw - 1, ty + 4, LINE);
      return b.c;
    });
  };
  /** 换好了、还没下水的，起来了的：一身白底蓝边的浴衣。 */
  A.wrap = (look) => Object.assign({}, look, { hat: '', cape: '', pin: '', suit: '', sleeve: look.sleeve === 'bare' ? 'bare' : '', print: null, apron: false, cut: 'robe', shirtColor: '#eef3fa', pantsColor: '#a9c4e2' });
  /** 身子没进水的那一圈：水面漫过肩膀，荡开一道细纹。26 × 8，正中 (13, 4) 对着人的脚。 */
  A.ripple = (f, herb) => memo(`ripple:${f}:${herb || ''}`, () => {
    const b = Px.brush(26, 8), cols = A.HERB[herb] || A.WATER, r = 6.5 + f;
    b.g.globalAlpha = 0.62; b.r(5, 2, 16, 2, cols[1]).r(4, 4, 18, 2, cols[1]); b.g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) { const k = (i + 0.5 - 13) / (r + 2.5); if (Math.abs(k) >= 1) continue; const y = Math.sqrt(1 - k * k) * 3.2; b.p(i, 4 + y, cols[0]); if (Math.abs(k) > 0.62) b.p(i, 4 - y * 0.6, cols[0]); }
    return b.c;
  });

  /** 头顶的三朵热气花：开了几朵。没开的是小花苞。 */
  A.flowers = (n) => memo('fl' + n, () => {
    const b = Px.brush(23, 7);
    for (let i = 0; i < 3; i++) {
      const x = 1 + i * 8, open = i < n;
      if (open) b.r(x + 2, 0, 2, 6, '#ff9ab0').r(x, 2, 6, 2, '#ff9ab0').r(x + 1, 1, 4, 4, '#ffc4d0').r(x + 2, 2, 2, 2, '#ffd65a');
      else b.r(x + 2, 2, 2, 2, '#e8e0da').p(x + 2, 4, '#8fae7a').p(x + 3, 4, '#8fae7a');
    }
    return out(b);
  });

  // ---------- 半夜的小家伙 ----------
  // 都是正脸、闭着眼、顶着点什么。k 眼睛嘴巴，t T 手巾，其余各写各的颜色

  const T = { t: '#ffffff', T: '#cfe0ee', k: LINE, p: '#f29aa0' };
  const HEADS = {
    hedgehog: {
      ink: { B: '#7a563e', b: '#b0855c', c: '#f6e2c0', d: '#e4c69a', O: '#f28a2e', o: '#ffc06a', g: '#5f9a45', G: '#3f7a35' },
      rows: ['.......gGg........', '.....OOgOOO.......', '....OooOOOOO......', '....OoOOOOOO......', '..b..OOOOOO..b....', '.bBbBBbBBbBBbBb...', 'bBBbBBBbBBBbBBBb..', 'BBbBBbBBBbBBBbBB..', 'BbBccccccccccBbB..', 'BBccccccccccccBB..', 'BckccccccccccckB..', 'BcckkccccccckkcB..', 'BpccccckkcccccpB..', 'BBcccccddcccccBB..', '.BBccccccccccBB...'],
    },
    rabbit: {
      ink: { w: '#ffffff', s: '#dfe4ee', P: '#f7b4bc' },
      rows: ['..www.......www...', '..wPw.......wPw...', '..wPw.......wPw...', '..wPwtttttttwPw...', '..wPwTTTTTTTwPw...', '..wwwtttttttwww...', '...wwwwwwwwwww....', '..wwwwwwwwwwwww...', '.wwwwwwwwwwwwwws..', '.wkwwwwwwwwwkwws..', '.wwkkwwwwwkkwwws..', '.wpwwwwppwwwwpws..', '.wwwwwkwwkwwwwws..', '..wwwwwwwwwwwss...'],
    },
    deer: {
      ink: { a: '#e8cfa0', A: '#b8935c', b: '#d6985a', d: '#b87a42', c: '#fbeed8', w: '#fff6e4', P: '#f2b48c' },
      rows: ['.a.............a..', '.aa.a.......a.aa..', '..aaA.......Aaa...', '...aA.......Aa....', '...aA.......Aa....', 'bbb.bbbbbbbbb.bbb.', 'bPPbbtttttttbbPPb.', '.bbbbTTTTTTTbbbb..', '...bbwbbbbbwbb....', '...bbbbbbbbbbb....', '..bkbbbbbbbbbkb...', '..bbkkbbbbbkkbb...', '..bpbbccccccbpb...', '...bbcckkkccbb....', '....dcccccccd.....'],
    },
    monkey: {
      ink: { f: '#a8917c', F: '#86705e', h: '#c8b49c', r: '#ee8a78', R: '#d86a5c' },
      rows: ['.....ttttttttt....', '.....tTTTTTTTt....', '.....ttttttttt....', '...hhhhhhhhhhhhh..', '..hfffffffffffffF.', '.hfffffffffffffffF', '.ffffrrrrrrrrrfffF', 'rffrrrrrrrrrrrrffr', 'rffrkrrrrrrrrkrffr', '.ffrrkkrrrrkkrrffF', '.fRrrrrRRRrrrrrRF.', '..ffrrrrrrrrrrrF..', '..fffrrkkkkrrrFF..', '...hffrrrrrrfFF...', '..hffffffffffffF..'],
    },
    badger: {
      ink: { w: '#f6f2ea', K: '#4a4350', G: '#8d8792', g: '#aaa4ae' },
      rows: ['.....ttttttttt....', '.ww..tTTTTTTTt.ww.', 'wGGw.ttttttttt wGGw', '.GGGgggwwwwggGGG..', '..gKKKwwwwwwKKKg..', '..KKKKwwwwwwKKKK..', '.gKKKKKwwwwKKKKKg.', '.gKKwKKwwwwKKwKKg.', '.ggKKwwwwwwwwKKgg.', '..gwKKwwwwwwKKwg..', '..wpwwwwkkwwwwpw..', '...wwwwkkkkwwww...', '....wwwwwwwwww....'],
    },
    duck: {
      ink: { b: '#a8794e', B: '#7f583a', c: '#d8b088', o: '#f2a03a', O: '#d07f24', y: '#ffe27a', Y: '#f2c23e', w: '#fff6e4' },
      rows: ['.....bbbb.................', '....bbbbbb................', '....bkbbbb................', '...oobkkbb................', '..ooocccbb.....bb...yyy...', '....OOccbbbbbbbbB..yykyy..', '......cbbBBbBBbbB..ooyyy..', '.yyy.ccbbbbbbbbbB...yyyyY.', 'yykyyccwbBBBbBBbB..yyyyyYY', 'ooyyycccbbbbbbbB...yyyyyY.', '.yyyyYccccccbbB...........', 'yyyyyYY..........yyy......', '.yyyyY..........yykyy.....', '................ooyyy.....', '.................yyyyY....', '................yyyyyYY...'],
    },
    panda: {
      ink: { w: '#ffffff', s: '#e2e0e6', K: '#40384a', L: '#8fce5a', l: '#5f9a42' },
      rows: ['.........L........', '..KKK...LLl..KKK..', '.KKKKK.LLlLL.KKKK.', '.KKKwwwwLlwwwwKKK.', '..KwwwwwwwwwwwwK..', '..wwwwwwwwwwwwww..', '.wwwKKwwwwwwKKwws.', '.wwKKKKwwwwKKKKws.', '.wKKkKKwwwwKKkKKs.', '.wKKKkkwwwwkkKKKs.', '.wwKKwwwKKwwwKKws.', '.wpwwwwkwwkwwwwps.', '..wwwwwwkkwwwwss..', '...wwwwwwwwwwss...'],
    },
    fox: {
      ink: { w: '#ffffff', s: '#d3dfec', S: '#a9bdd2', P: '#f2bcc4', e: '#5a6a86' },
      rows: ['.ww...........ww..', '.wPw.........wPw..', '.wPPw.......wPPw..', '.wPPwtttttttwPPw..', '.wwwwTTTTTTTwwww..', '.wwwwtttttttwwww..', '..wwwwwwwwwwwww...', '.wwwwwwwwwwwwwws..', '.wekwwwwwwwwkews..', '.wwekkwwwwkkewss..', '..wpwwwwwwwwpss...', '...wwwwkkwwwss....', '....wwwwwwwss.....', '.....wwwwwss......'],
    },
  };
  for (const id of Object.keys(HEADS)) if (id === 'badger') HEADS[id].rows = HEADS[id].rows.map((r) => r.replace(/ /g, '.').slice(0, 18));
  const EYES = { hedgehog: [[3, 11], [13, 11]], rabbit: [[4, 10], [11, 10]], deer: [[4, 11], [12, 11]], monkey: [[5, 9], [12, 9]], badger: [[4, 7], [13, 7]], duck: [], panda: [[4, 9], [12, 9]], fox: [[4, 9], [11, 9]] };
  /** 泡在水里的小家伙。awake：给吓醒了，瞪圆了眼。 */
  A.beast = (id, awake) => memo(`beast:${id}:${awake ? 1 : 0}`, () => {
    const { ink, rows } = HEADS[id], b = Px.brush(rows[0].length, rows.length);
    b.put(Px.map(rows, Object.assign({}, T, ink)), 0, 0);
    if (awake) for (const [x, y] of EYES[id]) b.r(x - 1, y - 2, 3, 3, '#ffffff').r(x - (x > 8 ? 1 : 0), y - 1, 2, 2, LINE);      // 闭着的眼睛是一道弯，睁开瞪得溜圆
    return out(b);
  });
  const BODY = { hedgehog: '#7a563e', rabbit: '#f4f6fa', deer: '#d6985a', monkey: '#a8917c', badger: '#8d8792', duck: '#a8794e', panda: '#40384a', fox: '#f4f8fc' };
  /** 溜走的时候：湿漉漉的一小团，两只脚倒腾着，身后甩一溜水点。 */
  A.dash = (id, f) => memo(`dash:${id}:${f}`, () => {
    const body = BODY[id], head = A.beast(id, true), w = head.width, h = head.height, b = Px.brush(w, h + 9), cx = w / 2;
    for (const s of [-1, 1]) { const y = h + ((s > 0) === !!f ? 4 : 2); b.r(cx + s * 3 - 2, y, 4, 4, LINE).r(cx + s * 3 - 1, y, 2, 3, dim(body, 0.2)); }
    b.ell(cx, h, 6.6, 5, LINE).ell(cx, h, 5.6, 4, body).ell(cx, h + 0.6, 3, 2.4, lit(body, 0.4));
    b.put(head, 0, f);
    return b.c;
  });
  A.HEADS = HEADS;

  // ---------- 池边的家什 ----------

  const L = 32;                                                       // 水温条里头多高：一度两像素
  /** 水温条的空架子：木牌上开一条槽，上头写几度。11 × 48，槽从 (3, 13) 起。 */
  const RACK = memo('rack', () => { const b = Px.brush(11, 48); b.r(1, 0, 9, 48, '#7a4a30').r(1, 0, 9, 1, '#c08a56').r(1, 1, 1, 46, '#a8703f').r(9, 1, 1, 46, '#5c3524').r(2, 1, 7, 8, '#3a2434').r(2, 11, 7, L + 2, LINE); return out(b); });
  /**
   * 一根水温条：t 现在几度；zone 都合适的那一段 [低, 高]；each 各人要的几段；on 她选中的那口。
   * 蓝的是凉，红的是烫，绿的那一段是坐在里头的几位要的，箭头指着现在。
   */
  A.gauge = (t, zone, each, on) => {
    const { LOW, HIGH } = G.Bath, y = (v) => 13 + Math.round((HIGH - G.clamp(v, LOW, HIGH)) / (HIGH - LOW) * (L - 1)), key = [Math.round(t * 2), zone, each, on ? 1 : 0].join('|');
    return recent('gauge:' + key, () => {
      const b = Px.brush(18, 50); b.put(RACK, 0, 0);
      for (let i = 0; i < L; i++) b.r(4, 13 + i, 5, 1, mix('#e2564a', '#4f8fd0', Math.min(1, (i / L) * 1.15)));
      b.g.globalAlpha = 0.5; b.r(4, 13, 1, L, '#ffffff'); b.g.globalAlpha = 1;
      for (const [lo, hi] of each || []) b.r(4, y(hi), 5, y(lo) - y(hi) + 1, '#9ad07a');
      if (zone && zone[1] > zone[0]) b.r(3, y(zone[1]) - 1, 7, y(zone[0]) - y(zone[1]) + 3, '#fff6c8').r(4, y(zone[1]), 5, y(zone[0]) - y(zone[1]) + 1, '#58b84a').r(4, y(zone[1]), 5, 1, '#a8e07a');
      const at = y(t);
      b.r(3, at - 1, 7, 3, LINE).r(4, at, 5, 1, '#ffffff');
      for (let i = 0; i < 4; i++) b.r(10 + i, at - i, 1, i * 2 + 1, LINE);
      b.r(14, at - 4, 1, 9, LINE);
      for (let i = 0; i < 3; i++) b.r(11 + i, at - i, 1, i * 2 + 1, on ? '#ffd65a' : '#fff8e8');
      const text = String(Math.round(t)), ok = zone && t >= zone[0] && t <= zone[1];
      G.Room.digits(b, text, 3, 3, !zone ? '#cfc6d8' : ok ? '#a8f08a' : t > zone[1] ? '#ff9a7a' : '#9ad0ff');
      return b.c;
    });
  };
  /** 竹篮：raw 刚下去 | soft 正溏心，冒金光 | hard 老了 | 空串是空篮子挂在边上。 */
  A.basket = (state, f) => memo(`basket:${state}:${f}`, () => {
    const b = Px.brush(16, 17), cane = ['#e8cf86', '#c9a552', '#94722f'];
    b.line(3, 9, 5, 2, cane[2]).line(12, 9, 10, 2, cane[2]).r(5, 1, 6, 1, cane[1]).r(5, 2, 6, 1, cane[2]);
    if (state) for (const [x, y] of [[4, 7], [7, 6], [10, 7]]) { const col = state === 'hard' ? ['#d8cbbb', '#b8a898'] : ['#fff8ea', '#ead8bc']; b.ell(x + 0.5, y + 1, 2, 2.6, col[1]).ell(x + 0.2, y + 0.6, 1.5, 2, col[0]); }
    b.r(2, 9, 12, 5, cane[1]).r(2, 9, 12, 1, cane[0]).r(3, 14, 10, 1, cane[2]);
    for (let x = 2; x < 14; x += 2) for (let y = 10; y < 14; y++) if (((x >> 1) + y) % 2) b.r(x, y, 2, 1, cane[2]);
    const c = out(b);
    if (state === 'soft') { const g = Px.brush(26, 27); for (const [x, y] of f ? [[2, 6], [23, 9], [13, 1]] : [[4, 2], [22, 3], [1, 14]]) g.r(x, y - 1, 1, 3, '#ffe27a').r(x - 1, y, 3, 1, '#ffe27a').p(x, y, '#ffffff'); g.put(c, 4, 6); return g.c; }
    return c;
  });
  /** 一只粗碗，里头几个捞好的溏心蛋。 */
  A.bowl = (n) => memo('bowl' + n, () => {
    const b = Px.brush(14, 12);
    for (let i = 0; i < n; i++) b.ell(4.5 + i * 2.6, 4.6 - (i === 1 ? 1 : 0), 2, 2.4, '#ead8bc').ell(4.2 + i * 2.6, 4.2 - (i === 1 ? 1 : 0), 1.5, 1.9, '#fffaf0');
    b.r(1, 6, 12, 2, '#8fb4d0').r(1, 6, 12, 1, '#d8ecf6').r(2, 8, 10, 2, '#6f96b8').r(4, 10, 6, 1, '#4f7090');
    return out(b);
  });
  /** 一包草药：小布包，扎着口，跟撒下去的水一个颜色。 */
  A.pouch = (herb) => memo('pouch:' + herb, () => {
    const b = Px.brush(10, 10), [hi, mid, low, dark] = A.HERB[herb];
    b.ell(5, 6.4, 4.4, 3.4, low).ell(4.6, 6, 3.6, 2.6, mid).ell(3.6, 5.2, 1.4, 1, hi).r(2, 0, 2, 2, '#fffaf0').r(6, 0, 2, 2, '#fffaf0').r(3, 1, 4, 2, '#f0e2c4').r(3, 3, 4, 1, dark).p(7, 4, dark).p(8, 5, dark);
    return out(b);
  });

  /** 兑水的闸门轮子，转到第 f 格（四格转八分之一圈）。24 × 24。 */
  A.wheel = (f) => memo('wheel' + f, () => {
    const b = Px.brush(24, 24), at = (a, r) => [12 + Math.cos(a) * r, 12 + Math.sin(a) * r], wood = ['#f0c078', '#c98a48', '#8f5a30'];
    b.ell(12, 12, 11.4, 11.4, LINE).ell(12, 12, 10.4, 10.4, wood[1]).ell(11.4, 11.2, 9.4, 9.2, wood[0]).ell(12, 12, 8.8, 8.8, wood[2]).ell(12, 12, 7.6, 7.6, '#5a3a2c');
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + (f / 16) * Math.PI, [x, y] = at(a, 8.6), [u, v] = at(a + Math.PI, 8.6); b.line(x, y, u, v, wood[1]); b.line(x, y - 1, u, v - 1, wood[0]); }
    b.ell(12, 12, 3.6, 3.6, LINE).ell(12, 12, 2.8, 2.8, '#e8b23a').ell(11.4, 11.2, 1.4, 1.2, '#fff0b0');
    return b.c;
  });

  /** 地上的脚印。 */
  const PAWS = { hedgehog: '#b0855c', rabbit: '#f7b4bc', deer: '#d6985a', monkey: '#ee8a78', badger: '#8d8792', duck: '#f2a03a', panda: '#40384a', fox: '#a9bdd2' };
  A.paw = (id) => memo('paw:' + id, () => {
    const b = Px.brush(9, 8), c = PAWS[id];
    if (id === 'deer') b.ell(3, 4, 1.8, 3.2, c).ell(6, 4, 1.8, 3.2, c);
    else if (id === 'duck') b.r(4, 0, 1, 7, c).line(4, 6, 1, 1, c).line(4, 6, 7, 1, c).r(2, 4, 5, 1, c);
    else if (id === 'monkey') b.ell(4.5, 5, 2.6, 2.4, c).r(1, 1, 1, 3, c).r(3, 0, 1, 3, c).r(5, 0, 1, 3, c).r(7, 1, 1, 3, c).r(0, 5, 2, 1, c);
    else b.ell(4.5, 5.2, 2.6, 2.2, c).r(1, 2, 2, 2, c).r(3, 0, 1, 2, c).r(5, 0, 1, 2, c).r(6, 2, 2, 2, c);
    return b.c;
  });

  /** 头一回遇见一位夜客：夜里的头泉，凑近了看，池边搁着它留下的 gift。64 × 40，画在 g 上，f 是第几拍。 */
  A.nook = (g, id, f, look, gift) => {
    const x0 = -17, y0 = 74, W = 64, H = 40, w = A.water('spring', (f >> 1) % A.FRAMES, ''), c = A.beast(id), px = Math.round(A.SHAPE.spring.x - x0), py = 24, bob = Math.sin(f * 0.26) > 0 ? 1 : 0, item = G.Icons.get(gift);
    g.imageSmoothingEnabled = false;
    g.fillStyle = look === 'snow' ? '#e4edf6' : look === 'autumn' ? '#a89c46' : '#6fae48'; g.fillRect(0, 0, W, H);
    g.drawImage(A.ground(Math.max(1, G.state.buildings.bath), look), -A.PAD.l - x0, -A.PAD.t - y0);
    g.drawImage(w.c, w.x - x0, w.y - y0);
    g.drawImage(c, px - (c.width >> 1), py - c.height + bob);
    g.drawImage(A.ripple((f >> 2) % 3), px - 13, py - 3);
    if (item) { g.fillStyle = 'rgba(20,16,40,0.3)'; g.fillRect(49, 34, 10, 2); g.drawImage(item, 47, 22); }
    G.Scenery.kit.night(g, W, H, 0.5, [{ x: px, y: py - 4, r: 34, cool: true }, { x: 54, y: 27, r: 24, a: 0.3 }]);
    for (let i = 0; i < 9; i++) {                                     // 热气
      const k = G.wrap(f * 0.018 + i / 9, 1), r = 2 + k * 3.4;
      g.fillStyle = `rgba(255,255,255,${(0.34 * Math.sin(Math.PI * k)).toFixed(3)})`;
      g.beginPath(); g.ellipse(px - 15 + G.hash2(i, 5) * 32 + Math.sin(f * 0.09 + i) * 2, py + 2 - k * 24, r * 1.3, r, 0, 0, 7); g.fill();
    }
  };

  // ---------- 图标 ----------

  const I = G.Icons;
  I.define('bh_paw', (b) => b.ell(7, 9.6, 4, 3.4, '#b0855c').ell(6.6, 9.2, 2.6, 2, '#d8b088').ell(2.6, 5.6, 1.6, 2, '#b0855c').ell(5.4, 2.8, 1.6, 2.1, '#b0855c').ell(8.8, 2.8, 1.6, 2.1, '#b0855c').ell(11.6, 5.6, 1.6, 2, '#b0855c'));
  I.define('bh_flower', (b) => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.4; b.ell(7 + Math.cos(a) * 3.9, 7 + Math.sin(a) * 3.9, 2.9, 2.9, '#ff9ab0').ell(6.7 + Math.cos(a) * 4, 6.6 + Math.sin(a) * 4, 1.9, 1.9, '#ffc4d0'); } b.ell(7, 7, 2.3, 2.3, '#e8a83a').ell(6.8, 6.7, 1.6, 1.6, '#ffe27a'); });
  I.define('bh_bud', (b) => b.ell(7, 6.4, 3, 4, '#cfc6c0').ell(6.4, 6, 1.8, 3, '#efe8e2').r(6, 10, 2, 4, '#8fae7a').r(3, 10, 3, 1, '#a8c890').r(8, 11, 3, 1, '#a8c890'));
  I.define('bh_egg', (b) => b.ell(7, 7.4, 6.2, 5.4, '#e4d4b8').ell(6.8, 7, 5.6, 4.8, '#fffaf0').ell(7.4, 7.8, 3.2, 2.9, '#e8901e').ell(7, 7.4, 2.5, 2.2, '#ffb83a').r(5, 6, 2, 1, '#ffe6a0'));
  I.define('bh_leaf', (b) => { b.ell(7, 6.6, 6.8, 5.6, '#3f8f5a').ell(6.8, 6.2, 6, 4.8, '#62b878'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.3; b.line(7, 6, 7 + Math.cos(a) * 5.4, 6 + Math.sin(a) * 4.2, '#8fd89a'); } b.ell(7, 6, 1.2, 1, '#d8f4b8').clear(10, 10, 4, 4).line(7, 12, 8, 13, '#3f8f5a'); });
  I.define('bh_mint', (b) => { b.line(7, 13, 7, 3, '#2f7f6a'); for (const [x, y, r] of [[3.4, 9, 3], [10.6, 8, 3], [4.2, 4.4, 2.5], [9.8, 3.8, 2.5], [7, 2, 2]]) b.ell(x, y, r, r * 0.76, '#3aa58c').ell(x - 0.3, y - 0.4, r * 0.7, r * 0.45, '#7fe0c4'); });
  I.define('bh_root', (b) => { b.ell(6.6, 4.6, 3.8, 3.4, '#a87448').ell(6, 4, 2.6, 2.2, '#d8a878').r(5, 0, 1, 3, '#7fae4e').r(8, 0, 1, 3, '#5f8f3e'); for (const [x, y, z] of [[4, 7, 1], [6, 8, 5], [8, 7, 10], [9, 6, 13]]) b.line(x, y, z, 13, '#a87448').line(x + 1, y, z + 1, 13, '#c89060'); b.r(4, 6, 5, 1, '#8a5a34'); });
  A.HERB_ICON = { mugwort: 'mugwort', ginger: 'ginger', osmanthus: 'osmanthus', leaf: 'bh_leaf', mint: 'bh_mint', root: 'bh_root' };

  /** 画廊里翻翻看。 */
  A.gallery = () => {
    const list = [], looks = ['', 'spring', 'summer', 'autumn', 'snow'];
    for (let lv = 1; lv <= 5; lv++) for (const q of lv === 5 ? looks : ['']) list.push([`${lv} 级 ${q}`, A.preview(lv, q)]);
    for (const id of Object.keys(HEADS)) list.push([id, A.beast(id)], [id + ' 醒', A.beast(id, true)], [id + ' 溜', A.dash(id, 0)]);
    for (const mood of Object.keys(FACE)) for (const who of [S.HERS[0], S.ZHOU, S.OLD_ZHOU, S.look(5), S.look(9)]) list.push([mood, A.bather(who, mood)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
