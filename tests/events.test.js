'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const E = () => G.Events;
const DT = 0.05;
function start(o, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, (o && o.levels) || {});
  if (o && o.day) { s.day = o.day; s.daily = G.newDaily(o.day); }
  if (o && o.card) s.daily.plan = o.card;
  G.Sim.init(s);
  return s;
}
/** 只推进事件和鱼。 */
function run(seconds, cond) {
  let t = 0;
  while (t < seconds && !(cond && cond())) {
    G.Events.update(DT, G.Sim.ctx);
    G.Fishing.update(DT, G.Sim.ctx);
    t += DT;
  }
  return t;
}

// ---------- 鱼汛 ----------

test('鱼汛的时刻：第 1 天只有一次；之后上午下午各一次；鱼汛日一早就先来一次', () => {
  const LONG = 36 / G.SEC_PER_HOUR;                    // 一汛多久（游戏小时）
  assert.deepEqual(E().runTimes(1, ''), [9.8]);
  for (let d = 1; d < 60; d++) for (const at of E().runTimes(d, 'run')) assert.ok(at + LONG <= 11 || (at >= 15 && at + LONG <= 17), `第 ${d} 天 ${at.toFixed(2)} 点那趟和开门撞上了`);      // 14 点收牌，留一个钟头送走客人
  for (let d = 2; d < 30; d++) {
    const t = E().runTimes(d, '');
    assert.equal(t.length, 2);
    assert.ok(t[0] >= 8 && t[1] >= 14.4, '早上别太早；午市的客人走了再来：' + t.join());
    assert.deepEqual(E().runTimes(d, ''), t, '同一天每次算都一样');
    assert.equal(E().runTimes(d, 'run').length, 3);
    assert.ok(E().runTimes(d, 'run')[0] < 7.5);
  }
});

test('到点就来，只来一次；报一次开始、一次结束', () => {
  const s = start();
  const log = record('run:start', 'run:end');
  s.clock = 9.7;
  run(1);
  assert.equal(E().run, null);
  s.clock = 9.81;
  run(0.2);
  assert.ok(E().run);
  assert.equal(E().run.kind, 'river');
  run(60, () => !E().run);
  assert.equal(E().run, null);
  run(5);
  assert.deepEqual(log.map((e) => e.evt), ['run:start', 'run:end']);
});

test('读档时已经过了钟点的鱼汛不补', () => {
  const s = start();
  s.clock = 11.5;
  run(1);
  assert.equal(E().run, null);
  assert.equal(s.daily.fired.am, 1);
});

test('一共 28 条，最后一条是大个头；听涛和鱼汛日各多 8 条', () => {
  const count = (o, perk) => {
    const s = start(o);
    if (perk) s.perks[perk] = 1;
    G.fish.length = 0;
    const seen = new Map();
    E().startRun('river');
    run(60, () => { for (const f of G.fish) if (f.run) seen.set(f.id, f); return !E().run; });
    return [...seen.values()];
  };
  const a = count();
  assert.equal(a.length, 28);
  assert.equal(a.filter((f) => f.big).length, 1);
  assert.equal(a[a.length - 1].big, true);
  assert.equal(count({}, 'tide').length, 36);
  assert.equal(count({ day: 2, card: 'run' }).length, 36);
});

test('四条一群，同一种鱼挨在一起走，群和群之间有空当', () => {
  start({ levels: { workshop: 1 } });
  G.fish.length = 0;
  E().startRun('river');
  const born = new Map();
  let t = 0;
  run(60, () => {
    t += DT;
    for (const f of G.fish) if (f.run && !born.has(f.id)) born.set(f.id, { f, t });
    return !E().run;
  });
  const all = [...born.values()];
  let last = -9;
  for (let k = 0; k < 7; k++) {
    const g = all.slice(k * 4, k * 4 + 4);
    assert.ok(g[0].t - last > 1.5, `第 ${k + 1} 群跟上一群隔开`);
    assert.ok(g[3].t - g[0].t < 1.2, `第 ${k + 1} 群一起到`);
    assert.equal(new Set(g.filter((x) => !x.f.big).map((x) => x.f.sp)).size, 1);
    last = g[3].t;
  }
});

test('徒手时来的都是抓得住的鱼；有了鱼叉来更大的', () => {
  const kinds = (level) => {
    start({ levels: { workshop: level } });
    G.fish.length = 0;
    const got = new Set();
    E().startRun('river');
    run(60, () => { for (const f of G.fish) if (f.run) got.add(f.sp); return !E().run; });
    return [...got];
  };
  for (const sp of kinds(0)) assert.ok(G.FISH[sp].hand > 0, sp);
  assert.ok(kinds(1).includes('carp'));
  for (const sp of kinds(1)) assert.ok(G.FISH[sp].tier <= 1);
  assert.ok(kinds(2).includes('bass'));
});

