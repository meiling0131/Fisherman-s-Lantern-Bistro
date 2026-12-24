'use strict';
// 二十四节气的菜：哪三天做得了、货郎卖什么卖多少、当天卖多贵、食单盖戳。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = () => G.Terms;
const NEW = ['persimmon', 'radish', 'tofu', 'mushroom', 'lamb', 'bean', 'pear', 'cress', 'toon', 'egg', 'plum', 'melon', 'duck', 'wine', 'taro'];
/** 故事从第 1 天开始，今天是第 day 天；小馆、灶台给够。 */
function at(day, levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 3, stove: 1 }, levels || {});
  s.tale.from = 1;
  s.day = day;
  s.daily = G.newDaily(day);
  s.stats.served = 50;
  return s;
}
/** 把一道菜的料备够 n 份。 */
const stock = (s, id, n) => { for (const [it, k] of Object.entries(G.RECIPES[id].needs)) s.inv[it] = k * n; return s; };
/** 做这一段的时候，当天的新鲜事不来：冬至那件送羊肉和萝卜，会和买来的混在一起。 */
function quiet(fn) { const today = G.Days.today; G.Days.today = () => null; try { return fn(); } finally { G.Days.today = today; } }

// ---------- 菜和料 ----------

test('一个节气一道菜，二十四道一道不缺；都是一档，有灶就能做', () => {
  assert.equal(T().list.length, 24);
  assert.equal(new Set(T().list).size, 24);
  T().list.forEach((id, i) => assert.equal(G.RECIPES[id].term, i + 1, id));
  assert.equal(T().dish(6), 'lamb_soup');
  assert.equal(G.RECIPES.lamb_soup.name, '羊肉汤');
  for (const id of T().list) if (id !== 'osmanthus_crab') assert.equal(G.RECIPES[id].tier, 1, id);
});

test('15 样新料：都是配菜，6–16 个金币，每样至少一道菜用得上', () => {
  const used = new Set([].concat(...T().list.map((id) => Object.keys(G.RECIPES[id].needs))));
  for (const it of NEW) {
    assert.equal(G.ITEMS[it].kind, 'side', it);
    assert.ok(G.SHOP[it] >= 6 && G.SHOP[it] <= 16, `${it} 卖 ${G.SHOP[it]}`);
    assert.ok(used.has(it), it);
  }
});

test('卖得出本钱：前后两天的价也比一份料贵一倍上下，料钱贵的菜卖得也贵', () => {
  for (const id of T().list) {
    const r = G.RECIPES[id], cost = Object.keys(r.needs).reduce((n, it) => n + (G.SHOP[it] || 0) * r.needs[it], 0);
    assert.ok(r.price * G.serves(id) * 1.1 >= cost * 1.8, `${r.name} 料 ${cost}，卖 ${r.price}×${G.serves(id)}`);
  }
});

// ---------- 哪三天做得了 ----------

test('节气前一天到后一天做得了，别的日子做不了', () => {
  const can = (day) => G.Cooking.unlocked(at(day), 'lamb_soup');
  assert.deepEqual([4, 5, 6, 7, 8].map(can), [false, true, true, true, false]);
  assert.deepEqual([28, 29, 30, 31, 32].map(can), [false, true, true, true, false], '第二年冬至又能做');
  for (let day = 3; day <= 23; day++) {
    const mine = T().list.filter((id) => T().off(at(day), id) !== null);
    assert.deepEqual(mine, [day - 1, day, day + 1].map((n) => T().dish(n)), `第 ${day} 天`);
  }
  assert.deepEqual(T().list.filter((id) => T().off(at(24), id) !== null), [T().dish(1), T().dish(23), T().dish(24)], '秋分的明天是寒露');
});

test('盖过戳的，手上有料平日也做得了，卖平常价；没盖过的照旧要等那三天', () => {
  const s = at(9);
  s.terms = { lamb_soup: 6, osmanthus_crab: 1 };
  s.buildings.stove = 2;
  assert.equal(G.Cooking.unlocked(s, 'lamb_soup'), true);
  assert.equal(G.Cooking.unlocked(s, 'osmanthus_crab'), true, '时令菜盖了戳也一样');
  assert.equal(G.Cooking.unlocked(s, 'mushroom_rice'), false);
  assert.equal(G.Cooking.unlocked(s, 'bamboo_carp'), false, '时令菜没有戳，过了季还是没有');
  assert.equal(T().markup(s, 'lamb_soup'), 0);
  assert.equal(T().pull(s, 'lamb_soup'), 1);
  assert.equal(T().goods(s).includes('lamb'), false, '料还是只有那三天买得到');
});

