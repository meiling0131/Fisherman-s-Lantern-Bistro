// 枫桥：江南的水乡，坐自家渡口的船去。河从镇子当中穿过去，桥上走人，桥底下过船。镇上的人、口味、市集、手艺，地图，还有荷塘、鸭棚、寺，和夜里桥心上数的那几盏渔火。
// 画在 art/maple.js（镇子）、art/mapleland.js（河、桥、船、夜里的灯）、art/maplepond.js（荷塘、寺、鸭子）、art/maplelore.js（插图、明信片），图标、家具在 art/mapleicons.js，桥心数渔火的面板在 ui/maple.js，赶鸭子的规矩在 places/mapleduck.js，支线「一把伞」在 story/maplelore.js。
// 每一项是什么意思，见 places/town.js、places/townmap.js、places/outing.js 开头。
(function (G) {
  'use strict';

  const { at } = G.TownMap, { TILE } = G, HER = '阿渔', D = G.Ducks;
  const SAO = '摇船的大嫂', LING = '采菱的阿菱', LIU = '说书的柳先生', WU = '临水的吴婆婆', CUI = '放鸭的老崔', SAN = '卖伞的老伯', SHU = '小沙弥无数', SENG = '耳背的老和尚', GUI = '桂嫂';
  const { did, mark, earn, release, step, recall } = G.Outing;
  const me = (s) => s.towns.maple, past = (s, id) => G.Side.past(s, id), home = (s) => s.tale.home > 0;
  const say = (text, x, y) => G.bus.emit('town:hello', { text, x: x == null ? G.player.x : (x + 0.5) * TILE, y: y == null ? G.player.y : (y + 0.5) * TILE });
  const DARK = 18, NIGHT = 19;                                  // 几点以后敲得了钟；几点以后数得着渔火
  const wet = (s) => ['小雨', '飘雪'].includes(G.Year.sky(s));      // 下着雨，或者下着雪：伞都撑开了
  const warm = (s) => ['summer', 'autumn'].includes(G.Year.season(s));      // 菱角、莲蓬多的时候
  const later = (area, n = 0) => (s, m) => m.open[area] > 0 && s.day > m.open[area] + n;      // 那一片打开的第二天起，n 再等几天
  const after = (id, n = 0) => (s, m) => m.said[id] > 0 && s.day > m.said[id] + n;            // 那番话说过的第二天起
  const found = (it) => (s, m) => m.bag[it] > 0;                                              // 从泥里挖出来了：没挖着的时候，谁也不提

  // ---------- 送的几样 ----------
  G.Decor.add('home', 'floor', 'mpumbrella', '补了七回的伞', 1, 1, 16, 0, 7, '七个补丁，七种颜色', { use: 'flip', label: '撑一撑', say: ['撑开来，屋里像多了一朵花', '收好了。里头还有一点河水味'] });
  G.Decor.add('wall', 'wall', 'mpwindow', '临河的格子窗', 2, 1, 26, 0, 8, '推开来，外头是一条河', { use: 'look', label: '看看窗外', say: ['一条船从窗底下过去了', '对岸亮着一盏灯，也没睡'] });
  G.Decor.add('play', 'floor', 'mpwoodduck', '木头小鸭', 1, 1, 4, 0, 4, '底下四个轮子，拉着走会点头', { use: 'move', label: '拉一拉', say: ['嘎嗒，嘎嗒，跟着你走了两步', '它点点头，像是答应了什么'] });

  // ---------- 河上的 ----------
  // 都是到了镇上才放出来的（O.release），走了就没了：一条来回跑的货船，荷叶上的青蛙，下雨天各人头上的伞。

  let barge = null, frogs = [], arches = 0;                      // arches：坐着船，这一趟钻过几座桥洞
  const shades = new Map(), soon = [], wait = (t, fn) => soon.push({ t, fn });      // 谁头上是哪把伞；过一会儿再出来的那几句（说话、开着面板的时候跟着世界一起停）
  const LANE = 21.4, ENDS = [4.4, 39.4], ROW = 1.7, BERTH = [19, 20];      // 货船走哪一道、两头到哪儿、一秒几格；自家的小船泊在石阶底下，不占航道
  /** 货船从北往南，再从南往北。她一到，它正好要过桥洞；她的船挡在前头，它让一让。 */
  function sail(dt) {
    const b = barge, p = G.player, x = p.x / TILE - 0.5, y = p.y / TILE - 0.5, ride = G.Outing.ride, ahead = (y - b.y) * b.dir;
    const near = ride && ride.boat && ahead > -1.5 && ahead < 5 && Math.abs(x - b.x) < 2.4, bridge = b.y > 11.5 && b.y < 16.5;
    const lane = bridge ? 21 : near ? (x > LANE ? 19.6 : 22.4) : LANE;
    if (near && ahead < 2.4 && Math.abs(x - b.x) < 1.2) { if (!b.hey) { b.hey = 8; say('借过借过——', b.x, b.y - 1); } } else { step(b, b.x, b.y + b.dir, ROW * (near ? 0.7 : 1), dt); }
    if (Math.abs(b.x - lane) > 0.02) step(b, b.x + G.clamp(lane - b.x, -0.6 * dt, 0.6 * dt), b.y, 9, 1);
    b.hey = Math.max(0, (b.hey || 0) - dt);
    if (b.dir > 0 ? b.y > ENDS[1] : b.y < ENDS[0]) b.dir = -b.dir;
  }
  /** 在码头边上了岸，船自己荡回石阶底下。 */
  function moor(dt) {
    const o = !G.Outing.ride && G.map.objects.find((q) => q.act === 'mount');
    if (o && o.x < 23 && o.y > 14.5 && o.y < 21.6) step(o, ...BERTH, 1.6, dt);
  }
  const THROWN = [{ tofu: 2 }, { wine: 1 }, { coins: 30 }, { sugar: 2 }, { osmanthus: 1 }];
  /** 跟船家招招手：一天头一回，他扔过来一样东西。 */
  function hail(s, o) {
    if (did(s, 'hail', 0)) return say(G.pick(['船家抬了抬斗笠', '他指指前头：桥洞矮，忙着呢', '「回头见——」']), o.x, o.y - 1);
    mark(s, 'hail', 0);
    say('「接着——」', o.x, o.y - 1);
    earn(s, THROWN[s.day % THROWN.length], G.player);
  }

  const FISHERS = [[23, 20], [18, 24], [23, 27], [18, 29], [23, 32], [18, 36], [23, 38]];      // 夜里河上那七盏渔火：泊着的七条渔船
  const PADS = [[57, 21], [60, 22], [57, 24], [60, 24], [54, 27], [54, 29], [63, 27], [63, 30], [56, 31], [60, 31], [48, 21], [52, 21], [64, 21], [48, 26], [48, 31], [69, 25]], FROGS = 4;      // 荷叶上蹲得下青蛙的几处
  const seat = (f) => { const free = PADS.filter((q) => frogs.every((g) => g.pad !== q)); f.pad = free[Math.floor(G.random() * free.length)]; f.o = release({ kind: 'mpfrog', act: 'frog', goes: 'water', x: f.pad[0], y: f.pad[1], tall: 6, stands: at(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]].map(([x, y]) => [f.pad[0] + x, f.pad[1] + y])) }); };
  function leap(f) {
    G.bus.emit('frog:jump', { x: (f.o.x + 0.5) * TILE, y: (f.o.y + 0.5) * TILE });
    recall(f.o); f.o = null; f.t = G.randRange(7, 14);
  }
  /** 走近了扑通一声，过一会儿换一片叶子冒出来。 */
  function croak(dt) {
    const p = G.player;
    for (const f of frogs) if (!f.o) { if ((f.t -= dt) <= 0) seat(f); } else if (p.moving && G.dist(p.x, p.y, (f.o.x + 0.5) * TILE, (f.o.y + 0.5) * TILE) < 26) leap(f);
  }

  /** 下雨、下雪，街上的人一把一把撑开伞；她那把补过的伞要回来以后，她也撑。阿舟没有，他说淋着好。 */
  function shelter(s) {
    const who = wet(s) ? G.Town.crowd.map((c) => c.actor).concat(past(s, 'maple2') && !G.Outing.ride && !G.Outing.work ? G.player : []) : [];
    for (const [a, o] of shades) if (!who.includes(a)) { recall(o); shades.delete(a); }
    who.forEach((a, i) => {
      if (shades.has(a)) return;
      const o = release({ kind: 'mpshade', goes: 'both', who: a, v: a === G.player ? 7 : i % 7, tall: 20 });
      Object.defineProperties(o, { x: { get: () => a.x / TILE - 0.5 }, y: { get: () => a.y / TILE - 0.5 } });      // 人走到哪儿，伞就在哪儿，一帧也不落后
      shades.set(a, o);
    });
  }
  const ECHO = ['喂——', '喂……', '（桥洞慢了半拍，也喊了一声）'];
  /** 坐着船钻桥洞：一天头一回喊一声，桥洞应一声。 */
  function under(s) {
    const { ride } = G.Outing, p = G.player, now = !!ride && !!ride.boat && G.Outing.below(p.x, p.y);
    if (now && !under.was) {
      arches++;
      G.bus.emit('maple:under', { x: p.x, y: p.y });
      if (!did(s, 'echo', 0) && p.y > 200 && p.y < 260) { mark(s, 'echo', 0); say(ECHO[0]); wait(0.9, () => { say(ECHO[s.day % 2 ? 1 : 2], 21, 14); G.bus.emit('maple:echo', {}); }); }
    }
    under.was = now;
  }

  // ---------- 寺里 ----------

  const PILES = 3, GUST = ['一阵风，三堆叶子全散了', '风从山门进来，转了一圈，又白扫了', '叶子自己跑回树底下去了'];
  const swept = (s) => [0, 1, 2].filter((i) => did(s, 'sweep', i)).length;
  /** 扫叶子：扫一堆塌一堆。扫完三堆，来一阵风。 */
  function sweep(s, o) {
    if (did(s, 'sweep', o.id)) return say('这一堆，刚刚还是一堆', o.x, o.y);
    G.player.act = { type: 'chop', t: 0, dur: 0.3 };
    mark(s, 'sweep', o.id);
    const n = swept(s), p = { x: (o.x + 0.5) * TILE, y: (o.y + 0.5) * TILE };
    G.bus.emit('maple:sweep', Object.assign({ n, id: o.id }, p));
    if (n < PILES) return;
    G.bus.emit('maple:gust', p);
    say(GUST[s.day % GUST.length], 52, 9);
    earn(s, { osmanthus: 1, coins: 20 }, p);
  }
  const RING = ['河上的灯，一盏一盏晃过去', '远远一条船，敲了两下船帮，算是应了', '对岸有扇窗开了，又关上', '钟声走了很远，才想起回头'];
  /** 夜里敲钟：一晚一下。敲完整条河的灯晃一晃，夜航船应一声。 */
  function ring(s) {
    const id = G.Side.due(s, 'bell');
    if (id) return G.Side.play(id);
    if (s.clock < DARK) return say('白天不敲。摸一摸，凉的', 64, 8);
    if (!past(s, 'maple3')) return say(past(s, 'maple2') ? '今晚小沙弥还没数到这儿，明晚再来' : '钟槌拿绳子拴着，结打得很小心', 64, 8);
    if (did(s, 'bell', 0)) return say('还在响。贴着手，嗡嗡的', 64, 8);
    mark(s, 'bell', 0);
    const { bag } = me(s);
    bag.mpbell = (bag.mpbell || 0) + 1;
    G.bus.emit('maple:bell', { n: bag.mpbell, x: 65 * TILE, y: 8 * TILE });
    wait(2.6, () => { say(RING[bag.mpbell % RING.length]); earn(s, bag.mpbell % 12 ? { coins: 30, wine: bag.mpbell % 2 } : { coins: 120 }, G.player); });
  }

  // ---------- 桥心数渔火 ----------
  // 夜里站到桥心，七盏一盏一盏亮起来，点一盏数一盏；数齐了等一会儿，第八盏在她自己船头。一晚一回，数过了，第二天小馆客人多一点。
  const L = (G.Lamps = { N: 7 });
  L.today = (s) => did(s, 'lamps', 0);
  L.times = (s) => me(s).bag.mplamps || 0;
  /** 数齐了，连第八盏。一晚只记一回。 */
  L.count = (s) => {
    if (L.today(s)) return false;
    mark(s, 'lamps', 0);
    me(s).bag.mplamps = L.times(s) + 1;
    me(s).bag.mpnight = s.day;                                  // 哪一晚数的
    G.bus.emit('maple:lamps', { n: L.times(s) });
    return true;
  };
  /** 昨晚数过了：今天多两位，都说是看见一盏灯，顺着就来了。 */
  L.glow = (s) => me(s).bag.mpnight > 0 && s.day === me(s).bag.mpnight + 1;
  function lamps(s) {
    const id = G.Side.due(s, 'lamps');
    if (id) return G.Side.play(id);
    if (s.clock < NIGHT) return say(s.clock < 16 ? '白天数不着。夜里再来' : '灯还没亮齐，再等等', 21, 13);
    if (!past(s, 'maple4')) return say(past(s, 'maple3') ? '等他一块儿来了再数' : '一盏，两盏……风一吹，又得从头数', 21, 13);
    G.bus.emit('ui:open', { panel: 'lamps' });
  }

  const SIGN = { 小雨: '明天雨。伞在，人也在', 飘雪: '明天雪。伞上落一层，抖抖就好', 晴天: '明天晴。买伞的，都是替别人买' };
  /** 伞铺门口挂的牌子，写着明天。 */
  function shop(s) {
    const id = G.Side.due(s, 'umb');
    if (id) return G.Side.play(id);
    say(`牌子上写着：${SIGN[G.Year.next(s).sky] || '明天再说'}`, 30.5, 11);
  }

  // ---------- 镇外头 ----------
  const OUT = {
    areas: { duck: '鸭棚', pond: '荷塘', temple: '寺' },
    curios: { mpgavel: { name: '醒木', all: 1 }, mpbrush: { name: '画伞的笔', all: 1 }, mprattle: { name: '拨浪鼓', all: 1 } },
    talks: [
      { id: 'mpduck', who: 'laocui', open: 'duck', when: (s, m) => Object.keys(m.heard).length >= 3, lines: [
        [CUI, '鸭子你赶过没有？'], [HER, '吃过。'], [CUI, '……小点声，它们听得懂。'], [CUI, '十只，天天自己下水，就是不肯自己回家。'], [CUI, '你走东，它往西。你一跑，它就炸。'],
        { ask: 'mpherd', opts: ['那我慢慢走。', '那我偏要跑。'] },
        { on: 0, lines: [[CUI, '看得出来，是做买卖的。']] }, { on: 1, lines: [[CUI, '行。今晚多捡几根毛，够做个枕头。']] },
        [CUI, '吃过午饭来。赶进几只，算几只。'],
      ] },
      { id: 'mppond', who: 'aling', open: 'pond', when: later('duck'), give: { lotusnut: 1 }, lines: [
        (s) => (G.Year.season(s) === 'winter' ? [[LING, '你怕青蛙吗？'], [HER, '这么冷，都睡了吧。'], [LING, '睡了才吓人。你踩着了，它不吭声。']] : [[LING, '你怕青蛙吗？'], [HER, '不怕。'], [LING, '那你走前头！']]),
        ['', '她抱着一只大木桶，脚上还沾着浮萍。'], [LING, '泥里冒泡的地方，底下是藕。菱角在水当中，得坐船去。'], [HER, '你那只桶呢？'], [LING, '它只认得我。上来两个人，它就打转。'],
      ] },
      { id: 'mptemple', who: 'wushu', open: 'temple', when: later('pond'), lines: [
        (s) => { const q = { winter: '台阶上的雪，脚印有几个', spring: '树上的新叶子', summer: '树上的叶子', autumn: '地上的叶子' }[G.Year.season(s)] || '地上的叶子'; return [[SHU, '一百二十一，一百二十二……'], [HER, '数什么呢？'], [SHU, `${q}。`], [HER, '数到多少了？'], [SHU, '……你一问，忘了。']]; },
        { ask: 'mpname', opts: ['你叫什么？', '那从头数吧。'] },
        { on: 0, lines: [[SHU, '无数。师父起的，省得我数。']] }, { on: 1, lines: [[SHU, '从头数我最会了。一。']] },
        [SHU, '进来吧，门没锁。钟在后头，天黑了才敲。'],
      ] },
      { id: 'mpgrouper', who: 'guisao', when: (s, m) => m.been > 1 && !!s.known.squirrel_grouper && !!s.known.steam_whitefish, lines: [
        [HER, '我会做松鼠石斑。'], ['', '桂嫂手里的勺子停了。'], [GUI, '海里的鱼，一辈子没见过松鼠，它学得像？'], [HER, '客人说像。'], [GUI, '客人见过松鼠？'],
      ] },
      { id: 'mpturn', who: 'laocui', when: (s, m) => m.bag.mpducks >= 5 && later('duck')(s, m), give: { duckegg: 1 }, lines: [
        [HER, '有一只，走着走着就往回跑。'], [CUI, '掉头。'], [HER, '我说的就是，它掉头。'], [CUI, '它就叫掉头。十只里头，就它有名字。'], [HER, '叫它，它应吗？'], [CUI, '应。应完了，掉头就走。'],
      ] },
      { id: 'mpstew', who: 'laocui', ask: { duck: 1, waternut: 2 }, give: { waternut_duck: 1 }, when: (s, m) => m.bag.mpfull > 0 && !!m.open.pond && after('mpturn')(s, m), lines: [
        [CUI, '你手里这只，是隔壁塘的吧？'], [HER, '是你给我的。'], [CUI, '那就是隔壁塘的。认识的，我下不去手。'], [CUI, '菱角要老的，鸭也要老的。'], [HER, '人呢？'], [CUI, '人也要老的。年轻的守不住锅。'],
      ] },
      { id: 'mplead', who: 'laocui', when: (s, m) => m.bag.mpfull >= D.TRUST && !!m.said.mpturn, lines: [
        [CUI, '今天没等你，它们自己先排上了。'], ['', '掉头站在最前头，脖子伸得老长，一只一只地看过去。'], [HER, '它不往回跑了？'], [CUI, '它往回跑，是去看后头的跟上了没有。'], ['', '你想了想那几回，都是有一只落在后头。'],
        [CUI, '如今有你在后头，它就放心走前头了。'], [CUI, '往后喊它一声就行。'],
      ] },
      { id: 'mpegg', who: 'aling', ask: { lotusnut: 2, duckegg: 1 }, give: { lotus_custard: 1 }, when: later('temple', 2), lines: [
        [LING, '莲子心要挑掉，不挑是苦的。'], [HER, '你挑一颗我看看？'], ['', '她低头挑了半天，忽然连人带盆跳起来。'], [LING, '有东西！在里头动！'], ['', '一只小青虫，从莲蓬里探出半个身子。'], [HER, '它也挑莲子呢。'], [LING, '……蛋是炖嫩的，你记住这个就行。剩下的你自己来。'],
      ] },
      { id: 'mproot', who: 'laoheshang', ask: { lotusroot: 2, osmanthus: 1 }, give: { osmanthus_root: 1 }, when: later('temple'), lines: [
        [SENG, '藕？好，好。……你刚才说什么？'], [HER, '我什么都没说。'], [SENG, '哦。米灌进孔里，拿竹签封住，小火慢慢煮。'], [HER, '煮多久？'], [SENG, '两遍经。'], [HER, '我不会念经。'], [SENG, '那就三遍。'], ['', '他切下一片，对着光看了看，一个孔一个孔都是亮的。'],
      ] },
      { id: 'mpeel', who: 'wupo', when: later('temple', 1), lines: [
        [WU, '小渔娘——黄鳝会不会捉——'], [HER, '婆婆，我就站在您跟前。'], [WU, '喊惯了！对岸的人耳朵都是我喊好的。'], [WU, '天黑以后，藕塘浅水里拿灯一照，它就出来了。'], [WU, '捉两条来，教你做一样听响的菜！'],
      ] },
      { id: 'mpsizzle', who: 'wupo', ask: { riceeel: 2 }, give: { sizzling_eel: 1 }, when: (s, m) => !!m.said.mpeel, lines: [
        [WU, '油要滚，端上桌再浇！'], ['', '刺啦一声，对岸有人推开窗。'], [WU, '听见没有？'], [HER, '对岸都听见了。'], [WU, '听见了还不过来吃！'], ['', '对岸的窗又关上了。过一会儿，有人撑船过来了。'],
      ] },
      { id: 'mpgavel', who: 'liushuo', ask: { mpgavel: 1 }, give: { coins: 88 }, when: found('mpgavel'), lines: [
        [LIU, '我的醒木！'], [HER, '怎么掉进塘里去了？'], [LIU, '那回讲到水漫金山，拍得太使劲。'], ['', '啪。满茶馆的人都坐直了。'], [LIU, '欲知后事如何——'], [HER, '前事您还没讲呢。'],
      ] },
      { id: 'mpbrush', who: 'sanbo', ask: { mpbrush: 1 }, give: { coins: 66, osmanthus: 2 }, when: found('mpbrush'), lines: [
        [SAN, '这支笔……是她的。'], [SAN, '那年去塘边画荷花，一只蛙跳上来，笔就没了。'], [HER, '后来呢？'], [SAN, '后来她画的荷花，边上都蹲着一只蛙。'],
        { ask: 'mppaint', opts: ['您接着画。', '我替您收着？'] },
        { on: 0, lines: [['', '他蘸了墨，画了一笔。像荷叶，也像蛙。']] }, { on: 1, lines: [[SAN, '不用。它在水里待了这些年，该干一干了。']] },
      ] },
      { id: 'mphome', who: 'sanbo', when: (s) => past(s, 'maple4'), give: { mpumbrella: 1 }, lines: [
        [SAN, '听说桥上那晚，伞又借出去一回？'], [HER, '借了二十步。'], [SAN, '二十步也是借。'], ['', '他把伞擦干，伞骨一根一根摸过去，扎好了递回来。'], [SAN, '带回家吧。这把伞，认得路了。'],
      ] },
      { id: 'mprattle', who: 'dasao', ask: { mprattle: 1 }, give: { mpwoodduck: 1 }, when: found('mprattle'), lines: [
        [SAO, '这不是他的拨浪鼓！'], ['', '小橹摇了两下，自己先吓了一跳。'], [SAO, '掉下去那天，他哭了一条河。'], [HER, '难怪那几天涨水。'], ['', '小橹把木头鸭子塞给你。想想又拿回去，亲了一口，再塞给你。'],
      ] },
      { id: 'mpwhite', who: 'liushuo', when: later('duck', 1), lines: [
        [LIU, '话说那年来了个书生，听了半夜钟，一夜白头！'], [HER, '他没白头，他就是困。'], [LIU, '……你认得？'],
        (s) => (home(s) ? [[HER, '认得。头发比我还黑。'], [LIU, '那我改改。一夜——没睡。'], [HER, '这个是真的。']] : [[HER, '等着呢。'], ['', '他把醒了的茶又续上，给你也倒了一碗。'], [LIU, '那我改改。一夜，没睡。'], [LIU, '结局先空着。']]),
      ] },
    ],
    dig: { name: '挖藕', n: 4, at: { pond: [[29, 28], [32, 29], [30, 31], [37, 28], [40, 30], [42, 28], [38, 31], [29, 35], [32, 37], [30, 38], [37, 35], [40, 36], [42, 38], [38, 38]] }, loot: [
      { it: 'lotusroot', n: 2, w: 46 }, { it: 'lotusroot', n: 3, w: 16 }, { it: 'coins', n: 40, w: 10 }, { it: 'shrimp', n: 2, w: 12 },
      { it: 'mprattle', w: 12, pity: 3 }, { it: 'mpgavel', w: 9, pity: 5, when: later('temple') }, { it: 'mpbrush', w: 9, pity: 6, when: (s, m) => m.said.mpgavel > 0 && past(s, 'maple2') },
    ] },
    wild: [
      { item: 'lotusnut', each: 1, n: (s) => (warm(s) ? 3 : 2), at: { pond: [[57, 22], [60, 21], [60, 25], [54, 28], [63, 29], [57, 31], [47, 26], [47, 34], [52, 38], [62, 38], [69, 30], [50, 20], [65, 20]] } },
      { item: 'waternut', each: 2, n: (s) => (warm(s) ? 4 : 2), at: { pond: [[50, 24], [53, 23], [49, 29], [52, 32], [50, 35], [56, 35], [60, 34], [65, 33], [66, 27], [63, 23], [67, 22], [64, 36]] } },
    ],
    makes: { duck: { how: '赶', act: 'duck', area: 'duck' }, duckegg: { how: '赶', act: 'duck', area: 'duck' } },
    mount: { kind: 'mpboat', icon: 'boat', cry: 'oar', name: '小船', at: BERTH, speed: 1.35, boat: true },
    sights: [
      { id: 'mparch', name: '桥心', at: [21, 13], r: 34, when: (s) => !G.Outing.ride && s.clock < NIGHT, say: '站在这儿，两头都是水路。' },
      { id: 'mpumbs', name: '一屋子伞', at: [30, 13], say: '一屋子的晴天，等着下雨。' },
      { id: 'mprain', name: '雨里的河街', at: [11, 20], r: 70, when: wet, say: '伞一开，街就窄了。' },
      { id: 'mpflock', name: '鸭子过桥', at: [7, 33], area: 'duck', r: 160, when: () => D.crossing() > 2, say: '一只一只，比人守规矩。' },
      { id: 'mppond', name: '荷塘', at: [58, 23], area: 'pond', say: '底下有藕，它不说。' },
      { id: 'mpbell', name: '寺钟底下', at: [64, 9], high: 0.92, area: 'temple', say: '站在底下，心跳也有回音。' },
      { id: 'mpmoon', name: '桥洞里的月亮', at: [19, 18], r: 60, night: true, say: '桥洞一半，水里一半。' },
      { id: 'mpeight', name: '第八盏', at: [21, 13], r: 34, night: true, when: (s, m) => m.bag.mplamps > 0, say: '数到第八盏，是自己的。' },
    ],
    gift: 'mpwindow',
    acts: Object.assign({
      umb: { handy: (s) => ({ label: G.Side.due(s, 'umb') ? '还伞' : '看牌子', late: G.Side.due(s, 'umb') ? 0 : 5 }), use: shop, call: (s) => (G.Side.due(s, 'umb') ? '去伞铺还伞' : '') },
      bell: {
        handy: (s) => (s.clock >= DARK && !did(s, 'bell', 0) && past(s, 'maple2') ? { label: '敲钟' } : { label: '看看', late: 5 }), use: ring,
        call: (s) => (G.Side.due(s, 'bell') ? '去寺里敲钟' : me(s).open.temple && s.clock >= DARK && past(s, 'maple3') && !did(s, 'bell', 0) ? '敲今晚这一下钟' : ''),
      },
      lamps: {
        handy: (s) => (G.Outing.ride ? null : s.clock >= NIGHT && !L.today(s) ? { label: '数渔火', late: 1 } : null), use: lamps,
        call: (s) => (G.Side.due(s, 'lamps') || (past(s, 'maple4') && s.clock >= NIGHT && !L.today(s)) ? '去桥心数渔火' : ''),
        mark: () => '',
      },
      sweep: { handy: (s, o) => (did(s, 'sweep', o.id) ? null : { label: '扫叶子' }), use: sweep, call: (s, o) => (did(s, 'sweep', o.id) ? '' : `帮小沙弥扫院子 ${swept(s)}/${PILES}`), mark: () => '' },
      kid: { handy: () => ({ label: '逗逗他', late: 5 }), use: (s, o) => { G.bus.emit('maple:kid', { x: (o.x + 0.5) * TILE, y: o.y * TILE }); say(G.pick(['小橹把伞翻过来，坐进去：「开船！」', '他拿手指头蘸水，在石板上画了一条船', '「嘎！」他学得比鸭子还像']), o.x, o.y); } },
      frog: { handy: () => ({ label: '逗逗', late: 6 }), use: (s, o) => { const f = frogs.find((q) => q.o === o); if (f) { say(G.pick(['呱。', '它鼓着腮帮子，不理你', '呱——呱。']), o.x, o.y); leap(f); } } },
      hail: { handy: (s) => ({ label: '招招手', late: did(s, 'hail', 0) ? 6 : 3 }), use: hail },
    }, D.acts),
    enter: (s) => {
      shades.clear(); arches = 0; under.was = false; soon.length = 0;
      barge = release({ kind: 'mpbarge', act: 'hail', icon: 'boat', goes: 'water', x: LANE, y: 9.6, tall: 14, dir: 1 });
      frogs = me(s).open.pond && G.Year.season(s) !== 'winter' ? Array.from({ length: FROGS }, () => ({ pad: null, o: null, t: 0 })) : [];
      D.enter(s);
    },
    tick: (dt, s) => {
      for (const q of soon.slice()) if ((q.t -= dt) <= 0) { soon.splice(soon.indexOf(q), 1); q.fn(); }
      sail(dt); moor(dt); croak(dt); shelter(s); under(s); D.tick(dt, s);
    },
    /** 码头上往桥那边看；夜里站在桥心，往河下游看；寺里抬头看钟。 */
    eye: (s) => {
      const x = G.player.x / TILE, y = G.player.y / TILE;
      if (x > 14 && x < 25 && y > 16 && y < 20.5) return { x: G.clamp((21.5 - x) * 10, -40, 40), y: -46 };
      if (x > 17 && x < 26 && y > 13 && y < 15 && s.clock >= DARK) return { x: 0, y: 44 };
      return null;
    },
  };

  /** 拱桥：河上那座高，水道上那座矮。桥面往两头斜着降下去，正中有一段平的。 */
  const HUMPS = [{ y: 13, x: 344, flat: 16, side: 72, h: 34 }, { y: 13, x: 688, flat: 8, side: 32, h: 13 }], SLABS = [[34, 22], [6, 32], [45, 22]];      // SLABS：南北向的小石桥，微微拱一点
  const BROW = 12;                                              // 桥后头这几像素也算桥上：站在北边那一排的人，点着他身子也点得中
  function rise(x, y) {
    for (const q of HUMPS) if (y >= q.y * TILE - BROW && y < (q.y + 2) * TILE) { const k = (Math.abs(x - q.x) - q.flat) / q.side; if (k < 1) return k <= 0 ? q.h : q.h * (1 - k); }
    for (const [sx, sy] of SLABS) if (x >= sx * TILE && x < (sx + 2) * TILE && y >= sy * TILE && y < (sy + 2) * TILE) return 6 * Math.sin(Math.PI * (y - sy * TILE) / (2 * TILE));
    return 0;
  }

  G.Town.add('maple', {
    name: '枫桥', land: '江南', road: 0, hours: 0.5, by: 'boat', water: '河里', fish: 'whitefish', dish: 'steam_whitefish', give: 3, goods: { wine: 7, tofu: 5, vinegar: 6, sugar: 5, osmanthus: 7 },
    desc: '白墙黑瓦，桥上走人，桥底下过船',
    open: (s) => past(s, 'maple1'),
    // 他白天在县学教书，傍晚出发的那一趟才跟着
    mate: (s) => home(s) && s.clock >= 17,
    mateSays: (s) => ['那年船就泊在这座桥底下。钟一响，全船的人都坐起来了。', past(s, 'maple4') ? '还是八盏。我刚才又数了一遍。' : '数渔火要从左往右。那晚我数了三遍。', '伞铺的老伯看见我，先抬头看天。', '那把伞我不是忘了带回来。……算了，你都知道了。', '说书的老问我，头发是怎么黑回来的。'],
    /** 一把伞还清了：枫桥的客人下雨天也来；昨晚数过渔火，今天多两位。 */
    draw: (s) => (past(s, 'maple4') && s.daily.weather === '小雨' ? 1.2 : 1) * (L.glow(s) ? 1.1 : 1),
    taste: { salt: 1, sweet: 3, sour: 2, hot: 0, aroma: 1 },
    master: { id: 'guisao', name: GUI, ask: '头一回来？叉三条白鱼上来，别的我来。先说好，我手里的糖罐子比勺大。', done: '米酒淋在鱼肚子上。鱼眼睛一白就熄火，多一口气都老。', known: '蒸鱼不用看火，看鱼眼睛。它会告诉你。' },
    second: { dish: 'squirrel_mandarin', ask: '镇上都在说你烧的菜。来，做松鼠鳜鱼！浇汁的时候谁都不许说话，我要听响。', done: '听见没有？吱吱响，那才叫松鼠。' },
    // 鱼：白鱼白天就有；鳜鱼、黄鳝天黑以后才出来。鸭蛋是赶鸭子得的，莲藕、菱角、莲子在荷塘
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
      { id: 'dasao', name: SAO, axis: 'salt', say: '咸的少放。摇一天船，喝的水都得自己带。', more: ['孩子先会划水，后会走路。走路也老往水里走。', '桥洞矮，钻的时候低低头。桥不会让你。', '这条河我闭着眼也摇得过去。睁着眼，是为了看桥。', '那把伞他拿来当过船，当过房子，就是没当过伞。'] },
      { id: 'aling', name: LING, axis: 'sweet', say: '甜的，越甜越好！菱角我也只挑甜的，咬一口就知道。', more: ['青蛙叫一声，我能划出去三丈远。', '菱角长角，是怕人抢。抢的人多了，它就长四个。', '木桶坐惯了，走平地反倒晃。', '荷叶底下凉快。就是荷叶上头不知道蹲着谁。'] },
      { id: 'liushuo', name: LIU, axis: 'sour', say: '说书费嗓子。来点酸的，后半段就有了。', more: ['上回说到哪儿了？……反正上回你也没听。', '我的书没有结局。讲完了，明天谁来喝茶？', '茶馆里最静的时候，是我忘词的时候。', '靠窗那位听了十年，还在等第二回。'] },
      { id: 'wupo', name: WU, axis: 'hot', say: '辣的可不行！吃一口，对岸都听得见我喊！', more: ['我说话声音大？隔着河住了一辈子，小声了没人应！', '衣裳晾在窗外，掉河里也不怕，下游有人替我捞。', '早上看船过，晚上看灯过。我哪儿都没去，什么都看见了。', '对岸昨天炖肉，没放葱。我闻见了。'] },
      { id: 'laocui', name: CUI, axis: 'aroma', say: '香一点就行。太香了，鸭子跟着我走。', more: ['不急。鸭子急，我不急。', '在水里好数，一上岸就数不清了。', '竹竿不打鸭子，是举着给它们看的。', '它们认得路，就是不认得钟点。'] },
      { id: 'sanbo', name: SAN, more: ['竹子淋过了雨，做成伞骨才不怕雨。', '晴天来买伞的，都是替别人买。', '下雨天我最忙，忙着把伞借出去。', '借出去的伞，回来的时候都比走的时候旧一点。这就对了。'] },
      { id: 'wushu', name: SHU, more: ['师父说，叶子扫不完，是树客气。', '扫帚掉了三根毛，也算在我头上。', '晚上的钟我从来没敲错过，就是数错过。', '菩萨面前那盘果子，早上是九个。……我没吃，我数的。'] },
      { id: 'laoheshang', name: SENG, more: ['你说什么？哦，好，好。', '敲了四十年钟，耳朵先清净了。', '甜的？谁说有甜的？', '他白扫，叶子白落，谁也不欠谁。'] },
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
    games: {},
    out: OUT,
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
        // 桥：桥面一样，朝南那一面一样。桥面算在它北沿那一行，人走在上头才压得住它，桥后头的船被它挡住
        { kind: 'mparch', x: 16, y: 13, w: 11, h: 2, flat: true, sort: 13 }, { kind: 'mpface', x: 16, y: 15, w: 11, flat: true, tall: 1, wet: true },
        { kind: 'mparch', v: 1, x: 40, y: 13, w: 6, h: 2, flat: true, sort: 13 }, { kind: 'mpface', v: 1, x: 40, y: 15, w: 6, flat: true, tall: 1, wet: true },
        ...SLABS.map(([x, y], v) => ({ kind: 'mpslab', v, x, y, w: 2, h: 2, flat: true, sort: y })),
        { kind: 'mpspot', act: 'lamps', icon: 'lantern', x: 21, y: 13, w: 1, h: 1, flat: true, stands: at([21, 13], [21, 14]) },
        ...FISHERS.map(([x, y], v) => ({ kind: 'mpfisher', v, x, y, w: 2, wet: true, tall: 14 })),
        // 西岸：码头、茶馆、市集、灶上
        { kind: 'mpferry', act: 'cart', icon: 'boat', wet: true, x: 17, y: 22, w: 1, h: 1, tall: 12, stands: at([17, 21]) },
        { kind: 'mpkitchen', act: 'master', x: 6, y: 5, w: 5, h: 2, tall: 28, stands: at([8, 7], [9, 7]) },
        { kind: 'bazaar', act: 'market', x: 12, y: 5, w: 4, h: 2, tall: 24, stands: at([13, 7], [14, 7]) },
        { kind: 'branch', act: 'branch', x: 2, y: 10, w: 5, h: 3, tall: 34, stands: at([4, 13], [5, 13]) },
        { kind: 'mphouse', v: 0, x: 1, y: 5, w: 4, h: 2, tall: 32 }, { kind: 'mphouse', v: 1, x: 9, y: 11, w: 5, h: 2, tall: 32 },
        { kind: 'mpteahouse', x: 8, y: 17, w: 6, h: 2, tall: 34 }, { kind: 'mphouse', v: 2, x: 1, y: 17, w: 5, h: 2, tall: 32 },
        { kind: 'mptable', x: 9, y: 20, w: 2, tall: 6 }, { kind: 'mptable', v: 1, x: 6, y: 20, w: 1, tall: 6 },
        { kind: 'mpwillow', x: 17, y: 10, tall: 44 }, { kind: 'mpwillow', v: 1, x: 17, y: 16, tall: 44 }, { kind: 'mpwillow', v: 2, x: 17, y: 24, tall: 44 }, { kind: 'mpwillow', v: 1, x: 2, y: 23, tall: 44 },
        { kind: 'mpline', x: 4, y: 23, w: 4, tall: 20 },
        { kind: 'folk', act: 'folk', id: 'dasao', x: 16, y: 20 }, { kind: 'mpkid', act: 'kid', icon: 'chat', x: 15, y: 21, tall: 10 },
        { kind: 'folk', act: 'folk', id: 'liushuo', x: 12, y: 20 },
        // 东岸：伞铺、临水的人家
        { kind: 'mpumbrellas', act: 'umb', x: 28, y: 11, w: 6, h: 2, tall: 34, stands: at([30, 13], [31, 13]) },
        { kind: 'folk', act: 'folk', id: 'sanbo', x: 28, y: 13 },
        { kind: 'mpopen', x: 32, y: 13, flat: true }, { kind: 'mpopen', v: 1, x: 33, y: 13, flat: true },
        { kind: 'mphouse', v: 3, x: 36, y: 11, w: 5, h: 2, tall: 32 }, { kind: 'mphouse', v: 4, x: 28, y: 17, w: 5, h: 2, tall: 32 }, { kind: 'mphouse', v: 5, x: 36, y: 17, w: 5, h: 2, tall: 32 },
        ...[[26, 4], [30, 5], [35, 4], [39, 5]].map(([x, w], v) => ({ kind: 'mpbank', v, x, y: 4, w, h: 2, tall: 30 })),
        { kind: 'folk', act: 'folk', id: 'wupo', x: 38, y: 19 },
        { kind: 'mpwillow', x: 25, y: 10, tall: 44 }, { kind: 'mpwillow', v: 2, x: 25, y: 17, tall: 44 }, { kind: 'mpwillow', v: 1, x: 28, y: 21, tall: 44 }, { kind: 'mpwillow', v: 2, x: 39, y: 21, tall: 44 },
        { kind: 'mpwell', x: 34, y: 16, tall: 8 },
        // 荷塘、藕田
        { kind: 'mpgate', act: 'gate', shut: 'pond', x: 34, y: 24, w: 2, tall: 12, stands: at([34, 23], [35, 23]), say: '竹篱笆后头，咕呱咕呱的。' },
        { kind: 'mpgate', act: 'gate', shut: 'pond', x: 49, y: 17, w: 2, tall: 12, stands: at([49, 16], [50, 16]), say: '竹篱笆后头，咕呱咕呱的。' },
        { kind: 'mpsluice', shut: 'pond', wet: true, x: 44, y: 22, h: 2, tall: 10 },
        { kind: 'folk', act: 'folk', id: 'aling', shut: 'pond', x: 33, y: 21 }, { kind: 'folk', act: 'folk', id: 'aling', open: 'pond', x: 57, y: 26 },
        { kind: 'mptub', x: 55, y: 28, tall: 8 },
        { kind: 'mppavilion', x: 57, y: 28, w: 4, h: 3, tall: 38, flat: true },
        { kind: 'mpscare', x: 34, y: 33, tall: 20 },
        // 鸭棚
        { kind: 'mpgate', v: 1, act: 'gate', shut: 'duck', x: 12, y: 25, w: 2, tall: 12, stands: at([12, 24], [13, 24]), say: '栅栏那头，嘎嘎嘎的。' },
        { kind: 'mpsluice', shut: 'duck', wet: true, x: 17, y: 32, h: 2, tall: 10 },
        { kind: 'mpshed', x: 2, y: 26, w: 4, h: 2, tall: 22 },
        { kind: 'folk', act: 'folk', id: 'laocui', shut: 'duck', x: 11, y: 23 }, { kind: 'folk', act: 'folk', id: 'laocui', open: 'duck', x: 11, y: 30 },
        { kind: 'mpstack', x: 15, y: 27, w: 2, h: 1, tall: 16 },
        // 寺
        { kind: 'mpdoor', act: 'gate', shut: 'temple', x: 55, y: 12, w: 2, tall: 20, stands: at([55, 13], [56, 13]), say: '山门虚掩着，里头在扫地。' },
        { kind: 'mpwall', x: 45, y: 12, w: 9, tall: 14 }, { kind: 'mpwall', x: 58, y: 12, w: 13, tall: 14 },
        { kind: 'mpshanmen', x: 54, y: 12, w: 4, tall: 30, flat: true },
        { kind: 'mphall', x: 51, y: 4, w: 10, h: 3, tall: 30 },
        { kind: 'mpbell', act: 'bell', icon: 'mpbell', open: 'temple', seen: true, x: 63, y: 7, w: 4, h: 2, tall: 42, stands: at([64, 9], [65, 9]) },
        { kind: 'mpcenser', x: 55, y: 9, w: 2, tall: 12 },
        ...[[49, 9], [52, 10], [59, 10]].map(([x, y], id) => ({ kind: 'mppile', act: 'sweep', icon: 'mpbroom', open: 'temple', id, x, y, flat: true, stands: at([x + 1, y], [x - 1, y], [x, y]) })),
        { kind: 'mpmaple', x: 47, y: 8, tall: 46 }, { kind: 'mpmaple', v: 1, x: 68, y: 10, tall: 46 }, ...[[46, 16], [53, 16], [59, 16], [66, 16]].map(([x, y], v) => ({ kind: 'mpmaple', v, x, y, tall: 46 })),
        { kind: 'folk', act: 'folk', id: 'wushu', shut: 'temple', x: 54, y: 13 }, { kind: 'folk', act: 'folk', id: 'wushu', open: 'temple', x: 51, y: 8 },
        { kind: 'folk', act: 'folk', id: 'laoheshang', open: 'temple', x: 58, y: 8 },
      ],
      posts: [[6, 14], [15, 19], [27, 15], [33, 20], [41, 16], [50, 15], [63, 15], [69, 15]],
      lights: [
        [8, 6, 34, 2], [13, 6, 34, 4], [2, 6, 24, 0], [11, 12, 26, 0], [10, 18, 40, 2], [3, 18, 26, 0], [30, 12, 40, 2], [38, 12, 26, 0], [30, 18, 26, 0], [38, 18, 32, 0], [17, 22, 34, -4], [19, 13, 32, -50], [23, 13, 32, -50],
        [28, 5, 26, 0], [32, 5, 26, 0], [36, 5, 26, 0], [41, 5, 26, 0], [58, 29, 44, -14, 'pond'], [4, 27, 34, 0, 'duck'], [56, 6, 44, 0], [65, 8, 34, -8, 'temple'], [55, 12, 30, -6],
        ...FISHERS.map(([x, y], v) => [x + (v % 3 === 1 ? 0.9 : 0.1), y, 26, -10]),
      ],
      wander: [[4, 8], [13, 8], [7, 19], [14, 16], [11, 14], [29, 14], [38, 14], [30, 20], [27, 9], [40, 20], [50, 14], [62, 14], [52, 19, 'pond'], [32, 32, 'pond']],
      strung: { foot: 7, at: [[20, 78], [66, 74], [112, 78], [168, 74], [212, 78], [262, 74]] }, fest: { x: 3, y: 20, w: 3, h: 1 },
      visits: [],
    },
  });
})(globalThis.G = globalThis.G || {});
