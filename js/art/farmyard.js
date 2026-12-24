// 菜园后三级的样子。开了局才下载：没到的时候照三级的画，见 art/objects.js 的 garden。
(function (G) {
  'use strict';

  const Px = G.Px, { out } = Px, { lit, dim } = G.Color, WOOD = G.PAL.wood, WOODD = G.PAL.woodDark, WOODL = '#d7a468', RAIL = '#e0b67c';
  const LEAF = '#5fae4a', rnd = (x, y) => G.hash2(x * 7 + 3, y * 5 + 1);

  // ---------- 菜园四到六级：后排搭起架子，地头添葱和姜，一级比一级满 ----------
  const TOP = 14;                              // 架子比三级高出多少
  /** 一棵包菜；没熟是两瓣嫩叶。big 越大越胖。 */
  const cabbage = (b, x, y, big, ripe, c) => (ripe ? b.ell(x, y, 2.4 + big, 2 + big * 0.7, dim(c, 0.16)).ell(x - 0.4, y - 0.7, 1.7 + big, 1.4 + big * 0.6, c).ell(x - 0.6, y - 1, 0.9 + big * 0.6, 0.8 + big * 0.4, lit(c, 0.42)).p(x, y + 2, '#f6f1d8') : b.p(x, y, LEAF).p(x - 1, y - 1, LEAF).p(x + 1, y - 1, '#8fd46a'));
  /** 一行里挨着的葱：白根绿叶。 */
  const scallions = (b, x0, x1, y, ripe) => { for (let x = x0; x <= x1; x += 2) { const h = ripe ? 4 + ((x * 5) % 3) : 2; b.r(x, y - h, 1, h, x % 4 ? '#4fa070' : '#3a7a58').p(x, y, '#f4f0dc'); if (ripe && x % 6 === 0) b.p(x, y - h, '#a4d86a'); } };
  /** 架子上爬的藤，挂着果。 */
  function vines(b, x0, x1, y0, y1, ripe, fruit) {
    for (let x = x0; x <= x1; x += 9) b.r(x, y0 - 2, 2, y1 - y0 + 4, WOODL).r(x + 1, y0 - 2, 1, y1 - y0 + 4, WOODD);
    b.r(x0, y0, x1 - x0 + 2, 1, WOODL).r(x0, y0 + 1, x1 - x0 + 2, 1, WOODD);
    for (let x = x0; x <= x1; x += 3) for (let y = y0 + 1; y < y1; y += 3) { const q = rnd(x, y); if (q < (ripe ? 0.1 : 0.42)) continue; const c = q > 0.7 ? '#7cc84f' : LEAF; b.ell(x + q * 2, y, 2, 1.5, dim(c, 0.2)).ell(x + q * 2, y - 0.6, 1.5, 1, c); }
    if (ripe) for (let x = x0 + 3; x < x1; x += 5) { const q = rnd(x, 40), y = y0 + 3 + Math.floor(q * (y1 - y0 - 5)), c = fruit[Math.floor(q * 97) % fruit.length]; b.r(x, y, 2, 3, c).p(x, y, lit(c, 0.5)).p(x + 1, y + 2, dim(c, 0.3)); }
  }
  /** 一畦：木板围着，土高出来一截。 */
  const box = (b, x, y, w, h) => b.r(x, y, w, h, '#7a4c34').r(x, y, w, 1, WOODL).r(x, y + h - 2, w, 1, WOODL).r(x, y + h - 1, w, 1, WOODD).r(x, y, 1, h, WOODL).r(x + w - 1, y, 1, h, WOODD);
  function garden(lv, ripe) {
    const b = Px.brush(80, 46 + TOP), y0 = TOP;
    b.r(3, y0 + 5, 74, 38, '#8a5a3c');
    for (let y = 9; y < 42; y += 6) b.r(4, y0 + y, 72, 1, '#6b422c').r(4, y0 + y + 1, 72, 1, '#a06a48');
    const rail = (y) => b.r(0, y, 80, 1, RAIL).r(0, y + 2, 80, 1, WOOD), posts = (y) => { for (let x = 1; x < 80; x += 7) b.r(x, y, 2, 7, RAIL).p(x + 1, y, WOOD); };
    posts(y0); rail(y0 + 2);
    for (let y = 6; y < 40; y += 8) b.r(0, y0 + y, 2, 6, RAIL).r(78, y0 + y, 2, 6, RAIL);
    b.r(0, y0 + 3, 1, 40, WOOD).r(79, y0 + 3, 1, 40, WOOD);
    vines(b, 6, 72, lv > 5 ? 3 : 8, y0 + 9, ripe, lv > 5 ? ['#e8503a', '#f6b03a', '#8a5ab0'] : lv > 4 ? ['#e8503a', '#8a5ab0'] : ['#e8503a']);
    if (lv < 5) {                              // 四级：三行包菜，头里一行葱、一行姜
      for (const [r, y] of [[0, 15], [1, 22], [2, 29]]) for (let c = 0; c < 11; c++) cabbage(b, 8 + c * 6.4 + (r % 2) * 1.6, y0 + y, 0.5, ripe, r === 1 ? '#a4d85a' : '#74bf50');
      scallions(b, 6, 40, y0 + 38, ripe);
      for (let x = 46; x < 75; x += 6) ripe ? b.line(x, y0 + 37, x - 2, y0 + 33, LEAF).line(x, y0 + 37, x + 2, y0 + 32, '#8fd46a').r(x - 1, y0 + 37, 3, 2, '#e0b468') : b.p(x, y0 + 36, LEAF).p(x + 1, y0 + 35, '#8fd46a');
    } else {                                   // 五级起一畦一畦围起来，当中留一条石板路
      const rows = [['#74bf50', 0.7], ['#b05a9a', 0.5], ['#a4d85a', 0.8]];
      for (const x of [4, 43]) rows.forEach(([c, big], r) => { const y = y0 + 11 + r * 10; box(b, x, y, 33, 9); for (let k = 0; k < 5; k++) cabbage(b, x + 4 + k * 6.3, y + 4, big, ripe, x > 9 && r === 1 ? '#e87a3a' : c); });
      for (let y = 12; y < 42; y += 5) b.r(38, y0 + y, 4, 3, '#cfc6ba').r(38, y0 + y, 4, 1, '#efe8dc').r(38, y0 + y + 3, 4, 1, '#8a8496');
      if (ripe) for (const x of [4, 43]) scallions(b, x + 1, x + 31, y0 + 41, true);
    }
    if (lv > 5) {                              // 六级：路上头搭一道瓜棚，瓜垂到人头上；墙角一只水缸
      for (const x of [35, 43]) b.r(x, 1, 2, y0 + 12, WOODL).r(x + 1, 1, 1, y0 + 12, WOODD);
      for (let i = 0; i < 16; i++) { const x = 32 + i, y = 2 + Math.round(3 * (1 - Math.sin(((i + 0.5) / 16) * Math.PI))); b.ell(x, y, 2, 1.7, rnd(i, 3) > 0.5 ? '#7cc84f' : LEAF); }
      if (ripe) for (const [x, y, c] of [[36, 7, '#f0963a'], [40, 9, '#f6c03a'], [44, 6, '#f0963a']]) b.r(x, y - 2, 1, 2, '#3a7a38').ell(x + 0.5, y + 2, 2.2, 2.4, dim(c, 0.2)).ell(x + 0.2, y + 1.6, 1.6, 1.8, c).p(x - 1, y + 1, lit(c, 0.6));
      b.ell(71, y0 + 36, 5, 4.6, '#4f6f8a').ell(71, y0 + 32, 4.4, 1.6, '#9fc0d0').ell(71, y0 + 32, 3.4, 1, '#58bcd2').r(67, y0 + 35, 2, 3, '#7fa0b8');
    }
    posts(y0 + 39); rail(y0 + 41);
    if (lv > 5 && ripe) for (let x = 3; x < 78; x += 4) if (rnd(x, 9) > 0.4) b.ell(x, y0 + 40, 2, 1.4, rnd(x, 2) > 0.5 ? '#7cc84f' : LEAF).p(x - 1, y0 + 39, '#b8e87a');      // 长到篱笆外头来了
    if (lv > 5) b.r(38, y0 + 38, 4, 8, '#8a5a3c').r(37, y0 + 37, 1, 9, WOODD).r(42, y0 + 37, 1, 9, WOODD);
    return out(b);
  }
  G.Objects.lush = garden;
})(globalThis.G = globalThis.G || {});
