'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const Y = () => G.Year;

/** 故事从第 from 天开始（0 是还没开始），今天是第 day 天。 */
function at(day, from) {
  const s = fresh();
  s.day = day;
  s.daily = G.newDaily(day);
  s.tale.from = from == null ? 1 : from;
  return s;
}

// ---------- 节气、四季 ----------

test('一天一个节气：第 1 天寒露，第 24 天秋分，第 25 天是第二年的寒露', () => {
  assert.equal(Y().TERMS.length, 24);
  assert.equal(new Set(Y().TERMS).size, 24);
  const term = (day) => Y().term(at(day));
  assert.deepEqual([1, 2, 3, 6, 9, 13, 17, 21, 24, 25].map(term), ['寒露', '霜降', '立冬', '冬至', '立春', '清明', '芒种', '立秋', '秋分', '寒露']);
  assert.deepEqual([1, 24, 25, 49].map((d) => Y().year(at(d))), [1, 1, 2, 3]);
  assert.deepEqual([1, 24, 25].map((d) => Y().of(at(d))), [1, 24, 1]);
});

test('四季：立冬、立春、立夏、立秋各换一季', () => {
  const season = (day) => Y().season(at(day));
  const expect = { autumn: [1, 2, 21, 22, 23, 24, 25], winter: [3, 8, 27], spring: [9, 14], summer: [15, 20] };
  for (const [name, days] of Object.entries(expect)) for (const d of days) assert.equal(season(d), name, `第 ${d} 天`);
  assert.deepEqual([1, 2, 3, 4, 9, 15, 21].map((d) => Y().turned(at(d))), [true, false, true, false, true, true, true]);
});

test('旧存档半路开始：开始那天就是寒露', () => {
  assert.equal(Y().term(at(9, 9)), '寒露');
  assert.equal(Y().term(at(11, 9)), '立冬');
  assert.equal(Y().nth(at(32, 9)), 24);
});

test('故事还没开始：没有节气，什么都不变', () => {
  const s = at(4, 0);
  assert.deepEqual([Y().nth(s), Y().of(s), Y().year(s), Y().term(s), Y().season(s), Y().fish(s), Y().fest(s)], [0, 0, 0, '', '', '', null]);
  assert.deepEqual([Y().crowd(s), Y().tip(s), Y().glow(s), Y().left(s)], [1, 1, 1, 0]);
  assert.equal(Y().sky(s), s.daily.weather);
  assert.equal(G.menuPrice(s, 'steamed_crab'), 24);
});

test('离中秋还有几天', () => {
  assert.deepEqual([1, 23, 24].map((d) => Y().left(at(d))), [23, 1, 0]);
  assert.equal(Y().left(at(26)), 22, '第二年也数到下一个中秋');
});

// ---------- 当季的鱼 ----------

test('当季的鱼：秋螃蟹、冬鲫鱼、春蛤蜊、夏鲤鱼，多一半', () => {
  assert.deepEqual([1, 3, 9, 15].map((d) => Y().fish(at(d))), ['crab', 'crucian', 'clam', 'carp']);
  const count = (day, sp, from) => G.Fishing.targetCounts(12, at(day, from))[sp];
  for (const [day, sp] of [[1, 'crab'], [3, 'crucian'], [11, 'clam'], [15, 'carp']]) {
    assert.equal(count(day, sp), Math.round(1.5 * count(day, sp, 0)), sp);
  }
  assert.equal(count(3, 'crab'), count(3, 'crab', 0), '过了季就和平常一样');
});

test('用当季的鱼做的菜卖贵一成', () => {
  const price = (day, id, from) => G.menuPrice(at(day, from), id);
  assert.equal(price(1, 'steamed_crab'), Math.round(24 * 1.1));
  assert.equal(price(3, 'steamed_crab'), 24);
  assert.equal(price(3, 'grilled_fish'), Math.round(16 * 1.1));
  assert.equal(price(15, 'carp_soup'), Math.round(28 * 1.1));
});

test('鱼笼里也是当季的多', () => {
  const share = (from) => {
    G.setSeed(5);
    const s = at(3, from);
    s.trap.hauls = 1;
    s.buildings.restaurant = 6;
    G.setSeed(5);
    let n = 0, all = 0;
    for (let i = 0; i < 40; i++) {
      s.trap.fish = {};
      for (let t = 0; t < 130; t += 0.5) G.Trap.update(s, 0.5);
      const f = G.Trap.fish(s);
      n += f.crucian || 0;
      all += G.Trap.count(s);
    }
    return n / all;
  };
  assert.ok(share(1) > share(0) + 0.05);
});

// ---------- 天气 ----------

test('冬天的小雨是飘雪，别的季节还是小雨', () => {
  assert.equal(at(4).daily.weather, '小雨');
  assert.equal(Y().sky(at(4)), '飘雪');
  assert.equal(Y().sky(at(12)), '小雨');
  assert.equal(Y().sky(at(5)), '晴天');
  const s = at(3);
  s.daily.weather = '小雨';
  assert.equal(Y().sky(s), '小雨', '立冬那天还没下雪');
});

test('地上的颜色：秋天金黄，小雪那天白了，立春化雪；故事没开始还是老样子', () => {
  const looks = {};
  for (let d = 1; d <= 24; d++) (looks[Y().look(at(d))] = looks[Y().look(at(d))] || []).push(d);
  assert.deepEqual(looks, { autumn: [1, 2, 3, 21, 22, 23, 24], snow: [4, 5, 6, 7, 8], spring: [9, 10, 11, 12, 13, 14], summer: [15, 16, 17, 18, 19, 20] });
  assert.equal(Y().look(at(5, 0)), '');
});

