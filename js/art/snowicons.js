// 云顶镇在自家村子里也看得见的：镇上的人（北叔赶集会下山来）、那边来的客人长什么样；往后新添的料、菜、小玩意的图标和家具也放这儿。
// 这一份跟着头一批下载，要小（压好了 6KB 以内）；镇子本身的画在 art/snow.js，标题出来以后才来。
(function (G) {
  'use strict';

  const PAL = G.PAL, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a';

  G.TownArt.add('snow', {
    folk: {
      shan: { skin: 2, hair: 1, style: 'short', shirtColor: '#5a7fa8', pantsColor: '#3f4f6a', hat: 'fur', hatColor: '#7a5a44', beard: true },
      xue: { skin: 0, hair: 0, style: 'long', shirtColor: '#f2d45c', pantsColor: '#e2634a', cut: 'dress', hat: 'fur', hatColor: '#d8455a' },
      ji: { skin: 1, hair: 2, style: 'long', shirtColor: '#e08a3a', pants: 1, hat: 'fur', hatColor: '#9a6a3a' },
      po: { skin: 1, hair: 4, style: 'bun', shirtColor: '#8b6fc0', pantsColor: '#5f4a8a', cut: 'dress', apron: true },
      bei: { skin: 2, hair: 3, style: 'short', shirtColor: '#4f8f7a', pantsColor: '#3a6a5a', cut: 'robe', hat: 'fur', hatColor: '#5a4a44', beard: true },
      song: { skin: 1, hair: 4, style: 'short', shirtColor: '#b98952', pantsColor: '#6a4a34', hat: 'fur', hatColor: '#4f6a58', beard: true, apron: true },
    },
    props: {
      shan: (b) => b.line(14, 10, 14, 21, WOOD).line(11, 10, 15, 9, PAL.iron).line(11, 11, 12, 11, PAL.iron),
      bei: (b) => b.line(14, 9, 14, 20, WOOD).line(14, 9, 11, 5, WOODD),
      ji: (b) => b.r(5, 17, 6, 4, WOODL).r(5, 17, 6, 1, PALE).ell(8, 16.5, 2.6, 1.4, '#ff9a2e').p(7, 16, '#ffd08a'),
    },
    stranger: (k, n) => ({ hat: 'fur', hatColor: ['#7a5a44', '#5a4a44', '#9a6a3a', '#4f6a58', '#8a4a4a'][n] }),
  });
})(globalThis.G = globalThis.G || {});
