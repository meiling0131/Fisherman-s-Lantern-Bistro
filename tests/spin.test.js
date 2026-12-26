// 小屋转着看：存档永远按朝北那一面记，看哪面就换算成哪面。这里只查换算本身，屋里走得通走不通在 tests/homespin.test.js。
require('./helpers.js');
const test = require('node:test');
const assert = require('node:assert/strict');
const G = globalThis.G, { fresh } = require('./helpers.js');

const VIEWS = [0, 1, 2, 3], LEVELS = [1, 2, 3, 4, 5, 6, 7];
/** 小屋 lv 级、空空的一间，朝着 v 看。 */
function look(lv, v) {
  const s = fresh(3);
  s.buildings.cottage = lv;
  for (let i = 1; i < G.Home.rooms(s).length; i++) s.home.gate.push(5 + 2 * i);
  const p = G.Decor.plan(s);
  return { s, p, f: G.Spin.frame(p, v, G.Home.doors(s)) };
}
/** 屋里（不算墙）的每一格，朝北那面的。 */
const cells = (p) => p.rooms.flatMap((q) => Array.from({ length: q.w * (p.h - 3) }, (_, i) => ({ x: q.x + i % q.w, y: 2 + Math.floor(i / q.w), w: 1, h: 1 })));
const key = (o) => [o.x, o.y, o.w, o.h].join();

test('朝北就是存档里记的那样，一格不差', () => {
  for (const lv of LEVELS) {
    const { p, f } = look(lv, 0);
    assert.deepEqual([f.w, f.h], [p.w, p.h]);
    for (const c of cells(p)) assert.equal(key(f.rect(c)), key(c));
    assert.deepEqual(f.rooms.map((q) => [q.id, q.x, q.y, q.w, q.h]), p.rooms.map((q) => [q.id, q.x, 2, q.w, p.h - 3]));
    assert.deepEqual(f.gates.map((g) => [g.x, g.y, g.w, g.h]), p.gates.map((g) => [g.x, g.y, 1, 2]));
  }
});

test('换过去再换回来，不管整格半格，都是原来的地方', () => {
  for (const lv of LEVELS) for (const v of VIEWS) {
    const { p, f } = look(lv, v);
    for (const q of p.rooms) for (const o of [{ x: q.x, y: 2, w: 1, h: 1 }, { x: q.x + 1.5, y: 3.5, w: 2, h: 1 }, { x: q.x + q.w - 1, y: p.h - 2, w: 1, h: 1 }, { x: q.x + 0.5, y: 4, w: 1, h: 2 }]) {
      const there = f.rect(o), back = f.unrect(there);
      assert.equal(key(back), key(o), `${lv} 级、第 ${v} 面`);
      assert.deepEqual([there.w, there.h], v % 2 ? [o.h, o.w] : [o.w, o.h]);
    }
    for (const [x, y] of [[1.3, 2.7], [4.5, 5.25], [p.rooms.at(-1).x + 2.2, 6.1]]) { const a = f.pt(x, y), b = f.unpt(a.x, a.y); assert.ok(Math.abs(b.x - x) < 1e-9 && Math.abs(b.y - y) < 1e-9); }
  }
});

test('每一格都换到屋里的一格，不撞车；一间屋里挨着的，转过去还挨着', () => {
  for (const lv of LEVELS) for (const v of VIEWS) {
    const { p, f } = look(lv, v), seen = new Set();
    for (const c of cells(p)) {
      const t = f.rect(c), q = f.rooms.find((r) => t.x >= r.x && t.x < r.x + r.w && t.y >= r.y && t.y < r.y + r.h);
      assert.ok(q && t.y >= 2 && t.x >= 1 && t.x <= f.w - 2 && t.y <= f.h - 2, `${lv} 级第 ${v} 面 ${key(c)} 出了屋子`);
      assert.equal(q.id, p.rooms.find((r) => c.x >= r.x && c.x < r.x + r.w).id);
      seen.add(key(t));
    }
    assert.equal(seen.size, cells(p).length);
    const a = f.rect({ x: 2, y: 3, w: 1, h: 1 }), b = f.rect({ x: 3, y: 3, w: 1, h: 1 }), c = f.rect({ x: 2, y: 4, w: 1, h: 1 });
    assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1);
    assert.equal(Math.abs(a.x - c.x) + Math.abs(a.y - c.y), 1);
  }
});

test('朝东看：东墙在后头，左手是北；朝南、朝西一样一样换', () => {
  const at = (v, x, y) => { const t = look(5, v).f.rect({ x, y, w: 1, h: 1 }); return [t.x, t.y]; };      // 五级：地上第 1–22 列、第 2–14 行
  assert.deepEqual(at(0, 1, 2), [1, 2]);                   // 西北角：朝北看在左后头
  assert.deepEqual(at(1, 22, 2), [1, 2]);                  // 朝东看，左后头是东北角
  assert.deepEqual(at(1, 22, 14), [13, 2]);                // 右后头是东南角
  assert.deepEqual(at(2, 22, 14), [1, 2]);                 // 朝南看，左后头是东南角
  assert.deepEqual(at(3, 1, 14), [1, 2]);                  // 朝西看，左后头是西南角
  assert.deepEqual(at(3, 1, 2), [13, 2]);                  // 右后头是西北角
});

