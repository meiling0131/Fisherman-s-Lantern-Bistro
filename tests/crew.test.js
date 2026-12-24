'use strict';
// 渔船：雇来的船工一天开一趟。船停在哪儿、什么时候出去回来、三种差事各带回什么、一天挣多少、存档。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');
require('../js/art/crewbook.js');      // 日记那一册，晚到的

const C = G.Crew, R = G.Residents;
/**
 * 渔船 lv 级、hands 位船工的一局，第 day 天早上 6 点。o：skill 手艺几级，lights 听过几盏灯的故事，job 差事，inv 仓库里有什么，cap 仓库几级，gifts 每人的本事，
 * fresh 渔船那条支线还没听。别的故事都讲完了，店里也没有客人来，单看船。
 */
function bay(lv = 1, hands = 1, o = {}) {
  const s = fresh(o.seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 4, storage: 5, storage2: o.cap || 5, storage3: o.cap || 5, pier: 3, dock: 5, road: 3, trawler: lv, house1: 3, house2: 3, house3: 3, house4: 3 });
  Object.assign(s, { day: o.day || 26, coins: o.coins == null ? 5000 : o.coins }); Object.assign(s.tale, { from: 1, home: 24 }); s.side.free = s.gate.free = 1; s.stats.served = 9999; s.quest.index = 99;
  s.daily = G.newDaily(s.day);
  for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) if (!(id.startsWith('light') && +id.slice(5) > (o.lights == null ? 6 : o.lights)) && !(o.fresh && id.startsWith('crew'))) s.side.seen[id] = 24;
  Object.assign(s.crew, { job: o.job || 'fish' }, o.crew);
  Object.assign(s.inv, o.inv);
  G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.soonUntil = 0; G.CUSTOMER.residentMeal = 0;
  G.Sim.init(s);
  G.Home.leave();
  s.residents.slice(0, hands).forEach((r, i) => { r.lv = o.skill || 1; r.job = 'sailor'; if (o.gifts) r.sea = { k: o.gifts[i], n: 0 }; });
  return s;
}
const npcOf = (r) => G.npcs.find((n) => n.res === r);
function run(seconds, cond, dt = 0.05) { let t = 0; for (; t < seconds && !(cond && cond()); t += dt) G.Sim.update(dt); return t; }
const until = (h) => run(900, () => G.state.clock >= h || G.Sim.dayOver);
const plain = (goods) => Object.keys(goods).reduce((n, id) => n + goods[id] * G.Bazaar.plain(id), 0);
const hands = (s) => s.residents.filter((r) => r.job === 'sailor');
/** 只算账，不看人走路：解缆、靠岸、都搬完。返回这一趟的账。 */
function trip(s) { s.clock = C.CAST; C.cast(s); s.clock = C.landAt(s); C.land(s); const d = JSON.parse(JSON.stringify(s.daily.crew)); C.settle(s); return d; }
const wages = (s) => hands(s).reduce((n, r) => n + R.wage(s, r, 'sailor'), 0);
/** 一直过到第二天早上。 */
function sleep(s) { G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave(); return s; }

// ---------- 船和人 ----------

test('造船：要船坞 3 级、小馆 5 级，故事讲到了才行；四级，越往后越贵', () => {
  const s = fresh(), def = G.BUILDINGS.trawler;
  Object.assign(s, { coins: 9e6, wood: 9e4, stone: 9e4, day: 20 }); s.tale.from = 1; s.gate.free = 1; s.side.free = 1;
  Object.assign(s.buildings, { restaurant: 5, pier: 3, dock: 2 });
  assert.equal(def.max, 4);
  assert.deepEqual(def.levels.slice(1).map((c) => c.coins), [30000, 80000, 170000, 300000]);
  assert.match(G.Building.canUpgrade(s, 'trawler').reasons.map((r) => r.code).join(), /story/, '老存档也要从头听');
  s.side.seen.crew1 = s.side.seen.crew2 = 24;
  assert.deepEqual(G.Building.canUpgrade(s, 'trawler').reasons.map((r) => r.code), ['need']);
  s.buildings.dock = 3;
  assert.equal(G.Building.canUpgrade(s, 'trawler').ok, true);
  s.buildings.restaurant = 4;
  assert.equal(G.Building.canUpgrade(s, 'trawler').ok, false);
  for (let lv = 1; lv <= 4; lv++) assert.ok(G.buildingEffect('trawler', lv) && G.doneText('trawler', lv), String(lv));
});

test('船几级能请几位：一位、两位、三位、三位；没有船就没有这份工', () => {
  const s = bay(0, 0);
  assert.equal(R.known(s, 'sailor'), false);
  assert.deepEqual([1, 2, 3, 4].map((lv) => { s.buildings.trawler = lv; return R.max(s, 'sailor'); }), [1, 2, 3, 3]);
  s.buildings.trawler = 2;
  assert.ok(R.openings(s).includes('sailor'));
  assert.ok(R.assign(s, s.residents[0].id, 'sailor') && R.assign(s, s.residents[1].id, 'sailor'));
  assert.equal(R.assign(s, s.residents[2].id, 'sailor'), false);
  assert.ok(G.JOBS.sailor.wage > G.JOBS.fisher.wage, '工钱比渔夫高一点');
});

test('三位船工，三样本事都不一样；出海多了，本事自己长；换了岗也还记得', () => {
  const s = bay(3, 0), log = record('crew:grow');
  for (let i = 0; i < 3; i++) R.assign(s, s.residents[i].id, 'sailor');
  const all = hands(s);
  assert.equal(new Set(all.map((r) => C.gift(s, r))).size, 3);
  for (const r of all) assert.ok(C.GIFTS[C.gift(s, r)], '每人一样');
  assert.equal(C.stars(all[0]), 1);
  for (let k = 0; k < 8; k++) { trip(s); s.day++; s.daily = G.newDaily(s.day); }
  assert.equal(C.stars(all[0]), 2);
  assert.equal(log.length, 3);
  const k = C.gift(s, all[0]);
  R.assign(s, all[0].id, 'fisher'); R.assign(s, all[0].id, 'sailor');
  assert.equal(C.gift(s, all[0]), k);
  assert.equal(all[0].sea.n, 8);
});

test('没人的船不开；没有船，一天照过', () => {
  const s = bay(2, 0), t = bay(0, 0);
  for (const q of [s, t]) {
    G.Sim.init(q); G.Home.leave();
    until(17);
    assert.equal(q.daily.crew.on, 0);
    assert.equal(C.phase(q).st, 'moor');
    assert.equal(q.crew.trips, 0);
  }
});

// ---------- 一天 ----------

