'use strict';
// 二楼客栈：上楼下楼、客房、住客、小二；人在哪儿就露出哪一层。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, HOUR = G.SEC_PER_HOUR, STEP = 1 / 20;

function begin(levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 4, stove: 3, inn: 1 }, levels || {});
  s.day = 5;
  G.Sim.init(s);
  s.clock = 12;
  G.Restaurant.arrivalRate = () => 0;
  return s;
}
const rate = G.Restaurant.arrivalRate;
test.afterEach(() => { G.Restaurant.arrivalRate = rate; });
const run = (sec) => { for (let i = 0; i < sec / STEP; i++) G.Sim.update(STEP); };
const tile = (a) => [Math.floor(a.x / T), Math.floor(a.y / T)];
const up = () => { G.Actor.place(G.player, 24, 13); G.Inn.up(G.player); };
/** 直接让第 i 间住上人。 */
function lodge(s, i, more) { Object.assign(s.inn.rooms[i], { st: 'in', seed: 7 + i }, more); G.Inn.init(G.map, s); }

// ---------- 上楼下楼 ----------

test('没盖客栈：没有楼梯，状态和新存档一样', () => {
  const s = begin({ inn: 0 });
  assert.ok(!G.map.objects.some((o) => o.act === 'stairs'));
  run(2);
  assert.deepEqual(s.inn, G.newState().inn);
  assert.ok(G.isBlank(G.newState()));
});

test('客栈要小馆 4 级才能盖，一级比一级房多、价高', () => {
  const s = fresh();
  s.buildings.restaurant = 3;
  assert.ok(G.Building.canUpgrade(s, 'inn').reasons.some((r) => r.text === '要先把小馆升到 4 级'));
  const d = G.BUILDINGS.inn;
  for (let i = 2; i <= d.max; i++) assert.ok(d.rooms[i] >= d.rooms[i - 1] && d.price[i] > d.price[i - 1]);
  assert.equal(d.rooms[d.max], 5);
});

test('一楼后墙有楼梯，走得到；走上去就到了二楼', () => {
  begin();
  const st = G.map.objects.find((o) => o.act === 'stairs');
  assert.ok(st);
  const p = G.player;
  G.Actor.place(p, 24, 16);
  G.Sim.visit(st);
  run(3);
  assert.equal(p.floor, 2);
  assert.ok(G.Map.walkable(G.Inn.map, ...tile(p)), '站在二楼走得动的地方');
});

test('推摇杆往楼梯上走，自己就上去了；在二楼推着往楼梯走，自己就下来', () => {
  begin();
  const p = G.player;
  G.Actor.place(p, 24, 14);
  G.Sim.steer(0, -1);
  run(1);
  G.Sim.steer(0, 0);
  assert.equal(p.floor, 2);
  G.Actor.place(p, 24, 15);
  G.Sim.steer(0, -1);
  run(1);
  G.Sim.steer(0, 0);
  assert.equal(p.floor, 1);
  assert.deepEqual(tile(p), [24, 13]);
});

test('端着菜路过楼梯口不会被带上楼', () => {
  const s = begin();
  s.dishes.grilled_fish = 1;
  const p = G.player;
  p.serve = { fake: 1 };
  G.Actor.place(p, 24, 12);
  G.Inn.update(STEP, s);
  assert.notEqual(p.floor, 2);
});

test('二楼：开了的客房都走得进去，没开的进不去；墙走不过去', () => {
  for (const lv of [1, 2, 3, 4]) {
    begin({ inn: lv, restaurant: 6 });
    const map = G.Inn.map, n = G.BUILDINGS.inn.rooms[lv];
    G.Inn.ROOMS.forEach((r, i) => assert.equal(!!G.Path.find(map, 24, 14, r.at[0], r.at[1]), i < n, `${lv} 级第 ${i} 间`));
    for (const [x, y] of [[17, 15], [30, 15], [24, 11], [24, 20], [21, 13]]) assert.equal(G.Map.walkable(map, x, y), false, `(${x},${y})`);
  }
});

