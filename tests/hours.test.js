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

// ---------- 几点开几点收 ----------

test('午市 11 点到 14 点，晚市 17 点到 22 点；早市、夜宵的日子钟点跟着变', () => {
  const s = start(12), list = () => H().of(s).map((m) => [m.key, m.name, m.from, m.to]);
  assert.deepEqual(list(), [['lunch', '午市', 11, 14], ['dinner', '晚市', 17, 22]]);
  s.daily.early = 1; s.daily.late = 1.5;
  assert.deepEqual(list(), [['lunch', '午市', 10, 14], ['dinner', '晚市', 17, 23.5]]);
  assert.deepEqual(H().MEALS.map((m) => [m.from, m.to]), [[11, 14], [17, 22]], '平常的钟点不动');
  const meal = (t) => { s.clock = t; return H().meal(s); };
  assert.deepEqual([9.9, 10, 13.9, 14, 16.9, 17, 22, 23.5].map(meal), ['', 'lunch', 'lunch', '', '', 'dinner', 'dinner', '']);
  s.daily.early = s.daily.late = 0;
  assert.deepEqual([10, 11, 21, 22].map(meal), ['', 'lunch', 'dinner', '']);
});

test('下一市是哪一市、几点、还有多久；正开着的不算，过了晚市就是明天', () => {
  const s = start(9), next = (t) => { s.clock = t; const q = H().next(s); return [q.key, q.name, q.at, q.day, q.left]; };
  assert.deepEqual(next(9), ['lunch', '午市', 11, 3, 2]);
  assert.deepEqual(next(12), ['dinner', '晚市', 17, 3, 5]);
  assert.deepEqual(next(22), ['lunch', '午市', 11, 4, 13]);
  s.daily.early = 1;
  assert.deepEqual(next(9), ['lunch', '午市', 10, 3, 1]);
  assert.deepEqual(next(22), ['lunch', '午市', 11, 4, 13], '早市只管今天');
});

test('到点自己开门、到点自己收：一个人不雇是这样，雇齐了也是这样', () => quiet(() => {
  for (const jobs of [[], ['waiter'], ['chef', 'waiter']]) {
    const s = start(10.9);
    staff(s, ...jobs);
    home();
    const log = record('shift:open', 'shift:close');
    play(2.5);
    assert.equal(s.open, false, '还没到点');
    play(2);
    assert.equal(s.open, true);
    s.clock = 13.95;
    play(3);
    assert.equal(s.open, false);
    s.clock = 16.95;
    play(3);
    assert.equal(s.open, true);
    s.clock = 21.95;
    play(3);
    assert.equal(s.open, false);
    play(5);
    assert.equal(s.open, false);
    assert.deepEqual(log.map((e) => [e.evt, e.p.key]), [['shift:open', 'lunch'], ['shift:close', 'lunch'], ['shift:open', 'dinner'], ['shift:close', 'dinner']]);
  }
}));

test('早开、晚收的日子，照今天的钟点来', () => quiet(() => {
  const s = start(9.95);
  s.daily.early = 1; s.daily.late = 1;
  play(3);
  assert.equal(s.open, true, '10 点就开');
  s.clock = 22.1;
  play(1);
  assert.equal(s.open, true, '22 点还不收');
  s.clock = 22.95;
  play(3);
  assert.equal(s.open, false);
}));

test('收了晚市才得了夜宵的签：接着开，到新的钟点照样收', () => quiet(() => {
  const s = start(21.98);
  play(3);
  assert.equal(s.open, false);
  s.daily.late = 1;
  play(0.2);
  assert.equal(s.open, true);
  s.clock = 22.98;
  play(3);
  assert.equal(s.open, false);
}));

test('人在河边也照开，只是没人照应，客人先不进门；说一声', () => {
  const s = start(10.95);
  far();
  const log = record('shift:open', 'customer:arrive', 'boss:away');
  play(15);
  assert.equal(s.open, true);
  assert.deepEqual(log.map((e) => e.evt), ['shift:open'], '开门那句已经叫她回来了，不再说一遍');
  assert.equal(log[0].p.away, true);
  staff(s, 'waiter');
  s.clock = 16.95;
  R().setOpen(s, false);
  play(3);
  assert.equal(log.filter((e) => e.evt === 'shift:open')[1].p.away, false, '有人看店');
});