test('清早上船、解缆，下午靠岸，一篓一篓送回去，正好在两市中间', () => {
  const s = bay(3, 3), log = record('crew:aboard', 'crew:cast', 'crew:back', 'resident:haul');
  const seen = [];
  run(900, () => { const st = C.phase(s).st; if (seen[seen.length - 1] !== st) seen.push(st); return s.clock >= 6.55; });
  assert.equal(log.filter((e) => e.evt === 'crew:aboard').length, 3, '解缆以前三位都上了船');
  assert.ok(hands(s).every((r) => npcOf(r).inside && npcOf(r).sea));
  run(900, () => { const st = C.phase(s).st; if (seen[seen.length - 1] !== st) seen.push(st); return s.clock >= 15.9; });
  assert.deepEqual(seen, ['moor', 'leave', 'gone', 'come']);
  assert.equal(s.daily.crew.on, 1);
  assert.equal(s.crew.trips, 0, '还没回来，不算一趟');
  const fish = G.fishCount(s);
  until(16.45);
  assert.equal(C.phase(s).st, 'moor');
  assert.equal(log.filter((e) => e.evt === 'crew:back').length, 1);
  until(17);
  assert.equal(s.daily.crew.on, 3, '开晚市以前都搬完了');
  assert.ok(log.filter((e) => e.evt === 'resident:haul' && e.p.resident.job === 'sailor').length >= 3, '是人背回去的');
  assert.ok(G.fishCount(s) > fish);
  assert.equal(s.daily.log.crew, G.fishCount(s) - fish, '记着是渔船带回来的');
  assert.ok(hands(s).every((r) => !npcOf(r).inside && !npcOf(r).sea && !R.bag(r)));
  assert.equal(s.crew.trips, 1);
});

test('卸货：一篓一篓先从船上提到沙滩，船空了再往仓库送；走到一半存档，一条也不少', () => {
  const s = bay(4, 3, { skill: 3 }), d = () => G.state.daily.crew, pile = () => G.sum(d().goods) - d().ship;
  run(900, () => d().on === 2);
  const all = d().all, fish = G.fishCount(s);
  assert.ok(all > 20);
  assert.ok(d().ship >= all - C.basket(d()) && pile() === 0, '刚靠岸，头一位手上一篓，别的都还在船上');
  run(60, () => d().ship < all / 2);
  assert.equal(G.fishCount(s), fish, '船没空，先不往仓库送');
  const mid = G.deserialize(G.serialize(s));                                       // 有的在船上，有的在沙滩上，有的在手上
  let peak = 0;
  const took = run(120, () => { peak = Math.max(peak, pile()); return d().on === 3; });
  assert.ok(peak > all / 2, `沙滩上堆起来过：${peak} / ${all}`);
  assert.ok(took > 4 && took < 40, String(took));
  assert.equal(G.fishCount(s), fish + all);
  G.bus.clear(); G.Sim.init(mid); G.Home.leave();
  run(120, () => d().on === 3);
  assert.equal(G.fishCount(mid), fish + all, '接着搬，一条不少');
});

test('天天都在收了午市以后、开晚市以前回来；风大的日子晚一点', () => {
  const s = bay(2, 2);
  let rough = 0;
  for (s.day = 5; s.day < 105; s.day++) {
    const at = C.landAt(s);
    assert.ok(at >= 15.5 && at <= 16.5, String(at));
    if (C.rough(s)) { rough++; assert.ok(at > C.BACK); } else assert.equal(at, C.BACK);
  }
  assert.ok(rough > 10 && rough < 50, String(rough));
});

test('当天才雇的：赶得上就当天去，过了中午就明天再去', () => {
  const s = bay(1, 0);
  until(9);
  assert.equal(s.daily.crew.on, 0);
  R.assign(s, s.residents[0].id, 'sailor');
  until(10);
  assert.equal(s.daily.crew.on, 1, '走到船上就解缆');
  const full = bay(1, 1), a = trip(full), b = (() => { const q = bay(1, 1); q.clock = 11; C.cast(q); q.clock = C.landAt(q); C.land(q); return q.daily.crew; })();
  assert.ok(b.coins + plain(b.goods) < a.coins + plain(a.goods), '晚去的，少打一点');
  const t = bay(1, 0);
  until(12.5);
  R.assign(t, t.residents[0].id, 'sailor');
  until(14);
  assert.equal(t.daily.crew.on, 0);
  assert.equal(R.wageBill(t), 0, '没出海的日子不要工钱');
});

test('在外头的时候换岗：等船回来再说；船上的人点不着', () => {
  const s = bay(1, 1), r = hands(s)[0];
  until(9);
  R.assign(s, r.id, 'fisher');
  run(3);
  const n = npcOf(r);
  assert.equal(n.sea, true);
  assert.equal(R.pick(n.actor.x, n.actor.y), null);
  assert.match(R.status(s, r), /湾口打鱼/);
  until(17);
  assert.equal(n.sea, false);
  assert.equal(s.crew.trips, 1);
  assert.equal(r.job, 'fisher');
});

test('早早睡下：这一趟的东西和钱一样不少；天亮了船在原处', () => {
  for (const h of [6.1, 9, 15.8, 16.2]) {
    const s = bay(2, 2), fish = G.fishCount(s);
    until(h);
    G.Sim.sleep();
    assert.equal(s.daily.crew.on, 3, String(h));
    assert.ok(G.fishCount(s) > fish && s.daily.crew.coins > 0, String(h));
    assert.equal(G.Sim.summary.crew, s.daily.crew.coins);
    assert.equal(G.Sim.summary.earned, 0, '跟自己出海一样，不算进小馆的营业收入');
    assert.ok(hands(s).every((r) => !R.bag(r)));
    G.Sim.nextDay(); G.Home.leave();
    assert.equal(s.daily.crew.on, 0);
    assert.equal(C.phase(s).st, 'moor');
    assert.equal(s.crew.trips, 1);
  }
});

test('她在外镇、在海上：渔船照样回来，东西进的是家里', () => {
  for (const at of ['sand', 'sea']) {
    const s = bay(2, 2);
    s.towns.sand.been = 1; s.side.seen.sea2 = 24;
    until(8);
    const home = G.fishCount(s);
    if (at === 'sea') { assert.equal(G.Sea.why(s), ''); G.Sea.go(s, {}); G.Sea.trip.wait = 1e9; Object.assign(G.player, { x: 84 * 16, y: 64 * 16 }); } else assert.ok(G.Town.go('sand'));
    assert.equal(G.Town.at, at);
    run(4000, () => s.clock >= 17.2 || !G.Town.at);
    assert.equal(G.Town.at, at, '人还在外头');
    assert.equal(s.daily.crew.on, 3);
    assert.ok(s.inv.hairtail || s.inv.grouper || s.inv.sailfish || G.fishCount(s) > home);
    assert.deepEqual(Object.keys(G.Town.pack || {}), []);
    if (at === 'sea') G.Sea.back(''); else G.Town.back();
  }
});

