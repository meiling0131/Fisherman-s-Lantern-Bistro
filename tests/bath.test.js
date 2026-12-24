'use strict';
// 西岸的温泉馆：地块压着老树石、造价、几点开、水温草药温泉蛋、付钱、名声、汤倌、收摊的条子、半夜的客人、她自己泡。
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { G, fresh, record } = require('./helpers');

const B = () => G.Bath, T = G.TILE;
const sha = (list) => crypto.createHash('sha1').update(list.map((t) => t.x + ',' + t.y + ',' + t.variant).join(' ')).digest('hex').slice(0, 12);

/** 温泉馆 lv 级、别的样样都有的一局，第 day 天 clock 点，人在小馆门口。 */
function begin(lv, more, clock = 13.9, day = 30, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 6, stove: 5, workshop: 4, storage: 5, road: 3, house1: 3, house2: 3, house3: 3, bath: lv }, more);
  Object.assign(s, { day, coins: 100000 });
  s.side.free = 1; s.gate.free = 1;
  G.Sim.init(s);
  if (G.Home.inside) G.Home.leave();
  s.clock = clock;
  G.customers.length = 0;
  return s;
}
/** 请 n 位汤倌，手艺 skill 级。 */
function hire(s, n, skill = 1) {
  for (const r of s.residents.filter((q) => !q.job).slice(0, n)) { assert.ok(G.Residents.assign(s, r.id, 'bather'), '请得到'); r.lv = skill; }
}
const go = (map, x, y) => !!G.Path.find(map, map.spots.start.x, map.spots.start.y, x, y, { avoidWater: true });
const inYard = (o) => o.x >= 1 && o.x <= 6 && o.y >= 9 && o.y <= 16;
/** 让世界走 sec 秒；each 每一步问一声，返回真就停。 */
function run(sec, each, step = 1 / 20) {
  for (let t = 0; t < sec; t += step) { G.Sim.update(step); if (each && each(t)) return t; }
  return sec;
}
/** 睡到第二天早上；睡前有话要听的，听完再睡。 */
function night(s) { const day = s.day; for (let i = 0; i < 5 && s.day === day; i++) { G.Sim.sleep(); G.Sim.nextDay(); } assert.equal(s.day, day + 1); }
const stand = (x, y) => { G.Actor.place(G.player, x, y); G.player.intent = null; };

// ---------- 地方 ----------

test('西岸圈出一块地：树和石头的编号一个都没错位，没动工的时候老树石都还在', () => {
  for (const lv of [0, 1, 5]) {
    const s = begin(lv), map = G.map;
    assert.deepEqual([map.trees.length, sha(map.trees)], [62, '21665c6e6b6d'], lv + ' 级');
    assert.deepEqual([map.rocks.length, sha(map.rocks)], [34, '6bd86c4c814a'], lv + ' 级');
    const left = map.objects.filter((o) => (o.kind === 'tree' || o.kind === 'rock') && !o.border && inYard(o));
    assert.equal(left.length, lv ? 0 : 6, '四棵树、两块石头：盖起来就让开');
    assert.ok(s.nodes);
  }
});

test('动了工，压在底下的树石就砍不着；杂工也不去', () => {
  const s = begin(0), map = G.map, tree = map.trees.findIndex(inYard), rock = map.rocks.findIndex(inYard);
  assert.ok(tree >= 0 && rock >= 0);
  assert.ok(G.Building.hitNode(s, map, 'tree', tree), '没动工，照样砍');
  s.sites.push({ id: 'bath', toLevel: 1, hoursLeft: 3, hoursTotal: 3 });
  G.Map.refresh(map, s);
  assert.equal(G.Building.hitNode(s, map, 'tree', tree), null);
  assert.equal(G.Building.hitNode(s, map, 'rock', rock), null);
  assert.ok(!map.objects.some((o) => (o.act === 'tree' || o.act === 'rock') && inYard(o)));
});

test('每一级：门口接得上桥头的土路，每口池子边上都走得到；西岸的鱼笼照样收', () => {
  for (let lv = 1; lv <= 5; lv++) {
    begin(lv);
    const map = G.map;
    assert.ok(go(map, 4, 17) && go(map, 4, 16) && go(map, 4, 15), lv + ' 级：大门');
    const pools = B().pools(G.state);
    assert.ok(pools.length === [0, 1, 2, 3, 4, 4][lv], `${lv} 级有 ${pools.length} 口池子`);
    for (const p of pools) {
      assert.ok(p.seats.length >= 1 && p.edge.length >= p.seats.length, p.id);
      for (const [x, y] of p.edge) assert.ok(go(map, x, y), `${lv} 级 ${p.id} 的池边 ${x},${y} 走不到`);
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) assert.ok(!G.Map.walkable(map, x, y), '池子里不走人');
    }
    for (const [x, y] of B().WAITS) assert.ok(go(map, x, y), `${lv} 级等着的地方 ${x},${y}`);
    for (const o of map.objects.filter((q) => q.act === 'trap')) { const at = G.Map.standTile(map, o, 0, 0); assert.ok(at && go(map, at.x, at.y), `${lv} 级，鱼笼 ${o.x},${o.y}`); }
    assert.ok(map.objects.some((o) => o.act === 'build' && o.id === 'bath'), '门头点得到');
  }
});

test('故事没讲到，村里看不见牌子；讲到了，桥头立一块，走得过去', () => {
  const s = begin(0);
  const sign = () => { G.Map.refresh(G.map, s); return G.map.objects.find((o) => o.act === 'build' && o.id === 'bath'); };
  assert.equal(sign(), undefined);
  assert.equal(G.Building.canUpgrade(s, 'bath').ok, false);
  s.side.seen.spring3 = s.day * 24 + 9;
  const o = sign(), at = o && G.Map.standTile(G.map, o, 0, 0);
  assert.ok(at && go(G.map, at.x, at.y));
  Object.assign(s, { wood: 999, stone: 999 });
  assert.deepEqual(G.Building.canUpgrade(s, 'bath').reasons, []);
});

