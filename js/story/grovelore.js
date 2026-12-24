// 「还礼」：农事本里掉出一包没拆的茶籽，竹溪就是这么走到的。四段：一包茶籽、茶山、九个罐子、还上了。
// 头一段在她的地边上讲，后三段到了竹溪、跟采茶的青姑说完那几句话就讲（places/grove.js 的 tell）；挑哪样还、差什么也在那里。画在 art/grovelore.js。
// 写法见 story/side.js 的 ARCS、story/lore.js 的 SCENES。老存档也从头看，不跟别的线排队。
(function (G) {
  'use strict';

  const L = G.Lore, { on, ask, if0, if1, show } = L.kit, QING = '采茶的青姑';
  const towns = (s) => s.towns.grove;

  // ---------- 茶树：讲完了，种得进自家的地 ----------
  G.Farm.add('grovetree', { name: '茶树', item: 'grovetea', grow: 18, again: 8, n: 1, when: ['spring', 'summer', 'autumn'], from: 'gift', where: '茶山的青姑那儿', note: '茶山的姐姐给的。还没还礼。……还上了。' });

  // ---------- 什么时候讲 ----------
  const HOE = ['plaque', 'spool', 'horse'];       // 头三样旧东西都挖出来了，农事本才翻到最后头
  const BY = 64;                                  // 离地边这么近（像素）
  /** 不营业的白天，在地边上；地离小馆远，站在地里不算在家：过了一天还没轮上，在小馆附近也说。 */
  const spare = (s) => !s.open && s.clock < 18 && (G.Farm.gap(G.player.x, G.player.y) < BY || (s.side.open.grove > 0 && s.day > Math.floor(s.side.open.grove / 24)));
  G.Side.add({
    id: 'grove', rest: 1, free: true, when: (s) => HOE.every((k) => s.farm.found[k]),
    steps: [{ id: 'grove1', quick: true, when: spare }, { id: 'grove2', place: 'grove', when: (s) => !!towns(s).said.seed },
      { id: 'grove3', place: 'grove', when: (s) => !!towns(s).said.jars }, { id: 'grove4', place: 'grove', when: (s) => G.GroveGift.LIST.some((q) => towns(s).said[q.id]) }],
    gifts: {
      grove4: (s) => {
        G.Farm.learn(s, 'grovetree', 'gift');
        return { icon: 'grovetea', text: '茶籽种得进自家的地了' };
      },
    },
  });

  // ---------- 说的话 ----------
  const SCENES = {
    // 一包茶籽
    grove1: (f) => on('groveseed',
      ['', '阿渔把农事本上的土抖了抖，抖出来一个纸包。'],
      ['', '油纸包得方方正正，没拆过。上头写着字。', show('words')],
      ['', '「茶山的姐姐给的。还没还礼。」'],
      ['阿渔', '老周！这是什么籽？'],
      ['', '老周凑过来看了看，没伸手。'],
      ['老周', '茶籽。东山路走到半道，有个岔口，进去就是茶山。'],
      f.road ? ['阿渔', '哪有岔口？我看见的全是竹子。'] : ['阿渔', '山上还有岔口？'],
      ['老周', '那就是岔口。没人走，竹子就过来坐着了。'],
      ask('owe', '我去还。', '还作数吗？'),
      if0('owe', '老周', '去吧。她那回空着手去的，抱着一包回来。'),
      if1('owe', '老周', '人不在了，礼还在。作数。'),
      ['', '他去柴房找出一把砍刀，磨了一下午。', show('knife')],
      ['老周', '岔口我砍开。你见了人，先听着。她说话，插不进嘴。'],
      !f.desert && ['老周', '东山路得修到二级。不通车，岔口开着也白开。']),

    // 茶山
    grove2: () => on('grovepick',
      ['', '青姑接过纸包，翻了个面，看见了那两行字。'],
      [QING, '她人呢？九年不捎个信。'],
      [QING, '是嫌我的茶，还是嫌我话多？'],
      ask('told', '她走了。', '她没嫌您。'),
      if0('told', QING, '走哪儿去了？信也不——'),
      if1('told', QING, '没嫌，那怎么也不——'),
      ['', '话说到一半，停住了。'],
      ['', '她转过身，接着采茶。手还是那么快。', show('pick')],
      ['', '采了半天，篓子里一片也没有。'],
      ['阿渔', '您的篓子……'],
      [QING, '风大，吹跑了。'],
      ['', '一点风也没有。嫩叶子在她脚边落了一圈。', show('fall')],
      [QING, '拆都没拆。……我一颗一颗挑的。'],
      ['阿渔', '她记着呢。说还没还礼。'],
      [QING, '谁要她还！']),

    // 九个罐子
    grove3: () => on('grovejars',
      ['', '茶寮后头一只矮柜，打开，里头九个罐子。'],
      [QING, '每年清明前，头一锅，给她留一罐。'],
      [QING, '头一年没来，我想，忙。第二年，我想，真忙。'],
      ['', '罐子上贴着年份，一年比一年写得大。', show('label')],
      ['阿渔', '怎么越写越大？'],
      [QING, '怕她看不见。'],
      ask('sent', '您没去找过她？', '您没自己喝？'),
      if0('sent', QING, '走到过岔口。竹子长得比我走得快。'),
      if1('sent', QING, '开过一罐。一个人喝，太香了，又封上了。'),
      ['', '农事本翻到最后一页，也是那笔字。', show('book')],
      ['', '「还礼：想了三样，都不够好。」'],
      ['阿渔', '三样都写着呢，我念给您听——'],
      [QING, '别念！念了，我就得挑。'],
      [QING, '她挑不出来的，你替她挑。']),

    // 还上了
    grove4: (f) => on('grovecups',
      ['', '阿渔把东西放在桌上，往她那边推了推。', show(f.grovegift || 'lamp')],
      ...{
        lamp: [[QING, '就这个？'], ['', '她把灯点上，提到门口，照了照上山的路。', show('lit')], [QING, '山路黑，我摸了九年。'], [QING, '……就是这个。']],
        paste: [[QING, '就这个？'], ['', '她揭开坛子，蘸了一指头，皱起眉来。', show('lit')], [QING, '咸的。她做的，就这么咸。'], [QING, '……就是这个。']],
        seeds: [[QING, '就这个？我山上什么都有。'], ['', '她把纸包拨开：青菜、豆子、萝卜，混了一小把。', show('lit')], [QING, '……没有这个。'], [QING, '就是这个。']],
      }[f.grovegift || 'lamp'],
      ['', '她搬出第九罐，拍开封口，摆了三个杯子。', show('cups')],
      ['阿渔', '就咱们两个。'],
      ['', '她像没听见，把空着的那杯也倒上了。', show('pour')],
      ask('sip', '好喝。', '烫！'),
      if0('sip', QING, '那是。等了一年的茶。'),
      if1('sip', QING, '烫就对了。她从来不等凉，一边喊一边喝。'),
      [QING, '那包籽，种了吧。别学她，光收着。'],
      ['', '「还没还礼」底下，阿渔添了三个字：还上了。', show('done')]),
  };

  const lack = (s) => G.GroveGift.list(s).filter((q) => q.have < q.need).map((q) => `${q.name} ${q.have}/${q.need}`).join('、');
  L.add({
    scenes: SCENES,
    arcs: { grove: { name: '还礼', icon: 'grovetea', after: '竹溪的客人来得更多了。茶籽种得进自家的地。' } },
    hints: {
      grove1: '农事本里像是夹着东西。白天不营业的时候，到地边上走走。',
      grove2: (s) => (s.buildings.road < 2 ? '茶山在东山路半道的岔口里头。东山路修到 2 级，车才进得去。' : '到村东坐车去竹溪，把那包茶籽拿给采茶的青姑看。'),
      grove3: (s) => (!towns(s).open.hill ? '青姑叫你上茶山。去竹溪，跟她学采茶。' : towns(s).bag.fry ? '青姑有样东西要给你看。过一天再去竹溪找她。' : '在竹溪的茶山上采三把鲜叶，自己炒一锅茶。'),
      grove4: (s) => { const q = G.GroveGift.of(s); return !q ? '三样里头替她挑一样。去竹溪，看看那九个罐子。' : G.GroveGift.ready(s) ? `${q.name}备齐了。带去竹溪，给青姑。` : `备${q.name}：${lack(s)}。`; },
    },
    facts: { grovegift: (s) => { const q = G.GroveGift.of(s); return q ? q.id : ''; } }, uses: { grove1: ['road', 'desert'], grove4: ['grovegift'] },
  });
  /** 还上了礼，中秋走回家的路上就说起那罐茶。 */
  G.join(L.WALK, { grove: () => [['阿舟', '柜子上那罐茶，底下写着我的名字。'], ['阿渔', '茶山的姐姐留的，第十罐。'], ['阿舟', '前头九罐呢？'], ['阿渔', '开了一罐。剩下的等你去，她要当面数落你。']] });
})(globalThis.G = globalThis.G || {});
