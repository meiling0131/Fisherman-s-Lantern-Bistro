'use strict';
// 手指滑着转整间屋：转到一半时每一处画在哪儿，滑到哪儿算下一面，松手停在哪面。都是算的，不碰画面；真手指滑的在 tests/touch-turn.cjs。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const H = G.Home, D = G.Decor, Sp = G.Spin, VIEWS = [0, 1, 2, 3], DT = 1 / 60;

/** 小屋 cot 级，站在屋子当中，看着第 v 面。 */
function start(cot, v = 0) {
  const s = fresh(3);
  Object.assign(s, { day: 26, daily: G.newDaily(26), clock: 10, coins: 999999 });
  Object.assign(s.buildings, { restaurant: 6, cottage: cot });
  s.daily.weather = '晴天'; s.tale.from = 1; s.tale.read = 9; s.gate.free = 1;
  Object.assign(s.flags, { in_wing: true, in_yard: true, hopes: true });
  s.home.view = v;
  G.Sim.init(s);
  H.enter();
  const o = H.closest(H.map, H.map.w / 2, H.map.h / 2); G.Actor.place(G.player, o.x, o.y);
  return s;
}
const spot = (a) => H.map.frame.unpt(a.x / 16, a.y / 16);
const close = (a, b, say) => assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6, `${say}：${a.x.toFixed(3)},${a.y.toFixed(3)} 不是 ${b.x.toFixed(3)},${b.y.toFixed(3)}`);
/** 松了手，等它停稳：用了几秒。 */
const rest = () => { let t = 0; while (H.sway && t < 3) { H.ease(DT); t += DT; } return t; };

test('转到一半：两头跟静着的那两面一格不差；一间屋里头谁离谁多远，转到哪儿都不变', () => {
  for (const cot of [1, 3, 4, 5]) for (const v of VIEWS) {
    start(cot, v);
    const a = H.side(v).frame, b = H.side(v + 1).frame, hub = { x: 6.5, y: 7.25 }, at = (t) => Sp.between(a, b, t, hub), o = a.pt(hub.x, hub.y), q = b.pt(hub.x, hub.y);
    const room = G.Decor.plan(G.state).rooms.at(-1), pts = [[2.5, 3], [5, 9.5], [room.x + 0.5, 2], [room.x + room.w, 7.75]].map(([x, y]) => ({ x, y }));
    for (const p of pts) {
      const u = a.pt(p.x, p.y), w = b.pt(p.x, p.y);
      close(at(0)(p.x, p.y), { x: u.x - o.x, y: u.y - o.y }, `${cot} 级第 ${v} 面，还没转`);
      close(at(1)(p.x, p.y), { x: w.x - q.x, y: w.y - q.y }, `${cot} 级第 ${v} 面，转到头`);
      close(at(0.4)(hub.x, hub.y), { x: 0, y: 0 }, '绕着转的那一点自己不动');
    }
    for (const t of [0.1, 0.5, 0.83]) for (const [i, j] of [[0, 1], [2, 3]]) {
      const [m, n] = [pts[i], pts[j]].map((p) => at(t)(p.x, p.y)), k = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      assert.ok(Math.abs(Math.hypot(m.x - n.x, m.y - n.y) - k) < 1e-6, `${cot} 级第 ${v} 面转了 ${t}：一间屋里头拉长了`);
    }
    H.leave();
  }
});

test('往右手边转，画面是往左转的：右边的到后头去，跟前的到右边去', () => {
  start(3);
  const f = Sp.between(H.side(0).frame, H.side(1).frame, 0.5, { x: 10, y: 8 }), right = f(14, 8), near = f(10, 12);
  assert.ok(right.x > 0 && right.y < 0, '右边的没往后头去'); assert.ok(near.x > 0 && near.y > 0, '跟前的没往右边去');
});

