'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, schooled } = require('./helpers');

const R = () => G.Residents;

function start(levels, seed) {
  const s = fresh(seed);
  s.gate.free = 1;                                   // 第几天请得到谁，见 gates.test.js
  schooled(s);                                       // 厨师会什么，见 teach.test.js
  Object.assign(s.buildings, levels || {});
  G.Sim.init(s);
  return s;
}
function run(seconds, cond) {
  const dt = 0.05;
  let t = 0;
  while (t < seconds) {
    G.Sim.update(dt);
    t += dt;
    if (cond && cond()) break;
  }
  return t;
}
/** 一直跑到钟点 h。 */
function runUntil(h) { run(700, () => G.state.clock >= h || G.Sim.dayOver); }
const npcOf = (r) => G.npcs.find((n) => n.res === r);
const tileOf = (n) => G.Actor.tileOf(n.actor);
const fishTotal = (s) => G.fishCount(s);
/** 这段时间里不来旅客，单看居民自己干活。 */
function noTravelers(fn) {
  const { soonUntil } = G.CUSTOMER, rate = G.Restaurant.arrivalRate;
  G.CUSTOMER.soonUntil = 0;
  G.Restaurant.arrivalRate = () => 0;
  try { return fn(); } finally { G.CUSTOMER.soonUntil = soonUntil; G.Restaurant.arrivalRate = rate; }
}
/** 居民每个饭点必来，而且没有旅客跟他们抢座位。 */
function hungryVillage(fn) {
  const old = G.CUSTOMER.residentMeal;
  G.CUSTOMER.residentMeal = 1;
  try { return noTravelers(fn); } finally { G.CUSTOMER.residentMeal = old; }
}

// ---------- 搬来 ----------

test('民居每升一级，多一位居民', () => {
  const s = fresh();
  assert.equal(R().capacity(s), 0);
  assert.deepEqual(R().sync(s), []);
  s.buildings.house1 = 1;
  const log = record('resident:new');
  const added = R().sync(s);
  assert.equal(added.length, 1);
  assert.equal(s.residents.length, 1);
  const r = s.residents[0];
  assert.ok(G.NAMES.includes(r.name));
  assert.equal(r.house, 'house1');
  assert.equal(r.job, null);
  assert.equal(typeof r.look, 'number');
  assert.equal(log.length, 1);
  s.buildings.house1 = 3;
  s.buildings.house2 = 1;
  R().sync(s);
  assert.equal(s.residents.length, 4);
  assert.equal(s.residents.filter((x) => x.house === 'house1').length, 3);
  assert.equal(new Set(s.residents.map((x) => x.name)).size, 4, '名字不重复');
  assert.equal(new Set(s.residents.map((x) => x.id)).size, 4);
  assert.deepEqual(R().sync(s), [], '人数够了就不再加');
});

test('民居盖好的那一刻，居民就搬来了，站在自家门口', () => {
  const s = start();
  Object.assign(s, { coins: 9999, wood: 999, stone: 999 });
  G.Building.start(s, 'house1');
  s.sites[0].hoursLeft = 0.001;
  run(0.2);
  assert.equal(s.residents.length, 1);
  const n = npcOf(s.residents[0]);
  assert.ok(n, '有了看得见的小人');
  assert.deepEqual(tileOf(n), G.map.plots.house1.stands[0]);
});

test('读档后，居民都有自己的小人', () => {
  const s = fresh();
  s.buildings.house1 = 2;
  R().sync(s);
  G.Sim.init(s);
  assert.equal(G.npcs.length, 2);
});

// ---------- 岗位 ----------

test('指派和取消岗位', () => {
  const s = fresh();
  s.day = 4;
  s.buildings.house1 = 1;
  const [r] = R().sync(s);
  assert.equal(R().assign(s, r.id, 'waiter'), true);
  assert.equal(r.job, 'waiter');
  assert.equal(R().count(s, 'waiter'), 1);
  assert.equal(R().assign(s, r.id, null), true);
  assert.equal(r.job, null);
  assert.equal(R().assign(s, r.id, 'pilot'), false, '没有这个岗位');
  assert.equal(R().assign(s, 999, 'waiter'), false, '没有这个人');
});

test('厨师只要一位', () => {
  const s = fresh();
  s.day = 10;
  s.buildings.house1 = 2;
  const [a, b] = R().sync(s);
  assert.equal(R().assign(s, a.id, 'chef'), true);
  assert.equal(R().assign(s, b.id, 'chef'), false);
  assert.equal(b.job, null);
  assert.equal(R().assign(s, a.id, 'chef'), true, '已经是厨师的人再点一次没关系');
});

// ---------- 工资 ----------

