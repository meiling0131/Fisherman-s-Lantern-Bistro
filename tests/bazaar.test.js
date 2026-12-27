'use strict';
// 海湾大集：沙湾的地形、分级开出来的摊子、收货鲜货、讲价、彩头、衣裳、戏台、灯塔和游艺的账。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, schooled } = require('./helpers');

const T = 16;
const Z = () => G.Bazaar;
const RULES = () => G.Bazaar.RULES;

function begin(level, seed, more) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 6, storage: 5, stove: 5, workshop: 4, bazaar: level }, more || {});
  G.Sim.init(s);
  G.Home.leave();
  s.clock = 12;
  G.customers.length = 0;
  return s;
}
const go = (map, x, y) => !!G.Path.find(map, map.spots.start.x, map.spots.start.y, x, y);
const stall = (map, id) => map.objects.find((o) => o.act === 'bazaar' && o.id === id);
const gate = (map) => map.objects.find((o) => o.act === 'build' && o.id === 'bazaar');
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// ---------- 地形 ----------

test('海湾往海里铺，有鱼的水面一格没变', () => {
  const map = G.Map.build(fresh()), was = {
    river_shallow: [88, 1377585916], river_deep: [68, 2115402912], sea_shallow: [62, 945456172], sea_deep: [100, 772006130], sea_far: [80, 424896296], beach: [67, 1424427988],
  };
  for (const k of Object.keys(was)) assert.deepEqual([map.zoneTiles[k].length, map.zoneTiles[k].reduce((x, i) => (x * 31 + i) >>> 0, 0)], was[k], k);
});

test('没建大集：海湾是一片空沙滩，走得到海边；路口只有一块牌子', () => {
  const s = fresh(), map = G.Map.build(s);
  assert.ok(go(map, 56, 30) && go(map, 47, 36) && go(map, 62, 36), '沙滩走得到头');
  assert.ok(G.Map.isWater(map, 56, 40), '再往南是海');
  assert.equal(map.objects.filter((o) => o.act === 'bazaar').length, 0);
  const o = gate(map);
  assert.ok(o && !o.level, '有块牌子');
  assert.ok(go(map, G.Map.standTile(map, o, 0, 0).x, G.Map.standTile(map, o, 0, 0).y));
});

test('大集一级一级开：每一级的摊子都在、都走得到，不压着别的东西', () => {
  for (let lv = 1; lv <= 5; lv++) {
    const s = fresh();
    Object.assign(s.buildings, { restaurant: 6, bazaar: lv });
    const map = G.Map.build(s), here = map.objects.filter((o) => o.act === 'bazaar').map((o) => o.id).sort();
    assert.deepEqual(here, Object.keys(G.STALLS).filter((id) => G.STALLS[id].lv <= lv).sort(), lv + ' 级');
    const used = new Set();
    for (const o of map.objects.filter((q) => q.act === 'bazaar' || q.kind === 'tree' || q.kind === 'rock')) {
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) { assert.ok(!used.has(x + ',' + y), `${o.id} 压着东西 ${x},${y}`); used.add(x + ',' + y); assert.ok(!G.Map.isWater(map, x, y), o.id + ' 在水里'); }
    }
    for (const id of here) { const at = G.Map.standTile(map, stall(map, id), 0, 0); assert.ok(at && go(map, at.x, at.y), `${lv} 级 ${id} 走不到`); }
    assert.ok(go(map, 75, 22) && go(map, 49, 22), '大路没堵');
  }
});

test('摊子都朝南：从正面走过去；牌坊底下走得过人', () => {
  const s = begin(5), map = G.map;
  const a = gate(map);
  assert.ok(go(map, a.x + 1, a.y) && go(map, a.x + 2, a.y), '牌坊底下');
  assert.ok(!G.Map.walkable(map, a.x, a.y) && !G.Map.walkable(map, a.x + 3, a.y), '柱子挡人');
  for (const o of map.objects.filter((q) => q.act === 'bazaar')) assert.ok(o.stands.some((p) => p.y >= o.y + o.h), o.id);
  assert.ok(map.spots.fair.length >= 10 && map.spots.fair.every((p) => go(map, p.x, p.y)), '逛集的人走得到的地方');
  assert.ok(s);
});

// ---------- 建造 ----------

test('海湾大集五级，小馆 2–6 级各开一级；每一级都说得出带来什么', () => {
  const s = fresh();
  Object.assign(s, { coins: 1e6, wood: 999, stone: 999 });
  assert.equal(G.BUILDINGS.bazaar.max, 5);
  for (let lv = 0; lv < 5; lv++) {
    s.buildings.bazaar = lv;
    s.buildings.restaurant = lv + 1;
    assert.equal(G.Building.canUpgrade(s, 'bazaar').ok, false, `小馆 ${lv + 1} 级还不行`);
    s.buildings.restaurant = lv + 2;
    assert.equal(G.Building.canUpgrade(s, 'bazaar').ok, true, `小馆 ${lv + 2} 级就行`);
    assert.ok(G.buildingEffect('bazaar', lv + 1).length > 6 && G.doneText('bazaar', lv + 1).length > 3);
  }
  assert.ok(G.BUILDING_IDS.includes('bazaar'));
});

test('没建大集：客流、小费、耐心都不变，也没有赶集日', () => {
  const s = fresh();
  assert.deepEqual([Z().crowd(s, 12), Z().crowd(s, 20), Z().tip(s), Z().patience(s)], [1, 1, 1, 1]);
  s.day = 3;
  assert.equal(Z().market(s), false);
});

