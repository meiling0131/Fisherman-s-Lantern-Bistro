'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16;

/** 开一局，清空自然生成的鱼，把玩家放到指定像素位置。 */
function setup(levels, at) {
  const s = fresh();
  Object.assign(s.buildings, levels || {});
  G.Sim.init(s);
  G.fish.length = 0;
  if (at) { G.player.x = at.x; G.player.y = at.y; }
  return s;
}
/** 放一条不会动的鱼，方便判定。 */
function frozen(sp, x, y) {
  const f = G.Fishing.add(sp, x, y);
  f.mode = 'pause';
  f.t = 9999;
  return f;
}
const ctx = () => ({ state: G.state, map: G.map, player: G.player });
function run(seconds, dt) {
  const step = dt || 0.05;
  for (let t = 0; t < seconds; t += step) G.Fishing.update(step, ctx());
}
/** 河东岸的一个站位（岸上、挨着水），以及它西边的水面点。 */
function bank() {
  const spot = G.map.spots.fisherRiver[0];
  return { x: spot.x * T + 8, y: spot.y * T + 8 };
}

test('徒手必中蛤蜊，碰到要鱼叉的鱼则提示太大', () => {
  setup();
  const clam = frozen('clam', 100, 100);
  const carp = frozen('carp', 300, 100);
  const tool = G.TOOLS[0];
  assert.deepEqual(G.Fishing.resolveHit(G.state, tool, G.fish, 102, 101, true).caught, [clam]);
  const r = G.Fishing.resolveHit(G.state, tool, G.fish, 300, 100, true);
  assert.deepEqual(r.tooBig, [carp]);
  assert.equal(r.caught.length, 0);
});

test('徒手抓小鲫鱼按概率成功：受惊时约 85%，平静时更高', () => {
  setup();
  const tool = G.TOOLS[0];
  const f = frozen('crucian', 50, 50);
  let calm = 0, scared = 0;
  const N = 600;
  f.mode = 'pause';
  for (let i = 0; i < N; i++) if (G.Fishing.resolveHit(G.state, tool, G.fish, 50, 50, true).caught.length) calm++;
  f.mode = 'flee';
  for (let i = 0; i < N; i++) if (G.Fishing.resolveHit(G.state, tool, G.fish, 50, 50, true).caught.length) scared++;
  assert.ok(scared / N > 0.79 && scared / N < 0.91, `受惊 ${scared / N}`);
  assert.ok(calm / N > 0.91, `平静 ${calm / N}`);
});

test('命中半径外的鱼不受影响', () => {
  setup();
  frozen('clam', 100, 100);
  const r = G.Fishing.resolveHit(G.state, G.TOOLS[0], G.fish, 100 + 11, 100, true);
  assert.equal(r.caught.length + r.escaped.length + r.tooBig.length, 0);
});

test('竹叉能叉 1 级的鲤鱼，叉不住 2 级的鲈鱼', () => {
  setup();
  const carp = frozen('carp', 100, 100);
  const bass = frozen('bass', 300, 100);
  const bamboo = G.TOOLS[1];
  assert.deepEqual(G.Fishing.resolveHit(G.state, bamboo, G.fish, 100, 100, false).caught, [carp]);
  const r = G.Fishing.resolveHit(G.state, bamboo, G.fish, 300, 100, false);
  assert.deepEqual(r.escaped, [bass]);
  assert.equal(r.caught.length, 0);
});

test('一次只中最近的一条；精钢鱼叉可贯穿两条', () => {
  setup();
  const a = frozen('sardine', 100, 100);
  const b = frozen('sardine', 104, 100);
  frozen('sardine', 108, 100);
  assert.deepEqual(G.Fishing.resolveHit(G.state, G.TOOLS[3], G.fish, 100, 100, false).caught, [a]);
  assert.deepEqual(G.Fishing.resolveHit(G.state, G.TOOLS[4], G.fish, 100, 100, false).caught, [a, b]);
});

