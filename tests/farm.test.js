'use strict';
// 「一亩三分地」：开荒、播种、浇水、长、收，走过去就干活，一趟干完，添置。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const F = G.Farm;
/** 开好的地；cleared 为真是荒草石头都清干净了，beds 是开了几垄。 */
function field({ day = 5, clock = 6, cleared = true, beds = 1 } = {}) {
  const s = fresh(3);
  s.day = day; s.clock = clock;
  s.daily = G.newDaily(day);
  s.daily.weather = '晴天';
  s.tale.from = 1;
  F.start(s);
  if (cleared) s.farm.land = s.farm.land.map(() => 0);
  s.farm.total = F.OPEN[beds - 1];
  return s;
}
/** 把第 i 格种上，浇透。 */
function plant(s, i, id, more) { s.farm.known[id] = 1; return Object.assign(s.farm.bed[i] = { id, age: 0, wet: F.SOAK, dry: 0, n: 0 }, more); }
/** 真的开一局，人站在第 i 格上。 */
function play(opt) {
  const s = field(opt);
  s.gate.free = 1;
  s.side.free = 1;
  G.Sim.init(s);
  s.daily.weather = '晴天';
  return s;
}
function stand(i) { const c = F.at(i); G.Actor.place(G.player, c.x, c.y); }
function run(sec, each) { for (let t = 0; t < sec; t += 1 / 30) { if (each) each(); G.Sim.update(1 / 30); } }
/** 人在客栈二楼。 */
function upstairs(opt) {
  const s = field(Object.assign({ day: 9, clock: 9, beds: 5 }, opt));
  s.gate.free = s.side.free = s.buildings.inn = 1;
  Object.assign(s.daily.farm, { swap: 9, birds: 9 });
  G.Sim.init(s);
  s.daily.weather = '晴天';
  G.Inn.up(G.player);
  return s;
}

// ---------- 地 ----------

test('没开地的时候什么都没有；开了地，头一垄能干活，后头几垄拦着', () => {
  const s = fresh(1);
  assert.equal(F.open(s), false);
  assert.equal(F.todo(s, 0), '');
  F.start(s);
  assert.equal(F.open(s), true);
  assert.equal(s.farm.at, s.day);
  assert.equal(F.beds(s), 1);
  assert.ok(F.free(s, F.index(F.AT.x, F.AT.y)));
  assert.ok(!F.free(s, F.index(F.AT.x + 2, F.AT.y)), '第二垄还没开');
  assert.deepEqual(Object.keys(s.farm.known).sort(), Object.keys(F.CROPS).filter((id) => F.CROPS[id].from === 'jar').sort());
});

test('格子和编号对得上，地外头是 -1', () => {
  for (const i of [0, 9, 10, 27, F.N - 1]) { const c = F.at(i); assert.equal(F.index(c.x, c.y), i); }
  assert.equal(F.index(F.AT.x - 1, F.AT.y), -1);
  assert.equal(F.index(F.AT.x, F.AT.y + F.AT.h), -1);
});

test('五垄里各有各的荒：头一垄没有树桩，每一垄埋着一样旧东西，种子齐了刚好是罐子里没有的那几样', () => {
  const s = fresh(1);
  F.start(s);
  const bed = (k) => s.farm.land.map((n, i) => ({ n, i })).filter(({ i }) => F.bed(i) === k);
  assert.ok(bed(0).every(({ n }) => n !== F.HARD.stump));
  for (let k = 0; k < F.BEDS; k++) assert.equal(bed(k).filter(({ i }) => F.RELICS[F.under(i)]).length, 1, `第 ${k + 1} 垄`);
  const seeds = s.farm.land.map((n, i) => F.under(i)).filter((x) => F.CROPS[x]).sort();
  assert.deepEqual(seeds, Object.keys(F.CROPS).filter((id) => typeof F.CROPS[id].from === 'number').sort());
  for (const id of seeds) assert.equal(F.bed(s.farm.land.findIndex((n, i) => F.under(i) === id)) + 1, F.CROPS[id].from, id);
});

test('草一下割掉，石头三下、树桩四下；敲开了给木头石头，压着的种子和旧东西归她', () => {
  const s = field({ cleared: false, beds: 5 }), log = record('farm:clear', 'farm:seed', 'farm:relic');
  const at = (kind) => s.farm.land.findIndex((n) => n === F.HARD[kind]);
  const grass = at('grass'), rock = s.farm.land.findIndex((n, i) => n === F.HARD.rock && F.CROPS[F.under(i)]), stump = at('stump');
  assert.equal(F.todo(s, grass), 'cut');
  assert.equal(F.todo(s, rock), 'hit');
  F.work(s, grass);
  assert.equal(s.farm.land[grass], 0);
  const stone = s.stone, wood = s.wood;
  for (let k = 0; k < F.HARD.rock; k++) F.work(s, rock);
  assert.ok(s.stone > stone);
  assert.ok(s.farm.known[F.under(rock)]);
  for (let k = 0; k < F.HARD.stump; k++) F.work(s, stump);
  assert.ok(s.wood > wood);
  const relic = s.farm.land.findIndex((n, i) => F.under(i) === 'plaque');
  while (s.farm.land[relic] > 0) F.work(s, relic);
  assert.equal(s.farm.found.plaque, s.day);
  assert.ok(log.some((e) => e.evt === 'farm:relic' && e.p.id === 'plaque'));
  assert.ok(log.some((e) => e.evt === 'farm:seed'));
});

test('收过的格数够了，往旁边再开一垄；差多少说得出来', () => {
  const s = field();
  const i = 2;                                             // 第二垄
  assert.equal(F.todo(s, i), '');
  assert.equal(F.short(s), F.OPEN[1]);
  s.farm.total = F.OPEN[1] - 1;
  assert.equal(F.short(s), 1);
  plant(s, 0, 'greens', { age: 99 });
  const log = record('farm:bed');
  F.work(s, 0);
  assert.equal(F.beds(s), 2);
  assert.deepEqual(log.map((e) => e.p.n), [2]);
  s.farm.total = 9999;
  assert.equal(F.short(s), 0);
});

// ---------- 长 ----------

test('空地下种，接着要浇水，浇透了就没事了，熟了能收', () => {
  const s = field();
  s.farm.pick = 'greens';
  assert.equal(F.todo(s, 0), 'sow');
  F.work(s, 0);
  assert.equal(s.farm.bed[0].id, 'greens');
  assert.equal(F.todo(s, 0), 'water');
  F.work(s, 0);
  assert.equal(F.todo(s, 0), '');
  F.grow(s, F.CROPS.greens.grow - 0.5);
  assert.notEqual(F.todo(s, 0), 'reap');
  F.grow(s, 1);
  assert.equal(F.todo(s, 0), 'reap');
  assert.equal(F.stage(s, 0), 4);
  const had = s.inv.veg || 0;
  F.work(s, 0);
  assert.equal(s.inv.veg - had, F.CROPS.greens.n + 1, '一直没干过，多收一份');
  assert.deepEqual(s.farm.bed[0], { was: 'greens' });
  assert.equal(s.farm.total, 1);
});

