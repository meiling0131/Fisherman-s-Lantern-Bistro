'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const K = () => G.Booking;

/** 开一局：第几天、几点、小馆几级。人站在店里，门关着，不来别的客人。 */
function start(o) {
  const q = Object.assign({ day: 2, clock: 6, lv: 3, seed: 1 }, o);
  const s = fresh(q.seed);
  s.day = q.day;
  s.daily = G.newDaily(q.day);
  s.clock = q.clock;
  s.buildings.restaurant = q.lv;
  s.stats.served = 9;
  s.flags.wished = true;
  Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, lunch: 1, dinner: 1 });
  G.Sim.init(s);
  const t = G.map.restaurant.stoveStand;
  G.Actor.place(G.player, t.x, t.y);
  return s;
}
const real = G.Restaurant.arrivalRate;
const quiet = (fn) => { G.Restaurant.arrivalRate = () => 0; try { fn(); } finally { G.Restaurant.arrivalRate = real; } };
function run(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return false;
}
/** 直接摆一张条子，已经接下。 */
function booked(s, o) {
  const note = Object.assign({ who: '修桥的师傅', line: '', at: 12, n: 3, dish: 'grilled_fish', coins: 40, wood: 0, stone: 0 }, o);
  s.daily.book = { list: [note, note], pick: 0, left: note.n, got: 0, state: '', told: false };
  return note;
}
const party = () => G.customers.filter((c) => c.party);
/** 给店里等着的人上菜：台上有就端过去。 */
function serveAll(s) {
  for (const c of G.Restaurant.waiting()) { G.Actor.place(G.player, G.map.restaurant.pickup[0].x, G.map.restaurant.pickup[0].y); G.Sim.order(c); run(20, () => !G.player.serve); }
}

// ---------- 条子 ----------

test('条子只点弄得到料的菜：盖过戳的节气菜、地里的菜都会了，料没处买、手上没有、地里没熟的，不点', () => {
  const F = G.Farm, short = (s, o) => Object.entries(G.RECIPES[o.dish].needs).filter(([it, k]) => !G.FISH[it] && G.Building.shopLeft(s, it) + (s.inv[it] || 0) + F.crop(s, it) < k * o.n);
  for (let day = 2; day <= 50; day++) {
    const s = start({ day, lv: 5, seed: day });
    s.buildings.stove = 5;
    for (const id of G.Terms.list) s.terms[id] = 1;
    for (const id of G.RECIPE_ORDER) if (G.RECIPES[id].farm) s.known[id] = 1;
    const list = K().offer(s);
    assert.equal(list.length, 2);
    for (const o of list) assert.deepEqual(short(s, o), [], `第 ${day} 天，${o.n} 份${G.RECIPES[o.dish].name}`);
  }
});

test('条子：手上存着料，或者地里正熟着，自家才有的菜就点得到', () => {
  const F = G.Farm, had = new Set();
  for (let seed = 1; seed <= 60; seed++) for (const how of ['手上', '地里']) {
    const s = start({ day: 9, lv: 5, seed });
    s.buildings.stove = 5;
    s.known.tiger_chili = 1;
    if (how === '手上') s.inv.chili = 40;
    else { F.start(s); s.farm.land.fill(0); s.farm.total = F.OPEN[4]; for (let i = 0; i < 40; i++) s.farm.bed[i] = { id: 'chili', age: F.CROPS.chili.grow, wet: 9, dry: 0, n: 0 }; }
    if (K().offer(s).some((o) => o.dish === 'tiger_chili')) had.add(how);
  }
  assert.deepEqual([...had].sort(), ['地里', '手上']);
});

