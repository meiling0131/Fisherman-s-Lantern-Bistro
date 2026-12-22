'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

/** 第 day 天的一局，鱼宴照规矩排好。 */
function at(day, levels, more) {
  const s = fresh();
  Object.assign(s.buildings, levels || {});
  s.day = day;
  s.daily = G.newDaily(day);
  Object.assign(s, more || {});
  G.Feast.plan(s);
  return s;
}
/** 今天就是 theme 宴。 */
function feast(theme, levels) { return at(5, levels, { feast: { day: 5, theme } }); }

test('第 5 天头一回，以后每 4 天一回', () => {
  assert.deepEqual([1, 4, 5, 6, 9, 10, 14].map(G.Feast.nextDay), [5, 5, 5, 9, 9, 13, 17]);
});

test('提前两天定下主题，头一回一定是河虾宴', () => {
  assert.equal(G.Feast.phase(at(1)), '');
  assert.deepEqual(at(2).feast, { day: 0, theme: '' }, '还早');
  const s = at(3);
  assert.deepEqual(s.feast, { day: 5, theme: 'shrimp' });
  assert.equal(G.Feast.phase(s), 'prep');
  assert.equal(G.Feast.theme(s), 'shrimp');
  s.day = 4; G.Feast.plan(s);
  assert.equal(G.Feast.phase(s), 'prep');
  s.day = 5; G.Feast.plan(s);
  assert.equal(G.Feast.phase(s), 'day');
  s.day = 6; G.Feast.plan(s);
  assert.equal(G.Feast.phase(s), '');
  assert.equal(G.Feast.theme(s), '');
});

test('以后从抓得到、会做的里面，挑匾最差的；一样差挑菜最贵的；不和上回重样', () => {
  const last = { feast: { day: 5, theme: 'shrimp' } };
  assert.equal(at(7, {}, last).feast.theme, 'shell', '徒手、1 级灶：蟹比鲫鱼贵');
  const good = { workshop: 2, stove: 3 };
  assert.equal(at(7, good, last).feast.theme, 'river', '鲶鱼炖锅 90');
  assert.equal(at(7, good, Object.assign({ plaques: { river: 1 } }, last)).feast.theme, 'sea');
  assert.equal(at(7, good, { feast: { day: 5, theme: 'river' } }).feast.theme, 'sea', '上回就是河鲜宴');
  assert.equal(at(7, { workshop: 3, stove: 4, pier: 2 }, last).feast.theme, 'deep', '金枪鱼要码头 2 级');
  assert.equal(at(7, { workshop: 3, stove: 3, pier: 2 }, last).feast.theme, 'river', '海味要 4 级灶才会做');
});

test('主题菜：用到主题鱼的都算，大锅汤不算', () => {
  assert.ok(G.Feast.dishes('shrimp').includes('salt_shrimp'));
  assert.ok(G.Feast.dishes('shrimp').includes('spicy_shrimp'));
  assert.ok(!G.Feast.dishes('shrimp').includes('big_soup'));
  assert.ok(G.Feast.dishes('shell').includes('steamed_crab') && G.Feast.dishes('shell').includes('clam_soup'));
  for (const id of Object.keys(G.THEMES)) {
    assert.ok(G.Feast.dishes(id).length >= 2, `${G.THEMES[id].name} 至少有两道菜`);
    for (const sp of G.THEMES[id].fish) assert.ok(G.FISH[sp], sp);
  }
});

test('当天主题菜卖双倍；筹备的日子还是原价', () => {
  const s = at(4);
  assert.equal(G.Feast.hot(s, 'salt_shrimp'), false);
  assert.equal(G.menuPrice(s, 'salt_shrimp'), 22);
  s.day = 5; G.Feast.plan(s);
  assert.equal(G.Feast.hot(s, 'salt_shrimp'), true);
  assert.equal(G.menuPrice(s, 'salt_shrimp'), 44);
  assert.equal(G.menuPrice(s, 'grilled_fish'), 16);
});

