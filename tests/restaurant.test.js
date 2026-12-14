'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16;
const DT = 0.05;

/** 开一局（默认打烊，客人只靠手动放进来）。 */
function start(levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, levels || {});
  G.Sim.init(s);
  return s;
}
const R = () => G.Restaurant;
/** 只推进营业逻辑；cond 为真时提前结束。 */
function run(seconds, cond) {
  let t = 0;
  while (t < seconds) {
    G.Restaurant.update(DT, G.Sim.ctx);
    t += DT;
    if (cond && cond()) break;
  }
  return t;
}
/** 让一位客人坐下并走到“等菜”状态。 */
function seated(kind, opts) {
  const c = G.Restaurant.spawn(kind || 'traveler', opts);
  run(60, () => c.state === 'wait');
  assert.equal(c.state, 'wait', '客人应该已经坐下');
  return c;
}
/** 一个站在出餐台旁的帮手。 */
function helper() {
  const p = G.map.restaurant.pickup[0];
  return G.Actor.create('worker', p.x * T + 8, (p.y + 2) * T + 8);
}
/** 让帮手把菜端给客人，返回结果。 */
function serveWith(actor, c, limit) {
  assert.equal(G.Restaurant.startServe(actor, c), true);
  for (let t = 0; t < (limit || 60); t += DT) {
    G.Actor.update(actor, G.map, DT);
    G.Restaurant.update(DT, G.Sim.ctx);
    const r = G.Restaurant.updateServe(actor, G.map, DT);
    if (r !== 'running') return r;
  }
  return 'timeout';
}

// ---------- 选菜、价钱、客流 ----------

test('出餐台没货时选不出菜', () => {
  const s = start();
  assert.equal(R().chooseDish(s), null);
  s.dishes.grilled_fish = 0;
  assert.equal(R().chooseDish(s), null);
});

test('只会选有现货的菜，贵的更受欢迎', () => {
  const s = start();
  s.dishes = { grilled_fish: 3, tuna_bowl: 3, clam_soup: 0 };
  const count = { grilled_fish: 0, tuna_bowl: 0 };
  for (let i = 0; i < 400; i++) {
    const id = R().chooseDish(s);
    assert.ok(id === 'grilled_fish' || id === 'tuna_bowl', `选了 ${id}`);
    count[id]++;
  }
  assert.ok(count.grilled_fish > 40, '便宜的也有人点');
  assert.ok(count.tuna_bowl > count.grilled_fish * 2, '按售价平方根加权，贵的明显更多');
});

test('收入含小馆加成，小费随剩余耐心', () => {
  const s = start();
  assert.deepEqual(R().payment(s, 'grilled_fish', 1), { price: 16, tip: 4 });
  assert.deepEqual(R().payment(s, 'grilled_fish', 0.5), { price: 16, tip: 2 });
  assert.deepEqual(R().payment(s, 'grilled_fish', 0), { price: 16, tip: 0 });
  s.buildings.restaurant = 3;                                  // 菜价 +10%
  assert.deepEqual(R().payment(s, 'grilled_fish', 1), { price: 18, tip: 4 });
  s.buildings.restaurant = 6;                                  // +30%
  assert.deepEqual(R().payment(s, 'tuna_bowl', 1), { price: 221, tip: 43 });
});

