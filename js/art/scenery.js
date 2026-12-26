// 故事里的几幅画：渡口送别、船走远、点灯、中秋接人、一路走回家、一碗鱼汤、满河的灯，还有标题页。
// 都是整屏的低分辨率画，字幕在 ui/scenes.js。画面下方三成多留给字幕，所以地面都在 60% 高的地方。
// 用法：G.Scenery.draw(g, W, H, v)
//   v = { id 哪一段, pic 哪一幅, s 状态, t 这一幅放了几秒, dt, i 这一幅里的第几句, lt 这一句放了几秒, who 谁在说, hope 走到哪桩心愿, stops 一路要停的心愿, mem 这一幅自己记事用；台词里的 show 也记在这儿：{ 名字: 说到那句时放了几秒 } }
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, O = G.Objects;
  const V = (G.Scenery = {});
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', LINE = PAL.line;
  const { out } = Px, { wrap } = G;
  const ease = (k) => { const q = G.clamp(k, 0, 1); return q * q * (3 - 2 * q); };

  // ---------- 底图：画一次就存着，换了尺寸重画 ----------
  let size = '', kept = {};
  const still = (key, W, H, fn) => {
    if (size !== W + 'x' + H) { size = W + 'x' + H; kept = {}; }
    return kept[key] || (kept[key] = fn(Px.brush(W, H)));
  };
  const part = Px.memo();

  // ---------- 天、山、水 ----------
  /** 从 y0 到 y1 一层层换颜色，交界的地方打成网点。 */
  const fade = (b, y0, y1, stops) => b.put(Px.bands(b.w, Math.max(1, y1 - y0), stops, 0.3), 0, y0);
  function ridge(b, y, amp, col, seed, to) {
    for (let x = 0; x < b.w; x++) {
      const h = Math.sin(x * 0.045 + seed) * 0.6 + Math.sin(x * 0.11 + seed * 2.3) * 0.3 + Math.sin(x * 0.27 + seed * 5.1) * 0.1;
      const top = Math.round(y - amp * (0.5 + 0.5 * h));
      b.r(x, top, 1, to - top, col);
    }
    return b;
  }
  function stars(b, h, n) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(G.hash2(i * 17, 3) * b.w), y = Math.floor(Math.pow(G.hash2(i * 29, 11), 1.4) * h), big = i % 9 === 0;
      b.p(x, y, big ? '#ffffff' : '#b9c4ec');
      if (big) b.p(x - 1, y, '#6f7cb4').p(x + 1, y, '#6f7cb4').p(x, y - 1, '#6f7cb4').p(x, y + 1, '#6f7cb4');
    }
    return b;
  }
  function moon(b, x, y, r) {
    b.ell(x, y, r + 5, r + 5, '#34407c').ell(x, y, r + 2, r + 2, '#5a619a').ell(x, y, r, r, '#fff3c8').ell(x - r * 0.12, y - r * 0.12, r * 0.84, r * 0.84, '#fffbe4');
    return b.ell(x + r * 0.35, y - r * 0.2, r * 0.22, r * 0.18, '#f2e2b0').ell(x - r * 0.3, y + r * 0.35, r * 0.28, r * 0.2, '#f2e2b0').ell(x + r * 0.2, y + r * 0.5, r * 0.15, r * 0.12, '#f2e2b0');
  }
  /** 水面上一闪一闪的横纹。 */
  function glints(g, W, y0, y1, t, col, n) {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const q = G.hash2(i * 5, 31), a = Math.sin(t * 1.4 + i * 2.3), y = y0 + 1 + (y1 - y0 - 2) * q;
      if (a < -0.2) continue;
      g.globalAlpha = 0.25 + 0.4 * Math.max(0, a);
      g.fillRect(Math.floor(wrap(G.hash2(i * 13, 7) * W + t * (1 + 3 * q), W + 8) - 8), Math.floor(y), 2 + Math.round(q * 7), 1);
    }
    g.globalAlpha = 1;
  }
  /** 月亮（灯）映在水里的倒影，一截一截地晃。 */
  function shine(g, x, y0, y1, w, t, col) {
    g.fillStyle = col;
    for (let y = y0; y < y1; y += 2) {
      const k = (y - y0) / Math.max(1, y1 - y0), half = w * (0.45 + 0.55 * Math.abs(Math.sin(y * 1.7))) * (1 - k * 0.35);
      g.globalAlpha = 0.85 * (1 - k * 0.8);
      g.fillRect(Math.round(x - half + Math.sin(t * 1.6 + y * 0.5) * (1 + k * 2)), y, Math.round(half * 2), 1);
    }
    g.globalAlpha = 1;
  }
  function mist(g, W, y, t, col, a) {
    g.fillStyle = col;
    for (let i = 0; i < 6; i++) {
      const w = 34 + G.hash2(i, 5) * 40, x = wrap(G.hash2(i, 9) * (W + 90) + t * (2 + i % 3), W + 90) - 80;
      g.globalAlpha = a * (0.6 + 0.4 * Math.sin(t * 0.4 + i));
      g.fillRect(Math.round(x), y + (i % 4) * 3, Math.round(w), 2);
      g.fillRect(Math.round(x + 8), y + (i % 4) * 3 - 1, Math.round(w - 18), 4);
    }
    g.globalAlpha = 1;
  }

  // ---------- 夜色和灯光 ----------
  let dark = null;
  /** 整幅罩一层夜色，灯照着的地方透出来，再添一层暖光。lights：[{ x, y, r }]，cool 的只透出来、不添暖光（月亮）。 */
  function night(g, W, H, alpha, lights) {
    if (!dark || dark.width !== W || dark.height !== H) dark = Px.make(W, H, true);
    const d = dark.getContext('2d');
    d.globalCompositeOperation = 'source-over';
    d.clearRect(0, 0, W, H);
    d.fillStyle = `rgba(16,18,58,${alpha})`;
    d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    const spot = (q, l, r, stops) => {
      const p = q.createRadialGradient(l.x, l.y, 1, l.x, l.y, r);
      for (const [at, col] of stops) p.addColorStop(at, col);
      q.fillStyle = p;
      q.fillRect(l.x - r, l.y - r, r * 2, r * 2);
    };
    const on = lights.filter((l) => l.r > 1);
    for (const l of on) spot(d, l, l.r, [[0, 'rgba(0,0,0,0.95)'], [0.5, 'rgba(0,0,0,0.6)'], [1, 'rgba(0,0,0,0)']]);
    g.drawImage(dark, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const l of on) if (!l.cool) spot(g, l, l.r * 0.85, [[0, `rgba(255,176,80,${l.a || 0.34})`], [1, 'rgba(255,170,80,0)']]);
    g.globalCompositeOperation = 'source-over';
  }

  // ---------- 人和物 ----------
  function person(g, look, dir, x, y, o) {
    const q = o || {}, step = q.walk ? [1, 0, 2, 0][Math.floor(q.walk * 7) % 4] : 0;
    g.fillStyle = PAL.shadow;
    if (!q.flat) { g.fillRect(Math.round(x) - 5, Math.round(y) - 1, 10, 2); g.fillRect(Math.round(x) - 3, Math.round(y) + 1, 6, 1); }
    g.drawImage(S.char(look)[dir][step], Math.round(x) - 8, Math.round(y) - 22 - (q.hop || 0));
  }
  /** 开口说话的那一下，人轻轻一颠。 */
  const hop = (v, who) => (v.who === who && v.lt < 0.24 ? (v.lt < 0.12 ? 2 : 1) : 0);
  const HER = () => G.Story.HER, HIM = () => G.Story.HIM;
  /** 按名字叫人：look 是他的样子，put 让他站着，说话时颠一下。who(名字) 管阿渔、阿舟以外的人。 */
  const cast = (who) => {
    const look = (v, n) => (n === HER() ? S.her(v.s) : n === HIM() ? (G.Zhou.home(v.s) ? S.him(v.s) : S.ZHOU) : who(n));
    return { look, put: (g, v, n, dir, x, y, o) => person(g, (o && o.look) || look(v, n), dir, x, y, Object.assign({ hop: hop(v, n) }, o)) };
  };
  /** 从 a 走到 b：{ x, walk 迈步用的时间，到了是 0 }。at 是几时动身的，speed 一秒几个像素。 */
  const go = (v, at, a, b, speed) => { const t = at == null ? 0 : (v.t - at) * (speed || 26), n = Math.abs(b - a); return { x: a + Math.sign(b - a) * Math.min(t, n), walk: at != null && t < n ? v.t : 0 }; };
  /** 那件事过去几秒了，还没有是 -1。 */
  const since = (v, name) => (v.mem[name] == null ? -1 : v.t - v.mem[name]);
  /** 手里提的灯笼。 */
  const held = (g, x, y) => { g.fillStyle = WOODD; g.fillRect(Math.round(x) - 3, Math.round(y) - 1, 7, 1); g.drawImage(X.lamp(), Math.round(x) - 4, Math.round(y)); };
  const float = (g, x, y, t, i) => {
    const c = X.float(Math.floor(t * 5 + i) % 6 === 0);
    g.fillStyle = 'rgba(255,205,120,0.35)';
    g.fillRect(Math.round(x) - 5, Math.round(y) + 4, 11, 1); g.fillRect(Math.round(x) - 3, Math.round(y) + 6, 7, 1);
    g.drawImage(c, Math.round(x) - (c.width >> 1), Math.round(y) - (c.height >> 1));
  };

  /** 侧面看的乌篷船，船头朝左，64 × 46。who 站在船头（给长相，或者随便一个名字，那是船老大），lamp 是船头挂着灯，his 是撑船的那位的长相，不写是船老大。人先画，船帮盖住脚。 */
  const boat = (who, lamp, step, right, his) => part(`boat:${who.style ? JSON.stringify(who) : who}:${lamp ? 1 : 0}:${step}:${right ? 1 : 0}:${his ? JSON.stringify(his) : ''}`, () => {
    const b = Px.brush(68, 48);
    b.line(58, 3 + step * 2, 49 + step, 45, '#c9b45a');
    b.put(S.char(his || S.BOATMAN).left[0], 47, 9);
    if (who) b.put(S.char(who.style ? who : S.BOATMAN).left[0], 9, 11);
    const h = Px.brush(66, 32);
    for (let x = 22; x < 48; x++) {                                       // 乌篷
      const d = (x - 34.5) / 13, up = Math.round(14 * Math.sqrt(Math.max(0, 1 - d * d)));
      for (let y = 17 - up; y < 19; y++) h.p(x, y, (x - 22) % 6 === 5 ? '#8d8494' : y < 17 - up + 2 ? '#7d7488' : x < 25 ? '#2f2a36' : (x + y) % 3 ? '#5b5364' : '#514a5a');
    }
    for (let x = 1; x < 65; x++) {                                        // 船帮：两头翘
      const u = Math.abs((x - 32.5) / 32), top = 17 - Math.round(7 * Math.pow(u, 2.6)), thick = 2 + Math.round(9 * (1 - Math.pow(u, 3)));
      h.r(x, top, 1, thick, WOOD).p(x, top, WOODL).p(x, top + 1, WOODL).p(x, top + thick - 1, WOODD);
      if (thick > 6) h.p(x, top + 5, WOODD).p(x, top + thick - 2, WOODD);
    }
    b.put(out(h), 0, 14);
    if (lamp) b.r(7, 8, 1, 20, WOODD).r(2, 8, 6, 1, WOODD).put(X.lamp(), -1, 9);
    return right ? Px.flipX(b.c) : b.c;
  });
  /** 远处的船，越远越小越淡。k 0 近 … 2 远。船往右走，灯在船头。 */
  const speck = (k) => part('speck:' + k, () => {
    const [w, awn, up] = [[34, 13, 8], [20, 7, 5], [10, 4, 2]][k], [hull, top, edge] = [['#6b4a44', '#4a4258', '#a87a5c'], ['#6a5160', '#544b68', '#94707a'], ['#77627e', '#665c80', '#77627e']][k];
    const b = Px.brush(w, up + 9), y = up + 3;
    for (let x = 0; x < w; x++) {
      const u = Math.abs((x - (w - 1) / 2) / ((w - 1) / 2)), t = y - Math.round((k ? 2 : 4) * Math.pow(u, 2.6)), thick = 1 + Math.round((k ? 2 : 4) * (1 - Math.pow(u, 3)));
      b.r(x, t, 1, thick, hull).p(x, t, edge);
    }
    const c = Math.round(w * 0.45);
    for (let x = -awn; x <= awn; x++) { const h = Math.round(up * Math.sqrt(1 - (x / (awn + 0.5)) ** 2)); if (Math.abs(x) <= awn / 1.6) b.r(c + x, y - h, 1, h, (x + awn) % 4 === 0 && k < 2 ? '#7d7488' : top); }
    if (k < 2) b.r(k ? 2 : 4, y - (k ? 6 : 9), k ? 2 : 3, k ? 5 : 8, k ? '#5a5478' : '#4f6a9a').r(k ? 1 : 3, y - (k ? 7 : 10), k ? 4 : 5, k ? 1 : 2, k ? '#a08a78' : '#c9a860');      // 撑船的
    return b.c;
  });

  /** 渡口的木台子：从 x0 到 x1，y 是人站的地方。 */
  function pier(b, x0, x1, y) {
    const pk = PAL.plank;
    for (let x = x0 + 4; x < x1; x += 17) b.r(x, y + 4, 4, 13, pk[2]).r(x, y + 4, 1, 13, pk[1]).r(x + 3, y + 4, 1, 13, pk[3]).r(x - 1, y + 16, 6, 1, 'rgba(200,220,255,0.35)');
    b.r(x0, y - 7, x1 - x0, 9, pk[1]).r(x0, y - 7, x1 - x0, 1, pk[0]);
    for (let x = x0 + 5; x < x1; x += 7) b.r(x, y - 7, 1, 9, pk[2]);
    b.r(x0, y + 2, x1 - x0, 3, pk[2]).r(x0, y + 5, x1 - x0, 1, pk[3]).r(x1 - 1, y - 7, 1, 12, pk[3]);
    return b;
  }
  /** 岸：草坡。 */
  function bank(b, x0, x1, y, to, col) {
    for (let x = x0; x < x1; x++) {
      const top = y - Math.round(1.5 + 1.5 * Math.sin(x * 0.19) + G.hash2(x, 3));
      b.r(x, top, 1, to - top, col).p(x, top, C.lit(col, 0.22));
      if (G.hash2(x, 8) < 0.3) b.p(x, top + 3 + Math.floor(G.hash2(x, 6) * 14), C.dim(col, 0.2));
    }
    return b;
  }
  const treeAt = (b, v, look, x, y) => b.put(O.sprite({ kind: 'tree', variant: v, x: 0, y: 0, w: 1, h: 1 }, { state: G.state, time: 0, frame: 0, look }).c, x - 13, y - 31);

  // ---------- 小馆的门面 ----------
  const TRIM = { B: ['#c89a62', '#a87a48', '#d8604a'], C: ['#d9d0c0', '#b7ab9c', '#4f6f9a'] };
  /** 从摆摊到三层楼。返回画布，画布上的 lights 是哪几处透着光。 */
  const shop = (lv) => part('shop:' + lv, () => {
    const lights = [];
    const lamp = (b, x, y) => { b.put(X.lamp(), x, y); lights.push({ x: x + 4, y: y + 6, r: 30 }); };
    if (lv < 3) {
      const b = Px.brush(62, 46), n = Px.brush(58, 42);
      n.r(3, 10, 2, 32, WOODD).r(53, 10, 2, 32, WOODD).r(3, 10, 1, 32, WOOD).r(53, 10, 1, 32, WOOD);
      n.r(6, 20, 46, 2, WOOD).r(6, 22, 46, 1, WOODD);                       // 架子上的碗罐
      for (const [x, c] of [[9, '#8fc0b0'], [16, '#fff8e8'], [22, '#fff8e8'], [36, '#c56a4a'], [44, '#6f9fc4']]) n.r(x, 16, 5, 4, c).r(x + 1, 15, 3, 1, C.dim(c, 0.25));
      n.r(1, 28, 56, 3, WOODL).r(1, 30, 56, 1, WOOD).r(3, 31, 52, 11, '#b98952');
      for (let x = 8; x < 54; x += 6) n.r(x, 31, 1, 11, WOODD);
      for (let x = 0; x < 58; x++) {                                        // 红白布篷
        const red = Math.floor(x / 6) % 2 === 0, low = x % 6 === 0 || x % 6 === 5 ? 11 : 13;
        n.r(x, 3, 1, low - 3, red ? '#d8604a' : '#fff3d6').p(x, 3, red ? '#ee8a72' : '#fffdf4').p(x, low - 1, red ? '#a8432f' : '#e0cda0');
      }
      n.r(0, 1, 58, 2, WOODD);
      b.put(out(n), 0, 2);
      b.put(G.Icons.get('pot'), 23, 17);
      lamp(b, 3, 14); lamp(b, 50, 14);
      b.c.lights = lights;
      return b.c;
    }
    const [wall, seam, roof] = TRIM[lv < 5 ? 'B' : 'C'], floors = lv < 5 ? 1 : lv < 6 ? 2 : 3;
    const W = lv === 3 ? 60 : lv === 4 ? 70 : 78, up = 26, H = 34 + (floors - 1) * up + 6, b = Px.brush(W + 4, H), n = Px.brush(W, H - 2);
    for (let f = floors - 1; f >= 0; f--) {
      const inset = 5 + f * 6, x0 = inset, w = W - inset * 2, top = H - 2 - 32 - f * up, wallH = f ? up - 8 : 23;
      n.r(x0, top + 9, w, wallH, wall);
      for (let x = x0 + 4; x < x0 + w; x += 5) n.r(x, top + 9, 1, wallH, seam);
      n.r(x0, top + 9, w, 2, WOODD).r(x0, top + 9 + wallH - 2, w, 2, C.dim(seam, 0.2));
      for (let y = 0; y < 9; y++) {                                         // 瓦顶，檐角翘起来
        const out0 = Math.round(y * 0.75), rx = x0 + 2 - out0, rw = w - 4 + out0 * 2;
        n.r(rx, top + y, rw, 1, y % 3 === 2 ? C.dim(roof, 0.28) : y % 3 === 0 ? C.lit(roof, 0.22) : roof);
      }
      n.r(x0 - 5, top + 5, 2, 3, C.dim(roof, 0.28)).r(x0 + w + 3, top + 5, 2, 3, C.dim(roof, 0.28));
      const win = (x, y, k, h) => { n.r(x - 1, y - 1, k + 2, h + 2, WOODD).r(x, y, k, h, '#ffe39a').r(x, y, k, 1, '#fff6d0').r(x + (k >> 1), y, 1, h, WOODD); lights.push({ x: x + k / 2 + 1, y: y + h / 2 + 1, r: 17 }); };
      if (f) for (let x = x0 + 5; x + 8 <= x0 + w - 3; x += 14) win(x, top + 14, 8, 6);
      else { win(x0 + 5, top + 15, 9, 9); win(x0 + w - 14, top + 15, 9, 9); }
      if (f) for (let x = x0; x < x0 + w; x += 3) n.r(x, top + 9 + wallH - 4, 1, 4, WOODL);
    }
    const cx = W >> 1, base = H - 2;
    n.r(cx - 9, base - 19, 18, 19, WOODD).r(cx - 8, base - 18, 16, 18, '#ffd98a').r(cx - 8, base - 18, 16, 7, '#c8353f').r(cx - 8, base - 18, 16, 1, '#ee6a6a').r(cx, base - 18, 1, 7, '#8f2630');
    n.ell(cx - 4, base - 14.5, 2, 2, '#fff3d6').ell(cx + 5, base - 14.5, 2, 2, '#fff3d6');
    n.r(cx - 13, base - 28, 26, 7, '#5a3520').r(cx - 13, base - 28, 26, 1, '#f2c84a').r(cx - 13, base - 22, 26, 1, '#f2c84a');
    for (let i = 0; i < 4; i++) { const x = cx - 11 + i * 6; n.r(x, base - 26, 4, 1, '#ffd65a').r(x + 1, base - 26, 1, 3, '#ffd65a').r(x, base - 24, 4, 1, '#ffd65a'); }      // 匾上四个字
    b.put(out(n), 1, 0);
    lights.push({ x: cx + 2, y: base - 8, r: 30 });
    lamp(b, cx - 20, base - 23); lamp(b, cx + 14, base - 23);
    b.c.lights = lights;
    return b.c;
  });
  /** 把门面摆在地上，返回它的灯。 */
  function putShop(g, lv, x, y) {
    const c = shop(lv), left = Math.round(x - c.width / 2), top = Math.round(y - c.height);
    g.drawImage(c, left, top);
    return c.lights.map((l) => ({ x: left + l.x, y: top + l.y, r: l.r }));
  }

  // ---------- 每一幅 ----------
  const DAWN = ['#1c2150', '#2c2f66', '#4a4178', '#7d5a86', '#b87a86', '#e8a98c'];
  const NIGHT = ['#0c1236', '#121a48', '#1b2559', '#27346c', '#38477f'];
  const lay = (W, H) => ({ gy: Math.round(H * 0.6), hz: Math.round(H * 0.44), ox: Math.max(0, Math.round((W - 112) / 2)) });
  const lampCount = (v) => G.Tale.count(v.s);

  /** 小馆里头：板壁、墙裙、地板、顶上的梁。九样颜色：板壁、板缝、亮边、压条、墙裙、裙板、地板、地板缝、梁。 */
  function indoors(b, gy, [wall, gap, edge, rail, base, panel, floor, crack, roof]) {
    const { w: W, h: H } = b;
    b.r(0, 0, W, gy, wall);
    for (let x = 0; x < W; x += 9) b.r(x, 0, 1, gy, gap).r(x + 1, 0, 1, gy, edge);
    b.r(0, gy - 22, W, 2, rail).r(0, gy - 20, W, 20, base);
    for (let x = 4; x < W; x += 13) b.r(x, gy - 18, 9, 15, panel).r(x, gy - 18, 9, 1, edge);
    b.r(0, gy, W, H - gy, floor);
    for (let y = gy + 6; y < H; y += 9) b.r(0, y, W, 1, crack);
    b.r(0, 0, W, 5, roof).r(0, 5, W, 1, rail);
  }

  /** 渡口：天、远山、水、岸和木台子。look 是 dawn 或 night。 */
  function shore(W, H, look) {
    return still('shore:' + look, W, H, (b) => {
      const { gy, hz, ox } = lay(W, H), day = look === 'dawn';
      fade(b, 0, hz + 1, day ? DAWN : NIGHT);
      stars(b, Math.round(hz * (day ? 0.5 : 0.85)), day ? 14 : 46);
      if (day) b.ell(W * 0.78, hz * 0.26, 4.4, 4.4, '#fff3d0').ell(W * 0.78 - 2, hz * 0.26 - 1, 3.8, 3.8, '#272b60');
      else moon(b, Math.round(W * 0.72), Math.round(hz * 0.4), Math.round(G.clamp(W * 0.12, 9, 15)));
      ridge(b, hz, hz * 0.24, day ? '#5f4c7c' : '#1d2856', 1.3, hz + 1);
      ridge(b, hz, hz * 0.13, day ? '#473d69' : '#162049', 4.1, hz + 1);
      fade(b, hz + 1, H, day ? ['#c4909a', '#8a6f98', '#565486', '#353c6c', '#232a52', '#191f42'] : ['#33457e', '#22326a', '#192554', '#121b42', '#0e1536']);
      const soil = day ? '#4a5248' : '#1f3040';
      for (let x = 0; x < ox + 34; x++) {                                  // 岸斜着伸进水里，水边一道白
        const low = gy + 9 + Math.round((ox + 34 - x) * 0.55 + 2 * Math.sin(x * 0.4)), top = gy - 4 - Math.round(1.5 * Math.sin(x * 0.19) + G.hash2(x, 3));
        b.r(x, top, 1, low - top, soil).p(x, top, C.lit(soil, 0.22)).p(x, low, day ? '#c8a8b0' : '#5a6ea8');
      }
      for (let x = ox + 4, i = 0; x > -14; x -= 23, i++) treeAt(b, i % 3 === 2 ? 2 : i % 2, 'autumn', x, gy - 3 - (i % 2) * 3);
      return pier(b, 0, ox + 56, gy).c;
    });
  }
  /** 眼前的一丛芦苇：从画面底下长上来，越靠边越高，矮过船身。 */
  const reeds = (g, W, H, t, stalk, plume) => {
    const n = Math.round(G.clamp(W / 8, 11, 18));
    for (let i = 0; i < n; i++) {
      const a = (i + G.hash2(i, 2)) / n, x = W + 5 - a * W * 0.3, h = Math.round(H * (0.31 - a * 0.1 - G.hash2(i, 4) * 0.045)), lean = -2 - G.hash2(i, 5) * 4 + Math.sin(t * 0.9 + i * 0.6) * 1.2;
      const at = (k) => Math.round(x + lean * (k / h) * (k / h));                    // 离根 k 高的地方弯到哪里
      g.fillStyle = stalk;
      for (let k = 0; k < h; k++) g.fillRect(at(k), H - k, 1, 1);
      const side = i % 2 ? 1 : -1, from = Math.round(h * (0.62 + G.hash2(i, 6) * 0.16));
      for (let k = 0; k < 6; k++) g.fillRect(at(from) + side * (k + 1), H - from - (k < 3 ? k : 5 - k), 1, 1);      // 一片叶子，先抬后垂
      g.fillStyle = plume;
      for (let k = 0; k < 6; k++) g.fillRect(at(h) - (k > 1 ? 1 : 0), H - h + k - 2, k > 1 && k < 5 ? 2 : 1, 1);
    }
  };

  const PICS = {
    /** 天没亮的渡口，两个人站在台子上，船在等。 */
    dock(g, W, H, v) {
      const { gy, hz, ox } = lay(W, H), t = v.t, bob = Math.round(Math.sin(t * 1.5));
      g.drawImage(shore(W, H, 'dawn'), 0, 0);
      glints(g, W, hz + 2, H, t, '#f2c4b0', 26);
      g.drawImage(boat('', true, Math.floor(t * 0.7) % 2, true), ox + 50, gy - 32 + bob);
      person(g, S.her(v.s), 'right', ox + 17, gy - 1, { hop: hop(v, HER()) });
      person(g, S.ZHOU, 'left', ox + 40, gy - 1, { hop: hop(v, HIM()) });
      g.drawImage(part('pack', () => { const b = Px.brush(9, 9); b.ell(4.5, 5, 4.2, 3.8, '#4f7fb0').ell(3.6, 4, 2, 1.6, '#7fa8d0').r(3, 0, 3, 2, '#3a5f8a'); return out(b); }), ox + 43, gy - 14);      // 他背上的包袱
      held(g, ox + 27, gy - 13);
      mist(g, W, hz - 4, t, '#e8c0b8', 0.3);
      reeds(g, W, H, t, '#272a4e', '#a98a9c');
      night(g, W, H, 0.26, [{ x: ox + 27, y: gy - 8, r: 44 }, { x: ox + 113, y: gy - 14 + bob, r: 26 }]);
    },

    /** 船越走越远，她还站在台子上。 */
    sail(g, W, H, v) {
      const { gy, hz, ox } = lay(W, H), t = v.t, k = ease(t / 9), far = k < 0.34 ? 0 : k < 0.72 ? 1 : 2, c = speck(far);
      g.drawImage(shore(W, H, 'dawn'), 0, 0);
      glints(g, W, hz + 2, H, t, '#ffd2b4', 30);
      const x = G.lerp(ox + 92, W * 0.56 + 8, k), y = G.lerp(gy - 4, hz + 3, k);
      g.fillStyle = 'rgba(255,220,190,0.5)';
      for (let i = 1; i < 4; i++) g.fillRect(Math.round(x + c.width * 0.4 + i * (6 - far * 2)), Math.round(y) + (i % 2), 5 - far, 1);
      g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height));
      const lx = Math.round(x + c.width * 0.42), ly = Math.round(y - c.height * 0.72);
      g.fillStyle = far ? '#ffd27a' : '#f0553a'; g.fillRect(lx, ly, far > 1 ? 1 : 2, far > 1 ? 1 : 3);      // 船头那点灯火
      if (!far) { g.fillStyle = '#ffd65a'; g.fillRect(lx, ly + 1, 1, 1); }
      person(g, S.her(v.s), 'up', ox + 38, gy - 1);
      held(g, ox + 48, gy - 13);
      mist(g, W, hz - 3, t, '#ffd0c0', 0.34);
      reeds(g, W, H, t, '#272a4e', '#a98a9c');
      night(g, W, H, 0.2, [{ x: ox + 48, y: gy - 8, r: 40 }, { x: lx, y: ly, r: 18 - far * 4 }]);
    },

    /** 回到小馆，挂上一盏灯。 */
    door(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, cx = W >> 1, lv = v.s.buildings.restaurant;
      g.drawImage(still('door:' + lv, W, H, (b) => {
        const hz = gy - 20;
        fade(b, 0, hz + 6, DAWN);
        stars(b, Math.round(hz * 0.5), 14);
        ridge(b, hz + 4, hz * 0.2, '#5f4c7c', 2.2, gy);
        ridge(b, hz + 6, hz * 0.1, '#473d69', 5.4, gy);
        for (let i = 0, x = -4; x < W + 16; x += 21, i++) if (Math.abs(x - cx) > 30 || i % 2) treeAt(b, i % 3 === 0 ? 2 : i % 2, 'autumn', x, gy - 7 - (i % 2) * 4);
        bank(b, 0, W, gy - 8, H, '#54704a');
        b.r(0, gy - 1, W, 12, '#b98952').r(0, gy - 2, W, 1, '#d0a56b').r(0, gy + 11, W, 1, '#8a6440');
        for (let i = 0; i < W / 5; i++) b.p(Math.floor(G.hash2(i, 77) * W), gy + 1 + Math.floor(G.hash2(i, 78) * 9), '#9c6e3f');
        return b.c;
      }), 0, 0);
      const own = putShop(g, lv, cx - 6, gy - 1), px = Math.min(W - 14, cx + 38), lit = ease((t - 1) / 1.6), on = t > 1;
      g.fillStyle = LINE; g.fillRect(px - 1, gy - 47, 4, 49);
      g.fillStyle = '#c9b45a'; g.fillRect(px, gy - 46, 2, 48);
      g.fillStyle = WOODD; g.fillRect(px - 9, gy - 46, 11, 2);
      const lamp = part('biglamp', () => Px.scale(X.lamp(), 2));
      if (!on) g.globalAlpha = 0.55;
      g.drawImage(lamp, px - 17, gy - 44 + (on ? Math.round(Math.sin(t * 2.2)) : 0));
      g.globalAlpha = 1;
      const near = v.who === HER();
      person(g, S.her(v.s), on && (near || v.i > 1) ? 'down' : 'right', px - 20, gy + 5, { hop: hop(v, HER()) });
      mist(g, W, gy - 24, t, '#e8c0b8', 0.16 * (1 - lit));
      const flick = Math.sin(t * 7) * 0.8;
      night(g, W, H, 0.5 - 0.1 * lit, own.map((l) => Object.assign({}, l, { r: l.r * (lv < 3 ? lit * 0.6 : 0.7) })).concat([{ x: px - 8, y: gy - 30, r: on ? 6 + (Math.min(W, 120) * 0.62 + flick) * lit : 0 }]));
    },

    /** 中秋的渡口：一河的灯，一条船顺着灯靠过来。 */
    ferry(g, W, H, v) {
      const { gy, hz, ox } = lay(W, H), t = v.t, n = lampCount(v), m = v.mem, k = ease(t / 3.4), bob = Math.round(Math.sin(t * 1.5));
      g.drawImage(shore(W, H, 'night'), 0, 0);
      shine(g, Math.round(W * 0.72), hz + 2, Math.round(gy * 0.96), G.clamp(W * 0.08, 7, 12), t, '#cfd0c4');
      glints(g, W, hz + 2, H, t, '#7f97d8', 26);
      const lights = [{ x: ox + 28, y: gy - 8, r: 46 }, { x: W * 0.72, y: hz * 0.4, r: 26, cool: true }];
      for (let i = 0; i < n; i++) {                                     // 从远处一路亮到台子跟前，拐个弯
        const q = (i + 0.5) / n, x = G.lerp(ox + 98, ox + 34, q * q) - Math.sin(q * Math.PI) * 12 + (i % 2 ? 7 : -7) + Math.sin(t * 0.6 + i) * 1.2, y = G.lerp(hz + 6, gy + 24, Math.pow(q, 1.25)) + Math.sin(t + i) * 0.8;
        if (x < ox + 58 && y < gy + 12) continue;                       // 别飘到台子上去
        float(g, x, y, t, i);
        lights.push({ x, y, r: 14, a: 0.2 });
      }
      const x = Math.round(G.lerp(W + 14, ox + 52, k)), y = gy - 32 + bob, landed = v.i >= 2 && k > 0.98;
      if (landed && m.land == null) m.land = t;
      const j = m.land == null ? 0 : G.clamp((t - m.land) / 0.55, 0, 1);
      g.drawImage(boat(j > 0 ? '' : S.him(v.s), true, Math.floor(t * (k < 0.98 ? 2.4 : 0.7)) % 2), x, y);
      if (k < 0.98) { g.fillStyle = 'rgba(220,232,255,0.6)'; for (let i = 0; i < 3; i++) g.fillRect(x + 66 + i * 5 + Math.floor(t * 8) % 3, gy + 7 + (i % 2), 4 - i, 1); }
      person(g, S.her(v.s), 'right', ox + 18, gy - 1, { hop: hop(v, HER()) });
      if (j > 0) person(g, S.him(v.s), 'left', G.lerp(x + 17, ox + 41, j), gy - 1 - Math.round(Math.sin(j * Math.PI) * 9), { hop: hop(v, HIM()), flat: j < 1 });
      held(g, ox + 28, gy - 13);
      lights.push({ x: x + 4, y: y + 15, r: 34 });
      reeds(g, W, H, t, '#0c1230', '#5f72a8');
      night(g, W, H, 0.34, lights);
    },

    /** 两个人沿着河往家走，每走到一桩心愿就停下来看一眼。 */
    walk(g, W, H, v) {
      const { gy, hz } = lay(W, H), t = v.t, m = v.mem, cx = W >> 1, GAP = 96;
      const at = Math.max(0, v.stops.indexOf(v.hope)), goal = 40 + at * GAP;
      if (m.x == null) m.x = goal - 54;
      const left = goal - m.x, go = left > 0.5;
      if (go) { m.x += Math.min(left, G.clamp(left * 1.8, 26, 120) * v.dt); m.step = (m.step || 0) + v.dt; }
      const cam = m.x - cx, lights = [{ x: W * 0.74, y: hz * 0.34, r: 22, cool: true }];
      g.drawImage(still('road', W, H, (b) => {
        fade(b, 0, hz + 1, NIGHT);
        stars(b, Math.round(hz * 0.85), 46);
        moon(b, Math.round(W * 0.74), Math.round(hz * 0.34), Math.round(G.clamp(W * 0.1, 8, 13)));
        fade(b, hz + 1, H, ['#33457e', '#22326a', '#192554', '#121b42', '#0e1536']);
        return b.c;
      }), 0, 0);
      const hill = still('hills', W, H, () => { const b = Px.brush(260, H); ridge(b, hz, hz * 0.22, '#1d2856', 1.3, hz + 1); return b.c; });
      const hx = -wrap(cam * 0.15, 260);
      for (let x = hx; x < W; x += 260) g.drawImage(hill, Math.round(x), 0);
      shine(g, Math.round(W * 0.74), hz + 2, gy - 8, G.clamp(W * 0.07, 6, 10), t, '#f7e8b4');
      glints(g, W, hz + 2, gy - 6, t, '#7f97d8', 16);
      const n = lampCount(v), span = Math.max(W + 40, n * 30);
      for (let i = 0; i < n; i++) {
        const x = wrap(i * (span / n) - cam * 0.45 + t * 1.5, span) - 20, y = hz + 7 + (i * 7) % Math.max(4, gy - 24 - hz);
        float(g, x, y, t, i);
        lights.push({ x, y, r: 13, a: 0.2 });
      }
      // 路：草坡、土路，远一点的树
      const strip = still('strip', W, H, () => { const b = Px.brush(192, H); bank(b, 0, 192, gy - 7, H, '#3c5a44'); b.r(0, gy + 1, 192, 13, '#a87c50').r(0, gy, 192, 1, '#c49a68').r(0, gy + 14, 192, 1, '#7a5638'); for (let i = 0; i < 40; i++) b.p(Math.floor(G.hash2(i, 77) * 192), gy + 2 + Math.floor(G.hash2(i, 78) * 11), '#8c6440'); return b.c; });
      for (let x = -wrap(cam, 192); x < W; x += 192) g.drawImage(strip, Math.round(x), 0);
      for (let i = Math.floor((cam - 40) / GAP); i * GAP < cam + W + 60; i++) {
        const x = 40 + i * GAP + GAP / 2 - cam, stop = v.stops[i];
        g.drawImage(O.sprite({ kind: 'tree', variant: wrap(i, 3), x: 0, y: 0, w: 1, h: 1 }, { state: v.s, time: 0, frame: 0, look: 'autumn' }).c, Math.round(x - 13), gy - 37);
        if (STOPS[stop]) lights.push(...STOPS[stop](g, Math.round(x - GAP / 2), gy - 3, t, v.s));
      }
      const step = go ? m.step : 0, y = gy + 8;
      person(g, S.him(v.s), 'right', cx - 13, y, { walk: step, hop: hop(v, HIM()) });
      person(g, S.her(v.s), !go && v.who === HER() ? 'left' : 'right', cx + 13, y, { walk: step, hop: hop(v, HER()) });
      held(g, cx + 1, y - 13 + (step ? Math.floor(step * 7) % 2 : 0));
      lights.push({ x: cx + 1, y: y - 7, r: 44 });
      night(g, W, H, 0.42, lights);
    },

    /** 小馆门口，老周站在灯下。 */
    gate(g, W, H, v) {
      const { gy } = lay(W, H), hz0 = gy - 20, t = v.t, cx = W >> 1, lv = v.s.buildings.restaurant, k = ease(t / 1.5);
      g.drawImage(still('gate', W, H, (b) => {
        const hz = gy - 20;
        fade(b, 0, hz + 6, NIGHT);
        stars(b, Math.round(hz * 0.8), 46);
        moon(b, Math.round(W * 0.16), Math.round(hz * 0.3), Math.round(G.clamp(W * 0.09, 7, 12)));
        ridge(b, hz + 6, hz * 0.18, '#1d2856', 2.2, gy);
        for (let i = 0, x = -4; x < W + 16; x += 24, i++) if (Math.abs(x - cx) > 34) treeAt(b, i % 3 === 0 ? 2 : i % 2, 'autumn', x, gy - 7);
        bank(b, 0, W, gy - 8, H, '#3c5a44');
        b.r(0, gy, W, 15, '#a87c50').r(0, gy - 1, W, 1, '#c49a68').r(0, gy + 15, W, 1, '#7a5638');
        return b.c;
      }), 0, 0);
      const lights = putShop(g, lv, cx + 4, gy).concat([{ x: W * 0.16, y: hz0 * 0.3, r: 20, cool: true }, { x: cx + 40, y: gy - 6, r: 24, a: 0.12 }]);
      person(g, S.OLD_ZHOU, 'left', Math.min(W - 11, cx + (lv < 4 ? 40 : 45)), gy + 7, { hop: hop(v, '老周') });
      const x = G.lerp(-30, cx - 14, k), walking = k < 0.99 ? t : 0;
      person(g, S.her(v.s), 'right', x - 21, gy + 9, { walk: walking });
      person(g, S.him(v.s), 'right', x, gy + 9, { walk: walking, hop: hop(v, HIM()) });
      held(g, x - 11, gy - 4);
      night(g, W, H, 0.42, lights.concat([{ x: x - 11, y: gy + 2, r: 40 }]));
    },

    /** 一碗鱼汤。 */
    table(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, cx = W >> 1, n = lampCount(v), wy = Math.round(gy * 0.36), ww = Math.min(62, W - 34);
      g.drawImage(still('table', W, H, (b) => {
        indoors(b, gy, ['#a8744a', '#8a5a36', '#b98658', '#7a4c2c', '#8f5f3a', '#9c6a42', '#7f5234', '#6a4228', '#5a3520']);
        // 窗外：月亮、河
        const w = Px.brush(ww, 34);
        fade(w, 0, 22, ['#121a48', '#1b2559', '#2c3a74']);
        stars(w, 16, 9);
        moon(w, Math.round(ww * 0.7), 10, 6);
        ridge(w, 22, 6, '#162049', 1, 23);
        fade(w, 23, 34, ['#33457e', '#1c2a5c']);
        b.r(cx - (ww >> 1) - 3, wy - 3, ww + 6, 40, '#5a3520').r(cx - (ww >> 1) - 2, wy - 2, ww + 4, 38, WOODL).put(w.c, cx - (ww >> 1), wy);
        b.r(cx - (ww >> 1) - 5, wy + 36, ww + 10, 3, '#5a3520').r(cx - (ww >> 1) - 5, wy + 36, ww + 10, 1, WOODL);
        return b.c;
      }), 0, 0);
      const x0 = cx - (ww >> 1), lights = [];
      for (let i = 0; i < Math.min(n, 6); i++) {                          // 窗外漂过的河灯
        const x = x0 + 3 + wrap(i * 17 + t * 1.2, ww - 6), y = wy + 26 + (i % 3) * 2;
        g.fillStyle = '#ffb0c4'; g.fillRect(Math.round(x) - 1, y, 3, 1);
        g.fillStyle = '#ffd65a'; g.fillRect(Math.round(x), y - 1, 1, 1);
        g.fillStyle = 'rgba(255,205,120,0.5)'; g.fillRect(Math.round(x) - 1, y + 2, 3, 1);
      }
      g.fillStyle = '#5a3520'; g.fillRect(cx, wy, 1, 34); g.fillRect(x0, wy + 16, ww, 1);
      const sway = Math.round(Math.sin(t * 1.1) * 1.2), lx = cx + sway, ly = Math.max(5, wy - 33);     // 桌子上头吊的灯
      g.fillStyle = '#5a3520'; g.fillRect(cx, 5, 1, ly - 3);
      g.drawImage(part('biglamp', () => Px.scale(X.lamp(), 2)), lx - 9, ly);
      lights.push({ x: lx, y: ly + 13, r: Math.max(64, gy * 0.6) }, { x: cx, y: gy - 12, r: 58 }, { x: cx, y: wy + 16, r: 40, cool: true });
      const wash = v.i > 8, sip = v.lt < 1.6 && v.i === 0;                 // 最后说到洗碗，他就站起来
      person(g, S.him(v.s), 'right', cx - 26, gy + 9 - (wash ? 0 : 3), { hop: hop(v, HIM()), flat: true });
      person(g, S.her(v.s), 'left', cx + 27, gy + 9, { hop: hop(v, HER()) });
      const tb = part('board', () => { const b = Px.brush(40, 26); b.r(0, 6, 38, 4, WOODL).r(0, 6, 38, 1, '#ecc48a').r(0, 10, 38, 2, WOODD).r(3, 12, 4, 13, WOOD).r(31, 12, 4, 13, WOOD).r(6, 12, 1, 13, WOODD).r(34, 12, 1, 13, WOODD).r(7, 16, 24, 2, WOOD); return out(b); });
      g.drawImage(tb, cx - 20, gy - 10);
      g.drawImage(part('bowl', () => { const b = Px.brush(20, 12); b.ell(9.5, 3.4, 9, 3, '#fff8e8').ell(9.5, 3.6, 7.6, 2.1, '#fff2d0').r(1, 4, 17, 3, '#6f9fc4').ell(9.5, 7, 7.6, 3.4, '#6f9fc4').r(6, 9, 7, 2, '#5b88ae').p(6, 3, '#6fbf55').p(12, 4, '#6fbf55').r(8, 2, 5, 2, '#c8b48a'); return out(b); }), cx - 11, gy - 14 - (sip ? Math.round(Math.sin(Math.min(1, v.lt / 0.8) * Math.PI) * 3) : 0));
      for (let i = 0; i < 6; i++) {                                       // 热气
        const k = wrap(t * 0.42 + i / 6, 1), y = gy - 16 - k * 26;
        g.fillStyle = `rgba(255,250,232,${0.75 * (1 - k) * Math.min(1, k * 5)})`;
        g.fillRect(Math.round(cx - 6 + (i % 3) * 6 + Math.sin(k * 6 + i) * 3), Math.round(y), k > 0.5 ? 2 : 3, 3);
      }
      if (v.s.cat.home) g.drawImage(X.cat('front'), cx - 6, gy + 9);
      night(g, W, H, 0.44, lights);
    },

    /** 一河的灯，两个人坐在岸边。 */
    river(g, W, H, v) { bigRiver(g, W, H, v, true); },
    /** 标题页：她一个人提着灯，在岸边等。 */
    title(g, W, H, v) { bigRiver(g, W, H, v, false); },
  };

  function bigRiver(g, W, H, v, both) {
    const t = v.t, hz = Math.round(H * (both ? 0.31 : 0.56)), gy = Math.round(H * (both ? 0.62 : 0.86)), mx = Math.round(W * (both ? 0.66 : H > W ? 0.84 : 0.8)), my = Math.round(H * (both ? 0.14 : H > W ? 0.06 : 0.15));
    g.drawImage(still('big:' + both, W, H, (b) => {
      fade(b, 0, hz + 1, NIGHT);
      stars(b, Math.round(hz * 0.9), 70);
      moon(b, mx, my, Math.round(G.clamp(W * 0.12, 10, 16)));
      ridge(b, hz, H * 0.07, '#1d2856', 1.3, hz + 1);
      ridge(b, hz, H * 0.035, '#162049', 4.1, hz + 1);
      fade(b, hz + 1, H, ['#33457e', '#22326a', '#192554', '#121b42', '#0e1536']);
      for (let x = 0; x < W; x++) {                                       // 近处的岸，左边高一点，小馆就在上头
        const top = gy + Math.round(3 * Math.sin(x * 0.05 + 1) - 7 * Math.max(0, 1 - x / (W * 0.62)) + G.hash2(x, 3));
        b.r(x, top, 1, H - top, '#2c4a40').p(x, top, '#4a6f56');
        if (G.hash2(x, 8) < 0.35) b.p(x, top + 3 + Math.floor(G.hash2(x, 6) * 20), '#223a36');
      }
      return b.c;
    }), 0, 0);
    shine(g, mx, hz + 2, gy, G.clamp(W * 0.1, 8, 15), t, '#f7e8b4');
    glints(g, W, hz + 2, gy, t, '#7f97d8', 34);
    const n = both ? lampCount(v) : Math.max(4, lampCount(v)), lights = [{ x: mx, y: my, r: 30, cool: true }];
    for (let i = 0; i < n * 3; i++) {                                     // 远处的只有一个光点，近处的看得清花瓣
      const q = ((i * 0.618) % 1) * 0.94 + 0.03, y = hz + 4 + (gy - hz - 10) * Math.pow(q, 1.15), x = wrap(G.hash2(i, 21) * (W + 30) + t * (0.8 + 2.2 * q), W + 30) - 15;
      if (q > 0.3) { float(g, x, y, t, i); lights.push({ x, y, r: 16, a: 0.2 }); }
      else { g.fillStyle = '#ff9a3c'; g.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); g.fillStyle = '#fff2a0'; g.fillRect(Math.round(x), Math.round(y) - 1, 1, 1); g.fillStyle = 'rgba(255,200,120,0.4)'; g.fillRect(Math.round(x) - 1, Math.round(y) + 2, 3, 1); lights.push({ x, y, r: 7, a: 0.2 }); }
    }
    const lv = v.s.buildings.restaurant, sx = both ? Math.max(14, Math.round(W * 0.2)) : Math.max(30, Math.round(W * 0.26));
    lights.push(...putShop(g, lv, sx, gy + 1).map((l) => Object.assign(l, { r: l.r * 0.8, a: 0.16 })));
    if (both) {
      const x = Math.max(sx + 44, Math.round(W * 0.7));
      person(g, S.her(v.s), 'up', x - 9, gy + 11, { flat: true });
      person(g, S.him(v.s), 'up', x + 8, gy + 11, { flat: true });
      g.fillStyle = '#2c4a40'; g.fillRect(x - 19, gy + 7, 38, 9);          // 坐着：下半身埋在草坡后头
      g.fillStyle = '#4a6f56'; for (let i = 0; i < 38; i++) g.fillRect(x - 19 + i, gy + 6 + Math.round(G.hash2(i, 41)), 1, 1);
      lights.push({ x, y: gy - 2, r: 34, a: 0.22 });
    } else {
      const x = Math.round(W * 0.7);
      person(g, S.her(v.s), 'up', x, gy + 10);
      held(g, x + 11, gy - 3);
      lights.push({ x: x + 11, y: gy + 3, r: 36 });
    }
    night(g, W, H, 0.3, lights);
  }

  // ---------- 回家路上看见的东西 ----------
  // 每个都画在 (x, y) 这块地上，返回它自己的灯。
  const env = (s) => ({ state: s, time: 0, frame: 0, look: 'autumn' });
  const plot = (s, id, w, h) => O.sprite({ kind: 'plot', id, level: Math.max(1, s.buildings[id]), x: 0, y: 0, w, h }, env(s)).c;
  const stand = (g, c, x, y) => g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height));
  /** 一盏挂在竹竿上的灯。 */
  function pole(g, x, y, h) {
    g.fillStyle = LINE; g.fillRect(x - 1, y - h, 3, h);
    g.fillStyle = '#c9b45a'; g.fillRect(x, y - h + 1, 1, h - 1);
    g.fillStyle = WOODD; g.fillRect(x, y - h, 6, 1);
    g.drawImage(X.lamp(), x + 1, y - h + 1);
    return { x: x + 5, y: y - h + 7, r: 40 };
  }
  /** 架在两根柱子上的横梁，底下能挂东西。 */
  const beam = (w, h) => part(`beam:${w}:${h}`, () => { const b = Px.brush(w, h); b.r(2, 2, 3, h - 2, WOOD).r(2, 2, 1, h - 2, WOODL).r(w - 5, 2, 3, h - 2, WOOD).r(w - 5, 2, 1, h - 2, WOODL).r(0, 0, w, 3, WOODD).r(0, 0, w, 1, WOODL); return out(b); });

  const STOPS = {
    glow(g, x, y, t) {
      const c = G.Icons.get('lampOn'), sway = Math.round(Math.sin(t * 1.8) * 1.4);
      stand(g, beam(38, 48), x, y);
      g.drawImage(c, x - (c.width >> 1) + sway, y - 45);
      return [{ x: x + sway, y: y - 28, r: 62 }];
    },
    hall(g, x, y, t, s) {
      const shed = part('shed', () => {
        const b = Px.brush(62, 48);
        b.r(6, 14, 3, 34, WOOD).r(6, 14, 1, 34, WOODL).r(53, 14, 3, 34, WOOD).r(53, 14, 1, 34, WOODL);
        for (let i = 0; i < 14; i++) { const k = Math.round((13 - i) * 0.8); b.r(k, i, 62 - k * 2, 1, i % 4 === 3 ? '#9c3f2e' : i % 4 === 0 ? '#ee8a72' : '#d8604a'); }
        b.r(4, 14, 54, 2, WOODD);
        return out(b);
      });
      stand(g, shed, x, y);
      const stage = s.buildings.restaurant >= 5 ? 'C' : 'B', get = (kind) => O.sprite({ kind, stage, x: 0, y: 0, w: 1, h: 1 }, env(s)).c;
      stand(g, get('chair'), x - 17, y); stand(g, get('table'), x, y + 1); stand(g, get('chair'), x + 17, y);
      g.drawImage(X.lamp(), x - 4, y - 32);
      return [{ x, y: y - 26, r: 44 }];
    },
    forte(g, x, y, t, s) {
      const c = part('easel', () => { const b = Px.brush(34, 42); b.r(5, 30, 3, 12, WOODD).r(26, 30, 3, 12, WOODD).r(0, 2, 34, 30, '#8f2f3a').r(0, 2, 34, 1, '#c8505a').r(2, 4, 30, 26, '#f2c84a').r(3, 5, 28, 24, '#fff3d6').r(12, 0, 10, 3, WOODD); return out(b); });
      stand(g, c, x, y);
      const id = Object.keys(s.forte)[0] || 'grilled_fish', q = G.Icons.get(id);
      g.drawImage(q, x - q.width / 2, y - 37 + Math.round(Math.sin(t * 2)));
      for (let i = 0; i < 3; i++) g.drawImage(X.mark('fine'), x - 13 + i * 9, y - 19);
      return [pole(g, x + 24, y, 40)];
    },
    garden(g, x, y, t, s) { stand(g, plot(s, 'garden', 3, 2), x, y); return [pole(g, x + 30, y, 40)]; },
    cat(g, x, y, t) {
      const box = part('crate', () => { const b = Px.brush(24, 15); b.r(0, 0, 24, 15, WOODL).r(0, 0, 24, 1, '#ecc48a').r(0, 7, 24, 1, WOODD).r(0, 14, 24, 1, WOODD).r(4, 0, 2, 15, WOOD).r(18, 0, 2, 15, WOOD); return out(b); });
      stand(g, box, x, y);
      stand(g, X.cat('front'), x, y - 14 + (Math.floor(t * 1.5) % 4 === 0 ? 1 : 0));
      return [pole(g, x + 20, y, 38)];
    },
    pier(g, x, y, t, s) {
      const bob = Math.round(Math.sin(t * 1.4));
      g.drawImage(boat('', false, 0), x - 40, y - 46 + bob);
      stand(g, plot(s, 'pier', 1, 1), x + 26, y);
      return [pole(g, x + 38, y, 42), { x: x - 30, y: y - 20, r: 30 }];
    },
    village(g, x, y, t, s) {
      const own = G.HOUSE_IDS.filter((id) => s.buildings[id] > 0).slice(0, 2), a = plot(s, own[0] || 'house1', 3, 3), b = plot(s, own[1] || 'house2', 3, 3);
      stand(g, a, x - 24, y - 2); stand(g, b, x + 24, y);
      return [{ x: x - 24, y: y - 12, r: 34 }, { x: x + 24, y: y - 10, r: 34 }, { x, y: y - 6, r: 20 }];
    },
    stars(g, x, y, t) {
      stand(g, beam(76, 40), x, y);
      const c = G.Icons.get('star');
      for (let i = 0; i < 5; i++) g.drawImage(c, x - 34 + i * 13, y - 34 + Math.round(Math.sin(t * 2 + i * 0.7)));
      return [{ x: x - 14, y: y - 26, r: 34 }, { x: x + 16, y: y - 26, r: 34 }];
    },
    fish(g, x, y, t, s) {
      stand(g, beam(72, 42), x, y);
      const list = Object.keys(s.stats.caught).filter((k) => s.stats.caught[k] > 0 && G.FISH[k]).slice(-4);
      (list.length ? list : ['crucian', 'carp', 'shrimp', 'bass']).forEach((sp, i) => {
        const fx = x - 25 + i * 16, sway = Math.round(Math.sin(t * 1.5 + i));
        g.fillStyle = WOODD; g.fillRect(fx + 1, y - 38, 1, 6);
        g.drawImage(G.Icons.get(sp), fx - 7 + sway, y - 33);
      });
      return [pole(g, x + 40, y, 44), { x: x - 14, y: y - 22, r: 32 }];
    },
    father(g, x, y) {
      const hut = part('hut', () => {
        const b = Px.brush(56, 42);
        b.r(6, 14, 3, 28, WOOD).r(6, 14, 1, 28, WOODL).r(46, 14, 3, 28, WOOD).r(46, 14, 1, 28, WOODL);
        for (let i = 0; i < 40; i++) for (let j = 0; j < 17; j++) if ((i + j) % 5 === 0 || (i - j + 40) % 5 === 0) b.p(8 + i, 17 + j - Math.round(Math.abs(i - 20) / 10), '#c9d4d8');      // 晾着的网
        for (let i = 0; i < 14; i++) { const k = Math.round((13 - i) * 0.9); b.r(k, i, 56 - k * 2, 1, i % 3 === 2 ? '#a88a42' : PAL.thatch); }
        return out(b);
      });
      stand(g, hut, x, y);
      stand(g, O.trap(3, 0), x - 15, y + 1);
      g.fillStyle = '#c9b45a'; for (let i = 0; i < 40; i++) g.fillRect(x + 22 + Math.round(i * 0.35), y - i, 1, 1);
      return [{ x, y: y - 16, r: 44 }];
    },
    gold(g, x, y, t, s) {
      stand(g, beam(70, 42), x, y);
      const n = Math.min(3, Object.keys(s.plaques).filter((id) => s.plaques[id] === 3).length || 3), c = part('gold', () => Px.scale(G.Icons.get('plaque3'), 1));
      for (let i = 0; i < n; i++) g.drawImage(c, x - 28 + i * 20, y - 35);
      g.fillStyle = '#c8353f'; for (const k of [-1, 1]) g.fillRect(x + k * 34 - 1, y - 40, 3, 16);
      return [{ x: x - 16, y: y - 26, r: 34 }, { x: x + 18, y: y - 26, r: 34 }];
    },
    tower(g, x, y, t, s) { return putShop(g, Math.max(6, s.buildings.restaurant), x, y); },
  };
  /** 坐车去邻镇（ride.js）。 */
  PICS.ride = PICS.row = (g, W, H, v) => G.RideArt.draw(g, W, H, v);      // 坐车、坐船去外镇
  V.night = night;
  V.STOPS = Object.keys(STOPS);
  /** 别的文件接着添画、添路上的停处时用的零件（story/lore.js）。 */
  V.kit = { NIGHT, still, part, fade, ridge, stars, moon, glints, shine, mist, night, person, hop, held, bank, treeAt, shop, pole, stand, beam, lay, ease, wrap, out, cast, go, since, indoors, boat, speck };
  /** 添几幅画、回家路上的几处停处。 */
  V.add = (pics, stops) => { G.join(PICS, pics); G.join(STOPS, stops); V.STOPS = Object.keys(STOPS); };
  V.names = () => Object.keys(PICS);

  /** 外镇的画晚到，故事先讲到了：画还没来，先放一片夜色。 */
  const blank = (g, W, H) => g.drawImage(still('blank', W, H, (b) => { fade(b, 0, H, NIGHT); return b.c; }), 0, 0);
  V.draw = (g, W, H, v) => {
    g.imageSmoothingEnabled = false;
    (PICS[v.pic] || blank)(g, W, H, v);
  };
})(globalThis.G = globalThis.G || {});