test('鱼一路在河里，顺着东岸走，离岸够得着', () => {
  start();
  G.fish.length = 0;
  E().startRun('river');
  let far = 0, all = 0;
  run(60, () => {
    for (const f of G.fish) {
      if (!f.run || f.out) continue;
      const z = G.Map.zoneAt(G.map, f.x, f.y);
      assert.ok(z.startsWith('river'), `${(f.x / 16).toFixed(1)},${(f.y / 16).toFixed(1)} 是 ${z}`);
      all++;
      if (f.x / 16 < G.Map.riverCenter(f.y / 16)) far++;
    }
    return !E().run;
  });
  assert.ok(all > 0 && far === 0);
});

test('第 3 天起有鱼叉，下午那次在浅海（没有鱼宴的日子）', () => {
  const s = start({ day: 6, levels: { workshop: 1 } });
  s.clock = E().runTimes(6, '')[1] + 0.01;
  s.daily.fired.am = 1;
  G.fish.length = 0;
  run(3);
  assert.equal(E().run.kind, 'sea');
  assert.ok(G.fish.some((f) => f.run && f.sp === 'sardine'));
  run(60, () => {
    for (const f of G.fish) if (f.run && !f.out) assert.ok(G.Map.zoneAt(G.map, f.x, f.y).startsWith('sea'), G.Map.zoneAt(G.map, f.x, f.y));
    return !E().run;
  });
});

/** 在玩家脚边放一条鱼汛里的鱼，抓起来。 */
function grab(sp) {
  const p = G.player;
  p.cooldown = 0;
  const f = G.Fishing.add(sp || 'clam', p.x + 4, p.y, { k: 1, run: { kind: 'river', lane: 0, v: 0, end: 99, phase: 0 } });
  G.Fishing.strike(G.Sim.ctx, f.x, f.y);
  for (let t = 0; t < 0.2; t += DT) G.Fishing.update(DT, G.Sim.ctx);
}

test('汛里连抓 5 条多送 1 条；每条渔火 +1；鱼篓满了照样装', () => {
  const s = start();
  G.fish.length = 0;
  G.addItem(s, 'shrimp', 30);
  E().startRun('river');
  G.fish.length = 0;
  const log = record('run:bonus');
  for (let i = 0; i < 5; i++) grab();
  assert.equal(E().run.caught, 5);
  assert.equal(E().run.streak, 5);
  assert.equal(s.inv.clam, 6);
  assert.equal(log.length, 1);
  assert.equal(s.glow, 5);
});

test('落空一次，连抓从头数', () => {
  const s = start();
  E().startRun('river');
  G.fish.length = 0;
  for (let i = 0; i < 4; i++) grab();
  G.player.cooldown = 0;
  G.Fishing.strike(G.Sim.ctx, G.player.x + 20, G.player.y);
  for (let t = 0; t < 0.2; t += DT) G.Fishing.update(DT, G.Sim.ctx);
  assert.equal(E().run.streak, 0);
  assert.equal(E().run.best, 4);
  assert.equal(s.inv.clam, 4);
});

test('平时鱼篓满了抓不了；鱼汛里出手更快', () => {
  const s = start();
  G.addItem(s, 'shrimp', 30);
  assert.equal(G.Fishing.strike(G.Sim.ctx, G.player.x + 5, G.player.y), 'full');
  E().startRun('river');
  G.Fishing.strike(G.Sim.ctx, G.player.x + 5, G.player.y);
  assert.equal(G.player.cooldown, 0.25);
});

// ---------- 馋猫 ----------

function catDay(seed) {
  const s = start({}, seed);
  s.clock = 13.6;
  s.dishes.grilled_fish = 2;
  s.dishes.clam_soup = 1;
  run(30, () => E().cat && E().cat.state === 'wait');
  assert.equal(E().cat.state, 'wait');
  return s;
}

test('馋猫：出餐台有菜的下午才来，走到出餐台边', () => {
  const s = start();
  s.clock = 13.6;
  run(5);
  assert.equal(E().cat, null, '没有菜就不来');
  s.dishes.grilled_fish = 1;
  const log = record('cat:come', 'cat:wait');
  run(30, () => E().cat && E().cat.state === 'wait');
  assert.deepEqual(log.map((e) => e.evt), ['cat:come', 'cat:wait']);
  const c = G.map.restaurant.pickup[0];
  assert.ok(G.dist(E().cat.actor.x, E().cat.actor.y, c.x * 16 + 8, c.y * 16 + 8) < 48);
});

