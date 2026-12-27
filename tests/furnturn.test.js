'use strict';
// 家具转四个向：占的格子跟着换，路不堵，老存档看着和从前一样。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const D = G.Decor, H = G.Home, F = G.FURNITURE, X = G.FIXTURES;
const def = (id) => F[id] || X[id];
/** 开一局：小屋 cot 级，小馆 lv 级，钱管够。 */
function start(cot = 3, lv = 6, day = 9) {
  const s = fresh(1);
  Object.assign(s, { day, daily: G.newDaily(day), clock: 10, coins: 99999 });
  Object.assign(s.buildings, { restaurant: lv, cottage: cot });
  s.tale.from = 1; s.tale.read = 9;
  G.Sim.init(s);
  return s;
}
function set(s, id, x, y, r) { D.give(s, id); return D.put(s, id, x, y, r); }
const TURNS = () => Object.keys(F).concat(Object.keys(X)).filter((id) => D.turns(id) > 1);
const FLOOR = () => Object.keys(F).filter((id) => F[id].on === 'floor' || F[id].on === 'rug');
/** 地图上这件盖住的格子，一格一个「x,y」。 */
const cells = (o) => { const out = []; for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) out.push(`${x},${y}`); return out; };
const at = (i) => H.map.objects.find((o) => (o.kind === 'furn' ? o.i : o.kind) === i);

test('有正反的都能转，圆的、四面一个样的不给转；一共几件，报得出来', () => {
  for (const id of ['bookcase', 'curio', 'vanity', 'screen', 'daybed', 'couch', 'guqin', 'loom', 'stovelet', 'swing', 'rocker', 'mill', 'term_screen', 'wood_horse', 'bed', 'table', 'shelf', 'wardrobe']) assert.ok(D.turns(id) >= 4, `${id} 该有四个向`);
  for (const id of ['bench', 'tank', 'globe', 'mat', 'bluerug', 'peonyrug', 'moonrug']) assert.equal(D.turns(id), 2, `${id} 两头一个样，横着、竖着就够`);
  for (const id of ['stool', 'ricejar', 'vat', 'orchid', 'bonsai', 'vase', 'lantern', 'runlamp', 'bamboo_pot', 'firefly_jar', 'chili', 'scroll', 'w_peach', 'f_tile', 'plant', 'palace', 'lots', 'basket', 'window', 'lamps', 'heater', 'rug']) assert.equal(D.turns(id), 1, `${id} 不用转`);
  for (const id of TURNS()) assert.ok(['floor', 'rug'].includes(def(id).on), `${id}：挂着的不转`);
  assert.ok(TURNS().length >= 30, `只有 ${TURNS().length} 件能转`);
});

test('占几格从一处拿：侧着的宽高对换，正的、背的、左右对翻的不换', () => {
  for (const id of FLOOR().concat(Object.keys(X)).filter((k) => !D.pinned(k))) {
    const { w, h } = def(id);
    assert.deepEqual([0, 2, 4, undefined].map((r) => D.dims(id, r)), [[w, h], [w, h], [w, h], [w, h]], id);
    assert.deepEqual([1, 3].map((r) => D.dims(id, r)), [[h, w], [h, w]], id);
  }
  for (const id of ['fan', 'scroll', 'trophy', 'lamps']) assert.deepEqual([0, 1, 2, 3].map((r) => D.dims(id, r)), Array(4).fill([def(id).w, def(id).h]), `${id} 挂着，哪面墙都一样宽`);
});

