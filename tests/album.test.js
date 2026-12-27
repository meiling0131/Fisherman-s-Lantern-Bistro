'use strict';
// 相册：二十八格各在哪儿照、这会儿为什么照不了、照下来记些什么、补上他、集够几张的礼、画像先生头一回来、存档。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, record, grown } = require('./helpers');
require('../js/ui/albumwords.js');      // 题字，晚到的，只有文字

const A = G.Album, IDS = Object.keys(G.ALBUM), of = (group) => IDS.filter((id) => G.ALBUM[id].group === group);

/** 第 day 天中午，楼都起好了、支线都讲完了的一局。home 是他哪天回来的，不写是还没回来。 */
function year(day = 9, home = 0) {
  const s = grown(day);
  Object.assign(s.buildings, { pier: 3, dock: 5, bath: 3, garden: 1 });
  s.tale.home = home; s.gate.free = 1; s.farm.at = 1;
  s.side.free = 0;
  for (const a of G.Side.ARCS) for (const q of a.steps) s.side.seen[q.id] = 24;
  G.customers.length = 0;
  G.Home.leave();
  return s;
}
/** 站到那处的那一景跟前，h 点。 */
function at(s, id, h = 12) {
  const d = G.ALBUM[id], q = G.TOWNS[d.town].out.sights.find((x) => x.id === d.sight);
  if (G.Town.at !== d.town) { if (G.Town.at) G.Town.back(); s.clock = 8; G.Town.go(d.town); }
  s.clock = h;
  if (q.area) s.towns[d.town].open[q.area] = 1;
  G.Actor.place(G.player, q.at[0], q.at[1]);
  return s;
}
/** 一年里的第 n 天。 */
const on = (s, n) => { s.day = s.tale.from + n - 1; return s; };
const fest = (id) => id.slice(5);

test('二十八格，分三页；外头的十格对得上各镇的景，过节的八格对得上节', () => {
  assert.equal(IDS.length, 28);
  assert.deepEqual(['out', 'fest', 'home'].map((g) => of(g).length), [10, 8, 10]);
  assert.equal(new Set(IDS.map((id) => G.ALBUM[id].name)).size, 28);
  for (const id of of('out')) assert.ok(G.TOWNS[G.ALBUM[id].town].out.sights.some((q) => q.id === G.ALBUM[id].sight), id);
  for (const id of of('fest')) { assert.ok(G.FESTS[fest(id)], id); assert.equal(Object.keys(G.ALBUM[id].themes).length, 3, id); }
});

test('没跟画像先生打过照面，哪儿都照不了；过了第六天、他回来了、老存档，一直能照', () => {
  const s = year(3);
  s.side.seen = {};
  assert.equal(A.open(s), false);
  assert.match(A.why(s, 'door'), /画像先生/);
  s.side.seen.album1 = 24;
  assert.equal(A.why(s, 'door'), '');
  s.side.seen = {};
  assert.equal(A.open(on(s, 7)), true, '老存档一进来就能用');
  on(s, 3); s.tale.home = 2;
  assert.equal(A.open(s), true);
});

test('外头的：得在那处、在那一景跟前，夜里的景要等天黑', () => {
  const s = year(12);
  assert.match(A.why(s, 'sand_crest'), /月牙镇/);
  at(s, 'sand_crest');
  assert.equal(A.why(s, 'sand_crest'), '');
  G.Actor.place(G.player, 5, 30);
  assert.match(A.why(s, 'sand_crest'), /跟前|再走/);
  at(s, 'sand_spring', 12);
  assert.match(A.why(s, 'sand_spring'), /天黑/);
  at(s, 'sand_spring', 20);
  assert.equal(A.why(s, 'sand_spring'), '');
  assert.match(A.why(s, 'snow_lake'), /云顶镇/, '人在月牙镇，照不了云顶镇的');
  G.Town.back();
});

test('外头的：他回来以后，要他也在；那一处他去不了的，不拦', () => {
  const s = year(30, 24);
  at(s, 'maple_bridge', 12);
  G.Town.mate = null;
  assert.match(A.why(s, 'maple_bridge'), /他/);
  G.Town.mate = { actor: G.Actor.create('resident', 0, 0) };
  assert.equal(A.why(s, 'maple_bridge'), '');
  A.take(s, 'maple_bridge', {});
  assert.ok(s.album.pics.maple_bridge.him);
  G.Town.back();
  const t = year(30, 24), had = G.TOWNS.sand.mate;
  delete G.TOWNS.sand.mate;
  at(t, 'sand_crest', 12);
  G.Town.mate = null;
  assert.equal(A.why(t, 'sand_crest'), '');
  A.take(t, 'sand_crest', {});
  assert.equal(t.album.pics.sand_crest.him, null, '他没跟来，画上空着');
  G.Town.back();
  if (had) G.TOWNS.sand.mate = had;
});

