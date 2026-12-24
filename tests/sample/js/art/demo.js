// 芦花荡的画，到了那儿才看得见：标题出来以后才悄悄下载，所以装载的时候只许用底子（Px、TownArt、OutingArt、RideArt.kit、Icons、UI、Panels），不许找别处镇子的画。
// 一格 16 像素。画的宽窄跟着地图上占的格子走，底边对齐、左右居中，高出来的往上长；光从左上来，深色描边（Px.out 描一圈，四边各多出一像素）。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, A = G.TownArt, O = G.Objects.kit, { sky, glassLamp } = A.kit, { hills, river, plant } = G.RideArt.kit;
  const TILE = G.TILE, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', STRAW = '#e2c98a', GRASS = ['#a8c86a', '#8fb556', '#6f9444'];
  const memo = Px.memo(), { out } = Px;                    // memo(键, 画法)：头一回才画，往后拿现成的

  // ---------- 远景 ----------
  /** 一丛芦苇，根在 (x, y)。 */
  function reeds(b, x, y, n, seed) {
    for (let i = 0; i < n; i++) { const h = 9 + Math.floor(G.hash2(i, seed) * 8), k = x + i * 2; b.r(k, y - h, 1, h, i % 2 ? GRASS[1] : GRASS[2]).ell(k + 0.5, y - h, 1.2, 2.6, i % 3 ? '#fff6e0' : '#e8d8b0'); }
  }
  /** 最上头四行（64 像素）的天和远山，底边盖过第五行一点，接得上草地。 */
  function horizon(b, W, look) {                           // look 是哪一季：登记里写了 seasons 才有，雪天山是白的
    const [hill, foot] = look === 'snow' ? ['#e4edf2', '#edf3f8'] : ['#a8c4b0', GRASS[1]];
    sky(b, W, 56, ['#8fc8e0', '#b8dfe8', '#dff0e4', '#f6f2d8']);
    A.kit.again(W, (X) => { for (let x = 0; x < 544; x++) { const h = Math.round(14 + 6 * Math.sin(x / 43) + 4 * Math.sin(x / 17)); b.r(X + x, 56 - h, 1, h + 14, hill).r(X + x, 56, 1, 14, foot); } });
    for (let i = 0; i < W / 22; i++) reeds(b, i * 22 + G.hash2(i, 5) * 8, 68 + G.hash2(i, 7) * 3, 6, i);
  }
  /** 底下三行和左右两列：走不进去，长满芦苇。 */
  function rim(b, W, H, map) {
    for (let i = 0; i < W / 14; i++) reeds(b, i * 14, H - 26 + G.hash2(i, 13) * 18, 6, i + 40);
    A.sides(map, (x, y, i) => reeds(b, x * TILE + 3, y * TILE + 15, 5, i));
  }
  /** 地上大块的景：把 # 的格子画成土坡。b 只是一小块窗，画在外头的自己会剪掉。 */
  function land(b, W, H, map, look) {
    const [top, body, dark] = look === 'snow' ? ['#ffffff', '#edf3f8', '#c6d6e6'] : ['#d0e48a', GRASS[1], GRASS[2]];
    const wall = (x, y) => map.blocked[y * map.w + x] && !map.far[y * map.w + x] && G.TOWNS.demo.map.rows[y][x] === '#';
    for (let y = 4; y < map.h - 3; y++) for (let x = 1; x < map.w - 1; x++) {
      if (!wall(x, y)) continue;
      const X = x * TILE, Y = y * TILE;
      b.r(X, Y, TILE, TILE, body).r(X + 3 + (x * 5) % 8, Y + 5, 3, 1, top).r(X + (x * 7) % 9, Y + 11, 4, 1, dark);
      if (!wall(x, y - 1)) b.r(X, Y, TILE, 2, top);
      if (!wall(x, y + 1)) b.r(X, Y + 10, TILE, 6, '#8a6a44').r(X, Y + 10, TILE, 1, '#5f7a3a').r(X, Y + 15, TILE, 1, WOODD);
      if (!wall(x + 1, y)) b.r(X + 13, Y, 3, TILE, dark);
    }
  }

  // ---------- 摆在地上的 ----------
  /** 苇墙草顶的屋子，占 4 × 2 格，连屋顶高 54。 */
  const hut = () => memo('hut', () => {
    const b = Px.brush(68, 54);
    b.r(4, 22, 60, 31, '#e6d2a0').r(4, 22, 60, 3, '#b89a62'); for (let x = 8; x < 64; x += 5) b.r(x, 25, 1, 28, '#cdb67e');
    O.doorAt(b, 27, 32, 13, 21, '#8a5630'); O.windowAt(b, 10, 30, 11, 10); O.windowAt(b, 47, 30, 11, 10);
    O.roofAt(b, 0, 2, 68, 22, 7, STRAW, 'thatch');
    return out(b);
  });
  const awning = () => memo('awning', () => {
    const b = Px.brush(66, 50);
    b.r(4, 14, 3, 35, WOOD).r(59, 14, 3, 35, WOOD).r(6, 18, 54, 18, '#5a4038').r(3, 35, 60, 14, WOOD).r(3, 35, 60, 2, WOODL).r(3, 47, 60, 2, WOODD);
    for (const [x, c] of [[8, '#f4ead2'], [22, '#8a3a4a'], [36, '#9cc45e'], [50, '#fff8e8']]) b.ell(x + 4, 33, 5, 3, c).r(x - 1, 34, 11, 3, WOODD);
    A.kit.awning(b, 1, 6, 64, 11, '#7fb0a0', '#f4ead2'); glassLamp(b, 33, 24, '#ffd27a');
    return out(b);
  });
  const willow = (v) => memo('willow:' + v, () => {
    const b = Px.brush(34, 44);
    b.r(15, 16, 4, 27, WOOD).r(18, 16, 1, 27, WOODD).ell(17, 12, 14, 9, GRASS[2]).ell(14, 10, 10, 6, GRASS[1]);
    for (let i = 0; i < 15; i++) b.r(3 + i * 2, 12 + (i % 3), 1, 12 + Math.floor(G.hash2(i, v) * 10), i % 2 ? GRASS[1] : GRASS[0]);
    return out(b);
  });
  const mat = () => memo('mat', () => { const b = Px.brush(30, 14); b.r(0, 0, 30, 14, STRAW).r(1, 1, 28, 1, '#f6e4b0').r(0, 13, 30, 1, '#a8884a'); for (let x = 3; x < 30; x += 4) b.r(x, 1, 1, 12, '#cdb67e'); return b.ell(9, 7, 4, 3, '#8a3a4a').ell(21, 7, 4, 3, '#9cc45e').c; });
  const rope = () => memo('rope', () => { const b = Px.brush(14, 42); b.r(5, 0, 3, 14, WOOD).r(5, 27, 3, 14, WOOD); for (let y = 3; y < 32; y++) b.r(6 + Math.round(3 * Math.sin((y - 3) / 29 * Math.PI)), y, 2, 1, y % 3 ? '#d8c08a' : '#a8884a'); return out(b.r(7, 14, 6, 6, '#c8553d')); });
  const mats = () => memo('mats', () => out(Px.brush(28, 16).r(1, 9, 26, 6, STRAW).r(1, 9, 26, 1, '#f6e4b0').r(3, 4, 22, 5, '#c8a45a').r(3, 4, 22, 1, '#f0d89a').r(12, 2, 4, 13, '#c8553d')));
  /** 鸭子：o.side 朝哪边，o.gone 走了几格（拿来迈步）。 */
  const duck = (side, f) => memo(`duck:${side}:${f}`, () => {
    if (side < 0) return Px.flipX(duck(1, f));
    const b = Px.brush(15, 12);
    return out(b.ell(6, 7, 5, 3, '#fff6e0').r(2, 8, 8, 1, '#e2d2b0').p(1, 5, '#fff6e0').ell(11, 3.5, 2.4, 2.4, '#4f7a5a').r(13, 4, 2, 1, '#e8a03a').p(11, 3, PAL.line).r(f ? 5 : 7, 10, 2, 1, '#e8a03a'));
  });
  const gong = () => memo('gong', () => out(Px.brush(18, 26).r(1, 1, 2, 24, WOOD).r(15, 1, 2, 24, WOOD).r(0, 2, 18, 2, WOODL).ell(9, 11, 5.4, 5.4, '#c8963a').ell(9, 11, 3, 3, '#f2d06a').r(8, 4, 2, 3, WOODD)));

  // ---------- 故事里的画 ----------
  /** 一条船停在芦苇边上，阿苏站在船头。画布多宽多高是 W、H，底下让给对话框，人站的地方从 lay(W, H).gy 往上；v.t 是几秒，since(v, 'point') 是说到那句以后几秒（还没说到是负的）。 */
  const { still, stand, since, lay } = G.Scenery.kit;
  function reedboat(g, W, H, v) {
    const { gy } = lay(W, H), y = gy - 14, x = Math.round(W / 2);
    g.drawImage(still('demo:reeds', W, H, (b) => { sky(b, W, y, ['#8fc8e0', '#b8dfe8', '#f6f2d8']); river(b, y - 6, ['#a0dcd0', '#5fb0ac', '#46908e']); for (let i = 0; i < W / 16; i++) reeds(b, i * 16, y + 2, 7, i); return b.c; }), 0, 0);
    stand(g, G.OutingArt.skiff('side'), x, y + 14 + Math.round(Math.sin(v.t * 1.6)));
    stand(g, G.Sprites.char(G.Sprites.CAST[905])[since(v, 'point') >= 0 ? 'left' : 'down'][0], x, y + 8);
  }
  G.Scenery.add({ reedboat });

  A.add('demo', {
    sounds: { quack: (_, k) => k.tone('square', 520, 380, 0.09, 0.06), reeds: (_, k) => k.run([659, 587, 523, 587, 784], 'sine', 0.18, 0.7, 0.08) },      // 自己的声；公用的那些名字见 ui/audio.js 的 SFX
    song: 'reeds',                                         // 到了那儿响哪一声
    seasons: true, snow: { hut: 2, awning: 2, willow: 3, mats: 1 },      // 跟村里一样有四季：下雨下雪都跟着，冬天这几样顶上积几个像素的雪。一年到头一个样的地方不写
    ground: {
      grass: ['#a4cc6c', '#93bd5c', '#7fa84c', '#668a3e'], tuft: '#6f9444', flowers: ['#fff6e0', '#f2d06a', '#fff6e0', '#e8a0b0'], more: 0.5,
      dirt: ['#dcc498', '#c8ac7c', '#ac8e60', '#8a7048'], pebble: '#9a8058',
      shallow: ['#a0dcd0', '#6fbcb4', '#4f9c9a'], deep: ['#3f8a90', '#33747e', '#285e6a'],
      looks: {                                             // 哪一季换掉哪几样，没写的照上头
        autumn: { grass: ['#d8cc78', '#c9bc66', '#b4a656', '#8d8444'], tuft: '#a8964a' },
        snow: { grass: ['#fbfdff', '#edf3f8', '#d9e4ee', '#b3c4d4'], tuft: '#a3b4c0', flowers: ['#ffffff'], dirt: ['#eee6dc', '#dccfc0', '#c4b19c', '#9f8a78'], pebble: '#9c8f86' },
      },
    },
    horizon, rim, land,
    sprites: { hut, awning, willow: (o) => willow(o.v), mat, rope, mats, gong, duck: (o) => duck(o.side, Math.floor(o.gone * 4) % 2) },
    foot: { willow: 9, gong: 6, duck: 5 },                          // 脚下的影子半宽几像素，不写就没有
    out: { gems: [['#c8a83a', '#fff0a0', '#ffffff']], lane: ['#c8e08a', '#b4d072', '#9cba5c', '#e0f0a8', '#6f9444'], dust: ['#fff6e0', '#d0e48a', '#ffffff'], looks: { snow: { lane: ['#f4f9fc', '#e4eef5', '#d2e0ea', '#ffffff', '#b3c4d4'] } } },      // 外头玩法换个颜色，别的照公用的；冬天坡也是白的
    shop: { house: hut, front: [6, 16, 56, 5, 10, 48], door: [27, 21], window: [10, 30], note: 44, clerk: { skin: 1, hair: 1, style: 'bun', shirtColor: '#5fa88a', pants: 1, apron: true } },
    post: { lamp: '#ffd27a', foot: '#8a9a5a', cap: (b) => b.r(5, 4, 5, 2, WOODD) },
    cart: (b) => { b.ell(22, 27, 20, 8, WOOD).r(2, 18, 40, 8, WOODL).r(2, 18, 40, 1, '#f0cc90').r(6, 21, 32, 3, WOODD); for (let x = 12; x < 32; x++) { const h = Math.round(13 * Math.sqrt(1 - ((x - 21.5) / 10.5) ** 2)); b.r(x, 21 - h, 1, h, x % 5 ? '#6a6072' : '#8d8494'); } b.r(38, 4, 1, 16, WOODD); glassLamp(b, 38, 7, '#ff9a5a'); },
    ride: {                                                // 坐船去：远处一道山，近处一道岸，眼前是水。画布的左右两边要接得上
      sky: (b, hz) => sky(b, b.w, hz + 2, ['#8fc8e0', '#b8dfe8', '#dff0e4', '#f6f2d8']),
      far: (b, hz) => { hills(b, hz + 6, 22, '#b4ccb8', 1, hz + 30); hills(b, hz + 12, 12, '#94b884', 3, hz + 30); },
      near: (b, hz, gy) => { hills(b, hz + 16, 5, GRASS[1], 2, b.h, GRASS[0]); for (let i = 0; i < 9; i++) reeds(b, i * (b.w / 9) + 3, gy - 1, 7, i); plant(b, willow(0), 60, gy - 4); river(b, gy - 2, ['#a0dcd0', '#5fb0ac', '#46908e']); },
      weather: (g, W, H, t, k) => { g.fillStyle = `rgba(255,250,232,${(0.9 * k).toFixed(2)})`; for (let i = 0; i < 16; i++) g.fillRect(Math.round(G.wrap(G.hash2(i, 71) * W - t * 26, W)), Math.round(G.wrap(G.hash2(i, 73) * H * 0.7 + 5 * Math.sin(t + i), H)), i % 3 ? 1 : 2, 1); },
    },
    card: { from: 40, sky: '#8fc8e0', under: GRASS[1], ground: GRASS[0], put: (at) => { at(willow(1), 26, 84); at(hut(), 84, 83); at(willow(0), 148, 85); } },
    smoke: [[168, 78, 26]],
    gallery: () => [['苇墙草屋', hut()], ['凉棚', awning()], ['柳树', willow(0)], ['席子', mat()], ['拦路的绳', rope()], ['滑草的席', mats()], ['铜锣', gong()], ['鸭子', duck(1, 0)]],
  });
})(globalThis.G = globalThis.G || {});
