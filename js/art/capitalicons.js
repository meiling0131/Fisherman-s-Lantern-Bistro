// 京城在自家村子里也看得见的：镇上的人、那边来的客人长什么样；料、鱼、菜、小玩意的图标；送的四样家具。
// 这一份跟着头一批下载，要小（压好了 6KB 以内）；城里的画在 art/capital.js、art/capitalland.js，标题出来以后才来。
(function (G) {
  'use strict';

  const PAL = G.PAL, I = G.Icons, { bowl, plate, steam } = I.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', INK = '#3a2c34', IRON = '#c9c4d0', RED = ['#8f342e', '#c8483a', '#f08a6a'], GILT = ['#b87a24', '#eeb440', '#ffe08a'], PAPER = ['#cbb48c', '#f0e2c4', '#fffaf0'];
  const each = (list, fn) => list.forEach((q) => fn(...q));
  const robe = (skin, hair, shirtColor, more) => Object.assign({ skin, hair, style: 'short', shirtColor, pantsColor: shirtColor, cut: 'robe' }, more);
  /** 一串糖葫芦，从 (x, y) 往上斜着插出去。 */
  const haws = (b, x, y, dx, dy, n) => { b.line(x, y, x + dx * (n + 0.6), y + dy * (n + 0.6), WOODL); for (let i = 1; i <= n; i++) b.ell(x + dx * i + 0.5, y + dy * i + 0.5, 1.2, 1.2, '#d8302e').p(x + dx * i, y + dy * i, '#ff9a8a'); };

  // ---------- 人 ----------
  G.TownArt.add('capital', {
    folk: {
      capitalhu: robe(1, 1, '#a83c4a', { hat: 'cap', hatColor: '#5a3a4a', beard: true }),
      capitalqin: robe(2, 1, '#6a7488', { hat: 'cap', hatColor: '#b8443a', beard: true, cut: 'coat' }),
      capitalliu: { skin: 1, hair: 0, style: 'short', shirtColor: '#e8a83c', pantsColor: '#5a6a9a', hat: 'band', hatColor: '#d8453a' },
      capitalcui: robe(1, 4, '#8fa0a8', { beard: true }),
      capitalzhuang: { skin: 3, hair: 1, style: 'short', shirtColor: '#4f86b8', pantsColor: '#4a4a5a', hat: 'band', hatColor: '#f4ecd8' },
      capitalji: robe(0, 4, '#4f7a72', { hat: 'scholar', hatColor: '#3a4a50', beard: true }),
      capitalsun: robe(1, 4, '#4a527a', { hat: 'cap', hatColor: '#363c58' }),
      capitalding: { skin: 2, hair: 4, style: 'short', shirtColor: '#9a8450', pantsColor: '#6a5a44', hat: 'straw', beard: true },
      capitalfang: { skin: 1, hair: 4, style: 'bun', shirtColor: '#8a5a9a', pantsColor: '#5a4478', cut: 'dress' },
      capitalmo: { skin: 2, hair: 1, style: 'short', shirtColor: '#f0e6d4', pantsColor: '#5a4a4a', hat: 'band', hatColor: '#7a6a62', apron: true, apronColor: '#c8683a' },
      capitaljin: robe(1, 1, '#d8483a', { hat: 'cap', hatColor: '#eeb440' }),
    },
    props: {
      capitalqin: (b) => b.line(14, 3, 14, 22, WOOD).r(14, 1, 1, 3, IRON).r(13, 4, 3, 2, '#d8302e'),
      capitalliu: (b) => { b.line(13, 12, 13, 22, WOODD).r(11, 5, 4, 8, '#e2c98a').r(11, 5, 1, 8, '#fff0c0').r(11, 7, 4, 1, WOOD).r(11, 11, 4, 1, WOOD); each([[10, 6], [15, 5], [10, 9], [15, 8], [12, 3], [14, 3]], (x, y) => b.r(x, y, 1, 2, '#d8302e')); },
      capitalcui: (b) => b.ell(12.6, 12.4, 2.4, 1.6, '#b4bcc8').r(13, 9, 2, 3, '#8a94a8').p(15, 10, '#f0a040').p(10, 13, '#8a94a8'),
      capitalji: (b) => b.line(12, 11, 9, 19, WOODL).r(8, 18, 2, 3, INK),
      capitalsun: (b) => b.line(9, 14, 13, 14, WOODD).r(12, 15, 3, 5, '#ffd65a').r(12, 14, 3, 1, RED[0]).r(12, 20, 3, 1, RED[0]).p(13, 17, '#fff8e0'),
      capitalding: (b) => b.line(13, 22, 15, 6, WOOD).line(15, 6, 15, 2, IRON).line(13, 6, 13, 2, IRON).r(13, 5, 3, 1, IRON),
      capitalfang: (b) => b.ell(12.6, 17.4, 2.6, 3, '#ff9a4a').r(11, 17, 3, 1, '#ffd65a').p(12, 14, RED[0]).p(12, 21, RED[1]),
      capitalmo: (b) => b.r(12, 11, 1, 3, IRON).ell(12.8, 17, 2, 3.4, '#a8542a').ell(12.3, 16, 1, 2, '#e89a54'),
      capitaljin: (b) => b.ell(11.6, 16.6, 3.2, 3.2, GILT[0]).ell(11.4, 16.3, 2.4, 2.4, GILT[1]).p(11, 15, '#fff6c8').line(3, 18, 6, 15, WOODD).r(6, 14, 2, 2, RED[1]),
    },
    stranger: (k, n) => ({ cut: k < 3 ? 'robe' : 'dress', hat: k < 3 ? ['cap', 'scholar', '', 'straw', 'band'][n] : '', style: k < 3 ? 'short' : 'bun', hatColor: ['#4a3a5a', '#3a4a50', '#8f342e', '#2f3a5a', '#5a4a34'][n], shirtColor: ['#c8483a', '#4f86a8', '#8a5a9a', '#d8a03c', '#4f8a72'][(k + n) % 5], pantsColor: ['#7a2f3a', '#34567a', '#5a3a6a', '#a8702a', '#345a4a'][(k + n) % 5] }),
  });

  // ---------- 送的四样 ----------
  const YU = ['.x...xxx....', '..x.x..x....', '....xxxxxxx.', 'x...x..x..x.', '.x..xxxxxxx.', '....x..x..x.', '..x.xxxxxxx.', '.x..........', 'x..xxxxxxxxx'], HUO = ['....x....', '....x....', 'x...x...x', '.x..x..x.', '.x..x.x..', '...x.x...', '...x.x...', '.xx...xx.', 'x.......x'];
  const write = (b, rows, x, y) => rows.forEach((r, j) => [...r].forEach((c, i) => c === 'x' && b.p(x + i, y + j, INK)));
  G.DecorArt.add({
    capitalturn: [17, 28, (b, f) => {      // 走马灯：纸上转过去的是城墙、桥、柳树
      b.r(2, 24, 13, 3, WOODD).r(1, 23, 15, 2, WOOD).r(1, 23, 15, 1, WOODL).r(2, 27, 2, 1, WOODD).r(13, 27, 2, 1, WOODD);
      b.r(1, 6, 15, 17, RED[0]).r(3, 7, 11, 15, f ? '#ffd76a' : '#d8c49a').r(5, 9, 7, 10, f ? '#fff2b0' : '#e8d8b4');
      const S = f ? '#b0502a' : '#a88a64', at = (x) => 3 + ((x + (f || 1) * 6) % 24), put = (x, y, w, h, c) => { for (let i = 0; i < w; i++) { const q = at(x + i); if (q < 14) b.r(q, y, 1, h, c); } };
      each([[0, 19, 24, 3], [1, 15, 7, 4], [0, 14, 9, 1], [2, 12, 5, 2], [1, 11, 7, 1], [11, 18, 8, 1], [12, 17, 6, 1], [14, 16, 2, 1], [21, 14, 1, 5], [19, 12, 5, 3], [20, 11, 3, 1]], (x, y, w, h) => put(x, y, w, h, S)); each([[4, 17, 1, 2], [14, 19, 2, 2], [10, 13, 1, 1], [17, 10, 1, 1]], (x, y, w, h) => put(x, y, w, h, f ? '#fffbe0' : '#e8d8b4'));
      b.r(1, 6, 1, 17, RED[1]).r(8, 6, 1, 17, 'rgba(120,40,30,.35)').r(15, 6, 1, 17, '#6a2422').r(0, 4, 17, 2, GILT[1]).r(0, 4, 17, 1, GILT[2]).r(2, 3, 13, 1, GILT[0]).r(5, 1, 7, 2, RED[1]).r(7, 0, 3, 1, GILT[1]).r(0, 6, 1, 2, GILT[0]).r(16, 6, 1, 2, GILT[0]);
    }, (o, t) => (o.put && o.put.off ? 0 : 1 + (Math.floor(t * 2.5) % 4))],
    capitalstraw: [19, 34, (b) => {
      b.r(9, 16, 2, 16, WOOD).r(9, 16, 1, 16, WOODL).line(4, 33, 9, 28, WOODD).line(15, 33, 10, 28, WOODD).r(3, 33, 14, 1, WOODD);
      b.ell(9.5, 6, 4.6, 3, '#e2c98a').r(5, 6, 9, 14, '#e2c98a').ell(9.5, 20, 4.6, 2, '#b8944a').r(5, 6, 2, 13, '#fff0c0').r(12, 6, 2, 13, '#c0a060'); for (let y = 7; y < 20; y += 3) b.r(7, y, 1, 2, '#c0a060').r(10, y + 1, 1, 2, '#c0a060'); b.r(5, 9, 9, 1, RED[1]).r(5, 16, 9, 1, RED[1]);
      haws(b, 6, 8, -1.2, -1.2, 3); haws(b, 13, 8, 1, -1.6, 3); haws(b, 6, 14, -1.6, -1, 3); haws(b, 13, 14, 1.6, -0.9, 2); haws(b, 9, 5, -0.2, -1.6, 2);
    }],
    capitalscroll: [33, 18, (b) => {
      b.r(5, 0, 23, 1, RED[1]).r(1, 2, 31, 14, '#a8542e').r(3, 3, 27, 12, PAPER[1]).r(3, 3, 27, 1, PAPER[2]).r(0, 1, 2, 16, WOODD).r(31, 1, 2, 16, WOODD).r(0, 2, 1, 14, WOODL).r(31, 2, 1, 14, WOODL);
      write(b, YU, 4, 4); write(b, HUO, 17, 4); b.r(26, 4, 2, 2, INK).p(28, 4, '#f0a03c').r(28, 11, 2, 2, '#d8302e');                         // 多出来的那一点
    }],
    capitalspear: [35, 15, (b) => {
      b.line(1, 12, 21, 7, WOOD).line(1, 11, 21, 6, WOODL).r(1, 11, 2, 3, WOODD).line(19, 5, 20, 9, RED[1]).line(20, 5, 21, 9, RED[1]);
      b.line(21, 6, 25, 7, '#8a8494').line(25, 3, 24, 11, '#8a8494').line(25, 3, 33, 1, IRON).line(25, 7, 34, 7, IRON).line(24, 11, 31, 14, IRON).p(31, 2, '#fff').p(32, 6, '#fff').p(32, 8, IRON).p(30, 3, '#8a8494').p(29, 12, '#fff');      // 当中那根也不直
    }],
  });

  // ---------- 小图标 ----------
  I.fish('capitalhead', { W: 4.7, back: '#59606e', side: '#c4c4b4', tail: '#6a707c', peak: 0.74, spots: '#8a8c8c' });
  I.define('town_capital', (b) => {
    b.r(0, 0, 14, 14, '#a8c8d8').r(0, 8, 14, 6, RED[1]).r(0, 8, 14, 1, RED[2]).r(0, 13, 14, 1, RED[0]).ell(7, 11.4, 2, 2.2, INK).r(5, 11, 4, 3, INK);
    b.r(3, 5, 8, 3, RED[0]).r(4, 6, 1, 2, GILT[2]).r(6, 6, 2, 2, GILT[2]).r(9, 6, 1, 2, GILT[2]).r(4, 1, 6, 1, GILT[2]).r(3, 2, 8, 1, GILT[1]).r(2, 3, 10, 1, GILT[1]).r(1, 4, 12, 1, GILT[0]).p(0, 3, GILT[1]).p(13, 3, GILT[1]).p(4, 0, GILT[1]).p(9, 0, GILT[1]);
  });
  I.define('capitalpaste', (b) => b.ell(7, 9.6, 5.6, 4, '#5a86a8').r(1, 6, 12, 4, '#5a86a8').r(1, 7, 2, 4, '#a8cce0').r(4, 9, 6, 1, '#e8f4fa').ell(7, 6, 5.8, 2.2, '#e8f4fa').ell(7, 5.8, 4.8, 1.7, '#6a3420').ell(6.6, 4.4, 3, 1.8, '#8f4c28').p(5, 4, '#e09a5a').p(6, 3, '#e09a5a').line(9, 4, 12, 0, WOODL));
  I.define('capitalsesame', (b) => { b.ell(7, 10, 6.4, 3.4, '#c8a468').ell(7, 9, 5.4, 3, '#f0dcb0').ell(6.4, 7, 3.4, 2.4, '#fff0cc'); each([[4, 8], [7, 6], [9, 9], [6, 10], [11, 10], [3, 10], [8, 8]], (x, y) => b.r(x, y, 2, 1, '#c8a468')); each([[5, 7], [9, 7], [7, 11], [2, 9]], (x, y) => b.p(x, y, INK)); });
  I.define('capitalpot', (b) => {
    b.ell(7, 10, 6.4, 3.8, '#8a5034').r(1, 7, 12, 3, '#8a5034').r(0, 7, 1, 2, '#5a3428').r(13, 7, 1, 2, '#5a3428').r(2, 8, 2, 3, '#c8865a').ell(7, 6.6, 6.2, 2.4, '#5a3428').ell(7, 6.4, 5.2, 1.7, '#fbeed0');
    b.ell(6, 5, 3.4, 2.8, '#6a7282').ell(5.6, 4.4, 2.2, 1.6, '#a4acb4').r(7, 3, 2, 2, '#fff').p(8, 4, INK).p(3, 6, '#e08a8a').r(9, 6, 2, 1, '#fff').r(10, 5, 2, 1, '#fff').p(5, 7, '#5fae5a').p(8, 7, '#e8503a'); steam(b);
  });
  I.define('capitalnoodle', (b) => { bowl(b, '#4f7fb0', '#f2dca0'); b.ell(7, 5.2, 5.2, 2.6, '#f2dca0').line(2, 5, 6, 7, '#cfa860').line(3, 4, 5, 3, '#fff2c8').line(8, 7, 12, 5, '#cfa860').ell(7, 4, 2.8, 1.8, '#5a2c1c').ell(6.4, 3.5, 1.6, 0.9, '#a05a34').line(10, 3, 12, 5, '#6fb552').line(9, 2, 12, 4, '#a4d880').line(2, 4, 4, 3, '#e8607a').r(4, 9, 6, 1, '#cfe4f4'); });
  I.define('capitalburnt', (b) => { plate(b); b.ell(5.6, 7.6, 4.6, 2.8, '#241e2a').ell(5, 6.8, 3.4, 1.4, '#5a4f5e').r(9, 7, 2, 2, '#241e2a').line(11, 7, 13, 4, '#241e2a').line(11, 8, 13, 11, '#241e2a').r(11, 6, 2, 4, '#241e2a').r(2, 6, 2, 2, '#fff').p(3, 7, INK).p(6, 9, '#ff8a3a').p(8, 7, '#ff8a3a').p(5, 7, '#8a7e8e').p(7, 6, '#8a7e8e'); each([[5, 3], [6, 2], [5, 1], [9, 3], [8, 2], [9, 1]], (x, y) => b.p(x, y, '#8f8a96')); });
  I.define('capitalwowo', (b) => { plate(b, '#a8cce0'); each([[4, 8], [10, 8], [7, 5]], (x, y) => b.ell(x, y, 2.9, 2.6, '#d8ccb8').ell(x - 0.3, y - 0.4, 2.4, 2.1, '#fffdf6').r(x - 1, y - 2, 2, 1, '#e8403a').p(x + 1, y + 1, '#e8d8b0')); });
  I.define('capitalduck', (b) => { plate(b); b.ell(6.6, 7, 4.8, 3.4, '#8a3a1a').ell(6.2, 6.4, 4, 2.6, '#cc6a2a').ell(5, 5.2, 2, 1, '#ffb86a').line(10, 5, 12, 2, '#cc6a2a').r(11, 1, 2, 2, '#fff0d8').ell(8.4, 8, 1.8, 1.4, '#a84c1e').r(1, 10, 4, 1, '#fff6e0').r(2, 9, 3, 1, '#f4dcb0').line(9, 11, 12, 9, '#7fc45a').p(12, 9, '#fff'); });
  I.define('capitalparcel', (b) => b.line(9, 1, 11, 4, '#2a2430').line(11, 1, 10, 4, '#2a2430').r(1, 4, 12, 9, '#c89c5a').r(1, 4, 12, 2, '#ecc888').r(1, 12, 12, 1, '#9a7038').ell(9.6, 9.4, 2.2, 1.8, '#8a6030').r(6, 4, 1, 9, RED[1]).r(1, 8, 12, 1, RED[1]).r(4, 2, 2, 2, RED[2]).r(7, 2, 2, 2, RED[2]).p(6, 3, RED[0]));
  I.define('capitalbrush', (b) => { b.line(12, 1, 6, 7, '#d8b46a').line(13, 1, 7, 7, '#a87c3c').line(12, 0, 5, 7, '#f4dca0'); each([[11, 2], [9, 3], [10, 4]], (x, y) => b.p(x, y, '#6a4420')); b.r(5, 7, 2, 2, RED[1]).line(5, 9, 1, 11, INK).line(5, 9, 2, 13, INK).line(6, 9, 4, 13, INK).line(4, 8, 1, 9, INK).ell(4.4, 9.4, 1.6, 1.4, INK); });
  I.define('capitalwhistle', (b) => b.ell(7, 9, 4.8, 4.2, '#a86a28').ell(6.4, 8.2, 3.6, 3, '#dc9c48').ell(5.4, 7, 1.4, 1, '#ffdc96').r(3, 3, 2, 3, '#c88a3a').r(6, 1, 2, 4, '#dc9c48').r(9, 3, 2, 3, '#c88a3a').r(3, 3, 2, 1, INK).r(6, 1, 2, 1, INK).r(9, 3, 2, 1, INK).r(5, 9, 5, 1, INK).p(12, 9, RED[1]).r(12, 10, 1, 3, RED[1]));
})(globalThis.G = globalThis.G || {});
