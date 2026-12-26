// 彩头铺面板里的画：那张大图（家具摆在自己屋里、衣裳穿在身上、摆设搁进大堂），一袋一袋的彩头袋，四种相框的小样。规则在 places/prize.js，开了局才下载。
(function (G) {
  'use strict';

  const V = (G.PrizeArt = {});
  const { Px, PAL, Sprites: S, DecorArt: A, TILE } = G, { lit, dim } = G.Color, memo = Px.memo();
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = A.kit.LIT.WOODL, GOLD = '#ffd24a', GOLDD = '#c8902a';

  // ---------- 彩头袋 ----------

  const CLOTH = { timber: '#a8744a', deep: '#4a6cb0', lobster: '#cc4a3c', trout: '#dba03c', reef: '#3f9a94', spices: '#d8743a', grain: '#cdb27a', sea: '#5a9ac8', seed: '#6fa84a' }, FAR = '#8a64b0';
  const SAG = [7, 8, 10, 12, 13, 14, 15, 16, 16, 17, 17, 18, 18, 18, 18, 18, 18, 18, 17, 17, 16, 15, 12];      // 袋身一行行有多宽（一半）：上头收着口，底下坠着
  /** 扎着口的布袋，当中一块补丁上绣着里头头一样东西。gold：扎的是金绳，边上插着一支签。 */
  V.bag = (id, item, gold) => memo(`bag:${id}:${item}:${gold ? 1 : 0}`, () => {
    const b = Px.brush(40, 44), c = CLOTH[id] || FAR, hi = lit(c, 0.3), lo = dim(c, 0.2), rope = gold ? GOLD : '#fff3d6', knot = gold ? GOLDD : '#d8604a';
    if (gold) b.r(29, 1, 3, 16, '#f2dca8').r(29, 1, 1, 16, '#fff6d8').r(29, 1, 3, 5, '#d8403a').r(29, 2, 3, 1, GOLD);                                // 一支签
    for (const [x, y, w] of [[9, 7, 4], [12, 4, 5], [17, 5, 4], [20, 3, 5], [25, 5, 4], [28, 8, 3]]) b.r(x, y, w, 12 - y, c).r(x, y, w, 1, hi).r(x + w - 1, y + 1, 1, 11 - y, lo);      // 袋口的褶
    b.r(12, 11, 16, 2, lo).r(14, 13, 12, 5, c);
    SAG.forEach((n, i) => { const y = 18 + i, k = Math.max(2, n >> 2); b.r(20 - n, y, n * 2, 1, i > 20 ? lo : c).r(20 + n - k, y, k, 1, lo); if (i > 2 && i < 15) b.r(22 - n, y, i < 9 ? 3 : 2, 1, hi); });
    for (const [x, n, q] of [[15, 6, -1], [19, 4, 0], [24, 6, 1]]) for (let i = 0; i < n; i++) b.p(x + Math.round(i * q * 0.5), 18 + i, lo);      // 扎口底下的褶子
    b.r(13, 14, 14, 3, rope).r(13, 16, 14, 1, dim(rope, 0.22)).ell(15, 19, 3.4, 2, rope).ell(25, 19, 3.4, 2, rope).ell(15, 19, 1.8, 0.8, lo).ell(25, 19, 1.8, 0.8, lo).r(18, 14, 4, 5, knot).r(18, 14, 4, 1, lit(knot, 0.4));
    b.ell(20, 31, 9.6, 9, '#fffaf0'); for (let i = 0; i < 16; i++) b.p(20 + Math.cos(i * 0.3927) * 8.2, 31 + Math.sin(i * 0.3927) * 7.6, '#d8c4a0');      // 补丁，一圈针脚
    return Px.brush(42, 46).put(Px.out(b), 0, 0).put(G.Icons.get(item), 13, 24).c;
  });

  // ---------- 相框 ----------

  const PLUM = ['.p.', 'pyp', '.p.'], FLAKE = ['w.w.w', '.www.', 'ww.ww', '.www.', 'w.w.w'];
  // 画边一圈的颜色，四角的花样：[画什么, 左, 上]
  const TRIM = {
    gui: ['#e8a83a', '#fff3cc', (b) => {
      for (const [x, y, k] of [[3, 3, 1], [50, 34, -1]]) for (const [i, j] of [[0, 4], [5, 0], [9, 3]]) b.ell(x + i * k, y + j, 3, 1.8, '#4f8a4a').ell(x + i * k - 0.6, y + j - 0.5, 1.8, 0.9, '#8fc46a');
      for (const [x, y] of [[4, 5], [8, 3], [12, 5], [3, 9], [7, 7], [49, 36], [45, 38], [41, 36], [50, 32], [46, 34]]) b.p(x, y, GOLD).p(x + 1, y, GOLD).p(x, y + 1, '#f0a020').p(x + 1, y - 1, '#fff0a0');
    }],
    xue: ['#8fc0e0', '#eef8ff', (b) => {
      const at = (x, y) => b.put(Px.map(FLAKE, { w: '#6fb0dc' }), x, y); at(2, 2); at(46, 33); at(47, 4); at(3, 32);
      b.r(0, 0, 54, 1, '#ffffff').r(6, 1, 15, 1, '#ffffff').r(30, 1, 11, 1, '#ffffff').r(9, 2, 5, 1, '#ffffff');
    }],
    tao: ['#ee8fa8', '#fff0f2', (b) => {
      b.line(0, 10, 14, 2, '#8a5a48').line(5, 7, 6, 2, '#8a5a48').line(53, 30, 38, 39, '#8a5a48');
      for (const [x, y] of [[3, 7], [8, 3], [13, 0], [5, 0], [48, 31], [43, 35], [37, 37], [49, 36]]) b.put(Px.map(PLUM, { p: '#f58aa8', y: GOLD }), x, y);
    }],
    he: ['#6fae62', '#f1fae4', (b) => {
      b.ell(7, 36, 7.4, 4.6, '#3f7f4c').ell(6.4, 35.4, 6, 3.6, '#6fb55a').ell(4.6, 34.4, 2.6, 1.3, '#a8d88a').line(7, 36, 12, 34, '#3f7f4c').line(7, 36, 4, 39, '#3f7f4c');
      b.ell(47, 5, 5.4, 3.4, '#3f7f4c').ell(46.6, 4.6, 4.4, 2.6, '#6fb55a').line(49, 40, 49, 32, '#4f8a4a').ell(49, 31, 2.6, 3.6, '#f29ab0').ell(48.4, 31, 1.4, 3, '#ffd4de').p(49, 27, '#f29ab0');
    }],
  };
  /** 一张照好的画，镶着这种边；里头是她（他在家，两个人）站在海边。 */
  V.frame = (id, s) => {
    const two = G.Zhou.home(s), her = S.her(s), key = JSON.stringify([her, two && S.him(s)]);
    return memo(`frame:${id}:${key}`, () => {
      const b = Px.brush(54, 44), [edge, paper, motif] = TRIM[id] || TRIM.gui, at = (look, x) => b.g.drawImage(S.char(look).down[0], 0, 0, S.CHAR_AX * 2, 22, x, 12, S.CHAR_AX * 2, 22);
      b.r(0, 0, 54, 44, edge).r(1, 1, 52, 42, paper).r(6, 5, 42, 30, edge);
      for (let y = 0; y < 14; y++) b.r(7, 6 + y, 40, 1, G.Color.mix('#bfe6f2', '#fdeccb', y / 14));
      b.r(7, 20, 40, 6, '#5fb0c8').r(7, 20, 40, 1, '#e8fbff').r(12, 22, 6, 1, '#a8dcea').r(34, 23, 7, 1, '#a8dcea').r(7, 26, 40, 8, '#f0dca8').r(7, 26, 40, 1, '#fff3d0').ell(38, 11, 3, 3, '#fff6cc');
      if (two) { at(her, 13); at(S.him(s), 26); } else at(her, 20);
      b.r(20, 38, 14, 1, dim(paper, 0.3)).r(23, 40, 8, 1, dim(paper, 0.2));
      motif(b);
      return Px.out(b);
    });
  };

  // ---------- 大图 ----------
  // 画布多大（画里的像素）；小的东西凑近看，画面小几倍、放大几倍，一格还是一格
  V.W = 96; V.H = 84;
  /** 凑近几倍看：人三倍，手里拿着东西的两倍（荷叶高过头顶），小件两倍，大件一倍，相框正好满满一张。 */
  V.near = (toy) => {
    if (toy.kind === 'wear' || toy.kind === 'his') return toy.kind === 'his' && G.HIS[toy.id].kind === 'hold' ? 2 : 3;
    if (toy.kind === 'frame') return 1.5;
    const c = piece(G.state, toy, 0);
    return c && c.width <= 40 && c.height <= 40 ? 2 : 1;
  };
  const piece = (s, toy, time) => (toy.kind === 'hall' ? G.BazaarUI.piece(s, toy.id, time) : A.draw(toy.id, 0, 0, s));

  /** 屋里的一角：墙和地板 y 那行分开。家具的那张照她眼下用的墙纸、地板画，摆回去就是这样。 */
  const corner = (w, h, y, paper, board) => memo(`corner:${w}:${h}:${y}:${paper}:${board}`, () => {
    const b = Px.brush(w, h), rail = Math.min(12, y >> 2);
    (A.BOARDS[board] || G.Room.PINE)((x, q, rw, rh, c) => b.r(x, q - 32 + y, rw, rh, c), 0, w, Math.ceil((h - y) / 8));
    (A.PAPERS[paper] || G.Room.LIME)((x, q, rw, rh, c) => b.r(x, q, rw, Math.min(rh, y - q), c), 0, w, 0, y - 1, 1);
    b.r(0, y - rail, w, rail, '#c08a54'); for (let x = 3; x < w; x += 7) b.r(x, y - rail, 1, rail, '#a0703f').r(x + 1, y - rail, 1, rail, '#d3a06a');
    return b.r(0, y - rail - 2, w, 2, WOODL).r(0, y - rail - 2, w, 1, '#ecc48a').r(0, y - 2, w, 2, WOODD).r(0, y, w, 2, 'rgba(58,36,52,0.2)').c;
  });
  /** 点着灯看：四周暗下来，灯那儿亮着一圈；熄了就都暗着。 */
  function dusk(g, w, h, x, y, r) {
    const q = r ? g.createRadialGradient(x, y, 1, x, y, r) : '#7f74a8';
    if (r) for (const [at, c] of [[0, '#fffbe8'], [0.4, '#ffe2a8'], [0.75, '#b89ab0'], [1, '#7f74a8']]) q.addColorStop(at, c);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = q; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  }

  /** 边上站着她，看得出那样东西有多大。 */
  const beside = (g, w, h, s, dir) => g.drawImage(S.char(S.her(s))[dir][0], 4, h - 7 - S.CHAR_AY);
  /** 家具：摆在自己屋里，坐得下人的坐着她（他在家，两个人）。toy.o 当它就在屋里摆着。 */
  function furn(g, w, h, s, toy, time) {
    const { o } = toy, f = G.FURNITURE[o.id], hung = o.on === 'wall', y = hung ? h - 6 : Math.round(h * 0.58), env = { state: s, time, who: '' };
    g.drawImage(corner(w, h, y, s.home.wall, s.home.board), 0, 0);
    if (hung) { const { c } = A.sprite(o, env); g.drawImage(c, (w - c.width) >> 1, Math.round(h * 0.42 - c.height / 2)); return; }
    const dx = Math.round(w / 2 - o.w * TILE / 2), dy = h - 5 - o.h * TILE, list = [A.sprite(o, env)];
    if (f.use === 'sit') for (const mate of f.seats > 1 && G.Zhou.home(s) ? [false, true] : [false]) {
      const look = mate ? S.him(s) : S.her(s), q = A.seat(o, time, look);
      list.push({ c: S.char(look)[q.dir][0], x: Math.round(q.x - S.CHAR_AX), y: Math.round(q.y - S.CHAR_AY), sort: q.sort }); if (q.over) list.push(q.over);
    }
    list.sort((a, b) => a.sort - b.sort);
    for (const q of list) g.drawImage(q.c, dx + q.x, dy + q.y);
    if (h === V.H && f.use !== 'sit') beside(g, w, h, s, 'right');
    if (f.lamp) dusk(g, w, h, w / 2, dy + o.h * TILE - f.tall * 0.6, o.put.off ? 0 : f.lamp * 0.86);
  }
  let up = 0;                              // 碰了一下，蹦起来几个像素（家具自己有动静，不蹦）
  /** 试衣裳的地方：衣橱跟前那块地毯；退远一点看的，是屋里的一角。 */
  const stage = (g, w, h) => { if (w > G.WearArt.W) g.drawImage(corner(w, h, h - 16, G.state.home.wall, G.state.home.board), 0, 0); else g.drawImage(G.WearArt.stage(), 0, h - G.WearArt.H); };
  /** 穿在身上、拿在手里：慢慢转着身。look 是她或者他的样子。 */
  function worn(g, w, h, look, time) {
    const side = ['down', 'right', 'up', 'left'][Math.floor(time / 0.9) % 4], step = [0, 1, 0, 2][Math.floor(time * 5) % 4], x = w / 2 - S.CHAR_AX, y = h - 5 - S.CHAR_AY - up;
    stage(g, w, h);
    g.fillStyle = 'rgba(58,36,52,0.22)'; g.fillRect(w / 2 - 6, h - 6, 12, 2);
    if (S.figure) S.figure(g, look, side, step, x, y); else g.drawImage(S.char(look)[side][step], x, y);      // figure 连手里拿的一起画
  }
  /** 他还没回来：叠好了搁在包袱皮上。 */
  function folded(g, w, h, id) {
    stage(g, w, h);
    const b = Px.brush(24, 12), c = '#4a6cb0';
    b.r(1, 6, 22, 4, WOOD).r(1, 6, 22, 1, WOODL).r(3, 10, 2, 2, WOODD).r(19, 10, 2, 2, WOODD).r(3, 2, 18, 4, c).r(3, 2, 18, 1, lit(c, 0.4)).r(5, 5, 14, 1, dim(c, 0.3)).p(1, 5, c).p(22, 5, c);
    g.drawImage(Px.out(b), w / 2 - 13, h - 17);
    if (G.Icons.has('zhou_' + id)) { const c = G.Icons.get('zhou_' + id); g.drawImage(c, (w - c.width) >> 1, h - (G.HIS[id].kind === 'hat' ? 11 : 12) - c.height - up); }
  }
  /** 大堂里的一角：摆设搁在墙跟前，挂的挂在墙上。 */
  function hall(g, w, h, s, toy, time) {
    const c = piece(s, toy, time), y = Math.round(h * 0.58), high = c.width > 60;
    g.drawImage(corner(w, h, y, '', ''), 0, 0);
    g.drawImage(c, (w - c.width) >> 1, (high ? Math.round(y * 0.36 - c.height / 2) : h - 5 - c.height) - up);
    if (h === V.H) beside(g, w, h, s, high ? 'up' : 'right');
  }

  const HOP = 0.36;
  /** 把看中的那样画到大图上。toy 是 { id, kind, t 刚碰过几秒, o 家具当它摆着的样子 }；画布是 V.W × V.H 缩小 near 倍。 */
  V.scene = (g, w, h, s, toy, time) => {
    const { id, kind } = toy;
    up = toy.t < HOP ? Math.round(Math.sin(toy.t / HOP * Math.PI) * 4) : 0;
    if (kind === 'furn') furn(g, w, h, s, toy, time);
    else if (kind === 'hall') hall(g, w, h, s, toy, time);
    else if (kind === 'wear') worn(g, w, h, G.HATS[id] ? S.dressed(s, s.bazaar.wear, id) : S.dressed(s, id, s.wear.hat), time);
    else if (kind === 'frame') { const c = V.frame(id, s); g.drawImage(corner(w, h, h + 14, '', ''), 0, 0); g.drawImage(c, (w - c.width) >> 1, ((h - c.height) >> 1) - up); }
    else if (!G.Zhou.home(s)) folded(g, w, h, id);
    else { const [robe, hat, hold] = G.Zhou.on(s); worn(g, w, h, S.him(s, G.HIS[id].kind === 'hat' ? [robe, id, hold] : [robe, hat, id]), time); }
  };
  /** 货架上的小图：一张画布。 */
  V.pic = (s, g) => (g.kind === 'furn' ? A.draw(g.id, 0, 0, s) : g.kind === 'hall' ? piece(s, g, 0) : g.kind === 'frame' ? V.frame(g.id, s)
    : g.kind === 'wear' ? (G.HATS[g.id] ? G.WearArt.head(s, g.id) : S.char(S.dressed(s, g.id)).down[0]) : G.Icons.has('zhou_' + g.id) ? G.Icons.get('zhou_' + g.id) : S.char(S.him(s)).down[0]);
})(globalThis.G = globalThis.G || {});
