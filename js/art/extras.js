// 馋猫，以及订单气泡角上的小记号。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL;
  const X = (G.Extras = {});
  const cache = {};
  const memo = (key, fn) => cache[key] || (cache[key] = fn());

  // o 橘毛 d 深色条纹 w 白毛 e 眼睛 n 鼻子 z 闭着的眼
  const FUR = { o: '#f0a040', d: '#c87428', w: '#fff8e8', e: PAL.line, n: '#e8707a', z: '#8a4a24' };
  const HEAD_BODY = [
    '...........o.o.',
    'o..........ooo.',
    'oo........oooeo',
    '.o........ooown',
    '.oooooooooooww.',
    '..odoodoodooo..',
    '..odoodoodooo..',
    '..ooooooowwo...',
  ];
  const WALK = [
    ['..oo.o...oo.o..', '..w..w...w..w..'],
    ['...oo.....oo...', '...ww.....ww...'],
  ];
  const FRONT = [
    '.o.......o.',
    '.oo.....oo.',
    '.ooodddooo.',
    'ooooodooooo',
    'ooeoooooeoo',
    'ooeowwwoeoo',
    'ooowwnwwooo',
    '.ooowwwooo.',
    '.ooowwwooo.',
    '.oodwwwdoo.',
    '.ooowwwoooo',
    '.oowwowwooo',
  ];
  const BACK = [
    '.o.......o.',
    '.oo.....oo.',
    '.ooodddooo.',
    'ooooodooooo',
    'ooooodooooo',
    'ooooooooooo',
    '.oooodoooo.',
    '.ooodddooo.',
    '.oooodoooo.',
    '.ooodddooo.',
    '.oooodooooo',
    '.oooooooooo',
  ];
  const NAP = [
    '.o..o.........',
    '.oooooooooo...',
    'ooooodoodooo..',
    'ozzozzdoodooo.',
    'ooonoooodoooo.',
    '.wwwoooooooooo',
    '..oooooooooooo',
    '....ooooooooo.',
  ];
  const paint = (rows) => Px.outline(Px.map(rows, FUR), PAL.line);

  /** pose: 'walk'（step 0/1，left 为真时朝左）| 'front' 坐着看你 | 'back' 坐着看出餐台 | 'nap' 睡觉 */
  X.cat = (pose, step, left) => memo(`cat:${pose}:${step ? 1 : 0}:${left ? 1 : 0}`, () => {
    const c = pose === 'walk' ? paint(HEAD_BODY.concat(WALK[step ? 1 : 0])) : paint(pose === 'front' ? FRONT : pose === 'back' ? BACK : NAP);
    return left ? Px.flipX(c) : c;
  });

  // ---------- 气泡角上的小记号 ----------
  const MARKS = {
    rush: [['..yyy', '.yyy.', 'yyyyy', '..yy.', '.yy..', '.y...'], { y: '#ffd03a' }],               // 急性子：闪电
    big: [['.www.', 'wwwww', 'rrrrr', 'rrrrr', '.rrr.'], { w: '#fff8e8', r: '#d8604a' }],            // 大胃王：满满一碗
    critic: [['..y..', 'yyyyy', '.yyy.', '.yyy.', 'yy.yy'], { y: '#ffd03a' }],                       // 美食家：星星
    fine: [['..y..', '.yyy.', 'yywyy', '.yyy.', '..y..'], { y: '#ffd03a', w: '#ffffff' }],           // 完美的菜：闪光
    guest: [['rr.rr', 'rrrrr', 'rrrrr', '.rrr.', '..r..'], { r: '#e8506a' }],                        // 熟客：爱心
  };
  X.mark = (name) => memo('mark:' + name, () => Px.outline(Px.map(MARKS[name][0], MARKS[name][1]), PAL.line, true));

  /** 挂在屋檐下的小灯笼。 */
  X.lamp = () => memo('lamp', () => {
    const b = Px.brush(7, 11);
    b.r(3, 0, 1, 2, '#7a4c2c').r(2, 2, 3, 1, '#f2c84a').ell(3.5, 5.5, 3.4, 2.8, '#f0553a').r(2, 4, 2, 3, '#ffc44d').r(2, 8, 3, 1, '#f2c84a').r(3, 9, 1, 2, '#f2c84a');
    return Px.outline(b.c, PAL.line);
  });

  X.gallery = () => [
    ['走路', X.cat('walk', 0)], ['走路', X.cat('walk', 1)], ['往左', X.cat('walk', 0, true)],
    ['看你', X.cat('front')], ['看菜', X.cat('back')], ['睡觉', X.cat('nap')],
    ['灯笼', X.lamp()],
  ].concat(Object.keys(MARKS).map((k) => [k, X.mark(k)]));
})(globalThis.G = globalThis.G || {});
