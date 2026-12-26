// 相册送的三样家具：挂墙的相框（里头是真的那一张）、两个人的长椅（四面都有画，他坐哪一头照 DecorArt.seat 的 mate 来）、走影灯。
// 规则在 places/album.js，写法同 art/decor.js、art/furnside.js。跟着晚到的那一批下载，没到以前盖着一块布。
(function (G) {
  'use strict';

  const PAL = G.PAL, A = G.DecorArt, P = G.AlbumArt, { lit, dim, mix } = G.Color, { WOODL, HI, GOLD, RED } = A.kit.LIT;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, INK = PAL.line;
  const each = (list, fn) => list.forEach((q) => fn(...q));
  const FRONT = {}, VARY = {}, V = {};

  // ---------- 相框 ----------
  /** 一张都还没有的时候，框里先衬一张纸：一轮太阳，两个人的影子。 */
  const blank = (b, x, y) => b.r(x, y, 30, 22, '#8a5a34').r(x, y, 30, 1, '#e8c48c').r(x + 2, y + 2, 26, 18, '#fbf3df').ell(x + 21, y + 7, 3, 3, '#f2c48a').r(x + 2, y + 15, 26, 5, '#e4d6b0')
    .ell(x + 11, y + 11, 2, 2, '#c8b490').r(x + 9, y + 13, 5, 4, '#c8b490').ell(x + 17, y + 11, 2, 2, '#c8b490').r(x + 15, y + 13, 5, 4, '#c8b490');
  FRONT.photoframe = [32, 27, (b, f) => {
    b.line(15, 1, 8, 5, '#8a6a3c').line(16, 1, 23, 5, '#8a6a3c').r(15, 0, 2, 2, GOLD);
    const m = f && P.mini(f.split('|')[0]);
    if (m) b.put(m, 1, 5); else blank(b, 1, 5);
  }, (o) => { const s = G.state, id = o.put ? G.Album.hung(s, o.put) : ''; return id ? `${id}|${P.mark(s.album.pics[id])}` : 0; }];

  // ---------- 两个人的长椅 ----------
  // 一头是她的、一头是他的：坐垫一只桃红一只水蓝，椅背当中刻着两条鱼，头挨着头
  const OAK = '#b47a4c', OAKL = '#dca874', OAKD = '#7c4c32', HERS = ['#ffc4cc', '#f08ea2', '#c8607c', '#fff4f0'], HIS = ['#bcdcf4', '#7fb0dc', '#4f80b4', '#f4faff'];
  const fish = (b, x, y, k, col) => b.ell(x, y, 3.4, 2, dim(col, 0.24)).ell(x, y - 0.4, 3, 1.5, col).r(x - k * 5 - (k < 0 ? 0 : 1), y - 2, 2, 1, col).r(x - k * 4 - (k < 0 ? 1 : 0), y - 1, 1, 2, col).r(x - k * 5 - (k < 0 ? 0 : 1), y + 1, 2, 1, dim(col, 0.2)).p(Math.round(x + k * 1.6), y - 1, INK);
  /** 正着看的一只坐垫。 */
  const pad = (b, x, y, w, h, [l, m, d, dot]) => { b.r(x, y, w, h, m).r(x + 1, y, w - 2, 1, l).r(x, y + 1, w, 1, l).r(x, y + h - 1, w, 1, d).r(x + w - 1, y + 1, 1, h - 1, d); for (let i = 3; i < w - 2; i += 4) b.p(x + i, y + 2 + (i >> 2) % 2, dot); };
  /** 椅背上头那道弯弯的横梁，当中高一点。 */
  const rail = (b, y) => { for (let x = 0; x < 32; x++) { const up = Math.round(Math.sin(x / 31 * Math.PI) * 2.4); b.r(x, y - up, 1, 3, OAK).r(x, y - up, 1, 1, OAKL).r(x, y + 2 - up, 1, 1, OAKD); } };
  FRONT.pairbench = [32, 30, (b) => {
    for (const x of [2, 27]) b.r(x, 23, 3, 7, OAKD).r(x, 23, 1, 7, OAK);
    b.r(5, 25, 22, 1, OAKD);
    for (const x of [1, 28]) b.r(x, 4, 3, 17, OAK).r(x, 4, 1, 17, OAKL).r(x + 2, 4, 1, 17, OAKD);
    b.r(4, 5, 24, 10, '#8f5c3c'); for (let x = 5; x < 28; x += 3) if (x < 9 || x > 21) b.r(x, 5, 1, 10, OAKL);
    b.r(9, 5, 14, 9, mix(OAKL, '#fff3d6', 0.4)).r(9, 5, 14, 1, '#fff3d6').r(9, 13, 14, 1, OAK); fish(b, 12.5, 9, 1, '#e2634a'); fish(b, 19.5, 9, -1, '#4f8fb8');
    rail(b, 3);
    b.r(1, 20, 30, 4, OAK).r(1, 20, 30, 1, OAKL).r(1, 23, 30, 1, OAKD);
    pad(b, 3, 15, 13, 6, HERS); pad(b, 16, 15, 13, 6, HIS);
    for (const x of [0, 28]) b.r(x, 11, 4, 3, OAK).r(x, 11, 4, 1, HI).r(x, 13, 4, 1, OAKD).r(x + 1, 14, 2, 7, OAK).r(x + 1, 14, 1, 7, OAKL);
  }];
  /** 侧着看，跟前那只扶手和底下的腿：挡在坐这头的人前头。 */
  const arm = (b) => {
    const L = b.flip ? 14 : 0;
    b.r(1, 41, 3, 5, OAKD).r(11, 41, 3, 5, OAKD).p(1, 41, OAK).r(0, 37, 15, 5, OAK).r(0, 37, 15, 1, OAKL).r(0, 41, 15, 1, OAKD);
    b.r(0, 29, 13, 3, OAK).r(0, 29, 13, 1, HI).r(0, 31, 13, 1, OAKD).r(1, 32, 2, 6, OAK).r(1, 32, 1, 6, OAKL).r(L, 29, 1, 3, OAKL);
  };
  V.pairbench = {
    // 朝左：靠背在右手，里头那只垫子是她的，跟前那只是他的；朝右的两位正好换一头，垫子也跟着换
    l: [15, 46, (b) => {
      const [far, near] = b.flip ? [HIS, HERS] : [HERS, HIS], C = b.flip ? ['#4f8fb8', '#e2634a'] : ['#e2634a', '#4f8fb8'];
      b.r(1, 12, 11, 26, OAK).r(1, 12, 1, 26, OAKL);
      each([[far, 10], [near, 24]], (q, y) => { b.r(1, y, 10, 13, q[1]).r(1, y, 10, 1, q[0]).r(1, y, 1, 13, q[0]).r(1, y + 12, 10, 1, q[2]).p(4, y + 4, q[3]).p(8, y + 7, q[3]).p(4, y + 10, q[3]); });
      b.r(11, 2, 4, 40, OAK).r(11, 2, 1, 40, OAKL).r(14, 2, 1, 40, OAKD); for (let y = 0; y < 40; y++) { const up = Math.round(Math.sin(y / 39 * Math.PI) * 1.4); b.r(11 - up, 1 + y, 4 + up, 1, y ? OAKL : HI).p(14, 1 + y, OAK); }
      b.ell(12.5, 17, 1.4, 2.6, C[0]).ell(12.5, 23, 1.4, 2.6, C[1]).p(12, 19, INK).p(12, 21, INK);
      b.r(0, 5, 12, 3, OAK).r(0, 5, 12, 1, HI).r(0, 7, 12, 1, OAKD).r(1, 8, 2, 4, OAK);
      arm(b);
      b.r(11, 40, 4, 3, OAK).r(11, 42, 4, 1, OAKD);
    }],
    b: [32, 30, (b) => {
      for (const x of [2, 27]) b.r(x, 23, 3, 7, OAKD).r(x, 23, 1, 7, OAK);
      b.r(1, 18, 30, 6, OAK).r(1, 18, 30, 1, OAKL).r(1, 23, 30, 1, OAKD);
      b.r(2, 4, 28, 15, '#a06a42').r(2, 4, 28, 1, OAKL); for (let x = 6; x < 30; x += 5) b.r(x, 5, 1, 13, OAKD).r(x + 1, 5, 1, 13, OAK);
      b.r(9, 7, 14, 8, dim(OAK, 0.12)).r(9, 7, 14, 1, OAKD).r(9, 14, 14, 1, OAKL); fish(b, 12.5, 11, 1, OAKL); fish(b, 19.5, 11, -1, OAKL);      // 刻透了，背面看得见两条鱼的影子
      for (const x of [1, 28]) b.r(x, 4, 3, 19, OAK).r(x, 4, 1, 19, OAKL).r(x + 2, 4, 1, 19, OAKD);
      rail(b, 3);
    }],
    sit: { f: [-7, 6], l: [-1, 26], b: [7, 13, 26] },
    mate: { f: [8, 6], l: [-1, 13, [15, 46, arm]], b: [-7, 13, 26] },
  };

  // ---------- 走影灯 ----------
  // 点上灯，热气推着纸筒慢慢转：相册里最近几张一张接一张从跟前走过去
  const FEW = 8, STEP = 2, GAP = 34, R = 12;
  const recent = (s) => G.Album.IDS.filter((id) => s.album.pics[id]).sort((a, b) => s.album.pics[b].day - s.album.pics[a].day).slice(0, FEW);
  VARY.picturelamp = (s) => (s ? recent(s).map((id) => `${id}|${P.mark(s.album.pics[id])}`).join('~') : '');
  FRONT.picturelamp = [32, 72, (b, f, more) => {
    const on = f > 0, ids = more ? more.split('~').map((q) => q.split('|')[0]) : [], paper = on ? '#ffe6a8' : '#e8dcc0', x0 = 4, y0 = 24, all = Math.max(1, ids.length) * GAP;
    for (const [x, k] of [[4, -1], [16, 0], [27, 1]]) for (let y = 0; y < 14; y++) b.r(x + Math.round(k * y * 0.24) - 1, 56 + y, 3, 1, WOODD).p(x + Math.round(k * y * 0.24) - 1, 56 + y, WOOD);
    b.r(7, 64, 18, 2, WOOD).r(7, 64, 18, 1, WOODL);
    b.r(2, 52, 28, 5, WOOD).r(2, 52, 28, 1, HI).r(2, 56, 28, 1, WOODD).r(4, 48, 24, 4, '#8f2630').r(4, 48, 24, 1, '#e2584a');
    b.r(x0, y0 - 4, 24, 30, paper);
    for (let i = 0; i < 24; i++) {      // 纸筒是圆的：越靠边走得越快、越挤
      const a = Math.asin((i - R + 0.5) / R), u = ((((a / Math.PI + 0.5) * 38 + (f - 1) * STEP) % all) + all) % all, id = ids[Math.floor(u / GAP)], k = u % GAP, m = id && P.mini(id);
      if (m && k < 30) b.g.drawImage(m, Math.floor(k), 0, 1, 22, x0 + i, y0, 1, 22);
      const edge = Math.abs(i - R + 0.5) / R, shade = Math.max(0, edge - 0.5) * (on ? 0.5 : 0.7);
      b.r(x0 + i, y0 - 4, 1, 30, on ? `rgba(120,50,20,${shade.toFixed(2)})` : `rgba(60,44,60,${(0.16 + shade).toFixed(2)})`);
    }
    if (on) for (let i = 0; i < 5; i++) b.ell(16, 35, 11 - i * 2, 13 - i * 2.4, 'rgba(255,196,96,.05)');
    b.r(x0, y0 - 4, 24, 2, '#8f2630').r(x0, y0 + 24, 24, 2, '#8f2630').r(x0, y0 - 2, 24, 1, GOLD).r(x0, y0 + 23, 24, 1, GOLD);
    for (const x of [2, 28]) b.r(x, 18, 2, 35, WOOD).r(x, 18, 1, 35, WOODL);
    for (let y = 0; y < 8; y++) { const w = 8 + y * 3; b.r(16 - (w >> 1), 10 + y, w, 1, y % 3 === 2 ? '#8f2630' : y % 3 ? '#c8353f' : '#ee6a5a'); }      // 灯盖，四角挂穗子
    b.r(0, 17, 32, 2, GOLD).r(0, 18, 32, 1, '#b8842a').ell(16, 8, 2.4, 2.4, GOLD).p(15, 7, '#fff3c0').r(15, 3, 2, 4, WOODD).r(14, 2, 4, 2, RED);
    for (const x of [0, 30]) b.r(x, 19, 2, 2, GOLD).r(x, 21, 2, 6, RED).p(x + (f % 4 > 1 ? 1 : 0), 27, RED);
  }, (o, time) => (o.put && o.put.off ? 0 : 1 + Math.floor(time * 4) % (Math.max(1, Math.min(FEW, G.Album.count(G.state))) * GAP / STEP))];

  A.add(FRONT, VARY);
  A.sides(V);
})(globalThis.G = globalThis.G || {});