test('大集每级让店里多来几分客人；观海轮让晚上更热闹', () => {
  const s = begin(1), a = Z().crowd(s, 12);
  assert.ok(a > 1 && a < 1.06);
  s.buildings.bazaar = 5;
  const noon = Z().crowd(s, 12), night = Z().crowd(s, 19);
  assert.ok(noon > a && noon < 1.25);
  assert.ok(Math.abs(night / noon - 1.2) < 1e-9);
  s.dishes = { grilled_fish: 20, clam_soup: 20 };
  const rate = G.Restaurant.arrivalRate(s, 19);
  s.buildings.bazaar = 0;
  const more = rate / G.Restaurant.arrivalRate(s, 19);
  assert.ok(more > 1.03 && more <= night + 1e-9, `客流真的用上了：多来 ${more.toFixed(2)} 倍`);      // 长年的加成越涨越慢，见 G.Crowd.pull
});

test('逢三赶集：第 3、6、9 天，明天是不是赶集也问得出来', () => {
  const s = begin(1);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 9, 10].map((d) => Z().market(s, d)), [false, false, true, false, false, true, true, false]);
});

// ---------- 收货摊 ----------

test('收货摊：鱼、配菜、木头、石头都收，卖多少拿多少钱', () => {
  const s = begin(1);
  Object.assign(s, { wood: 50, stone: 30, coins: 0 });
  s.inv = { crucian: 10, veg: 4 };
  const ids = Z().sellable(s).map((q) => q.id);
  assert.deepEqual(ids.slice().sort(), ['crucian', 'stone', 'veg', 'wood']);
  s.day = 1; s.daily = G.newDaily(1);
  const not = ids.find((id) => !Z().wants(s).includes(id)), one = Z().price(s, not);
  const have = Z().stock(s, not), got = Z().sell(s, not, 3);
  assert.deepEqual([got.n, got.coins, s.coins, Z().stock(s, not)], [3, one * 3, one * 3, have - 3]);
  assert.equal(Z().sell(s, not, 9999).n, have - 3, '最多卖光');
  assert.equal(Z().sell(s, not, 1).n, 0);
  assert.equal(Z().stock(s, not), 0);
});

test('收货摊：每天急收两样，前头一批多给钱，收够了就回平价；赶集日多收一倍', () => {
  const s = begin(1);
  s.day = 4; s.daily = G.newDaily(4);
  const [w, w2] = Z().wants(s);
  assert.notEqual(w, w2);
  assert.deepEqual(Z().wants(s), [w, w2], '一天里不变');
  const give = (id, n) => { if (id === 'wood' || id === 'stone') s[id] = n; else s.inv[id] = n; };
  const hot = Z().hot(w), base = Z().plain(w);
  assert.equal(Z().price(s, w), hot);
  assert.ok(hot > base, `急收 ${hot} 平价 ${base}`);
  give(w, 100); s.coins = 0;
  const got = Z().sell(s, w, 20);
  assert.equal(got.coins, hot * RULES().quota + base * (20 - RULES().quota));
  assert.equal(Z().price(s, w), base);
  s.day = 6; s.daily = G.newDaily(6);
  const m = Z().wants(s)[0];
  assert.equal(Z().wantLeft(s, m), RULES().quota * 2);
  const days = new Set();
  for (let d = 1; d <= 24; d++) { s.day = d; s.daily = G.newDaily(d); days.add(Z().wants(s).join()); }
  assert.ok(days.size >= 8, '天天不一样');
});

test('倒买倒卖占不到便宜：收货价总比买价低', () => {
  const s = begin(1);
  s.perks.bargain = 1;
  for (const id of Object.keys(G.SHOP)) assert.ok(Z().hot(id) < Math.max(2, G.SHOP[id] / 2 + 0.01), id);
  for (const id of Object.keys(G.FISH)) assert.ok(Z().hot(id) < Z().dealPrice(id), id);
});

test('按钮上报的价，跟真卖出去的钱一分不差：一半急收、一半平价也对', () => {
  const s = begin(1);
  for (const id of Z().wants(s)) { if (G.FISH[id]) s.inv[id] = 40; else if (id === 'wood' || id === 'stone') s[id] = 40; else s.inv[id] = 40; }
  for (const id of Z().wants(s)) for (const n of [3, 20, 99]) { const q = Z().quote(s, id, n); assert.equal(Z().sell(s, id, n).coins, q, id + n); }
  assert.equal(Z().quote(s, 'veg', 0), 0);
});

test('大集当天一共卖了多少，记在当天的账上，日结单列一格', () => {
  const s = begin(1);
  assert.equal(s.daily.bazaar.coins, 0);
  s.wood = 40;
  const a = Z().sell(s, 'wood', 30).coins;
  assert.ok(a > 0);
  assert.equal(s.daily.bazaar.coins, a, '收货摊');
  s.inv.carp = 30;
  Z().put(s, 'carp');
  const d = Z().call(s);
  Z().accept(s, d);
  assert.equal(s.daily.bazaar.coins, a + d.offer, '自家摊位');
  assert.equal(G.Sim.sleep().mart, a + d.offer);
  G.Sim.nextDay();
  assert.equal(s.daily.bazaar.coins, 0, '第二天从头记');
});

// ---------- 鲜货摊 ----------