test('没听说过的地方、还不该说的事，不露名字', () => {
  const s = year(5);
  s.side.seen = { album1: 24 }; s.buildings.dock = s.buildings.bath = 0;
  for (const id of ['maple_bridge', 'grove_sea', 'capital_gate', 'boat', 'reunion', 'school', 'red']) assert.equal(A.known(s, id), false, id);
  assert.equal(A.known(s, 'bath'), false);
  for (const id of ['sand_crest', 'snow_lake', 'door', 'tree', 'room', 'pier', 'fest_moon']) assert.equal(A.known(s, id), true, id);
  for (const id of IDS.filter((q) => !A.known(s, q))) { const w = A.why(s, id); assert.ok(w); assert.doesNotMatch(w, /学堂|喜服|喜袍|嫁衣|中秋|考中|先生回|京城|枫桥|竹溪/, id); }
  s.tale.home = 24;
  for (const id of ['reunion', 'school', 'red']) assert.equal(A.known(s, id), true, id);
});

test('过节的：只有那天照得成；别的日子说得出还有几天', () => {
  const s = year(9);
  for (const id of of('fest')) {
    const n = Array.from({ length: 24 }, (_, i) => i + 1).find((d) => (G.Year.fest(s, s.tale.from + d - 1) || {}).id === fest(id));
    assert.equal(A.why(on(s, n), id), '', id);
    assert.match(A.why(on(s, n === 1 ? 24 : n - 1), id), /明天/, id);
    assert.equal(A.left(on(s, n), id), 0);
    assert.equal(A.left(on(s, n + 1), id), 23);
  }
});

test('家里的：楼没起、地没开、他没回来，都说得出缺什么', () => {
  const s = year(9);
  for (const id of ['door', 'tree', 'pier', 'field', 'room', 'bath', 'boat']) assert.equal(A.why(s, id), '', id);
  s.buildings.pier = 0; assert.match(A.why(s, 'pier'), /码头/);
  s.farm.at = 0; assert.ok(A.why(s, 'field'));
  for (const id of ['reunion', 'school', 'red']) assert.ok(A.why(s, id), id);
  s.tale.home = 8;
  assert.equal(A.why(s, 'reunion'), '');
  assert.match(A.why(s, 'school'), /3 样/);
  s.zhou.kit = { bi: 9, mo: 9 };
  assert.match(A.why(s, 'school'), /1 样/);
  s.zhou.kit.zhi = 9;
  assert.equal(A.why(s, 'school'), '');
  assert.match(A.why(s, 'red'), /喜服|嫁衣/);
  s.bazaar.wear = 'bride';
  assert.match(A.why(s, 'red'), /他/);
  s.zhou.wear = 'xipao';
  assert.equal(A.why(s, 'red'), '');
  s.bazaar.wear = '';
  assert.match(A.why(s, 'red'), /你/);
});

test('大红的一张：缺哪身说得出去哪儿裁；两身都有了，领着换上就画', () => {
  const s = year(30, 24);
  assert.match(A.why(s, 'red'), /红嫁衣.*布庄/);
  s.bazaar.clothes.bride = 1;
  assert.match(A.why(s, 'red'), /他.*布庄/);
  assert.equal(A.how(s, 'red').go, false);
  assert.equal(A.wed(s), false, '他那身还没有，换不了');
  s.zhou.own.xipao = 1;
  assert.equal(A.how(s, 'red').go, true);
  assert.match(A.how(s, 'red').say, /换上/);
  assert.equal(A.wed(s), true);
  assert.deepEqual([s.bazaar.wear, s.zhou.wear, A.why(s, 'red')], ['bride', 'xipao', '']);
  assert.equal(A.how(s, 'red').go, true);
});

test('人在外镇：家里那几格先照不了，说得出要回村里', () => {
  const s = year(30, 24);
  at(s, 'sand_crest', 12);
  for (const id of ['door', 'tree', 'room', 'reunion']) {
    assert.match(A.why(s, id), /回村/, id);
    assert.equal(A.how(s, id).go, false, id);
    assert.match(A.how(s, id).say, /回村/, id);
  }
  s.buildings.pier = 0;
  assert.match(A.why(s, 'pier'), /码头/, '还缺东西的，先说缺什么');
  G.Town.back();
  assert.equal(A.why(s, 'door'), '');
  assert.equal(A.how(s, 'door').go, true);
});

test('家里那几处都走得到：一处一个站得住的地方，两处不挨着', () => {
  const s = year(30, 24), from = G.Actor.tileOf(G.player), spots = of('home').map((id) => [id, A.where(s, id)]);
  for (const [id, q] of spots) {
    if (q.room) continue;
    const t = { x: Math.floor(q.x / G.TILE), y: Math.floor(q.y / G.TILE) };
    assert.ok(G.Map.walkable(G.map, t.x, t.y), `${id} 站不住 ${t.x},${t.y}`);
    assert.ok(G.Path.find(G.map, from.x, from.y, t.x, t.y), id + ' 走不到');
  }
  const out = spots.filter(([, q]) => !q.room);
  for (const [a, p] of out) for (const [b, q] of out) if (a < b) assert.ok(G.dist(p.x, p.y, q.x, q.y) > 40, `${a} 和 ${b} 挤在一起`);
  assert.ok(out.length >= 8);
});

