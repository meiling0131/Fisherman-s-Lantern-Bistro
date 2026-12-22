'use strict';
// 节日：八个节各有一样玩法。玩过就学会当天的节日菜，一天拿一次奖；镇子前后一天都打扮着。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const STEP = 1 / 30;
const DAY = { solstice: 6, eve: 8, newyear: 9, lantern: 10, qingming: 13, dragon: 17, seven: 21, moon: 24 };
const DISH = { solstice: 'dumplings', eve: 'new_year_carp', lantern: 'tangyuan', qingming: 'qingtuan', dragon: 'zongzi', seven: 'qiaoguo', moon: 'mooncake' };
const F = () => G.Fest;

function begin(day, levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 4, stove: 4 }, levels || {});
  s.tale.from = 1;
  s.day = day;
  s.daily = G.newDaily(day);
  s.stats.served = 50;
  G.Sim.init(s);
  s.clock = 12;
  G.Restaurant.arrivalRate = () => 0;
  return s;
}
const rate = G.Restaurant.arrivalRate;
test.afterEach(() => { G.Restaurant.arrivalRate = rate; });
const run = (sec) => { for (let i = 0; i < sec / STEP; i++) G.Sim.update(STEP); };

/** 会玩的人：照着规则里说的正确时候按。返回玩完的那一局。 */
function good(id) {
  const g = F().start(id);
  for (let i = 0; i < 6000 && !g.done; i++) {
    F().update(g, STEP);
    if (g.done) break;
    if (g.kind === 'rocket' && g.phase === 'choose') { F().press(g, ['peony', 'fish', 'willow'][g.kinds.length]); continue; }
    if (g.kind === 'pick') { F().press(g, [0, 1, 2, 3, 4, 5].find((k) => !g.open.includes(k))); continue; }
    if (g.kind === 'riddle') { if (!g.rest) F().press(g, g.list[g.i].answer); continue; }
    if (g.kind === 'wish') { F().press(g, 0); continue; }
    F().auto(g);
  }
  return g;
}
/** 什么都不按，等它自己完。 */
function idle(id) {
  const g = F().start(id);
  if (g.kind === 'rocket') for (const k of ['peony', 'fish', 'willow']) F().press(g, k);
  for (let i = 0; i < 6000 && !g.done; i++) F().update(g, STEP);
  return g;
}

test('八个节各在哪天、玩什么；平常日子和会试、放榜那天没有', () => {
  for (const id of Object.keys(DAY)) {
    const s = begin(DAY[id]);
    assert.equal(F().today(s), id);
    assert.equal(F().dish(id), DISH[id] || '');
    assert.ok(G.FESTS[id].name && G.FESTS[id].play && G.FESTS[id].how, id);
  }
  for (const day of [1, 5, 11, 14, 20]) assert.equal(F().today(begin(day)), '');
  const s = begin(6);
  s.tale.from = 0;
  assert.equal(F().today(s), '');
});

test('节庆台：前一天搭起来，当天能玩，过了就拆；不挡路', () => {
  assert.equal(F().stall(begin(23)), 'eve');
  assert.equal(F().stall(begin(24)), 'day');
  assert.equal(F().stall(begin(25)), '');
  begin(24);
  const o = G.map.objects.find((q) => q.act === 'fair');
  assert.ok(o);
  const at = G.Map.standTile(G.map, o, G.player.x, G.player.y);
  assert.ok(at && G.Path.find(G.map, 24, 22, at.x, at.y));
  assert.ok(G.Path.find(G.map, 24, 22, 33, 13), '去小屋的路还通');
  begin(26);
  assert.ok(!G.map.objects.some((q) => q.act === 'fair'));
});

