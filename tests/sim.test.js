'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16;
const cx = (t) => t * T + 8;

function start(levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, levels || {});
  G.Sim.init(s);
  return s;
}
/** 推进模拟；cond 返回真时提前结束。返回实际经过的秒数。 */
function run(seconds, cond) {
  const dt = 0.05;
  let t = 0;
  while (t < seconds) {
    G.Sim.update(dt);
    t += dt;
    if (cond && cond()) break;
  }
  return t;
}
const tile = () => G.Actor.tileOf(G.player);
const arrived = () => !G.player.moving && !G.player.intent;
function placeAt(t) { G.Actor.place(G.player, t.x, t.y); }

// ---------- 移动 ----------

test('点陆地：走到那一格', () => {
  start();
  assert.equal(G.Sim.tap(cx(27), cx(22)), 'move');
  run(10, arrived);
  assert.deepEqual(tile(), { x: 27, y: 22 });
});

test('点不可走的格子：走到最近的可走格', () => {
  start();
  const prep = G.map.objects.find((o) => o.kind === 'prep');
  assert.equal(G.Sim.tap(cx(prep.x), cx(prep.y)), 'move');
  run(15, arrived);
  const t = tile();
  assert.ok(Math.abs(t.x - prep.x) <= 1 && Math.abs(t.y - prep.y) <= 1, `停在了 (${t.x},${t.y})`);
});

test('走路时发出落点标记事件', () => {
  start();
  const log = record('tap:move');
  G.Sim.tap(cx(27), cx(22));
  assert.equal(log.length, 1);
  assert.deepEqual(log[0].p, { x: cx(27), y: cx(22) });
});

test('浅水里走得慢', () => {
  start();
  placeAt({ x: 26, y: 23 });
  G.Sim.tap(cx(30), cx(23));
  const land = run(10, arrived);
  // 第二排浅海：两边都是水，绕不到岸上去
  assert.equal(G.Map.zoneAtTile(G.map, 30, 32), 'sea_shallow');
  placeAt({ x: 26, y: 32 });
  G.fish.length = 0;
  G.Sim.hold(cx(30), cx(32));
  const water = run(10, arrived);
  assert.deepEqual(tile(), { x: 30, y: 32 });
  assert.ok(water > land * 1.5, `陆地 ${land.toFixed(2)} 秒，水里 ${water.toFixed(2)} 秒`);
});

test('按住拖动：朝手指方向走，不触发出手', () => {
  start();
  placeAt(G.map.spots.fisherRiver[0]);
  const spot = G.map.spots.fisherRiver[0];
  G.Sim.hold(cx(spot.x - 1), cx(spot.y));              // 旁边就是水
  assert.equal(G.spears.length, 0);
  run(5, arrived);
  assert.deepEqual(tile(), { x: spot.x - 1, y: spot.y });
});

// ---------- 抓鱼规则 ----------

test('贴近水边时点圈内水面：原地出手，不移动', () => {
  start();
  const spot = G.map.spots.fisherRiver[0];
  placeAt(spot);
  const r = G.Sim.tap(cx(spot.x - 1), cx(spot.y));
  assert.equal(r, 'grab');
  assert.equal(G.player.moving, false);
  assert.equal(G.spears.length, 1);
});

test('点圈外水面：走近到够得着后停下，不自动出手；再点才出手', () => {
  start();
  G.fish.length = 0;
  const spot = G.map.spots.fisherRiver[0];
  placeAt(spot);
  const target = { x: cx(spot.x - 3), y: cx(spot.y) };  // 3 格外，徒手只够 1.5 格
  assert.equal(G.Sim.tap(target.x, target.y), 'approach');
  run(10, arrived);
  assert.equal(G.spears.length, 0, '走近途中不出手');
  assert.ok(G.Fishing.inRange(G.player, target.x, target.y, G.tool(G.state)), '应已够得着');
  assert.equal(G.Sim.tap(target.x, target.y), 'grab');
});

test('离水很远时点水面：走到水边', () => {
  start();
  G.fish.length = 0;
  const spot = G.map.spots.fisherRiver[1];
  assert.equal(G.Sim.tap(cx(spot.x - 2), cx(spot.y)), 'approach');
  run(30, arrived);
  assert.ok(G.Map.nearWater(G.map, G.player.x, G.player.y, 1.5));
});

test('点沙滩上的蛤蜊：走过去自动挖起来', () => {
  const s = start();
  G.fish.length = 0;
  const clam = G.Fishing.add('clam', cx(30), cx(29));
  placeAt({ x: 26, y: 27 });
  assert.equal(G.Sim.tap(clam.x + 2, clam.y - 1), 'approach');
  run(10, () => s.inv.clam === 1);
  assert.equal(s.inv.clam, 1);
});

test('蛤蜊就在手边时直接挖', () => {
  const s = start();
  G.fish.length = 0;
  placeAt({ x: 30, y: 28 });
  const clam = G.Fishing.add('clam', cx(30), cx(29));
  assert.equal(G.Sim.tap(clam.x, clam.y), 'grab');
  run(1);
  assert.equal(s.inv.clam, 1);
});

test('走到小河边后记下标记（第一个任务用）', () => {
  const s = start();
  assert.equal(s.flags.reachedRiver, false);
  const spot = G.map.spots.fisherRiver[1];
  G.Sim.tap(cx(spot.x), cx(spot.y));
  run(30, arrived);
  assert.equal(s.flags.reachedRiver, true);
});

test('徒手点圈外的鱼：跟到够得着的位置自动抓一次', () => {
  start();
  G.fish.length = 0;
  const spot = G.map.spots.fisherRiver[1];
  placeAt({ x: spot.x + 6, y: spot.y });
  const f = G.Fishing.add('shrimp', cx(spot.x - 1), cx(spot.y));     // 岸边浅水里
  f.mode = 'pause'; f.t = 9999;
  assert.equal(G.Sim.tap(f.x + 3, f.y - 2), 'approach');
  const log = record('strike');
  run(10, () => { f.y -= 0.4; return arrived(); });                   // 鱼一边慢慢往上游游
  assert.ok(G.Fishing.inRange(G.player, f.x, f.y, G.tool(G.state)), '停下时鱼应在手边');
  assert.equal(log.length, 1);
  assert.equal(log[0].p.hand, true);
});

test('点沙滩上的螃蟹：螃蟹逃跑也追上去抓', () => {
  start();
  G.fish.length = 0;
  placeAt({ x: 22, y: 28 });
  const crab = G.Fishing.add('crab', cx(30), cx(29));
  const hits = [];
  G.bus.on('strike', (e) => hits.push(G.dist(e.x, e.y, crab.x, crab.y)));
  assert.equal(G.Sim.tap(crab.x, crab.y), 'approach');
  run(12, () => hits.length > 0);
  assert.equal(hits.length, 1, '追到手边时出手一次');
  assert.ok(hits[0] < 1, '朝螃蟹当时的位置抓');
});

