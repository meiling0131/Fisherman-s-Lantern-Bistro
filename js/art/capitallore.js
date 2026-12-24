// 「糊了的鱼」那四幅画：金榜鱼的招牌、那间号舍、客栈的灶台边、城墙上的灯。话在 story/capitallore.js，台词里的 show 记在 v.mem 里。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, A = G.TownArt, S = G.Sprites, me = A.of('capital'), P = me.parts, { still, stand, since, lay, ease, night, stars, moon, fade, NIGHT, cast } = G.Scenery.kit, { hash2 } = G, { out } = Px;
  const HER = '阿渔', HIM = '阿舟', HU = '胡掌柜', INK = '#2a2430', PALE = '#ecc48a', WOOD = '#a9713f', memo = Px.memo(), times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };
  const READER = [['#6f86a8', 1, 1], ['#8a7ab0', 2, 0], ['#7aa088', 1, 2]].map(([shirtColor, skin, hair]) => ({ skin, hair, style: 'short', shirtColor, pantsColor: '#3a3a50', cut: 'robe', hat: 'cap', hatColor: '#2f3648' }));      // 赶考的
  const { put } = cast((n) => (n === HU ? A.LOOKS.capitalhu : READER[0])), look = (v) => A.look('capital', v.s), draw = (kind, v, q) => me.sprites[kind](q || {}, v.t, { look: look(v), state: v.s });
  /** 那句说到以后，过了几成：0 到 1。 */
  const past = (v, name, sec = 0.6) => ease(since(v, name) / sec);
  /** 一条街：后头一排人家，脚下是地。 */
  const street = (b, y, floor, v) => { b.r(0, 0, b.w, b.h, '#8fb4c8'); for (let i = 0, x = (b.w >> 1) - 256; x < b.w; x += 64, i++) { b.put(P.house(64, i % 6, 0, 4 + (i % 3), look(v)), x, y - 92).put(P.house(64, (i * 5 + 2) % 6, 0, 1 + (i % 4), look(v)), x - 24, y - 52); } for (let Y = y; Y < b.h; Y += 64) for (let x = 0; x < b.w; x += 64) b.put(P.slabs(look(v), floor), x, Y); return b; };

  // ---------- 招牌 ----------
  const plaque = () => memo('plaque', () => { const b = Px.brush(50, 30); P.board(b, 10, 18, '金榜鱼', '#ffe9a8', INK); return Px.scale(out(P.goldfish(b, 0, 0)), 2); });
  function capitalsign(g, W, H, v) {
    const { gy } = lay(W, H), x = Math.max(W >> 1, 62), big = past(v, 'sign') - past(v, 'hide'), hide = past(v, 'hide', 0.9), near = past(v, 'look', 1);
    g.drawImage(still('capital:sign' + look(v), W, H, (b) => { street(b, gy - 8, 0, v); stand(b.g, draw('capitalinn', v), x + 14, gy - 4); return b.c; }), 0, 0);
    put(g, v, HU, near || big ? 'left' : 'down', x + 16 - near * 20, gy + 3);
    put(g, v, HIM, 'right', x - 48 + hide * 10, gy + 6);
    if (near === 1) { g.fillStyle = '#f0503a'; g.fillRect(x - 43, gy - 6, 2, 3); }                                   // 耳朵红了
    put(g, v, HER, 'right', x - 32, gy + 8);
    if (big > 0) { const y = Math.round(-68 + big * 72 + 1.5 * Math.sin(v.t * 2)); g.fillStyle = INK; for (const d of [-30, 28]) g.fillRect((W >> 1) + d, 0, 2, y + 2); stand(g, plaque(), W >> 1, y + 64); }      // 凑近了看，黑的
  }

  // ---------- 号舍 ----------
  const STROKE = [[0, 0, 5, 1], [2, 0, 1, 5], [0, 2, 5, 1], [0, 4, 4, 1], [4, 1, 1, 3], [1, 3, 3, 1], [0, 1, 1, 4]];
  function capitalcell(g, W, H, v) {
    const { gy } = lay(W, H), x = W >> 1, t = Math.max(0, since(v, 'words')), n = Math.floor(t * 9), more = Math.floor(Math.max(0, since(v, 'more')) * 12), glow = past(v, 'lamp', 1.4);
    g.drawImage(still('capital:cell', W, H, (b) => {
      b.r(0, 0, W, H, '#1d1a28'); P.bricks(b, x - 58, 0, 116, gy + 2, ['#50525f', '#666874', '#7b7e8b', '#9093a0']); b.r(x - 58, gy + 2, 116, H, '#4a4450'); times(40, (i) => b.r(x - 56 + hash2(i, 1) * 108, gy + 4 + hash2(i, 2) * (H - gy), 4, 1, '#5a5460'));
      for (const d of [-58, 53]) b.r(x + d, 0, 5, H, '#33313f').r(x + d + (d < 0 ? 4 : 0), 0, 1, H, '#8a8d9a');
      b.r(x - 53, gy - 26, 106, 5, PALE).r(x - 53, gy - 23, 106, 2, WOOD).r(x - 53, gy - 21, 106, 5, 'rgba(20,16,30,.45)').r(x - 53, gy - 8, 106, 5, '#d8b07a').r(x - 53, gy - 5, 106, 2, '#8f5f36').r(x - 53, gy - 3, 106, 4, 'rgba(20,16,30,.45)');
      b.r(x - 40, gy - 30, 9, 4, '#3a3a48').r(x - 28, gy - 28, 14, 2, '#f4ecd8').ell(x - 45, gy - 28, 2.4, 2, '#c8c0b0').p(x - 45, gy - 31, INK);      // 砚台、卷子、一截烧完的蜡
      return b.c;
    }), 0, 0);
    const X = x + 22, Y = gy - 56;
    if (glow > 0) { g.globalAlpha = glow * (0.75 + 0.08 * Math.sin(v.t * 5)); g.drawImage(P.halo(30), X - 26, Y - 22); g.globalAlpha = 1; }
    const cut = (px, py, w, h, c) => { g.fillStyle = c || (glow > 0 ? C.mix('#a8abb8', '#fff0c0', glow) : '#a8abb8'); g.fillRect(px, py, w, h); };
    for (const q of [[2, 0, 4, 1], [3, -3, 2, 3], [0, 1, 1, 7], [7, 1, 1, 7], [1, 8, 6, 1], [3, 9, 2, 3], [3, 3, 1, 4], [4, 2, 1, 4], [5, 4, 1, 2]]) cut(X + q[0], Y + q[1], q[2], q[3]);                         // 指甲盖大的一盏
    const row = (k, px, py, len) => times(len, (i) => { if (i < k) STROKE.forEach(([a, c, w, h], j) => { if (hash2(i * 7 + px, j + py) > 0.42) cut(px + i * 7 + a, py + c, w, h, '#c6c9d4'); }); });
    row(n, x - 14, Y + 1, 3); row(n - 3, x - 21, Y + 9, 4);
    [[x - 48, Y - 6, 5], [x + 14, Y - 12, 4], [x - 44, Y + 4, 2], [x + 33, Y + 2, 2], [x - 6, Y - 9, 2], [x + 12, Y + 16, 5]].forEach(([a, c, len], i) => row(more - i * 3, a, c, len));
    put(g, v, HIM, 'right', x - 10, gy + 12); put(g, v, HER, v.who === HER && n < 1 ? 'left' : 'up', x + 12, gy + 14);
  }

  // ---------- 灶台边 ----------
  const plate = (burnt) => memo('plate:' + burnt, () => { const [d, m, l] = burnt ? ['#17131c', '#2a2430', '#4a4252'] : ['#a8581e', '#e08a2e', '#ffd070'], b = Px.brush(26, 13); return out(b.ell(13, 8.5, 12.6, 4, '#c8d4e0').ell(13, 7.6, 12, 3.6, '#ffffff').ell(13, 8, 9, 2.4, burnt ? '#e8e0d8' : '#d8742a').ell(12, 5.6, 7, 3.2, d).ell(12, 5, 6.6, 2.8, m).ell(10.5, 4.2, 4, 1.4, l).line(18, 5, 22, 2, m).line(18, 6, 22, 9, m).r(21, 2, 1, 7, m).p(8, 4, '#fff').r(13, 4, 1, 3, d).r(15, 4, 1, 3, d)); });
  function capitalstove(g, W, H, v) {
    const { gy } = lay(W, H), tall = W < 130, x = tall ? (W >> 1) - 2 : (W >> 1) - 44, y = tall ? gy - 44 : gy, X = tall ? (W >> 1) + 8 : (W >> 1) + 34;      // 灶在 x、y，桌子在 X：窄的屏幕上一个在后、一个在前
    const gold = since(v, 'gold'), eat = since(v, 'eat'), smoke = since(v, 'smoke'), laugh = since(v, 'laugh') >= 0, [a, c] = eat >= 0 ? [X, gy - 9] : [x, y - 28 - Math.round(3 * Math.sin(Math.min(gold, 1.5) * 2))];
    const puffs = (n, speed, fn) => times(n, (i) => fn((v.t * speed + i / n) % 1, i)), dot = (color, px, py, w, h) => { g.fillStyle = color; g.fillRect(Math.round(px), Math.round(py), Math.round(w), Math.round(h)); };
    g.drawImage(still('capital:yard' + look(v), W, H, (b) => street(b, y - 14, 1, v).c), 0, 0);
    stand(g, me.sprites.capitalstove({}, v.t, { state: null }), x, y - 6);
    if (smoke >= 0) puffs(26, 0.32, (k, i) => { if (k * 3 < smoke) dot(`rgba(38,30,42,${(0.72 * (1 - k)).toFixed(2)})`, x - 8 + Math.sin(i * 2 + v.t) * 5 * k + k * 16, y - 34 - k * (y - 20), 5 + k * 16, 3 + k * 11); });
    put(g, v, HER, laugh ? 'left' : 'up', x + 8, y + 12 + (laugh ? Math.round(Math.abs(Math.sin(v.t * 11))) : 0), { flat: true }); put(g, v, HIM, laugh ? 'right' : 'up', x - 14, y + 12);
    if (smoke >= 1) for (const [px, py] of [[-12, 1], [-11, 1], [-9, -1], [laugh ? 7 : 11, 0]]) dot(INK, x + px, y + py, 2, 1);                       // 两个人脸上都抹了黑
    if (laugh) puffs(3, 1.2, (k, i) => { const px = x - k * 8 + i * 9; dot(`rgba(255,214,90,${(1 - k).toFixed(2)})`, px, y - 14 - k * 9, 3, 1); g.fillRect(Math.round(px + 1), Math.round(y - 15 - k * 9), 1, 3); });
    READER.forEach((q, i) => put(g, v, '赶考的' + i, 'down', X - 18 + i * 18, gy - 6, { look: q, hop: smoke >= 0 ? Math.round(6 * Math.abs(Math.sin(v.t * 7 + i * 1.3))) : eat >= 0 && eat < 5 ? -(Math.floor(v.t * 3 + i) % 2) : 0 }));
    stand(g, draw('capitaltable', v), X, gy + 10);
    if (gold >= 0) { stand(g, plate(smoke >= 1.2 ? 1 : 0), a, c); if (smoke < 1.2) puffs(6, 0.9, (k, i) => dot(`rgba(255,240,190,${(0.9 * (1 - k)).toFixed(2)})`, a - 12 + i * 5, c - 13 - k * 14, 1, 2)); }
    put(g, v, HU, 'left', X - 36, gy + (smoke >= 0 ? 16 : 2));
  }

  // ---------- 城墙上的灯 ----------
  /** 夜里的城，从 top（天边）到 base（脚下）一层层屋脊；返回一扇扇窗 [x, y, 多大]，从近到远。 */
  function city(b, W, top, base) {
    const at = [], n = 9;
    fade(b, 0, top + 6, NIGHT); stars(b, top - 4, 50); b.ell(W * 0.2, top + 4, 40, 8, '#2f3c74').ell(W * 0.74, top + 4, 60, 10, '#2f3c74');
    for (let r = 0; r < n; r++) {
      const k = r / (n - 1), y = Math.round(top + (base - top) * Math.pow(k, 1.6)), h = Math.round(3 + 13 * k), w = 9 + 26 * k, roof = C.mix('#3c4a80', '#232a52', k), wall = C.mix('#2c376a', '#161a3a', k);
      for (let i = 0, x = -hash2(r, 1) * w; x < W; x += w * (0.8 + 0.5 * hash2(i, r)), i++) { const up = Math.round(h * 0.7 * hash2(r, i)); b.r(x, y - up, w * 1.2, h * 2 + up + 8, wall).r(x - 1, y - up, w * 1.2 + 2, Math.max(2, h * 0.5), roof).r(x + 1, y - up - 1, w * 1.2 - 2, 1, C.lit(roof, 0.16)); times(1 + Math.round(3 * k + hash2(i, r + 5)), (j) => at.push([Math.round(x + 2 + j * (4 + 5 * k)), Math.round(y - up + h * 0.5 + 2 + 2 * k), k > 0.6 ? 2 : 1])); }
      if (r === 2) for (const [d, s] of [[-26, 0.8], [0, 1.2], [28, 0.8]]) b.r(W * 0.58 + d - 9 * s, y - 6 * s, 18 * s, 9, '#2a3366').r(W * 0.58 + d - 13 * s, y - 8 * s, 26 * s, 3, '#4a5488').r(W * 0.58 + d - 8 * s, y - 11 * s, 16 * s, 3, '#4a5488');      // 宫里的大殿，黑着
    }
    return at.reverse();
  }
  /** 一城的灯亮到第几盏。 */
  const lights = (g, at, k, t) => at.forEach(([x, y, s], i) => { if (i > at.length * k || hash2(i, 9) > 0.86) return; g.fillStyle = `rgba(255,${190 + (i % 4) * 14},${110 + (i % 3) * 20},${(0.72 + 0.28 * Math.sin(t * 1.3 + i)).toFixed(2)})`; g.fillRect(x, y, s, s); });
  const spark = (g, x, y, t) => { g.globalCompositeOperation = 'lighter'; g.drawImage(P.halo(34), x - 34, y - 34); g.globalCompositeOperation = 'source-over'; const n = 5 + Math.round(Math.sin(t * 3)); g.fillStyle = '#fff6d0'; g.fillRect(x - n, y, n * 2 + 1, 1); g.fillRect(x, y - n, 1, n * 2 + 1); g.fillRect(x - 1, y - 1, 3, 3); };
  let near = [], far = [];
  /** 从城外望回来：一城的灯底下一道城墙，墙头小小的一盏。画在 g 上，y 是墙根。 */
  function afar(g, W, H, y, t) {
    g.drawImage(still(`capital:afar${W}x${H}`, W, H, (b) => {
      far = city(b, W, Math.round(y * 0.4), y - 26).filter(([a, c]) => c < y - 26 && (Math.abs(a - (W >> 1) + 32) > 42 || c < y - 68)); P.bricks(b, 0, y - 20, W, 20, ['#20233e', '#2b2f50', '#343960', '#3e4470']); for (let x = 0; x < W; x += 8) b.r(x, y - 24, 5, 5, '#343960'); b.r(0, y, W, H, '#10142c'); times(30, (i) => b.ell(hash2(i, 1) * W, y + 8 + hash2(i, 2) * 8, 9, 5, '#141a36'));
      const gate = P.far(false), c = Px.brush(gate.width, gate.height); c.put(gate, 0, 0).g.globalCompositeOperation = 'source-atop'; c.g.fillStyle = 'rgba(20,24,64,.6)'; c.g.fillRect(0, 0, 99, 99); return b.put(c.c, (W >> 1) - 74, y - 68).c;
    }), 0, 0);
    lights(g, far, 1, t);
    const x = (W >> 1) + 36; g.fillStyle = '#0c1028'; for (const d of [-7, 5]) { g.fillRect(x + d, y - 29, 3, 6); g.fillRect(x + d, y - 32, 3, 3); }
    spark(g, x, y - 27, t);
  }
  function capitalnight(g, W, H, v) {
    const { gy } = lay(W, H), x = W >> 1, take = since(v, 'take'), light = since(v, 'light'), end = past(v, 'far', 1.6), lit = 0.12 + 0.88 * G.clamp(since(v, 'lit') / 4, 0, 1);
    g.drawImage(still('capital:city', W, H, (b) => {
      near = city(b, W, Math.round(gy * 0.36), gy - 14).filter(([, c]) => c < gy - 22); moon(b, Math.round(W * 0.84), Math.round(gy * 0.14), 7);
      b.r(0, gy - 6, W, H, '#3a3f60'); for (let X = 0; X < W; X += 64) for (let Y = gy - 4; Y < H; Y += 64) b.put(P.slabs('', 0), X, Y); b.r(0, gy - 4, W, H, 'rgba(18,20,58,.62)');
      for (let X = x % 22 - 22; X < W; X += 22) b.r(X + 3, gy - 20, 16, 17, '#4a4e74').r(X + 3, gy - 20, 16, 2, '#6a6f98').r(X + 18, gy - 18, 1, 15, '#2c3054').r(X + 9, gy - 13, 4, 5, '#14183a'); return b.r(0, gy - 10, W, 7, '#40446a').r(0, gy - 10, W, 1, '#5c618a').c;
    }), 0, 0);
    lights(g, near, lit, v.t);
    const on = light < 0 ? 0 : light < 0.9 ? 0.35 + 0.3 * Math.sin(light * 22) : 1, X = x - 1, Y = gy - 24;
    put(g, v, HIM, 'up', x - 15, gy + 10); put(g, v, HER, take >= 0 && light < 0 ? 'left' : 'up', x + 15, gy + 10);
    if (take >= 0) { const [a, c] = light < 0 ? [x + 7, gy] : [X, Y]; g.fillStyle = '#5a3a2a'; g.fillRect(a - 3, c - 4, 7, 9); g.fillStyle = on ? '#ffcf6a' : '#c8a890'; g.fillRect(a - 2, c - 3, 5, 7); g.fillStyle = on ? '#fffbe0' : '#a88a78'; g.fillRect(a, c - 1 - Math.round(on), 1, 3); }
    if (on) { g.globalAlpha = on; g.globalCompositeOperation = 'lighter'; g.drawImage(P.halo(44), X - 44, Y - 44); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    if (end > 0) { g.globalAlpha = end; const c = still('capital:sheet', W, H, (b) => b); afar(c.g, W, H, gy, v.t); g.drawImage(c.c, 0, 0); g.globalAlpha = 1; }
  }

  P.halo = Px.halo([[0, '255,214,130', 0.75], [0.3, '255,170,80', 0.3], [1, '255,140,60', 0]]);
  G.Scenery.add({ capitalsign, capitalcell, capitalstove, capitalnight });
  A.add('capital', { cards: Object.assign(me.cards, { lamps: (b) => { afar(b.g, 116, 76, 64, 0); return b.c; } }) });
})(globalThis.G = globalThis.G || {});
