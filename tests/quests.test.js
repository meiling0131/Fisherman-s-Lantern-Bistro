'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const Q = () => G.Quests;

/** 把状态改到正好满足第 i 个任务。 */
const SATISFY = {
  river: (s) => { s.flags.reachedRiver = true; },
  hand3: (s) => { s.stats.caught.crucian = 2; s.stats.caught.shrimp = 1; },
  cook2: (s) => { s.stats.cookedTotal = 2; },
  serve3: (s) => { s.stats.served = 3; },
  wood12: (s) => { s.wood = 12; },
  workshop: (s) => { s.buildings.workshop = 1; },
  carp2: (s) => { s.stats.caught.carp = 2; },
  stone10: (s) => { s.stone = 10; },
  rest2: (s) => { s.buildings.restaurant = 2; },
  stove2: (s) => { s.buildings.stove = 2; s.stats.cooked.braised_carp = 1; },
  house: (s) => { s.buildings.house1 = 1; },
  hire: (s) => { s.residents.push({ id: 1, name: '阿木', look: 1, house: 'house1', job: 'waiter' }); },
  storage: (s) => { s.buildings.storage = 1; },
  garden: (s) => { s.buildings.garden = 1; s.stats.harvests = 1; },
  pier: (s) => { s.buildings.pier = 1; },
  bream: (s) => { s.stats.caught.bream = 1; },
  rest3: (s) => { s.buildings.restaurant = 3; },
  star3: (s) => { s.rep = 40; },
  res6: (s) => { while (s.residents.length < 6) s.residents.push({ id: 10 + s.residents.length, name: '甲', look: 1, house: 'house1', job: null }); },
  day1500: (s) => { s.stats.earnedToday = 8000; },
  tuna: (s) => { s.stats.caught.tuna = 1; },
  rest6: (s) => { s.buildings.restaurant = 6; },
  gold: (s) => { s.plaques.shrimp = 3; },
  sign: (s) => { s.craft.salt_shrimp = 28; },
  ship10: (s) => { s.boat.loads = 10; },
  plaques7: (s) => { for (const id of Object.keys(G.THEMES)) s.plaques[id] = s.plaques[id] || 1; },
};

test('开局的任务是第一个，还没完成', () => {
  const s = fresh();
  const q = Q().current(s);
  assert.equal(q.def.id, 'river');
  assert.equal(q.index, 0);
  assert.equal(q.cur, 0);
  assert.equal(q.goal, 1);
  assert.equal(q.done, false);
});

test('条件满足前不能领奖', () => {
  const s = fresh();
  assert.equal(Q().claim(s), 0);
  assert.equal(s.coins, 30);
  assert.equal(s.quest.index, 0);
});

test('条件满足后领奖：加金币，进入下一个', () => {
  const s = fresh();
  s.flags.reachedRiver = true;
  assert.equal(Q().current(s).done, true);
  const log = record('quest:claimed');
  assert.equal(Q().claim(s), 10);
  assert.equal(s.coins, 40);
  assert.equal(s.stats.earnedToday, 0);                     // 奖励不算营业收入
  assert.equal(Q().current(s).def.id, 'hand3');
  assert.equal(log.length, 1);
  assert.equal(log[0].p.reward, 10);
});

test('进度显示不超过目标', () => {
  const s = fresh();
  s.quest.index = 1;
  s.stats.caught.crucian = 7;
  const q = Q().current(s);
  assert.equal(q.cur, 1);
  assert.equal(q.done, true);
});

test('26 个任务按顺序逐个完成，全部领完后没有任务了', () => {
  const s = fresh();
  let coins = s.coins;
  assert.equal(G.QUESTS.length, 26);
  for (let i = 0; i < G.QUESTS.length; i++) {
    const def = G.QUESTS[i];
    const q = Q().current(s);
    assert.equal(q.def, def, `第 ${i + 1} 个应该是 ${def.id}`);
    assert.ok(SATISFY[def.id], `测试里没写怎么完成 ${def.id}`);
    SATISFY[def.id](s);
    Q().update(s);
    assert.equal(Q().current(s).done, true, `${def.id} 应该完成了`);
    assert.equal(Q().claim(s), def.reward);
    coins += def.reward;
    assert.equal(s.coins, coins);
  }
  assert.equal(Q().current(s), null);
  assert.equal(Q().claim(s), 0);
});

test('旧存档里已经全部做完的，接着做新加在末尾的', () => {
  const s = fresh();
  s.quest.index = 22;
  assert.equal(Q().current(s).def.id, 'gold');
  s.plaques = { shrimp: 2, shell: 2 };
  assert.equal(Q().current(s).done, false, '银匾不算');
});

test('后面的任务不会被提前完成的条件跳过', () => {
  const s = fresh();
  s.buildings.workshop = 1;          // 第 6 个任务的条件先满足了
  assert.equal(Q().current(s).def.id, 'river');
  assert.equal(Q().current(s).done, false);
});

test('完成那一刻发一次事件，之后不重复', () => {
  const s = fresh();
  const log = record('quest:done');
  Q().update(s);
  assert.equal(log.length, 0);
  s.flags.reachedRiver = true;
  Q().update(s);
  Q().update(s);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.id, 'river');
});

test('完成后就算把东西花掉，也还能领奖', () => {
  const s = fresh();
  s.quest.index = G.QUESTS.findIndex((q) => q.id === 'wood12');
  s.wood = 12;
  Q().update(s);
  s.wood = 0;                        // 拿去盖房子了
  const q = Q().current(s);
  assert.equal(q.done, true);
  assert.equal(q.cur, q.goal);
  assert.equal(Q().claim(s), 30);
});

test('领奖后，下一个任务如果早就满足，马上显示完成', () => {
  const s = fresh();
  s.flags.reachedRiver = true;
  s.stats.caught.crucian = 3;
  Q().claim(s);
  assert.equal(Q().current(s).def.id, 'hand3');
  assert.equal(Q().current(s).done, true);
});

test('每个任务都有一句怎么做的提示', () => {
  for (const q of G.QUESTS) {
    assert.equal(typeof q.hint, 'string', q.id);
    assert.ok(q.hint.length >= 6, q.id);
  }
});
