'use strict';
// 同时盖好几处：工地、工匠、加急；老存档里那一处搬进来。仓库能盖三座。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const B = G.Building;
const codes = (r) => r.reasons.map((x) => x.code);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} 不是 ${b}`);
/** 什么都不缺的一份状态；crew 是几位在岗的工匠。 */
function rich(levels, crew) {
  const s = fresh();
  Object.assign(s, { coins: 999999, wood: 9999, stone: 9999 });
  s.stats.served = 9999;
  s.gate.free = 1;
  Object.assign(s.buildings, { restaurant: 4 }, levels);
  for (let i = 0; i < (crew || 0); i++) s.residents.push({ id: 90 + i, name: '工' + i, look: i, house: 'house1', job: 'builder' });
  return s;
}

// ---------- 几处一起盖 ----------

test('没有工匠：一次只能盖一处', () => {
  const s = rich();
  assert.equal(B.crews(s), 1);
  assert.deepEqual(B.sites(s), []);
  assert.equal(B.start(s, 'workshop'), true);
  assert.deepEqual(B.sites(s), [{ id: 'workshop', toLevel: 1, hoursLeft: 1, hoursTotal: 1 }]);
  assert.deepEqual(codes(B.canUpgrade(s, 'storage')), ['busy']);
  assert.equal(B.start(s, 'storage'), false);
  assert.equal(B.sites(s).length, 1);
});

test('有几位工匠在岗，就能多盖几处', () => {
  const s = rich({}, 2);
  assert.equal(B.crews(s), 3);
  for (const id of ['workshop', 'storage', 'garden']) assert.equal(B.start(s, id), true, id);
  assert.deepEqual(B.sites(s).map((c) => c.id), ['workshop', 'storage', 'garden']);
  assert.deepEqual(codes(B.canUpgrade(s, 'pier')), ['busy']);
});

test('同一座楼不能同时开两处', () => {
  const s = rich({}, 2);
  B.start(s, 'workshop');
  const coins = s.coins, r = B.canUpgrade(s, 'workshop');
  assert.equal(r.ok, false);
  assert.deepEqual(codes(r), ['going']);
  assert.equal(B.start(s, 'workshop'), false);
  assert.equal(s.coins, coins);
});

test('几间民居可以一起盖，正盖着的也占间数', () => {
  const s = rich({ restaurant: 2 }, 2);
  assert.equal(B.start(s, 'house1'), true);
  assert.equal(B.start(s, 'house2'), true);
  assert.deepEqual(codes(B.canUpgrade(s, 'house3')), ['houses'], '小馆 2 级只能有 2 间');
  s.buildings.restaurant = 3;
  assert.equal(B.start(s, 'house3'), true);
});

test('时间一起走；一下子完工几处，就返回几处', () => {
  const s = rich({}, 1), log = record('build:done');
  B.start(s, 'workshop');                                     // 1 小时
  B.start(s, 'house1');                                       // 2 小时
  assert.deepEqual(B.update(s, 0.5), []);
  near(B.site(s, 'workshop').hoursLeft, 0.5);
  near(B.site(s, 'house1').hoursLeft, 1.5);
  near(B.progress(s, 'workshop'), 0.5);
  near(B.progress(s, 'house1'), 0.25);
  assert.equal(B.progress(s, 'garden'), null);
  assert.deepEqual(B.update(s, 0.5), [{ id: 'workshop', level: 1 }]);
  assert.equal(s.buildings.workshop, 1);
  assert.equal(B.site(s, 'workshop'), null);
  B.start(s, 'garden');                                       // 1 小时
  assert.deepEqual(B.update(s, 1), [{ id: 'house1', level: 1 }, { id: 'garden', level: 1 }]);
  assert.deepEqual(B.sites(s), []);
  assert.deepEqual(log.map((e) => e.p.id), ['workshop', 'house1', 'garden']);
  assert.deepEqual(B.update(s, 1), []);
});

test('加急按哪一处算钱，只催那一处', () => {
  const s = rich({ restaurant: 5 }, 1);
  B.start(s, 'workshop');
  B.start(s, 'inn');
  const small = B.rushCost(s, 'workshop'), big = B.rushCost(s, 'inn');
  assert.ok(small > 0 && big > small, `${small} ${big}`);
  assert.equal(B.rushCost(s, 'garden'), 0, '没在施工');
  assert.equal(B.rush(s, 'garden'), false);
  s.coins = small - 1;
  assert.equal(B.rush(s, 'workshop'), false, '钱不够');
  assert.equal(s.coins, small - 1);
  s.coins = small + 7;
  assert.equal(B.rush(s, 'workshop'), true);
  assert.equal(s.coins, 7);
  assert.equal(s.buildings.workshop, 1);
  assert.equal(s.buildings.inn, 0);
  assert.equal(B.rushCost(s, 'inn'), big, '客栈的工期没动');
});

test('工匠半路歇着去了：开了工的接着盖，只是不能再添新的', () => {
  const s = rich({}, 1);
  B.start(s, 'workshop');
  B.start(s, 'house1');
  s.residents[0].job = null;
  assert.equal(B.crews(s), 1);
  assert.deepEqual(B.update(s, 1), [{ id: 'workshop', level: 1 }]);
  assert.deepEqual(codes(B.canUpgrade(s, 'garden')), ['busy']);
  assert.deepEqual(B.update(s, 1), [{ id: 'house1', level: 1 }]);
  assert.equal(B.canUpgrade(s, 'garden').ok, true);
});

test('地图上几处工地都搭着脚手架', () => {
  const s = rich({}, 1);
  G.Sim.init(s);
  B.start(s, 'workshop');
  B.start(s, 'house1');
  const on = () => G.map.objects.filter((o) => o.kind === 'plot' && o.building).map((o) => o.id).sort();
  assert.deepEqual(on(), ['house1', 'workshop']);
  B.update(s, 1);
  assert.deepEqual(on(), ['house1']);
});

test('睡一觉：几处都往前赶，夜里完工的都写在日结上', () => {
  const s = rich({}, 2);
  G.Sim.init(s);
  G.Home.leave();
  for (const id of ['workshop', 'house1', 'garden']) B.start(s, id);
  B.site(s, 'garden').hoursLeft = 99;
  s.clock = 22;
  const log = record('day:end');
  G.Sim.sleep();
  assert.equal(log[0].p.built, '渔具台、民居一');
  near(B.site(s, 'garden').hoursLeft, 91);
});

// ---------- 老存档 ----------

/** 2.0 以前的样子：只有一处 construction，没有 sites。 */
function old(construction, more) {
  const s = JSON.parse(G.serialize(Object.assign(G.newState(), more)));
  delete s.sites;
  s.construction = construction;
  return JSON.stringify(s);
}

test('老存档里正盖着的那一处搬进来，工期不丢', () => {
  const s = G.deserialize(old({ id: 'house2', toLevel: 1, hoursLeft: 1.25, hoursTotal: 2 }, { day: 4 }));
  assert.deepEqual(B.sites(s), [{ id: 'house2', toLevel: 1, hoursLeft: 1.25, hoursTotal: 2 }]);
  assert.equal('construction' in s, false);
  assert.deepEqual(B.update(s, 2), [{ id: 'house2', level: 1 }]);
});

test('老存档没在施工，或者那一处是坏的：没有工地，不出错', () => {
  for (const bad of [null, {}, 'x', { id: '没有这座楼', toLevel: 1, hoursLeft: 1, hoursTotal: 1 }, { id: 'house1', toLevel: 1, hoursLeft: '久', hoursTotal: 1 }]) {
    const s = G.deserialize(old(bad, { day: 3 }));
    assert.deepEqual(s.sites, []);
    assert.equal('construction' in s, false);
    assert.deepEqual(B.update(s, 1), []);
  }
});

test('没玩过的老存档，读进来还算空白档；有工地就不算', () => {
  assert.equal(G.isBlank(G.deserialize(old(null))), true);
  assert.equal(G.isBlank(G.deserialize(old({ id: 'workshop', toLevel: 1, hoursLeft: 1, hoursTotal: 1 }))), false);
});

test('几处工地存下来，读回来一样', () => {
  const s = rich({}, 2);
  for (const id of ['workshop', 'house1', 'garden']) B.start(s, id);
  B.update(s, 0.3);
  assert.deepEqual(G.deserialize(G.serialize(s)).sites, s.sites);
});

// ---------- 三座仓库 ----------

test('三座仓库：同一份定义，装的加在一起', () => {
  assert.deepEqual(G.STORE_IDS, ['storage', 'storage2', 'storage3']);
  assert.deepEqual(G.STORE_IDS.map(G.buildingName), ['仓库', '二号仓库', '三号仓库']);
  for (const id of G.STORE_IDS) {
    assert.ok(G.BUILDING_IDS.includes(id));
    assert.equal(G.newState().buildings[id], 0);
    assert.equal(G.buildingDef(id).max, 6);
    assert.equal(G.buildingDef(id).levels, G.buildingDef('storage').levels, '造价一样');
  }
  const s = fresh();
  const cap = (a, b, c) => { Object.assign(s.buildings, { storage: a, storage2: b, storage3: c }); return G.fishCap(s); };
  assert.equal(cap(0, 0, 0), 30);
  assert.equal(cap(4, 0, 0), 400);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((n) => cap(2, n, 0) - 90), [30, 60, 120, 320, 600, 900]);
  assert.equal(cap(4, 4, 4), 1040);
  assert.equal(cap(5, 5, 5), 1960);
  assert.equal(cap(6, 6, 6), 3000);
  s.perks.basket = 1;
  assert.equal(cap(6, 6, 6), 3010);
});

test('二号要一号 2 级、小馆 3 级；三号要二号 2 级、小馆 4 级', () => {
  const s = rich({ restaurant: 2, storage: 1 });
  assert.deepEqual(codes(B.canUpgrade(s, 'storage2')).sort(), ['need', 'restaurant']);
  s.buildings.restaurant = 3; s.buildings.storage = 2;
  assert.equal(B.canUpgrade(s, 'storage2').ok, true);
  assert.deepEqual(codes(B.canUpgrade(s, 'storage3')).sort(), ['need', 'restaurant']);
  s.buildings.restaurant = 4; s.buildings.storage2 = 2;
  assert.equal(B.canUpgrade(s, 'storage3').ok, true);
});

test('几座仓库可以一起升', () => {
  const s = rich({ storage: 2, storage2: 1 }, 1);
  assert.equal(B.start(s, 'storage'), true);
  assert.equal(B.start(s, 'storage2'), true);
});

// ---------- 地块 ----------

const crypto = require('node:crypto');
const sha = (list) => crypto.createHash('sha1').update(list.map((t) => t.x + ',' + t.y + ',' + t.variant).join(' ')).digest('hex').slice(0, 12);
const NEW = ['yard', 'storage2', 'storage3'];
/** 都盖起来的村子。 */
function village(levels) {
  const s = fresh();
  Object.assign(s.buildings, { restaurant: 6, house5: 1, house6: 1, storage: 5, storage2: 5, storage3: 5, yard: 3, pier: 3, garden: 3, bazaar: 5, road: 3, dock: 1, inn: 1 }, levels);
  return { s, map: G.Map.build(s) };
}

test('多出三块地，树和石头的编号一个都没错位（存档里按编号记着谁被砍过）', () => {
  for (const { map } of [village(), { map: G.Map.build(fresh()) }]) {
    assert.deepEqual([map.trees.length, sha(map.trees)], [62, '21665c6e6b6d']);
    assert.deepEqual([map.rocks.length, sha(map.rocks)], [34, '6bd86c4c814a']);
  }
});

test('新地块都在草地上，不压路、不压树石和别的东西', () => {
  const { map } = village();
  for (const id of NEW) {
    const p = map.plots[id];
    assert.ok(p, id);
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      assert.equal(map.terrain[y * map.w + x], G.T.GRASS, `${id} (${x},${y})`);
      const on = map.objects.filter((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h).map((o) => o.kind + ':' + o.id);
      assert.deepEqual(on, ['plot:' + id], `(${x},${y})`);
      assert.ok(!map.decor.fest || !(y === map.decor.fest.y && x >= map.decor.fest.x && x < map.decor.fest.x + map.decor.fest.w));
      for (const list of Object.values(map.wild)) assert.ok(!list.some((q) => q.x === x && q.y === y), '时令料不长在屋里');
      for (const q of map.spots.wander) assert.ok(!(q.x === x && q.y === y), '闲逛的点');
    }
    const t = p.stands[0];
    assert.ok(G.Map.walkable(map, t.x, t.y), `${id} 门口`);
    assert.ok(G.Path.find(map, map.spots.start.x, map.spots.start.y, t.x, t.y, { avoidWater: true }), `${id} 走不到`);
  }
});

test('盖得了的时候才立牌子；没立牌子时那块地照样走人', () => {
  const s = fresh(), map = G.Map.build(s);
  const up = () => { G.Map.refresh(map, s); return map.objects.filter((o) => o.kind === 'plot' && NEW.includes(o.id)).map((o) => o.id); };
  assert.deepEqual(up(), []);
  const at = map.plots.yard;
  assert.ok(G.Map.walkable(map, at.x + 1, at.y + 1));
  s.buildings.restaurant = 2;
  assert.deepEqual(up(), ['yard']);
  Object.assign(s.buildings, { restaurant: 3, storage: 2 });
  assert.deepEqual(up().sort(), ['storage2', 'yard']);
  Object.assign(s.buildings, { restaurant: 4, storage2: 2 });
  assert.deepEqual(up().sort(), ['storage2', 'storage3', 'yard']);
});

test('都盖满了，村里照样走得通：菜园、船坞、大集、各家门口', () => {
  const { map } = village();
  const from = map.spots.start, to = (x, y) => assert.ok(G.Path.find(map, from.x, from.y, x, y, { avoidWater: true }), `(${x},${y})`);
  for (const id of [...G.HOUSE_IDS, 'storage', 'dock']) to(map.plots[id].stands[0].x, map.plots[id].stands[0].y);
  for (const o of map.objects.filter((q) => ['mart', 'stall', 'cottage', 'station'].includes(q.kind))) { const t = G.Map.standTile(map, o, 0, 0); to(t.x, t.y); }
});

// ---------- 工棚、工匠 ----------

test('工棚：小馆 2、4、5 级各能升一级', () => {
  const s = rich({ restaurant: 1 });
  const need = (rest, lv) => { s.buildings.restaurant = rest; s.buildings.yard = lv - 1; return codes(B.canUpgrade(s, 'yard')); };
  assert.deepEqual([need(1, 1), need(2, 1)], [['restaurant'], []]);
  assert.deepEqual([need(3, 2), need(4, 2)], [['restaurant'], []]);
  assert.deepEqual([need(4, 3), need(5, 3)], [['restaurant'], []]);
  assert.equal(G.BUILDINGS.yard.max, 3);
});

test('有了工棚才请得到工匠：1 级一位，2 级起两位', () => {
  const s = rich({ house1: 3, house2: 3 });
  G.Residents.sync(s);
  const [a, b, c] = s.residents;
  assert.equal(G.Residents.assign(s, a.id, 'builder'), false, '还没有工棚');
  s.buildings.yard = 1;
  assert.equal(G.Residents.assign(s, a.id, 'builder'), true);
  assert.equal(G.Residents.assign(s, b.id, 'builder'), false, '1 级只请得起一位');
  s.buildings.yard = 2;
  assert.equal(G.Residents.assign(s, b.id, 'builder'), true);
  assert.equal(B.crews(s), 3);
  s.buildings.yard = 3;
  assert.equal(G.Residents.assign(s, c.id, 'builder'), false);
});

test('工棚 3 级，工期短三成；工匠手艺越好，盖得越快', () => {
  const s = rich({ yard: 2 });
  assert.equal(B.nextCost(s, 'house1').hours, 2);
  s.buildings.yard = 3;
  near(B.nextCost(s, 'house1').hours, 1.4);
  B.start(s, 'house1');
  near(B.site(s, 'house1').hoursTotal, 1.4);
  s.residents.push({ id: 90, name: '工', look: 1, house: 'house1', job: 'builder', lv: 3 });
  near(B.nextCost(s, 'house2').hours, 1.26);
  assert.equal(B.nextCost(s, 'house2').coins, G.BUILDINGS.house.levels[1].coins, '只省工夫，不省料');
});

test('盖满了的提示：说清怎么能再多盖一处', () => {
  const tip = (levels, crew) => { const s = rich(levels, crew); for (let i = 0; i <= (crew || 0); i++) B.start(s, ['workshop', 'garden', 'house1'][i]); return B.canUpgrade(s, 'house2').reasons.find((r) => r.code === 'busy').text; };
  assert.match(tip({ restaurant: 1 }), /工匠都忙着.*小馆.*2 级.*工棚/);
  assert.match(tip({ restaurant: 2 }), /工匠都忙着.*盖座工棚/);
  assert.match(tip({ yard: 1 }), /工匠都忙着.*再雇一位工匠/);
  assert.match(tip({ yard: 1 }, 1), /工匠都忙着.*工棚升到 2 级/);
  assert.match(tip({ yard: 2 }, 2), /工匠都忙着.*三处/);
});

/** 住满人、有工棚的村子，从早上 9 点开始。 */
function works(crew, more) {
  const s = rich(Object.assign({ yard: 2, house1: 3, house2: 1 }, more));
  G.Sim.init(s);
  G.Home.leave();
  G.Residents.sync(s);
  s.day = 3; s.clock = 9;
  for (let i = 0; i < crew; i++) assert.ok(G.Residents.assign(s, s.residents[i].id, 'builder'));
  return s;
}
const go = (sec) => { for (let t = 0; t < sec; t += 0.05) G.Sim.update(0.05); };
const npc = (r) => G.npcs.find((n) => n.res === r);

test('工匠走到工地跟前敲敲打打，今天敲了多少下记在账上', () => {
  const s = works(1), log = record('site:hit');
  B.start(s, 'workshop');
  B.site(s, 'workshop').hoursLeft = 50;
  go(25);
  const n = npc(s.residents[0]), at = G.Actor.tileOf(n.actor), p = G.map.plots.workshop;
  assert.ok(at.x >= p.x - 1 && at.x <= p.x + p.w && at.y >= p.y - 1 && at.y <= p.y + p.h, `站在 (${at.x},${at.y})`);
  assert.ok(log.length > 3);
  assert.equal(log[0].p.id, 'workshop');
  assert.equal(G.Residents.work(s, s.residents[0]).hit, log.length);
  assert.match(G.Residents.status(s, s.residents[0]), /渔具台/);
});

test('两位工匠分头去两处；一处盖好了，就去另一处帮忙', () => {
  const s = works(2);
  B.start(s, 'house2'); B.start(s, 'storage');
  for (const c of s.sites) c.hoursLeft = 50;
  go(20);
  const spots = () => s.residents.slice(0, 2).map((r) => npc(r).works).sort();
  assert.deepEqual(spots(), ['house2', 'storage']);
  B.site(s, 'storage').hoursLeft = 0.01;
  go(3);
  assert.deepEqual(spots(), ['house2', 'house2']);
});

test('没有地块的工程（小馆、灶台、运输线、鱼笼、路、大集）也都站得过去', () => {
  for (const id of ['restaurant', 'stove', 'line', 'traps', 'road', 'bazaar', 'pier', 'garden', 'inn']) {
    const s = works(1, { restaurant: 5, road: 1, pier: 1, bazaar: 1, stove: 1, garden: 1, inn: 1 });
    s.sites = [{ id, toLevel: 2, hoursLeft: 99, hoursTotal: 99 }];
    G.Map.refresh(G.map, s);
    const log = record('site:hit');
    go(45);
    assert.ok(log.length > 2, id + ' 没人敲');
  }
});

test('工匠没工地的日子不要工钱；有工地那天才领', () => {
  const s = works(1);
  go(5);
  assert.equal(G.Residents.wageBill(s), 0);
  assert.deepEqual(G.Residents.payWages(s), { paid: 0, quit: [] });
  B.start(s, 'workshop');
  go(1);
  assert.equal(G.Residents.wageBill(s), G.JOBS.builder.wage);
  B.update(s, 9);                                            // 盖好了，今天的工钱照算
  assert.equal(G.Residents.wageBill(s), G.JOBS.builder.wage);
  s.coins = 5000;
  assert.equal(G.Residents.payWages(s).paid, G.JOBS.builder.wage);
  assert.equal(G.Residents.wageBill(s), 0, '第二天没工地，又不要钱了');
});
