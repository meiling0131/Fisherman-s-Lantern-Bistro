'use strict';
// 小屋四级接东厢房、五级圈小院：一间一间怎么隔、月洞门开在哪儿、老布置升上去动不动、院子里能摆什么。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05, H = G.Home, D = G.Decor;

function start(o) {
  const q = Object.assign({ day: 25, clock: 10, lv: 6, cot: 5, coins: 999999 }, o), s = fresh(1);
  s.day = q.day; s.daily = G.newDaily(q.day); s.clock = q.clock; s.coins = q.coins;
  s.buildings.restaurant = q.lv; s.buildings.cottage = q.cot;
  s.tale.from = 1; s.tale.read = 9; s.gate.free = 1;
  G.Sim.init(s);
  return s;
}
const been = (s) => Object.assign(s.flags, { in_wing: true, in_yard: true });      // 两间都进去看过了
const run = (seconds, cond) => { for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; } return false; };
const set = (s, id, x, y, r) => { D.give(s, id); return D.put(s, id, x, y, r); };
const thing = (kind) => H.map.objects.find((o) => o.kind === kind);
const goes = (x, y) => !!G.Path.find(H.map, 4, H.map.h - 2, x, y);
const where = (s) => JSON.stringify([s.home.put, s.home.fix, D.plan(s).things.filter((t) => !t.yard).map((t) => [t.kind, t.x, t.y, t.r || 0]), D.plan(s).spare]);
/** 三级的屋子，乱七八糟摆满：原来的摆设也挪过。seed 换一个就是另一屋，tries 是试着塞几回。 */
function crammed(seed, tries = 500) {
  const s = start({ cot: 3 }), ids = Object.keys(G.FURNITURE).filter((id) => ['floor', 'rug', 'wall'].includes(G.FURNITURE[id].on));
  G.setSeed(seed);
  for (let i = 0; i < 40; i++) { const id = G.pick(Object.keys(G.FIXTURES)), r = G.randInt(0, 3); D.move(s, id, G.randInt(1, 21), G.randInt(0, 13), r === 1 && G.FIXTURES[id].out ? 0 : r); }      // 窗开在东墙上的，接上厢房要另找地方，见 homespin
  for (let i = 0; i < tries; i++) { const id = G.pick(ids), r = G.randInt(0, 3); D.give(s, id); if (!D.put(s, id, G.randInt(1, 21), G.randInt(0, 14), r === 1 && G.FURNITURE[id].on === 'wall' ? 0 : r)) s.home.own[id]--; }      // 挂东墙上的要给月洞门让地方，那是 homespin.test.js 管的
  return s;
}

// ---------- 造价、日子 ----------

test('四级、五级：十五万、二十八万，都要小馆 6 级；木头石头跟同价的楼差不多', () => {
  const def = G.BUILDINGS.cottage, [wing, yard] = def.levels.slice(4);
  assert.equal(def.max, 5);
  assert.deepEqual([wing.coins, yard.coins, def.req[4], def.req[5]], [150000, 280000, 6, 6]);
  const inn = G.BUILDINGS.inn.levels;
  assert.ok(wing.wood >= inn[4].wood * 0.8 && wing.wood <= inn[4].wood && wing.stone >= inn[4].stone * 0.8 && wing.stone <= inn[4].stone);
  assert.ok(yard.wood > wing.wood && yard.wood <= inn[5].wood && yard.stone > wing.stone && yard.stone <= inn[5].stone);
  for (const lv of [4, 5]) { assert.ok(G.buildingEffect('cottage', lv).length > 8 && G.doneText('cottage', lv).length > 4); assert.ok(def.size[lv][0] > def.size[lv - 1][0] && def.size[lv][1] === 16); }
});

test('头些天盖不了：厢房第 15 天、小院第 22 天放开，说得出那天有什么事；早先的存档不拦', () => {
  const s = start({ day: 14, cot: 3 }), why = () => G.Building.canUpgrade(s, 'cottage').reasons;
  s.gate.free = 0; s.wood = s.stone = 9999;
  assert.equal(why()[0].code, 'gate');
  assert.match(why()[0].text, /明天称过了斤两/);
  s.day = 15;
  assert.equal(G.Building.canUpgrade(s, 'cottage').ok, true);
  s.buildings.cottage = 4;
  assert.match(why()[0].text, /再过 7 天，开了渔/);
  s.day = 22;
  assert.equal(G.Building.canUpgrade(s, 'cottage').ok, true);
  s.day = 14; s.gate.free = 1;
  assert.equal(G.Building.canUpgrade(s, 'cottage').ok, true);
  s.buildings.restaurant = 5;
  assert.equal(why()[0].code, 'restaurant');
});

