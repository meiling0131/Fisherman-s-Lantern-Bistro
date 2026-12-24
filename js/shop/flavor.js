// 改良菜：照邻镇人的口味往菜里加料，请人尝，外地客人吃得惯就多付钱；星攒得多，那边来的人多，还能开分店。不依赖 DOM。
// 味道是五样（G.TASTES），一样 0–5。底味看手法和用料，加的料一样只放一份、最多三样；和那个镇的口味差得越少，星越多。
// state.flavor = { 镇: { 菜: { star 1–3, add 当时加的料 } } }，只升不降；state.branch = { 镇: 哪天开的分店，0 没开 }
(function (G) {
  'use strict';

  const F = (G.Flavor = {});
  const AXES = Object.keys(G.TASTES);
  const PIPS = 5;                      // 一样味道最重到几
  const SHARE = 0.05, MORE = 0.005, FULL = 15, MOST = 0.45;      // 一个镇的人占来客几成：起头、每颗星多多少、算到几颗星；几处合起来最多几成
  F.MAX = 3;                           // 最多加几样料
  F.TIP = 0.2;                         // 吃得惯：一颗星多付几成

  // ---------- 味道 ----------

  /** 加的料各长什么味道。 */
  F.ADDS = {
    soy: { salt: 1 }, sugar: { sweet: 1 }, vinegar: { sour: 1 }, spice: { hot: 1, aroma: 1 },
    cumin: { aroma: 2 }, chili: { hot: 2 }, butter: { sweet: 1, aroma: 1 }, berry: { sweet: 1, sour: 1 },
  };
  // 底味：手法定个大概，有味道的料再往上添；说不准的单独写
  const STYLE = { heat: { salt: 1, aroma: 1 }, toss: { salt: 1, aroma: 1 }, stew: { salt: 1, sweet: 1 } };
  const RAW = {
    spice: { hot: 1, aroma: 1 }, osmanthus: { sweet: 1, aroma: 1 }, mugwort: { aroma: 1 }, leaf: { aroma: 1 }, sugar: { sweet: 1 },
    cumin: { aroma: 1 }, butter: { aroma: 1 }, chili: { hot: 1 }, berry: { sour: 1 },
  };
  const OWN = {
    big_soup: { salt: 1 }, salt_shrimp: { salt: 2 }, fried_sardine: { salt: 2, aroma: 1 }, squid_plate: { salt: 2, hot: 1, aroma: 2 },
    steamed_crab: { salt: 1, sweet: 1 }, osmanthus_crab: { salt: 1, sweet: 1, aroma: 1 }, bream_sushi: { salt: 1, sour: 1 }, sweet_carp: { salt: 1, sweet: 2, sour: 1, aroma: 1 },
    osmanthus_cake: { sweet: 2, aroma: 1 }, qingtuan: { sweet: 1, aroma: 1 }, tangyuan: { sweet: 2 }, zongzi: { sweet: 1, aroma: 1 },
    qiaoguo: { sweet: 2, aroma: 1 }, mooncake: { sweet: 2, aroma: 1 }, dumplings: { salt: 1, aroma: 1 },
    // 节气菜：甜的不咸，青梅、陈醋是酸的
    persimmon_cake: { sweet: 2 }, lamb_soup: { salt: 1, aroma: 1 }, laba_congee: { sweet: 1, aroma: 1 }, babao_rice: { sweet: 2, aroma: 1 }, pear_soup: { sweet: 2 },
    toon_egg: { salt: 1, aroma: 2 }, tea_egg: { salt: 2, aroma: 2 }, bitter_greens: { salt: 1, sour: 1 }, plum_fish: { salt: 1, sour: 2, aroma: 1 }, cold_noodle: { salt: 1, sour: 1, aroma: 1 },
    bean_soup: { sweet: 1 }, plum_soup: { sweet: 1, sour: 2 }, melon_ice: { sweet: 2 }, wine_dumpling: { sweet: 2, aroma: 1 }, osmanthus_taro: { sweet: 2, aroma: 1 },
  };
  // 外镇自己的料、菜，味道写在它们的登记里（taste）
  const put = (o, t, top) => { for (const k of Object.keys(t)) o[k] = Math.min(top, o[k] + t[k]); return o; };
  /** 一道菜本来的味道。 */
  F.base = (id) => {
    const o = {}, r = G.RECIPES[id];
    for (const k of AXES) o[k] = 0;
    if (OWN[id] || r.taste) return put(o, OWN[id] || r.taste, 3);
    put(o, STYLE[r.style], 3);
    for (const it of Object.keys(r.needs)) put(o, RAW[it] || G.ITEMS[it].taste || {}, 3);
    return o;
  };
  /** 加了这几样以后的味道。 */
  F.mix = (id, add) => { const o = F.base(id); for (const it of add) put(o, F.ADDS[it], PIPS); return o; };
  /** 和那个镇的口味差多少。 */
  F.gap = (town, taste) => AXES.reduce((n, k) => n + Math.abs(taste[k] - G.TOWNS[town].taste[k]), 0);
  F.score = (gap) => (gap <= 1 ? 3 : gap <= 3 ? 2 : gap <= 5 ? 1 : 0);

  const tops = {};
  /** 这道菜在那儿最多能到几星、怎么配。 */
  F.best = (town, id) => {
    const key = town + ':' + id;
    if (tops[key]) return tops[key];
    const its = Object.keys(F.ADDS);
    let best = null;
    const go = (from, add) => {
      if (add.length) { const gap = F.gap(town, F.mix(id, add)); if (!best || gap < best.gap || (gap === best.gap && add.length < best.add.length)) best = { star: F.score(gap), gap, add }; }
      if (add.length < F.MAX) for (let i = from; i < its.length; i++) go(i + 1, add.concat(its[i]));
    };
    go(0, []);
    return (tops[key] = best);
  };

  // 差在哪、差多少，就说哪一句
  const SAY = {
    salt: { name: '咸味', low: '太淡了，没有咸味', less: '再咸一点就对了', more: '稍微咸了点', high: '太咸了，得喝三碗水' },
    sweet: { name: '甜味', low: '一点甜味都没有', less: '再甜一点就对了', more: '稍微甜了点', high: '太甜了，吃不下第二口' },
    sour: { name: '酸味', low: '少了股酸劲', less: '要是带一点点酸就好了', more: '有点酸，不太习惯', high: '太酸了，牙都软了' },
    hot: { name: '辣味', low: '一点不辣，吃了身上不热', less: '再辣一点就对了', more: '有点辣，不太习惯', high: '太辣了，舌头都麻了' },
    aroma: { name: '香味', low: '闻不到香，差得远', less: '再香一点就对了', more: '香料稍微重了点', high: '香料太冲，鱼味都没了' },
  };
  /** 尝过以后说的话：差得最多的先说，差得多的话再补一句。 */
  F.remark = (town, taste) => {
    const want = G.TOWNS[town].taste, off = AXES.map((k) => [k, taste[k] - want[k]]).filter((q) => q[1]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    if (!off.length) return `就是这个味！跟${G.TOWNS[town].master.name}做的一样。`;
    const say = ([k, d]) => SAY[k][d <= -2 ? 'low' : d < 0 ? 'less' : d === 1 ? 'more' : 'high'];
    if (F.gap(town, taste) === 1) return `对味！${SAY[off[0][0]].name}再${off[0][1] < 0 ? '多' : '少'}一点，就跟家里一模一样。`;
    return say(off[0]) + '。' + (off[1] ? say(off[1]) + '。' : '');
  };

  // ---------- 请人尝尝 ----------

  /** 去过的镇。去过一回，那边的人才知道有这家小馆。 */
  F.towns = (s) => G.Town.IDS.filter((id) => s.towns[id].been > 0);
  F.open = (s) => F.towns(s).length > 0;
  /** 这道菜在那儿几星；人家自己的菜本来就合口味。 */
  F.stars = (s, town, id) => (G.RECIPES[id].town === town ? 3 : s.flavor[town][id] ? s.flavor[town][id].star : 0);
  /** 在那个镇一共攒了几颗星。 */
  F.total = (s, town) => Object.values(s.flavor[town]).reduce((n, q) => n + q.star, 0);
  /** 现在能改良哪些菜：会做的，不算人家自己的当地菜。 */
  F.dishes = (s, town) => G.RECIPE_ORDER.filter((id) => G.RECIPES[id].town !== town && G.Cooking.unlocked(s, id));
  /** 尝一次要用掉的料：一份菜的，加上加的。 */
  F.needs = (id, add) => { const o = Object.assign({}, G.RECIPES[id].needs); for (const it of add) o[it] = (o[it] || 0) + 1; return o; };
  /** 为什么还不能请人尝；能的话是空串。 */
  F.why = (s, town, id, add) => {
    if (!s.towns[town].been) return `先${G.Town.by(town).go}去一趟${G.TOWNS[town].name}`;
    if (G.RECIPES[id].town === town) return '人家自己的菜，不用改';
    if (!G.Cooking.unlocked(s, id)) return '这道菜现在做不了';
    if (!add.length) return '挑一样料加进去';
    if (add.length > F.MAX) return `最多加 ${F.MAX} 样`;
    if (new Set(add).size !== add.length || add.some((it) => !F.ADDS[it])) return '这样料加不进去';
    const needs = F.needs(id, add), lack = Object.keys(needs).find((it) => (s.inv[it] || 0) < needs[it]);
    return lack ? `${G.ITEMS[lack].name}不够` : '';
  };
  /**
   * 请人尝尝。不能尝返回 null，什么也不动；能尝就返回
   * { star 这回几星, was 原来几星, gap, taste, line 说的话, top 这道菜在这儿最多就这样, goal 刚好跨过的那道槛 }。
   */
  F.trial = (s, town, id, add) => {
    if (F.why(s, town, id, add)) return null;
    G.takeItems(s, F.needs(id, add));
    const taste = F.mix(id, add), gap = F.gap(town, taste), star = F.score(gap), was = F.stars(s, town, id), had = F.total(s, town);
    if (star > was) s.flavor[town][id] = { star, add: add.slice() };
    const now = F.total(s, town), goal = F.GOALS.find((g) => had < g.at && now >= g.at) || null;
    G.bus.emit('flavor:trial', { town, id, star, was, fresh: star > was, goal });
    return { star, was, gap, taste, line: F.remark(town, taste), top: Math.max(star, was) >= F.best(town, id).star, goal };
  };

  // ---------- 攒星 ----------

  F.GOALS = [
    { at: 3, text: (t, s) => `名声传开，店里多${famed(s) < 2 ? '一' : '半'}成客人` },
    { at: 8, text: (t) => `${t.master.name}再教你一道当地菜` },
    { at: 15, text: () => '能在镇上盘下铺子，开分店' },
  ];
  /** 下一道槛：{ at, left 还差几颗, text }；都过了是 null。 */
  F.next = (s, town) => {
    const n = F.total(s, town), g = F.GOALS.find((q) => n < q.at);
    return g ? { at: g.at, left: g.at - n, text: g.text(G.TOWNS[town], s) } : null;
  };

  // ---------- 外地客人 ----------

  /** 来客里有几成是那个镇的。 */
  F.share = (s, town) => (s.towns[town].been ? pull(s, town) * Math.min(1, MOST / G.sum(F.towns(s).map((id) => pull(s, id)))) : 0);
  const pull = (s, town) => SHARE + MORE * Math.min(FULL, F.total(s, town)) + G.Outing.fame(s, town);
  /** 这位客人打哪儿来：本地的是空串。times 是比例乘几倍（出远门的人更要住店）。 */
  F.visitor = (s, times) => {
    const ids = F.towns(s);
    if (!ids.length) return '';
    let r = G.random() / (times || 1);
    for (const id of ids) { const p = F.share(s, id); if (r < p) return id; r -= p; }
    return '';
  };
  /** 名声传开了几处：攒够头一道槛的。头两处各多一成客人，往后一处半成。 */
  const famed = (s) => G.Town.IDS.filter((id) => F.total(s, id) >= F.GOALS[0].at).length;
  /** 客流翻几倍。 */
  F.crowd = (s) => { const n = famed(s); return 1 + 0.1 * Math.min(2, n) + 0.05 * Math.max(0, n - 2); };
  /** 外地客人吃这道菜，另外多付多少。 */
  F.extra = (s, town, id, price) => Math.round(price * F.TIP * F.stars(s, town, id));

  // ---------- 分店 ----------

  // per 一颗星一天多少钱，头两间照这个数，后开的几间一半；fish、goods 每天捎回来几条当地的鱼、每样料几份
  F.BRANCH = { star: 15, cost: { coins: 30000, wood: 150, stone: 150 }, per: 200, fish: 6, goods: 5 };
  F.branchWhy = (s, town) => {
    const B = F.BRANCH;
    if (s.branch[town]) return '已经开着分店了';
    if (F.total(s, town) < B.star) return `攒够 ${B.star} 星，镇上的人才认这块招牌`;
    if (G.Town.at !== town) return `到${G.TOWNS[town].name}才能办`;
    return G.canAfford(s, B.cost) ? '' : '钱或料还不够';
  };
  F.openBranch = (s, town) => {
    if (F.branchWhy(s, town)) return false;
    G.spend(s, F.BRANCH.cost);
    s.branch[town] = s.day;
    const shop = G.map.objects.find((o) => o.act === 'branch');
    if (shop) shop.open = true;
    G.bus.emit('branch:open', { town });
    return true;
  };
  /** 这间分店一颗星一天多少钱，看它是第几间开的；没开的，按现在开算。 */
  F.per = (s, town) => { const at = s.branch[town] || Infinity, older = G.Town.IDS.filter((id) => s.branch[id] && (s.branch[id] < at || (s.branch[id] === at && G.Town.IDS.indexOf(id) < G.Town.IDS.indexOf(town)))); return F.BRANCH.per / (older.length < 2 ? 1 : 2); };
  /** 分店一天挣多少：菜越合口味，生意越好。 */
  F.income = (s, town) => (s.branch[town] ? F.total(s, town) * F.per(s, town) : 0);
  /** 每天早上：分店送来昨天的账，还捎些当地的鱼和料。换日子的时候调一次。 */
  F.morning = (s) => {
    for (const town of G.Town.IDS) {
      if (!s.branch[town]) continue;
      const t = G.TOWNS[town], coins = F.income(s, town);
      G.addCoins(s, coins, false);
      s.daily.branch[town] = coins;
      G.addItem(s, t.fish, F.BRANCH.fish, true);
      for (const it of Object.keys(t.goods)) G.addItem(s, it, F.BRANCH.goods);
    }
  };

  /** 读档时收拾：没有的菜、坏掉的条目去掉。 */
  F.clean = (s) => {
    for (const town of Object.keys(s.flavor)) {
      const book = s.flavor[town];
      for (const id of Object.keys(book)) {
        const q = book[id], star = q && Math.min(3, Math.floor(q.star));
        if (!G.RECIPES[id] || !(star >= 1)) delete book[id];
        else book[id] = { star, add: Array.isArray(q.add) ? q.add.filter((it) => F.ADDS[it]).slice(0, F.MAX) : [] };
      }
    }
  };
})(globalThis.G = globalThis.G || {});
