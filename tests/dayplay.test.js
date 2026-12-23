// 新鲜事里的七个小游戏：规则都在 js/dayplay.js 的上半截，不碰 DOM。
const test = require('node:test');
const assert = require('node:assert');
const { G } = require('./helpers.js');

const P = G.DayPlay, L = G.DayLore;
const DT = 1 / 30, seed = G.setSeed;

/** 会玩的人（或者 how 给的玩法）从头玩到尾；玩不完算卡住。 */
function play(id, opts, how, limit) {
  const g = P.start(id, opts);
  for (let i = 0; i < (limit || 120) / DT && !g.done; i++) { (how || P.auto)(g, DT); P.update(g, DT); }
  return g;
}
const idle = () => {};
const many = (n, fn) => { for (let i = 1; i <= n; i++) { seed(i); fn(i); } };

test('七个小游戏都在，剧本里用到的一个不缺，名字、玩法、三句评语写全', () => {
  assert.deepStrictEqual(P.IDS.slice().sort(), ['brew', 'couplet', 'critic', 'egg', 'scale', 'snow', 'taste']);
  const used = new Set();
  const look = (t) => { if (!t) return; if (t.kind === 'steps') t.list.forEach(look); else if (t.kind === 'play') used.add(t.game); };
  L.EVENTS.forEach((e) => look(e.task));
  L.JOBS.forEach((e) => look(e.task));
  for (const id of used) assert.ok(P.IDS.includes(id), id);
  for (const id of P.IDS) {
    const d = P.GAMES[id];
    assert.ok(d.name.length >= 2 && d.name.length <= 6, id);
    assert.ok(d.how.length >= 8 && d.how.length <= 34, `${id}：${d.how}`);
    assert.equal(d.win.length, 3, id);
    assert.equal(new Set(d.win).size, 3, id);
    for (const w of d.win) assert.ok(w.length >= 4 && w.length <= 20 && !/[a-zA-Z,.!?]/.test(w), `${id}：${w}`);
  }
});

test('没有界面的时候，开一局就当玩好了，马上回话', () => {
  let got = null;
  P.open('egg', {}, (r) => { got = r; });
  assert.deepStrictEqual(got, { grade: 1, score: 0 });
  assert.doesNotThrow(() => P.open('egg'));
});

test('会玩的人每一样都拿得到最好的成绩，一局不超过四十秒', () => {
  for (const id of P.IDS) {
    many(25, (i) => {
      const g = play(id);
      assert.ok(g.done, `${id} 第 ${i} 回没玩完`);
      assert.equal(g.grade, 2, `${id} 第 ${i} 回得了 ${g.grade}（${g.score}）`);
      assert.ok(g.t <= 40, `${id} 第 ${i} 回玩了 ${g.t.toFixed(1)} 秒`);
      assert.ok(g.t >= 4, `${id} 第 ${i} 回只有 ${g.t.toFixed(1)} 秒`);
    });
  }
});

test('放着不动：要拼手快的自己会收场，算没成；动脑筋的一直等着，不催人', () => {
  for (const id of ['egg', 'scale', 'snow']) many(5, () => { const g = play(id, {}, idle, 90); assert.ok(g.done, id); assert.equal(g.grade, 0, id); });
  for (const id of ['couplet', 'critic', 'taste', 'brew']) { seed(3); const g = play(id, {}, idle, 60); assert.ok(!g.done, id); assert.equal(g.marks.length, 0, id); }
});

test('玩完了就不再动，再按什么也不改成绩', () => {
  for (const id of P.IDS) {
    seed(11);
    const g = play(id), was = JSON.stringify([g.grade, g.score, g.marks]);
    P.pick(g, 0); P.push(g, 1); P.throw(g, 40, 40); P.slide(g, 60); P.press(g); P.release(g); P.update(g, 1);
    assert.equal(JSON.stringify([g.grade, g.score, g.marks]), was, id);
  }
});

