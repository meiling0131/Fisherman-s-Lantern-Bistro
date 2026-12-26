'use strict';
// 小屋转着看：四面都走得通、点得着，人和东西都在原处；四面墙都能挂；摆东西按半格挪。坐标怎么换算在 tests/spin.test.js。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');
require('../js/ui/furnlife.js');                  // 院子里的动静，晚到的，不碰 DOM

const DT = 0.05, H = G.Home, D = G.Decor, F = G.FURNITURE, X = G.FIXTURES, VIEWS = [0, 1, 2, 3];

/** 第 day 天，小屋 cot 级，小馆 lv 级，钱管够，天晴。 */
function start(o) {
  const q = Object.assign({ day: 26, clock: 10, lv: 6, cot: 5, home: 0 }, o), s = fresh(3);
  Object.assign(s, { day: q.day, daily: G.newDaily(q.day), clock: q.clock, coins: 999999 });
  Object.assign(s.buildings, { restaurant: q.lv, cottage: q.cot });
  s.daily.weather = '晴天'; s.tale.from = 1; s.tale.read = 9; s.tale.home = q.home; s.gate.free = 1;
  Object.assign(s.flags, { in_wing: true, in_yard: true, hopes: true });
  G.Sim.init(s);
  return s;
}
const run = (seconds, cond) => { for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; } return false; };
const set = (s, id, x, y, r, room) => { D.give(s, id); assert.ok(D.put(s, id, x, y, r, room), `${id} 摆不下：${D.why(s, id, x, y, null, r, room)}`); return s.home.put.length - 1; };
const at = (i) => H.map.objects.find((o) => (o.kind === 'furn' ? o.i : o.kind) === i);
const tile = (a) => G.Actor.tileOf(a);
/** 她脚下这一点，朝北那面算的（格，带小数）。 */
const spot = (a) => H.map.frame.unpt(a.x / 16, a.y / 16);
const near = (a, b) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
const turnTo = (s, v) => { s.home.view = v; };

// ---------- 走得通 ----------

test('哪一级、哪一面：原来的摆设样样走得到、点得着，两扇门都在走得到的地方', () => {
  for (let cot = 1; cot <= 7; cot++) for (const v of VIEWS) {
    const s = start({ cot }), say = `${cot} 级第 ${v} 面`;
    turnTo(s, v); H.enter();
    const me = tile(G.player), floor = H.map.objects.filter((o) => o.on === 'floor');
    assert.ok(floor.length >= 8, `${say} 只有 ${floor.length} 样`);
    for (const o of H.map.objects) {
      if (!o.act) continue;
      const to = G.Map.standTile(H.map, o, G.player.x, G.player.y);
      assert.ok(to && G.Path.find(H.map, me.x, me.y, to.x, to.y), `${say}：走不到${o.name || o.kind}`);
      const [px, py] = o.span ? [(o.x + o.w / 2) * 16, (o.span[0] + o.span[1]) / 2] : [(o.x + o.w / 2) * 16, (o.y + o.h / 2) * 16];
      assert.ok(G.Map.pickObject(H.map, px, py), `${say}：点不着${o.kind}`);
    }
    assert.equal(H.map.objects.filter((o) => o.kind === 'door').length, cot === 7 ? 2 : 1, say);
    H.leave();
  }
});

test('从哪一面都能进屋、出门：进来站在门里头、脸朝屋里；踩上门槛就出去', () => {
  for (const cot of [1, 5, 7]) for (const v of VIEWS) {
    const s = start({ cot });
    turnTo(s, v); H.enter();
    const [door] = H.map.doors, t = tile(G.player);
    assert.deepEqual([t.x, t.y], [door.inside.x, door.inside.y]);
    assert.equal(G.player.dir, ['up', 'left', 'down', 'right'][v]);
    run(0.3);
    const left = record('home:leave');
    H.tap(door.x * 16 + 8, door.y * 16 + 8);
    assert.ok(run(4, () => !H.inside), `${cot} 级第 ${v} 面出不了门`);
    assert.equal(left.length, 1);
    H.enter();                                             // 推着摇杆走出去也一样
    G.player.steer = { x: { right: 1, left: -1 }[door.side] || 0, y: { down: 1, up: -1 }[door.side] || 0 };
    assert.ok(run(3, () => !H.inside)); G.player.steer = null;
  }
});

