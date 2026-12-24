'use strict';
// 成色和后添的添置：照料得好的收成分平常、好、顶好，客人吃得出来；堆肥、蜂箱、晒场，和老添置往上加的那一级。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const F = G.Farm;
/** 八垄都开了、草都清了的地，lv 是添置。 */
function field(lv, { day = 18, play } = {}) {
  const s = fresh(3);
  s.day = day; s.clock = 9;
  s.daily = G.newDaily(day);
  s.daily.weather = '晴天';
  s.tale.from = 1;
  s.gate.free = s.side.free = 1;
  F.start(s);
  s.farm.land.fill(0);
  s.farm.total = 5000; s.farm.rope = 1;
  Object.assign(s.farm.lv, lv);
  if (play) { G.Sim.init(s); s.daily.weather = '晴天'; }
  return s;
}
const cell = (c, r) => r * F.AT.w + c;
/** 第 i 格种着熟了的 id。 */
const ripe = (s, i, id, more) => { s.farm.known[id] = 1; return Object.assign(s.farm.bed[i] = { id, age: F.CROPS[id].grow, wet: 9, dry: 0, n: 0 }, more); };

// ---------- 成色 ----------

test('成色看四样：没干过、宜种那天下的种、堆过肥、蜜蜂来过；占两样是好，三样往上是顶好', () => {
  const s = field();
  const grade = (id, more, c = 0) => { ripe(s, cell(c, 0), id, more); return F.GRADES[F.grade(s, cell(c, 0))]; };
  assert.equal(grade('radish', { dry: 1 }), '平常');
  assert.equal(grade('radish'), '平常', '只是没干过');
  assert.equal(grade('radish', { fast: 1 }), '好');
  s.farm.lv.compost = 1;
  assert.equal(grade('radish'), '好');
  assert.equal(grade('radish', { fast: 1 }), '顶好');
  assert.equal(grade('radish', {}, 8), '平常', '一级堆肥只管头四垄');
  s.farm.lv.compost = 2;
  assert.equal(grade('radish', {}, 8), '好');
  s.farm.lv.bees = 1;
  assert.equal(grade('radish'), '好', '萝卜没花，蜜蜂不来');
  assert.equal(grade('cuke'), '顶好');
  s.farm.lv.bees = 2;
  assert.equal(grade('radish'), '顶好');
  assert.equal(grade('radish', { dry: 1 }), '好', '干过就差一档');
  assert.deepEqual(F.care(s, 0).map((q) => q.ok), [false, false, true, true]);
});

test('收的时候说得出成色；最好收过什么成色记在本子上，只升不降', () => {
  const s = field({ compost: 1 }), log = record('farm:reap');
  ripe(s, 0, 'radish', { fast: 1 });
  F.work(s, 0);
  assert.equal(log[0].p.grade, 2);
  assert.equal(s.farm.best.radish, 2);
  ripe(s, 1, 'radish', { dry: 1 });
  F.work(s, 1);
  assert.equal(log[1].p.grade, 0);
  assert.equal(s.farm.best.radish, 2);
  s.farm.big = { id: 'radish', i: 34, pulls: F.PULLS - 1 };
  s.farm.best.radish = 0;
  F.pull(s);
  assert.equal(s.farm.best.radish, 2, '大个头都是顶好的');
});

test('手上那一堆记一个平均成色：好的掺了平常的就往下落，买来的、菜园里的都算平常', () => {
  const s = field({ compost: 1 }, { play: 1 });
  ripe(s, 0, 'greens', { fast: 1 });
  F.work(s, 0);
  assert.equal(s.inv.veg, 3);
  assert.equal(s.farm.fine.veg, 2);
  s.buildings.garden = 3; s.garden.ripe = true;
  G.Building.harvestGarden(s);
  assert.ok(Math.abs(s.farm.fine.veg - (3 * 2) / 17) < 0.02);
  s.farm.fine.rice = 0; s.farm.fine.radish = 2; s.inv.radish = 4;
  G.bus.emit('shop:buy', { item: 'radish', n: 4, cost: 1 });      // 买的时候背包里已经加上了
  assert.equal(s.farm.fine.radish, 0);
});