test('第 1 天桌上没有条子；第 2 天起早上有两张：一张中午、一张傍晚，菜不一样', () => {
  assert.deepEqual(K().offer(start({ day: 1 })), []);
  for (let seed = 1; seed <= 30; seed++) for (const lv of [1, 3, 6]) {
    const s = start({ seed, lv }), list = K().offer(s);
    assert.equal(list.length, 2);
    assert.deepEqual(list.map((o) => o.at), [12, 18]);
    assert.notEqual(list[0].dish, list[1].dish);
    for (const o of list) {
      assert.ok(o.n >= 2 && o.n < G.tableCount(s) && o.n <= 4, `${o.n} 位`);
      assert.ok(G.Cooking.unlocked(s, o.dish) && G.serves(o.dish) === 1);
      for (const it of Object.keys(G.RECIPES[o.dish].needs)) assert.ok(!G.FISH[it] || G.Boat.pool(s).includes(it), `${it} 今天弄不到`);
      assert.equal([o.coins, o.wood, o.stone].filter((x) => x > 0).length, 1, '谢礼只有一样');
      assert.ok(o.who && o.line);
    }
    assert.equal(list.filter((o) => o.coins > 0).length, 1, '一张给金币，一张给木头或石头');
  }
});

test('要的份数凑得齐：中午那张不超过水里同时有的条数，傍晚那张不超过两倍', () => {
  for (let seed = 1; seed <= 60; seed++) for (const work of [0, 1, 2, 3]) {
    const s = start({ seed, lv: 5 });
    s.buildings.workshop = work;
    s.buildings.stove = 4;
    for (const o of K().offer(s)) for (const [it, k] of Object.entries(G.RECIPES[o.dish].needs)) {
      if (G.FISH[it]) assert.ok(k * o.n <= G.FISH[it].count * (o.at === 12 ? 1 : 2), `${o.at} 点 ${o.dish}×${o.n}`);
    }
  }
});

test('谢礼抵得上这桌菜钱', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = start({ seed });
    for (const o of K().offer(s)) {
      const worth = o.coins + o.wood * G.SHOP.wood + o.stone * G.SHOP.stone, bill = o.n * G.menuPrice(s, o.dish);
      assert.ok(worth >= bill * 0.85 && worth <= bill * 1.25 + 12, `${o.dish}×${o.n} 菜钱 ${bill} 谢礼值 ${worth}`);
    }
  }
});

test('条子摆出来就不变了，存档读档也一样', () => {
  const s = start(), a = JSON.stringify(K().offer(s));
  assert.equal(JSON.stringify(K().offer(s)), a);
  assert.equal(JSON.stringify(K().offer(G.deserialize(G.serialize(s)))), a);
});

test('挑一张接下：另一张作废，不能改；都不接也行', () => {
  let s = start();
  const log = record('book:chosen'), list = K().offer(s);
  assert.equal(K().today(s), null);
  assert.equal(K().choose(s, 1), true);
  assert.equal(K().today(s).dish, list[1].dish);
  assert.deepEqual(K().offer(s), []);
  assert.equal(K().choose(s, 0), false);
  assert.equal(log.length, 1);
  s = start();
  K().offer(s);
  assert.equal(K().choose(s, -1), true);
  assert.equal(K().today(s), null);
  assert.deepEqual(K().offer(s), []);
});

test('快到午市还没挑，条子就收走了', () => {
  const s = start();
  K().offer(s);
  s.clock = K().UNTIL;
  assert.deepEqual(K().offer(s), []);
  assert.equal(K().choose(s, 0), false);
});

test('旧存档没有这一项，读进来照样有条子', () => {
  const s = start(), old = JSON.parse(G.serialize(s));
  delete old.daily.book;
  const s2 = G.deserialize(JSON.stringify(old));
  assert.equal(K().offer(s2).length, 2);
});

// ---------- 到点来人 ----------

test('到点开着门、料也够：一桌人进来，都点说好的那道', () => quiet(() => {
  const s = start({ clock: 11.98 });
  booked(s);
  s.inv.crucian = 9;
  s.inv.shrimp = 9;
  G.Restaurant.setOpen(s, true);
  const log = record('book:come', 'book:short');
  assert.equal(party().length, 0, '没到点不来');
  assert.ok(run(40, () => party().length === 3 && party().every((c) => c.state === 'wait')));
  assert.deepEqual(party().map((c) => c.want), ['grilled_fish', 'grilled_fish', 'grilled_fish']);
  assert.ok(party().every((c) => c.patienceMax >= 90), '等得住');
  assert.deepEqual(log.map((e) => e.evt), ['book:come']);
}));

