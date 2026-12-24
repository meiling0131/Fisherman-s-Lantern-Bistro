// 能吃的都在这一张表里：食材、鱼、五种味道、菜谱、货郎的价钱。添一样吃的，先写在这儿。不依赖 DOM。
// 数值以 docs/superpowers/specs 里的设计文档为准；怎么抓、怎么做、怎么卖，在 village/fishing.js、shop/cooking.js、village/building.js。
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
    ginger: { name: '姜', kind: 'side' },
    scallion: { name: '葱', kind: 'side' },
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
    // 自己地里种的，货郎不卖，见 village/farm.js
    napa: { name: '白菜', kind: 'side', farm: true, worth: 7 },
    chive: { name: '韭菜', kind: 'side', farm: true, worth: 7 },
    cuke: { name: '黄瓜', kind: 'side', farm: true, worth: 6 },
    eggplant: { name: '茄子', kind: 'side', farm: true, worth: 8 },
    tomato: { name: '番茄', kind: 'side', farm: true, worth: 8 },
    potato: { name: '土豆', kind: 'side', farm: true, worth: 6 },
    corn: { name: '玉米', kind: 'side', farm: true, worth: 8 },
    pumpkin: { name: '南瓜', kind: 'side', farm: true, worth: 9 },
    garlic: { name: '蒜', kind: 'side', farm: true, worth: 7, taste: { aroma: 1 } },
    carrot: { name: '胡萝卜', kind: 'side', farm: true, worth: 6, taste: { sweet: 1 } },
    pea: { name: '豌豆', kind: 'side', farm: true, worth: 7 },
    peanut: { name: '花生', kind: 'side', farm: true, worth: 7, taste: { aroma: 1 } },
    strawberry: { name: '草莓', kind: 'side', farm: true, worth: 10, taste: { sweet: 1, sour: 1 } },
    sweetpotato: { name: '红薯', kind: 'side', farm: true, worth: 6, taste: { sweet: 1 } },
    cane: { name: '甘蔗', kind: 'side', farm: true, worth: 7, taste: { sweet: 1 } },
  };

  // ---- 五种味道：各地人的口味、改良菜都按这五样算，一样 0–3 ----
  G.TASTES = { salt: '咸', sweet: '甜', sour: '酸', hot: '辣', aroma: '香' };
  G.MUCH = ['不要', '一点点', '要', '越多越好'];      // 口味本上，0–3 怎么写

  // ---- 鱼：速度单位 格/秒，警觉半径单位 格，len 是精灵长度（像素），cm 是常见个头（厘米） ----
  // wily 的机灵：雇来的渔夫，手艺到这一级才抓得住
  // town 的鱼只在那个镇子的水里有；town 是 sea 的在外海，成群地游，开船去捞，不归 village/fishing.js 管，见 places/sea.js
  G.FISH = {
    crucian: { name: '小鲫鱼', zones: ['river_shallow'], tier: 0, hand: 0.85, cruise: 0.8, flee: 2.6, alert: 1.4, from: 6, to: 24, count: 6, len: 9, cm: 14 },
    shrimp: { name: '溪虾', zones: ['river_shallow'], tier: 0, hand: 0.9, cruise: 0.5, flee: 2.0, alert: 1.3, from: 6, to: 24, count: 5, len: 7, cm: 8 },
    carp: { name: '鲤鱼', zones: ['river_shallow', 'river_deep'], tier: 1, hand: 0, cruise: 1.0, flee: 3.0, alert: 2.2, from: 6, to: 24, count: 3, len: 12, cm: 38 },
    bass: { name: '鲈鱼', zones: ['river_deep'], tier: 2, hand: 0, cruise: 1.4, flee: 3.6, alert: 2.6, from: 6, to: 18, count: 2, len: 12, cm: 45 },
    catfish: { name: '鲶鱼', zones: ['river_deep'], tier: 2, hand: 0, cruise: 0.7, flee: 2.4, alert: 2.0, from: 16, to: 24, count: 2, len: 14, cm: 60 },
    trout: { name: '金鳟', zones: ['river_deep'], tier: 3, hand: 0, cruise: 1.8, flee: 4.2, alert: 3.0, from: 6, to: 14, count: 3, len: 12, cm: 42, wily: 4 },
    clam: { name: '蛤蜊', zones: ['beach'], tier: 0, hand: 1, cruise: 0, flee: 0, alert: 0, from: 6, to: 24, count: 6, len: 7, cm: 5, still: true },
    crab: { name: '螃蟹', zones: ['beach', 'sea_shallow'], tier: 0, hand: 0.7, cruise: 0.6, flee: 2.2, alert: 1.6, from: 6, to: 24, count: 3, len: 9, cm: 13 },
    sardine: { name: '沙丁鱼', zones: ['sea_shallow'], tier: 1, hand: 0, cruise: 1.5, flee: 3.4, alert: 2.2, from: 6, to: 24, count: 8, len: 8, cm: 15 },
    bream: { name: '鲷鱼', zones: ['sea_shallow', 'sea_deep'], tier: 2, hand: 0, cruise: 1.2, flee: 3.2, alert: 2.4, from: 6, to: 20, count: 3, len: 12, cm: 35 },
    squid: { name: '鱿鱼', zones: ['sea_deep'], tier: 2, hand: 0, cruise: 1.0, flee: 3.8, alert: 2.2, from: 18, to: 24, count: 3, len: 11, cm: 28 },
    tuna: { name: '金枪鱼', zones: ['sea_far'], tier: 3, hand: 0, cruise: 2.2, flee: 4.6, alert: 3.2, from: 6, to: 24, count: 2, len: 15, cm: 110 },
    lobster: { name: '龙虾', zones: ['sea_far'], tier: 3, hand: 0, cruise: 0.4, flee: 1.8, alert: 1.6, from: 6, to: 24, count: 2, len: 11, cm: 34 },
    loach: { name: '银鳅', zones: ['pool', 'pool_deep'], tier: 1, hand: 0, cruise: 0.9, flee: 2.6, alert: 1.8, from: 6, to: 24, count: 7, len: 10, cm: 18, town: 'sand' },
    char: { name: '雪鳟', zones: ['pool', 'pool_deep'], tier: 1, hand: 0, cruise: 1.1, flee: 2.8, alert: 1.8, from: 6, to: 24, count: 5, len: 12, cm: 40, town: 'snow' },
    hairtail: { name: '带鱼', zones: [], tier: 2, hand: 0, cruise: 0.9, flee: 3.2, alert: 3, from: 17, to: 24, count: 0, len: 16, cm: 70, town: 'sea' },
    croaker: { name: '黄鱼', zones: [], tier: 2, hand: 0, cruise: 0.8, flee: 3.0, alert: 3, from: 6, to: 17, count: 0, len: 11, cm: 30, town: 'sea' },
    flyfish: { name: '飞鱼', zones: [], tier: 2, hand: 0, cruise: 1.4, flee: 4.6, alert: 3, from: 6, to: 24, count: 0, len: 11, cm: 26, town: 'sea' },
    urchin: { name: '海胆', zones: [], tier: 1, hand: 0, cruise: 0, flee: 0, alert: 0, from: 6, to: 24, count: 0, len: 8, cm: 7, town: 'sea', still: true },
    grouper: { name: '石斑', zones: [], tier: 2, hand: 0, cruise: 0.6, flee: 3.6, alert: 3, from: 6, to: 24, count: 0, len: 14, cm: 65, town: 'sea' },
    sailfish: { name: '旗鱼', zones: [], tier: 3, hand: 0, cruise: 2.2, flee: 7, alert: 4, from: 6, to: 17, count: 0, len: 24, cm: 210, town: 'sea' },
  };

  // ---- 菜谱：time 单位 真实秒（慢煮、灶台速度 ×1 时），style 是掌勺的手法 ----
  // heat 翻面：看准火候点；toss 颠勺：跟着拍子点；stew 看火：按住加火、松手降温
  // hidden 的菜要在「试菜」里试出来，或者由熟客教会
  // serves 是一份料出几份菜，不写就是 1：大锅菜便宜，但一锅能喂饱好几桌
  // season 的菜只在那一季做；fest 的菜要在节庆台上学会（或者自己试出来），只在节前两天到节后一天做。
  // 这两种都跟着灶台长价（SEASONAL），到了后头也还值得做
  // farm 的是地里来的新菜，也跟着灶台长价：头一回收到那样菜就会，写着 hidden 的要自己试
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

    smashed_cuke: { name: '拍黄瓜', tier: 1, needs: { cuke: 1 }, time: 5, price: 22, style: 'toss', farm: true },
    salt_bean: { name: '盐水毛豆', tier: 1, needs: { bean: 1 }, time: 7, price: 18, style: 'stew', farm: true },
    roast_corn: { name: '烤玉米', tier: 1, needs: { corn: 1 }, time: 7, price: 26, style: 'heat', farm: true },
    pumpkin_congee: { name: '南瓜粥', tier: 1, needs: { pumpkin: 1, rice: 1 }, time: 10, price: 14, style: 'stew', farm: true, serves: 3 },
    tomato_egg: { name: '番茄炒蛋', tier: 2, needs: { tomato: 1, egg: 1 }, time: 7, price: 40, style: 'toss', farm: true },
    chive_shrimp: { name: '韭菜炒河虾', tier: 2, needs: { chive: 1, shrimp: 2 }, time: 7, price: 44, style: 'toss', farm: true },
    napa_shrimp: { name: '虾仁白菜', tier: 2, needs: { napa: 1, shrimp: 1 }, time: 9, price: 42, style: 'stew', farm: true },
    braised_eggplant: { name: '红烧茄子', tier: 2, needs: { eggplant: 1, spice: 1 }, time: 9, price: 42, style: 'heat', farm: true },
    tiger_chili: { name: '虎皮辣椒', tier: 2, needs: { chili: 2 }, time: 7, price: 40, style: 'heat', farm: true },
    sour_potato: { name: '醋溜土豆丝', tier: 2, needs: { potato: 1, vinegar: 1 }, time: 6, price: 42, style: 'toss', farm: true },
    big_harvest: { name: '大丰收', tier: 4, needs: { corn: 1, potato: 1, pumpkin: 1, bean: 1 }, time: 12, price: 36, style: 'stew', farm: true, serves: 4 },
    chive_box: { name: '韭菜盒子', tier: 1, needs: { chive: 1, egg: 1, flour: 1 }, time: 8, price: 40, style: 'heat', farm: true, hidden: true },
    tomato_fish: { name: '番茄鱼片', tier: 3, needs: { carp: 1, tomato: 1 }, time: 10, price: 60, style: 'stew', farm: true, hidden: true },
    catfish_eggplant: { name: '鲶鱼烧茄子', tier: 3, needs: { catfish: 1, eggplant: 1 }, time: 13, price: 74, style: 'stew', farm: true, hidden: true },
    three_treasures: { name: '地三鲜', tier: 3, needs: { potato: 1, eggplant: 1, chili: 1 }, time: 9, price: 70, style: 'toss', farm: true, hidden: true },
    chop_head: { name: '剁椒鱼头', tier: 4, needs: { carp: 1, chili: 2 }, time: 13, price: 90, style: 'stew', farm: true, hidden: true },
    scallion_noodle: { name: '葱油拌面', tier: 2, needs: { flour: 1, scallion: 1 }, time: 7, price: 42, style: 'toss', farm: true },
    garlic_shrimp: { name: '蒜蓉蒸虾', tier: 2, needs: { shrimp: 2, garlic: 1 }, time: 8, price: 44, style: 'stew', farm: true },
    carrot_rice: { name: '胡萝卜焖饭', tier: 2, needs: { carrot: 1, rice: 1 }, time: 9, price: 40, style: 'stew', farm: true },
    pea_cake: { name: '豌豆黄', tier: 2, needs: { pea: 1, sugar: 1 }, time: 9, price: 41, style: 'stew', farm: true },
    vinegar_peanut: { name: '老醋花生', tier: 2, needs: { peanut: 1, vinegar: 1 }, time: 6, price: 42, style: 'toss', farm: true },
    sugar_berry: { name: '冰糖草莓', tier: 2, needs: { strawberry: 1, sugar: 1 }, time: 6, price: 46, style: 'heat', farm: true },
    ginger_crab: { name: '姜葱炒蟹', tier: 3, needs: { crab: 1, ginger: 1, scallion: 1 }, time: 10, price: 68, style: 'toss', farm: true },
    silk_potato: { name: '拔丝红薯', tier: 3, needs: { sweetpotato: 1, sugar: 1 }, time: 9, price: 60, style: 'heat', farm: true },
    cane_shrimp: { name: '甘蔗虾', tier: 3, needs: { cane: 1, shrimp: 2 }, time: 10, price: 66, style: 'heat', farm: true },
    peanut_shrimp: { name: '宫保虾球', tier: 4, needs: { shrimp: 2, peanut: 1, chili: 1 }, time: 12, price: 90, style: 'toss', farm: true, hidden: true },
    ginger_lobster: { name: '姜葱焗龙虾', tier: 5, needs: { lobster: 1, ginger: 1, scallion: 1 }, time: 16, price: 165, style: 'heat', farm: true, hidden: true },
    pumpkin_cup: { name: '南瓜海鲜盅', tier: 5, needs: { pumpkin: 1, lobster: 1, clam: 2 }, time: 16, price: 160, style: 'stew', farm: true, hidden: true },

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
  G.HOMELY = [1, 1, 1, 1.4, 1.7, 2];          // 地里来的新菜：天天做得上，涨得慢一点
  /** 一份料出几份菜。 */
  G.serves = (id) => G.RECIPES[id].serves || 1;

  // ---- 货郎 ----
  G.SHOP = { veg: 5, rice: 6, spice: 8, osmanthus: 10, bamboo: 10, mugwort: 10, leaf: 10, flour: 7, sugar: 7, cumin: 18, chili: 15, butter: 21, berry: 15, soy: 8, vinegar: 8, ginger: 8, scallion: 7, pepper: 24,
    persimmon: 8, radish: 6, tofu: 7, mushroom: 9, lamb: 16, bean: 6, pear: 8, cress: 7, toon: 10, egg: 6, plum: 8, melon: 10, duck: 16, wine: 10, taro: 8, wood: 4, stone: 6 };      // 邻镇的料比当地贵一半；胡椒货郎没有，写个价是给大集估货用的
  /** 一份食材值几个金币：货郎卖什么价就是什么价；他不卖、自己种的，写在 worth 里。 */
  G.worth = (id) => G.SHOP[id] || G.ITEMS[id].worth || 0;
  G.SHOP_ORDER = Object.keys(G.SHOP);          // 今天摆出来的是其中几样，见 G.Building.shopList

  // ---- 外镇自己的 ----
  /**
   * 只有那儿才有的，写在各镇自己的文件里，登记的时候添进来（G.Town.add 的 food）：
   *   fish    { 代号: 写法同 G.FISH }，水域写 pool（浅水）、pool_deep（深水）
   *   items   { 代号: { name, kind: 'side', worth 值几个金币, shop 村里的货郎卖几个（当地价的一倍半；写了才肯捎，worth 就不用写了）, taste { sweet: 1 } 下了锅添什么味道 } }
   *   recipes { 代号: 写法同 G.RECIPES，taste 是味道特别的菜自己写的底味 }
   */
  G.addFood = (town, { fish, items, recipes }) => {
    for (const id of Object.keys(fish || {})) { G.join(G.ITEMS, { [id]: { name: fish[id].name, kind: 'fish' } }); G.FISH[id] = Object.assign({ town }, fish[id]); }
    G.join(G.ITEMS, items);
    for (const id of Object.keys(items || {})) {
      if (items[id].shop) { G.SHOP[id] = items[id].shop; G.SHOP_ORDER.splice(G.SHOP_ORDER.indexOf('wood'), 0, id); }      // 木头、石头摆在最后
    }
    for (const id of Object.keys(recipes || {})) { G.join(G.RECIPES, { [id]: Object.assign({ town }, recipes[id]) }); G.DISH_ORDER.push(id); G.RECIPE_ORDER.push(id); }
  };
})(globalThis.G = globalThis.G || {});
