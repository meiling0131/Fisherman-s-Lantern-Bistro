'use strict';
// 小屋里的别人：到院子里坐的来客，天刚亮在院子里忙活的阿舟，晒太阳、扑蝴蝶的猫。谁什么时候在、待在哪儿、点了有没有回应。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');
require('../js/ui/furnlife.js');                  // 晚到的，不碰 DOM，这儿自己装上

const DT = 0.05, H = G.Home, D = G.Decor, F = G.HomeFolk;

/** 第 26 天，小屋五级，天晴。cats 是几只猫（头一只是大猫），home 是他回来了没有。 */
function start(o) {
  const q = Object.assign({ day: 26, clock: 6, lv: 6, cot: 5, cats: 0, home: 0, weather: '晴天' }, o), s = fresh(3);
  s.day = q.day; s.daily = G.newDaily(q.day); s.clock = q.clock; s.daily.weather = q.weather;
  s.buildings.restaurant = q.lv; s.buildings.cottage = q.cot;
  s.tale.from = 1; s.tale.read = 9; s.tale.home = q.home; s.gate.free = 1;
  Object.assign(s.flags, { in_wing: true, in_yard: true });
  if (q.cats) Object.assign(s.cat, { home: true, fed: 3, love: 5, name: '大福' });
  for (let i = 1; i < q.cats; i++) s.cats.push({ id: 'k' + i, name: ['年糕', '乌云', '花卷'][i - 1], coat: ['white', 'tux', 'calico'][i - 1], temper: ['naughty', 'sleepy', 'shy'][i - 1], fish: 'carp', love: 2, day: 1 });
  G.Sim.init(s);
  return s;
}
const run = (seconds, cond) => { for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; } return false; };
const set = (s, id, x, y, r) => { D.give(s, id); assert.ok(D.put(s, id, x, y, r), `${id} 摆不下：${D.why(s, id, x, y, null, r)}`); };
const yard = () => H.map.rooms.find((q) => q.out);
const tile = (a) => G.Actor.tileOf(a);
const outdoors = (a) => { const q = yard(), t = tile(a); return t.x >= q.x && t.x < q.x + q.w; };
const free = (a) => { const t = tile(a); return !!H.map.open[t.y * H.map.w + t.x]; };
const him = () => F.list.find((q) => q.id === 'zhou');
const obj = (kind) => H.map.objects.find((o) => o.kind === kind);
/** 今早有人来串门：说起的是 near 那件。 */
const call = (s, id = 'father') => { s.daily.decor.call = id; s.daily.decor.gave = 'shrimp'; };

// ---------- 猫 ----------

test('院子里白天有一只猫：天晴、五点以前、有院子才来；跟睡在篮子里的不是同一只', () => {
  const s = start({ cats: 3 });
  assert.ok(G.Cats.yard(s) && G.Cats.guest(s));
  for (let day = 25; day < 40; day++) { s.day = day; assert.notEqual(G.Cats.yard(s).id, G.Cats.guest(s).id, `第 ${day} 天`); }
  const at = (more) => { const t = start(Object.assign({ cats: 3 }, more)); return G.Cats.yard(t); };
  assert.equal(at({ weather: '小雨' }), null, '下雨不出去');
  assert.equal(at({ clock: 17.5 }), null, '天要黑了，不待在院子里');
  assert.ok(at({ clock: 13 }));
  assert.equal(at({ cot: 4 }), null, '还没有院子');
  assert.equal(at({ cats: 0 }), null);
});

test('只有一只猫：隔天到院子里来，来的早上篮子空着；不来的早上睡在篮子里', () => {
  const s = start({ cats: 1 }), out = [];
  for (let day = 25; day < 31; day++) { s.day = day; out.push(!!G.Cats.yard(s)); assert.equal(!!G.Cats.guest(s), !G.Cats.yard(s), `第 ${day} 天，不会两处都有`); }
  assert.equal(out.filter(Boolean).length, 3);
  const old = start({ cats: 1, cot: 3 });
  for (let day = 25; day < 31; day++) { old.day = day; assert.ok(G.Cats.guest(old), '没有院子，天天早上在篮子里'); }
});

