'use strict';
// 出海：海图、船的手感、路上碰到的、送菜、定期航线；「第七盏渔火」这条线一步一步怎么走。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16, DT = 1 / 30;
const Z = () => G.Sea, M = () => G.SeaMap;
const IDS = ['zheng', 'luo', 'qian', 'mo', 'cai', 'feng'];
const arc = () => G.Side.ARCS.find((a) => a.id === 'sea');
const stamp = (day, clock) => day * 24 + clock;

/** 这条线讲到 id 为止，都算在 day 那天中午。 */
function told(s, id, day) {
  for (const q of arc().steps) { s.side.seen[q.id] = stamp(day == null ? s.day - 2 : day, 12); if (q.id === id) break; }
  s.side.open.sea = stamp(1, 6);
}
/** 能出海的一局：小船 lv 级，前 n 盏灯底下的故事听过了，站在村里。 */
function begin(o) {
  const q = Object.assign({ lv: 1, n: 0, clock: 18, day: 9, seed: 1, rest: 5 }, o);
  const s = fresh(q.seed);
  Object.assign(s.buildings, { restaurant: q.rest, stove: 5, storage: 3, pier: 1, dock: q.lv });
  s.day = q.day; s.clock = q.clock; s.daily = G.newDaily(q.day);
  s.tale.from = 1; s.coins = 5000; s.stats.served = 200;
  told(s, q.n ? 'light' + q.n : 'sea2');
  G.Tale.show = null;
  G.Sim.init(s);
  return s;
}
const run = (sec, cond) => { for (let t = 0; t < sec; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; } return !cond; };
const push = (x, y) => G.Sim.steer(x, y);
const at = () => ({ x: G.player.x / T, y: G.player.y / T });
const light = (id) => M().LIGHTS.find((l) => l.id === id);
/** 把船放到这儿（格）。 */
function put(x, y) { Object.assign(G.player, { x: x * T, y: y * T, vx: 0, vy: 0, steer: null }); Z().trip.goal = null; }
/** 停到这盏灯跟前。 */
function moor(id) { const l = light(id); put(l.x, l.y - l.r - 1.2); }
/** 海上清清静静的：路上什么也不冒出来。 */
function calm() { const t = Z().trip; t.things.length = 0; t.shoals.length = 0; t.wait = Infinity; t.sent = {}; }
const speed = () => Math.hypot(G.player.vx, G.player.vy) / T;

// ---------- 海图 ----------

test('海图上六盏灯：一盏比一盏远，故事讲到哪儿，雾就退到哪儿', () => {
  const from = M().START, far = (l) => Math.hypot(l.x - from.x, l.y - from.y);
  assert.deepEqual(M().LIGHTS.map((l) => l.id), IDS);
  M().LIGHTS.forEach((l, i) => {
    if (i) assert.ok(far(l) > far(M().LIGHTS[i - 1]) + 12, l.id);
    assert.ok(l.x > 8 && l.x < M().W - 8 && l.y > 40 && l.y < M().H - 8, l.id);
    assert.equal(M().mist(i, l.x, l.y), 0, `讲到第 ${i} 盏，${l.id} 该在雾外头`);
    if (i) assert.ok(M().mist(i - 1, l.x, l.y) > 3, `还没讲到 ${l.id}，它在雾里`);
  });
  assert.equal(M().mist(0, from.x, from.y), 0);
  assert.ok(M().mist(6, 3, 100) > 0, '海图的边上总是雾');
  assert.ok(M().mist(6, 20, 20) > 0, '村子两边的岸，走不过去');
});

test('六盏灯都从家门口开得到，礁石之间留着过得去的缝', () => {
  const s = begin({ lv: 5, n: 5 }), map = M().build(G.map, 5), a = M().START;
  for (const l of M().LIGHTS) {
    const path = G.Path.find(map, Math.floor(a.x), Math.floor(a.y), Math.floor(l.x), Math.floor(l.y - l.r - 2));
    assert.ok(path && path.length > 20, l.id);
    for (const r of M().ROCKS) assert.ok(Math.hypot(r.x - l.x, r.y - l.y) > r.r + l.r + 1.5, `${l.id} 边上的礁石太近`);
  }
  M().ROCKS.forEach((p, i) => M().ROCKS.slice(i + 1).forEach((q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > p.r + q.r + 1.5)));
  const near = (id, d) => M().ROCKS.filter((r) => Math.hypot(r.x - light(id).x, r.y - light(id).y) < d).length;
  assert.ok(near('cai', 24) >= 20, '乱礁名副其实'); assert.ok(near('luo', 24) >= 8); assert.ok(near('zheng', 16) <= 2, '头一盏边上没什么礁石');
  assert.ok(s);
});

