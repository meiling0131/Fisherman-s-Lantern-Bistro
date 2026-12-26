'use strict';
// 船工送晚饭：傍晚渔船再跑一趟，替她给海上的渔火送菜。什么时候走、端走哪几份、客人慢没慢、送到了怎么算钱、半路存档和睡下都不丢菜。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, schooled } = require('./helpers');
require('../js/art/crewbook.js');      // 日记、捎回来的话，晚到的

const C = G.Crew, Z = G.Sea, R = G.Residents;
const LAMPS = ['zheng', 'luo', 'qian', 'mo', 'cai', 'feng'];
/** 台上样样都有的一桌菜：辣的、不辣的、甜的、带汤的都够。 */
const FULL = { spicy_shrimp: 12, sweet_carp: 12, carp_soup: 10, tuna_bowl: 14, steamed_bass: 8 };

/**
 * 傍晚的村子：渔船 lv 级，hands 位船工，听过 lights 盏灯的故事，白天那一趟已经办完了，店今晚歇着。
 * o：day、clock、dishes 台上的菜、inv、gifts 每人的本事、dock 船坞几级、staff 请齐厨师和服务员、open 晚市开着、crew 存档里渔船那几项。
 */
function dusk(o = {}) {
  const s = fresh(o.seed), lv = o.lv == null ? 3 : o.lv, n = o.hands == null ? 2 : o.hands, lights = o.lights == null ? 6 : o.lights;
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 4, storage: 5, pier: 3, dock: o.dock || 5, road: 3, trawler: lv, house1: 3, house2: 3, house3: 3 });
  Object.assign(s, { day: o.day || 26, coins: 5000 }); Object.assign(s.tale, { from: 1, home: 24 }); s.side.free = s.gate.free = 1; s.stats.served = 9999; s.quest.index = 99; s.flags.wished = true;
  s.daily = G.newDaily(s.day);
  for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) if (!(id.startsWith('light') && +id.slice(5) > lights) && !(id === 'sea9' && lights < 6)) s.side.seen[id] = 24;
  Object.assign(s.crew, { trips: 5 }, o.crew);
  Object.assign(s.known, { spicy_shrimp: 1, sweet_carp: 1 });
  Object.assign(s.inv, o.inv);
  Object.assign(s.dishes, o.dishes === undefined ? FULL : o.dishes);
  G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.soonUntil = 0; G.CUSTOMER.residentMeal = 0; G.Tale.visitor = G.Side.visitor = () => null;
  s.daily.fired.cat = 1; s.pot = { got: true, line: 0, n: 0, t: 0 };      // 馋猫不来叼，老汤锅歇着：台上的菜只有这里头的人动
  if (!o.open) s.daily.fired.dinnerShut = 1;
  G.Sim.init(s);
  G.Home.leave();
  s.residents.slice(0, n).forEach((r, i) => { r.job = 'sailor'; r.sea = { k: (o.gifts || [])[i] || 'none', n: 0 }; });
  if (!o.gifts) C.gift = () => 'none'; else C.gift = GIFT;
  if (o.staff) s.residents.slice(n, n + 2).forEach((r, i) => { r.job = ['chef', 'waiter'][i]; r.lv = 3; });
  s.clock = o.clock || 17; s.daily.crew.on = o.on == null ? 3 : o.on;
  return s;
}
const GIFT = C.gift;
const dine = (s) => s.daily.crew.dine;
const npcs = (s) => G.npcs.filter((n) => n.res.job === 'sailor');
function run(seconds, cond, dt = 0.05) { let t = 0; for (; t < seconds && !(cond && cond()); t += dt) G.Sim.update(dt); return t; }
const until = (h) => run(900, () => G.state.clock >= h || G.Sim.dayOver);
const count = (hold) => Object.values(hold).reduce((n, h) => n + h.n, 0);
/** 台上的、船上的，一共几份。 */
const afloat = (s) => G.sum(s.dishes) + count(dine(s).hold);
const need = (ids) => ids.reduce((n, id) => n + Z.USUAL[id].reduce((k, p) => k + p.n, 0), 0);
/** 跑到这一趟走了、回来。 */
const away = (s) => run(60, () => dine(s).on === 2);
const home = (s) => run(120, () => dine(s).on === 0 && dine(s).n > 0);

// ---------- 走一趟 ----------

test('老存档读进来，开关补上是开着的；坏的收拾干净，船上端着的菜回到台上', () => {
  const s = dusk(), raw = JSON.parse(G.serialize(s));
  delete raw.crew.dine; delete raw.daily.crew.dine;
  const old = G.deserialize(JSON.stringify(raw));
  assert.equal(old.crew.dine, true);
  assert.equal(old.daily.crew.dine.on, 0);
  Object.assign(raw.daily.crew, { dine: { on: 2, who: [999], at: 'x', hold: { carp_soup: { n: 3, fine: 9, prime: 1 }, 没这道菜: { n: 1 } }, stops: [{ id: 'nobody' }, null], fed: { zheng: 'x' }, coins: null } });
  const bad = G.deserialize(JSON.stringify(raw)), q = bad.daily.crew.dine;
  assert.equal(q.on, 0);
  assert.deepEqual([q.hold, q.stops, q.fed, q.coins], [{}, [], {}, 0]);
  assert.equal(bad.dishes.carp_soup, FULL.carp_soup + 3, '人没了，菜还在');
});