test('几间屋：朝南朝北横着排，朝东朝西竖着排，当中让出一堵墙的高；门洞两头接得上', () => {
  for (const lv of [6, 7]) for (const v of VIEWS) {
    const { p, f } = look(lv, v), side = v % 2 === 1;
    assert.equal(f.gates.length, p.gates.length);
    f.gates.forEach((g, i) => {
      const a = f.rooms[i], b = f.rooms[i + 1];
      if (side) {
        assert.deepEqual([g.w, g.h], [2, G.Spin.GAP]);
        const [up, down] = a.y < b.y ? [a, b] : [b, a];
        assert.equal(up.y + up.h, g.y); assert.equal(g.y + g.h, down.y);
        assert.ok(g.x >= a.x && g.x + g.w <= a.x + a.w);
      } else {
        assert.deepEqual([g.w, g.h], [1, 2]);
        const [l, r] = a.x < b.x ? [a, b] : [b, a];
        assert.equal(l.x + l.w, g.x); assert.equal(g.x + 1, r.x);
      }
      const mid = f.pt(p.gates[i].x + 0.5, p.gates[i].y + 1);                                       // 站在门洞当中
      assert.ok(mid.x > g.x && mid.x < g.x + g.w && mid.y > g.y && mid.y < g.y + g.h);
      assert.equal(Math.floor(f.unpt(mid.x, mid.y).x), p.gates[i].x);
    });
    assert.equal(f.w, side ? p.h - 1 : p.w);
  }
});

test('正门、院门：朝北在底下，朝东在右手，朝南在后墙上，朝西在左手；门里头那格紧挨着', () => {
  for (const lv of [1, 5, 7]) for (const v of VIEWS) {
    const { f } = look(lv, v), side = ['down', 'right', 'up', 'left'][v];
    assert.equal(f.doors.length, lv === 7 ? 2 : 1);
    for (const d of f.doors) {
      assert.equal(d.side, side);
      const [dx, dy] = { down: [0, 1], right: [1, 0], up: [0, -1], left: [-1, 0] }[side];
      assert.deepEqual([d.x, d.y], [d.inside.x + dx, d.inside.y + dy]);
      if (v === 0) assert.equal(d.y, f.h - 1); else if (v === 2) assert.equal(d.y, 1); else assert.equal(d.x, v === 1 ? f.w - 1 : 0);
      assert.ok(f.rooms.some((q) => d.inside.x >= q.x && d.inside.x < q.x + q.w && d.inside.y >= q.y && d.inside.y < q.y + q.h));
    }
  }
});

test('朝向跟着换：朝着东墙的，朝东看就是背影；转四下回到原样', () => {
  const S = G.Spin;
  assert.equal(S.dir('right', 1), 'up'); assert.equal(S.dir('down', 1), 'right'); assert.equal(S.dir('up', 2), 'down'); assert.equal(S.dir('left', 3), 'up');
  for (const d of ['down', 'left', 'up', 'right']) for (const v of VIEWS) assert.equal(S.undir(S.dir(d, v), v), d);
  for (const id of ['bookcase', 'couch', 'bench', 'bluerug', 'orchid', 'bed', 'peanut_bench']) for (let r = 0; r < G.Decor.turns(id); r++) for (const v of VIEWS) {
    const k = S.r(id, r, v);
    assert.ok(Number.isInteger(k) && k >= 0 && (k < G.Decor.turns(id) || k === 4), `${id} ${r} ${v}`);
    if (!(r === 4 && v)) assert.equal(S.unr(id, k, v), r, `${id} 朝 ${r}，第 ${v} 面`);
    assert.deepEqual(G.Decor.dims(id, k), v % 2 ? G.Decor.dims(id, r).reverse() : G.Decor.dims(id, r), `${id} 占几格`);
  }
  assert.equal(S.r('bookcase', 0, 1), 3); assert.equal(S.r('bookcase', 1, 1), 0); assert.equal(S.r('bench', 0, 1), 1); assert.equal(S.r('couch', 4, 0), 4); assert.equal(S.r('couch', 4, 2), 2);
});

test('挂墙上的：只有看着那面墙才在后头；换过去再换回来，还在原来那面、那一段', () => {
  for (const lv of [1, 5, 7]) for (const v of VIEWS) {
    const { p, f } = look(lv, v), side = v % 2 === 1;
    for (const q of p.rooms.filter((r) => !r.out)) {
      const o = { x: side ? 3.5 : q.x + 1.5, y: 0.25, w: 2, h: 1, r: v, room: side && q.id !== 'main' ? q.id : undefined };
      const t = f.hang(o), home = f.rooms.find((r) => r.id === q.id);
      assert.ok(t, `${lv} 级第 ${v} 面`);
      assert.equal(t.base, home.y); assert.ok(t.x >= home.x && t.x + t.w <= home.x + home.w); assert.equal(t.y, 0.25);
      const b = f.unhang(t);
      assert.deepEqual([b.x, b.y, b.r, b.room || ''], [o.x, o.y, v, o.room || '']);
      for (const u of VIEWS) if (u !== v) assert.equal(look(lv, u).f.hang(o), null);
    }
  }
});