test('干着长得慢一半，也不多收那一份；浇到一半再浇也行，剩得多的不用浇', () => {
  const s = field();
  plant(s, 0, 'potato', { wet: 0 });
  plant(s, 1, 'potato');
  F.grow(s, 10);
  assert.ok(Math.abs(s.farm.bed[0].age - 5) < 1e-6);
  assert.ok(Math.abs(s.farm.bed[1].age - 10) < 1e-6);
  assert.equal(F.todo(s, 1), 'water', '剩下的湿气撑不到熟');
  F.grow(s, 100);
  const had = s.inv.potato || 0;
  F.work(s, 0);
  assert.equal(s.inv.potato - had, F.CROPS.potato.n);
  plant(s, 2, 'greens', { age: 1, wet: F.CROPS.greens.grow - 0.5 });
  s.farm.total = 999;
  assert.equal(F.todo(s, 2), '', '撑得到熟，不用再浇');
  plant(s, 2, 'greens', { age: 0, wet: F.CROPS.greens.grow - 0.5 });
  assert.equal(F.todo(s, 2), 'water');
});

test('刚下种、刚割过，转身就浇上的，不算干过；半个钟头还没浇，才算干了', () => {
  const s = play({ clock: 6.2 }), c = F.at(12);
  Object.assign(s.daily.farm, { swap: 9, birds: 9 });
  s.farm.total = F.OPEN[1];
  s.farm.pick = 'radish'; s.farm.known.radish = 1;
  G.Actor.place(G.player, c.x, c.y);              // 站在一格上，等她自己种上、自己浇上：中间隔着几帧
  run(1);
  assert.deepEqual([s.farm.bed[12].id, s.farm.bed[12].wet > 13, s.farm.bed[12].dry], ['radish', true, 0]);
  const t = field();
  plant(t, 0, 'greens', { wet: 0 });
  F.grow(t, 0.01);
  assert.equal(t.farm.bed[0].dry, 0, '才下种');
  F.grow(t, 1);
  assert.equal(t.farm.bed[0].dry, 1, '一个钟头没浇');
  plant(t, 1, 'greens', { wet: 0 });
  F.grow(t, 10);
  assert.equal(t.farm.bed[1].dry, 1, '下了种就去睡，一夜没浇');
  plant(t, 2, 'greens', { age: 4, wet: 0 });
  F.grow(t, 0.01);
  assert.equal(t.farm.bed[2].dry, 1, '长到一半断了水，马上就算');
  plant(t, 3, 'chive', { age: F.CROPS.chive.grow, wet: 0 });
  F.work(t, 3);
  F.grow(t, 0.01);
  assert.equal(t.farm.bed[3].dry, 0, '刚割过，又是新的一茬');
});

test('长到哪一步：下种、冒芽、半大、快熟、熟了，一步一步往上，不往回走', () => {
  const s = field();
  plant(s, 0, 'corn', { wet: 1000 });
  const seen = [];
  for (let h = 0; h <= F.CROPS.corn.grow; h += 0.5) { const k = F.stage(s, 0); if (seen.at(-1) !== k) seen.push(k); F.grow(s, 0.5); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4]);
});

test('韭菜割了又长，连收三回，地才空出来', () => {
  const s = field();
  plant(s, 0, 'chive', { wet: 1000 });
  for (let k = 1; k <= F.TIMES; k++) {
    F.grow(s, k === 1 ? F.CROPS.chive.grow : F.CROPS.chive.again);
    assert.equal(F.todo(s, 0), 'reap', `第 ${k} 回`);
    F.work(s, 0);
  }
  assert.deepEqual(s.farm.bed[0], { was: 'chive' });
  assert.equal(s.farm.got.chive, F.TIMES);
});

test('过了季节不能下种，种下的照长；故事没起头的时候没有季节，什么都能种', () => {
  const s = field({ day: 4 });                             // 小雪，冬天
  s.farm.known.melon = 1;
  assert.equal(F.can(s, 'melon', 0), false);
  assert.equal(F.can(s, 'radish', 0), true);
  assert.equal(F.can(s, 'napa', 0), false, '还没得着种子');
  s.farm.pick = 'melon';
  assert.equal(F.todo(s, 0), '');
  plant(s, 0, 'melon', { wet: 1000 });
  F.grow(s, 100);
  assert.equal(F.todo(s, 0), 'reap');
  s.tale.from = 0;
  assert.equal(F.can(s, 'melon', 1), true);
});

test('每一季都有得种：罐子里的种子一年到头至少有一样长得了', () => {
  for (const when of ['autumn', 'winter', 'spring', 'summer']) {
    assert.ok(F.ORDER.some((id) => F.CROPS[id].from === 'jar' && F.CROPS[id].when.includes(when)), when);
    assert.ok(F.ORDER.filter((id) => F.CROPS[id].when.includes(when)).length >= 4, when);
  }
});

test('照旧：原来种什么还种什么，过了季的、没种过的跟着上一回下的种', () => {
  const s = field({ day: 4 });
  s.farm.known.napa = s.farm.known.melon = 1;
  s.farm.bed[0] = { was: 'napa' };
  s.farm.bed[1] = { was: 'melon' };
  s.farm.pick = 'same';
  assert.equal(F.seed(s, 0), 'napa');
  F.work(s, 0);
  assert.equal(s.farm.bed[0].id, 'napa');
  assert.equal(F.seed(s, 1), 'napa');
  s.farm.pick = '';
  assert.equal(F.todo(s, 1), '', '先不种');
});

test('下雨天不用浇：早上地是湿的，当天种下的也是湿的', () => {
  const s = field();
  plant(s, 0, 'radish', { wet: 0 });
  s.daily.weather = '小雨';
  F.overnight(s, 6);
  assert.ok(s.farm.bed[0].wet > 12);
  s.farm.pick = 'greens';
  F.work(s, 1);
  assert.equal(F.todo(s, 1), '');
});

test('夜里也长：睡一觉起来，傍晚种的青菜熟了', () => {
  const s = play({ clock: 21 });
  plant(s, 0, 'greens');
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.equal(F.todo(s, 0), 'reap');
});

