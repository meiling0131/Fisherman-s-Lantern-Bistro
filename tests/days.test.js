'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers.js');

const D = G.Days, L = G.DayLore, TILE = G.TILE;
const BOOK = { events: L.EVENTS, jobs: L.JOBS, cast: L.CAST };      // 真的剧本先收起来，测完放回去
const CAST = { doubao: { name: '豆包', look: { skin: 1, hair: 0, style: 'twin' }, small: true }, sanniang: { name: '柳三娘', look: { skin: 0, hair: 1, style: 'bun' } } };

/** 一件假的新鲜事；o 盖过默认的。 */
const make = (o) => Object.assign({
  id: 'fake', day: 2, title: '捡柿子', icon: 'persimmon', who: 'doubao', at: 0, until: 11, post: 'home',
  talk: [['豆包', '树上掉柿子啦'], ['', '豆包咽了口口水']],
  task: { kind: 'gather', prop: 'persimmon', goal: 3, spots: 'home', mode: 'still' },
  done: [['豆包', '真多']], late: [['豆包', '掉光啦']],
  gift: { coins: 31, lot: 1, wood: 4 },
}, o);

/** 第几天早上推开门，新鲜事是 list 里的。 */
function world(list, o) {
  const p = Object.assign({ day: 2, clock: 6, out: true }, o), s = fresh(p.seed || 7);
  L.EVENTS = [].concat(list); L.JOBS = p.jobs || []; L.CAST = CAST;
  D.show = p.show || null; D.play = p.play || null;
  s.day = p.day; s.tale.from = 1; s.tale.read = 1;
  s.daily = G.newDaily(s.day);
  s.daily.fired = { am: 1, pm: 1, cat: 1, fair: 1, lunch: 1, dinner: 1 };      // 鱼汛、馋猫都先不来
  s.clock = p.clock;
  if (p.with) p.with(s);
  D.morning(s);
  G.Sim.init(s);
  G.Home.reset();
  const at = G.map.spots.home;
  if (p.out) G.Actor.place(G.player, at.x, at.y);
  return s;
}
test.afterEach(() => { L.EVENTS = BOOK.events; L.JOBS = BOOK.jobs; L.CAST = BOOK.cast; D.show = D.play = null; });

const go = (sec, dt = 1 / 30) => { for (let t = 0; t < sec - 1e-9; t += dt) G.Sim.update(dt); };
const until = (ok, max = 30) => { for (let t = 0; t < max; t += 1 / 30) { if (ok()) return true; G.Sim.update(1 / 30); } return ok(); };
const ev = (s) => s.daily.event;
const put = (x, y) => { G.Actor.stop(G.player); G.player.x = x; G.player.y = y; G.player.intent = null; };
/** 走到头一样东西跟前。 */
const visit = (ok = () => true) => { const it = D.props.find((q) => q.st !== 'got' && ok(q)); if (it) put(it.x, it.y); return it; };

// ---------- 今天是哪一件 ----------

test('按节气的天数排：第 1 天、第 24 天没有，别的一天一件', () => {
  const list = [2, 3, 23, 24, 25, 30].map((day) => make({ id: 'd' + day, day }));
  const who = (day) => { const s = world(list, { day }), e = D.today(s); return e && e.id; };
  assert.equal(who(1), null);
  assert.equal(who(2), 'd2');
  assert.equal(who(3), 'd3');
  assert.equal(who(24), null, '阿舟回来那天不放新鲜事');
  assert.equal(who(30), 'd30');
  const s = world(list, { day: 5, with: (q) => { q.tale.from = 4; } });
  assert.equal(D.today(s).id, 'd2', '从寒露那天数起');
});

test('故事还没开始、头一天：什么都不写进存档', () => {
  const s = world([make({ day: 1 })], { day: 1 });
  go(3);
  assert.deepEqual(ev(s), G.newDaily(1).event);
  assert.equal(D.card(s), null);
});

// ---------- 开头、做、收尾 ----------

test('推门出去有人等着，说完就开始；走近就拿到；做成了给礼', () => {
  const log = record('day:go', 'day:got', 'day:done'), heard = [];
  const s = world([make()], { show: (lines, done) => { const c = D.script(G.state, lines); for (let l; (l = c.next());) heard.push(l.text); done(); } });
  const log2 = record('day:go', 'day:got', 'day:done');
  assert.equal(ev(s).st, '');
  assert.match(D.card(s).text, /豆包/);
  assert.ok(D.folk && D.folk.name === '豆包', '人站在门口');
  assert.ok(until(() => ev(s).st === 'on', 4), '一会儿就开口');
  assert.deepEqual(heard, ['树上掉柿子啦', '豆包咽了口口水']);
  assert.ok(D.props.length >= 3);
  const coins = s.coins, lots = s.lots, wood = s.wood;
  for (let i = 0; i < 3; i++) { assert.ok(visit()); go(0.1); }
  assert.equal(ev(s).n, 3);
  assert.ok(until(() => ev(s).st === 'done', 6));
  assert.equal(heard.at(-1), '真多');
  assert.equal(s.coins, coins + 31);
  assert.equal(s.lots, lots + 1);
  assert.equal(s.wood, wood + 4);
  assert.equal(s.days.seen.fake, 1);
  assert.deepEqual(log2.map((e) => e.evt), ['day:go', 'day:got', 'day:got', 'day:got', 'day:done']);
  assert.equal(log.length, 0, 'fresh 会清掉旧的订阅');
  assert.equal(D.card(s), null, '做完了横幅收起来');
});