test('十七点以后：船工走到餐台上端菜，提着上船，开出去，挨家送到，一个多钟头回来；钱和谢礼靠了岸才交', () => {
  const s = dusk({ clock: 16.8 }), log = record('crew:take', 'crew:dine', 'crew:fed', 'crew:dined'), was = afloat(s);
  until(16.98);
  const { coins } = s;                           // 今天的信和新鲜事一进来就给过谢礼了
  assert.equal(dine(s).on, 0, '灯还没亮');
  until(17.1);
  assert.equal(dine(s).on, 1);
  assert.equal(count(dine(s).hold), 0, '人还没走到，菜还在台上');
  run(30, () => log.length);
  const n = npcs(s)[0], pick = G.map.restaurant.pickup;
  assert.ok(npcs(s).some((q) => pick.some((t) => G.dist(q.actor.x, q.actor.y, t.x * 16 + 8, t.y * 16 + 8) < 20)), '走到餐台跟前才端');
  assert.ok(npcs(s).some((q) => q.actor.carry), '手上看得见');
  assert.equal(afloat(s), was);
  away(s);
  const q = dine(s), out = s.clock;
  assert.ok(out < 18, `${out}`);
  assert.equal(C.aboard(), 2);
  assert.equal(n.actor.carry, null);
  assert.equal(C.phase(s).st, 'leave');
  assert.equal(count(q.hold), need(q.stops.map((p) => p.id)));
  assert.equal(s.coins, coins, '钱还没到手');
  home(s);
  assert.ok(s.clock - out > 0.9 && s.clock - out < 1.8, `${(s.clock - out).toFixed(2)} 个钟头`);
  assert.equal(C.phase(s).st, 'moor');
  assert.equal(C.aboard(), 0);
  const fed = Object.keys(s.daily.sea.fed);
  assert.deepEqual(fed.sort(), Object.keys(q.fed).sort());
  assert.equal(log.filter((e) => e.evt === 'crew:fed').length, fed.length);
  assert.equal(s.coins - coins, q.coins);
  assert.ok(q.coins > 0);
  assert.equal(was - afloat(s), need(fed), '送出去几份，就少几份');
  for (const id of fed) assert.equal(s.sea.fed[id], 1);
  if (fed.includes('feng')) assert.ok(s.inv.sailfish > 0, '谢礼也带回来了');
});

test('白天没出海、过了中午的也送；白天的货还没搬完就先搬完；头一趟都没跑过的先不急', () => {
  const s = dusk({ on: 0 });
  away(s);
  assert.equal(dine(s).on, 2);
  assert.equal(s.daily.crew.on, 0, '白天那一趟的账不动');
  const b = dusk({ on: 2 });
  b.daily.crew.goods = { sardine: 60 }; b.daily.crew.all = 60; b.daily.crew.ship = 60; b.daily.crew.who = npcs(b).map((n) => n.res.id);
  run(3);
  assert.equal(dine(b).on, 0);
  run(80, () => b.daily.crew.on === 3);
  run(3);
  assert.equal(dine(b).on, 1);
  const c = dusk({ crew: { trips: 0 } });
  run(20);
  assert.equal(dine(c).on, 0);
});

test('船几级，一趟装得下几份：头一级刚够大商船那一单；装不下的回来再跑一趟', () => {
  assert.equal(C.MEALS[1], 12);
  assert.ok(C.MEALS[4] >= need(LAMPS) - 2);
  const s = dusk({ lv: 1, hands: 1 }), log = record('crew:dine');
  until(20.4);
  assert.ok(log.length >= 2, `${log.length} 趟`);
  for (const e of log) assert.ok(e.p.n <= 12, `${e.p.n} 份`);
  assert.equal(new Set(log.flatMap((e) => e.p.ids)).size, log.flatMap((e) => e.p.ids).length, '两趟不去同一家');
});

