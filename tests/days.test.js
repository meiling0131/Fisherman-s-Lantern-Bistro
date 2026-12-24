'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers.js');

const D = G.Days, L = G.DayLore, TILE = G.TILE;
const BOOK = { events: L.EVENTS, jobs: L.JOBS, cast: L.CAST };      // 真的剧本先收起来，测完放回去
const CAST = {
  doubao: { name: '豆包', look: { skin: 1, hair: 0, style: 'twin' }, small: true }, erniu: { name: '二妞', look: { skin: 1, hair: 1, style: 'twin' }, small: true },
  sanniang: { name: '柳三娘', look: { skin: 0, hair: 1, style: 'bun' } }, ajin: { name: '阿锦', look: { skin: 0, hair: 1, style: 'long' } }, qin: { name: '秦羊倌', look: { skin: 2, hair: 1, style: 'short' } },
  azhou: { name: '阿舟' }, ayu: { name: '阿渔' },
};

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
  L.EVENTS = [].concat(list); L.JOBS = p.jobs || []; L.CAST = p.cast || CAST;
  D.show = p.show || null; D.play = p.play || null;
  s.day = p.day; s.tale.from = 1; s.tale.read = 1;
  s.daily = G.newDaily(s.day);
  s.daily.fired = { am: 1, pm: 1, cat: 1, fair: 1, lunch: 1, dinner: 1, lunchShut: 1, dinnerShut: 1 };      // 鱼汛、馋猫都先不来，午市晚市也不自己开门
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

/** 任务做满了，那段收尾还没轮上说。 */
function filled(event) {
  const said = heard(), s = world([make(Object.assign({ until: 23 }, event))], { show: D.show });
  assert.ok(until(() => ev(s).st === 'on', 4));
  Object.assign(ev(s), { step: 9, n: 1 });
  said.length = 0;
  return { s, said };
}

test('做成了、话还没说上就上床：先把那一段听完，再睡；礼当面给，不会给两遍', () => {
  const { s, said } = filled({ done: [['豆包', '接住啦'], ['', '他把柿子揣进怀里。']] }), done = record('day:done'), end = record('day:end'), coins = s.coins;
  let late = null;
  G.bus.on('day:done', () => { late = G.Sim.dayOver; });
  G.Home.enter();
  G.Sim.sleep();
  assert.deepEqual(said, ['接住啦', '他把柿子揣进怀里。']);
  assert.equal(late, false, '话说完、礼给了，才算睡下');
  assert.deepEqual([ev(s).st, s.days.seen.fake, done.length, end.length, G.Sim.dayOver], ['done', 1, 1, 1, true]);
  assert.ok(s.coins > coins);
});

test('话说到一半，半夜到了：等说完再睡，不重来', () => {
  let finish = null, shown = 0;
  const s = world([make({ until: 23 })], { show: (lines, done) => { shown++; finish = done; } });
  assert.ok(until(() => finish, 8));
  finish();
  Object.assign(ev(s), { step: 9, n: 1 });
  shown = 0; finish = null;
  assert.equal(G.Sim.sleep(), null);
  assert.equal(G.Sim.sleep(), null);
  assert.deepEqual([shown, G.Sim.dayOver], [1, false]);
  finish();
  assert.deepEqual([shown, G.Sim.dayOver, ev(s).st], [1, true, 'done']);
});

test('比输了的，睡前听的是输了那段；没做完、没碰上面的，照旧直接睡', () => {
  const { s, said } = filled({ task: { kind: 'serve', goal: 6, rival: RIVAL }, done: [['柳三娘', '算你赢']], lose: [['柳三娘', '承让承让']] });
  Object.assign(ev(s), { n: 3, foe: 6 });
  G.Sim.sleep();
  assert.deepEqual(said, ['承让承让']);
  const t = world([make({ until: 23 })], { show: () => assert.fail('没做完，没有话要说') });
  t.daily.event.st = 'on';
  G.Sim.sleep();
  assert.equal(t.days.seen.fake, 2);
});