test('造价照说好的来；一级一级都说得出添了什么，工期、小馆几级都有', () => {
  const def = G.BUILDINGS.bath;
  assert.deepEqual(def.levels.slice(1).map((c) => c.coins), [26000, 60000, 130000, 240000, 400000]);
  assert.ok(G.BUILDING_IDS.includes('bath'));
  for (let lv = 1; lv <= 5; lv++) {
    assert.ok(G.buildingEffect('bath', lv), lv + ' 级'); assert.ok(G.doneText('bath', lv)); assert.ok(def.levels[lv].hours > 0 && def.levels[lv].wood > 0 && def.levels[lv].stone > 0);
    assert.ok(G.Building.needRestaurant('bath', lv) <= 6);
  }
  assert.deepEqual(def.crew, [0, 1, 1, 2, 2, 3], '几级请得到几位汤倌');
});

// ---------- 几点开、几位来 ----------

/** 名字起好了、温婆婆也来过了的一局。 */
function open(lv, more, clock, day) {
  const s = begin(lv, more, clock, day);
  B().rename(s, '听雪汤');
  s.bath.met.po = s.day - 1;
  G.Bath.init(s);
  return s;
}
/** 坐进第 i 口池子的一位，身上是 ail。 */
function sitter(s, i, ail, who) {
  const q = B().tubs[i], g = { id: 9000 + B().guests.length, seed: 7, town: '', room: -1, who: who || '', k: 0, from: { x: 4, y: 18 }, actor: G.Actor.create('customer', 0, 0), st: 'soak', t: 0, tub: q, seat: B().guests.filter((o) => o.tub === q).length, ail, warm: 0, cure: 0, egg: 0, tries: 0, flowers: 0, waited: 0, soaked: 0, done: 0 };
  [g.lo, g.hi] = B().AILS[ail].at;
  B().sit(g.actor, q, g.seat);
  B().guests.push(g);
  return g;
}

test('下午两点到五点、夜里十点到十二点两场；没起名字不开，别的钟点没人来', () => {
  const s = open(2);
  for (const [clock, k] of [[13.9, -1], [14, 0], [16.9, 0], [17, -1], [21.9, -1], [22, 1], [23.9, 1]]) { s.clock = clock; assert.equal(B().session(s), k, clock + ' 点'); }
  s.bath.day = 0; s.clock = 15;
  assert.equal(B().session(s), -1);
  assert.equal(B().rename(s, '  '), false, '空白的不算名字');
  B().rename(s, '皱皱汤');
  assert.equal(B().session(s), 0, '起了名字就开张');
  s.clock = 9; run(20);
  assert.equal(B().guests.length, 0);
});

test('一个下午，她在池边：客人一位一位来，泡完付钱回去，条子上记着；不占馆子的桌和队', () => {
  const s = open(2);
  stand(4, 14);
  const log = record('bath:pay', 'bath:slip', 'bath:in'), had = s.coins;
  let most = 0;
  run(400, () => { stand(4, 14); most = Math.max(most, B().guests.length); assert.equal(G.customers.length, 0); return s.clock >= 17.4 && !B().guests.length; });
  const pays = log.filter((e) => e.evt === 'bath:pay'), slip = log.find((e) => e.evt === 'bath:slip');
  assert.ok(pays.length >= 6 && pays.length <= 12, `来了 ${pays.length} 位`);
  assert.ok(slip && slip.p.n === pays.length && slip.p.coins === pays.reduce((n, e) => n + e.p.coins, 0));
  assert.ok(s.coins > had && s.daily.bath.got[0].coins === slip.p.coins && s.bath.guests === pays.length);
  assert.ok(most <= 9);
});

test('没人照看：来的在门口等，走过去才招呼；等到收摊就回去，不罚什么', () => {
  const s = open(1);
  stand(30, 22);
  run(60);
  assert.ok(B().guests.length >= 2 && B().guests.every((g) => g.st === 'come' || g.st === 'wait'), '都在门口');
  assert.ok(B().guests.length <= 4, '门口最多等四位');
  stand(4, 15);
  run(12, () => { stand(4, 15); return B().guests.some((g) => g.st === 'soak'); });
  assert.ok(B().guests.some((g) => g.st === 'soak'), '她一来就有人下水');
  G.Bath.init(s); stand(30, 22); s.clock = 15.9;
  run(20);
  assert.ok(B().guests.length);
  const had = s.coins;
  s.clock = 17.01;
  run(30);
  assert.equal(B().guests.length, 0);
  assert.equal(s.daily.bath.got[0].coins, 0);
  assert.ok(s.coins >= had - 1 && !s.daily.bath.got[0].shut, '没人泡上，也就没有条子');
});

// ---------- 水温、草药、温泉蛋 ----------

test('水温：拖热水就烫起来，松手慢慢凉；他爱的那段水里泡透得快，差得远了慢', () => {
  const s = open(1, {}, 15), q = B().tubs[0], g = sitter(s, 0, 'foot');
  s.daily.bath.got[0].n = 99;
  stand(3, 14);
  q.t = 39; q.v = 1; q.hold = 9;
  const cold = B().soak(g, q, 1);
  assert.equal(cold, 0, '差两度，还差一点');
  run(1.5);
  assert.ok(q.t > 41.5 && q.t < 43.5, `一秒半热到 ${q.t.toFixed(1)}`);
  q.v = 0;
  const top = q.t, was = g.warm;
  run(4);
  assert.ok(q.t < top && q.t > top - 1.5, '慢慢凉');
  assert.ok(g.warm - was > 0.35, '泡在刚好的水里');
  q.t = 34; const slow = g.warm; run(4); assert.ok(g.warm - slow < 0.1);
});

test('一只手只管一口：拖着闸门换了池子，原来那口就不流了；药包落进扔的那一口', () => {
  const s = open(4, {}, 15), [a, b] = B().tubs, g = sitter(s, 0, 'foot'), h = sitter(s, 1, 'cold');
  B().sel = 0; B().valve(1);
  B().look(1); B().valve(1);
  assert.deepEqual([a.v, b.v], [0, 1]);
  B().valve(0);
  assert.deepEqual([a.v, b.v], [0, 0]);
  B().throwHerb('mugwort', a);
  assert.deepEqual([g.cure, h.cure, h.tries], [1, 0, 0], '药包飞着的时候换了池子，还是落在原来那口');
});