test('转一圈回到原来那样，地方也不挪；转不了的不动', () => {
  const s = start();
  for (const id of TURNS().filter((k) => F[k])) {
    s.home.put = []; s.home.own = {};
    assert.equal(set(s, id, 10, 7), true, id);
    const was = JSON.stringify(s.home.put[0]), log = record('decor:turn'), seen = [];
    for (let k = 0; k < D.turns(id); k++) { assert.equal(D.turn(s, 0), true, id); seen.push(s.home.put[0].r || 0); }
    assert.equal(JSON.stringify(s.home.put[0]), was, `${id} 转一圈没回到原处`);
    assert.deepEqual(seen, { 2: [1, 0], 4: [1, 2, 3, 0], 5: [1, 2, 3, 4, 0] }[D.turns(id)], id);
    assert.deepEqual([log.length, log[0].p.id, log[0].p.r], [D.turns(id), id, 1]);
    G.bus.clear();
  }
  s.home.put = [];
  set(s, 'orchid', 12, 9);
  assert.equal(D.turn(s, 0), false);
  assert.deepEqual(s.home.put[0], { id: 'orchid', x: 12, y: 9 });
});

test('原来的摆设也转：记在 fix 的第三个数里，没转过的还是两个数', () => {
  const s = start();
  assert.equal(D.move(s, 'table', 12, 8), true);
  assert.deepEqual(s.home.fix.table, [12, 8]);
  assert.equal(D.turn(s, 'table'), true);
  assert.deepEqual(s.home.fix.table, [12, 8, 1]);
  assert.equal(D.turn(s, 'shelf'), true, '没挪过的也能转');
  assert.deepEqual(s.home.fix.shelf, [1, 5, 1]);
  assert.equal(D.move(s, 'table', 12, 10), true);
  assert.deepEqual(s.home.fix.table, [12, 10, 1], '挪了地方，还是那个朝向');
  assert.equal(D.turn(s, 'plant'), false);
  assert.equal(D.turn(s, 'window'), false);
  H.enter();
  const t = at('table');
  assert.deepEqual([t.w, t.h, t.r], [1, 2, 1]);
  const again = G.deserialize(G.serialize(s));
  assert.deepEqual([again.home.fix.table, again.home.fix.shelf], [[12, 10, 1], [1, 5, 1]]);
});

test('转过来的，看着在哪儿就在哪儿：挡住的格子、点得着的地方、够得着的站位、灯，一处不差', () => {
  const s = start(3, 5);
  let n = 0;
  for (const id of TURNS()) for (const r of [0, 1, 2, 3].filter((k) => k < D.turns(id))) {
    s.home.put = []; s.home.fix = {}; s.home.own = {};
    if (F[id]) assert.equal(set(s, id, 12, 7, r), true, `${id} ${r}`); else { assert.equal(D.move(s, id, 12, 7, r), true, `${id} ${r}`); }
    H.enter();
    const o = at(F[id] ? 0 : id), [w, h] = D.dims(id, r), spot = `${id} 朝 ${r}`;
    assert.deepEqual([o.x, o.y, o.w, o.h, o.r || 0], [12, 7, w, h, r], spot);
    for (const c of cells(o)) { const [x, y] = c.split(',').map(Number); assert.equal(G.Map.walkable(H.map, x, y), o.on === 'rug', `${spot}：${c}`); }
    if (o.act) {
      for (const c of cells(o)) { const [x, y] = c.split(',').map(Number); assert.equal(G.Map.pickObject(H.map, x * 16 + 8, y * 16 + 8), o, `${spot}：点 ${c} 点不着`); }
      const me = G.Actor.tileOf(G.player);
      for (const t of o.stands) assert.ok(!cells(o).includes(`${t.x},${t.y}`) && G.dist(G.clamp(t.x, o.x, o.x + o.w - 1), G.clamp(t.y, o.y, o.y + o.h - 1), t.x, t.y) === 1, `${spot}：站在 ${t.x},${t.y} 够不着`);
      assert.ok(o.stands.some((t) => G.Path.find(H.map, me.x, me.y, t.x, t.y)), `${spot}：走不到跟前`);
    }
    for (const l of H.map.lights.filter((q) => q.r === def(id).lamp)) assert.ok(l.x > o.x * 16 && l.x < (o.x + o.w) * 16, `${spot}：灯不在它身上`);
    H.leave(); n++;
  }
  assert.ok(n > 100, `只试了 ${n} 样`);
});