test('用好菜做的，客人吃得出来，多给一点；记在当天的账上。平常的、没开地的不多给', () => {
  const s = field({}, { play: 1 }), log = record('farm:savour');
  const c = { order: 'radish_soup' in G.RECIPES ? 'radish_soup' : Object.keys(G.RECIPES).find((id) => G.RECIPES[id].needs.radish), actor: { x: 0, y: 0 } };
  const pay = () => { const had = s.coins; G.bus.emit('coins', { amount: 1, tip: 0, x: 0, y: 0, customer: c }); return s.coins - had; };
  s.farm.fine.radish = 0.2;
  assert.equal(pay(), 0);
  s.farm.fine.radish = 1;
  const some = pay();
  s.farm.fine.radish = 2;
  const more = pay(), price = G.menuPrice(s, c.order);
  assert.ok(some >= 1 && more > some && more <= Math.ceil(price * 0.1), `${some} ${more} / ${price}`);
  assert.equal(s.daily.farm.savour, some + more);
  assert.deepEqual(log.map((e) => e.p.grade), [1, 2]);
  G.bus.emit('coins', { amount: 5, tip: 0, x: 0, y: 0, customer: null });      // 不是客人付的
});

// ---------- 添置 ----------

test('老添置各往上加一级：十六个蛋，长得还快一成，果子多结一半，风车一天磨二十四份、甘蔗熬糖，八垄都罩上', () => {
  const s = field({ coop: 4, canal: 3, graft: 5, mill: 3, shed: 4 });
  for (const id of ['coop', 'canal', 'graft', 'mill', 'shed']) assert.equal(F.next(s, id), null, id);
  assert.equal(F.roofed(s), 8);
  assert.equal(F.fruits(s).length, 4);
  Object.assign(s.inv, { bean: 40, rice: 40, cane: 30, sugar: 0 });
  F.overnight(s, 8);
  assert.equal(s.daily.farm.eggs, 16);
  assert.deepEqual([s.inv.tofu, s.inv.wine, s.inv.cane, s.inv.sugar], [24, 24, 6, 24]);
  const age = (lv) => { const t = field({ canal: lv }); t.farm.known.radish = 1; t.farm.bed[0] = { id: 'radish', age: 0, wet: 9, dry: 0, n: 0 }; F.grow(t, 4); return t.farm.bed[0].age; };
  assert.ok(Math.abs(age(3) / age(2) - 1.1) < 1e-6);
  const t = field({ canal: 3 });
  t.farm.bed[0] = { id: 'radish', age: 0, wet: 9, dry: 0, n: 0 };
  assert.ok(Math.abs(F.hours(t, 0) - 12 / 1.1) < 1e-6);
  const u = field({ mill: 2 });
  Object.assign(u.inv, { cane: 9, sugar: 0 });
  F.overnight(u, 8);
  assert.equal(u.inv.sugar || 0, 0, '没架风车熬不了糖');
});

test('一棵接了五级的树，一天摘九份', () => {
  const s = field({ graft: 4 }, { play: 1 }), n = () => F.picks(s).filter((q) => q.item !== 'egg').map((q) => q.n);
  assert.ok(n().length && n().every((k) => k === 6));
  s.farm.lv.graft = 5;
  assert.ok(n().every((k) => k === 9));
});

test('蜂箱：开花的一格多结一份，每天早上割两罐蜜当糖使；二级五罐', () => {
  const s = field({ bees: 1 }), log = record('farm:reap');
  ripe(s, 0, 'cuke'); F.work(s, 0);
  ripe(s, 1, 'radish'); F.work(s, 1);
  assert.deepEqual(log.map((e) => e.p.n), [4, 3]);
  s.inv.sugar = 0;
  F.overnight(s, 8);
  assert.equal(s.inv.sugar, 2);
  s.farm.lv.bees = 2;
  F.overnight(s, 8);
  assert.equal(s.inv.sugar, 7);
});

