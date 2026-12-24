// 支线「早去早回」的画：补网、沙滩上画的那条船、清早解缆、傍晚靠岸，还有中秋回家路上的码头。台词在 story/crewlore.js。
// 画法和零件跟 scenery.js 一样，海和坐着的人借 sealore.js、farmlore.js 的，船是 art/crew.js 那几条。盖了船才用得着，跟着晚到的那一批下载。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, S = G.Sprites, A = G.CrewArt, Z = G.SeaArt, { out } = Px;
  const { still, part, night, hop, pole, stand, lay, ease, wrap, cast, go, since } = G.Scenery.kit, { sea, open, wash } = G.SeaLoreArt, { seated } = G.FarmLoreArt;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', LINE = PAL.line, HER = G.Story.HER, OLD = '老周';
  const { look, put } = cast(() => S.OLD_ZHOU);
  const level = (v) => Math.max(1, v.s.buildings.trawler || 0), rock = (t, k) => Math.round(Math.sin(t * 1.5 + (k || 0)) * 1.2);
  /** 从说到那句起，secs 秒里从 0 长到 1；还没说到是 0。 */
  const grow = (v, name, secs) => { const t = since(v, name); return t < 0 ? 0 : ease(t / (secs || 0.5)); };
  const crew = (v) => { const list = G.Crew.hands(v.s).map((r) => S.look(r.look)); return (list.length ? list : [S.look(3)]).map((q) => S.jobLook(q, 'sailor')); };
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 零件 ----------
  /** 沙滩：从 y 往下，水边一道白沫。 */
  function beach(b, y) {
    for (let x = 0; x < b.w; x++) { const q = Math.round(y + 1.6 * Math.sin(x * 0.08) + Math.sin(x * 0.21)); b.r(x, q - 2, 1, 2, '#f4fbf4').r(x, q, 1, b.h - q, '#ecd29a').r(x, q, 1, 3, '#d2b47c'); }
    for (let i = 0; i < b.w * 0.9; i++) b.p(Math.floor(G.hash2(i, 77) * b.w), y + 6 + Math.floor(G.hash2(i, 78) * (b.h - y)), i % 3 ? '#dcc088' : '#fbecc4');
  }
  /** 从侧面看的栈桥：到 x1 为止，人站在 y 上。 */
  function pier(b, x1, y) {
    for (let x = x1 - 7; x > -8; x -= 24) b.r(x, y + 5, 5, 20, '#8f6242').r(x, y + 5, 2, 20, '#b07a4c').r(x + 4, y + 5, 1, 20, '#5a382c').r(x - 2, y + 23, 9, 1, 'rgba(240,252,255,.7)').r(x, y + 12, 5, 2, '#ecd8a0');
    b.r(0, y - 7, x1, 10, '#c89458').r(0, y - 7, x1, 1, '#f0d09a').r(0, y + 3, x1, 4, '#94643a').r(0, y + 7, x1, 1, '#5a382c').r(x1 - 1, y - 7, 1, 14, '#5a382c');
    for (let x = x1 - 8; x > 0; x -= 8) b.r(x, y - 7, 1, 10, '#94643a').p(x + 2, y - 5, '#7a4e30').p(x + 2, y, '#7a4e30');
  }
  /** 拴缆绳的木桩，x 是正中。 */
  const post = (g, x, y) => stand(g, part('crew:post', () => { const b = Px.brush(7, 13); b.r(1, 2, 5, 11, WOOD).r(1, 2, 2, 11, WOODL).r(0, 0, 7, 3, WOODD).r(0, 0, 7, 1, WOODL).r(0, 6, 7, 3, '#ecd8a0').r(0, 8, 7, 1, '#b89a58'); return out(b); }), x, y);
  /** 一根松松垂着的绳子。 */
  const rope = (g, x0, y0, x1, y1, sag) => { for (let i = 0; i <= 24; i++) { const k = i / 24, x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag); g.fillStyle = '#8a6a3c'; g.fillRect(x, y + 1, 2, 1); g.fillStyle = '#ecd8a0'; g.fillRect(x, y, 2, 1); } };
  /** 站着歇脚的海鸥；down 是低头啄。 */
  const perched = (left, down) => part(`crew:gull:${left ? 1 : 0}:${down ? 1 : 0}`, () => {
    const c = out(Px.map(down ? ['..........', '..........', '..wwwwww..', '.wwwwDDDk.', 'wkwwwwDDkk', 'yywwwww...', '...y..y...'] : ['..ww......', '.wkw......', 'yyww......', '..wwwwww..', '..wwwDDDk.', '...wwwwDkk', '...y..y...'], { w: '#ffffff', D: '#a9b8c8', k: '#4a4a5c', y: '#f2a83a' }));
    return left ? c : Px.flipX(c);
  });
  const creel = () => part('crew:creel', () => { const b = Px.brush(13, 13); b.r(1, 5, 11, 7, '#c49e54').r(1, 5, 3, 7, '#e8c880').r(1, 8, 11, 1, '#94703a').r(2, 12, 9, 1, '#94703a').ell(6.5, 5, 5.6, 2.4, '#e8c880').ell(6.5, 4.6, 4.6, 1.8, '#a4bdd4').r(3, 1, 2, 4, '#7593b2').r(2, 0, 4, 1, '#7593b2').r(8, 2, 2, 3, '#f0a0ae').r(7, 1, 4, 1, '#f0a0ae').p(6, 4, '#fff'); return out(b); });
  /** 渔船停在 (x, y)，人一个个单画：faces 是各人脸朝哪边，空着就不画。返回船灯。 */
  function moored(g, v, x, y, faces, o) {
    const q = o || {}, lv = level(v), ang = q.ang || 0, s = A.ship({ lv, ang, k: Math.floor(v.t * 1.6) % 2, hoist: q.hoist || 0, load: q.load || 0, front: true }), men = crew(v);
    x = Math.round(x); y = Math.round(y) + rock(v.t, 1);
    wash(g, x, y - 1, A.size(lv).L * 0.46, v.t, q.when);
    g.drawImage(s.c, x - s.ax, y - s.ay);
    faces.forEach((dir, i) => { if (!dir || !men[i]) return; const at = A.seat(lv, i, ang); g.drawImage(S.char(men[i])[dir][0], Math.round(x + at.x) - 8, Math.round(y + at.y) - 21 - (q.jump && (Math.floor(v.t * 5) + i) % 2 ? 2 : 0)); });
    if (q.on) q.on(x, y);
    g.drawImage(s.c.front, x - s.ax, y - s.ay);
    return { x: x + s.lamp.x, y: y + s.lamp.y, r: 34, a: 0.24 };
  }
  /** 展开给人看的一张：放大了摆在正当中，后头暗下来。 */
  function card(g, W, H, c, y, k) {
    const h = Math.round(c.height * k);
    if (!h) return;
    g.fillStyle = `rgba(20,14,34,${(0.42 * k).toFixed(2)})`; g.fillRect(0, 0, W, H);
    g.drawImage(c, 0, 0, c.width, c.height, Math.round((W - c.width) / 2), Math.round(y + (c.height - h) / 2), c.width, h);
  }

  /** 仓库：门都关不上了，鱼从门里、窗户里往外淌。 */
  const store = () => part('crew:store', () => {
    const b = Px.brush(70, 74), T = ['#c8553d', '#e0785a', '#a03c2c'], C = [['#b7cbe2', '#7593b2'], ['#f0a08a', '#c8604a'], ['#cfe0d0', '#7fa08c'], ['#dfe4ec', '#9aa8ba']];
    b.r(6, 26, 58, 44, '#d9c094'); for (let x = 10; x < 64; x += 6) b.r(x, 26, 1, 44, '#bfa274');
    b.r(6, 26, 3, 44, WOOD).r(61, 26, 3, 44, WOODD).r(6, 67, 58, 3, '#b7ab9c');
    for (let y = 0; y < 22; y++) { const w = 26 + Math.round(y * 0.42); b.r(35 - w, 6 + y, w * 2, 1, y % 5 === 4 ? T[2] : y % 5 ? T[0] : T[1]); }
    b.r(30, 5, 10, 2, T[1]).r(0, 27, 70, 2, T[2]);
    b.r(24, 40, 24, 30, '#4a2c2c').r(24, 40, 24, 2, '#33201f').r(10, 38, 9, 9, '#4a2c2c').r(9, 37, 11, 1, WOODL);
    for (let y = 0; y < 30; y++) b.r(48 + Math.round(y * 0.1), 40 + y, 9, 1, y % 9 === 8 ? WOODD : WOOD);      // 门叫鱼顶开了
    each([[29, 46], [40, 47], [34, 50], [44, 52], [28, 53], [37, 54], [31, 57], [43, 58], [26, 60], [36, 61], [46, 62], [30, 64], [40, 65], [22, 66], [50, 66], [34, 68], [16, 69], [27, 70], [44, 70], [57, 70], [14, 43], [16, 46]], (x, y) => {
      const [c, d] = C[(x + y) % 4], k = (x * y) % 3 ? 1 : -1;
      b.ell(x, y, 5, 2.4, d).ell(x, y - 0.5, 4.4, 1.7, c).r(x - k * 6 - 1, y - 2, 2, 5, d).p(x + k * 3, y - 1, LINE);
    });
    return out(b);
  });
  /** 摊在腿上的一片网；mend 是那个洞补了几遍。 */
  const net = (mend) => part('crew:net:' + mend, () => {
    const b = Px.brush(76, 24), C = ['#8fc4b8', '#4f8a84'];
    for (let y = 0; y < 22; y++) { const a = Math.round(26 - y * 1.15 - (y > 14 ? 3 : 0)), z = Math.round(44 + y * 1.4); for (let x = Math.max(0, a); x < Math.min(76, z); x++) if ((x + y) % 5 === 0 || (x - y + 100) % 5 === 0) b.p(x, y, y > 16 ? C[1] : C[0]); }
    b.g.clearRect(48, 9, 9, 7);
    if (mend > 0) for (let i = 0; i < 9; i++) b.p(48 + i, 9 + (i * 2) % 7, '#fff8e8').p(48 + i, 15 - (i * 2) % 7, '#fff8e8');
    if (mend > 1) for (let i = 0; i < 7; i++) b.r(48, 9 + i, 9, 1, i % 2 ? '#f0e4c4' : '#fff8e8');
    if (mend > 2) for (let i = 0; i < 9; i += 2) b.r(48 + i, 8, 1, 9, '#d8c08a');
    for (let i = 0; i < 9; i++) b.ell(5 + i * 8, 21 - (i % 2), 1.8, 1.6, '#f0903a').p(4 + i * 8, 20 - (i % 2), '#ffd08a');
    return b.c;
  });

  // 沙滩上那条船，一笔一笔的（横竖都是 0 到 1）：船帮、船舷、一道道板、船楼、两根桅、两面帆、桅顶的旗
  const HULL = [[0.02, 0.5], [0.08, 0.7], [0.18, 0.85], [0.34, 0.95], [0.56, 0.98], [0.76, 0.93], [0.9, 0.78], [0.99, 0.42]];
  const STROKES = [HULL, [[0.02, 0.5], [0.2, 0.62], [0.48, 0.66], [0.76, 0.6], [0.99, 0.42]], [[0.06, 0.64], [0.24, 0.76], [0.5, 0.81], [0.78, 0.75], [0.95, 0.6]],
    [[0.76, 0.6], [0.76, 0.42], [0.96, 0.34], [0.96, 0.44]], [[0.76, 0.42], [0.72, 0.39], [0.98, 0.27], [0.96, 0.34]], [[0.52, 0.66], [0.52, 0]], [[0.24, 0.63], [0.24, 0.16]],
    [[0.4, 0.1], [0.52, 0.03], [0.68, 0.14], [0.7, 0.52], [0.4, 0.56], [0.4, 0.1]], [[0.4, 0.22], [0.69, 0.25]], [[0.4, 0.34], [0.69, 0.35]], [[0.4, 0.45], [0.7, 0.44]],
    [[0.15, 0.24], [0.24, 0.18], [0.34, 0.27], [0.35, 0.54], [0.15, 0.52], [0.15, 0.24]], [[0.15, 0.34], [0.35, 0.36]], [[0.15, 0.43], [0.35, 0.45]], [[0.52, 0], [0.44, 0.03], [0.52, 0.05]]];
  /** 画好的整条船，w × h；cut 是船尾叫潮水舔掉了。 */
  const drawn = (w, h, cut) => part(`crew:drawn:${w}:${h}:${cut ? 1 : 0}`, () => {
    const b = Px.brush(w + 4, h + 4), at = ([x, y], d) => [Math.round(1 + x * w) + (d > 0 ? 1 : 0), Math.round(1 + y * h) + d], seg = (list, d, c) => { for (let i = 1; i < list.length; i++) b.line(...at(list[i - 1], d), ...at(list[i], d), c); };
    for (const s of STROKES) seg(s, 1, '#fff0c4');
    for (const s of STROKES) { seg(s, 0, '#a87c48'); seg(s, -1, '#c49a62'); }
    const [ex, ey] = at([0.1, 0.62], 0); b.ell(ex, ey, 3, 2.4, '#a87c48').ell(ex, ey, 1.8, 1.3, '#f4deaa').p(ex, ey, '#8a6034');
    if (cut) for (let y = 0; y < h + 4; y++) b.g.clearRect(Math.round(w * (0.76 + 0.03 * Math.sin(y * 0.5))), y, w, 1);
    return b.c;
  });
  /** 沿着船帮走到 k 成，那一点在哪儿。 */
  const along = (k) => { let left = k * (HULL.length - 1); for (let i = 1; i < HULL.length; i++, left--) if (left <= 1) return HULL[i - 1].map((q, j) => q + (HULL[i][j] - q) * Math.max(0, left)); return HULL[HULL.length - 1]; };

  /** 航海日记的本子：蓝布皮，白签条，封皮还是新的。 */
  const book = () => part('crew:book', () => {
    const b = Px.brush(46, 58), M = [[4, 0, 1, 3], [1, 1, 7, 1], [1, 3, 7, 1], [2, 5, 1, 3], [6, 5, 1, 3], [4, 4, 1, 4]];
    b.r(3, 3, 43, 55, '#1d2a4a').r(4, 2, 41, 53, '#f4ead0').r(4, 53, 41, 1, '#cbb890').r(0, 0, 42, 54, '#3a5f98').r(0, 0, 42, 1, '#6a90c4').r(0, 0, 5, 54, '#2a4674').r(5, 0, 1, 54, '#5a80b8');
    for (let y = 6; y < 54; y += 12) b.r(0, y, 5, 1, '#f4ead0').r(4, y, 1, 3, '#f4ead0');
    b.r(24, 5, 13, 42, '#fffaf0').r(25, 6, 11, 40, '#c8b890').r(26, 7, 9, 38, '#fffaf0');
    for (let i = 0; i < 4; i++) each(M, (x, y, w, h) => { if ((x + y + i) % 5) b.r(26 + x - (i % 2), 8 + i * 9 + y, w, h, '#2f2b38'); });
    return out(b);
  });

  const PICS = {
    /** 船坞边上补网。gulls：海鸥都搬过来住了；mend：低下头接着补，一个洞补三遍。 */
    netmend(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, cx = W >> 1, wide = W > 150, sx = wide ? cx + 74 : W - 22, sy = gy - 4, zx = cx - (wide ? 12 : 16), zy = gy + 11;
      sea(g, W, H, v, 'day');
      g.drawImage(still('crew:mend', W, H, (b) => { beach(b, gy - 14); if (wide) b.put(Z.dock(2, 0), cx - 106, gy - 63); return b.c; }), 0, 0);
      stand(g, store(), sx, sy);
      for (let i = 0; i < 4; i++) {                                        // 三里地都闻得见
        const k = wrap(t * 0.28 + i / 4, 1), x = sx - 22 + i * 13;
        g.fillStyle = `rgba(136,176,70,${Math.min(1, k * 5, (1 - k) * 2).toFixed(2)})`;
        for (let j = 0; j < 9; j++) g.fillRect(Math.round(x + Math.sin(j * 0.9 + t * 3 + i) * 2.4), Math.round(sy - 40 - k * 40 - j * 1.6), 2, 1);
      }
      // 老周坐在木墩上，网摊在腿上，鼻孔里两团草
      const down = grow(v, 'mend', 0.4), nod = Math.round(down * 2), pass = since(v, 'mend') < 0 ? 0 : Math.min(3, 1 + Math.floor(since(v, 'mend') / 1.1));
      const face = !down && v.who === HER ? 'right' : 'down', body = seated(look(v, OLD), face), px = zx - 9, py = zy - 26 - hop(v, OLD);
      g.fillStyle = PAL.shadow; g.fillRect(zx - 12, zy, 26, 2);
      g.fillStyle = LINE; g.fillRect(zx - 9, zy - 6, 18, 8); g.fillStyle = WOOD; g.fillRect(zx - 8, zy - 5, 16, 6);
      g.drawImage(body, 0, 12, 18, 13, px, py + 12, 18, 13); g.drawImage(body, 0, 0, 18, 14, px, py + nod, 18, 14);
      g.fillStyle = '#5fae4a'; each(face === 'down' ? [[6, 12, 1, 4], [5, 15, 1, 1], [9, 12, 1, 4], [10, 15, 1, 1]] : [[13, 12, 1, 3], [14, 14, 1, 2]], (x, y, w, h) => g.fillRect(px + 1 + x, py + nod + y, w, h));
      g.drawImage(net(pass), zx - 34, zy - 7);
      const nk = t * (down ? 7 : 3), nx = zx + 14 + Math.round(Math.cos(nk) * 4), ny = zy + 4 + Math.round(Math.sin(nk) * 3);      // 梭子
      g.fillStyle = '#fff8e8'; g.fillRect(zx + 6, ny, nx - zx - 5, 1); g.fillStyle = LINE; g.fillRect(nx - 1, ny - 1, 6, 3); g.fillStyle = WOODL; g.fillRect(nx, ny, 4, 1);
      put(g, v, HER, 'left', cx + (wide ? 34 : 18), gy + 14);
      // 海鸥一只只落下来：房顶、老周的草帽、鱼堆、沙滩、船坞
      const spots = [[sx - 14, sy - 66, 1], [sx + 12, sy - 60, 0], [zx, zy - 24 + nod, 0], [sx - 18, sy + 5, 1], [cx + (wide ? 4 : -34), gy + 24, 0]].concat(wide ? [[cx - 88, gy - 34, 0], [sx + 6, sy + 15, 1], [cx - 60, gy + 20, 0]] : []);
      spots.forEach(([x, y, left], i) => {
        const q = since(v, 'gulls') - i * 0.22, k = ease(q / 0.9);
        if (since(v, 'gulls') < 0 || q < 0) return;
        if (k < 1) { g.drawImage(Z.gull([0, 1, 2, 1][Math.floor(t * 9 + i) % 4], true), Math.round(x + (1 - k) * (60 + i * 9)) - 9, Math.round(y - 8 - (1 - k) * (44 + i * 5))); return; }
        const c = perched(left, Math.floor(t * 1.3 + i * 0.7) % 5 === 0); g.drawImage(c, Math.round(x) - 6, Math.round(y) - c.height);
      });
    },

    /** 沙滩上拿脚画的船，比小馆还大。trace：沿着船帮又描一遍；tide：潮水上来，舔掉船尾。 */
    sandship(g, W, H, v) {
      const { gy, hz } = lay(W, H), t = v.t, cx = W >> 1, top = Math.round(H * 0.2), edge = Math.round(H * 0.31), w = Math.min(W - 18, 178), h = Math.round(Math.min(H * 0.36, w * 0.62)), x0 = Math.round(cx - w / 2), y0 = Math.round(gy + 8 - h);
      g.drawImage(open(W, H, 'day'), 0, top - hz);
      g.fillStyle = '#e4fbff';
      for (let i = 0; i < 7; i++) { g.globalAlpha = 0.35 + 0.3 * Math.sin(t + i * 2); g.fillRect(Math.round(wrap(i * 47 + t * 3, W + 20) - 10), top + 3 + (i * 5) % Math.max(4, edge - top - 5), 9, 1); }
      g.globalAlpha = 1;
      g.drawImage(still('crew:sand', W, H, (b) => {
        beach(b, edge);
        for (let i = 0; i < 16; i++) b.ell(x0 + w * (0.1 + 0.8 * G.hash2(i, 5)), gy + 14 + (i % 2) * 3, 1.6, 0.9, '#d2b47c');      // 踩出来的脚印
        each([[0.07, 0.42], [0.95, 0.72]], (x, y) => b.r(Math.round(W * x), Math.round(H * y), 4, 2, '#f6ead6').r(Math.round(W * x) + 1, Math.round(H * y) - 1, 2, 1, '#fffaf0'));
        return b.c;
      }), 0, 0);
      const q = since(v, 'tide'), gone = q > 1.1, wet = q < 0 ? 0 : q < 1.1 ? ease(q / 1.1) : Math.max(0, 1 - ease((q - 1.5) / 2)), tail = x0 + w * 0.76, from = Math.round(tail - 14), deep = (x) => (gy + 5 - edge) * Math.pow(G.clamp((x - from) / 34, 0, 1), 0.6) + Math.sin(x * 0.17) * 1.5;
      if (gone) { g.fillStyle = 'rgba(150,112,64,.34)'; for (let x = from; x < W; x++) g.fillRect(x, edge + 2, 1, Math.max(0, Math.round(deep(x)))); }      // 湿沙子
      g.drawImage(drawn(w, h, gone), x0 - 1, y0 - 1);
      if (wet > 0) for (let x = from; x < W; x++) {        // 一道浪头舔上来，又退下去
        const reach = Math.max(0, Math.round(deep(x) * wet + Math.sin(x * 0.4 + t * 3) * 1.5));
        g.fillStyle = 'rgba(96,184,208,.72)'; g.fillRect(x, edge, 1, reach); g.fillStyle = '#f4fbf4'; g.fillRect(x, edge + reach, 1, 2);
      }
      // 老周沿着船帮走，脚后头一道新印子
      const k = since(v, 'trace') < 0 ? 0 : Math.min(1, since(v, 'trace') / 3.6), m = 0.06 + k * 0.5, [a, b] = along(m), walking = k > 0 && k < 1, zx = x0 + a * w, zy = y0 + b * h + 3;
      g.fillStyle = '#8a6034';
      if (k) for (let i = 0; i <= 60; i++) { const [p, r] = along(0.06 + (m - 0.06) * i / 60); g.fillRect(Math.round(x0 + p * w) - 1, Math.round(y0 + r * h) - 1, 3, 2); }
      put(g, v, OLD, walking ? 'right' : q >= 0 && q < 2 ? 'up' : 'down', zx, zy, { walk: walking ? t * 0.6 : 0 });
      if (walking && Math.floor(t * 5) % 2) { g.fillStyle = '#fbecc4'; g.fillRect(Math.round(zx) - 8, Math.round(zy) - 1, 2, 1); g.fillRect(Math.round(zx) - 10, Math.round(zy) - 3, 1, 1); }
      put(g, v, HER, zx < cx ? 'left' : 'up', Math.round(W * (W > 150 ? 0.72 : 0.84)), gy + 17);
    },

    /** 清早解缆。look：都看着她；off：绳头一抽就开了；sail：喊一嗓子，开走了；far：小得像片叶子。 */
    castoff(g, W, H, v) {
      const { gy, hz } = lay(W, H), t = v.t, wide = W > 150, x1 = wide ? Math.round(W * 0.42) : 46, lv = level(v), { L } = A.size(lv), sail = since(v, 'sail'), off = since(v, 'off'), far = since(v, 'far'), looked = since(v, 'look') >= 0;
      sea(g, W, H, v, 'dawn');
      const bx = x1 + 5 + L / 2 + (off < 0 ? 0 : Math.min(8, off * 3)) + (sail < 0 ? 0 : sail * sail * 9 + sail * 8), by = gy + 9 - (sail < 0 ? 0 : Math.min(gy - hz - 12, sail * 3.4)), here = far < 0 ? 1 : Math.max(0, 1 - far / 0.5);
      if (far >= 0) {                                                      // 远远的一点，水面上拖着一道亮
        const x = Math.round(W * (wide ? 0.74 : 0.7) + far * 0.7), y = hz + 5;
        g.globalAlpha = Math.min(1, far / 0.7);
        g.drawImage(part('crew:leaf:' + (lv > 2 ? 1 : 0), () => { const b = Px.brush(11, 10); if (lv > 2) b.r(5, 0, 1, 7, WOODD).r(6, 1, 3, 5, '#d8704a').r(3, 2, 2, 4, '#e88a5a'); else b.r(7, 2, 2, 2, '#3f9a92').r(7, 4, 2, 3, '#e8dcc0'); b.r(1, 7, 9, 1, WOODL).r(2, 8, 7, 1, WOODD).p(0, 6, WOODL).p(10, 6, WOODL); return b.c; }), x - 5, y - 9 + rock(t));
        g.fillStyle = '#fff6dc'; for (let i = 0; i < 5; i++) g.fillRect(Math.round(x - 12 - i * 5 + Math.sin(t * 2 + i) * 1.5), y + (i % 2), 4 - (i >> 1), 1);
      }
      if (here > 0 && bx - L < W) {
        g.globalAlpha = here;
        moored(g, v, bx, by, crew(v).map(() => (sail >= 0 || looked ? 'left' : 'right')), { when: 'dawn', hoist: sail < 0 ? 0 : ease(sail / 1.4), jump: sail >= 0 && sail < 1.6 });
        if (sail > 0.4) { g.fillStyle = 'rgba(244,252,255,.8)'; for (let i = 0; i < 9; i++) g.fillRect(Math.round(bx - L / 2 - 4 - i * 6 + Math.sin(t * 3 + i) * 2), Math.round(by + 1 + (i % 3) * 2), 5 - (i >> 2), 1); }
      }
      g.globalAlpha = 1;
      g.drawImage(still('crew:pier', W, H, (b) => { pier(b, x1, gy + 6); return b.c; }), 0, 0);
      const kx = x1 - 6, zx = kx - 11, stern = bx - L / 2 + 3, knot = since(v, 'off') < 0;
      post(g, kx, gy + 6);
      if (knot) rope(g, kx, gy - 1, stern, by - 4, 5); else if (off < 1.4) { const k = off / 1.4; rope(g, kx + (stern - kx) * k, gy - 1 + 12 * k, stern, by - 3, 6 * (1 - k)); }      // 绳头抽开，掉进水里收回去
      const face = looked && knot ? 'left' : 'right';
      if (off < 0.5) { const c = seated(look(v, OLD), face); g.fillStyle = PAL.shadow; g.fillRect(zx - 8, gy + 7, 16, 2); g.drawImage(c, zx - 9, gy - 16 - hop(v, OLD)); } else put(g, v, OLD, face, zx, gy + 8);
      const her = go(v, 0, -10, zx - (wide ? 24 : 17), 40);
      put(g, v, HER, 'right', her.x, gy + 9, { walk: her.walk });
    },

    /** 傍晚靠岸。knock：上船敲船底；tall、long：比划浪多高、鱼多长；book：掏出个本子。old：头一个跳下来的是老周；sign：掏出块木牌。 */
    landed(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, wide = W > 150, x1 = wide ? Math.round(W * 0.56) : 54, lv = level(v), { L } = A.size(lv), bx = x1 + L / 2 + 4, by = gy + 10, my = gy + 8, mx = x1 - (wide ? 46 : 20), lights = [], men = crew(v);
      const old = since(v, 'old'), knock = since(v, 'knock'), tall = since(v, 'tall'), long = since(v, 'long'), took = since(v, 'book'), aboard = knock >= 0 && took < 0, tapping = knock < 3, bang = tapping && Math.floor(t * 3) % 3 === 0;
      sea(g, W, H, v, 'dusk');
      lights.push(moored(g, v, bx, by, men.map((m, i) => (i ? 'left' : '')), {
        ang: Math.PI, when: 'dusk', load: 3,
        on: (x, y) => {                                                    // 老周在船上，弯着腰，拿锤子一处一处敲
          if (!aboard) return;
          const zx = x - 4 + Math.round(Math.min(1, knock / 3) * 10), low = tapping ? 4 : 0, deck = y - (lv > 3 ? 5 : 1), hit = bang ? 3 : 0;
          g.drawImage(S.char(S.OLD_ZHOU)[tapping ? 'down' : 'left'][0], 0, 0, 16, 22 - low, zx - 8, deck - 22 + low, 16, 22 - low);
          if (tapping) { g.fillStyle = WOODD; g.fillRect(zx + 7, deck - 8 + hit, 1, 5); g.fillStyle = '#b8b4c8'; g.fillRect(zx + 5, deck - 9 + hit, 5, 2); }
          if (bang) { g.fillStyle = '#fff2a0'; each([[12, -4, 3, 1], [11, -8, 2, 1], [3, -3, 2, 1]], (a, b, w, h) => g.fillRect(zx + a, deck + b, w, h)); }
        },
      }));
      g.drawImage(still('crew:pier2', W, H, (b) => { pier(b, x1, gy + 6); return b.c; }), 0, 0);
      post(g, x1 - 6, gy + 6); rope(g, x1 - 6, gy - 1, bx - L / 2 + 5, by - 5, 4);
      for (let i = 0; i < (wide ? 3 : 1); i++) stand(g, creel(), x1 - 20 - i * 13, gy + 13 + (i % 2) * 2);
      // 船工比划：胳膊举得老高，再张得老宽；他嘴里那道浪、那条鱼，虚线描在天上
      const up = tall >= 0 && long < 0, spread = long >= 0 && long < 6;
      put(g, v, '', 'left', mx, my, { look: men[0], hop: (up || spread) && Math.floor(t * 4) % 2 ? 1 : 0 });
      const arm = (pts) => { for (const [x, y, w, h] of pts) { g.fillStyle = LINE; g.fillRect(mx + x - 1, my + y - 1, w + 2, h + 2); } g.fillStyle = PAL.skin[men[0].skin % PAL.skin.length]; for (const [x, y, w, h] of pts) g.fillRect(mx + x, my + y, w, h); };
      if (up) arm([[-8, -23, 2, 12], [6, -23, 2, 12]]); else if (spread) arm([[-15, -9, 9, 2], [6, -9, 9, 2]]);
      if (up || spread) {
        const dots = (n, f) => { for (let i = 0; i < n; i++) if ((i + Math.floor(t * 6)) % 3) { const [x, y] = f(i / (n - 1)); g.fillRect(Math.round(x), Math.round(y), 2, 2); } };
        g.fillStyle = `rgba(255,250,240,${(0.9 * ease((up ? tall : long) / 0.5)).toFixed(2)})`;
        if (up) { const s = Math.min(40, gy * 0.5); dots(46, (k) => [mx - 34 + k * 62, gy - 20 - s * Math.pow(Math.sin(k * Math.PI * 0.72), 2)]); dots(16, (k) => [mx + 12 + Math.cos(k * 4.4) * (11 - k * 6), gy - 14 - s + Math.sin(k * 4.4) * (8 - k * 4)]); }
        else { const w = Math.min(wide ? 62 : 32, W * 0.42), fx = Math.max(w + 12, mx), y = gy - 42; dots(60, (k) => [fx - 4 + Math.cos(k * Math.PI * 2) * w, y + Math.sin(k * Math.PI * 2) * 11]); for (const e of [-9, 9]) dots(12, (k) => [fx + w - 6 + k * 12, y + e * k]); g.fillRect(Math.round(fx - w * 0.72), y - 3, 3, 3); }
      }
      // 老周：没上船的时候站在栈桥上；第五段他头一个从船上跳下来
      const zx = mx - (wide ? 22 : 12);
      if (old >= 0) {
        const k = Math.min(1, old / 0.7), a = bx - L * 0.2, x = a + (zx - a) * ease(k);
        put(g, v, OLD, 'left', x, my + 1 - Math.sin(k * Math.PI) * 22 - (1 - k) * 4, { flat: k < 1 });
        if (old > 0.7 && old < 1) { g.fillStyle = '#f0d8b0'; g.fillRect(Math.round(x) - 10, my + 1, 4, 1); g.fillRect(Math.round(x) + 7, my + 1, 4, 1); }
      } else if (took >= 0) { const back = go(v, v.mem.book, x1 - 8, zx, 60); put(g, v, OLD, 'left', back.x, my + 1, { walk: back.walk }); } else if (!aboard) put(g, v, OLD, 'right', mx + (wide ? 22 : 14), my + 1);
      put(g, v, HER, 'right', wide ? mx - 48 : 10, my + 1);
      lights.push(pole(g, wide ? 14 : 5, gy + 1, 46));
      night(g, W, H, 0.16, lights);
      const c = v.mem.sign != null ? part('crew:sign', () => Px.scale(G.DecorArt.draw('early_back', 0, 0, v.s), 3)) : book();
      card(g, W, H, c, Math.max(6, gy * 0.42 - c.height / 2), Math.max(grow(v, 'book', 0.35), grow(v, 'sign', 0.35)));
    },
  };

  G.Scenery.add(PICS, {
    /** 中秋回家路上：码头，渔船泊着，船头一盏灯。 */
    crew(g, x, y, t, s) {
      const lv = Math.max(1, s.buildings.trawler || 0), q = A.ship({ lv, ang: Math.PI }), bx = Math.round(x + 6), by = y - 12 + rock(t, 2);
      wash(g, bx, by - 1, A.size(lv).L * 0.46, t, 'night');
      g.drawImage(q.c, bx - q.ax, by - q.ay);
      g.drawImage(part('crew:stop', () => { const b = Px.brush(30, 16); for (const p of [4, 22]) b.r(p, 5, 3, 11, WOOD).r(p, 5, 1, 11, WOODL); b.r(0, 3, 30, 5, '#c89458').r(0, 3, 30, 1, '#f0d09a').r(0, 8, 30, 1, WOODD); for (let i = 5; i < 30; i += 6) b.r(i, 3, 1, 5, '#94643a'); return out(b); }), Math.round(x) - 44, y - 11);
      return [pole(g, Math.round(x) - 36, y, 46), { x: bx + q.lamp.x, y: by + q.lamp.y, r: 32, a: 0.3 }];
    },
  });

  // ---------- 图鉴 ----------
  /** [[说明, 画布]…]：每幅画挑几个时候，横的一张、竖的一张。 */
  const MOMENTS = [
    ['netmend', '补网', '', 1], ['netmend', '海鸥搬来了', 'gulls', 3.4], ['netmend', '补了三遍', 'gulls mend', 3], ['sandship', '比小馆还大', '', 1], ['sandship', '描第三遍', 'trace', 2.4], ['sandship', '潮水上来', 'trace tide', 1], ['sandship', '舔掉一截', 'trace tide', 3.4],
    ['castoff', '活结', '', 1.6], ['castoff', '都看着她', 'look', 1], ['castoff', '一抽就开', 'look off', 0.8], ['castoff', '知道啦', 'look off sail', 1.2], ['castoff', '像片叶子', 'look off sail far', 1.6],
    ['landed', '敲船底', 'knock', 1.2], ['landed', '比屋子高', 'knock tall', 1.6], ['landed', '比船长', 'knock tall long', 1.6], ['landed', '本子', 'knock tall long book', 1], ['landed', '跳下来', 'old', 0.35], ['landed', '木牌', 'old sign', 1],
  ];
  const gallery = (sizes) => {
    const list = [], s = G.state = G.state || G.newState();
    for (const [W, H] of sizes || [[236, 142], [98, 211]]) for (const [pic, cap, names, sec] of MOMENTS) {
      const v = { id: 'crew', pic, s, t: 0, dt: 0, i: 0, lt: 9, who: null, stops: [], mem: {} }, c = Px.make(W, H), g = c.getContext('2d'), say = names.split(' ').filter(Boolean);
      const draw = (dt) => { v.dt = dt; v.t += dt; v.lt += dt; G.Scenery.draw(g, W, H, v); };
      draw(0.05);
      say.forEach((n, i) => { v.mem[n] = v.t; draw(0.05); draw(i < say.length - 1 ? 2 : sec); });
      if (!say.length) draw(sec);
      list.push([`${pic} ${cap}`, c]);
    }
    return list;
  };
  G.CrewLoreArt = { PICS, gallery };
})(globalThis.G = globalThis.G || {});
