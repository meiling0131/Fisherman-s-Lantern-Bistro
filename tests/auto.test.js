'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const HOUR = G.SEC_PER_HOUR;
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
/** 只推进机器和运输线，过 hours 个钟头。 */
function run(s, hours) { for (let i = 0; i < Math.round(hours * HOUR * 10); i++) G.Auto.update(0.1, s); }
/** 造好几样东西的一局，还没开门。 */
function works(buildings, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, buildings);
  G.Sim.init(s);
  return s;
}

// ---------- 渔机 ----------

test('没造机器：什么都不动，还是空白存档', () => {
  const s = works({});
  run(s, 5);
  G.Auto.overnight(s, 10);
  assert.deepEqual(s.inv, {});
  assert.equal(G.isBlank(s), true);
});

test('水车一小时捞 3 条，1 级只有小鲫鱼和溪虾，箱子满 12 条就停', () => {
  const s = works({ wheel: 1 });
  run(s, 2.02);
  assert.equal(G.Auto.count(s, 'wheel'), 6);
  run(s, 10);
  assert.equal(G.Auto.count(s, 'wheel'), 12);
  assert.deepEqual(Object.keys(G.Auto.box(s, 'wheel')).sort(), ['crucian', 'shrimp']);
  assert.deepEqual(s.inv, {}, '没有运输线，不会自己进鱼篓');
});

test('机器升一级多一种鱼：水车到金鳟，起网机到金枪鱼', () => {
  const pool = (id, lv) => G.Auto.pool(works({ [id]: lv }), id);
  assert.deepEqual([1, 2, 3, 4, 5].map((lv) => pool('wheel', lv).length), [2, 3, 4, 5, 6]);
  assert.ok(pool('wheel', 4).includes('catfish'));
  assert.deepEqual([1, 2, 3, 4, 5].map((lv) => pool('net', lv).length), [2, 3, 4, 5, 6]);
  assert.ok(pool('net', 5).includes('tuna'));
  assert.ok(pool('wheel', 5).includes('trout') && !pool('wheel', 4).includes('trout'), '水车修到顶，捞得到金鳟');
  for (const lv of [1, 2, 3, 4]) {
    assert.ok(G.BUILDINGS.wheel.rate[lv + 1] > G.BUILDINGS.wheel.rate[lv]);
    assert.ok(G.BUILDINGS.net.cap[lv + 1] > G.BUILDINGS.net.cap[lv]);
  }
});

test('产量：一级不变，往上比从前慢一到两成；箱子没动，装得下更久的', () => {
  const rate = (id) => G.BUILDINGS[id].rate.slice(1), was = { wheel: [3, 4.5, 6, 8, 10], net: [3, 4.5, 6, 8, 10], lumber: [6, 10, 16, 24, 36], quarry: [5, 8, 13, 20, 30] };
  assert.deepEqual([rate('wheel'), rate('net'), rate('lumber'), rate('quarry')], [[3, 4, 5, 6.5, 8], [3, 4, 5, 6.5, 8], [6, 9, 14, 20, 29], [5, 7, 11, 16.5, 24]]);
  for (const id of Object.keys(was)) {
    rate(id).forEach((n, i) => { const k = n / was[id][i]; assert.ok(i ? k >= 0.8 - 1e-9 && k <= 0.9 + 1e-9 : k === 1, `${id} ${i + 1} 级 ${k.toFixed(2)}`); });
    for (let lv = 1; lv <= 5; lv++) assert.ok(G.BUILDINGS[id].cap[lv] >= G.BUILDINGS[id].rate[lv] * 4, `${id} ${lv} 级的箱子装得下半天的`);
  }
});

test('捞什么看缺什么：鱼篓里多的不捞，少的先捞', () => {
  const s = works({ wheel: 4, storage: 3 });
  s.inv = { crucian: 60, shrimp: 60, carp: 0, bass: 60, catfish: 60 };
  run(s, 1.05);
  assert.deepEqual(Object.keys(G.Auto.box(s, 'wheel')), ['carp']);
});

test('有客人点了、料又没了的鱼，排在最前', () => {
  const s = works({ wheel: 4, storage: 3, stove: 3 });
  s.inv = { crucian: 0, shrimp: 0, carp: 0, bass: 0, catfish: 0, veg: 9 };
  G.customers.push({ id: 1, state: 'wait', want: 'catfish_pot', hint: '', order: null, stage: 'lack', patience: 40, patienceMax: 45, actor: {} });
  G.Auto.update(HOUR / G.BUILDINGS.wheel.rate[4] + 0.01, s);
  assert.deepEqual(G.Auto.box(s, 'wheel'), { catfish: 1 });
});