test('存档那一遍不动真的，也不出声：连存两回一模一样', () => {
  const s = play({ clock: 23 });
  for (let i = 0; i < 6; i++) plant(s, i, 'radish');
  G.Sim.sleep();
  const log = record('farm:big', 'farm:ripe', 'farm:built', 'farm:strip');
  const a = JSON.stringify(G.Sim.snapshot().farm), b = JSON.stringify(G.Sim.snapshot().farm);
  assert.equal(a, b);
  assert.equal(log.length, 0);
});

// ---------- 新菜 ----------

test('头一回收到一样新菜，就会一道做法；再收不再说', () => {
  const s = field();
  const log = record('farm:dish');
  plant(s, 0, 'cuke', { age: 99 });
  plant(s, 1, 'cuke', { age: 99 });
  assert.equal(G.Cooking.learnt(s, 'smashed_cuke'), false);
  F.work(s, 0);
  assert.equal(G.Cooking.learnt(s, 'smashed_cuke'), true);
  F.work(s, 1);
  assert.deepEqual(log.map((e) => e.p.id), ['smashed_cuke']);
});

test('每样作物都收得到一样东西，做得出至少一道菜；教的菜都在菜谱里，用得上这样料', () => {
  for (const id of F.ORDER) {
    const c = F.CROPS[id];
    assert.ok(G.ITEMS[c.item], id);
    assert.ok(G.RECIPE_ORDER.some((r) => G.RECIPES[r].needs[c.item]), `${id} 没有菜用得上`);
    if (c.dish) { assert.ok(G.RECIPES[c.dish].farm, c.dish); assert.ok(G.RECIPES[c.dish].needs[c.item], c.dish); }
  }
  const taught = F.ORDER.map((id) => F.CROPS[id].dish).filter(Boolean);
  for (const r of G.RECIPE_ORDER) if (G.RECIPES[r].farm) assert.ok(taught.includes(r) || G.RECIPES[r].hidden || r === F.FEAST, `${r} 学不会`);
});

test('收过一百格，学会大丰收', () => {
  const s = field();
  s.farm.total = F.FEAST_AT - 1;
  plant(s, 0, 'greens', { age: 99 });
  assert.equal(G.Cooking.learnt(s, F.FEAST), false);
  F.work(s, 0);
  assert.equal(G.Cooking.learnt(s, F.FEAST), true);
});

// ---------- 人在地里 ----------

test('走过去就干活：横着走过一行，草割了、种下了、浇了，一格不落', () => {
  const s = play({ cleared: true, beds: 5 });
  s.farm.pick = 'greens';
  stand(0);
  G.player.dir = 'right';
  run(14, () => G.Sim.steer(1, 0));
  for (let i = 0; i < F.AT.w; i++) {
    assert.equal(s.farm.bed[i] && s.farm.bed[i].id, 'greens', `第 ${i} 格没种`);
    assert.ok(s.farm.bed[i].wet > 0, `第 ${i} 格没浇`);
  }
});

test('地里有活的时候走得慢些，干完了照常走', () => {
  const s = play();
  s.farm.pick = 'greens';
  stand(0);
  run(0.05);
  assert.ok(F.drag(s) < 1);
  run(2);
  assert.equal(F.drag(s), 1);
});

test('屋里、镇上、面板开着的时候地里的活不动；人不在，菜照长', () => {
  const s = play();
  plant(s, 0, 'radish');
  G.Town.at = 'sand';
  F.update(33, s, false);
  assert.ok(s.farm.bed[0].age > 0.9);
  assert.equal(s.farm.bed[1], null, '没人下种');
  G.Town.at = '';
});

test('石头挡路：推着往前走，几下敲开，人就过去了', () => {
  const s = play({ beds: 5 });
  const i = 5;                                             // 第一行原来有块石头的那格
  assert.equal(F.wild(i), 'rock');
  s.farm.land[i] = F.HARD.rock;
  G.Map.refresh(G.map, s);
  const c = F.at(i);
  assert.equal(G.Map.walkable(G.map, c.x, c.y), false);
  stand(i - 1);
  run(4, () => G.Sim.steer(1, 0));
  assert.equal(s.farm.land[i], 0);
  assert.equal(G.Map.walkable(G.map, c.x, c.y), true);
  assert.ok(F.index(G.Actor.tileOf(G.player).x, G.Actor.tileOf(G.player).y) > i || G.Actor.tileOf(G.player).x > c.x);
});

test('点一下石头：走过去敲到开；动作键在石头跟前也敲得动', () => {
  const s = play({ beds: 5 });
  s.farm.pick = '';
  const i = 23;
  s.farm.land[i] = F.HARD.rock;
  G.Map.refresh(G.map, s);
  const c = F.at(i);
  stand(0);
  G.Sim.tap(c.x * 16 + 8, c.y * 16 + 8);
  run(5);
  assert.equal(s.farm.land[i], 0);
  s.farm.land[i] = F.HARD.rock;
  G.Map.refresh(G.map, s);
  stand(i - 1);
  G.player.dir = 'right';
  const n = G.Sim.near();
  assert.equal(n && n.kind, 'rock');
  G.Sim.act();
  assert.equal(s.farm.land[i], F.HARD.rock - 1);
});

test('农具好了，一下带两行、三行', () => {
  for (const [lv, rows] of [[1, 1], [2, 2], [3, 3]]) {
    const s = play({ beds: 5 });
    s.farm.lv.tool = lv;
    s.farm.pick = 'greens';
    stand(10);                                             // 第二行
    run(12, () => G.Sim.steer(1, 0));
    const done = [0, 1, 2, 3, 4].filter((r) => s.farm.bed[r * 10 + 4]);
    assert.equal(done.length, rows, `农具 ${lv} 级`);
  }
});

test('一趟干完：自己走遍开了的几垄，该收的收、该种的种、该浇的浇，干完就停；推一下摇杆不走了', () => {
  const s = play({ beds: 2, cleared: false });
  s.farm.pick = 'greens';
  stand(0);
  const all = [...Array(F.N).keys()].filter((i) => F.free(s, i));
  assert.ok(F.left(s) >= all.length);
  F.run();
  assert.ok(F.running());
  run(60, () => { if (F.running() === false) return; });
  assert.equal(F.left(s), 0);
  assert.equal(F.running(), false);
  for (const i of all) assert.equal(s.farm.bed[i].id, 'greens', `第 ${i} 格`);
  for (const i of all) s.farm.bed[i] = null;
  F.run();
  run(1);
  G.Sim.steer(0, 1);
  run(0.5);
  assert.equal(F.running(), false);
});

test('歇手：一趟干到一半能停，人也站住，地里的活还在', () => {
  const s = play({ beds: 2, cleared: false });
  G.Actor.place(G.player, F.AT.x + 1, F.AT.y + F.AT.h + 3);
  F.run();
  run(0.2);
  assert.ok(G.player.intent && F.running());
  F.stop();
  assert.equal(F.running(), false);
  assert.equal(G.player.intent, null);
  run(3);
  assert.equal(G.player.moving, false);
  assert.ok(F.left(s) > 0);
});