test('日结发工资；钱不够时，没领到的人离岗', () => {
  const s = start({ house1: 2 });
  const [a, b] = s.residents;
  R().assign(s, a.id, 'waiter');      // 90
  R().assign(s, b.id, 'chef');        // 120
  run(0.2);
  s.coins = 110;
  assert.equal(R().wageBill(s), 210);
  const sum = G.Sim.sleep();
  assert.equal(sum.wages, 90);
  assert.deepEqual(sum.quit, [b.name]);
  assert.equal(s.coins, 20);
  assert.equal(a.job, 'waiter');
  assert.equal(b.job, null);
  assert.equal(sum.coins, 20, '日结上的金币是发完工资以后的');
});

test('工资不算进营业收入，金币也不会变成负数', () => {
  const s = start({ house1: 1 });
  R().assign(s, s.residents[0].id, 'fisher');
  run(0.2);
  s.coins = 5;
  const sum = G.Sim.sleep();
  assert.equal(s.coins, 5);
  assert.equal(sum.wages, 0);
  assert.equal(sum.earned, 0);
});

test('上过班再辞掉，当天的工资照发；第二天不用再发', () => {
  const s = start({ house1: 1 });
  const r = s.residents[0];
  R().assign(s, r.id, 'laborer');     // 75
  run(0.2);
  R().assign(s, r.id, null);
  s.coins = 100;
  assert.equal(G.Sim.sleep().wages, 75);
  G.Sim.nextDay();
  run(0.2);
  assert.equal(G.Sim.sleep().wages, 0);
  assert.equal(s.coins, 25);
});

// ---------- 渔夫 ----------

test('渔夫一天带回 14–26 条鱼，都是手上的渔具对付得了的河鱼', () => {
  const s = start({ house1: 1, storage: 3, workshop: 1 });
  R().assign(s, s.residents[0].id, 'fisher');
  runUntil(20.5);
  const n = fishTotal(s);
  assert.ok(n >= 14 && n <= 26, `带回了 ${n} 条`);
  for (const id of Object.keys(s.inv)) {
    const def = G.FISH[id];
    assert.ok(def.tier <= 1, id + ' 竹叉叉不到');
    assert.ok(def.zones.some((z) => z.startsWith('river')), id + ' 不是河里的');
    assert.notEqual(id, 'trout', '金鳟机灵，学徒抓不住');
  }
  assert.ok(s.stats.caughtToday >= n);
});

test('金鳟机灵：渔具够了，也得老师傅才抓得住', () => {
  const s = start({ house1: 1, storage: 3, workshop: 3 }), r = s.residents[0], has = (lv, at) => R().fisherPool(s, 'river', at || 9, lv).includes('trout');
  assert.deepEqual([1, 2, 3, 4, 5].map((lv) => has(lv)), [false, false, false, true, true]);
  assert.equal(has(5, 15), false, '下午两点以后没有');
  s.buildings.workshop = 2;
  assert.equal(has(5), false, '渔具对付不了');
  s.buildings.workshop = 4; r.lv = 4;
  R().assign(s, r.id, 'fisher');
  runUntil(14);
  assert.ok((s.inv.trout || 0) + ((r.load || {}).trout || 0) >= 2, '一上午带得回几条');
});

test('渔夫只在 8–20 点干活', () => {
  const s = start({ house1: 1, storage: 3 });
  R().assign(s, s.residents[0].id, 'fisher');
  runUntil(7.9);
  assert.equal(fishTotal(s), 0, '还没上工');
  runUntil(11);
  assert.ok(fishTotal(s) >= 2, '上午有收获');
  s.clock = 20.2;
  run(16);                                               // 手上的先送回来
  const n = fishTotal(s);
  run(60);
  assert.equal(fishTotal(s), n, '收工以后不再有鱼进篓');
});

test('没有渔具台时，渔夫只抓得到徒手能抓的', () => {
  const s = start({ house1: 1, storage: 3 });
  R().assign(s, s.residents[0].id, 'fisher');
  runUntil(14);
  assert.ok(fishTotal(s) > 0);
  for (const id of Object.keys(s.inv)) assert.ok(G.FISH[id].hand > 0, id);
});

test('鱼篓快满了，渔夫的鱼放不进来', () => {
  const s = start({ house1: 1 });
  s.inv.crucian = G.fishCap(s) - 1;
  R().assign(s, s.residents[0].id, 'fisher');
  runUntil(20.5);
  assert.equal(fishTotal(s), G.fishCap(s) - 1, '最后一成半是留给手抓的');
});

