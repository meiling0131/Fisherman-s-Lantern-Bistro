'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const T = () => G.Tale;
const W = () => G.Story;

/** 开一局。from 是故事从第几天开始（0 是还没开始），day 是今天第几天。 */
function start(o) {
  const q = Object.assign({ day: 1, from: 1, clock: 6, lv: 1 }, o);
  const s = fresh(1);
  s.day = q.day;
  s.daily = G.newDaily(q.day);
  s.clock = q.clock;
  s.buildings.restaurant = q.lv;
  s.tale.from = q.from;
  G.Sim.init(s);
  return s;
}
function run(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return !cond;
}
const find = (kind) => G.map.objects.find((o) => o.kind === kind);
const size = (lines) => lines.join('').length;

// ---------- 开头 ----------

test('第一次在小屋里醒来，故事开始：那天是寒露，桌上有一封信', () => {
  const s = start({ from: 0 });
  assert.equal(T().mail(s), null);
  G.Home.wake();
  assert.equal(s.tale.from, 1);
  assert.equal(T().mail(s).id, 'leave');
  G.Home.reset();
  G.Home.wake();
  assert.equal(s.tale.from, 1, '醒几回都不会重来');
});

test('旧存档从下一个早上开始，一封都不少', () => {
  const s = start({ day: 8, from: 0, clock: 20 });
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.deepEqual([s.day, s.tale.from], [9, 9]);
  assert.equal(T().mail(s).id, 'leave');
});

test('开场的画面放完了才醒来', () => {
  const s = start({ from: 0 });
  let done = null;
  T().show = (id, fn) => { assert.equal(id, 'prologue'); done = fn; };
  const log = record('home:wake');
  G.Home.wake();
  assert.deepEqual([G.Home.inside, s.tale.from, log.length], [true, 0, 0], '人已经在屋里，钟不走');
  done();
  assert.deepEqual([G.Home.inside, s.tale.from, log.length], [true, 1, 1]);
  T().show = null;
  G.Sim.init(s);
  G.Home.wake();
  assert.equal(log.length, 2, '放过一次就不再放');
});

// ---------- 家书 ----------

test('一年十封信，会试前后没有信；第二年寒露有一张条子', () => {
  const days = W().LETTERS.map((l) => l.day);
  assert.deepEqual(days, [1, 3, 5, 8, 10, 14, 16, 18, 20, 23, 25]);
  const s = start({ day: 25 });
  s.tale.read = 10;
  assert.equal(T().mail(s), null, '他还没回来，就没有条子');
  s.tale.home = 24;
  assert.equal(T().mail(s).id, 'note');
  assert.deepEqual(T().mail(s).replies, []);
});

test('信到了日子才来，没读的压着，一封一封读', () => {
  const s = start({ day: 5 });
  const ids = [];
  while (T().mail(s)) { ids.push(T().mail(s).id); T().read(s, 0); }
  assert.deepEqual(ids, ['leave', 'suzhou', 'huaian']);
  assert.equal(T().read(s, 0), null, '没有信可读');
  assert.equal(s.tale.read, 3);
});

test('回了哪一句，下一封信就接着哪一句说', () => {
  const lines = (pick) => { const s = start({ day: 3 }); T().read(s, pick); return T().mail(s).lines; };
  const a = lines(0), b = lines(1);
  assert.notEqual(a[0], b[0]);
  assert.deepEqual(a.slice(1), b.slice(1));
  const s = start({ day: 3 });
  T().read(s, 1);
  const old = T().letter(s, 0);
  assert.equal(old.said, old.replies[1], '读过的信还能翻出来看，连同回的那句');
});

