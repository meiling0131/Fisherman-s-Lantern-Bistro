'use strict';
// 隔墙：砌在屋子当中，两面都能挂。规则在 places/decor.js，换着面看在 places/spin.js，搭进屋里在 places/home.js。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const D = () => G.Decor, H = () => G.Home;
/** 开一局：楼全满级，屋里空着，人在屋里。cot 是小屋几级。 */
function start(o) {
  const q = Object.assign({ day: 30, cot: G.BUILDINGS.cottage.max }, o), s = fresh(1);
  s.day = q.day; s.daily = G.newDaily(q.day); s.clock = 10; s.coins = 999999;
  s.buildings.restaurant = 6; s.buildings.cottage = q.cot;
  s.tale.from = 1; s.tale.read = 9;
  G.Sim.init(s);
  G.Home.enter();
  return s;
}
/** 白拿一件摆上，返回它在 put 里是第几个；摆不下是 -1。 */
function set(s, id, x, y, r, room) { D().give(s, id); return D().put(s, id, x, y, r, room) ? s.home.put.length - 1 : -1; }
const seen = (id) => { H().refresh(); return H().map.objects.find((o) => (o.id || o.kind) === id); };
const look = (v) => { H().face(v); H().refresh(); };
const same = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));

test('隔墙有两种，3 格和 5 格；册子里排在「墙上」那页最前头，一样最多买六道，院子里砌不得', () => {
  const s = start(), F = G.FURNITURE;
  assert.deepEqual(['part3', 'part5'].map((id) => [F[id].name, F[id].w, F[id].h, F[id].on, D().turns(id)]), [['隔墙', 3, 1, 'floor', 2], ['长隔墙', 5, 1, 'floor', 2]]);
  assert.deepEqual(D().shelf(s, 'wall').slice(0, 2).map((q) => q.id), ['part3', 'part5']);
  for (let i = 0; i < 6; i++) assert.ok(D().buy(s, 'part5'), `第 ${i + 1} 道买得了`);
  assert.equal(D().buy(s, 'part5'), false);
  assert.match(D().hold(s, 'part5'), /六道/);
  assert.ok(D().buy(s, 'part3'), '另一种不受影响');
  assert.match(D().why(s, 'part5', 40, 8, null, 0), /屋里/);
  assert.match(D().why(s, 'part5', 12.5, 8, null, 0), /格子/, '只按整格砌，几道才接得齐');
});

test('两面都能挂，写着是哪一道、哪一面、从左头数第几格；叠着的、出了头的、太高的挂不下', () => {
  const s = start();
  assert.equal(set(s, 'part5', 10, 8), 0);
  assert.equal(s.home.put[0].no, 1);
  assert.equal(set(s, 'scroll', 1, 1, 0, 'd1'), 1);
  assert.equal(set(s, 'scroll', 1, 1, 1, 'd1'), 2, '背面同一处不碍着');
  assert.deepEqual(s.home.put[1], { id: 'scroll', x: 1, y: 1, room: 'd1' });
  assert.deepEqual(s.home.put[2], { id: 'scroll', x: 1, y: 1, r: 1, room: 'd1' });
  const why = (id, x, y, r, room) => D().why(s, id, x, y, null, r, room);
  assert.match(why('fan', 0.5, 1, 0, 'd1'), /挂着东西/);
  assert.equal(why('fan', 2, 1, 0, 'd1'), '');
  assert.equal(why('fan', 3, 1, 0, 'd1'), '');
  assert.match(why('fan', 3.5, 1, 0, 'd1'), /隔墙/);
  assert.match(why('fan', -1, 1, 0, 'd1'), /隔墙/);
  assert.match(why('fan', 2, 0, 0, 'd1'), /隔墙|挂/, '只有一排高');
  assert.match(why('fan', 2, 1, 2, 'd1'), /隔墙/, '只有正面、背面');
  assert.match(why('fan', 2, 1, 0, 'd9'), /隔墙/, '没有这一道');
  assert.match(why('window', 2, 1, 0, 'd1'), /外头/);
  assert.match(why('seaview', 1, 0, 0, 'd1'), /外头|隔墙/);
  assert.ok(why('lamps', 0, 0, 0, 'd1'), '梁上的灯挂不到隔墙上');
  D().take(s, 'calendar');
  assert.ok(set(s, 'chili', 3, 1, 0, 'd1') > 0);
  assert.equal(why('scroll', 3, 1, 0), '', '北墙同样那一格不受影响');
});

