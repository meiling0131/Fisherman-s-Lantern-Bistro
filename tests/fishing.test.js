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
  if (!G.map) setup();
  const spot = G.map.spots.fisherRiver[2];              // 这一段浅水宽，鱼有地方逃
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

test('开局按各鱼种的目标数量放鱼', () => {
  const s = fresh();
  G.Sim.init(s);
  const count = (sp) => G.fish.filter((f) => f.sp === sp).length;
  assert.equal(count('crucian'), 6);
  assert.equal(count('shrimp'), 5);
  assert.equal(count('clam'), 6);
  assert.equal(count('sardine'), 8);
  assert.equal(count('trout'), 3, '金鳟天天早上有');
  assert.equal(count('catfish'), 0, '鲶鱼傍晚才出现');
  assert.equal(count('squid'), 0, '鱿鱼晚上才出现');
});

test('目标数量随时间变化', () => {
  const s = setup();
  s.daily.weather = '晴朗';
  const morning = G.Fishing.targetCounts(7, s);
  const night = G.Fishing.targetCounts(19, s);
  assert.equal(morning.catfish, 0);
  assert.equal(morning.squid, 0);
  assert.equal(morning.bass, 2);
  assert.equal(morning.trout, 3);
  assert.equal(night.catfish, 2);
  assert.equal(night.squid, 3);
  assert.equal(night.bass, 0);
  assert.equal(night.trout, 0);
  assert.equal(G.Fishing.targetCounts(13.5, s).trout, 3, '午市的时候也还在');
  assert.equal(G.Fishing.targetCounts(14, s).trout, 0);
  s.daily.weather = '小雨';
  assert.equal(G.Fishing.targetCounts(7, s).trout, 5, '下雨多两条');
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
  G.addItem(s, 'crucian', G.fishCap(s));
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

// ---------- 个头、纪录、大鱼 ----------

test('每条鱼有个头：平常的在常见尺寸上下两成', () => {
  setup();
  for (let i = 0; i < 200; i++) {
    const f = G.Fishing.add('carp', 100, 100);
    assert.equal(f.big, false);
    const cm = G.Fishing.sizeOf(f);
    assert.ok(cm >= 30 && cm <= 46 && Number.isInteger(cm), `${cm} 厘米`);
  }
  const giant = G.Fishing.add('carp', 100, 100, { big: true });
  assert.ok(G.Fishing.sizeOf(giant) >= 57);
});

test('抓到鱼报尺寸；第一次抓到不算破纪录，之后更大才算', () => {
  const at = bank();
  const s = setup({}, at);
  const log = record('fish:caught');
  const grab = (k) => {
    const f = G.Fishing.add('clam', at.x + 6, at.y, { k });
    G.player.cooldown = 0;
    G.Fishing.strike(ctx(), f.x, f.y);
    run(0.3);
  };
  grab(1); grab(0.8); grab(1.2);
  assert.deepEqual(log.map((e) => [e.p.cm, e.p.record]), [[5, false], [4, false], [6, true]]);
  assert.equal(s.records.clam, 6);
  assert.deepEqual(s.daily.big, { sp: 'clam', cm: 6 });
});

test('大个头的蛤蜊直接到手，顶三份', () => {
  const at = bank();
  const s = setup({}, at);
  G.Fishing.add('clam', at.x + 6, at.y, { big: true });
  G.Fishing.strike(ctx(), at.x + 6, at.y);
  run(0.3);
  assert.equal(s.inv.clam, 3);
  assert.equal(s.stats.caught.clam, 1, '数量按一条算');
  assert.equal(G.Fight.cur, null);
});

/** 抓住一条大鲫鱼，停在拉锯刚开始。 */
function hookBig() {
  const at = bank();
  const s = setup({}, at);
  const f = frozenBig('crucian', at.x - 10, at.y);
  for (let i = 0; i < 20 && !G.Fight.cur; i++) {      // 徒手有概率滑脱，多试几次
    G.player.cooldown = 0;
    f.mode = 'pause'; f.t = 9999; f.x = at.x - 10; f.y = at.y;
    G.Fishing.strike(ctx(), f.x, f.y);
    run(0.2);
  }
  assert.ok(G.Fight.cur, '应该进入拉锯');
  return { s, f };
}
function frozenBig(sp, x, y) {
  const f = G.Fishing.add(sp, x, y, { big: true });
  f.mode = 'pause'; f.t = 9999;
  return f;
}

test('抓中大个头：先进入拉锯，还没到手', () => {
  const { s, f } = hookBig();
  assert.equal(G.Fight.cur.fish, f);
  assert.equal(s.inv.crucian || 0, 0);
  assert.ok(G.fish.includes(f));
});

test('拉锯赢了：得三份，渔火涨一截；鱼篓满了也装得下', () => {
  const { s, f } = hookBig();
  G.addItem(s, 'shrimp', 30);
  const log = record('fish:caught');
  while (G.Fight.cur) { G.Fight.hold = G.Fight.cur.phase !== 'surge'; G.Fight.update(0.02); }
  assert.equal(s.inv.crucian, 3);
  assert.equal(log[0].p.big, true);
  assert.equal(log[0].p.n, 3);
  assert.equal(s.glow, 10);
  assert.ok(!G.fish.includes(f));
});

test('拉锯输了：鱼跑掉，什么都没少', () => {
  const { s, f } = hookBig();
  const log = record('fish:escaped', 'fish:caught');
  while (G.Fight.cur) { G.Fight.hold = true; G.Fight.update(0.02); }
  assert.equal(s.inv.crucian || 0, 0);
  assert.deepEqual(log.map((e) => e.evt), ['fish:escaped']);
  assert.ok(G.fish.includes(f));
  assert.equal(f.mode, 'flee');
  assert.equal(s.glow, 0);
});

test('换一局：没拉完的大鱼不会带过去', () => {
  hookBig();
  G.Fight.hold = true;
  setup();
  assert.equal(G.Fight.cur, null);
  assert.equal(G.Fight.hold, false);
});

test('大个头出现的机会：平常约 6%，大鱼缘翻倍，大物日三倍', () => {
  const s = setup();
  s.day = 3;
  assert.ok(Math.abs(G.Fishing.bigChance(s) - 0.06) < 1e-9);
  s.perks.bigfish = 1;
  assert.ok(Math.abs(G.Fishing.bigChance(s) - 0.12) < 1e-9);
  s.daily.plan = 'giant';
  assert.ok(Math.abs(G.Fishing.bigChance(s) - 0.36) < 1e-9);
});

test('第 1 天早上没有大个头，留给第一次鱼汛', () => {
  const s = setup();
  assert.equal(G.Fishing.bigChance(s), 0);
  s.clock = 11;
  assert.ok(G.Fishing.bigChance(s) > 0);
});

test('大潮日：沙滩上的蟹贝多一倍，河里照旧', () => {
  const s = setup();
  s.daily.plan = 'tide';
  const n = G.Fishing.targetCounts(12, s);
  assert.equal(n.clam, G.FISH.clam.count * 2);
  assert.equal(n.crab, G.FISH.crab.count * 2);
  assert.equal(n.crucian, G.FISH.crucian.count);
});
