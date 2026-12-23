'use strict';
// 前几天忙不忙得过来：让机器人用几种打法各玩几遍，看营业时有多少工夫是没料干等着的、有几位客人没招待好。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');
const { createBot } = require('./bot');

/** 玩完前 n 天。每天返回：营业时有客人在等的时间、没料又没客人的时间各占几成，接待几位，等走几位。 */
function play(seed, n, opts) {
  const s = fresh(seed);
  G.Sim.init(s);
  const bot = createBot(opts), dt = 0.05, days = [];
  let open = 0, busy = 0, bare = 0, day = 1;
  while (s.day <= n) {
    bot.step(dt);
    if (s.day !== day) {
      const d = bot.days[day - 1];
      days.push({ busy: busy / open, bare: bare / open, served: d.served, lost: d.lost });
      open = busy = bare = 0;
      day = s.day;
    }
    if (!s.open || G.Fight.cur) continue;
    open += dt;
    if (G.customers.some((c) => c.state === 'wait')) busy += dt;
    else if (!G.customers.some((c) => c.state !== 'leave') && !G.Orders.room(s)) bare += dt;
  }
  return days;
}

const STYLES = {
  '随手就能下锅的': {},
  '走去灶台、攒一篓再回来的': { walk: true, bag: 6, solo: true },
  '手慢又不准的': { walk: true, bag: 6, react: 0.9, jitter: 12, skill: 0.15, solo: true },
};
for (const name of Object.keys(STYLES)) {
  test(`前两天营业时一多半时间有客人要招呼，很少没料，也很少有人等走（${name}）`, () => {
    const runs = [1, 2, 3, 4].map((seed) => play(seed, 2, STYLES[name]));
    for (const i of [0, 1]) {
      const avg = (k) => runs.reduce((a, r) => a + r[i][k], 0) / runs.length;
      const say = `第 ${i + 1} 天：有客人在等 ${Math.round(100 * avg('busy'))}%，没料干等 ${Math.round(100 * avg('bare'))}%，接待 ${Math.round(avg('served'))} 位，等走 ${avg('lost').toFixed(1)} 位`;
      assert.ok(avg('busy') > 0.45, say);                    // 24 个种子平均 51%；只看四个，上下能差四五个点
      assert.ok(avg('bare') < 0.12, say);
      assert.ok(avg('served') > 60, say);
      assert.ok(avg('lost') <= 2, say);
    }
  });
}
