'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const H = () => G.Home;

/** 开一局。day 第几天、clock 几点、lv 小馆几级。 */
function start(o) {
  const q = Object.assign({ day: 1, clock: 6, lv: 1 }, o);
  const s = fresh(1);
  s.day = q.day;
  s.daily = G.newDaily(q.day);
  s.clock = q.clock;
  s.buildings.restaurant = q.lv;
  G.Sim.init(s);
  return s;
}
function run(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return false;
}
/** 醒透了、站在地上。 */
const wake = () => { H().wake(); run(5, () => !(H().waking > 0)); };
const thing = (act) => H().map.objects.find((o) => o.act === act);
const cottage = () => G.map.objects.find((o) => o.kind === 'cottage');
const middle = (o) => [(o.x + o.w / 2) * G.TILE, (o.y + o.h / 2) * G.TILE];

// ---------- 醒来、出门、进屋 ----------

test('在床上醒来：先迷糊一会儿，再站到床边；钟还是 6 点', () => {
  const s = start();
  const log = record('home:wake');
  assert.equal(H().inside, false, '刚读进来的时候人在外面');
  H().wake();
  assert.equal(H().inside, true);
  assert.ok(H().waking > 0);
  assert.equal(log.length, 1);
  assert.ok(run(5, () => !(H().waking > 0)));
  const at = G.Actor.tileOf(G.player), bed = thing('bed');
  assert.ok(bed.stands.some((t) => t.x === at.x && t.y === at.y), '站在床边');
  assert.equal(s.clock, 6);
});

test('还没醒透就点别处：马上起来，走过去', () => {
  start();
  H().wake();
  assert.equal(G.Sim.tap(...middle(thing('door'))), 'use');
  assert.equal(H().waking, 0);
  assert.ok(run(10, () => !H().inside));
});

test('屋里钟不走，外面也停着', () => {
  const s = start({ clock: 12 });
  s.open = true;
  s.inv.crucian = 9;
  G.Actor.place(G.player, 23, 14);
  const c = G.Restaurant.spawn('traveler', {});
  H().enter();
  const x = c.actor.x;
  run(6);
  assert.equal(s.clock, 12);
  assert.equal(c.actor.x, x);
});

test('走到门口就出去，站在小屋门前；外面的钟接着走', () => {
  const s = start();
  const log = record('home:leave');
  wake();
  G.Sim.visit(thing('door'));
  assert.ok(run(10, () => !H().inside));
  assert.equal(log.length, 1);
  assert.deepEqual(G.Actor.tileOf(G.player), G.map.spots.home);
  assert.equal(G.player.intent, null);
  run(1);
  assert.ok(s.clock > 6);
});

test('拖着走到门口，也算出门', () => {
  start();
  wake();
  const door = middle(thing('door'));
  for (let i = 0; i < 60 && H().inside; i++) { G.Sim.hold(...door); run(0.2); }
  assert.equal(H().inside, false);
});

test('新的一天在床上醒来', () => {
  const s = start({ clock: 20 });
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.deepEqual([H().inside, H().waking > 0, s.day, s.clock], [true, true, 2, 6]);
});

test('点外面的小屋是进屋；白天进屋站在门口', () => {
  start({ clock: 10 });
  const log = record('ui:open');
  G.Actor.place(G.player, 33, 15);
  G.Sim.visit(cottage());
  assert.ok(run(10, () => H().inside));
  run(3);
  assert.equal(log.length, 0);
  assert.equal(H().inside, true, '进来以后不会又被送出去');
});

test('天黑收了牌以后进屋，自己走到床边，问要不要睡', () => {
  start({ clock: 22.5 });
  const log = record('ui:open');
  G.Actor.place(G.player, 33, 14);
  G.Sim.visit(cottage());
  assert.ok(run(12, () => log.length > 0));
  assert.deepEqual([H().inside, log[0].p.panel], [true, 'sleep']);
});

test('晚市还开着就进屋：不往床边领，大按钮说出门；自己收了牌的才领', () => {
  const s = start({ clock: 19 });
  const log = record('ui:open');
  G.Restaurant.setOpen(s, true);
  H().enter();
  run(6);
  assert.equal(log.length, 0);
  assert.equal(G.Sim.guide().obj, thing('door'));
  H().leave();
  G.Restaurant.setOpen(s, false);
  H().enter();
  assert.equal(G.Sim.guide().obj, thing('bed'));
  assert.ok(run(6, () => log.length > 0));
  assert.equal(log[0].p.panel, 'sleep');
});

