'use strict';
// 地有多大、怎么一垄一垄往外开：十六列八行、八垄，两列一垄。头五垄收够了格数就开，后三垄要等找着那根打了八个结的绳子。
// 2.1、2.2 存下的五十格读进来，每一格都还在原来的位置上。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');
const { half, full } = require('./sample/farm50.json');         // 用 2.2 的代码造的两份：开到第三垄的，五垄全开了、地里长着大南瓜的

const F = G.Farm, W = F.AT.w, H = F.AT.h;
/** 原来第 i 格（一行十格）在世界里的哪儿：左上角是 (29, 3)。 */
const was = (i) => ({ x: 29 + (i % 10), y: 3 + Math.floor(i / 10) });
const now = (i) => { const c = was(i); return F.index(c.x, c.y); };
const read = (save) => G.deserialize(JSON.stringify(save));
const cells = [...Array(F.N).keys()];

test('地是十六列八行，八垄；老地那五十格都在里头', () => {
  assert.deepEqual([W, H, F.N, F.BEDS], [16, 8, 128, 8]);
  for (let i = 0; i < 50; i++) assert.ok(now(i) >= 0, `老地第 ${i} 格`);
  for (const i of cells) { const c = F.at(i); assert.equal(F.index(c.x, c.y), i); }
});

for (const [name, save] of [['开到第三垄的', half], ['五垄全开了的', full]]) {
  test(`老存档：${name}，种着什么、荒到几成，一格一格都还在原地`, () => {
    const s = read(save), old = save.farm;
    assert.equal(s.farm.land.length, F.N);
    assert.equal(s.farm.bed.length, F.N);
    for (let i = 0; i < 50; i++) {
      assert.equal(s.farm.land[now(i)], old.land[i], `第 ${i} 格的荒草石头`);
      assert.deepEqual(s.farm.bed[now(i)], old.bed[i], `第 ${i} 格种的`);
    }
    const mine = new Set([...Array(50).keys()].map(now));
    for (const i of cells) if (!mine.has(i)) { assert.equal(s.farm.land[i], F.HARD[F.wild(i)], `新地第 ${i} 格是荒的`); assert.equal(s.farm.bed[i], null); }
    for (const k of ['total', 'at', 'pick', 'last', 'lv', 'due', 'known', 'found', 'got', 'bigs']) assert.deepEqual(s.farm[k], old[k], k);
  });

  test(`老存档：${name}，开过的几垄不又锁上，存了再读也不再挪`, () => {
    const s = read(save), n = save === half ? 3 : 5;
    assert.equal(F.beds(s), n);
    const again = G.deserialize(G.serialize(s));
    assert.deepEqual(again.farm, s.farm);
    s.farm.total += 5;
    assert.equal(F.beds(G.deserialize(G.serialize(s))), n, '又收了几格，还是这几垄');
  });
}

test('老存档：地里那个大南瓜还在原地，拔得出来', () => {
  const s = read(full), o = full.farm.big;
  assert.deepEqual(s.farm.big, { id: o.id, i: now(o.i), pulls: o.pulls });
  const c = F.at(s.farm.big.i);
  assert.deepEqual([c.x, c.y], [was(o.i).x, was(o.i).y]);
  while (s.farm.big) F.pull(s);
  assert.equal(s.farm.bigs.pumpkin, (full.farm.bigs.pumpkin || 0) + 1);
});

test('老存档：旧东西埋的地方没挪，挖过的不再有，没挖过的还在原来那格底下', () => {
  const at = { plaque: 40, spool: 43, horse: 44, hoe: 47, wine: 29, cress: 23, napa: 32, chive: 5, cuke: 35, eggplant: 16, melon: 27, taro: 8 };
  for (const [id, i] of Object.entries(at)) assert.equal(F.under(now(i)), id);
  const s = read(half);
  assert.equal(F.under(now(44)), 'horse');
  s.farm.land[now(44)] = 1; s.farm.total = F.OPEN[4];
  while (s.farm.land[now(44)] > 0) F.work(s, now(44));
  assert.equal(s.farm.found.horse, s.day);
});

// ---------- 跟林子接上 ----------

test('荒地里的树桩就是原来那儿的树，压着的石头也对得上，一棵不多一块不少', () => {
  const s = fresh(1);
  G.Sim.init(s);
  const trees = new Set(G.map.trees.map((t) => F.index(t.x, t.y))), rocks = new Set(G.map.rocks.map((t) => F.index(t.x, t.y)));
  for (const i of cells) {
    if (F.wild(i) === 'stump') assert.ok(trees.has(i), `第 ${i} 格是树桩，可那儿本来没有树`);
    if (trees.has(i)) assert.equal(F.wild(i), 'stump', `第 ${i} 格压着树`);
    if (rocks.has(i)) assert.equal(F.wild(i), 'rock', `第 ${i} 格压着石头`);
  }
});