test('划掉的鱼不捞；都划掉了就歇着', () => {
  const s = works({ wheel: 2 });
  assert.equal(G.Auto.toggle(s, 'crucian'), true);
  assert.equal(G.Auto.toggle(s, 'shrimp'), true);
  run(s, 1);
  assert.deepEqual(Object.keys(G.Auto.box(s, 'wheel')), ['carp']);
  G.Auto.toggle(s, 'carp');
  const n = G.Auto.count(s, 'wheel');
  run(s, 2);
  assert.equal(G.Auto.count(s, 'wheel'), n);
  G.Auto.toggle(s, 'carp');
  run(s, 1);
  assert.ok(G.Auto.count(s, 'wheel') > n, '划回来又捞');
});

test('走过去点一下，把箱子搬空；鱼篓装不下的留在箱子里', () => {
  const s = works({ wheel: 1 });
  run(s, 6);
  const log = record('auto:collect');
  const r = G.Auto.collect(s, 'wheel');
  assert.equal(total(r.got), 12);
  assert.equal(r.left, 0);
  assert.equal(total(s.inv), 12);
  assert.equal(log.length, 1);
  assert.equal(G.Auto.collect(s, 'wheel'), null, '空箱子搬不出东西');
  run(s, 6);
  s.inv.clam = G.fishCap(s) - 12 - 5;
  const q = G.Auto.collect(s, 'wheel');
  assert.equal(total(q.got), 5);
  assert.equal(q.left, 7);
  assert.equal(G.Auto.count(s, 'wheel'), 7);
});

// ---------- 鱼笼 ----------

test('鱼笼每级多一只：装得更多，进得更快，收一只就全收', () => {
  const s = works({ restaurant: 4 });
  const cap = G.Trap.cap(s), every = G.Trap.every(s);
  const spots = () => G.map.objects.filter((o) => o.act === 'trap');
  assert.equal(spots().length, 1);
  for (let lv = 1; lv <= 4; lv++) {
    s.buildings.traps = lv;
    G.Map.refresh(G.map, s);
    assert.equal(spots().length, 1 + lv);
    assert.ok(G.Trap.cap(s) > cap && G.Trap.every(s) < every);
  }
  assert.equal(G.Trap.cap(s), cap * 3);
  s.trap.hauls = 1;
  G.Trap.overnight(s);
  s.buildings.storage = 3;
  assert.equal(total(G.Trap.haul(s).got), cap * 3);
  assert.equal(G.Trap.count(s), 0);
});

test('多出来的鱼笼都摆在西岸浅水里，不挡东岸的鱼汛，都有地方站', () => {
  const s = works({ traps: 4 });
  const traps = G.map.objects.filter((o) => o.act === 'trap');
  for (const o of traps.slice(1)) {
    const i = o.y * G.map.w + o.x;
    assert.equal(G.map.terrain[i], G.T.SHALLOW, `(${o.x},${o.y})`);
    assert.ok(o.x < G.Map.riverCenter(o.y) - 1, '在河中线西边');
    assert.equal(G.map.zone[i], G.Z.NONE, '鱼不往笼子上撞');
  }
  for (const o of traps) for (const t of o.stands) {
    assert.ok(G.Map.walkable(G.map, t.x, t.y) && !G.Map.isWater(G.map, t.x, t.y), `站位 (${t.x},${t.y})`);
    assert.ok(G.Path.find(G.map, 24, 22, t.x, t.y), `走得到 (${t.x},${t.y})`);
  }
});

test('点对岸的笼子，去近的那只收', () => {
  const s = works({ traps: 4 });
  const far = G.map.objects.filter((o) => o.act === 'trap').pop();
  G.Actor.place(G.player, 16, 14);
  assert.equal(G.Sim.visit(far), 'use');
  assert.equal(G.player.intent.obj.x, 13, '不绕过桥去对岸');
});

// ---------- 运输线 ----------