test('烫过了头，他先跳起来；凉到合适又下去，不生气', () => {
  const s = open(1, {}, 15), q = B().tubs[0], g = sitter(s, 0, 'fire'), log = record('bath:hot', 'bath:in');
  s.daily.bath.got[0].n = 99;
  stand(3, 14);
  q.t = 43;
  run(0.2);
  assert.equal(g.st, 'hot');
  assert.ok(log.some((e) => e.evt === 'bath:hot'));
  q.t = 39;
  run(0.2);
  assert.equal(g.st, 'soak');
});

test('草药：听话挑对了，身上那样毛病就好了；挑错只是一句话，再挑；同池有人用得上就不算错', () => {
  const s = open(4, {}, 15), a = sitter(s, 0, 'cold'), log = record('bath:bloom');
  let e = B().dose(B().tubs[0], 'mint');
  assert.deepEqual([e.right.length, e.wrong.length, a.cure, a.tries], [0, 1, 0, 1]);
  e = B().dose(B().tubs[0], 'ginger');
  assert.deepEqual([e.right.length, a.cure], [1, 0.75]);
  assert.equal(log.length, 1, '开一朵热气花');
  const b = sitter(s, 1, 'foot'), c = sitter(s, 1, 'weak');
  B().dose(B().tubs[1], 'mugwort');
  assert.deepEqual([b.cure, c.cure, c.tries], [1, 0, 0]);
  assert.equal(B().dose(B().tubs[1], '孜然'), null);
  for (const id of Object.keys(B().AILS)) assert.ok(B().HERBS[B().AILS[id].herb], id);
  assert.equal(new Set(Object.values(B().AILS).map((q) => q.herb)).size, 6, '一样毛病一包药，六样各管一样');
});

test('池里的药味还没散，下一位正好对症：坐稳了就算治好，也开一朵；药味淡了、不对症的不算', () => {
  const s = open(4, {}, 15), q = B().tubs, log = record('bath:bloom');
  stand(4, 13); s.daily.bath.got[0].n = 99;
  for (const o of q) { o.t = 42; B().dose(o, 'mugwort'); }
  q[1].tint = 0.2;
  const a = sitter(s, 0, 'foot'), b = sitter(s, 1, 'foot'), c = sitter(s, 2, 'weak');
  run(0.8);
  assert.equal(a.cure, 0, '刚坐下，还没闻出来');
  run(0.8);
  assert.deepEqual([a.cure, a.flowers, b.cure, c.cure, c.tries], [1, 1, 0, 0, 0]);
  assert.deepEqual(log.map((e) => [e.p.by, !!e.p.still]), [['herb', true]]);
});

test('温泉蛋：早了稀、晚了老，正好是溏心；吃上的开一朵花，多的搁碗里给下一位', () => {
  const s = open(4, {}, 15), a = sitter(s, 0, 'cold'), had = s.coins;
  assert.ok(B().lower(s)); assert.equal(had - s.coins, 3 * B().EGG.cost);
  assert.equal(B().lower(s), false, '篮子里有了');
  assert.equal(B().doneness(), 'raw');
  B().basket.t = B().EGG.soft + 1;
  const e = B().lift(s);
  assert.deepEqual([e.state, e.ate.length, e.left, a.egg, a.flowers], ['soft', 1, 2, 1, 1]);
  assert.equal(B().bowl, 2);
  const b = sitter(s, 1, 'heart'); b.soaked = 2;
  stand(4, 13); s.daily.bath.got[0].n = 99;
  run(0.2);
  assert.deepEqual([b.egg, B().bowl], [1, 1]);
  B().lower(s); B().basket.t = 60;
  const c = sitter(s, 1, 'fire');
  assert.equal(B().lift(s).state, 'hard');
  assert.ok(c.egg > 0 && c.egg < 1 && c.flowers === 0, '老了也吃，只是不夸');
  assert.equal(B().lift(s), null);
  s.coins = 0; assert.equal(B().lower(s), false);
});

test('付钱看水温、草药、蛋、等了多久；三样都好，给的比只泡泡多一倍还多', () => {
  const s = open(3), g = { warm: 1, cure: 1, egg: 1, waited: 0 }, full = B().price(s, g);
  assert.ok(full > B().price(s, { warm: 0, cure: 0, egg: 0, waited: 0 }) * 2);
  for (const k of ['warm', 'cure', 'egg']) assert.ok(B().price(s, Object.assign({}, g, { [k]: 0 })) < full, k);
  assert.ok(B().price(s, Object.assign({}, g, { waited: 60 })) < full);
});

test('同一口池子里几位，总有一段水温是都合适的', () => {
  const s = open(5);
  stand(4, 14);
  let seen = 0;
  run(500, () => {
    stand(4, 14);
    for (const q of B().tubs) { const band = B().band(q); if (band && B().inTub(q).length > 1) { seen++; assert.ok(band[1] - band[0] >= 1, `${band}`); } }
    return s.clock > 17.3;
  });
  assert.ok(seen > 0, '有结伴来的，坐在一口池子里');
});

// ---------- 名声 ----------

test('名声按收过几朵热气花涨，涨了来的人多；下雪天更多；上级、上名声，来的只多不少', () => {
  const s = open(3);
  let last = 0;
  B().FAME.forEach((f, i) => { s.bath.fame = f.at; assert.equal(B().tier(s), i); const n = B().expect(s, 0) + B().expect(s, 1); assert.ok(n >= last); last = n; });
  s.bath.fame = 0;
  const plain = B().expect(s, 0);
  s.tale.from = s.day - 5; s.daily.weather = '小雨';
  assert.equal(G.Year.sky(s), '飘雪');
  assert.ok(B().expect(s, 0) > plain);
  s.daily.weather = '晴天';
  for (const k of [0, 1]) for (let lv = 2; lv <= 5; lv++) { s.buildings.bath = lv; const n = B().expect(s, k); s.buildings.bath = lv - 1; assert.ok(n > B().expect(s, k)); }
  s.buildings.bath = 1; const lo = [B().expect(s, 0), B().expect(s, 1)]; s.buildings.bath = 5; s.bath.fame = 9999;
  assert.deepEqual([lo, [B().expect(s, 0), B().expect(s, 1)]], [[6, 3], [16, 10]]);
});