test('码头 2 级以后，渔夫哪边缺去哪边抓', () => noTravelers(() => {
  const s = start({ restaurant: 3, house1: 1, storage: 5, workshop: 2, pier: 2 });
  s.clock = 9;
  const r = s.residents[0];
  R().assign(s, r.id, 'fisher');
  for (const id of R().fisherPool(s, 'river', 9)) s.inv[id] = 12;
  run(60, () => tileOf(npcOf(r)).y > 30);
  assert.ok(tileOf(npcOf(r)).y > 30 && tileOf(npcOf(r)).x >= G.map.pier.x, '河鱼够了，缺海鱼：人站在码头上');
  const log = record('resident:haul');
  run(150, () => log.length);
  for (const id of Object.keys(log[0].p.got)) assert.ok(G.FISH[id].zones.some((z) => z.startsWith('sea')), id);
  s.inv = {};
  for (const id of R().fisherPool(s, 'sea', s.clock)) s.inv[id] = 12;
  run(40, () => tileOf(npcOf(r)).x < 17);
  assert.ok(tileOf(npcOf(r)).x < 17, '海鱼够了，缺河鱼：回河边');
}));

test('码头没修好，渔夫只在河边', () => noTravelers(() => {
  const s = start({ restaurant: 3, house1: 1, storage: 5, workshop: 2, pier: 1 });
  s.clock = 14;
  R().assign(s, s.residents[0].id, 'fisher');
  for (const id of R().fisherPool(s, 'river', 14)) s.inv[id] = 9;
  run(30);
  assert.ok(tileOf(npcOf(s.residents[0])).x < 17);
}));

/** 让 r 去当 job，人直接站到干活的地方，省得等他走过去。 */
function hire(s, r, job) {
  R().assign(s, r.id, job);
  if (job === 'fisher') G.Actor.place(npcOf(r).actor, G.map.spots.fisherRiver[0].x, G.map.spots.fisherRiver[0].y);
  return npcOf(r);
}
const bag = (r) => Object.values(r.load || {}).reduce((a, b) => a + b, 0);

test('渔夫抓得多快看渔具台：没有的时候一小时 1.2 条，每高一级多 0.6', () => {
  const s = start();
  for (const [lv, n] of [[0, 1.2], [1, 1.8], [3, 3]]) { s.buildings.workshop = lv; assert.ok(Math.abs(R().fishRate(s) - n) < 1e-9, `${lv} 级`); }
});

test('渔夫先抓最缺的那种', () => noTravelers(() => {
  const s = start({ house1: 1, storage: 4, workshop: 1 });
  s.clock = 9;
  const pool = R().fisherPool(s, 'river', 9);
  assert.ok(pool.length >= 3, '河里该有好几种能抓');
  for (const lack of pool) {
    s.inv = {};
    for (const id of pool) if (id !== lack) s.inv[id] = 12;
    s.residents[0].load = {};
    const n = hire(s, s.residents[0], 'fisher'), log = record('resident:fish');
    n.acc = 0.99;
    run(20, () => log.length);
    assert.equal(log[0].p.sp, lack);
    R().assign(s, s.residents[0].id, null);
  }
}));

test('渔夫背满六条才往回送一趟，送到了才进鱼篓', () => noTravelers(() => {
  const s = start({ house1: 1, storage: 3, workshop: 3 });
  s.clock = 8.1;
  const r = s.residents[0], n = hire(s, r, 'fisher'), log = record('resident:haul');
  run(200, () => bag(r) >= 5);
  assert.equal(fishTotal(s), 0, '还背在身上，没进鱼篓');
  assert.equal(log.length, 0);
  run(200, () => log.length);
  assert.equal(log.length, 1);
  const { resident, got, x, y } = log[0].p, drop = G.map.spots.drop;
  assert.equal(resident, r);
  assert.equal(Object.values(got).reduce((a, b) => a + b, 0), 6);
  assert.equal(fishTotal(s), 6);
  assert.equal(bag(r), 0);
  assert.ok(Math.hypot(x - (drop.x * 16 + 8), y - (drop.y * 16 + 8)) < 4, '在收货的地方放下');
  assert.equal(n.actor.carry, null);
}));

test('抓得慢也别攒太久：出来一分多钟，有几条送几条', () => noTravelers(() => {
  const s = start({ house1: 1, storage: 3 });
  s.clock = 8.1;
  hire(s, s.residents[0], 'fisher');
  const log = record('resident:haul');
  const t = run(200, () => log.length);
  assert.ok(t > 60 && t < 100, `${t} 秒送回第一趟`);
  const n = Object.values(log[0].p.got).reduce((a, b) => a + b, 0);
  assert.ok(n >= 1 && n < 6, `${n} 条`);
}));

test('客人正等着这种鱼：不等背满，马上送回来', () => noTravelers(() => {
  const s = start({ house1: 1, storage: 3, workshop: 1, restaurant: 2 });
  s.clock = 12;
  G.Restaurant.setOpen(s, true);
  const r = s.residents[0];
  hire(s, r, 'fisher');
  r.load = { crucian: 1 };
  const c = G.Restaurant.spawn('traveler', { from: { x: 23 * 16 + 8, y: 19 * 16 } });
  run(30, () => c.state === 'wait');
  c.want = 'grilled_fish'; c.hint = '';
  const log = record('resident:haul');
  run(12, () => log.length);
  assert.deepEqual(log[0] && log[0].p.got, { crucian: 1 });
}));