test('都端上了：给谢礼，只给一次', () => quiet(() => {
  const s = start({ clock: 12 });
  booked(s, { coins: 0, wood: 9 });
  s.dishes.grilled_fish = 5;
  G.Restaurant.setOpen(s, true);
  const log = record('book:done', 'book:miss');
  run(40, () => party().length === 3 && party().every((c) => c.order));
  serveAll(s);
  assert.equal(log.length, 1);
  assert.equal(log[0].evt, 'book:done');
  assert.equal(s.wood, 9);
  assert.equal(K().today(s).state, 'done');
  run(30);
  assert.equal(s.wood, 9);
  assert.equal(party().length, 0);
}));

test('谢礼是金币的，算进当天收入', () => quiet(() => {
  const s = start({ clock: 12 });
  booked(s, { n: 2, coins: 40 });
  s.dishes.grilled_fish = 2;
  G.Restaurant.setOpen(s, true);
  run(40, () => party().length === 2 && party().every((c) => c.order));
  serveAll(s);
  run(30, () => !G.customers.length);
  assert.ok(s.stats.earnedToday >= 40 + 2 * G.menuPrice(s, 'grilled_fish'));
}));

test('料不够：先在外头等，说一次还差几份；补齐了就进来', () => quiet(() => {
  const s = start({ clock: 12 });
  booked(s);
  s.inv.crucian = 1;
  G.Restaurant.setOpen(s, true);
  const log = record('book:short', 'book:come');
  run(8);
  assert.equal(party().length, 0);
  assert.deepEqual(log.map((e) => [e.evt, e.p.n]), [['book:short', 2]]);
  s.inv.crucian = 3;
  assert.ok(run(5, () => party().length === 3));
  assert.deepEqual(log.map((e) => e.evt), ['book:short', 'book:come']);
}));

test('自己收了牌：约好的人等到这一市结束；再开门就来，一直没开就改天，什么都不扣', () => quiet(() => {
  let s = start({ clock: 13 });
  booked(s);
  s.inv.crucian = 9;
  s.daily.fired.lunchShut = 1;
  run(2);
  assert.equal(party().length, 0);
  G.Restaurant.setOpen(s, true);
  assert.ok(run(5, () => party().length));
  s = start({ clock: 13.9 });
  booked(s);
  s.inv.crucian = 9;
  s.daily.fired.lunchShut = 1;
  const log = record('book:miss'), rep = s.rep, coins = s.coins;
  run(6);
  assert.equal(log.length, 1);
  assert.equal(K().today(s).state, 'miss');
  assert.deepEqual([s.rep, s.coins, s.stats.lostToday], [rep, coins, 0]);
}));

test('有一位等走了：没有谢礼，也不扣口碑', () => quiet(() => {
  const s = start({ clock: 12 });
  booked(s, { n: 2 });
  s.dishes.grilled_fish = 2;
  G.Restaurant.setOpen(s, true);
  run(40, () => party().length === 2 && party().every((c) => c.order));
  const log = record('book:done', 'book:miss'), rep = s.rep;
  party()[0].patience = 0.01;
  run(1);
  serveAll(s);
  assert.deepEqual(log.map((e) => e.evt), ['book:miss']);
  assert.ok(s.rep >= rep);
  assert.equal(s.stats.lostToday, 0);
}));

test('店里坐满了：等有空桌再进来，不去排队', () => quiet(() => {
  const s = start({ clock: 11.9, lv: 1 });
  booked(s, { n: 2 });
  s.inv.crucian = 9;
  s.dishes.salt_shrimp = 3;
  G.Restaurant.setOpen(s, true);
  const others = [1, 2, 3].map(() => G.Restaurant.spawn('traveler', { ask: 'salt_shrimp' }));
  run(12, () => s.clock > 12.1);
  assert.equal(party().length, 0);
  for (const c of others) { c.patience = 0.01; c.state = 'wait'; }
  assert.ok(run(6, () => party().length === 2));
  assert.ok(party().every((c) => c.slot < 0));
}));

test('正往里走的时候，别的客人先不来，免得占了桌', () => {
  G.Restaurant.arrivalRate = () => 9999;
  try {
    const s = start({ clock: 11.99, lv: 2 });
    booked(s, { n: 3 });
    s.inv.crucian = 30;
    s.clock = 12;
    G.Restaurant.setOpen(s, true);
    run(6, () => party().length === 3);
    assert.equal(party().length, 3);
  } finally { G.Restaurant.arrivalRate = real; }
});

