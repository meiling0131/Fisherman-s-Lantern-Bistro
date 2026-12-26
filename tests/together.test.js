'use strict';
// 和阿舟一起出门、一起过节：约不约得到、一趟走哪几处、说过的不重样、等天黑、骑着滑着他在哪儿，过节挑哪一样，心里甜的那天小费多半成。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, grown } = require('./helpers');
require('../js/ui/togetherlore.js');      // 话是晚到的那一份：不碰 DOM，直接装上

const T = G.Together, TILE = G.TILE, TOWNS = Object.keys(T.TRIPS), HOME = 30, OFF = 34, WORK = 35;      // 第 30 天回来：第 31、34 天歇着，第 35 天上学

/** 他回来了的一局，第 day 天 clock 点，路都通、外头每一片都开了，别的支线都讲完了。 */
function begin(day = OFF, clock = 8, o = {}) {
  const s = grown(day);
  Object.assign(s.buildings, { road: 3, dock: 1 });
  s.tale.from = 7; s.tale.home = o.home == null ? HOME : o.home;
  for (const a of G.Side.ARCS) for (const q of a.steps) s.side.seen[q.id] = 24;
  for (const id of G.Town.IDS) if (G.TOWNS[id].out.sights.length) {
    s.towns[id].been = 1;
    if (!o.shut) for (const a of Object.keys(G.TOWNS[id].out.areas)) s.towns[id].open[a] = 1;
  }
  s.towns.maple.bag.mplamps = 1; s.towns.grove.said.son = 1;
  s.daily = G.newDaily(day); s.daily.weather = '晴天';
  s.open = false; s.clock = clock;
  G.customers.length = 0;
  return s;
}
const spot = (q) => ({ x: q.at[0] * TILE + 8, y: q.at[1] * TILE + 8 });
const run = (secs) => { for (let t = 0; t < secs; t += 1 / 30) G.Sim.update(1 / 30); };
/** 把说话那一层换成记下来：log 里是每一段的话，说完马上往下走。 */
function hear(fn) {
  const was = G.Days.show, log = [];
  G.Days.show = (lines, done) => { const c = G.Days.script(G.state, lines), out = []; for (let l; (l = c.next());) if (l.ask) c.choose(0); else out.push(l); log.push(out); done(); };
  try { return fn(log); } finally { G.Days.show = was; }
}
/** 照着大按钮走完这一趟：每一处放到跟前，等他过来说完。返回大按钮上写过什么。 */
function tour(s, id) {
  const said = [];
  T.lead = id;
  assert.equal(G.Town.go(id), true, `${id}：${G.Town.why(s, id)}`);
  assert.ok(G.Town.mate, `${id}：他没跟来`);
  for (let i = 0; i < 12 && T.out && !T.out.over; i++) {
    const g = G.Town.guide();
    if (g.obj && g.obj.act === 'cart') break;
    said.push(g.label);
    if (g.obj && g.obj.act === 'slope') { G.Outing.slide(g.obj.id); for (let k = 0; k < 40 && G.Outing.run; k++) run(1); continue; }
    if (g.obj && g.obj.act === 'mount') { G.map.objects = G.map.objects.filter((o) => o !== g.obj); G.Outing.reset(); continue; }      // 骑不骑都行，这儿走着去
    G.Actor.place(G.player, Math.floor(g.x / TILE), Math.floor(g.y / TILE));
    if (g.go) g.go();
    run(7);
  }
  return said;
}

// ---------- 约他 ----------

test('他没回来以前：不问、不跟、单子上一处也没有，什么都不漏', () => {
  const s = begin(OFF, 8, { home: 0 });
  assert.deepEqual([T.ask(s), T.free(s), T.ways(s).length, T.festival(s)], ['', false, 0, null]);
  for (const id of TOWNS) assert.equal(T.along(s, id), false, id);
});

test('放假的早上问一声，一天一回；上学的日子不问，写明白他在哪儿', () => {
  const s = begin();
  assert.equal(T.ask(s), 'trip');
  T.asked(s);
  assert.equal(T.ask(s), '', '问过了');
  assert.equal(T.free(s), true, '不问了，照样约得到');
  const w = begin(WORK);
  assert.deepEqual([T.ask(w), T.free(w)], ['', false]);
  assert.match(T.why(w), /学里/);
  w.clock = 17.5;
  assert.deepEqual([T.free(w), T.why(w)], [true, ''], '傍晚下了学');
});