test('1 级运输线：鱼笼和水车的鱼自己进鱼篓，海边的还得自己搬', () => {
  const s = works({ wheel: 2, net: 1, pier: 1, line: 1, storage: 2 });
  s.trap.hauls = 1;
  s.trap.fish = { crucian: 10, shrimp: 10 };
  assert.deepEqual(['trap', 'wheel', 'net'].map((k) => G.Auto.linked(s, k)), [true, true, false]);
  run(s, 3.1);
  assert.ok(total(s.inv) > 15, `进了 ${total(s.inv)} 条`);
  assert.ok(G.Auto.count(s, 'net') >= 9, '海边的还在箱子里');
  assert.equal((s.inv.clam || 0) + (s.inv.crab || 0), 0);
});

test('2 级运输线：海边的也送回来，菜园熟了自己收', () => {
  const s = works({ net: 2, pier: 1, line: 2, garden: 1 });
  s.garden.ripe = true;
  run(s, 2);
  assert.ok((s.inv.clam || 0) + (s.inv.crab || 0) + (s.inv.sardine || 0) >= 6);
  assert.equal(s.inv.veg, 4);
  assert.equal(s.garden.ripe, false);
});

test('到站才算进库：路上的存档时回箱子，一条不多一条不少', () => {
  const s = works({ wheel: 1, line: 1 });
  s.auto.box.wheel = { crucian: 5 };
  s.trap.hauls = 1;                                             // 笼子空着，只看水车
  G.Auto.toggle(s, 'crucian'); G.Auto.toggle(s, 'shrimp');      // 别再捞新的
  let seen = false;
  for (let i = 0; i < 600; i++) {
    G.Auto.update(0.1, s);
    const road = G.Auto.cargo.reduce((n, c) => n + total(c.load), 0);
    if (road) seen = true;
    assert.equal((s.inv.crucian || 0) + (s.auto.box.wheel.crucian || 0) + road, 5);
    const snap = G.Sim.snapshot();
    assert.equal((snap.inv.crucian || 0) + (snap.auto.box.wheel.crucian || 0), 5);
  }
  assert.ok(seen, '看得见鱼在路上');
  assert.equal(s.inv.crucian, 5);
});

test('机器最多把鱼篓装到八成五，给手抓的留位置', () => {
  const s = works({ wheel: 5, line: 1, restaurant: 5 });
  s.trap.hauls = 1;
  run(s, 14);
  const cap = G.fishCap(s);
  assert.ok(G.fishCount(s) <= Math.floor(cap * 0.85), `${G.fishCount(s)}/${cap}`);
  assert.ok(G.fishCount(s) >= cap * 0.6, `${G.fishCount(s)}/${cap}`);
});

test('每种鱼都留一点，不会被便宜的占满', () => {
  const s = works({ wheel: 4, net: 4, pier: 1, line: 2, storage: 3, restaurant: 5 });
  s.trap.hauls = 1;
  run(s, 16);
  for (const sp of ['crucian', 'shrimp', 'carp', 'bass', 'catfish', 'clam', 'crab', 'sardine', 'bream', 'squid']) assert.ok(s.inv[sp] >= 5, `${sp} 只有 ${s.inv[sp] || 0}`);
});

test('连上水槽以后，笼里留六条给老汤锅', () => {
  const s = works({ line: 1, storage: 3 });
  s.trap.hauls = 1;
  s.pot.got = true;
  s.trap.fish = { crucian: 5, shrimp: 5 };
  run(s, 0.4);
  assert.ok(G.Trap.count(s) >= 6);
  s.pot.line = 0;                                 // 汤锅歇火了，就不用留
  run(s, 1);
  assert.ok(G.Trap.count(s) < 6);
});

test('鱼宴要用的鱼多备一倍', () => {
  const s = works({ wheel: 3, storage: 3 });
  const plain = G.Auto.target(s, 'carp');
  s.day = 5; s.feast = { day: 5, theme: 'carp' };
  assert.equal(G.Auto.target(s, 'carp'), plain * 2);
});

test('过一夜：没有运输线，箱子满着等人；有运输线，早上鱼篓里就有鱼', () => {
  const a = works({ wheel: 2 });
  G.Auto.overnight(a, 8);
  assert.equal(G.Auto.count(a, 'wheel'), 20);
  assert.deepEqual(a.inv, {});
  const b = works({ wheel: 2, line: 1, storage: 3 });
  b.trap.hauls = 1;
  G.Trap.overnight(b);
  G.Auto.overnight(b, 8);
  assert.ok(total(b.inv) >= 30, `只有 ${total(b.inv)} 条`);
  assert.ok(G.fishCount(b) <= G.fishCap(b) * 0.85);
});

