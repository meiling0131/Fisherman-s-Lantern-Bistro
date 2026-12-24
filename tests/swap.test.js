'use strict';
// 田头换东西：不营业的时候街坊走到田头，拿自家的东西换地里的菜。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const W = G.Swap, F = G.Farm;
/** 开了地、收过 got 里这几样菜的村子，人站在田头。 */
function world({ day = 9, clock = 6.5, got = ['greens', 'radish'], edit } = {}) {
  const s = fresh(5);
  s.day = day; s.clock = clock; s.tale.from = 1; s.tale.read = 9; s.gate.free = s.side.free = 1;
  s.daily = G.newDaily(day);
  s.daily.weather = '晴天';
  s.daily.event.st = 'done';
  Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1 });
  F.start(s);
  s.farm.land = s.farm.land.map(() => 0);
  s.farm.total = 30;
  for (const id of got) s.farm.got[id] = 9;
  G.Side.due = () => '';
  if (edit) edit(s);
  G.Sim.init(s);
  G.Home.reset();
  G.Actor.place(G.player, 30, 9);
  return s;
}
const due = G.Side.due;
test.afterEach(() => { G.Side.due = due; });
const until = (ok, max = 60) => { for (let t = 0; t < max; t += 1 / 30) { if (ok()) return true; G.Sim.update(1 / 30); } return ok(); };
const here = () => !!W.guest && W.guest.st === 'wait';
const beside = () => { const a = W.guest.a; G.Actor.stop(G.player); G.player.x = a.x; G.player.y = a.y + 12; };

test('开了地、收过菜，不营业的时候才有人来，一趟一位', () => {
  let s = world({ got: [] });
  assert.equal(until(here, 40), false, '还没收过菜，没人知道');
  s = world({});
  assert.ok(until(here, 60), '早上来一位');
  assert.ok(G.dist(W.guest.a.x, W.guest.a.y, (F.AT.x + 5) * 16, (F.AT.y + 5) * 16) < 60, '站在田头');
  const first = W.guest;
  until(() => false, 5);
  assert.equal(W.guest, first);
  s.clock = 11;
  assert.ok(until(() => !W.guest, 12), '开门营业了，他就走了');
  assert.equal(until(here, 40), false, '营业的时候不来');
});

test('要的是自家种过、正当季的；拿来的是他那一行的，挑她手上最少的；比她给的值钱', () => {
  const seen = new Set();
  for (let k = 0; k < 24; k++) {
    const s = world({ got: ['greens', 'radish', 'napa', 'melon'], edit: (q) => { q.farm.swaps = k; q.inv.lobster = 9; } }), o = W.offer(s);
    assert.ok(['veg', 'radish', 'napa'].includes(o.want), `${o.want}：西瓜过了季，不要`);
    assert.ok(W.GOODS[o.who].includes(o.give), o.who + ' 没有 ' + o.give);
    assert.ok(o.n >= 2 && o.n <= 10 && o.m >= 1 && o.m <= 9, JSON.stringify(o));
    assert.ok(W.value(o.give) * o.m >= G.worth(o.want) * o.n * 1.1, `${o.who} 占了便宜`);
    if (o.who === 'laohe') assert.notEqual(o.give, 'lobster', '龙虾手上有的是');
    seen.add(o.who);
  }
  assert.equal(seen.size, Object.keys(W.GOODS).length, '轮得到每一位');
});

test('走到跟前按动作键：够就换，不够说一声差几个，人接着等', () => {
  const s = world({}), log = record('swap:ask', 'swap:done');
  until(here);
  const o = s.farm.swap;
  s.inv[o.want] = o.n - 1;
  beside();
  assert.match(G.Sim.near().label, /换/);
  G.Sim.act();
  assert.deepEqual([log.at(-1).evt, log.at(-1).p.lack], ['swap:ask', 1]);
  assert.equal(W.guest.st, 'wait');
  s.inv[o.want] = o.n + 2;
  const had = s.inv[o.give] || 0;
  G.Sim.act();
  assert.equal(log.at(-1).evt, 'swap:done');
  assert.deepEqual([s.inv[o.want], s.inv[o.give], s.farm.swaps, s.farm.swap], [2, had + o.m, 1, null]);
  assert.ok(until(() => !W.guest, 8), '换完就走');
});

test('没换成也不要紧：下一趟还是他、还为这个来；过了两天就算了', () => {
  const s = world({});
  until(here);
  const o = Object.assign({}, s.farm.swap);
  s.clock = 9.05;
  assert.ok(until(() => !W.guest, 12));
  assert.ok(until(here, 60), '晌午前又来一趟');
  assert.deepEqual([s.farm.swap.who, s.farm.swap.want], [o.who, o.want]);
  const t = world({ day: 12, edit: (q) => { q.farm.swap = Object.assign({}, o, { day: 9 }); } });
  until(here);
  assert.equal(t.farm.swap.day, 12, '三天前那桩不提了');
});

test('今天的新鲜事里有他，他就不来换；去了外镇，不催', () => {
  const s = world({}), who = W.offer(s).who, today = G.Days.today;
  G.Days.today = () => ({ id: 'x', who, at: 0, until: 24, post: 'home', talk: [], task: { kind: 'place', n: 1 }, done: [], late: [], gift: {} });
  try { assert.notEqual(W.offer(s).who, who); } finally { G.Days.today = today; }
});