test('每封信、每句回信都写得短', () => {
  W().LETTERS.forEach((l, i) => {
    const s = start({ day: 25 });
    s.tale.home = 24;
    for (const pick of [0, 1]) {
      if (i) s.tale.said[W().LETTERS[i - 1].id] = pick;
      const m = T().letter(s, i);
      assert.ok(size(m.lines) <= 160, `${l.id} 太长：${size(m.lines)}`);
      assert.ok(m.lines.every((t) => t && !t.includes('*')), l.id);
      assert.ok(m.term && m.where, l.id);
    }
    assert.equal(l.replies.length, l.id === 'note' ? 0 : 2, l.id);
    for (const r of l.replies) assert.ok(r.length <= 10, r);
  });
});

test('随信的东西读完就收下；菜早就会了，换成金币', () => {
  const s = start({ day: 5 });
  T().read(s, 0);
  assert.equal(T().mail(s).gift.icon, 'spice');
  const spice = s.inv.spice || 0;
  const got = T().read(s, 0);
  assert.equal(got.icon, 'spice');
  assert.equal(s.inv.spice, spice + 4);
  assert.match(T().mail(s).gift.text, /鲫鱼青菜汤/);
  assert.equal(s.known.crucian_soup, undefined, '光看一眼还不算');
  T().read(s, 0);
  assert.equal(s.known.crucian_soup, 1);
  const again = start({ day: 5 });
  again.known.crucian_soup = 1;
  again.tale.read = 2;
  const coins = again.coins;
  T().read(again, 0);
  assert.equal(again.coins, coins + 200);
});

// ---------- 捎话的客人 ----------

test('捎话的客人到了日子、中午以后才来，一次来一位', () => {
  const who = (day, clock, met, home) => { const s = start({ day, clock }); (met || []).forEach((id) => { s.tale.met[id] = 1; }); s.tale.home = home || 0; const v = T().visitor(s); return v ? v.id : ''; };
  assert.deepEqual(W().VISITORS.map((v) => v.day), [4, 13, 19, 22]);
  assert.equal(who(3, 12), '');
  assert.equal(who(4, 9), '');
  assert.equal(who(4, 11.5), 'umbrella');
  assert.equal(who(5, 11.5), 'umbrella', '头一天没来成，第二天还来');
  assert.equal(who(13, 12), 'umbrella', '前一位先来');
  assert.equal(who(13, 12, ['umbrella']), 'trader');
  assert.equal(who(25, 12, ['umbrella'], 24), '', '人都回来了，不用捎话了');
  for (const v of W().VISITORS) {
    assert.ok(v.hello.length <= 12, v.hello);
    assert.ok(size(v.lines) <= 90, v.id);
  }
});

test('他进店吃饭，吃完留下话和东西', () => {
  const s = start({ day: 4, clock: 11.1 });
  s.dishes.grilled_fish = 5;
  s.open = true;
  G.Actor.place(G.player, 22, 13);
  const log = record('tale:visit', 'guest:hello');
  assert.ok(run(10, () => G.customers.some((c) => c.msg === 'umbrella')), '一开门就来');
  const c = G.customers.find((q) => q.msg);
  assert.ok(run(20, () => c.state === 'wait' && c.order));
  assert.equal(G.customers.filter((q) => q.msg).length, 1);
  G.Sim.order(c);
  const veg = s.inv.veg || 0;
  assert.ok(run(40, () => s.tale.met.umbrella));
  assert.equal(s.tale.met.umbrella, 4);
  assert.ok((s.inv.veg || 0) > veg);
  const visit = log.find((e) => e.evt === 'tale:visit').p;
  assert.deepEqual([visit.id, visit.name], ['umbrella', '卖伞的老伯']);
  assert.ok(visit.gift.text);
  const n = T().news(s);
  assert.deepEqual([n.name, n.seed, n.gift.text], ['卖伞的老伯', 412, '蔬菜 ×6'], '等手上没事了再把话说给玩家听');
  assert.deepEqual(n.lines, W().VISITORS[0].lines);
  T().init();
  assert.ok(T().news(G.deserialize(G.serialize(s))), '没来得及听就关了网页，或者过了一夜，话还在');
  T().heard(s);
  assert.equal(T().news(s), null, '听过就不再说');
  assert.equal(T().visitor(s), null);
});

