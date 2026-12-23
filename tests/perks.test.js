'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const P = () => G.Perks;

test('28 张锦囊，每张都有名字、说明和图标名；名字不重，也不和签重', () => {
  const ids = Object.keys(G.PERKS);
  assert.equal(ids.length, 28);
  const names = ids.map((id) => G.PERKS[id].name).concat(Object.keys(G.CARDS).map((id) => G.CARDS[id].name));
  assert.equal(new Set(names).size, names.length);
  for (const id of ids) {
    const p = G.PERKS[id];
    assert.ok(p.name && p.desc && p.icon, id);
    assert.ok(p.desc.length <= 16, `${id} 的说明要短：${p.desc}`);
  }
});

test('没接待过客人时抽不了；首单之后能抽一次', () => {
  const s = fresh();
  assert.equal(P().pending(s), 0);
  assert.deepEqual(P().offer(s), []);
  assert.equal(P().choose(s, 'menu'), false);
  s.stats.served = 1;
  assert.equal(P().pending(s), 1);
});

test('第一次只摆马上看得出效果的几张', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = fresh(seed);
    s.stats.served = 1;
    for (const id of P().offer(s)) assert.ok(P().FIRST.includes(id), id);
  }
});

test('三张互不相同；刷新或再看一眼都不变', () => {
  const s = fresh();
  s.stats.served = 1;
  const a = P().offer(s).slice();
  assert.equal(new Set(a).size, 3);
  assert.deepEqual(P().offer(s), a);
  assert.deepEqual(P().offer(G.deserialize(G.serialize(s))), a);
});

test('只能从摆出来的三张里选；选完生效，次数用掉', () => {
  const s = fresh();
  s.stats.served = 1;
  const [a] = P().offer(s);
  const other = Object.keys(G.PERKS).find((id) => !s.draft.includes(id));
  assert.equal(P().choose(s, other), false);
  const log = record('perk:chosen');
  assert.equal(P().choose(s, a), true);
  assert.equal(G.has(s, a), true);
  assert.equal(log[0].p.id, a);
  assert.equal(P().pending(s), 0);
  assert.deepEqual(P().offer(s), []);
  assert.equal(P().choose(s, a), false);
});

test('接待越多，抽得越多；已经有的不会再出现', () => {
  const s = fresh();
  s.stats.served = 45;                       // 1、8、18、30、45
  assert.equal(P().pending(s), 5);
  for (let i = 0; i < 5; i++) {
    const cards = P().offer(s);
    for (const id of cards) assert.equal(G.has(s, id), false);
    assert.equal(P().choose(s, cards[0]), true);
  }
  assert.equal(P().pending(s), 0);
  assert.equal(Object.keys(s.perks).length, 5);
});

test('熟客多送的次数也算；全抽齐了就没得抽', () => {
  const s = fresh();
  s.bonusDraws = 1;
  assert.equal(P().pending(s), 1);
  for (const id of Object.keys(G.PERKS)) s.perks[id] = 1;
  s.stats.served = 9999;
  assert.equal(P().pending(s), 0);
  delete s.perks.tea;
  assert.deepEqual(P().offer(s), ['tea'], '只剩一张就只摆一张');
});

test('菜价、鱼篓两张锦囊的数值', () => {
  const s = fresh();
  s.perks.menu = 1;
  assert.equal(G.menuPrice(s, 'grilled_fish'), 17);
  assert.equal(G.menuPrice(s, 'tuna_bowl'), 184);
  s.perks.basket = 1;
  assert.equal(G.fishCap(s), 40);
});

test('抽锦囊一路抽到小馆快升六级：20 个门槛，一个比一个远，还给别人送的那几次留了几张', () => {
  const list = P().THRESHOLDS;
  assert.equal(list.length, 20);
  assert.deepEqual([list[0], list[14], list[19]], [1, 470, 2420]);
  const six = G.BUILDINGS.restaurant.levels[6].served;
  assert.ok(list[19] < six && list[19] > six * 0.9, `最后一道 ${list[19]}，升六级要接待 ${six}`);
  for (let i = 2; i < list.length; i++) assert.ok(list[i] - list[i - 1] >= list[i - 1] - list[i - 2], `第 ${i + 1} 个`);
  assert.ok(Object.keys(G.PERKS).length - list.length >= 7);
  const s = fresh();
  s.stats.served = 1000;
  assert.equal(P().next(s), 250);
});

