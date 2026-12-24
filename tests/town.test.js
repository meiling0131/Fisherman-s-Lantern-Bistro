'use strict';
// 邻镇：两张地图、来回的路、人在外头家里照常开着、市集、问口味、学当地菜。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, HOUR = G.SEC_PER_HOUR, AWAY = HOUR / G.Town.SLOW;      // AWAY 外头的一个钟头
const IDS = ['sand', 'snow'];

/** 路都通了的一局，中午十二点，站在驿站跟前。 */
function begin(levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 3, road: 3 }, levels || {});
  s.day = 9;
  s.tale.from = 1;
  s.stats.served = 200;
  s.coins = 5000;
  G.Sim.init(s);
  s.clock = 12;
  G.Actor.place(G.player, 62, 21);
  return s;
}
const run = (sec, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) G.Sim.update(dt); };
/** 雇齐了人：厨师、服务员都在。 */
function staff(s) {
  s.buildings.house1 = 2;
  G.Residents.sync(s);
  s.residents[0].job = 'chef';
  s.residents[1].job = 'waiter';
  G.Map.refresh(G.map, s);
  G.Residents.init(G.map, s);
}
const thing = (act, id) => G.map.objects.find((o) => o.act === act && (id == null || o.id === id));
function reachable(map, x, y) { const a = map.spots.start; return !!G.Path.find(map, a.x, a.y, x, y); }
/** 外头每一片都开了、驼队今天也在的一份存档。 */
function wide(id) { const s = fresh(); s.day = 9; for (const a of Object.keys(G.TOWNS[id].out.areas || {})) s.towns[id].open[a] = 9; return s; }

// ---------- 数据 ----------

test('每个镇子有自己的鱼、料、当地菜，五位镇民把五种味道说全', () => {
  assert.deepEqual(Object.keys(G.TOWNS), IDS);
  const daily = ['veg', 'rice', 'spice', 'wood', 'stone'];
  for (const id of IDS) {
    const t = G.TOWNS[id];
    assert.equal(G.FISH[t.fish].town, id);
    assert.equal(G.ITEMS[t.fish].kind, 'fish');
    assert.ok(Object.keys(t.goods).length >= 2);
    for (const it of Object.keys(t.goods)) { assert.equal(G.ITEMS[it].kind, 'side'); assert.ok(!daily.includes(it)); }
    assert.equal(G.RECIPES[t.dish].town, id);
    assert.ok(G.RECIPES[t.dish].needs[t.fish], '当地菜用当地鱼');
    assert.deepEqual(G.Town.tasters(id).map((f) => f.axis).sort(), Object.keys(G.TASTES).sort());
    for (const k of Object.keys(G.TASTES)) assert.ok(t.taste[k] >= 0 && t.taste[k] <= 3, `${id} ${k}`);
    for (const f of t.folk) assert.ok(f.name && (f.say || !f.axis) && f.more.length >= 2);
  }
  assert.notDeepEqual(G.TOWNS.sand.taste, G.TOWNS.snow.taste);
});

// ---------- 地图 ----------

for (const id of IDS) {
  test(`${id}：从车站走得到每样东西、每位镇民跟前`, () => {
    const map = G.TownMap.build(id, wide(id));
    const { start } = map.spots;
    assert.ok(G.Map.walkable(map, start.x, start.y));
    for (const o of map.objects) {
      if (!o.act) continue;
      const at = G.Map.standTile(map, o, start.x * T + 8, start.y * T + 8);
      assert.ok(at && reachable(map, at.x, at.y), `${o.act} ${o.id || ''} (${o.x},${o.y})`);
    }
    for (const act of ['cart', 'market', 'master']) assert.equal(map.objects.filter((o) => o.act === act).length, 1, act);
    assert.deepEqual(map.objects.filter((o) => o.act === 'folk').map((o) => o.id).sort(), G.TOWNS[id].folk.map((f) => f.id).sort());
    for (const p of map.spots.wander) assert.ok(reachable(map, p.x, p.y), `闲逛的点 (${p.x},${p.y})`);
    assert.ok(map.lights.length >= 4);
  });
  test(`${id}：水里有地方养鱼，站在岸边叉得到`, () => {
    const map = G.TownMap.build(id, fresh()), wet = G.FISH[G.TOWNS[id].fish].zones.flatMap((z) => map.zoneTiles[z]);
    assert.ok(wet.length >= 12);
    const near = wet.filter((i) => {
      const x = i % map.w, y = Math.floor(i / map.w);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) <= 3 && G.Map.walkable(map, x + dx, y + dy) && reachable(map, x + dx, y + dy)) return true;
      return false;
    });
    assert.ok(near.length >= wet.length * 0.8);
  });
}

