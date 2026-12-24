// 「一亩三分地」的画：土、作物、大个头、石头树桩、鸡舍、石磨、暖棚、水渠、果树、夜里的小动物、种子包、旧东西、图标、家具。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, O = G.Objects;
  const F = (G.FarmArt = {});
  const memo = Px.memo(), { out } = Px;
  const lit = C.lit, dim = C.dim, LINE = PAL.line;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a';
  const CANE = ['#f0e09a', '#d8c06a', '#9a8236'];                  // 竹子：亮、本色、暗

  // ---------- 土 ----------
  // 一格一条垄：中间高，下头一道沟。干的发白，湿的深褐。亮、本色、暗、沟、土块的影子、土块的亮头
  const SOIL = [['#efe0bd', '#dcc79f', '#c4aa80', '#a4855f', '#b39770', '#f8edd0'], ['#96664a', '#7a4f38', '#64402d', '#4a2d24', '#5c3a2a', '#a87a5a']];
  F.soil = (i, wet) => memo(`soil:${i}:${wet ? 1 : 0}`, () => {
    const [lt, base, dk, ditch, clod, tip] = SOIL[wet ? 1 : 0], b = Px.brush(16, 16);
    b.r(0, 0, 16, 16, base).r(0, 1, 16, 2, lt).r(0, 11, 16, 2, dk).r(0, 13, 16, 3, ditch).r(0, 0, 16, 1, dk);
    for (let x = 0; x < 16; x++) {                                // 垄边、沟边啃得毛毛的
      const h = G.hash2(x + i * 31, 5), q = G.hash2(x + i * 17, 9);
      if (h < 0.3) b.p(x, 3, lt); else if (h > 0.75) b.p(x, 2, base);
      if (q < 0.35) b.p(x, 10, dk); else if (q > 0.7) b.p(x, 13, dk);
    }
    for (let k = 0; k < 5; k++) {                                 // 几粒土坷垃
      const x = 1 + Math.floor(G.hash2(k + i * 13, 21) * 13), y = 4 + Math.floor(G.hash2(k + i * 7, 33) * 6);
      if (k < 3) b.r(x, y, 2, 1, tip).r(x, y + 1, 2, 1, clod); else b.p(x, y, clod);
    }
    return b.c;
  });
  /** 垄和垄之间那道沟，四个像素宽，一垄占一半：right 是画在左边那垄的右手，不然是右边那垄的左手。 */
  F.ditch = (right) => memo('ditch:' + (right ? 1 : 0), () => {
    const b = Px.brush(16, 16);
    if (right) b.r(13, 0, 1, 16, 'rgba(255,236,196,0.28)').r(14, 0, 2, 16, 'rgba(58,32,30,0.62)'); else b.r(0, 0, 1, 16, 'rgba(58,32,30,0.62)').r(1, 0, 1, 16, 'rgba(255,236,196,0.2)');
    return b.c;
  });
  /** 田埂，盖在最外一圈的土上。mask 是哪几边挨着外头：1 上 2 右 4 下 8 左。 */
  F.edge = (mask) => memo('edge:' + mask, () => {
    const b = Px.brush(16, 16), top = mask & 1, right = mask & 2, down = mask & 4, left = mask & 8, L = '#d9b27c', M = '#b98d5a', D = '#8a6440', S = 'rgba(58,36,52,0.3)';
    if (left) b.r(0, 0, 3, 16, M).r(0, 0, 1, 16, L).r(3, 0, 1, 16, S);
    if (right) b.r(13, 0, 3, 16, M).r(13, 0, 1, 16, L).r(15, 0, 1, 16, D);
    if (top) b.r(0, 0, 16, 3, M).r(0, 0, 16, 1, L).r(left ? 3 : 0, 3, 16 - (left ? 3 : 0) - (right ? 3 : 0), 1, S);
    if (down) b.r(0, 12, 16, 4, M).r(left ? 1 : 0, 12, 16, 1, L).r(0, 15, 16, 1, D);
    if (left) b.r(0, 0, 1, 16, L);
    if (right && !down) b.r(15, 0, 1, 16, D);
    for (let i = 0; i < 16; i++) {                                 // 踩实的土，边上磕磕碰碰
      const h = G.hash2(i + mask * 5, 3);
      if (top && h < 0.3) b.p(i, 1 + (i & 1), h < 0.12 ? D : L);
      if (down && h > 0.7) b.p(i, 13 + (i & 1), h > 0.88 ? D : L);
      if (left && h > 0.4 && h < 0.6) b.p(1 + (i & 1), i, h < 0.48 ? D : L);
      if (right && h > 0.2 && h < 0.4) b.p(13 + (i & 1), i, h < 0.28 ? D : L);
    }
    for (const [m, x, y] of [[9, 0, 0], [3, 15, 0], [12, 0, 15], [6, 15, 15]]) if ((mask & m) === m) b.clear(x, y, 1, 1);
    return b.c;
  });

  // ---------- 作物 ----------
  // 都是 14 宽的字符画，描完边 16 宽。最底下一排落在垄上，再往下空两排，画布的底边就是格子的底边。
  // L G D 叶子的亮、本色、暗；W S 白的和它的影子；B N 竹竿；h R k 果子的亮头、本色、暗；其余各写各的。
  const LEAF = { greens: '#5fae4a', radish: '#5a9f45', bean: '#6cb24a', cress: '#5f9a45', napa: '#8fc85a', chive: '#4f9c46', cuke: '#7cbc58', eggplant: '#6a9a50', melon: '#5a9a4a', taro: '#4f9c52', tomato: '#5a9f45', chili: '#4c9444', corn: '#6cb24a', potato: '#5f9a4a', pumpkin: '#5fa848' };
  const MORE = {
    greens: { V: '#cfe89a' }, radish: { P: '#ddd0bc', q: '#c8dc98' }, bean: { h: '#f0faa8', R: '#c0e65c', k: '#6a9e34', F: '#f0e4f8' }, cress: { Y: '#ffd65a' }, napa: { y: '#e4f0a0', Y: '#f4f4c4' },
    chive: { Y: '#ffe08a' }, cuke: { h: '#a8e07c', R: '#35903e', k: '#1f5a34', Y: '#ffd23e' }, eggplant: { h: '#d8a8ec', R: '#8a4fae', k: '#5a2f7a', c: '#4c8a3c', F: '#c08ae0', Y: '#ffd65a' },
    melon: { h: '#dcf6a8', R: '#80ca5c', m: '#2f7c40', k: '#1f5236', Y: '#ffd23e' }, taro: { V: '#a4d68a', y: '#d8cc5a', s: '#b0c878', h: '#d0a078', R: '#a87450', k: '#6a4430', P: '#f0a0b4' },
    tomato: { h: '#ffc0a0', R: '#ea4634', k: '#a82a2a', Y: '#ffd23e', u: '#a4cc5a' }, chili: { h: '#ff9a7a', R: '#e63a2c', k: '#a02424', F: '#fff8e8', u: '#86c04a' },
    corn: { h: '#ffeea0', Y: '#ffd23e', O: '#eaa02c', y: '#f0d890', u: '#a8d46a' }, potato: { F: '#d8b4f0', Y: '#ffd65a', h: '#f6dca4', R: '#d8ac68', k: '#9a7040' }, pumpkin: { V: '#b4dc84', h: '#ffc878', R: '#f0862a', m: '#c85c1e', k: '#98401e', Y: '#ffb42a', O: '#e8701e', u: '#c4d060', q: '#8a9e3a' },
  };
  const SWAP = { L: 'D', D: 'L', B: 'N', N: 'B' };
  /** 左右翻过来，光还是从左边来：叶子的亮暗对调，果子只挪位置，里头不翻。 */
  const mirror = (rows) => rows.map((r) => r.split(/([hRkmuqPWS]+)/).reverse().map((s, i) => (i % 2 ? s : [...s].reverse().map((q) => SWAP[q] || q).join(''))).join(''));
  const inkOf = (id) => { const c = LEAF[id]; return Object.assign({ L: lit(c, 0.34), G: c, D: dim(c, 0.36), W: '#fffaea', S: '#dcdcb8', B: CANE[0], N: CANE[2] }, MORE[id]); };

  /** 刚下种：一个小坑，几粒种子。 */
  const SEED = { greens: '#8a5a4a', radish: '#c8705a', bean: '#e6d88a', cress: '#a8784a', napa: '#7a4a3a', chive: '#3a3040', cuke: '#f4ead0', eggplant: '#e0b870', melon: '#3a2c34', taro: '#b0805a', tomato: '#e8cf96', chili: '#f0d8a0', corn: '#f2c040', potato: '#d8ac6c', pumpkin: '#fff4dc' };
  const sown = (id, v) => {
    const b = Px.brush(16, 16), s = SEED[id];
    b.ell(8, 9.5, 5.6, 3, 'rgba(78,48,36,0.42)').ell(8, 10, 4.4, 2, 'rgba(70,42,34,0.42)');
    for (const [x, y] of v ? [[5, 10], [8, 8], [10, 10]] : [[5, 9], [8, 10], [10, 8]]) b.r(x, y, 2, 1, s).p(x, y, lit(s, 0.4));
    return b.c;
  };
  // 冒芽：多半是两片嫩叶；韭菜、玉米是尖尖的几根，瓜是圆圆的两瓣，芋头卷着
  const SPROUT = {
    two: ['.....L..L.....', '....LGG.GG....', '.....DGLD.....', '......LG......', '......L.......'],
    chive: ['.....L..L.....', '......G.G.....', '....L.GLG.....', '.....GGG......', '......GG......'],
    corn: ['......L.......', '......G..L....', '....L.GGG.....', '.....GGG......', '......GD......'],
    melon: ['...LLG.LLG....', '..LGGGLGGGD...', '..DGGDDGGDD...', '......L.......', '......G.......'],
    taro: ['......L.......', '.....LGD......', '.....LGD......', '......P.......', '......P.......'],
  };
  SPROUT.pumpkin = SPROUT.cuke = SPROUT.melon;
  /** 一丛细长的叶子：根挨着，往外散开。list 是一根一根的 [根, 尖, 尖有多高]，先画的在后头；bloom 是冒在上头的白花。 */
  const tuft = (h, list, bloom) => (pal, v) => {
    const b = Px.brush(14, h), at = (x) => (v ? 13 - x : x);
    for (const [x0, y] of bloom || []) { const x = at(x0); b.r(x, y, 1, 9, pal.L).r(x - 1, y, 3, 2, '#ffffff').r(x, y - 1, 1, 1, '#ffffff').p(x, y, '#ffe08a').p(x + 1, y + 1, '#d8dcc4'); }
    for (const [x0, x1, top] of list) for (let y = top; y < h; y++) {
      const t = (h - 1 - y) / (h - 1 - top), x = at(Math.round(x0 + (x1 - x0) * t * t));
      b.p(x + 1, y, pal.D).p(x, y, t > 0.72 ? pal.L : pal.G);
    }
    return b.c;
  };
  // 半大、快熟、熟了
  const CROP = {
    greens: [
      ['.....LG.......', '.LG.LGGD.LG...', 'LGGDLGGDLGGD..', 'LGGGDGDDGGGD..', '.DGGDGDLGGD...', '...DWWSDDD....', '....WWS.......'],
      ['.....LGG......', '....LGGGD.....', '.LG.LGVGD.LG..', 'LGGDLGVGDLGGD.', 'LGVGDGVGDGVGD.', 'LGVGDGVDDGVGD.', '.DGVDDVDDVGD..', '..DDWWVWSDD...', '...WWSWWSS....', '....WWWSS.....'],
      ['.....LLGG.....', '....LLGGGD....', '.LL.LGVGGD.LG.', 'LLGDLGVGGDLGGD', 'LGGGDGVGGDGGGD', 'LGVGDGVGDDGVGD', 'LGGVDGVGDGVGGD', '.DGVDDVDDGVGD.', '..DWVWVWSVSD..', '..WWVWWWSWSS..', '..WWWSWWSWWS..', '..WWWSWWSWWS..', '...WWWSWWSS...', '....SWWWSS....'],
    ],
    radish: [
      ['....L....L....', '.LG.LG..LG.LG.', '.DGGDGGLGDLGD.', '..DGGDGGDGGD..', '...DGGGGGD....', '....DGGDD.....', '.....WP.......'],
      ['...LG....LG...', '..LGGD..LGGD..', 'LG.LGD..LGD.LG', 'LGGDLGDLGDLGGD', '.DGGDGGGDLGGD.', '..LGGDGGDGGD..', '...DGGGGGGD...', '....DGDDGD....', '.....WWWP.....', '.....WWPP.....'],
      ['...LG....LG...', '..LGGD..LGGD..', 'LG.LGD..LGD.LG', 'LGGDLGDLGDLGGD', '.DGGDGGGDLGGD.', '..LGGDGGDGGD..', '....DGGGGD....', '...qqDDDDqP...', '..WWqqqqWWPP..', '.WWWWWWWWWWPP.', '.WWWWWWWPPWPP.', '.WWPPWWWWWWPP.', '..WWWWWWWPPP..', '...PWWPPPPP...'],
    ],
    bean: [
      ['.....LGG......', '....LGGGD.....', '.LG.DGGGD.LG..', 'LGGD.DGD.LGGD.', 'DGGGDLGDLGGGD.', '.DGGDGGDDGGD..', '...DGLGGDD....', '.....GD.......'],
      ['.....LGGG.....', '....LGGGGD....', '.LGGDGGGGDLGG.', 'LGGGGDGGDLGGGD', 'LGGGGFDDLGGGGD', '.DGGDLGGFDGGD.', '..DDLGGGGDDD..', '.LGGDGGGGDLGG.', 'LGGFGDGGDLGGGD', '.DGGDDGGDFGGD.', '..DD..GD..DD..', '......GD......'],
      ['.....LGGG.....', '....LGGGGD....', '.LGGDGGGGDLGG.', 'LGGGGDGGDLGGGD', 'LGGGDhRkLDGGGD', '.DGDDRRkDhRkD.', '.hRkDhRkDRRkD.', '.RRkLRRkDhRkG.', '.hRkGhRkDRRkGD', '.RRkGDRkGhRkD.', '.hRkDGGDDDRkD.', '..RkDDGD..k...', '......GD......'],
    ],
    cress: [
      ['...L....G.....', '.L.GL..LG.GG..', '..GGDGLGDGGD..', '.LGGGDLGGGGDD.', '...DGGDDGDD...', '.....DDD......'],
      ['......LG......', '..LG..GG..LG..', '...GG.GD.GG...', 'LG..GGDGGD..LG', '.GGLDGGGDLGGD.', '..DGGGGGGGGD..', 'LGGGDGDGDGGGGD', '.DD.GGDDGG.DD.', '...GD....GD...'],
      ['.....WWW......', '..WW.WYW.WW...', '.WYW.WWW.WYW..', '.WWW..G..WWW..', '...G.G.G.G....', '.WWGG.G.GG....', '.WYWG.GG.GWW..', '.WWGG.G.GGWYW.', '....GGGGG.WWW.', 'LG..GGDGGD..LG', '.GGLDGGGDLGGD.', '..DGGGGGGGGD..', 'LGGGDGDGDGGGGD', '.DD.GGDDGG.DD.'],
    ],
    napa: [
      ['.....yLLy.....', '..yL.LGGGy.Ly.', '.yLGDLGGGDLGGy', '.LGGGDGGDLGGGD', '..DGGGWWGGGGD.', '...DGGWWGGDD..', '....DDWWDD....'],
      ['....yLLLLy....', '..yyLGGGGGyy..', '.yLGLGWGGGLGy.', 'yLGGDGWWGDGGGy', 'LGGGDGWWGDGGGD', 'LGGGGDWWDGGGGD', '.GGGGDWWDGGGD.', '.DGGGGWWGGGGD.', '..DGGGWWGGGD..', '...DDGWWGDD...'],
      ['....yYYYYy....', '..LyYyYYyYyG..', '.LGyYYyYYyYGD.', '.LGYyYYYYyYGD.', 'LGLyYWYYWYyLGD', 'LGLYYWYYWYYLGD', 'LGGLYWYYWYLGGD', 'LGGLYWYYWYLGGD', '.LGLYWYYWYLGD.', '.LGGLWYYWLGGD.', '.LGGLWYYWLGGD.', '..LGGWWWWGGD..', '..LGGWWWSGGD..', '...DGWWWSGD...'],
    ],
    chive: [
      tuft(8, [[4, 3, 1], [8, 9, 0], [3, 0, 3], [5, 6, 1], [7, 8, 3], [9, 12, 3]]),
      tuft(12, [[4, 3, 1], [6, 5, 0], [8, 9, 1], [10, 11, 3], [3, 0, 4], [5, 4, 3], [7, 7, 2], [9, 12, 4]]),
      tuft(16, [[4, 2, 4], [6, 5, 2], [8, 9, 3], [10, 12, 5], [2, 0, 8], [4, 3, 6], [6, 6, 5], [8, 8, 6], [10, 12, 8]], [[3, 1], [7, 2], [11, 1]]),
    ],
    cuke: [
      ['.....N..B.....', '......BN......', '......NB......', '.....B..N.....', '.....B..N.....', '....BNNNBN....', '....B....N....', '...B..L..N....', '...BLGGD..N...', '..BLGGGGD.N...', '..BDGGGDLGGN..', '.B..DGDLGGGDN.', '.B...G.DGGD.N.', 'B....GDGGD...N', 'B....DG......N'],
      ['.....N..B.....', '......BNLG....', '...LG.NLGGD...', '..LGGDB.DYD...', '..DGGD..YYY...', '...DDNNNBYN...', '..Y.LGG..LGG..', '.YYYLGGGDLGGGD', '..YLGGGGDGGGGD', '.LGGDGGDLDGGD.', 'LGGGGDDLGGDDN.', 'DGGGD.DGGGGDN.', '.DDDG..DGGD.N.', 'B....GDGGD...N', 'B....DG......N'],
      ['.....N..B.....', '..LGG.BNLG....', '.LGGGDNLGGGD..', '.DGGGDB.GGGD..', '..DGkD.LGGkD..', '..khRkDDkhRk..', '.LkhRkLGkhRkG.', 'LGkhRkGGkhRkGD', 'GGkhRkGGkhRkGD', 'DGkhRkGkkhRkD.', '.DkRRkkhRkRkN.', '.B.YYkkhRkYYN.', '.BLGGGkhRkG...', 'B.GGDGkhRkGD.N', 'B..DDGkRRkD..N', '......GYY.....'],
    ],
    eggplant: [
      ['.....LGG......', '.LG.LGGGD.....', 'LGGDDGGDLGGD..', '.DGGDGDLGGGGD.', '..DDRGDDGGD...', '....RRDRD.....', '.....RR.......'],
      ['.....LGG......', '....LGGGD.LG..', '.LGGDGGGDLGGD.', 'LGGGGDGDLGGGGD', 'LGGGDFFDDGGGD.', '.DGDFYFFLGDD..', '..LGDFFDGFFGD.', '.LGGGDRDFYFFD.', '..DGGDRDDFFD..', '...DD.RRD.....', '......RR......'],
      ['.....LGG......', '....LGGGD.LG..', '.LGGDGGGDLGGD.', 'LGGGGDGDLGGGGD', 'LGGGDccDDGGGD.', '.DGDhRRkLccDD.', '.ccDhRRkhRRkD.', 'hRRkhRRkhRRkG.', 'hRRkhRRkhRRkD.', 'hRRkDRkDhRRkD.', 'hRRkGGDLhRRk..', '.RkDDGDDDRk...', '.....GD.......'],
    ],
    melon: [
      ['..LG.....LG...', '.LGGD...LGGD..', 'LGDGGD.LGDGGD.', '.GGGDLGGGGGD..', '..DDLGDGDDD...', 'G..DGGGGD...L.', '.G..DGDD...LG.', '..GGG..GGGGD..'],
      ['..LGG....LGG..', '.LGDGD..LGDGD.', 'LGGGGGDLGGGGGD', '.DGDGDLGDGDGD.', '..DGDLGGGDDY..', '.LGGDDGDGDYYY.', 'LGDGGDGmRkGY..', '.GGGDGRmRmkG..', '..DD.GRmRmkDG.', '.G...DkmRkk.G.', '..GGG..kkGGG..'],
      ['.LGG.GG..LGG..', 'LGDGDG..LGDGD.', '.GGGGDGLGGGGD.', '...RmmRRmmRm..', '..hhRmRRRmRRm.', '.mhhmmRRmmRRmm', 'mmhRmRRRRmRRRm', 'mRRmmRRRmmRRmm', 'mmRRmRRRRmRRkm', 'mRRmmRRRmmRRkk', '.mRRmmRRRmRkk.', 'LGmRRmRRRmkkGG', '.DDkkkkkkkkDD.'],
    ],
    taro: [
      ['.....LGG......', '...LLGGGGD....', '..LGGVGGGGD...', '..LGGVGGGD....', '...GGGVGD..LG.', '....DGVD..LGGD', '.....sGD.LGGVD', '.....s...DGVGD', '.....s..s.DGD.', '.....ss.s.s...', '......sss.....'],
      ['....LGGGG.....', '..LLGGVGGGD...', '.LGGGGVGGGGD..', '.LGGGVGGGGGDGG', '.GGGGVGGGDLGGG', '..GGVGGGDLGGVG', '.LGDVGDDLGGVGG', 'LGGGDs.DGGGVGD', 'GGGVGD..GGVGGD', 'GGVGGDs.DGVGD.', 'GGVGDs..sDGD..', 'DGVD.s.ss.....', '.DGs.s.s......', '..D.sss.......', '....ss........'],
      ['....yyGGy.....', '..yLGGVGGyD...', '.yLGGGVGGGyD..', '.yLGGVGGGGyDyy', '.yGGGVGGGDyGGy', '..yGVGGGDyGGVy', '.yyDVyDDyGGVGy', 'yLGGDs.DGGGVyD', 'yGGVyDP.yGVGyD', 'yGVGyDPkkkkyD.', '.yVyDkhRRRRk..', '..ykhhRRRRRRk.', '...hRRRkRRkRRk', '..hRRkRRRRRRRk', '..RRRRRkkRRRkk', '..kRkRRRRRkRkk', '...kRRRRRRRkk.', '....kkkkkkkk..'],
    ],
    tomato: [
      ['......B.......', '......N.......', '......B.......', '...LGGN.......', '..LGGDBGG.....', '..DGDLNGGD....', '....LGBDGD....', '.LGGDGN.......', 'LGGGDGBLGG....', '.DDD.GNGGGD...', '.....GBDDD....', '......N.......'],
      ['......B.......', '......N.......', '...LGGBGG.....', '..LGGDNLGGD...', '.LGYDGLGGGGD..', '.DYYYDGDuuD...', '..DYGDGuuuu...', '.LGGGGDDuuDGG.', 'LGGGDGGDDGGGGD', 'GGGDGDLGYDGGD.', 'DGDuuDGYYYDD..', '.DuuuuDGYGDGG.', '.LGuuDGGGGDGD.', 'LGGDDDDGGDDD..', '.DD..GN.DD....', '.....GN.......'],
      ['......B.......', '......N.......', '...LGGBGG.....', '..LGGDNLGGD...', '.LGGGDLGGGGD..', '.DGDhRRDGGGD..', '..DhRRRkDhRR..', '.LGRRRRkhRRRk.', 'LGGRRRkkRRRRk.', 'GGGDkkkDRRRkk.', 'DGDhRRDGDkkkD.', '.DhRRRkGhRRDGG', '.LRRRRkhRRRkGD', 'LGRRRkkRRRRkD.', 'GGDkkkDRRRkk..', 'DGD.GDLGkkkGD.', '.D..GDN.DDD...', '.....GN.......'],
    ],
    chili: [
      ['.....LGG......', '..LG.LGGD.....', '.LGGDDGDLGG...', '..DGGDGDGGGD..', '....DGDDDD....', '.....GD.......', '.....GD.......'],
      ['.....LGG......', '...LGGGGGD....', '.LGGDGGGDLGG..', 'LGFGGDGDLGFGD.', 'LGGDGGDLGGDGGD', '.GuDLFGDuGGuD.', '..uDGGDGuDDuD.', 'LGuGGuGDuGGuGD', 'DGGDDuDGGGDGD.', '.DDD.GDDDD....', '.....GD.......', '.....GD.......'],
      ['.....LGG......', '...LGGGGGD....', '.LGGDGGGDLGG..', 'LGGGGDGDLGGGD.', 'LGGDGGDLGGDGGD', '.GRDLGGDRGGRD.', '.hRkGRDGhRkhRk', 'LhRkhRkDhRkhRk', 'GhRkhRkGhRkhRk', 'DGRkhRkDDRkGRk', '.DRkDRkhRkR.R.', '..R..RkhRkD...', '.....RDhRk....', '.....GD.Rk....'],
    ],
    corn: [
      ['......L.......', '..LL..G...LG..', '.G.GL.G.LGG.G.', '....GGGLGD....', '.LL..GGGD.LL..', 'G.GGL.GD.GGDG.', '....GGGDGD....', '.....DGDD.....', '......GD......'],
      ['......y.......', '...y..y..y....', '....y.yy......', '....yyyy......', '.....yGy......', '.LLG..GDLGG...', 'G..GG.GGGD.GG.', '.....GGGD....G', '..LL..GD......', '.G.GGuGDuGLL..', 'G....uuDuu.GG.', '.....uuDuu...G', '.LLG.LGDuL....', 'G..GGDGDDLGG..', '.....GGDGD.GG.', '......GD.....G', '......GD......', '......GD......', '.....DGDD.....'],
      ['......y.......', '...y..y..y....', '....y.yy......', '..y.yyyy.y....', '...y.yGy......', '.LLG..GD.LGG..', 'G.hhG.GDGhhGG.', '..hYYOGDhYYO.G', '..YOYOGDYOYO..', '..YYYOGDYYYO..', '.LYOYOGDYOYOL.', 'LGYYYOGDYYYOGG', 'G.uYOuGDuYOu.G', '..uuGuGDuuGu..', '..DuuDGDDuuD..', '.LLGDGGDGDLG..', 'LG..GGGDGG.GG.', 'G.....GD.....G', '......GD......', '.....DGDD.....'],
    ],
    potato: [
      ['....LGG.......', '...LGGGDLG....', '.LGDGGDLGGD...', 'LGGGDGDGGGDGG.', '.DGGDGGDGDGGGD', '...DDGGDDDDD..', '.....GD.......'],
      ['...FF....F....', '..FYFF..FYF...', '...FFLGG.F....', '.LGGLGGGDLGG..', 'LGGGGDGDLGGGD.', 'DGGGDLGGDGGGGD', '.DDDLGGGGDDD..', '.LGGDGGGDLGGD.', 'LGGGGDGDGGGGD.', '.DGGD.GD.DGD..', '......GD......'],
      ['.....LGG......', '..LG.LGGDLG...', '.LGGDDGDLGGD..', 'LGGGGDGDGGGGD.', '.DGDDGGDDGDLGG', '..LGDDGDLGDGGD', '..DhRRkDDhRRkD', '.hhRRRRkhRRRRk', '.hRRkRRkhRRRkk', '.RRRRRkkRkRRkk', '..kRRkhRRkkkk.', '....khRRRRk...', '.....kRRkk....'],
    ],
    pumpkin: [
      ['..LGG....LGG..', '.LGGGD..LGGGD.', 'LGVGGGDLGVGGGD', 'LGGVGGDGGGVGGD', '.DGGGDDDGGGGD.', '..DDGGGGDDDD..', 'G...DGDD...L..', '.GGG...GGGG...'],
      ['..LGG....LGG..', '.LGGGD..LGGGD.', 'LGGGGGDLGGGGGD', 'LGGGGDDGGGGGGD', '.DGGDLYLDGGGD.', '..DDYYYYYDDD..', '.LGGDYOYDuuq..', 'LGGGGDYDuuquq.', 'DGGGD.GDuuquq.', '.DDDGGDDuuqqq.', 'G....G...qqq..'],
      ['......GG.LGG..', '.LGG..GDLGGGD.', 'LGGGDGGDDGGGGD', '.DGRRRGGRRRDD.', '.hhRmRRRRmRRk.', 'hhRmRRRRRRmRRk', 'hRRmRRRRRRmRRk', 'hRRmRRRRRRmRRk', 'RRRmRRRRRRmRRk', 'RRRmRRRRRRmRkk', 'mRRmRRRRRRmRkk', '.mRRmRRRRmRkk.', 'LGkkkmmmmkkkGG'],
    ],
  };
  F.IDS = Object.keys(CROP);
  /** 别处带回来的种子，画写在那一处的 <代号>icons.js 里，来这儿登记：leaf 叶子本色，seed 种子本色，more 字符画里另用的颜色，rows 半大、快熟、熟了三幅，sprout 冒芽那幅（不写是两片嫩叶），giant 大个头（写法见 GIANT）。写法照上头几张表。 */
  F.add = (id, { leaf, seed, more = {}, rows, sprout, giant }) => { G.join(CROP, { [id]: rows }); Object.assign(LEAF, { [id]: leaf }); Object.assign(SEED, { [id]: seed }); Object.assign(MORE, { [id]: more }); if (sprout) SPROUT[id] = sprout; if (giant) GIANT[id] = giant; F.IDS.push(id); };
  /** 从土里提起来跟长着的时候不一样的，自己画一张，见 art/farmfield.js。 */
  F.PULLED = {};
  F.pulled = (id, v) => (F.PULLED[id] ? memo('pulled:' + id, F.PULLED[id]) : F.crop(id, 4, v));
  /** 远远看过去是什么颜色：[叶子, 果子]。 */
  F.tint = (id) => [LEAF[id], MORE[id].R || MORE[id].Y || '#fffaea'];
  F.crop = (id, step, v) => (CROP[id] ? grown(id, step, v) : grown('greens', Math.min(step, 1), v));      // 长相还没下载到的（见 art/farmfield.js），先画成刚冒芽
  const grown = (id, step, v) => memo(`crop:${id}:${step}:${v ? 1 : 0}`, () => {
    if (step === 0) return sown(id, v);
    const rows = step === 1 ? SPROUT[id] || SPROUT.two : CROP[id][step - 2];
    const c = rows.call ? rows(inkOf(id), v) : Px.map(v ? mirror(rows) : rows, inkOf(id)), body = Px.outline(c, dim(LEAF[id], 0.74)), b = Px.brush(16, body.height + 2);
    return b.ell(8, b.h - 2.6, 6.4, 1.8, 'rgba(58,36,52,0.22)').put(body, 0, 0).c;            // 脚下一点影子
  });

  // ---------- 大个头 ----------
  // 占三格乘三格，48 宽，底边对着三格的底边。
  /** 一个圆滚滚的东西：fn(u, v, 亮) 给每一点上色，u 从左 -1 到右 1，v 从上 -1 到下 1，亮是照着左上算的。 */
  const orb = (b, cx, cy, rx, ry, fn) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      const v = (y + 0.5 - cy) / ry, w = rx * Math.sqrt(Math.max(0, 1 - v * v));
      for (let x = Math.round(cx - w); x < Math.round(cx + w); x++) { const u = (x + 0.5 - cx) / w, c = fn(u, v, -0.62 * (x + 0.5 - cx) / rx - 0.74 * v, y); if (c) b.p(x, y, c); }
    }
  };
  /** 一道光分几层：k 越大越亮。tones 从暗到亮。 */
  const tone = (tones, k) => tones[G.clamp(Math.floor((k + 0.95) / 1.75 * tones.length), 0, tones.length - 1)];
  /** 大叶子：从根往尖长，中间一道筋；jag 是边上几个缺口。 */
  const frond = (b, x0, y0, x1, y1, w, c, jag) => {
    const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy)), nx = -dy / n, ny = dx / n, L = lit(c, 0.3), D = dim(c, 0.36);
    for (let i = 0; i <= n; i += 0.5) {
      const t = i / n, half = w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9)) * (jag ? 0.7 + 0.3 * Math.abs(Math.sin(t * jag)) : 1);
      for (let k = -half; k <= half; k += 0.5) { const up = nx * k + ny * k < 0; b.p(Math.round(x0 + dx * t + nx * k), Math.round(y0 + dy * t + ny * k), Math.abs(k) > half - 1 ? (up ? L : D) : up ? c : dim(c, 0.14)); }
    }
    for (let i = 1; i < n - 1; i += 0.5) b.p(Math.round(x0 + dx * i / n), Math.round(y0 + dy * i / n), lit(c, 0.5));
  };
  /** 心形的大叶子，尖朝下，顶上一个豁口。 */
  const heart = (b, cx, y, w, h, c) => {
    const T = [dim(c, 0.36), dim(c, 0.16), c, lit(c, 0.18), lit(c, 0.34)];
    for (let i = 0; i < h; i++) {
      const t = (i + 0.5) / h, half = w * (t < 0.3 ? Math.sqrt(1 - Math.pow(1 - t / 0.3, 2)) * 0.98 : 1 - Math.pow((t - 0.3) / 0.7, 1.7)), gap = (0.17 - t) * w * 1.1;
      for (let x = Math.round(cx - half); x < Math.round(cx + half); x++) {
        const d = x + 0.5 - cx, a = Math.abs(d);
        if (a < gap) continue;
        const vein = a < 0.8 || (t > 0.16 && Math.abs(((t * h - a * 0.62 + 40) % 5.5) - 0.5) < 0.5 && a < half - 1.5);
        b.p(x, y + i, vein ? (a < 0.8 ? lit(c, 0.52) : lit(c, 0.3)) : tone(T, -0.5 * d / w - 0.95 * (t - 0.42) + (a > half - 1.2 && d > 0 ? -0.5 : 0)));
      }
    }
  };
  const CLOD = ['#ac8058', '#8a6040', '#6a4630'];
  /** 大家伙坐着的那堆土。 */
  const heap = (b, cx, y, rx) => { b.ell(cx, y, rx, 4, CLOD[2]).ell(cx, y - 0.9, rx - 1, 3, CLOD[1]); for (let i = 0; i < rx; i += 1.5) b.r(Math.round(cx - rx + 3 + G.hash2(i, 41) * (rx * 2 - 7)), Math.round(y - 2 + G.hash2(i, 43) * 3), 2, 1, i % 3 ? CLOD[0] : CLOD[2]); };
  /** 卷着的须。 */
  const curl = (b, x, y, way, c) => { for (const [dx, dy] of [[0, 0], [1, -1], [2, -1], [3, 0], [3, 1], [2, 2], [1, 1]]) b.p(x + dx * way, y + dy, c); };
  const GIANT = {
    radish: [58, (b) => {
      const c = LEAF.radish;
      for (const [x, y, w] of [[7, 13, 4], [39, 13, 4], [14, 5, 4.4], [32, 5, 4.4], [23, 1, 4.6]]) frond(b, 23, 28, x, y, w, c, 14);
      heap(b, 23, 51, 22);
      orb(b, 23, 38, 20, 14.5, (u, v, k) => (v < -0.72 ? (k > 0.5 ? '#dcecae' : '#b8d082') : v < -0.55 && Math.abs(u) < 0.8 ? '#e4ecc4' : tone(['#c4b49c', '#ddd0bc', '#f4ecdc', '#fffdf4', '#ffffff'], k * 0.9)));
      for (const [x, y, w] of [[8, 36, 5], [30, 33, 6], [16, 43, 6], [33, 44, 5], [12, 30, 3]]) b.r(x, y, w, 1, '#d2c2ac');
      b.r(18, 24, 10, 2, dim(c, 0.3)).r(19, 23, 8, 2, c);
      heap(b, 23, 52.5, 17);
    }],
    napa: [58, (b) => {
      heap(b, 23, 51, 21);
      const g = LEAF.napa;
      /** 一片帮子：当中白，边上一圈浅的起皱，当间几道筋。 */
      const slab = (cx, cy, rx, ry, c, side) => orb(b, cx, cy, rx, ry, (u, v, k, y) => {
        const q = u * side, rim = 0.8 + 0.12 * ((y >> 1) & 1);
        if (q > rim || v < -0.88) return lit(c, 0.46);
        if (Math.abs(q + 0.35) < 0.16 + v * 0.1) return v > -0.7 ? '#f8f6e0' : lit(c, 0.5);
        return ((y + Math.round(q * 9)) % 7 === 0 && q > -0.1) ? lit(c, 0.28) : q > rim - 0.16 ? dim(c, 0.1) : tone([dim(c, 0.3), dim(c, 0.14), c, lit(c, 0.14)], k);
      });
      slab(11, 33, 10.5, 20, g, -1); slab(35, 33, 10.5, 20, dim(g, 0.1), 1); slab(16, 26, 11.5, 24, lit(g, 0.16), -1); slab(30, 26, 11.5, 24, g, 1);
      orb(b, 23, 27, 12, 26, (u, v, k, y) => {
        if (v < -0.55) return (y + Math.round((u + 1) * 7)) % 4 === 0 ? '#d4e494' : k > 0.5 ? '#fdfbd8' : '#f0f4bc';
        const a = Math.abs(u); return a < 0.07 ? '#dfe2c2' : a < 0.42 ? (u < 0 ? '#fffef4' : '#f6f2de') : a < 0.5 ? '#e2ecb0' : u < 0 ? '#f0f4bc' : '#dce8a0';
      });
      slab(5, 43, 6.5, 10, g, -1); slab(41, 43, 6.5, 10, dim(g, 0.12), 1); heap(b, 23, 53, 16);
    }],
    melon: [44, (b) => {
      heap(b, 23, 38, 22);
      const Q = MORE.melon;
      orb(b, 23, 22, 22.5, 17.5, (u, v, k, y) => {
        const a = Math.asin(u) / 1.5708 * 4.5, wob = Math.sin(y * 1.1) * 0.13 + Math.sin(y * 0.45 + 2) * 0.07;
        return Math.abs(((a + wob + 40.5) % 1) - 0.5) < 0.21 ? (k > 0.35 ? '#3d9450' : k > -0.45 ? Q.m : Q.k) : tone(['#3f8f4a', '#5fb050', Q.R, '#a4de78', '#d8f4a6'], k * 0.95);
      });
      b.ell(12, 11, 4, 2, '#f0ffd0').ell(8, 16, 1.5, 2, '#f0ffd0');
      b.r(22, 3, 3, 3, '#4a7a34').r(22, 3, 1, 3, '#8ab05a').r(23, 1, 4, 2, '#5f8a3c'); curl(b, 28, 1, 1, '#6a9a3c');
      frond(b, 29, 6, 42, 3, 4, LEAF.melon, 9); frond(b, 18, 6, 5, 4, 4, LEAF.melon, 9);
      heap(b, 23, 39.5, 15);
    }],
    pumpkin: [46, (b) => {
      heap(b, 23, 40, 22);
      const Q = MORE.pumpkin, T = [Q.k, '#b04c1c', Q.m, '#dc7224', Q.R, '#f8a044', Q.h];
      const lobe = (cx, rx, ry, k0) => orb(b, cx, 25, rx, ry, (u, v) => (u < -0.88 && cx > 8 ? Q.m : tone(T, k0 - Math.abs(u + 0.28) * 0.62 - v * 0.26 - (v > 0.55 ? 0.3 : 0) + 0.36)));
      lobe(7, 7, 14.5, -0.02); lobe(39, 7, 14.5, -0.5); lobe(14, 8, 16, 0.12); lobe(32, 8, 16, -0.26); lobe(23, 8.5, 16.5, -0.06);
      b.ell(6.5, 17, 1.6, 3, '#ffe2ac').ell(12.5, 14, 1.8, 2.4, '#ffe2ac').ell(21, 13.5, 1.6, 2, '#ffd08a');
      b.ell(23, 10, 7, 2.2, '#a84e1a').r(21, 3, 5, 7, '#6f8a3a').r(21, 3, 2, 7, '#a4b85a').r(25, 3, 1, 7, '#4a6030').r(20, 9, 7, 1, '#4a6030').r(22, 1, 5, 2, '#8aa448').r(23, 1, 2, 1, '#c0d080');
      frond(b, 28, 9, 42, 6, 5, LEAF.pumpkin, 7); frond(b, 18, 9, 6, 5, 4.6, LEAF.pumpkin, 7); curl(b, 16, 2, -1, '#6a9a3c');
      heap(b, 23, 41.5, 15);
    }],
    taro: [62, (b) => {
      const c = LEAF.taro, Q = MORE.taro;
      for (const [x0, x1, y1] of [[19, 10, 9], [27, 36, 11], [23, 23, 6]]) for (let y = y1; y < 40; y++) { const t = (y - y1) / (40 - y1), x = Math.round(x1 + (x0 - x1) * t * t) - 1; b.r(x, y, 3, 1, '#8cb060').p(x, y, '#c4dc94').p(x + 2, y, '#6a8a4a'); }
      heap(b, 23, 55, 21);
      heart(b, 36, 7, 10, 26, dim(c, 0.08)); heart(b, 10, 5, 10, 27, c); heart(b, 23, 0, 12.5, 30, lit(c, 0.06));
      orb(b, 23, 44.5, 15.5, 11, (u, v, k) => (Math.abs(((v * 3.2 + u * u * 0.5 + 9.5) % 1) - 0.5) < 0.1 ? Q.k : tone([Q.k, '#8a5a3c', Q.R, '#bc8860', Q.h], k * 0.9)));
      for (let i = 0; i < 14; i++) b.p(Math.round(11 + G.hash2(i, 61) * 24), Math.round(38 + G.hash2(i, 67) * 12), i % 2 ? Q.k : '#dcb48c');
      for (const [x, y] of [[8, 48], [38, 49]]) b.ell(x, y, 4.6, 4, Q.k).ell(x - 0.5, y - 0.5, 3.8, 3.2, Q.R).ell(x - 1.4, y - 1.6, 1.6, 1, Q.h).r(x, y - 7, 2, 4, '#f0a0b4').r(x, y - 7, 1, 4, '#fbd0dc');
      heap(b, 23, 56.5, 17);
    }],
  };
  F.giant = (id) => memo('giant:' + (GIANT[id] ? id : ''), () => { const [h, draw] = GIANT[id] || GIANT.radish, b = Px.brush(46, h); draw(b); return Px.outline(b.c, LINE); });

  /** 画作物、大个头的家伙什，art/farmfield.js 也用。 */
  F.kit = { CANE, orb, tone, frond, heart, heap, curl, tuft };

  // ---------- 荒着的地 ----------
  const STRAW = { '': '#74b04a', spring: '#86c456', summer: '#5aa040', autumn: '#c6a648', snow: '#b8a07a' };      // 荒草每个季节什么颜色
  /** 荒草：0 矮的一丛，1 高的、抽了穗，2 开着野花，3 一蓬带刺的。look 是季节，见 G.Year.look。 */
  F.weed = (v, look) => memo(`weed:${v}:${look || ''}`, () => {
    const c = STRAW[look || ''] || STRAW[''], pal = { L: lit(c, 0.34), G: c, D: dim(c, 0.34) }, ear = look === 'autumn' || look === 'snow' ? '#f0dca0' : '#dcd68a', bloom = look === 'snow' ? '#ffffff' : look === 'autumn' ? '#e8803a' : '#f4a0b8';
    const b = Px.brush(14, [9, 20, 14, 13][v]);
    if (v === 0) b.put(tuft(9, [[4, 2, 1], [8, 10, 0], [3, 0, 4], [6, 5, 2], [8, 8, 3], [10, 13, 3]])(pal), 0, 0);
    if (v === 1) {
      b.put(tuft(20, [[5, 3, 2], [8, 10, 0], [4, 0, 8], [6, 6, 5], [8, 8, 7], [10, 13, 6]])(pal), 0, 0);
      for (const [x, y] of [[3, 0], [10, 0], [6, 3], [12, 5], [0, 7]]) b.r(x, y, 2, 4, ear).r(x + 1, y + 1, 1, 3, dim(ear, 0.2));
    }
    if (v === 2) {
      b.put(tuft(14, [[4, 3, 2], [8, 9, 1], [3, 0, 7], [6, 6, 5], [8, 12, 6], [10, 13, 9]])(pal), 0, 0);
      for (const [x, y] of [[3, 2], [9, 1], [12, 6], [1, 7]]) b.r(x - 1, y, 3, 1, bloom).r(x, y - 1, 1, 3, bloom).p(x, y, '#ffe08a');
    }
    if (v === 3) {
      b.ell(7, 8, 6.6, 5, pal.D).ell(4, 7, 3.4, 3, c).ell(9.6, 6.4, 3.8, 3.4, c).ell(6.6, 9.6, 3.6, 2.6, c).ell(3.2, 5.8, 1.6, 1, pal.L).ell(8.8, 4.8, 1.8, 1, pal.L);
      for (const [x, y] of [[5, 5], [11, 6], [7, 8], [3, 9], [10, 10]]) b.r(x, y, 2, 2, look === 'snow' ? '#8a6a4a' : '#a8784a').p(x, y, '#dcb880');
      for (const [x, y] of [[0, 6], [13, 5], [6, 1], [10, 2], [1, 10], [12, 11]]) b.p(x, y, pal.D);
    }
    const body = Px.outline(look === 'snow' ? O.kit.snowed(b.c, 1) : b.c, dim(c, 0.72)), q = Px.brush(16, body.height + 2);
    return q.ell(8, q.h - 2.6, 6.8, 2, 'rgba(58,36,52,0.24)').put(body, 0, 0).c;
  });

  /** 敲出来的裂纹，一下比一下多。 */
  const crack = (b, list, n, c, l) => list.slice(0, n).forEach((pts) => pts.slice(1).forEach(([x, y], i) => b.line(pts[i][0] + 1, pts[i][1], x + 1, y, l).line(pts[i][0], pts[i][1], x, y, c)));
  /** 石头：v 0–2 三种，hurt 敲了几下（0–2）。 */
  F.rock = (v, hurt) => memo(`rock:${v}:${hurt || 0}`, () => {
    const [w, h, c] = [[14, 12, '#a9a4a4'], [14, 10, '#b8aea2'], [14, 13, '#9c9aa6']][v], b = Px.brush(w, h), L = lit(c, 0.42), D = dim(c, 0.34);
    b.ell(w / 2, h / 2 + 0.5, w / 2, h / 2 - 0.4, D).ell(w / 2 - 0.6, h / 2, w / 2 - 0.8, h / 2 - 1, c).ell(w * 0.36, h * 0.32, w * 0.27, h * 0.2, L).ell(w * 0.3, h * 0.27, 1.6, 1, '#f2ece0');
    if (v === 2) b.ell(10.5, 8.5, 3, 3, dim(c, 0.12)).ell(9.8, 7.6, 2, 1.6, lit(c, 0.2));
    b.r(0, h - 3, 3, 2, '#6a9a4a').p(1, h - 4, '#8abc5e').r(w - 4, h - 2, 3, 1, '#5a8a42');                     // 脚上长了青苔
    crack(b, [[[8, 1], [6, 4], [9, 6], [7, h - 2]], [[1, 5], [5, 6], [6, 4]], [[9, 6], [12, 5], [13, 7]]], hurt ? hurt + 1 : 0, '#4a3f4e', lit(c, 0.5));
    if (hurt > 1) b.clear(w - 3, 0, 3, 3).clear(0, 0, 2, 3).p(w - 2, 3, L);
    return out(b);
  });
  /** 树桩：v 0 矮的，1 带根、长了蘑菇；hurt 砍了几下（0–2）。 */
  F.stump = (v, hurt) => memo(`stump:${v}:${hurt || 0}`, () => {
    const b = Px.brush(14, 13), D = WOODD;
    b.r(2, 5, 10, 7, WOOD).r(2, 5, 2, 7, lit(WOOD, 0.24)).r(10, 5, 2, 7, D).r(6, 7, 1, 5, dim(WOOD, 0.2)).r(8, 8, 1, 4, dim(WOOD, 0.2)).r(0, 10, 3, 3, WOOD).r(0, 10, 2, 1, lit(WOOD, 0.24)).r(11, 11, 3, 2, D).r(5, 11, 4, 2, WOOD);
    b.ell(7, 4, 5.4, 3.2, '#d9b078').ell(7, 3.8, 4.6, 2.6, '#ecca90').ell(7, 4, 3, 1.6, '#c99a5c').ell(7, 4, 2, 1, '#ecca90').p(7, 4, D);
    if (v) b.r(0, 7, 3, 1, '#e2583f').r(0, 6, 2, 1, '#f08a6a').p(1, 7, '#fff8e8').r(1, 8, 1, 2, '#f4e6c6').r(12, 8, 2, 1, '#e2583f').p(12, 7, '#f08a6a').r(12, 9, 1, 2, '#f4e6c6');
    if (hurt) b.r(2, 7, 4, 2, '#ecca90').r(2, 8, 3, 1, D).clear(2, 7, 1, 1);
    if (hurt > 1) b.r(8, 6, 4, 3, '#ecca90').r(9, 7, 3, 1, D).clear(11, 6, 1, 3).line(7, 1, 5, 6, D).line(8, 3, 10, 5, D);
    return out(b);
  });
  /** 没开的那几垄拦着的矮竹篱。h 横着 16 宽一段，v 竖着 6 宽一段，一段接一段；v 是两种样子。 */
  F.fence = (dir, v) => memo(`fence:${dir}:${v ? 1 : 0}`, () => {
    const [L, M, D] = CANE;
    if (dir === 'v') {
      const b = Px.brush(6, 24);
      b.r(1, 0, 4, 24, LINE).r(2, 0, 1, 24, L).r(3, 0, 1, 24, D);                                                   // 横杆竖着看
      b.r(1, 9 + (v ? 2 : 0), 4, 13, LINE).r(0, 10 + (v ? 2 : 0), 6, 11, LINE).r(1, 10 + (v ? 2 : 0), 4, 11, M).r(1, 10 + (v ? 2 : 0), 1, 11, L).r(4, 10 + (v ? 2 : 0), 1, 11, D).r(1, 14, 4, 1, D).r(1, 13, 4, 1, '#c8583a');
      return b.c;
    }
    const b = Px.brush(16, 13);
    b.r(0, 3, 16, 4, LINE).r(0, 4, 16, 1, L).r(0, 5, 16, 1, D).r(0, 8, 16, 3, LINE).r(0, 9, 16, 1, M);
    for (const [x, y] of v ? [[2, 1], [10, 0]] : [[2, 0], [10, 1]]) b.r(x, y, 4, 13 - y, LINE).r(x + 1, y + 1, 2, 11 - y, M).r(x + 1, y + 1, 1, 11 - y, L).p(x + 1, y + 1, '#fff2c0').r(x, 4, 4, 2, '#c8583a').r(x, 4, 4, 1, '#e88a62');      // 红绳扎着
    return b.c;
  });
  /** 稻草人：旧草帽、旧褂子，胳膊上落着一只麻雀。 */
  F.scare = () => memo('scare', () => {
    const b = Px.brush(24, 36), T = PAL.thatch, S = '#5f86b0';
    b.r(11, 12, 2, 24, WOODD).r(11, 12, 1, 24, WOOD).r(1, 17, 22, 2, WOODD).r(1, 17, 22, 1, WOOD);
    b.r(3, 15, 18, 6, S).r(3, 15, 18, 1, lit(S, 0.3)).r(3, 20, 18, 1, dim(S, 0.3)).r(7, 15, 10, 14, S).r(7, 15, 1, 13, lit(S, 0.24)).r(15, 16, 2, 13, dim(S, 0.26)).r(11, 15, 1, 13, dim(S, 0.3));
    for (let x = 7; x < 17; x += 2) b.r(x, 29, 1, 2 + (x % 3), T).p(x + 1, 29, '#c09a44');                       // 下摆露出来的草
    for (const [x, d] of [[0, 1], [21, -1]]) b.r(x, 15, 3, 6, T).r(x + (d > 0 ? 0 : 2), 16, 1, 6, '#f0d88a').p(x + 1, 21, T).p(x + 1, 17, '#c09a44');
    b.r(13, 22, 4, 4, '#d8604a').r(13, 22, 4, 1, '#f08a6a').p(12, 23, '#fff8e8').p(17, 25, '#fff8e8').r(8, 24, 3, 3, '#e8c25a').p(8, 24, '#fff0b0');
    b.ell(12, 10, 5, 4.6, '#f0dcb0').ell(11.4, 9.4, 3.6, 3, '#fbeccb').p(10, 10, LINE).p(14, 10, LINE).r(10, 12, 5, 1, '#c8583a').p(9, 11, '#c8583a').p(15, 11, '#c8583a').p(8, 10, '#f4a890');
    b.r(4, 6, 16, 2, T).r(4, 6, 16, 1, '#f4dc8a').r(3, 7, 18, 1, '#c09a44').r(7, 2, 10, 4, T).r(8, 1, 8, 1, '#f4dc8a').r(7, 2, 2, 3, '#f4dc8a').r(7, 5, 10, 1, '#c8353f').p(5, 5, T).p(19, 8, T);
    b.ell(20.5, 13, 2.4, 1.8, '#9a6a48').r(21, 10, 2, 2, '#8a5a3c').p(23, 11, '#f0b040').p(21, 11, LINE).r(18, 12, 2, 1, '#6a4430').r(19, 14, 3, 1, '#e8cfa8');
    return out(b);
  });

  // 她写在木牌上的字：别踩，有菜。11 乘 11 的点阵
  const HAND = {
    别: ['#####....#.', '#...#..#.#.', '#...#..#.#.', '#####..#.#.', '..#....#.#.', '#####..#.#.', '..#.#..#.#.', '..#.#..#.#.', '.#..#....#.', '.#..#....#.', '#..##..###.'],
    踩: ['####....##.', '#..#.###...', '#..#.#.#..#', '####..#.#.#', '..#.....#..', '#.#.#######', '#.##...#...', '#.#...###..', '#.##.#.#.#.', '###.#..#..#', '.......#...'],
    有: ['....#......', '....#......', '##########.', '...#.......', '..#######..', '.##.....#..', '#.#######..', '..#.....#..', '..#######..', '..#.....#..', '..#....##..'],
    菜: ['..#....#...', '##########.', '..#....#...', '......###..', '.#####.....', '.#..#...#..', '..#..#.#...', '....#......', '##########.', '...###.....', '###.#.###..'],
  };
  const write = (b, ch, x, y, c) => HAND[ch].forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') b.p(x + i, y + j, c); }));
  /** 田头木牌，她写的：别踩，有菜。小的只认得出几笔和一棵小白菜。 */
  F.sign = () => memo('sign', () => {
    const b = Px.brush(16, 22);
    b.r(7, 11, 2, 11, WOODD).r(7, 11, 1, 11, WOOD);
    b.r(0, 1, 16, 11, WOODL).r(0, 1, 16, 1, PALE).r(0, 11, 16, 1, WOODD).r(15, 2, 1, 9, dim(WOODL, 0.2)).r(0, 6, 9, 1, dim(WOODL, 0.14)).p(1, 2, WOODD).p(14, 2, WOODD).p(1, 10, WOODD).p(14, 10, WOODD).clear(0, 1, 1, 1).clear(15, 11, 1, 1);
    for (const [x, y, w, h] of [[2, 3, 3, 1], [3, 3, 1, 3], [6, 3, 1, 3], [7, 4, 2, 1], [2, 7, 4, 1], [3, 8, 1, 2], [7, 7, 1, 3], [6, 9, 3, 1]]) b.r(x, y, w, h, '#6a3a2a');
    b.ell(12, 5.6, 2, 1.9, '#4f9a3f').p(11, 4, '#8fd46a').p(12, 5, '#8fd46a').r(11, 7, 3, 2, '#fff8e8').p(13, 8, '#dcd4b8');
    return out(b);
  });

  /** 立在地当中的竹竿，顶上横着一截挂灯的。灯另外画，见 view/farm.js、art/farmlore.js。 */
  F.pole = () => memo('pole', () => {
    const b = Px.brush(14, 40), [L, M, D] = CANE;
    b.r(3, 1, 2, 38, M).r(3, 1, 1, 38, L).r(4, 1, 1, 38, D);
    for (const k of [8, 17, 26, 34]) b.r(3, k, 2, 1, D);
    b.r(1, 3, 11, 1, M).r(1, 4, 11, 1, D).r(11, 4, 1, 2, WOODD).r(3, 2, 2, 3, '#a8443a');
    return out(b);
  });
  /** 那坛酒开了以后，田头留下的：tree 刚种下的小树，系着红布条 | wine 新埋的一坛，露着封口。 */
  F.kept = (kind, look) => memo(`kept:${kind}:${look || ''}`, () => {
    const b = Px.brush(18, 23), leaf = { spring: '#9ccf62', autumn: '#e0903a' }[look] || '#5aa040';
    b.ell(9, 20.4, 7, 2.2, '#7a4f38').ell(9, 19.8, 5.4, 1.4, '#a4855f').p(5, 20, '#dcc79f').p(12, 19, '#dcc79f');
    if (kind === 'wine') {
      b.r(5, 13, 8, 6, '#8a5a40').r(5, 13, 2, 6, '#b87850').r(12, 14, 1, 5, '#5f3a2a').r(5, 11, 8, 3, '#c8353f').r(5, 11, 8, 1, '#f08a6a').r(4, 13, 10, 1, '#e6cf9a').r(7, 15, 4, 4, '#fff3d6').r(8, 16, 2, 1, '#8a5a40');
      return out(b);
    }
    b.r(8, 8, 2, 12, WOOD).r(8, 8, 1, 12, WOODL).line(8, 12, 5, 9, WOOD).line(9, 11, 13, 8, WOOD);
    if (look === 'snow') b.r(4, 8, 2, 1, '#ffffff').r(12, 7, 3, 1, '#ffffff').r(7, 7, 4, 1, '#ffffff');
    else for (const [x, y, r] of [[4.4, 8, 3.2], [13.4, 7, 3.2], [9, 4, 3.8]]) b.ell(x, y, r, r * 0.86, leaf).ell(x - 0.8, y - 0.9, r * 0.5, r * 0.4, lit(leaf, 0.35)).r(Math.round(x), Math.round(y + r * 0.5), 2, 1, dim(leaf, 0.24));
    b.r(7, 13, 4, 2, '#c8353f').r(7, 13, 4, 1, '#f08a6a').r(11, 14, 2, 3, '#c8353f');
    return out(b);
  });

  // ---------- 水渠、暖棚 ----------
  /** 竹筒水渠：劈开的竹子一根接一根，横在 beds 垄地的北边，一垄 32 宽；每垄当中开个口子往下淌。四帧。 */
  F.canal = (f, beds) => memo(`canal:${f}:${beds}`, () => {
    const len = beds * 32, b = Px.brush(len, 20), [L, M, D] = CANE, W = ['#d8f6f8', '#8fdce4', '#58bcd2'];
    for (let x = 0; x < len; x += 32) for (const [x0, x1] of [[x - 3, x + 4], [x + 4, x - 3]]) for (let y = 7; y < 19; y++) { const q = Math.round(x0 + (x1 - x0) * (y - 7) / 11); b.r(q - 1, y, 4, 1, LINE).r(q, y, 2, 1, y % 5 === 0 ? D : M).p(q, y, L); }
    b.r(0, 0, len, 10, LINE).r(0, 1, len, 1, L).r(0, 2, len, 3, W[2]).r(0, 2, len, 1, W[1]).r(0, 5, len, 1, L).r(0, 6, len, 2, M).r(0, 8, len, 1, D);
    for (let x = 0; x < len; x += 16) { const q = (x + f * 4) % len; b.r(q, 3, 6, 1, W[0]).r((q + 9) % len, 4, 4, 1, W[1]).r((q + 7) % len, 2, 3, 1, W[0]); }
    for (let x = 27; x < len; x += 32) b.r(x, 5, 1, 4, D).r(x + 1, 5, 1, 4, '#fff2c0').r(x, 1, 1, 1, D).r(x - 1, 4, 4, 1, L);                      // 竹节，压着水
    for (let x = 15; x < len; x += 32) {
      b.r(x - 1, 5, 4, 5, LINE).r(x, 4, 2, 15, W[1]).r(x, 4, 1, 15, W[0]);
      for (let y = 5 + f; y < 18; y += 4) b.r(x, y, 2, 1, '#ffffff').p(x + 1, y + 1, W[2]);
      b.r(x - 2, 18, 6, 1, W[1]).r(x - 3 + (f & 1), 17, 1, 1, '#ffffff').r(x + 4 - (f & 1), 16 + (f >> 1), 1, 1, '#ffffff').r(x - 1, 19, 4, 1, W[2]);
    }
    return b.c;
  });

  const ARCH = 17;                                                 // 棚顶比地面高出多少
  /** 一道拱：左脚、右脚落在第 y 行，当中拱起来。 */
  const hoop = (b, y, c, d) => { for (let x = 0; x < 32; x++) { const u = (x - 15.5) / 16, h = Math.round(ARCH * Math.sqrt(1 - u * u)), n = Math.round(ARCH * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u) + 1 / 16, 2)))); b.r(x, y - h, 1, Math.max(1, h - n), x < 16 ? c : d); } };
  /**
   * 暖棚：竹架子糊油纸，盖住一垄（两列八行）。32 宽，144 高，底边对着那一垄的底边，顶上多出 16。
   * back 画在作物后头，front 画在前头，纸是半透明的；f 0、1 是门口那角纸叫风掀着。
   */
  F.shed = (part, f) => memo(`shed:${part}:${f ? 1 : 0}`, () => {
    const H = 144, b = Px.brush(32, H), [L, M, D] = CANE, rise = (x) => ARCH * Math.sqrt(1 - Math.pow((x - 15.5) / 16, 2));
    if (part === 'back') {
      for (let x = 0; x < 32; x++) { const h = Math.round(rise(x)); b.r(x, 19 - h, 1, h + 1, 'rgba(255,240,206,0.5)').r(x, 20, 1, H - 20, 'rgba(255,238,196,0.12)'); }
      hoop(b, 19, LINE, LINE); hoop(b, 20, M, D);
      b.r(0, 20, 32, 1, 'rgba(58,36,52,0.35)');
      for (let y = 20; y < H; y += 15) b.r(0, y - 6, 2, 8, D).r(0, y - 6, 1, 8, M).r(30, y - 6, 2, 8, D);                            // 两边落地的桩
      return b.c;
    }
    for (let x = 0; x < 32; x++) {                                  // 油纸：左边亮，右边暗，越往下越透
      const h = rise(x), top = Math.round(19 - h), low = Math.round(H - 2 - h), u = (x - 15.5) / 16;
      b.r(x, top, 1, low - top, u < -0.72 ? 'rgba(236,206,150,0.42)' : u < -0.2 ? 'rgba(255,248,224,0.3)' : u < 0.45 ? 'rgba(255,238,196,0.2)' : 'rgba(220,182,124,0.3)');
    }
    for (let y = 34; y < H - 2; y += 15) { hoop(b, y - 1, 'rgba(255,250,226,0.7)', 'rgba(240,216,160,0.6)'); hoop(b, y, M, D); }      // 一道道竹拱
    for (const x of [5, 15, 26]) { const y0 = Math.round(19 - rise(x)), y1 = Math.round(H - 2 - rise(x)); b.r(x, y0, 1, y1 - y0, 'rgba(216,192,106,0.75)').r(x + 1, y0, 1, y1 - y0, 'rgba(120,92,50,0.3)'); }
    for (const [x, y, n] of [[8, 26, 9], [10, 24, 7], [9, 56, 8], [11, 54, 5], [8, 101, 9], [10, 99, 6]]) for (let i = 0; i < n; i++) b.p(x - (i >> 1), y + i, 'rgba(255,255,255,0.75)');      // 反光
    for (const x of [0, 31]) b.r(x, 19, 1, H - 21, LINE);
    hoop(b, 18, LINE, LINE); hoop(b, H - 3, LINE, LINE); hoop(b, H - 2, L, M); hoop(b, H - 1, LINE, LINE);
    b.r(1, H - 6, 2, 5, M).r(1, H - 6, 1, 5, L).r(29, H - 6, 2, 5, D).r(0, H - 1, 4, 1, LINE).r(28, H - 1, 4, 1, LINE);
    for (let x = 4; x < 28; x++) { const y = Math.round(H - 1 - rise(x)) + 1, n = x < 12 ? 6 + (x >> 1) - (f && x < 8 ? 3 : 0) : x > 21 ? 4 : 3; b.r(x, y, 1, n, 'rgba(255,244,214,0.62)').p(x, y + n, 'rgba(154,130,54,0.8)'); }      // 门口卷起来的纸
    b.r(13, H - 17, 5, 3, '#c8583a').r(13, H - 17, 5, 1, '#e88a62').p(15, H - 16, PAL.gold);
    return b.c;
  });

  // ---------- 鸡舍 ----------
  const COAT = [['#fffaf0', '#dcd2c4', '#ffffff'], ['#d8924a', '#a8642e', '#f0bc78'], ['#6a6470', '#454050', '#e8e4ec']];      // 白的、黄的、芦花的：本色、暗、亮
  const HEN = [
    ['.........rr..', '.d.......rr..', 'dd......CCC..', 'dCd....CCCEy.', 'dCCd..CCCCCyy', '.CCCCCCCCCr..', '.CCCCCCCCCC..', '.CCdddLCCCC..', '..CCdddCCC...', '...CCCCCC....', '....o..o.....', '....oo.oo....'],
    ['.........rr..', '.d.......rr..', 'dd......CCC..', 'dCd....CCCEy.', 'dCCd..CCCCCyy', '.CCCCCCCCCr..', '.CCCCCCCCCC..', '.CCdddLCCCC..', '..CCdddCCC...', '...CCCCCC....', '...o....o....', '...oo...oo...'],
    ['.............', '.d...........', 'dd...........', 'dCd..........', 'dCCd.........', '.CCCCCCCC....', '.CCCCCCCCCC..', '.CCdddLCCCCr.', '..CCdddCCCCrr', '...CCCCCCCEC.', '....o..o..CCy', '....oo.oo..y.'],
    ['..........rr.', 'd.........rr.', 'dd.......CCC.', 'dCd.....CCCEy', 'dCCd..CCCCCyy', '.CCCCCCCCCr..', '.CCdddLCCCC..', '.CdddddCCCC..', '..CCdddCCC...', '...CCCCCC....', '....o..o.....', '....oo.oo....'],
  ];
  /** 鸡，脸朝 right 或 left。v 0 白 1 黄 2 芦花；f 0 站着 1 迈步 2 低头啄 3 伸脖子。 */
  F.hen = (v, dir, f) => memo(`hen:${v}:${dir}:${f}`, () => {
    if (dir === 'left') return Px.flipX(F.hen(v, 'right', f));
    const [C1, d, L] = COAT[v], b = Px.brush(13, 12);
    b.put(Px.map(HEN[f], { C: C1, d, L, r: '#e2483a', E: LINE, y: '#f2a83a', o: '#e09030' }), 0, 0);
    if (v === 2) for (const [x, y] of [[2, 5], [4, 6], [7, 6], [9, 5], [3, 8], [6, 9]]) b.p(x, y, L);
    return out(b);
  });
  F.egg = () => memo('egg', () => out(Px.brush(7, 8).ell(3.5, 4.4, 3.4, 3.8, '#c8935e').ell(3.2, 4, 3, 3.4, '#f0c494').ell(2.4, 2.8, 1.2, 1.2, '#fff4e0').p(4, 5, '#dca470')));
  /** 从洞里探出头来的鸡，way 是脸朝哪边：1 右 -1 左。 */
  const peep = (b, x, y, way) => b.r(x, y, 4, 4, '#fffaf0').r(x, y + 3, 5, 2, '#dcd2c4').r(x + 1, y - 2, 2, 2, '#e2483a').p(x + (way > 0 ? 3 : 0), y + 1, LINE).r(x + (way > 0 ? 4 : -1), y + 2, 1, 1, '#f2a83a');
  const nest = (b, x, y, n) => { b.ell(x + 4, y + 1.6, 4.4, 1.8, '#c09a44').ell(x + 4, y + 1, 4, 1.2, '#f0d88a'); for (let i = 0; i < n; i++) b.r(x + 2 + i * 2, y - 1, 2, 2, '#f0c494').p(x + 2 + i * 2, y - 1, '#fff4e0'); };
  const slats = (b, x, y, w, h) => { b.r(x, y, w, h, '#4a3438'); for (let i = 0; i < w; i += 3) b.r(x + i, y, 1, h, CANE[1]).p(x + i, y, CANE[0]); b.r(x, y + (h >> 1), w, 1, CANE[2]); };
  /** 鸡舍：lv 1 竹笼子盖草，2 木头屋子带跳板，3 瓦顶两层，4 三层的楼（在 art/farmyard.js，没到先画三级的）；32 宽。f 0、1 是鸡缩着、探出头来。 */
  F.coop = (lv, f) => (lv > 3 ? (F.roost ? F.roost(f) : F.coop(3, f)) : pen(lv, f));
  const pen = (lv, f) => memo(`coop:${lv}:${f ? 1 : 0}`, () => {
    const roof = O.kit.roofAt, b = Px.brush(30, [0, 27, 34, 43][lv]);
    if (lv === 1) {
      slats(b, 3, 11, 24, 14); b.r(2, 10, 2, 17, WOODD).r(26, 10, 2, 17, WOODD).r(2, 10, 1, 17, WOOD).r(2, 24, 26, 2, WOODD).r(2, 24, 26, 1, WOOD);
      b.ell(15, 19, 5, 6, WOODD).ell(15, 19, 4, 5, '#2f2230').r(10, 20, 10, 6, WOODD).r(11, 20, 8, 5, '#2f2230');
      if (f) peep(b, 12, 18, 1); else b.p(13, 19, '#fff2c0').p(16, 19, '#fff2c0');
      roof(b, 0, 1, 30, 12, 5, PAL.thatch, 'thatch'); b.r(4, 0, 22, 1, '#f4dc8a');
      nest(b, 20, 24, 0);
    } else if (lv === 2) {
      b.r(3, 29, 2, 5, WOODD).r(25, 29, 2, 5, WOODD).r(5, 30, 20, 3, 'rgba(58,36,52,0.5)');
      O.kit.planksV(b, 2, 14, 26, 16, '#c68f58', '#9a6438', 4); b.r(2, 14, 26, 2, '#7a4c2c').r(2, 28, 26, 2, WOODD).r(2, 28, 26, 1, WOOD);
      b.r(4, 17, 9, 11, WOODD).r(5, 18, 7, 10, '#2f2230').r(5, 18, 7, 1, '#1f1622');
      if (f) peep(b, 7, 21, 1); else b.p(7, 22, '#fff2c0').p(10, 22, '#fff2c0');
      b.r(15, 18, 11, 7, WOODD); slats(b, 16, 19, 9, 5); nest(b, 16, 25, 2);
      for (let i = 0; i < 6; i++) b.r(3 - (i >> 1), 28 + i, 8, 1, i % 2 ? '#7a4c2c' : WOODL);                                    // 跳板
      roof(b, 0, 2, 30, 14, 5, PAL.thatch, 'thatch'); b.r(4, 1, 22, 2, '#f4dc8a').r(4, 2, 22, 1, '#c09a44');
      for (const x of [8, 15, 22]) b.r(x, 1, 1, 14, '#a8843a');
    } else {
      b.r(2, 24, 26, 18, '#c68f58'); slats(b, 13, 28, 14, 11); O.kit.planksV(b, 2, 24, 11, 18, '#c68f58', '#9a6438', 4); b.r(2, 40, 26, 2, WOODD).r(12, 26, 2, 15, WOODD).r(26, 26, 2, 15, WOODD).r(2, 26, 1, 15, WOOD);
      b.r(4, 30, 7, 11, WOODD).r(5, 31, 5, 10, '#2f2230'); if (f) peep(b, 6, 34, 1); else b.p(6, 35, '#fff2c0').p(8, 35, '#fff2c0');
      nest(b, 16, 37, 3);
      b.r(3, 15, 24, 10, PAL.plaster).r(3, 15, 24, 2, '#cbb48e').r(3, 15, 1, 10, WOODD).r(26, 15, 1, 10, WOODD).r(1, 24, 28, 2, WOOD).r(1, 24, 28, 1, WOODL);      // 楼上刷了白灰
      b.ell(15, 20, 3.6, 3.4, WOODD).ell(15, 20, 2.6, 2.4, '#ffe9a8').r(15, 18, 1, 5, WOODD).r(12, 20, 6, 1, WOODD);
      for (const x of [6, 22]) b.r(x, 18, 3, 3, '#d8443a').p(x + 1, 19, PAL.gold);
      roof(b, 0, 5, 30, 12, 5, '#c8583a', 'tile'); b.r(4, 4, 22, 2, '#8a3a28').r(4, 4, 22, 1, '#e88a62');
      b.r(14, 1, 1, 4, WOODD).r(11, 1, 6, 2, PAL.gold).r(16, 0, 2, 2, PAL.gold).p(18, 1, '#f2a83a').p(16, -1, '#e2483a').r(10, 0, 2, 2, '#e0a830').p(17, 0, LINE);                          // 屋脊上的铁公鸡
      b.r(28, 17, 1, 2, WOODD).r(27, 19, 3, 4, '#f0553a').r(27, 20, 2, 2, '#ffc44d').r(27, 23, 3, 1, PAL.gold);
    }
    return out(b);
  });

  // ---------- 石磨 ----------
  /** 一坛酒：红布封口，肚子上贴着红纸。 */
  const crock = (b, x, y, c) => {
    b.ell(x, y + 7.5, 5.4, 6, dim(c, 0.3)).ell(x - 0.5, y + 7.1, 4.7, 5.2, c).r(Math.round(x) - 4, y + 4, 1, 5, lit(c, 0.45)).r(Math.round(x) - 3, y + 1, 6, 2, '#d8443a').r(Math.round(x) - 3, y, 6, 1, '#f08a6a').r(Math.round(x) - 3, y + 3, 6, 1, '#e6cf9a');
    return b.r(Math.round(x) - 2, y + 6, 4, 4, '#d8443a').r(Math.round(x) - 1, y + 7, 2, 2, PAL.gold);
  };
  Object.assign(F.kit, { peep, nest, slats });
  /** 石磨：lv 1 一盘石磨，2 边上多了三坛酒。32 宽，f 0–3 是推着转的四帧；busy 时出浆，坛口冒气。 */
  F.mill = (lv, f, busy) => memo(`mill:${lv}:${busy ? f : 0}:${busy ? 1 : 0}`, () => {
    const y = lv > 1 ? 3 : 0, b = Px.brush(30, 27 + y), S = ['#dcd6d0', '#b0aaa8', '#8a8488', '#66606a'], a = (busy ? f : 0) * Math.PI / 2;
    if (lv > 1) { crock(b, 5, 1, '#8a5a40'); crock(b, 25, 0, '#7a4e3a'); }
    b.r(5, y + 18, 20, 8, S[2]).r(5, y + 18, 3, 8, S[1]).r(21, y + 18, 4, 8, S[3]); O.kit.bricks(b, 7, y + 20, 15, 6, S[1], S[3]);                    // 石墩
    b.ell(15, y + 18, 14.6, 5, S[3]).ell(15, y + 16.4, 14.6, 4.8, S[1]).ell(14.4, y + 15.8, 13, 3.8, S[2]).ell(14, y + 15.4, 12, 3.2, busy ? '#f6eed8' : '#9a9498').r(27, y + 17, 3, 4, S[2]).r(27, y + 17, 3, 1, S[0]);
    b.ell(15, y + 14.4, 9.6, 3.6, S[3]).r(5, y + 8, 20, 6, S[1]).r(5, y + 8, 3, 7, S[0]).r(21, y + 8, 4, 7, S[2]).ell(15, y + 13.6, 9.8, 3.4, S[1]).ell(15, y + 8, 9.8, 3.6, S[0]).ell(15, y + 8, 7.6, 2.4, '#c8c2be');
    for (let i = 0; i < 4; i++) { const q = a + 0.8 + i * Math.PI / 2; b.line(15 + Math.cos(q) * 3, y + 8 + Math.sin(q) * 1.2, 15 + Math.cos(q) * 7, y + 8 + Math.sin(q) * 2.6, S[2]); }
    b.ell(15, y + 8, 2, 1.1, '#4a4450'); for (let x = 6; x < 25; x += 3) b.r(x + (busy ? f % 3 : 0), y + 12 + (x > 9 && x < 21 ? 2 : 0), 1, 2, S[2]);
    const hx = Math.round(15 + Math.cos(a) * 8.6), hy = Math.round(y + 7.6 + Math.sin(a) * 2.8);
    b.r(hx - 1, hy - 7, 2, 8, WOODD).r(hx - 1, hy - 7, 1, 8, WOODL).r(hx - 1, hy - 7, 2, 1, PALE);
    if (busy) b.r(28, y + 20, 1, 5 - (f & 1), '#fffaf0').p(6 + f * 4, y + 17, '#fffaf0').p(22 - f * 3, y + 18, '#fffaf0');
    b.r(25, y + 23, 5, 4, WOOD).r(25, y + 23, 5, 1, busy ? '#fffaf0' : '#6a4438').r(25, y + 25, 5, 1, WOODD);                         // 接浆的小桶
    if (lv > 1) crock(b, 4.5, y + 14, '#9a6244');
    const c = Px.brush(32, 34);
    c.put(out(b), 0, 5 - y);
    if (busy && lv > 1) for (const x of [6, 26]) for (let k = 0; k < 2; k++) c.p(x + ((k + f + (x >> 3)) % 2 ? 1 : 0), 2 - k * 2 + ((f + x) & 1), `rgba(255,255,255,${0.9 - k * 0.3})`);      // 坛口的气不描边
    return c.c;
  });

  // ---------- 果树 ----------
  // 跟平常的树一样大，四种一眼分得清：柿子树冠散、叶子大；梨树圆；青梅矮矮分三团；香椿高高瘦瘦，梢头是紫红的芽。
  const TREE = {
    persimmon: { '': '#4f9a48', spring: '#8ac45a', summer: '#3f8f42', autumn: '#a8493a', snow: null },
    pear: { '': '#6cb24a', spring: '#a8d47a', summer: '#58a546', autumn: '#c47a3e', snow: null },
    plum: { '': '#5f9f48', spring: '#94c65e', summer: '#4a9040', autumn: '#c89a3a', snow: null },
    toon: { '': '#5a9a4a', spring: '#94c868', summer: '#4a8c40', autumn: '#d89a3c', snow: null },
  };
  const BLOOM = { pear: ['#ffffff', '#e8f0d8'], plum: ['#ffe8f0', '#f4b0c8'] };      // 春天开的花
  // 冬天落光了叶子的枝子，一根一根 [从 x, y, 到 x, y]
  const BARE = {
    persimmon: [[11, 20, 4, 11], [12, 20, 20, 10], [11, 19, 11, 6], [6, 14, 1, 13], [17, 14, 22, 14], [8, 16, 7, 7], [15, 16, 16, 6]],
    pear: [[11, 20, 4, 11], [12, 20, 19, 10], [11, 19, 11, 3], [4, 11, 3, 6], [19, 10, 20, 5], [8, 15, 7, 7], [15, 15, 15, 6]],
    plum: [[11, 20, 5, 15], [12, 20, 19, 14], [11, 19, 13, 9], [5, 15, 1, 11], [19, 14, 22, 11], [8, 17, 8, 10], [16, 16, 17, 9]],
    toon: [[12, 18, 12, 1], [12, 15, 7, 9], [12, 13, 17, 7], [7, 9, 7, 4], [17, 7, 17, 3], [12, 9, 9, 4]],
  };
  /** 果树，尺寸同 G.Objects 里的树。kind 是 persimmon pear plum toon，look 是季节，ripe 是挂着果（香椿是冒了芽）。 */
  F.fruit = (kind, look, ripe) => memo(`fruit:${kind}:${look || ''}:${ripe ? 1 : 0}`, () => {
    const b = Px.brush(24, 30), set = TREE[kind], leafy = set[look || ''], c = leafy || '#8a7a5a', dk = dim(c, 0.32), lt = lit(c, 0.3), tall = kind === 'toon', winter = leafy === null;
    const trunk = kind === 'persimmon' ? '#8a6048' : kind === 'plum' ? '#7a5648' : kind === 'toon' ? '#a88468' : WOOD, x = tall ? 11 : 10, w = tall ? 3 : 4;
    if (winter) for (const [x0, y0, x1, y1] of BARE[kind]) b.line(x0, y0, x1, y1, WOODD).line(x0 + 1, y0, x1 + 1, y1, WOOD);
    b.r(x, tall ? 16 : 19, w, tall ? 13 : 10, trunk).r(x, tall ? 16 : 19, 1, tall ? 13 : 10, lit(trunk, 0.25)).r(x + w - 1, tall ? 16 : 19, 1, tall ? 13 : 10, dim(trunk, 0.36)).p(x - 1, 28, trunk).p(x + w, 28, dim(trunk, 0.36));
    if (tall) for (let y = 18; y < 28; y += 3) b.r(x, y, 2, 1, dim(trunk, 0.2));
    b.r(x - 1, 27, w + 2, 1, '#c8583a').p(x, 27, '#e88a62');                                                                // 嫁接的地方扎着一道红绳
    if (!winter) {
      const lump = {
        persimmon: [[12, 12, 11.4, 9.6], [[6.5, 13, 6.4, 6], [17, 12.6, 6.6, 6.6], [12, 7.6, 8, 6]]],
        pear: [[12, 11.5, 10.4, 10.4], [[11.2, 10.5, 9.2, 9.4]]],
        plum: [[12, 13.6, 11, 8], [[6, 14.4, 5.8, 5.4], [17.6, 14, 6, 5.6], [12, 10, 6.6, 5.4]]],
        toon: [[12, 10, 7.6, 9.8], [[11.4, 13, 6.6, 5.2], [12, 7, 5.6, 6]]],
      }[kind];
      b.ell(...lump[0], dk); for (const q of lump[1]) b.ell(...q, c);
      for (const [px, py, rx, ry] of { persimmon: [[7.4, 6.6, 3.6, 2.2], [4.6, 11.6, 2, 1.8], [15, 5.6, 2.2, 1.2]], pear: [[8, 5.6, 4, 2.8], [5, 10.6, 1.8, 2.2]], plum: [[5, 12.4, 2.6, 1.6], [11, 7.6, 3.2, 1.8], [16.4, 11.6, 2, 1.2]], toon: [[9.6, 4.6, 2.4, 2.2], [8, 11.4, 2, 1.6]] }[kind]) b.ell(px, py, rx, ry, lt);
      for (const [px, py] of kind === 'toon' ? [[14, 16], [9, 17], [16, 12]] : [[16, 17], [8, 18], [19, 14]]) b.ell(px, py, 2.4, 1.4, dk);
      for (let i = 0; i < 16; i++) { const px = 3 + Math.floor(G.hash2(i, kind.length * 7) * 18), py = 3 + Math.floor(G.hash2(i, kind.length * 11 + 1) * 15), d = b.g.getImageData(px, py, 1, 1).data; if (d[3]) b.p(px, py, i % 2 ? lt : dk); }
      if (look === 'spring' && BLOOM[kind]) for (const [px, py] of [[4, 11], [8, 5], [13, 3], [17, 8], [20, 13], [12, 10], [7, 15], [15, 15], [10, 7], [16, 12]]) b.r(px, py + (kind === 'plum' ? 3 : 0), 2, 2, BLOOM[kind][0]).p(px + 1, py + (kind === 'plum' ? 4 : 1), BLOOM[kind][1]);
    }
    if (ripe) {
      if (kind === 'persimmon') for (const [px, py] of [[4, 12], [8, 7], [13, 10], [18, 13], [15, 5], [9, 15], [19, 8]]) b.ell(px + 1, py + 1.2, 1.9, 1.6, '#c04a18').ell(px + 0.8, py + 0.9, 1.6, 1.3, '#ff8f2e').p(px, py, '#ffd9a0').p(px + 1, py - 1, '#3f6a34');
      if (kind === 'pear') for (const [px, py] of [[5, 10], [10, 6], [15, 9], [18, 14], [8, 15], [13, 14]]) b.r(px, py, 2, 1, '#f0cc48').r(px - 1, py + 1, 4, 3, '#c8922a').r(px - 1, py + 1, 3, 2, '#f6d95e').p(px - 1, py + 1, '#fff6bc').p(px + 1, py - 1, '#6a4a2c');
      if (kind === 'plum') for (const [px, py] of [[2, 13], [6, 10], [11, 7], [15, 10], [19, 13], [6, 16], [11, 13], [15, 16]]) b.r(px, py, 3, 3, '#cfe45a').r(px, py, 2, 1, '#f6fcc0').r(px + 1, py + 2, 2, 1, '#8aa032').p(px + 2, py + 1, '#8aa032');
      if (kind === 'toon') for (const [px, py] of [[11, 0], [6, 4], [16, 3], [4, 10], [18, 9], [9, 7], [14, 7]]) b.r(px, py, 2, 3, '#b8405a').p(px - 1, py + 1, '#d86a78').p(px + 2, py, '#e88a92').p(px, py, '#f0a8a4').p(px + 1, py + 3, '#7fae52');
    }
    const c0 = out(b);
    return look === 'snow' ? O.kit.snowed(c0, winter ? 1 : 3) : c0;
  });

  // ---------- 夜里来偷菜的 ----------
  const BEAST = {
    rabbit: { ink: { C: '#c8a888', d: '#9a7a62', L: '#e8d4bc', W: '#fff8ee', p: '#f0a0a8', E: LINE }, rows: [
      ['.......Cd.....', '.......CpCd...', '.......CpCp...', '........CCCC..', '.CCCC..CCCECC.', 'CLLCCCCCCCCCCp', 'CLCCCCCCCCWWW.', 'WWCCCCdCCWW...', 'WWCCCddCWW....', '..CCdd..CC....', '..WWW...WW....'],
      ['........Cd....', '.......CpCd...', '......CpCp....', '.CCCC...CCCC..', 'CLLCCCCCCCECC.', 'CLCCCCCCCCCCCp', 'WWCCCCCCCCWWW.', 'WWCCCdCCCWW...', '.CCddd..CCWW..', 'WWd.......WW..', '..............'],
      ['......Cd......', '.....CpCd.....', '....CpCp......', '...CCCC.CCCC..', '..CLLCCCCCECC.', '.CLCCCCCCCCCCp', 'WWCCCCCCCWWW..', 'WWCCdCCCCW....', '..dCC..CC.....', '..WWW.WWW.....', '..............'],
      ['..............', '......Cd......', '.....CpCdd....', '......CpCpCC..', '.CCCC...CCCCC.', 'CLLCCCCCCCECCp', 'CLCCCCCCCCCWW.', 'WWCCCCdCCWWW..', 'WWCCCddCWW....', '..CCdd..CC....', '..WWW...WW....'],
    ] },
    hedgehog: { ink: { C: '#8a6a4e', d: '#5f4636', L: '#c8a67e', W: '#f0dcbc', E: LINE, p: '#3a2434' }, rows: [
      ['...L.L.L......', '..LCLCLCL.....', '.LCdCdCdCL....', 'LCdCdCdCdCWW..', '.dCdCdCdCWWEW.', 'dCdCdCdCdWWWWp', '.dCdCdCdWWWW..', '..WWW..WWW....'],
      ['...L.L.L......', '..LCLCLCL.....', '.LCdCdCdCL....', 'LCdCdCdCdCWW..', '.dCdCdCdCWWEW.', 'dCdCdCdCdWWWWp', '.dCdCdCdWWWW..', '.WWW....WWW...'],
      ['..............', '....L.L.L.....', '...LCLCLCL....', '..LCdCdCdCL...', '.LCdCdCdCdCWW.', '..dCdCdCdCWWEW', '.dCdCdCdCWWWWp', '..WWW.WWW.....'],
      ['..L.L.L.L.....', '.LCLCLCLCL....', 'LCdCdCdCdCL...', '.CdCdCdCdCd...', 'LdCdCdCdCdCL..', '.CdCdCdCdCdd..', '..dCdCdCdCd...', '...WW...WW....'],
    ] },
    badger: { ink: { C: '#8f8a92', d: '#5a5462', L: '#c4bec4', W: '#fff8ee', K: '#3f3846', E: '#ffffff', p: '#2f2536' }, rows: [
      ['.....LLLLLL.......', '...LLCCCCCCL.WK...', '..LCCCCCCCCCWWKW..', '.LCCCCCCCCCCWKKWW.', 'LCCCCCCCCCCWWKEKWW', 'LCCCCCdCCCCWWKKWWp', 'dCCCCddCCCdWWWWWp.', '.ddKKdddddKKWW....', '..KKK....KKK......', '..KKK....KKKK.....'],
      ['.....LLLLLL.......', '...LLCCCCCCL.WK...', '..LCCCCCCCCCWWKW..', '.LCCCCCCCCCCWKKWW.', 'LCCCCCCCCCCWWKEKWW', 'LCCCCCdCCCCWWKKWWp', 'dCCCCddCCCdWWWWWp.', '.dKKKdddddKKKW....', '.KKK.......KKK....', '.KKKK.......KKK...'],
      ['..................', '....LLLLLLL.WK....', '..LLCCCCCCCLWWKW..', '.LCCCCCCCCCCWKKWW.', 'LCCCCCCCCCCWWKEKWW', 'LCCCCCdCCCCWWKKWWp', 'dCCCCddCCCdWWWWWp.', '.dddKKddKKdWWW....', '...KKK.KKK........', '...KKK.KKKK.......'],
      ['....LLLLL.........', '..LLCCCCCLL.......', '.LCCCCCCCCCL.WK...', 'LCCCCCCCCCCCWWKW..', 'LCCCCCCCCCCCWKKWW.', 'LCCCCCdCCCCWWKEKWW', 'dCCCCddCCCdWWKKWWp', '.ddKKdddddKKWWWWp.', '..KKK....KKK......', '..KKK....KKKK.....'],
    ] },
  };
  /** 夜里的小动物：rabbit 兔子 hedgehog 刺猬 badger 獾。dir 是 right、left；f 0、1、2 是跑的三步，3 是停下来（兔子竖着耳朵听，刺猬缩成一团，獾低头刨）。 */
  F.critter = (kind, dir, f) => memo(`critter:${kind}:${dir}:${f}`, () => (dir === 'left' ? Px.flipX(F.critter(kind, 'right', f)) : out(Px.map(BEAST[kind].rows[f], BEAST[kind].ink))));

  // 麻雀，朝右：站着、低头啄、翅膀抬起来、翅膀压下去
  const SPARROW = [
    ['.....BBB..', '....BBBBB.', '....BWEWkk', '..bbBWKW..', '.bdbbLLL..', 'bdbdbLLL..', 'dd.bbLL...', '.....o.o..'],
    ['..........', '..bbb.....', '.bdbbBB...', 'bdbdbBBB..', 'd.bbLBWEB.', '...LLWKWk.', '....LLW.k.', '....o.o...'],
    ['..bd......', '..bbd.BB..', '..dbbBBBB.', 'bdbbbBWEkk', '.dbbbWKW..', '...LLLL...', '..........', '..........'],
    ['..........', '......BB..', '.....BBBB.', 'bdbbbBWEkk', '.dbbbWKW..', '..dbbLLL..', '..bdbL....', '...bd.....'],
  ];
  F.sparrow = (f, left) => memo(`sparrow:${f}:${left ? 1 : 0}`, () => (left ? Px.flipX(F.sparrow(f, false))
    : out(Px.map(SPARROW[f], { B: '#a05c34', b: '#c08a56', d: '#6a4530', W: '#fff6e6', K: '#4a3034', L: '#ead9b8', E: LINE, k: '#5a4a48', o: '#d08a58' }))));

  // ---------- 种子包 ----------
  // 每样七乘七的一个小样，字母跟作物的字符画一个意思
  const MINI = {
    greens: ['.LG.GG.', 'LGGGGGD', 'LGVGVGD', '.GVGVD.', '..WWS..', '..WWS..', '..WSS..'], radish: ['L.G.G..', '.GGGD..', '..GD...', '.WWWP..', '.WWWPP.', '..WWP..', '...P...'],
    bean: ['....hRk', '...hRRk', '..hRRk.', '.hRRk..', 'hRRk...', 'RRk....', '.k.....'], cress: ['.W...W.', 'WYW.WYW', '.W.W.W.', '..WYW..', '..GWG..', '.LGGGD.', 'LG.G.GD'],
    napa: ['..yYy..', '.LyYyD.', 'LGYWYGD', 'LGYWYGD', 'LGWWWGD', '.GWWSD.', '..WSS..'], chive: ['L..L..L', 'G.L.G.G', '.GG.GG.', '.GGLGD.', '..GGGD.', '..GGD..', '..WWS..'],
    cuke: ['....hYY', '...hRRY', '..hRRRk', '.hRRRk.', 'hRRRk..', 'hRRk...', '.kk....'], eggplant: ['.....cc', '...cccc', '..hRcc.', '.hRRRk.', 'hRRRk..', 'RRRk...', '.kk....'],
    melon: ['..mRm..', '.RmRmR.', 'hRmRmRk', 'hRmRmRk', 'hRmRmRk', '.RmRmk.', '..mkk..'], taro: ['...P...', '..hRk..', '.hRRRk.', 'kkRRkkk', '.hRRRk.', '.kkkkk.', '..RRk..'],
    tomato: ['..G.G..', '.GGGG..', '.hRGRk.', 'hhRRRRk', 'hRRRRRk', '.RRRRk.', '..kkk..'], chili: ['.....G.', '....GG.', '...hRG.', '..hRRk.', '.hRRk..', 'hRRk...', 'Rk.....'],
    corn: ['...YY..', '..YYYO.', '..YOYO.', '.GYYYOG', '.GYOYOG', '.LGYOG.', '..LGG..'], potato: ['..hRR..', '.hRRRR.', 'hRRkRRk', 'hRRRRRk', 'RRkRRRk', '.RRRRk.', '..kkk..'], pumpkin: ['...G...', '..GD...', '.hRmRk.', 'hRmRmRk', 'hRmRmRk', 'hRmRmRk', '.RmRmk.'],
  };
  const ABROAD = ['tomato', 'chili', 'corn', 'potato', 'pumpkin'];      // 货船带来的番邦种子，包里没有她的条子
  /** 她留的记号：一盏小灯。 */
  const lampMark = (b, x, y) => b.p(x + 1, y, '#8a5a34').r(x, y + 1, 3, 3, '#e2483a').r(x, y + 1, 1, 2, '#ffc09a').p(x + 1, y + 2, PAL.gold).p(x + 1, y + 4, '#d89a2a');
  /** 种子包，16 见方。她的那十样是折好的纸包，角上画一盏灯；番邦的五样是扎口的麻布袋，盖着船上的蓝戳。 */
  F.packet = (id) => memo('packet:' + id, () => {
    const b = Px.brush(14, 14), mini = Px.map(MINI[id], inkOf(id));
    if (ABROAD.includes(id)) {
      const M = '#d0a873', D = '#a87c4a';
      b.r(1, 3, 12, 11, M).r(0, 6, 14, 7, M).r(1, 3, 1, 10, lit(M, 0.4)).r(12, 4, 1, 10, D).r(1, 13, 12, 1, D).r(3, 0, 8, 2, M).r(3, 0, 8, 1, lit(M, 0.4)).r(5, 0, 1, 2, D).r(8, 0, 1, 2, D).r(3, 2, 8, 1, '#8a5a34').r(10, 2, 2, 3, '#e6cf9a');
      for (let i = 0; i < 12; i++) b.p(1 + Math.floor(G.hash2(i, 71) * 12), 4 + Math.floor(G.hash2(i, 73) * 9), i % 2 ? D : lit(M, 0.25));
      b.put(Px.outline(mini, '#6a4a34'), 1, 4).r(9, 11, 5, 2, '#2f6ea8').p(9, 11, '#8fc4e4').p(11, 11, '#8fc4e4').p(13, 11, '#8fc4e4');
    } else {
      const M = '#f8eed4', D = '#d8c29a';
      b.r(1, 1, 12, 13, M).r(1, 1, 1, 13, '#ffffff').r(12, 1, 1, 13, D).r(1, 13, 12, 1, D).r(1, 0, 12, 4, '#eadbb4').r(1, 0, 12, 1, '#fffaf0').line(1, 3, 6, 5, D).line(7, 5, 12, 3, D).r(1, 4, 12, 1, D).clear(0, 0, 1, 14).clear(13, 0, 1, 14);
      b.put(mini, 1, 6); lampMark(b, 9, 8).r(6, 2, 2, 3, '#d8443a').p(6, 2, '#f08a6a');
    }
    return out(b);
  });

  // ---------- 地里翻出来的旧东西 ----------
  const QI = ['.#...#.....', '..#..#..##.', '...######..', '#..#.#.....', '.#...#...#.', '......####.', '..#..#.....', '.#########.', '....###....', '...#.#.#...', '.##..#..##.', '.....#.....'];
  /** 她那张「柒」字红纸，沾了泥。 */
  const seven = (b, x, y, c) => QI.forEach((row, j) => [...row].forEach((q, i) => { if (q === '#') b.p(x + i, y + j, c); }));
  const MUD = '#8a6040';
  const RELIC = F.RELIC = {
    /** 木牌：别踩，有菜。 */
    plaque: [(b) => {
      b.r(6, 9, 2, 5, WOODD).r(6, 9, 1, 5, WOOD).r(0, 1, 14, 9, WOODL).r(0, 1, 14, 1, PALE).r(0, 9, 14, 1, WOODD).clear(0, 1, 1, 1).clear(13, 9, 1, 1).r(9, 1, 1, 3, WOODD).p(8, 3, WOODD);
      for (const [x, y, w, h] of [[2, 3, 3, 1], [3, 3, 1, 2], [2, 6, 4, 1], [4, 6, 1, 2]]) b.r(x, y, w, h, '#6a3a2a');
      b.ell(10.5, 5.4, 1.8, 1.6, '#4f9a3f').p(10, 4, '#8fd46a').r(10, 7, 2, 1, '#fff8e8').r(12, 9, 2, 1, MUD).r(0, 8, 2, 2, MUD);
    }, (b) => {
      b.r(13, 25, 4, 5, WOODD).r(13, 25, 2, 5, WOOD).r(1, 0, 28, 26, WOODL).r(1, 0, 28, 1, PALE).r(1, 1, 1, 24, PALE).r(1, 25, 28, 1, WOODD).r(28, 1, 1, 25, WOODD).r(1, 13, 28, 1, dim(WOODL, 0.3)).r(2, 14, 26, 1, PALE);
      for (const [x, y, w] of [[3, 5, 5], [21, 9, 6], [4, 20, 4], [22, 22, 5]]) b.r(x, y, w, 1, dim(WOODL, 0.15));
      write(b, '别', 4, 2, '#5a2e22'); write(b, '踩', 16, 2, '#5a2e22'); write(b, '有', 4, 15, '#5a2e22'); write(b, '菜', 16, 15, '#3f7a34');
      b.clear(1, 0, 1, 1).clear(28, 0, 1, 2).r(25, 0, 1, 4, WOODD).r(1, 23, 4, 3, MUD).r(1, 22, 2, 1, MUD).r(24, 25, 5, 1, MUD);
    }],
    /** 风筝线轴，线头上还挂着一角风筝。 */
    spool: [(b) => {
      b.r(1, 3, 3, 9, WOOD).r(1, 3, 1, 9, WOODL).r(10, 3, 3, 9, WOODD).r(10, 3, 1, 9, WOOD).r(4, 4, 6, 7, '#f0dcae').r(4, 4, 6, 1, '#fff6d8').r(4, 10, 6, 1, '#c8a86a'); for (let y = 5; y < 10; y += 2) b.r(4, y, 6, 1, '#d8bc80');
      b.r(0, 7, 1, 2, WOODD).r(13, 7, 1, 2, WOODD).line(9, 4, 11, 0, '#e6cf9a').r(11, 0, 3, 2, '#4f9ed0').p(12, 1, '#e2483a').r(5, 6, 4, 1, '#e88a62');
    }, (b) => {
      for (const x of [4, 20]) b.r(x, 8, 6, 20, WOOD).r(x, 8, 2, 20, WOODL).r(x + 5, 8, 1, 20, WOODD).r(x, 8, 6, 1, PALE).r(x, 27, 6, 1, WOODD).r(x + 2, 12, 2, 12, dim(WOOD, 0.2));
      b.r(0, 16, 4, 4, WOODD).r(0, 16, 4, 1, WOOD).r(26, 16, 4, 4, WOODD).r(26, 16, 4, 1, WOOD).r(10, 10, 10, 16, '#f0dcae').r(10, 10, 10, 2, '#fff6d8').r(10, 24, 10, 2, '#c8a86a');
      for (let y = 12; y < 25; y += 2) b.r(10, y, 10, 1, '#d8bc80').p(11 + (y * 3) % 8, y + 1, '#fff6d8');
      b.r(10, 17, 10, 2, '#e88a62').r(10, 17, 10, 1, '#f4b090').line(18, 10, 21, 5, '#e6cf9a').line(21, 5, 24, 4, '#e6cf9a');
      for (let i = 0; i < 6; i++) b.r(23 + i, i > 3 ? 1 : 0, 1, 8 - i, i % 2 ? '#4f9ed0' : '#6fb6e0'); b.r(24, 2, 3, 1, '#e2483a').r(25, 1, 1, 3, '#e2483a').line(23, 8, 29, 1, '#d8c06a').r(4, 26, 4, 2, MUD).r(22, 26, 3, 2, MUD);
    }],
    /** 小木马：少了一条腿，底下垫着块木片。 */
    horse: [(b) => pony(b), (b) => steed(b, 1, 2)],
    /** 旧锄头，柄上缠着布条。 */
    hoe: [(b) => {
      b.line(1, 13, 10, 3, WOODD).line(1, 12, 10, 2, WOODL).line(2, 13, 11, 3, WOOD).r(9, 1, 4, 3, PAL.iron).r(11, 2, 3, 5, '#8d8a9c').r(11, 2, 1, 5, '#b8b4c4').r(11, 6, 3, 1, '#a8603a').p(9, 1, '#b8b4c4');
      for (const [x, y] of [[4, 9], [6, 7]]) b.r(x - 1, y, 3, 2, '#d86a5a').p(x - 1, y, '#f4a890').p(x + 1, y + 1, '#a8443a'); b.r(2, 9, 2, 1, '#e8d8c0').p(1, 10, '#e8d8c0');
    }, (b) => {
      for (let i = 0; i < 26; i++) { const x = 1 + Math.round(i * 0.86), y = 29 - i; b.r(x, y, 3, 1, WOOD).p(x, y, WOODL).p(x + 3, y, WOODD); }
      b.r(18, 2, 9, 5, PAL.iron).r(18, 2, 9, 1, '#a8a4b6').r(18, 6, 9, 1, '#4a4656').r(24, 4, 6, 11, '#8d8a9c').r(24, 4, 2, 11, '#c0bccb').r(29, 5, 1, 10, '#5a5666').r(24, 13, 6, 2, '#b8693e').r(26, 9, 2, 3, '#a8603a').p(25, 11, '#a8603a').p(28, 7, '#b8693e');
      [['#d86a5a', '#f4a890', '#a8443a'], ['#e8d8c0', '#fffaf0', '#b8a488'], ['#d86a5a', '#f4a890', '#a8443a'], ['#7f9fc4', '#b8d0e8', '#54769c']].forEach(([m, l, d], k) => { const i = 7 + k * 3, x = Math.round(i * 0.86), y = 28 - i; b.r(x, y, 5, 3, m).r(x, y, 5, 1, l).r(x + 3, y + 1, 2, 2, d); });
      b.r(3, 18, 4, 2, '#d86a5a').r(1, 19, 3, 2, '#d86a5a').p(1, 21, '#a8443a').r(4, 22, 2, 3, '#e8d8c0').p(4, 25, '#b8a488').r(0, 27, 3, 3, MUD);
    }],
    /** 埋着的那坛酒：泥封没开，红纸上一个「柒」。 */
    wine: [(b) => {
      b.ell(7, 9, 6.4, 5.4, '#5a3a30').ell(6.5, 8.6, 5.6, 4.6, '#8a5a40').ell(3.6, 7, 1.3, 2, '#c08a64').r(3, 3, 8, 2, '#6a4438').ell(7, 2.6, 4.4, 2.4, '#b89468').ell(6.4, 2, 3, 1.3, '#d8b88a').r(4, 4, 6, 1, '#e6cf9a');
      b.r(5, 7, 5, 5, '#d8443a').r(5, 7, 5, 1, '#f08a6a').r(6, 9, 3, 1, PAL.gold).p(7, 8, PAL.gold).p(7, 10, PAL.gold).p(8, 10, PAL.gold).r(1, 12, 4, 2, MUD).r(10, 12, 3, 2, MUD);
    }, (b) => {
      b.ell(15, 19, 14, 11, '#4a2e28').ell(14.2, 18.2, 12.8, 10, '#8a5a40').ell(18, 21, 9, 7, '#7a4e38').ell(13, 17.6, 10, 8, '#8a5a40').ell(6.6, 13.6, 2.4, 4.4, '#c08a64').r(5, 12, 1, 4, '#e8c09a');
      b.r(7, 7, 16, 3, '#6a4438').r(7, 7, 4, 3, '#8a5a40').ell(15, 5.4, 9, 4.8, '#a07c54').ell(14, 4.4, 7.4, 3.6, '#c8a478').ell(12, 3.2, 3.4, 1.5, '#e4c89c').r(7, 8, 16, 1, '#e6cf9a').r(7, 9, 16, 1, '#b8985c').r(22, 9, 1, 4, '#e6cf9a').p(23, 12, '#b8985c').line(16, 2, 18, 6, '#8a6640').line(18, 6, 17, 8, '#8a6640');
      b.r(8, 12, 15, 16, '#c23a34').r(8, 12, 15, 1, '#f08a6a').r(8, 27, 15, 1, '#8a2a2a').r(22, 13, 1, 15, '#a02f2c'); seven(b, 10, 14, '#ffdf7a');
      b.ell(4, 27, 5, 2.6, MUD).ell(27, 28, 4, 2, MUD).r(8, 25, 3, 3, MUD).p(12, 27, MUD);
    }],
  };
  /** 小木马，十四见方的小样。 */
  function pony(b) {
    b.r(2, 6, 9, 4, WOOD).r(2, 6, 9, 1, WOODL).r(2, 9, 9, 1, WOODD).r(9, 2, 3, 5, WOOD).r(9, 2, 1, 5, WOODL).r(10, 1, 4, 3, WOOD).r(10, 1, 4, 1, WOODL).p(12, 2, LINE).p(10, 0, WOODD).r(8, 1, 2, 5, '#5a3520').r(1, 6, 1, 4, '#5a3520').r(5, 5, 3, 2, '#d8443a').p(5, 5, '#f08a6a');
    for (const x of [2, 9]) b.r(x, 10, 2, 3, WOOD).p(x, 10, WOODL);
    b.r(6, 10, 1, 2, WOODD).r(5, 12, 3, 1, PALE).r(1, 13, 12, 1, WOODD);
  }
  /** 小木马，摆在屋里、放大看都是它，28 × 28。sway 是身子往哪边晃了几点，脚下的木板不动。 */
  function steed(b, x, y, sway) {
    const X = x + (sway || 0);
    b.r(X + 4, y + 11, 18, 9, WOOD).ell(X + 5, y + 15, 3, 4.6, WOOD).r(X + 4, y + 11, 18, 2, WOODL).r(X + 4, y + 18, 18, 2, WOODD).r(X + 17, y + 3, 6, 10, WOOD).r(X + 17, y + 3, 2, 10, WOODL).r(X + 19, y + 1, 9, 6, WOOD).r(X + 19, y + 1, 9, 1, WOODL).r(X + 25, y + 3, 3, 4, dim(WOOD, 0.16)).p(X + 27, y + 4, LINE).r(X + 22, y + 3, 2, 2, LINE).p(X + 22, y + 3, '#ffffff').r(X + 19, y - 1, 2, 2, WOODD);
    b.r(X + 15, y + 1, 3, 11, '#5a3520').r(X + 15, y + 2, 1, 9, '#7a4c2c').r(X + 18, y, 3, 2, '#5a3520').r(X + 1, y + 11, 2, 8, '#5a3520').p(X, y + 18, '#5a3520').r(X + 19, y + 6, 8, 1, '#c8583a').line(X + 19, y + 7, X + 12, y + 11, '#c8583a');
    b.r(X + 8, y + 9, 7, 5, '#d8443a').r(X + 8, y + 9, 7, 1, '#f08a6a').r(X + 8, y + 13, 7, 1, PAL.gold).r(X + 11, y + 10, 1, 3, PAL.gold);
    for (const lx of [4, 18]) b.r(x + lx, y + 20, 3, 6, WOOD).r(x + lx, y + 20, 1, 6, WOODL).r(x + lx + 2, y + 20, 1, 6, WOODD);
    b.r(x + 13, y + 20, 3, 3, WOODD).r(x + 13, y + 22, 3, 1, PALE).r(x + 11, y + 23, 7, 3, PALE).r(x + 11, y + 23, 7, 1, '#fff0d0').r(x + 11, y + 25, 7, 1, '#c99a5c');                        // 断了的那条腿，垫着块新木片
    b.r(x + 1, y + 26, 26, 2, WOODD).r(x + 1, y + 26, 26, 1, WOODL);
  }
  /** 旧东西：plaque 木牌 spool 线轴 horse 木马 hoe 锄头 wine 那坛酒，后三垄的画在 art/farmknots.js（晚到，没到先空着）。小的 16 见方，big 是放大看的 32 见方。 */
  F.relic = (id, big) => !RELIC[id] ? Px.make(16, 16) : memo(`relic:${id}:${big ? 1 : 0}`, () => { const n = big ? 30 : 14, b = Px.brush(n, n); RELIC[id][big ? 1 : 0](b); return out(b); });

  // ---------- 图标 ----------
  const I = G.Icons, { plate, bowl, steam } = I.kit;
  const RED = '#e2382a', SCAL = '#6fbf55', PURPLE = '#8a4fae';      // 辣椒、葱花、茄子
  const maps = {
    napa: [['....yYYyy.....', '...LyYYYyyG...', '..LGyYWYyyGD..', '..LGYYWYYyGD..', '.LGGYWWYYyGGD.', '.LGGYWWWYyGGD.', '.LGGYWWWYYGGD.', '.LGGGWWWYYGGD.', '..LGGWWWWGGD..', '..LGGWWWWGGD..', '...LGWWWWGD...', '...LGWWWSGD...', '....GWWWSG....', '.....SSSS.....'], 'napa'],
    chive: [['.L...L..L...L.', '.GL..G..GL..G.', '..G.LG.LG..LG.', '..GLGG.GG.LGD.', '...GGGLGGLGD..', '...DGGGDGGGD..', '....GDGGDGD...', '....rrrRRRr...', '....GDGGDGD...', '....VGVGVVD...', '....WVWVWV....', '....WWSWWS....', '....WSWWSW....', '.....S.SS.....'], 'chive', { V: '#c4e08a', r: '#a82a2a', R: '#e2483a' }],
    cuke: [['...........YY.', '..........hYYY', '.........hRRY.', '........hRRRk.', '.......hRkRRk.', '......hRRRRk..', '.....hRkRRk...', '....hRRRRkk...', '...hRRkRRWWW..', '..hRRRRkWvvvW.', '..RRkRkWvWvWvR', '..kRRkRWvvWvvR', '...kk..RWvWvWR', '........RRRRR.'], 'cuke', { v: '#d8f0a8', W: '#f4fbd8' }],
    eggplant: [['...........cc.', '.........ccc..', '........ccccc.', '.......hRcccc.', '......hRRRccc.', '.....hRRRRRc..', '....hRRRRRk...', '...hhRRRRRk...', '..hhRRRRRkk...', '.hhRRRRRRk....', '.hRRRRRRkk....', '.RRRRRRkk.....', '..RRRkkk......', '...kkk........'], 'eggplant'],
    corn: [['.........YY...', '.......hYYYO..', '......hYOYOY..', '.....hYYYYYYO.', '....hYOYOYOYO.', '.L..YYYYYYYO..', '.GL.YOYOYOYG..', '.GGLYYYYYOGGD.', '..GGLOYOYGGD..', '..DGGLYYGGGD..', '...DGGLGGGD...', '....DGGGGD....', '...uuDDDD.....', '..uu..........'], 'corn'],
    same: [['....bbbbB.....', '..bbBBBBBBB...', '.bBB.....BBB..', '.bB....BBBBBBd', 'bB..L...BBBBd.', 'bB.LGG...BBd..', 'bB..GG.G..d...', '...b.GGGG...Bd', '..bBB.GG....Bd', '.bBBBB.G....Bd', 'bBBBBBd....Bd.', '..BBB.....BBd.', '...BBBBBBBdd..', '.....BBBdd....'], 'chili', { B: '#4f86b8', b: '#9cc8e6', d: '#34608c' }],
  };
  for (const id of Object.keys(maps)) I.defineMap(id, maps[id][0], Object.assign(inkOf(maps[id][1]), maps[id][2]));
  /** 一把细丝，堆在盘子里。 */
  const shreds = (b, n, cols) => { for (let i = 0; i < n; i++) { const x = 2 + Math.floor(G.hash2(i, 81) * 8), y = 4 + Math.floor(G.hash2(i, 83) * 5), w = 2 + (i % 3), d = i % 2; b.line(x, y + d, x + w, y + 1 - d, cols[i % cols.length]); } };
  /** 一块滚刀块：亮面、本色、暗面。 */
  const chunk = (b, x, y, c, w = 4) => b.r(x, y, w, 3, c).r(x, y, w, 1, lit(c, 0.4)).r(x, y + 2, w, 1, dim(c, 0.3)).p(x + w - 1, y + 1, dim(c, 0.2));
  /** 弯着的一只虾仁。 */
  const prawn = (b, x, y) => b.r(x, y, 3, 1, '#ffb09a').p(x + 3, y + 1, '#f4846a').r(x + 2, y + 2, 2, 1, '#f4846a').p(x, y + 1, '#ffd8cc').p(x + 1, y + 2, '#fff0e8');
  const draws = {
    tomato: (b) => b.ell(7, 8.6, 6.8, 5.4, '#a82a2a').ell(6.6, 8, 6, 4.8, '#ea4634').ell(4.4, 6.4, 1.9, 1.4, '#ffb49a').p(3, 6, '#fff0e4').r(5, 3, 5, 1, '#4c8a3c').r(3, 4, 3, 1, '#6cb24a').r(9, 4, 3, 1, '#4c8a3c').r(6, 4, 2, 2, '#6cb24a').p(4, 5, '#6cb24a').p(10, 5, '#4c8a3c').r(7, 1, 1, 3, '#6a8a3c').p(8, 1, '#6a8a3c'),
    potato: (b) => { for (const [x, y, rx, ry] of [[9, 6, 4.8, 4.2], [5, 9.4, 5, 4]]) b.ell(x, y, rx, ry, '#8a6238').ell(x - 0.4, y - 0.5, rx - 0.7, ry - 0.8, '#d2a462').ell(x - 1.4, y - 1.6, rx * 0.44, ry * 0.36, '#f2d8a0'); b.p(10, 6, '#8a6238').p(12, 4, '#a87c48').p(5, 10, '#8a6238').p(8, 11, '#a87c48').p(3, 11, '#a87c48').p(7, 8, '#8a6238').p(9, 3, '#a87c48'); },
    pumpkin: (b) => b.ell(3.4, 8.6, 3.4, 4.6, '#f0862a').ell(10.8, 8.6, 3.2, 4.6, '#c85c1e').ell(7, 8.6, 4.4, 5, '#f0862a').ell(9, 8.6, 2.6, 4.8, '#dc7224').r(4, 5, 1, 7, '#c85c1e').r(9, 5, 1, 8, '#b04c1c').ell(2.8, 6.8, 1.2, 1.8, '#ffc878').ell(6.4, 5.8, 1.3, 1.6, '#ffc878').r(6, 1, 2, 4, '#6f8a3a').r(6, 1, 1, 4, '#a4b85a').r(8, 1, 2, 2, '#6f8a3a').ell(10.6, 3.6, 2.8, 1.6, '#4f9a3c').ell(10, 3.2, 1.8, 0.9, '#8cc65a').r(4, 13, 7, 1, '#98401e'),
    // 菜
    smashed_cuke: (b) => { plate(b); for (const [x, y] of [[2, 6], [8, 7], [5, 8], [4, 4], [8, 4]]) b.r(x, y, 4, 3, '#35803a').r(x, y, 4, 1, '#8ccf6a').r(x + 1, y + 1, 3, 1, '#e4f4ba').p(x + 2, y + 1, '#fbffe4'); b.p(4, 7, '#fff8e8').p(7, 6, '#fff8e8').p(10, 6, '#fff8e8').r(6, 4, 1, 1, RED).r(9, 9, 2, 1, RED).p(3, 9, RED).p(7, 10, '#fff8e8'); },
    salt_bean: (b) => { bowl(b, '#6f9fc4', '#cfe8b0'); for (const [x, y, d] of [[2, 4, 1], [6, 2, 0], [8, 5, 1], [4, 5, 0]]) { b.line(x, y + 1 + d, x + 4, y + 2 - d, '#5f9c38').line(x, y + d, x + 4, y + 1 - d, '#aede62').p(x + 1, y + d, '#ecfaa8').p(x + 3, y + 1 - d, '#ecfaa8'); } b.p(5, 4, '#ffffff').p(9, 3, '#ffffff').p(3, 6, '#ffffff'); },
    roast_corn: (b) => { b.line(0, 13, 4, 9, WOODD).line(1, 13, 5, 9, WOODL).line(0, 12, 3, 9, WOOD); for (let i = 0; i < 9; i++) for (let k = -2; k < 3; k++) { const x = 3 + i + k, y = 9 - i + k; if (i + Math.abs(k) > 9 || x > 13 || y < 0) continue; b.r(x, y, 2, 1, k < -1 ? '#fff0a0' : k > 1 ? '#d8862a' : (i + k + 9) % 3 === 0 ? '#e8a02c' : '#ffd23e'); } for (const [x, y] of [[4, 8], [6, 7], [6, 5], [8, 6], [9, 3], [10, 5], [11, 2]]) b.r(x, y, 2, 1, '#8a4a20'); b.p(2, 3, '#fff8e8').p(3, 2, '#fff8e8').p(2, 1, '#fff8e8').p(5, 1, '#fff8e8').p(6, 0, '#fff8e8'); },
    pumpkin_congee: (b) => { bowl(b, '#4f86b8', '#ffc04a'); b.r(4, 6, 3, 2, '#f0862a').r(4, 6, 3, 1, '#ffb45a').r(8, 6, 2, 1, '#f0862a').p(7, 5, '#ffe49a').p(10, 7, '#ffe49a').p(3, 7, '#ffe49a').p(6, 7, '#c8443a'); steam(b); },
    tomato_egg: (b) => { plate(b); b.ell(7, 7.4, 5.6, 3.4, '#ffc83a').ell(5, 6, 2.6, 1.6, '#ffe88a').ell(9.6, 7.4, 2, 1.4, '#ffe88a'); for (const [x, y] of [[3, 7], [7, 5], [9, 8], [6, 9]]) b.r(x, y, 3, 2, '#e2483a').r(x, y, 3, 1, '#ff8a6a'); b.p(5, 5, SCAL).p(8, 8, SCAL).p(11, 6, SCAL).p(4, 9, SCAL); },
    chive_shrimp: (b) => { plate(b); b.ell(7, 7.2, 5.4, 3, '#4f9c46'); [[2, 6, 6, 4], [3, 8, 8, 5], [5, 9, 10, 6], [7, 8, 11, 5], [2, 8, 4, 9], [6, 3, 9, 4], [8, 9, 11, 8]].forEach(([x0, y0, x1, y1], i) => b.line(x0, y0, x1, y1, ['#2f7a3c', '#a4d86a', '#6fbf55'][i % 3])); prawn(b, 3, 5); prawn(b, 8, 5); prawn(b, 6, 8); },
    napa_shrimp: (b) => { plate(b); b.ell(7, 7.6, 5.6, 3.2, '#e4f0a0').ell(5, 6.4, 2.6, 1.6, '#fdfbe0').ell(9.4, 8, 2.4, 1.6, '#fdfbe0'); b.r(2, 8, 3, 1, '#a8d060').r(9, 5, 3, 1, '#a8d060').r(6, 10, 3, 1, '#a8d060'); prawn(b, 5, 4); prawn(b, 3, 7); prawn(b, 8, 7); },
    braised_eggplant: (b) => { plate(b); b.ell(7, 9.4, 5.6, 2.4, '#8a4a24'); for (const [x, y] of [[2, 7], [6, 8], [4, 5], [8, 5]]) b.r(x, y, 5, 2, '#6a3486').r(x, y, 5, 1, '#a86ac8').p(x, y, '#e4c0f0').r(x + 1, y + 1, 3, 1, '#b8763c'); b.p(6, 5, '#fff8e8').p(9, 7, '#fff8e8').p(4, 9, SCAL).p(8, 10, SCAL).p(10, 7, SCAL); },
    tiger_chili: (b) => { plate(b); for (const [x, y] of [[2, 4], [3, 6], [2, 8]]) { b.r(x, y, 8, 2, '#4c9a3c').r(x, y, 8, 1, '#8ed05a').p(x + 8, y + 1, '#4c9a3c').p(x + 9, y + 1, '#3a7a30').r(x - 1, y, 1, 1, '#3a6a2c'); for (const k of [1, 4, 6]) b.r(x + k, y + (k & 1), 1 + (k > 3 ? 1 : 0), 1, '#8a5a2a'); } b.p(9, 5, '#fff8e8').p(5, 10, '#5a3424').p(9, 10, '#5a3424'); },
    sour_potato: (b) => { plate(b); b.ell(7, 7.4, 5, 3, '#e8d070'); shreds(b, 26, ['#fff2b0', '#f4dc84', '#fffbe0', '#e4c65c']); for (const [x, y, c] of [[4, 5, RED], [8, 7, RED], [6, 8, '#4c9a3c'], [9, 4, '#4c9a3c']]) b.line(x, y, x + 2, y - 1, c); },
    chive_box: (b) => { for (const [x, y] of [[0, 2], [4, 7]]) { b.ell(x + 5, y + 4.6, 5, 4.4, '#a8642a').ell(x + 4.7, y + 4, 4.4, 3.8, '#f0b860').ell(x + 3.6, y + 2.8, 2, 1.3, '#ffe0a0').clear(x, y + 5, 10, 5).r(x, y + 4, 10, 1, '#c8843a'); for (let i = 0; i < 10; i += 2) b.p(x + i, y + 4, '#ffe0a0'); b.p(x + 6, y + 2, '#c8843a').p(x + 3, y + 3, '#c8843a'); } b.r(5, 12, 8, 1, '#4f9c46').p(6, 12, '#a8d86a').p(9, 12, '#ffd23e').p(11, 12, '#a8d86a').r(5, 13, 8, 1, '#c8843a'); },
    tomato_fish: (b) => { bowl(b, '#4f86b8', '#e8402e'); b.r(2, 5, 10, 3, '#e8402e').r(3, 4, 8, 1, '#ff7a5a'); for (const [x, y] of [[3, 3], [8, 4], [5, 6]]) b.r(x, y, 4, 2, '#fffaf0').r(x, y + 1, 4, 1, '#ecd0c4').p(x + 1, y, '#f4b8a8'); b.p(7, 4, SCAL).p(10, 7, SCAL).p(4, 6, '#ffb49a').p(2, 6, SCAL); steam(b); },
    catfish_eggplant: (b) => { bowl(b, '#5a4238', '#8a4a24'); b.r(0, 7, 1, 2, '#5a4238').r(13, 7, 1, 2, '#5a4238'); for (const [x, y] of [[2, 4], [8, 5]]) b.r(x, y, 4, 2, '#6a3486').r(x, y, 4, 1, '#a86ac8'); b.r(5, 3, 4, 3, '#d8b48a').r(5, 3, 4, 1, '#6a6458').r(5, 5, 4, 1, '#b8845a').r(4, 6, 3, 2, '#d8b48a').r(4, 6, 3, 1, '#6a6458').p(8, 7, SCAL).p(3, 6, RED).p(10, 7, SCAL); steam(b); },
    three_treasures: (b) => { plate(b); chunk(b, 2, 6, '#e8c05a'); chunk(b, 8, 8, '#e8c05a'); chunk(b, 5, 4, PURPLE, 5); chunk(b, 3, 9, PURPLE, 4); chunk(b, 9, 5, '#4c9a3c', 3); chunk(b, 6, 7, '#4c9a3c', 3); b.p(5, 6, '#ffffff').p(10, 8, '#ffffff'); },
    chop_head: (b) => { plate(b); b.ell(6.4, 6.4, 6.2, 4.6, '#6a655c').ell(6, 6.2, 5.4, 3.8, '#a8a190').ell(6, 8, 4.6, 1.9, '#dcd4c0').line(0, 7, 3, 8, '#6a655c').line(9, 3, 10, 9, '#7a7468').r(3, 4, 3, 2, '#fffaf0').r(4, 4, 1, 2, LINE); b.ell(8.6, 4.4, 3.8, 2.4, '#d83a2a').ell(7.6, 3.4, 2, 1, '#ff7a5a').r(5, 7, 3, 1, '#d83a2a').r(10, 7, 3, 1, '#d83a2a'); for (const [x, y] of [[7, 5], [10, 4], [9, 6], [6, 8], [11, 8]]) b.p(x, y, '#ffc09a').p(x + 1, y, '#a82a22'); b.p(8, 2, SCAL).p(10, 3, SCAL).p(7, 6, SCAL).p(12, 6, SCAL).p(3, 9, SCAL); },
    big_harvest: (b) => { bowl(b, '#4a4654', '#a8682a'); b.r(0, 6, 1, 3, '#6d6a7c').r(13, 6, 1, 3, '#6d6a7c'); b.r(1, 3, 4, 4, '#ffd23e').r(1, 3, 4, 1, '#fff0a0').p(2, 5, '#e89a2a').p(4, 4, '#e89a2a').p(3, 6, '#e89a2a').r(9, 3, 4, 4, '#f0862a').r(9, 3, 4, 1, '#ffc878').r(10, 6, 3, 1, '#c85c1e').line(4, 6, 9, 5, '#5f9c38').line(4, 5, 9, 4, '#aede62').r(6, 2, 3, 2, '#d2a462').r(6, 2, 3, 1, '#f2d8a0').r(6, 7, 3, 1, '#d2a462').p(3, 7, SCAL).p(10, 7, SCAL).p(5, 1, '#fff8e8').p(4, 0, '#fff8e8').p(10, 1, '#fff8e8').p(11, 0, '#fff8e8'); },
    pumpkin_cup: (b) => { b.ell(7, 9.4, 6.8, 4.6, '#c85c1e').ell(6.6, 9.2, 6, 4.2, '#f0862a').r(4, 8, 1, 5, '#c85c1e').r(9, 8, 1, 5, '#c85c1e').ell(3, 9, 1, 1.8, '#ffc878').ell(7, 6.4, 5.6, 2, '#ffd89a').ell(7, 6.4, 4.6, 1.5, '#fff0c8'); b.r(3, 3, 3, 3, '#e2382a').r(3, 3, 1, 3, '#ff8a6a').p(2, 2, '#e2382a').p(5, 2, '#e2382a').r(7, 4, 3, 2, '#fff8ee').r(7, 5, 3, 1, '#d8c4b0').p(8, 4, '#d8c4b0').p(6, 5, SCAL).p(10, 6, SCAL).ell(11.4, 2, 2.4, 1.6, '#f0862a').p(11, 0, '#6f8a3a').p(10, 1, '#ffc878'); },
    // 界面上的
    farm: (b) => { for (let y = 7; y < 14; y++) { const w = 4 + (y - 7) * 0.5; b.r(Math.round(7 - w), y, Math.round(w * 2), 1, y === 7 ? '#a06a48' : '#7a4f38'); } for (const [x0, x1] of [[5, 3], [7, 7], [9, 11]]) b.line(x0, 8, x1, 13, '#4a2d24').line(x0 - 1, 8, x1 - 1, 13, '#a06a48'); b.r(6, 3, 2, 6, '#4c8a3c').r(6, 3, 1, 6, '#8ed05a').ell(3.6, 2.8, 3.4, 2.3, '#4c9a3c').ell(3.2, 2.4, 2.6, 1.5, '#8ed05a').ell(10.4, 2.6, 3.4, 2.4, '#3f8a36').ell(10, 2.2, 2.6, 1.5, '#6cb24a'); },
    lack: (b) => { b.r(0, 9, 14, 5, '#7a4f38').r(0, 9, 14, 1, '#a87a5a').r(0, 13, 14, 1, '#4a2d24'); [['#e23f2e', '#ff9a7a'], ['#ff8a2e', '#ffd08a'], ['#8a4fc0', '#c89af0']].forEach(([c, l], i) => b.r(1 + i * 5, 2, 3, 3, '#5fae4a').p(2 + i * 5, 1, '#8fd46a').ell(2 + i * 5, 7, 2, 2.4, c).p(1 + i * 5, 6, l)); },
    nosow: (b) => { b.r(0, 5, 14, 9, '#7a4f38'); for (const y of [5, 10]) b.r(0, y, 14, 1, '#a87a5a').r(0, y + 3, 14, 1, '#4a2d24'); b.r(2, 7, 2, 1, '#96664a').r(10, 11, 2, 1, '#96664a'); for (let i = 0; i < 9; i++) b.r(3 + i, 1 + i, 2, 2, '#c22f24').r(11 - i, 1 + i, 2, 2, '#c22f24'); for (let i = 0; i < 8; i++) b.p(3 + i, 1 + i, '#ff8a6a').p(12 - i, 1 + i, '#f0553a'); },
    eggs: (b) => { b.ell(7, 10.4, 7, 3.4, '#8a6430').ell(7, 9.8, 6.4, 2.8, '#c89c44'); for (const [x, y, c] of [[3.8, 6.4, '#e8b484'], [10.2, 6.4, '#f0c494'], [7, 6, '#fff6ea']]) b.ell(x, y, 2.9, 3.7, '#6a4a34').ell(x, y, 2.4, 3.2, dim(c, 0.2)).ell(x - 0.4, y - 0.4, 1.9, 2.6, c).p(x - 1, y - 2, '#ffffff'); b.r(1, 9, 12, 3, '#d8b050').r(2, 12, 10, 1, '#a87c34'); for (let i = 0; i < 12; i++) { const x = 1 + Math.floor(G.hash2(i, 95) * 10), y = 9 + Math.floor(G.hash2(i, 97) * 3); b.line(x, y, x + 2, y + (i % 2 ? 1 : -1), i % 3 ? '#f4dc8a' : '#a87c34'); } },
  };
  for (const id of Object.keys(draws)) I.define(id, draws[id]);
  F.ICONS = Object.keys(maps).concat(Object.keys(draws));

  // ---------- 家具 ----------
  // 格式同 art/decor.js 的 ART：[宽, 高, 画法(b, 第几帧), 眼下哪一帧(o, 秒)]。
  F.FURN = {
    /** 萝卜抱枕：横躺着，缨子是绿布条，脸上两团红。 */
    radish_pillow: [26, 15, (b, f) => {
      const y = f ? 1 : 0;
      for (const [x1, y1] of [[25, 1], [25, 5 + y], [24, 9], [22, 12]]) b.line(18, 7 + y, x1, y1 + y, '#3f8a3c').line(18, 6 + y, x1, y1 - 1 + y, '#7cc05a').r(x1 - 1, y1 - 1 + y, 1, 3, '#5a9f45');
      b.ell(10.5, 8 + y, 9.6, 6 - y, '#cfc0a8').ell(10, 7.4 + y, 9, 5.2 - y, '#fffaf0').ell(7, 5 + y, 4.4, 1.6, '#ffffff').r(0, 7 + y, 3, 2, '#e0d4c0').ell(18, 7.6 + y, 1.8, 4.4 - y, '#cfe2a0');
      b.r(6, 6 + y, 1, 2, LINE).r(11, 6 + y, 1, 2, LINE).r(8, 8 + y, 2, 1, '#c8583a').r(4, 8 + y, 2, 1, '#f8b0a8').r(12, 8 + y, 2, 1, '#f8b0a8');
      for (const x of [3, 7, 11, 15]) b.p(x, 12 + (x > 5 && x < 13 ? 1 : 0), '#b8a88e');
    }, (o) => (o.busy || o.t < 0.35 ? 1 : 0)],
    /** 西瓜凳：半个瓜扣着当凳子，面上是红瓤黑籽的垫子。 */
    melon_stool: [18, 17, (b) => {
      const Q = MORE.melon;
      for (const x of [2, 13]) b.r(x, 11, 3, 6, WOODD).r(x, 11, 1, 6, WOOD); b.r(7, 12, 4, 5, dim(WOODD, 0.2));
      orb(b, 9, 7.5, 9, 7, (u, v, k) => (v < -0.1 ? null : Math.abs(((Math.asin(u) * 2.4 + 9.5) % 1) - 0.5) < 0.2 ? Q.m : k > 0 ? Q.R : '#5fb050')); b.r(0, 6, 18, 2, Q.m);
      b.ell(9, 5, 9, 4.6, Q.m).ell(9, 4.6, 8.4, 4, '#eef8d8').ell(9, 4.6, 7.4, 3.3, '#e8403e').ell(7, 3.4, 3.6, 1.3, '#ff7a70');
      for (const [x, y] of [[5, 4], [8, 6], [11, 3], [13, 5], [8, 3], [11, 6]]) b.p(x, y, '#3a2434');
    }],
    /** 南瓜灯：点着的时候从眼睛嘴巴里透出光。 */
    pumpkin_lamp: [20, 19, (b, f) => {
      const Q = MORE.pumpkin, on = f > 0, g = on ? (f === 2 ? '#ffe27a' : '#fff0a0') : '#6a3420', T = on ? ['#c85c1e', '#e8742a', '#ff9a3c', '#ffbe6a'] : [Q.k, Q.m, Q.R, Q.h];
      for (const [cx, rx, k0] of [[4, 4, 0], [16, 4, -0.5], [7, 4.6, 0.1], [13, 4.6, -0.2], [10, 5, 0]]) orb(b, cx, 11.5, rx, 7.2, (u, v) => (u < -0.84 && cx > 4 ? T[1] : tone(T, k0 + 0.3 - Math.abs(u + 0.3) * 0.6 - v * 0.4)));
      b.r(5, 17, 11, 2, T[0]).r(9, 1, 3, 4, '#6f8a3a').r(9, 1, 1, 4, '#a4b85a').r(11, 0, 2, 2, '#6f8a3a').ell(14.5, 3.6, 2.6, 1.4, '#4f9a3c').p(13, 3, '#8cc65a');
      b.line(4, 10, 6, 8, g).r(4, 10, 4, 1, g).r(5, 9, 2, 1, g).line(13, 8, 15, 10, g).r(12, 10, 4, 1, g).r(13, 9, 2, 1, g).p(9, 12, g).p(10, 12, g).r(5, 14, 10, 1, g).r(6, 15, 8, 1, g).p(7, 14, T[2]).p(12, 14, T[2]).p(9, 15, T[2]);
      if (on) b.r(6, 14, 8, 1, '#fffbe0').p(5, 10, '#fffbe0').p(14, 10, '#fffbe0').p(7, 14, T[2]).p(12, 14, T[2]);
    }, (o, t) => (o.put.off ? 0 : 1 + (Math.floor(t * 5) % 7 === 0 ? 1 : 0))],
    /** 白菜坐垫：一圈圈的叶子，中间是嫩黄的心。 */
    napa_cushion: [22, 13, (b) => {
      const c = LEAF.napa;
      b.ell(11, 7.6, 11, 5.4, dim(c, 0.42)).ell(11, 6.6, 11, 5.4, c);
      for (let i = 0; i < 14; i++) { const q = (i / 14) * Math.PI * 2, x = 11 + Math.cos(q) * 9.4, y = 6.6 + Math.sin(q) * 4.4; b.ell(x, y, 1.9, 1.5, Math.sin(q) + Math.cos(q) < 0.3 ? lit(c, 0.42) : lit(c, 0.12)); }
      b.ell(11, 6.6, 8, 3.8, lit(c, 0.16)).ell(11, 6.4, 6.4, 3, '#e4f0a0').ell(10.6, 6, 4.4, 2, '#fdfbe0');
      for (const [x0, y0, x1, y1] of [[11, 6, 3, 4], [11, 6, 19, 4], [11, 7, 5, 10], [11, 7, 17, 10], [11, 6, 11, 2]]) b.line(x0, y0, x1, y1, '#f8f6e0'); b.r(10, 5, 3, 3, '#ffe9a0').p(10, 5, '#ffffff');
    }],
    /** 芋头凳：切开的面朝上，白里带紫点；身上一圈圈的毛皮。 */
    taro_stool: [17, 17, (b) => {
      const Q = MORE.taro;
      orb(b, 8.5, 9, 8.5, 8, (u, v, k) => (v < -0.2 ? null : Math.abs(((v * 3 + u * u * 0.4 + 9) % 1) - 0.5) < 0.16 ? Q.k : tone([Q.k, '#8a5a3c', Q.R, Q.h], k + 0.5))); b.r(0, 5, 17, 3, Q.R).r(0, 5, 2, 3, Q.h).r(14, 5, 3, 3, '#8a5a3c');
      b.ell(8.5, 4.8, 8.5, 4.6, Q.k).ell(8.5, 4.4, 7.8, 4, '#f4eaf4').ell(6.8, 3.4, 4, 1.6, '#fffaff');
      for (const [x, y] of [[3, 4], [6, 6], [9, 3], [12, 5], [7, 2], [11, 7], [5, 3], [13, 3], [9, 6]]) b.p(x, y, '#a87cb4');
      for (const x of [2, 7, 13]) b.r(x, 15, 1, 2, Q.k);
    }],
    /** 小木马：少了一条腿，底下垫着块木片。 */
    wood_horse: [30, 29, (b, f) => steed(b, 1, 1, f ? f * 2 - 3 : 0), (o, t) => (o.busy || o.t < 1.6 ? [0, 1, 0, 2][Math.floor(t * 4) % 4] : 0)],
  };
  G.DecorArt.add(F.FURN);
  /** 单看一件家具，图鉴用。 */
  F.furn = (id, f) => memo(`furn:${id}:${f || 0}`, () => { const [w, h, draw] = F.FURN[id], b = Px.brush(w, h); draw(b, f || 0); return out(b); });

  // ---------- 图鉴 ----------
  const NAME = { greens: '青菜', radish: '萝卜', bean: '豆子', cress: '荠菜', napa: '白菜', chive: '韭菜', cuke: '黄瓜', eggplant: '茄子', melon: '西瓜', taro: '芋头', tomato: '番茄', chili: '辣椒', corn: '玉米', potato: '土豆', pumpkin: '南瓜', persimmon: '柿子', pear: '梨', plum: '青梅', toon: '香椿', plaque: '木牌', spool: '风筝线轴', horse: '小木马', hoe: '旧锄头', wine: '一坛酒', radish_pillow: '萝卜抱枕', melon_stool: '西瓜凳', pumpkin_lamp: '南瓜灯', napa_cushion: '白菜坐垫', taro_stool: '芋头墩子', wood_horse: '小木马' };
  const named = (id) => NAME[id] || G.Farm.CROPS[id].name;
  /** 几栏：[[栏名, 标题, () => [[说明, 画布, 底色]…]]…]，看哪一栏才画哪一栏。 */
  F.gallery = () => {
    const TWO = [0, 1], FOUR = [0, 1, 2, 3], LV = [1, 2, 3], LOOKS = [['', '平常'], ['spring', '春'], ['summer', '夏'], ['autumn', '秋'], ['snow', '冬']], WALK = ['跑', '跑', '跑', '停下'];
    /** 几张底边对齐，排成一条。 */
    const row = (list) => { const c = Px.brush(list.reduce((w, q) => w + q.width + 2, 2), Math.max(...list.map((q) => q.height)) + 4); let x = 2; for (const q of list) { c.put(q, x, c.c.height - 2 - q.height); x += q.width + 2; } return c.c; };
    /** 一样作物连着种一片，看整不整齐。 */
    const patch = (id, step) => { const c = Px.brush(64, 56); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) c.put(F.soil((k * 3 + r) % 4, r > 0), k * 16, 8 + r * 16); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const q = F.crop(id, step, (k + r) % 2); c.put(q, k * 16, 24 + r * 16 - q.height); } return c.c; };
    return [
      ['farm', '田：土、田埂、荒着的时候', () => [
        ...FOUR.map((i) => ['干土', F.soil(i, false)]), ...FOUR.map((i) => ['湿土', F.soil(i, true)]), ...[9, 1, 3, 8, 2, 12, 4, 6].map((m) => ['田埂 ' + m, F.edge(m)]),
        ...LOOKS.map(([q, name]) => ['草 ' + name, row(FOUR.map((v) => F.weed(v, q)))]), ...FOUR.slice(0, 3).map((h) => ['石头 敲了' + h + '下', row(FOUR.slice(0, 3).map((v) => F.rock(v, h)))]), ...FOUR.slice(0, 3).map((h) => ['树桩 敲了' + h + '下', row(TWO.map((v) => F.stump(v, h)))]),
        ['矮竹篱', row([F.fence('h', 0), F.fence('h', 1), F.fence('v', 0)])], ['田头木牌', F.sign()], ['稻草人', F.scare()], ['挂灯的竹竿', F.pole()],
        ...LOOKS.map(([q, name]) => ['小树、酒坛 ' + name, row([F.kept('tree', q), F.kept('wine', q)])]),
      ]],
      ['crops', '十五样作物：刚下种、冒芽、半大、快熟、熟了', () => [...F.IDS.map((id) => [named(id), row([0, 1, 2, 3, 4].map((q) => F.crop(id, q, 0)))]), ...F.IDS.map((id) => ['一片 ' + named(id), patch(id, 4)])]],
      ['giants', '大个头', () => Object.keys(GIANT).map((id) => [NAME[id], F.giant(id)])],
      ['yard', '水渠、暖棚、鸡舍、石磨、果树、小动物', () => [
        ...TWO.map((f) => ['水渠', F.canal(f)]), ['暖棚 后头', F.shed('back', 0)], ['暖棚 前头', F.shed('front', 0)], ...LV.map((lv) => ['鸡舍 ' + lv + ' 级', F.coop(lv, 1)]), ...FOUR.slice(0, 3).map((v) => ['鸡', row(FOUR.map((f) => F.hen(v, 'right', f)))]), ['蛋', F.egg()], ['石磨', F.mill(1, 0, false)], ['石磨酒坛', F.mill(2, 1, true)],
        ...Object.keys(TREE).flatMap((k) => LOOKS.map(([q, name]) => [NAME[k] + ' ' + name, row([F.fruit(k, q, 0), F.fruit(k, q, 1)])])), ...Object.keys(BEAST).flatMap((k) => FOUR.map((f) => [WALK[f], F.critter(k, 'right', f)])),
      ]],
      ['fair', '菜王赛', () => (F.fairGallery ? F.fairGallery() : [])],
      ['finds', '种子包、旧东西、家具', () => [...Object.keys(MINI).map((id) => [NAME[id], F.packet(id), 'paper']), ...Object.keys(RELIC).map((id) => [NAME[id], row([F.relic(id), F.relic(id, true)]), 'paper']), ...Object.keys(F.FURN).map((id) => [NAME[id], F.furn(id, F.FURN[id][3] ? 1 : 0), 'cell-room'])]],
    ];
  };
})(globalThis.G = globalThis.G || {});
