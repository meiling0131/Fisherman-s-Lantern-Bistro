'use strict';
// 八个结：量地的绳子打了八个结，她只种到第五个。讲完开第六垄，后三垄底下各埋着一样别人藏的东西；老周在篱笆外头种下他那半垄。
// 外加第三位农人、「搭着种」。照玩家的做法从头走一遍、从老存档走一遍的，在 farm-days.test.js。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');
const F = G.Farm, Side = G.Side, T = G.TILE;

const HERS = ['plaque', 'spool', 'horse', 'hoe', 'wine'], THEIRS = ['box', 'pipe', 'jar'];
const at = (id) => [...Array(F.N).keys()].find((i) => F.under(i) === id);
/** 开了 beds 垄、讲到 field3（那坛酒）的一局：第几天、几点，人在小馆门口。 */
function story(day, clock, edit) {
  const s = fresh(3);
  s.day = day; s.clock = clock; s.tale.from = 1;
  s.daily = G.newDaily(day);
  s.daily.weather = '晴天';
  F.start(s);
  s.farm.at = 4; s.farm.total = 700;
  s.farm.land = s.farm.land.map((n, i) => (F.bed(i) < 5 ? 0 : n));
  for (const id of HERS) s.farm.found[id] = 8;
  for (const id of ['field1', 'field2', 'field3']) s.side.seen[id] = (day - 1) * 24 + 20;
  if (edit) edit(s);
  G.Tale.show = null;
  G.Sim.init(s);
  s.daily.event.st = 'done';
  Side.check(s);
  return s;
}
const later = (s, day, clock) => { s.day = day; s.clock = clock; s.daily = G.newDaily(day); s.daily.event.st = 'done'; Side.check(s); };
/** 走到第 i 格跟前，敲到开。 */
const dig = (s, i) => { for (let k = 0; k < 9 && s.farm.land[i] > 0; k++) F.work(s, i); };
const lines = (id, s) => G.Lore.scene(id, s).filter(Boolean);
const words = (id, s) => lines(id, s).map((l) => [].concat(l.text || l[1]).join('｜')).join('\n');

test('那坛酒讲过的第二天，不营业的时候，老周拿出量地的绳子；讲完当场开第六垄', () => {
  const s = story(16, 9), log = record('farm:bed');
  assert.equal(F.beds(s), 5);
  assert.equal(F.short(s), 0, '等着绳子，不催她收菜');
  assert.equal(Side.due(s), 'field5');
  s.open = true;
  assert.equal(Side.due(s), '', '开着门，先顾客人');
  s.open = false;
  Side.play('field5');
  assert.equal(F.beds(s), 6);
  assert.deepEqual(log.map((e) => e.p.n), [6]);
  assert.ok(F.short(s) > 0, '往后又看收成');
  s.quest.index = G.QUESTS.length;
  const goal = G.Quests.errands(s).find((e) => e.def.id === 'beds');
  assert.deepEqual([goal.cur, goal.goal], [6, F.BEDS], '见识里添上「把八垄都开出来」');
});

test('那坛酒还没讲，不提绳子；讲的当天也不提', () => {
  const s = story(16, 9, (q) => { delete q.side.seen.field3; });
  assert.notEqual(Side.due(s), 'field5');
  const b = story(16, 21, (q) => { q.side.seen.field3 = 16 * 24 + 19; });
  assert.notEqual(Side.due(b), 'field5');
});

test('老存档接得上：老早讲完了那坛酒的、连阿舟回来那段也讲过了的，都碰得上', () => {
  for (const seen of [['field3'], ['field3', 'field4']]) {
    const s = story(40, 9, (q) => { for (const id of seen) q.side.seen[id] = 20 * 24 + 20; q.farm.total = 900; q.tale.home = 24; });
    const back = G.deserialize(G.serialize(s));
    G.Sim.init(back);
    back.daily.event.st = 'done';
    Side.check(back);
    assert.equal(Side.due(back), 'field5', seen.join());
  }
});

test('后三垄底下各埋着一样别人藏的，她那五样照旧；头五样挖齐就讲那坛酒，不等后三样', () => {
  for (const [k, id] of THEIRS.entries()) {
    assert.equal(F.bed(at(id)), 5 + k, id);
    assert.notEqual(F.wild(at(id)), 'grass', `${id} 压在石头、树桩底下`);
  }
  const s = story(16, 20, (q) => { delete q.side.seen.field3; });
  assert.equal(Side.due(s), 'field3');
  assert.match(G.Lore.hint('field3', s), /五样/);
  s.farm.found = { plaque: 3 };
  assert.match(G.Lore.hint('field3', s), /差 4 样/);
});

test('地里还埋着几样：没见着绳子只说头五样，见着了才说后三样', () => {
  const s = story(16, 9);
  assert.equal(F.buried(s), 0);
  Side.play('field5');
  assert.equal(F.buried(s), 3);
  dig(s, at('box'));
  assert.equal(s.farm.found.box, s.day);
  assert.equal(F.buried(s), 2);
});