test('晒场：把堆得最多的菜晒掉一些，照本价换成钱；要留的、青菜、街坊等着换的都不动', () => {
  const s = field({ dry: 1 });
  Object.assign(s.inv, { veg: 400, radish: 60, cuke: 50, corn: 10 });
  s.coins = 100;
  F.overnight(s, 8);
  assert.deepEqual(s.daily.farm.dried, { item: 'radish', n: 12, coins: 12 * G.worth('radish') });
  assert.deepEqual([s.inv.veg, s.inv.radish, s.coins], [400, 48, 100 + 12 * G.worth('radish')]);
  s.farm.lv.dry = 2;
  s.farm.swap = { want: 'cuke', n: 4, give: 'rice', m: 6 };
  F.overnight(s, 8);
  assert.equal(s.daily.farm.dried.item, 'radish', '黄瓜有人等着换');
  assert.equal(s.inv.radish, 30, '留三十份做菜');
  assert.equal(s.daily.farm.dried.n, 18);
  F.overnight(s, 8);
  assert.equal(s.daily.farm.dried, null, '没有多的就空着');
  delete s.farm.lv.dry;
  s.inv.radish = 90;
  F.overnight(s, 8);
  assert.equal(s.inv.radish, 90);
});

test('每样添置都写得清：越往上越贵、要收过的格数越多；名字、哪一级给什么都有；一共九样', () => {
  assert.equal(Object.keys(F.WORKS).length, 9);
  for (const [id, w] of Object.entries(F.WORKS)) w.levels.forEach((l, k) => {
    assert.ok(l.text && l.text.length <= 34, id);
    if (k) assert.ok(l.coins > w.levels[k - 1].coins && l.after > w.levels[k - 1].after, `${id} 第 ${k + 1} 级`);
  });
});

test('装好了地边上看得见，不压树石、不挡田头的路；存档里乱写的收拾掉', () => {
  const s = field({ coop: 4, mill: 3, canal: 3, compost: 1, bees: 1, dry: 1 }, { play: 1 });
  const taken = new Set(), at = (o) => { const l = []; for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) l.push(`${x},${y}`); return l; };
  for (const id of Object.keys(F.YARD)) {
    const o = G.map.objects.find((q) => q.kind === 'farm_' + id);
    assert.ok(o, id);
    for (const k of at(o)) { assert.ok(!taken.has(k), id + ' 压着别的'); taken.add(k); }
  }
  for (const o of G.map.objects) if (o.kind === 'tree' || o.kind === 'rock') assert.ok(!taken.has(`${o.x},${o.y}`), `${o.kind} ${o.x},${o.y}`);
  for (let x = F.AT.x; x < F.AT.x + F.AT.w; x++) assert.ok(!taken.has(`${x},9`));
  // 点哪样，哪样有回应
  for (const id of Object.keys(F.YARD)) {
    const log = record('farm:peek'), o = G.map.objects.find((q) => q.kind === 'farm_' + id);
    G.Actor.place(G.player, 26, 9);
    G.Sim.tap(o.x * 16 + 8, o.y * 16 + 8);
    for (let i = 0; i < 200 && !log.length; i++) G.Sim.update(0.05);
    assert.ok(log.length && log[0].p.text.length > 3, id);
  }
  Object.assign(s.farm, { best: { radish: 9, nope: 1 }, fine: { radish: -3, corn: 7, nope: 2 } });
  F.clean(s);
  assert.deepEqual([s.farm.best, s.farm.fine], [{ radish: 2 }, { corn: 2 }]);
  const old = JSON.parse(G.serialize(s));
  delete old.farm.best; delete old.farm.fine;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual([back.farm.best, back.farm.fine], [{}, {}]);
});