test('鲜货摊：平日三样、赶集日五样，比货郎便宜；每样一天卖三包', () => {
  const s = begin(1);
  s.coins = 1e5;
  s.day = 4; s.daily = G.newDaily(4);
  const list = Z().deals(s);
  assert.equal(list.length, 3);
  assert.equal(new Set(list.map((d) => d.item)).size, 3);
  assert.deepEqual(Z().deals(s), list, '一天里不变');
  for (const d of list) if (G.SHOP[d.item]) assert.ok(d.price < d.n * G.SHOP[d.item] * 0.8, d.item);
  const d = list[0], was = Z().stock(s, d.item), coins = s.coins;
  assert.equal(Z().buy(s, 0), 'ok');
  assert.deepEqual([Z().stock(s, d.item), s.coins], [was + d.n, coins - d.price]);
  assert.equal(Z().deals(s)[0].left, 2);
  Z().buy(s, 0); Z().buy(s, 0);
  assert.equal(Z().buy(s, 0), 'out');
  s.day = 6; s.daily = G.newDaily(6);
  assert.equal(Z().deals(s).length, 5);
});

test('鲜货摊：钱不够不卖；鱼篓装不下就不收钱', () => {
  const s = begin(1);
  s.coins = 0;
  s.day = 4;
  assert.equal(Z().buy(s, 0), 'poor');
  s.coins = 1e6;
  for (let day = 1; day < 40; day++) {
    s.day = day; s.daily = G.newDaily(day);
    const i = Z().deals(s).findIndex((d) => G.ITEMS[d.item] && G.ITEMS[d.item].kind === 'fish');
    if (i < 0) continue;
    s.inv = { crucian: G.fishCap(s) - 1 };
    const coins = s.coins;
    assert.equal(Z().buy(s, i), 'full');
    assert.equal(s.coins, coins);
    return;
  }
  assert.fail('四十天里总该卖过鱼');
});

test('鲜货摊：没去过的镇子，那边的料不会出现；去做过买卖以后会有', () => {
  const s = begin(5), seen = () => { const out = new Set(); for (let d = 1; d <= 60; d++) { s.day = d; for (const q of Z().deals(s)) out.add(q.item); } return out; };
  const a = seen();
  for (const it of ['cumin', 'chili', 'butter', 'berry', 'loach', 'char']) assert.ok(!a.has(it), it);
  s.towns.sand.trade = true;
  const b = seen();
  assert.ok(b.has('cumin') || b.has('chili'));
  assert.ok(!b.has('butter'));
});

// ---------- 自家摊位 ----------

test('自家摊位：最多摆四样，手上没有的摆不上去；撤下来又能换别的', () => {
  const s = begin(1);
  s.inv = { crucian: 9, veg: 9 }; s.wood = 20; s.stone = 20; s.dishes = { grilled_fish: 5 };
  assert.equal(Z().put(s, 'tuna'), false);
  for (const id of ['crucian', 'veg', 'wood', 'grilled_fish']) assert.equal(Z().put(s, id), true, id);
  assert.equal(Z().put(s, 'stone'), false, '摆满了');
  Z().unput(s, 'veg');
  assert.equal(Z().put(s, 'stone'), true);
  assert.deepEqual(s.bazaar.tray, ['crucian', 'wood', 'grilled_fish', 'stone']);
});

test('讲价：加一次多一成半，成交就把东西给他、钱收下，名气跟着涨', () => {
  const s = begin(1);
  s.wood = 40; s.coins = 0;
  Z().put(s, 'wood');
  const d = Z().call(s);
  assert.equal(d.item, 'wood');
  assert.ok(d.n >= 1 && d.n <= 40 && d.offer > 0);
  d.limit = 2;                                         // 这位肯加两回
  const first = d.offer;
  assert.equal(Z().more(s, d), 'ok');
  assert.ok(d.offer > first);
  const n = d.n, offer = d.offer;
  Z().accept(s, d);
  assert.deepEqual([d.state, s.wood, s.coins, s.bazaar.sold], ['sold', 40 - n, offer, offer]);
  Z().accept(s, d);
  assert.equal(s.coins, offer, '不会收两回钱');
});

test('摆摊卖掉做好的菜：完美的、当天鲜鱼做的份数跟着减，不会比剩下的还多', () => {
  const s = begin(1);
  s.dishes = { grilled_fish: 3 }; s.fine = { grilled_fish: 3 }; s.daily.premium = { grilled_fish: 3 };
  Z().put(s, 'grilled_fish');
  const d = Z().call(s);
  assert.equal(d.item, 'grilled_fish');
  Z().accept(s, d);
  const left = 3 - d.n;
  assert.ok(left < 3);
  assert.deepEqual([s.dishes.grilled_fish, s.fine.grilled_fish, s.daily.premium.grilled_fish], [left, left, left]);
});

test('讲价：加过了头，他扭头就走，东西还是你的', () => {
  const s = begin(1);
  s.wood = 40; s.coins = 0;
  Z().put(s, 'wood');
  const d = Z().call(s);
  d.limit = 1;
  Z().more(s, d);
  assert.equal(Z().more(s, d), 'gone');
  Z().accept(s, d);
  assert.deepEqual([d.state, s.wood, s.coins], ['gone', 40, 0]);
});

