'use strict';
// 枫桥：河上撑船、桥洞底下穿过去；荷塘、鸭棚、寺一趟开一片；赶鸭子回家、扫叶子、敲钟、桥心数渔火；一把伞的故事。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, grown, record, roam } = require('./helpers');
require('../js/art/maplebook.js');            // 街上的话跟着画晚到，这儿先装上

const T = 16, O = G.Outing, D = G.Ducks, L = G.Maple, MAPLE = G.TOWNS.maple, AREAS = ['duck', 'pond', 'temple'], STEPS = ['maple1', 'maple2', 'maple3', 'maple4'];

/** 到枫桥。seen：支线讲到第几段了。 */
function begin({ day = 9, clock = 13, seen = 1, seed, open = [] } = {}) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 3, storage: 3, road: 3 });
  s.day = day; s.daily = G.newDaily(day); s.tale.from = 1; s.side.free = 1; s.coins = 5000;
  G.Sim.init(s);
  for (const id of STEPS.slice(0, seen)) s.side.seen[id] = 24;
  for (const a of open) s.towns.maple.open[a] = 2;
  s.clock = clock;
  assert.equal(G.Town.go('maple'), true, G.Town.why(s, 'maple'));
  s.clock = clock;
  return s;
}
const wide = (o) => begin(Object.assign({ open: AREAS }, o));
const me = (s) => s.towns.maple;
const reach = (x, y) => !!G.Path.find(G.map, 19, 18, x, y);
const put = (x, y) => G.Actor.place(G.player, x, y);
const things = (act) => G.map.objects.filter((o) => o.act === act);
const run = (sec, each) => { for (let t = 0; t < sec - 1e-9; t += 1 / 30) { if (each) each(t); G.Sim.update(1 / 30); } };
/** 跑到这件事成了为止；最多跑 sec 秒，返回跑了几秒。 */
function until(ok, sec, each) { let t = 0; while (!ok() && t < sec) { if (each) each(t); G.Sim.update(1 / 30); t += 1 / 30; } assert.ok(ok(), `${sec} 秒还没成`); return t; }
function press(o) { const at = G.Map.standTile(G.map, o, G.player.x, G.player.y); put(at.x, at.y); return G.Sim.act(); }
/** 回去，过几天再来。 */
function again(s, days = 1, clock = 13) { G.Town.back(); s.day += days; s.daily = Object.assign(G.newDaily(s.day)); s.clock = clock; assert.equal(G.Town.go('maple'), true); s.clock = clock; return s; }
/** 镇上的正事都办过了，故事也讲完了。 */
function settled(s) {
  for (const id of STEPS) s.side.seen[id] = s.side.seen[id] || 25;
  Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }); s.known.steam_whitefish = 1; me(s).trade = true;
  for (const t of MAPLE.out.talks) if (t.id !== 'mplead') me(s).said[t.id] = 2;
  return s;
}
/** 眼下说得了的话，一条接一条说完。 */
function listen(s) {
  const out = [];
  for (let i = 0; i < 20; i++) { const t = MAPLE.out.talks.find((q) => O.wants(s, q.who) === q); if (!t) break; out.push(t.id); O.tell(s, t); }
  return out;
}

// ---------- 地图、河、桥 ----------

test('72 × 44；三片都锁着走不进去，一片一片开；开全了整张地图是连着的一片', () => {
  const s = begin(), spots = { duck: [7, 31], pond: [30, 32], temple: [52, 9] };
  assert.deepEqual([G.map.w, G.map.h, G.map.spots.start], [72, 44, { x: 19, y: 18 }]);
  for (const a of AREAS) assert.equal(reach(...spots[a]), false, a);
  assert.ok(reach(68, 14), '东头的路一直走得到');
  for (const a of AREAS) { O.open(s, a); assert.equal(reach(...spots[a]), true, a); }
  const seen = new Uint8Array(G.map.w * G.map.h), line = [[19, 18]];
  seen[18 * 72 + 19] = 1;
  while (line.length) { const [x, y] = line.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (y + b) * 72 + x + a; if (!seen[i] && G.Map.walkable(G.map, x + a, y + b)) { seen[i] = 1; line.push([x + a, y + b]); } } }
  const lost = [];
  for (let y = 0; y < 44; y++) for (let x = 0; x < 72; x++) if (G.Map.walkable(G.map, x, y) && !seen[y * 72 + x]) lost.push([x, y]);
  assert.deepEqual(lost, []);
});

test('能摘的、能挖的、有事做的，都不躲在房子、柳树背后', () => {
  wide({ day: 21 });
  const high = G.map.objects.filter((o) => o.tall >= 20 && !o.goes);
  const spots = [].concat(...[MAPLE.out.dig, ...MAPLE.out.wild].map((q) => Object.values(q.at).flat())).concat(things('sweep').map((o) => [o.x, o.y]), things('folk').map((o) => [o.x, o.y]));
  for (const [x, y] of spots) {
    const cover = high.find((o) => x >= o.x && x < o.x + o.w && y < o.y && (o.y - y) * T < o.tall - 6);
    assert.ok(!cover, `(${x},${y}) 躲在 ${cover && cover.kind} 后头`);
  }
});

