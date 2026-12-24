// 月牙镇外头的画：鸣沙山和梯子、石窟的崖、葡萄沟、驼队营地，月牙儿，坡上的板子和五色的亮片。
// 镇子本身在 art/sand.js；壁画、送的几样家具在 art/sandlore.js。规则和地图在 places/sand.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, A = G.TownArt, V = G.OutingArt, K = A.kit;
  const TILE = G.TILE, { lit, dim } = C, memo = Px.memo(), { out } = Px;

  // ---------- 鸣沙山 ----------
  const RIDGE = [[606, 418, 8], [616, 376, 30], [634, 340, 46], [662, 290, 62], [696, 236, 78], [730, 182, 90], [762, 134, 100], [800, 104, 108], [850, 88, 110], [920, 88, 104], [1000, 102, 98], [1080, 122, 90], [1160, 150, 84]];
  const DUNES = [
    { at: RIDGE, up: 150, down: 230 },
    { at: [[900, 168, 20], [960, 172, 44], [1010, 184, 46], [1046, 196, 24]], up: 26, down: 60 },
    { at: [[850, 278, 24], [930, 270, 52], [1010, 262, 60], [1090, 246, 62], [1160, 226, 60]], up: 60, down: 70 },
    { at: [[700, 356, 26], [780, 346, 50], [880, 350, 56], [980, 356, 46], [1030, 358, 22]], up: 40, down: 60 },
    { at: [[740, 424, 10], [860, 418, 30], [980, 414, 36], [1080, 406, 40], [1160, 392, 40]], up: 40, down: 34 },
  ];
  const SANDS = ['#b9793f', '#c98d4e', '#d5a05c', '#e0b16b', '#eecb84', '#f3d694', '#f9e2a8', '#fdecc0', '#fff4d6'];
  function dunes(b) {
    const wave = (x, y, d, tone) => { const u = d + 4 * Math.sin((x + y) / 23) + 2.5 * Math.sin((x - y) / 11), k = ((u % 9) + 9) % 9; return k < 1 ? -1.1 : k < 2 && tone > 0 ? 0.6 : 0; };
    b.put(V.relief(544, 64, 596, 372, DUNES, SANDS, { rim: '#fff6dc', wave }), 544, 64);
  }

  A.add('sand', {
    land: (b) => { dunes(b); },
    folk: {
      ye: { skin: 2, hair: 4, style: 'short', shirtColor: '#8a9a5a', pantsColor: '#5f6f3f', cut: 'robe', hat: 'straw', beard: true },
      kang: { skin: 3, hair: 1, style: 'short', shirtColor: '#3f5f8a', pantsColor: '#2f4668', cut: 'robe', hat: 'turban', hatColor: '#c8483a', beard: true },
    },
  });
})(globalThis.G = globalThis.G || {});