test('追不上的猎物，过一会儿就不追了', () => {
  start();
  G.fish.length = 0;
  placeAt({ x: 22, y: 28 });
  const crab = G.Fishing.add('crab', cx(26), cx(29));
  crab.mode = 'pause'; crab.t = 9999;
  G.Sim.tap(crab.x, crab.y);
  run(8, () => { crab.x += 6; return false; });                       // 比人跑得还快
  assert.equal(G.player.intent, null);
});

test('冷却快结束时点的那一下，冷却一到就补上', () => {
  start();
  const spot = G.map.spots.fisherRiver[0];
  placeAt(spot);
  const log = record('strike');
  assert.equal(G.Sim.tap(cx(spot.x - 1), cx(spot.y)), 'grab');
  run(0.3);
  assert.equal(G.Sim.tap(cx(spot.x - 1), cx(spot.y)), 'cooldown');
  assert.equal(log.length, 1);
  run(0.4);
  assert.equal(log.length, 2, '徒手冷却 0.5 秒，补出第二下');
});

test('冷却刚开始时的点击不排队', () => {
  start();
  const spot = G.map.spots.fisherRiver[0];
  placeAt(spot);
  const log = record('strike');
  G.Sim.tap(cx(spot.x - 1), cx(spot.y));
  assert.equal(G.Sim.tap(cx(spot.x - 1), cx(spot.y)), 'cooldown');
  run(1);
  assert.equal(log.length, 1);
});

test('范围圈：够得着水面时才显示，半径随渔具变', () => {
  start();
  assert.equal(G.Sim.ring(), 0, '站在门口看不到圈');
  placeAt(G.map.spots.fisherRiver[0]);
  assert.equal(G.Sim.ring(), 24, '徒手 1.5 格');
  G.state.buildings.workshop = 1;
  assert.equal(G.Sim.ring(), 48, '竹叉 3 格');
});

test('沙滩上手边有蛤蜊时也显示范围圈', () => {
  start();
  G.fish.length = 0;
  placeAt({ x: 30, y: 28 });
  assert.equal(G.Sim.ring(), 0);
  G.Fishing.add('clam', cx(30), cx(29));
  assert.equal(G.Sim.ring(), 24);
});

test('点在岸上但紧挨着水里的鱼：算点到鱼', () => {
  start();
  G.fish.length = 0;
  const spot = G.map.spots.fisherRiver[0];
  placeAt(spot);
  const f = G.Fishing.add('crucian', spot.x * T - 4, cx(spot.y));   // 鱼在岸边水里
  f.mode = 'pause'; f.t = 9999;
  assert.equal(G.Sim.tap(spot.x * T + 3, cx(spot.y)), 'grab');      // 手指落在岸这一侧
});

test('够不着的远处水面：走到最近的岸边停下，不绕远路', () => {
  start();
  G.fish.length = 0;
  placeAt({ x: 30, y: 30 });
  assert.equal(G.Sim.tap(cx(30), cx(40)), 'approach');               // 远海，没有码头
  run(20, arrived);
  const t = tile();
  assert.equal(t.x, 30);
  assert.equal(t.y, 32, '停在浅海最外一排');
});

// ---------- 时间 ----------

test('33 秒过一个游戏小时', () => {
  const s = start();
  run(33);
  assert.ok(Math.abs(s.clock - 7) < 0.01, `clock=${s.clock}`);
});

test('暂停时时间不走', () => {
  const s = start();
  G.Sim.paused = true;
  run(10);
  assert.equal(s.clock, 6);
  G.Sim.paused = false;
});

test('点桥面只是走路，哪怕桥下正好有鱼', () => {
  start();
  G.fish.length = 0;
  const f = G.Fishing.add('crucian', cx(10), cx(18));
  f.mode = 'pause'; f.t = 9999;
  placeAt({ x: 15, y: 18 });
  const log = record('strike');
  assert.equal(G.Sim.tap(cx(10), cx(18)), 'move');
  run(12, arrived);
  assert.deepEqual(tile(), { x: 10, y: 18 });
  assert.equal(log.length, 0, '不该出手');
  assert.ok(G.fish.includes(f), '鱼还在');
});

test('站在桥上点桥边的水面：照常出手', () => {
  start();
  G.fish.length = 0;
  placeAt({ x: 10, y: 18 });
  assert.equal(G.Sim.tap(cx(10), cx(17) - 2), 'grab');
});

// ---------- 互动对象 ----------

const obj = (kind) => G.map.objects.find((o) => o.kind === kind);
const atStand = (o) => { const t = tile(); return o.stands.some((s) => s.x === t.x && s.y === t.y); };

test('点灶台：走过去并打开菜谱面板', () => {
  start();
  const log = record('ui:open');
  const stove = obj('stove');
  assert.equal(G.Sim.tap(cx(stove.x), cx(stove.y)), 'use');
  assert.equal(log.length, 0, '走到了才打开');
  run(20, arrived);
  assert.ok(atStand(stove), '站在灶台前');
  assert.deepEqual(log.map((e) => e.p.panel), ['cook']);
});

test('已经站在灶台前时，点一下马上打开', () => {
  start();
  const stove = obj('stove');
  placeAt(stove.stands[0]);
  const log = record('ui:open');
  assert.equal(G.Sim.tap(cx(stove.x), cx(stove.y) - 6), 'use');
  run(0.1);
  assert.deepEqual(log.map((e) => e.p.panel), ['cook']);
});

test('点招牌：切换营业与打烊', () => {
  const s = start();
  const sign = obj('sign');
  assert.equal(G.Sim.tap(cx(sign.x), cx(sign.y) - 4), 'use');
  run(20, arrived);
  assert.equal(s.open, true);
  G.Sim.tap(cx(sign.x), cx(sign.y) - 4);
  run(5, arrived);
  assert.equal(s.open, false);
});

test('点小屋：走到门口并询问要不要睡觉', () => {
  start();
  const log = record('ui:open');
  const home = obj('cottage');
  assert.equal(G.Sim.tap(cx(home.x + 1), cx(home.y + 1)), 'use');
  run(30, arrived);
  assert.deepEqual(log.map((e) => e.p.panel), ['sleep']);
});

test('走向互动对象的途中点别处：改成走路，不再互动', () => {
  start();
  const log = record('ui:open');
  const stove = obj('stove');
  G.Sim.tap(cx(stove.x), cx(stove.y));
  run(0.5);
  assert.equal(G.Sim.tap(cx(27), cx(22)), 'move');
  run(20, arrived);
  assert.equal(log.length, 0);
});

// ---------- 上菜 ----------

function waitingCustomer(s) {
  s.dishes.grilled_fish = (s.dishes.grilled_fish || 0) + 1;
  const c = G.Restaurant.spawn('traveler');
  run(60, () => c.state === 'wait' && !!c.order);
  assert.equal(c.order, 'grilled_fish');
  return c;
}

test('点有订单的客人：玩家取菜、上桌，客人开始用餐', () => {
  const s = start();
  const c = waitingCustomer(s);
  assert.equal(G.Sim.tap(c.actor.x, c.actor.y - 8), 'serve');
  assert.equal(c.server, G.player);
  let carried = false;
  run(40, () => { if (G.player.carry) carried = true; return c.state === 'eat'; });
  assert.equal(c.state, 'eat');
  assert.ok(carried, '中途端着菜');
  assert.equal(G.player.carry, null);
  assert.equal(G.player.intent, null);
  run(8, () => c.state === 'leave');
  assert.ok(s.coins > 30);
});

