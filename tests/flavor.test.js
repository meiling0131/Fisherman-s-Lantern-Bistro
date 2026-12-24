'use strict';
// 改良菜：底味、加料、打分；外地客人吃得惯就多付钱；攒星的好处；镇上的分店。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const F = G.Flavor, AXES = Object.keys(G.TASTES), IDS = ['sand', 'snow'];
const plain = (o) => JSON.parse(JSON.stringify(o));

/** 去过月牙镇的一局，中午十二点。been 是去过的镇。 */
function begin(been = ['sand'], levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 3, storage: 5, road: 3 }, levels || {});
  s.day = 9;
  s.tale.from = 1;
  s.stats.served = 200;
  s.flags.wished = true;
  s.coins = 90000;
  s.wood = s.stone = 500;
  for (const id of been) s.towns[id].been = 1;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}
const run = (sec, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) G.Sim.update(dt); };
/** 直接记上几道三星菜，凑够 n 颗星。 */
function give(s, town, n) {
  const ids = G.RECIPE_ORDER.filter((id) => !G.RECIPES[id].town);
  for (let i = 0; n > 0; i++) { const k = Math.min(3, n); s.flavor[town][ids[i]] = { star: k, add: ['soy'] }; n -= k; }
}
const stock = (s, id, add, times = 1) => { const need = Object.assign({}, G.RECIPES[id].needs); for (const a of add || []) need[a] = (need[a] || 0) + 1; for (const it of Object.keys(need)) s.inv[it] = need[it] * times; };

// ---------- 味道 ----------

test('每道菜都有底味：五样，一样 0–3；辣的辣，甜点甜，糖醋的又甜又酸，汤是鲜甜的', () => {
  for (const id of G.RECIPE_ORDER) {
    const b = F.base(id);
    assert.deepEqual(Object.keys(b), AXES, id);
    for (const k of AXES) assert.ok(Number.isInteger(b[k]) && b[k] >= 0 && b[k] <= 3, `${id}.${k} = ${b[k]}`);
    assert.ok(AXES.some((k) => b[k] > 0), `${G.RECIPES[id].name}没有味道`);
  }
  for (const id of ['spicy_crab', 'spicy_shrimp', 'spicy_bass']) assert.ok(F.base(id).hot >= 1);
  for (const id of ['mooncake', 'tangyuan', 'osmanthus_cake']) { assert.ok(F.base(id).sweet >= 2); assert.equal(F.base(id).salt, 0); }
  assert.ok(F.base('sweet_carp').sweet >= 2 && F.base('sweet_carp').sour >= 1);
  assert.ok(F.base('clam_soup').sweet >= 1);
});

test('能加的十样料都是真东西：五味各有一样单料，一份一格；重料一份顶两份', () => {
  assert.deepEqual(Object.keys(F.ADDS).sort(), ['berry', 'butter', 'chili', 'cumin', 'ginger', 'scallion', 'soy', 'spice', 'sugar', 'vinegar']);
  assert.deepEqual(F.ONE, { salt: 'soy', sweet: 'sugar', sour: 'vinegar', hot: 'ginger', aroma: 'scallion' });
  for (const k of AXES) assert.deepEqual(F.ADDS[F.ONE[k]], { [k]: 1 }, `${G.TASTES[k]}得有一样只管这一味的`);
  for (const it of F.RICH) assert.equal(G.sum(F.ADDS[it]), 2, `${it} 一份顶两份`);
  assert.equal(F.RICH.length + 5, Object.keys(F.ADDS).length);
  for (const it of Object.keys(F.ADDS)) {
    assert.equal(G.ITEMS[it].kind, 'side');
    assert.ok(G.SHOP[it] > 0, `${it} 没有价钱`);
    for (const k of Object.keys(F.ADDS[it])) assert.ok(AXES.includes(k));
  }
  assert.equal(F.ADDS.cumin.aroma, 2);
  assert.equal(F.ADDS.chili.hot, 2);
  const a = F.mix('grilled_fish', []), b = F.mix('grilled_fish', ['cumin', 'soy']);
  assert.deepEqual(plain(a), plain(F.base('grilled_fish')));
  assert.equal(b.aroma - a.aroma, 2);
  assert.equal(b.salt - a.salt, 1);
});

