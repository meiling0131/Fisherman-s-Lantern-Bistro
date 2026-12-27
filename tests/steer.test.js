'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, asciiMap } = require('./helpers');

const DT = 1 / 60;
const T = G.TILE;
const mid = (t) => t * T + 8;

/** 在字符地图上放一个人。 */
function on(rows, tx, ty) {
  const map = asciiMap(rows);
  const a = G.Actor.create('player', mid(tx), mid(ty));
  return { map, a };
}
/** 一直往 (dx,dy) 推 seconds 秒。 */
function push(a, map, dx, dy, seconds, dt = DT) {
  let r = '';
  for (let t = 0; t < seconds - 1e-9; t += dt) r = G.Actor.steer(a, map, dx, dy, dt);
  return r;
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} 该是 ${b}，得到 ${a}`);

// ---------- 摇杆怎么走 ----------

test('推满：按走路的速度走，斜着推不会更快', () => {
  const rows = Array.from({ length: 20 }, () => '.'.repeat(20));
  let { map, a } = on(rows, 5, 5);
  assert.equal(push(a, map, 1, 0, 1), 'moving');
  near(a.x - mid(5), G.Actor.SPEED.player, 0.5, '往右一秒');
  near(a.y, mid(5), 0.01);
  ({ map, a } = on(rows, 5, 5));
  push(a, map, 1, 1, 1);
  near(Math.hypot(a.x - mid(5), a.y - mid(5)), G.Actor.SPEED.player, 0.5, '斜着一秒');
  assert.equal(a.moving, true);
  assert.equal(a.still, 0);
});

test('轻推慢走，加成照算', () => {
  const rows = Array.from({ length: 20 }, () => '.'.repeat(20));
  const { map, a } = on(rows, 5, 5);
  push(a, map, 0.5, 0, 1);
  near(a.x - mid(5), G.Actor.SPEED.player * 0.5, 0.5);
  const b = G.Actor.create('player', mid(5), mid(8));
  b.boost = 1.5;
  push(b, map, 0, 1, 1);
  near(b.y - mid(8), G.Actor.SPEED.player * 1.5, 0.5);
});

test('撞墙：贴着停住，斜着推就贴着墙滑', () => {
  const { map, a } = on(['........', '........', '....####', '........'], 5, 1);
  assert.equal(push(a, map, 0, 1, 1), 'blocked');
  assert.ok(a.y < 2 * T && a.y > mid(1), '往下挪到贴着墙为止');
  assert.equal(a.moving, false, '顶着墙不算在走');
  const y = a.y;
  assert.equal(push(a, map, -0.7, 0.7, 0.3), 'moving');
  near(a.y, y, 0.5, '还贴着墙');
  assert.ok(a.x < mid(5) - 5, '往左滑');
});

test('一帧拖得再长也穿不过墙', () => {
  const { map, a } = on(['..........', '..........', '...#......', '..........', '..........'], 3, 1);
  a.boost = 4;
  push(a, map, 0, 1, 3, 0.1);
  assert.ok(a.y < 2 * T, `停在墙上边，得到 ${a.y}`);
});

test('一格宽的口子，偏一点也滑得进去', () => {
  for (const off of [-6, -3, 0, 3, 6]) {
    const { map, a } = on(['.......', '.......', '###.###', '.......', '.......'], 3, 1);
    a.x += off;
    push(a, map, 0, 1, 1.4);
    assert.ok(a.y > 3 * T, `偏 ${off} 像素，卡在 ${a.x},${a.y}`);
  }
});

test('桌子之间的一格过道，竖着横着都走得通', () => {
  const { map, a } = on(['.....', '.###.', '.....', '.###.', '.....'], 0, 2);
  a.y += 4;
  push(a, map, 1, 0, 1.4);
  assert.ok(a.x > 4 * T, `卡在 ${a.x}`);
});

test('脚底本来就压着新盖的房子：走得出来', () => {
  const { map, a } = on(['.....', '.....', '.....'], 2, 1);
  map.blocked[1 * map.w + 2] = 1;
  push(a, map, 1, 0, 0.6);
  assert.ok(a.x > 3 * T);
});

test('脚边蹭着一点墙：往外走得开，贴着滑得动，往里钻不过去', () => {
  for (const deep of [0.5, 1, 3, 4.9]) for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const { map, a } = on(Array.from({ length: 7 }, () => '.......'), 3, 3), ax = dx ? 'x' : 'y', half = dx ? 5 : 4, sign = dx || dy;
    for (let i = 0; i < 7; i++) map.blocked[dx ? i * map.w + 3 + dx : (3 + dy) * map.w + i] = 1;
    a[ax] = mid(3) + sign * (8 - half + deep);
    const from = a[ax], say = `往 ${dx},${dy} 压着 ${deep}`;
    push(a, map, dx, dy, 1);
    assert.ok(sign * (a[ax] - from) < 0.01, `${say}：又往里走了 ${sign * (a[ax] - from)}`);
    push(a, map, dx || 0.9, dy || 0.9, 0.5);
    assert.ok(sign * (a[ax] - from) < 0.01, `${say}：斜着推，又往里走了`);
    const side = dx ? 'y' : 'x';
    a[side] = mid(3); push(a, map, dx ? 0 : 1, dx ? 1 : 0, 0.3);
    assert.ok(a[side] > mid(3) + 15, `${say}：贴着走，只走了 ${a[side] - mid(3)}`);
    push(a, map, -dx, -dy, 0.4);
    assert.ok(sign * (from - a[ax]) > 20, `${say}：走不出来`);
  }
});

test('一大片房子盖在脚下：往哪边都走得出来', () => {
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const { map, a } = on(Array.from({ length: 9 }, () => '.........'), 4, 4);
    for (let y = 3; y < 6; y++) for (let x = 3; x < 6; x++) map.blocked[y * map.w + x] = 1;
    a.x += 7; a.y -= 7;                                         // 踩在格子缝上
    push(a, map, dx, dy, 0.7);
    const t = G.Actor.tileOf(a);
    assert.ok(G.Map.walkable(map, t.x, t.y), `往 ${dx},${dy} 走不出来`);
  }
});

test('水里走得慢，深水和地图外头去不了', () => {
  const { map, a } = on(['..~~~~WW', '..~~~~WW', '..~~~~WW'], 2, 1);
  push(a, map, 1, 0, 0.5);
  near(a.x - mid(2), G.Actor.SPEED.player * G.Actor.WADE * 0.5, 1, '蹚水');
  assert.equal(a.wade, true);
  push(a, map, 1, 0, 5);
  assert.ok(a.x < 6 * T);
  push(a, map, -1, 0, 9);
  assert.ok(a.x > 0 && a.x < T, `停在地图边上，得到 ${a.x}`);
});

test('脸朝推的方向；差不多一样斜的时候不来回扭', () => {
  const { map, a } = on(Array.from({ length: 20 }, () => '.'.repeat(20)), 9, 9);
  G.Actor.steer(a, map, 1, 0, DT);
  assert.equal(a.dir, 'right');
  G.Actor.steer(a, map, 0.68, 0.73, DT);
  assert.equal(a.dir, 'right', '几乎正斜着，还朝原来那边');
  G.Actor.steer(a, map, 0.2, 0.9, DT);
  assert.equal(a.dir, 'down');
  G.Actor.steer(a, map, -1, 0, DT);
  assert.equal(a.dir, 'left');
  G.Actor.steer(a, map, 0, -1, DT);
  assert.equal(a.dir, 'up');
});

test('松手就站住，再点地也能从站的地方接着走', () => {
  const { map, a } = on(['.......', '..##...', '.......'], 0, 0);
  push(a, map, 0.9, 0.2, 0.33);
  assert.equal(G.Actor.steer(a, map, 0, 0, DT), 'idle');
  assert.equal(a.moving, false);
  G.Actor.steer(a, map, 0, 0, 1);
  assert.ok(a.still >= 1);
  assert.equal(G.Actor.goTo(a, map, 6, 2), true);
  for (let i = 0; i < 400 && a.moving; i++) G.Actor.update(a, map, DT);
  assert.deepEqual(G.Actor.tileOf(a), { x: 6, y: 2 });
});

// ---------- 摇杆在游戏里 ----------

/** 开一局，人在外头，正午，没有客人。 */
function game(o) {
  const s = fresh(3);
  Object.assign(s, { clock: 12 }, o);
  G.Sim.init(s);
  G.Restaurant.arrivalRate = () => 0;
  return s;
}
const rate = G.Restaurant.arrivalRate;
test.afterEach(() => { G.Restaurant.arrivalRate = rate; });
/** 推着摇杆过 seconds 秒，cond 成立就停。 */
function hold(dx, dy, seconds, cond) {
  G.Sim.steer(dx, dy);
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return !cond;
}
const run = (seconds, cond) => { for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; } return !cond; };
const find = (act) => G.map.objects.find((o) => o.act === act);

test('推摇杆：先前点的地方不去了，松手站住', () => {
  game();
  const p = G.player;
  G.Sim.tap(mid(40), mid(22));
  assert.equal(p.intent.type, 'move');
  const x = p.x;
  hold(-1, 0, 0.5);
  assert.equal(p.intent, null);
  assert.ok(p.x < x - 20);
  G.Sim.steer(0, 0);
  const at = p.x;
  run(0.5);
  assert.equal(p.x, at);
  assert.equal(p.moving, false);
});

test('面板开着、拉大鱼、日结的时候推不动', () => {
  game();
  const p = G.player, x = p.x;
  G.Sim.paused = true;
  hold(1, 0, 0.3);
  G.Sim.paused = false;
  G.Sim.steer(0, 0);
  G.Sim.dayOver = true;
  hold(1, 0, 0.3);
  G.Sim.dayOver = false;
  assert.equal(p.x, x);
});

test('在屋里也用摇杆：推到门口就出去', () => {
  game({ clock: 6 });
  G.Home.wake();
  assert.equal(G.Home.inside, true);
  hold(0, -1, 0.2);
  assert.equal(G.Home.waking, 0, '一推就起床');
  const p = G.player;
  G.Actor.place(p, 4, 6);
  assert.ok(hold(0, 1, 2, () => !G.Home.inside), '走到门格就出门');
  const home = G.map.spots.home;
  assert.deepEqual(G.Actor.tileOf(p), home);
});

/** 一桌客人等着，菜已经在出餐台上。 */
function table(slot) {
  const s = G.state, c = G.Restaurant.spawn('traveler', { from: G.map.restaurant.door[0] });
  const t = G.map.restaurant.tables[slot];
  Object.assign(c, { state: 'wait', table: slot, want: 'grilled_fish', order: 'grilled_fish', stage: 'ready', patience: 60, patienceMax: 60 });
  G.Actor.place(c.actor, t.chair.x, t.chair.y);
  return { s, c, t };
}

test('端着菜推摇杆：菜不放下，走到桌边就上', () => {
  game();
  const { c, t } = table(0);
  const p = G.player;
  G.Actor.place(p, 22, 14);
  assert.equal(G.Sim.order(c), 'serve');
  assert.ok(run(5, () => p.carry === 'grilled_fish'), '先去取菜');
  G.Actor.place(p, t.serve.x + 3, t.serve.y + 1);                          // 隔壁那桌的下边，一路没东西挡
  assert.ok(hold(-1, 0, 3, () => c.state === 'eat'), '自己推过去也能上菜');
  assert.equal(p.carry, null);
});

test('端菜时推两步再松手：接着把菜送完', () => {
  game();
  const { c } = table(0);
  const p = G.player;
  G.Actor.place(p, 22, 14);
  G.Sim.order(c);
  run(5, () => p.carry);
  hold(1, 0, 0.4);
  assert.ok(p.serve, '还端着');
  G.Sim.steer(0, 0);
  assert.ok(run(8, () => c.state === 'eat'));
});

test('端着菜走远了：菜放回出餐台', () => {
  game();
  const { c } = table(0);
  const p = G.player;
  G.Actor.place(p, 22, 14);
  G.Sim.order(c);
  run(5, () => p.carry);
  G.Actor.place(p, 33, 22);
  assert.ok(hold(1, 0, 4, () => !p.serve), '出了店好远，这一单放下');
  assert.equal(p.carry, null);
  assert.equal(c.state, 'wait');
  assert.equal(c.server, null);
});

// ---------- 动作键：身边最近的一件事 ----------

const near2 = () => { const n = G.Sim.near(); return n && n.kind; };

test('河边：圈里有鱼就是抓鱼，按下去抓住', () => {
  const s = game();
  const p = G.player, bank = G.map.spots.fisherRiver[1];
  G.fish.length = 0;
  G.Actor.place(p, bank.x, bank.y);
  const f = G.Fishing.add('crucian', p.x - 14, p.y);
  f.t = 9;
  const n = G.Sim.near();
  assert.equal(n.kind, 'fish');
  assert.equal(n.label, '抓鱼');
  const log = record('strike');
  assert.equal(G.Sim.act(), 'grab');
  assert.equal(log.length, 1);
  assert.ok(G.dist(log[0].p.x, log[0].p.y, f.x, f.y) < 3);
  assert.equal(typeof s.stats.caughtToday, 'number');
});

test('有了鱼叉写叉鱼，往鱼要去的地方投', () => {
  const s = game();
  s.buildings.workshop = 3;
  const p = G.player, bank = G.map.spots.fisherRiver[1];
  G.fish.length = 0;
  G.Actor.place(p, bank.x, bank.y);
  const f = G.Fishing.add('carp', p.x - 34, p.y - 6);
  Object.assign(f, { mode: 'cruise', tx: f.x, ty: f.y + 60 });
  assert.equal(G.Sim.near().label, '叉鱼');
  const log = record('strike');
  assert.equal(G.Sim.act(), 'throw');
  assert.ok(log[0].p.y > f.y + 1, '投在它前头');
});

test('推着摇杆也能出手', () => {
  game();
  const p = G.player, bank = G.map.spots.fisherRiver[1];
  G.fish.length = 0;
  G.Actor.place(p, bank.x, bank.y);
  const f = G.Fishing.add('crucian', p.x - 14, p.y);
  f.t = 9;
  G.Sim.steer(0, 1);
  assert.equal(G.Sim.act(), 'grab');
});

test('够不着的鱼：近处的走过去抓', () => {
  game();
  const p = G.player, bank = G.map.spots.fisherRiver[1];
  G.fish.length = 0;
  G.Actor.place(p, bank.x + 3, bank.y);
  const f = G.Fishing.add('crucian', mid(bank.x - 1), mid(bank.y));
  f.t = 9;
  assert.equal(near2(), 'far');
  assert.equal(G.Sim.act(), 'approach');
  assert.equal(p.intent.type, 'approach');
  G.Sim.steer(1, 0);
  G.Sim.update(DT);
  assert.notEqual(near2(), 'far', '推着摇杆的时候不替人改主意');
});

test('树边上：一按一斧，按三下砍完', () => {
  const s = game();
  const p = G.player, tree = G.map.objects.find((o) => o.act === 'tree' && G.Map.standTile(G.map, o, 0, 0));
  const st = G.Map.standTile(G.map, tree, p.x, p.y);
  G.Actor.place(p, st.x, st.y);
  G.fish.length = 0;
  assert.equal(near2(), 'tree');
  assert.equal(G.Sim.near().label, '砍树');
  const wood = s.wood;
  for (let i = 0; i < 3; i++) { G.Sim.act(); run(0.6); }
  assert.ok(s.wood > wood, '木头到手');
  const n = G.Sim.near();
  assert.ok(!n || n.target !== tree, '树桩不再提');
});

test('按得再快，一下是一下', () => {
  const s = game();
  const p = G.player, tree = G.map.objects.find((o) => o.act === 'tree' && G.Map.standTile(G.map, o, 0, 0));
  const st = G.Map.standTile(G.map, tree, p.x, p.y);
  G.Actor.place(p, st.x, st.y);
  G.fish.length = 0;
  for (let i = 0; i < 9; i++) G.Sim.act();
  assert.equal(s.nodes.trees[tree.id], 1);
});

test('站在东西跟前：写着是什么，按下去当场用，不绕路', () => {
  const s = game();
  const p = G.player, log = record('ui:open');
  G.fish.length = 0;
  G.Actor.place(p, 19, 13);
  assert.equal(G.Sim.near().target.act, 'stove');
  G.Sim.steer(0, -1);
  G.Sim.act();
  assert.equal(log[0].p.panel, 'cook', '推着摇杆也当场开灶');
  s.trap.fish = { crucian: 3 };
  s.trap.hauls = 1;
  G.Sim.steer(0, 0);
  G.Actor.place(p, 14, 13);
  assert.equal(G.Sim.near().label, '收鱼');
  G.Sim.act();
  assert.equal(s.inv.crucian, 3);
});

test('有单要做：灶台写做哪道；在招牌跟前是看牌子，不会手滑打烊', () => {
  const s = game({ open: true });
  s.inv = { crucian: 5 };
  const c = G.Restaurant.spawn('traveler', { from: G.map.restaurant.door[0] });
  Object.assign(c, { state: 'wait', table: 0, want: 'grilled_fish', order: null, stage: 'todo', patience: 60, patienceMax: 60 });
  G.fish.length = 0;
  G.Actor.place(G.player, 19, 13);
  assert.equal(G.Sim.near().label, `做${G.RECIPES.grilled_fish.name}`);
  const log = record('ui:open');
  G.Sim.act();
  assert.deepEqual([log[0].p.panel, log[0].p.id], ['wok', 'grilled_fish']);
  const sign = find('sign'), st = G.Map.standTile(G.map, sign, 0, 0);
  G.Actor.place(G.player, st.x, st.y);
  assert.equal(G.Sim.near().label, '看牌子');
  log.length = 0;
  G.Sim.act();
  assert.equal(log[0].p.panel, 'door');
  assert.equal(s.open, true);
  Object.assign(s, { open: false, day: 1, clock: 8 });
  assert.equal(G.Sim.near().label, '试菜', '头一天早上');
});

test('身边有客人等着上菜：上菜排第一', () => {
  game();
  const { c, t } = table(0);
  G.Actor.place(G.player, t.serve.x, t.serve.y);
  const n = G.Sim.near();
  assert.equal(n.kind, 'serve');
  assert.equal(n.label, '上菜');
  assert.equal(G.Sim.act(), 'serve');
  assert.equal(c.server, G.player);
});

test('四周什么都没有：不提；按了也没事', () => {
  game();
  G.fish.length = 0;
  G.Actor.place(G.player, 28, 23);
  for (const o of G.map.objects) if (o.act === 'rock') o.depleted = true;
  assert.equal(G.Sim.near(), null);
  assert.equal(G.Sim.act(), 'none');
});

test('屋里也有动作键', () => {
  game({ clock: 20 });
  G.Home.enter();
  G.player.intent = null;
  G.Actor.stop(G.player);
  G.Actor.place(G.player, 3, 3);
  const n = G.Sim.near();
  assert.equal(n.target.act, 'bed');
  assert.equal(n.label, '睡觉');
  const log = record('ui:open');
  G.Sim.act();
  assert.equal(log[0].p.panel, 'sleep');
});

test('刚醒来站在床边，动作键不催人睡觉；天晚了才是睡觉', () => {
  const s = fresh();
  G.Sim.init(s);
  G.Home.wake();
  assert.notEqual(G.Sim.near() && G.Sim.near().label, '睡觉');
  s.clock = 21;
  assert.equal(G.Sim.near().label, '睡觉');
});