test('买主一天就那么几位：平日三位，赶集日多三位，名气大了更多；第二天又来', () => {
  const s = begin(1);
  s.wood = 1e5;
  Z().put(s, 'wood');
  const count = () => { let n = 0; while (n < 40) { const d = Z().call(s); if (!d) break; Z().accept(s, d); n++; } return n; };
  s.day = 4; s.daily = G.newDaily(4); s.bazaar.sold = 0;
  assert.equal(Z().guests(s), 3);
  assert.equal(count(), 3);
  assert.equal(Z().guests(s), 0);
  s.day = 6; s.daily = G.newDaily(6); s.bazaar.sold = 0;
  assert.equal(Z().guests(s), 6);
  s.bazaar.sold = 1e5; s.day = 7; s.daily = G.newDaily(7);
  assert.equal(Z().fame(s), 4);
  assert.equal(Z().guests(s), 7);
});

// ---------- 名气 5–8 级 ----------

/** 名气正好到 lv 级，今天是第 day 天。 */
function famed(lv, day, seed) {
  const s = begin(5, seed);
  s.bazaar.sold = lv ? RULES().fame[lv - 1] : 0; s.bazaar.told = lv;
  s.day = day || 38; s.daily = G.newDaily(s.day);
  return s;
}
/** 今天的买主全请一遍；每位先加 raises 回再成交。返回 { n 几位, sum 一共卖了多少, deals }。 */
function sellOut(s, raises) {
  const deals = [], from = s.bazaar.sold;
  let d;
  while ((d = Z().call(s))) { while (d.state === 'talk' && d.raises < Math.min(d.limit, raises || 0)) Z().more(s, d); Z().accept(s, d); deals.push(d); }
  return { n: deals.length, sum: s.bazaar.sold - from, deals };
}

test('名气满了四级还能往上：再四级，每级多带一样', () => {
  const at = RULES().fame;
  assert.deepEqual(at.slice(4), [160000, 240000, 340000, 460000]);
  at.forEach((n, i) => {
    const s = begin(5);
    s.bazaar.sold = n - 1; assert.deepEqual([Z().fame(s), Z().fameNext(s)], [i, n]);
    s.bazaar.sold = n; assert.equal(Z().fame(s), i + 1);
  });
  assert.equal(Z().fameNext(famed(8)), 0, '到顶了');
  for (const lv of [5, 6, 7, 8]) { const [name, gain] = Z().RANKS[lv]; assert.ok(name && gain && gain.length <= 24, `${lv} 级要说得出多了什么`); }
});

test('五级起货台多一格：摆得下五样；没到五级还是四样', () => {
  for (const [lv, n] of [[0, 4], [4, 4], [5, 5], [8, 5]]) {
    const s = famed(lv);
    s.inv = { crucian: 9, veg: 9, rice: 9 }; s.wood = s.stone = 20; s.dishes = { grilled_fish: 5 };
    assert.equal(Z().slots(s), n);
    const all = ['crucian', 'veg', 'wood', 'grilled_fish', 'stone', 'rice'].map((id) => Z().put(s, id));
    assert.deepEqual(all, all.map((_, i) => i < n), `${lv} 级`);
  }
});

test('五级起要货的量封住；单价一级多 3%，四级往下一个子儿不变', () => {
  const span = (lv, id) => {
    const s = famed(lv), got = new Set();
    s.wood = 1e6; s.inv = { crucian: 1e6 }; s.dishes = { grilled_fish: 1e6 };
    Z().put(s, id);
    for (let i = 0; i < 300; i++) { s.daily = G.newDaily(s.day); got.add(Z().call(s).n); }
    return [Math.min(...got), Math.max(...got)];
  };
  for (const id of ['grilled_fish', 'crucian', 'wood']) {
    assert.ok(span(5, id)[0] > span(4, id)[0], '五级比四级多要一点');
    for (const lv of [6, 7, 8]) assert.deepEqual(span(lv, id), span(5, id), `${lv} 级 ${id}`);
  }
  const unit = (lv, id) => Z().unit(famed(lv), id);
  for (const id of ['grilled_fish', 'crucian', 'wood']) {
    for (const lv of [1, 2, 3, 4]) assert.equal(unit(lv, id), unit(0, id));
    for (const lv of [5, 6, 7, 8]) assert.ok(Math.abs(unit(lv, id) / unit(4, id) - (1 + 0.03 * (lv - 4))) < 1e-9, `${lv} 级 ${id}`);
  }
});

test('六级金字招牌：哪种脾气的都肯多加一回', () => {
  const limits = (lv) => {
    const s = famed(lv), out = {};
    s.wood = 1e6; Z().put(s, 'wood');
    for (let i = 0; i < 900; i++) { s.daily = G.newDaily(s.day); const d = Z().call(s); (out[d.type] = out[d.type] || []).push(d.limit); }
    return Object.fromEntries(Object.keys(G.BUYERS).map((k) => [k, [Math.min(...out[k]), Math.max(...out[k])]]));
  };
  const was = limits(5), now = limits(6);
  for (const k of Object.keys(was)) { assert.deepEqual(was[k], G.BUYERS[k].limit); assert.deepEqual(now[k], was[k].map((n) => n + 1), k); }
});

test('八级百年老摊：赶集才来的那三位，平日也来一半（一天一位、一天两位）；赶集的日子照旧', () => {
  const n = (lv, day) => Z().guests(famed(lv, day));
  for (const day of [38, 40, 43, 44]) for (const lv of [5, 6, 7]) assert.equal(n(lv, day), n(4, day), '五到七级，人数不再多');
  const more = [37, 38, 40, 41].map((d) => n(8, d) - n(7, d));
  assert.deepEqual(more, [1, 2, 1, 2]);
  assert.equal(n(8, 39), n(7, 39));
  assert.equal(n(7, 39), n(7, 38) + RULES().extra);
});

