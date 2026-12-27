// 地图上的物体：树、石头、桌椅、灶台、出餐台、招牌、房屋、地块、货郎摊、围栏。
// 每个函数返回一张描好边的画布；O.sprite(obj, env) 负责挑图并算出摆放位置。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites;
  const O = (G.Objects = {});
  const TILE = G.TILE;
  const memo = Px.memo(), { out } = Px;
  const lit = C.lit, dim = C.dim;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468';

  // ---------- 质感 ----------
  function bricks(b, x, y, w, h, base, mortar) {
    b.r(x, y, w, h, base);
    for (let r = 0; r * 4 < h; r++) {
      if (r * 4 + 3 < h) b.r(x, y + r * 4 + 3, w, 1, mortar);
      for (let c = (r % 2) * 4 + 3; c < w; c += 8) b.r(x + c, y + r * 4, 1, Math.min(3, h - r * 4), mortar);
    }
  }
  function planksV(b, x, y, w, h, base, seam, step) {
    b.r(x, y, w, h, base);
    for (let i = step - 1; i < w - 1; i += step) b.r(x + i, y, 1, h, seam);
  }
  function planksH(b, x, y, w, h, base, seam, step) {
    b.r(x, y, w, h, base);
    for (let i = step - 1; i < h - 1; i += step) b.r(x, y + i, w, 1, seam);
  }
  function windowAt(b, x, y, w, h) {
    b.r(x - 1, y - 1, w + 2, h + 2, WOODD).r(x, y, w, h, '#ffe9a8').r(x, y, w, 1, '#fff6d0');
    b.r(x + (w >> 1), y, 1, h, WOODD).r(x, y + (h >> 1), w, 1, WOODD).r(x - 1, y + h + 1, w + 2, 1, WOODL);
  }
  function doorAt(b, x, y, w, h, col) {
    b.r(x - 1, y - 1, w + 2, h + 1, WOODD).r(x, y, w, h, col).r(x, y, 1, h, lit(col, 0.25)).r(x + w - 1, y, 1, h, dim(col, 0.25));
    b.p(x + w - 2, y + (h >> 1), '#f2c84a');
  }
  /** 屋顶：梯形，一排排瓦或茅草。 */
  function roofAt(b, x, y, w, h, inset, col, style) {
    const dk = dim(col, 0.28), lt = lit(col, 0.3);
    for (let i = 0; i < h; i++) {
      const f = h > 1 ? i / (h - 1) : 1;
      const ins = Math.round((1 - f) * inset);
      const x0 = x + ins, rw = w - ins * 2;
      const band = Math.floor(i / 4);
      let c = col;
      if (style === 'thatch') c = (i % 3 === 2) ? dk : col;
      else if (i % 4 === 3) c = dk;
      else if (i % 4 === 0) c = lt;
      b.r(x0, y + i, rw, 1, c);
      if (style === 'thatch') {
        for (let xx = x0; xx < x0 + rw; xx++) if (G.hash2(xx * 3, i * 7 + w) < 0.2) b.p(xx, y + i, dk);
      } else if (i % 4 !== 3) {
        for (let xx = x0 + ((band % 2) * 3 + 2); xx < x0 + rw; xx += 6) b.p(xx, y + i, dk);
      }
    }
    b.r(x + inset, y, w - inset * 2, 1, lt);
    b.r(x, y + h - 1, w, 1, dk);
  }

  /**
   * 一栋正面朝下的房子。o: { W 墙宽, wallH, roofH, over 屋檐伸出, inset 屋顶收窄,
   *   wall, wallStyle 'plaster'|'plank'|'stone'|'log', timber, roof, roofStyle,
   *   door {x,w,h,col}, wins [[x,y,w,h]], chimney x, extra(b, ox, wy) }
   */
  function house(o) {
    const over = o.over == null ? 2 : o.over;
    const top = o.chimney != null ? 5 : 0;
    const TW = o.W + over * 2, TH = top + o.roofH + o.wallH;
    const b = Px.brush(TW, TH);
    const wy = top + o.roofH;
    if (o.chimney != null) {
      bricks(b, o.chimney, 0, 5, top + 6, dim(PAL.brick, 0.1), dim(PAL.brick, 0.4));
      b.r(o.chimney - 1, 0, 7, 2, '#cfc6ba');
    }
    const wc = o.wall;
    if (o.wallStyle === 'plank') planksV(b, over, wy, o.W, o.wallH, wc, dim(wc, 0.25), 4);
    else if (o.wallStyle === 'log') planksH(b, over, wy, o.W, o.wallH, wc, dim(wc, 0.3), 4);
    else if (o.wallStyle === 'stone') bricks(b, over, wy, o.W, o.wallH, wc, dim(wc, 0.25));
    else { b.r(over, wy, o.W, o.wallH, wc); for (let i = 0; i < 6; i++) b.p(over + 3 + Math.floor(G.hash2(i, o.W) * (o.W - 6)), wy + 3 + Math.floor(G.hash2(o.W, i) * (o.wallH - 5)), dim(wc, 0.12)); }
    if (o.timber) {
      b.r(over, wy, 2, o.wallH, WOODD).r(over + o.W - 2, wy, 2, o.wallH, WOODD);
      if (o.floors === 2) b.r(over, wy + (o.wallH >> 1) - 1, o.W, 2, WOODD);
    }
    b.r(over, wy, o.W, 2, dim(wc, 0.4));                      // 屋檐的影子
    b.r(over, wy + o.wallH - 2, o.W, 2, dim(wc, 0.32));       // 墙脚
    roofAt(b, 0, top, TW, o.roofH + 2, o.inset == null ? 5 : o.inset, o.roof, o.roofStyle);
    for (const w of o.wins || []) windowAt(b, over + w[0], wy + w[1], w[2], w[3]);
    if (o.door) doorAt(b, over + o.door.x, wy + o.wallH - o.door.h, o.door.w, o.door.h, o.door.col || '#8a5630');
    if (o.extra) o.extra(b, over, wy);
    return out(b);
  }

  /** 落了雪：每一列最上面那几个像素盖成白的。thick 是雪有多厚。 */
  function snowed(c, thick) {
    const o = Px.make(c.width, c.height), g = o.getContext('2d');
    g.drawImage(c, 0, 0);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let x = 0; x < c.width; x++) {
      let y = 0;
      while (y < c.height && d[(y * c.width + x) * 4 + 3] < 200) y++;
      if (y > c.height - 6) continue;
      let run = 0;                                                        // 这一列从顶上往下连着多少像素，太薄的地方雪也薄
      while (y + run < c.height && d[((y + run) * c.width + x) * 4 + 3] >= 200) run++;
      const n = Math.min(run - 3, thick + (G.hash2(x >> 1, c.width) < 0.4 ? 1 : 0));
      if (n < 1) continue;
      g.fillStyle = '#ffffff'; g.fillRect(x, y + 1, 1, n);
      g.fillStyle = '#c6d6e6'; g.fillRect(x, y + 1 + n, 1, 1);
    }
    return o;
  }

  // ---------- 树与石头 ----------
  // 每个季节三种树各是什么颜色；dot 是枝头点的花、果
  const LEAVES = {
    '': [{ leaf: PAL.leaf }, { leaf: '#6cb24a', dot: ['#e2483a', '#ff8a7a'] }],
    spring: [{ leaf: '#8ccb5a' }, { leaf: '#f4a9c0', dot: ['#ffe4ec', '#ffffff'] }],
    summer: [{ leaf: '#4c9c42' }, { leaf: '#58a546', dot: ['#f29a3a', '#ffd08a'] }],
    autumn: [{ leaf: '#e0a03a' }, { leaf: '#d6603a', dot: ['#f0a04a', '#ffd08a'] }],
    snow: [{ leaf: '#8f9c86' }, { leaf: '#a3978c', dot: ['#d8455a', '#ff8a9a'] }],
  };
  function tree(v, look) {
    const b = Px.brush(24, 30), q = v === 2 ? { leaf: look === 'snow' ? '#5d9482' : PAL.pine } : (LEAVES[look] || LEAVES[''])[v];
    const leaf = q.leaf;
    const dk = dim(leaf, 0.32), lt = lit(leaf, 0.3);
    b.r(10, 19, 4, 10, WOOD).r(10, 19, 1, 10, lit(WOOD, 0.25)).r(13, 19, 1, 10, WOODD).p(9, 28, WOOD).p(14, 28, WOODD);
    if (v === 2) {
      for (let y = 1; y < 23; y++) {
        const k = y - 1, tier = Math.floor(k / 7);
        const half = 2 + (k % 7) * 1.15 + tier * 1.7;
        const x0 = Math.round(12 - half), w = Math.round(half * 2);
        b.r(x0, y, w, 1, leaf).r(x0, y, Math.max(1, Math.round(w * 0.3)), 1, lt);
        const d0 = Math.round(w * 0.72);
        b.r(x0 + d0, y, w - d0, 1, dk);
        if (k % 7 === 6) b.r(x0 + 1, y, w - 2, 1, dk);
      }
    } else {
      b.ell(12, 11.5, 11, 10, dk);
      if (v === 1) b.ell(7, 13, 6.5, 7, leaf).ell(16, 12, 7, 7.5, leaf).ell(12, 7, 7.5, 6, leaf);
      else b.ell(11.2, 10.5, 9.8, 9, leaf);
      b.ell(8, 6.5, 4.2, 3, lt).ell(14, 4.5, 2.6, 1.6, lt).ell(5.5, 11.5, 2.4, 2, lt);
      b.ell(16, 15, 3.2, 2.2, dk).ell(9, 17, 3, 1.6, dk);
      b.p(11, 9, lt).p(13, 12, lt).p(7, 15, lt).p(17, 9, lt);
      if (q.dot) for (const [x, y] of [[6, 9], [15, 7], [17, 14], [10, 14]]) b.r(x, y, 2, 2, q.dot[0]).p(x, y, q.dot[1]);
    }
    return out(b);
  }
  function stump() {
    const b = Px.brush(10, 8);
    b.r(1, 3, 8, 4, WOOD).r(1, 3, 1, 4, lit(WOOD, 0.2)).r(8, 3, 1, 4, WOODD).r(0, 6, 10, 1, WOODD);
    b.ell(5, 3, 4, 2.2, '#e8c48a').ell(5, 3, 2, 1, '#c99a5c').p(5, 3, WOODD);
    return out(b);
  }
  function rock(v) {
    const [w, h] = [[14, 11], [12, 9], [15, 12]][v];
    const st = v === 1 ? '#b8aea2' : PAL.stone;
    const b = Px.brush(w, h);
    b.ell(w / 2, h / 2 + 0.5, w / 2, h / 2 - 0.5, st);
    b.ell(w * 0.36, h * 0.36, w * 0.26, h * 0.22, lit(st, 0.42));
    b.ell(w * 0.66, h * 0.76, w * 0.3, h * 0.18, dim(st, 0.3));
    b.line(Math.round(w * 0.55), 2, Math.round(w * 0.62), Math.round(h * 0.55), dim(st, 0.4));
    if (v === 2) b.ell(w * 0.2, h * 0.72, 2.4, 1.8, lit(st, 0.18));
    return out(b);
  }
  function rubble() {
    const b = Px.brush(12, 6);
    b.ell(3, 3.5, 2.6, 2, PAL.stone).ell(8.5, 4, 2.4, 1.6, dim(PAL.stone, 0.15)).p(6, 2, PAL.stone).p(2, 3, lit(PAL.stone, 0.4));
    return out(b);
  }

  // ---------- 小馆里的东西 ----------
  function table(stage) {
    const b = Px.brush(16, 19);
    const top = stage === 'C' ? '#fff8e8' : stage === 'B' ? WOODL : '#c99a5c';
    const side = stage === 'C' ? '#d8604a' : WOODD;
    b.r(3, 10, 2, 8, WOODD).r(11, 10, 2, 8, WOODD);
    b.ell(8, 8.5, 8, 6, side).ell(8, 6.5, 8, 6, top).ell(6, 5, 3.5, 1.8, lit(top, 0.4));
    if (stage === 'C') { for (let x = 1; x < 15; x += 2) b.p(x, 12, '#fff8e8'); }
    else b.line(3, 9, 12, 9, dim(top, 0.2));
    return out(b);
  }
  function chair(stage) {
    const b = Px.brush(10, 9);
    const seat = stage === 'C' ? '#d8604a' : stage === 'B' ? '#bd8850' : '#b98952';
    b.r(1, 4, 2, 5, WOODD).r(7, 4, 2, 5, WOODD);
    b.ell(5, 4, 4.6, 2.8, dim(seat, 0.3)).ell(5, 3, 4.6, 2.8, seat).ell(4, 2.4, 2, 1, lit(seat, 0.3));
    return out(b);
  }
  O.stove = (level, busy, frame) => memo(`stove:${level}:${busy}:${frame}`, () => {
    const b = Px.brush(32, 29);
    const F = PAL.fire;
    bricks(b, 0, 11, 32, 18, PAL.brick, dim(PAL.brick, 0.32));
    b.r(0, 6, 32, 5, '#cfc6ba').r(0, 6, 32, 1, '#ece4d6').r(0, 10, 32, 1, '#9a9088');
    b.r(12, 17, 8, 10, '#2a1c24').r(11, 16, 10, 1, PAL.iron).r(11, 17, 1, 10, PAL.iron).r(20, 17, 1, 10, PAL.iron);
    if (busy) {
      if (frame) b.r(13, 23, 6, 4, F[3]).r(14, 21, 4, 5, F[2]).r(15, 23, 2, 3, F[1]).p(17, 19, F[2]).p(14, 20, F[3]);
      else b.r(13, 23, 6, 4, F[3]).r(14, 20, 4, 6, F[2]).r(15, 22, 2, 4, F[1]).p(15, 19, F[2]).p(16, 24, F[0]);
    } else b.r(14, 25, 4, 2, '#8a3a2a').p(15, 24, '#c8552a');
    const slots = G.STOVE[level].slots;
    const xs = slots === 1 ? [16] : slots === 2 ? [9, 23] : slots === 3 ? [6, 16, 26] : [4, 12, 20, 28];
    xs.forEach((cx, i) => {
      const on = i < busy;
      const rx = slots > 2 ? 3.4 : 4.6;
      b.ell(cx, 6.4, rx, 2.6, '#4a4654').ell(cx, 5.6, rx - 1, 1.5, on ? '#f0a848' : '#2f2a36');
      b.r(Math.round(cx - rx) - 1, 5, 1, 2, '#4a4654').r(Math.round(cx + rx), 5, 1, 2, '#4a4654');
      if (on) {
        if (frame) b.p(cx - 1, 2, '#fff8e8').p(cx + 1, 0, '#fff8e8').p(cx, 3, '#fff8e8');
        else b.p(cx, 1, '#fff8e8').p(cx + 2, 3, '#fff8e8').p(cx - 1, 3, '#fff8e8');
      }
    });
    return out(b);
  });
  function prep() {
    const b = Px.brush(16, 22);
    b.r(1, 12, 2, 10, WOODD).r(13, 12, 2, 10, WOODD);
    b.r(0, 11, 16, 3, WOOD).r(0, 6, 16, 5, WOODL).r(0, 6, 16, 1, '#ecc48a');
    b.r(3, 4, 9, 5, '#f0d8a8').r(3, 8, 9, 1, '#c9a66c');
    b.r(5, 5, 5, 2, '#8fb0c8').p(4, 6, '#8fb0c8').p(10, 5, '#5a86a8').p(9, 5, PAL.line);
    b.r(13, 3, 1, 5, '#d8dce4').r(13, 8, 1, 2, WOODD);
    return out(b);
  }
  /** 备菜台上坐着老汤锅。on 是锅里在煮，step 是冒汽的两帧。 */
  O.prepPot = (on, step) => memo(`prepPot:${on ? 1 : 0}:${on ? step : 0}`, () => {
    const b = Px.brush(16, 31), clay = '#8a5a3c';
    b.r(1, 21, 2, 10, WOODD).r(13, 21, 2, 10, WOODD);
    b.r(0, 20, 16, 3, WOOD).r(0, 15, 16, 5, WOODL).r(0, 15, 16, 1, '#ecc48a');
    b.r(1, 8, 14, 7, clay).ell(8, 15, 6.4, 2.4, clay).r(2, 9, 2, 6, lit(clay, 0.25)).r(12, 9, 2, 6, dim(clay, 0.3));
    b.r(0, 9, 1, 3, dim(clay, 0.2)).r(15, 9, 1, 3, dim(clay, 0.2));
    b.ell(8, 8, 7.6, 2.8, '#b07a50').ell(8, 8.1, 6.2, 1.9, on ? '#ffe0a0' : '#e0b880');
    if (on) {
      b.p(5, 8, '#fff8e8').p(9, 7, '#fff8e8').r(6 + step * 3, 8, 2, 1, '#f4aa55').p(11 - step * 4, 8, '#6fbf55');
      for (const [x, y] of step ? [[4, 3], [5, 2], [8, 4], [8, 1], [11, 3], [12, 2]] : [[4, 4], [4, 1], [7, 3], [8, 2], [11, 4], [11, 1]]) b.p(x, y, '#fff8e8');
    } else b.p(6, 8, '#6fbf55').p(10, 8, '#f4aa55');
    return out(b);
  });
  const FOOD = {
    grilled_fish: '#c88a4a', salt_shrimp: '#f08a5a', clam_soup: '#f2e8c8', braised_carp: '#c8552a', fried_sardine: '#e8b040',
    spicy_crab: '#d8452a', steamed_bass: '#f0ead8', bream_sushi: '#f29aa6', catfish_pot: '#b06a3a', squid_plate: '#e8d0e0',
    tuna_bowl: '#d8404a', lobster_feast: '#d8403a', trout_feast: '#f2c03a',
    big_soup: '#ffe6b0', steamed_crab: '#f08a3a', carp_soup: '#fffaf0', crucian_soup: '#d8e0a8', shrimp_congee: '#f8dcd0', clam_rice: '#f0cf7a',
    spicy_shrimp: '#e2402a', crab_congee: '#ffd98a', sweet_carp: '#f0703a', sardine_rice: '#a8c0d8', seafood_rice: '#f0a83a',
    harbor_pot: '#f4aa55', spicy_bass: '#d8d06a', squid_rice: '#3a3444', lobster_congee: '#f0a090', hodgepodge: '#8fa04a',
    osmanthus_cake: '#ffe9a0', osmanthus_crab: '#e8703a', bamboo_carp: '#f8ecc8', winter_pot: '#e8a050', qingtuan: '#6fae58', mugwort_clam: '#f0cf7a',
    leaf_carp: '#f4aa55', leaf_rice: '#8fcf8a', dumplings: '#fff6e0', new_year_carp: '#e8482a', tangyuan: '#ffffff', zongzi: '#5f9a4a', qiaoguo: '#e8a03a', mooncake: '#d8923a',
    salt_hairtail: '#e8a83c', croaker_noodle: '#f0b838', urchin_rice: '#ff9a2e', flyfish_ball: '#ff7a3a', squirrel_grouper: '#e8482a', pepper_sailfish: '#c88a5a', seven_pot: '#ffe6a4',
    smashed_cuke: '#8fce6a', salt_bean: '#a8d860', roast_corn: '#ffd23e', pumpkin_congee: '#ffb84a', tomato_egg: '#f0643a', chive_shrimp: '#6fae48', napa_shrimp: '#eef0c0', braised_eggplant: '#8a4fae',
    tiger_chili: '#4f8f3a', sour_potato: '#f0dc96', chive_box: '#e8c078', tomato_fish: '#ea5a3a', catfish_eggplant: '#7a4a78', three_treasures: '#9a7a4a', chop_head: '#e2402a', big_harvest: '#d89a4a', pumpkin_cup: '#f0862a',
  };
  O.counter = (ids) => memo('counter:' + ids.join(','), () => {
    const b = Px.brush(32, 23);
    b.r(0, 12, 32, 11, WOOD);
    for (let x = 7; x < 32; x += 8) b.r(x, 13, 1, 10, WOODD);
    b.r(0, 6, 32, 6, WOODL).r(0, 6, 32, 1, '#ecc48a').r(0, 11, 32, 1, dim(WOODL, 0.3));
    b.r(11, 13, 10, 8, '#d8604a').r(11, 13, 10, 1, '#f08a6a');
    b.r(13, 16, 5, 2, '#fff8e8').p(18, 15, '#fff8e8').p(18, 18, '#fff8e8').p(14, 16, PAL.line);
    ids.slice(0, 5).forEach((id, i) => {
      const cx = 4 + i * 6;
      b.ell(cx, 8.5, 2.8, 1.6, '#fff8e8').r(cx - 1, 7, 3, 1, FOOD[id] || '#c88a4a').p(cx, 6, FOOD[id] || '#c88a4a');
    });
    return out(b);
  });
  O.sign = (open) => memo('sign:' + (open ? 1 : 0), () => {
    const b = Px.brush(14, 27);
    const col = open ? '#e2483a' : '#8a7f85';
    b.r(6, 12, 2, 15, WOODD).r(6, 12, 1, 15, WOOD);
    b.r(0, 9, 14, 9, WOODL).r(0, 9, 14, 1, '#ecc48a').r(0, 17, 14, 1, WOODD).r(0, 9, 1, 9, WOOD).r(13, 9, 1, 9, WOOD);
    const fc = open ? '#4f8fb8' : '#8a7f85';
    b.r(4, 12, 5, 3, fc).p(3, 13, fc).p(9, 13, fc).p(10, 12, fc).p(10, 14, fc).p(5, 12, '#fff8e8');
    b.r(6, 0, 2, 1, '#f2c84a').ell(7, 4.5, 3.6, 3.6, col).ell(6, 3.5, 1.2, 1.8, lit(col, 0.4)).r(5, 8, 4, 1, open ? '#f2c84a' : '#6b6068');
    return out(b);
  });
  /** 鱼笼：半沉在水里的竹篓，拴在木桩上。full 是装了多少：0 空着，1 有几条，2 过半，3 满得冒尖。 */
  const CATCH = [['crucian', 0, 7, 11], ['shrimp', 2.7, 4, 9], ['crucian', 3.5, 9, 8], ['shrimp', 5.6, 10, 6], ['crucian', 0.5, 5, 6]];     // 鱼种、朝向、位置
  O.trap = (full, frame) => memo(`trap:${full}:${frame}`, () => {
    const b = Px.brush(17, 22);
    b.r(14, 3, 2, 18, WOODD).r(14, 3, 1, 18, WOOD).r(14, 3, 2, 1, WOODL).r(13, 7, 4, 1, '#e6cf9a').line(11, 10, 13, 8, '#e6cf9a');      // 木桩和绳
    for (let y = 11; y < 20; y++) for (let x = y > 18 ? 2 : 1; x < (y > 18 ? 12 : 13); x++) b.p(x, y, (Math.floor(x / 2) + y) % 2 ? WOOD : WOODL);     // 竹篾
    b.ell(7, 11.5, 6.4, 2.7, '#ecc48a').ell(7, 11.5, 5.2, 1.7, '#2c5a70');
    CATCH.slice(0, [0, 1, 3, 5][full]).forEach(([sp, ang, x, y], i) => {
      const f = S.fish(sp, ang, (frame + i) % 2);
      b.put(f, Math.round(x - f.width / 2), Math.round(y - f.height / 2));
    });
    for (let x = 1; x < 13; x++) b.p(x, x < 3 || x > 10 ? 12 : 13, '#ecc48a');           // 篓口的前沿挡住鱼肚子
    b.r(1, 16, 12, 1, WOODD);
    const top = out(b), all = Px.brush(top.width, top.height);
    all.put(top, 0, 0);
    all.r(1 + frame, 20, 5, 1, '#c8f0f0').r(9 - frame, 21, 4, 1, '#c8f0f0').r(2, 22, 3, 1, '#8fdad8');      // 水面的波纹，不描边
    return all.c;
  });
  // ---------- 货船和渡口 ----------
  /** 乌篷船：船头朝北，船尾站着船老大；south 是往回撑，人换到北头。cargo 是装了几箱货，step 是撑篙的两帧。 */
  O.boat = (cargo, step, south) => memo(`boat:${cargo}:${step}:${south ? 1 : 0}`, () => {
    const b = Px.brush(20, 48), mid = 10;
    const half = (y) => Math.round(y < 9 ? 3.4 + y * 0.5 : y > 38 ? 8 - (y - 38) * 0.5 : 8);           // 两头尖
    for (let y = 0; y < 48; y++) {
      const h = half(y);
      b.r(mid - h, y, h * 2, 1, WOOD).r(mid - h, y, 1, 1, WOODL).r(mid + h - 1, y, 1, 1, WOODD);
      if (h > 3) b.r(mid - h + 2, y, h * 2 - 4, 1, y % 4 === 0 ? '#5f3b24' : '#8a5a36');              // 舱底
    }
    b.r(mid - 3, 0, 6, 2, WOODL);
    const top = south ? 17 : 13, load = south ? 31 : 0;                                                 // 乌篷和货跟着让位
    const box = (x, y) => b.r(x, y, 6, 5, WOODL).r(x, y, 6, 1, '#ecc48a').r(x, y + 4, 6, 1, WOODD).r(x + 2, y + 1, 2, 3, WOOD);
    if (cargo > 0) box(7, load + 4);
    if (cargo > 1) box(4, load + 8);
    if (cargo > 2) box(10, load + 8);
    for (let y = top; y < top + 18; y++) for (let x = 2; x < 18; x++) {                                        // 乌篷：中间亮、两边暗
      const d = Math.abs(x - 9.5) / 8;
      b.p(x, y, (y - top) % 5 === 4 ? '#8d8494' : d > 0.8 ? '#2f2a36' : d > 0.45 ? '#453f4e' : (x + y) % 3 ? '#5b5364' : '#6a6274');
    }
    b.r(3, top - 1, 14, 1, '#8d8494').r(3, top + 18, 14, 1, '#2f2a36');
    if (south) b.line(18, step ? 0 : 3, 17, 30, '#c9b45a');                                             // 竹篙
    else b.line(18, step ? 14 : 17, 17, 46, '#c9b45a');
    b.put(S.char(S.BOATMAN)[south ? 'down' : 'right'][0], 2, south ? -4 : 22);
    return out(b);
  });
  /** 接他回来的船：不装货，船头挂一盏灯，他就站在灯下。empty 是人已经下船了。 */
  O.skiff = (empty, step) => memo(`skiff:${empty ? 1 : 0}:${step}:${empty ? '' : G.Zhou.on(G.state)}`, () => {
    const boat = O.boat(0, step), up = 14, b = Px.brush(boat.width + 4, boat.height + up);
    b.put(boat, 0, up);
    b.r(19, up - 6, 1, 22, '#7a4c2c').r(18, up - 6, 3, 1, '#7a4c2c').put(G.Extras.lamp(), 15, up - 5);
    if (!empty) b.put(S.char(S.him(G.state)).right[0], 2, 0);
    return b.c;
  });
  /** 渡口的牌子：木桩上钉一块画着船的板。 */
  function dockSign() {
    const b = Px.brush(14, 21);
    b.r(6, 9, 2, 12, WOODD).r(6, 9, 1, 12, WOOD);
    b.r(0, 0, 14, 10, WOODL).r(0, 0, 14, 1, '#ecc48a').r(0, 9, 14, 1, WOODD);
    b.ell(7, 5, 3.2, 2.4, '#453f4e').r(2, 5, 10, 2, '#7a4c2c').r(3, 7, 8, 1, '#7a4c2c').p(1, 4, '#7a4c2c').p(12, 4, '#7a4c2c').r(2, 8, 3, 1, '#4f9ed0').r(8, 8, 4, 1, '#4f9ed0');
    return out(b);
  }
  /** 上船的跳板，贴着地。 */
  function planks() {
    const b = Px.brush(20, 24), pk = PAL.plank;
    for (const y of [1, 13]) {
      b.r(0, y, 20, 9, pk[1]);
      for (let i = 0; i < 9; i += 3) b.r(0, y + i, 20, 1, pk[0]).r(0, y + i + 2, 20, 1, pk[2]);
      b.r(0, y + 9, 20, 1, pk[3]).p(3, y + 4, pk[3]).p(16, y + 4, pk[3]);
    }
    return out(b);
  }
  /** 告示牌：平常贴两张旧告示；鱼宴前后换成大红的，画着主角。 */
  O.board = (fish) => memo('board:' + fish, () => {
    const b = Px.brush(20, 26);
    b.r(2, 5, 2, 21, WOODD).r(16, 5, 2, 21, WOODD).r(2, 5, 1, 21, WOOD).r(16, 5, 1, 21, WOOD);
    b.r(1, 4, 18, 15, WOOD).r(1, 18, 18, 1, WOODD);
    b.r(0, 0, 20, 4, fish ? '#d8404a' : '#8a5a32').r(0, 0, 20, 1, fish ? '#f0707a' : '#b98952').r(0, 3, 20, 1, WOODD);
    if (fish) b.r(2, 5, 16, 13, '#f2c84a').r(3, 6, 14, 11, '#c8353f').put(G.Icons.get(fish), 2, 3);
    else {
      b.r(3, 6, 6, 9, '#f7e9c4').r(11, 6, 6, 7, '#f0d8a8');
      for (const [x, y] of [[4, 8], [4, 10], [4, 12], [12, 8], [12, 10]]) b.r(x, y, 4, 1, '#b9a58a');
      b.p(6, 6, '#c8553d').p(14, 6, '#c8553d');
    }
    return out(b);
  });

  function lanternPost(style) {
    const col = style === 'jade' ? '#58ceac' : style === 'red' ? '#fc6553' : '#ffe9a0';
    const b = Px.brush(10, 27);
    b.r(4, 9, 2, 18, WOODD).r(4, 9, 1, 18, WOOD).r(3, 25, 4, 2, WOODD);
    b.r(1, 0, 8, 2, WOODD).r(2, 2, 6, 6, col).r(2, 2, 1, 6, WOODD).r(7, 2, 1, 6, WOODD).r(4, 2, 2, 6, '#fff6c8').r(2, 8, 6, 1, WOODD);
    return out(b);
  }

  /** 小馆的围栏与墙。 */
  function wall(stage, side, tx) {
    if (side === 'back') {
      const b = Px.brush(16, 32);
      if (stage === 'B') {
        planksV(b, 0, 9, 16, 23, '#c89a62', '#a87a48', 4);
        b.r(0, 9, 16, 2, WOODD).r(0, 29, 16, 3, '#9a6a3c');
        roofAt(b, 0, 0, 16, 10, 0, '#d8604a', 'tile');
      } else {
        bricks(b, 0, 9, 16, 23, '#d9d0c0', '#a89c8e');
        b.r(0, 9, 16, 2, '#8a8078').r(0, 29, 16, 3, '#a89c8e');
        roofAt(b, 0, 0, 16, 10, 0, '#4f6f9a', 'tile');
      }
      if (tx % 3 === 1) windowAt(b, 4, 15, 8, 8);
      return b.c;
    }
    if (side === 'front') {
      const b = Px.brush(16, 14);
      if (stage === 'B') {
        b.r(0, 5, 16, 2, WOODL).r(0, 10, 16, 2, WOODL).r(0, 6, 16, 1, WOOD).r(0, 11, 16, 1, WOOD);
        for (let x = 1; x < 16; x += 5) b.r(x, 2, 3, 12, '#c89a62').r(x, 2, 1, 12, '#e0b67c').p(x + 1, 1, '#c89a62').r(x + 2, 3, 1, 11, '#a87a48');
      } else {
        bricks(b, 0, 4, 16, 10, '#cfc6ba', '#a89c8e');
        b.r(0, 2, 16, 3, '#ece4d6').r(0, 4, 16, 1, '#9a9088');
      }
      return b.c;
    }
    const b = Px.brush(16, 18);
    if (stage === 'B') {
      b.r(7, 0, 2, 18, WOODL).r(8, 0, 1, 18, WOOD);
      b.r(6, 2, 4, 8, '#c89a62').r(6, 2, 1, 8, '#e0b67c').r(9, 2, 1, 8, '#a87a48').r(6, 1, 4, 1, '#e0b67c');
    } else {
      bricks(b, 5, 0, 6, 18, '#cfc6ba', '#a89c8e');
      b.r(5, 0, 1, 18, '#ece4d6').r(10, 0, 1, 18, '#9a9088');
    }
    return b.c;
  }
  O.wall = (stage, side, tx) => memo(`wall:${stage}:${side}:${side === 'back' ? tx % 3 : 0}`, () => out(wall(stage, side, tx)));

  // ---------- 房屋 ----------
  // 老板娘的小屋：一级一级加宽、添窗，三级起二层，开一扇看海的大窗。占的地方不变，门一直在正中。
  const COTTAGE = [null,
    { W: 42, wallH: 17, roofH: 22, chimney: 31, wins: [[5, 5, 7, 6], [30, 5, 7, 6]] },
    { W: 54, wallH: 20, roofH: 24, chimney: 42, wins: [[4, 6, 6, 7], [13, 6, 6, 7], [35, 6, 6, 7], [44, 6, 6, 7]] },
    { W: 62, wallH: 33, roofH: 24, floors: 2, chimney: 9, wins: [[5, 5, 7, 7], [17, 5, 7, 7], [6, 21, 8, 7], [48, 21, 8, 7]] },
  ];
  /** busy：正在扩建，外头搭着竹架子。 */
  function cottage(lv, busy) {
    const q = COTTAGE[lv] || COTTAGE[1], at = (q.W >> 1) - 4, foot = q.wallH;
    const c = house(Object.assign({
      wall: PAL.plaster, timber: true, roof: '#e8873a', roofStyle: 'tile', door: { x: at, w: 8, h: 12, col: '#a8553a' },
      extra: (b, ox, wy) => {
        b.r(ox + at - 1, wy + foot, 10, 1, '#d8604a');
        if (lv > 1) for (const [x, y, w, h] of q.wins) if (y > q.wallH - 15) b.r(ox + x - 1, wy + y + h + 1, w + 2, 2, '#8a5630').p(ox + x, wy + y + h, '#e2634a').p(ox + x + 3, wy + y + h, '#ffd24a').p(ox + x + w - 2, wy + y + h, '#f29aa6').p(ox + x + 1, wy + y + h, '#5fae4a').p(ox + x + 4, wy + y + h, '#5fae4a');      // 窗台上一排花
        if (lv > 1) {                                                           // 门头一片小檐，两边挂灯笼
          b.r(ox + at - 4, wy + foot - 16, 16, 2, '#e8873a').r(ox + at - 4, wy + foot - 16, 16, 1, '#f8b070').r(ox + at - 5, wy + foot - 14, 18, 1, '#a8562a');
          for (const x of [at - 5, at + 11]) b.r(ox + x, wy + foot - 13, 2, 1, '#f2c84a').r(ox + x, wy + foot - 12, 2, 4, '#e2483a').p(ox + x, wy + foot - 11, '#ff9a7a').p(ox + x, wy + foot - 8, '#f2c84a');
        }
        if (lv > 2) {                                                           // 看海的落地窗，带一道栏杆
          b.r(ox + 29, wy + 3, 28, 12, WOODD).r(ox + 30, wy + 4, 26, 10, '#7cc7ee').r(ox + 30, wy + 9, 26, 5, '#3f9cc4').r(ox + 30, wy + 9, 26, 1, '#cfeff6').r(ox + 38, wy + 4, 1, 10, WOODD).r(ox + 47, wy + 4, 1, 10, WOODD);
          b.r(ox + 33, wy + 6, 3, 1, '#ffffff').r(ox + 42, wy + 11, 3, 1, '#8fe0df').r(ox + 51, wy + 12, 3, 1, '#8fe0df').r(ox + 28, wy + 13, 30, 1, WOODL).r(ox + 28, wy + 14, 30, 1, WOODD);
        }
      },
    }, q));
    if (!busy) return c;
    const b = Px.brush(c.width + 2, c.height - 1), w = b.w, h = b.h, y1 = h - q.wallH - 3, y0 = y1 - (q.roofH >> 1);
    for (const x of [0, Math.round(w * 0.26), Math.round(w * 0.72), w - 3]) b.r(x, y0 - 4, 3, h - y0 + 4, WOOD).r(x, y0 - 4, 1, h - y0 + 4, WOODL).r(x + 2, y0 - 4, 1, h - y0 + 4, WOODD);
    for (const y of [y0, y1]) b.r(0, y, w, 3, WOODL).r(0, y, w, 1, '#ecc48a').r(0, y + 2, w, 1, WOODD);
    b.r(Math.round(w * 0.4), y0 - 4, 8, 4, '#c8553d').r(Math.round(w * 0.4), y0 - 4, 8, 1, '#e88a6a').r(Math.round(w * 0.8), y1 - 3, 8, 3, WOODL).r(Math.round(w * 0.8), y1 - 3, 8, 1, '#ecc48a');      // 架子上搁着瓦和木板
    b.line(4, h - 2, Math.round(w * 0.24), y1 + 3, WOOD).line(5, h - 2, Math.round(w * 0.24) + 1, y1 + 3, WOODL);
    const all = Px.brush(w + 2, c.height + 1);
    return all.put(c, 2, 1).put(out(b), 0, 0).c;
  }
  /** 小屋在 lv 级的样子。四级起接出来的厢房、院子画在晚到的 art/furnyard.js（O.annex），没下到先画三级的。 */
  const abode = (lv, busy, look) => (lv > 3 && O.annex ? O.annex(cottage(3, busy), lv, look) : cottage(Math.min(3, lv), busy));
  // 六间民居各有各的屋顶。村东头的两间连墙也不一样：一间石头墙，爬着藤、檐下挂着辣椒玉米；一间木板楼，凉台上晒着花被子
  const vine = (b, x, y, w, h) => { for (let i = 0; i < w * h * 0.75; i++) { const u = G.hash2(i, w), v = G.hash2(h, i); if (u * 1.1 < 1 - v * 0.55) b.r(x + Math.floor(u * w), y + h - 1 - Math.floor(v * h), 2, 1, ['#4c8c3a', '#6cb24a', '#3c7432'][i % 3]); } };
  const HOMES = {
    house1: { roof: '#d8604a' }, house2: { roof: '#5a86c8' }, house3: { roof: '#6fa85a' }, house4: { roof: '#a878c8' },
    house5: { roof: '#3a9a96', wall: '#b9b3aa', style: 'stone', door: '#2f7472', dress(b, ox, wy, lv, q) {
      vine(b, ox, wy + q.wallH - [0, 7, 11, 19, 21][lv], lv > 2 ? 5 : 4, [0, 7, 11, 19, 21][lv]);
      const hang = lv === 1 ? [[20, 2]] : [[q.at - 3, 3], [q.at + 10, 3]];
      for (const [x, n] of hang) for (let i = 0; i < n; i++) b.r(ox + x + i * 2 - (n > 2 ? 2 : 0), wy + q.eave, 1, 1, WOODL).r(ox + x + i * 2 - (n > 2 ? 2 : 0), wy + q.eave + 1, 1, 5 - (i & 1), i & 1 ? '#f2c84a' : '#e2483a');
    } },
    house6: { roof: '#dfa436', wall: '#b98450', style: 'plank', door: '#b84a38', dress(b, ox, wy, lv, q) {
      const mid = ox + (q.W >> 1) + (lv === 2 ? 12 : 0);
      if (lv > 1) b.r(mid - 5, 4, 1, 2, WOODD).r(mid - 8, 1, 6, 3, '#e8edf2').r(mid - 8, 3, 6, 1, '#a9bccb').p(mid - 9, 2, '#e8edf2').p(mid - 7, 1, '#33475a').p(mid - 2, 2, '#a9bccb').r(mid - 1, 0, 1, 2, '#e8edf2').r(mid - 1, 3, 1, 2, '#a9bccb');      // 屋脊上一条报风的鱼
      if (lv < 3) return;
      const y = wy + 9;                                                         // 二楼的凉台：一道栏杆，晒着一床花被子
      b.r(ox + 1, y, q.W - 2, 1, WOODL).r(ox + 1, y + 5, q.W - 2, 2, WOODD);
      for (let x = ox + 2; x < ox + q.W - 2; x += 4) b.r(x, y + 1, 1, 4, WOODL);
      b.r(ox + 24, y - 1, 12, 7, '#d8505a').r(ox + 24, y - 1, 12, 1, '#f29aa6');
      for (let i = 0; i < 12; i++) b.p(ox + 24 + (i % 6) * 2 + (i > 5 ? 1 : 0), y + 1 + (i > 5 ? 3 : 0), '#ffe9d0');
    } },
  };
  /** 一间民居：草棚、瓦房、两层楼，四级再加一层阁楼，屋顶上开一扇老虎窗。 */
  function homeFor(id, lv) {
    const h = HOMES[id] || HOMES.house1, wall = h.wall || PAL.plaster, dress = (q) => (b, ox, wy) => { if (q.extra) q.extra(b, ox, wy); if (h.dress) h.dress(b, ox, wy, lv, q); };
    const build = (q) => house(Object.assign({ wall, wallStyle: h.style, timber: !h.style, roof: h.roof, roofStyle: 'tile', eave: 2, at: q.door.x }, q, { extra: dress(Object.assign({ eave: 2, at: q.door.x }, q)) }));
    if (lv === 1) {
      return build({
        W: 32, wallH: 13, roofH: 16, inset: 6, wall: h.wall || '#c89a62', wallStyle: h.style || 'log', timber: false, roof: PAL.thatch, roofStyle: 'thatch',
        door: { x: 12, w: 7, h: 10, col: h.door || '#8a5630' }, wins: [[23, 4, 5, 5]],
        extra: (b, ox, wy) => { b.r(ox + 2, wy - 3, 6, 2, h.roof).r(ox + 24, wy - 3, 6, 2, h.roof); },
      });
    }
    if (lv === 2) return build({ W: 40, wallH: 16, roofH: 21, chimney: 8, door: { x: 16, w: 8, h: 12, col: h.door || '#8a5630' }, wins: [[5, 5, 6, 6], [29, 5, 6, 6]] });
    const box = (b, ox, wy) => { for (const x of [4, 32]) { b.r(ox + x, wy + 23, 8, 2, WOOD); b.p(ox + x + 1, wy + 22, '#f29aa6').p(ox + x + 3, wy + 22, '#ffd65a').p(ox + x + 5, wy + 22, '#f29aa6'); } };
    const two = { W: 44, wallH: 25, roofH: 21, floors: 2, roof: dim(h.roof, 0.12), chimney: 33, eave: 13, door: { x: 18, w: 8, h: 11, col: h.door || '#7a4c2c' }, wins: [[5, 3, 6, 5], [19, 3, 6, 5], [33, 3, 6, 5], [5, 16, 6, 5], [33, 16, 6, 5]], extra: box };
    if (lv === 3) return build(two);
    return build(Object.assign(two, {
      roofH: 30, inset: 7, chimney: 36,
      extra(b, ox, wy) {
        box(b, ox, wy);
        const x = ox + 14, y = wy - 24, roof = dim(h.roof, 0.12), edge = dim(h.roof, 0.6);
        b.r(x + 1, y + 7, 14, 13, edge).r(x + 2, y + 7, 12, 12, wall).r(x + 2, y + 18, 12, 1, dim(wall, 0.32));                                          // 老虎窗：一个小山头，两边铺瓦，底下一扇窗
        for (let i = 0; i < 9; i++) b.r(x + 6 - i, y + i, 4 + i * 2, 1, edge).r(x + 7 - i, y + i, 2 + i * 2, 1, wall).r(x + 7 - i, y + i, Math.min(3, 1 + i), 1, lit(roof, 0.38)).r(x + 8 + i - Math.min(2, i), y + i, Math.min(3, 1 + i), 1, roof);
        windowAt(b, x + 5, y + 10, 6, 6);
        b.r(ox + 5, wy - 30, 2, 2, lit(roof, 0.4)).r(ox + 37, wy - 30, 2, 2, lit(roof, 0.4));
        for (const at of [13, 29]) b.r(ox + at, wy + 14, 2, 1, '#f2c84a').r(ox + at, wy + 15, 2, 4, '#e2483a').p(ox + at, wy + 16, '#ff9a7a');            // 门口一对小灯笼
      },
    }));
  }
  function workshop(lv) {
    const roof = lv === 1 ? PAL.thatch : lv === 4 ? '#4f8fb8' : '#a8703f';
    return house({
      W: 40, wallH: 18, roofH: 15, inset: 3, wall: '#b98952', wallStyle: 'plank', roof, roofStyle: lv === 1 ? 'thatch' : 'tile',
      extra: (b, ox, wy) => {
        b.r(ox + 3, wy + 3, 34, 15, '#3f2c34');                              // 敞开的棚子里面
        b.r(ox + 3, wy + 3, 34, 1, '#2a1c24');
        const n = Math.min(5, lv + 1);
        const shaft = lv === 1 ? '#c9c06a' : WOODL;
        const tip = lv === 1 ? '#e8e2a0' : lv >= 4 ? '#bfe6f6' : '#d8dce4';
        for (let i = 0; i < n; i++) {
          const x = ox + 6 + i * 4;
          b.r(x, wy + 6, 1, 11, shaft).r(x, wy + 4, 1, 2, tip);
          if (lv >= 3) b.p(x - 1, wy + 5, tip).p(x + 1, wy + 5, tip);
        }
        b.r(ox + 5, wy + 9, n * 4, 1, WOODD);
        b.r(ox + 26, wy + 11, 10, 2, WOODL).r(ox + 27, wy + 13, 1, 5, WOODD).r(ox + 34, wy + 13, 1, 5, WOODD);     // 工作台
        b.r(ox + 28, wy + 8, 5, 2, PAL.iron).r(ox + 30, wy + 9, 1, 3, WOOD);
        if (lv >= 3) b.r(ox + 22, wy + 13, 3, 5, PAL.iron).r(ox + 21, wy + 12, 5, 1, '#9a98a8');
        b.r(ox, wy, 3, 18, WOODD).r(ox + 37, wy, 3, 18, WOODD);
      },
    });
  }
  function storage(lv) {
    if (lv === 1) {
      return house({
        W: 34, wallH: 14, roofH: 15, inset: 4, wall: '#b98952', wallStyle: 'plank', roof: '#8a5a32', roofStyle: 'tile',
        extra: (b, ox, wy) => {
          b.r(ox + 10, wy + 3, 14, 11, '#7a4c2c').r(ox + 16, wy + 3, 1, 11, WOODD).line(ox + 10, wy + 3, ox + 15, wy + 13, WOODD).line(ox + 23, wy + 3, ox + 17, wy + 13, WOODD);
          b.r(ox + 27, wy + 8, 6, 6, '#d7a468').r(ox + 27, wy + 10, 6, 1, WOODD).r(ox + 29, wy + 8, 1, 6, WOODD);
        },
      });
    }
    if (lv === 2) {
      return house({
        W: 42, wallH: 18, roofH: 20, wall: '#c8553d', wallStyle: 'plank', roof: '#6b5a48', roofStyle: 'tile',
        extra: (b, ox, wy) => {
          b.r(ox + 13, wy + 4, 16, 14, '#fff8e8').r(ox + 14, wy + 5, 14, 13, '#a8453a').r(ox + 20, wy + 5, 2, 13, '#fff8e8');
          b.line(ox + 14, wy + 5, ox + 19, wy + 17, '#fff8e8').line(ox + 27, wy + 5, ox + 22, wy + 17, '#fff8e8');
          b.r(ox, wy, 2, 18, '#fff8e8').r(ox + 40, wy, 2, 18, '#fff8e8');
          b.r(ox + 33, wy + 10, 7, 8, '#d7a468').r(ox + 33, wy + 13, 7, 1, WOODD);
        },
      });
    }
    // 四级起加高一层，换青瓦、描金；五级粉墙黛瓦，开气窗、檐下晒鱼、挂灯笼、门口码着冰；六级是冰窖：冰蓝的瓦，檐下结着冰凌，两边冰码得老高
    const big = lv > 3, top = lv > 4, ice = lv > 5, up = big ? 9 : 0;
    return house({
      W: 46, wallH: 20 + up, roofH: 22, wall: ice ? '#d3e4ee' : top ? '#efe6d4' : '#cfc6ba', wallStyle: 'stone', roof: ice ? '#6fb3d8' : top ? '#4a5a78' : big ? '#3f8f86' : '#4f8fb8', roofStyle: 'tile', floors: big ? 2 : 1, timber: big,
      extra: (b, ox, wy) => {
        if (top) {
          const tile = ice ? '#b9e2f4' : '#6d7f9f';
          for (const x of [5, 33]) {                                          // 屋顶上两扇气窗
            b.r(ox + x, wy - 11, 8, 8, WOODD).r(ox + x + 1, wy - 10, 6, 6, '#ffe9a8').r(ox + x + 1, wy - 8, 6, 1, WOODD).r(ox + x + 1, wy - 6, 6, 1, WOODD);
            b.r(ox + x - 1, wy - 12, 10, 2, tile).r(ox + x + 1, wy - 14, 6, 2, tile).r(ox + x + 3, wy - 15, 2, 1, '#f2c84a');
          }
          b.r(ox - 1, wy - 23, 4, 3, '#f2c84a').r(ox + 43, wy - 23, 4, 3, '#f2c84a');      // 屋脊两头描金
          if (!ice) {
            b.r(ox + 2, wy + 13, 42, 1, WOODD);                                // 檐下一溜晒着的鱼
            for (let i = 0; i < 7; i++) { const x = ox + 4 + i * 6; if (x > ox + 11 && x < ox + 33) continue; b.r(x, wy + 14, 2, 5, '#d9b98a').r(x, wy + 15, 1, 3, '#f0d9ae').r(x, wy + 19, 2, 1, '#a8794a'); }
          }
          for (const x of [10, 33]) b.r(ox + x, wy + 13, 3, 1, '#f2c84a').r(ox + x - 1, wy + 14, 5, 5, '#d8402f').r(ox + x, wy + 15, 1, 3, '#ff8a6a').r(ox + x, wy + 19, 3, 1, '#f2c84a');
        }
        if (big) {
          b.r(ox + 13, wy + 2, 20, 8, WOODD).r(ox + 14, wy + 3, 18, 6, '#f2c84a').put(S.fish('crucian', 0, 0), ox + 16, wy + 1);      // 鱼行的匾
          for (const x of [4, 37]) b.r(ox + x, wy + 3, 5, 5, '#3f6f8f').r(ox + x + 1, wy + 4, 3, 3, '#bfe6f6');
          b.r(ox, wy - 1, 46, 1, '#f2c84a');
        }
        if (ice) for (let i = 0; i < 23; i++) { const n = [5, 2, 3, 6, 2, 4, 1, 3][i % 8]; b.r(ox + i * 2, wy, 2, Math.min(n, 2), '#ffffff').r(ox + i * 2, wy + 2, 1, Math.max(0, n - 2), '#e2f6ff'); }      // 檐下的冰凌
        wy += up;
        b.r(ox + 15, wy + 5, 16, 15, '#3f6f8f').r(ox + 16, wy + 6, 14, 14, '#bfe6f6').r(ox + 22, wy + 6, 2, 14, '#3f6f8f');
        b.p(ox + 19, wy + 11, '#fff').p(ox + 18, wy + 12, '#fff').p(ox + 20, wy + 12, '#fff').p(ox + 19, wy + 13, '#fff').p(ox + 26, wy + 12, '#fff').p(ox + 27, wy + 11, '#fff').p(ox + 27, wy + 13, '#fff');
        if (!top) b.r(ox + 4, wy + 6, 6, 5, '#3f6f8f').r(ox + 5, wy + 7, 4, 3, '#bfe6f6').r(ox + 36, wy + 6, 6, 5, '#3f6f8f').r(ox + 37, wy + 7, 4, 3, '#bfe6f6');
        if (ice) {                                                             // 一块一块的大冰，当中冻着鱼；门底下漫出冷气
          const cube = (x, y, w, h) => b.r(x, y, w, h, '#8fd0ec').r(x, y, w, 1, '#ffffff').r(x, y, 1, h, '#e2f6ff').r(x + w - 1, y, 1, h, '#5fa8cc').r(x + 2, y + 2, 2, 1, '#ffffff');
          cube(ox, wy + 13, 7, 7); cube(ox + 7, wy + 13, 7, 7); cube(ox + 2, wy + 7, 8, 6);
          cube(ox + 32, wy + 13, 7, 7); cube(ox + 39, wy + 13, 7, 7); cube(ox + 36, wy + 7, 8, 6);
          b.put(S.fish('crucian', 0, 0), ox, wy + 5).put(S.fish('crucian', 0, 0), ox + 34, wy + 5);
          for (const [x, y, w] of [[14, 19, 18], [16, 18, 5], [25, 18, 4], [19, 17, 2]]) b.r(ox + x, wy + y, w, 1, '#ffffff');
        } else if (top) {                                                      // 门口码着冰，压着两条鱼
          b.r(ox + 1, wy + 13, 11, 7, '#6b4426').r(ox + 2, wy + 12, 9, 4, '#e8f8ff').r(ox + 3, wy + 11, 4, 2, '#ffffff').r(ox + 2, wy + 16, 9, 3, '#b98952').put(S.fish('crucian', 0, 0), ox + 2, wy + 9);
          b.r(ox + 35, wy + 13, 10, 7, '#6b4426').r(ox + 36, wy + 12, 8, 4, '#e8f8ff').r(ox + 39, wy + 11, 4, 2, '#ffffff').r(ox + 36, wy + 16, 8, 3, '#b98952');
        }
      },
    });
  }
  // 门牌上的字：一、二、三，每一笔是 [x, y, 长]
  const NUMERAL = { storage: [[1, 4, 9]], storage2: [[3, 1, 5], [1, 6, 9]], storage3: [[2, 0, 7], [3, 4, 5], [1, 7, 9]] };
  /** 仓库连屋脊上那块门牌：三座一个样子，只差牌子上的字。 */
  const store = (id, lv) => memo(`${id}:${lv}`, () => {
    const c = storage(lv), b = Px.brush(c.width, c.height + 3), x = (c.width >> 1) - 7, y = 0;
    b.put(c, 0, 3);
    b.r(x, y, 15, 13, PAL.line).r(x + 1, y + 1, 13, 11, '#a8553a').r(x + 2, y + 2, 11, 9, '#fff3d6').r(x + 1, y + 1, 13, 1, '#d8804a');
    for (const [dx, dy, n] of NUMERAL[id]) b.r(x + 2 + dx, y + 2 + dy, n, id === 'storage3' ? 1 : 2, '#7a2f22').r(x + 2 + dx, y + 3 + dy, n, 1, '#a8453a');
    return b.c;
  });

  // ---------- 工棚 ----------
  /** 一垛原木，断面朝外：最底下 n 根，往上一层少一根。(x, y) 是左下角。 */
  function logs(b, x, y, n) {
    for (let row = 0; row < n; row++) for (let i = 0; i < n - row; i++) {
      const lx = x + Math.round(row * 3.5) + i * 7, ly = y - 7 - row * 6;
      b.r(lx + 2, ly, 3, 7, '#6b4426').r(lx + 1, ly + 1, 5, 5, '#6b4426').r(lx, ly + 2, 7, 3, '#6b4426');
      b.r(lx + 2, ly + 1, 3, 5, '#e6bf86').r(lx + 1, ly + 2, 5, 3, '#e6bf86').r(lx + 2, ly + 2, 3, 3, '#c99556').p(lx + 3, ly + 3, '#8a5a32').p(lx + 2, ly + 1, '#f4d8a8');
    }
  }
  /** 敞着前脸的木匠棚：墙上挂家伙，门前架着锯到一半的板子，旁边码着料。三级起屋后立一架吊杆。 */
  function yard(lv) {
    const H = lv > 2 ? 58 : 46, b = Px.brush(48, H), y = H - 46, roof = ['', PAL.thatch, '#a8703f', '#5a7f96'][lv];
    if (lv > 2) b.r(37, 0, 3, 24, WOOD).r(37, 0, 1, 24, WOODL).line(8, 5, 38, 1, WOODD).line(8, 6, 38, 2, WOOD).line(26, 4, 37, 14, WOODD).r(36, 0, 5, 2, PAL.iron);
    planksV(b, 5, y + 16, 38, 20, '#a87f4e', '#86623a', 4);
    b.r(5, y + 16, 38, 3, '#5a4030').r(5, y + 34, 38, 2, '#7a5834');
    b.r(9, y + 21, 2, 4, WOODL).r(11, y + 21, 9, 2, '#d8dce4').r(11, y + 23, 7, 1, '#9a98a8').r(11, y + 24, 1, 1, '#9a98a8').r(14, y + 24, 1, 1, '#9a98a8').r(17, y + 24, 1, 1, '#9a98a8');      // 锯
    b.r(24, y + 20, 7, 3, PAL.iron).r(24, y + 20, 7, 1, '#9a98a8').r(27, y + 23, 2, 7, WOODL);                                                   // 锤
    b.r(35, y + 20, 1, 8, '#d8dce4').r(35, y + 27, 6, 1, '#d8dce4');                                                                              // 角尺
    for (const x of [3, 42]) b.r(x, y + 14, 3, 31, WOOD).r(x, y + 14, 1, 31, WOODL).r(x + 2, y + 14, 1, 31, WOODD);
    roofAt(b, 0, y, 48, 17, 5, roof, lv === 1 ? 'thatch' : 'tile');
    if (lv > 1) b.r(17, y + 2, 14, 12, PAL.line).r(18, y + 3, 12, 10, '#f0dcb4').r(18, y + 3, 12, 1, '#fff3d6').r(20, y + 5, 7, 3, PAL.iron).r(23, y + 8, 2, 4, WOOD);      // 锤子招牌
    if (lv > 2) b.r(9, y - 6, 1, 26, '#e6cf9a').r(4, y + 20, 11, 3, WOODL).r(4, y + 22, 11, 1, WOODD).p(8, y + 19, PAL.iron).p(10, y + 19, PAL.iron);      // 吊着的横梁
    // 门前：锯木架、码好的料
    for (const x of [8, 19]) b.line(x, H - 8, x - 2, H - 1, WOODD).line(x + 1, H - 8, x + 3, H - 1, WOODD);
    b.r(5, H - 10, 19, 3, '#ecc48a').r(5, H - 8, 19, 1, WOOD).r(15, H - 13, 1, 5, PAL.iron).r(14, H - 14, 3, 2, WOOD);
    logs(b, lv > 1 ? 27 : 31, H, lv > 1 ? 3 : 2);
    return out(b);
  }
  /** 三级往上的画在 art/farmyard.js（晚到），没到先画二级的。 */
  function garden(lv, ripe) {
    if (lv > 2) return O.lush ? O.lush(lv, ripe) : garden(2, ripe);
    const b = Px.brush(80, 46);
    const rail = '#e0b67c';
    b.r(3, 5, 74, 38, '#8a5a3c');
    for (let y = 9; y < 42; y += 6) b.r(4, y, 72, 1, '#6b422c').r(4, y + 1, 72, 1, '#a06a48');
    const rows = lv + 1, cols = 6 + lv * 2;
    for (let r = 0; r < rows; r++) {
      const y = 11 + Math.round(r * (28 / Math.max(1, rows - 1 || 1)) * (rows > 1 ? 1 : 0)) + (rows === 1 ? 12 : 0);
      for (let c = 0; c < cols; c++) {
        const x = 9 + Math.round(c * (62 / (cols - 1)));
        if (ripe) b.ell(x, y, 2.6, 2.2, '#5fae4a').ell(x - 0.5, y - 0.6, 1.6, 1.2, '#9bd25f').p(x, y + 2, '#f6f1d8');
        else b.p(x, y, '#6fbf55').p(x - 1, y - 1, '#6fbf55').p(x + 1, y - 1, '#6fbf55');
      }
    }
    for (let x = 1; x < 80; x += 7) { b.r(x, 0, 2, 7, rail).r(x, 39, 2, 7, rail).p(x + 1, 0, WOOD).p(x + 1, 39, WOOD); }
    b.r(0, 2, 80, 1, rail).r(0, 4, 80, 1, WOOD).r(0, 41, 80, 1, rail).r(0, 43, 80, 1, WOOD);
    for (let y = 6; y < 40; y += 8) { b.r(0, y, 2, 6, rail).r(78, y, 2, 6, rail); }
    b.r(0, 3, 1, 40, WOOD).r(79, 3, 1, 40, WOOD);
    return out(b);
  }
  function pierPost(lv) {
    if (lv >= 3) {                                                         // 灯塔
      const b = Px.brush(12, 30);
      b.r(2, 8, 8, 21, '#fff8e8').r(2, 13, 8, 4, '#d8604a').r(2, 22, 8, 4, '#d8604a').r(8, 8, 2, 21, '#d6cfc4').r(8, 13, 2, 4, '#b0453c').r(8, 22, 2, 4, '#b0453c');
      b.r(1, 6, 10, 2, PAL.iron).r(3, 2, 6, 4, '#ffe9a0').r(5, 2, 2, 4, '#fff6c8').r(2, 0, 8, 2, '#d8604a').r(0, 28, 12, 2, '#9a9088');
      return out(b);
    }
    const b = Px.brush(12, 18);
    if (lv === 0) {
      b.r(5, 7, 2, 11, WOODD).r(5, 7, 1, 11, WOOD);
      b.r(0, 1, 12, 7, WOODL).r(0, 1, 12, 1, '#ecc48a').r(0, 7, 12, 1, WOODD);
      b.p(2, 4, '#4f8fb8').p(3, 3, '#4f8fb8').p(4, 4, '#4f8fb8').p(5, 5, '#4f8fb8').p(6, 4, '#4f8fb8').p(7, 3, '#4f8fb8').p(8, 4, '#4f8fb8').p(9, 5, '#4f8fb8');
    } else {
      b.r(4, 5, 4, 13, WOOD).r(4, 5, 1, 13, lit(WOOD, 0.3)).r(7, 5, 1, 13, WOODD).r(3, 4, 6, 2, WOODL);
      b.r(3, 9, 6, 1, '#f0d8a8').r(3, 11, 6, 1, '#f0d8a8');
      if (lv >= 2) b.r(8, 1, 3, 4, '#ffe9a0').r(8, 0, 3, 1, WOODD).r(8, 5, 3, 1, WOODD);
    }
    return out(b);
  }
  /** 空地：四角木桩、拉绳、中间一块牌子。 */
  function lot(w, h) {
    const b = Px.brush(w, h);
    const rope = '#e6cf9a';
    for (let x = 4; x < w - 3; x += 3) { b.p(x, 4, rope); b.p(x, h - 4, rope); }
    for (let y = 5; y < h - 4; y += 3) { b.p(3, y, rope); b.p(w - 4, y, rope); }
    for (const [x, y] of [[1, 0], [w - 5, 0], [1, h - 8], [w - 5, h - 8]]) b.r(x, y, 4, 8, WOOD).r(x, y, 1, 8, WOODL).r(x + 3, y, 1, 8, WOODD).r(x, y, 4, 1, '#ecc48a');
    const cx = Math.round(w / 2), cy = Math.round(h / 2);
    b.r(cx - 1, cy, 2, 10, WOODD).r(cx - 8, cy - 9, 16, 11, WOODL).r(cx - 8, cy - 9, 16, 1, '#ecc48a').r(cx - 8, cy + 1, 16, 1, WOODD);
    b.line(cx - 4, cy - 1, cx + 1, cy - 6, WOODD).r(cx, cy - 8, 5, 3, PAL.iron);            // 锤子
    // 踩实的土垫在最下面（不描边）
    const top = out(b);
    const all = Px.brush(top.width, top.height);
    all.ell(top.width / 2, top.height / 2 + 2, w / 2 - 4, h / 2 - 6, 'rgba(150,104,60,0.4)');
    all.put(top, 0, 0);
    return all.c;
  }
  /** 脚手架。 */
  function scaffold(w, h) {
    const b = Px.brush(w, h);
    bricks(b, 4, h - 12, w - 8, 12, '#d9c7a8', '#b09a78');
    for (const x of [2, Math.round(w / 2) - 1, w - 5]) b.r(x, 2, 3, h - 2, WOOD).r(x, 2, 1, h - 2, WOODL);
    for (const y of [5, Math.round(h * 0.45), h - 14]) b.r(0, y, w, 3, WOODL).r(0, y + 2, w, 1, WOOD);
    b.line(4, Math.round(h * 0.45), Math.round(w / 2) - 2, 8, WOOD).line(Math.round(w / 2) + 2, Math.round(h * 0.45), w - 6, 8, WOOD);
    b.r(6, Math.round(h * 0.45) - 3, 12, 3, '#ecc48a').r(w - 20, Math.round(h * 0.45) - 5, 6, 5, '#c8553d');
    return out(b);
  }
  function stall() {
    const b = Px.brush(34, 36);
    b.r(2, 10, 2, 22, WOODD).r(30, 10, 2, 22, WOODD);
    b.put(S.char(S.MERCHANT).down[0], 9, 5);
    b.r(0, 23, 34, 3, WOODL).r(0, 23, 34, 1, '#ecc48a').r(0, 26, 34, 9, WOOD);
    for (let x = 6; x < 34; x += 7) b.r(x, 27, 1, 8, WOODD);
    b.ell(6, 21.5, 4, 2.2, '#8a5a32').ell(6, 20.5, 3, 1.8, '#6fbf55').p(5, 19, '#9bd25f').p(7, 20, '#9bd25f');
    b.ell(27, 21.5, 4, 2.2, '#8a5a32').ell(27, 20.5, 3, 1.8, '#e2483a').p(26, 20, '#ff8a7a');
    b.r(19, 18, 5, 5, '#f4ead2').r(19, 18, 5, 1, '#d6cfc4').p(21, 20, '#b98952');
    for (let x = 0; x < 34; x++) {
      const red = Math.floor(x / 4) % 2 === 0;
      b.r(x, 0, 1, 9, red ? '#d8604a' : '#fff8e8').p(x, 0, red ? '#f08a6a' : '#ffffff');
      b.r(x, 9, 1, (x % 4 === 0 || x % 4 === 3) ? 1 : 2, red ? '#b0453c' : '#d6cfc4');
    }
    return out(b);
  }

  /** 别的美术文件也用得着的手法。 */
  O.kit = { bricks, planksV, planksH, windowAt, doorAt, roofAt, house, snowed, lot, scaffold, out };

  // ---------- 挑图与摆放 ----------
  const HIT_SHAKE = 0.18;
  const level = (n, cap) => (!n ? 0 : n >= cap ? 3 : n * 2 >= cap ? 2 : 1);
  const trapFull = (s) => level(G.Trap.count(s), G.Trap.cap(s));
  const LIFT = [4, 4, 4, 4, 3, 2, 1, 0, 0, 0, 0, 1, 2, 3];       // 罾网一沉一起，每格半秒
  /** 自己会动的机器：转着的水车、一起一落的网。 */
  function machine(o, env) {
    const full = level(G.Auto.count(env.state, o.id), G.Auto.cap(env.state, o.id));
    if (o.id === 'lumber') return G.East.mill(o.level, Math.floor(env.time * 6) % 6, full);
    if (o.id === 'quarry') return G.East.rig(o.level, Math.floor(env.time * 2) % 6, full);
    if (o.id === 'wheel') return G.Machines.wheel(o.level, Math.floor(env.time * 5) % 4, full);
    return G.Machines.net(o.level, LIFT[Math.floor(env.time * 2) % LIFT.length], full);
  }
  /**
   * 返回 { c 画布, x, y 左上角（逻辑像素）, sort 排序用的 y, flat 是否贴地 }。
   * env: { state, time, frame（0/1 闪动帧）, busy（灶台上正在做的份数）}
   */
  /** 船上装了几箱货。 */
  O.cargo = (st) => st.daily.boat.list.filter((q) => q.done).length;
  /** 别处添的东西怎么画：种类 -> fn(o, env) 返回画布，见 view/farm.js。 */
  O.more = {};
  // 露天的东西，下雪天头上都顶着雪；店里的、水里的、会动的不顶
  const OUTSIDE = new Set(['tree', 'rock', 'cottage', 'stall', 'fair', 'plot', 'dock', 'board', 'lantern', 'slide', 'cliff', 'mart', 'post', 'farm_rock', 'farm_stump', 'farm_sign', 'farm_coop', 'farm_mill']);      // 长凳上的雪见 art/lore.js：有人坐着就没有
  O.sprite = (o, env) => {
    const town = G.map?.town && G.TownArt.sprite(o, env);        // 在外镇，先看那儿自己登记的画法，名字跟村里的重了也不要紧
    if (town) return town;
    const st = env.state, look = env.look || '', white = look === 'snow' && (OUTSIDE.has(o.kind) || (o.kind === 'wall' && o.side === 'back'));
    let c = null, sortTop = false, flat = false, bob = 0;
    switch (o.kind) {
      case 'tree': c = o.depleted ? memo('stump', stump) : memo(`tree:${o.variant}:${look}`, () => tree(o.variant, look)); break;
      case 'rock': c = o.depleted ? memo('rubble', rubble) : memo('rock:' + o.variant, () => rock(o.variant)); break;
      case 'table': c = memo('table:' + o.stage, () => table(o.stage)); break;
      case 'chair': c = memo('chair:' + o.stage, () => chair(o.stage)); sortTop = true; break;
      case 'stove': c = O.stove(st.buildings.stove, env.busy || 0, env.frame); break;
      case 'prep': c = st.pot.got ? O.prepPot(st.pot.n > 0, Math.floor(env.time * 2.5) % 2) : memo('prep', prep); break;
      case 'counter': c = O.counter(Object.keys(st.dishes).filter((id) => st.dishes[id] > 0)); break;
      case 'sign': c = O.sign(st.open); break;
      case 'trap': {
        const full = trapFull(st), f = Math.floor(env.time * 1.6 + o.id * 0.4) % 2;
        c = o.id ? memo(`trapWest:${full}:${f}`, () => Px.flipX(O.trap(full, f))) : O.trap(full, f);      // 西岸的，木桩在左边
        break;
      }
      case 'boat': c = O.boat(O.cargo(st), 0); bob = Math.round(Math.sin(env.time * 1.7)); break;
      case 'skiff': c = O.skiff(o.empty, Math.floor(env.time * 0.8) % 2); bob = Math.round(Math.sin(env.time * 1.7)); break;
      case 'dock': c = memo('dockSign', dockSign); break;
      case 'sloop': return G.SeaArt.moored(o, env);
      case 'planks': c = memo('planks', planks); flat = true; break;
      case 'board': { const t = G.Feast.theme(st); c = O.board(t ? G.THEMES[t].fish[0] : ''); break; }
      case 'lantern': c = memo('lanternPost:' + st.lantern, () => lanternPost(st.lantern)); break;
      case 'wall': case 'fence': c = O.wall(o.stage, o.side, o.x); break;
      case 'stairs': c = G.House.stairs(o.stage); break;
      case 'cottage': { const lv = st.buildings.cottage || 1, busy = G.Building.sites(st).some((q) => q.id === 'cottage'); c = memo(`cottage:${lv}:${busy ? 1 : 0}:${lv > 3 && O.annex ? look : '-'}`, () => abode(lv, busy, look)); break; }
      case 'stall': c = memo('stall', stall); break;
      case 'fair': c = G.FestArt.stall(o.id, o.ready); break;
      case 'slide': c = G.East.slide(); break;
      case 'mart': c = G.BazaarArt.sprite(o, env); break;
      case 'post': c = G.BazaarArt.post(); break;
      case 'cliff': c = G.East.cliff(o.w); break;
      case 'bench': case 'wares': c = G.LoreArt.sprite(o, env); break;
      case 'plot': {
        const w = o.w * TILE, h = o.h * TILE;
        if (o.id === 'dock' && (o.building || o.level)) c = G.SeaArt.dock(o.level, Math.floor(env.time * 2) % 2, o.building);      // 船坞
        else if (o.building) c = o.id === 'pier' ? memo('pierPost:0', () => pierPost(0)) : memo(`scaffold:${w}:${h}`, () => scaffold(w - 2, h - 4));
        else if (o.id === 'pier') c = memo('pierPost:' + o.level, () => pierPost(o.level));
        else if (o.level === 0) { c = memo(`lot:${w}:${h}`, () => lot(w - 2, h - 2)); flat = true; }
        else if (G.Auto.IDS.includes(o.id)) c = machine(o, env);
        else if (o.id === 'garden') c = memo(`garden:${o.level}:${st.garden.ripe ? 1 : 0}:${O.lush ? 1 : 0}`, () => garden(o.level, st.garden.ripe));
        else if (o.id === 'trawler') { if (!O.more.trawler) return null; c = O.more.trawler(o, env); }      // 渔船卸货的场子，画晚到
        else if (o.id === 'workshop') c = memo('workshop:' + o.level, () => workshop(o.level));
        else if (G.STORE_IDS.includes(o.id)) c = store(o.id, o.level);
        else if (o.id === 'yard') c = memo('yard:' + o.level, () => yard(o.level));
        else c = memo(`home:${o.id}:${o.level}`, () => homeFor(o.id, o.level));
        break;
      }
      default:
        if (!O.more[o.kind]) return G.TownArt.sprite(o, env);
        if (!(c = O.more[o.kind](o, env))) return null;
        flat = !!c.flat;
    }
    if (white) c = c.snow || (c.snow = snowed(c, o.kind === 'tree' ? 3 : 2));
    const bottom = (o.y + o.h) * TILE;
    let x = o.x * TILE + (c.left != null ? -c.left : Math.round((o.w * TILE - c.width) / 2));
    const y = bottom - c.height + 1 + bob + (c.down || 0);
    if (o.shake > 0) x += Math.sin(o.shake / HIT_SHAKE * Math.PI * 3) > 0 ? 1 : -1;
    return { c, x, y, sort: sortTop ? o.y * TILE : flat ? o.y * TILE + 1 : bottom - 1, flat };
  };

  /** 建造面板里的小图：这座建筑在 lv 级的样子（没建的按 1 级画）。返回 data URL。 */
  const urls = {};
  O.previewUrl = (id, lv) => {
    const n = Math.max(1, lv || 0);
    const key = `${id}:${n}:${O.lush ? 1 : 0}`;
    if (urls[key]) return urls[key];
    if (id === 'trawler' && !G.CrewArt) return G.Icons.url('sloop');      // 画晚到，先拿小图标顶着
    if (id === 'bath' && !G.BathArt) return G.Icons.get('bh_steam').toDataURL();      // 画是晚到的：没到以前先摆个小图，不留底
    let c;
    if (id === 'restaurant') c = O.sign(true);
    else if (id === 'stove') c = O.stove(Math.min(5, n), 1, 0);
    else if (id === 'workshop') c = workshop(Math.min(4, n));
    else if (G.STORE_IDS.includes(id)) c = store(id, Math.min(6, n));
    else if (id === 'yard') c = yard(Math.min(3, n));
    else if (id === 'garden') c = garden(Math.min(5, n), true);
    else if (id === 'pier') c = pierPost(Math.min(3, n));
    else if (id === 'traps') c = O.trap(Math.min(3, n), 0);
    else if (id === 'wheel') c = G.Machines.wheel(Math.min(5, n), 0, 2);
    else if (id === 'net') c = G.Machines.net(Math.min(5, n), 1, 2);
    else if (id === 'line') c = G.Machines.linePreview(Math.min(5, n));
    else if (id === 'lumber') c = G.East.mill(Math.min(5, n), 0, 2);
    else if (id === 'quarry') c = G.East.rig(Math.min(5, n), 3, 2);
    else if (id === 'road') c = G.East.road(Math.min(3, n));
    else if (id === 'inn') c = G.House.sign(Math.min(5, n));
    else if (id === 'bazaar') c = G.BazaarArt.arch(Math.min(5, n), 0);
    else if (id === 'dock') c = G.SeaArt.boat({ lv: Math.min(5, n), ang: 0.4, step: -1, food: 1 }).c;
    else if (id === 'cottage') { c = abode(n, false, ''); if (n > 3 && !O.annex) return c.toDataURL(); }
    else if (id === 'trawler') c = G.CrewArt.show(Math.min(4, n));
    else if (id === 'bath') c = G.BathArt.gate(Math.min(5, n), '');
    else c = homeFor(id, Math.min(4, n));
    return (urls[key] = c.toDataURL());
  };

  /** 图鉴用。 */
  O.gallery = () => {
    const list = [];
    for (const v of [0, 1, 2]) list.push(['树' + v, tree(v, '')]);
    for (const [look, name] of [['spring', '春'], ['summer', '夏'], ['autumn', '秋']]) for (const v of [0, 1]) list.push([name + v, tree(v, look)]);
    for (const v of [0, 1, 2]) list.push(['冬' + v, snowed(tree(v, 'snow'), 3)]);
    list.push(['雪小屋', snowed(cottage(1), 2)]);
    list.push(['树桩', stump()]);
    for (const v of [0, 1, 2]) list.push(['石' + v, rock(v)]);
    list.push(['碎石', rubble()]);
    for (const s of ['A', 'B', 'C']) { list.push(['桌' + s, table(s), 'sand']); list.push(['椅' + s, chair(s), 'sand']); }
    list.push(['灶1', O.stove(1, 0, 0), 'sand'], ['灶1忙', O.stove(1, 1, 0), 'sand'], ['灶3', O.stove(3, 2, 1), 'sand'], ['灶5', O.stove(5, 3, 0), 'sand']);
    list.push(['备菜台', prep(), 'sand'], ['出餐台', O.counter(['grilled_fish', 'clam_soup', 'tuna_bowl']), 'sand']);
    for (const n of [0, 1, 2, 3]) list.push(['鱼笼' + n, O.trap(n, n % 2), 'water']);
    list.push(['老汤锅', O.prepPot(false, 0), 'sand'], ['煮着', O.prepPot(true, 0), 'sand'], ['煮着', O.prepPot(true, 1), 'sand']);
    for (const n of [0, 1, 3]) list.push([`货船${n}箱`, O.boat(n, 0), 'water']);
    list.push(['货船回程', O.boat(3, 1, true), 'water'], ['他的船', O.skiff(false, 0), 'water'], ['空船', O.skiff(true, 0), 'water']);
    list.push(['渡口', dockSign()], ['跳板', planks()], ['告示', O.board('')], ['鱼宴告示', O.board('shrimp')], ['鱼宴告示', O.board('squid')]);
    list.push(['招牌开', O.sign(true)], ['招牌关', O.sign(false)], ['路灯', lanternPost()]);
    for (const s of ['B', 'C']) for (const side of ['back', 'front', 'left']) list.push([`${s}${side}`, O.wall(s, side, 1)]);
    for (const lv of [1, 2, 3, 4, 5]) list.push(['小屋' + lv, abode(lv, false, '')]);
    list.push(['小屋扩建', cottage(2, true)], ['货郎', stall()]);
    for (const [id, lv] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 2], [5, 4], [6, 3], [6, 4]]) list.push([`民居${id}·${lv}`, homeFor('house' + id, lv)]);
    for (const lv of [1, 2, 3, 4]) list.push(['渔具台' + lv, workshop(lv)]);
    for (const lv of [1, 2, 3, 4, 5, 6]) list.push(['仓库' + lv, store(G.STORE_IDS[lv % 3], lv)]);
    for (const lv of [1, 2, 3]) list.push(['工棚' + lv, yard(lv)]);
    list.push(['菜园1熟', garden(1, true)], ['菜园2', garden(2, false)]);
    for (const lv of [3, 4, 5]) list.push(['菜园' + lv + '熟', garden(lv, true)], ['菜园' + lv, garden(lv, false)]);
    for (const lv of [0, 1, 2, 3]) list.push(['码头牌' + lv, pierPost(lv), 'sand']);
    list.push(['空地', lot(46, 46)], ['脚手架', scaffold(46, 44)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
