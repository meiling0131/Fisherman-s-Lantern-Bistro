'use strict';
// 竹溪：竹海和茶山。跟人抢笋的熊猫、自己炒茶、蜂散了才割得了的蜜、放竹筏，还有「还礼」四段。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, grown, record, roam } = require('./helpers');

const T = 16, O = G.Outing, GROVE = G.TOWNS.grove, OUT = GROVE.out, AREAS = ['hill', 'wood', 'creek', 'bees'];
const me = (s) => s.towns.grove;
/** 样样升满的一局，第几天就是第几天的天气。 */
function on(day, seed) { const s = grown(day || 9, seed); s.daily = G.newDaily(s.day); G.Year.clear(s); return s; }
/** 故事讲到了，坐车去竹溪。 */
function begin(day, seed) {
  const s = on(day, seed);
  s.side.seen.grove1 = 25;
  assert.equal(G.Town.go('grove'), true, G.Town.why(s, 'grove'));
  return s;
}
/** 每一片都开了、话都说过了的一局。 */
function wide(day, seed) {
  const s = on(day, seed);
  for (const id of ['grove1', 'grove2', 'grove3']) s.side.seen[id] = 25;
  for (const a of AREAS) me(s).open[a] = 2;
  for (const t of OUT.talks) if (!OUT.acts[t.who]) me(s).said[t.id] = 2;
  Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
  me(s).trade = true; s.known[GROVE.dish] = 1;
  assert.equal(G.Town.go('grove'), true, G.Town.why(s, 'grove'));
  return s;
}
const reach = (x, y, map = G.map) => !!G.Path.find(map, map.spots.start.x, map.spots.start.y, x, y);
const put = (x, y) => G.Actor.place(G.player, x, y);
const things = (act) => G.map.objects.filter((o) => o.act === act);
const run = (sec, dt = 1 / 30) => { for (let t = 0; t < sec - 1e-9; t += dt) G.Sim.update(dt); };
/** 跑到这件事成了为止；最多跑 sec 秒，返回跑了几秒。 */
function until(ok, sec) { let t = 0; while (!ok() && t < sec) { G.Sim.update(1 / 30); t += 1 / 30; } assert.ok(ok(), `${sec} 秒还没成`); return t; }
/** 走到跟前，用它。 */
function use(o) { const at = G.Map.standTile(G.map, o, G.player.x, G.player.y); put(at.x, at.y); G.Town.use(o); }
/** 坐车回去，过几天再来。 */
function again(s, days = 1) { G.Town.back(); s.day += days; s.daily = G.newDaily(s.day); G.Year.clear(s); s.clock = 12; assert.equal(G.Town.go('grove'), true); }

// ---------- 炒茶 ----------

const F = G.TeaFry;
require('../js/ui/grovehand.js');      // 手感那一份跟着画晚到，也不碰浏览器
/** 照这样的快慢划 sec 秒：v 是一秒划过几个像素。 */
const rub = (r, v, sec, dt = 1 / 60) => { for (let t = 0; t < sec && !r.done; t += dt) F.rub(r, v * dt, dt); return r; };

test('炒茶：旺火要抖得快，水汽抖掉了才撤柴；小火要压得慢，压成形才起锅', () => {
  const r = F.start();
  assert.deepEqual([r.stage, r.wet, r.shape, r.burn], [0, 1, 0, 0]);
  rub(r, 260, 2);
  assert.ok(r.stage === 0 && r.wet < 0.85 && r.burn === 0, `抖着：${r.wet}`);
  let t = 2;
  while (!r.stage && t < 20) { rub(r, 260, 0.2); t += 0.2; }
  assert.ok(t > 4 && t < 9, `旺火这一段 ${t.toFixed(1)} 秒`);
  const wet = r.wet;
  t = 0;
  while (!r.done && t < 20) { rub(r, 60, 0.2); t += 0.2; }
  assert.ok(t > 4 && t < 10, `小火这一段 ${t.toFixed(1)} 秒`);
  assert.ok(r.wet <= wet && r.shape >= 1);
  assert.equal(F.how(r.burn), 'fine');
});

