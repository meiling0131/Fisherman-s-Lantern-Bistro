'use strict';
// 菜王赛：一季一回，地东头四张桌子。哪天办、收过的怎么记、怎么打分、名次给什么、不去会怎样；对手一回一回接着往下讲；桌子只摆那一天。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const F = G.Farm, V = G.VegFair;
/** 地开了 beds 垄、故事从第 1 天起的村子，今天是第 day 天。 */
function village({ day = 11, clock = 14.5, beds = 3 } = {}) {
  const s = fresh(5);
  s.day = 1; s.tale.from = 1; s.gate.free = s.side.free = 1;
  F.start(s);
  s.farm.land.fill(0);
  s.farm.total = F.OPEN[Math.min(beds, 5) - 1];
  s.day = day; s.clock = clock; s.coins = 500; s.lots = 0;
  s.daily = G.newDaily(day);
  G.Sim.init(s);
  G.map = G.Map.build(s);
  G.Side.due = () => ''; G.Tale.visitor = G.Side.visitor = () => null;
  return s;
}
/** 这一季收过 ids，成色都是 grade。 */
const reaped = (s, ids, grade = 0) => { for (const id of ids) s.farm.fair.crop[id] = grade; };
const NINE = ['greens', 'radish', 'bean', 'cress', 'chive', 'pea', 'garlic', 'carrot', 'potato'];

test('一季一回，正好四天；地没开、刚开两天的不算；早几天就问得出还有几天', () => {
  const s = village();
  assert.equal(V.on(s, 2), '', '地昨天才开');
  const on = [...Array(24).keys()].map((k) => k + 3).filter((d) => V.on(s, d));
  assert.deepEqual(on, [7, 11, 20, 26]);
  assert.deepEqual(on.map((d) => G.Year.season(s, d)), ['winter', 'spring', 'summer', 'autumn']);
  assert.equal(new Set(on.map((d) => V.on(s, d))).size, 4, '四季的胃口不一样');
  for (const d of on) assert.equal(V.on(s, d + 24), V.on(s, d), '第二年照旧');
  for (const d of on) { assert.ok(!G.Fest.today(Object.assign({}, s, { day: d }))); const e = G.DayLore.EVENTS.find((q) => q.day === d); assert.ok(!e || e.until <= V.FROM || e.at >= V.TILL, '不跟当天的新鲜事打架'); }
  assert.equal(V.next(Object.assign(s, { day: 9 })), 2);
  assert.equal(V.next(Object.assign(s, { day: 11 })), 0);
  s.farm.at = 10;
  assert.equal(V.on(s, 11), '', '地才开了一天');
  s.farm.at = 0;
  assert.equal(V.on(s, 12), '');
  for (const { ids } of Object.values(V.WHIMS)) { assert.ok(ids.length >= 7); for (const id of ids) assert.ok(F.CROPS[id], id); }
});

test('收过的都记着，只记最好的成色：她收的、农人收的都算，客人自己摘走的不算', () => {
  const s = village({ day: 10 }), grown = (i, id) => { s.farm.bed[i] = { id, age: 99, wet: 9, dry: 0, n: 0 }; };
  grown(0, 'greens'); grown(1, 'radish'); grown(2, 'bean'); grown(3, 'greens');
  F.work(s, 0);
  F.work(s, 1, s.residents[0] || { id: 9 });
  F.work(s, 2, G.Pickers.GUEST);
  assert.deepEqual(s.farm.fair.crop, { greens: 0, radish: 0 });
  s.farm.bed[3].fast = 1;
  F.work(s, 3);
  assert.equal(s.farm.fair.crop.greens, 1, '宜种那天下的种，又一直没干过');
  grown(0, 'greens'); s.farm.bed[0].dry = 1;
  F.work(s, 0);
  assert.equal(s.farm.fair.crop.greens, 1, '后来收的差一点，还算最好的那回');
});