test('隔着几间：朝东朝西看，从正屋一路穿过墙上的月洞门走到院子', () => {
  for (const v of VIEWS) {
    const s = start({ cot: 7 });
    turnTo(s, v); H.enter();
    const yard = H.map.rooms.find((q) => q.out);
    H.visit({ act: 'room', x: yard.x + 3, y: yard.y + 6, w: 1, h: 1 });
    assert.ok(run(20, () => !G.player.moving && G.player.path === null), '还在走');
    const t = tile(G.player);
    assert.ok(t.x >= yard.x && t.x < yard.x + yard.w && t.y >= yard.y && t.y < yard.y + yard.h, `第 ${v} 面没走到院子`);
    H.leave();
  }
});

// ---------- 转 ----------

test('转一面：人还站在原来那格、脸还朝原来那边；转四下，跟没转过一样；转到哪面记着', () => {
  for (const cot of [1, 5, 7]) {
    const s = start({ cot }), said = record('home:spin');
    H.enter(); run(0.2);
    const o = H.closest(H.map, 5, 5); G.Actor.place(G.player, o.x, o.y); G.player.dir = 'left';
    const from = spot(G.player), facing = (d) => G.Spin.undir(d, G.Spin.view(s));
    for (let k = 1; k <= 4; k++) {
      assert.equal(H.spin(1), k % 4);
      assert.ok(near(spot(G.player), from), `${cot} 级转到第 ${k % 4} 面，人挪了地方`);
      assert.equal(facing(G.player.dir), 'left');
      assert.equal(s.home.view, k % 4);
    }
    assert.deepEqual([G.player.x, G.player.y, G.player.dir], [o.x * 16 + 8, o.y * 16 + 8, 'left']);
    H.spin(-1); assert.equal(s.home.view, 3);
    H.leave(); H.enter();
    assert.equal(G.Spin.view(s), 3, '出门再进来，还是那面');
    assert.equal(said.length, 5); H.leave();
  }
});

test('走着走着转了一面：接着往那儿走；坐着的还坐着，脸朝着椅子朝的那边', () => {
  const s = start({ cot: 7 }), i = set(s, 'stool', 15, 9), k = set(s, 'couch', 15, 5, 1);
  H.enter();
  H.visit(at(i));
  run(0.8); assert.ok(G.player.moving);
  H.spin(1); assert.ok(G.player.path && G.player.path.length, '不走了');
  assert.ok(run(12, () => H.seat), '没坐上');
  assert.equal(H.seat, at(i));
  H.spin(1); assert.equal(H.seat, at(i)); assert.equal(H.seat.x, H.map.frame.rect({ x: 15, y: 9, w: 1, h: 1 }).x);
  H.visit(at(k)); assert.ok(run(12, () => H.seat && H.seat.i === k));
  const see = []; for (let n = 0; n < 4; n++) { see.push(G.player.dir); assert.equal(G.player.dir, D.face(at(k))); H.spin(1); }
  assert.equal(new Set(see).size, 4);
});

test('要看的挂在别的墙上：大按钮照样说，点了先转过去再走到跟前', () => {
  const s = start({ day: 3, clock: 7, lv: 1, cot: 1 }), open = record('ui:open');
  s.flags.hopes = false; s.tale.read = 99; s.tale.mail = 0;
  turnTo(s, 2); H.enter();
  const g = H.guide();
  assert.equal(g.label, '看看墙上的灯');
  H.visit(g.obj);
  assert.equal(s.home.view, 0, '没转过去');
  assert.ok(run(6, () => open.length)); assert.equal(open[0].p.panel, 'hopes');
});

test('来串门的坐着、院子里的猫和他：转一面，都还在原处', () => {
  const s = start({ cot: 7, clock: 6, home: 20 });
  Object.assign(s.cat, { home: true, fed: 3, love: 5, name: '大福' });
  set(s, 'stool', 8, 9);
  s.daily.decor.call = 'father'; s.daily.decor.gave = 'shrimp';
  H.wake(); run(3);
  const F2 = G.HomeFolk, all = () => F2.list.concat(F2.cat || []), was = all().map((p) => spot(p.actor));
  assert.ok(all().length >= 2, `屋里才 ${all().length} 位`);
  for (let k = 0; k < 4; k++) {
    H.spin(1);
    all().forEach((p, i) => { assert.ok(near(spot(p.actor), was[i]), `${p.name} 挪了地方`); assert.ok(H.map.objects.includes(p.obj)); const b = p.on || tile(p.actor); assert.deepEqual([p.obj.x, p.obj.y], [b.x, b.y]); });
  }
  run(20);
  for (const p of all()) { const t = tile(p.actor); assert.ok(p.on || G.Map.walkable(H.map, t.x, t.y), `${p.name} 站进东西里了`); }
});

