// 云顶镇在自家村子里也看得见的：镇上的人（北叔赶集会下山来）、那边来的客人长什么样；料、鱼、菜、小玩意的图标；送的四样家具。
// 这一份跟着头一批下载，要小（压好了 6KB 以内）；镇子本身的画在 art/snow.js、art/snowland.js，标题出来以后才来。
(function (G) {
  'use strict';

  const PAL = G.PAL, C = G.Color, I = G.Icons, { lit, dim } = C, { bowl, plate, steam } = I.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', ICE = ['#3f6fa8', '#7ab4dc', '#c4e8f6', '#f4fcff'];      // 冰：深、本、亮、最亮
  const each = (list, fn) => list.forEach((q) => fn(...q));

  G.TownArt.add('snow', {
    folk: {
      shan: { skin: 2, hair: 1, style: 'short', shirtColor: '#5a7fa8', pantsColor: '#3f4f6a', hat: 'fur', hatColor: '#7a5a44', beard: true },
      xue: { skin: 0, hair: 0, style: 'long', shirtColor: '#f2d45c', pantsColor: '#e2634a', cut: 'dress', hat: 'fur', hatColor: '#d8455a' },
      ji: { skin: 1, hair: 2, style: 'long', shirtColor: '#e08a3a', pants: 1, hat: 'fur', hatColor: '#9a6a3a' },
      po: { skin: 1, hair: 4, style: 'bun', shirtColor: '#8b6fc0', pantsColor: '#5f4a8a', cut: 'dress', apron: true },
      bei: { skin: 2, hair: 3, style: 'short', shirtColor: '#4f8f7a', pantsColor: '#3a6a5a', cut: 'robe', hat: 'fur', hatColor: '#5a4a44', beard: true },
      song: { skin: 1, hair: 4, style: 'short', shirtColor: '#b98952', pantsColor: '#6a4a34', hat: 'fur', hatColor: '#4f6a58', beard: true, apron: true },
      rong: { skin: 0, hair: 1, style: 'short', shirtColor: '#6fa86a', pantsColor: '#8a5a3c', hat: 'fur', hatColor: '#f0e2c8' },
      lan: { skin: 1, hair: 4, style: 'long', shirtColor: '#6f86b8', pantsColor: '#4a5a8a', cut: 'robe', hat: 'fur', hatColor: '#8a93a8' },
    },
    props: {
      shan: (b) => b.line(14, 10, 14, 21, WOOD).line(11, 10, 15, 9, PAL.iron).line(11, 11, 12, 11, PAL.iron),
      bei: (b) => b.line(14, 9, 14, 20, WOOD).line(14, 9, 11, 5, WOODD),
      ji: (b) => b.r(5, 17, 6, 4, WOODL).r(5, 17, 6, 1, PALE).ell(8, 16.5, 2.6, 1.4, '#ff9a2e').p(7, 16, '#ffd08a'),
      rong: (b) => b.r(2, 15, 4, 4, '#d8455a').r(2, 15, 4, 1, '#fff4ec').r(10, 15, 4, 4, '#d8455a').r(10, 15, 4, 1, '#fff4ec'),      // 一双大手套
      lan: (b) => b.r(4, 16, 8, 5, '#f4ead2').r(4, 16, 8, 1, '#fffaf0').r(8, 16, 1, 5, '#b89a6a').line(12, 13, 10, 17, WOODD).r(5, 18, 2, 1, '#8a93a8').r(5, 20, 2, 1, '#8a93a8'),
    },
    stranger: (k, n) => ({ hat: 'fur', hatColor: ['#7a5a44', '#5a4a44', '#9a6a3a', '#4f6a58', '#8a4a4a'][n] }),
  });

  // ---------- 送的四样 ----------
  G.DecorArt.add({
    snowglobe: [15, 25, (b, f) => {
      b.r(2, 19, 11, 5, WOOD).r(1, 22, 13, 3, WOODD).r(2, 19, 11, 1, PALE).r(1, 22, 13, 1, WOODL);
      b.ell(7.5, 10, 7.5, 9.6, ICE[1]).ell(7.5, 10, 6.6, 8.8, '#5f8fc4').r(1, 13, 13, 5, '#5f8fc4').ell(7.5, 17, 6.4, 3, '#f4fafe');
      b.ell(9, 13, 4, 4.4, '#a8c4de').r(8, 9, 2, 2, '#fff').p(9, 8, '#ffe08a');                                                  // 后头一座山，山顶一盏灯
      b.r(3, 13, 5, 4, WOOD).r(2, 12, 7, 1, '#fff').r(3, 11, 5, 1, '#fff').r(5, 14, 1, 2, '#ffd65a').r(11, 14, 1, 3, WOODD).ell(11, 13, 1.6, 2.4, '#4f8a78');
      for (let i = 0; i < 9; i++) b.p(2 + (i * 5 + f * 2) % 11, 3 + (i * 3 + f * 4) % 11, '#fff');
      b.r(3, 4, 1, 5, 'rgba(255,255,255,.75)').p(4, 3, 'rgba(255,255,255,.75)');
    }, (o, t) => (o.t < 2.4 ? 1 + (Math.floor(t * 5) % 3) : 0)],
    fishlamp: [16, 29, (b, f) => {
      const [d, m, l, w] = f ? ['#d89a4a', '#ffd88a', '#fff0c0', '#fffdf0'] : ICE;
      b.r(3, 25, 10, 3, WOODD).r(2, 24, 12, 2, WOOD).r(2, 24, 12, 1, WOODL).r(3, 28, 2, 1, WOODD).r(11, 28, 2, 1, WOODD);
      b.r(2, 4, 12, 20, m).r(4, 1, 8, 4, m).r(2, 4, 2, 20, l).r(4, 1, 2, 4, l).r(12, 5, 2, 19, d).r(10, 1, 2, 4, d).r(3, 22, 11, 2, d).p(5, 2, w).r(3, 5, 1, 9, w);
      b.ell(8, 13, 3.8, 2.4, f ? '#a8542e' : '#2f5088').line(11, 13, 13, 10, f ? '#a8542e' : '#2f5088').line(11, 13, 13, 16, f ? '#a8542e' : '#2f5088').p(6, 12, w).p(9, 13, m).p(8, 14, m);
    }, (o) => (o.put && o.put.off ? 0 : 1)],
    sledstool: [20, 20, (b) => {
      b.r(1, 8, 18, 4, '#c8483a').r(1, 8, 18, 1, '#f09a7a').r(1, 11, 18, 1, '#8f2f2a').r(5, 9, 1, 2, '#8f2f2a').r(10, 9, 1, 2, '#8f2f2a').r(15, 9, 1, 2, '#8f2f2a');
      b.r(3, 5, 14, 3, '#efe2c4').r(3, 5, 14, 1, '#fffaf0').r(8, 5, 2, 3, '#5a86c8').r(3, 12, 2, 5, WOOD).r(15, 12, 2, 5, WOODD).r(1, 17, 16, 2, '#8a93a8').r(1, 17, 16, 1, '#dfe8f2').line(16, 17, 19, 13, '#8a93a8');
    }],
    antlers: [18, 35, (b) => {
      const A = '#c9a678', L = '#f0dcb4';
      b.ell(9, 31, 6.4, 3.4, '#6a6478').r(3, 28, 12, 3, '#8f889c').ell(9, 28, 6.2, 2, '#b4aec0').ell(9, 28, 4.6, 1.2, '#f4fafe');
      b.line(9, 27, 8, 17, A).line(10, 27, 9, 17, A).line(8, 17, 4, 9, A).line(9, 17, 5, 9, A).line(4, 9, 5, 1, A).line(8, 20, 14, 13, A).line(9, 20, 15, 13, A).line(14, 13, 14, 5, A).line(5, 11, 1, 6, A).line(13, 15, 17, 11, A);
      b.line(8, 26, 7, 17, L).line(4, 10, 4, 3, L).line(14, 12, 13, 6, L);
      b.r(13, 14, 4, 2, '#d8455a').r(15, 16, 2, 7, '#d8455a').r(13, 14, 4, 1, '#f08a8a').r(15, 22, 2, 1, '#fff4ec');                 // 挂着一条围巾
    }],
  });

  // ---------- 小图标 ----------
  I.fish('burbot', { W: 2.5, back: '#5f6a4a', side: '#d8cf9c', tail: '#6f7450', spots: '#a8a878', feelers: '#d8cf9c' });
  const cap = (b, x, y, r, k) => b.r(x - 1, y, 3, k, '#f0e0c0').r(x + 1, y, 1, k, '#cdb48c').ell(x + 0.5, y, r, r * 0.72, '#8a5a34').ell(x, y - 0.6, r * 0.7, r * 0.4, '#b8845a');
  I.define('shiitake', (b) => { cap(b, 4, 9, 4, 4); cap(b, 9, 6, 4.6, 5); each([[8, 4], [10, 5], [7, 6], [11, 7], [3, 8], [5, 9]], (x, y) => b.p(x, y, '#f0dcb4')); b.r(6, 8, 7, 1, '#6a4028'); });
  I.define('matsutake', (b) => { b.r(5, 5, 5, 8, '#f4e8d0').r(5, 5, 1, 8, '#fffaf0').r(9, 5, 1, 8, '#cdb48c').r(6, 12, 3, 2, '#cdb48c').ell(7.5, 4.6, 5, 3.6, '#a8703f').ell(6.6, 3.6, 3, 1.6, '#d8a468').r(3, 6, 9, 1, '#7a4c2c').p(7, 8, '#b8905c').p(6, 10, '#b8905c').p(8, 11, '#b8905c').p(8, 2, '#f0d0a0'); });
  I.define('pinenut', (b) => each([[4, 5], [9, 4], [7, 10]], (x, y) => b.ell(x, y, 2.4, 3.2, '#8a5a34').ell(x - 0.4, y - 0.4, 1.5, 2.2, '#c08850').p(x - 1, y - 2, '#f4dcae').r(x - 1, y + 2, 2, 1, '#f4dcae')));
  I.define('saltbag', (b) => { b.ell(7, 9, 5.6, 4.8, '#cbb48c').r(2, 9, 10, 4, '#cbb48c').ell(5.8, 7.6, 3, 2.8, '#ece0c0').r(5, 2, 5, 3, '#cbb48c').r(4, 1, 7, 2, '#ece0c0').r(4, 4, 7, 1, '#a8483a').line(10, 4, 12, 7, '#a8483a').r(4, 8, 6, 4, '#fff').r(5, 9, 4, 1, '#5a7fa8').r(6, 10, 2, 1, '#5a7fa8').r(3, 13, 8, 1, '#a08a62'); });
  I.define('whip', (b) => { b.ell(7, 4, 5, 2.4, PALE).ell(7, 4, 2, 1, '#a8483a'); for (let i = 0; i < 7; i++) b.r(2 + i * 0.7, 5 + i, 10 - i * 1.4, 1, i === 1 ? '#a8483a' : i === 3 ? '#4f86d8' : WOODL); b.r(6, 12, 2, 2, PAL.iron); });
  I.define('comb', (b) => { b.ell(7, 6, 6.6, 5, WOOD).ell(6.4, 5, 5, 3, WOODL).r(0, 7, 14, 6, WOOD); for (let x = 1; x < 14; x += 2) b.g.clearRect(x, 8, 1, 6); b.p(5, 4, '#d8455a').p(6, 3, '#d8455a').p(6, 5, '#d8455a').p(9, 4, '#4f8a78'); });
  I.define('pick', (b) => { b.line(12, 0, 5, 9, WOODL).line(13, 1, 6, 10, WOOD); b.line(1, 5, 6, 10, PAL.iron).line(1, 6, 5, 10, PAL.iron).line(6, 10, 9, 13, PAL.iron).line(5, 10, 8, 13, PAL.iron).p(1, 5, '#e8eef6').line(2, 6, 5, 9, '#c9c4d0'); });
  const DOG = '#6a7080';
  I.define('dogsled', (b) => { b.r(0, 11, 9, 1, WOODD).r(1, 8, 7, 2, '#c8483a').r(1, 8, 7, 1, '#f09a7a').r(1, 5, 1, 4, WOODD).r(2, 10, 1, 1, WOODD).r(6, 10, 1, 1, WOODD).line(8, 9, 10, 8, '#d8455a'); b.r(9, 7, 4, 3, DOG).r(11, 4, 3, 4, DOG).p(11, 3, DOG).p(13, 3, DOG).r(12, 6, 2, 1, '#fff').p(13, 5, '#2a2430').r(9, 10, 1, 3, DOG).r(12, 10, 1, 3, DOG).p(8, 6, '#fff').r(10, 9, 2, 1, '#fff'); });
  I.define('deer', (b) => { const F = '#c8803e', L = '#e8ac68'; b.r(0, 2, 3, 2, F).r(1, 3, 4, 2, F).r(2, 5, 3, 1, F).r(11, 2, 3, 2, F).r(9, 3, 4, 2, F).r(9, 5, 3, 1, F).r(1, 3, 2, 1, '#f4c8b0').r(11, 3, 2, 1, '#f4c8b0').ell(7, 6, 3.4, 3.8, F).ell(6.4, 4.8, 2, 2, L).ell(7, 10.4, 2, 2.8, '#fbeed8').r(6, 10, 2, 2, '#3a2c34').r(4, 6, 1, 2, '#2a2430').r(9, 6, 1, 2, '#2a2430').p(4, 6, '#fff').p(9, 6, '#fff').p(6, 3, '#fbeed8').p(8, 4, '#fbeed8').p(7, 2, '#fbeed8'); });
  I.define('matsutake_rice', (b) => { bowl(b, '#4f6a58', '#f4e4bc'); b.ell(7, 5.4, 5, 2.6, '#f8ecc8').ell(6, 4.6, 3, 1.3, '#fffaf0'); each([[3, 3], [7, 2], [8, 5]], (x, y) => b.r(x, y, 3, 1, '#a8703f').r(x + 1, y + 1, 1, 2, '#f0dcb4')); b.p(6, 5, '#6fb55a').p(10, 4, '#6fb55a').p(5, 6, '#c08850'); steam(b); });
  I.define('pinenut_fish', (b) => { plate(b, '#dfe8f2'); each([[3, 7], [6, 6], [9, 7], [5, 9], [8, 9]], (x, y) => b.r(x, y, 2, 2, '#fff4e4').p(x + 1, y + 1, '#f0c4b0')); each([[5, 5], [8, 5], [4, 9], [7, 8], [11, 8]], (x, y) => b.p(x, y, '#c08850').p(x, y - 1, '#ecc48a')); each([[6, 8], [10, 6], [3, 9]], (x, y) => b.p(x, y, '#5fae5a')); b.p(9, 9, '#e8643a').p(5, 7, '#e8643a'); });
  I.define('burbot_pot', (b) => { b.ell(7, 10, 6.6, 3.8, '#5a4a52').r(0, 6, 14, 4, '#5a4a52').r(0, 7, 1, 2, '#8a7a84').r(13, 7, 1, 2, '#3f343c').ell(7, 6, 6.2, 2.6, '#7a6a74').ell(7, 6, 5.2, 1.9, '#fbf4e4'); each([[4, 5], [9, 6]], (x, y) => b.ell(x, y, 1.8, 1, '#8a5a34').p(x, y, '#f0dcb4')); b.r(6, 5, 3, 1, '#d8cf9c').p(6, 6, '#5fae5a').p(11, 5, '#5fae5a').p(3, 6, '#5fae5a'); steam(b); });
})(globalThis.G = globalThis.G || {});