test('店里有客人要招呼、开着门的时候不问；过了十一点不催', () => {
  const s = begin();
  s.open = true;
  assert.equal(T.ask(s), '');
  s.open = false; s.clock = 11.2;
  assert.equal(T.ask(s), '');
  s.clock = 8; G.customers.push({ state: 'wait' });
  assert.equal(T.ask(s), '');
  G.customers.length = 0;
});

test('说好了下午去的：过了午市再提一回，去了就不提了；晚上不提', () => {
  const s = begin();
  T.asked(s); T.promise(s, 'snow');
  assert.equal(T.ask(s), '');
  s.clock = 14.2;
  assert.equal(T.ask(s), 'plan');
  assert.equal(s.daily.together.plan, 'snow');
  T.lead = 'snow'; G.Town.go('snow'); G.Town.back(); s.clock = 15.5;
  assert.equal(T.ask(s), '');
  const n = begin(); T.promise(n, 'snow'); n.clock = 20;
  assert.equal(T.ask(n), '');
});

test('今天的新鲜事里有他（学堂开学）：办完了才约得到', () => {
  const s = begin(31, 7), today = G.Days.today;
  try {
    G.Days.today = () => ({ id: 'school', who: 'erniu', task: { who: ['azhou', 'doubao'] } });
    s.daily.event.id = 'school'; s.daily.event.st = 'on';
    assert.deepEqual([T.ask(s), T.free(s)], ['', false]);
    assert.match(T.why(s), /老树/);
    s.daily.event.st = 'done';
    assert.deepEqual([T.ask(s), T.free(s), T.why(s)], ['trip', true, '']);
    s.daily.event.st = 'late';
    assert.equal(T.free(s), true);
  } finally { G.Days.today = today; }
});

test('头一回的话：他回来的第二天是一套；老存档早回来了的，下一个放假的早上另有一套；只说一回', () => {
  const s = begin(31);
  assert.equal(T.first(s), 'next');
  T.asked(s);
  assert.equal(T.first(s), '');
  assert.equal(T.first(begin(OFF)), 'later');
  for (const k of ['next', 'later']) assert.ok(T.words.first[k].length >= 5, k);
});

test('谁跟着去：放假整天都跟，上学的日子傍晚五点以后；京城远，他告了假，一直跟着；竹溪的故事没讲完也一样', () => {
  for (const id of TOWNS) {
    assert.equal(G.TOWNS[id].mate(begin(OFF, 9)), true, `${id} 放假`);
    if (id !== 'capital') assert.equal(G.TOWNS[id].mate(begin(WORK, 10)), false, `${id} 上学`);
    assert.equal(G.TOWNS[id].mate(begin(WORK, 17)), true, `${id} 下了学`);
    assert.ok(G.TOWNS[id].mateSays(begin()).length >= 3, `${id} 点他有话说`);
  }
  const s = begin(WORK, 10);
  delete s.side.seen.grove4;
  assert.deepEqual([G.TOWNS.grove.mate(s), G.TOWNS.capital.mate(s)], [true, true]);
});

// ---------- 单子 ----------

test('单子：去得了的几处都在，写着这一趟看什么、上回是哪天、来回赶不赶得上开门', () => {
  const s = begin(OFF, 7), list = T.ways(s);
  assert.deepEqual(list.map((q) => q.id).sort(), TOWNS.slice().sort());
  for (const q of list) {
    assert.deepEqual([q.stops.length, q.last, q.n], [3, 0, 0], q.id);
    assert.ok(q.stops.every((p) => p.name && !p.done && !p.lack), q.id);
    assert.ok(q.when.text.length >= 6 && q.when.text.length <= 20, q.when.text);
  }
  assert.match(list.find((q) => q.id === 'sand').when.text, /赶得上 11 点/);
  s.clock = 9;
  assert.ok(list.length && T.ways(s).find((q) => q.id === 'capital').when.later, '京城远，九点才出门，十一点赶不回来：说好下午去');
  s.together.days.sand = 31; s.together.trips.sand = 1;
  const sand = T.ways(s).find((q) => q.id === 'sand');
  assert.deepEqual([sand.last, sand.n], [31, 1]);
  assert.notDeepEqual(sand.stops.map((p) => p.name), list.find((q) => q.id === 'sand').stops.map((p) => p.name), '第二趟换了三处');
});