test('不管它：5 秒后叼走一份菜', () => {
  const s = catDay();
  const log = record('cat:steal');
  const before = Object.values(s.dishes).reduce((a, b) => a + b, 0);
  run(5.2);
  assert.equal(Object.values(s.dishes).reduce((a, b) => a + b, 0), before - 1);
  assert.equal(log.length, 1);
  run(30, () => !E().cat);
  assert.equal(E().cat, null);
  run(10);
  assert.equal(E().cat, null, '一天只来一次');
});

test('叼走的是完美菜或鲜鱼菜时，成色也跟着少，不会对不上数', () => {
  const s = start();
  s.clock = 13.6;
  s.dishes.grilled_fish = 1; s.fine.grilled_fish = 1; s.daily.premium.grilled_fish = 1;
  run(40, () => s.dishes.grilled_fish === 0);
  assert.equal(s.fine.grilled_fish, 0);
  assert.equal(s.daily.premium.grilled_fish, 0);
});

test('赶走它：什么都不少', () => {
  const s = catDay();
  assert.equal(E().pickCat(E().cat.actor.x, E().cat.actor.y - 5), true);
  assert.equal(E().shoo(s), true);
  run(30, () => !E().cat);
  assert.equal(s.dishes.grilled_fish + s.dishes.clam_soup, 3);
  assert.equal(s.cat.fed, 0);
});

test('喂它：用掉最便宜的一条鱼；没鱼喂不了', () => {
  const s = catDay();
  assert.equal(E().feed(s), false);
  s.inv.bass = 1; s.inv.crucian = 2;
  assert.equal(E().feed(s), true);
  assert.deepEqual([s.inv.bass, s.inv.crucian, s.cat.fed], [1, 1, 1]);
  run(30, () => !E().cat);
  assert.equal(s.dishes.grilled_fish + s.dishes.clam_soup, 3);
});

test('喂过三次就住下：不再偷菜，天天早上叼鱼来', () => {
  const s = catDay();
  s.cat.fed = 2;
  s.inv.crucian = 1;
  const log = record('cat:home', 'cat:gift', 'cat:steal');
  E().feed(s);
  assert.equal(s.cat.home, true);
  assert.equal(E().cat.state, 'home');
  run(20);
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.ok(E().cat, '第二天它还在店里');
  assert.equal(E().cat.state, 'home');
  assert.deepEqual(log.map((e) => e.evt), ['cat:home', 'cat:gift']);
  assert.equal(G.fishCount(s), 2);
});

// ---------- 旅行团 ----------

test('旅行团想吃同一道；料不够先在外头等，收市了就不来了', () => {
  const s = start({ day: 2, card: 'tour', levels: { restaurant: 4 } });
  s.inv = { crucian: 2, crab: 5 };
  s.clock = 11.7;
  G.Restaurant.setOpen(s, true);
  const none = G.Restaurant.arrivalRate;
  G.Restaurant.arrivalRate = () => 0;
  try {
    run(12);
    assert.equal(G.customers.length, 6);
    assert.equal(G.customers.filter((c) => c.ask === 'steamed_crab').length, 6, '螃蟹做得出最多份');
    G.customers.length = 0;
    G.Restaurant.init(G.map, s);
    s.inv = { crab: 2 };
    s.clock = 18.1;
    run(6);
    assert.equal(G.customers.length, 2);
    G.Restaurant.setOpen(s, false);
    s.inv = { crab: 9 };
    run(6);
    assert.equal(G.customers.length, 2);
  } finally { G.Restaurant.arrivalRate = none; }
});

test('旅行团：中午和傍晚各来 6 位；没开门就不来', () => {
  const s = start({ day: 2, card: 'tour', levels: { restaurant: 4 } });
  s.inv.crucian = 20;
  G.Restaurant.setOpen(s, true);
  const log = record('tour:come', 'customer:arrive');
  s.clock = 11.7;
  run(20);
  assert.equal(log.filter((e) => e.evt === 'customer:arrive').length, 6);
  assert.equal(log.filter((e) => e.evt === 'tour:come').length, 1);
  s.clock = 18.1;
  run(1);
  assert.equal(log.filter((e) => e.evt === 'tour:come').length, 2);
  const t = start({ day: 2, card: 'tour' });
  t.clock = 11.7;
  run(20);
  assert.equal(G.customers.length, 0);
});

