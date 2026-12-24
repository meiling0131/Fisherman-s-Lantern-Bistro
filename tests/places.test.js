'use strict';
// 添一处地方：照 G.Town.add 登记一回，地图、存档、口味、驿站、路上的话就都认得它。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, sampleTown } = require('./helpers');

const T = 16, ALL = G.Town.IDS.slice(), OLD = ALL.filter((id) => !G.TOWNS[id].open);      // OLD：不用等故事放行的
G.Town.add('test', sampleTown());

function begin() {
  const s = fresh();
  Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 3, road: 3 });
  s.day = 9; s.tale.from = 1; s.side.free = 1; s.coins = 5000;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}

test('登记过的排在老地方后头；跑道小游戏一并认得，记着是哪处的', () => {
  assert.deepEqual(G.Town.IDS, ALL.concat('test'));
  assert.equal(G.GAMES.hop.town, 'test');
  assert.ok(G.Play.IDS.includes('hop'));
  assert.equal(G.GAMES.camel.town, 'sand');
  assert.equal(G.GAMES.sled.town, 'snow');
  assert.deepEqual(G.Play.IDS.slice(0, 3), ['toss', 'scoop', 'crab']);
});

test('新开的局和老存档里都有它的位子：去过几回、改良过的菜、分店', () => {
  const s = fresh();
  assert.equal(s.towns.test.been, 0);
  assert.deepEqual(s.flavor.test, {});
  assert.equal(s.branch.test, 0);
  assert.ok(G.isBlank(s));
  const old = JSON.parse(G.serialize(s));
  for (const k of ['towns', 'flavor', 'branch']) delete old[k].test;
  old.towns.sand.been = 3;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual(back.towns.test, s.towns.test);
  assert.deepEqual([back.flavor.test, back.branch.test, back.towns.sand.been], [{}, 0, 3]);
});

test('地图多大由它自己说；树、石头、灯、站位都照它写的来', () => {
  const s = fresh(), map = G.TownMap.build('test', s);
  assert.deepEqual([map.w, map.h, map.town], [44, 28, 'test']);
  assert.deepEqual(map.spots.start, { x: 3, y: 11 });
  assert.equal(map.objects.filter((o) => o.kind === 'palm').length, 1);
  assert.equal(map.objects.filter((o) => o.kind === 'boulder').length, 2);
  assert.equal(map.lights.length, 2, '自己写的一盏，灯柱一盏');
  assert.deepEqual([map.zoneTiles.pool.length, map.zoneTiles.pool_deep.length], [14, 4]);
  assert.deepEqual(map.strung.map((l) => l.foot), [8 * T - 0.5, 8 * T - 0.5]);
});

test('走不上去的坡挡路，可不是远景；水渠蹚得过去、没有鱼；搭了板的踩着不湿脚', () => {
  const map = G.TownMap.build('test', fresh()), at = (x) => 24 * map.w + x, M = G.Map;
  assert.deepEqual([M.walkable(map, 34, 24), map.far[at(34)]], [false, 0]);
  for (const x of [35, 36, 38]) assert.deepEqual([M.walkable(map, x, 24), M.isShallow(map, x, 24), map.zone[at(x)]], [true, true, 0]);
  assert.deepEqual([M.walkable(map, 37, 24), M.isShallow(map, 37, 24), map.deck[at(37)]], [true, false, 1]);
});

test('灯也能等那一片开了才点', () => {
  G.Town.add('dim', sampleTown({ name: '暗处', games: {}, out: { areas: { lit: '亮处' } }, map: { lights: [[5, 5, 30, 0], [9, 9, 30, 0, 'lit']] } }));
  const s = fresh();
  assert.equal(G.TownMap.build('dim', s).lights.length, 2);
  s.towns.dim.open.lit = 1;
  assert.equal(G.TownMap.build('dim', s).lights.length, 3);
  G.Town.IDS.pop(); delete G.TOWNS.dim;
});

test('水分浅的、深的，各有各的鱼；别处的鱼、村里的鱼都不来', () => {
  const s = begin(), saved = G.FISH.crucian.zones;
  assert.deepEqual(G.ZONE_NAMES.slice(-2), ['pool', 'pool_deep']);
  G.Town.go('snow');
  assert.ok(G.fish.length && G.fish.every((f) => f.sp === 'char'), [...new Set(G.fish.map((f) => f.sp))].join());
  assert.equal(G.FISH.crucian.zones, saved);
});

