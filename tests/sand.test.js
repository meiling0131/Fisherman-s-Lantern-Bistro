'use strict';
// 月牙镇扩大以后：老地方一样没挪，沙山、石窟、葡萄沟、营地一趟开一片；挖碎片补墙，教菜，换东西。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, O = G.Outing, Q = G.Grotto, SAND = G.TOWNS.sand, AREAS = ['dune', 'cave', 'vine', 'camp', 'ride'];

function begin(day, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 3, storage: 3, road: 3 });
  s.day = day || 9; s.tale.from = 1; s.side.free = 1; s.coins = 5000;
  G.Sim.init(s);
  s.clock = 12;
  assert.equal(G.Town.go('sand'), true);
  return s;
}
const me = (s) => s.towns.sand;
/** 每一片都开了的一局，驼队今天在。 */
function wide(seed) { const s = begin(9, seed); for (const a of AREAS) me(s).open[a] = 9; O.relay(s); O.arrive(s); return s; }
const reach = (x, y, map = G.map) => !!G.Path.find(map, 3, 11, x, y);
const put = (x, y) => G.Actor.place(G.player, x, y);
const things = (act) => G.map.objects.filter((o) => o.act === act);
/** 站到这样东西跟前，按一下动作键。 */
function press(o) { const at = G.Map.standTile(G.map, o, G.player.x, G.player.y); put(at.x, at.y); return G.Sim.act(); }
/** 坐车回去，过几天再来。 */
function again(s, days = 1) { G.Town.back(); s.day += days; s.daily.out = {}; s.clock = 12; assert.equal(G.Town.go('sand'), true); }
const heard = (s) => Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
/** 有话的人都听一遍；返回听了哪几条。 */
function listen(s) {
  const out = [];
  for (let i = 0; i < 12; i++) { const t = SAND.out.talks.find((q) => O.wants(s, q.who) === q); if (!t) break; out.push(t.id); O.tell(s, t); }
  return out;
}

// ---------- 地图 ----------

test('72 × 46；老地方一样没挪，老玩家认得路', () => {
  begin();
  const map = G.map, at = (kind, x, y) => map.objects.some((o) => o.kind === kind && o.x === x && o.y === y);
  assert.deepEqual([map.w, map.h, map.spots.start], [72, 46, { x: 3, y: 11 }]);
  for (const q of [['adobe', 4, 4], ['oven', 11, 5], ['bazaar', 18, 5], ['branch', 25, 4], ['cart', 1, 12], ['pavilion', 15, 11], ['camel', 8, 15], ['camel', 9, 18], ['melons', 25, 9], ['rugs', 25, 12], ['naan', 10, 9], ['tent', 25, 17], ['track', 21, 17], ['tent', 4, 18]]) assert.ok(at(...q), q.join());
  const where = Object.fromEntries(map.objects.filter((o) => o.act === 'folk').map((o) => [o.id, [o.x, o.y]]));
  assert.deepEqual([where.sha, where.niu, where.yun, where.shi, where.yue], [[7, 14], [24, 9], [26, 13], [9, 9], [17, 13]]);
  assert.deepEqual([[17, 15], [12, 14], [20, 7], [4, 11]].map(([x, y]) => map.terrain[y * map.w + x]), [G.T.DEEP, G.T.SHALLOW, G.T.DIRT, G.T.DIRT]);
});

test('四片都锁着的时候走不进去，营地的路一直通着；开了就走得到，里头的东西也才摆出来', () => {
  const s = begin(), spots = { dune: [51, 6], cave: [52, 39], vine: [12, 31] };
  for (const k of Object.keys(spots)) assert.equal(reach(...spots[k]), false, k);
  assert.ok(reach(50, 29) && reach(43, 25));
  assert.deepEqual(['slope', 'cave', 'wild', 'swap', 'mount', 'dig'].map((a) => things(a).length), [0, 0, 0, 0, 0, 0]);
  assert.ok(G.map.objects.some((o) => o.shut === 'camp'), '一堆冷灰');
  for (const k of AREAS) me(s).open[k] = 9;
  O.relay(s); O.arrive(s);
  for (const k of Object.keys(spots)) assert.equal(reach(...spots[k]), true, k);
  assert.deepEqual(['slope', 'cave', 'wild', 'swap', 'mount', 'dig'].map((a) => things(a).length), [1, 3, 5, 1, 1, 4]);
  assert.equal(things('gate').length, 0);
});