test('人在外头是「整栋楼」，进门是「一楼」，上楼是「二楼」；露天小摊一直露着', () => {
  const s = begin(), p = G.player;
  G.Actor.place(p, 24, 22); assert.equal(G.Sim.where(), 'out');
  G.Actor.place(p, 13, 14); assert.equal(G.Sim.where(), 'out');
  G.Actor.place(p, 23, 20); assert.equal(G.Sim.where(), 'one');
  G.Actor.place(p, 20, 15); assert.equal(G.Sim.where(), 'one');
  up(); assert.equal(G.Sim.where(), 'two');
  G.Inn.down(p); assert.equal(G.Sim.where(), 'one');
  G.Actor.place(p, 24, 22);
  s.settings.roof = false;
  assert.equal(G.Sim.where(), 'one', '设置里选了一直露着一楼');
  s.settings.roof = true;
  s.buildings.restaurant = 2; s.buildings.inn = 0;
  G.Map.refresh(G.map, s);
  assert.equal(G.Sim.where(), 'one');
});

test('在外头点楼：走进店里；有做好的菜就直接去端', () => {
  const s = begin(), p = G.player;
  G.Actor.place(p, 24, 24);
  G.Sim.tap(20 * T, 14 * T);
  run(3);
  assert.equal(G.Sim.where(), 'one');
  G.Actor.place(p, 24, 24);
  G.Restaurant.setOpen(s, true);
  s.dishes.grilled_fish = 1;
  const c = G.Restaurant.spawn('traveler', { easy: true, from: { x: 24, y: 21 } });
  for (let i = 0; i < 400 && c.state !== 'wait'; i++) G.Sim.update(STEP);
  G.Actor.place(p, 24, 24);
  assert.equal(G.Sim.tap(20 * T, 14 * T), 'serve');
});

test('在二楼点楼外头：自己下楼走过去；要上菜也先下楼', () => {
  const s = begin(), p = G.player;
  up();
  G.Sim.tap(24 * T, 24 * T);
  run(5);
  assert.notEqual(p.floor, 2);
  assert.ok(p.y > 20 * T, '走到外头了');
  G.Restaurant.setOpen(s, true);
  s.dishes.grilled_fish = 1;
  const c = G.Restaurant.spawn('traveler', { easy: true, from: { x: 24, y: 21 } });
  for (let i = 0; i < 400 && c.state !== 'wait'; i++) G.Sim.update(STEP);
  up();
  G.Sim.serveAll();
  run(8);
  assert.notEqual(c.state, 'wait');
  assert.notEqual(p.floor, 2);
});

test('在二楼：动作键只管楼上的事，不会隔着楼板给楼下上菜', () => {
  const s = begin();
  s.dishes.grilled_fish = 1;
  G.Restaurant.setOpen(s, true);
  const c = G.Restaurant.spawn('traveler', { easy: true, from: { x: 24, y: 21 } });
  for (let i = 0; i < 400 && c.state !== 'wait'; i++) G.Sim.update(STEP);
  up();
  G.player.x = c.actor.x; G.player.y = c.actor.y;
  const n = G.Sim.near();
  assert.ok(!n || n.kind !== 'serve');
});

// ---------- 住客 ----------

test('傍晚五点以后有人来住店：从村口走进来，上楼，一间一位', () => {
  const s = begin({ inn: 3, restaurant: 5 });
  s.clock = 16;
  run(HOUR * 0.8);
  assert.ok(s.inn.rooms.every((r) => r.st === 'free') && !G.Inn.guests.length, '五点以前没人来');
  s.clock = 17;
  run(HOUR * 4.2);
  assert.deepEqual(s.inn.rooms.map((r) => r.st), ['in', 'in', 'in', 'in']);
  assert.equal(G.Inn.guests.filter((g) => g.actor.floor === 2).length, 4);
});

test('没收拾的房间不住人', () => {
  const s = begin();
  s.inn.rooms[0].st = 'dirty';
  s.clock = 17;
  run(HOUR * 4.2);
  assert.deepEqual(s.inn.rooms.map((r) => r.st), ['dirty', 'in']);
});