test('客流：饭点更多，口碑、小馆等级、灯塔都会带来客人', () => {
  const s = start();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`);
  near(R().arrivalRate(s, 12), 4 * 0.8);
  near(R().arrivalRate(s, 9), 1.5 * 0.8);
  near(R().arrivalRate(s, 18), 4.5 * 0.8);
  near(R().arrivalRate(s, 22), 2 * 0.8);
  s.rep = 80;
  near(R().arrivalRate(s, 12), 4 * 1.3);
  s.buildings.restaurant = 4;
  near(R().arrivalRate(s, 12), 4 * 2.5 * 1.3);
  s.buildings.pier = 3;
  near(R().arrivalRate(s, 12), 4 * 2.5 * 1.3 * 1.3);
});

test('打烊时没有新客人，营业时按客流来', () => {
  const s = start();
  s.clock = 12;
  const log = record('customer:arrive');
  run(66);                                                     // 两个游戏小时
  assert.equal(log.length, 0);
  assert.equal(G.customers.length, 0);
  R().setOpen(s, true);
  assert.equal(s.open, true);
  run(66);
  assert.ok(log.length >= 2 && log.length <= 14, `来了 ${log.length} 位`);
});

// ---------- 一位客人的全程 ----------

test('客人走完全程：入座、下单、被服务、用餐、付钱、离开', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const events = record('customer:ordered', 'customer:served', 'coins');
  const c = R().spawn('traveler');
  assert.equal(c.state, 'toSeat');
  assert.equal(c.table, 0);
  run(60, () => c.state === 'decide');
  assert.deepEqual(G.Actor.tileOf(c.actor), G.map.restaurant.tables[0].chair);
  const thinking = run(10, () => c.state === 'wait');
  assert.ok(Math.abs(thinking - G.CUSTOMER.decide) < 0.11, `考虑了 ${thinking} 秒`);
  assert.equal(c.order, 'grilled_fish');
  assert.equal(c.patienceMax, G.CUSTOMER.patienceTraveler);
  assert.equal(s.dishes.grilled_fish, 0, '下单即预留');

  assert.equal(serveWith(helper(), c), 'done');
  assert.equal(c.state, 'eat');
  assert.equal(s.rep, 31, '上菜 +0.5，耐心还剩一半以上再 +0.5');
  assert.equal(s.coins, 30, '吃完才付钱');

  const eating = run(10, () => c.state === 'leave');
  assert.ok(Math.abs(eating - G.CUSTOMER.eat) < 0.11, `吃了 ${eating} 秒`);
  assert.equal(c.paid.price, 16);
  assert.ok(c.paid.tip >= 3 && c.paid.tip <= 4, `小费 ${c.paid.tip}`);
  assert.equal(s.coins, 30 + c.paid.price + c.paid.tip);
  assert.equal(s.stats.served, 1);
  assert.equal(s.stats.servedToday, 1);
  assert.equal(s.stats.earnedToday, c.paid.price + c.paid.tip);
  assert.equal(s.stats.tipsToday, c.paid.tip);
  assert.deepEqual(events.map((e) => e.evt), ['customer:ordered', 'customer:served', 'coins']);

  run(60, () => G.customers.length === 0);
  assert.equal(G.customers.length, 0, '走到路口就离开地图');
});

test('居民来吃饭更有耐心', () => {
  const s = start();
  s.dishes.clam_soup = 1;
  const c = seated('resident', { residentId: 7 });
  assert.equal(c.kind, 'resident');
  assert.equal(c.residentId, 7);
  assert.equal(c.patienceMax, G.CUSTOMER.patienceResident);
});

test('上得慢（耐心不到一半）只加 0.5 口碑', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  c.patience = c.patienceMax * 0.3;
  assert.equal(serveWith(helper(), c), 'done');
  assert.equal(s.rep, 30.5);
  assert.ok(c.paid.tip <= 1, `小费 ${c.paid.tip}`);
});

test('没人上菜：耐心耗尽走人，口碑 −3，预留的菜退回', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const log = record('customer:left');
  const c = seated();
  assert.equal(s.dishes.grilled_fish, 0);
  const waited = run(60, () => c.state === 'leave');
  assert.ok(Math.abs(waited - 45) < 0.2, `等了 ${waited} 秒`);
  assert.equal(s.rep, 27);
  assert.equal(s.dishes.grilled_fish, 1);
  assert.equal(s.stats.lost, 1);
  assert.equal(s.stats.lostToday, 1);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.reason, 'angry');
});

test('没货可点：等到耐心耗尽走人，口碑 −2', () => {
  const s = start();
  const log = record('customer:left');
  const c = seated();
  assert.equal(c.order, null);
  run(60, () => c.state === 'leave');
  assert.equal(s.rep, 28);
  assert.equal(log[0].p.reason, 'nothing');
});

test('没货时先坐着等，一有货就点', () => {
  const s = start();
  const c = seated();
  assert.equal(c.order, null);
  run(5);
  s.dishes.clam_soup = 1;
  run(2);
  assert.equal(c.order, 'clam_soup');
  assert.equal(s.dishes.clam_soup, 0);
  assert.equal(c.state, 'wait');
});

// ---------- 桌位与排队 ----------

test('桌满时排队，队伍满 3 人后不再进客', () => {
  start();
  const a = R().spawn('traveler'), b = R().spawn('traveler');
  assert.deepEqual([a.table, b.table], [0, 1]);
  const q = [R().spawn('traveler'), R().spawn('traveler'), R().spawn('traveler')];
  assert.deepEqual(q.map((c) => c.state), ['toQueue', 'toQueue', 'toQueue']);
  assert.deepEqual(q.map((c) => c.slot), [0, 1, 2]);
  assert.equal(R().spawn('traveler'), null);
  assert.equal(G.customers.length, 5);
});

test('小馆升级后桌子变多', () => {
  start({ restaurant: 4 });
  const got = [];
  for (let i = 0; i < 6; i++) got.push(R().spawn('traveler').table);
  assert.deepEqual(got, [0, 1, 2, 3, 4, 5]);
  assert.equal(R().spawn('traveler').state, 'toQueue');
});

test('有空桌后，排头的客人入座', () => {
  const s = start();
  s.dishes.grilled_fish = 5;
  const a = R().spawn('traveler');
  R().spawn('traveler');
  const q = R().spawn('traveler');
  run(60, () => a.state === 'wait' && q.state === 'queue');
  assert.equal(q.state, 'queue');
  assert.equal(serveWith(helper(), a), 'done');
  run(10, () => a.state === 'leave');
  run(1);
  assert.equal(q.state, 'toSeat');
  assert.equal(q.table, a.table === -1 ? 0 : a.table);
  run(60, () => q.state === 'wait');
  assert.equal(q.order, 'grilled_fish');
});

test('排队等不到座位：25 秒后走人，口碑 −1', () => {
  const s = start();
  const log = record('customer:left');
  R().spawn('traveler'); R().spawn('traveler');
  const q = R().spawn('traveler');
  run(60, () => q.state === 'queue');
  const waited = run(60, () => q.state === 'leave');
  assert.ok(Math.abs(waited - G.CUSTOMER.patienceQueue) < 0.2, `排了 ${waited} 秒`);
  assert.equal(s.rep, 29);
  assert.equal(log[0].p.reason, 'noSeat');
});

// ---------- 上菜 ----------

test('一位客人只能被一个人认领；取消后别人可以接手', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  const a1 = helper(), a2 = helper();
  assert.equal(R().startServe(a1, c), true);
  assert.equal(R().startServe(a2, c), false);
  assert.deepEqual(R().waiting(), []);
  R().cancelServe(a1);
  assert.equal(c.server, null);
  assert.deepEqual(R().waiting(), [c]);
  assert.equal(R().startServe(a2, c), true);
});

test('还没下单的客人不能上菜', () => {
  start();
  const c = seated();
  assert.equal(c.order, null);
  assert.equal(R().startServe(helper(), c), false);
});

test('上菜分两段：先到出餐台取菜，再送到桌边', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  const a = helper();
  R().startServe(a, c);
  let picked = null;
  for (let t = 0; t < 30 && !a.carry; t += DT) { G.Actor.update(a, G.map, DT); R().updateServe(a, G.map, DT); }
  picked = G.Actor.tileOf(a);
  assert.equal(a.carry, 'grilled_fish');
  assert.ok(G.map.restaurant.pickup.some((p) => p.x === picked.x && p.y === picked.y), '在出餐台前取的菜');
  let r = 'running';
  for (let t = 0; t < 30 && r === 'running'; t += DT) { G.Actor.update(a, G.map, DT); r = R().updateServe(a, G.map, DT); }
  assert.equal(r, 'done');
  assert.deepEqual(G.Actor.tileOf(a), G.map.restaurant.tables[c.table].serve);
  assert.equal(a.carry, null);
});

test('菜已经端在手上时，客人会等着不走', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  const a = helper();
  R().startServe(a, c);
  for (let t = 0; t < 30 && !a.carry; t += DT) { G.Actor.update(a, G.map, DT); R().updateServe(a, G.map, DT); }
  c.patience = 0.3;
  run(3);
  assert.equal(c.state, 'wait');
});

test('客人走了，上菜就算失败，手上的菜放回去', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  const a = helper();
  R().startServe(a, c);
  c.patience = 0.1;                         // 还没取到菜，客人就走了
  run(1);
  assert.equal(c.state, 'leave');
  assert.equal(R().updateServe(a, G.map, DT), 'failed');
  assert.equal(a.carry, null);
  assert.equal(s.dishes.grilled_fish, 1);
});

test('等菜的客人按耐心从少到多排', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  const a = R().spawn('traveler'), b = R().spawn('traveler');
  run(60, () => a.state === 'wait' && b.state === 'wait');
  a.patience = 30; b.patience = 10;
  assert.deepEqual(R().waiting(), [b, a]);
});

test('点得到等菜的客人：身体、头顶的气泡、面前的桌子都算', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  const { x, y } = c.actor;
  assert.equal(R().pick(x, y - 8), c);
  assert.equal(R().pick(x + 3, y - 30), c);
  assert.equal(R().pick(x, y + 14), c);
  assert.equal(R().pick(x + 40, y), null);
  R().startServe(helper(), c);
  assert.equal(R().pick(x, y - 8), null, '已经有人去上菜了');
});

// ---------- 存档与清场 ----------

test('预留的菜可以单独统计出来', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  assert.deepEqual(R().reservedCounts(), {});
  const c = seated();
  assert.deepEqual(R().reservedCounts(), { grilled_fish: 1 });
  serveWith(helper(), c);
  assert.deepEqual(R().reservedCounts(), {});
});

test('清场：客人全部离开，没吃上的菜退回出餐台', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  seated(); seated();
  assert.equal(s.dishes.grilled_fish, 0);
  R().clear(s);
  assert.equal(G.customers.length, 0);
  assert.equal(s.dishes.grilled_fish, 2);
  assert.equal(R().spawn('traveler').table, 0, '桌子都空出来了');
});

test('清场时正在吃的客人照样付钱', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  serveWith(helper(), c);
  assert.equal(c.state, 'eat');
  R().clear(s);
  assert.equal(s.coins, 30 + c.paid.price + c.paid.tip);
  assert.equal(s.stats.served, 1);
  assert.equal(s.dishes.grilled_fish, 0);
});
