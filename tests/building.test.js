'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const B = () => G.Building;
/** 一份什么都不缺的状态，专门测“别的条件”。 */
function rich(levels) {
  const s = fresh();
  Object.assign(s, { coins: 99999, wood: 999, stone: 999 });
  s.stats.served = 9999;
  Object.assign(s.buildings, levels || {});
  return s;
}
const codes = (r) => r.reasons.map((x) => x.code);

// ---------- 等级与花费 ----------

test('level：读出建筑现在几级', () => {
  const s = fresh();
  assert.equal(B().level(s, 'restaurant'), 1);
  assert.equal(B().level(s, 'workshop'), 0);
});

test('nextCost：下一级的花费；满级返回 null', () => {
  const s = fresh();
  assert.deepEqual(B().nextCost(s, 'workshop'), { coins: 80, wood: 12, stone: 0, hours: 1 });
  assert.equal(B().nextCost(s, 'restaurant').served, G.BUILDINGS.restaurant.levels[2].served);
  s.buildings.garden = 6;
  assert.equal(B().nextCost(s, 'garden'), null);
});

// ---------- 能不能升级 ----------

test('资源不够不能升级，并说出缺什么', () => {
  const s = fresh();           // 30 金币，没有木头
  const r = B().canUpgrade(s, 'workshop');
  assert.equal(r.ok, false);
  assert.deepEqual(codes(r).sort(), ['coins', 'wood']);
  for (const x of r.reasons) assert.ok(x.text.length > 0);
});

test('资源够、条件够：可以升级', () => {
  const s = fresh();
  Object.assign(s, { coins: 80, wood: 12 });
  assert.deepEqual(B().canUpgrade(s, 'workshop'), { ok: true, reasons: [] });
});

test('其他建筑的等级不能超过小馆', () => {
  const s = rich({ workshop: 1 });          // 小馆 1 级
  assert.deepEqual(codes(B().canUpgrade(s, 'workshop')), ['restaurant']);
  s.buildings.restaurant = 2;
  assert.equal(B().canUpgrade(s, 'workshop').ok, true);
});

test('小馆升 2 级要累计接待够客人', () => {
  const s = rich(), need = G.BUILDINGS.restaurant.levels[2].served;
  s.stats.served = need - 1;
  assert.deepEqual(codes(B().canUpgrade(s, 'restaurant')), ['served']);
  s.stats.served = need;
  assert.equal(B().canUpgrade(s, 'restaurant').ok, true);
});

test('民居的间数不能超过小馆等级', () => {
  const s = rich({ house1: 1 });            // 小馆 1 级，已经有一间
  assert.deepEqual(codes(B().canUpgrade(s, 'house2')), ['houses']);
  s.buildings.restaurant = 2;
  assert.equal(B().canUpgrade(s, 'house2').ok, true);
});

test('给已有的民居加盖，不占新的间数', () => {
  const s = rich({ restaurant: 2, house1: 1, house2: 1 });
  assert.equal(B().canUpgrade(s, 'house1').ok, true);       // 1 → 2 级，没超过小馆 2 级
  assert.deepEqual(codes(B().canUpgrade(s, 'house3')), ['houses']);
});

test('码头要小馆 2 级', () => {
  const s = rich();
  assert.deepEqual(codes(B().canUpgrade(s, 'pier')), ['restaurant']);
  s.buildings.restaurant = 2;
  assert.equal(B().canUpgrade(s, 'pier').ok, true);
});

test('满级不能再升', () => {
  const s = rich({ restaurant: 6, garden: 6 });
  assert.deepEqual(codes(B().canUpgrade(s, 'garden')), ['max']);
});

test('已经有一处在施工，别处不能开工', () => {
  const s = rich();
  assert.equal(B().start(s, 'workshop'), true);
  assert.deepEqual(codes(B().canUpgrade(s, 'storage')), ['busy']);
  assert.equal(B().start(s, 'storage'), false);
});

// ---------- 开工与完工 ----------

test('开工：扣掉资源，记下工期，发事件', () => {
  const s = fresh();
  Object.assign(s, { coins: 100, wood: 20, stone: 5 });
  const log = record('build:start');
  assert.equal(B().start(s, 'workshop'), true);
  assert.deepEqual([s.coins, s.wood, s.stone], [20, 8, 5]);
  assert.deepEqual(s.sites, [{ id: 'workshop', toLevel: 1, hoursLeft: 1, hoursTotal: 1 }]);
  assert.equal(s.buildings.workshop, 0);                    // 还没盖好
  assert.equal(log.length, 1);
  assert.equal(log[0].p.id, 'workshop');
});

test('条件不够时开工：什么都不扣', () => {
  const s = fresh();
  assert.equal(B().start(s, 'workshop'), false);
  assert.equal(s.coins, 30);
  assert.deepEqual(s.sites, []);
});