test('上菜途中轻点地面不丢单，主动取消后可以再接单', () => {
  const s = start();
  const c = waitingCustomer(s);
  G.Sim.tap(c.actor.x, c.actor.y - 8);
  run(0.5);
  assert.equal(G.Sim.tap(cx(27), cx(22)), 'none');
  assert.equal(c.server, G.player);
  G.Sim.cancel();
  assert.equal(c.server, null);
  assert.equal(G.player.carry, null);
  run(20, arrived);
  assert.equal(G.Sim.tap(c.actor.x, c.actor.y - 8), 'serve');
  run(40, () => c.state === 'eat');
  assert.equal(c.state, 'eat');
});

test('点出餐台：有人等菜就给最急的那位上菜', () => {
  const s = start();
  const a = waitingCustomer(s), b = waitingCustomer(s);
  a.patience = 30; b.patience = 12;
  const counter = obj('counter');
  assert.equal(G.Sim.tap(cx(counter.x), cx(counter.y)), 'serve');
  assert.equal(b.server, G.player);
  assert.equal(a.server, null);
});

test('点出餐台：没人等菜时打开背包看存货', () => {
  start();
  const log = record('ui:open');
  const counter = obj('counter');
  assert.equal(G.Sim.tap(cx(counter.x), cx(counter.y)), 'use');
  run(20, arrived);
  assert.deepEqual(log.map((e) => e.p.panel), ['bag']);
});

// ---------- 灶台接进每帧更新 ----------

test('灶台在每帧更新里自己往前做', () => {
  const s = start();
  s.inv.crucian = 1;
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  run(6.2);
  assert.equal(s.dishes.grilled_fish, 1);
});

// ---------- 一天的结束与开始 ----------

test('到 24:00 自动日结并打烊', () => {
  const s = start();
  s.open = true;
  s.clock = 23.99;
  s.stats.earnedToday = 80; s.stats.tipsToday = 12; s.stats.servedToday = 5; s.stats.lostToday = 1; s.stats.caughtToday = 9;
  const log = record('day:end');
  run(2);
  assert.equal(log.length, 1);
  assert.equal(G.Sim.dayOver, true);
  assert.equal(s.open, false);
  const sum = log[0].p;
  assert.equal(sum.day, 1);
  assert.equal(sum.earned, 80);
  assert.equal(sum.tips, 12);
  assert.equal(sum.served, 5);
  assert.equal(sum.lost, 1);
  assert.equal(sum.caught, 9);
});

test('日结后世界停住；nextDay 之后是第二天早上 6 点', () => {
  const s = start();
  s.clock = 20;
  s.nodes.trees[0] = 3; s.nodes.rocks[2] = 1;
  s.shop.wood = 12;
  s.stats.earnedToday = 120; s.stats.servedToday = 4;
  G.Map.refresh(G.map, s);
  assert.equal(G.map.objects.find((o) => o.kind === 'tree' && o.id === 0).depleted, true);
  const log = record('day:end', 'day:start');
  G.Sim.sleep();
  assert.equal(log.length, 1);
  assert.equal(G.Sim.tap(cx(27), cx(22)), 'none');
  run(2);
  assert.equal(s.clock, 20, '日结后时间不走');

  G.Sim.nextDay();
  assert.deepEqual(log.map((e) => e.evt), ['day:end', 'day:start']);
  assert.equal(G.Sim.dayOver, false);
  assert.equal(s.day, 2);
  assert.equal(s.clock, 6);
  assert.deepEqual(s.nodes, { trees: {}, rocks: {} });
  assert.deepEqual(s.shop, { wood: 0, stone: 0 });
  assert.equal(s.stats.earnedToday, 0);
  assert.equal(s.stats.servedToday, 0);
  assert.equal(s.stats.bestDay, 120);
  assert.equal(G.map.objects.find((o) => o.kind === 'tree' && o.id === 0).depleted, false);
  assert.deepEqual(tile(), G.map.spots.home);
  run(1);
  assert.ok(s.clock > 6, '第二天时间继续走');
});

test('睡觉时清场：客人离开，没吃上的菜退回出餐台', () => {
  const s = start();
  const c = waitingCustomer(s);
  assert.equal(s.dishes.grilled_fish, 0);
  G.Sim.tap(c.actor.x, c.actor.y - 8);
  G.Sim.sleep();
  assert.equal(G.customers.length, 0);
  assert.equal(s.dishes.grilled_fish, 1);
  assert.equal(G.player.carry, null);
  assert.equal(G.player.intent, null);
});

test('日结只发生一次', () => {
  const s = start();
  const log = record('day:end');
  G.Sim.sleep();
  G.Sim.sleep();
  s.clock = 24;
  run(1);
  assert.equal(log.length, 1);
});

test('snapshot 是可以存档的纯数据：打烊状态，预留的菜算回库存', () => {
  const s = start();
  s.open = true;
  const c = waitingCustomer(s);
  assert.equal(s.dishes.grilled_fish, 0);
  const snap = G.Sim.snapshot();
  assert.equal(snap.dishes.grilled_fish, 1);
  assert.equal(snap.open, false);
  assert.equal(s.dishes.grilled_fish, 0, '不改动正在玩的状态');
  assert.equal(s.open, true);
  assert.ok(c);
  const back = G.deserialize(JSON.stringify(snap));
  assert.equal(back.day, 1);
  assert.equal(back.dishes.grilled_fish, 1);
});

test('在日结界面上存档：读回来已经是第二天早上', () => {
  const s = start();
  s.clock = 22;
  s.stats.earnedToday = 50;
  s.nodes.trees[3] = 3;
  G.Sim.sleep();
  const snap = G.Sim.snapshot();
  assert.equal(snap.day, 2);
  assert.equal(snap.clock, 6);
  assert.equal(snap.stats.earnedToday, 0);
  assert.equal(snap.stats.bestDay, 50);
  assert.deepEqual(snap.nodes, { trees: {}, rocks: {} });
  assert.equal(s.day, 1, '正在看日结的这一局还停在当天');
  G.Sim.nextDay();
  assert.equal(s.day, 2);
});

// ---------- 砍树采石 ----------

/** 找一棵（块）玩家走得到的树或石头。 */
function reachableNode(kind) {
  const from = tile();
  for (const o of G.map.objects) {
    if (o.act !== kind || o.depleted) continue;
    const st = G.Map.standTile(G.map, o, G.player.x, G.player.y);
    if (st && G.Path.find(G.map, from.x, from.y, st.x, st.y)) return o;
  }
  throw new Error('没有走得到的 ' + kind);
}

test('点树：走过去连砍 3 下，得到 3 木头', () => {
  const s = start();
  const tree = reachableNode('tree');
  assert.equal(G.Sim.tap(cx(tree.x), cx(tree.y)), 'use');
  run(60, () => s.wood === 3);
  assert.equal(s.wood, 3);
  assert.equal(tree.depleted, true);
  run(1);
  assert.equal(G.player.intent, null);
  assert.equal(s.wood, 3, '砍完就停手');
});