test('没招待好也不扣口碑，过一阵子再来', () => {
  const s = start({ day: 4, clock: 11.1 });
  s.inv.crucian = 5;
  s.open = true;
  G.Actor.place(G.player, 22, 13);
  assert.ok(run(10, () => G.customers.some((c) => c.msg)));
  const c = G.customers.find((q) => q.msg), rep = s.rep, lost = s.stats.lost;
  assert.ok(run(20, () => c.state === 'wait'));
  c.souped = true;                          // 别让他先去盛碗汤
  c.patience = 0.01;
  assert.ok(run(5, () => c.state === 'leave'));
  assert.deepEqual([s.stats.lost, s.rep >= rep, s.tale.met.umbrella], [lost, true, undefined]);
  assert.equal(T().visitor(s), null, '不会转身又进来');
  s.clock += 3;
  assert.ok(T().visitor(s));
});

// ---------- 心愿 ----------

const HOPE = {
  glow: (s) => { s.tale.lit = true; },
  hall: (s) => { s.buildings.restaurant = 3; },
  forte: (s) => { s.forte.grilled_fish = 'big'; },
  garden: (s) => { s.buildings.garden = 1; },
  cat: (s) => { s.cat.home = true; },
  pier: (s) => { s.buildings.pier = 1; },
  village: (s) => { s.buildings.house1 = s.buildings.house2 = s.buildings.house4 = 1; },
  stars: (s) => { s.rep = 80; },
  fish: (s) => { for (const sp of Object.keys(G.FISH).slice(0, 10)) s.stats.caught[sp] = 1; },
  father: (s) => { s.story[W().FATHER] = 3; },
  gold: (s) => { s.plaques.shrimp = s.plaques.shell = s.plaques.crucian = 3; },
  tower: (s) => { s.buildings.restaurant = 6; },
};

test('十二桩心愿，各有各的条件；开局一桩都没做成', () => {
  assert.deepEqual(W().HOPES.map((h) => h.id), Object.keys(HOPE));
  const s = start({ day: 3 });
  T().check(s);
  assert.equal(T().count(s), 0);
  for (const id of Object.keys(HOPE)) {
    const q = start({ day: 3 });
    HOPE[id](q);
    T().check(q);
    assert.equal(q.tale.hopes[id], 3, id);
    assert.equal(T().count(q), id === 'tower' ? 2 : 1, id);
  }
  for (const h of W().HOPES) assert.ok(h.text.length <= 16 && h.coins > 0 && h.walk.length >= 2, h.text);
});

test('差一点都不算', () => {
  const s = start({ day: 3 });
  s.buildings.restaurant = 2;
  s.buildings.house1 = 3; s.buildings.house2 = 1;
  s.rep = 79;
  for (const sp of Object.keys(G.FISH).slice(0, 9)) s.stats.caught[sp] = 4;
  s.stats.caught.lobster = 0;
  s.story[W().FATHER] = 2;
  Object.assign(s.plaques, { shrimp: 3, shell: 3, crucian: 2 });
  T().check(s);
  assert.deepEqual(s.tale.hopes, {});
});

test('做成一桩：记下哪天，给钱，只给一回；以后掉下来也不收回', () => {
  const s = start({ day: 4 });
  const log = record('tale:hope');
  s.rep = 85; s.cat.home = true;
  const coins = s.coins;
  T().check(s);
  T().check(s);
  assert.equal(log.length, 1, '一起做成的一起说');
  assert.deepEqual(log[0].p.ids.sort(), ['cat', 'stars']);
  assert.equal(s.coins, coins + log[0].p.coins);
  s.rep = 20;
  T().check(s);
  assert.equal(s.tale.hopes.stars, 4);
  assert.equal(T().hopes(s).filter((h) => h.day).length, 2);
});