test('驿站有车去，路上走它自己写的那么久；回来也是', () => {
  const s = begin(), log = record('town:arrive');
  s.buildings.road = 1;
  assert.match(G.Town.why(s, 'test'), /纸上/);
  s.buildings.road = 2;
  assert.equal(G.Town.go('test'), true);
  assert.equal(log[0].p.id, 'test');
  assert.ok(Math.abs(s.clock - 13) < 0.02, `单程一个钟头，现在 ${s.clock}`);
  assert.equal(G.Town.name(G.Town.at), '试一镇');
  assert.ok(G.fish.every((f) => f.sp === 'loach') && G.fish.length > 2);
  assert.match(G.Sim.guide().label, /口味 0\/5/);
  G.Town.back();
  assert.ok(Math.abs(s.clock - 14) < 0.02);
  assert.equal(s.towns.test.been, 1);
});

test('路上看见的、住客留的条子，用它自己写的话', () => {
  const s = begin();
  s.towns.test.been = 1;
  assert.equal(G.Story.scene('ride', s, { id: 'test' })[0].text, '去。');
  assert.equal(G.Story.scene('ride', s, { id: 'test', back: true })[0].text, '回。');
});

test('衣裳要先去过哪儿，说的是那处的名字', () => {
  const s = begin();
  assert.equal(G.Bazaar.whyNot(s, 'desert'), '先去一趟月牙镇');
  assert.equal(G.Bazaar.whyNot(s, 'fur'), '先去一趟云顶镇');
  s.towns.sand.been = 1;
  assert.equal(G.Bazaar.whyNot(s, 'desert'), '');
});

// ---------- 故事放行的、坐船去的、有人陪着去的 ----------

/** 临时添一处，做完撤掉。 */
function extra(id, more, fn) { G.Town.add(id, sampleTown(Object.assign({ games: {} }, more))); try { fn(); } finally { G.Town.IDS.pop(); delete G.TOWNS[id]; } }

test('写了 open 的，故事放行以前哪儿也不提：去不了、不列、那儿的料鱼菜也不说；放行了才冒出来，去过的一直算', () => {
  extra('hid', { name: '藏着的地方', goods: { pear: 9 }, open: (s) => s.tale.home > 0 }, () => {
    const s = begin();
    assert.deepEqual(G.Town.list(s), OLD.concat('test'));
    assert.match(G.Town.why(s, 'hid'), /没听/);
    s.buildings.road = 0;
    assert.match(G.Town.why(s, 'hid'), /没听/, '排在修路前头');
    s.buildings.road = 3;
    assert.equal(G.Town.go('hid'), false);
    assert.equal(G.Town.from(s, 'pear'), null);
    assert.equal(G.Town.unheard(s, { town: 'hid' }), true);
    assert.deepEqual([{ town: 'sand' }, { town: 'sea' }, {}].map((d) => G.Town.unheard(s, d)), [false, false, false]);
    s.tale.home = 8;
    assert.deepEqual(G.Town.list(s).slice(-1), ['hid']);
    assert.deepEqual(G.Town.from(s, 'pear'), { id: 'hid', how: '买' });
    assert.equal(G.Town.go('hid'), true);
    G.Town.back();
    s.tale.home = 0;
    assert.equal(G.Town.known(s, 'hid'), true, '去过了，故事怎么变都还在');
  });
});

test('坐船去的：话里说船，渡口也出发得了，回来停在渡口；坐车的照旧停在驿站', () => {
  extra('isle', { name: '水边', road: 0, by: 'boat' }, () => {
    const s = begin(), sign = () => G.map.objects.find((o) => o.kind === 'dock'), ship = () => G.map.objects.find((o) => o.kind === 'boat'), open = record('ui:open'), near = (o) => G.Map.standTile(G.map, o, G.player.x, G.player.y);
    assert.deepEqual([G.Town.by('isle').go, G.Town.by('sand').go, G.TOWNS.sand.by], ['坐船', '坐车', 'cart']);
    s.clock = 21.6;
    assert.match(G.Town.why(s, 'isle'), /船家睡了/);
    assert.match(G.Town.why(s, 'sand'), /车夫睡了/);
    s.clock = 12;
    const at = near(sign());
    G.Actor.place(G.player, at.x, at.y);
    G.Sim.visit(sign());
    for (let i = 0; i < 30; i++) G.Sim.update(1 / 30);
    assert.deepEqual(open.map((e) => [e.p.panel, e.p.by]), [['station', 'boat']]);
    if (ship()) { G.Sim.visit(ship()); for (let i = 0; i < 90; i++) G.Sim.update(1 / 30); assert.equal(open[1].p.panel, 'boat', '货船还是货船'); }
    G.Town.go('isle');
    G.Town.back();
    assert.ok(G.dist(G.player.x, G.player.y, sign().x * T + 8, sign().y * T + 8) < 30, '停在渡口');
    G.customers.length = 0;
    assert.equal(G.Town.go('sand'), true, G.Town.why(s, 'sand'));
    G.Town.back();
    const st = G.map.objects.find((o) => o.act === 'station');
    assert.ok(G.dist(G.player.x, G.player.y, st.stands[0].x * T + 8, st.stands[0].y * T + 8) < 2);
  });
  const s = begin(), open = record('ui:open');
  assert.equal(G.Town.ferry(s), false, '没有坐船去的地方，渡口的牌子照旧只说货船');
  G.Sim.visit(G.map.objects.find((o) => o.kind === 'dock'));
  for (let i = 0; i < 900 && G.player.intent; i++) G.Sim.update(1 / 30);
  assert.ok(!open.some((e) => e.p.panel === 'station'));
});