test('没开路的写还差什么；头一趟最多差一处', () => {
  const s = begin(OFF, 7, { shut: true });
  for (const q of T.ways(s)) {
    const lacks = q.stops.filter((p) => p.lack);
    assert.equal(lacks.length, ['sand', 'grove'].includes(q.id) ? 1 : 0, `${q.id}：${lacks.map((p) => p.lack)}`);
    assert.equal(q.casual, false, `${q.id}：前头两处先走着`);
  }
  s.together.trips = Object.fromEntries(TOWNS.map((id) => [id, 1]));
  for (const id of TOWNS) for (const p of T.plan(s, id, true).stops.filter((q) => q.lack)) assert.ok(p.lack.length > 4 && p.lack.length <= 24, `${id}：${p.lack}`);
});

test('每一处都站得住人，边上站得下他，走得到', () => {
  const s = begin();
  for (const id of TOWNS) {
    s.clock = 20;
    G.Town.go(id); G.Outing.relay(s);
    const start = G.map.spots.start;
    for (const n of [0, 1, 2]) {
      s.together.trips[id] = n;
      for (const p of T.plan(s, id).stops) {
        const [x, y] = p.at, by = T.beside(p);
        assert.ok(G.Map.walkable(G.map, x, y), `${id} ${p.name} 站不住`);
        assert.ok(G.Map.walkable(G.map, by.x, by.y) && Math.abs(by.x - x) + Math.abs(by.y - y) === 1, `${id} ${p.name} 边上没他的地方`);
        assert.ok(G.Path.find(G.map, start.x, start.y, x, y), `${id} ${p.name} 走不到`);
      }
    }
    G.Town.back('night'); s.clock = 8;
  }
});

// ---------- 到了地方 ----------

test('留影的那十处，站得离相册要的那一景够近：三格以内', () => {
  const s = begin(), slots = [];
  for (const id of TOWNS) for (const n of [0, 1]) {
    s.together.trips[id] = n;
    const q = T.plan(s, id, true).stops[2], o = G.TOWNS[id].out.sights.find((v) => v.id === G.ALBUM[q.slot].sight), at = spot(q);
    slots.push(q.slot);
    assert.equal(G.ALBUM[q.slot].town, id, q.slot);
    assert.ok(G.dist(at.x, at.y, o.at[0] * TILE + 8, o.at[1] * TILE + 8) <= 48, `${q.slot} 离「${o.name}」太远`);
  }
  assert.deepEqual(slots.sort(), Object.keys(G.ALBUM).filter((k) => G.ALBUM[k].group === 'out').sort());
});

test('五镇两趟：大按钮一处一处领着走，每处说一段，末一处叫留影；两趟都记下了，话不重样', () => {
  const all = new Set();
  for (const id of TOWNS) for (const n of [0, 1]) hear((log) => {
    const s = begin(OFF, 14.5), done = record('together:done');
    s.together.trips[id] = n;
    const plan = T.plan(s, id), said = tour(s, id);
    assert.equal(log.length, 3, `${id} 第 ${n + 1} 趟说了 ${log.length} 段：${said.join(' / ')}`);
    plan.stops.forEach((p) => assert.ok(said.some((t) => t.includes(p.name) || /天黑|竹筏|雪坡|骑上/.test(t)), `${id}：没领去${p.name}：${said.join(' / ')}`));
    for (const lines of log) {
      const text = lines.map((l) => l.text).join('');
      assert.ok(!all.has(text), text); all.add(text);
      assert.ok(lines.length >= 2 && lines.length <= 6, `${id} ${n} 一段 ${lines.length} 句：${text}`);
      assert.ok(lines.some((l) => l.act), `没有动作：${text}`);
    }
    assert.deepEqual([s.together.trips[id], s.together.half[id], s.together.days[id], s.together.last], [n + 1, undefined, OFF, OFF]);
    const slot = done[0].p.slot;
    assert.deepEqual([done.length, G.ALBUM[slot].town], [1, id]);
    assert.equal(s.daily.together.sweet, 1, '心里甜');
    G.Town.back('night');
  });
  assert.equal(all.size, 30);
});