// ---------- 老布置 ----------

test('三级时摆好的一屋子，升上去一件不挪；存一回再读，还是一件不挪', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let s = crammed(seed);
    assert.ok(s.home.put.length > 25, `第 ${seed} 屋摆得不够满`);
    const was = where(s);
    for (const cot of [4, 5]) {
      s.buildings.cottage = cot;
      assert.equal(where(s), was, `第 ${seed} 屋升到 ${cot} 级就变了`);
      H.enter(); H.leave();
      s = G.deserialize(G.serialize(s));
      assert.equal(where(s), was, `第 ${seed} 屋 ${cot} 级读档就变了`);
      G.Sim.init(s);
    }
  }
});

test('月洞门开在老家具没挡着的地方，走得过去；定下来就不再变', () => {
  let shut = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const s = crammed(seed, 90);
    s.buildings.cottage = 5;
    H.enter();
    const at = H.map.gates.map((g) => g.y);
    if (!goes(24, at[0]) && !goes(24, at[0] + 1)) { shut++; continue; }
    assert.ok(goes(37, at[1]) || goes(37, at[1] + 1), `第 ${seed} 屋进不了院子`);
    assert.deepEqual(s.home.gate, at);
    set(s, 'stool', 24, at[0]);
    H.refresh();
    assert.deepEqual(H.map.gates.map((g) => g.y), at);
  }
  assert.ok(shut <= 1, `${shut} 屋一处能开门的地方都没有`);
  const s = start();
  H.enter();
  assert.deepEqual(H.map.gates.map((g) => [g.x, g.y]), [[23, 7], [36, 7]], '空屋子开在正当中');
});

test('靠东墙摆了一溜，一处都过不去：别的照样能摆，挪开一件门就通了', () => {
  let s = start({ cot: 3 });
  for (let y = 2; y < 15; y++) assert.ok(set(s, 'vat', 22, y), `${y}`);
  const was = where(s);
  s.buildings.cottage = 4;
  s = G.deserialize(G.serialize(s));
  G.Sim.init(s);
  assert.equal(where(s), was);
  H.enter();
  const y = H.map.gates[0].y;
  assert.ok(!goes(24, y) && !goes(24, y + 1));
  assert.deepEqual(s.home.gate, []);
  assert.equal(set(s, 'orchid', 10, 10), true, '厢房过不去，不耽误在正屋里摆');
  assert.match(D.why(s, 'bed', 28, 5), /走不到东厢房/);
  const i = s.home.put.findIndex((q) => q.y === 4 && q.id === 'vat');
  assert.equal(D.take(s, i), true);
  H.refresh();
  assert.ok(goes(24, H.map.gates[0].y) || goes(24, H.map.gates[0].y + 1), '挪开一件就通了');
  assert.equal(s.home.gate.length, 1);
  assert.match(D.why(s, 'vat', 22, 4), /走不到东厢房/, '通了以后就不许再堵上');
});

// ---------- 一间一间 ----------

test('中间那道墙：落地的、铺的、挂的都不许跨过去；门洞留着', () => {
  const s = start();
  H.enter();
  for (const id of ['bookcase', 'peonyrug', 'village_photo']) { D.give(s, id); const y = G.FURNITURE[id].on === 'wall' ? 1 : 4; assert.match(D.why(s, id, 22, y), /墙/, id); assert.equal(D.why(s, id, 25, y), '', id); }
  D.give(s, 'stool');
  assert.ok(D.why(s, 'stool', 23, 7), '门洞里');
  assert.ok(D.why(s, 'stool', 36, 4), '墙里');
  assert.equal(D.why(s, 'lamps', 16, 0), '');
  assert.match(D.why(s, 'lamps', 18, 0), /墙/);
  assert.equal(D.why(s, 'lamps', 27, 0), '', '心愿灯也能挂到厢房梁上');
  for (let y = 2; y < 15; y++) if (y !== 7 && y !== 8) assert.equal(G.Map.walkable(H.map, 23, y), false);
});

