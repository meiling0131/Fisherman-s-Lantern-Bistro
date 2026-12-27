// 游戏状态：开局、派生数值、物品与资源增减、序列化、空白档判定。不依赖 DOM。
(function (G) {
  'use strict';

  G.SAVE_VERSION = 1;
  /** 更新说到第几回。老存档里比它小，就把村里新添的东西说一遍，见 ui/news.js 的 fresh。 */
  G.NEWS = 8;

  /** 只管一天的经营数据：每天早上换新的。 */
  G.newDaily = (day) => ({
    plan: '', cards: [],     // 旧版每天抽一回的签：老存档当天抽的那一支还算数，见 village/cards.js
    weather: day === 1 ? '和风' : day % 2 ? '晴天' : '小雨',
    special: '', fresh: {}, premium: {}, sales: {},
    fired: {},               // 今天已经来过的事：鱼汛、馋猫、旅行团……（时间自己走也会变）
    perfect: 0, combo: 0,    // 完美出锅几次、最高连上几单
    lamps: 0,                // 点过几回渔火：点得越多越难攒满，见 shop/glow.js
    big: { sp: '', cm: 0 },  // 今天最大的鱼
    boat: { list: [], swaps: 1, gone: false },     // 今天的货船，见 village/boat.js
    medal: 0,                // 今天的鱼宴得到第几块匾
    book: { list: [], pick: -1, left: 0, got: 0, state: '', told: false },      // 早上桌上的条子，见 shop/booking.js
    rested: false,           // 昨晚睡得足，见 places/home.js
    log: {},                 // 今天的东西从哪来：来源 -> 件数
    clear: { times: 0, n: 0, coins: 0 },      // 今天鱼篓满了腾过几回地方、卖了几条、多少金币，见 village/auto.js
    work: {},                // 今天谁干了什么：居民 id -> { got, cook, serve, room }，见 village/residents.js
    inn: 0,                  // 今天客栈进账多少
    picked: {},              // 地上的时令料捡过哪几处，见 village/forage.js
    farm: { eggs: 0, fruit: {}, prowl: 0, seed: 0, built: '', big: '', swap: 0, birds: 0, sprout: [], savour: 0, dried: null, hold: [], guests: 0, paid: 0, fair: [] },      // 地里：没捡的蛋、摘过的果树、夜里来过没有、船上那包种子买了没有，见 village/farm.js
    fest: { id: '', grade: 0, show: [], shot: 0 },      // 今天的节庆玩过没有、成绩；除夕备了哪几支烟花、放了几支，见 village/fest.js
    wish: '',                // 昨晚河灯上许的愿，今天应验
    pet: 0,                  // 摸过月牙镇的骆驼没有
    soak: 0,                 // 泡过云顶镇的温泉没有，今天走路快些
    branch: {},              // 今早分店送来的账：镇 -> 金币，见 shop/flavor.js
    side: {},                // 今早沙枣驮来的、门口的柴、北叔捎来的：东西 -> 几份，见 story/side.js
    sea: { fed: {}, morning: {}, coins: 0 },      // 出海：今天哪几盏灯送过了、今早航线带回什么、今天在海上挣了多少，见 places/sea.js
    early: 0, late: 0,       // 今天午市早开、晚市晚收几小时（早市、夜宵这些签，最长的一天），见 shop/hours.js
    event: { id: '', st: '', n: 0, step: 0, foe: 0, grade: 0, alt: 0, base: 0, offer: [], hold: {} },      // 今天的新鲜事：哪一件，'' 还没开始 | on 做着 | done | late，做了几个、第几步、对头做了几个、成色、用没用备用那套、动手前屋里几件家具、摆着的两张委托、手上端着的菜，见 story/days.js
    cats: {},                // 今天和猫做过什么：哪只 -> { pet, fed, play }，还有 lot、oops、came，见 places/cats.js
    sold: {},                // 今天每道菜卖了几份：卖多了会吃腻，见 shop/restaurant.js
    decor: { bought: {}, call: '', gave: '', lot: false, tree: 0, got: {} },      // 今天买的家具 -> 几件（当天能退）；院子里的柿子摘过没有，今天从哪几件家具里拿过东西；今早谁来串门、东西放下没有、多给的那支签给了没有，见 places/decor.js
    out: {},                 // 今天在外头滑过、挖过、摘过、换过的，见 places/outing.js
    bath: { got: [0, 1].map(() => ({ n: 0, ok: 0, coins: 0, best: 0, say: null })), warm: 0 },      // 温泉馆：下午、夜里两场的条子；warm 昨晚泡透了，见 places/bath.js
    zhou: G.Zhou.daily(),            // 阿舟：今天的食盒里装了什么，见 places/zhou.js
    together: G.Together.daily(),    // 今天和他一起去了哪儿，见 story/together.js
    crew: { on: 0, who: [], job: '', sea: '', at: 0, load: {}, due: 0, goods: {}, ship: 0, all: 0, coins: 0, find: '', met: 0,      // 渔船今天这一趟，每一项是什么见 village/crew.js 开头
      dine: { on: 0, n: 0, who: [], at: 0, to: 0, hold: {}, share: {}, stops: [], k: 0, fed: {}, coins: 0, purse: 0, gift: {}, made: {}, ask: 0 } },      // 船工今晚送晚饭，见 places/crewnight.js 开头
    bazaar: { want: [], sold: {}, bought: {}, guests: 0, coins: 0, games: {}, show: '', ride: 0 },      // 大集：want 今天急收哪两样；coins 今天卖货一共进账多少；收货摊收了几件、鲜货摊买了几包、招呼过几位买主、每样游艺玩了几把、看了哪出戏、坐没坐观海轮，见 places/bazaar.js
  });

  const each = (fn) => Object.fromEntries(G.Town.IDS.map((id) => [id, fn()]));      // 每处邻镇一份
  G.newState = () => ({
    v: G.SAVE_VERSION,
    savedAt: 0,
    news: G.NEWS,
    day: 1,
    lantern: 'gold',
    perk: '',             // 旧版的首单奖励；读档时换成 perks
    perks: {},            // 锦囊，永久生效：id -> 1
    draws: 0,             // 抽过几次锦囊
    bonusDraws: 0,        // 熟客送的额外抽取次数
    draft: [],            // 正摆在面前的三张锦囊（存下来，刷新也不会变）
    dealt: {},            // 这一轮摆出来过的锦囊：没摆过的先出，见 village/perks.js
    regulars: {},         // 熟客 -> 来过几次
    story: {},            // 熟客 -> 讲过几段心事
    known: {},            // 试出来（或学来）的隐藏菜
    tried: {},            // 试菜时试过的组合
    records: {},          // 每种鱼抓到过的最大个头（厘米）
    craft: {},            // 每道菜的手艺点数，见 shop/craft.js
    forte: {},            // 拿手菜选的路子
    glow: 0,              // 渔火槽 0–100
    cat: { fed: 0, home: false, love: 0, name: '', kits: [] },      // 馋猫：喂过几次、住下了没有、亲密度、叫什么、带来还没挑的小猫，见 places/cats.js
    cats: [],             // 收养的小猫：{ id, name, coat, temper, fish, love, day }
    lots: 0,              // 手里有几支签，见 village/cards.js
    cards: { bag: [], gone: [], offer: [], swap: 0, on: {}, left: {}, only: '', seen: {}, last: 1, more: 0 },      // 抽签，每一项是什么见 village/cards.js 开头
    terms: {},            // 二十四节气食单：菜 -> 第几天头一回做出来，见 shop/terms.js
    taught: {},           // 教会了厨师的菜，见 shop/craft.js
    gate: { free: 0 },    // 自动的东西按日子放开；free 是早先的存档，一律不拦，见 village/gates.js
    home: { own: {}, put: [], fix: {}, gate: [], wall: '', floor: '', top: 0, tier: 0, way: 4, view: 0 },      // 小屋的家具：手里几件、摆在哪儿 { id, x, y, r }、原来的摆设挪到哪儿、月洞门开在第几行、墙纸、地板、温馨度到过第几档（top 是从前分七档时候的，tier 是现在的），way 家具认几个朝向，见 places/decor.js；view 眼下看着哪一面，见 places/spin.js
    wear: { own: {}, hat: '', seen: 0 },      // 头饰：有哪几样、戴着哪一样（衣裳在 bazaar 里）；seen 开过衣橱没有，见 places/wear.js
    days: { seen: {}, pick: {}, bag: [] },      // 新鲜事：哪件 -> 1 做成了 | 2 没赶上，选过的话，委托的洗牌袋，见 story/days.js
    lastCard: '',         // 旧版的，不用了；留着，没玩过的老存档才认得出来
    daily: G.newDaily(1),
    clock: G.DAY_START,
    coins: 30,
    wood: 0,
    stone: 0,
    inv: {},        // 生鲜与配菜
    dishes: {},     // 出餐台上的成品
    fine: {},       // 其中有几份是完美的
    buildings: {
      restaurant: 1, stove: 1, workshop: 0, house1: 0, house2: 0, house3: 0, house4: 0, house5: 0, house6: 0, garden: 0, storage: 0, pier: 0,
      traps: 0, wheel: 0, net: 0, line: 0, road: 0, lumber: 0, quarry: 0, inn: 0, bazaar: 0, dock: 0,
      yard: 0, storage2: 0, storage3: 0, cottage: 1, bath: 0, trawler: 0,
    },
    sites: [],            // 正在盖的几处：{ id, toLevel, hoursLeft, hoursTotal }，见 village/building.js
    residents: [],        // { id, name, look, house, job }
    nextResidentId: 1,
    rep: G.REP.start,
    open: false,
    stove: { queue: [], slots: [] },
    nodes: { trees: {}, rocks: {} },   // 今天各棵树、各块石头被敲了几下
    garden: { ripe: false },
    farm: { at: 0, land: [], bed: [], pick: 'same', last: '', known: {}, total: 0, got: {}, found: {}, lv: {}, due: '', off: {}, big: null, bigs: {}, swap: null, swaps: 0, had: 0, rope: 0, best: {}, fine: {}, visits: 0, came: 0, fair: { n: 0, wins: 0, last: 0, rank: 0, king: '', crop: {} } },      // 自己种的地，每一项是什么见 village/farm.js 开头
    trap: { hauls: 0, t: 0, fish: {} },       // 鱼笼，见 village/trap.js
    auto: { box: { wheel: {}, net: {}, lumber: {}, quarry: {} }, off: {}, buy: true, sell: true },      // 渔机的箱子、划掉不捞的鱼、要不要货郎专线、满了卖不卖多的，见 village/auto.js
    pot: { got: false, line: 2, n: 0, t: 0 }, // 老汤锅，见 shop/pot.js
    inn: { rooms: [], stays: 0, notes: [] },  // 二楼的客房、留言簿，见 places/inn.js
    menu: { off: {} },    // 从菜单上撤下的菜，见 shop/orders.js
    fests: {},            // 每个节一共玩过几次：节 -> 次数，见 village/fest.js
    wish: '',             // 七夕河灯上许的愿，明天应验
    boat: { loads: 0 },   // 货船满载过几次
    feast: { day: 0, theme: '' },      // 下一场（或刚办过的）鱼宴，见 shop/feast.js
    plaques: {},          // 鱼宴得的匾：主题 -> 1 铜 2 银 3 金
    shop: { wood: 0, stone: 0 },       // 今天已买的限量材料
    towns: each(() => ({ been: 0, last: 0, trade: false, heard: {}, open: {}, said: {}, seen: {}, bag: {}, miss: {}, best: {} })),      // 邻镇：去过几回、货郎捎不捎那边的料、问到了哪几样口味，见 places/town.js；后头几样见 places/outing.js
    flavor: each(() => ({})),          // 改良过的菜：镇 -> 菜 -> { star, add, cut }，见 shop/flavor.js
    branch: each(() => 0),             // 分店哪天开的，0 没开
    full: each(() => 60),              // 分店头几颗星算整价，见 shop/flavor.js
    bazaar: { sold: 0, told: 0, big: null, tokens: 0, tray: [], decor: {}, fish: {}, clothes: {}, wear: '', best: {}, shows: {}, rack: { day: 0, seen: [], own: [], wear: '', him: '' } },      // 大集：自家摊位一共卖了多少、彩头、摊上摆什么、换来的摆设、养的金鱼、衣裳、游艺最好成绩、看过的戏，见 places/bazaar.js
    sea: { got: {}, fed: {}, route: {}, notes: {}, trips: 0, best: { coins: 0, fish: 0 } },      // 出海：灯 -> 这一单每样收了几份、灯 -> 送到过几回、开了哪几条航线、漂流瓶里的条子 -> 哪天捞到、出过几趟、最好的一趟，见 places/sea.js
    bath: { name: '', day: 0, fame: 0, guests: 0, three: 0, eggs: 0, seen: {}, quiet: 0, left: '', crew: {}, dip: 0, met: {}, slip: [] },      // 温泉馆：门头上的名字、名声……每一项是什么见 places/bath.js 开头
    crew: { job: 'fish', sea: 'near', want: {}, off: {}, keep: 20, name: '', trips: 0, n: {}, found: 0, seen: {}, tale: {}, log: [], ask: null, dine: true },      // 雇人开的渔船，每一项是什么见 village/crew.js 开头
    run: G.Events.blank(),             // 稀罕的鱼汛：下一趟哪天来、见过哪几种，每一项是什么见 village/shoal.js 开头
    prize: G.Prize.blank(),            // 彩头铺「这一季」换走的，见 places/prize.js
    zhou: G.Zhou.blank(),              // 阿舟的衣裳、学里的东西，见 places/zhou.js
    album: G.Album.blank(),            // 相册，见 places/album.js
    together: G.Together.blank(),      // 和他一起出过哪几趟门、过过哪几个节，见 story/together.js
    hawk: G.Hawk.blank(),              // 叫铁蛋敲锣：上一回哪天、来了几位、卖了多少，见 shop/hawk.js
    stats: {
      abroad: 0,                       // 吃得惯的外地客人有几位
      served: 0, lost: 0, cookedTotal: 0, cooked: {}, caught: {}, harvests: 0, totalEarned: 0, bestDay: 0,
      earnedToday: 0, tipsToday: 0, servedToday: 0, lostToday: 0, caughtToday: 0,
    },
    quest: { index: 0, done: false, side: {}, pin: '', later: {} },      // 主线做到第几个；side 见识：1 做好了、2 领过了；pin 自己挑出来先做的那件
    tale: { from: 0, read: 0, said: {}, met: {}, news: '', hopes: {}, lit: false, home: 0, grade: 1 },      // 一年的故事，见 base/year.js、story/tale.js
    side: { free: 0, seen: {}, open: {}, news: '', came: 0, pick: {}, how: {}, box: 0, told: {} },      // 支线「十年前那场雨」讲到哪了，见 story/side.js
    flags: { reachedRiver: false, boat: false, told: 0, hopes: false, rested: false, coast: false, forage: {} },      // boat 看过货船要什么，coast 说过松手船不停，told 上次弹鱼宴告示是哪天，hopes 看过心愿单，rested 今晚睡得早，forage 头一回捡到过哪几样时令料
    settings: { sound: true, haptics: true, stick: 'left', zoom: 1, roof: true },      // stick 摇杆在哪边：left | right | off；zoom 画面放大几倍；roof 人在外头时显示整栋楼，false 是一直露着一楼
  });

  // ---- 派生数值 ----
  /** 一堆东西里有几条鱼。 */
  G.fishIn = (inv) => {
    let n = 0;
    for (const id of Object.keys(inv)) if (G.ITEMS[id] && G.ITEMS[id].kind === 'fish') n += inv[id];
    return n;
  };
  /** 家里的鱼篓装着几条。人在外头背着的不算，见 G.Town.fishes。 */
  G.fishCount = (s) => G.fishIn(s.inv);
  /** 有没有这张锦囊（G.PERKS 的 id）。 */
  G.has = (s, perk) => !!s.perks[perk];
  /** 眼下管着用的头一支签（G.CARDS 的 id），没有是空串。要问某一支管不管用，用 G.Cards.has。 */
  G.card = (s) => (G.Cards.live(s)[0] || { id: '' }).id;
  /** 一共放得下多少生鲜：几座仓库加在一起。 */
  G.fishCap = (s) => G.STORE_IDS.reduce((n, id) => n + G.BUILDINGS[id].cap[s.buildings[id]], 0) + (G.has(s, 'basket') ? 10 : 0);
  /** 有没有冰窖：鱼放过夜，第二天还算鲜的。 */
  G.cellar = (s) => G.STORE_IDS.some((id) => s.buildings[id] >= G.BUILDINGS[id].ice);
  G.tableCount = (s) => G.BUILDINGS.restaurant.tables[s.buildings.restaurant];
  G.priceBonus = (s) => G.BUILDINGS.restaurant.bonus[s.buildings.restaurant] + (G.has(s, 'menu') ? 0.08 : 0);
  /** 菜谱上的价钱；时令菜、节日菜、节气菜、稀罕的鱼做的菜、地里来的新菜跟着灶台长。 */
  G.basePrice = (s, id) => { const r = G.RECIPES[id], up = r.season || r.fest || r.term || r.town === 'run' ? G.SEASONAL : r.farm ? G.HOMELY : null; return r.price * (up ? up[s.buildings.stove] : 1); };
  /** 菜单上写的价，也是收的价。fresh 为真时不算吃腻，也不算今天爱点：别处的客人、明天的鱼宴用。 */
  G.menuPrice = (s, id, fresh) => {
    const more = G.priceBonus(s) + G.Cards.markup(s, id) + (s.daily.special === id ? 0.2 : 0) + G.Craft.markup(s, id) + G.Feast.markup(s, id)
      + Math.max(G.Year.markup(s, id) + G.Fest.markup(s) + (fresh ? 0 : G.Crowd.markup(s, id)), G.Terms.markup(s, id));      // 当季、许的愿、今天爱点，和节气比，取大的那边，不叠上去
    return Math.round(G.basePrice(s, id) * (1 + more) * (G.Feast.hot(s, id) ? G.Feast.TIMES : 1) * G.Cards.times(s, id) * (fresh ? 1 : 1 - G.stale(s, id)));
  };
  // 吃腻了：同一道菜一天卖过 STALE.free 份，往后每多一份便宜几成，第二天重新算
  G.STALE = { free: 10, step: 0.03, max: 0.45 };
  /** 这道菜的下一份要便宜几成（0–0.45）。鱼宴的主题菜、当天的节气菜不算：客人就是冲它来的。 */
  G.stale = (s, id) => (G.Feast.hot(s, id) || G.Terms.off(s, id) === 0 ? 0 : G.clamp(((s.daily.sold[id] || 0) - G.STALE.free + 1) * G.STALE.step, 0, G.STALE.max));
  /** 卖出去 n 份菜，记到今天的数上（例汤是自己盛的，不记）。刚卖到吃腻的份数，喊一声。 */
  G.sold = (s, id, n) => {
    const was = G.stale(s, id);
    s.daily.sold[id] = (s.daily.sold[id] || 0) + n;
    if (!was && G.stale(s, id)) G.bus.emit('dish:stale', { id, n: s.daily.sold[id] });
  };
  G.fame = (s) => G.BUILDINGS.restaurant.fame[s.buildings.restaurant];
  G.tool = (s) => G.TOOLS[s.buildings.workshop];
  G.stoveDef = (s) => G.STOVE[s.buildings.stove];
  G.stars = (s) => Math.min(5, 1 + Math.floor(s.rep / 20));

  // ---- 物品 ----
  /** 放进家里的鱼篓、柜子，不管满没满。 */
  G.stow = (s, id, n) => {
    s.inv[id] = (s.inv[id] || 0) + n;
    if (G.ITEMS[id].kind === 'fish') s.daily.fresh[id] = (s.daily.fresh[id] || 0) + n;
  };
  /**
   * 加入物品，返回实际加入的数量。人在外头时背在自己身上（G.Town.pack），回村才放进鱼篓。
   * 鱼受生鲜上限约束；over 为真时（鱼汛、大鱼）装得下。
   */
  G.addItem = (s, id, n, over) => {
    const pack = G.Town.away() ? G.Town.pack : null;
    let add = n;
    if (G.ITEMS[id].kind === 'fish' && !over) add = Math.max(0, Math.min(n, G.fishCap(s) - G.fishIn(pack || s.inv)));
    if (add > 0) { if (pack) pack[id] = (pack[id] || 0) + add; else G.stow(s, id, add); }
    return add;
  };
  G.hasItems = (s, needs, times) => {
    const k = times == null ? 1 : times;
    for (const id of Object.keys(needs)) if ((s.inv[id] || 0) < needs[id] * k) return false;
    return true;
  };
  G.takeItems = (s, needs, times) => {
    const k = times == null ? 1 : times;
    if (!G.hasItems(s, needs, k)) return false;
    for (const id of Object.keys(needs)) {
      const n = needs[id] * k;
      if (!n) continue;                 // 一件也不用出的不碰：家里从没有过的料，减出来不是个数
      s.inv[id] -= n;
      if (s.daily.fresh[id]) s.daily.fresh[id] = Math.max(0, s.daily.fresh[id] - n);
    }
    return true;
  };

  // ---- 资源 ----
  /** isIncome 为真时记入营业收入（当日与累计）。 */
  G.addCoins = (s, n, isIncome) => {
    s.coins += n;
    if (isIncome && n > 0) { s.stats.earnedToday += n; s.stats.totalEarned += n; }
  };
  G.canAfford = (s, c) => s.coins >= (c.coins || 0) && s.wood >= (c.wood || 0) && s.stone >= (c.stone || 0);
  G.spend = (s, c) => {
    if (!G.canAfford(s, c)) return false;
    s.coins -= c.coins || 0;
    s.wood -= c.wood || 0;
    s.stone -= c.stone || 0;
    return true;
  };
  G.addRep = (s, delta) => { s.rep = G.clamp(s.rep + delta * (delta > 0 && G.Cards.has(s, 'scent') ? 2 : 1), 0, 100); };

  // ---- 序列化 ----
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const clone = (v) => JSON.parse(JSON.stringify(v));

  /** 用默认值补齐缺失或类型不对的字段，已有数据保留。 */
  function fill(target, defaults) {
    for (const k of Object.keys(defaults)) {
      const d = defaults[k];
      const t = target[k];
      if (t === undefined) target[k] = clone(d);
      else if (isObj(d)) { if (isObj(t)) fill(t, d); else target[k] = clone(d); }
      else if (Array.isArray(d)) { if (!Array.isArray(t)) target[k] = clone(d); }
      else if (typeof d === 'number') { if (typeof t !== 'number' || !isFinite(t)) target[k] = d; }
      else if (typeof d === 'boolean') { if (typeof t !== 'boolean') target[k] = d; }
    }
    return target;
  }

  /** 写成存档文件里的那段字。要写成字的只走这一条路：文件里楼的级数是老号，见 levels.js；身上、相片里的新衣裳给旧页面留了底，见 places/bazaar.js 的 Z.pack、places/album.js 的 A.pack。 */
  G.serialize = (s) => JSON.stringify(G.Levels.pack(G.Bazaar.pack(G.Album.pack(s))));

  /** 解析存档；坏数据返回 null。旧版本或缺字段的存档补齐后可继续用。 */
  G.deserialize = (json) => {
    let data;
    try { data = JSON.parse(json); } catch (e) { return null; }
    if (!isObj(data) || typeof data.v !== 'number') return null;
    if (!(data.day > 1)) data.news = G.NEWS; else if (data.news == null) data.news = 1;      // 头一天的什么都是新的，不用说；1 是还不记这个的时候玩过来的
    const before = data.side == null;                          // 还没有支线的时候存的：盖什么都不用等故事
    const self = data.taught == null;                          // 厨师还不用教的时候存的：做过的都算教过
    const early = data.gate == null && data.day > 1;           // 2.0 以前存的：自动的东西不用等日子，签从今天攒起，先送两支
    const small = isObj(data.home) && data.home.fix == null;   // 小屋还没这么宽的时候存的
    const whole = !isObj(data.full);                           // 分店一颗星都是整价的时候存的
    if (isObj(data.home) && data.home.way == null) G.Decor.recast(data.home.put);      // 家具只会左右对翻的时候存的
    oldSite(data);
    fill(data, G.newState());
    if (before && data.buildings.restaurant > 1) data.side.free = 1;
    if (early) { data.gate.free = 1; data.lots = 2; }
    if (small && data.buildings.cottage > 4) data.home.fix.seaview = [14, 0];      // 那时候落地窗开在这儿，家具都照着它摆的
    G.Levels.unpack(data);                                     // 往下楼的级数都是新号
    if (self) for (const id of Object.keys(data.stats.cooked)) if (data.stats.cooked[id] > 0) data.taught[id] = 1;
    data.v = G.SAVE_VERSION;
    // 旧版的首单礼物（鱼篓扩容、菜价加成）就是现在的两张锦囊
    if (data.perk === 'basket' || data.perk === 'menu') {
      data.perks[data.perk] = 1;
      data.draws = Math.max(1, data.draws);
    }
    data.perk = '';
    rename(data);
    G.Flavor.clean(data, whole);
    G.Terms.clean(data);
    G.Farm.clean(data);
    G.Decor.clean(data);
    G.Bazaar.unpack(data);
    G.Bath.clean(data);
    G.Crew.clean(data);
    for (const m of [G.Prize, G.Zhou, G.Album, G.Together, G.Events, G.Hawk, G.Bazaar]) m.clean(data);
    return data;
  };
  /** 2.0 以前一次只盖一处，记在 construction 里：搬成 sites 里的一条，工期照旧。坏的就不要了。 */
  function oldSite(data) {
    const c = data.construction, ok = isObj(c) && G.BUILDING_IDS.includes(c.id) && [c.toLevel, c.hoursLeft, c.hoursTotal].every(Number.isFinite);
    if (!Array.isArray(data.sites)) data.sites = ok ? [{ id: c.id, toLevel: c.toLevel, hoursLeft: c.hoursLeft, hoursTotal: c.hoursTotal }] : [];
    delete data.construction;
  }
  /** 熟客「渔夫阿舟」后来改叫老周，交情照旧；叫阿舟的居民也换个名字，免得和出门赶考的那位弄混。 */
  function rename(s) {
    const OLD = '渔夫阿舟', now = G.Story.FATHER;
    for (const o of [s.regulars, s.story]) if (o[OLD] != null) { o[now] = Math.max(o[now] || 0, o[OLD]); delete o[OLD]; }
    for (const r of s.residents) {
      if (r.name !== G.Story.HIM) continue;
      r.name = G.NAMES.find((n) => !s.residents.some((q) => q.name === n)) || G.NAMES[0];
    }
  }

  // ---- 空白档 ----
  /** 两份纯数据内容是否相同（不看键的先后）。 */
  function same(a, b) {
    if (isObj(a) && isObj(b)) {
      const ka = Object.keys(a);
      return ka.length === Object.keys(b).length && ka.every((k) => k in b && same(a[k], b[k]));
    }
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
    return a === b;
  }
  /** 只留数量不是 0 的条目。 */
  function held(o) {
    const out = {};
    for (const k of Object.keys(o)) if (o[k]) out[k] = o[k];
    return out;
  }

  /**
   * 还没真正玩过：除了时钟、走动留下的痕迹（任务提示、砍了几下的树）和设置，
   * 和刚开的一局没有区别。这样的存档不值得写到云端，云端有这么一份也不值得问玩家。
   * 没在下面点名的字段一律要求和开局相同：宁可多问一句，也不把进度当成空白。
   */
  G.isBlank = (s) => {
    if (!isObj(s) || !isObj(s.quest) || !isObj(s.stove) || !isObj(s.inv) || !isObj(s.dishes) || !isObj(s.daily)) return false;
    const n = G.newState();
    const idle = Array.isArray(s.stove.queue) && !s.stove.queue.length
      && Array.isArray(s.stove.slots) && s.stove.slots.every((x) => !x);
    const c = Object.assign({}, s, {
      v: n.v, savedAt: n.savedAt, clock: n.clock, open: n.open,
      flags: n.flags, settings: n.settings, nodes: n.nodes, garden: n.garden, shop: n.shop, tale: n.tale,      // 在屋里醒来、读过信，都不算
      quest: Object.assign({}, s.quest, { done: n.quest.done }),
      stove: idle ? n.stove : s.stove,
      inv: held(s.inv), dishes: held(s.dishes),
      daily: Object.assign({}, s.daily, { fired: n.daily.fired, bazaar: Object.assign({}, s.daily.bazaar, { want: n.daily.bazaar.want }) }),      // 鱼汛、馋猫到点自己会来；大集今天收什么，一问就定下
    });
    return same(c, n);
  };
})(globalThis.G = globalThis.G || {});