test('一天卖多少：一级比一级多，八级也不过四级的一倍半多点', () => {
  const day = (lv) => {
    let sum = 0;
    for (const D of [37, 38, 40, 41, 43, 44]) for (let k = 1; k <= 12; k++) {
      const s = famed(lv, D, k), best = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)).sort((a, b) => Z().unit(s, b) - Z().unit(s, a)).slice(0, Z().slots(s));
      for (const id of best) { s.dishes[id] = 99; Z().put(s, id); }
      sum += sellOut(s, 2).sum;
    }
    return sum / 72;
  };
  const by = [4, 5, 6, 7, 8].map(day), [four] = by;
  by.slice(1).forEach((n, i) => assert.ok(n > by[i], `${i + 5} 级 ${Math.round(n)}，还不如下一级的 ${Math.round(by[i])}`));
  assert.ok(by[4] < four * 1.65, `八级 ${Math.round(by[4])}，四级 ${Math.round(four)}`);
});

test('从前卖过了头的：一更新就升上来，隔几秒报一级，不一口气弹四个；存了再读不重报', () => {
  const s = begin(5), old = JSON.parse(G.serialize(s));
  delete old.bazaar.told; old.bazaar.sold = 5e5;                    // 2.4 存的：没有这一格
  const t = G.deserialize(JSON.stringify(old)), log = [];
  assert.deepEqual([Z().fame(t), t.bazaar.told], [8, 4], '四级以前的早报过了');
  G.Sim.init(t);
  G.bus.on('bazaar:fame', (e) => log.push([e.level, now]));
  let now = 0;
  for (; now < 60; now += 0.1) Z().update(0.1, t);
  assert.deepEqual(log.map((q) => q[0]), [5, 6, 7, 8]);
  assert.ok(log[0][1] >= 3, '刚进来先让她站稳');
  for (let i = 1; i < 4; i++) assert.ok(log[i][1] - log[i - 1][1] >= 4, '隔开几秒');
  assert.equal(t.bazaar.told, 8);
  G.Sim.init(G.deserialize(G.serialize(t)));
  for (let i = 0; i < 400; i++) Z().update(0.1, G.state);
  assert.equal(log.length, 4, '报过的不再报');
});

test('摊上卖到了数，当场报一级，只报一回', () => {
  const s = famed(4), log = record('bazaar:fame', 'bazaar:deal');
  s.bazaar.sold = RULES().fame[4] - 1; s.wood = 1e4;
  Z().put(s, 'wood');
  Z().accept(s, Z().call(s));
  assert.deepEqual(log.map((q) => q.evt), ['bazaar:deal', 'bazaar:fame']);
  assert.deepEqual([log[1].p.level, s.bazaar.told], [5, 5]);
  for (let i = 0; i < 300; i++) Z().update(0.1, s);
  assert.equal(log.length, 2);
});

test('名气的存档：新开的局照旧是空白的；坏了的收拾干净', () => {
  assert.ok(G.isBlank(fresh()) && G.isBlank(G.deserialize(G.serialize(fresh()))));
  const read = (more) => { const s = JSON.parse(G.serialize(begin(5))); Object.assign(s.bazaar, more); return G.deserialize(JSON.stringify(s)).bazaar; };
  assert.equal(read({ sold: 9000, told: 'x' }).told, 2);
  assert.equal(read({ sold: 0, told: 99 }).told, 0);
  assert.equal(read({ sold: 2e5, told: 5 }).told, 5);
  assert.deepEqual(read({ sold: 2e5, tray: ['wood', 'nothing', 'wood', 7, 'stone', 'veg', 'rice', 'crucian', 'carp'] }).tray, ['wood', 'stone', 'veg', 'rice', 'crucian']);
});

test('摊上没货就没人来，也不白费一位买主', () => {
  const s = begin(1);
  assert.equal(Z().call(s), null);
  s.wood = 5;
  Z().put(s, 'wood');
  s.wood = 0;
  assert.equal(Z().call(s), null);
  assert.equal(Z().guests(s), 3);
});

test('看脸色：爽快人皱了眉就是到顶；嘴硬的一开口就皱眉；会讲价的比见钱就收的多挣两成以上，一味加价的什么也落不着', () => {
  const s = begin(1);
  s.wood = 1e6; s.coins = 0;
  Z().put(s, 'wood');
  const haggle = (wise) => {
    let sum = 0, worth = 0;
    const kinds = {};
    for (let i = 0; i < 600; i++) {
      s.daily = G.newDaily(4); s.bazaar.sold = 0;
      const d = Z().call(s), k = d.type;
      kinds[k] = (kinds[k] || 0) + 1;
      if (k === 'tough') assert.ok(d.face >= 2, '嘴硬的一开口就皱眉');
      worth += d.worth;
      wise(d);
      if (d.state === 'talk') Z().accept(s, d);
      if (d.state === 'sold') sum += d.offer;
    }
    return { sum: sum / worth, kinds };
  };
  const quick = haggle(() => {}), greedy = haggle((d) => { while (d.state === 'talk') Z().more(s, d); });
  const wise = haggle((d) => {
    const most = { frank: 9, tough: 4, thrifty: 1 }[d.type];
    for (let i = 0; i < most && d.state === 'talk'; i++) { if (d.type === 'frank' && d.face >= 2) break; Z().more(s, d); }
  });
  for (const k of ['frank', 'tough', 'thrifty']) assert.ok(quick.kinds[k] > 100, k);
  assert.equal(greedy.sum, 0);
  assert.ok(wise.sum > quick.sum * 1.2, `会讲价 ${wise.sum.toFixed(2)}，见钱就收 ${quick.sum.toFixed(2)}`);
});