test('同一样料能放好几份，最重五格；底味重了能少放，减到没有为止', () => {
  const b = F.base('grilled_fish');                                 // 咸 1 香 1
  assert.equal(F.mix('grilled_fish', ['soy', 'soy']).salt, b.salt + 2);
  assert.equal(F.mix('grilled_fish', Array(9).fill('soy')).salt, 5);
  assert.equal(F.mix('grilled_fish', [], { aroma: 1 }).aroma, 0);
  assert.equal(F.mix('grilled_fish', ['scallion'], { aroma: 1 }).aroma, 1);
  assert.equal(F.mix('grilled_fish', [], { aroma: 9 }).aroma, 0);
});

test('加一格、减一格：加的先把少放的补回来，再放单料；减的先把加的拿出来，单料先拿，再少放；到头了就不动', () => {
  const id = 'grilled_fish', at = (add, cut) => ({ add, cut: cut || {} });
  assert.deepEqual(plain(F.more(id, at([]), 'salt')), at(['soy']));
  assert.deepEqual(plain(F.more(id, at([], { salt: 1 }), 'salt')), at([]), '先补回来，不费料');
  assert.deepEqual(plain(F.less(id, at(['soy', 'cumin', 'scallion']), 'aroma')), at(['soy', 'cumin']), '单料先拿');
  assert.deepEqual(plain(F.less(id, at(['soy', 'cumin']), 'aroma')), at(['soy']));
  assert.deepEqual(plain(F.less(id, at([]), 'aroma')), at([], { aroma: 1 }));
  assert.equal(F.less(id, at([], { aroma: 1 }), 'aroma'), null, '已经一点都没有了');
  assert.equal(F.less(id, at([]), 'sweet'), null, '本来就不甜');
  assert.equal(F.more(id, at(['soy', 'soy', 'soy', 'soy']), 'salt'), null, '五格到顶');
});

test('打分：差 1 以内三星，差 3 以内两星，差 5 以内一星', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 9].map(F.score), [3, 3, 2, 2, 1, 1, 0, 0]);
  const t = G.TOWNS.sand.taste;
  assert.equal(F.gap('sand', t), 0);
  assert.equal(F.gap('sand', Object.assign({}, t, { hot: t.hot + 1, salt: t.salt - 1 })), 2);
});

test('每道菜在每个镇都配得出「正好」，一点不差；料备齐了都尝得成', () => {
  const s = begin(G.Town.IDS);
  let n = 0;
  G.Cooking.unlocked = ((old) => Object.assign(() => true, { old }))(G.Cooking.unlocked);
  try {
    for (const town of G.Town.IDS) for (const id of G.RECIPE_ORDER) {
      if (G.RECIPES[id].town === town) continue;
      const m = F.match(town, id);
      assert.equal(F.gap(town, F.mix(id, m.add, m.cut)), 0, `${G.TOWNS[town].name} ${G.RECIPES[id].name}`);
      s.inv = F.needs(id, m.add);
      assert.equal(F.why(s, town, id, m.add, m.cut), '', `${town} ${id}`);
      n++;
    }
  } finally { G.Cooking.unlocked = G.Cooking.unlocked.old; }
  assert.ok(n >= G.Town.IDS.length * 100, `一共数了 ${n} 道`);
});

test('照口味放：手上有重料、又正合适的先用重料，不合适、没有的用单料', () => {
  const s = begin();
  assert.deepEqual(plain(F.match('sand', 'grilled_fish')), { add: ['soy', 'ginger', 'ginger', 'scallion', 'scallion'], cut: {} });
  s.inv = { cumin: 1, chili: 3, butter: 5 };
  assert.deepEqual(plain(F.match('sand', 'grilled_fish', s)), { add: ['cumin', 'chili', 'soy'], cut: {} }, '酥油带甜，放不得');
  assert.deepEqual(plain(F.match('sand', 'clam_soup')).cut, { sweet: 1 }, '汤里那点甜，月牙镇不要');
});

// ---------- 没去过邻镇 ----------

test('没去过邻镇：一切照旧，不来外地客人，货郎不多摆东西，连随机数都不多用', () => {
  const s = begin([]);
  s.day = 3;                                                       // 这几天没有要用糖的节
  assert.equal(F.open(s), false);
  assert.deepEqual(F.towns(s), []);
  assert.equal(F.crowd(s), 1);
  G.setSeed(7); const a = G.random();
  G.setSeed(7); assert.equal(F.visitor(s), ''); assert.equal(G.random(), a);
  for (const it of ['soy', 'vinegar', 'sugar', 'ginger', 'scallion']) assert.ok(!G.Building.shopList(s).includes(it), it);
  assert.equal(F.why(s, 'sand', 'grilled_fish', ['soy']), '先坐车去一趟月牙镇');
});