// ---------- 留料 ----------

test('说好的那几份料留着，别的客人点不走；做好了就不用再留', () => quiet(() => {
  const s = start({ clock: 11.2 });
  booked(s);
  s.inv.crucian = 4;
  assert.equal(G.Orders.plan(s).inv.crucian, 1);
  assert.equal(G.Orders.meals(s), 1);
  s.dishes.grilled_fish = 2;
  assert.equal(G.Orders.plan(s).inv.crucian, 3, '做好两份，只用再留一份');
  s.daily.book.state = 'miss';
  assert.equal(G.Orders.plan(s).inv.crucian, 4);
}));

test('料留着，店里也还照样放别的客人进门', () => quiet(() => {
  const s = start({ clock: 11.2 });
  booked(s);
  s.inv.crucian = 3;
  assert.equal(G.Orders.room(s), 0);
  s.inv.shrimp = 4;
  assert.equal(G.Orders.room(s), 2);
}));

test('还差几份：台上的、灶上的、手上的料都算', () => {
  const s = start({ clock: 9 });
  booked(s);
  assert.equal(K().short(s), 3);
  s.dishes.grilled_fish = 1;
  s.inv.crucian = 1;
  assert.equal(K().short(s), 1);
  s.inv.crucian = 5;
  assert.equal(K().short(s), 0);
});

test('还缺哪一样：先说鱼，鱼够了再说配菜；都齐了是空的', () => {
  const s = start({ clock: 9 });
  booked(s, { dish: 'braised_carp', n: 2 });
  assert.equal(K().lack(s), 'carp');
  s.inv.carp = 2;
  assert.equal(K().lack(s), 'spice');
  s.inv.spice = 2;
  assert.equal(K().lack(s), '');
});

test('读档时那一桌正在店里：当他们还没来', () => quiet(() => {
  const s = start({ clock: 12 });
  booked(s);
  s.inv.crucian = 9;
  G.Restaurant.setOpen(s, true);
  run(5, () => party().length === 3);
  const s2 = G.deserialize(G.serialize(s));
  G.Sim.init(s2);
  assert.equal(party().length, 0);
  assert.equal(K().today(s2).state, '');
  G.Restaurant.setOpen(s2, true);
  G.Actor.place(G.player, G.map.restaurant.stoveStand.x, G.map.restaurant.stoveStand.y);
  assert.ok(run(5, () => party().length === 3));
}));

// ---------- 早上在屋里看得到，日程里也有 ----------

test('早上大按钮：有条子先指到桌子，再抽签；桌子点开是条子，接了以后说说是谁', () => {
  const s = start({ clock: 6 });
  G.Home.wake();
  run(5, () => !(G.Home.waking > 0));
  const desk = G.Home.map.objects.find((o) => o.act === 'table');
  G.Tale.read(s, 0);
  s.flags.hopes = true;
  s.lots = 1;
  assert.equal(G.Sim.guide().obj, desk);
  let log = record('ui:open');
  G.Sim.navigate(G.Sim.guide());
  assert.ok(run(10, () => log.length));
  assert.equal(log[0].p.panel, 'book');
  K().choose(s, 0);
  assert.equal(G.Sim.guide().obj.act, 'lots');
  G.Cards.choose(s, G.Cards.offer(s)[0]);
  assert.equal(G.Sim.guide().obj.act, 'door');
  log = record('toast');
  G.Home.visit(desk);
  assert.ok(run(10, () => log.length));
  assert.ok(log[0].p.text.includes(K().today(s).who));
});

test('接了的条子写进日程', () => {
  const s = start();
  K().offer(s);
  assert.ok(!G.Events.timetable(s).some((x) => x.kind === 'book'));
  K().choose(s, 0);
  assert.deepEqual(G.Events.timetable(s).filter((x) => x.kind === 'book').map((x) => x.from), [12]);
});

test('几点来，说成人话', () => {
  assert.equal(K().when({ at: 12 }), '中午 12 点');
  assert.equal(K().when({ at: 18 }), '傍晚 6 点');
});
