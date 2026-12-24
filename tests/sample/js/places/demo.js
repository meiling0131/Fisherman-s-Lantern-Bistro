// 芦花荡：一处新地方最少要写什么，照着抄的样子，不进游戏，tests/ 里天天拿它验。一处就是四份文件：
//   js/places/<代号>.js 这一份：有什么人、什么玩法、地图怎么摆；js/story/<代号>lore.js 故事怎么走到这儿
//   js/art/<代号>icons.js 在自家村子里也看得见的；js/art/<代号>.js 到了那儿才看得见的
// 每一项是什么意思，见 places/town.js、townmap.js、outing.js 的头上；怎么挑、有哪些坑，见规格第六节。用不着的玩法整项不写就是了。
(function (G) {
  'use strict';

  const O = G.Outing, at = G.TownMap.at, SU = '撑船的阿苏', LAN = '编席的兰姑';
  const NAMES = [['su', SU, 'salt'], ['lan', LAN, 'sweet'], ['ge', '放鸭的小葛', 'sour'], ['bo', '割苇的伯伯', 'hot'], ['ying', '采菱的阿莺', 'aroma']];

  let duck = null, goal = null;                                    // 荡边一只鸭子：自己走走停停，喂过一口就跟着她
  /** 这样东西头上冒一句话，再响一声；声怎么响，写在 art/demo.js 的 sounds 里。 */
  function cry(o, name, text) { const p = { x: o.x * 16 + 8, y: o.y * 16 }; G.bus.emit('town:hello', Object.assign({ text }, p)); G.bus.emit('town:sound', Object.assign({ name }, p)); }

  G.Decor.add('wall', 'wall', 'reedbroom', '芦花帚', 1, 1, 22, 0, 4, '扫过的地方都是软的', { use: 'look', label: '看看', say: ['落下来一朵芦花'] });

  G.Town.add('demo', {
    name: '芦花荡', land: '下游', desc: '一荡芦苇，风一来白成一片', by: 'boat', road: 0, hours: 0.5,
    open: (s) => G.Side.past(s, 'reed1'),                           // 故事讲到了没有，见 story/demolore.js
    mate: (s) => s.tale.home > 0, mateSays: (s) => [s.towns.demo.been > 1 ? '又来了。' : '这条水路，我头一回走。', '你走前头。'],
    water: '荡里', fish: 'reedfish', dish: 'reed_grill', give: 2, goods: { sugar: 5, lotusseed: 6 }, taste: { salt: 1, sweet: 2, sour: 1, hot: 0, aroma: 2 },
    master: { id: 'demoma', name: '灶上的菱婆', ask: '荡里的小白条，叉两条来。', done: '小火，慢慢煎。', known: '回去多做几回。' },
    second: { dish: 'lotus_congee', ask: '这碗羹，我只教自家人。', done: '莲子要去了芯。' },
    food: {
      fish: { reedfish: { name: '小白条', zones: ['pool'], tier: 1, hand: 0, cruise: 1, flee: 2.6, alert: 1.8, from: 6, to: 24, count: 5, len: 9, cm: 15 } },
      items: { lotusseed: { name: '莲子', kind: 'side', shop: 9, taste: { sweet: 1 } }, caltrop: { name: '菱角', kind: 'side', worth: 7 }, reedegg: { name: '鸭蛋', kind: 'side', worth: 8 } },
      recipes: {
        reed_grill: { name: '苇叶煎小白条', tier: 3, needs: { reedfish: 1, sugar: 1 }, time: 9, price: 96, style: 'heat' },
        lotus_congee: { name: '莲子蛋羹', tier: 3, needs: { lotusseed: 1, reedegg: 1 }, time: 12, price: 88, style: 'stew' },
      },
    },
    folk: NAMES.map(([id, name, axis]) => ({ id: 'demo' + id, name, axis, say: '我们这儿吃得淡。', more: ['风停了，芦花还在落。', '慢点走，桥板滑。'] })),
    hello: ['你也是坐船来的？'], fest: Object.fromEntries(['solstice', 'eve', 'newyear', 'lantern', 'qingming', 'dragon', 'seven', 'moon'].map((k) => [k, '过节好！'])), notes: ['听了一夜的水。'],
    way: { go: ['桨声一下一下，芦苇越来越高。'], back: ['顺着水，回得快。'] }, games: {},

    map: {
      rows: [
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^.p.....................p.#................^',
        '^.........................#................^',
        '^.........................#................^',
        '^...::::::::::::::::::::..#..#############.^',
        '^...::....................#..#############.^',
        '~~~.::....................#..#############.^',
        '~~~~::....................#..#############.^',
        '~~~~::....................#..#############.^',
        '~~~===::::::::............#..#############.^',
        '~~~~::.......:............#..#############.^',
        '~~~.::......~~~~~~~~~~....#..#############.^',
        '^...::.....~~wwwwwwww~~...#..#############.^',
        '^...::.....~~wwwwwwww~~...#..#############.^',
        '^...::.....~~wwwwwwww~~...#..#############.^',
        '^...::......~~~~~~~~~~....#................^',
        '^...::....................#................^',
        '^...:::::::::::::::::::::::::::::::........^',
        '^...:::::::::::::::::::::::::::::::........^',
        '^.........................#................^',
        '^.p...............p.......#................^',
        '^.........................#................^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      ],
      tree: 'willow', start: { x: 4, y: 12 },
      things: [
        { kind: 'cart', act: 'cart', icon: 'boat', wet: true, x: 1, y: 12, w: 2, tall: 20, stands: at([3, 12]) },      // 回去坐的；wet 是摆在水里的
        { kind: 'hut', act: 'master', x: 7, y: 5, w: 4, h: 2, tall: 22, stands: at([9, 7], [8, 7]) },
        { kind: 'awning', act: 'market', x: 13, y: 5, w: 4, h: 2, tall: 22, stands: at([15, 7], [14, 7]) },
        { kind: 'branch', act: 'branch', x: 19, y: 4, w: 4, h: 3, tall: 30, stands: at([21, 7], [20, 7]) },
        ...NAMES.map(([id], i) => ({ kind: 'folk', act: 'folk', id: 'demo' + id, x: [7, 10, 16, 20, 24][i], y: [11, 10, 10, 11, 18][i] })),
        { kind: 'mat', act: 'swap', x: 8, y: 17, w: 2, flat: true, stands: at([8, 18], [9, 18]) },
        { kind: 'rope', act: 'gate', shut: 'slope', x: 26, y: 20, h: 2, tall: 12, stands: at([25, 20], [25, 21]), say: '绳子拦着，草还没长好。' },      // 没开的时候拦路
        { kind: 'mats', act: 'slope', id: 'grass', open: 'slope', x: 33, y: 5, w: 2, tall: 6, stands: at([34, 6], [33, 6]) },                         // 开了才有：坡顶
        { kind: 'gong', act: 'gong', x: 23, y: 18, tall: 14 },                                                                                        // 自家的东西，见 out.acts
      ],
      visits: [], posts: [[6, 8], [18, 8]], lights: [[9, 6, 44, -6], [15, 6, 44, -6]], wander: [[6, 7], [14, 7], [12, 20], [22, 20], [30, 20, 'slope']],
      fest: { x: 6, y: 14, w: 3, h: 1 }, strung: { foot: 7, at: [[112, 66], [160, 60], [208, 66], [272, 60]] },
    },

    out: {
      areas: { slope: '草坡' }, curios: { reedpipe: { name: '芦笛', all: 1 } }, gift: 'reedbroom',
      talks: [
        { id: 'slope', who: 'demosu', open: 'slope', when: (s, m) => Object.keys(m.heard).length >= 3, lines: [
          [SU, '草坡能滑了，去不去？'], { ask: 'fast', opts: ['去，越快越好', '慢一点行不行'] }, { on: 0, lines: [[SU, '那就别往后仰。']] }, { on: 1, lines: [[SU, '往后仰，就慢了。']] },
        ] },
        { id: 'pipe', who: 'demolan', when: (s, m) => m.said.slope, ask: { reedpipe: 1 }, give: { coins: 60 }, lines: (s) => [[LAN, '这芦笛是我小时候吹的。'], ['', '她吹了一声，水鸟都抬了头。'], ...(s.towns.demo.said.fast === 0 ? [[LAN, '听说你滑得最快。']] : [])] },
      ],
      slopes: [{ id: 'grass', name: '草坡', area: 'slope', w: 20, gem: '蒲公英', prize: { coins: 12 }, mix: ['line', 'hop', 'wave', 'fly'], path: [[552, 102], [610, 150], [560, 200], [520, 250], [590, 300], [576, 340]] }],
      dig: { name: '翻草窝', n: 2, at: { '': [[9, 22], [15, 23], [21, 22]], slope: [[30, 22], [38, 23]] }, loot: [{ it: 'caltrop', n: 2, w: 60 }, { it: 'reedpipe', w: 10, pity: 2 }] },
      wild: [{ item: 'caltrop', each: 1, n: (s) => (s.daily.weather === '小雨' ? 3 : 2), at: { '': [[10, 19], [22, 19], [14, 16], [18, 16]] } }],      // 后两处在深水里，坐着小船去摘
      makes: { reedegg: { how: '捡', act: 'duck' } },                 // 自己的玩法出的料：灶台上缺了，按钮写「去捡鸭蛋」，领到鸭子跟前
      swap: { name: '编席的摊子', area: '', every: 2, say: '后天还来。', away: '席子收走了。', offers: [{ want: { caltrop: 2 }, give: { lotusseed: 2 } }, { want: { wood: 4 }, give: { sugar: 3 } }, { want: { reed_grill: 1 }, give: { coins: 130 } }] },
      mount: { kind: 'skiff', icon: 'boat', name: '小船', at: [13, 14], speed: 1.3, boat: true },
      sights: [{ id: 'reeds', name: '一荡芦花', at: [17, 13], say: '白的是花，亮的是水。' }, { id: 'hill', name: '草坡顶上', at: [36, 5], area: 'slope', say: '看得见来时的那条船。' }],
      acts: {
        gong: { handy: () => ({ label: '敲一下' }), use: (s, o) => cry(o, 'gong', '当——') },
        duck: { handy: () => ({ label: '喂一口', late: 3 }), use: (s, o) => {      // 喂一口就跟着她；一天头一回，草窝里捡得着一个蛋
          o.fed = true; cry(o, 'quack', '嘎！');
          if (!O.did(s, 'egg', 0)) { O.mark(s, 'egg', 0); O.earn(s, { reedegg: 1 }, { x: o.x * 16 + 8, y: o.y * 16 + 8 }); }
        } },
      },
      enter: () => { duck = O.release({ kind: 'duck', act: 'duck', x: 11, y: 19 }); goal = { x: 11, y: 19, wait: 2 }; },
      tick: (dt) => {
        if (duck.fed) return O.follow(duck, G.player, 2, 4.5, dt);
        if (O.step(duck, goal.x, goal.y, 1.2, dt) && (goal.wait -= dt) < 0) goal = { x: G.randRange(7, 21), y: G.randRange(18, 20), wait: G.randRange(1, 4) };
      },
    },
  });
})(globalThis.G = globalThis.G || {});