test('东西不叠在一起，也不压在水面上', () => {
  for (const id of IDS) {
    const map = G.TownMap.build(id, fresh()), seen = new Map();
    for (const o of map.objects) {
      if (o.flat) continue;
      for (let y = o.y; y < o.y + (o.h || 1); y++) for (let x = o.x; x < o.x + (o.w || 1); x++) {
        const k = x + ',' + y;
        assert.ok(!seen.has(k), `${id} (${k}) ${o.kind} 压着 ${seen.get(k)}`);
        assert.ok(!G.Map.isWater(map, x, y), `${id} (${k}) ${o.kind} 在水里`);
        seen.set(k, o.kind);
      }
    }
  }
});

// ---------- 驿站 ----------

test('驿站一直立在大路边上，走到跟前打开它', () => {
  begin({ road: 0 });
  const o = thing('station');
  assert.ok(o);
  const at = G.Map.standTile(G.map, o, 62 * T, 22 * T);
  assert.ok(reachable(G.map, at.x, at.y));
  const log = record('ui:open');
  G.Actor.place(G.player, at.x, at.y);
  assert.equal(G.Sim.near().label, '驿站');
  G.Sim.act();
  assert.equal(log[0].p.panel, 'station');
});

test('路没通去不了：二级通大漠，三级通雪岭', () => {
  const s = begin({ road: 1 });
  s.side.free = 1;                          // 故事没讲到时怎么说，见 side.test.js
  assert.match(G.Town.why(s, 'sand'), /路/);
  assert.equal(G.Town.go('sand'), false);
  assert.equal(G.Town.at, '');
  s.buildings.road = 2;
  assert.equal(G.Town.why(s, 'sand'), '');
  assert.match(G.Town.why(s, 'snow'), /路/);
  s.buildings.road = 3;
  assert.equal(G.Town.why(s, 'snow'), '');
});

test('太晚了不走；店里还有客人、又没雇齐人，不走；他今晚要到，也不走', () => {
  const s = begin();
  s.clock = 22.5;
  assert.ok(G.Town.why(s, 'sand'));
  s.clock = 12;
  s.open = true;
  s.inv.crucian = 5;
  const c = G.Restaurant.spawn('traveler', {});
  assert.ok(c);
  assert.match(G.Town.why(s, 'sand'), /客人/);
  staff(s);
  assert.equal(G.Town.why(s, 'sand'), '');
  G.customers.length = 0;
  s.day = 24;
  s.clock = 17.5;
  assert.match(G.Town.why(s, 'sand'), /今晚/);
});

// ---------- 去 ----------

test('去镇上：换成镇子的地图，站在车边，路上过了半个钟头；没雇人的，牌子还挂着，客人先不进门', () => {
  const s = begin(), log = record('town:ride', 'town:arrive'), village = G.map;
  s.inv.crucian = 9;
  s.open = true;
  assert.equal(G.Town.go('sand'), true);
  assert.equal(G.Town.at, 'sand');
  assert.notEqual(G.map, village);
  assert.equal(G.map.town, 'sand');
  assert.equal(G.Sim.ctx.map, G.map);
  assert.deepEqual(G.Actor.tileOf(G.player), G.map.spots.start);
  assert.ok(Math.abs(s.clock - 12.5) < 0.02, `现在 ${s.clock}`);
  run(HOUR * 0.5);
  assert.equal(s.open, true);
  assert.equal(G.customers.length, 0, '没人照应');
  assert.equal(G.Town.news(s).idle, true);
  G.Town.back();
  G.Actor.place(G.player, 23, 22);
  run(HOUR * 0.4);
  assert.ok(G.customers.length > 0, '回到店门口就有人进门，不用再去挂牌');
  assert.equal(s.towns.sand.been, 1);
  assert.deepEqual(log.map((q) => q.evt), ['town:ride', 'town:arrive', 'town:ride']);
  assert.equal(log[1].p.first, true);
});

test('镇上的水里只有当地的鱼，叉得到，背在身上', () => {
  for (const id of IDS) {
    const s = begin(), sp = G.TOWNS[id].fish;
    G.Town.go(id);
    assert.ok(G.fish.length >= 3);
    assert.ok(G.fish.every((f) => G.FISH[f.sp].town === id));
    const f = G.fish.find((q) => q.sp === sp);
    f.big = false; f.def = Object.assign({}, f.def, { cruise: 0, flee: 0 });
    G.fish.splice(0, G.fish.length, f);
    for (let i = 0; i < 40 && !G.Town.pack[sp]; i++) { G.Sim.tap(f.x, f.y); run(1); }
    assert.ok(G.Town.pack[sp] >= 1, `${id} 叉到 ${G.Town.pack[sp]}`);
    assert.ok(s.stats.caught[sp] >= 1);
  }
});