test('船停在船坞边上，那儿是水；从海上看得见自家的岸', () => {
  begin();
  const map = M().build(G.map, 0), at0 = (x, y) => map.blocked[Math.floor(y) * map.w + Math.floor(x)];
  assert.equal(at0(M().START.x, M().START.y), 0);
  assert.equal(map.town, 'sea');
  const door = G.map.restaurant.door[0];
  assert.equal(at0(door.x + M().HOME.x, door.y + M().HOME.y), 1, '船开不上岸');
  assert.ok(door.y + M().HOME.y >= 6, '小馆在画面里');
});

test('船坞五级：一级比一级装得多、开得快、凉得慢、照得远', () => {
  const Q = Z(), n = G.BUILDINGS.dock.max;
  assert.equal(n, 5);
  for (const list of [Q.CAP, Q.SPEED, Q.LAMP]) { assert.equal(list.length, n + 1); for (let i = 2; i <= n; i++) assert.ok(list[i] >= list[i - 1]); assert.ok(list[n] > list[1]); }
  assert.equal(Q.COOL.length, n + 1);
  for (let i = 2; i <= n; i++) assert.ok(Q.COOL[i] <= Q.COOL[i - 1]);
  for (let i = 1; i <= n; i++) assert.ok(G.buildingEffect('dock', i).length > 5 && G.doneText('dock', i), `船坞 ${i} 级说得出好处`);
});

// ---------- 出门、回家 ----------

test('开船：菜从出餐台搬上船，人在海上，家里照常过日子', () => {
  const s = begin({ lv: 2 }), log = record('sea:go');
  s.dishes = { carp_soup: 5, spicy_crab: 3 }; s.fine = { spicy_crab: 3 }; s.daily.premium = { carp_soup: 4 };
  const village = G.map;
  assert.equal(Z().go(s, { carp_soup: 4, spicy_crab: 2 }), true);
  assert.equal(G.Town.at, 'sea'); assert.notEqual(G.map, village); assert.equal(G.map.town, 'sea');
  assert.deepEqual([s.dishes.carp_soup, s.dishes.spicy_crab], [1, 1]);
  assert.ok((s.fine.spicy_crab || 0) <= 1 && (s.daily.premium.carp_soup || 0) <= 1, '完美的、鲜的份数跟着减');
  assert.equal(Z().trip.hold.spicy_crab.n, 2); assert.equal(Z().trip.hold.spicy_crab.fine, 2, '完美的先装');
  assert.equal(Z().loaded(), 6);
  assert.equal(log.length, 1);
  assert.ok(Math.hypot(at().x - M().START.x, at().y - M().START.y) < 1);
});

test('装不下的、手上没有的，不会凭空上船', () => {
  const s = begin({ lv: 1 });
  s.dishes = { carp_soup: 30 };
  Z().go(s, { carp_soup: 25, lobster_feast: 3 });
  assert.equal(Z().loaded(), Z().CAP[1]);
  assert.equal(s.dishes.carp_soup, 30 - Z().CAP[1]);
  assert.equal(Z().trip.hold.lobster_feast, undefined);
});

test('什么时候开不了船：没有船、还没下水、太晚、店里走不开、他今晚到', () => {
  let s = begin({ lv: 0 });
  assert.ok(Z().why(s)); assert.equal(Z().go(s, {}), false);
  s = begin(); delete s.side.seen.sea2; assert.ok(Z().why(s), '船还没下水');
  s = begin({ clock: 23.2 }); assert.match(Z().why(s), /晚/);
  s = begin(); assert.equal(Z().why(s), '');
  s.open = true; G.Restaurant.spawn('traveler', { from: { x: 24, y: 22 } });
  assert.match(Z().why(s), /客人/);
  s = begin({ day: 24, clock: 17.5 }); assert.ok(G.Tale.due(s)); assert.ok(Z().why(s));
});

test('返航：没卖掉的菜回出餐台，人落在船坞跟前，记下这一趟', () => {
  const s = begin({ lv: 2 }), log = record('sea:home', 'town:back'), village = G.map;
  s.dishes = { carp_soup: 5 }; s.fine = { carp_soup: 2 };
  Z().go(s, { carp_soup: 5 });
  run(1);
  assert.equal(Z().back(''), true);
  assert.equal(G.Town.at, ''); assert.equal(G.map, village); assert.equal(Z().trip, null);
  assert.deepEqual([s.dishes.carp_soup, s.fine.carp_soup], [5, 2]);
  assert.equal(s.sea.trips, 1);
  assert.equal(log.filter((e) => e.evt === 'sea:home').length, 1);
  assert.ok(G.Map.walkable(G.map, Math.floor(at().x), Math.floor(at().y)), '人站在岸上');
  assert.ok(G.fish.length > 0, '村里的鱼还在');
});

test('海上的时辰慢：家里的钟走一半', () => {
  const s = begin();
  Z().go(s, {}); calm();
  const c = s.clock;
  run(33);
  assert.ok(Math.abs(s.clock - c - 0.5) < 0.02, `${s.clock - c}`);
});

