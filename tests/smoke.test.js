'use strict';
// 整局冒烟：让脚本机器人从开局连玩 12 天。慢（十几万步），但能抓出各模块凑在一起才出的毛病。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');
const { createBot } = require('./bot');

function playthrough(seed, days) {
  const s = fresh(seed);
  G.Sim.init(s);
  const bot = createBot();
  bot.play(days);
  return { s, bot };
}

test('机器人连玩 12 天：不出错、不卡死、钱不为负、小馆升到 3 级', () => {
  const { s, bot } = playthrough(7, 12);
  assert.equal(s.day, 13, '12 天都过完了');
  assert.equal(bot.days.length, 12);
  assert.ok(bot.days[0].earned > 100, `第 1 天收入 ${bot.days[0].earned}`);
  assert.ok(bot.lowest >= 0, `金币最低到过 ${bot.lowest}`);
  assert.ok(s.buildings.restaurant >= 3, `第 12 天小馆 ${s.buildings.restaurant} 级`);
  assert.ok(s.residents.length >= 1, '有居民搬来');
  assert.ok(s.residents.some((r) => r.job), '有人在上班');
  assert.ok(Number.isFinite(s.coins) && Number.isFinite(s.rep));
  for (const id of Object.keys(s.inv)) assert.ok(s.inv[id] >= 0 && Number.isInteger(s.inv[id]), id);
});

test('换一个随机种子也一样玩得下去', () => {
  const { s, bot } = playthrough(20261214, 6);
  assert.equal(s.day, 7);
  assert.ok(bot.lowest >= 0);
  assert.ok(bot.days[0].earned > 100, `第 1 天收入 ${bot.days[0].earned}`);
  assert.ok(s.buildings.workshop >= 1, '渔具台盖起来了');
});

test('玩到一半存档再读档，接着玩不出错', () => {
  const { bot } = playthrough(3, 3);
  const snap = JSON.stringify(G.Sim.snapshot());
  G.bus.clear();
  const s2 = G.deserialize(snap);
  G.Sim.init(s2);
  assert.equal(s2.day, 4);
  const bot2 = createBot();
  bot2.play(5);
  assert.equal(s2.day, 6);
  assert.ok(bot2.lowest >= 0);
  assert.ok(bot.days.length === 3 && bot2.days.length === 2);
});