test('转了放不下：从近到远挪到放得下的那格；真没有地方，原样不动', () => {
  const s = start(1, 1);
  assert.equal(set(s, 'bookcase', 2, 6), true);
  assert.equal(D.turn(s, 0), true);
  const q = s.home.put[0];
  assert.equal(q.r, 1);
  assert.equal(D.why(s, 'bookcase', q.x, q.y, 0, 1), '');
  const far = (p) => G.dist(p.x + 0.5, p.y + 1, 3, 6.5);
  assert.ok(D.spots(s, 'bookcase', 0, 1).every((p) => far(p) >= far(q) - 1e-9), '有更近的地方没去');
  // 把空地填满，只剩它自己躺着的那一块
  const t = start(1, 1);
  assert.equal(set(t, 'couch', 1, 6), true);
  D.give(t, 'stool', 60);
  for (let y = 2; y < 8; y++) for (let x = 1; x < 8; x++) D.put(t, 'stool', x, y);
  assert.deepEqual(D.spots(t, 'couch', 0, 1), [], '还有地方，这一屋子没填满');
  const was = JSON.stringify(t.home), log = record('decor:turn');
  assert.equal(D.turn(t, 0), false);
  assert.equal(JSON.stringify(t.home), was);
  assert.equal(log.length, 0);
});

test('挂墙上的那几样不受影响；床转了照样在它旁边醒', () => {
  const s = start();
  for (const r of [1, 2, 3]) {
    assert.equal(D.move(s, 'bed', 12, 6, r), true);
    H.wake(); H.waking = 0;
    const me = G.Actor.tileOf(G.player), b = at('bed');
    assert.equal(b.r, r);
    assert.ok(G.dist(G.clamp(me.x, b.x, b.x + 1), G.clamp(me.y, b.y, b.y + 1), me.x, me.y) <= 1.01, `床朝 ${r}：醒在 ${me.x},${me.y}`);
    H.leave();
  }
});

test('坐上去，脸朝着家具朝的那边', () => {
  const s = start(), FRONT = ['down', 'left', 'up', 'right', 'down'];
  for (const id of TURNS().filter((k) => F[k] && F[k].use === 'sit')) for (let r = 0; r < D.turns(id); r++) {
    const FACE = id === 'wood_horse' ? ['right', 'down', 'left', 'up'] : FRONT;      // 小木马正着放，头是朝右的
    s.home.put = []; s.home.own = {};
    assert.equal(set(s, id, 12, 7, r), true);
    H.enter();
    H.use(at(0));
    assert.equal(H.seat, at(0));
    assert.equal(G.player.dir, FACE[r], `${id} 朝 ${r}`);
    assert.equal(D.face(at(0)), FACE[r]);
    H.leave();
  }
});

test('随便摆、随便转、随便挪：床、桌、门一直走得到，没有两件叠在一起', () => {
  G.setSeed(11);
  const faces = new Set();
  for (let cot = 1; cot <= G.BUILDINGS.cottage.max; cot++) {
    const s = start(cot, Math.min(6, cot + 1)), [w, h] = G.BUILDINGS.cottage.size[cot], ids = FLOOR(), fix = TURNS().filter((k) => X[k]);
    H.enter();                                    // 人在屋里才摆得了家具；一进屋，月洞门开在哪儿就定下来了
    G.setSeed(cot * 13);
    for (let i = 0; i < 260; i++) {
      const id = G.pick(ids);
      D.give(s, id);
      if (!D.put(s, id, G.randInt(1, w - 2), G.randInt(2, h - 2), G.randInt(0, 4))) s.home.own[id]--;
      if (s.home.put.length) D.turn(s, G.randInt(0, s.home.put.length - 1));
      if (i % 5 === 0) D.turn(s, G.pick(fix));
      if (i % 7 === 0) D.move(s, G.pick(fix), G.randInt(1, w - 2), G.randInt(2, h - 2), G.randInt(0, 3));
    }
    for (const q of s.home.put) faces.add(q.r || 0);
    H.enter();
    const me = G.Actor.tileOf(G.player), taken = new Set();
    for (const o of H.map.objects) {
      if (o.act && o.kind !== 'furn') assert.ok(o.stands.some((t) => G.Path.find(H.map, me.x, me.y, t.x, t.y)), `小屋 ${cot} 级：走不到 ${o.act}`);
      if (o.on !== 'floor') continue;
      for (const c of cells(o)) { assert.ok(!taken.has(c), `小屋 ${cot} 级：${c} 叠着两件`); taken.add(c); }
    }
    const back = G.deserialize(G.serialize(s));
    assert.deepEqual(back.home.put, s.home.put, '存一回、读一回，一件不差');
    assert.deepEqual(back.home.fix, s.home.fix);
    H.leave();
  }
  assert.ok([0, 1, 2, 3].every((r) => faces.has(r)), '四面都摆出来过');
});

