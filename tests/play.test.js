'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const P = () => G.Play;
const step = 1 / 60;
/** 玩完一局：每一步先让 hand 动一下手。返回这一局。 */
function play(id, seed, hand) {
  G.setSeed(seed);
  const g = P().start(id);
  for (let t = 0; t < 120 && !g.done; t += step) { hand(g, t); P().update(g, step); }
  assert.ok(g.done, id + ' 该玩得完');
  return g;
}
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

test('五样游艺都有名字、玩法说明和规则', () => {
  for (const id of ['toss', 'scoop', 'crab', 'camel', 'sled']) {
    const d = G.GAMES[id];
    assert.ok(d.name && d.how && d.kind, id);
  }
});

// ---------- 套圈 ----------

test('套圈：往后拉再松手，圈朝反方向飞，拉得越远抛得越远', () => {
  fresh();
  const g = P().start('toss'), at = (dx, dy) => P().aim(g, dx, dy);
  const near = at(0, 12), far = at(0, 30), left = at(12, 24);
  assert.ok(near.y < g.from.y && far.y < near.y, '往下拉，往上飞，越拉越远');
  assert.ok(left.x < g.from.x, '往右拉，往左飞');
  assert.deepEqual(at(0, 400), at(0, 1000), '拉过头也就那么远');
  assert.ok(at(0, 400).y > 0, '最远也不飞出场子');
});

test('套圈：落准了收彩头，每样东西只套得走一回', () => {
  fresh();
  const g = P().start('toss'), peg = g.pegs.find((q) => q.kind === 'clay');
  const pull = P().pull(g, peg.x, peg.y);
  P().release(g, pull.dx, pull.dy);
  assert.ok(g.ring, '圈在天上');
  while (g.ring) P().update(g, step);
  assert.deepEqual([g.left, g.score, peg.gone], [4, 1, true]);
  P().release(g, pull.dx, pull.dy);
  while (g.ring) P().update(g, step);
  assert.deepEqual([g.left, g.score], [3, 1], '那儿已经空了');
});

test('套圈：手一抖就松开的不算数', () => {
  fresh();
  const g = P().start('toss');
  P().release(g, 1, 1);
  assert.equal(g.left, 5);
  assert.equal(g.ring, null);
});

test('套圈：大白鹅来回走，要赶着它的步子抛；五个圈抛完就结束', () => {
  const g = play('toss', 3, (q) => { if (!q.ring) { const a = P().auto(q); if (a) P().release(q, a.dx, a.dy); } });
  assert.equal(g.left, 0);
  const goose = G.setSeed(3) || P().start('toss').pegs.find((q) => q.kind === 'goose');
  assert.ok(goose, '场子里有一只鹅');
  const h = P().start('toss'), q = h.pegs.find((k) => k.kind === 'goose'), x0 = q.x;
  for (let t = 0; t < 1; t += step) P().update(h, step);
  assert.ok(Math.abs(q.x - x0) > 6, '鹅在走');
});

test('套圈：照着最好的打法，比乱抛多拿两倍以上', () => {
  const good = seeds.map((n) => play('toss', n, (q) => { if (!q.ring) { const a = P().auto(q); if (a) P().release(q, a.dx, a.dy); } }).score);
  const bad = seeds.map((n) => play('toss', n, (q) => { if (!q.ring) P().release(q, G.randRange(-30, 30), G.randRange(5, 40)); }).score);
  assert.ok(mean(good) >= 12, `会玩的平均 ${mean(good)}`);
  assert.ok(mean(good) > mean(bad) * 2, `乱抛平均 ${mean(bad)}`);
});

// ---------- 捞金鱼 ----------

test('捞金鱼：按住下网，松手起网，圈在里面的捞上来', () => {
  fresh();
  const g = P().start('scoop'), f = g.fish[0];
  P().press(g, f.x, f.y);
  assert.equal(g.down, true);
  P().release(g);
  assert.equal(g.down, false);
  assert.ok(g.got.includes(f.kind));
  assert.ok(g.wet > 0, '捞一条，纸就薄一点');
});

test('捞金鱼：空捞一网也费纸；一网捞上几条，多出来的每条多给一个彩头', () => {
  fresh();
  const g = P().start('scoop');
  g.fish = [{ kind: 'red', x: 40, y: 50 }, { kind: 'white', x: 44, y: 52 }, { kind: 'red', x: 120, y: 80 }].map((f) => Object.assign({ a: 0, turn: 0, rest: 9, dash: 0 }, f));
  P().press(g, 80, 30);
  P().release(g);
  assert.deepEqual([g.got.length, g.score], [0, 0]);
  assert.ok(g.wet > 0.02 && g.wet < 0.12, '空捞一网 ' + g.wet);
  P().press(g, 42, 51);
  P().release(g);
  assert.deepEqual([g.got.length, g.score], [2, 3]);
});

test('捞金鱼：纸快破了还去捞沉的，鱼就漏回水里', () => {
  fresh();
  const g = P().start('scoop');
  g.fish = [{ kind: 'lion', x: 40, y: 50, a: 0, turn: 0, rest: 9, dash: 0 }];
  g.wet = 0.7;
  P().press(g, 40, 50);
  P().release(g);
  assert.deepEqual([g.got.length, g.fish.length, g.nets, g.wet], [0, 1, 1, 0]);
});