// ---------- 四面墙 ----------

test('四面墙都能挂：挂在哪面，看哪面才看得见、碰得到；存一回再读还在', () => {
  for (const cot of [1, 5, 7]) {
    const s = start({ cot }), ids = ['scroll', 'fan', 'hat', 'chili'], i = [];
    if (cot === 1) s.home.fix.calendar = 0;                  // 头一级北墙原来就挂满了，腾一处出来
    for (const r of VIEWS) { const q = D.spots(s, ids[r], null, r)[0]; assert.ok(q, `${cot} 级第 ${r} 面墙挂不下`); i.push(set(s, ids[r], q.x, q.y, r, q.room)); }
    if (cot > 5) { const q = D.spots(s, 'nianhua', null, 1).find((t) => t.room === 'wing'); i.push(set(s, 'nianhua', q.x, q.y, 1, 'wing')); }
    const back = G.deserialize(G.serialize(s));
    assert.deepEqual(back.home.put, s.home.put);
    for (const v of VIEWS) {
      turnTo(s, v); H.enter();
      ids.forEach((id, r) => { const o = at(i[r]); assert.equal(!!o, r === v, `${id} 挂在第 ${r} 面，朝第 ${v} 面看`); if (o) { assert.ok(o.span[1] > o.span[0]); assert.ok(o.stands.length); assert.equal(G.Map.pickObject(H.map, (o.x + o.w / 2) * 16, (o.span[0] + o.span[1]) / 2), o); } });
      if (cot > 5) assert.equal(!!at(i[4]), v === 1);
      H.leave();
    }
  }
});

test('门口、月洞门那一截不许挂低的；门头上挂得', () => {
  const s = start({ cot: 7 });
  H.enter(); H.leave();                                    // 月洞门定下来
  const g = s.home.gate[0];
  D.give(s, 'hat', 3);
  assert.match(D.why(s, 'hat', 4, 1, null, 2), /门/);
  assert.equal(D.why(s, 'hat', 4, 0, null, 2), '');
  assert.match(D.why(s, 'hat', g, 1, null, 1), /门/);
  assert.match(D.why(s, 'hat', g, 1, null, 3, 'wing'), /门/);
  assert.equal(D.why(s, 'hat', g, 0, null, 1), '');
  assert.equal(D.why(s, 'hat', 2, 1, null, 3), '');       // 正屋的西墙是外墙，没有门
});

test('墙上新开月洞门：先挑没挂东西的那一截；躲不开的取下来收回手里，说一声；窗不留在两间当中的墙上', () => {
  const s = start({ cot: 5 });
  const mid = set(s, 'fan', 7, 1, 1);
  s.buildings.cottage = 6; H.enter(); H.leave();
  assert.equal(s.home.put[mid].id, 'fan'); assert.ok(s.home.gate[0] >= 10 || s.home.gate[0] <= 4, `开在了第 ${s.home.gate[0]} 行，扇子还挂在那儿`);
  const t = start({ cot: 5 }), log = record('decor:down');
  for (let y = 2; y < 14; y += 2) set(t, 'fan', y, 1, 1);
  set(t, 'hat', 5, 0, 1);
  assert.ok(D.move(t, 'window', 9, 0, 1)); set(t, 'chili', 4, 1);
  t.buildings.cottage = 6; H.enter(); H.leave();
  const g = t.home.gate[0];
  assert.ok(g); assert.equal(log.length, 1); assert.equal(log[0].p.n, 6 - t.home.put.filter((q) => q.id === 'fan').length);
  for (const q of t.home.put.filter((k) => k.id === 'fan')) assert.ok(q.x >= g + 2.5 || q.x + 2 <= g - 0.5, `第 ${q.x} 行的扇子还挡着门`);
  assert.ok(t.home.put.some((q) => q.id === 'hat'), '挂在高处的不用动');
  assert.ok(t.home.put.some((q) => q.id === 'chili'), '窗原来的地方挂上了辣椒，不许去占');
  const w = t.home.fix.window; assert.ok(!w[2] && !D.why(t, 'window', w[0], w[1]), '窗回北墙了');
  assert.match(D.why(t, 'window', 9, 0, null, 1), /看不见外头/); assert.match(D.why(t, 'seaview', 4, 0, null, 3, 'wing'), /看不见外头/);
  assert.equal(D.why(t, 'window', 9, 0, null, 3), '');
});

