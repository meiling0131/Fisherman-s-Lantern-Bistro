// 枫桥的画（三）：荷塘和藕田、鸭棚和十只鸭子、寺、枫树、雨里的伞、下雨天跳进水里的青蛙。镇子在 art/maple.js，河和桥在 art/mapleland.js。
(function (G) {
  'use strict';

  const ID = 'maple', Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, M = G.MapleArt, K = A.kit, { hash2 } = G;
  const { bough, tint, slope, who, STONE, SLATE, WOOD, WOODD, WOODL, PALE, WALL, INK, RED, GOLD } = M.kit, { lit, dim, mix } = C, { lamp, cell, parasol } = M, { slow } = K;
  const memo = Px.memo(), { out } = Px, each = (list, fn) => list.forEach((q) => fn(...q));
  const YELLOW = '#e2ac44', YELLOWL = '#f4cc74', YELLOWD = '#b47e30', STRAW = '#e2c06a', STRAWD = '#b08c40', STRAWL = '#f8e4a0', BAM = '#b8c468', BAMD = '#7f8c44', BAML = '#e2ea9c';

  // ---------- 荷叶 ----------
  // 每一季 [边, 叶, 亮, 脉]，再加多密、开几朵花、几个莲蓬
  const LEAF = {
    spring: { tone: ['#3f8a5a', '#6fb85e', '#a4d878', '#d0f0a0'], many: 0.34, size: 0.7, bloom: 0, pod: 0 },
    summer: { tone: ['#256a4a', '#3f9658', '#6cbc62', '#a8dc80'], many: 0.62, size: 1, bloom: 0.17, pod: 0.05 },
    autumn: { tone: ['#5a6a34', '#8a9648', '#b8b458', '#dcd488'], many: 0.5, size: 0.95, bloom: 0.02, pod: 0.13 },
    snow: { tone: ['#5f4e42', '#8a7054', '#a88c68', '#c8b08c'], many: 0.4, size: 1, bloom: 0, pod: 0 },
  };
  /** 一片浮在水上的荷叶：圆的，缺一个口，叶脉从当中散开。 */
  function pad(b, x, y, r, t, turn) {
    const h = r * 0.62;
    b.ell(x + 1, y + 2, r, h, 'rgba(12,44,52,.3)').ell(x, y, r, h, t[0]).ell(x, y - 0.5, r - 1, h - 0.9, t[1]).ell(x - r * 0.22, y - h * 0.3, r * 0.58, h * 0.46, t[2]);
    for (let i = 0; i < 7; i++) { const a = turn + 0.5 + i * 0.84; b.line(Math.round(x), Math.round(y), Math.round(x + Math.cos(a) * (r - 2)), Math.round(y + Math.sin(a) * (h - 1.6)), i % 2 ? t[0] : t[2]); }
    for (let i = 1; i < r; i++) { const w = i * 0.3; b.r(Math.round(x + Math.cos(turn) * i - w / 2), Math.round(y + Math.sin(turn) * i * 0.62), Math.max(1, Math.round(w)), 1, '#3f8a7a'); }      // 缺口
    b.ell(x, y, 1.2, 0.9, t[3]);
  }
  /** 举出水面的一片，底下一根梗子。 */
  function tall(b, x, y, r, t, up) { b.line(x, y, x + (x % 3) - 1, y - up, t[0]).ell(x, y + 1, r * 0.7, 1.4, 'rgba(12,44,52,.25)'); const Y = y - up; b.ell(x, Y + 1, r, r * 0.42, t[0]).ell(x, Y, r, r * 0.42, t[1]).ell(x - r * 0.2, Y - 0.6, r * 0.6, r * 0.2, t[2]).p(x, Y, t[3]); }
  function lotus(b, x, y, open) {
    if (!open) return b.line(x, y + 5, x, y, '#5f9a50').ell(x + 0.5, y - 1, 1.9, 3, '#f090ac').ell(x, y - 1.4, 0.9, 1.8, '#ffd8e4').p(x, y - 4, '#e0608c');
    b.ell(x + 0.5, y + 1.5, 5.6, 2.2, '#d8708f').ell(x - 3, y - 0.5, 2.2, 3, '#f4a0b8').ell(x + 4, y - 0.5, 2.2, 3, '#ee90ac').ell(x + 0.5, y - 1.6, 2.6, 3.8, '#ffc4d4').ell(x, y - 2, 1.2, 2.4, '#ffe8ee').r(x - 1, y + 1, 4, 1, GOLD).p(x, y - 6, '#f090ac').p(x - 5, y - 1, '#ffc4d4').p(x + 6, y - 1, '#f4a0b8');
  }
  const pod = (b, x, y) => b.line(x, y + 6, x, y, '#6f8a44').ell(x + 0.5, y, 2.8, 1.7, '#8aa24c').ell(x + 0.5, y - 0.6, 2.4, 1.1, '#b8cc78').p(x - 1, y - 1, '#5a6a34').p(x + 1, y, '#5a6a34').p(x + 2, y - 1, '#5a6a34');
  /** 冬天：梗子折了，叶子耷拉着，顶一点雪。 */
  function wither(b, x, y, i) { const h = 7 + (i % 3) * 3, d = i % 2 ? 1 : -1; b.line(x, y, x, y - h, '#6f5a48').line(x, y - h, x + d * 4, y - h + 4, '#6f5a48').ell(x + d * 4, y - h + 6, 2.4, 2.8, '#8a7054').ell(x + d * 4 - 0.6, y - h + 5, 1.2, 1.6, '#a88c68').r(x + d * 4 - 2, y - h + 3, 4, 1, '#fff').ell(x, y + 1, 3, 1, 'rgba(12,44,52,.2)'); }
  const PADS = [[57, 21], [60, 22], [57, 24], [60, 24], [54, 27], [54, 29], [63, 27], [63, 30], [56, 31], [60, 31], [48, 21], [52, 21], [64, 21], [48, 26], [48, 31], [69, 25]];      // 这几片要大，蹲得下青蛙；跟 places/maple.js 的一样
  /** 一片水上的叶子，两帧，一张一张轻轻挪。(x0, y0) 起 w × h 格。 */
  const float = (look, x0, y0, w, h) => memo(`float:${look}:${x0}:${y0}`, () => {
    const q = LEAF[look] || LEAF.summer, field = y0 === 27, list = [];
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const c = cell(x, y); if (c !== (field ? '~' : 'o')) continue;
      const big = !field && PADS.some((p) => p[0] === x && p[1] === y), wild = 0.72 * M.sway(x + y * 0.4, 5, 331) + 0.28 * M.sway(y - x * 0.3, 3, 337);
      if (big) list.push([x * 16 + 8, y * 16 + 12, 10, 1, x + y]); else if (hash2(x, y + 60) < q.many * (field ? 0.75 : 1) * (0.45 + wild * 1.15)) list.push([x * 16 + 3 + hash2(x, y) * 10, y * 16 + 4 + hash2(y, x) * 9, (4.6 + hash2(x + 3, y) * 4) * q.size, 0, x * 3 + y]);
      if (field && hash2(x + 9, y) < 0.42) list.push([x * 16 + 8, y * 16 + 13, 5 + hash2(x, y + 2) * 2, 2, x + y * 5]);
    }
    return [0, 1].map((f) => {
      const b = Px.brush(w * 16 + 24, h * 16 + 24); b.g.translate(12 - x0 * 16, 16 - y0 * 16);
      for (const [x, y, r, kind, n] of list) {
        const d = (n + f) % 2, X = Math.round(x) + d, Y = Math.round(y), a = hash2(n, 11) * 6.28;
        if (look === 'snow') { if (kind !== 1 && n % 3) b.ell(X, Y, r, r * 0.5, 'rgba(232,246,252,.5)').r(X - 3, Y - 1, 5, 1, 'rgba(255,255,255,.7)'); wither(b, X, Y, n); continue; }
        if (kind === 2) { tall(b, X, Y, r, q.tone, 9 + (n % 3) * 2); continue; }
        pad(b, X, Y, r, q.tone, a);
        if (look === 'autumn' && n % 3 === 0) b.ell(X + r * 0.4, Y + 1, r * 0.4, r * 0.22, '#a8783c').p(X + 2, Y - 1, '#a8783c');
        const u = hash2(n, 17); if (kind === 1) continue;
        if (u < q.bloom) lotus(b, X + 3, Y - 7, u < q.bloom * 0.65); else if (u > 1 - q.pod) pod(b, X - 3, Y - 8); else if (n % 5 === 0) tall(b, X - 4, Y + 1, r * 0.75, q.tone, 8);
      }
      return b.c;
    });
  });
  const WATERS = [[46, 19, 24, 20], [28, 27, 16, 12]];
  /** 贴在水上、压在人和船底下的一层：荷叶，岸边的芦苇。 */
  M.pond = (put, time, look) => { for (const [i, q] of WATERS.entries()) put(float(look || 'summer', ...q)[Math.floor(time * 0.8 + i * 0.5) % 2], q[0] * 16 - 12, q[1] * 16 - 16); };

  // ---------- 鸭子 ----------
  // 三种：掉头（绿脑袋，白领圈，它说往哪边就往哪边）、白的、麻的
  const COAT = [
    { body: '#c4b49c', lt: '#e2d6c2', dk: '#8f7c68', wing: '#8a7664', head: '#2f7d58', headl: '#6ac08a', ring: '#ffffff', bill: '#f2c040', spot: '#4a78c8' },
    { body: '#fbf7ec', lt: '#ffffff', dk: '#d0c6b4', wing: '#e8e0d0', head: '#fdfaf2', headl: '#ffffff', ring: '', bill: '#f2962e', spot: '' },
    { body: '#c8965c', lt: '#e6bc84', dk: '#8a5f38', wing: '#a4743f', head: '#a87444', headl: '#cf9c64', ring: '', bill: '#d8a03c', spot: '#7a4f2c' },
  ];
  const coat = (id) => (id === 0 ? 0 : [2, 5, 7, 9].includes(id) ? 2 : 1), FEET = '#f08a2a';
  /** 一只鸭子，头朝左，脚在最底下一行。pose 见 places/mapleduck.js，wet 在水里，f 0–3，up 离地几个像素。 */
  const duck = (k, pose, wet, f, up) => memo(`duck:${k}:${pose}:${wet}:${f}:${up}`, () => {
    const q = COAT[k], b = Px.brush(24, 22 + up), g = 21, d = f % 2, roll = [0, 1, 0, -1][f];
    const body = (x, y, rx = 6.2, ry = 3.7) => { b.ell(x, y, rx, ry, q.dk).ell(x - 0.2, y - 0.6, rx - 0.3, ry - 0.7, q.body).ell(x - 1.6, y - 1.6, rx * 0.5, ry * 0.4, q.lt); };
    const tail = (x, y, w = 0) => b.r(x, y - w, 3, 2, q.body).r(x + 2, y - 1 - w, 2, 2, q.dk).p(x + 1, y - 1 - w, q.lt);
    const wing = (x, y, rx = 3.8, ry = 2.2) => { b.ell(x, y, rx, ry, q.wing).ell(x - 0.6, y - 0.6, rx - 1.2, ry - 0.8, mix(q.wing, q.lt, 0.35)).r(x + 1, y + 1, 3, 1, q.dk); if (q.spot && k === 0) b.r(x + 1, y, 2, 1, q.spot); if (k === 2) b.p(x - 1, y, q.spot).p(x + 1, y - 1, q.spot); };
    const neck = (x0, y0, x1, y1) => { for (let i = -1; i < 2; i++) b.line(x0 + i, y0, x1 + i, y1, i > 0 ? (k ? q.dk : q.head) : k ? q.body : q.head); if (q.ring) b.r(x0 - 1, y0 - 1, 3, 1, q.ring); };
    const head = (x, y, way = -1, shut) => { b.ell(x + 0.5, y + 0.5, 2.7, 2.5, q.head).ell(x, y - 0.2, 1.6, 1.1, q.headl).r(way < 0 ? x - 5 : x + 3, y + 1, 3, 1, q.bill).r(way < 0 ? x - 4 : x + 3, y, 2, 1, lit(q.bill, 0.3)); if (shut) b.r(x + (way < 0 ? -2 : 1), y, 2, 1, INK); else b.p(x + (way < 0 ? -1 : 2), y - 1, INK); };
    const feet = (a, c) => b.r(9 + a, g - 3, 1, 3, FEET).r(7 + a, g - 1, 3, 1, FEET).r(13 + c, g - 3, 1, 3, dim(FEET, 0.15)).r(11 + c, g - 1, 3, 1, dim(FEET, 0.15));
    const ring = (r) => { b.r(12 - r, g - 1, r * 2, 1, 'rgba(240,252,250,.85)').r(11 - r, g - 2, 2, 1, 'rgba(240,252,250,.6)').r(11 + r, g - 2, 2, 1, 'rgba(240,252,250,.6)').r(13 - r, g, r * 2 - 3, 1, 'rgba(18,52,66,.3)'); };
    if (pose === 'fly') {                                          // 炸开：脖子伸直，两只翅膀拍得看不清，脚还在蹬
      b.r(9 + d, 18, 1, 3, FEET).r(13 - d, 18, 1, 3, FEET); tail(17, 12, 1); body(12, 14, 6, 3.3); neck(7, 12, 5, 6); head(4, 5);
      if (d) b.ell(13, 7, 2.6, 5, q.wing).ell(12, 6, 1.6, 4, q.lt).r(11, 1, 2, 2, q.dk).r(14, 2, 2, 2, q.dk); else b.ell(15, 15, 5, 2.4, q.wing).ell(14, 14, 4, 1.4, q.lt).r(19, 15, 3, 1, q.dk).r(18, 17, 3, 1, q.dk);
    } else if (pose === 'dive' && wet) {                           // 扎猛子：头在水里，屁股朝天，两只脚划拉
      b.ell(12, 16, 4.4, 5, q.dk).ell(11.6, 15.6, 3.8, 4.6, q.body).ell(10.6, 14, 1.8, 3, q.lt).r(11, 9 + d, 3, 3, q.dk).r(12, 8 + d, 1, 2, q.body).r(8 - d, 12, 2, 1, FEET).r(15 + d, 12 + d, 2, 1, FEET); ring(6 + d);
    } else if (pose === 'run') {                                   // 小跑：身子压低，翅膀半张，脚倒得飞快
      feet([-3, 0, 2, 0][f], [2, 0, -3, 0][f]); tail(17, 12, 1); body(12, 14 - d, 6.2, 3.5); neck(6, 12 - d, 4, 9 - d); head(3, 8 - d); b.ell(14, 10 - d, 3.4, 2.6, q.wing).ell(13, 9 - d, 2.4, 1.4, q.lt).r(16, 7 - d, 2, 2, q.dk);
    } else {
      const sit = pose === 'sit' && !wet, y = wet ? 15.6 : sit ? 17 : 14.4, sh = pose === 'shake' ? (d ? 1 : -1) : 0, bob = pose === 'walk' ? (d ? -1 : 0) : 0, x = 12 + sh + (pose === 'walk' ? roll * 0.6 : 0);
      if (!wet && !sit) feet(...(pose === 'walk' ? [[-2, 1], [0, 0], [1, -2], [0, 0]][f] : [0, 0]));
      tail(17 + sh, Math.round(y) - 3, pose === 'shake' || pose === 'walk' ? d : 0); body(x, y);
      const Y = Math.round(y);
      if (pose === 'peck') { neck(6, Y - 1, 4, Y + 2 + (wet ? -1 : d)); head(3, Y + 2 + (wet ? 0 : d)); }
      else if (pose === 'preen') { neck(8, Y - 2, 9, Y - 6); head(10, Y - 6 + d, 1); }
      else if (sit) head(8, Y - 4, -1, true);
      else if (pose === 'shake') { neck(7, Y - 2, 6 + sh * 2, Y - 7); head(5 + sh * 2, Y - 8, -1, true); each([[1, 4], [20, 6], [3, 11], [21, 12], [9, 1]], (u, v) => b.p(u + d * 2, v + d, wet ? '#dff4f4' : q.lt)); }
      else { const lean = pose === 'walk' ? [-1, 0, -1, 0][f] : 0; neck(7, Y - 2, 6 + lean, Y - 7 + bob); head(5 + lean, Y - 8 + bob); }
      wing(13 + sh, Y - 1 - (pose === 'shake' ? 1 : 0));
      if (wet) ring(8 + d);
    }
    return out(b);
  });
  const PACE = { walk: 3.2, run: 5 }, IDLE = { stand: 0, peck: 3, preen: 2.4, shake: 11, dive: 7, sit: 0, fly: 14, swim: 1.6 };
  function mpduck(o, t) {
    const pose = o.pose === 'swim' ? 'stand' : o.pose || 'stand', wet = o.swim && pose !== 'fly' ? 1 : 0, n = PACE[pose] ? o.gone * PACE[pose] * 1.4 : t * (IDLE[pose] || 0) + o.id * 0.7, fly = pose === 'fly' ? Math.round((o.hop || 0) * 16) : 0;
    const f = wet && !IDLE[pose] ? Math.floor(t * 1.8 + o.id) % 2 : Math.floor(n) % 4, c = duck(coat(o.id), pose, wet, f, fly);
    return o.side > 0 ? c.right || (c.right = Px.flipX(c)) : c;
  }

  // ---------- 鸭棚那边 ----------
  const shed = () => memo('shed', () => {
    const b = Px.brush(68, 56);
    b.r(4, 30, 60, 25, '#6a4636').r(4, 30, 60, 6, '#4a3030'); for (let x = 4; x < 64; x += 5) b.r(x, 30, 1, 25, WOODD).r(x + 1, 30, 1, 25, '#8a5f46');
    b.r(22, 36, 24, 19, '#33242a').r(20, 34, 28, 3, WOOD).r(20, 34, 28, 1, WOODL).r(20, 34, 2, 21, WOOD).r(46, 34, 2, 21, WOOD); b.ell(34, 53, 11, 3, STRAWD).ell(33, 52, 9, 2, STRAW); each([[27, 50], [32, 50], [38, 51]], (x, y) => b.ell(x, y, 1.8, 2.2, '#dcecE4'.toLowerCase()).p(x - 1, y - 1, '#fff'));      // 干草窝里几个蛋
    for (let y = 0; y < 27; y++) { const w = 27 + Math.round(y * 0.28); b.r(34 - w, 7 + y, w * 2, 1, y > 23 ? STRAWD : y % 6 === 5 ? STRAWD : STRAW); }
    for (let i = 0; i < 150; i++) { const y = 8 + hash2(i, 401) * 24, x = 6 + hash2(i, 403) * 56; b.r(x, y, 1, 3, i % 3 ? STRAWL : STRAWD); }
    b.r(5, 4, 58, 4, STRAWD).r(5, 4, 58, 1, STRAWL); each([[14, 0], [28, 0], [42, 0], [56, 0]], (x) => b.line(x, 4, x - 3, 11, '#8a6a30').line(x, 4, x + 3, 11, '#8a6a30')); for (let x = 2; x < 66; x += 2) b.r(x, 33, 1, 1 + (x * 7) % 3, STRAWD);
    b.r(6, 40, 11, 8, PALE).r(6, 40, 11, 1, '#fff0d0').r(8, 42, 7, 1, WOODD).r(8, 44, 5, 1, WOODD);      // 牌子
    return out(b);
  });
  const stack = () => memo('stack', () => { const b = Px.brush(36, 34); b.ell(18, 30, 17, 3.4, STRAWD); for (let y = 0; y < 28; y++) { const w = Math.round(16 * Math.sin(Math.min(1, (y + 3) / 22) * 1.57)); b.r(18 - w, 4 + y, w * 2, 1, STRAW).r(18 + Math.round(w * 0.3), 4 + y, Math.round(w * 0.7), 1, '#cfa850'); } for (let i = 0; i < 90; i++) { const y = 6 + hash2(i, 411) * 24, x = 18 + (hash2(i, 413) - 0.5) * 28; b.r(x, y, 1, 2 + i % 2, i % 3 ? STRAWL : STRAWD); } b.r(17, 1, 2, 5, '#8a6a30').line(28, 8, 33, 30, WOODD).line(29, 8, 34, 30, WOODL).r(30, 4, 1, 5, WOODD).r(27, 4, 1, 5, WOODD).r(33, 5, 1, 4, WOODD).r(27, 8, 7, 1, WOODD); return out(b); });
  const gate = (v) => memo('gate:' + v, () => {
    const b = Px.brush(34, 29);
    if (v) { for (const y of [10, 17, 24]) b.r(1, y, 32, 2, WOODL).r(1, y + 1, 32, 1, WOODD); for (let x = 2; x < 32; x += 6) b.r(x, 6 + (x % 4), 3, 22 - (x % 4), WOOD).r(x, 6 + (x % 4), 1, 22 - (x % 4), WOODL); b.line(4, 24, 28, 11, WOODD).line(4, 25, 28, 12, WOODL); }
    else { for (let x = 1; x < 33; x += 3) { const h = 22 + (x * 5) % 4; b.r(x, 28 - h, 2, h, BAM).r(x, 28 - h, 1, h, BAML).p(x, 20, BAMD).p(x, 11, BAMD); } b.r(0, 9, 34, 1, '#8c7440').r(0, 10, 34, 1, '#c8b070').r(0, 21, 34, 1, '#8c7440').r(0, 22, 34, 1, '#c8b070'); each([[5, 6], [12, 4], [22, 5], [28, 8]], (x, y) => b.r(x, y, 3, 2, '#6fa84f').p(x + 1, y - 1, '#a4d070').p(x + 2, y + 2, '#c89af0')); }      // 牵牛花爬上去了
    b.r(14, 14, 6, 5, PAL.iron).r(15, 11, 4, 3, PAL.iron).r(16, 12, 2, 2, '#33242a').p(16, 16, GOLD);
    return out(b);
  });
  const sluice = () => memo('sluice', () => { const b = Px.brush(20, 44); for (let y = 6; y < 42; y += 1) if (y % 5 < 4) b.r(8, y, 4, 1, y % 5 ? WOOD : WOODL); b.r(5, 2, 3, 40, WOODD).r(5, 2, 1, 40, WOODL).r(12, 2, 3, 40, WOODD).r(12, 2, 1, 40, WOODL).r(3, 1, 14, 3, WOOD).r(3, 1, 14, 1, PALE).r(3, 20, 14, 3, WOOD).r(3, 20, 14, 1, PALE).r(2, 41, 16, 1, 'rgba(240,252,250,.7)'); return out(b); });
  const tub = () => memo('tub', () => { const b = Px.brush(24, 18); b.ell(12, 11, 11, 6, WOODD).ell(12, 8, 11, 5, WOODL).ell(12, 8, 9.4, 3.8, '#5a3a30').r(1, 10, 22, 1, PAL.iron).ell(12, 9, 6, 2, '#6a2c40').ell(10, 8.4, 3, 1.2, '#a85a6e').p(8, 8, '#e0a0ac').p(14, 9, '#a85a6e').line(16, 8, 23, 1, WOOD).line(17, 8, 23, 2, WOODL); return out(b); });
  /** 稻草人：给藕田看着，自己打一把破伞。 */
  const scare = (f) => memo('scare:' + f, () => {
    const b = Px.brush(34, 40); b.r(16, 12, 2, 27, WOODD).r(16, 12, 1, 27, WOODL).r(5, 20 + f, 24, 2, WOODD); b.r(9, 19, 16, 13, '#6f8fb8').r(9, 19, 16, 1, '#a4c0e0').r(15, 19, 1, 13, '#4f6f98').r(3, 19 + f, 7, 6, '#6f8fb8').r(24, 19, 7, 6, '#5f7fa8'); each([[2, 25], [5, 25], [25, 25], [28, 25], [10, 32], [14, 32], [20, 32]], (x, y) => b.r(x, y, 1, 4, STRAW).r(x + 1, y, 1, 3, STRAWD));
    b.ell(17, 13.5, 5, 4.6, STRAW).ell(16, 12.6, 3, 2.6, STRAWL).p(15, 13, INK).p(19, 13, INK).r(16, 16, 3, 1, '#a8503a'); parasol(b, 17, 10, 13, 6, 0); b.r(8, 5, 4, 3, '#5a86c8').r(20, 3, 4, 3, '#d8503e'); return out(b);
  });
  /** 塘心的亭子：四根柱子，六角顶，走进去淡下去。 */
  const pavilion = () => memo('pavilion', () => {
    const W = 72, H = 88, b = Px.brush(W, H);
    b.r(2, 78, 68, 9, STONE[1]).r(2, 78, 68, 1, STONE[0]).r(2, 85, 68, 2, STONE[3]); for (let x = 4; x < 68; x += 11) b.r(x, 79, 1, 6, STONE[2]);
    for (const x of [6, 62]) b.r(x, 40, 4, 42, '#b8402f').r(x, 40, 1, 42, '#e87860').r(x + 3, 40, 1, 42, '#7a2820').r(x - 1, 80, 6, 3, STONE[0]);
    for (const x of [18, 50]) b.r(x, 40, 3, 26, '#8f3428').r(x, 40, 1, 26, '#b8402f'); b.r(10, 62, 52, 2, WOODL).r(10, 64, 52, 1, WOODD); for (let x = 12; x < 62; x += 4) b.r(x, 58, 1, 5, '#b8402f'); b.r(10, 57, 52, 1, '#e87860');
    b.r(8, 38, 56, 5, WOODD).r(8, 38, 56, 1, WOODL); for (let x = 10; x < 62; x += 6) b.r(x, 40, 3, 2, '#4f8a8a').p(x + 1, 40, GOLD);
    for (let y = 0; y < 32; y++) { const w = Math.round(5 + 27 * Math.pow(y / 31, 1.7) + (y > 28 ? 2 : 0)); for (let x = 36 - w; x < 36 + w; x++) { const k = Math.round((x - 36) / (0.4 + w / 32) + 64) % 4; b.p(x, 7 + y, k === 0 ? SLATE[0] : k === 1 ? SLATE[3 + ((y + (x >> 2)) % 5 === 0)] : k === 2 ? SLATE[2] : SLATE[1]); } }
    for (const d of [-1, 1]) { b.line(36, 8, 36 + d * 34, 37, SLATE[4]).line(36, 9, 36 + d * 34, 38, SLATE[0]).line(36, 8, 36 + d * 12, 38, SLATE[3]).r(36 + d * 34 - 1, 33, 3, 4, SLATE[1]).p(36 + d * 36, 32, SLATE[1]); }
    b.r(3, 38, 66, 1, SLATE[0]).ell(36, 6, 3.4, 3.6, GOLD).ell(35, 5, 1.6, 1.6, '#fff0b0').r(35, 0, 2, 3, GOLD); lamp(b, 35, 46, 3);
    return out(b);
  });

  // ---------- 寺 ----------
  /** 黄墙，黑瓦压顶，隔几步开一扇叶子窗。 */
  const wall = (n) => memo('wall:' + n, () => {
    const W = n * 16, b = Px.brush(W, 32); b.r(0, 10, W, 21, YELLOW).r(0, 10, W, 2, YELLOWD).r(0, 12, W, 1, YELLOWL).r(0, 26, W, 5, STONE[1]).r(0, 26, W, 1, STONE[0]).r(0, 30, W, 1, STONE[3]);
    for (let i = 0; i < W / 6; i++) b.r(hash2(i, 421) * W, 13 + hash2(i, 423) * 11, 2 + i % 4, 1, i % 2 ? YELLOWL : '#d09c3a'); slope(b, 0, 2, W, 7, { ridge: false, inset: 0 }); b.r(0, 0, W, 3, SLATE[1]).r(0, 0, W, 1, SLATE[4]);
    for (let x = 24; x < W - 14; x += 48) { b.ell(x, 19, 5.6, 5.2, STONE[0]).ell(x, 19, 4.6, 4.2, '#4a5a52'); for (const a of [0, 1.05, 2.1]) b.line(Math.round(x - Math.cos(a) * 4), Math.round(19 - Math.sin(a) * 4), Math.round(x + Math.cos(a) * 4), Math.round(19 + Math.sin(a) * 4), STONE[1]); }
    return b.c;
  });
  /** 山门：两根柱子撑一片顶，当中走人。 */
  const shanmen = () => memo('shanmen', () => {
    const b = Px.brush(74, 50); for (const x of [5, 53]) b.r(x, 20, 16, 29, YELLOW).r(x, 20, 16, 2, YELLOWD).r(x, 22, 2, 27, YELLOWL).r(x + 14, 22, 2, 27, YELLOWD).r(x, 44, 16, 5, STONE[1]).r(x, 44, 16, 1, STONE[0]); b.ell(13, 33, 4, 5, '#8a2f24').ell(61, 33, 4, 5, '#8a2f24').r(12, 30, 2, 6, GOLD).r(60, 30, 2, 6, GOLD);
    b.r(21, 21, 32, 4, WOODD).r(21, 21, 32, 1, WOODL); slope(b, 0, 5, 74, 14, { inset: 6 }); b.r(29, 11, 16, 15, WOODD).r(30, 12, 14, 13, '#2f5a4a').r(30, 12, 14, 1, '#5f9a7a'); M.sign(b, '寺', 32, 14, 0, GOLD);
    lamp(b, 24, 30, 3); lamp(b, 50, 30, 3); return out(b);
  });
  const door = () => memo('door', () => { const b = Px.brush(32, 36); b.r(0, 0, 32, 36, '#6a1f1c').r(1, 1, 15, 34, '#b03a2c').r(16, 1, 15, 34, '#a03226').r(1, 1, 15, 1, '#d8604a').r(16, 1, 1, 34, '#4a1614'); for (let y = 5; y < 32; y += 6) for (const x of [4, 9, 20, 25]) b.r(x, y, 2, 2, GOLD).p(x + 1, y + 1, '#a8782a'); b.ell(13, 18, 1.8, 2, GOLD).ell(19, 18, 1.8, 2, GOLD); return b.c; });
  const hall = () => memo('hall', () => M.glass((glass) => {
    const W = 172, H = 90, b = Px.brush(W, H);
    b.r(2, 78, 168, 11, STONE[1]).r(2, 78, 168, 1, STONE[0]).r(2, 83, 168, 1, STONE[2]).r(2, 88, 168, 1, STONE[3]); for (let i = 0; i < 3; i++) b.r(70 - i * 3, 79 + i * 3, 32 + i * 6, 3, STONE[0]).r(70 - i * 3, 81 + i * 3, 32 + i * 6, 1, STONE[2]);
    b.r(8, 44, 156, 35, YELLOW).r(8, 44, 156, 4, YELLOWD).r(8, 74, 156, 5, STONE[1]).r(8, 74, 156, 1, STONE[0]);
    for (const x of [12, 40, 118, 146]) { b.r(x - 1, 51, 16, 20, '#7a2a20').r(x, 52, 14, 18, '#f2d890'); for (let i = 2; i < 14; i += 3) b.r(x + i, 52, 1, 18, '#a84030'); for (let i = 3; i < 18; i += 5) b.r(x, 52 + i, 14, 1, '#a84030'); }
    b.r(66, 48, 40, 31, '#4a2422').r(68, 50, 36, 29, '#6a3a28'); b.ell(86, 62, 9, 8, '#f0c050').ell(86, 61, 7, 6, '#ffe08a').ell(86, 57, 3.4, 3.6, '#e8b040').ell(86, 66, 7, 5, '#e0a43c').ell(86, 65, 5, 3, '#f8d070').r(74, 71, 24, 4, '#8a2f24').r(74, 71, 24, 1, '#d8604a').p(78, 69, '#ffd65a').p(94, 69, '#ffd65a').r(78, 70, 1, 2, '#fff').r(94, 70, 1, 2, '#fff');      // 里头一团金光，两支蜡烛
    for (const x of [8, 34, 62, 106, 134, 160]) b.r(x, 44, 4, 35, '#b03a2c').r(x, 44, 1, 35, '#e07058').r(x + 3, 44, 1, 35, '#701f1a').r(x - 1, 76, 6, 3, STONE[0]);
    b.r(6, 42, 160, 4, '#3f6f70'); for (let x = 8; x < 164; x += 8) b.r(x, 43, 4, 2, GOLD).p(x + 5, 43, '#d8503e');
    slope(b, 0, 30, W, 11, { ridge: false, inset: 5 }); b.r(16, 22, 140, 8, YELLOW).r(16, 22, 140, 1, YELLOWD).r(16, 28, 140, 2, '#3f6f70'); slope(b, 8, 6, 156, 15, { inset: 12 });
    b.r(71, 16, 30, 15, WOODD).r(72, 17, 28, 13, '#2f5a4a').r(72, 17, 28, 1, '#5f9a7a'); M.sign(b, '平安', 75, 19, 12, GOLD);
    b.ell(86, 3, 3, 3, GOLD).ell(85, 2, 1.4, 1.4, '#fff0b0');
    return out(b);
  }));
  hall.glass = [[13, 53, 14, 18], [41, 53, 14, 18], [119, 53, 14, 18], [147, 53, 14, 18], [69, 51, 36, 28]];
  /** 钟亭。f 是钟偏过去几个像素，敲的时候钟槌也往前荡。 */
  const bell = (f) => memo('bell:' + f, () => {
    const W = 78, H = 78, b = Px.brush(W, H);
    b.r(3, 66, 72, 11, STONE[1]).r(3, 66, 72, 1, STONE[0]).r(3, 71, 72, 1, STONE[2]).r(3, 76, 72, 1, STONE[3]); for (let x = 6; x < 72; x += 12) b.r(x, 67, 1, 4, STONE[2]).r(x + 6, 72, 1, 4, STONE[2]);
    for (const x of [18, 57]) b.r(x, 32, 3, 30, '#8f3428').r(x, 32, 1, 30, '#b8402f'); b.r(12, 34, 54, 3, WOODD).r(37, 34, 4, 5, PAL.iron);
    b.g.translate(f, 0); b.r(35, 37, 8, 3, '#5a6a4a').ell(39, 41, 8, 4, '#6f8058'); b.r(31, 41, 16, 17, '#6f8058').r(31, 41, 4, 17, '#a4b880').r(44, 41, 3, 17, '#4a5a3e').r(29, 57, 20, 4, '#5f7048').r(29, 57, 20, 1, '#b8cc90').r(29, 60, 20, 1, '#3f4e34').r(31, 46, 16, 1, '#4a5a3e').r(31, 52, 16, 1, '#4a5a3e').r(38, 41, 1, 16, '#4a5a3e'); each([[34, 43], [41, 43], [34, 49], [41, 49]], (x, y) => b.r(x, y, 3, 1, '#c8d8a0').r(x, y + 2, 2, 1, '#c8d8a0')); b.ell(39, 54.6, 2, 1.6, '#c8d8a0'); b.g.translate(-f, 0);
    const k = f ? -3 : 0; b.r(52 + k, 47, 18, 4, WOOD).r(52 + k, 47, 18, 1, PALE).r(52 + k, 50, 18, 1, WOODD).r(52 + k, 46, 2, 6, WOODD).line(57 + k, 46, 56, 36, '#d8c49a').line(67 + k, 46, 66, 36, '#d8c49a').r(68 + k, 51, 1, 7, '#d2402f');      // 钟槌，尾巴上一条红布
    for (const x of [6, 68]) b.r(x, 32, 4, 37, '#b03a2c').r(x, 32, 1, 37, '#e07058').r(x + 3, 32, 1, 37, '#701f1a').r(x - 1, 66, 6, 3, STONE[0]);
    b.r(4, 30, 70, 4, '#3f6f70'); for (let x = 6; x < 72; x += 7) b.r(x, 31, 3, 2, GOLD);
    slope(b, 0, 8, 78, 21, { inset: 15 }); b.ell(39, 4, 3, 3.4, GOLD).ell(38, 3, 1.4, 1.6, '#fff0b0'); for (const x of [2, 74]) b.r(x, 31, 1, 3, WOODD).r(x - 1, 34, 3, 3, GOLD);
    return out(b);
  });
  let struck = -9; M.strike = () => { struck = G.Render.time; };
  const swing = (t) => { const k = t - struck; return k < 0 || k > 5 ? 0 : Math.round(3 * Math.cos(k * 5.2) * Math.exp(-k * 0.7)); };
  const censer = (f) => memo('censer:' + f, () => { const b = Px.brush(30, 30); b.r(6, 24, 3, 5, '#6a6048').r(21, 24, 3, 5, '#6a6048').ell(15, 18, 12, 7, '#8a7c54').ell(14, 16.6, 9, 4.4, '#b0a270').r(3, 13, 24, 3, '#9a8c60').r(3, 13, 24, 1, '#d0c48c').r(1, 10, 3, 6, '#8a7c54').r(26, 10, 3, 6, '#8a7c54').ell(15, 13, 9, 2, '#d8d0c4'); each([[10, 5], [14, 3], [18, 4], [21, 6]], (x, y, i) => b.r(x, y, 1, 13 - y, '#c8483a').p(x, y - 1, f ? '#ffd65a' : '#ff8a3a')); each([[8, 18], [14, 19], [20, 18]], (x, y) => b.r(x, y, 3, 1, '#d0c48c').p(x + 1, y + 1, '#d0c48c')); return out(b); });
  /** 一堆落叶；扫过了，剩几片赖着不走的。 */
  const pile = (look, done, v) => memo(`pile:${look}:${done}:${v}`, () => {
    const b = Px.brush(26, 17), c = look === 'snow' ? ['#ffffff', '#e4eef6', '#cfdeea', '#b8cadc'] : look === 'autumn' ? M.FALL : ['#c89a4a', '#a8783c', '#dcb868', '#8a9a4a'];
    if (!done) b.ell(13, 13, 11, 3.4, dim(c[1], 0.35)).ell(13, 10, 9.4, 5, dim(c[1], 0.12)).ell(12, 8.6, 6.4, 3.2, c[1]);
    for (let i = 0; i < (done ? 9 : 44); i++) { const a = hash2(i, v + 431) * 6.28, r = Math.sqrt(hash2(v + 433, i)) * (done ? 12 : 9.4), x = 13 + Math.cos(a) * r, y = (done ? 11 : 9.4) + Math.sin(a) * r * (done ? 0.4 : 0.5); b.r(x, y, 2, 1, c[i % 4]).p(x + (i % 2), y + 1, dim(c[i % 4], 0.2)); }
    return b.c;
  });

  // ---------- 枫树 ----------
  const RED4 = { spring: ['#4f7a34', '#7fae46', '#b0d468', '#e08a5a'], summer: ['#2f6a3e', '#4a8f4c', '#78b45a', '#a4d078'], autumn: ['#9c2a24', '#d8432c', '#f2743a', '#ffb850'] };
  const mapletree = (v, look) => memo(`tree:${v}:${look}`, () => {
    const W = 66, H = 66, b = Px.brush(W, H), c = RED4[look] || RED4.summer, bare = look === 'snow', BARK = '#5a4038', BARKL = '#8a6a58';
    for (let i = 0; i < 30; i++) { const w = i < 4 ? 9 - i : i > 20 ? 4 : 6, x = 33 + Math.round([1, -1, 0][v] * Math.sin(i / 9) * 2); b.r(x - (w >> 1), H - 1 - i, w, 1, BARK).r(x - (w >> 1), H - 1 - i, 2, 1, BARKL); if (i % 6 === 3) b.r(x, H - 1 - i, 2, 1, '#3f2c28'); }
    const limb = [[33, 38, 15, 24], [33, 36, 50, 22], [33, 38, 33, 14], [22, 30, 10, 30], [43, 29, 57, 32], [33, 26, 24, 10], [33, 24, 44, 9]]; each(limb, (x, y, u, w) => b.line(x, y, u, w, BARK).line(x + 1, y, u + 1, w, bare ? BARKL : BARK));
    if (bare) { each(limb, (x, y, u, w) => { for (const d of [-4, 3]) b.line(u, w, u + d, w - 5, BARK); b.r(u - 3, w - 1, 6, 1, '#fff').r(Math.round((x + u) / 2) - 2, Math.round((y + w) / 2) - 1, 5, 1, '#fff'); }); return out(b); }
    const puffs = [[33, 15, 17, 11], [17, 23, 14, 9], [49, 22, 14, 9], [11, 32, 9, 6], [55, 32, 9, 6], [33, 28, 18, 8]].map(([x, y, rx, ry], i) => [x + Math.round((hash2(i, v + 441) - 0.5) * 5), y + Math.round((hash2(v, i + 443) - 0.5) * 4), rx, ry]);
    each(puffs, (x, y, rx, ry) => b.ell(x, y + 1, rx, ry, c[0])); each(puffs, (x, y, rx, ry) => b.ell(x - 1, y - 1, rx - 1.6, ry - 1.6, c[1]).ell(x - rx * 0.24, y - ry * 0.34, rx * 0.6, ry * 0.46, c[2]));
    for (let i = 0; i < 230; i++) {                                // 一片一片尖尖的叶子
      const [x, y, rx, ry] = puffs[i % 6], a = hash2(i, v + 451) * 6.28, r = Math.sqrt(hash2(v + 453, i)), px = Math.round(x + Math.cos(a) * r * rx), py = Math.round(y + Math.sin(a) * r * ry), up = Math.sin(a) * r + Math.cos(a) * r * 0.5, t = c[up < -0.45 ? 3 : up < 0.05 ? 2 : up < 0.5 ? 1 : 0];
      b.r(px - 1, py, 3, 1, t).p(px, py - 1, t); if (i % 3 === 0) b.p(px + 1, py + 1, c[0]);
    }
    return out(b);
  });

  // ---------- 青蛙、雨里的伞 ----------
  const frog = (f) => memo('frog:' + f, () => { const b = Px.brush(13, 10); b.ell(6, 6, 5.4, 3, '#3f8a34').ell(5.6, 5.4, 4.6, 2.2, '#7cc84c').ell(5, 7.4, 3, 1.4 + f * 0.6, '#e8f4b8').r(1, 8, 3, 1, '#3f8a34').r(9, 8, 3, 1, '#3f8a34').ell(3, 2.6, 1.6, 1.6, '#7cc84c').ell(8, 2.6, 1.6, 1.6, '#7cc84c').p(3, 2, INK).p(8, 2, INK).p(2, 1, '#fff').p(7, 1, '#fff').r(4, 5, 4, 1, '#3f8a34'); return out(b); });
  const PATCH = ['#d8503e', '#5f9a58', '#f0b840', '#5a86c8', '#e88aa0', '#8b6fc0', '#4fa8a0'];
  /** 人头上撑着的伞，v 7 是补了七回的那一把。图底边在人脚下 8 个像素。 */
  const shade = (v, snowy) => memo(`shade:${v}:${snowy}`, () => {
    const b = Px.brush(30, 46);
    b.r(15, 14, 1, 16, WOODD).r(16, 14, 1, 16, WOODL);
    if (v < 7) parasol(b, 15, 15, 13, v, 1);
    else { for (let y = 0; y < 10; y++) { const w = Math.round(13 * Math.sqrt(1 - Math.pow(1 - (y + 0.6) / 10, 2))); b.r(15 - w, 5 + y, w * 2 + 1, 1, y < 3 ? '#fae8b8' : y > 7 ? '#c89a56' : '#e8c98a'); } each([[-7, 6], [-2, 1], [4, 3], [-11, 7], [8, 6], [1, 7], [-5, 3]], (x, y, i) => b.r(15 + x, 5 + y, 4, 3, PATCH[(x + 14) % 7])); for (const u of [-1, -0.45, 0, 0.45, 1]) b.line(15, 5, Math.round(15 + u * 13), 14, '#c89a56'); b.r(15, 3, 1, 2, WOODD); }
    if (snowy) b.r(9, 4, 13, 1, '#fff').r(6, 5, 18, 1, '#fff').r(8, 6, 6, 1, '#fff');
    return out(b);
  });

  A.add(ID, {
    snow: { ...A.of(ID).snow, mphall: 2, mpwall: 1, mpshanmen: 2, mpbell: 2, mppavilion: 2, mpshed: 2, mpstack: 2, mpscare: 1, mpcenser: 0 },
    sprites: {
      mpduck, mpfrog: (o, t) => frog(slow(t * 1.4, o.x)), mpshade: (o, t, env) => shade(o.v, env.look === 'snow' ? 1 : 0),
      mpshed: shed, mpstack: stack, mpgate: (o) => gate(o.v || 0), mpsluice: sluice, mptub: tub, mpscare: (o, t) => scare(slow(t * 1.2, 0)), mppavilion: pavilion,
      mpwall: (o) => wall(o.w), mpshanmen: shanmen, mpdoor: door, mphall: hall, mpbell: (o, t) => bell(swing(t)), mpcenser: (o, t) => censer(slow(t * 2, 0)),
      mppile: (o, t, env) => pile(env.look, G.Outing.did(env.state, 'sweep', o.id) ? 1 : 0, o.id), mpmaple: (o, t, env) => mapletree((o.v || 0) % 3, env.look),
    },
    foot: { mpduck: 5, mpmaple: 10, mpscare: 5 },
    gallery: () => [
      ...['stand', 'walk', 'peck', 'preen', 'shake', 'run', 'fly', 'sit'].flatMap((p) => [0, 1, 2].map((k) => ['鸭子', duck(k, p, 0, 1, 0)])), ...['stand', 'preen', 'dive', 'peck'].flatMap((p) => [0, 1, 2].map((k) => ['水里的鸭子', duck(k, p, 1, 0, 0), 'water'])),
      ['青蛙', frog(0), 'water'], ...[0, 1, 2, 3, 4, 5, 6, 7].map((v) => ['雨伞', shade(v, 0)]), ['鸭棚', shed()], ['草垛', stack()], ['竹门', gate(0)], ['栅栏', gate(1)], ['水栅', sluice(), 'water'], ['采菱桶', tub()], ['稻草人', scare(0)], ['亭子', pavilion()],
      ['黄墙', wall(9)], ['山门', shanmen()], ['山门没开', door()], ['大殿', hall()], ['钟亭', bell(0)], ['香炉', censer(0)], ...['autumn', 'snow'].map((l) => ['落叶', pile(l, 0, 0)]), ['扫过了', pile('autumn', 1, 1)], ...['autumn', 'spring', 'summer', 'snow'].flatMap((l) => [0, 1, 2].map((v) => ['枫树', mapletree(v, l)])),
    ],
  });
  Object.assign(M, { duck, frog, bell, hall, mapletree, lotus, pad, LEAF, shade, float });
})(globalThis.G = globalThis.G || {});