test('捞金鱼：没下网，松手什么也捞不着', () => {
  fresh();
  const g = P().start('scoop');
  P().move(g, g.fish[0].x, g.fish[0].y);
  P().release(g);
  assert.deepEqual(g.got, []);
});

test('捞金鱼：纸泡久了会破，动得越急破得越快；两张都破了就结束', () => {
  fresh();
  const soak = (fast) => {
    G.setSeed(4);
    const g = P().start('scoop'); g.fish.length = 0;
    P().press(g, 40, 50);
    let t = 0;
    while (g.nets === 2 && t < 30) { t += step; if (fast) P().move(g, 75 + 50 * Math.sin(t * 6), 50); P().update(g, step); }
    return t;
  };
  const still = soak(false), rush = soak(true);
  assert.ok(still > 5 && still < 14, `不动 ${still} 秒破`);
  assert.ok(rush < still * 0.6, `乱搅 ${rush} 秒就破`);
  const g = play('scoop', 5, (q) => { if (!q.down) P().press(q, 75, 50); P().move(q, 75 + 50 * Math.sin(q.t * 8), 50); });
  assert.equal(g.nets, 0);
});

test('捞金鱼：到时间就收摊；会捞的比乱搅的多得多', () => {
  const good = seeds.map((n) => play('scoop', n, (q) => P().auto(q)));
  const bad = seeds.map((n) => play('scoop', n, (q) => { if (!q.down) P().press(q, 75, 50); P().move(q, 75 + 55 * Math.sin(q.t * 5), 50 + 30 * Math.cos(q.t * 7)); if (Math.floor(q.t * 2) % 5 === 4) P().release(q); }));
  assert.ok(mean(good.map((g) => g.score)) >= 8, `会捞的 ${mean(good.map((g) => g.score))}`);
  assert.ok(mean(good.map((g) => g.score)) > 2 * mean(bad.map((g) => g.score)), `乱搅的 ${mean(bad.map((g) => g.score))}`);
  for (const g of good) assert.ok(g.t <= P().RULES.scoop.time + 1);
});

// ---------- 赛跑 ----------

test('赛跑：换道不会出界；撞上石头慢下来，吃到小虾快一阵', () => {
  fresh();
  const g = P().start('crab');
  for (let i = 0; i < 9; i++) P().shift(g, -1);
  assert.equal(g.lane, 0);
  for (let i = 0; i < 9; i++) P().shift(g, 1);
  assert.equal(g.lane, g.lanes - 1);
  const speed = (items) => { G.setSeed(1); const q = P().start('crab'); q.items = items; for (let t = 0; t < 2.2; t += step) P().update(q, step); return q.d; };
  const plain = speed([]);
  assert.ok(speed([{ d: 6, lane: 1, kind: 'block' }]) < plain - 0.5, '撞了慢');
  assert.ok(speed([{ d: 6, lane: 1, kind: 'bait' }]) > plain + 0.5, '吃了快');
});

test('赛跑：每一排都留着过得去的道，而且从上一排换得过来', () => {
  for (const id of ['crab', 'camel', 'sled']) {
    for (const n of seeds) {
      G.setSeed(n);
      const g = P().start(id), rows = {};
      for (const it of g.items) if (it.kind === 'block') (rows[it.d] || (rows[it.d] = new Set())).add(it.lane);
      let can = new Set([g.lane]), last = 0;
      for (const d of Object.keys(rows).map(Number).sort((a, b) => a - b)) {
        const hops = Math.max(1, Math.floor((d - last) / P().RULES.run.hop)), next = new Set();
        for (const l of can) for (let k = Math.max(0, l - hops); k <= Math.min(g.lanes - 1, l + hops); k++) if (!rows[d].has(k)) next.add(k);
        assert.ok(next.size, `${id} 种子 ${n}：第 ${d} 排过不去`);
        can = next; last = d;
      }
    }
  }
});

test('赛跑：会躲的跑第一，站着不动的跑不赢', () => {
  for (const id of ['crab', 'camel', 'sled']) {
    const good = seeds.map((n) => play(id, n, (q) => P().auto(q)).rank), bad = seeds.map((n) => play(id, n, () => {}).rank);
    assert.ok(good.filter((r) => r === 1).length >= 10, `${id} 会躲的名次 ${good}`);
    assert.ok(mean(bad) > 2, `${id} 不动的名次 ${bad}`);
  }
});

test('赛跑一局十五到三十秒，名次在一到四之间，分数按名次给', () => {
  for (const id of ['crab', 'camel', 'sled']) {
    for (const hand of [(q) => P().auto(q), () => {}]) {
      const g = play(id, 7, hand);
      assert.ok(g.t > 14 && g.t < 34, `${id} ${g.t} 秒`);
      assert.ok(g.rank >= 1 && g.rank <= g.rivals.length + 1);
      assert.equal(g.score, P().RULES.run.prize[g.rank - 1]);
    }
  }
});