test('人在镇上，家里照常开着：客人照来、菜照卖、机器照转，钟照走', () => {
  const s = begin({ wheel: 3, line: 1 });
  staff(s);
  Object.assign(s.inv, { crucian: 60, shrimp: 60, veg: 40, rice: 40, spice: 40, carp: 20 });
  s.open = true;
  assert.equal(G.Town.go('sand'), true);
  assert.equal(s.open, true, '有人看店就不关门');
  const map = G.map, me = G.player, from = s.stats.earnedToday, clock = s.clock, water = G.fishCount(s);
  let muted = 0, loud = 0;
  G.bus.on('customer:served', () => { if (G.Town.muted) muted++; else loud++; });
  run(AWAY * 3);
  assert.equal(G.map, map, '跑完一帧，眼前还是镇子');
  assert.equal(G.player, me);
  assert.ok(Math.abs(s.clock - clock - 3) < 0.05);
  assert.ok(s.stats.earnedToday > from + 200, `家里进账 ${s.stats.earnedToday - from}`);
  assert.ok(muted > 3 && loud === 0, '家里的事不在镇上冒字出声');
  assert.ok(G.customers.every((c) => c.actor.x > 10 * T), '客人还在村里的坐标上');
  assert.equal(G.Town.muted, false);
  assert.ok(water >= 0);
});

test('人在镇上，到了饭点家里自己开门：出门时关着，午市、晚市一到就挂牌，捎一句话来', () => {
  const s = begin();
  staff(s);
  Object.assign(s.inv, { crucian: 60, shrimp: 60, veg: 40, rice: 40, spice: 40 });
  s.clock = 9.5;
  const log = record('shift:open');
  assert.equal(G.Town.go('sand'), true);
  assert.equal(s.open, false, '还没到饭点');
  run(AWAY * 1.2);                                           // 十点到，过了十一点
  assert.equal(s.open, true, '午市开门');
  assert.deepEqual(log.map((e) => e.p), [{ key: 'lunch', away: false }]);
  assert.equal(G.Town.news(s).idle, false);
  run(AWAY * 1.5);
  assert.ok(s.stats.earnedToday > 100, `午市进账 ${s.stats.earnedToday}`);
  G.Sim.toggleOpen();                                        // 自己收了牌，这一市就不再开
  assert.equal(s.open, false);
  run(AWAY * 0.5);
  assert.equal(s.open, false);
  s.clock = 16.9;
  run(AWAY * 0.3);
  assert.equal(s.open, true, '晚市照样开');
  assert.deepEqual(log.map((e) => e.p.key), ['lunch', 'dinner']);
});

test('没雇齐人的，家里也到点开门：说一声没人照应；只有服务员没有厨师，客人也不进门，免得白等', () => {
  for (const jobs of [[], ['waiter'], ['chef']]) {
    const s = begin();
    staff(s);
    s.residents.forEach((r) => { if (!jobs.includes(r.job)) r.job = null; });
    s.inv.crucian = 20;
    s.clock = 10.3;
    const log = record('shift:open', 'customer:arrive');
    G.Town.go('sand');
    run(AWAY * 1.2);
    assert.equal(s.open, true);
    assert.deepEqual(log.map((e) => [e.evt, e.p.away]), [['shift:open', true]], jobs.join() || '一个人也没有');
  }
});

test('人不在的时候：没有鱼汛，馋猫不来，也不报走远了', () => {
  const s = begin();
  s.dishes.grilled_fish = 5;
  s.clock = 7;
  G.Town.go('sand');
  const log = record('run:start', 'cat:come', 'cat:steal');
  run(AWAY * 10, 1 / 20);
  assert.deepEqual(log, []);
  assert.equal(s.dishes.grilled_fish, 5);
});

test('正赶上鱼汛就走了：那一汛就算过去，镇上抓鱼不按鱼汛算', () => {
  begin();
  G.Events.startRun('river');
  G.Town.go('sand');
  assert.equal(G.Events.run, null);
  assert.ok(G.fish.every((f) => !f.run));
});

// ---------- 回 ----------

test('回村：还是那张地图，站在驿站跟前，又过半个钟头', () => {
  const s = begin(), village = G.map;
  G.Town.go('snow');
  const log = record('town:ride', 'town:back');
  assert.equal(G.Town.back(), true);
  assert.equal(G.Town.at, '');
  assert.equal(G.map, village);
  assert.equal(G.Sim.ctx.map, village);
  assert.ok(Math.abs(s.clock - 13) < 0.02);
  const o = thing('station');
  assert.ok(Math.abs(G.player.x / T - o.x - 2) < 3 && G.player.y / T > o.y + 2);
  assert.ok(G.fish.some((f) => f.sp === 'crucian') && !G.fish.some((f) => f.def.town), '河里又是村里的鱼');
  assert.deepEqual(log.map((q) => q.evt), ['town:ride', 'town:back']);
  assert.equal(G.Town.back(), false, '已经在村里了');
});

