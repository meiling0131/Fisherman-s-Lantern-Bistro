// 角色与鱼的精灵。全部由代码画出来，按外观参数缓存。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color;
  const S = (G.Sprites = {});
  const memo = Px.memo(), { out } = Px;

  // =====================================================================
  // 角色：二头身，内框 14 × 22（上面 3 行留给帽子），描边后 16 × 24。
  // 字符：h 头发 k 头发暗部 l 头发亮部 s 皮肤 d 腮红 e 眼睛 c 上衣 v 上衣暗部
  //       p 裤子 q 裤子暗部 b 鞋 w 围裙/白 x 白的暗部 t 帽子 u 帽子暗部
  //       r 滚边 z 腰带 i 花纹 I 花的叶子 j 袖子 f 毛领 g 毛领暗部 y 披的 Y 披的暗部 o 披的亮部；数字是头饰自己的颜色
  // =====================================================================
  const HEAD = {
    down: [
      '...hhhhhhhh...',
      '..hhhhhhhhhh..',
      '.hhhhhhhhhhhh.',
      '.hhhhhhhhhhhk.',
      '.hhhsssssshhk.',
      '.hhsssssssshk.',
      '.hssessssessk.',
      '.hssessssessk.',
      '.hsdssssssdsk.',
      '..ssssssssss..',
      '...ssssssss...',
    ],
    up: [
      '...hhhhhhhh...',
      '..hhhhhhhhhh..',
      '.hhhhhhhhhhhh.',
      '.hhhhhhhhhhhk.',
      '.hhhhhhhhhhhk.',
      '.hhhhhhhhhhhk.',
      '.hhhhhhhhhhhk.',
      '.hhhhhhhhhhkk.',
      '.hhhhhhhhhkkk.',
      '..hkkkkkkkkk..',
      '...ssssssss...',
    ],
    right: [
      '...hhhhhhhh...',
      '..hhhhhhhhhh..',
      '.hhhhhhhhhhhh.',
      '.khhhhhhhhhhh.',
      '.khhhhhhsssss.',
      '.khhhhhssssss.',
      '.khhhhssssess.',
      '.khhhhssssess.',
      '.kkhhsssssdss.',
      '..kkssssssss..',
      '....sssssss...',
    ],
  };
  const BODY = {
    down: ['...cccccccc...', '..cccccccccc..', '..ccccccccvc..', '..scccccccvs..', '...ccccccvv...'],
    up: ['...cccccccc...', '..cccccccccc..', '..ccccccccvc..', '..scccccccvs..', '...ccccccvv...'],
    right: ['....cccccc....', '....cccvcc....', '....cccvcc....', '....cccscc....', '....ccccvc....'],
  };
  const APRON = {
    down: ['..............', '.....wwww.....', '.....wwww.....', '.....wwww.....', '....wwwwwx....'],
    up: ['..............', '..............', '.....wwww.....', '......ww......', '..............'],
    right: ['..............', '.......www....', '.......www....', '........ww....', '.......wwx....'],
  };
  const LEGS = {
    down: [
      ['...pppppppp...', '...ppp..ppq...', '...bbb..bbb...'],
      ['...pppppppp...', '...ppp..bbb...', '...bbb........'],
      ['...pppppppp...', '...bbb..ppq...', '........bbb...'],
    ],
    right: [
      ['....pppppp....', '.....pppq.....', '.....bbbb.....'],
      ['....pppppp....', '...ppp.ppq....', '...bb...bbb...'],
      ['....pppppp....', '.....pppq.....', '......bbb.....'],
    ],
  };
  LEGS.up = LEGS.down;
  // 裙子（襦裙）和长衫：下摆盖住腿，走起来只露出鞋尖。长衫连袖子也宽一圈，下摆和上衣一个颜色。
  const SKIRT = {
    down: [
      ['..pppppppppp..', '..ppppppppqq..', '....bb..bb....'],
      ['..pppppppppp..', '..ppppppppqq..', '....bb........'],
      ['..pppppppppp..', '..ppppppppqq..', '........bb....'],
    ],
    right: [
      ['...ppppppp....', '...pppppppq...', '.....bbb......'],
      ['...ppppppp....', '..pppppppppq..', '...bb...bb....'],
      ['...ppppppp....', '...pppppppq...', '......bbb.....'],
    ],
  };
  SKIRT.up = SKIRT.down;
  const ROBE = {
    down: ['...ccwsswcc...', '..ccccwwcccc..', '.ccccccvcccvv.', '.scccccccvvvs.', '..qqqqqqqqqq..'],
    up: ['...cccccccc...', '..cccccccccc..', '.ccccccccccvv.', '.sccccccccvvs.', '..qqqqqqqqqq..'],
    right: ['....ccccws....', '...cccccwc....', '...cccvvcc....', '...cccvssc....', '....qqqqqq....'],
  };

  // 袄：鼓一圈，下摆盖住胯，底下露一截裤腿。
  const COAT = {
    down: ['..cccccccccc..', '.cccccccccccc.', '.cccccccccccv.', '.scccccccccvs.', '..ccccccccvv..', '..ffffffffgg..'],
    up: ['..cccccccccc..', '.cccccccccccc.', '.cccccccccccv.', '.scccccccccvs.', '..ccccccccvv..', '..ffffffffgg..'],
    right: ['...cccccccc...', '...cccvvccc...', '...cccvvccc...', '...cccsscvv...', '...cccccccv...', '...ffffffgg...'],
  };
  // 广袖：两只大袖子垂到裙子边上，手拢在里头。
  const FAIRY = {
    down: ['...ccrssrcc...', '..ccccrrcccc..', '.cccccrccccvv.', '.cccccccccvvv.', 'cccczzzzzzvvvv', 'rrrrppppppqrrr'],
    up: ['...cccccccc...', '..cccccccccc..', '.cccccccccccv.', '.cccccccccvvv.', 'cccczzzzzzvvvv', 'rrrrppppppqrrr'],
    right: ['....ccccrs....', '...ccccccr....', '...cccvvvcc...', '...ccvvvvvc...', '..zzcvvvvvv...', '...pprrrrrr...'],
  };
  // 大摆的裙子：盖住鞋，走起来左右晃；灯笼裙中间鼓、底下收。
  const GOWN = {
    down: [
      ['..pppppppppp..', '.ppppppppppqq.', '.ppppppppppqq.'],
      ['..pppppppppp..', '.pppppppppqqq.', 'pppppppppppqq.'],
      ['..pppppppppp..', '.pppppppppppq.', '.ppppppppppqqq'],
    ],
    right: [
      ['...ppppppp....', '..pppppppqq...', '..ppppppppqq..'],
      ['...ppppppp....', '..pppppppqq...', '.pppppppppqq..'],
      ['...ppppppp....', '..ppppppppqq..', '...ppppppppqq.'],
    ],
  };
  GOWN.up = GOWN.down;
  const PUFF = {
    down: [
      ['.pppppppppppq.', 'pppppppppppqqq', '..rrrrrrrrrr..'],
      ['.pppppppppppq.', 'ppppppppppppqq', '.rrrrrrrrrr...'],
      ['.pppppppppppq.', 'ppppppppppqqqq', '...rrrrrrrrrr.'],
    ],
    right: [
      ['..ppppppppq...', '.ppppppppppqq.', '...rrrrrrrr...'],
      ['..ppppppppq...', '.pppppppppppq.', '..rrrrrrrr....'],
      ['..ppppppppq...', '.pppppppppqqq.', '....rrrrrrrr..'],
    ],
  };
  PUFF.up = PUFF.down;
  /** 剪裁：上身、下身各用哪一套。没写的是短打。 */
  const CUT = {
    dress: [BODY, SKIRT], robe: [ROBE, SKIRT], coat: [COAT, LEGS], gown: [BODY, GOWN], fairy: [FAIRY, GOWN], puff: [BODY, PUFF],
  };
  // 披的：蓑衣一层压一层，边上毛毛的；斗篷前头敞着，后头盖到脚跟。[起始行, 行...]，走起来最底下一行跟着晃。
  const CAPE = {
    straw: {
      down: [14, '..oyyyyyyyyy..', '.oyyYyyYyyYyy.', 'oyYyyYyyYyyYyY', 'yyYyyYyyYyyYyY', 'Y.yY.Yyy.Yy.YY', '.oyYyyYyyYyYy.', '.Y.yY.Yy.yY.Y.'],
      up: [14, '..oyyyyyyyyy..', '.oyyYyyYyyYyy.', 'oyYyyYyyYyyYyY', 'yyYyyYyyYyyYyY', 'YyyYYyyYYyyYYY', '.oyYyyYyyYyYy.', '.Y.yY.Yy.yY.Y.'],
      right: [14, '...oyyyyyy....', '..oyyYyyYyy...', '..yYyyYyyYyY..', '.oyYyyYyyYyY..', '.Y.yY.Yy.YyY..', '..oyYyyYyYy...', '..Y.yY.Yy.Y...'],
    },
    cloak: {
      down: [13, '..f........f..', '.fffffzzfffff.', '.oyyyz..zyyyY.', '.oyyy....yyyY.', 'oyyy......yyyY', 'oyyy......yyyY', 'oyyy......yyyY', 'yyyY......yyYY', 'YYY........YYY'],
      up: [14, '.ffffffffffff.', '.oyyyyyyyyyyY.', '.oyyyyYyyyyyY.', 'oyyyyyYyyyyyyY', 'oyyyyyYyyyyyyY', 'oyyyyYYyyyyyYY', 'yyyyyYyyyyyyYY', '.YYYYYYYYYYYY.'],
      right: [14, '..fffffffzz...', '..oyyyyyyy....', '..oyyyyyyyy...', '.oyyyyYyyyy...', '.oyyyyYyyyy...', '.oyyyYyyyyy...', 'oyyyyYyyyyy...', '.YYYYYYYYY....'],
    },
    // 燕尾：腰后头两片衣角，从前头看只露一点边
    tails: {
      down: [19, '.y..........Y.', 'oy..........yY', 'o............Y'],
      up: [19, '..oyyyYoyyyY..', '..oyyY..oyyY..', '.oyyY....oyyY.'],
      right: [18, '...oy.........', '..oyyY........', '.oyyyY........', 'oyyY..........'],
    },
    // 兔子尾巴：后头圆圆一团
    bun: { down: [21, ''], up: [18, '......oy......', '.....oyyy.....', '.....yyyY.....', '......yY......'], right: [18, '..oy..........', '.oyyy.........', '.yyyY.........', '..yY..........'] },
  };

  // 花纹：fn(x, y, dir) 说这一格印不印（1 印，2 印叶子的颜色）；on 是上身（top）、下身（skirt）还是都有（all）。
  /** 几朵小花：[x, y] 是花的左上角，2 × 2 一朵，右下带一片叶子。 */
  const blooms = (list) => (x, y) => (list.some(([a, b]) => (x === a || x === a + 1) && (y === b || y === b + 1)) ? 1 : list.some(([a, b]) => x === a + 2 && y === b + 1) ? 2 : 0);
  const BIG = { down: blooms([[3, 15], [8, 16], [5, 18]]), up: blooms([[3, 16], [8, 15], [6, 18]]), right: blooms([[5, 15], [8, 17]]) };
  const FEW = { down: blooms([[9, 15], [3, 19], [8, 20]]), up: blooms([[4, 15], [9, 19], [3, 20]]), right: blooms([[5, 15], [7, 19]]) };
  const MAPLE = [[3, 19], [2, 20], [4, 20], [3, 21], [8, 19], [7, 20], [9, 20], [8, 21], [11, 20], [5, 21], [11, 21]];
  const PRINT = {
    dots: (x, y) => (x + (y % 2) * 2) % 4 === 1,
    bands: (x, y) => y % 2 === 1,
    bars: (x) => x % 3 === 1,
    check: (x, y) => x % 4 === 3 || y === 16 || y === 19,
    calico: (x, y) => (y % 2 ? x % 4 === 1 : x % 4 === 0 || x % 4 === 2) && (y + (x >> 2)) % 3 !== 0,
    flower: (x, y, dir) => BIG[dir](x, y),
    plum: (x, y, dir) => FEW[dir](x, y) === 1,
    leaf: (x, y) => (x + y * 2) % 5 === 0 || (x + y * 2) % 5 === 3 && y === 20,
    petal: (x, y) => (y === 21 ? x % 2 === 0 : y === 20 && x % 4 === 0),
    maple: (x, y) => MAPLE.some(([a, b]) => a === x && b === y),
    hem: (x, y) => y === 20 && x % 2 === 0,
    bunny: (x, y, dir) => { const k = dir === 'right' ? x - 5 : (x - 3) % 5; return k >= 0 && k < 3 && (y === 20 || (y === 19 && k !== 1)); },      // 两只耳朵一张脸
    swallow: (x, y, dir) => { const k = dir === 'right' ? x - 5 : (x - 2) % 6; return k >= 0 && k < 3 && (y === 19 ? k !== 1 : y === 20 && k === 1); },
    stars: (x, y) => (x * 5 + y * 3) % 11 === 0,
    gold: (x, y) => (x * 3 + y * 5) % 7 === 0,
    fu: (x, y, dir) => dir !== 'right' && ((y === 15 || y === 17) && (x === 6 || x === 7) || y === 16 && (x === 5 || x === 8)),
    buttons: (x, y, dir) => (dir === 'down' ? (x === 5 || x === 8) : dir === 'right' && x === 9) && (y === 15 || y === 17),
  };

  // 发型：贴在整张图上的补丁 [起始行, 行...]
  const HAIR = {
    short: { down: null, up: null, right: null },
    long: {
      down: [12, '.h..........k.', '.h..........k.', '.h..........k.', '.h..........k.'],
      up: [12, '..hhhhhhhhkk..', '..hhhhhhhhkk..', '...hhhhhhkk...', '...hhhhhkkk...', '....hhhkkk....'],
      right: [12, '.kk...........', '.kkh..........', '..kkh.........', '..kkk.........'],
    },
    bun: {
      down: [1, '.....hhhh.....', '.....hhhk.....'],
      up: [1, '.....hhhh.....', '.....hhkk.....'],
      right: [1, '...hhhh.......', '...khhh.......'],
    },
    fringe: {
      down: [7, '.hhhhhhhhhhhk.'],
      up: null,
      right: [7, '.khhhhhhhhhss.'],
    },
    // 双髻，扎着头绳（头绳用帽子的颜色）
    twin: {
      down: [0, '.hhh......hhh.', 'hlhhh....hlhhk', 'hhhhk....hhhkk', '.tttt.hh.tttt.', 't..hhhhhhhh..t', '', '', '.hhhhhkhhhhhk.', '.hhhsssssshhk.', '', '', '', '.hh........kk.', '..h........k..'],
      up: [0, '.hhh......hhh.', 'hlhhh....hlhhk', 'hhhhk....hhhkk', '.tttt.hh.tttt.', 't..hhhhhhhh..t', '', '', '', '', '', '', '', '..hhhhhhhhkk..', '...hhhhhhkk...'],
      right: [0, '..hhh.........', '.hlhhh..hhh...', '.hhhhk..hhhk..', '..ttt.hh.tt...', '.t............', '', '', '.khhhhhhhhhhs.', '.khhhhhhssshs.', '', '', '', '.kkhh.........', '..kh..........'],
    },
  };
  // 帽子把两个髻盖住的时候，只留刘海和鬓角
  const LOCKS = {
    down: [7, '.hhhhhkhhhhhk.', '.hhhsssssshhk.', '', '', '', '.hh........kk.', '..h........k..'],
    up: [12, '..hhhhhhhhkk..', '...hhhhhhkk...'],
    right: [7, '.khhhhhhhhhhs.', '.khhhhhhssshs.', '', '', '', '.kkhh.........', '..kh..........'],
  };
  const HAT = {
    straw: [1, '....tttttt....', '...tttttttt...', '...uuuuuuuu...', 'tttttttttttttt', '.uuuuuuuuuuuu.'],
    chef: [0, '....wwwwww....', '...wwwwwwww...', '...wwwwwwwx...', '....wwwwwx....', '...wwwwwwwx...', '...xxxxxxxx...'],
    band: [5, '.tttttttttttt.', '.tuuuuuuuuuut.'],
    cap: [3, '...tttttttt...', '..tttttttttt..', '.tuuuuuuuuuut.'],
    // 邻镇的：缠头、头纱、带护耳的皮帽
    turban: [1, '....tttttt....', '...tttuuttt...', '..ttuutttuut..', '.tttttuuttttt.', '.tuuttttttuut.', '.uttttttttttu.', '..uuuuuuuuuu..'],
    veil: {
      down: [2, '....tttttt....', '...tttttttt...', '..tttttttttt..', '.tttttttttttt.', '.ttuuuuuuuutt.', '.tu........ut.', '.tu........ut.', '.t..........t.', '.t..........t.', '.t..........t.', '.tt........tt.', '.ttt......ttu.', '.tttttttttttu.', '..uttttttttu..'],
      up: [2, '....tttttt....', '...tttttttt...', '..tttttttttt..', '.tttttttttttt.', '.tttttttttttu.', '.tttttttttttu.', '.tttttttttttu.', '.ttttttttttuu.', '.ttttttttttuu.', '.tttttttttuuu.', '.tttttttttuuu.', '..ttttttttuu..', '..tttttttuuu..', '...uuuuuuuu...'],
      right: [2, '....tttttt....', '...tttttttt...', '..tttttttttt..', '.ttttttttttt..', '.tttttttuuuu..', '.ttttttu......', '.tttttu.......', '.tttttu.......', '.tttttu.......', '.ttttttu......', '..tttttt......', '..ttttttt.....', '..tttttttt....', '...uuuuuuu....'],
    },
    fur: {
      down: [1, '....tttttt....', '..tttttttttt..', '.tttttttttttt.', '.tttttttttttt.', 'wwwwwwwwwwwwww', 'wxwwxwwxwwxwww', '.wx........xw.', '.ww........ww.', '.ww........ww.', '.xw........wx.', '..x........x..'],
      up: [1, '....tttttt....', '..tttttttttt..', '.tttttttttttt.', '.tttttttttttt.', 'wwwwwwwwwwwwww', 'wxwwxwwxwwxwww', '.wwwwwwwwwwww.', '.wwxwwwwwwxww.', '.xwwwwwwwwwwx.', '..xxxxxxxxxx..'],
      right: [1, '....tttttt....', '..tttttttttt..', '.tttttttttttt.', '.tttttttttttt.', 'wwwwwwwwwwwwww', 'wxwwxwwxwwxww.', '..wwww........', '..wwww........', '..xwww........', '...xw.........'],
    },
    // 读书人的头巾，后面垂两根飘带
    scholar: {
      down: [1, '.....tttu.....', '...tttttttt...', '..tttttttttu..', '..tttttttttu..', '.uuuuuuuuuuuu.'],
      up: [1, '.....tttu.....', '...tttttttt...', '..tttttttttu..', '..tttttttttu..', '.uuuuuuuuuuuu.', '.....tttt.....', '.....t..t.....', '.....t..t.....', '.....t..t.....', '.....t..t.....', '.....u..u.....'],
      right: [1, '....tttu......', '...tttttttt...', '..tttttttttu..', '..tttttttttu..', '.uuuuuuuuuuuu.', 'tt............', 't.............', 't.............', 't.............', 't.............', 'u.............'],
    },
  };
  const BEARD = {
    down: [11, '...hssssssk...', '..shhhhhhhks..', '...hhhhhhkk...', '....hhhhkk....'],
    up: null,
    right: [11, '........ssh...', '......hhhhhk..', '......hhhhkk..', '.......hhkk...'],
  };

  /** 整身的画（look.suit）：{ pal 自己的颜色, down、up、right 各三帧 }，一帧是 [起始行, 行...]，一直画到脚底。写在晚到的 art/cloth.js，没到以前照上头那几样剪裁凑合。 */
  S.SUIT = {};

  const ROWS = 22, COLS = 14;

  function charPal(look) {
    const skin = PAL.skin[look.skin % PAL.skin.length];
    const hair = PAL.hair[look.hair % PAL.hair.length];
    const shirt = look.shirtColor || PAL.cloth[look.shirt % PAL.cloth.length];
    const pants = look.pantsColor || PAL.pants[look.pants % PAL.pants.length];
    const hat = look.hatColor || PAL.thatch;
    return {
      h: hair, k: C.dim(hair, 0.32), l: C.lit(hair, 0.22), s: skin, d: C.mix(skin, '#e8806a', 0.42), e: PAL.line,
      c: shirt, v: look.shade || C.dim(shirt, 0.26), p: pants, q: C.dim(pants, 0.26), b: C.dim(pants, 0.6),
      w: look.apronColor || '#fff8e8', x: '#d6cfc4', t: hat, u: C.dim(hat, 0.3),
      r: look.trim || C.dim(shirt, 0.26), z: look.sash || C.dim(shirt, 0.26), i: look.print && look.print.ink, I: look.print && (look.print.leaf || shirt), j: look.sleeve,
      f: look.fur || look.trim || C.dim(shirt, 0.26), g: C.dim(look.fur || look.trim || C.dim(shirt, 0.26), 0.18),
      y: look.capeColor, Y: look.capeColor && C.dim(look.capeColor, 0.3), o: look.capeColor && C.lit(look.capeColor, 0.3),
    };
  }

  S.pal = charPal;
  S.PRINT = PRINT;
  function stamp(grid, rows, top) {
    rows.forEach((row, i) => {
      const y = top + i;
      if (y < 0 || y >= ROWS) return;
      for (let x = 0; x < row.length && x < COLS; x++) if (row[x] !== '.') grid[y][x] = row[x];
    });
  }

  /** 把 [x, y] 这几格改成 ch；only 是原来得是哪几种才改。 */
  function dab(grid, cells, ch, only) {
    for (const [x, y] of cells) if (!only || only.includes(grid[y][x])) grid[y][x] = ch;
  }
  const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y]);
  /** 衣裳上的讲究：袖子、滚边、花纹、腰带。 */
  function tailor(grid, look, dir) {
    const side = dir === 'right', wide = look.cut === 'robe' || look.cut === 'coat' || look.cut === 'fairy';
    if (look.sleeve) {                                             // 挽起来，或者另外一个颜色
      const bare = look.sleeve === 'bare';
      const arm = side ? [[7, 15], [7, 16]] : [2, 3, 10, 11].flatMap((x) => [[x, 15], [x, 16]]).concat([[3, 14], [10, 14]]);
      if (bare) dab(grid, side ? [[7, 16]] : [[2, 16], [11, 16]], 's'); else dab(grid, arm, 'j', 'cv');
    }
    if (look.print) {
      const { kind, on } = look.print, ok = (on === 'top' ? 'c' : on === 'skirt' ? 'p' : 'cp');
      for (let y = 14; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const k = ok.includes(grid[y][x]) && +PRINT[kind](x, y, dir);
        if (k) grid[y][x] = k === 2 ? 'I' : 'i';
      }
    }
    if (look.trim && look.cut !== 'fairy') {
      if (dir === 'down') { dab(grid, [[6, 14], [7, 14]], 's'); dab(grid, [[5, 14], [6, 15], [7, 16], [8, 17], [8, 14], [7, 15]], 'r', 'cvi'); }      // 交领：左边压着右边
      else dab(grid, side ? [[9, 14], [8, 15]] : row(14, 5, 8), 'r');
      if (look.sleeve !== 'bare') dab(grid, side ? [[wide ? 6 : 7, 16], [7, 16]] : wide ? [[1, 16], [12, 16]] : [[2, 16], [11, 16]], 'r', 'cvi');
    }
    if (look.trim && look.cut && look.cut !== 'coat' && look.cut !== 'puff') {      // 裙子下摆
      const y = [21, 20].find((k) => grid[k].some((c) => 'pqi'.includes(c)));
      if (y) dab(grid, row(y, 0, COLS - 1), 'r', 'pqi');
    }
    if (look.sash && look.cut !== 'fairy') {
      dab(grid, row(18, side ? 4 : 3, side ? 9 : 10), 'z', 'cvpqi');
      if (dir !== 'up') dab(grid, side ? [[8, 19]] : [[8, 19], [8, 20]], 'z', 'pqibcv'); else dab(grid, [[6, 19], [8, 19], [6, 20], [8, 20]], 'z', 'pqi');
    }
  }
  /** 披上斗篷、蓑衣；迈步的时候底下一行往后一晃。 */
  function drape(grid, look, dir, frame) {
    const art = CAPE[look.cape][dir], rows = art.slice(1);
    if (frame) { const n = rows.length - 1, r = rows[n]; rows[n] = frame === 1 ? r.slice(1) + '.' : '.' + r.slice(0, -1); }
    stamp(grid, rows, art[0]);
  }

  function charFrame(look, dir, frame) {
    const grid = [];
    for (let y = 0; y < ROWS; y++) grid.push(new Array(COLS).fill('.'));
    const [top, under] = CUT[look.cut] || [BODY, LEGS], pin = !look.hat && G.Pins && G.Pins[look.pin], suit = S.SUIT[look.suit];
    stamp(grid, HEAD[dir], 3);
    if (suit) stamp(grid, suit[dir][frame].slice(1), suit[dir][frame][0]);
    else {
      stamp(grid, under[dir][frame], 19);
      stamp(grid, top[dir], 14);
      tailor(grid, look, dir);
      if (look.apron) { stamp(grid, APRON[dir], 14); if (look.cut && dir !== 'up') stamp(grid, [APRON[dir][4]], 19); }
      if (look.cape) drape(grid, look, dir, frame);
    }
    const hair = (pin && pin.cap && look.style === 'twin' ? LOCKS : HAIR[look.style] || HAIR.short)[dir];
    if (hair) stamp(grid, hair.slice(1), hair[0]);
    const hat = look.hat && (HAT[look.hat][dir] || HAT[look.hat]);
    if (hat) stamp(grid, hat.slice(1), hat[0]);
    if (pin && pin[dir]) stamp(grid, pin[dir].slice(1), pin[dir][0]);
    if (look.beard && BEARD[dir]) stamp(grid, BEARD[dir].slice(1), BEARD[dir][0]);
    return out(Px.map(grid.map((r) => r.join('')), Object.assign(charPal(look), suit && suit.pal, pin && pin.pal)));
  }

  // 路人的长相有上千种，画过就全留着会越攒越多。只留最近用过的这么多种，丢了的再来时重画一套
  const KEEP = 240, chars = new Map();
  /** 角色的全部帧：{ down: [站, 迈左, 迈右], up, right, left }，每帧 16 × 24，脚底在 (8, 22)。每次用都来要，别收着不放。 */
  S.char = (look) => {
    const key = JSON.stringify(look), set = chars.get(key) || frames(look);
    chars.delete(key);
    chars.set(key, set);                 // 挪到最后头：刚用过
    if (chars.size > KEEP) chars.delete(chars.keys().next().value);
    return set;
  };
  /** 衣裳的画晚到了一步：存着的都重画。 */
  S.sew = (suits) => { G.join(S.SUIT, suits); chars.clear(); };
  /** 孩子的身量（look.small）：头还是那么大，身子抽掉三行，脚底不动。 */
  const short = (c) => { const b = Px.brush(16, 24); b.g.drawImage(c, 0, 0, 16, 17, 0, 3, 16, 17); b.g.drawImage(c, 0, 20, 16, 4, 0, 20, 16, 4); return b.c; };
  function frames(look) {
    const out = {};
    for (const dir of ['down', 'up', 'right']) out[dir] = [0, 1, 2].map((f) => (look.small ? short(charFrame(look, dir, f)) : charFrame(look, dir, f)));
    out.left = out.right.map(Px.flipX);
    return out;
  }
  S.CHAR_AX = 8;
  S.CHAR_AY = 22;

  const STYLES = ['short', 'long', 'bun', 'fringe'];
  /** 由一个整数种子得到固定的随机外观。 */
  S.look = (seed) => S.CAST[seed] || S.plain(seed);
  /** 没名没姓的路人。 */
  S.plain = (seed) => {
    const r = (n, salt) => Math.floor(G.hash2(seed * 7919 + salt * 104729, seed * 31 + salt * 977) * n);
    return { skin: r(4, 1), hair: r(PAL.hair.length, 2), style: STYLES[r(4, 3)], shirt: r(PAL.cloth.length, 4), pants: r(PAL.pants.length, 5) };
  };
  // 女主阿渔；换上他捎来的料子裁的新衣裳以后，是另一身
  const HER = { skin: 0, hair: 0, style: 'twin', shirtColor: '#f6b25a', pantsColor: '#c94f48', cut: 'dress', apron: true, hatColor: '#e2483a' };
  const HERS = (S.HERS = [HER, Object.assign({}, HER, { shirtColor: '#fbe3d6', pantsColor: '#4f9d93' })]);
  /** 女主现在的样子：衣裳盖在平常那身上，见 G.CLOTHES；头饰见 G.HATS，画在 art/wear.js。 */
  S.her = (s, on) => (on ? S.dressed(s, on[0], on[1]) : S.dressed(s, s.bazaar.wear, s.wear.hat));      // on 是 [衣裳, 头饰]，不写是眼下这身
  const worn = {};
  S.dressed = (s, id, hat) => {
    const base = s.tale.met.porter ? 1 : 0;
    if (!id && !hat) return HERS[base];
    const key = [base, id, hat || ''].join('|');
    return worn[key] || (worn[key] = Object.assign({}, HERS[base], id && G.CLOTHES[id] && G.CLOTHES[id].look, hat && { pin: hat }));
  };
  /** 阿舟：青衫、方巾。 */
  S.ZHOU = { skin: 0, hair: 1, style: 'short', shirtColor: '#6f9fc4', pantsColor: '#5b88ae', cut: 'robe', hat: 'scholar', hatColor: '#4a4258' };
  /** 阿舟现在的样子，(s, on)：on 是 [衣裳, 帽子, 手里]（见 G.HIS），后头还能跟着背的、拎的（G.KIT 里的书箱、提灯、食盒），不写是眼下这身。帽子和手里拿的画在 art/zhouicons.js。 */
  S.him = (s, on) => {
    const [id, hat, hold, ...bag] = on || G.Zhou.on(s), key = ['him', id, hat, hold].concat(bag).join('|');
    return key === 'him|||' ? S.ZHOU : worn[key] || (worn[key] = Object.assign({}, S.ZHOU, id && G.HIS[id] && G.HIS[id].look, hat && G.HIS[hat] && { hat: '', pin: hat }, hold && G.HIS[hold] && { hold }, bag.length && { bag }));
  };
  // 有名有姓的人，不管在哪儿都是同一副模样（按种子认）
  S.CAST = {
    131: { skin: 2, hair: 4, style: 'short', shirtColor: '#8a6a4a', pants: 1, hat: 'straw', beard: true },                                        // 老周
    412: { skin: 1, hair: 4, style: 'bun', shirtColor: '#7f9a6a', pants: 1, beard: true },                                                         // 卖伞的老伯
    233: { skin: 1, hair: 0, style: 'short', shirtColor: '#8b6fc0', pantsColor: '#76599f', cut: 'robe', hat: 'cap', hatColor: '#5a3f7a' },         // 京城来的客商
    77: { skin: 0, hair: 1, style: 'short', shirtColor: '#c9b48a', pantsColor: '#a8926a', cut: 'robe', hat: 'scholar', hatColor: '#4a4258' },      // 落第的书生
    640: { skin: 2, hair: 1, style: 'short', shirtColor: '#d9a45a', pants: 3, hat: 'band', hatColor: '#4f7fb0' },                                  // 送书箱的脚夫
    524: { skin: 2, hair: 1, style: 'short', shirtColor: '#e08a3a', pantsColor: '#5a4a6a', hat: 'straw' },                                         // 行商小满，月牙镇人
    879: { skin: 0, hair: 1, style: 'bun', shirtColor: '#9a5a9c', pantsColor: '#f0c4cc', cut: 'dress' },                                            // 食客云姐
    903: { skin: 1, hair: 4, style: 'short', shirtColor: '#a8b47a', pantsColor: '#7f8a58', cut: 'robe', hat: 'cap', hatColor: '#5f6f48', beard: true },      // 老何，编竹器的
    904: { skin: 1, hair: 1, style: 'short', shirtColor: '#6f8fc0', pantsColor: '#46587a', hat: 'fur', hatColor: '#4f6a58' },                       // 阿岭，云顶镇人
  };
  S.OLD_ZHOU = S.CAST[131];
  S.MERCHANT = { skin: 1, hair: 4, style: 'short', shirt: 3, pants: 1, hat: 'straw' };
  S.BOATMAN = { skin: 2, hair: 1, style: 'short', shirt: 5, pants: 2, hat: 'straw' };
  /** 上班的居民换上工作服。 */
  S.jobLook = (look, job) => {
    if (job === 'fisher') return Object.assign({}, look, { hat: 'straw' });
    if (job === 'chef') return Object.assign({}, look, { hat: 'chef', shirtColor: '#f4ead2', apron: true });
    if (job === 'waiter') return Object.assign({}, look, { apron: true, shirtColor: '#4f5a70' });
    if (job === 'page') return Object.assign({}, look, { hat: 'cap', hatColor: '#c8553d', shirtColor: '#7a9a6a', apron: true });
    if (job === 'laborer') return Object.assign({}, look, { hat: 'band', hatColor: '#5a86c8', shirtColor: '#b98952' });
    if (job === 'farmer') return Object.assign({}, look, { hat: 'straw', shirtColor: '#6f9a5a', apron: true });
    if (job === 'builder') return Object.assign({}, look, { hat: 'band', hatColor: '#d8604a', shirtColor: '#5a7f96', apron: true });
    if (job === 'bather') return Object.assign({}, look, { hat: 'band', hatColor: '#ffffff', shirtColor: '#33597f', pantsColor: '#28405e' });
    if (job === 'sailor') return Object.assign({}, look, { hat: 'band', hatColor: '#3f9a92', shirtColor: '#e8dcc0', sash: '#c8553d', sleeve: 'bare' });
    return look;
  };

  // =====================================================================
  // 鱼：俯视，按朝向逐像素生成（16 个方向 × 2 帧摆尾）。
  // =====================================================================
  const FISH_ART = {                      // stripe 背上一条，bars 横着一道一道，gills 鳃边两道
    crucian: { W: 2.3, back: '#66784f', side: '#a9b888', tail: '#7f8c62' },
    shrimp: { W: 1.5, back: '#ee9a86', side: '#f9cdbd', tail: '#f3b3a0', feelers: '#f3b3a0' },
    carp: { W: 3.0, back: '#e2772b', side: '#f4aa55', tail: '#f08a3a', patch: '#fff2dc' },
    bass: { W: 2.8, back: '#47734f', side: '#8fb07c', tail: '#5f8a5f', stripe: '#33553c' },
    catfish: { W: 3.4, back: '#54463d', side: '#806c5a', tail: '#62524a', peak: 0.74, feelers: '#3f332e' },
    trout: { W: 2.6, back: '#e6b232', side: '#f8e08a', tail: '#f0c85a', patch: '#fff6c8' },
    sardine: { W: 1.7, back: '#55799f', side: '#d2dfec', tail: '#7f9ab8' },
    bream: { W: 3.7, back: '#dd5d77', side: '#f4a3ae', tail: '#e87a8e' },
    squid: { W: 2.5, back: '#f6eaf2', side: '#e3b4cc', tail: '#d99cbb', squid: true },
    tuna: { W: 3.5, back: '#2c4a78', side: '#8aa8c8', tail: '#3a5a8a', fork: true, patch: '#f2c84a' },
    lobster: { W: 2.3, back: '#c63f38', side: '#e2655a', tail: '#d45048', claws: true, feelers: '#e2655a' },
    loach: { W: 1.4, back: '#8f8a86', side: '#e6e2da', tail: '#b4aca4', stripe: '#a59a8c', feelers: '#6f665e' },
    char: { W: 2.6, back: '#5b7f9c', side: '#f3d3cf', tail: '#e2836f', stripe: '#6f93ad' },
    // 海货，见 places/sea.js：whip 尾巴拖得细长，wings 张着翅膀，spots 一身斑点，bill 长嘴，sail 背上竖着帆，spiny 圆滚滚一身刺
    hairtail: { W: 1.5, back: '#a9bfd8', side: '#f2f8ff', tail: '#c4d4e6', whip: true },
    croaker: { W: 2.8, back: '#d8962a', side: '#ffe07a', tail: '#f0b23c' },
    flyfish: { W: 1.8, back: '#3a68a8', side: '#d4e8f6', tail: '#5a88bc', fork: true, wings: '#a8dcf2' },
    urchin: { W: 3.2, back: '#5a3a72', side: '#8a62a8', tail: '#b492cc', spiny: true },
    grouper: { W: 4.2, back: '#a8523a', side: '#dc9468', tail: '#b8623f', peak: 0.66, spots: '#ffdcae' },
    sailfish: { W: 2.7, back: '#2a4a8c', side: '#a4c6e4', tail: '#35589a', fork: true, peak: 0.56, bill: '#8ea6cc', sail: '#4f86d8' },
  };
  S.FISH_ART = FISH_ART;
  const rgb = C.hex2rgb;

  /** 俯视的鱼。ang 是朝向弧度，frame 0/1 摆尾，scale 给图标放大用。 */
  function fishTop(sp, ang, frame, scale) {
    const art = FISH_ART[sp];
    const k = scale || 1;
    const L = G.FISH[sp].len * k, half = L / 2, W = art.W * k;
    const size = Math.ceil(L + 8 * k);
    const cx = size / 2, cy = size / 2;
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const wag = (frame ? 1 : -1) * 1.5 * k;
    const peak = art.peak || 0.62;
    const back = rgb(art.back), side = rgb(art.side), tail = rgb(art.tail);
    const edge = rgb(C.dim(art.side, 0.38)), eye = rgb(PAL.line);
    const patch = art.patch ? rgb(art.patch) : null, stripe = art.stripe ? rgb(art.stripe) : null;
    const feel = art.feelers ? rgb(art.feelers) : null;
    const more = { wings: art.wings && rgb(art.wings), spots: art.spots && rgb(art.spots), bill: art.bill && rgb(art.bill), sail: art.sail && rgb(art.sail), bars: art.bars && rgb(art.bars), gills: art.gills && rgb(art.gills) };
    if (art.spiny) return Px.gen(size, size, (x, y) => {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + ang;
      if (r <= W) return r < W * 0.45 && dx + dy < 0 ? tail : dx + dy < W * 0.5 ? side : back;
      return r <= half + 0.9 * k && Math.cos(a * 9 + (frame ? 0.9 : 0)) > (r - W) / (half + k - W) - 0.1 ? (r > half - 0.4 * k ? tail : back) : null;
    });
    return Px.gen(size, size, (x, y) => {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const u = dx * cos + dy * sin;
      let v = -dx * sin + dy * cos;
      const t = (u + half) / (art.bill ? L * 0.86 : L);                 // 0 = 尾尖，1 = 嘴
      if (more.sail && Math.abs(cos) > 0.2) {                           // 背上那张帆是竖着的：往屏幕上头长
        const z = dx * sin / cos - dy, at = (dx / cos + half) / L, tall = at > 0.26 && at < 0.68 ? 6.4 * k * Math.pow(Math.sin((at - 0.26) / 0.42 * Math.PI), 0.6) * Math.min(1, 0.55 + at) : 0;
        if (z > 0.6 * k && z <= tall) return z > tall - k ? side : Math.floor(at * L / 1.7 + 40) % 2 ? more.sail : back;
      }
      if (art.whip) {                                                   // 一条长带子，尾巴收成一根线
        const q = Math.abs(v - Math.sin(t * 8 + (frame ? 3.1 : 0)) * 1.2 * k * (1.05 - t)), w = t > 0.84 ? W * Math.sqrt(Math.max(0, (1.02 - t) / 0.18)) : Math.max(0.55 * k, W * Math.min(1, t * 1.8 + 0.08));
        if (t < 0 || t > 1.02 || q > w) return null;
        return t > 0.84 && t < 0.93 && q > w * 0.4 ? eye : q < w * 0.5 ? side : t < 0.2 ? tail : back;
      }
      if (t < 0.5) { const b = (0.5 - t) * 2; v -= b * b * wag; }
      const av = Math.abs(v);

      if (art.squid) {
        if (t >= 0.42 && t <= 1) {
          let w = W * Math.min(1, (1.02 - t) / 0.3);
          if (t > 0.72 && t < 0.92) w += 1.3 * k;                       // 肉鳍
          if (av <= w) {
            if (t < 0.52 && av > w * 0.35 && av < w * 0.85) return eye;
            return av > w - 0.8 * k ? side : back;
          }
        } else if (t >= 0 && t < 0.42) {
          for (const v0 of [-1.5 * k, 0, 1.5 * k]) {
            const wave = Math.sin(t * 22 + v0 + (frame ? 2 : 0)) * 0.7 * k;
            if (Math.abs(v - v0 - wave) < 0.6 * k) return tail;
          }
        }
        return null;
      }

      if (t >= 0.2 && t <= 1.01) {
        const kk = (t - peak) / (t < peak ? peak - 0.16 : 1.02 - peak);
        const w = W * Math.sqrt(Math.max(0, 1 - kk * kk));
        if (w > 0.25 && av <= w) {
          if (t > 0.8 && t < 0.92 && av > w * 0.4 && w > 1.1 * k) return eye;
          if (patch && t > 0.36 && t < 0.56 && av < w * 0.75) return patch;
          if (more.spots && t < 0.8 && av < w - 0.8 * k && G.hash2(Math.floor(u / (1.6 * k)) + 50, Math.floor(v / (1.4 * k)) + 50) < 0.3) return more.spots;
          if (more.gills && t > 0.64 && t < 0.76 && av > w * 0.45) return more.gills;      // 鳃边两道亮的
          if (more.bars && t > 0.24 && t < 0.79 && (t - 0.24) % 0.115 < 0.06) return more.bars;
          if (av < w * 0.42) return stripe && t < 0.8 ? stripe : back;
          if (av > w - 0.85 * k && w > 1.6 * k) return edge;
          return stripe ? side : (av < w * 0.7 ? C_mid(back, side) : side);
        }
      }
      if (t >= -0.02 && t < 0.3) {                                      // 尾鳍
        const f = 1 - t / 0.3;
        const tw = W * (art.fork ? 1.3 : 0.95) * f + 0.45 * k;
        if (av <= tw && (!art.fork || av >= tw * 0.45 * f)) return tail;
      }
      if (art.claws) {                                                  // 一对大钳
        const cu = u - (half - 1.2 * k), cv = av - (W + 1.3 * k);
        if (cu * cu + cv * cv <= 2.6 * k * k) return back;
        if (u > half * 0.2 && u < half - 1 && Math.abs(av - (W + 0.6 * k)) < 0.55 * k) return side;
      }
      if (more.wings && av > W * 0.6 && av < 6.2 * k) {                  // 张开的一对翅膀，往后掠
        const lead = half * 0.46 - av * 0.42;
        if (u < lead && u > lead - Math.max(1.2 * k, 3.6 * k - av * 0.3)) return u > lead - 0.9 * k || av > 5.4 * k ? side : more.wings;
      }
      if (more.bill && t > 0.96 && t < 1.27 && av < 0.62 * k) return more.bill;      // 长嘴
      if (feel && u > half - 0.5 && u < half + 3 * k) {                  // 触须
        const spread = W * 0.6 + (u - half) * 0.55;
        if (Math.abs(av - spread) < 0.5 * k) return feel;
      }
      return null;
    });
  }
  function C_mid(a, b) { return [(a[0] + b[0]) >> 1, (a[1] + b[1]) >> 1, (a[2] + b[2]) >> 1]; }

  S.ANGLES = 16;
  const swim = (size) => (sp, ang, frame) => {
    const n = S.ANGLES, i = G.wrap(Math.round(ang / (Math.PI * 2 / n)), n);
    return memo(`fish${size}:${sp}:${i}:${frame ? 1 : 0}`, () => fishTop(sp, i * Math.PI * 2 / n, frame ? 1 : 0, size));
  };
  /** 水里游的鱼：ang 弧度，frame 0/1。返回正方形画布，中心对齐鱼的位置。Giant 是大个头，大一圈。 */
  S.fish = swim(1);
  S.fishGiant = swim(1.65);
  /** 放大的鱼（图标用）。 */
  S.fishBig = (sp, scale) => memo(`fishBig:${sp}:${scale}`, () => out(fishTop(sp, -0.5, 0, scale)));

  // ---- 沙滩上的螃蟹和蛤蜊 ----
  const CRAB = [
    ['.r.......r.', 'rr.......rr', '.r.rrrrr.r.', '..rrrrrrr..', '.rrwrrrwrr.', '..rsrrrsr..', '.s.s.s.s.s.'],
    ['rr.......rr', '.r.......r.', '.r.rrrrr.r.', '..rrrrrrr..', '.rrwrrrwrr.', '..rsrrrsr..', '..s.s.s.s..'],
  ];
  const CLAM = ['..wwww..', '.wpwpww.', 'wpwpwpww', 'wwpwpwpw', '.xxxxxx.'];
  S.crab = (frame) => memo('crab:' + (frame ? 1 : 0), () => out(Px.map(CRAB[frame ? 1 : 0], { r: '#e2603a', s: '#b8452c', w: '#fff8e8' })));
  S.clam = () => memo('clam', () => out(Px.map(CLAM, { w: '#f6ead6', p: '#d6aec4', x: '#cdb9a2' })));
  /** 沙滩上的大个头：整个放大一倍。 */
  S.shellGiant = (sp, frame) => memo(`shell:${sp}:${frame ? 1 : 0}`, () => Px.scale(sp === 'clam' ? S.clam() : S.crab(frame), 2));

  /** 清空缓存（调试用）。 */
  Px.onLost(() => { chars.clear(); memo.clear(); });      // 刚来的人还没留底稿
})(globalThis.G = globalThis.G || {});
