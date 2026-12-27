// 相册：在哪儿留过影、那天两人穿什么、摆的什么姿势。看的时候照着重画，不存图。不依赖 DOM。
// 照的人是画像先生（story/albumlore.js），画在晚到的 art/album*.js，题字在 ui/albumwords.js，留影那一页在 ui/albumpage.js，相册在 ui/album.js。
// state.album = {
//   pics { 格子 -> { day 哪天, at 几点, sky 天气, theme 过节挑的哪一样, her [衣裳, 头饰], him [衣裳, 帽子, 手里] | null 他不在, pose 姿势, frame 相框, line 第几句题字, late 哪天补上的他（没补过的不写） } },
//   frames { 相框 -> 1 }, got { 几张的礼 -> 哪天 }
// }
// 挂在墙上的相框，挂的是哪一格记在那件家具自己身上：state.home.put 里的 pic。
(function (G) {
  'use strict';

  const TILE = G.TILE, A = (G.Album = {});
  const slot = (group, name) => ({ group, name }), fest = (name, themes) => ({ group: 'fest', name, themes }), out = (town, sight, name) => ({ group: 'out', name, town, sight });
  /**
   * 二十八格：group 是 out 外头 | fest 过节 | home 家里。
   * out 的 town 是在哪一处、sight 是对着那处的哪一景（见各镇 out.sights）；fest 的 themes 是那天能挑的三样 { 代号: 做什么 }，格子是「fest_」加节的代号。
   */
  G.ALBUM = {
    sand_spring: out('sand', 'moon', '月牙泉边'), sand_crest: out('sand', 'crest', '沙丘顶上'), snow_lake: out('snow', 'lake', '冻住的湖'), snow_aurora: out('snow', 'aurora', '夜里的光'),
    maple_bridge: out('maple', 'mparch', '桥心'), maple_eight: out('maple', 'mpeight', '第八盏'), grove_sea: out('grove', 'sea', '竹海里头'), grove_panda: out('grove', 'nap', '跟熊猫'),
    capital_gate: out('capital', 'gate', '城门洞'), capital_lamps: out('capital', 'lamps', '城墙上的灯'),
    fest_solstice: fest('冬至', { lamb: '喝一碗羊肉汤', nine: '描一枝九九梅花', stove: '围着炉子烤橘子' }), fest_eve: fest('除夕', { couplet: '贴春联', feast: '两个人的年夜饭', vigil: '守岁' }),
    fest_newyear: fest('新年', { snow: '堆雪人', coin: '塞压岁钱', lion: '看舞狮' }), fest_lantern: fest('元宵', { walk: '提着灯走桥', tangyuan: '分一碗汤圆', rabbit: '扎一只兔子灯' }),
    fest_qingming: fest('清明', { willow: '折柳插门', picnic: '踏青去', swing: '荡秋千' }), fest_dragon: fest('端午', { zongzi: '包粽子', thread: '系五彩绳', herb: '门口挂艾草' }),
    fest_seven: fest('七夕', { star: '看星星', needle: '月下穿针', grape: '葡萄架下偷听' }), fest_moon: fest('中秋', { roof: '爬上屋顶赏月', cake: '分一块月饼', osmanthus: '摘桂花' }),
    reunion: slot('home', '回来那晚'), door: slot('home', '小馆门口'), tree: slot('home', '村口老树底下'), pier: slot('home', '栈桥上'), field: slot('home', '菜地里'),
    room: slot('home', '小屋窗前'), bath: slot('home', '汤泉边'), boat: slot('home', '小灯号船头'), school: slot('home', '学堂门口'), red: slot('home', '大红的一张'),
  };
  A.IDS = Object.keys(G.ALBUM);
  A.GROUPS = { out: '外头', fest: '过节', home: '家里' };
  /** 姿势，照这个先后列给她挑。画在 art/album.js、art/albumpose.js，配的题字在 ui/albumwords.js。 */
  A.POSES = {
    side: '并肩', hand: '牵手', hug: '抱一抱', lean: '靠肩', umbrella: '撑把伞', carry: '背着走', feed: '喂一口', brow: '碰额头', spin: '转个圈', sit: '并排坐', back: '背靠背',
    wave: '招招手', akimbo: '叉着腰', chin: '托着腮', fish: '举着鱼', look: '看远处', cheer: '蹦起来', cat: '抱着猫',
  };
  const words = (s) => s.split(' '), DUO = words('hand hug lean umbrella carry feed brow spin sit back'), SOLO = words('wave akimbo chin fish');      // 两个人都在才摆得成的；一个人的时候才给的
  // 摆不下的：姿势 -> 哪几格，过节的说到哪一样。跟前有桌子、炉子的，坐着、转圈、背着都叫它挡了，伞也撑不开；屋脊上站稳就好；有秋千、有长凳的不再添一张凳子；屋里、灯底下、棚子底下不撑伞
  const TABLE = words('fest_solstice:lamb fest_solstice:nine fest_solstice:stove fest_eve:feast fest_lantern:tangyuan fest_lantern:rabbit fest_dragon:zongzi fest_seven:needle fest_moon:cake'), ROOF = [...TABLE, 'fest_moon:roof'], SEAT = [...ROOF, 'fest_qingming:swing', 'fest_seven:grape'];
  const BAR = { sit: SEAT, chin: SEAT, spin: ROOF, carry: ROOF, umbrella: [...TABLE, ...words('room red maple_eight fest_newyear:coin fest_seven:grape')] };
  A.LINES = 3;                     // 每格几句题字；再往后一句是照姿势写的，有的姿势才有
  /** 相框、底纸：{ name, from 'prize' 彩头铺换 | 'album' 集出来的 }。plain 是素边，谁都有。 */
  G.FRAMES = {
    plain: { name: '素边' }, gui: { name: '桂花笺', from: 'prize' }, xue: { name: '雪花笺', from: 'prize' }, tao: { name: '桃花笺', from: 'prize' }, he: { name: '荷叶笺', from: 'prize' },
    lang: { name: '海浪笺', from: 'album' }, jin: { name: '织锦边', from: 'album' }, yue: { name: '月洞框', from: 'album' },
  };
  /** 集够 n 张送什么：furn 家具，frame 相框。 */
  A.GIFTS = [
    { n: 3, name: '挂墙的相框', furn: ['photoframe'] }, { n: 6, name: '海浪笺', frame: 'lang' }, { n: 10, name: '两个人的长椅', furn: ['pairbench'] },
    { n: 15, name: '织锦边和一只相框', frame: 'jin', furn: ['photoframe'] }, { n: 20, name: '月洞框和一只相框', frame: 'yue', furn: ['photoframe'] }, { n: 28, name: '走影灯', furn: ['picturelamp'] },
  ];

  G.Decor.add('wall', 'wall', 'photoframe', '相框', 2, 1, 29, 0, 8, '挂一张相片，挂哪张自己挑', { use: 'open', label: '看相片', open: { panel: 'album' } });
  G.Decor.add('home', 'floor', 'pairbench', '两个人的长椅', 2, 1, 14, 0, 12, '一左一右，坐两个人正好', { turn: 4, use: 'sit', seats: 2, label: '坐坐', say: [(s) => (s.tale.home ? '坐这边，那边是他的' : '坐这一边，那一边先空着'), '椅背上刻了两条鱼，头挨着头'] });
  G.Decor.add('glow', 'floor', 'picturelamp', '走影灯', 2, 2, 40, 0, 20, '点上灯，相册里的事一件件转过去', { use: 'flip', label: '点灯', lamp: 80, say: ['灯一转，一年的事都从墙上走过去了', '灯停了。停在笑得最傻的那张'] });

  // ---------- 开没开、听没听说过 ----------

  const BY = 6;                    // 过了第几天，没碰上画像先生也照得成（老存档一进来就能用）
  const NIGHT = 19, NAP = [13, 14.5];      // 几点以后算夜里；熊猫几点到几点睡午觉（见 places/grovepanda.js）
  const NEAR = 26;                 // 在家里，离那处几个像素算到了
  const KITS = 3;                  // 学里置办过几样，才好意思在门口画一张
  const told = (s, id) => G.Side.past(s, id), home = (s) => G.Zhou.home(s);
  const def = (id) => G.ALBUM[id], festOf = (id) => id.slice(5), town = (id) => G.TOWNS[def(id).town], sight = (id) => town(id).out.sights.find((q) => q.id === def(id).sight);
  /** 照得了相了没有：跟画像先生打过照面，或者过了头几天，或者他回来了。 */
  A.open = (s) => told(s, 'album1') || home(s) || G.Year.nth(s) > BY;
  const KNOWN = { reunion: home, school: home, red: home, bath: (s) => s.buildings.bath > 0, boat: (s) => s.buildings.dock > 0 };
  /** 这一格说得出名字了没有：没听说过的地方、还不到时候的事，相册里先写问号。 */
  A.known = (s, id) => (def(id).group === 'out' ? G.Town.known(s, def(id).town) : !KNOWN[id] || KNOWN[id](s));

  // ---------- 在哪儿、为什么照不了 ----------

  // 家里那几处：at 是村里哪一格（room 是在小屋里），why 是还缺什么
  const kits = (s) => KITS - Object.keys(s.zhou.kit).length;
  const HOME = {
    reunion: { at: [16, 24] }, door: { at: [24, 22] }, tree: { at: [46, 22] }, school: { at: [56, 22], why: (s) => (kits(s) > 0 ? `学里还空落落的。再置办 ${kits(s)} 样，就去门口画一张` : '') },
    pier: { at: (m) => (m.spots.fisherPier ? [24, m.spots.fisherPier.y - 2] : [24, 30]), why: (s) => (s.buildings.pier > 0 ? '' : '先在“建造”里把码头修起来，才走得到水中间') },
    field: { at: [31, 9], why: (s) => (G.Farm.open(s) ? '' : '小屋后头那块地还荒着，等种上了再来') },
    bath: { at: [8, 13] }, boat: { at: [35, 30], why: (s) => (told(s, 'sea2') ? '' : '船还没下水。先听老周把船的事讲完') },
    room: { room: true },
    red: { room: true, why: (s) => {
      const she = s.bazaar.wear === 'bride', he = s.zhou.wear === 'xipao';
      if (!she && !G.Wear.has(s, 'bride')) return '你的红嫁衣还没裁，大集的布庄做得';
      if (!he && !G.Zhou.has(s, 'xipao')) return '他的大红喜袍还没裁，大集的布庄做得';
      return she && he ? '' : she ? '他还没换上大红喜袍' : he ? '你还没换上红嫁衣' : '两个人都换上喜服，再画这一张';
    } },
  };
  const robes = (s) => home(s) && G.Wear.has(s, 'bride') && G.Zhou.has(s, 'xipao');
  /** 两身喜服都有了：都换上。缺哪身返回 false。 */
  A.wed = (s) => {
    if (!robes(s)) return false;
    if (s.bazaar.wear !== 'bride') G.Wear.put(s, 'bride');
    if (s.zhou.wear !== 'xipao') G.Zhou.put(s, 'xipao');
    return true;
  };
  /** 那一格在哪儿照：家里的 { x, y } 是村里哪儿，{ room } 是在小屋里；外头的多一个 town，还有 r 离多近算到了；过节的在哪儿都行，是 null。 */
  A.where = (s, id) => {
    const d = def(id), q = HOME[id];
    if (d.group === 'fest') return null;
    if (d.group === 'out') { const o = sight(id); return { town: d.town, x: o.at[0] * TILE + 8, y: o.at[1] * TILE + 8, r: Math.max(o.r || 0, 48) }; }
    if (q.room) return { room: true };
    return G.Town.atHome(() => { const [x, y] = typeof q.at === 'function' ? q.at(G.map) : q.at, t = G.Map.nearestWalkable(G.map, x, y, 4) || { x, y }; return { x: t.x * TILE + 8, y: t.y * TILE + 8, r: NEAR }; });
  };
  /** 离那天还有几天，当天是 0。 */
  A.left = (s, id) => { for (let n = 0; n < G.Year.DAYS * 2; n++) if ((G.Year.fest(s, s.day + n) || {}).id === festOf(id)) return n; return G.Year.DAYS; };
  /** 他能跟着去那一处（各镇登记里写了 mate 的）。 */
  const joins = (id) => !!town(id).mate;
  // 那一景眼下看不看得见，看不见是差什么；景自己写的 when 不会说话，这儿替它说
  const UNSEEN = { maple_bridge: '白天站上桥心，两头的水路才看得清', maple_eight: '桥底下那盏还没点上', grove_panda: '它醒着，坐不住。等它睡着了再来', capital_lamps: '城墙上的灯，故事还没讲到' };
  // 人不在镇上也说得准的：故事讲到了才有的那两处
  const LATER = { maple_eight: 1, capital_lamps: 1 };
  /** 去了也照不成的：那一片还没通，故事还没讲到；没这回事是空串。 */
  function shut(s, id) {
    const o = sight(id), t = town(id), m = s.towns[def(id).town];
    return o.area && !m.open[o.area] ? `${t.name}的那一片还没通，先去跟镇上人聊聊` : LATER[id] && !o.when(s, m) ? UNSEEN[id] : '';
  }
  /** 就差时辰的，坐着等到几点就行；不是差时辰、不差什么，是 0。只说这会儿人在的那处。 */
  A.wait = (s, id) => {
    const d = def(id), o = d.group === 'out' && G.Town.at === d.town && sight(id);
    if (!o || shut(s, id)) return 0;
    return o.night ? (s.clock < NIGHT ? NIGHT : 0) : id === 'grove_panda' && !G.Panda.asleep() ? (s.clock < NAP[0] ? NAP[0] : s.clock >= NAP[1] && s.clock < NIGHT ? NIGHT : 0) : 0;      // 到了点，它正往窝里走
  };
  /** 除了离得远，还差什么；什么都不差是空串。 */
  function bar(s, id) {
    if (!A.open(s)) return '还没碰上画像先生';
    if (!A.known(s, id)) return def(id).group === 'out' ? '这地方，还没听人说起过' : '画像先生说，这一格先留着';
    const d = def(id);
    if (d.group === 'fest') { const n = A.left(s, id); return n ? `${d.name}那天才照得成，${n > 1 ? `还有 ${n} 天` : '就是明天'}` : ''; }
    if (d.group === 'home') return (HOME[id].why && HOME[id].why(s)) || (G.Town.at ? '人在外头，等回村了再画' : '');
    const o = sight(id), m = s.towns[d.town];
    if (G.Town.at !== d.town) return `要到${town(id).name}去，站在「${o.name}」跟前`;
    if (shut(s, id)) return shut(s, id);
    if (o.night && s.clock < NIGHT) return '天黑了才看得见，晚上七点以后来';
    if (o.when && !o.when(s, m)) return UNSEEN[id];
    return home(s) && joins(id) && !G.Town.mate ? '他没跟来。等他放假，两个人一块儿来' : '';
  }
  const gone = (s, id) => { const q = A.where(s, id), p = G.player; return !!q && !q.room && G.dist(p.x, p.y, q.x, q.y) > q.r; };
  /** 这一格这会儿为什么照不了；照得了是空串。外头的要人在那一景跟前；家里的走过去就行，不算照不了。 */
  A.why = (s, id) => bar(s, id) || (def(id).group === 'out' && gone(s, id) ? `再走近些，到「${sight(id).name}」跟前` : '');
  /** 空格上写的：{ say 怎么才照得成, go 眼下领得过去 }。 */
  A.how = (s, id) => {
    const why = bar(s, id), d = def(id), o = d.group === 'out' && sight(id), t = o && town(id);
    if (!why) return { say: d.group === 'fest' ? '就是今天' : o && gone(s, id) ? `就在镇上，到「${o.name}」跟前` : d.group === 'home' ? '这会儿就照得成' : '就在跟前', go: true };
    if (id === 'red' && robes(s) && !G.Town.at) return { say: '两身喜服都在柜里，换上就能画', go: true };
    if (!o || !A.open(s) || !A.known(s, id)) return { say: why, go: false };
    if (G.Town.at === d.town) return { say: why, go: A.wait(s, id) > 0 };
    if (shut(s, id)) return { say: shut(s, id), go: false };
    if (home(s) && joins(id) && !t.mate(s)) return { say: `他今天去不了${t.name}。等他放假，一块儿去`, go: false };
    return { say: G.Town.why(s, d.town) || `去${t.name}，${o.night ? '等天黑，' : ''}站到「${o.name}」跟前`, go: !G.Town.why(s, d.town) };
  };
  /** 走到跟前了、照得成、还没照过的那一格；没有是空串。有客人、他要到家的那晚不提。 */
  A.near = (s) => {
    if (G.Tale.night || G.Sim.hosting() || G.Home.inside) return '';
    return A.IDS.find((id) => def(id).group !== 'fest' && !s.album.pics[id] && (def(id).town || '') === G.Town.at && !(HOME[id] && HOME[id].room) && !gone(s, id) && !A.why(s, id)) || '';
  };

  // ---------- 照下来 ----------

  A.blank = () => ({ pics: {}, frames: {}, got: {} });
  A.count = (s) => Object.keys(s.album.pics).length;
  A.frames = (s) => Object.keys(G.FRAMES).filter((k) => k === 'plain' || s.album.frames[k]);
  const themeOf = (id, theme) => { const t = def(id).themes; return t ? (t[theme] ? theme : Object.keys(t)[0]) : ''; };
  /** 他在不在这一张里：回来了，外头的还得跟了来。 */
  A.both = (s, id) => home(s) && (def(id).group !== 'out' || !!G.Town.mate);
  /** 这一格这会儿挑得着哪些姿势；不写格子，是说他在不在家、有没有猫。 */
  A.poses = (s, id, theme) => {
    const not = (id ? A.both(s, id) : home(s)) ? SOLO : DUO, at = id && [id, themeOf(id, theme)].filter(Boolean).join(':');
    return Object.keys(A.POSES).filter((k) => !not.includes(k) && (k !== 'cat' || s.cat.home) && !(BAR[k] || []).includes(at));
  };
  /** 姿势叫什么：一个人站着，不叫并肩。 */
  A.poseName = (k, both) => (k === 'side' && !both ? '站好' : A.POSES[k]);
  const lineOf = (n) => (Number.isInteger(n) && n > 0 && n <= A.LINES ? n : 0);
  /** 眼下照这一格是什么样：o 是 { theme, pose, frame, line }，写错了、没有的照平常的来；其余的照眼下的记。 */
  A.sketch = (s, id, o) => {
    const q = o || {}, theme = themeOf(id, q.theme);
    return {
      day: s.day, at: Math.round(s.clock * 10) / 10, sky: G.Year.sky(s), theme, her: [s.bazaar.wear, s.wear.hat], him: A.both(s, id) ? G.Zhou.on(s) : null,
      pose: A.poses(s, id, theme).includes(q.pose) ? q.pose : 'side', frame: A.frames(s).includes(q.frame) ? q.frame : 'plain', line: lineOf(q.line),
    };
  };
  /** 照下来，收进那一格（原来那张盖掉），发 album:take { slot, first 头一回照 }；集够了张数，礼当场给，发 album:gift { n, name, furn, frame }。 */
  A.take = (s, id, o) => {
    const first = !s.album.pics[id];
    s.album.pics[id] = A.sketch(s, id, o);
    G.bus.emit('album:take', { slot: id, first });
    for (const q of A.GIFTS) {
      if (s.album.got[q.n] || A.count(s) < q.n) continue;
      s.album.got[q.n] = s.day;
      for (const f of q.furn || []) G.Decor.give(s, f);
      if (q.frame) A.give(s, q.frame);
      G.bus.emit('album:gift', q);
    }
  };
  /** 新的不要了，把原来那张放回去。 */
  A.keep = (s, id, pic) => { s.album.pics[id] = pic; G.bus.emit('album:keep', { slot: id }); };
  /** 照好的那张换个框、换句题字：o 是 { frame, line }，没有的、写错的不理。 */
  A.dress = (s, id, o) => {
    const p = s.album.pics[id];
    if (!p) return;
    if (A.frames(s).includes(o.frame)) p.frame = o.frame;
    if (o.line === 0 || lineOf(o.line)) p.line = o.line;
  };
  /** 下一份礼；都给完了是 null。 */
  A.next = (s) => A.GIFTS.find((q) => !s.album.got[q.n]) || null;
  /** 送一样相框；已经有了返回 false。 */
  A.give = (s, frame) => {
    if (!G.FRAMES[frame] || !G.FRAMES[frame].from || s.album.frames[frame]) return false;
    s.album.frames[frame] = 1;
    G.bus.emit('album:frame', { frame });
    return true;
  };
  /** 身边还空着半边的那几格；他没回来，都不算。 */
  A.lone = (s) => (home(s) ? A.IDS.filter((id) => s.album.pics[id] && !s.album.pics[id].him) : []);
  /** 补上他：日子、天色、她写的那句都不动，身边画上如今的他。发 album:mend { slot }。 */
  A.mend = (s, id) => {
    const p = s.album.pics[id];
    if (!p || p.him || !home(s)) return false;
    p.him = G.Zhou.on(s); p.late = s.day;
    G.bus.emit('album:mend', { slot: id });
    return true;
  };

  // ---------- 挂在墙上的 ----------

  const frames = (s) => s.home.put.filter((q) => q.id === 'photoframe');
  /** 这只相框（s.home.put 里的那一件）里是哪一格；没挑过的，挂最近照的、别处没挂着的。一张都没有是空串。 */
  A.hung = (s, q) => {
    const { pics } = s.album;
    if (pics[q.pic]) return q.pic;
    const all = frames(s), free = A.IDS.filter((id) => pics[id] && !all.some((o) => o.pic === id)).sort((a, b) => pics[b].day - pics[a].day);
    return free[all.filter((o) => !pics[o.pic]).indexOf(q)] || free[0] || '';
  };
  /** 换一张挂上；没照过的挂不上，返回 false。 */
  A.hang = (s, q, id) => { if (!s.album.pics[id]) return false; q.pic = id; G.bus.emit('album:hang', { slot: id }); return true; };

  // ---------- 读档 ----------

  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), day = (v) => Number.isInteger(v) && v > 0;
  /** 三样穿戴：认得的留下，认不得的当平常那样。books 是各在哪本册子里找。 */
  const dress = (v, books) => books.map((book, i) => (Array.isArray(v) && typeof v[i] === 'string' && Object.hasOwn(book, v[i]) ? v[i] : ''));
  // 2.4 和以前的页面不认识新姿势、新衣裳，也没有姿势自己那句题字，读的时候会换成平常的。所以存出去的时候抄一份在 shots 里（不认识的字段它原样留着），读回来还是同一张的，照抄的来
  const OLD = words('side hand lean look cheer cat'), late = (v) => Array.isArray(v) && !!(G.CLOTHES[v[0]] || G.CLOTHES[(G.HIS[v[0]] || {}).pair] || {}).rack;
  /** 存出去的样子；手上这局不动。 */
  A.pack = (s) => {
    const list = Object.entries(s.album.pics).filter(([, p]) => p && (!OLD.includes(p.pose) || late(p.her) || late(p.him)));
    return list.length ? Object.assign({}, s, { shots: Object.fromEntries(list.map(([id, p]) => [id, [p.day, p.at, p.pose, p.her, p.him, p.line]])) }) : s;
  };
  /** 读档时收拾坏的。 */
  A.clean = (s) => {
    const a = obj(s.album), out = (s.album = A.blank()), old = obj(a.pics), shots = obj(s.shots);
    delete s.shots;
    for (const id of A.IDS) {
      const p = obj(old[id]), [on, at, pose, her, him, line] = Array.isArray(shots[id]) ? shots[id] : [];
      if (Object.hasOwn(A.POSES, pose) && p.day === on && p.at === at) Object.assign(p, { pose, her, him: Array.isArray(him) ? him : p.him, line });
    }
    for (const k of Object.keys(obj(a.frames))) if (a.frames[k] && G.FRAMES[k] && G.FRAMES[k].from) out.frames[k] = 1;
    for (const q of A.GIFTS) if (day(obj(a.got)[q.n])) out.got[q.n] = a.got[q.n];
    for (const id of A.IDS) {
      const p = old[id];
      if (!p || typeof p !== 'object') continue;
      out.pics[id] = {
        day: day(p.day) ? p.day : Math.max(1, s.day || 1), at: G.clamp(+p.at || 12, 0, 24), sky: typeof p.sky === 'string' ? p.sky : '晴天', theme: themeOf(id, p.theme),
        her: dress(p.her, [G.CLOTHES, G.HATS]), him: Array.isArray(p.him) ? dress(p.him, [G.HIS, G.HIS, G.HIS]) : null,
        pose: Object.hasOwn(A.POSES, p.pose) ? p.pose : 'side', frame: p.frame === 'plain' || out.frames[p.frame] ? p.frame : 'plain', line: lineOf(p.line),
      };
      if (day(p.late) && out.pics[id].him) out.pics[id].late = p.late;
    }
  };
})(globalThis.G = globalThis.G || {});