test('走到车跟前，动作键就是回村', () => {
  begin();
  G.Town.go('sand');
  const log = record('ui:open');
  assert.equal(G.Sim.near().target.act, 'cart');
  assert.equal(G.Sim.near().label, '回村');
  G.Sim.act();
  assert.equal(log[0].p.panel, 'cart');
});

test('半夜还在镇上：连夜赶回来，照常日结，第二天在小屋里醒来', () => {
  const s = begin(), village = G.map;
  G.Town.go('sand');
  s.clock = 23.95;
  const log = record('day:end');
  run(4);
  assert.equal(log.length, 1);
  assert.equal(G.Town.at, '');
  assert.equal(G.map, village);
  G.Sim.nextDay();
  assert.equal(s.day, 10);
  assert.equal(G.Home.inside, true);
});

test('他回来那晚，天黑前自己往回赶，误不了船', () => {
  const s = begin();
  s.day = 24;
  s.clock = 12;
  assert.equal(G.Year.nth(s), 24);
  assert.equal(G.Town.go('sand'), true, '白天还能去');
  s.clock = 19.4;
  const log = record('town:back', 'tale:boat');
  run(HOUR * 0.3);
  assert.equal(log[0].evt, 'town:back');
  assert.equal(log[0].p.how, 'due');
  assert.equal(G.Town.at, '');
  run(HOUR * 0.3);
  assert.equal(log[1] && log[1].evt, 'tale:boat');
  assert.ok(G.Tale.night);
});

test('在镇上存了档：读回来人在村里', () => {
  const s = begin();
  G.Town.go('sand');
  s.inv.loach = 2;
  const back = G.deserialize(G.serialize(s));
  G.Sim.init(back);
  assert.equal(G.Town.at, '');
  assert.equal(G.map.town, undefined);
  assert.equal(back.towns.sand.been, 1);
  assert.equal(back.inv.loach, 2);
});

test('没有 towns 的旧存档补齐；没去过不算玩过', () => {
  const s = fresh();
  assert.ok(G.isBlank(s));
  const old = JSON.parse(G.serialize(s));
  delete old.towns;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual(back.towns, G.newState().towns);
  assert.ok(G.isBlank(back));
  back.towns.sand.been = 1;
  assert.ok(!G.isBlank(back));
});

test('在镇上翻建造面板、加急完工：改的是村里的地图，镇上不受影响', () => {
  const s = begin();
  s.wood = s.stone = 999;
  s.coins = 99999;
  const village = G.map;
  G.Town.go('sand');
  const map = G.map, n = map.objects.length;
  assert.ok(G.Building.start(s, 'garden'));
  assert.ok(G.Building.rush(s, 'garden'));
  assert.equal(G.map, map);
  assert.equal(map.objects.length, n);
  assert.equal(village.objects.find((o) => o.id === 'garden' && o.act === 'build').level, 1);
  G.Sim.update(1 / 30);
});

// ---------- 背在身上的 ----------

/** 两道当地菜都会了，家里料足、有厨师有服务员，正开着店；人坐车到了 id 这个镇。 */
function busy(id, more) {
  const s = begin(), t = G.TOWNS[id];
  staff(s);
  s.known[t.dish] = s.known[t.second.dish] = 1;
  Object.assign(s.inv, { crucian: 60, veg: 40, rice: 40, spice: 40 }, ...Object.keys(t.goods).map((it) => ({ [it]: 40 })), more);
  s.open = true;
  assert.equal(G.Town.go(id), true);
  return s;
}

test('在镇上叉的鱼，回村一条不少：人在外头时，家里的厨师拿不到', () => {
  for (const id of IDS) {
    const s = busy(id), sp = G.TOWNS[id].fish, log = record('town:back');
    for (let i = 0; i < 12; i++) { assert.equal(G.addItem(s, sp, 1), 1); run(HOUR / 5); }      // 一边叉，家里一边开着店
    assert.ok(s.stats.servedToday > 0, '家里没停');
    G.Town.back();
    assert.equal(s.inv[sp], 12, `${G.FISH[sp].name}剩下几条`);
    assert.equal(log[0].p.got[sp], 12, '车停下来说的也是这么多');
  }
});

test('外头到手的先背在身上，不算进家里的鱼篓；回村才放进去，新鲜的还算新鲜', () => {
  const s = busy('sand'), home = G.fishCount(s);
  G.Town.buy(s, 'cumin', 5);
  G.addItem(s, 'loach', 3);
  assert.deepEqual(G.Town.pack, { loach: 3, cumin: 5 });
  assert.deepEqual(Object.entries(G.Town.haul()), [['loach', 3], ['cumin', 5]], '先说鱼，再说料');
  assert.equal(G.Town.fishes(), 3);
  assert.equal(s.inv.loach || 0, 0);
  assert.equal(s.inv.cumin, 40, '家里的料还是那么多');
  assert.equal(G.fishCount(s), home);
  assert.deepEqual([G.Town.have(s, 'loach'), G.Town.have(s, 'cumin')], [3, 45], '一共有几件，两处加起来');
  assert.equal(s.daily.fresh.loach || 0, 0);
  G.Town.back();
  assert.deepEqual(G.Town.pack, {});
  assert.deepEqual([s.inv.loach, s.daily.fresh.loach], [3, 3]);
  assert.ok(s.inv.cumin > 40);
});