test('够一盏灯的就走，剩下的等菜做好了再跑一趟；八点半以后不出船，十点前一定回得来', () => {
  const s = dusk({ dishes: { spicy_shrimp: 3, steamed_bass: 2 } });
  assert.ok(Z.orders(s).some((o) => o.id === 'luo') || Z.orders(s).some((o) => o.id === 'zheng'));
  away(s);
  assert.equal(dine(s).stops.length, 1);
  home(s);
  s.dishes = Object.assign({}, FULL);
  away(s);
  assert.ok(dine(s).stops.length >= 2);
  // 随便哪天、哪种风、几点走、哪几家，都赶得回来
  let last = 0, worst = 0;
  for (let day = 20; day < 60; day += 3) for (const clock of [19, 19.6, 19.95]) {
    const t = dusk({ day, clock, lv: 4, hands: 3 });
    run(40, () => dine(t).on === 2 || t.clock > 21);
    if (dine(t).on !== 2) continue;
    last = Math.max(last, t.clock); worst = Math.max(worst, dine(t).to);
    until(22);
    assert.equal(dine(t).on, 0, `第 ${day} 天 ${clock} 点走的，十点还没回来`);
  }
  assert.ok(last > 20 && last <= 20.5, `最晚 ${last.toFixed(2)} 点走的`);
  assert.ok(worst <= 22, `最晚 ${worst.toFixed(2)} 点回来`);
  const late = dusk({ clock: 20.1 });
  until(22);
  assert.equal(dine(late).n, 0, '太晚了，不出去');
  assert.equal(G.sum(late.dishes), G.sum(FULL));
});

// ---------- 客人先吃 ----------

test('一家一份配好了再走：先到的那盏不会把后头几家要的吃掉，出去几家就送到几家，不带剩菜回来', () => {
  const all = Object.keys(G.RECIPES).filter((id) => !G.RECIPES[id].odd && !G.RECIPES[id].town);
  let runs = 0;
  for (let i = 1; i <= 40; i++) {
    const s = dusk({ day: 26 + i % 6, lv: 4, dishes: {} }), log = record('crew:dine', 'crew:dined');
    G.setSeed(i);
    for (let k = 0; k < 7; k++) s.dishes[all[Math.floor(G.random() * all.length)]] = 3 + Math.floor(G.random() * 8);
    C.closing(s);
    for (let k = 0; k < log.length; k += 2, runs++) assert.deepEqual([log[k + 1].p.ids, log[k + 1].p.left], [log[k].p.ids, 0], `${i}：${JSON.stringify(s.dishes)}`);
  }
  assert.ok(runs >= 40, `跑了 ${runs} 趟`);
});

test('走到餐台，菜刚让客人点走：说一声就回去，人不卡在那儿；台上又够了，再来一回', () => {
  const s = dusk(), log = record('crew:take', 'crew:undo');
  run(20, () => dine(s).on === 1);
  s.dishes = {};
  run(40, () => log.length);
  assert.deepEqual([log[0].evt, dine(s).on, dine(s).n], ['crew:undo', 0, 0]);
  const pick = G.map.restaurant.pickup[0];
  assert.ok(G.dist(log[0].p.x, log[0].p.y, pick.x * 16 + 8, pick.y * 16 + 8) < 40, '话是在餐台前头说的');
  assert.ok(npcs(s).every((n) => !n.sea && !n.box && !n.actor.carry), '船工都下来了，手是空的');
  Object.assign(s.dishes, FULL);
  run(60, () => log.length > 1);
  assert.equal(log[1].evt, 'crew:take');
});

test('客人点了的一份不动：等着上菜的、订了桌的都留着；开着店，每样再留平常备的一半', () => {
  const larder = (s) => C.larder(s, G.Orders.plan(s)), s = dusk({ open: true, dishes: { spicy_shrimp: 7, steamed_bass: 7 } });
  assert.equal(R.stockTarget(s), 6);
  const eat = (id) => { const c = G.Restaurant.spawn('traveler', { ask: id, easy: true }); c.state = 'wait'; c.want = id; c.patience = c.patienceMax = 500; return c; };
  const all = [eat('spicy_shrimp'), eat('spicy_shrimp')];
  s.open = true;
  assert.deepEqual(larder(s), { spicy_shrimp: 7 - 2 - 3, steamed_bass: 7 - 3 }, '两位点了的、留给后头的');
  assert.equal(C.larder(s, G.Orders.plan(s), true).spicy_shrimp, 5, '她叫他们走的，只留点了的');
  assert.ok(all.every((c) => !c.order || c.order === 'spicy_shrimp'));
  const b = dusk({ open: true, dishes: { spicy_shrimp: 6, steamed_bass: 9 } });
  Object.assign(b.daily.book, { list: [{ who: '街坊', line: '', at: 18, n: 3, dish: 'steamed_bass', coins: 10, wood: 0, stone: 0 }], pick: 0, left: 3 });
  assert.equal(larder(b).steamed_bass, undefined, '说好了的那一桌');
  const c = dusk({ dishes: { spicy_shrimp: 6 } });
  assert.equal(larder(c).spicy_shrimp, 6, '今晚不开店，就不用留');
});

test('讲故事那一单要的，台上凑得齐就替她留着；凑不齐，先紧着船工送', () => {
  const goes = (dishes) => { const s = dusk({ lights: 1, dishes }); away(s); return dine(s).on === 2; };
  assert.equal(goes({ spicy_shrimp: 3, steamed_bass: 5 }), false, '郑伯郑婆要两份辣的，阿螺头一回也要两份');
  assert.equal(goes({ spicy_shrimp: 4, steamed_bass: 5 }), true);
  const s = dusk({ lights: 2, dishes: { spicy_shrimp: 5, tuna_bowl: 6 } });      // 下一盏要十二份，差得远
  away(s);
  assert.ok(dine(s).stops.length);
});