test('写了 mate 的，阿舟跟着去：隔两三格走她走过的路，她停他也停；点他说他自己的话；人不在家，就不在门口点灯', () => {
  let with_ = true;
  extra('pair', { mate: (s) => with_ && s.tale.home > 0, mateSays: () => ['走慢点，等等我。', '这儿真好。'] }, () => {
    const s = begin(), hello = record('town:hello'), p = G.player, gap = () => G.dist(p.x, p.y, G.Town.mate.actor.x, G.Town.mate.actor.y);
    s.tale.home = 7; s.clock = 18; s.daily.fired.zhou = 0;
    for (let i = 0; i < 10; i++) G.Tale.update(1 / 30, s);
    assert.ok(G.Tale.zhou);
    G.Town.go('pair');
    assert.ok(G.Town.mate && G.Tale.zhou === null, '一个人不能在两处');
    G.Sim.steer(1, 0);
    let far = 0;
    for (let i = 0; i < 240; i++) { G.Sim.update(1 / 60); if (i > 90) far = Math.max(far, gap()); }
    assert.ok(far < 64, `走着的时候隔着 ${far.toFixed(0)}`);
    G.Sim.steer(0, 0);
    for (let i = 0; i < 120; i++) G.Sim.update(1 / 60);
    assert.ok(gap() > 24 && gap() < 56, `停下来隔着 ${gap().toFixed(0)}`);
    assert.equal(G.Town.mate.actor.moving, false);
    const t = G.Actor.tileOf(G.Town.mate.actor);
    assert.ok(G.Map.walkable(G.map, t.x, t.y));
    for (let i = 0; i < 3; i++) assert.equal(G.Sim.tap(G.Town.mate.actor.x, G.Town.mate.actor.y - 8), 'chat');
    assert.deepEqual(hello.map((e) => e.p.text), ['走慢点，等等我。', '这儿真好。', '走慢点，等等我。']);
    assert.ok(!s.daily.fired.zhou, '人在外头，家门口那盏灯还没点');
    G.Town.back();
    assert.equal(G.Town.mate, null);
    for (let i = 0; i < 900; i++) G.Tale.update(1 / 30, s);
    assert.ok(G.Tale.zhou && s.daily.fired.zhou, '回了家，照样去点灯');
    with_ = false;
    G.Town.go('pair');
    assert.equal(G.Town.mate, null, '没到时候，一个人去');
  });
});

test('驿站排先后：有新鲜事的在前头，再是最近去的，都没有就照登记的次序', () => {
  const s = begin();
  assert.deepEqual(G.Town.order(s), OLD.concat('test'));
  G.Town.go('snow'); G.Town.back();
  assert.deepEqual(G.Town.order(s)[0], 'snow');
  assert.equal(s.towns.snow.last, 9);
  extra('busy', { name: '有事的地方', out: { talks: [{ id: 'hey', who: 'a', when: (q, me) => me.been > 0, ask: { veg: 2 }, lines: [['街坊a', '来了。']] }] } }, () => {
    const q = begin();
    q.towns.snow.last = 8;
    assert.equal(G.Outing.news(q, 'busy'), '');
    q.towns.busy.been = 1;
    assert.equal(G.Outing.news(q, 'busy'), '', '东西还没凑够，不算');
    q.inv.veg = 5;
    assert.equal(G.Outing.news(q, 'busy'), '有人找你');
    assert.deepEqual(G.Town.order(q).slice(0, 2), ['busy', 'snow']);
  });
});

