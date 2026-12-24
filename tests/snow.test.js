'use strict';
// 云顶镇扩大以后：老地方一样没挪，雪坡、松林、冰洞、山顶一趟开一片；喂小鹿、描冰上的鱼、数到十五。
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { G, fresh, grown, record, roam } = require('./helpers');

const T = 16, O = G.Outing, D = G.Deer, F = G.Carve, SNOW = G.TOWNS.snow, AREAS = ['slope', 'pine', 'cave', 'peak'], HOUR = G.SEC_PER_HOUR;

function begin(day, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 3, storage: 3, road: 3 });
  s.day = day || 9; s.tale.from = 1; s.side.free = 1; s.coins = 5000; s.inv.berry = 9;
  G.Sim.init(s);
  s.clock = 12;
  assert.equal(G.Town.go('snow'), true);
  return s;
}
const me = (s) => s.towns.snow;
/** 每一片都开了的一局。 */
function wide(seed) { const s = begin(9, seed); for (const a of AREAS) me(s).open[a] = 8; O.relay(s); O.arrive(s); return s; }
const reach = (x, y, map = G.map) => !!G.Path.find(map, 3, 11, x, y);
const put = (x, y) => G.Actor.place(G.player, x, y);
const things = (act) => G.map.objects.filter((o) => o.act === act);
const run = (sec, dt = 1 / 30) => { for (let t = 0; t < sec - 1e-9; t += dt) G.Sim.update(dt); };
/** 跑到这件事成了为止；最多跑 sec 秒，返回跑了几秒。 */
function until(ok, sec) { let t = 0; while (!ok() && t < sec) { G.Sim.update(1 / 30); t += 1 / 30; } assert.ok(ok(), `${sec} 秒还没成`); return t; }
function press(o) { const at = G.Map.standTile(G.map, o, G.player.x, G.player.y); put(at.x, at.y); return G.Sim.act(); }
/** 坐车回去，过几天再来。 */
function again(s, days = 1) { G.Town.back(); s.day += days; s.daily.out = {}; s.clock = 12; assert.equal(G.Town.go('snow'), true); }
const heard = (s) => Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
/** 镇上的正事都办过了。 */
function settled(s) { heard(s); s.known.butter_char = 1; me(s).trade = true; for (const t of SNOW.out.talks) if (!SNOW.out.acts[t.who]) me(s).said[t.id] = 9; return s; }
function listen(s) {
  const out = [];
  for (let i = 0; i < 16; i++) { const t = SNOW.out.talks.find((q) => O.wants(s, q.who) === q); if (!t) break; out.push(t.id); O.tell(s, t); }
  return out;
}

// ---------- 地图 ----------

test('72 × 46；老地方一格没动，老玩家认得路', () => {
  begin();
  const map = G.map, at = (kind, x, y) => map.objects.some((o) => o.kind === kind && o.x === x && o.y === y);
  assert.deepEqual([map.w, map.h, map.spots.start], [72, 46, { x: 3, y: 11 }]);
  assert.equal(createHash('md5').update(SNOW.map.rows.slice(0, 21).map((r) => r.slice(0, 33)).join('\n')).digest('hex'), OLD, '左边 33 列、上头 21 行，跟从前那张地图一个字不差');
  for (const q of [['cabin', 4, 4], ['smokery', 12, 5], ['bazaar', 18, 5], ['branch', 25, 4], ['cart', 1, 12], ['iceblocks', 14, 10], ['snowman', 8, 10], ['bush', 20, 10], ['bush', 22, 10], ['bush', 23, 11], ['sled', 1, 16], ['logs', 11, 6]]) assert.ok(at(...q), q.join());
  const where = Object.fromEntries(map.objects.filter((o) => o.act === 'folk').map((o) => [o.id, [o.x, o.y]]));
  assert.deepEqual([where.shan, where.xue, where.ji, where.po, where.bei], [[16, 10], [7, 10], [21, 11], [20, 15], [3, 15]]);
});
const OLD = createHash('md5').update(`^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
^.p.......p.............p......p.
^................................
^................................
^...:::::::::::::::::::::::::....
^..::::::::::::::::::::::::::...p
...:::...........::........::....
::::::...........::........::...p
::::::...iiiiii..::........::....
...::..iiiiiiiii.::....rr..::..p.
^......iiiiiiiiii.:....rssssr....
^.....iiiwwwwwiii.....rssssssr...
^....iiiwwwwwwwii.....rssssssr..p
^....iiiwwwwwwwii.....rssssssr...
^....iiiiwwwwwiii......ssssss..p.
^.....iiiiiiiiii..p...rrrrrr.....
^......iiiiiii.......p......p....
^...p..........................p.`).digest('hex');