test('手指从地里划起，是人跟着走；人不在地里、从地外头划起，还是看别处', () => {
  play({ beds: 2 });
  const at = (i) => [(F.at(i).x + 0.5) * G.TILE, (F.at(i).y + 0.5) * G.TILE];
  stand(1);
  assert.equal(G.Sim.sweeps(...at(12)), true);
  assert.equal(G.Sim.sweeps(...at(8)), false, '还没开的那几垄');
  assert.equal(G.Sim.sweeps(20 * G.TILE, 24 * G.TILE), false);
  G.Actor.place(G.player, 24, 24);
  assert.equal(G.Sim.sweeps(...at(12)), false);
});

test('没开的那几垄走进去什么都不干', () => {
  const s = play({ cleared: false });
  const i = 6;
  const was = s.farm.land.slice();
  stand(i);
  run(2);
  assert.deepEqual(s.farm.land, was);
});

test('开地以后压在地里的、紧挨着南边遮住菜的树让开，编号不动，别处一棵不少', () => {
  const s = fresh(1);
  G.Sim.init(s);
  const list = () => G.map.objects.filter((o) => o.act === 'tree').map((o) => o.id);
  const before = list(), trees = JSON.stringify(G.map.trees);
  const inside = G.map.trees.map((t, i) => (F.index(t.x, t.y) >= 0 || F.index(t.x, t.y - 1) >= 0 ? i : -1)).filter((i) => i >= 0);
  assert.ok(inside.some((i) => G.map.trees[i].y === F.AT.y + F.AT.h), '南边那几棵没算上');
  assert.ok(inside.length > 0);
  F.start(s);
  G.Map.refresh(G.map, s);
  assert.deepEqual(list(), before.filter((i) => !inside.includes(i)));
  assert.equal(JSON.stringify(G.map.trees), trees);
  for (const id of inside) { const t = G.map.trees[id], i = F.index(t.x, t.y); if (i >= 0) assert.equal(s.farm.land[i], F.HARD.stump, '原来的树成了树桩'); }
});

test('地里不长时令料，新鲜事也不往地里撒东西', () => {
  const s = fresh(1);
  s.day = 5; s.tale.from = 1;
  F.start(s);
  G.Sim.init(s);
  for (let d = 3; d < 30; d++) { s.day = d; for (const p of G.Forage.spots(s)) assert.equal(F.index(p.x, p.y), -1, `第 ${d} 天`); }
});

// ---------- 添置 ----------

test('添置：钱、木石、收过的格数都够了才动得了；当天付钱，第二天早上装好；一回装一样', () => {
  const s = play();
  const next = F.next(s, 'tool');
  s.farm.total = next.after;
  assert.match(F.why(s, 'tool'), /./, '没钱');
  s.coins = 1e6; s.wood = s.stone = 999;
  assert.equal(F.why(s, 'tool'), '');
  const coins = s.coins;
  assert.ok(F.build(s, 'tool'));
  assert.equal(coins - s.coins, next.coins);
  assert.equal(F.wide(s), 1, '还没装好');
  s.farm.total = 9999;
  assert.match(F.why(s, 'canal'), /./, '一回装一样');
  s.clock = 23;
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.equal(F.wide(s), 2);
  assert.equal(s.farm.due, '');
});

test('每样添置都写全了：名字、每一级的价钱、要收过几格、有什么用；一级比一级贵', () => {
  for (const id of Object.keys(F.WORKS)) {
    const w = F.WORKS[id];
    assert.ok(w.name && w.levels.length >= 1, id);
    let last = 0;
    for (const l of w.levels) { assert.ok(l.coins > last, id); last = l.coins; assert.ok(l.text, id); assert.ok(l.after >= 0, id); }
  }
});

test('水渠：每天早上自己浇好；接到头了一直不干', () => {
  const s = field();
  plant(s, 0, 'radish', { wet: 0 });
  s.farm.lv.canal = 1;
  F.overnight(s, 6);
  assert.ok(s.farm.bed[0].wet >= F.SOAK - 0.01);
  s.farm.lv.canal = 2;
  plant(s, 1, 'corn', { wet: 0 });
  F.grow(s, 18);
  assert.equal(s.farm.bed[1].age, 18);
  assert.equal(s.farm.bed[1].dry, 0);
  assert.equal(F.todo(s, 1), '');
});

test('鸡舍：每天早上有蛋，走到跟前就捡', () => {
  const s = play();
  s.farm.lv.coop = 2;
  s.clock = 23;
  G.Sim.sleep();
  G.Sim.nextDay();
  const n = s.daily.farm.eggs;
  assert.equal(n, F.WORKS.coop.eggs[2]);
  const had = s.inv.egg || 0;
  F.pickUp(s);
  assert.equal(s.inv.egg || 0, had, '离得远捡不着');
  G.player.x = F.COOP.x * 16 + 16; G.player.y = (F.COOP.y + F.COOP.h) * 16 + 6;
  F.pickUp(s);
  assert.equal(s.inv.egg - had, n);
  assert.equal(s.daily.farm.eggs, 0);
});

test('暖棚：罩着的那几垄，过了季也能种', () => {
  const s = field({ day: 4, beds: 5 });
  s.farm.known.cuke = 1;
  assert.equal(F.can(s, 'cuke', 0), false);
  s.farm.lv.shed = 1;
  assert.equal(F.can(s, 'cuke', 0), true);
  assert.equal(F.can(s, 'cuke', 2), false);
  s.farm.lv.shed = 3;
  assert.equal(F.can(s, 'cuke', 9), true);
});

test('石磨和酒坛：每天早上豆子磨成豆腐、大米酿成米酒，有多少磨多少，能关掉', () => {
  const s = field();
  s.farm.lv.mill = 1;
  s.inv = { bean: 4, rice: 100 };
  F.overnight(s, 6);
  const n = F.WORKS.mill.most[1];
  assert.equal(s.inv.tofu, 4);
  assert.equal(s.inv.bean, 0);
  assert.equal(s.inv.wine, n);
  assert.equal(s.inv.rice, 100 - n);
  s.farm.off.wine = 1;
  F.overnight(s, 6);
  assert.equal(s.inv.wine, n);
});