test('重新开局、读档：人在外面', () => {
  start();
  wake();
  G.Sim.init(fresh(2));
  assert.equal(H().inside, false);
});

test('刚到早上才算早晨：读到 6 点的存档要从床上醒来，白天的不用', () => {
  assert.equal(H().morning(start()), true);
  assert.equal(H().morning(start({ clock: 6.5 })), false);
});

test('屋里存的档，读回来一样', () => {
  const s = start({ day: 3 });
  s.coins = 77;
  wake();
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.deepEqual([back.day, back.clock, back.coins], [3, 6, 77]);
});

// ---------- 屋里的东西 ----------

test('不管小馆几级，屋里每样东西都走得到', () => {
  for (let lv = 1; lv <= 6; lv++) {
    start({ day: 3, lv });
    wake();
    const at = G.Actor.tileOf(G.player);
    for (const o of H().map.objects.filter((q) => q.act)) {
      const t = G.Map.standTile(H().map, o, G.player.x, G.player.y);
      assert.ok(t, `${lv} 级：${o.act} 没有站的地方`);
      assert.ok(G.Path.find(H().map, at.x, at.y, t.x, t.y), `${lv} 级：走不到 ${o.act}`);
    }
  }
});

test('小馆升级，屋里跟着添东西', () => {
  const kinds = (lv) => { start({ lv }); wake(); return H().map.objects.map((o) => o.kind); };
  const has = (lv, k) => kinds(lv).includes(k);
  assert.ok(has(1, 'lamps'), '那串灯一开始就挂着');
  assert.deepEqual(['rug', 'plant', 'shelf', 'heater', 'palace'].map((k, i) => [has(i + 1, k), has(i + 2, k)]),
    [[false, true], [false, true], [false, true], [false, true], [false, true]]);
});

test('每样东西点了都有回应', () => {
  const s = start({ day: 3, lv: 6 });
  s.records.carp = 48;
  wake();
  for (const act of [...new Set(H().map.objects.map((o) => o.act).filter((a) => a && a !== 'door'))]) {
    const log = record('ui:open', 'toast', 'cat:pet', 'home:say');
    G.Sim.visit(thing(act));
    assert.ok(run(10, () => log.length > 0), `${act} 没有回应`);
  }
});

test('签筒：点开就是抽签的面板，手里没有签也看得到册子', () => {
  for (const day of [1, 5]) {
    start({ day });
    wake();
    const log = record('ui:open');
    G.Sim.visit(thing('lots'));
    assert.ok(run(10, () => log.length > 0));
    assert.equal(log[0].p.panel, 'cards');
  }
});

test('猫窝：猫住下以前空着，住下以后能摸', () => {
  const s = start({ day: 3 });
  wake();
  const log = record('toast', 'cat:pet');
  G.Sim.visit(thing('basket'));
  run(10, () => log.length > 0);
  assert.equal(log[0].evt, 'toast');
  s.cat.home = true;
  G.Sim.visit(thing('basket'));
  run(10, () => log.length > 1);
  assert.equal(log[1].evt, 'cat:pet');
});

test('窗外的天气，和今天的一样', () => {
  for (const [day, word] of [[1, '和风'], [2, '小雨'], [3, '晴天']]) {
    start({ day });
    wake();
    const log = record('toast');
    G.Sim.visit(thing('window'));
    run(10, () => log.length > 0);
    assert.ok(log[0].p.text.includes(word), log[0].p.text);
  }
});

// ---------- 大按钮：早上该做的事 ----------

test('第 1 天早上：先看桌上的信，看过了出门', () => {
  const s = start();
  wake();
  assert.equal(G.Sim.guide().obj, thing('table'));
  const log = record('ui:open');
  G.Sim.navigate(G.Sim.guide());
  assert.ok(run(10, () => log.length > 0));
  assert.equal(log[0].p.panel, 'letter');
  assert.equal(G.Sim.guide().obj, thing('table'), '没回信，信还在桌上');
  G.Tale.read(s, 0);
  assert.equal(G.Sim.guide().obj, thing('door'));
  G.Sim.visit(thing('table'));
  assert.ok(run(10, () => log.length > 1));
  assert.deepEqual([log[1].p.panel, log[1].p.i], ['letter', 0], '读过的还能再看');
});

