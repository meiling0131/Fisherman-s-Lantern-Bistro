// 衣裳、头饰的图标，头饰戴在头上的样子，还有猫。图标用 G.Icons.define 添，名字别和 icons.js 里的重：衣裳是 suit_编号，头饰是 hat_编号。
(function (G) {
  'use strict';

  const I = G.Icons;

  // =====================================================================
  // 头饰戴在头上：贴在小人那张 14 × 22 的图上，[起始行, 行...]，数字对应 pal 里的颜色，. 不动。
  // 小人见 sprites.js：两个髻在 0–2 行的两边，头绳在第 3 行，刘海在第 7 行。cap 是整顶的帽子，把髻收进去。
  // =====================================================================
  G.Pins = {
    fishbone: {
      pal: { 0: '#fffaf0', 1: '#d8cede', 2: '#3a2434' },
      down: [1, '..0..0.0..000.', '..00.0.0.00020', '...00000000000', '..00.0.0.00001', '..0..0.0..000.'],
      up: [1, '.000..0.0..0..', '02000.0.0.00..', '00000000000...', '10000.0.0.00..', '.000..0.0..0..'],
      right: [1, '..0..0.0..000.', '..00.0.0.00020', '...00000000000', '..00.0.0.00001', '..0..0.0..000.'],
    },
    bow: {
      pal: { 0: '#e8404a', 1: '#b02432', 2: '#ff8a86' },
      down: [0, '...00....00...', '...020..020...', '...00011000...', '...00.11.00...', '...0......0...'],
      up: [0, '...00....00...', '...020..020...', '...00011000...', '...00.11.00...', '...0......0...'],
      right: [1, '....00..00....', '....0200020...', '....00110.....', '....0.11......'],
    },
    wreath: {
      pal: { 0: '#8fd468', 1: '#4f9a46', 2: '#fff3a8' },
      down: [2, '..0........0..', '01.1001001.010', '10010110100101', '.011002101100.', '..0..2..0..0..'],
      up: [2, '..0........0..', '01.1001001.010', '10010110100101', '.011001101100.', '..0..0..0..0..'],
      right: [2, '...0.....0....', '.01.10010010..', '.1001011010010', '..01100210011.', '...0..2..0....'],
    },
    douli: {
      cap: true, pal: { 0: '#ecca74', 1: '#cfa24e', 2: '#9c7434', 3: '#c8553d' },
      down: [0, '......30......', '.....0010.....', '....001010....', '..0010101011..', '00101010101011', '.222222222222.'],
      up: [0, '......30......', '.....0010.....', '....001010....', '..0010101011..', '00101010101011', '.222222222222.'],
      right: [0, '......30......', '.....0010.....', '....001010....', '..0010101011..', '00101010101011', '.222222222222.'],
    },
    leaf: {
      pal: { 0: '#ee5a2c', 1: '#b8321e', 2: '#ffb04a' },
      down: [1, '...........0..', '.........0.0.0', '..........0200', '.........00200', '..........010.', '...........1..'],
      up: [1, '..0...........', '0.0.0.........', '0020..........', '00200.........', '.010..........', '..1...........'],
      right: [1, '....0.........', '..0.0.0.......', '...0200.......', '..00200.......', '...010........', '....1.........'],
    },
    guihua: {
      pal: { 0: '#ffd04a', 1: '#fff0a0', 2: '#4f9a46', 3: '#3a7a3a' },
      down: [2, '.........2.0..', '.........20102', '........200100', '.........30103', '..........3.0.'],
      up: [2, '..0.2.........', '20102.........', '001002........', '30103.........', '.0.3..........'],
      right: [2, '..2.0.........', '..20102.......', '.200100.......', '..30103.......', '....3.0.......'],
    },
    heye: {
      cap: true, pal: { 0: '#66bd5c', 1: '#469044', 2: '#a4e088', 3: '#357038', 4: '#dff6ff' },
      down: [0, '.....33.......', '...0022000....', '.001022010000.', '01002200200100', '00010420020010', '10000200002000', '30.0003000.300', '3...33.03...03'],
      up: [0, '.......33.....', '....0002200...', '.000010220100.', '00100200220010', '01002002001000', '00020000200001', '003.0003000.03', '30...30.33...3'],
      right: [0, '.....33.......', '...0022000....', '.001022010000.', '01002200200100', '00010420020010', '10000200002000', '30.0003000.300', '3...33.03...03'],
    },
    shell: {
      pal: { 0: '#fff3e6', 1: '#f7a9b4', 2: '#e07f95' },
      down: [4, '..0........0..', '0010......0100', '01010....01010', '.222......222.'],
      up: [4, '..0........0..', '0010......0100', '01010....01010', '.222......222.'],
      right: [4, '....0.........', '..00100.......', '..01010.......', '...222........'],
    },
    jade: {
      pal: { 0: '#5fcf9a', 1: '#c8f4dc', 2: '#2f8f68' },
      down: [0, '............00', '...........010', '..........020.', '.........02...', '.......00.....'],
      up: [0, '00............', '010...........', '.020..........', '...20.........', '.....00.......'],
      right: [0, '00............', '010...........', '.020..........', '...20.........', '.....00.......'],
    },
    taohua: {
      pal: { 0: '#ff9ab4', 1: '#ffd6e0', 2: '#e8557a', 3: '#7a4c2c' },
      down: [1, '..........00..', '.......3.0120.', '.....0.330220.', '....020.3.00..', '.....0........'],
      up: [1, '..00..........', '.0210.3.......', '.022033.0.....', '..00.3.020....', '........0.....'],
      right: [1, '..00..........', '.0120.3.......', '.022033.0.....', '..00.3.020....', '........0.....'],
    },
    meihua: {
      pal: { 0: '#e2364e', 1: '#ffd24a', 2: '#ff7a86', 3: '#5a3a2c' },
      down: [0, '..........0...', '.....0...010..', '....010.330...', '..0..033......', '.010.3........', '..0...........'],
      up: [0, '...0..........', '..010...0.....', '...033.010....', '......330..0..', '........3.010.', '...........0..'],
      right: [0, '...0..........', '..010...0.....', '...033.010....', '......330..0..', '........3.010.', '...........0..'],
    },
    lamps: {
      pal: { 0: '#ee3e2c', 1: '#ff8a4a', 2: '#ffd04a', 3: '#b8281e' },
      down: [4, '2............2', '222........222', '010........010', '010........010', '222........222', '.2..........2.'],
      up: [4, '2............2', '222........222', '010........010', '010........010', '222........222', '.2..........2.'],
      right: [4, '...2..........', '..222.........', '..010.........', '..010.........', '..222.........', '...2..........'],
    },
    tiger: {
      cap: true, pal: { 0: '#ffae3a', 1: '#ff8a8a', 2: '#4a2a30', 3: '#fff8e8', 4: '#e07a20' },
      down: [0, '.000......000.', '01100000000110', '01000222200010', '.000002200000.', '.002022220200.', '00200000000200', '.033300003330.', '33..........33', '3............3'],
      up: [0, '.000......000.', '00000000000000', '00000000000000', '.000222222000.', '.000000000000.', '.000222222000.', '.000000000000.', '.000022220000.', '.400000000004.', '..4444444444..'],
      right: [0, '..000...000...', '.01100000110..', '.01000222010..', '.0002000222...', '.00020000200..', '.0200200000003', '.0002000003333', '.0200233333...', '.000033.......', '..4433........'],
    },
    bunny: {
      cap: true, pal: { 0: '#fffaf4', 1: '#ffb0c0', 2: '#d8cede' },
      down: [0, '..00......000.', '..010....01100', '..010...010.00', '.00100000100..', '.000000000000.', '00000000000000', '02000000000020', '02..........20', '00..........00', '.0..........0.'],
      up: [0, '.000......00..', '00000....000..', '00.000...000..', '..0000000000..', '.000000000000.', '00000000000000', '00000000000000', '00000000000000', '.000002200000.', '..0000220000..'],
      right: [0, '...00..000....', '...010.0110...', '...010.01000..', '..001000100...', '.00000000000..', '.000000000000.', '.000000000002.', '.000000.......', '.00000........', '..0020........'],
    },
    catears: {
      cap: true, pal: { 0: '#f0a040', 1: '#ffb0c0', 2: '#c87428' },
      down: [0, '..0........0..', '.000......000.', '.0110....0110.', '01110....01110', '.222222222222.'],
      up: [0, '..0........0..', '.000......000.', '.0000....0000.', '00000....00000', '.222222222222.'],
      right: [0, '...0....0.....', '..000..000....', '..0110.0110...', '.01110.01110..', '..2222222222..'],
    },
    buyao: {
      pal: { 0: '#ffd04a', 1: '#fff0a0', 2: '#e2483a', 3: '#c8902a' },
      down: [0, '.........00...', '........01100.', '.........00020', '..........3.0.', '...........0.0', '...........2.0', '...........0.2', '...........2..'],
      up: [0, '...00.........', '.00110........', '02000.........', '.0.3..........', '0.0...........', '0.2...........', '2.0...........', '..2...........'],
      right: [0, '...00.........', '.00110........', '02000.........', '.0.3..........', '0.0...........', '0.2...........', '2.0...........', '..2...........'],
    },
    phoenix: {
      cap: true, pal: { 0: '#ffd04a', 1: '#fff3b0', 2: '#e2362e', 3: '#c8902a', 4: '#4aa3d8' },
      down: [0, '......00......', '..0..0220..0..', '.000012210000.', '.002001100200.', '00400200200400', '30303033030303', '0............0', '2............2', '0............0', '2............2', '0............0'],
      up: [0, '......00......', '..0..0000..0..', '.000000000000.', '.003003300300.', '00000000000000', '33333333333333', '0............0', '2............2', '0............0', '2............2', '0............0'],
      right: [0, '.......00.....', '..0...0220....', '.000001221000.', '.002002110200.', '00400200200400', '.3030303303030', '...0..........', '...2..........', '...0..........', '...2..........', '...0..........'],
    },
  };

  // =====================================================================
  // 图标：衣裳按各自的 look 裁一件平铺的；头饰就用戴在头上的那几格，两边对称的另画。
  // 字符和小人身上的一样，见 sprites.js 的字符表。
  // =====================================================================
  const S = G.Sprites;
  const TOP = {
    plain: ['....cc..cc....', '...cccssccc...', '..ccccccccvv..', '.ccccccccccvv.', '.cc.cccccc.vv.', '.cc.cccccc.vv.', '.ss.cccccv.ss.', '....cccccv....'],
    bare: ['....cc..cc....', '...cccssccc...', '..ccccccccvv..', '.ccccccccccvv.', '.cc.cccccc.vv.', '.ss.cccccc.ss.', '.ss.cccccv.ss.', '....cccccv....'],
    wide: ['....cc..cc....', '...cccssccc...', '..ccccccccvv..', '.ccccccccccvv.', 'cccccccccccvvv', 'ccc.cccccc.vvv', 'ccc.cccccc.vvv', 'rrr.zzzzzz.rrr'],
    coat: ['....ffffff....', '...ccffffcc...', '.cccccccccccv.', 'cccccccccccccv', 'ccccccccccccvv', 'ccc.cccccc.vvv', 'fff.cccccc.fff', '...cccccccv...'],
  };
  const UNDER = {
    pants: ['...ppppppqq...', '...ppppppqq...', '...ppp..pqq...', '...ppp..pqq...', '...ppp..pqq...', '...bbb..bbb...'],
    skirt: ['...ppppppqq...', '...ppppppqq...', '..ppppppppqq..', '..ppppppppqq..', '..ppppppppqq..', '..rrrrrrrrrr..'],
    gown: ['...ppppppqq...', '..ppppppppqq..', '..ppppppppqq..', '.ppppppppppqq.', '.ppppppppppqq.', '.rrrrrrrrrrrr.'],
    puff: ['...ppppppqq...', '.ppppppppppqq.', 'ppppppppppppqq', 'ppppppppppppqq', '.ppppppppppqq.', '...rrrrrrrr...'],
    coat: ['..ccccccccvv..', '..ccccccccvv..', '..ccccccccvv..', '..ffffffffff..', '...ppp..pqq...', '...bbb..bbb...'],
  };
  const DRAPE = {
    straw: ['.....yyyy.....', '....oyyyyY....', '...oyyYyyyY...', '..oyYyyYyyYY..', '..YyYyYyYyYY..', '.oyyyYyyyYyyY.', '.oyYyyyYyyyYY.', '.YyYyYyYyYyYY.', 'oyyyYyyyYyyyYY', 'oyYyyyYyyyYyyY', 'YyYyYyYyYyYyYY', 'Y.YY.YY.YY.YY.', '....pp..qq....', '....bb..bb....'],
    cloak: ['....ffffff....', '...ffffffff...', '..offfzzfffY..', '..oyyyz.zyyY..', '.oyyyy..yyyyY.', '.oyyyy..yyyyY.', '.oyyyy..yyyyY.', 'oyyyyy..yyyyyY', 'oyyyyc..cyyyyY', 'oyyyyc..cyyyyY', 'oyyyycccpyyyyY', 'oyyyypppqyyyyY', 'oyyyypppqyyyyY', 'YYYYYpppqYYYYY'],
  };
  /** 一件平铺着的衣裳，14 × 14 的字符。 */
  function garment(look) {
    if (look.cape) return DRAPE[look.cape];
    const cut = look.cut, wide = cut === 'robe' || cut === 'fairy';
    const top = TOP[cut === 'coat' ? 'coat' : wide ? 'wide' : look.sleeve === 'bare' ? 'bare' : 'plain'];
    const under = UNDER[cut === 'coat' ? 'coat' : cut === 'gown' || cut === 'fairy' ? 'gown' : cut === 'puff' ? 'puff' : cut ? 'skirt' : 'pants'];
    const g = top.concat(under).map((r) => r.split(''));
    if (look.sash) for (let x = 3; x < 11; x++) if ('cvz'.includes(g[7][x])) g[7][x] = 'z';
    if (look.sleeve && look.sleeve !== 'bare') for (let y = 2; y < 7; y++) for (const x of [1, 2, 11, 12]) if ('cv'.includes(g[y][x])) g[y][x] = 'j';
    if (!look.trim) for (const row of g) for (let x = 0; x < 14; x++) if (row[x] === 'r') row[x] = row === g[13] ? 'q' : 'v';
    if (look.trim) for (const [x, y] of [[5, 1], [6, 2], [8, 1], [7, 2]]) g[y][x] = 'r';
    if (look.print) {
      const { kind, on } = look.print, ok = on === 'top' ? 'c' : on === 'skirt' ? 'p' : 'cp';
      for (let y = 2; y < 14; y++) for (let x = 0; x < 14; x++) if (ok.includes(g[y][x])) { const k = +S.PRINT[kind](x, kind === 'petal' || kind === 'hem' || kind === 'maple' ? y + 8 : y + (y < 8 ? 12 : 10), 'down'); if (k) g[y][x] = k === 2 ? 'I' : 'i'; }
    }
    return g;
  }
  const paint = (rows, pal) => (b) => b.each((x, y) => (rows[y] && rows[y][x] && rows[y][x] !== '.' && pal[rows[y][x]]) || null);
  for (const id of Object.keys(G.CLOTHES)) {
    const look = Object.assign({}, S.HERS[0], G.CLOTHES[id].look);
    I.define('suit_' + id, paint(garment(look), Object.assign(S.pal(look), { s: '#8a5a48' })));      // 领口里头是影子
  }
  // 单看不好认、或者左右各一只的，另画一张
  const LONE = {
    shell: ['......00......', '.....0110.....', '...00100100...', '..0110110110..', '.001011010010.', '.010010010010.', '00100100100100', '01001001001001', '00100100100100', '.010010010010.', '..0100100100..', '...00100100...', '....222222....', '...22222222...'],
    lamps: ['......22......', '......22......', '....222222....', '...33333333...', '..3010101003..', '.300101010003.', '.300101010003.', '.300101010003.', '..3010101003..', '...33333333...', '....222222....', '......22......', '.....2.2.2....', '.....2.2.2....'],
    jade: ['...........00.', '..........0110', '.........01100', '.........0002.', '........002...', '.......002....', '......002.....', '.....002......', '....002.......', '...002........', '..002.........', '.002..........', '.02...........', '..............'],
    fishbone: ['..............', '..............', '0.......0000..', '00.0.0.000000.', '.00.0.00002000', '..000000000000', '.00.0.00000000', '00.0.0.0000001', '0.......00011.', '..............', '..............'],
  };
  /** 去掉四边的空行空列，居中摆进 14 × 14。 */
  function centre(rows) {
    const h = rows.length, xs = [], ys = [];
    rows.forEach((r, y) => r.split('').forEach((ch, x) => { if (ch !== '.') { xs.push(x); ys.push(y); } }));
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, t = Math.max(...ys) - y0 + 1, dx = (14 - w) >> 1, dy = (14 - t) >> 1;
    return Array.from({ length: 14 }, (_, y) => Array.from({ length: 14 }, (_q, x) => { const r = y - dy + y0, c = x - dx + x0; return r >= 0 && r < h && c >= x0 && c < x0 + w ? rows[r][c] || '.' : '.'; }));
  }
  /** 一朵五瓣的花：四边和中间。 */
  const bloom = (b, x, y, r, petal, light, heart) => {
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.4; b.ell(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.78, r * 0.78, i % 2 ? petal : light); }
    b.ell(x, y, r * 0.5, r * 0.5, heart);
  };
  const DRAWN = {
    bow: (b) => { b.ell(3.4, 5.5, 3.4, 4, '#e8404a').ell(10.6, 5.5, 3.4, 4, '#e8404a').ell(3, 4.6, 1.6, 1.8, '#ff8a86').ell(11, 4.6, 1.6, 1.8, '#ff8a86').line(6, 7, 3, 12, '#e8404a').line(5, 8, 3, 12, '#b02432').line(7, 7, 10, 12, '#e8404a').line(8, 8, 10, 12, '#b02432').r(5, 4, 4, 4, '#b02432').r(6, 5, 2, 2, '#ff8a86'); },
    guihua: (b) => {
      b.ell(3.5, 10, 3.4, 1.8, '#4f9a46').ell(11, 9, 2.8, 1.8, '#3a7a3a').line(1, 11, 7, 7, '#3a7a3a').line(7, 7, 12, 9, '#6fb55a');
      for (const [x, y] of [[4, 3], [8, 2], [11, 5], [6, 6], [2, 6], [9, 8]]) b.p(x, y - 1, '#ffd04a').p(x - 1, y, '#ffd04a').p(x + 1, y, '#ffd04a').p(x, y + 1, '#ffd04a').p(x, y, '#fff6c8');
    },
    taohua: (b) => { b.line(1, 12, 6, 8, '#7a4c2c').line(1, 13, 6, 9, '#7a4c2c').ell(3, 5.5, 1.6, 2.2, '#7fc85a'); bloom(b, 8.6, 5.6, 3, '#ff9ab4', '#ffc4d2', '#ffe08a'); b.ell(3.6, 9.6, 1.7, 1.5, '#ff9ab4').p(3, 9, '#ffc4d2'); },
    meihua: (b) => { b.line(0, 13, 13, 1, '#5a3a2c').line(1, 13, 13, 2, '#7a5444').line(7, 7, 11, 10, '#5a3a2c'); bloom(b, 4, 8.2, 2, '#e2364e', '#f0566a', '#ffd24a'); bloom(b, 9, 3.6, 2, '#e2364e', '#f0566a', '#ffd24a'); b.ell(11.4, 10.4, 1.6, 1.6, '#f0566a').p(11, 10, '#ffd24a'); },
    buyao: (b) => {
      b.line(0, 9, 8, 3, '#c8902a').line(0, 10, 8, 4, '#ffd04a').ell(8.5, 3.5, 4, 3, '#ffd04a').ell(8, 3, 2, 1.4, '#fff0a0').r(8, 3, 2, 2, '#e2483a');
      for (const [x, n] of [[7, 5], [9, 7], [11, 6]]) for (let i = 0; i < n; i++) b.p(x, 6 + i, i % 3 === 2 ? '#e2483a' : '#ffd04a');
    },
  };
  LONE.leaf = ['......0.......', '......00......', '..0..020..0...', '..00.020.00...', '...0002000....', '0..0202020..00', '00020022002000', '.000002000000.', '..0020202000..', '...00222000...', '....00200.....', '......1.......', '......1.......', '.....1........'];
  for (const id of Object.keys(G.HATS)) I.define('hat_' + id, DRAWN[id] || paint(centre(LONE[id] || G.Pins[id].down.slice(1)), G.Pins[id].pal));

  // =====================================================================
  // 衣橱面板左边那块：墙、地板、圆毯，人站在当中；小屋里的那只衣橱
  // =====================================================================
  const Px = G.Px, PAL = G.PAL, C = G.Color;
  const A = (G.WearArt = { W: 36, H: 34, FEET: 30 });            // 台子的大小，脚站在哪一行
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  /** 绣娘阿锦：藕色衫子，头发挽着，说话很小声。 */
  A.JIN = { skin: 0, hair: 0, style: 'bun', shirtColor: '#c9b4e0', pantsColor: '#7f6aa8', cut: 'dress', trim: '#fff3d6', sash: '#f3d27a' };

  A.stage = () => memo('stage', () => {
    const b = Px.brush(A.W, A.H), wood = PAL.floorWood;
    b.r(0, 0, 36, 24, '#f3e3bd');
    for (let x = 1; x < 36; x += 4) for (let y = 2 + (x % 8 > 3 ? 3 : 0); y < 21; y += 6) b.p(x, y, '#e6cf9c');      // 墙纸上的小点
    b.r(0, 21, 36, 2, '#c08a54').r(0, 21, 36, 1, '#ecc48a').r(0, 23, 36, 1, PAL.woodDark);
    b.r(0, 24, 36, 10, wood[0]);
    for (const [x, y, w] of [[0, 24, 20], [20, 24, 16], [0, 28, 9], [9, 28, 27], [0, 32, 24], [24, 32, 12]]) b.r(x, y, w, 1, C.lit(wood[0], 0.22)).r(x + w - 1, y, 1, 4, wood[2]).r(x, y + 3, w, 1, wood[2]);
    b.ell(18, 29, 13, 4, '#a8453a').ell(18, 28.7, 12, 3.4, '#d8604a').ell(18, 28.7, 9.6, 2.5, '#f4e0b4').ell(18, 28.7, 8, 1.9, '#4aa3a0');
    // 左边是开着的橱门，挂着几件；右边矮凳上搁着头饰匣子
    b.r(0, 1, 8, 24, PAL.woodDark).r(0, 2, 7, 22, '#6b422c').r(0, 1, 8, 1, '#ecc48a').r(0, 5, 7, 1, '#ffd04a');
    for (const [x, col] of [[0, '#5a8ac8'], [2, '#e2503c'], [4, '#7fbf5c']]) b.r(x, 6, 2, 11, col).r(x, 6, 1, 11, C.lit(col, 0.25)).r(x, 16, 2, 1, C.dim(col, 0.25));
    b.r(0, 20, 7, 4, '#9a6238').r(1, 21, 4, 2, '#d7a468');
    b.r(29, 24, 6, 2, '#d7a468').r(29, 24, 6, 1, '#ecc48a').r(29, 26, 1, 4, PAL.woodDark).r(34, 26, 1, 4, PAL.woodDark);
    b.r(30, 21, 4, 3, '#c8304a').r(30, 21, 4, 1, '#f0566a').p(31, 22, '#ffd04a').p(32, 22, '#ffd04a');
    b.r(29, 4, 5, 9, PAL.woodDark).r(30, 5, 3, 7, '#dff2f6').line(30, 9, 32, 6, '#ffffff');                              // 墙上一面小镜子
    return b.c;
  });

  /** 小屋里那只衣橱：一扇门没关严，露出一角红裙子；顶上摞着头饰匣子。fresh：阿锦刚送来，还系着红绸。 */
  A.closet = (fresh) => memo('closet' + (fresh ? 1 : 0), () => {
    const b = Px.brush(18, 40), wood = '#a8683c', hi = '#d7a468', low = '#6b422c';
    b.r(3, 1, 7, 5, '#c8304a').r(3, 1, 7, 1, '#f0566a').r(6, 1, 1, 5, '#ffd04a').r(10, 3, 5, 3, '#4a8fae').r(10, 3, 5, 1, '#8fcbe0');
    b.r(0, 6, 18, 3, hi).r(0, 6, 18, 1, '#ecc48a').r(0, 8, 18, 1, low);
    b.r(1, 9, 16, 28, wood).r(1, 9, 1, 28, hi).r(16, 9, 1, 28, low);
    b.r(3, 11, 6, 22, hi).r(4, 12, 4, 20, wood).r(4, 12, 4, 1, low).r(4, 21, 4, 1, hi).r(4, 22, 4, 1, low);
    b.r(10, 11, 6, 22, '#4a2c22').r(10, 11, 1, 22, low);                                                                  // 右边那扇开着一道缝
    b.r(11, 13, 2, 12, '#e2503c').r(11, 13, 1, 12, '#ff8a6a').r(11, 25, 3, 3, '#e2503c').r(13, 13, 1, 9, '#5a8ac8');
    b.r(14, 11, 2, 22, hi).r(15, 11, 1, 22, wood);
    b.p(8, 22, '#ffd04a').p(14, 22, '#ffd04a').r(1, 34, 16, 3, low).r(1, 34, 16, 1, hi).r(2, 37, 3, 2, low).r(13, 37, 3, 2, low);
    if (fresh) b.r(1, 18, 16, 2, '#e2483a').r(1, 18, 16, 1, '#ff7a66').ell(5.5, 18.5, 2.6, 2, '#ff7a66').ell(11.5, 18.5, 2.6, 2, '#ff7a66').r(7, 17, 3, 4, '#c8304a').line(7, 21, 5, 25, '#e2483a').line(9, 21, 11, 25, '#e2483a');
    return Px.outline(b.c, PAL.line);
  });

  /** 戴着这样头饰的脑袋；空串是平常的双髻。 */
  A.head = (s, id) => memo('head:' + id + (s.tale.met.porter ? 1 : 0), () => {
    const c = Px.make(16, 15);
    c.getContext('2d').drawImage(S.char(S.dressed(s, '', id)).down[0], 0, 0);
    return c;
  });

  // =====================================================================
  // 猫：一身毛色一套样子，大猫小猫各画一份。朝右画，朝左翻过来。
  // o 底色 d 条纹 w 白毛 e 睁着的眼 z 眯着的眼 n 鼻子。三花另外按位置染色。
  // =====================================================================
  const BIG = {
    walk: [
      ['...........o.o.', 'o..........ooo.', 'oo........oooeo', '.o........ooown', '.oooooooooooww.', '..odoodoodooo..', '..odoodoodooo..', '..ooooooowwo...', '..oo.o...oo.o..', '..w..w...w..w..'],
      ['...........o.o.', 'o..........ooo.', 'oo........oooeo', '.o........ooown', '.oooooooooooww.', '..odoodoodooo..', '..odoodoodooo..', '..ooooooowwo...', '...oo.....oo...', '...ww.....ww...'],
    ],
    front: [['.o.......o.', '.oo.....oo.', '.ooodddooo.', 'ooooodooooo', 'ooeoooooeoo', 'ooeowwwoeoo', 'ooowwnwwooo', '.ooowwwooo.', '.ooowwwooo.', '.oodwwwdoo.', '.ooowwwoooo', '.oowwowwooo']],
    back: [['.o.......o.', '.oo.....oo.', '.ooodddooo.', 'ooooodooooo', 'ooooodooooo', 'ooooooooooo', '.oooodoooo.', '.ooodddooo.', '.oooodoooo.', '.ooodddooo.', '.oooodooooo', '.oooooooooo']],
    nap: [
      ['.o..o.........', '.oooooooooo...', 'ooooodoodooo..', 'ozzozzdoodooo.', 'ooonoooodoooo.', '.wwwoooooooooo', '..oooooooooooo', '....ooooooooo.'],
      ['........ooo...', '.o..oooooooo..', '.oooodoodoooo.', 'ozzozzdoodooo.', 'ooonoooodoooo.', '.wwwoooooooooo', '..oooooooooooo', '....ooooooooo.'],
    ],
    happy: [['.o.......o.', '.oo.....oo.', '.ooodddooo.', 'ooooodooooo', 'oozoooozooo', 'ozoozozoozo', 'ooowwnwwooo', '.ooowwwooo.', '.ooowwwooo.', '.oodwwwdoo.', '.ooowwwoooo', '.oowwowwooo']],
    groom: [
      ['.o.......o.', '.oo.....oo.', '.ooodddooo.', 'ooooodooooo', 'oozooooozoo', 'ooeowwwoeoo', 'ooowwnwwww.', '.ooowwwowwo', '.ooowwoooo.', '.oodwwwdoo.', '.ooowwwoooo', '.oowwoooooo'],
      ['.o.......o.', '.oo.....oo.', '.ooodddooo.', 'ooooodooww.', 'oozooooowwo', 'ooeowwwooo.', 'ooowwnwooo.', '.ooowwwooo.', '.ooowwoooo.', '.oodwwwdoo.', '.ooowwwoooo', '.oowwoooooo'],
    ],
    pounce: [
      ['.oo............', 'oo.............', 'o..oooo....o.o.', 'oooodoodoo.ooo.', '.oodoodooooooeo', '.oodoodoooooown', '.ooooooooowwww.', '..oo.oo..wwoww.', '..ww.ww........'],
      ['oo.............', '.o.............', '.o.oooo....o.o.', '.ooodoodoo.ooo.', '..odoodooooooeo', '..odoodoooooown', '..oooooooowwww.', '..oo.oo..wwoww.', '..ww.ww........'],
    ],
    loaf: [
      ['..........o.o.', '..........ooo.', '...oooo..ooozo', '.ooodoodoooown', 'oodoodoodoooww', 'oodoodooooooo.', 'oooooooooowww.', 'o.............', 'oo............', '.o............'],
      ['..........o.o.', '..........ooo.', '...oooo..ooozo', '.ooodoodoooown', 'oodoodoodoooww', 'oodoodooooooo.', 'oooooooooowww.', '.o............', '.o............', 'oo............'],
    ],
    peek: [['.o.......o.', '.oo.....oo.', '.ooodddooo.', 'ooooodooooo', 'ooeoooooeoo', 'ooeowwwoeoo']],
  };
  const SMALL = {
    walk: [
      ['.......o..o.', 'o......oooo.', 'oo....oooeoo', '.o....ooowne', '.oooooooww..', '.odoodooo...', '.oooooowo...', '..o.o..o.o..', '..w.w..w.w..'],
      ['.......o..o.', 'o......oooo.', 'oo....oooeoo', '.o....ooowne', '.oooooooww..', '.odoodooo...', '.oooooowo...', '...oo..oo...', '...ww..ww...'],
    ],
    front: [['.o.....o.', '.oo...oo.', 'ooodddooo', 'oeoooooeo', 'oeowwwoeo', 'oowwnwwoo', '.oowwwoo.', '.oowwwooo', '.owwowwo.']],
    back: [['.o.....o.', '.oo...oo.', 'ooodddooo', 'oooodoooo', 'ooooooooo', '.oodddoo.', '.ooodooo.', '.oodddooo', '.oooooooo']],
    nap: [
      ['.o.o......', '.ooooooo..', 'ozzozzooo.', 'ooonoodooo', '.wwooooooo', '..oooooo..'],
      ['......oo..', '.o.ooooo..', 'ozzozzdoo.', 'ooonoodooo', '.wwooooooo', '..oooooo..'],
    ],
    happy: [['.o.....o.', '.oo...oo.', 'ooodddooo', 'ozoooozoo', 'zozwwzozo', 'oowwnwwoo', '.oowwwoo.', '.oowwwooo', '.owwowwo.']],
    groom: [
      ['.o.....o.', '.oo...oo.', 'ooodddooo', 'ozoooozoo', 'oeowwwoeo', 'oowwnwww.', '.oowwoww.', '.oowwwooo', '.owwoooo.'],
      ['.o.....o.', '.oo...oo.', 'ooodddoww', 'ozoooooww', 'oeowwwooo', 'oowwnwoo.', '.oowwoo..', '.oowwwooo', '.owwoooo.'],
    ],
    pounce: [
      ['oo..........', 'o..oo..o..o.', 'ooodoo.oooo.', '.oodooooooeo', '.ooooooooown', '.oo.o..wwww.', '.ww.w.......'],
      ['.o..........', '.o.oo..o..o.', '.oodoo.oooo.', '..odooooooeo', '..oooooooown', '..oo.o.wwww.', '..ww.w......'],
    ],
    peek: [['.o.....o.', '.oo...oo.', 'ooodddooo', 'oeoooooeo', 'oeowwwoeo']],
  };
  SMALL.loaf = SMALL.nap;
  const FUR = {
    orange: { o: '#f0a040', d: '#c87428', w: '#fff8e8', z: '#8a4a24' },
    calico: { o: '#fff8ec', d: '#fff8ec', w: '#fff8ec', a: '#f0a040', k: '#4a4254', z: '#8a6a5a' },
    tux: { o: '#4a4458', d: '#3d374b', w: '#fff8e8', e: '#ffd65a', z: '#a89cb8' },
    tabby: { o: '#b89a6c', d: '#6f5439', w: '#f2e6c8', z: '#4a3626' },
    white: { o: '#fffaf2', d: '#efe4dc', w: '#ffffff', e: '#3f7fb8', z: '#b8a8a0' },
    black: { o: '#454055', d: '#37324a', w: '#454055', e: '#ffd65a', n: '#a07a8a', z: '#a89cb8' },
    grey: { o: '#98a4b8', d: '#7a869c', w: '#eef2f8', z: '#4f5a70' },
  };
  /** 三花：橘一块、黑一块，别的都是白的。按这个样子里的位置定，头朝右的和正脸的不一样。 */
  function patch(pose, x, y, w, h) {
    const u = x / w, v = y / h;
    if (pose === 'nap' || (pose === 'loaf' && w < 12)) return u < 0.28 && v < 0.5 ? 'a' : u > 0.32 && u < 0.52 && v < 0.5 ? 'k' : u > 0.72 && v < 0.62 ? 'a' : u > 0.6 && v > 0.7 ? 'k' : '';
    if (pose === 'walk' || pose === 'pounce' || pose === 'loaf') return u > 0.84 && v < 0.34 ? 'k' : u > 0.66 && u < 0.8 && v < 0.42 ? 'a' : u < 0.34 && v < 0.7 ? 'k' : u > 0.44 && u < 0.62 && v < 0.62 ? 'a' : '';
    return v < 0.46 ? (u < 0.4 ? 'a' : u > 0.56 ? 'k' : '') : u < 0.28 && v > 0.62 ? 'k' : u > 0.7 && v > 0.66 ? 'a' : '';
  }
  /**
   * pose：walk 走（step 两帧）| front 坐着看你 | back 背对着坐 | nap 睡 | happy 眯着眼 | groom 舔毛 | pounce 撅着屁股要扑 | loaf 趴着，尾巴垂下来 | peek 只露半个脑袋。
   * left 朝左；coat 毛色，不写是橘猫；kid 是小猫。
   */
  G.CatArt = (pose, step, left, coat, kid) => memo(['cat', pose, step ? 1 : 0, left ? 1 : 0, coat || 'orange', kid ? 1 : 0].join(), () => {
    const set = (kid ? SMALL : BIG)[pose], rows = set[(step ? 1 : 0) % set.length], fur = FUR[coat] || FUR.orange, pal = Object.assign({ e: PAL.line, n: '#e8707a' }, fur);
    const at = coat === 'calico' ? rows.map((r, y) => r.replace(/[od]/g, (ch, x) => patch(pose, x, y, r.length, rows.length) || ch)) : rows;
    const c = Px.outline(Px.map(at, pal), PAL.line);
    return left ? Px.flipX(c) : c;
  });
  /** 毛线球，滚起来换着画。 */
  const YARN = [['..rrr..', '.rlrlr.', 'rlrrrlr', 'rrlrlrr', 'rlrrrrr', '.rrlrr.', '..rrr..'], ['..rrr..', '.rrlrr.', 'rrrrrlr', 'rlrlrrr', 'rrlrrlr', '.rlrlr.', '..rrr..']];
  A.yarn = (step) => memo('yarn' + (step ? 1 : 0), () => Px.outline(Px.map(YARN[step ? 1 : 0], { r: '#e2503c', l: '#ff9a86' }), PAL.line));
  /** 一只篮子，里头三只小猫探着脑袋，撑着一把红油纸伞。coats：三种毛色。 */
  A.litter = (coats, step) => memo('litter' + coats.join() + (step ? 1 : 0), () => {
    const b = Px.brush(34, 34);
    b.r(28, 4, 1, 24, PAL.woodDark);
    for (let y = 0; y < 9; y++) { const w = Math.round(17 * Math.sqrt(1 - ((8.5 - y) / 9.2) ** 2)); b.r(17 - w, y + 1, w * 2, 1, y < 2 ? '#f0705a' : y > 7 ? '#a8322a' : '#d8443a'); }
    for (const x of [6, 12, 17, 22, 28]) b.line(17, 1, x, 9, '#a8322a');
    b.r(16, 0, 2, 2, '#ffd65a');
    coats.forEach((coat, i) => b.put(G.CatArt('peek', 0, false, coat, true), 2 + i * 9, 13 + ((step ? 1 : 0) + i) % 2));
    b.r(1, 20, 31, 11, '#c99a5c').r(1, 20, 31, 2, '#ecc48a').r(2, 31, 29, 1, PAL.woodDark);
    for (let y = 22; y < 31; y += 3) for (let x = 1 + (y % 2) * 2; x < 31; x += 5) b.r(x, y, 3, 1, '#9a6238');
    return Px.outline(b.c, PAL.line);
  });

  /** 猫脚下的影子。 */
  A.shade = (kid) => memo('shade' + (kid ? 1 : 0), () => { const b = Px.brush(12, 4), w = kid ? 4 : 6; return b.r(6 - w + 1, 0, w * 2 - 2, 1, PAL.shadow).r(6 - w, 1, w * 2, 2, PAL.shadow).r(6 - w + 1, 3, w * 2 - 2, 1, PAL.shadow).c; });
  /** 出餐台边上的空碗，等着被一爪子拨下去。 */
  A.bowl = () => memo('bowl', () => { const b = Px.brush(9, 6); return Px.outline(b.r(0, 0, 9, 1, '#ffffff').r(0, 1, 9, 1, '#6f9fc4').r(1, 2, 7, 1, '#fff8e8').r(1, 3, 7, 1, '#e6dcc8').r(3, 4, 3, 1, '#c8bca6').c, PAL.line); });
  /** 猫一家面板上头的那间屋：墙、窗、床、红地毯。w 是宽（逻辑像素），night 天黑了没有。高 62。 */
  A.PARLOR = 62;
  A.parlor = (w, night) => memo('parlor' + w + (night ? 1 : 0), () => {
    const b = Px.brush(w, A.PARLOR), wood = PAL.floorWood, Ho = G.House;
    b.r(0, 0, w, 26, '#f3e3bd');
    for (let x = 2; x < w; x += 6) for (let y = 2 + (x % 12 > 5 ? 3 : 0); y < 18; y += 6) b.p(x, y, '#e6cf9c');
    b.r(0, 19, w, 7, '#b57f4a').r(0, 19, w, 1, '#ecc48a').r(0, 25, w, 1, PAL.woodDark);
    for (let x = 4; x < w; x += 7) b.r(x, 20, 1, 5, '#9a6238');
    for (let x = 34; x < w - 30; x += 58) {
      b.r(x - 2, 2, 28, 15, PAL.woodDark).r(x, 4, 24, 11, night ? '#2a3568' : '#8fd0ee').r(x, 4, 24, 3, night ? '#222a58' : '#c8ecf6').r(x, 12, 24, 3, night ? '#26433f' : '#6cae5a');
      if (night) b.p(x + 4, 6, '#fff6c8').p(x + 9, 9, '#cdd8ff').r(x + 17, 5, 3, 3, '#fff0b0').p(x + 17, 5, '#222a58');
      b.r(x + 11, 4, 2, 11, PAL.woodDark).r(x - 3, 16, 30, 2, '#ecc48a').r(x - 2, 2, 3, 14, '#d8604a').r(x + 23, 2, 3, 14, '#d8604a');
    }
    b.r(0, 26, w, 36, wood[0]);
    for (let y = 26, k = 0; y < 62; y += 6, k++) { b.r(0, y + 5, w, 1, wood[2]); for (let x = (k % 2) * 17 + 9; x < w; x += 34) b.r(x, y, 1, 5, wood[2]); }
    b.r(26, 37, w - 34, 21, '#8f3a34').r(27, 38, w - 36, 19, '#c8553d').r(29, 40, w - 40, 15, '#a8453a');
    for (let x = 36; x < w - 14; x += 12) b.p(x, 47, '#ffd65a').p(x - 1, 48, '#ffd65a').p(x + 1, 48, '#ffd65a').p(x, 49, '#ffd65a');
    b.put(Ho.bed(0, 'made'), 6, 14);
    return b.c;
  });
})(globalThis.G = globalThis.G || {});