test('点石头：走过去敲 3 下，得到 3 石头', () => {
  const s = start();
  const rock = reachableNode('rock');
  assert.equal(G.Sim.tap(cx(rock.x), cx(rock.y)), 'use');
  run(60, () => s.stone === 3);
  assert.equal(s.stone, 3);
});

test('砍到一半走开：砍过的几下还算数', () => {
  const s = start();
  const tree = reachableNode('tree');
  G.Sim.tap(cx(tree.x), cx(tree.y));
  run(60, () => s.nodes.trees[tree.id] === 1);
  assert.equal(G.Sim.tap(cx(27), cx(22)), 'move');
  run(3);
  assert.equal(s.nodes.trees[tree.id], 1, '走开后不再砍');
  assert.equal(s.wood, 0);
  G.Sim.tap(cx(tree.x), cx(tree.y));
  run(60, () => s.wood === 3);
  assert.equal(s.wood, 3);
});

test('砍树一下接一下，不是一瞬间砍完', () => {
  const s = start();
  const tree = reachableNode('tree');
  G.Sim.tap(cx(tree.x), cx(tree.y));
  run(60, () => s.nodes.trees[tree.id] === 1);
  const t = run(10, () => s.wood === 3);
  assert.ok(t > 0.6 && t < 2.5, `后两下用了 ${t.toFixed(2)} 秒`);
});

test('点已经砍光的树：只是走过去', () => {
  const s = start();
  const tree = reachableNode('tree');
  s.nodes.trees[tree.id] = 3;
  G.Map.refresh(G.map, s);
  const stump = G.map.objects.find((o) => o.act === 'tree' && o.id === tree.id);
  assert.equal(G.Sim.tap(cx(stump.x), cx(stump.y)), 'move');
  run(60, arrived);
  assert.equal(s.wood, 0);
});

// ---------- 货郎、地块、菜园 ----------

test('点货郎摊：走过去打开货郎面板', () => {
  start();
  const log = record('ui:open');
  const stall = obj('stall');
  assert.equal(G.Sim.tap(cx(stall.x), cx(stall.y)), 'use');
  run(60, arrived);
  assert.deepEqual(log.map((e) => e.p.panel), ['shop']);
});

test('点空地：走过去打开建造面板，并说明是哪一块', () => {
  start();
  const log = record('ui:open');
  const plot = G.map.objects.find((o) => o.kind === 'plot' && o.id === 'workshop');
  assert.equal(G.Sim.tap(cx(plot.x + 1), cx(plot.y + 1)), 'use');
  run(60, arrived);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.panel, 'build');
  assert.equal(log[0].p.id, 'workshop');
});

test('点成熟的菜园：走过去收菜', () => {
  const s = start({ garden: 1 });
  s.garden.ripe = true;
  const log = record('ui:open');
  const plot = G.map.objects.find((o) => o.kind === 'plot' && o.id === 'garden');
  assert.equal(G.Sim.tap(cx(plot.x + 2), cx(plot.y + 1)), 'use');
  run(60, arrived);
  assert.equal(s.inv.veg, 4);
  assert.equal(s.garden.ripe, false);
  assert.equal(log.length, 0, '收菜不弹面板');
});

test('菜园今天收过了：点它打开建造面板', () => {
  const s = start({ garden: 1 });
  s.garden.ripe = false;
  const log = record('ui:open');
  const plot = G.map.objects.find((o) => o.kind === 'plot' && o.id === 'garden');
  G.Sim.tap(cx(plot.x + 2), cx(plot.y + 1));
  run(60, arrived);
  assert.deepEqual(log.map((e) => [e.p.panel, e.p.id]), [['build', 'garden']]);
});

// ---------- 施工 ----------

test('施工随时间推进，完工后地图跟着变、渔具换成竹叉', () => {
  const s = start();
  Object.assign(s, { coins: 80, wood: 12 });
  assert.equal(G.Building.start(s, 'workshop'), true);
  const log = record('build:done', 'map:changed');
  run(20);
  assert.equal(s.buildings.workshop, 0, '1 小时的工期还没到');
  run(15);
  assert.equal(s.buildings.workshop, 1);
  assert.deepEqual(log.map((e) => e.evt).sort(), ['build:done', 'map:changed']);
  assert.equal(G.map.objects.find((o) => o.kind === 'plot' && o.id === 'workshop').level, 1);
  assert.equal(G.tool(s).name, '竹叉');
});

test('开工后地块搭起脚手架（地图刷新）', () => {
  const s = start();
  Object.assign(s, { coins: 80, wood: 12 });
  const log = record('map:changed');
  G.Building.start(s, 'workshop');
  assert.equal(log.length, 1);
  assert.equal(G.map.objects.find((o) => o.kind === 'plot' && o.id === 'workshop').building, true);
});

test('小馆升级完工：多一张桌子，正在等菜的客人不受影响', () => {
  const s = start();
  const c = waitingCustomer(s);
  Object.assign(s, { coins: 400, wood: 20, stone: 10 });
  s.stats.served = 15;
  assert.equal(G.Building.start(s, 'restaurant'), true);
  s.construction.hoursLeft = 0.01;
  run(1);
  assert.equal(s.buildings.restaurant, 2);
  assert.equal(G.map.restaurant.tables.length, 4);
  assert.equal(c.state, 'wait');
  assert.equal(c.table, 0);
  assert.ok(G.customers.includes(c));
  const d = G.Restaurant.spawn('traveler');
  const e = G.Restaurant.spawn('traveler');
  const f = G.Restaurant.spawn('traveler');
  assert.deepEqual([d.table, e.table, f.table], [1, 2, 3], '新桌子马上能坐人');
});

test('睡觉时施工继续：夜里 6 小时，加上提前睡掉的时间', () => {
  const s = start();
  Object.assign(s, { coins: 9999, wood: 999, stone: 999 });
  G.Building.start(s, 'house1');          // 2 小时
  s.construction.hoursLeft = 7.5;
  s.clock = 22;                           // 睡到早上一共 8 小时
  const log = record('day:end');
  G.Sim.sleep();
  assert.equal(s.buildings.house1, 1);
  assert.equal(s.construction, null);
  assert.equal(log[0].p.built, '民居一');
});

test('工期比一夜长：睡醒还差一截', () => {
  const s = start();
  Object.assign(s, { coins: 9999, wood: 999, stone: 999 });
  G.Building.start(s, 'house1');
  s.construction.hoursLeft = 7;
  s.clock = 23.5;                         // 睡到早上一共 6.5 小时
  const log = record('day:end');
  G.Sim.sleep();
  assert.equal(s.buildings.house1, 0);
  assert.ok(Math.abs(s.construction.hoursLeft - 0.5) < 1e-9);
  assert.equal(log[0].p.built, undefined);
});

// ---------- 任务 ----------

test('走到河边：第一个任务完成', () => {
  const s = start();
  const log = record('quest:done');
  placeAt(G.map.spots.fisherRiver[1]);
  run(0.2);
  assert.equal(s.flags.reachedRiver, true);
  assert.equal(log.length, 1);
  assert.equal(G.Quests.current(s).done, true);
});

