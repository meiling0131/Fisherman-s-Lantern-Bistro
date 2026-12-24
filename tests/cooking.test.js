'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

/** 推进灶台 n 步，每步 0.1 秒。 */
function steps(s, n) { for (let i = 0; i < n; i++) G.Cooking.update(s, 0.1); }
const stock = (s, id) => s.dishes[id] || 0;

test('入队立即扣材料', () => {
  const s = fresh();
  s.inv.crucian = 3;
  assert.equal(G.Cooking.enqueue(s, 'grilled_fish', 2), 2);
  assert.equal(s.inv.crucian, 1);
  assert.equal(G.Cooking.pending(s), 2);
});

test('学会了没有：平常的菜、时令菜不用学；试出来的、节日的、邻镇的、地里来的要学过才算', () => {
  const s = fresh(), ids = G.RECIPE_ORDER, need = ids.filter((id) => ['hidden', 'fest', 'town', 'farm'].some((k) => G.RECIPES[id][k]));
  assert.ok(need.length > 5);
  for (const id of ids) assert.equal(G.Cooking.learnt(s, id), !need.includes(id), id);
  s.known[need[0]] = 1;
  assert.ok(G.Cooking.learnt(s, need[0]));
});

test('材料只够 3 份时，请求 5 份只入 3 份', () => {
  const s = fresh();
  s.inv.shrimp = 7;                       // 盐焗溪虾每份要 2 只
  assert.equal(G.Cooking.maxCookable(s, 'salt_shrimp'), 3);
  assert.equal(G.Cooking.enqueue(s, 'salt_shrimp', 5), 3);
  assert.equal(s.inv.shrimp, 1);
});

test('灶台等级不够的菜不能做', () => {
  const s = fresh();
  s.inv.carp = 2; s.inv.spice = 2;
  assert.equal(G.Cooking.unlocked(s, 'braised_carp'), false);
  assert.equal(G.Cooking.maxCookable(s, 'braised_carp'), 0);
  assert.equal(G.Cooking.enqueue(s, 'braised_carp', 1), 0);
  assert.equal(s.inv.carp, 2);
  s.buildings.stove = 2;
  assert.equal(G.Cooking.unlocked(s, 'braised_carp'), true);
  assert.equal(G.Cooking.maxCookable(s, 'braised_carp'), 2);
});

test('排队加在做的最多 8 份', () => {
  const s = fresh();
  s.inv.crucian = 20;
  assert.equal(G.Cooking.enqueue(s, 'grilled_fish', 12), 8);
  assert.equal(s.inv.crucian, 12);
  assert.equal(G.Cooking.maxCookable(s, 'grilled_fish'), 0);
  assert.equal(G.Cooking.enqueue(s, 'grilled_fish', 1), 0);
});

test('一个灶眼顺序做；做好的菜上出餐台并发出事件', () => {
  const s = fresh();
  s.inv.crucian = 2;
  G.Cooking.enqueue(s, 'grilled_fish', 2);
  const log = record('dish:cooked');
  steps(s, 59);                           // 5.9 秒：还差一点
  assert.equal(stock(s, 'grilled_fish'), 0);
  assert.equal(G.Cooking.pending(s), 2);
  steps(s, 2);                            // 6.1 秒：第一份好了
  assert.equal(stock(s, 'grilled_fish'), 1);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.id, 'grilled_fish');
  assert.equal(s.stats.cookedTotal, 1);
  assert.equal(s.stats.cooked.grilled_fish, 1);
  assert.equal(G.Cooking.pending(s), 1);
  steps(s, 61);                           // 再 6.1 秒：第二份好了
  assert.equal(stock(s, 'grilled_fish'), 2);
  assert.equal(G.Cooking.pending(s), 0);
});

test('两个灶眼并行', () => {
  const s = fresh();
  s.buildings.stove = 2;
  s.inv.crucian = 2;
  G.Cooking.enqueue(s, 'grilled_fish', 2);
  steps(s, 61);
  assert.equal(stock(s, 'grilled_fish'), 2);
});

test('速度 ×1.25 时，12 秒的菜 9.6 秒做好', () => {
  const s = fresh();
  s.buildings.stove = 3;
  s.inv.bass = 1; s.inv.veg = 1;
  assert.equal(G.Cooking.enqueue(s, 'steamed_bass', 1), 1);
  steps(s, 95);
  assert.equal(stock(s, 'steamed_bass'), 0);
  steps(s, 2);
  assert.equal(stock(s, 'steamed_bass'), 1);
});

test('灶眼进度可以读出来给界面用', () => {
  const s = fresh();
  s.inv.crucian = 2;
  G.Cooking.enqueue(s, 'grilled_fish', 2);
  steps(s, 30);
  const view = G.Cooking.view(s);
  assert.equal(view.slots.length, 1);
  assert.equal(view.slots[0].id, 'grilled_fish');
  assert.ok(Math.abs(view.slots[0].frac - 0.5) < 0.03, `进度是 ${view.slots[0].frac}`);
  assert.deepEqual(view.queue, ['grilled_fish']);
});

