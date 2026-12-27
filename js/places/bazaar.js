// 海湾大集：村口外头的集市。收货摊、鲜货摊、自家摊位（讲价）、彩头铺、布庄、戏台、观海轮，还有三样游艺的账；逢三赶集。
// 摊子在哪见 base/map.js，游艺怎么玩见 places/play.js，面板见 ui/bazaar.js。不依赖 DOM。
// state.bazaar = { sold 自家摊位一共卖了多少, told 名气报到第几级了, big 大主顾要的（见 places/patron.js）, tokens 彩头, tray 摊上摆的几样, decor 换来的摆设, fish 养的金鱼, clothes 买了的衣裳, wear 身上这身, best 游艺最好成绩, shows 看过的戏 }
// 每天的货单、急收什么都按日子算出来，不用随机数；没建大集的局什么都不变。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const Z = (G.Bazaar = { folk: [] });

  // lv 是大集几级开的摊子；key 是动作键上的字；panel 是点开哪个面板（不写就是 bazaar）；late 大一点的数字，动作键会先挑别的
  G.STALLS = {
    buy: { name: '收货摊', lv: 1, key: '卖东西', desc: '多出来的鱼、配菜、木头、石头都收' },
    fresh: { name: '鲜货摊', lv: 1, key: '买鲜货', desc: '每天几样便宜货，一包一包卖' },
    mine: { name: '自家摊位', lv: 1, panel: 'haggle', key: '摆摊', desc: '摆上东西，跟买主讲价' },
    toss: { name: '套圈', lv: 2, key: '套圈', game: true },
    scoop: { name: '捞金鱼', lv: 2, key: '捞金鱼', game: true },
    prize: { name: '彩头铺', lv: 2, key: '换彩头', desc: '玩游艺得的彩头，拿来换东西，一季换一批货' },
    cloth: { name: '布庄', lv: 3, key: '看衣裳', desc: '买几身衣裳，换着穿' },
    crab: { name: '赛螃蟹', lv: 3, key: '赛螃蟹', game: true },
    stage: { name: '戏台', lv: 4, panel: 'opera', key: '戏台', desc: '赶集和过节的晚上唱戏' },
    sky: { name: '观海轮', lv: 5, panel: 'skyride', key: '坐一圈', desc: '转到顶上，看得见官道的尽头' },
  };

  // quota 急收的一样收几件；fee 玩一把几个金币，paid 每样每天头几把给彩头；packs 一样货一天卖几包
  // guests 平日几位买主，extra 赶集日多几位；step 加一回价涨几分；slots 摊上摆几样；fame 名气几级要卖到多少，dear 四级往上一级贵几分
  const RULES = { every: 3, quota: 15, fee: 40, paid: 3, packs: 3, deals: 3, guests: 3, extra: 3, step: 1.15, slots: 4, fame: [1500, 8000, 30000, 100000, 160000, 240000, 340000, 460000], dear: 0.03, show: 1.3, night: 1.2, level: 0.03, fish: 0.01 };
  Z.RULES = RULES;
  const DUSK = 17;                         // 观海轮从几点起点上灯招客人
  const STAGE = [18, 23.5];                // 戏台几点到几点：收了晚市还赶得上
  const HOME = [21.5, 23];                 // 平日、赶集日，逛集的人几点散

  Z.level = (s) => s.buildings.bazaar || 0;
  Z.open = (s, id) => Z.level(s) >= G.STALLS[id].lv;
  /** 这天赶不赶集；不写哪天就是今天。 */
  Z.market = (s, day) => Z.level(s) > 0 && (day || s.day) % RULES.every === 0;
  /** 按日子定一个 0–1 的数，一天里不变。 */
  const roll = (s, salt) => G.hash2(s.day * 131 + salt * 17, salt * 911 + s.day * 7);
  const choose = (s, salt, list) => list[Math.floor(roll(s, salt) * list.length)];

  // ---------- 手上的东西 ----------

  const isFish = (id) => !!G.FISH[id], isDish = (id) => !!G.RECIPES[id], isStuff = (id) => id === 'wood' || id === 'stone';
  const STUFF = { wood: '木头', stone: '石头' };
  Z.nameOf = (id) => STUFF[id] || (G.RECIPES[id] || G.ITEMS[id]).name;
  Z.unitOf = (id) => (isDish(id) ? '份' : isFish(id) ? (id === 'crab' || id === 'clam' || id === 'shrimp' || id === 'lobster' ? '只' : '条') : id === 'wood' ? '根' : id === 'stone' ? '块' : '份');
  Z.stock = (s, id) => Math.floor((isStuff(id) ? s[id] : isDish(id) ? s.dishes[id] : s.inv[id]) || 0);
  function take(s, id, n) {
    if (isStuff(id)) s[id] -= n;
    else if (isDish(id)) { s.dishes[id] -= n; for (const pile of [s.fine, s.daily.premium]) if (pile[id] > s.dishes[id]) pile[id] = s.dishes[id]; }
    else G.takeItems(s, { [id]: n });
  }
  function give(s, id, n) { if (isStuff(id)) s[id] += n; else G.addItem(s, id, n, true); }

  // ---------- 收货摊 ----------

  /** 平价：比自己做菜卖便宜不少，图个省事。 */
  Z.plain = (id) => (isFish(id) ? Math.round(G.Boat.worth(id) * 0.45) : Math.max(1, Math.floor(G.worth(id) * 0.3)));
  /** 急收的价：怎么也不会比买来的贵，倒买倒卖占不到便宜。 */
  Z.hot = (id) => (isFish(id) ? Math.round(G.Boat.worth(id) * 0.72) : Math.max(Z.plain(id) + 1, Math.floor(G.worth(id) * 0.48)));
  /** 今天急收哪两样：一样鱼，一样别的；都是手上弄得到的，自家地里收过、正当季的也算。头一回问到就定下，当天不换。 */
  Z.wants = (s) => {
    const today = s.daily.bazaar, tier = G.tool(s).tier;
    if (!today.want.length) {
      const fish = Object.keys(G.FISH).filter((id) => !G.FISH[id].town && G.FISH[id].tier <= tier && id !== 'trout');
      today.want = [choose(s, 1, fish), choose(s, 2, ['wood', 'stone', 'veg', 'wood', 'rice', 'stone', 'spice'].concat(G.Farm.grown(s)))];
    }
    return today.want;
  };
  Z.quota = (s) => RULES.quota * (Z.market(s) ? 2 : 1);
  /** 急收的还收几件。 */
  Z.wantLeft = (s, id) => (Z.wants(s).includes(id) ? Math.max(0, Z.quota(s) - (s.daily.bazaar.sold[id] || 0)) : 0);
  /** 收货摊给什么价，hot 是不是急收的。抽到鱼价涨，鱼一律按急收的价；有好秤，鱼多给两成（总比鲜货摊卖的便宜，倒不来）。 */
  Z.give = (s, id, hot) => {
    const n = hot || (isFish(id) && G.Cards.has(s, 'dear')) ? Z.hot(id) : Z.plain(id);
    return isFish(id) && G.has(s, 'scale') ? Math.min(Z.dealPrice(id) - 1, Math.round(n * 1.2)) : n;
  };
  Z.price = (s, id) => Z.give(s, id, Z.wantLeft(s, id) > 0);
  /** 能卖的东西：急收的在前，再按价钱排。 */
  Z.sellable = (s) => {
    const want = Z.wants(s);
    return Object.keys(s.inv).concat('wood', 'stone').filter((id) => Z.stock(s, id) > 0 && (isStuff(id) || isFish(id) || G.worth(id)))
      .map((id) => ({ id, n: Z.stock(s, id), want: want.includes(id) }))
      .sort((a, b) => b.want - a.want || isFish(b.id) - isFish(a.id) || Z.plain(b.id) - Z.plain(a.id));
  };
  /** 卖 n 件能得几个金币：急收的那几件按急收价，剩下的按平价。 */
  Z.quote = (s, id, n) => {
    const k = Math.max(0, Math.min(Math.floor(n), Z.stock(s, id))), hot = Math.min(k, Z.wantLeft(s, id));
    return hot * Z.give(s, id, true) + (k - hot) * Z.give(s, id);
  };
  /** 大集上卖货的钱：算营业收入，也记一笔当天的账。 */
  function earn(s, coins) { G.addCoins(s, coins, true); s.daily.bazaar.coins += coins; }
  /** 卖 n 件，手上不够就有多少卖多少。quiet 是一批里的一样：由那一批自己去说。返回 { n, coins }。 */
  Z.sell = (s, id, n, quiet) => {
    const k = Math.min(Math.floor(n), Z.stock(s, id));
    if (k <= 0) return { n: 0, coins: 0 };
    const coins = Z.quote(s, id, k), sold = s.daily.bazaar.sold;
    take(s, id, k);
    sold[id] = (sold[id] || 0) + k;
    earn(s, coins);
    if (!quiet) G.bus.emit('bazaar:sell', { id, n: k, coins });
    return { n: k, coins };
  };

  // ---------- 鲜货摊 ----------

  const GOODS = ['veg', 'rice', 'spice', 'flour', 'sugar', 'soy', 'vinegar', 'wood', 'stone'];
  const REACH = [0, 1, 1, 2, 2, 3, 3];     // 小馆几级，摊上最好的鱼到第几档
  /** 鲜货摊一件卖多少。 */
  Z.dealPrice = (id) => (isFish(id) ? Math.round(G.Boat.worth(id) * 0.9) : G.SHOP[id] * 0.7);
  /** 今天卖什么：[{ item, n 一包几件, price 一包多少钱, left 还剩几包 }]。平日三样，赶集日五样。 */
  Z.deals = (s) => {
    const goods = GOODS.concat(G.Town.IDS.filter((t) => s.towns[t].trade).reduce((a, t) => a.concat(Object.keys(G.TOWNS[t].goods), Object.keys(G.TOWNS[t].goods)), []));
    const fish = Object.keys(G.FISH).filter((id) => !G.FISH[id].town && id !== 'trout' && G.FISH[id].tier <= REACH[s.buildings.restaurant]);
    const out = [], n = RULES.deals + (Z.market(s) ? 2 : 0);
    for (let i = 0; i < n; i++) {
      const pool = (i % 2 ? fish : goods).filter((id) => !out.some((d) => d.item === id)), item = choose(s, 10 + i, pool);
      const pack = isStuff(item) ? 20 : isFish(item) ? [6, 6, 4, 2][G.FISH[item].tier] : 10;
      out.push({ item, n: pack, price: Math.round(pack * Z.dealPrice(item)), left: Math.max(0, RULES.packs - (s.daily.bazaar.bought[i] || 0)) });
    }
    return out;
  };
  /** 买第 i 样的一包：ok | out 卖完了 | poor 钱不够 | full 鱼篓装不下。 */
  Z.buy = (s, i) => {
    const d = Z.deals(s)[i];
    if (!d || !d.left) return 'out';
    if (s.coins < d.price) return 'poor';
    if (isFish(d.item) && G.fishCap(s) - G.fishCount(s) < d.n) return 'full';
    s.coins -= d.price;
    give(s, d.item, d.n);
    s.daily.bazaar.bought[i] = (s.daily.bazaar.bought[i] || 0) + 1;
    G.Auto.log(s, 'bazaar', d.n);
    G.bus.emit('bazaar:buy', { item: d.item, n: d.n, price: d.price });
    return 'ok';
  };

  // ---------- 自家摊位 ----------

  // 买主的三种脾气。open 开口出几成价；limit 肯加几回；face 按还能加几回给脸色：0 笑 1 平 2 皱眉 3 发火
  // 爽快人从不骗人；嘴硬的一开口就皱眉，真急了才发火；会过日子的加不了几回，笑脸一收就是到顶
  G.BUYERS = {
    frank: {
      name: '爽快人', tip: '皱眉就是真到顶了', open: 1, limit: [2, 5], face: (left) => (left >= 3 ? 0 : left ? 1 : 2),
      who: ['跑船的老段', '赶车的阿力', '打猎的山哥'],
      ask: ['这些我要了，出个价：这个数。', '东西不赖，我给这个数。', '痛快点，这个数，行就包上。'],
      say: [['加就加！', '行，这点钱还出得起。'], ['嗯……差不多了吧？', '再加，我可得想想了。'], ['到顶了，真到顶了。', '就这些，再多一文我也不出。']],
      yes: ['痛快！', '包好，我这就带走。'], no: ['不卖拉倒！', '算了，我赶路。'],
    },
    tough: {
      name: '嘴硬的', tip: '一开口就皱眉，其实还能加', open: 0.8, limit: [4, 6], face: (left) => (left > 1 ? 2 : 3),
      who: ['当铺的钱掌柜', '收古董的胡爷', '开米行的金老板'],
      ask: ['就这？顶多这个数。', '成色一般，我出这个数，不能再多。', '看你是街坊，这个数，够意思了。'],
      say: [[], [], ['你这价，抢钱呢？', '我走了啊，真走了啊！', '啧，你倒会做买卖。'], ['最后一口价！', '再加一个字，我扭头就走。']],
      yes: ['算你厉害。', '哼，便宜你了。'], no: ['哼，别家也有！', '不买了，气死我了。'],
    },
    thrifty: {
      name: '会过日子的', tip: '加不了几回，笑脸一收就是到顶', open: 0.9, limit: [1, 3], face: (left, dice) => (left || dice < 0.2 ? 0 : 1),
      who: ['带娃的四婶', '卖豆腐的阿婆', '私塾的先生'],
      ask: ['便宜点吧，这个数行不行？', '家里人多，这个数卖给我吧。', '我带的钱就这些，你看行吗？'],
      say: [['哎哟，那就再添一点点。', '行吧行吧，难得买一回。'], ['家里还等着买米呢……', '再多，这个月可就紧了。']],
      yes: ['谢谢啊，下回还来。', '真好，孩子有口福了。'], no: ['太贵了，我再转转。', '唉，买不起了。'],
    },
  };
  const KINDS = Object.keys(G.BUYERS);

  /** 摊位名气 0–8。头四级一级多来一位买主，要的货也多；往后人数封在四级，要货封在五级，一级多带一样，见 Z.RANKS。 */
  Z.fame = (s) => RULES.fame.filter((n) => s.bazaar.sold >= n).length;
  Z.fameNext = (s) => RULES.fame[Z.fame(s)] || 0;
  const MANY = 4, RACK = 5, SIGN = 6, OLD = 8;
  // 五级往上：[叫什么, 升上来多了什么]
  Z.RANKS = { 5: ['五格货台', '货台多一格，能摆五样'], 6: ['金字招牌', '换上金字招牌，买主肯多加一回'], 7: ['大主顾', '隔三天来位大主顾，一要十几份'], 8: ['百年老摊', '赶集才来的买主，平日也来一半'] };
  /** 摊上摆得下几样。 */
  Z.slots = (s) => RULES.slots + (Z.fame(s) >= RACK ? 1 : 0);
  /** 今天比平日多几位：赶集多三位；百年老摊，平日也来一半，一天一位、一天两位。 */
  const more = (s) => (Z.market(s) ? RULES.extra : Z.fame(s) >= OLD ? s.day % RULES.every : 0);
  /** 今天还有几位买主。 */
  Z.guests = (s) => Math.max(0, RULES.guests + Math.min(MANY, Z.fame(s)) + more(s) + (G.Side.done(s, 'tags') ? 1 : 0) - s.daily.bazaar.guests);
  Z.put = (s, id) => {
    const t = s.bazaar.tray;
    if (t.length >= Z.slots(s) || t.includes(id) || Z.stock(s, id) <= 0) return false;
    t.push(id);
    return true;
  };
  Z.unput = (s, id) => { s.bazaar.tray = s.bazaar.tray.filter((q) => q !== id); };
  /** 摊上卖一件，公道价是多少。 */
  Z.unit = (s, id) => (isDish(id) ? G.menuPrice(s, id) * 0.9 : isFish(id) ? G.Boat.worth(id) * 0.8 : G.worth(id) * 0.6) * (1 + RULES.dear * Math.max(0, Z.fame(s) - MANY));

  /** 来一位买主，挑摊上一样东西开价；没货或者今天的人都来过了，返回 null。 */
  Z.call = (s) => {
    const on = s.bazaar.tray.filter((id) => Z.stock(s, id) > 0);
    if (!on.length || !Z.guests(s)) return null;
    s.daily.bazaar.guests++;
    const item = G.pick(on), type = G.pick(KINDS), b = G.BUYERS[type], lv = Z.fame(s), f = Math.min(RACK, lv);
    const want = isDish(item) ? 1 + f + G.randInt(0, 1) : isFish(item) ? 2 + 2 * f + G.randInt(0, 2) : 6 + 4 * f + G.randInt(0, 4);
    const n = Math.min(want, Z.stock(s, item)), worth = Z.unit(s, item) * n;
    const d = { type, who: G.randInt(0, b.who.length - 1), item, n, worth, raw: worth * b.open, offer: 0, raises: 0, limit: G.randInt(b.limit[0], b.limit[1]) + (lv >= SIGN ? 1 : 0), face: 0, line: G.pick(b.ask), state: 'talk' };
    d.offer = Math.max(1, Math.round(d.raw));
    d.face = b.face(d.limit, G.random());
    G.bus.emit('bazaar:guest', { type, item, n });
    return d;
  };
  /** 再添点：ok 他又加了一回 | gone 加过头，走了。 */
  Z.more = (s, d) => {
    if (d.state !== 'talk') return 'gone';
    const b = G.BUYERS[d.type];
    if (d.raises >= d.limit) {
      d.state = 'gone'; d.face = 3; d.line = G.pick(b.no);
      G.bus.emit('bazaar:gone', { type: d.type });
      return 'gone';
    }
    d.raises++;
    d.raw *= RULES.step;
    d.offer = Math.max(d.offer + 1, Math.round(d.raw));
    d.face = b.face(d.limit - d.raises, G.random());
    d.line = G.pick(b.say[d.face]);
    G.bus.emit('bazaar:raise', { offer: d.offer });
    return 'ok';
  };
  /** 成交。 */
  Z.accept = (s, d) => {
    if (d.state !== 'talk') return;
    d.state = 'sold'; d.face = 0; d.line = G.pick(G.BUYERS[d.type].yes);
    if (isDish(d.item)) G.sold(s, d.item, d.n);
    Z.hand(s, d.item, d.n, d.offer, d.raises >= d.limit);
  };
  /** 摊上卖出去一笔：东西给他，钱收下，名气跟着涨；刚好升一级，当场报。 */
  Z.hand = (s, id, n, coins, good) => {
    const f = Z.fame(s);
    take(s, id, n);
    earn(s, coins);
    s.bazaar.sold += coins;
    G.bus.emit('bazaar:deal', { item: id, n, coins, good });
    if (s.bazaar.told === f && Z.fame(s) > f) tell(s);
  };
  const GAP = 6;                           // 欠着好几级没报的（从前卖过了头），隔几秒报一级
  let hush = 0;
  // 大主顾（名气七级）见 places/patron.js，晚到的，没下到以前谁也不来。serve 每帧叫一回，asked 是厨师该替他备哪道，owed、reserve 是给他留着的菜和料
  Object.assign(Z, { serve() {}, asked: () => '', owed: () => 0, reserve: () => ({}) });
  function tell(s) { hush = GAP; G.bus.emit('bazaar:fame', { level: ++s.bazaar.told }); }
  Z.clean = (s) => {
    const b = s.bazaar, f = Z.fame(s);
    b.told = G.clamp(Math.floor(b.told), Math.min(MANY, f), f);      // 四级往下，从前都报过了
    const o = b.big, int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    b.big = o && G.RECIPES[o.item] && int(o.day, 0, s.day + 1) && int(o.who, 0, 1e3) && int(o.n, 1, 20) && int(o.got, 0, o.n - 1) && int(o.price, 1, 2e3) && int(o.paid, 0, 4e4) ? o : null;
    b.tray = b.tray.filter((id, i, all) => all.indexOf(id) === i && (STUFF[id] || G.RECIPES[id] || G.ITEMS[id])).slice(0, Z.slots(s));
  };

  // ---------- 彩头铺：摆设 ----------

  // 摆设各带一点好处：crowd 客人多几分，patience 多等几分，tip 多给几分小费。tokens 是 0 的不卖，见 desc
  G.DECOR = {
    tank: { name: '金鱼缸', tokens: 0, desc: '捞到头一条金鱼就送。每养一种，客人多 1%' },
    chime: { name: '贝壳风铃', tokens: 25, crowd: 0.02, desc: '海风一吹就响，客人多 2%' },
    bonsai: { name: '松树盆景', tokens: 35, patience: 0.04, desc: '看着心静，客人多等 4%' },
    cat: { name: '招财猫', tokens: 50, crowd: 0.03, desc: '爪子一招一招，客人多 3%' },
    painting: { name: '海上生明月', tokens: 60, patience: 0.04, desc: '挂在墙上的画，客人多等 4%' },
    vase: { name: '青花瓶', tokens: 75, tip: 0.04, desc: '插着当季的花，小费多 4%' },
    rug: { name: '大漠花毯', tokens: 90, tip: 0.05, desc: '铺在门口，小费多 5%' },
    lamp: { name: '走马灯', tokens: 120, crowd: 0.03, desc: '灯上的马一直跑，客人多 3%' },
    screen: { name: '山水屏风', tokens: 150, patience: 0.06, desc: '挡风又好看，客人多等 6%' },
    pipa: { name: '弹琵琶的姑娘', tokens: 240, tip: 0.1, desc: '天天来弹曲子，小费多 10%' },
  };
  // 换多少回都行的
  G.SWAPS = {
    planks: { name: '一车木石', tokens: 10, give: [['wood', 30], ['stone', 20]] },
    spices: { name: '一匣调料', tokens: 10, give: [['spice', 8], ['soy', 4], ['vinegar', 4]] },
    tunas: { name: '两尾金枪鱼', tokens: 14, give: [['tuna', 2]] },
    lobsters: { name: '三只龙虾', tokens: 24, give: [['lobster', 3]] },
  };
  /** 换东西：ok | poor 彩头不够 | have 已经有了。 */
  Z.redeem = (s, id) => {
    const d = G.DECOR[id], q = d || G.SWAPS[id];
    if (d && (s.bazaar.decor[id] || !d.tokens)) return 'have';
    if (s.bazaar.tokens < q.tokens) return 'poor';
    s.bazaar.tokens -= q.tokens;
    if (d) s.bazaar.decor[id] = 1; else for (const [it, n] of q.give) give(s, it, n);
    G.bus.emit('bazaar:redeem', { id, decor: !!d });
    return 'ok';
  };
  const perk = (s, key) => Object.keys(s.bazaar.decor).reduce((n, id) => n + ((G.DECOR[id] || {})[key] || 0), 0);
  /** 养了几种金鱼。 */
  Z.kinds = (s) => Object.keys(s.bazaar.fish).length;

  /** 店里客人多几倍：大集带来的人气、摆设、金鱼；观海轮点着灯，晚上更多。 */
  Z.crowd = (s, clock) => (1 + RULES.level * Z.level(s) + perk(s, 'crowd') + RULES.fish * Z.kinds(s)) * (Z.open(s, 'sky') && clock >= DUSK ? RULES.night : 1);
  Z.patience = (s) => 1 + perk(s, 'patience');
  Z.tip = (s) => (1 + perk(s, 'tip')) * (s.daily.bazaar.show ? RULES.show : 1);

  // ---------- 布庄 ----------

  // look 盖在平常那身上，见 art/sprites.js 的 S.her；need：写镇的代号是要先去过那个镇，home 要等他回来；tags 哪些日子应景，见 places/wear.js（阿锦裁的、人家送的也写在那儿）
  // rack：后来上的那十身，哪天有货见下头的「上新」，town 是去过那个镇就有。suit 是整身的画，晚到（art/cloth.js），没到以前照后头那几样凑合。每身都有他的一身配着，见 places/zhou.js
  G.CLOTHES = {
    indigo: { name: '蓝印花布', from: 'mart', tags: ['spring'], coins: 800, desc: '耐洗，沾了鱼腥也不怕', look: { shirtColor: '#4f7fc4', pantsColor: '#35508c', hatColor: '#dfe8f6', apron: false, print: { kind: 'calico', ink: '#eaf1fb', on: 'all' } } },
    bamboo: { name: '竹青短打', from: 'mart', tags: ['summer'], coins: 1500, desc: '袖口扎紧，跑堂利索', look: { shirtColor: '#8fbf6a', pantsColor: '#4f7a4a', cut: '', hatColor: '#d8c27a', sash: '#d8c27a', trim: '#4f7a4a' } },
    peach: { name: '桃花襦裙', from: 'mart', tags: ['spring'], coins: 3000, desc: '裙摆像开春的河岸', look: { shirtColor: '#ffd6dc', pantsColor: '#e07f95', hatColor: '#f28aa0', apron: false, cut: 'gown', sash: '#fff3f2', print: { kind: 'petal', ink: '#ffe9ec', on: 'skirt' } } },
    fisher: { name: '渔娘斗笠', from: 'mart', tags: ['sea', 'summer'], coins: 4500, desc: '日头再大也晒不着', look: { shirtColor: '#e8dcb8', pantsColor: '#5b8a9c', hat: 'straw', hatColor: '#d9a45a', apron: false, sash: '#c8553d', trim: '#5b8a9c' } },
    chef: { name: '掌勺白褂', from: 'mart', tags: ['feast'], coins: 7000, desc: '一戴上帽子，火都听话', look: { shirtColor: '#fdf8ec', pantsColor: '#c94f48', cut: '', hat: 'chef' } },
    scholar: { name: '书生长衫', from: 'mart', tags: ['exam'], coins: 9000, desc: '照着他那身裁的', look: { shirtColor: '#6f9fc4', pantsColor: '#5b88ae', cut: 'robe', apron: false, hat: 'scholar', hatColor: '#4a4258' } },
    desert: { name: '大漠纱衣', from: 'mart', tags: ['summer'], coins: 14000, need: 'sand', desc: '月牙镇的织娘缝的，沙子进不去', look: { shirtColor: '#f0b04a', pantsColor: '#b8493c', apron: false, hat: 'veil', hatColor: '#e8604c', trim: '#ffe08a', sash: '#4aa3a0' } },
    fur: { name: '雪岭皮袄', from: 'mart', tags: ['winter', 'snow'], coins: 14000, need: 'snow', desc: '云顶镇的皮子，三九天也暖和', look: { shirtColor: '#b98a5f', pantsColor: '#7a4e36', apron: false, cut: 'coat', fur: '#f4efe6', hat: 'fur', hatColor: '#f4efe6' } },
    bride: { name: '红嫁衣', from: 'mart', tags: ['joy'], coins: 30000, need: 'home', desc: '等他回来，就能穿了', look: { shirtColor: '#d8322c', pantsColor: '#b82226', apron: false, hatColor: '#ffcf4d', cut: 'fairy', trim: '#ffcf4d', sash: '#ffcf4d', print: { kind: 'hem', ink: '#ffcf4d', on: 'skirt' } } },
    huachao: { name: '花朝裙', from: 'mart', tags: ['spring', 'joy'], coins: 5200, rack: 'spring', desc: '一层一层的花瓣，坐下像开了一朵', look: { suit: 'huachao', shirtColor: '#ffe9ee', pantsColor: '#f59ab4', cut: 'gown', apron: false, sash: '#7fc05a', pin: 'c_huachao', hatColor: '#f59ab4', print: { kind: 'petal', ink: '#ffe9ee', on: 'skirt' } } },
    langhua: { name: '浪花裙', from: 'mart', tags: ['summer', 'sea'], coins: 6000, rack: 'summer', desc: '裙边滚着一道浪，走一步涨一回潮', look: { suit: 'langhua', shirtColor: '#fbfeff', pantsColor: '#4fb0d8', cut: 'gown', apron: false, sleeve: 'bare', sash: '#ffe3a0', pin: 'c_langhua', hatColor: '#4fb0d8', print: { kind: 'petal', ink: '#fbfeff', on: 'skirt' } } },
    yinxing: { name: '银杏裙', from: 'mart', tags: ['autumn'], coins: 7200, rack: 'autumn', desc: '裙摆一撑开，就是一片大银杏叶', look: { suit: 'yinxing', shirtColor: '#fff8e0', pantsColor: '#ffcf3a', cut: 'gown', apron: false, sash: '#b8642a', pin: 'c_yinxing', hatColor: '#b8642a', print: { kind: 'bars', ink: '#fff0a0', on: 'skirt' } } },
    xunmei: { name: '寻梅斗篷', from: 'mart', tags: ['winter', 'snow'], coins: 9000, rack: 'winter', desc: '手笼里暖着，梅花替你开在外头', look: { suit: 'xunmei', shirtColor: '#f4eefb', pantsColor: '#a996d8', apron: false, cape: 'cloak', capeColor: '#b3a2dc', fur: '#fffaf4', pin: 'c_xunmei', hatColor: '#d8364e' } },
    jiangfeng: { name: '江枫裙', from: 'mart', tags: ['autumn', 'fest'], coins: 9000, rack: 'town', need: 'maple', desc: '上头是枫树，下头是河，河里还有灯', look: { suit: 'jiangfeng', shirtColor: '#fff2dc', pantsColor: '#3a3a70', cut: 'gown', apron: false, trim: '#d8402a', sash: '#d8402a', pin: 'c_jiangfeng', hatColor: '#d8402a', print: { kind: 'hem', ink: '#ffc84a', on: 'skirt' } } },
    gungun: { name: '滚滚斗篷', from: 'mart', tags: ['rain', 'spring'], coins: 11000, rack: 'town', need: 'grove', desc: '戴上帽子，就该坐下来啃笋了', look: { suit: 'gungun', shirtColor: '#46424f', pantsColor: '#46424f', sleeve: '#46424f', apron: false, cape: 'cloak', capeColor: '#fffdf6', fur: '#46424f', pin: 'c_gungun', hatColor: '#7fc05a' } },
    feitian: { name: '泉边舞衣', from: 'mart', tags: ['joy', 'fest'], coins: 13000, rack: 'town', need: 'sand', desc: '转一个圈，带子要过一会儿才落下来', look: { suit: 'feitian', shirtColor: '#f0704a', pantsColor: '#2fa8a4', cut: 'gown', apron: false, sleeve: 'bare', sash: '#ffd24a', pin: 'c_feitian', hatColor: '#ffd24a', print: { kind: 'hem', ink: '#ffd24a', on: 'skirt' } } },
    xueshan: { name: '雪山节盛装', from: 'mart', tags: ['fest', 'winter'], coins: 16000, rack: 'town', need: 'snow', desc: '一身叮叮当当，走到哪儿都知道是你', look: { suit: 'xueshan', shirtColor: '#e0567e', pantsColor: '#3a3f72', apron: false, trim: '#fff8ec', sash: '#ffd24a', pin: 'c_xueshan', hatColor: '#e2483a', print: { kind: 'bars', ink: '#ffd24a', on: 'skirt' } } },
    mamian: { name: '织金马面裙', from: 'mart', tags: ['joy', 'fest'], coins: 18000, rack: 'town', need: 'capital', desc: '一百道褶子，坐下再站起来，一道不乱', look: { suit: 'mamian', shirtColor: '#fff0d8', pantsColor: '#1f6f9a', cut: 'gown', apron: false, trim: '#ffcf4d', sash: '#d8362c', pin: 'c_mamian', hatColor: '#ffcf4d', print: { kind: 'hem', ink: '#ffcf4d', on: 'skirt' } } },
    tianyi: { name: '银河天衣', from: 'mart', tags: ['joy', 'fest'], coins: 60000, rack: 'last', desc: '里外翻遍了，找不着一个针脚', look: { suit: 'tianyi', shirtColor: '#f6d3ee', shade: '#c9a2f0', pantsColor: '#3a3f9a', cut: 'fairy', apron: false, trim: '#fff3c0', sash: '#ffe08a', pin: 'c_tianyi', hatColor: '#ffe08a', print: { kind: 'stars', ink: '#fff6c0', on: 'skirt' } } },
  };

  // 上新：外镇那五对，去过那个镇就有。应季的、压箱底的排着队：布庄开张那天（老存档是更新那天）先上当季那一对，往后赶集的日子一天一对，压箱底的最后。
  // 一对只记她那身的编号，他那身跟着走。记在 state.bazaar.rack = { day 从哪天起上新, seen [看过的新货] }；另外几样 own、wear、him、sent 只在存档里有东西，见 Z.pack
  const NEW = Object.keys(G.CLOTHES).filter((id) => G.CLOTHES[id].rack), blank = () => ({ day: 0, seen: [], own: [], wear: '', him: '' });
  /** 排着队的几对：[{ id, day 哪天上 }]；布庄还没开张是空的。 */
  Z.line = (s) => {
    const { day } = s.bazaar.rack, order = Object.keys(G.Year.SEASONS), from = Math.max(0, order.indexOf(G.Year.season(s, day))), n = RULES.every;
    return day ? order.slice(from).concat(order.slice(0, from), 'last').map((q, i) => ({ id: NEW.find((id) => G.CLOTHES[id].rack === q), day: i ? (Math.floor(day / n) + i) * n : day })) : [];
  };
  const coming = (s, id) => Z.line(s).find((q) => q.id === id) || { day: Infinity };
  /** 这一对上架了没有；老早就有的那几身一直在。 */
  Z.onRack = (s, id) => { const { rack, need } = G.CLOTHES[id]; return !rack || (rack === 'town' ? !G.Town.unseen(s, need) : coming(s, id).day <= s.day); };
  /** 单子上列不列：排着队还没到的先不提，外镇的列着，好知道该往哪儿去。 */
  Z.shown = (s, id) => !!s.bazaar.clothes[id] || G.CLOTHES[id].rack === 'town' || Z.onRack(s, id);
  /** 上了架、还没看过的。 */
  Z.fresh = (s) => (Z.open(s, 'cloth') ? NEW.filter((id) => Z.onRack(s, id) && !s.bazaar.rack.seen.includes(id)) : []);
  Z.looked = (s) => { s.bazaar.rack.seen.push(...Z.fresh(s)); };
  /** 下一对是哪一对、再过几天来：{ id, days }；都来齐了是 null。 */
  Z.soon = (s) => { const q = Z.line(s).find((o) => o.day > s.day); return q ? { id: q.id, days: q.day - s.day } : null; };
  /** 这身现在为什么裁不了；裁得了是空串。 */
  Z.whyNot = (s, id) => {
    const { need, rack } = G.CLOTHES[id], days = coming(s, id).day - s.day;
    if (rack && rack !== 'town') return Z.onRack(s, id) ? '' : days < 2 ? '明天赶集就到货' : days < Infinity ? `再过 ${days} 天到货` : '布庄还没开张';
    return !need ? '' : need === 'home' ? (s.tale.home > 0 ? '' : '等他回来再裁') : G.Town.unseen(s, need);
  };
  /** 买一身，买了就换上：ok | have | lock | poor。 */
  Z.dress = (s, id) => {
    const c = G.CLOTHES[id];
    if (s.bazaar.clothes[id]) return 'have';
    if (c.from !== 'mart' || Z.whyNot(s, id)) return 'lock';
    if (s.coins < c.coins) return 'poor';
    s.coins -= c.coins;
    s.bazaar.clothes[id] = 1;
    G.bus.emit('bazaar:dress', { id });
    Z.wear(s, id);
    return 'ok';
  };
  /** 换上一身；空串是平常那身。 */
  Z.wear = (s, id) => {
    if (id && !s.bazaar.clothes[id]) return false;
    s.bazaar.wear = id;
    G.bus.emit('bazaar:wear', { id });
    return true;
  };

  // 2.4 和以前的页面不认识新来的这些：她身上穿着，衣橱会打不开；他柜子里的，会当坏的扔掉。所以存出去的时候，她身上那身先记在 rack 里，
  // 他有的、穿的、捎去的（sent { 编号: [哪天捎的, 回话读过没有] }）也抄一份在 rack 里（不认识的字段旧页面原样留着），读回来再各归各位。
  const isNew = (id) => NEW.includes(id), his = (id) => !!G.HIS[id] && isNew(G.HIS[id].pair);
  /** 存出去的样子；手上这局不动。已经收拾过的（快照），再收拾一回还是那样。 */
  Z.pack = (s) => {
    const b = s.bazaar, z = s.zhou, own = Object.keys(z.own).filter((id) => z.own[id] && his(id)), she = isNew(b.wear) ? b.wear : b.wear ? '' : b.rack.wear, him = his(z.wear) ? z.wear : '';
    return she || own.length ? Object.assign({}, s, { bazaar: Object.assign({}, b, { wear: she ? '' : b.wear, rack: Object.assign({}, b.rack, { own, wear: she, him, sent: Object.fromEntries(own.filter((id) => z.sent[id]).map((id) => [id, [z.sent[id], z.read[id] ? 1 : 0]])) }) }) }) : s;
  };
  /** 读档时收拾：给旧页面留的底放回原处，坏的不要。排在 G.Zhou.clean 前头。旧页面里自己换过衣裳的，照她换的。 */
  Z.unpack = (s) => {
    const b = s.bazaar, r = Object.assign(blank(), b.rack), z = s.zhou, list = (v, ok) => (Array.isArray(v) ? v.filter((id, i) => ok(id) && v.indexOf(id) === i) : []), day = Number.isInteger(r.day) && r.day > 0 && r.day <= s.day ? r.day : 0;
    if (z && z.own && typeof z.own === 'object') {
      const box = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), sent = box(r.sent);
      for (const id of list(r.own, his)) {
        z.own[id] = 1;
        const [on, read] = Array.isArray(sent[id]) ? sent[id] : [];
        if (Number.isInteger(on) && on > 0) { z.sent = box(z.sent); z.sent[id] = z.sent[id] || on; if (read) { z.read = box(z.read); z.read[id] = 1; } }
      }
      if (!z.wear && his(r.him) && z.own[r.him]) z.wear = r.him;
    }
    if (!b.wear && isNew(r.wear)) b.wear = r.wear;
    if (!b.clothes[b.wear] || !G.CLOTHES[b.wear]) b.wear = '';
    b.rack = Object.assign(blank(), { day, seen: list(r.seen, isNew) });
  };

  // ---------- 戏台 ----------

  // 八出短戏；who 0 是左边的，1 是右边的
  G.PLAYS = {
    carp: { name: '鲤鱼跳龙门', lines: [[0, '我要跳过去，变成龙！'], [1, '兄弟，你先跳过这道水坝再说。'], [0, '（跳）哎哟，撞门框上了。'], [1, '门没关，你走进去不就得了？']] },
    umbrella: { name: '借伞', lines: [[0, '小娘子，雨大，伞借你。'], [1, '那你淋湿了怎么办？'], [0, '我明天来取，就有话跟你说了。'], [1, '……那我后天再还。']] },
    cook: { name: '三请火头军', lines: [[0, '将军有请，回去掌勺！'], [1, '不去。上回他嫌我菜咸。'], [0, '将军说了，打仗能输，饭不能不吃。'], [1, '这话中听。锅呢？']] },
    dragon: { name: '龙王嫁女', lines: [[0, '嫁妆：珍珠三斗，珊瑚九棵。'], [1, '爹，再添一口锅吧。'], [0, '龙宫里要锅做什么？'], [1, '他说他只会做一道鱼汤。'], [0, '……做鱼汤？！']] },
    fool: { name: '傻女婿拜年', lines: [[0, '岳父新年好！我带了两条鱼。'], [1, '怎么只有一条？'], [0, '另一条太沉，它自己走着来呢。'], [1, '……快进屋，外头冷。']] },
    tide: { name: '月下听潮', lines: [[0, '你听，潮水在说什么？'], [1, '它说：哗。'], [0, '那是回家的意思。'], [1, '那我们也，哗，回家吧。']] },
    judge: { name: '螃蟹告状', lines: [[0, '大老爷，他说我走路横！'], [1, '你走一个我看看。'], [0, '（横着走出去了）'], [1, '……退堂，人都走没影了。']] },
    lamp: { name: '灯火等人归', lines: [[0, '天都黑了，灯怎么还不灭？'], [1, '海上还有人没回来。'], [0, '要是他认不得路呢？'], [1, '所以才点着呀。']] },
  };
  /** 今晚的戏单：看没看过都是那一出，没看过的先唱；今天不唱戏是空串。 */
  Z.tonight = (s) => {
    if (!Z.open(s, 'stage') || (!Z.market(s) && !G.Fest.today(s))) return '';
    const seen = (id) => s.bazaar.shows[id] || 0;
    return s.daily.bazaar.show || Object.keys(G.PLAYS).sort((a, b) => seen(a) - seen(b))[0];
  };
  /** 台上这会儿唱着哪一出；不唱、没开锣、看过了，都是空串。 */
  Z.show = (s) => (s.daily.bazaar.show || s.clock < STAGE[0] || s.clock >= STAGE[1] ? '' : Z.tonight(s));
  /** 今天晚上有没有戏（不管开没开锣）。 */
  Z.billed = (s) => !!Z.tonight(s) && !s.daily.bazaar.show && s.clock < STAGE[1];
  Z.STAGE = STAGE;
  Z.watch = (s) => {
    const id = Z.show(s);
    if (!id) return '';
    s.daily.bazaar.show = id;
    s.bazaar.shows[id] = (s.bazaar.shows[id] || 0) + 1;
    G.bus.emit('bazaar:show', { id });
    return id;
  };

  // ---------- 观海轮 ----------

  Z.rode = (s) => !!s.daily.bazaar.ride;
  /** 坐一圈：一天一回。看过了海，今天走路都轻快，见 G.Town.boost。 */
  Z.ride = (s) => {
    if (!Z.open(s, 'sky') || Z.rode(s)) return false;
    s.daily.bazaar.ride = 1;
    s.bazaar.best.sky = 1;
    G.bus.emit('bazaar:ride', {});
    return true;
  };

  // ---------- 游艺的账 ----------

  /** 今天还有几把给彩头。 */
  Z.paidLeft = (s, id) => Math.max(0, RULES.paid - (s.daily.bazaar.games[id] || 0));
  Z.fee = (s, id) => (Z.paidLeft(s, id) ? RULES.fee : 0);
  /** 彩头几倍：赶集日两倍；邻镇在端午那天两倍。 */
  Z.times = (s, id) => (G.GAMES[id].town ? (G.Fest.today(s) === 'dragon' ? 2 : 1) : Z.market(s) ? 2 : 1);
  /** 交钱开一局；钱不够、这儿没这样玩的，返回 null。 */
  Z.begin = (s, id) => {
    const town = G.GAMES[id].town;
    if (town ? G.Town.at !== town : G.Town.at || !Z.open(s, id)) return null;
    const fee = Z.fee(s, id);
    if (s.coins < fee) return null;
    s.coins -= fee;
    return G.Play.start(id);
  };
  /** 玩完了结账：{ tokens 得了几个彩头, times 几倍, record 是不是新纪录, fresh 头一回捞到的金鱼 }。 */
  Z.finish = (s, g) => {
    const b = s.bazaar, d = s.daily.bazaar, times = Z.times(s, g.id), tokens = Z.paidLeft(s, g.id) ? g.score * times : 0;
    const record = g.score > (b.best[g.id] || 0), fresh = [];
    d.games[g.id] = (d.games[g.id] || 0) + 1;
    b.tokens += tokens;
    if (record) b.best[g.id] = g.score;
    if (g.kind === 'toss' && g.hits.includes('goose')) b.best.goose = 1;
    for (const k of g.got || []) { if (!b.fish[k]) fresh.push(k); b.fish[k] = (b.fish[k] || 0) + 1; }
    if (g.got && g.got.length) b.decor.tank = 1;
    G.bus.emit('play:done', { id: g.id, score: g.score, rank: g.rank || 0, hits: g.hits || [], tokens });
    return { tokens, times, record: record && g.score > 0, fresh };
  };

  // ---------- 逛集的人 ----------

  const HELLO = ['今天的鱼真新鲜！', '听说套圈能套到大白鹅。', '我先逛一圈，再决定买什么。', '海风一吹，什么烦心事都没了。', '那边捞金鱼的，纸一碰就破。', '逛饿了，待会儿去小馆坐坐。', '这布料摸着真软。'];
  const BUSY = ['赶集就是要赶早！', '人真多，看好荷包。', '我从山那头走来的，就为赶这趟集。', '今天彩头加倍，再玩一把！', '晚上还有戏看呢。'];
  let map = null;

  const late = (s) => s.clock >= HOME[Z.market(s) ? 1 : 0];
  Z.init = (m, s) => {
    map = Z.map = m;
    hush = GAP;
    Z.serve(0, s, false, true);
    Z.folk = [];
    if (!s.bazaar.rack.day && Z.open(s, 'cloth')) s.bazaar.rack.day = s.day;
    const lv = Z.level(s), n = lv && !late(s) ? Math.round((2 + 1.5 * lv) * (Z.market(s) ? 2 : 1)) : 0;
    for (let i = 0; i < n; i++) {
      const at = G.pick(m.spots.fair);
      Z.folk.push({ actor: G.Actor.create('resident', at.x * TILE + 8, at.y * TILE + 8), seed: 5000 + s.day * 37 + i * 11, rest: G.randRange(0, 5) });
    }
  };
  Z.update = (dt, s, me) => {
    if ((hush -= dt) <= 0 && Z.fame(s) > s.bazaar.told) tell(s);
    Z.serve(dt, s, me);
    if (!Z.folk.length) return;
    const home = late(s);
    Z.folk = Z.folk.filter((c) => {
      const a = c.actor;
      if (G.Actor.update(a, map, dt) === 'moving') return true;
      if (c.leaving) return false;
      c.rest -= dt;
      if (c.rest > 0 && !home) return true;
      c.rest = G.randRange(2, 9);
      const to = home ? map.gateway : G.pick(map.spots.fair);
      c.leaving = home;
      G.Actor.goTo(a, map, to.x + G.randInt(-1, 1), to.y, { avoidWater: true });
      return true;
    });
  };
  /** 点到逛集的人：说句话。没点到返回 false。 */
  Z.greet = (x, y) => {
    const c = Z.folk.find((q) => G.Actor.hit(q.actor, x, y));
    if (!c) return false;
    G.bus.emit('bazaar:hello', { x: c.actor.x, y: c.actor.y, text: G.pick(Z.market(G.state) ? BUSY : HELLO) });
    return true;
  };

  // ---------- 接到游戏里 ----------

  /** 动作键上怎么说。 */
  Z.handy = (o) => {
    const s = G.state, d = G.STALLS[o.id];
    if (o.id === 'stage') return Z.show(s) ? { label: '看戏' } : { label: d.key, late: 4 };
    if (o.id === 'sky') return Z.rode(s) ? { label: d.name, late: 5 } : { label: d.key };
    return { label: d.key };
  };
  Z.use = (o) => { const d = G.STALLS[o.id]; G.bus.emit('ui:open', { panel: d.game ? 'play' : d.panel || 'bazaar', id: o.id }); };
})(globalThis.G = globalThis.G || {});
