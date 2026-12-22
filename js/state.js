// 游戏状态：开局、派生数值、物品与资源增减、序列化、空白档判定。不依赖 DOM。
(function (G) {
  'use strict';

  G.SAVE_VERSION = 1;

  /** 只管一天的经营数据：每天早上换新的。 */
  G.newDaily = (day) => ({
    plan: '',                // 今天抽到的签（G.CARDS 的 id）
    cards: [],               // 今早摆出来的三张签
    weather: day === 1 ? '和风' : day % 2 ? '晴天' : '小雨',
    special: '', fresh: {}, premium: {}, sales: {},
    fired: {},               // 今天已经来过的事：鱼汛、馋猫、旅行团……（时间自己走也会变）
    perfect: 0, combo: 0,    // 完美出锅几次、最高连上几单
    big: { sp: '', cm: 0 },  // 今天最大的鱼
    boat: { list: [], swaps: 1, gone: false },     // 今天的货船，见 boat.js
    medal: 0,                // 今天的鱼宴得到第几块匾
    book: { list: [], pick: -1, left: 0, got: 0, state: '', told: false },      // 早上桌上的条子，见 booking.js
    rested: false,           // 昨晚睡得足，见 home.js
  });

  G.newState = () => ({
    v: G.SAVE_VERSION,
    savedAt: 0,
    day: 1,
    lantern: 'gold',
    perk: '',             // 旧版的首单奖励；读档时换成 perks
    perks: {},            // 锦囊，永久生效：id -> 1
    draws: 0,             // 抽过几次锦囊
    bonusDraws: 0,        // 熟客送的额外抽取次数
    draft: [],            // 正摆在面前的三张锦囊（存下来，刷新也不会变）
    regulars: {},         // 熟客 -> 来过几次
    story: {},            // 熟客 -> 讲过几段心事
    known: {},            // 试出来（或学来）的隐藏菜
    tried: {},            // 试菜时试过的组合
    records: {},          // 每种鱼抓到过的最大个头（厘米）
    craft: {},            // 每道菜的手艺点数，见 craft.js
    forte: {},            // 拿手菜选的路子
    glow: 0,              // 渔火槽 0–100
    cat: { fed: 0, home: false },
    lastCard: '',         // 昨天选的签，今天不再摆
    daily: G.newDaily(1),
    clock: G.DAY_START,
    coins: 30,
    wood: 0,
    stone: 0,
    inv: {},        // 生鲜与配菜
    dishes: {},     // 出餐台上的成品
    fine: {},       // 其中有几份是完美的
    buildings: { restaurant: 1, stove: 1, workshop: 0, house1: 0, house2: 0, house3: 0, house4: 0, garden: 0, storage: 0, pier: 0 },
    construction: null,   // { id, toLevel, hoursLeft, hoursTotal }
    residents: [],        // { id, name, look, house, job }
    nextResidentId: 1,
    rep: G.REP.start,
    open: false,
    stove: { queue: [], slots: [] },
    nodes: { trees: {}, rocks: {} },   // 今天各棵树、各块石头被敲了几下
    garden: { ripe: false },
    trap: { hauls: 0, t: 0, fish: {} },       // 鱼笼，见 trap.js
    pot: { got: false, line: 2, n: 0, t: 0 }, // 老汤锅，见 pot.js
    menu: { off: {} },    // 从菜单上撤下的菜，见 orders.js
    boat: { loads: 0 },   // 货船满载过几次
    feast: { day: 0, theme: '' },      // 下一场（或刚办过的）鱼宴，见 feast.js
    plaques: {},          // 鱼宴得的匾：主题 -> 1 铜 2 银 3 金
    shop: { wood: 0, stone: 0 },       // 今天已买的限量材料
    stats: {
      served: 0, lost: 0, cookedTotal: 0, cooked: {}, caught: {}, harvests: 0, totalEarned: 0, bestDay: 0,
      earnedToday: 0, tipsToday: 0, servedToday: 0, lostToday: 0, caughtToday: 0,
    },
    quest: { index: 0, done: false },
    tale: { from: 0, read: 0, said: {}, met: {}, news: '', hopes: {}, lit: false, home: 0, grade: 1 },      // 一年的故事，见 year.js、tale.js
    flags: { reachedRiver: false, trout: false, boat: false, told: 0, hopes: false, rested: false },      // boat 看过货船要什么，told 上次弹鱼宴告示是哪天，hopes 看过心愿单，rested 今晚睡得早
    settings: { sound: true, haptics: true },
  });

  // ---- 派生数值 ----
  G.fishCount = (s) => {
    let n = 0;
    for (const id of Object.keys(s.inv)) if (G.ITEMS[id] && G.ITEMS[id].kind === 'fish') n += s.inv[id];
    return n;
  };
  /** 有没有这张锦囊（G.PERKS 的 id）。 */
  G.has = (s, perk) => !!s.perks[perk];
  /** 今天抽到的签（G.CARDS 的 id），没抽是空串。 */
  G.card = (s) => s.daily.plan;
  G.fishCap = (s) => G.BUILDINGS.storage.cap[s.buildings.storage] + (G.has(s, 'basket') ? 10 : 0);
  G.tableCount = (s) => G.BUILDINGS.restaurant.tables[s.buildings.restaurant];
  G.priceBonus = (s) => G.BUILDINGS.restaurant.bonus[s.buildings.restaurant] + (G.has(s, 'menu') ? 0.08 : 0);
  G.menuPrice = (s, id) => {
    const r = G.RECIPES[id], card = G.card(s);
    const bonus = card === 'simple' && r.tier === 1 ? 0.25 : card === 'fine' && r.tier >= 3 ? 0.2 : 0;
    const more = G.priceBonus(s) + bonus + (s.daily.special === id ? 0.2 : 0) + G.Craft.markup(s, id) + G.Feast.markup(s, id) + G.Year.markup(s, id);
    return Math.round(r.price * (1 + more) * (G.Feast.hot(s, id) ? G.Feast.TIMES : 1));
  };
  G.fame = (s) => G.BUILDINGS.restaurant.fame[s.buildings.restaurant];
  G.tool = (s) => G.TOOLS[s.buildings.workshop];
  G.stoveDef = (s) => G.STOVE[s.buildings.stove];
  G.stars = (s) => Math.min(5, 1 + Math.floor(s.rep / 20));

  // ---- 物品 ----
  /** 加入物品，返回实际加入的数量。鱼受生鲜上限约束；over 为真时（鱼汛、大鱼）装得下。 */
  G.addItem = (s, id, n, over) => {
    let add = n;
    if (G.ITEMS[id].kind === 'fish' && !over) add = Math.max(0, Math.min(n, G.fishCap(s) - G.fishCount(s)));
    if (add > 0) s.inv[id] = (s.inv[id] || 0) + add;
    if (add > 0 && G.ITEMS[id].kind === 'fish') {
      const fresh = s.daily.fresh;
      fresh[id] = (fresh[id] || 0) + add;
    }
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
      s.inv[id] -= needs[id] * k;
      if (s.daily.fresh[id]) s.daily.fresh[id] = Math.max(0, s.daily.fresh[id] - needs[id] * k);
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
  G.addRep = (s, delta) => { s.rep = G.clamp(s.rep + delta, 0, 100); };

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

  G.serialize = (s) => JSON.stringify(s);

  /** 解析存档；坏数据返回 null。旧版本或缺字段的存档补齐后可继续用。 */
  G.deserialize = (json) => {
    let data;
    try { data = JSON.parse(json); } catch (e) { return null; }
    if (!isObj(data) || typeof data.v !== 'number') return null;
    fill(data, G.newState());
    data.v = G.SAVE_VERSION;
    // 旧版的首单礼物（鱼篓扩容、菜价加成）就是现在的两张锦囊
    if (data.perk === 'basket' || data.perk === 'menu') {
      data.perks[data.perk] = 1;
      data.draws = Math.max(1, data.draws);
    }
    data.perk = '';
    rename(data);
    return data;
  };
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
      daily: Object.assign({}, s.daily, { fired: n.daily.fired }),      // 鱼汛、馋猫到点自己会来
    });
    return same(c, n);
  };
})(globalThis.G = globalThis.G || {});