test('炒茶：趴着不动要粘锅，小火上抖得急要碎；手一停就什么都不变，不赶人', () => {
  const lazy = rub(F.start(), 20, 3), hasty = F.start();
  assert.ok(lazy.burn > 0.2 && lazy.wet > 0.9, '旺火上慢吞吞的，糊了，汽也没出来');
  while (!hasty.stage) rub(hasty, 260, 0.2);
  rub(hasty, 320, 1.2);
  assert.equal(hasty.burn, 0, '刚撤了柴，手还没慢下来，不算');
  rub(hasty, 320, 3);
  assert.ok(hasty.burn > 0.2 && hasty.shape < 0.1);
  const was = JSON.stringify([hasty.stage, hasty.wet, hasty.shape, hasty.burn]);
  for (let i = 0; i < 6000; i++) F.rest(hasty, 1 / 60);
  assert.equal(JSON.stringify([hasty.stage, hasty.wet, hasty.shape, hasty.burn]), was, '歇一百秒，叶子还是那样');
});

test('炒茶：炒得好多得一罐，一般的两罐，糊了的也得一罐，另有人掏钱喝那股锅巴香；都只用掉一锅的鲜叶', () => {
  const s = wide(), have = () => G.Town.have(s, 'grovetea');
  for (const [burn, how, tins] of [[0, 'fine', 3], [0.3, 'ok', 2], [0.9, 'burnt', 1]]) {
    me(s).bag.grovebud = F.NEED + 1;
    const was = have(), { coins } = s, got = F.finish(s, burn);
    assert.deepEqual([got.how, have() - was, me(s).bag.grovebud], [how, tins, 1]);
    assert.equal(s.coins > coins, how === 'burnt');
  }
  assert.deepEqual([me(s).bag.fry, me(s).bag.fine], [3, 1]);
  assert.equal(F.finish(s, 0), null, '叶子不够一锅，炒不了');
  assert.equal(have(), 6);
});

test('炒茶：不想动手就「慢慢炒」，青姑替着看火，得两罐，不会糊', () => {
  const r = F.start();
  r.auto = true;
  let t = 0;
  while (!r.done && t < 30) { F.drift(r, 1 / 60); t += 1 / 60; }
  assert.ok(r.done && t < 9, `${t.toFixed(1)} 秒`);
  assert.equal(F.how(r.burn), 'ok');
});

// ---------- 蜂场 ----------

const B = G.Bees, hive = () => things('hive')[0];
/** 从离蜂箱 far 格的地方，用这么大劲推摇杆走过去；返回最惊的时候有多惊。 */
function approach(push, far = 7) {
  const at = G.Map.standTile(G.map, hive(), 0, 0);
  put(at.x, at.y + 3 > 43 ? 43 : at.y + 3); put(at.x - far, 42); B.stir = 0;
  let top = 0;
  for (let t = 0; t < 30 && G.dist(G.player.x, G.player.y, at.x * T + 8, at.y * T + 8) > 14; t += 1 / 30) {
    const dx = at.x * T + 8 - G.player.x, dy = at.y * T + 8 - G.player.y, d = Math.hypot(dx, dy);
    G.Sim.steer(dx / d * push, dy / d * push); G.Sim.update(1 / 30); top = Math.max(top, B.stir);
  }
  G.Sim.steer(0, 0);
  return top;
}

test('割蜜：慢慢走过去，蜂不惊；跑过去的，站着别动，一会儿就散了，箱子自己开', () => {
  wide();
  assert.ok(approach(0.4) < 0.3, '轻轻推着走');
  assert.ok(B.calm());
  assert.ok(approach(1) > 0.8, '大步走过去，嗡的一下');
  const log = record('ui:open', 'town:hello');
  use(hive());
  assert.deepEqual(log.map((e) => e.evt), ['town:hello'], '蜂没散，先等着');
  const t = until(() => log.some((e) => e.p.panel === 'grovehive'), 6);
  assert.ok(t > 0.6 && t < 4, `等了 ${t.toFixed(1)} 秒`);
});