test('去过一回，货郎就备着五味的单料：酱油、糖、醋、姜、葱', () => {
  const s = begin();
  for (const it of ['soy', 'sugar', 'vinegar', 'ginger', 'scallion']) assert.ok(G.Building.shopList(s).includes(it), it);
  assert.deepEqual(['ginger', 'scallion'].map((it) => [G.ITEMS[it].name, G.ITEMS[it].kind, G.SHOP[it] > 0]), [['姜', 'side', true], ['葱', 'side', true]]);
  assert.ok(!G.Building.shopList(s).includes('cumin'), '当地的料还得在当地买过才有');
});

// ---------- 请人尝尝 ----------

test('请人尝尝：用掉一份菜的料和加的料，当场打分，记下配方', () => {
  const s = begin();
  const add = ['cumin', 'chili', 'soy'];
  stock(s, 'grilled_fish', add, 2);
  const seen = record('flavor:trial'), had = s.inv.crucian;
  const r = F.trial(s, 'sand', 'grilled_fish', add);
  assert.equal(r.star, 3);
  assert.equal(r.gap, 0);
  assert.equal(r.was, 0);
  assert.ok(r.line);
  assert.equal(s.inv.crucian, had - 1);
  assert.equal(s.inv.cumin, 1);
  assert.deepEqual(plain(s.flavor.sand.grilled_fish), { star: 3, add });
  assert.equal(F.stars(s, 'sand', 'grilled_fish'), 3);
  assert.equal(F.total(s, 'sand'), 3);
  assert.equal(F.stars(s, 'snow', 'grilled_fish'), 0, '一个镇是一个镇的口味');
  assert.deepEqual(seen.map((q) => [q.p.id, q.p.star, q.p.fresh]), [['grilled_fish', 3, true]]);
});

test('只升不降：后来调砸了，配方还是原来那份', () => {
  const s = begin();
  stock(s, 'grilled_fish', ['cumin', 'chili', 'soy', 'sugar', 'vinegar'], 5);
  assert.equal(F.trial(s, 'sand', 'grilled_fish', ['cumin', 'chili']).star, 3);
  const r = F.trial(s, 'sand', 'grilled_fish', ['sugar', 'vinegar']);
  assert.ok(r.star < 3);
  assert.equal(r.was, 3);
  assert.deepEqual(plain(s.flavor.sand.grilled_fish), { star: 3, add: ['cumin', 'chili'] });
});

test('三星里头还有「正好」：差一点的三星，改到一点不差，方子换成新的，盖上印', () => {
  const s = begin(), id = 'grilled_fish';
  stock(s, id, ['cumin', 'chili', 'soy'], 4);
  assert.equal(F.trial(s, 'sand', id, ['cumin', 'chili']).exact, false);
  assert.equal(F.exact(s, 'sand', id), false);
  assert.equal(F.exacts(s, 'sand'), 0);
  const seen = record('flavor:trial'), r = F.trial(s, 'sand', id, ['cumin', 'chili', 'soy']);
  assert.deepEqual([r.star, r.was, r.exact, r.stamp], [3, 3, true, true]);
  assert.equal(seen[0].p.stamp, true);
  assert.deepEqual(plain(s.flavor.sand[id]), { star: 3, add: ['cumin', 'chili', 'soy'] });
  assert.equal(F.exact(s, 'sand', id), true);
  assert.equal(F.exacts(s, 'sand'), 1);
  assert.equal(F.trial(s, 'sand', id, ['cumin', 'chili', 'soy']).stamp, false, '印只盖一回');
  F.trial(s, 'sand', id, ['cumin', 'chili']);
  assert.equal(F.exact(s, 'sand', id), true, '后来调砸了，方子还是正好那份');
});

test('少放也记进方子：月牙镇的蛤蜊汤把甜去掉，差 0', () => {
  const s = begin(), m = F.match('sand', 'clam_soup');
  stock(s, 'clam_soup', m.add);
  const r = F.trial(s, 'sand', 'clam_soup', m.add, m.cut);
  assert.deepEqual([r.star, r.gap, r.exact], [3, 0, true]);
  assert.deepEqual(plain(s.flavor.sand.clam_soup), { star: 3, add: m.add, cut: { sweet: 1 } });
  assert.deepEqual(plain(G.deserialize(G.serialize(s)).flavor.sand.clam_soup), { star: 3, add: m.add, cut: { sweet: 1 } });
});