test('猫一直待在院子里走得到的格子上，晒太阳、舔毛、扑蝴蝶、走一走，样样都做；冬天没有蝴蝶', () => {
  const s = start({ cats: 3 });
  H.wake();
  const c = F.cat, did = new Set();
  assert.equal(c.id, G.Cats.yard(s).id);
  for (let t = 0; t < 400; t += DT) {
    G.Sim.update(DT);
    did.add(F.cat.act);
    if (!c.hop) assert.ok(outdoors(c.actor) && free(c.actor), JSON.stringify([c.act, tile(c.actor)]));
    if (c.act === 'hunt') assert.ok(F.fly && outdoors(F.fly), '蝴蝶也在院子里');
  }
  assert.deepEqual([...did].sort(), ['groom', 'hunt', 'stroll', 'sun']);
  const look = G.Year.look;
  G.Year.look = () => 'snow';
  try {
    start({ cats: 3 }); H.wake();
    run(200, () => { assert.notEqual(F.cat.act, 'hunt'); return false; });
    assert.equal(F.fly, null);
  } finally { G.Year.look = look; }
});

test('点院子里的猫：它等着你走过来，摸到了涨亲密度；再点还是呼噜一声', () => {
  const s = start({ cats: 2 }), log = record('cat:pet');
  H.wake();
  run(6);
  const c = F.cat, had = G.Cats.get(s, c.id).love;
  G.Sim.visit(obj('cat'));
  assert.equal(G.player.intent.type, 'use');
  assert.ok(run(60, () => log.length === 1), '走到跟前摸着了');
  assert.deepEqual([log[0].p.first, log[0].p.nest, G.Cats.get(s, c.id).love], [true, true, had + 1]);
  assert.ok(G.dist(G.player.x, G.player.y, c.actor.x, c.actor.y) < 30, '就在脚边');
  assert.match(H.near().label, /^摸摸/);
  H.use(obj('cat'));
  assert.deepEqual([log.length, log[1].p.first], [2, false]);
});

test('在院子里的那只，客栈里就没有它；出门以后它从小屋门口走回去', () => {
  const s = start({ cats: 3, clock: 13 });
  H.enter();
  const id = F.cat.id, c = () => G.Cats.list.find((q) => q.id === id);
  assert.ok(c().away && G.Cats.where(id) === null);
  assert.match(G.Cats.doing(s, id), /院/);
  H.leave();
  assert.equal(F.cat, null);
  run(0.2);
  assert.ok(!c().away && G.dist(c().actor.x, c().actor.y, G.player.x, G.player.y) < 48);
});

// ---------- 来串门的 ----------

test('来串门的先在屋里打招呼，过一会儿自己走到院子里，找空着的凳子坐', () => {
  const s = start();
  set(s, 'screen', 8, 8); set(s, 'stone_table', 44, 9);
  call(s);
  H.wake();
  const g = H.guest;
  assert.ok(g && !outdoors(g.actor), '先在屋里');
  run(3);
  assert.ok(!outdoors(g.actor) && !g.actor.moving);
  assert.ok(run(60, () => g.on), '走到院子里坐下了');
  assert.deepEqual([g.on.id, outdoors(g.actor)], ['stone_table', true]);
  // 点那张桌子就是点人；到了院子，话多一句
  const said = record('home:say');
  G.Actor.place(G.player, 46, 12);
  assert.equal(H.pick(45.5 * 16, 10 * 16).kind, 'guest');
  G.Sim.visit(obj('guest'));
  assert.ok(run(20, () => said.length));
  assert.ok(said[0].p.text.length <= 44 && !D.caller(s).lines.includes(said[0].p.text), said[0].p.text);
  // 有人坐着，她就坐不下
  const toast = record('toast');
  H.use(H.map.objects.find((o) => o.id === 'stone_table'));
  assert.ok(!H.seat && /坐着/.test(toast.at(-1).p.text), JSON.stringify(toast));
});

test('月亮椅坐得下两个人：来的人坐一头，她点空着的那头坐上去；点他还是说话', () => {
  const s = start();
  G.FURNITURE.pz_moon && D.give(s, 'pz_moon');
  for (let r = 0; r < 4; r++) {
    s.home.put = []; F.clear(); H.seat = null;
    set(s, 'pz_moon', 42, 7, r);
    call(s); H.wake(); H.waking = 0;
    const g = H.guest, moon = () => H.map.objects.find((o) => o.id === 'pz_moon');
    assert.ok(run(90, () => g.on), `朝 ${r}：走过去坐下了`);
    const o = moon(), hit = (x, y) => H.pick(x * 16 + 8, y * 16 + 8).kind, ends = r % 2 ? [[o.x, o.y], [o.x, o.y + 2]] : [[o.x, o.y], [o.x + 2, o.y]];
    assert.deepEqual(ends.map(([x, y]) => hit(x, y)).sort(), ['furn', 'guest'], `朝 ${r}：一头是人，一头空着`);
    const toast = record('toast');
    G.Actor.place(G.player, 46, 12);
    H.use(o);
    assert.equal(H.seat, o, `朝 ${r}：挨着坐下了`);
    assert.ok(!toast.some((e) => /坐着呢/.test(e.p.text)));
    run(5);
    assert.ok(g.on === o && H.seat === o, '两个人都还坐着');
    H.leave();
  }
});

