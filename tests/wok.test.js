'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const W = () => G.Wok;
const DT = 1 / 60;
/** 跑完一局；each(g) 每帧调用一次，决定按不按。返回用时。 */
function play(g, each) {
  let t = 0;
  while (!g.done && t < 30) {
    if (each) each(g, t);
    W().update(g, DT);
    t += DT;
  }
  assert.ok(g.done, '一局总会结束');
  return t;
}

// ---------- 翻面 ----------

test('翻面：两回合都点在金色里，完美', () => {
  for (let seed = 1; seed <= 10; seed++) {
    G.setSeed(seed);
    const g = W().start('heat');
    const t = play(g, () => { if (!g.rest && Math.abs(g.u - g.center) < 0.02) W().press(g); });
    assert.deepEqual(g.marks, [2, 2]);
    assert.equal(g.grade, 2);
    assert.ok(t > 1.2 && t < 5, `用了 ${t.toFixed(1)} 秒`);
  }
});

test('翻面：都点在绿色里，不错；都点偏了，有点糊', () => {
  G.setSeed(3);
  const a = W().start('heat');
  play(a, () => { const d = Math.abs(a.u - a.center); if (!a.rest && d > 0.12 && d < 0.18) W().press(a); });
  assert.deepEqual(a.marks, [1, 1]);
  assert.equal(a.grade, 1);
  const b = W().start('heat');
  play(b, () => { if (!b.rest && Math.abs(b.u - b.center) > 0.25) W().press(b); });
  assert.deepEqual(b.marks, [0, 0]);
  assert.equal(b.grade, 0);
});

test('翻面：一直不点也会结束', () => {
  const g = W().start('heat');
  assert.ok(play(g) < 16);
  assert.equal(g.grade, 0);
});

test('翻面的空当里点了不算', () => {
  G.setSeed(1);
  const g = W().start('heat');
  assert.ok(g.rest > 0, '开头留一口气');
  W().press(g);
  assert.deepEqual(g.marks, []);
});

// ---------- 颠勺 ----------

test('颠勺：四拍都踩准，完美', () => {
  const g = W().start('toss');
  const t = play(g, () => { const i = g.marks.length; if (i < g.beats.length && Math.abs(g.t - g.beats[i]) < DT) W().press(g); });
  assert.deepEqual(g.marks, [2, 2, 2, 2]);
  assert.equal(g.grade, 2);
  assert.ok(t > 3 && t < 5);
});

test('颠勺：每拍慢 0.15 秒，不错', () => {
  const g = W().start('toss');
  play(g, () => { const i = g.marks.length; if (i < g.beats.length && g.t >= g.beats[i] + 0.15) W().press(g); });
  assert.equal(g.grade, 1);
});

test('颠勺：乱点一气只会糊', () => {
  const g = W().start('toss');
  let n = 0;
  play(g, () => { if (n++ % 6 === 0) W().press(g); });
  assert.equal(g.grade, 0);
  assert.equal(g.marks.length, 4);
});

test('颠勺：离哪一拍都远的点不算', () => {
  const g = W().start('toss');
  W().update(g, 0.2);
  W().press(g);
  assert.deepEqual(g.marks, []);
});

// ---------- 看火 ----------

/** 像个普通人：眼睛看到的是 lag 秒之前的样子。 */
function cookStew(g, lag) {
  const seen = [];
  play(g, () => {
    seen.push([g.v, g.vel, g.center]);
    const [v, vel, c] = seen[Math.max(0, seen.length - 1 - Math.round(lag / DT))];
    if (v + vel * 0.25 < c) W().press(g); else W().release(g);
  });
}

test('看火：盯着火候按按松松，完美', () => {
  for (let seed = 1; seed <= 12; seed++) {
    G.setSeed(seed);
    const g = W().start('stew');
    cookStew(g, 0.15);
    assert.equal(g.grade, 2, `种子 ${seed}：在带里 ${g.frac.toFixed(2)}`);
  }
});

test('看火：一直按着、一直不按都不行', () => {
  const a = W().start('stew');
  play(a, () => W().press(a));
  assert.equal(a.grade, 0);
  const b = W().start('stew');
  play(b);
  assert.equal(b.grade, 0);
});

// ---------- 宽限 ----------

test('第一次做菜和「稳手」都会让金色区变宽', () => {
  G.setSeed(1);
  const base = W().start('heat').gold;
  assert.ok(W().start('heat', { easy: true }).gold > base * 1.4);
  assert.ok(Math.abs(W().start('heat', { wide: 1.5 }).gold - base * 1.5) < 1e-9);
  const g = W().start('toss', { wide: 1.5 });
  play(g, () => { const i = g.marks.length; if (i < g.beats.length && g.t >= g.beats[i] + 0.11) W().press(g); });
  assert.equal(g.grade, 2, '宽了一半，慢 0.11 秒也算完美');
});

// ---------- 出锅 ----------