test('四片都锁着的时候走不进去；开了就走得到，里头的东西也才摆出来', () => {
  const s = begin(), spots = { slope: [41, 16], pine: [52, 39], cave: [5, 27], peak: [57, 11] };
  for (const k of Object.keys(spots)) assert.equal(reach(...spots[k]), false, k);
  assert.ok(reach(34, 30) && reach(60, 31), '往南的路、山脚底下一直通着');
  assert.deepEqual(['slope', 'carve', 'wild', 'stump', 'deer', 'mount', 'dig', 'scope'].map((a) => things(a).length), [0, 0, 0, 0, 0, 0, 0, 0]);
  for (const k of AREAS) me(s).open[k] = 9;
  O.relay(s); O.arrive(s);
  for (const k of Object.keys(spots)) assert.equal(reach(...spots[k]), true, k);
  assert.deepEqual(['slope', 'carve', 'wild', 'stump', 'deer', 'mount', 'dig', 'scope'].map((a) => things(a).length), [1, 1, 5, 1, 1, 1, 4, 1]);
  assert.equal(things('gate').length, 0);
});

test('开全了：样样东西走得到跟前，东西不叠着，过路人、要挖的、野生的都站得住人', () => {
  const s = wide(), map = G.map, taken = new Map();
  for (const o of map.objects) {
    if (o.act) { const at = G.Map.standTile(map, o, 56, 184); assert.ok(at && reach(at.x, at.y), `${o.act} ${o.id || ''} (${o.x},${o.y})`); }
    if (o.flat) continue;
    for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) { const k = `${x},${y}`; assert.ok(!taken.has(k), `${k} ${o.kind} 压着 ${taken.get(k)}`); taken.set(k, o.kind); assert.ok(!G.Map.isWater(map, x, y), `${o.kind} 在水里`); }
  }
  const { dig, wild, sights, mount } = SNOW.out, spots = Object.values(dig.at).concat(...wild.map((q) => Object.values(q.at))).flat();
  assert.equal(new Set(spots.map(String)).size, spots.length, '候选的地方不重样');
  for (const [x, y] of spots.concat(sights.map((q) => q.at), [mount.at], map.spots.wander.map((p) => [p.x, p.y]))) assert.ok(reach(x, y) && (map.hot[y * map.w + x] || !G.Map.isWater(map, x, y)), `(${x},${y})`);
  assert.deepEqual(map.objects.filter((o) => o.act === 'folk').map((o) => o.id).sort(), SNOW.folk.map((f) => f.id).sort());
  assert.ok(map.lights.length > 20);
  assert.equal(new Set(sights.map((q) => q.id)).size, 8);
});

test('能采的、能凿的、小鹿拿鼻子指的，都不躲在大松、冰柱或者谁的背后', () => {
  const s = wide(), { dig, wild } = SNOW.out, spots = new Set([...Object.values(dig.at), ...wild.map((q) => q.at.pine)].flat().map(String));
  for (s.day = 9; s.day < 99; s.day++) for (const q of D.left(s)) spots.add(`${q.x},${q.y}`);
  const covers = (o, x, y) => !o.flat && o.x <= x && x < o.x + o.w && o.y > y && (o.y - y) * T <= (o.kind === 'folk' ? T : o.tall + 2);
  assert.deepEqual([...spots].filter((k) => { const [x, y] = k.split(',').map(Number); return G.map.objects.some((o) => covers(o, x, y)); }), []);
});