test('在海上待到半夜：自己回家睡觉，菜不丢', () => {
  const s = begin({ clock: 22.9 });
  s.dishes = { carp_soup: 4 };
  Z().go(s, { carp_soup: 4 }); calm();
  assert.ok(run(90, () => G.Sim.dayOver));
  assert.equal(G.Town.at, ''); assert.equal(Z().trip, null);
  assert.equal(s.dishes.carp_soup, 4);
});

test('他今晚到：天擦黑就往回赶', () => {
  const s = begin({ day: 24, clock: 16.5 });
  assert.equal(Z().why(s), '');
  Z().go(s, {}); calm();
  s.clock = 19.5;
  run(0.2);
  assert.equal(G.Town.at, '');
});

test('在海上存了档：读回来人在村里，船上的菜都在', () => {
  const s = begin({ lv: 2 });
  s.dishes = { carp_soup: 6 }; s.fine = { carp_soup: 3 };
  Z().go(s, { carp_soup: 6 });
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.equal(back.dishes.carp_soup, 6); assert.equal(back.fine.carp_soup, 3);
  assert.equal(s.dishes.carp_soup || 0, 0, '眼前这一局不受影响');
  G.Sim.init(back);
  assert.equal(G.Town.at, ''); assert.equal(Z().trip, null);
});

// ---------- 船的手感 ----------

test('推摇杆就走，松手滑一小段停下；推一半走一半', () => {
  const s = begin();
  Z().go(s, {}); calm(); put(105, 60);
  const wind = Z().wind(s);
  push(0, 1); run(3);
  const v = speed(), top = Z().SPEED[1];
  assert.ok(v > top * (1 - wind.k) - 0.3 && v < top * (1 + wind.k) + 0.3, `${v}`);
  const y = at().y; assert.ok(y > 68, `${y}`);
  push(0, 0); run(0.3); assert.ok(at().y > y + 0.3, '还滑一段');
  run(4); assert.ok(speed() < 0.15, '停得下来');
  put(105, 60); push(0, 0.5); run(3);
  assert.ok(speed() < v * 0.7);
});

test('掉头很快：不到一秒就朝新方向走', () => {
  const s = begin();
  Z().go(s, {}); calm(); put(105, 60);
  push(1, 0); run(2); push(-1, 0); run(0.9);
  assert.ok(G.player.vx < 0);
});

test('顺风快，逆风慢；有了帆，逆风也不怎么慢', () => {
  const pace = (lv, dir) => {
    const s = begin({ lv });
    Z().go(s, {}); calm(); put(105, 62);
    const a = Z().wind(s).ang + (dir < 0 ? Math.PI : 0);
    push(Math.cos(a), Math.sin(a)); run(1.6);
    return speed() / Z().SPEED[lv];
  };
  assert.ok(pace(1, 1) > 1.08); assert.ok(pace(1, -1) < 0.92);
  assert.ok(pace(3, -1) > pace(1, -1) + 0.04);
});

test('风向一天一换，同一天不变', () => {
  const s = begin(), a = Z().wind(s), seen = new Set();
  assert.deepEqual(Z().wind(s), a);
  for (s.day = 1; s.day < 25; s.day++) { const w = Z().wind(s); assert.ok(w.k >= 0.1 && w.k <= 0.3); seen.add(w.ang.toFixed(1)); }
  assert.ok(seen.size >= 8);
});

test('加把劲：快一下，歇三秒才能再来', () => {
  const s = begin();
  Z().go(s, {}); calm(); put(105, 60);
  push(0, 1); run(2); const v = speed();
  assert.equal(G.Sim.near().kind, 'dash');
  assert.equal(G.Sim.act(), 'dash'); run(0.5);
  assert.ok(speed() > v * 1.25);
  assert.equal(G.Sim.act(), 'none', '还没歇过来');
  run(3); assert.equal(G.Sim.act(), 'dash');
});

test('撞上礁石弹开，洒一点汤；不会穿过去，也不会一直扣', () => {
  const s = begin({ n: 1 }), r = M().ROCKS.find((q) => M().mist(1, q.x, q.y - 4) === 0 && q.y > 45);
  s.dishes = { carp_soup: 2 };
  Z().go(s, { carp_soup: 2 }); calm(); put(r.x, r.y - r.r - 3);
  const log = record('sea:bump');
  push(0, 1);
  for (let i = 0; i < 90; i++) { G.Sim.update(DT); assert.ok(Math.hypot(at().x - r.x, at().y - r.y) > r.r + 0.2, '开进石头里了'); }
  assert.ok(log.length >= 1 && log.length <= 3, `${log.length}`);
  assert.ok(Z().trip.warm < 100 - 7);
});