/** 开了地、开到第 n 垄的村子，把地图摆出来。 */
function village(n) {
  const s = fresh(1);
  s.day = 9;
  F.start(s);
  if (n > 1) s.farm.had = n;
  G.Sim.init(s);
  return s;
}
const standing = (kind) => G.map.objects.filter((o) => o.act === kind).map((o) => o.id);

test('头几天看得到的只有两垄那么大，再往东还是林子：树照砍，石头照敲；开到哪儿，哪儿的才让开', () => {
  const bare = fresh(1);
  G.Sim.init(bare);
  const [trees, rocks] = [standing('tree'), standing('rock')], shape = JSON.stringify([G.map.trees, G.map.rocks]);
  for (let n = 1; n <= F.BEDS; n++) {
    const s = village(n), reach = F.reach(s);
    assert.equal(F.beds(s), n);
    assert.ok(reach <= n + 1 && reach >= n, `${n} 垄看得到 ${reach} 垄`);
    const gone = (t) => { const i = F.index(t.x, t.y); return i >= 0 && F.bed(i) < reach; };
    assert.deepEqual(standing('tree'), trees.filter((i) => !gone(G.map.trees[i])), `开了 ${n} 垄的树`);
    assert.deepEqual(standing('rock'), rocks.filter((i) => !gone(G.map.rocks[i])), `开了 ${n} 垄的石头`);
    for (const o of G.map.objects) if (/^farm_(rock|stump)$/.test(o.kind)) assert.ok(F.bed(o.id) < reach, '没轮到的垄里没有地里的石头树桩');
    assert.equal(JSON.stringify([G.map.trees, G.map.rocks]), shape, '编号不动');
  }
  assert.equal(F.reach(village(1)), 2);
});

test('嫁接的四棵都在地外头，挨着地，八垄全开了也碰得着', () => {
  const s = village(8);
  s.farm.lv.graft = 4;
  G.Map.refresh(G.map, s);
  const list = F.fruits(s);
  assert.equal(new Set(list.map((q) => q.tree)).size, 4);
  for (const { tree, item } of list) {
    const t = G.map.trees[tree];
    assert.ok(F.index(t.x, t.y) < 0, `${item} 压在地里了`);
    assert.ok(F.gap(t.x * 16 + 8, t.y * 16 + 8) < 80, `${item} 离地太远`);
    assert.ok(G.map.objects.some((o) => o.kind === 'fruit' && o.id === tree && o.item === item), item);
  }
});

test('地边上没有树冠遮住菜：紧挨着最底下一排的南边空着', () => {
  village(8);
  for (const o of G.map.objects) if (o.kind === 'tree' && !o.border) assert.ok(!(F.index(o.x, o.y - 1) >= 0 || F.index(o.x, o.y - 2) >= 0), `树 ${o.id} 遮住了菜`);
});

// ---------- 一垄一垄开 ----------

test('头五垄收够了就开；第五垄开完，再往东要等找着那根绳子', () => {
  const s = village(1);
  s.farm.land.fill(0);
  assert.equal(F.OPEN.length, 5);
  for (let k = 1; k < 5; k++) {
    s.farm.total = F.OPEN[k] - 1;
    assert.equal(F.beds(s), k);
    assert.equal(F.short(s), 1);
    s.farm.total++;
    assert.equal(F.beds(s), k + 1);
  }
  s.farm.total = 99999;
  assert.equal(F.beds(s), 5);
  assert.equal(F.short(s), 0);
  assert.equal(F.reach(s), 5, '篱笆外头就是林子，看不出还有地');
});

test('找着绳子，第六垄当场开；后两垄从那天起再收够格数，一垄一垄来', () => {
  const s = village(5), log = record('farm:bed');
  s.farm.total = 2000;
  s.farm.land.fill(0);
  F.unroll(s);
  assert.equal(F.beds(s), 6);
  assert.deepEqual(log.map((e) => e.p.n), [6]);
  assert.equal(F.reach(s), 7);
  const need = F.short(s);
  assert.ok(need >= 100, `再收 ${need} 格`);
  s.farm.total += need - 1;
  assert.equal(F.beds(s), 6);
  s.farm.bed[0] = { id: 'greens', age: 99, wet: 9, dry: 0, n: 0 };
  F.work(s, 0);
  assert.equal(F.beds(s), 7);
  assert.deepEqual(log.map((e) => e.p.n), [6, 7]);
  assert.ok(F.short(s) > 0);
  s.farm.total += F.short(s);
  assert.equal(F.beds(s), 8);
  assert.equal(F.short(s), 0);
  F.unroll(s);
  assert.equal(log.length, 2, '绳子只找着一回');
});

