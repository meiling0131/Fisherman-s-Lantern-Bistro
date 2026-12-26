// 枫桥：江南的水乡，坐船去。赶鸭子在 mapleduck.js，街上会动的在 maplestreet.js，街上的话在 art/maplebook.js。写法见 town.js、outing.js。
(function (G) {
  'use strict';

  const { at } = G.TownMap, { TILE } = G, D = G.Ducks, M = G.Maple, past = (s, n) => G.Side.past(s, 'maple' + n), home = (s) => s.tale.home > 0;
  const warm = (s) => ['summer', 'autumn'].includes(G.Year.season(s));      // 菱角、莲蓬多的时候
  // 那一片打开的第二天起，n 再等几天
  const later = (area, n = 0) => (s, m) => m.open[area] > 0 && s.day > m.open[area] + n;
  const found = (it) => (s, m) => m.bag[it] > 0;

  G.Decor.add('home', 'floor', 'mpumbrella', '补了七回的伞', 1, 1, 16, 0, 7, '七个补丁，七种颜色', { use: 'flip', label: '撑一撑', say: ['撑开来，屋里像多了一朵花', '收好了。里头还有一点河水味'] });
  G.Decor.add('wall', 'wall', 'mpwindow', '临河的格子窗', 2, 1, 26, 0, 8, '推开来，外头是一条河', { use: 'look', label: '看看窗外', say: ['一条船从窗底下过去了', '对岸亮着一盏灯，也没睡'] });
  G.Decor.add('play', 'floor', 'mpwoodduck', '木头小鸭', 1, 1, 4, 0, 4, '底下四个轮子，拉着走会点头', { turn: 4, aside: 1, use: 'move', label: '拉一拉', say: ['嘎嗒，嘎嗒，跟着你走了两步', '它点点头，像是答应了什么'] });

  const OUT = {
    areas: { duck: '鸭棚', pond: '荷塘', temple: '寺' },
    curios: { mpgavel: { name: '醒木', all: 1 }, mpbrush: { name: '画伞的笔', all: 1 }, mprattle: { name: '拨浪鼓', all: 1 } },
    talks: [
      { id: 'mpduck', who: 'laocui', open: 'duck', when: (s, m) => Object.keys(m.heard).length >= 3 },
      { id: 'mppond', who: 'aling', open: 'pond', when: later('duck'), give: { lotusnut: 1 } },
      { id: 'mptemple', who: 'wushu', open: 'temple', when: later('pond') },
      { id: 'mpgrouper', who: 'guisao', when: (s, m) => m.been > 1 && !!s.known.squirrel_grouper && !!s.known.steam_whitefish },
      { id: 'mpturn', who: 'laocui', when: (s, m) => m.bag.mpducks >= 5 && later('duck')(s, m), give: { duckegg: 1 } },
      { id: 'mpstew', who: 'laocui', ask: { duck: 1, waternut: 2 }, give: { waternut_duck: 1 }, when: (s, m) => m.bag.mpfull > 0 && !!m.open.pond && s.day > m.said.mpturn },
      { id: 'mplead', who: 'laocui', when: (s, m) => m.bag.mpfull >= D.TRUST && !!m.said.mpturn },
      { id: 'mpegg', who: 'aling', ask: { lotusnut: 2, duckegg: 1 }, give: { lotus_custard: 1 }, when: later('temple', 2) },
      { id: 'mproot', who: 'laoheshang', ask: { lotusroot: 2, osmanthus: 1 }, give: { osmanthus_root: 1 }, when: later('temple') },
      { id: 'mpeel', who: 'wupo', when: later('temple', 1) },
      { id: 'mpsizzle', who: 'wupo', ask: { riceeel: 2 }, give: { sizzling_eel: 1 }, when: (s, m) => !!m.said.mpeel },
      { id: 'mpgavel', who: 'liushuo', ask: { mpgavel: 1 }, give: { coins: 88 }, when: found('mpgavel') },
      { id: 'mpbrush', who: 'sanbo', ask: { mpbrush: 1 }, give: { coins: 66, osmanthus: 2 }, when: found('mpbrush') },
      { id: 'mphome', who: 'sanbo', when: (s) => past(s, 4), give: { mpumbrella: 1 } },
      { id: 'mprattle', who: 'dasao', ask: { mprattle: 1 }, give: { mpwoodduck: 1 }, when: found('mprattle') },
      { id: 'mpwhite', who: 'liushuo', when: later('duck', 1) },
    ].map((t) => Object.assign(t, { lines: [() => M.talks[t.id] || []] })),      // 人到了镇上，晚到的那份一定装上了
    dig: { name: '挖藕', n: 4, at: { pond: [[29, 28], [32, 29], [30, 31], [37, 28], [40, 30], [42, 28], [38, 31], [29, 35], [32, 37], [30, 38], [37, 35], [40, 36], [42, 38], [38, 38]] }, loot: [
      { it: 'lotusroot', n: 2, w: 46 }, { it: 'lotusroot', n: 3, w: 16 }, { it: 'coins', n: 40, w: 10 }, { it: 'shrimp', n: 2, w: 12 },
      { it: 'mprattle', w: 12, pity: 3 }, { it: 'mpgavel', w: 9, pity: 5, when: later('temple') }, { it: 'mpbrush', w: 9, pity: 6, when: (s, m) => m.said.mpgavel > 0 && past(s, 2) },
    ] },
    wild: [
      { item: 'lotusnut', each: 1, n: (s) => (warm(s) ? 3 : 2), at: { pond: [[57, 22], [60, 21], [60, 25], [54, 28], [63, 29], [57, 31], [47, 26], [47, 34], [52, 38], [62, 38], [69, 30], [50, 20], [65, 20]] } },
      { item: 'waternut', each: 2, n: (s) => (warm(s) ? 4 : 2), at: { pond: [[50, 24], [53, 23], [49, 29], [52, 32], [50, 35], [56, 35], [60, 34], [65, 33], [66, 27], [63, 23], [67, 22], [64, 36]] } },
    ],
    makes: { duck: { how: '赶', act: 'duck', area: 'duck' }, duckegg: { how: '赶', act: 'duck', area: 'duck' } },
    mount: { kind: 'mpboat', icon: 'boat', cry: 'oar', name: '小船', at: [19, 20], speed: 1.35, boat: true },
    sights: [
      { id: 'mparch', name: '桥心', at: [21, 13], r: 34, when: (s) => !G.Outing.ride && s.clock < 19, say: '站在这儿，两头都是水路。' },
      { id: 'mpumbs', name: '一屋子伞', at: [30, 13], say: '一屋子的晴天，等着下雨。' },
      { id: 'mprain', name: '雨里的河街', at: [11, 20], r: 70, when: M.wet, say: '伞一开，街就窄了。' },
      { id: 'mpflock', name: '鸭子过桥', at: [7, 33], area: 'duck', r: 160, when: () => D.crossing() > 2, say: '一只一只，比人守规矩。' },
      { id: 'mppond', name: '荷塘', at: [58, 23], area: 'pond', say: '底下有藕，它不说。' },
      { id: 'mpbell', name: '寺钟底下', at: [64, 9], high: 0.92, area: 'temple', say: '站在底下，心跳也有回音。' },
      { id: 'mpmoon', name: '桥洞里的月亮', at: [19, 18], r: 60, night: true, say: '桥洞一半，水里一半。' },
      { id: 'mpeight', name: '第八盏', at: [21, 13], r: 34, night: true, when: (s, m) => m.bag.mplamps > 0, say: '数到第八盏，是自己的。' },
    ],
    gift: 'mpwindow',
    acts: { ...D.acts, ...M.acts },
    enter: (s) => { M.enter(s); D.enter(s); },
    tick: (dt, s) => { M.tick(dt, s); D.tick(dt, s); },
    eye: (s) => {
      const x = G.player.x / TILE, y = G.player.y / TILE;
      if (x > 14 && x < 25 && y > 16 && y < 20.5) return { x: G.clamp((21.5 - x) * 10, -40, 40), y: -46 };
      return x > 17 && x < 26 && y > 13 && y < 15 && s.clock >= 18 ? { x: 0, y: 44 } : null;
    },
  };
  // 拱桥往两头降，正中一段平的；SLABS 是南北向的小石桥
  const HUMPS = [{ x: 344, flat: 16, side: 72, h: 34 }, { x: 688, flat: 8, side: 32, h: 13 }], SLABS = [[34, 22], [6, 32], [45, 22]];
  function rise(x, y) {
    if (y >= 196 && y < 240) for (const q of HUMPS) { const k = (Math.abs(x - q.x) - q.flat) / q.side; if (k < 1) return q.h * Math.min(1, 1 - k); }
    for (const [u, v] of SLABS) if (x >= u * TILE && x < (u + 2) * TILE && y >= v * TILE && y < (v + 2) * TILE) return 6 * Math.sin(Math.PI * (y / TILE - v) / 2);
    return 0;
  }

  const FISHERS = [[23, 20], [18, 24], [23, 27], [18, 29], [23, 32], [18, 36], [23, 38]];
  const tree = (kind, tall, list) => list.map(([v, x, y]) => ({ kind, v, x, y, tall })), folk = (id, x, y, more) => Object.assign({ kind: 'folk', act: 'folk', id, x, y }, more);
  // 桥面算在北沿那一行：人压得住它，桥后头的船被它挡住
  const arch = (v, x, w) => [{ kind: 'mparch', v, x, y: 13, w, h: 2, flat: true, sort: 13 }, { kind: 'mpface', v, x, y: 15, w, flat: true, tall: 1, wet: true }];
  const gate = (v, shut, x, y, text) => ({ kind: 'mpgate', v, act: 'gate', shut, x, y, w: 2, tall: 12, stands: at([x, y - 1], [x + 1, y - 1]), say: text });
  const sluice = (shut, x, y) => ({ kind: 'mpsluice', shut, wet: true, x, y, h: 2, tall: 10 });

  G.Town.add('maple', {
    name: '枫桥', land: '江南', road: 0, hours: 0.5, by: 'boat', water: '河里', fish: 'whitefish', dish: 'steam_whitefish', give: 3, goods: { wine: 7, tofu: 5, vinegar: 6, sugar: 5, osmanthus: 7 },
    desc: '白墙黑瓦，桥上走人，桥底下过船',
    open: (s) => past(s, 1),
    // 他白天在县学教书
    mate: (s) => G.Together.along(s, 'maple'),
    mateSays: (s) => ['那年船就泊在这座桥底下。钟一响，全船的人都坐起来了。', past(s, 4) ? '还是八盏。我刚才又数了一遍。' : '数渔火要从左往右。那晚我数了三遍。', '伞铺的老伯看见我，先抬头看天。', '那把伞我不是忘了带回来。……算了，你都知道了。', '说书的老问我，头发是怎么黑回来的。'],
    // 伞还清了，下雨天也来；昨晚数过渔火，多两位
    draw: (s) => (past(s, 4) && s.daily.weather === '小雨' ? 1.2 : 1) * (s.day === s.towns.maple.bag.mpnight + 1 ? 1.1 : 1),
    taste: { salt: 1, sweet: 3, sour: 2, hot: 0, aroma: 1 },
    master: { id: 'guisao', name: '桂嫂', ask: '头一回来？叉三条白鱼上来，别的我来。先说好，我手里的糖罐子比勺大。', done: '米酒淋在鱼肚子上。鱼眼睛一白就熄火，多一口气都老。', known: '蒸鱼不用看火，看鱼眼睛。它会告诉你。' },
    second: { dish: 'squirrel_mandarin', ask: '镇上都在说你烧的菜。来，做松鼠鳜鱼！浇汁的时候谁都不许说话，我要听响。', done: '听见没有？吱吱响，那才叫松鼠。' },
    food: {
      fish: {
        whitefish: { name: '白鱼', zones: ['pool_deep'], tier: 1, hand: 0, cruise: 1.2, flee: 3.2, alert: 2, from: 6, to: 24, count: 7, len: 13, cm: 45 },
        mandarin: { name: '鳜鱼', zones: ['pool_deep'], tier: 2, hand: 0, cruise: 0.5, flee: 3.2, alert: 2.2, from: 18, to: 24, count: 4, len: 13, cm: 40 },
        riceeel: { name: '黄鳝', zones: ['pool'], tier: 1, hand: 0, cruise: 0.6, flee: 2.4, alert: 1.8, from: 18, to: 24, count: 6, len: 14, cm: 55 },
      },
      items: {
        lotusroot: { name: '莲藕', kind: 'side', worth: 9, taste: { sweet: 1 } }, waternut: { name: '菱角', kind: 'side', worth: 9, taste: { sweet: 1 } },
        lotusnut: { name: '莲子', kind: 'side', worth: 12, taste: { sweet: 1 } }, duckegg: { name: '鸭蛋', kind: 'side', worth: 10, taste: { salt: 1 } },
      },
      recipes: {
        steam_whitefish: { name: '清蒸白鱼', tier: 4, needs: { whitefish: 1, wine: 1 }, time: 12, price: 185, style: 'stew', taste: { salt: 1, sweet: 1, aroma: 1 } },
        squirrel_mandarin: { name: '松鼠鳜鱼', tier: 5, needs: { mandarin: 1, sugar: 1, vinegar: 1 }, time: 15, price: 290, style: 'heat', taste: { salt: 1, sweet: 2, sour: 1, aroma: 1 } },
        osmanthus_root: { name: '桂花糯米藕', tier: 3, needs: { lotusroot: 1, rice: 1, osmanthus: 1 }, time: 12, price: 130, style: 'stew', taste: { sweet: 3, aroma: 1 } },
        lotus_custard: { name: '莲子蛋羹', tier: 3, needs: { lotusnut: 1, duckegg: 1, sugar: 1 }, time: 10, price: 125, style: 'stew', taste: { salt: 1, sweet: 2 } },
        sizzling_eel: { name: '响油鳝糊', tier: 4, needs: { riceeel: 1, soy: 1, sugar: 1 }, time: 11, price: 215, style: 'toss', taste: { salt: 1, sweet: 1, aroma: 2 } },
        waternut_duck: { name: '菱角老鸭煲', tier: 5, needs: { duck: 1, waternut: 2, wine: 1 }, time: 15, price: 280, style: 'stew', taste: { salt: 1, sweet: 1, aroma: 1 } },
      },
    },
    folk: [
      { id: 'dasao', name: '摇船的大嫂', axis: 'salt', say: '咸的少放。摇一天船，喝的水都得自己带。', more: ['孩子先会划水，后会走路。走路也老往水里走。', '桥洞矮，钻的时候低低头。桥不会让你。', '这条河我闭着眼也摇得过去。睁着眼，是为了看桥。', '那把伞他拿来当过船，当过房子，就是没当过伞。'] },
      { id: 'aling', name: '采菱的阿菱', axis: 'sweet', say: '甜的，越甜越好！菱角我也只挑甜的，咬一口就知道。', more: ['青蛙叫一声，我能划出去三丈远。', '菱角长角，是怕人抢。抢的人多了，它就长四个。', '木桶坐惯了，走平地反倒晃。', '荷叶底下凉快。就是荷叶上头不知道蹲着谁。'] },
      { id: 'liushuo', name: '说书的柳先生', axis: 'sour', say: '说书费嗓子。来点酸的，后半段就有了。', more: ['上回说到哪儿了？……反正上回你也没听。', '我的书没有结局。讲完了，明天谁来喝茶？', '茶馆里最静的时候，是我忘词的时候。', '靠窗那位听了十年，还在等第二回。'] },
      { id: 'wupo', name: '临水的吴婆婆', axis: 'hot', say: '辣的可不行！吃一口，对岸都听得见我喊！', more: ['我说话声音大？隔着河住了一辈子，小声了没人应！', '衣裳晾在窗外，掉河里也不怕，下游有人替我捞。', '早上看船过，晚上看灯过。我哪儿都没去，什么都看见了。', '对岸昨天炖肉，没放葱。我闻见了。'] },
      { id: 'laocui', name: '放鸭的老崔', axis: 'aroma', say: '香一点就行。太香了，鸭子跟着我走。', more: ['不急。鸭子急，我不急。', '在水里好数，一上岸就数不清了。', '竹竿不打鸭子，是举着给它们看的。', '它们认得路，就是不认得钟点。'] },
      { id: 'sanbo', name: '卖伞的老伯', more: ['竹子淋过了雨，做成伞骨才不怕雨。', '晴天来买伞的，都是替别人买。', '下雨天我最忙，忙着把伞借出去。', '借出去的伞，回来的时候都比走的时候旧一点。这就对了。'] },
      { id: 'wushu', name: '小沙弥无数', more: ['师父说，叶子扫不完，是树客气。', '扫帚掉了三根毛，也算在我头上。', '晚上的钟我从来没敲错过，就是数错过。', '菩萨面前那盘果子，早上是九个。……我没吃，我数的。'] },
      { id: 'laoheshang', name: '耳背的老和尚', more: ['你说什么？哦，好，好。', '敲了四十年钟，耳朵先清净了。', '甜的？谁说有甜的？', '他白扫，叶子白落，谁也不欠谁。'] },
    ],
    hello: ['撑船的，往左，往左——', '借过借过，豆腐碎了可不赔。', '今天的河，比昨天绿一点。', '桥上看船，船上看桥，谁也不闲着。', '这点雨也叫雨？'],
    fest: {
      solstice: '冬至喝碗冬酿酒，今晚的夜最长，慢慢喝。', eve: '船都靠了岸，今晚河上只有灯。', newyear: '新年好！从桥上走一走，一年都顺。', lantern: '灯挂在船头，河也过一回元宵。',
      qingming: '柳条折一枝插在门上，鸭子老想来叼。', dragon: '龙船从桥洞底下过，鼓一响，桥都跟着跳。', seven: '今晚桥上人挤人，都说是来看牛郎的。', moon: '天上一个圆的，桥洞里还有一个。',
    },
    way: {
      go: ['水路慢，慢得刚好够剥一捧莲子。', '过一座桥，低一回头。低到第三回，就快到了。', '两岸的墙越来越白，瓦越来越黑。'],
      back: ['船头朝着家，水声也顺了。', '衣裳上有荷叶味，鱼篓里还在滴水。', '回头看，桥洞里还亮着一盏灯。'],
    },
    notes: ['枕着水声睡惯了，这儿也有，睡得很沉。', '窗外没有桥，数了数星星，也够了。', '醋再多一点点就好，就一点点。', '雨下了一夜。伞留在门口了，谁用谁拿。', '粥里多出来的那勺糖，是替我放的吧？'],
    games: {}, out: OUT,
    map: {
      rows: [
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^################.wwwoooo##############################################^',
        '^.................wwwoooo##############################################^',
        '^.................wwwowwwooooooooooooooooooo##........................#^',
        '^:::::::::::::::::wwwowwwooooooooooooooooooo##.........::.............#^',
        '^:::::::::::::::::wwwowww:::::::::::::::::oo##.........::.............#^',
        '^#####.::#####::::wwwowww:::######::#####:oo##.........::.............#^',
        '^#.....::#####::::wwwowww:::######::#####:oo##.........::.............#^',
        '^#.....::.....::::wwwowww:::......::.....:oo##.........::.............#^',
        '^#.....::.....::###wwoww###:......::.....:oo###########::##############^',
        ':::::::::::::::::::bbbbb::::::::::::::::::bb::::::::::::::::::::::::::::',
        ':::::::::::::::::::bbbbb::::::::::::::::::bb::::::::::::::::::::::::::::',
        '^#####::######::###wwoww###:#####:::#####:oo...........................^',
        '^#####::######::::wwwowww:::#####:::#####:oo...........................^',
        '^.....::......::::wwwowww:::.....:::.....:oo#####::####################^',
        '^.....::......::::::wowww:::.....:::.....:oo#..........................^',
        '^:::::::::::::::::::wowww:::::::::::::::::oo#..........................^',
        '^:::::::::::::::::wwwowww:::::::::::::::::oo#..ooooooooooo..oooooooooo.^',
        '^:::::::::::::::::wwwowww.........::......oo#..ooooooooooo..oooooooooo.^',
        '^#..........::....wwwowwwooooooooobbooooooooobbooooooooooo..oooooooooo.^',
        '^#..........::....wwwowwwooooooooobbooooooooobbooooooooooo..oooooooooo.^',
        '^#..........::....ooooooo#########::#########..ooooooooooo..oooooooooo.^',
        '^###########::####ooooooo#.....................ooooooooooo..oooooooooo.^',
        '^#........#.::...#ooooooo#.....................oooooooo........ooooooo.^',
        '^#........#.::...#ooooooo#..~~~~~~..~~~~~~~~...oooooooo........ooooooo.^',
        '^#........#.::...#ooooooo#..~~~~~~..~~~~~~~~...oooooooo........ooooooo.^',
        '^#####::###.::...#ooooooo#..~~~~~~..~~~~~~~~...oooooooo........ooooooo.^',
        '^.....::::::::...#ooooooo#..~~~~~~..~~~~~~~~...oooooooo........ooooooo.^',
        '^.....::::::::...#ooooooo#..~~~~~~..~~~~~~~~...ooooooooooooooooooooooo.^',
        'oooooobbooooooooooooooooo#.....................ooooooooooooooooooooooo.^',
        'oooooobbooooooooooooooooo#.....................ooooooooooooooooooooooo.^',
        '^................#ooooooo#..~~~~~~..~~~~~~~~...ooooooooooooooooooooooo.^',
        '^.............~~~#ooooooo#..~~~~~~..~~~~~~~~...ooooooooooooooooooooooo.^',
        '^.............~~~#ooooooo#..~~~~~~..~~~~~~~~...ooooooooooooooooooooooo.^',
        '^.............~~~#ooooooo#..~~~~~~..~~~~~~~~...ooooooooooooooooooooooo.^',
        '^.............~~~#ooooooo#..~~~~~~..~~~~~~~~...ooooooooooooooooooooooo.^',
        '^.............~~~#ooooooo#.............................................^',
        '^................#ooooooo#.............................................^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      ],
      tree: 'willow', start: { x: 19, y: 18 }, rise,
      things: [
        ...arch(0, 16, 11), ...arch(1, 40, 6), ...SLABS.map(([x, y], v) => ({ kind: 'mpslab', v, x, y, w: 2, h: 2, flat: true, sort: y })),
        { kind: 'mpspot', act: 'lamps', icon: 'lantern', x: 21, y: 13, flat: true, stands: at([21, 13], [21, 14]) },
        ...FISHERS.map(([x, y], v) => ({ kind: 'mpfisher', v, x, y, w: 2, wet: true, tall: 14 })),
        ...tree('mpwillow', 44, [[0, 17, 10], [1, 17, 16], [2, 17, 24], [1, 2, 23], [0, 25, 10], [2, 25, 17], [1, 28, 21], [2, 39, 21]]),
        ...tree('mpmaple', 46, [[0, 47, 8], [1, 68, 10], [0, 46, 16], [1, 53, 16], [2, 59, 16], [3, 66, 16]]),
        ...[[0, 1, 5, 4], [1, 9, 11, 5], [2, 1, 17, 5], [3, 36, 11, 5], [4, 28, 17, 5], [5, 36, 17, 5]].map(([v, x, y, w]) => ({ kind: 'mphouse', v, x, y, w, h: 2, tall: 32 })),
        ...[[26, 4], [30, 5], [35, 4], [39, 5]].map(([x, w], v) => ({ kind: 'mpbank', v, x, y: 4, w, h: 2, tall: 30 })),
        // 西岸
        { kind: 'mpferry', act: 'cart', icon: 'boat', wet: true, x: 17, y: 22, tall: 12, stands: at([17, 21]) },
        { kind: 'mpkitchen', act: 'master', x: 6, y: 5, w: 5, h: 2, tall: 28, stands: at([8, 7], [9, 7]) },
        { kind: 'bazaar', act: 'market', x: 12, y: 5, w: 4, h: 2, tall: 24, stands: at([13, 7], [14, 7]) },
        { kind: 'branch', act: 'branch', x: 2, y: 10, w: 5, h: 3, tall: 34, stands: at([4, 13], [5, 13]) },
        { kind: 'mpteahouse', x: 8, y: 17, w: 6, h: 2, tall: 34 }, { kind: 'mptable', x: 9, y: 20, w: 2, tall: 6 }, { kind: 'mptable', v: 1, x: 6, y: 20, tall: 6 }, { kind: 'mpline', x: 4, y: 23, w: 4, tall: 20 },
        folk('dasao', 16, 20), { kind: 'mpkid', act: 'kid', icon: 'chat', x: 15, y: 21, tall: 10 }, folk('liushuo', 12, 20),
        // 东岸
        { kind: 'mpumbrellas', act: 'umb', x: 28, y: 11, w: 6, h: 2, tall: 34, stands: at([30, 13], [31, 13]) }, folk('sanbo', 28, 13),
        { kind: 'mpopen', x: 32, y: 13, flat: true }, { kind: 'mpopen', v: 1, x: 33, y: 13, flat: true }, { kind: 'mpwell', x: 34, y: 16, tall: 8 }, folk('wupo', 38, 19),
        // 荷塘
        gate(0, 'pond', 34, 24, '竹篱笆后头，咕呱咕呱的。'), gate(0, 'pond', 49, 17, '竹篱笆后头，咕呱咕呱的。'), sluice('pond', 44, 22), folk('aling', 33, 21, { shut: 'pond' }), folk('aling', 57, 26, { open: 'pond' }),
        { kind: 'mptub', x: 55, y: 28, tall: 8 }, { kind: 'mppavilion', x: 57, y: 28, w: 4, h: 3, tall: 38, flat: true }, { kind: 'mpscare', x: 34, y: 33, tall: 20 },
        // 鸭棚
        gate(1, 'duck', 12, 25, '栅栏那头，嘎嘎嘎的。'), sluice('duck', 17, 32), folk('laocui', 11, 23, { shut: 'duck' }), folk('laocui', 11, 30, { open: 'duck' }),
        { kind: 'mpshed', x: 2, y: 26, w: 4, h: 2, tall: 22 }, { kind: 'mpstack', x: 15, y: 27, w: 2, tall: 16 },
        // 寺
        { kind: 'mpdoor', act: 'gate', shut: 'temple', x: 55, y: 12, w: 2, tall: 20, stands: at([55, 13], [56, 13]), say: '山门虚掩着，里头在扫地。' },
        { kind: 'mpwall', x: 45, y: 12, w: 9, tall: 14 }, { kind: 'mpwall', x: 58, y: 12, w: 13, tall: 14 }, { kind: 'mpshanmen', x: 54, y: 12, w: 4, tall: 30, flat: true },
        { kind: 'mphall', x: 51, y: 4, w: 10, h: 3, tall: 30 }, { kind: 'mpcenser', x: 55, y: 9, w: 2, tall: 12 },
        { kind: 'mpbell', act: 'bell', icon: 'mpbell', open: 'temple', seen: true, x: 63, y: 7, w: 4, h: 2, tall: 42, stands: at([64, 9], [65, 9]) },
        ...[[49, 9], [52, 10], [59, 10]].map(([x, y], id) => ({ kind: 'mppile', act: 'sweep', icon: 'mpbroom', open: 'temple', id, x, y, flat: true, stands: at([x + 1, y], [x - 1, y], [x, y]) })),
        folk('wushu', 54, 13, { shut: 'temple' }), folk('wushu', 51, 8, { open: 'temple' }), folk('laoheshang', 58, 8, { open: 'temple' }),
      ],
      posts: [[6, 14], [15, 19], [27, 15], [33, 20], [41, 16], [50, 15], [63, 15], [69, 15]],
      lights: [
        [8, 6, 34, 2], [13, 6, 34, 4], [2, 6, 24, 0], [11, 12, 26, 0], [10, 18, 40, 2], [3, 18, 26, 0], [30, 12, 40, 2], [38, 12, 26, 0], [30, 18, 26, 0], [38, 18, 32, 0], [17, 22, 34, -4], [19, 13, 32, -50], [23, 13, 32, -50],
        [28, 5, 26, 0], [32, 5, 26, 0], [36, 5, 26, 0], [41, 5, 26, 0], [58, 29, 44, -14, 'pond'], [4, 27, 34, 0, 'duck'], [56, 6, 44, 0], [65, 8, 34, -8, 'temple'], [55, 12, 30, -6],
        ...FISHERS.map(([x, y], v) => [x + (v % 3 === 1 ? 0.9 : 0.1), y, 26, -10]),
      ],
      wander: [[4, 8], [13, 8], [7, 19], [14, 16], [11, 14], [29, 14], [38, 14], [30, 20], [27, 9], [40, 20], [50, 14], [62, 14], [52, 19, 'pond'], [32, 32, 'pond']],
      strung: { foot: 7, at: [[20, 78], [66, 74], [112, 78], [168, 74], [212, 78], [262, 74]] }, fest: { x: 3, y: 20, w: 3, h: 1 }, visits: [],
    },
  });
})(globalThis.G = globalThis.G || {});