test('写春联：四张对的，两张豆包写的；照上联的次序拼', () => {
  many(60, () => {
    const g = P.start('couplet'), c = L.COUPLETS[g.kind];
    assert.equal(g.up, c.up);
    assert.equal(g.cards.length, c.down.length + 2);
    assert.deepStrictEqual(g.cards.filter((k) => !k.his).map((k) => k.text).sort(), c.down.slice().sort());
    const his = g.cards.filter((k) => k.his).map((k) => k.text);
    assert.equal(new Set(his).size, 2);
    for (const t of his) assert.ok(!c.down.includes(t) && !c.up.includes(t), t);
    // 接下来要对的是上联的哪几个字
    let at = 0;
    for (const t of c.down) {
      assert.deepStrictEqual(P.facing(g), { from: at, to: at + t.length });
      assert.equal(P.pick(g, g.cards.findIndex((k) => k.text === t && !k.used)), 'ok');
      at += t.length;
      P.update(g, 2);
    }
    assert.equal(at, c.up.length);
    assert.equal(g.stage, 'banner');
    assert.equal(g.banners.length, 3);
    assert.equal(g.banners.filter((b) => b.his).length, 1);
    for (const b of g.banners) assert.equal(b.text.length, 4);
  });
});

test('写春联：点错了才算错，点了豆包那张不算；错四回红纸就用完了', () => {
  seed(5);
  let g = P.start('couplet');
  assert.equal(P.pick(g, g.cards.findIndex((k) => k.his)), 'his');
  assert.equal(g.wrong, 0);
  const last = g.cards.findIndex((k) => k.text === L.COUPLETS[g.kind].down[3]);
  assert.equal(P.pick(g, last), 'no');
  assert.equal(g.wrong, 1);
  assert.ok(!g.done);
  const right = () => { for (const t of L.COUPLETS[g.kind].down) { P.pick(g, g.cards.findIndex((k) => k.text === t)); P.update(g, 2); } P.pick(g, 0); P.update(g, 2); };
  right();
  assert.ok(g.done);
  assert.equal(g.grade, 1);
  g = P.start('couplet');
  for (let i = 0; i < 4; i++) P.pick(g, g.cards.findIndex((k) => k.text === L.COUPLETS[g.kind].down[3]));
  P.update(g, 3);
  assert.ok(g.done);
  assert.equal(g.grade, 0);
});

test('写春联：写成的那副和横批记下来，写坏了不记', () => {
  const s = G.newState();
  seed(8);
  const g = play('couplet');
  P.settle(s, g);
  assert.equal(s.days.pick.couplet, g.kind);
  assert.equal(s.days.pick.banner, g.banners[g.banner].his ? 1 : 0);
  const t = G.newState(), b = P.start('couplet');
  P.settle(t, b);
  assert.equal(t.days.pick.couplet, undefined);
});

test('立蛋：往哪边倒就托哪边；托反了倒得更快；倒了总往东滚', () => {
  many(20, () => {
    const g = P.start('egg');
    g.wind = 0; g.gust = 99; g.a = 0.3; g.v = 0;
    const v = g.v;
    P.push(g, 1);
    assert.ok(g.v < v, '往右倒，托右边，往回去');
    const b = P.start('egg');
    b.gust = 99; b.a = 0.3; b.v = 0;
    P.push(b, -1);
    P.update(b, 0.5);
    const c = P.start('egg');
    c.gust = 99; c.a = 0.3; c.v = 0;
    P.update(c, 0.5);
    assert.ok(b.a > c.a, '托反了，倒得更快');
  });
  for (const side of [-1, 1]) {
    seed(4);
    const g = P.start('egg');
    g.a = 0.98 * side; g.v = side; g.gust = 99;
    P.update(g, DT);
    assert.deepStrictEqual(g.marks, [0]);
    assert.ok(g.down, '正倒着');
    const x = g.down.x;
    for (let i = 0; i < 12; i++) P.update(g, DT);
    assert.ok(g.down.x > x, '往东滚');
  }
});