test('她自己也出了海：渔船就在那片海上，不压礁石、不压别人的船，来去不跳；探路去了图外头，看不见', () => {
  const M = G.SeaMap;
  for (const id of Object.keys(C.SEAS)) {
    const q = C.SEAS[id], s = bay(4, 3, { lights: q.chart ? 6 : q.lamps, crew: { sea: id, found: C.CHART } }), sea = { n: G.Sea.known(s).length, village: G.map };
    assert.equal(C.seaOf(s), id);
    assert.deepEqual([C.spot(s).x - M.HOME.x, C.spot(s).y - M.HOME.y], [C.where(s).x, C.where(s).y], '停着的时候在泊位上');
    s.clock = C.CAST; C.cast(s);
    let last = null;
    for (s.clock = 6.61; s.clock < C.landAt(s); s.clock += 0.01) {
      const at = C.spot(s), why = `${id} ${s.clock.toFixed(2)} 点 ${at.x.toFixed(1)},${at.y.toFixed(1)}`;
      if (C.phase(s).st === 'gone') assert.ok(M.open(sea, at.x, at.y, 1.4), why);
      if (last) assert.ok(Math.hypot(at.x - last.x, at.y - last.y) < 4, `${why} 一下子跳开了`);
      last = at;
    }
  }
  const s = bay(4, 3, { job: 'scout' });
  s.clock = C.CAST; C.cast(s); s.clock = 11;
  assert.equal(C.spot(s), null);
});

test('海上碰见自家的渔船：喊一声，扔两条鱼过来，一天一回；两条船不叠在一起；日记里记着', () => {
  const s = bay(2, 2, { crew: { sea: 'pearl', trips: 5 } }), log = record('crew:hail'), put = (x, y) => Object.assign(G.player, { x: x * 16, y: y * 16, vx: 0, vy: 0 });
  until(8);
  assert.ok(G.Sea.go(s, {})); G.Sea.trip.wait = 1e9;
  until(10);
  assert.equal(log.length, 0, '离得远，看不见');
  const fish = G.fishCount(s);
  put(C.spot(s).x, C.spot(s).y - 4);
  run(0.2);
  assert.equal(log.length, 1);
  assert.equal(G.sum(G.Sea.trip.got), 2, '算在她这一趟的账上');
  put(C.spot(s).x, C.spot(s).y);
  run(1);
  const at = C.spot(s), off = Math.hypot(G.player.x / 16 - at.x, G.player.y / 16 - at.y);
  assert.ok(off > 1.4, `挨住了，不钻到船底下去：${off.toFixed(1)}`);
  run(30);
  assert.equal(log.length, 1, '一天一回');
  G.Sea.back('');
  assert.equal(G.fishCount(s), fish + 2);
  until(17);
  assert.match(s.crew.log[0].id, /^met/);
  assert.ok(C.read(s.crew.log[0]).length);
});

test('渔船进出海湾的时候，她的船停在哪儿都行：让开一点，不会给挤到岸上去', () => {
  const M = G.SeaMap;
  for (let vx = 36; vx <= 46; vx += 1) for (const vy of [33.5, 35, 36.5, 38]) {
    const s = bay(4, 3), x = vx + M.HOME.x, y = vy + M.HOME.y;
    if (M.dry(G.map, x - 0.6, y - 0.6) || M.dry(G.map, x + 0.6, y - 0.6) || M.dry(G.map, x - 0.6, y + 0.6) || M.dry(G.map, x + 0.6, y + 0.6)) continue;
    s.clock = C.CAST; C.cast(s); s.daily.crew.met = 1; s.clock = C.landAt(s) - 0.46;
    assert.ok(G.Sea.go(s, {})); G.Sea.trip.wait = 1e9;
    Object.assign(G.player, { x: x * 16, y: y * 16, vx: 0, vy: 0 });
    run(90, () => s.clock > C.landAt(s) + 0.05);
    assert.equal(M.dry(G.map.village, G.player.x / 16, G.player.y / 16), false, `停在 ${vx},${vy}`);
    const x0 = G.player.x, y0 = G.player.y;
    let far = 0;
    for (const [dx, dy] of [[-1, 0], [0, 1], [1, 0]]) { Object.assign(G.player, { x: x0, y: y0, vx: 0, vy: 0 }); G.Sim.steer(dx, dy); run(2); G.Sim.steer(0, 0); far = Math.max(far, Math.hypot(G.player.x - x0, G.player.y - y0)); }
    assert.ok(far > 24, `停在 ${vx},${vy}，动不了了`);
    G.Sea.back('');
  }
});

test('半路存档再读：船还在外头，人不在村里，下午照样回来', () => {
  const s = bay(2, 2);
  until(10);
  const t = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.bus.clear();
  G.Sim.init(t); G.Home.leave();
  run(0.2);
  assert.equal(C.phase(t).st, 'gone');
  assert.ok(hands(t).every((r) => npcOf(r).sea));
  until(17);
  assert.equal(t.daily.crew.on, 3);
  assert.equal(t.crew.trips, 1);
});

// ---------- 打鱼 ----------

test('打鱼：只去听过灯的海，船也得够大；带回来的是岸上抓不着的', () => {
  const s = bay(4, 3, { lights: 0 });
  assert.deepEqual(C.seas(s).filter((q) => !q.why).map((q) => q.id), ['near']);
  for (const q of C.seas(s).slice(1)) assert.ok(q.why.length <= 30, q.why);
  s.side.seen.light1 = s.side.seen.light2 = 24;
  assert.ok(C.seas(s).filter((q) => !q.why).length >= 2);
  assert.equal(C.sail(s, { sea: 'far' }), false, '还没听过那盏灯');
  assert.equal(C.sail(s, { sea: 'pearl' }), true);
  const d = trip(s);
  assert.ok(G.sum(d.goods) > 0);
  for (const id of Object.keys(d.goods)) assert.ok(C.SEAS.pearl.gets.includes(id), id);
  assert.ok(Object.values(C.SEAS).some((q) => q.gets.includes('sailfish')) && Object.values(C.SEAS).some((q) => q.gets.includes('lobster')));
});

