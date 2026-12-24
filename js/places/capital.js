// 京城：阿舟写信回来的地方，这回两个人一起去。大街、擂台、夜市、客栈灶房、贡院、桥头、城墙上；镇上的人、口味、市集、手艺，地图。
// 画在 art/capital.js（房子、摊子）、art/capitalland.js（地面、城墙、屋顶），图标、家具在 art/capitalicons.js；小吃、灯谜、号舍、叉鱼、糊鱼的规矩在 places/capitalplay.js，擂台在 places/capitalfair.js，面板在 ui/capital.js。
// 故事「糊了的鱼」在 story/capitallore.js。每一项是什么意思，见 places/town.js、places/townmap.js、places/outing.js 开头。
(function (G) {
  'use strict';

  const at = G.TownMap.at, K = G.Capital, A = G.Arena;
  const HU = '胡掌柜', QIN = '守城门的老秦', LIU = '卖糖葫芦的小六', CUI = '喂鸽子的崔大爷', ZHUANG = '拉车的大壮', JI = '写招牌的纪先生', SUN = '贡院的老孙', DING = '叉鱼的老丁', FANG = '摆灯谜的方婆婆', MO = '烤鸭的闷师傅', JIN = '敲锣的金嗓子';
  const later = (area) => (s, m) => m.open[area] && s.day > m.open[area];      // 那一片打开的第二天起
  const heard = (m) => Object.keys(m.heard).length;

  // ---------- 送的几样 ----------
  G.Decor.add('glow', 'floor', 'capitalturn', '满城灯影', 1, 1, 18, 0, 8, '转一圈，数得出哪盏是咱家的', { use: 'flip', label: '转一转', lamp: 64, say: ['城墙转过去了，后头是桥，桥后头是灯', '停在那一盏上头了'] });
  G.Decor.add('play', 'floor', 'capitalstraw', '草靶子', 1, 1, 24, 0, 5, '小六换下来的，插什么都行', { use: 'look', label: '看看', say: ['插了一串，回头就少一颗', '草缝里还粘着糖'] });
  G.Decor.add('wall', 'wall', 'capitalscroll', '多一点的字', 2, 1, 0, 0, 6, '「渔火」。多的那一点，是灯', { use: 'look', label: '看看', say: ['多出来那一点，墨最浓', '纪先生写的。没有错字'] });
  G.Decor.add('wall', 'wall', 'capitalspear', '歪了的鱼叉', 2, 1, 0, 0, 4, '老丁使了二十年，是叉子歪', { use: 'look', label: '看看', say: ['闭上一只眼看，真是歪的', '叉尖上，一回也没沾过鱼'] });

  // ---------- 街上的话 ----------
  // 话晚到（art/capitalbook.js），这儿只有跟谁说、什么时候说、要什么、给什么。排在前头的先说
  const TALKS = [
    { id: 'inn', who: 'capitalhu', open: 'inn', when: (s) => G.Side.past(s, 'capital2') },
    { id: 'night', who: 'capitalfang', open: 'night', when: (s, m) => heard(m) >= 3 },
    { id: 'gong', who: 'capitaljin', when: (s, m) => m.open.inn },
    { id: 'exam', who: 'capitalsun', open: 'exam', when: later('inn') },
    { id: 'bridge', who: 'capitalzhuang', open: 'bridge', when: later('exam'), ask: { wood: 4 } },
    { id: 'wall', who: 'capitalqin', open: 'wall', ask: { capitalparcel: 1 } },
    { id: 'fork', who: 'capitalding', when: (s, m) => m.open.bridge },
    { id: 'caught', who: 'capitalding', give: { capitalspear: 1 }, when: (s, m) => m.bag.fork > 0 },
    { id: 'marks', who: 'capitalsun', give: { coins: 60 }, when: (s, m) => m.bag.mark > 0 },
    { id: 'brush', who: 'capitalji', ask: { capitalbrush: 1 }, give: { capitalscroll: 1 } },
    { id: 'whistle', who: 'capitalcui', ask: { capitalwhistle: 1 }, give: { egg: 4 } },
    { id: 'wowo', who: 'capitalliu', give: { capitalwowo: 1 }, when: (s) => K.count(s, 'snack') >= 8 },
    { id: 'straw', who: 'capitalliu', give: { capitalstraw: 1 }, when: (s) => K.count(s, 'snack') >= K.SNACKS },
    { id: 'duck', who: 'capitalmo', give: { capitalduck: 1 }, when: (s, m) => m.bag.wins >= 2 },
    { id: 'son', who: 'capitalqin', when: (s, m) => m.open.wall && s.day >= m.open.wall + 2 },
    { id: 'half', who: 'capitalfang', give: { coins: 90 }, when: (s) => K.count(s, 'riddle') >= K.RIDDLES },
  ].map((t) => Object.assign(t, { lines: [() => (K.book ? K.book.talks[t.id] : [])] }));

  const say = (text) => (s, o) => G.bus.emit('town:hello', { x: (o.x + o.w / 2) * G.TILE, y: (o.y + 0.5) * G.TILE, text: typeof text === 'function' ? text(s) : text });
  const spot = (o) => ({ x: (o.x + o.w / 2) * G.TILE, y: o.y * G.TILE });
  const panel = (name) => (s, o) => G.bus.emit('ui:open', { panel: name, id: o.id });
  const snow = () => !!G.state && G.Year.look(G.state) === 'snow';
  const OUT = {
    areas: { inn: '客栈灶房', night: '夜市', exam: '贡院', bridge: '桥头', wall: '城墙上' },
    curios: { capitalparcel: { name: '一包糊鱼', all: 1 }, capitalbrush: { name: '秃笔', all: 1 }, capitalwhistle: { name: '鸽哨', all: 1 } },
    talks: TALKS,
    swap: { name: '只换不卖的老客', area: 'night', every: 2, say: '不收钱。钱我有，稀罕东西没有。', away: '今晚没来，去下一条街了', offers: [
      { want: { capitalhead: 1 }, give: { butter: 2 } }, { want: { carp: 3 }, give: { pepper: 2 } }, { want: { wood: 10 }, give: { cumin: 2 } }, { want: { egg: 4 }, give: { chili: 3 } }, { want: { tofu: 3 }, give: { berry: 3 } }, { want: { mushroom: 3 }, give: { capitalsesame: 5 } },
    ] },
    sights: [
      { id: 'gate', name: '城门洞', at: [40, 38], say: '洞里凉，说一句，回一句。' },
      { id: 'street', name: '大街', at: [26, 23], high: 0.88, face: 'up', say: '这么宽，走着走着就慢了。' },
      { id: 'sky', get name() { return snow() ? '雪落宫墙' : '鸽子飞起来'; }, at: [40, 10], high: 0.95, face: 'up', get say() { return snow() ? '红的更红，白的更白。' : '呼啦一声，半边天在动。'; } },
      { id: 'inn', name: '他下厨的灶', at: [13, 16], area: 'inn', high: 0.7, say: '锅底那一圈，谁也不许刷。' },
      { id: 'cell', name: '那间号舍', at: [70, 12], area: 'exam', high: 0.7, say: '伸开手，两边都摸着墙。' },
      { id: 'bridge', name: '桥头', at: [53, 30], area: 'bridge', high: 0.6, say: '他就站这儿，看了半个时辰。' },
      { id: 'night', name: '夜市', at: [26, 32], area: 'night', night: true, high: 0.9, say: '灯挨着灯，走不散。' },
      { id: 'lamps', name: '城墙上的灯', at: [18, 37], area: 'wall', night: true, high: 0.9, when: (s) => G.Side.past(s, 'capital5'), say: '满城的灯，有一盏是咱家的。' },
    ],
    gift: 'capitalturn',
    acts: {
      capitalfair: { handy: (s) => (A.wait(s) ? { label: '看榜', late: 4 } : { label: '上擂台' }), call: (s) => (!s.towns.capital.said.gong || A.wait(s) ? '' : '上擂台 · 厨艺大会'), use: panel('capitalfair') },
      capitalsnack: {
        handy: () => ({ label: '尝小吃', late: 1 }), use: panel('capitalsnack'),
        call: (s, o) => (K.ate(s) < K.MEALS && [0, 1, 2].some((i) => !K.has(s, 'snack', o.id * 3 + i)) ? `尝小吃 ${K.ate(s)}/${K.MEALS}` : ''),
      },
      capitalnote: {
        handy: () => ({ label: '看方子', late: 3 }), call: (s) => (s.known.capitalburnt ? '' : '看墙上的方子'), mark: (s) => (s.known.capitalburnt ? '' : 'scroll'),
        use: (s, o) => K.note(s, spot(o)),
      },
      capitalstove: {
        handy: (s) => (K.lit(s) ? { label: '糊一条', late: 2 } : { label: '看看', late: 4 }), call: (s) => (K.lit(s) && !O.did(s, 'char', 0) && !(s.towns.capital.bag.char > 2) ? '糊一条「金榜鱼」' : ''),      // 糊过三回，就不再催了
        use: (s, o) => (K.lit(s) ? panel('capitalchar')(s, o) : say('锅底一圈黑的，没人舍得刷')(s, o)),
      },
      capitalcell: {
        handy: (s) => ({ label: G.Side.due(s, 'capitalcell') ? '进去看看' : '看墙', late: K.read(s) ? 4 : 0 }),
        call: (s) => (G.Side.due(s, 'capitalcell') ? '去那间号舍' : !G.Side.past(s, 'capital3') ? '' : !K.read(s) ? `看墙上的字 ${K.count(s, 'wall')}/${K.MARKS}` : s.towns.capital.bag.mark ? '' : '也刻一样'),
        use: (s, o) => { const id = G.Side.due(s, 'capitalcell'); if (id) G.Side.play(id); else panel('capitalwall')(s, o); },
      },
      capitalfork: { handy: () => ({ label: '替他喊', late: 2 }), call: (s) => (s.towns.capital.said.fork && !s.towns.capital.bag.fork ? '替老丁喊「叉」' : ''), use: panel('capitalfork') },
      capitalriddle: {
        handy: (s) => (K.dark(s) ? { label: '猜灯谜' } : { label: '看看', late: 4 }), call: (s) => (K.dark(s) && K.left(s).length && K.count(s, 'riddle') < K.RIDDLES ? `猜灯谜 ${K.NIGHTLY - K.left(s).length}/${K.NIGHTLY}` : ''),
        use: (s, o) => (K.dark(s) ? panel('capitalriddle')(s, o) : say('灯还没点。婆婆说，天黑了……')(s, o)),
      },
      // 等天黑：别的都办完了才叫她去坐
      capitaltea: {
        handy: (s) => (K.waits(s) ? { label: '歇到掌灯', late: 2 } : { label: '喝碗茶', late: 4 }), call: (s) => (K.waits(s) && !G.map.objects.some((o) => o.act !== 'capitaltea' && O.called(s, o)) ? '喝碗茶，歇到掌灯' : ''),
        use: (s, o) => (K.waits(s) ? K.rest(s) : say(() => G.pick(['茶烫，慢慢喝', '掌柜的，再来一碗', '他把碗沿转过来，豁口冲着自己']))(s, o)),
      },
      capitallamp: {
        handy: (s) => ({ label: G.Side.past(s, 'capital5') ? '看灯' : '看看', late: 2 }), call: (s) => (G.Side.due(s, 'capitallamp') ? '去城墙上看灯' : ''),
        use: (s, o) => { const id = G.Side.due(s, 'capitallamp'); if (id) G.Side.play(id); else say(() => (!G.Side.past(s, 'capital5') ? '风大。底下的人，豆子那么小' : K.dark(s) ? G.pick(['小小一盏，风吹不灭', '底下有人抬头，指了指这儿']) : '白天也留着，等天黑'))(s, o); },
      },
      capitaldoor: { handy: () => ({ label: '看看', late: 5 }), use: say('宫门关着。门钉比碗口还大') },
    },
    fame: (s) => (G.Side.done(s, 'capital') ? 0.05 : 0),
    enter: (s) => K.enter(s), tick: (dt, s) => K.tick(dt, s),
    /** 城墙上，眼睛往城里抬。 */
    eye: () => { const { x, y } = G.player; return x < 576 && y > 572 && y < 612 ? { x: 0, y: -76 } : null; },
  };

  const O = G.Outing, ANY = ['跟学里告了三天假。学生们说，先生不用急着回来。', '你看灯，我看路。', '（把你手里的包袱接了过去）'];

  G.Town.add('capital', {
    name: '京城', land: '官道尽头', road: 3, hours: 1.5, desc: '红墙黄瓦，一街的灯，走到哪儿都有人', open: (s) => G.Side.past(s, 'capital1'),
    mate: (s) => s.tale.home > 0, mateSays: (s) => ((K.book && K.book.says[K.where(s)]) || []).concat(ANY),
    water: '桥底下', fish: 'capitalhead', dish: 'capitalpot', give: 3, goods: { capitalpaste: 8, capitalsesame: 7, pepper: 15 },
    taste: { salt: 3, sweet: 1, sour: 1, hot: 2, aroma: 1 },
    master: { id: 'capitalhu', name: HU, ask: '胖头鱼，头大，聪明！赶考的就爱吃这口。叉三条来，我教你炖。', done: '胡椒撒得高高的，这叫步步高。', known: '鱼头朝着客人放。这叫独占鳌头。' },
    second: { dish: 'capitalnoodle', ask: '您的菜，这条街都认得了。炸酱面是我家传的，今天外传，双喜临门。', done: '面要长，酱要黑。咬断了也不怕，那叫节节高。' },
    food: {
      fish: { capitalhead: { name: '胖头鱼', zones: ['pool', 'pool_deep'], tier: 2, hand: 0, cruise: 0.7, flee: 2.4, alert: 2, from: 0, to: 24, count: 7, len: 15, cm: 70 } },
      items: { capitalpaste: { name: '黄酱', kind: 'side', shop: 12, taste: { salt: 1 } }, capitalsesame: { name: '芝麻', kind: 'side', shop: 11, taste: { aroma: 1 } } },
      recipes: {
        capitalpot: { name: '砂锅鱼头', tier: 4, needs: { capitalhead: 1, tofu: 1, pepper: 1 }, time: 13, price: 205, style: 'stew', taste: { salt: 2, hot: 1, aroma: 1 } },
        capitalnoodle: { name: '炸酱面', tier: 3, needs: { flour: 1, capitalpaste: 1, veg: 1 }, time: 9, price: 128, style: 'toss' },
        capitalburnt: { name: '糊了的鱼', tier: 1, needs: { carp: 1, soy: 1 }, time: 6, price: 26, style: 'heat', hidden: true },
        capitalwowo: { name: '艾窝窝', tier: 3, needs: { rice: 1, capitalsesame: 1, sugar: 1 }, time: 9, price: 120, style: 'stew', taste: { sweet: 2, aroma: 1 } },
        capitalduck: { name: '烤鸭', tier: 5, needs: { duck: 1, capitalpaste: 1, flour: 1 }, time: 15, price: 285, style: 'heat' },
      },
    },
    folk: [
      { id: 'capitalqin', name: QIN, axis: 'salt', say: '站一天城门，嘴里没味。菜得咸，咸了才站得住。', more: ['你是今天第三百一十二个。后头那个，三百一十三。', '出去的我不数。数了心里空。', '关门前再数一遍，对得上，我才睡得着。'] },
      { id: 'capitalliu', name: LIU, axis: 'sweet', say: '甜的尝一口就行！我天天舔糖，舌头都腻了。', more: ['这串少一颗？……可能是风刮的。', '我比赛回回十八分！不多不少，踩着线。', '插满了好看，也沉。所以我先吃两串。'] },
      { id: 'capitalcui', name: CUI, axis: 'sour', say: '灰点儿，你告诉她：酸的放一点点。多了你打喷嚏。', more: ['白点儿，她又来了。手里没带米，咱不理她。', '铁嘴，别学跑堂的，喊那么大声。', '问我？我不管事。你问它。'] },
      { id: 'capitalzhuang', name: ZHUANG, axis: 'hot', say: '辣的辣的！吃完一身汗，车都轻了——借过借过！', more: ['上车上车！去哪儿？不去？那我走了啊！', '我拉过一位老爷，到地方了他才说，方向反了。', '我媳妇说，我说梦话都喊借过。'] },
      { id: 'capitalji', name: JI, axis: 'aroma', say: '香料点到为止。跟写字一样，墨多了，就糊了。', more: ['「金榜」的「榜」，他写成了「傍」。我改了三回，他说，傍着金的也好。', '人家请我写「童叟无欺」。我写完问他，真的？', '这街上的招牌，一半是我写的，一半是我改的。'] },
      { id: 'capitalsun', name: SUN, more: ['（压着嗓子）三十年里，最响的一回，是有人考着考着，睡着了。', '（压着嗓子）我在家也这么说话。老伴当我有心事。', '（压着嗓子）夜里巡一圈，一间一间听。没声，就是好声。'] },
      { id: 'capitalding', name: DING, more: ['就差一点！', '鱼都认得我了。它们不躲，它们等着看。', '叉不着也得来。我不来，它们该纳闷了。'] },
      { id: 'capitalfang', name: FANG, more: ['今儿这天，怕是要……你猜。', '我那老头子，哪儿都好，就是……', '一晚上三条。多了，你该睡不……'] },
      { id: 'capitalmo', name: MO, more: ['（他看看炉子，看看你，摇了摇头）', '（他掰下一只鸭腿，递过来，又转过去了）', '（他点了点头。你也不知道他答应了什么）'] },
      { id: 'capitaljin', name: JIN, more: ['铛——！东头王家的猫，找着了！', '铛——！这位掌柜的，要从左边走到右边了！', '铛！我媳妇说我在家也敲！铛！她说得对！'] },
    ],
    hello: ['借过借过！', '打听道儿？一直走，走到走不动，就是宫墙。', '听说今天擂台又开锣了？', '金榜鱼，吃了没有？', '城里的灯，数到一半准忘了数。'],
    fest: {
      solstice: '冬至了，满街都在排队买饺子。', eve: '除夕！客栈那口锅，今晚又该糊了。', newyear: '过年好！一地红纸屑，踩着软和。', lantern: '元宵看灯，走丢了别找，站在最亮的那盏底下等。',
      qingming: '清明放风筝，满城的线，缠到一块儿去了。', dragon: '河窄，划不开龙舟，我们比谁粽子包得歪。', seven: '今晚桥头全是人，老丁都没处下叉。', moon: '中秋啦！城墙上站满了人，都往一个方向看。',
    },
    way: {
      go: ['官道越走越宽，挑担的、赶车的，都往一个方向去。', '他指给你看：那棵树底下，他歇过脚。', '远远望见城楼了。他没说话，把你的手揣进自己袖子里。'],
      back: ['回头看，城楼越来越小，灯一盏一盏亮起来。', '他睡着了，怀里还抱着半包栗子。', '官道往南拐了个弯，风里有水的味道了。'],
    },
    notes: ['京城睡不着，这儿睡过了头。', '夜里没有打更的，醒了好几回，才想起来，不用赶考。', '贵店的鱼没糊。彩头差了些，味道没得说。', '这儿的星星，比京城的灯还多。', '胡掌柜托我来看看，画在招牌上的那位，本人什么样。'],
    games: {},
    map: {
      rows: [
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^##############################################################################^',
        '^##############################################################################^',
        '^##############################################################################^',
        '^##############################################################################^',
        '^##############################################################################^',
        '^###########################.........:::::::........###########################^',
        '^###########################.........:::::::........##########................#^',
        '^###########################.........:::::::........##########................#^',
        '^###########################.........:::::::........##########................#^',
        '^###########################.........:::::::........###ccccc##................#^',
        '^################################....:::::::...########ccccc##................#^',
        '^#########..........#############....:::::::...########ccccc##................#^',
        '^#########..........#############....:::::::...########ccccc##................#^',
        '^#########..........#############....:::::::...########ccccc##................#^',
        '^#########..........#############....:::::::...########ccccc##................#^',
        '^#########..........#############....:::::::...#####...ccccc##................#^',
        '^#########..........#############....:::::::...#####...~www~..................#^',
        '^#############..####............#....:::::::...#####...~www~..#######..########^',
        '^....................................:::::::...........~www~...................^',
        '^::::::::::::::::::::::::::::::::::::::::::::::::::::::=====:::::::::::::::::::^',
        '^::::::::::::::::::::::::::::::::::::::::::::::::::::::=====:::::::::::::::::::^',
        '^::::::::::::::::::::::::::::::::::::::::::::::::::::::=====:::::::::::::::::::^',
        '^::::::::::::::::::::::::::::::::::::::::::::::::::::::=====:::::::::::::::::::^',
        '^....................................:::::::...........~www~...................^',
        '^#################################...:::::::...##......~www~###################^',
        '^#################################...:::::::...##......~www~###################^',
        '^###.................................:::::::...##......~www~###################^',
        '^###.................................:::::::...##......ccccc###################^',
        '^###.................................:::::::...##......ccccc###################^',
        '^###.................................:::::::...##......ccccc###################^',
        '^#################################...:::::::...########ccccc###################^',
        '^#################################..###:::#############ccccc###################^',
        '^#..................................###:::#############ccccc###################^',
        '^#..................................###:::#############ccccc###################^',
        '^######################################:::#############ccccc###################^',
        '^######################################:::#############ccccc###################^',
        '^######################################:::#############ccccc###################^',
        '^######################################:::#############ccccc###################^',
        '^.....................................:::::............ccccc###################^',
        '^.....................................:::::............ccccc###################^',
        '^.....................................:::::............ccccc###################^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
        '^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^',
      ],
      tree: 'capitaltree', start: { x: 40, y: 43 },
      things: [
        // 城门：楼搭在头顶上，走进门洞就淡下去
        { kind: 'capitalgate', x: 35, y: 35, w: 11, h: 7, tall: 78, flat: true },
        { kind: 'cart', act: 'cart', x: 46, y: 42, w: 2, h: 2, tall: 12, stands: at([45, 43], [45, 42], [48, 43]) },
        { kind: 'capitallion', x: 37, y: 42, tall: 12, v: 0 }, { kind: 'capitallion', x: 43, y: 42, tall: 12, v: 1 },
        { kind: 'folk', act: 'folk', id: 'capitalqin', x: 43, y: 34 },
        // 进城的直街，两边是小吃摊
        ...[[34, 29], [44, 29], [34, 32], [44, 32]].map(([x, y], id) => ({ kind: 'capitalsnack', act: 'capitalsnack', id, x, y, w: 3, tall: 26, stands: at([x + 1, y + 1], [x, y + 1], [x + 2, y + 1]) })),
        // 大街北边
        { kind: 'capitalmarket', act: 'market', x: 2, y: 19, w: 7, h: 3, tall: 34, stands: at([5, 22], [4, 22], [6, 22]) },
        { kind: 'capitalinn', x: 21, y: 17, w: 10, h: 4, tall: 66 },
        { kind: 'capitalhost', act: 'master', x: 25, y: 21, w: 2, tall: 18, stands: at([25, 22], [26, 22]) },
        { kind: 'branch', act: 'branch', x: 47, y: 19, w: 5, h: 3, tall: 34, stands: at([49, 22], [48, 22], [50, 22]) },
        { kind: 'capitalarch', x: 33, y: 14, w: 14, tall: 58, flat: true },
        { kind: 'capitalstage', x: 36, y: 17, w: 8, h: 3, tall: 46 },
        { kind: 'capitalgong', act: 'capitalfair', x: 34, y: 20, w: 2, tall: 24, icon: 'drum', stands: at([34, 21], [35, 21], [36, 21]) },
        { kind: 'capitaljudges', x: 45, y: 18, w: 2, h: 2, tall: 14 },
        { kind: 'folk', act: 'folk', id: 'capitaljin', x: 36, y: 20 },
        { kind: 'capitalcote', x: 29, y: 9, w: 2, tall: 26 },
        { kind: 'capitalpalace', act: 'capitaldoor', x: 38, y: 7, w: 4, h: 2, tall: 0, flat: true, stands: at([39, 9], [40, 9]) },
        { kind: 'folk', act: 'folk', id: 'capitalcui', x: 32, y: 11 },
        // 大街南边
        { kind: 'capitaldesk', x: 4, y: 27, w: 3, tall: 14 }, { kind: 'folk', act: 'folk', id: 'capitalji', x: 7, y: 27 },
        { kind: 'capitaloven', x: 20, y: 27, w: 2, tall: 28 }, { kind: 'folk', act: 'folk', id: 'capitalmo', x: 22, y: 27 },
        { kind: 'folk', act: 'folk', id: 'capitalliu', x: 33, y: 27 },
        { kind: 'capitaltea', act: 'capitaltea', x: 30, y: 27, w: 2, tall: 24, icon: 'tea', stands: at([30, 26], [31, 26], [29, 27]) },
        // 客栈灶房
        { kind: 'capitalcurtain', act: 'gate', shut: 'inn', x: 14, y: 21, w: 2, tall: 18, stands: at([14, 22], [15, 22]), say: '灶房重地，掌柜的说先进店。' },
        { kind: 'capitalstove', act: 'capitalstove', open: 'inn', seen: true, x: 12, y: 15, w: 3, tall: 22, icon: 'pan', stands: at([13, 16], [12, 16], [14, 16]) },
        { kind: 'capitalnote', act: 'capitalnote', open: 'inn', seen: true, x: 16, y: 14, tall: 10, icon: 'scroll', stands: at([16, 15], [17, 15]) },
        { kind: 'capitaltable', x: 12, y: 18, w: 5, tall: 14 },
        { kind: 'capitaljars', x: 18, y: 15, w: 2, tall: 10 }, { kind: 'capitalwood', x: 10, y: 16, h: 2, tall: 8 },
        // 夜市：摊子天黑才摆
        { kind: 'folk', act: 'folk', id: 'capitalfang', shut: 'night', x: 36, y: 31 },
        { kind: 'capitalrope', act: 'gate', shut: 'night', x: 33, y: 30, h: 4, tall: 12, stands: at([34, 31], [34, 30]), say: '绳子拦着：天黑再……' },
        { kind: 'capitalriddle', act: 'capitalriddle', open: 'night', seen: true, x: 26, y: 30, w: 4, tall: 34, icon: 'lantern', stands: at([27, 31], [28, 31], [26, 31]) },
        { kind: 'folk', act: 'folk', id: 'capitalfang', open: 'night', x: 30, y: 31 },
        { kind: 'capitalswap', act: 'swap', open: 'night', when: (s) => K.dark(s) && !O.due(s, 'capital'), x: 19, y: 30, w: 3, tall: 22, stands: at([20, 31], [19, 31], [21, 31]) },
        ...[[5, 0], [9, 1], [14, 2], [23, 3]].map(([x, v]) => ({ kind: 'capitalbooth', open: 'night', seen: true, x, y: 30, w: v === 3 ? 2 : 3, tall: 24, v })),
        // 贡院
        { kind: 'capitalhall', x: 66, y: 21, w: 8, tall: 46, flat: true },
        { kind: 'capitalbar', act: 'gate', shut: 'exam', x: 69, y: 21, w: 2, tall: 22, stands: at([69, 22], [70, 22]), say: '门上贴着：肃静。' },
        { kind: 'folk', act: 'folk', id: 'capitalsun', x: 68, y: 22 },
        ...[[62, 10, 4], [66, 10, 4], [72, 10, 2], [74, 10, 4], [62, 15, 6], [72, 15, 6]].map(([x, y, w], v) => ({ kind: 'capitalcells', x, y, w, h: 2, tall: 14, v })),
        { kind: 'capitalcell', act: 'capitalcell', open: 'exam', seen: true, x: 70, y: 10, w: 2, h: 2, tall: 14, icon: 'lampOn', stands: at([70, 12], [71, 12]) },
        { kind: 'capitaltree', x: 64, y: 19, tall: 52, v: 0 }, { kind: 'capitaltree', x: 75, y: 19, tall: 52, v: 1 },
        // 桥头
        { kind: 'capitalbroken', act: 'gate', shut: 'bridge', x: 49, y: 28, w: 6, tall: 16, stands: at([50, 27], [51, 27], [49, 27]), say: '车横在坡上，下不去。' },
        { kind: 'folk', act: 'folk', id: 'capitalzhuang', x: 48, y: 26 },
        { kind: 'capitalrick', open: 'bridge', x: 47, y: 28, w: 2, tall: 16 },
        { kind: 'folk', act: 'folk', id: 'capitalding', open: 'bridge', x: 54, y: 29, dir: 'right' },
        { kind: 'capitalcreel', act: 'capitalfork', open: 'bridge', seen: true, x: 53, y: 31, tall: 8, icon: 'spear', stands: at([53, 30], [52, 31], [54, 31]) },
        { kind: 'capitalwillow', x: 53, y: 19, tall: 44, v: 0 }, { kind: 'capitalwillow', x: 50, y: 32, tall: 44, v: 1 }, { kind: 'capitalwillow', x: 61, y: 20, tall: 44, v: 2 },
        { kind: 'capitalboat', x: 55, y: 32, w: 3, tall: 12, wet: true },
        // 城墙上
        { kind: 'capitalramp', act: 'gate', shut: 'wall', x: 34, y: 35, w: 2, tall: 14, stands: at([34, 34], [35, 34]), say: '守城的说，上头风大。' },
        { kind: 'capitallamp', act: 'capitallamp', open: 'wall', seen: true, x: 18, y: 36, tall: 12, icon: 'lampOn', stands: at([18, 37], [17, 37], [19, 37]) },
        { kind: 'capitaldrum', x: 8, y: 36, w: 2, tall: 22 }, { kind: 'capitalbench', x: 25, y: 36, w: 2, tall: 2 },
        ...[4, 13, 22, 30].map((x, v) => ({ kind: 'capitalflag', x, y: 36, tall: 40, v })),
      ],
      visits: [], posts: [[9, 22], [19, 22], [32, 22], [46, 22], [63, 22], [76, 22], [13, 27], [28, 27], [36, 27], [53, 27], [66, 27], [33, 13], [46, 13], [31, 43], [50, 43]],
      fest: { x: 39, y: 29, w: 3, h: 1 },
      strung: { foot: 22, at: [[40, 300], [144, 306], [336, 282], [496, 282], [560, 300], [736, 300], [832, 304]] },
      wander: [[4, 24], [40, 24], [24, 25], [41, 30], [62, 25], [31, 12], [12, 25], [48, 24], [38, 32], [70, 24], [46, 11], [18, 24], [54, 25], [40, 21], [30, 43], [30, 24], [75, 25], [42, 33], [44, 16], [49, 12], [8, 23], [35, 24], [66, 23], [48, 44],
        [10, 32, 'night'], [22, 32, 'night'], [28, 33, 'night'], [16, 32, 'night'], [51, 30, 'bridge'], [70, 13, 'exam'], [66, 18, 'exam'], [12, 37, 'wall'], [27, 37, 'wall'], [15, 19, 'inn']],
      lights: [
        ...[[35, 29], [45, 29], [35, 32], [45, 32]].map(([x, y]) => [x, y, 44, -12]), [5, 21, 50, -14], [23, 20, 46, -10], [28, 20, 46, -10], [26, 21, 40, -4], [49, 21, 46, -14], [38, 19, 48, -26], [42, 19, 48, -26], [21, 27, 40, -6], [30, 27, 38, -10], [40, 41, 44, -6], [40, 36, 40, 0],
        [69, 21, 44, -14], [13, 15, 46, -4], [17, 15, 30, -6], [70, 11, 40, -4, 'exam'], [64, 13, 34, 0, 'exam'], [75, 13, 34, 0, 'exam'], [54, 29, 40, -8, 'bridge'], [18, 36, 44, -4, 'wall'],
        ...[[6, 30], [10, 30], [15, 30], [20, 30], [24, 30], [28, 30], [31, 31]].map(([x, y]) => [x, y, 48, -14, 'night']),
      ],
    },
    out: OUT,
  });
})(globalThis.G = globalThis.G || {});
