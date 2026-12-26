// 画像先生来的那一段戏：小馆门口支起的画架、递过来的头一张、那本空册子；还有中秋回家路上翻开册子的一站。台词在 story/albumlore.js。
// 画法和零件同 scenery.js；递过来的那张就是相册自己的画（art/albumframe.js）。跟着晚到的那一批下载，等它到了这段戏才开讲。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, S = G.Sprites, PAL = G.PAL, A = G.AlbumArt, HER = G.Story.HER, HIM = G.Story.HIM, MAN = '画像先生';
  const { still, part, fade, ridge, treeAt, bank, shop, pole, lay, ease, out, cast, since } = G.Scenery.kit, { hash2, clamp, wrap } = G;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PAPER = '#fbf3df';
  const { put } = cast();
  const SKY = ['#5aaee4', '#86c8ee', '#b4def0', '#e0f0ea', '#fbeecb'], GRASS = { spring: '#8ec86a', summer: '#6cb558', autumn: '#b8a04e', snow: '#e8f0f8' };

  // ---------- 零件 ----------
  /** 画架，纸朝着右边：看得见板子的背面，和夹在上头的那张纸的边。 */
  const easel = () => part('album:easel', () => {
    const b = Px.brush(20, 30);
    b.line(6, 14, 1, 29, WOODD).line(7, 14, 2, 29, WOOD).line(13, 14, 18, 29, WOODD).line(12, 14, 17, 29, WOOD).line(10, 2, 9, 29, WOODD);
    for (let y = 0; y < 18; y++) { const x = 5 + Math.round((17 - y) * 0.24); b.r(x, 2 + y, 7, 1, y % 6 === 5 ? WOODD : WOOD).r(x, 2 + y, 1, 1, WOODL).r(x + 7, 2 + y, 2, 1, y < 2 || y > 15 ? WOODD : PAPER); }
    return out(b.r(3, 19, 13, 2, WOODL).r(3, 21, 13, 1, WOODD));
  });
  /** 他那口箱子：开着盖，插着几卷画、一把伞。 */
  const chest = () => part('album:chest', () => {
    const b = Px.brush(22, 22);
    for (const [x, h, c] of [[3, 9, PAPER], [7, 12, '#e8c88a'], [11, 8, PAPER], [15, 13, '#8fc0b0']]) b.r(x, 11 - h, 3, h + 2, c).r(x + 2, 11 - h, 1, h + 2, C.dim(c, 0.2)).r(x, 11 - h, 3, 1, '#c8503a');
    return out(b.r(0, 11, 22, 10, '#8f5a3a').r(0, 11, 22, 2, '#c08050').r(0, 20, 22, 1, '#5a3428').r(9, 13, 4, 3, '#f2c84a').r(0, 13, 1, 7, '#b87848'));
  });
  const stool = () => part('album:stool', () => out(Px.brush(12, 8).r(0, 0, 12, 3, WOODL).r(0, 2, 12, 1, WOODD).r(1, 3, 2, 5, WOOD).r(9, 3, 2, 5, WOODD)));
  const teacup = () => part('album:tea', () => out(Px.brush(7, 5).r(0, 0, 7, 3, '#fff8e8').r(1, 3, 5, 2, '#e4d4b4').r(1, 0, 5, 1, '#a8c46a')));
  /**
   * 他在画架后头：蹲着画几笔，探出头来看一眼，手边一盏茶冒着气。(x, y) 是画架脚底，t 第几秒。
   * o = { up 正说着话，身子抬一格; rest 画好了，站起来了; tea 不摆茶凳就给 false }。留影那一页旁边也是他（ui/albumpage.js）。
   */
  A.painter = (g, x, y, t, o) => {
    const { up, rest, tea } = o || {}, man = x + 16, look = S.char(G.DayLore.CAST.painter.look);
    if (rest) g.drawImage(look.left[0], man - 8, y - 23 - (Math.sin(t * 2.1) > 0.4 ? 1 : 0));
    else {      // 蹲着：身子短一截
      g.drawImage(look.left[0], 0, 0, 16, 16, man - 8, y - 18 - (up ? 1 : 0), 16, 16); g.drawImage(look.left[0], 0, 20, 16, 4, man - 8, y - 3, 16, 4);
      const stroke = t % 5 < 3.4 ? Math.round(Math.sin(t * 6) * 2) : 0;
      g.fillStyle = WOODD; g.fillRect(man - 9, y - 12 + stroke, 4, 1); g.fillStyle = '#4a4058'; g.fillRect(man - 11, y - 12 + stroke, 2, 1);
    }
    g.drawImage(easel(), x - 10, y - 30);
    g.drawImage(chest(), man + 8, y - 20);
    if (tea === false) return;
    g.drawImage(stool(), x - 27, y - 7); g.drawImage(teacup(), x - 24, y - 13);
    for (let i = 0; i < 3; i++) { const k = wrap(t * 0.32 + i / 3, 1); g.globalAlpha = 0.5 * Math.sin(k * Math.PI); g.fillStyle = '#ffffff'; g.fillRect(Math.round(x - 20 + Math.sin(t * 1.4 + i * 2) * 2), Math.round(y - 14 - k * 12), 2, 2); }
    g.globalAlpha = 1;
  };
  /** 摊开的册子，w 宽 h 高；fill(b, x, y, w, h, 第几面) 往两面上画。turn 是正翻着的那一页：0 平在右边，1 翻到了左边。 */
  function book(w, h, fill, turn) {
    const b = Px.brush(w, h), half = (w >> 1) - 3;
    b.r(0, 0, w, h, '#a8332e').r(0, 0, w, 1, '#d8604a').r(0, h - 1, w, 1, '#6a1a20');
    for (const k of [0, 1]) { const x = k ? (w >> 1) : 3; b.r(x, 3, half, h - 6, PAPER).r(k ? x : x + half - 4, 3, 4, h - 6, '#e8d8b4').r(k ? x + half : x - 1, 4, 1, h - 7, '#d8c49a').r(x, h - 4, half, 1, '#d8c49a'); fill(b, x + (k ? 5 : 2), 6, half - 8, h - 13, k); }
    if (turn > 0 && turn < 1) {
      const e = Math.cos(turn * Math.PI), n = Math.max(1, Math.round(Math.abs(e) * half)), lift = Math.round(Math.sin(turn * Math.PI) * 5);
      for (let i = 0; i < n; i++) { const x = (w >> 1) + (e > 0 ? i : -i - 1), up = Math.round(lift * i / n); b.r(x, 3 - up, 1, h - 6, i > n - 3 ? '#fffdf4' : e > 0 ? '#fff8e6' : '#efe0bc'); }
    }
    return b.r(w >> 1, 2, 1, h - 4, '#b89a6a').c;
  }
  /** 空着的一格：淡淡一圈虚线。 */
  const cell = (b, x, y, w, h) => { for (let i = 0; i < w; i++) if (i % 4 < 2) b.p(x + i, y, '#c8b080').p(x + i, y + h - 1, '#c8b080'); for (let j = 0; j < h; j++) if (j % 4 < 2) b.p(x, y + j, '#c8b080').p(x + w - 1, y + j, '#c8b080'); };
  /** 递到眼前看：后头暗下来，东西从手里那儿升到正当中，越近越大。k 从 0 到 1，(x0, y0) 是从哪儿递过来的。 */
  function show(g, W, H, c, k, x0, y0) {
    if (k <= 0) return;
    const { gy } = lay(W, H), e = ease(k), w = Math.round(c.width * (0.2 + 0.8 * e)), h = Math.round(c.height * (0.2 + 0.8 * e)), x = x0 + (W / 2 - x0) * e, y = y0 + (Math.max(c.height / 2 + 3, (gy + 6) / 2) - y0) * e;
    g.fillStyle = `rgba(24,16,38,${(0.5 * e).toFixed(2)})`; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(20,10,30,.35)'; g.fillRect(Math.round(x - w / 2) + 2, Math.round(y - h / 2) + 3, w, h);
    g.drawImage(c, 0, 0, c.width, c.height, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }

  const PICS = {
    albumeasel(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, s = v.s, both = G.Zhou.home(s), look = G.Year.look(s) || 'autumn', cx = W >> 1, u = Math.min(1, W / 190), at = (x) => Math.round(cx + x * u);
      g.drawImage(still(`album:front:${look}:${s.buildings.restaurant}`, W, H, (b) => {
        const hz = gy - 20, grass = GRASS[look] || GRASS.autumn, snow = look === 'snow';
        fade(b, 0, hz + 6, SKY);
        for (const [x, y, r] of [[0.12, 0.22, 8], [0.18, 0.16, 6], [0.8, 0.3, 9], [0.88, 0.24, 7]]) b.ell(W * x, hz * y, r * 1.7, r * 0.6, '#ffffff').ell(W * x, hz * y + 2, r * 1.5, r * 0.4, '#e4f0f6');
        ridge(b, hz + 6, hz * 0.3, snow ? '#b8cce0' : '#8fb8a4', 2.2, gy);
        for (let i = 0, x = -4; x < W + 16; x += 22, i++) if (Math.abs(x - cx) > 36) treeAt(b, i % 3 === 0 ? 2 : i % 2, look, x, gy - 7);
        bank(b, 0, W, gy - 8, H, grass);
        b.r(0, gy, W, 17, snow ? '#cfd8e4' : '#d8b080').r(0, gy - 1, W, 1, snow ? '#ffffff' : '#ecd0a0').r(0, gy + 17, W, 1, snow ? '#a8b8cc' : '#a87c50');
        for (let i = 0; i < W / 5; i++) b.r(hash2(i, 4) * W, gy + 2 + hash2(i, 5) * 13, 3, 1, snow ? '#e8eef6' : '#c49868');
        const c = shop(s.buildings.restaurant);
        b.put(c, Math.round(cx - c.width / 2), gy - c.height);
        if (snow) for (let x = 0; x < c.width; x++) { const cg = c.getContext('2d').getImageData(x, 0, 1, c.height).data; let y = 0; while (y < c.height && !cg[y * 4 + 3]) y++; if (y < c.height) b.r(Math.round(cx - c.width / 2) + x, gy - c.height + y - 1, 1, 3, '#ffffff'); }
        return b.c;
      }), 0, 0);
      const hers = at(both ? -58 : -40), his = at(-34), ex = at(26), man = ex + 16, y = gy + 12;
      put(g, v, HER, 'right', hers, y);
      if (both) { put(g, v, HIM, 'right', his, y); g.drawImage(stool(), his - 1, y - 13 - (v.who === HIM && v.lt < 0.2 ? 1 : 0)); }
      A.painter(g, ex, y, t, { up: v.who === MAN && v.lt < 0.24, tea: !both || u > 0.8 });
      if (look === 'snow') { g.fillStyle = '#ffffff'; for (let i = 0; i < W / 7; i++) g.fillRect(Math.round(wrap(hash2(i, 21) * W + Math.sin(t * 0.7 + i) * 5, W)), Math.round(wrap(hash2(i, 22) * H + t * (7 + i % 5), H * 0.68)), 1 + (i % 4 ? 0 : 1), 1 + (i % 4 ? 0 : 1)); }
      const paper = since(v, 'paper'), open = since(v, 'book'), w = Math.min(W - 10, 128), h = Math.min(gy + 2, Math.round(w * (H > W ? 1 : 0.68)));
      if (paper >= 0 && open < 0.5) {
        const m = v.mem, c = m.sheet || (m.sheet = Px.make(w, h)), pic = m.pic || (m.pic = Object.assign(G.Album.sketch(s, 'door', {}), { at: clamp(s.clock, 7.6, 16) }));
        A.photo(c.getContext('2d'), w, h, 'door', pic, t, 0);
        show(g, W, H, c, open < 0 ? paper / 0.7 : 1 - open / 0.5, man - 8, y - 14);
      }
      if (open >= 0.3) { const n = (open - 1.4) / 0.62; show(g, W, H, book(Math.min(W - 8, 124), Math.min(gy - 2, 74), cell, n > 0 && n < 5 ? n % 1 : 0), (open - 0.3) / 0.6, man + 14, y - 8); }
    },
  };

  /** 回家路上那一站：路边支着他的画架，册子摊开着，一面一张，张张空着半边。 */
  const STOPS = {
    album(g, x, y, t, s) {
      const ids = G.Album.IDS.filter((id) => s.album.pics[id]).sort((a, b) => s.album.pics[b].day - s.album.pics[a].day), c = part(`album:open:${ids.slice(0, 2)}`, () => book(78, 34, (b, px, py, w, h, k) => { const m = ids[k] && A.mini(ids[k]); if (m) b.put(m, px + ((w - m.width) >> 1), py + ((h - m.height) >> 1)); else cell(b, px, py, w, h); }));
      g.fillStyle = WOODD; for (const d of [-16, 14]) { g.fillRect(Math.round(x) + d, y - 14, 3, 15); } g.fillStyle = WOOD; for (const d of [-16, 14]) g.fillRect(Math.round(x) + d, y - 14, 1, 15);
      g.drawImage(c, Math.round(x - c.width / 2), y - 44);
      g.fillStyle = WOODL; g.fillRect(Math.round(x) - 40, y - 11, 80, 2); g.fillStyle = WOODD; g.fillRect(Math.round(x) - 40, y - 9, 80, 1);
      return [pole(g, Math.round(x) - 46, y, 40), { x, y: y - 26, r: 40, a: 0.24 }];
    },
  };

  G.Scenery.add(PICS, STOPS);
})(globalThis.G = globalThis.G || {});