test('割蜜：封了盖的才割，没封的还稀，他摆摆手的那一格不许动；割够三格就盖上，剩下的留给蜂', () => {
  const s = wide(), have = () => G.Town.have(s, 'grovehoney'), frame = B.frame(s), was = have();
  assert.equal(frame.length, B.CELLS.length);
  assert.equal(frame.filter((c) => c.keep).length, 1);
  assert.ok(frame.filter((c) => c.cap && !c.keep).length > B.MOST, '一回割不完');
  assert.ok(frame.some((c) => !c.cap));
  assert.equal(B.cut(s, frame.findIndex((c) => !c.cap)), 'thin');
  assert.equal(B.cut(s, frame.findIndex((c) => c.keep)), 'keep');
  assert.equal(have(), was);
  const good = frame.map((c, i) => (c.cap && !c.keep ? i : -1)).filter((i) => i >= 0);
  assert.equal(B.cut(s, good[0]), 'honey');
  assert.equal(B.cut(s, good[0]), 'gone', '割过的那格是空的');
  assert.ok(B.frame(s)[good[0]].cut);
  B.cut(s, good[1]); B.cut(s, good[2]);
  assert.equal(B.cut(s, good[3]), 'enough');
  assert.deepEqual([have() - was, B.left(s), me(s).bag.honey], [3, 0, 3]);
  use(hive());
  assert.equal(G.Sim.near() && G.Sim.near().label !== '开箱', true, '今天割够了，不再叫人开箱');
  again(s);
  assert.equal(B.left(s), B.MOST, '隔天又有');
});

test('蜂替他说话：明天下不下雨说得准，还没采完的那一片说得对；下雨、夜里、冬天蜂不出门', () => {
  const s = wide(9), says = () => { G.state = s; return GROVE.folk.find((f) => f.id === 'yangfeng').more.join('|'); };
  assert.equal(B.out(s), true);
  assert.equal(B.rain(s), G.Year.next(s).sky === '小雨');
  assert.match(says(), B.rain(s) ? /明天有雨/ : /明天是晴天/);
  assert.match(says(), /茶山/, '茶山上还有鲜叶');
  G.map.objects = G.map.objects.filter((o) => o.item !== 'grovebud');
  assert.match(says(), /竹林/);
  s.daily.weather = '小雨';
  assert.deepEqual([B.out(s), /箱/.test(says())], [false, true]);
  s.daily.weather = '晴天'; s.clock = 20;
  assert.equal(B.out(s), false);
  s.clock = 12; s.day = 5; s.daily.weather = '晴天';
  assert.deepEqual([B.out(s), B.most(s)], [false, 1], '冬天只许割一格');
});

// ---------- 熊猫 ----------

const D0 = G.Panda, bear = () => D0.it, bait = () => things('shoot')[0], shoots = (s) => G.Town.have(s, 'groveshoot');
/** 挖一处笋，挖完为止。 */
function dig(s, near = [8, 33]) {
  const o = things('dig').sort((a, b) => Math.hypot(a.x - near[0], a.y - near[1]) - Math.hypot(b.x - near[0], b.y - near[1]))[0], n = things('dig').length;
  use(o);
  until(() => things('dig').length < n, 4);
  G.Sim.update(1 / 30);
  return o;
}
/** 它过来抓住了那一头。 */
const held = (s) => until(() => bear().mode === 'hold', 30);

test('熊猫：竹林没开的时候没有它；开了就在空地上坐着、挠肚子、打滚、趴着，几个样子换着来', () => {
  const s = begin(9);
  assert.equal(things('panda').length, 0);
  O.open(s, 'wood');
  G.Sim.update(1 / 30);
  assert.equal(things('panda').length, 1);
  put(14, 33);
  const seen = new Set();
  s.clock = 9;
  for (let t = 0; t < 90; t += 1 / 30) { G.Sim.update(1 / 30); seen.add(bear().pose); s.clock = 9; }
  for (const k of ['sit', 'look', 'scratch', 'roll', 'lounge', 'walk']) assert.ok(seen.has(k), `${k}：看见过 ${[...seen]}`);
});