test('照一张：只记那几样；姿势、相框、题字写错了的照平常的来', () => {
  const s = year(9), log = record('album:take');
  s.bazaar.wear = 'moon'; s.clock = 13.3333;
  A.take(s, 'door', { pose: 'wave', line: 2 });
  assert.deepEqual(s.album.pics.door, { day: 9, at: 13.3, sky: G.Year.sky(s), theme: '', her: ['moon', s.wear.hat], him: null, pose: 'wave', frame: 'plain', line: 2 });
  assert.deepEqual(log[0].p, { slot: 'door', first: true });
  s.cat.home = false;
  A.take(s, 'door', { pose: 'cat', frame: 'gui', line: 9 });
  const p = s.album.pics.door;
  assert.deepEqual([p.pose, p.frame, p.line], ['side', 'plain', 0]);
  assert.equal(log[1].p.first, false, '新的盖掉旧的');
  s.cat.home = true;
  assert.ok(A.poses(s).includes('cat'));
  A.take(s, 'door', { pose: 'cat' });
  assert.equal(s.album.pics.door.pose, 'cat');
  assert.equal(A.count(s), 1);
});

const PAIR = 'hand lean hug carry umbrella brow feed back sit spin'.split(' '), LONE = 'wave akimbo chin fish'.split(' ');      // 只有两个人才摆得成的；只在一个人的时候给的
/** 每一格、每一样，挨个来一遍：fn(格子, 哪样)。 */
const spots = (fn) => { for (const id of IDS) for (const theme of Object.keys(G.ALBUM[id].themes || { '': 1 })) fn(id, theme); };

test('姿势：两个人的十四种，一个人的八种；名字两到四个字，不重样', () => {
  const s = year(30, 24), names = Object.values(A.POSES);
  s.cat.home = 1;
  assert.equal(A.poses(s).length, 14);
  for (const k of ['side', 'look', 'cheer', 'cat', ...PAIR]) assert.ok(A.poses(s).includes(k), k);
  s.tale.home = 0;
  assert.deepEqual(A.poses(s).slice().sort(), ['side', 'look', 'cheer', 'cat', ...LONE].sort());
  assert.equal(new Set(names).size, names.length);
  for (const n of names) assert.ok(n.length >= 2 && n.length <= 4, n);
  for (const k of A.poses(s)) assert.doesNotMatch(A.poseName(k, false), /他|并|两|阿舟/, '他没回来，按钮上不露他');
  assert.equal(A.poseName('side', true), '并肩');
  s.cat.home = 0;
  for (const home of [0, 24]) { s.tale.home = home; assert.ok(!A.poses(s).includes('cat'), '没猫，没得抱'); }
});

test('新姿势存得进、读得出；他不在的时候挑两个人的、他在的时候挑一个人的，都照平常的站', () => {
  for (const home of [0, 24]) {
    const s = year(30, home), [fit, not] = home ? [PAIR, LONE] : [LONE, PAIR];
    for (const pose of fit) {
      A.take(s, 'door', { pose, line: 3 });
      assert.deepEqual([s.album.pics.door.pose, s.album.pics.door.line], [pose, 3]);
      assert.deepEqual(G.deserialize(G.serialize(s)).album, s.album, pose);
    }
    for (const pose of not) assert.equal(A.sketch(s, 'door', { pose }).pose, 'side', pose);
  }
  const s = at(year(30, 24), 'maple_bridge');
  G.Town.mate = null;                                                              // 他回来了，那天没跟着
  assert.equal(A.sketch(s, 'maple_bridge', { pose: 'hug' }).pose, 'side');
  assert.equal(A.sketch(s, 'maple_bridge', { pose: 'fish' }).pose, 'fish');
  G.Town.mate = { actor: G.Actor.create('resident', 0, 0) };
  assert.equal(A.sketch(s, 'maple_bridge', { pose: 'hug' }).pose, 'hug');
  G.Town.back();
});

test('摆不下的那几格不给：屋里、棚子底下不撑伞，跟前有桌子的不坐、不转、不背；每一格还是有得挑', () => {
  const s = year(30, 24), NOT = { room: ['umbrella'], 'fest_eve:feast': ['umbrella', 'sit', 'spin', 'carry'], 'fest_moon:cake': ['sit', 'spin', 'carry'], 'fest_moon:roof': ['sit', 'spin', 'carry'], maple_eight: ['umbrella'], 'fest_seven:grape': ['umbrella'] };
  s.cat.home = 1;
  for (const home of [24, 0]) {
    s.tale.home = home;
    spots((id, theme) => {
      G.Town.mate = home ? {} : null;
      const list = A.poses(s, id, theme), key = theme ? `${id}:${theme}` : id;
      assert.equal(list[0], 'side', key);
      assert.equal(new Set(list).size, list.length);
      assert.ok(list.length >= (home ? 9 : 6), `${key} 只剩 ${list.length} 样`);
      for (const k of list) assert.ok(A.POSES[k] && !(home ? LONE : PAIR).includes(k), `${key} ${k}`);
      for (const k of NOT[key] || []) { assert.ok(!list.includes(k), `${key} 摆不下 ${k}`); assert.equal(A.sketch(s, id, { theme, pose: k }).pose, 'side'); }
    });
  }
  G.Town.mate = null;
});