test('院子里没有墙挂；床、暖炉不许搬出去；井和柿子树只在院子里挪', () => {
  const s = start();
  D.give(s, 'hat'); D.give(s, 'rocker'); D.give(s, 'peonyrug');
  assert.match(D.why(s, 'hat', 40, 1), /院子/);
  assert.match(D.why(s, 'window', 40, 1), /院子/);
  for (const id of ['bed', 'heater']) { assert.ok(D.why(s, id, 42, id === 'bed' ? 6 : 2), id); assert.equal(D.why(s, id, 28, id === 'bed' ? 6 : 2), '', id); }
  assert.equal(D.why(s, 'rocker', 42, 9), '');
  assert.equal(D.why(s, 'peonyrug', 41, 9), '', '毯子铺在院子里也行');
  for (const [id, x, y] of [['well', 45, 9], ['persimmon', 39, 12]]) {
    assert.match(D.why(s, id, 10, 9), /院子/, id);
    assert.equal(D.move(s, id, x, y), true, id);
    assert.equal(D.take(s, id), false, `${id} 收不起来`);
    assert.ok(G.FIXTURES[id].name && G.FIXTURES[id].text.length <= 24);
  }
  assert.deepEqual(D.plan(Object.assign(s, { buildings: Object.assign({}, s.buildings, { cottage: 4 }) })).things.filter((t) => t.kind === 'well'), [], '没有院子就没有井');
});

test('怎么乱摆，三间屋、两扇门、井和树、床和桌都走得到', () => {
  const ids = Object.keys(G.FURNITURE).filter((id) => G.FURNITURE[id].on === 'floor');
  for (const cot of [4, 5]) for (let seed = 1; seed <= 3; seed++) {
    const s = start({ cot }), [w] = H.size(s);
    G.setSeed(seed);
    H.enter();
    for (let i = 0; i < 700; i++) {
      if (i % 5 === 0) { D.move(s, G.pick(Object.keys(G.FIXTURES)), G.randInt(1, w - 2), G.randInt(0, 14), G.randInt(0, 3)); continue; }
      const id = G.pick(ids);
      D.give(s, id);
      if (!D.put(s, id, G.randInt(1, w - 2), G.randInt(2, 14), G.randInt(0, 3))) s.home.own[id]--;
    }
    H.refresh();
    for (const o of H.map.objects.filter((q) => q.act && q.act !== 'furn')) assert.ok(o.stands.some((t) => goes(t.x, t.y)), `${cot} 级第 ${seed} 屋：走不到 ${o.kind}`);
    for (const g of H.map.gates) assert.ok(goes(g.x + 1, g.y) || goes(g.x + 1, g.y + 1), `${cot} 级第 ${seed} 屋：门洞过不去`);
    assert.equal(where(G.deserialize(G.serialize(s))), where(s));
  }
});

// ---------- 走动 ----------

test('院子自己有扇门，也能出去；大按钮上的「出门」指最近的那扇', () => {
  const s = start({ day: 40 });
  s.flags.decor = s.wear.seen = s.flags.hopes = 1; s.lots = 0; s.tale.read = 99; been(s);
  H.enter();
  const doors = H.map.objects.filter((o) => o.act === 'door');
  assert.deepEqual(doors.map((o) => [o.x, o.y]), [[4, 15], [43, 15]]);
  G.Actor.place(G.player, 42, 9);
  assert.equal(H.guide().obj, doors[1]);
  G.Sim.visit(doors[1]);
  assert.ok(run(20, () => !H.inside), '从院门出去了');
  assert.deepEqual(G.Actor.tileOf(G.player), G.map.spots.home);
  H.enter();
  assert.deepEqual(G.Actor.tileOf(G.player), { x: 4, y: 14 }, '进来还是从正门');
  assert.equal(H.guide().obj.x, 4);
  D.give(s, 'stool', 9);
  assert.match(D.why(s, 'stool', 43, 14), /门口/);
});

test('床挪到厢房去睡：走到那儿躺下，第二天从那儿醒', () => {
  const s = start({ clock: 22.4 });
  s.open = false;
  assert.equal(D.move(s, 'bed', 30, 3, 1), true);
  const log = record('ui:open');
  H.enter();
  assert.ok(run(20, () => log.some((e) => e.p.panel === 'sleep')), '自己走到厢房的床边');
  assert.ok(G.Actor.tileOf(G.player).x >= 29);
  G.Sim.nextDay();
  assert.equal(H.inside, true);
  run(3);
  assert.ok(G.Actor.tileOf(G.player).x >= 29, '从厢房起来');
  G.Sim.visit(H.map.objects.find((o) => o.act === 'door'));
  assert.ok(run(25, () => !H.inside));
});

test('屋子大了走得快一点，一间屋的时候照旧', () => {
  const time = (cot) => { start({ cot }); H.enter(); const at = G.Actor.tileOf(G.player); G.Actor.goTo(G.player, H.map, at.x + (cot > 2 ? 8 : 3), at.y - 2); return G.player.boost; };
  assert.equal(time(2), 1);
  assert.equal(time(3), 1);
  assert.ok(time(4) >= 1.25 && time(5) >= 1.25 && time(5) <= 1.5);
  H.leave();
  run(0.1);
  assert.ok(G.player.boost < 1.25, '出了门还是平常的快慢');
});