test('看一眼别的面是什么样：人、东西、存档都不动，跟真转过去的一样', () => {
  for (const cot of [1, 5]) {
    const s = start(cot), map = H.map, was = [G.serialize(s), G.player.x, G.player.y], sides = VIEWS.map((v) => H.side(v)), brief = (m) => JSON.stringify([m.w, m.h, m.rooms, m.gates, m.doors, m.lights, m.objects.filter((o) => !o.live).map((o) => [o.kind, o.i, o.x, o.y, o.w, o.h, o.r, o.base])]);
    assert.equal(sides[0], map, '眼下这一面就是正看着的那张');
    assert.deepEqual([G.serialize(s), G.player.x, G.player.y], was); assert.equal(H.map, map);
    for (const v of [1, 2, 3]) { const look = brief(sides[v]); H.face(v); assert.equal(look, brief(H.map), `${cot} 级第 ${v} 面`); }
    assert.equal(H.side(-1).frame.v, 3); assert.equal(H.side(5).frame.v, 1);
    H.leave();
  }
});

test('屋里变了，看一眼的那几张也跟着变', () => {
  const s = start(3), old = H.side(1);
  assert.equal(H.side(1), old, '没变就还是那张，不重搭');
  D.give(s, 'stool'); assert.ok(D.put(s, 'stool', 12, 8)); H.refresh();
  assert.ok(H.side(1).objects.some((o) => o.id === 'stool')); H.leave();
});

test('手指滑着转：不到一半还算这一面，松手转回去；过了一半就算下一面，人还在原处', () => {
  const s = start(3), from = spot(G.player), said = record('home:spin');
  H.slide(0.3);
  assert.deepEqual([s.home.view, +H.sway.toFixed(6), said.length], [0, 0.3, 0]);
  H.ease(DT); assert.equal(+H.sway.toFixed(6), 0.3, '按着的时候自己不动');
  H.settle(0); assert.ok(rest() < 0.4, '转回去太慢'); assert.deepEqual([s.home.view, H.sway], [0, 0]);
  H.slide(0.3); H.slide(0.3);
  assert.deepEqual([s.home.view, +H.sway.toFixed(6), said.length], [1, -0.4, 1]); close(spot(G.player), from, '人挪了地方');
  H.slide(-0.2);
  assert.deepEqual([s.home.view, +H.sway.toFixed(6)], [0, 0.4], '滑回来又算原来那面');
  H.slide(-0.7); assert.deepEqual([s.home.view, +H.sway.toFixed(6)], [0, -0.3]);
  H.slide(-0.3); assert.deepEqual([s.home.view, +H.sway.toFixed(6)], [3, 0.4], '往左边滑，转到左手那面');
  H.settle(0); rest(); assert.deepEqual([s.home.view, H.sway], [3, 0]); close(spot(G.player), from, '人挪了地方');
  H.leave();
});

test('一口气能滑过好几面', () => {
  const s = start(1);
  for (let i = 0; i < 24; i++) H.slide(0.1);
  assert.equal(s.home.view, 2); assert.equal(+H.sway.toFixed(6), 0.4); H.leave();
});

test('轻轻一甩就转过去；甩得慢、甩回头的，停在近的那面', () => {
  const s = start(3);
  H.slide(0.2); H.settle(3); assert.equal(s.home.view, 1); assert.equal(+H.sway.toFixed(6), -0.8); rest();
  H.slide(0.2); H.settle(0.5); assert.equal(s.home.view, 1); rest();
  H.slide(0.28); H.settle(1.2); assert.equal(s.home.view, 2, '一秒一面多，就算甩了'); rest(); H.spin(-1); rest();
  H.slide(0.45); H.settle(-3); assert.equal(s.home.view, 1); rest();
  H.slide(-0.1); H.settle(-4); assert.equal(s.home.view, 0); rest();
  H.slide(0.4); H.settle(99); assert.equal(s.home.view, 1, '再使劲也只多转一面'); rest(); H.leave();
});