test('点名要的先带；没点名，哪样缺先带哪样；够用了就不带，折成钱', () => {
  const s = bay(4, 3), sea = C.SEAS.reef;
  C.sail(s, { sea: 'reef' });
  C.want(s, 'lobster');
  assert.deepEqual(Object.keys(trip(s).goods), ['lobster']);
  C.want(s, 'lobster');
  s.inv = { lobster: 80, urchin: 80 };
  s.daily = G.newDaily(s.day);
  assert.deepEqual(Object.keys(trip(s).goods), ['grouper']);
  s.inv = Object.fromEntries(sea.gets.map((id) => [id, 90]));
  s.daily = G.newDaily(s.day);
  const d = trip(s);
  assert.equal(G.sum(d.goods), 0);
  assert.ok(d.coins > 5000);
});

test('仓库满着：先补缺的，多出来的在外头卖掉，一条也不硬塞', () => {
  const s = bay(4, 3);
  C.sail(s, { sea: 'far' });
  s.inv = { sardine: G.fishCap(s) };
  const d = trip(s);
  assert.ok(G.sum(d.goods) > 0 && G.sum(d.goods) <= 24, '厨房一条也没有的，挤一挤带几条');
  s.inv = Object.assign({ sardine: G.fishCap(s) }, Object.fromEntries(C.SEAS.far.gets.map((id) => [id, 12])));
  s.daily = G.newDaily(s.day);
  assert.equal(G.sum(trip(s).goods), 0);
});

test('鱼篓里给手抓的留一成半：没点名的，装到八成五就只补缺的；点了名的，装得下都带回来', () => {
  const s = bay(4, 3), few = Object.fromEntries(C.SEAS.far.gets.map((id) => [id, 6])), most = Math.floor(G.fishCap(s) * 0.85);
  C.sail(s, { sea: 'far' });
  s.inv = Object.assign({ sardine: most - G.sum(few) }, few);
  const d = trip(s);
  assert.equal(G.sum(d.goods), 0, '机器、渔夫停手的时候，船也不往里塞');
  assert.ok(d.coins > 5000, '都在外头卖了');
  C.want(s, 'grouper');
  s.daily = G.newDaily(s.day);
  const n = trip(s).goods.grouper;
  assert.ok(n > 20 && n <= G.fishCap(s) - most, `点了名的石斑带回来 ${n} 条`);
});

// ---------- 卖货 ----------

test('卖货：堆得多的先装，每样留几条，鱼宴、订桌要用的不装；价钱比收货摊高三四成', () => {
  const s = bay(4, 3, { job: 'sell', inv: { sardine: 200, bream: 90, tuna: 30, trout: 5 }, gifts: ['eye', 'bold', 'deft'] });
  s.crew.keep = 20;
  const h = C.hold(s);
  assert.equal(h.n, 160, '满级一趟拉走一百六十条');
  assert.ok(h.list.sardine > h.list.bream, '堆得多的先装');
  assert.equal(h.list.trout, undefined, '金鳟不卖');
  const sum = plain(h.list);
  assert.ok(h.coins >= sum * 1.3 && h.coins <= sum * 1.4, `${h.coins} / ${sum}`);
  const before = s.coins;
  s.clock = C.CAST; C.cast(s);
  assert.equal(s.inv.sardine, 200 - h.list.sardine, '一早就装上船了');
  assert.equal(s.coins, before, '钱要等回来');
  s.clock = C.landAt(s); C.land(s);
  assert.equal(s.coins, before + h.coins);
  // 鱼宴、订桌要的
  const t = bay(4, 3, { job: 'sell', inv: { sardine: 60 } });
  t.crew.keep = 20;
  const feast = G.Feast.reserve, book = G.Booking.reserve;
  G.Feast.reserve = () => ({ sardine: 15 }); G.Booking.reserve = () => ({ sardine: 10 });
  try { assert.equal(C.hold(t).list.sardine, 15); } finally { G.Feast.reserve = feast; G.Booking.reserve = book; }
});

test('卖货：划掉的不卖；每样留几条自己定；仓里没得卖，就改去打鱼', () => {
  const s = bay(2, 2, { job: 'sell', inv: { sardine: 100, bream: 100 } });
  C.skip(s, 'bream');
  assert.deepEqual(Object.keys(C.hold(s).list), ['sardine']);
  C.skip(s, 'bream');
  assert.deepEqual(Object.keys(C.hold(s).list).sort(), ['bream', 'sardine']);
  C.sail(s, { keep: 80 });
  assert.equal(C.hold(s).n, 40);
  s.inv = { sardine: 9 };
  const d = trip(s);
  assert.equal(d.job, 'fish');
  assert.equal(s.crew.job, 'sell', '明天照旧');
  assert.ok(d.coins + plain(d.goods) > 0);
});

test('卖货：一船贵货也卖不出金山来', () => {
  const s = bay(4, 3, { job: 'sell', skill: 5, inv: { sailfish: 400, grouper: 400 } }), h = C.hold(s);
  assert.ok(h.n < 160 && h.coins <= 12500, `${h.n} 条 ${h.coins}`);
  assert.ok(h.full === 'coins');
});

// ---------- 探路 ----------

test('探路：每趟一样新的，前头几样小船就到得了，远的要大船；探完了还有零星的', () => {
  const s = bay(1, 1, { job: 'scout', gifts: ['eye'] }), got = [];
  const day = () => { const d = trip(s); if (d.find) got.push(d.find); s.day++; s.daily = G.newDaily(s.day); return d; };
  for (let i = 0; i < 6; i++) day();
  assert.ok(got.length >= 3 && got.length <= 5, got.join());
  assert.ok(C.next(s).why, '再远，船吃不消');
  s.buildings.trawler = 4;
  for (let i = 0; i < 14; i++) day();
  assert.equal(got.length, C.FINDS.length);
  assert.ok(got.length >= 12 && got.length <= 14, '十二三趟探完');
  assert.equal(new Set(got).size, got.length, '一样只有一回');
  assert.equal(C.next(s), null);
  const d = day();
  assert.equal(d.find, '');
  assert.ok(d.coins > 0);
  // 海图拼齐了，多一片海，名字由她起；摆设都到手了
  assert.ok(C.seas(s).find((q) => q.id === 'own' && !q.why));
  assert.equal(C.christen(s, '不着急湾'), true);
  assert.equal(C.seaName(s, 'own'), '不着急湾');
  assert.equal(C.christen(s, '随便'), false);
  for (const f of C.FINDS) if (f.decor) assert.equal(G.Decor.owns(s, f.decor), true, f.id);
});

test('胆大的人在船上，能比船走得远一级', () => {
  const s = bay(1, 1, { job: 'scout', gifts: ['bold'], crew: { found: C.FINDS.findIndex((f) => f.lv === 2) } });
  assert.equal(C.next(s).why, '');
  hands(s)[0].sea.k = 'eye';
  assert.match(C.next(s).why, /船/);
});