test('熊猫：挖出笋来，它慢吞吞地过来，坐下，抓住一头；头一根她拔赢，它往后滚一圈，第二根它往上头一躺，归它', () => {
  const s = wide(9, 4), log = record('panda:pull', 'panda:tumble', 'panda:flop', 'panda:ate');
  s.clock = 9;
  dig(s);
  const o = bait(), was = shoots(s);
  assert.ok(o && was > 0, '挖出来的先归她，另有一根搁在脚边');
  assert.match(G.Sim.guide().label, /等/);
  const t = held(s);
  assert.ok(t > 1.5, `不是一下就到的：${t.toFixed(1)} 秒`);
  assert.equal(bear().pose, 'hold');
  use(o);
  assert.ok(bear().pull > 0);
  let n = 1;
  while (bear().mode === 'hold' && n < 30) { use(o); run(0.2); n++; }
  assert.ok(n >= 5 && n <= 12, `拽了 ${n} 下`);
  assert.equal(bear().mode, 'tumble');
  assert.ok(shoots(s) > was, '她赢了');
  assert.equal(things('shoot').length, 0);
  run(6);
  dig(s);
  held(s);
  const have = shoots(s), fed = D0.fed(s);
  for (let k = 0; k < 30 && bear().mode === 'hold'; k++) { use(bait()); run(0.2); }
  assert.equal(bear().mode, 'flop');
  until(() => log.some((e) => e.evt === 'panda:ate'), 20);
  assert.deepEqual([shoots(s), D0.fed(s)], [have, fed + 1], '它赢了，坐着啃完');
  run(5);
  dig(s);
  run(2);
  assert.equal(things('shoot').length, 0, '一天就抢两根');
});

test('熊猫：它坐到她对面去，不跟她挤一格；笋都长在看得见的空地上，头顶上没有竹梢', () => {
  const s = wide(9, 4), roof = G.map.objects.filter((o) => o.kind === 'crown' || o.kind === 'canopy');
  s.clock = 9; run(0.1);
  for (const side of [-1, 1]) {
    const o = things('dig')[0];
    put(o.x + side, o.y); G.Actor.place(bear().a, o.x + side, o.y + 1); G.Town.use(o); held(s);
    assert.equal(Math.sign(bear().a.x - (o.x + 0.5) * T), -side);
    assert.ok(bait().stands.some((q) => q.x === o.x + side && q.y === o.y), '她站的这一头，正好拽得着');
    use(bait()); run(30);
  }
  for (const [x, y] of OUT.dig.at.wood) for (const at of [x - 1, x, x + 1]) {
    assert.ok(G.Map.walkable(G.map, at, y), `${at},${y}`);
    assert.ok(!roof.some((o) => at >= o.x && at < o.x + o.w && y <= o.y + 1 && y >= o.y - 2), `${at},${y} 在竹梢底下`);
  }
});

test('熊猫：不跟它抢，它就当是送的；没等它到就捡起来，它坐在那儿看你；手里有笋也能直接给，一天算一回', () => {
  const s = wide(9, 6);
  s.clock = 9;
  dig(s); held(s);
  until(() => bear().mode === 'eat', 12);
  until(() => D0.fed(s) === 1, 20);
  G.addItem(s, 'groveshoot', 5);
  assert.equal(D0.acts.panda.handy(s, things('panda')[0]).label !== '给一根', true, '今天给过了');
  run(6);
  dig(s);
  const have = shoots(s);
  use(bait());
  assert.equal(shoots(s), have + 1);
  assert.equal(bear().pose, 'stare');
  again(s);
  s.clock = 9;
  G.addItem(s, 'groveshoot', 1);
  run(1);
  const n = shoots(s);
  assert.equal(D0.acts.panda.handy(s, things('panda')[0]).label, '给一根');
  use(things('panda')[0]);
  assert.equal(shoots(s), n - 1);
  until(() => D0.fed(s) === 2, 20);
});

test('熊猫：送过四回，给它起个名字；从第二天起，它天天从竹子后头推一根大的出来，慢吞吞地坐到边上', () => {
  const s = wide(9, 7);
  me(s).bag.fed = D0.NEED; s.clock = 9;
  G.Sim.update(1 / 30);
  const t = O.wants(s, 'panda');
  assert.equal(t.id, 'name');
  use(things('panda')[0]);
  assert.ok(me(s).said.name && D0.NAMES.includes(D0.name(s)));
  again(s);
  s.clock = 9; put(12, 34);
  until(() => things('bigshoot').length === 1, 30);
  const was = shoots(s);
  use(things('bigshoot')[0]);
  assert.ok(shoots(s) >= was + 3);
  assert.equal(things('bigshoot').length, 0);
  run(8);
  assert.equal(things('bigshoot').length, 0, '一天一根');
});