test('自己提早收了牌：这一市不再自己开，能再开，到点照样收；下一市照开', () => quiet(() => {
  const s = start(11.5);
  home();
  play(0.2);
  assert.equal(s.open, true);
  G.Sim.toggleOpen();
  assert.equal(s.open, false);
  play(5);
  assert.equal(s.open, false, '是她自己的意思');
  G.Sim.toggleOpen();
  assert.equal(s.open, true);
  s.clock = 13.95;
  play(3);
  assert.equal(s.open, false);
  s.clock = 16.95;
  play(3);
  assert.equal(s.open, true);
  G.Sim.toggleOpen();
  s.clock = 18;
  play(3);
  assert.equal(s.open, false);
}));

test('关门的钟点开不了门：弹出牌子，说几点开', () => {
  for (const clock of [9, 15, 22.5]) {
    const s = start(clock);
    home();
    const log = record('ui:open', 'open:changed');
    G.Sim.toggleOpen();
    G.Sim.door();
    assert.equal(s.open, false);
    assert.deepEqual(log.map((e) => [e.evt, e.p.panel]), [['ui:open', 'door'], ['ui:open', 'door']]);
  }
});

test('底下的按钮、门口的招牌都是翻开牌子看；开门收牌在牌子上点', () => {
  const s = start(12), sign = G.map.objects.find((o) => o.act === 'sign');
  put(sign.x, sign.y + 1);
  play(0.1);
  assert.equal(s.open, true);
  const log = record('ui:open');
  assert.equal(G.Sim.door(), 'panel');
  G.Sim.tap(sign.x * 16 + 8, sign.y * 16 + 4);
  play(4, () => log.length > 1);
  assert.deepEqual(log.map((e) => e.p.panel), ['door', 'door']);
  assert.equal(s.open, true, '手滑也不会关了门');
});

test('开着门存的档：读进来是关着的，到了饭点自己再开；自己收了牌的不开', () => quiet(() => {
  const s = start(12);
  home();
  play(0.2);
  let back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.equal(back.open, false);
  G.Sim.init(back);
  home();
  const log = record('shift:open');
  play(0.2);
  assert.equal(back.open, true);
  assert.equal(log.length, 0, '这一市开门的话已经说过了');
  G.Sim.toggleOpen();
  back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(back);
  home();
  play(0.2);
  assert.equal(back.open, false);
}));

test('老存档在关门的钟点还开着门：读进来悄悄收了牌', () => {
  const s = start(15.5);
  s.open = true;
  const log = record('open:changed', 'shift:close', 'shift:end', 'toast');
  G.Sim.init(s);
  assert.equal(s.open, false);
  play(1);
  assert.deepEqual(log, []);
});