test('完美的留给客人：船上先装平常的', () => {
  const s = dusk({ dishes: { tuna_bowl: 14, spicy_shrimp: 5, steamed_bass: 5 }, hands: 1 });
  s.fine = { tuna_bowl: 6 }; s.daily.premium = { tuna_bowl: 3 };
  run(30, () => count(dine(s).hold) > 0);
  const h = dine(s).hold.tuna_bowl;
  assert.ok(h && h.n > 0);
  assert.equal(h.fine, Math.max(0, h.n - 8));
  assert.equal(s.fine.tuna_bowl + h.fine, 6);
  assert.equal(s.daily.premium.tuna_bowl + h.prime, 3);
  assert.ok(s.fine.tuna_bowl <= s.dishes.tuna_bowl);
});

/** 晚市开着，三桌人一拨一拨地点菜，从 17 点吃到 21 点：每位点了菜以后等多久。have 台上每样几份，stove 灶台几级，chef 厨师几级。 */
function evening(on, seed, { have, stove, chef }) {
  const inv = { shrimp: 90, spice: 90, bass: 60, veg: 90, carp: 60, tuna: 40, rice: 90 };
  const s = schooled(dusk({ seed, open: true, staff: true, inv, clock: 14.05, lv: 4, hands: 3, crew: { dine: on, trips: 5 }, dishes: { spicy_shrimp: have, sweet_carp: have, carp_soup: have, tuna_bowl: have, steamed_bass: have } }));
  s.buildings.stove = stove; s.residents.find((r) => r.job === 'chef').lv = chef;
  const MENU = ['spicy_shrimp', 'sweet_carp', 'carp_soup', 'tuna_bowl', 'steamed_bass'], at = new Map(), waits = [];
  for (const id of G.Orders.menu(s)) if (!MENU.includes(id)) s.menu.off[id] = 1;
  let t = 0, k = 0, next = 0;
  const want = (e) => { if (!at.has(e.customer)) at.set(e.customer, t); }, ate = (e) => { waits.push(t - at.get(e.customer)); };
  G.bus.on('customer:want', want); G.bus.on('customer:served', ate);
  for (; s.clock < 21; t += 0.05) {
    if (s.open && t >= next && G.customers.filter((c) => c.state !== 'leave').length < 3) { G.Restaurant.spawn('traveler', { ask: MENU[k++ % MENU.length], easy: true, from: G.map.spots.near[0] }); next = t + 2; }
    G.Sim.update(0.05);
  }
  G.bus.off('customer:want', want); G.bus.off('customer:served', ate);
  return { n: waits.length, wait: waits.reduce((a, b) => a + b, 0) / waits.length, worst: Math.max(...waits), fed: Object.keys(dine(s).fed).length, lost: s.stats.lostToday };
}
test('晚市开着、三桌人等着：船工端走了菜，客人吃到饭的工夫不变慢', () => {
  for (const [kitchen, least] of [[{ have: 6, stove: 5, chef: 3 }, 12], [{ have: 1, stove: 3, chef: 1 }, 3]]) {      // 备得足的店；灶小、厨师是新手、台上没几份现成的店
    let a = 0, b = 0, fed = 0;
    for (const seed of [1, 2, 3]) {
      const off = evening(false, seed, kitchen), on = evening(true, seed, kitchen);
      assert.ok(off.n > 25 && on.n >= off.n, `招呼了 ${off.n} 位 → ${on.n} 位`);
      assert.equal(on.lost, 0);
      a += off.wait / 3; b += on.wait / 3; fed += on.fed;
    }
    assert.ok(fed >= least, `三晚送到 ${fed} 盏`);
    assert.ok(b <= a * 1.02, `平均等 ${a.toFixed(2)} 秒 → ${b.toFixed(2)} 秒`);
  }
});