test('站在哪一格能走的地上，都去得了每一样点得到的东西：整张地图是连着的一片', () => {
  wide();
  const map = G.map, n = map.w * map.h, seen = new Uint8Array(n), queue = [11 * map.w + 3];
  seen[queue[0]] = 1;
  for (const i of queue) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % map.w + dx, y = ((i / map.w) | 0) + dy, k = y * map.w + x; if (!seen[k] && G.Map.walkable(map, x, y)) { seen[k] = 1; queue.push(k); } }
  const lost = [];
  for (let i = 0; i < n; i++) if (!seen[i] && G.Map.walkable(map, i % map.w, (i / map.w) | 0)) lost.push(`${i % map.w},${(i / map.w) | 0}`);
  assert.deepEqual(lost, [], '没有走不出来的角落');
  for (const o of map.objects) if (o.act) assert.ok(o.stands || G.Map.standTile(map, o, 0, 0), o.kind);
});

// ---------- 一趟一片 ----------

test('五趟之内，每趟都有没见过的：雪坡、松林、冰洞、山顶和雪橇、江鳕', () => {
  const s = begin(9, 3), trips = [];
  heard(s);
  for (let i = 0; i < 5; i++) {
    const got = listen(s);
    if (i === 3) { me(s).bag.saltbag = 1; got.push(...listen(s)); }
    trips.push(got);
    again(s);
  }
  assert.deepEqual(trips.map((t) => t[0]), ['slope', 'pine', 'cave', 'peak', 'burbot']);
  assert.ok(trips[1].includes('glove') && trips[3].includes('cloud'), '小绒、岚先生一见面就有话');
  assert.deepEqual(AREAS.filter((a) => !me(s).open[a]), []);
  assert.equal(new Set(AREAS.map((a) => me(s).open[a])).size, 4, '一天只开一片');
});

test('老玩家早就问遍了口味：这一趟一下车，小雪就有话说', () => {
  const s = begin();
  heard(s); me(s).been = 12; me(s).trade = true; s.known.butter_char = 1;
  assert.equal(G.Sim.guide().label, '找滑冰的小雪');
  const log = record('out:open');
  press(things('folk').find((o) => o.id === 'xue'));
  assert.deepEqual(log.map((e) => e.p.area), ['slope']);
  assert.match(G.Sim.guide().label, /雪坡/);
});

test('那袋盐第二天才凿得到，连着没有，下回一定有；交给北叔，雪橇就归她使', () => {
  const s = begin(), loot = SNOW.out.dig.loot, has = (it) => { const q = loot.find((x) => x.it === it); return !q.when || !!q.when(s, me(s)); };
  me(s).open.cave = 9;
  assert.deepEqual(['butter', 'char', 'saltbag', 'whip', 'comb'].map(has), [true, true, false, false, false]);
  s.day = 10;
  assert.deepEqual(['saltbag', 'whip', 'comb'].map(has), [true, true, true]);
  assert.ok(loot.find((q) => q.it === 'saltbag').pity < SNOW.out.dig.n, '一天之内一定凿得到');
  for (const q of loot) assert.ok(O.name(q.it), q.it);
  me(s).bag.saltbag = 1;
  O.tell(s, O.wants(s, 'bei'));
  assert.deepEqual([me(s).bag.saltbag, !!me(s).open.peak, things('mount').length], [0, true, 1]);
});

// ---------- 雪坡 ----------

test('坡从山顶滑到平地，一路是弯；坡底走得回来；八秒上下，中间飞得起来', () => {
  wide();
  const [q] = SNOW.out.slopes, L = O.trail(q.id), tile = (p) => [Math.floor(p.x / T), Math.floor(p.y / T)];
  assert.ok(reach(...tile(L.at(0))) && reach(...tile(L.at(L.len))));
  assert.ok(L.len > 1500 && L.len < 1900, `长 ${L.len}`);
  const list = O.course(G.state, q.id), n = (kind) => list.filter((x) => x.kind === kind).length;
  assert.ok(n('gem') >= 42 && n('flag') === 3 && n('bump') === 3, `${n('gem')} 片 ${n('flag')} 门 ${n('bump')} 坎`);
  for (let i = 1; i < list.length; i++) assert.ok(list[i].s < L.len - 100);
  O.slide(q.id);
  let t = 0, top = 0;
  while (O.run) { top = Math.max(top, O.run.z); G.Sim.update(1 / 60); t += 1 / 60; }
  assert.ok(t > 6.5 && t < 11, `滑了 ${t.toFixed(1)} 秒`);
  assert.ok(top > 30, `飞起来 ${top} 高`);
});