test('挂的按半格挪、高低一档一档：小的能凑近，叠着不行；半格以外的零头不认', () => {
  const s = start({ cot: 5 });
  s.home.fix = { trophy: 0, medals: 0, calendar: 0 };
  D.give(s, 'hat', 5);
  assert.ok(D.put(s, 'hat', 9.5, 0.25));
  assert.match(D.why(s, 'hat', 10, 0.25), /挂着东西/); assert.match(D.why(s, 'hat', 9, 0), /挂着东西/);
  assert.equal(D.why(s, 'hat', 10.5, 0.5), '');
  assert.equal(D.why(s, 'hat', 9.5, 1), '');               // 上头那顶矮，底下还塞得下一顶
  assert.match(D.why(s, 'hat', 12.3, 0), /对准/); assert.match(D.why(s, 'hat', 12, 0.3), /对准/);
});

// ---------- 地上按半格 ----------

test('地上按半格摆：半格的也算数，盖到一点的格子走不了，挨着的能贴紧', () => {
  const s = start({ cot: 5 });
  const a = set(s, 'stool', 12.5, 8), b = set(s, 'stool', 13.5, 8.5);
  assert.match(D.why(s, 'stool', 13, 8), /有东西/);
  assert.match(D.why(s, 'stool', 12.25, 10), /对准/);
  H.enter();
  for (const [x, y] of [[12, 8], [13, 8], [14, 8], [13, 9], [14, 9]]) assert.ok(!G.Map.walkable(H.map, x, y), `${x},${y} 该挡着`);
  for (const [x, y] of [[11, 8], [12, 7], [15, 8], [12, 9]]) assert.ok(G.Map.walkable(H.map, x, y), `${x},${y} 该走得了`);
  for (const i of [a, b]) { const o = at(i); assert.ok(o.stands.length && o.stands.every((t) => G.Map.walkable(H.map, t.x, t.y))); }
  H.visit(at(b)); assert.ok(run(10, () => H.seat)); H.leave();
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back.home.put, s.home.put);
  assert.ok(D.take(s, a)); H.enter();                      // 收走一件，挨着的那件占的格子还挡着
  assert.ok(!G.Map.walkable(H.map, 13, 8)); assert.ok(G.Map.walkable(H.map, 12, 8));
});

test('转着看的时候占的格子也一致：哪一面，走得了的地方都一样多，路也一样通', () => {
  const s = start({ cot: 7 });
  set(s, 'bookcase', 10.5, 5, 1); set(s, 'couch', 14, 8.5, 2); set(s, 'bench', 6, 10.5, 1); set(s, 'eight_table', 27, 6.5); set(s, 'peanut_bench', 9.5, 12, 0);
  const n = VIEWS.map((v) => {
    turnTo(s, v); H.enter();
    const inside = (x, y) => H.map.rooms.some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
    let k = 0, m = 0; for (let y = 0; y < H.map.h; y++) for (let x = 0; x < H.map.w; x++) if (inside(x, y)) { if (!H.map.blocked[y * H.map.w + x]) k++; if (H.map.open[y * H.map.w + x]) m++; }
    H.leave(); return [k, m];
  });
  for (const q of n) assert.deepEqual(q, n[0]);
});

test('挑空地方要快：满满一屋子、七级，给一件家具找遍每个半格', () => {
  const s = start({ cot: 7 });
  let n = 0;
  for (const id of Object.keys(F)) { const f = F[id]; if (f.on !== 'floor' || n > 40) continue; const q = D.spots(s, id)[7 * n % 200]; if (q) { set(s, id, q.x, q.y); n++; } }
  assert.ok(n > 30);
  let got = 0;
  const ms = Math.min(...[1, 2, 3, 4].map(() => { const t = performance.now(); got = D.spots(s, 'stool').length; return performance.now() - t; }));      // 机器正忙的时候一回不准，挑最快的
  assert.ok(got > 200); assert.ok(ms < 60, `找了 ${ms.toFixed(0)} 毫秒`);
});

