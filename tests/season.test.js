'use strict';
// 四季：当季的时令料（走过去就捡、货郎也卖）和时令菜；节日菜只在节前节后做。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, STEP = 1 / 20;
/** 第 day 天（故事从第 1 天开始），小馆、灶台给够。 */
function begin(day, levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 4, stove: 4 }, levels || {});
  s.tale.from = 1;
  s.day = day;
  s.daily = G.newDaily(day);
  s.stats.served = 50;
  G.Sim.init(s);
  s.clock = 12;
  G.Restaurant.arrivalRate = () => 0;
  return s;
}
const rate = G.Restaurant.arrivalRate;
test.afterEach(() => { G.Restaurant.arrivalRate = rate; });
const run = (sec) => { for (let i = 0; i < sec / STEP; i++) G.Sim.update(STEP); };
const SEASONAL = { autumn: 'osmanthus', winter: 'bamboo', spring: 'mugwort', summer: 'leaf' };

test('四季各有一样时令料；故事没开始就没有', () => {
  assert.equal(G.Forage.item(begin(22)), 'osmanthus');
  assert.equal(G.Forage.item(begin(5)), 'bamboo');
  assert.equal(G.Forage.item(begin(12)), 'mugwort');
  assert.equal(G.Forage.item(begin(17)), 'leaf');
  const s = begin(5);
  s.tale.from = 0;
  assert.equal(G.Forage.item(s), '');
  assert.deepEqual(G.Forage.spots(s), []);
});

test('头两天先不长：刚开店的人已经够忙了', () => {
  assert.equal(G.Forage.item(begin(1)), '');
  assert.equal(G.Forage.item(begin(2)), '');
  assert.equal(G.Forage.item(begin(3)), 'bamboo');
});

test('地上长几处：都在走得到的地方，互相不挨着，不在地块和路上，同一天不变，换一天换地方', () => {
  for (const day of [3, 5, 8, 9, 12, 16, 20, 22, 24, 30]) {
    const s = begin(day), list = G.Forage.spots(s);
    assert.equal(list.length, G.Forage.COUNT * (G.Year.fest(s) && G.Year.fest(s).id === 'qingming' ? 2 : 1), `第 ${day} 天 ${list.length} 处`);
    for (const p of list) {
      assert.ok(G.Path.find(G.map, 24, 22, p.x, p.y), `第 ${day} 天 (${p.x},${p.y}) 走不到`);
      assert.notEqual(G.map.terrain[p.y * G.map.w + p.x], G.T.DIRT, '长在路上了');
      for (const q of list) if (q !== p) assert.ok(Math.abs(p.x - q.x) + Math.abs(p.y - q.y) > 1, '挨在一起了');
    }
    assert.deepEqual(G.Forage.spots(s), list);
  }
  const a = G.Forage.spots(begin(4)).map((p) => p.x + ',' + p.y), b = G.Forage.spots(begin(5)).map((p) => p.x + ',' + p.y);
  assert.notDeepEqual(a, b);
});

test('走过去就捡起来，一处两份，捡过的今天不再长', () => {
  const s = begin(5), got = record('forage:pick'), p = G.Forage.spots(s)[0];
  G.Actor.place(G.player, p.x, p.y);
  run(0.2);
  assert.equal(s.inv.bamboo, G.Forage.EACH);
  assert.equal(got.length, 1);
  assert.deepEqual([got[0].p.item, got[0].p.n], ['bamboo', G.Forage.EACH]);
  assert.equal(G.Forage.spots(s).length, G.Forage.COUNT - 1);
  run(1);
  assert.equal(s.inv.bamboo, G.Forage.EACH, '不会捡两遍');
  assert.equal(G.fishCount(s), 0, '不占鱼篓');
});

test('头一回捡到时说一句能做什么菜，只说一次', () => {
  const s = begin(5), said = record('forage:first');
  for (const p of G.Forage.spots(s).slice(0, 3)) { G.Actor.place(G.player, p.x, p.y); run(0.2); }
  assert.equal(said.length, 1);
  assert.equal(said[0].p.item, 'bamboo');
  assert.deepEqual(said[0].p.dishes, ['bamboo_carp', 'winter_pot']);
});

test('时令菜只在当季做得出来，每季两道，都用得上当季的料', () => {
  for (const [season, day] of [['autumn', 22], ['winter', 5], ['spring', 12], ['summer', 17]]) {
    const s = begin(day), ids = G.RECIPE_ORDER.filter((id) => G.RECIPES[id].season);
    const mine = ids.filter((id) => G.RECIPES[id].season === season);
    assert.equal(mine.length, 2, season);
    for (const id of mine) assert.ok(G.RECIPES[id].needs[SEASONAL[season]], id);
    assert.deepEqual(ids.filter((id) => G.Cooking.unlocked(s, id)), mine, `${season} 只做得了自己的`);
  }
});