test('面板开着（世界暂停）时，买东西完成的任务也会记上', () => {
  const s = start();
  s.quest.index = G.QUESTS.findIndex((q) => q.id === 'wood12');
  s.coins = 100;
  G.Sim.paused = true;
  G.Building.shopBuy(s, 'wood', 12);
  G.Sim.update(0.05);
  assert.equal(s.quest.done, true);
  s.wood = 0;
  assert.equal(G.Quests.current(s).done, true);
  G.Sim.paused = false;
});

// ---------- 居民 ----------
// 点到居民只是打个招呼（头顶冒出名字和在做什么），这一下点击该干什么还干什么：
// 不然站在码头尽头的渔夫会挡住路，手快的时候还会误点。

test('点居民：打个招呼，这一下点击照常算走路', () => {
  const s = start({ house1: 1 });
  const n = G.npcs[0];
  G.Actor.place(n.actor, 27, 22);
  const log = record('resident:tap', 'ui:open');
  assert.equal(G.Sim.tap(n.actor.x, n.actor.y - 2), 'move');
  assert.deepEqual(log.map((e) => e.evt), ['resident:tap']);
  assert.equal(log[0].p.resident, s.residents[0]);
  assert.equal(typeof log[0].p.text, 'string');
  run(10, arrived);
  assert.deepEqual(tile(), { x: 27, y: 22 }, '人还是走到了点的那一格');
});

test('点居民脚边的空地：不打招呼', () => {
  start({ house1: 1 });
  const n = G.npcs[0];
  const log = record('resident:tap');
  assert.equal(G.Sim.tap(n.actor.x + 40, n.actor.y), 'move');
  assert.equal(log.length, 0);
});

test('回了家的居民点不到', () => {
  start({ house1: 1 });
  const n = G.npcs[0];
  n.inside = true;
  const log = record('resident:tap');
  G.Sim.tap(n.actor.x, n.actor.y - 10);
  assert.equal(log.length, 0);
});

test('居民来吃饭、等着上菜时，点他是上菜', () => {
  const s = start({ house1: 1 });
  s.dishes.grilled_fish = 2;
  G.Restaurant.setOpen(s, true);
  const n = G.npcs[0];
  const c = G.Restaurant.spawn('resident', { residentId: n.res.id, actor: n.actor, seed: n.res.look });
  n.customer = c;
  run(60, () => c.state === 'wait' && !!c.order);
  assert.equal(G.Sim.tap(c.actor.x, c.actor.y - 8), 'serve');
});

test('厨师站在灶台前挡住了一角：点在他身上，照样是开灶台', () => {
  const s = start({ house1: 1 });
  const n = G.npcs[0];
  G.Residents.assign(s, n.res.id, 'chef');
  const stand = G.map.restaurant.chefStand;
  G.Actor.place(n.actor, stand.x, stand.y);
  const stove = G.map.objects.find((o) => o.act === 'stove');
  const log = record('resident:tap');
  assert.equal(G.Sim.tap(n.actor.x, n.actor.y - 12), 'use');
  assert.equal(G.player.intent.obj, stove);
  assert.equal(log.length, 1, '顺便跟厨师打了个招呼');
});

test('渔夫站在码头尽头：点那一格照样走得过去', () => {
  const s = start({ restaurant: 3, house1: 1, workshop: 2, pier: 2 });
  const n = G.npcs[0];
  const end = G.map.spots.fisherPier;
  G.Actor.place(n.actor, end.x, end.y);
  placeAt({ x: end.x, y: end.y - 4 });
  assert.equal(G.Sim.tap(cx(end.x), cx(end.y)), 'move');
  run(10, arrived);
  assert.deepEqual(tile(), end);
  assert.ok(s.residents.length === 1);
});

// ---------- 空白档 ----------

test('新开一局什么都不做：过一阵子，存档快照还是空白档', () => {
  start();
  run(90);
  assert.equal(G.isBlank(G.Sim.snapshot()), true);
});

test('走到河边抓到一条鱼：存档快照不再是空白档', () => {
  const s = start();
  G.addItem(s, 'crucian', 1);
  run(1);
  assert.equal(G.isBlank(G.Sim.snapshot()), false);
});

test('连续送两桌，重复点击不重复接单，最后再去灶台', () => {
  const s = start();
  const a = waitingCustomer(s), b = waitingCustomer(s);
  const log = record('customer:served', 'ui:open');
  assert.equal(G.Sim.order(a), 'serve');
  assert.equal(G.Sim.order(b), 'queued');
  assert.equal(G.Sim.order(b), 'none');
  G.Sim.visit(G.map.objects.find(o => o.act === 'stove'));
  run(40, () => log.length >= 3);
  assert.deepEqual(log.map(e => e.p.customer?.id || e.p.panel), [a.id, b.id, 'cook']);
});

test('取消送餐清空队列，不消耗预留的菜', () => {
  const s = start();
  const a = waitingCustomer(s), b = waitingCustomer(s);
  G.Sim.order(a);
  G.Sim.order(b);
  G.Sim.hold(G.player.x, G.player.y);
  assert.equal(G.player.orders.length, 0);
  assert.equal(G.Restaurant.waiting().length, 2);
  assert.equal(G.Sim.snapshot().dishes.grilled_fish, 2);
});

test('看菜谱时连续出锅，时钟和等菜耐心不变，其他面板暂停烹饪', () => {
  const s = start();
  const c = waitingCustomer(s);
  const { patience } = c, { clock } = s;
  G.addItem(s, 'crucian', 2);
  G.Cooking.enqueue(s, 'grilled_fish', 2);
  G.Sim.paused = true;
  run(7);
  assert.equal(s.stats.cookedTotal, 0);
  G.Sim.cooking = true;
  run(12.1);
  assert.equal(s.stats.cookedTotal, 2);
  assert.equal(s.daily.premium.grilled_fish, 2);
  assert.equal(s.clock, clock);
  assert.equal(c.patience, patience);
});

test('首日教学按一份菜计算，纯溪虾路线也够做第一份', () => {
  const s = start();
  G.Sim.navigate(G.Sim.guide());
  run(10, arrived);
  assert.equal(G.Quests.claim(s), 10);
  s.stats.caught.shrimp = 1;
  assert.equal(G.Quests.current(s).done, false);
  s.stats.caught.shrimp++;
  G.addItem(s, 'shrimp', 2);
  assert.equal(G.Quests.claim(s), 20);
  assert.equal(G.Cooking.enqueue(s, 'salt_shrimp', 1), 1);
  run(6.1);
  assert.equal(G.Quests.claim(s), 20);
  G.Sim.toggleOpen();
  run(0.1);
  assert.equal(G.customers.length, 1);
});