test('厨师先做客人点的，手空了照灯的单子做；没教过的、稀罕鱼、外镇料都不动，客人吃的料也先留够', () => {
  const s = schooled(dusk({ staff: true, dishes: {}, inv: { shrimp: 6, spice: 6, sardine: 90 }, clock: 17.1 }));
  const only = (id, n) => (q) => (q === id ? n : 0), dish = (spare) => C.dish(s, G.Orders.plan(s), spare), hot = only('spicy_shrimp', 9);
  assert.deepEqual(Z.orders(s).map((o) => o.id), ['zheng', 'luo', 'qian', 'cai', 'feng']);
  assert.equal(dish(hot), 'spicy_shrimp');
  assert.equal(dish(only('spicy_shrimp', 1)), '', '凑不齐一家的，就不动这份料');
  assert.ok(Z.KINDS.soup('trout_feast'));
  assert.equal(dish(only('trout_feast', 9)), '', '金鳟一天就几条');
  assert.equal(dish(only('salt_hairtail', 9)), '', '海上捎回来的鱼');
  delete s.taught.spicy_shrimp;
  assert.equal(dish(hot), '', '没教过的');
  s.taught.spicy_shrimp = 1; s.inv.sardine = 0;
  assert.equal(dish(hot), '', '剩下的料还不够每桌两份');
  s.inv.sardine = 90;
  // 开着店：台上样样有平常的一半了才轮到灯，总空着一眼灶
  s.open = true; delete s.daily.fired.dinnerShut;
  assert.equal(dish(hot), '', '先给客人补货');
  for (const id of G.Orders.menu(s)) s.dishes[id] = 3;
  assert.equal(dish(hot), 'spicy_shrimp');
  s.stove.queue = ['clam_soup', 'clam_soup', 'clam_soup'];
  assert.equal(dish(hot), '', '最后一眼灶留给客人');
  s.stove.queue = [];
  // 真做起来：客人点的在先
  s.inv.crucian = 1; delete s.dishes.grilled_fish;
  const c = G.Restaurant.spawn('traveler', { ask: 'grilled_fish', easy: true });
  Object.assign(c, { state: 'wait', want: 'grilled_fish', patience: 500, patienceMax: 500 });
  assert.equal(R.chefCook(s), 'grilled_fish');
  assert.equal(R.chefCook(s), 'spicy_shrimp', '再做灯的');
  assert.equal(dine(s).made.spicy_shrimp, 1);
  // 备够了就停；不叫他们送，就不用备
  s.stove = { queue: [], slots: [] }; G.customers.length = 0;
  Object.assign(s.dishes, FULL);
  assert.equal(dish(() => 9), '');
  s.dishes = {}; s.open = false; s.daily.fired.dinnerShut = 1; s.crew.dine = false;
  assert.equal(dish(hot), '');
});

test('打了烊：厨师照样替灯备好，船工照样来取；备完就歇着，不拿料去补货', () => {
  const s = schooled(dusk({ staff: true, dishes: {}, inv: { shrimp: 40, spice: 40, bass: 20, veg: 40, carp: 20, sugar: 20, tuna: 10, rice: 40 }, clock: 17 }));
  until(20.4);
  assert.ok(Object.keys(dine(s).fed).length >= 3, Object.keys(dine(s).fed).join());
  assert.deepEqual(Object.keys(s.dishes).filter((id) => s.dishes[id] > (dine(s).made[id] || 0)), [], '台上剩的都是替灯备的');
});

// ---------- 单子 ----------

test('头一回讲故事的那一单留给她：船工不去，回来说一声是哪一盏', () => {
  const s = dusk({ lights: 2 }), log = record('crew:dine', 'crew:dined'), next = Z.next(s);
  assert.equal(next, 'qian');
  home(s);
  assert.ok(!log[0].p.ids.includes(next));
  assert.equal(log[1].p.story, next);
  assert.ok(Z.orders(s).some((o) => o.story));
  assert.equal(G.Side.past(s, 'light3'), false);
});

test('同一盏灯不送两回：她先送到了，船工那几份原样带回台上', () => {
  const s = dusk(), was = afloat(s), log = record('crew:fed');
  away(s);
  const ids = dine(s).stops.map((p) => p.id), mine = ids[ids.length - 1];
  s.daily.sea.fed[mine] = 1; s.sea.fed[mine] = 1;                    // 她自己开船先到了
  home(s);
  assert.ok(!dine(s).fed[mine]);
  assert.equal(s.sea.fed[mine], 1);
  assert.ok(!log.some((e) => e.p.id === mine));
  assert.equal(was - afloat(s), need(ids.filter((id) => id !== mine)));
  assert.equal(C.hand(s, mine), '');
  assert.equal(C.hand(s, ids[0]), 'fed');
});

test('她自己也在海上：带着谁家的菜，那家就归她；船工去别家', () => {
  const s = dusk({ staff: true, clock: 17.0, hands: 2 });
  s.dishes = { tuna_bowl: 30, spicy_shrimp: 10, sweet_carp: 10, carp_soup: 8 };
  const o = Z.orders(s).find((q) => q.id === 'feng') || Z.orders(s)[1], pick = o.id === 'feng' ? { carp_soup: 2 } : { tuna_bowl: 2 };
  assert.ok(Z.go(s, pick), Z.why(s));
  run(60, () => dine(s).on === 2);
  assert.equal(dine(s).on, 2, '她出门在外，家里照常');
  assert.ok(!dine(s).stops.some((p) => p.id === o.id), '她带着的那一家');
  const q = C.spot(s);
  assert.ok(q && q.y > 20, '海图上看得见自家的船');
  Z.back('');
  assert.ok(G.npcs.filter((n) => n.sea).length === 2);
});

test('她在外镇：照样来取、照样送，回来钱已经记上了', () => {
  const s = dusk({ staff: true, clock: 17 }), coins = s.coins;
  G.Town.go('sand');
  assert.equal(G.Town.at, 'sand');
  run(240, () => dine(s).n > 0);
  assert.equal(dine(s).n, 1);
  assert.ok(s.coins >= coins + dine(s).coins - 1 || s.coins > coins);
  assert.ok(Object.keys(s.daily.sea.fed).length);
});

