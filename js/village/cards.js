// 抽签：签是挣来的（新鲜事、过节、得金匾、食单、见识、小馆升级……），攒着随时抽。抽一支摆三张、选一张，多数管上两三天，几支能一起管用。不依赖 DOM。
// state.lots 手里几支。state.cards = { bag 洗牌袋里还没发的, gone 刚发过的几张, offer 正摆着的三张, swap 这回换过没有, seen 签 -> 1 摆出来过 | 2 抽过,
//   on 签 -> 管用到第几天, left 签 -> 还剩几回, only 独沽一味是哪道菜, last 上回得签是第几天, more 往后抽签一共还能多摆几张 }
// 做成了事才有，学《星露谷》的特别订单；三选一学《PlateUp!》隔几天挑一回；发牌用洗牌袋：没见过的先出，整袋发完才重洗。
(function (G) {
  'use strict';

  const C = (G.Cards = {});
  const SHOW = 3, MOST = 5;        // 一回摆几张；并进来的多，最多摆几张
  const NIGHT = 20;                // 几点以后抽的从明天算起，今晚白送
  const KEEP = 9;                  // 重洗的时候，刚发过的这么几张先不放回去
  const EVERY = 4;                 // 见识做成几件得一支
  const GAP = 2;                   // 挣来的签最快几天进一支：过年那几天天天过节，不拦着就又成了每天一抽

  const canBuild = (s) => Object.keys(s.buildings).some((id) => G.Building.nextCost(s, id));
  /** 菜单上最贵的那道；做出来过的优先，免得挑中一道从没做成的。 */
  function dearest(s) {
    const menu = G.Orders.menu(s).filter((id) => !G.Events.only(id)), made = menu.filter((id) => s.stats.cooked[id] > 0);
    return (made.length ? made : menu).sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a))[0] || '';
  }
  /** 一箱料：手上做得出的最值钱的三道菜，各够做四份；今天有节气菜，再添四份它的料。 */
  function box(s) {
    const best = G.RECIPE_ORDER.filter((id) => !G.RECIPES[id].term && !G.Events.only(id) && G.serves(id) === 1 && G.Cooking.unlocked(s, id))
      .sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a)).slice(0, 3);
    const got = {};
    for (const id of best.concat(G.Terms.now(s) || [])) for (const it of Object.keys(G.RECIPES[id].needs)) got[it] = (got[it] || 0) + 4 * G.RECIPES[id].needs[it];
    return got;
  }

  /**
   * days 管几天、count 管几回（unit 是量词）、now(s, out) 当场见效，三样占一样。
   * when(s) 用得上才发；begin(s) 管用的每天早上、还有抽到的时候做一下；by 几点以前抽，今天才算一天；line 是签上那句话。
   */
  G.CARDS = {
    run: { name: '鱼信', days: 2, get desc() { return G.state && G.Events.rare(G.state) ? '稀罕的鱼汛更容易来' : '鱼汛每天多来一趟，鱼也更多'; }, icon: 'wave', line: '河神捎话：近日有货' },
    giant: { name: '大物', days: 3, desc: '大个头的鱼多两倍', icon: 'carp', line: '今日出门，宜带大桶' },
    critic: { name: '食评家', days: 2, desc: '美食家常来，爱吃完美菜', icon: 'star', line: '有贵客，嘴刁，钱多' },
    night: { name: '夜市', days: 2, desc: '17 点以后客人多七成', icon: 'moon', line: '天黑好办事，先办肚子' },
    simple: { name: '家常', days: 2, desc: '一档菜卖贵三成', icon: 'grilled_fish', line: '粗茶淡饭，今天涨价' },
    fine: { name: '宴席', days: 2, desc: '三档以上的菜卖贵三成', icon: 'steamed_bass', line: '摆得开桌，就端得起价', when: (s) => s.buildings.stove >= 3 },
    crew: { name: '帮厨', days: 3, desc: '雇员快三成，工钱减半', icon: 'people', line: '众人拾柴，老板省钱', when: (s) => s.residents.some((r) => r.job) },
    harvest: { name: '丰收', days: 2, desc: '砍树采石收菜都得双份', icon: 'wood', line: '一斧子下去，两份到手' },
    tour: { name: '旅行团', days: 2, desc: '中午傍晚各来一队客人', icon: 'bag', line: '举小旗的那位，朝你来了' },
    wish: { name: '点菜', days: 2, desc: '点名的客人多，多付一倍', icon: 'heart', line: '有人赶了三天路，就为这口' },
    lamp: { name: '灯会', days: 2, desc: '渔火涨得快一倍', icon: 'open', line: '灯火可亲，灯油也可亲' },
    steady: { name: '好手气', days: 2, desc: '掌勺的金色区更宽', icon: 'pan', line: '今天这口锅，听你的' },
    tide: { name: '大潮', days: 2, desc: '沙滩上的蟹贝多一倍', icon: 'crab', line: '潮水退了，别光顾着看' },
    back: { name: '回头客', count: 10, unit: '位', desc: '接下来 10 位客人付双倍', icon: 'lot_back', line: '上回没吃够，这回补上' },
    praise: { name: '眉开眼笑', days: 2, desc: '小费多一倍', icon: 'lot_praise', line: '笑一笑，碗底压着银角子' },
    blaze: { name: '急火', days: 2, desc: '慢煮快一半，一锅多下 3 份', icon: 'lot_blaze', line: '灶王爷今天也赶时间' },
    calm: { name: '慢慢来', days: 2, desc: '客人多等四成时间', icon: 'lot_calm', line: '好饭不怕晚，客人自己说的' },
    wind: { name: '脚底生风', days: 3, desc: '走路快两成半', icon: 'lot_wind', line: '鞋底抹了二两油' },
    full: { name: '满堂彩', days: 2, desc: '客人多四成', icon: 'lot_full', line: '门槛要不要先包层铁皮' },
    divine: { name: '神来之锅', count: 6, unit: '锅', desc: '接下来 6 锅，锅锅完美', icon: 'lot_divine', line: '闭着眼睛也翻得起来' },
    sale: { name: '货郎让利', days: 2, desc: '货郎的东西都半价', icon: 'lot_sale', line: '货郎今天算错了账' },
    ground: { name: '吉日动土', days: 2, desc: '这几天开工，工期减半', icon: 'lot_ground', line: '宜动土，宜上梁，宜偷懒', when: canBuild },
    timber: { name: '木匠还情', count: 1, unit: '处', desc: '下一处开工，便宜四分之一', icon: 'lot_timber', line: '木匠欠你一顿饭，来还了', when: canBuild },
    pie: {
      name: '天上掉馅饼', desc: '当场得一大箱好料', icon: 'lot_pie', line: '抬头看看，真是馅饼',
      now: (s, out) => { out.got = box(s); for (const it of Object.keys(out.got)) G.addItem(s, it, out.got[it], true); },
    },
    cage: { name: '满笼', days: 2, desc: '鱼笼和机器都快一倍', icon: 'lot_cage', line: '鱼排着队往里钻' },
    lampoil: {
      name: '一壶灯油', desc: '渔火当场攒满', icon: 'lot_lampoil', line: '半壶点灯，半壶壮胆', when: (s) => s.glow < 70,
      now: (s) => { if (s.glow < 100) { s.glow = 100; G.bus.emit('glow:full'); } },
    },
    fortune: { name: '财神到', days: 3, desc: '饭钱多一成半', icon: 'lot_fortune', line: '财神路过，进来坐坐' },
    master: { name: '名师', days: 3, desc: '教帮手练手艺，半价', icon: 'lot_master', line: '师傅领进门，学费打对折', when: (s) => s.residents.some((r) => G.Residents.trainCost(r)) },
    dear: { name: '鱼价涨', days: 2, desc: '收货摊收鱼，全按急收的价', icon: 'lot_dear', line: '城里在办喜事，要鱼', when: (s) => s.buildings.bazaar > 0 },
    rain: {
      name: '及时雨', desc: '菜园再熟一茬，地里浇透，都长一截', icon: 'lot_rain', line: '一场小雨，地里全醒了', when: (s) => s.buildings.garden > 0 || G.Farm.open(s),
      now: (s) => { if (s.buildings.garden) { G.Building.harvestGarden(s); s.garden.ripe = true; } s.daily.picked = {}; G.Farm.rain(s); },
    },
    more: { name: '一锅多出', days: 2, desc: '亲手做，每锅多得一份', icon: 'lot_more', line: '锅底还藏着一份' },
    cheap: { name: '薄利多销', days: 2, desc: '便宜一成半，客人多五成', icon: 'lot_cheap', line: '便宜一点点，热闹一大片' },
    rare: { name: '奇货可居', days: 2, desc: '贵四分之一，客人少些', icon: 'lot_rare', line: '卖得贵，才有人问为什么' },
    dawn: { name: '早市', days: 2, by: 11, desc: '午市早开一个钟头', icon: 'lot_dawn', line: '早起的鸟儿有饭吃', begin: (s) => { s.daily.early = 1; } },
    supper: { name: '夜宵', days: 2, by: 22, desc: '晚市晚收一个钟头', icon: 'lot_supper', line: '月亮出来，肚子又饿了', begin: (s) => { s.daily.late = 1; } },
    only: {
      name: '独沽一味', days: 2, desc: '最贵的那道菜，卖贵六成', icon: 'lot_only', line: '一招鲜，吃遍天', when: (s) => G.Orders.menu(s).length > 1,
      begin: (s) => { if (!G.Orders.menu(s).includes(s.cards.only)) s.cards.only = dearest(s); },
    },
    wit: { name: '开窍', days: 3, desc: '掌勺攒手艺，快一倍', icon: 'lot_wit', line: '忽然就懂了火候' },
    scent: { name: '十里飘香', days: 3, desc: '口碑涨得快一倍', icon: 'lot_scent', line: '风把香味送过了河', when: (s) => s.rep < 90 },
    luck: {
      name: '大吉', desc: '另外两支签一起生效', icon: 'lot_luck', line: '上上签，一支顶两支',
      now: (s, out) => { for (const id of deal(s, 2, ['luck'])) { out.with.push(id); start(s, id, out); } },
    },
  };
  const IDS = Object.keys(G.CARDS);
  /** 头一回抽只摆这几张：好处马上看得出来。 */
  C.FIRST = ['full', 'praise', 'wind', 'back', 'simple', 'run', 'calm'];

  // ---------- 发牌 ----------

  /** 发 n 张：没见过的先出，都见过了就从袋里摸；袋子空了整副重洗。not 里的、眼下管着用的、用不上的不发。 */
  function deal(s, n, not) {
    const c = s.cards, out = [], met = Object.keys(c.seen);
    let first = met.length <= MOST && !met.some((id) => c.seen[id] === 2);
    const ok = (id) => !out.includes(id) && !not.includes(id) && !C.has(s, id) && (!G.CARDS[id].when || G.CARDS[id].when(s)) && (!first || C.FIRST.includes(id));
    for (let wash = 0; out.length < n && wash < 3;) {
      const fresh = IDS.filter((id) => !c.seen[id] && ok(id)), pool = fresh.length ? fresh : c.bag.filter(ok);
      if (!pool.length && first) { first = false; continue; }
      if (!pool.length) { c.bag = IDS.filter((id) => wash || !c.gone.includes(id)); wash++; continue; }      // 头一遍重洗先留着刚发过的，还不够才全放回去
      const id = G.pick(pool);
      out.push(id);
      c.bag = c.bag.filter((q) => q !== id);
      c.gone = c.gone.concat(id).slice(-KEEP);
      c.seen[id] = c.seen[id] || 1;
    }
    return out;
  }

  /** 正摆着的几张；手里没有签是空的。摆出来就记进存档，刷新页面也换不了。 */
  C.offer = (s) => {
    const c = s.cards;
    if (s.lots <= 0) return [];
    if (!c.offer.length || c.offer.some((id) => !G.CARDS[id])) {
      const k = Math.min(MOST - SHOW, c.more);
      c.more -= k;
      c.offer = deal(s, SHOW + k, []);
      c.swap = 0;
    }
    return c.offer;
  };
  /** 都不中意，换一批：一支签只能换一回。 */
  C.swap = (s) => {
    const c = s.cards;
    if (!C.offer(s).length || c.swap) return false;
    c.offer = deal(s, c.offer.length, c.offer);
    c.swap = 1;
    return true;
  };

  const counts = (s, id) => s.clock < (G.CARDS[id].by || NIGHT);      // 现在抽，今天算不算一天
  const days = (s, id) => G.CARDS[id].days + (G.has(s, 'luck') ? 1 : 0);
  /** 一支签开始管用。 */
  function start(s, id, out) {
    const c = s.cards, q = G.CARDS[id];
    c.seen[id] = 2;
    if (q.days) c.on[id] = C.until(s, id);
    if (q.count) c.left[id] = q.count;
    if (q.begin && (!q.by || counts(s, id))) q.begin(s);
    if (q.now) q.now(s, out);
  }
  /** 选一张，用掉一支签。发 card:chosen { id, got 当场得的料, with 大吉带出来的两支 }。 */
  C.choose = (s, id) => {
    if (!C.offer(s).includes(id)) return false;
    s.lots--;
    s.cards.offer = [];
    s.cards.swap = 0;
    const out = { id, got: {}, with: [] };
    start(s, id, out);
    G.bus.emit('card:chosen', out);
    return true;
  };

  // ---------- 管多久 ----------

  /** 这支签眼下管不管用。daily.plan 是旧版当天抽的那一支。 */
  C.has = (s, id) => s.cards.on[id] >= s.day || s.cards.left[id] > 0 || s.daily.plan === id;
  /** 现在抽，管用到第几天。 */
  C.until = (s, id) => s.day + days(s, id) - (counts(s, id) ? 1 : 0);
  /** 现在抽管多久，写给人看。 */
  C.lasts = (s, id) => {
    const q = G.CARDS[id];
    return q.now ? '当场见效' : q.count ? '用完为止' : `管 ${days(s, id)} 天，到第 ${C.until(s, id)} 天`;
  };
  /** 眼下管着用的：[{ id, text 还管多久 }]。 */
  C.live = (s) => IDS.filter((id) => C.has(s, id)).map((id) => {
    const c = s.cards, q = G.CARDS[id], left = (c.on[id] || s.day) - s.day;
    return { id, text: q.count ? `还有 ${c.left[id]} ${q.unit}` : left > 1 ? `管到第 ${c.on[id]} 天` : left ? '管到明天' : '今天最后一天' };
  });
  /** 用掉一回；没有就返回 false。 */
  C.use = (s, id) => {
    const left = s.cards.left;
    if (!(left[id] > 0)) return false;
    if (!--left[id]) delete left[id];
    return true;
  };
  /** 每天早上：过期的收走，早市夜宵接着算。存档时会拿一份副本先走一遍，只许改传进来的 s。 */
  C.morning = (s) => {
    const c = s.cards;
    for (const id of Object.keys(c.on)) if (c.on[id] < s.day) delete c.on[id];
    if (!C.has(s, 'only')) c.only = '';
    for (const id of IDS) if (G.CARDS[id].begin && C.has(s, id)) G.CARDS[id].begin(s);
  };
  /** 册子：每种签见过没有、抽过没有。 */
  C.album = (s) => IDS.map((id) => ({ id, seen: !!s.cards.seen[id], drawn: s.cards.seen[id] === 2 }));

  // ---------- 签从哪来 ----------

  const say = (s, evt, p) => { if (s === G.state) G.bus.emit(evt, p); };      // 存档用的副本不出声
  /** 当场给 n 支签，why 是哪来的。 */
  C.add = (s, n, why) => {
    s.lots += n;
    s.cards.last = s.day;
    say(s, 'lots:got', { n, total: s.lots, why: why || '' });
  };
  /** 挣来 n 支：昨天今天都没得过，就进签筒一支；隔得太近的并进下一支，下回多摆一张。 */
  C.earn = (s, n, why) => {
    for (let i = 0; i < n; i++) {
      if (s.day - s.cards.last >= GAP) { C.add(s, 1, why); continue; }
      s.cards.more++;
      say(s, 'lots:more', { more: s.cards.more, why: why || '' });
    }
  };

  /** 见识做成几件了，没领的也算。 */
  const errands = (s) => G.ERRANDS.filter((e) => s.quest.side[e.id]).length;
  const SAME = { pick: 1, wish: 1 };                   // 抽红包、放河灯没有好坏，人人一样
  const HOOKS = [
    ['fest:done', (e) => { if (e.first) C.earn(G.state, e.grade === 2 && !SAME[G.FESTS[e.id].kind] ? 2 : 1, G.FESTS[e.id].name); }],
    ['feast:medal', (e) => { if (e.medal === 3) C.earn(G.state, 1, '鱼宴金匾'); }],
    ['build:done', (e) => { if (e.id === 'restaurant') C.earn(G.state, 1, `小馆升到 ${e.level} 级`); }],
    ['quest:done', (e) => {
      const n = e.index === -1 ? errands(G.state) : 0;
      if (n && n % EVERY === 0) C.earn(G.state, 1, `见识做成 ${n} 件`);
    }],
  ];
  /** 挂到事件上：重开一局、读档，都只挂一遍。 */
  C.init = () => { for (const [evt, fn] of HOOKS) { G.bus.off(evt, fn); G.bus.on(evt, fn); } };
  /** 往后还能从哪儿得，各差多少，写给人看：[{ id, text, fest 哪个节 }]。做到头的不列。 */
  C.ways = (s) => {
    const out = [], add = (id, text, fest) => out.push({ id, text, fest: fest || '' });
    const at = (day) => { const f = G.Year.fest(s, day); return f && G.FESTS[f.id] ? f.id : ''; };
    if (G.Year.of(s)) {
      let to = G.Fest.played(s) ? 1 : 0;
      while (!at(s.day + to)) to++;
      const id = at(s.day + to), name = G.FESTS[id].name;
      add('fest', to ? `${name}，还有 ${to} 天` : `今天就是${name}`, id);
    }
    add('feast', G.Feast.today(s) ? '今天开宴，要得金匾' : `第 ${G.Feast.nextDay(s.day)} 天开宴，要得金匾`);
    const more = (n, every, all) => { const k = every - (n % every); return n + k <= all ? k : 0; };      // 还差几个；剩下的凑不满就是 0
    const stamps = more(G.Terms.count(s), G.Terms.EVERY, G.Terms.list.length), jobs = more(errands(s), EVERY, G.ERRANDS.length), lv = s.buildings.restaurant;
    if (stamps) add('term', `再盖 ${stamps} 个戳`);
    if (jobs) add('errand', `再做成 ${jobs} 件`);
    if (lv < G.BUILDINGS.restaurant.max) add('build', `升到 ${lv + 1} 级`);
    return out;
  };

  // ---------- 各处来问（签和锦囊一起算好） ----------

  const up = (s, id, k) => (C.has(s, id) ? k : 1), own = (s, id, k) => (G.has(s, id) ? k : 1);
  /** 客人多几成：几支签乘在一起。clock 是几点。 */
  C.crowd = (s, clock) => (clock >= 17 ? up(s, 'night', 1.7) : 1) * up(s, 'full', 1.4) * up(s, 'cheap', 1.5) * up(s, 'rare', 0.85);
  /** 这道菜卖贵几成，和别处的加价加在一起。 */
  C.markup = (s, id) => {
    const r = G.RECIPES[id];
    return (r.tier === 1 && C.has(s, 'simple') ? 0.3 : 0) + (r.tier >= 3 && C.has(s, 'fine') ? 0.3 : 0) + ((r.season || r.fest || r.term) && G.has(s, 'almanac') ? 0.15 : 0);
  };
  /** 整张菜单涨跌、独沽一味：最后再乘上去。 */
  C.times = (s, id) => up(s, 'cheap', 0.85) * up(s, 'rare', 1.25) * (s.cards.only === id ? up(s, 'only', 1.6) : 1);
  /** 这位客人的饭钱几倍：回头客翻倍（大胃王连吃几道算一位），财神到多一成半。 */
  C.pay = (s, c) => {
    if (c.back == null) c.back = !c.home && C.use(s, 'back');
    return (c.back ? 2 : 1) * up(s, 'fortune', 1.15);
  };
  /** 小费几倍。 */
  C.tip = (s) => up(s, 'praise', 2) * own(s, 'smile', 1.3);
  /** 鱼笼、机器快几倍。 */
  C.haul = (s) => up(s, 'cage', 2) * own(s, 'mesh', 1.3);
  /** 盖楼的花费：木匠还情便宜四分之一，吉日动土工期减半，好工头再短两成。cost 是价目表上的，不改它。 */
  C.cost = (s, cost) => {
    const k = up(s, 'timber', 0.75), h = up(s, 'ground', 0.5) * own(s, 'foreman', 0.8);
    return k * h === 1 ? cost : Object.assign({}, cost, { coins: Math.ceil(cost.coins * k), wood: Math.ceil(cost.wood * k), stone: Math.ceil(cost.stone * k), hours: cost.hours * h });
  };
})(globalThis.G = globalThis.G || {});
