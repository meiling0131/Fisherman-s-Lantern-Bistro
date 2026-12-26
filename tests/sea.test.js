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
/** 今天两市她都自己收了牌：到了饭点，店也不自己开门。 */
const shut = (s) => { s.open = false; s.daily.fired.lunchShut = s.daily.fired.dinnerShut = 1; };
/** 能出海的一局：小船 lv 级，前 n 盏灯底下的故事听过了，站在村里，店今天歇着。 */
function begin(o) {
  const q = Object.assign({ lv: 1, n: 0, clock: 18, day: 9, seed: 1, rest: 5 }, o);
  const s = fresh(q.seed);
  Object.assign(s.buildings, { restaurant: q.rest, stove: 5, storage: 3, pier: 1, dock: q.lv });
  s.day = q.day; s.clock = q.clock; s.daily = G.newDaily(q.day); shut(s);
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
/** 这个人这种时候会说的话，都在里头。 */
const says = (id, what) => { const o = new Set(); for (let i = 0; i < 40; i++) o.add(G.SeaLore.line(id, what)); return o; };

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
  assert.equal(Z().trip.hold.spicy_crab.n, 2); assert.equal(Z().trip.hold.spicy_crab.fine, 2, '完美的先装'); assert.equal(Z().trip.hold.carp_soup.prime, 4);
  assert.equal(G.fish.length, 0, '村里的鱼不跟着来');
  const t = Z().trip; assert.equal(Z().go(s, {}), false, '已经在海上了'); assert.equal(Z().trip, t);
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
  s = begin({ day: 10 }); G.Tale.night = { stage: 'boat' }; assert.match(Z().why(s), /他/, '他到家的那晚'); G.Tale.night = null;
});

test('海上到手的先收在船上：家里的厨师拿不到，返航一条不少；半路存档也不丢', () => {
  const s = begin({ lv: 2, n: 1, clock: 18 }), back = record('town:back'), gone = record('fish:gone');
  s.known.salt_hairtail = 1; s.taught.salt_hairtail = 1; s.inv = { spice: 40 }; s.dishes = {};
  Z().go(s, {}); calm(); put(105, 60);
  G.addItem(s, 'hairtail', 9, true);
  assert.equal(s.inv.hairtail || 0, 0, '家里的鱼篓里没有'); assert.equal(G.Town.pack.hairtail, 9);
  assert.equal(G.Cooking.enqueue(s, 'salt_hairtail', 1), 0, '家里做不成'); assert.equal(gone.length, 0);
  const snap = G.Sim.snapshot(); assert.equal(snap.inv.hairtail, 9, '存档里算进鱼篓'); assert.equal(G.Town.pack.hairtail, 9, '身上的不动');
  Z().back('due');
  assert.equal(s.inv.hairtail, 9); assert.deepEqual(G.Town.pack, {});
  assert.deepEqual(back[0].p.got, { hairtail: 9 }, '被叫回来的，说一声带回了什么');
});

test('返航：没卖掉的菜回出餐台，人落在船坞跟前，记下这一趟', () => {
  const s = begin({ lv: 2 }), log = record('sea:home', 'town:back'), village = G.map;
  s.dishes = { carp_soup: 5 }; s.fine = { carp_soup: 2 }; s.daily.premium = { carp_soup: 3 };
  Z().go(s, { carp_soup: 5 });
  run(1);
  assert.equal(Z().back(''), true);
  assert.equal(G.Town.at, ''); assert.equal(G.map, village); assert.equal(Z().trip, null);
  assert.deepEqual([s.dishes.carp_soup, s.fine.carp_soup, s.daily.premium.carp_soup], [5, 2, 3]);
  assert.equal(s.sea.trips, 1);
  assert.equal(log.filter((e) => e.evt === 'sea:home').length, 1); assert.equal(log.filter((e) => e.evt === 'town:back' && e.p.id === 'sea').length, 1);
  assert.ok(G.Map.walkable(G.map, Math.floor(at().x), Math.floor(at().y)), '人站在岸上');
  assert.ok(G.fish.length > 0, '村里的鱼还在');
});