test('原样端上去也能请人尝：什么都不加，照底味打分', () => {
  const s = begin();
  stock(s, 'grilled_fish', []);
  const r = F.trial(s, 'sand', 'grilled_fish', []);
  assert.equal(r.gap, F.gap('sand', F.base('grilled_fish')));
  assert.equal(s.inv.crucian || 0, 0, '照样用掉一份料');
});

test('摸透一处的口味：五样都打听到，再拼准三道，就能照口味一把放好', () => {
  const s = begin(), sure = (n) => { let k = 0; for (const id of G.RECIPE_ORDER) { if (k >= n || G.RECIPES[id].town) continue; const m = F.match('sand', id); s.flavor.sand[id] = { star: 3, add: m.add, cut: m.cut }; k++; } };
  assert.deepEqual(F.hand(s, 'sand'), { ok: false, heard: 0, exact: 0, need: F.SURE });
  sure(3);
  assert.equal(F.hand(s, 'sand').ok, false, '口味还没问全');
  for (const k of AXES) s.towns.sand.heard[k] = 1;
  assert.deepEqual(F.hand(s, 'sand'), { ok: true, heard: 5, exact: 3, need: 3 });
  s.flavor.sand = {};
  sure(2);
  assert.equal(F.hand(s, 'sand').ok, false);
  assert.equal(F.hand(s, 'snow').ok, false, '一个镇是一个镇的');
});

test('料不够、放过头、不会做、当地菜：都不能尝，什么也不动', () => {
  const s = begin();
  const same = (id, add) => { const before = plain(s); assert.ok(F.why(s, 'sand', id, add), id + add); assert.equal(F.trial(s, 'sand', id, add), null); assert.deepEqual(plain(s), before); };
  same('grilled_fish', ['soy']);                                   // 手上什么都没有
  stock(s, 'grilled_fish', ['soy', 'sugar', 'vinegar', 'spice']);
  s.coins = 0;
  same('grilled_fish', ['soy', 'soy']);                            // 只有一份酱油，也没钱买
  s.inv.soy = 9;
  same('grilled_fish', ['soy', 'soy', 'soy', 'soy', 'soy']);       // 过了五格，白放
  assert.equal(F.why(s, 'sand', 'grilled_fish', ['soy', 'soy', 'soy', 'soy']), '');
  assert.ok(F.why(s, 'sand', 'grilled_fish', [], { sweet: 1 }), '本来就没有的减不了');
  assert.ok(F.why(s, 'sand', 'grilled_fish', [], { salt: 2 }));
  assert.ok(F.why(s, 'sand', 'grilled_fish', [], { rock: 1 }));
  same('grilled_fish', ['veg']);
  same('grilled_fish', ['cumin']);                                 // 没有孜然
  same('crucian_soup', ['soy']);                                   // 还没学会
  s.known.cumin_loach = 1;
  stock(s, 'cumin_loach', ['soy']);
  same('cumin_loach', ['soy']);                                    // 人家自己的菜，不用改
  assert.equal(F.stars(s, 'sand', 'cumin_loach'), 3, '当地菜本来就合口味');
  assert.equal(F.total(s, 'sand'), 0, '不算在攒的星里');
});

test('菜的料和加的料是同一样：两份都要有', () => {
  const s = begin();
  s.inv = { crab: 1, spice: 1 };
  s.coins = 0;
  assert.ok(F.why(s, 'sand', 'spicy_crab', ['spice']));
  s.inv.spice = 2;
  assert.equal(F.why(s, 'sand', 'spicy_crab', ['spice']), '');
  F.trial(s, 'sand', 'spicy_crab', ['spice']);
  assert.equal(s.inv.spice, 0);
});

