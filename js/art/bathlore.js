// 支线「底下是活的」的画：猫挑中的那块地、贴着地听的竹筒、一捧一捧挖开的热泉、婆婆下山来泡、隔着竹篱说话。画法和零件跟 scenery.js 一样，台词在 story/bathlore.js。晚到的。
// 竹筒和挖泉那两幅把地切开来看：草皮底下是一层一层的土，最底下一汪热水，咕嘟一声就亮一下。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, A = G.BathArt, { puff } = G.TownArt.kit;
  const { NIGHT, still, part, fade, ridge, stars, moon, shine, night, treeAt, stand, lay, ease, wrap, out, cast, since } = G.Scenery.kit;
  const { lit, dim, mix } = C, { clamp, hash2 } = G;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', LINE = PAL.line, BAMBOO = A.BAMBOO, WATER = A.WATER;

  // ---------- 人 ----------

  const HER = G.Story.HER, HIM = G.Story.HIM, LAO = '老周', PO = '守温泉的温婆婆', { look, put } = cast((n) => (n === PO ? A.PO : S.OLD_ZHOU));
  /** 说到那句以后，secs 秒里从 0 长到 1。 */
  const grow = (v, name, secs) => { const t = since(v, name); return t < 0 ? 0 : ease(t / (secs || 0.5)); };
  const bob = (v, n) => (v.who === n && v.lt < 0.24 ? 1 : 0);
  /** 上半身照旧，腿换一种摆法。w × h 的画布，人的头在 (1, 0)，fn 画腿。 */
  const posed = (kind, who, dir, h, fn) => part(`bath:${kind}:${JSON.stringify(who)}:${dir}`, () => {
    const from = S.char(who), b = Px.brush(18, h), cloth = who.pantsColor || PAL.pants[who.pants % PAL.pants.length];
    b.g.drawImage(from.down[0], 0, 14, 16, 5, 1, 14, 16, 5);
    fn(b, cloth, PAL.skin[(who.skin || 0) % PAL.skin.length]);
    b.g.drawImage(from[dir][0], 0, 0, 16, 15, 1, 0, 16, 15);
    return b.c;
  });
  /** 跪坐着。 */
  const kneel = (who, dir) => posed('kneel', who, dir, 24, (b, cloth) => b.r(3, 18, 12, 6, LINE).r(4, 18, 10, 4, cloth).r(4, 18, 10, 1, lit(cloth, 0.2)).r(8, 19, 2, 3, dim(cloth, 0.3)).r(4, 22, 10, 1, dim(cloth, 0.35)));
  /** 坐在水边，裤腿卷到膝盖，两只脚垂下来：kick 0、1 是哪只脚翘着。 */
  const perch = (who, kick) => posed('perch' + kick, who, 'down', 32, (b, cloth, skin) => {
    b.r(3, 18, 12, 5, LINE).r(4, 18, 10, 4, cloth).r(4, 18, 10, 1, lit(cloth, 0.2)).r(8, 19, 2, 3, dim(cloth, 0.3));
    for (const s of [0, 1]) { const x = 4 + s * 6, n = 27 + (s === kick ? 0 : 2); b.r(x - 1, 21, 6, n - 19, LINE).r(x, 21, 4, 2, dim(cloth, 0.15)).r(x, 23, 4, n - 22, skin).r(x + 3, 23, 1, n - 22, dim(skin, 0.18)).r(x, n, 4, 1, dim(skin, 0.1)); }
  });
  /** 趴在地上，脸朝下，头在左边。 */
  const prone = (who) => part('bath:prone:' + JSON.stringify(who), () => { const c = S.char(who).left[0], b = Px.brush(c.height, c.width); b.g.translate(0, c.width); b.g.rotate(-Math.PI / 2); b.g.drawImage(c, 0, 0); return b.c; });
  const shade = (g, x, y, w) => { g.fillStyle = PAL.shadow; g.fillRect(Math.round(x - w / 2), Math.round(y) - 1, w, 2); };
  const down = (g, v, n, dir, x, y) => { shade(g, x, y, 14); g.drawImage(kneel(look(v, n), dir), Math.round(x) - 9, Math.round(y) - 24 - bob(v, n)); };

  // ---------- 猫 ----------

  const FUR = { o: '#f0a040', d: '#c87428', w: '#fff8e8', z: '#8a4a24', n: '#e8707a', p: '#f7b4bc' };
  const FLAT = {
    // 四脚朝天，头在左边，尾巴在右边
    back: [
      ['......ww.ww......ww.ww..', '......ow.wo......ow.wo..', '......oo.oo.....ooo.ooo.', '..n...oo.oo.....ooo.ooo.', '.wwwoowwwwwwwwwwwwooooo.', 'wwoooowwwwwwwwwwwwwoooo.', 'ozooooowwwwwwwwwwwwoooo.', 'oozoooooowwwwwwwwwooooo..', 'oooooodoodoodoodoooooooo', '.oo.oodoodoodoodooooo..oo', '.o..o.ooooooooooooo.....o'],
      ['.....ww..ww.....ww..ww..', '.....ow..wo.....ow..wo..', '......oo.oo.....ooo.ooo.', '..n...oo.oo.....ooo.ooo.', '.wwwoowwwwwwwwwwwwooooo.', 'wwoooowwwwwwwwwwwwwoooo.', 'ozooooowwwwwwwwwwwwoooo.', 'oozoooooowwwwwwwwwooooo..', 'oooooodoodoodoodooooooooo', '.oo.oodoodoodoodooooo..o.', '.o..o.ooooooooooooo......'],
    ],
    // 摊成一张饼，肚子贴着地
    pie: [
      ['..o...o...................', '..oo.oo.....ooooo.........', '.ooodoooooodoodoodoo......', 'oozooozoodoodoodoodooo....', 'ooownwooodoodoodoodooooooo', '.wwwwwwwooooooooooooo..oo.', 'wwwwwwwwwww..owwwwwww.....'],
      ['..o...o.....oooooo........', '..oo.oo..oodoodoodoo......', '.ooodoooodoodoodoodooo....', 'oozooozoodoodoodoodooo..oo', 'ooownwooodoodoodoodoooooo.', '.wwwwwwwooooooooooooo.....', 'wwwwwwwwwww..owwwwwww.....'],
    ],
  };
  const flat = (kind, step) => part(`bath:cat:${kind}:${step}`, () => out(Px.map(FLAT[kind][step], FUR)));

  // ---------- 西岸 ----------

  const season = (v) => G.Year.look(v.s) || 'autumn';
  const GRASS = { spring: '#7db654', summer: '#5fa14a', autumn: '#a89c4a', snow: '#e9f1f8' }, DARK = { spring: '#35563f', summer: '#2f5140', autumn: '#4a5340', snow: '#8a9abc' };
  const SKY = ['#6fb2dc', '#9ccbe2', '#d4e6e4', '#f6e7c0', '#ffdca4'];
  /** 远处的雪山：云顶镇就在那上头，山腰上一缕热气。 */
  function peak(b, cx, base, w, h, dark) {
    const [snow, shadeSnow, rock, shadeRock] = dark ? ['#8fa0d0', '#6f80b8', '#3a4a86', '#2c3a72'] : ['#ffffff', '#cfe0f0', '#a3bbd6', '#89a3c4'];
    for (let x = -w; x <= w; x++) {
      const k = 1 - Math.abs(x) / w, top = Math.round(base - h * Math.pow(k, 1.15) - hash2(x + w, cx) * 2 * k), cap = Math.round(top + h * 0.34 * k + ((x + w) % 7 < 3 ? 3 : 0) + hash2(x, 4) * 3), right = x > hash2(x, 9) * 6;
      b.r(cx + x, top, 1, base - top, right ? shadeRock : rock);
      if (cap > top) b.r(cx + x, top, 1, Math.min(base, cap) - top, right ? shadeSnow : snow);
    }
  }
  /** 天、雪山、林子、草地。hz 是林子脚下。 */
  const west = (W, H, v, hz, dark) => still(`bath:west:${hz}:${dark ? 1 : 0}:${season(v)}`, W, H, (b) => {
    const at = season(v), grass = (dark ? DARK : GRASS)[at], mx = Math.round(W * (H > W ? 0.76 : 0.82));
    fade(b, 0, hz + 2, dark ? NIGHT : SKY);
    if (dark) { stars(b, Math.round(hz * 0.8), 46); moon(b, mx, Math.round(hz * 0.3), Math.round(clamp(W * 0.07, 7, 10))); } else for (const [x, y, r] of [[0.14, 0.2, 9], [0.62, 0.14, 7], [0.9, 0.34, 11]]) puff(b, W * x, hz * y, r, '#fffaf0', '#f0e2cc');
    const big = Math.round(clamp(W * 0.24, 34, 58));
    peak(b, Math.round(W * 0.34) + big * 0.7, hz, Math.round(big * 0.62), Math.round(hz * 0.4), dark); peak(b, Math.round(W * 0.34), hz, big, Math.round(hz * 0.66), dark);
    ridge(b, hz + 3, hz * 0.2, dark ? '#1c2858' : '#8fae9c', 1.4, hz + 6);
    for (let i = 0, x = -6; x < W + 16; x += 17, i++) if (Math.abs(x - W * 0.34) > big * 0.5 || i % 3) treeAt(b, (i * 7 + 1) % 3, at, x, hz + 5 - (i % 2) * 3);
    for (let y = hz + 3; y < H; y++) b.r(0, y, W, 1, mix(grass, dim(grass, 0.16), clamp((y - hz) / (H - hz), 0, 1)));
    for (let i = 0; i < W * 1.6; i++) { const x = Math.floor(hash2(i, 87) * W), y = hz + 6 + Math.floor(hash2(i, 88) * (H - hz - 6)), c = i % 3 ? dim(grass, 0.12) : lit(grass, 0.16); b.p(x, y, c).p(x + 2, y, c).p(x + 1, y + 1, c); }
    return b.c;
  });
  /** 底下是热的那一小块：什么时候都绿着，开着小花；雪天边上化出一圈湿土。(cx, y) 是正中。 */
  function warm(b, cx, y, rx, ry, at, dark) {
    const tone = (c) => (dark ? mix(c, '#1d2856', 0.5) : c), edge = (a) => 1 + 0.07 * Math.sin(a * 5 + 1) + 0.06 * Math.sin(a * 9) + 0.05 * hash2(Math.round(a * 14), 3);
    for (let j = -ry - 3; j <= ry + 3; j++) for (let i = -rx - 8; i <= rx + 8; i++) {
      const a = Math.atan2(j / ry, i / rx), d = Math.hypot(i / rx, j / ry) / edge(a), h = hash2(i + 500, j + 70);
      if (d < 1) b.p(cx + i, y + j, tone(h < 0.16 ? '#4f9a3c' : h > 0.84 ? '#a8e070' : d > 0.86 ? '#5fa844' : '#74bf4c'));
      else if (d < 1.13 && at === 'snow') b.p(cx + i, y + j, tone(h < 0.5 ? '#a58a6a' : '#c4ad8c')); else if (d < 1.1) { if (h < 0.55) b.p(cx + i, y + j, tone('#6aa648')); }
    }
    for (let i = 0; i < rx * 0.55; i++) {
      const a = hash2(i, 41) * Math.PI * 2, r = Math.sqrt(hash2(i, 42)) * 0.88, x = Math.round(cx + Math.cos(a) * rx * r), q = Math.round(y + Math.sin(a) * ry * r), col = ['#ffffff', '#ffd65a', '#ff9ab0'][i % 3];
      b.p(x, q + 1, tone('#3f8434')).p(x - 1, q, tone(col)).p(x + 1, q, tone(col)).p(x, q - 1, tone(col)).p(x, q, tone(i % 3 === 1 ? '#e8901e' : '#ffe27a'));
    }
  }

  // ---------- 热气、水 ----------

  const wisp = (r) => part('bath:wisp:' + r, () => { const b = Px.brush(r * 2 + 3, r * 2 + 1); return b.ell(r + 1.5, r + 0.5, r + 1, r, '#ffffff').c; });
  /** 从 (x, y) 左右 w 宽的一片地方冒上来的热气，升 h 高；n 团，a 多浓。 */
  function steam(g, x, y, w, h, t, n, a) {
    for (let i = 0; i < n; i++) {
      const k = wrap(t * (0.13 + 0.05 * hash2(i, 3)) + i / n, 1), r = 2 + Math.round(k * 3), c = wisp(r);
      g.globalAlpha = a * Math.sin(Math.PI * Math.pow(k, 0.7));
      g.drawImage(c, Math.round(x + (hash2(i, 5) - 0.5) * w + Math.sin(t * 0.8 + i * 2) * (1 + k * 3) - r), Math.round(y - k * h - r));
    }
    g.globalAlpha = 1;
  }
  /** 季节里飘着的：雪、花瓣、落叶；夏天的夜里是萤火虫。 */
  function drift(g, W, H, v, dark) {
    const at = season(v), t = v.t, fly = at === 'summer';
    if (fly && !dark) return;
    const cols = { snow: ['#ffffff', '#e4eefa'], spring: ['#ffc4d0', '#ff9ab0'], autumn: ['#f0a040', '#d8604a'], summer: ['#d8ff8a', '#a8f06a'] }[at], n = at === 'snow' ? 34 : fly ? 9 : 10;
    for (let i = 0; i < n; i++) {
      const a = hash2(i, 61), b = hash2(i, 62), x = fly ? a * W + Math.sin(t * 0.5 + i * 2) * 9 : wrap(a * W + Math.sin(t * 0.7 + i) * 6 + t * 3, W), y = fly ? H * (0.4 + b * 0.3) + Math.cos(t * 0.6 + i) * 6 : wrap(b * H + t * (at === 'snow' ? 9 : 6) * (0.7 + b * 0.6), H);
      if (fly && Math.sin(t * 2 + i * 1.7) < -0.1) continue;
      g.fillStyle = cols[i % 2]; g.fillRect(Math.round(x), Math.round(y), at === 'snow' || fly ? 1 + (i % 5 === 0) : 2, 1 + (i % 5 === 0));
    }
  }
  /** 一个圆溜溜的泡，正中是 (x, y)。 */
  function bubble(g, r, x, y) { g.drawImage(part('bath:bubble:' + r, () => { const n = r * 2 + 1, b = Px.brush(n, n); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d < r + 0.45) b.p(r + i, r + j, d > r - 0.6 ? '#ffffff' : WATER[1]); } return b.c; }), Math.round(x) - r, Math.round(y) - r); }
  /** 水面上荡开的一圈一圈。 */
  function rings(g, x, y, k, col) {
    if (k <= 0 || k >= 1) return;
    g.fillStyle = col || '#eafcff'; g.globalAlpha = 1 - k;
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * (5 + k * 20)), Math.round(y + Math.sin(a) * (1.6 + k * 6.4)), 1, 1); }
    g.globalAlpha = 1;
  }

  // ---------- 切开来看的地 ----------

  // 地面比平常高一截，好露出底下：gy 草皮，deep 热水那一汪的正中，都躲开底下的字幕
  const cut = (W, H) => { const gy = Math.round(H * 0.47), low = Math.round(H * (H > W ? 0.77 : 0.73)); return { gy, cx: W >> 1, deep: low - 10, rx: Math.round(clamp(W * 0.24, 30, 46)), hz: gy - 9 }; };
  /** 草皮底下一层一层的土：树根、石子、小螺壳。 */
  const earth = (W, H, v) => still('bath:earth:' + season(v), W, H, (b) => {
    const q = cut(W, H), at = season(v), top = GRASS[at];
    b.g.drawImage(west(W, H, v, q.hz), 0, 0);
    warm(b, q.cx, q.gy - 3, Math.min(W * 0.36, 66), 5, at);
    for (let x = 0; x < W; x++) {
      const near = Math.abs(x - q.cx) < Math.min(W * 0.36, 66) + Math.sin(x) * 2, turf = near ? '#6fbf48' : top, lip = 2 + Math.floor(hash2(x, 12) * 3);
      for (let y = q.gy; y < H; y++) {
        const d = y - q.gy, wave = Math.sin(x * 0.07 + 1) * 2 + Math.sin(x * 0.19) * 1.2, n = hash2(x, y), col = d < 10 + wave ? '#7a5238' : d < 24 + wave * 1.4 ? '#946846' : d < 44 - wave ? '#7f5a48' : '#64463e';
        b.p(x, y, n < 0.07 ? dim(col, 0.2) : n > 0.94 ? lit(col, 0.16) : col);
      }
      b.r(x, q.gy, 1, lip, turf).p(x, q.gy, lit(turf, 0.3)).p(x, q.gy + lip, dim(turf, 0.42));
    }
    for (let i = 0; i < W / 9; i++) {                                    // 石子和树根
      const x = Math.round(hash2(i, 21) * W), y = q.gy + 9 + Math.round(hash2(i, 22) * (H - q.gy - 14)), r = 1.4 + hash2(i, 23) * 2.4;
      if (Math.hypot((x - q.cx) / (q.rx + 8), (y - q.deep) / 16) < 1 || Math.abs(x - q.cx) < 18) continue;
      if (i % 5 === 0) b.line(x, q.gy + 3, x + 3, q.gy + 9, '#5a3a2c').line(x + 3, q.gy + 9, x + 1, q.gy + 14, '#5a3a2c').line(x + 3, q.gy + 9, x + 6, q.gy + 12, '#5a3a2c');
      else b.ell(x, y, r + 0.6, r, '#4a342e').ell(x - 0.3, y - 0.4, r - 0.2, r - 0.4, ['#b8a898', '#a3adb8', '#c9b49a'][i % 3]);
    }
    return b.c;
  });
  /** 底下那一汪热水：k 是鼓起来几成（咕嘟的那一下），画布正中是它的正中。 */
  const pocket = (rx, k) => part(`bath:pocket:${rx}:${k}`, () => {
    const b = Px.brush(rx * 2 + 24, 36), cx = rx + 12, cy = 18, w = rx + k, h = 9 + k * 0.7;
    const blob = (gx, gy, col) => { for (let j = -h - gy; j <= h + gy; j++) for (let i = -w - gx; i <= w + gx; i++) { const u = i / (w + gx), q = j / (h + gy), a = Math.atan2(q, u); if (Math.pow(Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(q), 2.6), 1 / 2.6) < 0.93 + 0.04 * Math.sin(a * 3 + 0.6) + 0.03 * Math.sin(a * 5 + 2)) b.p(Math.round(cx + i), Math.round(cy + j), col); } };
    blob(6, 5, 'rgba(255, 178, 92, 0.22)'); blob(3.4, 3, 'rgba(255, 196, 120, 0.36)'); blob(1.4, 1.2, '#4a302c'); blob(0, 0, WATER[2]); blob(-2, -2.4, WATER[1]);
    b.r(Math.round(cx - w * 0.6), Math.round(cy - h * 0.62), Math.round(w * 1.2), 1, WATER[0]).r(Math.round(cx - w * 0.34), Math.round(cy - h * 0.3), Math.round(w * 0.5), 1, '#e6fbfa').r(Math.round(cx + w * 0.1), Math.round(cy + h * 0.2), Math.round(w * 0.44), 1, WATER[0]);
    return b.c;
  });
  /** 那一汪水：when 是刚咕嘟过几秒（负的是没有）；顺着一条细缝往上冒泡，冒到 to 那么高。 */
  function spring(g, q, t, when, to) {
    const k = when >= 0 && when < 0.9 ? Math.round(3 * Math.sin(Math.PI * when / 0.9)) : Math.sin(t * 1.5) > 0.6 ? 1 : 0, c = pocket(q.rx, k);
    g.drawImage(c, q.cx - (c.width >> 1), q.deep - 18);
    for (let i = 0; i < 7; i++) { const u = wrap(t * 0.35 + i / 7, 1); g.fillStyle = `rgba(234, 252, 255, ${Math.sin(Math.PI * u)})`; g.fillRect(Math.round(q.cx + (hash2(i, 9) - 0.5) * q.rx * 1.5), Math.round(q.deep + 6 - u * 11), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
    if (to != null && when >= 0 && when < 1.8) for (let i = 0; i < 4; i++) {                // 咕嘟：几个泡顺着缝冒上来
      const u = when / 1.1 - i * 0.2; if (u <= 0 || u >= 1) continue;
      const y = Math.round(G.lerp(q.deep - 10, to, u)); bubble(g, [2, 3, 2, 1][i], q.cx + Math.sin(y * 0.4) * 1.2, y);
    }
  }
  /** 从水那儿到地面的一道细缝。 */
  const crack = (g, q, from, a) => { g.fillStyle = `rgba(74, 48, 44, ${a})`; for (let y = from; y < q.deep - 9; y++) g.fillRect(q.cx + Math.round(Math.sin(y * 0.4) * 1.2), y, 1, 1); };

  // ---------- 东西 ----------

  /** 那根两头通的竹筒，裹着毛巾。 */
  const tube = () => part('bath:tube', () => { const b = Px.brush(8, 20); b.r(1, 1, 6, 18, BAMBOO[1]).r(1, 1, 2, 18, BAMBOO[0]).r(6, 1, 1, 18, BAMBOO[2]).ell(4, 1.5, 3, 1.5, BAMBOO[0]).ell(4, 1.6, 1.8, 0.9, '#4a4a2a').r(1, 15, 6, 1, BAMBOO[3]).r(1, 6, 6, 6, '#ffffff').r(1, 8, 6, 1, '#7fbfe0').r(1, 11, 6, 1, '#d3e4f0').r(5, 12, 2, 3, '#ffffff'); return out(b); });
  /** 那张条子，翻过来看背面：歪歪扭扭两行字，画着一个泡。 */
  const slip = () => part('bath:slip', () => {
    const b = Px.brush(34, 24); b.r(0, 0, 34, 24, '#f7ecd0').r(0, 0, 34, 1, '#fffaf0').r(0, 23, 34, 1, '#d8c59a').r(28, 0, 6, 1, '#e4d4ae');
    for (const [x, y, w] of [[4, 5, 5], [11, 5, 3], [16, 5, 6], [24, 5, 4], [4, 10, 3], [9, 10, 6], [17, 10, 4]]) b.r(x, y, w, 1, '#6a5a78').r(x + 1, y + 2, Math.max(1, w - 2), 1, '#8a7a98').p(x + (w >> 1), y + 1, '#6a5a78');
    b.ell(26, 16, 4, 4, '#8fc8d8').ell(26, 16, 3, 3, '#e6fbfa').p(25, 15, '#ffffff').ell(20, 18.5, 1.6, 1.6, '#8fc8d8').line(5, 18, 14, 16, '#c8553d');
    return out(b);
  });
  /** 老周的锄头，刃口朝左下。a 是举起来几成。 */
  const hoe = (up) => part('bath:hoe:' + up, () => { const b = Px.brush(22, 26); if (up) b.line(20, 25, 5, 5, WOOD).line(21, 25, 6, 5, WOODL).r(0, 3, 7, 3, '#8f97aa').r(0, 3, 7, 1, '#d3dae8').r(0, 6, 2, 3, '#6d7488'); else b.line(21, 6, 5, 18, WOOD).line(21, 7, 6, 18, WOODL).r(2, 16, 4, 3, '#6d7488').r(1, 18, 3, 7, '#8f97aa').r(1, 18, 1, 7, '#d3dae8'); return out(b); });
  /** 掏出来的一堆土，n 是堆到第几成（0–4）。 */
  const heap = (n) => part('bath:heap:' + n, () => { const b = Px.brush(30, 14), h = 3 + n * 2; b.ell(15, 14, 5 + n * 2.2, h, '#5a3a2c').ell(14.6, 14, 4 + n * 2.1, h - 1, '#8a5f42').ell(13, 13, 2.4 + n * 1.4, h * 0.55, '#a87850'); for (let i = 0; i < n * 3; i++) b.p(8 + Math.floor(hash2(i, 5) * 14), 13 - Math.floor(hash2(i, 6) * h * 0.7), i % 2 ? '#c49a6c' : '#6b4632'); return b.clear(0, 14, 30, 4).c; });
  /** 脱下来的一双鞋。 */
  const shoes = () => part('bath:shoes', () => { const b = Px.brush(11, 5); for (const x of [0, 6]) b.r(x, 1, 5, 4, LINE).r(x + 1, 2, 3, 2, '#6a4a34').r(x + 1, 2, 3, 1, '#b98952'); return b.c; });
  /** 人沉下去了，头上那块手巾还漂着。 */
  const towel = () => part('bath:towel', () => { const b = Px.brush(14, 6); b.r(1, 1, 11, 3, '#ffffff').r(1, 3, 11, 1, '#d3e4f0').r(8, 1, 1, 3, '#7fbfe0').r(12, 2, 1, 2, '#ffffff'); return out(b); });
  /** 婆婆自己带来的木盆，搭着手巾。 */
  const basin = () => part('bath:basin', () => { const b = Px.brush(20, 12); b.ell(10, 3, 9, 2.6, WOODD).ell(10, 3, 8, 1.8, '#6b4330').r(1, 3, 18, 7, WOOD).r(1, 3, 18, 1, PALE).r(2, 10, 16, 1, WOODD).r(1, 6, 18, 1, WOODD).ell(10, 2.6, 7, 1.2, '#8a5c36').r(11, 0, 6, 7, '#ffffff').r(11, 3, 6, 1, '#7fbfe0').r(16, 0, 1, 7, '#d3e4f0'); for (const x of [5, 9]) b.r(x, 4, 1, 6, WOODD); return out(b); });

  /** 一口石头围的池子，中心 (cx, cy)；水是空的，水面另画。 */
  function rim(b, cx, cy, rx, ry, at, seed) {
    const list = [];
    for (let a = 0; a < Math.PI * 2;) { const r = 3.8 + hash2(Math.round(a * 97), seed) * 2.4; list.push([cx + Math.cos(a) * (rx + r * 0.6), cy + Math.sin(a) * (ry + r * 0.5), r * 1.2, r * (Math.sin(a) > 0.2 ? 0.86 : 1), Math.round(a * 131) + seed]); a += (r * 1.7) / Math.hypot(Math.sin(a) * rx, Math.cos(a) * ry); }
    b.ell(cx, cy, rx + 1.4, ry + 1.4, LINE);
    list.sort((q, t) => q[1] - t[1]).forEach(([x, y, r, s, n], i) => A.boulder(b, x, y, r, s, n, at, i % 4 === 1));
  }
  /** 池子里的水：一层一层浅下去，几道光纹来回晃。 */
  const pond = (rx, ry, f, dark) => part(`bath:pond:${rx}:${ry}:${f}:${dark ? 1 : 0}`, () => {
    const b = Px.brush(rx * 2 + 2, ry * 2 + 2), tone = (c) => (dark ? mix(c, '#27408a', 0.42) : c), cx = rx + 1, cy = ry + 1;
    b.ell(cx, cy, rx, ry, tone(WATER[3] || WATER[2])).ell(cx, cy + 1, rx - 1.5, ry - 1.5, tone(WATER[2])).ell(cx, cy + 1.6, rx * 0.8, ry * 0.74, tone(WATER[1]));
    for (let i = 0; i < 9; i++) { const y = Math.round(cy - ry * 0.7 + i * ry * 0.17), half = Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2)) * rx * 0.86, w = 4 + hash2(i, 3) * 11, x = cx - half + wrap(hash2(i, 4) * half * 2 + f * (i % 2 ? 1.4 : -1.4), Math.max(1, half * 2 - w)); b.r(Math.round(x), y, Math.round(w), 1, tone(i % 3 ? WATER[0] : '#f2ffff')); }
    return b.c;
  });
  const water = (g, cx, cy, rx, ry, t, dark) => { const c = pond(rx, ry, Math.floor(t * 3) % 12, dark); g.drawImage(c, Math.round(cx) - rx - 1, Math.round(cy) - ry - 1); };
  /** 泡在水里的人：y 是水面。under 往下沉几个像素，沉下去的那截看不见。 */
  function soak(g, who, mood, f, x, y, under, dark) {
    const n = Math.max(0, Math.round(under || 0)), c = A.bather(who, mood, f);
    if (n < 20) g.drawImage(c, 0, 0, 18, 21 - n, Math.round(x) - 9, Math.round(y) - 21 + n, 18, 21 - n);
    g.globalAlpha = dark ? 0.5 : 1; g.drawImage(A.ripple(f + (n ? 1 : 0)), Math.round(x) - 13, Math.round(y) - 3); g.globalAlpha = 1;
  }

  const PICS = {
    /** 西岸那块地，猫睡得四脚朝天。touch：她蹲下去摸摸地；roll：猫翻过身，把肚子贴上去。 */
    bhcat(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, at = season(v), cx = W >> 1, rx = Math.round(Math.min(W * 0.4, 58)), y = gy + 3, touch = grow(v, 'touch', 0.3), roll = since(v, 'roll'), gap = Math.min(34, W * 0.3);
      g.drawImage(west(W, H, v, Math.round(gy * 0.72)), 0, 0);
      g.drawImage(still('bath:warm:' + at, W, H, (b) => { warm(b, cx, y, rx, 13, at); return b.c; }), 0, 0);
      steam(g, cx, y + 2, rx * 1.5, 26, t, 9, at === 'snow' ? 0.6 : 0.42);
      put(g, v, LAO, 'left', cx + gap, y + 2);
      const c = roll < 0.24 ? flat('back', Math.floor(t * 1.4) % 2) : flat('pie', Math.floor(t * 0.9) % 2), lift = roll >= 0 && roll < 0.42 ? Math.round(5 * Math.sin(Math.PI * roll / 0.42)) : 0;
      shade(g, cx + 1, y + 8, 22);
      g.drawImage(c, cx - 13, y + 8 - c.height - lift);
      if (touch) {
        down(g, v, HER, 'right', cx - gap + 5, y + 6);
        g.fillStyle = '#f7d8b8'; g.fillRect(Math.round(cx - gap + 13), y + 2, 4, 2); g.fillRect(Math.round(cx - gap + 16), y + 3, 2, 2);
        for (let i = 0; i < 3; i++) { const k = wrap(t * 0.8 + i / 3, 1), x = Math.round(cx - gap + 12 + i * 4); g.fillStyle = `rgba(255, 190, 110, ${touch * Math.sin(Math.PI * k)})`; for (let j = 0; j < 5; j++) g.fillRect(x + Math.round(Math.sin(j * 1.6 + t * 4)), Math.round(y - 1 - k * 9 - j), 1, 1); }
      } else put(g, v, HER, 'right', cx - gap, y + 3);
      if (!touch || roll >= 0.5) { g.fillStyle = '#ffffff'; for (let i = 0; i < 2; i++) { const k = wrap(t * 0.4 + i / 2, 1); g.globalAlpha = 1 - k; const x = Math.round(cx - 15 - k * 5), q = Math.round(y - 3 - k * 14), n = 2 + i; g.fillRect(x, q, n, 1); g.fillRect(x + n - 2, q + 1, 1, 1); g.fillRect(x, q + 2, n, 1); } g.globalAlpha = 1; }      // 呼噜
      drift(g, W, H, v);
    },

    /** 把地切开来看：一根竹筒竖在草皮上，底下一汪热水。ear：她把耳朵贴上去；glug：咕嘟一声；lao：老周也趴下来听；back：条子背面那行字。 */
    bhtube(g, W, H, v) {
      const q = cut(W, H), t = v.t, ear = grow(v, 'ear', 0.3), heard = since(v, 'glug') < 0 ? -1 : since(v, 'glug'), lao = since(v, 'lao'), back = grow(v, 'back', 0.35), knock = lao >= 0 ? wrap(lao, 2.4) : heard;
      g.drawImage(earth(W, H, v), 0, 0);
      crack(g, q, q.gy + 5, 0.55);
      spring(g, q, t, knock, q.gy + 1);
      steam(g, q.cx, q.gy - 2, Math.min(W * 0.6, 96), 16, t, 6, 0.3);
      stand(g, tube(), q.cx, q.gy + 1);
      if (ear) down(g, v, HER, 'right', q.cx - 11, q.gy + 1); else put(g, v, HER, 'right', q.cx - 20, q.gy + 1);
      if (lao >= 0) { const c = prone(look(v, LAO)); shade(g, q.cx + 21, q.gy + 1, 24); g.drawImage(c, q.cx + 8, q.gy - c.height + 3 - bob(v, LAO)); } else put(g, v, LAO, 'left', q.cx + 27, q.gy + 1);
      if (knock >= 0 && knock < 1.4) for (let i = 0; i < 3; i++) {                              // 声音从竹筒口上传出来，一道一道
        const k = knock / 1.1 - 0.35 - i * 0.16; if (k <= 0 || k >= 0.6) continue;
        g.fillStyle = `rgba(255, 252, 236, ${1 - k / 0.6})`; const r = 4 + k * 16;
        for (let a = -1.1; a <= 1.1; a += 0.18) g.fillRect(Math.round(q.cx + 3 + Math.sin(a) * r), Math.round(q.gy - 19 - Math.cos(a) * r), 1, 1);
      }
      if (back) { const c = slip(), x = q.cx - (c.width >> 1), y = Math.round(q.gy - 58 - (1 - back) * 6 + Math.sin(t * 1.5)); g.globalAlpha = back; g.drawImage(c, clamp(x, 2, W - c.width - 2), Math.max(4, y)); g.globalAlpha = 1; }
      drift(g, W, q.gy, v);
    },

    /** 一锄头敲出空的来。dig：她一捧一捧往外掏；burst：热气顶上来；paw：猫伸了一爪子；feet：几双脚排成一排；him：阿舟也在。 */
    bhdig(g, W, H, v) {
      const q = cut(W, H), t = v.t, dug = since(v, 'dig') < 0 ? 0 : clamp(since(v, 'dig') / 2.6, 0, 1), up = since(v, 'burst'), k = up < 0 ? 0 : ease(up / 0.9), paw = since(v, 'paw'), feet = grow(v, 'feet', 0.5), three = v.mem.him != null, row = v.mem.feet != null;
      const wide = Math.round(G.lerp(11, Math.min(W * 0.46, 56), feet)), half = (y, h) => Math.round(wide * (1 - 0.34 * Math.pow(clamp(y / Math.max(1, h), 0, 1), 1.6))), bottom = Math.round(G.lerp(q.gy + 2, q.deep - 6, Math.floor(Math.max(dug, k ? 1 : 0) * 7) / 7)), brim = q.gy + 3;
      g.drawImage(earth(W, H, v), 0, 0);
      const tap = [0.5, 1.1, 1.8].findIndex((s) => t >= s && t < s + 0.5), rung = !dug && t > 1.8 ? t - 1.8 : -1;
      if (!dug) crack(g, q, q.gy + 5, 0.35);
      spring(g, q, t, rung);
      if (dug || k) {
        const c = part(`bath:hole:${wide}:${bottom - q.gy}`, () => {                        // 坑：口子大、底下收，坑壁是湿土
          const h = bottom - q.gy, b = Px.brush(wide * 2 + 5, h + 2);
          for (let y = 0; y <= h; y++) { const w = half(y, h); b.r(wide + 2 - w - 2, y, w * 2 + 4, 1, '#3f2820').r(wide + 2 - w, y, w * 2, 1, mix('#5a3a2c', '#33201c', y / Math.max(1, h))); }
          return b.c;
        });
        g.drawImage(c, q.cx - wide - 2, q.gy);
      }
      if (k) {                                                                               // 热水涨上来
        const top = Math.round(G.lerp(q.deep - 6, brim, k)), h = bottom - q.gy;
        for (let y = top; y <= bottom; y++) { const w = half(y - q.gy, h), d = (y - top) / Math.max(1, bottom - top); g.fillStyle = mix(WATER[1], WATER[2], d); g.fillRect(q.cx - w, y, w * 2, 1); }
        g.fillStyle = '#eafcff'; g.fillRect(q.cx - wide + 1, top, wide * 2 - 2, 1);
        for (let i = 0; i < 8; i++) { const u = wrap(t * 0.5 + i / 8, 1); g.fillStyle = `rgba(234, 252, 255, ${Math.sin(Math.PI * u) * 0.9})`; g.fillRect(Math.round(q.cx + (hash2(i, 9) - 0.5) * wide * 1.4), Math.round(bottom - u * (bottom - top)), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
      }
      const n = Math.floor(Math.max(dug, k ? 1 : 0) * 4);
      if (dug || k) stand(g, heap(n), q.cx - (row ? Math.min(W * 0.5 - 4, wide + 20) : 32), q.gy + 2);
      if (row) {                                                                             // 一排脚
        const who = three ? [HER, HIM, LAO] : [HER, LAO], step = three ? 21 : 26, x0 = q.cx + 9 - ((who.length - 1) * step) / 2, cat = X.cat('front');
        g.drawImage(cat, Math.round(x0 - step - 3), q.gy + 3 - cat.height);
        g.fillStyle = '#fff8e8'; for (const x of [0, 5]) g.fillRect(Math.round(x0 - step) + x, q.gy + 1, 2, 5 + (Math.floor(t * 1.5) % 2 === (x ? 1 : 0) ? 1 : 0));
        who.forEach((name, i) => { const kick = Math.floor(t * 1.6 + i * 0.7) % 2, x = Math.round(x0 + i * step), rise = name === HIM ? Math.round((1 - grow(v, 'him', 0.35)) * 6) : 0; g.globalAlpha = name === HIM ? grow(v, 'him', 0.35) : 1; g.drawImage(perch(look(v, name), kick), x - 9, q.gy - 20 - bob(v, name) - rise); g.globalAlpha = 1; });
        g.fillStyle = 'rgba(124, 208, 214, 0.42)'; for (let y = brim; y < brim + 9; y++) { const w = half(y - q.gy, bottom - q.gy); g.fillRect(q.cx - w, y, w * 2, 1); }      // 脚在水里：隔着一层水
        g.fillStyle = '#eafcff'; for (let i = 0; i < 5; i++) { const w = 5 + (i % 3) * 3, x = q.cx - wide + 4 + wrap(hash2(i, 3) * wide * 2 + t * 3, Math.max(1, wide * 2 - w - 8)); g.fillRect(Math.round(x), brim + (i % 2) * 3, w, 1); }
        g.drawImage(shoes(), Math.round(Math.min(W - 13, q.cx + wide + 5)), q.gy - 3);
      } else {
        const cat = X.cat(paw >= 0 ? (paw < 1.3 ? 'pounce' : 'groom') : 'front', Math.floor(t * 2) % 2), cxat = paw >= 0 ? q.cx - 24 : Math.max(9, q.cx - 52);
        if (dug || k) down(g, v, HER, paw >= 0 ? 'left' : 'right', q.cx + (paw >= 0 ? 20 : -16), q.gy + 1); else put(g, v, HER, 'right', q.cx - 28, q.gy + 1);
        stand(g, cat, cxat, q.gy + 2);
        if (paw >= 0 && paw < 1.3) { g.fillStyle = '#fff8e8'; g.fillRect(q.cx - 16, q.gy, 2, 5); g.fillRect(q.cx - 14, q.gy + 3, 2, 2); }
        if (paw > 0.25 && paw < 1) { g.fillStyle = '#eafcff'; for (let i = 0; i < 6; i++) { const u = (paw - 0.25) / 0.75; g.fillRect(Math.round(q.cx - 13 + (hash2(i, 3) - 0.5) * 24 * u), Math.round(brim - Math.sin(Math.PI * u) * (7 + hash2(i, 4) * 9)), 1, 2); } }
        const lx = q.cx + (dug || k ? (paw >= 0 ? 40 : 30) : 24), swing = tap >= 0 && t - [0.5, 1.1, 1.8][tap] > 0.22;
        put(g, v, LAO, 'left', Math.min(W - 9, lx), q.gy + 1);
        if (!dug && !k) g.drawImage(hoe(tap >= 0 && !swing ? 1 : 0), q.cx + (tap >= 0 && !swing ? 2 : 0), q.gy - 24);
        if (rung >= 0 && rung < 1) for (let i = 0; i < 2; i++) rings(g, q.cx + 2, q.gy + 8 + i * 9, rung - i * 0.18, '#ffe2b0');      // 空的：声音往下传
      }
      if (dug && dug < 1) for (let i = 0; i < 6; i++) { const u = wrap(t * 1.6 + i / 6, 1); g.fillStyle = i % 2 ? '#a87850' : '#6b4632'; g.fillRect(Math.round(q.cx - 4 - u * 24), Math.round(q.gy - 2 - Math.sin(Math.PI * u) * (13 + i % 3 * 3)), 2, 2); }
      if (up >= 0 && up < 1.6) {                                                             // 噗：一股热气，溅起一蓬水点
        const a = 1 - up / 1.6;
        for (let i = 0; i < 14; i++) { const u = clamp(up * 1.5 - hash2(i, 5) * 0.5, 0, 1), r = 3 + Math.round(u * 4), c = wisp(r); g.globalAlpha = 0.85 * a * Math.min(1, u * 4); g.drawImage(c, Math.round(q.cx + (hash2(i, 6) - 0.5) * (8 + u * 30) - r), Math.round(q.gy - u * (26 + hash2(i, 7) * 26) - r)); }
        g.globalAlpha = 1; g.fillStyle = '#c8f0f4';
        for (let i = 0; i < 12; i++) { const s = (hash2(i, 8) - 0.5) * 50, y = q.gy - 34 * Math.sin(Math.min(Math.PI, up * 3)) * (0.5 + hash2(i, 9) * 0.6); if (up < 1.05) g.fillRect(Math.round(q.cx + s * up), Math.round(y), 1 + (i % 3 === 0), 2); }
      }
      if (k) steam(g, q.cx, q.gy + 1, wide * 1.6, 30, t, row ? 10 : 7, 0.5);
      drift(g, W, q.gy, v);
    },

    /** 砌好了的头一口池子，婆婆来泡。sink：只剩一双眼睛；bubble：冒上来一串泡；up：人冒上来了；basket：煮蛋的竹篮挂在泉眼边上。 */
    bhpo(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, at = season(v), tall = H > W, rx = Math.round(Math.min(W * 0.36, 54)), ry = 15, cx = Math.round(W / 2 - (tall ? 5 : 14)), cy = gy - 6, px = cx - 6, py = cy + 4, f = Math.floor(t * 1.2) % 2, hx = Math.min(W - 9, cx + rx + 17);
      g.drawImage(west(W, H, v, Math.round(gy * 0.66)), 0, 0);
      g.drawImage(still('bath:po:' + at, W, H, (b) => {
        warm(b, cx, cy + 4, rx + 16, ry + 12, at);
        screen(b, -2, W + 2, gy - 34, 17, at);
        b.r(hx - 13, cy + 2, W - hx + 14, 22, WOODD).r(hx - 12, cy + 2, W - hx + 13, 20, '#cf9f66'); for (let y = cy + 2; y < cy + 22; y += 5) b.r(hx - 12, y, W, 1, '#e8c48a').r(hx - 12, y + 4, W, 1, '#8a5c36');
        rim(b, cx, cy, rx, ry, at, 5);
        spout(b, cx + rx * 0.62, cy - ry - 1);
        return b.c;
      }), 0, 0);
      water(g, cx, cy, rx, ry, t);
      const sx = Math.round(cx + rx * 0.62) - 9, fall = Math.floor(t * 8) % 3; g.fillStyle = WATER[1]; g.fillRect(sx, cy - ry - 6, 3, 13); g.fillStyle = '#f2ffff'; g.fillRect(sx + fall, cy - ry - 6, 1, 13); g.fillRect(sx - 2, cy - ry + 7, 7, 1); g.fillRect(sx - 1 + fall, cy - ry + 8, 4, 1);
      const sink = grow(v, 'sink', 0.9), bub = since(v, 'bubble'), rise = since(v, 'up'), under = rise >= 0 ? Math.round(21 * (1 - ease(rise / 0.25))) : bub >= 0 ? 21 : 6 * sink;
      if (bub >= 0 && rise < 0) {
        for (let i = 0; i < 6; i++) { const u = bub * 1.3 - i * 0.3; if (u <= 0) continue; const w = wrap(u, 1.6) / 1.6, r = 1 + Math.round(w * (1 + i % 2)); if (w < 0.92) bubble(g, r, px + [-6, 3, -2, 7, 0, -4][i] + Math.sin(u * 5 + i), py + 1 - w * 15); }
        g.drawImage(towel(), px - 7, py - 3 + (Math.floor(t * 3) % 2)); g.drawImage(A.ripple(Math.floor(t * 3) % 2), px - 13, py - 1);
        rings(g, px, py, wrap(bub * 0.8, 1));
      } else soak(g, A.PO, sink && rise < 0 ? 'so' : rise >= 0 || v.who === PO ? 'bliss' : 'good', sink && rise < 0 ? 0 : f, px, py, under);
      if (rise >= 0 && rise < 0.8) { rings(g, px, py, rise / 0.8); g.fillStyle = '#c8f0f4'; for (let i = 0; i < 10; i++) g.fillRect(Math.round(px + (hash2(i, 3) - 0.5) * 60 * rise), Math.round(py - 6 - 22 * Math.sin(Math.min(Math.PI, rise * 4)) * hash2(i, 4)), 1, 2); }
      stand(g, basin(), tall ? 12 : cx - rx - 20, gy + 14);
      put(g, v, HER, 'left', hx, cy + 13, bub >= 0 && rise < 0 ? { hop: Math.floor(t * 5) % 4 === 0 ? 1 : 0 } : undefined);
      const hang = since(v, 'basket');
      if (hang >= 0) { const c = A.basket('raw', Math.floor(t * 2) % 2), sway = hang < 1 ? Math.round(Math.sin(hang * 12) * 2 * (1 - hang)) : 0; g.drawImage(c, Math.round(cx + rx * 0.62) - 3 + sway, cy - ry - 2 - Math.round((1 - ease(hang / 0.3)) * 6)); }
      steam(g, cx, cy, rx * 1.6, 34, t, 11, at === 'snow' ? 0.62 : 0.5);
      drift(g, W, H, v);
    },

    /** 夜里，两口池子当中一道竹篱。splash：她笑得把水拍出去半池；hand：泡皱了的手；lao：隔壁冒出一个老周。 */
    bhfence(g, W, H, v) {
      const { gy } = lay(W, H), t = v.t, at = season(v), cx = W >> 1, rx = Math.round(Math.min(W * 0.2 + 2, 42)), ry = 14, cy = gy - 4, gap = rx + 11, L = cx - gap, R = cx + gap, f = Math.floor(t * 1.1) % 2, hz = Math.round(gy * 0.62);
      g.drawImage(west(W, H, v, hz, true), 0, 0);
      g.drawImage(still('bath:fence:' + at, W, H, (b) => {
        warm(b, cx, cy + 5, Math.min(W * 0.6, gap + rx + 14), ry + 13, at, true);
        screen(b, -2, W + 2, gy - 34, 15, at);
        rim(b, L, cy, rx, ry, at, 5); rim(b, R, cy, rx, ry, at, 9);
        return b.c;
      }), 0, 0);
      const boo = since(v, 'lao'), shy = boo > 0.35 ? Math.round(6 * ease((boo - 0.35) / 0.3)) : 0, wet = since(v, 'splash'), laugh = wet >= 0 && wet < 1.8, rock = Math.min(W - 13, R + rx - 3), by = cy - ry - 3;
      if (boo >= 0) { const k = ease(boo / 0.28); soak(g, S.OLD_ZHOU, 'so', 0, rock - 4, by + 4, 21 * (1 - k)); }                        // 隔壁那一位，从石头后头冒出来
      g.drawImage(part('bath:rocks:' + at, () => { const b = Px.brush(44, 22); A.boulder(b, 12, 14, 9, 6.4, 3, at, true); A.boulder(b, 30, 15, 11, 6, 8, at); return b.c; }), rock - 26, by - 5);
      water(g, L, cy, rx, ry, t, true); water(g, R, cy, rx, ry, t + 2, true);
      const mx = Math.round(W * (H > W ? 0.76 : 0.82)); shine(g, clamp(mx, R - rx + 12, R + rx - 18), cy - 3, cy + ry - 4, 4, t, '#fff3c8');
      for (const [x, k] of [[L - rx + 9, 0], [L + rx - 8, 2], [R - rx + 8, 1], [R + rx - 9, 3]]) shine(g, x, cy - 5, cy + 5, 3, t + k, '#ffb45a');                      // 灯影
      const her = look(v, HER), x1 = L + Math.round(rx * 0.22), x2 = R - Math.round(rx * 0.22);
      soak(g, her, shy ? 'so' : laugh || v.who === HER ? 'bliss' : 'good', shy ? 0 : f, x1, cy + 5, shy, true); soak(g, S.ZHOU, shy ? 'so' : wet > 0.7 && wet < 2.4 ? 'cold' : v.who === HIM ? 'bliss' : 'good', shy ? 0 : 1 - f, x2, cy + 5, shy, true);
      g.drawImage(bars(ry + 43, at), cx - 7, cy - 34);
      if (laugh) {                                                                           // 半池水翻过竹篱，浇了他一头
        for (let i = 0; i < 60; i++) { const u = clamp(wet * 1.3 - hash2(i, 3) * 0.55, 0, 1); if (u <= 0 || u >= 1) continue; const x = G.lerp(x1 + 4, x2 + (hash2(i, 4) - 0.5) * 30, u), y = cy - Math.sin(Math.PI * u) * (38 + hash2(i, 5) * 16) - 4; g.fillStyle = i % 3 ? '#c8e8ff' : '#ffffff'; g.fillRect(Math.round(x), Math.round(y), 1 + (i % 3 === 0), 2 + (i % 2)); }
        rings(g, x1, cy + 5, wrap(wet, 0.9) / 0.9); if (wet > 0.7) rings(g, x2, cy + 5, (wet - 0.7) / 1);
      }
      const hand = grow(v, 'hand', 0.35) * (shy ? 0 : 1);
      if (hand) { const n = Math.max(1, Math.round(17 * hand)); g.drawImage(palm(), 0, 0, 12, n, x1 - 22, cy + 5 - n, 12, n); g.fillStyle = '#c8e8ff'; for (let i = 0; i < 3; i++) g.fillRect(x1 - 20 + i * 4, Math.round(cy - 6 + wrap(t * 9 + i * 5, 11)), 1, 2); }
      const lamps = [pole(g, L - rx - 6, gy + 12, 34, t), pole(g, R + rx + 8, gy + 12, 34, t + 1)].filter((q) => q.x > 0 && q.x < W), mid = { x: cx, y: cy - 30, r: 44 };
      g.drawImage(X.lamp(), cx - 4, cy - 34 + Math.round(Math.sin(t * 1.4) * 0.6));
      night(g, W, H, 0.4, lamps.concat(mid, { x: mx, y: hz * 0.3, r: 24, cool: true }, { x: L, y: cy, r: rx + 18, cool: true }, { x: R, y: cy, r: rx + 18, cool: true }));
      steam(g, L, cy, rx * 1.7, 36, t, 9, 0.42); steam(g, R - 6, cy, rx * 1.3, 36, t + 5, 8, 0.42);
      drift(g, W, H, v, true);
    },
  };

  // ---------- 竹篱、竹管、灯 ----------

  /** 后头一排竹篱，从 x0 到 x1，顶上在 y，h 高；雪天顶着一溜雪。 */
  function screen(b, x0, x1, y, h, at) {
    for (let x = x0; x < x1; x += 4) { const up = Math.round(hash2(x, 5) * 2); b.r(x, y - up, 4, h + up, BAMBOO[1]).r(x, y - up, 1, h + up, BAMBOO[0]).r(x + 3, y - up, 1, h + up, BAMBOO[3]); if ((x >> 2) % 3 === 0) b.r(x, y + 5, 4, 1, BAMBOO[2]); if (at === 'snow') b.r(x, y - up - 1, 4, 2, '#ffffff'); }
    for (const q of [y + 3, y + h - 5]) b.r(x0, q, x1 - x0, 2, WOODD).r(x0, q, x1 - x0, 1, WOOD);
    b.r(x0, y + h, x1 - x0, 1, LINE);
  }
  /** 泉眼那儿伸出来的竹管，架在石头上，口子朝左。 */
  function spout(b, x, y) { b.r(x - 9, y - 7, 24, 4, LINE).r(x - 8, y - 6, 22, 2, BAMBOO[1]).r(x - 8, y - 6, 22, 1, BAMBOO[0]).r(x, y - 6, 1, 2, BAMBOO[3]).r(x + 8, y - 6, 1, 2, BAMBOO[3]).r(x + 9, y - 3, 3, 9, LINE).r(x + 10, y - 3, 1, 8, BAMBOO[1]); A.boulder(b, x + 10, y + 5, 7, 5, 31, '', true); }
  /** 当中那道竹篱，侧着看：几根粗竹子，扎着草绳。 */
  const bars = (h, at) => part(`bath:bars:${h}:${at}`, () => {
    const b = Px.brush(15, h + 3), canes = [[1, 3], [5, 0], [9, 4]];
    for (const [x, up] of canes) b.r(x, up, 5, h - up, LINE).r(x + 1, up + 1, 3, h - up - 1, BAMBOO[1]).r(x + 1, up + 1, 1, h - up - 1, BAMBOO[0]).r(x + 3, up + 1, 1, h - up - 1, BAMBOO[2]).r(x + 1, up + 9 + x, 3, 1, BAMBOO[3]).r(x + 1, up + 27 + (x % 3) * 2, 3, 1, BAMBOO[3]);
    for (const y of [10, h - 14]) b.r(0, y, 15, 3, LINE).r(1, y, 13, 2, '#c8a468').r(1, y + 1, 13, 1, '#9a7440');
    if (at === 'snow') for (const [x, up] of canes) b.r(x, up, 5, 2, '#ffffff');
    return b.c;
  });
  /** 竹竿挑着一盏灯。返回灯在哪儿。 */
  function pole(g, x, y, h, t) { return G.Scenery.kit.pole(g, Math.round(x), Math.round(y), h + Math.round(Math.sin(t) * 0.4)); }
  /** 泡皱了的一只手，举出水面。 */
  const palm = () => part('bath:palm', () => Px.map(['....kk.kk...', '.kkksskssk..', 'ksskssksskkk', 'ksskddkddkss', '.kdkssksskss', '.kssssssskdk', '.kssddsddssk', 'kkssssssssk.', 'sskddsdddsk.', 'kssssssssk..', '.kkssssssk..', '...kssssk...', '...kdsssk...', '...kssssk...', '...kssdsk...', '...kssssk...', '...kssssk...'], { k: LINE, s: PAL.skin[0], d: dim(PAL.skin[0], 0.3) }));

  G.Scenery.add(PICS, {
    /** 中秋回家路上：西岸冒着热气的那眼汤池。 */
    spring(g, x, y, t) {
      const c = part('bath:stop', () => { const b = Px.brush(58, 30); rim(b, 29, 16, 19, 8, 'autumn', 5); return b.c; });
      g.drawImage(c, x - 29, y - 24); water(g, x, y - 8, 19, 8, t, true);
      g.drawImage(X.lamp(), x + 22, y - 30); g.fillStyle = LINE; g.fillRect(x + 25, y - 20, 1, 18);
      steam(g, x, y - 8, 30, 26, t, 7, 0.45);
      return [{ x: x + 26, y: y - 24, r: 40 }, { x, y: y - 8, r: 26, cool: true }];
    },
  });

  // ---------- 图鉴 ----------
  const MOMENTS = [
    ['bhcat', '四脚朝天'], ['bhcat', '摸摸地', 'touch', 1.2], ['bhcat', '翻个身', 'touch roll', 1.4], ['bhtube', '一根竹筒'], ['bhtube', '贴上去', 'ear glug', 0.62], ['bhtube', '老周也听', 'ear lao', 0.8], ['bhtube', '背面那行', 'ear lao back', 0.8],
    ['bhdig', '笃笃', '', 0.6], ['bhdig', '往外掏', 'dig', 1.5], ['bhdig', '噗', 'dig burst', 0.5], ['bhdig', '一爪子', 'dig burst paw', 0.8], ['bhdig', '两双脚', 'dig burst paw feet', 1.2], ['bhdig', '三双脚', 'dig burst paw feet him', 1.2],
    ['bhpo', '婆婆来了'], ['bhpo', '一双眼睛', 'sink', 1.4], ['bhpo', '一串泡', 'sink bubble', 1.1], ['bhpo', '冒上来', 'sink bubble up', 0.3], ['bhpo', '竹篮', 'sink bubble up basket', 1.2],
    ['bhfence', '隔着竹篱'], ['bhfence', '半池水', 'splash', 0.6], ['bhfence', '泡皱了', 'hand', 0.9], ['bhfence', '还有人呢', 'lao', 1.2],
  ];
  /** [[说明, 画布]…]：每幅画挑几个时候，sizes 是几种屏幕。 */
  const gallery = (sizes, only) => {
    const list = [], s = G.state = G.state || G.newState();
    for (const [W, H] of sizes || [[236, 142], [98, 211]]) for (const [pic, cap, names, sec] of MOMENTS) {
      if (only && !only.includes(pic)) continue;
      const v = { id: 'spring', pic, s, t: 0, dt: 0, i: 0, lt: 9, who: null, stops: [], mem: {} }, c = Px.make(W, H), g = c.getContext('2d'), draw = (dt) => { v.dt = dt; v.t += dt; v.lt += dt; G.Scenery.draw(g, W, H, v); };
      draw(names === '' ? sec : 0.05);
      for (const n of (names || '').split(' ').filter(Boolean)) { v.mem[n] = v.t; draw(0.05); draw(sec); }
      list.push([`${pic} ${cap}`, c]);
    }
    return list;
  };
  G.BathLoreArt = { PICS, gallery };
})(globalThis.G = globalThis.G || {});