test('要热水：送到了房钱多两成半；没送到照样付房钱', () => {
  for (const kind of [true, false]) {
    const s = begin();
    lodge(s, 0, { ask: 'water' });
    if (kind) assert.equal(G.Inn.give(s, 0).ok, true);
    s.day++; s.clock = 6;
    const before = s.coins, log = record('inn:pay');
    run(HOUR * 3.2);
    assert.equal(s.coins - before, Math.round(500 * (kind ? 1.25 : 1)));
    assert.equal(log.length, 1);
    assert.equal(s.inn.rooms[0].st, 'dirty');
    assert.equal(s.inn.stays, 1);
    assert.equal(s.inn.notes.length, 1);
  }
});

test('要热菜：端一份现成的上去，按一倍半付钱；没有现成的就先等着，不怪罪', () => {
  const s = begin();
  lodge(s, 1, { ask: 'dish' });
  assert.deepEqual(G.Inn.give(s, 1), { ok: false, why: 'dish' });
  assert.equal(s.inn.rooms[1].ask, 'dish');
  s.dishes = { clam_soup: 1, grilled_fish: 2 };
  const before = s.coins, r = G.Inn.give(s, 1);
  assert.equal(r.ok, true);
  assert.equal(r.id, 'grilled_fish', '先端便宜的、多的');
  assert.equal(s.dishes.grilled_fish, 1);
  assert.equal(s.coins - before, Math.round(G.menuPrice(s, 'grilled_fish') * 1.5));
  assert.equal(s.inn.rooms[1].happy, 1);
});

test('住下以后多半会开口；十点半以后不吵你', () => {
  const s = begin({ inn: 4, restaurant: 5 }, 3);
  s.clock = 17;
  let asked = 0;
  for (let i = 0; i < HOUR * 5.4 / STEP; i++) { G.Sim.update(STEP); }
  asked = s.inn.rooms.filter((r) => r.ask).length;
  assert.ok(asked >= 2, `五间里开口的 ${asked}`);
  for (const r of s.inn.rooms) r.ask = '';
  s.clock = 22.6;
  run(HOUR);
  assert.ok(s.inn.rooms.every((r) => !r.ask));
});

test('走到房里：要东西的送到，退了房的铺床；铺好又能住人', () => {
  const s = begin(), p = G.player;
  lodge(s, 0, { ask: 'water' });
  s.inn.rooms[1].st = 'dirty';
  up();
  const room = (i) => G.Inn.map.objects.find((o) => o.act === 'room' && o.id === i);
  G.Sim.tap((room(0).x + 1) * T, (room(0).y + 1) * T - G.Inn.LIFT);
  run(4);
  assert.equal(s.inn.rooms[0].happy, 1);
  G.Sim.tap((room(1).x + 1) * T, (room(1).y + 1) * T - G.Inn.LIFT);
  run(6);
  assert.equal(s.inn.rooms[1].st, 'free');
  assert.ok(p.floor === 2);
});

test('动作键：门口写着该干什么——送热水、送菜、铺床、下楼', () => {
  const s = begin();
  up();
  const p = G.player, at = (i) => G.Actor.place(p, ...G.Inn.ROOMS[i].at);
  lodge(s, 0, { ask: 'water' });
  p.floor = 2; at(0); assert.equal(G.Sim.near().label, '送热水');
  s.inn.rooms[0].ask = 'dish'; s.dishes.grilled_fish = 1; assert.equal(G.Sim.near().label, '送菜');
  s.inn.rooms[1].st = 'dirty'; at(1); assert.equal(G.Sim.near().label, '铺床');
  G.Sim.act(); run(2);
  assert.equal(s.inn.rooms[1].st, 'free');
  G.Actor.place(p, 24, 14); assert.equal(G.Sim.near().label, '下楼');
});

// ---------- 过夜 ----------

test('早早睡下，晚上照样有人来住；第二天早上退房付钱', () => {
  const s = begin();
  s.clock = 18;
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  assert.deepEqual(s.inn.rooms.map((r) => r.st), ['in', 'in']);
  const before = s.coins;
  run(HOUR * 3.5);
  assert.equal(s.coins - before, 1000);
  assert.deepEqual(s.inn.rooms.map((r) => r.st), ['dirty', 'dirty']);
  assert.equal(s.daily.inn, 1000);
});

