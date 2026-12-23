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
/** 自己动手（只有自己上的菜才涨连击）。 */
function me() { return Object.assign(helper(), { kind: 'player' }); }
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

test('收入含小馆加成，小费随剩余耐心', () => {
  const s = start();
  assert.deepEqual(R().payment(s, 'grilled_fish', 1), { price: 16, tip: 6 });
  assert.deepEqual(R().payment(s, 'grilled_fish', 0.5), { price: 16, tip: 3 });
  assert.deepEqual(R().payment(s, 'grilled_fish', 0), { price: 16, tip: 0 });
  s.buildings.restaurant = 3;                                  // 菜价 +10%
  assert.deepEqual(R().payment(s, 'grilled_fish', 1), { price: 18, tip: 6 });
  s.buildings.restaurant = 6;                                  // +30%
  assert.deepEqual(R().payment(s, 'tuna_bowl', 1), { price: 221, tip: 59 });
});

test('客流：四季的底子上，口碑、小馆等级、灯塔都会带来客人；攒得越多，涨得越慢', () => {
  const s = start();
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≠ ${b}`), base = (t) => G.Crowd.base('autumn', t), pull = G.Crowd.pull;
  assert.equal(R().arrivalRate(s, 12), 0, '一样都点不到，没人来');
  s.dishes.grilled_fish = 1;
  for (const t of [9, 11, 12, 18, 21]) near(R().arrivalRate(s, t), base(t) * 0.8);
  s.rep = 80;
  near(R().arrivalRate(s, 12), base(12) * pull(1.3));
  s.buildings.restaurant = 4;
  near(R().arrivalRate(s, 12), base(12) * pull(2.5 * 1.3));
  s.buildings.pier = 3;
  near(R().arrivalRate(s, 12), base(12) * pull(2.5 * 1.3 * 1.3));
  s.daily.plan = 'night';
  near(R().arrivalRate(s, 12), base(12) * pull(2.5 * 1.3 * 1.3));
  near(R().arrivalRate(s, 18), base(18) * pull(2.5 * 1.3 * 1.3) * 1.7);                 // 今天的签不打折扣
});

test('打烊时没有新客人，营业时按客流来', () => {
  const s = start();
  s.clock = 12;
  const log = record('customer:arrive');
  s.dishes.grilled_fish = 99;
  run(66);                                                     // 两个游戏小时
  assert.equal(log.length, 0);
  assert.equal(G.customers.length, 0);
  R().setOpen(s, true);
  assert.equal(s.open, true);
  run(66, () => { for (const c of G.customers) if (c.state === 'wait' && c.order) Object.assign(c, { state: 'eat', t: 1, paid: R().payment(s, c.order, 1) }); });      // 点了马上端上
  assert.ok(log.length >= 4 && log.length <= 20, `来了 ${log.length} 位`);
});

test('头一天上午：有得点、店里没人，门口马上来人；没得点或过了中午就按客流来', () => {
  const s = start();
  s.clock = 8;
  const rate = R().arrivalRate;
  R().arrivalRate = () => 0;                                   // 关掉自然客流，只看安排的这几位
  try {
    R().setOpen(s, true);
    run(3);
    assert.equal(G.customers.length, 0, '没得点不来');
    s.dishes.grilled_fish = 3;
    run(0.1);
    assert.equal(G.customers.length, 1);
    assert.ok(G.dist(G.customers[0].actor.x, G.customers[0].actor.y, G.map.restaurant.door[0].x * 16 + 8, G.map.restaurant.door[0].y * 16 + 8) < 20, '就在门口');
    run(3);
    assert.equal(G.customers.length, 1, '店里有人就不催了');
    run(20, () => G.customers[0].state === 'wait');
    assert.equal(serveWith(helper(), G.customers[0]), 'done');
    run(20, () => G.customers.some((c) => c.state === 'leave'));
    run(0.1);
    assert.equal(G.customers.filter((c) => c.state !== 'leave').length, 1, '前一位起身，下一位就到');
    G.customers.length = 0;
    R().init(G.map, s);
    s.clock = 12.5;
    run(3);
    assert.equal(G.customers.length, 0);
    s.clock = 8; s.day = 2;
    run(3);
    assert.equal(G.customers.length, 0, '第 2 天起不再安排');
  } finally { R().arrivalRate = rate; }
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
  assert.ok(c.paid.tip >= 5 && c.paid.tip <= 6, `小费 ${c.paid.tip}`);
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
  assert.ok(c.paid.tip <= 2, `小费 ${c.paid.tip}`);
});

test('没人上菜：耐心耗尽走人，口碑 −2，预留的菜退回', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const log = record('customer:left');
  const c = seated();
  assert.equal(s.dishes.grilled_fish, 0);
  const waited = run(60, () => c.state === 'leave');
  assert.ok(Math.abs(waited - 45) < 0.2, `等了 ${waited} 秒`);
  assert.equal(s.rep, 28);
  assert.equal(s.dishes.grilled_fish, 1);
  assert.equal(s.stats.lost, 1);
  assert.equal(s.stats.lostToday, 1);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.reason, 'angry');
});

test('没货可点：等到耐心耗尽走人，口碑 −1', () => {
  const s = start();
  const log = record('customer:left');
  const c = seated();
  assert.equal(c.order, null);
  run(60, () => c.state === 'leave');
  assert.equal(s.rep, 29);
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
  const at = [R().spawn('traveler'), R().spawn('traveler'), R().spawn('traveler')];
  assert.deepEqual(at.map((c) => c.table), [0, 1, 2]);
  const q = [R().spawn('traveler'), R().spawn('traveler'), R().spawn('traveler')];
  assert.deepEqual(q.map((c) => c.state), ['toQueue', 'toQueue', 'toQueue']);
  assert.deepEqual(q.map((c) => c.slot), [0, 1, 2]);
  assert.equal(R().spawn('traveler'), null);
  assert.equal(G.customers.length, 6);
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
  R().spawn('traveler'); R().spawn('traveler');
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

test('排队等不到座位：等够了才走，不怪你，不扣口碑也不算流失', () => {
  const s = start();
  const log = record('customer:left');
  R().spawn('traveler'); R().spawn('traveler'); R().spawn('traveler');
  const q = R().spawn('traveler');
  run(60, () => q.state === 'queue');
  const waited = run(60, () => q.state === 'leave');
  assert.ok(Math.abs(waited - G.CUSTOMER.patienceQueue) < 0.2, `排了 ${waited} 秒`);
  assert.equal(s.rep, 30);
  assert.equal(s.stats.lost, 0);
  assert.equal(log[0].p.reason, 'noSeat');
});

test('每桌都还在等菜，路过的就不进来了；有一桌在吃，才来一位排队', () => {
  const s = start(), real = R().arrivalRate;
  const inLine = () => G.customers.filter((c) => c.slot >= 0).length;
  R().arrivalRate = () => 9999;
  try {
    s.day = 2;
    s.clock = 12;
    s.inv.crucian = 30;
    G.Actor.place(G.player, G.map.restaurant.pickup[0].x, G.map.restaurant.pickup[0].y);
    R().setOpen(s, true);
    run(20, () => G.customers.length === 3 && G.customers.every((c) => c.state === 'wait'));
    run(5);
    assert.equal(G.customers.length, 3, '三桌都坐满了，还没上过菜');
    assert.equal(R().welcome(), false);
    Object.assign(G.customers[0], { state: 'eat', t: 60 });
    run(5);
    assert.equal(inLine(), 1);
    Object.assign(G.customers[1], { state: 'eat', t: 60, more: 2 });
    run(5);
    assert.equal(inLine(), 1, '大胃王还要接着点，桌子一时空不出来');
    Object.assign(G.customers[2], { state: 'eat', t: 60 });
    run(5);
    assert.equal(inLine(), 2);
  } finally { R().arrivalRate = real; }
});

test('渔火时刻忙不过来：最多比快吃完的多排两位', () => {
  const s = start();
  s.day = 2;
  s.clock = 12;
  s.inv.crucian = 60;
  G.Actor.place(G.player, G.map.restaurant.pickup[0].x, G.map.restaurant.pickup[0].y);
  R().setOpen(s, true);
  s.glow = 100;
  assert.equal(G.Glow.light(s), true);
  run(20, () => G.customers.filter((c) => c.slot >= 0).length === 2);
  run(8);
  assert.equal(G.customers.filter((c) => c.slot >= 0).length, 2);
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

test('账本里已经没有这道菜，退回来、存档也不会算出 NaN', () => {
  const s = start();
  s.dishes.grilled_fish = 1; s.fine.grilled_fish = 1; s.daily.premium.grilled_fish = 1;
  const c = seated();
  assert.deepEqual([c.fine, c.fresh], [true, true]);
  s.fine = {}; s.daily.premium = {};
  const snap = G.Sim.snapshot();
  assert.deepEqual([snap.fine.grilled_fish, snap.daily.premium.grilled_fish], [1, 1]);
  R().clear(s);
  assert.deepEqual([s.fine.grilled_fish, s.daily.premium.grilled_fish], [1, 1]);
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

// ---------- 完美的菜 ----------

test('完美的菜先端出去，卖贵三成；没吃上还是完美的', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  s.fine.grilled_fish = 1;
  const a = seated(), b = seated();
  assert.deepEqual([a.fine, b.fine], [true, false]);
  assert.equal(s.fine.grilled_fish, 0);
  a.patience = 0.01;
  run(0.2);
  assert.equal(a.state, 'leave');
  assert.equal(s.fine.grilled_fish, 1, '退回来还是完美的');
  const c = seated();
  assert.equal(c.fine, true);
  serveWith(helper(), c);
  assert.equal(c.paid.price, 21);
  serveWith(helper(), b);
  assert.equal(b.paid.price, 16);
});

test('清场和存档都把没吃上的完美菜算回去', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  s.fine.grilled_fish = 1;
  seated();
  const snap = G.Sim.snapshot();
  assert.equal(snap.dishes.grilled_fish, 1);
  assert.equal(snap.fine.grilled_fish, 1);
  R().clear(s);
  assert.equal(s.fine.grilled_fish, 1);
});

test('大杂烩也有人点', () => {
  const s = start();
  s.dishes.hodgepodge = 1;
  const c = seated();
  assert.equal(c.order, 'hodgepodge');
  serveWith(helper(), c);
  assert.equal(c.paid.price, 12);
});

// ---------- 连上与渔火 ----------

test('连着上菜，第二位起小费更多；渔火跟着涨', () => {
  const s = start();
  s.dishes.tuna_bowl = 2;
  const a = seated(), b = seated();
  a.patience = a.patienceMax; b.patience = b.patienceMax;
  const h = me();
  serveWith(h, a);
  const base = Math.round(170 * G.CUSTOMER.tip * G.clamp(a.patience / a.patienceMax, 0, 1));
  assert.ok(Math.abs(a.paid.tip - base) <= 1);
  serveWith(h, b);
  assert.ok(b.paid.tip - a.paid.tip >= 8, `${a.paid.tip} → ${b.paid.tip}`);
  assert.equal(G.Glow.combo, 2);
  assert.equal(s.glow, 14);
});

test('有客人等走了，连击清零；排不到座的不算', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  const a = seated(), b = seated();
  serveWith(me(), a);
  assert.equal(G.Glow.combo, 1);
  b.patience = 0.01;
  run(0.1);
  assert.equal(b.state, 'leave');
  assert.equal(G.Glow.combo, 0);
});

test('雇员上的菜不涨连击，渔火只涨一半', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated();
  serveWith(helper(), c);
  assert.equal(G.Glow.combo, 0);
  assert.equal(s.glow, 4);
});

// ---------- 渔火时刻 ----------

function lit(s) { s.glow = 100; R().setOpen(s, true); assert.equal(G.Glow.light(s), true); }

test('渔火时刻：客人不掉耐心，想得快、吃得快，菜价翻倍', () => {
  const s = start();
  s.dishes.grilled_fish = 9;
  const a = seated();
  lit(s);
  const p = a.patience;
  run(2);
  assert.equal(a.patience, p);
  serveWith(helper(), a);
  assert.equal(a.paid.price, 32);
  assert.ok(a.paid.tip >= 5 && a.paid.tip <= 6, '小费不翻倍');
  const t = run(10, () => a.state === 'leave');
  assert.ok(t < 1.9, `吃了 ${t.toFixed(1)} 秒`);
  assert.equal(G.Glow.result.served, 1);
  assert.equal(G.Glow.result.earned, a.paid.price + a.paid.tip);
});

test('渔火时刻：客人一位接一位，三桌都在吃时能排到 5 人；没招待到也不扣口碑', () => {
  const s = start();
  s.clock = 8;
  s.daily.fired.trial = 1;
  s.inv.crucian = 30;
  lit(s);
  run(20, () => { for (const c of G.customers) if (c.state === 'wait') Object.assign(c, { state: 'eat', t: 999 }); });
  assert.equal(G.customers.filter((c) => c.table >= 0).length, 3);
  assert.equal(G.customers.filter((c) => c.slot >= 0).length, 5);
  for (const c of G.customers) if (c.state === 'eat') Object.assign(c, { state: 'wait', order: null });
  G.Glow.reset();
  R().setOpen(s, false);
  run(150);
  assert.equal(G.customers.length, 0);
  assert.equal(s.rep, 30);
  assert.equal(s.stats.lostToday, 0);
});

// ---------- 点名菜 ----------

/** 一位会点名的客人：手上只有做蛤蜊汤的料，点的就是它。 */
function wisher(s) {
  s.stats.served = 5;
  s.clock = 12;
  s.inv.clam = 30;
  const c = R().spawn('traveler');
  run(60, () => c.state === 'wait');
  return c;
}

test('接待满 5 位后，下一位旅客必定点名；之前不会', () => {
  const early = start();
  early.inv.crucian = 9;
  early.stats.served = 4;
  assert.equal(seated().special, false);
  const s = start();
  const log = record('wish:new');
  const c = wisher(s);
  assert.equal(c.want, 'clam_soup');
  assert.equal(c.special, true);
  assert.equal(c.order, null);
  assert.equal(c.patienceMax, 90);
  assert.equal(log[0].p.id, 'clam_soup');
  assert.equal(s.flags.wished, true);
});

test('同时只有一位点名；小馆大了可以有两位', () => {
  const s = start();
  assert.equal(wisher(s).special, true);
  s.flags.wished = false;
  assert.equal(seated().special, false);
  s.buildings.restaurant = 4;
  G.Map.refresh(G.map, s);
  s.flags.wished = false;
  assert.equal(seated().special, true);
  G.customers.length = 0;
});

test('点名的菜做好了归他，付双倍', () => {
  const s = start();
  s.inv.crucian = 9;
  const other = seated('traveler', { ask: 'grilled_fish' });
  const c = wisher(s);
  s.dishes.clam_soup = 1;
  run(0.1);
  assert.equal(c.order, 'clam_soup');
  assert.equal(other.order, null);
  serveWith(helper(), c);
  assert.equal(c.paid.price, 40);
  assert.ok(s.glow > 0);
});

test('点名的没等到就走：不扣口碑，不算流失，连击也不断', () => {
  const s = start();
  const c = wisher(s);
  G.Glow.combo = 3; G.Glow.comboT = 99;
  const log = record('customer:left');
  run(95, () => c.state === 'leave');
  assert.equal(log[0].p.reason, 'wish');
  assert.equal(s.rep, 30);
  assert.equal(s.stats.lostToday, 0);
  assert.equal(G.Glow.combo, 3);
});

test('点得到点名的客人；有求必应付三倍，点菜日再多一倍', () => {
  const s = start();
  const c = wisher(s);
  assert.equal(R().pick(c.actor.x, c.actor.y - 30), c);
  s.perks.wish = 1;
  s.dishes.clam_soup = 1;
  run(0.1);
  serveWith(helper(), c);
  assert.equal(c.paid.price, 60);
  G.fish.length = 0;
  const t = start();
  const d = wisher(t);
  t.daily.plan = 'wish';
  t.dishes.clam_soup = 1;
  run(0.1);
  serveWith(helper(), d);
  assert.equal(d.paid.price, 60);
});

// ---------- 各式客人 ----------

test('急性子：20 秒耐心，小费三倍；等走了只扣 1 点口碑', () => {
  const s = start();
  s.dishes.tuna_bowl = 2;
  const c = seated('traveler', { mood: 'rush' });
  assert.equal(c.patienceMax, 20);
  serveWith(helper(), c);
  const plain = Math.round(170 * G.CUSTOMER.tip * (c.patience / c.patienceMax));
  assert.ok(Math.abs(c.paid.tip - plain * 3) <= 3, `${c.paid.tip} ≈ ${plain * 3}`);
  s.rep = 30;
  const d = seated('traveler', { mood: 'rush' });
  run(25, () => d.state === 'leave');
  assert.equal(s.rep, 29);
});

test('大胃王：连点三道，每道都付钱，最后算一位客人', () => {
  const s = start();
  s.dishes.grilled_fish = 5;
  const c = seated('traveler', { mood: 'big' });
  const h = helper();
  for (let i = 0; i < 3; i++) {
    assert.equal(c.order, 'grilled_fish');
    assert.equal(s.stats.served, 0);
    serveWith(h, c);
    run(10, () => c.state !== 'eat');
  }
  assert.equal(c.state, 'leave');
  assert.equal(s.stats.served, 1);
  assert.equal(s.dishes.grilled_fish, 2);
  assert.ok(s.coins >= 30 + 48);
});

test('大胃王吃过一道以后没货了，等一会儿满意地走，不扣口碑', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = seated('traveler', { mood: 'big' });
  serveWith(helper(), c);
  s.rep = 30;
  run(80, () => c.state === 'leave');
  assert.equal(s.rep, 30);
  assert.equal(s.stats.served, 1);
  assert.equal(s.stats.lost, 0);
});

test('美食家：专挑完美的菜，付双倍，口碑多涨 2；普通菜照常付', () => {
  const s = start();
  s.dishes.tuna_bowl = 3; s.dishes.grilled_fish = 1; s.fine.grilled_fish = 1;
  const c = seated('traveler', { mood: 'critic' });
  assert.equal(c.order, 'grilled_fish');
  serveWith(helper(), c);
  assert.equal(c.paid.price, 32);
  assert.equal(s.rep, 33);
  const d = seated('traveler', { mood: 'critic' });
  serveWith(helper(), d);
  assert.equal(d.paid.price, 170);
});

test('特别的客人接待够数才出现；食评日美食家常来', () => {
  const s = start();
  const tally = () => {
    const n = { '': 0, rush: 0, big: 0, critic: 0 };
    for (let i = 0; i < 2000; i++) n[R().pickMood(s)]++;
    return n;
  };
  assert.deepEqual(tally(), { '': 2000, rush: 0, big: 0, critic: 0 });
  s.stats.served = 12;
  let n = tally();
  assert.ok(n.rush > 100 && !n.big && !n.critic);
  s.stats.served = 30;
  n = tally();
  const share = (2000 - n['']) / 2000;
  assert.ok(share > 0.18 && share < 0.26, `占 ${share}`);
  s.stats.served = 0;
  s.daily.plan = 'critic';
  assert.ok(tally().critic > 600);
});

// ---------- 锦囊 ----------

test('双手端菜：一趟端两份', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  const a = seated(), b = seated();
  const h = helper();
  h.second = () => R().waiting()[0] || null;
  const log = record('serve:pickup', 'customer:served');
  assert.equal(serveWith(h, a), 'done');
  assert.equal(a.state, 'eat');
  assert.equal(b.state, 'eat');
  assert.deepEqual(log.map((e) => e.evt), ['serve:pickup', 'customer:served', 'customer:served']);
  assert.equal(h.carry, null);
  assert.equal(h.carry2, null);
});

test('端着两份时中断：两位客人都放开，别人可以接手', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  const a = seated(), b = seated();
  const h = helper();
  h.second = () => R().waiting()[0] || null;
  R().startServe(h, a);
  for (let t = 0; t < 30 && !h.carry; t += DT) { G.Actor.update(h, G.map, DT); R().updateServe(h, G.map, DT); }
  assert.equal(b.server, h);
  R().cancelServe(h);
  assert.deepEqual([a.server, b.server, a.carried, b.carried], [null, null, false, false]);
  assert.equal(h.carry2, null);
});

test('迎客茶、住下来的猫让客人更有耐心', () => {
  const s = start();
  s.dishes.grilled_fish = 2;
  s.perks.tea = 1;
  assert.ok(Math.abs(seated().patienceMax - 45 * 1.3) < 1e-9);
  s.cat.home = true;
  assert.ok(Math.abs(seated().patienceMax - 45 * 1.3 * 1.1) < 1e-9);
});

test('夜猫子：18 点以后小费翻倍；鲜字诀：当天的鲜鱼小费更多', () => {
  const tip = (perk, clock) => {
    const s = start();
    s.clock = clock;
    if (perk) s.perks[perk] = 1;
    s.dishes.tuna_bowl = 1;
    s.daily.premium.tuna_bowl = 1;
    const c = seated();
    c.patience = c.patienceMax;
    serveWith(helper(), c);
    return c.paid.tip;
  };
  const day = tip('', 12);
  assert.ok(Math.abs(tip('night', 17) - day) <= 1);
  assert.ok(Math.abs(tip('night', 19) - day * 2) <= 2);
  assert.equal(tip('fresh', 12) - day, 34);
});

test('呼朋唤友：大约两成客人会再带一位来', () => {
  const s = start({ restaurant: 6 });
  s.clock = 12;
  R().setOpen(s, true);
  const count = () => { let n = 0; s.dishes.grilled_fish = 9999; for (let i = 0; i < 500; i++) { G.customers.length = 0; R().init(G.map, s); const log = record('customer:arrive'); run(5); n += log.length; } return n; };
  const alone = count();
  s.perks.friends = 1;
  const more = count();
  assert.ok(more > alone * 1.08 && more < alone * 1.35, `${alone} → ${more}`);
});

// ---------- 在外头、在楼上：店里什么情形 ----------

test('店里的情形一句话：没人等是空的；有人等说几位、最急的还剩几成；做好了的先说', () => {
  const s = start({ stove: 2 });
  assert.equal(R().brief(), null);
  const a = seated('traveler', { easy: true }), b = seated('traveler', { easy: true });
  for (const c of [a, b]) Object.assign(c, { order: '', want: 'grilled_fish', hint: '', server: null });
  a.patience = a.patienceMax * 0.3;
  b.patience = b.patienceMax * 0.8;
  let q = R().brief();
  assert.equal(q.n, 2);
  assert.equal(q.ready, false);
  assert.equal(q.icon, 'grilled_fish');
  assert.ok(Math.abs(q.left - 0.3) < 1e-6);
  b.order = 'fish_soup';
  q = R().brief();
  assert.equal(q.ready, true);
  assert.equal(q.n, 1, '说的是做好了的有几份');
  assert.equal(q.icon, 'fish_soup');
  assert.ok(Math.abs(q.left - 0.3) < 1e-6, '最急的那位照样算');
  b.server = {};
  a.server = {};
  assert.equal(R().brief(), null, '有人去端了就不用说');
});
