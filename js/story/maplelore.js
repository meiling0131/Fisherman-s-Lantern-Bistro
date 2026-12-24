// 枫桥的支线「一把伞」：阿舟在枫桥买了老伯最后一把伞，转手给了船上抱孩子的大嫂。伞还回来，路就通了；还到伞铺，敲过一回钟，再到桥心上数一数渔火。
// 想改这条线，改这里就行。只有文字和先后，枫桥的规矩在 places/maple.js，三幅画在 art/maplelore.js。不依赖 DOM。
(function (G) {
  'use strict';

  const L = G.Lore, { on, ask, if0, if1, show } = L.kit, HER = '阿渔', HIM = '阿舟';
  const SAO = '摇船的大嫂', LU = '小橹', SAN = '卖伞的老伯', SHU = '小沙弥无数', SENG = '耳背的老和尚', MAN = '赶路的书生';
  const home = (s) => s.tale.home > 0, aboard = (s) => home(s) && !!G.Town.at && !!G.Town.mate;      // 他回来了；这一趟他跟着来了

  G.Side.add({
    id: 'maple', rest: 1, free: true, apart: 3, when: (s) => s.towns.sand.been > 0 || s.day >= 12,
    steps: [
      { id: 'maple1', when: (s) => !s.open && s.clock < 17 },
      { id: 'maple2', place: 'maple', who: 'umb' },
      { id: 'maple3', place: 'maple', who: 'bell', dark: true },
      { id: 'maple4', place: 'maple', who: 'lamps', dark: true, when: (s) => s.clock >= 19 && (!home(s) || aboard(s)) },      // 他在家，就等他一块儿来的那一趟
    ],
    gifts: {
      maple1: () => ({ icon: 'boat', text: '渡口的船，往后也去枫桥' }),
      maple3: (s) => G.Evening.accept(s, { wine: 2 }),
      maple4: (s) => { G.Cards.add(s, 1, '第八盏渔火'); return { icon: 'lantern', text: '枫桥来的客人，往后下雨天也来' }; },
    },
  });

  L.add({
    guests: { mplu: { name: LU, seed: 918, hello: '鱼呢？说好的鱼。' }, mpman: { name: MAN, seed: 919, hello: '有热的吗？' } },      // 不来吃饭，只在画里：长相跟着 seed 走
    arcs: { maple: { name: '一把伞', icon: 'fu_mpumbrella', after: '枫桥来的客人，下雨天也撑着伞来。' } },
    hints: {
      maple1: '白天歇业的时候在小馆附近转转，渡口会来一条乌篷船。',
      maple2: '到渡口坐船去枫桥，把伞还给伞铺的老伯。',
      maple3: (s) => (s.towns.maple.open.temple ? '天黑以后，去枫桥的寺里，听小沙弥数钟。' : '跟枫桥的人多聊聊，等寺门开了，天黑以后去敲钟。'),
      maple4: (s) => (home(s) ? '傍晚五点以后叫上阿舟，去枫桥桥心数渔火。' : '夜里七点以后，站到枫桥的桥心数一数渔火。'),
    },
    facts: {
      mpwait: (s) => { const n = G.Year.nth(s); return n < 9 ? '好几个月' : n < 20 ? '大半年' : '一整年'; },
      mpsan: (s) => !!s.tale.met.umbrella,                           // 卖伞的老伯来小馆吃过饭
      mphim: (s) => (aboard(s) ? 'here' : home(s) ? 'home' : 0),     // 阿舟：跟着来了 | 在家 | 还没回来
    },
    uses: { maple1: ['home', 'mpwait', 'mpsan'], maple2: ['mpsan', 'mphim'], maple3: ['mphim'], maple4: ['mphim'] },
    scenes: {
      maple1: (f) => on('mpreturn',
        ['', '渡口靠过来一条乌篷船。一把伞先上了岸，底下露出两只小脚。'],
        [LU, '我是船！让一让！'],
        [SAO, `这是你家那位书生的伞。我打听了${f.mpwait}，都说他家门口有盏灯。`],
        ...(f.home
          ? [[HER, '你不是说，伞忘在船上了？'], [HIM, '是忘在船上了。……她的船上。']]
          : [f.mpsan ? [HER, '抱孩子的大嫂就是你呀！卖伞的老伯跟我讲过。'] : [HER, '他信里光说数渔火，没说淋了雨。'], [SAO, '那晚雨大，他把伞往我怀里一塞，扭头就跑。']]),
        ['', '撑开来，七个补丁，七种颜色。', show('open')],
        ask('mpuse', '怎么补了这么多？', '它遭了什么罪？'),
        if0('mpuse', LU, '它当过船，当过房子，还当过一回大象。'),
        if1('mpuse', SAO, '他拿它当船，当房子，就是不当伞。'),
        [HER, '该还给卖伞的老伯。枫桥怎么走？'],
        [SAO, '我的船天天跑枫桥，在渡口喊一声就捎上你。船钱不要。'],
        [LU, '要鱼！'],
        ['', '船走远了，小橹还张着两只胳膊，假装自己是那把伞。', show('leave')]),
      maple2: (f) => on('mpshop',
        ['', '一屋子的伞，开成一片。老伯接过去，先不看伞，看补丁。'],
        [SAN, '红的这块是被面。绿的这块，是谁家的裤脚。'],
        [HER, '伞骨都是好的。我来还你。'],
        ['', '他把伞转了半圈，停住了。伞面上一朵荷花，旁边蹲着一只蛙。', show('frog')],
        [SAN, '这是我老伴画的最后一把。本来不卖。'],
        [HER, '那怎么卖了？'],
        [SAN, '他站在雨里，跟她一个样，淋着还笑。'],
        ask('mpgive', '那更该还给你。', '我替她收着。'),
        if0('mpgive', SAN, '不收。伞不是谁的，是下雨的。'),
        if1('mpgive', SAN, '别收着，得撑。伞不是谁的，是下雨的。'),
        ['', '有人进来借伞。他递出去一把，名字也没问。', show('lend')],
        [HER, '……还得回来吗？'],
        [SAN, '你这不是回来了。']),
      maple3: (f) => on('mpbells',
        [SHU, '一百零七，一百零八，一百零九……又多了一下！'],
        [HER, '该是多少下？'],
        [SHU, '一百零八。有人说是十二个月、二十四节气、七十二候，正好一年。'],
        ask('mpring', '我来敲。', '我来数。'),
        if0('mpring', SHU, '行，你敲我数。轻点，它耳朵比师父好。'),
        if1('mpring', SHU, '行，我敲你数。你也会数错的。'),
        ['', '钟槌荡出去，整条河都跟着颤。一下，一下，数到一百零八。', show('ring')],
        ['', '小沙弥没撒手。他左右看看，偷偷又推了一下。', show('extra')],
        [HER, '好啊，多的那下是你敲的。'],
        [SHU, '……这下不算数。这下是敲给还没到家的船的。'],
        f.mphim === 'here' ? [HIM, '那晚我数了一百零九下，还当是自己困糊涂了。'] : f.mphim ? [HER, '我家那位那晚也听见了。他说一百零九，我还笑他。'] : [HER, '有条船在这儿泊过一晚。他写信说，半夜听见钟了。'],
        [SENG, '今晚又是一百零八下，没错吧？'],
        [SHU, '没错，师父！']),
      maple4: (f) => on('mpeighth',
        ...(f.mphim
          ? [['', '桥心的石板磨得发亮。阿舟往左挪了一步：「那年我站这儿。」'], [HIM, '一，二，三……七。还是七盏，一盏没换。', show('seven')]]
          : [['', '桥心的石板磨得发亮。那年，他就站在这儿。'], [HER, '一，二，三……七。还真是七盏。', show('seven')]]),
        ask('mpcount', '没有一盏咱家的。', '从右边再数一遍。'),
        ...(f.mphim
          ? [if0('mpcount', HIM, '那年没有。你往桥底下看。'), if1('mpcount', HIM, '七，六，五……咦，桥底下还有一盏。'), [HER, '第八盏……是咱家的船。', show('eight')]]
          : [if0('mpcount', '', '正要走，看见桥底下还亮着一盏。'), if1('mpcount', '', '从右往左，也是七盏。可是桥底下，还亮着一盏。'), [HER, '第八盏……是我自己的船。', show('eight')]]),
        ['', '雨说下就下。有个赶路的书生没带伞，拿书箱顶着头跑。', show('rain')],
        ...(f.mphim ? [[HIM, '哎，伞拿着！'], [HER, '……你又来了。']] : [[HER, '哎，伞拿着！']]),
        ['', '他撑着伞跑下桥，没一会儿又跑回来，把伞塞还给你。', show('back')],
        [MAN, '我的船就在桥底下。多谢，淋了一路，就这二十步没淋着。'],
        ['', '他站在雨里，淋着还笑。'],
        ...(f.mphim ? [[HER, '跟你一个样。']] : [[HER, '你家里，有人留着灯吧？'], [MAN, '你怎么知道？']])),
    },
  });
  L.WALK.maple = () => [[HER, '那把伞，如今晾在咱家屋里。'], [HIM, '补丁又多了？'], [HER, '还是七个。这回没人拿它当大象。']];
})(globalThis.G = globalThis.G || {});