test('看过心愿单才开始算；到第 3 天，没看过也算', () => {
  const s = start({ day: 2 });
  s.cat.home = true;
  T().check(s);
  assert.equal(T().count(s), 0);
  s.flags.hopes = true;
  T().check(s);
  assert.equal(T().count(s), 1);
  const q = start({ day: 3 });
  q.cat.home = true;
  T().check(q);
  assert.equal(T().count(q), 1);
  const none = start({ day: 9, from: 0 });
  none.cat.home = true;
  T().check(none);
  assert.equal(T().count(none), 0, '故事还没开始');
});

test('点过渔火就记着；世界在跑的时候，心愿自己会勾上', () => {
  const s = start({ day: 3, clock: 12 });
  s.glow = 100;
  s.dishes.grilled_fish = 9;
  G.Actor.place(G.player, 22, 13);
  assert.equal(G.Sim.light(), true);
  assert.equal(s.tale.lit, true);
  run(0.2);
  assert.equal(s.tale.hopes.glow, 3);
});

test('夜里客人寻着河灯来：亮一盏多百分之一', () => {
  const s = start({ day: 5, clock: 19 });
  s.inv.crucian = 9;
  G.Actor.place(G.player, 22, 13);
  const base = G.Restaurant.arrivalRate(s, 19), noon = G.Restaurant.arrivalRate(s, 12);
  for (const h of W().HOPES) s.tale.hopes[h.id] = 1;
  assert.ok(Math.abs(G.Restaurant.arrivalRate(s, 19) / base - 1.12) < 1e-9);
  assert.equal(G.Restaurant.arrivalRate(s, 12), noon);
});

// ---------- 他回来的那晚 ----------

const eve = (o) => start(Object.assign({ day: 24, clock: 20.1 }, o));
/** 船已经到了，接上人，坐进店里。 */
function seated(o) {
  const s = eve(o);
  run(0.2);
  T().meet(s);
  return s;
}

test('中秋那晚收了摊，过了 20 点船就来，钟停住', () => {
  const s = eve({ clock: 19.9 });
  const log = record('tale:boat');
  run(1);
  assert.equal(T().night, null, '还早');
  assert.ok(run(10, () => T().night));
  assert.equal(log.length, 1);
  assert.ok(find('skiff'), '渡口多了一条船');
  const at = s.clock;
  run(20);
  assert.equal(s.clock, at);
});

test('没到日子、他已经回来了、故事没开始：船都不来', () => {
  for (const o of [{ day: 23 }, { day: 24, from: 0 }]) { eve(o); run(3); assert.equal(T().night, null); }
  const s = eve();
  s.tale.home = 12;
  run(3);
  assert.equal(T().night, null);
});

test('店还开着就等一等；到 23 点不等了，吃着的照样付钱', () => {
  const s = eve({ clock: 22.9 });
  s.dishes.grilled_fish = 3;
  s.open = true;
  G.Actor.place(G.player, 22, 13);
  const c = G.Restaurant.spawn('traveler', { from: { x: 23, y: 20 } });
  assert.ok(run(3, () => c.state === 'wait' || c.state === 'decide' || c.state === 'toSeat'));
  assert.equal(T().night, null);
  Object.assign(c, { state: 'eat', t: 99, order: 'grilled_fish', paid: { price: 16, tip: 0 } });
  const coins = s.coins;
  assert.ok(run(10, () => T().night));
  assert.deepEqual([G.customers.length, s.open, s.coins], [0, false, coins + 16]);
});

test('错过了那天，之后哪晚都补上', () => {
  eve({ day: 27 });
  assert.ok(run(1, () => T().night));
});