test('点他：离得远就走过去，到了就换；大按钮带过去也一样', () => {
  for (const how of ['pick', 'go']) {
    const s = world({});
    until(here);
    const o = s.farm.swap;
    s.inv[o.want] = o.n;
    G.Actor.place(G.player, 34, 14);
    if (how === 'pick') assert.ok(G.Sim.tap(W.guest.a.x, W.guest.a.y - 12)); else W.go(s);
    assert.ok(until(() => s.farm.swaps === 1, 15), how);
  }
});

test('人在客栈二楼：不隔空换，先下楼，走到跟前才换', () => {
  for (const how of ['够', '不够']) {
    const s = world({ edit: (q) => { q.buildings.inn = 1; q.inv.veg = how === '够' ? 5 : 0; q.farm.pick = ''; q.farm.swap = { who: 'laohe', want: 'veg', n: 5, give: 'crab', m: 2, day: 9 }; for (const i of [0, 1, 2]) q.farm.bed[i] = { id: 'greens', age: 9, wet: 9, dry: 0, n: 0 }; } });
    until(here);
    G.Inn.up(G.player);
    let floor = 0;
    G.bus.on('swap:done', () => { floor = G.player.floor; });
    assert.equal(W.fetch(s), true, how);
    assert.ok(until(() => s.farm.swaps === 1, 45), how + '：办成了');
    assert.notEqual(floor, 2, '是下了楼才换的');
  }
});

test('不够数、地里熟着的补得上：去收够了，再走回来换，一路办完；别的菜不专门去收', () => {
  const ripe = (id) => ({ id, age: F.CROPS[id].grow, wet: 9, dry: 0, n: 0 }), offer = { who: 'laohe', want: 'veg', n: 5, give: 'crab', m: 2, day: 9 };
  const make = (cells) => world({ edit: (q) => { q.farm.swap = Object.assign({}, offer); q.inv.veg = 0; q.farm.pick = ''; for (const [i, id] of cells) q.farm.bed[i] = ripe(id); } });
  const s = make([[0, 'greens'], [10, 'greens'], [20, 'greens'], [43, 'radish']]);
  until(here);
  assert.equal(W.lack(s), 5);
  assert.equal(W.able(s), true, '三格，一格至少两份');
  G.Actor.place(G.player, 34, 14);
  assert.equal(W.fetch(s), true);
  assert.ok(until(() => s.farm.swaps === 1, 30));
  assert.equal(s.inv.crab, 2);
  assert.equal(s.farm.bed[43].id, 'radish', '没他要的那样，不绕过去');
  assert.equal(F.running(), false);
  // 补不够的，不叫人白跑；推一下摇杆就停
  const t = make([[0, 'greens'], [10, 'greens']]);
  until(here);
  assert.equal(W.able(t), false);
  const u = make([[0, 'greens'], [10, 'greens'], [20, 'greens']]);
  until(here);
  W.fetch(u);
  until(() => false, 0.5);
  G.Sim.steer(1, 0);
  until(() => false, 0.2);
  G.Sim.steer(0, 0);
  until(() => false, 8);
  assert.equal(u.farm.swaps, 0);
});

test('换够十回，给一支签', () => {
  const s = world({ edit: (q) => { q.farm.swaps = 9; } });
  until(here);
  const lots = s.lots, o = s.farm.swap;
  s.inv[o.want] = o.n;
  assert.ok(W.deal(s));
  assert.equal(s.lots, lots + 1);
});

test('存档往返不变；老存档里没有这几样也读得进；坏了的收拾掉', () => {
  const s = world({});
  until(here);
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual(t.farm.swap, s.farm.swap);
  const old = JSON.parse(G.serialize(s));
  delete old.farm.swap; delete old.farm.swaps; delete old.daily.farm.swap;
  const q = G.deserialize(JSON.stringify(old));
  assert.deepEqual([q.farm.swap, q.farm.swaps, q.daily.farm.swap], [null, 0, 0]);
  const bad = JSON.parse(G.serialize(s));
  bad.farm.swap = { who: 'nobody', want: 'x', n: 3, give: 'lamb', m: 1, day: 9 };
  assert.equal(G.deserialize(JSON.stringify(bad)).farm.swap, null);
});

test('话：每人来的时候两句、换完两句，都短，有标点收住', () => {
  const T = G.FarmLore.SWAP;
  assert.deepEqual(Object.keys(T).sort(), Object.keys(W.GOODS).sort());
  const all = [];
  for (const who of Object.keys(T)) for (const k of ['ask', 'done']) {
    assert.equal(T[who][k].length, 2, who);
    for (const l of T[who][k]) { all.push(l); assert.ok(l.length <= 24 && /[。！？…」]$/.test(l) && !/[,;:!?"']/.test(l), `${who}「${l}」`); }
  }
  assert.equal(new Set(all).size, all.length);
  for (const who of Object.keys(T)) assert.ok(G.DayLore.CAST[who], who);
});