test('横着的，朝北看见正面、朝南看见背面；竖着的，朝东、朝西看。左右次序照着眼前这面', () => {
  const s = start();
  set(s, 'part5', 10, 8);
  set(s, 'chili', 0, 1, 0, 'd1'); set(s, 'fan', 3, 1, 1, 'd1');
  look(0);
  let wall = seen('part5'), c = seen('chili');
  assert.deepEqual([wall.x, wall.y, wall.w, wall.h], [10, 8, 5, 1]);
  assert.deepEqual([c.x, c.w, c.base], [10, 1, 9]);
  assert.equal(seen('fan'), undefined);
  look(2);
  wall = seen('part5');
  const f = seen('fan');
  assert.equal(seen('chili'), undefined);
  assert.equal(f.base, wall.y + 1);
  assert.equal(f.x, wall.x, '正面数第 3 格起的两格，到了背面是最左头');
  look(1);
  assert.equal(seen('chili'), undefined); assert.equal(seen('fan'), undefined);
  assert.deepEqual([seen('part5').w, seen('part5').h], [1, 5], '侧着看是一溜墙头');
  look(0);
  assert.ok(D().turn(s, 0));
  look(1);
  wall = seen('part5'); c = seen('chili');
  assert.deepEqual([wall.w, wall.h], [5, 1]);
  assert.deepEqual([c.x, c.base], [wall.x, wall.y + 1], '转过来，它还在最左头');
  look(3);
  assert.equal(seen('fan').x, seen('part5').x);
});

test('挂在隔墙上的，画在它脸上：不比墙头高，也不拖到地上；站在跟前那一行够得着', () => {
  const s = start();
  set(s, 'part5', 10, 8);
  for (const id of ['scroll', 'tapestry']) {
    const i = set(s, id, id === 'scroll' ? 0 : 2, 1, 0, 'd1');
    assert.ok(i > 0);
    const o = seen(id), foot = o.base * 16;
    assert.ok(o.box[0] >= foot - H().PART && o.box[1] <= foot - 6, `${id} ${o.box} 墙根 ${foot}`);
    assert.ok(o.low);
    assert.ok(o.stands.every((t) => t.y === o.base && t.x >= o.x && t.x < o.x + o.w));
  }
});

test('挪隔墙、转隔墙，挂的跟着走；收隔墙，挂的回手里，一件不少', () => {
  const s = start(), log = record('decor:down');
  set(s, 'part5', 10, 8); set(s, 'part3', 10, 12);
  set(s, 'chili', 0, 1, 0, 'd1'); set(s, 'fan', 3, 1, 1, 'd1'); set(s, 'hat', 0, 1, 0, 'd2'); set(s, 'scroll', 12, 1, 0);
  const own = JSON.stringify(s.home.own), hung = JSON.stringify(s.home.put.slice(2));
  assert.ok(D().move(s, 0, 14, 6));
  assert.ok(D().turn(s, 0));
  assert.equal(JSON.stringify(s.home.put.slice(2)), hung, '存的是墙上第几格，墙怎么挪都不用改');
  assert.ok(D().take(s, 0));
  assert.deepEqual(s.home.put.map((q) => q.id), ['part3', 'hat', 'scroll']);
  assert.equal(JSON.stringify(s.home.own), own);
  assert.deepEqual([D().left(s, 'chili'), D().left(s, 'fan'), D().left(s, 'part5'), D().left(s, 'hat')], [1, 1, 1, 0]);
  assert.deepEqual(log.map((e) => [e.p.n, e.p.why]), [[2, 'part']]);
  set(s, 'part5', 10, 8);
  assert.equal(s.home.put[3].no, 3, '新砌的不跟还在的撞号');
});