// ---------- 账 ----------

/** 连着过 days 天，平均一天净挣多少：钱加上带回来的鱼（按收货摊的价），减去工钱。卖货的货按收货摊的价算本钱以外的那份，见 gross。 */
function earn(s, days, stock) {
  let sum = 0, top = 0;
  for (let i = 0; i < days; i++) {
    if (stock) s.inv = Object.assign({}, stock);
    const d = trip(s), n = d.coins + plain(d.goods) - wages(s);
    sum += n; top = Math.max(top, n);
    s.day++; s.daily = G.newDaily(s.day);
    for (const id of Object.keys(s.inv)) s.inv[id] = Math.min(s.inv[id], 10);      // 厨房天天在用
  }
  return { avg: Math.round(sum / days), top: Math.round(top) };
}
test('一天净挣：一级一位约一千，满级三位好手八千上下，一级比一级多', () => {
  const one = earn(bay(1, 1, { lights: 1 }), 30), two = earn(bay(2, 2, { lights: 3, crew: { sea: 'anchor' } }), 30), three = earn(bay(3, 3, { lights: 5, skill: 3, crew: { sea: 'reef' } }), 30);
  const best = earn(bay(4, 3, { skill: 5, crew: { sea: 'far' } }), 40);
  assert.ok(one.avg > 800 && one.avg < 1250, `一级 ${one.avg}`);
  assert.ok(best.avg > 7200 && best.avg < 9000, `满级 ${best.avg}`);
  assert.ok(best.top < 10500, `最多的一天 ${best.top}`);
  assert.ok(one.avg < two.avg && two.avg < three.avg && three.avg < best.avg, [one, two, three, best].map((q) => q.avg).join());
});
test('一天净挣：卖货不比打鱼多挣，探路少挣一半多，都不亏', () => {
  const stock = { sardine: 85, crucian: 85, shrimp: 85, clam: 85, crab: 85, carp: 85, bass: 85, catfish: 85, bream: 85, squid: 85, tuna: 25, lobster: 40 };
  const sell = earn(bay(4, 3, { skill: 5, job: 'sell' }), 30, stock), scout = earn(bay(4, 3, { skill: 5, job: 'scout' }), 30), least = earn(bay(1, 1, { job: 'scout' }), 30);
  assert.ok(sell.avg > 4000 && sell.avg < 9000, `卖货 ${sell.avg}`);
  assert.ok(scout.avg > 1500 && scout.avg < 5000, `探路 ${scout.avg}`);
  assert.ok(least.avg > 0, `小船探路 ${least.avg}`);
});

// ---------- 定差事、日记 ----------

test('改差事：没出海当天就算，出了海算明天的', () => {
  const s = bay(2, 2, { inv: { sardine: 100 } });
  C.sail(s, { job: 'sell' });
  until(7.5);
  assert.equal(s.daily.crew.job, 'sell');
  C.sail(s, { job: 'scout' });
  assert.equal(s.daily.crew.job, 'sell');
  assert.equal(s.crew.job, 'scout');
  sleep(s); until(7.5);
  assert.equal(s.daily.crew.job, 'scout');
  assert.equal(C.sail(s, { job: '发呆' }), false);
});

test('日记：话还没下到，也照样记带回来什么；只留最近十二条', () => {
  const s = bay(1, 1), { write } = C;
  C.write = null;
  try {
    for (let i = 0; i < 15; i++) { trip(s); s.day++; s.daily = G.newDaily(s.day); }
    assert.equal(s.crew.log.length, 12);
    const e = s.crew.log[s.crew.log.length - 1];
    assert.equal(e.d, s.day - 1);
    assert.equal(e.id, '');
    assert.ok(C.read(e)[0].length > 4, '总有一句话说');
    assert.ok(e.coins >= 0 && e.got && e.who.length === 1);
  } finally { C.write = write; }
});

// ---------- 日记写的话 ----------

const own = () => C.PAGES.filter((p) => !p.reply && !p.find), LETTER = { a: 1, b: 2, c: 3 };

test('日记册：平常的一百多页，探到的一样一页；一句不长，没有两句一样的，话里的人都在船上', () => {
  assert.ok(own().length >= 100, `只有 ${own().length} 页`);
  assert.equal(new Set(C.PAGES.map((p) => p.id)).size, C.PAGES.length);
  const said = new Set();
  for (const p of C.PAGES) {
    assert.ok(p.say.length >= 1 && p.say.length <= 3, p.id);
    for (const t of p.say) {
      assert.ok(t.length <= 34, `${p.id} ${t.length} 字：${t}`);
      assert.ok(!said.has(t), t); said.add(t);
      assert.doesNotMatch(t, /系统|功能|点击|阿舟|[他她]们?说老板/, t);
      for (const [, k] of t.matchAll(/\{(\w+)\}/g)) {
        if (LETTER[k]) assert.ok((p.hands || 1) >= LETTER[k], `${p.id} 里 ${k} 不一定在船上`); else assert.ok(C.GIFTS[k] && p.gift === k, `${p.id} 里的 ${k}`);
        assert.ok(!p.gift || !LETTER[k], `${p.id}：${k} 说不定就是那一位`);
      }
    }
    if (p.season) assert.ok(['spring', 'summer', 'autumn', 'snow'].includes(p.season), p.id);
    if (p.job) assert.ok(C.JOBS[p.job], p.id);
    for (const q of p.sea || []) assert.ok(C.SEAS[q], p.id);
    if (p.reply) assert.ok(!p.job && !p.hands && !p.gift, `${p.id}：隔天说不定换了人、换了差事`);
  }
  assert.deepEqual(C.PAGES.filter((p) => p.find).map((p) => p.find).sort(), C.FINDS.map((f) => f.id).sort());
});

test('日记册：连着的故事一段接一段；问的话两样挑一样，挑哪样、没挑，都有下文', () => {
  const arcs = {};
  for (const p of C.PAGES) if (p.arc) (arcs[p.arc] = arcs[p.arc] || []).push(p.step);
  assert.ok(Object.keys(arcs).length >= 4);
  for (const k of Object.keys(arcs)) assert.deepEqual(arcs[k].sort((a, b) => a - b), arcs[k].map((_, i) => i + 1), k);
  const asks = C.PAGES.filter((p) => p.ask), next = asks.flatMap((p) => p.ask.then);
  assert.ok(asks.length >= 5);
  for (const { id, ask } of asks) {
    assert.equal(ask.picks.length, 2, id); assert.equal(ask.then.length, 3, id);
    assert.ok(ask.text.length >= 8 && ask.text.length <= 26, ask.text);
    for (const t of ask.picks) assert.ok(t.length >= 2 && t.length <= 6, t);
    const luck = ask.then.map((q) => (C.PAGES.find((x) => x.id === q) || {}).luck || 0);
    assert.ok(luck[0] > 0 && luck[1] > 0 && !luck[2], `${id}：挑哪样都有点好处，不挑就没有`);
  }
  for (const p of C.PAGES) assert.ok(!p.luck || (p.luck >= 100 && p.luck <= 400), p.id);
  assert.deepEqual(next.slice().sort(), C.PAGES.filter((p) => p.reply).map((p) => p.id).sort(), '每一样回话都有人接，也没有谁都够不着的');
});