test('离它还有几天：昨天刚过是 -1，就是今天是 0，明天是 1', () => {
  const s = at(6);
  assert.deepEqual(['mushroom_rice', 'lamb_soup', 'laba_congee', 'babao_rice', 'grilled_fish'].map((id) => T().off(s, id)), [-1, 0, 1, null, null]);
  assert.equal(T().now(s), 'lamb_soup');
});

test('头一天先不说，第 2 天放开；故事没开始就没有；老存档不拦', () => {
  assert.equal(T().off(at(1), 'persimmon_cake'), null);
  assert.equal(T().now(at(1)), '');
  assert.equal(T().off(at(2), 'persimmon_cake'), 0);
  const s = at(6);
  s.tale.from = 0;
  assert.equal(T().off(s, 'lamb_soup'), null);
  assert.equal(G.Cooking.unlocked(s, 'lamb_soup'), false);
  const old = at(9);
  old.tale.from = 9;
  old.gate.free = 1;
  assert.equal(T().off(old, 'osmanthus_crab'), 0);
});

test('桂花蒸蟹、青团本来就是时令菜：整季都做得了，到了那天照样算节气菜', () => {
  const can = (id, day) => G.Cooking.unlocked(at(day, { stove: 2 }), id);
  assert.deepEqual([1, 2, 22, 24, 25].map((d) => can('osmanthus_crab', d)), [true, true, true, true, true]);
  assert.deepEqual([8, 9, 13, 14, 15].map((d) => can('qingtuan', d)), [false, true, true, true, false]);
  assert.equal(T().off(at(13), 'qingtuan'), 0);
  assert.equal(T().off(at(10), 'qingtuan'), null);
});

test('冬至那天，饺子和羊肉汤都有', () => {
  const s = at(6);
  s.known.dumplings = 1;
  assert.ok(G.Cooking.unlocked(s, 'dumplings') && G.Cooking.unlocked(s, 'lamb_soup'));
});

test('过了日子菜单上没有了，手里的料不坏，明年同一天接着用', () => {
  const s = stock(at(6), 'lamb_soup', 5);
  assert.ok(G.Orders.menu(s).includes('lamb_soup'));
  G.Sim.init(s);
  quiet(() => { for (let i = 0; i < 3; i++) { G.Sim.sleep(); G.Sim.nextDay(); } });
  assert.equal(s.day, 9);
  assert.ok(!G.Orders.menu(s).includes('lamb_soup'));
  assert.deepEqual([s.inv.lamb, s.inv.radish], [5, 5]);
  s.day = 30; s.daily = G.newDaily(30);
  assert.equal(G.Cooking.wokMax(s, 'lamb_soup'), 4);
});

// ---------- 价钱和点单 ----------

test('当天卖贵一半，前后两天贵一成；跟着灶台长价', () => {
  const s = (day, stove) => at(day, { restaurant: 1, stove: stove || 1 }), base = G.RECIPES.lamb_soup.price;
  assert.equal(G.menuPrice(s(5), 'lamb_soup'), Math.round(base * 1.1));
  assert.equal(G.menuPrice(s(6), 'lamb_soup'), Math.round(base * 1.5));
  assert.equal(G.menuPrice(s(7), 'lamb_soup'), Math.round(base * 1.1));
  assert.equal(G.menuPrice(s(6, 5), 'lamb_soup'), Math.round(base * G.SEASONAL[5] * 1.5));
});