test('熊猫：中午、天黑了它睡觉；白天闻见笋就醒，夜里挖笋不吵它', () => {
  const s = wide(9, 8);
  s.clock = 13.5; put(12, 34);
  until(() => bear().pose === 'sleep', 30);
  assert.equal(D0.asleep(), true);
  dig(s); held(s);
  const q = wide(9, 9);
  q.clock = 20;
  until(() => bear().pose === 'sleep', 30);
  dig(q);
  run(3);
  assert.deepEqual([things('shoot').length, bear().pose], [0, 'sleep']);
});

// ---------- 地图、天气 ----------

test('一片一片打开：没开的走不进去，开了连成一片；筏子一路撑到底，走得回码头', () => {
  const s = begin(9), IN = { hill: [48, 11], wood: [8, 33], bees: [46, 40] };
  for (const a of ['hill', 'wood', 'bees']) assert.ok(!reach(...IN[a]), a);
  O.open(s, 'hill'); assert.ok(reach(...IN.hill) && !reach(...IN.wood));
  O.open(s, 'wood'); assert.ok(reach(...IN.wood) && !reach(...IN.bees));
  O.open(s, 'creek'); O.open(s, 'bees'); assert.ok(reach(...IN.bees));
  assert.ok(reach(27, 42), '筏子靠岸的地方');
});

test('看天：下过雨的第二天鲜叶多、竹荪多，清早最多；下着雨笋冒得多；天晴也不是一处没有', () => {
  const n = (day, clock, kind) => { const s = wide(day, 3); s.clock = clock; O.relay(s); const l = things(kind === 'dig' ? 'dig' : 'wild').filter((o) => kind === 'dig' || o.item === kind); G.Town.back(); return l.length; };
  const days = [...Array(24).keys()].map((i) => i + 9), W = G.GroveSky, at = (d) => on(d);
  const after = days.find((d) => W.after(at(d))), rain = days.find((d) => W.raining(at(d)) && !W.rained(at(d))), dry = days.find((d) => !W.raining(at(d)) && !W.rained(at(d)));
  assert.ok(after && rain, `${after} ${rain} ${dry}`);
  assert.ok(n(after, 7, 'grovebud') > n(rain, 7, 'grovebud'));
  assert.ok(n(after, 7, 'grovenet') > n(after, 13, 'grovenet') && n(after, 13, 'grovenet') > n(rain, 13, 'grovenet'));
  assert.ok(n(rain, 9, 'dig') > n(after, 9, 'dig'));
  for (const k of ['grovebud', 'grovenet', 'dig']) assert.ok(n(rain, 12, k) >= 2 && n(after, 12, k) >= 2, k);
});

test('能采能挖的，不躲在竹子、棚子后头：上头五格以内没有高东西压着它', () => {
  const s = wide(9), tall = G.map.objects.filter((o) => o.tall > 20 && !o.flat);
  const spots = [OUT.dig, ...OUT.wild].flatMap((q) => Object.values(q.at).flat());
  for (const [x, y] of spots) for (const o of tall) {
    const top = o.y + (o.h || 1) - 1 - Math.ceil(o.tall / T);
    assert.ok(!(x >= o.x && x < o.x + (o.w || 1) && y < o.y && y > top), `(${x},${y}) 在 ${o.kind}(${o.x},${o.y}) 后头`);
  }
  assert.ok(s);
});

test('冬天竹子压着雪，人从边上走过去，一根弹起来一回；别的季节不弹', () => {
  const s = wide(5, 3), log = record('grove:shrug'), o = G.map.objects.find((q) => q.kind === 'culm' && q.x === 13 && q.y === 29);
  assert.equal(G.Year.look(s), 'snow');
  const pass = () => { put(14, 27); G.Actor.goTo(G.player, G.map, 14, 32); run(3); };
  pass();
  assert.ok(log.length >= 1 && G.GroveBamboo.up[G.GroveBamboo.key(o)]);
  const n = log.length;
  pass();
  assert.equal(log.length, n);
  G.Town.back();
  wide(16, 3); const q = record('grove:shrug');
  pass();
  assert.equal(q.length, 0);
});

// ---------- 竹筏 ----------

/** 从坡顶滑到底，side(r) 往哪边推。返回 { t 几秒, bumps, shouts, off 离中线最远 }。 */
function raft(s, side = () => 0) {
  const shouts = new Set(), out = { t: 0, bumps: 0, off: 0 }, log = record('out:bump');
  assert.ok(O.slide('raft'));
  while (O.run && out.t < 60) {
    const r = O.run, at = r.L.at(r.s), k = side(r);
    G.Sim.steer(at.nx * k, at.ny * k);
    G.Sim.update(1 / 60);
    out.t += 1 / 60; out.off = Math.max(out.off, Math.abs(r.u));
    if (O.run && O.run.yell) shouts.add(O.run.yell);
  }
  G.Sim.steer(0, 0);
  return Object.assign(out, { bumps: log.length, shouts: [...shouts] });
}