test('夜里：两道月洞门、院门口都点着灯；厢房不是一片黑', () => {
  start({ clock: 21 });
  H.enter();
  const near = (x, y) => H.map.lights.some((l) => G.dist(l.x, l.y, x * 16, y * 16) < 40);
  for (const g of H.map.gates) assert.ok(near(g.x + 0.5, g.y + 1), `门洞 ${g.x}`);
  assert.ok(near(43.5, 14.5), '院门口');
});

test('井边、树下都能碰一碰；秋天树上的柿子一天能摘一回', () => {
  const s = start({ clock: 10 }), log = record('toast');
  H.enter();
  const tap = (kind) => { const n = log.length; G.Sim.visit(thing(kind)); assert.ok(run(20, () => log.length > n), kind); return log[log.length - 1].p.text; };
  assert.ok(tap('well').length > 4);
  const look = G.Year.look;
  try {
    G.Year.look = () => 'autumn';
    const had = s.inv.persimmon || 0;
    tap('persimmon');
    const got = s.inv.persimmon - had;
    assert.ok(got >= 1 && got <= 3);
    tap('persimmon');
    assert.equal(s.inv.persimmon - had, got, '一天一回');
    G.Year.look = () => 'summer';
    s.daily = G.newDaily(26);
    tap('persimmon');
    assert.equal(s.inv.persimmon - had, got, '不是时候，没有');
  } finally { G.Year.look = look; }
});

test('存档里门洞记坏了：重新挑一处，不报错', () => {
  for (const gate of [undefined, null, 'x', [99, -4], [7.5], [{}], 3]) {
    const s = start(), raw = JSON.parse(G.serialize(s));
    raw.home.gate = gate;
    const t = G.deserialize(JSON.stringify(raw));
    assert.deepEqual(t.home.gate, []);
    G.Sim.init(t);
    H.enter();
    assert.deepEqual(t.home.gate, [7, 7]);
  }
});

test('刚接好的那间先去看：桌上天天有的条子、签筒里的签、没翻过的家具册，都等看过了再说；信还在它前头', () => {
  const s = start({ cot: 5, clock: 9 }), { offer } = G.Booking, { mail } = G.Tale;
  delete s.flags.in_wing; delete s.flags.in_yard; delete s.flags.decor;
  s.flags.hopes = true; s.lots = 3; s.daily.cards = [];
  try {
    G.Booking.offer = () => [{}]; G.Tale.mail = () => null;
    H.enter();
    assert.match(H.guide().label, /厢房/);
    s.flags.in_wing = true;
    assert.match(H.guide().label, /小院/);
    G.Tale.mail = () => ({});
    assert.equal(H.guide().label, '看看桌上的信');
    G.Tale.mail = () => null; s.flags.in_yard = true;
    assert.equal(H.guide().label, '看看桌上的条子');
    H.leave();
  } finally { G.Booking.offer = offer; G.Tale.mail = mail; }
});

test('刚接好的那间：大按钮领着去看一眼，头一回踏进去说一句，往后不再提', () => {
  const s = start({ cot: 4 }), seen = record('home:room');
  Object.assign(s.flags, { hopes: true, decor: true }); s.wear.seen = 1; s.lots = 0; s.tale.read = 99;
  H.enter();
  const g = H.guide();
  assert.match(g.label, /厢房/);
  assert.ok(g.label.length <= 8 && g.obj.act === 'room');
  assert.notEqual(H.visit(g.obj), 'blocked');
  assert.ok(run(20, () => seen.length), '走到了');
  assert.equal(seen[0].p.id, 'wing');
  assert.ok(seen[0].p.text.length <= 34);
  assert.equal(H.guide().label, '出门');
  s.buildings.cottage = 5; H.refresh();
  assert.match(H.guide().label, /小院/);
  H.visit(H.guide().obj);
  assert.ok(run(20, () => seen.length === 2));
  for (const x of [5, 28, 42]) { G.Actor.place(G.player, x, 9); run(0.2); }
  assert.equal(seen.length, 2, '只说头一回');
  assert.equal(H.guide().label, '出门');
  // 门洞叫东西挡着，去不了的时候不领人去撞墙
  const k = start({ cot: 4 });
  Object.assign(k.flags, { hopes: true, decor: true }); k.wear.seen = 1; k.lots = 0; k.tale.read = 99;
  for (let y = 2; y < 15; y++) set(k, 'ricejar', 22, y);
  H.enter();
  assert.equal(H.guide().label, '出门');
});
