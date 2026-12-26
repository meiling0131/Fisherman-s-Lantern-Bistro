'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G } = require('./helpers');

const ZONES = ['river_shallow', 'river_deep', 'sea_shallow', 'sea_deep', 'sea_far', 'beach', 'pool', 'pool_deep'];

test('村里的菜谱 92 道（16 道天生会做，12 道要试出来，8 道时令菜，6 道节日菜，22 道节气菜，28 道地里来的，其中 8 道要试出来），7 道海上学来的，各镇的另算；档位在 1–5，材料都是已知物品', () => {
  assert.equal(G.RECIPE_ORDER.filter((id) => !G.RECIPES[id].town).length, 92);
  const kind = (k) => G.RECIPE_ORDER.filter((id) => G.RECIPES[id][k] && !G.RECIPES[id].town).length;
  assert.deepEqual([kind('hidden'), kind('season'), kind('fest'), kind('farm')], [12 + 8, 8, 6, 28]);
  const from = (id) => G.RECIPE_ORDER.filter((r) => G.RECIPES[r].town === id).length;
  assert.equal(from('sea'), 7);
  for (const id of G.Town.IDS) assert.ok(from(id) >= 2, `${id} 的菜`);
  assert.equal(kind('term'), 24, '一个节气一道，有两道本来就是时令菜');
  for (const id of G.RECIPE_ORDER) {
    const r = G.RECIPES[id];
    assert.ok(r, `缺少菜谱 ${id}`);
    assert.ok(['heat', 'toss', 'stew'].includes(r.style), `${id} 的手法`);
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

test('每道菜用的食材组合都不一样，试菜时才对得上号', () => {
  const seen = new Map();
  for (const id of G.RECIPE_ORDER) {
    const key = Object.keys(G.RECIPES[id].needs).sort().join('+');
    assert.ok(!seen.has(key), `${id} 和 ${seen.get(key)} 用料相同：${key}`);
    seen.set(key, id);
  }
  for (const id of G.RECIPE_ORDER.filter((x) => G.RECIPES[x].hidden)) {
    const n = Object.keys(G.RECIPES[id].needs).length;
    assert.ok(n >= 2 && n <= 3, `${id} 要能在试菜页里搭出来`);
  }
});

test('徒手和竹叉抓得到的河鲜，1 级灶台都用得上，鱼篓不会被没用的鱼塞满', () => {
  const usable = new Set();
  for (const id of G.RECIPE_ORDER) { const r = G.RECIPES[id]; if (r.tier === 1) for (const it of Object.keys(r.needs)) usable.add(it); }
  for (const sp of Object.keys(G.FISH)) if (G.FISH[sp].tier <= 1 && !G.FISH[sp].town) assert.ok(usable.has(sp), sp);
});

test('一档菜三种手法都有：第 1 天就能玩到三种掌勺', () => {
  const styles = new Set(G.RECIPE_ORDER.filter((id) => G.RECIPES[id].tier === 1 && !G.RECIPES[id].hidden).map((id) => G.RECIPES[id].style));
  assert.equal(styles.size, 3);
});

test('大杂烩能卖，但不在菜谱里', () => {
  assert.equal(G.RECIPES.hodgepodge.odd, true);
  assert.ok(!G.RECIPE_ORDER.includes('hodgepodge'));
  assert.ok(G.DISH_ORDER.includes('hodgepodge'));
  assert.equal(G.DISH_ORDER.length, G.RECIPE_ORDER.length + 1);
});

test('村里 13 种鱼，外海 6 种，只跟着稀罕的汛来的 4 种，各镇自有各镇的；水域名合法，且都是计入生鲜上限的物品', () => {
  const ids = Object.keys(G.FISH), from = (town) => ids.filter((id) => G.FISH[id].town === town).length;
  assert.deepEqual([from(undefined), from('sea'), from('run')], [13, 6, 4]);
  for (const id of G.Town.IDS) assert.ok(from(id) >= 1, `${id} 的鱼`);
  for (const id of ids) {
    const f = G.FISH[id];
    assert.equal(f.zones.length >= 1, !['sea', 'run'].includes(f.town), `${id}：外海的、跟着汛来的成群地游，不分水域`);
    for (const z of f.zones) assert.ok(ZONES.includes(z), `${id} 的水域 ${z}`);
    assert.equal(G.ITEMS[id].kind, 'fish', `${id} 应是鱼类物品`);
    assert.ok(f.tier >= 0 && f.tier <= 3);
    assert.ok(f.to > f.from);
    assert.ok(f.cm > 0, `${id} 的常见个头`);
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
  assert.deepEqual(G.BUILDINGS.restaurant.tables.slice(1), [3, 4, 5, 6, 8, 10]);
  assert.equal(G.BUILDINGS.workshop.levels[1].coins, 80);          // 其余的造价、接待人数都在 costs.test.js
  assert.deepEqual(G.BUILDINGS.storage.cap, [30, 50, 90, 160, 250, 400, 560, 760]);
  assert.deepEqual(G.BUILDINGS.garden.yield, [0, 4, 8, 14, 24, 38, 56]);
  assert.equal(G.BUILDINGS.pier.reqRestaurant, 2);
});

test('六间民居共用同一份定义', () => {
  assert.deepEqual(G.BUILDING_IDS.slice().sort(), Object.keys(G.newState().buildings).sort(), '每座建筑都有存档的位子');
  for (const id of G.HOUSE_IDS) {
    assert.equal(G.buildingDef(id), G.BUILDINGS.house);
  }
  assert.equal(G.buildingDef('stove'), G.BUILDINGS.stove);
});

test('灶台各级的灶眼、速度与菜谱档', () => {
  assert.deepEqual(G.STOVE.slice(1).map((s) => s.slots), [1, 2, 2, 3, 4]);
  assert.deepEqual(G.STOVE.slice(1).map((s) => s.speed), [1, 1, 1.25, 1.5, 2]);
  assert.deepEqual(G.STOVE.slice(1).map((s) => s.tier), [1, 2, 3, 4, 5]);
  assert.deepEqual(G.WOK_BATCH.slice(1), [4, 5, 6, 8, 10], '一锅的份数跟着灶台走');
});

test('任务共 26 个，奖励为正，都能对开局状态算出进度', () => {
  assert.equal(G.QUESTS.length, 26);
  const s = G.newState();
  for (const q of G.QUESTS) {
    assert.ok(q.reward > 0, q.id);
    assert.ok(q.goal >= 1, q.id);
    assert.equal(typeof q.cur(s), 'number', q.id);
  }
});

test('每座建筑：级数、花费、各级的数值都对得上', () => {
  for (const id of G.BUILDING_IDS) {
    const def = G.buildingDef(id);
    assert.equal(def.levels.length, def.max + 1, id);
    for (let lv = (def.start || 0) + 1; lv <= def.max; lv++) {
      assert.ok(def.levels[lv].coins > 0 && def.levels[lv].hours > 0, `${id} ${lv}`);
      if (lv > 1 && def.levels[lv - 1]) assert.ok(def.levels[lv].coins > def.levels[lv - 1].coins, `${id} ${lv} 比上一级贵`);
      assert.ok(G.buildingEffect(id, lv).length > 0, `${id} ${lv} 说得出带来什么`);
    }
    for (const key of ['rate', 'cap', 'gets', 'gives', 'parts', 'yield', 'tables', 'req']) if (def[key]) assert.equal(def[key].length, def.max + 1, `${id}.${key}`);
    if (def.rate) for (const it of [].concat(...def.gets)) assert.ok(G.ITEMS[it] || it === 'wood' || it === 'stone', it);
  }
});

test('岗位日薪', () => {
  assert.equal(G.JOBS.fisher.wage, 90);
  assert.equal(G.JOBS.chef.wage, 120);
  assert.equal(G.JOBS.waiter.wage, 90);
  assert.equal(G.JOBS.laborer.wage, 75);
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

test('大锅鱼汤：开局就会，1 条小鲫鱼加 1 只溪虾出 3 份；一份料卖的钱和分开做差不多', () => {
  const r = G.RECIPES.big_soup;
  assert.equal(r.tier, 1);
  assert.ok(!r.hidden);
  assert.deepEqual(r.needs, { crucian: 1, shrimp: 1 });
  assert.equal(r.serves, 3);
  const apart = G.RECIPES.grilled_fish.price + G.RECIPES.salt_shrimp.price / 2;
  const pot = r.price * r.serves;
  assert.ok(pot >= apart && pot <= apart * 1.2, `一锅 ${pot}，分开 ${apart}`);
  // 别的大锅菜：三道节气里的甜汤和粥，地里来的南瓜粥，也是一锅三碗、卖得便宜；「大丰收」要四样菜凑齐，一锅四份
  const pots = G.RECIPE_ORDER.filter((id) => G.serves(id) > 1);
  assert.equal(pots.length, 6);
  for (const id of pots) if (id !== G.Farm.FEAST) assert.ok(G.serves(id) === 3 && G.RECIPES[id].price < 16, id);
  assert.ok(G.serves(G.Farm.FEAST) === 4 && Object.keys(G.RECIPES[G.Farm.FEAST].needs).length === 4);
});
