'use strict';
// 「歇到开门」：快进到开门前一刻，世界照走，点一下就停。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const FRAME = 1 / 60, HOUR = G.SEC_PER_HOUR;
const S = () => G.Sim;

/** 第 day 天 clock 点，人在店门口，料够一轮；馋猫和两趟鱼汛今天都来过了，不来打岔。 */
function start(clock, more) {
  const o = Object.assign({ day: 3, inv: { crucian: 20 }, seed: 1 }, more);
  const s = fresh(o.seed);
  s.day = o.day;
  s.daily = G.newDaily(s.day);
  s.clock = clock;
  s.stats.served = 1;
  s.trap.hauls = 1;
  Object.assign(s.daily.fired, { cat: 1, am: 1, pm: 1 });
  Object.assign(s.buildings, o.b);
  Object.assign(s.inv, o.inv);
  if (o.set) o.set(s);
  G.Sim.init(s);
  G.Actor.place(G.player, 23, 22);
  return s;
}
/** 一帧一帧地跑，到不歇了为止；返回过了几秒（真的秒）。 */
function doze(limit) {
  let t = 0;
  while (S().resting && t < (limit || 20)) { S().update(FRAME); t += FRAME; }
  return t;
}
const run = (sec, cond) => { for (let t = 0; t < sec; t += 0.05) { S().update(0.05); if (cond && cond()) return true; } return !cond; };
function staff(s, ...jobs) {
  s.buildings.house1 = 3;
  G.Residents.sync(s);
  jobs.forEach((job, i) => { s.residents[i].job = job; });
  G.Residents.init(G.map, s);
}

// ---------- 快进 ----------

test('早上歇一觉：几秒就到，停在开门前一刻，不多不少；接着到点自己开门', () => {
  const s = start(6.5);
  assert.equal(S().restWhy(), '');
  assert.equal(S().rest(), true);
  const t = doze();
  assert.ok(t > 2 && t < 5.5, `用了 ${t.toFixed(1)} 秒`);
  assert.equal(S().resting, null);
  assert.ok(s.clock > 10.8 && s.clock < 11, `停在 ${s.clock.toFixed(2)} 点`);
  assert.equal(s.open, false);
  assert.ok(run(6, () => s.open), '自己开门');
});

test('下午也一样：收了午市，歇到 17 点前', () => {
  const s = start(14.6);
  S().rest();
  doze();
  assert.ok(s.clock > 16.8 && s.clock < 17, `停在 ${s.clock.toFixed(2)} 点`);
});

test('快进是平滑的：慢慢起步，慢慢停，钟一帧帧往前走，不跳', () => {
  const s = start(6.5), step = [];
  S().rest();
  while (S().resting) { const from = s.clock; S().update(FRAME); step.push(s.clock - from); }
  const top = Math.max(...step);
  assert.ok(step.every((d) => d > 0));
  assert.ok(top < 0.06, `一帧最多走 ${(top * 60).toFixed(1)} 分钟`);
  assert.ok(step[0] < top / 4 && step[step.length - 2] < top / 3, '两头慢');
  for (let i = 1; i < step.length - 1; i++) assert.ok(Math.abs(step[i] - step[i - 1]) < top * 0.2, `第 ${i} 帧快慢变得太急`);
});

test('卡了一帧也不会睡过头', () => {
  const s = start(10.3);
  S().rest();
  for (let i = 0; i < 40 && S().resting; i++) S().update(0.1);
  assert.equal(S().resting, null);
  assert.ok(s.clock < 11, `${s.clock.toFixed(2)} 点`);
});

// ---------- 世界照走 ----------

test('歇着的时候世界照走：工地、笼子、机器、帮手的收获，和醒着等一样多', () => {
  const total = (rest) => {
    const sum = { hours: 0, trap: 0, wheel: 0, fish: 0, wood: 0 };
    for (const seed of [1, 2, 3, 4]) {
      const s = start(6.5, { seed, b: { wheel: 1, storage: 4, restaurant: 3 }, inv: { crucian: 20 } });
      staff(s, 'fisher', 'laborer', 'fisher');
      s.construction = { id: 'storage', toLevel: 5, hoursLeft: 9, hoursTotal: 9 };
      const from = G.fishCount(s), wood = s.wood;
      if (rest) { S().rest(); doze(); } else run(20 * HOUR, () => s.clock >= 10.89);
      assert.ok(s.clock > 10.85 && s.clock < 11);
      sum.hours += s.construction.hoursLeft;
      sum.trap += G.Trap.count(s);
      sum.wheel += G.Auto.count(s, 'wheel');
      sum.fish += G.fishCount(s) - from + s.residents.reduce((n, r) => n + G.Residents.bag(r), 0);
      sum.wood += s.wood - wood + s.stone;
    }
    return sum;
  };
  const awake = total(false), asleep = total(true);
  assert.ok(awake.trap > 4 && awake.wheel > 4 && awake.fish > 4 && awake.wood > 4, JSON.stringify(awake));
  assert.ok(Math.abs(asleep.hours - awake.hours) < 0.3, `工地 ${asleep.hours} / ${awake.hours}`);
  for (const k of ['trap', 'wheel', 'fish', 'wood']) assert.ok(asleep[k] >= awake[k] * 0.8, `${k}：歇着 ${asleep[k]}，醒着 ${awake[k]}`);
});

