// 枫桥的画（一）：天边、白墙黑瓦的人家、伞铺、茶馆、灶上、市集、垂柳，路上的景。河、桥、船在 art/mapleland.js，荷塘、寺、鸭子在 art/maplepond.js，插图、明信片在 art/maplelore.js，人、图标、家具在 art/mapleicons.js。
// 尺寸跟着地图里占的格子走，底边对齐，高出来的往上长。登记的每一项是什么意思，见 art/town.js 开头。规则和地图在 places/maple.js。
(function (G) {
  'use strict';

  const ID = 'maple', Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, K = A.kit, { hash2, clamp } = G;
  const { sky, puff, jar, slow, fire } = K, { hills, river, plant } = G.RideArt.kit, { lit, dim, mix } = C;
  const memo = Px.memo(), { out } = Px;
  const WOOD = '#8f5d3e', WOODD = '#5c3a30', WOODL = '#c08a5c', PALE = '#e6bd8c', GOLD = '#ffd65a', RED = '#d2402f', INK = '#2c3340';
  const WALL = '#f7f2e8', WALLD = '#ddd6cc', STONE = ['#c4c1be', '#a7a3a5', '#85828a', '#66646f'], SLATE = ['#262d39', '#3a4351', '#4d586a', '#6b788e', '#93a0b4'];      // 瓦：从暗到亮
  const each = (list, fn) => list.forEach((q) => fn(...q));
  const M = (G.MapleArt = {});
  const TINT = {
    spring: { sky: ['#a9cfda', '#c9e2e2', '#e4eee4', '#f6f2e2'], hill: ['#b6d2cc', '#94bcae', '#7aa88a', '#5f8f5f'], leaf: ['#6f9f3c', '#9cc84e', '#c4e070', '#e8f4a4'], tree: ['#4f8a4a', '#74ae58', '#a0cf6c'], wood: ['#457a48', '#649c54', '#90c068'] },
    summer: { sky: ['#6fb6da', '#9bd0e2', '#cbe8e6', '#eef6e2'], hill: ['#a4ccd0', '#7fb2a6', '#5f9a78', '#43804e'], leaf: ['#3f7a38', '#5f9e44', '#86c058', '#b6dc80'], tree: ['#2f6e44', '#4a8f50', '#74b45c'], wood: ['#2a6440', '#42844a', '#68a856'] },
    autumn: { sky: ['#84b6cc', '#b2d2d6', '#e2e6d6', '#fbeccc'], hill: ['#b4c8cc', '#a2b2a4', '#a89c6c', '#8a8448'], leaf: ['#8a8a36', '#b4ae48', '#d8cc64', '#f2e89a'], tree: ['#a8502c', '#d47a34', '#f0aa4a'], wood: ['#5c7440', '#7e9650', '#aab868'] },
    snow: { sky: ['#a4b8ca', '#c2d0dc', '#dde6ec', '#f0f4f4'], hill: ['#c8d6e0', '#b4c6d4', '#a0b4c4', '#d4e0ea'], leaf: ['#6f5a4c', '#8a7060', '#a88c74', '#eef4f8'], tree: ['#5a7068', '#7a9088', '#f2f7fa'], wood: ['#4f6a60', '#6f8a80', '#eef5f9'] },
  };
  TINT[''] = TINT.summer;
  const tint = (look) => TINT[look] || TINT.summer;
  // 河水：平常的，冬天的。mid 是深浅交界的那一圈；bed 把浅的也画成深的
  const RIVERS = [{ shallow: ['#a4dcc8', '#7cc2b2', '#5fa89c'], deep: ['#52a29a', '#418d88', '#357c7c'], foam: '#e6f6ec', mid: '#58a59b', mid2: '#357c7c' }, { shallow: ['#b0d8de', '#86bcc8', '#68a2b2'], deep: ['#5a97aa', '#478497', '#3a7286'], foam: '#f2fafc', mid: '#619dae', mid2: '#3a7286' }];
  /** 一条弯弯的线，0 到 1 之间，cell 是多宽一个弯。 */
  const sway = (M.sway = (x, cell, seed) => { const i = Math.floor(x / cell), k = x / cell - i, a = hash2(i, seed); return a + (hash2(i + 1, seed) - a) * k * k * (3 - 2 * k); });

  // ---------- 天边 ----------
  /** 一层淡淡的山，越往下越化在雾里。 */
  function veil(b, W, base, amp, cell, seed, col, mist) {
    const top = C.hex2rgb(col), low = C.hex2rgb(mist);
    for (let x = Math.max(0, b.x); x < Math.min(W, b.x + b.w); x++) {
      const y0 = Math.round(base - amp * (0.62 * sway(x, cell, seed) + 0.28 * sway(x, cell * 0.37, seed + 1) + 0.1 * sway(x, 7, seed + 2)));
      for (let y = y0; y < base + 8; y++) { const k = clamp((y - y0) / (base + 6 - y0), 0, 1), d = k > 0.35 + 0.55 * hash2(x >> 1, y) ? low : k * 1.1 > hash2(x, y) + 0.25 ? low : top; b.p(x, y, `rgb(${d})`); }
    }
  }
  /** 远处一小户：白墙一点，黑瓦一道。 */
  function speck(b, x, y, w, h, look) { b.r(x, y, w, h, look === 'snow' ? '#e2e6e8' : '#ece8de').r(x + w - 1, y, 1, h, '#c8c8c4').r(x - 1, y - 2, w + 2, 2, look === 'snow' ? '#f6fafc' : '#59657a').r(x - 1, y - 1, w + 2, 1, '#414c5e'); if (w > 5) b.r(x + 2, y + 2, 1, 2, '#7a6a64').r(x + w - 3, y + 2, 1, 2, '#7a6a64'); }
  function pagoda(b, x, y, look) {
    for (let i = 0; i < 6; i++) { const w = 13 - i * 1.7, top = y - 5 - i * 5; b.r(Math.round(x - w / 2 + 1), top, Math.round(w - 2), 5, '#b4b0b4').r(Math.round(x), top, Math.round(w / 2 - 1), 5, '#8f8f9c').r(Math.round(x - w / 2 - 1), top - 1, Math.round(w + 2), 2, look === 'snow' ? '#eef4f8' : '#5f6a80'); }
    b.r(x - 1, y - 40, 2, 6, '#5f6a80').p(x - 1, y - 41, GOLD).p(x, y - 41, GOLD);
  }
  function bough(b, x, y, r, tones, seed) { b.ell(x, y, r, r * 0.78, tones[0]).ell(x - r * 0.12, y - r * 0.2, r * 0.82, r * 0.58, tones[1]); for (let i = 0; i < r * 0.9; i++) b.r(x - r * 0.7 + hash2(i, seed) * r * 1.2, y - r * 0.66 + hash2(seed, i) * r * 0.7, 2, 1, tones[2]); }
  const RIVER = [288, 384];                                      // 上游那一截河面在哪两道当中
  function horizon(b, W, look) {
    const q = tint(look), mist = q.sky[3];
    sky(b, W, 62, q.sky);
    each([[70, 12, 15], [236, 20, 11], [470, 9, 17], [640, 21, 12], [806, 13, 16], [1010, 20, 13], [1120, 10, 12]], (x, y, r) => puff(b, x, y, r, '#ffffff', mix(q.sky[1], '#ffffff', 0.55)));
    veil(b, W, 46, 30, 150, 3, q.hill[0], mix(q.hill[0], mist, 0.75));
    veil(b, W, 53, 24, 92, 17, q.hill[1], mix(q.hill[1], mist, 0.7));
    if (b.x < 1040 && b.x + b.w > 980) pagoda(b, 1010, 45, look);
    veil(b, W, 60, 17, 64, 29, q.hill[2], mix(q.hill[2], mist, 0.55));
    for (let i = 0; i < W / 11; i++) {                            // 远处的人家和树，挨挨挤挤一道
      const x = i * 11 + hash2(i, 5) * 6, near = x > RIVER[0] - 16 && x < RIVER[1] + 6;
      if (near) continue;
      if (hash2(i, 9) < 0.55) speck(b, Math.round(x), 52 + Math.round(hash2(i, 11) * 5), 5 + Math.round(hash2(i, 13) * 6), 7, look); else bough(b, x + 4, 56 + hash2(i, 15) * 4, 5 + hash2(i, 19) * 3, i % 3 ? q.wood : q.tree, i);
    }
    for (let i = 0; i < W / 15; i++) { const x = i * 15 + hash2(i, 25) * 8; if (x < RIVER[0] - 12 || x > RIVER[1] + 8) bough(b, x, 66 + hash2(i, 27) * 3, 7 + hash2(i, 31) * 4, i % 3 ? q.wood : q.tree, i + 40); }
    // 河从远处来，越远越窄，一片帆
    const water = look === 'snow' ? ['#a9d0dc', '#86b8c8'] : ['#a4d8d0', '#76bcb4'], [, deep] = RIVERS[look === 'snow' ? 1 : 0].deep;
    for (let y = 45; y < 80; y++) { const k = (y - 45) / 19, cx = 336 - 9 * Math.sin((1 - Math.min(1, k)) * 2.2), half = y < 64 ? 5 + 43 * Math.pow(k, 1.5) : 48; b.r(Math.round(cx - half), y, Math.round(half * 2), 1, y < 52 ? mix(water[0], mist, 0.5) : mix(water[(y * 7) % 5 < 2 ? 1 : 0], deep, clamp((y - 56) / 20, 0, 1))); }
    b.r(326, 42, 1, 11, WOODD).r(327, 43, 5, 8, '#f6ead0').r(327, 45, 5, 1, '#d8c49a').r(327, 48, 5, 1, '#d8c49a').r(322, 53, 12, 2, WOODD);
  }
  /** 左右、底下走不进去的那一圈：左右是树和别家的墙，底下露着一排屋脊。 */
  function rim(b, W, H, map, look) {
    const q = tint(look), foot = (map.h - 3) * 16;
    if (b.y + b.h > foot - 20) {
      b.r(0, foot + 14, W, 48, q.wood[0]);
      for (let i = 0; i < W / 13; i++) bough(b, i * 13 + hash2(i, 61) * 8, foot + 18 + hash2(i, 63) * 6, 9 + hash2(i, 65) * 5, i % 4 ? q.wood : q.tree, i + 90);
      for (let i = 0; i < 13; i++) { const x = 20 + i * 88 + Math.round(hash2(i, 67) * 30), w = 46 + Math.round(hash2(i, 69) * 18); if (x > 270 && x < 400) continue; slope(b, x, foot + 15, w, 14, { snow: look === 'snow' }); b.r(x + 2, foot + 30, w - 4, 20, WALL).r(x + 2, foot + 30, w - 4, 2, WALLD); }
      for (let i = 0; i < W / 17; i++) bough(b, i * 17 + 5 + hash2(i, 71) * 8, foot + 46 + hash2(i, 73) * 4, 11 + hash2(i, 75) * 5, i % 5 ? q.wood : q.tree, i + 190);
      for (let y = Math.max(foot, b.y); y < Math.min(H, b.y + b.h); y++) b.r(288, y, 112, 1, (y >> 1) % 7 === 3 ? RIVERS[look === 'snow' ? 1 : 0].deep[0] : RIVERS[look === 'snow' ? 1 : 0].deep[1]);      // 南边那头的河面
    }
    A.sides(map, (x, y, i) => {                                   // 两边的林子：高高矮矮，隔几棵红一棵
      const r = 8 + hash2(i, 77) * 7, cx = x * 16 + (x ? 13 : 3) + hash2(i, 79) * 4;
      if (y > 38) return;
      b.ell(cx, y * 16 + 10, r + 1, r * 0.8, dim(q.wood[0], 0.25)); bough(b, cx, y * 16 + 5 + hash2(i, 83) * 6, r, hash2(i, 87) < 0.26 ? q.tree : q.wood, i);
    });
  }

  // ---------- 白墙黑瓦 ----------
  /** 一面朝南的瓦坡：一道一道瓦垄，檐口一排圆瓦当，正脊两头翘起来。 */
  function slope(b, x, y, w, h, o = {}) {
    const inset = o.inset == null ? 3 : o.inset;
    for (let i = 0; i < h; i++) {
      const ins = Math.round(inset * (1 - i / Math.max(1, h - 1))), x0 = x + ins, n = w - ins * 2;
      for (let k = 0; k < n; k++) { const p = (x0 + k - x) % 4; b.p(x0 + k, y + i, p === 0 ? SLATE[0] : p === 1 ? SLATE[(i + (k >> 2)) % 5 === 0 ? 4 : 3] : p === 2 ? SLATE[2] : SLATE[1]); }
      if (i % 5 === 4) for (let k = 2; k < n; k += 4) b.p(x0 + k, y + i, SLATE[1]);
    }
    for (let k = 0; k < w; k++) b.p(x + k, y + h, k % 4 === 0 ? SLATE[0] : k % 4 === 2 ? SLATE[4] : SLATE[2]);
    b.r(x + 1, y + h + 1, w - 2, 1, SLATE[0]);
    if (o.ridge === false) return;
    const l = x + inset - 1, n = w - inset * 2 + 2;
    b.r(l, y - 3, n, 4, SLATE[1]).r(l, y - 3, n, 1, SLATE[4]).r(l, y, n, 1, SLATE[0]).r(l - 1, y - 5, 3, 4, SLATE[1]).p(l - 2, y - 6, SLATE[1]).p(l - 1, y - 5, SLATE[4]).r(l + n - 2, y - 5, 3, 4, SLATE[1]).p(l + n + 1, y - 6, SLATE[1]);
  }
  /** 马头墙：山墙高出屋顶，一级一级跌下来，级级压着黑瓦。side -1 左 1 右。 */
  function gable(b, x, top, bottom, side) {
    const n = 3, step = (bottom - top) / n;
    for (let i = 0; i < n; i++) {
      const y = Math.round(top + i * step), x0 = x + side * i * 1;
      b.r(x0 - 2, y, 5, Math.round(bottom - y), WALL).r(x0 + 2, y, 1, Math.round(bottom - y), WALLD);
    }
    for (let i = n - 1; i >= 0; i--) { const y = Math.round(top + i * step), x0 = x + side * i * 1; b.r(x0 - 4, y - 3, 9, 3, SLATE[1]).r(x0 - 4, y - 3, 9, 1, SLATE[3]).p(x0 + side * 5, y - 4, SLATE[1]).r(x0 - 3, y, 7, 1, '#b4aea8'); }
  }
  /** 粉墙：雨水淌过的印子，墙脚几层石头，长着青苔。 */
  function plaster(b, x, y, w, h, seed) {
    b.r(x, y, w, h, WALL).r(x, y, w, 2, '#c9c2ba').r(x + w - 2, y, 2, h, WALLD);
    for (let i = 0; i < w / 5; i++) { const px = x + Math.floor(hash2(i, seed) * (w - 4)), n = 3 + Math.floor(hash2(seed, i) * h * 0.4); b.r(px, y + 2, 1 + i % 2, n, '#ebe5da'); }
    b.r(x, y + h - 5, w, 5, STONE[1]).r(x, y + h - 5, w, 1, STONE[0]).r(x, y + h - 1, w, 1, STONE[3]);
    for (let i = 0; i < w - 4; i += 7) b.r(x + i + (seed % 3), y + h - 4, 1, 3, STONE[2]).p(x + i + 3, y + h - 6, '#a9b89a').p(x + i + 4, y + h - 2, '#8fa67c');
  }
  let glass = [];                                                 // 正画着的这一座，哪几块窗夜里亮：[x, y, w, h]
  /** 格子窗，糊着纸。 */
  function lattice(b, x, y, w, h) {
    glass.push([x, y, w, h]);
    b.r(x - 1, y - 1, w + 2, h + 2, WOODD).r(x, y, w, h, '#f6e2ae').r(x, y, w, 1, '#fff4d0');
    for (let i = 2; i < w - 1; i += 3) b.r(x + i, y, 1, h, WOOD);
    b.r(x, y + (h >> 1), w, 1, WOOD).r(x - 2, y + h + 1, w + 4, 1, WOODL);
  }
  function door(b, x, y, w, h, col = '#6d4436') {
    b.r(x - 2, y - 2, w + 4, h + 2, WOODD).r(x, y, w, h, col).r(x, y, 1, h, lit(col, 0.3)).r(x + (w >> 1), y, 1, h, dim(col, 0.4)).p(x + (w >> 1) - 2, y + (h >> 1), GOLD).p(x + (w >> 1) + 2, y + (h >> 1), GOLD);
    b.r(x - 4, y, 2, h - 3, RED).r(x + w + 2, y, 2, h - 3, RED); for (let i = 2; i < h - 5; i += 3) b.p(x - 4, y + i, '#ffd890').p(x + w + 3, y + i, '#ffd890');      // 一副对子
    b.r(x - 3, y + h, w + 6, 1, STONE[0]);
  }
  const lamp = (M.lamp = (b, x, y, r = 3) => { b.r(x, y - r - 2, 1, 2, WOODD).r(x - 1, y - r, 3, 1, GOLD).ell(x + 0.5, y + 0.5, r, r * 0.9, RED).ell(x, y, r * 0.5, r * 0.7, '#ff8a5a').r(x - 1, y + r, 3, 1, GOLD).p(x, y + r + 1, '#f2c84a'); });
  const pot = (b, x, y, c, col) => { b.r(x, y - 4, 6, 4, '#a8603f').r(x, y - 4, 6, 1, '#d08a5f').ell(x + 3, y - 7, 4, 3, c); each([[1, -9], [4, -8], [2, -6]], (u, v) => b.r(x + u, y + v, 2, 1, col)); };
  /** 起一座房子：底边贴着占的格子，墙高 wall，屋檐一边多出去 2 像素。 */
  function built(key, W, H, wall, draw, o = {}) {
    return memo(key, () => {
      const b = Px.brush(W + 4, H), top = H - wall;
      glass = [];
      plaster(b, 2, top, W, wall, W + H);
      draw(b, top, H);
      slope(b, 0, o.ridge || 5, W + 4, top - (o.ridge || 5) + 1, { inset: o.inset });
      if (o.gable) { gable(b, 3, 6, top + 4, -1); gable(b, W, 6, top + 4, 1); }
      if (o.after) o.after(b, top, H);
      const c = out(b); c.glass = glass.map(([x, y, w, h]) => [x + 1, y + 1, w, h]);
      return c;
    });
  }
  M.built = built; M.glass = (fn) => { glass = []; const c = fn(glass); c.glass = glass.map(([x, y, w, h]) => [x + 1, y + 1, w, h]); return c; };

  const HOUSES = [
    () => built('house:0', 64, 62, 30, (b, y, H) => { door(b, 10, H - 21, 12, 20); lattice(b, 36, y + 8, 13, 9); pot(b, 38, H, '#5f9a4a', '#ffb0c0'); each([[56, 3], [59, 5], [54, 6]], (x, d) => b.r(x, y + 2, 1, d, WOODD).ell(x + 0.5, y + 5 + d, 2, 2.6, '#d8b04a').p(x, y + 3 + d, '#f0d880')); }, { gable: true }),      // 檐下挂着葫芦
    () => built('house:1', 80, 64, 31, (b, y, H) => { door(b, 34, H - 22, 14, 21, '#5a4a58'); lattice(b, 11, y + 8, 13, 10); lattice(b, 58, y + 8, 13, 10); lamp(b, 27, y + 8); lamp(b, 54, y + 8); }, { gable: true }),
    () => built('house:2', 80, 63, 30, (b, y, H) => {                // 酒铺：板门卸了几块，挑着酒旗
      b.r(8, y + 5, 40, H - y - 6, '#4a3034'); for (let i = 0; i < 40; i += 5) if (i < 10 || i > 29) b.r(8 + i, y + 5, 5, H - y - 6, WOOD).r(8 + i, y + 5, 1, H - y - 6, WOODL).r(12 + i, y + 5, 1, H - y - 6, WOODD);
      glass.push([19, y + 7, 18, 9]); b.r(19, y + 7, 18, 5, '#8a5a40'); each([[23, 0], [30, 1], [26, 1]], (x, i) => jar(b, x, H - 6 + i, 3, i ? '#7a4a34' : '#9a6a44'));
      b.r(18, H - 7, 20, 6, WOOD).r(18, H - 7, 20, 1, PALE); lattice(b, 58, y + 8, 13, 9); jar(b, 60, H, 4.4, '#8a5238'); jar(b, 70, H, 3.8, '#a8683f'); b.r(58, H - 7, 4, 3, RED);
    }, { gable: true, after: (b, y) => b.r(51, y - 2, 1, 22, WOODD).r(46, y + 1, 10, 15, '#e8e4d8').r(46, y + 1, 10, 1, '#fff').r(46, y + 15, 10, 1, '#4a6a9a').r(50, y + 2, 2, 2, WOODD).ell(51, y + 5.6, 1.9, 1.9, '#c8483a').ell(51, y + 10, 3.4, 3, '#c8483a').p(49, y + 9, '#ff9a7a').p(50, y + 5, '#ff9a7a').r(48, y + 10, 6, 1, '#ffd890') }),
    () => built('house:3', 80, 68, 36, (b, y, H) => {                 // 楼上一扇支起来的窗，窗台搁着花
      b.r(2, y + 15, 80, 2, WOODD).r(2, y + 15, 80, 1, WOODL); lattice(b, 16, y + 4, 16, 8); lattice(b, 50, y + 4, 16, 8);
      b.r(15, y + 1, 18, 3, WOOD).r(15, y + 1, 18, 1, WOODL); each([[19, '#ff8aa0'], [24, '#ffd65a'], [28, '#ff8aa0']], (x, c) => b.r(x, y + 11, 3, 2, '#5f9a4a').p(x + 1, y + 10, c));
      door(b, 36, H - 19, 13, 18); b.r(8, H - 13, 14, 8, WOODD).r(9, H - 12, 12, 6, '#8a5a40'); glass.push([9, H - 12, 12, 6]); pot(b, 60, H, '#4f8f4a', '#fff4e0'); pot(b, 68, H, '#6faa4f', '#ff9ab0');
    }, { gable: true, ridge: 5 }),
    () => built('house:4', 80, 60, 29, (b, y, H) => {                 // 月洞门，里头一丛竹子
      b.ell(42, H - 11, 12.5, 12.5, STONE[2]).ell(42, H - 11, 11, 11, '#bcd6b4').r(31, H - 6, 22, 5, '#bcd6b4'); each([[36, 8], [40, 3], [45, 6], [49, 10]], (x, d) => { b.r(x, H - 20 + d / 2, 1, 18 - d / 2, '#5f9a50'); for (let i = 0; i < 4; i++) b.r(x - 2 + (i % 2) * 2, H - 18 + d + i * 3, 3, 1, i % 2 ? '#7fb45a' : '#4f8a44'); });
      b.r(29, H - 1, 26, 1, STONE[0]); lattice(b, 9, y + 9, 10, 9); lattice(b, 66, y + 9, 10, 9);
    }, { gable: true }),
    () => built('house:5', 80, 63, 30, (b, y, H) => {                 // 吴婆婆家：檐下晒着辣椒、挂着酱鸭，门开着
      b.r(12, H - 21, 15, 20, WOODD).r(13, H - 20, 13, 19, '#7a4a30').r(14, H - 18, 11, 12, '#c8843f'); glass.push([13, H - 20, 13, 17]); b.r(10, H - 1, 19, 1, STONE[0]);
      lattice(b, 56, y + 8, 16, 10); each([[33, 9], [36, 11], [39, 8]], (x, n) => { b.r(x, y + 2, 1, n + 1, WOODD); for (let i = 0; i < n; i += 2) b.r(x - 1 + (i % 4 ? 1 : 0), y + 3 + i, 2, 2, i % 4 ? '#e2452f' : '#c8341f'); });
      each([[44, 0], [49, 1]], (x, i) => b.r(x + 1, y + 2, 1, 3, WOODD).ell(x + 1.5, y + 9, 2.6, 4, '#a8562e').ell(x + 1, y + 8, 1.2, 2.4, '#d88a4a').r(x + 1, y + 4, 2, 2, '#a8562e')); jar(b, 60, H, 4, '#7a5a4a'); jar(b, 69, H, 4.4, '#6a4a40');
    }, { gable: true }),
  ];
  /** 对岸临水的人家：墙脚就在水里，石头台阶下到水面。底下 7 像素是石脚。 */
  const bank = (v) => memo('bank:' + v, () => M.glass(() => {
    const W = [64, 80, 64, 80][v], b = Px.brush(W + 4, 64), y = [26, 22, 28, 24][v], H = 64, foot = H - 9;
    plaster(b, 2, y, W, foot - y, 7 + v);
    b.r(2, foot - 1, W, 9, STONE[2]).r(2, foot - 1, W, 1, STONE[0]); for (let r = 0; r < 2; r++) for (let i = (r * 5 + v * 3) % 9; i < W; i += 9) b.r(2 + i, foot + r * 4, 1, 4, STONE[3]); b.r(2, foot + 3, W, 1, STONE[3]).r(2, H - 2, W, 2, '#5f7a64');
    if (v === 0) { lattice(b, 8, y + 7, 14, 10); lattice(b, 42, y + 7, 14, 10); b.r(28, y + 8, 9, foot - y - 8, '#5a3a34').r(27, foot - 1, 11, 3, STONE[0]).r(28, foot + 2, 9, 3, STONE[1]).r(29, foot + 5, 7, 3, STONE[0]); glass.push([29, y + 9, 7, 12]); }
    if (v === 1) {                                                 // 挑出来的水阁，栏杆上搭着蓝印花布
      b.r(8, y + 6, 40, 22, WOOD).r(8, y + 6, 40, 1, WOODL); for (let i = 0; i < 3; i++) lattice(b, 11 + i * 12, y + 8, 10, 9); b.r(6, y + 19, 44, 2, WOODL).r(6, y + 26, 44, 2, WOODD); for (let i = 0; i < 44; i += 4) b.r(6 + i, y + 21, 1, 5, WOODL);
      b.r(18, y + 19, 12, 11, '#3f5f98'); each([[20, 2], [24, 5], [27, 2], [21, 8], [26, 8]], (x, d) => b.r(x, y + 19 + d, 2, 1, '#e4ecf6')); b.r(8, y + 28, 2, foot - y - 22, WOODD).r(46, y + 28, 2, foot - y - 22, WOODD);
      lattice(b, 60, y + 9, 14, 10); lamp(b, 55, y + 10, 3);
    }
    if (v === 2) { lattice(b, 12, y + 6, 12, 9); b.r(32, y + 5, 22, 13, WOODD); glass.push([33, y + 6, 20, 11]); b.r(33, y + 6, 20, 11, '#f6e2ae').r(39, y + 6, 1, 11, WOOD).r(46, y + 6, 1, 11, WOOD).r(31, y + 18, 24, 2, WOODL); lamp(b, 28, y + 9, 3); pot(b, 40, y + 19, '#5f9a4a', '#ffd65a'); }
    if (v === 3) { door(b, 12, y + 10, 11, foot - y - 11); b.r(10, foot - 1, 15, 3, STONE[0]).r(11, foot + 2, 13, 3, STONE[1]).r(12, foot + 5, 11, 3, STONE[0]); lattice(b, 34, y + 7, 12, 10); lattice(b, 60, y + 7, 14, 10); each([[50, 7], [53, 9]], (x, n) => { for (let i = 0; i < n; i += 2) b.r(x, y + 3 + i, 2, 2, i % 4 ? '#e2452f' : '#c8341f'); }); }
    slope(b, 0, 5, W + 4, y - 4, { inset: 2 });
    if (v % 2) gable(b, 3, 6, y + 4, -1); else gable(b, W, 6, y + 4, 1);
    return out(b);
  }));

  // ---------- 灶上、市集、茶馆、伞铺 ----------
  /** 招牌上的字，一行一个二进制数。 */
  const GLYPH = { 市: [16, 511, 16, 254, 146, 146, 150, 16], 桂: [68, 95, 484, 95, 196, 351, 68, 95] };
  const word = (b, ch, x, y, col) => GLYPH[ch].forEach((row, r) => { for (let c = 0; c < 9; c++) if ((row >> (8 - c)) & 1) b.p(x + c, y + r, col); });
  /** 过路的、看摊子的，画在铺子里头。 */
  const who = (look) => S.char(look).down[0];
  /** 蓝布棚：一条一条，边上一圈月牙。 */
  function cloth(b, x, y, w, h, a = '#e9edf0', c = '#4a6fa4') { K.awning(b, x, y, w, h, a, c); b.r(x, y, w, 1, '#ffffff'); }
  const kitchen = (f) => memo('kitchen:' + f, () => M.glass(() => {
    const W = 84, H = 60, b = Px.brush(W, H), F = PAL.fire;
    b.r(4, 18, 76, 30, '#54393a').r(4, 18, 76, 5, '#432c30'); glass.push([6, 22, 72, 16]);
    b.r(6, 23, 72, 1, WOODL); each([[10, 0], [16, 1], [64, 0], [70, 1]], (x, i) => b.r(x + 1, 24, 1, 3, '#d8c8b0').ell(x + 1.5, 31, 2.4, 5, i ? '#b4552c' : '#c86a38').p(x, 28, '#f0b070').r(x + 1, 36, 1, 2, '#e8a860'));      // 檐下挂着酱鸭、鱼
    b.put(who(A.LOOKS.guisao), 34, 21);
    for (const x of [1, 80]) b.r(x, 14, 3, 45, WOOD).r(x, 14, 1, 45, WOODL);
    b.r(3, 44, 78, 15, WALL).r(3, 44, 78, 2, '#ffffff').r(3, 46, 78, 1, WALLD).r(3, 56, 78, 3, STONE[1]).r(3, 47, 78, 1, '#e4ddd0');      // 白灰刷的大灶，画着一枝荷
    each([[12, 51], [70, 51]], (x, y) => b.r(x - 4, y - 1, 9, 7, '#43292c').ell(x + 0.5, y + 3, 3.6, 2.6, F[3]).ell(x + 0.5 + (f ? 1 : -1), y + 2.4, 2.4, 2.4, F[2]).ell(x + 0.5, y + 3, 1.2, 1.4, F[1]));
    b.ell(41, 52, 4, 1.6, '#7fae74').ell(40, 50.6, 2, 1.6, '#ee9ab0').line(43, 52, 46, 48, '#5f8f5a');
    b.ell(16, 43, 10, 3, '#3a3a46').ell(16, 42.4, 8.6, 2, '#e8dcb4').ell(14, 42, 4, 1, '#fff6dc').r(26, 41, 6, 1, WOODL);                                  // 大锅，奶白的汤
    for (let i = 0; i < 3; i++) b.r(58, 41 - i * 5, 18, 5, PALE).r(58, 41 - i * 5, 18, 1, '#fbe2b8').r(58, 44 - i * 5, 18, 1, WOODL).r(62, 42 - i * 5, 1, 2, WOODL).r(71, 42 - i * 5, 1, 2, WOODL);      // 一摞蒸笼
    each([[62, 26], [70, 24], [14, 38]], (x, y) => b.p(x + f, y, '#fff8e8').p(x + 1 - f, y - 2, '#fff8e8').p(x + f, y - 4, '#fff8e8'));
    slope(b, 0, 4, W, 13, { inset: 4 });
    b.r(62, 0, 8, 9, WALL).r(62, 0, 8, 1, STONE[1]).r(61, 0, 10, 2, SLATE[1]).r(68, 2, 2, 7, WALLD);
    b.r(34, 8, 15, 13, WOODD).r(35, 9, 13, 11, '#7a3228').r(35, 9, 13, 1, '#a84e3a'); word(b, '桂', 37, 11, GOLD);                                  // 匾
    return out(b);
  }));
  const bazaar = () => memo('bazaar', () => M.glass(() => {
    const W = 68, H = 56, b = Px.brush(W, H);
    b.r(4, 16, 60, 24, '#54393a').r(4, 16, 60, 4, '#432c30'); glass.push([6, 20, 56, 14]);
    b.r(6, 30, 56, 2, WOODL).r(6, 31, 56, 1, WOODD); each([[8, '#7a4a34'], [14, '#9a6a44'], [47, '#e8dcc8'], [53, '#5f8296'], [58, '#7a4a34']], (x, c) => jar(b, x + 2, 30, 2.6, c));
    b.put(who({ skin: 1, hair: 1, style: 'bun', shirtColor: '#c8584a', pantsColor: '#4a4458', apron: true, apronColor: '#dfe8f4', trim: '#f0e0c0' }), 26, 18);
    for (const x of [1, 64]) b.r(x, 12, 3, 43, WOOD).r(x, 12, 1, 43, WOODL);
    b.r(2, 40, 64, 15, WOOD).r(2, 40, 64, 2, PALE).r(2, 53, 64, 2, WOODD); for (let i = 0; i < 64; i += 9) b.r(2 + i, 42, 1, 11, WOODD);
    const flat = (x, w, c, l) => b.r(x, 38, w, 4, PALE).r(x, 41, w, 1, WOOD).r(x + 1, 36, w - 2, 3, c).r(x + 1, 36, w - 2, 1, l);
    flat(5, 13, '#fffaf0', '#ffffff'); b.r(9, 36, 1, 3, '#e4dccc').r(13, 36, 1, 3, '#e4dccc');                                      // 豆腐
    flat(21, 10, '#f0a030', '#ffd66a'); each([[23, 35], [26, 35], [28, 35]], (x, y) => b.p(x, y, '#ffe48a'));                         // 桂花
    flat(35, 11, '#c8794a', '#eeb080'); jar(b, 53, 41, 3.6, '#8a5238'); jar(b, 60, 41, 3.2, '#5a4a52'); b.r(51, 34, 4, 2, RED);
    cloth(b, 0, 6, W, 9);
    b.r(26, 0, 15, 13, WOODD).r(27, 1, 13, 11, '#f0ece0'); word(b, '市', 29, 3, INK);
    return out(b);
  }));
  /** 茶馆：楼下敞着，楼上一排窗，挑着茶旗。 */
  const teahouse = () => memo('tea', () => M.glass(() => {
    const W = 100, H = 68, b = Px.brush(W, H);
    plaster(b, 2, 20, 96, 48, 5); b.r(2, 20, 96, 16, WOOD).r(2, 20, 96, 1, WOODD);
    for (let i = 0; i < 6; i++) lattice(b, 7 + i * 15, 24, 12, 8);
    b.r(2, 34, 96, 3, WOODL).r(2, 36, 96, 1, WOODD);
    slope(b, 0, 37, W, 5, { ridge: false, inset: 1 });
    b.r(6, 44, 72, 23, '#4f3438'); glass.push([8, 46, 68, 16]);
    each([[14, '#b8c8d0'], [21, '#8fb0b8'], [28, '#d8d0b8'], [35, '#b8c8d0']], (x, c) => b.r(x, 50, 5, 3, c).r(x, 50, 5, 1, '#ffffff')); b.r(10, 53, 34, 1, WOODL);
    b.put(who({ skin: 1, hair: 0, style: 'short', shirtColor: '#7a9a8a', pants: 1, hat: 'band', hatColor: '#e8e4d8', apron: true }), 50, 44);
    b.r(8, 60, 68, 7, WOOD).r(8, 60, 68, 1, PALE).r(8, 66, 68, 1, WOODD); each([[16, 0], [30, 1], [66, 0]], (x) => b.ell(x, 58.6, 3, 2, '#5f8fa0').p(x + 3, 58, '#5f8fa0').p(x - 1, 57, '#a8d0d8'));
    for (const x of [5, 28, 52, 77]) b.r(x, 43, 2, 24, WOODD).r(x, 43, 1, 24, WOOD);
    lattice(b, 83, 48, 11, 9); slope(b, 0, 5, W, 14, { inset: 5 }); gable(b, 3, 7, 23, -1); gable(b, 97, 7, 23, 1);
    lamp(b, 17, 48, 3); lamp(b, 64, 48, 3);
    b.r(80, 36, 1, 28, WOODD).r(74, 40, 12, 18, '#4f8a6a').r(74, 40, 12, 1, '#a4d0a8').r(74, 57, 12, 1, GOLD).r(76, 44, 8, 1, WALL).r(78, 42, 1, 4, WALL).r(81, 42, 1, 4, WALL).r(80, 46, 1, 8, WALL).line(79, 46, 76, 49, WALL).line(80, 46, 83, 49, WALL).r(77, 50, 6, 1, WALL).p(78, 53, WALL).p(82, 53, WALL);      // 茶
    return out(b);
  }));
  const PAPERS = [['#e2583f', '#ffa07a', '#a8342a'], ['#4f8fc0', '#a4d0ea', '#33648f'], ['#f0b840', '#ffe49a', '#b8822a'], ['#5fa86a', '#b0dca0', '#3f7848'], ['#e88aa4', '#ffd0da', '#b45a78'], ['#8b6fc0', '#c8b4f0', '#5f4a90'], ['#f4ead2', '#ffffff', '#c8b48c']];
  /** 撑开的伞，从正面斜着看：一面弧，八根骨，底下一圈波浪边；art 是伞面上画什么。 */
  const parasol = (M.parasol = (b, cx, cy, r, v, art) => {
    const [c, l, d] = PAPERS[v % 7], h = Math.round(r * 0.72);
    for (let y = 0; y < h; y++) { const half = Math.round(r * Math.sqrt(1 - Math.pow(1 - (y + 0.6) / h, 2))); b.r(cx - half, cy - h + y, half * 2 + 1, 1, y < h * 0.3 ? l : c).r(cx + Math.round(half * 0.45), cy - h + y, Math.round(half * 0.55) + 1, 1, y < h * 0.3 ? c : d); }
    for (const u of [-1, -0.45, 0, 0.45, 1]) b.line(cx, cy - h, Math.round(cx + u * r), cy - 1, d);
    for (let x = -r; x <= r; x++) if ((x + r) % 4 < 2) b.p(cx + x, cy, d);
    b.r(cx, cy - h - 2, 1, 2, WOODD);
    if (art) each([[-r * 0.5, -h * 0.4], [r * 0.12, -h * 0.55], [r * 0.4, -h * 0.25]], (x, y) => b.r(Math.round(cx + x), Math.round(cy + y), 2, 2, v === 6 ? '#e88aa4' : '#fff6dc').p(Math.round(cx + x) + 2, Math.round(cy + y) + 1, '#6faa5a'));
  });
  M.PAPERS = PAPERS;
  const umbrellas = () => memo('umbs', () => M.glass(() => {
    const W = 100, H = 68, b = Px.brush(W, H);
    plaster(b, 2, 24, 96, 44, 9); b.r(6, 28, 88, 38, '#4f3438').r(6, 28, 88, 4, '#3f282e'); glass.push([10, 32, 80, 26]);
    each([[13, 6, 44], [13, 0, 60], [90, 5, 46], [89, 3, 62]], (x, v, y) => b.r(x, y - 14, 2, 15, PAPERS[v][0]).r(x, y - 14, 1, 15, PAPERS[v][1]).p(x, y + 1, WOODD).p(x + 1, y - 15, WOODD));      // 收着的，靠在两边
    each([[24, 50, 10, 1], [44, 46, 11, 0], [66, 50, 10, 2], [80, 44, 8, 4], [34, 40, 8, 6], [56, 39, 8, 3]], (x, y, r, v) => parasol(b, x, y, r, v, 1));                                      // 开成一片
    b.r(18, 58, 64, 9, WOOD).r(18, 58, 64, 1, PALE).r(18, 66, 64, 1, WOODD); each([[24, 6], [32, 0], [40, 3], [66, 5], [74, 1]], (x, v) => b.r(x, 55, 7, 3, PAPERS[v][0]).r(x, 55, 7, 1, PAPERS[v][1]));
    for (const x of [4, 93]) b.r(x, 26, 3, 41, WOOD).r(x, 26, 1, 41, WOODL);
    slope(b, 0, 5, W, 18, { inset: 5 }); gable(b, 3, 7, 28, -1); gable(b, 97, 7, 28, 1);
    b.r(37, 12, 27, 17, WOODD).r(38, 13, 25, 15, '#f0ece0').r(38, 13, 25, 1, '#ffffff'); parasol(b, 50, 22, 9, 0); b.r(50, 22, 1, 5, WOODD).r(48, 26, 2, 1, WOODD);                    // 招牌上就画一把伞
    b.r(84, 30, 1, 3, WOODD).r(79, 33, 12, 9, WOODL).r(79, 33, 12, 1, PALE).r(81, 35, 8, 1, INK).r(81, 37, 6, 1, INK).r(81, 39, 7, 1, INK);      // 牌子：明天的天
    return out(b);
  }));
  /** 地上撑开晾着的伞，从上头看一朵花似的。 */
  const spread = (v) => memo('spread:' + v, () => {
    const b = Px.brush(21, 17), [c, l, d] = PAPERS[v ? 4 : 1];
    b.ell(10.5, 14, 9, 2.6, 'rgba(40,24,50,.24)').ell(10.5, 8, 10, 7.4, d).ell(10.5, 7.4, 9.4, 6.8, c).ell(8.4, 5.4, 5, 3.2, l);
    each([[10, 0], [2, 3], [18, 3], [0, 8], [20, 8], [3, 13], [17, 13]], (x, y) => b.line(10, 7, x, y, d)); b.ell(10.5, 7.5, 1.6, 1.4, WOODD);
    each([[5, 9], [13, 10], [14, 4]], (x, y) => b.r(x, y, 2, 2, '#fff6dc').p(x + 2, y + 1, '#6faa5a'));
    return b.c;
  });

  // ---------- 树、街上的零碎 ----------
  /** 垂柳：一根歪脖子，一把一把往下垂的枝条，风一来一起往一边让。枝条细，不描边。f 0–3。 */
  const willow = (v, look, f) => memo(`willow:${v}:${look}:${f}`, () => {
    const W = 52, H = 62, a = Px.brush(W, H), q = tint(look).leaf, bare = look === 'snow', lean = [3, -3, 1][v], push = [0, 1, 2, 1][f], deep = dim(q[0], 0.35);
    for (let i = 0; i < 34; i++) { const x = Math.round(26 + lean * Math.sin(i / 11)), w = i > 26 ? 3 : i < 4 ? 8 - i : 4; a.r(x - (w >> 1), H - 1 - i, w, 1, '#6a4636').r(x - (w >> 1), H - 1 - i, 1, 1, '#a07a58').p(x + w - (w >> 1) - 1, H - 1 - i, '#4a2f2c'); if (i % 5 === 2) a.p(x, H - 1 - i, '#4a2f2c'); }
    a.line(26 + lean, 31, 14, 20, '#6a4636').line(27 + lean, 31, 39, 19, '#6a4636').line(27 + lean, 32, 39, 20, '#4a2f2c').line(26 + lean, 30, 26, 14, '#6a4636');
    if (!bare) {
      each([[26, 12, 14, 9], [15, 17, 10, 7], [38, 16, 10, 7]], (x, y, rx, ry) => a.ell(x, y, rx, ry, q[0]).ell(x - 1, y - 1.4, rx - 1.6, ry - 1.8, q[1]));
      for (let i = 0; i < 46; i++) { const x = 6 + hash2(i, v + 3) * 38, y = 4 + hash2(v + 5, i) * 14; if (Math.hypot((x - 26) / 19, (y - 13) / 10) < 0.95) a.r(x, y, 2 + i % 2, 1, q[y < 10 && x < 34 ? 2 : i % 3 ? 1 : 0]); }
    }
    const b = Px.brush(W + 2, H + 2).put(out(a), 0, 0);
    if (bare) each([[15, 20, 10], [26, 13, 12], [38, 19, 10], [27, 5, 3]], (x, y, n) => b.r(x - (n >> 1) + 1, y, n, 2, '#ffffff').r(x - (n >> 1) + 2, y + 2, n - 2, 1, '#c6d6e6'));
    for (let i = 0; i < 28; i++) {
      const k = i / 27, u = Math.abs(k - 0.5) * 2, x = 3 + k * 47, top = 9 + u * u * 9, gap = u < 0.24 ? 12 : 0, len = 24 + hash2(i, v) * 13 - gap - u * 4 + (i % 3) * 2;
      for (let j = bare ? 0 : 4; j < len; j++) {
        const t = j / len, px = Math.round(x + (k - 0.5) * 7 * Math.sin(t * 1.5) + push * t * t * 1.6), y = Math.round(top + j);
        if (y > H - 5) break;
        if (bare) { b.p(px, y, j % 6 === 5 ? '#f2f7fa' : ['#6f5a4c', '#8a7060', '#57463e'][i % 3]); continue; }
        b.p(px, y, t < 0.3 ? q[1] : t > 0.86 ? q[3] : q[i % 3 ? 2 : 1]).p(px + 1, y, j % 4 === 0 ? q[1] : i % 2 ? q[0] : deep); if (j % 5 === i % 5) b.p(px - 1, y, q[i % 2 ? 2 : 1]);
      }
    }
    return b.c;
  });
  /** 晾衣绳：衣裳、蓝印花布，风一来鼓起来。 */
  const line = (f) => memo('line:' + f, () => {
    const W = 68, H = 36, b = Px.brush(W, H);
    for (const x of [2, 63]) b.line(x, H - 1, x + 2, 2, WOOD).line(x + 3, H - 1, x + 1, 2, WOODD).line(x + 1, H - 1, x + 3, 2, WOODL);
    for (let x = 3; x < 65; x++) b.p(x, 4 + Math.round(2.4 * Math.sin((x - 3) / 62 * Math.PI)), '#d8ccb0');
    const hang = (x, w, h, c, o) => { for (let i = 0; i < w; i++) { const s = Math.round(Math.sin(i / 3 + f * 1.6)) , y = 6 + (x > 16 && x < 48 ? 1 : 0); b.r(x + i, y, 1, h + s, i % 5 === 4 ? dim(c, 0.18) : c).p(x + i, y, lit(c, 0.4)); } if (o) o(x); };
    hang(7, 12, 18, '#3f5f98', (x) => { for (let i = 0; i < 10; i++) b.r(x + 1 + (i * 5) % 10, 9 + i * 1.6, 2, 1, '#e4ecf6'); });
    hang(22, 10, 13, '#f4ead2'); b.r(20, 7, 3, 6, '#f4ead2').r(31, 7, 3, 6, '#f4ead2').r(26, 7, 2, 12, '#d8ccb0');
    hang(37, 9, 16, '#e08a92'); hang(49, 12, 19, '#3f5f98', (x) => { for (let i = 0; i < 5; i++) b.ell(x + 3 + (i % 2) * 6, 11 + i * 3, 1.6, 1.4, '#e4ecf6'); });
    return out(b);
  });
  /** 小橹：把一把小伞倒过来，坐在里头当船。 */
  const kid = (f) => memo('kid:' + f, () => {
    const b = Px.brush(26, 22), c = S.char(S.CAST[918]).down[0];
    b.ell(13, 16.6, 12, 4.6, '#a8542e').ell(13, 15.4, 12, 3.8, '#e8784a').ell(13, 14.6, 9.6, 2.6, '#8a3f28'); b.g.drawImage(c, 0, 0, 16, 17, 5, f ? 0 : 1, 16, 17);
    b.r(1, 15, 24, 2, '#f09a68'); for (let i = 2; i < 25; i += 5) b.r(i, 15, 1, 5, '#a8542e'); b.line(22, 14, 25, f ? 5 : 7, WOODL).line(3, 14, 0, f ? 9 : 6, WOODL);
    return out(b);
  });
  const table = (v) => memo('table:' + v, () => {
    if (v) { const b = Px.brush(16, 16); b.ell(8, 5, 7.6, 3.4, WOODL).ell(8, 4.4, 7, 2.8, PALE).r(3, 7, 2, 8, WOODD).r(11, 7, 2, 8, WOODD).r(5, 2, 4, 3, '#5f8fa0').p(9, 3, '#5f8fa0').r(10, 4, 3, 2, '#f4f0e6'); return out(b); }
    const b = Px.brush(34, 21);
    b.r(1, 14, 7, 2, WOODL).r(2, 16, 1, 4, WOODD).r(6, 16, 1, 4, WOODD).r(26, 14, 7, 2, WOODL).r(27, 16, 1, 4, WOODD).r(31, 16, 1, 4, WOODD);
    b.r(8, 7, 18, 3, PALE).r(7, 9, 20, 2, WOODL).r(8, 11, 2, 9, WOOD).r(24, 11, 2, 9, WOODD).r(12, 3, 5, 4, '#7a4a34').r(17, 4, 2, 1, '#7a4a34').r(12, 3, 5, 1, '#b07a5a').r(20, 5, 3, 2, '#f4f0e6').r(9, 6, 3, 2, '#e8dcc0').r(9, 6, 3, 1, '#ffffff').p(14, 1, '#fff8e8').p(15, 0, '#fff8e8');
    return out(b);
  });
  const well = () => memo('well', () => {
    const b = Px.brush(20, 22);
    b.ell(10, 16, 9, 5, STONE[2]).ell(10, 12, 9, 4.6, STONE[1]).ell(10, 11.4, 8.4, 3.8, STONE[0]).ell(10, 11.8, 5.6, 2.4, '#33535c').ell(9, 12.4, 3, 1, '#6fb0b0');
    each([[3, 15], [8, 18], [14, 17], [16, 14]], (x, y) => b.r(x, y, 3, 1, STONE[3])); b.r(13, 5, 6, 6, WOOD).r(13, 5, 6, 1, PALE).r(13, 8, 6, 1, PAL.iron).line(14, 5, 16, 1, '#d8c49a').line(18, 5, 16, 1, '#d8c49a').ell(4, 18, 3, 1.4, '#7fa66a');
    return out(b);
  });

  M.kit = { slope, gable, plaster, lattice, door, pot, tint, bough, who, WOOD, WOODD, WOODL, PALE, WALL, WALLD, STONE, SLATE, INK, RED, GOLD, kid, willow };

  // ---------- 路上、天上 ----------
  const ride = {
    sky: (b, hz, look) => { const q = tint(look); sky(b, b.w, hz + 2, q.sky); each([[0.16, 0.3, 14], [0.24, 0.38, 10], [0.68, 0.22, 15], [0.76, 0.3, 9]], (x, y, r) => puff(b, x * b.w, y * hz, r, '#ffffff', mix(q.sky[1], '#ffffff', 0.5))); },
    far: (b, hz, look) => {
      const q = tint(look), mist = mix(q.hill[1], q.sky[3], 0.6);
      hills(b, hz - 2, 26, q.hill[0], 1.2, hz + 10); hills(b, hz + 4, 18, q.hill[1], 3.1, hz + 12); pagoda(b, 172, hz + 2, look); hills(b, hz + 9, 9, q.hill[2], 5, hz + 16); b.r(0, hz + 11, b.w, 5, mist);
    },
    near: (b, hz, gy, look) => {
      const q = tint(look), y = gy - 4, ground = look === 'snow' ? '#e4ebf2' : q.hill[3];
      hills(b, hz + 16, 4, ground, 2, y, lit(ground, 0.3));
      for (const [v, x] of [[0, 30], [3, 158]]) { const c = bank(v); plant(b, look === 'snow' ? G.Objects.kit.snowed(c, 2) : c, x, y + 2); }
      plant(b, house(4, look), 98, y); each([[66, 0], [128, 1], [214, 2]], (x, v) => plant(b, willow(v, look, 0), x, y + 1));
      b.r(0, y, b.w, 3, STONE[0]).r(0, y + 3, b.w, 3, STONE[2]); for (let x = 0; x < b.w; x += 12) b.r(x, y, 1, 6, STONE[3]);
      river(b, gy - 1, look === 'snow' ? ['#c4e2ea', '#8abccb', '#5f98ac'] : ['#bfe6da', '#78bcb0', '#4f978f']);
    },
    weather: (g, W, H, t, k) => {                                      // 江南的路上总有几丝雨
      if (A.look(ID) === 'snow') return;
      g.fillStyle = `rgba(226,242,246,${(0.42 * k).toFixed(2)})`;
      for (let i = 0; i < 26; i++) { const x = G.wrap(hash2(i, 71) * W - t * 34, W), y = (hash2(i, 73) * H + t * (120 + 40 * hash2(i, 75))) % H; g.fillRect(Math.round(x), Math.round(y), 1, 4); }
    },
  };
  const house = (v, look) => { const c = HOUSES[v](); return look === 'snow' ? c.snow || (c.snow = G.Objects.kit.snowed(c, 2)) : c; };
  const sigh = (t, k) => [0, 1, 2, 1][Math.floor(t * 1.3 + k * 0.9) % 4];
  const CLERK = { skin: 1, hair: 1, style: 'bun', shirtColor: '#4a6aa0', pantsColor: '#33496e', print: { kind: 'calico', on: 'top', ink: '#dfe8f4' }, apron: true, apronColor: '#fff3dc' };
  const shop = () => built('shop', 84, 82, 40, (b, y, H) => {
    b.r(2, y + 13, 84, 2, WOODD).r(2, y + 13, 84, 1, WOODL); for (let i = 0; i < 4; i++) lattice(b, 9 + i * 20, y + 3, 13, 8);
    door(b, 56, H - 24, 13, 23, '#5a4a58'); lattice(b, 14, H - 22, 12, 11); lamp(b, 50, H - 18); b.r(34, H - 5, 14, 1, STONE[0]);
  }, { gable: true });

  const bed = (i) => ({ shallow: RIVERS[i].deep, mid: RIVERS[i].deep[1] });

  A.add(ID, {
    seasons: true, snow: { mphouse: 2, mpbank: 2, mpkitchen: 2, bazaar: 1, mpteahouse: 2, mpumbrellas: 2, mpwell: 1, mptable: 1, mpline: 1 },
    ground: {
      grass: ['#a6cc66', '#8bb857', '#72a14a', '#567f42'], tuft: '#4f8040', flowers: ['#fff8e8', '#ffd65a', '#f2a8b8', '#c8b4f0'], more: 0.92,
      dirt: ['#cbc8c4', '#b9b5b3', '#a19da0', '#7d7a84'], pebble: '#918d94', ...RIVERS[0],
      looks: {
        spring: { grass: ['#b8dc70', '#9cca5e', '#80b04e', '#5f8f46'], tuft: '#5c9446', flowers: ['#ffc4d4', '#fff8e8', '#ffd65a', '#f7a2bc'], more: 0.8 },
        summer: { grass: ['#8cc856', '#70ae48', '#599640', '#3f7a38'], tuft: '#377434' },
        autumn: { grass: ['#d0c668', '#bdb65a', '#a49f4e', '#7b7a3e'], tuft: '#8f8a3e', flowers: ['#e2602f', '#f0a03a', '#d2452c', '#f2c24a'], more: 0.8 },
        snow: { grass: ['#fbfdff', '#edf3f8', '#d9e4ee', '#b3c4d4'], tuft: '#a9b8c4', flowers: ['#ffffff', '#ffffff', '#e2483a', '#ffffff'], more: 0.95, dirt: ['#eceef2', '#dadde4', '#bfc3ce', '#9298a8'], pebble: '#a4a8b4', ...RIVERS[1] },
      },
      parts: [
        ...[[18, 13, 7, 2], [42, 13, 2, 2], [34, 22, 2, 2], [6, 32, 2, 2], [45, 22, 2, 2]].map((at) => ({ at, ...bed(0), looks: { snow: bed(1) } })),      // 桥底下，水一样深
        { at: [27, 26, 18, 14], shallow: ['#b4c496', '#93aa84', '#789274'], foam: '#d4dcae', looks: { snow: { shallow: ['#c4d0d0', '#a0b2b4', '#82989c'], foam: '#eef6fa' } } },      // 藕田：一汪泥水
      ],
    },
    sprites: {
      mphouse: (o) => HOUSES[o.v](), mpbank: (o) => bank(o.v), mpkitchen: (o, t) => kitchen(fire(t)), bazaar, mpteahouse: teahouse, mpumbrellas: umbrellas, mpopen: (o) => spread(o.v),
      mpwillow: (o, t, env) => willow(o.v, env.look, sigh(t, o.x)), mpline: (o, t) => line([0, 1, 2, 1][Math.floor(t * 1.6) % 4]), mpkid: (o, t) => kid(slow(t * 2, 1)), mptable: (o) => table(o.v), mpwell: well,
    },
    foot: { mpwillow: 9, mpkid: 0, mptable: 7 },
    horizon, rim, ride,
    shop: { house: shop, front: [5, 45, 78, 6, 9, 42], door: [57, 24], window: [15, 60], note: 36, clerk: CLERK },
    post: { lamp: '#ffd890', foot: STONE[1], cap: (b) => b.r(3, 4, 9, 2, SLATE[1]).r(3, 4, 9, 1, SLATE[3]).r(5, 2, 5, 2, SLATE[2]).p(2, 3, SLATE[1]).p(12, 3, SLATE[1]) },
    cart: (b) => {                                                 // 回村的船：乌篷，船头一盏灯
      for (let y = 0; y < 11; y++) { const k = y / 10, x0 = Math.round(1 + 6 * k * k), x1 = Math.round(43 - 6 * k * k); b.r(x0, 25 + y, x1 - x0, 1, y < 2 ? WOODL : y < 7 ? WOOD : WOODD); }
      for (let i = 0; i < 24; i++) { const k = (i - 11.5) / 12, h = Math.round(13 * Math.sqrt(1 - k * k)); b.r(11 + i, 25 - h, 1, h, i % 6 === 5 ? '#33343c' : i > 17 ? '#3f4048' : '#54565e').p(11 + i, 25 - h, '#8a8c92'); }
      b.r(13, 18, 4, 7, '#2a2a32').line(39, 24, 41, 6, WOOD).line(40, 24, 42, 6, WOODD).r(5, 13, 1, 12, WOODD).r(2, 13, 4, 1, WOODD); lamp(b, 2, 18, 3);
    },
    card: (look) => ({ from: 250, sky: tint(look).sky[0], under: tint(look).hill[2], ground: look === 'snow' ? '#dadde4' : '#b9b5b3', put: (at) => { at(house(1, look), 34, 84); at(willow(1, look, 0), 88, 85); at(umbrellas(), 134, 84); } }),
    smoke: [[156, 78, 34], [604, 52, 26], [462, 50, 24]],
    song: 'oldbridge',
    sounds: {
      oldbridge: (_, { run }) => run([587, 659, 784, 880, 784, 659, 587, 440, 494, 587], 'triangle', 0.24, 1.1, 0.07),      // 到了：一段小调，像隔着水听见的
      quack: (n, { tone }) => { for (let i = 0; i < (n || 1); i++) tone('sawtooth', 460 - 40 * (i % 3), 250, 0.1, 0.045, i * 0.11); },
      mpbell: (_, { tone }) => { for (const [f, d, v] of [[98, 6, 0.2], [147, 5, 0.09], [233, 3.4, 0.06], [349, 1.6, 0.03]]) tone('sine', f, f * 0.995, d, v); },      // 寺里那口大钟，嗡嗡地拖很远
      mpcount: (n, { tone }) => { const f = [523, 587, 659, 784, 880, 1047, 1175, 1319][n - 1] || 523; tone('sine', f, f, 1.5, 0.07); tone('triangle', f * 2, f * 2, 0.5, 0.02); },      // 数一盏，高一个音
      mpecho: (_, { tone }) => { for (let i = 0; i < 3; i++) tone('triangle', 330, 294, 0.3, 0.06 / (i + 1), i * 0.34); },
    },
    gallery: () => [
      ...HOUSES.map((_, v) => ['人家', house(v, '')]), ...[0, 1, 2, 3].map((v) => ['对岸人家', bank(v)]), ['灶上', kitchen(0)], ['市集', bazaar()], ['茶馆', teahouse()], ['伞铺', umbrellas()], ['晾着的伞', spread(0)], ['晾着的伞', spread(1)],
      ...['spring', 'summer', 'autumn', 'snow'].flatMap((l) => [0, 1, 2].map((v) => ['垂柳', willow(v, l, 0)])), ['晾衣绳', line(0)], ['小橹', kid(0)], ['茶桌', table(0)], ['小桌', table(1)], ['井', well()],
    ],
  });
})(globalThis.G = globalThis.G || {});