test('早上小馆没开门：退了房的住客付了钱就上路，不进店等早饭', () => {
  const s = begin({ inn: 3 });
  for (let i = 0; i < s.inn.rooms.length; i++) lodge(s, i);
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  s.dishes.grilled_fish = 9;
  s.open = true;                                       // 就算门开着
  s.clock = 8.6;
  const log = record('customer:arrive');
  run(40);
  assert.equal(log.length, 0);
  assert.equal(G.Inn.guests.length, 0, '都走了');
  assert.ok(s.daily.inn > 0);
});

test('半夜在二楼熬到十二点：第二天在小屋醒来，不会卡在楼上', () => {
  const s = begin();
  up();
  s.clock = 23.99;
  run(1);
  assert.ok(G.Sim.dayOver);
  G.Sim.nextDay();
  assert.notEqual(G.player.floor, 2);
  G.Home.leave();
  assert.equal(G.Sim.where(), 'out');
});

test('存了再读：住着的人还住着，要的东西还记得；路上的客人不算', () => {
  const s = begin({ inn: 2 });
  lodge(s, 0, { ask: 'dish' });
  s.inn.rooms[1].st = 'dirty';
  s.clock = 18;
  const t = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(t);
  assert.deepEqual(t.inn.rooms.map((r) => r.st), ['in', 'dirty', 'free']);
  assert.equal(t.inn.rooms[0].ask, 'dish');
  assert.equal(G.Inn.guests.length, 1);
  assert.equal(G.Inn.guests[0].actor.floor, 2);
});

test('存档里的房间数对不上、写坏了，读进来会补齐修好', () => {
  const s = fresh();
  s.buildings.inn = 3; s.buildings.restaurant = 5;
  s.inn.rooms = [{ st: 'what' }, null];
  const t = G.deserialize(JSON.stringify(s));
  G.Sim.init(t);
  assert.equal(t.inn.rooms.length, 4);
  assert.ok(t.inn.rooms.every((r) => r.st === 'free'));
});

test('加盖以后多出来的房间当场能用', () => {
  const s = begin();
  s.buildings.inn = 2;
  G.bus.emit('build:done', { id: 'inn', level: 2 });
  assert.equal(s.inn.rooms.length, 3);
  assert.ok(G.Path.find(G.Inn.map, 24, 14, ...G.Inn.ROOMS[2].at));
});

// ---------- 小二 ----------

test('雇了小二：送水、送菜、铺床都不用老板娘动手', () => {
  const s = begin({ house1: 1, inn: 2, restaurant: 5 });
  G.Residents.sync(s);
  assert.ok(G.Residents.assign(s, s.residents[0].id, 'page'));
  G.Residents.init(G.map, s);
  G.Actor.place(G.player, 24, 24);
  lodge(s, 0, { ask: 'water' });
  Object.assign(s.inn.rooms[1], { st: 'in', seed: 3, ask: 'dish' });
  s.inn.rooms[2].st = 'dirty';
  G.Inn.init(G.map, s);
  s.dishes.grilled_fish = 3;
  s.clock = 12;
  run(HOUR * 2);
  assert.deepEqual(s.inn.rooms.map((r) => [r.st, r.happy]), [['in', 1], ['in', 1], ['free', 0]]);
});

test('小二最多一位，日薪 100；没盖客栈就没有这个岗位', () => {
  const s = begin({ house1: 2 });
  G.Residents.sync(s);
  assert.equal(G.JOBS.page.wage, 100);
  assert.ok(G.Residents.assign(s, s.residents[0].id, 'page'));
  assert.equal(G.Residents.assign(s, s.residents[1].id, 'page'), false);
  const t = begin({ house1: 1, inn: 0 });
  G.Residents.sync(t);
  assert.equal(G.Residents.assign(t, t.residents[0].id, 'page'), false);
});

test('小二晚上十点收工下楼回家', () => {
  const s = begin({ house1: 1 });
  G.Residents.sync(s);
  G.Residents.assign(s, s.residents[0].id, 'page');
  G.Residents.init(G.map, s);
  s.clock = 14; run(HOUR);
  assert.equal(G.npcs[0].actor.floor, 2);
  s.clock = 22.05; run(HOUR);
  assert.notEqual(G.npcs[0].actor.floor, 2);
  assert.ok(G.npcs[0].inside, '回家了');
});

