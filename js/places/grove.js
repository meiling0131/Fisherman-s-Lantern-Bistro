// 竹溪：竹海和茶山，从东山路半道的岔口进去。熊猫在 grovepanda.js，炒茶、割蜜在 grovework.js，故事在 story/grovelore.js。
(function (G) {
  'use strict';

  const at = G.TownMap.at, HER = '阿渔', HIM = '阿舟', TILE = G.TILE, W = G.GroveSky, F = G.TeaFry, P = G.Panda, B = G.Bees;
  const QING = '采茶的青姑', SHUI = '撑筏的水伯', MAO = '挖笋的阿冒', QI = '编竹的齐爷', XIAN = '喝茶的老闲', BAI = '画雾的白先生', YANG = '养蜂人', TONG = '掌勺的筒婶';
  const me = (s) => s.towns.grove, bag = (s, k) => me(s).bag[k] || 0;
  const later = (area) => (s, m) => m.open[area] && s.day > m.open[area];
  const past = (s, id) => G.Side.past(s, id), due = (s, id) => G.Side.at(s, id);
  const hello = (o, text) => G.bus.emit('town:hello', { x: (o.x + o.w / 2) * TILE, y: o.y * TILE, text }), panel = (name) => G.bus.emit('ui:open', { panel: name }), look = { label: '看看', late: 4 };

  // ---------- 还什么礼 ----------
  // 三样里挑一样，备齐，隔一夜带来；没送以前随时改。bag：gift 第几样，picked 哪天挑的，sown 那天地里收过几格
  const K = (G.GroveGift = {}), WHAT = { wood: ['wood', '木材'], coins: ['coin', '金币'], crop: ['farm', '地里收的菜'] };
  K.LIST = [
    { id: 'lamp', icon: 'lantern', name: '一盏灯', ask: { wood: 12, coins: 120 } },
    { id: 'paste', icon: 'soy', name: '一坛豆子酱', ask: { bean: 4, soy: 3 } },
    { id: 'seeds', icon: 'farm', name: '一包种子', ask: { crop: 12 } },
  ];
  K.of = (s) => K.LIST[bag(s, 'gift') - 1];
  K.on = (s) => due(s, 'grove4');
  K.choose = (s, i) => {
    if (!K.on(s) || !K.LIST[i]) return false;
    Object.assign(me(s).bag, !K.of(s) && { picked: s.day, sown: s.farm.total }, { gift: i + 1 });
    G.bus.emit('grove:gift', K.LIST[i]);
    return true;
  };
  /** 要备什么。 */
  K.list = (s, q = K.of(s)) => Object.entries(q ? q.ask : {}).map(([it, need]) => {
    const [icon, name] = WHAT[it] || [it, G.ITEMS[it].name], have = it === 'crop' ? q === K.of(s) && s.farm.total - bag(s, 'sown') : WHAT[it] ? s[it] : G.Town.have(s, it);
    return { icon, name, need, have: G.clamp(+have, 0, need) };
  });
  K.ready = (s) => !!K.of(s) && s.day > bag(s, 'picked') && K.list(s).every((q) => q.have >= q.need);
  const bring = K.LIST.map((q) => ({ id: q.id, who: 'qinggu', ask: q.ask.crop ? null : q.ask, when: (s) => K.on(s) && K.of(s) === q && K.ready(s), lines: [[QING, '背后藏的什么？'], [HER, '还礼的。'], [QING, '……进来说。外头风大。']] }));

  G.Decor.add('play', 'floor', 'grovebear', '竹编小熊猫', 1, 1, 8, 0, 8, '齐爷编的，坐在墙角啃竹子', { use: 'look', label: '看看', say: ['它抱着一截竹子。昨天好像不是这么抱的', '给它换了根新的。它没谢'] });
  G.Decor.add('home', 'floor', 'grovejar', '第十罐茶', 1, 1, 10, 0, 8, '阿渔炒的，青姑封的。贴着今年的年份', { use: 'look', label: '闻一闻', say: ['开了一条缝。茶山上的风，还在里头', (s) => (s.tale.home ? '少了一撮。问谁谁不认' : '这一罐不动，等他回来')] });
  G.Decor.add('wall', 'wall', 'grovefog', '雾图', 1, 1, 26, 0, 5, '一张白纸，画的是雾', { use: 'look', label: '看看', say: ['今天雾散了一点。……没有', '客人都问，纸挂反了没有'] });
  G.Decor.add('play', 'wall', 'grovechime', '竹风铃', 1, 1, 22, 0, 4, '篾是拿牙咬出来的', { use: 'tune', label: '拨一下', say: ['叮叮咚咚，像有人踩着竹桥过来了', '响完了，还晃着'] });

  // ---------- 竹筏 ----------
  const ROCKS = ['老张', '老张他媳妇', '他们家老大', '老二', '老三', '丈母娘', '看门的'];      // 水伯给石头起的名字
  const stones = (r) => r.items.filter((q) => q.kind === 'rock');
  function bump(r) {
    if (r.shake < 0.3 || r.hit === r.s) return '';
    const near = stones(r).filter((q) => q.off).sort((a, b) => Math.abs(a.s - r.s) - Math.abs(b.s - r.s))[0];
    r.hit = r.s; r.bumps = (r.bumps || 0) + 1;
    r.du = r.u < near.u ? -120 : 120;
    return `撞着${ROCKS[stones(r).indexOf(near)] || '一块不认得的'}了！`;
  }
  const RAFT = {
    id: 'raft', name: '竹筏', go: ['上筏子', '撑一趟', '一路漂到底'], area: 'creek', w: 25, gem: '竹叶船', prize: { groveayu: 1, coins: 12 },
    feel: { push: 26, slow: 104, fast: 166, side: 92, ease: 0.46, hop: { t: 0.6, h: 9 }, fly: { t: 0.74, h: 17 } },
    mix: ['line', 'wave', 'gate', 'line', 'hop', 'fly', 'wave', 'gate', 'line', 'hop'], shout: bump,
    after: (s, r) => { const n = r.bumps || 0; me(s).bag.bumps = n; return n ? `撞着 ${n} 家。都认得你了` : '一家也没碰着。老张说：稀客'; },
    path: [[352, 344], [353, 372], [366, 398], [410, 414], [486, 410], [560, 420], [640, 428], [720, 416], [800, 410], [868, 424], [908, 462], [904, 510], [856, 544], [780, 550], [700, 538], [620, 542], [540, 556], [476, 566], [436, 590], [424, 632], [428, 680]],
  };

  // ---------- 镇外头 ----------
  const OUT = {
    areas: { hill: '茶山', wood: '竹林', creek: '溪上', bees: '蜂场' },
    curios: { grovebud: { name: '鲜叶', all: 9 }, groveknife: { name: '篾刀', all: 1 } },
    talks: [
      { id: 'seed', who: 'qinggu', when: (s) => due(s, 'grove2'), lines: [
        [QING, '买茶下头市集买，山上不零卖。'], [HER, '我来还礼的。'], [QING, '还谁的礼？'], ['', '你把那包茶籽拿了出来。'],
      ] },
      { id: 'hill', who: 'qinggu', open: 'hill', when: (s) => !due(s, 'grove2'), lines: [
        [QING, '手空着的，都来采。上山的口子，我给你开了。'], [HER, '怎么算嫩？'], [QING, '掐得动的就是嫩的。掐不动的，是你手软。'], { ask: 'much', opts: ['采多少算够？', '采坏了怎么办？'] },
        { on: 0, lines: [[QING, '三把一锅。少了，锅空着烧，要骂人的。']] }, { on: 1, lines: [[QING, '采坏了自己喝。喝两回，手就准了。']] },
        [QING, '采够了，去茶寮边上那口锅，自己炒。'],
      ] },
      ...bring,
      { id: 'jars', who: 'qinggu', when: (s, m) => due(s, 'grove3') && s.day > m.open.hill && m.bag.fry > 0, lines: [
        [QING, '来。有样东西，给你看。'], ['', '她在围裙上擦了三遍手。'],
      ] },
      { id: 'fry', who: 'qinggu', give: { grove_shrimp: 1 }, when: (s, m) => m.bag.fry > 0, lines: [
        [QING, '你炒的那锅，我闻见了。'], [HER, '怎么样？'], (s) => (bag(s, 'fine') ? [[QING, '……没得挑。挑不出来，难受。']] : [[QING, '喝得。下回手再听话点。']]),
        [QING, '抓一把，跟河虾一道下锅。虾仁是白的，茶是绿的。'], { ask: 'brew', opts: ['茶水也倒进去？', '茶叶也能吃？'] },
        { on: 0, lines: [[QING, '倒一勺。剩下的你自己喝了，别糟蹋。']] }, { on: 1, lines: [[QING, '我吃了三十年。你看我这嘴，苦过没有？']] },
      ] },
      { id: 'tea', who: 'laoxian', give: { toon: 2 }, when: (s, m) => m.bag.fry > 0, lines: [
        [XIAN, '闻着了，新炒的！来一杯，喝完就走。'], ['', '他抿了一口。又抿了一口。'], (s) => (bag(s, 'fine') ? [[XIAN, '好茶。这杯得慢点喝。']] : [[XIAN, '有股锅巴香。好，管饱。']]),
        [XIAN, '没带钱。这两把香椿，本来是带回家炒蛋的。'], [HER, '家里不是等着？'], [XIAN, '喝完这杯就走。'],
      ] },
      { id: 'wood', who: 'amao', open: 'wood', when: later('hill'), lines: [
        [MAO, '嘘！别踩。笋在拱土呢，我听见的。'], [MAO, '里头多着！就是有只熊猫，专等你挖出来。'], { ask: 'rob', opts: ['它抢你的？', '你抢得过它？'] },
        { on: 0, lines: [[MAO, '它不抢。它先坐下，再看着你。']] }, { on: 1, lines: [[MAO, '它四十七，我一。那一回它睡着了。']] },
        [MAO, '锄头给你。……你替我赢一回。'],
      ] },
      { id: 'score', who: 'amao', give: { grove_shoot: 1 }, when: (s, m) => m.bag.tug > 0, lines: [
        [MAO, '赢了没有？'], (s) => { const { her, bear } = P.score(s); return [[HER, bear ? `${her}比${bear}。` : '赢了。它滚了一圈。'], [MAO, bear ? '打平也算赢！我那会儿是零比四十七。' : '赢了？！……它滚的时候，你看清是朝哪边没有？']]; },
        [MAO, '笋挖回去就得烧，搁一夜就老了。油多，酱油也多。'], [HER, '它不来抢？'], [MAO, '油焖的它不爱吃。所以我家天天油焖。'],
      ] },
      { id: 'creek', who: 'shuibo', open: 'creek', when: later('wood'), lines: [
        [SHUI, '水正好。会撑筏不会？'], [HER, '船会。'], [SHUI, '筏不是船。船听你的，筏听水的。'], { ask: 'pole', opts: ['那我干什么？', '撞着石头呢？'] },
        { on: 0, lines: [[SHUI, '往边上靠一靠。它半天才答应，你别催。']] }, { on: 1, lines: [[SHUI, '说声对不住。头一块是老张，后头是他一家子。']] },
        [SHUI, '码头上那张归你撑。一路到底，别回头。'],
      ] },
      { id: 'rocks', who: 'shuibo', give: { wood: 10 }, when: (s, m) => !!m.best.raft, lines: [
        [SHUI, '见着老张了？'], (s) => (bag(s, 'bumps') ? [[HER, '见着了。撞的。'], [SHUI, '他不记仇。他媳妇记。']] : [[HER, '绕过去了。'], [SHUI, '那你欠他一声好。']]),
        [SHUI, '前年发水，老张往下挪了三尺。第二年，他媳妇也挪了三尺。'], [HER, '水推的？'], [SHUI, '水推的。……我愿意当她是自己走的。'], [SHUI, '旧篙劈了，给你当柴。轻点声，它们听得见。'],
      ] },
      { id: 'yard', who: 'yangfeng', open: 'bees', when: later('creek'), lines: [
        ['', '养蜂人收了摊子，帽子上还歇着一只蜂。'], ['', '他看看你，往溪的下头指了指。'], { ask: 'bee', opts: ['蜂都在那边？', '它不蜇人吧？'] },
        { on: 0, lines: [[YANG, '（点点头。两只手比了好大一圈。）']] }, { on: 1, lines: [[YANG, '（两只手往下按了按：慢慢走。）']] },
        ['', '他把一把软刷子塞给你，先走了。'], ['', '帽子上那只蜂，飞到前头，等了等他。'],
      ] },
      { id: 'honey', who: 'yangfeng', give: { grove_honeyfish: 1 }, when: (s, m) => m.bag.honey > 0, lines: [
        ['', '他蘸了一点蜜，抹在一条香鱼上。'], [HER, '火大点，还是小点？'], ['', '他比了个大火，自己先往后躲了一步。'], [HER, '知道了，小火。蜜要糊的。'],
      ] },
      { id: 'bite', who: 'qiye', when: later('wood'), lines: [
        ['', '他把一根篾咬开个口子，一撕到底。'], [HER, '您怎么不用刀？'], [QI, '刀丢在竹林里了。挖笋那天丢的，十一年了。'], { ask: 'teeth', opts: ['我替您找找。', '牙不疼吗？'] },
        { on: 0, lines: [[QI, '找它干什么。……木头把，缠着红绳。']] }, { on: 1, lines: [[QI, '疼。所以编得慢，编得慢，才编得好。']] },
      ] },
      { id: 'knife', who: 'qiye', when: (s, m) => m.said.bite, ask: { groveknife: 1 }, give: { grovechime: 1 }, lines: [
        [QI, '这把篾刀……'], ['', '他翻来覆去看了三遍，又舔了舔剩下的四颗牙。'], [HER, '是您的吧？红绳还在。'], [QI, '……我的牙，白掉了。'], [HER, '这些年怎么不再买一把？'], [QI, '总觉着，明天就找着了。'], [QI, '这只风铃拿去。牙咬的，最后一只。'],
      ] },
      { id: 'fog', who: 'baihua', give: { grovefog: 1 }, when: (s, m) => m.seen.mist, lines: [
        [BAI, '早上那场雾，你也看见了？'], [HER, '看见了。白的。'], [BAI, '内行！'], ['', '他把画卷好，递过来。打开一看，一张白纸。'], { ask: 'blank', opts: ['画得真像。', '……画呢？'] },
        { on: 0, lines: [[BAI, '知音哪。外行都问我，山在哪儿。']] }, { on: 1, lines: [[BAI, '在里头。等雾散了，就看见山了。']] },
        [BAI, '挂在屋里吧。天好的时候，兴许散一点。'],
      ] },
      { id: 'name', who: 'panda', when: (s) => P.fed(s) >= P.NEED, lines: [
        ['', '它啃完了，没走。往你这边挪了挪。'], ['', '又挪了挪。靠上了。'], [HER, '……沉。'], { ask: 'bear', opts: P.NAMES.map((q) => `就叫你${q}吧`) },
        { on: 0, lines: [['', '饭团打了个嗝，算是答应了。']] }, { on: 1, lines: [['', '歇歇已经睡着了。']] },
        ['', '你一动，它就醒。一醒，就看你手里。'],
      ] },
      { id: 'tenth', who: 'qinggu', give: { grovejar: 1 }, when: (s) => past(s, 'grove4') && s.day > Math.floor(s.side.seen.grove4 / 24), lines: (s) => [
        ['', '她从柜子里抱出一罐，底下贴着今年的年份。'], [QING, '你炒的那锅，我封了一罐。第十罐。'],
        ...(G.Town.mate ? [['', '她没给你，塞给了阿舟。'], [HIM, '……沉。'], [QING, '沉就对了。攒了九年呢。']]
          : s.tale.home ? [[QING, '拿回去，给她儿子。'], [HER, '他要问，前头九罐呢。'], [QING, '叫他自己来拿。']] : [[QING, '给她儿子留着。'], [HER, '他还没回来。'], [QING, '回来再开。茶又不会走。']]),
      ] },
      { id: 'son', who: 'qinggu', when: (s, m) => m.said.tenth && s.day > m.said.tenth && !!G.Town.mate, lines: [
        [QING, '转过来，我看看。'], ['', '阿舟转了过来。'], [QING, '眉毛像她。'], [QING, '偷喝酒，睡了两天的，是你吧？'], [HIM, '……就一口。'],
        [QING, '那回她给我写了三张纸，两张是骂你。'], [HIM, '第三张呢？'], [QING, '三个字：「他醒了。」'],
      ] },
      { id: 'leave', who: 'laoxian', give: { coins: 60 }, when: (s, m) => m.said.tea && s.day >= m.said.tea + 4, lines: [
        [XIAN, '这杯喝完，今天真走了。'], ['', '他站起来，走了三步。又回来了。'], [XIAN, '忘了问，明天炒不炒茶？'], [HER, '炒。'], [XIAN, '那我明天再走。……茶钱先放这儿。'],
      ] },
    ],
    slopes: [RAFT],
    dig: { name: '挖笋', n: (s) => (W.raining(s) ? 6 : 4), at: { wood: [[5, 31], [11, 31], [4, 33], [15, 35], [5, 35], [14, 32], [16, 33], [4, 37], [7, 31], [15, 38], [16, 31], [13, 37]] }, loot: [
      { it: 'groveshoot', n: 2, w: 82 }, { it: 'coins', n: 40, w: 8 }, { it: 'groveknife', w: 10, pity: 6, when: (s, m) => m.said.bite },
    ] },
    wild: [
      { item: 'grovebud', each: 1, n: (s) => (W.after(s) ? 6 : 4), at: { hill: [[37, 18], [46, 18], [52, 18], [59, 18], [39, 14], [45, 14], [52, 14], [58, 14], [41, 10], [46, 10], [53, 10], [47, 6]] } },
      { item: 'grovenet', each: 1, n: (s) => (W.after(s) ? (s.clock < 10 ? 5 : 3) : 2), at: { wood: [[3, 28], [8, 27], [12, 28], [9, 41], [13, 42], [6, 43], [18, 41], [6, 25]] } },
    ],
    makes: { grovetea: { how: '炒', act: 'wok', area: 'hill' }, grovehoney: { how: '割', act: 'hive', area: 'bees' } },
    sights: [
      { id: 'bridge', name: '竹桥', at: [22, 10], high: 0.5, say: '水底下，还有一座桥。' },
      { id: 'stone', name: '溪底的石头', at: [19, 14], high: 0.5, say: '水太清了，石头没处躲。' },
      { id: 'top', name: '茶山顶', at: [51, 7], area: 'hill', high: 0.3, say: '一道一道，像刚梳过头。' },
      { id: 'mist', name: '雾上来了', at: [48, 11], area: 'hill', r: 90, high: 0.4, when: (s) => s.clock < 9.5, say: '雾走到山腰，坐下歇了歇。' },
      { id: 'sea', name: '竹海里头', at: [5, 27], area: 'wood', high: 0.9, say: '天只剩一条缝，还是绿的。' },
      { id: 'nap', name: '它睡着了', at: [5, 40], area: 'wood', r: 56, when: () => P.asleep(), say: '睡着的时候，最像石头。' },
      { id: 'bloom', name: '蜂场的花', at: [55, 42], area: 'bees', say: '花开得嗡嗡响。' },
      { id: 'glow', name: '夜里的水潭', at: [26, 43], area: 'creek', night: true, say: '亮的都掉进水里了。晃一晃，没灭。' },
    ],
    gift: 'grovebear',
    fame: (s) => (past(s, 'grove4') ? 0.05 : 0),
    acts: Object.assign({
      wok: {
        handy: (s) => (F.ready(s) ? { label: '炒茶' } : look),
        call: (s) => (F.ready(s) ? '炒一锅茶' : ''),
        use: (s, o) => (F.ready(s) ? panel('teafry') : hello(o, me(s).open.hill ? `锅还热着。鲜叶 ${F.buds(s)}/${F.NEED} 把，够了就能炒` : '一口大铁锅，擦得能照见人')),
        mark: (s) => (F.ready(s) ? 'grovebud' : ''),
      },
      jars: {
        handy: (s) => (K.on(s) && !K.of(s) ? { label: '挑一样' } : look),
        call: (s) => (K.on(s) && !K.of(s) ? '想想还什么礼' : ''),
        use: (s, o) => (K.on(s) ? panel('grovegift') : hello(o, '九只罐子，空了一只')),
      },
      hive: {
        handy: (s) => (B.left(s) ? { label: '开箱' } : look),
        call: (s) => (!B.left(s) ? '' : B.want ? '别动，等蜂散开' : '割蜜'),
        lead: () => (B.want ? { x: G.player.x, y: G.player.y, label: '别动，等蜂散开' } : null),
        use(s, o) {
          if (!B.left(s)) return hello(o, '盖好了。剩下的，是它们自己的');
          if (B.calm()) return panel('grovehive');
          B.want = true;
          hello(o, '嗡——站着别动，等它们散开');
        },
        mark: (s) => (B.left(s) ? 'grovehoney' : ''),
      },
    }, P.acts),
    enter: (s) => { X.up = {}; B.reset(); P.enter(s); },
    tick: (dt, s) => { tell(s); P.tick(dt, s); B.tick(dt, s); if (W.snowy(s)) shrug(); },
  };

  /** 跟青姑说完话，下一段跟着就讲。 */
  function tell(s) {
    const q = G.Side.step(s, 'grove');
    if (q && q.place === 'grove' && !G.Side.playing && G.Side.due(s) === q.id) G.Side.play(q.id);
  }

  // ---------- 冬天的竹子 ----------
  // 压着雪弯下来，人走过去就弹起来。up：哪几丛弹过了
  const X = (G.GroveBamboo = { up: {}, key: (o) => o.x + ',' + o.y });
  function shrug() {
    const p = G.player;
    if (!p.moving) return;
    const o = G.map.objects.find((q) => q.kind === 'culm' && !X.up[X.key(q)] && Math.abs((q.x + 0.5) * TILE - p.x) < 22 && Math.abs((q.y + 0.5) * TILE - p.y) < 22);
    if (!o) return;
    X.up[X.key(o)] = 1;
    G.bus.emit('grove:shrug', { x: (o.x + 0.5) * TILE, y: (o.y + 1) * TILE });
  }

  // 竿子在地上，梢头搭在头顶上，人走到底下就淡下去
  const CULMS = [[1, 23], [4, 23], [6, 23], [8, 23], [10, 23], [12, 23], [1, 24], [3, 24], [10, 24], [1, 25], [3, 25], [8, 25], [10, 25], [1, 26], [3, 26], [7, 26], [11, 26], [13, 26], [1, 27], [1, 28], [1, 29], [4, 29], [9, 29], [13, 29], [1, 30], [4, 30], [9, 30], [13, 30], [1, 32], [1, 33], [1, 34],
    [1, 35], [1, 36], [11, 36], [1, 37], [8, 38], [18, 38], [20, 38], [8, 39], [10, 39], [18, 39], [20, 39], [1, 40], [8, 40], [10, 40], [1, 42], [3, 42], [4, 43], [8, 43], [10, 43], [12, 43], [1, 44], [3, 44], [5, 44], [7, 44], [10, 44], [12, 44]];

  G.Town.add('grove', {
    name: '竹溪', land: '竹海', road: 2, hours: 0.5, open: (s) => past(s, 'grove1'), water: '溪里', fish: 'groveayu', dish: 'grove_tube', give: 3, goods: { toon: 7, mushroom: 6 },
    desc: '一溪清水，满山的竹子和茶',
    mate: (s) => s.tale.home > 0,
    mateSays: () => ['我娘提过这儿。说有个姐姐，话比她还多。', '竹子这么高，喊一声，得半天才落下来。', '你走前头，我看着熊猫。……它也看着我。'],
    taste: { salt: 1, sweet: 1, sour: 0, hot: 0, aroma: 3 },
    master: { id: 'tongshen', name: TONG, ask: '溪里的香鱼，塞进竹筒，架在火上烤。叉三条来，我教你。', done: '竹筒裂了，鱼就熟了。吃完一劈，添进灶里。我三十年没洗过碗。', known: '竹筒要青的。黄的，它先熟。' },
    second: { dish: 'grove_ball', ask: '都说你菜做得好。这锅鱼圆汤我不轻易教——它得用碗。', done: '鱼圆自己浮起来，就好了。……碗你洗。' },
    food: {
      fish: { groveayu: { name: '香鱼', zones: ['pool', 'pool_deep'], tier: 1, hand: 0, cruise: 1.3, flee: 3.2, alert: 1.9, from: 6, to: 24, count: 6, len: 11, cm: 22 } },
      items: {
        grovetea: { name: '茶叶', kind: 'side', worth: 15, taste: { aroma: 2 } }, groveshoot: { name: '春笋', kind: 'side', worth: 9, taste: { sweet: 1 } },
        grovenet: { name: '竹荪', kind: 'side', worth: 19, taste: { aroma: 1 } }, grovehoney: { name: '蜂蜜', kind: 'side', worth: 14, taste: { sweet: 2 } },
      },
      recipes: {
        grove_tube: { name: '竹筒香鱼', tier: 3, needs: { groveayu: 1, mushroom: 1 }, time: 11, price: 126, style: 'heat' },
        grove_shoot: { name: '油焖笋', tier: 3, needs: { groveshoot: 2, soy: 1 }, time: 9, price: 122, style: 'heat' },
        grove_shrimp: { name: '新茶虾仁', tier: 4, needs: { shrimp: 3, grovetea: 1 }, time: 10, price: 192, style: 'toss' },
        grove_honeyfish: { name: '蜜汁香鱼', tier: 4, needs: { groveayu: 1, grovehoney: 1 }, time: 11, price: 214, style: 'heat' },
        grove_ball: { name: '竹荪鱼圆汤', tier: 5, needs: { bass: 1, grovenet: 2, mushroom: 1 }, time: 15, price: 285, style: 'stew' },
      },
    },
    folk: [
      { id: 'qinggu', name: QING, axis: 'aroma', say: '香！别的我都不挑，就这一样，差一点我也闻得出来。', more: ['手别停，嘴也别停。我两样一起来，哪样也没耽误。', '一芽一叶。多一叶，那是给牛喝的。', '下过雨，叶子一夜就长出来。人就得走得快。'] },
      { id: 'shuibo', name: SHUI, axis: 'salt', say: '盐放一点点就好。咸了要喝水，水里都是我的熟人。', more: ['那块圆的叫老张。旁边那块，是他媳妇。', '筏子不用使劲。水知道往哪儿走，你别跟它抢话。', '香鱼专挑石头边上待，石头上长的那层，它爱啃。'] },
      { id: 'amao', name: MAO, axis: 'hot', say: '辣的不要！一吃就吸鼻子，一吸鼻子，就听不见笋了。', more: ['嘘——听见没有？它在拱土。', '它赢我四十七回。我赢过一回，那回它睡着了。', '它吃笋先坐好，一层一层撕了皮，比我娘还讲究。'] },
      { id: 'qiye', name: QI, axis: 'sour', say: '酸的不要。牙就剩四颗了，要留着咬篾。', more: ['编个篮子，编着编着就有了耳朵。……又是一只熊猫。', '都叫我齐爷。牙不齐，姓齐。', '竹子是空心的，所以存得下风。'] },
      { id: 'yangfeng', name: YANG, axis: 'sweet', say: '（他伸出小指头，比了指甲盖那么一点。）', get more() { return B.says(G.state); } },
      { id: 'laoxian', name: XIAN, more: ['这杯？这杯是下一杯了。喝完就走。', '家里等我吃饭呢。……等了二十年了吧。', '茶凉了叫我。凉了，我就走。'] },
      { id: 'baihua', name: BAI, more: ['画完了。……画的是雾。', '有人说我这张是白纸。外行。', '等了一早上，雾来了，山没了。正好，省墨。'] },
    ],
    hello: ['路上有笋，别踩着。也别跟它抢，我说的是熊猫。', '竹子响的时候，像在下雨。下雨的时候，像竹子在响。'],
    fest: {
      solstice: '今天夜最长。筒婶煮了一大锅，碗还是没有。', eve: '竹子扔进火里，啪的一声，年就来了。', newyear: '新年好！茶是旧的，人是新的。', lantern: '齐爷扎了一山的灯，每一盏都有耳朵。',
      qingming: '清明前的茶最嫩。青姑今天谁也不理。', dragon: '溪里划不开龙船，我们赛竹筏。谁慢，谁赢。', seven: '竹梢上那颗最亮的是织女。底下那颗会飞的，不是。', moon: '月亮挂在竹梢上，摇一摇，也不掉。',
    },
    way: {
      go: ['过了岔口，两边全是竹子，天只剩一条缝。', '车轮压着竹叶，沙沙的，像有人跟着走。'],
      back: ['竹子往两边让开，又看见海了。', '袖子上全是茶味，风吹了一路，没吹散。'],
    },
    notes: ['夜里没听见竹子响，翻了两回身。', '枕头真软。我们那儿，枕的是竹筒。', '熊猫没跟来。……我数过了，没跟来。'],
    games: {},
    map: {
      rows: ROWS(),
      tree: 'clump', start: { x: 3, y: 9 },
      things: [
        { kind: 'branch', act: 'branch', x: 2, y: 4, w: 5, h: 3, tall: 34, stands: at([4, 7], [3, 7]) },
        { kind: 'tubestove', act: 'master', x: 8, y: 5, w: 4, h: 2, tall: 26, stands: at([9, 7], [10, 7]) },
        { kind: 'bazaar', act: 'market', x: 13, y: 5, w: 5, h: 2, tall: 24, stands: at([15, 7], [14, 7], [16, 7]) },
        { kind: 'cart', act: 'cart', x: 1, y: 11, w: 2, h: 2, tall: 12, stands: at([3, 11], [3, 12]) },
        { kind: 'bamhouse', x: 3, y: 15, w: 5, h: 3, tall: 34, v: 0 },
        { kind: 'bamhouse', x: 10, y: 17, w: 5, h: 3, tall: 34, v: 1 },
        { kind: 'splints', x: 6, y: 12, w: 2, tall: 14 },
        { kind: 'folk', act: 'folk', id: 'qiye', x: 8, y: 13 },
        { kind: 'folk', act: 'folk', id: 'yangfeng', shut: 'bees', x: 13, y: 12 },
        { kind: 'folk', act: 'folk', id: 'amao', x: 15, y: 21 },
        { kind: 'folk', act: 'folk', id: 'shuibo', x: 18, y: 19 },
        { kind: 'teahouse', x: 26, y: 4, w: 6, h: 3, tall: 36 },
        { kind: 'wok', act: 'wok', x: 32, y: 6, w: 2, tall: 10, stands: at([32, 7], [33, 7]) },
        { kind: 'cabinet', act: 'jars', x: 25, y: 6, tall: 18, when: (s) => past(s, 'grove3'), stands: at([25, 7], [26, 7]) },
        { kind: 'teaset', x: 28, y: 8, w: 2, tall: 6 },
        { kind: 'folk', act: 'folk', id: 'laoxian', x: 27, y: 8 },
        { kind: 'easel', x: 27, y: 14, tall: 14 },
        { kind: 'folk', act: 'folk', id: 'baihua', x: 28, y: 14 },
        { kind: 'baskets', x: 30, y: 17, tall: 8 },
        { kind: 'folk', act: 'folk', id: 'qinggu', x: 31, y: 17 },
        // 茶山
        { kind: 'teagate', act: 'gate', shut: 'hill', x: 34, y: 18, h: 2, tall: 12, stands: at([33, 18], [33, 19]), say: '篱笆上挂着一只空茶篓。' },
        { kind: 'teahut', x: 49, y: 6, w: 4, tall: 28 },
        // 竹林
        { kind: 'culmbar', act: 'gate', shut: 'wood', x: 15, y: 22, w: 3, tall: 16, stands: at([16, 21], [17, 21]), say: '竹子横着绑了三道，绑得很认真。' },
        { kind: 'fence', x: 1, y: 22, w: 14, tall: 4 },
        ...CULMS.flatMap(([x, y], i) => [{ kind: 'culm', x, y, tall: 62, v: i % 4 }, { kind: 'crown', flat: true, x: x - 1, y: y - 2, w: 3, tall: 34, v: i % 4, root: x + ',' + y }]),
        ...[[0, 23], [4, 23], [8, 23], [13, 25], [7, 25], [13, 28]].map(([x, y], i) => ({ kind: 'canopy', flat: true, x, y, w: 5, tall: 42, v: i })),
        { kind: 'bridge', flat: true, x: 17, y: 9, w: 8, h: 2 },
        { kind: 'rail', flat: true, x: 17, y: 10, w: 8, tall: 6 },
        { kind: 'raft', act: 'slope', id: 'raft', open: 'creek', x: 21, y: 22, w: 2, tall: 4, stands: at([21, 21], [22, 21]) },
        // 蜂场
        { kind: 'beegate', act: 'gate', open: 'wood', shut: 'bees', x: 34, y: 42, h: 3, tall: 12, stands: at([33, 42], [33, 43], [33, 44]), say: '里头嗡嗡的，像在开会。' },
        { kind: 'hive', act: 'hive', open: 'bees', seen: true, x: B.AT[0], y: B.AT[1], w: 2, tall: 10, stands: at([46, 40], [47, 40]) },
        { kind: 'hives', x: 41, y: 39, w: 2, tall: 10, v: 0 },
        { kind: 'hives', x: 51, y: 39, w: 2, tall: 10, v: 1 },
        { kind: 'folk', act: 'folk', id: 'yangfeng', open: 'bees', x: 49, y: 40 },
      ],
      visits: [],
      posts: [[7, 8], [18, 7], [25, 11], [31, 12], [15, 14], [34, 21], [15, 20]],
      fest: { x: 10, y: 14, w: 3, h: 1 }, strung: { foot: 7, at: [[36, 54], [84, 50], [134, 60], [186, 56], [214, 62], [282, 58]] },
      wander: [[6, 9], [11, 9], [16, 12], [9, 15], [28, 10], [30, 13], [26, 18], [46, 19, 'hill'], [44, 15, 'hill'], [15, 28, 'wood'], [26, 43, 'creek'], [44, 42, 'bees']],
      lights: [[4, 6, 40, -14], [9, 6, 38, 0], [15, 6, 36, -12], [28, 6, 50, -8], [32, 6, 30, -2], [5, 17, 34, -10], [12, 19, 34, -10], [21, 20, 34, 0], [49, 6, 34, -6], [47, 39, 26, 0, 'bees']],
    },
    out: OUT,
  });

  // ^ 远景 . 地面 : 路 ~ 浅水 w 深水 = 桥 # 上不去
  function ROWS() {
    return [
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^...................~wwww~........#############################^',
      '^..................~wwww~.........#############################^',
      '^..................~wwww~.........########................#####^',
      '^..................~www~..........########................#####^',
      '^.................~wwww~..........##########::#################^',
      '::::::::::::::::::======:::::::::::#########::#################^',
      '::::::::::::::::::======:::::::::::#####....................###^',
      '^...............::~wwww~........::######....................###^',
      '^...............::~wwww~........::##############::#############^',
      '^...............::.~wwww~.......::##############::#############^',
      '^...............::.~wwww~.......::####.......................##^',
      '^...............::..~www~.......::####.......................##^',
      '^...............::..~wwww~......::#######::############::######^',
      '^...............::..~wwww~......::#######::############::######^',
      '^...............::..~wwww~......::...........................##^',
      '^...............::..~wwww~::::::::...........................##^',
      '^...............::.======.........#############################^',
      '^...............::.======......................................^',
      '^##############.::#############################################^',
      '^...............::#############################################^',
      '^...............::#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^.................#############################################^',
      '^....................##############...........................#^',
      '^....................##############...........................#^',
      '^....................##############...........................#^',
      '^....................##############...........................#^',
      '^.............................................................#^',
      '^.............................................................#^',
      '^.............................................................#^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
    ];
  }
})(globalThis.G = globalThis.G || {});