test('老存档：只会左右对翻的那四件，读进来还是从前那个样子、那个地方', () => {
  const s = start(), old = [['daybed', 9, 4], ['couch', 12, 4], ['rocker', 9, 7], ['wood_horse', 12, 7]];
  for (const [id, x, y] of old) assert.equal(set(s, id, x, y), true, id);
  const save = JSON.parse(G.serialize(s));
  delete save.home.way;
  for (const q of save.home.put) q.r = 1;
  const t = G.deserialize(JSON.stringify(save));
  // 竹躺椅、小木马是从侧边画的，背过去就是左右对翻；摇椅、贵妃榻另记一个「对翻」
  assert.deepEqual(t.home.put.map((q) => [q.id, q.x, q.y, q.r]), [['daybed', 9, 4, 2], ['couch', 12, 4, 4], ['rocker', 9, 7, 4], ['wood_horse', 12, 7, 2]]);
  for (const q of t.home.put) assert.deepEqual(D.dims(q.id, q.r), [F[q.id].w, F[q.id].h], '占的格子和从前一样');
  assert.deepEqual(G.deserialize(G.serialize(t)).home.put, t.home.put, '再存再读，不会又换一回');
  assert.equal(D.turn(t, 2), true);
  assert.equal(t.home.put[2].r, 1, '摇椅转一下，接着往下转');
  // 新的一局里朝左就是朝左
  const u = start();
  set(u, 'rocker', 9, 7, 1);
  assert.equal(G.deserialize(G.serialize(u)).home.put[0].r, 1);
});

test('写坏了的朝向：当正着放，不丢东西；转过来放不下的收回手里', () => {
  const s = start();
  set(s, 'bookcase', 9, 4); set(s, 'orchid', 12, 4); set(s, 'mat', 14, 4); set(s, 'bench', 9, 7);
  const read = (fn) => { const q = JSON.parse(G.serialize(s)); fn(q.home); return G.deserialize(JSON.stringify(q)).home; };
  for (const r of ['1', 7, -1, 1.5, null, {}, true]) {
    const m = read((q) => { q.put[0].r = r; q.put[1].r = r; q.fix.shelf = [1, 5, r]; });
    assert.deepEqual([m.put[0], m.put[1]], [{ id: 'bookcase', x: 9, y: 4 }, { id: 'orchid', x: 12, y: 4 }], String(r));
    assert.ok(!m.fix.shelf || m.fix.shelf.length === 2, String(r));
  }
  assert.ok(!read((q) => { q.put[1].r = 1; }).put[1].r, '转不了的不认');
  assert.ok(!read((q) => { q.put[2].r = 3; }).put[2].r, '席子只有横竖两样');
  const m = read((q) => { q.put[3].r = 1; q.put[3].y = 14; });      // 竖着就伸到墙里去了
  assert.deepEqual([m.put.length, m.own.bench], [3, 1]);
});