test('立蛋：蛋黄沉得越低越稳，沉到底就站住；三个里头站住一个也算成', () => {
  seed(2);
  const g = P.start('egg');
  g.gust = 99; g.a = 0; g.v = 0; g.yolk = 0.999;
  P.update(g, 0.1);
  assert.deepStrictEqual(g.marks, [1]);
  const one = P.start('egg');
  for (let i = 0; i < 400 && !one.done; i++) { if (one.marks.length === 0) P.auto(one, 0.05); P.update(one, 0.05); }
  assert.ok(one.done);
  assert.equal(one.score, 1);
  assert.equal(one.grade, 1);
});

test('认食评家：四位里头只有一位全对得上，三条少一条都认不准', () => {
  const seat = new Set();
  many(400, () => {
    const g = P.start('critic'), fit = (list) => g.guests.filter((q) => list.every((c) => P.holds(c, q)));
    assert.equal(g.guests.length, 4);
    assert.equal(g.clues.length, 3);
    assert.deepStrictEqual(fit(g.clues), [g.guests[g.who]]);
    for (const c of g.clues) assert.ok(fit(g.clues.filter((x) => x !== c)).length === 2, c.text);
    assert.equal(new Set(g.clues.map((c) => c.key)).size, 3, '三条说的是三件事');
    assert.equal(g.guests[g.who].bowls, 3, '他总要喝三碗');
    seat.add(g.who);
    for (const c of g.clues) assert.ok(c.text.length <= 24 && /。$/.test(c.text), c.text);
  });
  assert.equal(seat.size, 4, '坐哪儿都有可能');
});

test('认食评家：头一回就认出来最好；认错了告诉是哪一条对不上；错两位就算没成', () => {
  seed(6);
  let g = P.start('critic');
  const other = [0, 1, 2, 3].filter((i) => i !== g.who);
  assert.equal(P.pick(g, other[0]), 'no');
  assert.ok(!P.holds(g.clues[g.off], g.guests[other[0]]), '指出来的那条确实对不上');
  assert.ok(g.guests[other[0]].out);
  assert.equal(P.pick(g, other[0]), '', '问过的不能再问');
  P.update(g, 3);
  assert.equal(P.pick(g, g.who), 'ok');
  P.update(g, 3);
  assert.ok(g.done);
  assert.equal(g.grade, 1);
  g = P.start('critic');
  const rest = [0, 1, 2, 3].filter((i) => i !== g.who);
  P.pick(g, rest[0]); P.update(g, 3); P.pick(g, rest[1]); P.update(g, 3);
  assert.ok(g.done);
  assert.equal(g.grade, 0);
});

test('称人：拖到斤两上、稳住一会儿才报数；差得多就一头沉', () => {
  seed(9);
  const g = P.start('scale'), q = g.people[0];
  assert.equal(q.id, 'doubao');
  P.slide(g, P.markAt(q.w + 40));
  for (let i = 0; i < 40; i++) P.update(g, DT);
  assert.ok(g.tilt > 0.5, '砣挂远了，砣那头沉');
  P.slide(g, P.markAt(q.w - 40));
  for (let i = 0; i < 40; i++) P.update(g, DT);
  assert.ok(g.tilt < -0.5, '砣挂近了，人那头沉');
  assert.equal(g.marks.length, 0);
});

test('称人：豆包兜里的石头会掉出来，羊倌抱着的羊会跳走；称过石头的那回不掉', () => {
  seed(12);
  const g = P.start('scale'), q = g.people[0], w = q.w;
  const steady = (n) => { for (let i = 0; i < n; i++) { P.slide(g, P.markAt(P.weight(g))); P.update(g, DT); } };
  steady(30);
  assert.ok(P.weight(g) < w - 4, '石头掉了，轻了');
  assert.equal(g.marks.length, 0);
  steady(60);
  assert.deepStrictEqual(g.marks, [1]);
  assert.ok(P.start('scale').people.some((p) => p.id === 'qin'));
  const h = P.start('scale', { stone: false });
  assert.ok(!h.people[0].drop);
  for (let i = 0; i < 60; i++) { P.slide(h, P.markAt(P.weight(h))); P.update(h, DT); }
  assert.deepStrictEqual(h.marks, [1]);
});