test('竹筏：起步慢，让一让要过半拍才答应；一路七到十三秒，靠了岸站得住', () => {
  const s = wide(9, 2), { feel } = OUT.slopes[0];
  for (const id of ['sand', 'snow']) for (const q of G.TOWNS[id].out.slopes) assert.ok(feel.ease > q.feel.ease * 1.5 && feel.fast < q.feel.fast && feel.push < q.feel.push, `${id} ${q.id}`);
  const r = raft(s);
  assert.ok(r.t > 7 && r.t < 13, `${r.t.toFixed(1)} 秒`);
  const { x, y } = G.Actor.tileOf(G.player);
  assert.ok(reach(x, y), `${x},${y}`);
  assert.ok(me(s).best.raft);
});

test('竹筏：撞着石头往旁边弹开，喊得出是哪一块；滑到底数一数撞着几家', () => {
  const s = wide(9, 2), log = record('out:bump', 'out:shout');
  assert.ok(O.slide('raft'));
  const rock = O.run.items.find((o) => o.kind === 'rock');
  let kicked = 0;
  for (let i = 0; i < 3600 && O.run; i++) {
    const r = O.run, at = r.L.at(r.s), k = r.s < rock.s + 4 ? Math.max(-1, Math.min(1, (rock.u - r.u) / 6)) : 0, was = log.length;
    G.Sim.steer(at.nx * k, at.ny * k);
    G.Sim.update(1 / 60);
    if (!kicked && log.length > was && log[was].evt === 'out:bump') { for (let j = 0; j < 3 && O.run; j++) G.Sim.update(1 / 60); kicked = O.run.du; }
  }
  G.Sim.steer(0, 0);
  assert.ok(Math.abs(kicked) > 40, `弹开了：${kicked}`);
  assert.ok(log.some((e) => e.evt === 'out:shout' && /老张/.test(e.p.text)), JSON.stringify(log.filter((e) => e.evt === 'out:shout')));
  assert.ok(me(s).bag.bumps >= 1);
});

// ---------- 「还礼」 ----------

const D = G.Side, K = G.GroveGift;
/** 村里的一局：头三样旧东西挖出来了，人站在地边上。 */
function farm(day = 9, seed) {
  const s = on(day, seed);
  Object.assign(s.side.seen, { field1: 100, field2: 110 });
  s.farm.at = 1; s.farm.total = 80; s.farm.found = { plaque: 3, spool: 5, horse: 8 }; s.open = false; s.clock = 9;
  put(28, 9);
  return s;
}

test('「还礼」第一段：头三样旧东西挖齐了，不营业的白天在地边上讲；过了一天，在小馆附近也讲', () => {
  const s = farm();
  delete s.farm.found.horse; run(0.2);
  assert.notEqual(D.due(s), 'grove1');
  s.farm.found.horse = 9; run(0.2);
  assert.equal(D.due(s), 'grove1');
  s.open = true; assert.notEqual(D.due(s), 'grove1', '开着门，先做生意'); s.open = false;
  s.clock = 20; assert.notEqual(D.due(s), 'grove1', '天黑了看不清字'); s.clock = 9;
  put(20, 14); assert.notEqual(D.due(s), 'grove1', '头一天，得在地边上');
  s.day = 10; s.daily = G.newDaily(10); assert.equal(D.due(s), 'grove1');
  assert.ok(!G.Town.known(s, 'grove') && G.Town.why(s, 'grove'));
  D.play('grove1');
  assert.ok(G.Town.known(s, 'grove'));
  assert.equal(G.Town.why(s, 'grove'), '');
});