test('开全了：样样东西走得到跟前，东西不叠着，过路人、要挖的、野生的都站得住人', () => {
  const s = wide(), map = G.map, taken = new Map();
  for (const o of map.objects) {
    if (o.act) { const at = G.Map.standTile(map, o, 56, 184); assert.ok(at && reach(at.x, at.y), `${o.act} ${o.id || ''} (${o.x},${o.y})`); }
    if (o.flat) continue;
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) { const k = `${x},${y}`; assert.ok(!taken.has(k), `${k} ${o.kind} 压着 ${taken.get(k)}`); taken.set(k, o.kind); assert.ok(!G.Map.isWater(map, x, y), `${o.kind} 在水里`); }
  }
  const { dig, wild, sights, mount } = SAND.out, spots = Object.values(dig.at).concat(...wild.map((q) => Object.values(q.at))).flat();
  for (const [x, y] of spots.concat(sights.map((q) => q.at), [mount.at], map.spots.wander.map((p) => [p.x, p.y]))) assert.ok(reach(x, y) && !G.Map.isWater(map, x, y), `(${x},${y})`);
  assert.deepEqual(map.objects.filter((o) => o.act === 'folk').map((o) => o.id).sort(), SAND.folk.map((f) => f.id).sort());
  assert.ok(map.lights.length > 20);
  assert.equal(new Set(sights.map((q) => q.id)).size, 8);
  s.day = 10;
  assert.ok(!G.TownMap.build('sand', s).objects.some((o) => o.id === 'kang'), '驼队走了，康掌柜也走了');
});

test('坡从山顶滑到平地，路上有五色的亮片；坡底走得回来', () => {
  wide();
  const [q] = SAND.out.slopes, L = O.trail(q.id), tile = (p) => [Math.floor(p.x / T), Math.floor(p.y / T)];
  assert.ok(reach(...tile(L.at(0))) && reach(...tile(L.at(L.len))));
  assert.ok(L.len > 1300 && L.len < 1700, `长 ${L.len}`);
  assert.ok(L.at(0).y < 130 && L.at(L.len).y > 390);
  const n = O.course(G.state, q.id).filter((x) => x.kind === 'gem').length;
  assert.ok(n >= 40, `${n} 片`);
  assert.ok(SAND.out.talks.find((t) => t.id === 'jar').when(G.state, { best: { hum: { n: Math.ceil(n * 0.9), t: 9 } } }) && !SAND.out.talks.find((t) => t.id === 'jar').when(G.state, { best: { hum: { n: Math.floor(n * 0.85), t: 9 } } }));
});

test('泉里两种鱼：银鳅到处都是，五道黑只在深的地方；大按钮要的是银鳅', () => {
  const s = begin();
  assert.deepEqual([...new Set(G.fish.map((f) => f.sp))].sort(), ['loach', 'perch']);
  const zone = (f) => G.ZONE_NAMES[G.map.zone[Math.floor(f.y / T) * G.map.w + Math.floor(f.x / T)]];
  assert.ok(G.fish.filter((f) => f.sp === 'perch').every((f) => zone(f) === 'pool_deep'));
  heard(s); me(s).open.dune = 9;
  for (const t of SAND.out.talks) me(s).said[t.id] = 9;
  const near = G.fish.find((f) => f.sp === 'perch');
  put(17, 13); near.x = G.player.x; near.y = G.player.y + 20;
  assert.equal(G.Sim.guide().fish.sp, 'loach');
});

// ---------- 一趟一片 ----------

test('五趟之内，每趟都有没见过的：沙山、石窟、葡萄沟和月牙儿、营地、五道黑', () => {
  const s = begin(9, 3), trips = [];
  heard(s);
  for (let i = 0; i < 5; i++) {
    const got = listen(s);
    if (i === 1 && !got.includes('cave')) { me(s).bag.shard = 1; got.push(...listen(s)); }
    if (i === 2) { G.addItem(s, 'melon', 1); got.push(...listen(s)); }
    if (i === 3) { me(s).bag.oldbell = 1; got.push(...listen(s)); }
    trips.push(got);
    again(s);
  }
  assert.deepEqual(trips.map((t) => t[0]), ['dune', 'cave', 'vine', 'camp', 'perch']);
  assert.ok(trips[2].includes('ride'));
  assert.deepEqual(AREAS.filter((a) => !me(s).open[a]), []);
  assert.equal(new Set(AREAS.slice(0, 4).map((a) => me(s).open[a])).size, 4, '一天只开一片');
});