test('当天客人多来四分之一，也更爱点主题菜', () => {
  const s = feast('shrimp'), plain = at(6);
  s.daily.weather = plain.daily.weather;
  s.stats.served = 9;
  s.dishes = { salt_shrimp: 5, clam_soup: 5 };
  plain.dishes = Object.assign({}, s.dishes);
  assert.ok(Math.abs(G.Restaurant.arrivalRate(s, 12) / G.Restaurant.arrivalRate(plain, 12) - 1.25) < 1e-9);
  let hot = 0;
  for (let i = 0; i < 1000; i++) if (G.Orders.choose(s, {}).want === 'salt_shrimp') hot++;
  assert.ok(hot > 680 && hot < 830, `1000 位里 ${hot} 位点了虾`);
});

test('筹备和当天：主题鱼多一倍，鱼笼里也多进；别的日子照旧', () => {
  const count = (s) => { s.daily.weather = '和风'; const n = G.Fishing.targetCounts(9, s); return [n.shrimp, n.carp]; };
  assert.deepEqual(count(at(3)), [10, 3]);
  assert.deepEqual(count(at(5)), [10, 3]);
  assert.deepEqual(count(at(6)), [5, 3]);
  const share = (t) => {
    t.trap = { hauls: 1, t: 0, fish: {} };
    let n = 0, all = 0;
    for (let i = 0; i < 60; i++) { t.trap.fish = {}; G.Trap.overnight(t); n += t.trap.fish.shrimp || 0; all += G.Trap.count(t); }
    return n / all;
  };
  assert.ok(share(at(3)) > 0.68, '虾占七成左右');
  assert.ok(share(at(6)) < 0.58);
});

test('鱼汛优先来主题鱼；海鱼宴的鱼汛改走海里', () => {
  const kinds = (s) => {
    G.Sim.init(s);
    s.clock = G.Events.runTimes(s.day, '')[0] + 0.01;
    const log = record('run:start');
    G.Events.update(0.01, G.Sim.ctx);
    const seen = {};
    for (let i = 0; i < 700 && G.Events.run; i++) {
      G.Events.update(0.05, G.Sim.ctx);
      for (const f of G.fish) if (f.run && !f.seen) { f.seen = 1; seen[f.sp] = (seen[f.sp] || 0) + 1; }
    }
    return { kind: log[0].p.kind, seen };
  };
  const a = kinds(at(3, { workshop: 2 }));
  assert.equal(a.kind, 'river');
  assert.ok(a.seen.shrimp >= 8, `来了 ${a.seen.shrimp} 只虾`);
  const b = kinds(at(7, { workshop: 2, stove: 3 }, { feast: { day: 9, theme: 'sea' } }));
  assert.equal(b.kind, 'sea');
});

test('卖出桌数的 1、2、4 倍，当场得铜、银、金匾，各收一笔贺礼', () => {
  const s = feast('shrimp');
  const log = record('feast:medal');
  assert.deepEqual(G.Feast.goals(s), [3, 6, 12]);
  const sell = (id, n) => { for (let i = 0; i < n; i++) { s.daily.sales[id] = (s.daily.sales[id] || 0) + 1; G.Feast.check(s); } };
  sell('clam_soup', 9);
  sell('salt_shrimp', 2);
  assert.deepEqual(G.Feast.today(s), { theme: 'shrimp', sold: 2, goals: [3, 6, 12], medal: 0 });
  const coins = s.coins;
  sell('salt_shrimp', 1);
  assert.equal(s.plaques.shrimp, 1);
  assert.equal(s.coins, coins + 30, '收入目标 1000 的 3%');
  sell('spicy_shrimp', 9);
  assert.equal(s.plaques.shrimp, 3);
  assert.deepEqual(log.map((e) => [e.p.theme, e.p.medal, e.p.coins]), [['shrimp', 1, 30], ['shrimp', 2, 30], ['shrimp', 3, 30]]);
  sell('salt_shrimp', 20);
  assert.equal(log.length, 3);
});