test('船开不上岸，也开不进雾里', () => {
  const s = begin(), log = record('sea:mist');
  Z().go(s, {}); calm();
  push(0, -1); run(6);
  assert.ok(at().y > M().HOME.y + 30.5, '停在水边');
  put(105, 70); push(0, 1); run(10);
  const d = Math.hypot(at().x - M().START.x, at().y - M().START.y);
  assert.ok(M().mist(0, at().x, at().y) < 4, `${d}`);
  assert.ok(log.length >= 1 && log.length <= 3, '提醒一两回就够了');
});

test('点一下海面，自己开过去停下；推摇杆就听手的', () => {
  const s = begin();
  Z().go(s, {}); calm(); put(105, 50);
  G.Sim.tap(112 * T, 58 * T);
  assert.ok(run(8, () => Math.hypot(at().x - 112, at().y - 58) < 1));
  run(3); assert.ok(speed() < 0.3 && Math.hypot(at().x - 112, at().y - 58) < 2);
  G.Sim.tap(100 * T, 50 * T); run(0.3); push(1, 0); run(1); push(0, 0); run(2);
  assert.ok(at().x > 111, '推过摇杆，原来点的就不去了');
});

test('点一盏灯：船自己绕开礁石开到跟前', () => {
  for (const [i, id] of IDS.entries()) {
    const s = begin({ lv: 3, n: i });
    Z().go(s, {}); calm();
    const log = record('sea:bump');
    Z().sail(id);
    assert.ok(run(60, () => { calm(); return G.Sim.near() && G.Sim.near().kind === 'light'; }), `${id} 没到`);
    assert.ok(log.length <= 1, `${id} 撞了 ${log.length} 回`);
  }
});

// ---------- 热乎劲 ----------

test('船上有菜才会凉；暖炉凉得慢', () => {
  let s = begin();
  Z().go(s, {}); calm(); run(5);
  assert.equal(Z().trip.warm, 100);
  const cool = (lv) => { s = begin({ lv }); s.dishes = { carp_soup: 2 }; Z().go(s, { carp_soup: 2 }); calm(); push(0, 1); run(5); return 100 - Z().trip.warm; };
  const a = cool(1), b = cool(4);
  assert.ok(a > 8 && a < 14, `${a}`); assert.ok(b < a / 2);
});

// ---------- 路上碰到的 ----------

test('走一段就碰上一样，都冒在开得到的地方', () => {
  const s = begin({ lv: 3, n: 3, seed: 5 });
  s.dishes = { carp_soup: 9 };
  Z().go(s, { carp_soup: 9 });
  const seen = new Set(), t = Z().trip;
  let n = 0;
  for (let i = 0; i < 90 / DT; i++) {
    const k = i * DT;
    push(Math.cos(k / 6), Math.sin(k / 6));
    G.Sim.update(DT);
    if (G.Fight.cur) { G.Fight.reset(); }
    for (const q of [...t.things, ...t.shoals]) if (!seen.has(q)) {
      seen.add(q); n++;
      assert.equal(M().mist(3, q.x / T, q.y / T), 0, '冒在雾里了');
      for (const r of M().ROCKS) assert.ok(Math.hypot(q.x / T - r.x, q.y / T - r.y) > r.r, '冒在礁石上了');
    }
  }
  assert.ok(n > 18 && n < 80, `${n}`);
  assert.ok(new Set([...seen].map((q) => q.kind || 'shoal')).size >= 4, '不能老是一样');
  assert.ok(t.things.length + t.shoals.length < 24, '开远了的收掉');
});

test('漂箱：碰到就捞上来，里头有东西', () => {
  const s = begin(), log = record('sea:crate'), before = JSON.stringify([s.coins, s.wood, s.stone, s.inv]);
  Z().go(s, {}); calm(); put(105, 60);
  for (let i = 0; i < 12; i++) { Z().drop('crate', 105, 60); run(0.1); }
  assert.equal(log.length, 12);
  assert.equal(Z().trip.things.length, 0);
  assert.notEqual(JSON.stringify([s.coins, s.wood, s.stone, s.inv]), before);
  for (const e of log) assert.ok(Object.values(e.p.got).every((n) => n > 0 && Number.isInteger(n)), JSON.stringify(e.p.got));
  assert.ok(new Set(log.map((e) => Object.keys(e.p.got)[0])).size >= 3, '不总是同一样');
});

test('鱼群：会躲，追得上，碰着就进网；鱼篓满了也装得下', () => {
  const s = begin({ lv: 1, clock: 10 }), log = record('sea:catch');
  Z().go(s, {}); calm(); put(105, 60);
  const q = Z().school('croaker', 105, 66);
  const from = { x: q.x, y: q.y }, n = q.fish.length;
  assert.ok(n >= 5);
  s.inv.crucian = G.fishCap(s);
  assert.ok(run(25, () => { push(q.x - G.player.x, q.y - G.player.y); return log.length >= 3; }), '追不上');
  assert.ok(Math.hypot(q.x - from.x, q.y - from.y) > 8, '它躲了');
  assert.equal(s.inv.croaker, log.length); assert.equal(s.stats.caught.croaker, log.length);
  assert.equal(Z().trip.got.croaker, log.length);
  assert.equal(log[2].p.n, 3, '连着网上来的有个数');
});