test('长桌：在小屋里上床，也先请她入席，听完了再回屋睡', () => {
  let sat = null;
  const s = world([make({ who: 'erniu', until: 24, table: { at: [19, 25], w: 12 } })]);
  D.show = (lines, done) => { sat = { x: Math.floor(G.player.x / TILE), y: Math.floor(G.player.y / TILE), inside: G.Home.inside }; done(); };
  assert.ok(until(() => ev(s).st === 'on', 4));
  Object.assign(ev(s), { step: 9, n: 1 });
  G.Home.enter(); sat = null;
  G.Sim.sleep();
  assert.deepEqual(sat, { x: 25, y: 27, inside: false });
  assert.deepEqual([G.Home.inside, G.Sim.dayOver, s.flags.rested], [true, true, true], '回了屋才睡，照样算睡足');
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
  assert.match(c.tip, /找到 3 个柿子/);
  assert.match(c.left, /小时/);
  ev(s).step = 1;
  assert.equal(D.card(s).st, 'tell', '做够了、还没来说话的那一会儿也问得出来');
  s.clock = 11.2;
  assert.equal(D.card(s).st, 'tell', '做成了的，过了钟点也还欠着一段话');
  ev(s).step = 0;
  assert.equal(D.card(s), null, '没做成的，过了钟点就收起来');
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

// ---------- 摆在地图上的：几种玩法 ----------

const gather = (mode, o) => Object.assign({ kind: 'gather', prop: 'persimmon', goal: 6, spots: 'home', mode }, o);
/** 说完开头、已经在做这个任务的一天。 */
function began(task, event, o) {
  const s = world([make(Object.assign({ task, until: 23 }, event))], o);
  assert.ok(until(() => ev(s).st === 'on', 5), '开了头');
  return s;
}
const live = () => D.props.filter((q) => q.st !== 'got' && q.st !== 'out' && q.st !== 'tail');
const gap = (q, p = G.player) => Math.hypot(q.x - p.x, q.y - p.y);
const cellOf = (q) => ({ x: Math.floor(q.x / TILE), y: Math.floor(q.y / TILE) });
/** 用摇杆走：照平常的脚程，绕开房子，往 aim() 给的那一点去，直到 ok()。返回用了几秒，没做成是 Infinity。 */
function pilot(ok, aim, max = 90) {
  let way = null, re = 0;
  for (let t = 0; t < max; t += 1 / 30) {
    if (ok()) { G.Sim.steer(0, 0); return t; }
    const to = aim(), p = G.player;
    if (!to) G.Sim.steer(0, 0);
    else {
      const at = cellOf(p), goal = cellOf(to);
      if ((re -= 1 / 30) <= 0) { re = 0.2; way = G.Path.find(G.map, at.x, at.y, goal.x, goal.y); }
      const n = way && way.find((q) => Math.hypot(q.x * TILE + 8 - p.x, q.y * TILE + 8 - p.y) > 7), d = way && way.length > 1 && n ? { x: n.x * TILE + 8, y: n.y * TILE + 8 } : to;
      if (gap(d) < 2) G.Sim.steer(0, 0); else G.Sim.steer(d.x - p.x, d.y - p.y);
    }
    G.Sim.update(1 / 30);
  }
  return Infinity;
}
const closest = (list) => list.sort((a, b) => gap(a) - gap(b))[0];

test('fall：地上先有影子再落地；站到底下接住算两个，落了地捡起来算一个', () => {
  const s = began(gather('fall', { goal: 9 }));
  const tree = D.spot();
  assert.ok(tree && !G.map.objects.find((o) => o.act === 'tree' && o.x === tree.x && o.y === tree.y).depleted, '有一棵树在掉');
  G.Actor.place(G.player, tree.x, tree.y + 2);
  assert.ok(until(() => D.props.some((q) => q.st === 'air'), 6));
  const it = D.props.find((q) => q.st === 'air');
  assert.ok(it.z > 0, '东西还在半空，影子已经在 x、y 那一点了');
  assert.ok(G.Map.walkable(G.map, cellOf(it).x, cellOf(it).y));
  const n = ev(s).n;
  put(it.x, it.y);
  assert.ok(until(() => it.st !== 'air', 3));
  assert.equal(it.st, 'got', '接住了');
  assert.equal(ev(s).n, n + 2);
  const far = until(() => { const q = D.props.find((r) => r.st === 'lie' && gap(r) > 20); return !!q; }, 12);
  assert.ok(far, '没去接的落在地上');
  const down = closest(live().filter((q) => q.st === 'lie')), m = ev(s).n;
  put(down.x, down.y); go(0.05);
  assert.ok(ev(s).n >= m + 1);
});

test('fall：走到树跟前按动作键能摇下来几个，不会把树砍了', () => {
  const s = began(gather('fall', { goal: 30 })), tree = D.spot();
  G.Actor.place(G.player, tree.x, tree.y + 1);
  D.props = [];
  const n = G.Sim.near();
  assert.equal(n.label, '摇一摇');
  for (let i = 0; i < 40; i++) { G.Sim.act(); go(0.1); }
  assert.ok(D.props.length + ev(s).n >= 4);
  assert.equal(s.wood, 0, '一直按也不砍树');
});

test('wind：一阵一阵地跑，都往一个方向；停的时候好捡；吹不出能走的地方', () => {
  const s = began(gather('wind', { prop: 'cloth', goal: 5 }));
  G.Actor.place(G.player, 20, 23);
  let ran = 0, still = 0, gusts = 0, was = false;
  for (let t = 0; t < 14; t += 1 / 30) {
    const from = live().map((q) => ({ q, x: q.x, y: q.y }));
    G.Sim.update(1 / 30);
    const on = D.wind.on, moved = from.filter((o) => Math.hypot(o.q.x - o.x, o.q.y - o.y) > 0.3);
    if (on && !was) gusts++;
    if (on && was) ran += moved.length; else if (!on && !was) { still++; assert.equal(moved.length, 0, '没风就停着'); }
    was = on;
    for (const q of live()) assert.ok(G.Map.walkable(G.map, cellOf(q).x, cellOf(q).y) && !G.Map.isWater(G.map, cellOf(q).x, cellOf(q).y));
  }
  assert.ok(gusts >= 3 && ran > 40 && still > 100, `${gusts} 阵，跑 ${ran}，停 ${still}`);
  assert.equal(ev(s).n, 0, '没人去追，不会自己跑进怀里');
});

test('run：走近了会躲，跑一阵就累；追得上；抓到的跟在身后', () => {
  const s = began(gather('run', { prop: 'lamb', goal: 2 }));
  const it = live()[0], x = it.x, y = it.y;
  put(x + 30, y); go(0.4);
  assert.ok(Math.hypot(it.x - x, it.y - y) > 6, '躲开了');
  assert.ok(gap(it) > 30);
  const t = pilot(() => ev(s).n >= 1, () => closest(live()), 40);
  assert.ok(t < 25, `用了 ${t} 秒`);
  const tail = D.props.filter((q) => q.st === 'tail');
  assert.equal(tail.length, 1);
  pilot(() => false, () => ({ x: G.map.spots.home.x * TILE + 8, y: 14 * TILE }), 4);
  assert.ok(gap(tail[0]) < 60, '一路跟着');
});

test('hide：看不见，越走近声音越密；走到跟前就找到了', () => {
  const s = began(gather('hide', { prop: 'kid', goal: 3, hint: '嘻嘻', spots: 'village' }));
  const it = live()[0], heard = [];
  assert.ok(live().every((q) => q.st === 'hid'));
  G.bus.on('day:hint', (e) => heard.push(e));
  const listen = (d) => { put(it.x + d, it.y); for (const q of live()) if (q !== it) q.x = -4000; heard.length = 0; for (let t = 0; t < 6; t += 1 / 30) { put(it.x + d, it.y); G.Sim.update(1 / 30); } return heard.length; };
  const a = listen(150), b = listen(80), c = listen(24);
  assert.ok(a >= 1 && b > a && c > b, `${a} ${b} ${c}`);
  assert.equal(heard[0].text, '嘻嘻');
  assert.ok(heard[0].near > 0.7);
  put(it.x + 6, it.y); go(0.1);
  assert.equal(ev(s).n, 1);
});

test('hide：远的时候箭头指个大概，近了就不指，也不去指别的差事', () => {
  const s = began(gather('hide', { prop: 'kid', goal: 1, hint: '嘻嘻', spots: 'village' })), it = live()[0];
  G.Sim.extras.length = 0; G.Sim.extras.push(D);
  put(it.x + 40, it.y);
  assert.equal(G.Sim.guide(), null);
  G.Actor.place(G.player, it.x > 480 ? 17 : 46, 23);
  const g = G.Sim.guide();
  assert.ok(g && Math.hypot(g.x - it.x, g.y - it.y) > 8 && Math.hypot(g.x - it.x, g.y - it.y) < 80, '指的是那一片，不是那一点');
  assert.ok(s);
});

test('pop：冒出来几秒就没；踩上去、点一下、按动作键都算', () => {
  const s = began(gather('pop', { prop: 'bug', goal: 12, spots: 'road' }));
  G.Actor.place(G.player, 30, 23);
  assert.ok(until(() => live().length >= 2, 6));
  const one = live()[0];
  assert.ok(until(() => !live().includes(one), 7), '自己缩回去了');
  assert.equal(ev(s).n, 0);
  until(() => live().length, 6);
  const a = live()[0]; put(a.x, a.y); go(0.05);
  assert.equal(ev(s).n, 1, '踩');
  until(() => live().some((q) => gap(q) > 16), 6);
  const b = live().find((q) => gap(q) > 16); put(b.x + 40, b.y);
  assert.ok(G.Sim.tap(b.x + 5, b.y - 4), '点');
  assert.equal(ev(s).n, 2);
  until(() => live().length, 6);
  const c = live()[0]; put(c.x + 24, c.y);
  assert.equal(G.Sim.near().mod, D);
  G.Sim.act();
  assert.equal(ev(s).n, 3, '按键');
});

test('sweep：站在边上一会儿就清掉，按动作键快一些，走开了不倒退', () => {
  const s = began(gather('sweep', { prop: 'snow', goal: 3, spots: 'road' }));
  const it = live()[0];
  put(it.x + 12, it.y); go(0.5);
  assert.equal(ev(s).n, 0);
  assert.ok(it.k > 0.2 && it.k < 1);
  const k = it.k;
  put(it.x + 80, it.y); go(1);
  assert.equal(it.k, k);
  put(it.x + 12, it.y); go(1);
  assert.equal(ev(s).n, 1);
  const b = closest(live()); put(b.x + 12, b.y);
  go(0.05); for (let i = 0; i < 4; i++) { G.Sim.act(); go(0.03); }
  assert.equal(ev(s).n, 2, '按几下就扫完');
});

test('fly：天黑了才有；飘着，走近就捉到', () => {
  const s = began(gather('fly', { prop: 'firefly', goal: 3, spots: 'garden' }), {}, { clock: 16 });
  go(1);
  assert.equal(live().length, 0);
  assert.match(D.card(s).tip, /天黑/);
  s.clock = 19; go(0.5);
  assert.ok(live().length >= 3);
  const t = pilot(() => ev(s).n >= 3, () => closest(live()), 60);
  assert.ok(t < 45, `用了 ${t} 秒`);
});

test('每种玩法照平常的脚程都做得完，不费多少工夫', () => {
  const kinds = { still: 'persimmon', fall: 'persimmon', wind: 'cloth', run: 'lamb', hide: 'kid', pop: 'bug', sweep: 'snow', fly: 'firefly' };
  for (const mode of Object.keys(kinds)) {
    const s = began(gather(mode, { prop: kinds[mode], goal: 6, hint: '嘻嘻', spots: mode === 'fall' ? 'home' : 'road' }), {}, { clock: mode === 'fly' ? 19 : 6 });
    const near = () => { const l = live().filter((q) => q.st !== 'air' || q.t < 1), c = D.spot(); return closest(l) || (c && { x: c.x * TILE + 8, y: (c.y + 1) * TILE + 8 }); };
    const t = pilot(() => ev(s).step >= 1, near, 120);
    assert.ok(t < 75, `${mode} 用了 ${t.toFixed(1)} 秒`);
    assert.ok(t > 3, `${mode} 只用了 ${t.toFixed(1)} 秒`);
  }
});

// ---------- 摆的地方 ----------

const WORDS = ['home', 'road', 'garden', 'river', 'beach', 'village', 'houses', 'shop', 'bridge', 'woods'];
/** 什么都盖好了的村子。 */
const grown = (s) => { for (const k of Object.keys(s.buildings)) { const d = G.buildingDef(k); if (d && d.max) s.buildings[k] = d.max; } };
test('东西放的格子都走得到，不在水里、屋里、别的建筑上；村子盖满了也一样', () => {
  for (const with_ of [null, grown]) {
    world([], { with: with_ });
    const m = G.map, r = m.restaurant, a = m.spots.start;
    for (const w of WORDS) {
      const cells = D.cells(w);
      assert.ok(cells.length >= 14, `${w} 只有 ${cells.length} 格`);
      for (const c of cells) {
        assert.ok(G.Map.walkable(m, c.x, c.y) && !G.Map.isWater(m, c.x, c.y), `${w} ${c.x},${c.y}`);
        assert.ok(!(c.x >= r.ox && c.x < r.ox + r.w && c.y >= r.oy && c.y < r.oy + r.h), `${w} 在店里`);
      }
      for (const c of [cells[0], cells[cells.length >> 1], cells.at(-1)]) assert.ok(G.Path.find(m, a.x, a.y, c.x, c.y), `${w} ${c.x},${c.y} 走不到`);
    }
  }
});

test('写死的坐标：落在墙里、水里就挪到边上最近的空地', () => {
  began(gather('still', { goal: 3, spots: [[33, 11], [20, 40], [36, 22]] }));
  assert.ok(live().length >= 3);
  for (const q of live()) assert.ok(G.Map.walkable(G.map, cellOf(q).x, cellOf(q).y) && !G.Map.isWater(G.map, cellOf(q).x, cellOf(q).y));
});

test('做到一半村里盖起了房子：压在底下的东西挪出来', () => {
  const s = began(gather('still', { goal: 8, spots: 'village' }));
  grown(s);
  G.Map.refresh(G.map, s);
  go(0.2);
  for (const q of live()) assert.ok(G.Map.walkable(G.map, cellOf(q).x, cellOf(q).y), '还站得住');
});

test('一波东西摆下来，头一件离人不远，彼此也不挤在一起', () => {
  for (const seed of [3, 8, 21]) {
    began(gather('still', { goal: 6, spots: 'village' }), {}, { seed });
    const l = live();
    for (const a of l) for (const b of l) if (a !== b) assert.ok(gap(a, b) >= 16);
    assert.ok(gap(closest(l)) < 14 * TILE);
  }
});

// ---------- 接待、比赛、送菜、抓鱼、掌勺、小游戏、换衣裳 ----------

const DISH = G.RECIPE_ORDER.find((id) => G.Cooking.unlocked(fresh(1), id));
const serve = (s, id) => G.bus.emit('customer:served', { customer: { order: id || DISH }, id: id || DISH });
const RIVAL = { who: 'sanniang', pace: 4 };
const heard = () => { const list = []; D.show = (lines, done) => { const c = D.script(G.state, lines); for (let l; (l = c.next());) { if (l.ask) c.choose(0); else list.push(l.text); } done(); }; return list; };

test('serve：只数那一市的客人；开着店也不收起来', () => {
  const s = began({ kind: 'serve', goal: 3, meal: 'lunch' }, { until: 14 });
  serve(s); assert.equal(ev(s).n, 0, '还没到午市');
  s.clock = 11.5;
  serve(s);
  assert.equal(ev(s).n, 1);
  G.Restaurant.setOpen(s, true); G.Restaurant.spawn('traveler', {});
  assert.ok(D.card(s), '接待客人的时候横幅照样挂着');
  serve(s); serve(s);
  assert.equal(ev(s).step, 1);
  assert.equal(ev(s).grade, 1);
});

test('serve：签让午市早开、晚市晚收，招呼客人的事跟着今天真正的钟点走', () => {
  const a = began({ kind: 'serve', goal: 3, meal: 'lunch' }, { until: 14 }, { clock: 10.2 });
  a.daily.early = 1;
  serve(a);
  assert.equal(ev(a).n, 1, '10 点就开了午市');
  const b = began({ kind: 'serve', goal: 3, meal: 'dinner' }, { until: 24 }, { clock: 21.5 });
  b.daily.late = 1; b.clock = 22.6;
  go(1);
  assert.equal(ev(b).st, 'on', '23 点才收市，不算没赶上');
});

test('serve：限定了点哪类菜，别的不算', () => {
  const s = began({ kind: 'serve', goal: 2, hint: 'shrimp' }, {}, { clock: 12 });
  const shrimp = G.DISH_ORDER.find((id) => G.Orders.match('shrimp', id)), other = G.DISH_ORDER.find((id) => !G.Orders.match('shrimp', id));
  serve(s, other); assert.equal(ev(s).n, 0);
  serve(s, shrimp); assert.equal(ev(s).n, 1);
});

test('比赛：对头按 pace 自己涨；先到的赢；输了说输的话，礼一样给', () => {
  const said = heard();
  const s = world([make({ task: { kind: 'serve', goal: 6, meal: 'lunch', rival: RIVAL }, until: 15, done: [['柳三娘', '算你赢']], lose: [['柳三娘', '承让承让']] })], { show: D.show });
  assert.ok(until(() => ev(s).st === 'on', 5));
  go(2); assert.equal(ev(s).foe, 0, '没到午市不涨');
  s.clock = 11.01;
  const log = record('day:foe');
  go(33 * 0.8);
  assert.ok(ev(s).foe > 1.5 && ev(s).foe < 5.5, `涨到 ${ev(s).foe}`);
  assert.equal(log.length, Math.floor(ev(s).foe));
  assert.equal(D.card(s).rival, '柳三娘');
  assert.equal(D.card(s).foe, Math.floor(ev(s).foe));
  const coins = s.coins;
  assert.ok(until(() => ev(s).st === 'done', 120), '她先到了');
  assert.equal(said.at(-1), '承让承让');
  assert.equal(s.coins, coins + 31, '输了也不少给');
  assert.equal(s.days.seen.fake, 1);
});

test('比赛：自己先到就赢，金币多给两成半', () => {
  const said = heard();
  const s = world([make({ task: { kind: 'serve', goal: 6, meal: 'lunch', rival: RIVAL }, until: 15, done: [['柳三娘', '算你赢']], lose: [['柳三娘', '承让承让']] })], { show: D.show });
  until(() => ev(s).st === 'on', 5);
  s.clock = 11.1;
  for (let i = 0; i < 6; i++) serve(s);
  const coins = s.coins;
  assert.ok(until(() => ev(s).st === 'done', 6));
  assert.equal(ev(s).grade, 2);
  assert.equal(said.at(-1), '算你赢');
  assert.equal(s.coins, coins + 31 + 8);
});

test('比赛：到点了谁也没满，多的赢；一个都没接待算没赶上', () => {
  let s = began({ kind: 'serve', goal: 90, meal: 'lunch', rival: { who: 'sanniang', pace: 1 } }, { until: 16 });
  s.clock = 13.9; for (let i = 0; i < 5; i++) serve(s);
  assert.ok(until(() => ev(s).st === 'done', 12));
  assert.equal(ev(s).grade, 2);
  s = began({ kind: 'serve', goal: 90, meal: 'lunch', rival: { who: 'sanniang', pace: 1 } }, { until: 16 });
  s.clock = 13.9;
  assert.ok(until(() => ev(s).st === 'late', 12));
});

test('carry：台上没菜先指灶台；装进食盒一趟四份；走到跟前就递；菜钱照给，趁热的多三成', () => {
  const s = began({ kind: 'carry', goal: 5, dish: DISH, spots: 'houses', secs: 60 }, { until: 11 });
  assert.equal(live().length, 5, '五个人端着碗等');
  assert.equal(D.guide(s).kind, 'cook');
  assert.equal(D.guide(s).id, DISH);
  s.dishes[DISH] = 7;
  const at = G.map.restaurant.pickup[0];
  assert.equal(D.guide(s).label, '装食盒');
  G.Actor.place(G.player, at.x, at.y + 1);
  assert.equal(G.Sim.near().mod, D);
  G.Sim.act();
  assert.equal(s.dishes[DISH], 3);
  assert.equal(ev(s).hold[DISH], 4);
  const coins = s.coins, price = G.menuPrice(s, DISH), log = record('day:hand');
  const it = closest(live()); put(it.x, it.y + 10); go(0.1);
  assert.equal(ev(s).n, 1);
  assert.equal(s.coins, coins + Math.round(price * 1.3));
  assert.ok(log[0].p.hot);
  for (let i = 0; i < 3; i++) { const q = closest(live()); put(q.x, q.y + 10); go(0.1); }
  assert.equal(ev(s).n, 4);
  assert.equal(D.guide(s).label, '装食盒', '还差一个，回去装');
  G.Actor.place(G.player, at.x, at.y + 1); G.Sim.act();
  assert.equal(ev(s).hold[DISH], 1, '差几个装几份');
  const q = closest(live()); put(q.x, q.y + 10); go(0.1);
  assert.equal(ev(s).step, 1);
  assert.equal(ev(s).grade, 2, '都趁热送到');
});

test('carry：凉了照样收，只按原价；没送完就睡了，菜回到台上', () => {
  const s = began({ kind: 'carry', goal: 2, dish: DISH, spots: 'houses', secs: 3 }, { until: 23 });
  s.dishes[DISH] = 2;
  const at = G.map.restaurant.pickup[0];
  G.Actor.place(G.player, at.x, at.y + 1); G.Sim.act();
  go(13);
  const coins = s.coins, q = closest(live()); put(q.x, q.y + 10); go(0.1);
  assert.equal(s.coins, coins + G.menuPrice(s, DISH));
  assert.equal(ev(s).hold[DISH], 1);
  G.Sim.sleep();
  assert.equal(s.dishes[DISH] || 0, 1);
  assert.equal(s.days.seen.fake, 2);
});

test('carry：读档的时候端着的菜回到台上；那道菜还没学会，什么菜都收', () => {
  const s = began({ kind: 'carry', goal: 3, dish: DISH, spots: 'houses' });
  s.dishes[DISH] = 3;
  const at = G.map.restaurant.pickup[0]; G.Actor.place(G.player, at.x, at.y + 1); G.Sim.act();
  assert.equal(s.dishes[DISH], 0);
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(back);
  assert.equal(back.dishes[DISH], 3);
  const locked = G.DISH_ORDER.find((id) => !G.Cooking.unlocked(back, id));
  const s2 = began({ kind: 'carry', goal: 1, dish: locked, spots: 'houses' });
  s2.dishes[DISH] = 1;
  assert.equal(D.guide(s2).label, '装食盒');
});

const TRIP = { kind: 'carry', goal: 3, dish: DISH, spots: 'houses', secs: 90 };
/** 点画面上的这个人。 */
const tap = (q) => G.Sim.tap(q.x, q.y - 6);

test('carry：「带我去」一路送到底：到出餐台自己装上，再一位一位递过去，不用按动作键', () => {
  const s = began(TRIP);
  s.dishes[DISH] = 5;
  G.Sim.navigate(D.guide(s));
  assert.ok(until(() => ev(s).hold[DISH] === 3, 20), '到了台前就装上三份');
  assert.equal(s.dishes[DISH], 2);
  assert.ok(until(() => ev(s).step === 1, 60), '一位一位送完');
  assert.equal(ev(s).grade, 2, '走得不慢，都还热着');
});

test('carry：帮手正好站在等着的人身边，点一下只有等着的人应声', () => {
  began(TRIP, {}, { with: (q) => { q.buildings.house1 = 1; q.residents = [{ id: 'h0', name: '甲', house: 'house1', slot: 0, job: 'waiter', grade: 0, trait: '' }]; } });
  const it = live()[0], npc = G.npcs[0], log = record('day:call', 'resident:tap');
  Object.assign(npc.actor, { x: it.x + 3, y: it.y - 2 });
  assert.equal(G.Residents.pick(it.x, it.y - 6), npc, '手指底下也有帮手');
  tap(it);
  assert.deepEqual(log.map((q) => q.evt), ['day:call']);
});

test('carry：空着手点等着的人，他应一声；先去装上，头一个就送给他', () => {
  const s = began(TRIP);
  s.dishes[DISH] = 3;
  const far = live().sort((a, b) => gap(b) - gap(a))[0], log = record('day:call', 'ui:open');
  assert.equal(tap(far), 'extra');
  assert.equal(log.length, 1);
  assert.ok(log[0].p.say, '点了有回应');
  assert.equal(log[0].p.dish, DISH, '台上有菜，去装');
  assert.ok(until(() => ev(s).n === 1, 60));
  assert.equal(far.st, 'got', '头一份就是给他的');
  assert.ok(until(() => ev(s).step === 1, 60), '食盒里还有，接着送下一位');
  assert.equal(log.length, 1, '路上没弹出别的来');
});

test('carry：台上没菜的时候点等着的人，他应一声，她去灶上；做好了站在灶边就装得上', () => {
  const s = began(TRIP), log = record('day:call', 'ui:open');
  tap(live()[0]);
  assert.equal(log[0].evt, 'day:call');
  assert.equal(log[0].p.dish, '', '台上还空着');
  assert.ok(until(() => log.some((q) => q.evt === 'ui:open' && ['cook', 'wok'].includes(q.p.panel)), 30), '走到灶边，翻开菜谱');
  const at = G.Actor.tileOf(G.player);
  assert.ok(G.map.objects.find((o) => o.act === 'stove').stands.some((t) => t.x === at.x && t.y === at.y));
  s.dishes[DISH] = 1;
  assert.match(G.Sim.near().label, /^装上/, '菜就在手边，不用再找地方');
  G.Sim.act();
  assert.equal(ev(s).hold[DISH], 1);
  assert.doesNotMatch(G.Sim.near().label, /装上/, '装完了，动作键还是灶台，好接着做');
});

test('carry：点出餐台就是装食盒；台上几样菜凑一趟；没得装了才翻背包', () => {
  const s = began({ kind: 'carry', goal: 3, spots: 'houses' }), log = record('ui:open'), [a, b] = G.DISH_ORDER.filter((id) => G.Cooking.unlocked(s, id));
  s.dishes[a] = 1; s.dishes[b] = 4;
  const c = G.map.objects.find((o) => o.act === 'counter');
  G.Actor.place(G.player, c.stands[0].x, c.stands[0].y + 4);
  G.Sim.visit(c);
  assert.ok(until(() => ev(s).hold[b], 10));
  assert.deepEqual([ev(s).hold, s.dishes[a], s.dishes[b]], [{ [b]: 3 }, 1, 1], '多的那样先装');
  assert.equal(log.length, 0, '没翻背包');
  G.Sim.visit(c); go(2);
  assert.equal(log.at(-1).p.panel, 'bag', '装满了，再点就是看看背包');
  const s2 = began({ kind: 'carry', goal: 3, spots: 'houses' });
  s2.dishes[a] = 1; s2.dishes[b] = 1;
  G.Sim.navigate(D.guide(s2));
  assert.ok(until(() => ev(s2).hold[a] === 1 && ev(s2).hold[b] === 1, 20), '两样各一份，一趟都带上');
});

test('carry：走到出餐台跟前站住，食盒自己装上；店开着的时候不动客人的菜', () => {
  const s = began(TRIP), c = G.map.restaurant.pickup[0];
  s.dishes[DISH] = 3;
  G.Actor.place(G.player, c.x, c.y); go(1);
  assert.equal(ev(s).hold[DISH], 3);
  const s2 = began(TRIP, {}, { with: (q) => { q.buildings.house1 = 2; q.residents = ['waiter', 'chef'].map((job, i) => ({ id: 'h' + i, name: '甲乙'[i], house: 'house1', slot: i, job, grade: 0, trait: '' })); } });
  s2.open = true; s2.dishes[DISH] = 3;
  assert.ok(G.Sim.staffed(s2), '雇齐了人，开着店也能送');
  G.Actor.place(G.player, c.x, c.y); go(1);
  assert.deepEqual(ev(s2).hold, {}, '那是给客人做的');
  assert.match(G.Sim.near().label, /^装上/, '真要拿，按一下');
  G.Actor.place(G.player, G.map.restaurant.stoveStand.x, G.map.restaurant.stoveStand.y);
  assert.doesNotMatch(G.Sim.near().label, /装上/, '站在灶边是要做菜，不抢');
});

test('carry：半路推一下摇杆、点了别处，这一趟就不走了', () => {
  for (const stop of [() => { G.Sim.steer(1, 0); go(0.2); G.Sim.steer(0, 0); }, () => G.Sim.tap(G.map.spots.home.x * TILE + 8, (G.map.spots.home.y + 1) * TILE + 8)]) {
    const s = began(TRIP);
    s.dishes[DISH] = 3;
    G.Sim.navigate(D.guide(s)); go(0.5);
    stop(); go(20);
    assert.deepEqual(ev(s).hold, {});
    assert.equal(ev(s).n, 0);
  }
});

test('carry：大按钮上写着下一步；事情正做着，点来叫她的人，他把怎么做再说一遍', () => {
  const s = began(TRIP), next = () => { const g = D.guide(s); return [g.say, g.btn]; };
  assert.deepEqual(next(), ['还有 3 位等着吃', '先去灶上做']);
  s.dishes[DISH] = 1;
  assert.deepEqual(next(), ['还有 3 位等着吃', '装上送过去']);
  const c = G.map.restaurant.pickup[0]; G.Actor.place(G.player, c.x, c.y); G.Sim.act();
  assert.deepEqual(next(), ['还有 3 位等着吃', '趁热送过去']);
  assert.equal(D.guide(s).label, '送饭', '指路条上是「去送饭」');
  const log = record('day:tip'), f = D.folk;
  tap(f.a);
  assert.deepEqual([log.length, log[0].p.who, log[0].p.text], [1, f.name, D.card(s).tip]);
});

test('钟点过了、来的人正走过来说“来晚了”：这会儿点他，不出错，也不再教一遍怎么做', () => {
  const s = began(TRIP, { until: 12 }), log = record('day:tip'), f = D.folk;
  assert.ok(f, '来叫她的人在');
  s.clock = 12.01;
  assert.equal(D.card(s), null);
  D.pick(f.a.x, f.a.y - 10);
  assert.equal(log.length, 0);
});

const caught = (sp, o) => G.bus.emit('fish:caught', Object.assign({ sp, n: 1, cm: 12, x: 0, y: 0 }, o));
test('catch：数条数、数长短、只认一种；能比赛', () => {
  let s = began({ kind: 'catch', goal: 3, sp: 'shrimp' });
  caught('crucian'); assert.equal(ev(s).n, 0);
  caught('shrimp', { n: 2 }); assert.equal(ev(s).n, 2);
  caught('shrimp'); assert.equal(ev(s).step, 1);
  s = began({ kind: 'catch', goal: 100, by: 'cm', rival: { who: 'sanniang', pace: 30 } });
  caught('crucian', { cm: 30.4 });
  assert.equal(ev(s).n, 30);
  go(10); assert.ok(ev(s).foe > 3);
  caught('crucian', { cm: 80 });
  assert.equal(ev(s).grade, 2);
});

test('比抓鱼的时候鱼篓满了也装得下；没在比、比完了，满了还是满了', () => {
  const hands = (s) => { const f = G.fish[0]; G.player.cooldown = 0; return G.Fishing.strike({ state: s, map: G.map, player: G.player }, f.x, f.y); };
  const s = began({ kind: 'catch', goal: 300, by: 'cm', rival: { who: 'sanniang', pace: 1 } });
  s.inv.crucian = G.fishCap(s);
  assert.notEqual(hands(s), 'full');
  caught('crucian', { cm: 400 });
  assert.equal(ev(s).step, 1);
  assert.equal(hands(s), 'full', '比完了');
  const t = began(gather('still', {}));
  t.inv.crucian = G.fishCap(t);
  assert.equal(hands(t), 'full', '捡东西的时候没这回事');
});

test('cook：做成几锅；要火候正好的，差一点不算；糊了都不算', () => {
  const s = began({ kind: 'cook', goal: 2, dish: DISH, perfect: true });
  const wok = (grade, id) => G.bus.emit('wok:done', { id: id || DISH, n: 1, grade });
  assert.equal(D.guide(s).kind, 'cook');
  wok(1); wok(0); assert.equal(ev(s).n, 0);
  wok(2); wok(2); assert.equal(ev(s).step, 1);
});

test('give：手上有就走到他跟前递过去，不够的先给这些；没有就指到自家地里；点他本人也行', () => {
  const s = world([make({ task: { kind: 'give', item: 'napa', goal: 5 }, until: 24 })]);
  G.Farm.start(s);
  assert.ok(until(() => ev(s).st === 'on'));
  assert.ok(G.Farm.gap(G.Sim.guide().x, G.Sim.guide().y) < 20, '手上没有，去地里');
  assert.equal(G.Sim.guide().label, '种白菜', '一棵也没有，屏幕上写成「去种白菜」');
  assert.match(D.card(s).tip, /5 份白菜/);
  s.inv.napa = 2;
  const f = D.folk.a, near = () => { until(() => !f.moving, 5); put(f.x, f.y + 14); };
  assert.ok(G.dist(G.Sim.guide().x, G.Sim.guide().y, f.x, f.y) < 30, '有两份了，先给他送去');
  near();
  assert.equal(G.Sim.near().label, '给白菜');
  G.Sim.act();
  assert.deepEqual([ev(s).n, s.inv.napa || 0, ev(s).st], [2, 0, 'on']);
  assert.notEqual((G.Sim.near() || {}).label, '给白菜', '手上没有了');
  s.inv.napa = 9;
  near();
  assert.equal(D.pick(f.x, f.y - 10), true);
  assert.equal(s.inv.napa, 6, '只拿差的那几份');
  assert.ok(until(() => ev(s).st === 'done'));
});

test('give：地里熟着他要的那样，箭头指着它；点「带我去」就只收它，收够了送到他手上；没熟、没种的照实说', () => {
  const s = world([make({ task: { kind: 'give', item: 'radish', goal: 5 }, until: 24 })]), F = G.Farm;
  F.start(s);
  s.farm.land.fill(0);
  s.farm.total = F.OPEN[4];
  s.farm.pick = '';
  assert.ok(until(() => ev(s).st === 'on'));
  const cell = () => F.index(Math.floor(G.Sim.guide().x / TILE), Math.floor(G.Sim.guide().y / TILE)), bed = (id, age) => ({ id, age, wet: 14, dry: 0, n: 0 });
  for (const i of [0, 1, 2, 16, 17, 18]) s.farm.bed[i] = bed('greens', 9);
  assert.equal(G.Sim.guide().label, '种萝卜');
  s.farm.bed[103] = bed('radish', 1);
  assert.deepEqual([G.Sim.guide().label, cell()], ['看看萝卜', 103]);
  for (const i of [88, 104, 105]) s.farm.bed[i] = bed('radish', F.CROPS.radish.grow);
  assert.equal(G.Sim.guide().label, '收萝卜');
  assert.ok([88, 104, 105].includes(cell()), '指着熟了的萝卜，不是最近的青菜');
  G.Sim.navigate(G.Sim.guide());
  assert.ok(until(() => ev(s).st === 'done', 60), `一路办完，不用再按：给了 ${ev(s).n} 份`);
  assert.equal(F.ripe(s, 'veg'), 6, '青菜没动');
});

test('play：说完就开；没玩好能再来；玩得漂亮多给', () => {
  const played = [], results = [{ grade: 0 }, { grade: 2 }];
  const s = world([make({ task: { kind: 'play', game: 'egg', opts: { n: 3 } }, until: 23 })], { play: (game, opts, done) => { played.push([game, opts.n]); done(results.shift()); } });
  assert.ok(until(() => played.length === 1, 8));
  assert.deepEqual(played[0], ['egg', 3]);
  assert.equal(ev(s).step, 0, '没玩好不算');
  go(3); assert.equal(played.length, 1, '不会自己一直开');
  put(D.folk.a.x + 14, D.folk.a.y);
  assert.equal(G.Sim.near().label, '再来一局');
  G.Sim.act();
  assert.equal(ev(s).step, 1);
  assert.equal(ev(s).grade, 2);
});

test('play：没玩好，「带我去」、点他本人，走到跟前就再开一局，不用再按一下', () => {
  for (const how of [(s) => G.Sim.navigate(D.guide(s)), () => tap(D.folk.a)]) {
    let n = 0;
    const s = world([make({ task: { kind: 'play', game: 'egg' }, until: 23 })], { play: (game, opts, done) => { n++; done({ grade: n > 1 ? 1 : 0 }); } });
    assert.ok(until(() => n === 1, 8));
    G.Actor.place(G.player, G.map.restaurant.door[0].x, G.map.restaurant.door[0].y + 3); go(0.5);
    assert.deepEqual([D.guide(s).btn, D.guide(s).say], ['再来一局', undefined], '不赶时间，不占着大按钮');
    how(s);
    assert.ok(until(() => n === 2, 20), '到了跟前就开');
    assert.equal(ev(s).step, 1);
  }
});

test('wear、place：换好、摆够就成；手头没有合适的不为难人', () => {
  let s = began({ kind: 'wear', tag: 'warm' });
  go(0.2); assert.equal(ev(s).step, 1, '一身都没有');
  const id = Object.keys(G.CLOTHES)[0], was = G.CLOTHES[id].tags;
  G.CLOTHES[id].tags = ['warm'];
  s = began({ kind: 'wear', tag: 'warm' }, {}, { with: (q) => { q.bazaar.clothes[id] = 1; } });
  go(0.5); assert.equal(ev(s).step, 0);
  s.bazaar.wear = id; go(0.2); assert.equal(ev(s).step, 1);
  G.CLOTHES[id].tags = was;
  s = began({ kind: 'place', n: 2 }, {}, { with: (q) => { q.home.own.old_kite = 3; } });
  go(0.5); assert.equal(ev(s).step, 0);
  s.home.put.push({ id: 'old_kite', x: 1, y: 1 }, { id: 'old_kite', x: 3, y: 1 });
  go(0.2); assert.equal(ev(s).step, 1);
});

test('place：是再添几件，原先摆着的不算；手里都摆完了就不为难人', () => {
  let s = began({ kind: 'place', n: 1 }, {}, { with: (q) => { q.home.own.old_kite = 2; q.home.put.push({ id: 'old_kite', x: 1, y: 1 }); } });
  go(0.5); assert.equal(ev(s).step, 0);
  s.home.put.push({ id: 'old_kite', x: 3, y: 1 });
  go(0.2); assert.equal(ev(s).step, 1);
  s = began({ kind: 'place', n: 1 }, {}, { with: (q) => { q.home.own.old_kite = 1; q.home.put.push({ id: 'old_kite', x: 1, y: 1 }); } });
  go(0.5); assert.equal(ev(s).step, 1);
});

test('steps：一步一步来，每步前头的话人过来说；读档停在第几步就从第几步接着', () => {
  const said = heard();
  const event = { task: { kind: 'steps', list: [gather('still', { goal: 2 }), Object.assign(gather('sweep', { prop: 'snow', goal: 2, spots: 'road' }), { say: [['豆包', '还有雪呢']] })] }, until: 23 };
  const s = world([make(event)], { show: D.show });
  assert.ok(until(() => ev(s).st === 'on', 5));
  for (let i = 0; i < 2; i++) { visit(); go(0.05); }
  assert.equal(ev(s).step, 1);
  assert.equal(ev(s).n, 0);
  assert.ok(until(() => said.includes('还有雪呢'), 8));
  assert.ok(live().every((q) => q.art === 'snow'));
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(back); G.Home.reset();
  assert.equal(back.daily.event.step, 1);
  const t = pilot(() => back.daily.event.step === 2, () => closest(live()), 60);
  assert.ok(t < 40);
  assert.ok(until(() => back.daily.event.st === 'done', 8));
});

// ---------- 谁来说、谁在那儿 ----------

const stepped = (a, b, event) => { const said = heard(), s = world([make(Object.assign({ until: 23, task: { kind: 'steps', list: [a, b] } }, event))], { show: D.show }); assert.ok(until(() => ev(s).st === 'on', 5)); return { s, said }; };

test('做到一半来了鱼汛：接下来的话照说，不叫她干等一汛；还没开头的，等鱼汛过了再开口', () => {
  const next = Object.assign(gather('still', { goal: 1 }), { say: [['豆包', '还有一个']] });
  const { s, said } = stepped(gather('still', { goal: 1 }), next);
  G.Events.startRun('river');
  visit(); go(0.2);
  assert.equal(ev(s).step, 1);
  assert.ok(until(() => said.at(-1) === '还有一个', 5), '鱼汛里也接着说');
  assert.ok(G.Events.run, '鱼汛还在');
  const t = world([make({ until: 23 })]);
  G.Events.startRun('river');
  assert.ok(!until(() => ev(t).st === 'on', 10), '正抓鱼呢，先不来找');
  assert.ok(until(() => ev(t).st === 'on', 40), '鱼汛过了再说');
});
const sweep1 = (o) => gather('sweep', Object.assign({ prop: 'snow', goal: 1, spots: [[44, 22]] }, o));

test('每步前头的话：来叫她的人先开口，他就跑过来说；别人开口、旁白，当场就说', () => {
  let { s, said } = stepped(gather('still', { goal: 1, spots: [[45, 22]] }), sweep1({ say: [['', '远处叮当一声'], ['豆包', '还有呢']] }));
  visit(); go(0.7);
  assert.equal(said.includes('还有呢'), false, '离得远，得跑过来');
  assert.ok(until(() => said.includes('还有呢'), 6));
  assert.ok(gap(D.folk.a) < 40, '人到跟前了');
  for (const say of [[['', '树上绕着一截线']], [['阿锦', '……在这儿'], ['豆包', '找着了']]]) {
    ({ s, said } = stepped(gather('still', { goal: 1, spots: [[45, 22]] }), sweep1({ say })));
    visit();
    assert.ok(until(() => said.includes(say[0][1]), 0.8), '当场就说');
    assert.ok(gap(D.folk.a) > 60, '他还在原地');
    assert.equal(ev(s).step, 1);
  }
});

test('一起来的人跟着他走；找到的孩子就是接下来开口的那一位，读档回来还跟在身后', () => {
  const kid = (o) => gather('hide', Object.assign({ prop: 'kid', goal: 1, hint: '咕噜噜', spots: 'home' }, o));
  const { s } = stepped(kid(), kid({ spots: 'garden', say: [['', '草里钻出来一个'], ['豆包', '你怎么找着我的'], ['阿渔', '你肚子喊我了']] }), { who: 'erniu', with: ['sanniang'], done: [['阿锦', '在这儿']] });
  assert.equal(D.folk.mates[0].name, '柳三娘');
  const a = live()[0]; put(a.x, a.y); go(0.1);
  const tail = () => D.props.filter((q) => q.st === 'tail').map((q) => q.who && q.who.name);
  assert.deepEqual(tail(), ['豆包']);
  assert.ok(until(() => live().length === 1 && !D.folk.st.includes('come'), 6));
  go(1);
  G.Actor.place(G.player, 45, 22); go(9);
  assert.ok(gap(D.folk.a) < 90, '孩子跟着跑');
  assert.ok(gap(D.folk.mates[0].a, D.folk.a) < 60, '一起来的也跟上了');
  const b = live()[0]; put(b.x, b.y); go(0.1);
  assert.deepEqual(tail(), ['豆包', '阿锦']);
  G.Sim.init(G.deserialize(JSON.stringify(G.Sim.snapshot()))); G.Home.reset();
  assert.deepEqual(tail(), ['豆包', '阿锦']);
  const own = began(kid({ goal: 2, who: ['sanniang', 'ajin'] })), c = live().sort((x, y) => x.i - y.i)[1];
  put(c.x, c.y); go(0.1);
  assert.deepEqual(tail(), ['阿锦'], '写了 who 的照写的');
  assert.equal(ev(own).n, 1);
});

test('捎话：要找的人就坐在桌边等着；要找的是来叫她的那位，他自己回座位上去', () => {
  const note = (x, o) => gather('sweep', Object.assign({ prop: 'note', goal: 1, spots: [[x, 23]], verb: '捎话' }, o));
  const { s } = stepped(note(29), note(19, { say: [['阿锦', '……羊想去？']] }), { who: 'qin', post: 'shop', done: [['秦羊倌', '认得！']] });
  const ajin = D.folk.mates.find((m) => m.name === '阿锦');
  assert.ok(ajin && Math.abs(cellOf(ajin.a).x - 29) <= 1 && ajin.seat, '一开始就坐在东头');
  assert.ok(until(() => cellOf(D.folk.a).x === D.folk.seat.x && !D.folk.a.moving, 12), '他回西头坐着');
  assert.equal(D.folk.seat.x, 19);
  assert.match(D.guide(s).label, /捎话/);
  const a = live()[0]; put(a.x + 10, a.y); assert.ok(until(() => ev(s).step === 1, 3));
  go(2);
  assert.ok(ajin.a.x > 27 * TILE, '说完话还坐着');
});

test('bring：料当场给到手里，读档不会再给一遍；没写的，买得到的料缺了就捎一锅的来，鱼得自己抓', () => {
  const { s } = stepped({ kind: 'cook', goal: 1, bring: { rice: 2, nosuch: 3 } }, sweep1());
  assert.equal(s.inv.rice, 2);
  G.Sim.init(G.deserialize(JSON.stringify(G.Sim.snapshot())));
  assert.equal(G.state.inv.rice, 2);
  const log = [], b = world([make({ until: 23, task: { kind: 'cook', hint: 'rice', goal: 2 } })]);
  G.bus.on('day:bring', (e) => log.push(e));
  assert.ok(until(() => ev(b).st === 'on', 5));
  const id = G.DISH_ORDER.find((q) => G.Cooking.unlocked(b, q) && G.Orders.match('rice', q));
  if (id) {
    assert.ok(log[0].items.some((q) => q.id === 'rice') && log[0].items.every((q) => G.ITEMS[q.id].kind !== 'fish'), JSON.stringify(log[0]));
    assert.ok(b.inv.rice >= 2);
  }
});

test('掌勺那步：捎来的料叫厨师先用掉了，走到灶边再补一锅的，只补一回；写了 bring 的不重给', () => {
  const rich = (s) => { for (const k of ['restaurant', 'stove']) s.buildings[k] = 3; };
  const start = (task) => { const s = world([make({ until: 23, task })], { with: rich }); assert.ok(until(() => ev(s).st === 'on', 5)); return s; };
  const s = start({ kind: 'cook', hint: 'spice', goal: 1 }), id = G.DISH_ORDER.find((q) => G.Cooking.unlocked(s, q) && G.Orders.match('spice', q));
  for (const it of Object.keys(G.RECIPES[id].needs)) if (G.ITEMS[it].kind === 'fish') s.inv[it] = 9;
  s.inv.spice = 0; go(1);
  assert.equal(s.inv.spice, 0, '还没到灶边');
  const o = G.map.objects.find((q) => q.act === 'stove'), by = () => put((o.x + 0.5) * TILE, (o.y + o.h + 0.5) * TILE);
  by(); go(0.1);
  assert.ok(G.Cooking.wokMax(s, id) >= 1, '够做一锅了');
  s.inv.spice = 0; go(1);
  assert.equal(s.inv.spice, 0, '只补一回');
  const b = start({ kind: 'cook', goal: 1, bring: { rice: 2 } });
  b.inv.rice = 0; by(); go(0.1);
  assert.equal(b.inv.rice, 0);
});

test('要招呼客人的那步，话还没轮上说，客人也照数', () => {
  const { s } = stepped(sweep1(), { kind: 'serve', goal: 2, meal: 'lunch', say: [['豆包', '来客人啦']] });
  s.clock = 11.4;
  G.Restaurant.setOpen(s, true); G.Restaurant.spawn('traveler', {});
  ev(s).step = 1; ev(s).n = 0; D.init(s);
  serve(s);
  assert.equal(ev(s).n, 1);
});

test('几步连着做的：横幅说得出第几步；箭头后头写的是去做什么', () => {
  const { s } = stepped(gather('wind', { prop: 'cloth', goal: 1, spots: 'road', verb: '抓住' }), sweep1({ verb: '剪灯芯' }));
  assert.deepEqual([D.card(s).step, D.card(s).of], [1, 2]);
  assert.equal(D.guide(s).label, '收布', '「去抓住」念不通');
  visit(); go(0.2);
  assert.deepEqual([D.card(s).step, D.card(s).of], [2, 2]);
  assert.equal(D.guide(s).label, '剪灯芯');
});

test('歇着的时候有人来找：叫醒她；在屋里就敲门，只敲一回', () => {
  const woke = [], S = G.Sim, was = S.wake;
  try {
    S.wake = (why, say) => { woke.push([why, say]); S.resting = null; };
    let s = world([make({ at: 6.2, until: 23 })]);
    S.resting = {}; for (let i = 0; i < 400 && ev(s).st !== 'on'; i++) D.update(1 / 30, s, true), s.clock += 1 / 990;
    assert.equal(woke.length, 1); assert.match(woke[0][1], /豆包/);
    woke.length = 0;
    s = world([make({ at: 6.2, until: 23 })], { out: false });
    G.Home.inside = true; s.clock = 6.3; S.resting = {};
    for (let i = 0; i < 30; i++) D.update(1 / 30, s, false);
    assert.equal(woke.length, 1); assert.match(woke[0][1], /敲门/);
    S.resting = {}; for (let i = 0; i < 30; i++) D.update(1 / 30, s, false);
    assert.equal(woke.length, 1);
  } finally { S.wake = was; S.resting = null; G.Home.inside = false; }
});

test('招呼客人的那件，过了钟点店里还有客人，横幅不急着收', () => {
  const s = began({ kind: 'serve', goal: 9, meal: 'lunch' }, { until: 14 });
  G.Restaurant.setOpen(s, true); G.Restaurant.spawn('traveler', {});
  s.clock = 14.05;
  assert.ok(D.card(s));
  G.Restaurant.clear(s); G.Restaurant.init(G.map, s); G.Restaurant.setOpen(s, false);
  assert.equal(D.card(s), null);
});

test('长桌：头一步做完桌子就拼起来；都做完了，人到齐了等她入席，走到桌边才开席；散了席人还坐着', () => {
  const said = heard();
  const s = world([make({ who: 'erniu', with: ['sanniang'], until: 23, table: { at: [19, 25], w: 12 }, task: { kind: 'steps', list: [sweep1({ prop: 'table' }), sweep1({ spots: [[40, 22]] })] }, done: [['阿锦', '都坐。']] })], { show: D.show });
  assert.ok(until(() => ev(s).st === 'on', 5));
  assert.equal(D.feast(s), null);
  visit(); assert.ok(until(() => ev(s).step === 1, 3));
  assert.deepEqual([D.feast(s).x, D.feast(s).y, D.feast(s).w], [19, 25, 12]);
  assert.equal(D.feast(s).who.length, 0, '人还没来');
  visit((q) => q.st === 'lie'); assert.ok(until(() => ev(s).step === 2, 3));
  go(4);
  assert.equal(said.includes('都坐。'), false, '等她过来');
  const who = D.feast(s).who.map((c) => c.name);
  assert.ok(who.includes('二妞') && who.includes('柳三娘') && who.includes('阿锦') && !who.includes('阿渔'));
  assert.equal(who.includes('阿舟'), false, '他还没回来');
  assert.equal(D.folk, null, '都在桌边，外头不再站着一个');
  assert.match(D.card(s).text, /长桌/);
  const g = D.guide(s);
  assert.ok(g && g.x > 19 * TILE && g.x < 31 * TILE);
  put(g.x, g.y);
  assert.ok(until(() => ev(s).st === 'done', 3));
  assert.equal(said.at(-1), '都坐。');
  go(3);
  assert.ok(D.feast(s).who.length, '散了席还坐着');
  s.tale.home = 24;
  assert.ok(D.feast(s).who.some((c) => c.name === '阿舟'));
});

test('长桌占着两排地方，人绕着走；入席就坐到给她留的位子上；第二天让出来', () => {
  const e = make({ day: 30, who: 'erniu', until: 23, table: { at: [19, 26], w: 11 }, task: { kind: 'steps', list: [sweep1({ prop: 'table' })] } });
  const s = world([e], { day: 30, clock: 14, seed: 7 }), free = (x, y) => G.Map.walkable(G.map, x, y);
  assert.ok(until(() => ev(s).st === 'on', 5));
  assert.ok(free(20, 26) && free(28, 27));
  let sat = null;
  D.show = (lines, done) => { sat = { x: G.player.x, y: G.player.y, dir: G.player.dir }; done(); };
  visit(); assert.ok(until(() => ev(s).step === 1, 4)); go(0.1);
  for (const [x, y] of [[19, 26], [29, 27], [24, 26]]) assert.equal(free(x, y), false, `${x},${y}`);
  assert.equal(free(24, 25) && free(24, 28) && free(30, 26), true);
  put(24 * TILE + 8, 25 * TILE + 8);
  assert.ok(until(() => ev(s).st === 'done', 3));
  const c = { x: (19 + 5.5) * TILE, y: 28 * TILE };
  assert.deepEqual(sat, { x: c.x, y: c.y, dir: 'up' }, '坐在桌子靠外那排的正中，脸朝桌子');
  G.Sim.steer(0, 1); go(1); G.Sim.steer(0, 0);
  assert.ok(G.player.y > c.y + 10, '起身走得开');
  L.EVENTS = []; s.day = 31; s.daily = G.newDaily(31); D.init(s); go(0.2);
  assert.equal(free(20, 26) && free(28, 27), true);
});

// ---------- 对门的面摊 ----------

test('对门的面摊：第 3 天起支着，过节也不挪；柜台走不过去，地图重搭过还是走不过去；长桌摆开就收了', () => {
  const bar = [[16, 26], [17, 26], [18, 26]], shut = () => bar.filter(([x, y]) => !G.Map.walkable(G.map, x, y)).length;
  let s = world([], { day: 2 }); go(0.2);
  assert.equal(D.stall(s), null);
  assert.equal(shut(), 0);
  for (const day of [3, 8, 21]) {
    s = world([], { day }); go(0.2);
    assert.deepEqual([D.stall(s).x, D.stall(s).y], [17, 25], '第 ' + day + ' 天');
    assert.equal(shut(), 3);
    assert.ok(G.Map.walkable(G.map, 17, 25), '三娘站的地方走得到');
  }
  G.map = G.Map.build(s); go(0.2);
  assert.equal(shut(), 3);
  assert.equal(D.cells('village').some((c) => c.y === 26 && c.x >= 16 && c.x <= 18), false, '东西不往柜台里头放');
  s = world([make({ day: 30, until: 23, table: { at: [19, 26], w: 11 }, task: { kind: 'steps', list: [sweep1({}), sweep1({})] } })], { day: 30, clock: 14 });
  assert.ok(until(() => ev(s).st === 'on', 5)); visit(); assert.ok(until(() => ev(s).step === 1, 4)); go(0.1);
  assert.equal(D.stall(s), null);
  assert.equal(shut(), 0);
});

test('三娘来叫人、等着喝汤，都在自己摊子后头', () => {
  let s = world([make({ day: 3, who: 'sanniang', at: 6, post: 'shop' })], { day: 3 }); go(0.1);
  assert.deepEqual(G.Actor.tileOf(D.folk.a), { x: 17, y: 25 });
  s = world([make({ day: 26, task: { kind: 'carry', goal: 3, spots: 'houses', who: ['ajin', 'sanniang', 'qin'] } })], { day: 26 });
  assert.ok(until(() => ev(s).st === 'on', 5));
  const at = D.props.map((p) => [p.who.key, Math.floor(p.x / TILE), Math.floor(p.y / TILE)]);
  assert.deepEqual(at.find((q) => q[0] === 'sanniang').slice(1), [17, 25]);
  assert.ok(at.filter((q) => q[0] !== 'sanniang').every((q) => q[1] > 28), '别人还在各家门口');
});

test('送过几份再读档：剩下的还是没吃着的那几位', () => {
  const s = began({ kind: 'carry', goal: 3, spots: 'houses', who: ['ajin', 'erniu', 'qin'] }, { until: 23 });
  ev(s).n = 1;
  D.init(s);
  assert.deepEqual(D.props.map((p) => p.who.key), ['erniu', 'qin']);
});

test('东西和人都不搁在高东西的正后头：过节的台子、灯、树、屋子会把他们挡住', () => {
  const s = world([make({ day: 21, who: 'qin', post: 'shop', until: 17, task: { kind: 'steps', list: [gather('sweep', { prop: 'note', goal: 1, spots: [[29, 23]] }), Object.assign(gather('sweep', { prop: 'note', goal: 1, spots: [[19, 22]] }), { say: [['阿锦', '……羊想去？']] })] } })], { day: 21, clock: 14 });
  assert.equal(G.Fest.stall(s), 'day');
  const cells = D.cells(['village', 'road', 'shop', 'woods']), behind = (o) => cells.filter((c) => c.y === o.y - 1 && c.x >= o.x && c.x < o.x + (o.w || 1));
  assert.ok(cells.length > 300);
  for (const o of G.map.objects) if (o.tall >= 12) assert.deepEqual(behind(o), [], `${o.kind}@${o.x},${o.y}`);
  assert.deepEqual(behind(Object.assign({}, G.map.decor.fest)), []);
  const g = G.map.gate, under = (c) => c.x >= g.x && c.x < g.x + g.w && c.y < g.y + g.h;
  assert.equal(D.cells([[50, 23], [47, 23], [51, 22]]).some(under), false, '门楼底下看不见');
  assert.ok(until(() => ev(s).st === 'on', 5));
  const seats = [D.folk].concat(D.folk.mates).filter((q) => q.seat).map((q) => q.seat);
  assert.equal(seats.length, 2);
  for (const c of seats) assert.ok(D.cells(['shop', 'road']).some((q) => q.x === c.x && q.y === c.y) && [[29, 23], [19, 22]].some(([x, y]) => G.dist(x, y, c.x, c.y) <= 2), `${c.x},${c.y} 就近挪到露得出来的地方`);
  assert.ok(Math.abs(seats[0].x - seats[1].x) >= 8, '还是一个东头一个西头');
});

// ---------- 开店的时候收起来 ----------

test('店开着、自己走不开：要跑开的事收起来不提，按键也不抢；收了市接着做，直到过了钟点', () => {
  const s = began(gather('pop', { prop: 'bug', goal: 5, spots: 'road' }), { until: 20 });
  s.clock = 12; s.inv.crucian = 5;
  G.Restaurant.setOpen(s, true);
  go(6);
  assert.equal(D.card(s), null);
  assert.equal(D.guide(s), null);
  assert.equal(live().length, 0, '开着店不再往外冒');
  const n = G.Sim.near();
  assert.ok(!n || n.mod !== D);
  G.Restaurant.clear(s); G.Restaurant.init(G.map, s); G.Restaurant.setOpen(s, false);
  go(3);
  assert.ok(D.card(s));
  assert.ok(live().length > 0);
});

test('去了外镇：不来说话，过了钟点也等人回来再说', () => {
  const s = began(gather('still', {}), { until: 6.4 });
  const e = D.today(s);
  s.clock = 8;
  for (let i = 0; i < 90; i++) D.update(1 / 30, s, false);
  assert.equal(ev(s).st, 'on');
  assert.ok(e);
  assert.ok(until(() => ev(s).st === 'late', 8));
});

// ---------- 第 30 天以后 ----------

const job = (id) => make({ id, day: 0, title: '委托' + id });
test('第 30 天以后：先按节气补没见过的，都见过了出街坊的委托，两张里挑一张', () => {
  const list = [2, 5].map((day) => make({ id: 'd' + day, day })), jobs = ['a', 'b', 'c', 'd', 'e'].map(job);
  let s = world(list, { day: 53, jobs, with: (q) => { q.days.seen.d2 = 1; } });
  assert.equal(D.today(s).id, 'd5', '第 53 天和第 5 天是同一个节气');
  s = world(list, { day: 29, jobs, with: (q) => { q.days.seen.d2 = 1; } });
  assert.equal(D.today(s), null, '前三十天照日子来，不补');
  s = world(list, { day: 50, jobs, with: (q) => { q.days.seen.d2 = 1; } });
  assert.equal(D.today(s), null);
  assert.equal(ev(s).offer.length, 2);
  const [a, b] = ev(s).offer;
  assert.notEqual(a, b);
  assert.equal(D.take(s, 'nope'), false);
  assert.equal(D.take(s, a), true);
  assert.equal(D.today(s).id, a);
  assert.equal(s.days.bag.at(-1), b, '没挑的放回袋底');
  assert.ok(until(() => ev(s).st === 'on', 6), '接了就来说');
  assert.equal(s.days.seen[a], undefined, '委托做过还会再来');
});

test('委托的洗牌袋：两张从不一样，一轮里个个轮得到，存档往返不变', () => {
  const jobs = ['a', 'b', 'c', 'd', 'e'].map(job), seen = {};
  const s = world([], { day: 40, jobs });
  let last = [];
  for (let d = 0; d < 12; d++) {
    const two = ev(s).offer.slice();
    assert.equal(new Set(two).size, 2);
    for (const id of two) seen[id] = (seen[id] || 0) + 1;
    assert.notDeepEqual(two.slice().sort(), last.slice().sort());
    last = two;
    s.day++; s.daily = G.newDaily(s.day); D.morning(s);
  }
  assert.equal(Object.keys(seen).length, 5);
  assert.ok(Math.max(...Object.values(seen)) - Math.min(...Object.values(seen)) <= 2, JSON.stringify(seen));
});

test('不挑也行：什么都不会发生', () => {
  const s = world([], { day: 40, jobs: ['a', 'b', 'c'].map(job) }), coins = s.coins;
  go(5); G.Sim.sleep();
  assert.equal(s.coins, coins);
  assert.equal(ev(s).id, '');
});

test('老存档：读进来接着今天那件走；离收尾太近就算了，也不算没赶上', () => {
  const list = [2, 9].map((day) => make({ id: 'd' + day, day }));
  const old = (clock) => { const s = world([], { day: 9, clock, with: (q) => { q.gate.free = 1; } }); const raw = JSON.parse(JSON.stringify(G.Sim.snapshot())); delete raw.daily.event; delete raw.days; L.EVENTS = list; const b = G.deserialize(JSON.stringify(raw)); G.Sim.init(b); G.Home.reset(); G.Actor.place(G.player, 33, 13); return b; };
  let s = old(7);
  assert.equal(D.today(s).id, 'd9');
  assert.ok(until(() => ev(s).st === 'on', 6));
  s = old(10.6);
  assert.equal(D.today(s), null);
  assert.deepEqual(s.days.seen, {});
});

test('when 不合适：有备用的换备用那套，没有就这天给委托', () => {
  let s = world([make({ when: () => false, alt: { title: '备用', task: gather('still', { goal: 1 }) } })]);
  assert.equal(D.today(s).title, '备用');
  until(() => ev(s).st === 'on', 5);
  assert.equal(ev(s).alt, 1);
  s = world([make({ when: () => false })], { jobs: ['a', 'b'].map(job) });
  assert.equal(D.today(s), null);
  assert.equal(ev(s).offer.length, 2);
});

test('secs：在这么多秒里做完算漂亮，慢了也不罚', () => {
  const quick = began(gather('still', { goal: 2, secs: 30 }));
  for (let i = 0; i < 2; i++) { visit(); go(0.05); }
  assert.equal(ev(quick).grade, 2);
  const slow = began(gather('still', { goal: 2, secs: 1 }));
  go(2); for (let i = 0; i < 2; i++) { visit(); go(0.05); }
  assert.equal(ev(slow).grade, 1);
});

test('点人、点东西：走过去；点别处不抢', () => {
  const s = world([make({ at: 6.05, until: 23 })], { clock: 6.05 });
  G.Actor.place(G.player, 39, 14);
  const f = D.folk.a;
  assert.equal(D.pick(f.x, f.y - 12), true);
  assert.ok(G.player.path, '走过去了');
  assert.ok(until(() => ev(s).st === 'on', 8));
  const it = live().sort((a, b) => gap(b) - gap(a))[0];
  G.Actor.stop(G.player); G.player.intent = null;
  assert.equal(D.pick(it.x + 4, it.y - 6), true);
  assert.ok(G.player.path);
  assert.equal(D.pick(it.x + 4, it.y + 60), false);
});

// ---------- 真的剧本：二十八件、二十二张委托。做得成、走得到，daylore.test.js 里有机器人真走一遍 ----------

const SCRIPT = BOOK.events.concat(BOOK.jobs), stepsOf = (e) => (e.task.kind === 'steps' ? e.task.list : [e.task]);
/** 真的剧本里的这一件，到了钟点，人在屋外；st 给了就当已经做到第几步。 */
function real(e, o) {
  const p = Object.assign({ show: null, with: null }, o);
  let day = e.day || 31, s;
  do {
    s = world(BOOK.events, { day, jobs: BOOK.jobs, cast: BOOK.cast, clock: e.at || 6, show: p.show, play: (g, opts, done) => done({ grade: 0, score: 0 }), with(q) {
      for (const x of BOOK.events) if (x.id !== e.id && x.day < q.day) q.days.seen[x.id] = 1;
      if (q.day > 24) q.tale.home = 24;
      if (!e.day) q.buildings.garden = 1;
      if (p.with) p.with(q);
    } });
  } while (!e.day && e.when && !e.when(s) && ++day < 60);
  if (!e.day) ev(s).id = e.id;
  if (p.step != null) Object.assign(ev(s), { st: 'on', step: p.step, n: p.n || 0, grade: p.grade || 1 });
  if (!e.day || p.step != null) D.init(s);
  assert.equal(D.today(s).id, e.id);
  return s;
}
/** 收尾那段话前后，手里各有什么。 */
const purse = (s) => ({ coins: s.coins, lots: s.lots, wood: s.wood, stone: s.stone, inv: Object.assign({}, s.inv), own: Object.assign({}, s.home.own), wear: Object.assign({}, s.bazaar.clothes, s.wear.own), rep: s.rep });
/** 这件事该给的礼一样样都到手了；half 是没赶上。 */
function paid(e, a, b, half, more = 0) {
  const g = e.gift, cut = (n) => (half ? Math.floor(n / 2) : n), at = `${e.id}${half ? ' 没赶上' : ' 做成了'}：`;
  assert.equal(b.coins - a.coins, cut(g.coins) + more, at + '金币');
  assert.ok(Number.isInteger(b.coins));
  assert.equal(b.lots - a.lots, g.lot || 0, at + '签照给');
  assert.equal(b.wood - a.wood, cut(g.wood || 0), at + '木头');
  assert.equal(b.stone - a.stone, cut(g.stone || 0), at + '石头');
  for (const id of Object.keys(g.item || {})) if (G.ITEMS[id]) assert.equal((b.inv[id] || 0) - (a.inv[id] || 0), Math.max(1, cut(g.item[id])), at + id);
  if (g.decor) assert.equal((b.own[g.decor] || 0) - (a.own[g.decor] || 0), 1, at + '家具照给');
  if (g.wear) assert.equal(b.wear[g.wear], 1, at + '衣裳照给');
}

test('真的剧本，每一件都过得了期：时候到了走「没赶上」的话，给一半的礼，签、家具、衣裳照给', (q) => {
  G.CLOTHES.trial = { name: '衣橱里挂着没换的一身', tags: ['spring', 'summer', 'autumn', 'winter'] };
  q.after(() => { delete G.CLOTHES.trial; });
  for (const e of SCRIPT) {
    let a, b, said = 0;
    const s = real(e, { with: (x) => { x.bazaar.clothes.trial = 1; x.home.own.stool = 5; }, show: (lines, done) => { const c = D.script(G.state, lines); for (let l; (l = c.next());) { if (l.ask) c.choose(0); else said++; } a = purse(G.state); done(); b = purse(G.state); } });
    assert.ok(until(() => ev(s).st === 'on', 12), e.id + ' 没开头');
    said = 0;
    if (e.until < G.DAY_END) { s.clock = e.until - 0.01; assert.ok(until(() => ev(s).st === 'late', 20), e.id + ' 没收尾'); assert.ok(said > 0, e.id + ' 没话'); }
    else { a = purse(s); D.settle(s); b = purse(s); assert.equal(ev(s).st, 'late'); }                    // 到半夜的：睡下的时候结清
    paid(e, a, b, true);
    assert.equal(s.days.seen[e.id], e.day ? 2 : undefined, e.id);
    assert.equal(D.props.filter((q) => q.st === 'lie').length, 0, e.id + ' 东西收走了');
    assert.equal(D.card(s), null);
  }
});

test('真的剧本，每一件的礼都给得出；玩得漂亮，金币多给四分之一', () => {
  for (const e of SCRIPT) for (const grade of [1, 2]) {
    let a, b;
    const s = real(e, { step: stepsOf(e).length, grade, show: (lines, done) => { a = purse(G.state); done(); b = purse(G.state); } });
    if (D.guide(s)) put(D.guide(s).x, D.guide(s).y);
    assert.ok(until(() => ev(s).st === 'done', 12), e.id + ' 没收尾');
    paid(e, a, b, false, grade === 2 ? Math.round(e.gift.coins * 0.25) : 0);
    assert.equal(s.days.seen[e.id], e.day ? 1 : undefined);
  }
});

test('真的剧本，停在哪一步读档都接得上：东西还在、横幅说得清、指得出路', () => {
  for (const e of SCRIPT) stepsOf(e).forEach((t, step) => {
    const at = `${e.id} 第 ${step + 1} 步`;
    let s = real(e, { step, n: t.kind === 'gather' && t.goal > 1 ? 1 : 0 });
    go(1);
    const v = JSON.stringify(ev(s)), kept = JSON.parse(JSON.stringify(s));
    s = G.state = kept; G.Sim.init(s); G.Home.reset();
    assert.equal(JSON.stringify(ev(s)), v, at);
    const m = G.map.spots.home; G.Actor.place(G.player, m.x, m.y);
    const c = D.card(s);
    if (t.kind === 'wear' && ev(s).step > step) return;                     // 衣橱里没有应景的，不为难人，直接算她换好了
    assert.ok(c && c.st === 'on' && c.step === step + 1 && c.of === stepsOf(e).length && c.tip, at + ' 横幅');
    go(2.5);
    if (t.kind === 'gather' || t.kind === 'carry') {
      const spot = D.spot();
      assert.ok(live().length || spot, at + ' 东西不见了');
      if (t.kind === 'gather') assert.ok(D.guide(s), at + ' 没指路');
      for (const q of live()) assert.ok(G.Path.find(G.map, m.x, m.y, cellOf(q).x, cellOf(q).y), at + ' 走不到');
    }
  });
});

test('真的剧本：用到的东西都有名字、有画法；来的人都有模样', () => {
  const art = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/art/days.js'), 'utf8'), drawn = new Set([...art.matchAll(/^    (\w+): \{ size:/gm)].map((m) => m[1]).concat('kid', 'firefly'));
  for (const id of Object.keys(D.PROPS)) assert.ok(drawn.has(id), id + ' 还没画');
  for (const e of SCRIPT) {
    for (const key of [e.who].concat(e.with || [], stepsOf(e).flatMap((t) => t.who || []), stepsOf(e).map((t) => t.rival && t.rival.who).filter(Boolean))) assert.ok(BOOK.cast[key] && (BOOK.cast[key].look || BOOK.cast[key].name === G.Story.HIM), `${e.id} ${key}`);
    for (const t of stepsOf(e)) if (t.prop) assert.ok(D.PROPS[t.prop], `${e.id} ${t.prop}`);
  }
});

test('机器人开了 days：一边开店一边把每天的新鲜事做成；默认不理它，过期拉倒', () => {
  const { createBot } = require('./bot.js');
  const play = (opts, n) => {
    const got = { done: [], late: [] }, s = fresh(7);
    G.Sim.init(s);
    for (const k of ['done', 'late']) G.bus.on('day:' + k, (e) => got[k].push(e.id));
    createBot(opts).play(n);
    return Object.assign(got, { served: G.state.stats.served });
  };
  const a = play({ days: true }, 5), b = play({}, 3);
  assert.deepEqual(a.done, BOOK.events.filter((e) => e.day <= 5).map((e) => e.id));
  assert.deepEqual(a.late, []);
  assert.ok(a.served > 200, `五天才接待了 ${a.served} 位`);
  assert.deepEqual([...b.done, ...b.late], ['persimmon'], '不去理它：路过碰巧接着了也算，没接着就过期拉倒');
  assert.ok(b.served > 200, `生意照做，三天接待了 ${b.served} 位`);
});