// ---------- 汤倌、条子 ----------

test('请了汤倌：她人不在也天天自己开，收摊一张条子；几级请得到几位', () => {
  for (const [lv, n] of [[1, 1], [2, 1], [3, 2], [4, 2], [5, 3]]) {
    const s = open(lv);
    assert.equal(G.Residents.max(s, 'bather'), n);
    hire(s, n);
    assert.ok(!G.Residents.openings(s).includes('bather'), '请满了');
  }
  assert.equal(G.Residents.known(begin(0), 'bather'), false, '没盖起来没有这份工');
  const s = open(3), log = record('bath:slip', 'bath:pay', 'bath:herb');
  hire(s, 2, 3);
  stand(30, 22);
  s.coins = 5000;
  run(240, () => s.clock > 17.6);
  const slip = log.find((e) => e.evt === 'bath:slip');
  assert.ok(slip && slip.p.k === 0 && slip.p.n >= 9 && slip.p.coins > 0 && slip.p.ok > 0, JSON.stringify(slip && slip.p));
  assert.ok(Array.isArray(slip.p.say) && slip.p.say.length === 3);
  assert.ok(log.some((e) => e.evt === 'bath:herb'), '看得见汤倌撒药');
  assert.equal(s.bath.slip[0].n, slip.p.n);
  assert.ok(s.residents.filter((r) => r.job === 'bather').some((r) => G.Residents.work(s, r).bath > 0), '记在他今天的账上');
  assert.equal(log.filter((e) => e.evt === 'bath:slip').length, 1, '一场只有一张');
});

test('她早早睡下，汤倌把夜里那场招呼完；没请人的，池子空着，不罚什么', () => {
  let s = open(3, {}, 21);
  hire(s, 2);
  let had = s.coins, sum = G.Sim.sleep();
  assert.ok(s.daily.bath.got[1].n >= 6 && s.daily.bath.got[1].coins > 1000);
  assert.equal(sum.bath, s.daily.bath.got[0].coins + s.daily.bath.got[1].coins);
  assert.ok(s.coins > had - 3000 && s.bath.slip[0].k === 1);
  s = open(3, {}, 21);
  had = s.coins; sum = G.Sim.sleep();
  assert.equal(sum.bath, 0);
  assert.equal(s.bath.slip.length, 0);
});

test('汤倌招呼的跟平均账对得上；手艺越好挣得越多；她亲手招呼，多两三成', () => {
  const day = (lv, hands, skill, mine) => {
    let coins = 0, n = 0, est = 0;
    for (let k = 0; k < 4; k++) {
      const s = open(lv, {}, 13.9, 30, 40 + k);
      hire(s, hands, skill);
      est = B().mean(s) * B().fee(s);
      if (mine) stand(3, 13); else stand(30, 22);
      let t = 0;
      run(420, () => { if (mine) { stand(3, 13); if ((t += 0.05) > 0.4) { t = 0; bot(s); } } return s.clock > 17.6 && !B().guests.length; });
      coins += s.daily.bath.got[0].coins; n += s.daily.bath.got[0].n;
    }
    return { per: coins / n, est };
  };
  for (const [lv, hands] of [[1, 1], [3, 2], [5, 3]]) {
    const plain = day(lv, hands, 1), good = day(lv, hands, 5), own = day(lv, hands, 1, true);
    assert.ok(Math.abs(plain.per / plain.est - 1) < 0.12, `${lv} 级：真招呼一位 ${plain.per.toFixed(0)}，平均账 ${plain.est.toFixed(0)}`);
    assert.ok(good.per > plain.per * 1.03, `${lv} 级：师傅 ${good.per.toFixed(0)}，学徒 ${plain.per.toFixed(0)}`);
    assert.ok(own.per > plain.per * 1.15 && own.per < plain.per * 1.45, `${lv} 级：亲手 ${own.per.toFixed(0)}，汤倌 ${plain.per.toFixed(0)}`);
  }
});

/** 手脚麻利的老板娘：看着水温、药、蛋，一样样来。 */
function bot(s) {
  const b = B(), q = b.tubs[b.sel], list = q ? b.inTub(q) : [];
  for (const o of b.tubs) if (o !== q) o.v = 0;
  if (b.basket && b.doneness() === 'soft') b.lift(s);
  if (!b.basket && b.inTub(q || {}).some((g) => !g.egg)) b.lower(s);
  if (!list.length) return;
  const band = b.band(q), mid = (band[0] + band[1]) / 2, off = mid - q.t;
  q.v = Math.abs(off) < 0.5 ? 0 : G.clamp(off, -1, 1); q.hold = 8;
  const sick = list.find((g) => !g.cure);
  if (sick) b.dose(q, b.AILS[sick.ail].herb);
  else if (list.every((g) => g.warm >= 1)) { const next = b.tubs.find((o) => b.inTub(o).some((g) => !g.cure || g.warm < 1)); if (next) { q.v = 0; b.sel = next.i; } }
}

// ---------- 牵着别处 ----------

test('住店的泡舒坦了，第二天房钱多给；外地客人冲它来，小馆客流跟着涨一点', () => {
  const s = open(3, { inn: 5 }, 22.1), r = s.inn.rooms[0];
  Object.assign(r, { st: 'in', seed: 77, town: '' });
  const g = sitter(s, 0, 'cold'); g.room = 0; g.flowers = 3; g.warm = 1;
  B().take(s, g, 1);
  assert.equal(r.soak, 1);
  const paid = (soak) => { const log = record('inn:pay'); G.setSeed(5); Object.assign(s.inn.rooms[0], { st: 'in', seed: 77, happy: 0, ask: '', soak }); s.clock = 6.1; s.day++; G.Inn.init(G.map, s); s.clock = 9; run(1); return log.length ? log[0].p.coins : 0; };
  const plain = paid(0), more = paid(1);
  assert.ok(plain > 0 && Math.abs(more / plain - 1.15) < 0.03, `${plain} → ${more}`);
  const f = (lv) => { s.buildings.bath = lv; return G.Flavor.crowd(s); };
  assert.ok(f(5) > f(1) && f(1) > f(0) && f(5) - f(0) <= 0.051);
});