test('节气的加价和当季的鱼、许的愿、今天爱点的不叠：取大的那边；平常菜的加价照旧', () => {
  const s = at(3, { restaurant: 1 }), base = G.RECIPES.radish_crucian.price;      // 立冬：小鲫鱼也正当季
  s.daily.wish = 'coin';
  assert.equal(G.menuPrice(s, 'radish_crucian'), Math.round(base * 1.5));
  assert.equal(G.menuPrice(s, 'grilled_fish'), Math.round(16 * 1.25), '当季一成，许的愿一成半');
  // 小雪：渡口停船，个个想喝汤。当天那锅照旧贵一半；昨天那道汤按当季、许的愿、爱点的算
  s.day = 4; s.daily = G.newDaily(4); s.daily.wish = 'coin';
  assert.ok(G.Crowd.likes(s, 'tofu_pot') && G.Crowd.likes(s, 'radish_crucian'));
  assert.equal(G.menuPrice(s, 'tofu_pot'), Math.round(G.RECIPES.tofu_pot.price * 1.5));
  assert.equal(G.menuPrice(s, 'radish_crucian'), Math.round(base * 1.35));
  assert.equal(G.menuPrice(s, 'radish_crucian', true), Math.round(base * 1.25), '别处的客人不赶这个热闹');
});

test('赶上鱼宴：主题菜已经卖两倍，节气只再加一成', () => {
  const s = at(3, { restaurant: 1 }), base = G.RECIPES.radish_crucian.price;
  s.feast = { day: 3, theme: 'crucian' };
  assert.equal(G.menuPrice(s, 'radish_crucian'), Math.round(base * 1.1 * 2));
});

test('当天的节气菜卖多少份都不算吃腻；前后两天、过了日子照旧会腻', () => {
  const sold = (day, id, n) => { const s = at(day, { restaurant: 1 }); s.daily.sold[id] = n; return s; };
  const day = sold(6, 'lamb_soup', 40), near = sold(7, 'lamb_soup', 40), other = sold(6, 'grilled_fish', 40);
  assert.equal(G.stale(day, 'lamb_soup'), 0);
  assert.equal(G.menuPrice(day, 'lamb_soup'), G.menuPrice(sold(6, 'lamb_soup', 0), 'lamb_soup'));
  assert.equal(G.stale(near, 'lamb_soup'), 0.45);
  assert.equal(G.stale(other, 'grilled_fish'), 0.45, '冬至当天的烤鱼照样会腻');
});

/** 400 位客人里，点这道的占几成。 */
function share(s, id) {
  G.Sim.init(s);
  G.Actor.place(G.player, 23, 14);
  s.clock = 12;
  G.setSeed(7);
  let n = 0;
  for (let i = 0; i < 400; i++) if (G.Orders.choose(s, { mood: '', guest: null }).want === id) n++;
  return n / 400;
}
const pantry = (s) => Object.assign(s.inv, { crucian: 60, shrimp: 60, crab: 60, clam: 60, carp: 60, sardine: 60 });

test('当天客人抢着点：比前后两天多得多；出三碗的那几道也一样', () => {
  for (const [id, day] of [['persimmon_cake', 2], ['radish_crucian', 3], ['wonton', 10], ['laba_congee', 7], ['bean_soup', 19]]) {
    const s = (d) => { const q = at(d, { stove: 2 }); pantry(q); return stock(q, id, 200); };
    const on = share(s(day), id), near = share(s(day - (day > 2 ? 1 : -1)), id);
    assert.ok(on > 0.2, `${id} 当天 ${on}`);
    assert.ok(on > near * 1.4, `${id} 当天 ${on}，平常 ${near}`);
  }
});

test('小雪正赶上人人想喝汤：抢着点的和今天爱点的取大的那边，不叠上去', () => {
  const ratio = (why) => {                                     // 豆腐锅和烤鱼（不是汤，谁也不爱点）比，点它的是几倍
    const was = G.CROWD_FIX[4], s = at(4), n = {};
    G.CROWD_FIX[4] = why;
    try {
      G.Sim.init(s);
      G.Actor.place(G.player, 23, 14);
      s.clock = 12;
      s.off = {};
      Object.assign(s.inv, { crucian: 90, tofu: 90, veg: 90 });
      assert.equal(G.Crowd.likes(s, 'tofu_pot'), why === 'ferry');
      assert.ok(!G.Crowd.likes(s, 'grilled_fish'));
      G.setSeed(7);
      for (let i = 0; i < 4000; i++) { const w = G.Orders.choose(s, { mood: '', guest: null }).want; n[w] = (n[w] || 0) + 1; }
      return n.tofu_pot / n.grilled_fish;
    } finally { if (was) G.CROWD_FIX[4] = was; else delete G.CROWD_FIX[4]; }
  };
  const plain = ratio('plain'), ferry = ratio('ferry'), k = ferry / plain;
  assert.ok(plain > 1 && k > 1.2 && k < 1.9, `抢着点两倍，爱点三倍：该是一倍半，叠上去才是三倍。寻常日子 ${plain}，渡口停船 ${ferry}`);
});

