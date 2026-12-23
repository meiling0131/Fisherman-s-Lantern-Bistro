'use strict';
// 三十天从头玩到尾：机器人每天开店，也做当天的新鲜事。看天天有没有新东西、账对不对、有没有一样东西怎么也做不成。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');
const { createBot } = require('./bot');

const DAYS = 30;
/** 玩满三十天，返回每天头一回碰到的东西，和每天的账。 */
function play(seed, opts) {
  G.setSeed(seed);
  G.bus.clear();
  const s = G.newState();
  G.Sim.init(s);
  G.Home.wake();
  const bot = createBot(Object.assign({ days: true }, opts));
  const seen = new Set(), news = {}, events = {};
  const add = (kind, id) => { const k = kind + ':' + id; if (!seen.has(k)) { seen.add(k); (news[s.day] = news[s.day] || []).push(k); } };
  G.bus.on('day:done', (e) => { events[s.day] = 'done'; add('新鲜事', e.id); });
  G.bus.on('day:late', (e) => { events[s.day] = 'late'; add('新鲜事', e.id); });
  G.bus.on('build:done', (e) => add('盖好', e.id + e.level));
  G.bus.on('side:step', (e) => add('支线', e.id));
  G.bus.on('term:new', (e) => add('节气菜', e.id));
  G.bus.on('card:chosen', (e) => add('签', e.id));
  G.bus.on('fest:done', (e) => add('过节', e.id));
  G.bus.on('perk:chosen', (e) => add('锦囊', e.id));
  let low = Infinity, guard = 0;
  while (s.day <= DAYS && guard++ < 4e6) { bot.step(0.1); low = Math.min(low, s.coins); }
  return { s, bot, news, events, low };
}

const run = play(1);

test('三十天走得完，金币从不为负，都是整数', () => {
  assert.equal(run.s.day, DAYS + 1);
  assert.ok(run.low >= 0, `最少的时候 ${run.low}`);
  assert.equal(run.s.coins, Math.round(run.s.coins));
});

test('头三十天，天天都有一样没见过的（中秋那晚是阿舟回来）', () => {
  const empty = Array.from({ length: DAYS }, (_, i) => i + 1).filter((d) => d !== 1 && d !== 24 && !(run.news[d] || []).length);
  assert.deepEqual(empty, [], '这几天什么新东西都没有');
});

test('每天的新鲜事都演得到收场：大多做成，没有卡住的', () => {
  const days = Array.from({ length: DAYS }, (_, i) => i + 1).filter((d) => d > 1 && d !== 24);
  assert.deepEqual(days.filter((d) => !run.events[d]), [], '这几天的新鲜事没收场');
  const done = days.filter((d) => run.events[d] === 'done').length;
  assert.ok(done >= 22, `只做成了 ${done} 件`);
});