test('帮手一晚轮着去两三位：收了工过桥来泡，第二天手脚快一成，只快一天', () => {
  const s = open(4, {}, 22.02);
  for (const [i, job] of ['fisher', 'laborer', 'fisher', 'laborer'].entries()) G.Residents.assign(s, s.residents[i].id, job);
  hire(s, 1);
  const ids = B().crew(s).slice(), log = record('bath:mate');
  assert.ok(ids.length === 3 && !ids.some((id) => s.residents.find((r) => r.id === id).job === 'bather'));
  stand(30, 22);
  B().guests.length = 0; s.daily.bath.got[1].n = 99;
  run(60, () => log.filter((e) => e.p.out).length >= 2);
  assert.ok(log.filter((e) => !e.p.out).length >= 2, '看得见他们过桥来泡');
  night(s);
  const r = s.residents.find((q) => q.id === ids[0]), base = G.Residents.pace(s);
  assert.ok(Math.abs(G.Residents.pace(s, r) / base - 1.1) < 1e-9);
  assert.notDeepEqual(B().crew(s), ids, '今晚换几位');
  night(s);
  if (!B().crew(s).includes(r.id) && s.bath.crew[r.id] !== s.day - 1) assert.equal(G.Residents.pace(s, r), base);
});

// ---------- 她自己泡 ----------

test('自己泡：空池子才下得去，钟走慢一点；泡透了第二天算睡足，跟早睡不叠倍数', () => {
  const s = open(3, {}, 18.5), log = record('bath:dip', 'bath:enter', 'bath:rise');
  stand(3, 14);
  const g = sitter(s, 0, 'foot');
  assert.equal(B().enter(s, 0), false, '里头有人');
  B().guests.length = 0;
  assert.ok(B().enter(s, 0));
  assert.ok(g && B().bathing && G.player.y < 16 * T);
  const from = s.clock;
  run(13);
  assert.ok((s.clock - from) * G.SEC_PER_HOUR < 13 * 0.5, '钟走得慢');
  assert.ok(log.some((e) => e.evt === 'bath:dip') && B().soaked(s));
  G.Sim.steer(1, 0); run(0.1); G.Sim.steer(0, 0);
  assert.equal(B().bathing, null, '推一下摇杆就起来');
  assert.ok(G.Map.walkable(G.map, Math.floor(G.player.x / T), Math.floor(G.player.y / T)));
  s.clock = 23.8;
  night(s);
  assert.equal(s.daily.rested, true, '泡透了，睡得晚也算睡足');
  assert.equal(G.Decor.rest(s).until, 14, '中午变成下午两点');
  assert.equal(G.Decor.rest(s).boost, G.Home.REST.boost, '不更快');
  assert.ok(!/undefined/.test(G.Decor.restText(s)));
});

test('泡着的时候点别处：先起来，再走过去；阿舟在家，隔壁池子就有他', () => {
  const s = open(2, {}, 18.5);
  stand(3, 14);
  s.tale.home = 0;
  assert.ok(B().enter(s, 0) && !B().mate, '他没回来，隔壁没人');
  G.Sim.tap(4.5 * T, 17.5 * T);
  assert.equal(B().bathing, null);
  run(3);
  assert.ok(G.player.y > 16.5 * T, '走到了门口');
  stand(3, 14); s.tale.home = 5;
  B().enter(s, 0);
  assert.ok(B().mate && B().mate.tub !== B().bathing);
  assert.equal(G.Sim.near().label, '起来');
  G.Sim.act();
  assert.equal(B().bathing, null);
});

test('点到谁，谁都答一声：泡着的、门口等着的、来泡汤的帮手、隔壁的阿舟；她泡着的时候点，也不用起来', () => {
  const s = open(4, {}, 22.2), log = record('bath:poke');
  hire(s, 1);
  s.daily.bath.got[1].n = 99;
  stand(4, 13);
  const g = sitter(s, 1, 'foot');
  assert.equal(G.Sim.tap(g.actor.x, g.actor.y - 8), 'extra');
  assert.deepEqual([log.length, log[0].p.guest, B().sel], [1, g, 1], '那一口归手上了');
  const w = sitter(s, 0, 'cold'); w.st = 'wait'; w.tub = null; G.Actor.place(w.actor, 5, 17);
  G.Sim.tap(w.actor.x, w.actor.y - 8);
  assert.equal(log[1].p.guest, w);
  const n = G.npcs.find((o) => o.res.job !== 'bather'); n.soak = { tub: B().tubs[2], seat: 0, t: 1 }; B().sit(n.actor, B().tubs[2], 0);
  G.Sim.tap(n.actor.x, n.actor.y - 8);
  assert.equal(log[2].p.resident, n.res);
  B().guests.length = 0; s.tale.home = 5;
  stand(3, 14);
  assert.ok(B().enter(s, 0) && B().mate);
  const [x, y] = B().mate.tub.def.seats[B().mate.seat];
  G.Sim.tap(x * T, y * T - 8);
  assert.ok(log[3].p.mate && B().bathing, '隔着篱笆说话，用不着起来');
  assert.equal(G.Sim.tap(4.5 * T, 17.5 * T) !== 'extra' && B().bathing, null);
});