test('一片海一样鱼，白天晚上不一样；远海才有旗鱼', () => {
  const kinds = (x, y, clock) => { const o = new Set(); for (let i = 0; i < 60; i++) o.add(Z().species(x, y, clock)); return o; };
  const near = M().START, l = light('feng'), c = light('cai');
  assert.ok(kinds(near.x, near.y + 12, 21).has('hairtail')); assert.ok(!kinds(near.x, near.y + 12, 11).has('hairtail'));
  assert.ok(kinds(near.x, near.y + 12, 11).has('croaker'));
  assert.ok(kinds(c.x, c.y, 12).has('grouper')); assert.ok(!kinds(near.x, near.y + 12, 12).has('grouper'));
  assert.ok(kinds(l.x, l.y, 12).has('sailfish')); assert.ok(!kinds(near.x, near.y + 12, 12).has('sailfish'));
  for (const k of [...kinds(near.x, near.y + 40, 12), ...kinds(near.x, near.y + 40, 21), ...kinds(l.x, l.y, 21)]) assert.ok(G.FISH[k], k);
});

test('旗鱼：追上了先拉一会儿，赢了顶三条', () => {
  for (const win of [true, false]) {
    const s = begin({ lv: 5, n: 5 });
    Z().go(s, {}); calm(); put(111, 172);
    const q = Z().school('sailfish', 111, 172.4);
    assert.equal(q.fish.length, 1);
    run(0.2);
    assert.ok(G.Fight.cur, '该拉锯了');
    G.Fight.hold = true; G.Fight.update(DT);
    G.Fight.cur.pull = win ? 101 : -1; if (!win) G.Fight.hold = false;
    G.Fight.update(DT);
    assert.equal(G.Fight.cur, null);
    assert.equal(s.inv.sailfish || 0, win ? 3 : 0);
    if (win) assert.ok(s.records.sailfish > 0);
  }
});

test('饿了的小船：要一样船上有的，靠过去就卖；没装菜就不来', () => {
  const s = begin({ lv: 2 }), log = record('sea:sell');
  s.dishes = { carp_soup: 4 };
  Z().go(s, { carp_soup: 4 }); calm(); put(105, 60); run(DT);          // 头一帧会发盖了码头那桩心愿的赏钱，不算在里头
  const q = Z().drop('boat', 105, 60);
  assert.equal(q.dish, 'carp_soup');
  const c = s.coins; run(0.1);
  assert.equal(log.length, 1); assert.ok(log[0].p.n >= 1);
  assert.equal(s.coins - c, log[0].p.coins); assert.equal(Z().trip.hold.carp_soup.n, 4 - log[0].p.n);
  assert.ok(log[0].p.coins > G.menuPrice(s, 'carp_soup') * log[0].p.n * 1.8, '热的，再加三成');
  const e = begin(); Z().go(e, {}); calm(); put(105, 60);
  assert.equal(Z().drop('boat', 105, 60), null);
});

test('海豚：跟上它，快六秒', () => {
  const s = begin();
  Z().go(s, {}); calm(); put(105, 56);
  push(0, 1); run(2); const v = speed();
  Z().drop('dolphin', at().x, at().y + 0.5); run(1);
  assert.ok(speed() > v * 1.2, `${speed()} ${v}`);
  Z().trip.things.length = 0; run(8); assert.ok(speed() < v * 1.1);
});

test('漂流瓶：一回一张没见过的条子；都捞齐了就是金币', () => {
  const s = begin(), log = record('sea:note', 'sea:crate'), all = Object.keys(G.SeaLore.NOTES);
  assert.equal(all.length, 12);
  Z().go(s, {}); calm(); put(105, 60);
  for (let i = 0; i < 13; i++) { Z().drop('bottle', 105, 60); run(0.1); }
  const notes = log.filter((e) => e.evt === 'sea:note').map((e) => e.p.id);
  assert.deepEqual(notes.slice().sort(), all.slice().sort());
  assert.equal(Object.keys(s.sea.notes).length, 12);
  assert.equal(log.length, 13);
});

// ---------- 谁想吃什么 ----------

test('哪道菜算辣的、不辣的、汤、不带汤的、甜的', () => {
  const K = Z().KINDS;
  assert.ok(K.hot('spicy_crab') && K.hot('chili_loach') && !K.hot('grilled_fish')); assert.ok(K.mild('grilled_fish') && !K.mild('spicy_crab'));
  assert.ok(K.soup('big_soup') && K.soup('carp_soup') && K.soup('shrimp_congee') && !K.soup('zongzi') && !K.soup('grilled_fish'));
  assert.ok(K.dry('grilled_fish') && !K.dry('clam_soup')); assert.ok(K.sweet('sweet_carp') && K.sweet('mooncake') && !K.sweet('carp_soup'));
  for (const id of G.RECIPE_ORDER) { assert.notEqual(K.hot(id), K.mild(id), id); assert.notEqual(K.soup(id), K.dry(id), id); assert.ok(K.any(id)); }
});