test('头一天就撑得了船：绕镇子一圈，三座桥底下都钻过去；桥上照样走人', () => {
  begin();
  const boat = things('mount')[0], rode = new Set();
  assert.ok(boat, '自己的小船早上就在');
  press(boat);
  assert.ok(O.ride && O.ride.boat);
  const spans = { 大桥: [19, 13, 23, 14], 东桥: [42, 13, 43, 14], 南桥: [34, 22, 35, 23] };
  for (const [x, y] of [[21, 8], [40, 6], [43, 12], [43, 18], [34, 23], [22, 22], [21, 19]]) {
    G.Sim.walk(x * T + 8, y * T + 8, null, 0, true);
    until(() => !G.player.intent, 30, () => { const a = G.player.x / T, b = G.player.y / T; for (const k of Object.keys(spans)) { const q = spans[k]; if (a >= q[0] && a < q[2] + 1 && b >= q[1] && b < q[3] + 1) { rode.add(k); assert.equal(O.rise(G.player), 0, '船在桥底下，不跟着桥抬'); } } });
    assert.ok(G.dist(G.player.x, G.player.y, x * T + 8, y * T + 8) < 4, `撑到 (${x},${y})`);
  }
  assert.deepEqual([...rode].sort(), Object.keys(spans).sort());
  begin();
  put(17, 13);
  G.Sim.walk(25 * T + 8, 13 * T + 8, null, 0, true);
  let top = 0;
  until(() => !G.player.intent, 10, () => { top = Math.max(top, O.rise(G.player)); });
  assert.ok(Math.floor(G.player.x / T) === 25 && top > 30, `从桥上走过来，最高抬了 ${top}`);
});

test('货船来来回回，从桥洞底下过；她的船挡在前头就让一让；招招手，一天给一样东西', () => {
  const s = begin(), log = record('out:earn'), b = things('hail')[0], seen = [];
  until(() => b.y > 17, 12, () => { seen.push(b.y); });
  assert.ok(seen.some((y) => y > 12.5 && y < 14.5), '一到就看得见它过桥洞');
  let low = 99, high = 0;
  run(70, () => { low = Math.min(low, b.y); high = Math.max(high, b.y); const i = Math.round(b.y) * 72 + Math.round(b.x); assert.ok(b.x >= 18 && b.x <= 24 && (G.map.deck[i] === G.TownMap.ARCH || G.Map.isWater(G.map, Math.round(b.x), Math.round(b.y))), `货船跑到 (${b.x},${b.y})`); });
  assert.ok(low < 6 && high > 38, `两头都到了 ${low} ${high}`);
  O.use(b); O.use(b);
  assert.equal(log.length, 1, '一天只给一回');
  assert.ok(G.Ducks && s.daily.out['maple:hail:0']);
});

test('小船泊在石阶底下，不挡航道：货船来回一趟，谁也不压着；在码头边下了船，船自己回到石阶底下', () => {
  begin();
  const hull = (o) => { const x = o.x * T, y = o.y * T; return { mpfisher: [x - 3, y - 2, x + 35, y + 17], mpbarge: [x - 5, y - 44, x + 21, y + 16], mpboat: [x - 17, y + 2, x + 33, y + 17] }[o.kind]; };      // 画出来占多大地方 [左, 顶, 右, 底]
  const barge = things('hail')[0], hits = () => { const a = hull(barge); return G.map.objects.filter((o) => { const b = o !== barge && hull(o); return b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }).map((o) => `${o.kind} ${o.x},${o.y}`); };
  const lap = (sec) => { const bad = new Set(); run(sec, () => hits().forEach((k) => bad.add(k))); return [...bad]; };
  assert.deepEqual(lap(50), []);
  const boat = things('mount')[0];
  assert.ok(reach(...Object.values(G.Map.standTile(G.map, boat, G.player.x, G.player.y)).slice(0, 2)), '走得到船边');
  press(boat); put(20, 18); G.Sim.act();                       // 撑到码头东边再上岸
  assert.ok(!O.ride, '上岸了');
  const back = things('mount')[0];
  until(() => back.x === boat.x && back.y === boat.y, 8);
  assert.deepEqual(lap(50), []);
});

test('钻桥洞喊一声，桥洞慢半拍应一声；一天头一回', () => {
  begin();
  const log = record('town:hello', 'maple:echo');
  press(things('mount')[0]);
  G.Sim.walk(21 * T + 8, 9 * T + 8, null, 0, true);
  until(() => log.some((e) => e.evt === 'maple:echo'), 15);
  const say = log.filter((e) => e.evt === 'town:hello').map((e) => e.p.text);
  assert.ok(say.indexOf('喂——') >= 0 && say.length > say.indexOf('喂——') + 1);
  log.length = 0;
  run(3);
  G.Sim.walk(21 * T + 8, 18 * T + 8, null, 0, true);
  run(8);
  assert.equal(log.filter((e) => e.evt === 'maple:echo').length, 0);
});

// ---------- 青蛙、伞 ----------

test('荷叶上蹲着青蛙：走近了扑通一声，过一会儿换一片叶子；冬天都睡了', () => {
  wide({ day: 19 });
  const log = record('frog:jump');
  run(1);
  const f = things('frog')[0];
  assert.equal(things('frog').length, 4);
  G.player.x = (f.x + 1.4) * T; G.player.y = (f.y + 0.5) * T; G.player.moving = true;
  O.update(1 / 30, G.state);
  assert.equal(log.length, 1);
  O.use(f);                                                    // 点了它再走过去，半路上它先跳走了
  assert.equal(log.length, 1);
  G.player.moving = false; put(19, 18);
  run(16);
  assert.equal(things('frog').length, 4, '又冒出来了');
  wide({ day: 5 });
  run(1);
  assert.equal(things('frog').length, 0);
});