test('老玩家早就问遍了口味：这一趟一下车，老沙就有话说', () => {
  const s = begin();
  heard(s); me(s).been = 12; me(s).trade = true; s.known.cumin_loach = 1;
  assert.equal(G.Sim.guide().label, '找赶驼的老沙');
  const log = record('out:open');
  press(things('folk').find((o) => o.id === 'sha'));
  assert.deepEqual(log.map((e) => e.p.area), ['dune']);
  assert.match(G.Sim.guide().label, /鸣沙坡/);
});

test('碎片第二天才挖得到，铜铃要等葡萄沟开了；连着没有，下回一定有', () => {
  const s = begin();
  me(s).open.dune = 9;
  const has = (it) => { const q = SAND.out.dig.loot.find((x) => x.it === it); return !q.when || !!q.when(s, me(s)); };
  assert.deepEqual([has('cumin'), has('shard'), has('oldbell')], [true, false, false]);
  s.day = 10;
  assert.deepEqual([has('shard'), has('oldbell')], [true, false]);
  me(s).open.vine = 10; s.day = 11;
  assert.equal(has('oldbell'), true);
  for (const q of SAND.out.dig.loot.filter((x) => SAND.out.curios[x.it])) assert.ok(q.pity <= 3, q.it);
});

test('葡萄干抓饭、红柳烤鱼都是人教的：六串葡萄、两条五道黑', () => {
  const s = wide();
  for (const t of SAND.out.talks) if (!['rice', 'fish'].includes(t.id)) me(s).said[t.id] = 9;
  assert.deepEqual(listen(s), []);
  G.addItem(s, 'grape', 6); G.addItem(s, 'perch', 2);
  assert.deepEqual(listen(s).sort(), ['fish', 'rice']);
  assert.deepEqual([s.known.raisin_rice, s.known.willow_perch, G.Town.pack.grape, G.Town.pack.perch], [1, 1, undefined, undefined]);
});

test('驼队：铃挂上那天就来，隔三天一回；三回下来样样都摆过', () => {
  const s = begin(12);
  me(s).open.camp = 12;
  assert.equal(O.due(s), 0);
  const seen = new Set(), n = SAND.out.swap.offers.length;
  for (let d = 12; d < 12 + n; d++) { s.day = d; assert.equal(!!O.due(s), (d - 12) % 3 > 0, `第 ${d} 天`); if (!O.due(s)) O.offers(s).forEach((q) => seen.add(q.i)); }
  assert.equal(seen.size, n);
});

// ---------- 石窟 ----------

test('碎片按挖到的先后归三面墙；放对地方才嵌得上，一面四块', () => {
  const s = wide();
  assert.deepEqual(Q.WALLS.map((w, i) => Q.loose(s, i)), [[], [], []]);
  me(s).bag.shard = 5;
  assert.deepEqual(Q.WALLS.map((w, i) => Q.loose(s, i)), [[0, 1, 2, 3], [4], []]);
  assert.equal(Q.put(s, 9), false, '还没挖到');
  const log = record('grotto:set');
  assert.equal(Q.put(s, 2), true);
  assert.equal(Q.put(s, 2), false, '嵌上了');
  assert.deepEqual([Q.loose(s, 0), Q.placed(s, 2), Q.whole(s, 0), log.length], [[0, 1, 3], true, false, 1]);
  assert.equal(O.name('shard'), '壁画碎片');
});