test('称人：等久了会走，走两位还算成，剩两位就不算', () => {
  many(5, () => {
    const g = P.start('scale');
    assert.equal(g.people.length, 5);
    assert.equal(new Set(g.people.map((p) => p.id)).size, 5);
    for (let i = 0; i < 4000 && !g.done; i++) { if (g.i >= 2) P.auto(g, DT); P.update(g, DT); }
    assert.deepStrictEqual(g.marks, [0, 0, 1, 1, 1]);
    assert.equal(g.grade, 1);
  });
});

test('打雪仗：雪球要飞一会儿，往脚底下扔追不上，往前头扔才中', () => {
  const shoot = (lead) => {
    seed(1);
    const g = P.start('snow'), k = g.kids[0];
    Object.assign(k, { x: 40, dir: 1, speed: 30, duck: 0, hurt: 0, turn: 99, hide: 99 });
    g.kids = [k];
    const fly = P.flight(g, k.x, k.y);
    P.throw(g, k.x + (lead ? k.dir * k.speed * fly : 0), k.y);
    for (let i = 0; i < 40; i++) P.update(g, DT);
    return g.score;
  };
  assert.equal(shoot(false), 0);
  assert.equal(shoot(true), 1);
});

test('打雪仗：蹲下的打不着，刚中过的缓一缓；手再快也得捏雪球', () => {
  seed(1);
  const g = P.start('snow'), k = g.kids[0];
  Object.assign(k, { x: 60, dir: 1, speed: 0, duck: 9, hurt: 0, turn: 99, hide: 99 });
  g.kids = [k];
  const hit = () => { P.throw(g, k.x, k.y); for (let i = 0; i < 40; i++) P.update(g, DT); };
  hit();
  assert.equal(g.score, 0, '蹲着');
  k.duck = 0;
  hit();
  assert.equal(g.score, 1);
  const n = g.balls.length;
  P.throw(g, 20, 40); P.throw(g, 30, 40); P.throw(g, 40, 40);
  assert.equal(g.balls.length, n + 1, '一次只扔得出一个');
});

test('打雪仗：乱扔的比不过会扔的', () => {
  let wild = 0, good = 0;
  many(20, () => {
    wild += play('snow', {}, (g) => { P.throw(g, G.randRange(10, 140), G.randRange(36, 80)); }).score;
    good += play('snow').score;
  });
  assert.ok(good > wild * 1.6, `会扔的 ${good / 20}，乱扔的 ${wild / 20}`);
});

test('酿酒：半张方子三句话，六样里头各对得上一样，里头总有一样花', () => {
  const seen = new Set();
  many(120, () => {
    const g = P.start('brew');
    assert.equal(g.baskets.length, 6);
    assert.equal(new Set(g.baskets).size, 6);
    assert.equal(g.clues.length, 3);
    for (const c of g.clues) { assert.ok(g.baskets.includes(c.id)); assert.ok(P.BREW[c.id].clue === c.text); seen.add(c.id); }
    assert.ok(g.clues.some((c) => P.BREW[c.id].kind === 'flower'));
  });
  assert.equal(seen.size, Object.keys(P.BREW).length, '每一样都轮得到');
  const text = Object.values(P.BREW).map((b) => b.clue);
  assert.equal(new Set(text).size, text.length);
  for (const id of Object.keys(P.BREW)) assert.ok(!P.BREW[id].clue.includes(P.BREW[id].name), `${id} 的话里别把名字说了`);
});