test('数到十五：捡得稳，一个一个数到底；捡漏了，过了七就只剩「啊」；最多的记着', () => {
  const s = wide(), go = (share) => {
    const log = record('out:shout', 'out:end');
    O.slide('piste');
    const r = O.run, gems = r.items.filter((q) => q.kind === 'gem');
    while (O.run) { r.n = Math.round(gems.filter((q) => q.s < r.s).length * share); for (const q of r.items) q.off = q.kind !== 'bump'; G.Sim.update(1 / 60); }
    return { said: log.filter((e) => e.evt === 'out:shout').map((e) => e.p.text), end: log.find((e) => e.evt === 'out:end').p.say };
  };
  const bad = go(0.2);
  assert.deepEqual(bad.said, ['一', '二', '三', '四', '五', '六', '七', '啊——']);
  assert.match(bad.end, /七.*啊/);
  assert.equal(me(s).bag.count, 7);
  const good = go(1);
  assert.equal(good.said.length, 15);
  assert.equal(good.said.at(-1), '十五！');
  assert.equal(me(s).bag.count, 15);
  go(0.1);
  assert.equal(me(s).bag.count, 15, '数得少的不盖掉多的');
  assert.equal(O.wants(s, 'xue').id, 'count');
  me(s).said.slope = 8;
  assert.ok(listen(s).includes('stool'), '真数到十五，小雪送雪橇凳');
  assert.equal(s.home.own.sledstool, 1);
});

// ---------- 小鹿 ----------

/** 人站到这一格，等它自己安稳下来。 */
const deer = () => D.it, gap = () => G.dist(deer().a.x, deer().a.y, G.player.x, G.player.y);
const stump = () => things('stump')[0];
/** 放下吃的，躲到雪堆后头，等它吃完。 */
function meal(s) {
  press(stump());
  assert.ok(deer().bait);
  put(48, 38);
  until(() => !deer().bait, 40);
}

test('头一回见：人一走近它就跑；追着跑，追不上', () => {
  wide();
  put(46, 37); run(4);
  const a = deer().a;
  put(Math.floor(a.x / T) - 3, 38);
  const log = record('deer:start');
  run(3);
  assert.ok(log.length >= 1, '竖起耳朵');
  assert.ok(gap() > 90, `离着 ${gap().toFixed(0)}`);
  for (let i = 0; i < 20; i++) { G.Sim.steer(Math.sign(a.x - G.player.x), Math.sign(a.y - G.player.y)); run(0.3); }
  G.Sim.steer(0, 0);
  assert.ok(gap() > 20, `追了六秒，离着 ${gap().toFixed(0)}`);
});

test('放下吃的不走开，它不出来；躲到雪堆后头，它出来吃；一天一回，吃的只少一份', () => {
  const s = wide(), have = () => G.Town.have(s, 'berry'), was = have(), log = record('deer:lay', 'deer:ate');
  put(51, 38); run(3);
  assert.equal(G.Sim.near().label, '放吃的');
  G.Sim.act();
  assert.deepEqual([have(), D.fed(s), O.did(s, 'deer', 0)], [was - 1, 1, true]);
  run(12);
  assert.ok(deer().bait, '人在跟前，它不出来');
  put(48, 38);
  assert.deepEqual(D.eye(), { x: 40, y: 0 }, '眼睛往树桩那边偏');
  const t = until(() => !deer().bait, 30);
  assert.ok(t < 14, `等了 ${t.toFixed(0)} 秒`);
  assert.deepEqual(log.map((e) => e.evt), ['deer:lay', 'deer:ate']);
  put(51, 38);
  assert.equal(G.Sim.near().label, '看看', '今天喂过了');
  G.Sim.act();
  assert.equal(have(), was - 1);
});

