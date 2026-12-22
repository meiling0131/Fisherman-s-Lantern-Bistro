// 静态数据。数值以 docs/superpowers/specs 里的设计文档为准。不依赖 DOM。
(function (G) {
  'use strict';

  // ---- 物品：fish 计入生鲜上限，side 是配菜 ----
  G.ITEMS = {
    crucian: { name: '小鲫鱼', kind: 'fish' },
    shrimp: { name: '溪虾', kind: 'fish' },
    carp: { name: '鲤鱼', kind: 'fish' },
    bass: { name: '鲈鱼', kind: 'fish' },
    catfish: { name: '鲶鱼', kind: 'fish' },
    trout: { name: '金鳟', kind: 'fish' },
    clam: { name: '蛤蜊', kind: 'fish' },
    crab: { name: '螃蟹', kind: 'fish' },
    sardine: { name: '沙丁鱼', kind: 'fish' },
    bream: { name: '鲷鱼', kind: 'fish' },
    squid: { name: '鱿鱼', kind: 'fish' },
    tuna: { name: '金枪鱼', kind: 'fish' },
    lobster: { name: '龙虾', kind: 'fish' },
    veg: { name: '蔬菜', kind: 'side' },
    rice: { name: '大米', kind: 'side' },
    spice: { name: '香料', kind: 'side' },
  };

  // ---- 鱼：速度单位 格/秒，警觉半径单位 格，len 是精灵长度（像素），cm 是常见个头（厘米） ----
  G.FISH = {
    crucian: { name: '小鲫鱼', zones: ['river_shallow'], tier: 0, hand: 0.85, cruise: 0.8, flee: 2.6, alert: 1.4, from: 6, to: 24, count: 6, len: 9, cm: 14 },
    shrimp: { name: '溪虾', zones: ['river_shallow'], tier: 0, hand: 0.9, cruise: 0.5, flee: 2.0, alert: 1.3, from: 6, to: 24, count: 5, len: 7, cm: 8 },
    carp: { name: '鲤鱼', zones: ['river_shallow', 'river_deep'], tier: 1, hand: 0, cruise: 1.0, flee: 3.0, alert: 2.2, from: 6, to: 24, count: 3, len: 12, cm: 38 },
    bass: { name: '鲈鱼', zones: ['river_deep'], tier: 2, hand: 0, cruise: 1.4, flee: 3.6, alert: 2.6, from: 6, to: 18, count: 2, len: 12, cm: 45 },
    catfish: { name: '鲶鱼', zones: ['river_deep'], tier: 2, hand: 0, cruise: 0.7, flee: 2.4, alert: 2.0, from: 16, to: 24, count: 2, len: 14, cm: 60 },
    trout: { name: '金鳟', zones: ['river_deep'], tier: 3, hand: 0, cruise: 1.8, flee: 4.2, alert: 3.0, from: 6, to: 11, count: 1, len: 12, cm: 42, daily: 0.5 },
    clam: { name: '蛤蜊', zones: ['beach'], tier: 0, hand: 1, cruise: 0, flee: 0, alert: 0, from: 6, to: 24, count: 6, len: 7, cm: 5, still: true },
    crab: { name: '螃蟹', zones: ['beach', 'sea_shallow'], tier: 0, hand: 0.7, cruise: 0.6, flee: 2.2, alert: 1.6, from: 6, to: 24, count: 3, len: 9, cm: 13 },
    sardine: { name: '沙丁鱼', zones: ['sea_shallow'], tier: 1, hand: 0, cruise: 1.5, flee: 3.4, alert: 2.2, from: 6, to: 24, count: 8, len: 8, cm: 15 },
    bream: { name: '鲷鱼', zones: ['sea_shallow', 'sea_deep'], tier: 2, hand: 0, cruise: 1.2, flee: 3.2, alert: 2.4, from: 6, to: 20, count: 3, len: 12, cm: 35 },
    squid: { name: '鱿鱼', zones: ['sea_deep'], tier: 2, hand: 0, cruise: 1.0, flee: 3.8, alert: 2.2, from: 18, to: 24, count: 3, len: 11, cm: 28 },
    tuna: { name: '金枪鱼', zones: ['sea_far'], tier: 3, hand: 0, cruise: 2.2, flee: 4.6, alert: 3.2, from: 6, to: 24, count: 2, len: 15, cm: 110 },
    lobster: { name: '龙虾', zones: ['sea_far'], tier: 3, hand: 0, cruise: 0.4, flee: 1.8, alert: 1.6, from: 6, to: 24, count: 2, len: 11, cm: 34 },
  };

  // ---- 渔具：下标 = 渔具台等级。range 单位 格，hitR 单位 像素 ----
  G.TOOLS = [
    { name: '徒手', tier: 0, range: 1.5, cooldown: 0.5, hitR: 10, pierce: 1, hand: true },
    { name: '竹叉', tier: 1, range: 3, cooldown: 0.9, hitR: 8, pierce: 1, hand: false },
    { name: '铁叉', tier: 2, range: 4, cooldown: 0.8, hitR: 8, pierce: 1, hand: false },
    { name: '三齿钢叉', tier: 3, range: 5, cooldown: 0.7, hitR: 11, pierce: 1, hand: false },
    { name: '精钢鱼叉', tier: 3, range: 6, cooldown: 0.5, hitR: 11, pierce: 2, hand: false },
  ];
  G.SPEAR_SPEED = 10;      // 格/秒
  G.SPLASH_HAND = 2.5;     // 徒手水花惊动半径（格）
  G.SPLASH_SPEAR = 2;

  // ---- 灶台：下标 = 灶台等级 ----
  G.STOVE = [
    null,
    { slots: 1, speed: 1, tier: 1 },
    { slots: 2, speed: 1, tier: 2 },
    { slots: 2, speed: 1.25, tier: 3 },
    { slots: 3, speed: 1.5, tier: 4 },
    { slots: 4, speed: 2, tier: 5 },
  ];
  G.STOVE_QUEUE_MAX = 8;

  G.WOK_BATCH = [0, 4, 5, 6, 8, 10];   // 亲手掌勺，一锅最多几份

  // ---- 菜谱：time 单位 真实秒（慢煮、灶台速度 ×1 时），style 是掌勺的手法 ----
  // heat 翻面：看准火候点；toss 颠勺：跟着拍子点；stew 看火：按住加火、松手降温
  // hidden 的菜要在「试菜」里试出来，或者由熟客教会
  // serves 是一份料出几份菜，不写就是 1：大锅菜便宜，但一锅能喂饱好几桌
  G.RECIPES = {
    grilled_fish: { name: '烤小鱼', tier: 1, needs: { crucian: 1 }, time: 6, price: 16, style: 'heat' },
    salt_shrimp: { name: '盐焗溪虾', tier: 1, needs: { shrimp: 2 }, time: 6, price: 22, style: 'toss' },
    big_soup: { name: '大锅鱼汤', tier: 1, needs: { crucian: 1, shrimp: 1 }, time: 10, price: 10, style: 'stew', serves: 3 },
    clam_soup: { name: '蛤蜊汤', tier: 1, needs: { clam: 2 }, time: 8, price: 20, style: 'stew' },
    steamed_crab: { name: '清蒸螃蟹', tier: 1, needs: { crab: 1 }, time: 7, price: 24, style: 'toss' },
    carp_soup: { name: '奶白鲤鱼汤', tier: 1, needs: { carp: 1 }, time: 8, price: 28, style: 'stew' },
    braised_carp: { name: '红烧鲤鱼', tier: 2, needs: { carp: 1, spice: 1 }, time: 10, price: 44, style: 'heat' },
    fried_sardine: { name: '炸沙丁鱼', tier: 2, needs: { sardine: 2 }, time: 8, price: 36, style: 'heat' },
    spicy_crab: { name: '香辣蟹', tier: 2, needs: { crab: 1, spice: 1 }, time: 10, price: 40, style: 'toss' },
    steamed_bass: { name: '清蒸鲈鱼', tier: 3, needs: { bass: 1, veg: 1 }, time: 12, price: 70, style: 'stew' },
    bream_sushi: { name: '鲷鱼寿司', tier: 3, needs: { bream: 1, rice: 1 }, time: 10, price: 78, style: 'toss' },
    catfish_pot: { name: '鲶鱼炖锅', tier: 3, needs: { catfish: 1, veg: 2 }, time: 14, price: 90, style: 'stew' },
    squid_plate: { name: '铁板鱿鱼', tier: 4, needs: { squid: 1, spice: 1 }, time: 12, price: 96, style: 'heat' },
    tuna_bowl: { name: '金枪鱼盖饭', tier: 4, needs: { tuna: 1, rice: 2 }, time: 12, price: 170, style: 'toss' },
    lobster_feast: { name: '龙虾大餐', tier: 5, needs: { lobster: 1, veg: 1, spice: 1 }, time: 16, price: 220, style: 'heat' },
    trout_feast: { name: '金鳟宴', tier: 5, needs: { trout: 1, veg: 1, spice: 1 }, time: 16, price: 200, style: 'stew' },

    crucian_soup: { name: '鲫鱼青菜汤', tier: 1, needs: { crucian: 1, veg: 1 }, time: 8, price: 30, style: 'stew', hidden: true },
    shrimp_congee: { name: '溪虾粥', tier: 1, needs: { shrimp: 2, rice: 1 }, time: 8, price: 36, style: 'stew', hidden: true },
    clam_rice: { name: '蛤蜊炒饭', tier: 1, needs: { clam: 2, rice: 1 }, time: 8, price: 38, style: 'toss', hidden: true },
    spicy_shrimp: { name: '香辣虾', tier: 1, needs: { shrimp: 2, spice: 1 }, time: 7, price: 42, style: 'toss', hidden: true },
    crab_congee: { name: '蟹黄粥', tier: 1, needs: { crab: 1, rice: 1 }, time: 9, price: 44, style: 'stew', hidden: true },
    sweet_carp: { name: '糖醋鲤鱼', tier: 2, needs: { carp: 1, veg: 1 }, time: 10, price: 50, style: 'heat', hidden: true },
    sardine_rice: { name: '沙丁鱼拌饭', tier: 1, needs: { sardine: 1, rice: 1 }, time: 8, price: 40, style: 'heat', hidden: true },
    seafood_rice: { name: '海鲜烩饭', tier: 2, needs: { clam: 1, crab: 1, rice: 1 }, time: 11, price: 70, style: 'toss', hidden: true },
    harbor_pot: { name: '河海一锅鲜', tier: 2, needs: { carp: 1, crab: 1, veg: 1 }, time: 12, price: 92, style: 'stew', hidden: true },
    spicy_bass: { name: '藤椒鲈鱼', tier: 3, needs: { bass: 1, spice: 1 }, time: 11, price: 84, style: 'heat', hidden: true },
    squid_rice: { name: '墨汁鱿鱼饭', tier: 4, needs: { squid: 1, rice: 1 }, time: 12, price: 120, style: 'toss', hidden: true },
    lobster_congee: { name: '龙虾粥', tier: 5, needs: { lobster: 1, rice: 2 }, time: 16, price: 250, style: 'stew', hidden: true },

    // 试菜失败的产物：能端出去卖，但不在菜谱里
    hodgepodge: { name: '神秘大杂烩', tier: 1, needs: {}, time: 0, price: 12, odd: true },
  };
  G.DISH_ORDER = Object.keys(G.RECIPES);                               // 出餐台上可能有的菜
  G.RECIPE_ORDER = G.DISH_ORDER.filter((id) => !G.RECIPES[id].odd);    // 做得出来的菜
  /** 一份料出几份菜。 */
  G.serves = (id) => G.RECIPES[id].serves || 1;

  // ---- 货郎 ----
  G.SHOP = { veg: 5, rice: 6, spice: 8, wood: 4, stone: 6 };
  G.SHOP_ORDER = ['veg', 'rice', 'spice', 'wood', 'stone'];
  G.shopLimit = (restaurantLevel) => 40 + 20 * (restaurantLevel - 1);   // 木头、石头每天各限量

  // ---- 建筑：levels[n] 是升到 n 级的花费 ----
  const cost = (coins, wood, stone, hours, extra) => Object.assign({ coins, wood, stone, hours }, extra || {});
  G.BUILDINGS = {
    restaurant: {
      name: '小馆', max: 6, start: 1,
      levels: [null, null, cost(400, 20, 10, 2, { served: 15 }), cost(3000, 50, 30, 3, { served: 60 }),
        cost(9000, 90, 60, 4, { served: 150 }), cost(21000, 150, 110, 6, { served: 320 }), cost(48000, 240, 180, 8, { served: 600 })],
      tables: [0, 3, 4, 5, 6, 8, 10],
      bonus: [0, 0, 0.05, 0.10, 0.15, 0.20, 0.30],
      fame: [0, 1, 1.4, 1.8, 2.5, 3.2, 4],
      trap: [0, 10, 14, 18, 22, 26, 30],          // 鱼笼最多几条
      trapEvery: [0, 10, 8, 6.5, 5, 4, 4],        // 鱼笼几秒进一条
    },
    stove: {
      name: '灶台', max: 5, start: 1,
      levels: [null, null, cost(500, 10, 15, 1), cost(2600, 20, 35, 2), cost(8000, 40, 70, 3), cost(20000, 70, 120, 5)],
    },
    workshop: {
      name: '渔具台', max: 4, start: 0,
      levels: [null, cost(80, 12, 0, 1), cost(1200, 25, 20, 2), cost(6000, 45, 50, 3), cost(15000, 80, 100, 5)],
    },
    house: {
      name: '民居', max: 3, start: 0,
      levels: [null, cost(400, 25, 10, 2), cost(2000, 45, 30, 3), cost(6000, 80, 60, 4)],
    },
    garden: {
      name: '菜园', max: 3, start: 0,
      levels: [null, cost(300, 15, 5, 1), cost(1600, 30, 20, 2), cost(5000, 60, 45, 3)],
      yield: [0, 4, 8, 14],
    },
    storage: {
      name: '仓库', max: 3, start: 0,
      levels: [null, cost(300, 20, 10, 1), cost(1600, 40, 35, 2), cost(5000, 70, 80, 3)],
      cap: [30, 50, 90, 160],
    },
    pier: {
      name: '码头', max: 3, start: 0, reqRestaurant: 2,
      levels: [null, cost(1800, 60, 20, 3), cost(7000, 120, 50, 4), cost(18000, 200, 120, 6)],
      reach: [0, 35, 38, 38],     // 码头伸到的 y
      crowd: [1, 1, 1, 1.3],      // 旅客倍率
    },
  };
  G.HOUSE_IDS = ['house1', 'house2', 'house3', 'house4'];
  G.BUILDING_IDS = ['restaurant', 'stove', 'workshop', 'house1', 'house2', 'house3', 'house4', 'garden', 'storage', 'pier'];
  G.buildingDef = (id) => (id.indexOf('house') === 0 ? G.BUILDINGS.house : G.BUILDINGS[id]);
  G.buildingName = (id) => {
    const i = G.HOUSE_IDS.indexOf(id);
    return i >= 0 ? `民居${'一二三四'[i]}` : G.BUILDINGS[id].name;
  };

  /** 每一级带来什么，给建造面板显示。 */
  G.buildingEffect = (id, lv) => {
    if (lv <= 0) return '';
    const def = G.buildingDef(id);
    if (id === 'restaurant') return `${def.tables[lv]} 张桌` + (def.bonus[lv] ? `，菜价 +${Math.round(def.bonus[lv] * 100)}%，鱼笼装 ${def.trap[lv]} 条` : '');
    if (id === 'stove') {
      const s = G.STOVE[lv];
      return `${s.tier} 档菜谱，一锅 ${G.WOK_BATCH[lv]} 份，${s.slots} 个灶眼` + (s.speed > 1 ? `，慢煮 ×${s.speed}` : '');
    }
    if (id === 'workshop') { const t = G.TOOLS[lv]; return `${t.name}，射程 ${t.range} 格`; }
    if (def === G.BUILDINGS.house) return `${lv} 位居民`;
    if (id === 'garden') return `每天 ${def.yield[lv]} 份蔬菜`;
    if (id === 'storage') return `生鲜上限 ${def.cap[lv]}`;
    if (id === 'pier') return lv === 1 ? '可叉深海鱼' : lv === 2 ? '可叉远海鱼' : '灯塔，旅客更多';
    return '';
  };

  // ---- 岗位 ----
  G.JOBS = {
    fisher: { name: '渔夫', wage: 90, from: 8, to: 20, max: 3, desc: '8–20 点去抓鱼，鱼直接进鱼篓' },
    chef: { name: '厨师', wage: 120, max: 1, desc: '营业时守着灶台，自动把菜备齐' },
    waiter: { name: '服务员', wage: 90, max: 3, desc: '营业时自动上菜，先照顾最着急的' },
    laborer: { name: '杂工', wage: 75, from: 8, to: 20, max: 3, desc: '8–20 点砍柴采石，早上收菜园' },
  };
  G.JOB_ORDER = ['fisher', 'chef', 'waiter', 'laborer'];
  G.FISHER_RATE = 1.2;                              // 每游戏小时带回的鱼
  G.LABORER_RATE = { wood: 2, stone: 1.5 };         // 每游戏小时

  // ---- 客人与口碑 ----
  G.CUSTOMER = {
    decide: 1.6, eat: 5,
    patienceQueue: 25, patienceTraveler: 45, patienceResident: 55,
    queueMax: 3,
    tip: 0.25,
    residentMeal: 0.8,
    // [起, 止, 每游戏小时旅客数]
    rates: [[6, 11, 4.5], [11, 14, 7], [14, 17, 4.5], [17, 21, 7.5], [21, 24, 4.5]],
    meals: [[11, 14], [17, 21]],
    soonUntil: 12,          // 头一天这个钟点之前，有菜、店里一空，门口马上来一位
  };
  // ---- 各式客人：累计接待到 from 位之后，每位旅客有 chance 的机会是这种 ----
  G.MOODS = {
    rush: { name: '急性子', from: 12, chance: 0.08 },      // 等不了多久，小费三倍
    big: { name: '大胃王', from: 20, chance: 0.07 },       // 连点三道
    critic: { name: '美食家', from: 30, chance: 0.07 },    // 吃到完美的菜付双倍
  };

  G.REP = { start: 30, served: 0.5, fast: 0.5, critic: 2, angry: -2, nothing: -1, rush: -1 };

  G.NAMES = ['阿木', '小满', '秋生', '杏儿', '石头', '阿澄', '月牙', '大福', '小鹿', '茶茶', '阿舟', '苗苗', '冬青', '柚子', '阿拙', '禾禾'];

  // ---- 任务：cur(state) 返回当前进度，全部是对状态的纯函数 ----
  const caught = (s, ...ids) => ids.reduce((a, id) => a + (s.stats.caught[id] || 0), 0);
  const maxHouse = (s) => Math.max(...G.HOUSE_IDS.map((id) => s.buildings[id] || 0));
  G.QUESTS = [
    { id: 'river', text: '走到小河边', hint: '小河在小馆西边，沿着土路一直往左走就到了。', goal: 1, reward: 10, cur: (s) => (s.flags.reachedRiver ? 1 : 0) },
    // 保留旧任务标识与顺序，已有存档可继续。
    { id: 'hand3', text: '抓 1 条小鲫鱼或 2 只溪虾', hint: '点浅水里的小鲫鱼或溪虾，走近后会自动抓一次。', goal: 1, reward: 20, cur: (s) => caught(s, 'crucian') + Math.floor(caught(s, 'shrimp') / 2) },
    { id: 'cook2', text: '在灶台做第一道菜', hint: '点前往，走到灶台选一道菜。下锅后踩准火候，出锅的菜更值钱。', goal: 1, reward: 20, cur: (s) => s.stats.cookedTotal },
    { id: 'serve3', text: '营业并接待第一位客人', hint: '开门后点客人头上的菜，端过去，等客人吃完付钱。', goal: 1, reward: 50, cur: (s) => s.stats.served },
    { id: 'wood12', text: '收集 12 木头', hint: '点树就会去砍，一棵树砍 3 下得 3 木头。货郎那里也能买。', goal: 12, reward: 30, cur: (s) => s.wood },
    { id: 'workshop', text: '建造渔具台', hint: '点小馆西边那块空地，或者点底部的“建造”，选渔具台。', goal: 1, reward: 50, cur: (s) => s.buildings.workshop },
    { id: 'carp2', text: '用鱼叉叉到 2 条鲤鱼', hint: '有了竹叉，圈变大了。点圈里的鲤鱼；叉子飞过去要一点时间，瞄它前面一点。', goal: 2, reward: 60, cur: (s) => caught(s, 'carp') },
    { id: 'stone10', text: '收集 10 石头', hint: '点石头就会去敲，一块石头敲 3 下得 3 石头。货郎那里也能买。', goal: 10, reward: 40, cur: (s) => s.stone },
    { id: 'rest2', text: '小馆升到 2 级', hint: '在“建造”里升级小馆，要先累计接待 15 位客人。', goal: 2, reward: 150, cur: (s) => s.buildings.restaurant },
    { id: 'stove2', text: '灶台升到 2 级并做一份红烧鲤鱼', hint: '在“建造”里升级灶台。红烧鲤鱼要鲤鱼和香料，香料找货郎买。', goal: 1, reward: 200, cur: (s) => (s.buildings.stove >= 2 && (s.stats.cooked.braised_carp || 0) >= 1 ? 1 : 0) },
    { id: 'house', text: '盖第一间民居', hint: '点东边村子里的空地盖一间民居，盖好就会搬来一位居民。', goal: 1, reward: 200, cur: (s) => Math.min(1, maxHouse(s)) },
    { id: 'hire', text: '雇一位居民上班', hint: '点底部的“居民”，给他安排一个岗位。', goal: 1, reward: 200, cur: (s) => (s.residents.some((r) => r.job) ? 1 : 0) },
    { id: 'storage', text: '建造仓库', hint: '在“建造”里盖仓库，鱼篓就能装更多。', goal: 1, reward: 200, cur: (s) => s.buildings.storage },
    { id: 'garden', text: '建造菜园并收获一次', hint: '在“建造”里盖菜园。菜熟了以后，点菜园收菜。', goal: 1, reward: 300, cur: (s) => (s.buildings.garden >= 1 && s.stats.harvests >= 1 ? 1 : 0) },
    { id: 'pier', text: '建造码头', hint: '码头的牌子立在沙滩上。盖好就能走到海面上去，要小馆 2 级。', goal: 1, reward: 600, cur: (s) => s.buildings.pier },
    { id: 'bream', text: '叉到一条鲷鱼', hint: '鲷鱼在海里，白天才有，要铁叉（渔具台 2 级）才叉得住。', goal: 1, reward: 500, cur: (s) => caught(s, 'bream') },
    { id: 'rest3', text: '小馆升到 3 级', hint: '继续接待客人、攒材料，在“建造”里升级小馆。', goal: 3, reward: 1000, cur: (s) => s.buildings.restaurant },
    { id: 'star3', text: '口碑达到 3 星', hint: '上菜快一点，别让客人空等，口碑就会涨。', goal: 3, reward: 800, cur: (s) => G.stars(s) },
    { id: 'res6', text: '居民达到 6 人', hint: '多盖几间民居，或者给民居加盖：每升一级多住一位。', goal: 6, reward: 1500, cur: (s) => s.residents.length },
    { id: 'day1500', text: '单日收入达到 8000', hint: '多备些贵的菜，雇厨师和服务员帮忙，一天卖够 8000。', goal: 8000, reward: 2000, cur: (s) => Math.max(s.stats.bestDay, s.stats.earnedToday) },
    { id: 'tuna', text: '叉到一条金枪鱼', hint: '金枪鱼在远海，要码头 2 级，还要三齿钢叉（渔具台 3 级）。', goal: 1, reward: 2500, cur: (s) => caught(s, 'tuna') },
    { id: 'rest6', text: '小馆升到 6 级', hint: '把小馆一路升到 6 级，变成海边大餐馆。', goal: 6, reward: 6000, cur: (s) => s.buildings.restaurant },
    { id: 'gold', text: '挂上一块金匾', hint: '鱼宴隔几天办一场，提前两天贴告示。先把鱼攒够，当天多卖主题菜。', goal: 1, reward: 4000, cur: (s) => Object.values(s.plaques).filter((m) => m === 3).length },
    { id: 'sign', text: '练成一道招牌菜', hint: '同一道菜亲手掌勺，先成拿手菜，再练就是招牌。火候越准，练得越快。', goal: 1, reward: 4000, cur: (s) => Object.keys(s.craft).filter((id) => G.Craft.level(s, id) >= 3).length },
    { id: 'ship10', text: '货船满载 10 次', hint: '货船早上 8 点靠岸，17 点开走。三箱都交齐，就算一次满载。', goal: 10, reward: 6000, cur: (s) => s.boat.loads },
    { id: 'plaques7', text: '七种鱼宴的匾都挂上', hint: '每场鱼宴换一个主题，没得过匾的先轮到。点顶上的日期，看还差哪几块。', goal: 7, reward: 12000, cur: (s) => Object.keys(s.plaques).length },
  ];
})(globalThis.G = globalThis.G || {});