test('鱼篓满着：背回来的先不放，腾出地方就放下', () => noTravelers(() => {
  const s = start({ house1: 1, workshop: 1 });
  s.clock = 9;
  s.inv.crucian = G.fishCap(s);
  const r = s.residents[0];
  hire(s, r, 'fisher');
  r.load = { shrimp: 6 };
  run(20);
  assert.equal(bag(r), 6, '还背着');
  assert.match(R().status(s, r), /鱼够多了，背着 6 条等着放/);
  s.inv.crucian = Math.floor(G.fishCap(s) * 0.85) - 4;
  run(3);
  assert.equal(s.inv.shrimp, 4);
  assert.equal(r.load.shrimp, 2);
}));

test('过夜、换岗的时候，手上的东西直接算数', () => {
  const s = start({ house1: 2, storage: 3, workshop: 1 });
  const [a, b] = s.residents;
  hire(s, a, 'fisher'); hire(s, b, 'laborer');
  a.load = { crucian: 3 }; b.load = { wood: 5, stone: 2 };
  R().assign(s, b.id, null);
  assert.deepEqual([s.wood, s.stone, bag(b)], [5, 2, 0]);
  const caught = s.stats.caughtToday;
  const sum = G.Sim.sleep();
  assert.equal(s.inv.crucian, 3);
  assert.equal(sum.caught, caught + 3);
  assert.equal(bag(a), 0);
});

test('谁干了多少，每天记一本账；第二天重新记', () => noTravelers(() => {
  const s = start({ house1: 1, storage: 4, workshop: 3 });
  s.clock = 8.1;
  const r = s.residents[0];
  hire(s, r, 'fisher');
  runUntil(12);
  run(60, () => bag(r) === 0);
  const got = R().work(s, r).got, n = Object.values(got).reduce((a, b) => a + b, 0);
  assert.ok(n >= 6);
  assert.equal(n, fishTotal(s), '账和鱼篓对得上');
  assert.equal(s.daily.log.fisher, n);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.deepEqual(s.daily.work, {});
  assert.deepEqual(R().work(s, r).got, {});
}));

test('渔夫身上背着的，存档读回来还在', () => {
  const s = start({ house1: 1, storage: 3 });
  s.residents[0].load = { crucian: 2 };
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.deepEqual(back.residents[0].load, { crucian: 2 });
});

// ---------- 厨师 ----------

test('厨师在营业时把每种菜补到 2 + 桌数/2 份，不多做', () => noTravelers(() => {
  const s = start({ house1: 1 });           // 2 张桌 → 3 份
  s.inv.crucian = 10;
  R().assign(s, s.residents[0].id, 'chef');
  G.Restaurant.setOpen(s, true);
  let max = 0;
  run(90, () => { max = Math.max(max, (s.dishes.grilled_fish || 0) + G.Cooking.pending(s)); return false; });
  assert.equal(max, 3, '连在做的一共 3 份');
  assert.equal(s.dishes.grilled_fish, 3);
  assert.equal(s.inv.crucian, 7);
}));

test('出餐台上的菜被端走以后，厨师接着补', () => noTravelers(() => {
  const s = start({ house1: 1 });
  s.inv.crucian = 10;
  R().assign(s, s.residents[0].id, 'chef');
  G.Restaurant.setOpen(s, true);
  run(90, () => s.dishes.grilled_fish === 3);
  s.dishes.grilled_fish = 1;
  run(30);
  assert.equal(s.dishes.grilled_fish, 3);
  assert.equal(s.inv.crucian, 5);
}));

test('打烊时厨师不做菜；开门前一个钟头先备几份', () => {
  const s = start({ house1: 1 });
  s.inv.crucian = 10;
  R().assign(s, s.residents[0].id, 'chef');
  s.day = 3; s.clock = 8;
  run(40);
  assert.equal(s.inv.crucian, 10);
  assert.equal(G.Cooking.pending(s), 0);
  assert.equal(R().status(s, s.residents[0]), '等小馆开门');
  s.clock = 10.05;
  run(20, () => s.dishes.grilled_fish > 0);
  assert.ok(s.dishes.grilled_fish > 0);
  assert.equal(R().status(s, s.residents[0]), '在灶台备菜');
});