test('从前照的一张不变：一个人牵手、靠肩的老相片，读进来、补上他，姿势都还是那个；认不得的名字才换成并肩', () => {
  const s = year(30, 24);
  for (const pose of ['hand', 'lean', 'look', 'cheer', 'cat', 'side']) {
    s.album.pics.door = Object.assign(A.sketch(s, 'door'), { pose, him: null, line: 1 });
    const t = G.deserialize(G.serialize(s));
    assert.deepEqual(t.album.pics.door, s.album.pics.door, pose);
    assert.equal(A.mend(t, 'door'), true);
    assert.equal(t.album.pics.door.pose, pose);
  }
  for (const pose of ['fly', 'constructor', 'toString', '', 7, null]) { s.album.pics.door = Object.assign(A.sketch(s, 'door'), { pose }); assert.equal(G.deserialize(G.serialize(s)).album.pics.door.pose, 'side', String(pose)); }
  for (const line of [9, -1, 1.5, 'x', null, 4]) { s.album.pics.door = Object.assign(A.sketch(s, 'door'), { line }); assert.equal(G.deserialize(G.serialize(s)).album.pics.door.line, 0, String(line)); }
});

test('过节的记着挑了哪一样；没挑、挑错了算头一样', () => {
  const s = year(9);
  A.take(on(s, 8), 'fest_eve', { theme: 'vigil' });
  assert.equal(s.album.pics.fest_eve.theme, 'vigil');
  A.take(s, 'fest_eve', { theme: 'lion' });
  assert.equal(s.album.pics.fest_eve.theme, 'couplet');
});

test('他回来以后照的，记着他那天穿什么；没回来时照的，能补上他，只补一回', () => {
  const s = year(9), log = record('album:mend');
  A.take(s, 'tree', { line: 1 });
  assert.equal(A.mend(s, 'tree'), false, '人还没回来');
  s.tale.home = 24; s.day = 26; s.zhou.wear = 'zhu'; s.zhou.hold = 'zheshan';
  assert.deepEqual(A.lone(s), ['tree']);
  assert.equal(A.mend(s, 'tree'), true);
  assert.deepEqual(s.album.pics.tree.him, ['zhu', '', 'zheshan']);
  assert.equal(s.album.pics.tree.late, 26);
  assert.equal(s.album.pics.tree.day, 9, '日子还是那天的日子');
  assert.equal(s.album.pics.tree.line, 1, '她写的那句留着');
  assert.equal(A.mend(s, 'tree'), false);
  assert.equal(log.length, 1);
  assert.deepEqual(A.lone(s), []);
  A.take(s, 'door', {});
  assert.deepEqual(s.album.pics.door.him, ['zhu', '', 'zheshan']);
  assert.equal(A.mend(s, 'door'), false);
});

test('集够 3、6、10、15、20、28 张各有一份礼，只给一回，东西真到手', () => {
  const s = year(30, 24), log = record('album:gift');
  s.cat.home = true;
  assert.deepEqual(A.GIFTS.map((q) => q.n), [3, 6, 10, 15, 20, 28]);
  for (const q of A.GIFTS) { for (const f of q.furn || []) assert.ok(G.FURNITURE[f], f); if (q.frame) assert.equal(G.FRAMES[q.frame].from, 'album'); assert.ok(q.name && (q.furn || q.frame)); }
  IDS.forEach((id, i) => {
    A.take(s, id, {}); A.take(s, id, {});
    assert.equal(log.length, A.GIFTS.filter((q) => q.n <= i + 1).length, `第 ${i + 1} 张`);
  });
  assert.ok(G.Decor.owns ? G.Decor.owns(s, 'photoframe') : s.home.own.photoframe);
  assert.equal(s.home.own.photoframe, 3);
  for (const f of ['lang', 'jin', 'yue']) assert.equal(s.album.frames[f], 1, f);
  assert.equal(A.next(s), null);
  delete s.album.got[10];
  A.take(s, 'door', {});
  assert.ok(s.album.got[10], '漏给的，下回照的时候补上');
});