test('别人再送一次锦囊：没拿到的都有主了，就换成一支签，不叫人白收', () => {
  const s = fresh(), ids = Object.keys(G.PERKS), log = [];
  G.state = s;
  G.bus.on('lots:got', (e) => log.push(e.why));
  for (const id of ids.slice(2)) s.perks[id] = 1;
  s.draws = ids.length - 2; s.stats.served = 9999; s.bonusDraws = s.draws - P().THRESHOLDS.length;
  assert.equal(P().pending(s), 0, '还差两张，一次都没攒着');
  assert.deepEqual(G.Evening.gift(s, { draw: 1 }), { icon: 'gift', text: '多抽一次锦囊' });
  for (let i = 0; i < 2; i++) G.Evening.accept(s, { draw: 1 });
  assert.deepEqual([P().pending(s), s.lots], [2, 0], '两张都有主了');
  const say = G.Evening.accept(s, { draw: 1 });
  assert.deepEqual([P().pending(s), s.lots], [2, 1], '第三次换成签');
  assert.match(say.text, /锦囊.*齐.*一支签/);
  assert.equal(say.icon, 'lots');
  assert.equal(log.length, 1);
  P().choose(s, P().offer(s)[0]);
  P().choose(s, P().offer(s)[0]);
  assert.deepEqual([Object.keys(s.perks).length, P().pending(s), P().next(s)], [ids.length, 0, 0]);
  assert.match(G.Evening.gift(s, { draw: 1 }).text, /一支签/);
});

test('还没用得上的锦囊也算没拿到：等大集开了再抽，不换成签', () => {
  const s = fresh();
  for (const id of Object.keys(G.PERKS)) if (id !== 'scale') s.perks[id] = 1;
  s.draws = Object.keys(s.perks).length; s.stats.served = 9999; s.bonusDraws = s.draws - P().THRESHOLDS.length;
  G.Evening.accept(s, { draw: 1 });
  assert.deepEqual([s.lots, P().pending(s)], [0, 0]);
  s.buildings.bazaar = 1;
  assert.deepEqual([P().pending(s), P().offer(s)], [1, ['scale']]);
});

test('没见过的先摆：全摆过一遍才有重的；重来一遍也不重', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const s = fresh(seed), shown = [];
    Object.assign(s.buildings, { bazaar: 1 });
    s.residents.push({ id: 1, name: '阿木', look: 1, house: 'house1', job: 'waiter' });
    s.stats.served = 9999;
    s.perks.basket = 1;
    while (shown.length < 27) { shown.push(...P().offer(s)); s.draft = []; }
    assert.equal(new Set(shown).size, 27, `种子 ${seed}`);
    const again = [];
    while (again.length < 27) { again.push(...P().offer(s)); s.draft = []; }
    assert.equal(new Set(again).size, 27, `种子 ${seed}，第二遍`);
  }
});

test('用不上的不摆：没大集不摆好秤，没人上班不摆好东家', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = fresh(seed);
    s.stats.served = 9999;
    s.perks.basket = 1;
    for (let i = 0; i < 9; i++) { for (const id of P().offer(s)) assert.ok(id !== 'scale' && id !== 'boss'); s.draft = []; }
  }
});

// ---------- 新添的九张，每张一条 ----------