// ---------- 存档、睡下 ----------

test('半路存档重开：取菜的时候、上了船、在外头，菜一份不多一份不少，单子也不送两回', () => {
  for (const at of [(s) => dine(s).on === 1 && !count(dine(s).hold), (s) => dine(s).on === 1 && count(dine(s).hold), (s) => dine(s).on === 2, (s) => dine(s).on === 2 && Object.keys(dine(s).fed).length === 1]) {
    const s = dusk(), was = afloat(s);
    run(120, () => at(s));
    assert.ok(at(s), String(at));
    const t = G.deserialize(JSON.stringify(G.Sim.snapshot())), seed = Object.keys(dine(t).fed).length;
    G.Sim.init(t); G.Home.leave();
    assert.equal(afloat(t), was - need(Object.keys(dine(t).fed)));
    assert.equal(C.aboard(), dine(t).on === 2 ? 2 : 0);
    home(t);
    assert.ok(Object.keys(dine(t).fed).length > seed || seed);
    assert.equal(was - afloat(t), need(Object.keys(t.daily.sea.fed)));
    for (const id of Object.keys(t.sea.fed)) assert.equal(t.sea.fed[id], 1);
  }
});

test('当天没送完就睡了：在外头的算送到了，端在手上的也算，还没动身的也替她跑完；第二天从头来', () => {
  for (const stop of [() => true, (s) => count(dine(s).hold) > 0, (s) => dine(s).on === 2]) {
    const s = dusk(), was = afloat(s), coins = s.coins;
    run(60, () => stop(s));
    G.bus.clear();
    const quiet = record('crew:dine', 'crew:dined', 'crew:fed');
    const wages = R.wageBill(s);
    G.Sim.sleep();
    const sum = G.Sim.summary;
    assert.ok(sum.dine.coins > 0 && sum.dine.n >= 3, JSON.stringify(sum.dine));
    assert.equal(quiet.length, 0, '睡着了，不出声');
    assert.equal(was - afloat(s), need(Object.keys(s.daily.sea.fed)));
    assert.ok(s.coins >= coins + sum.dine.coins - Math.max(wages, sum.wages) - sum.fix);
    G.Sim.nextDay();
    assert.equal(dine(s).on, 0);
    assert.equal(count(dine(s).hold), 0);
    assert.equal(npcs(s).some((n) => n.sea), false);
  }
  const s = dusk({ clock: 20.6 }), was = afloat(s);
  G.Sim.sleep();
  assert.equal(afloat(s), was, '过了钟点才睡的，今晚就是没去');
});

test('他回来那晚、渔火正亮着的时候，船工不来端菜', () => {
  const s = dusk(), due = G.Tale.due;
  G.Tale.due = () => true;
  run(10);
  assert.equal(dine(s).on, 0);
  G.Tale.due = due;
  const b = dusk(), glow = G.Glow.active;
  G.Glow.active = () => true;
  run(10);
  assert.equal(dine(b).on, 0);
  G.Glow.active = glow;
  run(5);
  assert.equal(dine(b).on, 1);
});

// ---------- 开关、叫他们走一趟 ----------

test('开关关了就不送，大按钮照旧喊她；叫他们这就走一趟，只跑这一趟', () => {
  const s = dusk({ crew: { dine: false, trips: 5 } });
  run(30);
  assert.equal(dine(s).on, 0);
  assert.equal(C.hand(s, Z.orders(s)[0].id), '');
  assert.equal(C.dineWhy(s), '');
  assert.equal(C.callDine(s), true);
  assert.equal(C.callDine(s), false, '已经在装船了');
  home(s);
  assert.equal(dine(s).n, 1);
  s.dishes = Object.assign({}, FULL); s.daily.sea.fed = {};
  run(20);
  assert.equal(dine(s).on, 0);
});

test('去不了的时候说得出缘故', () => {
  assert.match(C.dineWhy(dusk({ hands: 0 })), /船工/);
  assert.match(C.dineWhy(dusk({ clock: 15 })), /17 点/);
  assert.match(C.dineWhy(dusk({ clock: 21 })), /太晚/);
  assert.match(C.dineWhy(dusk({ dishes: { tuna_bowl: 1 } })), /不够/);
  const s = dusk();
  assert.equal(C.hand(s, Z.orders(s)[0].id), 'soon');
  away(s);
  assert.match(C.dineWhy(s), /回来/);
  assert.equal(C.hand(s, dine(s).stops[0].id), 'way');
  s.daily.sea.fed = Object.fromEntries(LAMPS.map((id) => [id, 1]));
  home(s);
  assert.match(C.dineWhy(s), /都送到了/);
});