test('这儿才有的料、鱼、菜写在它自己的登记里：货郎、菜谱、试菜、改良、水里都认得', () => {
  G.Town.add('test2', sampleTown({
    name: '有吃的地方', games: {}, fish: 'minnow', dish: 'maple_minnow', goods: { maple: 9 },
    food: {
      fish: { minnow: { name: '枫叶鱼', zones: ['pool'], tier: 1, hand: 0, cruise: 1, flee: 2.6, alert: 1.8, from: 6, to: 24, count: 4, len: 9, cm: 14 } },
      items: { maple: { name: '枫糖', kind: 'side', shop: 14, taste: { sweet: 1 } }, moss: { name: '青苔', kind: 'side', worth: 6 } },
      recipes: { maple_minnow: { name: '枫糖小鱼', tier: 3, needs: { minnow: 1, maple: 1 }, time: 9, price: 110, style: 'heat' }, moss_soup: { name: '青苔汤', tier: 2, needs: { moss: 2 }, time: 9, price: 40, style: 'stew', taste: { salt: 2 } } },
    },
  }));
  const s = begin();
  assert.deepEqual([G.ITEMS.minnow.name, G.ITEMS.minnow.kind, G.FISH.minnow.town, G.RECIPES.maple_minnow.town], ['枫叶鱼', 'fish', 'test2', 'test2']);
  assert.deepEqual([G.RECIPE_ORDER.slice(-2), G.DISH_ORDER.slice(-2)], [['maple_minnow', 'moss_soup'], ['maple_minnow', 'moss_soup']]);
  assert.deepEqual([G.worth('maple'), G.worth('moss')], [14, 6]);
  assert.ok(G.SHOP_ORDER.indexOf('maple') < G.SHOP_ORDER.indexOf('wood'), '木头、石头还是摆在最后');
  assert.equal(G.Cooking.learnt(s, 'maple_minnow'), false, '要去学');
  assert.equal(G.Flavor.base('maple_minnow').sweet, 1, '枫糖添一点甜');
  assert.deepEqual(G.Flavor.base('moss_soup'), { salt: 2, sweet: 0, sour: 0, hot: 0, aroma: 0 }, '自己写了味道的照写的');
  assert.equal(G.Building.shopList(s).includes('maple'), false);
  assert.equal(G.Town.go('test2'), true);
  assert.ok(G.fish.length && G.fish.every((f) => f.sp === 'minnow'));
  G.Town.buy(s, 'maple', 1);
  G.Town.back();
  assert.ok(G.Building.shopList(s).includes('maple'), '搭上线了，货郎也捎');
  s.inv.minnow = s.inv.maple = 2;
  assert.equal(G.Lab.test(s, ['minnow', 'maple']).id, 'maple_minnow');
});

test('缺的料去哪儿弄：买、摘、挖、镇上自己玩出来的都说得出；那一片没开就先不提；几处都有的，先说人在的这一处', () => {
  const food = { items: Object.fromEntries(['testroot', 'testnut', 'testduck', 'testboth'].map((id) => [id, { name: id, kind: 'side' }])) };
  extra('marsh', { name: '有塘的地方', food, goods: { testboth: 5, sugar: 5 }, out: {
    areas: { pond: '塘', pen: '棚' }, dig: { name: '挖', n: 1, at: { pond: [[5, 20]] }, loot: [{ it: 'testroot', w: 1 }] },
    wild: [{ item: 'testnut', each: 1, n: 2, at: { '': [[9, 20], [30, 20]] } }], makes: { testduck: { how: '赶', act: 'flock', area: 'pen' } },
    acts: { flock: { handy: () => ({ label: '赶鸭子' }), use() {} } },
  } }, () => extra('dune', { name: '另一处', goods: { testboth: 5, sugar: 5 } }, () => {
    const s = begin(), how = (it) => { const f = G.Town.from(s, it); return f && f.id + f.how; };
    s.towns.marsh.been = s.towns.dune.been = 1;
    assert.deepEqual(['testboth', 'testnut', 'testroot', 'testduck'].map(how), ['marsh买', 'marsh摘', null, null]);
    s.towns.marsh.open = { pond: 1, pen: 1 };
    assert.deepEqual(['testroot', 'testduck'].map(how), ['marsh挖', 'marsh赶']);
    G.Town.go('dune');
    assert.equal(how('testboth'), 'dune买');
    G.Town.back(); s.clock = 12; G.Town.go('marsh');
    const at = (it) => { const o = G.Outing.find(it); return o && (o.item || o.act); };
    assert.deepEqual(['testboth', 'testnut', 'testroot', 'testduck'].map(at), ['market', 'testnut', 'dig', undefined]);
    const near = G.map.objects.filter((o) => o.item === 'testnut').sort((a, b) => a.x - b.x);
    G.Actor.place(G.player, 32, 20);
    assert.equal(G.Outing.find('testnut'), near[1], '哪个近去哪个');
  }));
});
