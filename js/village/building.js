// 建造与升级、砍树采石、货郎、菜园。只改状态、发事件，不依赖 DOM。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const B = (G.Building = {});
  B.HITS = 3;                 // 一棵树（一块石头）敲几下，也是给几份材料
  const BY_SKILL = 0.05;      // 工匠手艺每高一级，工期短几成
  /** 采一处能得几份：好斧头多 2 份，丰收日翻倍。 */
  B.nodeYield = (s) => (B.HITS + (G.has(s, 'axe') ? 2 : 0)) * (G.Cards.has(s, 'harvest') ? 2 : 1);

  B.level = (s, id) => s.buildings[id] || 0;

  /** 工期打几折：工棚 3 级短三成，工匠们的手艺每高一级再短半成。 */
  B.hurry = (s) => G.BUILDINGS.yard.hurry[B.level(s, 'yard')] * (1 - BY_SKILL * s.residents.reduce((n, r) => n + (r.job === 'builder' ? G.Residents.skill(r) - 1 : 0), 0));
  /** 升到下一级的花费 { coins, wood, stone, hours, served? }；满级返回 null。 */
  B.nextCost = (s, id) => {
    const cost = G.buildingDef(id).levels[B.level(s, id) + 1] || null, hurry = cost ? B.hurry(s) : 1;
    return cost && G.Cards.cost(s, hurry < 1 ? Object.assign({}, cost, { hours: cost.hours * hurry }) : cost);
  };

  /** 正在盖的几处：[{ id, toLevel, hoursLeft, hoursTotal }]，先开工的在前。 */
  B.sites = (s) => s.sites;
  /** 这座楼的工地；没在盖是 null。 */
  B.site = (s, id) => s.sites.find((c) => c.id === id) || null;
  /** 能同时盖几处：自己张罗一处，在岗的工匠一位再添一处。 */
  B.crews = (s) => 1 + G.Residents.count(s, 'builder');
  /** 怎么能再多盖一处，一句话。 */
  B.crewTip = (s) => {
    const yard = B.level(s, 'yard');
    if (G.Residents.count(s, 'builder') < G.BUILDINGS.yard.crew[yard]) return '再雇一位工匠，就能多盖一处';
    if (B.site(s, 'yard') && yard < 2) return yard ? '工棚升好以后，能再雇一位' : '工棚盖好以后雇一位工匠，就能同时盖两处';
    if (!yard) return s.buildings.restaurant < G.BUILDINGS.yard.reqRestaurant ? '小馆 2 级能盖工棚，雇了工匠就能同时盖两处' : '盖座工棚、雇一位工匠，就能同时盖两处';
    return yard < 2 ? '工棚升到 2 级，能再雇一位' : '三处一起盖，已经到顶了';
  };
  /**
   * 第 k 位（从 0 数）来干活的人站哪一格，朝哪一点（像素）敲：{ x, y, to }。from 是他现在在哪（像素）。
   * 没有地块的几样各有各的地方：小馆、客栈、小屋在门的两边，灶台在厨房里，运输线在西墙外，修路在山脚下。
   */
  B.foot = (map, id, from, k) => {
    const r = map.restaurant, side = k % 2 ? -1 : 1, front = r.oy + r.h;
    const at = { restaurant: [r.door[side > 0 ? 1 : 0].x + side, front + 1, 0, -1], stove: [r.ox + 2, r.oy + 1 + (k % 2), 0, -1], line: [r.ox - 2, r.oy - 1 - (k % 2), 1, 0], road: [56 - (k % 2), 20, 0, -1], cottage: [map.spots.home.x + side, map.spots.home.y, 0, -1] };
    const o = map.objects.find((q) => (id === 'traps' ? q.act === 'trap' : q.act === 'build' && q.id === id)), q = o ? null : at[id === 'inn' ? 'restaurant' : id];
    if (!o) return { x: q[0], y: q[1], to: { x: (q[0] + 0.5 + q[2] / 2) * TILE, y: (q[1] + 0.5 + q[3] / 2) * TILE } };
    let t = G.Map.standTile(map, o, from.x, from.y) || { x: o.x, y: o.y + o.h };
    if (k) t = G.Map.nearestWalkable(map, t.x + side, t.y, 2) || t;
    const x = t.x * TILE + 8, y = t.y * TILE + 8;
    return { x: t.x, y: t.y, to: { x: G.clamp(x, o.x * TILE, (o.x + o.w) * TILE), y: G.clamp(y, o.y * TILE, (o.y + o.h) * TILE) } };
  };

  /** 有几间民居，正盖着的也算。 */
  B.houseCount = (s) => G.HOUSE_IDS.filter((id) => s.buildings[id] > 0 || B.site(s, id)).length;

  /** 把 id 升到 toLevel 要小馆几级（小馆自己不受限）。没另写的，升到几级就要几级，到小馆的顶为止。 */
  B.needRestaurant = (id, toLevel) => {
    const def = G.buildingDef(id);
    return id === 'restaurant' ? 0 : def.req ? def.req[toLevel] : Math.min(G.BUILDINGS.restaurant.max, Math.max(toLevel, def.reqRestaurant || 0));
  };

  /** 盖它之前要先有什么：{ 建筑: 几级 }。 */
  B.needs = (id, toLevel) => { const def = G.buildingDef(id); return Object.assign({}, def.needs, (def.needsAt || {})[toLevel]); };
  /** 这块空地该不该立牌子：前头的都有了、日子到了，就差花钱。故事带出来的（story），讲到了才立。 */
  B.known = (s, id) => {
    const def = G.buildingDef(id);
    return s.buildings.restaurant >= Math.max(def.reqRestaurant || 0, G.HOUSE_IDS.indexOf(id) + 1) && Object.entries(def.needs || {}).every(([dep, n]) => B.level(s, dep) >= n) && !(def.story && G.Side.why(s, id, 1)) && !G.Gate.why(s, id, 1);
  };

  // 用熟了才往上加：楼 -> [用过几回, 还差 n 回怎么说]；各级要几回写在 data.js 的 used
  const USED = { trawler: [(s) => s.crew.trips, (n) => `再出 ${n} 趟海，老周才肯往上加`], bath: [(s) => s.bath.guests, (n) => `再招呼 ${n} 位客人，才忙得过更大的`] };
  /** 能不能开工。reasons 里每条是 { code, text }；code: max going busy gate restaurant story need used houses served coins wood stone */
  B.canUpgrade = (s, id) => {
    const reasons = [];
    const no = (code, text) => reasons.push({ code, text });
    const cost = B.nextCost(s, id);
    if (!cost) { no('max', '已经满级了'); return { ok: false, reasons }; }
    if (B.site(s, id)) { no('going', '这儿正在施工'); return { ok: false, reasons }; }
    const lv = B.level(s, id);
    const rest = s.buildings.restaurant;
    if (s.sites.length >= B.crews(s)) no('busy', `工匠都忙着。${B.crewTip(s)}`);
    const wait = G.Gate.why(s, id, lv + 1);
    if (wait) no('gate', wait);                              // 日子还没到，见 village/gates.js
    const need = B.needRestaurant(id, lv + 1);
    if (rest < need) no('restaurant', `要先把小馆升到 ${need} 级`);
    else { const why = G.Side.why(s, id, lv + 1); if (why) no('story', why); }      // 故事还没讲到，见 story/side.js
    for (const [dep, n] of Object.entries(B.needs(id, lv + 1))) {
      if (B.level(s, dep) < n) no('need', n > 1 ? `要先把${G.buildingName(dep)}升到 ${n} 级` : `要先有${G.buildingName(dep)}`);
    }
    const [use, left] = USED[id] || [], short = use ? G.BUILDINGS[id].used[lv + 1] - use(s) : 0;
    if (short > 0) no('used', left(short));
    if (G.HOUSE_IDS.includes(id) && lv === 0 && B.houseCount(s) >= rest) no('houses', `小馆 ${rest} 级只能有 ${rest} 间民居`);
    if (cost.served && s.stats.served < cost.served) no('served', `要累计接待 ${cost.served} 位客人（现在 ${s.stats.served} 位）`);
    if (s.coins < cost.coins) no('coins', `金币还差 ${cost.coins - s.coins}`);
    if (s.wood < cost.wood) no('wood', `木头还差 ${cost.wood - s.wood}`);
    if (s.stone < cost.stone) no('stone', `石头还差 ${cost.stone - s.stone}`);
    return { ok: reasons.length === 0, reasons };
  };

  /** 开工：扣资源，记工期。条件不够返回 false，什么都不动。 */
  B.start = (s, id) => {
    if (!B.canUpgrade(s, id).ok) return false;
    const cost = B.nextCost(s, id);
    G.spend(s, cost);
    const site = { id, toLevel: B.level(s, id) + 1, hoursLeft: cost.hours, hoursTotal: cost.hours };
    s.sites.push(site);
    G.Cards.use(s, 'timber');
    G.bus.emit('build:start', { id, toLevel: site.toLevel, hours: cost.hours });
    return true;
  };

  /** 这几处完工：先都记好再报喜，免得头一处报喜的时候，后一处还是旧样子。 */
  function finish(s, done) {
    s.sites = s.sites.filter((c) => !done.includes(c));
    for (const c of done) {
      s.buildings[c.id] = c.toLevel;
      if (c.id === 'garden') s.garden.ripe = true;          // 盖好（或扩建好）就有一茬菜
    }
    const list = done.map((c) => ({ id: c.id, level: c.toLevel }));
    for (const e of list) G.bus.emit('build:done', e);
    return list;
  }
  /** 几处工地一起往前推（单位：游戏小时）。返回这一下完工的：[{ id, level }]。 */
  B.update = (s, dtHours) => {
    if (!s.sites.length) return [];
    for (const c of s.sites) c.hoursLeft -= dtHours;
    return finish(s, s.sites.filter((c) => c.hoursLeft <= 1e-9));
  };

  /** 这一处加急要付多少现钱：剩下的工时越长、楼越贵，越贵。没在施工是 0。 */
  B.rushCost = (s, id) => {
    const c = B.site(s, id);
    return c ? Math.ceil(c.hoursLeft * (30 + G.buildingDef(c.id).levels[c.toLevel].coins * 0.02)) : 0;
  };
  /** 加急：多请些人手，这一处当场完工。钱不够、没在施工返回 false。 */
  B.rush = (s, id) => {
    const cost = B.rushCost(s, id);
    if (!cost || s.coins < cost) return false;
    s.coins -= cost;
    finish(s, [B.site(s, id)]);
    return true;
  };

  /** 这块地的施工进度 0–1；没在施工返回 null。 */
  B.progress = (s, id) => {
    const c = B.site(s, id);
    return c ? G.clamp(1 - c.hoursLeft / c.hoursTotal, 0, 1) : null;
  };

  // ---------- 砍树采石 ----------

  /**
   * 敲一下树或石头（kind: 'tree' | 'rock'，idx 是它在地图里的编号）。
   * 返回 { n 第几下, done, amount }；已经采光了返回 null。
   */
  B.hitNode = (s, map, kind, idx) => {
    const key = kind === 'tree' ? 'trees' : 'rocks';
    const at = map[key] && map[key][idx];
    const n = s.nodes[key][idx] || 0;
    if (!at || n >= B.HITS || G.Map.under(s, at)) return null;
    s.nodes[key][idx] = n + 1;
    const x = at.x * TILE + 8, y = at.y * TILE + 8;
    G.bus.emit('node:hit', { kind, idx, n: n + 1, x, y });
    if (n + 1 < B.HITS) return { n: n + 1, done: false, amount: 0 };
    const amount = B.nodeYield(s);
    if (kind === 'tree') s.wood += amount; else s.stone += amount;
    const o = map.objects.find((q) => q.act === kind && q.id === idx);
    if (o) o.depleted = true;
    G.bus.emit('node:done', { kind, idx, amount, x, y });
    return { n: n + 1, done: true, amount };
  };

  // ---------- 货郎 ----------

  const LIMITED = { wood: true, stone: true };           // 不进厨房的，另外记在 s.wood、s.stone 里
  const CARTS = [1, 5, 12, 25];                          // 木头、石头一天最多拉几车，各是平价的几倍：头一车平价，后头的要去外村调

  /** 木头、石头一车有多少：老主顾多一倍。 */
  B.shopLimit = (s) => G.shopLimit(s.buildings.restaurant) * (G.has(s, 'bargain') ? 2 : 1);
  /** 木头、石头今天卖到第几车了（0 是平价那一车）；别的东西不分车，都是 0。 */
  B.cart = (s, item) => (LIMITED[item] ? Math.min(CARTS.length - 1, Math.floor((s.shop[item] || 0) / B.shopLimit(s))) : 0);
  const ALWAYS = { veg: 1, rice: 1, spice: 1, wood: 1, stone: 1 };
  const TREAT = { flour: 1, sugar: 1 };                  // 只在做节日菜的那几天有
  const SAUCE = { soy: 1, sugar: 1, vinegar: 1, ginger: 1, scallion: 1 };        // 去过邻镇以后，改良菜要用
  /** 货郎今天摆出来的：最前头是节气菜的料，再是平日那几样，当季的时令料，节日菜要用的面粉和糖，改良菜用的调料，和邻镇搭上了线的料。 */
  B.shopList = (s) => {
    const treats = {};
    for (const id of G.RECIPE_ORDER) { const r = G.RECIPES[id]; if (r.fest && G.Year.near(s, r.fest)) Object.assign(treats, r.needs); }
    const term = G.Terms.goods(s);
    return term.concat(G.SHOP_ORDER.filter((it) => !term.includes(it) && (ALWAYS[it] || it === G.Forage.item(s) || (TREAT[it] && treats[it]) || (SAUCE[it] && G.Flavor.open(s)) || G.Town.traded(s, it))));
  };
  /** 眼前还能买几份：木头、石头是这一车剩下的（四车都卖完了是 0），节气的料每天限量，别的配菜不限；不卖的东西是 0。 */
  B.shopLeft = (s, item) => {
    if (!B.shopList(s).includes(item)) return 0;
    const term = G.ITEMS[item] && G.ITEMS[item].term;
    if (!LIMITED[item] && !term) return Infinity;
    return Math.max(0, (term ? G.Terms.limit(s, item) : B.shopLimit(s) * (B.cart(s, item) + 1)) - (s.shop[item] || 0));
  };
  /** 第几车的价钱：老主顾半价，抽到货郎让利再半价；两样都有，也不低于收货摊急收的价，省得倒买倒卖。 */
  const tag = (s, item, cart) => {
    const k = (G.has(s, 'bargain') ? 2 : 1) * (G.Cards.has(s, 'sale') ? 2 : 1);
    return Math.max(k > 2 ? G.Bazaar.hot(item) : 1, Math.ceil(G.SHOP[item] * CARTS[cart] / k));
  };
  /** 货郎眼下的价钱：木头、石头越往后的车越贵。 */
  B.price = (s, item) => tag(s, item, B.cart(s, item));
  /** 买 n 份一共要多少钱，跨着几车也算；今天买不到这么多是 Infinity。 */
  B.shopCost = (s, item, n) => {
    if (!LIMITED[item]) return n > B.shopLeft(s, item) ? Infinity : n * B.price(s, item);
    const full = B.shopLimit(s);
    let sold = s.shop[item] || 0, left = n, sum = 0;
    while (left > 0) {
      const cart = Math.floor(sold / full), k = Math.min(left, full * (cart + 1) - sold);
      if (cart >= CARTS.length) return Infinity;
      sum += k * tag(s, item, cart);
      sold += k;
      left -= k;
    }
    return sum;
  };
  /** 现在最多买得起、买得到几份。 */
  B.shopMax = (s, item) => (G.SHOP[item] ? Math.min(B.shopLeft(s, item), Math.floor(s.coins / B.price(s, item))) : 0);

  /** 买 n 份，钱不够、眼前这一车不够，就能买几份算几份。返回实际买到的数量。 */
  B.shopBuy = (s, item, n) => {
    const k = Math.max(0, Math.min(Math.floor(n), B.shopMax(s, item)));
    if (k <= 0) return 0;
    const cost = k * B.price(s, item);
    s.coins -= cost;
    if (LIMITED[item]) s[item] += k; else s.inv[item] = (s.inv[item] || 0) + k;
    if (LIMITED[item] || G.ITEMS[item].term) s.shop[item] = (s.shop[item] || 0) + k;
    G.bus.emit('shop:buy', { item, n: k, cost });
    return k;
  };

  // ---------- 菜园 ----------

  /** 收菜，返回收到几份蔬菜。四级起地边上还种着葱和姜，一并收。 */
  B.harvestGarden = (s) => {
    const lv = s.buildings.garden;
    if (!lv || !s.garden.ripe) return 0;
    const def = G.BUILDINGS.garden, k = G.Cards.has(s, 'harvest') ? 2 : 1, amount = def.yield[lv] * k, more = {};
    for (const it of ['scallion', 'ginger']) if (def[it][lv]) more[it] = def[it][lv] * k;
    for (const [it, n] of Object.entries({ veg: amount, ...more })) { s.inv[it] = (s.inv[it] || 0) + n; G.Auto.log(s, 'garden', n); }
    s.garden.ripe = false;
    s.stats.harvests++;
    G.bus.emit('garden:harvest', { amount, more });
    return amount;
  };

  /** 每天早上：树和石头长回来，货郎补货，菜园成熟。 */
  B.dailyReset = (s) => {
    s.nodes = { trees: {}, rocks: {} };
    s.shop = { wood: 0, stone: 0 };
    if (s.buildings.garden > 0) s.garden.ripe = true;
  };
})(globalThis.G = globalThis.G || {});
