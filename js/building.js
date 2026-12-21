// 建造与升级、砍树采石、货郎、菜园。只改状态、发事件，不依赖 DOM。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const B = (G.Building = {});
  B.HITS = 3;                 // 一棵树（一块石头）敲几下，也是给几份材料
  /** 采一处能得几份：好斧头多 2 份，丰收日翻倍。 */
  B.nodeYield = (s) => (B.HITS + (G.has(s, 'axe') ? 2 : 0)) * (G.card(s) === 'harvest' ? 2 : 1);

  B.level = (s, id) => s.buildings[id] || 0;

  /** 升到下一级的花费 { coins, wood, stone, hours, served? }；满级返回 null。 */
  B.nextCost = (s, id) => {
    const def = G.buildingDef(id);
    const next = B.level(s, id) + 1;
    return next > def.max ? null : def.levels[next];
  };

  B.houseCount = (s) => G.HOUSE_IDS.filter((id) => s.buildings[id] > 0).length;

  /** 把 id 升到 toLevel 要小馆几级（小馆自己不受限）。 */
  B.needRestaurant = (id, toLevel) => (id === 'restaurant' ? 0 : Math.max(toLevel, G.buildingDef(id).reqRestaurant || 0));

  /** 能不能开工。reasons 里每条是 { code, text }；code: max busy restaurant houses served coins wood stone */
  B.canUpgrade = (s, id) => {
    const reasons = [];
    const no = (code, text) => reasons.push({ code, text });
    const cost = B.nextCost(s, id);
    if (!cost) { no('max', '已经满级了'); return { ok: false, reasons }; }
    const lv = B.level(s, id);
    const rest = s.buildings.restaurant;
    if (s.construction) no('busy', `${G.buildingName(s.construction.id)}还在施工，一次只能盖一处`);
    const need = B.needRestaurant(id, lv + 1);
    if (rest < need) no('restaurant', `要先把小馆升到 ${need} 级`);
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
    s.construction = { id, toLevel: B.level(s, id) + 1, hoursLeft: cost.hours, hoursTotal: cost.hours };
    G.bus.emit('build:start', { id, toLevel: s.construction.toLevel, hours: cost.hours });
    return true;
  };

  /** 推进施工（单位：游戏小时）。这一下完工了返回 true。 */
  B.update = (s, dtHours) => {
    const c = s.construction;
    if (!c) return false;
    c.hoursLeft -= dtHours;
    if (c.hoursLeft > 1e-9) return false;
    s.buildings[c.id] = c.toLevel;
    s.construction = null;
    if (c.id === 'garden') s.garden.ripe = true;          // 盖好（或扩建好）就有一茬菜
    G.bus.emit('build:done', { id: c.id, level: c.toLevel });
    return true;
  };

  /** 这块地的施工进度 0–1；没在施工返回 null。 */
  B.progress = (s, id) => {
    const c = s.construction;
    if (!c || c.id !== id) return null;
    return G.clamp(1 - c.hoursLeft / c.hoursTotal, 0, 1);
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
    if (!at || n >= B.HITS) return null;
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

  const LIMITED = { wood: true, stone: true };

  /** 木头、石头今天一共卖多少：老主顾多卖一倍。 */
  B.shopLimit = (s) => G.shopLimit(s.buildings.restaurant) * (G.has(s, 'bargain') ? 2 : 1);
  /** 今天还能买多少；配菜不限量；不卖的东西是 0。 */
  B.shopLeft = (s, item) => {
    if (!G.SHOP[item]) return 0;
    if (!LIMITED[item]) return Infinity;
    return Math.max(0, B.shopLimit(s) - (s.shop[item] || 0));
  };
  /** 货郎今天的价钱：老主顾半价。 */
  B.price = (s, item) => (G.has(s, 'bargain') ? Math.ceil(G.SHOP[item] / 2) : G.SHOP[item]);
  /** 现在最多买得起、买得到几份。 */
  B.shopMax = (s, item) => (G.SHOP[item] ? Math.min(B.shopLeft(s, item), Math.floor(s.coins / B.price(s, item))) : 0);

  /** 买 n 份，钱或限量不够就能买几份算几份。返回实际买到的数量。 */
  B.shopBuy = (s, item, n) => {
    const k = Math.max(0, Math.min(Math.floor(n), B.shopMax(s, item)));
    if (k <= 0) return 0;
    const cost = k * B.price(s, item);
    s.coins -= cost;
    if (LIMITED[item]) { s[item] += k; s.shop[item] = (s.shop[item] || 0) + k; }
    else s.inv[item] = (s.inv[item] || 0) + k;
    G.bus.emit('shop:buy', { item, n: k, cost });
    return k;
  };

  // ---------- 菜园 ----------

  /** 收菜，返回收到几份蔬菜。 */
  B.harvestGarden = (s) => {
    const lv = s.buildings.garden;
    if (!lv || !s.garden.ripe) return 0;
    const amount = G.BUILDINGS.garden.yield[lv] * (G.card(s) === 'harvest' ? 2 : 1);
    s.inv.veg = (s.inv.veg || 0) + amount;
    s.garden.ripe = false;
    s.stats.harvests++;
    G.bus.emit('garden:harvest', { amount });
    return amount;
  };

  /** 每天早上：树和石头长回来，货郎补货，菜园成熟。 */
  B.dailyReset = (s) => {
    s.nodes = { trees: {}, rocks: {} };
    s.shop = { wood: 0, stone: 0 };
    if (s.buildings.garden > 0) s.garden.ripe = true;
  };
})(globalThis.G = globalThis.G || {});