test('缺的加料，请人尝的时候货郎一并补上：先算得出多少钱；货郎不卖的、钱不够的说清楚，什么也不动', () => {
  const s = begin(), id = 'grilled_fish', add = ['soy', 'soy', 'ginger'], P = G.Building.price;
  stock(s, id, ['soy']);
  s.coins = 100;
  assert.deepEqual(plain(F.short(s, id, add)), { buy: { soy: 1, ginger: 1 }, cost: P(s, 'soy') + P(s, 'ginger') });
  assert.deepEqual(plain(F.short(s, id, ['soy'])), { buy: {}, cost: 0 });
  assert.equal(F.why(s, 'sand', id, add), '');
  const left = 100 - F.short(s, id, add).cost;
  assert.ok(F.trial(s, 'sand', id, add));
  assert.equal(s.coins, left);
  assert.deepEqual([s.inv.soy, s.inv.ginger, s.inv.crucian], [0, 0, 0]);
  stock(s, id, []);
  const before = plain(s);
  assert.match(F.why(s, 'sand', id, ['cumin']), /孜然.*月牙镇/);
  assert.equal(F.trial(s, 'sand', id, ['cumin']), null);
  assert.deepEqual(plain(s), before);
  s.coins = 3;
  assert.equal(F.why(s, 'sand', id, ['soy']), '金币不够');
  assert.equal(F.trial(s, 'sand', id, ['soy']), null);
  assert.equal(s.coins, 3);
});

test('尝的人说得出差在哪：少了说再加点，多了说太重，底子不合的劝换一道', () => {
  const at = (o) => Object.assign({ salt: 2, sweet: 0, sour: 0, hot: 2, aroma: 3 }, o);
  assert.match(F.remark('sand', at({ aroma: 1 })), /香/);
  assert.match(F.remark('sand', at({ hot: 0 })), /辣/);
  assert.match(F.remark('sand', at({ hot: 5 })), /太辣/);
  assert.match(F.remark('sand', at({ sweet: 3 })), /太甜/);
  assert.match(F.remark('sand', at({ salt: 0, sweet: 0 })), /淡|咸/);
  assert.notEqual(F.remark('sand', at({})), F.remark('sand', at({ aroma: 1 })));
  for (const town of IDS) for (const k of AXES) for (const d of [-2, 2]) {
    const t = Object.assign({}, G.TOWNS[town].taste); t[k] = Math.max(0, t[k] + d);
    if (F.gap(town, t)) assert.ok(F.remark(town, t).length >= 4);
  }
});

// ---------- 外地客人 ----------

test('外地客人：星越多来得越多，有个封顶；没去过的镇不来人', () => {
  const s = begin(['sand', 'snow']);
  const count = () => { G.setSeed(3); const n = { sand: 0, snow: 0, '': 0 }; for (let i = 0; i < 4000; i++) n[F.visitor(s)]++; return n; };
  const a = count();
  assert.ok(a.sand > 100 && a.snow > 100 && a[''] > 3300, JSON.stringify(a));
  give(s, 'sand', 15);
  const b = count();
  assert.ok(b.sand > a.sand * 1.8 && Math.abs(b.snow - a.snow) < 90, JSON.stringify(b));
  give(s, 'sand', 60); give(s, 'snow', 60);
  const c = count();
  assert.ok((c.sand + c.snow) / 4000 < 0.32, JSON.stringify(c));
  s.towns.snow.been = 0;
  assert.equal(count().snow, 0);
});

test('外地客人偏爱改良过的菜；吃得惯按星多付，吃不惯照价付钱，不扣口碑', () => {
  const eat = (star) => {
    const s = begin();
    s.dishes = { grilled_fish: 5 };
    s.rep = 50;
    if (star) s.flavor.sand.grilled_fish = { star, add: ['soy'] };
    s.open = true;
    const seen = record('flavor:ate', 'coins');
    const c = G.Restaurant.spawn('traveler', { town: 'sand', ask: 'grilled_fish', from: { x: 24, y: 22 } });
    assert.equal(c.town, 'sand');
    G.Restaurant.arrivalRate = () => 0;
    for (let i = 0; i < 40 && c.state !== 'wait'; i++) run(0.5);
    run(0.2);
    for (let i = 0; i < 80 && !seen.some((q) => q.evt === 'coins'); i++) { if (!c.server && c.state === 'wait') G.Sim.order(c); run(0.5); }
    const pay = seen.find((q) => q.evt === 'coins'), ate = seen.find((q) => q.evt === 'flavor:ate');
    assert.ok(pay && ate, '没吃成');
    assert.equal(ate.p.star, star);
    assert.equal(ate.p.town, 'sand');
    assert.ok(s.rep >= 50);
    return { extra: ate.p.extra, price: G.menuPrice(s, 'grilled_fish'), abroad: s.stats.abroad };
  };
  const rate = G.Restaurant.arrivalRate;
  try {
    const none = eat(0), one = eat(1), three = eat(3);
    assert.equal(none.extra, 0);
    assert.equal(one.extra, Math.round(one.price * F.TIP));
    assert.equal(three.extra, Math.round(three.price * F.TIP * 3));
    assert.equal(none.abroad, 0);
    assert.equal(three.abroad, 1);
  } finally { G.Restaurant.arrivalRate = rate; }
});