test('铁皮盒子里是花生：挖出来就会种，季节对得上，当天就种得下', () => {
  const s = story(16, 9);
  Side.play('field5');
  assert.equal(s.farm.known.peanut, undefined);
  dig(s, at('box'));
  assert.ok(s.farm.known.peanut);
  assert.ok(F.can(s, 'peanut', at('box')));
  assert.ok(F.CROPS.peanut.when.length >= 3, '挖着的时候多半是夏天秋天');
  // 老存档里早挖着了盒子、没给种子的，读进来补上
  const old = G.deserialize(G.serialize(Object.assign(s, { farm: Object.assign(s.farm, { known: { greens: 1 } }) })));
  assert.ok(old.farm.known.peanut);
});

test('私房钱罐子挖出来，那天晚上他坐在田埂上；又过三天，大清早叫她来看', () => {
  const s = story(16, 9);
  Side.play('field5');
  s.farm.total += 5000;
  assert.equal(F.beds(s), 8);
  later(s, 20, 20);
  assert.doesNotMatch(Side.due(s), /^field/, '罐子还没挖着');
  dig(s, at('pipe')); dig(s, at('jar'));
  assert.equal(Side.due(s), 'field6');
  Side.play('field6');
  assert.equal(G.Decor.left(s, 'coin_jar'), 1, '罐子搁她屋里了');
  later(s, 21, 7);
  assert.doesNotMatch(Side.due(s), /^field/, '萝卜才下种');
  later(s, 23, 7);
  assert.equal(Side.due(s), 'field7');
  Side.play('field7');
  assert.equal(Side.done(s, 'knots'), true);
  assert.ok(G.Side.list(s).find((a) => a.id === 'knots').done);
});

test('他那半垄摆在篱笆外头：讲完那晚才有，一天一个样；点一下有话说，不挡路', () => {
  const s = story(16, 9);
  const plot = () => { G.Map.refresh(G.map, s); return G.map.objects.find((o) => o.kind === 'farm_zhou'); };
  assert.equal(plot(), undefined);
  s.side.seen.field5 = 16 * 24 + 9; s.farm.rope = 700; s.farm.total = 9000;
  s.side.seen.field6 = 20 * 24 + 20;
  later(s, 21, 8);
  const o = plot();
  assert.ok(o, '田埂上聊完，他就种下了');
  for (let y = o.y; y < o.y + (o.h || 1); y++) for (let x = o.x; x < o.x + (o.w || 1); x++) {
    assert.equal(F.index(x, y), -1, '不占她的地');
    assert.ok(!G.map.trees.some((t) => t && t.x === x && t.y === y) && !G.map.rocks.some((t) => t && t.x === x && t.y === y), `(${x},${y}) 压着树石`);
  }
  const young = o.age;
  later(s, 24, 8);
  assert.ok(plot().age > young, '长大了');
  const said = new Set();
  for (let i = 0; i < 6; i++) { const log = record('farm:peek'); G.Sim.extras.find((m) => m.use && m.use(plot())); if (log[0]) said.add(log[0].p.text); }
  assert.ok([...said][0], '点了有回应');
  // 走得到；菜王赛的四张桌子也还走得到
  const { x, y } = G.map.spots.home;
  for (const c of [o].concat(G.VegFair.STANDS)) { const st = G.Map.standTile(G.map, Object.assign({ w: 2, h: 1 }, c), x * T, y * T); assert.ok(st && G.Path.find(G.map, x, y, st.x, st.y), JSON.stringify(c)); }
});

test('话：一段不超过十四句，一句不超过三十四个字；阿舟没回来，一个字也不提', () => {
  const s = story(16, 9);
  for (const home of [0, 24]) {
    s.tale.home = home;
    for (const id of ['field5', 'field6', 'field7']) {
      const list = lines(id, s), picks = list.filter((l) => l.pick).length;
      const once = list.filter((l) => !(l.if && l.if[1] === 1)).length;
      assert.ok(once <= 14, `${id} ${once} 句`);
      assert.ok(picks <= 1, id);
      for (const l of list) for (const t of [].concat(l.text || l.opts || '')) assert.ok([...String(t)].length <= 34, `${id}：${t}`);
      if (!home) assert.doesNotMatch(words(id, s), /阿舟/, id);
    }
  }
  for (const id of THEIRS) for (const t of G.FarmLore.FOUND[id]) assert.ok([...t].length <= 34, t);
});