test('手里有碎片，石窟里有活干，大按钮带过去；补齐一面讲一段，三面都齐了学会古楼子', () => {
  const s = wide(), cave = (i) => things('cave').find((o) => o.id === i), told = [];
  G.Days.show = (lines, done, o) => { told.push(o.gifts.map((g) => g.icon)); if (done) done(); };
  try {
    heard(s); s.known.cumin_loach = 1; me(s).trade = true;
    for (const t of SAND.out.talks) if (t.id !== 'rug') me(s).said[t.id] = 9;
    me(s).bag.shard = 4;
    put(40, 39);
    assert.equal(G.Sim.guide().label, '补墙上的画');
    assert.equal(G.Sim.guide().obj, cave(0));
    const log = record('ui:open');
    press(cave(0));
    assert.deepEqual(log[0].p, { panel: 'grotto', id: 0 });
    for (const i of [0, 1, 2]) Q.put(s, i);
    assert.equal(Q.finish(s, 0), false, '还差一块');
    Q.put(s, 3);
    assert.equal(Q.finish(s, 0), true);
    assert.equal(Q.finish(s, 0), false, '一段只讲一回');
    assert.notEqual(G.Sim.guide().label, '补墙上的画');
    assert.equal(s.known.gulouzi, undefined);
    assert.equal(O.wants(s, 'yun'), null);
    me(s).bag.shard = 12;
    for (let i = 4; i < 12; i++) Q.put(s, i);
    assert.deepEqual([Q.finish(s, 1), Q.finish(s, 2)], [true, true]);
    assert.equal(s.known.gulouzi, 1);
    assert.deepEqual(told, [[], [], ['gulouzi']]);
    assert.equal(O.wants(s, 'yun').id, 'rug', '云娘织了张毯子');
    O.tell(s, O.wants(s, 'yun'));
    assert.equal(s.home.own.moonrug, 1);
  } finally { delete G.Days.show; }
});

test('头一块当场就去补；往后先把今天的宝挖完，再一道去补，省得来回跑', () => {
  const s = wide(), label = () => G.Sim.guide().label;
  heard(s); s.known.cumin_loach = 1; me(s).trade = true; s.daily.out['sand:slope:hum'] = 0;
  for (const t of SAND.out.talks) me(s).said[t.id] = 9;
  put(40, 30);
  me(s).bag.shard = 1;
  assert.equal(label(), '补墙上的画');
  Q.put(s, 0); me(s).bag.shard = 2;
  assert.match(label(), /挖宝/);
  assert.equal(G.Town.handy(things('cave').find((o) => o.id === 0)).label, '补画', '人到了跟前，照样补得成');
  G.map.objects = G.map.objects.filter((o) => o.act !== 'dig');
  assert.equal(label(), '补墙上的画');
  for (const i of [1, 2, 3]) { me(s).bag.shard = 4; Q.put(s, i); }
  G.Outing.relay(s);
  assert.equal(label(), '看墙角的字', '补齐了，字当场看');
});

test('古楼子最后补齐哪一面都学得会', () => {
  const s = wide();
  me(s).bag.shard = 12;
  for (let i = 11; i >= 0; i--) { Q.put(s, i); if (i % 4 === 0) Q.finish(s, i / 4); }
  assert.equal(s.known.gulouzi, 1);
});

// ---------- 吃的、话 ----------

test('五道黑、葡萄和三道菜：料弄得到，外地人当自家菜，写得出味道', () => {
  const daily = ['rice', 'spice'];
  for (const id of ['raisin_rice', 'willow_perch', 'gulouzi']) {
    const r = G.RECIPES[id];
    assert.ok(r.town === 'sand' && G.RECIPE_ORDER.includes(id), id);
    for (const it of Object.keys(r.needs)) assert.ok(SAND.goods[it] || daily.includes(it) || G.FISH[it] || SAND.out.wild.some((q) => q.item === it), `${id} 的 ${it}`);
    assert.ok(G.sum(Object.values(G.Flavor.base(id))) >= 3, id);
    assert.equal(G.Flavor.stars(fresh(), 'sand', id), 3);
  }
  assert.deepEqual([G.FISH.perch.town, G.FISH.perch.zones], ['sand', ['pool_deep']]);
});

test('话都短：一句不超过两行，谁说的都有脸', () => {
  const names = new Set(SAND.folk.concat(SAND.master).map((f) => f.name).concat('', G.Story.HER));
  const flat = (s, lines) => lines.flatMap((l) => (typeof l === 'function' ? flat(s, l(s)) : [l]));
  const all = SAND.out.talks.concat(Q.WALLS);
  for (const home of [0, 9]) {
    const s = fresh(); s.tale.home = home;
    for (const t of all) for (const [who, text] of flat(s, t.lines)) { assert.ok(names.has(who), `${who} 没有脸`); assert.ok(text.length <= 30, text); }
  }
  for (const q of SAND.out.sights) assert.ok(q.say.length <= 16 && q.name.length <= 8, q.name);
  for (const o of SAND.map.things) if (o.act === 'gate') assert.ok(o.say && o.say.length <= 14, o.say);
});