test('原来的年历、匾也能挪到隔墙上；读档还在那儿；收了墙，它们也收回手里', () => {
  const s = start();
  set(s, 'part3', 10, 8);
  assert.ok(D().move(s, 'calendar', 1, 1, 1, 'd1'));
  assert.deepEqual(s.home.fix.calendar, [1, 1, 1, 'd1']);
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back.home.fix.calendar, [1, 1, 1, 'd1']);
  look(0);
  assert.equal(seen('calendar'), undefined);
  assert.equal(D().sees(s, 'calendar'), 2, '要转到朝南那面才看得见');
  H().visit(H().aim('calendar'));
  assert.equal(H().map.frame.v, 2, '要看年历，先转过去');
  assert.ok(D().take(s, 0));
  assert.equal(s.home.fix.calendar, 0);
  assert.ok(D().plan(s).spare.includes('calendar'));
});

test('原来的摆设挂在隔墙正面、背面，读一遍都还在那儿；老地方后来挂上的也不动', () => {
  for (const r of [0, 1]) for (const k of ['calendar', 'trophy', 'medals']) {
    const s = start(), at = D().plan(s).things.find((t) => t.kind === k);
    set(s, 'part5', 10, 8);
    assert.ok(D().move(s, k, 1, 1, r, 'd1'), `${k} 挂得到第 ${r} 面`);
    assert.ok(set(s, 'chili', at.x, at.y) > 0, `${k} 老地方挂别的`);
    const back = G.deserialize(G.serialize(G.deserialize(G.serialize(s))));
    same([back.home.fix, back.home.put], [s.home.fix, s.home.put]);
  }
  const s = start(); set(s, 'part5', 10, 8);
  for (const at of [[1, 1, 'x', 'd1'], [1, 1, null, 'd1']]) { const q = JSON.parse(G.serialize(s)); q.home.fix.calendar = at; assert.deepEqual(G.deserialize(JSON.stringify(q)).home.fix.calendar, [1, 1, 0, 'd1'], '写坏的面当正面'); }
  for (const at of [[1, 1, 0, 'd7'], [1, 1, 2, 'd1']]) { const q = JSON.parse(G.serialize(s)); q.home.fix.calendar = at; assert.equal(G.deserialize(JSON.stringify(q)).home.fix.calendar, undefined, '没有那道墙、没有那一面，回老地方'); }
});

test('读进来、存出去不变；没有那道墙的、写坏了的收回手里；两道撞了号的分开', () => {
  const s = start();
  set(s, 'part5', 10, 8); set(s, 'part3', 6, 12, 1);
  set(s, 'chili', 0, 1, 0, 'd1'); set(s, 'fan', 3, 1, 1, 'd1'); set(s, 'hat', 2, 1, 0, 'd2');
  const a = G.deserialize(G.serialize(s));
  same(a.home.put, s.home.put); same(a.home.own, s.home.own);
  const bad = JSON.parse(G.serialize(s));
  bad.home.put.unshift({ id: 'nianhua', x: 0, y: 1, room: 'd7' }, { id: 'scroll', x: 9, y: 1, room: 'd1' });
  bad.home.own.nianhua = 1; bad.home.own.scroll = 1;
  const b = G.deserialize(JSON.stringify(bad));
  assert.deepEqual([D().left(b, 'nianhua'), D().left(b, 'scroll')], [1, 1]);
  assert.equal(b.home.put.length, 5);
  const twin = JSON.parse(G.serialize(s));
  twin.home.put[1].no = 1;
  const t = G.deserialize(JSON.stringify(twin)), nos = t.home.put.filter((q) => q.no).map((q) => q.no);
  assert.equal(new Set(nos).size, 2);
  for (const q of twin.home.put) if (q.no) q.no = 1e300;      // 大得加一也还是它自己
  assert.equal(new Set(G.deserialize(JSON.stringify(twin)).home.put.filter((q) => q.no).map((q) => q.no)).size, 2);
  for (const no of [undefined, 0, -1, 1.5, 'x', null]) { const w = JSON.parse(G.serialize(s)); w.home.put[0].no = no; const u = G.deserialize(JSON.stringify(w)); assert.ok(u.home.put.filter((q) => q.id === 'part5').every((q) => Number.isInteger(q.no) && q.no > 0)); }
});

