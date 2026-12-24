// 京城小窗里的小画，摆法在 ui/capital.js。
(function (G) {
  'use strict';

  const Px = G.Px, I = G.Icons, { plate, bowl, steam } = I.kit, P = G.TownArt.of('capital').parts, memo = Px.memo(), { out } = Px;
  const INK = '#2a2430', WOODL = '#d7a468', CREAM = '#fffaf0', BROWN = '#a8602a', LEAFY = '#5fae5a', HOT = '#d8402e', [G0, G1, G2, G3] = P.GILT, each = (list, fn) => list.forEach((q) => fn(...q)), times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); };

  const dots = (b, col, list) => each(list, (x, y) => b.p(x, y, col));
  [
    (b) => { plate(b); each([[4, 9], [10, 9], [7, 6]], (x, y) => b.ball(x, y, 3, 2.6, '#f4dca0').ell(x, y, 1.4, 1.2, '#8a2f30').p(x, y, CREAM)); },
    (b) => b.put(I.get('capitalwowo'), -1, -1),
    (b) => { plate(b); b.ball(5, 7.6, 4, 3, '#e89a34').ball(10, 9.4, 3.4, 2.4, '#e89a34').ell(11.6, 8.6, 1.6, 1.4, '#6a2420'); steam(b); },
    (b) => { plate(b); each([[3, 9], [6, 7], [9, 9], [11, 7], [7, 10]], (x, y) => b.ball(x, y, 2.4, 1.7, '#dc9880')); dots(b, CREAM, [[4, 8], [6, 9], [8, 8], [10, 10], [11, 6]]); b.line(12, 1, 10, 6, WOODL); },
    (b) => { b.ball(7, 7.6, 6.8, 5.6, '#e0a04a'); each([[3, 6], [5, 4], [7, 7], [9, 4], [11, 7], [5, 9], [9, 9], [7, 2]], (x, y) => b.r(x, y, 2, 1, CREAM)); },
    (b) => { plate(b); b.ball(7, 7, 6.4, 4, '#dc9448').line(7, 3, 7, 10, '#6a3a20').line(1, 6, 13, 6, '#6a3a20').r(2, 9, 3, 1, HOT).r(9, 10, 3, 1, HOT); },
    (b) => { bowl(b, '#e8dcc0', '#c8945a'); b.line(3, 6, 8, 5, '#6a3a20').line(8, 5, 5, 8, '#6a3a20').line(5, 8, 11, 7, '#6a3a20'); dots(b, CREAM, [[4, 7], [7, 7], [9, 6]]); steam(b); },
    (b) => { bowl(b, '#6a9cc0', CREAM); b.ball(7, 6.4, 3, 1.4, BROWN); dots(b, LEAFY, [[5, 5], [9, 7], [8, 5]]); dots(b, HOT, [[6, 7], [10, 6], [4, 7]]); steam(b); },
    (b) => { bowl(b, '#f2e6cc', '#f4d490'); each([[4, 6], [10, 6], [7, 7.4]], (x, y) => b.ell(x, y, 2.6, 1.7, CREAM).ell(x, y, 1.1, 0.8, '#f0a898')); dots(b, LEAFY, [[7, 5], [12, 7], [2, 7]]); steam(b); },
    (b) => { b.line(0, 13, 13, 0, WOODL); times(4, (i) => b.ball(3.5 + i * 2.7, 10.5 - i * 2.7, 2.4, 2.4, HOT)); },
    (b) => { b.ell(7, 11, 7, 3, '#e8d4a0').r(0, 9, 14, 2, '#c8a468'); each([[3, 9], [7, 10], [11, 9], [5, 7], [9, 7], [7, 5]], (x, y) => b.ball(x, y, 2.3, 1.9, '#8a4a2a')); },
    (b) => { b.ball(7, 8.6, 6.8, 3.8, '#8a5a48').ell(7, 7.4, 4.8, 2, '#f08a24').ell(6.4, 7, 3.4, 1.2, G2); steam(b); },
  ].forEach((fn, i) => I.define('capitalbite' + i, (b) => fn(P.grow(b))));

  // 墙上刻的
  const CUT = '#c4c8d4', DEEP = '#565866', rects = (b, list, x = 0) => each(list, (a, c, w, h) => b.r(x + a, c, w, h, CUT));
  const hole = (b, ...q) => { b.g.globalCompositeOperation = 'destination-out'; b.ell(...q, INK); b.g.globalCompositeOperation = 'source-over'; return b; };      // 抠空
  const fish = (b, col) => b.ell(9, 7, 6, 3.6, col).line(15, 7, 19, 3, col).line(15, 7, 19, 11, col).line(19, 3, 19, 11, col).p(5, 6, CUT);
  const PICS = {
    tally: (b) => [5, 5, 3].forEach((n, i) => rects(b, [[0, 4, 5, 1], [2, 4, 1, 5], [2, 6, 3, 1], [0, 6, 1, 3], [0, 8, 5, 1]].slice(0, n), 1 + i * 7)),
    cake: (b) => { hole(b.ell(9, 7, 6, 5, CUT), 9, 7, 5, 4).clear(10, 0, 12, 16); rects(b, [[10, 3, 1, 2], [9, 5, 1, 2], [10, 7, 1, 2], [9, 9, 1, 2], [6, 5, 1, 1], [7, 8, 1, 1]]); },
    turtle: (b) => rects(hole(b.ell(8, 9, 6, 4, CUT), 8, 9, 5, 3).ell(16, 8, 2, 1.8, CUT).p(17, 8, DEEP), [[5, 9, 7, 1], [8, 6, 1, 7], [13, 5, 7, 1], [15, 4, 3, 1], [4, 13, 2, 1], [11, 13, 2, 1]]),
    ditto: (b) => { b.r(1, 1, 13, 1, CUT); times(3, (i) => b.r(4 + i, 5 + i * 4, 3, 1, CUT).r(10 + i, 5 + i * 4, 3, 1, CUT)); },
    home: (b) => ['.....x.....', 'xxxxxxxxxxx', 'x.........x', '.xxxxxxxxx.', '....xx.....', '..xx..x..x.', 'xx..xxx.x..', '...x..xx...', '.xx..x.x...', 'x...x..x...', '..xx...x...', '.....xx....'].forEach((r, j) => [...r].forEach((q, i) => q === 'x' && b.p(5 + i, 2 + j, CUT))),
    coal: (b) => hole(b.ell(9, 8, 4, 5, CUT), 9, 9, 2.6, 3.4).ell(9, 10, 1.4, 2, CUT).p(7, 2, CUT).p(11, 1, CUT).r(3, 13, 13, 1, CUT),
    moons: (b) => hole(hole(b.ell(3.5, 7.5, 3.4, 3.4, CUT).ell(11.5, 7.5, 3.4, 3.4, CUT), 5.5, 6.5, 3, 3), 14.5, 7.5, 1.6, 3).ell(19.5, 7.5, 3.4, 3.4, CUT),
    brush: (b) => b.put(I.get('capitalbrush'), 3, 0), whistle: (b) => b.put(I.get('capitalwhistle'), 3, 0),
    poem: (b) => times(14, (i) => b.r(16 - (i >> 2) * 4, 1 + (i % 4) * 3, 2, 2, CUT)),
    fish: (b) => fish(b, '#17121a'),
    white: (b) => { b.g.globalAlpha = 0.45; b.r(0, 2, 20, 12, CREAM); b.g.globalAlpha = 1; each([[5, 10], [8, 13], [11, 7]], (y, w) => b.r(3, y, w, 1, DEEP)); },
    mine0: (b) => rects(hole(fish(b, CUT), 9, 7, 5, 2.6), [[5, 6, 1, 1], [9, 5, 1, 4], [12, 5, 1, 4]]),
    mine1: (b) => hole(b.ell(7, 9, 5, 4, CUT), 7, 8, 4, 2.6).line(11, 7, 19, 1, CUT).line(11, 8, 19, 2, CUT).r(5, 8, 4, 1, CUT),
    mine2: (b) => rects(b.ell(5, 4, 1.8, 1.8, CUT).ell(15, 3, 1.8, 1.8, CUT), [[1, 10, 9, 1], [2, 11, 1, 4], [8, 11, 1, 4], [4, 6, 3, 4], [14, 5, 3, 6], [14, 11, 1, 4], [16, 11, 1, 4], [10, 7, 4, 1]]),
    lamp: (b) => rects(b.ell(9, 7.6, 1.6, 2.6, CUT), [[8, 0, 2, 3], [6, 3, 6, 1], [5, 4, 1, 7], [12, 4, 1, 7], [6, 11, 6, 1], [8, 12, 2, 3]]),
  };
  P.mark = (pic, warm) => memo('mark' + [pic, warm], () => { const b = Px.brush(24, 16); PICS[pic](b); if (warm) { b.g.globalCompositeOperation = 'source-atop'; b.r(0, 0, 24, 16, 'rgba(255,214,130,.55)'); } return b.c; });

  P.lantern = (kind, on) => memo('lantern' + [kind, on], () => { const b = Px.brush(18, 17); P.shade(b, 8, 4, kind, on); return out(b.clear(8, 1, 1, kind ? 3 : 2)); });
  P.platter = () => memo('platter', () => {
    const b = P.brush(62, 38), D = '#e8803a'; b.ell(31, 29, 30, 8, G0).ell(31, 28, 29, 7, G2).ell(31, 27.6, 26, 5.6, CREAM);
    each([[14, 25, 7, HOT], [48, 25, 7, LEAFY], [31, 23, 13, '#e0a04a'], [22, 19, 7, '#e87a4a'], [41, 19, 7, '#f0c84a'], [31, 15, 7, HOT]], (x, y, r, c) => b.ball(x, y, r, r * 0.6, c));
    times(34, (i) => { const x = 8 + i * 1.3, y = 14 + Math.sin(i * 0.42) * 5 - i * 0.12; b.ell(x, y, 2.4, 2.2, D).p(x, y - 2, G3).p(x, y, G2); });      // 龙身子
    b.ell(53, 8, 4.6, 3.6, D).ell(57, 9, 2.4, 1.8, G2).p(54, 6, CREAM).p(55, 6, INK); each([[51, 5, 47, 0], [53, 5, 51, 0], [58, 10, 61, 13], [58, 8, 61, 6]], (...q) => b.line(...q, G3)); return out(b);
  });
  P.cover = () => memo('cover', () => out(P.brush(20, 14).ball(10, 12, 9, 10, '#c4c8d4').r(9, 0, 3, 2, G2).clear(0, 12, 20, 2).r(0, 11, 20, 2, G1).r(0, 11, 20, 1, G3)));
  P.plaque = () => memo('plaque', () => { const b = Px.brush(27, 15); b.r(1, 0, 25, 15, G2); P.board(b, 3, 2, '金榜', INK, G3); for (const x of [0, 24]) b.r(x, 1, 3, 3, HOT).r(x && 26, 4, 1, 8, HOT); return out(b); });

  /** 煎着的鱼：v 是火候的二十倍。 */
  P.fried = (v) => memo('fried' + v, () => {
    const c = Px.scale(I.get('carp'), 3), g = c.getContext('2d'), { RAW, GOLD, FULL } = G.Capital.CHAR, k = v / 20, wash = (col, a) => { g.globalAlpha = G.clamp(a, 0, 1); g.fillStyle = col; g.fillRect(0, 0, 48, 48); };
    g.globalCompositeOperation = 'source-atop'; wash('#e89a34', k / RAW * 0.55); wash('#b8601a', (k - RAW) / (GOLD - RAW) * 0.6); wash('#17121a', (k - GOLD * 0.86) / 0.16 * 0.8); wash('#0c080e', (k - GOLD) / (FULL - GOLD) * 1.4 - 0.5);
    g.globalAlpha = 1; if (k > RAW) times(20, (i) => { g.fillStyle = k < GOLD ? '#ffe08a' : i % 3 ? '#4a4252' : '#ff8a3a'; g.fillRect(6 + G.hash2(i, 3) * 36, 14 + G.hash2(3, i) * 18, k < GOLD ? 3 : 2, 1); });
    return c;
  });
})(globalThis.G = globalThis.G || {});