test('推荐、当日鲜鱼、熟客和锦囊，隔天清空当日状态', () => {
  const s = start();
  assert.equal(G.Perks.pending(s), 0);
  assert.equal(G.Cooking.recommend(s, 'grilled_fish'), true);
  assert.equal(G.Cooking.recommend(s, 'salt_shrimp'), false);
  assert.equal(G.menuPrice(s, 'grilled_fish'), 19);
  G.addItem(s, 'crucian', 1);
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  run(6.1);
  s.quest.index = 3;
  G.Sim.toggleOpen();
  run(20, () => G.Restaurant.waiting().length);
  G.Sim.toggleOpen();
  const c = G.Restaurant.waiting()[0];
  assert.equal(c.fresh, true);
  assert.equal(G.Sim.snapshot().daily.premium.grilled_fish, 1);
  G.Sim.order(c);
  run(30, () => s.stats.served);
  assert.ok(c.paid.tip >= 7);
  assert.equal(s.regulars[c.guest.name], 1);
  assert.equal(G.Perks.pending(s), 1);
  s.draft = ['menu', 'tray', 'swift'];
  assert.equal(G.Perks.choose(s, 'menu'), true);
  assert.equal(G.Perks.pending(s), 0);
  assert.equal(G.Sim.sleep().best, 'grilled_fish');
  G.Sim.nextDay();
  assert.equal(s.daily.weather, '小雨');
  assert.equal(s.daily.special, '');
  assert.deepEqual(s.daily.sales, {});
  assert.equal(G.Fishing.targetCounts(8, s).shrimp, G.FISH.shrimp.count + 2);
  assert.equal(G.menuPrice(s, 'grilled_fish'), 17);
});

test('旧存档补齐经营数据和在排队的菜', () => {
  const old = fresh();
  delete old.daily;
  delete old.regulars;
  delete old.perk;
  old.stove = { queue: ['grilled_fish'], slots: [] };
  const s = G.deserialize(JSON.stringify(old));
  G.Sim.init(s);
  run(6.2);
  assert.equal(s.dishes.grilled_fish, 1);
  assert.deepEqual(s.daily.premium, {});
});

test('帮厨日：雇员快三成，工钱减半；第二天恢复', () => {
  const s = start({ house1: 1 });
  G.Residents.assign(s, s.residents[0].id, 'waiter');
  s.daily.plan = 'crew';
  s.coins = 500;
  run(0.2);
  assert.ok(Math.abs(G.npcs[0].actor.speed - G.Actor.SPEED.worker * 1.3) < 1e-9);
  assert.equal(G.Residents.wageBill(s), Math.ceil(G.JOBS.waiter.wage / 2));
  assert.equal(G.Sim.sleep().wages, Math.ceil(G.JOBS.waiter.wage / 2));
  G.Sim.nextDay();
  assert.equal(s.lastCard, 'crew');
  assert.equal(G.card(s), '');
  assert.equal(G.Residents.wageBill(s), G.JOBS.waiter.wage);
});

test('鱼叉在圈外仍只追踪，留给玩家瞄准', () => {
  start({ workshop: 1 });
  G.fish.length = 0;
  const spot = G.map.spots.fisherRiver[1];
  placeAt({ x: spot.x + 6, y: spot.y });
  const f = G.Fishing.add('carp', cx(spot.x - 1), cx(spot.y));
  f.t = 99;
  const log = record('strike');
  G.Sim.tap(f.x, f.y);
  run(10, arrived);
  assert.equal(log.length, 0);
  assert.equal(G.Sim.tap(f.x, f.y), 'throw');
});

// ---------- 大鱼、馋猫、点名、渔火 ----------

test('拉锯时世界停住：钟不走、点哪都不动', () => {
  const s = start();
  G.fish.length = 0;
  const f = G.Fishing.add('crucian', G.player.x + 5, G.player.y, { big: true });
  G.Fight.begin(f, {}, () => {});
  const clock = s.clock;
  G.Fight.hold = true;
  run(0.5);
  assert.equal(s.clock, clock);
  assert.ok(G.Fight.cur.pull > 30);
  assert.equal(G.Sim.tap(cx(27), cx(22)), 'none');
  assert.equal(G.Sim.hold(cx(27), cx(22)), 'none');
});

test('睡觉时拉锯作废，世界不会卡住', () => {
  const s = start();
  G.Fight.begin(G.Fishing.add('crucian', 100, 100, { big: true }), {}, () => {});
  G.Sim.sleep();
  assert.equal(G.Fight.cur, null);
  G.Sim.nextDay();
  run(1);
  assert.ok(s.clock > G.DAY_START);
});

test('点馋猫：弹出「赶走还是喂它」；住下以后点它是摸摸头', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  s.clock = 13.6;
  run(1);
  const log = record('ui:open', 'cat:pet');
  const c = G.Events.cat.actor;
  assert.equal(G.Sim.tap(c.x, c.y - 6), 'cat');
  assert.deepEqual(log[0].p, { panel: 'cat' });
  G.Events.cat.state = 'home';
  assert.equal(G.Sim.tap(c.x, c.y - 6), 'cat');
  assert.equal(log[1].evt, 'cat:pet');
});

test('猫和客人叠在一起：没赶走之前先点到猫，住下以后先点到客人', () => {
  const s = start();
  s.dishes.grilled_fish = 3;
  s.clock = 13.6;
  run(1);
  const cat = G.Events.cat;
  G.Actor.place(cat.actor, 23, 13);
  cat.state = 'wait';
  const c = G.Restaurant.spawn('traveler');
  Object.assign(c, { state: 'wait', order: 'grilled_fish', patience: 40, patienceMax: 40 });
  c.actor.x = cat.actor.x - 6; c.actor.y = cat.actor.y;
  assert.equal(G.Restaurant.pick(cat.actor.x, cat.actor.y - 6, true), c, '两个确实叠着');
  const log = record('ui:open', 'cat:pet');
  assert.equal(G.Sim.tap(cat.actor.x, cat.actor.y - 6), 'cat');
  assert.deepEqual(log[0].p, { panel: 'cat' });
  assert.equal(G.player.serve, null);
  cat.state = 'home';
  assert.equal(G.Sim.tap(cat.actor.x, cat.actor.y - 6), 'serve');
  assert.equal(G.player.serve.customer, c);
  assert.equal(log.length, 1, '没有去摸猫');
});

test('手指按下时点着的是馋猫，抬手时它已经得手：什么都不发生', () => {
  const s = start();
  assert.equal(G.Sim.touchCat(), 'none', '猫不在');
  s.dishes.grilled_fish = 1;
  s.clock = 13.6;
  run(1);
  G.Events.cat.state = 'leave';
  const log = record('ui:open', 'cat:pet');
  assert.equal(G.Sim.touchCat(), 'none');
  assert.equal(log.length, 0);
});

test('点了点名的客人：走去灶台打开菜谱；菜好了再点就是送餐', () => {
  const s = start();
  s.stats.served = 5;
  s.clock = 12;
  const c = G.Restaurant.spawn('traveler');
  run(60, () => c.state === 'wait');
  assert.ok(c.wish);
  const log = record('ui:open');
  assert.equal(G.Sim.tap(c.actor.x, c.actor.y - 8), 'use');
  run(20, () => log.length);
  assert.equal(log[0].p.panel, 'cook');
  s.dishes[c.wish] = 1;
  run(0.1);
  assert.equal(G.Sim.tap(c.actor.x, c.actor.y - 8), 'serve');
});