// ---------- 地大了，走一趟就干完 ----------

const cell = (c, r) => r * W + c;
/** 开到第 n 垄、草都清了、全熟了的地；人站在田头。 */
function ripe(n, { tool = 1, canal = 0, crop = 'greens' } = {}) {
  const s = village(n);
  Object.assign(s, { day: 9, clock: 6.2 });
  s.gate.free = s.side.free = 1;
  s.daily = G.newDaily(9); s.daily.weather = '晴天'; s.daily.event.st = 'off';
  Object.assign(s.daily.farm, { swap: 9, birds: 9 });
  s.farm.total = 99999; s.farm.rope = n > 5 ? 99999 - F.FAR[n - 6] : 0; s.farm.had = 0;
  if (n < 5) s.farm.total = F.OPEN[n - 1];
  s.farm.land.fill(0);
  Object.assign(s.farm.lv, { tool, canal });
  for (const i of cells) s.farm.bed[i] = F.free(s, i) ? { id: crop, age: 99, wet: 0, dry: 0, n: 0 } : null;
  G.Map.refresh(G.map, s);
  G.Actor.place(G.player, F.AT.x + 1, F.AT.y + H);
  assert.equal(F.beds(s), n);
  return s;
}
const run = (sec, stop) => { let t = 0; for (; t < sec && !(stop && stop()); t += 1 / 60) G.Sim.update(1 / 60); return t; };

test('农具一级一级往上，一下带一、二、三、五行，最好的那把一下带一整列', () => {
  for (const [lv, rows] of [[1, 1], [2, 2], [3, 3], [4, 5], [5, 8]]) {
    const s = ripe(5, { tool: lv, canal: 2 });
    s.farm.pick = '';
    G.Actor.place(G.player, F.AT.x, F.AT.y + 3);
    run(6, () => { G.Sim.steer(1, 0); return G.player.x > (F.AT.x + 6) * 16; });
    G.Sim.steer(0, 0);
    const done = [...Array(H).keys()].filter((r) => !s.farm.bed[cell(3, r)].id);
    assert.equal(done.length, rows, `农具 ${lv} 级：${done}`);
    assert.ok(done.includes(3));
  }
});

test('点一下哪一垄，她就走过去把那一垄干完，干完停下；别的垄一格不动', () => {
  for (const tool of [1, 2, 3, 4, 5]) {
    const s = ripe(5, { tool });
    s.farm.pick = 'radish'; s.farm.known.radish = 1;
    G.Actor.place(G.player, F.AT.x + 6, F.AT.y + H + 1);
    const c = F.at(cell(6, 5));
    assert.equal(G.Sim.tap(c.x * 16 + 8, c.y * 16 + 8), 'extra');
    assert.equal(F.running(), true);
    run(30, () => !F.running());
    run(0.6);
    for (const i of cells) if (F.free(s, i)) assert.equal(s.farm.bed[i].id, F.bed(i) === 3 ? 'radish' : 'greens', `农具 ${tool} 级，第 ${i} 格`);
    assert.equal(G.player.moving, false);
  }
});

test('点的那一垄没活，就是走过去看看；没开的那一垄说还差几格', () => {
  const s = ripe(3), c = F.at(cell(2, 3));
  for (const i of cells) if (F.bed(i) === 1) s.farm.bed[i] = { id: 'greens', age: 0.1, wet: 14, dry: 0, n: 0 };
  G.Sim.tap(c.x * 16 + 8, c.y * 16 + 8);
  assert.equal(F.running(), false);
  assert.ok(G.player.intent, '走过去');
  const log = record('toast'), d = F.at(cell(6, 3));
  G.Sim.tap(d.x * 16 + 8, d.y * 16 + 8);
  assert.match(log[0].p.text, new RegExp(`再收 ${F.short(s)} 格`));
});

test('满级八垄从头到尾一趟，十五秒以内：原来五垄要十秒', () => {
  const s = ripe(8, { tool: 5, canal: 2 });
  let done = 0;
  G.bus.on('farm:done', () => done++);
  G.Actor.place(G.player, F.AT.x, F.AT.y);
  assert.equal(F.run(), true);
  const t = run(60, () => done > 0);
  assert.equal(F.left(s), 0);
  assert.ok(t <= 15, `用了 ${t.toFixed(1)} 秒`);
});

test('农具每好一级，八垄干一趟就快一截', () => {
  const took = [1, 2, 3, 4, 5].map((tool) => { ripe(8, { tool, canal: 2 }); let done = 0; G.bus.on('farm:done', () => done++); F.run(); return run(200, () => done > 0); });
  for (let k = 1; k < 5; k++) assert.ok(took[k] < took[k - 1] * 0.82, took.map((t) => t.toFixed(1)).join(' '));
});
