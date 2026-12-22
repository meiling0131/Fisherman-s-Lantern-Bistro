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
    star: [['y.y.y', 'yyyyy', 'yryry', 'yyyyy'], { y: '#ffd03a', r: '#e2483a' }],                    // 慕名来的：小金冠
    todo: [['...r..', '..rr..', '.rryr.', '.ryyr.', '.ryyr.', '..rr..'], { r: '#f0553a', y: '#ffd65a' }],      // 还没做：一簇火
    maybe: [['.bbb.', 'bb.bb', '...bb', '..bb.', '.....', '..bb.'], { b: '#2f6ea8' }],               // 随口点：问号
    none: [['rr', 'rr', 'rr', '..', 'rr'], { r: '#e2483a' }],                                        // 没料了：叹号
  };
  X.mark = (name) => memo('mark:' + name, () => Px.outline(Px.map(MARKS[name][0], MARKS[name][1]), PAL.line, true));

  /** 挂在屋檐下的小灯笼。 */
  X.lamp = () => memo('lamp', () => {
    const b = Px.brush(7, 11);
    b.r(3, 0, 1, 2, '#7a4c2c').r(2, 2, 3, 1, '#f2c84a').ell(3.5, 5.5, 3.4, 2.8, '#f0553a').r(2, 4, 2, 3, '#ffc44d').r(2, 8, 3, 1, '#f2c84a').r(3, 9, 1, 2, '#f2c84a');
    return Px.outline(b.c, PAL.line);
  });

  /** 小屋墙上那串灯里的一盏。on 是心愿做成了，点着。 */
  X.bulb = (on) => memo('bulb:' + (on ? 1 : 0), () => {
    const b = Px.brush(5, 7);
    b.r(2, 0, 1, 1, '#7a4c2c').r(1, 1, 3, 1, on ? '#f2c84a' : '#9a8468').ell(2.5, 3.5, 2.5, 2, on ? '#f0553a' : '#cdbb9c').r(1, 5, 3, 1, on ? '#f2c84a' : '#9a8468').p(2, 6, on ? '#f2c84a' : '#9a8468');
    if (on) b.r(1, 3, 3, 1, '#ffd65a').p(2, 3, '#fff6c8');
    return Px.outline(b.c, PAL.line);
  });

  /** 漂在水上的河灯：纸折的荷花，中间一点烛火。 */
  const FLOAT = ['....y....', '...yoy...', '.p.yoy.p.', '.pp.o.pp.', 'pqppppqpp', '.pqpppqp.', '..wwwww..'];
  X.float = (step) => memo('float:' + (step ? 1 : 0), () => Px.outline(Px.map(FLOAT.map((r, i) => (i === 0 && step ? '.........' : r)), { y: '#fff2a0', o: '#ff9a3c', p: '#ffb0c4', q: '#f07f9f', w: '#ffe4ea' }), PAL.line));

  X.gallery = () => [
    ['走路', X.cat('walk', 0)], ['走路', X.cat('walk', 1)], ['往左', X.cat('walk', 0, true)],
    ['看你', X.cat('front')], ['看菜', X.cat('back')], ['睡觉', X.cat('nap')],
    ['灯笼', X.lamp()], ['河灯', X.float(0)], ['没点', X.bulb(false)], ['点着', X.bulb(true)],
  ].concat(Object.keys(MARKS).map((k) => [k, X.mark(k)]));
})(globalThis.G = globalThis.G || {});