test('点亮渔火：没攒满点不亮；菜少先提醒一次；没开门会顺便开门', () => {
  const s = start();
  assert.equal(G.Sim.light(), false);
  s.glow = 100;
  const log = record('toast');
  assert.equal(G.Sim.light(), false);
  assert.equal(log.length, 1);
  assert.equal(s.glow, 100);
  assert.equal(G.Sim.light(), true);
  assert.equal(s.open, true);
  assert.equal(G.Glow.active(), true);
  run(23);
  assert.equal(G.Glow.active(), false);
});

test('快腿快两成，渔火时刻再快五成', () => {
  const s = start();
  const time = () => { placeAt({ x: 20, y: 24 }); G.Sim.tap(cx(34), cx(23)); return run(20, arrived); };
  const plain = time();
  s.perks.swift = 1;
  const swift = time();
  assert.ok(Math.abs(plain / swift - 1.2) < 0.05, `${plain} / ${swift}`);
  s.glow = 100;
  s.dishes.grilled_fish = 9;
  G.Sim.light();
  assert.ok(Math.abs(plain / time() - 1.8) < 0.1);
});

test('双手端菜：点一位，顺手把另一位的也端过去', () => {
  const s = start();
  s.perks.tray = 1;
  s.dishes.grilled_fish = 2;
  const a = G.Restaurant.spawn('traveler'), b = G.Restaurant.spawn('traveler');
  run(60, () => a.state === 'wait' && b.state === 'wait');
  G.Sim.order(a);
  const pick = record('serve:pickup');
  run(30, () => a.state !== 'wait' && b.state !== 'wait');
  assert.equal(pick.length, 1);
  assert.deepEqual([a.state, b.state], ['eat', 'eat']);
});

test('日结带上评级、奖金、最大的鱼、最高连击和熟客的心事', () => {
  const s = start();
  Object.assign(s.stats, { servedToday: 20, earnedToday: 400 });
  Object.assign(s.daily, { perfect: 5, combo: 9, big: { sp: 'carp', cm: 60 } });
  s.regulars['渔夫阿舟'] = 2;
  const before = s.coins;
  const sum = G.Sim.sleep();
  assert.equal(sum.grade, 'S');
  assert.equal(sum.bonus, 60);
  assert.equal(s.coins, before + 60);
  assert.equal(sum.coins, s.coins);
  assert.deepEqual([sum.perfect, sum.combo, sum.big], [5, 9, { sp: 'carp', cm: 60 }]);
  assert.equal(sum.story.title, '一锅粥');
  assert.equal(s.known.shrimp_congee, 1);
});

test('好斧头每处多 2 份，丰收日翻倍；菜园也翻倍', () => {
  const s = start({ garden: 1 });
  const chop = (i) => { let r; for (let k = 0; k < 3; k++) r = G.Building.hitNode(s, G.map, 'tree', i); return r.amount; };
  assert.equal(chop(0), 3);
  s.perks.axe = 1;
  assert.equal(chop(1), 5);
  s.daily.plan = 'harvest';
  assert.equal(chop(2), 10);
  s.garden.ripe = true;
  assert.equal(G.Building.harvestGarden(s), G.BUILDINGS.garden.yield[1] * 2);
});

test('老主顾：货郎半价，木头石头多卖一倍', () => {
  const s = start();
  s.coins = 100;
  assert.equal(G.Building.price(s, 'spice'), 8);
  assert.equal(G.Building.shopLeft(s, 'wood'), 40);
  s.perks.bargain = 1;
  assert.equal(G.Building.price(s, 'spice'), 4);
  assert.equal(G.Building.shopLeft(s, 'wood'), 80);
  assert.equal(G.Building.shopBuy(s, 'spice', 3), 3);
  assert.equal(s.coins, 88);
});

// ---------- 鱼笼与补货 ----------

const trapObj = () => G.map.objects.find((o) => o.act === 'trap');

test('点鱼笼：走过去把鱼收进鱼篓', () => {
  const s = start();
  const log = record('trap:haul');
  assert.equal(G.Sim.tap(cx(trapObj().x), cx(trapObj().y)), 'use');
  assert.equal(log.length, 0, '走到了才收');
  run(20, () => log.length);
  assert.equal(s.inv.crucian, 4);
  assert.equal(s.inv.shrimp, 4);
});

test('点空鱼笼、鱼篓满了：说清楚为什么收不到', () => {
  const s = start();
  placeAt(trapObj().stands[0]);
  G.Trap.haul(s);
  const log = record('toast');
  G.Sim.tap(cx(trapObj().x), cx(trapObj().y));
  run(0.2);
  assert.match(log[0].p.text, /还没进鱼/);
  G.Trap.overnight(s);
  s.inv = { clam: G.fishCap(s) };
  G.Sim.tap(cx(trapObj().x), cx(trapObj().y));
  run(0.2);
  assert.match(log[1].p.text, /鱼篓满了/);
});

test('鱼笼自己进鱼；睡一觉起来是满的；开着面板时不进', () => {
  const s = start();
  G.Trap.haul(s);
  run(10.2);
  assert.equal(G.Trap.count(s), 1);
  G.Sim.paused = true;
  run(30);
  G.Sim.paused = false;
  assert.equal(G.Trap.count(s), 1);
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.equal(G.Trap.count(s), 10);
});

/** 出餐台空了，下一步去哪：物件的种类，或者 'river'。 */
const where = () => { const r = G.Sim.restock(); return r && (r.obj ? r.obj.act : 'river'); };

test('出餐台空了：料够一轮桌子去灶台，不够就先收鱼笼，都没有去抓鱼', () => {
  const s = start();
  assert.equal(where(), null, '没开门不提示');
  G.Restaurant.setOpen(s, true);
  assert.equal(where(), 'trap', '笼里有鱼');
  s.inv = { crucian: 3 };
  assert.equal(where(), 'stove', '料够 3 张桌子');
  s.inv = { crucian: 1 };
  assert.equal(where(), 'trap', '料不够一轮，笼里还多');
  s.trap = { hauls: 1, t: 0, fish: { shrimp: 2 } };
  assert.equal(where(), 'stove', '笼里也没几条，先把手上的做了');
  s.inv = {};
  assert.equal(where(), 'trap');
  s.trap.fish = {};
  assert.equal(where(), 'river');
});

test('桌子比一锅出的份数还多时，料够满满一锅就去灶台', () => {
  const s = start();
  s.buildings.restaurant = 5;                      // 8 张桌子，1 级灶一锅只有 4 份
  G.Restaurant.setOpen(s, true);
  s.inv = { crucian: 4 };
  assert.equal(where(), 'stove');
  s.inv = { crucian: 3 };
  assert.equal(where(), 'trap');
});

test('鱼篓满着收不了笼，就不叫人白跑一趟', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  s.inv = { catfish: 29, crucian: 1 };             // 鲶鱼要好灶台才做得了
  assert.equal(G.fishCount(s), G.fishCap(s));
  assert.equal(where(), 'stove', '先把能做的做了，腾出地方');
  s.inv = { catfish: 30 };
  assert.equal(where(), null, '收笼、抓鱼都装不下');
});