test('「还礼」：东山路修到两级、车走得了才开口；离上一处新地方开张够三天；老存档地早开全了，也从头走得到', () => {
  const s = farm(40);
  Object.assign(s.farm, { total: 500, found: { plaque: 3, spool: 5, horse: 8, hoe: 9, wine: 12 } }); s.side.free = 1; s.tale.home = 25;
  for (const a of D.ARCS) if (a.id !== 'grove') for (const q of a.steps) s.side.seen[q.id] = 100;
  s.buildings.road = 1; run(0.2);
  assert.notEqual(D.due(s), 'grove1', '路没通，说了也去不成');
  s.buildings.road = 2; s.side.seen.desert = 38 * 24 + 9; run(0.2);
  assert.notEqual(D.due(s), 'grove1', '大漠前天才通车，先逛逛那边');
  s.side.seen.desert = 37 * 24 + 9; run(0.2);
  assert.equal(D.due(s), 'grove1');
  D.play('grove1');
  assert.equal(G.Town.why(s, 'grove'), '');
  assert.match(G.Lore.hint('grove2', s), /坐车/);
});

test('「还礼」后三段：跟青姑说上话就讲；炒过茶才有九个罐子，三样里头挑一样，备齐了还上', () => {
  const s = begin(9, 3), says = record('side:step'), qing = () => G.map.objects.find((o) => o.id === 'qinggu'), step = () => says.map((e) => e.p.id).join();
  assert.equal(O.wants(s, 'qinggu').id, 'seed');
  O.tell(s, O.wants(s, 'qinggu')); run(0.2);
  assert.equal(step(), 'grove2');
  O.tell(s, O.wants(s, 'qinggu')); assert.ok(me(s).open.hill);
  assert.ok(qing());
  me(s).bag.grovebud = 3; F.finish(s, 0);
  assert.notEqual((O.wants(s, 'qinggu') || {}).id, 'jars', '当天不说');
  assert.equal(things('jars').length, 0);
  again(s);
  assert.equal(O.wants(s, 'qinggu').id, 'jars');
  O.tell(s, O.wants(s, 'qinggu')); run(0.2);
  assert.equal(step(), 'grove2,grove3');
  O.relay(s);
  assert.equal(things('jars').length, 1);
  assert.ok(K.on(s) && !K.of(s));
  assert.equal(K.choose(s, 9), false);
  assert.equal(K.choose(s, 0), true);
  s.wood = 0; s.coins = 500;
  assert.deepEqual(K.list(s).map((q) => [q.have, q.need]), [[0, 12], [120, 120]]);
  assert.match(G.Lore.hint('grove4', s), /木材 0\/12/);
  assert.ok(!K.ready(s));
  assert.deepEqual(K.lack(s).map((q) => [q.it, q.name, q.have, q.need]), [['wood', '木材', 0, 12]]);
  assert.deepEqual(D.abroad(s), [], '礼还没备齐，先不催她去');
  s.wood = 12;
  assert.deepEqual(K.lack(s), []);
  assert.ok(K.list(s).every((q) => q.have >= q.need) && !K.ready(s) && (O.wants(s, 'qinggu') || {}).id !== 'lamp', '灯要回家扎，隔天才带得来');
  again(s);
  assert.deepEqual(D.abroad(s), [{ place: 'grove', arc: 'grove' }], '备齐了，隔天就该带去了');
  assert.equal(O.wants(s, 'qinggu').id, 'lamp');
  O.tell(s, O.wants(s, 'qinggu')); run(0.2);
  assert.equal(step(), 'grove2,grove3,grove4');
  assert.deepEqual([s.wood, s.coins], [0, 380]);
  assert.ok(D.done(s, 'grove') && s.farm.known.grovetree && O.fame(s, 'grove') > 0);
  again(s);
  me(s).said.fry = 9;
  assert.equal(O.wants(s, 'qinggu').id, 'tenth');
  O.tell(s, O.wants(s, 'qinggu'));
  assert.equal(s.home.own.grovejar, 1);
});

test('「还礼」三样：各要自己备一点东西，难易差不多，青姑的话各不一样；挑错了能改主意', () => {
  const s = wide(9, 3);
  G.addItem(s, 'bean', 9); G.addItem(s, 'soy', 9); s.wood = 99;
  const talk = [0, 1, 2].map((i) => { assert.ok(K.choose(s, i)); return G.Lore.scene('grove4', s).map((l) => [].concat(l.text).join()).join('\n'); });
  assert.equal(new Set(talk).size, 3);
  assert.equal(K.of(s).id, 'seeds');
  assert.ok(!K.ready(s), '种子要从挑好的这天起再收几格');
  s.farm.total += 12;
  assert.ok(K.list(s).every((q) => q.have >= q.need) && !K.ready(s), '隔一夜');
  s.day += 1;
  assert.ok(K.ready(s));
  assert.ok(K.choose(s, 1) && K.ready(s), '改主意，不用从头再等一夜');
  assert.ok(K.choose(s, 2) && K.ready(s), '收过的那几格也还算');
  for (const q of K.LIST) assert.ok(q.name && Object.values(q.ask).every((n) => n > 0), q.id);
});