test('家里的鱼篓满了，镇上照样叉；背满一鱼篓才装不下，回村全放得进去', () => {
  const s = begin(), cap = G.fishCap(s), said = record('toast');
  s.inv.crucian = cap;
  G.Town.go('snow');
  const f = G.fish[0], at = { x: G.player.x + 20, y: G.player.y };
  assert.notEqual(G.Fishing.strike(G.Sim.ctx, at.x, at.y), 'full', '家里满不满，不碍着镇上');
  assert.equal(said.length, 0);
  assert.equal(G.addItem(s, f.sp, cap + 5), cap);
  G.player.cooldown = 0;
  assert.equal(G.Fishing.strike(G.Sim.ctx, at.x, at.y), 'full');
  assert.match(said[0].p.text, /背满/);
  assert.equal(G.addItem(s, f.sp, 3, true), 3, '大个头还是装得下');
  G.Town.back();
  assert.deepEqual([s.inv.crucian, s.inv[f.sp]], [cap, cap + 3]);
});

test('在镇上存的档带着背上的东西，人还在镇上的这一局不受影响', () => {
  const s = busy('sand');
  G.addItem(s, 'loach', 4);
  G.Town.buy(s, 'chili', 2);
  const snap = G.Sim.snapshot();
  assert.deepEqual([snap.inv.loach, snap.inv.chili], [4, 42]);
  assert.deepEqual(G.Town.pack, { loach: 4, chili: 2 }, '存一次档，背上的不会少，也不会变两份');
  assert.equal(s.inv.loach || 0, 0);
  G.Sim.init(G.deserialize(JSON.stringify(snap)));
  assert.equal(G.Town.at, '');
  assert.deepEqual(G.Town.pack, {});
  assert.equal(G.state.inv.loach, 4);
});

test('半夜被送回来、他今晚到赶回来：背着的也都到家', () => {
  let s = busy('sand');
  G.addItem(s, 'loach', 5);
  s.clock = 23.95;
  run(4);
  assert.equal(G.Sim.dayOver, true);
  assert.equal(s.inv.loach, 5);
  G.Sim.nextDay();
  assert.equal(s.inv.loach, 5);
  s = busy('snow');
  s.day = 24;
  G.addItem(s, 'char', 5);
  s.clock = 19.4;
  G.Town.update(0.1, s);
  assert.equal(G.Town.at, '');
  assert.equal(s.inv.char, 5);
});

test('带回来的鱼用到最后一条，说一声下了哪道锅；村里抓得到的不用说', () => {
  const s = begin(), log = record('fish:gone');
  s.known.cumin_loach = 1;
  Object.assign(s.inv, { loach: 3, cumin: 9, crucian: 1 });
  assert.equal(G.Cooking.enqueue(s, 'cumin_loach', 2), 2);
  assert.equal(G.Cooking.enqueue(s, 'grilled_fish', 1), 1);
  assert.equal(log.length, 0, '还剩一条');
  assert.ok(G.Cooking.wok(s, 'cumin_loach', 1, 1));
  assert.deepEqual(log.map((q) => q.p), [{ sp: 'loach', id: 'cumin_loach' }]);
});

// ---------- 买料 ----------

test('市集只在当地买得到；买过一回，货郎就肯捎来，贵一半', () => {
  const s = begin(), T_ = G.Town;
  assert.equal(T_.buy(s, 'cumin', 5), 0, '人不在镇上');
  assert.ok(!G.Building.shopList(s).includes('cumin'));
  G.Town.go('sand');
  const price = T_.price(s, 'cumin');
  assert.equal(T_.buy(s, 'butter', 5), 0, '这儿不卖');
  assert.equal(T_.buy(s, 'cumin', 5), 5);
  assert.equal(G.Town.pack.cumin, 5);
  assert.equal(s.coins, 5000 - 5 * price);
  s.coins = price * 2;
  assert.equal(T_.buy(s, 'cumin', 10), 2, '钱够几份买几份');
  s.coins = 5000;
  assert.ok(G.Building.shopList(s).includes('cumin') && G.Building.shopList(s).includes('chili'));
  assert.ok(!G.Building.shopList(s).includes('butter'));
  assert.equal(G.Building.price(s, 'cumin'), Math.ceil(price * 1.5));
  assert.equal(G.Building.shopBuy(s, 'cumin', 1), 1);
});

// ---------- 问口味 ----------

