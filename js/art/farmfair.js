// 菜王赛的画：地东头的四张桌子、彩旗、大红花，评菜的那一幕，菜王得的三样东西。开了局才下载，没到的时候桌子先不画。
// 谁的盘子里摆什么写在 TRAYS；话和面板在 ui/farmfair.js，规则在 village/farmfair.js。
(function (G) {
  'use strict';

  const Px = G.Px, { out } = Px, PAL = G.PAL, S = G.Sprites, I = G.Icons, A = G.FarmArt, { lit } = G.Color, memo = Px.memo();
  const { still, fade, ridge, treeAt, bank, lay, cast, since, ease } = G.Scenery.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', RED = '#d8353a', REDL = '#ff7a5e', REDD = '#96202c', GOLD = '#ffd65a', FLAGS = ['#e2483a', '#ffc83c', '#5aa84a', '#4f94c8'];

  // ---------- 盘子里 ----------
  const nine = (...list) => Array.from({ length: 9 }, (_, i) => list[i % list.length]), mid = (...three) => [null, null, null, ...three, null, null, null];
  const dough = (list) => list.map((it) => 'dough:' + it);
  /** 谁第几回来，摆的九格；写在 BIG 里的一样就占满一盘。 */
  const TRAYS = {
    lu: [nine('cuke'), ['cube'], nine('carrot').map((it, i) => it + ':' + i)],
    qin: [['half'], [], ['sheep']],
    doubao: [mid('pebble', 'pebble', 'pebble'), mid('pebble', 'stone', 'pebble'), mid('pebble', 'sprout', 'pebble')],
    yunjie: [['radish', 'tomato', 'cuke', 'eggplant', 'corn', 'carrot', 'napa', 'potato', 'chili'], mid(null, 'scallion', null), ['tomato', 'pea', 'eggplant', 'veg', 'strawberry', 'carrot', 'corn', 'cress', 'radish']],
    sanniang: [['scallion', 'scallion', 'scallion', 'ginger', 'ginger', 'ginger', 'garlic', 'garlic', 'garlic'], dough(['radish', 'napa', 'carrot', 'eggplant', 'pumpkin', 'tomato', 'corn', 'cuke', 'potato']), ['garlic', 'ginger', 'scallion', 'napa', 'chili', 'potato', 'radish', 'chive', 'pumpkin']],
  };
  A.fairTray = (who, step) => TRAYS[who][step];
  /** 一只竹匾摆着 list（料的代号），面板上用。 */
  A.fairPlate = (list) => tray(list);

  const BIG = {
    /** 方白菜：一面一面都是平的。 */
    cube: () => { const b = Px.brush(26, 25); b.r(1, 6, 24, 18, '#e4f0c8').r(1, 6, 24, 1, '#ffffff').r(17, 6, 8, 18, '#c4dc9c').r(1, 1, 24, 6, '#8fca5c').r(1, 1, 24, 1, '#c8ec90').r(17, 1, 8, 6, '#6aae48'); for (const x of [6, 12, 20]) b.r(x, 8, 1, 15, x > 16 ? '#a8c880' : '#ffffff'); for (const [x, y] of [[4, 3], [9, 4], [14, 2], [20, 4]]) b.r(x, y, 3, 1, '#4f9a3c'); return out(b); },
    /** 半棵白菜，断口一排牙印。 */
    half: () => { const b = Px.brush(24, 21); b.ell(10, 11, 9.6, 9, '#6aae48').ell(9, 11, 8.4, 8, '#a8d870').ell(8.6, 12, 6, 6.6, '#f2f8dc').ell(8.6, 15, 3, 4, '#ffffff'); for (let i = 0; i < 5; i++) b.clear(13 + (i % 2) + (i > 1 && i < 4 ? 1 : 0), 1 + i * 4, 11, 4); for (let i = 0; i < 5; i++) b.r(12 + (i % 2) + (i > 1 && i < 4 ? 1 : 0), 2 + i * 4, 1, 3, '#e0eec0'); return out(b); },
    sheep: () => G.DayPlayArt.sheepArt(),
  };
  /** 一格里的东西，16 × 16 上下。 */
  const piece = (q) => memo('piece:' + q, () => {
    const [id, n] = q.split(':');
    if (id === 'dough') {                      // 面捏的：样子照旧，颜色全是面
      const c = Px.make(16, 16), g = c.getContext('2d');
      g.drawImage(I.get(n), 0, 0);
      const d = g.getImageData(0, 0, 16, 16), q = d.data;
      for (let i = 0; i < q.length; i += 4) { const k = Math.min(1, (q[i] * 0.4 + q[i + 1] * 0.45 + q[i + 2] * 0.15) / 190); q[i] = 150 + 105 * k; q[i + 1] = 112 + 132 * k; q[i + 2] = 78 + 142 * k; }
      g.putImageData(d, 0, 0);
      return c;
    }
    if (id === 'carrot' && n) {                // 一根比一根长
      const h = 4 + +n, b = Px.brush(7, 18);
      b.r(2, 13 - h, 1, 3, '#4f9a3c').r(4, 13 - h, 1, 3, '#7cc05a').r(1, 15 - h, 5, h - 2, '#f0802a').r(2, 13, 3, 2, '#f0802a').r(3, 15, 1, 1, '#c85c1e').r(1, 15 - h, 1, h - 2, '#ffb870').r(5, 15 - h, 1, h - 2, '#c85c1e');
      return out(b);
    }
    if (id === 'pebble' || id === 'sprout') {
      const b = Px.brush(14, 14);
      b.ell(7, 9.4, 4.6, 3.2, '#8a8496').ell(6.6, 8.8, 4, 2.6, '#b8b4c4').ell(5.4, 7.8, 1.6, 0.9, '#e4e2ec');
      if (id === 'sprout') b.r(7, 2, 1, 6, '#4f9a3c').ell(5, 3, 1.8, 1.2, '#7cc858').ell(9.6, 2, 2, 1.2, '#a4dc6a');
      return out(b);
    }
    return I.get(id);
  });
  /** 一只竹匾，摆着九格。 */
  const tray = (list) => memo('tray:' + list, () => {
    const b = Px.brush(54, 48), big = BIG[list[0]];
    b.r(1, 0, 52, 48, '#a8813f').r(2, 1, 50, 46, '#e8c878').r(3, 2, 48, 44, '#d8b260');
    for (let y = 3; y < 45; y += 2) for (let x = 3 + ((y >> 1) & 1) * 2; x < 50; x += 4) b.r(x, y, 2, 1, '#e8c878');
    if (!big && list.length) for (const k of [1, 2]) b.r(3 + k * 16, 2, 1, 44, '#b98f48').r(3, 1 + k * 15, 48, 1, '#b98f48');
    if (big) { const c = big(); b.put(c, 27 - (c.width >> 1), 26 - (c.height >> 1)); } else list.forEach((q, i) => { if (q) { const c = piece(q); b.put(c, 11 + (i % 3) * 16 - (c.width >> 1), 9 + Math.floor(i / 3) * 15 - (c.height >> 1)); } });
    return out(b);
  });
  /** 一朵大红花，两条飘带。k 是多大：1 地图上的，2 画里的。 */
  A.redFlower = (k) => memo('flower:' + k, () => {
    const r = k > 1 ? 7 : 4, b = Px.brush(r * 2 + 4, r * 3 + 2), c = r + 2;
    b.line(c - 1, c, c - r + 1, r * 3, RED).line(c, c, c - r + 2, r * 3, REDD).line(c + 1, c, c + r - 1, r * 3, RED).line(c + 2, c, c + r, r * 3, REDD);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.ell(c + Math.cos(a) * r * 0.62, c + Math.sin(a) * r * 0.62, r * 0.45, r * 0.45, i % 2 ? RED : REDL); }
    b.ell(c, c, r * 0.5, r * 0.5, REDD).ell(c - 0.3, c - 0.3, r * 0.32, r * 0.32, GOLD);
    return out(b);
  });

  // ---------- 地图上：桌子两格宽 ----------
  const UP = 5;                                // 菜堆得比匾高出多少
  /** list 是桌上摆的，还没摆是 null；king：别着大红花。九样前后三排，后一排露出半截。 */
  const table = (list, king) => memo(`stand:${list}:${king ? 1 : 0}`, () => {
    const b = Px.brush(34, 34 + UP), big = list && BIG[list[0]], y0 = UP;
    b.r(3, y0 + 28, 3, 6, WOODD).r(28, y0 + 28, 3, 6, WOODD).r(1, y0 + 2, 32, 18, '#a8813f').r(2, y0 + 3, 30, 16, '#e0bc6c');
    for (let y = 4; y < 18; y += 2) for (let x = 3 + ((y >> 1) & 1) * 2; x < 31; x += 4) b.r(x, y0 + y, 2, 1, '#ecd08a');
    if (big) { const c = big(); b.put(c, 17 - (c.width >> 1), y0 + 19 - c.height); } else (list || []).forEach((q, i) => { const c = q && piece(q); if (c) { const r = Math.floor(i / 3); b.put(c, 6 + (i % 3) * 9 + r * 2 - (r >> 1) - (c.width >> 1), y0 + 10 + r * 5 - c.height); } });
    b.r(0, y0 + 19, 34, 10, RED).r(0, y0 + 19, 34, 1, REDL).r(0, y0 + 27, 34, 1, GOLD); for (let x = 1; x < 34; x += 4) b.r(x, y0 + 28, 3, 2, REDD);
    const c = out(b);
    if (king) return Px.brush(c.width, c.height).put(c, 0, 0).put(A.redFlower(1), 11, y0 + 16).c;
    return c;
  });
  /** 两根竹竿，拉一串彩旗，五格宽。f 是风吹得一翘一翘。 */
  A.fairFlags = (f) => memo('flags:' + f, () => {
    const b = Px.brush(92, 44);
    for (const x of [1, 88]) b.r(x, 0, 2, 44, '#d8c06a').r(x + 1, 0, 1, 44, '#9a8236');
    for (let i = 0; i < 12; i++) { const x = 4 + i * 7, y = 4 + Math.round(9 * Math.sin((x / 91) * Math.PI)), c = FLAGS[i % 4]; b.line(x - 1, y - 1, x + 6, 4 + Math.round(9 * Math.sin(((x + 7) / 91) * Math.PI)) - 1, '#7a5a3c'); for (let k = 0; k < 6; k++) b.r(x + (k >> 1) + ((i + f) & 1 && k > 2 ? 1 : 0), y + k, 5 - (k >> 1) * 2 + (k & 1 ? 0 : 1), 1, k ? c : lit(c, 0.35)); }
    return out(b);
  });
  /** 桌上这会儿摆着什么，由 ui/farmfair.js 说了算。 */
  A.fairSpread = () => ({ list: null, king: false });
  G.Objects.more.farm_stand = (o, { state }) => { const { list, king } = A.fairSpread(state, o.id); return table(list, king); };
  // 地头的木牌：早两天贴上告示；她是菜王，就别着那朵大红花，别到下一回比
  const sign = G.Objects.more.farm_sign, notice = () => Px.out(Px.brush(13, 12).r(1, 1, 11, 10, '#e2483a').r(1, 1, 11, 1, '#ff8a6a').r(3, 3, 7, 1, GOLD).r(3, 5, 7, 1, '#ffd8b0').r(3, 7, 5, 1, '#ffd8b0').p(6, 1, '#fff6c8'));
  G.Objects.more.farm_sign = (o, env) => {
    const s = env.state, soon = G.VegFair.next(s), up = soon >= 0 && soon < 3, king = s.farm.fair.king === 'her';
    return up || king ? memo(`sign:${up}:${king}`, () => { const c = sign(o, env), b = Px.brush(c.width, c.height).put(c, 0, 0); if (up) b.put(notice(), 1, 3); if (king) b.put(A.redFlower(1), c.width - 12, 2); return b.c; }) : sign(o, env);
  };

  // ---------- 评菜：一张桌子一张桌子走过去 ----------
  const SP = 116, NAMES = { lu: '鲁木匠', qin: '秦羊倌', doubao: '豆包', sanniang: '柳三娘', yunjie: '云姐' }, HER = G.Story.HER, OLD = '老周';
  const CROWD = ['erniu', 'ajin', 'tao', 'tiedan', 'painter', 'xiaoman'], body = (who) => G.DaysArt.look(G.DayLore.CAST[who]);
  const { put } = cast((n) => (n === OLD ? S.OLD_ZHOU : S.look(0)));
  const GRASS = { spring: '#7fb858', summer: '#63a84c', autumn: '#a8a052', snow: '#e2ebf3' }, SKY = { snow: ['#a8bcd4', '#c8d6e4', '#e8eef4'], wet: ['#7f94a8', '#a4b4bc', '#c8d0cc'], fine: ['#6fb2dc', '#9ccbe2', '#d4e8dc', '#fbe8bc'] };
  /** 正评着的那一场：{ rivals: [{ who, step }], tray 她摆的九样（料的代号）, at 0–3 花归第几张 }。放之前由 ui/farmfair.js 填好。 */
  A.fairNow = { rivals: [{ who: 'qin', step: 0 }, { who: 'doubao', step: 0 }, { who: 'lu', step: 0 }], tray: nine('radish', 'veg', 'carrot'), at: 3 };
  const field = (W, H, at, wet) => still(`fair:${at}:${wet}`, W, H, (b) => {
    const { gy } = lay(W, H), far = gy - 26, grass = GRASS[at] || GRASS.autumn;
    fade(b, 0, far + 4, at === 'snow' ? SKY.snow : wet ? SKY.wet : SKY.fine);
    ridge(b, far + 2, far * 0.4, at === 'snow' ? '#b8c8d8' : '#9ab8a4', 1.4, far + 6);
    for (let i = 0, x = -6; x < W + 16; x += 21, i++) treeAt(b, i % 3, at, x, far + 6 - (i % 2) * 3);
    return bank(b, 0, W, far + 6, H, grass).c;
  });
  function stall(g, v, i, x, gy, t, W) {
    const now = A.fairNow, r = now.rivals[i], name = r ? NAMES[r.who] : HER, top = gy - 14, won = v.mem.flower != null && now.at === i, off = Math.min(46, W / 2 - 9);
    const look = r && body(r.who), talk = v.who === name && v.lt < 0.24 ? 2 : 0, cheer = won ? Math.round(Math.abs(Math.sin(t * 9)) * 4) : 0, dir = v.l && v.l.at === i ? 'right' : 'down';
    if (r) g.drawImage(look.sprite[dir][0], Math.round(x - off) - 8, gy - 16 - talk - cheer); else put(g, v, HER, dir, x - off, gy + 6, { hop: talk + cheer });
    g.fillStyle = 'rgba(40, 30, 50, 0.25)'; g.fillRect(Math.round(x) - 32, gy + 8, 64, 3);
    g.drawImage(memo('desk', () => { const b = Px.brush(62, 24); b.r(4, 18, 4, 6, WOODD).r(54, 18, 4, 6, WOODD).r(0, 0, 62, 3, WOODL).r(0, 3, 62, 15, RED).r(0, 3, 62, 1, REDL).r(0, 15, 62, 1, GOLD); for (let k = 1; k < 62; k += 6) b.r(k, 16, 5, 3, REDD); return out(b); }), Math.round(x) - 32, top);
    g.drawImage(tray(r ? TRAYS[r.who][r.step] : now.tray), Math.round(x) - 28, top - 46);
    if (r && r.who === 'qin' && !r.step) g.drawImage(G.DayPlayArt.sheepArt(), Math.round(x) - 8 + (Math.floor(t * 3) % 6 ? 0 : 1), gy - 2);      // 那半棵，它还嚼着
    if (won) { const k = ease(since(v, 'flower') / 0.35); g.drawImage(A.redFlower(2), Math.round(x) - 10, Math.round(top - 2 - (1 - k) * 16)); }
  }
  G.Scenery.add({
    vegfair(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, at = G.Year.look(v.s) || 'autumn', wet = v.s.daily.weather === '小雨', to = v.l && v.l.at != null ? v.l.at : v.cam || 0, was = v.cam == null ? to : v.cam;
      v.cam = was + (to - was) * Math.min(1, (v.dt || 0) * 5);
      if (Math.abs(to - v.cam) < 0.01) v.cam = to;
      const x0 = W / 2 - v.cam * SP, moving = Math.abs(to - v.cam) > 0.06, party = since(v, 'flower');
      g.drawImage(field(W, H, at, wet), 0, 0);
      for (let i = 0; i < Math.ceil(W / 11) + 5; i++) {                        // 一串彩旗，跟着人往后退
        const x = i * 11 - Math.round(v.cam * 44) % 44, y = Math.round(H * 0.1 + 5 * Math.sin((x + v.cam * 44) * 0.05)), c = FLAGS[((i % 4) + 4) % 4], w = Math.sin(t * 3 + i) > 0 ? 1 : 0;
        g.fillStyle = '#7a5a3c'; g.fillRect(x, y - 1, 11, 1);
        g.fillStyle = c; for (let k = 0; k < 8; k++) g.fillRect(x + 1 + (k >> 1) + (k > 4 ? w : 0), y + k, 9 - (k >> 1) * 2, 1);
      }
      for (let i = 0; i < 4; i++) { const x = x0 + i * SP; if (x > -70 && x < W + 70) stall(g, v, i, x, gy, t, W); }
      put(g, v, OLD, moving ? (to > v.cam ? 'right' : 'left') : 'left', W / 2 + Math.min(46, W / 2 - 9), gy + 7, { walk: moving ? t : 0 });
      for (let k = -1; k < W / 24 + 2; k++) {                                   // 围着看的，只看得见后脑勺
        const j = k + Math.floor((v.cam * SP) / 24), x = j * 24 - v.cam * SP + 6 + G.hash2(j, 4) * 9, q = body(CROWD[((j % CROWD.length) + CROWD.length) % CROWD.length]), hop = party >= 0 && party < 2.6 ? Math.round(Math.abs(Math.sin(t * 8 + j * 1.7)) * 5) : 0;
        g.drawImage(q.sprite.up[hop > 2 ? 1 : 0], Math.round(x) - 8, gy + 19 + Math.round(G.hash2(j, 8) * 4) - hop);
      }
      if (party >= 0) for (let i = 0; i < 46; i++) {                            // 撒花
        const u = party * (0.5 + G.hash2(i, 3) * 0.5) - G.hash2(i, 5) * 0.8, x = W * G.hash2(i, 7) + Math.sin(u * 3 + i) * 5, y = u * H * 0.5 - 6;
        if (u > 0 && y < H * 0.8) { g.fillStyle = FLAGS[i % 4]; g.fillRect(Math.round(x), Math.round(y), Math.sin(u * 9 + i) > 0 ? 2 : 1, 2); }
      }
      if (wet) for (let i = 0; i < W / 3; i++) {
        const u = (t * (at === 'snow' ? 0.22 : 1.7) + G.hash2(i, 1)) % 1, x = (G.hash2(i, 2) * W + (at === 'snow' ? Math.sin(t + i) * 4 : u * -10) + W) % W;
        g.fillStyle = at === 'snow' ? '#ffffff' : 'rgba(220, 236, 248, 0.7)'; g.fillRect(Math.round(x), Math.round(u * H), 1, at === 'snow' ? 1 : 5);
      }
    },
  });
  /** 图鉴：四位的盘子、桌子。 */
  A.fairGallery = () => Object.keys(TRAYS).flatMap((who) => TRAYS[who].flatMap((l, i) => [[`${NAMES[who]} 第 ${i + 1} 回`, tray(l)], ['', table(l, i === 2)]])).concat([['空桌', table(null)], ['彩旗', A.fairFlags(0)], ['大红花', A.redFlower(2)], ['告示', notice()]]);

  // ---------- 菜王的三样奖品 ----------
  G.DecorArt.add({
    /** 「菜王」匾：黑漆底，红边，金字，「王」写歪了一点；两角垂着红绸。 */
    king_plaque: [31, 22, (b) => {
      const word = (rows, x, y) => rows.forEach((q, j) => [...q].forEach((c, i) => { if (c === '#') b.p(x + i, y + j, j < 5 ? '#ffe27a' : '#f4bc40'); }));
      b.r(1, 3, 29, 16, '#a8282e').r(1, 3, 29, 1, '#e8584a').r(1, 18, 29, 1, '#6a1a24').r(3, 5, 25, 12, '#2a2030').r(3, 5, 25, 1, '#463850');
      word(['..#...#..', '#########', '..#...#..', '#...#...#', '.#..#..#.', '....#....', '#########', '..#.#.#..', '.#..#..#.', '#...#...#'], 5, 6);
      word(['########', '...#....', '...#....', '.######.', '...#....', '...#....', '...#..##', '######..'], 17, 7);
      for (const x of [2, 26]) b.ell(x + 1, 4, 2.4, 2, '#e2483a').r(x, 6, 1, 8, '#c8303a').r(x + 2, 6, 1, 6, '#e2483a');
    }],
    /** 一挂蒜和辣椒：一根草绳，编着蒜头，坠着几只红辣椒。 */
    king_string: [15, 27, (b) => {
      b.r(7, 0, 1, 24, '#c8a04a').ell(7.5, 1.5, 2, 1.6, '#e0c070').clear(7, 1, 1, 1);
      for (const [x, y] of [[4, 6], [10, 8], [5, 12], [10, 15]]) b.ell(x + 0.5, y, 3, 2.8, '#d8cabc').ell(x, y - 0.4, 2.2, 2.1, '#fffaf0').r(x, y - 1, 1, 3, '#e4d0dc').r(x + (x < 7 ? 2 : -1), y - 3, 1, 1, '#a8c070');
      for (const [x, y, d] of [[2, 17, -1], [6, 19, 0], [11, 19, 1]]) b.line(x + 1, y - 2, x + 1, y - 1, '#4f9a3c').ell(x + 1.5, y + 1.5, 1.5, 3, '#d8302c').p(x + 1 + d, y + 4, '#a81e28').p(x + 1, y, '#ff9a80');
    }],
    /** 评菜的板凳：四条腿，凳面磨得发亮，边上刻着三道杠。 */
    king_stool: [18, 13, (b) => {
      for (const [x, y] of [[3, 5], [13, 5], [1, 7], [15, 7]]) b.r(x, y, 2, 6, WOODD).r(x, y, 1, 6, WOOD);
      b.r(1, 3, 16, 5, WOOD).r(1, 3, 16, 3, '#d7a468').r(2, 3, 9, 1, '#f4d8a0').r(1, 7, 16, 1, WOODD);
      for (const x of [11, 13, 15]) b.r(x, 5, 1, 2, '#7a4a30');
    }],
  });
})(globalThis.G = globalThis.G || {});