test('打分看四样：多一样菜、成色、长过大个头、合他胃口；挑最好的九样，一样只摆一回', () => {
  const s = village();
  reaped(s, NINE.concat('strawberry'));
  const soft = V.WHIMS[V.on(s)].ids;
  assert.ok(soft.includes('greens') && !soft.includes('radish'));
  assert.deepEqual([V.mark(s, 'radish'), V.mark(s, 'greens')], [2, 4]);
  s.farm.fair.crop.radish = 2;
  assert.equal(V.mark(s, 'radish'), 4);
  s.farm.bigs.radish = 1;
  assert.equal(V.mark(s, 'radish'), 6);
  assert.equal(V.mark(s, 'melon'), 0, '这一季没收过');
  const best = V.best(s);
  assert.equal(best.length, V.SIZE);
  assert.equal(new Set(best).size, 9);
  assert.equal(best[0], 'radish');
  assert.ok(best.includes('strawberry') && best.includes('greens'));
});

test('摆九样、合他胃口的多，头一回就能当菜王；不给钱，给一块匾；头一回摆出来就有一包草莓种子', () => {
  const s = village(), log = record('veg:done'), seeds = record('farm:seed');
  reaped(s, NINE);
  const was = G.serialize(s), look = V.rate(s, V.best(s));
  assert.equal(G.serialize(s), was, '先看一眼能得第几，什么都不改');
  const r = V.judge(s, V.best(s));
  assert.deepEqual(r, look);
  assert.deepEqual(s.daily.farm.fair, r.ids, '今天桌上摆着的');
  assert.equal(r.rank, 1);
  assert.equal(r.king, 'her');
  assert.equal(r.score, NINE.reduce((n, id) => n + 2 + (V.WHIMS.soft.ids.includes(id) ? 2 : 0), 0));
  assert.equal(r.rivals.length, 3);
  assert.equal(G.Decor.left(s, V.PRIZES[0]), 1);
  assert.equal(s.farm.known.strawberry, 11);
  assert.deepEqual(seeds.map(({ p }) => [p.id, p.how]), [['strawberry', 'fair']]);
  assert.equal(s.coins, 500, '不给钱');
  assert.equal(log.length, 1);
  assert.deepEqual([s.farm.fair.n, s.farm.fair.wins, s.farm.fair.last, s.farm.fair.rank, s.farm.fair.king], [1, 1, 11, 1, 'her']);
  assert.deepEqual(s.farm.fair.crop, {}, '下一季重新攒');
  assert.equal(V.judge(s, NINE), null, '一季一回');
});

test('只摆一样也让比：垫底，照样有种子；什么都没收过就摆不了；乱摆的不算', () => {
  const s = village();
  assert.equal(V.judge(s, ['greens']), null);
  reaped(s, ['radish']);
  assert.equal(V.judge(s, ['melon', 'nothing']), null);
  const r = V.judge(s, ['radish', 'radish', 'melon']);
  assert.deepEqual(r.ids, ['radish']);
  assert.equal(r.score, 2);
  assert.ok(r.rank > 1);
  assert.ok(s.farm.known.strawberry);
  assert.notEqual(r.king, 'her');
  assert.equal(s.lots, r.rank === 2 ? 1 : 0);
});

test('当过三回菜王，三样东西都拿到；往后给签；第二名给一支签', () => {
  const s = village(), all = [], win = () => { reaped(s, F.ORDER, 2); Object.assign(s.farm.bigs, { radish: 1, taro: 1 }); return V.judge(s, V.best(s)); };
  for (const day of [11, 20, 26, 31, 35]) { s.day = day; s.lots = 0; const r = win(); all.push(r.prize); assert.equal(r.rank, 1, `第 ${day} 天该赢得了`); }
  assert.deepEqual(all.slice(0, 3), V.PRIZES);
  assert.deepEqual(all.slice(3), ['', '']);
  assert.equal(s.lots, 2);
  for (const id of V.PRIZES) { assert.equal(G.Decor.left(s, id), 1); assert.ok(!G.FURNITURE[id].price, '只送不卖'); }
  s.day = 44; s.lots = 0;
  const top = Math.max(...V.rivals(s).map((r) => r.score));
  s.farm.bigs = {};
  reaped(s, F.ORDER.slice(0, 9));
  const ids = V.best(s), low = ids.slice(); while (V.sum(s, low) >= top) low.pop();
  const r = V.judge(s, low);
  assert.equal(r.rank, 2);
  assert.equal(s.lots, 1);
});