test('掌勺立刻出锅：扣材料，菜直接上出餐台', () => {
  const s = fresh();
  s.inv.crucian = 5;
  const log = record('wok:done', 'dish:cooked');
  const r = G.Cooking.wok(s, 'grilled_fish', 3, 0);
  const craft = { gain: 1, level: 0, up: false };
  assert.deepEqual(r, { n: 3, extra: 0, grade: 0, craft, taught: false });
  assert.equal(s.inv.crucian, 2);
  assert.equal(s.dishes.grilled_fish, 3);
  assert.equal(s.stats.cookedTotal, 3);
  assert.equal(s.stats.cooked.grilled_fish, 3);
  assert.equal(G.Cooking.pending(s), 0, '不占灶眼');
  assert.deepEqual(log.map((e) => e.evt), ['wok:done']);
  assert.deepEqual(log[0].p, { id: 'grilled_fish', n: 3, extra: 0, grade: 0, craft });
  assert.equal(s.fine.grilled_fish || 0, 0);
  assert.equal(s.glow, 0);
});

test('完美：这一锅都是完美菜，渔火跟着涨；不错只涨渔火', () => {
  const s = fresh();
  s.inv.crucian = 6;
  G.Cooking.wok(s, 'grilled_fish', 2, 2);
  assert.equal(s.fine.grilled_fish, 2);
  assert.equal(s.daily.perfect, 1);
  assert.equal(s.glow, 4);
  G.Cooking.wok(s, 'grilled_fish', 2, 1);
  assert.equal(s.fine.grilled_fish, 2);
  assert.equal(s.dishes.grilled_fish, 4);
  assert.equal(s.glow, 6);
});

test('一锅的份数受灶台等级和材料限制，不受排队影响', () => {
  const s = fresh();
  s.inv.crucian = 20;
  assert.equal(G.Cooking.batch(s), 4);
  assert.equal(G.Cooking.wokMax(s, 'grilled_fish'), 4);
  G.Cooking.enqueue(s, 'grilled_fish', 8);
  assert.equal(G.Cooking.wokMax(s, 'grilled_fish'), 4);
  assert.equal(G.Cooking.wok(s, 'grilled_fish', 99, 0).n, 4);
  s.inv.crucian = 1;
  assert.equal(G.Cooking.wokMax(s, 'grilled_fish'), 1);
  s.buildings.stove = 5;
  s.inv.crucian = 20;
  assert.equal(G.Cooking.batch(s), 10);
  s.perks.ember = 1;
  assert.equal(G.Cooking.batch(s), 12);
});

test('没解锁、没材料时掌不了勺', () => {
  const s = fresh();
  assert.equal(G.Cooking.wok(s, 'grilled_fish', 1, 2), null);
  s.inv.carp = 3; s.inv.spice = 3;
  assert.equal(G.Cooking.wok(s, 'braised_carp', 1, 2), null);
  assert.equal(s.inv.carp, 3);
});

test('隐藏菜学会之前做不了', () => {
  const s = fresh();
  s.inv.clam = 4; s.inv.rice = 2;
  assert.equal(G.Cooking.unlocked(s, 'clam_rice'), false);
  assert.equal(G.Cooking.maxCookable(s, 'clam_rice'), 0);
  s.known.clam_rice = 1;
  assert.equal(G.Cooking.unlocked(s, 'clam_rice'), true);
  assert.equal(G.Cooking.wokMax(s, 'clam_rice'), 2);
});

test('大杂烩不能照着菜谱做', () => {
  const s = fresh();
  assert.equal(G.Cooking.unlocked(s, 'hodgepodge'), false);
  assert.equal(G.Cooking.maxCookable(s, 'hodgepodge'), 0);
  assert.equal(G.Cooking.wokMax(s, 'hodgepodge'), 0);
});

test('掌勺也认当天的鲜鱼', () => {
  const s = fresh();
  s.inv.crucian = 2;                        // 昨天剩的
  G.addItem(s, 'crucian', 2);               // 今天抓的
  G.Cooking.wok(s, 'grilled_fish', 3, 0);
  assert.equal(s.daily.premium.grilled_fish, 2);
});

test('一锅双喜：大约三成的锅多出一份，完美的锅多出来的也是完美', () => {
  const s = fresh(5);
  s.perks.double = 1;
  let extra = 0;
  for (let i = 0; i < 300; i++) {
    s.inv.crucian = 1;
    s.craft = {};                                  // 练熟了也会多出份数，这里只看锦囊
    extra += G.Cooking.wok(s, 'grilled_fish', 1, 2).extra;
  }
  assert.ok(extra > 65 && extra < 115, `多出 ${extra} 份`);
  assert.equal(s.dishes.grilled_fish, 300 + extra);
  assert.equal(s.fine.grilled_fish, 300 + extra);
});

test('大锅灶让慢煮快四分之一', () => {
  const s = fresh();
  s.perks.ember = 1;
  s.inv.crucian = 1;
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  assert.ok(Math.abs(s.stove.slots[0].dur - 6 / 1.25) < 1e-9);
});