test('任务里写得清下一步：差几样、再收几格，箭头指得着', () => {
  const s = story(16, 9);
  const hint = () => { const id = Side.step(s, 'knots').id; return G.Lore.hint(id, s); };
  assert.match(hint(), /老周/);
  Side.play('field5');
  assert.match(hint(), /第六垄/);
  dig(s, at('box'));
  assert.match(hint(), new RegExp(`再收 ${F.short(s)} 格`));
  s.farm.total += 5000;
  assert.match(hint(), /第七垄/);
  dig(s, at('pipe'));
  assert.match(hint(), /第八垄/);
  dig(s, at('jar'));
  assert.match(hint(), /天黑/);
});

// ---------- 搭着种 ----------

test('搭着种：手上加地里最少的先种，一垄一样；过了季的不种；农人也照办；读档还认得', () => {
  const s = story(16, 9, (q) => { q.farm.land = q.farm.land.map(() => 0); Object.assign(q.farm.known, { greens: 1, bean: 1, chive: 1, cuke: 1, napa: 1 }); });
  const mine = [...Array(F.N).keys()].filter((i) => F.bed(i) < F.beds(s)), kinds = (k) => [...new Set(mine.filter((i) => F.bed(i) === k).map((i) => s.farm.bed[i].id))];
  Object.assign(s.inv, { veg: 90, bean: 0, chive: 30, cuke: 8 });
  s.farm.pick = 'lack';
  assert.equal(F.left(s), mine.length, '空着的都算有活');
  for (const i of mine) assert.equal(F.work(s, i), 'sow');
  const rows = [0, 1, 2, 3, 4].map(kinds);
  assert.ok(rows.every((l) => l.length === 1), JSON.stringify(rows));
  assert.deepEqual(rows[0], ['bean'], '豆子一颗都没有，先种它');
  assert.ok(new Set(rows.flat()).size >= 3, JSON.stringify(rows));
  assert.ok(!rows.flat().includes('napa'), '白菜过了季');
  assert.ok(!rows.flat().includes('greens'), '青菜多的是');
  // 农人补种，也挑最少的，不照旧
  s.farm.bed = s.farm.bed.map((b, i) => (F.bed(i) === 0 ? { was: 'greens' } : b));
  assert.equal(F.work(s, 0, { id: 1, name: '阿土' }), 'sow');
  assert.notEqual(s.farm.bed[0].id, 'greens');
  assert.equal(G.deserialize(G.serialize(s)).farm.pick, 'lack');
});

// ---------- 第三位农人 ----------

test('头两位农人照旧收满 300 格；第三位要收得更多，差多少说得出来', () => {
  const s = story(16, 9, (q) => { q.gate = { free: 0 }; for (const id of ['house1', 'house2', 'house3']) q.buildings[id] = 3; });
  G.Residents.sync(s);
  assert.equal(G.Residents.max(s, 'farmer'), 3);
  s.farm.total = F.HAND_AT;
  const [a, b, c] = s.residents;
  assert.ok(G.Residents.assign(s, a.id, 'farmer') && G.Residents.assign(s, b.id, 'farmer'));
  assert.ok(!G.Residents.openings(s).includes('farmer'));
  assert.equal(G.Residents.assign(s, c.id, 'farmer'), false);
  s.farm.total = F.hands(3) - 9;
  assert.equal(G.Gate.short(s, 'farmer', 3), '再收 9 格');
  assert.match(G.Gate.why(s, 'farmer', 3), /再收 9 格.*再请一位农人/);
  s.farm.total = F.hands(3);
  assert.ok(G.Residents.assign(s, c.id, 'farmer'));
  // 早先的存档一个不拦，这儿也照看收成
  s.gate = { free: 1 };
  s.farm.total = 0;
  assert.ok(G.Gate.why(s, 'farmer', 1));
});

test('三位农人照得过来八垄：一天里熟的都收了、空的都种上、干的都浇了，谁也不抢谁的', () => {
  const s = story(16, 7, (q) => { for (const id of ['house1', 'house2', 'house3']) q.buildings[id] = 3; q.farm.total = 4000; q.farm.rope = 700; q.farm.land = q.farm.land.map(() => 0); });
  G.Residents.sync(s);
  for (const r of s.residents.slice(0, 3)) assert.ok(G.Residents.assign(s, r.id, 'farmer'));
  s.farm.known = { greens: 1, bean: 1 };
  s.farm.bed = s.farm.bed.map((b, i) => ({ id: i % 2 ? 'greens' : 'bean', age: 99, wet: 0, dry: 0, n: 0 }));
  s.daily.farm.hold = [];
  G.Sim.init(s);
  G.Actor.place(G.player, 24, 23);
  s.clock = 7;
  const had = s.farm.total;
  for (let t = 0; t < 33 * 6; t += 0.1) G.Sim.update(0.1);
  assert.ok(s.farm.total - had >= F.N * 0.95, `六个钟头收了 ${s.farm.total - had} 格`);
  assert.ok(s.farm.bed.filter((b) => b && b.id).length >= F.N * 0.95, '都种回去了');
});
