// 地边上后添的摆设，和村里菜园后三级的样子。开了局才下载：没到的时候，能照低一级画的先照着画，别的先不画。
// 鸡舍四级、风车、井、堆肥、蜂箱、晒场，挂在 G.FarmArt 上，见 view/farm.js；菜园是 G.Objects.lush，见 art/objects.js。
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

  // ---------- 地边上的添置 ----------
  const A = G.FarmArt, F = G.Farm, O = G.Objects, PAL = G.PAL, { CANE, peep, nest, slats } = A.kit, memo = Px.memo(), DARK = '#2f2230';

  /** 鸡舍四级：三层的鸡楼，窗口都是脑袋。 */
  A.roost = (f) => memo('roost:' + (f ? 1 : 0), () => {
    const b = Px.brush(30, 60);
    b.r(2, 42, 26, 17, '#c68f58'); slats(b, 13, 45, 14, 11); O.kit.planksV(b, 2, 42, 11, 17, '#c68f58', '#9a6438', 4); b.r(2, 57, 26, 2, WOODD).r(12, 43, 2, 15, WOODD).r(26, 43, 2, 15, WOODD);
    b.r(4, 47, 7, 11, WOODD).r(5, 48, 5, 10, DARK); if (f) peep(b, 6, 51, 1); else b.p(6, 52, '#fff2c0').p(8, 52, '#fff2c0');
    nest(b, 16, 54, 3);
    b.r(3, 30, 24, 12, PAL.plaster).r(3, 30, 24, 2, '#cbb48e').r(3, 30, 1, 12, WOODD).r(26, 30, 1, 12, WOODD).r(1, 41, 28, 2, WOOD).r(1, 41, 28, 1, WOODL);
    for (const [x, k] of [[8, 0], [21, 1]]) { b.ell(x, 36, 3.6, 3.6, WOODD).ell(x, 36, 2.7, 2.7, DARK); if ((f ? 1 : 0) === k) peep(b, x - 2, 34, k ? -1 : 1); else b.p(x - 1, 36, '#fff2c0').p(x + 1, 36, '#fff2c0'); }
    O.kit.roofAt(b, 0, 21, 30, 10, 4, '#c8583a', 'tile');
    b.r(8, 11, 14, 11, PAL.plaster).r(8, 11, 14, 1, '#cbb48e').r(8, 11, 1, 11, WOODD).r(21, 11, 1, 11, WOODD).r(12, 13, 6, 8, WOODD).r(13, 14, 4, 7, DARK); if (!f) peep(b, 13, 16, 1); else b.p(14, 17, '#fff2c0').p(16, 17, '#fff2c0');
    O.kit.roofAt(b, 5, 3, 20, 9, 4, '#c8583a', 'tile'); b.r(9, 2, 12, 1, '#e88a62');
    b.r(14, 0, 1, 3, WOODD).r(11, 0, 6, 2, PAL.gold).p(17, 0, '#f2a83a').p(10, 0, '#e0a830');
    for (const x of [4, 24]) b.r(x, 43, 1, 2, WOODD).r(x - 1, 45, 3, 4, '#f0553a').r(x, 46, 1, 2, '#ffc44d');
    return out(b);
  });

  /** 风车：下宽上窄的磨坊，四扇布帆，f 0–3 转四分之一圈。 */
  A.windmill = (f) => memo('windmill:' + f, () => {
    const b = Px.brush(46, 66), cx = 23, cy = 19;
    for (let y = 14; y < 64; y++) { const w = Math.round(7 + (y - 14) * 0.15), c = y > 54 ? (y % 4 === 3 ? '#7a7480' : '#b0aaa8') : PAL.plaster; b.r(cx - w, y, 2 * w, 1, c).r(cx - w, y, 2, 1, lit(c, 0.4)).r(cx + w - 4, y, 4, 1, dim(c, 0.16)); }
    for (const y of [28, 41]) { const w = Math.round(7 + (y - 14) * 0.15); b.r(cx - w, y, 2 * w, 2, WOOD).r(cx - w, y + 1, 2 * w, 1, WOODD); }
    b.r(cx - 4, 47, 8, 16, WOODD).r(cx - 3, 48, 6, 15, '#8a5a34').r(cx - 3, 48, 1, 15, WOODL).p(cx + 1, 56, PAL.gold).r(cx - 3, 32, 6, 6, WOODD).r(cx - 2, 33, 4, 4, '#ffe9a8').r(cx - 6, 63, 12, 2, '#9a9088');
    b.ell(cx, 13, 8.6, 6, dim('#c8583a', 0.2)).ell(cx - 0.6, 12, 7.6, 4.8, '#c8583a').ell(cx - 2, 10, 4, 2, '#e88a62').r(cx - 1, 4, 2, 4, WOODD);
    for (let k = 0; k < 4; k++) {
      const a = (k + f / 4) * Math.PI / 2 + 0.2, ux = Math.cos(a), uy = Math.sin(a), c = k % 2 ? '#fff2dc' : '#e0705a';
      for (let r = 3; r <= 19; r += 0.5) for (let w = 0; w <= 5; w += 0.5) b.p(cx + ux * r - uy * w, cy + uy * r + ux * w, w < 0.8 ? WOODD : r < 6 ? null : r > 18.4 || w > 4.4 ? dim(c, 0.3) : Math.round(r) % 5 === 0 ? dim(c, 0.12) : c);
    }
    b.ell(cx + 0.5, cy + 0.5, 2.6, 2.6, WOODD).ell(cx, cy, 1.6, 1.6, PAL.gold);
    return out(b);
  });

  /** 井：石头圈，小草棚底下吊着桶。f 0、1 桶一高一低。 */
  A.well = (f) => memo('well:' + (f ? 1 : 0), () => {
    const b = Px.brush(18, 30), y = f ? 1 : 0;
    b.r(2, 7, 2, 16, WOODD).r(2, 7, 1, 16, WOOD).r(14, 7, 2, 16, WOODD).r(4, 9, 10, 1, WOODL).r(8, 10, 1, 6 + y, '#e6cf9a').r(6, 15 + y, 5, 4, WOOD).r(6, 15 + y, 5, 1, '#8fdce4').r(6, 17 + y, 5, 1, WOODD);
    O.kit.roofAt(b, 0, 0, 18, 8, 4, PAL.thatch, 'thatch');
    b.ell(9, 22, 8.4, 3, '#8a8488').ell(9, 21.6, 6.4, 2, '#58bcd2').ell(8, 21.4, 3, 0.9, '#c8f0f4'); O.kit.bricks(b, 1, 23, 16, 6, '#b0aaa8', '#7a7480'); b.ell(9, 28, 8, 1.6, '#8a8488').r(1, 23, 16, 1, '#dcd6d0');
    return out(b);
  });

  /** 堆肥：木条围的一格，菜叶瓜皮堆成尖；二级堆得更高，插着叉子。f 0、1 冒两缕气。 */
  A.compost = (lv, f) => memo(`compost:${lv}:${f ? 1 : 0}`, () => {
    const b = Px.brush(18, 26), h = lv > 1 ? 9 : 6;
    if (lv > 1) b.r(14, 2, 2, 16, WOODL).r(15, 2, 1, 16, WOOD).r(12, 0, 6, 1, PAL.iron).r(12, 0, 1, 4, PAL.iron).r(17, 0, 1, 4, PAL.iron).r(14, 0, 2, 3, PAL.iron);
    b.ell(9, 16, 7.6, h, '#4a3024').ell(8.4, 15.4, 6.6, h - 1, '#6a4634').ell(7, 13.6, 4, h - 3, '#83583f');
    for (const [x, y, c] of [[4, 14, '#7cc84f'], [10, 11, '#8fd46a'], [7, 12, '#f0963a'], [12, 14, '#e8503a'], [6, 16, '#f6e8b0'], [9, 9, '#5fae4a'], [11, 16, '#c88a6a']]) if (y > 16 - h) b.r(x, y, 2, 1, c).p(x, y - 1, lit(c, 0.3));
    for (let i = 0; i < 3; i++) b.r(0, 15 + i * 4, 18, 3, i % 2 ? '#b98450' : WOODL).r(0, 17 + i * 4, 18, 1, WOODD);
    for (const x of [0, 16]) b.r(x, 13, 2, 13, WOOD).r(x, 13, 1, 13, WOODL);
    const c = Px.brush(20, 34), body = out(b);
    c.put(body, 0, 34 - body.height);
    for (let k = 0; k < 3; k++) c.p(7 + ((k + (f ? 1 : 0)) % 2), 8 - k * 2 + (lv > 1 ? -2 : 1), `rgba(255,255,255,${0.8 - k * 0.22})`).p(11 - ((k + (f ? 1 : 0)) % 2), 6 - k * 2 + (lv > 1 ? 0 : 3), `rgba(255,255,255,${0.7 - k * 0.2})`);
    return c.c;
  });

  /** 蜂箱：一级两只草编的蜂窝搁在木架上；二级换成三只漆了色的木箱，边上一罐蜜。 */
  A.hive = (lv) => memo('hive:' + lv, () => {
    const b = Px.brush(32, 24);
    if (lv < 2) {
      b.r(1, 17, 30, 3, WOODL).r(1, 19, 30, 1, WOODD); for (const x of [3, 15, 27]) b.r(x, 20, 2, 4, WOOD).r(x + 1, 20, 1, 4, WOODD);
      for (const x of [8, 23]) { for (let i = 0; i < 6; i++) { const w = [3, 5, 6, 6.6, 7, 7][i]; b.ell(x, 5 + i * 2.4, w, 1.7, i % 2 ? '#c89a4a' : '#e8c46c').ell(x - 1.4, 4.6 + i * 2.4, w - 2, 0.8, '#f8e29a'); } b.ell(x, 15, 1.6, 1.6, '#4a3020').r(x - 1, 1, 2, 2, '#a8843a'); }
    } else {
      [['#f2c84a', 0], ['#7fb8d8', 11], ['#f4efe0', 22]].forEach(([c, x]) => { b.r(x, 4, 10, 16, c).r(x, 4, 1, 16, lit(c, 0.5)).r(x + 9, 4, 1, 16, dim(c, 0.28)).r(x, 11, 10, 1, dim(c, 0.3)).r(x + 3, 8, 4, 1, dim(c, 0.4)).r(x + 2, 17, 6, 2, '#4a3020').r(x - (x ? 1 : 0), 1, 11, 3, '#b0584a').r(x - (x ? 1 : 0), 1, 11, 1, '#e08a72').r(x + 1, 20, 2, 4, WOODD).r(x + 7, 20, 2, 4, WOODD); });
      b.ell(20.5, 21, 2.6, 2.6, '#e8942a').ell(20, 20.4, 1.6, 1.6, '#ffd36a').r(19, 17, 4, 2, '#d8443a');
    }
    return out(b);
  });
  /** 蜜蜂，f 是翅膀一扇一扇。 */
  A.bee = (f) => memo('bee:' + f, () => Px.brush(4, 4).r(0, 2, 3, 2, '#f8c83a').p(1, 2, '#3a2434').p(3, 2, '#3a2434').p(1, 3, '#3a2434').r(1, f ? 0 : 1, 2, 1, 'rgba(255,255,255,0.85)').c);

  /** 晒场：竹架子上搁着圆匾，摊着昨天晒的那样菜；item 空着就是空匾。二级两排。 */
  A.racks = (lv, item) => memo(`racks:${lv}:${item || ''}`, () => {
    const b = Px.brush(48, 36), id = F.ORDER.find((k) => F.CROPS[k].item === item), c = id ? (id === 'napa' ? '#e4eab0' : A.tint(id)[1]) : '', rows = lv > 1 ? [8, 21] : [17];
    for (const y of rows) {
      for (const x of [2, 23, 44]) b.r(x, y + 2, 2, Math.min(15, 34 - y), CANE[1]).r(x, y + 2, 1, Math.min(15, 34 - y), CANE[0]);
      b.r(0, y + 4, 48, 2, CANE[0]).r(0, y + 5, 48, 1, CANE[2]);
      for (const x of [8, 24, 40]) {
        b.ell(x, y, 7.6, 5, '#a87c3a').ell(x, y - 0.6, 7, 4.4, '#e8c878').ell(x, y - 0.2, 5.8, 3.4, '#d0a858');
        for (let k = -4; k < 5; k += 2) b.r(x + k, y - 3 + Math.abs(k >> 1), 1, 6 - Math.abs(k), '#c0964a');
        if (c) for (let k = 0; k < 26; k++) { const u = G.hash2(x * 3 + k * 7, y + 11), v = G.hash2(k * 5 + 1, x * 11 + y * 3), px = Math.round(x - 5 + u * 9), py = Math.round(y - 3 + v * 5); if (((px - x) / 5.6) ** 2 + ((py - y) / 3.2) ** 2 < 1) b.r(px, py, 2, 1, k % 3 ? c : dim(c, 0.2)).p(px, py, lit(c, 0.4)); }
      }
    }
    b.r(20, 33, 7, 3, '#8a5a34').r(20, 33, 7, 1, WOODL);
    return out(b);
  });
})(globalThis.G = globalThis.G || {});