for (const id of Object.keys(DAY)) {
  test(`${id}：会玩的拿最好的成绩；从头到尾不按也能玩完，不报错`, () => {
    begin(DAY[id]);
    for (let seed = 1; seed <= 12; seed++) {
      G.setSeed(seed);
      const g = good(id);
      assert.ok(g.done, `种子 ${seed} 没玩完`);
      if (g.kind !== 'pick') assert.equal(g.grade, 2, `种子 ${seed} ${JSON.stringify(g.marks)}`);
    }
    if (!['pick', 'riddle', 'wish'].includes(F().start(id).kind)) { const g = idle(id); assert.ok(g.done); assert.equal(g.grade, 0); }
  });
}

test('玩完领奖：金币按店的大小给，学会节日菜，再得几份；一天只领一次', () => {
  const s = begin(24), got = record('fest:done'), g = good('moon');
  const coins = s.coins, r = F().finish(s, g);
  assert.equal(r.first, true);
  assert.equal(r.learned, true);
  assert.equal(r.dish, 'mooncake');
  assert.ok(r.n >= 4 && s.dishes.mooncake === r.n);
  assert.ok(r.coins > 0 && s.coins === coins + r.coins);
  assert.equal(s.known.mooncake, 1);
  assert.equal(s.fests.moon, 1);
  assert.ok(F().played(s));
  assert.equal(got.length, 1);
  assert.ok(G.Cooking.unlocked(s, 'mooncake'));
  const again = F().finish(s, good('moon'));
  assert.equal(again.first, false);
  assert.equal(again.coins, 0);
  assert.equal(s.coins, coins + r.coins);
  assert.equal(s.fests.moon, 1);
  const small = begin(24, { restaurant: 2 });
  assert.ok(F().finish(small, good('moon')).coins < r.coins, '小店少给些');
});

test('成绩越好奖越多，玩砸了也有', () => {
  const by = (grade) => { const s = begin(6), g = good('solstice'); g.grade = grade; return F().finish(s, g); };
  const [a, b, c] = [0, 1, 2].map(by);
  assert.ok(a.coins > 0 && a.coins < b.coins && b.coins < c.coins);
  assert.ok(a.n > 0 && a.n < c.n);
  assert.equal(a.learned, true, '玩砸了也学会');
});

test('冬至捏饺子：按早了按晚了不算好，离得远的那一下不罚', () => {
  begin(6);
  const g = F().start('solstice');
  const until = (u) => { while (g.u < u) F().update(g, 0.005); };
  until(g.notches[0] - 0.09);
  F().press(g);
  assert.equal(g.marks.length, 0, '还早着呢，不算');
  until(g.notches[0]);
  F().press(g);
  assert.deepEqual(g.marks, [2]);
  until(g.notches[1] + 0.045);
  F().press(g);
  assert.equal(g.marks[1], 1);
  until(g.notches[2] + 0.1);
  assert.equal(g.marks[2], 0, '错过了');
});

test('除夕烟花：先挑三支，再按住点火、看准时候松手；晚上八点在海边放给大家看', () => {
  const s = begin(8), fire = record('fest:firework'), g = good('eve');
  assert.deepEqual(g.kinds, ['peony', 'fish', 'willow']);
  F().finish(s, g);
  assert.equal(s.daily.fest.show.length, 3);
  s.clock = 19.9;
  run(1);
  assert.equal(fire.length, 0, '天还没黑透');
  s.clock = 20.01;
  run(14);
  assert.deepEqual(fire.map((e) => e.p.kind), ['peony', 'fish', 'willow']);
  assert.ok(fire.every((e) => e.p.mark === 2));
  assert.ok(F().tip(s) > 1, '看完烟花的客人小费多');
  run(20);
  assert.equal(fire.length, 3, '只放一回');
});

test('过了八点才去玩：烟花当场就放', () => {
  const s = begin(8), fire = record('fest:firework');
  s.clock = 21.2;
  F().finish(s, good('eve'));
  run(14);
  assert.equal(fire.length, 3);
});