test('歇完报一声多了些什么：鱼、木头、石头，没变的不提', () => {
  const s = start(6.5, { b: { restaurant: 3, storage: 4 } });
  staff(s, 'fisher', 'laborer');
  const log = record('rest:start', 'rest:end'), fish = G.fishCount(s), wood = s.wood, stone = s.stone;
  S().rest();
  doze();
  assert.deepEqual(log.map((e) => e.evt), ['rest:start', 'rest:end']);
  assert.equal(log[1].p.why, 'open');
  const got = log[1].p.got;
  assert.equal(got.fish || 0, G.fishCount(s) - fish);
  assert.equal(got.wood || 0, s.wood - wood);
  assert.equal(got.stone || 0, s.stone - stone);
  assert.ok(Object.values(got).every((n) => n > 0));
});

test('离店远的，歇着的工夫自己走回店门口，开门就有人照应', () => {
  const s = start(7);
  G.Actor.place(G.player, 40, 22);
  assert.equal(G.Hours.near(), false);
  S().rest();
  doze();
  assert.equal(G.Hours.near(), true);
  const log = record('ui:open');
  run(5, () => s.open);
  assert.equal(s.open, true);
  assert.equal(G.Hours.canServe(s), true);
  assert.equal(log.length, 0, '只是走回来，不翻牌子');
});

test('在小屋的竹躺椅上也能歇：钟往前走，人还在屋里；出门以后才到点', () => {
  const s = start(7);
  G.Home.enter();
  run(0.5);
  assert.equal(s.clock, 7, '平常屋里不走钟');
  assert.equal(S().restWhy(), '');
  S().rest();
  doze();
  assert.equal(G.Home.inside, true);
  assert.ok(s.clock > 10.8 && s.clock < 11);
  run(10);
  assert.equal(s.open, false, '屋里不走钟，不会错过开门');
  G.Home.leave();
  run(6, () => s.open);
  assert.equal(s.open, true);
});

// ---------- 停下来 ----------

test('点一下、推一下摇杆、按动作键都能停；这一下只管叫醒，不做别的', () => {
  const ways = {
    点地面: () => S().tap(30 * 16, 24 * 16),
    按住走: () => S().hold(30 * 16, 24 * 16),
    动作键: () => S().act(),
    点东西: () => S().visit(G.map.objects.find((o) => o.act === 'shop')),
    推摇杆: () => S().steer(1, 0),
  };
  for (const name of Object.keys(ways)) {
    const s = start(7);
    const log = record('rest:end', 'ui:open', 'toast');
    S().rest();
    for (let i = 0; i < 60; i++) S().update(FRAME);
    assert.ok(S().resting);
    ways[name]();
    assert.equal(S().resting, null, name);
    assert.deepEqual(log.map((e) => [e.evt, e.p.why]), [['rest:end', '']], name);
    assert.equal(G.player.intent, null, name);
    const at = s.clock;
    run(1);
    assert.ok(s.clock - at < 0.05, '钟又慢慢走了');
  }
});

test('按下去的时候左手还推着摇杆：先松开再算，不会一按就醒', () => {
  start(7);
  S().steer(1, 0);
  S().rest();
  S().steer(1, 0);
  S().update(FRAME);
  assert.ok(S().resting);
  S().steer(0, 0);
  S().update(FRAME);
  assert.ok(S().resting);
  S().steer(0.5, 0);
  assert.equal(S().resting, null);
});

test('弹出面板就不歇了；关了面板也不接着睡', () => {
  start(7);
  S().rest();
  S().update(FRAME);
  S().paused = true;
  S().update(FRAME);
  assert.equal(S().resting, null);
  S().paused = false;
});

test('料不够一桌一份：开门前一个钟头就叫起来备料；再歇就歇到底', () => {
  const s = start(7, { inv: { crucian: 0, shrimp: 0 }, set: (q) => { q.trap.fish = {}; q.pot.line = 0; } });
  const log = record('rest:end');
  S().rest();
  doze();
  assert.equal(log[0].p.why, 'short');
  assert.ok(s.clock >= 10 && s.clock < 10.1, `${s.clock.toFixed(2)} 点`);
  assert.ok(S().restock(), '大按钮接着说去哪儿备料');
  assert.equal(S().rest(), true, '她说歇就歇');
  doze();
  assert.equal(log[1].p.why, 'open');
  assert.ok(s.clock > 10.8);
});

