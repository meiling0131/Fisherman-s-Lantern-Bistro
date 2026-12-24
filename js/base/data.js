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
    // 邻镇水里的鱼，见 places/town.js
    loach: { name: '银鳅', kind: 'fish' },
    char: { name: '雪鳟', kind: 'fish' },
    // 外海的，见 places/sea.js
    hairtail: { name: '带鱼', kind: 'fish' },
    croaker: { name: '黄鱼', kind: 'fish' },
    flyfish: { name: '飞鱼', kind: 'fish' },
    urchin: { name: '海胆', kind: 'fish' },
    grouper: { name: '石斑', kind: 'fish' },
    sailfish: { name: '旗鱼', kind: 'fish' },
    veg: { name: '蔬菜', kind: 'side' },
    rice: { name: '大米', kind: 'side' },
    spice: { name: '香料', kind: 'side' },
    // 时令料：地上长的，走过去就捡，见 village/forage.js
    osmanthus: { name: '桂花', kind: 'side' },
    bamboo: { name: '冬笋', kind: 'side' },
    mugwort: { name: '艾草', kind: 'side' },
    leaf: { name: '荷叶', kind: 'side' },
    flour: { name: '面粉', kind: 'side' },
    sugar: { name: '糖', kind: 'side' },
    // 邻镇市集上的料
    cumin: { name: '孜然', kind: 'side' },
    chili: { name: '辣椒', kind: 'side' },
    butter: { name: '酥油', kind: 'side' },
    berry: { name: '沙棘', kind: 'side' },
    // 改良菜用的，见 shop/flavor.js
    soy: { name: '酱油', kind: 'side' },
    vinegar: { name: '陈醋', kind: 'side' },
    pepper: { name: '胡椒', kind: 'side' },          // 只有海上的大商船才有
    // 节气的料：货郎只在那三天卖，见 shop/terms.js
    persimmon: { name: '柿子', kind: 'side', term: true },
    radish: { name: '萝卜', kind: 'side', term: true },
    tofu: { name: '豆腐', kind: 'side', term: true },
    mushroom: { name: '香菇', kind: 'side', term: true },
    lamb: { name: '羊肉', kind: 'side', term: true },
    bean: { name: '豆子', kind: 'side', term: true },
    pear: { name: '梨', kind: 'side', term: true },
    cress: { name: '荠菜', kind: 'side', term: true },
    toon: { name: '香椿', kind: 'side', term: true },
    egg: { name: '鸡蛋', kind: 'side', term: true },
    plum: { name: '青梅', kind: 'side', term: true },
    melon: { name: '西瓜', kind: 'side', term: true },
    duck: { name: '鸭子', kind: 'side', term: true },
    wine: { name: '米酒', kind: 'side', term: true },
    taro: { name: '芋头', kind: 'side', term: true },
  };

  // ---- 五种味道：各地人的口味、改良菜都按这五样算，一样 0–3 ----
  G.TASTES = { salt: '咸', sweet: '甜', sour: '酸', hot: '辣', aroma: '香' };
  G.MUCH = ['不要', '一点点', '要', '越多越好'];      // 口味本上，0–3 怎么写

  // ---- 鱼：速度单位 格/秒，警觉半径单位 格，len 是精灵长度（像素），cm 是常见个头（厘米） ----
  // town 的鱼只在那个镇子的水里有；town 是 sea 的在外海，成群地游，开船去捞，不归 village/fishing.js 管，见 places/sea.js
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
    loach: { name: '银鳅', zones: ['oasis'], tier: 1, hand: 0, cruise: 0.9, flee: 2.6, alert: 1.8, from: 6, to: 24, count: 7, len: 10, cm: 18, town: 'sand' },
    char: { name: '雪鳟', zones: ['ice'], tier: 1, hand: 0, cruise: 1.1, flee: 2.8, alert: 1.8, from: 6, to: 24, count: 5, len: 12, cm: 40, town: 'snow' },
    hairtail: { name: '带鱼', zones: [], tier: 2, hand: 0, cruise: 0.9, flee: 3.2, alert: 3, from: 17, to: 24, count: 0, len: 16, cm: 70, town: 'sea' },
    croaker: { name: '黄鱼', zones: [], tier: 2, hand: 0, cruise: 0.8, flee: 3.0, alert: 3, from: 6, to: 17, count: 0, len: 11, cm: 30, town: 'sea' },
    flyfish: { name: '飞鱼', zones: [], tier: 2, hand: 0, cruise: 1.4, flee: 4.6, alert: 3, from: 6, to: 24, count: 0, len: 11, cm: 26, town: 'sea' },
    urchin: { name: '海胆', zones: [], tier: 1, hand: 0, cruise: 0, flee: 0, alert: 0, from: 6, to: 24, count: 0, len: 8, cm: 7, town: 'sea', still: true },
    grouper: { name: '石斑', zones: [], tier: 2, hand: 0, cruise: 0.6, flee: 3.6, alert: 3, from: 6, to: 24, count: 0, len: 14, cm: 65, town: 'sea' },
    sailfish: { name: '旗鱼', zones: [], tier: 3, hand: 0, cruise: 2.2, flee: 7, alert: 4, from: 6, to: 17, count: 0, len: 24, cm: 210, town: 'sea' },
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
  // season 的菜只在那一季做；fest 的菜要在节庆台上学会（或者自己试出来），只在节前两天到节后一天做。
  // 这两种都跟着灶台长价（SEASONAL），到了后头也还值得做
  // town 的菜是邻镇的当地菜：在镇上学会了才有；town 是 sea 的，跟海上的人学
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

    osmanthus_cake: { name: '桂花糕', tier: 1, needs: { osmanthus: 1, rice: 1 }, time: 8, price: 34, style: 'stew', season: 'autumn' },
    osmanthus_crab: { name: '桂花蒸蟹', tier: 2, needs: { crab: 1, osmanthus: 1 }, time: 9, price: 52, style: 'toss', season: 'autumn', term: 1 },
    bamboo_carp: { name: '冬笋鱼片', tier: 2, needs: { carp: 1, bamboo: 1 }, time: 10, price: 56, style: 'heat', season: 'winter' },
    winter_pot: { name: '暖锅', tier: 2, needs: { shrimp: 2, bamboo: 1, spice: 1 }, time: 12, price: 66, style: 'stew', season: 'winter' },
    qingtuan: { name: '青团', tier: 1, needs: { mugwort: 1, rice: 1 }, time: 8, price: 36, style: 'stew', season: 'spring', term: 13 },
    mugwort_clam: { name: '艾香煎蛤', tier: 2, needs: { clam: 2, mugwort: 1 }, time: 9, price: 52, style: 'heat', season: 'spring' },
    leaf_carp: { name: '荷叶蒸鲤', tier: 2, needs: { carp: 1, leaf: 1 }, time: 11, price: 58, style: 'stew', season: 'summer' },
    leaf_rice: { name: '荷香虾仁饭', tier: 2, needs: { shrimp: 2, leaf: 1, rice: 1 }, time: 10, price: 56, style: 'toss', season: 'summer' },

    dumplings: { name: '冬至饺子', tier: 1, needs: { shrimp: 1, veg: 1, flour: 1 }, time: 9, price: 46, style: 'stew', fest: 'solstice' },
    new_year_carp: { name: '年年有余', tier: 2, needs: { carp: 1, veg: 1, spice: 1 }, time: 12, price: 72, style: 'heat', fest: 'eve' },
    tangyuan: { name: '元宵汤圆', tier: 1, needs: { rice: 1, sugar: 1 }, time: 8, price: 38, style: 'stew', fest: 'lantern' },
    zongzi: { name: '端午粽子', tier: 1, needs: { rice: 2, leaf: 1 }, time: 10, price: 46, style: 'stew', fest: 'dragon' },
    qiaoguo: { name: '七夕巧果', tier: 1, needs: { flour: 1, sugar: 1 }, time: 7, price: 36, style: 'heat', fest: 'seven' },
    mooncake: { name: '中秋月饼', tier: 2, needs: { flour: 1, sugar: 1, osmanthus: 1 }, time: 10, price: 60, style: 'heat', fest: 'moon' },

    // 节气菜：一个节气一道，term 是第几个节气；前一天到后一天做得了，见 shop/terms.js。寒露的桂花蒸蟹、清明的青团在上面
    persimmon_cake: { name: '柿子饼', tier: 1, needs: { persimmon: 1, flour: 1 }, time: 7, price: 32, style: 'heat', term: 2 },
    radish_crucian: { name: '萝卜鲫鱼汤', tier: 1, needs: { crucian: 1, radish: 1 }, time: 9, price: 34, style: 'stew', term: 3 },
    tofu_pot: { name: '白菜豆腐锅', tier: 1, needs: { tofu: 1, veg: 1 }, time: 9, price: 30, style: 'stew', term: 4 },
    mushroom_rice: { name: '香菇鱼片饭', tier: 1, needs: { mushroom: 1, rice: 1, crucian: 1 }, time: 9, price: 44, style: 'toss', term: 5 },
    lamb_soup: { name: '羊肉汤', tier: 1, needs: { lamb: 1, radish: 1 }, time: 10, price: 58, style: 'stew', term: 6 },
    laba_congee: { name: '腊八粥', tier: 1, needs: { rice: 1, bean: 1 }, time: 10, price: 13, style: 'stew', term: 7, serves: 3 },
    babao_rice: { name: '八宝饭', tier: 1, needs: { rice: 1, bean: 1, sugar: 1 }, time: 9, price: 38, style: 'stew', term: 8 },
    spring_pancake: { name: '春饼', tier: 1, needs: { flour: 1, veg: 1 }, time: 7, price: 30, style: 'heat', term: 9 },
    wonton: { name: '荠菜馄饨', tier: 1, needs: { cress: 1, flour: 1 }, time: 8, price: 34, style: 'stew', term: 10 },
    pear_soup: { name: '冰糖炖梨', tier: 1, needs: { pear: 1, sugar: 1 }, time: 9, price: 34, style: 'stew', term: 11 },
    spring_soup: { name: '春菜鱼片汤', tier: 1, needs: { carp: 1, cress: 1 }, time: 9, price: 46, style: 'stew', term: 12 },
    toon_egg: { name: '香椿炒蛋', tier: 1, needs: { toon: 1, egg: 1 }, time: 6, price: 38, style: 'toss', term: 14 },
    tea_egg: { name: '五香蛋', tier: 1, needs: { egg: 2, spice: 1 }, time: 9, price: 40, style: 'stew', term: 15 },
    bitter_greens: { name: '凉拌苦菜', tier: 1, needs: { cress: 1, vinegar: 1 }, time: 5, price: 32, style: 'toss', term: 16 },
    plum_fish: { name: '青梅蒸鱼', tier: 1, needs: { carp: 1, plum: 1 }, time: 9, price: 48, style: 'heat', term: 17 },
    cold_noodle: { name: '过水凉面', tier: 1, needs: { flour: 1, veg: 1, vinegar: 1 }, time: 7, price: 40, style: 'toss', term: 18 },
    bean_soup: { name: '绿豆汤', tier: 1, needs: { bean: 1, sugar: 1 }, time: 10, price: 13, style: 'stew', term: 19, serves: 3 },
    plum_soup: { name: '酸梅汤', tier: 1, needs: { plum: 1, sugar: 1 }, time: 10, price: 14, style: 'stew', term: 20, serves: 3 },
    melon_ice: { name: '西瓜酪', tier: 1, needs: { melon: 1, sugar: 1 }, time: 6, price: 38, style: 'toss', term: 21 },
    duck_soup: { name: '萝卜老鸭汤', tier: 1, needs: { duck: 1, radish: 1 }, time: 11, price: 56, style: 'stew', term: 22 },
    wine_dumpling: { name: '酒酿圆子', tier: 1, needs: { wine: 1, rice: 1 }, time: 8, price: 36, style: 'stew', term: 23 },
    osmanthus_taro: { name: '桂花芋头', tier: 1, needs: { taro: 1, osmanthus: 1 }, time: 8, price: 40, style: 'heat', term: 24 },

    cumin_loach: { name: '孜然烤鳅', tier: 3, needs: { loach: 1, cumin: 1 }, time: 10, price: 120, style: 'heat', town: 'sand' },
    butter_char: { name: '酥油煎雪鳟', tier: 4, needs: { char: 1, butter: 1 }, time: 12, price: 180, style: 'heat', town: 'snow' },
    chili_loach: { name: '红油银鳅锅', tier: 4, needs: { loach: 1, chili: 1, veg: 1 }, time: 14, price: 210, style: 'stew', town: 'sand' },
    berry_char: { name: '沙棘雪鳟煲', tier: 5, needs: { char: 1, berry: 1, rice: 1 }, time: 15, price: 290, style: 'stew', town: 'snow' },

    salt_hairtail: { name: '椒盐带鱼', tier: 2, needs: { hairtail: 1, spice: 1 }, time: 9, price: 130, style: 'toss', town: 'sea' },
    croaker_noodle: { name: '黄鱼面', tier: 3, needs: { croaker: 1, flour: 1 }, time: 11, price: 170, style: 'stew', town: 'sea' },
    urchin_rice: { name: '海胆拌饭', tier: 3, needs: { urchin: 1, rice: 1 }, time: 9, price: 190, style: 'heat', town: 'sea' },
    flyfish_ball: { name: '飞鱼籽饭团', tier: 4, needs: { flyfish: 2, rice: 1 }, time: 10, price: 230, style: 'toss', town: 'sea' },
    squirrel_grouper: { name: '松鼠石斑', tier: 4, needs: { grouper: 1, sugar: 1, vinegar: 1 }, time: 14, price: 320, style: 'heat', town: 'sea' },
    pepper_sailfish: { name: '胡椒旗鱼排', tier: 5, needs: { sailfish: 1, pepper: 1 }, time: 14, price: 430, style: 'heat', town: 'sea' },
    seven_pot: { name: '七盏锅', tier: 5, needs: { hairtail: 1, croaker: 1, urchin: 1, grouper: 1, pepper: 1 }, time: 18, price: 780, style: 'stew', town: 'sea' },

    // 试菜失败的产物：能端出去卖，但不在菜谱里
    hodgepodge: { name: '神秘大杂烩', tier: 1, needs: {}, time: 0, price: 12, odd: true },
  };
  G.DISH_ORDER = Object.keys(G.RECIPES);                               // 出餐台上可能有的菜
  G.RECIPE_ORDER = G.DISH_ORDER.filter((id) => !G.RECIPES[id].odd);    // 做得出来的菜
  G.SEASONAL = [1, 1, 1, 1.5, 1.9, 2.4];      // 时令菜、节日菜、节气菜卖几倍价，下标是灶台等级
  /** 一份料出几份菜。 */
  G.serves = (id) => G.RECIPES[id].serves || 1;

  // ---- 货郎 ----
  G.SHOP = { veg: 5, rice: 6, spice: 8, osmanthus: 10, bamboo: 10, mugwort: 10, leaf: 10, flour: 7, sugar: 7, cumin: 18, chili: 15, butter: 21, berry: 15, soy: 8, vinegar: 8, pepper: 24,
    persimmon: 8, radish: 6, tofu: 7, mushroom: 9, lamb: 16, bean: 6, pear: 8, cress: 7, toon: 10, egg: 6, plum: 8, melon: 10, duck: 16, wine: 10, taro: 8, wood: 4, stone: 6 };      // 邻镇的料比当地贵一半；胡椒货郎没有，写个价是给大集估货用的
  G.SHOP_ORDER = Object.keys(G.SHOP);          // 今天摆出来的是其中几样，见 G.Building.shopList
  G.shopLimit = (restaurantLevel) => 40 + 20 * (restaurantLevel - 1);   // 木头、石头一车各有多少，见 village/building.js

  // ---- 建筑：levels[n] 是升到 n 级的花费 ----
  const cost = (coins, wood, stone, hours, extra) => Object.assign({ coins, wood, stone, hours }, extra || {});
  G.BUILDINGS = {
    // served 是升级的快慢：一天接待 90–160 位，钱花在哪都一样快；造价管的是钱往哪儿花。改营业钟点、桌数、客流时要一起看
    restaurant: {
      name: '小馆', max: 6, start: 1,
      levels: [null, null, cost(800, 20, 10, 2, { served: 25 }), cost(6000, 50, 30, 3, { served: 450 }),
        cost(20000, 90, 60, 4, { served: 900 }), cost(52000, 150, 110, 6, { served: 1600 }), cost(120000, 240, 180, 8, { served: 2600 })],
      tables: [0, 3, 4, 5, 6, 8, 10],
      bonus: [0, 0, 0.05, 0.10, 0.15, 0.20, 0.30],
      fame: [0, 1, 1.4, 1.8, 2.5, 3.2, 4],
      trap: [0, 10, 14, 18, 22, 26, 30],          // 鱼笼最多几条
      trapEvery: [0, 10, 8, 6.5, 5, 4, 4],        // 鱼笼几秒进一条
    },
    stove: {
      name: '灶台', max: 5, start: 1,
      levels: [null, null, cost(700, 10, 15, 1), cost(4500, 20, 35, 2), cost(16000, 40, 70, 3), cost(45000, 70, 120, 5)],
    },
    workshop: {
      name: '渔具台', max: 4, start: 0,
      levels: [null, cost(80, 12, 0, 1), cost(2000, 25, 20, 2), cost(12000, 45, 50, 3), cost(32000, 80, 100, 5)],
    },
    house: {
      name: '民居', max: 3, start: 0,
      levels: [null, cost(500, 25, 10, 2), cost(3200, 45, 30, 3), cost(10000, 80, 60, 4)],
    },
    garden: {
      name: '菜园', max: 3, start: 0,
      levels: [null, cost(300, 15, 5, 1), cost(1600, 30, 20, 2), cost(5000, 60, 45, 3)],
      yield: [0, 4, 8, 14],
    },
    storage: {
      name: '仓库', max: 5, start: 0,
      levels: [null, cost(400, 20, 10, 1), cost(2400, 40, 35, 2), cost(8000, 70, 80, 3), cost(24000, 160, 80, 4), cost(60000, 260, 160, 6)],
      cap: [30, 50, 90, 160, 250, 400],
    },
    // 工棚：有了它才请得到工匠，一位工匠能多盖一处。crew 能请几位，hurry 工期打几折
    yard: {
      name: '工棚', max: 3, start: 0, reqRestaurant: 2, req: [0, 2, 4, 5],
      levels: [null, cost(1500, 50, 25, 2), cost(12000, 100, 80, 4), cost(45000, 200, 170, 6)],
      crew: [0, 1, 2, 2], hurry: [1, 1, 1, 0.7],
      gives: ['', '能请 1 位工匠，同时盖两处', '能请 2 位工匠，同时盖三处', '不管盖什么，工期都短三成'],
      done: ['', '工棚搭好了，能请一位工匠', '工棚宽敞了，能请两位工匠', '工棚添了吊架，工期短三成'],
    },
    pier: {
      name: '码头', max: 3, start: 0, reqRestaurant: 2,
      levels: [null, cost(1800, 60, 20, 3), cost(7000, 120, 50, 4), cost(18000, 200, 120, 6)],
      reach: [0, 35, 38, 38],     // 码头伸到的 y
      crowd: [1, 1, 1, 1.3],      // 旅客倍率
    },
    // ---- 自动的：鱼笼多几只、渔机自己捞、运输线自己送，见 village/trap.js、village/auto.js ----
    traps: {
      name: '鱼笼', max: 4, start: 0,
      levels: [null, cost(300, 15, 0, 1), cost(1400, 30, 0, 2), cost(4000, 50, 10, 2), cost(9600, 80, 20, 3)],
    },
    // rate 每游戏小时出几件，cap 箱子装几件，gets 每升一级多出什么
    wheel: {
      name: '捞鱼水车', max: 5, start: 0, reqRestaurant: 2,
      levels: [null, cost(1900, 40, 20, 2), cost(6400, 60, 40, 3), cost(19000, 100, 80, 4), cost(48000, 160, 140, 5), cost(112000, 240, 220, 6)],
      rate: [0, 3, 4.5, 6, 8, 10], cap: [0, 12, 20, 30, 45, 60],
      gets: [[], ['crucian', 'shrimp'], ['carp'], ['bass'], ['catfish'], []],
    },
    net: {
      name: '起网机', max: 5, start: 0, reqRestaurant: 3, needs: { pier: 1 },
      levels: [null, cost(4800, 60, 30, 3), cost(14000, 90, 60, 4), cost(38000, 140, 120, 5), cost(88000, 220, 200, 6), cost(176000, 320, 300, 8)],
      rate: [0, 3, 4.5, 6, 8, 10], cap: [0, 12, 20, 30, 45, 60],
      gets: [[], ['clam', 'crab'], ['sardine'], ['bream'], ['squid'], ['tuna']],
    },
    line: {
      name: '运输线', max: 5, start: 0, reqRestaurant: 3,
      levels: [null, cost(4000, 50, 10, 2), cost(14000, 90, 40, 3), cost(42000, 150, 120, 4), cost(96000, 220, 200, 6), cost(208000, 320, 300, 8)],
      needsAt: { 3: { road: 1 } },
      parts: ['', '竹水槽', '海边索道', '东山索道', '货郎专线', '曲水流觞'],
      gives: ['', '鱼笼、水车的鱼自己进厨房', '起网机的鱼自己进仓库，菜园熟了自己收', '东山的木头、石头自己进库', '青菜、米、香料快没了自动补', '做好的菜顺着水道漂到桌边'],
    },
    // ---- 东山：修通了路才上得去。req 是每一级要小馆几级 ----
    road: {
      name: '东山路', max: 3, start: 0, reqRestaurant: 3, req: [0, 3, 4, 5],
      levels: [null, cost(4800, 40, 0, 3), cost(19000, 80, 60, 5), cost(48000, 140, 120, 6)],
      gives: ['', '东山的雾散了，能上山砍树采石，造伐木风车和采石吊架', '通到大漠，驿站有车去月牙镇', '通到雪岭，驿站有车去云顶镇'],
    },
    lumber: {
      name: '伐木风车', max: 5, start: 0, reqRestaurant: 3, needs: { road: 1 }, unit: '根', thing: '木头',
      levels: [null, cost(3200, 20, 40, 2), cost(11000, 30, 80, 3), cost(29000, 40, 140, 4), cost(72000, 60, 220, 5), cost(144000, 80, 320, 6)],
      rate: [0, 6, 10, 16, 24, 36], cap: [0, 60, 100, 160, 240, 360],
      gets: [[], ['wood'], [], [], [], []],
    },
    quarry: {
      name: '采石吊架', max: 5, start: 0, reqRestaurant: 3, needs: { road: 1 }, unit: '块', thing: '石头',
      levels: [null, cost(3200, 40, 20, 2), cost(11000, 80, 30, 3), cost(29000, 140, 40, 4), cost(72000, 220, 60, 5), cost(144000, 320, 80, 6)],
      rate: [0, 5, 8, 13, 20, 30], cap: [0, 50, 80, 130, 200, 300],
      gets: [[], ['stone'], [], [], [], []],
    },
    // ---- 小馆的二楼，见 places/inn.js ----
    inn: {
      name: '客栈', max: 5, start: 0, reqRestaurant: 4, req: [0, 4, 4, 5, 5, 6],
      levels: [null, cost(13000, 120, 60, 4), cost(32000, 160, 120, 5), cost(77000, 220, 200, 6), cost(160000, 300, 280, 8), cost(320000, 420, 400, 10)],
      rooms: [0, 2, 3, 4, 5, 5], price: [0, 500, 700, 1000, 1400, 2200],
    },
    // ---- 沙滩上的船坞：故事讲到了才有，见 places/sea.js ----
    dock: {
      name: '船坞', max: 5, start: 0, reqRestaurant: 3, req: [0, 3, 3, 4, 5, 6], needs: { pier: 1 }, story: true,
      levels: [null, cost(2500, 60, 10, 3), cost(9000, 90, 40, 4), cost(24000, 140, 90, 5), cost(60000, 200, 180, 6), cost(120000, 300, 280, 8)],
      parts: ['', '一条小船', '竹篷大舱', '三角帆', '暖炉', '铜灯'],
      gives: ['', '装 8 份菜，能开到外海去', '装 16 份菜，凉得慢一点', '装 20 份菜，快三成，顶着风也走得动', '装 24 份菜，菜凉得慢一大半，一晚有四盏灯等着', '装 32 份菜，船灯照得老远，开得最快，一晚有五盏灯等着'],
    },
    // ---- 村口外头的海湾，见 places/bazaar.js ----
    bazaar: {
      name: '海湾大集', max: 5, start: 0, reqRestaurant: 2, req: [0, 2, 3, 4, 5, 6],
      levels: [null, cost(1200, 30, 20, 3), cost(5000, 60, 40, 4), cost(24000, 110, 90, 5), cost(56000, 170, 140, 6), cost(128000, 240, 220, 8)],
      gives: ['', '收货摊、鲜货摊、自家摊位，逢三赶集', '套圈、捞金鱼，玩出彩头能换摆设', '布庄卖衣裳，沙滩上赛螃蟹', '戏台，赶集的晚上唱戏', '观海轮，坐上去看海，晚上客人多两成'],
      done: ['', '海湾大集开张了', '套圈和捞金鱼开摊了', '布庄开张，螃蟹也上了跑道', '戏台搭好了，赶集的晚上有戏看', '观海轮转起来了'],
    },
    // ---- 自己住的小屋，见 places/home.js、places/decor.js。size 是屋里几格宽、几格高（连墙算），rows 是后墙能挂几排；第几天能动工见 village/gates.js ----
    cottage: {
      name: '小屋', max: 5, start: 1, req: [0, 1, 1, 3, 4, 5],
      levels: [null, null, cost(600, 30, 10, 2), cost(5000, 90, 50, 3), cost(22000, 160, 120, 5), cost(70000, 260, 220, 7)],
      size: [null, [9, 9], [13, 10], [16, 12], [20, 14], [24, 16]], rows: [0, 1, 2, 2, 2, 2],
      gives: ['', '一张床，一张桌，转得开身', '宽出四格，后墙抬高，上下能挂两排', '再宽三格、深两格，大件摆得开', '再宽四格、深两格，后墙能挂三十来样', '屋里最大，抵得上六间旧屋，多一扇看海的落地窗'],
      done: ['', '', '小屋扩好了', '小屋又扩了一回', '小屋又扩了一回', '小屋全盖好了'],
    },
  };
  // 仓库能盖三座：造价一样，名字、先要有什么、多放多少不一样，装的加在一起
  G.STORE_IDS = ['storage', 'storage2', 'storage3'];
  const store = (name, reqRestaurant, needs) => Object.assign({}, G.BUILDINGS.storage, { name, reqRestaurant, needs, cap: [0, 30, 60, 120, 200, 320] });
  G.BUILDINGS.storage2 = store('二号仓库', 3, { storage: 2 });
  G.BUILDINGS.storage3 = store('三号仓库', 4, { storage2: 2 });
  G.HOUSE_IDS = ['house1', 'house2', 'house3', 'house4'];
  G.BUILDING_IDS = ['restaurant', 'stove', 'workshop', 'house1', 'house2', 'house3', 'house4', 'garden', 'storage', 'pier', 'traps', 'wheel', 'net', 'line', 'road', 'lumber', 'quarry', 'inn', 'bazaar', 'dock', 'yard', 'storage2', 'storage3', 'cottage'];
  G.buildingDef = (id) => (id.indexOf('house') === 0 ? G.BUILDINGS.house : G.BUILDINGS[id]);
  G.buildingName = (id) => {
    const i = G.HOUSE_IDS.indexOf(id);
    return i >= 0 ? `民居${'一二三四'[i]}` : G.BUILDINGS[id].name;
  };

  /** 完工那一下喊什么。 */
  G.doneText = (id, lv) => {
    if (id === 'traps') return `又添了一只鱼笼，一共 ${lv + 1} 只`;
    if (id === 'line') return G.BUILDINGS.line.parts[lv] + '通了';
    if (id === 'road') return ['', '东山路修通了', '大漠路修通了', '雪岭路修通了'][lv];
    if (id === 'bazaar' || id === 'yard' || id === 'cottage') return G.BUILDINGS[id].done[lv];
    if (id === 'dock') return lv > 1 ? `船上添了${G.BUILDINGS.dock.parts[lv]}` : '船造好了';
    if (id === 'inn') return lv > 1 ? `客栈翻新好了，住一晚 ${G.BUILDINGS.inn.price[lv]} 金币` : '二楼客栈开张了';
    return G.buildingName(id) + (lv > 1 ? `升到 ${lv} 级了` : '建好了');
  };
  /** 每一级带来什么，给建造面板显示。now 是说眼下这一级，多出来的那几种鱼就不提了。 */
  G.buildingEffect = (id, lv, now) => {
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
    if (G.STORE_IDS.includes(id)) return `生鲜上限再加 ${def.cap[lv]}`;
    if (id === 'pier') return lv === 1 ? '可叉深海鱼' : lv === 2 ? '可叉远海鱼' : '灯塔，旅客更多';
    if (id === 'traps') return `一共 ${lv + 1} 只，收一只就全收`;
    if (id === 'line') return `${def.parts[lv]}：${def.gives[lv]}`;
    if (id === 'road' || id === 'bazaar' || id === 'yard' || id === 'cottage') return def.gives[lv];
    if (id === 'dock') return `${def.parts[lv]}：${def.gives[lv]}`;
    if (id === 'inn') return `${def.rooms[lv]} 间客房，住一晚 ${def.price[lv]} 金币`;
    const keep = def.rate ? `，保养一天 ${G.Auto.KEEP[lv]} 金币` : '';
    if (def.unit) return `每小时 ${def.rate[lv]} ${def.unit}${def.thing}，箱子装 ${def.cap[lv]} ${def.unit}${keep}`;
    if (def.rate) {
      const more = now ? '' : def.gets[lv].map((it) => G.ITEMS[it].name).join('、');
      return `每小时 ${def.rate[lv]} 条，箱子装 ${def.cap[lv]} 条` + (more ? `，能捞${more}` : '') + keep;
    }
    return '';
  };

  // ---- 岗位 ----
  G.JOBS = {
    fisher: { name: '渔夫', wage: 90, from: 8, to: 20, max: 3, desc: '8–20 点去抓鱼，哪样缺先抓哪样，背满一篓送回门口。渔具台级别高，抓得快' },
    chef: { name: '厨师', wage: 120, max: 1, desc: '开门前一个钟头来备货，营业时守着灶台，照单做菜' },
    waiter: { name: '服务员', wage: 90, max: 3, desc: '营业时自动上菜，先照顾最着急的' },
    laborer: { name: '杂工', wage: 75, from: 8, to: 20, max: 3, desc: '8–20 点砍柴采石，早上收菜园。小馆级别高，干得快' },
    page: { name: '小二', wage: 100, from: 6.5, to: 22, max: 1, needs: 'inn', desc: '早上 6 点半到晚上 10 点在二楼铺床、送热水、送热菜' },
    builder: { name: '工匠', wage: 110, from: 7, to: 20, max: 2, needs: 'yard', desc: '多一位工匠，就能多盖一处。早上 7 点到晚上 8 点去工地敲敲打打，没工地的日子不要工钱' },      // 请几位看工棚几级，见 R.max
  };
  G.JOB_ORDER = ['fisher', 'chef', 'waiter', 'laborer', 'page', 'builder'];
  G.FISHER_RATE = 1.2;                              // 每游戏小时带回的鱼
  G.LABORER_RATE = { wood: 2, stone: 1.5 };         // 每游戏小时
  // 雇员的手艺：花钱练，一级一级往上。下标就是级数，cost 是练到这一级要多少金币，wage 是工钱的几倍
  G.SKILLS = [null, { name: '学徒', cost: 0, wage: 1 }, { name: '熟手', cost: 600, wage: 1.3 }, { name: '好手', cost: 2000, wage: 1.7 }, { name: '老师傅', cost: 6000, wage: 2.3 }, { name: '行家', cost: 15000, wage: 3 }];

  // ---- 客人与口碑 ----
  G.CUSTOMER = {
    decide: 1.6, eat: 5,
    patienceQueue: 40, patienceTraveler: 45, patienceResident: 55,
    queueMax: 3,
    tip: 0.35,
    residentMeal: 0.8,
    meals: [[11, 14], [17, 22]],      // 午市、晚市几点到几点；几点来几位见 shop/crowd.js
    soonUntil: 12,          // 头一天这个钟点之前，有菜、店里一空，门口马上来一位
  };
  // ---- 各式客人：累计接待到 from 位之后，每位旅客有 chance 的机会是这种 ----
  G.MOODS = {
    rush: { name: '急性子', from: 12, chance: 0.08 },      // 等不了多久，小费三倍
    big: { name: '大胃王', from: 20, chance: 0.07 },       // 连点三道
    critic: { name: '美食家', from: 30, chance: 0.07 },    // 吃到完美的菜付双倍
  };

  G.REP = { start: 30, served: 0.5, fast: 0.5, critic: 2, angry: -2, nothing: -1, rush: -1 };

  G.NAMES = ['阿木', '小栗', '秋生', '杏儿', '石头', '阿澄', '月牙', '大福', '小鹿', '茶茶', '阿麦', '苗苗', '冬青', '柚子', '阿拙', '禾禾'];

  // ---- 任务：cur(state) 返回当前进度，全部是对状态的纯函数 ----
  const caught = (s, ...ids) => ids.reduce((a, id) => a + (s.stats.caught[id] || 0), 0);
  const maxHouse = (s) => Math.max(...G.HOUSE_IDS.map((id) => s.buildings[id] || 0));
  G.QUESTS = [
    { id: 'river', text: '走到小河边', hint: '小河在小馆西边，沿着土路一直往左走就到了。', goal: 1, reward: 10, cur: (s) => (s.flags.reachedRiver ? 1 : 0) },
    // 保留旧任务标识与顺序，已有存档可继续。
    { id: 'hand3', text: '抓 3 条小鲫鱼或溪虾', hint: '点浅水里的小鲫鱼或溪虾，走近后会自动抓一次。', goal: 3, reward: 20, cur: (s) => caught(s, 'crucian', 'shrimp') },
    { id: 'cook2', text: '照单做第一道菜', hint: '一早点小馆门口的招牌，先请三位街坊试菜。错过了也不要紧，11 点自己开门。客人坐下会说想吃什么，点他，就去灶台做那一道。', goal: 1, reward: 20, cur: (s) => s.stats.cookedTotal },
    { id: 'serve3', text: '把菜端给客人', hint: '菜做好了，点那位客人就端过去。等他吃完，会把钱付上。', goal: 1, reward: 50, cur: (s) => s.stats.served },
    { id: 'wood12', text: '收集 12 木头', hint: '点树就会去砍，一棵树砍 3 下得 3 木头。店里没客人的时候再去，货郎那里也能买。', goal: 12, reward: 30, cur: (s) => s.wood },
    { id: 'workshop', text: '建造渔具台', hint: '点小馆西边那块空地，或者点底部的“建造”，选渔具台。', goal: 1, reward: 50, cur: (s) => s.buildings.workshop },
    { id: 'carp2', text: '用鱼叉叉到 2 条鲤鱼', hint: '有了竹叉，圈变大了。点圈里的鲤鱼；叉子飞过去要一点时间，瞄它前面一点。', goal: 2, reward: 60, cur: (s) => caught(s, 'carp') },
    { id: 'stone10', text: '收集 10 石头', hint: '点石头就会去敲，一块石头敲 3 下得 3 石头。货郎那里也能买。', goal: 10, reward: 40, cur: (s) => s.stone },
    { id: 'rest2', text: '小馆升到 2 级', hint: '在“建造”里升级小馆，要先累计接待 25 位客人。', goal: 2, reward: 150, cur: (s) => s.buildings.restaurant },
    { id: 'stove2', text: '灶台升到 2 级并做一份红烧鲤鱼', hint: '在“建造”里升级灶台。红烧鲤鱼要鲤鱼和香料，香料找货郎买。', goal: 1, reward: 200, cur: (s) => (s.buildings.stove >= 2 && (s.stats.cooked.braised_carp || 0) >= 1 ? 1 : 0) },
    { id: 'house', text: '盖第一间民居', hint: '点东边村子里的空地盖一间民居，盖好就会搬来一位居民。', goal: 1, reward: 200, cur: (s) => Math.min(1, maxHouse(s)) },
    { id: 'hire', text: '雇一位居民上班', hint: '点底部的“居民”，给他安排一个岗位。', goal: 1, reward: 200, cur: (s) => (s.residents.some((r) => r.job) ? 1 : 0), wait: (s) => G.Gate.why(s, 'waiter', 1) },      // wait：日子没到，先做后面的，见 village/quests.js
    { id: 'storage', text: '建造仓库', hint: '在“建造”里盖仓库，鱼篓就能装更多。', goal: 1, reward: 200, cur: (s) => s.buildings.storage },
    { id: 'garden', text: '建造菜园并收获一次', hint: '在“建造”里盖菜园。菜熟了以后，点菜园收菜。', goal: 1, reward: 300, cur: (s) => (s.buildings.garden >= 1 && s.stats.harvests >= 1 ? 1 : 0) },
    { id: 'pier', text: '建造码头', hint: '码头的牌子立在沙滩上。盖好就能走到海面上去，要小馆 2 级。', goal: 1, reward: 600, cur: (s) => s.buildings.pier },
    { id: 'bream', text: '叉到一条鲷鱼', hint: '鲷鱼在海里，白天才有，要铁叉（渔具台 2 级）才叉得住。', goal: 1, reward: 500, cur: (s) => caught(s, 'bream') },
    { id: 'rest3', text: '小馆升到 3 级', hint: '继续接待客人、攒材料，在“建造”里升级小馆。', goal: 3, reward: 1000, cur: (s) => s.buildings.restaurant },
    { id: 'star3', text: '口碑达到 3 星', hint: '上菜快一点，别让客人空等，口碑就会涨。', goal: 3, reward: 800, cur: (s) => G.stars(s) },
    { id: 'res6', text: '居民达到 6 人', hint: '多盖几间民居，或者给民居加盖：每升一级多住一位。', goal: 6, reward: 1500, cur: (s) => s.residents.length },
    { id: 'day1500', text: '单日收入达到 8000', hint: '把便宜的菜撤下菜单，雇厨师和服务员帮忙，一天卖够 8000。', goal: 8000, reward: 2000, cur: (s) => Math.max(s.stats.bestDay, s.stats.earnedToday) },
    { id: 'tuna', text: '叉到一条金枪鱼', hint: '金枪鱼在远海，要码头 2 级，还要三齿钢叉（渔具台 3 级）。', goal: 1, reward: 2500, cur: (s) => caught(s, 'tuna') },
    { id: 'rest6', text: '小馆升到 6 级', hint: '把小馆一路升到 6 级，变成海边大餐馆。', goal: 6, reward: 6000, cur: (s) => s.buildings.restaurant },
    { id: 'gold', text: '挂上一块金匾', hint: '鱼宴隔几天办一场，提前两天贴告示。先把鱼攒够，当天多卖主题菜。', goal: 1, reward: 4000, cur: (s) => Object.values(s.plaques).filter((m) => m === 3).length },
    { id: 'sign', text: '练成一道招牌菜', hint: '同一道菜亲手掌勺，先成拿手菜，再练就是招牌。火候越准，练得越快。', goal: 1, reward: 4000, cur: (s) => Object.keys(s.craft).filter((id) => G.Craft.level(s, id) >= 3).length },
    { id: 'ship10', text: '货船满载 10 次', hint: '货船早上 8 点靠岸，17 点开走。三箱都交齐，就算一次满载。', goal: 10, reward: 6000, cur: (s) => s.boat.loads },
    { id: 'plaques7', text: '七种鱼宴的匾都挂上', hint: '每场鱼宴换一个主题，没得过匾的先轮到。点顶上的日期，看还差哪几块。', goal: 7, reward: 12000, cur: (s) => Object.keys(s.plaques).length },
  ];

  // 见识：和主线并排的一串，讲后来才有的新鲜玩意儿，做不做、先做哪件都行。
  // when 什么时候冒出来；now 眼下做不做得了（没写就是随时能做），做不了的只列在任务面板里，不挂到屏幕上。
  const at = (id, n) => (s) => s.buildings[id] >= n, been = (s) => G.Town.IDS.some((t) => s.towns[t].been > 0), count = (o) => Object.values(o).filter(Boolean).length;
  // 支线：故事讲到能盖它了（小馆还得到几级）、讲过哪一段、正等着哪一步
  const told = (id, lv, rest) => (s) => s.buildings.restaurant >= rest && !G.Side.why(s, id, lv), past = (id) => (s) => +G.Side.past(s, id), on = (id) => (s) => s.tale.from > 0 && G.Side.at(s, id);
  G.ERRANDS = [
    // 主线里日子没到、放了一放的那一步（late 是主线里的哪一件）
    { id: 'helper', late: 'hire', icon: 'people', text: '雇一位居民上班', hint: '第 4 天起请得到服务员。点底部的“居民”，给他安排一个岗位。', goal: 1, reward: 200, when: (s) => !!(s.quest.later || {}).hire, now: (s) => G.Residents.openings(s).length > 0, cur: (s) => (s.residents.some((r) => r.job) ? 1 : 0) },
    { id: 'wheel', icon: 'wheel', text: '造一架捞鱼水车', hint: '在“建造”的“渔具和机器”里。它自己捞河里的鱼虾，攒在箱子里等你收。', goal: 1, reward: 150, when: at('restaurant', 2), cur: (s) => s.buildings.wheel },
    // 支线走到这儿，要动手的几步，见 story/side.js
    { id: 'bazaar', icon: 'market', text: '把海湾的棚子支起来', hint: '出村口往南那片沙滩，从前逢三赶集。招牌就立在那儿，点它开工。', goal: 1, reward: 150, when: told('bazaar', 1, 2), cur: (s) => s.buildings.bazaar },
    { id: 'gong', icon: 'chat', text: '逢三，去赶一回集', hint: '每三天赶一回集。那天到海湾的棚子底下走走，看看来了谁。', goal: 1, reward: 200, when: (s) => s.buildings.bazaar > 0 && past('tags2')(s), now: (s) => G.Bazaar.market(s), cur: past('tags3') },
    { id: 'road', icon: 'boots', text: '把上东山的路清开', hint: '骆驼翻得过来，山上就还有路。村东的落石清开，就能上山去看看。', goal: 1, reward: 300, when: told('road', 1, 3), cur: (s) => s.buildings.road },
    { id: 'dunes', icon: 'boots', text: '照着脚印修进大漠', hint: '在“建造”里把东山路修到 2 级，车就能到月牙镇。那儿是小满的家。', goal: 2, reward: 500, when: on('desert'), cur: (s) => s.buildings.road },
    { id: 'shrimp', icon: 'spicy_shrimp', text: '带份香辣虾去月牙镇', hint: '多做一份香辣虾，自己会装进食盒。坐车到月牙镇，交给灶台边上的麻婶。', goal: 1, reward: 500, when: past('camel4'), cur: past('camel5') },
    { id: 'visit', icon: 'cart', text: '去月牙镇看看小满', hint: '他回家挨骂去了。过一天坐车去瞧瞧。', goal: 1, reward: 500, when: past('camel6'), now: (s) => s.day > Math.floor(s.side.seen.camel6 / 24), cur: past('camel7') },
    { id: 'inn', icon: 'key', text: '在二楼盖起客房', hint: '楼上一直空着。盖起客栈，傍晚就有人来投宿，早上退房付钱。', goal: 1, reward: 800, when: told('inn', 1, 4), cur: (s) => s.buildings.inn },
    { id: 'ridge', icon: 'boots', text: '把路修上雪岭', hint: '在“建造”里把东山路修到 3 级，车就能到云顶镇，送阿岭回家。', goal: 3, reward: 800, when: on('peak'), cur: (s) => s.buildings.road },
    { id: 'jar', icon: 'cart', text: '送阿岭和海水回家', hint: '坐车去云顶镇。罐子他自己抱着，一滴也不会洒。', goal: 1, reward: 800, when: (s) => s.buildings.road > 2 && past('jar2')(s), cur: past('jar3') },
    { id: 'haggle', icon: 'chat', text: '在自家摊位卖出 300 金币', hint: '大集上有你自己的摊位。摆几样东西，请买主来看：他开价，你说“再添点”，看脸色收手。', goal: 300, reward: 200, when: at('bazaar', 1), cur: (s) => s.bazaar.sold },
    { id: 'line', icon: 'line', text: '接通第一段运输线', hint: '在“建造”的“渔具和机器”里。接通以后，鱼笼和水车的鱼自己进厨房，不用跑去收。', goal: 1, reward: 300, when: at('restaurant', 3), cur: (s) => s.buildings.line },
    { id: 'toss', icon: 'ring', text: '一把套圈赢 10 个彩头', hint: '大集升到 2 级就有套圈的摊子。按住往后拉，松手抛出去，拉得越远抛得越远。', goal: 10, reward: 300, when: at('bazaar', 1), cur: (s) => s.bazaar.best.toss || 0 },
    { id: 'fest', icon: 'lantern', text: '去节庆台过一个节', hint: '逢年过节，广场上搭起台子，玩一回有节礼，还能学会一道节日菜。', goal: 1, reward: 300, when: (s) => s.buildings.restaurant >= 2 && !!(G.Fest.today(s) || G.Fest.next(s)), now: (s) => !!G.Fest.today(s) && !G.Fest.played(s), cur: (s) => count(s.fests) },
    { id: 'skill', icon: 'book', text: '教一个帮手练成熟手', hint: '在“居民”里点“练手艺”。练高一级，干活快一截，带回来的也多。', goal: 1, reward: 300, when: (s) => s.buildings.restaurant >= 3 && s.residents.some((r) => r.job), cur: (s) => s.residents.filter((r) => r.lv >= 2).length },
    { id: 'machines', icon: 'axe', text: '东山上造好两样机器', hint: '伐木风车和采石吊架，造好就自己往箱子里攒木头、石头。', goal: 2, reward: 600, when: at('road', 1), cur: (s) => Math.min(1, s.buildings.lumber) + Math.min(1, s.buildings.quarry) },
    { id: 'town', icon: 'cart', text: '坐车去一趟邻镇', hint: '村东的驿站，天天有车去月牙镇。镇上能买料、叉鱼、学菜，还能赛骆驼。', goal: 1, reward: 800, when: at('road', 2), cur: (s) => count({ sand: s.towns.sand.been, snow: s.towns.snow.been }) },
    { id: 'taste', icon: 'spice', text: '改良出一道三星的菜', hint: '在灶台翻到“改良”，给菜加一到三样料。五样味道越接近那边的口味，星越多。', goal: 3, reward: 1000, when: been, cur: (s) => Math.max(0, ...G.Town.IDS.map((t) => Math.max(0, ...Object.values(s.flavor[t]).map((q) => q.star)))) },
    { id: 'goldfish', icon: 'goldfish', text: '捞到 3 种金鱼', hint: '大集 2 级有捞金鱼的木盆。对准了再按，纸泡久了会破。每养一种，店里客人多一点。', goal: 3, reward: 500, when: at('bazaar', 2), cur: (s) => G.Bazaar.kinds(s) },
    { id: 'crab', icon: 'crab', text: '赛螃蟹跑个第一', hint: '大集升到 3 级，沙滩上画了跑道。点哪条道就往哪条道跑，躲石头，吃小虾。', goal: 8, reward: 600, when: at('bazaar', 2), cur: (s) => s.bazaar.best.crab || 0 },
    { id: 'suit', icon: 'dress', text: '去布庄裁一身新衣裳', hint: '大集升到 3 级，布庄就开张。裁好了当场换上，随时能换回来。', goal: 1, reward: 500, when: at('bazaar', 2), cur: (s) => G.Wear.count(s, 'mart') },
    { id: 'decor', icon: 'token', text: '给大堂换来 3 件摆设', hint: '玩出来的彩头，拿到彩头铺换。摆上就一直管用：客人多来、多等、多给小费。', goal: 3, reward: 800, when: at('bazaar', 2), cur: (s) => count(s.bazaar.decor) - (s.bazaar.decor.tank ? 1 : 0) },
    { id: 'goose', icon: 'ring', text: '套中一只大白鹅', hint: '它在席子上踱来踱去，看准它往哪边走，套它前头一点。', goal: 1, reward: 800, when: at('bazaar', 2), cur: (s) => s.bazaar.best.goose || 0 },
    { id: 'opera', icon: 'mask', text: '看过 3 出戏', hint: '大集升到 4 级搭起戏台，赶集和过节的晚上 6 点开锣。看完当晚小费多三成。', goal: 3, reward: 1500, when: at('bazaar', 3), now: (s) => s.buildings.bazaar < 4 || !!G.Bazaar.billed(s), cur: (s) => count(s.bazaar.shows) },
    { id: 'branch', icon: 'plaque3', text: '在邻镇开一家分店', hint: '在一个镇攒够 15 颗星，镇上的空铺子就能盘下来，每天早上送账来。', goal: 1, reward: 3000, when: been, now: (s) => G.Town.IDS.some((t) => G.Flavor.total(s, t) >= 15), cur: (s) => count(s.branch) },
    { id: 'sky', icon: 'skywheel', text: '坐一回观海轮', hint: '大集升到 5 级，海边转起观海轮。转到顶上，看得见官道的尽头。', goal: 1, reward: 3000, when: at('bazaar', 4), cur: (s) => s.bazaar.best.sky || 0 },
    // 出海，见 places/sea.js
    { id: 'dock', icon: 'sloop', text: '造一条能出海的船', hint: '在“建造”的“村子”里盖船坞，老周来帮你造。盖在沙滩上，菜园往南。', goal: 1, reward: 500, when: told('dock', 1, 3), cur: (s) => s.buildings.dock },
    { id: 'sail', icon: 'sloop', text: '出一趟海', hint: '点沙滩上的船坞，装几份菜就能走。灯天黑了才亮，白天去是捞海货。', goal: 1, reward: 300, when: past('sea2'), cur: (s) => s.sea.trips },
    { id: 'lights', icon: 'lantern', text: '找到 3 盏渔火', hint: '照着单子上的那一行带菜去。屏幕边上的亮点，就是灯的方向。', goal: 3, reward: 1500, when: past('light1'), cur: (s) => G.Sea.known(s).length },
    { id: 'bottle', icon: 'bottle', text: '捞起 5 只漂流瓶', hint: '海上漂着的瓶子，开过去就捞起来了。里头都有一张条子。', goal: 5, reward: 800, when: past('light1'), cur: (s) => count(s.sea.notes) },
    { id: 'route', icon: 'sloop', text: '开通一条定期航线', hint: '送到过的灯，能在船坞开一条航线。每天早上自己把金币和海货带回来。', goal: 1, reward: 1200, when: past('light1'), cur: (s) => count(s.sea.route) },
    { id: 'haul', icon: 'croaker', text: '一趟捞上 20 条鱼', hint: '看见水底下一片影子就追上去，追着追着它们就累了。', goal: 20, reward: 1500, when: past('light2'), cur: (s) => s.sea.best.fish },
    { id: 'fame', icon: 'chat', text: '摊位名气升到 3 级', hint: '自家摊位卖得越多，名气越大，来的买主越多，要的货也越多。', goal: 3, reward: 3000, when: (s) => s.bazaar.sold >= 300, cur: (s) => G.Bazaar.fame(s) },
    { id: 'abroad', icon: 'heart', text: '让 10 位外地客人吃得惯', hint: '去过外镇，那边的人就会来吃饭。端给他改良过的菜，合口味才算吃得惯。', goal: 10, reward: 2000, when: (s) => been(s) && s.stats.abroad > 0, cur: (s) => s.stats.abroad },
  ];
})(globalThis.G = globalThis.G || {});