test('开局按各鱼种的目标数量放鱼，金鳟当天没出现时不放', () => {
  const s = fresh();
  s.flags.trout = false;
  G.Sim.init(s);
  const count = (sp) => G.fish.filter((f) => f.sp === sp).length;
  assert.equal(count('crucian'), 6);
  assert.equal(count('shrimp'), 5);
  assert.equal(count('clam'), 6);
  assert.equal(count('sardine'), 8);
  assert.equal(count('trout'), 0);
  assert.equal(count('catfish'), 0, '鲶鱼傍晚才出现');
  assert.equal(count('squid'), 0, '鱿鱼晚上才出现');
});

test('目标数量随时间变化', () => {
  const s = setup();
  s.flags.trout = true;
  const morning = G.Fishing.targetCounts(7, s);
  const night = G.Fishing.targetCounts(19, s);
  assert.equal(morning.catfish, 0);
  assert.equal(morning.squid, 0);
  assert.equal(morning.bass, 2);
  assert.equal(morning.trout, 1);
  assert.equal(night.catfish, 2);
  assert.equal(night.squid, 3);
  assert.equal(night.bass, 0);
  assert.equal(night.trout, 0);
  s.flags.trout = false;
  assert.equal(G.Fishing.targetCounts(7, s).trout, 0);
});

test('徒手出手：0.12 秒后抓到，鱼入库并记数、发事件', () => {
  const s = setup({}, { x: 400, y: 460 });
  const clam = frozen('clam', 410, 465);
  const log = record('fish:caught', 'splash');
  assert.equal(G.Fishing.strike(ctx(), clam.x, clam.y), 'grab');
  assert.equal(s.inv.clam, undefined, '出手瞬间还没抓到');
  run(0.3);
  assert.equal(s.inv.clam, 1);
  assert.equal(s.stats.caught.clam, 1);
  assert.equal(s.stats.caughtToday, 1);
  assert.equal(G.fish.includes(clam), false);
  assert.deepEqual(log.map((e) => e.evt), ['fish:caught', 'splash']);
  assert.equal(log[0].p.sp, 'clam');
});

test('冷却中不能连续出手', () => {
  setup({}, { x: 400, y: 460 });
  assert.equal(G.Fishing.strike(ctx(), 410, 465), 'grab');
  assert.equal(G.Fishing.strike(ctx(), 410, 465), 'cooldown');
});

test('库存满了不能出手', () => {
  const s = setup({}, { x: 400, y: 460 });
  G.addItem(s, 'crucian', 20);
  const log = record('toast');
  assert.equal(G.Fishing.strike(ctx(), 410, 465), 'full');
  assert.equal(G.spears.length, 0);
  assert.equal(log.length, 1);
});

test('鱼叉要飞一会儿才落点：飞行途中不结算，落点后叉中', () => {
  const s = setup({ workshop: 1 });
  const b = bank();
  G.player.x = b.x; G.player.y = b.y;
  const carp = frozen('carp', b.x - 40, b.y);          // 40 像素外，竹叉射程 48
  assert.equal(G.Fishing.strike(ctx(), carp.x, carp.y), 'throw');
  run(0.1);
  assert.equal(s.inv.carp, undefined, '10 格/秒，40 像素要飞 0.25 秒');
  run(0.3);
  assert.equal(s.inv.carp, 1);
});

test('鱼游走了就叉空，并惊动附近的鱼', () => {
  const s = setup({ workshop: 1 });
  const b = bank();
  G.player.x = b.x; G.player.y = b.y;
  const carp = frozen('carp', b.x - 40, b.y);
  const other = frozen('crucian', b.x - 40, b.y - 20);
  const log = record('splash', 'fish:caught');
  G.Fishing.strike(ctx(), carp.x, carp.y);
  carp.x -= 30;                                         // 出手后鱼游开了
  run(0.4);
  assert.equal(s.inv.carp, undefined);
  assert.deepEqual(log.map((e) => e.evt), ['splash']);
  assert.equal(other.mode, 'flee', '水花 2 格内的鱼受惊');
});