test('打了烊，客人等的那道厨师还没学过：他不拿余料备菜；教会了就接着做', () => noTravelers(() => {
  const s = start({ house1: 1 });
  Object.assign(s.inv, { crucian: 10, shrimp: 10 });
  R().assign(s, s.residents[0].id, 'chef');
  delete s.taught.salt_shrimp;
  G.Restaurant.setOpen(s, true);
  s.day = 3; s.clock = 14.2;
  const c = G.Restaurant.spawn('traveler', { ask: 'salt_shrimp' });
  G.Restaurant.setOpen(s, false);
  run(20);
  assert.equal(c.want, 'salt_shrimp');
  assert.equal(s.inv.crucian, 10, '收了牌，不备别的菜');
  s.taught.salt_shrimp = 1;
  run(10, () => s.inv.shrimp < 10);
  assert.ok(s.inv.shrimp < 10, '学会了，客人点的照样做完');
}));

test('厨师先做贵的；没解锁、没材料的不做', () => noTravelers(() => {
  const s = start({ house1: 1 });
  Object.assign(s.inv, { crucian: 5, shrimp: 6, crab: 2, spice: 2 });   // 香辣蟹要 2 级灶台
  R().assign(s, s.residents[0].id, 'chef');
  G.Restaurant.setOpen(s, true);
  const log = record('stove:queued');
  run(60, () => log.length >= 1);
  assert.equal(log[0].p.id, 'steamed_crab', '清蒸螃蟹 24 最贵');
  assert.equal(s.inv.spice, 2, '没解锁的菜不碰');
}));

test('厨师人到灶台才开始做', () => {
  const s = start({ house1: 1 });
  s.inv.crucian = 10;
  const r = s.residents[0];
  R().assign(s, r.id, 'chef');
  G.Restaurant.setOpen(s, true);
  s.clock = 7;
  run(0.5);
  assert.equal(G.Cooking.pending(s), 0, '还在路上');
  run(60, () => G.Cooking.pending(s) > 0);
  assert.deepEqual(tileOf(npcOf(r)), G.map.restaurant.chefStand);
});

// ---------- 服务员 ----------

function waitingCustomer(s) {
  s.dishes.grilled_fish = (s.dishes.grilled_fish || 0) + 1;
  const c = G.Restaurant.spawn('traveler');
  run(60, () => c.state === 'wait' && !!c.order);
  return c;
}

test('服务员自己去上菜，不用玩家动手', () => {
  const s = start({ house1: 1 });
  const r = s.residents[0];
  R().assign(s, r.id, 'waiter');
  s.clock = 7;
  G.Restaurant.setOpen(s, true);
  G.setSeed(5);
  const c = waitingCustomer(s);
  let server = null;
  run(60, () => { if (c.server) server = c.server; return c.state === 'eat'; });
  assert.equal(c.state, 'eat');
  assert.equal(server, npcOf(r).actor);
  assert.equal(G.player.carry, null);
  run(10, () => c.state === 'leave');
  assert.ok(s.coins > 30);
});

test('服务员认领的客人，玩家点了也不会重复上菜', () => {
  const s = start({ house1: 1 });
  const r = s.residents[0];
  R().assign(s, r.id, 'waiter');
  s.clock = 7;
  G.Restaurant.setOpen(s, true);
  const c = waitingCustomer(s);
  run(30, () => !!c.server);
  assert.equal(c.server, npcOf(r).actor);
  assert.notEqual(G.Sim.tap(c.actor.x, c.actor.y - 8), 'serve');
  assert.equal(c.server, npcOf(r).actor);
});

test('玩家先认领的客人，服务员不抢', () => {
  const s = start({ house1: 1 });
  const r = s.residents[0];
  s.clock = 7;
  G.Restaurant.setOpen(s, true);
  const c = waitingCustomer(s);
  assert.equal(G.Sim.tap(c.actor.x, c.actor.y - 8), 'serve');
  R().assign(s, r.id, 'waiter');
  run(3);
  assert.equal(c.server === npcOf(r).actor, false);
});

test('服务员先照顾最着急的客人', () => noTravelers(() => {
  const s = start({ house1: 1 });
  const r = s.residents[0];
  s.clock = 7;
  G.Restaurant.setOpen(s, true);
  const a = waitingCustomer(s), b = waitingCustomer(s);
  a.patience = 30; b.patience = 12;
  R().assign(s, r.id, 'waiter');
  run(30, () => !!a.server || !!b.server);
  assert.equal(b.server, npcOf(r).actor);
  assert.equal(a.server, null);
}));

// ---------- 杂工 ----------

test('杂工一天带回 15–35 木头和一些石头', () => {
  const s = start({ house1: 1 });
  R().assign(s, s.residents[0].id, 'laborer');
  runUntil(20.5);
  assert.ok(s.wood >= 15 && s.wood <= 35, `木头 ${s.wood}`);
  assert.ok(s.stone >= 10 && s.stone <= 28, `石头 ${s.stone}`);
});

test('杂工的力气跟着小馆长：1 级照旧，6 级两倍半', () => {
  const s = start();
  for (const [lv, k] of [[1, 1], [3, 1.6], [6, 2.5]]) { s.buildings.restaurant = lv; assert.ok(Math.abs(R().laborRate(s) - k) < 1e-9, `${lv} 级`); }
});