test('点菜的时候，外地客人更想点改良过的那道', () => {
  const s = begin();
  s.inv = { crucian: 9, shrimp: 9, clam: 9, crab: 9 };
  s.open = true;
  const pick = (town) => { G.setSeed(11); let n = 0; for (let i = 0; i < 400; i++) if (G.Orders.choose(s, { town, mood: '' }).want === 'clam_soup') n++; return n; };
  const before = pick('sand');
  s.flavor.sand.clam_soup = { star: 2, add: ['soy'] };
  assert.ok(pick('sand') > before * 1.6, `${before} → ${pick('sand')}`);
  assert.equal(pick(''), before, '本地客人不受影响');
});

// ---------- 攒星 ----------

test('攒够 3 星，那边来的人多，店里也热闹一成；两个镇各算各的', () => {
  const s = begin(['sand', 'snow']);
  assert.equal(F.crowd(s), 1);
  const rate = G.Restaurant.arrivalRate(s, 12);
  give(s, 'sand', 2);
  assert.equal(F.crowd(s), 1);
  give(s, 'sand', 3);
  assert.ok(Math.abs(F.crowd(s) - 1.1) < 1e-9);
  assert.ok(Math.abs(G.Restaurant.arrivalRate(s, 12) - rate * 1.1) < 1e-6 * rate + 1e-9);
  give(s, 'snow', 3);
  assert.ok(F.crowd(s) > 1.19);
});

test('下一个奖：3 星、8 星、15 星，再往后没有了', () => {
  const s = begin();
  const at = () => { const n = F.next(s, 'sand'); return n && [n.at, n.left]; };
  assert.deepEqual(at(), [3, 3]);
  give(s, 'sand', 5); assert.deepEqual(at(), [8, 3]);
  give(s, 'sand', 8); assert.deepEqual(at(), [15, 7]);
  give(s, 'sand', 15); assert.equal(at(), null);
  for (const m of F.GOALS) assert.ok(m.text);
});

test('刚好跨过一道槛，尝菜的结果里会说', () => {
  const s = begin();
  stock(s, 'grilled_fish', ['cumin', 'chili'], 2);
  assert.equal(F.trial(s, 'sand', 'grilled_fish', ['cumin', 'chili']).goal.at, 3);
  assert.equal(F.trial(s, 'sand', 'grilled_fish', ['cumin', 'chili']).goal, null);
});

test('攒够 8 星，掌勺的再教一道压箱底的当地菜', () => {
  for (const town of IDS) {
    const s = begin(IDS), t = G.TOWNS[town];
    assert.ok(G.RECIPES[t.second.dish].town === town && G.RECIPES[t.second.dish].price > G.RECIPES[t.dish].price);
    assert.ok(G.Town.go(town));
    assert.equal(G.Town.lesson(s).dish, t.dish);
    s.known[t.dish] = 1;
    assert.equal(G.Town.lesson(s).dish, t.second.dish);
    assert.equal(G.Town.learn(s), 'lack');
    give(s, town, 8);
    const seen = record('recipe:found');
    assert.equal(G.Town.learn(s), 'ok');
    assert.ok(s.known[t.second.dish]);
    assert.deepEqual(seen.map((q) => q.p.id), [t.second.dish]);
    assert.equal(G.Town.lesson(s), null);
    assert.equal(G.Town.learn(s), 'known');
  }
});

// ---------- 分店 ----------