test('按工时推进，完工后等级 +1 并发事件', () => {
  const s = rich();
  B().start(s, 'storage');                                  // 1 小时
  const log = record('build:done');
  B().update(s, 0.4);
  assert.equal(s.buildings.storage, 0);
  assert.ok(Math.abs(s.sites[0].hoursLeft - 0.6) < 1e-9);
  B().update(s, 0.7);
  assert.equal(s.buildings.storage, 1);
  assert.deepEqual(s.sites, []);
  assert.deepEqual(log.map((e) => e.p), [{ id: 'storage', level: 1 }]);
});

test('没有施工时推进时间：什么也不发生', () => {
  const s = fresh();
  const log = record('build:done');
  B().update(s, 5);
  assert.equal(log.length, 0);
});

test('progress：施工进度 0–1；没在施工的地方是 null', () => {
  const s = rich();
  assert.equal(B().progress(s, 'house1'), null);
  B().start(s, 'house1');                                   // 2 小时
  B().update(s, 0.5);
  assert.equal(B().progress(s, 'house1'), 0.25);
  assert.equal(B().progress(s, 'storage'), null);
});

test('菜园一盖好就有一茬菜可以收', () => {
  const s = rich();
  B().start(s, 'garden');
  B().update(s, 1);
  assert.equal(s.buildings.garden, 1);
  assert.equal(s.garden.ripe, true);
});

// ---------- 砍树采石 ----------

test('树砍 3 下得 3 木头并变成树桩，再砍没用', () => {
  const s = fresh();
  const map = G.Map.build(s);
  const log = record('node:hit', 'node:done');
  assert.deepEqual(B().hitNode(s, map, 'tree', 0), { n: 1, done: false, amount: 0 });
  assert.deepEqual(B().hitNode(s, map, 'tree', 0), { n: 2, done: false, amount: 0 });
  assert.equal(s.wood, 0);
  assert.deepEqual(B().hitNode(s, map, 'tree', 0), { n: 3, done: true, amount: 3 });
  assert.equal(s.wood, 3);
  assert.equal(map.objects.find((o) => o.act === 'tree' && o.id === 0).depleted, true);
  assert.equal(B().hitNode(s, map, 'tree', 0), null);
  assert.equal(s.wood, 3);
  assert.deepEqual(log.map((e) => e.evt), ['node:hit', 'node:hit', 'node:hit', 'node:done']);
});

test('石头敲 3 下得 3 石头', () => {
  const s = fresh();
  const map = G.Map.build(s);
  for (let i = 0; i < 3; i++) B().hitNode(s, map, 'rock', 2);
  assert.equal(s.stone, 3);
  assert.equal(s.wood, 0);
  assert.equal(map.objects.find((o) => o.act === 'rock' && o.id === 2).depleted, true);
});

test('第二天树和石头都长回来', () => {
  const s = fresh();
  const map = G.Map.build(s);
  for (let i = 0; i < 3; i++) { B().hitNode(s, map, 'tree', 1); B().hitNode(s, map, 'rock', 1); }
  B().dailyReset(s);
  G.Map.refresh(map, s);
  assert.equal(map.objects.find((o) => o.act === 'tree' && o.id === 1).depleted, false);
  assert.equal(map.objects.find((o) => o.act === 'rock' && o.id === 1).depleted, false);
  assert.deepEqual(B().hitNode(s, map, 'tree', 1), { n: 1, done: false, amount: 0 });
});

// ---------- 货郎 ----------

test('买配菜：扣钱，进背包', () => {
  const s = fresh();
  s.coins = 100;
  assert.equal(B().shopBuy(s, 'spice', 3), 3);
  assert.equal(s.coins, 100 - 3 * 8);
  assert.equal(s.inv.spice, 3);
});

test('买木头石头：进资源', () => {
  const s = fresh();
  s.coins = 100;
  assert.equal(B().shopBuy(s, 'wood', 5), 5);
  assert.equal(B().shopBuy(s, 'stone', 2), 2);
  assert.deepEqual([s.wood, s.stone, s.coins], [5, 2, 100 - 20 - 12]);
});

test('钱不够：买得起几份算几份', () => {
  const s = fresh();           // 30 金币，蔬菜 5 一份
  assert.equal(B().shopBuy(s, 'veg', 10), 6);
  assert.equal(s.coins, 0);
  assert.equal(B().shopBuy(s, 'veg', 1), 0);
});