test('船来以后不能开门，也不催着补料、开店、抽签', () => {
  const s = eve();
  run(0.2);
  G.Sim.toggleOpen();
  assert.equal(s.open, false);
  s.glow = 100;
  assert.equal(G.Sim.light(), false);
  assert.equal(G.Hours.due(s), '');
  assert.equal(G.Sim.restock(), null);
  const g = G.Sim.guide();
  assert.equal(g.obj.kind, 'skiff');
  assert.equal(g.label, '接阿舟');
});

test('走到船边，接上他；他坐进店里，点一碗鱼汤', () => {
  const s = eve();
  s.known.crucian_soup = 1;
  Object.assign(s.inv, { crucian: 3, veg: 3 });
  run(0.2);
  const log = record('tale:meet', 'tale:seat');
  G.Sim.navigate(G.Sim.guide());
  assert.ok(run(30, () => T().night.guest));
  assert.deepEqual(log.map((e) => e.evt), ['tale:meet', 'tale:seat']);
  const c = T().night.guest;
  assert.deepEqual([c.home, c.state, c.want], [true, 'wait', 'crucian_soup']);
  assert.equal(find('skiff').empty, true, '船还在，人下来了');
  const step = G.Sim.next();
  assert.deepEqual([step.kind, step.id], ['cook', 'crucian_soup']);
  run(60);
  assert.equal(c.state, 'wait', '他不会等急');
});

test('有画面的时候，等画面放完再往下走', () => {
  const s = eve();
  const seen = [];
  T().show = (id, done) => { seen.push(id); done(); };
  run(0.2);
  T().meet(s);
  T().show = null;
  assert.deepEqual(seen, ['meet', 'walk']);
  assert.ok(T().night.guest);
});

test('还没学会青菜汤，就做大锅鱼汤', () => {
  const s = seated();
  assert.equal(T().night.guest.want, 'big_soup');
  assert.ok(G.hasItems(s, G.RECIPES.big_soup.needs), '料不够，他从船上拎来');
});

test('料用掉了也不会卡住', () => {
  const s = seated();
  s.inv = {};
  run(0.2);
  assert.ok(G.hasItems(s, G.RECIPES.big_soup.needs));
});

test('一定要亲手现做：台上现成的不算，雇员不插手', () => {
  const s = eve();
  s.dishes.big_soup = 3;
  s.buildings.house1 = 2;
  G.Residents.sync(s);
  G.Residents.assign(s, s.residents[0].id, 'chef');
  G.Residents.assign(s, s.residents[1].id, 'waiter');
  G.Residents.init(G.map, s);
  run(0.2);
  T().meet(s);
  const c = T().night.guest;
  run(15);
  assert.deepEqual([c.order, s.dishes.big_soup, s.stove.queue.length], [null, 3, 0]);
  assert.equal(G.Sim.next().kind, 'cook', '有雇员也喊自己来');
  G.Cooking.wok(s, 'big_soup', 1, 1);
  assert.equal(c.order, 'big_soup');
  run(10);
  assert.equal(c.state, 'wait', '服务员也不端');
  assert.equal(G.Sim.next().kind, 'serve');
});

test('端上桌，故事走完：记下那天，他留下来，钟接着走', () => {
  const s = seated();
  const log = record('tale:home');
  s.cat.home = true;
  G.Cooking.wok(s, 'big_soup', 1, 2);
  const seen = [];
  T().show = (id, done, o) => { seen.push([id, o && o.grade]); done(); };
  G.Sim.navigate(G.Sim.next());
  assert.ok(run(30, () => s.tale.home));
  T().show = null;
  assert.deepEqual(seen, [['feast', 2]]);
  assert.deepEqual([s.tale.home, T().night, G.customers.length, log.length], [24, null, 0, 1]);
  assert.equal(find('skiff'), undefined);
  assert.ok(T().zhou, '他留在店门口');
  const at = s.clock;
  run(1);
  assert.ok(s.clock > at);
  assert.ok(G.Sim.sleep(), '这才上床睡觉');
  G.Sim.nextDay();
  assert.equal(T().mail(s).id, 'leave', '没读的信还在');
});