test('走到了，他走到她边上站好，两个人脸朝一处；说着话世界停着，她走开他接着跟', () => {
  const s = begin(OFF, 8), was = G.Days.show;
  let done = null;
  G.Days.show = (lines, fn) => { G.Sim.paused = true; done = () => { G.Sim.paused = false; fn(); }; };
  try {
    T.lead = 'sand'; G.Town.go('sand');
    const q = T.plan(s, 'sand').stops[0], p = spot(q);
    G.Actor.place(G.player, q.at[0], q.at[1]); run(3);
    assert.ok(done, '开口了');
    const m = G.Town.mate.actor, gap = G.dist(m.x, m.y, p.x, p.y);
    assert.ok(gap > 10 && gap < 20, `站在边上，隔着 ${gap.toFixed(0)}`);
    assert.deepEqual([m.dir, G.player.dir], [q.dir, q.dir]);
    done(); done = null;
    assert.equal(s.together.half.sand, 1);
    G.Sim.steer(1, 0); run(2); G.Sim.steer(0, 0); run(2);
    const far = G.dist(m.x, m.y, G.player.x, G.player.y);
    assert.ok(far > 20 && far < 60, `又跟上来了，隔着 ${far.toFixed(0)}`);
    assert.equal(done, null, '同一处不说第二遍');
  } finally { G.Days.show = was; }
});

test('走了两处就回家：下回接着走，不从头来；说过的不再说', () => {
  hear((log) => {
    const s = begin(OFF, 8), stops = T.plan(s, 'maple').stops;
    T.lead = 'maple'; G.Town.go('maple');
    for (const q of stops.slice(0, 2)) { G.Actor.place(G.player, q.at[0], q.at[1]); run(7); }
    assert.deepEqual([log.length, s.together.half.maple, s.together.trips.maple || 0], [2, 2, 0]);
    G.Town.back('night');
    assert.equal(T.out, null);
    const back = G.deserialize(G.serialize(s));
    assert.equal(back.together.half.maple, 2, '存得下');
    back.daily.together.sweet = 0;
    assert.equal(T.sweet(G.deserialize(G.serialize(back))), true, '说过话、没回到家就关了的：重开以后，这一天照样甜');
    s.clock = 8; T.lead = 'maple'; G.Town.go('maple');
    assert.match(G.Town.guide().label, /桥心/);
    G.Actor.place(G.player, stops[2].at[0], stops[2].at[1]); run(7);
    assert.deepEqual([log.length, s.together.trips.maple], [3, 1]);
  });
});

test('没走单子、自己坐车来的：他跟着，记号照样在，走上去照样说；大按钮先办镇上的正事', () => {
  hear((log) => {
    const s = begin(OFF, 8);
    G.Town.go('snow');
    assert.ok(G.Town.mate && T.out && !T.out.led);
    assert.doesNotMatch(G.Town.guide().label, /阿舟/);
    const q = T.plan(s, 'snow').stops[0];
    G.Actor.place(G.player, q.at[0], q.at[1]); run(7);
    assert.equal(log.length, 1);
  });
});

test('镇上的事和他那几处谁先说：约出来的先走他那几处；只是跟着来的，镇上的事办完了才说；都没有了才回村', () => {
  const town = (led) => {      // 京城的正事都办过了，外头只剩大街上三样小吃没尝
    const s = begin(OFF, 8), m = s.towns.capital;
    Object.assign(m, { been: 4, trade: true, heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 } });
    for (const q of G.TOWNS.capital.out.talks) m.said[q.id] = 1;
    for (const q of G.TOWNS.capital.out.sights) m.seen[q.id] = 1;
    s.known[G.TOWNS.capital.dish] = s.known.capitalburnt = 1;
    if (led) T.lead = 'capital';
    G.Town.go('capital');
    for (const q of G.map.objects) if (G.TOWNS.capital.out.acts[q.act] && q.act !== 'capitalsnack') G.Outing.mark(s, 'went', q.act + (q.id || 0));
    return s;
  };
  const says = () => G.Town.guide().label, fed = (s) => { for (const q of G.map.objects) if (q.act === 'capitalsnack') G.Outing.mark(s, 'went', q.act + (q.id || 0)); };
  let s = town(false);
  assert.equal(says(), '尝小吃 0/3', '跟着来的：镇上的事在前');
  fed(s);
  assert.equal(says(), '和阿舟去大街', '镇上没事了，才领去他那几处，写着是跟谁');
  T.out = null;
  assert.equal(says(), '回村');
  G.Town.back('night');
  s = town(true);
  assert.equal(says(), '和阿舟去大街', '约出来的：先走他那几处');
  T.out.over = true;
  assert.equal(says(), '和阿舟回村');
});