test('灶台升级后，空出来的新灶眼马上开工', () => {
  const s = fresh();
  s.inv.crucian = 3;
  G.Cooking.enqueue(s, 'grilled_fish', 3);
  steps(s, 10);
  s.buildings.stove = 2;
  steps(s, 1);
  const view = G.Cooking.view(s);
  assert.equal(view.slots.length, 2);
  assert.ok(view.slots[0] && view.slots[1], '两个灶眼都在做');
  assert.deepEqual(view.queue, ['grilled_fish']);
});

test('下单后空着的灶眼立刻上菜：面板开着时世界是暂停的，也能看到菜上了灶', () => {
  const s = fresh();
  s.inv.crucian = 3;
  G.Cooking.enqueue(s, 'grilled_fish', 3);          // 1 级灶台只有一个灶眼
  const view = G.Cooking.view(s);
  assert.ok(view.slots[0], '第一份已经在灶眼上');
  assert.equal(view.slots[0].id, 'grilled_fish');
  assert.equal(view.slots[0].frac, 0);
  assert.deepEqual(view.queue, ['grilled_fish', 'grilled_fish']);
  assert.equal(G.Cooking.pending(s), 3);
});

test('立刻上灶不会让菜做得更快或更慢', () => {
  const s = fresh();
  s.inv.crucian = 1;
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  steps(s, 59);
  assert.equal(stock(s, 'grilled_fish'), 0);
  steps(s, 2);
  assert.equal(stock(s, 'grilled_fish'), 1);
});

test('两个灶眼时，一次下三份：两份上灶，一份排队', () => {
  const s = fresh();
  s.buildings.stove = 2;
  s.inv.crucian = 3;
  G.Cooking.enqueue(s, 'grilled_fish', 3);
  const view = G.Cooking.view(s);
  assert.ok(view.slots[0] && view.slots[1], '两个灶眼都上了菜');
  assert.deepEqual(view.queue, ['grilled_fish']);
});

// ---------- 大锅菜：一份料出好几份 ----------

test('掌勺大锅鱼汤：一份料出 3 份，成色和鲜鱼每份都算', () => {
  const s = fresh();
  G.addItem(s, 'crucian', 4); G.addItem(s, 'shrimp', 4);
  const log = record('wok:done');
  const r = G.Cooking.wok(s, 'big_soup', 2, 2);
  assert.deepEqual([r.n, r.extra, r.grade], [6, 0, 2]);
  assert.equal(s.inv.crucian, 2);
  assert.equal(s.inv.shrimp, 2);
  assert.equal(stock(s, 'big_soup'), 6);
  assert.equal(s.fine.big_soup, 6);
  assert.equal(s.daily.premium.big_soup, 6);
  assert.equal(s.stats.cookedTotal, 6);
  assert.equal(s.stats.cooked.big_soup, 6);
  assert.equal(log[0].p.n, 6);
});

test('慢煮大锅鱼汤：占一个位置，煮好一次出 3 份', () => {
  const s = fresh();
  G.addItem(s, 'crucian', 1); G.addItem(s, 'shrimp', 1);
  const log = record('dish:cooked');
  assert.equal(G.Cooking.enqueue(s, 'big_soup', 5), 1);
  assert.equal(G.Cooking.pending(s), 1);
  steps(s, G.RECIPES.big_soup.time * 10 + 1);
  assert.equal(stock(s, 'big_soup'), 3);
  assert.equal(s.daily.premium.big_soup, 3);
  assert.equal(s.stats.cookedTotal, 3);
  assert.equal(s.stats.cooked.big_soup, 3);
  assert.deepEqual(log.map((e) => e.p), [{ id: 'big_soup', n: 3 }]);
});

test('菜分五类，一道只归一类：别处学来的、自己种的、时令的，剩下的看主料是河里的还是海里的', () => {
  const { KINDS, kind } = G.Cooking, of = (k) => G.RECIPE_ORDER.filter((id) => kind(id) === k);
  assert.deepEqual(['grilled_fish', 'clam_soup', 'harbor_pot', 'seven_pot', 'roast_corn', 'dumplings', 'osmanthus_crab', 'butter_char'].map((id) => KINDS[kind(id)]), ['河里', '海里', '海里', '海里', '地里', '时令', '时令', '外镇']);
  for (const id of G.RECIPE_ORDER) assert.ok(KINDS[kind(id)], G.RECIPES[id].name);
  for (const k of Object.keys(KINDS)) assert.ok(of(k).length >= 8, `${KINDS[k]} 只有 ${of(k).length} 道`);
});