test('问口味：每位说一样，记进口味本；问过的再聊就是闲话', () => {
  const s = begin(), t = G.TOWNS.sand;
  G.Town.go('sand');
  assert.equal(G.Town.heard(s, 'sand'), 0);
  G.Town.tasters('sand').forEach((f, i) => {
    const r = G.Town.talk(s, f.id);
    assert.deepEqual([r.fresh, r.axis, r.level, r.name], [true, f.axis, t.taste[f.axis], f.name]);
    assert.equal(G.Town.heard(s, 'sand'), i + 1);
  });
  const again = G.Town.talk(s, t.folk[0].id);
  assert.equal(again.fresh, false);
  assert.ok(t.folk[0].more.includes(again.text));
  assert.equal(G.Town.heard(s, 'snow'), 0);
});

test('走到镇民跟前，动作键是搭话；说话时他转过来看着人', () => {
  begin();
  G.Town.go('snow');
  const o = thing('folk'), at = G.Map.standTile(G.map, o, 0, 0), log = record('ui:open');
  G.Actor.place(G.player, at.x, at.y);
  const n = G.Sim.near();
  assert.equal(n.target.act, 'folk');
  G.Sim.act();
  assert.deepEqual([log[0].p.panel, log[0].p.id], ['folk', n.target.id]);
});

// ---------- 学菜 ----------

test('掌勺的收了当地的鱼才教菜；学会了才上菜单', () => {
  const s = begin(), t = G.TOWNS.sand;
  assert.ok(!G.Cooking.unlocked(s, t.dish));
  Object.assign(s.inv, { cumin: 5, loach: 0 });
  G.Town.go('sand');
  assert.equal(G.Town.learn(s), 'lack');
  s.inv.loach = t.give + 1;
  const log = record('recipe:found');
  assert.equal(G.Town.learn(s), 'ok');
  assert.equal(s.inv.loach, 1);
  assert.equal(s.known[t.dish], 1);
  assert.equal(log[0].p.id, t.dish);
  assert.ok(G.Cooking.unlocked(s, t.dish));
  assert.ok(G.Orders.menu(s).includes(t.dish));
  assert.equal(G.Town.learn(s), 'lack', '第二道要攒够星才教，见 flavor.test.js');
  assert.equal(s.inv.loach, 1);
});

test('掌勺的先收背在身上的鱼，不够再算家里的；两处加起来不够就都不动', () => {
  const s = begin(), t = G.TOWNS.sand;
  s.inv.loach = 1;
  G.Town.go('sand');
  G.addItem(s, 'loach', 1);
  assert.equal(G.Town.learn(s), 'lack');
  assert.deepEqual([G.Town.pack.loach, s.inv.loach], [1, 1]);
  G.addItem(s, 'loach', 1);
  assert.equal(G.Town.learn(s), 'ok', `一共 ${t.give} 条`);
  assert.deepEqual([G.Town.pack.loach || 0, s.inv.loach], [0, 0]);
  assert.equal(G.Town.pack.cumin, G.Town.LESSON, '送的料也背着');
});

test('当地的鱼村里抓不到：渔夫不带、货船不要、鱼宴不点', () => {
  const s = begin();
  for (const id of IDS) {
    const sp = G.TOWNS[id].fish;
    assert.equal(G.Fishing.reachable(s, sp), false);
    assert.equal(G.Fishing.catchable(s, sp), false);
    s.inv[sp] = 20;
  }
  for (let d = 9; d < 40; d++) {
    s.day = d; s.daily = G.newDaily(d); s.clock = 8.1;
    G.Boat.update(s);
    for (const q of s.daily.boat.list) if (q.sp) assert.ok(!G.FISH[q.sp].town, `货船要 ${q.sp}`);
  }
  for (const th of Object.values(G.THEMES)) for (const sp of th.fish || []) assert.ok(!G.FISH[sp].town);
});

// ---------- 过节、听动静 ----------

test('过节那几天镇上也打扮：空地上摆一件，占着地方但不挡路，灯也多几盏；平日那块空着', () => {
  const s = begin();
  for (const id of IDS) {
    s.day = 26;
    const plain = G.TownMap.build(id, s);
    s.day = 24;
    const dressed = G.TownMap.build(id, s), f = dressed.decor.fest;
    for (let x = f.x; x < f.x + f.w; x++) for (let y = f.y; y < f.y + f.h; y++) {
      assert.ok(G.Map.walkable(plain, x, y), `${id} 平日 (${x},${y}) 走得过去`);
      assert.ok(!G.Map.walkable(dressed, x, y), `${id} 过节 (${x},${y}) 摆着东西`);
    }
    assert.ok(dressed.lights.length > plain.lights.length);
    for (const o of dressed.objects) if (o.act) { const at = G.Map.standTile(dressed, o, 0, 0); assert.ok(at && reachable(dressed, at.x, at.y), `${id} ${o.act} ${o.id || ''}`); }
    for (const p of dressed.spots.wander) assert.ok(reachable(dressed, p.x, p.y), `${id} 闲逛的点 (${p.x},${p.y})`);
  }
});

