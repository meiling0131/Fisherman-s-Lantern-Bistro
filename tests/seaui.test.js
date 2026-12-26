'use strict';
// 出海面板替人算的那几样：风怎么叫、去一盏灯多远、装了的菜够不够、缺一道该做什么。画面不在这儿测。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers.js');

// 面板和图标是浏览器里的，这儿只要它们不碍事
const panels = {};
G.Panels = { define: (name, def) => { panels[name] = def; }, itemName: (id) => (G.ITEMS[id] || G.RECIPES[id]).name, cell: () => '' };
G.UI = { strips: {}, asks: { soon: [], later: [], last: [] }, esc: String, ico: (n) => `<img ${n}>` };
require('../js/ui/sea.js');
const V = G.SeaUI, Z = G.Sea;

/** 听过 n 盏灯的故事、船坞 lv 级的一局，时间是晚上六点。 */
function evening(n, lv) {
  const s = fresh(3);
  s.day = 12; s.clock = 18; s.buildings.dock = lv || 3; s.buildings.stove = 5; s.buildings.restaurant = 5;
  for (const q of G.Side.ARCS.find((a) => a.id === 'sea').steps) { if (q.id === 'light' + (n + 1)) break; s.side.seen[q.id] = 200; }
  Z.trip = null;
  G.Tale.night = null;
  return s;
}
const withWind = (ang, k, fn) => { const old = Z.wind; Z.wind = () => ({ ang, k }); try { fn(); } finally { Z.wind = old; } };

test('风的名字说从哪边来，箭头说往哪边去', () => {
  const s = evening(0);
  const cases = [[0, '西风', '→'], [Math.PI / 2, '北风', '↓'], [Math.PI, '东风', '←'], [-Math.PI / 2, '南风', '↑'], [Math.PI * 0.75, '东北风', '↙'], [Math.PI * 1.99, '西风', '→']];
  for (const [ang, name, arrow] of cases) withWind(ang, 0.2, () => assert.deepEqual(V.wind(s), { name, arrow }));
});

test('去一盏灯：远近不管风，顺风快、顶风慢，有帆以后顶风也不太慢', () => {
  const s = evening(1, 1), l = G.SeaMap.light('zheng'), q = G.SeaMap.START, to = Math.atan2(l.y - q.y, l.x - q.x), far = Math.round(Math.hypot(l.x - q.x, l.y - q.y));
  const leg = (ang) => { let v; withWind(ang, 0.25, () => { v = V.leg(s, 'zheng'); }); return v; };
  const down = leg(to), up = leg(to + Math.PI), side = leg(to + Math.PI / 2);
  assert.deepEqual([down.far, up.far, side.far], [far, far, far]);
  assert.deepEqual([down.wind, up.wind, side.wind], [1, -1, 0]);
  assert.ok(down.secs < side.secs && side.secs < up.secs, `${down.secs} ${side.secs} ${up.secs}`);
  const slow = up.secs / side.secs;
  s.buildings.dock = Z.SAIL;
  assert.ok(leg(to + Math.PI).secs / leg(to + Math.PI / 2).secs < slow - 0.1, '有帆以后顶风该没那么亏');
});

test('装的菜够不够：一份菜只算给一家，单子上的那盏先挑', () => {
  const s = evening(1);                                          // 下一盏是阿螺（两份辣的），郑伯郑婆也可能点菜
  s.sea.got = {};
  const orders = Z.orders(s);
  assert.equal(orders[0].id, 'luo');
  const got = V.check(s, { spicy_crab: 3 });
  assert.deepEqual(got[0], { id: 'luo', story: true, parts: [{ kind: 'hot', n: 2, on: 2 }] });
  const zheng = got.find((o) => o.id === 'zheng');
  assert.ok(zheng, '郑伯郑婆今天点了菜');
  assert.deepEqual(zheng.parts.map((p) => p.on), [1, 0], '剩下一份辣的归郑婆，不辣的一份也没有');
  assert.deepEqual(V.check(s, {}).map((o) => o.parts.map((p) => p.on)), orders.map((o) => o.parts.map(() => 0)));
});

test('本村吃腻了什么，跟海上不相干：面板挑菜和送菜一个顺序', () => {
  const s = evening(1, 5);
  for (const id of ['squid_plate', 'spicy_bass', 'braised_carp']) s.dishes[id] = 2;
  const before = V.stock(s);
  s.daily.sold[before[0]] = 60;                                  // 最贵的那道，今天在店里卖了六十份
  assert.ok(G.menuPrice(s, before[0]) < G.menuPrice(s, before[0], true) * 0.7, '店里该便宜不少了');
  assert.deepEqual(V.stock(s), before);
});