test('单子上的七行，六行各对一盏灯；每样都做得出来', () => {
  const s = begin();
  assert.equal(G.SeaLore.LIST.length, 7); assert.equal(G.SeaLore.LIST[6], '');
  for (const id of IDS) {
    const parts = Z().ASK[id];
    assert.ok(parts.length && parts.every((p) => Z().KINDS[p.kind] && p.n > 0), id);
    for (const p of parts) assert.ok(G.RECIPE_ORDER.some((d) => !G.RECIPES[d].hidden && !G.RECIPES[d].season && !G.RECIPES[d].fest && !G.RECIPES[d].town && Z().KINDS[p.kind](d)) || id === 'cai', `${id} ${p.kind}`);
  }
  assert.ok(s);
});

test('眼下谁在等菜：故事里那盏排头一个；听过故事的灯轮着点，一天最多三盏', () => {
  let s = begin();
  assert.deepEqual(Z().orders(s).map((o) => [o.id, !!o.story]), [['zheng', true]]);
  s = begin({ n: 2 });
  assert.deepEqual(Z().orders(s).map((o) => o.id), ['qian', 'zheng', 'luo']);
  s = begin({ n: 6 });
  const seen = {};
  for (s.day = 10; s.day < 14; s.day++) { const o = Z().orders(s); assert.ok(o.length <= 3 && o.length >= 2); for (const q of o) { assert.ok(!q.story); seen[q.id] = 1; } }
  assert.equal(Object.keys(seen).length, 6, '几天里都轮得到');
  s.daily.sea.fed = { zheng: 1, luo: 1, qian: 1, mo: 1, cai: 1, feng: 1 };
  assert.equal(Z().orders(s).length, 0, '今天送过的就不点了');
});

test('照单装：挑对得上的装，贵的先装，装得下为止', () => {
  const s = begin({ lv: 1 });
  s.dishes = { spicy_crab: 2, lobster_feast: 1, grilled_fish: 4, steamed_bass: 1 };
  assert.deepEqual(Z().fill(s), { lobster_feast: 1, steamed_bass: 1 });
  s.dishes = { grilled_fish: 4 };
  assert.deepEqual(Z().fill(s), { grilled_fish: 1 }, '缺一份辣的，先装有的');
  const t = begin({ lv: 1, n: 2 });
  t.dishes = { grilled_fish: 30 };
  assert.equal(Object.values(Z().fill(t)).reduce((a, b) => a + b, 0), Z().CAP[1]);
  assert.equal(Object.values(Z().fill(begin({ lv: 2 }), true)).length, 0);
});

test('灯傍晚才亮：白天去，人在睡觉', () => {
  const s = begin({ clock: 12 }), log = record('sea:say');
  s.dishes = { spicy_crab: 1, grilled_fish: 1 };
  Z().go(s, { spicy_crab: 1, grilled_fish: 1 }); calm(); moor('zheng'); run(0.1);
  assert.equal(Z().lit(s), false);
  G.Sim.act();
  assert.equal(log.length, 1); assert.equal(G.Side.past(s, 'light1'), false);
  assert.equal(Z().loaded(), 2);
});

test('送对了菜：收钱、听故事、雾退一圈；下一盏接着等', () => {
  const s = begin(), log = record('sea:fed', 'side:step');
  s.dishes = { spicy_crab: 2, grilled_fish: 1 };
  Z().go(s, { spicy_crab: 2, grilled_fish: 1 }); calm(); moor('zheng'); run(0.1);
  assert.equal(G.Sim.near().kind, 'light');
  const c = s.coins, warm = Z().trip.warm;
  G.Sim.act();
  assert.ok(G.Side.past(s, 'light1'));
  const pay = ['spicy_crab', 'grilled_fish'].reduce((a, id) => a + Math.round(G.menuPrice(s, id) * (1 + warm / 100)), 0) + Z().FARE.zheng;
  assert.equal(log[0].evt, 'sea:fed'); assert.equal(log[0].p.coins, pay);
  assert.equal(s.coins - c, pay);
  assert.equal(Z().trip.hold.spicy_crab.n, 1, '只收一份辣的');
  assert.deepEqual(Z().known(s), ['zheng']); assert.equal(Z().next(s), 'luo');
  assert.equal(s.daily.sea.fed.zheng, 1, '今天不再点了');
  assert.ok(s.known.salt_hairtail && s.inv.hairtail > 0, '郑婆教的菜');
  assert.equal(Z().mist(s, light('luo').x, light('luo').y), 0);
});