test('木头、石头平价的每天就一车，再要得去外村调：一车比一车贵，最多四车；睡一觉又是平价', () => {
  const s = fresh();
  s.coins = 1e6;
  const now = () => [B().cart(s, 'wood'), B().price(s, 'wood'), B().shopLeft(s, 'wood')];
  assert.deepEqual(now(), [0, 4, 40]);
  assert.equal(B().shopBuy(s, 'wood', 100), 40, '一回最多买完眼前这一车，价钱才说得清');
  assert.deepEqual(now(), [1, 20, 40]);
  assert.equal(B().shopBuy(s, 'wood', 15), 15);
  assert.deepEqual([now(), s.wood, s.coins], [[1, 20, 25], 55, 1e6 - 160 - 300]);
  B().shopBuy(s, 'wood', 99);
  assert.deepEqual(now(), [2, 48, 40]);
  B().shopBuy(s, 'wood', 99);
  assert.deepEqual(now(), [3, 100, 40]);
  B().shopBuy(s, 'wood', 99);
  assert.equal(B().shopLeft(s, 'wood'), 0);
  assert.equal(B().shopBuy(s, 'wood', 1), 0, '四车都拉完了，明天再来');
  assert.deepEqual([B().price(s, 'stone'), B().shopLeft(s, 'stone')], [6, 40], '石头另算');
  assert.deepEqual([B().cart(s, 'veg'), B().shopLeft(s, 'veg')], [0, Infinity], '配菜不限量，也不涨价');
  B().dailyReset(s);
  assert.deepEqual(now(), [0, 4, 40]);
});

test('要买这么多木头一共多少钱：跨着几车也算得清；今天买不到这么多是 Infinity', () => {
  const s = fresh(), bill = (n) => B().shopCost(s, 'wood', n);
  assert.deepEqual([0, 40, 50, 160, 161].map(bill), [0, 160, 360, 40 * (4 + 20 + 48 + 100), Infinity]);
  s.coins = 1e6;
  B().shopBuy(s, 'wood', 30);
  assert.equal(bill(20), 10 * 4 + 10 * 20);
  assert.equal(B().shopCost(s, 'veg', 7), 35);
  s.perks.bargain = 1;                                      // 老主顾：半价，一车也多一倍
  assert.equal(bill(60), 50 * 2 + 10 * 10);
});

test('小馆等级越高，货郎带的材料越多', () => {
  const s = fresh();
  s.buildings.restaurant = 3;
  assert.equal(B().shopLeft(s, 'wood'), 80);
});

test('货郎不卖的东西买不到', () => {
  const s = fresh();
  s.coins = 999;
  assert.equal(B().shopBuy(s, 'tuna', 1), 0);
  assert.equal(s.coins, 999);
});

// ---------- 菜园 ----------

test('菜园成熟后收获对应数量的蔬菜', () => {
  const s = fresh();
  s.buildings.garden = 2;
  s.garden.ripe = true;
  const log = record('garden:harvest');
  assert.equal(B().harvestGarden(s), 8);
  assert.equal(s.inv.veg, 8);
  assert.equal(s.garden.ripe, false);
  assert.equal(s.stats.harvests, 1);
  assert.deepEqual(log.map((e) => e.p.amount), [8]);
  assert.equal(B().harvestGarden(s), 0);                    // 今天收过了
  assert.equal(s.inv.veg, 8);
});

test('没建菜园收不了', () => {
  const s = fresh();
  s.garden.ripe = true;
  assert.equal(B().harvestGarden(s), 0);
});

test('每天早上菜园重新成熟', () => {
  const s = fresh();
  s.buildings.garden = 1;
  s.garden.ripe = false;
  B().dailyReset(s);
  assert.equal(s.garden.ripe, true);
});

test('没建菜园时，早上不会凭空成熟', () => {
  const s = fresh();
  B().dailyReset(s);
  assert.equal(s.garden.ripe, false);
});

// ---------- 用熟了才往上加 ----------
test('渔船、温泉馆要用过一阵才往上加：头一级不拦，再往上各差几趟、几位，说得清楚，够了就能盖', () => {
  const uses = { trawler: (s, n) => { s.crew.trips = n; }, bath: (s, n) => { s.bath.guests = n; } }, says = { trawler: /再出 (\d+) 趟海/, bath: /再招呼 (\d+) 位/ };
  for (const id of Object.keys(uses)) {
    const s = fresh(), def = G.BUILDINGS[id], why = () => B().canUpgrade(s, id).reasons.find((r) => r.code === 'used');
    Object.assign(s, { coins: 9e7, wood: 9e5, stone: 9e5 });
    for (const k of G.BUILDING_IDS) if (k !== id) s.buildings[k] = G.buildingDef(k).max;
    s.side.free = 1;
    assert.equal(def.used.length, def.max + 1);
    assert.equal(why(), undefined, '头一级不拦');
    for (let lv = 1; lv < def.max; lv++) {
      s.buildings[id] = lv;
      assert.ok(def.used[lv + 1] > def.used[lv], `${id} ${lv + 1}`);
      uses[id](s, def.used[lv + 1] - 1);
      assert.equal(+why().text.match(says[id])[1], 1);
      assert.equal(B().start(s, id), false);
      uses[id](s, def.used[lv + 1]);
      assert.equal(why(), undefined);
    }
  }
});