test('新年拜年：六个红包拆三个，大小不一样', () => {
  const s = begin(9), sums = new Set();
  for (let seed = 1; seed < 20; seed++) {
    G.setSeed(seed);
    const g = F().start('newyear');
    assert.equal(g.gifts.length, 6);
    F().press(g, 0); F().press(g, 0); F().press(g, 3); F().press(g, 5);
    assert.deepEqual(g.open, [0, 3, 5], '同一个不能拆两回');
    assert.ok(g.done);
    sums.add(g.open.reduce((n, i) => n + g.gifts[i], 0));
  }
  assert.ok(sums.size > 3);
  assert.ok(F().finish(s, good('newyear')).coins > 0);
});

test('元宵灯谜：题目有三个选项、一个答案，一回三道不重样', () => {
  assert.ok(G.RIDDLES.length >= 18);
  for (const r of G.RIDDLES) {
    assert.equal(r.options.length, 3, r.q);
    assert.equal(new Set(r.options).size, 3, r.q);
    assert.ok(r.q.length <= 26, `${r.q} 太长`);
  }
  begin(10);
  const g = F().start('lantern');
  assert.equal(new Set(g.list.map((q) => q.q)).size, 3);
  const wrong = (g.list[0].answer + 1) % 3;
  F().press(g, wrong);
  assert.deepEqual(g.marks, [0]);
  F().press(g, g.list[0].answer);
  assert.deepEqual(g.marks, [0], '答过了就不能改');
  assert.equal(g.list[0].options[g.list[0].answer], G.RIDDLES.find((r) => r.q === g.list[0].q).options[0], '打乱以后答案还对得上');
});

test('端午龙舟：跟着鼓点划，划得齐才赢得了', () => {
  begin(17);
  const g = good('dragon');
  assert.ok(g.marks.length >= 12);
  assert.ok(F().race(g).me > F().race(g).rival);
  const lazy = idle('dragon');
  assert.ok(F().race(lazy).me < F().race(lazy).rival);
});

test('七夕许愿：第二天应验，只管一天', () => {
  const next = (i) => {
    const s = begin(21), g = F().start('seven');
    F().press(g, i);
    F().finish(s, g);
    G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
    return s;
  };
  let s = next(0);
  assert.equal(s.daily.wish, 'coin');
  const price = G.menuPrice(s, 'braised_carp');
  s.daily.wish = '';
  assert.ok(price > G.menuPrice(s, 'braised_carp'));
  s = next(1);
  assert.equal(s.daily.wish, 'fish');
  assert.equal(G.Trap.count(s), G.Trap.cap(s), '笼子满着');
  assert.equal(G.Events.timetable(s).filter((e) => e.kind === 'run').length, 3, '平常两趟，今天三趟');
  s = next(2);
  s.clock = 12;
  const many = rate(s, s.clock);
  s.daily.wish = '';
  assert.ok(many > rate(s, s.clock) * 1.2);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(s.daily.wish, '');
  assert.equal(s.wish, '');
});

test('镇子的打扮：节前一天挂上，节后一天还在；赶上两个节，先顾当天的', () => {
  const at = (day) => F().dress(begin(day));
  assert.deepEqual([5, 6, 7, 8, 9, 10, 11].map(at), ['solstice', 'solstice', 'eve', 'eve', 'newyear', 'lantern', 'lantern']);
  assert.deepEqual([12, 13, 14, 15, 16, 17, 18, 19].map(at), ['qingming', 'qingming', 'qingming', '', 'dragon', 'dragon', 'dragon', '']);
  assert.deepEqual([20, 21, 22, 23, 24, 25, 26].map(at), ['seven', 'seven', 'seven', 'moon', 'moon', 'moon', '']);
  assert.equal(at(1), '');
});

test('存档：没玩过节的新档照样是空白档；玩了一半睡觉也不会卡住', () => {
  assert.ok(G.isBlank(G.newState()));
  const s = begin(24);
  F().finish(s, good('moon'));
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.equal(back.fests.moon, 1);
  assert.equal(back.known.mooncake, 1);
  assert.ok(F().played(back));
});