test('他来之前上不了床：改去渡口等', () => {
  const s = eve({ clock: 18.5 });
  G.Home.enter();
  assert.equal(G.Sim.sleep(), null);
  assert.deepEqual([G.Sim.dayOver, G.Home.inside, s.clock], [false, false, 20]);
  assert.ok(T().night);
  G.Home.enter();
  assert.equal(G.Sim.sleep(), null, '船到了也不许睡');
  assert.equal(s.day, 24);
});

test('走到一半刷新：当晚从船来重新开始', () => {
  const s = seated();
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(back);
  assert.equal(T().night, null);
  assert.ok(run(1, () => T().night));
  assert.equal(T().night.stage, 'boat');
  assert.equal(s.tale.home, 0);
});

// ---------- 第二年 ----------

test('回来以后，每天傍晚他到店门口点灯，渔火添三成，一天一回', () => {
  const s = start({ day: 26, clock: 17 });
  s.tale.home = 24;
  const log = record('tale:lamp');
  assert.equal(T().zhou, null);
  assert.ok(run(60, () => log.length));
  assert.ok(s.clock >= 18 && s.clock < 18.5);
  assert.equal(s.glow, 30);
  run(20);
  assert.equal(log.length, 1);
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  G.Sim.init(back);
  run(5);
  assert.ok(T().zhou, '读档回来他还在');
  assert.equal(log.length, 1, '不会再添一回');
});

test('点他，他说句话', () => {
  const s = start({ day: 26, clock: 20 });
  s.tale.home = 24;
  run(1);
  const log = record('tale:chat'), z = T().zhou.actor;
  G.Sim.tap(z.x, z.y - 6);
  assert.equal(log.length, 1);
  const said = W().CHAT.concat(G.ZhouLore.LAMP);              // 原来那几句，加上他回来以后添的
  assert.ok(said.includes(log[0].p.text), log[0].p.text);
  for (const t of said) assert.ok(t.length <= 18, t);
});

// ---------- 画面上的话 ----------

test('每一幕都有话可说，一句不超过两行', () => {
  const all = [];
  for (const day of [1, 12]) { const s = start({ day, from: 0 }); all.push(...W().scene('prologue', s)); }
  for (const pick of [0, 1]) {
    for (const full of [false, true]) {
      const s = eve();
      s.tale.said.near = pick;
      if (full) { for (const h of W().HOPES) s.tale.hopes[h.id] = 3; s.tale.met.porter = 22; }
      for (const id of ['meet', 'walk']) { const list = W().scene(id, s); assert.ok(list.length >= 2, id); all.push(...list); }
      for (const grade of [0, 1, 2]) all.push(...W().scene('feast', s, { grade }));
    }
  }
  for (const id of G.Town.IDS) for (const back of [false, true]) for (const been of [1, 2]) { const s = start(); s.towns[id].been = been; const list = W().scene('ride', s, { id, back }); assert.ok(list.length && list.every((l) => l.hold > 1), '赶路的话自己往下走'); all.push(...list); }
  for (const b of all) {
    assert.ok(b.pic, JSON.stringify(b));
    assert.ok(b.text.length <= 38, `太长：${b.text}`);
    assert.ok(['', '阿渔', '阿舟', '老周'].includes(b.who), b.who);
    assert.ok(!/undefined|NaN/.test(b.text), b.text);
  }
  assert.ok(W().scene('prologue', start({ from: 0 })).length <= 12, '开场别太长');
});

test('做成的心愿，回家路上一桩一桩都提到', () => {
  const s = eve();
  const hopes = () => [...new Set(W().scene('walk', s).map((b) => b.hope).filter(Boolean))];
  assert.deepEqual(hopes(), []);
  s.tale.hopes = { cat: 6, garden: 5, tower: 20 };
  assert.deepEqual(hopes(), ['garden', 'cat', 'tower']);
});