test('墙上还没挂鱼的时候，站在跟前大按钮也不提它；挂了才写「看大鱼」；直接点那块空板照旧有话', () => {
  const s = start();
  wake();
  const board = thing('trophy'), t = board.stands[0], said = record('toast');
  G.Actor.place(G.player, t.x, t.y);
  assert.notEqual((H().near() || {}).label, '看大鱼');
  H().use(board);
  assert.match(said.at(-1).p.text, /这儿空着/);
  s.records.carp = 42;
  assert.equal(H().near().label, '看大鱼');
});

test('早上：先看墙上的灯、桌上的条子，手里有签再抽一支，再出门；还有签管着用就不催', () => {
  const s = start({ day: 2 });
  s.lots = 2;
  Object.assign(s.tale, { from: 1, read: 1 });
  wake();
  assert.equal(G.Sim.guide().obj, thing('hopes'));
  const log = record('ui:open');
  G.Sim.navigate(G.Sim.guide());
  assert.ok(run(10, () => log.length > 0));
  assert.equal(log[0].p.panel, 'hopes');
  s.flags.hopes = true;
  assert.equal(G.Sim.guide().obj, thing('table'), '桌上有条子，顺手先看了');
  G.Booking.choose(s, -1);
  assert.equal(G.Sim.guide().obj, thing('lots'));
  G.Cards.choose(s, G.Cards.offer(s)[0]);
  assert.equal(s.lots, 1);
  assert.equal(G.Sim.guide().obj, thing('door'));
});

test('晚上在屋里：指着床', () => {
  start({ clock: 22 });
  G.Home.enter();
  assert.equal(G.Sim.guide().obj, thing('bed'));
});

// ---------- 屋里不做外面的事 ----------

test('人在屋里：开门、点灯、上菜、做菜都不响应，也不说补料', () => {
  const s = start({ day: 3, clock: 12 });
  s.inv.crucian = 9;
  s.glow = 100;
  s.open = true;
  G.Actor.place(G.player, 23, 14);
  const c = G.Restaurant.spawn('traveler', { ask: 'grilled_fish' });
  run(20, () => c.state === 'wait');
  H().enter();
  const log = record('ui:open', 'open:changed', 'glow:on');
  assert.equal(G.Sim.door(), 'none');
  G.Sim.toggleOpen();
  assert.equal(G.Sim.light(), false);
  assert.equal(G.Sim.order(c), 'none');
  assert.equal(G.Sim.cook('grilled_fish'), 'none');
  assert.deepEqual([G.Sim.next(), G.Sim.restock(), log.length, s.open], [null, null, 0, true]);
});

// ---------- 睡得早 ----------

/** 走进屋里躺下睡觉，再到第二天早上。 */
function sleepAt(clock) {
  const s = start({ clock });
  H().enter();
  G.Sim.sleep();
  G.Sim.nextDay();
  return s;
}
test('23 点半以前上床：第二天上午走路快两成，中午以后照旧', () => {
  assert.ok(H().REST_BY >= G.Hours.MEALS[1].to + 1, '收了晚市，还有工夫走回来');
  const s = sleepAt(23.2);
  assert.equal(s.daily.rested, true);
  H().leave();
  run(0.1);
  assert.ok(Math.abs(G.player.boost - 1.2) < 1e-9);
  s.clock = 12.1;
  run(0.1);
  assert.equal(G.player.boost, 1);
});
test('熬到太晚，或者在外面睡着了，没有这个好处', () => {
  assert.equal(sleepAt(23.8).daily.rested, false);
  const s = start({ clock: 20 });
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.equal(s.daily.rested, false);
});
test('睡得足只管一天', () => {
  const s = sleepAt(21);
  s.clock = 23.5;
  H().leave();
  G.Sim.sleep();
  G.Sim.nextDay();
  assert.equal(s.daily.rested, false);
});
test('日结界面上存的档，也记得睡得足', () => {
  start({ clock: 21 });
  H().enter();
  G.Sim.sleep();
  const back = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.deepEqual([back.day, back.daily.rested], [2, true]);
});