test('相框：素边谁都有；彩头铺的四样、集出来的三样，有了才用得上', () => {
  const s = year(9), log = record('album:frame');
  assert.deepEqual(Object.keys(G.FRAMES).filter((k) => G.FRAMES[k].from === 'prize'), ['gui', 'xue', 'tao', 'he']);
  assert.equal(Object.keys(G.FRAMES).filter((k) => G.FRAMES[k].from === 'album').length, 3);
  assert.deepEqual(A.frames(s), ['plain']);
  assert.equal(A.give(s, 'gui'), true);
  assert.equal(A.give(s, 'gui'), false);
  assert.equal(A.give(s, 'nope'), false);
  assert.deepEqual(A.frames(s), ['plain', 'gui']);
  assert.equal(log.length, 1);
  A.take(s, 'door', { frame: 'gui' });
  assert.equal(s.album.pics.door.frame, 'gui');
});

test('相框挂墙上：记着挂的是哪一格；没挑过的，自己挂上最近照的、别处没挂着的', () => {
  const s = year(9);
  s.buildings.cottage = 3; s.home.own.photoframe = 2;
  const a = { id: 'photoframe', x: 9, y: 0 }, b = { id: 'photoframe', x: 12, y: 0 };
  s.home.put.push(a, b);
  assert.equal(A.hung(s, a), '');
  A.take(s, 'door', {}); s.day++; A.take(s, 'tree', {}); s.day++; A.take(s, 'pier', {});
  assert.equal(A.hung(s, a), 'pier');
  assert.equal(A.hung(s, b), 'tree');
  assert.equal(A.hang(s, b, 'door'), true);
  assert.equal(A.hung(s, b), 'door');
  assert.equal(A.hang(s, b, 'bath'), false, '没照过的挂不上');
  const t = G.deserialize(G.serialize(s)), kept = t.home.put.filter((q) => q.id === 'photoframe');
  assert.deepEqual(kept.map((q) => A.hung(t, q)), ['pier', 'door'], '存档记得住');
  t.home.put.find((q) => q.pic).pic = 'nope';
  assert.ok(!G.deserialize(G.serialize(t)).home.put.some((q) => q.pic), '坏的收拾掉');
});

test('提醒：走到照得成、还没照过的地方才提；照过的、有客人的、他要到家那晚，都不提', () => {
  const s = year(9), put = (id) => { const q = A.where(s, id); G.player.x = q.x; G.player.y = q.y; };
  put('door');
  assert.equal(A.near(s), 'door');
  A.take(s, 'door', {});
  assert.equal(A.near(s), '');
  put('pier');
  assert.equal(A.near(s), 'pier');
  const c = { state: 'eat' };
  G.customers.push(c); s.open = true;
  if (G.Sim.hosting()) assert.equal(A.near(s), '');
  G.customers.length = 0; s.open = false;
  G.Tale.night = 'x';
  assert.equal(A.near(s), '');
  G.Tale.night = '';
  s.buildings.pier = 0;
  assert.equal(A.near(s), '');
  at(s, 'sand_crest', 12);
  assert.equal(A.near(s), 'sand_crest');
  G.Town.back();
});

test('怎么才照得成：每一格都有一句人话；眼下办得到的才说领着去', () => {
  const s = year(9);
  for (const id of IDS) { const h = A.how(s, id); assert.ok(h.say && h.say.length <= 34, id + h.say); assert.equal(typeof h.go, 'boolean'); assert.doesNotMatch(h.say, /undefined|NaN|系统|功能|点击/); }
  assert.equal(A.how(s, 'door').go, true);
  assert.equal(A.how(s, 'fest_moon').go, false);
  assert.equal(A.how(on(s, 24), 'fest_moon').go, true);
  on(s, 9);
  s.towns.sand.open.dune = 1;
  assert.equal(A.how(s, 'sand_crest').go, true, '驿站的车还开着');
  s.clock = 22;
  assert.equal(A.how(s, 'sand_crest').go, false, '没车了');
});

test('领着去：那一片没通、故事没讲到的，不领人白跑；只差天黑、只差它没睡着的，说得出等到几点', () => {
  const s = year(9), open = (town, area) => { if (area) s.towns[town].open[area] = 1; else s.towns[town].open = {}; };
  open('sand');
  assert.equal(A.how(s, 'sand_crest').go, false, '沙丘那片还没开，去了也上不去');
  assert.match(A.how(s, 'sand_crest').say, /月牙镇.*没通/);
  open('sand', 'dune');
  assert.equal(A.how(s, 'sand_crest').go, true);
  s.towns.maple.bag.mplamps = 0;
  assert.equal(A.how(s, 'maple_eight').go, false);
  s.towns.maple.bag.mplamps = 1;
  assert.equal(A.how(s, 'maple_eight').go, true);
  // 到了镇上，天还没黑
  at(s, 'sand_spring', 15);
  assert.equal(A.wait(s, 'sand_spring'), 19);
  assert.equal(A.how(s, 'sand_spring').go, true, '坐着等得到');
  assert.match(A.how(s, 'sand_spring').say, /天黑/);
  assert.notEqual(A.why(s, 'sand_spring'), '', '等归等，这会儿还是照不了');
  s.clock = 19.5;
  assert.equal(A.wait(s, 'sand_spring'), 0);
  assert.equal(A.wait(s, 'sand_crest'), 0, '白天夜里都行的，不用等');
  G.Town.back();
  // 它醒着
  at(s, 'grove_panda', 10);
  const nap = G.Panda.asleep;
  G.Panda.asleep = () => false;
  assert.equal(A.wait(s, 'grove_panda'), 13);
  s.clock = 13.2;
  assert.equal(A.wait(s, 'grove_panda'), 0, '到点了，正往窝里走，别让她一坐坐到天黑');
  s.clock = 15;
  assert.equal(A.wait(s, 'grove_panda'), 19);
  G.Panda.asleep = () => true;
  assert.equal(A.wait(s, 'grove_panda'), 0);
  G.Panda.asleep = nap;
  G.Town.back();
  assert.equal(A.wait(s, 'door'), 0);
  assert.equal(A.wait(s, 'fest_eve'), 0);
});