test('走到半路点他，他站住等着；说完了再接着走', () => {
  const s = start();
  set(s, 'stone_table', 44, 9);
  call(s);
  H.wake();
  const g = H.guest, said = record('home:say');
  assert.ok(run(40, () => g.actor.moving), '动身了');
  G.Sim.visit(obj('guest'));
  run(0.3);
  const at = tile(g.actor);
  assert.ok(run(30, () => said.length), '走到跟前说上话了');
  assert.deepEqual(tile(g.actor), at, '站着没动');
  assert.ok(run(60, () => g.on), '说完接着走，还是坐下了');
});

test('院子里没有凳子就站到树下；下雨不出去；没有院子的还跟从前一样站着', () => {
  let s = start();
  call(s); H.wake();
  assert.ok(run(60, () => outdoors(H.guest.actor) && !H.guest.actor.moving));
  assert.ok(!H.guest.on && free(H.guest.actor));
  for (const o of [{ weather: '小雨' }, { cot: 4 }, { cot: 3 }]) {
    s = start(o);
    call(s); H.wake();
    const at = tile(H.guest.actor);
    run(60);
    assert.deepEqual(tile(H.guest.actor), at, JSON.stringify(o));
  }
});

test('她先坐了那张，来的人换一张；两个人不挤一处', () => {
  const s = start({ home: 24 });
  set(s, 'stone_table', 44, 9); set(s, 'arbor', 38, 9);
  call(s);
  H.wake();
  run(2);
  G.Actor.place(G.player, 45, 11);
  H.use(H.map.objects.find((o) => o.id === 'stone_table'));
  assert.equal(H.seat.id, 'stone_table');
  run(90, () => F.list.every((g) => outdoors(g.actor) && !g.actor.moving && g.out));
  assert.ok(F.list.every((g) => !g.on || g.on.id === 'arbor'), '没有坐到她身上');
  assert.equal(new Set(F.list.map((g) => JSON.stringify(tile(g.actor)))).size, F.list.length);
  assert.equal(F.list.filter((g) => g.on).length, 1);
});

// ---------- 他 ----------

test('他没回来以前，院子里没有他；回来以后，天刚亮在井边，过一会儿坐下歇着', () => {
  let s = start();
  set(s, 'stone_table', 44, 9);
  H.wake();
  assert.equal(him(), undefined);
  s = start({ home: 24 });
  set(s, 'stone_table', 44, 9);
  H.wake();
  const w = obj('well');
  assert.ok(G.dist(tile(him().actor).x, tile(him().actor).y, w.x + 1, w.y + 1) <= 2.3, '在井边');
  assert.ok(run(60, () => him().on), '坐下了');
  const said = record('home:say');
  G.Actor.place(G.player, 45, 12);
  G.Sim.visit(H.map.objects.find((o) => o.who === him()));
  assert.ok(run(20, () => said.length));
  assert.equal(said[0].p.name, G.Story.HIM);
});

test('他白天在学里：九点以后回屋，院子里没有他；下雨在厢房里；外头有他的事，院子里就没有第二个他', () => {
  start({ home: 24, clock: 10 }); H.enter();
  assert.equal(him(), undefined);
  start({ home: 24, clock: 8 }); H.enter();
  assert.ok(him());
  start({ home: 24, weather: '小雨' }); H.wake();
  const q = H.map.rooms.find((r) => r.id === 'wing'), t = tile(him().actor);
  assert.ok(t.x >= q.x && t.x < q.x + q.w, JSON.stringify(t));
  start({ home: 24, cot: 4 }); H.wake();
  assert.equal(him(), undefined, '没院子就跟从前一样');
  const today = G.Days.today;
  try {
    G.Days.today = () => ({ id: 'lunchbox', who: 'azhou', task: () => ({}) });
    start({ home: 24 }); H.wake();
    assert.equal(him(), undefined);
    G.Days.today = () => ({ id: 'school', who: 'erniu', task: { who: ['azhou', 'doubao'] } });
    start({ home: 24 }); H.wake();
    assert.equal(him(), undefined);
  } finally { G.Days.today = today; }
});