test('放下就走也行：走远了它自己出来吃；当天就回村，也算喂过了', () => {
  const s = wide();
  press(stump());
  put(34, 30);
  until(() => !deer().bait, 40);
  again(s);
  assert.equal(D.fed(s), 1);
  press(stump());
  again(s);
  assert.equal(D.fed(s), 2);
});

/** 一天喂一回，喂到第 n 回。 */
function feed(s, n) { for (let i = 0; i < n; i++) { meal(s); again(s); } }

test('喂过几回，人就能走得更近一点；第五回从手心里吃，手一动它就站住；吃完了起个名字，从此跟着走', () => {
  const s = wide(4);
  feed(s, 4);
  assert.deepEqual([D.fed(s), D.tame(s)], [4, false]);
  put(51, 38); run(2);
  assert.equal(G.Sim.near().label, '伸手');
  const was = G.Town.have(s, 'berry'), log = record('deer:ate');
  G.Sim.act();
  assert.equal(G.Town.have(s, 'berry'), was, '还没吃到嘴，不算');
  run(1.5);
  G.Sim.steer(0.2, 0); run(0.2);
  assert.equal(deer().pose, 'alert');
  G.Sim.steer(0, 0);
  until(() => log.length, 40);
  assert.deepEqual([D.fed(s), D.tame(s), G.Town.have(s, 'berry')], [5, true, was - 1]);
  assert.match(D.name(s), /松果|麻团/);
  me(s).said.name = 1;
  assert.equal(D.name(s), '麻团');
});

/** 站到这一处近旁，隔着三四步。 */
function near(q) { for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [0, -3], [-3, 1], [3, 1], [-2, 2], [2, 2]]) if (reach(q.x + dx, q.y + dy)) return put(q.x + dx, q.y + dy); assert.fail('近旁站不住人'); }
/** 跟熟了的一局。 */
function friend(seed) { const s = settled(wide(seed)); me(s).bag.fed = 5; me(s).said.deer = 8; me(s).said.antler = 8; D.it = null; again(s, 0); return s; }

test('跟熟了：在车站等着，踩着她的脚印走；她坐雪橇、滑坡，它都跟得回来', () => {
  friend();
  run(0.5);
  assert.ok(gap() < 50, '在车站边上等她');
  put(4, 11);
  G.Sim.walk(34 * T + 8, 28 * T + 8);
  until(() => !G.player.moving && G.player.y > 27 * T, 40);
  run(1);
  assert.ok(gap() < 60, `跟着，离着 ${gap().toFixed(0)}`);
  put(41, 16);
  O.slide('piste');
  until(() => !O.run, 14);
  until(() => gap() < 60 || deer().mode === 'point', 12);
});

test('走近藏着松茸的树，它跑过去低头指着；摘了它又跟上；一天三处，指过的今天不再指', () => {
  const s = friend(7), log = record('deer:point', 'deer:glad', 'out:pick');
  assert.equal(D.left(s).length, 3);
  assert.equal(things('wild').filter((o) => /^nose/.test(o.i)).length, 0, '它没指，人看不见');
  for (let i = 0; i < 3; i++) {
    near(D.left(s)[0]);
    deer().prints = [];
    until(() => deer().mode === 'point', 20);
    const cap = things('wild').find((o) => /^nose/.test(o.i));
    assert.ok(cap, '地上冒出来一朵');
    assert.equal(deer().pose, 'nose');
    assert.ok(G.dist(deer().a.x, deer().a.y, cap.x * T + 8, cap.y * T + 8) < 26, '鼻子就在跟前');
    assert.equal(G.Sim.guide().label, '摘松茸');
    put(cap.x, cap.y); run(0.2);
    until(() => deer().mode !== 'point', 5);
  }
  assert.equal(D.left(s).length, 0);
  assert.deepEqual([log.filter((e) => e.evt === 'deer:point').length, log.filter((e) => e.evt === 'deer:glad').length], [3, 3]);
  assert.ok(G.Town.pack.matsutake >= 3);
  O.relay(s);
  assert.equal(things('wild').filter((o) => /^nose/.test(o.i)).length, 0);
});

