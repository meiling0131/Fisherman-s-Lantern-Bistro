'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G } = require('./helpers');

const ZONES = ['river_shallow', 'river_deep', 'sea_shallow', 'sea_deep', 'sea_far', 'beach'];

test('菜谱共 13 道，档位在 1–5，材料都是已知物品', () => {
  assert.equal(G.RECIPE_ORDER.length, 13);
  for (const id of G.RECIPE_ORDER) {
    const r = G.RECIPES[id];
    assert.ok(r, `缺少菜谱 ${id}`);
    assert.ok(r.tier >= 1 && r.tier <= 5, `${id} 档位`);
    assert.ok(r.time > 0 && r.price > 0, `${id} 时间与售价`);
    for (const [item, n] of Object.entries(r.needs)) {
      assert.ok(G.ITEMS[item], `${id} 需要未知物品 ${item}`);
      assert.ok(n >= 1);
    }
  }
});

test('售价与设计文档一致（抽查）', () => {
  assert.equal(G.RECIPES.grilled_fish.price, 16);
  assert.deepEqual(G.RECIPES.salt_shrimp.needs, { shrimp: 2 });
  assert.equal(G.RECIPES.braised_carp.tier, 2);
  assert.deepEqual(G.RECIPES.tuna_bowl.needs, { tuna: 1, rice: 2 });
  assert.equal(G.RECIPES.lobster_feast.price, 220);
});

test('13 种鱼，水域名合法，且都是计入生鲜上限的物品', () => {
  const ids = Object.keys(G.FISH);
  assert.equal(ids.length, 13);
  for (const id of ids) {
    const f = G.FISH[id];
    assert.ok(f.zones.length >= 1, id);
    for (const z of f.zones) assert.ok(ZONES.includes(z), `${id} 的水域 ${z}`);
    assert.equal(G.ITEMS[id].kind, 'fish', `${id} 应是鱼类物品`);
    assert.ok(f.tier >= 0 && f.tier <= 3);
    assert.ok(f.to > f.from);
  }
});

test('只有 0 级的鱼可以徒手抓', () => {
  for (const [id, f] of Object.entries(G.FISH)) {
    if (f.tier === 0) assert.ok(f.hand > 0, `${id} 应可徒手`);
    else assert.equal(f.hand, 0, `${id} 不应可徒手`);
  }
});

test('每种鱼至少被一道菜用到', () => {
  const used = new Set();
  for (const id of G.RECIPE_ORDER) for (const item of Object.keys(G.RECIPES[id].needs)) used.add(item);
  for (const id of Object.keys(G.FISH)) assert.ok(used.has(id), `${id} 没有菜谱使用`);
});

test('渔具共 5 档，射程与等级随渔具台等级不减', () => {
  assert.equal(G.TOOLS.length, 5);
  assert.equal(G.TOOLS[0].hand, true);
  assert.equal(G.TOOLS[0].range, 1.5);
  for (let i = 1; i < G.TOOLS.length; i++) {
    assert.ok(G.TOOLS[i].range >= G.TOOLS[i - 1].range);
    assert.ok(G.TOOLS[i].tier >= G.TOOLS[i - 1].tier);
  }
  assert.equal(G.TOOLS[4].pierce, 2);
});

test('建筑各级花费随等级不减', () => {
  for (const key of Object.keys(G.BUILDINGS)) {
    const def = G.BUILDINGS[key];
    let prev = null;
    for (let lv = def.start + 1; lv <= def.max; lv++) {
      const c = def.levels[lv];
      assert.ok(c, `${key} 缺少 ${lv} 级花费`);
      assert.ok(c.hours > 0);
      if (prev) {
        assert.ok(c.coins >= prev.coins, `${key} ${lv} 级金币`);
        assert.ok(c.wood >= prev.wood, `${key} ${lv} 级木头`);
        assert.ok(c.stone >= prev.stone, `${key} ${lv} 级石头`);
      }
      prev = c;
    }
  }
});