test('冬至当天，一半的客人冲着羊肉汤来', () => {
  const s = at(6, { stove: 2 });
  pantry(s);
  stock(s, 'lamb_soup', 200);
  s.known.dumplings = 1;
  Object.assign(s.inv, { veg: 60, flour: 60 });
  assert.ok(share(s, 'lamb_soup') >= 0.5);
});

// ---------- 货郎 ----------

test('货郎那三天才卖节气的料，摆在最前头；面粉、糖、陈醋这些要用的也一起摆', () => {
  const list = (day) => G.Building.shopList(at(day));
  assert.deepEqual(list(6).slice(0, 2), ['lamb', 'radish'], '冬至：羊肉、萝卜最前头');
  assert.ok(!list(4).includes('lamb') && !list(8).includes('lamb'));
  assert.ok(list(5).includes('lamb') && list(7).includes('lamb'));
  assert.ok(list(2).includes('persimmon') && list(2).includes('flour'), '柿子饼要面粉');
  assert.ok(list(16).includes('vinegar'), '凉拌苦菜要陈醋');
  assert.ok(list(23).includes('osmanthus'), '桂花芋头');
  assert.ok(!list(1).some((it) => NEW.includes(it)), '头一天还没有');
  for (let day = 1; day <= 30; day++) assert.equal(new Set(list(day)).size, list(day).length, `第 ${day} 天有重样的`);
});

test('当天要的料排在前后两天的前头', () => {
  const list = G.Building.shopList(at(6)), i = (it) => list.indexOf(it);
  assert.ok(i('lamb') < i('mushroom') && i('radish') < i('bean') && i('bean') < i('veg'), list.join());
});

test('节气的料每天限量：12 份，小馆每高一级多 6 份；第二天补满；平常的料不限', () => {
  const s = at(6, { restaurant: 2 });
  s.coins = 10000;
  assert.equal(G.Building.shopLeft(s, 'lamb'), 24);
  assert.equal(G.Building.shopBuy(s, 'lamb', 20), 20);
  assert.equal(G.Building.shopLeft(s, 'lamb'), 4);
  assert.equal(G.Building.shopBuy(s, 'lamb', 20), 4);
  assert.equal(s.inv.lamb, 24);
  assert.equal(G.Building.shopBuy(s, 'lamb', 1), 0);
  assert.equal(G.Building.shopLeft(s, 'veg'), Infinity);
  G.Building.dailyReset(s);
  s.day = 7;
  assert.equal(G.Building.shopLeft(s, 'lamb'), 24);
  s.day = 8;
  assert.equal(G.Building.shopLeft(s, 'lamb'), 0, '过了日子没得卖');
});

test('一份要两个鸡蛋的，限量也翻倍：够做的份数和别的一样多', () => {
  assert.equal(G.Building.shopLeft(at(15, { restaurant: 1 }), 'egg'), 36);
  assert.equal(G.Building.shopLeft(at(14, { restaurant: 1 }), 'egg'), 36, '谷雨、立夏挨着，都算');
  assert.equal(G.Building.shopLeft(at(13, { restaurant: 1 }), 'egg'), 18);
});

test('货郎专线也送节气的料；卖光了就跳过它，不耽误别的', () => {
  const s = at(6, { restaurant: 5, storage: 4, line: 4, stove: 4 });
  G.Sim.init(s);
  s.coins = 50000;
  s.clock = 12;
  const rate = G.Restaurant.arrivalRate;
  G.Restaurant.arrivalRate = () => 0;
  s.shop.lamb = 999;
  quiet(() => { for (let i = 0; i < 90 * 20; i++) G.Sim.update(0.05); });
  G.Restaurant.arrivalRate = rate;
  assert.ok(!(s.inv.lamb > 0));
  assert.ok(s.inv.radish > 0 && s.inv.veg > 0 && s.inv.rice > 0, JSON.stringify(s.inv));
});

// ---------- 食单 ----------