test('它指着，人不去摘走开了，它跟回来，那一朵还在；大按钮领着去找', () => {
  const s = friend(7), q = D.left(s)[0];
  O.use(things('mount')[0]);
  assert.match(G.Sim.guide().label, /跟松果找松茸 0\/3/);
  O.near().mod.act();
  near(q);
  until(() => deer().mode === 'point', 20);
  put(34, 12);
  until(() => gap() < 60, 25);
  O.relay(s);
  assert.equal(things('wild').filter((o) => /^nose/.test(o.i)).length, 1);
});

test('摸摸它：一天头一回掉一颗松子；过两天叼来一只角', () => {
  const s = friend();
  delete me(s).said.antler; me(s).said.deer = s.day; me(s).bag.fed = 5;
  put(5, 12); run(1);
  const was = G.Town.have(s, 'pinenut');
  O.use(things('deer')[0]); O.use(things('deer')[0]);
  assert.equal(G.Town.have(s, 'pinenut'), was + 1);
  again(s, 2);
  assert.match(G.Sim.guide().label, /叼着什么/);
  O.use(things('deer')[0]);
  assert.equal(s.home.own.antlers, 1);
  assert.doesNotMatch(G.Sim.guide().label, /叼着什么/);
});

test('手边没有它爱吃的，大按钮先领去捡松子；喂它的先拿沙棘，再拿蔬菜、松子', () => {
  const s = settled(wide());
  s.inv.berry = s.inv.veg = 0; G.Town.pack = {};
  assert.equal(D.food(s), '');
  put(50, 38);
  assert.match(G.Sim.guide().label, /捡松子/);
  assert.equal(G.Sim.guide().obj.item, 'pinenut');
  G.addItem(s, 'pinenut', 2);
  assert.equal(D.food(s), 'pinenut');
  assert.match(G.Sim.guide().label, /喂小鹿 0\/5/);
  G.addItem(s, 'veg', 1); G.addItem(s, 'berry', 1);
  assert.equal(D.food(s), 'berry');
});

// ---------- 冰上那条鱼 ----------

test('一天描一笔；描齐了松伯来讲一段，教一道菜，给一盏灯；只讲一回', () => {
  const s = wide(), n = F.STROKES.length;
  for (const q of F.STROKES) for (const [x, y] of q.at) assert.ok(x > 8 && x < F.W - 8 && y > 3 && y < F.H - 8);
  for (let i = 0; i < n; i++) {
    assert.equal(F.trace(s), true);
    assert.equal(F.trace(s), false, '今天描过了');
    assert.equal(F.finish(s), i === n - 1);
    again(s);
  }
  assert.deepEqual([F.done(s), F.whole(s), F.trace(s), F.finish(s)], [n, true, false, false]);
  assert.deepEqual([s.known.pinenut_fish, s.home.own.fishlamp], [1, 1]);
});

test('描齐那天松伯站到冰墙跟前，说完了还在那儿看；点他一下有回应；她走远了他才回去', () => {
  const s = wide(), here = () => things('elder')[0], log = record('town:hello');
  me(s).bag.carve = F.STROKES.length;
  put(5, 27);
  assert.equal(here(), undefined);
  assert.equal(F.finish(s), true);
  assert.deepEqual([here().kind, here().id, here().dir], ['folk', 'song', 'up']);
  assert.ok(G.Map.walkable(G.map, here().x, here().y) && G.dist(here().x, here().y, 5, 27) < 4);
  run(20);
  O.relay(s);
  assert.ok(here(), '还在那儿看着');
  O.use(here());
  assert.ok(log.length && log[0].p.text, '点他一下有回应');
  assert.doesNotMatch(G.Sim.guide().label, /松伯/, '不用再叫人去找他');
  put(33, 34); run(0.5);
  assert.equal(here(), undefined);
  O.relay(s);
  assert.equal(here(), undefined, '回去了就是回去了');
});