test('爽快人的脸从不骗人：没皱眉就还能加，皱了眉再加就走', () => {
  const s = begin(1);
  s.wood = 1e6;
  Z().put(s, 'wood');
  for (let i = 0; i < 300; i++) {
    s.daily = G.newDaily(4);
    const d = Z().call(s);
    if (d.type !== 'frank') continue;
    while (d.face < 2) assert.equal(Z().more(s, d), 'ok');
    assert.equal(Z().more(s, d), 'gone');
  }
});

// ---------- 彩头和摆设 ----------

test('彩头铺：换得起才给，摆设一样只换一件，换来就见效', () => {
  const s = begin(2);
  s.bazaar.tokens = 30;
  const id = Object.keys(G.DECOR).find((k) => G.DECOR[k].tokens > 30);
  assert.equal(Z().redeem(s, id), 'poor');
  s.bazaar.tokens = 1000;
  const before = [Z().crowd(s, 12), Z().patience(s), Z().tip(s)];
  for (const k of Object.keys(G.DECOR)) if (G.DECOR[k].tokens) { assert.equal(Z().redeem(s, k), 'ok', k); assert.equal(Z().redeem(s, k), 'have'); }
  const after = [Z().crowd(s, 12), Z().patience(s), Z().tip(s)];
  after.forEach((v, i) => assert.ok(v > before[i] + 0.05 && v < before[i] + 0.35, `第 ${i} 样 ${before[i]} → ${v}`));
  assert.ok(s.bazaar.tokens >= 0);
});

test('彩头铺也换用得着的东西，换多少回都行', () => {
  const s = begin(2);
  s.bazaar.tokens = 500; s.wood = 0; s.stone = 0;
  for (const id of Object.keys(G.SWAPS)) {
    const q = G.SWAPS[id], was = q.give.map(([it]) => Z().stock(s, it)), t = s.bazaar.tokens;
    assert.equal(Z().redeem(s, id), 'ok');
    assert.equal(Z().redeem(s, id), 'ok');
    assert.equal(s.bazaar.tokens, t - 2 * q.tokens);
    q.give.forEach(([it, n], i) => assert.equal(Z().stock(s, it), was[i] + 2 * n, it));
  }
});

test('摆设让客人更愿意等、多给小费，真的算进店里', () => {
  const s = begin(2);
  s.dishes = { grilled_fish: 20 };
  const wait = () => {
    const c = G.Restaurant.spawn('traveler');
    for (let i = 0; i < 1800 && c.state !== 'wait'; i++) G.Restaurant.update(1 / 30, G.Sim.ctx);
    const v = c.patienceMax;
    G.Restaurant.clear(s);
    return v;
  };
  const a = wait();
  assert.equal(a, G.CUSTOMER.patienceTraveler);
  for (const k of Object.keys(G.DECOR)) s.bazaar.decor[k] = 1;
  assert.ok(wait() > a * 1.05);
});

test('小费多了几成，收的还是整数：摆设、看过戏、放过烟花叠在一起，每一笔都没有小数', () => {
  const s = schooled(begin(5, 7, { house1: 2 }));
  G.Residents.sync(s);
  s.residents[0].job = 'chef';
  s.residents[1].job = 'waiter';
  G.Map.refresh(G.map, s);
  G.Residents.init(G.map, s);
  Object.assign(s.inv, { crucian: 90, shrimp: 90, carp: 40, veg: 40, rice: 40, spice: 40 });
  s.open = true;
  const sell = () => {
    const log = record('coins'), from = log.length;
    for (let i = 0; i < 30 * 60; i++) G.Sim.update(1 / 30);
    return log.slice(from).map((e) => e.p);
  };
  assert.ok(sell().length > 5, '店里有生意');
  for (const k of Object.keys(G.DECOR)) s.bazaar.decor[k] = 1;
  s.daily.bazaar.show = Object.keys(G.PLAYS)[0];
  s.daily.fest.shot = 3;
  assert.ok(Z().tip(s) * G.Fest.tip(s) > 2, '小费翻了一倍还多');
  const paid = sell();
  assert.ok(paid.length > 5);
  for (const p of paid) assert.ok(Number.isInteger(p.amount) && Number.isInteger(p.tip), `收了 ${p.amount}，小费 ${p.tip}`);
  for (const [k, v] of Object.entries({ 金币: s.coins, 今天进账: s.stats.earnedToday, 小费: s.stats.tipsToday, 一共: s.stats.totalEarned })) assert.ok(Number.isInteger(v), `${k} ${v}`);
});

// ---------- 布庄 ----------