test('过了季，菜单上就没有了；手上剩的料还留着，做好的还能卖', () => {
  const s = begin(8);
  Object.assign(s.inv, { carp: 3, bamboo: 3 });
  s.dishes = { bamboo_carp: 2 };
  assert.ok(G.Orders.list(s).includes('bamboo_carp'));
  s.day = 9; s.daily = G.newDaily(9);
  assert.ok(!G.Orders.menu(s).includes('bamboo_carp'));
  assert.equal(G.Cooking.wokMax(s, 'bamboo_carp'), 0);
  assert.ok(G.Orders.list(s).includes('bamboo_carp'), '台上那两份还能点');
  assert.equal(s.inv.bamboo, 3);
});

test('时令菜和节日菜跟着灶台长价，客人也更爱点', () => {
  const s = begin(5, { stove: 2 });
  const low = G.menuPrice(s, 'bamboo_carp');
  s.buildings.stove = 5;
  const high = G.menuPrice(s, 'bamboo_carp');
  assert.ok(high > low * 1.8, `${low} → ${high}`);
  assert.ok(high < G.menuPrice(s, 'lobster_feast') * 1.1, '别比龙虾大餐还贵');
  const plain = G.menuPrice(s, 'braised_carp');
  s.buildings.stove = 2;
  assert.equal(G.menuPrice(s, 'braised_carp'), plain, '平常的菜不变');
  Object.assign(s.inv, { carp: 30, bamboo: 30, spice: 30 });
  s.menu.off = {};
  for (const id of G.RECIPE_ORDER) if (!['bamboo_carp', 'braised_carp'].includes(id)) s.menu.off[id] = 1;
  let n = 0;
  for (let i = 0; i < 400; i++) if (G.Orders.choose(s, {}).want === 'bamboo_carp') n++;
  assert.ok(n > 250, `400 位里 ${n} 位点了时令菜`);
});

test('节日菜要先学会，而且只在节前两天到节后一天做', () => {
  const s = begin(24);
  assert.ok(!G.Cooking.unlocked(s, 'mooncake'), '还没学');
  s.known.mooncake = 1;
  const can = (day) => { s.day = day; return G.Cooking.unlocked(s, 'mooncake'); };
  assert.deepEqual([21, 22, 23, 24, 25, 26].map(can), [false, true, true, true, true, false]);
  assert.deepEqual([45, 46, 48, 49, 50].map(can), [false, true, true, true, false], '往后年年能做');
});

test('每样新料、每道新菜都有名字；配菜的组合不和别的菜撞', () => {
  const seen = {};
  for (const id of G.RECIPE_ORDER) {
    const key = Object.keys(G.RECIPES[id].needs).sort().join('+');
    assert.ok(!seen[key], `${id} 和 ${seen[key]} 用料一样`);
    seen[key] = id;
    for (const it of Object.keys(G.RECIPES[id].needs)) assert.ok(G.ITEMS[it], it);
  }
});

// ---------- 货郎 ----------

test('货郎摆出当季的料；节日快到了，摆出节日菜要用的面粉和糖', () => {
  const plain = (s) => G.Building.shopList(s).filter((it) => !G.Terms.goods(s).includes(it));      // 节气菜的料另外摆在前头，见 terms.test.js
  assert.deepEqual(plain(begin(2)), ['veg', 'rice', 'spice', 'wood', 'stone']);
  const s = begin(4);
  assert.deepEqual(plain(s), ['veg', 'rice', 'spice', 'bamboo', 'flour', 'wood', 'stone'], '冬至要包饺子');
  assert.ok(G.Building.shopList(begin(17)).includes('leaf'));
  assert.ok(G.Building.shopList(begin(20)).includes('sugar'), '七夕的巧果');
  assert.ok(!G.Building.shopList(begin(14)).includes('sugar'));
  s.coins = 1000;
  assert.equal(G.Building.shopBuy(s, 'bamboo', 5), 5);
  assert.equal(s.inv.bamboo, 5);
  s.day = 12; s.daily = G.newDaily(12);
  assert.equal(G.Building.shopBuy(s, 'bamboo', 5), 0, '过了季就没得卖');
});

test('货郎专线也送当季的料：菜单上用得着才买', () => {
  const s = begin(5, { restaurant: 5, storage: 4, line: 4, stove: 4 });
  s.coins = 50000;
  Object.assign(s.inv, { veg: 60, rice: 60, spice: 60, flour: 60 });
  run(60);
  assert.ok((s.inv.bamboo || 0) > 0, '冬笋也该送来');
});

test('当季的料没了，「找食材」去最近那一处，都捡完了就找货郎', () => {
  const s = begin(5), spots = G.Forage.spots(s);
  G.Actor.place(G.player, spots[2].x, spots[2].y + 1);
  const p = G.Forage.nearest(s, G.player.x, G.player.y);
  assert.ok(p);
  s.daily.picked = Object.fromEntries(spots.map((q) => [q.i, 1]));
  assert.equal(G.Forage.nearest(s, G.player.x, G.player.y), null);
});