test('日记：天天出海，四十趟不重样；连着的故事隔几天一段，按顺序；没探着新东西的时候话也不断', () => {
  for (const [job, lv, n] of [['fish', 1, 1], ['fish', 4, 3], ['sell', 2, 2], ['scout', 3, 2]]) {
    const s = bay(lv, n, { job, day: 27, inv: { sardine: 400 }, crew: { found: C.FINDS.length } }), ids = [], at = {};
    for (let i = 0; i < 40; i++) {
      Object.assign(s.inv, { sardine: 400 });
      trip(s);
      const e = s.crew.log[s.crew.log.length - 1], p = C.PAGES.find((q) => q.id === e.id);
      assert.ok(p, `${job} 第 ${i + 1} 趟没写`);
      if (p.arc) { const was = at[p.arc] || [0, -9]; assert.equal(p.step, was[0] + 1, e.id); assert.ok(i - was[1] > 2, e.id); at[p.arc] = [p.step, i]; }
      if (p.ask && i % 3) C.answer(s, i % 2);
      ids.push(e.id);
      for (const t of C.read(e)) assert.doesNotMatch(t, /[{}]/, t);
      s.day++; s.daily = G.newDaily(s.day);
    }
    assert.equal(new Set(ids).size, 40, `${job} ${lv} 级 ${n} 人重样了`);
  }
});

test('日记：连着的故事最多两条一起讲，讲开了头就讲得完，不用等上几十天；头一趟写的是头一页', () => {
  for (const seed of [1, 2, 3]) {
    const s = bay(3, 3, { day: 27, seed, crew: { found: C.FINDS.length } }), last = {}, gaps = [], going = () => Object.keys(s.crew.tale).filter((k) => C.PAGES.some((p) => p.arc === k && p.step > s.crew.tale[k].n));
    let ended = 0;
    for (let i = 0; i < 70; i++) {
      const before = going();
      trip(s);
      const p = C.PAGES.find((q) => q.id === s.crew.log[s.crew.log.length - 1].id);
      if (!i) assert.equal(p.id, 'first');
      if (p.arc) { if (last[p.arc] != null) gaps.push(i - last[p.arc]); last[p.arc] = i; if (before.includes(p.arc) && !going().includes(p.arc)) ended++; }
      assert.ok(going().length <= 2, going().join());
      s.day++; s.daily = G.newDaily(s.day);
    }
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    assert.ok(mean < 6, `一条故事两段之间平均隔 ${mean.toFixed(1)} 趟`);
    assert.ok(ended >= 3, `七十趟只讲完 ${ended} 条`);
  }
});

test('日记：昨天问的话，今天照她挑的写；碰上探到新东西，回话往后挪一天，不会没了下文', () => {
  const s = bay(1, 1, { job: 'scout', day: 27 }), q = C.PAGES.find((p) => p.ask && !p.job && !p.arc), night = () => { s.day++; s.daily = G.newDaily(s.day); };
  s.crew.ask = { id: q.id, pick: -1 };
  assert.equal(C.asking(s).picks.length, 2);
  assert.equal(C.answer(s, 7), false);
  assert.equal(C.answer(s, 1), true);
  trip(s);
  assert.equal(C.PAGES.find((p) => p.id === s.crew.log[0].id).find, 'chart1');
  assert.equal(C.asking(s).pick, 1, '还记着');
  C.sail(s, { job: 'fish' }); night(); trip(s);
  assert.equal(s.crew.log[1].id, q.ask.then[1]);
  assert.equal(C.asking(s), null);
  const luck = C.PAGES.find((p) => p.id === q.ask.then[1]).luck;
  assert.equal(s.crew.log[1].luck, luck, '多带回来的钱写在日记里');
  s.crew.ask = { id: q.id, pick: -1 }; night(); trip(s);
  assert.equal(s.crew.log[2].id, q.ask.then[2], '没挑，船上自己拿主意');
  assert.equal(s.crew.log[2].luck, undefined);
  // 话还没下到的时候：问过的先留着
  s.crew.ask = { id: q.id, pick: 0 };
  const { write } = C;
  C.write = null;
  try { night(); trip(s); assert.equal(s.crew.log[3].id, ''); assert.deepEqual(s.crew.ask, { id: q.id, pick: 0 }); } finally { C.write = write; }
  night(); trip(s);
  assert.equal(s.crew.log[4].id, q.ask.then[0]);
});

test('日记：多带回来的那点钱真进了账；过节那天写过节的，下雪的时候写雪', () => {
  const s = bay(1, 1, { day: 41 }), q = C.PAGES.find((p) => p.ask && !p.job && !p.arc), gain = C.PAGES.find((p) => p.id === q.ask.then[0]).luck;
  assert.equal(G.Year.fest(s).id, 'dragon');
  s.crew.ask = { id: q.id, pick: 0 };
  const was = s.coins, d = trip(s);
  assert.equal(s.coins - was, d.coins);
  assert.equal(s.crew.log[0].coins, d.coins);
  assert.equal(s.crew.log[0].luck, gain);
  const t = bay(1, 1, { day: 41, crew: { trips: 9 } });
  trip(t);
  assert.match(C.read(t.crew.log[0]).join(''), /端午/);
  for (const f of ['solstice', 'eve', 'newyear', 'lantern', 'qingming', 'dragon', 'seven', 'moon']) assert.ok(C.PAGES.some((p) => p.fest === f), f);
  const seen = new Set();
  for (let i = 0; i < 80; i++) { const w = bay(1, 1, { day: 31, seed: 100 + i }); w.crew.trips = 50; for (const p of C.PAGES) if (!p.season) w.crew.seen[p.id] = 1; trip(w); seen.add(C.PAGES.find((p) => p.id === w.crew.log[0].id).season); }
  assert.deepEqual([...seen], ['snow']);
});

// ---------- 支线「早去早回」 ----------

const at = (x, y) => G.Actor.place(G.player, x, y);
/** 站在船坞边上，过到第 day 天 h 点，不开店。 */
function dockside(s, day, h) { if (day != null && day !== s.day) { s.day = day; s.daily = G.newDaily(day); } s.clock = h; s.open = false; at(41, 30); G.Side.check(s); return G.Side.due(s); }