test('元宵、中秋一定放晴；旧存档半路开始也一样', () => {
  for (const [day, from] of [[10, 1], [24, 1], [33, 10], [48, 1]]) {
    const s = at(day - 1, from);
    s.tale.home = 1;                       // 他要是今晚到，就睡不了觉
    G.Sim.init(s);
    G.Sim.sleep();
    G.Sim.nextDay();
    assert.equal(s.day, day);
    assert.equal(s.daily.weather, '晴天', `第 ${day} 天`);
  }
});

// ---------- 节日 ----------

test('哪天过什么节；会试和放榜只有头一年', () => {
  const name = (day) => { const f = Y().fest(at(day)); return f ? f.name : ''; };
  const year = {};
  for (let d = 1; d <= 24; d++) if (name(d)) year[d] = name(d);
  assert.deepEqual(year, { 6: '冬至', 8: '除夕', 9: '新年', 10: '元宵', 11: '会试', 13: '清明', 14: '放榜', 17: '端午', 21: '七夕', 24: '中秋' });
  assert.deepEqual([11, 14].map((d) => name(24 + d)), ['', '']);
  assert.deepEqual([6, 8, 9, 10, 13, 17, 21, 24].map((d) => name(24 + d)), ['冬至', '除夕', '新年', '元宵', '清明', '端午', '七夕', '中秋']);
  for (let d = 1; d <= 48; d++) { const f = Y().fest(at(d)); if (f) assert.ok(f.desc.length <= 16, f.desc); }
});

test('除夕和放榜客人多，新年小费多，元宵渔火攒得快', () => {
  assert.deepEqual([7, 8, 14].map((d) => Y().crowd(at(d))), [1, 1.3, 1.3]);
  assert.deepEqual([8, 9].map((d) => Y().tip(at(d))), [1, 2]);
  assert.deepEqual([9, 10].map((d) => Y().glow(at(d))), [1, 2]);
  const rate = (day, from) => { const s = at(day, from); s.inv.crucian = 9; G.Sim.init(s); return G.Restaurant.arrivalRate(s, 12) / G.Crowd.rate(s, 12); };      // 四季的底子先除掉
  assert.ok(Math.abs(rate(8) / rate(8, 0) - 1.3) < 0.01);
  const lit = (day) => { const s = at(day); G.Glow.reset(); G.Glow.add(s, 10); return s.glow; };
  assert.deepEqual([lit(9), lit(10)], [10, 20]);
});

test('冬至都想喝汤，会试那天都点鲤鱼', () => {
  const picks = (day, from) => {
    const s = at(day, from);
    Object.assign(s.inv, { crucian: 30, shrimp: 30, crab: 30, clam: 30, carp: 30 });
    s.stats.served = 1;
    G.Sim.init(s);
    G.Actor.place(G.player, 23, 14);
    G.setSeed(7);
    const n = {};
    for (let i = 0; i < 400; i++) { const id = G.Orders.choose(s, { mood: '', guest: null }).want; n[id] = (n[id] || 0) + 1; }
    return n;
  };
  const share = (n, ok) => Object.keys(n).filter(ok).reduce((a, id) => a + n[id], 0) / 400;
  const stew = (id) => G.RECIPES[id].style === 'stew', carp = (id) => !!G.RECIPES[id].needs.carp;
  assert.ok(share(picks(6), stew) > share(picks(6, 0), stew) + 0.15);
  assert.ok(share(picks(11), carp) > share(picks(11, 0), carp) + 0.15);
});

test('端午多来一趟鱼汛，日程上也写着', () => {
  const runs = (day, from) => G.Events.timetable(at(day, from)).filter((x) => x.kind === 'run');
  assert.equal(runs(17, 0).length, 2);
  assert.equal(runs(17).length, 3);
  assert.equal(runs(18).length, 2);
});

test('端午那趟鱼汛真的会来', () => {
  const s = at(17);
  s.clock = 7;
  G.Sim.init(s);
  const log = record('run:start');
  while (s.clock < 8.4) G.Sim.update(DT);
  assert.equal(log.length, 1);
});

test('七夕客人成双成对地来', () => {
  const pairs = (day, from) => {
    const s = at(day, from);
    s.clock = 12; s.open = true;
    Object.assign(s.inv, { crucian: 60, shrimp: 60 });
    s.buildings.restaurant = 6;
    G.Sim.init(s);
    G.Actor.place(G.player, 23, 14);
    G.setSeed(3);
    const log = record('customer:arrive');
    let two = 0, seen = 0;
    for (let i = 0; i < 6000; i++) {
      G.Restaurant.update(DT, G.Sim.ctx);
      if (log.length - seen > 1) two++;
      seen = log.length;
      if (i % 200 === 199) G.Restaurant.clear(s);
    }
    return two;
  };
  assert.equal(pairs(21, 0), 0);
  assert.ok(pairs(21) >= 3);
});

test('明天什么日子，说的和真到了明天一样', () => {
  const s = fresh();
  G.Sim.init(s);
  s.tale.from = 1;
  s.tale.home = 1;            // 不演他回来那晚
  for (let d = 1; d <= 50; d++) {
    const t = Y().next(s);
    G.Sim.sleep();
    G.Sim.nextDay();
    assert.equal(t.term, Y().term(s), `第 ${s.day} 天的节气`);
    assert.equal(t.sky, Y().sky(s), `第 ${s.day} 天的天气`);
    assert.equal(t.fest, Y().fest(s), `第 ${s.day} 天的节日`);
    assert.equal(t.season, Y().turned(s) ? Y().season(s) : '', `第 ${s.day} 天换季`);
  }
});

test('故事还没开始，明天只说天气', () => {
  assert.deepEqual(Y().next(at(4, 0)), { term: '', sky: '晴天', fest: null, season: '' });
});