test('嫁接：东边的树一棵棵接上，到了季节天天结果，走过去就摘，一棵一天一回', () => {
  const s = play({ day: 22 });                             // 秋天
  s.farm.lv.graft = 1;
  const [t] = F.fruits(s);
  assert.equal(t.item, 'persimmon');
  assert.ok(t.ripe);
  const tree = G.map.trees[t.tree];
  G.player.x = tree.x * 16 + 8; G.player.y = tree.y * 16 + 22;
  F.pickUp(s);
  assert.ok(s.inv.persimmon > 0);
  const had = s.inv.persimmon;
  F.pickUp(s);
  assert.equal(s.inv.persimmon, had);
  assert.equal(F.fruits(s)[0].ripe, false);
  s.farm.lv.graft = 4;
  assert.deepEqual(F.fruits(s).map((q) => q.item), ['persimmon', 'pear', 'plum', 'toon']);
  assert.equal(F.fruits(s)[3].ripe, false, '香椿是春天的');
});

// ---------- 惊喜 ----------

test('今日宜种：一天一样，当季、手上有的；今天种下的长得快', () => {
  const s = field({ day: 4 });
  const seen = new Set();
  for (let d = 4; d < 30; d++) {
    s.day = d;
    const id = F.lucky(s);
    assert.ok(id && F.can(s, id, 0), `第 ${d} 天`);
    assert.equal(F.lucky(s), id);
    seen.add(id);
  }
  assert.ok(seen.size >= 3);
  s.day = 4;
  const id = F.lucky(s);
  s.farm.pick = id;
  F.work(s, 0);
  F.work(s, 0);
  F.grow(s, 2);
  assert.ok(s.farm.bed[0].age > 2.5);
});

test('宜种一天里不变：当天捡到的种子，明天才算进来；开地头一天看罐子里那几样', () => {
  let moved = 0;
  for (let day = 5; day < 45; day++) {
    const s = field({ day }), was = F.lucky(s);
    assert.ok(!was || F.CROPS[was].from === 'jar', '头一天');
    for (const id of F.ORDER) if (F.CROPS[id].from !== 'jar') { F.learn(s, id, 'dig'); assert.equal(F.lucky(s), was, `第 ${day} 天捡到${F.CROPS[id].name}`); }
    s.day++;
    if (F.CROPS[F.lucky(s)] && F.CROPS[F.lucky(s)].from !== 'jar') moved++;
  }
  assert.ok(moved > 5, '第二天就轮得到新的');
});

test('大个头：三格见方种同一样、都没干过，过一夜说不定长成一个大的；收上来给一堆', () => {
  const s = field({ beds: 5 }), NIGHTS = 80;
  let grown = 0;
  for (let k = 0; k < NIGHTS; k++) {
    s.day++;
    s.farm.big = null;
    for (const i of [0, 1, 2, 10, 11, 12, 20, 21, 22]) plant(s, i, 'napa', { age: 19, wet: 99 });
    F.overnight(s, 6);
    if (s.farm.big) grown++;
  }
  assert.ok(grown > NIGHTS * 0.06 && grown < NIGHTS * 0.28, `${NIGHTS} 夜长出来 ${grown} 回`);
  s.farm.big = { id: 'napa', i: 0, pulls: 0 };
  for (const i of [0, 1, 2, 10, 11, 12, 20, 21, 22]) s.farm.bed[i] = { was: 'napa' };
  assert.equal(F.todo(s, 11), '', '底下那几格先别动');
  const had = s.inv.napa || 0;
  let pulls = 0;
  while (s.farm.big) { F.pull(s); pulls++; assert.ok(pulls < 20); }
  assert.equal(pulls, F.PULLS);
  assert.equal((s.inv.napa || 0) - had, F.BIG);
  assert.equal(s.farm.bigs.napa, 1);
  assert.equal(F.todo(s, 11), 'sow');
  assert.ok(G.Decor.owns(s, F.CROPS.napa.big), '头一回送一件家具');
});

test('种得杂、干过一回，都长不出大个头', () => {
  const s = field({ beds: 5 });
  for (let night = 0; night < 80; night++) {
    s.day++;
    for (const i of [0, 1, 2, 10, 11, 12, 20, 21, 22]) plant(s, i, 'napa', { age: 19, wet: 99, dry: i === 11 ? 1 : 0 });
    F.overnight(s, 6);
    assert.equal(s.farm.big, null);
  }
});

test('夜里的客人：隔几天才来，啃熟了的，走近就跑，留下点东西；一晚最多啃三格', () => {
  let nights = 0, days = 0;
  for (let day = 6; day < 40; day++) { const s = field({ day, beds: 5 }); for (let i = 0; i < 12; i++) plant(s, i, 'radish', { age: 99 }); days++; if (F.prowls(s)) nights++; }
  assert.ok(nights >= days * 0.2 && nights <= days * 0.5, `${days} 天来了 ${nights} 回`);

  const s = play({ day: 6, clock: 22, beds: 5 });
  for (let i = 0; i < 12; i++) plant(s, i, 'radish', { age: 99 });
  while (!F.prowls(s)) s.day++;
  G.Actor.place(G.player, 24, 23);
  const log = record('farm:prowl', 'farm:strip', 'farm:shoo');
  let t = 0;
  for (; t < 60 && s.clock < 23.9; t += 1 / 30) G.Sim.update(1 / 30);
  assert.equal(log.filter((e) => e.evt === 'farm:prowl').length, 1);
  assert.equal(log.filter((e) => e.evt === 'farm:strip').length, F.BITES);

  const q = play({ day: s.day, clock: 22, beds: 5 });
  for (let i = 0; i < 12; i++) plant(q, i, 'radish', { age: 99 });
  const log2 = record('farm:prowl', 'farm:shoo', 'farm:strip');
  G.Actor.place(G.player, 24, 23);
  for (let k = 0; k < 40 * 30 && !log2.some((e) => e.evt === 'farm:shoo'); k++) {
    if (F.beast) { G.player.x = F.beast.x; G.player.y = F.beast.y + 4; }
    G.Sim.update(1 / 30);
  }
  const shoo = log2.find((e) => e.evt === 'farm:shoo');
  assert.ok(shoo, '走近了没跑');
  assert.ok(shoo.p.seed || shoo.p.n > 0, '什么都没留下');
});

test('去看看：听见动静，自己走过去，追到跟前把它赶跑', () => {
  const s = play({ beds: 5, day: 17, clock: 22.4 });
  for (let i = 0; i < F.N; i++) plant(s, i, 'greens', { age: 7.5, wet: 30 });
  G.Actor.place(G.player, 33, 13);
  F.beast = { kind: 'rabbit', x: 36 * G.TILE, y: 4 * G.TILE, dir: 'left', st: 'come', t: 0, i: -1, ate: 0 };
  s.daily.farm.prowl = 1;
  const log = record('farm:shoo');
  F.chase();
  assert.ok(G.player.intent);
  run(20, () => log.length > 0);
  assert.equal(log.length, 1);
  assert.equal(G.player.intent, null, '赶跑了就站住');
  run(6);
  assert.equal(F.beast, null);
  F.chase();                                                // 已经跑了：什么都不做
  assert.equal(G.player.intent, null);
});