test('下雨街上的人都撑着伞，晴天没有；那把补过的伞要回来以后，她也撑', () => {
  begin({ day: 10 });
  assert.equal(G.state.daily.weather, '小雨');
  const open = () => G.map.objects.filter((o) => o.kind === 'mpshade');
  run(1);
  assert.equal(open().length, G.Town.crowd.length);
  assert.ok(open().length > 5);
  run(3);
  for (const o of open()) assert.ok(G.Town.crowd.some((c) => Math.abs(c.actor.x / T - 0.5 - o.x) < 0.1 && Math.abs(c.actor.y / T - 0.5 - o.y) < 0.1), '伞跟着人走');
  begin({ day: 10, seen: 2 });
  run(0.2);
  assert.equal(open().length, G.Town.crowd.length + 1);
  begin({ day: 11 });
  run(1);
  assert.equal(open().length, 0);
});

// ---------- 赶鸭子 ----------

/** 拿摇杆往 (x, y) 推，v 推多深；隔着小溪先走桥。 */
function push(x, y, v) {
  const p = G.player, px = p.x / T, py = p.y / T;
  if (py < 34 && y > 33.9) { if (py < 32 && Math.abs(px - 7) > 0.5) { x = 7; y = 31.3; } else { x = 7; y = 34.6; } } else if (py > 34 && y < 32.5 && Math.abs(px - 7) > 0.5) { x = 7; y = 34.4; }
  const dx = x * T - p.x, dy = y * T - p.y, l = Math.hypot(dx, dy);
  p.steer = l > 6 ? { x: dx / l * v, y: dy / l * v } : null;
}
const left = () => D.it.flock.filter((d) => !d.home);
const middle = () => { const q = left(); return { x: q.reduce((a, d) => a + d.x, 0) / q.length, y: q.reduce((a, d) => a + d.y, 0) / q.length }; };
/** 绕到后头慢慢跟着；冲着鸭子堆一路跑；追着最近的那只。 */
const WAYS = {
  慢慢赶: () => { const c = middle(), vx = c.x - 6.5, vy = c.y - 33, l = Math.hypot(vx, vy) || 1; push(Math.max(1.5, c.x + vx / l * 2.4), Math.min(40.4, c.y + vy / l * 2.4), 0.6); },
  一路跑: () => { const c = middle(); push(c.x, c.y, 1); if (!G.player.steer) WAYS.追一只(1); },      // 到了当中一只也没有，就冲最近的去
  追一只: (v = 0.7) => { const p = G.player, d = left().sort((a, b) => Math.hypot(a.x * T - p.x, a.y * T - p.y) - Math.hypot(b.x * T - p.x, b.y * T - p.y))[0]; push(d.x, d.y, v); },
};
/** 每一帧看着：不出去得了的地方，不叠成一坨。返回挤着的帧数。 */
function watch() {
  const { flock } = D.it;
  let tight = 0;
  for (const d of flock) {
    const x = Math.floor(d.x), y = Math.floor(d.y);
    assert.ok(!G.map.blocked[y * G.map.w + x] && x >= 1 && x <= 16 && y >= 26 && y <= 40, `鸭子跑到 (${d.x.toFixed(1)},${d.y.toFixed(1)})`);
  }
  for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) if (Math.hypot(flock[i].x - flock[j].x, flock[i].y - flock[j].y) < 0.4) tight++;
  return tight;
}

for (const [name, slow] of [['慢慢赶', 45], ['追一只', 75], ['一路跑', 90]]) {
  test(`赶鸭子（${name}）：怎么赶都赶得完，不卡死、不出圈、不叠成一坨`, () => {
    for (let seed = 1; seed < 17; seed++) {
      const s = begin({ open: ['duck'], seed, day: 8 + seed });
      put(7, 31);
      let tight = 0;
      const t = until(() => D.all(s), slow, () => { WAYS[name](); tight += watch(); });
      assert.ok(tight < 60, `第 ${seed} 局挤着 ${tight} 帧`);
      assert.ok(t > 6, `第 ${seed} 局 ${t.toFixed(0)} 秒就完了，太快`);
    }
  });
}

test('她站着不动，把鸭子堵在墙角、堵在桥头：不会贴着边一直原地踏步，过几秒就从她身边窜回去', () => {
  let dashed = 0;
  for (const [x, y, spots] of [[15.1, 36.4, [[16.6, 38], [16.6, 37.2]]], [7.4, 34.6, [[10.3, 34.4], [4.5, 34.4]]], [6.5, 38.6, [[6, 40.7], [6.8, 40.6]]]]) {
    begin({ open: ['duck'] });
    const log = record('duck:dash');
    G.player.x = x * T; G.player.y = y * T;
    D.it.flock.forEach((d, i) => { if (spots[i]) { [d.x, d.y] = spots[i]; } else { d.home = true; d.mode = 'home'; } });
    const was = spots.map(() => ({ x: 0, y: 0, t: 0 }));
    run(25, () => { watch(); was.forEach((w, i) => { const d = D.it.flock[i]; if (d.home || d.pose !== 'walk' || Math.hypot(d.x - w.x, d.y - w.y) > 0.6) Object.assign(w, { x: d.x, y: d.y, t: 0 }); else assert.ok((w.t += 1 / 30) < 6.5, `第 ${i} 只在 (${d.x.toFixed(1)},${d.y.toFixed(1)}) 原地踏步`); }); });
    dashed += log.length;
  }
  assert.ok(dashed > 0);
});