test('镇上的指路：别处登记了要领她去哪儿的先答，答不上来的照旧', () => {
  const s = at(year(9), 'sand_spring', 15), was = G.Town.guide().label, there = { x: 1, y: 2, label: '去泉边留影' };
  let on = true;
  const mine = (q) => (assert.equal(q, s), on ? there : null);
  G.Town.leads.push(mine);
  assert.equal(G.Town.guide(), there);
  assert.equal(G.Sim.guide(), there);
  on = false;
  assert.equal(G.Town.guide().label, was);
  G.Town.leads.splice(G.Town.leads.indexOf(mine), 1);
  G.Town.back();
});

test('重画了又后悔，原来那张放得回去；照好的随时能换个框、换句题字', () => {
  const s = year(9), seen = record('album:take', 'album:gift', 'album:keep', 'album:frame');
  A.take(s, 'door', { pose: 'wave', line: 1 });
  const old = s.album.pics.door;
  s.bazaar.wear = ''; s.day = 12;
  A.take(s, 'door', { pose: 'cheer' });
  assert.equal(s.album.pics.door.pose, 'cheer');
  A.keep(s, 'door', old);
  assert.equal(s.album.pics.door, old);
  assert.deepEqual(seen.at(-1), { evt: 'album:keep', p: { slot: 'door' } });
  A.dress(s, 'door', { frame: 'tao' });
  assert.equal(old.frame, 'plain', '没有的框换不上');
  A.give(s, 'tao');
  A.dress(s, 'door', { frame: 'tao' });
  assert.deepEqual([old.frame, old.line], ['tao', 1], '只换框，题字还是那句');
  A.dress(s, 'door', { line: 2 });
  assert.deepEqual([old.frame, old.line, old.pose, old.day], ['tao', 2, 'wave', 9]);
  A.dress(s, 'door', { line: 7 });
  assert.equal(old.line, 2);
  A.dress(s, 'door', { line: 3 });
  assert.equal(old.line, 3, '照姿势写的那句也换得上');
  assert.doesNotThrow(() => A.dress(s, 'tree', { line: 1 }), '没照过的，什么都不做');
});

test('读档：坏的收拾干净，好的一样不少', () => {
  const s = year(9);
  A.take(s, 'door', { pose: 'chin' }); A.give(s, 'tao');
  const good = JSON.stringify(s.album);
  assert.equal(JSON.stringify(G.deserialize(G.serialize(s)).album), good);
  s.album = {
    pics: { door: s.album.pics.door, tree: { day: 'x', at: 99, sky: 7, her: 'moon', him: 5, pose: 'fly', frame: 'zz', line: 8, junk: 1 }, nope: { day: 1 }, pier: null, fest_eve: { day: 8, at: 20, sky: '晴天', theme: 'lion', her: ['nosuch', 'nohat'], him: ['no', 'no', 'no'], pose: 'side', frame: 'gui', line: 1, late: 'q' } },
    frames: { tao: 1, zz: 1, gui: 0 }, got: { 3: 5, 4: 9, 6: 'x' },
  };
  const t = G.deserialize(G.serialize(s)).album;
  assert.deepEqual(Object.keys(t.pics).sort(), ['door', 'fest_eve', 'tree']);
  const q = t.pics.tree;
  assert.deepEqual([q.pose, q.frame, q.line, q.him], ['side', 'plain', 0, null]);
  assert.ok(q.day >= 1 && q.at >= 0 && q.at <= 24 && Array.isArray(q.her) && q.her.length === 2 && !('junk' in q));
  assert.deepEqual([t.pics.fest_eve.theme, t.pics.fest_eve.frame], ['couplet', 'plain'], '没有的相框换成素边');
  assert.deepEqual(t.pics.fest_eve.her, ['', '']);
  assert.ok(!('late' in t.pics.fest_eve));
  assert.deepEqual(t.frames, { tao: 1 });
  assert.deepEqual(t.got, { 3: 5 });
  for (const bad of [null, 5, 'x', [], { pics: 3, frames: null, got: [] }]) { s.album = bad; assert.deepEqual(G.deserialize(JSON.stringify(Object.assign(JSON.parse(G.serialize(year(9))), { album: bad }))).album, A.blank()); }
});