test('客人还在、又没请人：点空池子是先兑好水，不是下去泡；请了汤倌就随她', () => {
  const s = open(2, {}, 15), log = record('bath:look'), o = () => G.map.objects.find((q) => q.act === 'bath' && q.id === 0);
  s.daily.bath.got[0].n = 99;
  const g = sitter(s, 1, 'foot');
  stand(3, 14);
  G.Sim.visit(o()); run(0.3);
  assert.deepEqual([B().bathing, B().sel, log.length], [null, 0, 1]);
  run(2);
  assert.equal(B().sel, 0, '挑好的这一口，不马上替她换回去');
  run(4);
  assert.equal(B().sel, 1, '老空着，才换到有人的');
  g.st = 'wait'; g.tub = null;
  assert.equal(G.Sim.near().label, '照看这池', '门口还有人等着');
  hire(s, 1);
  assert.equal(G.Sim.near().label, '泡一会儿');
  G.Sim.visit(o()); run(0.3);
  assert.ok(B().bathing);
});

test('动作键：招呼客人的时候管蛋篮，火候没到不替她捞；推着摇杆走到哪口池边，手上就是哪一口', () => {
  const s = open(4, {}, 15), key = () => G.Sim.near().label;
  s.daily.bath.got[0].n = 99;
  const g = sitter(s, 0, 'foot'), h = sitter(s, 1, 'foot');
  stand(3, 13);
  assert.equal(key(), '放蛋');
  G.Sim.act();
  assert.ok(B().basket && key() === '看着蛋');
  G.Sim.act();
  assert.ok(B().basket, '还早，不捞');
  B().basket.t = B().EGG.soft + 1;
  assert.equal(key(), '捞蛋');
  G.Sim.act();
  assert.deepEqual([B().basket, g.egg, h.egg], [null, 1, 1]);
  B().sel = 0; stand(4, 15);
  G.Sim.steer(0, -1); run(0.3); G.Sim.steer(0, 0);
  assert.equal(B().sel, 1, '竹篱池就在手边');
  B().guests.length = 0;
  stand(3, 14);
  assert.equal(key(), '泡一会儿', '河里有鱼，也先管跟前的池子');
});

test('点门头：起了名字是打开温泉馆，没起名字是先起名；还没盖好，照旧是建造', () => {
  const gate = () => G.map.objects.find((q) => q.act === 'build' && q.id === 'bath');
  let s = begin(1);
  const log = record('bath:door', 'ui:open'); stand(4, 17);
  G.Sim.visit(gate()); run(0.3);
  assert.deepEqual(log.map((e) => e.evt), ['bath:door']);
  s = begin(0); s.side.seen.spring3 = 1; G.Map.refresh(G.map, s);
  if (!gate()) return;
  const more = record('bath:door', 'ui:open'); stand(4, 17);
  G.Sim.visit(gate()); run(0.3);
  assert.deepEqual(more.map((e) => e.evt), ['ui:open']);
});

// ---------- 半夜的客人 ----------

test('开过门的夜里：头一个准有谁来过，往后四天里至少一回，没见过的先来；东西捡一回就没了', () => {
  const s = open(2, {}, 22.3), seen = [];
  hire(s, 1);
  let quiet = 0;
  for (let d = 0; d < 21; d++) {
    night(s);
    if (d === 0) assert.ok(s.bath.left, '头一个晚上准来');
    quiet = s.bath.left ? 0 : quiet + 1;
    assert.ok(quiet <= 3);
    if (s.bath.left) {
      const id = s.bath.left, q = B().BEASTS[id];
      assert.ok(q && (!q.when || q.when(s)), id);
      if (seen.length < 5) assert.ok(!seen.includes(id), `没见过的先来：${seen} 又来了 ${id}`);
      if (!seen.includes(id)) seen.push(id);
      const had = [s.coins, s.stone, s.inv[q.gift[0]] || 0], e = B().gather(s);
      assert.equal(e.id, id);
      assert.ok(s.coins > had[0] || s.stone > had[1] || s.inv[q.gift[0]] > had[2]);
      assert.equal(B().gather(s), null);
      assert.ok(s.bath.seen[id]);
    }
    s.clock = 21;
  }
  assert.ok(seen.length >= 5, `见过 ${seen}`);
});

test('清早它还赖在池子里，走近就溜；没开过门的夜里没有谁来', () => {
  const s = open(2, {}, 22.3), log = record('bath:flee');
  hire(s, 1);
  night(s);
  G.Home.leave();
  assert.ok(B().beast && B().beast.st === 'soak' && s.clock < 7);
  stand(20, 21); run(1);
  assert.equal(B().beast.st, 'soak', '离得远，它不怕');
  stand(3, 15); run(0.1);
  assert.equal(log.length, 1);
  run(5);
  assert.equal(B().beast, null);
  assert.equal(G.Sim.near().label, '捡起来');
  G.Sim.act();
  assert.equal(s.bath.left, '');
  const t = open(2, {}, 21);
  night(t);
  assert.equal(t.bath.left, '');
});

// ---------- 名字、存档 ----------

test('起名字：挑现成的、自己写都行；空白、尖括号去掉，最多六个字', () => {
  const s = begin(1);
  for (const name of B().NAMES) assert.equal(B().tidy(name), name, name);
  assert.equal(B().tidy('  听 雪\n汤 '), '听雪汤');
  assert.equal(B().tidy('<b>一二三四五六七八'), 'b一二三四五');
  assert.equal(B().tidy('​　 '), '');
  assert.equal([...B().tidy('🐟🐟🐟🐟🐟🐟🐟')].length, 6, '表情不切成半个');
  assert.equal(B().title(s), '温泉馆');
  B().rename(s, '半日闲');
  assert.deepEqual([B().title(s), s.bath.day], ['半日闲', s.day]);
});