test('茶籽讲完才有：自家地里种得下，割了再长，收上来的茶叶做得了菜', () => {
  const s = farm(9);
  assert.equal(G.Farm.told(s, 'grovetree'), false);
  for (const id of ['grove1', 'grove2', 'grove3']) s.side.seen[id] = 25;
  D.play('grove4');
  assert.equal(G.Farm.told(s, 'grovetree'), true);
  assert.ok(G.Farm.can(s, 'grovetree', 0) && G.Farm.CROPS.grovetree.again > 0);
  assert.equal(G.Farm.CROPS.grovetree.item, 'grovetea');
});

// ---------- 从头走到尾 ----------

const PANELS = {
  teafry: (s) => F.finish(s, 0.1),
  grovehive: (s) => { for (const i of B.CELLS) B.cut(s, i); },
  grovegift: (s) => K.choose(s, 0),
};
test('大按钮从头点到尾：话说完，四片都开，独有的都碰过，菜学全，故事讲完，没卡住', () => {
  const s = grown(9, 5);
  s.side.seen.grove1 = 25; s.wood = 60;
  const { trips, stuck } = roam('grove', s, 14, PANELS), m = me(s);
  assert.equal(stuck, '', JSON.stringify(trips[trips.length - 1]));
  assert.deepEqual(AREAS.filter((a) => !m.open[a]), []);
  const rest = OUT.talks.filter((t) => !m.said[t.id] && !['paste', 'seeds', 'son', 'fog'].includes(t.id)).map((t) => t.id);
  assert.deepEqual(rest, []);
  for (const k of ['fry', 'honey', 'tug', 'fed']) assert.ok(m.bag[k] > 0, k);
  for (const id of Object.keys(GROVE.food.recipes)) if (id !== GROVE.second.dish) assert.ok(s.known[id], id);      // 第二道要攒够星
  assert.ok(D.done(s, 'grove'));
  assert.ok(trips[1].some((x) => /熊猫|它/.test(x)) || trips[2].some((x) => /熊猫|它/.test(x)));
});

test('清早的雾、睡着的熊猫：到了时候走到跟前就看得见；八处看全了送竹编小熊猫', () => {
  const s = wide(16, 5);
  const look = (id, clock) => { const q = OUT.sights.find((o) => o.id === id); s.clock = clock; put(...q.at); run(0.3); return !!me(s).seen[id]; };
  assert.equal(look('mist', 12), false);
  assert.equal(look('mist', 7), true);
  s.clock = 13.5; put(14, 38); until(() => D0.asleep(), 40);
  assert.equal(look('nap', 13.6), true);
  for (const q of OUT.sights) if (!me(s).seen[q.id]) assert.ok(look(q.id, q.night ? 20 : 10), q.id);
  assert.ok(O.full(s, 'grove') && s.home.own.grovebear === 1);
});

test('走开、回来、半夜被送回、存档读回：手上的鲜叶、炒过的锅、送过的笋一样不少', () => {
  const s = wide(9, 6);
  Object.assign(me(s).bag, { grovebud: 5, fry: 2, fine: 1, honey: 3, fed: 3, tug: 5, gift: 2 });
  const was = JSON.stringify(me(s).bag);
  dig(s);
  run(1);
  again(s);
  assert.equal(JSON.stringify(me(s).bag), was);
  s.clock = 23.9; run(20);
  assert.equal(G.Town.at, '', '半夜有车送她回去');
  const q = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.equal(JSON.stringify(q.towns.grove.bag), was);
  const old = JSON.parse(G.serialize(s));
  delete old.towns.grove;
  assert.deepEqual([G.deserialize(JSON.stringify(old)).towns.grove.bag, G.Town.known(G.deserialize(JSON.stringify(old)), 'grove')], [{}, true], '没有竹溪的老存档读进来补上空的');
});
