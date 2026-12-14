'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

test('开局状态', () => {
  const s = fresh();
  assert.equal(s.day, 1);
  assert.equal(s.clock, 6);
  assert.equal(s.coins, 30);
  assert.equal(s.wood, 0);
  assert.equal(s.stone, 0);
  assert.equal(s.buildings.restaurant, 1);
  assert.equal(s.buildings.stove, 1);
  assert.equal(s.buildings.workshop, 0);
  assert.equal(s.rep, 30);
  assert.equal(s.open, false);
  assert.equal(s.residents.length, 0);
});

test('生鲜上限随仓库等级变化', () => {
  const s = fresh();
  const caps = [];
  for (let lv = 0; lv <= 3; lv++) { s.buildings.storage = lv; caps.push(G.fishCap(s)); }
  assert.deepEqual(caps, [20, 40, 80, 150]);
});

test('桌数、菜价加成、名气随小馆等级变化', () => {
  const s = fresh();
  assert.equal(G.tableCount(s), 2);
  assert.equal(G.priceBonus(s), 0);
  assert.equal(G.fame(s), 1);
  s.buildings.restaurant = 6;
  assert.equal(G.tableCount(s), 10);
  assert.equal(G.priceBonus(s), 0.3);
  assert.equal(G.fame(s), 4);
});

test('当前渔具由渔具台等级决定', () => {
  const s = fresh();
  assert.equal(G.tool(s).name, '徒手');
  s.buildings.workshop = 2;
  assert.equal(G.tool(s).name, '铁叉');
});

test('鱼受生鲜上限约束，配菜不受', () => {
  const s = fresh();
  assert.equal(G.addItem(s, 'crucian', 15), 15);
  assert.equal(G.addItem(s, 'shrimp', 10), 5, '只剩 5 个空位');
  assert.equal(G.fishCount(s), 20);
  assert.equal(G.addItem(s, 'carp', 1), 0, '满了');
  assert.equal(G.addItem(s, 'veg', 50), 50, '配菜不占生鲜');
  assert.equal(G.fishCount(s), 20);
  assert.equal(s.inv.veg, 50);
});

test('材料够才扣，不够不动', () => {
  const s = fresh();
  G.addItem(s, 'shrimp', 3);
  assert.equal(G.hasItems(s, { shrimp: 2 }, 1), true);
  assert.equal(G.hasItems(s, { shrimp: 2 }, 2), false);
  assert.equal(G.takeItems(s, { shrimp: 2 }, 2), false);
  assert.equal(s.inv.shrimp, 3);
  assert.equal(G.takeItems(s, { shrimp: 2 }, 1), true);
  assert.equal(s.inv.shrimp, 1);
});

test('营业收入记入当日与累计，其他收入不记', () => {
  const s = fresh();
  G.addCoins(s, 40, true);
  G.addCoins(s, 10, false);
  assert.equal(s.coins, 80);
  assert.equal(s.stats.earnedToday, 40);
  assert.equal(s.stats.totalEarned, 40);
});

test('花费：资源够才扣', () => {
  const s = fresh();
  s.coins = 100; s.wood = 10; s.stone = 5;
  assert.equal(G.canAfford(s, { coins: 80, wood: 12, stone: 0 }), false);
  assert.equal(G.spend(s, { coins: 80, wood: 12, stone: 0 }), false);
  assert.equal(s.coins, 100);
  assert.equal(G.spend(s, { coins: 80, wood: 10, stone: 5 }), true);
  assert.deepEqual([s.coins, s.wood, s.stone], [20, 0, 0]);
});

test('口碑夹在 0–100，星级按 20 一档', () => {
  const s = fresh();
  const stars = [];
  for (const rep of [0, 19, 20, 59, 80, 100]) { s.rep = rep; stars.push(G.stars(s)); }
  assert.deepEqual(stars, [1, 1, 2, 3, 5, 5]);
  s.rep = 99; G.addRep(s, 5); assert.equal(s.rep, 100);
  s.rep = 1; G.addRep(s, -3); assert.equal(s.rep, 0);
});