test('没人赶就不回家；慢慢走不炸，跑进鸭子堆里才炸开', () => {
  const s = begin({ open: ['duck'] }), log = record('duck:burst');
  put(10, 31);
  run(60, watch);
  assert.equal(D.home(s), 0);
  put(7, 31);
  until(() => D.home(s) >= 5, 45, WAYS.慢慢赶);
  assert.equal(log.length, 0);
  begin({ open: ['duck'] });
  const bang = record('duck:burst');
  put(7, 31);
  until(() => bang.length > 0, 60, WAYS.一路跑);
});

test('赶进几只算几只：当场给鸭蛋、鸭子；回了村再来，进了棚的还在棚里；第二天从头来过', () => {
  const s = begin({ open: ['duck'] }), log = record('out:earn', 'town:hello');
  put(7, 31);
  until(() => D.home(s) >= 4, 60, WAYS.慢慢赶);
  G.player.steer = null;
  assert.ok(G.Town.have(s, 'duckegg') >= 2 && log.some((e) => e.p.text === '四只。'));
  const n = D.home(s), back = JSON.parse(JSON.stringify(s));
  G.Town.back(); s.clock = 14; assert.equal(G.Town.go('maple'), true);
  assert.equal(D.home(s), n, '还是那几只');
  assert.equal(D.it.flock.filter((d) => d.home).length, n);
  s.clock = 14; put(7, 31);
  until(() => D.all(s), 60, WAYS.慢慢赶);
  assert.equal(me(s).bag.mpfull, 1);
  assert.equal(me(s).bag.mpducks, 10);
  assert.ok(G.Town.have(s, 'duck') >= 2 && G.Town.have(s, 'duckegg') >= 3);
  assert.equal(things('duck').length, 10);
  again(s);
  assert.equal(D.home(s), 0);
  assert.ok(back.towns.maple.bag.mpducks >= 4);
});

test('上午不赶：它们只躲她，不过桥；吃过午饭才往家走，大按钮也才提', () => {
  const s = settled(begin({ open: ['duck'], clock: 9 }));
  put(9, 40);
  assert.doesNotMatch(G.Sim.guide().label, /鸭/);
  run(20, () => { WAYS.慢慢赶(); watch(); });
  assert.equal(D.home(s), 0);
  G.player.steer = null;
  s.clock = 12.5;
  assert.match(G.Sim.guide().label, /赶鸭子回家 0\/10|鸭子后头/);
});

test('大按钮按一下，她自己绕到后头，把十只都赶回家；一推摇杆就归她自己走', () => {
  for (let seed = 1; seed < 5; seed++) {
    const s = settled(begin({ open: ['duck'], seed, day: 9 + seed })), log = record('duck:burst');
    G.Sim.navigate(G.Sim.guide());
    assert.ok(D.busy());
    const t = until(() => D.all(s), 50, watch);
    assert.ok(t < 45, `${t.toFixed(0)} 秒`);
    assert.equal(log.length, 0, '自己赶不会惊着它们');
    run(0.5);
    assert.ok(!D.busy() && !G.player.intent, '赶完了手上就空了');
    assert.doesNotMatch(G.Sim.guide().label, /鸭/);
  }
  settled(begin({ open: ['duck'] }));
  G.Sim.navigate(G.Sim.guide());
  run(1);
  G.Sim.steer(1, 0); run(0.2); G.Sim.steer(0, 0);
  assert.ok(!D.busy());
  G.Sim.navigate(G.Sim.guide());
  run(1);
  G.Sim.walk(10 * T + 8, 20 * T + 8, null, 0, true);
  run(0.2);
  assert.ok(!D.busy(), '点了别处也归她自己');
});

test('掉头走到桥头，掉头就往回跑；认了她以后喊一声，它带着整队回家', () => {
  const s = begin({ open: ['duck'] }), log = record('duck:turn');
  put(7, 31);
  until(() => D.all(s), 60, WAYS.慢慢赶);
  assert.ok(log.length >= 1 && log.length <= 2, `往回跑了 ${log.length} 回`);
  again(s);
  settled(s); me(s).said.mplead = 1;
  put(9, 35);
  const g = G.Sim.guide();
  assert.match(g.label, /喊掉头/);
  G.Sim.navigate(g);
  until(() => !!D.it.parade, 12);
  let most = 0;
  const t = until(() => D.all(s), 40, () => { most = Math.max(most, D.crossing()); watch(); });
  assert.ok(t < 25, `排着队回家用了 ${t.toFixed(0)} 秒`);
  assert.ok(most >= 3, `桥上最多同时走着 ${most} 只`);
});

