// 温泉馆的支线「底下是活的」：西岸那块不积雪的地，怎么挖成了一眼汤池。规则在 places/bath.js，画在 art/bathlore.js（晚到）。
(function (G) {
  'use strict';

  const L = G.Lore, { on, ask, if0, if1, show } = L.kit, HER = '阿渔', HIM = '阿舟', LAO = '老周', PO = '守温泉的温婆婆';
  const home = (s) => s.tale.home > 0, level = (s) => s.buildings.bath;

  G.Side.add({
    // 云顶镇去过、隔了三天。画是晚到的，齐了才开口
    id: 'spring', rest: 4, free: true, when: (s) => (s.towns.snow.been > 1 || (s.towns.snow.been > 0 && s.day - s.towns.snow.last >= 3)) && !(G.LATE && G.LATE.length),
    walk: (s) => level(s) > 0,
    spots: { bank: (x, y) => x < 7.9 && y >= 8 && y < 18.4 },      // 西岸，过了桥往北那一块
    gates: { bath1: 'spring3' },
    steps: [
      { id: 'spring1', when: (s) => !s.open }, { id: 'spring2', days: 1, when: (s) => !s.open }, { id: 'spring3', place: 'bank', days: 1 },
      { id: 'baths', site: 'bath', lv: 1 }, { id: 'spring4', place: 'bank', when: (s) => s.bath.met.po > 0 },
      { id: 'spring5', place: 'bank', dark: true, days: 1, when: (s) => home(s) && level(s) >= 2 },
    ],
    gifts: {
      spring4: () => ({ icon: 'egg', text: '一只煮蛋的竹篮，挂在泉眼边上了' }),
      spring5: (s) => { G.Cards.add(s, 1, '皱了才算泡过'); return null; },
    },
  });

  L.OPEN.bath1 = '西岸那眼热泉，能盖汤池了';
  L.add({
    arcs: { spring: { name: '底下是活的', icon: 'bh_steam', after: '温婆婆隔几天就下山来泡一回，盆自己带。' } },
    hints: {
      spring1: '白天歇业的时候在小馆附近转转，老周在看猫睡觉。',
      spring2: '山里的回信在路上。过一天，歇业的时候等一等。',
      spring3: '过桥去西岸，老周扛着锄头在那块地上等你。',
      baths: '底下真有一眼热泉。在“建造”里，给它砌个池子。',
      spring4: (s) => (s.bath.day ? '头一位客人要来了。下午两点以后、夜里十点以后，去池边看看。' : '池子砌好了，过桥去，给它起个名字。'),
      spring5: (s) => (!home(s) ? '汤池先开着。往后还有一段，不急。' : level(s) < 2 ? '再给温泉馆添一口池子，天黑以后去泡一泡。' : '天黑以后，去温泉馆走走。'),
    },
    waits: {
      bath1: (s) => (s.side.seen.spring2 ? '底下是活的。老周在西岸等着，过桥去看看' : s.side.seen.spring1 ? '西岸有块地是热的。等山里的回信，过一天就到'
        : s.towns.snow.been ? '西岸有块地，下雪从来不积。过几天，老周会来说' : '西岸有块地，下雪从来不积。去云顶镇，问问守温泉的婆婆'),
    },
    facts: {
      bhwhite: (s) => G.Year.look(s) === 'snow',
    },
    uses: { spring1: ['bhwhite'], spring3: ['home', 'bhwhite'], spring4: ['home'] },
    scenes: {
      spring1: (f) => on('bhcat',
        ['', '西岸那块草地上，猫睡得四脚朝天。'],
        [LAO, '天天来。赶都赶不走。'],
        [HER, '它倒会挑，灶边都不待了。'],
        [LAO, '它比你懂。你摸摸地。'],
        ['', '她蹲下去，把手贴在草上。', show('touch')],
        [HER, '……热的？'],
        ask('bhwarm', '底下有人在生火？', '谁家灶挖过来了？'),
        if0('bhwarm', LAO, '底下要是有人，那人可真能憋气。'),
        if1('bhwarm', LAO, '那这灶烧了几百年，没见谁来添过柴。'),
        [LAO, f.bhwhite ? '你看，别处都白了，就这一块还绿着。' : '下头一场雪，全村都白了，就这一块还绿着。'],
        [HER, '你早知道，怎么不说？'],
        [LAO, '你也没问。'],
        [LAO, '得问懂水的。云顶镇那位，守了一辈子温泉。'],
        ['', '猫翻了个身，把肚子也贴了上去。', show('roll')]),
      spring2: () => on('bhtube',
        ['', '山里捎来一根竹筒，两头都通，外头裹着条干毛巾。'],
        ['', '毛巾里夹着张条子，四个字：贴着听听。'],
        ['', '她把竹筒往草地上一竖，耳朵贴上去。', show('ear')],
        ['', '咕嘟。', show('glug')],
        [HER, '……它饿了？'],
        ['', '老周也趴下来听。咕噜噜噜——', show('lao')],
        [LAO, '这声大。'],
        [HER, '这声是你肚子。'],
        ask('bhear', '再听一回。', '敲敲看它理不理。'),
        if0('bhear', '', '咕嘟。隔一会儿，又一声。跟睡着了的人一个样。', show('glug')),
        if1('bhear', '', '她敲了三下。底下停了停，咕嘟，咕嘟，咕嘟。', show('glug')),
        ['', '条子背面还有一行。', show('back')],
        [PO, '底下是活的。轻点挖，别吓着它。'],
        [LAO, '锄头我有。轻点，我可没有。']),
      spring3: (f) => on('bhdig',
        ['', '老周拿锄头敲过去。笃。笃。……空。'],
        [LAO, '就这儿。'],
        ['', '她没让他挖，自己跪下去，一捧一捧往外掏土。', show('dig')],
        ['', '泥先是潮的，再是温的，再是——'],
        ['', '噗。一股热气顶上来，袖子湿到了胳膊肘。', show('burst')],
        [HER, '烫烫烫！'],
        [HER, '……不烫。正好。'],
        ['', '猫头一个把爪子伸进去，又装作没伸过。', show('paw')],
        ['', '老周不说话，把鞋脱了。', show('feet')],
        [HER, '你倒是不客气。'],
        [LAO, '水都热了，光看着？'],
        ['', f.home ? '阿舟也脱了鞋。三双脚，一双爪子，排成一排。' : '两双脚，一双爪子，排成一排。', f.home ? show('him') : null],
        [LAO, '……要是有个池子。木头，我那儿有。']),
      spring4: () => on('bhpo',
        [PO, '听说有人把它挖出来了。我来看看，它过得好不好。'],
        ['', '她往下一沉，水面上只剩一双眼睛。', show('sink')],
        ['', '过了好一会儿，咕噜噜冒上来一串泡。', show('bubble')],
        [HER, '……婆婆？'],
        [PO, '比我那儿的软。', show('up')],
        [HER, '水还分软硬？'],
        [PO, '人分，水就分。你这儿的水，脾气好。'],
        ask('bhfee', '婆婆泡，不收钱。', '给婆婆打个折？'),
        if0('bhfee', PO, '要收。不收钱的水，没人好好泡。'),
        if1('bhfee', PO, '打什么折。不收足了，没人好好泡。'),
        [PO, '水里不许吵架。这条，你也写上。'],
        ['', '她把煮蛋的竹篮往泉眼边上一挂。没说送，也没说借。', show('basket')],
        [PO, '过几天我还来。盆，我自己带。']),
      spring5: () => on('bhfence',
        ['', '两口池子，中间一道竹篱。这边是她，那边是他。'],
        [HIM, '阿渔。'],
        [HER, '嗯？'],
        [HIM, '没事。看看你还在不在。'],
        [HER, '泡你的。'],
        [HIM, '京城的澡堂子，一间挤三十个人，全站着泡。'],
        ['', '她笑得把水拍出去半池。', show('splash')],
        ask('bhfar', '怎么不早点回来？', '你站着泡了几回？'),
        if0('bhfar', HIM, '路远。水凉得又快。'),
        if1('bhfar', HIM, '一回。脚叫人踩了七下。'),
        [HIM, '我走的时候，这儿还是块草地。'],
        [HER, '你走的时候，我也不会挖温泉。手都泡皱了。', show('hand')],
        [HIM, '婆婆说，皱了才算泡过。'],
        [LAO, '你们俩小点声。这边还有人呢。', show('lao')]),
    },
  });
  L.WALK.spring = () => [[HIM, '西岸怎么冒热气？'], [HER, '我挖的。'], [HIM, '……挖什么？'], [HER, '挖着挖着，水就热了。']];
})(globalThis.G = globalThis.G || {});