test('老存档补得上，坏的收拾干净；存一回读一回一样不少', () => {
  const old = JSON.parse(G.serialize(begin(0)));
  delete old.bath; delete old.daily.bath; delete old.buildings.bath;
  let s = G.deserialize(JSON.stringify(old));
  assert.ok(s && s.buildings.bath === 0 && s.bath.fame === 0 && s.daily.bath.got.length === 2);
  G.Sim.init(s); run(1);
  const bad = JSON.parse(G.serialize(open(3)));
  Object.assign(bad.bath, { name: '  <i>\n', fame: -5, seen: { 老虎: 3, deer: 'x', rabbit: 4 }, left: '老虎', crew: { 999: 3 }, slip: [null, { n: 2 }, 7] });
  bad.daily.bath = { got: [null, { n: 'x' }] };
  s = G.deserialize(JSON.stringify(bad));
  G.Sim.init(s); run(1);
  assert.deepEqual([s.bath.name, s.bath.fame, s.bath.seen, s.bath.left, s.bath.crew, s.bath.slip.length], ['i', 0, { rabbit: 4 }, '', {}, 1]);
  assert.deepEqual(s.daily.bath.got.map((q) => q.n), [0, 0]);
  const t = open(5, {}, 15);
  t.bath.fame = 33; B().close(t, 0);
  const again = G.deserialize(JSON.stringify(G.Sim.snapshot()));
  assert.deepEqual([again.bath, again.daily.bath], [JSON.parse(JSON.stringify(t.bath)), JSON.parse(JSON.stringify(t.daily.bath))]);
});

test('没盖温泉馆的局，样样照旧：客流、工钱、钟，一点没变', () => {
  const s = begin(0);
  assert.equal(B().draw(s), 0);
  assert.equal(B().slow(s, true), 1);
  assert.equal(B().expect(s, 0), 0);
  run(5);
  assert.deepEqual([B().tubs.length, B().guests.length, s.daily.bath.got[0].n], [0, 0, 0]);
  assert.ok(!G.Residents.openings(s).includes('bather'));
});

// ---------- 故事：底下是活的 ----------

const STEPS = ['spring1', 'spring2', 'spring3', 'baths', 'spring4', 'spring5'];
/** 讲故事用的一局：第 day 天，云顶镇 ago 天前去过。 */
function tale(o) {
  const q = Object.assign({ day: 12, clock: 14.5, lv: 4, ago: 3, home: 0 }, o), s = fresh(q.seed);
  Object.assign(s, { day: q.day, clock: q.clock, daily: G.newDaily(q.day) });
  s.tale.from = 1; s.tale.home = q.home; s.side.free = 1; s.gate.free = 1;
  Object.assign(s.buildings, { restaurant: q.lv, road: 3 }, q.b);
  if (q.ago != null) Object.assign(s.towns.snow, { been: 1, last: q.day - q.ago });
  for (const a of G.Side.ARCS) if (a.id !== 'spring') for (const p of a.steps) s.side.seen[p.id] = 1;      // 别的线都讲完了
  G.Tale.show = null;
  G.Sim.init(s);
  if (G.Home.inside) G.Home.leave();
  s.clock = q.clock;
  G.Side.check(s);
  return s;
}
const bank = () => G.Actor.place(G.player, 5, 17);
const home = () => G.Actor.place(G.player, 24, 22);

test('云顶镇去过三天以后、小馆四级以后开口；老玩家读进来，三天里就碰得上头一段', () => {
  for (const [o, due] of [[{}, 'spring1'], [{ ago: 1 }, ''], [{ lv: 3 }, ''], [{ ago: null }, ''], [{ day: 22, lv: 6, ago: 9 }, 'spring1'], [{ day: 30, lv: 6, ago: 9, home: 25 }, 'spring1']]) {
    const s = tale(o); home();
    assert.equal(G.Side.due(s), due, JSON.stringify(o));
  }
  const s = tale({ day: 26, lv: 6, ago: 0, home: 25 }); home();
  let days = 0;
  while (G.Side.due(s) !== 'spring1') { assert.ok(++days <= 3, '三天里碰得上'); s.day++; s.daily = G.newDaily(s.day); s.clock = 14.5; }
});

test('一段一段讲到能盖：回信隔天到，动锄头要走过桥去，讲完西岸能动工', () => {
  const s = tale();
  home(); G.Side.play('spring1');
  assert.equal(G.Side.due(s), '', '回信还没到');
  s.day++; s.clock = 15;
  assert.equal(G.Side.due(s), 'spring2');
  G.Side.play('spring2');
  s.day++; s.clock = 15;
  assert.equal(G.Side.due(s), '', '在小馆门口，讲不了这一段');
  assert.ok(G.Building.canUpgrade(s, 'bath').reasons.some((r) => r.code === 'story'));
  bank();
  assert.equal(G.Side.due(s), 'spring3');
  const log = record('side:step');
  G.Side.play('spring3');
  assert.deepEqual([log[0].p.site.site, log[0].p.site.lv], ['bath', 1]);
  assert.ok(!G.Building.canUpgrade(s, 'bath').reasons.some((r) => r.code === 'story'));
  assert.ok(G.Lore.OPEN.bath1);
  s.buildings.bath = 1; G.Side.check(s);
  assert.equal(G.Side.step(s, 'spring').id, 'spring4');
  bank(); s.clock = 15;
  assert.equal(G.Side.due(s), '', '头一位客人还没泡上');
  s.bath.met.po = s.day;
  assert.equal(G.Side.due(s), 'spring4');
  G.Side.play('spring4');
  s.day += 2; s.clock = 20; s.buildings.bath = 2;
  assert.equal(G.Side.due(s), '', '他没回来，末一段等着');
  s.tale.home = s.day - 1;
  assert.equal(G.Side.due(s), 'spring5');
  G.Side.play('spring5');
  assert.ok(G.Side.done(s, 'spring'));
});

test('这几段话：一句不过三十四个字，一段不过十四句；他没回来以前，哪儿都不提他', () => {
  assert.deepEqual(G.Side.ARCS.find((a) => a.id === 'spring').steps.map((q) => q.id), STEPS);
  const words = (list) => list.map((l) => [].concat(l.text).join('')).join('');
  for (const id of STEPS.filter((q) => q !== 'baths')) for (const him of [0, 1]) for (const day of [5, 12, 30]) {
    if (id === 'spring5' && !him) continue;
    const s = tale({ day, home: him, b: { bath: 2 } }), lines = G.Lore.scene(id, s).filter((l) => l.text);
    const n = lines.filter((l) => !l.if || l.if[1] === 0).length;
    assert.ok(n >= 5 && n <= 14, `${id} ${n} 句`);
    for (const l of lines) for (const text of [].concat(l.text)) assert.ok([...text].length <= (l.pick ? 8 : 34) && !/系统|功能|点击|undefined/.test(text), `${id}：${text}`);
    if (!him) assert.ok(!/阿舟|回来以后/.test(words(lines) + lines.map((l) => l.who).join('')), id);
    assert.ok(G.Lore.hint(id, s) && (him || !/阿舟|他回/.test(G.Lore.hint(id, s))), id);
  }
  for (const seen of [{}, { spring1: 1 }, { spring1: 1, spring2: 1 }]) for (const ago of [null, 5]) { const s = tale({ ago }); Object.assign(s.side.seen, seen); assert.ok(G.Lore.wait('bath1', s).length > 6); }
});