test('头一回做出来盖一个戳：亲手掌勺、小火慢煮都算；再做不重复', () => {
  const s = stock(at(6), 'lamb_soup', 9), log = record('term:new');
  assert.equal(T().count(s), 0);
  G.Cooking.wok(s, 'lamb_soup', 2, 1);
  assert.equal(s.terms.lamb_soup, 6);
  assert.deepEqual(log.map((e) => [e.p.id, e.p.nth, e.p.count]), [['lamb_soup', 6, 1]]);
  s.day = 7;
  G.Cooking.wok(s, 'lamb_soup', 2, 1);
  assert.equal(s.terms.lamb_soup, 6);
  assert.equal(log.length, 1);
  stock(s, 'laba_congee', 2);
  G.Cooking.enqueue(s, 'laba_congee', 1);
  G.Cooking.update(s, 60);
  assert.equal(s.terms.laba_congee, 7);
  assert.equal(T().count(s), 2);
});

test('平常的菜不盖戳；桂花蒸蟹秋天哪天做都算', () => {
  const s = at(22, { stove: 2 });
  Object.assign(s.inv, { crucian: 5, crab: 5, osmanthus: 5 });
  G.Cooking.wok(s, 'grilled_fish', 1, 1);
  assert.deepEqual(s.terms, {});
  G.Cooking.wok(s, 'osmanthus_crab', 1, 1);
  assert.equal(s.terms.osmanthus_crab, 22);
});

test('每盖满 4 个戳得一支签；24 个齐了送一架屏风', () => {
  const s = at(6), got = [], sent = record('decor:got');
  G.bus.on('term:new', (e) => got.push([e.count, e.lot, e.full]));
  T().list.forEach((id, i) => { s.day = 100 + 3 * i; T().cooked(s, id); });      // 隔开几天，免得签排着队
  assert.deepEqual(got.filter((g) => g[1]).map((g) => g[0]), [4, 8, 12, 16, 20, 24]);
  assert.equal(s.lots, 6);
  assert.deepEqual(got.filter((g) => g[2]).map((g) => g[0]), [24]);
  assert.deepEqual(sent.map((e) => e.p.id), ['term_screen']);
});

test('老存档：做过的直接盖戳，不补发签', () => {
  const s = at(20);
  Object.assign(s.stats.cooked, { osmanthus_crab: 3, qingtuan: 0, grilled_fish: 40 });
  delete s.terms;
  delete s.gate;
  const t = G.deserialize(JSON.stringify(s));
  assert.deepEqual(Object.keys(t.terms), ['osmanthus_crab']);
  assert.equal(t.lots, 2);
});

test('食单存进存档，读回来还在；坏掉的条目去掉', () => {
  const s = at(6);
  s.terms = { lamb_soup: 6, nothing: 3 };
  assert.deepEqual(G.deserialize(G.serialize(s)).terms, { lamb_soup: 6 });
});

// ---------- 面板要用的 ----------

test('食单上一格：做没做过、什么时候、离今天还有几天', () => {
  const s = at(6);
  s.terms.mushroom_rice = 5;
  const rows = T().rows(s);
  assert.equal(rows.length, 24);
  assert.deepEqual([rows[4].id, rows[4].done, rows[4].left], ['mushroom_rice', true, 23]);
  assert.deepEqual([rows[5].term, rows[5].done, rows[5].left], ['冬至', false, 0]);
  assert.equal(rows[6].left, 1);
  assert.equal(rows[0].left, 19);
  s.tale.from = 0;
  assert.equal(T().rows(s)[5].left, null, '故事没开始，不知道哪天');
});

// ---------- 别把旧东西弄乱 ----------

test('试菜：节气的料不摆出来，免得白费；自己种了地，用得上的才摆', () => {
  const s = at(6);
  Object.assign(s.inv, { lamb: 3, radish: 3, rice: 3, clam: 3, egg: 1 });
  assert.deepEqual(G.Lab.items(s).sort(), ['clam', 'rice']);
  assert.equal(G.Lab.left(s), 12, '没有地，地里的菜先不提');
  assert.equal(G.Lab.test(s, ['rice', 'clam']).id, 'clam_rice');
  G.Farm.start(s);
  assert.deepEqual(G.Lab.items(s).sort(), ['clam', 'egg', 'rice'], '鸡蛋配得成韭菜盒子');
  assert.equal(G.Lab.left(s), 11 + 8);
});

test('刚开的一局、醒来走走，还算空白档', () => {
  const s = fresh();
  G.Sim.init(s);
  for (let i = 0; i < 40; i++) G.Sim.update(0.05);
  assert.ok(G.isBlank(s));
});