test('人在客栈二楼：去收菜、去看看，都先下楼再过去，不会卡在楼上', () => {
  const s = upstairs();
  s.farm.pick = '';
  for (let i = 0; i < 12; i++) plant(s, i, 'greens', { age: 9 });
  assert.equal(F.run(), true);
  run(40, () => {});
  assert.notEqual(G.player.floor, 2, '该下楼了');
  assert.equal(F.ripe(s), 0, '熟了的都收了');
  assert.equal(F.running(), false);
  const t = upstairs({ clock: 22.4 }), log = record('farm:shoo');
  for (let i = 0; i < F.N; i++) plant(t, i, 'greens', { age: 7.5, wet: 30 });
  t.daily.farm.prowl = 1;
  F.beast = { kind: 'rabbit', x: 36 * G.TILE, y: 4 * G.TILE, dir: 'left', st: 'come', t: 0, i: -1, ate: 0 };
  F.chase();
  run(20, () => log.length > 0);
  assert.equal(log.length, 1, '赶跑了');
});

test('他回来那晚钟停着等人，地里也停着：不长，也不会越等收得越多', () => {
  const s = play({ day: 9, clock: 20.2 });
  Object.assign(s.daily.farm, { swap: 9, birds: 9 });
  G.Actor.place(G.player, 33, 13);
  plant(s, 0, 'greens', { age: 1 });
  G.Tale.night = { stage: 'boat', dish: '', cooked: false, grade: 0, guest: null, gave: false };
  try {
    run(60);
    assert.deepEqual([s.clock, s.farm.bed[0].age, s.farm.bed[0].wet], [20.2, 1, F.SOAK]);
  } finally { G.Tale.night = null; }
  run(10);
  assert.ok(s.farm.bed[0].age > 1, '钟走起来，接着长');
});

test('番邦的种子：船在的时候卖，一天一包，买了就会种；都会了就不卖了', () => {
  const s = play({ day: 9, clock: 9 });
  s.coins = 1e5;
  G.Boat.update(s);
  const first = F.offer(s);
  assert.ok(first && F.CROPS[first.id].from === 'boat' && first.coins > 0);
  assert.ok(F.buySeed(s));
  assert.ok(s.farm.known[first.id]);
  assert.equal(F.offer(s), null, '一天一包');
  for (const id of F.ORDER) s.farm.known[id] = 1;
  s.daily.farm.seed = 0;
  assert.equal(F.offer(s), null);
});

// ---------- 帮手 ----------

test('农人：收、照旧种上、浇水，都看得见他在地里走；账上写着收了多少', () => {
  const s = play({ beds: 3 });
  s.buildings.house1 = 2;
  G.Residents.sync(s);
  s.farm.total = F.HAND_AT;
  const r = s.residents[0];
  assert.ok(G.Residents.openings(s).includes('farmer'));
  assert.ok(G.Residents.assign(s, r.id, 'farmer'));
  for (let i = 0; i < F.N; i++) if (F.free(s, i)) plant(s, i, 'radish', { age: 99 });
  const beds = s.farm.bed.filter(Boolean).length;
  s.clock = 8;
  G.Actor.place(G.player, 24, 23);
  run(33 * 6);
  const w = G.Residents.work(s, r);
  assert.ok(w.got.radish >= beds * F.CROPS.radish.n * 0.8, `收了 ${w.got.radish}`);
  assert.ok(s.farm.bed.filter((b) => b && b.id === 'radish' && b.age < 90).length >= beds * 0.8, '种回去了');
});

test('农人没活的时候在田头站着，那几格走得到', () => {
  const s = play({ beds: 5 });
  Object.assign(s.farm.lv, { coop: 3, mill: 2 });
  G.Sim.init(s);
  for (const x of [F.SIGN.x + 1, F.SIGN.x + 2]) assert.ok(G.Path.find(G.map, G.map.spots.home.x, G.map.spots.home.y, x, F.SIGN.y), `(${x},${F.SIGN.y})`);
});

test('开了地，杂工不会对着让开了的那几棵树砍', () => {
  const s = play();
  Object.assign(s.farm, { at: 0, land: [], bed: [], known: {}, total: 0 });
  s.buildings.house1 = 2;
  s.stone = 999;                                       // 石头够多，尽着砍树
  G.Residents.sync(s);
  for (const r of s.residents.slice(0, 2)) G.Residents.assign(s, r.id, 'laborer');
  G.Sim.init(s);
  s.clock = 8;
  G.Actor.place(G.player, 24, 23);
  let inside = 0, outside = 0;
  const chop = (e) => { if (F.covers(e.x, e.y)) inside++; else outside++; };
  G.bus.on('resident:chop', chop);
  run(33 * 4);
  assert.ok(inside > 0, '没开地的时候，那几棵照砍');
  F.start(s);
  inside = outside = 0;
  run(33 * 5);
  G.bus.off('resident:chop', chop);
  assert.equal(inside, 0);
  assert.ok(outside > 0, '别处的照砍');
});

test('按钮上的短话：农人写再收几格，别的写第几天，请得到了就不写', () => {
  const s = field();
  s.gate = { free: 0 };
  s.farm.total = F.HAND_AT - 7;
  assert.equal(G.Gate.short(s, 'farmer', 1), '再收 7 格');
  s.farm.total = F.HAND_AT;
  assert.equal(G.Gate.short(s, 'farmer', 1), '');
  const why = G.Gate.why(s, 'chef', 1);
  assert.equal(G.Gate.short(s, 'chef', 1), why ? `第 ${G.Gate.day('chef', 1)} 天` : '');
});

test('还没开地、收得不够，请不到农人', () => {
  const s = play();
  s.buildings.house1 = 1;
  G.Residents.sync(s);
  assert.ok(!G.Residents.openings(s).includes('farmer'));
  assert.equal(G.Residents.assign(s, s.residents[0].id, 'farmer'), false);
});

// ---------- 存档 ----------

test('老存档没有地：补上空的，不算进度；坏了的收拾干净', () => {
  const s = fresh(1);
  delete s.farm;
  delete s.daily.farm;
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back.farm, G.newState().farm);
  assert.equal(G.isBlank(back), true);
  F.start(back);
  back.farm.bed[3] = { id: '没有的菜', age: 1 };
  back.farm.bed[4] = 7;
  back.farm.land[5] = '石头';
  back.farm.known.nothing = 1;
  back.farm.pick = 'nothing';
  const fixed = G.deserialize(G.serialize(back));
  assert.equal(fixed.farm.bed[3], null);
  assert.equal(fixed.farm.bed[4], null);
  assert.equal(fixed.farm.land[5], 0);
  assert.equal(fixed.farm.known.nothing, undefined);
  assert.equal(fixed.farm.pick, 'same');
  assert.equal(fixed.farm.land.length, F.N);
});