test('对手轮着来，一位一位各有三回；头名一季比一季难，可满分总够得着', () => {
  const s = village(), seen = {};
  for (let n = 0; n < 5; n++) for (const { who, step } of V.rivals(s, n)) (seen[who] = seen[who] || []).push(step);
  assert.deepEqual(Object.keys(seen).sort(), ['doubao', 'lu', 'qin', 'sanniang', 'yunjie']);
  for (const who of Object.keys(seen)) assert.deepEqual(seen[who], [0, 1, 2], who);
  const top = [...Array(20).keys()].map((n) => Math.max(...V.rivals(s, n).map((r) => r.score)));
  for (let i = 1; i < top.length; i++) assert.ok(top[i] >= top[i - 1]);
  assert.ok(top[0] <= 24, '头一回：九样菜、三样合胃口就够');
  assert.ok(top.at(-1) <= 18 + 18 + 7 * 2, '种得齐、养得好，不靠大个头也赢得了');
});

test('没去：五点散场，说一句谁赢了；歇过头、睡得早也照样办完；不罚，下一季重新攒', () => {
  const s = village({ clock: 16.9 }), log = record('veg:over');
  reaped(s, NINE, 1);
  for (let t = 0; t < 12 && !log.length; t += 0.1) G.Sim.update(0.1);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.king, V.rivals(s, 0).sort((a, b) => b.score - a.score)[0].who);
  assert.deepEqual([s.farm.fair.n, s.farm.fair.rank, s.farm.fair.wins, s.farm.fair.last], [1, 0, 0, 11]);
  assert.deepEqual(s.farm.fair.crop, {});
  assert.equal(V.judge(s, NINE), null);
  const t = village({ clock: 13 });
  reaped(t, NINE);
  t.day++; t.daily = G.newDaily(t.day);                      // 没等到下午就睡了
  F.overnight(t, 8);
  assert.deepEqual([t.farm.fair.n, t.farm.fair.last], [1, 11]);
  F.overnight(t, 8);
  assert.equal(t.farm.fair.n, 1, '只算一回');
});

test('两点到五点才比；早上桌子就摆好，走得到她那张跟前；第二天收走；那天没有别人来摘菜，树和石头一样没动', () => {
  const s = village({ clock: 9, beds: 5 }), log = record('veg:open'), say = record('farm:peek');
  const stands = G.map.objects.filter((o) => o.kind === 'farm_stand');
  assert.equal(stands.length, 4);
  for (const o of stands) assert.ok(!G.map.objects.some((q) => q !== o && q.kind !== 'farm_stand' && q.x < o.x + o.w && q.x + q.w > o.x && q.y < o.y + o.h && q.y + q.h > o.y), '压着别的东西');
  assert.equal(G.Pickers.today(s), false);
  const mine = stands.find((o) => o.id === V.MINE);
  G.Actor.place(G.player, 34, 13);
  const go = (n) => { G.Sim.visit(mine); for (let t = 0; t < 30 && !log.length && say.length < n; t += 0.05) G.Sim.update(0.05); };
  go(1);
  assert.equal(log.length, 0, '老周还没来');
  assert.equal(say.length, 1, '说一声几时开始');
  s.clock = 14.2;
  go(2);
  assert.equal(log.length, 1);
  assert.equal(V.busy(s), true);
  const before = JSON.stringify([G.map.trees, G.map.rocks]);
  s.day++; s.daily = G.newDaily(s.day);
  G.map = G.Map.build(s);
  assert.equal(G.map.objects.some((o) => o.kind === 'farm_stand'), false);
  assert.equal(JSON.stringify([G.map.trees, G.map.rocks]), before);
});

test('早先的存档没有这一项，读进来补齐；写坏了的收拾干净', () => {
  const s = village(), old = JSON.parse(G.serialize(s));
  delete (old.state || old).farm.fair;
  const t = G.deserialize(JSON.stringify(old));
  assert.deepEqual(t.farm.fair, { n: 0, wins: 0, last: 0, rank: 0, king: '', crop: {} });
  const bad = JSON.parse(G.serialize(s));
  Object.assign((bad.state || bad).farm.fair, { n: -3, wins: 'x', crop: { greens: 9, nothing: 1, radish: 'y' } });
  const u = G.deserialize(JSON.stringify(bad)).farm.fair;
  assert.deepEqual([u.n, u.wins, u.crop], [0, 0, { greens: 2, radish: 0 }]);
});
