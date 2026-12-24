// 月牙镇在自家村子里也看得见的：新添的料、菜、小玩意的图标，送的四样家具，镇上的人和那边来的客人长什么样。
// 这一份跟着头一批下载，要小（压好了 6KB 以内）；镇子本身的画在 art/sand*.js，标题出来以后才来。
(function (G) {
  'use strict';

  const PAL = G.PAL, C = G.Color, I = G.Icons, { lit, dim } = C, { bowl, steam } = I.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', INK = '#5a3834';
  const CLAY = ['#b48a5e', '#d0a878', '#dfbf90'], BLUE = ['#28567c', '#3f84ac', '#8cc4d4'], RED = ['#8a3430', '#bc523e', '#e58e6a'], WHITE = ['#c4ac8a', '#f0e2c4', '#fff8e6'], OCHRE = ['#a86c2e', '#d8a048', '#f6d688'];      // 跟墙上的画一样，矿石磨出来的：暗、本、亮
  const each = (list, fn) => list.forEach((q) => fn(...q));

  // ---------- 人 ----------
  G.TownArt.add('sand', {
    folk: {
      sha: { skin: 2, hair: 4, style: 'short', shirtColor: '#c98a4a', pantsColor: '#a56c38', cut: 'robe', hat: 'turban', hatColor: '#f4e8cc', beard: true },
      niu: { skin: 1, hair: 0, style: 'long', shirtColor: '#6fb55a', pantsColor: '#e8c24a', cut: 'dress', hat: 'straw', apron: true },
      yun: { skin: 1, hair: 1, style: 'long', shirtColor: '#a8508a', pantsColor: '#6a4fa0', cut: 'dress', hat: 'veil', hatColor: '#f0a83c' },
      shi: { skin: 3, hair: 1, style: 'short', shirtColor: '#f0dcb4', pants: 1, hat: 'turban', hatColor: '#d2503e', apron: true },
      yue: { skin: 0, hair: 1, style: 'long', shirtColor: '#4aa3a0', pantsColor: '#f2f4e4', cut: 'dress', hat: 'veil', hatColor: '#7fd6cc' },
      ma: { skin: 2, hair: 4, style: 'bun', shirtColor: '#d8604a', pantsColor: '#8a3a34', cut: 'dress', hat: 'veil', hatColor: '#c94f48', apron: true },
      ye: { skin: 2, hair: 4, style: 'short', shirtColor: '#8a9a5a', pantsColor: '#5f6f3f', cut: 'robe', hat: 'straw', beard: true },
      kang: { skin: 3, hair: 1, style: 'short', shirtColor: '#3f5f8a', pantsColor: '#2f4668', cut: 'robe', hat: 'turban', hatColor: '#c8483a', beard: true },
    },
    props: {
      yue: (b) => b.line(4, 19, 12, 13, WOODD).ell(5.5, 18.5, 3, 2.6, '#c9803a').ell(5.5, 18.5, 1, 1, WOODD).line(6, 17, 12, 12, WOOD).r(12, 11, 2, 2, WOODD),
      niu: (b) => b.ell(8, 17.5, 3.6, 2, '#4f9a4a').ell(8, 17, 2.8, 1.3, '#ff9a4a').p(7, 17, WOODD).p(9, 17, WOODD),
    },
    stranger: (k, n, shirt) => ({ hat: k < 3 ? 'turban' : 'veil', hatColor: ['#f4e8cc', '#e2a03c', '#c8553d', '#5fb0a8', '#8b6fc0'][n], cut: k < 3 ? 'robe' : 'dress', pantsColor: dim(PAL.cloth[shirt], 0.18) }),
  });

  // ---------- 送的四样 ----------
  const nail = (b, x) => b.r(x, 0, 1, 2, '#6a5a4a').p(x, 0, '#c9c4d0');
  G.DecorArt.add({
    sandjar: [13, 19, (b) => {
      b.ell(6.5, 17, 6, 2, '#6aa0a8').r(1, 5, 11, 12, '#d4eef0').ell(6.5, 5, 5.5, 2, '#d4eef0');
      each([[6, '#d8503e'], [8, '#f2c84a'], [10, '#5fae5a'], [12, '#f2ece0'], [14, '#3f3a52']], (y, c) => { for (let x = 1; x < 12; x++) { const up = Math.round(Math.sin(x * 0.7 + y) * 0.9); b.r(x, y + up, 1, 17 - y - up, c).p(x, y + up, lit(c, 0.35)); } });
      b.ell(6.5, 17, 5, 1.4, '#3f3a52').r(1, 5, 1, 12, 'rgba(255,255,255,.7)').r(2, 6, 1, 6, 'rgba(255,255,255,.35)').r(11, 5, 1, 12, 'rgba(60,90,110,.35)').ell(6.5, 4, 4.6, 1.5, '#a8d0d4').r(4, 0, 5, 4, WOOD).r(4, 0, 5, 1, WOODL).r(8, 1, 1, 3, WOODD);
    }],
    moonrug: [48, 30, (b) => {
      for (let y = 1; y < 30; y += 2) b.r(0, y, 3, 1, '#f4e6c4').r(45, y, 3, 1, '#f4e6c4');
      b.r(3, 0, 42, 30, '#a83a34').r(4, 1, 40, 28, '#f0b83c').r(5, 2, 38, 26, '#a83a34').r(8, 5, 32, 20, '#f0b83c').r(9, 6, 30, 18, '#2f4a86');
      for (let x = 7; x < 42; x += 5) b.r(x, 3, 2, 1, '#fff3dc').r(x, 26, 2, 1, '#fff3dc'); for (let y = 7; y < 24; y += 4) b.r(6, y, 1, 2, '#fff3dc').r(41, y, 1, 2, '#fff3dc');
      b.ell(24, 15, 7.4, 7.4, '#ffe9a8').ell(23, 14.4, 5, 6, '#fff8d8').ell(27, 13, 6.4, 6.4, '#2f4a86');
      each([[12, 9], [34, 20], [35, 9], [13, 20], [30, 14]], (x, y) => b.r(x - 1, y, 3, 1, '#ffd65a').r(x, y - 1, 1, 3, '#ffd65a'));
      for (let y = 2; y < 28; y += 2) b.r(5, y, 38, 1, 'rgba(40,20,50,.07)');
    }],
    camelbell: [13, 26, (b, f) => {
      const d = [0, 1, -1][f];
      nail(b, 6); b.line(6, 2, 6 + d, 7, '#8a3a30').line(7, 2, 7 + d, 7, RED[1]).ell(6.5 + d, 7, 2, 1.6, '#9a7a3a');
      b.ell(6.5 + d, 11, 4, 4, '#b8923e').r(2 + d, 11, 9, 6, '#b8923e').r(1 + d, 16, 11, 2, '#e0bc5e').r(1 + d, 18, 11, 1, '#7a5c26').r(3 + d, 9, 1, 8, '#f4dc8c').r(4 + d, 8, 1, 3, '#f4dc8c').r(9 + d, 10, 2, 7, '#8a6a2c').r(2 + d, 13, 9, 1, '#5f9a86').p(5 + d, 12, '#5f9a86').p(8 + d, 14, '#5f9a86');
      b.ell(6.5 + d * 2, 19.6, 1.6, 1.4, '#5a4420').r(6 + d * 2, 21, 1, 5, RED[1]).r(5 + d * 3, 22, 1, 4, RED[1]).r(7 + d * 3, 22, 1, 4, RED[0]);
    }, (o, t) => (o.t < 1.6 ? 1 + (Math.floor(t * 6) % 2) : 0)],
    springview: [31, 23, (b) => {
      b.r(0, 1, 31, 22, WOODD).r(0, 1, 31, 1, WOODL).r(0, 1, 1, 22, WOODL).r(2, 3, 27, 18, '#f8ecd0').r(3, 4, 25, 16, '#2f4a86');
      for (let y = 4; y < 11; y++) b.r(3, y, 25, 1, C.mix('#2f4a86', '#d88a6a', (y - 4) / 8));
      b.ell(21, 7, 2.6, 2.6, '#fff3c0').ell(22.2, 6.2, 2.3, 2.3, C.mix('#2f4a86', '#d88a6a', 0.25)).p(8, 5, '#fff8e8').p(14, 6, '#fff8e8').p(26, 5, '#fff8e8');
      for (let x = 3; x < 28; x++) { const y = Math.round(12 - 3 * Math.exp(-Math.pow((x - 9) / 5, 2)) - 1.6 * Math.exp(-Math.pow((x - 24) / 4, 2))); b.r(x, y, 1, 20 - y, '#e2b06a').p(x, y, '#fbe2a8').r(x, y + 3, 1, 1, x > 9 && x < 20 ? '#c98f4a' : '#e2b06a'); }
      b.ell(15, 16, 8, 2.8, '#3fa8b8').ell(16, 14.6, 7, 2, '#e2b06a').r(9, 17, 5, 1, '#a8ecec').p(18, 17, '#fff3c0').p(19, 16, '#fff3c0');
      b.r(20, 10, 5, 3, RED[1]).r(19, 9, 7, 1, '#4f8a7e').r(20, 8, 5, 1, '#4f8a7e').r(22, 11, 1, 2, INK).line(8, 11, 12, 13, '#8a3a34').r(7, 9, 2, 2, '#4a3034');                                                         // 画上有个滑沙的
    }],
  });

  // ---------- 小图标 ----------
  I.fish('perch', { W: 3.2, back: '#8a9a3c', side: '#dcd884', tail: '#e8643a', bars: '#39452c' });
  I.define('shard', (b) => { b.r(2, 3, 9, 8, CLAY[2]).r(4, 1, 6, 3, CLAY[2]).r(1, 5, 2, 5, CLAY[2]).r(10, 4, 3, 5, CLAY[2]).r(4, 11, 5, 1, CLAY[1]).r(2, 12, 8, 1, CLAY[0]).r(10, 9, 2, 2, CLAY[0]); b.line(2, 8, 6, 4, BLUE[1]).line(3, 9, 8, 5, BLUE[1]).line(8, 5, 11, 6, BLUE[1]).line(3, 8, 6, 5, BLUE[2]).r(7, 8, 3, 2, RED[1]).p(7, 8, RED[2]).p(5, 2, WHITE[2]).p(8, 3, OCHRE[1]); });
  I.define('oldbell', (b) => { b.r(6, 0, 2, 2, '#7a5c26').ell(7, 5, 4, 3.6, '#7a9a7c').r(3, 5, 8, 5, '#7a9a7c').r(2, 10, 10, 2, '#a8c0a0').r(2, 12, 10, 1, '#4a6a58').r(4, 4, 1, 6, '#d0e0c0').r(9, 4, 2, 6, '#5a7a64').p(6, 6, '#b8923e').p(7, 8, '#b8923e').r(6, 7, 1, 1, '#b8923e').r(6, 13, 2, 1, '#5a4420'); });
  I.define('grape', (b) => { b.line(7, 0, 8, 2, WOODD).ell(10, 2.4, 3, 1.8, '#5f9a45').p(9, 2, '#a4d05a'); each([[3, 4], [6, 4], [9, 4], [4, 7], [7, 7], [5, 10]], (x, y) => b.ell(x + 1.5, y + 1.5, 1.9, 1.9, '#5a3a86').ell(x + 1.3, y + 1.2, 1.4, 1.3, '#8a62be').p(x + 1, y, '#d8c0f4')); });
  I.define('raisin_rice', (b) => { bowl(b, '#c8703a', '#f8d880'); b.ell(7, 5, 5, 2.8, '#f8dc8c').ell(6, 4, 3, 1.4, '#fff0b8'); each([[3, 5], [6, 3], [9, 5], [7, 6]], (x, y) => b.r(x, y, 2, 1, '#5a2f4a')); each([[4, 3], [8, 3], [10, 6]], (x, y) => b.r(x, y, 2, 2, '#a8623a').p(x, y, '#d89a68')); b.r(5, 5, 2, 1, '#f08a3a').r(2, 6, 2, 1, '#f08a3a'); steam(b); });
  I.define('willow_perch', (b) => { b.line(0, 12, 13, 1, '#8a3a30').line(0, 13, 13, 2, '#b8584a'); b.ell(6.6, 7, 4.8, 2.6, '#a86a30').ell(6.2, 6.4, 4.2, 1.8, '#d89a4a').r(1, 7, 2, 4, '#a86a30').r(0, 9, 2, 3, '#8a5426'); each([[4, 5], [6, 5], [8, 5]], (x, y) => b.line(x, y, x + 1, y + 3, '#5a3424')); b.p(10, 6, INK).p(5, 8, '#e2382a').p(7, 7, '#e2382a').p(3, 7, '#f6e0a0').p(9, 8, '#f6e0a0'); });
  I.define('gulouzi', (b) => { b.ell(7, 11, 6.6, 2.6, '#8a5426').ell(7, 10, 6.6, 2.4, '#d8a048').ell(7, 8.6, 6.2, 2, '#8a3430').ell(7, 7.6, 6.2, 2, '#e0ac54').ell(7, 6.2, 5.8, 1.8, '#a8483a').ell(7, 5, 5.8, 2.2, '#e8b860').ell(6, 4.4, 3.6, 1.2, '#f8dc98'); each([[4, 5], [7, 4], [9, 5], [6, 6], [10, 4]], (x, y) => b.p(x, y, y % 2 ? '#fff6dc' : '#a86c2e')); b.p(5, 1, '#fff8e8').p(6, 0, '#fff8e8').p(9, 2, '#fff8e8').p(10, 1, '#fff8e8'); });
})(globalThis.G = globalThis.G || {});