// ---------- 她的地：支线四段 ----------

const Side = () => G.Side;
/** 能放支线的一局：第几天、几点，人在小馆门口。 */
function story(day, clock, edit) {
  const s = fresh(3);
  s.day = day; s.clock = clock;
  s.daily = G.newDaily(day);
  s.daily.weather = '晴天';
  s.tale.from = 1;
  if (edit) edit(s);
  G.Tale.show = null;
  G.Sim.init(s);
  s.daily.event.st = 'done';                       // 今天的新鲜事不来抢
  Side().check(s);
  return s;
}
const later = (s, day, clock) => { s.day = day; s.clock = clock; s.daily = G.newDaily(day); Side().check(s); };
const found = (s, n) => { for (const k of Object.keys(F.RELICS).slice(0, n)) s.farm.found[k] = 1; };
/** 讲到 id 为止。 */
function heard(s, id) { for (const q of ['field1', 'field2', 'field3', 'field4']) { s.side.seen[q] = (s.day - 2) * 24 + 12; if (q === id) break; } if (!F.open(s)) F.start(s); }

test('第 4 天起，不营业的时候，老周说起小屋后头那块地；听完就能开地', () => {
  const s = story(3, 8);
  assert.equal(Side().due(s), '');
  later(s, 4, 8);
  assert.equal(Side().due(s), 'field1');
  s.open = true;
  assert.equal(Side().due(s), '', '开着门，先顾客人');
  s.open = false;
  const log = record('farm:open');
  Side().play('field1');
  assert.equal(F.open(s), true);
  assert.equal(log.length, 1);
  later(s, 4, 20);
  assert.equal(Side().due(s), '', '一棵菜还没收');
});

test('收过头一茬，天黑了他来尝一口；五样旧东西都挖出来，说那坛酒；阿舟回来以后三个人开封', () => {
  const s = story(5, 15);
  heard(s, 'field1');
  s.farm.total = 3;
  assert.equal(Side().due(s), '', '天还没黑');
  s.clock = 19;
  assert.equal(Side().due(s), 'field2');
  Side().play('field2');
  found(s, 5);
  later(s, 5, 22);
  assert.equal(Side().due(s), '', '一晚最多一段');
  s.farm.found = {}; found(s, 4);
  later(s, 6, 20);
  assert.equal(Side().due(s), '', '还差一样');
  found(s, 5);
  assert.equal(Side().due(s), 'field3');
  assert.equal(F.lit(s), false);
  Side().play('field3');
  assert.equal(F.lit(s), true, '竹竿上的灯亮了');
  later(s, 8, 20);
  assert.equal(Side().due(s), '', '阿舟还没回来');
  later(s, 25, 20);
  s.tale.home = 24;
  assert.equal(Side().due(s), 'field4');
  const wine = s.inv.wine || 0;
  Side().play('field4');
  assert.ok(s.inv.wine > wine);
  assert.equal(Side().done(s, 'field'), true);
});

test('老存档一样从头看；不排队，也不挡别的线', () => {
  const s = story(23, 9, (q) => { for (const id of Object.keys(q.buildings)) q.buildings[id] = G.buildingDef(id).max; q.side.free = 1; });
  const seen = [];
  for (let i = 0; i < 12; i++) { const id = Side().due(s); if (!id) break; seen.push(id); Side().play(id); s.clock += 1.6; }
  assert.ok(seen.includes('field1'), seen.join());
  assert.ok(seen.some((id) => !id.startsWith('field')), seen.join());
});

test('灯挂上以后，大个头长得勤些；宜种那天下的种，机会还是大得多', () => {
  const s = story(9, 9);
  heard(s, 'field2');
  const a = F.odds(s, 0), b = F.odds(s, 1);
  s.side.seen.field3 = 8 * 24 + 20;
  assert.ok(F.odds(s, 0) > a && F.odds(s, 1) > b);
  assert.ok(F.odds(s, 1) > F.odds(s, 0) && F.odds(s, 1) < 0.7);
});

test('讲那坛酒的时候阿舟在不在家，话不一样；酒开了以后，选种树就长着树，选埋酒就埋着酒', () => {
  const s = story(9, 20);
  heard(s, 'field2');
  const text = () => G.Lore.scene('field3', s).map((l) => [].concat(l.text).join('｜')).join('\n');
  assert.match(text(), /等他回来/);
  s.tale.home = 24;
  assert.match(text(), /叫上他/);
  assert.doesNotMatch(text(), /等他回来/);
  assert.equal(F.kept(s), '');
  heard(s, 'field4');
  s.side.pick.plant = 0;
  assert.equal(F.kept(s), 'tree');
  s.side.pick.plant = 1;
  assert.equal(F.kept(s), 'wine');
});

test('中秋走回家：小木马挖出来了，两个人就说起它；没挖着不提', () => {
  const s = story(24, 20);
  heard(s, 'field2');
  const hopes = () => G.Story.scene('walk', s).map((b) => b.hope);
  assert.ok(!hopes().includes('field'));
  s.farm.found.horse = 1;
  assert.ok(hopes().includes('field'));
});

test('家书里提一句那块地', () => {
  const s = story(8, 20);
  s.side.seen.field1 = 4 * 24 + 8; s.side.seen.field2 = 5 * 24 + 20;
  const note = Side().note(s, 'eve', 8);
  assert.equal(note.key, 'field');
  assert.ok(note.text.length > 10 && note.text.length < 90, note.text);
});