test('鸭子也点得到：早上点它有话说，进了棚的点它也有回应', () => {
  const s = begin({ open: ['duck'], clock: 9 }), log = record('town:hello');
  O.use(things('duck')[0]);
  assert.match(log[0].p.text, /午饭/);
  s.clock = 13;
  O.mark(s, 'home', 0);
  O.use(things('duck')[0]);
  assert.equal(log.length, 2);
  assert.ok(G.Sim.handy ? true : O.handy(things('duck')[0]).label);
});

// ---------- 寺、桥心 ----------

test('扫叶子：三堆扫完来一阵风，又散了；一天给一回东西', () => {
  const s = wide(), log = record('maple:gust', 'out:earn');
  for (const o of things('sweep')) { O.use(o); O.use(o); }
  assert.deepEqual(log.map((e) => e.evt), ['maple:gust', 'out:earn']);
  assert.equal(O.called(s, things('sweep')[0]), '');
});

test('钟天黑才敲；讲过那一段以后一晚一下，敲完有回应、有东西；第十二下多给一点', () => {
  const s = wide({ seen: 2, clock: 13 }), log = record('maple:bell', 'out:earn', 'town:hello'), bell = things('bell')[0];
  O.use(bell);
  assert.match(log.pop().p.text, /白天不敲/);
  s.clock = 18.5;
  assert.equal(G.Side.due(s, 'bell'), 'maple3');
  assert.match(G.Sim.guide().label, /敲钟/);
  O.use(bell);
  assert.ok(G.Side.past(s, 'maple3'));
  log.length = 0;
  O.use(bell);
  assert.deepEqual(log.map((e) => e.evt), ['maple:bell']);
  run(3);
  assert.ok(log.some((e) => e.evt === 'out:earn') && log.some((e) => e.evt === 'town:hello'));
  log.length = 0;
  O.use(bell);
  assert.deepEqual(log.map((e) => e.evt), ['town:hello'], '今晚敲过了');
});

test('桥心数渔火：夜里才数得着，一晚一回；数过了第二天客人多一点，只多那一天', () => {
  const s = begin({ seen: 4, clock: 13 }), log = record('ui:open', 'town:hello'), spot = things('lamps')[0];
  assert.equal(O.called(s, spot), '');
  O.use(spot);
  assert.match(log.pop().p.text, /夜里/);
  s.clock = 19.5;
  settled(s);
  assert.match(G.Sim.guide().label, /数渔火/);
  O.use(spot);
  assert.equal(log.pop().p.panel, 'lamps');
  assert.equal(L.count(s), true);
  assert.equal(L.count(s), false, '一晚只记一回');
  assert.equal(O.called(s, spot), '');
  const plain = { side: s.side, daily: { weather: '晴天' }, day: s.day, towns: s.towns };
  assert.equal(MAPLE.draw(plain), 1);
  plain.day += 1;
  assert.equal(MAPLE.draw(plain), 1.1);
  plain.day += 1;
  assert.equal(MAPLE.draw(plain), 1);
});

// ---------- 一把伞 ----------

test('伞还回来，路才通：去过月牙镇，或者到了第十二天，歇业的白天在小馆附近开口', () => {
  const s = grown(4); s.side.seen.field1 = 1;
  const at = (x, y) => { G.player.x = x * T; G.player.y = y * T; };
  const r = G.map.restaurant;
  at(r.ox + 5, r.oy + r.h + 1);
  s.clock = 9; s.open = false; s.towns.sand.been = 0;
  assert.equal(G.Side.due(s), '');
  assert.equal(MAPLE.open(s), false);
  s.towns.sand.been = 1;
  assert.equal(G.Side.due(s), 'maple1');
  for (const road of ['desert', 'peak']) {                        // 上一处新地方刚开张：先逛三天
    s.side.seen[road] = s.day * 24 + 9;
    assert.notEqual(G.Side.due(s), 'maple1', `${road} 当天`);
    s.day += 2;
    assert.notEqual(G.Side.due(s), 'maple1', `${road} 过了两天`);
    s.day += 1;
    assert.equal(G.Side.due(s), 'maple1', `${road} 过了三天`);
  }
  s.open = true;
  assert.equal(G.Side.due(s), '');
  s.open = false; s.clock = 18;
  assert.notEqual(G.Side.due(s), 'maple1');
  s.towns.sand.been = 0; s.day = 12; s.clock = 9;
  assert.equal(G.Side.due(s), 'maple1');
  G.Side.play('maple1');
  assert.equal(MAPLE.open(s), true);
});

test('四段在镇上一段一段讲：一到先去还伞，天黑敲钟，再一晚数渔火；讲完了小屋多一把伞，下雨天客人照样来', () => {
  const s = wide({ day: 9 });
  assert.match(G.Sim.guide().label, /还伞/);
  O.use(things('umb')[0]);
  assert.ok(G.Side.past(s, 'maple2'));
  s.clock = 19.5;
  assert.equal(G.Side.due(s, 'lamps'), '');
  O.use(things('bell')[0]);
  assert.ok(G.Side.past(s, 'maple3'));
  assert.equal(G.Side.due(s, 'lamps'), '', '一晚只讲一段');
  again(s, 1, 19.5);
  assert.match(G.Sim.guide().label, /数渔火/);
  assert.equal(MAPLE.draw(Object.assign({}, s, { daily: { weather: '小雨' } })), 1);
  O.use(things('lamps')[0]);
  assert.ok(G.Side.done(s, 'maple'));
  assert.equal(O.wants(s, 'sanbo').id, 'mphome');
  O.tell(s, O.wants(s, 'sanbo'));
  assert.equal(s.home.own.mpumbrella, 1);
  assert.ok(MAPLE.draw(Object.assign({}, s, { daily: { weather: '小雨' } })) > 1.19);
  assert.equal(MAPLE.draw(Object.assign({}, s, { daily: { weather: '晴天' } })), 1);
});