test('支线：船坞 3 级、自己出过一趟海，老周才开口；听完两段就能造船，没听到的时候说得出在等什么', () => {
  const s = bay(0, 0, { fresh: true });
  s.sea.trips = 0;
  assert.equal(dockside(s, 26, 9), '', '自己还没出过海');
  s.sea.trips = 1; s.buildings.dock = 2;
  assert.equal(dockside(s, 26, 9), '', '船坞还小');
  for (const o of [{ dock: 2, trips: 0 }, { dock: 3, trips: 0 }, { dock: 3, trips: 1 }]) {
    s.buildings.dock = o.dock; s.sea.trips = o.trips;
    const why = G.Side.why(s, 'trawler', 1);
    assert.ok(why.length >= 8 && why.length <= 40, why);
  }
  s.open = true; at(41, 30); G.Side.check(s);
  assert.equal(G.Side.due(s), '', '开着店，先招呼客人');
  assert.equal(dockside(s, 26, 9), 'crew1');
  G.Side.play('crew1');
  assert.equal(dockside(s, 26, 15), '', '船样子明天才画');
  assert.equal(dockside(s, 27, 9), 'crew2');
  const log = record('side:step');
  G.Side.play('crew2');
  assert.deepEqual([log[0].p.site.site, log[0].p.site.lv], ['trawler', 1], '讲完当场说能动工了');
  Object.assign(s, { coins: 9e5, wood: 999, stone: 999 });
  assert.equal(G.Building.canUpgrade(s, 'trawler').ok, true);
});

test('头一趟：船工上了船先不走，等她来码头说一声；她不来，过了十点半自己走，钱和鱼一样不少', () => {
  const s = bay(1, 1, { fresh: true });
  s.sea.trips = 1; for (const id of ['crew1', 'crew2', 'trawler']) s.side.seen[id] = 24;
  until(8);
  assert.equal(C.aboard(), 1);
  assert.equal(C.phase(s).st, 'moor');
  assert.match(R.status(s, hands(s)[0]), /等你/);
  at(24, 22); assert.equal(G.Side.due(s), '', '得到码头上去送');
  for (const [x, y] of [[40, 31], [41, 31], [41, 33], [42, 31], [43, 30], [43, 32]]) {
    assert.ok(G.Map.walkable(G.map, x, y), `${x},${y}`);
    at(x, y); assert.equal(G.Side.due(s), 'crew3', `船跟前哪一边都算送到了：${x},${y}`);
  }
  G.Side.play('crew3');
  run(1);
  assert.equal(C.phase(s).st, 'leave', '话说完就解缆');
  assert.equal(G.Side.due(s), '', '船还没回来');
  until(16.6);
  at(42, 31);
  assert.equal(G.Side.due(s), 'crew4', '头一趟回来，老周来看船底');
  // 不去送
  const full = trip(bay(1, 1)), t = bay(1, 1, { fresh: true });
  t.sea.trips = 1; for (const id of ['crew1', 'crew2', 'trawler']) t.side.seen[id] = 24;
  until(11);
  assert.equal(t.daily.crew.on, 1);
  until(17);
  const got = t.daily.crew.coins + plain(t.crew.log[0].got), all = full.coins + plain(full.goods);
  assert.ok(got > all * 0.85, `${got} / ${all}`);
  assert.equal(G.Side.past(t, 'crew3'), false, '明天早上照样等她');
});

test('支线往后：头一趟回来接着讲，再跑几趟老周自己上了船，留下一块木牌；一句不长，一段不拖', () => {
  const s = bay(1, 1, { fresh: true });
  s.sea.trips = 1; for (const id of ['crew1', 'crew2', 'trawler', 'crew3']) s.side.seen[id] = 26 * 24 + 7;
  trip(s);
  assert.equal(dockside(s, null, 16.5), 'crew4');
  G.Side.play('crew4');
  for (let d = 27; d < 31; d++) { dockside(s, d, 7); trip(s); assert.equal(dockside(s, null, 16.5), d < 30 ? '' : 'crew5', `第 ${d} 天，出过 ${s.crew.trips} 趟`); }
  G.Side.play('crew5');
  assert.equal(G.Decor.owns(s, 'early_back'), true);
  assert.equal(G.Side.done(s, 'crew'), true);
  for (const q of G.Side.ARCS.find((a) => a.id === 'crew').steps) {
    if (q.site) continue;
    for (const picks of [0, 1]) {
      const lines = G.Lore.scene(q.id, s).filter((l) => !l.if || l.if[1] === picks);
      assert.ok(lines.length <= 14, `${q.id} ${lines.length} 句`);
      for (const l of lines) for (const x of [].concat(l.text)) assert.ok(x.length <= 34, x);
    }
    assert.ok(G.Lore.hint(q.id, s).length > 6, q.id);
  }
});

test('他还没回来的时候，哪一段都不提他回来；冯伯那儿没去过，就不提石头塔', () => {
  const s = bay(1, 1, { fresh: true });
  s.tale.home = 0;
  for (const id of ['light6', 'sea9']) delete s.side.seen[id];
  const text = ['crew1', 'crew2', 'crew3', 'crew4', 'crew5'].map((id) => G.Lore.scene(id, s).map((l) => l.who + [].concat(l.text).join('')).join('')).join('');
  assert.doesNotMatch(text, /阿舟回|冯|石头塔/);
  s.side.seen.sea9 = 24;
  assert.match(G.Lore.scene('crew5', s).map((l) => [].concat(l.text).join('')).join(''), /冯/);
});

// ---------- 地图 ----------

test('船停的地方：不占有鱼的水，不碰她自己那条；栈桥走得上去', () => {
  const s = bay(4, 0), m = G.map, o = m.objects.find((q) => q.kind === 'trawler'), sloop = m.objects.find((q) => q.kind === 'sloop');
  assert.ok(o && o.act === 'build' && o.id === 'trawler');
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  assert.equal(hit(o, sloop), false);
  for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) assert.ok(G.Map.isWater(m, x, y), `${x},${y} 是水`);
  for (const t of C.GANG) { assert.ok(G.Map.walkable(m, t.x, t.y)); assert.ok(G.Path.find(m, m.spots.home.x, m.spots.home.y, t.x, t.y)); }
  const wet = (lv) => { const q = fresh(); q.buildings.pier = 3; q.buildings.dock = 3; q.buildings.trawler = lv; const map = G.Map.build(q); return ['sea_shallow', 'sea_deep', 'sea_far', 'river_deep'].map((z) => map.zoneTiles[z].length).join(); };
  assert.equal(wet(4), wet(0), '有鱼的水一格不少');
});