test('夜里才有的那一处：白天到了不硬说，午市过了能坐下等；上午又没人看店的，不叫她干等', () => {
  hear((log) => {
    const s = begin(OFF, 14.5);
    s.together.trips.snow = 1; s.together.half.snow = 2;
    T.lead = 'snow'; G.Town.go('snow');
    const q = T.plan(s, 'snow').stops[2];
    assert.equal(q.wait, true);
    assert.equal(T.guide(s).label, '和阿舟去山顶 · 等天黑');
    G.Actor.place(G.player, q.at[0], q.at[1]); run(7);
    assert.equal(log.length, 0, '天还亮着');
    G.Town.guide().go(); run(7);
    assert.ok(s.clock >= 19 && log.length === 1, `等到 ${s.clock}`);
    G.Town.back('night');
    const m = begin(OFF, 8);
    m.together.trips.snow = 1; m.together.half.snow = 2; m.residents = [];
    T.lead = 'snow'; G.Town.go('snow');
    assert.doesNotMatch(G.Town.guide().label, /天黑/);
  });
});

test('两趟都走完了：以后每回还有一段随口的话，一段一段轮，也叫留影；第二趟卡在没开路上的，也有得说', () => {
  for (const id of TOWNS) hear((log) => {
    const texts = new Set(), n = T.words.idle[id].filter((q) => !q.spare).length;
    assert.ok(n >= 4, `${id} 只备了 ${n} 段`);
    const s = begin(OFF, 14.5), done = record('together:done');
    s.together.trips[id] = 2;
    for (let i = 0; i < n; i++) {
      s.clock = i % 2 ? 19.2 : 14.5; s.daily.together = T.daily();
      tour(s, id); G.Town.back('night');
    }
    log.forEach((l) => texts.add(l.map((q) => q.text).join('')));
    assert.deepEqual([log.length, texts.size, done.length], [n, n, n], id);
    assert.ok(done.every((e) => e.p.slot && e.p.casual), id);
    assert.equal(s.together.trips[id], 2);
  });
  hear((log) => {
    const s = begin(OFF, 8, { shut: true });
    s.together.trips.sand = 1;
    tour(s, 'sand');
    assert.deepEqual([log.length, s.together.trips.sand, s.together.half.sand], [1, 1, undefined], '没开路的那一趟还等着');
    G.Town.back('night');
  });
});

// ---------- 骑着、滑着 ----------

test('骑骆驼、坐雪橇、坐船、撑竹筏：他都在她身后；下来了站在走得到的地方', () => {
  for (const id of ['sand', 'snow', 'maple']) {
    const s = begin(OFF, 8);
    G.Town.go(id);
    const o = G.map.objects.find((q) => q.act === 'mount');
    G.Actor.place(G.player, o.stands[0].x, o.stands[0].y); run(0.5);
    G.Outing.use(o); run(0.2);
    assert.ok(G.Outing.ride && G.Town.mate.aboard, `${id}：没坐上`);
    assert.equal(G.Sim.tap(G.Town.mate.actor.x, G.Town.mate.actor.y - 8) === 'chat' && !G.Town.mate.aboard, false);
    G.Outing.near().mod.act(); run(0.3);
    const a = G.Town.mate.actor, t = G.Actor.tileOf(a);
    assert.equal(G.Town.mate.aboard, false);
    assert.ok(G.Map.walkable(G.map, t.x, t.y), `${id} 站进了 ${t.x},${t.y}`);
  }
});