test('冰凿完了，大按钮才领去描鱼；描过了今天就不再提', () => {
  const s = settled(wide());
  s.daily.out['snow:slope:piste'] = 0; s.daily.out['snow:deer:0'] = 1;
  put(20, 30);
  assert.match(G.Sim.guide().label, /凿冰/);
  G.map.objects = G.map.objects.filter((o) => o.act !== 'dig');
  assert.match(G.Sim.guide().label, /描冰上的鱼 0\/6/);
  const log = record('ui:open');
  press(things('carve')[0]);
  assert.equal(log[0].p.panel, 'carve');
  F.trace(s);
  assert.doesNotMatch(G.Sim.guide().label, /描/);
});

// ---------- 吃的、话 ----------

test('白天湖里只有雪鳟；天黑以后江鳕才出来，只在深的地方；大按钮要的还是雪鳟', () => {
  const s = begin();
  assert.deepEqual([...new Set(G.fish.map((f) => f.sp))], ['char']);
  G.Town.back(); s.clock = 19;
  G.Town.go('snow');
  run(HOUR * 0.4, 1 / 15);
  assert.deepEqual([...new Set(G.fish.map((f) => f.sp))].sort(), ['burbot', 'char']);
  const zone = (f) => G.ZONE_NAMES[G.map.zone[Math.floor(f.y / T) * G.map.w + Math.floor(f.x / T)]];
  assert.ok(G.fish.filter((f) => f.sp === 'burbot').every((f) => zone(f) === 'pool_deep'));
});

test('三道菜：料弄得到，镇上人当自家菜，都是人教的；香菇就是家里那一样，市集常年有', () => {
  const daily = ['rice', 'veg'], taught = SNOW.out.talks.flatMap((t) => Object.keys(t.give || {}));
  for (const id of ['matsutake_rice', 'pinenut_fish', 'burbot_pot']) {
    const r = G.RECIPES[id];
    assert.ok(r.town === 'snow' && G.RECIPE_ORDER.includes(id) && taught.includes(id), id);
    for (const it of Object.keys(r.needs)) assert.ok(SNOW.goods[it] || daily.includes(it) || G.FISH[it] || SNOW.out.wild.some((q) => q.item === it), `${id} 的 ${it}`);
    assert.ok(G.sum(Object.values(G.Flavor.base(id))) >= 3, id);
    assert.equal(G.Flavor.stars(fresh(), 'snow', id), 3);
  }
  assert.deepEqual(['matsutake', 'pinenut'].map((it) => [G.ITEMS[it].kind, G.worth(it) > 0]), [['side', true], ['side', true]]);
  assert.deepEqual([SNOW.goods.mushroom, Object.keys(G.ITEMS).filter((it) => /香菇/.test(G.ITEMS[it].name))], [6, ['mushroom']], '背包里不许有两样香菇');
  assert.deepEqual(G.Flavor.base('burbot_pot'), { salt: 1, sweet: 1, sour: 0, hot: 0, aroma: 1 }, '香菇的香写在菜里');
});

test('话都短：一句不超过两行，谁说的都有脸；选的那几句不跟哪段话同名', () => {
  const names = new Set(SNOW.folk.concat(SNOW.master).map((f) => f.name).concat('', G.Story.HER));
  const ids = new Set(SNOW.out.talks.map((t) => t.id)), asks = [];
  const flat = (s, lines) => [].concat(lines).length && (typeof lines === 'function' ? flat(s, lines(s)) : typeof lines[0] === 'string' ? [lines] : lines.flatMap((l) => (typeof l === 'function' ? flat(s, l(s)) : l.ask ? (asks.push(l.ask), l.opts.map((q) => [G.Story.HER, q])) : l.lines ? flat(s, l.lines) : [l])));
  for (const jar of [0, 1]) for (const n of [5, 7, 11, 15]) {
    const s = begin();
    me(s).bag.count = n;
    if (jar) s.side.seen.jar3 = 1;
    for (const { lines } of SNOW.out.talks) {
      const all = flat(s, lines);
      assert.ok(all.length <= 18, `${all.length} 句：${all[0][1]}`);
      for (const [who, text] of all) { assert.ok(names.has(who), `${who} 没有脸`); assert.ok(text.length <= 30, text); }
    }
  }
  for (const k of new Set(asks)) assert.ok(!ids.has(k), `${k} 既是一段话，又是一句选的`);
  assert.ok(new Set(asks).size >= 6, '要她选一句的地方');
  for (const q of SNOW.out.sights) assert.ok(q.say.length <= 16 && q.name.length <= 8, q.name);
  for (const o of SNOW.map.things) if (o.act === 'gate') assert.ok(o.say && o.say.length <= 14, o.say);
  for (const f of SNOW.folk) assert.ok(f.more.length >= 3 && f.more.every((q) => q.length <= 24), f.name);
});