test('带错了菜：说想吃什么，不扣什么', () => {
  const s = begin(), log = record('sea:say', 'sea:fed');
  s.dishes = { spicy_crab: 3 }; s.side.seen.light1 = stamp(5, 12);
  Z().go(s, { spicy_crab: 0 }); calm(); moor('luo'); run(0.1);
  const c = s.coins;
  G.Sim.act();
  assert.deepEqual(log.map((e) => e.evt), ['sea:say']); assert.equal(s.coins, c);
  assert.equal(G.Side.past(s, 'light2'), false);
});

test('大商船要十二份：小船分两趟送，收过的记着', () => {
  const s = begin({ n: 2, lv: 1 }), log = record('sea:fed');
  s.dishes = { grilled_fish: 20 };
  Z().go(s, { grilled_fish: 8 }); calm(); moor('qian'); run(0.1);
  G.Sim.act();
  assert.equal(log.length, 1); assert.equal(log[0].p.done, false);
  assert.equal(G.Side.past(s, 'light3'), false); assert.deepEqual(s.sea.got.qian, [8]);
  Z().back('');
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot())); assert.deepEqual(back.sea.got.qian, [8], '存了档也记着');
  assert.deepEqual(Z().fill(s), { grilled_fish: 6 }, '还差四份，另外两份装给郑家老两口（不辣的）');
  Z().go(s, { grilled_fish: 6 }); calm(); moor('qian'); run(0.1);
  G.Sim.act();
  assert.ok(G.Side.past(s, 'light3')); assert.equal(Z().loaded(), 2);
});

test('听过故事以后再送：给菜钱、路费和当地海货，一天一回', () => {
  const s = begin({ n: 2, lv: 2 }), log = record('sea:fed');
  s.dishes = { spicy_crab: 9 };
  Z().go(s, { spicy_crab: 9 }); calm(); moor('luo'); run(0.1);
  const urchin = s.inv.urchin || 0;
  G.Sim.act();
  assert.equal(log[0].p.done, true);
  assert.ok((s.inv.urchin || 0) > urchin); assert.equal(s.sea.fed.luo, 1);
  const c = s.coins; G.Sim.act(); assert.equal(s.coins, c, '今天吃饱了');
});

test('凉透了也收，只按原价', () => {
  const s = begin();
  s.dishes = { spicy_crab: 1, grilled_fish: 1 };
  Z().go(s, { spicy_crab: 1, grilled_fish: 1 }); calm(); moor('zheng'); run(0.1);
  Z().trip.warm = 0;
  const c = s.coins; G.Sim.act();
  assert.equal(s.coins - c, G.menuPrice(s, 'spicy_crab') + G.menuPrice(s, 'grilled_fish') + Z().FARE.zheng);
});

// ---------- 定期航线 ----------

test('听过故事的灯能开航线：付一次钱，每天早上带回金币和海货', () => {
  const s = begin({ n: 1 });
  assert.ok(Z().routeWhy(s, 'luo'), '没见过面的不行');
  s.coins = 100; assert.match(Z().routeWhy(s, 'zheng'), /金币/); assert.equal(Z().openRoute(s, 'zheng'), false);
  s.coins = 9000; assert.equal(Z().routeWhy(s, 'zheng'), '');
  assert.equal(Z().openRoute(s, 'zheng'), true); assert.equal(s.coins, 9000 - Z().ROUTES.zheng.cost);
  assert.equal(Z().openRoute(s, 'zheng'), false, '开过了');
  const c = s.coins, n = s.inv.hairtail || 0;
  G.Sim.sleep(); G.Sim.nextDay();
  assert.ok(s.coins >= c + Z().ROUTES.zheng.coins); assert.equal(s.inv.hairtail, n + Z().ROUTES.zheng.goods.hairtail);
  assert.ok(s.daily.sea.morning.coins > 0);
  for (const id of IDS) { const r = Z().ROUTES[id]; assert.ok(r.cost > r.coins * 8, `${id} 回本别太快`); for (const it of Object.keys(r.goods)) assert.ok(G.ITEMS[it], it); }
});

// ---------- 这条线怎么走 ----------

test('小馆三级、有了码头，漂来一盏灯；别的线不挡它，它也不挡别的线', () => {
  const start = (o) => { const s = begin(Object.assign({ lv: 0 }, o)); s.side.seen = {}; s.side.open = {}; G.Side.check(s); return s; };
  let s = start({ rest: 2 }); assert.notEqual(G.Side.due(s), 'sea1');
  s = start({ rest: 3 }); s.buildings.pier = 0; G.Side.check(s); assert.notEqual(G.Side.due(s), 'sea1');
  s = start({ rest: 3 }); assert.equal(G.Side.due(s), 'sea1');
  assert.ok(G.Building.canUpgrade(s, 'dock').reasons.some((r) => r.code === 'story'));
  G.Side.play('sea1');
  assert.ok(!G.Building.canUpgrade(s, 'dock').reasons.some((r) => r.code === 'story'));
  s.clock = 12; assert.equal((G.Side.visitor(s) || {}).id, 'tags1', '同一天，竹牌的老人照样来');
});