test('菜还够卖、没什么可做的、日结了，都不提示补货', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  s.dishes = { grilled_fish: 2 };
  assert.equal(where(), null, '3 张桌子，还有 2 份');
  s.dishes = {};
  s.trap = { hauls: 1, t: 0, fish: {} };
  s.inv = { crucian: 1 };
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  assert.equal(where(), null, '灶上那份马上就好，也没别的可做');
  s.stove = { queue: [], slots: [] };
  assert.equal(where(), 'river');
  G.Sim.sleep();
  assert.equal(where(), null);
});

test('快断货了先说一声：料够满满一锅，或者笼里攒了 8 条才说', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  s.trap = { hauls: 1, t: 0, fish: { shrimp: 7 } };
  s.dishes = { grilled_fish: 1 };
  assert.equal(where(), null, '两头都不值得专门跑一趟');
  s.inv = { crucian: 3 };
  assert.equal(where(), 'stove', '料够 3 张桌子');
  assert.equal(G.Sim.restock().say, '只剩 1 份菜');
  s.inv = {};
  s.trap.fish = { shrimp: 8 };
  assert.equal(where(), 'trap');
  s.trap.fish = {};
  assert.equal(where(), null, '台上还有菜，不催着去抓鱼');
});

test('台上空着、灶上只煮着一份：手上料够一锅，照样叫去灶台', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  s.trap = { hauls: 1, t: 0, fish: {} };
  s.inv = { crucian: 4 };
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  assert.equal(where(), 'stove');
  assert.equal(G.Sim.restock().say, '出餐台空了');
});

test('有了老汤锅以后，汤只算兜底：只剩鱼汤也提醒做菜', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  s.trap = { hauls: 1, t: 0, fish: {} };
  s.inv = { carp: 3 };
  s.dishes = { big_soup: 9 };
  assert.equal(where(), null, '还没有老汤锅，这是自己煮的，够卖');
  s.pot.got = true;
  assert.equal(where(), 'stove');
  assert.equal(G.Sim.restock().say, '只剩鱼汤了');
  s.dishes.carp_soup = 2;
  assert.equal(where(), null);
});

test('人已经在河边了，就不再催他去抓鱼', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  s.trap = { hauls: 1, t: 0, fish: {} };
  assert.equal(where(), 'river');
  placeAt(G.map.spots.fisherRiver[1]);
  assert.equal(where(), null);
});

test('补货的提示点一下就去：收笼、去灶台', () => {
  const s = start();
  G.Restaurant.setOpen(s, true);
  const log = record('trap:haul', 'ui:open');
  G.Sim.navigate(G.Sim.restock());
  run(20, () => log.length);
  assert.equal(log[0].evt, 'trap:haul');
  G.Sim.navigate(G.Sim.restock());
  run(20, () => log.length > 1);
  assert.equal(log[1].p.panel, 'cook');
});

test('每天早上排鱼宴；开宴那天的日结报出得了什么匾', () => {
  const s = start();
  s.day = 2;
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(s.day, 3);
  assert.deepEqual(s.feast, { day: 5, theme: 'shrimp' });
  assert.equal(G.Sim.sleep().feast, null, '还没开宴');
  G.Sim.nextDay();
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(s.day, 5);
  s.daily.sales.salt_shrimp = 4;
  s.stats.servedToday = 4;
  G.Feast.check(s);
  const sum = G.Sim.sleep();
  assert.deepEqual(sum.feast, { theme: 'shrimp', sold: 4, goals: [3, 6, 12], medal: 1 });
});

test('读旧存档接着玩：正赶上鱼宴的日子也会排好', () => {
  const s = fresh();
  s.day = 5; s.daily = G.newDaily(5);
  G.Sim.init(s);
  assert.equal(G.Feast.phase(s), 'day');
});

test('客人吃完主题菜付了钱，才算卖出一份', () => {
  const s = fresh();
  s.day = 5; s.daily = G.newDaily(5);
  s.stats.served = 100; s.flags.wished = true;
  G.Sim.init(s);
  s.clock = 12;
  s.dishes = { salt_shrimp: 1 };
  const c = G.Restaurant.spawn('traveler');
  G.Restaurant.setOpen(s, true);
  c.easy = true;
  run(30, () => c.order);
  assert.equal(G.Feast.today(s).sold, 0);
  G.Sim.order(c);
  const coins = s.coins;
  run(30, () => c.state === 'leave');
  assert.equal(G.Feast.today(s).sold, 1);
  assert.ok(s.coins - coins >= 44, '卖双倍价');
});

/** 第 2 天上午，船刚靠岸。 */
function docked() {
  const s = fresh();
  s.day = 2; s.daily = G.newDaily(2); s.daily.plan = 'lamp';
  G.Sim.init(s);
  s.clock = 8.01;
  run(0.1);
  return s;
}

test('船到了：地图上多一条船，走过去打开交货的面板', () => {
  docked();
  const boat = G.map.objects.find((o) => o.kind === 'boat');
  assert.ok(boat, '船靠岸了');
  const log = record('ui:open');
  assert.equal(G.Sim.tap(cx(boat.x), cx(boat.y + 1)), 'use');
  run(20, () => log.length);
  assert.deepEqual(log[0].p, { panel: 'boat' });
  const t = tile();
  assert.ok(boat.stands.some((q) => q.x === t.x && q.y === t.y));
});

test('船没来、或者走了：点渡口的牌子，说一声什么时候有船', () => {
  const say = (day, clock) => {
    const s = fresh();
    s.day = day; s.daily = G.newDaily(day); s.daily.plan = 'lamp';
    G.Sim.init(s);
    s.clock = clock;
    const dock = G.map.objects.find((o) => o.kind === 'dock');
    placeAt(dock.stands[0]);
    const log = record('toast', 'ui:open');
    G.Sim.visit(dock);
    run(3, () => log.length);
    assert.equal(log[0].evt, 'toast');
    return log[0].p.text;
  };
  assert.match(say(1, 9), /明天早上 8 点/);
  assert.match(say(2, 6.5), /早上 8 点靠岸/);
  assert.match(say(2, 18), /明早 8 点/);
});

test('站在水里正好碰上船靠岸：人还走得开', () => {
  const s = fresh();
  s.day = 2; s.daily = G.newDaily(2); s.daily.plan = 'lamp';
  G.Sim.init(s);
  placeAt({ x: 14, y: 24 });
  s.clock = 8.01;
  run(0.1);
  assert.equal(G.Sim.tap(cx(16), cx(22)), 'move');
  run(10, arrived);
  assert.deepEqual(tile(), { x: 16, y: 22 });
});

test('点告示牌打开日程', () => {
  start();
  const board = G.map.objects.find((o) => o.act === 'feast');
  const log = record('ui:open');
  G.Sim.visit(board);
  run(20, () => log.length);
  assert.deepEqual(log[0].p, { panel: 'plan' });
});

test('后期任务旁的箭头带去告示牌、灶台和渡口', () => {
  const s = G.newState();
  G.Sim.init(s);
  const to = (id) => { s.quest.index = G.QUESTS.findIndex((q) => q.id === id); return G.Sim.guide().obj.act; };
  assert.deepEqual(['gold', 'sign', 'ship10', 'plaques7'].map(to), ['feast', 'stove', 'boat', 'feast']);
});