test('过了钟点算没赶上：给一半的礼，签照给；没动手也一样', () => {
  const heard = [];
  const s = world([make({ until: 6.5 })], { show: (lines, done) => { const c = D.script(G.state, lines); for (let l; (l = c.next());) heard.push(l.text); done(); } });
  const coins = s.coins, log = record('day:late');
  assert.ok(until(() => ev(s).st === 'late', 40));
  assert.equal(heard.at(-1), '掉光啦');
  assert.equal(s.coins, coins + 15, '金币取整');
  assert.equal(s.wood, 2);
  assert.equal(s.lots, 1);
  assert.equal(s.days.seen.fake, 2);
  assert.equal(log.length, 1);
});

test('没轮上收尾就睡了：夜里照样把礼结清', () => {
  const s = world([make({ until: 23 })]);
  assert.ok(until(() => ev(s).st === 'on', 4));
  G.Sim.sleep();
  assert.equal(s.days.seen.fake, 2);
  assert.equal(s.lots, 1);
  const s2 = world([make({ until: 23 })]);
  assert.ok(until(() => ev(s2).st === 'on', 4));
  for (let i = 0; i < 3; i++) { visit(); go(0.05); }
  if (ev(s2).st === 'on') G.Sim.sleep();
  assert.equal(s2.days.seen.fake, 1, '做够了的算做成');
});

test('读档接着做：做了几个、第几步都还在，手上的数不变', () => {
  const s = world([make()]);
  assert.ok(until(() => ev(s).st === 'on', 4));
  visit(); go(0.1);
  assert.equal(ev(s).n, 1);
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(back); G.Home.reset();
  assert.equal(back.daily.event.n, 1);
  assert.equal(back.daily.event.st, 'on');
  assert.ok(D.props.length >= 2);
  for (let i = 0; i < 2; i++) { visit(); go(0.1); }
  assert.ok(until(() => ev(back).st === 'done', 6));
});

test('横幅：每个阶段都问得出来，写着标题、几比几、还剩多久', () => {
  const s = world([make()]);
  assert.ok(until(() => ev(s).st === 'on', 4));
  const c = D.card(s);
  assert.deepEqual([c.title, c.n, c.goal], ['捡柿子', 0, 3]);
  assert.match(c.tip, /3个柿子/);
  assert.match(c.left, /小时/);
  ev(s).step = 1;
  assert.ok(D.card(s), '做够了、还没来说话的那一会儿也问得出来');
  s.clock = 11.2;
  assert.equal(D.card(s), null, '过了钟点就收起来');
});

// ---------- 话 ----------

test('剧本：二选一记下来，跟着选的走，函数当场算', () => {
  const s = world([]);
  const lines = [['豆包', '要哪个'], L.ask('which', '大的', '小的'), L.if0([['豆包', '贪心'], (q) => ['豆包', '第' + q.day + '天']]), L.if1([['豆包', '客气']]), (q) => [['', '甲'], ['', '乙']], L.if1([['', '又是小的']], 'which')];
  const run = (i) => { const c = D.script(s, lines), out = []; for (let l; (l = c.next());) { if (l.ask) c.choose(i); else out.push(l.text); } return out; };
  assert.deepEqual(run(0), ['要哪个', '贪心', '第2天', '甲', '乙']);
  assert.equal(s.days.pick.which, 0);
  assert.deepEqual(run(1), ['要哪个', '客气', '甲', '乙', '又是小的']);
  assert.equal(s.days.pick.which, 1);
});

// ---------- 不打架 ----------

test('没人理它的时候，别处的运气不变', () => {
  const roll = (list) => { const s = world(list, { seed: 11 }); go(20); assert.ok(s); return [G.random(), G.random()]; };
  assert.deepEqual(roll([make()]), roll([]));
});

test('店里有客人要招呼：不开口、不指路，横幅收着', () => {
  const s = world([make({ at: 8 })], { clock: 7.9, with: (q) => { q.inv.crucian = 9; q.inv.shrimp = 9; } });
  G.Restaurant.setOpen(s, true);
  G.Actor.place(G.player, 24, 18);
  const c = G.Restaurant.spawn('traveler', {});
  go(6);
  assert.ok(s.clock > 8 && G.Sim.hosting());
  assert.equal(ev(s).st, '');
  assert.equal(D.guide(s), null);
  G.Restaurant.clear(s); G.Restaurant.init(G.map, s); G.Restaurant.setOpen(s, false);
  assert.ok(c);
  assert.ok(until(() => ev(s).st === 'on', 20), '客人走了就来说');
});