test('二十八张全满，存档多出来的不到 6 KB', () => {
  const s = year(30, 24), before = Buffer.byteLength(G.serialize(s));
  s.zhou.wear = 'xipao'; s.zhou.hat = 'flowerhat'; s.zhou.hold = 'rabbitlamp'; s.bazaar.wear = 'brocade';
  for (const id of IDS) A.take(s, id, { pose: 'cheer', line: 2, theme: Object.keys(G.ALBUM[id].themes || { '': 0 })[2] });
  const more = Buffer.byteLength(G.serialize(s)) - before;
  assert.ok(more < 6144, `多了 ${more} 字节`);
});

test('题字：每格三句，他在不在各一套，补上他以后他添一句；不长、不重样，他没回来时不说漏嘴', () => {
  const W = G.AlbumWords, seen = new Set();
  const late = ['capital_gate', 'capital_lamps', 'reunion', 'school', 'red'];      // 他回来以后才照得成的
  for (const id of IDS) for (const theme of Object.keys(G.ALBUM[id].themes || { '': 1 })) for (const both of [true, false]) {
    const lines = W.lines(id, theme, both);
    assert.equal(lines.length, A.LINES, id);
    for (const l of lines) { assert.ok(l && l.length <= 15, `${id} ${l} ${l && l.length}`); assert.doesNotMatch(l, /undefined|系统|功能|点击|考中|中了|进士|先生娘/); if (!both && !late.includes(id)) assert.doesNotMatch(l, /学堂|学生|他回来那/); }
    if (both || !late.includes(id)) lines.forEach((l, i) => { const key = `${id}:${both}:${i ? '' : theme}:${i}`; if (seen.has(key)) return; seen.add(key); assert.ok(!seen.has(l), '重样 ' + l); seen.add(l); });
  }
  for (const id of IDS) assert.equal(!!W.his(id), !late.includes(id), id);
  for (const id of IDS.filter((q) => W.his(q))) assert.ok(W.his(id).length <= 15, W.his(id));
  const p = { theme: 'feast', line: 0, him: null };
  assert.equal(W.of('fest_eve', p).text, '多摆了一双筷子。没动');
  assert.deepEqual(W.of('fest_eve', Object.assign(p, { him: ['', '', ''], late: 30 })), { text: '多摆了一双筷子。没动', his: W.his('fest_eve') });
  assert.deepEqual(W.of('fest_eve', { theme: 'feast', line: 1, him: ['', '', ''] }), { text: '年年有今天。就这么说定了', his: '' });
});

test('题字：新姿势各多一句配得上的，排在那一格的三句后头；换了姿势跟着换，老姿势还是三句；一个人的不提他', () => {
  const W = G.AlbumWords, all = new Set(IDS.flatMap((id) => [true, false].flatMap((both) => W.lines(id, '', both)))), mine = new Map();
  for (const both of [true, false]) for (const k of Object.keys(A.POSES)) for (const id of IDS) {
    const lines = W.lines(id, '', both, k), fits = (both ? PAIR.slice(2) : LONE).includes(k);
    assert.deepEqual(lines.slice(0, 3), W.lines(id, '', both), `${id} ${k}`);
    assert.equal(lines.length, fits ? 4 : 3, `${k} ${both}`);
    if (!fits) continue;
    const l = lines[3];
    assert.ok(l && l.length <= 15 && !all.has(l), `${k} ${l}`);
    assert.doesNotMatch(l, /undefined|系统|功能|点击|考中|中了|进士|先生娘|裙/, '她那天不一定穿裙子');
    if (!both) assert.doesNotMatch(l, /他|咱|我们|两个人/, l);
    if (mine.has(l)) assert.equal(mine.get(l), k, '两样姿势重了一句 ' + l);
    mine.set(l, k);
  }
  assert.ok(mine.size >= 12 && mine.size <= 24, `${mine.size} 句`);
  const p = { theme: '', line: 3, pose: 'hug', him: ['', '', ''] };
  assert.equal(W.of('door', p).text, W.lines('door', '', true, 'hug')[3]);
  assert.equal(W.of('door', Object.assign({}, p, { pose: 'side' })).text, W.lines('door', '', true)[0], '这个姿势没有自己的那句，写头一句');
  const q = { theme: '', line: 3, pose: 'wave', him: ['', '', ''], late: 30 };
  assert.equal(W.of('door', q).text, W.lines('door', '', false, 'wave')[3], '补上他以后，她写的那句留着');
});