test('随便摆、随便转着看：四面里走得到的样样还走得到，没有两件叠着', () => {
  G.setSeed(77);
  for (let n = 0; n < 6; n++) {
    const s = start({ cot: 3 + n % 5 }), ids = Object.keys(F).filter((id) => ['floor', 'rug', 'wall'].includes(F[id].on));
    for (let k = 0; k < 60; k++) {
      const id = G.pick(ids), wall = F[id].on === 'wall', r = wall ? G.randInt(0, 3) : G.randInt(0, D.turns(id) - 1), list = D.spots(s, id, null, r), q = list.length && G.pick(list);
      if (q) set(s, id, q.x, q.y, r, q.room);
    }
    for (const v of VIEWS) {
      turnTo(s, v); H.enter();
      const me = tile(G.player), solid = H.map.objects.filter((o) => o.on === 'floor');
      for (const kind of ['bed', 'table']) { const o = at(kind); assert.ok(o.stands.some((t) => G.Path.find(H.map, me.x, me.y, t.x, t.y)), `第 ${v} 面走不到 ${kind}`); }
      solid.forEach((a, i) => solid.slice(i + 1).forEach((b) => assert.ok(a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h, `${a.id || a.kind} 和 ${b.id || b.kind} 叠着`)));
      H.leave();
    }
    const back = G.deserialize(G.serialize(s));
    assert.deepEqual(back.home.put, s.home.put); assert.deepEqual(back.home.fix, s.home.fix);
  }
});

test('暖炉挨着哪面墙都行，当中不行；转过去看，烟管从挨着的那道墙出去', () => {
  const s = start({ cot: 5 });
  assert.equal(D.why(s, 'heater', 9, 2), ''); assert.equal(D.why(s, 'heater', 22, 8), ''); assert.equal(D.why(s, 'heater', 1, 11), ''); assert.equal(D.why(s, 'heater', 9, 14), '');
  assert.match(D.why(s, 'heater', 9, 8), /墙/);
  assert.ok(D.move(s, 'heater', 22, 8));
  for (const v of VIEWS) { turnTo(s, v); H.enter(); assert.equal(at('heater').flue, ['right', 'back', 'left', ''][v], `第 ${v} 面`); H.leave(); }
});

test('坏数据：转到没有的那一面、挂在没有的墙上、零头对不上的，都不出错；东西回到手里', () => {
  const s = start({ cot: 5 });
  s.home.view = 9; s.home.own = { hat: 3, stool: 2 };
  s.home.put = [{ id: 'hat', x: 3, y: 1, r: 7 }, { id: 'hat', x: 5, y: 0, r: 1, room: 'nowhere' }, { id: 'stool', x: 12.3, y: 8 }, { id: 'stool', x: 12.5, y: 8 }, { id: 'hat', x: 'a', y: 0 }];
  const back = G.deserialize(G.serialize(s));
  assert.equal(back.home.view, 0);
  assert.equal(back.home.own.hat, 3); assert.equal(back.home.own.stool, 2);
  assert.ok(back.home.put.filter((q) => q.id === 'stool').length === 1);
  for (const q of back.home.put) assert.equal(D.why(back, q.id, q.x, q.y, back.home.put.indexOf(q), q.r, q.room), '');
});

test('手里拿着还没放下的：换到眼下这一面看是什么样，跟真放下去的一模一样；挂在别的墙上的看不见', () => {
  const s = start({ cot: 7 }), same = ['x', 'y', 'w', 'h', 'r', 'box'];
  H.enter();
  for (const [id, x, y, r, room] of [['bench', 8, 6, 1], ['daybed', 27.5, 7, 0], ['scroll', 9, 0.25, 0], ['scroll', 4, 0, 1, 'wing'], ['nianhua', 30.5, 0, 2]]) for (const v of VIEWS) {
    turnTo(s, v); s.home.put = []; H.refresh();
    const ghost = H.onto({ id, x, y, r, room, w: D.dims(id, r)[0], h: D.dims(id, r)[1], on: F[id].on, tall: F[id].tall, kind: 'furn' });
    const i = set(s, id, x, y, r, room); H.refresh();
    const real = at(i);
    assert.equal(!ghost, !real, `${id} 第 ${v} 面`);
    if (F[id].on === 'wall') assert.equal(!!real, v === r, `${id} 挂在第 ${r} 面墙上，第 ${v} 面`);
    if (real) for (const k of same) assert.deepEqual(ghost[k], real[k], `${id} 第 ${v} 面的 ${k}`);
  }
});

test('新拿的一件先比在整格上，好对齐；说了离哪儿近的，就挑最近的，半格也行', () => {
  const s = start({ cot: 5 });
  for (const id of ['bookcase', 'stool', 'scroll', 'tapestry']) { const q = D.spot(s, id); assert.ok(q.x % 1 === 0 && q.y % 1 === 0, `${id}：${JSON.stringify(q)}`); }
  assert.deepEqual(D.spot(s, 'bookcase', { x: 12, y: 8 }), { x: 11, y: 7.5 });
  const q = D.spot(s, 'bookcase', { x: 12, y: 8, whole: 1 });
  assert.ok(q.x % 1 === 0 && q.y % 1 === 0, JSON.stringify(q));
});