test('睡一觉，路上的东西都到了站', () => {
  const s = works({ wheel: 1, line: 1 });
  s.auto.box.wheel = { crucian: 5 };
  while (!G.Auto.cargo.length) G.Auto.update(0.1, s);
  G.Sim.sleep();
  assert.equal(G.Auto.cargo.length, 0);
  assert.ok(s.inv.crucian >= 1);
  G.Sim.nextDay();
  assert.ok(total(s.inv) >= 5, '夜里也没停');
});

test('4 级运输线：青菜大米香料低了就补，照价付钱，能关', () => {
  const s = works({ line: 4, restaurant: 4, stove: 4 });
  for (const id of Object.keys(G.RECIPES)) if (G.RECIPES[id].hidden) s.known[id] = 1;
  s.coins = 1000;
  run(s, 1.5);
  const want = G.Auto.stock(s);
  for (const it of ['veg', 'rice', 'spice']) assert.ok(s.inv[it] >= want * 0.7, `${it} ${s.inv[it]}/${want}`);
  assert.equal(s.coins, 1000 - s.inv.veg * 5 - s.inv.rice * 6 - s.inv.spice * 8);
  const coins = s.coins;
  s.auto.buy = false;
  s.inv.veg = 0;
  run(s, 1);
  assert.equal(s.inv.veg, 0);
  assert.equal(s.coins, coins);
});

test('货郎专线没钱就不买，不会欠账；菜单上用不着的不买', () => {
  const s = works({ line: 4, restaurant: 4 });      // 1 档灶台：菜谱里没有要米要菜的
  s.coins = 500;
  run(s, 1);
  assert.equal(s.coins, 500, '现在没有哪道菜用得上');
  s.buildings.stove = 4;
  s.coins = 12;
  run(s, 2);
  assert.ok(s.coins >= 0);
});

test('5 级运输线：做好的菜自己漂到桌边', () => {
  const s = works({ line: 5, restaurant: 4 });
  s.open = true;
  s.dishes.grilled_fish = 1;
  const c = G.Restaurant.spawn('traveler', { seed: 5, ask: 'grilled_fish' });
  const at = G.map.restaurant.tables[c.table].chair;
  G.Actor.place(c.actor, at.x, at.y);
  Object.assign(c, { state: 'wait', want: 'grilled_fish', patience: 45, patienceMax: 45 });
  G.Restaurant.settle(s);
  assert.equal(c.order, 'grilled_fish');
  const log = record('customer:served');
  for (let i = 0; i < 80 && c.state === 'wait'; i++) G.Auto.update(0.1, s);
  assert.equal(c.state, 'eat');
  assert.equal(log.length, 1);
  assert.equal(c.helper, true, '不算老板娘亲手端的');
});

test('阿舟那碗汤不让水道端：得她自己来', () => {
  const s = works({ line: 5, restaurant: 4 });
  s.dishes.carp_soup = 1;
  const c = G.Restaurant.host(s, 'carp_soup');
  c.order = 'carp_soup';
  for (let i = 0; i < 80; i++) G.Auto.update(0.1, s);
  assert.equal(c.state, 'wait');
});

// ---------- 建造 ----------

test('起网机要先有码头', () => {
  const s = works({ restaurant: 3 });
  Object.assign(s, { day: 12, coins: 1e6, wood: 1e4, stone: 1e4 });
  const r = G.Building.canUpgrade(s, 'net');
  assert.equal(r.ok, false);
  assert.deepEqual(r.reasons.map((q) => q.code), ['need']);
  assert.match(r.reasons[0].text, /码头/);
  s.buildings.pier = 1;
  assert.equal(G.Building.canUpgrade(s, 'net').ok, true);
});

test('加急：付现钱，当场完工；钱不够就慢慢等', () => {
  const s = works({ restaurant: 2 });
  assert.equal(G.Building.rush(s, 'wheel'), false, '没在施工');
  Object.assign(s, { day: 7, coins: G.BUILDINGS.wheel.levels[1].coins, wood: 100, stone: 100 });
  assert.equal(G.Building.start(s, 'wheel'), true);
  const cost = G.Building.rushCost(s, 'wheel');
  assert.ok(cost > 0);
  s.coins = cost - 1;
  assert.equal(G.Building.rush(s, 'wheel'), false);
  assert.equal(s.buildings.wheel, 0);
  s.coins = cost + 5;
  const log = record('build:done');
  assert.equal(G.Building.rush(s, 'wheel'), true);
  assert.equal(s.buildings.wheel, 1);
  assert.equal(s.coins, 5);
  assert.deepEqual(s.sites, []);
  assert.equal(log.length, 1);
});