test('过节那天过路的人说的是过节的话，每个节、每个镇都有一句', () => {
  for (const id of IDS) for (const f of Object.keys(G.FESTS)) assert.ok(G.TOWNS[id].fest[f], `${id} ${f}`);
  const s = begin();
  s.day = 24;
  assert.equal(G.Fest.today(s), 'moon');
  G.Town.go('sand');
  const log = record('town:hello'), a = G.Town.crowd[0].actor;
  for (let i = 0; i < 20; i++) G.Town.greet(a.x, a.y - 8);
  assert.equal(log.length, 20);
  assert.ok(log.some((q) => q.p.text === G.TOWNS.sand.fest.moon) && log.some((q) => G.TOWNS.sand.hello.includes(q.p.text)));
});

test('hear 只听跟前的动静：人在镇上，家里上菜听不见；在村里、或者镇上自己的事，听得见', () => {
  const s = begin();
  staff(s);
  Object.assign(s.inv, { crucian: 60, shrimp: 60, veg: 40, rice: 40, spice: 40, carp: 20 });
  s.open = true;
  let heard = 0, all = 0, hello = 0;
  G.Town.hear('customer:served', () => heard++);
  G.Town.hear('town:hello', (e) => { if (e.text) hello++; });
  G.bus.on('customer:served', () => all++);
  G.Town.go('sand');
  run(HOUR * 2);
  assert.ok(all > 2 && heard === 0, `镇上：上了 ${all} 份，听见 ${heard}`);
  const a = G.Town.crowd[0].actor;
  G.Town.greet(a.x, a.y - 8);
  assert.equal(hello, 1);
  G.Town.back();
  all = 0;
  run(HOUR * 1);
  assert.ok(all > 0 && heard === all, `村里：上了 ${all} 份，听见 ${heard}`);
});

// ---------- 指路、小玩意儿 ----------

test('家里那一遍里有人问该去哪、跟前有什么：答没有，不报错', () => {
  const s = begin(), asked = [];
  staff(s);
  s.open = true;
  s.inv.crucian = 30;
  const off = ['customer:arrive', 'boat:leave', 'customer:served'].map((evt) => [evt, () => { if (G.Town.muted) asked.push(G.Sim.guide(), G.Sim.near(), G.Sim.next(), G.Sim.restock()); }]);
  for (const [evt, fn] of off) G.bus.on(evt, fn);
  s.clock = 16.8;                                            // 路上正赶上货船 17 点开走
  G.Town.go('snow');
  run(HOUR / 2);
  for (const [evt, fn] of off) G.bus.off(evt, fn);
  assert.ok(asked.length > 4, `问了 ${asked.length} 回`);
  assert.ok(asked.every((q) => q === null));
});

test('在镇上点小馆的按钮：翻开的是同一块牌子；饭点里远远地也能收、能开', () => {
  const s = begin();
  staff(s);
  G.Town.go('sand');
  assert.equal(s.open, true);
  const log = record('ui:open');
  assert.equal(G.Sim.door(), 'panel');
  assert.equal(log[0].p.panel, 'door');
  assert.equal(s.open, true);
  G.Sim.toggleOpen();
  assert.equal(s.open, false);
  G.Sim.toggleOpen();
  assert.equal(s.open, true);
});

test('冲着一条鱼去就是叉鱼：鱼游到赛道的旗子后头，也不会错点成赛骆驼', () => {
  const s = begin();
  G.Town.go('sand');
  const track = thing('race'), f = G.fish[0], water = (x, y) => G.Map.isWater(G.map, Math.floor(x / T), Math.floor(y / T));
  G.fish.splice(1);
  let spot = null;
  for (let y = track.y * T - track.tall + 1; y < track.y * T && !spot; y += 2) for (let x = track.x * T + 2; x < (track.x + track.w) * T && !spot; x += 2) if (water(x, y)) spot = { x, y };
  assert.ok(spot, '旗子后头有水面');
  for (const [say, go] of [['大按钮带路', () => G.Sim.navigate({ fish: f })], ['手指点鱼', () => G.Sim.tap(spot.x + 3, spot.y)]]) {
    G.Actor.place(G.player, 3, 11);
    G.player.intent = null;
    f.x = spot.x; f.y = spot.y;
    const log = record('ui:open');
    go();
    assert.equal(G.player.intent && G.player.intent.fish, f, say);
    run(8);
    assert.equal(log.length, 0, say + '，却开了面板');
  }
  // 旗子后头没有鱼，点旗子还是赛骆驼
  G.fish.length = 0;
  const log = record('ui:open');
  G.Sim.tap(spot.x, spot.y);
  run(12);
  assert.equal(log[0] && log[0].p.panel, 'play');
});