test('画像先生头一回来：第五天起，不营业的时候；讲完就能照，话不长', () => {
  const s = grown(4), step = G.Side.ARCS.find((a) => a.id === 'album').steps[0];
  s.side.free = 0; s.open = false;
  G.Home.leave();
  assert.equal(G.Side.step(s, 'album').id, 'album1');
  const due = () => { G.Actor.place(G.player, 22, 23); for (const a of G.Side.ARCS) if (a.id !== 'album') for (const q of a.steps) s.side.seen[q.id] = 1; return G.Side.due(s); };
  assert.equal(due(), '');
  s.day = 5;
  assert.equal(due(), 'album1');
  s.open = true;
  assert.equal(due(), '');
  s.open = false; s.clock = 19;
  assert.equal(due(), '', '天黑了没法画');
  s.clock = 22;
  assert.equal(G.Side.hold(s, () => {}), false, '睡前补的那一段也不是他');
  assert.ok(step);
  for (const home of [0, 3]) for (const pick of [0, 1]) {
    s.tale.home = home; s.side.pick = { half: pick };
    const lines = G.Lore.scene('album1', s).filter((l) => G.Side.fits(s, l));
    assert.ok(lines.length <= 14, `${lines.length} 句`);
    for (const l of lines) assert.ok((l.text || '').length <= 34, l.text);
  }
});

test('画像先生排最后：别的故事这会儿也能开口，先让它们', () => {
  const s = grown(13);
  s.side.free = 0; s.open = false; s.clock = 10;
  G.Home.leave();
  G.Actor.place(G.player, 22, 23);
  for (const a of G.Side.ARCS) if (!['album', 'maple'].includes(a.id)) for (const q of a.steps) s.side.seen[q.id] = 1;
  assert.equal(G.Side.due(s), 'maple1', '柳三娘的伞先还回来');
  s.side.seen.maple1 = 1;
  assert.equal(G.Side.due(s), 'album1');
  assert.equal(G.Side.ARCS.at(-1).id, 'album', '谁也没排在他后头');
});

test('中秋走回家的路上，他翻开那本册子：一张都没照过就不提', () => {
  const s = year(23);
  assert.equal(!!G.Side.recall(s, 'album'), false);
  A.take(s, 'door', {});
  assert.equal(G.Side.recall(s, 'album'), true, '这会儿他还没进家门，也算');
  assert.ok(G.Story.scene('walk', s).some((l) => /空着半边/.test(l.text)));
  for (const [, l] of G.Lore.WALK.album(s)) assert.ok(l.length <= 34);
});

test('老页面读过再存回来：新姿势、新衣裳的那几张还是原样；在老页面里重照了、补上他的，照她后来的', () => {
  const s = year(40, 24), pic = (more) => Object.assign({ day: 30, at: 12.5, sky: '晴天', theme: '', her: ['', ''], him: ['', '', ''], pose: 'side', frame: 'plain', line: 0 }, more);
  Object.assign(s.album.pics, { door: pic({ pose: 'hug', her: ['tianyi', ''], him: ['xingdou', '', ''], line: 3 }), pier: pic({ her: ['gungun', ''], him: null }), tree: pic({ pose: 'hand' }), field: pic({ pose: 'spin' }) });
  const raw = JSON.parse(G.serialize(s)), want = JSON.parse(JSON.stringify(s.album.pics)), OLD = ['side', 'hand', 'lean', 'look', 'cheer', 'cat'];
  assert.deepEqual(Object.keys(raw.shots), ['door', 'pier', 'field'], '认得的不用抄');
  assert.equal('shots' in s, false, '手里这局不动');
  // 2.4 读一遍：不认识的都当平常的，别的字段原样留着
  const known = (id) => (id && ((G.CLOTHES[id] || {}).rack || (G.CLOTHES[(G.HIS[id] || {}).pair] || {}).rack) ? '' : id);
  for (const p of Object.values(raw.album.pics)) Object.assign(p, { pose: OLD.includes(p.pose) ? p.pose : 'side', her: p.her.map(known), him: p.him && p.him.map(known), line: p.line < 3 ? p.line : 0 });
  assert.equal(raw.album.pics.door.pose, 'side');
  const back = G.deserialize(JSON.stringify(raw));
  assert.deepEqual(back.album.pics, want);
  assert.equal('shots' in back, false);
  // 在老页面里补上了他、另照了一张
  raw.album.pics.pier.him = ['', '', '']; raw.album.pics.pier.late = 38;
  Object.assign(raw.album.pics.door, { day: 39, pose: 'cheer' });
  const later = G.deserialize(JSON.stringify(raw)).album.pics;
  assert.deepEqual([later.pier.him, later.pier.late, later.pier.her[0], later.door.pose, later.door.her[0]], [['', '', ''], 38, 'gungun', 'cheer', '']);
  // 坏的底不认
  for (const bad of [3, [], { door: 7 }, { door: [30, 12.5] }, { door: [30, 12.5, 'fly', ['x'], 5] }, { nowhere: [1, 2, 'hug', [], []] }]) {
    raw.shots = bad; raw.album.pics.door = pic({});
    assert.deepEqual(G.deserialize(JSON.stringify(raw)).album.pics.door, pic({}));
  }
});