test('加急的价钱跟着剩下的工时和造价走', () => {
  const s = works({ restaurant: 6 });
  s.sites = [{ id: 'wheel', toLevel: 1, hoursLeft: 2, hoursTotal: 2 }];
  const small = G.Building.rushCost(s, 'wheel');
  s.sites[0].hoursLeft = 1;
  assert.ok(G.Building.rushCost(s, 'wheel') < small);
  s.sites = [{ id: 'wheel', toLevel: 5, hoursLeft: 2, hoursTotal: 8 }];
  assert.ok(G.Building.rushCost(s, 'wheel') > small * 5);
});

test('仓库能盖到 6 级，生鲜上限 1200', () => {
  const s = works({ storage: 6 });
  assert.equal(G.fishCap(s), 1200);
  s.buildings.storage = 4;
  assert.equal(G.fishCap(s), 400);
});

// ---------- 点得到，指得到 ----------

test('水车、起网机都有地方站；走过去点一下就搬空，空着就打开建造面板', () => {
  const s = works({ wheel: 1, net: 1, pier: 1, restaurant: 3 });
  for (const id of ['wheel', 'net']) {
    const plot = G.map.objects.find((o) => o.act === 'build' && o.id === id);
    assert.ok(plot, id);
    const t = G.Map.standTile(G.map, plot, G.player.x, G.player.y);
    assert.ok(t && G.Path.find(G.map, 24, 22, t.x, t.y), `${id} 走得到`);
    s.auto.box[id] = {};
    const ui = record('ui:open');
    const go = () => { assert.equal(G.Sim.visit(plot), 'use'); for (let i = 0; i < 900 && G.player.intent; i++) G.Sim.update(0.05); };
    s.auto.box[id] = id === 'wheel' ? { crucian: 4 } : { clam: 4 };
    const before = total(s.inv);
    go();
    assert.ok(total(s.inv) >= before + 4, `${id} 搬空了`);
    assert.equal(ui.length, 0);
    s.auto.box[id] = {};
    for (const sp of G.Auto.pool(s, id)) G.Auto.toggle(s, sp);
    go();
    assert.deepEqual(ui.map((e) => e.p), [{ panel: 'build', id }]);
  }
});

test('动作键：站在水车旁边是「收鱼」', () => {
  const s = works({ wheel: 1 });
  s.auto.box.wheel = { crucian: 3 };
  const plot = G.map.objects.find((o) => o.id === 'wheel' && o.act === 'build');
  const t = G.Map.standTile(G.map, plot, G.player.x, G.player.y);
  G.fish.length = 0;
  G.Actor.place(G.player, t.x, t.y);
  assert.equal(G.Sim.near().label, '收鱼');
  G.Sim.act();
  assert.equal(s.inv.crucian, 3);
});

test('料用完了：没接运输线就指去收水车，接上了就不催人跑', () => {
  const s = works({ wheel: 2 });
  s.open = true;
  s.trap.hauls = 1; s.trap.fish = {};
  s.auto.box.wheel = { carp: 9 };
  assert.equal(G.Sim.restock().obj.id, 'wheel');
  s.trap.fish = { crucian: 9 };
  G.Actor.place(G.player, 16, 13);
  assert.equal(G.Sim.restock().obj.act, 'trap', '哪个近去哪个');
  s.buildings.line = 1;
  const r = G.Sim.restock();
  assert.ok(!r || !r.obj, '接上水槽就不用去收了');
});

test('旧存档读进来：新建筑都是 0，机器的箱子都空着', () => {
  const old = JSON.parse(G.serialize(fresh()));
  for (const id of ['traps', 'wheel', 'net', 'line']) delete old.buildings[id];
  delete old.auto;
  const s = G.deserialize(JSON.stringify(old));
  assert.equal(s.buildings.wheel, 0);
  assert.equal(s.buildings.traps, 0);
  assert.deepEqual(s.auto.box.wheel, {});
  assert.equal(s.auto.buy, true);
});
