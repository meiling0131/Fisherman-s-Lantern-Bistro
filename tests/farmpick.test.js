'use strict';
// 下地的客人：隔一两天，午后来几位自己摘菜、拔萝卜。留着哪几格、谁来、拔不动怎么办、给多少钱；她不在家、不去管，也一样给。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const F = G.Farm, K = G.Pickers, T = G.TILE;
const CLEAR = 22;                                  // 平常的一天：不开宴、不过节，午后也没有新鲜事
/** 开了 beds 垄、草都清了的地，熟着 ids 轮流种的菜（一垄一样）。 */
function field(ids, { beds = 8, day = CLEAR, clock = 9 } = {}) {
  const s = fresh(5);
  s.day = day; s.clock = clock; s.coins = 1000;
  s.daily = G.newDaily(day);
  s.tale.from = 1; s.gate.free = s.side.free = 1;
  F.start(s);
  s.farm.land.fill(0);
  s.farm.rope = beds > 5 ? 1 : 0;
  s.farm.total = beds > 5 ? 9000 : F.OPEN[beds - 1];
  G.Sim.init(s);
  s.daily.weather = '晴天'; s.daily.event.id = '';
  G.Side.due = () => ''; G.Tale.visitor = G.Side.visitor = () => null;
  grow(s, ids);
  G.Actor.place(G.player, F.SIGN.x, F.SIGN.y + 2);
  return s;
}
const grow = (s, ids) => { for (let i = 0; i < F.N; i++) if (F.free(s, i)) { const id = ids[F.bed(i) % ids.length]; s.farm.known[id] = 1; s.farm.bed[i] = { id, age: F.CROPS[id].grow, wet: 9, dry: 0, n: 0 }; } };
const run = (s, sec, stop) => { for (let t = 0; t < sec && !(stop && stop()); t += 0.05) G.Sim.update(0.05); };
const ROOTS = ['radish', 'carrot'];

test('隔两天来一拨；地太小、下雨、开宴、过节、午后有别的事、没有熟的，都不来', () => {
  const s = field(ROOTS);
  assert.equal(K.today(s), true);
  const not = (what, change) => { const t = field(ROOTS); change(t); assert.equal(K.today(t), false, what); };
  not('只有一垄', (t) => { t.farm.rope = 0; t.farm.total = 0; });
  not('下雨', (t) => { t.daily.weather = '小雨'; });
  not('昨天来过', (t) => { t.farm.came = CLEAR - 1; });
  not('午后有新鲜事', (t) => { t.daily.event.id = G.DayLore.EVENTS.find((e) => e.at >= 13 && e.at < 17).id; });
  not('开宴', (t) => { Object.assign(t.feast, { day: t.day, theme: Object.keys(G.THEMES)[0] }); });
  const fest = [...Array(24).keys()].map((n) => CLEAR + n).find((day) => G.Fest.today(Object.assign({}, s, { day })));
  not('过节', (t) => { t.day = fest; });
  s.farm.bed.fill(null);
  s.clock = 14.1;
  run(s, 40);
  assert.equal(s.daily.farm.guests, 0, '地里没有熟的');
  assert.equal(s.farm.came, 0, '没来成的不算，明天接着看');
});

test('来的那天先留几格，插上红纸条：她一趟干完、农人路过都不碰；留的不止一样菜', () => {
  const s = field(ROOTS.concat('greens', 'cuke')), log = record('pick:hold');
  run(s, 1);
  const { hold } = s.daily.farm;
  assert.equal(hold.length, K.party(s).length * K.EACH);
  assert.equal(log.length, 1, '一天只说一回');
  assert.ok(new Set(hold.map((i) => s.farm.bed[i].id)).size > 1);
  for (const i of hold) assert.deepEqual([F.todo(s, i), F.todo(s, i, { id: 1 }), F.stage(s, i)], ['', '', 4]);
  assert.equal(F.left(s), F.N - hold.length);
});

test('她正缺哪样料，专程去收：留着的那几格让出来，这一样今天不再留；别样照旧留着', () => {
  const s = field(['radish', 'radish', 'carrot'], { beds: 3 });
  run(s, 1);
  const item = F.CROPS.radish.item, held = (id) => s.daily.farm.hold.filter((i) => s.farm.bed[i].id === id).length;
  assert.ok(held('radish') > 0 && held('carrot') > 0);
  assert.equal(F.ripe(s, item), 32, '问有没有萝卜，留着的也算有');
  G.Actor.place(G.player, F.AT.x + 2, F.AT.y + 4);
  s.inv = {};
  assert.equal(F.fetch(s, item, 9999, () => {}), true);
  run(s, 90, () => !F.running());
  assert.deepEqual([F.ripe(s, item), held('radish')], [0, 0]);
  assert.ok(held('carrot') > 0);
  assert.equal(s.farm.bed.filter((b) => b && b.id === 'carrot' && b.age >= F.CROPS.carrot.grow).length, 16, '胡萝卜一格没动');
});