/** 端给一位旅客一份菜，返回他付的 { price, tip }。 */
function serveOne(s, id) {
  s.dishes[id] = (s.dishes[id] || 0) + 1;
  const c = G.Restaurant.spawn('traveler', { ask: id });
  Object.assign(c, { state: 'wait', order: id, want: id, patience: 40, patienceMax: 40 });
  s.dishes[id]--;
  G.Glow.reset();
  G.Restaurant.deliver(G.player, c);
  G.Restaurant.clear(s);
  return c.paid;
}
function world(more) {
  const s = fresh();
  Object.assign(s.buildings, { restaurant: 4, stove: 4, workshop: 2, lumber: 1, bazaar: 1 });
  s.day = 10; s.daily = G.newDaily(10); s.clock = 12;
  Object.assign(s, more);
  G.Sim.init(s);
  s.clock = 12;
  return s;
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`);

test('嘴甜：小费多三成', () => {
  const s = world(), a = serveOne(s, 'steamed_bass').tip;
  s.perks.smile = 1;
  assert.ok(Math.abs(serveOne(s, 'steamed_bass').tip - a * 1.3) <= 1 && a > 5);
});

test('好嗓门：招客多一成；长年的本事，来的人越涨越慢', () => {
  const s = world();
  s.inv.bass = s.inv.veg = 20;
  const a = G.Restaurant.appeal(s), rate = G.Restaurant.arrivalRate(s, 12);
  s.perks.voice = 1;
  near(G.Restaurant.appeal(s), a + 0.1);
  const more = G.Restaurant.arrivalRate(s, 12) / rate;
  assert.ok(more > 1.01 && more <= 1.1, `客人多了 ${more} 倍`);
});

test('老黄历：时令菜、节日菜、节气菜贵一成半，平常菜不变', () => {
  const s = fresh(), ids = ['osmanthus_crab', 'dumplings', 'lamb_soup', 'grilled_fish'];
  const at = () => ids.map((id) => G.menuPrice(s, id)), a = at();
  s.perks.almanac = 1;
  at().forEach((n, i) => assert.ok(Math.abs(n - a[i] * (ids[i] === 'grilled_fish' ? 1 : 1.15)) <= 1, `${ids[i]} ${a[i]} → ${n}`));
  assert.equal(at()[3], a[3]);
});

test('好记性：掌勺攒手艺，快一半', () => {
  const s = fresh();
  s.perks.memory = 1;
  assert.deepEqual([0, 1, 2].map((g) => G.Craft.practice(s, 'grilled_fish', g).gain), [2, 3, 5]);
  s.cards.on.wit = s.day;
  assert.deepEqual([0, 1, 2].map((g) => G.Craft.practice(s, 'carp_soup', g).gain), [3, 6, 9]);
});

test('手气旺：抽到的签多管一天', () => {
  const s = world({ lots: 1 });
  s.perks.luck = 1;
  s.cards.offer = ['praise'];
  assert.equal(G.Cards.lasts(s, 'praise'), '管 3 天，到第 12 天');
  G.Cards.choose(s, 'praise');
  assert.equal(s.cards.on.praise, 12);
});

test('好工头：工期短两成，和吉日动土能叠', () => {
  const s = world(), full = G.Building.nextCost(s, 'storage');
  s.perks.foreman = 1;
  near(G.Building.nextCost(s, 'storage').hours, full.hours * 0.8);
  assert.equal(G.Building.nextCost(s, 'storage').coins, full.coins);
  s.cards.on.ground = s.day;
  near(G.Building.nextCost(s, 'storage').hours, full.hours * 0.4);
});

test('密眼笼：鱼笼和机器快三成', () => {
  const s = world(), every = G.Trap.every(s);
  s.perks.mesh = 1;
  near(G.Trap.every(s), every / 1.3);
  near(G.Cards.haul(s), 1.3);
});

test('好东家：雇员走路、抓鱼、干活都快一成半；和帮厨那支签能叠', () => {
  const s = world(), r = { id: 1, name: '阿木', look: 1, house: 'house1', job: 'fisher' };
  const fish = G.Residents.fishRate(s, r), labor = G.Residents.laborRate(s, r);
  s.perks.boss = 1;
  near(G.Residents.fishRate(s, r), fish * 1.15);
  near(G.Residents.laborRate(s, r), labor * 1.15);
  s.cards.on.crew = s.day;
  near(G.Residents.pace(s), 1.15 * 1.3);
});

test('好秤：收货摊收鱼多给两成，别的照旧；怎么也比鲜货摊卖的便宜', () => {
  const s = world(), fish = Object.keys(G.FISH).filter((id) => !G.Bazaar.wants(s).includes(id)), veg = G.Bazaar.price(s, 'veg'), was = fish.map((id) => G.Bazaar.price(s, id));
  s.perks.scale = 1;
  fish.forEach((id, i) => assert.ok(Math.abs(G.Bazaar.price(s, id) - was[i] * 1.2) <= 0.5 || G.Bazaar.price(s, id) === G.Bazaar.dealPrice(id) - 1, `${id} ${was[i]} → ${G.Bazaar.price(s, id)}`));
  assert.equal(G.Bazaar.price(s, 'veg'), veg);
  s.cards.on.dear = s.day;
  for (const id of Object.keys(G.FISH)) assert.ok(G.Bazaar.price(s, id) < G.Bazaar.dealPrice(id), id);
  s.inv.carp = 5;
  assert.equal(G.Bazaar.sell(s, 'carp', 5).coins, 5 * G.Bazaar.give(s, 'carp', true));
});