test('建筑数值与设计文档一致（抽查）', () => {
  assert.deepEqual(G.BUILDINGS.restaurant.tables.slice(1), [2, 3, 4, 6, 8, 10]);
  assert.equal(G.BUILDINGS.restaurant.levels[2].served, 15);
  assert.equal(G.BUILDINGS.workshop.levels[1].coins, 80);
  assert.deepEqual(G.BUILDINGS.storage.cap, [20, 40, 80, 150]);
  assert.deepEqual(G.BUILDINGS.garden.yield, [0, 4, 8, 14]);
  assert.equal(G.BUILDINGS.pier.reqRestaurant, 2);
});

test('四间民居共用同一份定义', () => {
  assert.equal(G.BUILDING_IDS.length, 10);
  for (const id of ['house1', 'house2', 'house3', 'house4']) {
    assert.equal(G.buildingDef(id), G.BUILDINGS.house);
  }
  assert.equal(G.buildingDef('stove'), G.BUILDINGS.stove);
});

test('灶台各级的灶眼、速度与菜谱档', () => {
  assert.deepEqual(G.STOVE.slice(1).map((s) => s.slots), [1, 2, 2, 3, 4]);
  assert.deepEqual(G.STOVE.slice(1).map((s) => s.speed), [1, 1, 1.25, 1.5, 2]);
  assert.deepEqual(G.STOVE.slice(1).map((s) => s.tier), [1, 2, 3, 4, 5]);
});

test('任务共 22 个，奖励为正，都能对开局状态算出进度', () => {
  assert.equal(G.QUESTS.length, 22);
  const s = G.newState();
  for (const q of G.QUESTS) {
    assert.ok(q.reward > 0, q.id);
    assert.ok(q.goal >= 1, q.id);
    assert.equal(typeof q.cur(s), 'number', q.id);
  }
});

test('岗位日薪', () => {
  assert.equal(G.JOBS.fisher.wage, 30);
  assert.equal(G.JOBS.chef.wage, 40);
  assert.equal(G.JOBS.waiter.wage, 30);
  assert.equal(G.JOBS.laborer.wage, 25);
});

test('时间显示', () => {
  assert.equal(G.fmtTime(6), '上午 6:00');
  assert.equal(G.fmtTime(9.5), '上午 9:30');
  assert.equal(G.fmtTime(12.2), '中午 12:10');
  assert.equal(G.fmtTime(15), '下午 3:00');
  assert.equal(G.fmtTime(20.99), '晚上 8:50');
});

test('随机数可用种子复现', () => {
  G.setSeed(7);
  const a = [G.random(), G.random(), G.random()];
  G.setSeed(7);
  const b = [G.random(), G.random(), G.random()];
  assert.deepEqual(a, b);
  for (const v of a) assert.ok(v >= 0 && v < 1);
});

test('事件总线：订阅、触发、取消', () => {
  G.bus.clear();
  const got = [];
  const fn = G.bus.on('x', (p) => got.push(p));
  G.bus.emit('x', 1);
  G.bus.off('x', fn);
  G.bus.emit('x', 2);
  assert.deepEqual(got, [1]);
});

test('水里的鱼：第一件抓得住它的渔具，射程要比它的警觉半径大', () => {
  // 这样“走到刚好够得着的位置”时不会把鱼吓跑。沙滩上的螃蟹、蛤蜊是追着抓的，不在此列。
  for (const [id, f] of Object.entries(G.FISH)) {
    if (f.zones.includes('beach')) continue;
    const tool = G.TOOLS.find((t) => (t.hand ? f.hand > 0 : f.tier <= t.tier));
    assert.ok(tool, `${id} 没有渔具能抓`);
    assert.ok(tool.range > f.alert, `${f.name}：${tool.name}射程 ${tool.range} 格，警觉 ${f.alert} 格`);
  }
});