test('杂工扛够八件送一趟，记在自己账上', () => noTravelers(() => {
  const s = start({ house1: 1, restaurant: 5 });
  s.clock = 8.1;
  const r = s.residents[0], log = record('resident:haul');
  hire(s, r, 'laborer');
  runUntil(14);
  assert.ok(log.length >= 2);
  for (const e of log) assert.ok(Object.values(e.p.got).reduce((a, b) => a + b, 0) >= 8);
  const got = R().work(s, r).got;
  assert.deepEqual([got.wood || 0, got.stone || 0], [s.wood, s.stone]);
}));

test('厨师做了几份、服务员端了几盘，也记账', () => noTravelers(() => {
  const s = start({ house1: 2, storage: 3, workshop: 1 });
  s.inv.crucian = 12;
  s.clock = 12;
  const [a, b] = s.residents;
  R().assign(s, a.id, 'chef'); R().assign(s, b.id, 'waiter');
  G.Restaurant.setOpen(s, true);
  for (let i = 0; i < 2; i++) G.Restaurant.spawn('traveler', { from: { x: 23 * 16 + 8, y: 19 * 16 } });
  run(80, () => s.stats.servedToday >= 2);
  const cook = R().work(s, a).cook;
  assert.ok(Object.values(cook).reduce((x, y) => x + y, 0) >= 2, JSON.stringify(cook));
  assert.equal(R().work(s, b).serve, 2);
}));

test('杂工早上顺手收菜园', () => {
  const s = start({ house1: 1, garden: 1 });
  s.garden.ripe = true;
  R().assign(s, s.residents[0].id, 'laborer');
  runUntil(9);
  assert.equal(s.garden.ripe, false);
  assert.equal(s.inv.veg, 4);
  assert.equal(R().work(s, s.residents[0]).got.veg, 4, '收的菜也记账');
});

test('杂工不会把玩家要砍的树砍光', () => {
  const s = start({ house1: 1 });
  R().assign(s, s.residents[0].id, 'laborer');
  runUntil(20.5);
  assert.deepEqual(s.nodes, { trees: {}, rocks: {} });
});

// ---------- 练手艺 ----------

test('练手艺：花钱从学徒练到行家，越往上越贵，练满为止', () => {
  const s = start({ house1: 1 }), r = s.residents[0], log = record('resident:train');
  assert.equal(R().skill(r), 1);
  s.coins = 100;
  assert.equal(R().train(s, r.id), false, '钱不够');
  assert.deepEqual([s.coins, R().skill(r)], [100, 1]);
  s.coins = 100000;
  let last = 0;
  for (let lv = 2; lv <= G.SKILLS.length - 1; lv++) {
    const cost = R().trainCost(r), before = s.coins;
    assert.ok(cost > last, '越往上越贵');
    last = cost;
    assert.equal(R().train(s, r.id), true);
    assert.deepEqual([s.coins, R().skill(r)], [before - cost, lv]);
  }
  assert.equal(R().trainCost(r), 0, '练满了');
  assert.equal(R().train(s, r.id), false);
  assert.equal(log.length, G.SKILLS.length - 2);
});

test('手艺一级，抓鱼、砍柴快两成半；练满快一倍', () => {
  const s = start({ house1: 1 }), r = s.residents[0];
  const fish = R().fishRate(s, r), labor = R().laborRate(s, r);
  r.lv = 2;
  assert.ok(Math.abs(R().fishRate(s, r) / fish - 1.25) < 1e-9);
  r.lv = 5;
  assert.ok(Math.abs(R().fishRate(s, r) / fish - 2) < 1e-9);
  assert.ok(Math.abs(R().laborRate(s, r) / labor - 2) < 1e-9);
});

test('厨师手艺好，灶上的菜熟得快', () => noTravelers(() => {
  const time = (lv) => {
    const s = start({ house1: 1 });
    s.clock = 12;
    s.inv.crucian = 1;
    s.residents[0].lv = lv;
    R().assign(s, s.residents[0].id, 'chef');
    G.Restaurant.setOpen(s, true);
    run(20, () => s.stove.slots[0]);
    return run(60, () => s.dishes.grilled_fish);
  };
  const slow = time(1), fast = time(5);
  assert.ok(Math.abs(slow / fast - 1.4) < 0.05, `${slow} 对 ${fast}`);
}));