test('滑坡：他跟在后头滑下来，到底了还在边上；竹筏是同一张', () => {
  for (const [id, slope, shared] of [['sand', 'hum', false], ['snow', 'piste', false], ['grove', 'raft', true]]) {
    const s = begin(OFF, 8), p = G.player;
    G.Town.go(id);
    const L = G.Outing.trail(slope), a = L.at(0), m = G.Town.mate.actor;
    p.x = a.x; p.y = a.y; m.x = a.x - 14; m.y = a.y;
    G.Outing.slide(slope);
    let far = 0, on = 0;
    for (let i = 0; i < 1800 && G.Outing.run; i++) { G.Sim.update(1 / 30); if (G.Outing.run && G.Outing.run.s > 120) { far = Math.max(far, G.dist(m.x, m.y, p.x, p.y)); on++; } }
    assert.ok(on > 20 && far < (shared ? 24 : 90), `${id} 隔着 ${far.toFixed(0)}`);
    run(7);
    const t = G.Actor.tileOf(m);
    assert.ok(G.dist(m.x, m.y, p.x, p.y) < 70 && G.Map.walkable(G.map, t.x, t.y), `${id} 到底了 ${t.x},${t.y}`);
  }
});

// ---------- 过节 ----------

const FESTS = { solstice: 36, eve: 38, newyear: 39, lantern: 40, qingming: 43, dragon: 47, seven: 51, moon: 54 };

test('八个节都约得到：关着门的时候挑，一天挑一样；夜里的收了摊才挑得了', () => {
  for (const id of Object.keys(FESTS)) {
    const s = begin(FESTS[id], 8), f = T.festival(s);
    assert.deepEqual([f.id, f.slot, f.list.length], [id, 'fest_' + id, 3]);
    assert.deepEqual(f.list.map((q) => q.id), Object.keys(G.ALBUM[f.slot].themes));
    const day = f.list.filter((q) => q.ok).length;
    s.clock = 22.2;
    const night = T.festival(s).list.filter((q) => q.ok).length;
    assert.ok(day + night >= 3 && f.list.every((q) => q.ok || q.when), `${id} 白天 ${day} 样，夜里 ${night} 样`);
    s.clock = day ? 8 : 22.2;
    assert.equal(T.ask(s), 'fest', id);
    const pick = T.festival(s).list.find((q) => q.ok).id;
    assert.equal(T.choose(s, pick), true);
    assert.deepEqual([T.choose(s, pick), T.festival(s).today, s.together.fests[id][pick], s.daily.together.sweet], [false, pick, FESTS[id], 1]);
    assert.notEqual(T.ask(s), 'fest', '过了就不再提');
    const next = begin(FESTS[id] + 24, 8);
    next.together.fests = s.together.fests;
    assert.deepEqual(T.festival(next).list.filter((q) => q.done).map((q) => q.id), [pick], '明年打着勾');
    assert.equal(T.festival(next).today, '');
  }
});

test('过节不跟营业撞：开着门、店里有人、十一点以后五点以前以外的时辰都不提；他回来那天不算', () => {
  const s = begin(FESTS.solstice, 8);
  s.open = true; assert.notEqual(T.ask(s), 'fest');
  s.open = false; s.clock = 17.2; assert.notEqual(T.ask(s), 'fest');
  s.clock = 14.5; assert.equal(T.ask(s), 'fest');
  assert.equal(T.festival(begin(FESTS.moon, 23, { home: FESTS.moon })), null);
  assert.equal(T.festival(begin(OFF)), null, '不过节');
});

// ---------- 心里甜 ----------

test('一起出过门、过过节的那天心里甜：晚市的小费多半成，午市不算，隔天就没了', () => {
  const s = begin();
  assert.equal(T.tip(s, 100), 100);
  T.sweeten(s);
  s.clock = 18;
  assert.deepEqual([T.tip(s, 100), T.tip(s, 6), T.tip(s, 0)], [105, 7, 0]);
  s.clock = 12;
  assert.equal(T.tip(s, 100), 100);
  s.daily = G.newDaily(s.day + 1); s.clock = 18;
  assert.equal(T.tip(s, 100), 100);
});

test('街坊打趣：心里甜的那天，近处的人说一句，一天最多三句，不重样；老周来吃饭也说一句', () => {
  const s = begin(OFF, 15), log = record('together:tease');
  T.tick(5, s);
  assert.equal(log.length, 0);
  T.sweeten(s);
  G.npcs.length = 0;
  for (let i = 0; i < 4; i++) G.npcs.push({ actor: G.Actor.create('resident', G.player.x + 20, G.player.y), res: { id: i + 1, name: '街坊' + i }, inside: false });
  for (let i = 0; i < 900; i++) T.tick(1, s);
  assert.equal(log.length, 3);
  assert.equal(new Set(log.map((e) => e.p.text)).size, 3);
  assert.ok(T.words.tease.length >= 10 && T.words.father.length >= 4);
});