test('他回来那天：午市照开，晚市不自己开；她要开也行', () => quiet(() => {
  const s = start(10.98);
  s.tale.from = 1;
  s.day = 24;
  home();
  play(3);
  assert.equal(s.open, true);
  s.clock = 13.98;
  play(3);
  s.clock = 16.98;
  play(3);
  assert.equal(s.open, false);
  assert.equal(H().due(s), '');
  G.Sim.toggleOpen();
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

// ---------- 第 1 天早上试菜 ----------

test('第 1 天早上试菜：来满 3 位就不再来人，都走了自动收牌', () => {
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

test('试菜过了 10.4 点还没完：照样只来三位，吃完收牌', () => {
  const s = start(10.3, 1);
  home();
  G.Sim.toggleOpen();
  assert.equal(s.open, true);
  const log = record('customer:arrive', 'shift:end');
  s.dishes.grilled_fish = 5;
  play(18, () => { const c = R().waiting()[0]; if (c && !G.player.serve) G.Sim.order(c); return s.clock >= 10.95 || !s.open; });
  assert.ok(log.filter((e) => e.evt === 'customer:arrive').length <= 3);
  assert.equal(H().canOpen(s), false, '收了就等 11 点');
});

test('试菜拖到 11 点：直接接上午市，不再只来三位', () => {
  const s = start(10.35, 1);
  home();
  G.Sim.toggleOpen();
  s.dishes.grilled_fish = 9;
  s.clock = 10.98;
  const log = record('shift:open', 'shift:close', 'customer:arrive');
  play(30, () => { const c = R().waiting()[0]; if (c && !G.player.serve) G.Sim.order(c); });
  assert.equal(s.open, true);
  assert.deepEqual(log.filter((e) => e.evt !== 'customer:arrive').map((e) => [e.evt, e.p.key]), [['shift:open', 'lunch']]);
  assert.ok(log.filter((e) => e.evt === 'customer:arrive').length > 3);
});

test('试菜错过了：到 11 点午市照样开门', () => quiet(() => {
  const s = start(10.98, 1);
  home();
  assert.equal(H().canOpen(s), false);
  play(3);
  assert.equal(s.open, true);
}));

test('试菜的时候料用完了：来过人就收牌', () => {
  const s = start(8, 1, { crucian: 1 });
  home();
  R().setOpen(s, true);
  play(60, () => { const t = G.Orders.next(s); if (t) G.Cooking.wok(s, t.id, 1, 1); const c = R().waiting()[0]; if (c && !G.player.serve) G.Sim.order(c); return !s.open; });
  assert.equal(s.open, false);
  assert.equal(s.stats.served, 2);
});

test('试菜只有一场；10.4 点以后、第 2 天都不算', () => {
  const s = start(8, 1);
  assert.equal(H().trial(s), true);
  s.daily.fired.trial = 1;
  assert.equal(H().trial(s), false);
  const t = start(10.5, 1);
  assert.equal(H().trial(t), false);
  assert.equal(H().trial(start(8, 2)), false);
});

// ---------- 快到饭点 ----------

test('快开门了：前一个钟头说得出是哪一市，好备料；开着门、自己收了牌、晚市过了都不说', () => {
  const at = (clock, fn) => { const s = start(clock); if (fn) fn(s); return H().due(s); };
  assert.equal(at(9.9), '');
  assert.equal(at(10.1), 'lunch');
  assert.equal(at(10.9), 'lunch');
  assert.equal(at(12, (s) => R().setOpen(s, true)), '');
  assert.equal(at(12, (s) => { R().setOpen(s, true); R().setOpen(s, false); }), '', '自己收了牌，不催');
  assert.equal(at(14.5), '');
  assert.equal(at(16.1), 'dinner');
  assert.equal(at(22.1), '');
  assert.equal(at(9.1, (s) => { s.daily.early = 1; }), 'lunch');
});

test('门口的牌子怎么写', () => {
  const at = (clock, fn, day) => { const s = start(clock, day); if (fn) fn(s); return H().say(s); };
  const open = (s) => R().setOpen(s, true);
  assert.equal(at(9), '打烊 · 11 点开门');
  assert.equal(at(12.02, open), '午市 · 还有 2 小时');
  assert.equal(at(12.6, open), '午市 · 还有 1.5 小时');
  assert.equal(at(13.6, open), '午市 · 还有 30 分钟');
  assert.equal(at(13.97, open), '午市 · 还有 10 分钟');
  assert.equal(at(14, (s) => { s.clock = 13.9; open(s); s.glow = 100; G.Glow.light(s); s.clock = 14.1; }), '渔火灭了就收');
  assert.equal(at(15), '打烊 · 17 点开门');
  assert.equal(at(18, (s) => { open(s); R().setOpen(s, false); }), '收了牌 · 还能再开');
  assert.equal(at(22.5), '打烊 · 明天 11 点开门');
  assert.equal(at(7, null, 1), '试菜 · 等三位街坊');
  assert.equal(at(7, open, 1), '试菜 · 等三位街坊');
  assert.equal(at(18, (s) => { s.tale.from = 1; s.day = 24; }), '今晚不开门');
});

test('底下那个按钮地方小，写得短', () => {
  const at = (clock, fn, day) => { const s = start(clock, day); if (fn) fn(s); return H().short(s); };
  const open = (s) => R().setOpen(s, true);
  assert.equal(at(7, null, 1), '试菜');
  assert.equal(at(9), '11 点开');
  assert.equal(at(9, (s) => { s.daily.early = 1; }), '10 点开');
  assert.equal(at(12, open), '营业中');
  assert.equal(at(12, (s) => { open(s); R().setOpen(s, false); }), '收了牌');
  assert.equal(at(15), '17 点开');
  assert.equal(at(22.5), '打烊了');
  assert.equal(at(18, (s) => { s.tale.from = 1; s.day = 24; }), '今晚不开');
});

test('到了收市的钟点，灶上、桌上的都招待完：厨师接着做客人点了的，不再备菜', () => quiet(() => {
  const s = start(13.98, 3, { crucian: 30 });
  staff(s, 'chef', 'waiter');
  far();
  R().setOpen(s, true);
  const c = R().spawn('traveler', { ask: 'grilled_fish', from: G.map.restaurant.door[0] });
  s.dishes = {};
  play(4);
  assert.equal(s.open, false);
  play(40, () => c.state === 'leave');
  assert.ok(c.paid, '收了市，这一位也吃上了');
  play(5);
  const left = s.inv.crucian;
  play(20);
  assert.equal(s.inv.crucian, left, '打了烊不再备菜');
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