test('服务员手艺好，走得快；老师傅一趟端两盘', () => noTravelers(() => {
  const s = start({ house1: 1, restaurant: 2 });
  s.clock = 12;
  const r = s.residents[0], n = npcOf(r);
  R().assign(s, r.id, 'waiter');
  run(0.1);
  const slow = n.actor.speed;
  r.lv = 4;
  run(0.1);
  assert.ok(Math.abs(n.actor.speed / slow - 1.3) < 1e-9);
  s.dishes.grilled_fish = 5;
  G.Restaurant.setOpen(s, true);
  for (let i = 0; i < 2; i++) G.Restaurant.spawn('traveler', { from: { x: 23 * 16 + 8, y: 19 * 16 } });
  let two = false;
  run(60, () => { two = two || !!n.actor.carry2; return s.stats.servedToday >= 2; });
  assert.ok(two, '两只手各端一盘');
  assert.equal(R().work(s, r).serve, 2);
}));

// ---------- 没上班的居民 ----------

test('没上班的居民饭点来吃饭，一个饭点最多一次', () => hungryVillage(() => {
  const s = start({ house1: 1 });
  s.dishes.grilled_fish = 30;
  s.clock = 10.9;
  G.Restaurant.setOpen(s, true);
  const log = record('customer:arrive');
  runUntil(14.2);
  assert.equal(log.length, 1);
  const c = log[0].p.customer;
  assert.equal(c.kind, 'resident');
  assert.equal(c.residentId, s.residents[0].id);
  assert.equal(c.actor, npcOf(s.residents[0]).actor, '用自己的身体来吃饭');
}));

test('上班的居民不来当客人', () => hungryVillage(() => {
  const s = start({ house1: 1 });
  R().assign(s, s.residents[0].id, 'laborer');
  s.dishes.grilled_fish = 30;
  s.clock = 10.9;
  G.Restaurant.setOpen(s, true);
  const log = record('customer:arrive');
  runUntil(14.2);
  assert.equal(log.length, 0);
}));

test('小馆没开门，居民不来', () => hungryVillage(() => {
  const s = start({ house1: 1 });
  s.clock = 10.9;
  const log = record('customer:arrive');
  runUntil(14.2);
  assert.equal(log.length, 0);
}));

test('吃完饭的居民回去接着闲逛', () => hungryVillage(() => {
  const s = start({ house1: 1 });
  s.dishes.grilled_fish = 30;
  s.clock = 10.9;
  G.Restaurant.setOpen(s, true);
  const n = npcOf(s.residents[0]);
  let ate = false;
  run(400, () => {
    if (n.customer && n.customer.state === 'wait' && n.customer.order && !n.customer.server) G.Sim.tap(n.actor.x, n.actor.y - 8);
    if (n.customer && n.customer.state === 'eat') ate = true;
    return ate && !n.customer;
  });
  assert.ok(ate, '吃上了');
  assert.equal(n.customer, null);
  const from = tileOf(n);
  run(40);
  assert.notDeepEqual(tileOf(n), from, '又走动起来了');
}));

test('小馆坐满了，居民排不上就走，这个饭点不再来', () => hungryVillage(() => {
  const s = start({ house1: 1 });
  s.dishes.grilled_fish = 30;
  s.clock = 10.9;
  G.Restaurant.setOpen(s, true);
  const sitters = [];
  for (let i = 0; i < G.tableCount(s); i++) sitters.push(G.Restaurant.spawn('traveler'));
  const log = record('customer:arrive', 'customer:left');
  const n = npcOf(s.residents[0]);
  // 桌上的客人一直坐着不走（谁也不去上菜，耐心也不掉）
  run(700, () => { for (const c of sitters) c.patience = c.patienceMax; return s.clock >= 14.6; });
  const mine = log.filter((e) => e.p.customer.kind === 'resident');
  assert.deepEqual(mine.map((e) => e.evt + ':' + (e.p.reason || '')), ['customer:arrive:', 'customer:left:noSeat']);
  assert.equal(n.customer, null);
}));

test('晚上 10 点以后居民回家', () => {
  const s = start({ house1: 1 });
  const n = npcOf(s.residents[0]);
  s.clock = 22.05;
  run(40, () => n.inside);
  assert.equal(n.inside, true);
});

test('第二天早上居民从家里出来', () => {
  const s = start({ house1: 1 });
  s.clock = 23;
  run(40);
  G.Sim.sleep();
  G.Sim.nextDay();
  const n = npcOf(s.residents[0]);
  assert.equal(n.inside, false);
  assert.deepEqual(tileOf(n), G.map.plots.house1.stands[0]);
});

test('厨师煮大锅鱼汤：一锅按 3 份算，不会越攒越多', () => noTravelers(() => {
  const s = start({ restaurant: 2, stove: 2 });
  G.Restaurant.setOpen(s, true);
  s.inv = { crucian: 12, shrimp: 12 };
  s.dishes = { grilled_fish: 9, salt_shrimp: 9 };          // 贵的两道已经够了
  const target = R().stockTarget(s);
  for (let i = 0; i < 40; i++) { R().chefCook(s); G.Cooking.update(s, 1); }
  assert.ok(s.dishes.big_soup >= target && s.dishes.big_soup < target + 3, `${s.dishes.big_soup} 份，目标 ${target}`);
}));