// ---------- 看见哪层，就点得到哪层 ----------

test('手指底下是什么：盖着屋顶时点不到店里的东西，在二楼点不到一楼的', () => {
  begin();
  const p = G.player, stove = G.map.objects.find((o) => o.act === 'stove');
  const x = (stove.x + 1) * T, y = stove.y * T + 8;
  G.Actor.place(p, 22, 16);
  assert.equal(G.Sim.pick(x, y).act, 'stove', '在店里点得到灶台');
  G.Actor.place(p, 40, 22);
  assert.equal(G.Sim.pick(x, y), null, '在外头点到的是屋顶');
  const sign = G.map.objects.find((o) => o.act === 'sign');
  assert.equal(G.Sim.pick(sign.x * T + 8, sign.y * T + 8).act, 'sign', '门外的招牌照样点得到');
  up();
  const r = G.Inn.ROOMS[0], room = G.Sim.pick(r.at[0] * T + 8, r.at[1] * T + 8 - G.Inn.LIFT);
  assert.equal(room.act, 'room');
  assert.equal(room.id, 0);
  assert.equal(G.Sim.pick(sign.x * T + 8, sign.y * T + 8), null, '楼外头的东西不算');
});

test('住客坐在桌边，不占着老板娘进门站的那一格', () => {
  const s = begin({ inn: 4, restaurant: 5 });
  G.Inn.ROOMS.forEach((r, i) => lodge(s, i));
  assert.equal(G.Inn.guests.length, 5);
  for (const g of G.Inn.guests) {
    const r = G.Inn.ROOMS[g.room];
    assert.deepEqual(tile(g.actor), r.seat);
    assert.notDeepEqual(r.seat, r.at);
    assert.ok(G.Path.find(G.Inn.map, 24, 14, ...r.seat), `第 ${g.room} 间的椅子走得到`);
    assert.equal(Math.abs(r.seat[0] - r.table[0]) + Math.abs(r.seat[1] - r.table[1]), 1, '挨着桌子');
  }
});

test('早上最后一位退了房，说一句总账：住了几位、一共收了多少', () => {
  const s = begin({ inn: 2 });
  s.inn.rooms.forEach((r, i) => lodge(s, i, { happy: i === 0 ? 1 : 0 }));
  G.Sim.sleep();
  G.Sim.nextDay();
  const paid = record('inn:pay'), all = record('inn:morning');
  G.Home.leave();
  s.clock = 8.4;
  run(HOUR * 0.4);
  assert.equal(paid.length, 3);
  assert.equal(all.length, 1, '不是一位一句');
  assert.equal(all[0].p.n, 3);
  assert.equal(all[0].p.coins, paid.reduce((n, e) => n + e.p.coins, 0));
});

test('阿舟的船到了，人还在二楼：去渡口会自己下楼', () => {
  const s = begin({ inn: 2 });
  lodge(s, 0, { ask: 'water' });
  s.tale.from = 1;
  up();
  G.Tale.arrive(s);
  const skiff = G.map.objects.find((o) => o.act === 'skiff');
  assert.equal(G.Sim.visit(skiff), 'stairs');
  run(12);
  assert.notEqual(G.player.floor, 2);
  assert.notEqual(G.Tale.night.stage, 'boat', '接上他了');
});

test('日结里写着客栈今天进账多少', () => {
  const s = begin({ inn: 1 });
  lodge(s, 0, { ask: 'dish' });
  s.dishes = { grilled_fish: 1 };
  const got = G.Inn.give(s, 0);
  assert.equal(G.Sim.sleep().inn, got.coins);
});

test('楼上哪些事要自己跑：没客房、请了小二，都不用操心', () => {
  const s = begin();
  lodge(s, 0, { ask: 'water' });
  assert.deepEqual(G.Inn.mine(s), G.Inn.todo(s));
  assert.equal(G.Inn.mine(s).length, 1);
  s.residents.push({ id: 1, name: '阿福', look: 1, house: 'house1', job: 'page' });
  assert.deepEqual(G.Inn.mine(s), []);
  assert.deepEqual(G.Inn.mine(begin({ inn: 0 })), []);
});