test('每天早上都有一句话', () => {
  assert.equal(W().MORNINGS.length, 24);
  for (const t of W().MORNINGS) assert.ok(t && t.length <= 20, t);
});

// ---------- 旧存档 ----------

test('旧存档里的渔夫阿舟改叫老周，交情都带过来；叫阿舟的居民换个名字', () => {
  const old = JSON.parse(G.serialize(fresh()));
  delete old.tale;
  old.day = 6;
  old.regulars = { 渔夫阿舟: 7, 行商小满: 3 };
  old.story = { 渔夫阿舟: 2 };
  old.residents = [{ id: 1, name: '阿舟', look: { hair: 2 }, house: 'house1', job: null }, { id: 2, name: '杏儿', look: { hair: 1 }, house: 'house1', job: null }];
  const s = G.deserialize(JSON.stringify(old));
  assert.deepEqual(s.regulars, { 渔夫老周: 7, 行商小满: 3 });
  assert.deepEqual(s.story, { 渔夫老周: 2 });
  assert.ok(!s.residents.some((r) => r.name === '阿舟'));
  assert.equal(new Set(s.residents.map((r) => r.name)).size, 2);
  assert.deepEqual(s.tale, G.newState().tale);
  assert.ok(G.REGULARS.some((g) => g.name === W().FATHER));
  assert.ok(!G.NAMES.includes('阿舟') && !G.NAMES.includes('小满'));
  assert.equal(new Set(G.NAMES).size, G.NAMES.length);
});

test('只在屋里醒来、读过信，还算没玩过', () => {
  const s = start({ from: 0 });
  G.Home.wake();
  T().read(s, 1);
  assert.equal(G.isBlank(s), true);
});

test('心愿单上写着做到哪儿了、怎么做', () => {
  const s = start();
  s.buildings.house1 = 1;
  s.buildings.house2 = 2;
  s.cat.fed = 2;
  const get = (id) => T().hopes(s).find((h) => h.id === id);
  assert.deepEqual(get('village').at, [2, 3], '盖了两间，还差一间');
  assert.deepEqual(get('fish').at, [0, 10]);
  assert.deepEqual(get('hall').at, [1, 3]);
  assert.deepEqual(get('cat').at, [2, G.Events.CAT_TAME]);
  assert.equal(get('garden').at, null, '一下就做成的，不用数');
  for (const h of T().hopes(s)) assert.ok(h.how.length > 3 && h.how.length <= 16, `${h.id} 怎么做：${h.how}`);
});

test('回头再看开场，说的还是头一天的话', () => {
  const s = start(), first = G.Story.scene('prologue', G.newState()).map((l) => l.text);
  s.day = 12;
  assert.deepEqual(G.Story.scene('prologue', s).map((l) => l.text), first);
  const old = G.newState();
  old.day = 9;
  assert.notDeepEqual(G.Story.scene('prologue', old).map((l) => l.text), first, '开了几天店的老存档，说法不一样');
});

test('打烊时知不知道明早有信', () => {
  const at = (day, read) => { const s = start({ day }); s.tale.read = read; return T().coming(s); };
  assert.equal(at(1, 1), false);
  assert.equal(at(2, 1), true, '第 3 天有信');
  assert.equal(at(3, 1), false, '今天这封还没读，先不说下一封');
  assert.equal(at(7, 3), true);
  assert.equal(at(24, 10), false, '留的条子不算');
  assert.equal(T().coming(start({ day: 9, from: 0 })), false);
});

test('那碗汤做得怎么样，记下来，以后重看还是那几句', () => {
  const s = start({ day: 24, clock: 20 });
  s.known.big_soup = 1;
  T().arrive(s);
  T().meet(s);
  T().cooked({ id: T().night.dish, grade: 0 });
  T().fed();
  assert.ok(run(5, () => s.tale.home));
  assert.equal(s.tale.grade, 0);
});