test('照单装出来的，按同一套算法数过去正好都够', () => {
  const s = evening(5, 5);
  for (const id of ['spicy_crab', 'sweet_carp', 'big_soup', 'steamed_bass', 'grilled_fish']) s.dishes[id] = 12;
  const load = Z.fill(s, true);
  for (const o of V.check(s, load)) for (const p of o.parts) assert.equal(p.on, p.n, `${o.id} 的 ${p.kind}`);
});

test('已经收过的不再要：差几份就只差几份', () => {
  const s = evening(2);
  s.sea.got.qian = [7];
  assert.deepEqual(V.check(s, { grilled_fish: 3 })[0], { id: 'qian', story: true, parts: [{ kind: 'any', n: 5, on: 3 }] });
});

test('缺一道辣的：先挑料齐的，料一样齐挑贵的；一道也不会就不出主意', () => {
  const s = evening(0);
  for (const it of Object.keys(s.inv)) s.inv[it] = 0;
  const need = (id) => { for (const it of Object.keys(G.RECIPES[id].needs)) s.inv[it] = G.RECIPES[id].needs[it]; };
  need('braised_carp');
  assert.equal(V.suggest(s, 'hot'), 'braised_carp');
  need('spicy_crab');
  const dear = G.menuPrice(s, 'spicy_crab') > G.menuPrice(s, 'braised_carp') ? 'spicy_crab' : 'braised_carp';
  assert.equal(V.suggest(s, 'hot'), dear);
  assert.ok(Z.KINDS.soup(V.suggest(s, 'soup')));
  s.buildings.stove = 1;
  assert.equal(V.suggest(s, 'sweet'), '', '一级灶台做不了甜的');
});

test('打算装的减到装得下：不超过出餐台上的，也不超过船舱', () => {
  const s = evening(1, 1);                                       // 一级船舱 8 份
  s.dishes = { grilled_fish: 5, spicy_crab: 9 };
  assert.deepEqual(V.trim(s, { grilled_fish: 6, big_soup: 2 }), { grilled_fish: 5 });
  assert.deepEqual(V.trim(s, { grilled_fish: 4, spicy_crab: 9 }), { grilled_fish: 4, spicy_crab: 4 });
});

test('大按钮晚上才提：灯亮了、走得开、出餐台上有人家要的', () => {
  const s = evening(1), ask = G.UI.asks.later[0], why = Z.why;
  try {
    Z.why = () => '';
    s.dishes = {};
    assert.equal(ask(s), null, '没有菜不提');
    s.dishes = { spicy_crab: 2 };
    assert.match(ask(s).label, /外海 1 盏灯/);
    s.clock = 12;
    assert.equal(ask(s), null, '白天灯没亮');
    s.clock = 18;
    Z.why = () => '店里还有客人';
    assert.equal(ask(s), null, '走不开就别提');
  } finally { Z.why = why; }
});

test('大按钮只催得她自己去的：船工会去送的那几盏不算，讲故事的照催', () => {
  const s = evening(4, 5), ask = G.UI.asks.later[0], why = Z.why, all = Z.orders(s);      // 单子上的下一盏是蔡家（甜的）
  assert.deepEqual([all[0].id, all[0].story, all.length], ['cai', true, 5]);
  s.dishes = { spicy_crab: 12, steamed_bass: 12, sweet_carp: 12 };
  s.buildings.trawler = 3; s.crew.trips = 3; s.daily.crew.on = 3; s.residents = [{ id: 1, name: '阿水', job: 'sailor', lv: 1, sea: { k: 'none', n: 0 } }];
  try {
    Z.why = () => '';
    assert.match(ask(s).label, /外海 1 盏灯/, '船工送四盏，剩下讲故事的那盏');
    s.dishes = { spicy_crab: 12, steamed_bass: 12 };
    assert.equal(ask(s), null, '她那一单没菜，船工的不用她管');
    s.crew.dine = false;
    assert.match(ask(s).label, /外海 4 盏灯/, '不叫船工送了，照旧都喊她');
  } finally { Z.why = why; }
});

test('海上的横幅：热乎劲、剩几份；空船说风向；在家没有', () => {
  const s = evening(1), strip = G.UI.strips.sea;
  assert.equal(strip.data(s), null);
  Z.trip = { hold: { spicy_crab: { n: 3, fine: 0, prime: 0 } }, warm: 80 };
  assert.deepEqual([strip.data(s).n, strip.data(s).frac], ['×1.8 剩 3 份', 0.8]);
  Z.trip.warm = 0;
  assert.match(strip.data(s).text, /凉了/);
  Z.trip.hold = {};
  assert.match(strip.data(s).text, /风[→↘↓↙←↖↑↗]$/);
  Z.trip = null;
});