test('大按钮一步步带路：问口味 → 有话说的人 → 叉鱼 → 学菜 → 买料 → 外头；天晚了催着回', () => {
  const s = begin(), t = G.TOWNS.sand;
  G.Town.go('sand');
  assert.match(G.Sim.guide().label, /口味 0\/5/);
  assert.equal(G.Sim.guide().obj.act, 'folk');
  for (const f of G.Town.tasters('sand')) G.Town.talk(s, f.id);
  assert.match(G.Sim.guide().label, /老沙/, '谁有话要说，先带到他跟前');
  G.Outing.tell(s, G.Outing.wants(s, 'sha'));
  assert.match(G.Sim.guide().label, /银鳅 0\/3/);
  assert.ok(G.Sim.guide().fish);
  s.inv.loach = 3;
  assert.equal(G.Sim.guide().obj.act, 'master');
  G.Town.learn(s);
  assert.equal(G.Sim.guide().obj.act, 'market');
  G.Town.use(G.Sim.guide().obj);
  assert.equal(G.Sim.guide().obj.act, 'slope', '市集逛过了，不买也往下带：外头还有得玩');
  G.Town.back(); G.Town.go('sand');
  assert.equal(G.Sim.guide().obj.act, 'market', '一回也没买过，下一趟再领去看看');
  G.Town.buy(s, 'cumin', 1);
  assert.equal(G.Sim.guide().obj.act, 'slope');
  s.towns.sand.heard = {};
  s.clock = 22.2;
  assert.equal(G.Sim.guide().obj.act, 'cart');
  assert.match(G.Sim.guide().label, /晚/);
});

test('云顶镇：冰上滑得快；在温泉里泡一会儿，今天走路都快两成', () => {
  const s = begin(), p = G.player;
  G.Town.go('snow');
  const map = G.map, ice = [];
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.slick[y * map.w + x] && map.slick[y * map.w + x + 1] && map.slick[y * map.w + x + 2] && map.slick[y * map.w + x + 3]) ice.push({ x, y });
  assert.ok(ice.length > 10);
  const dash = (x, y) => { G.Actor.place(p, x, y); const from = p.x; G.Sim.steer(1, 0); run(0.3); G.Sim.steer(0, 0); return p.x - from; };
  const slow = dash(8, 8), fast = dash(ice[0].x, ice[0].y);
  assert.ok(fast > slow * 1.3, `冰上 ${fast} 路上 ${slow}`);
  const pool = map.hot.lastIndexOf(1), log = record('town:soak');
  G.Actor.place(p, pool % map.w, Math.floor(pool / map.w));
  run(5);
  assert.equal(log.length, 1);
  assert.equal(s.daily.soak, 1);
  const quick = dash(8, 8);
  assert.ok(quick > slow * 1.15);
  G.Town.back();
  G.Sim.update(1 / 30);
  assert.ok(p.boost > 1.15, '回村也快');
});

test('月牙镇：摸摸骆驼，头一回驮来一包料，一天一回', () => {
  const s = begin();
  G.Town.go('sand');
  const o = thing('camel'), at = G.Map.standTile(G.map, o, 0, 0), log = record('town:pet');
  G.Actor.place(G.player, at.x, at.y);
  assert.equal(G.Sim.near().target.act, 'camel');
  G.Sim.act();
  assert.equal(log[0].p.n, 2);
  assert.equal(G.Town.pack.cumin, 2);
  G.Sim.visit(o);
  run(0.5);
  assert.equal(log[1].p.n, 0);
  assert.equal(G.Town.pack.cumin, 2);
});

test('镇上点得到人和东西；点到水面照样叉鱼；店里的客人、猫在镇上点不到', () => {
  const s = begin();
  staff(s);
  s.open = true;
  s.inv.crucian = 30;
  G.Town.go('sand');
  run(HOUR);
  const o = thing('market'), log = record('ui:open');
  G.Sim.tap((o.x + o.w / 2) * T, (o.y + 0.5) * T);
  for (let i = 0; i < 400 && !log.length; i++) G.Sim.update(1 / 30);
  assert.equal(log[0].p.panel, 'market');
  // 家里的客人站在哪个坐标，镇上点那儿都不该端菜
  for (const c of G.customers) assert.notEqual(G.Sim.tap(c.actor.x, c.actor.y), 'serve');
  assert.equal(G.Sim.serveAll(), 0);
  assert.equal(G.Sim.next(), null);
  assert.equal(G.Sim.restock(), null);
});

test('在二楼时坐上了车：人到了镇上就站在地上，回来也在一楼', () => {
  const s = begin({ inn: 2 });
  G.Inn.up(G.player);
  assert.equal(G.player.floor, 2);
  assert.ok(G.Town.go('sand'));
  assert.equal(G.player.floor, 1);
  run(1);
  assert.ok(G.Town.back(''));
  assert.equal(G.player.floor, 1);
  assert.equal(s.day, 9);
});