test('堵了路的不让砌；隔墙拦着人，得绕过去', () => {
  const s = start({ cot: 1 });
  const lost = [];
  for (let y = 2; y < 8; y++) for (let x = 1; x < 6; x++) lost.push(D().why(s, 'part5', x, y, null, 0));
  assert.ok(lost.some((t) => /走不到/.test(t)), '小屋里横着砌一道，总有走不到的');
  const big = start();
  set(big, 'part5', 10, 8);
  H().refresh();
  const m = H().map;
  for (let x = 10; x < 15; x++) assert.ok(m.blocked[8 * m.w + x]);
  assert.ok(!m.blocked[8 * m.w + 9] && !m.blocked[8 * m.w + 15]);
});

test('四面墙都满了，还能给它在隔墙上找一处：先挑朝着眼前的', () => {
  const s = start();
  set(s, 'part5', 10, 8);
  assert.deepEqual(D().slots(s, 'fan', null, 0)[0], { x: 0, y: 1, r: 0, room: 'd1' });
  assert.deepEqual(D().slots(s, 'fan', null, 2)[0], { x: 0, y: 1, r: 1, room: 'd1' });
  assert.deepEqual(D().slots(s, 'fan', null, 1), []);
  assert.equal(D().slots(s, 'fan').filter((q) => q.x % 1 === 0).length, 8);
  assert.deepEqual(D().slots(s, 'stool'), [], '不是挂墙的');
  for (const x of [0, 2]) for (const r of [0, 1]) set(s, 'fan', x, 1, r, 'd1');
  assert.deepEqual(D().slots(s, 'fan'), []);
  assert.equal(D().slots(s, 'fan', 1).length, 1 + 0, '拿着的那件，原来的地方算空着');
});

test('站在隔墙跟前，大按钮说的是墙上挂着的；光墙不来抢，点着它才敲', () => {
  const s = start(), log = record('toast');
  set(s, 'part5', 10, 8);
  look(0);
  G.Actor.place(G.player, 12, 9);
  const near = () => (H().near() || { target: {} }).target.id;
  assert.notEqual(near(), 'part5');
  set(s, 'scroll', 2, 1, 0, 'd1');
  look(0);
  assert.equal(near(), 'scroll');
  H().use(seen('part5'));
  assert.match(log.at(-1).p.text, /敲/);
});

test('手指点着墙上的画，拿到的是画；点着空着的那截，才是墙', () => {
  const s = start();
  set(s, 'part5', 10, 8); set(s, 'chili', 0, 1, 0, 'd1'); set(s, 'calendar', 1, 1, 0, 'd1');
  look(0);
  for (const id of ['chili', 'calendar']) { const o = H().map.objects.find((q) => (q.id || q.kind) === id); assert.equal(H().pick((o.x + 0.5) * 16, (o.box[0] + o.box[1]) / 2), o, id); }
  const wall = H().map.objects.find((q) => q.id === 'part5');
  assert.equal(H().pick((wall.x + 4.5) * 16, wall.y * 16 - 4), wall);
});

test('串门的、收拾屋子的、凑套的，都不会叫挂在隔墙上的绊着', () => {
  const s = start();
  set(s, 'part5', 10, 8);
  const n = D().cosy(s);
  set(s, 'village_photo', 1, 1, 0, 'd1');
  assert.equal(D().cosy(s) - n, G.FURNITURE.village_photo.cosy, '挂在隔墙上，温馨度照算');
  s.daily.decor.call = 'father';
  assert.ok(D().caller(s).lines.length);
  for (let v = 0; v < 4; v++) { look(v); assert.ok(H().map.objects.length > 5); }
});