test('头一位客人是温婆婆：别的人等她泡完才来；她在门口等老板娘自己招呼，三样都会了才起来', () => {
  const s = tale({ b: { bath: 1, house1: 3 } });
  for (const id of STEPS.slice(0, 4)) s.side.seen[id] = 1;
  G.Side.check(s);
  B().rename(s, '听雪汤');
  hire(s, 1);
  s.clock = 13.8; G.Bath.init(s); home();
  run(40);
  assert.deepEqual(B().guests.map((g) => [g.who, g.st]), [['po', 'wait']], '请了汤倌，她也只等老板娘');
  stand(4, 15);
  run(14, () => { stand(4, 15); return B().guests[0].st === 'soak'; });
  const po = B().guests[0], q = B().tubs[0];
  assert.equal(po.ail, 'foot');
  run(45, () => { stand(4, 15); return po.st !== 'soak'; });
  assert.equal(po.st, 'soak', '没教会，她不走');
  assert.deepEqual([po.cure, po.egg], [0, 0], '头一位归老板娘，汤倌不插手');
  q.t = 42.5; q.hold = 0; B().dose(q, 'mugwort');
  po.warm = 1; B().lower(s); B().basket.t = B().EGG.soft + 1; B().lift(s);
  run(3, () => { stand(4, 15); return s.bath.met.po; });
  assert.equal(s.bath.met.po, s.day);
  assert.equal(G.Side.due(s), 'spring4', '话说在她还泡着的时候');
  assert.equal(po.st, 'soak');
  run(30, () => { stand(4, 15); return B().guests.length > 1; });
  assert.ok(B().guests.some((g) => g.who !== 'po'), '往后别的客人才来');
});

// ---------- 见识 ----------

test('见识四件：故事讲到才冒出来，盖好挂了匾就算开张；往后三件跟着池子里的事走', () => {
  const mine = ['bath', 'bloom', 'yolk', 'beasts'], ids = (s) => G.Quests.errands(s).map((e) => e.def.id).filter((id) => mine.includes(id)), at = (s, id) => G.Quests.errands(s).find((e) => e.def.id === id);
  const s = begin(0);
  s.side.free = 0; s.tale.from = 1;
  assert.deepEqual(ids(s), [], '故事没讲到，不提');
  s.side.seen.spring1 = s.side.seen.spring2 = s.side.seen.spring3 = 24;
  assert.deepEqual(ids(s), ['bath']);
  s.buildings.bath = 1;
  assert.deepEqual([ids(s), at(s, 'bath').done], [['bath'], false], '砌好了，还差一块匾');
  B().rename(s, '听雪汤');
  assert.deepEqual([ids(s), at(s, 'bath').done], [['bath', 'bloom', 'yolk'], true]);
  s.bath.three = 4; s.bath.eggs = 7; s.bath.seen = { rabbit: 31 };
  assert.deepEqual([at(s, 'bloom').cur, at(s, 'yolk').cur, at(s, 'beasts').cur], [4, 7, 1], '头一位夜客来过了，才数还有几位');
  assert.ok(at(s, 'beasts').goal <= Object.keys(B().BEASTS).length);
});

test('见识：箭头指到温泉馆——没盖的去桥头的牌子，没挂匾的去门头；开着汤的一路走到池边，没开的去门头看几点开', () => {
  const s = begin(0), pin = (id) => { s.quest.pin = ''; G.Quests.pin(s, id); };
  s.quest.index = G.QUESTS.findIndex((q) => q.id === 'plaques7'); s.quest.side = {}; for (const e of G.ERRANDS) if (!['bath', 'bloom', 'yolk', 'beasts'].includes(e.id)) s.quest.side[e.id] = 2;
  s.side.seen.spring3 = 24; G.Map.refresh(G.map, s);
  s.wood = s.stone = 9999;
  pin('bath');
  assert.equal(G.Quests.site(s), 'bath');
  assert.deepEqual([G.Sim.guide().obj.id, G.Sim.guide().obj.kind], ['bath', 'post']);
  s.buildings.bath = 2; G.Map.refresh(G.map, s); G.Bath.fill(s);
  assert.equal(G.Sim.guide().obj.id, 'bath', '砌好了去挂匾');
  B().rename(s, '听雪汤');
  s.quest.side.bath = 2;
  // 上午没开：牌子上写着几点开；别的事先挂着，这几件不催
  s.clock = 9.5;
  assert.equal(G.Quests.now(s).def.id, 'plaques7');
  pin('bloom');
  assert.equal(G.Sim.guide().obj.id, 'bath');
  // 开了汤：带过桥，站进院子里
  s.clock = 14.5; stand(12, 19);
  for (const id of ['bloom', 'yolk']) {
    pin(id);
    const t = G.Sim.guide();
    assert.ok(t.go && !t.obj && B().inside(t.x, t.y), id);
  }
  G.Sim.navigate(G.Sim.guide());
  run(20, () => B().here(s));
  assert.ok(B().here(s), '走进院子了');
  assert.equal(G.Sim.guide(), null, '人都在池边了，不用再指');
  // 夜客留了东西在池边，去捡
  s.quest.pin = ''; s.clock = 8.5; s.bath.seen = { rabbit: 30 }; s.bath.left = 'fox'; stand(12, 19);
  assert.equal(G.Quests.now(s).def.id, 'beasts');
  assert.ok(G.Sim.guide().go);
  s.bath.left = '';
  assert.equal(G.Quests.now(s).def.id, 'plaques7', '没留东西的早上不催');
});