test('按圆钮：马上算转过去了，画面跟着从原来那面转过来', () => {
  const s = start(3);
  H.spin(1); assert.deepEqual([s.home.view, H.sway], [1, -1]);
  let was = H.sway; for (let i = 0; i < 6; i++) { H.ease(DT); assert.ok(H.sway > was && H.sway <= 0); was = H.sway; }
  H.spin(1); assert.equal(s.home.view, 2); assert.ok(H.sway < -1 && H.sway > -2, '接着转，不跳回去');
  assert.ok(rest() < 0.6); assert.equal(H.sway, 0);
  H.spin(-1); assert.equal(H.sway, 1); rest();
  H.face(3); assert.deepEqual([s.home.view, H.sway], [3, -2], '要看背后那面墙，转半圈'); assert.ok(rest() < 0.6);
  H.face(2); assert.equal(H.sway, 1, '挑近的那边转'); rest(); H.leave();
});

test('转到一半推摇杆：往屏幕哪边推，人就往屏幕哪边走', () => {
  for (const k of [0, 0.25, -0.4, 0.5]) {
    start(3); H.slide(k);
    const p = G.player, hub = spot(p), n = Math.floor(H.map.frame.v + H.sway), show = Sp.between(H.side(n).frame, H.side(n + 1).frame, H.map.frame.v + H.sway - n, hub);
    p.steer = { x: 0, y: -1 }; for (let i = 0; i < 6; i++) H.update(DT);
    const q = spot(p), went = show(q.x, q.y);
    assert.ok(went.y < -0.1 && Math.abs(went.x) < 0.02, `滑了 ${k}：往上推，往 ${went.x.toFixed(2)},${went.y.toFixed(2)} 走了`);
    p.steer = null; H.settle(0); H.leave();
  }
});

test('贴着隔墙、外墙转一面又一面，再怎么往墙那边推也钻不过去', () => {
  const s = start(3), p = G.player;                             // 横着的一道，占第 8 行、第 10 到 14 格
  D.give(s, 'part5', 1); assert.ok(D.put(s, 'part5', 10, 8, 0)); H.refresh();
  const [W, HH] = H.size(s);
  /** 往朝北那张图上的 (dx, dy) 推半秒多，不管眼下看着哪面。 */
  const push = (dx, dy) => { const f = H.map.frame, o = f.pt(5, 5), q = f.pt(5 + dx, 5 + dy); for (let i = 0; i < 40; i++) G.Actor.steer(p, H.map, q.x - o.x, q.y - o.y, DT); };
  const WALLS = [['隔墙南边', 12, 10, 0, -1, (q) => q.y > 9], ['隔墙北边', 12, 6, 0, 1, (q) => q.y < 8], ['隔墙西头', 8, 8, 1, 0, (q) => q.x < 10], ['北墙', 9, 3, 0, -1, (q) => q.y > 2], ['南墙', 9, HH - 3, 0, 1, (q) => q.y < HH - 1], ['东墙', W - 3, 5, 1, 0, (q) => q.x < W - 1], ['西墙', 2, 10, -1, 0, (q) => q.x > 1]];
  for (const d of [1, -1]) for (const [name, x, y, dx, dy, ok] of WALLS) {
    H.face(0); H.sway = 0; G.Actor.place(p, x, y);
    for (let k = 0; k < 9; k++) {
      push(dx, dy);
      const q = spot(p);
      assert.ok(ok(q), `${name}，往${d > 0 ? '右' : '左'}转了 ${k} 面：到了 ${q.x.toFixed(2)},${q.y.toFixed(2)}`);
      H.spin(d); rest();
    }
    push(-dx, -dy); assert.ok(Math.hypot(spot(p).x - x, spot(p).y - y) < 3, `${name}：还走得开`);
  }
});

test('出门、换一局、睡着：没转完的不留着', () => {
  start(3); H.slide(0.3); H.leave(); assert.equal(H.sway, 0);
  H.enter(); assert.equal(H.sway, 0); H.slide(0.3); G.Sim.init(fresh(4)); assert.equal(H.sway, 0);
  H.slide(0.3); assert.equal(H.sway, 0, '不在屋里，滑了不算');
});