/** 几位点好了菜的客人，不经过入座。 */
function ordered(...list) {
  G.customers.length = 0;
  list.forEach(([want, patience], i) => G.customers.push({ id: i + 1, state: 'wait', want, hint: '', order: null, stage: 'todo', patience, patienceMax: 45 }));
}

test('厨师有单先做单：最急的、还没人做的在前，做着的不重复做', () => noTravelers(() => {
  const s = start({ stove: 3 });
  s.inv = { crucian: 9, crab: 9 };
  ordered(['grilled_fish', 30], ['grilled_fish', 10], ['steamed_crab', 20]);
  assert.equal(R().chefCook(s), 'grilled_fish');
  assert.equal(R().chefCook(s), 'steamed_crab', '螃蟹那桌比第二份烤鱼急');
  assert.equal(R().chefCook(s), null, '两个灶眼都占着');
  G.customers.length = 0;
}));

test('厨师补货只用没被点走的料，撤下的菜不补；单子要的，留给货船的鱼也照做', () => noTravelers(() => {
  const s = start({ stove: 3 });
  s.inv = { crucian: 1, crab: 1 };
  ordered(['grilled_fish', 30]);
  G.Cooking.enqueue(s, 'steamed_crab', 1);
  s.inv.crab = 1;
  G.Orders.toggle(s, 'steamed_crab');
  assert.equal(R().chefCook(s), 'grilled_fish');
  s.stove = { queue: [], slots: [] };
  G.customers.length = 0;
  s.inv = { crab: 1 };
  assert.equal(R().chefCook(s), null, '螃蟹撤下了');
  s.day = 2; s.daily = G.newDaily(2); s.clock = 9;
  s.daily.boat.list = [{ kind: 'fish', sp: 'crucian', n: 5, needs: { crucian: 5 }, coins: 1, wood: 1, done: false }];
  s.inv = { crucian: 3 };
  assert.equal(R().chefCook(s), null);
  ordered(['grilled_fish', 30]);
  assert.equal(R().chefCook(s), 'grilled_fish');
  G.customers.length = 0;
}));

test('当地的鱼只有自己叉得来，厨师不拿去备菜；客人点了才下锅', () => noTravelers(() => {
  const s = start({ stove: 3 });
  for (const town of ['sand', 'snow']) { const t = G.TOWNS[town]; s.known[t.dish] = s.known[t.second.dish] = 1; }
  s.inv = { loach: 9, char: 9, cumin: 9, chili: 9, butter: 9, berry: 9, spice: 9, veg: 9, rice: 9 };
  assert.equal(R().chefCook(s), null, '没人点，就给你留着');
  s.inv.crucian = 1;
  assert.equal(R().chefCook(s), 'grilled_fish', '别的菜照样备');
  ordered(['cumin_loach', 30]);
  assert.equal(R().chefCook(s), 'cumin_loach');
  assert.equal(s.inv.loach, 8);
  G.customers.length = 0;
}));

test('厨师补货先补最缺的：每样先有一份，再备第二份', () => noTravelers(() => {
  const s = start({ stove: 1 });
  s.inv = { crucian: 9, crab: 9 };
  const order = [];
  for (let i = 0; i < 4; i++) { order.push(R().chefCook(s)); G.Cooking.update(s, 60); }
  assert.deepEqual(order.slice(0, 2), ['steamed_crab', 'grilled_fish']);
  assert.deepEqual(order.slice(2).sort(), ['grilled_fish', 'steamed_crab']);
}));

test('厨师把货船要的鱼留出来，多的才下锅；船走了就不留', () => noTravelers(() => {
  const s = start({ stove: 1 });
  s.day = 2; s.daily = G.newDaily(2); s.clock = 9;
  s.daily.boat.list = [{ kind: 'fish', sp: 'carp', n: 3, needs: { carp: 3 }, coins: 1, wood: 1, done: false }];
  s.inv = { carp: 3 };
  assert.equal(R().chefCook(s), null);
  s.inv.carp = 4;
  assert.equal(R().chefCook(s), 'carp_soup');
  assert.equal(s.inv.carp, 3);
  s.stove = { queue: [], slots: [] };
  s.clock = 17;
  assert.equal(R().chefCook(s), 'carp_soup');
}));

test('鱼宴前两天，厨师给鱼宴攒着主题鱼；当天先做主题菜', () => noTravelers(() => {
  const s = start({ stove: 1 });
  s.day = 4; s.daily = G.newDaily(4); s.feast = { day: 5, theme: 'shrimp' };
  s.inv = { shrimp: 6 };
  assert.equal(R().chefCook(s), null);
  s.day = 5; s.daily = G.newDaily(5);
  s.inv.carp = 2;
  assert.equal(R().chefCook(s), 'salt_shrimp', '平时鲤鱼汤贵，会先做它');
}));