test('布庄：花钱买，买了才能穿，随时换回来；远处的衣料要先去过那儿', () => {
  const s = begin(3);
  s.coins = 0;
  const cheap = Object.keys(G.CLOTHES).find((k) => !G.CLOTHES[k].need);
  assert.equal(Z().dress(s, cheap), 'poor');
  s.coins = 1e6;
  assert.equal(Z().wear(s, cheap), false, '还没买');
  assert.equal(Z().dress(s, cheap), 'ok');
  assert.equal(s.coins, 1e6 - G.CLOTHES[cheap].coins);
  assert.equal(s.bazaar.wear, cheap, '买了就换上');
  assert.equal(Z().dress(s, cheap), 'have');
  assert.equal(Z().wear(s, ''), true);
  assert.equal(s.bazaar.wear, '');
  const far = Object.keys(G.CLOTHES).find((k) => G.CLOTHES[k].need === 'sand');
  assert.equal(Z().dress(s, far), 'lock');
  s.towns.sand.been = 1;
  assert.equal(Z().dress(s, far), 'ok');
  const bride = Object.keys(G.CLOTHES).find((k) => G.CLOTHES[k].need === 'home');
  assert.equal(Z().dress(s, bride), 'lock');
  s.tale.home = 24;
  assert.equal(Z().dress(s, bride), 'ok');
});

// ---------- 戏台 ----------

test('戏台：赶集日和过节的晚上唱戏，一晚看一回，小费多三成；看过的记进戏单', () => {
  const s = begin(4);
  s.day = 4; s.daily = G.newDaily(4); s.clock = 19;
  assert.equal(Z().show(s), '');
  s.day = 9; s.daily = G.newDaily(9);
  s.clock = 15;
  assert.equal(Z().show(s), '', '还没开锣');
  s.clock = 19;
  const id = Z().show(s);
  assert.ok(G.PLAYS[id] && G.PLAYS[id].lines.length >= 3);
  const before = Z().tip(s);
  assert.equal(Z().watch(s), id);
  assert.ok(Math.abs(Z().tip(s) / before - 1.3) < 1e-9);
  assert.equal(Z().watch(s), '', '一晚一回');
  assert.equal(s.bazaar.shows[id], 1);
  s.buildings.bazaar = 3; s.daily = G.newDaily(9);
  assert.equal(Z().show(s), '');
});

test('戏一出出轮着唱，没看过的先唱', () => {
  const s = begin(4), n = Object.keys(G.PLAYS).length, seen = [];
  assert.ok(n >= 8);
  for (let i = 0; i < n; i++) { s.day = 3 * (i + 1); s.daily = G.newDaily(s.day); s.clock = 20; seen.push(Z().watch(s)); }
  assert.equal(new Set(seen).size, n);
  s.day += 3; s.daily = G.newDaily(s.day);
  assert.ok(Z().watch(s), '看完一轮还接着唱');
});

test('日程上写得出今晚唱哪一出：白天就定好了，看过了也还是那一出；不唱戏的日子是空串', () => {
  const s = begin(4);
  s.day = 9; s.daily = G.newDaily(9); s.clock = 8;
  const id = Z().tonight(s);
  assert.ok(G.PLAYS[id]);
  assert.equal(Z().show(s), '', '还没开锣');
  s.clock = 19;
  assert.equal(Z().show(s), id);
  Z().watch(s);
  assert.equal(Z().tonight(s), id, '看过了，今晚的戏单不变');
  s.day = 10; s.daily = G.newDaily(10);
  assert.equal(Z().tonight(s), '');
  s.buildings.bazaar = 3; s.day = 9; s.daily = G.newDaily(9);
  assert.equal(Z().tonight(s), '', '还没搭戏台');
});

// ---------- 观海轮 ----------

test('观海轮：一天坐一圈，坐过了今天走路轻快；第二天又能坐', () => {
  const s = begin(4), was = G.Town.boost(G.player, s);
  assert.equal(Z().ride(s), false, '五级才有');
  s.buildings.bazaar = 5;
  assert.equal(Z().rode(s), false);
  assert.equal(Z().ride(s), true);
  assert.equal(Z().rode(s), true);
  assert.ok(G.Town.boost(G.player, s) > was * 1.1);
  s.daily = G.newDaily(s.day + 1);
  assert.equal(Z().rode(s), false);
  assert.equal(G.Town.boost(G.player, s), was);
});

// ---------- 游艺的账 ----------

test('游艺：每样头三把收钱给彩头，之后不收也不给；赶集日彩头加倍', () => {
  const s = begin(3);
  s.coins = 1000; s.day = 4; s.daily = G.newDaily(4);
  const play = (id, score) => { const g = Z().begin(s, id); g.done = true; g.score = score; return Z().finish(s, g); };
  for (let i = 0; i < 3; i++) assert.equal(play('toss', 7).tokens, 7);
  assert.deepEqual([s.coins, s.bazaar.tokens], [1000 - 3 * RULES().fee, 21]);
  assert.equal(Z().fee(s, 'toss'), 0);
  assert.equal(play('toss', 18).tokens, 0);
  assert.deepEqual([s.coins, s.bazaar.tokens, s.bazaar.best.toss], [1000 - 3 * RULES().fee, 21, 18]);
  assert.equal(Z().fee(s, 'crab'), RULES().fee, '别的游艺另算');
  s.day = 6; s.daily = G.newDaily(6);
  assert.equal(play('toss', 7).tokens, 14);
});

test('游艺：钱不够开不了局；没盖到那一级也玩不了', () => {
  const s = begin(2);
  s.coins = RULES().fee - 1;
  assert.equal(Z().begin(s, 'toss'), null);
  s.coins = 1000;
  assert.equal(Z().begin(s, 'crab'), null);
  assert.ok(Z().begin(s, 'toss'));
});