test('村里没别的事，大按钮催她去讲下一段：还伞一早就催，敲钟、数渔火午场收了才催；他在家就等他下了学', () => {
  const s = fresh(); Object.assign(s.buildings, { restaurant: 5 }); s.tale.from = 1;
  const go = (seen, clock, home = 0) => {
    s.side.seen = Object.fromEntries(STEPS.slice(0, seen).map((id) => [id, 24])); s.tale.home = home; s.day = 9; s.clock = clock;
    return G.Side.abroad(s).filter((q) => q.arc === 'maple').length;
  };
  assert.deepEqual([go(0, 9), go(1, 9), go(2, 9), go(2, 14.5), go(3, 9), go(3, 14.5)], [0, 1, 0, 1, 0, 1]);
  assert.deepEqual([go(3, 14.5, 1), go(3, 17.2, 1), go(4, 17.2, 1)], [0, 1, 0]);
});

test('他回来了：第四段等他一块儿来的那一趟；五点以后出发他才跟着', () => {
  const s = wide({ seen: 3, clock: 19.5 });
  s.tale.home = 1;
  assert.equal(G.Side.due(s, 'lamps'), '');
  assert.equal(MAPLE.mate({ tale: { home: 1 }, clock: 16.9 }), false);
  assert.equal(MAPLE.mate({ tale: { home: 1 }, clock: 17 }), true);
  G.Town.back(); s.day++; s.daily = G.newDaily(s.day); s.clock = 18.6;
  assert.equal(G.Town.go('maple'), true);
  s.clock = 19.5;
  assert.ok(G.Town.mate, '他跟着来了');
  assert.equal(G.Side.due(s, 'lamps'), 'maple4');
});

/** 故事讲到第 seen 段，下一段只差天黑；镇上别的事都忙完了。 */
function early(seen, clock, home = 0) {
  const s = settled(wide({ seen, clock }));
  for (const id of STEPS.slice(seen)) delete s.side.seen[id];
  for (const q of MAPLE.out.sights) me(s).seen[q.id] = 2;
  s.tale.home = home;
  G.map.objects = G.map.objects.filter((o) => !['dig', 'wild', 'sweep', 'duck'].includes(o.act));
  return s;
}

test('天还亮着就到了：别的都忙完，大按钮领她去寺钟、去桥心坐下等，敲钟等到六点，数渔火等到七点；他在家却没跟来，就回村', () => {
  for (const [seen, act, at] of [[2, 'bell', 18], [3, 'lamps', 19]]) {
    const s = early(seen, 14.5), o = things(act)[0], g = G.Sim.guide();
    assert.deepEqual([g.label, g.obj], ['坐下等天黑', o]);
    press(o);
    assert.ok(G.Side.past(s, STEPS[seen]) && s.clock >= at && s.clock < at + 0.2, `${act} 等到 ${s.clock}`);
  }
  early(3, 14.5, 1);
  assert.equal(G.Sim.guide().label, '回村');
});

test('坐着船钻桥洞，动作键不提桥心的事：白天不劝她坐下等（一按就是大半天），夜里不数渔火。大按钮照样领她靠岸，上桥去等', () => {
  const s = early(3, 14.5), key = () => { const q = G.Sim.near(); return q ? q.label : ''; };
  put(21, 13);
  assert.equal(key(), '坐下等天黑', '站在桥上');
  put(19, 19); O.use(things('mount')[0]); put(21, 13);
  assert.ok(O.ride && O.below(G.player.x, G.player.y), '船在桥洞底下');
  const day = key(); s.clock = 19.5;
  assert.ok(![day, key()].some((k) => /等天黑|渔火/.test(k)), `${day} ${key()}`);
  s.clock = 14.5;
  G.Sim.navigate(G.Sim.guide());
  until(() => G.Side.past(s, 'maple4'), 40);
  assert.equal(!!O.ride, false);
});

test('坐着船去岸上办事：靠岸挑撑加走最省的那一段，不绕到房子后头', () => {
  for (const [from, act, sec] of [[[20, 20], 'lamps', 4], [[40, 23], 'umb', 5], [[21, 7], 'umb', 4], [[58, 30], 'bell', 9]]) {
    const s = wide({ seen: 4, clock: 13 }), o = things(act)[0], log = record('town:hello');
    put(19, 19); O.use(things('mount')[0]); put(...from);
    G.Sim.visit(o);
    const t = until(() => log.length > 0 && !O.ride && !G.player.moving, 30);
    assert.ok(t < sec, `从 (${from}) 去 ${act}，走了 ${t.toFixed(1)} 秒`);
    assert.ok(s);
  }
});

