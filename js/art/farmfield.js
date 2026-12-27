// 后添的九样作物地里的长相，它们的大个头，三样大个头做的家具；还有地里这些画的图鉴。开了局才下载：没到的时候先画成刚冒芽的样子，见 art/farm.js 的 F.crop。
// 字符画的写法跟 art/farm.js 里那十五样一样：14 宽，最底下一排落在垄上。规则在 village/farmcrops.js，图标在 art/farmicons.js。
(function (G) {
  'use strict';

  const F = G.FarmArt, Px = G.Px, { lit, dim } = G.Color, { orb, tone, frond, heart, heap, curl } = F.kit, WOOD = G.PAL.wood, WOODD = G.PAL.woodDark;

  F.add('garlic', { leaf: '#7fa884', seed: '#f4ead8', more: { q: '#cfe0a0', u: '#a8d070', P: '#c890c8' }, rows: [
    ['....L....L....', '.L..LG..LG..L.', '.LG.LG..LG.LG.', '..LG.LGLG.LG..', '...LGLGGDGD...', '....DGGGD.....', '.....WS.......'],
    ['...L......L...', 'L..LG....LG..L', 'LG.LG.LG.LG.LG', '.LG.LGLGLG.LG.', '..LGLGLGGDLD..', '...LGGLGDGD...', '....DGLGDD....', '.....LGD......', '....WWWS......', '....WWSS......'],
    ['...L..uu..L...', 'L..LGu..uLG..L', 'LG.LGu..LGu.LG', '.LG.LGLGLG.LG.', '..LGLGLGGDLD..', '...LGGLGDGD...', '....DGLGDD....', '..qLD.GD.LDq..', '.WWSq.WS.WWSq.', 'WWWPS.WWSWWPS.', 'WWPWSWWPSWPWSS', 'WWPWSWWPSWPWSS', '.WWSS.WWS.WSS.'],
  ] });

  F.add('carrot', { leaf: '#5aa648', seed: '#c89a5a', more: { h: '#ffc88a', R: '#f0802a', m: '#d0621c', k: '#a8481a' }, rows: [
    ['...L..L..L....', '..LGL.G.LGL...', 'L..GDLGL.G..L.', 'GL.LGDGDLGLLG.', '.DGDGGGDGGGD..', '...DGDGGDD....', '.....DGD......'],
    ['..L...L...L...', '.LGL.LGL.LGL..', '..GDL.G.LGD...', 'L.LGDLGLDGL.L.', 'GLDGGDGDGGDLG.', '.DGGDGGGDGGGD.', '..DGGDGGDGGD..', '....DGGGDD....', '.....DGD......', '.....hRk......'],
    ['..L...L...L...', '.LGL.LGL.LGL..', '..GDL.G.LGD...', 'L.LGDLGLDGL.L.', 'GLDGGDGDGGDLG.', '.DGGDGGGDGGGD.', '..DGGDGGDGGD..', '..DGDGDDGDGD..', '..hRRk.hRRk...', '.hRRRRkRRRRk..', '.hRmmRkRmmRk..', '.hRRRRkRRRRk..', '..hRmkkhRmk...', '...Rkk.Rkk....'],
  ], giant: [60, (b) => {
    const c = '#5aa648', T = ['#a8481a', '#c85c1e', '#e07226', '#f0862a', '#f8a850', '#ffd09a'];
    /** 一根羽毛似的叶子：先一溜实心的，再在两边挑出小叶尖。 */
    const fern = (x1, y1, g) => { const n = 27 - y1, at = (i) => [Math.round(23 + (x1 - 23) * (i / n) ** 1.6), 27 - i], wide = (i) => 0.8 + 4.4 * Math.sin(Math.PI * Math.min(1, (i / n) * 0.8 + 0.14)); for (let i = 0; i <= n; i++) b.ell(...at(i), wide(i) * 0.72, 1.4, dim(g, 0.26)); for (let i = 1; i <= n; i += 3) { const [x, y] = at(i), w = Math.round(wide(i)); b.line(x, y, x - w, y - 3, lit(g, 0.24)).line(x, y, x + w, y - 3, g); } for (let i = 0; i <= n; i++) b.p(...at(i), lit(g, 0.4)); };
    fern(7, 11, dim(c, 0.1)); fern(39, 11, dim(c, 0.14)); fern(15, 4, c); fern(31, 4, dim(c, 0.06)); fern(23, 2, lit(c, 0.08));
    heap(b, 23, 53, 21);
    for (let y = 25; y < 55; y++) {                     // 上粗下细，一圈一圈的浅沟
      const t = (y - 25) / 30, w = 14.5 * Math.sqrt(Math.min(1, (y - 24) / 6)) * (1 - t * t * 0.62);
      for (let x = Math.round(23 - w); x < Math.round(23 + w); x++) { const u = (x + 0.5 - 23) / w, ring = (y * 3 + Math.round(u * 4)) % 17 === 0 && (u < -0.3 || u > 0.35); b.p(x, y, ring ? T[1] : tone(T, -0.8 * u - t * 0.4 + 0.15)); }
    }
    b.ell(14.5, 32, 1.6, 3.4, '#ffe8c8').r(19, 24, 8, 3, dim(c, 0.3)).r(19, 24, 8, 1, c);
    heap(b, 23, 54.5, 18);
  }] });

  F.add('pea', { leaf: '#4f9a4a', seed: '#a8c870', more: { h: '#f0ffc0', R: '#a8e464', k: '#5aa03c', u: '#a8d878', F: '#fff8ff', P: '#e0a0e0' }, rows: [
    ['..B.......N...', '..B..L....N...', '..BLGGD.LGN...', '..BDGGDLGGND..', '..B.LGGD.DN...', '..BLGGDLGGNu..', '..BDDLGGDDN...', '..B..DGD..N...'],
    ['..B..u....N...', '..BLG.u.LGNG..', '.LGGGDLGGGND..', '.DGFPDDGGDN...', '..BPFFLGFPNG..', '.LGGDLGGPFFD..', 'LGGGGDGGDGNGD.', '.DGFPDLGGGND..', '..BPFFGGGDNu..', '..BDDLGGD.N...', '..B..DGD..N...'],
    ['..B..u....N...', '..BLG..uLGNu..', '.LGGGDLGGGND..', '.DGGDhRkDDNG..', '..BDhRRkLGGGD.', '.LGhRRkDDhRkD.', 'LGGRRkGDhRRkG.', '.DDkkDLhRRkND.', '..BLGGDRRkDN..', '.LhRkDGkkLGNG.', '.hRRkGGDLGGND.', 'hRRkDDGGDDDN..', 'kkkB..DGD.N...'],
  ] });

  F.add('scallion', { leaf: '#4fa070', seed: '#3a3444', more: { V: '#e8f0d0', S: '#d4dcb8' }, rows: [
    ['...L....L.....', '...LG...LG....', '.L.LG...LG.L..', '.LGLG.L.LG.LG.', '.LGLG.LGLG.LG.', '.LDLD.LDLD.LD.', '..WS..WS..WS..'],
    ['....L.....L...', '....LG...LG...', '.L..LG...LG...', '.LG.LG.L.LG.L.', '.LG.LG.LGLG.LG', '.LG.LG.LGLG.LG', '..LGLG.LGLGLG.', '..LDLD.LDLDLD.', '...WS..WS.WS..', '...WS..WS.WS..'],
    ['..VV.....VV...', '.VWWS...VWWS..', '.VWWS.L.VWWS..', '..SS..LG.SS.L.', '..LG.LGG.LG.LG', 'L.LG.LGG.LG.LG', 'LGLG.LGG.LGLGG', 'LGLGDLGGDLGLGD', '.LGLGLGGDLGLG.', '.LDLGLGDDLGLD.', '..DLDLDD.DLD..', '..WSWSWWSWSWS.', '..WSWSWWSWSWS.', '..WSWS.WSWS...'],
  ] });

  F.add('ginger', { leaf: '#6cae52', seed: '#d9a85a', more: { h: '#fbe6ac', R: '#dcae62', k: '#9a6a30', P: '#f0a0a8' }, rows: [
    ['......L.......', '...L..LG..L...', '...LG.LG.LG...', '....LGGDLG....', '..L..DGD..L...', '..LGGLGGGLG...', '....DDGDD.....', '......GD......'],
    ['......LG......', '..L...LG...L..', '..LG..LG..LG..', '...LG.LGDLG...', 'L...DGGGGD..L.', 'LGG..LGD..LGG.', '.DGGGLGGGGGD..', '...DDLGGDD....', '.LGG.LGD.LGG..', '..DGGGGGGGD...', '.....LGD......', '.....PGP......'],
    ['......LG......', '..L...LG...L..', '..LG..LG..LG..', '...LG.LGDLG...', 'L...DGGGGD..L.', 'LGG..LGD..LGG.', '.DGGGLGGGGGD..', '...DDLGGDD....', '.LGG.LGD.LGG..', '..DGGGGGGGD...', '..PP.LGD.PP...', '..hhkPPPkhhk..', '.hRRRkhRRRRRk.', 'hRRkRRRkRRRkRk', '.kRRRkRRRkRRk.', '..kkk.kkk.kk..'],
  ] });

  F.add('sweetpotato', { leaf: '#5a9a52', seed: '#c05a78', more: { V: '#b0d890', h: '#f0a8b0', R: '#c4546e', m: '#93344e', k: '#7a2c44' }, rows: [
    ['..LG....LG....', '.LGGD..LGGD.L.', 'LGVGGDLGVGGGG.', '.DGGDDDGGGDGD.', 'G..DGG..DD..G.', '.GG..LGGD..G..', '...GGDGGGGG...'],
    ['...LG.....LG..', '..LGGD...LGGD.', '.LGVGGDLGGVGGD', '.DGVGGDLGVGGGD', 'G.DGGDLGGVGGD.', '.GLGDLGVGGDD.G', '.LGGDDGVGGD.G.', 'LGVGGD.DGDLGG.', '.DGGD.GG.LGVGD', '..DD.G..GGDGD.'],
    ['...LG.....LG..', '..LGGD...LGGD.', '.LGVGGDLGGVGGD', '.DGVGGDLGVGGGD', 'G.DGGDLGGVGGD.', '.GLGDLGVGGDD.G', '.LGGDDGVGGDLG.', 'LGVGGDhRRDLGGD', '.DGGhRRRRkhRRk', '.hRRRRRkkhRRRk', 'hRRmRRkkhRRmRk', '.RRRRkkkRRRRk.', '..kkk...kkkk..'],
  ], giant: [50, (b) => {
    const c = '#5a9a52', T = ['#6a2038', '#8a3048', '#a84460', '#c4546e', '#dc7c90', '#f6b8c0'];
    heap(b, 23, 44, 22);
    heart(b, 9, 3, 8, 17, dim(c, 0.08)); heart(b, 37, 2, 8, 17, c); heart(b, 23, 0, 9, 18, lit(c, 0.06));
    for (const [x0, y0, x1, y1] of [[23, 16, 12, 14], [23, 16, 34, 13]]) b.line(x0, y0, x1, y1, '#8cb060').line(x0, y0 + 1, x1, y1 + 1, '#5a8a42');
    orb(b, 23, 31, 22, 12, (u, v, k) => (Math.abs(((u * 4.4 + v * v * 0.8 + 9) % 1) - 0.5) < 0.07 && v > -0.5 ? T[1] : tone(T, k * 0.95)));      // 两头尖、肚子鼓
    b.r(0, 30, 3, 2, T[1]).r(43, 30, 3, 2, T[0]).ell(13, 24, 5, 1.8, '#ffd8dc');
    for (const [x, y] of [[8, 34], [18, 38], [28, 28], [36, 34], [31, 39]]) b.r(x, y, 3, 1, T[0]).p(x, y - 1, T[4]);
    curl(b, 26, 15, 1, '#7ab05a'); heap(b, 23, 45, 16);
  }] });

  /** 甘蔗：一节一节的杆子，顶上披着长叶子。stalks 是一根根 [横着在哪儿, 杆子顶有多高]。 */
  const canes = (h, stalks) => (pal, v) => {
    const b = Px.brush(14, h), at = (x) => (v ? 12 - x : x);
    for (const [x0, top] of stalks) {
      const x = at(x0);
      for (let y = top; y < h; y++) { const joint = (y + x0) % 5 === 0; b.r(x, y, 2, 1, joint ? pal.k : pal.R).p(x, y, joint ? pal.m : pal.h); }
      for (const [way, reach, lift] of [[-1, 6, 5], [1, 6, 5], [-1, 4, 7], [1, 3, 8]]) for (let i = 0; i <= reach; i++) { const t = i / reach, y = Math.round(top - lift * Math.sin(t * 2.3) * 1.15), q = x + (way < 0 ? 0 : 1) + way * i; if (q >= 0 && q < 14) b.r(q, Math.max(0, y), 1, 2, way > 0 ? pal.D : pal.G).p(q, Math.max(0, y), t > 0.6 ? pal.L : pal.G); }
    }
    return b.c;
  };
  F.add('cane', { leaf: '#6cb050', seed: '#b8708a', more: { h: '#d8a0b8', R: '#9a5878', m: '#e8d8a0', k: '#5c2c48' }, sprout: ['......L.......', '......G..L....', '....L.GGG.....', '.....GGG......', '......GD......'], rows: [
    canes(14, [[3, 9], [8, 8]]), canes(22, [[2, 12], [10, 13], [6, 9]]), canes(30, [[2, 13], [10, 12], [6, 9]]),
  ] });

  F.add('peanut', { leaf: '#6aa84a', seed: '#c88a6a', more: { Y: '#ffd23e', u: '#c8a868' }, rows: [
    ['...LG..LG.....', '.LGLGLGLGLG...', 'LGGDGGDGGDGG..', '.DDLGGDLGDDD..', '..LGGDGGLGG...', '...DDGDDDD....'],
    ['....LG.LG.....', '..LGLGDLGLG...', '.LGGDGGDGGDG..', 'LGYDLGGDLGDGG.', '.DGGDGGDYDGGD.', 'LGGDLGGDGGDGD.', '.DDYDGGDGGDD..', '...DDDGDDD....'],
    ['....LG.LG.....', '..LGLGDLGLG...', '.LGGDGGDGGDGL.', 'LGYDLGGDLGDGGD', '.DGGDGGDYDGGD.', 'LGGDLGGDGGDGD.', 'DGDYDGGDGGDYG.', '.DGGDDGDDGGDD.', '..u.DD.uDD.u..', '..u....u...u..'],
  ], giant: [50, (b) => {
    const T = ['#8a6238', '#b08450', '#d0a468', '#e6c088', '#f4d8a8', '#fff0cc'];
    heap(b, 23, 43, 22);
    for (const [x, y, w] of [[10, 5, 4], [36, 5, 4], [23, 0, 4.4], [16, 10, 3.4], [31, 10, 3.4]]) frond(b, 23, 20, x, y, w, '#6aa84a', 5);
    for (let x = 1; x < 45; x++) {                      // 一个壳两粒，当中收腰；壳上一道道的筋顺着弯
      const u = (x + 0.5 - 23) / 22, r = 12.5 * Math.sqrt(1 - u ** 6) * (1 - 0.38 * Math.exp(-(((u - 0.06) / 0.24) ** 2))) * (u > 0 ? 0.92 : 1);
      for (let y = Math.round(30 - r); y < Math.round(30 + r); y++) { const v = (y + 0.5 - 30) / r, rib = Math.abs(((v * 2.4 + 9.5) % 1) - 0.5) < 0.1, rung = (x * 2 + Math.floor(v * 2.4 + 9.5) * 5) % 9 === 0; b.p(x, y, tone(T, -0.74 * v - 0.34 * u - 0.1 + (rib ? -0.6 : rung ? -0.42 : 0))); }
    }
    b.ell(9, 22, 3.4, 1.6, '#fff8e4').ell(33, 23, 2.8, 1.4, '#fff8e4').r(22, 18, 2, 4, '#8aa04a').r(22, 18, 1, 4, '#c0d080');
    heap(b, 23, 43, 13); heap(b, 23, 44.5, 17);
  }] });

  /** 花生拔起来才看见：一蓬叶子底下，挂着一嘟噜。 */
  F.PULLED.peanut = () => {
    const c = F.crop('peanut', 4, 0), b = Px.brush(16, 26);
    b.put(c, 0, 0).clear(0, 9, 16, 17);
    for (const [x0, y0, x1, y1] of [[5, 9, 3, 14], [8, 9, 8, 16], [10, 9, 12, 14], [7, 9, 5, 20], [9, 9, 10, 20]]) b.line(x0, y0, x1, y1, '#c8a868');
    for (const [x, y] of [[1, 13], [6, 15], [10, 13], [3, 19], [8, 19]]) b.r(x, y, 5, 5, '#4a2c22').r(x + 1, y, 3, 2, '#f4d8a8').r(x + 1, y + 2, 3, 2, '#d0a468').p(x + 3, y + 1, '#b08450').p(x + 3, y + 3, '#8a6238');
    return b.c;
  };

  F.add('strawberry', { leaf: '#4f9a48', seed: '#e8c878', more: { h: '#ff9a92', R: '#e8303a', m: '#ffd890', k: '#a81c30', u: '#c4e090', Y: '#ffd23e', F: '#ffffff' }, rows: [
    ['...LG...LG....', '..LGGD.LGGD...', '.LGDLGLGDGGD..', 'LGGGDGGGDLGGD.', '.DGDLGGDDGGD..', '...DDGGDDD....'],
    ['...LG...LG....', '..LGGD.LGGD...', '.LGDLGLGDGGD..', 'LGGGDGGGDLGGD.', '.DGDFFLGFFGD..', '.LGFYYFFYYFG..', 'LGGDFFDDFFDGG.', '.DGuuDGDuuGD..', '...uu..Duu....'],
    ['...LG...LG....', '..LGGD.LGGD...', '.LGDLGLGDGGD..', 'LGGGDFFGDLGGD.', '.DGDFYYFDGGD..', '.LGGDFFLGDLGG.', 'LGuuDGGuuDuuGD', '.hRRkGhRRkhRRk', '.RmRkDRmRkRmRk', '.hRRk.RRkkhRRk', '..kk..hRk..kk.', '.......k......'],
  ] });

  // ---------- 三样大个头做的家具 ----------
  const SHELL = ['#8a6238', '#b08450', '#d0a468', '#e6c088', '#fff0cc'], net = (u, v) => (Math.abs(((u * 3 + 9.5) % 1) - 0.5) < 0.12 || Math.abs(((v * 2 + 9) % 1) - 0.5) < 0.1 ? -0.5 : 0);      // 花生壳的颜色和网纹
  G.DecorArt.sides({
    /** 竖着看的花生长凳：两粒的窝一前一后。 */
    peanut_bench: { l: [18, 33, (b) => {
      for (const x of [3, 13]) b.r(x, 29, 2, 4, WOODD).r(x, 29, 1, 4, WOOD);
      for (const cy of [10, 23]) orb(b, 9, cy, 9, 8, (u, v, k) => (v < -0.1 && cy < 20 ? null : tone(SHELL, k + 0.4 + net(u, v))));
      b.r(2, 13, 14, 5, SHELL[1]).ell(9, 8, 9, 7, SHELL[1]).ell(9, 21, 9, 6.4, SHELL[1]);
      b.ell(9, 7.6, 7.4, 5.4, '#d8604a').ell(9, 20.6, 7.4, 5, '#d8604a').ell(7.4, 6, 4, 2.4, '#f0907a').ell(7.4, 19, 4, 2.2, '#f0907a').r(3, 14, 12, 1, '#b04434');
    }], sit: { l: [0, 12] } },
  });
  G.DecorArt.add({
    /** 胡萝卜伞筒：掏空的大胡萝卜立在木座上，插着一把油纸伞。f 是伞抽出来一截。 */
    carrot_stand: [16, 30, (b, f) => {
      const T = ['#a8481a', '#d0621c', '#f0802a', '#f8a850', '#ffd09a'], y = f ? -3 : 0;
      b.r(9, 5 + y, 2, 12, '#8a5a34').r(8, 7 + y, 4, 9, '#3f7fa8').r(8, 7 + y, 1, 9, '#7fb8d8').r(11, 7 + y, 1, 9, '#2a5a80').r(9, 3 + y, 2, 3, WOODD).r(9, 3 + y, 3, 1, WOODD).r(8, 10 + y, 4, 1, '#e8c05a');
      for (const [x, v, u] of [[4, 6, 1], [5, 4, 4], [6, 7, 7]]) b.line(6, 14, x, v + 3, '#4f9a3c').r(u, v + 3, 2, 3, '#7cc05a');
      for (let i = 14; i < 28; i++) { const t = (i - 14) / 14, w = 6.4 * (1 - t * 0.5); for (let x = Math.round(8 - w); x < Math.round(8 + w); x++) b.p(x, i, tone(T, -0.8 * (x + 0.5 - 8) / w - t * 0.4)); }
      b.ell(8, 14, 6.4, 1.8, '#d0621c').ell(8, 14, 5, 1.1, '#7a3414').r(3, 19, 4, 1, '#c85c1e').r(8, 23, 4, 1, '#c85c1e').r(3, 26, 10, 3, WOOD).r(3, 26, 10, 1, '#d7a468').r(3, 28, 10, 1, WOODD);
    }, (o) => (o.busy ? 1 : 0)],
    /** 烤红薯炉：铁皮桶，炉膛透着火光，盖子边上码着几个烤好的。 */
    yam_stove: [18, 25, (b, f) => {
      const on = f > 0;
      b.r(2, 9, 14, 13, '#5a5666').r(2, 9, 3, 13, '#8d8a9c').r(13, 9, 3, 13, '#3f3b4a').r(2, 12, 14, 1, '#3f3b4a').r(2, 19, 14, 1, '#3f3b4a').r(3, 22, 2, 2, '#3f3b4a').r(13, 22, 2, 2, '#3f3b4a');
      b.r(6, 14, 6, 4, '#2f2230').r(7, 15, 4, 3, on ? (f === 2 ? '#ffb04a' : '#ff8a2e') : '#4a3438'); if (on) b.r(8, 16, 2, 2, '#fff0a0');
      b.ell(9, 9, 7.4, 2.6, '#8d8a9c').ell(9, 8.6, 6, 1.8, '#4a4656'); for (const [x, y] of [[4, 6], [9, 5], [7, 7]]) b.ell(x + 2, y + 1, 2.8, 1.6, '#93344e').ell(x + 1.6, y + 0.6, 2, 1, '#c4546e');
      b.r(11, 7, 2, 1, '#ffd87a').p(12, 6, '#fff0b0'); if (on) for (const [x, k] of [[5, 0], [10, 1], [13, 0]]) b.r(x + ((f + k) & 1), 1 + k, 1, 2, 'rgba(255,255,255,0.75)').r(x + ((f + k + 1) & 1), 3 + k, 1, 2, 'rgba(255,255,255,0.55)');
    }, (o, t) => (o.put.off ? 0 : 1 + (Math.floor(t * 3) % 2))],
    /** 花生长凳：半个壳仰着，里头垫了软垫，正好坐两粒。 */
    peanut_bench: [32, 17, (b) => {
      for (const cx of [9, 23]) orb(b, cx, 8, 9, 8, (u, v, k) => (v < -0.1 ? null : tone(SHELL, k + 0.4 + net(u, v))));
      b.ell(9, 7, 9, 3.6, '#b08450').ell(23, 7, 9, 3.6, '#b08450').ell(9, 6.6, 7.6, 2.7, '#d8604a').ell(23, 6.6, 7.6, 2.7, '#d8604a').ell(7.6, 5.8, 4, 1.2, '#f0907a').ell(21.6, 5.8, 4, 1.2, '#f0907a');
      for (const x of [4, 13, 18, 27]) b.r(x, 14, 2, 3, WOODD).r(x, 14, 1, 3, WOOD);
    }],
  });

  // ---------- 图鉴，地里样样都在 ----------
  const { GIANT, TREE, BEAST, MINI } = F.BOOK, RELIC = F.RELIC;
  const NAME = { greens: '青菜', radish: '萝卜', bean: '豆子', cress: '荠菜', napa: '白菜', chive: '韭菜', cuke: '黄瓜', eggplant: '茄子', melon: '西瓜', taro: '芋头', tomato: '番茄', chili: '辣椒', corn: '玉米', potato: '土豆', pumpkin: '南瓜', persimmon: '柿子', pear: '梨', plum: '青梅', toon: '香椿', plaque: '木牌', spool: '风筝线轴', horse: '小木马', hoe: '旧锄头', wine: '一坛酒', box: '铁皮盒子', pipe: '烟袋锅', jar: '罐子', radish_pillow: '萝卜抱枕', melon_stool: '西瓜凳', pumpkin_lamp: '南瓜灯', napa_cushion: '白菜坐垫', taro_stool: '芋头墩子', wood_horse: '小木马' };
  const named = (id) => NAME[id] || (G.Farm.CROPS[id] || {}).name || id;
  /** 几栏：[[栏名, 标题, () => [[说明, 画布, 底色]…]]…]，看哪一栏才画哪一栏。 */
  F.gallery = () => {
    const TWO = [0, 1], FOUR = [0, 1, 2, 3], LOOKS = [['', '平常'], ['spring', '春'], ['summer', '夏'], ['autumn', '秋'], ['snow', '冬']], WALK = ['跑', '跑', '跑', '停下'];
    /** 几张底边对齐，排成一条。 */
    const row = (list) => { const c = Px.brush(list.reduce((w, q) => w + q.width + 2, 2), Math.max(...list.map((q) => q.height)) + 4); let x = 2; for (const q of list) { c.put(q, x, c.c.height - 2 - q.height); x += q.width + 2; } return c.c; };
    /** 一样作物连着种一片，看整不整齐。 */
    const patch = (id, step) => { const c = Px.brush(64, 56); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) c.put(F.soil((k * 3 + r) % 4, r > 0), k * 16, 8 + r * 16); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const q = F.crop(id, step, (k + r) % 2); c.put(q, k * 16, 24 + r * 16 - q.height); } return c.c; };
    return [
      ['farm', '田：土、田埂、荒着的时候', () => [
        ...FOUR.map((i) => ['干土', F.soil(i, false)]), ...FOUR.map((i) => ['湿土', F.soil(i, true)]), ...[9, 1, 3, 8, 2, 12, 4, 6].map((m) => ['田埂 ' + m, F.edge(m)]),
        ...LOOKS.map(([q, name]) => ['草 ' + name, row(FOUR.map((v) => F.weed(v, q)))]), ...FOUR.slice(0, 3).map((h) => ['石头 敲了' + h + '下', row(FOUR.slice(0, 3).map((v) => F.rock(v, h)))]), ...FOUR.slice(0, 3).map((h) => ['树桩 敲了' + h + '下', row(TWO.map((v) => F.stump(v, h)))]),
        ['矮竹篱', row([F.fence('h', 0), F.fence('h', 1), F.fence('v', 0)])], ['田头木牌', F.sign()], ['稻草人', F.scare()], ['赶麻雀的竹竿', row([F.whisk(0), F.whisk(1)])], ['挂灯的竹竿', F.pole()],
        ...LOOKS.map(([q, name]) => ['小树、酒坛 ' + name, row([F.kept('tree', q), F.kept('wine', q)])]),
      ]],
      ['crops', '作物：刚下种、冒芽、半大、快熟、熟了', () => [...F.IDS.map((id) => [named(id), row([0, 1, 2, 3, 4].map((q) => F.crop(id, q, 0)))]), ...F.IDS.map((id) => ['一片 ' + named(id), patch(id, 4)])]],
      ['giants', '大个头', () => Object.keys(GIANT).map((id) => [named(id), F.giant(id)])],
      ['yard', '水渠、暖棚、鸡舍、石磨、果树、小动物', () => [
        ...TWO.map((f) => ['水渠', F.canal(f, 3)]), ['暖棚 后头', F.shed('back', 0)], ['暖棚 前头', F.shed('front', 0)], ...[1, 2, 3, 4].map((lv) => ['鸡舍 ' + lv + ' 级', F.coop(lv, 1)]), ...FOUR.slice(0, 3).map((v) => ['鸡', row(FOUR.map((f) => F.hen(v, 'right', f)))]), ['蛋', F.egg()], ['石磨', F.mill(1, 0, false)], ['石磨酒坛', F.mill(2, 1, true)],
        ...Object.keys(TREE).flatMap((k) => LOOKS.map(([q, name]) => [NAME[k] + ' ' + name, row([F.fruit(k, q, 0), F.fruit(k, q, 1)])])), ...Object.keys(BEAST).flatMap((k) => FOUR.map((f) => [WALK[f], F.critter(k, 'right', f)])),
      ]],
      ['fair', '菜王赛', () => F.fairGallery()],
      ['knots', '老周的半垄、听响的罐子', () => F.knotsGallery()],
      ['finds', '种子包、旧东西、家具', () => [...Object.keys(MINI).map((id) => [named(id), F.packet(id), 'paper']), ...Object.keys(RELIC).map((id) => [NAME[id], row([F.relic(id), F.relic(id, true)]), 'paper']), ...Object.keys(F.FURN).map((id) => [NAME[id], F.furn(id, F.FURN[id][3] ? 1 : 0), 'cell-room'])]],
    ];
  };
})(globalThis.G = globalThis.G || {});