test('船出海的时候，那儿是空的；沙滩上占的地方，螃蟹不去', () => {
  const s = bay(1, 1), at = () => G.map.objects.some((o) => o.kind === 'trawler');
  assert.equal(at(), true);
  until(9);
  assert.equal(at(), false);
  until(16.5);
  assert.equal(at(), true);
  const plot = G.map.plots.trawler, i = plot.y * G.map.w + plot.x;
  assert.equal(G.map.zoneTiles.beach.includes(i), false);
  s.buildings.trawler = 0; G.Map.refresh(G.map, s);
  assert.equal(G.map.zoneTiles.beach.includes(i), true, '没造船的时候照旧');
});

test('树和石头一格不挪', () => {
  const s = fresh(), a = G.Map.build(s);
  s.buildings.trawler = 4; s.buildings.dock = 5;
  const b = G.Map.build(s);
  assert.deepEqual(a.trees, b.trees); assert.deepEqual(a.rocks, b.rocks);
});

// ---------- 点船、见识 ----------

test('点渔船：没船是去造，有船就翻开派差事那页；走到跟前，动作键上写着渔船', () => {
  const s = bay(0, 0), log = record('ui:open'), at = () => G.map.objects.filter((o) => o.act === 'build' && o.id === 'trawler');
  const go = (o) => { log.length = 0; G.Sim.visit(o); run(60, () => log.length); return log.length ? log[0].p : null; };
  assert.equal(at().length, 1, '还没船，只有沙滩上那块空地');
  assert.deepEqual(go(at()[0]), { panel: 'build', id: 'trawler' });
  s.buildings.trawler = 1; G.Map.refresh(G.map, s);
  assert.equal(at().length, 2, '船造好了，场子和船都点得着');
  for (const o of at()) assert.equal(go(o).panel, 'crew');
  G.player.x = 41.5 * G.TILE; G.player.y = 32.5 * G.TILE;                     // 站在栈桥上
  G.fish.length = 0;                                                          // 圈里有鱼的话，先是叉鱼
  assert.equal((G.Sim.near() || {}).label, '渔船');
  log.length = 0; G.Sim.act(); run(30, () => log.length);
  assert.equal(log[0].p.panel, 'crew');
});

test('见识：造船、出海、拼海图三件接着来；派下去了、只等着的时候不催', () => {
  const s = bay(0, 0, { day: 1 }), ids = () => G.Quests.errands(s).map((e) => e.def.id), def = (id) => G.ERRANDS.find((e) => e.id === id);
  for (const e of G.ERRANDS) if (!['trawler', 'voyage', 'seamap'].includes(e.id)) s.quest.side[e.id] = 2;
  assert.deepEqual(ids(), ['trawler']);
  s.coins = 9e5; s.wood = s.stone = 9999;
  assert.equal(G.Quests.now(s).def.id, 'trawler');
  assert.equal(G.Sim.guide().obj.id, 'trawler');
  s.side.seen = Object.fromEntries(Object.entries(s.side.seen).filter(([k]) => !k.startsWith('crew')));
  s.quest.side = {}; assert.equal(ids().includes('trawler'), false, '老周还没开口，不提');
  for (const id of ['crew1', 'crew2', 'crew3', 'crew4', 'crew5']) s.side.seen[id] = 24;
  for (const e of G.ERRANDS) if (!['trawler', 'voyage', 'seamap'].includes(e.id)) s.quest.side[e.id] = 2;
  s.buildings.trawler = 1; G.Map.refresh(G.map, s); G.Quests.update(s);
  assert.equal(G.Quests.claimSide(s, 'trawler') > 0, true);
  assert.deepEqual(ids(), ['voyage']);
  assert.equal(def('voyage').now(s), true, '还没请人，有事可做');
  assert.equal(G.Sim.guide().obj.id, 'trawler');
  R.assign(s, s.residents[0].id, 'sailor');
  assert.equal(def('voyage').now(s), false, '人请好了，等着就行');
  for (let i = 0; i < 3; i++) { trip(s); s.day++; s.daily = G.newDaily(s.day); }
  G.Quests.update(s);
  assert.ok(G.Quests.claimSide(s, 'voyage') > 0);
  s.buildings.trawler = 2;
  assert.deepEqual(ids(), ['seamap']);
  assert.equal(def('seamap').goal, C.CHART, '拼齐那一样是第几样，就要几');
  assert.equal(def('seamap').now(s), true, '没派去探路');
  C.sail(s, { job: 'scout' });
  assert.equal(def('seamap').now(s), false);
});

// ---------- 存档 ----------

test('存档：老的补得齐，坏的收拾得干净，空白档还是空白档', () => {
  const s = bay(2, 2), old = JSON.parse(G.serialize(s));
  delete old.crew; delete old.daily.crew;
  const t = G.deserialize(JSON.stringify(old));
  assert.deepEqual(t.crew, G.newState().crew);
  assert.deepEqual(t.daily.crew, G.newDaily(1).crew);
  assert.equal(G.isBlank(G.deserialize(G.serialize(fresh()))), true);
  const bad = JSON.parse(G.serialize(s));
  bad.crew = { job: '发呆', sea: '天上', want: { 猪: 1, lobster: 1 }, off: { sardine: 1, 牛: 1 }, keep: -3, trips: 2.5, found: 99, log: [3, null, { d: 4, job: 'fish', id: 'x', who: ['甲'], got: {}, coins: 2 }], ask: { id: '没有这回事' }, seen: [], tale: 7, name: 5 };
  bad.daily.crew = { on: 7, who: [999, s.residents[0].id], job: 1, goods: { 猪: 2, lobster: 3 }, ship: 99, coins: 'x', at: null, met: 'x' };
  bad.residents[0].sea = { k: '会飞', n: 'x' };
  const q = G.deserialize(JSON.stringify(bad));
  assert.equal(q.crew.job, 'fish'); assert.equal(q.crew.sea, 'near');
  assert.deepEqual(q.crew.want, { lobster: 1 }); assert.deepEqual(q.crew.off, { sardine: 1 });
  assert.ok(C.KEEP.includes(q.crew.keep)); assert.equal(q.crew.found, C.FINDS.length); assert.equal(q.crew.log.length, 1); assert.equal(q.crew.ask, null);
  assert.deepEqual(q.daily.crew.who, [s.residents[0].id]); assert.equal(q.daily.crew.on, 3); assert.equal(q.daily.crew.ship, 3);
  G.bus.clear(); G.Sim.init(q); G.Home.leave(); until(18);
  sleep(q); until(17);
  assert.equal(q.daily.crew.on, 3);
});
