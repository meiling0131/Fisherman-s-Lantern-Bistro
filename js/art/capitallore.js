// 「糊了的鱼」四幅画。台词里的 show 记在 v.mem 里。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, A = G.TownArt, S = G.Sprites, me = A.of('capital'), P = me.parts, { still, stand, since, lay, ease, stars, moon, fade, NIGHT, cast } = G.Scenery.kit, { hash2 } = G;
  const HER = '阿渔', HIM = '阿舟', HU = '胡掌柜', INK = '#2a2430', times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); }, look = (v) => A.look('capital', v.s), draw = (kind, v) => me.sprites[kind]({}, v.t, { look: look(v), state: v.s });
  const READER = [12, 23, 48].map((n) => ({ ...S.plain(n), cut: 'robe', hat: 'cap', hatColor: '#33313f' })), { put } = cast((n) => (n === HU ? A.LOOKS.capitalhu : READER[0]));
  const past = (v, name, sec = 0.6) => ease(since(v, name) / sec);
  const box = (g, col, x, y, w, h) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const street = (b, y, floor, v) => { const q = look(v); b.r(0, 0, b.w, b.h, '#8fb4c8'); for (let i = 0, x = (b.w >> 1) - 256; x < b.w; x += 64, i++) b.put(P.house(64, i % 6, 0, 4 + (i % 3), q), x, y - 92).put(P.house(64, (i * 5 + 2) % 6, 0, 1 + (i % 4), q), x - 24, y - 52); for (let Y = y; Y < b.h; Y += 64) for (let x = 0; x < b.w; x += 64) b.put(P.slabs(q, floor), x, Y); return b; };
  const shine = (g, x, y, r, a) => { g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.drawImage(P.halo(r), x - r, y - r); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };

  function capitalsign(g, W, H, v) {
    const { gy } = lay(W, H), x = Math.max(W >> 1, 62), hide = past(v, 'hide', 0.9), big = past(v, 'sign') - past(v, 'hide'), near = past(v, 'look', 1);
    g.drawImage(still('capital:sign' + look(v), W, H, (b) => { street(b, gy - 8, 0, v); stand(b.g, draw('capitalinn', v), x + 14, gy - 4); return b.c; }), 0, 0);
    put(g, v, HU, near || big ? 'left' : 'down', x + 16 - near * 20, gy + 3); put(g, v, HIM, 'right', x - 48 + hide * 10, gy + 6);
    if (near === 1) box(g, '#e8503a', x - 43, gy - 6, 2, 3);
    put(g, v, HER, 'right', x - 32, gy + 8);
    if (big > 0) stand(g, still('capital:big', 104, 64, (b) => { const q = P.goldfish(P.brush(50, 30), 0, 0); P.board(q, 10, 18, '金榜鱼', '#ffeb9c', INK); return b.put(Px.scale(Px.out(q), 2), 0, 0).c; }), W >> 1, -6 + big * 72 + 1.5 * Math.sin(v.t * 2));
  }

  function capitalcell(g, W, H, v) {
    const { gy } = lay(W, H), x = W >> 1, t = Math.floor(Math.max(0, since(v, 'words')) * 9), more = Math.floor(Math.max(0, since(v, 'more')) * 12), glow = past(v, 'lamp', 1.4);
    g.drawImage(still('capital:cell', W, H, (b) => {
      b.r(0, 0, W, H, '#1d1a28'); P.bricks(b, x - 58, 0, 116, gy + 2, ['#4a5468', '#666874', '#6f7d90', '#9093a0']); b.r(x - 58, gy + 2, 116, H, '#4a4450'); times(40, (i) => b.r(x - 56 + hash2(i, 1) * 108, gy + 4 + hash2(i, 2) * (H - gy), 4, 1, '#5c4f56'));
      for (const y of [gy - 26, gy - 8]) b.r(x - 53, y, 106, 5, '#ecc48a').r(x - 53, y + 3, 106, 2, '#a9713f').r(x - 53, y + 5, 106, 4, 'rgba(20,16,30,.45)');
      return b.r(x - 58, 0, 5, H, '#33313f').r(x + 53, 0, 5, H, '#33313f').r(x - 40, gy - 30, 9, 4, '#3a3a48').r(x - 28, gy - 28, 14, 2, '#efe9df').ell(x - 45, gy - 28, 2.4, 2, '#c6bba4').c;
    }), 0, 0);
    const X = x + 26, Y = gy - 52;
    if (glow) shine(g, X, Y, 30, glow * (0.6 + 0.08 * Math.sin(v.t * 5)));
    g.drawImage(P.mark('lamp', glow > 0.5), X - 9, Y - 7);
    const row = (k, a, c, n) => times(Math.min(k, n), (i) => [[0, 0, 5, 1], [2, 0, 1, 5], [0, 2, 5, 1], [0, 4, 4, 1], [4, 1, 1, 3], [0, 1, 1, 4]].forEach((q, j) => { if (hash2(i * 7 + a, j + c) > 0.42) box(g, '#c6c8d0', a + i * 7 + q[0], c + q[1], q[2], q[3]); }));
    [[x - 14, 0, 3], [x - 21, 8, 4]].forEach(([a, c, n], i) => row(t - i * 3, a, Y + c, n)); [[x - 48, -8, 5], [x + 14, -14, 4], [x - 44, 2, 2], [x + 35, 0, 2], [x + 12, 14, 5]].forEach(([a, c, n], i) => row(more - i * 3, a, Y + c, n));
    put(g, v, HIM, 'right', x - 10, gy + 12); put(g, v, HER, v.who === HER && t < 9 ? 'left' : 'up', x + 12, gy + 14);
  }

  const plate = (burnt) => still('capital:plate' + burnt, 1, 1, () => { const m = burnt ? INK : '#e08a2e'; return Px.out(P.brush(26, 13).ell(13, 8.5, 12.6, 4, '#cbdcdf').ell(13, 7.6, 12, 3.6, '#ffffff').ball(12, 5, 7, 3.4, m).line(18, 5, 22, 2, m).line(18, 6, 22, 9, m).r(21, 2, 1, 7, m).p(8, 4, '#ffffff')); });
  function capitalstove(g, W, H, v) {
    const { gy } = lay(W, H), tall = W < 130, x = (W >> 1) - (tall ? 2 : 44), y = gy - (tall ? 44 : 0), X = (W >> 1) + (tall ? 8 : 34);      // 窄屏上桌子挪到灶前头
    const gold = since(v, 'gold'), eat = since(v, 'eat'), smoke = since(v, 'smoke'), laugh = since(v, 'laugh') >= 0, [a, c] = eat >= 0 ? [X, gy - 9] : [x, y - 28 - 3 * Math.sin(Math.min(gold, 1.5) * 2)], puffs = (n, speed, fn) => times(n, (i) => fn((v.t * speed + i / n) % 1, i));
    g.drawImage(still('capital:yard' + look(v), W, H, (b) => street(b, y - 14, 1, v).c), 0, 0); stand(g, me.sprites.capitalstove({}, v.t, {}), x, y - 6);
    if (smoke >= 0) puffs(26, 0.32, (k, i) => { if (k * 3 < smoke) box(g, `rgba(38,30,42,${0.72 * (1 - k)})`, x - 8 + Math.sin(i * 2 + v.t) * 5 * k + k * 16, y - 34 - k * (y - 20), 5 + k * 16, 3 + k * 11); });
    put(g, v, HER, laugh ? 'left' : 'up', x + 8, y + 12 + (laugh ? Math.round(Math.abs(Math.sin(v.t * 11))) : 0), { flat: true }); put(g, v, HIM, laugh ? 'right' : 'up', x - 14, y + 12);
    if (smoke >= 1) for (const [p, q] of [[-12, 1], [-9, -1], [laugh ? 7 : 11, 0]]) box(g, INK, x + p, y + q, 2, 1);
    READER.forEach((q, i) => put(g, v, '赶考的' + i, 'down', X - 18 + i * 18, gy - 6, { look: q, hop: smoke >= 0 ? Math.round(6 * Math.abs(Math.sin(v.t * 7 + i * 1.3))) : eat >= 0 && eat < 5 ? -(Math.floor(v.t * 3 + i) % 2) : 0 }));
    stand(g, draw('capitaltable', v), X, gy + 10);
    if (gold >= 0) { stand(g, plate(smoke > 1.2), a, c); if (smoke < 1.2) puffs(6, 0.9, (k, i) => box(g, `rgba(255,240,190,${0.9 * (1 - k)})`, a - 12 + i * 5, c - 13 - k * 14, 1, 2)); }
    put(g, v, HU, 'left', X - 36, gy + (smoke >= 0 ? 16 : 2));
  }

  /** 夜里的城；返回一扇扇窗，从近到远。 */
  function city(b, W, top, base) {
    const at = [];
    fade(b, 0, top + 6, NIGHT); stars(b, top - 4, 50); b.ell(W * 0.2, top + 4, 40, 8, '#2f3c74').ell(W * 0.74, top + 4, 60, 10, '#2f3c74');
    times(9, (r) => {
      const k = r / 8, y = Math.round(top + (base - top) * Math.pow(k, 1.6)), h = Math.round(3 + 13 * k), w = 9 + 26 * k, roof = C.mix('#3c4a80', '#232a52', k), wall = C.mix('#2a3366', '#14183a', k);
      for (let i = 0, x = -hash2(r, 1) * w; x < W; x += w * (0.8 + 0.5 * hash2(i, r)), i++) { const up = Math.round(h * 0.7 * hash2(r, i)); b.r(x, y - up, w * 1.2, h * 2 + up + 8, wall).r(x - 1, y - up, w * 1.2 + 2, Math.max(2, h * 0.5), roof); times(1 + Math.round(3 * k + hash2(i, r + 5)), (j) => at.push([Math.round(x + 2 + j * (4 + 5 * k)), Math.round(y - up + h * 0.5 + 2 + 2 * k), k > 0.6 ? 2 : 1])); }
      if (r === 2) for (const d of [-26, 0, 28]) b.r(W * 0.58 + d - 8, y - 6, 16, 9, '#2a3366').r(W * 0.58 + d - 12, y - 8, 24, 3, '#4a5488').r(W * 0.58 + d - 7, y - 11, 14, 3, '#4a5488');
    });
    return at.reverse();
  }
  const lights = (g, at, k, t) => at.forEach(([x, y, s], i) => { if (i <= at.length * k && hash2(i, 9) < 0.86) box(g, `rgba(255,${190 + (i % 4) * 14},${110 + (i % 3) * 20},${0.72 + 0.28 * Math.sin(t * 1.3 + i)})`, x, y, s, s); });
  let near = [], far = [];
  /** 从城外望回来：城墙上小小的一盏。 */
  function afar(g, W, H, y, t) {
    const x = (W >> 1) + 36, n = 5 + Math.round(Math.sin(t * 3));
    g.drawImage(still(`capital:afar${W}x${H}`, W, H, (b) => {
      far = city(b, W, Math.round(y * 0.4), y - 26).filter(([a, c]) => c < y - 26 && (Math.abs(a - x + 68) > 42 || c < y - 68)); P.bricks(b, 0, y - 20, W, 20, ['#20233e', '#232a52', '#343960', '#3e4470']); for (let X = 0; X < W; X += 8) b.r(X, y - 24, 5, 5, '#343960'); b.r(0, y, W, H, '#10142c'); times(30, (i) => b.ell(hash2(i, 1) * W, y + 8 + hash2(i, 2) * 8, 9, 5, '#14183a'));
      const q = P.brush(84, 68).put(P.far(false), 0, 0); q.g.globalCompositeOperation = 'source-atop'; return b.put(q.r(0, 0, 99, 99, 'rgba(20,24,64,.6)').c, x - 110, y - 68).c;
    }), 0, 0);
    lights(g, far, 1, t); box(g, INK, x - 7, y - 32, 3, 9); box(g, INK, x + 5, y - 32, 3, 9); shine(g, x, y - 27, 34, 1); box(g, '#fff6d0', x - n, y - 27, n * 2 + 1, 1); box(g, '#fff6d0', x, y - 27 - n, 1, n * 2 + 1); box(g, '#fff6d0', x - 1, y - 28, 3, 3);
  }
  function capitalnight(g, W, H, v) {
    const { gy } = lay(W, H), x = W >> 1, take = since(v, 'take') >= 0, light = since(v, 'light'), end = past(v, 'far', 1.6);
    g.drawImage(still('capital:city', W, H, (b) => {
      near = city(b, W, Math.round(gy * 0.36), gy - 14).filter(([, c]) => c < gy - 22); moon(b, Math.round(W * 0.84), Math.round(gy * 0.14), 7);
      for (let X = 0; X < W; X += 64) for (let Y = gy - 4; Y < H; Y += 64) b.put(P.slabs('', 0), X, Y); b.r(0, gy - 4, W, H, 'rgba(18,20,58,.7)');
      for (let X = x % 22 - 22; X < W; X += 22) b.r(X + 3, gy - 20, 16, 17, '#4a4e74').r(X + 3, gy - 20, 16, 2, '#6a6f98').r(X + 9, gy - 13, 4, 5, '#14183a'); return b.r(0, gy - 10, W, 7, '#3e4470').r(0, gy - 10, W, 1, '#5c618a').c;
    }), 0, 0);
    lights(g, near, 0.12 + 0.88 * G.clamp(since(v, 'lit') / 4, 0, 1), v.t);
    const on = light < 0 ? 0 : light < 0.9 ? 0.35 + 0.3 * Math.sin(light * 22) : 1, [a, c] = light < 0 ? [x + 7, gy] : [x - 1, gy - 24];
    put(g, v, HIM, 'up', x - 15, gy + 10); put(g, v, HER, take && !on ? 'left' : 'up', x + 15, gy + 10);
    if (take) { box(g, '#5a3a2a', a - 3, c - 4, 7, 9); box(g, on ? '#f6d068' : '#c8a890', a - 2, c - 3, 5, 7); box(g, on ? '#fffbe0' : '#9f9078', a, c - 1 - Math.round(on), 1, 3); }
    if (on) shine(g, a, c, 44, on);
    if (end > 0) { const q = still('capital:sheet', W, H, (b) => b); afar(q.g, W, H, gy, v.t); g.globalAlpha = end; g.drawImage(q.c, 0, 0); g.globalAlpha = 1; }
  }

  P.halo = Px.halo([[0, '255,214,130', 0.75], [0.3, '255,170,80', 0.3], [1, '255,140,60', 0]]);
  G.Scenery.add({ capitalsign, capitalcell, capitalstove, capitalnight });
  A.add('capital', { cards: Object.assign(me.cards, { lamps: (b) => { afar(b.g, 116, 76, 64, 0); return b.c; } }) });
})(globalThis.G = globalThis.G || {});