test('捞到的金鱼养进鱼缸：头一条送鱼缸，每多养一种，客人多一分', () => {
  const s = begin(2);
  s.coins = 1000;
  const play = (got) => { const g = Z().begin(s, 'scoop'); g.done = true; g.got = got; g.score = got.length; return Z().finish(s, g); };
  const a = Z().crowd(s, 12), one = play(['red', 'red']);
  assert.deepEqual(one.fresh, ['red']);
  assert.equal(s.bazaar.fish.red, 2);
  assert.ok(s.bazaar.decor.tank);
  const b = Z().crowd(s, 12);
  assert.ok(b > a);
  const two = play(['red', 'lion']);
  assert.deepEqual(two.fresh, ['lion']);
  assert.ok(Z().crowd(s, 12) > b);
});

// ---------- 逛集的人 ----------

test('逛集的人：级别越高越多，赶集日翻一倍；点一下会说话', () => {
  const s = begin(1);
  const count = (lv, day) => { s.buildings.bazaar = lv; s.day = day; s.daily = G.newDaily(day); G.Map.refresh(G.map, s); Z().init(G.map, s); return Z().folk.length; };
  const a = count(1, 4), b = count(5, 4), c = count(5, 6);
  assert.ok(a >= 2 && b > a && c >= b * 1.6 && c <= 24, `${a} ${b} ${c}`);
  const log = record('bazaar:hello');
  const p = Z().folk[0].actor;
  assert.equal(Z().greet(p.x, p.y - 8), true);
  assert.ok(log[0].p.text.length > 2);
  assert.equal(Z().greet(-50, -50), false);
  for (let i = 0; i < 600; i++) Z().update(0.1, s);
  for (const q of Z().folk) assert.ok(q.actor.x > 44 * T, '不会逛到村里去');
  assert.equal(count(0, 6), 0);
});

// ---------- 邻镇的赛道 ----------

test('月牙镇赛骆驼、云顶镇滑雪橇：走得到，收钱给彩头，端午加倍；人不在那儿就玩不了', () => {
  for (const [town, id] of [['sand', 'camel'], ['snow', 'sled']]) {
    const s = begin(2, 1, { road: 3 }), log = record('ui:open');
    s.coins = 5000;
    s.tale.from = 1;                                    // 节日从故事开头那天算起
    assert.equal(Z().begin(s, id), null, '人还在村里');
    assert.ok(G.Town.go(town));
    const o = G.map.objects.find((q) => q.act === 'race');
    assert.equal(o.id, id);
    const at = G.Map.standTile(G.map, o, G.player.x, G.player.y);
    assert.ok(G.Path.find(G.map, G.map.spots.start.x, G.map.spots.start.y, at.x, at.y), '走得到');
    G.Actor.place(G.player, at.x, at.y);
    G.Sim.visit(o);
    for (let i = 0; i < 30; i++) G.Sim.update(1 / 30);
    assert.deepEqual(log.find((e) => e.p.panel === 'play').p, { panel: 'play', id });
    assert.equal(G.Town.handy(o).label, G.GAMES[id].name);
    const play = () => { const g = Z().begin(s, id); g.done = true; g.score = 5; g.rank = 2; return Z().finish(s, g); };
    s.day = 3; s.daily = G.newDaily(3);
    assert.equal(play().tokens, 5, '赶集日只管村里的');
    s.day = 17; s.daily = G.newDaily(17);
    assert.equal(G.Fest.today(s), 'dragon');
    assert.equal(play().tokens, 10);
    assert.equal(Z().begin(s, 'toss'), null, '村里的游艺在镇上玩不了');
    G.Town.back('night');
  }
});

// ---------- 接到游戏里 ----------

test('走到摊子跟前：该开哪个面板开哪个；动作键上写得明白', () => {
  const s = begin(5), log = record('ui:open');
  for (const id of Object.keys(G.STALLS)) {
    const o = stall(G.map, id), at = G.Map.standTile(G.map, o, 0, 0);
    G.Actor.place(G.player, at.x, at.y);
    G.Sim.visit(o);
    for (let i = 0; i < 30; i++) G.Sim.update(1 / 30);
    const own = { mine: 'haggle', stage: 'opera', sky: 'skyride' };
    assert.ok(log.some((e) => e.p.id === id && e.p.panel === (G.STALLS[id].game ? 'play' : own[id] || 'bazaar')), id);
    assert.ok(G.Bazaar.handy(o).label.length >= 2, id);
  }
  assert.ok(s);
});

test('存档：老存档补得上新字段；存了再读一样不少', () => {
  const s = begin(5);
  Object.assign(s.bazaar, { sold: 500, tokens: 9, tray: ['wood'], decor: { cat: 1 }, fish: { red: 2 }, wear: '' });
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back.bazaar, s.bazaar);
  const old = JSON.parse(G.serialize(fresh()));
  delete old.bazaar; delete old.buildings.bazaar; delete old.daily.bazaar;
  const up = G.deserialize(JSON.stringify(old));
  assert.deepEqual(up.bazaar, G.newState().bazaar);
  assert.equal(up.buildings.bazaar, 0);
  assert.ok(G.isBlank(fresh()));
});

test('戏台唱到收了晚市以后：自己守店的，忙完了也赶得上', () => {
  const [from, to] = G.Bazaar.STAGE, dinner = G.Hours.MEALS[1];
  assert.ok(from >= dinner.from && from < dinner.to, '晚市里也能去看，看完小费多');
  assert.ok(to >= dinner.to + 1, `唱到 ${to} 点`);
});