test('四位客人各摘各的，摘完到木牌跟前给钱，走人；她背包里一样没多，收过的格数照算，割了还长的接着长', () => {
  const s = field(ROOTS.concat('cuke')), log = record('pick:pay'), took = record('pick:take'), done = record('pick:done');
  s.clock = 14.1;
  const inv = JSON.stringify(s.inv), total = s.farm.total;
  run(s, 5, () => K.list.length);
  assert.equal(K.list.length, 4);
  const cells = K.list.flatMap((g) => g.cells);
  assert.equal(new Set(cells).size, 4 * K.EACH);
  run(s, 90, () => done.length);
  assert.equal(took.length, cells.length);
  assert.equal(JSON.stringify(s.inv), inv);
  assert.equal(s.farm.total, total + cells.length);
  for (const i of cells) { const b = s.farm.bed[i]; assert.ok(!b.id || (b.id === 'cuke' && b.age < 1), `第 ${i} 格`); }
  const paid = log.reduce((n, e) => n + e.p.coins, 0);
  assert.deepEqual([s.coins, s.daily.farm.paid, done[0].p.coins], [1000 + paid, paid, paid]);
  assert.deepEqual([s.daily.farm.hold, s.daily.farm.guests, s.farm.came, s.farm.visits], [[], 4, CLEAR, 1]);
  assert.ok(s.clock < 16.8, `${s.clock.toFixed(1)} 才走`);
  run(s, 5);
  assert.equal(K.list.length, 0);
  assert.equal(K.today(s), false, '一天一拨');
});

test('有拔不动的：过去帮一把，多给一倍；没人管，自己使劲也拔得出来，照原价', () => {
  const go = (help) => {
    const s = field(ROOTS), took = record('pick:take');
    s.clock = 14.1;
    run(s, 40, () => K.stuck().length);
    const g = K.stuck()[0];
    assert.ok(g, '总有一位拔不动');
    const n = took.length;
    if (help) { assert.equal(K.go(s, g), true); run(s, 20, () => took.length > n && took.some((e) => e.p.who === g.who && e.p.how === 'help')); }
    else run(s, 30, () => took.some((e) => e.p.who === g.who && e.p.how === 'self'));
    return took.find((e) => e.p.who === g.who && e.p.how === (help ? 'help' : 'self')).p;
  };
  const a = go(true), b = go(false);
  assert.deepEqual([a.who, a.id, a.n], [b.who, b.id, b.n]);
  assert.equal(a.coins, b.coins * 2);
});

test('走到跟前按动作键、点他、按大按钮，都是帮一把；点别的客人，他也应一声', () => {
  const s = field(ROOTS), chat = record('pick:chat'), help = record('pick:help');
  s.clock = 14.1;
  run(s, 40, () => K.stuck().length);
  const g = K.stuck()[0], other = K.list.find((q) => q !== g && q.st !== 'bye');
  assert.equal(G.Sim.tap(other.a.x, other.a.y - 8), 'extra');
  assert.equal(chat[0].p.who, other.who);
  G.player.x = g.a.x; G.player.y = g.a.y + 12;
  assert.equal(G.Sim.near().label, '帮一把');
  G.Sim.act();
  assert.equal(help.length, 1);
});

test('她出门在外、一觉歇过了头：钱当场算清，一分不少，地里不留人', () => {
  const s = field(ROOTS), done = record('pick:done');
  s.clock = 15.7;
  run(s, 2);
  assert.equal(K.list.length, 0);
  assert.equal(done.length, 1);
  assert.ok(s.coins > 1100 && s.daily.farm.paid === s.coins - 1000);
  // 人在外镇：农人照看着，也照样给
  const t = field(ROOTS);
  t.clock = 13.9;
  F.update(0.1, t, true);
  for (let k = 0; k < 40; k++) { F.update(0.5, t, false); t.clock += 0.1; }
  assert.ok(t.daily.farm.paid > 100 && !t.daily.farm.hold.length);
  // 来到一半开了店、换了地方：剩下的一起算
  const u = field(ROOTS);
  u.clock = 14.1;
  run(u, 12, () => K.list.length && u.daily.farm.guests);
  u.clock = 16.9;
  run(u, 1);
  assert.deepEqual([K.list.length, u.daily.farm.hold.length], [0, 0]);
  assert.ok(u.daily.farm.paid > 100);
});

test('一拨给多少：两垄一两百，八垄几百到一千出头；豆包给的是石头', () => {
  const pay = (ids, beds, visits) => { const s = field(ids, { beds, clock: 15.7 }), stone = s.stone; s.farm.visits = visits; const names = K.party(s); run(s, 1); return { coins: s.daily.farm.paid, stone: s.stone - stone, names }; };
  const small = pay(['greens', 'radish'], 2, 0).coins, big = [['radish', 'carrot', 'cuke', 'tomato'], ['strawberry', 'peanut', 'corn', 'melon']].map((ids) => pay(ids, 8, 0).coins);
  assert.ok(small >= 80 && small <= 260, `两垄 ${small}`);
  for (const n of big) assert.ok(n >= 350 && n <= 1300, `八垄 ${n}`);
  const bao = [0, 1, 2, 3, 4, 5].map((v) => pay(ROOTS, 4, v)).find((q) => q.names.includes('doubao'));
  assert.equal(bao.stone, 1);
  assert.deepEqual([2, 4, 6].map((beds) => { const s = field(ROOTS, { beds }); return K.party(s).length; }), [2, 3, 4]);
  for (let v = 0; v < 12; v++) { const s = field(ROOTS); s.farm.visits = v; assert.equal(new Set(K.party(s)).size, 4, `第 ${v} 拨`); }
});

test('他们在的那天，午后麻雀不来；存档读回来，留着的格子不会一直占着', () => {
  const s = field(ROOTS), birds = record('birds:come');
  s.daily.farm.birds = 1;
  s.clock = 14.4;
  run(s, 60);
  assert.equal(birds.length, 0);
  const t = field(ROOTS);
  t.clock = 14.1;
  run(t, 6, () => K.list.length);
  const back = G.deserialize(G.serialize(t));
  G.Sim.init(back);
  run(back, 2);
  assert.deepEqual(back.daily.farm.hold, []);
  assert.equal(F.left(back) > 100, true);
});