test('今晚送晚饭的情形，面板上一句话说得清：点了几盏、几点去、送到几盏、剩下的谁去', () => {
  const say = (o, fn) => { const s = dusk(o); if (fn) fn(s); return C.tonight(s); }, n = Z.orders(dusk()).length;
  assert.equal(say({ clock: 15 }), `今晚 ${n} 盏灯点了菜，17 点以后送去，菜钱分他们两成`);
  assert.equal(say({ clock: 15, crew: { dine: false, trips: 5 } }), `还有 ${n} 盏灯，得你自己去送`);
  assert.match(say({ hands: 0 }), /没有船工/);
  assert.match(say({ dishes: {} }), /等台上的菜够一盏灯的/);
  assert.match(say({ on: 2, clock: 17 }, (s) => { s.daily.crew.goods = { bream: 3 }; }), /没搬完/);
  assert.match(say({ clock: 21 }), /太晚/);
  const s = dusk({ dishes: { spicy_shrimp: 6, steamed_bass: 6 } });
  away(s);
  assert.match(C.tonight(s), /^正挨家送，\d+ 点以前回来$/);
  run(120, () => dine(s).k > 0);
  assert.match(C.tonight(s), /^正挨家送，送到 1 盏了，/);
  home(s);
  assert.match(C.tonight(s), /^今晚送到 \d 盏，挣了 \d+ 金币。剩下的等菜够了再去$/);
  s.clock = 21;
  assert.match(C.tonight(s), /^今晚送到 \d 盏，挣了 \d+ 金币$/);
  for (const o of [{}, { clock: 15 }, { clock: 21 }, { hands: 0 }]) assert.ok([...say(o)].length <= 34);
});

test('船工正送过去的那盏，她照单装船、海上的路标都不再算它；菜凑不齐的照旧归她', () => {
  const s = dusk();
  away(s);
  const [first] = dine(s).stops, kinds = Z.USUAL[first.id].map((p) => p.kind);
  s.dishes = Object.fromEntries(Object.keys(FULL).map((id) => [id, 30]));
  const load = Z.fill(s, false), orders = Z.orders(s).filter((o) => C.hand(s, o.id) !== 'way');
  assert.equal(G.sum(load), orders.reduce((n, o) => n + Z.lack(o), 0), `不替${first.id}装：${kinds}`);
  G.Sea.go(s, load.carp_soup ? load : { carp_soup: 4, spicy_shrimp: 4, sweet_carp: 4 });
  for (const p of dine(s).stops) if (G.Sea.trip) assert.notEqual((Z.guide() || {}).light, p.id);
  Z.back('');
});

test('没有船工、没有渔船、没开海：一晚上跟从前一样，什么都没变', () => {
  for (const o of [{ hands: 0 }, { lv: 0, hands: 0 }, { lights: 0, hands: 2 }]) {
    const s = dusk(Object.assign({ staff: true, inv: { shrimp: 20, spice: 20 } }, o)), log = record('crew:take', 'crew:dine', 'crew:dined');
    if (o.lights === 0) for (const id of ['sea1', 'sea2']) delete s.side.seen[id];
    until(21);
    assert.equal(log.length, 0);
    assert.equal(G.sum(s.dishes), G.sum(FULL));
    assert.deepEqual(dine(s), G.newDaily(s.day).crew.dine);
  }
});

// ---------- 钱、本事 ----------

test('菜钱分船工两成，路费、谢礼照给，没有趁热的那一份；自己趁热去送，同样的菜挣得多', () => {
  const s = dusk({ dishes: { tuna_bowl: 40, spicy_shrimp: 9, sweet_carp: 9, carp_soup: 5 } });
  away(s);
  const ids = dine(s).stops.map((p) => p.id), sold = {};
  for (const id of Object.keys(dine(s).hold)) sold[id] = dine(s).hold[id].n;
  const goods = Object.keys(sold).reduce((n, id) => n + sold[id] * Math.round(G.menuPrice(s, id, true) * 0.8), 0), fare = ids.reduce((n, id) => n + Z.FARE[id], 0);
  home(s);
  assert.equal(dine(s).coins, goods + fare);
  assert.equal(s.stats.earnedToday, 0, '不算小馆的营业收入');
  assert.deepEqual(s.daily.sold, {}, '也不算本村吃腻了什么');
  // 自己去：同样几家，趁热
  const me = dusk({ staff: true, hands: 0, dishes: { tuna_bowl: 40, spicy_shrimp: 9, sweet_carp: 9, carp_soup: 5 } });
  assert.ok(Z.go(me, sold), Z.why(me));
  Z.trip.things.length = 0; Z.trip.shoals.length = 0; Z.trip.wait = Infinity;
  for (const id of ['zheng', 'qian', 'cai', 'feng', 'mo', 'luo'].filter((q) => ids.includes(q))) { Z.sail(id, true); run(90, () => me.daily.sea.fed[id]); assert.ok(me.daily.sea.fed[id], id); }
  const mine = me.daily.sea.coins;
  assert.match(C.tonight(dusk({ clock: 15 })), /菜钱分他们两成/, '面板上写明白');
  assert.ok(mine > dine(s).coins * 1.4 && mine < dine(s).coins * 2.4, `自己 ${mine}，船工 ${dine(s).coins}，${(mine / dine(s).coins).toFixed(2)} 倍`);
});

