// 节气菜的料和菜、签上的图、新锦囊的图。用 G.Icons.define 添，名字别和 icons.js 里的重。
// 一张 14 × 14，外头自动描边。先要一眼认得出是什么，再讲究明暗：亮的在左上，暗的压右下。
(function (G) {
  'use strict';

  const I = G.Icons, C = G.Color, PAL = G.PAL, K = PAL.line;
  const LEAF = '#6fbf55', DEEP = '#3f8a3c', RED = '#e2382a', OSM = '#ffc83a', HOT = '#fff8e8';      // 葱花、菜叶、辣椒、桂花、热气
  /** 一批字符画：名字 -> [行…]，颜色共用一张表，各自还能再添几样。 */
  const maps = (pre, list) => { for (const id of Object.keys(list)) I.defineMap(pre + id, list[id][0], list[id][1]); };
  const draws = (pre, list) => { for (const id of Object.keys(list)) I.define(pre + id, list[id]); };

  // ---------- 料 ----------
  maps('', {
    persimmon: [[
      '......ss......',
      '..gg..sg..gg..',
      '.gGGgggggGGg..',
      '..ggGGGGGGgg..',
      '..ooggGGggoo..',
      '.oOOOoggoOOoo.',
      'oOLLOOOOOOOOoo',
      'oOLOOOOOOOOOod',
      'oOOOOOOOOOOOod',
      'oOOOOOOOOOOood',
      '.oOOOOOOOOood.',
      '..ooOOOOoood..',
      '...ddddddd....',
    ], { O: '#ff8f2e', o: '#ee6f1e', L: '#ffd08a', d: '#c04a18', g: '#4f8a3a', G: '#8cc65a', s: '#7a5a32' }],
    radish: [[
      '.........g..g.',
      '......g.gGggG.',
      '.......gGgGg..',
      '.....g.gGGg.g.',
      '......gwGgGGg.',
      '.....wWWwgg...',
      '....wWWWWw....',
      '...wWWWWws....',
      '..wWWWWws.....',
      '.wWWWWws......',
      '.wWWwss.......',
      '.wWws.........',
      'wws...........',
      's.............',
    ], { W: '#ffffff', w: '#efe6d2', s: '#c4b298', g: DEEP, G: '#86c95c' }],
    lamb: [[
      '............bb',
      '...........bBB',
      '....ffffff.bBb',
      '..fffrrrrffbb.',
      '.ffrrRRRrrfb..',
      '.frrRRRRRrrf..',
      'ffrRRwRRRRrff.',
      'frrRRRwwRRrrf.',
      'frrRRRRRRwrrf.',
      'ffrrRRwRRRrrf.',
      '.frrrRRRRrrff.',
      '.ffrrrrrrrff..',
      '..fffrrrfff...',
      '....fffff.....',
    ], { f: '#ffe8d2', r: '#c23a3a', R: '#e2645c', w: '#ffd0c0', b: '#dcc8a0', B: '#fffaf0' }],
    bean: [[
      '..........ggg.',
      '........ggGGg.',
      '......ggGLbbg.',
      '.....gGLbBbbg.',
      '....gGLgbbbgg.',
      '...gGLbbgLgg..',
      '..gGLbBbbgg...',
      '..gGLgbbbg....',
      '.gGLbbgLg.....',
      '.gGbBbbg..rr..',
      '.gGgbbbg.rRrr.',
      '.ggLgLg.rrrrrd',
      '..gggg.rRrdrrd',
      '.......rrrrdd.',
    ], { b: '#bfe67a', B: '#fbffd8', g: '#35772f', G: '#5fae4a', L: '#4a9440', R: '#ff9a8a', r: '#c23a38', d: '#7a2024' }],
    pear: [[
      '.......s......',
      '......s.gg....',
      '......sgGGg...',
      '.....yyygg....',
      '....yYYyy.....',
      '....yYYyyo....',
      '....yYyyyo....',
      '...yYYyyyyo...',
      '..yYYyyyyyyo..',
      '..yYYyyoyyyo..',
      '..yYyyyyyyoo..',
      '..yyyoyyyyoo..',
      '...yyyyyyoo...',
      '....ooooo.....',
    ], { y: '#f0cc48', Y: '#fff0a4', o: '#c8922a', s: '#7a4c2c', g: '#4f9a4a', G: '#8fd46a' }],
    cress: [[                                                // 顶上开着小白花
      '....w.....ww..',
      '...wyw...wyw..',
      '....g..w..g...',
      '....g.wyw.g...',
      '.....g.g.g....',
      '.gg..g.g.g..gg',
      'gGGg.gggg..gGg',
      '.gGGg.gg.gGGg.',
      'gg.gGGggGGg.gg',
      'gGGgGGGGGGgGGg',
      '.ggGGgggGGGgg.',
      '...gg.rr.gg...',
      '......rr......',
      '......r.......',
    ], { g: '#3f8a3c', G: '#94d060', w: '#ffffff', y: '#ffd65a', r: '#f0e2c0' }],
    toon: [[
      '...r...r...r..',
      '..rRr.rRr.rRr.',
      '.rR.rrR.rrR.rr',
      '..rrR.rRr.rRr.',
      '.r.rRrRrRrRr.r',
      '.rr.rRrRrRr.rr',
      '..rr.grRrg.rr.',
      '...rrggrggrr..',
      '.....ggGgg....',
      '.....yyyyy....',
      '.....gGgGg....',
      '.....gGgGg....',
      '.....gGgGg....',
      '......g.g.....',
    ], { r: '#8a2f42', R: '#d0645a', g: '#5f9a45', G: '#a4d47a', y: '#f0d47a' }],
    melon: [[
      '......rr......',
      '.....rRrr.....',
      '.....rrkr.....',
      '....rRrrrr....',
      '....rkrrRr....',
      '...rRrrrkrr...',
      '...rrrkrrrr...',
      '..rRrrrrrrrr..',
      '..rkrrrkrrkr..',
      '.rRrrrrrrrrrr.',
      '.wwrrrrrrrrww.',
      '.gGwwwwwwwwGg.',
      '..ggGGGGGGgg..',
      '....gggggg....',
    ], { r: '#e8403e', R: '#ff9a8a', k: K, w: '#f4f0c8', g: '#2f7a3c', G: '#6fbf55' }],
    duck: [[
      '.........www..',
      '........wWWWw.',
      '........WWkWoo',
      '........wWWoOo',
      '.........wWw..',
      '.........WWw..',
      'w.......wWWw..',
      'Www..wwwWWWs..',
      '.WWWWWWWWWWs..',
      '.wWWssssWWWs..',
      '..wWWwwssWss..',
      '...wwWWWwss...',
      '....oo.oo.....',
      '...ooo.ooo....',
    ], { W: '#ffffff', w: '#ece4d4', s: '#c4b6a0', o: '#f0922a', O: '#c8661a', k: K }],
    wine: [[
      '......nn......',
      '......nn......',
      '.....yYy......',
      '....yYYyo.....',
      '....yYyyo.....',
      '....yyyoo.....',
      '...rrrrrrr....',
      '....yYyyorr...',
      '..yYYyyyyo.r..',
      '.yYYyyyyyyo.r.',
      '.yYyyyyyyyo...',
      '.yyyyyyyyoo...',
      '..yyyyyyoo....',
      '...oooooo.....',
    ], { n: '#7a4c2c', y: '#e8a848', Y: '#ffdf9c', o: '#b8702a', r: '#d8382c' }],
    taro: [[                                                 // 切开一面，看得见紫点
      '.......pp.....',
      '......pPPp....',
      '....bbbbbb....',
      '...bBBBbbbb...',
      '..bBddddddbb..',
      '..bBBbbbbbbb..',
      '.bdddwwwwwwdb.',
      '.bBwwWWWWWWww.',
      '.bdwWWvWWvWWww',
      '.bBwWvWWWWvWWw',
      '.bbwWWWvWWWWWw',
      '..bwWvWWWvWWw.',
      '...wwWWWWWWw..',
      '.....wwwwww...',
    ], { b: '#9a6a48', B: '#c8986a', d: '#6a4430', p: '#e88aa0', P: '#ffb8c4', w: '#c8a4cc', W: '#fdf6fc', v: '#a06aa8' }],
  });
  /** 圆滚滚的一只，带一圈深边，挤在一起也分得清。 */
  function ball(b, x, y, r, edge, body, light) { b.ell(x, y, r, r * 0.94, edge).ell(x, y, r - 0.8, r * 0.94 - 0.8, body).ell(x - 0.7, y - 0.9, r * 0.38, r * 0.3, light); }
  draws('', {
    tofu: (b) => {
      for (let i = 0; i < 4; i++) b.r(4 - i, 2 + i, 10, 1, '#ffffff').r(10 + i, 6 - i, 1, 7, '#d8c49c');
      b.r(0, 6, 10, 7, '#f6ecd6').r(0, 12, 10, 1, '#e4d3b0');
      b.line(8, 2, 5, 5, '#e2d2ae').r(4, 6, 1, 7, '#e2d2ae').p(2, 8, '#e2d2ae').p(7, 9, '#e2d2ae').p(8, 7, '#e2d2ae');
      b.p(4, 3, LEAF).p(9, 3, LEAF).p(8, 4, DEEP);
    },
    mushroom: (b) => {
      b.r(5, 8, 4, 5, '#f8ecd0').r(8, 8, 1, 5, '#d4be94').r(5, 12, 4, 1, '#d4be94');
      b.ell(7, 5.4, 6.8, 4.6, '#7a4a2e').ell(6.6, 4.8, 5.6, 3.6, '#a86e44').r(1, 8, 12, 1, '#5a3422');
      for (const [x, y] of [[6, 2], [6, 3], [5, 4], [4, 5], [7, 4], [8, 5], [9, 6], [3, 6], [6, 6], [9, 3], [10, 4]]) b.p(x, y, '#f8dfb4');
    },
    egg: (b) => {
      b.ell(9.4, 7.6, 4.4, 5.2, '#c8935e').ell(9, 7.2, 3.6, 4.4, '#f0c494').ell(8, 5.2, 1.2, 1.5, '#fff0dc');
      b.ell(4.6, 9.2, 4.2, 4.8, '#cdb892').ell(4.3, 8.8, 3.5, 4, '#fff4e0').ell(3.4, 7.2, 1.2, 1.4, '#ffffff');
    },
    plum: (b) => {
      b.line(7, 1, 4, 6, '#7a5236').line(7, 1, 10, 5, '#7a5236').ell(10.6, 1.8, 3.2, 1.7, '#4f9a4a').r(9, 1, 3, 1, '#a0dc78');
      ball(b, 4, 9.4, 4, '#7f942a', '#b8d04c', '#f2fab0'); ball(b, 10, 8.8, 3.9, '#7f942a', '#c4d85a', '#f2fab0');
      b.p(6, 11, '#e8a85a').p(5, 12, '#e8a85a').p(12, 10, '#e8a85a').p(11, 11, '#e8a85a');
    },
  });

  // ---------- 菜 ----------
  function plate(b, col) { b.ell(7, 9.5, 7, 4, col || '#fff8e8').ell(7, 9, 5.4, 2.8, '#efe4cc').r(2, 12, 10, 1, '#d6c8ac'); }
  function bowl(b, col, soup) {
    b.ell(7, 9.5, 6.6, 4.2, col).r(1, 6, 12, 3, col).ell(7, 6.5, 6, 2.4, C.lit(col, 0.35)).ell(7, 6.6, 5, 1.7, soup);
    b.r(4, 13, 6, 1, C.dim(col, 0.3));
  }
  /** 两只耳朵的砂锅。 */
  function pot(b, col, soup) {
    b.r(1, 6, 12, 6, col).ell(7, 12, 6, 1.6, col).r(1, 11, 12, 1, C.dim(col, 0.25)).ell(7, 6, 6.6, 2.5, C.lit(col, 0.35)).ell(7, 6.2, 5.4, 1.8, soup);
    b.r(0, 7, 1, 2, col).r(13, 7, 1, 2, col);
  }
  function steam(b) { b.p(5, 1, HOT).p(6, 0, HOT).p(9, 2, HOT).p(10, 1, HOT); }
  function fishOn(b, body, dark, y) {
    b.ell(7.5, y, 4.6, 2.3, body).line(1, y - 2, 3, y, body).line(1, y + 2, 3, y, body).r(1, y - 1, 2, 2, body).p(10, y - 1, K);
    if (dark) b.line(5, y - 1, 6, y + 1, dark).line(7, y - 1, 8, y + 1, dark);
  }
  const dots = (b, col, list) => { for (const [x, y] of list) b.p(x, y, col); return b; };

  draws('', {
    persimmon_cake: (b) => {                                 // 三只煎得两面黄的圆饼，沾着霜糖
      plate(b);
      for (const [x, y] of [[4, 9], [10, 9], [7, 5]]) b.ell(x, y + 1, 3.3, 2, '#b8521a').ell(x, y, 3.3, 1.9, '#f08a2e').ell(x - 0.3, y - 0.4, 2.3, 1.1, '#ffb860').p(x - 1, y - 1, '#fffaf0').p(x + 1, y, '#fffaf0').p(x - 2, y, '#fffaf0');
      b.r(6, 3, 3, 1, '#4f8a3a').p(7, 2, '#7a5a32');
    },
    radish_crucian: (b) => {                                 // 奶白的汤，鱼头鱼尾都冒出来
      bowl(b, '#8a5a48', '#f4ecce');
      b.ell(7.6, 5.4, 4.2, 1.9, '#7f8c62').ell(7.6, 6, 3.8, 1.2, '#c4cca4').line(1, 2, 3, 5, '#7f8c62').line(2, 2, 4, 5, '#7f8c62').r(1, 3, 1, 3, '#7f8c62').p(10, 5, K).p(6, 4, '#a9b888').p(8, 4, '#a9b888');
      b.ell(4, 7.4, 1.6, 1, '#ffffff').ell(8, 7.8, 1.6, 0.9, '#ffffff').p(4, 7, '#c8e8a8').p(8, 7, '#c8e8a8').p(6, 7, DEEP).p(11, 7, LEAF); b.p(6, 1, HOT).p(7, 0, HOT).p(10, 2, HOT).p(11, 1, HOT);
    },
    tofu_pot: (b) => {
      pot(b, '#5a4a44', '#d8a85a');
      b.ell(3, 4.8, 2.2, 1.8, '#5fae4a').p(2, 4, '#c8f0a0').p(3, 4, '#c8f0a0').p(3, 5, '#f0f8d0').ell(11, 5, 2.2, 1.7, LEAF).p(11, 4, '#c8f0a0').p(12, 5, '#f0f8d0');
      for (const [x, y] of [[5, 3], [3, 6], [8, 5]]) b.r(x, y, 4, 3, '#cdb98c').r(x, y, 4, 2, '#fffaf0').r(x, y, 3, 1, '#ffffff');
      b.p(7, 7, RED).p(8, 1, HOT).p(9, 0, HOT).p(4, 1, HOT).p(5, 0, HOT);
    },
    mushroom_rice: (b) => {
      bowl(b, '#4a5a8a', '#fffaf0'); b.ell(7, 5, 4.8, 2.6, '#fffaf0');
      for (const [x, y] of [[4, 4.6], [10, 5]]) b.ell(x, y, 2.1, 1.7, '#7a4a2e').ell(x - 0.3, y - 0.5, 1.3, 0.9, '#b8804e').p(x, y, '#f8dfb4');
      b.r(6, 2, 3, 2, '#fff4ea').r(6, 4, 3, 1, '#f4ae98').r(5, 6, 3, 1, '#fff4ea').r(5, 7, 3, 1, '#f4ae98').p(8, 5, LEAF).p(2, 6, LEAF).p(7, 5, LEAF);
    },
    lamb_soup: (b) => {                                      // 冬至那一大碗：红碗金边，一根羊骨支在外头，热气直冒
      b.ell(7, 9.4, 7, 4.4, '#c8352a').r(0, 6, 14, 3, '#c8352a').ell(7, 6.4, 6.9, 2.6, '#ffd65a').ell(7, 6.6, 5.8, 1.9, '#fff0d0').r(1, 10, 12, 1, '#ffd65a').r(4, 13, 6, 1, '#8a2018');
      b.line(9, 5, 11, 1, '#e8d8b4').line(10, 5, 12, 1, '#fffaf0').r(11, 0, 1, 2, '#fffaf0').r(13, 0, 1, 2, '#fffaf0').p(12, 1, '#fffaf0');
      b.ell(8.6, 5.8, 2.4, 1.7, '#a8482e').ell(8.2, 5.2, 1.4, 0.8, '#d8886a').ell(4, 6.4, 1.8, 1.1, '#a8482e').p(4, 6, '#f0b8a0').p(3, 6, '#d8886a');
      b.r(5, 7, 2, 1, '#ffffff').r(10, 7, 2, 1, '#ffffff').p(6, 5, '#5fae4a').p(2, 7, '#5fae4a').p(7, 8, '#5fae4a').p(9, 8, RED).p(5, 5, RED);
      dots(b, HOT, [[2, 3], [3, 2], [2, 1], [5, 3], [6, 2], [5, 1], [6, 0], [8, 2], [9, 1]]);
    },
    laba_congee: (b) => {
      bowl(b, '#6a3a2e', '#b05a5e');
      dots(b, '#f8ecd0', [[4, 6], [8, 7], [10, 6]]); dots(b, '#ffd65a', [[6, 5], [9, 5], [5, 8]]); dots(b, '#5a2030', [[3, 7], [7, 6], [11, 7]]); dots(b, '#a8dc7a', [[7, 8], [5, 7]]);
      b.r(5, 5, 1, 2, '#e8303a').r(9, 6, 1, 2, '#e8303a').r(2, 10, 10, 1, '#e8b23a'); steam(b);
    },
    babao_rice: (b) => {                                     // 扣出来的一座小山，嵌着红枣、青梅、莲子
      plate(b, '#cfe0ec'); b.ell(7, 9.6, 6, 2.6, '#c8742e').ell(7, 7, 5.2, 4.6, '#d8a464').ell(6.8, 6.6, 4.5, 4, '#fff0cc');
      dots(b, '#d8303a', [[7, 4], [4, 6], [10, 6], [7, 8], [6, 4]]); dots(b, '#5f9a45', [[5, 5], [9, 5], [5, 8], [9, 8]]); dots(b, '#ffb81e', [[7, 6], [6, 6], [3, 8], [11, 8]]);
      b.r(5, 10, 5, 1, '#f0b060');
    },
    pear_soup: (b) => {                                      // 一整只梨坐在糖水里
      b.r(6, 0, 1, 2, '#7a4c2c'); bowl(b, '#8a7ac0', '#ffe0a0');
      b.ell(7, 3.4, 2.2, 2.2, '#d8a838').ell(7, 5.6, 3.7, 2.8, '#d8a838').ell(6.8, 3.4, 1.6, 1.8, '#fbe27a').ell(6.8, 5.4, 3, 2.2, '#fbe27a').ell(5.8, 4.6, 1, 1.5, '#fffbd8').r(6, 0, 1, 2, '#7a4c2c').p(7, 1, '#4f9a4a').p(8, 0, '#4f9a4a');
      b.r(4, 8, 6, 1, '#ffd078').p(3, 7, RED).p(11, 7, RED).p(9, 8, RED);
    },
    spring_soup: (b) => {
      bowl(b, '#e0d8c0', '#a8d478');
      b.ell(4.4, 6, 1.9, 1.1, '#ffffff').r(3, 7, 3, 1, '#f4b8a4').ell(9.2, 6.4, 1.9, 1.1, '#ffffff').r(8, 7, 3, 1, '#f4b8a4');
      b.line(6, 5, 7, 8, DEEP).p(7, 5, DEEP).p(6, 7, DEEP).p(8, 5, DEEP).p(11, 5, DEEP).p(2, 7, DEEP).p(5, 8, '#4a9a40').p(9, 8, '#4a9a40').r(2, 10, 10, 1, '#5f9a45'); steam(b);
    },
    toon_egg: (b) => {
      plate(b);
      b.ell(7, 8, 5.2, 3.2, '#e8a42a').ell(4.4, 7.4, 2.4, 1.9, '#ffd24a').ell(9, 8, 2.8, 2, '#ffd24a').ell(7, 5.6, 2.6, 1.8, '#ffd24a').ell(6.4, 5, 1.4, 0.8, '#fff09a').ell(4, 6.8, 1.2, 0.8, '#fff09a').ell(9, 7.2, 1.4, 0.8, '#fff09a');
      dots(b, '#8a2f42', [[5, 6], [8, 6], [10, 8], [3, 8], [7, 9], [6, 7]]); dots(b, '#4f8a3a', [[6, 8], [9, 5], [11, 8], [5, 9], [8, 9], [4, 9]]);
    },
    tea_egg: (b) => {                                        // 一碗卤蛋，壳上全是裂纹，切开的那半露着黄
      bowl(b, '#4f7a6a', '#6a3420');
      for (const [x, y] of [[4, 5], [9.6, 4.6]]) b.ell(x, y, 2.9, 2.5, '#7a4422').ell(x, y - 0.2, 2.2, 1.8, '#c08450').ell(x - 0.8, y - 1, 0.8, 0.7, '#ecbc8a');
      b.line(3, 4, 5, 6, '#7a4422').p(5, 4, '#7a4422').line(9, 3, 9, 6, '#7a4422').p(10, 5, '#7a4422').p(11, 4, '#7a4422');
      b.ell(7, 7.2, 2.6, 1.9, '#d8b890').ell(7, 7, 2.1, 1.5, '#fff6e2').ell(7, 7, 1.2, 0.9, '#ffb02e');
    },
    bitter_greens: (b) => {
      plate(b); b.ell(7, 7.4, 5.2, 3.8, '#3a7434').ell(6.4, 6.4, 3.8, 2.4, '#4f9a45');
      b.line(3, 8, 6, 4, '#a4dc78').line(5, 9, 8, 4, '#7cc058').line(8, 9, 10, 5, '#a4dc78').line(9, 9, 11, 7, '#7cc058').line(2, 9, 4, 6, '#7cc058').line(7, 6, 9, 3, '#a4dc78');
      dots(b, RED, [[5, 6], [8, 7], [10, 8], [6, 8]]); dots(b, '#fff3d0', [[4, 7], [7, 5], [9, 6], [7, 9], [3, 9]]);
    },
    plum_fish: (b) => {
      plate(b); b.ell(7, 9.6, 5.8, 2.4, '#d4d884'); fishOn(b, '#f4aa55', '#d07a30', 6); b.r(5, 4, 4, 1, '#ffd49a');
      for (const [x, y] of [[3.4, 10], [7, 10.6], [10.6, 10]]) ball(b, x, y, 2, '#5f7a1c', '#b4d046', '#f6ffc0');
      b.p(9, 1, HOT).p(10, 0, HOT).p(5, 1, HOT).p(6, 0, HOT);
    },
    cold_noodle: (b) => {                                    // 井水里过了一遍的面，码着黄瓜丝
      bowl(b, '#6ab0d0', '#f4d272'); b.ell(7, 5, 5, 3, '#d8a23a').ell(7, 4.8, 4.4, 2.4, '#ffe48c');
      b.line(3, 5, 6, 3, '#d8a23a').line(4, 6, 8, 3, '#d8a23a').line(6, 6, 10, 4, '#d8a23a').line(8, 6, 11, 5, '#d8a23a');
      b.line(5, 2, 8, 4, DEEP).line(6, 2, 9, 4, '#8fd46a').line(7, 2, 10, 3, DEEP).p(6, 5, RED).p(8, 5, RED).p(4, 4, RED);
      b.line(11, 0, 9, 3, '#a8603a').line(13, 1, 10, 4, '#a8603a').r(2, 10, 3, 1, '#d8f0fa').r(8, 11, 3, 1, '#d8f0fa');
    },
    bean_soup: (b) => {                                      // 冰过的，浮着两块冰
      b.ell(7, 8, 7, 5.6, '#dfe8ea').r(3, 12, 8, 1, '#4f86b0').r(2, 11, 10, 1, '#dfe8ea').ell(7, 6.4, 6.6, 3.8, '#f8fcfc').ell(7, 6.6, 5.8, 3.1, '#86a83a').ell(7, 6, 5, 2, '#9cbc4a');
      dots(b, '#4f7022', [[2, 6], [6, 8], [4, 8], [10, 8], [8, 9], [7, 4], [11, 7]]); dots(b, '#dcf08e', [[3, 7], [7, 9], [9, 9], [8, 8], [5, 9]]);
      for (const [x, y] of [[3, 4], [8, 5]]) b.r(x, y, 3, 3, '#a4d8ea').r(x, y, 3, 2, '#e0f8ff').r(x, y, 2, 1, '#ffffff');
    },
    plum_soup: (b) => {                                      // 一大杯紫红的，冰块撞得叮当响
      for (let y = 2; y < 13; y++) { const k = y > 8 ? 1 : 0; b.r(2 + k, y, 10 - 2 * k, 1, '#d8ecf2').r(3 + k, y, 8 - 2 * k, 1, y < 4 ? '#b8505e' : y < 9 ? '#8a2438' : '#6a1a30'); }
      b.r(3, 12, 8, 1, '#a8c4d0').r(4, 5, 1, 5, '#c86878').r(3, 1, 3, 3, '#e4f8ff').r(3, 1, 3, 1, '#ffffff').r(7, 2, 3, 3, '#e4f8ff').r(7, 2, 3, 1, '#ffffff').p(5, 3, '#9ac8d8').p(9, 4, '#9ac8d8');
      dots(b, OSM, [[6, 6], [8, 7], [6, 9], [9, 9]]); b.line(10, 3, 12, 0, '#6fae5a').line(11, 3, 13, 0, '#a4d47a');
    },
    melon_ice: (b) => {                                      // 半只西瓜当碗
      b.ell(7, 7.6, 7, 6, '#2f7a3c'); for (const x of [2, 5, 8, 11]) b.r(x, 8, 1, 4, '#6fbf55');
      b.clear(0, 0, 14, 5).ell(7, 5.4, 7, 2.8, '#f4f0c8').ell(7, 5.4, 5.8, 2.1, '#ee4a46');
      for (const [x, y] of [[3, 3], [7, 2], [9, 5], [5, 5]]) b.r(x, y, 3, 2, '#fff8f0').r(x, y + 1, 3, 1, '#ffc4b8');
      b.p(6, 4, '#ff9a8a').p(2, 5, '#ff9a8a').p(8, 6, K).p(4, 6, K).p(10, 4, K).p(11, 3, '#4f9a4a').p(12, 2, LEAF).p(11, 2, LEAF);
    },
    duck_soup: (b) => {
      pot(b, '#b0683a', '#ffd070'); b.r(3, 9, 8, 1, '#e8a868');
      b.ell(8, 5.4, 3, 2.2, '#a8602a').ell(7.6, 4.8, 2.2, 1.4, '#dc9a52').p(7, 4, '#fbd090').line(10, 4, 12, 1, '#fffaf0').p(13, 1, '#fffaf0').p(12, 0, '#fffaf0');
      b.r(2, 5, 3, 2, '#ffffff').r(2, 7, 3, 1, '#d8ccae').r(5, 7, 2, 1, '#ffffff').p(10, 7, RED).p(8, 8, LEAF).p(4, 4, LEAF); b.p(3, 2, HOT).p(4, 1, HOT).p(6, 2, HOT).p(7, 1, HOT);
    },
    wine_dumpling: (b) => {                                  // 一粒粒小圆子，比元宵小得多
      bowl(b, '#5a8f5a', '#efe2bc');
      for (const [x, y] of [[4, 5], [7, 4.4], [10, 5], [5.4, 7], [8.6, 7]]) b.ell(x, y, 1.7, 1.6, '#c4ac84').ell(x, y - 0.2, 1.2, 1.1, '#ffffff');
      dots(b, OSM, [[2, 6], [7, 6], [11, 7], [7, 8], [3, 7]]); b.p(6, 6, RED).p(9, 5, RED).p(4, 8, RED).r(2, 10, 10, 1, '#c4e0b0');
    },
    osmanthus_taro: (b) => {
      plate(b); b.ell(7, 9.4, 6, 2.8, '#e08a24').ell(7, 9, 5, 2, '#f8b44a');
      for (const [x, y] of [[4, 7.6], [10, 7.6], [7, 9.4], [7, 5]]) ball(b, x, y, 2.6, '#7a527e', '#d4b4d8', '#fff6ff');
      dots(b, '#ffd43a', [[4, 6], [8, 4], [10, 6], [6, 8], [3, 10], [11, 10], [8, 10], [5, 5]]);
    },
  });
  maps('', {
    wonton: [[                                               // 小馄饨，皮里透着绿
      '..oo.oo.oo....',
      '.oWWoWWoWWo...',
      '..oWWWWWWooo..',
      '...osWWsooWWo.',
      '...oWWWWo.oWWo',
      '..oWgGgWWooWWo',
      '.boWGgGgWWoWgo',
      'bBoWgGgWWsogGb',
      'bSSoWWWWsoSSSb',
      'bBSSoooooSSBBb',
      '.bBBBBBBBBBBb.',
      '..bBBBBBBBBb..',
      '...bbbbbbbb...',
      '....dddddd....',
    ], { o: '#b8905a', W: '#fffaf0', s: '#e8d4a8', g: '#6fae48', G: '#a8dc7a', b: '#2f7a72', B: '#4aa89e', S: '#f8dc90', d: '#245a54' }],
    spring_pancake: [[                                       // 两卷薄饼，青菜从切口里支出来
      '...........g..',
      '..........gG.r',
      '...oyyyyyogGr.',
      '..oyYYYYYYogG.',
      '..oyYtYYtYogg.',
      '..oyyyyyyyoo..',
      '..ooooooooo.g.',
      '.oyyyyyyyyogGr',
      'oyYYYYYYYYYogG',
      'oyYtYYtYYtYogg',
      'oyyyyyyyyyyoo.',
      '.oooooooooooo.',
      'PPPPPPPPPPPPPP',
      '.pppppppppppp.',
    ], { y: '#ecc884', Y: '#fff0c8', t: '#d89a4a', o: '#a8743a', g: DEEP, G: '#a4e070', r: '#e2634a', P: '#fff8e8', p: '#d6c8ac' }],
  });

  // ---------- 签 ----------
  maps('lot_', {
    back: [[                                                 // 走了又拐回来的客人
      '...a..........',
      '..aa..........',
      '.aaaaaaaaa....',
      '..aa.....aa...',
      '...a......aa..',
      '....hhhh..aa..',
      '...hhhhhh.aa..',
      '...hssssh.a...',
      '...sksksh.....',
      '...ssssss.....',
      '....sRss......',
      '..cCcccccc....',
      '.cCcccccccc...',
      '.cccccccccc...',
    ], { a: '#f0922a', h: '#4a3024', s: '#f9d9b4', k: K, R: '#d8604a', c: '#3f8f8c', C: '#8fd4c8' }],
    praise: [[
      '....yyyyyy....',
      '..yyYYYYYYyy..',
      '.yYYYYYYYYYYy.',
      '.yYYYYYYYYYYy.',
      'yYYkkYYYYkkYYy',
      'yYkYYkYYkYYkYy',
      'yYYYYYYYYYYYYy',
      'yrrkkkkkkkkrry',
      'yrrkwwwwwwkrry',
      'yYYYkRRRRkYYYy',
      '.yYYYkkkkYYYy.',
      '.yYYYYYYYYYYy.',
      '..yyYYYYYYyy..',
      '....yyyyyy....',
    ], { y: '#e8a02a', Y: '#ffd65a', k: K, r: '#ff9a7a', w: '#ffffff', R: '#d8403a' }],
    blaze: [[
      'k............k',
      'kiiiiiiiiiiiik',
      '.kkIIkkkkkkkk.',
      '..kkkkkkkkkk..',
      '....kkkkkk....',
      '..r...rr...r..',
      '.rr..rrrr..rr.',
      '.ror.rorr.ror.',
      'rroorroorroorr',
      'royorroyorooyr',
      'royyooyyooyyor',
      '.ryywyywwywyr.',
      '..ryywwwwyyr..',
      '...rrrrrrrr...',
    ], { k: '#4a4654', i: '#8a8496', I: '#6d6a7c', r: '#e2502a', o: '#ff8a2e', y: '#ffc44d', w: '#fff2a0' }],
    calm: [[                                                 // 沙漏
      '.wWWWWWWWWWWw.',
      '.wwwwwwwwwwww.',
      '...gGGGGGGg...',
      '...gyyyyyyg...',
      '...gyyyyyyg...',
      '....gyyyyg....',
      '.....gyyg.....',
      '.....gyyg.....',
      '....gGyGGg....',
      '...gGGyGGGg...',
      '...gGyyyGGg...',
      '...gyyyyyyg...',
      '.wWWWWWWWWWWw.',
      '.wwwwwwwwwwww.',
    ], { w: '#8a5a32', W: '#dba865', g: '#7fb8cc', G: '#e4f6fa', y: '#f2b83a' }],
    wind: [[                                                 // 长了翅膀的布鞋
      '.ww...........',
      'wWWww.........',
      '.wWWWw.bbbb...',
      'wwWWWWwbNNb...',
      'wWWWWWwbNNb...',
      '.wwWWWWbNNbb..',
      '...wwWwbBBBbb.',
      '......bBBBBBbb',
      'aaaa..bBBBBBBb',
      '......ssssssss',
      '..............',
      '..aaaaaaaa....',
      '..............',
    ], { w: '#a8c8dc', W: '#ffffff', b: '#2f4a7a', B: '#5a86c8', N: '#fff3d6', s: '#f0e2c0', a: '#e8f6fa' }],
    full: [[                                                 // 台下坐得满满的
      'rrrrrrrrrrrrrr',
      'rYrrYrrYrrYrrY',
      '.r..r..r..r..r',
      '..............',
      '.hhh.....ooo..',
      'hhhhh...ooooo.',
      'hsksh...osksoo',
      '.ssshnnnhsss..',
      '.aa.nnnnn.bb..',
      'aaaansksnbbbb.',
      'aaaa.sss.bbbb.',
      'aaa.ccccc.bbb.',
      'aaccccccccccb.',
      'aacCCcccccccb.',
    ], { r: '#d8382c', Y: '#ffd65a', h: '#4a3024', o: '#d9a441', n: '#2f2536', s: '#f9d9b4', k: '#7a4030', a: '#6fb55a', b: '#5a86c8', c: '#e2634a', C: '#f4a48a' }],
    divine: [[                                               // 锅里蹦出一颗星
      '......y.......',
      '......yy......',
      '..yyyyYYyyyy..',
      '...yYYYYYYy...',
      '....yYYYYy....',
      '...yYYyyYYy...',
      '...yy....yy...',
      '..............',
      'kkkkkkkkkkk...',
      'kgGGGGGGGgkwww',
      '.kgggggggkkwww',
      '..kkkkkkkk....',
      '...kkkkkk.....',
    ], { y: '#f0a42a', Y: '#ffe88a', k: '#4a4654', g: '#e8a92e', G: '#fff2a0', w: '#a8703f' }],
    sale: [[                                                 // 价钱往下掉
      '.........ggg..',
      '..yyyyyy.gGg..',
      '.yYYYYYYygGg..',
      'yYWWYYYYygGg..',
      'yYWYYYYYygGg..',
      'yYYYookkggGggg',
      'yYYYooyygGGGg.',
      'yYYYYYYYygGg..',
      'yYYYYYYYYyg...',
      '.yYYYYYYYYy...',
      '.yyYYYYYYyy...',
      '...yyyyyyo....',
      '....oooo......',
    ], { y: '#e8a92e', Y: '#ffdb6a', W: '#fffbe0', o: '#a86a1c', k: '#a86a1c', g: '#2f7a3c', G: '#8fdc6a' }],
    ground: [[                                               // 系着红绸的铁锹
      '..........www.',
      '..........w.w.',
      '.........wwww.',
      '........ww....',
      '.......ww.....',
      '.....rrr......',
      '.....rrRr.....',
      '....wwrrRr....',
      '...iiw..rr....',
      '..iIIii..r....',
      '.iIIIi..dd....',
      'diIIidddDDdd..',
      'dDiiddDDdddDd.',
      'dddddddddddddd',
    ], { w: '#c98a4a', r: '#d8382c', R: '#ff8a7a', i: '#6d6a7c', I: '#d0d4de', d: '#7a5236', D: '#a8764a' }],
    timber: [[
      '...........ww.',
      '..........wWWw',
      '.........iw.Ww',
      '........iIiWw.',
      '.......iIIiw..',
      '......iIIi....',
      '.....iIIi.....',
      '....iIIi......',
      '...iIIi.......',
      'bbbiIibbbbbbbb',
      'BBBBiBBBBBBBBB',
      'BbbBBBBbbbBBBB',
      'BBBBBBBBBBBBBB',
      'dddddddddddddd',
    ], { w: '#7a4c2c', W: '#c98a4a', i: '#7f7c90', I: '#e8ecf2', b: '#f6d8a0', B: '#d7a468', d: '#8a5a32' }],
    pie: [[                                                  // 热乎的，刚从天上下来
      '...b...b...b..',
      '...b...b...b..',
      '...b...b...b..',
      '..............',
      '....oooooo....',
      '..ooyyyyyyoo..',
      '.oyYYsYYsYYyo.',
      'oyYsYYYYYYsYyo',
      'oyYYYYsYYYYYyo',
      'doyyYYYYYYyyod',
      'dfoooyyyyooofd',
      '.dfgfrfgfrfgd.',
      '..ddfgffgfdd..',
      '....dddddd....',
    ], { b: '#8fd0ee', o: '#c87a2a', y: '#f0b04a', Y: '#ffdf94', s: '#a8641a', d: '#9a5420', f: '#c8e08a', g: '#5fae4a', r: '#e2503a' }],
    cage: [[                                                 // 鱼尾巴都挤到外头来了
      '.f..f...F..F..',
      '.ff.ff..FFFF..',
      '..ffff...FF...',
      '...ff....FF...',
      '..cccccccccc..',
      '.cYYYYYYYYYYc.',
      'cccccccccccccc',
      'cYcYYcYYcYYcYc',
      'cYcYYcYYcYYcYc',
      'cccccccccccccc',
      'cYcYYcYYcYYcYc',
      '.cYcYcYYcYcYc.',
      '..cccccccccc..',
    ], { f: '#5fa8d8', F: '#f4a04a', c: '#9a6a36', Y: '#e8c078' }],
    lampoil: [[
      '......o.......',
      '.....oyo......',
      '.....oyyo.....',
      '....oyYyo.....',
      '....oyYYyo....',
      '.....oYYo.....',
      '......kk......',
      '.bbbbbbbbbbb..',
      'bLLLLLLLLLLLb.',
      '.bBBBBBBBBBbbb',
      '..bBBBBBBBb.bb',
      '....bbbbb.....',
      '.....bBb......',
      '...bbbbbbb....',
    ], { o: '#ff8a2e', y: '#ffc44d', Y: '#fff6c0', k: K, b: '#7a5a3a', B: '#b08a54', L: '#ffd98a' }],
    fortune: [[                                              // 一锭元宝
      '...........w..',
      '.....yyyy.www.',
      '....yYWYYy.w..',
      '...yYWYYYYy...',
      'yy.yYYYYYYy.yy',
      'yYyyYYYYYYyyYo',
      'yYYyyyyyyyyYYo',
      'yYYYYYYYYYYYYo',
      '.yYWWYYYYYYYo.',
      '.yyYYYYYYYYoo.',
      '..yyyyyyyooo..',
      '...oooooooo...',
    ], { y: '#e8a42a', Y: '#ffdb6a', W: '#fffbe0', o: '#b06a1a', w: '#ffffff' }],
    master: [[                                               // 白胡子老师傅
      '....kkkkkk....',
      '...kKKKkkkk...',
      '..kkkkkkkkkk..',
      '.rrrrrrrrrrrr.',
      '..ssssssssss..',
      '..wwwsssswww..',
      '..sskssssksss.',
      '.sssssSSsssss.',
      '..wwwwwwwwww..',
      '..wwwwrrwwww..',
      '..wwwwwwwwww..',
      '...wwwwwwww...',
      '....wwwwww....',
      '.....wwww.....',
    ], { k: K, K: '#7a5a72', r: '#c8553d', s: '#f4cfa4', S: '#d89a70', w: '#ffffff' }],
    dear: [[
      '..........r...',
      '.........rrr..',
      '........rrrrr.',
      '.......rrrrrrr',
      '..........r...',
      '..bbbb....r...',
      '.bBBBBbb..r..b',
      'bBkBBBBBb...bb',
      'bBBBBBBBBbbbBb',
      'bbBBBBBBBbbbBb',
      '.wwBBBBbb...bb',
      '..wwwwb......b',
    ], { r: '#e2382a', b: '#2f6f9c', B: '#7fbce0', w: '#eaf4fa', k: K }],
    rain: [[
      '..........b...',
      '.........bBb..',
      '.........bBb..',
      '........bBBBb.',
      '.gg.....bWBBb.',
      'gGGgg...bWBBb.',
      'gLGGGg...bbb..',
      '.gLLGGg.......',
      '..ggGLg.gggg..',
      '....ggGgGGLLg.',
      '......gGLGGg..',
      '......gGggg...',
      '..ddddgGdddd..',
      '.dDDdddddDDdd.',
    ], { b: '#3f8ed0', B: '#8fd0f4', W: '#ffffff', g: '#3f8a3c', G: '#8fd46a', L: '#d0f4a4', d: '#7a5236', D: '#a8764a' }],
    more: [[
      '..........g...',
      '..........g...',
      '........ggggg.',
      '....www...g...',
      '..wwWWWww.g...',
      '.wWWWWWWWw....',
      'wWWWWWWWWWw...',
      'rrrrrrrrrrr...',
      'rRrrrrrrrrr...',
      'rRrrrrrrrrr...',
      '.rRrrrrrrr....',
      '..rrrrrrr.....',
      '...ddddd......',
    ], { g: '#4f9a3a', w: '#e4d8bc', W: '#ffffff', r: '#c8553d', R: '#f4a08a', d: '#8a3426' }],
    cheap: [[                                                // 噼里啪啦打算盘
      'wwwwwwwwwwwwww',
      'wbBdpkpbBdpkpw',
      'wpkpbBdpkpbBdw',
      'wwwwwwwwwwwwww',
      'wbBdpkpbBdbBdw',
      'wpkpbBdpkpbBdw',
      'wbBdbBdbBdpkpw',
      'wbBdbBdbBdbBdw',
      'wWWWWWWWWWWWWw',
      'wwwwwwwwwwwwww',
    ], { w: '#7a4c2c', W: '#c98a4a', p: '#f6e8c4', k: '#b08a5a', b: '#ff9a7a', B: '#d8482e', d: '#8a2418' }],
    rare: [[
      '.w............',
      'www.cccccccc..',
      '.w.cWWcCCccdc.',
      '..cWWcCCCCccdc',
      '..cccccccccccc',
      '..cCCcCCCCcddc',
      '...cCCcCCcddc.',
      '....cCcCCcdc..',
      '.....cCccdc...',
      '......cCdc....',
      '.......cc.....',
    ], { c: '#2f8f86', C: '#7fe0cc', W: '#f0fffa', d: '#1f6a6a', w: '#ffffff' }],
    dawn: [[                                                 // 天没亮就叫的那只
      '.....rr.rr....',
      '....rrrrrrr...',
      '....rrrrrr....',
      '...wwWWWWw....',
      '..wWWkWWWw....',
      'yyyWWWWWWw....',
      '.yyyWWWWWw....',
      '..rrwWWWWww...',
      '..rrwWWWWWw...',
      '...rwWWWWWww..',
      '...wWWWWWWWw..',
      '..wWWoWWoWWow.',
      '..wWoWWoWWoWw.',
      '..wwwwwwwwwww.',
    ], { r: '#e2382a', w: '#e0cfa8', W: '#fffaf0', k: K, y: '#f2b02a', o: '#d8923a' }],
    only: [[                                                 // 竖起大拇指
      '......ss......',
      '.....sSSs.....',
      '.....sSSs.....',
      '....sSSSs.....',
      '...sSSSsssss..',
      'ccc.sSSSSSSSs.',
      'cCcsSSSSsssss.',
      'cCcsSSSSSSSSs.',
      'cCcsSSSSsssss.',
      'cCcsSSSSSSSs..',
      'cCcsSSSSssss..',
      'cCc.sSSSSSSs..',
      'ccc..ssssss...',
    ], { s: '#cf9060', S: '#ffe0bc', c: '#c8553d', C: '#f4a08a' }],
    wit: [[                                                  // 大师傅一拍脑门
      '...wwww....y..',
      '..wWWWWw..yYy.',
      '.wWWWWWWwyYWYy',
      '.wWWWWWWw.yYy.',
      '..wWWWWw...y..',
      '..wwwwww......',
      '..hsssshh.....',
      '.hskssksh.....',
      '..ssssssss....',
      '..srrrrss.....',
      '...ssss.......',
      '.wwwccwwww....',
      'wWWWccWWWWw...',
      'wWWWccWWWWw...',
    ], { y: '#f0a42a', Y: '#ffe27a', w: '#e0dcd0', W: '#ffffff', h: '#4a3024', s: '#f9d9b4', k: K, r: '#d8403a', c: '#c8553d' }],
    scent: [[
      '..pp...oo..pp.',
      '.pp...oo..pp..',
      '.pp...oo..pp..',
      '..pp...oo..pp.',
      '...pp...oo..pp',
      '...pp...oo..pp',
      '..pp...oo..pp.',
      '..............',
      'bbbbbbbbbbbbbb',
      'bLLLLLLLLLLLLb',
      '.bBBBBBBBBBBb.',
      '..bBBBBBBBBb..',
      '....bbbbbb....',
    ], { p: '#ff9ab8', o: '#ffc04a', b: '#3f6f96', B: '#6fa0c8', L: '#fff0d0' }],
    luck: [[                                                 // 吉
      '....rrrrrr....',
      '..rrRRRRRRrr..',
      '.rRRRRyyRRRRr.',
      '.rRyyyyyyyyRr.',
      'rRRRRRyyRRRRRr',
      'rRRRyyyyyyRRRr',
      'rRRRRRRRRRRRRr',
      'rRRyyyyyyyyRRr',
      'rRRyyRRRRyyRRr',
      'rRRyyRRRRyyRRr',
      '.rRyyyyyyyyRr.',
      '.rRRRRRRRRRRr.',
      '..rrRRRRRRrr..',
      '....rrrrrr....',
    ], { r: '#9a2018', R: '#d8382c', y: '#ffe27a' }],
  });
  draws('lot_', {
    supper: (b) => {                                         // 月亮底下一碗热的
      b.ell(5, 5.6, 5, 5.6, '#ffdf86').g.globalCompositeOperation = 'destination-out';
      b.ell(7.6, 4.4, 4, 4.6, '#000').g.globalCompositeOperation = 'source-over';
      b.p(1, 4, '#fff6c8').p(1, 6, '#fff6c8').p(2, 8, '#fff6c8').p(9, 2, HOT).p(10, 1, HOT).p(10, 3, HOT);
      b.ell(8.6, 7.4, 3.8, 1.9, '#fffaf0').r(4, 8, 10, 2, '#d8553d').r(5, 10, 8, 1, '#d8553d').r(6, 11, 6, 1, '#d8553d').r(7, 12, 4, 1, '#9a3426').r(4, 8, 10, 1, '#f4a08a');
    },
  });

  // ---------- 锦囊 ----------
  maps('perk_', {
    smile: [[
      '...rr....rr...',
      '..rRRr..rRRr..',
      '.rRRRRrrRRRRr.',
      'rRRRRRRRRRRRRr',
      'rwwwwwwwwwwwwr',
      '.rwwwwwwwwwwr.',
      '.rRRRRRRRRRRr.',
      '..rRRPPPRRRr..',
      '...rRRRRRRr...',
      '....rrrrrr..y.',
      '...........yyy',
      '...........yYy',
      '...........yyy',
    ], { r: '#a8203a', R: '#e8485e', P: '#ffb0b8', w: '#ffffff', y: '#f0a42a', Y: '#fff2a0' }],
    voice: [[
      '........oo....',
      '......ooOo....',
      '....ooOOOo.yy.',
      '..ooOOOOOo....',
      'rroOOOOOOo....',
      'rroOOOOOOo.yyy',
      'rroOOOOOOo....',
      '..ooOOOOOo....',
      '....ooOOOo.yy.',
      '...ww.ooOo....',
      '...ww...oo....',
      '...ww.........',
    ], { o: '#c87a2a', O: '#ffd98a', r: '#c8553d', y: '#f0a42a', w: '#8a5a32' }],
    almanac: [[
      '..oooooooooo..',
      '.yYYYYYYYYYYy.',
      '.krrrrYYYYYYy.',
      '.yrwwrYYYYYYy.',
      '.krkkrYYYgYYy.',
      '.yrwwrYYgGgYy.',
      '.krkkrYgGGGgy.',
      '.yrwwrYYgGgYy.',
      '.krrrrYYYsYYy.',
      '.yYYYYYYYsYYy.',
      '.kYYYYYYYYYYy.',
      '.yYYYYYYYYYYy.',
      '.wwwwwwwwwwww.',
      '..oooooooooo..',
    ], { o: '#a86a1c', y: '#d8962a', Y: '#ffd87a', k: K, r: '#c8352a', w: '#fff6dc', g: DEEP, G: '#8fd46a', s: '#7a5a32' }],
    memory: [[                                               // 记菜的小本子
      '..........kk..',
      '.........kKk..',
      'wwwwwwwwkKk...',
      'wWWWWWWkKkw...',
      'wWnnnWkKkWw...',
      'wWWWWkKkWWw...',
      'wWnnbbkWWWw...',
      'wWWWbbWWWWw...',
      'wWnnnnnnWWw...',
      'wWWWWWWWWWw...',
      'wWnnnnnWWWw...',
      'wWWWWWWWWWw...',
      'wwwwwwwwwww...',
    ], { k: '#8a3a2a', K: '#e08a5a', w: '#d0b888', W: '#fffaf0', n: '#8a7a8a', b: K }],
    luck: [[                                                 // 签多管一天
      '....rrrr......',
      '...rRrrrr.....',
      '...rRrrrr.....',
      '...wWWWWw..g..',
      '...wWkkWw..g..',
      '...wWWWWwggggg',
      '...wWkkWwggggg',
      '...wWWWWw..g..',
      '...wWkkWw..g..',
      '...wWWWWw.....',
      '...wWkkWw.....',
      '...wWWWWw.....',
      '...wwwwww.....',
    ], { r: '#c8352a', R: '#ff8a7a', w: '#d8b478', W: '#fff3d0', k: '#7a4c2c', g: '#4f9a3a' }],
    foreman: [[
      '.....yyyy.....',
      '...yyYYYYyy...',
      '..yYWYYoYYYy..',
      '..yWYYYoYYYy..',
      '.yYYYYYoYYYYy.',
      'yyyyyyyyyyyyyy',
      'oooooooooooooo',
      '...ssssssss...',
      '...skssssks...',
      '..ssssssssss..',
      '...sskkkkss...',
      '....ssssss....',
      '..bbbbwwbbbb..',
      '.bbbbbwwbbbbb.',
    ], { y: '#d8962a', Y: '#ffd24a', W: '#fff6c0', o: '#a8641a', s: '#f0c090', k: K, b: '#5a86c8', w: '#fff8e8' }],
    boss: [[                                                 // 今天加鸡腿
      '.....ooooo....',
      '...ooOOOOoo...',
      '..oOLLOOOOoo..',
      '..oLLOOOOOOo..',
      '.oOLOOOOOOOo..',
      '.oOOOOOOOOOd..',
      '.oOOOOOOOOd...',
      '..oOOOOOOd....',
      '...ooOOodd....',
      '....dddww.....',
      '.......wWw....',
      '........wWwww.',
      '........wwWWw.',
      '.........wWWw.',
    ], { o: '#a85a20', O: '#dc8a3a', L: '#ffcf8a', d: '#7a3c18', w: '#d8c8a4', W: '#fffaf0' }],
    scale: [[                                                // 一杆秤
      '...rr.........',
      '...rr.........',
      'wwwwwwwwwwwwww',
      'dyddyddyddyddy',
      '..tt.......k..',
      '.t..t......k..',
      '.t..t.....ggg.',
      't....t....gGg.',
      'ppppppp...gGg.',
      'pPPPPPp...ggg.',
      '.ppppp........',
    ], { r: '#d8382c', w: '#c08a50', d: '#7a4c2c', y: '#ffd65a', t: '#e8d4a8', k: '#8a8496', p: '#a8801e', P: '#ffd65a', g: '#5a5666', G: '#b0acc0' }],
  });
  draws('perk_', {
    mesh: (b) => {                                           // 眼儿细，小鱼也漏不出去
      b.r(0, 0, 14, 14, '#2f7f9c');
      for (let i = 1; i < 14; i += 3) b.r(i, 0, 1, 14, '#e8dcb8').r(0, i, 14, 1, '#e8dcb8');
      b.ell(7.8, 7, 4.8, 3.2, '#a8501a').ell(7.8, 7, 4, 2.4, '#f4a04a').line(1, 4, 4, 7, '#a8501a').line(1, 10, 4, 7, '#a8501a').r(1, 5, 2, 5, '#f4a04a').r(3, 6, 2, 3, '#f4a04a').ell(7.4, 6, 2.4, 0.9, '#ffd09a').p(10, 6, K).line(7, 6, 7, 8, '#c86a2a');
      b.r(0, 0, 14, 1, '#a8703f').r(0, 13, 14, 1, '#7a4c2c').r(0, 0, 1, 14, '#a8703f').r(13, 0, 1, 14, '#7a4c2c');
    },
  });
})(globalThis.G = globalThis.G || {});