// ---------- 走走停停 ----------

test('大按钮在每一片都说得出话；山顶上眼睛往天上抬', () => {
  const s = settled(wide());
  for (const [x, y] of [[34, 30], [41, 17], [57, 12], [60, 32], [52, 40], [14, 30], [20, 8]]) {
    put(x, y); run(0.1);
    const to = G.Sim.guide();
    assert.ok(to && to.label && Number.isFinite(to.x), `(${x},${y})`);
  }
  put(57, 11);
  assert.ok(O.eye().y < -40);
  assert.equal(G.Sim.near().label, '望一望');
  put(20, 8);
  assert.equal(O.eye(), null);
});

test('八处景：白天夜里各一处在山顶；看全了送雪球', () => {
  const s = friend(), log = record('out:sight', 'out:full');
  me(s).bag.carve = 6;
  for (const h of [13, 20]) { s.clock = h; for (const q of SNOW.out.sights) { put(...q.at); run(0.1); } }
  assert.equal(log.filter((e) => e.evt === 'out:sight').length, 8);
  assert.equal(log.at(-1).evt, 'out:full');
  assert.equal(s.home.own.snowglobe, 1);
});

test('老存档读进来不缺东西；喂到一半、指到一半回了村，存了再读，手上的一样不少', () => {
  const s = friend(7);
  const old = JSON.parse(G.serialize(s));
  old.towns.snow = { been: 3, trade: true, heard: { salt: 1 } };
  delete old.daily.out;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual([back.towns.snow.been, back.towns.snow.open, back.towns.snow.bag], [3, {}, {}]);
  near(D.left(s)[0]);
  until(() => deer().mode === 'point', 20);
  G.addItem(s, 'matsutake', 2);
  const saved = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.equal(saved.inv.matsutake, 2, '背着的也存下来');
  assert.equal(D.fed(saved), 5);
  G.Town.back('night');
  assert.deepEqual([s.inv.matsutake, G.Town.at, O.eye()], [2, '', null]);
  run(1);
  s.clock = 12;
  G.Town.go('snow');
  assert.equal(things('wild').filter((o) => /^nose/.test(o.i)).length, 1, '今天指过、没摘的还在');
});

test('大按钮叫去哪儿就去哪儿，十三趟走到头：四片都开了，小鹿喂熟了，鱼描齐了，话说完了，景看全了', () => {
  const s = grown(9, 3), m = s.towns.snow, panels = { carve: (q) => { if (F.trace(q)) F.finish(q); }, scope: () => {} };
  const go = (days) => { const { trips, stuck } = roam('snow', s, days, panels); assert.equal(stuck, '', JSON.stringify(trips.at(-1))); return trips; };
  const trips = go(11);
  assert.ok(D.tame(s) && F.whole(s) && G.Cooking.learnt(s, SNOW.dish));
  for (const list of trips) assert.ok(list.length <= 30, `一趟按了 ${list.length} 下：${list.join('、')}`);
  m.bag.count = 15; G.addItem(s, 'burbot', 2);      // 机器人白天才来，叉不到江鳕；也不会自己往亮片上拐
  go(2);
  assert.deepEqual([SNOW.out.talks.filter((q) => !m.said[q.id]).map((q) => q.id), AREAS.filter((a) => !m.open[a]), SNOW.out.sights.filter((q) => !m.seen[q.id]).map((q) => q.id)], [[], [], []]);
});
