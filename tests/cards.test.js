'use strict';
// 抽签：签是挣来的，攒着随时抽；洗牌袋发牌、换一批、管几天、来路，再是每张签的效果各一条。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const C = () => G.Cards;
const IDS = Object.keys(G.CARDS);
/** 第 day 天、手里有 lots 支签；小馆、灶台、大集、菜园、帮手都有，哪张签都用得上。 */
function rich(seed, lots, day) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 4, stove: 4, garden: 2, bazaar: 1, house1: 1, workshop: 2 });
  s.residents.push({ id: 1, name: '阿木', look: 1, house: 'house1', job: 'waiter' });
  s.day = day || 10;
  s.daily = G.newDaily(s.day);
  s.lots = lots == null ? 1 : lots;
  s.stats.served = 100;
  s.stats.cookedTotal = 100;
  return s;
}
/** 直接抽中这一支。 */
function draw(s, id) {
  s.lots = Math.max(1, s.lots);
  s.cards.offer = [id];
  assert.equal(C().choose(s, id), true, id);
  return s;
}
/** 装好整个村子，好跑起来。 */
function world(s, clock) {
  G.Sim.init(s);
  s.clock = clock == null ? 12 : clock;
  return s;
}
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg || ''} ${a} ≠ ${b}`);

// ---------- 签 ----------

test('39 种签：名字、说明、签文、图标名都有，名字不重；管几天、管几位、当场见效，三样占一样', () => {
  assert.equal(IDS.length, 39);
  assert.equal(new Set(IDS.map((id) => G.CARDS[id].name)).size, 39);
  for (const id of IDS) {
    const c = G.CARDS[id];
    assert.ok(c.name && c.desc && c.icon && c.line, id);
    assert.ok(c.name.length <= 6, `${id} 名字太长：${c.name}`);
    assert.ok(c.desc.length <= 18, `${id} 的说明要短：${c.desc}`);
    assert.ok(c.line.length <= 22, `${id} 的签文太长：${c.line}`);
    assert.equal([c.days, c.count, c.now].filter(Boolean).length, 1, id);
    if (c.days) assert.ok(c.days >= 2 && c.days <= 3, `${id} 管 ${c.days} 天`);
  }
});

test('没有签就抽不了；有签才摆三张，互不相同，读档不变', () => {
  const s = rich(1, 0);
  assert.deepEqual(C().offer(s), []);
  assert.equal(C().choose(s, 'run'), false);
  C().add(s, 1, '试试');
  const a = C().offer(s).slice();
  assert.equal(new Set(a).size, 3);
  assert.deepEqual(C().offer(s), a);
  assert.deepEqual(C().offer(G.deserialize(G.serialize(s))), a);
});

test('给签：记上数，发一声', () => {
  const s = world(rich(1, 1)), log = record('lots:got');
  C().add(s, 2, '过节');
  assert.equal(s.lots, 3);
  assert.deepEqual([log[0].p.n, log[0].p.total, log[0].p.why], [2, 3, '过节']);
  C().add(JSON.parse(JSON.stringify(s)), 1, '副本');
  assert.equal(log.length, 1, '存档时拿副本先走一遍早上，不出声');
});

test('只能选摆出来的；选了用掉一支，还有签就接着摆三张新的', () => {
  const s = rich(1, 2), [a, b] = C().offer(s), other = IDS.find((id) => !s.cards.offer.includes(id));
  assert.equal(C().choose(s, other), false);
  const log = record('card:chosen');
  assert.equal(C().choose(s, a), true);
  assert.equal(log[0].p.id, a);
  assert.equal(s.lots, 1);
  assert.equal(C().choose(s, b), false, '刚才没选的收回去了');
  const next = C().offer(s);
  assert.equal(next.length, 3);
  assert.ok(!next.includes(a) && !next.includes(b));
  C().choose(s, next[0]);
  assert.deepEqual(C().offer(s), []);
});

test('换一批：一支签只能换一次，换来的三张都是新的', () => {
  const s = rich(3, 2), a = C().offer(s).slice();
  assert.equal(C().swap(s), true);
  const b = C().offer(s).slice();
  assert.equal(b.length, 3);
  assert.ok(!b.some((id) => a.includes(id)));
  assert.equal(C().swap(s), false);
  assert.deepEqual(C().offer(G.deserialize(G.serialize(s))), b);
  C().choose(s, b[0]);
  C().offer(s);
  assert.equal(C().swap(s), true, '下一支又能换');
  assert.equal(C().swap(rich(1, 0)), false);
});

test('洗牌袋：没见过的先出，全摆过一遍才有重的', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = rich(seed, 99), shown = [];
    while (shown.length < 36) {
      shown.push(...C().offer(s));
      s.cards.offer = [];                            // 只看发牌，不抽
    }
    assert.equal(new Set(shown).size, shown.length, `种子 ${seed}：${shown.join()}`);
  }
});

test('袋子发空了再洗，一直抽也不会断', () => {
  const s = rich(5, 60);
  for (let i = 0; i < 60; i++) {
    const three = C().offer(s);
    assert.equal(three.length, 3, `第 ${i + 1} 支`);
    assert.equal(new Set(three).size, 3);
    C().choose(s, three[i % 3]);
    s.day++;
    C().morning(s);
  }
});

test('眼下管着用的不发', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = rich(seed, 9);
    s.cards.bag = ['run', 'praise', 'wind', 'full'];
    for (const id of IDS) s.cards.seen[id] = 1;
    s.cards.on = { run: 12, praise: 10 };
    assert.ok(!C().offer(s).some((id) => id === 'run' || id === 'praise'));
  }
});

test('用不上的不发：没帮手不出帮厨，灶台不到三级不出宴席，没大集不出鱼价，没菜园不出及时雨', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s = fresh(seed);
    s.day = 3; s.daily = G.newDaily(3); s.lots = 99;
    const shown = [];
    for (let i = 0; i < 11; i++) { shown.push(...C().offer(s)); s.cards.offer = []; }
    for (const id of ['crew', 'fine', 'master', 'dear', 'rain']) assert.ok(!shown.includes(id), id);
  }
  const s = rich(1, 99), shown = [];
  for (let i = 0; i < 13; i++) { shown.push(...C().offer(s)); s.cards.offer = []; }
  for (const id of ['crew', 'fine', 'master', 'dear', 'rain']) assert.ok(shown.includes(id), id);
});

test('头一回抽：摆的都是马上看得出好处的', () => {
  for (let seed = 1; seed <= 20; seed++) for (const id of C().offer(rich(seed))) assert.ok(C().FIRST.includes(id), id);
});

test('见过、抽过的记进册子', () => {
  const s = rich(2, 2), [a, b, c] = C().offer(s);
  assert.deepEqual([s.cards.seen[a], s.cards.seen[b]], [1, 1]);
  C().choose(s, a);
  assert.deepEqual([s.cards.seen[a], s.cards.seen[c]], [2, 1]);
  assert.deepEqual(C().album(s).filter((q) => q.seen).map((q) => q.id).sort(), [a, b, c].sort());
  assert.equal(C().album(s).length, 39);
  assert.deepEqual(C().album(s).filter((q) => q.drawn).map((q) => q.id), [a]);
});

// ---------- 管几天 ----------

test('管 2 天：今天、明天有效，后天一早没了；写明管到哪天', () => {
  const s = world(rich(1, 1, 10));
  assert.equal(C().lasts(s, 'praise'), '管 2 天，到第 11 天');
  draw(s, 'praise');
  assert.equal(s.cards.on.praise, 11);
  assert.equal(C().has(s, 'praise'), true);
  assert.equal(G.card(s), 'praise');
  assert.deepEqual(C().live(s), [{ id: 'praise', text: '管到明天' }]);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(C().has(s, 'praise'), true);
  assert.deepEqual(C().live(s), [{ id: 'praise', text: '今天最后一天' }]);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(C().has(s, 'praise'), false);
  assert.deepEqual(s.cards.on, {});
  assert.equal(G.card(s), '');
});

test('晚上八点以后抽的，从明天算起，今晚白送', () => {
  const s = rich(1, 1, 10);
  s.clock = 20.5;
  assert.equal(C().lasts(s, 'praise'), '管 2 天，到第 12 天');
  draw(s, 'praise');
  assert.equal(s.cards.on.praise, 12);
  assert.equal(C().has(s, 'praise'), true);
});

test('早市的签，过了上午抽也从明天算起', () => {
  const s = rich(1, 1, 10);
  s.clock = 9;
  assert.equal(draw(s, 'dawn').cards.on.dawn, 11);
  const t = rich(1, 1, 10);
  t.clock = 13;
  assert.equal(draw(t, 'dawn').cards.on.dawn, 12);
  assert.equal(t.daily.early, 0, '今天的午市已经开了');
});

test('几支签能一起管用；老存档当天抽的那支也还算数', () => {
  const s = rich(1, 3, 10);
  draw(s, 'praise'); draw(s, 'wind');
  assert.ok(C().has(s, 'praise') && C().has(s, 'wind'));
  assert.equal(C().live(s).length, 2);
  const old = rich(1, 0, 10);
  old.daily.plan = 'night';
  assert.equal(C().has(old, 'night'), true);
  assert.equal(G.card(old), 'night');
  assert.deepEqual(C().live(old).map((q) => q.id), ['night']);
  world(old); G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(C().has(old, 'night'), false);
});

test('日结界面上存的档，是第二天早上的样子；存档这件事不改眼前的状态', () => {
  const s = world(rich(1, 1, 10));
  draw(s, 'supper');
  s.cards.on.praise = 10;
  G.Sim.sleep();
  const snap = G.Sim.snapshot();
  assert.deepEqual([snap.day, snap.cards.on.praise, snap.cards.on.supper, snap.daily.late], [11, undefined, 11, 1]);
  assert.equal(s.cards.on.praise, 10);
});

// ---------- 来路 ----------

/** 一共挣了几支：进了签筒的，加上并进下一支的。 */
const total = (s) => s.lots + s.cards.more;
test('过节玩一回给一支，玩出头等再加一支；抽红包、放河灯人人一样，只给一支', () => {
  const s = world(rich(1, 0, 6)), got = () => total(s);
  G.bus.emit('fest:done', { id: 'solstice', grade: 0, first: true });
  assert.equal(got(), 1);
  G.bus.emit('fest:done', { id: 'solstice', grade: 2, first: true });
  assert.equal(got(), 3);
  G.bus.emit('fest:done', { id: 'solstice', grade: 2, first: false });
  assert.equal(got(), 3, '再玩一回只图个乐');
  G.bus.emit('fest:done', { id: 'newyear', grade: 2, first: true });
  assert.equal(got(), 4);
});

test('鱼宴得金匾、小馆升级、见识每做成 4 件，各给一支', () => {
  const s = world(rich(1, 0, 6)), got = () => total(s);
  G.bus.emit('feast:medal', { theme: 'carp', medal: 2, coins: 9 });
  assert.equal(got(), 0, '银匾没有');
  G.bus.emit('feast:medal', { theme: 'carp', medal: 3, coins: 9 });
  assert.equal(got(), 1);
  G.bus.emit('build:done', { id: 'restaurant', level: 4 });
  assert.equal(got(), 2);
  G.bus.emit('build:done', { id: 'stove', level: 4 });
  assert.equal(got(), 2, '别的楼没有');
  G.ERRANDS.slice(0, 9).forEach((e, i) => {
    s.quest.side[e.id] = 1;
    G.bus.emit('quest:done', { id: e.id, index: -1, reward: 1 });
    assert.equal(got(), 2 + Math.floor((i + 1) / 4), `做成 ${i + 1} 件`);
  });
  G.bus.emit('quest:done', { id: 'fish3', index: 0, reward: 1 });
  assert.equal(got(), 4, '主线不算');
});

test('挣来的签隔一天才进一支：不会天天都有；隔得太近的并进下一支，下回多摆一张，最多五张', () => {
  const s = world(rich(1, 0, 10)), log = record('lots:got', 'lots:more');
  C().earn(s, 3, '过节');
  assert.deepEqual([s.lots, s.cards.more], [1, 2]);
  assert.deepEqual(log.map((e) => e.evt), ['lots:got', 'lots:more', 'lots:more']);
  s.day++;
  C().earn(s, 1, '食单');
  assert.deepEqual([s.lots, s.cards.more], [1, 3], '昨天刚得过');
  s.day++;
  C().earn(s, 1, '见识');
  assert.deepEqual([s.lots, s.cards.more], [2, 3], '隔了一天，又进一支');
  const five = C().offer(s).slice();
  assert.deepEqual([five.length, new Set(five).size, s.cards.more], [5, 5, 1], '最多五张，多的留给再下一支');
  assert.equal(C().swap(s), true);
  assert.equal(C().offer(s).length, 5, '换一批也是五张');
  assert.ok(!C().offer(s).some((id) => five.includes(id)));
  C().choose(s, C().offer(s)[0]);
  assert.equal(C().offer(s).length, 4);
  C().choose(s, C().offer(s)[3]);
  assert.deepEqual([s.lots, s.cards.more], [0, 0]);
});

test('别处直接给的（新鲜事、猫带回来的）当场就有，不管上一支是哪天', () => {
  const s = world(rich(1, 0, 10));
  C().add(s, 1, '新鲜事'); C().add(s, 2, '猫');
  assert.deepEqual([s.lots, s.cards.more], [3, 0]);
  C().earn(s, 1, '过节');
  assert.deepEqual([s.lots, s.cards.more], [3, 1]);
});

test('头一支签：第 3 天对门开张那碗面底下压着，没赶上也给；在那以前手里没有', () => {
  const s = world(fresh()), log = record('lots:got'), had = [];
  s.tale.from = 1;                                            // 故事从第 1 天算起
  for (let i = 0; i < 4; i++) { had.push(s.lots); G.Sim.sleep(); G.Sim.nextDay(); }
  assert.deepEqual([had, s.lots], [[0, 0, 0, 1], 1], '第 3 天早上还没有，过了那天才有');
  assert.deepEqual(log.map((e) => e.p.why), ['对门开张']);
});

test('重开一局、读档以后，来路不会挂两遍', () => {
  const s = rich(1, 0, 6);
  world(s); world(s); world(s);
  G.bus.emit('build:done', { id: 'restaurant', level: 4 });
  assert.equal(total(s), 1);
});

test('老存档送 2 支；没玩过的空白档不受影响', () => {
  const old = rich(1, 0, 9);
  delete old.gate; delete old.lots; delete old.cards;
  const s = G.deserialize(JSON.stringify(old));
  assert.equal(s.lots, 2);
  assert.equal(C().offer(s).length, 3);
  const n = world(fresh());
  for (let i = 0; i < 40; i++) G.Sim.update(0.05);
  assert.ok(G.isBlank(n));
});

// ---------- 旧有的十三种 ----------

test('家常：一档菜卖贵三成；宴席：三档以上的菜卖贵三成', () => {
  const s = rich();
  Object.assign(s.buildings, { restaurant: 1 });
  draw(s, 'simple');
  assert.equal(G.menuPrice(s, 'grilled_fish'), 21);
  assert.equal(G.menuPrice(s, 'steamed_bass'), 70);
  const t = rich();
  Object.assign(t.buildings, { restaurant: 1 });
  draw(t, 'fine');
  assert.equal(G.menuPrice(t, 'grilled_fish'), 16);
  assert.equal(G.menuPrice(t, 'steamed_bass'), 91);
});

test('鱼信：一天多一趟鱼汛，每趟多八条', () => {
  const s = draw(world(rich(1, 1, 3), 7), 'run');
  assert.equal(G.Events.timetable(s).filter((x) => x.kind === 'run').length, 3);
  G.Events.startRun('river');
  assert.equal(G.Events.run.total, 36);
});

test('大物、大潮、丰收、灯会、好手气、夜市：和从前一样管用，几支一起也行', () => {
  const s = world(rich(1, 1, 3), 12);
  const big = G.Fishing.bigChance(s), crab = G.Fishing.targetCounts(12, s).crab, wood = G.Building.nodeYield(s), wide = G.Cooking.wokOpts(s).wide;
  s.inv.crucian = 30;
  const noon = G.Restaurant.arrivalRate(s, 12), night = G.Restaurant.arrivalRate(s, 18);
  for (const id of ['giant', 'tide', 'harvest', 'lamp', 'steady', 'night']) draw(s, id);
  near(G.Fishing.bigChance(s), big * 3);
  assert.equal(G.Fishing.targetCounts(12, s).crab, crab * 2);
  assert.equal(G.Building.nodeYield(s), wood * 2);
  near(G.Cooking.wokOpts(s).wide, wide + 0.5);
  near(G.Restaurant.arrivalRate(s, 12), noon);
  near(G.Restaurant.arrivalRate(s, 18), night * 1.7);
  s.glow = 0;
  G.Glow.add(s, 10);
  assert.equal(s.glow, 20);
});

// ---------- 新添的，每张一条 ----------

/** 端给一位旅客一份菜，返回他付的 { price, tip }。 */
function serveOne(s, id, more) {
  s.dishes[id] = (s.dishes[id] || 0) + 1;
  const c = G.Restaurant.spawn('traveler', { ask: id });
  Object.assign(c, { state: 'wait', order: id, want: id, patience: 40, patienceMax: 40 }, more);
  s.dishes[id]--;
  G.Glow.reset();
  G.Restaurant.deliver(G.player, c);
  const paid = c.paid;
  G.Restaurant.clear(s);
  return paid;
}

test('回头客：接下来 10 位付双倍，大胃王连吃几道算一位；付完就没了', () => {
  const s = world(rich()), price = G.menuPrice(s, 'steamed_bass');
  draw(s, 'back');
  assert.equal(C().lasts(s, 'back'), '用完为止');
  assert.deepEqual(C().live(s), [{ id: 'back', text: '还有 10 位' }]);
  for (let i = 0; i < 10; i++) assert.equal(serveOne(s, 'steamed_bass').price, price * 2, `第 ${i + 1} 位`);
  const plain = G.menuPrice(s, 'steamed_bass');      // 卖过 10 份了，第 11 份起有吃腻的折扣
  assert.ok(plain <= price);
  assert.equal(serveOne(s, 'steamed_bass').price, plain, '第 11 位照单子上的价付');
  assert.equal(C().has(s, 'back'), false);
  draw(s, 'back');
  s.dishes.steamed_bass = 1;
  const c = G.Restaurant.spawn('traveler', { ask: 'steamed_bass', mood: 'big' });
  for (let i = 0; i < 3; i++) { Object.assign(c, { state: 'wait', order: 'steamed_bass', patience: 40, patienceMax: 40 }); G.Restaurant.deliver(G.player, c); }
  assert.equal(s.cards.left.back, 9);
});

test('眉开眼笑：小费多一倍', () => {
  const s = world(rich()), a = serveOne(s, 'steamed_bass');
  const b = serveOne(draw(s, 'praise'), 'steamed_bass');
  assert.ok(Math.abs(b.tip - a.tip * 2) <= 1 && a.tip > 5, `${a.tip} → ${b.tip}`);
  assert.equal(b.price, a.price);
});

test('急火：慢煮快一半，掌勺一锅多下三份', () => {
  const s = world(rich()), batch = G.Cooking.batch(s);
  draw(s, 'blaze');
  assert.equal(G.Cooking.batch(s), batch + 3);
  s.inv.crucian = 9;
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  near(s.stove.slots[0].dur, G.RECIPES.grilled_fish.time / (G.stoveDef(s).speed * 1.5));
});

test('慢慢来：客人多等四成时间', () => {
  const wait = (card) => {
    const s = world(rich());
    if (card) draw(s, card);
    s.open = true;
    s.dishes.steamed_bass = 9;
    s.stats.served = 0;
    const c = G.Restaurant.spawn('traveler', { easy: true, ask: 'steamed_bass' });
    for (let i = 0; i < 2000 && c.state !== 'wait'; i++) G.Restaurant.update(0.05, G.Sim.ctx);
    return c.patienceMax;
  };
  near(wait('calm'), wait('') * 1.4);
});

test('脚底生风：走路快两成半', () => {
  const s = world(rich());
  G.Sim.update(0.05);
  const a = G.player.boost;
  draw(s, 'wind');
  G.Sim.update(0.05);
  near(G.player.boost, a * 1.25);
});

test('满堂彩、薄利多销、奇货可居：客人多四成；便宜一成半、多一半；贵四分之一、少一成半', () => {
  const get = (card) => { const s = world(rich()); s.inv.bass = s.inv.veg = 20; if (card) draw(s, card); return [G.Restaurant.arrivalRate(s, 12), G.menuPrice(s, 'steamed_bass')]; };
  const [rate, price] = get('');
  near(get('full')[0], rate * 1.4);
  assert.equal(get('full')[1], price);
  near(get('cheap')[0], rate * 1.5);
  assert.ok(Math.abs(get('cheap')[1] - price * 0.85) <= 1);
  near(get('rare')[0], rate * 0.85);
  assert.ok(Math.abs(get('rare')[1] - price * 1.25) <= 1);
});

test('神来之锅：接下来 6 锅，做成什么样都算完美', () => {
  const s = world(rich());
  s.inv.crucian = 99;
  draw(s, 'divine');
  for (let i = 0; i < 6; i++) assert.equal(G.Cooking.wok(s, 'grilled_fish', 1, 0).grade, 2, `第 ${i + 1} 锅`);
  assert.equal(G.Cooking.wok(s, 'grilled_fish', 1, 0).grade, 0);
  assert.equal(s.daily.perfect, 6);
});

test('货郎让利：什么都半价；老主顾再便宜一半', () => {
  const s = draw(rich(), 'sale');
  assert.deepEqual(['veg', 'spice', 'wood', 'stone'].map((it) => G.Building.price(s, it)), [3, 4, 2, 3]);
  s.perks.bargain = 1;
  assert.deepEqual(['veg', 'spice', 'wood', 'stone'].map((it) => G.Building.price(s, it)), [2, 3, 2, 2]);
});

test('再便宜也不能从货郎那儿买了去收货摊赚差价', () => {
  const s = draw(draw(rich(), 'sale'), 'dear');
  s.perks.bargain = 1;
  assert.deepEqual(Object.keys(G.SHOP).filter((it) => G.Building.price(s, it) < G.Bazaar.hot(it)), [], '从货郎那儿买');
  assert.deepEqual(Object.keys(G.FISH).filter((it) => G.Bazaar.dealPrice(it) <= G.Bazaar.price(s, it)), [], '从鲜货摊买');
});

test('吉日动土：工期减半；讲价：下一处便宜四分之一，开工就用掉', () => {
  const s = world(rich());
  Object.assign(s, { coins: 1e6, wood: 999, stone: 999 });
  const full = G.BUILDINGS.storage.levels[1];
  draw(s, 'ground');
  assert.deepEqual([G.Building.nextCost(s, 'storage').hours, G.Building.nextCost(s, 'storage').coins], [full.hours / 2, full.coins]);
  draw(s, 'timber');
  const c = G.Building.nextCost(s, 'storage');
  assert.deepEqual([c.coins, c.wood, c.stone], [full.coins, full.wood, full.stone].map((n) => Math.ceil(n * 0.75)));
  assert.equal(G.Building.start(s, 'storage'), true);
  assert.equal(s.coins, 1e6 - c.coins);
  near(G.Building.sites(s)[0].hoursTotal, full.hours / 2);
  assert.equal(C().has(s, 'timber'), false, '用掉了');
  assert.equal(G.Building.nextCost(s, 'garden').coins, G.BUILDINGS.garden.levels[3].coins);
  assert.equal(full.coins, G.BUILDINGS.storage.levels[1].coins, '价目表没被改');
});

test('天上掉馅饼：当场一箱料，跟着灶台走，鱼篓满了也装得下；今天的节气料也有', () => {
  for (let stove = 1; stove <= 5; stove++) {
    const s = rich(1, 1, 6);
    s.tale.from = 1;
    s.buildings.stove = stove;
    s.inv = { crucian: 999 };
    const log = record('card:chosen');
    draw(s, 'pie');
    const got = log[0].p.got;
    assert.ok(Object.keys(got).length >= 4, JSON.stringify(got));
    for (const it of Object.keys(got)) assert.equal(s.inv[it] - (it === 'crucian' ? 999 : 0), got[it], it);
    assert.ok(got.lamb > 0 && got.radish > 0, '冬至的羊肉、萝卜');
    const cook = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id) && Object.keys(G.RECIPES[id].needs).every((it) => got[it] || it === 'crucian'));
    assert.ok(cook.length >= 3, `灶台 ${stove} 级，光靠这箱料能做 ${cook.join()}`);
    G.bus.clear();
  }
});

test('满笼：鱼笼和机器快一倍', () => {
  const s = world(rich()), every = G.Trap.every(s);
  s.buildings.lumber = 1;
  const work = () => { s.auto.box.lumber = {}; for (let i = 0; i < 40; i++) G.Auto.update(G.SEC_PER_HOUR / 40, s); return G.Auto.count(s, 'lumber'); };
  const a = work();
  draw(s, 'cage');
  near(G.Trap.every(s), every / 2);
  assert.ok(Math.abs(work() - a * 2) <= 1 && a > 1, `${a}`);
});

test('灯油：渔火立刻攒满', () => {
  const s = world(rich()), log = record('glow:full');
  s.glow = 12;
  draw(s, 'lampoil');
  assert.equal(s.glow, 100);
  assert.equal(log.length, 1);
});

test('财神到：饭钱多一成半', () => {
  const s = world(rich()), a = serveOne(s, 'steamed_bass');
  const b = serveOne(draw(s, 'fortune'), 'steamed_bass');
  assert.equal(b.price, Math.round(a.price * 1.15));
});

test('名师：教帮手练手艺半价', () => {
  const s = rich(), r = s.residents[0], full = G.Residents.trainCost(r, s);
  draw(s, 'master');
  assert.equal(G.Residents.trainCost(r, s), Math.ceil(full / 2));
  s.coins = full;
  assert.equal(G.Residents.train(s, 1), true);
  assert.equal(s.coins, full - Math.ceil(full / 2));
});

test('鱼价涨：收货摊收鱼全按急收的价，卖多少条都行；别的照旧', () => {
  const s = world(rich()), fish = Object.keys(G.FISH).find((id) => id !== 'trout' && !G.Bazaar.wants(s).includes(id));
  Object.assign(s.inv, { [fish]: 200, veg: 40 });
  const veg = G.Bazaar.quote(s, 'veg', 40);
  assert.equal(G.Bazaar.price(s, fish), G.Bazaar.plain(fish));
  draw(s, 'dear');
  assert.equal(G.Bazaar.price(s, fish), G.Bazaar.hot(fish));
  assert.ok(G.Bazaar.hot(fish) > G.Bazaar.plain(fish) * 1.4);
  assert.equal(G.Bazaar.quote(s, 'veg', 40), veg);
  assert.equal(G.Bazaar.sell(s, fish, 200).coins, 200 * G.Bazaar.hot(fish));
});

test('及时雨：熟了的菜先收回来，地里再长一茬，捡过的时令料也重新长', () => {
  const s = world(rich());
  s.garden.ripe = true;
  s.daily.picked = { 0: 1, 1: 1 };
  s.inv.veg = 0;
  draw(s, 'rain');
  assert.equal(s.inv.veg, G.BUILDINGS.garden.yield[2]);
  assert.equal(s.garden.ripe, true);
  assert.deepEqual(s.daily.picked, {});
});

test('一锅多出：掌勺每锅多得一份料的菜', () => {
  const s = world(rich());
  Object.assign(s.inv, { crucian: 30, shrimp: 30 });
  assert.equal(G.Cooking.wok(s, 'grilled_fish', 2, 1).extra, 0);
  draw(s, 'more');
  assert.equal(G.Cooking.wok(s, 'grilled_fish', 2, 1).extra, 1);
  assert.equal(G.Cooking.wok(s, 'big_soup', 2, 1).extra, 3, '一份料出三碗的，就是三碗');
});

test('早市、夜宵：午市早开一小时、晚市晚收一小时，第二天也是', () => {
  const s = world(rich(1, 1, 10), 7), hours = () => G.Hours.of(s).map((m) => [m.from, m.to]);
  assert.deepEqual(hours(), [[11, 14], [17, 22]]);
  draw(s, 'dawn'); draw(s, 'supper');
  assert.deepEqual(hours(), [[10, 14], [17, 23]], '抽到当天就照新的钟点');
  s.clock = 10.2;
  assert.ok(G.Hours.canOpen(s));
  G.Sim.sleep(); G.Sim.nextDay();
  assert.deepEqual(hours(), [[10, 14], [17, 23]]);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.deepEqual(hours(), [[11, 14], [17, 22]]);
});

test('独沽一味：抽的时候菜单上最贵的那道，卖贵六成；过了季就换一道', () => {
  const s = rich(1, 1, 8);
  s.buildings.stove = 2;
  s.tale.from = 1;
  const menu = G.Orders.menu(s), top = menu.slice().sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a))[0], price = G.menuPrice(s, top);
  const plain = menu.find((id) => id !== top), was = G.menuPrice(s, plain);
  draw(s, 'only');
  assert.equal(s.cards.only, top);
  assert.equal(top, 'winter_pot');
  assert.ok(Math.abs(G.menuPrice(s, top) - price * 1.6) <= 1);
  assert.equal(G.menuPrice(s, plain), was);
  s.day = 9; s.daily = G.newDaily(9);
  C().morning(s);
  assert.ok(s.cards.only && s.cards.only !== 'winter_pot' && G.Orders.menu(s).includes(s.cards.only));
});

test('开窍：手艺涨得快一倍', () => {
  const s = rich();
  assert.deepEqual([0, 1, 2].map((g) => G.Craft.practice(s, 'grilled_fish', g).gain), [1, 2, 3]);
  draw(s, 'wit');
  assert.deepEqual([0, 1, 2].map((g) => G.Craft.practice(s, 'carp_soup', g).gain), [2, 4, 6]);
});

test('十里飘香：口碑涨得快一倍，掉还是照常掉', () => {
  const s = rich();
  s.rep = 40;
  draw(s, 'scent');
  G.addRep(s, 1);
  assert.equal(s.rep, 42);
  G.addRep(s, -1);
  assert.equal(s.rep, 41);
});

test('大吉：另外两支签一起生效，写进册子', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = world(rich(seed)), log = record('card:chosen');
    draw(s, 'luck');
    const two = log[0].p.with;
    assert.equal(two.length, 2);
    assert.ok(!two.includes('luck') && two[0] !== two[1]);
    for (const id of two) {
      assert.equal(s.cards.seen[id], 2);
      if (!G.CARDS[id].now) assert.ok(C().has(s, id), id);
    }
  }
});

// ---------- 往后还能从哪儿得 ----------

test('签从哪来：一条一条写明还差多少；今天有节先说今天的', () => {
  const s = fresh(3);
  s.tale.from = 1;
  s.day = 4;
  s.buildings.restaurant = 2;
  const by = () => Object.fromEntries(C().ways(s).map((w) => [w.id, w.text]));
  assert.deepEqual(by(), { fest: '冬至，还有 2 天', feast: '第 5 天开宴，要得金匾', term: '再盖 4 个戳', errand: '再做成 4 件', build: '升到 3 级' });
  assert.equal(C().ways(s).find((w) => w.id === 'fest').fest, 'solstice', '哪个节，画图标用');
  s.terms.tofu_pot = 4;
  s.quest.side = { [G.ERRANDS[0].id]: 1, [G.ERRANDS[1].id]: 2 };
  assert.deepEqual([by().term, by().errand], ['再盖 3 个戳', '再做成 2 件']);
  s.day = 6;
  s.daily = G.newDaily(6);
  assert.equal(by().fest, '今天就是冬至');
  s.daily.fest = Object.assign(s.daily.fest, { id: 'solstice' });
  assert.equal(by().fest, '除夕，还有 2 天', '玩过了就说下一个');
});

test('签从哪来：做到头的不再列', () => {
  const s = fresh(3);
  s.tale.from = 1;
  for (const id of G.Terms.list) s.terms[id] = 1;
  s.buildings.restaurant = G.BUILDINGS.restaurant.max;
  const whole = G.ERRANDS.length - (G.ERRANDS.length % 4);
  G.ERRANDS.slice(0, whole).forEach((e) => { s.quest.side[e.id] = 2; });
  assert.deepEqual(C().ways(s).map((w) => w.id), ['fest', 'feast'], '剩下的见识凑不满四件，也不列');
  s.tale.from = 0;
  assert.deepEqual(C().ways(s).map((w) => w.id), ['feast'], '日子还没起头，没有节');
});
