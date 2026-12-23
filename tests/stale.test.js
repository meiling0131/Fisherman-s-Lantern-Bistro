'use strict';
// 吃腻了：同一道菜一天卖过 10 份，往后一份比一份便宜，睡一觉就好。逼着换花样，光靠一道菜刷不了钱。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05, A = 'grilled_fish', B = 'lobster_feast';
const R = G.Restaurant;
function start(seed) {
  const s = fresh(seed);
  s.stats.served = 1;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}
/** 端一份 id 给一位新客人，返回这一单的菜价。 */
function sell(s, id) {
  s.dishes[id] = 1;
  const c = R.spawn('traveler', { ask: id, easy: true });
  for (let t = 0; t < 60 && !c.order; t += DT) R.update(DT, G.Sim.ctx);
  assert.equal(c.order, id);
  c.fine = c.fresh = c.special = false; c.mood = '';
  R.deliver(G.player, c);
  const price = c.paid.price;
  for (let t = 0; t < 60 && G.customers.includes(c); t += DT) R.update(DT, G.Sim.ctx);
  return price;
}

test('前 10 份照价卖；第 11 份起每份便宜 3%，最多便宜 45%；第二天重新算', () => {
  const s = start(), full = G.menuPrice(s, B);
  const at = (n) => { s.daily.sold[B] = n; return G.menuPrice(s, B); };
  for (const n of [0, 5, 9]) assert.equal(at(n), full, `卖了 ${n} 份`);
  assert.equal(at(10), Math.round(full * 0.97));
  assert.equal(at(11), Math.round(full * 0.94));
  assert.equal(at(24), Math.round(full * 0.55));
  assert.equal(at(300), Math.round(full * 0.55));
  assert.equal(G.stale(s, B), 0.45);
  assert.equal(G.stale(s, A), 0, '一道归一道');
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(G.menuPrice(s, B), full);
});
test('价钱一直是整数，再便宜也不会白送', () => {
  const s = start();
  for (const id of G.DISH_ORDER) for (let n = 0; n < 40; n++) {
    s.daily.sold[id] = n;
    const p = G.menuPrice(s, id);
    assert.ok(Number.isInteger(p) && p >= 1, `${id} 卖了 ${n} 份：${p}`);
  }
});
test('账单和菜单一个价：端上桌就记一份，下一份才便宜', () => {
  const s = start();
  s.daily.sold[A] = 9;
  const full = G.menuPrice(s, A), paid = [];
  for (let i = 0; i < 4; i++) { const want = G.menuPrice(s, A); paid.push(sell(s, A)); assert.equal(paid[i], want, '菜单上写多少就收多少'); }
  assert.equal(paid[0], full, '第 10 份还是原价');
  assert.ok(paid[1] <= full && paid[3] < full);
  assert.equal(s.daily.sold[A], 13);
});
test('卖到吃腻那一下说一声，一道菜一天只说一回', () => {
  const s = start(), log = record('dish:stale');
  for (let i = 0; i < 9; i++) G.sold(s, A, 1);
  assert.equal(log.length, 0);
  G.sold(s, A, 3);
  G.sold(s, A, 1);
  assert.deepEqual(log.map((e) => e.p.id), [A]);
  G.sold(s, B, 12);
  assert.deepEqual(log.map((e) => e.p.id), [A, B]);
});
test('例汤不算：客人自己盛的那碗，不记份数', () => {
  const s = start();
  s.dishes[G.Pot.DISH] = 3;
  s.inv.crab = 1;
  const c = R.spawn('traveler', { ask: 'steamed_crab' });
  for (let t = 0; t < 120 && !c.souped; t += DT) R.update(DT, G.Sim.ctx);
  assert.equal(c.souped, true);
  assert.equal(s.daily.sales[G.Pot.DISH], 1);
  assert.equal(s.daily.sold[G.Pot.DISH] || 0, 0);
});
test('大集摊位卖出去的菜也算，行价跟着菜单走', () => {
  const s = start();
  s.dishes[B] = 40;
  s.daily.sold[B] = 8;
  const full = G.Bazaar.unit(s, B);
  G.Bazaar.accept(s, { type: 'frank', who: 0, item: B, n: 4, worth: full * 4, offer: 100, raises: 0, limit: 3, state: 'talk' });
  assert.equal(s.daily.sold[B], 12);
  assert.ok(Math.abs(G.Bazaar.unit(s, B) - G.menuPrice(s, B) * 0.9) < 1e-9);
  assert.ok(G.Bazaar.unit(s, B) < full);
  G.Bazaar.accept(s, { type: 'frank', who: 0, item: 'wood', n: 1, worth: 1, offer: 1, raises: 0, limit: 3, state: 'talk' });
  assert.equal(s.daily.sold.wood, undefined, '不是菜的不记');
});
test('鱼宴的主题菜不会吃腻：客人就是冲它来的', () => {
  const s = start();
  s.day = 5; s.feast = { day: 5, theme: 'shrimp' }; G.Feast.plan(s);
  assert.equal(G.Feast.hot(s, 'salt_shrimp'), true);
  s.daily.sold.salt_shrimp = 30;
  s.daily.sold[A] = 30;
  assert.equal(G.stale(s, 'salt_shrimp'), 0);
  assert.ok(G.stale(s, A) > 0);
});
test('吃腻了的，点的人也少些', () => {
  const s = start(3);
  s.stats.served = 50;
  s.inv = { crucian: 40, crab: 40 };
  for (const id of G.RECIPE_ORDER) if (![A, 'steamed_crab'].includes(id)) s.menu.off[id] = 1;
  const count = () => { let n = 0; for (let i = 0; i < 2000; i++) if (G.Orders.choose(s, {}).want === A) n++; return n; };
  const before = count();
  s.daily.sold[A] = 30;
  assert.ok(count() < before * 0.8, `${before} 回里点它，吃腻了还有 ${count()} 回`);
});
test('不算吃腻的价也问得到：明天的鱼宴、别处的客人，跟今天卖了几份没关系', () => {
  const s = start();
  for (const id of G.DISH_ORDER) {
    delete s.daily.sold[id];
    const full = G.menuPrice(s, id);
    assert.equal(G.menuPrice(s, id, true), full);
    s.daily.sold[id] = 30;
    assert.equal(G.menuPrice(s, id, true), full, id);
    assert.ok(G.menuPrice(s, id) < full, id);
  }
});
