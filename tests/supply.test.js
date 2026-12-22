'use strict';
// 第 1 天的菜够不够卖：让机器人各玩几遍，看营业时有多少工夫是干等着的。
// 改之前，两种打法干等的时间都在五成以上，其中一半是因为没菜。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');
const { createBot } = require('./bot');

/** 玩完第 1 天。返回营业时有客人要招呼、没人招呼又没菜的时间各占几成，还有接待了几位。 */
function dayOne(seed, opts) {
  const s = fresh(seed);
  G.Sim.init(s);
  const bot = createBot(opts), dt = 0.05;
  let open = 0, busy = 0, bare = 0;
  while (s.day === 1) {
    bot.step(dt);
    if (!s.open || G.Fight.cur) continue;
    open += dt;
    if (G.player.serve || G.Restaurant.waiting().length || G.customers.some((c) => c.wish && !c.order)) busy += dt;
    else if (!Object.values(s.dishes).some((n) => n > 0)) bare += dt;
  }
  return { busy: busy / open, bare: bare / open, served: bot.days[0].served };
}

const STYLES = {
  '随手就能下锅的': {},
  '走去灶台、攒一篓再回来的': { walk: true, bag: 6 },
  '手慢又不准的': { walk: true, bag: 6, react: 0.9, jitter: 12, skill: 0.15 },
};
for (const name of Object.keys(STYLES)) {
  test(`第 1 天营业时一多半时间有客人要招呼，很少断货（${name}）`, () => {
    const days = [1, 2, 3, 4].map((seed) => dayOne(seed, STYLES[name]));
    const avg = (k) => days.reduce((a, d) => a + d[k], 0) / days.length;
    assert.ok(avg('busy') > 0.55, `有客人要招呼 ${Math.round(100 * avg('busy'))}%`);
    assert.ok(avg('bare') < 0.12, `没人招呼又没菜 ${Math.round(100 * avg('bare'))}%`);
    assert.ok(avg('served') > 65, `接待 ${Math.round(avg('served'))} 位`);
  });
}