// ---------- 话 ----------

test('每一处、每一样都有词：一句不超过 34 字，谁说的都认得；没有重样的句子', () => {
  const faces = new Set(['', '阿渔', '阿舟', '老周']), seen = new Map(), W = T.words;
  const s = begin();
  s.towns.sand.been = 1;
  const walk = (list, at) => list.reduce((n, l) => {
    if (typeof l === 'function') return n + walk(l(s), at);
    const q = Array.isArray(l) ? { who: l[0], text: l[1] } : l;
    if (q.hand) { assert.ok(q.text.length <= 14, `${at}：${q.text}`); return n; }
    assert.ok(faces.has(q.who), `${at}：${q.who}`);
    assert.ok(!q.pose || ['side', 'hand', 'lean', 'look', 'cheer', 'cat'].includes(q.pose), `${at}：${q.pose}`);
    assert.ok(q.text.length <= 34, `${at}：${q.text}（${q.text.length}）`);
    assert.ok(!seen.has(q.text) || q.text.length < 8, `${at} 和 ${seen.get(q.text)} 重了：${q.text}`);
    seen.set(q.text, at);
    return n + 1;
  }, 0);
  for (const id of TOWNS) {
    T.TRIPS[id].forEach((trip, n) => trip.forEach((key) => { const k = walk(T.words.stops[id][key], `${id} ${n} ${key}`); assert.ok(k >= 2 && k <= 6, `${id} ${key} ${k} 句`); }));
    W.idle[id].forEach((q, i) => { const k = walk(q.lines, `${id} 随口 ${i}`); assert.ok(k >= 2 && k <= 5, `${id} 随口 ${i} ${k} 句`); });
  }
  for (const id of Object.keys(FESTS)) {
    let hands = 0;
    for (const th of Object.keys(G.ALBUM['fest_' + id].themes)) {
      const lines = W.fests[id][th], k = walk(lines, `${id} ${th}`);
      assert.ok(k >= 6 && k <= 12, `${id} ${th} ${k} 句`);
      if (lines.some((l) => l.hand)) hands++;
    }
    assert.ok(hands >= 1, `${id} 没有手上的事`);
    walk(W.hail[id], `${id} 约`);
  }
  walk(W.first.next, '头一回'); walk(W.first.later, '头一回·老存档');
  for (const t of [...W.tease, ...W.father, ...W.open]) assert.ok(t.length <= 34, t);
});

test('他回来满一年以后，话里的「去年」改口叫「那年」：同一个节过第二回，话还说得通', () => {
  const s = begin(), W = T.words, all = [...Object.values(W.hail), ...Object.values(W.fests).flatMap(Object.values)];
  const text = (day) => { s.day = day; return all.map((l) => JSON.stringify(T.tell(s, l))).join() + JSON.stringify(TOWNS.map((id) => T.TRIPS[id].flat().map((key) => T.lines(id, { key })))); };
  assert.match(text(HOME + 24), /去年/);
  const late = text(HOME + 25);
  assert.doesNotMatch(late, /去年/);
  assert.match(late, /那年/);
  assert.doesNotMatch(late, /那那年/, '念着别拗口');
});

test('坏的存档收拾得干净：数不对的、不认得的都去掉，读得回来', () => {
  const s = begin();
  s.together = { trips: { sand: 9, nowhere: 2, snow: 'x' }, half: { sand: 7, maple: -1, snow: 1 }, days: { sand: 'a' }, chat: { sand: -3, snow: [2, 'x', 2, 1] }, fests: { solstice: { lamb: 36, what: 3 }, fake: { a: 1 } }, last: 'q', met: null };
  const m = G.deserialize(JSON.stringify(s)).together;
  assert.deepEqual([m.trips, m.half, m.days, m.chat, m.fests, m.last, m.met], [{ sand: 2 }, { snow: 1 }, {}, { snow: [2, 1] }, { solstice: { lamb: 36 } }, 0, 0]);
  const old = fresh();
  delete old.together; delete old.daily.together;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual([back.together, back.daily.together], [T.blank(), T.daily()]);
  assert.ok(G.isBlank(back));
});