test('船工各有所长：眼尖、胆大的早回来，嗓门大的路费多要一点，手巧的多装两成；风大慢一点', () => {
  const secs = (gifts, day) => { const s = dusk({ gifts, hands: 1, day, dishes: { tuna_bowl: 40, spicy_shrimp: 9, sweet_carp: 9, carp_soup: 5 }, lv: 4 }); away(s); return { s, h: dine(s).to - dine(s).at }; };
  const calm = [26, 27, 28, 29, 30].find((d) => !C.rough({ day: d })), rough = [26, 27, 28, 29, 30, 31, 32].find((d) => C.rough({ day: d }));
  const plain = secs(['none'], calm);
  assert.ok(secs(['eye'], calm).h < plain.h);
  assert.ok(secs(['bold'], calm).h < plain.h);
  if (rough) { const w = secs(['none'], rough); assert.ok(w.h / dine(w.s).stops.length > 0); }
  const loud = secs(['loud'], calm).s;
  home(loud); home(plain.s);
  assert.ok(dine(loud).coins > dine(plain.s).coins);
  assert.ok(C.berth(dusk({ gifts: ['deft'], hands: 1, lv: 1 })) > C.berth(dusk({ gifts: ['eye'], hands: 1, lv: 1 })));
});

// ---------- 看得见 ----------

test('日结里单有一项；日记当天那一页添一行，白天没出海的另记一页；六盏灯捎回来的话都念得出', () => {
  const s = dusk({ on: 0 });
  home(s);
  let e = s.crew.log[s.crew.log.length - 1];
  assert.equal(e.d, s.day);
  assert.deepEqual(e.dine.fed.slice().sort(), Object.keys(dine(s).fed).sort());
  assert.equal(e.dine.coins, dine(s).coins);
  assert.ok(C.read(e).length, '念得出来');
  const t = G.deserialize(G.serialize(s));
  assert.equal(t.crew.log.length, 1, '读档还在');
  assert.deepEqual(t.crew.log[0].dine, e.dine);
  const raw = JSON.parse(G.serialize(s)), page = raw.crew.log[0];
  raw.crew.log = [Object.assign({}, page, { dine: { fed: ['没这盏灯'], coins: 5 } }), Object.assign({}, page, { dine: { fed: ['zheng'], coins: 5, say: { id: 'x', k: 1 } } }), Object.assign({}, page, { dine: { fed: ['zheng'], coins: 5, say: { id: 'zheng', k: 99 } } })];
  const odd = G.deserialize(JSON.stringify(raw)).crew.log;
  assert.deepEqual(odd.map((q) => C.read(q).join('').includes('undefined')), [false, false], '坏的那一页撕掉，话对不上的不念错');
  const b = dusk({ clock: 16, on: 0 });
  b.clock = 6.6; C.cast(b); b.clock = C.landAt(b); C.land(b); C.settle(b); b.daily.crew.dine = G.newDaily(b.day).crew.dine; b.dishes = Object.assign({}, FULL); b.daily.sea.fed = {}; b.clock = 17;
  delete b.crew.log[0].dine;
  home(b);
  assert.equal(b.crew.log.length, 1, '还是同一页');
  assert.ok(b.crew.log[0].dine.fed.length);
  for (const id of LAMPS) {
    const all = C.WORDS[id];
    assert.ok(all.length >= 3, id);
    for (const w of all) assert.ok([...w].length <= 34, w);
  }
  assert.equal(new Set(LAMPS.flatMap((id) => C.WORDS[id])).size, LAMPS.flatMap((id) => C.WORDS[id]).length);
});

test('捎话那一册还没下载到：照样送、照样回来，只是没有话', () => {
  const word = C.word, s = dusk(), log = record('crew:dined');
  C.word = undefined;
  home(s);
  C.word = word;
  assert.equal(log.length, 1);
  assert.ok(log[0].p.ids.length && !log[0].p.word);
});

test('船工、厨师这会儿在做什么，点一下说得出来', () => {
  const s = dusk({ clock: 16.5 }), r = npcs(s)[0].res, say = () => R.status(s, r), seen = new Set();
  assert.match(say(), /傍晚去给海上的灯送晚饭/);
  run(130, () => { seen.add(say().replace(/\d+[:：]\d+/, '')); return dine(s).n > 0; });
  const all = [...seen].join('/');
  assert.match(all, /餐台/);
  assert.match(all, /船上走/);
  assert.match(all, /送晚饭/);
  assert.match(say(), /再送一趟/, '还有没轮上的');
  for (const id of LAMPS) s.daily.sea.fed[id] = 1;
  assert.match(say(), /明天一早出海/);
  const k = dusk({ clock: 14.5, staff: true }), chef = k.residents.find((q) => q.job === 'chef');
  assert.match(R.status(k, chef), /替海上的灯/);
  k.crew.dine = false;
  assert.match(R.status(k, chef), /等小馆开门/);
});
