// 渔船那边头一批就要用的画：面板和支线上的小图标、船工带回家的五样摆设。船、栈桥、剧情里的画都在 art/crew.js 那几份里，晚一步到。
(function (G) {
  'use strict';

  const PAL = G.PAL, WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', GOLD = '#f2c84a', BONE = ['#fffaf0', '#ece2ca', '#c8b894'];
  const each = (list, fn) => list.forEach((q) => fn(...q));

  G.Icons.defineMap('trawler', [
    '.....m........', '.rrrrm........', '.rRRRmrr..m...', '.rRwRmRRrmm...', '.rwwwmRRrrmr..', '.rRwRmRRrRmRr.', '.rRRRmRRrRmRr.', '..rrrmrrrrmr..', '.....m....m...',
    'y....m....m..y', 'bybybybybybybb', '.bBBBBBBBBBBb.', '..bBBwBBBBBb..', '...bbbbbbbb...'], { r: '#c8503a', R: '#e8784a', w: '#fff3dc', m: WOODD, y: GOLD, b: '#2f5f98', B: '#4f8ac4' });

  G.Icons.defineMap('crew_box', [      // 食盒：两层，红漆描金，一根弯提梁
    '....kkkkkk....', '...k......k...', '...k......k...', '...k......k...', '.yyyyyyyyyyyy.', '.rRRRRRRRRRRd.', '.rRRRRyyRRRRd.', '.rRRRRRRRRRRd.',
    '.yyyyyyyyyyyy.', '.rRRRRRRRRRRd.', '.rRRRRyyRRRRd.', '.rRRRRRRRRRRd.', '.dddddddddddd.', '..kk......kk..'], { k: WOODD, y: GOLD, r: '#f08a6a', R: '#d8503e', d: '#a8352c' });

  // 木牌上那三个字，七格宽、八行，一行一个二进制数
  const ZAO = [62, 34, 62, 34, 62, 8, 127, 8], QU = [8, 62, 8, 127, 16, 34, 95, 1], HUI = [127, 65, 93, 85, 93, 65, 127, 0];
  G.DecorArt.add({
    early_back: [19, 23, (b) => {      // 旧船舱门里头拆下来的：麻绳吊着，字磨浅了
      b.line(9, 0, 3, 3, '#c8a468').line(9, 0, 15, 3, '#c8a468').r(0, 3, 19, 20, WOODD).r(1, 3, 17, 19, '#a87848').r(1, 3, 17, 1, WOODL).r(1, 3, 1, 19, '#c8965c').r(1, 13, 17, 1, '#94683c').r(12, 21, 5, 1, '#94683c');
      each([[0, 3], [18, 3], [0, 22], [17, 22], [18, 22], [18, 21]], (x, y) => b.g.clearRect(x, y, 1, 1));
      [ZAO, QU, ZAO, HUI].forEach((rows, i) => rows.forEach((row, y) => { for (let x = 0; x < 7; x++) if ((row >> (6 - x)) & 1) b.p(2 + (i % 2) * 8 + x, 5 + (i >> 1) * 9 + y, (x * 3 + y * 5 + i * 2) % 9 ? '#43261f' : '#7a5236'); }));
    }],
    floatlamp: [17, 24, (b, f) => {      // 渔网兜着的玻璃浮球，搁在一圈缆绳上
      const [d, m, l, k] = f ? ['#2f6a5a', '#4a9a82', '#8ac8b0', '#3f7f6c'] : ['#3fae7a', '#8ae8a8', '#fff6b8', '#5fcf8c'];
      b.ell(8.5, 21, 8, 2.6, '#8a6a3c').ell(8.5, 20, 7.6, 2.4, '#d8bc82').ell(8.5, 19.6, 5, 1.6, '#8a6a3c');
      b.ell(8.5, 11, 7.6, 8.4, d).ell(8.2, 10.6, 6.4, 7.2, k).ell(8, 10.4, 4.8, 5.6, m).ell(8, 11, 2.4, 3, l);
      if (!f) b.r(8, 9, 1, 4, '#ffb03a').r(7, 11, 3, 2, '#ffb03a').p(8, 11, '#fff');
      each([[2, 6, 8, 18], [8, 3, 14, 15], [5, 4, 13, 17], [14, 6, 8, 18], [9, 3, 2, 15], [12, 4, 4, 17]], (x, y, u, v) => b.line(x, y, u, v, 'rgba(236,220,178,.72)'));
      b.r(5, 5, 2, 3, '#f4fff8').p(5, 8, '#dff6e8').r(7, 0, 3, 3, '#d8bc82').r(7, 2, 3, 1, '#8a6a3c');
    }, (o) => (o.put && o.put.off ? 1 : 0)],
    helm: [23, 23, (b, f) => {      // 八根辐条；转起来那一张错开半格，里头只画四根，免得糊成一团
      const at = (a, r) => [11.5 + Math.cos(a) * r, 11.5 + Math.sin(a) * r];
      for (let i = 0; i < 8; i++) { const a = (i + f / 2) * Math.PI / 4; if (!f || i % 2) b.line(...at(a, 3), ...at(a, 8), WOODD); b.line(...at(a, 8.6), ...at(a, 10.8), i ? WOODL : '#d8453a'); }
      for (let i = 0; i < 72; i++) { const [x, y] = at(i * Math.PI / 36, 7); b.r(x - 0.5, y - 0.5, 2, 2, y < 9 ? WOODL : y > 14 ? WOODD : WOOD); }
      b.ell(11.5, 11.5, 3.2, 3.2, WOODD).ell(11.2, 11.2, 2.4, 2.4, GOLD).p(11, 11, '#8a5a1e').p(10, 10, '#fff3c0');
    }, (o, t) => (o.t < 2.4 ? 1 + Math.floor(t * 9) % 2 : 0)],
    seabell: [17, 31, (b, f) => {      // 两根柱子一道梁，当中吊一口铜钟
      const d = [0, 1, -1][f];
      b.r(1, 4, 2, 24, WOOD).r(1, 4, 1, 24, WOODL).r(14, 4, 2, 24, WOODD).r(0, 28, 17, 3, WOODD).r(0, 28, 17, 1, WOOD).r(0, 2, 17, 3, WOOD).r(0, 2, 17, 1, WOODL).r(0, 1, 2, 1, '#d8453a').r(15, 1, 2, 1, '#d8453a');
      b.r(8, 5, 1, 3, '#6a5426').ell(8.5 + d * 0.5, 11, 3.6, 3.6, '#c8942e').r(5 + d, 11, 7, 6, '#c8942e').r(4 + d, 16, 9, 2, '#e8bc4e').r(4 + d, 18, 9, 1, '#7a5a1c').r(6 + d, 9, 1, 7, '#fff0a8').r(10 + d, 10, 2, 7, '#9a6e20').r(5 + d, 13, 7, 1, '#9a6e20');
      b.r(8 + d * 2, 19, 1, 2, '#5a4420').r(8 + d * 2, 21, 1, 4, '#c8503a').p(7 + d * 3, 24, '#c8503a');
    }, (o, t) => (o.t < 1.8 ? 1 + (Math.floor(t * 6) % 2) : 0)],
    whalestool: [19, 20, (b) => {      // 一节鲸鱼脊骨：平平一个面，两翼垂下来当腿
      b.r(8, 11, 4, 7, '#a8946e').r(8, 11, 1, 7, BONE[2]);
      for (let i = 0; i < 9; i++) { b.r(3 - i * 0.3, 9 + i, 4, 1, BONE[1]).p(3 - i * 0.3, 9 + i, BONE[0]).p(6 - i * 0.3, 9 + i, BONE[2]); b.r(12.4 + i * 0.3, 9 + i, 4, 1, BONE[1]).p(15.6 + i * 0.3, 9 + i, BONE[2]); }
      b.ell(2.6, 18, 2.6, 1.8, BONE[1]).p(1, 17, BONE[0]).ell(16.4, 18, 2.6, 1.8, BONE[2]).p(16, 17, BONE[1]);
      b.r(3, 6, 13, 5, BONE[1]).ell(9.5, 10.6, 6, 2, BONE[2]).ell(9.5, 9.6, 6, 2, BONE[1]).r(3, 6, 1, 4, BONE[0]).r(14, 6, 2, 4, BONE[2]);
      b.ell(9.5, 5, 7.6, 3.4, BONE[2]).ell(9.5, 4.2, 7.4, 3.2, BONE[0]).ell(9.5, 4.6, 4.2, 1.6, BONE[1]).p(8, 4, BONE[2]).p(11, 5, BONE[2]).p(6, 9, '#a8946e').p(12, 10, '#a8946e');
    }],
  });
})(globalThis.G = globalThis.G || {});