test('老存档也一样：先看见漂来的灯，才盖得了船坞；盖好就下水', () => {
  const s = begin({ lv: 0 }); s.side.seen = {}; s.side.open = {}; s.side.free = 1; G.Side.check(s);
  assert.ok(G.Side.why(s, 'dock', 1), '老存档别的都不拦，这条是新故事，要从头看');
  assert.equal(G.Side.due(s), 'sea1');
  G.Side.play('sea1');
  assert.equal(G.Side.why(s, 'dock', 1), ''); assert.equal(G.Side.due(s), '');
  s.buildings.dock = 1; G.Side.check(s);
  assert.equal(G.Side.due(s), 'sea2'); assert.ok(Z().why(s), '还没下水');
  G.Side.play('sea2');
  assert.equal(Z().why(s), '');
});

test('六盏灯都送到，隔天天黑大伙儿上岸：第七行有人写了', () => {
  const s = begin({ n: 5, lv: 5 });
  s.dishes = { carp_soup: 1 };
  Z().go(s, { carp_soup: 1 }); calm(); moor('feng'); run(0.1); G.Sim.act();
  assert.ok(G.Side.past(s, 'light6'));
  Z().back('');
  assert.equal(G.Side.due(s), '', '今晚先回去');
  s.day += 1; s.clock = 19; s.daily = G.newDaily(s.day);
  assert.equal(G.Side.due(s), 'sea9');
  G.Side.play('sea9');
  assert.ok(G.Side.done(s, 'sea')); assert.ok(s.known.seven_pot);
  assert.equal(Z().next(s), ''); assert.ok(Z().orders(s).every((o) => !o.story));
});

test('这条线每一段都有话说，二选一的两边都接得上', () => {
  const s = begin({ n: 5 });
  for (const q of arc().steps) {
    assert.ok(G.Lore.hint(q.id, s).length > 6, `${q.id} 在等什么`);
    if (q.site) continue;
    for (const home of [0, 20]) {
      s.tale.home = home;
      const lines = G.Lore.scene(q.id, s);
      assert.ok(lines.length >= 8, q.id);
      const picks = lines.filter((l) => l.pick);
      assert.ok(picks.length <= 1);
      for (const l of picks) { assert.equal(l.text.length, 2); for (const i of [0, 1]) assert.ok(lines.some((x) => x.if && x.if[0] === l.pick && x.if[1] === i), `${q.id} ${l.pick} ${i}`); }
      for (const l of lines) for (const t of [].concat(l.text)) { assert.ok(t.length <= 44, `太长：${t}`); assert.ok(!/undefined|null/.test(t), t); }
    }
  }
});

test('该做什么：带着菜就指那盏灯，天晚了就指家', () => {
  const s = begin();
  s.dishes = { spicy_crab: 1, grilled_fish: 1 };
  Z().go(s, { spicy_crab: 1, grilled_fish: 1 }); calm();
  let g = G.Sim.guide();
  assert.equal(g.light, 'zheng'); assert.ok(g.label.length <= 14);
  G.Sim.navigate(g); assert.ok(run(30, () => G.Sim.near() && G.Sim.near().kind === 'light'), '点大按钮，船自己开过去');
  s.clock = 23.2; g = G.Sim.guide(); assert.ok(g.home);
  G.Sim.navigate(g); assert.equal(G.Town.at, '', '点一下就到家');
});

test('乱推乱点几分钟：位置、金币、菜都对得上', () => {
  for (const seed of [3, 4, 5]) {
    const s = begin({ lv: 1 + (seed % 5), n: seed, seed, clock: 12 });
    s.dishes = { spicy_crab: 6, carp_soup: 6 };
    Z().go(s, { spicy_crab: 6, carp_soup: 6 });
    for (let i = 0; i < 70 / DT && G.Town.at === 'sea'; i++) {
      if (i % 40 === 0) { const a = G.random() * 7; push(Math.cos(a), Math.sin(a)); }
      if (i % 97 === 0) G.Sim.act();
      if (i % 211 === 0) { push(0, 0); G.Sim.tap(G.player.x + G.randRange(-90, 90), G.player.y + G.randRange(-90, 90)); }
      if (G.Fight.cur) { G.Fight.hold = i % 3 > 0; }
      G.Sim.update(DT);
      assert.ok(isFinite(G.player.x) && isFinite(G.player.y) && Number.isInteger(s.coins) && s.coins >= 0);
      assert.ok(Z().trip.warm >= 0 && Z().trip.warm <= 100);
    }
    const hold = Z().trip ? Object.values(Z().trip.hold).reduce((a, h) => a + h.n, 0) : 0;
    assert.ok(hold <= 12);
    for (const id of Object.keys(s.inv)) assert.ok(Number.isInteger(s.inv[id]) && s.inv[id] >= 0, id);
  }
});