test('馋猫来了叫起来；鱼汛来了，鱼篓还装得下、又没雇渔夫的叫起来，再歇就不叫了', () => {
  let s = start(14.6, { set: (q) => { q.dishes.grilled_fish = 3; q.daily.fired.cat = 0; } });
  let log = record('rest:end', 'cat:steal');
  S().rest();
  doze();
  assert.deepEqual([log[0].evt, log[0].p.why], ['rest:end', 'cat'], '还没下手');

  const woke = (n, ...jobs) => {
    s = start(14.2, { inv: { crucian: n }, set: (q) => { q.trap.fish = {}; q.pot.line = 0; q.daily.fired.pm = 0; } });
    if (jobs.length) staff(s, ...jobs);
    log = record('rest:end');
    S().rest();
    doze();
    return log[0].p.why;
  };
  assert.equal(woke(10), 'run', '料够这一市，也别白白错过');
  assert.ok(G.Events.run);
  S().rest();
  doze();
  assert.equal(log[1].p.why, 'open');
  assert.equal(woke(G.fishCap(s) - 3), 'open', '鱼篓快满了');
  assert.equal(woke(10, 'fisher'), 'open', '有渔夫去抓');
});

// ---------- 什么时候歇不了 ----------

test('歇不了的时候说得出为什么：开着门、有客人、在外镇、试菜没做、两市都完了', () => {
  const why = (clock, fn, more) => { const s = start(clock, more); if (fn) fn(s); const w = S().restWhy(); assert.equal(S().rest(), !w); assert.equal(!!S().resting, !w); return w; };
  assert.equal(why(9), '');
  assert.match(why(12, (s) => G.Restaurant.setOpen(s, true)), /开着门/);
  assert.match(why(14.2, (s) => { G.Restaurant.setOpen(s, true); G.Restaurant.spawn('traveler', { from: G.map.restaurant.door[0] }); G.Restaurant.setOpen(s, false); }), /客人/);
  assert.match(why(8, null, { day: 1 }), /试菜/);
  assert.equal(why(8, (s) => { s.daily.fired.trial = 1; }, { day: 1 }), '', '试过菜就行');
  assert.match(why(22.5), /睡/);
  assert.match(why(10.95), /马上/);
  assert.match(why(12, (s) => { G.Restaurant.setOpen(s, true); G.Restaurant.setOpen(s, false); }), /午市/, '自己收了牌：这一市还没完');
  assert.match(why(9, (s) => { s.buildings.road = 2; G.Town.go('sand'); }), /回村/);
});

test('正歇着就过不去的坎：不会歇过开门，也不会歇到半夜', () => {
  for (const clock of [6, 9.7, 10.7, 14.05, 16.7]) {
    const s = start(clock);
    if (!S().rest()) continue;
    doze();
    const at = G.Hours.next(s).at;
    assert.ok(s.clock < at && at - s.clock < 0.2, `${clock} 点歇，停在 ${s.clock.toFixed(2)} 点`);
  }
});

// ---------- 等他 ----------

test('他回来那天下午：不开晚市，改成去渡口等他；天黑下来，船就到跟前', () => {
  const s = start(14.6, { day: 24, set: (q) => { q.tale.from = 1; } });
  const log = record('rest:end', 'tale:boat');
  assert.equal(S().restWhy(), '');
  assert.equal(S().restPlan().kind, 'wait');
  assert.equal(S().rest(), true);
  const t = doze();
  assert.ok(t < 7, `用了 ${t.toFixed(1)} 秒`);
  assert.ok(G.Tale.night);
  assert.ok(Math.abs(s.clock - 20) < 0.1, `${s.clock.toFixed(2)} 点`);
  assert.deepEqual(log.map((e) => [e.evt, e.p.why]), [['tale:boat', undefined], ['rest:end', 'boat']]);
  const skiff = G.map.objects.find((o) => o.kind === 'skiff');
  assert.ok(G.dist(G.player.x, G.player.y, skiff.x * 16 + 8, skiff.y * 16 + 8) < 5 * 16, '人就在渡口');
  assert.match(S().restWhy(), /今晚/);
});

test('他回来那天，在屋里坐不住', () => {
  start(14.6, { day: 24, set: (q) => { q.tale.from = 1; } });
  G.Home.enter();
  assert.match(S().restWhy(), /今晚/);
});
