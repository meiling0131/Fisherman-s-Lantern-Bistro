'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const E = () => G.Evening;
function day(o) {
  const s = fresh();
  Object.assign(s.stats, { servedToday: 0, lostToday: 0, earnedToday: 0 }, o.stats);
  Object.assign(s.daily, o.daily);
  return s;
}

test('一位客人都没有的日子不评级', () => {
  assert.equal(E().review(day({})), null);
});

test('四样都做到是满分 S，奖金按收入算', () => {
  const r = E().review(day({ stats: { servedToday: 30, earnedToday: 1200 }, daily: { perfect: 5, combo: 8 } }));
  assert.equal(r.score, 100);
  assert.equal(r.grade, 'S');
  assert.equal(r.bonus, 180);
  assert.deepEqual(r.parts, { guests: 40, skill: 20, combo: 20, earned: 20 });
});

test('评级的分界；赚得少也有保底奖金', () => {
  const at = (perfect, combo, earned, lost) => E().review(day({ stats: { servedToday: 10, lostToday: lost || 0, earnedToday: earned }, daily: { perfect, combo } }));
  assert.equal(at(5, 8, 250).grade, 'S');                   // 40+20+20+5
  assert.equal(at(5, 8, 150).grade, 'A');                   // 40+20+20+3
  assert.equal(at(5, 8, 150).bonus, 15, '赚得少也有保底');
  assert.equal(at(3, 5, 250).grade, 'A');                   // 40+12+13+5
  assert.equal(at(1, 2, 250).grade, 'B');                   // 40+4+5+5
  assert.equal(at(0, 1, 100, 10).grade, 'C');               // 20+0+3+2
  assert.equal(at(0, 1, 100, 10).bonus, 0);
});

test('小馆越大，收入要更多才拿满分', () => {
  const s = day({ stats: { servedToday: 10, earnedToday: 1000 }, daily: {} });
  assert.equal(E().review(s).parts.earned, 20);
  s.buildings.restaurant = 2;
  assert.equal(E().review(s).parts.earned, 8);
  assert.equal(E().EARN_GOAL.length, G.BUILDINGS.restaurant.max + 1, '每一级都有自己的目标');
});

test('客人本来就少的日子，收入那一项少赚也拿满分；人多的日子不多要', () => {
  const s = day({ stats: { servedToday: 10, earnedToday: 700 }, daily: {} }), was = G.CROWD_FIX[1];
  s.tale.from = 1;
  const on = (id) => { G.CROWD_FIX[1] = id; return E().review(s).parts.earned; };
  try {
    assert.equal(on('plain'), 14);
    assert.equal(on('snow'), 20, '大雪封路，路上没几个人');
    assert.equal(on('dock'), 14);
  } finally { if (was) G.CROWD_FIX[1] = was; else delete G.CROWD_FIX[1]; }
});

test('三位熟客各三段心事，每段都有标题、台词和礼物', () => {
  assert.equal(G.REGULARS.length, 3);
  for (const g of G.REGULARS) {
    assert.deepEqual(g.chapters.map((c) => c.need), [2, 6, 12]);
    for (const c of g.chapters) {
      assert.ok(c.title && c.lines.length >= 2 && Object.keys(c.gift).length === 1, `${g.name} ${c.title}`);
      if (c.gift.recipe) assert.equal(G.RECIPES[c.gift.recipe].hidden, true);
      for (const l of c.lines) assert.ok(l.length <= 24, `太长：${l}`);
    }
  }
});

test('来得够多才讲；讲过的不重复；一晚一段', () => {
  const s = fresh();
  assert.equal(E().story(s), null);
  s.regulars['渔夫老周'] = 1;
  assert.equal(E().story(s), null);
  s.regulars['渔夫老周'] = 7;
  const a = E().story(s);
  assert.equal(a.name, '渔夫老周');
  assert.equal(a.title, '一锅粥');
  assert.equal(s.known.shrimp_congee, 1);
  const b = E().story(s);
  assert.equal(b.title, '旧船');
  assert.equal(s.wood, 20);
  assert.equal(E().story(s), null, '第三段要来过 12 次');
});

test('几位都有话说时，讲得少的先讲', () => {
  const s = fresh();
  Object.assign(s.regulars, { 渔夫老周: 20, 行商小满: 20, 食客云姐: 20 });
  const names = [];
  for (let i = 0; i < 9; i++) names.push(E().story(s).name);
  assert.equal(new Set(names.slice(0, 3)).size, 3);
  assert.equal(new Set(names.slice(3, 6)).size, 3);
  assert.equal(E().story(s), null);
  assert.equal(s.bonusDraws, 3);
  assert.equal(s.inv.spice, 10);
});

test('要教的菜已经会了，换成金币', () => {
  const s = fresh();
  s.known.shrimp_congee = 1;
  s.regulars['渔夫老周'] = 2;
  E().story(s);
  assert.equal(s.coins, 230);
});

test('还差几次来访才讲下一段', () => {
  const s = fresh();
  const g = G.REGULARS[0];
  assert.equal(E().nextIn(s, g), 2);
  s.regulars[g.name] = 5; s.story[g.name] = 1;
  assert.equal(E().nextIn(s, g), 1);
  s.story[g.name] = 3;
  assert.equal(E().nextIn(s, g), 0);
});