test('他说的话：晴天、雨天、四季、摆了什么，都有的说；每句不过 34 个字，一早上不重样', () => {
  const look = G.Year.look, all = new Set();
  try {
    for (const season of ['spring', 'summer', 'autumn', 'snow']) for (const weather of ['晴天', '小雨']) for (const full of [false, true]) {
      G.Year.look = () => season;
      const s = start({ home: 24, cats: 3, weather });
      if (full) for (const [id, x, y] of [['clothesline', 44, 6], ['henhouse', 48, 12], ['hammock', 38, 12], ['string_lights', 42, 2], ['arbor', 38, 8]]) set(s, id, x, y);
      H.wake();
      const said = record('home:say'), n = him().lines.length;
      assert.ok(n >= 4, `${season} ${weather} 只有 ${n} 句`);
      for (let i = 0; i < n; i++) H.use(H.map.objects.find((o) => o.who === him()));
      assert.equal(new Set(said.map((e) => e.p.text)).size, n);
      for (const e of said) { assert.ok(e.p.text.length <= 34, e.p.text); all.add(e.p.text); }
    }
  } finally { G.Year.look = look; }
  assert.ok(all.size >= 12, [...all].join('\n'));
});

test('歇课那天：八点前还在院子里，出门转去了院子里就没有他；不说「学里还早」', () => {
  const s = start({ home: 24, clock: 7 });
  s.day = 25; s.daily = G.newDaily(25);
  assert.equal(G.Zhou.off(s), true);
  H.wake();
  assert.ok(him());
  assert.ok(him().lines.length >= 4);
  assert.ok(!him().lines.some((t) => t.includes('学里还早')), '今天不用去学里');
  F.clear(); s.clock = 8.5; H.enter();
  assert.equal(him(), undefined, '八点出门，在村里转悠');
  F.clear(); s.clock = 7.5; G.Tale.zhou = { actor: G.Actor.create('resident', 0, 0), way: 'off' }; H.enter();
  assert.equal(him(), undefined, '人在外头了');
  G.Tale.zhou = null;
});

test('点他：先说一句，紧接着再点就是给他换衣裳；关了再点，接着说下一句', () => {
  start({ home: 24 });
  H.wake();
  const said = record('home:say'), open = record('ui:open'), o = H.map.objects.find((q) => q.who === him());
  G.Zhou.panel = true;
  try {
    H.use(o); assert.deepEqual([said.length, open.length], [1, 0]);
    H.use(o); assert.deepEqual([said.length, open.length], [1, 1]);
    assert.equal(open[0].p.panel, 'zhou');
    H.use(o); assert.deepEqual([said.length, open.length], [2, 1]);
    assert.notEqual(said[0].p.text, said[1].p.text);
  } finally { G.Zhou.panel = false; }
});

// ---------- 屋子变了 ----------

test('布置完了：凳子收走，人不会坐在空气上；已经在院子里的还在院子里', () => {
  const s = start({ home: 24, cats: 2 });
  set(s, 'stone_table', 44, 9); set(s, 'arbor', 38, 9);
  call(s);
  H.wake();
  assert.ok(run(90, () => F.list.length === 2 && F.list.every((g) => g.on)));
  while (s.home.put.length) D.take(s, 0);
  H.refresh();
  for (const g of F.list) assert.ok(!g.on && outdoors(g.actor) && free(g.actor), g.id);
  assert.ok(outdoors(F.cat.actor) && free(F.cat.actor));
  assert.equal(H.map.objects.filter((o) => o.live).length, 3);
  // 摆满一院子，也各有各的落脚处
  for (let i = 0; i < 30; i++) { D.give(s, 'bench'); const at = D.spot(s, 'bench', { x: 38 + (i * 5) % 12, y: 4 + (i * 3) % 9 }); if (at) D.put(s, 'bench', at.x, at.y); }
  H.refresh();
  run(30);
  for (const g of F.list) assert.ok(g.on || free(g.actor), g.id);
  assert.ok(F.cat.hop || free(F.cat.actor));
});

test('出了门，人和猫都不留在屋里；存档里一个字也不多', () => {
  const s = start({ home: 24, cats: 2 });
  call(s);
  const before = G.serialize(s);
  H.wake();
  run(20);
  assert.ok(F.list.length === 2 && F.cat);
  const after = JSON.parse(G.serialize(s)), was = JSON.parse(before);
  assert.deepEqual(Object.keys(after.home), Object.keys(was.home));
  H.leave();
  assert.deepEqual([F.list.length, F.cat, F.fly, H.guest], [0, null, null, null]);
});
