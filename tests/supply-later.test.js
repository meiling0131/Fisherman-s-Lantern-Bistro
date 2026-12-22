'use strict';
// 第 2–5 天断不断货：从不雇人的两种手慢打法最容易断，让机器人各玩两遍。
// 改之前，这两种打法每天各有 1–5 次让客人坐着干等 5 秒以上，两三成的时间出餐台是空的。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');
const { createBot } = require('./bot');

const DRY = 5;                    // 有人坐着没菜吃，连着这么多秒才算断货；一两秒就补上的不算
const DAYS = 5;

/** 玩到第 5 天，返回第 2–5 天平均每天断货几次、营业时空台的时间占几成。 */
function later(seed, opts) {
  const s = fresh(seed);
  G.Sim.init(s);
  const bot = createBot(opts), dt = 0.1;
  let outs = 0, open = 0, bare = 0, dry = 0;
  while (s.day <= DAYS) {
    bot.step(dt);
    if (s.day === 1 || !s.open || G.Fight.cur) continue;
    open += dt;
    if (Object.values(s.dishes).some((n) => n > 0)) { if (dry >= DRY) outs++; dry = 0; continue; }
    bare += dt;
    if (G.customers.some((c) => c.state === 'wait' && !c.order && !c.wish)) dry += dt;
  }
  return { outs: outs / (DAYS - 1), bare: bare / open };
}

const STYLES = {
  '手慢又不准': { walk: true, bag: 6, react: 0.8, jitter: 12, skill: 0.2, look: true, solo: true },
  '四秒才动一下': { walk: true, bag: 5, react: 4, jitter: 14, skill: 0.2, look: true, solo: true },
};
for (const name of Object.keys(STYLES)) {
  test(`第 2–5 天不雇人也很少断货（${name}）`, () => {
    const runs = [1, 2].map((seed) => later(seed, STYLES[name]));
    const avg = (k) => runs.reduce((a, r) => a + r[k], 0) / runs.length;
    assert.ok(avg('outs') <= 1, `每天断货 ${avg('outs').toFixed(1)} 次`);
    assert.ok(avg('bare') < 0.08, `出餐台空着 ${Math.round(100 * avg('bare'))}%`);
  });
}