test('每趟记一笔：头一趟不算破纪录，往后比最好的那趟多才算', () => {
  const s = begin({ n: 1, clock: 10 }), log = record('sea:home');
  const out = (coins, fish) => { Z().go(s, {}); const t = Z().trip; calm(); t.coins = coins; t.got = { croaker: fish, wood: 9 }; Z().back(''); return [t.first, log[log.length - 1].p.record]; };
  assert.deepEqual(out(300, 5), [true, false]); assert.equal(log[0].p.fish, 5, '木料不算鱼');
  assert.deepEqual(out(200, 5), [false, false]); assert.deepEqual(out(301, 1), [false, true]); assert.deepEqual(out(0, 6), [false, true]); out(10, 2);
  assert.deepEqual(s.sea.best, { coins: 301, fish: 6 }); assert.equal(s.sea.trips, 5);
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

// 手指推着推着滑出屏幕、碰着系统的手势，摇杆就松了：帆还张着，船不该停
test('手指离开摇杆，船照原来的方向接着走，慢一点；收帆才停', () => {
  const s = begin(), first = record('sea:coast');
  Z().go(s, {}); calm(); put(105, 60);
  push(0, 1); run(2); const full = speed(), x = at().x;
  assert.equal(Z().coasting(), false);
  G.Sim.coast(0, 1); push(0, 0); run(1.2);
  assert.ok(Z().coasting() && speed() > full * 0.7 && speed() < full * 0.8, `${speed()} / ${full}`);
  assert.ok(Math.abs(at().x - x) < 0.3, '还是原来的方向');
  assert.equal(G.Sim.furl(), true); run(3);
  assert.ok(speed() < 0.15 && !Z().coasting(), '收了帆，停下来');
  assert.equal(G.Sim.furl(), false, '已经停着');
  G.Sim.coast(1, 0); assert.deepEqual(first.map((e) => e.p.first), [true, false], '头一回说一句怎么停');
  put(105, 60); push(0, 0.4); run(1); G.Sim.coast(0, 0.4); push(0, 0); run(2);
  assert.ok(speed() < full * 0.5, '轻轻推着松手，也就轻轻地走');
});

test('船自己走着：推摇杆、点海面都接得过去；到了灯跟前、顶着岸、进了雾，自己收帆', () => {
  const s = begin({ n: 2 });
  Z().go(s, {}); calm(); put(105, 60);
  G.Sim.coast(0, 1); run(1); push(1, 0); run(0.2); assert.equal(Z().coasting(), false); push(0, 0); run(2); assert.ok(speed() < 0.3);
  G.Sim.coast(1, 0); G.Sim.tap(103 * T, 58 * T); assert.equal(Z().coasting(), false); assert.ok(run(8, () => Math.hypot(at().x - 103, at().y - 58) < 1));
  const l = light('zheng');
  put(l.x + l.r * l.wide + 9, l.y); G.Sim.coast(-1, 0);
  assert.ok(run(8, () => !Z().coasting()), '到了灯跟前该停'); run(2);
  assert.ok(Z().beside() && speed() < 0.3, '停在够得着的地方');
  G.Sim.coast(1, 0); run(1); assert.ok(Z().coasting(), '从灯跟前走开，不会又停');
  const S = M().START;
  put(S.x, S.y); G.Sim.coast(-1, 0); assert.ok(run(12, () => !Z().coasting()), '顶着码头，不推了');
  const m = begin(); Z().go(m, {}); calm(); put(105, 70); G.Sim.coast(0, 1);
  assert.ok(run(14, () => !Z().coasting()), '进了雾就停');
  G.Sim.coast(0, 0); assert.equal(Z().coasting(), false, '推杆回到中间再松手，就是要停');
  Z().back(''); G.Sim.coast(1, 0); const w = G.player.x; run(1); assert.ok(Math.abs(G.player.x - w) < 1, '在岸上，松手就站住'); assert.equal(G.Sim.furl(), false);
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
  for (let i = 0; i < 90; i++) { G.Sim.update(DT); assert.ok(Math.hypot(at().x - r.x, at().y - r.y) > r.r + 0.69, '开进石头里了'); }
  assert.ok(log.length >= 1 && log.length <= 3, `${log.length}`);
  const ram = () => { put(r.x, r.y - r.r - 0.75); G.player.vy = 5 * T; run(DT); }, k = log.length;
  run(1.1); const w = Z().trip.warm; ram(); assert.equal(log.length, k + 1); assert.ok(w - Z().trip.warm > 7.5, '洒掉一点汤'); ram(); run(0.5); ram(); assert.equal(log.length, k + 1, '一下撞上只洒一回'); run(0.6); ram(); assert.equal(log.length, k + 2);
  const n = log.length; put(r.x, r.y - r.r - 1.2); push(0, 0.15); run(3);
  assert.equal(log.length, n, '轻轻蹭着不算撞');
});

test('船开不上岸，也开不进雾里', () => {
  const s = begin(), log = record('sea:mist');
  Z().go(s, {}); calm();
  push(0, -1); run(6);
  assert.ok(at().y > M().HOME.y + 30.5, '停在水边');
  const land = () => { assert.ok(!M().dry(G.map.village, at().x, at().y), '上岸了'); return false; }, S = M().START;
  put(S.x, S.y); push(1, 0); run(5, land); assert.ok(at().x > S.x + 2 && at().x < 114, '东边是沙滩');
  put(S.x, S.y); push(-1, 0); run(5, land); assert.ok(at().x < S.x - 2 && at().x > 96, '西边是码头');
  log.length = 0;
  put(105, 70); push(0, 1); run(10);
  const d = Math.hypot(at().x - M().START.x, at().y - M().START.y);
  const deep = M().mist(0, at().x, at().y); assert.ok(deep > 0.8 && deep < 1.8, `推着也只进得去一点点：${deep}，离家 ${d}`);
  assert.equal(log.length, 1, '提醒一回就够了');
  push(0, 0); run(6); assert.ok(M().mist(0, at().x, at().y) < 1.05, '松了手，雾把船送出来');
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

test('点着灯过去，到了就靠上去，不用再按；没听说过的灯看不见，也去不了', () => {
  assert.deepEqual(Z().shown(begin({ n: 2 })), ['zheng', 'luo', 'qian']);
  const s = begin(), log = record('sea:fed', 'sea:sight'), l = light('zheng'), far = light('feng');
  assert.deepEqual(Z().shown(s), ['zheng']);
  s.dishes = { spicy_crab: 1, grilled_fish: 1 }; Z().go(s, { spicy_crab: 1, grilled_fish: 1 }); calm();
  assert.equal(Z().sail('feng'), false); put(far.x, far.y - far.r - 1.2); assert.equal(Z().beside(), null); assert.equal(G.Sim.near().kind, 'dash'); assert.equal(Z().sail('feng', true), false);
  put(105, 50); assert.equal(Z().tap(l.x * T, l.y * T), 'light');
  assert.ok(run(20, () => log.some((e) => e.evt === 'sea:fed')), '到了还得再按一下');
  const sight = log.filter((e) => e.evt === 'sea:sight' && e.p.id === 'zheng'); assert.equal(sight.length, 1, '望见了只说一回'); assert.equal(sight[0].p.first, true);
});

test('点鱼群、点箱子就追过去，追不上就算了；手指按住，船头跟着走；点雾里不去', () => {
  const s = begin({ clock: 10 }), log = record('sea:mist');
  Z().go(s, {}); calm(); put(105, 56);
  const q = Z().drop('crate', 105, 66);
  assert.equal(Z().tap(q.x + 10, q.y), 'chase'); assert.equal(Z().trip.goal.chase, q);
  run(8.5, () => { q.x = G.player.x + 80; q.y = G.player.y; return false; }); assert.ok(Z().trip.goal, '还在追');
  run(1, () => { q.x = G.player.x + 80; q.y = G.player.y; return false; }); assert.equal(Z().trip.goal, null, '老追不上，不追了');
  calm(); put(105, 50); Z().drop('crate', 105, 56); const box = Z().trip.things[0]; Z().tap(box.x, box.y);
  assert.ok(run(4, () => !Z().trip.things.length), '追上了就捞'); run(0.1); assert.equal(Z().trip.goal, null);
  assert.equal(G.Sim.ring(), 0, '船上没有出手的圈');
  put(105, 50); assert.equal(G.Sim.hold(112 * T, 50 * T), 'move'); run(1); assert.ok(G.player.vx > 0); run(0.4); assert.equal(Z().trip.goal, null, '抬了手就停');
  assert.equal(Z().tap(105 * T, 100 * T), 'none'); assert.equal(log.length, 1); assert.equal(Z().trip.goal, null);
});

test('别人的船开不穿，轻轻挨着，不洒汤', () => {
  const s = begin({ n: 2 }), log = record('sea:bump'); s.dishes = { carp_soup: 1 };
  Z().go(s, { carp_soup: 1 }); calm();
  for (const id of ['zheng', 'luo', 'qian']) { const l = light(id); put(l.x + 0.3, l.y - l.r - 3); push(0, 1); run(3, () => { assert.ok(M().off(l, at().x, at().y) > 0.69, id); return false; }); }
  assert.equal(log.length, 0);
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
  calm(); put(105, 60); Z().drop('crate', 105, 90); Z().school('squid', 105, 90); run(DT); assert.equal(t.things.length + t.shoals.length, 2);
  put(105, 52); run(DT); assert.equal(t.things.length + t.shoals.length, 0, '远了就收');
});

test('头一趟出海：箱子、鱼群、瓶子、海豚都见识一遍', () => {
  const s = begin({ clock: 10 }), log = record('sea:meet');
  Z().go(s, {}); put(105, 50);
  let k = 0; assert.ok(run(90, () => { k += DT; push(Math.cos(k / 5), Math.sin(k / 5)); return log.length >= 5; }));
  assert.deepEqual(log.slice(0, 5).map((e) => e.p.kind), ['crate', 'shoal', 'bottle', 'shoal', 'dolphin']);
});

test('漂箱：碰到就捞上来，里头有东西', () => {
  const s = begin(), log = record('sea:crate'), all = () => JSON.stringify([s.coins, s.wood, s.stone, G.Town.pack]), before = all();
  Z().go(s, {}); calm(); put(105, 60);
  for (let i = 0; i < 12; i++) { Z().drop('crate', 105, 60); run(0.1); }
  assert.equal(log.length, 12);
  assert.equal(Z().trip.things.length, 0);
  assert.notEqual(all(), before);
  for (const e of log) assert.ok(Object.values(e.p.got).every((n) => n > 0 && Number.isInteger(n)), JSON.stringify(e.p.got));
  assert.ok(new Set(log.map((e) => Object.keys(e.p.got)[0])).size >= 3, '不总是同一样');
});

test('箱子里：小馆越大越沉，胡椒得先认识钱管事；金币算进这一趟', () => {
  const haul = (o) => { const s = begin(o), log = record('sea:crate'); Z().go(s, {}); calm(); put(105, 60); for (let i = 0; i < 80; i++) { Z().drop('crate', 105, 60); run(DT); } return { s, t: Z().trip, got: log.map((e) => e.p.got) }; };
  const a = haul({ rest: 1 }), b = haul({ rest: 5, n: 3 }), most = (r) => Math.max(...r.got.map((g) => g.coins || 0));
  assert.ok(most(b) > most(a) * 3, `${most(a)} ${most(b)}`);
  assert.ok(a.got.every((g) => !g.pepper)); assert.ok(b.got.some((g) => g.pepper));
  assert.equal(b.t.coins, b.got.reduce((n, g) => n + (g.coins || 0), 0)); assert.equal(b.s.daily.sea.coins, b.t.coins); assert.equal(b.t.crates, 80);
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
  assert.equal(G.Town.pack.croaker, log.length); assert.equal(s.stats.caught.croaker, log.length);
  assert.equal(Z().trip.got.croaker, log.length);
  assert.equal(log[2].p.n, 3, '连着网上来的有个数');
  const big = Math.max(...log.map((e) => e.p.cm));
  assert.equal(s.stats.caughtToday, log.length); assert.equal(s.daily.log.sea, log.length); assert.equal(s.records.croaker, big); assert.deepEqual(s.daily.big, { sp: 'croaker', cm: big });
});

test('鱼群整群背着船跑，跑一阵就累；船停在边上也散不成圈；不上岸', () => {
  const s = begin({ clock: 10 }), d = G.FISH.croaker;
  Z().go(s, {}); calm(); put(105, 45);
  const q = Z().school('croaker', 105, 49); q.ang = 0; q.wind = 3;      // 本来往东游，船从北边来
  const press = () => { G.player.x = q.x; G.player.y = q.y - 3.5 * T; return false; };
  run(0.6, press); const y0 = q.fish.map((f) => f.y), x0 = q.fish.map((f) => f.x); run(1.2, press);
  q.fish.forEach((f, i) => { assert.ok(f.y - y0[i] > d.flee * 1.2 * T * 0.6, '落下了一条'); assert.ok(Math.abs(f.x - x0[i]) < (f.y - y0[i]) * 0.8, '往旁边散了'); });
  const lag = q.fish.map((f) => q.y - f.y).sort((a, b) => a - b)[q.fish.length >> 1] / T; assert.ok(lag < 0.8, `多半条都落在后头：${lag}`);
  let fast = 0, slow = 99; run(9, () => { press(); fast = Math.max(fast, q.v); slow = Math.min(slow, q.v); return false; });
  assert.ok(fast >= d.flee * 0.99 && slow < d.flee * 0.5, `${fast} ${slow}`);
  put(20, 100); G.player.x = q.x - 20 * T; G.player.y = q.y; run(0.2); assert.ok(q.v < d.cruise, '船远了就慢慢游');
  calm(); put(125, 33); const near = Z().school('croaker', 125, 29.4);
  run(5, () => { G.player.x = near.x; G.player.y = near.y + 3 * T; for (const f of near.fish) assert.ok(!M().dry(G.map.village, f.x / T, f.y / T), '上岸了'); return false; });
});

test('一片海一样鱼，白天晚上不一样；远海才有旗鱼', () => {
  const kinds = (x, y, clock) => { const o = new Set(); for (let i = 0; i < 60; i++) o.add(Z().species(x, y, clock)); return o; };
  const near = M().START, l = light('feng'), c = light('cai');
  assert.ok(kinds(near.x, near.y + 12, 21).has('hairtail')); assert.ok(!kinds(near.x, near.y + 12, 11).has('hairtail'));
  assert.ok(kinds(near.x, near.y + 12, 11).has('croaker'));
  assert.ok(kinds(c.x, c.y, 12).has('grouper')); assert.ok(!kinds(near.x, near.y + 12, 12).has('grouper'));
  assert.ok(kinds(l.x, l.y, 12).has('sailfish')); assert.ok(!kinds(near.x, near.y + 12, 12).has('sailfish')); assert.ok(!kinds(l.x, l.y, 21).has('sailfish'), '旗鱼白天才有');
  const p = light('luo'); assert.ok(kinds(p.x, p.y, 12).has('urchin')); assert.ok(!kinds(near.x, near.y + 12, 12).has('urchin'));
  assert.ok(kinds(p.x, p.y + 20, 12).has('flyfish')); assert.ok(!kinds(near.x, near.y + 12, 12).has('flyfish'));
  for (const k of [...kinds(near.x, near.y + 40, 12), ...kinds(near.x, near.y + 40, 21), ...kinds(l.x, l.y, 21)]) assert.ok(G.FISH[k], k);
});

test('旗鱼：追上了先拉一会儿，赢了顶三条', () => {
  for (const win of [true, false]) {
    const s = begin({ lv: 5, n: 5 }), log = record('sea:lost');
    Z().go(s, {}); calm(); put(111, 172);
    const q = Z().school('sailfish', 111, 172.4);
    assert.equal(q.fish.length, 1);
    run(0.2);
    assert.ok(G.Fight.cur, '该拉锯了');
    G.Sim.navigate({ home: true }); assert.equal(G.Town.at, 'sea', '正拉着鱼，大按钮不管用');
    G.Fight.hold = true; G.Fight.update(DT);
    G.Fight.cur.pull = win ? 101 : -1; if (!win) G.Fight.hold = false;
    G.Fight.update(DT);
    assert.equal(G.Fight.cur, null);
    assert.equal(G.Town.have(s, 'sailfish'), win ? 3 : 0);
    if (win) assert.ok(s.records.sailfish > 0);
    else { assert.equal(log.length, 1); assert.equal(q.fish.length, 1); assert.ok(Math.hypot(q.fish[0].x / T - at().x, q.fish[0].y / T - at().y) > 4, '窜出去一段，还能再追'); }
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
  assert.ok(log[0].p.coins > G.menuPrice(s, 'carp_soup') * log[0].p.n * 2.5, '热的翻倍，再加三成');
  run(1); assert.equal(log.length, 1, '一条船只买一回'); run(5); assert.equal(Z().trip.things.length, 0, '买完就走');
  const g = begin({ lv: 5 }), many = record('sea:sell'); g.dishes = { grilled_fish: 32 };
  Z().go(g, { grilled_fish: 32 }); calm(); put(105, 60);
  for (let i = 0; i < 12; i++) { Z().trip.things.length = 0; Z().drop('boat', 105, 60); run(DT); }
  assert.equal(many.length, 12); assert.ok(many.every((e) => e.p.n === 1 || e.p.n === 2), '一条船买一两份');
  const e = begin(); Z().go(e, {}); calm(); put(105, 60);
  assert.equal(Z().drop('boat', 105, 60), null);
  const f = begin(); f.dishes = { spicy_crab: 1, grilled_fish: 2 };
  Z().go(f, { spicy_crab: 1, grilled_fish: 2 }); calm(); put(105, 60);
  assert.deepEqual(Z().spare(f), { grilled_fish: 1 }, '答应了郑家老两口的，不卖给别人');
  Z().drop('boat', 105, 60); run(0.1);
  assert.deepEqual([Z().trip.hold.spicy_crab.n, Z().trip.hold.grilled_fish.n], [1, 1]);
  assert.equal(Z().drop('boat', 105, 60), null, '没有多的，也就没人来买');
});

test('海豚：跟上它，快六秒', () => {
  const s = begin();
  Z().go(s, {}); calm(); put(105, 56);
  push(0, 1); run(2); const v = speed();
  Z().drop('dolphin', at().x, at().y + 0.5); run(1);
  assert.ok(speed() > v * 1.2, `${speed()} ${v}`);
  run(8); assert.ok(speed() < v * 1.1, '只带一程'); assert.equal(Z().trip.things.length, 0, '带完就游走了');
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
  assert.deepEqual(log.slice(0, 12).map((e) => !!e.p.gift), Array(11).fill(false).concat(true), '捞齐了给一支签');
  assert.equal(log[12].p.bottle, true); assert.ok(log[12].p.got.coins > 0);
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

test('船越大，一天等菜的灯越多：小船三盏，暖炉船四盏，铜灯船五盏；船坞上写的也是这个数', () => {
  const most = (lv) => Math.max(...[9, 10, 11, 12, 13].map((day) => Z().orders(begin({ lv, n: 6, day })).length));
  assert.deepEqual([1, 2, 3, 4, 5].map(most), [3, 3, 3, 4, 5]);
  const { gives } = G.BUILDINGS.dock;
  assert.match(gives[4], /四盏灯/); assert.match(gives[5], /五盏灯/);
});

test('眼下谁在等菜：故事里那盏排头一个；听过故事的灯轮着点，小船一天最多三盏', () => {
  let s = begin();
  delete s.side.seen.sea2; assert.deepEqual(Z().orders(s), [], '还没下水，没有单子'); s = begin();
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
  assert.equal(Z().loaded(), 2); assert.equal(log[0].p.what, 'day');
  assert.ok(G.Sim.guide().home, '白天不往灯那儿指');
  s.clock = 16.95; assert.equal(Z().lit(s), false); s.clock = 17; assert.equal(Z().lit(s), true, '和晚市一块儿');
});

test('送对了菜：收钱、听故事、雾退一圈；下一盏接着等', () => {
  const s = begin(), log = record('sea:fed', 'side:step');
  s.dishes = { spicy_crab: 2, grilled_fish: 1 }; s.fine = { spicy_crab: 1 };
  Z().go(s, { spicy_crab: 2, grilled_fish: 1 }); calm(); moor('zheng'); run(0.1);
  assert.equal(G.Sim.near().kind, 'light');
  const c = s.coins, warm = Z().trip.warm;
  G.Sim.act();
  assert.ok(G.Side.past(s, 'light1'));
  const pay = Math.round(G.menuPrice(s, 'spicy_crab') * (1 + warm / 100) * 1.3) + Math.round(G.menuPrice(s, 'grilled_fish') * (1 + warm / 100)) + Z().FARE.zheng;      // 那份辣的是完美的，多付三成
  assert.equal(log[0].evt, 'sea:fed'); assert.equal(log[0].p.coins, pay);
  assert.equal(s.coins - c, pay);
  assert.deepEqual([Z().trip.hold.spicy_crab.n, Z().trip.hold.spicy_crab.fine], [1, 0], '只收一份辣的，完美的先端');
  assert.deepEqual(Z().known(s), ['zheng']); assert.equal(Z().next(s), 'luo');
  assert.equal(s.daily.sea.fed.zheng, 1, '今天不再点了');
  assert.ok(s.known.salt_hairtail && G.Town.pack.hairtail > 0, '郑婆教的菜');
  assert.equal(Z().mist(s, light('luo').x, light('luo').y), 0);
  const l = light('luo'), clear = record('sea:clear'); run(0.2); assert.equal(G.map.n, 1); assert.deepEqual(clear.map((e) => e.p.n), [1]);
  assert.ok(M().open(G.map, l.x, l.y - 4, 0)); assert.equal(G.map.blocked[Math.floor(l.y - 4) * G.map.w + Math.floor(l.x)], 0, '雾退了，船就开得过去');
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

test('靠过去没得送的时候，说的话对得上：带错了、没带、吃饱了、今天不点', () => {
  const ask = (o, id, dishes, fed) => { const s = begin(o), log = record('sea:say'); s.dishes = Object.assign({}, dishes); if (fed) s.daily.sea.fed[id] = 1; Z().go(s, dishes); calm(); moor(id); run(0.1); G.Sim.act(); assert.equal(log.length, 1); assert.ok(says(id, log[0].p.what).has(log[0].p.text)); return log[0].p.what; };
  assert.equal(ask({ n: 1 }, 'luo', { carp_soup: 2 }), 'wrong'); assert.equal(ask({ n: 1 }, 'luo', {}), 'ask');
  assert.equal(ask({ n: 1 }, 'zheng', { carp_soup: 2 }, true), 'full');
  const s = begin({ n: 6 }), quiet = IDS.find((id) => !Z().orders(s).some((o) => o.id === id)); assert.equal(ask({ n: 6 }, quiet, { carp_soup: 2 }), 'rest');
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
  assert.ok(G.Side.past(s, 'light3')); assert.equal(Z().loaded(), 2); assert.equal(s.sea.got.qian, undefined, '收齐了，这一单就清了');
});

test('照单装齐了，先去谁家都成：先到的那盏不会把答应了别家的吃掉', () => {
  const all = Object.keys(G.RECIPES).filter((id) => !G.RECIPES[id].odd && !G.RECIPES[id].town);
  let lamps = 0;
  for (let i = 1; i <= 60; i++) {
    const s = begin({ n: 6, lv: 5, day: 9 + i % 12, seed: i });
    s.dishes = {};
    for (let k = 0; k < 9; k++) s.dishes[all[Math.floor(G.random() * all.length)]] = 3 + Math.floor(G.random() * 8);
    Z().go(s, Z().fill(s)); calm();
    const ids = Z().mine(s), hold = JSON.stringify(Object.entries(Z().trip.hold).map(([id, h]) => [id, h.n]));
    for (let k = 0; k < ids.length; k++) { moor(ids[(k + i) % ids.length]); G.Sim.act(); }
    assert.deepEqual(ids.filter((id) => !s.daily.sea.fed[id]), [], `${i}：${hold}`);
    lamps += ids.length;
  }
  assert.ok(lamps > 200, `一共 ${lamps} 盏`);
});

test('没收齐的单子：故事里那盏隔天接着算，平时的作废', () => {
  const s = begin({ n: 2 }); s.sea.got = { qian: [8], zheng: [1, 0] };
  G.Sim.sleep(); G.Sim.nextDay();
  assert.deepEqual(s.sea.got, { qian: [8] });
});

test('听过故事以后再送：给菜钱、路费和当地海货，一天一回', () => {
  const s = begin({ n: 2, lv: 2 }), log = record('sea:fed'), shown = [];
  G.Tale.show = (id, end) => { shown.push(id); end(); };
  s.dishes = { spicy_crab: 9 };
  Z().go(s, { spicy_crab: 9 }); calm(); moor('luo'); run(0.1);
  const urchin = G.Town.have(s, 'urchin');
  G.Sim.act();
  assert.equal(log[0].p.done, true);
  assert.ok(G.Town.have(s, 'urchin') > urchin); assert.equal(s.sea.fed.luo, 1);
  const c = s.coins; G.Sim.act(); assert.equal(s.coins, c, '今天吃饱了');
  assert.deepEqual(shown, [], '故事只讲一遍'); G.Tale.show = null;
});

test('热乎劲过半，吃的人说热；往下就说凉了', () => {
  const eat = (warm) => { const s = begin({ n: 2, lv: 2 }), log = record('sea:fed'); s.dishes = { spicy_crab: 9 }; Z().go(s, { spicy_crab: 9 }); calm(); moor('luo'); run(0.1); Z().trip.warm = warm; G.Sim.act(); return log[0].p; };
  const a = eat(51), b = eat(49);
  assert.deepEqual([a.hot, b.hot], [true, false]); assert.ok(says('luo', 'hot').has(a.text) && !says('luo', 'cold').has(a.text), a.text); assert.ok(says('luo', 'cold').has(b.text) && !says('luo', 'hot').has(b.text), b.text);
  assert.ok(eat(95).coins > b.coins + 60, '越热越值钱');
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
  s.coins = 1e6; assert.match(Z().routeWhy(s, 'luo'), /没送到过/, '没见过面的不行'); assert.equal(Z().openRoute(s, 'luo'), false);
  s.coins = 100; assert.match(Z().routeWhy(s, 'zheng'), /金币/); assert.equal(Z().openRoute(s, 'zheng'), false);
  s.coins = 9000; assert.equal(Z().routeWhy(s, 'zheng'), '');
  assert.equal(Z().openRoute(s, 'zheng'), true); assert.equal(s.coins, 9000 - Z().ROUTES.zheng.cost);
  assert.equal(Z().openRoute(s, 'zheng'), false, '开过了');
  const c = s.coins, n = s.inv.hairtail || 0;
  G.Sim.sleep(); G.Sim.nextDay();
  assert.ok(s.coins >= c + Z().ROUTES.zheng.coins); assert.equal(s.inv.hairtail, n + Z().ROUTES.zheng.goods.hairtail);
  assert.equal(s.daily.sea.morning.coins, Z().ROUTES.zheng.coins, '只有通了的那条来钱');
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
  s = start({ rest: 3 }); s.side.seen.bench1 = stamp(s.day, 8); assert.equal(G.Side.due(s), 'sea1', '今天开过别的线，也不耽误它');
  s = start({ rest: 3, clock: 7 }); s.side.seen = { tags1: stamp(5, 12), sea1: stamp(5, 12) }; s.side.open = { tags: stamp(3, 6), camel: stamp(3, 6), sea: stamp(3, 6) };
  G.Actor.place(G.player, 38, 28); assert.equal(G.Side.due(s), 'camel1', '早上站在船坞边，骆驼照样来');
});

test('点船坞：下过水就是出海，没下水还是盖房子；人在海上，村里的事得先返航', () => {
  const s = begin(), log = record('ui:open', 'toast'), o = G.map.objects.find((q) => q.act === 'build' && q.id === 'dock');
  G.Actor.place(G.player, 38, 28); run(DT); assert.equal(G.Sim.near().target, o); assert.equal(G.Sim.near().label, '出海');
  G.Sim.act(); assert.deepEqual(log.pop().p, { panel: 'sea' });
  delete s.side.seen.sea2; assert.notEqual(G.Sim.near().label, '出海'); G.Sim.act(); assert.deepEqual(log.pop().p, { panel: 'build', id: 'dock' });
  told(s, 'sea2'); Z().go(s, {}); log.length = 0; assert.equal(G.Sim.visit(o), 'none'); assert.match(log[0].p.text, /返航/); assert.equal(G.Town.at, 'sea');
});

test('船坞造好，停船的那片水面鱼让开', () => {
  const s = begin({ lv: 0 }), cell = G.map.moor.dock.cells[0], x = (cell % G.map.w + 0.5) * T, y = (Math.floor(cell / G.map.w) + 0.5) * T;
  const f = Object.assign({}, G.fish[0], { x, y }); G.fish.push(f);
  s.buildings.dock = 1; G.bus.emit('build:done', { id: 'dock', level: 1 });
  assert.ok(!G.fish.includes(f));
});

test('每一段送什么：船模、五家人的拿手菜、海图、短褂，尾声一支签', () => {
  const s = begin(), log = record('side:step', 'decor:got', 'wear:got', 'lots:got'), got = {};
  s.side.seen = { sea1: stamp(5, 12), dock: stamp(5, 13) }; s.known = {}; s.known.salt_hairtail = 1; s.inv = {};
  for (const q of arc().steps.slice(2)) { log.length = 0; G.Side.play(q.id); got[q.id] = log.map((e) => (e.evt === 'side:step' ? e.p.gift && e.p.gift.text : e.p.id || e.p.n)).filter(Boolean); }
  assert.deepEqual(got.sea2, ['ship_model']); assert.deepEqual(got.light1, ['带鱼 ×3'], '会做的不再教，海货照给');
  assert.match(got.light2[0], /^学会「海胆拌饭」，还有海胆/); assert.match(got.light3[0], /「黄鱼面」/);
  assert.equal(got.light4[0], 'sea_chart'); assert.match(got.light4[1], /「飞鱼籽饭团」「糖醋鲤鱼」/, '下一盏要甜的，先教一道');
  assert.equal(got.light5[0], 'captain'); assert.match(got.light5[1], /「松鼠石斑」/); assert.match(got.light6[0], /「胡椒旗鱼排」/);
  assert.deepEqual(got.sea9, [1, '学会「七盏锅」']);
  assert.ok(s.inv.pepper >= 6 && s.inv.sailfish === 1 && s.inv.urchin === 3);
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
  assert.equal(G.Side.due(s), '', '今晚先回去'); s.clock = 22; assert.equal(G.Side.due(s), '', '当晚再晚也不来');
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

test('先送单子上那盏；有了海图，去过的灯都在图上', () => {
  let s = begin({ n: 1 }); s.dishes = { spicy_crab: 4, grilled_fish: 4 };
  Z().go(s, { spicy_crab: 4, grilled_fish: 4 }); calm(); put(112, 64);
  const far = (id) => Math.hypot(light(id).x - 112, light(id).y - 64); assert.ok(far('zheng') < far('luo'));
  assert.equal(G.Sim.guide().light, 'luo', '近不了多少，就先去阿螺那儿');
  const on = (n) => { s = begin({ n }); Z().go(s, {}); return [Z().points(s).map((p) => p.id), Z().orders(s).map((o) => o.id)]; };
  let [pts, asks] = on(3); assert.equal(pts[0], 'home'); assert.deepEqual(pts.slice(1).sort(), asks.slice().sort(), '没有海图，只指今天要菜的');
  assert.deepEqual(Z().points(s).filter((p) => p.next).map((p) => p.id), ['mo']);
  [pts] = on(4); assert.deepEqual(pts, ['home'].concat(IDS.slice(0, 5)));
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
      if (G.Town.at !== 'sea') break;
      assert.ok(Z().trip.warm >= 0 && Z().trip.warm <= 100);
      assert.ok(!M().dry(G.map.village, at().x, at().y) && M().ROCKS.every((r) => Math.hypot(at().x - r.x, at().y - r.y) > r.r) && M().LIGHTS.every((l) => M().off(l, at().x, at().y) > 0), '船开到了不该去的地方');
    }
    const hold = Z().trip ? Object.values(Z().trip.hold).reduce((a, h) => a + h.n, 0) : 0;
    assert.ok(hold <= 12);
    for (const id of Object.keys(s.inv)) assert.ok(Number.isInteger(s.inv[id]) && s.inv[id] >= 0, id);
  }
});

// ---------- 从头到尾 ----------

/** 照着单子做几份菜摆在出餐台上，每样挑最贵的；拿得出几样，看这局会做什么。 */
function cook(s) {
  const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)).sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a));
  for (const o of Z().orders(s)) for (const p of o.parts) { const id = ids.find((q) => Z().KINDS[p.kind](q)); assert.ok(id, `${o.id} 要${p.kind}的，这局一样都不会做`); s.dishes[id] = (s.dishes[id] || 0) + p.n - p.got; }
}
/** 装上单子上的菜，让船自己开到这盏灯送到，再返航。返回家里过了几个钟头。 */
function voyage(s, id) {
  const from = s.clock, had = JSON.stringify(s.sea.got[id]);
  assert.equal(Z().why(s), '');
  assert.equal(Z().go(s, Z().fill(s)), true);
  Z().sail(id, true);
  const fed = () => s.daily.sea.fed[id] || JSON.stringify(s.sea.got[id]) !== had;      // 收齐了，或者收下了一部分
  assert.ok(run(120, () => { if (G.Fight.cur) G.Fight.reset(); const t = Z().trip; if (t && !t.goal && !fed()) Z().sail(id, true); return fed(); }), `${id} 没送到`);
  Z().back('');
  return s.clock - from;
}
const night = (s) => { G.Sim.sleep(); G.Sim.nextDay(); shut(s); if (G.Home.inside) G.Home.leave(); };

test('从漂来的那盏灯，到六盏灯靠岸：一段一段走得通，中间不用碰存档', () => {
  const s = fresh(3);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, storage: 3, pier: 1 });
  s.day = 9; s.clock = 9; s.daily = G.newDaily(9); shut(s); s.tale.from = 1; s.side.free = 1; s.coins = 3e5; s.wood = s.stone = 5000; s.stats.served = 200;
  for (const id of ['spicy_crab', 'sweet_carp']) s.known[id] = 1;
  G.Tale.show = null; G.Sim.init(s); if (G.Home.inside) G.Home.leave();
  const log = [], began = s.day;
  G.bus.on('side:step', (e) => { if (arc().steps.some((q) => q.id === e.id)) log.push(e.id); });
  const hear = () => { const id = G.Side.due(s); if (arc().steps.some((q) => q.id === id)) G.Side.play(id); };
  const stand = (x, y) => { G.Actor.place(G.player, x, y); run(0.2); };
  stand(24, 22); hear();
  assert.deepEqual(log, ['sea1'], '老存档当天就看得见');
  assert.equal(G.Building.start(s, 'dock'), true); G.Building.rush(s, 'dock'); run(0.2);
  assert.equal(s.buildings.dock, 1);
  stand(56, 29); assert.notEqual(G.Side.due(s), 'sea2', '人在海湾，不会隔空下水');
  stand(38, 28); hear();
  assert.deepEqual(log, ['sea1', 'sea2']);
  for (let guard = 0; Z().next(s) && guard < 14; guard++) {
    if (s.clock < 17) s.clock = 17.1;
    if (s.clock > 22) { night(s); continue; }
    cook(s); voyage(s, Z().next(s)); s.dishes = {};
    assert.equal(G.Town.at, '');
  }
  assert.deepEqual(log.slice(2), IDS.map((_, i) => 'light' + (i + 1)));
  assert.ok(s.day - began <= 2, `用了 ${s.day - began} 天`);
  stand(24, 22); s.clock = Math.max(s.clock, 20); hear();
  assert.equal(log.length, 8, '当晚不来，隔一天');
  night(s); s.clock = 12; stand(24, 22); hear(); assert.equal(log.length, 8, '白天不来');
  s.clock = 19.5; stand(24, 22); hear();
  assert.equal(log[8], 'sea9'); assert.ok(G.Side.done(s, 'sea'));
  for (const id of G.RECIPE_ORDER) if (G.RECIPES[id].town === 'sea') assert.ok(s.known[id], `${G.RECIPES[id].name} 没人教`);
  assert.equal(new Set(log).size, 9);
});

test('从前的存档没有出海这几样：读进来补齐，当天就看得见漂来的灯', () => {
  const s = begin({ lv: 0, clock: 9 }); s.side.free = 1;
  const old = JSON.parse(JSON.stringify(G.Sim.snapshot()));
  delete old.sea; delete old.buildings.dock; delete old.daily.sea; delete old.daily.sold; delete old.daily.log.sea;
  for (const q of arc().steps) delete old.side.seen[q.id]; delete old.side.open.sea;
  const back = G.deserialize(JSON.stringify(old)); G.Sim.init(back); if (G.Home.inside) G.Home.leave(); run(0.2);
  assert.equal(back.buildings.dock, 0); assert.deepEqual(back.sea.got, {}); assert.deepEqual(back.daily.sea.fed, {});
  assert.equal(G.Side.due(back), 'sea1'); assert.match(Z().why(back), /由头/);
  G.Side.play('sea1'); assert.ok(!G.Building.canUpgrade(back, 'dock').reasons.some((r) => r.code === 'story'), '看过了，船坞就盖得了');
});

test('近的三盏，22 点收了市再出发也送得到；六盏灯单程都用不了一个钟头', () => {
  const hours = IDS.map((id, i) => { const s = begin({ n: i, lv: i < 2 ? 1 : i < 4 ? 2 : 3, clock: 22 }); for (const d of ['spicy_crab', 'sweet_carp']) s.known[d] = 1; cook(s); return voyage(s, id); });
  hours.forEach((h, i) => assert.ok(h > 0.05 && h < 1, `${IDS[i]} ${h.toFixed(2)}`));
  for (let i = 1; i < 3; i++) assert.ok(hours[i] > hours[i - 1], '越远越久');
  assert.ok(hours[0] + hours[1] + hours[2] < 1.2, `一晚跑完近的三盏还有富余：${hours.map((h) => h.toFixed(2))}`);
});

test('饭点店开着、人没雇齐，走不开；收了市、雇齐了、店没开，都能走', () => {
  let s = begin({ clock: 18 });
  assert.equal(Z().why(s), '', '店没开');
  G.Restaurant.setOpen(s, true);
  const m = G.Hours.MEALS[1];
  assert.match(Z().why(s), new RegExp(m.name)); assert.equal(Z().go(s, {}), false);
  s.residents.push({ id: 901, seed: 5, name: '甲', job: 'waiter', load: {} }, { id: 902, seed: 6, name: '乙', job: 'chef', load: {} });
  assert.equal(Z().why(s), '', '有人看店');
  s = begin({ clock: m.to + 0.1 }); G.Restaurant.setOpen(s, true);
  assert.equal(Z().why(s), '', '过了饭点');
  assert.equal(Z().go(s, {}), true); run(0.2); assert.equal(s.open, false, '过了饭点又没人看店，牌子收了');
});

test('海上是另一群人吃：本村吃腻了什么跟他们不相干，卖的也不记到本村的数上；日结单上有「出海」，不算营业收入', () => {
  const s = begin({ lv: 2 }), earned = s.stats.earnedToday;
  s.dishes = { braised_carp: 1, spicy_crab: 3, grilled_fish: 5 };
  s.daily.sold = { braised_carp: 40, grilled_fish: 12 };                     // 本村今天卖得太多，红烧鲤鱼比香辣蟹还便宜了
  assert.ok(G.menuPrice(s, 'braised_carp') < G.menuPrice(s, 'spicy_crab') && G.menuPrice(s, 'braised_carp', true) > G.menuPrice(s, 'spicy_crab', true));
  assert.deepEqual(Z().fill(s), { braised_carp: 1, grilled_fish: 1 }, '照海上的价，贵的先装');
  run(DT); const c = s.coins, was = Object.assign({}, s.daily.sold), fed = record('sea:fed'), met = record('sea:sell');
  Z().go(s, { braised_carp: 1, spicy_crab: 3, grilled_fish: 4 }); calm(); moor('zheng'); run(0.1);
  const full = (id) => Math.round(G.menuPrice(s, id, true) * Z().rate()), pay = full('braised_carp') + full('grilled_fish') + Z().FARE.zheng;
  G.Sim.act();
  assert.deepEqual(fed[0].p.dishes, { braised_carp: 1, grilled_fish: 1 }, '端过去的也是贵的在前');
  assert.equal(fed[0].p.coins, pay, '一文没少');
  put(105, 60); Z().drop('boat', 105, 60); run(0.1);
  const sold = 8 - Object.values(Z().trip.hold).reduce((a, h) => a + h.n, 0);
  assert.ok(met[0].p.n > 0); assert.equal(Z().trip.sold, sold, '这一趟的账上卖了几份，和船舱里少的对得上');
  assert.deepEqual(s.daily.sold, was, '本村的数没动');
  assert.equal(s.daily.sea.coins, s.coins - c); assert.equal(s.daily.sea.coins, Z().trip.coins);
  assert.equal(s.stats.earnedToday, earned, '评级、鱼宴只看店里');
  const sea = s.daily.sea.coins, log = record('day:end');
  Z().back(''); G.Sim.sleep();
  assert.equal(log[0].p.sea, sea);
});

test('一趟满舱：比原价多卖五六成，做菜的工夫算上，和守着店差不多；一天的单子就那么几份，刷不出钱', () => {
  const s = begin({ lv: 2, n: 3 });
  for (const d of ['spicy_crab', 'sweet_carp']) s.known[d] = 1;
  while (!Z().orders(s).some((o) => o.id === 'qian') || !Z().orders(s).some((o) => o.id === 'zheng')) s.day++;      // 挑一天点得满的
  cook(s);
  const load = Z().fill(s), plain = Object.keys(load).reduce((a, id) => a + load[id] * G.menuPrice(s, id), 0), log = record('sea:home');
  assert.equal(Object.values(load).reduce((a, b) => a + b, 0), 16);
  Z().go(s, load); calm();
  run(200, () => { calm(); const g = G.Sim.guide(); if (!g) return true; if (g.home) { G.Sim.navigate(g); return true; } if (!Z().trip.goal) G.Sim.navigate(g); return false; });
  const r = log[0].p, fare = r.fed.reduce((a, id) => a + Z().FARE[id], 0), k = (r.coins - fare) / plain;
  assert.equal(r.sold, 16);
  assert.ok(k > 1.3 && k < 1.9, `卖了原价的 ${k.toFixed(2)} 倍`);
  assert.ok(r.secs > 12 && r.secs < 90, `${r.secs} 秒`);
  for (const [lv, most] of [[2, 22], [5, 27]]) {
    const t = begin({ lv, n: 6 });
    for (t.day = 10; t.day < 22; t.day++) { t.daily = G.newDaily(t.day); const n = Z().orders(t).reduce((a, o) => a + o.parts.reduce((b, p) => b + p.n, 0), 0); assert.ok(n >= 6 && n <= most, `${lv} 级船，第 ${t.day} 天 ${n} 份`); }
  }
});

test('家里照常过日子：盖着的房子会完工，鱼汛、馋猫不来，渔火亮着也走得了', () => {
  const s = begin({ clock: 13 }), village = G.map;
  s.coins = 1e6; s.wood = s.stone = 9999;
  assert.equal(G.Building.start(s, 'garden'), true);
  s.glow = 100; G.Glow.active() || (G.Sim.light && G.Sim.light());
  s.open = false;
  Z().go(s, {}); calm();
  assert.ok(run(500, () => { calm(); return s.buildings.garden > 0; }), '工地停了');
  assert.equal(G.Town.at, 'sea'); assert.notEqual(G.map, village);
  assert.equal(G.Events.run, null); assert.equal(G.Events.catWild ? !!G.Events.catWild() : false, false);
  assert.ok(village.objects.some((o) => o.act === 'build' && o.id === 'garden' && o.level === 1), '村里的地图跟着变');
  Z().back(''); assert.equal(G.map, village);
});

test('船坞、出海这几件见识，故事讲到了才列出来；指路指到船坞', () => {
  const s = begin({ lv: 0 }); s.side.seen = {}; s.side.open = {}; G.Side.check(s);
  const has = () => G.Quests.errands(s).map((e) => e.def.id).filter((id) => ['dock', 'sail', 'lights', 'bottle', 'route', 'haul'].includes(id));
  s.quest.index = G.QUESTS.length;
  assert.deepEqual(has(), []);
  told(s, 'sea1', 9); s.side.seen.sea1 = stamp(9, 8); assert.deepEqual(has(), ['dock']);
  s.buildings.dock = 1; G.Map.refresh(G.map, s); G.Quests.update(s); G.Quests.claimAll(s);
  assert.deepEqual(has(), [], '还没下水，不催着出海');
  told(s, 'sea2', 9); assert.deepEqual(has(), ['sail']);
  s.quest.pin = 'sail';
  assert.equal(G.Sim.guide().obj.id, 'dock');
  told(s, 'light2', 9); assert.ok(['lights', 'bottle', 'route', 'haul'].every((id) => has().includes(id)), has().join());
});

test('家书里也提到海上那一盏，写在枫桥那七盏后头', () => {
  for (const [day, id] of [[14, 'palace'], [20, 'near']]) {
    const s = begin({ n: 6, day });
    for (const q of arc().steps) if (q.id.startsWith('light')) s.side.seen[q.id] = stamp(day, 20);
    s.tale.read = G.Story.LETTERS.findIndex((l) => l.id === id);
    s.day = 23;
    const m = G.Tale.mail(s);
    assert.equal(m.id, id);
    const at = m.lines.findIndex((t) => /站错了地方/.test(t));
    assert.ok(at > 0, m.lines.join('／'));
    if (id === 'near') assert.match(m.lines[at - 1], /没有一盏是咱家的/);
    assert.ok(m.lines.join('').length <= 240, `${id} 太长`);
  }
});

test('冯伯家里有没有人、菜烫不烫、端来的是哪道甜的，说的话都对得上', () => {
  const s = begin({ n: 4, lv: 3 }), text = (id) => G.Lore.scene(id, s).map((l) => [].concat(l.text).join('／')).join('\n');
  s.dishes = { sweet_carp: 2 };
  Z().go(s, { sweet_carp: 2 }); calm(); moor('cai'); run(0.1); G.Sim.act();
  assert.ok(G.Side.past(s, 'light5'));
  assert.match(text('light5'), new RegExp(`${G.RECIPES.sweet_carp.name}。`));
  Z().trip.hot = true; assert.match(text('light2'), /烫的呢/);
  Z().trip.hot = false; assert.match(text('light2'), /不烫了/);
  s.tale.home = 20; assert.match(text('light6'), /阿舟在添灯油/); assert.match(text('sea9'), /你数错海了/);
  s.tale.home = 0; assert.doesNotMatch(text('light6'), /添灯油/); assert.doesNotMatch(text('sea9'), /阿舟/);
  Z().back('');
  assert.doesNotMatch(text('light5'), /undefined/, '回头再看也说得出');
});