test('酿酒：挑错了能再挑；料齐了看火，火候在框里待得久才好', () => {
  seed(3);
  const g = P.start('brew');
  const right = () => g.baskets.indexOf(g.clues[g.i].id);
  assert.equal(P.pick(g, g.baskets.findIndex((id) => !g.clues.some((c) => c.id === id))), 'no');
  assert.equal(g.wrong, 1);
  for (let i = 0; i < 3; i++) { assert.equal(P.pick(g, right()), 'ok'); P.update(g, 1); }
  assert.equal(g.stage, 'fire');
  for (let i = 0; i < 600 && !g.done; i++) { P.auto(g, DT); P.update(g, DT); }
  assert.ok(g.done);
  assert.equal(g.grade, 1, '挑错过一回，到不了最好');
  // 光挑料不看火：糊成醋了
  seed(3);
  const b = P.start('brew');
  for (let i = 0; i < 3; i++) { P.pick(b, b.baskets.indexOf(b.clues[b.i].id)); P.update(b, 1); }
  for (let i = 0; i < 900 && !b.done; i++) P.update(b, DT);
  assert.ok(b.done);
  assert.equal(b.grade, 0);
  // 一直按着也不行
  seed(3);
  const c = P.start('brew');
  for (let i = 0; i < 3; i++) { P.pick(c, c.baskets.indexOf(c.clues[c.i].id)); P.update(c, 1); }
  P.press(c);
  for (let i = 0; i < 900 && !c.done; i++) P.update(c, DT);
  assert.equal(c.grade, 0);
});

test('尝三碗：三碗三个人煮的，每碗四个人里头挑；话里不许说破名字', () => {
  const met = new Set();
  many(200, () => {
    const g = P.start('taste');
    assert.equal(g.bowls.length, 3);
    assert.equal(new Set(g.bowls.map((b) => b.who)).size, 3);
    for (const b of g.bowls) {
      assert.equal(b.options.length, 4);
      assert.equal(new Set(b.options).size, 4);
      assert.ok(b.options.includes(b.who));
      met.add(b.who);
      assert.ok(b.who !== 'azhou', '他没回来的时候，没有他煮的');
    }
  });
  assert.ok(met.size >= 9);
  const lines = [];
  for (const [id, c] of Object.entries(P.COOKS)) {
    assert.ok(L.CAST[id], id);
    for (const t of [c.look, c.sip]) { lines.push(t); assert.ok(t.length <= 26 && /。$/.test(t) && !t.includes(L.CAST[id].name), t); }
    assert.ok(c.way.length >= 4 && c.way.length <= 9, c.way);
  }
  assert.equal(new Set(lines).size, lines.length);
  let his = 0;
  many(80, () => { if (P.start('taste', { home: true }).bowls.some((b) => b.who === 'azhou')) his++; });
  assert.ok(his > 5, '他回来了，就尝得到他煮的');
});

test('尝三碗：猜对几碗算几碗，猜错了告诉是谁，全错才算没成', () => {
  seed(7);
  const g = P.start('taste');
  const wrong = (b) => b.options.findIndex((o) => o !== b.who);
  assert.equal(P.pick(g, wrong(g.bowls[0])), 'no');
  assert.equal(P.pick(g, 0), '', '正说着是谁，先不认');
  P.update(g, 3);
  assert.equal(g.i, 1);
  assert.equal(P.pick(g, g.bowls[1].options.indexOf(g.bowls[1].who)), 'ok');
  P.update(g, 3);
  P.pick(g, wrong(g.bowls[2]));
  P.update(g, 3);
  assert.ok(g.done);
  assert.deepStrictEqual(g.marks, [0, 1, 0]);
  assert.equal(g.grade, 1);
  const z = P.start('taste');
  for (let i = 0; i < 3; i++) { P.pick(z, wrong(z.bowls[i])); P.update(z, 3); }
  assert.equal(z.grade, 0);
});
