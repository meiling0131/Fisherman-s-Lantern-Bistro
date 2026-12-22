'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const H = () => G.Hours;
const R = () => G.Restaurant;

/** 开一局，灶边有料；clock 是几点，day 是第几天。 */
function start(clock, day, inv) {
  const s = fresh(1);
  s.day = day || 3;
  s.daily = G.newDaily(s.day);
  s.clock = clock;
  s.stats.served = 1;
  Object.assign(s.inv, inv || { crucian: 30 });
  G.Sim.init(s);
  return s;
}
/** 给店里配上帮手：jobs 是岗位名。 */
function staff(s, ...jobs) {
  s.buildings.house1 = 3;
  G.Residents.sync(s);
  jobs.forEach((job, i) => { s.residents[i].job = job; });
}
const put = (x, y) => G.Actor.place(G.player, x, y);
const far = () => put(40, 5);
const home = () => put(23, 14);
/** 推进整个游戏。 */
function play(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return t; }
  return seconds;
}
/** 关掉自然客流，只看手动放进来的。 */
function quiet(fn) {
  const rate = R().arrivalRate;
  R().arrivalRate = () => 0;
  try { return fn(); } finally { R().arrivalRate = rate; }
}

// ---------- 有没有人看店 ----------

test('老板在不在店附近：小馆往外 6 格以内都算', () => {
  start(12);
  home();
  assert.equal(H().near(), true);
  put(13, 13);
  assert.equal(H().near(), true, '收鱼笼的地方');
  put(24, 24);
  assert.equal(H().near(), true);
  far();
  assert.equal(H().near(), false);
});

test('谁能下厨、谁能招呼客人：老板在，或者有人上那个班', () => {
  const s = start(12);
  home();
  assert.deepEqual([H().canCook(s), H().canServe(s)], [true, true]);
  far();
  assert.deepEqual([H().canCook(s), H().canServe(s)], [false, false]);
  staff(s, 'chef');
  assert.deepEqual([H().canCook(s), H().canServe(s)], [true, false]);
  staff(s, 'waiter');
  assert.deepEqual([H().canCook(s), H().canServe(s)], [false, true]);
});

test('老板走远了、又没有服务员：新客人先不进门，也不扣口碑；回来就有人来', () => {
  const s = start(12);
  far();
  R().setOpen(s, true);
  const log = record('customer:arrive', 'boss:away');
  play(12);
  assert.deepEqual(log.map((e) => e.evt), ['boss:away'], '走远 5 秒以后说一声，只说一次');
  assert.equal(s.rep, 30);
  home();
  play(25, () => log.length > 1);
  assert.equal(log[1].evt, 'customer:arrive');
});

test('有服务员、没厨师，老板走远了：客人只点台上现成的', () => {
  const s = start(12, 3, { crab: 20 });
  staff(s, 'waiter');
  far();
  assert.deepEqual(G.Orders.list(s), []);
  s.dishes.grilled_fish = 2;
  assert.deepEqual(G.Orders.list(s), ['grilled_fish']);
  home();
  assert.deepEqual(G.Orders.list(s), ['grilled_fish', 'steamed_crab']);
});

test('点完菜老板走开了，单子还在，不会逼客人改点', () => {
  const s = start(12);
  home();
  const c = R().spawn('traveler', { ask: 'grilled_fish' });
  quiet(() => play(30, () => c.state === 'wait'));
  far();
  quiet(() => play(6));
  assert.deepEqual([c.want, c.stage], ['grilled_fish', 'todo']);
});

// ---------- 收市 ----------

test('14 点、21 点自动收市，各一次；再开门就不再收', () => {
  for (const [at, key] of [[14, 'lunch'], [21, 'dinner']]) quiet(() => {
    const s = start(at - 0.05);
    R().setOpen(s, true);
    const log = record('shift:close');
    play(3);
    assert.equal(s.open, false, `${at} 点收市`);
    assert.deepEqual(log.map((e) => e.p.key), [key]);
    R().setOpen(s, true);
    play(3);
    assert.equal(s.open, true, '自己再开的门，不替他关');
  });
});

test('有服务员看店，到点不收市', () => quiet(() => {
  const s = start(13.95);
  staff(s, 'waiter');
  R().setOpen(s, true);
  play(3);
  assert.equal(s.open, true);
}));

test('渔火正亮着先不收，等它灭了再收', () => quiet(() => {
  const s = start(13.95);
  s.glow = 100;
  R().setOpen(s, true);
  G.Glow.light(s);
  play(10);
  assert.equal(s.open, true);
  play(20);
  assert.equal(s.open, false);
}));

test('收市以后，店里的客人照样招待完；最后一位走了报一声', () => quiet(() => {
  const s = start(13.9);
  home();
  R().setOpen(s, true);
  s.dishes.grilled_fish = 1;
  const c = R().spawn('traveler');
  const log = record('shift:end');
  play(4);
  assert.equal(s.open, false);
  assert.equal(c.state === 'leave', false);
  play(30, () => c.order);
  G.Sim.order(c);
  play(30, () => log.length);
  assert.equal(log.length, 1);
  const p = log[0].p;
  assert.deepEqual([p.key, p.n, p.lost, p.full], ['lunch', 1, 0, false]);
  assert.equal(p.earned, s.stats.earnedToday);
}));

test('一市接待满 5 位、一位都没怠慢：灯笼多添 15 点渔火', () => {
  const s = start(12);
  R().setOpen(s, true);
  s.stats.servedToday = 5;
  const log = record('shift:end');
  R().setOpen(s, false);
  play(0.2);
  assert.equal(log[0].p.full, true);
  assert.equal(s.glow, 15);
  R().setOpen(s, true);
  s.stats.servedToday = 11; s.stats.lostToday = 1;
  R().setOpen(s, false);
  play(0.2);
  assert.deepEqual([log[1].p.n, log[1].p.full], [6, false]);
  assert.equal(s.glow, 15);
});