test('当天小馆升了级、目标变高，得过的匾不收回；下回只升不降', () => {
  const s = feast('shrimp');
  s.daily.sales.salt_shrimp = 6; G.Feast.check(s);
  assert.equal(s.plaques.shrimp, 2);
  s.buildings.restaurant = 4;
  G.Feast.check(s);
  assert.equal(G.Feast.today(s).medal, 2);
  s.day = 21; s.daily = G.newDaily(21); s.feast = { day: 21, theme: 'shrimp' };
  s.daily.sales.salt_shrimp = 6; G.Feast.check(s);
  assert.equal(G.Feast.today(s).medal, 1);
  assert.equal(s.plaques.shrimp, 2);
});

test('平常的日子卖多少虾也不算', () => {
  const s = at(4);
  s.daily.sales.salt_shrimp = 50;
  G.Feast.check(s);
  assert.deepEqual(s.plaques, {});
  assert.equal(G.Feast.today(s), null);
});

test('匾永久让这类菜卖贵 5%、10%、15%；一道菜沾两块匾，按好的那块算', () => {
  const s = at(6);
  s.plaques = { deep: 1 };
  assert.equal(G.menuPrice(s, 'lobster_feast'), 231);
  s.plaques.deep = 3;
  assert.equal(G.menuPrice(s, 'lobster_feast'), 253);
  s.plaques = { shell: 1, carp: 3 };
  assert.equal(G.menuPrice(s, 'harbor_pot'), Math.round(92 * 1.15));
});

test('筹备的两天给鱼宴攒鱼，最多占三分之一篓；当天和平常不留', () => {
  const s = at(4);
  s.inv.shrimp = 4;
  assert.deepEqual(G.Feast.reserve(s), { shrimp: 10 });
  s.day = 5; G.Feast.plan(s);
  assert.deepEqual(G.Feast.reserve(s), {});
  assert.deepEqual(G.Feast.reserve(at(2)), {});
});

test('老汤锅把主题鱼留到最后；货船不收主题鱼', () => {
  const s = at(4);
  s.trap = { hauls: 1, t: 0, fish: { shrimp: 5, crucian: 2, carp: 1 } };
  G.Trap.scoop(s, 4);
  assert.deepEqual(s.trap.fish, { shrimp: 4 });
  for (let seed = 1; seed <= 40; seed++) {
    const t = at(3);
    G.setSeed(seed);
    t.clock = 9; G.Boat.update(t);
    assert.ok(t.daily.boat.list.every((o) => o.sp !== 'shrimp'));
  }
});

test('还没到第 3 天：什么都没定，仍是空白存档；旧存档补默认值', () => {
  assert.equal(G.isBlank(at(1)), true);
  const old = JSON.parse(G.serialize(fresh()));
  delete old.feast; delete old.plaques;
  old.day = 5;
  const s = G.deserialize(JSON.stringify(old));
  G.Feast.plan(s);
  assert.equal(G.Feast.phase(s), 'day', '正好赶上当天，照样开宴');
});

// ---------- 告示 ----------

test('告示弹两回：贴出来那天和开宴那天，各说一次', () => {
  const s = at(3);
  assert.equal(G.Feast.news(s), 'prep');
  G.Feast.told(s);
  assert.equal(G.Feast.news(s), '', '说过了');
  s.day = 4; G.Feast.plan(s);
  assert.equal(G.Feast.news(s), '', '中间那天不啰嗦');
  s.day = 5; G.Feast.plan(s);
  assert.equal(G.Feast.news(s), 'day');
  G.Feast.told(s);
  assert.equal(G.Feast.news(s), '');
  s.day = 6; G.Feast.plan(s);
  assert.equal(G.Feast.news(s), '');
  s.day = 7; G.Feast.plan(s);
  assert.equal(G.Feast.news(s), 'prep', '下一场');
});

test('告示贴出来那天没看到的，第二天补上；平常日子没有', () => {
  assert.equal(G.Feast.news(at(4)), 'prep');
  assert.equal(G.Feast.news(at(2)), '');
});