// ---------- 快到饭点了 ----------

test('午市、晚市前各提醒一声，报出餐台还有几份菜', () => {
  const s = start({ day: 2 });
  s.daily.fired.am = s.daily.fired.pm = 1;
  s.dishes = { grilled_fish: 2, big_soup: 3 };
  const log = record('rush:soon');
  s.clock = 10.35;
  run(0.2);
  assert.equal(log.length, 0);
  s.clock = 10.41;
  run(1);
  assert.deepEqual(log.map((e) => e.p), [{ key: 'lunch', n: 5 }]);
  s.dishes = {};
  s.clock = 16.41;
  run(1);
  assert.deepEqual(log.map((e) => e.p).slice(1), [{ key: 'dinner', n: 0 }]);
});

test('鱼汛还没过去，午市的提醒先等等', () => {
  const s = start();
  const log = record('rush:soon');
  s.clock = 9.81;
  run(0.2);
  assert.ok(E().run);
  s.clock = 10.5;
  run(1);
  assert.equal(log.length, 0);
  run(60, () => !E().run);
  run(0.2);
  assert.equal(log.length, 1);
});

test('读档时已经到了饭点，就不提醒了', () => {
  const s = start({ day: 2 });
  const log = record('rush:soon');
  s.clock = 13;
  run(1);
  s.clock = 19;
  run(1);
  assert.equal(log.length, 0);
});

// ---------- 日程 ----------

test('早市、夜宵的日子，日程跟着改；上午那趟鱼汛也提前，不和开门撞上', () => {
  const s = fresh();
  s.day = 2; s.daily = G.newDaily(2);
  G.Sim.init(s);
  const row = (kind) => G.Events.timetable(s).find((x) => x.kind === kind), run = row('run').from;
  s.daily.early = 1; s.daily.late = 1;
  assert.deepEqual([row('lunch').from, row('lunch').to, row('dinner').from, row('dinner').to], [10, 14, 17, 23]);
  assert.equal(row('run').from, run - 1);
});

test('他回来那天，日程里没有晚市，也不提醒备料', () => {
  const s = fresh();
  s.tale.from = 1; s.day = 24; s.daily = G.newDaily(24);
  G.Sim.init(s);
  assert.deepEqual(G.Events.timetable(s).map((x) => x.kind).filter((k) => k === 'lunch' || k === 'dinner'), ['lunch']);
  const log = record('rush:soon');
  s.clock = 16.6;
  run(1);
  assert.equal(log.filter((e) => e.p.key === 'dinner').length, 0);
});

test('日程：一天的事按钟点排好，货船第 2 天起才有', () => {
  const s = fresh();
  G.Sim.init(s);
  assert.deepEqual(G.Events.timetable(s).map((x) => x.kind), ['run', 'lunch', 'dinner'], '第 1 天');
  s.day = 2; s.daily = G.newDaily(2);
  const list = G.Events.timetable(s);
  assert.deepEqual(list.filter((x) => x.kind === 'boat').map((x) => [x.from, x.to]), [[G.Boat.FROM, G.Boat.TO]]);
  assert.deepEqual(list.filter((x) => x.kind === 'run').map((x) => x.from), G.Events.runTimes(2, ''));
  assert.deepEqual(list.map((x) => x.from), list.map((x) => x.from).sort((a, b) => a - b), '早的在前');
  s.daily.plan = 'run';
  assert.equal(G.Events.timetable(s).filter((x) => x.kind === 'run').length, 3, '抽到鱼汛签多一次');
});

test('日程里写着鱼汛去河里还是海边，和真来的一样', () => {
  for (const [day, workshop, theme, day0] of [[6, 1, '', 0], [3, 0, '', 0], [7, 2, 'sea', 9], [8, 2, 'river', 9]]) {
    const s = fresh();
    s.day = day; s.daily = G.newDaily(day); s.buildings.workshop = workshop;
    if (theme) s.feast = { day: day0, theme };
    G.Sim.init(s);
    if (theme) s.feast = { day: day0, theme };
    const log = record('run:start');
    for (const x of G.Events.timetable(s).filter((q) => q.kind === 'run')) {
      log.length = 0;
      G.Events.run = null;
      s.clock = x.from;
      G.Events.update(0.01, G.Sim.ctx);
      assert.equal(log.length, 1, `第 ${day} 天 ${x.from.toFixed(1)} 点`);
      assert.equal(x.sea, log[0].p.kind === 'sea', `第 ${day} 天 ${x.from.toFixed(1)} 点去哪`);
    }
  }
});