test('没接到客人就关门，不报', () => {
  const s = start(9);
  const log = record('shift:end');
  R().setOpen(s, true);
  R().setOpen(s, false);
  play(0.5);
  assert.equal(log.length, 0);
});

// ---------- 第 1 天试营业 ----------

test('第 1 天早上试营业：来满 3 位就不再来人，都走了自动收牌', () => {
  const s = start(8, 1);
  home();
  R().setOpen(s, true);
  const log = record('customer:arrive', 'shift:end');
  s.dishes.grilled_fish = 3;
  play(80, () => { const c = R().waiting()[0]; if (c && !G.player.serve) G.Sim.order(c); return !s.open; });
  assert.equal(log.filter((e) => e.evt === 'customer:arrive').length, 3);
  assert.equal(s.open, false);
  play(1);
  const end = log.find((e) => e.evt === 'shift:end').p;
  assert.deepEqual([end.key, end.n], ['trial', 3]);
  assert.ok(s.clock < 10.4, `${s.clock.toFixed(1)} 点收的牌`);
});

test('试营业里料用完了：来过人就收牌', () => {
  const s = start(8, 1, { crucian: 1 });
  home();
  R().setOpen(s, true);
  play(60, () => { const t = G.Orders.next(s); if (t) G.Cooking.wok(s, t.id, 1, 1); const c = R().waiting()[0]; if (c && !G.player.serve) G.Sim.order(c); return !s.open; });
  assert.equal(s.open, false);
  assert.equal(s.stats.served, 2);
});

test('试营业只有一场；10.4 点以后、第 2 天都不算', () => {
  const s = start(8, 1);
  assert.equal(H().trial(s), true);
  s.daily.fired.trial = 1;
  assert.equal(H().trial(s), false);
  const t = start(10.5, 1);
  assert.equal(H().trial(t), false);
  assert.equal(H().trial(start(8, 2)), false);
});

// ---------- 快到饭点 ----------

test('快到饭点还没开门：说得出是哪一市；开着门、收过市、别的钟点都不说', () => {
  const at = (clock, fn) => { const s = start(clock); if (fn) fn(s); return H().due(s); };
  assert.equal(at(10), '');
  assert.equal(at(10.5), 'lunch');
  assert.equal(at(12), 'lunch');
  assert.equal(at(12, (s) => R().setOpen(s, true)), '');
  assert.equal(at(14.5), '');
  assert.equal(at(16.5), 'dinner');
  assert.equal(at(20.9), 'dinner');
  assert.equal(at(21.1), '');
});

test('现在是不是饭点', () => {
  const s = start(12);
  assert.deepEqual([10, 11, 13.9, 14, 16.9, 17, 21].map((t) => { s.clock = t; return H().meal(s); }), ['', 'lunch', 'lunch', '', '', 'dinner', '']);
});

test('存档里店是开着的：读进来接着算这一场，到点照样收市', () => quiet(() => {
  const s = start(13.9);
  s.open = true;
  G.Sim.init(s);
  home();
  const log = record('shift:close', 'shift:end');
  R().spawn('traveler', { ask: 'grilled_fish', from: G.map.restaurant.door[0] });
  play(12, () => !s.open);
  assert.equal(s.open, false);
  assert.deepEqual(log.map((e) => e.evt), ['shift:close']);
}));

test('客人刚坐下还在想，料正好够他们：不催着出门补料；都端上了、料也空了才催', () => quiet(() => {
  const s = start(12, 3, { crucian: 3 });
  home();
  R().setOpen(s, true);
  s.trap = { hauls: 1, t: 0, fish: {} };
  s.pot.line = 0;
  const three = [1, 2, 3].map(() => R().spawn('traveler', { from: G.map.restaurant.door[0], ask: 'grilled_fish' }));
  play(6, () => three.every((c) => c.state === 'decide'));
  s.trap.fish = {};                                         // 等的工夫里又钻进来几条
  assert.equal(G.Orders.room(s), 0);
  assert.equal(G.Sim.needed(), true);
  assert.equal(G.Sim.restock(), null);
  s.trap.fish = { shrimp: 4 };
  assert.equal(G.Sim.restock().label, '收鱼笼', '鱼笼就在店边上，去一趟不耽误');
  s.trap.fish = {};
  for (const c of three) Object.assign(c, { state: 'eat', t: 99 });
  s.inv.crucian = 0;
  assert.equal(G.Sim.needed(), false);
  assert.equal(G.Sim.restock().label, '抓鱼');
  assert.equal(G.Sim.hosting(), true, '客人还在吃，别的差事先不提');
  staff(s, 'waiter', 'chef');
  assert.equal(G.Sim.hosting(), false, '雇齐了人就走得开');
}));

test('菜正在灶上：不催着出门；料被用光、客人干等着，才催', () => quiet(() => {
  const s = start(12, 3, { crucian: 1 });
  home();
  R().setOpen(s, true);
  s.trap = { hauls: 1, t: 0, fish: {} };
  s.pot.line = 0;
  const c = R().spawn('traveler', { from: G.map.restaurant.door[0], ask: 'grilled_fish' });
  play(8, () => c.want);
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  play(0.2);
  assert.equal(c.stage, 'cooking');
  s.trap.fish = {};
  assert.equal(G.Sim.restock(), null);
  s.stove.slots = s.stove.slots.map(() => null);
  s.stove.queue = [];
  play(0.2);
  assert.equal(c.stage, 'lack');
  s.trap.fish = {};
  assert.equal(G.Sim.restock().label, '抓鱼');
}));