test('存档往返后状态相同', () => {
  const s = fresh();
  s.day = 4; s.coins = 777; s.buildings.workshop = 2;
  G.addItem(s, 'carp', 3);
  s.dishes.grilled_fish = 2;
  s.residents.push({ id: 1, name: '阿木', look: { hair: 2 }, house: 'house1', job: 'waiter' });
  s.construction = { id: 'storage', toLevel: 1, hoursLeft: 0.5, hoursTotal: 1 };
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back, s);
});

test('坏存档返回 null', () => {
  assert.equal(G.deserialize('不是 JSON'), null);
  assert.equal(G.deserialize('null'), null);
  assert.equal(G.deserialize('{"v":"x"}'), null);
  assert.equal(G.deserialize(''), null);
});

test('缺字段的旧存档补齐默认值，已有数据保留', () => {
  const old = JSON.stringify({ v: 1, day: 3, coins: 500, buildings: { restaurant: 2 }, stats: { served: 20 } });
  const s = G.deserialize(old);
  assert.equal(s.day, 3);
  assert.equal(s.coins, 500);
  assert.equal(s.buildings.restaurant, 2);
  assert.equal(s.buildings.stove, 1, '缺失的建筑取开局默认值');
  assert.equal(s.stats.served, 20);
  assert.equal(s.stats.earnedToday, 0);
  assert.deepEqual(s.stove, { queue: [], slots: [] });
  assert.equal(s.settings.sound, true);
});

// ---------- 还没真正玩过的存档 ----------

test('刚开的一局是空白档', () => {
  assert.equal(G.isBlank(fresh()), true);
});

test('只是时间在走、四处走了走、关了声音，还算空白档', () => {
  const s = fresh();
  s.clock = 15.5; s.savedAt = 123456;
  s.flags.reachedRiver = true; s.quest.done = true;     // 走到了河边，奖励还没领
  s.settings.sound = false;
  s.nodes.trees['12,8'] = 2;                             // 一棵树砍了两下，还没砍倒
  s.stove.slots = [null];                                // 空着的灶眼
  s.inv.crucian = 0;                                     // 数量是 0 的条目
  assert.equal(G.isBlank(s), true);
});

test('有了任何进度就不是空白档', () => {
  const cases = {
    '抓到鱼': (s) => { G.addItem(s, 'crucian', 1); },
    '金币多了': (s) => { s.coins = 40; },
    '金币花掉了': (s) => { s.coins = 10; },
    '有木头': (s) => { s.wood = 3; },
    '有石头': (s) => { s.stone = 1; },
    '过了一天': (s) => { s.day = 2; },
    '领过任务奖励': (s) => { s.quest.index = 1; },
    '出餐台上有菜': (s) => { s.dishes.grilled_fish = 1; },
    '灶上有菜': (s) => { s.stove.slots = [{ id: 'grilled_fish', t: 0, dur: 10 }]; },
    '有菜在排队': (s) => { s.stove.queue = ['grilled_fish']; },
    '升过级': (s) => { s.buildings.stove = 2; },
    '正在施工': (s) => { s.construction = { id: 'workshop', toLevel: 1, hoursLeft: 3, hoursTotal: 4 }; },
    '来了居民': (s) => { s.residents.push({ id: 1, name: '阿木', look: { hair: 2 }, house: 'house1', job: null }); },
    '招待过客人': (s) => { s.stats.served = 1; },
    '抓鱼有记录': (s) => { s.stats.caught.crucian = 2; },
    '口碑变了': (s) => { s.rep = 28; },
    '多了不认识的东西': (s) => { s.pets = ['cat']; },
  };
  for (const name of Object.keys(cases)) {
    const s = fresh();
    cases[name](s);
    assert.equal(G.isBlank(s), false, name);
  }
});

test('空白档存下来再读回来还是空白档', () => {
  assert.equal(G.isBlank(G.deserialize(G.serialize(fresh()))), true);
});

test('不是存档的东西不算空白档', () => {
  assert.equal(G.isBlank(null), false);
  assert.equal(G.isBlank({}), false);
  assert.equal(G.isBlank('x'), false);
});
