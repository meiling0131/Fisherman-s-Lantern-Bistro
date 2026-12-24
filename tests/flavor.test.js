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

test('能加的八样料都是真东西，各长各的味道；当地的料比平常的重', () => {
  assert.deepEqual(Object.keys(F.ADDS).sort(), ['berry', 'butter', 'chili', 'cumin', 'soy', 'spice', 'sugar', 'vinegar']);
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

test('打分：差 1 以内三星，差 3 以内两星，差 5 以内一星', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 9].map(F.score), [3, 3, 2, 2, 1, 1, 0, 0]);
  const t = G.TOWNS.sand.taste;
  assert.equal(F.gap('sand', t), 0);
  assert.equal(F.gap('sand', Object.assign({}, t, { hot: t.hot + 1, salt: t.salt - 1 })), 2);
});

test('每道菜在每个镇都调得出名堂；月牙镇吃不惯汤和甜点，云顶镇大多调得到三星', () => {
  const top = {};
  for (const town of IDS) {
    top[town] = { 1: 0, 2: 0, 3: 0 };
    for (const id of G.RECIPE_ORDER) {
      const b = F.best(town, id);
      assert.ok(b.star >= 1 && b.add.length >= 1 && b.add.length <= F.MAX, `${town} ${id}`);
      assert.equal(new Set(b.add).size, b.add.length, '一样料只放一份');
      assert.equal(F.score(F.gap(town, F.mix(id, b.add))), b.star);
      top[town][b.star]++;
    }
  }
  assert.ok(top.sand[3] >= 20 && top.sand[2] >= 12, JSON.stringify(top.sand));
  assert.ok(top.snow[3] >= 35, JSON.stringify(top.snow));
  assert.equal(F.best('sand', 'clam_soup').star, 2);
  assert.equal(F.best('snow', 'clam_soup').star, 3);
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

test('料不够、没加料、加多了、不会做、当地菜：都不能尝，什么也不动', () => {
  const s = begin();
  const same = (id, add) => { const before = plain(s); assert.ok(F.why(s, 'sand', id, add), id + add); assert.equal(F.trial(s, 'sand', id, add), null); assert.deepEqual(plain(s), before); };
  same('grilled_fish', ['soy']);                                   // 手上什么都没有
  stock(s, 'grilled_fish', ['soy', 'sugar', 'vinegar', 'spice']);
  same('grilled_fish', []);
  same('grilled_fish', ['soy', 'sugar', 'vinegar', 'spice']);
  same('grilled_fish', ['soy', 'soy']);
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
  assert.ok(F.why(s, 'sand', 'spicy_crab', ['spice']));
  s.inv.spice = 2;
  assert.equal(F.why(s, 'sand', 'spicy_crab', ['spice']), '');
  F.trial(s, 'sand', 'spicy_crab', ['spice']);
  assert.equal(s.inv.spice, 0);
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
  const s = begin();
  stock(s, 'clam_soup', ['soy', 'spice', 'cumin']);
  const r = F.trial(s, 'sand', 'clam_soup', ['soy', 'spice', 'cumin']);
  assert.equal(r.star, 2);
  assert.equal(r.top, true, '这道菜在这儿最多就这样了');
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
  bad.flavor = { sand: { grilled_fish: { star: 99, add: 'x' }, nothing: { star: 3, add: [] }, clam_soup: null, carp_soup: { star: 1.5, add: ['soy', 'rock'] } }, snow: 4 };
  const ok = G.deserialize(JSON.stringify(bad));
  assert.deepEqual(plain(ok.flavor), { ...none, sand: { grilled_fish: { star: 3, add: [] }, carp_soup: { star: 1, add: ['soy'] } } });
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