test('鱼叉太钝时鱼挣脱并发事件', () => {
  const s = setup({ workshop: 1 });
  const b = bank();
  G.player.x = b.x; G.player.y = b.y;
  const bass = frozen('bass', b.x - 40, b.y);
  const log = record('fish:escaped');
  G.Fishing.strike(ctx(), bass.x, bass.y);
  run(0.4);
  assert.equal(s.inv.bass, undefined);
  assert.equal(log.length, 1);
  assert.equal(G.fish.includes(bass), true);
});

test('射程按渔具计算', () => {
  setup({}, { x: 100, y: 100 });
  assert.equal(G.Fishing.inRange(G.player, 100 + 24, 100, G.TOOLS[0]), true);
  assert.equal(G.Fishing.inRange(G.player, 100 + 25, 100, G.TOOLS[0]), false);
  assert.equal(G.Fishing.inRange(G.player, 100 + 48, 100, G.TOOLS[1]), true);
});

test('玩家在水里走动时，警觉半径内的鱼会逃开', () => {
  setup();
  const b = bank();
  G.player.x = b.x - T; G.player.y = b.y;               // 站进浅水
  G.player.moving = true;
  const f = G.Fishing.add('crucian', G.player.x - 14, G.player.y);
  const before = G.dist(f.x, f.y, G.player.x, G.player.y);
  run(0.6);
  assert.ok(G.dist(f.x, f.y, G.player.x, G.player.y) > before + 8, '应该游远了');
});

test('玩家站定后，鱼敢靠到一半警觉半径以外', () => {
  setup();
  const b = bank();
  G.player.x = b.x - T; G.player.y = b.y;
  G.player.moving = false;
  G.player.still = 5;
  // 小鲫鱼警觉 1.8 格，站定后减半为 0.9 格 = 14.4 像素；放在 20 像素处不应受惊
  const f = frozen('crucian', G.player.x - 20, G.player.y);
  run(0.3);
  assert.notEqual(f.mode, 'flee');
});

test('鱼始终留在自己的水域里', () => {
  const s = fresh(3);
  G.Sim.init(s);
  const b = bank();
  G.player.x = b.x - T; G.player.y = b.y;
  for (let i = 0; i < 1200; i++) {                       // 60 秒
    G.player.moving = (i % 80) < 40;                     // 时走时停，反复惊扰
    G.Fishing.update(0.05, ctx());
    if (i % 20 === 0) {
      for (const f of G.fish) {
        const zone = G.Map.zoneAt(G.map, f.x, f.y);
        assert.ok(f.def.zones.includes(zone), `${f.def.name} 跑到了 ${zone}`);
      }
    }
  }
});

test('鱼被抓走后会慢慢补回来', () => {
  setup();
  G.player.x = 24 * T; G.player.y = 22 * T;
  assert.equal(G.fish.length, 0);
  run(60, 0.1);
  assert.ok(G.fish.filter((f) => f.sp === 'crucian').length >= 2);
  assert.ok(G.fish.length >= 6);
});

test('过了出现时间的鱼会离开', () => {
  const s = setup();
  s.clock = 17.5;
  const bass = G.Fishing.add('bass', 10 * T + 8, 14 * T + 8);
  s.clock = 18.2;
  run(12, 0.1);
  assert.equal(G.fish.includes(bass), false);
});

test('桥下的鱼还在水里，只是被木板挡住了', () => {
  setup();
  const under = frozen('crucian', 10 * T + 8, 18 * T + 8);     // 木桥正下方
  const open = frozen('crucian', 10 * T + 8, 15 * T + 8);      // 桥北边的水面
  const clam = frozen('clam', 20 * T + 8, 29 * T + 8);         // 沙滩上
  assert.equal(G.map.deck[18 * G.map.w + 10], 1, '这一格应该是桥');
  assert.equal(G.Fishing.onLand(under), false);
  assert.equal(G.Fishing.hidden(under), true);
  assert.equal(G.Fishing.onLand(open), false);
  assert.equal(G.Fishing.hidden(open), false);
  assert.equal(G.Fishing.onLand(clam), true);
  assert.equal(G.Fishing.hidden(clam), false);
});