test('戏都短：一段不过十四句，一句不过三十四个字，选的那几句不过八个字；每一种光景谁说的都有名有姓', () => {
  const NAMES = ['', '阿渔', '阿舟', '摇船的大嫂', '小橹', '卖伞的老伯', '小沙弥无数', '耳背的老和尚', '赶路的书生'];
  for (const id of STEPS) for (const home of [0, 1]) for (const met of [0, 1]) for (const day of [8, 13, 26, 34]) {
    const s = grown(day); s.tale.home = home; if (met) s.tale.met.umbrella = 3;
    const lines = G.Lore.scene(id, s);
    assert.ok(lines.length >= 5 && lines.length <= 14, `${id} ${lines.length} 句`);
    assert.ok(lines.some((l) => l.pick), `${id} 没有要她选的`);
    for (const l of lines) for (const text of [].concat(l.text)) {
      assert.ok([...text].length <= (l.pick ? 8 : 34), `${id}：${text}`);
      assert.ok(NAMES.includes(l.who), l.who);
      assert.doesNotMatch(text, /undefined|null|NaN/);
    }
  }
});

test('镇上的话：每人说得完；说话的跟答应的对得上；选的那几句不跟哪段话同名', () => {
  const s = wide({ day: 21, seen: 4 });
  Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
  Object.assign(me(s).open, { duck: 1, pond: 2, temple: 3 }); me(s).been = 5;
  Object.assign(me(s).bag, { mpfull: 5, mpducks: 10, mpgavel: 1, mpbrush: 1, mprattle: 1 });
  s.known.squirrel_grouper = s.known.steam_whitefish = 1;
  for (const it of ['waternut', 'lotusroot', 'lotusnut', 'duckegg', 'duck', 'osmanthus']) G.addItem(s, it, 9, true);
  G.addItem(s, 'riceeel', 4, true);
  const said = [];
  for (let i = 0; i < 5; i++, s.day++) said.push(...listen(s));
  assert.deepEqual(said.sort(), MAPLE.out.talks.map((t) => t.id).sort());
  for (const id of ['waternut_duck', 'lotus_custard', 'osmanthus_root', 'sizzling_eel']) assert.ok(s.known[id], id);
  assert.equal(s.home.own.mpwoodduck, 1);
});

test('街上的话跟着画晚到：登记了的每一段都有话，一句不超过三十个字，谁说的都有脸，二选一恰好两样', () => {
  const ids = MAPLE.out.talks.map((t) => t.id), faces = new Set(MAPLE.folk.concat(MAPLE.master).map((f) => f.name).concat('', G.Story.HER, G.Story.HIM));
  assert.deepEqual(Object.keys(L.talks).sort(), [...ids].sort());
  const flat = (s, list) => list.flatMap((q) => (typeof q === 'function' ? flat(s, q(s)) : q.lines ? flat(s, q.lines) : [q]));
  for (const t of MAPLE.out.talks) for (const day of [2, 5, 13, 19]) for (const home of [0, 9]) for (const pick of [0, 1]) {
    const s = wide({ day, seen: 4 }); s.tale.home = home;
    const lines = flat(s, L.talks[t.id]);
    assert.ok(lines.length >= 2, `${t.id} 没话说`);
    for (const l of lines) {
      if (l.ask) { assert.ok(l.opts.length === 2 && l.opts.every((o) => o.length <= 8) && !ids.includes(l.ask), `${t.id}：${l.ask}`); me(s).said[l.ask] = pick; continue; }
      assert.ok(Array.isArray(l) && faces.has(l[0]) && l[1].length > 0 && l[1].length <= 30, `${t.id}：${l}`);
    }
  }
});

// ---------- 鱼、菜、景 ----------

test('白鱼白天就有；鳜鱼、黄鳝天黑以后才出来；六道菜的料都弄得到', () => {
  const s = wide({ clock: 13 }), kinds = () => new Set(G.fish.map((f) => f.sp));
  run(3);
  assert.deepEqual([kinds().has('whitefish'), kinds().has('mandarin'), kinds().has('riceeel')], [true, false, false]);
  s.clock = 18.6;
  run(40);
  assert.ok(kinds().has('mandarin') && kinds().has('riceeel'), [...kinds()].join());
  for (const id of Object.keys(MAPLE.food.recipes)) {
    for (const it of Object.keys(G.RECIPES[id].needs)) {
      const easy = G.FISH[it] || MAPLE.goods[it] || O.yields(s, 'maple', it) || ['rice', 'soy'].includes(it);      // 米和酱油自家就有
      assert.ok(easy, `${id} 要的 ${it} 没处弄`);
    }
    assert.ok(G.RECIPES[id].name.length <= 6);
  }
});

test('八处景：每一处都看得着；下雨才有的隔天就有；看全了送格子窗', () => {
  const s = wide({ day: 9, seen: 4, clock: 13 });
  me(s).bag.mplamps = 1;
  const look = () => { for (const q of MAPLE.out.sights) { put(...q.at); O.update(1 / 30, s); } };
  look();
  assert.deepEqual(Object.keys(me(s).seen).sort(), ['mparch', 'mpbell', 'mppond', 'mpumbs']);
  D.it.flock.slice(0, 3).forEach((d, i) => { d.x = 6.4 + i * 0.6; d.y = 32.6 + (i % 2) * 0.7; });
  look();
  assert.ok(me(s).seen.mpflock, '桥上走着三只');
  s.clock = 20; look();
  assert.ok(me(s).seen.mpmoon && me(s).seen.mpeight);
  again(s, 1); look();
  assert.ok(me(s).seen.mprain);
  assert.equal(Object.keys(me(s).seen).length, MAPLE.out.sights.length);
  assert.equal(s.home.own.mpwindow, 1);
});