test('指名要收一样：箭头指着熟了的那样；大个头在地里，任务的箭头就指着它', () => {
  const s = play({ beds: 5, day: 17 });
  s.farm.pick = '';
  for (let i = 0; i < 9; i++) plant(s, i, 'greens', { age: 9 });
  plant(s, 44, 'radish', { age: F.CROPS.radish.grow });
  stand(0);
  const tileOf = (q) => F.index(Math.floor(q.x / G.TILE), Math.floor(q.y / G.TILE));
  assert.equal(tileOf(F.spot(s)), 0, '随便有活的，最近那格');
  assert.deepEqual([tileOf(F.lead(s, 'radish')), F.lead(s, 'radish').label], [44, '收萝卜']);
  assert.equal(F.crop(s, 'radish'), F.CROPS.radish.n, '收上来至少几份');
  assert.equal(F.crop(s, 'melon'), 0);
  // 只收这一样，收够了就办后头的事（踩过的格子照旧顺手收，所以从没种东西的那边走过去）
  let then = 0;
  stand(49);
  assert.equal(F.fetch(s, 'radish', 2, () => then++), true);
  run(15, () => {});
  assert.deepEqual([s.inv.radish >= 2, then, F.ripe(s)], [true, 1, 9], '别的菜不动');
  assert.equal(F.fetch(s, 'radish', 99), false, '没有熟着的了');
  // 任务「拔出一个大个头」：长出来了，箭头就指着它
  const q = story(17, 9, (x) => { x.quest.index = G.QUESTS.length; });
  heard(q, 'field1');
  q.farm.land.fill(0);
  q.farm.total = F.OPEN[4];
  q.farm.big = { id: 'radish', i: 26, pulls: 0 };
  G.Quests.update(q);
  G.Quests.claimAll(q);
  q.quest.pin = 'giant';
  G.Map.refresh(G.map, q);
  assert.deepEqual([tileOf(G.Sim.guide()), G.Sim.guide().label], [37, '拔萝卜'], '指着大个头当中');
  G.Sim.navigate(G.Sim.guide());
  run(25, () => {});
  assert.equal(q.farm.bigs.radish, 1, '走过去，一直拔到出来');
});

test('旧东西埋在哪儿，话要说对：有压在草底下的，就得提一句草', () => {
  const s = fresh(1);
  F.start(s);
  const under = new Set(s.farm.land.map((n, i) => (F.RELICS[F.under(i)] ? F.wild(i) : '')).filter(Boolean));
  assert.ok(under.has('grass'));
  const hint = G.ERRANDS.find((e) => e.id === 'dig').hint;
  for (const [kind, word] of [['grass', /草/], ['rock', /石头/], ['stump', /树桩/]]) if (under.has(kind)) assert.match(hint, word);
  assert.match(G.Lore.hint('field3', s), /草/);
});

test('种地的几件见识：讲过才冒出来，箭头指到地里，做到了就算', () => {
  const s = story(6, 9, (q) => { q.quest.index = G.QUESTS.length; });
  const has = (id) => G.Quests.errands(s).find((e) => e.def.id === id);
  assert.equal(has('till'), undefined);
  heard(s, 'field1');
  assert.deepEqual([has('till').cur, has('till').goal], [0, 10]);
  s.quest.pin = 'till';
  const t = G.Sim.guide();
  assert.ok(F.gap(t.x, t.y) < 20, '指着地里');
  for (const i of s.farm.land.keys()) if (F.bed(i) === 0) s.farm.land[i] = 0;
  assert.equal(has('till').done, true);
  assert.equal(has('dig'), undefined, '他还没尝过，不提旧东西');
  heard(s, 'field2');
  assert.equal(has('dig').cur, 0);
  found(s, 5);
  assert.equal(has('dig').done, true);
});

test('自己种的菜，大集上也收，也能摆到自家摊位上；没种过的不会急着收', () => {
  const s = story(6, 9, (q) => { q.buildings.bazaar = 1; q.buildings.restaurant = 2; });
  heard(s, 'field1');
  const B = G.Bazaar;
  for (const id of F.ORDER) { const it = F.CROPS[id].item; s.inv[it] = 5; assert.ok(B.sellable(s).some((q) => q.id === it), it); assert.ok(B.plain(it) >= 1 && B.hot(it) > B.plain(it), it); assert.ok(B.unit(s, it) >= 3, it); }
  const wants = () => { const all = new Set(); for (s.day = 6; s.day < 90; s.day++) { s.daily = G.newDaily(s.day); all.add(B.wants(s)[1]); } return all; };
  assert.ok(!wants().has('napa'));
  s.farm.got.napa = 4;
  assert.ok(wants().has('napa'));
  // 当天头一回收到新菜，急收的两样不跟着换
  for (s.day = 6; s.day < 60; s.day++) {
    s.farm.got = {}; s.daily = G.newDaily(s.day);
    const was = B.wants(s).slice();
    for (const id of F.ORDER) { s.farm.got[id] = 1; assert.deepEqual(B.wants(s), was, `第 ${s.day} 天收到${F.CROPS[id].name}`); }
  }
});

test('抽到及时雨：地里浇透，也长一截', () => {
  const s = story(9, 9);
  heard(s, 'field1');
  assert.equal(G.CARDS.rain.when(s), true, '没有菜园，有地也算');
  s.farm.land = s.farm.land.map(() => 0);
  const b = plant(s, 0, 'radish', { wet: 0 });
  G.CARDS.rain.now(s);
  assert.ok(b.age > 4 && b.wet > 4, JSON.stringify(b));
});

test('见识里写给人看的数，跟规则对得上', () => {
  const goal = (id) => G.ERRANDS.find((q) => q.id === id), crop = goal('crop');
  assert.equal(crop.goal, F.OPEN[2]);
  assert.match(crop.text, new RegExp(`收 ${F.OPEN[2]} 格`));
  assert.match(crop.hint, new RegExp(`收满 ${F.OPEN[1]} 格开第二垄，${F.OPEN[2]} 格开第三垄`));
  assert.equal(goal('sorts').goal, F.ORDER.filter((id) => F.CROPS[id].from !== 'gift').length, '别处的人给的不算在里头');
  const s = field();
  s.farm.total = F.OPEN[3] - 1;
  assert.equal(goal('sorts').when(s), false);
  s.farm.total = F.OPEN[3];
  assert.equal(goal('sorts').when(s), true, '第四垄开了，种子也快齐了');
});

test('别处带回来的种子也种得进这块地：没得着以前哪儿也不提，得着了种、收、教菜都跟别的一样', () => {
  F.add('testtea', { name: '试茶', item: 'bean', grow: 6, again: 3, n: 2, when: ['spring', 'summer', 'autumn'], from: 'gift', where: '山上的人给的', note: '慢慢来。' });
  try {
    const s = field();
    assert.deepEqual([F.ORDER.includes('testtea'), F.told(s, 'testtea'), F.told(s, 'cuke')], [true, false, true]);
    assert.ok(!F.grown(s).includes('testtea') && F.lucky(s) !== 'testtea');
    assert.equal(F.learn(s, 'testtea', 'gift'), true);
    assert.equal(F.told(s, 'testtea'), true);
    plant(s, 0, 'testtea', { age: 6 });
    assert.equal(F.todo(s, 0), 'reap');
    assert.throws(() => F.add('testtea', {}), /撞上/);
    const back = G.deserialize(G.serialize(s));
    assert.ok(back.farm.known.testtea && back.farm.bed[0].id === 'testtea');
  } finally { F.ORDER.pop(); delete F.CROPS.testtea; }
});
