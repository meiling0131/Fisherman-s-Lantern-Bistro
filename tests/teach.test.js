'use strict';
// 厨师要人教：老板娘做熟的菜他才会；没教过的留给老板娘，她不在店附近，客人就不点。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05, A = 'grilled_fish', B = 'salt_shrimp';
const O = G.Orders, R = G.Restaurant, C = G.Cooking;

/** 料管够，客人只靠手动放进来；o.chef 雇了厨师，o.know 他会的菜。 */
function start(o) {
  const q = Object.assign({ know: [] }, o), s = fresh(q.seed);
  s.gate.free = 1; s.stats.served = 1;
  Object.assign(s.buildings, { house1: 2, restaurant: 2, storage: 3 });
  for (const it of Object.keys(G.ITEMS)) s.inv[it] = 30;
  for (const id of q.know) s.taught[id] = 1;
  G.Sim.init(s);
  G.Residents.sync(s);
  if (q.chef) assert.ok(G.Residents.assign(s, s.residents[0].id, 'chef'));
  s.clock = 12;
  return s;
}
const near = () => { const d = G.map.restaurant.stoveStand; G.Actor.place(G.player, d.x, d.y); };
const away = () => G.Actor.place(G.player, 40, 22);
function run(seconds, cond) { let t = 0; while (t < seconds && !(cond && cond())) { R.update(DT, G.Sim.ctx); t += DT; } return t; }
function guest(want, opts) {
  const c = R.spawn('traveler', Object.assign({ ask: want }, opts));
  run(60, () => c.state === 'wait');
  return c;
}
const only = (s, ...ids) => { for (const id of G.RECIPE_ORDER) if (!ids.includes(id)) s.menu.off[id] = 1; };

// ---------- 怎么算教会 ----------
test('亲手一锅完美就教会；只报一回', () => {
  const s = start(), log = record('teach:done');
  assert.equal(G.Craft.taught(s, A), false);
  C.wok(s, A, 1, 2);
  assert.equal(G.Craft.taught(s, A), true);
  C.wok(s, A, 1, 2);
  assert.deepEqual(log.map((e) => e.p.id), [A]);
});
test('不完美的，做第二锅也算教会', () => {
  const s = start(), log = record('teach:done');
  C.wok(s, A, 3, 1);
  assert.equal(G.Craft.taught(s, A), false, '一锅做几份都只算一锅');
  C.wok(s, A, 1, 0);
  assert.equal(G.Craft.taught(s, A), true);
  assert.equal(log.length, 1);
  assert.equal(G.Craft.taught(s, B), false, '一道归一道');
});
test('小火慢煮的也算做过', () => {
  const s = start();
  C.enqueue(s, A, 1);
  for (let i = 0; i < 1200; i++) C.update(s, DT);
  assert.equal(G.Craft.taught(s, A), false);
  C.enqueue(s, A, 1);
  for (let i = 0; i < 1200; i++) C.update(s, DT);
  assert.equal(G.Craft.taught(s, A), true);
});
test('老存档做过的一律算教过；这一版的存档读回来不变样', () => {
  const old = JSON.parse(G.serialize(fresh()));
  delete old.taught;
  assert.equal(G.isBlank(G.deserialize(JSON.stringify(old))), true, '空白档还是空白档');
  old.stats.cooked = { [A]: 3, [B]: 0 };
  assert.deepEqual(G.deserialize(JSON.stringify(old)).taught, { [A]: 1 });
  const s = start();
  C.wok(s, A, 1, 1);
  assert.deepEqual(G.deserialize(G.serialize(s)).taught, {});
});

// ---------- 厨师 ----------
test('厨师闲着只备教过的菜；什么都没教过就歇着', () => {
  const s = start({ chef: true });
  away();
  assert.equal(G.Residents.chefCook(s), null);
  s.taught[A] = 1;
  assert.equal(G.Residents.chefCook(s), A);
  assert.equal(s.stove.slots.concat(s.stove.queue).filter(Boolean).every((x) => (x.id || x) === A), true);
});
test('厨师照单做菜：跳过不会的，做后面会的；不会的归老板娘，不用等客人急了再说', () => {
  const s = start({ chef: true, know: [B] });
  near();
  const a = guest(A), b = guest(B);
  assert.equal(a.want, A); assert.equal(b.want, B);
  a.patience = b.patience - 1;
  assert.deepEqual([O.next(s).id, G.Sim.next().id], [A, A]);
  assert.equal(G.Residents.chefCook(s), B);
  C.wok(s, A, 1, 2);
  run(1);
  assert.equal(a.order, A);
  assert.equal(G.Sim.next().kind, 'serve', '剩下那单厨师会，只催端菜');
});
test('单子上标得出：雇了厨师、他又不会的', () => {
  const s = start({ chef: true, know: [B] });
  near();
  guest(A); guest(B);
  const own = () => O.tickets(s).filter((t) => t.own).map((t) => t.id);
  assert.deepEqual(own(), [A]);
  s.residents[0].job = null;
  assert.deepEqual(own(), [], '没请厨师，本来就都是自己做');
});

// ---------- 客人 ----------
test('老板娘在店附近，什么都点得到；走开了，客人只点厨师会的', () => {
  const s = start({ chef: true, know: [B] });
  only(s, A, B);
  near();
  assert.deepEqual(O.list(s).sort(), [A, B].sort());
  const many = O.meals(s);
  away();
  assert.deepEqual(O.list(s), [B]);
  assert.ok(O.meals(s) < many, '也只按他会的算还能招待几位');
  s.taught = {};
  assert.deepEqual([O.list(s).length, O.room(s)], [0, 0], '一样都不会：不放客人进来');
  s.dishes[A] = 2;
  assert.deepEqual([O.list(s), O.room(s)], [[A], 2], '台上有现成的照样能点');
});
test('没请厨师的时候和从前一样：人走开了单子还挂着', () => {
  const s = start();
  near();
  const c = guest(A);
  away();
  run(5);
  assert.equal(c.want, A);
  assert.equal(c.stage, 'todo');
});
test('点了厨师不会的，老板娘又走开了：客人等一等就改点他会的，不白等', () => {
  const s = start({ chef: true, know: [B] }), log = record('customer:swap');
  only(s, A, B);
  near();
  const c = guest(A);
  run(5);
  assert.equal(c.want, A, '人在店里就不改');
  away();
  run(2);
  assert.equal(c.want, A);
  near();
  run(5);
  assert.equal(c.want, A, '马上回来了，接着等');
  away();
  run(5);
  assert.equal(c.want, B);
  assert.equal(log[0].p.from, A);
  assert.equal(log[0].p.novice, true, '不是料没了，是厨师不会');
});
test('约好的那桌不改，等老板娘回来做', () => {
  const s = start({ chef: true, know: [B] });
  only(s, A, B);
  near();
  const c = guest(A, { party: true });
  away();
  run(6);
  assert.equal(c.want, A);
  assert.equal(c.stage, 'todo');
  assert.equal(G.Residents.chefCook(s) === A, false);
});
test('随口点的，有厨师会的就算在他头上', () => {
  const s = start({ chef: true });
  only(s, A, 'big_soup', B);
  near();
  const c = guest('', {});
  Object.assign(c, { want: '', hint: 'crucian', stage: '' });
  const ids = O.menu(s).filter((id) => O.match('crucian', id)).sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a));
  if (ids.length > 1) {
    assert.equal(O.plan(s).at.get(c).id, ids[0], '都不会就挑贵的');
    s.taught[ids[1]] = 1;
    assert.equal(O.plan(s).at.get(c).id, ids[1]);
  }
});