test('分店：15 星、钱和料都够，在镇上才能盘下来', () => {
  const s = begin();
  give(s, 'sand', 15);
  assert.ok(F.branchWhy(s, 'sand'), '得去镇上办');
  assert.ok(G.Town.go('sand'));
  assert.equal(F.branchWhy(s, 'sand'), '');
  s.coins = 10;
  assert.ok(F.branchWhy(s, 'sand'));
  assert.equal(F.openBranch(s, 'sand'), false);
  s.coins = 90000;
  const seen = record('branch:open'), coins = s.coins;
  assert.equal(F.openBranch(s, 'sand'), true);
  assert.equal(s.coins, coins - F.BRANCH.cost.coins);
  assert.equal(s.branch.sand, 9, '记着哪天开的');
  assert.deepEqual(seen.map((q) => q.p.town), ['sand']);
  assert.equal(F.openBranch(s, 'sand'), false, '开过了');
  const shop = G.map.objects.find((o) => o.act === 'branch');
  assert.equal(shop.open, true, '眼前那间铺子当场换样子');
  assert.equal(G.TownMap.build('sand', s).objects.find((o) => o.act === 'branch').open, true);
  assert.equal(G.TownMap.build('sand', fresh()).objects.find((o) => o.act === 'branch').open, false);
});

test('分店每天早上送账来：一颗星一份钱，再捎几条当地的鱼、几样当地的料；鱼篓满了照样装得下', () => {
  const s = begin();
  give(s, 'sand', 16);
  s.branch.sand = 8;
  const due = 16 * F.BRANCH.per, coins = s.coins, cap = G.fishCap(s);
  s.inv = { crucian: cap };
  G.Sim.sleep();
  const after = s.coins;
  G.Sim.nextDay();
  assert.equal(s.coins, after + due);
  assert.deepEqual(plain(s.daily.branch), { sand: due });
  assert.equal(s.inv.loach, F.BRANCH.fish);
  assert.equal(s.inv.cumin, F.BRANCH.goods);
  assert.equal(s.inv.chili, F.BRANCH.goods);
  assert.equal(s.inv.char, undefined);
  assert.ok(coins > 0);
});

test('日结界面上存的档，分店的账不会漏，也不会算两遍', () => {
  const s = begin();
  give(s, 'sand', 15);
  s.branch.sand = 8;
  G.Sim.sleep();
  const snap = G.Sim.snapshot(), had = s.coins;
  assert.equal(snap.coins, had + 15 * F.BRANCH.per);
  G.Sim.nextDay();
  assert.equal(s.coins, snap.coins);
});

// ---------- 客栈 ----------

test('外地来的住客多付两成房钱，留言说得出是哪儿来的', () => {
  const pay = (town) => {
    const s = begin(['sand', 'snow'], { inn: 3 });
    s.clock = 6.2;
    s.inn.rooms[0] = Object.assign(s.inn.rooms[0], { st: 'in', seed: 5, town, ask: '', happy: 0 });
    G.Inn.init(G.map, s);
    const seen = record('inn:pay');
    for (let i = 0; i < 200 && !seen.length; i++) run(0.5);
    return seen[0].p;
  };
  const home = pay(''), sand = pay('sand'), snow = pay('snow');
  assert.equal(sand.coins, Math.round(home.coins * 1.2));
  assert.equal(snow.coins, sand.coins);
  assert.notEqual(sand.text, home.text);
});

test('改良过的菜越合口味，来投宿的外地人越多', () => {
  const s = begin(['sand']);
  const count = (k) => { G.setSeed(5); let n = 0; for (let i = 0; i < 3000; i++) if (F.visitor(s, k)) n++; return n; };
  assert.ok(count(2) > count(1) * 1.6);
});

// ---------- 存档 ----------

test('分店：头六十颗星一颗 200，往后一颗 40；老存档已经挣到的不少一文', () => {
  const s = begin();
  s.branch.sand = 5;
  give(s, 'sand', 60);
  assert.equal(F.income(s, 'sand'), 12000);
  assert.equal(F.per(s, 'sand'), 40, '下一颗星多挣多少');
  give(s, 'sand', 90);
  assert.equal(F.income(s, 'sand'), 12000 + 30 * 40);
  const old = plain(s);
  delete old.full;                                                  // 2.3 以前存的：那时候一颗星都是 200
  const back = G.deserialize(JSON.stringify(old));
  assert.equal(F.income(back, 'sand'), 90 * 200);
  assert.equal(back.full.snow, 60);
  assert.equal(F.income(G.deserialize(G.serialize(back)), 'sand'), 90 * 200, '再存再读，还是那个数');
  assert.equal(F.income(G.deserialize(G.serialize(s)), 'sand'), 13200, '新存档照新规矩');
});