test('老存档读进来不缺东西；赶到一半回了村，存了再读，手上的一样不少', () => {
  const s = begin({ open: ['duck'] });
  const old = JSON.parse(JSON.stringify(s)); delete old.towns.maple;
  G.Town.back();
  const got = G.normalize ? G.normalize(old) : old;
  if (G.normalize) assert.ok(got.towns.maple && got.towns.maple.bag && got.towns.maple.open);
  s.clock = 13; G.Town.go('maple'); s.clock = 13; put(7, 31);
  until(() => D.home(s) >= 2, 60, WAYS.慢慢赶);
  const eggs = G.Town.have(s, 'duckegg');
  G.Town.back();
  const copy = JSON.parse(JSON.stringify(s));
  G.Sim.init(copy);
  assert.equal(G.Town.have(copy, 'duckegg'), eggs);
  assert.ok(copy.towns.maple.bag.mpducks >= 2);
  assert.equal(Object.keys(copy.daily.out).filter((k) => k.startsWith('maple:home:')).length >= 2, true);
});

test('老玩家也走得动：楼全满级、金币近百万、阿舟在家、第二十九天', () => {
  const s = grown(29);
  for (const id of Object.keys(s.buildings)) if (G.BUILDINGS[id]) s.buildings[id] = G.BUILDINGS[id].max;
  Object.assign(s, { coins: 940000 }); s.tale.home = 24; s.towns.sand.been = 9;
  for (const a of G.Side.ARCS) if (a.id !== 'maple') for (const q of a.steps) s.side.seen[q.id] = 1;
  const r = G.map.restaurant;
  G.player.x = (r.ox + 5) * T; G.player.y = (r.oy + r.h + 1) * T; s.clock = 9; s.open = false;
  assert.equal(G.Side.due(s), 'maple1');
  assert.ok(G.Lore.scene('maple1', s).some((l) => l.who === '阿舟'), '他在家，这一段他也在');
  G.Side.play('maple1');
  assert.equal(G.Town.why(s, 'maple'), '');
  const { trips, stuck } = roam('maple', s, 3, { lamps: () => L.count(s) });
  assert.equal(stuck, '');
  assert.equal(trips[0][0], '去伞铺还伞');
});

test('大按钮叫去哪儿就去哪儿，十三趟走到头：三片都开了，话说完了，鸭子齐过几回；夜里敲过钟、数过渔火，景看全了', () => {
  const s = grown(7);
  s.side.seen.maple1 = 24; s.known.squirrel_grouper = 1;
  let trips = [];
  for (let i = 0; i < 13; i++) {
    const r = roam('maple', s, 1, { lamps: () => L.count(s) });
    assert.equal(r.stuck, '', `第 ${i + 1} 趟卡在「${r.stuck}」：${r.trips[0].join('、')}`);
    trips = trips.concat(r.trips);
    // 当天傍晚再去一趟，天黑了接着听它的
    s.day--; s.clock = 17.6; assert.equal(G.Town.go('maple'), true); put(21, 13); run(0.1); s.clock = 19.2; run(12);      // 天黑以前先上桥站一站；天黑了，夜里的鱼过一会儿才出来
    const off = G.bus.on('ui:open', (e) => { if (e.panel === 'lamps') L.count(s); });
    for (let k = 0; k < 12; k++) {
      const g = G.Sim.guide();
      if (!g || (g.obj && g.obj.act === 'cart') || /白鱼|口味|市集/.test(g.label)) break;
      if (g.fish) { G.addItem(s, g.fish.sp, 1); continue; }
      const at = g.obj ? G.Map.standTile(G.map, g.obj, G.player.x, G.player.y) : { x: Math.floor(g.x / T), y: Math.floor(g.y / T) };
      put(at.x, at.y);
      G.Sim.navigate(g);
      for (let t = 0; t < 25 && (!t || G.player.intent || O.work); t += 1 / 30) G.Sim.update(1 / 30);
    }
    G.bus.off('ui:open', off);
    for (const q of MAPLE.out.sights) { put(...q.at); O.update(1 / 30, s); }
    G.Town.back(); s.day++; s.daily = G.newDaily(s.day);
  }
  assert.deepEqual(Object.keys(me(s).open).sort(), AREAS.slice().sort());
  assert.ok(G.Side.done(s, 'maple'), '一把伞讲完了');
  const rest = MAPLE.out.talks.filter((t) => !me(s).said[t.id]).map((t) => t.id);
  assert.deepEqual(rest, [], '没说完的话');
  assert.ok(me(s).bag.mpfull >= D.TRUST);
  assert.equal(Object.keys(me(s).seen).length, MAPLE.out.sights.length, Object.keys(me(s).seen).join());
  const first = trips.slice(0, 5).map((t) => new Set(t.map((x) => x.replace(/ ?\d+\/\d+/, ''))));
  for (let i = 1; i < 5; i++) assert.ok([...first[i]].some((x) => !first.slice(0, i).some((q) => q.has(x))), `第 ${i + 1} 趟没有新鲜的：${[...first[i]].join('、')}`);
});