test('存档：读得回来；旧存档补上空的；坏掉的条目收拾干净', () => {
  const s = begin();
  s.flavor.sand.grilled_fish = { star: 2, add: ['soy', 'cumin'] };
  s.branch.sand = 7;
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(plain(back.flavor.sand), { grilled_fish: { star: 2, add: ['soy', 'cumin'] } });
  assert.equal(back.branch.sand, 7);
  const old = plain(G.newState()), none = Object.fromEntries(G.Town.IDS.map((id) => [id, {}]));
  delete old.flavor; delete old.branch;
  assert.deepEqual(plain(G.deserialize(JSON.stringify(old)).flavor), none);
  const bad = plain(G.newState());
  bad.flavor = { sand: { grilled_fish: { star: 99, add: 'x', cut: 7 }, nothing: { star: 3, add: [] }, clam_soup: null, carp_soup: { star: 1.5, add: ['soy', 'rock', 'soy'], cut: { sweet: 40, rock: 1, salt: -3, hot: 'x' } } }, snow: 4 };
  bad.full = { sand: 'x', snow: -4 };
  const ok = G.deserialize(JSON.stringify(bad));
  assert.deepEqual(plain(ok.flavor), { ...none, sand: { grilled_fish: { star: 3, add: [] }, carp_soup: { star: 1, add: ['soy', 'soy'], cut: { sweet: F.base('carp_soup').sweet } } } });
  assert.deepEqual([ok.full.sand, ok.full.snow], [60, 60]);
  assert.ok(G.isBlank(G.newState()));
  assert.equal(G.isBlank(s), false);
});

// ---------- 地方一多 ----------

test('去的地方多了，外地客人合起来也不过四成半：各处匀着来；只去过老的两处，一点不变', () => {
  const { sampleTown } = require('./helpers'), more = ['east1', 'east2', 'east3'];
  for (const id of more) G.Town.add(id, sampleTown({ name: id, games: {} }));
  try {
    const s = begin(IDS), all = () => G.sum(G.Town.IDS.map((id) => F.share(s, id)));
    for (const id of IDS) give(s, id, 60);
    const two = IDS.map((id) => F.share(s, id));
    assert.deepEqual(two, [0.125, 0.125]);
    for (const id of more) { s.towns[id].been = 1; give(s, id, 60); }
    assert.ok(Math.abs(all() - 0.45) < 1e-9, `合起来 ${all()}`);
    assert.ok(F.share(s, 'sand') > 0.08 && Math.abs(F.share(s, 'sand') - F.share(s, 'east3')) < 1e-9);
    G.setSeed(5); let home = 0;
    for (let i = 0; i < 3000; i++) if (!F.visitor(s)) home++;
    assert.ok(home / 3000 > 0.52, `自家街坊占 ${home / 3000}`);
  } finally { for (const id of more) { G.Town.IDS.pop(); delete G.TOWNS[id]; } }
});

test('名声传开：头两处各多一成客人，往后每处半成；分店头两间一颗星 200，后开的几间一半', () => {
  const { sampleTown } = require('./helpers'), more = ['west1', 'west2'];
  for (const id of more) G.Town.add(id, sampleTown({ name: id, games: {} }));
  try {
    const s = begin([...IDS, ...more]), text = (id) => F.next(s, id).text;
    assert.match(text('sand'), /一成/);
    for (const id of IDS) give(s, id, 3);
    assert.ok(Math.abs(F.crowd(s) - 1.2) < 1e-9);
    assert.match(text('west1').replace('掌勺', ''), /半成/);
    for (const id of more) give(s, id, 3);
    assert.ok(Math.abs(F.crowd(s) - 1.3) < 1e-9);
    s.branch.west1 = 5; s.branch.snow = 7; s.branch.sand = 8; s.branch.west2 = 8;
    assert.deepEqual(['west1', 'snow', 'sand', 'west2'].map((id) => F.per(s, id)), [200, 200, 100, 100], '看哪间先开');
    assert.equal(F.income(s, 'sand'), 300);
    s.branch = { sand: 0, snow: 4, west1: 0, west2: 0 };
    assert.deepEqual(['snow', 'sand'].map((id) => F.per(s, id)), [200, 200], '没开的，按现在开算');
    s.branch.sand = 6;
    assert.equal(F.per(s, 'west1'), 100);
  } finally { for (const id of more) { G.Town.IDS.pop(); delete G.TOWNS[id]; } }
});
