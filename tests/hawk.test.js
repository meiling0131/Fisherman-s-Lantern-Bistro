'use strict';
// 花钱叫铁蛋敲锣：一个钟头里吆喝来一大群人，围在门前买了就走。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, schooled } = require('./helpers');

const H = G.Hawk, STEP = 1 / 20;
/** 第 day 天 clock 点，几级小馆，门开着，她站在店门口；菜单上的菜各备 stock 份，料一样没有。 */
function shop(level, more, stock = 0, day = 36, clock = 11.5) {
  const s = schooled(fresh(7));
  Object.assign(s.buildings, { restaurant: level, stove: Math.min(5, level), workshop: 3, storage: 4, pier: 2 });
  Object.assign(s, { day, clock, coins: 50000, daily: G.newDaily(day) });
  s.stats.served = 80; s.flags.wished = true; s.daily.boat.gone = true;
  Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1 });
  Object.assign(s, more);
  s.menu.off.big_soup = 1;                                      // 老汤锅自己会熬，掺在里头数不清
  for (const id of G.Orders.menu(s)) if (stock && G.serves(id) === 1) s.dishes[id] = stock;
  G.Sim.init(s);
  G.Tale.due = () => false; G.Tale.visitor = G.Side.visitor = () => null; G.Side.due = () => '';
  G.Actor.place(G.player, 23, 18);
  s.clock = clock;
  G.Restaurant.setOpen(s, true);
  return s;
}
/** 今天是鱼宴的一局。 */
const feast = (level, theme, clock = 11.5) => shop(level, { feast: { day: 37, theme } }, 0, 37, clock);
const run = (secs, each) => { for (let t = 0; t < secs; t += STEP) { G.Sim.tick(STEP, true); if (each) each(t); } };
const plates = (s) => G.sum(s.dishes) - (s.dishes.big_soup || 0);      // 老汤锅自己熬的不算
const quiet = () => { G.Restaurant.arrivalRate = () => 0; };
const rate = G.Restaurant.arrivalRate;
test.afterEach(() => { G.Restaurant.arrivalRate = rate; });

test('3 级小馆起才叫得动，越大越贵，来「3×桌数」位', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((lv) => H.fee(shop(lv))), [0, 0, 1800, 3200, 6000, 8000]);
  assert.deepEqual([3, 4, 5, 6].map((lv) => H.crowd(shop(lv))), [15, 18, 24, 30]);
  assert.match(H.why(shop(2)), /3 级/);
  assert.equal(H.why(shop(3)), '');
});

test('敲不了的时候说得出为什么：没开门、快收摊、人不在、钱不够、还没到日子', () => {
  let s = shop(4);
  s.open = false; assert.match(H.why(s), /开门|营业/);
  s = shop(4, {}, 0, 36, 13.6); assert.match(H.why(s), /收摊/, '离收摊不到半个钟头');
  s = shop(4, {}, 0, 36, 13.45); assert.equal(H.why(s), '');
  s = shop(4); s.coins = H.fee(s) - 1; assert.match(H.why(s), /金币/);
  s = shop(4); G.Home.inside = true; assert.match(H.why(s), /门/); G.Home.inside = false;
  s = shop(4); G.Tale.night = { stage: 'boat' }; assert.ok(H.why(s)); G.Tale.night = null;
  s = shop(4); s.hawk.last = 30; assert.match(H.why(s), /第 45 天/);
  s.day = 45; s.daily = G.newDaily(45); assert.equal(H.why(s), '');
});

test('今天是铁蛋自己的事，他走不开；只是陪着别人来的，喊一声就过来', () => {
  const s = shop(4), who = (key) => ({ key, name: G.DayLore.CAST[key].name, a: G.Actor.create('day', 640, 360), mates: [] });
  G.Days.folk = who('tiedan');
  assert.match(H.why(s), /铁蛋手上有事/);
  G.Days.folk = Object.assign(who('doubao'), { mates: [who('tiedan')] });
  assert.equal(H.why(s), '');
  G.Days.folk = null;
});

test('敲一回：收一回钱，不算营业收入；半个月以后才能再敲', () => {
  const s = shop(6), log = record('hawk:start');
  assert.equal(H.strike(s), true);
  assert.equal(s.coins, 50000 - H.fee(s));
  assert.equal(s.stats.earnedToday, 0);
  assert.deepEqual([s.hawk.last, s.hawk.n, s.hawk.size, s.hawk.left], [36, 1, 30, 30]);
  assert.equal(log.length, 1);
  assert.equal(H.strike(s), false, '正敲着，不能再敲');
  assert.equal(s.coins, 50000 - H.fee(s));
  assert.match(H.why(s), /正敲着/);
});

test('一个钟头里前密后疏地来，头几秒就看得见人，从两头来', () => {
  quiet();
  const s = shop(6); H.strike(s);
  const came = [], sides = new Set();
  run(G.SEC_PER_HOUR, (t) => { if (H.folk.length > (came.at(-1) || [0, 0])[1]) came.push([t, H.folk.length]); for (const c of H.folk) sides.add(c.end); });
  assert.ok(came[0][0] < 1, '一敲就有人来');
  const by = (t) => Math.max(...came.filter((c) => c[0] <= t).map((c) => c[1]));
  assert.ok(by(5) >= 9, `五秒里来了 ${by(5)} 位`);
  assert.ok(by(11) >= 15, `三分之一的工夫来了 ${by(11)} 位`);
  assert.equal(by(33), 30, '一位不少');
  assert.equal(sides.size, 2);
});

test('台上有菜：拿了付菜价就走，不给小费；算进当天的卖数、收入、接待', () => {
  quiet();
  const s = shop(6, {}, 3), had = plates(s), log = record('hawk:sold', 'hawk:end'), rep = s.rep;
  H.strike(s);
  const purse = s.coins;
  run(60);
  const sold = log.filter((e) => e.evt === 'hawk:sold'), end = log.find((e) => e.evt === 'hawk:end').p;
  assert.equal(sold.length, 30);
  assert.equal(plates(s), had - 30);
  assert.equal(G.sum(s.daily.sales), 30);
  assert.equal(G.sum(s.daily.sold), 30);
  assert.equal(s.stats.servedToday, 30);
  assert.equal(s.coins - purse, sold.reduce((n, e) => n + e.p.amount, 0));
  assert.equal(s.stats.earnedToday, s.coins - purse);
  assert.equal(s.stats.tipsToday, 0);
  assert.deepEqual([end.came, end.sold, end.coins], [30, 30, s.stats.earnedToday]);
  assert.ok(s.rep > rep && s.rep <= rep + 3, '口碑添一点点');
  assert.equal(s.hawk.left, 0);
  assert.equal(H.folk.length, 0, '人都散了');
});

test('一秒来钟递出去一份：看得见一群人围着，不是来一位走一位', () => {
  quiet();
  shop(6, {}, 3); H.strike(G.state);
  let most = 0;
  run(33, () => { most = Math.max(most, H.folk.filter((c) => c.st === 'wait').length); });
  assert.ok(most >= 8 && most <= 22, `最多时候围着 ${most} 位`);
});

test('不占桌、不排队，站的地方不挡门、不压着排队的位子，都走得到', () => {
  quiet();
  shop(6); H.strike(G.state);
  const { door, queue } = G.map.restaurant, shut = new Set([...door, ...queue, ...door.map((d) => ({ x: d.x, y: d.y + 1 }))].map((t) => t.x + ',' + t.y)), stood = new Map();
  run(30, () => {
    assert.equal(G.customers.length, 0);
    for (const c of H.folk) if (c.st === 'wait') {
      const x = Math.floor(c.a.x / 16), y = Math.floor(c.a.y / 16);
      assert.ok(!shut.has(x + ',' + y), `站在了 ${x},${y}`);
      assert.ok(G.Map.walkable(G.map, x, y), `${x},${y} 站不得`);
      stood.set(c.id, x + ',' + y);
    }
  });
  assert.equal(new Set(stood.values()).size, stood.size, '一人一个地方');
  assert.equal(stood.size, 30);
});

test('锣摆在门右边，跟前没人挤着；右边站着街坊，就摆左边', () => {
  quiet();
  const s = shop(6);
  H.strike(s);
  assert.deepEqual(H.post, { x: 27, y: 21 });
  run(20);
  assert.ok(H.folk.length > 9 && !H.folk.some((c) => [27, 28].includes(c.spot.x) && [21, 22].includes(c.spot.y)));
  const q = shop(6);
  G.Days.folk = { name: '云姐', a: G.Actor.create('day', 27 * 16 + 8, 22 * 16 + 8), mates: [] };
  H.strike(q);
  G.Days.folk = null;
  assert.deepEqual(H.post, { x: 19, y: 21 });
});

test('人多了她穿得过去：走到人跟前，人往边上让一让，过去了再站回来', () => {
  quiet();
  shop(6); H.strike(G.state);
  run(12);
  const c = H.folk.find((q) => q.st === 'wait'), at = { x: c.a.x, y: c.a.y };
  G.Actor.stop(G.player); G.player.x = at.x + 2; G.player.y = at.y;
  run(0.6);
  assert.ok(G.dist(c.a.x, c.a.y, G.player.x, G.player.y) > 6, '让开了');
  G.Actor.place(G.player, 23, 18);
  run(1);
  assert.ok(G.dist(c.a.x, c.a.y, at.x, at.y) < 1.5, '站回来了');
});

test('没菜就等，锣歇了再等二十秒还没有就走：不扣口碑，也不算怠慢', () => {
  quiet();
  const s = shop(4), log = record('hawk:gone', 'hawk:end'), { rep } = s;
  H.strike(s);
  run(G.SEC_PER_HOUR + 19);
  assert.equal(log.length, 0, '还等着');
  assert.equal(H.folk.length, 18);
  run(30);
  assert.equal(log.filter((e) => e.evt === 'hawk:gone').length, 18);
  assert.deepEqual([s.rep, s.stats.lostToday, s.stats.servedToday, s.hawk.left, H.folk.length], [rep, 0, 0, 0, 0]);
});

test('菜一出锅，先来的先拿', () => {
  quiet();
  const s = shop(4), log = record('hawk:sold');
  H.strike(s);
  run(12);
  const first = H.folk.slice(0, 3).map((c) => c.id);
  s.dishes.steamed_bass = 3;
  run(6);
  assert.deepEqual(log.map((e) => e.p.who.id), first);
});

test('坐着的先吃：剩下的菜和料只够店里的人，外头的就等着', () => {
  quiet();
  const s = shop(6), log = record('hawk:sold');
  for (let i = 0; i < 4; i++) G.Restaurant.spawn('traveler', { from: { x: 23, y: 19 }, ask: 'steamed_bass' });
  s.dishes = { steamed_bass: 4 };
  H.strike(s);
  run(1.5);
  assert.equal(log.length, 0, '四位还没点上，四份都是他们的');
  run(12);
  assert.equal(log.length, 0);
  assert.equal(G.customers.filter((c) => c.order === 'steamed_bass').length, 4);
  s.dishes.steamed_bass = 2;
  run(5);
  assert.equal(log.length, 2, '多出来的才归外头');
});

test('敲不敲锣，坐着的一样吃得上：厨师先做单子，再给外头的做', () => {
  const play = (gong) => {
    const s = shop(6, {}, 2); s.inv = { bass: 60, veg: 120, carp: 60, spice: 90, crab: 60, squid: 40, rice: 60, bream: 40 };
    s.residents = [{ id: 1, name: '阿木', look: 1, house: 'house1', job: 'chef' }, { id: 2, name: '小栗', look: 2, house: 'house1', job: 'waiter' }, { id: 3, name: '秋生', look: 3, house: 'house1', job: 'waiter' }]; s.nextResidentId = 4;
    s.buildings.house1 = 3; G.Residents.sync(s); G.Residents.init(G.map, s);
    if (gong) H.strike(s);
    run(75);
    return s.stats;
  };
  const off = play(false), on = play(true);
  assert.ok(on.lostToday <= off.lostToday, `敲锣走了 ${on.lostToday} 位，不敲走 ${off.lostToday} 位`);
  assert.ok(on.servedToday >= off.servedToday + 26, `${on.servedToday} 位对 ${off.servedToday} 位`);
});

test('厨师接着做的，补得上外头要的；店里有客人的时候给他们留一眼灶', () => {
  quiet();
  const s = feast(6, 'river'); s.inv = { bass: 40, veg: 90, catfish: 40, spice: 30, carp: 40 };
  H.strike(s);
  run(4);
  const id = G.Residents.chefCook(s);
  assert.ok(G.Feast.hot(s, id), `鱼宴当天该接着做主题菜，做的却是 ${id}`);
  for (let i = 0; i < 9; i++) G.Residents.chefCook(s);
  assert.equal(G.Cooking.pending(s), G.stoveDef(s).slots, '店里没人，灶眼都用上');
  const q = feast(6, 'river'); q.inv = { bass: 40, veg: 90 };
  q.menu.off = Object.fromEntries(G.RECIPE_ORDER.filter((x) => x !== 'steamed_bass').map((x) => [x, 1]));
  q.dishes.steamed_bass = 0; H.strike(q); run(3);
  G.Restaurant.spawn('traveler', { from: { x: 23, y: 19 } });
  const ids = []; for (let i = 0; i < 9; i++) ids.push(H.dish(q, G.Orders.plan(q), () => 9) && G.Cooking.enqueue(q, 'steamed_bass', 1));
  assert.equal(G.Cooking.pending(q), G.stoveDef(q).slots - 1);
  const e = feast(6, 'river'); e.inv = { bass: 90, veg: 90 }; H.strike(e); run(1);
  const next = () => H.dish(e, G.Orders.plan(e), () => 9);
  e.dishes.steamed_bass = e.hawk.left - 1; assert.ok(next(), '还差一份，接着做');
  e.dishes.steamed_bass++; assert.equal(next(), '', '台上够外头的人拿了，就停');
});

test('鱼宴当天只要主题菜，算进匾里；别的菜堆着也不要', () => {
  quiet();
  const s = feast(6, 'shrimp'), log = record('hawk:sold', 'feast:medal');
  s.dishes = { tuna_bowl: 40, salt_shrimp: 32 };
  H.strike(s);
  run(60);
  const sold = log.filter((e) => e.evt === 'hawk:sold');
  assert.equal(sold.length, 30);
  for (const e of sold) assert.ok(G.Feast.hot(s, e.p.id), e.p.id);
  assert.equal(s.dishes.tuna_bowl, 40);
  assert.equal(G.Feast.today(s).sold, 30);
  assert.deepEqual(log.filter((e) => e.evt === 'feast:medal').map((e) => e.p.medal), [1, 2]);
});

test('平常日子要存得多的，里头先要贵的；菜单上撤下的、一锅出好几份的不先要；明后天鱼宴要用的留着', () => {
  quiet();
  const s = shop(4), log = record('hawk:sold');
  s.dishes = { steamed_bass: 12, tuna_bowl: 3, braised_carp: 9, big_soup: 40, spicy_crab: 20 };
  s.menu.off = { spicy_crab: 1 };                               // 大锅鱼汤放回菜单上
  H.strike(s);
  run(60);
  const ids = log.map((e) => e.p.id);
  assert.deepEqual(ids.slice(0, 3), ['steamed_bass', 'steamed_bass', 'steamed_bass']);
  assert.ok(!ids.includes('spicy_crab'));
  assert.ok(!ids.includes('big_soup'), '别的还有，不拿大锅菜');
  const p = shop(4), order = record('hawk:sold');
  p.dishes = { tuna_bowl: 6, braised_carp: 20 };
  H.strike(p);
  run(12);
  assert.deepEqual(order.slice(0, 5).map((e) => e.p.id), ['tuna_bowl', 'tuna_bowl', 'tuna_bowl', 'braised_carp', 'braised_carp'], '贵的够四份才先要，总留几份给坐着的');
  const q = shop(4, { feast: { day: 37, theme: 'shell' } }), more = record('hawk:sold');
  q.dishes = { spicy_crab: 30, steamed_bass: 6 };
  H.strike(q);
  run(60);
  assert.deepEqual([...new Set(more.map((e) => e.p.id))], ['steamed_bass'], '明天蟹贝宴，螃蟹给明天留着');
});

test('订桌那几份不动', () => {
  quiet();
  const s = shop(4), log = record('hawk:sold');
  s.daily.book = Object.assign(s.daily.book, { list: [{ who: '阿婆', line: '', at: 18, n: 3, dish: 'steamed_bass', coins: 50, wood: 0, stone: 0 }], pick: 0, left: 3, state: '' });
  s.dishes = { steamed_bass: 5 };
  H.strike(s);
  run(20);
  assert.equal(log.length, 2);
  assert.equal(s.dishes.steamed_bass, 3);
});

test('大主顾说定了的那几份不动：头天说定就留着，多出来的才卖；厨师也不把它当成外头的', () => {
  quiet();
  const id = 'steamed_bass', order = (day, got) => ({ day, who: 0, item: id, n: 12, price: 100, got, paid: 0, said: 1 });
  for (const [day, got, stock, sold] of [[37, 0, 12, 0], [36, 0, 15, 3], [36, 5, 12, 5]]) {
    const s = shop(6);
    s.bazaar.big = order(day, got); s.dishes[id] = stock;
    H.strike(s);
    assert.equal(H.stock(s).have, sold, '问话里报的也是拿得走的');
    run(60);
    assert.deepEqual([s.hawk.sold, s.dishes[id]], [sold, stock - sold], `第 ${day} 天来取，给过 ${got} 份，台上 ${stock} 份`);
  }
  const s = shop(6);
  s.bazaar.big = order(36, 0); s.dishes[id] = 12;
  H.strike(s);
  s.hawk.left = 10;
  const next = () => H.dish(s, G.Orders.plan(s), () => 9);
  assert.ok(next(), '台上那十二份是大主顾的，外头十位的还得做');
  s.dishes[id] = 22;
  assert.equal(next(), '');
});

test('大主顾那几份还没做出来的，料也给他留着：问话里不算进去，厨师替外头做的时候不碰，替他做的时候照用', () => {
  quiet();
  const id = 'steamed_bass', { needs } = G.RECIPES[id];
  const s = shop(6);
  s.residents = [{ id: 1, name: '阿木', look: 1, house: 'house1', job: 'chef' }]; s.nextResidentId = 2; s.buildings.house1 = 2;
  G.Residents.sync(s); G.Residents.init(G.map, s);
  s.bazaar.big = { day: 36, who: 0, item: id, n: 12, price: 100, got: 2, paid: 200, said: 1 };
  s.dishes[id] = 4;                                             // 还差六份
  s.inv = Object.fromEntries(Object.entries(needs).map(([it, k]) => [it, k * 6]));
  assert.deepEqual(H.stock(s), { have: 0, make: 0 });
  H.strike(s);
  assert.equal(H.dish(s, G.Orders.plan(s), () => 9) === id, false, '他那份还没备够，做出来也轮不到外头');
  for (let i = 1; i < 7; i++) {
    assert.equal(G.Residents.chefCook(s), id, `替大主顾做第 ${i} 份`);
    s.stove.queue = []; s.stove.slots.fill(null); s.dishes[id]++;
  }
  assert.equal(G.Residents.chefCook(s), null, '料一份不多，做够了就停');
  // 别的菜也用得着他那份里的配菜：先尽他的
  const it = Object.keys(needs).find((q) => !G.FISH[q]), other = G.Orders.menu(s).find((q) => q !== id && G.serves(q) === 1 && G.Craft.taught(s, q) && G.RECIPES[q].needs[it]);
  s.dishes[id] = 4;
  s.inv = Object.assign(Object.fromEntries(Object.keys(G.RECIPES[other].needs).map((q) => [q, 40])), Object.fromEntries(Object.entries(needs).map(([q, k]) => [q, k * 6])));
  assert.equal(G.Residents.chefCook(s), id, `${other} 也要 ${it}，可那是大主顾的`);
  s.stove.queue = []; s.stove.slots.fill(null); s.dishes[id] = 4;
  s.inv = Object.fromEntries(Object.entries(needs).map(([q, k]) => [q, k * 8]));
  assert.deepEqual(H.stock(s), { have: 0, make: 2 }, '多出来的两份才是外头的');
});

test('敲着锣就睡了、天黑了：人散，还没露面的按人头退钱，不多收', () => {
  quiet();
  const s = shop(6, {}, 2);
  H.strike(s);
  run(6);
  const shown = 30 - (s.hawk.left - H.folk.filter((c) => c.st !== 'leave').length), { coins } = s, log = record('hawk:end');
  assert.ok(shown > 5 && shown < 30);
  H.clear(s);
  const back = Math.round((8000 * (30 - shown)) / 30);
  assert.equal(s.coins, coins + back);
  assert.equal(log[0].p.back, back);
  assert.deepEqual([s.hawk.left, s.hawk.t, H.folk.length], [0, 0, 0]);
  H.clear(s);
  assert.equal(s.coins, coins + back, '不退两回');
});

test('真睡下了，日结里有这一笔', () => {
  quiet();
  const s = shop(6, {}, 3);
  H.strike(s);
  run(60);
  const sum = G.Sim.sleep();
  assert.deepEqual([sum.hawk.came, sum.hawk.sold, sum.hawk.fee], [30, 30, 8000]);
  assert.ok(sum.hawk.coins > 0);
  G.Sim.nextDay();
  G.Restaurant.setOpen(s, true);
  assert.equal(H.today(s), null);
});

test('存档里没有人，只有数；正营业时读回来，没拿到的接着来，钱不再收', () => {
  quiet();
  const s = shop(6, {}, 3);
  H.strike(s);
  run(8);
  const { sold, coins } = s.hawk, snap = G.Sim.snapshot(), text = JSON.stringify(snap.hawk);
  assert.ok(sold > 3 && text.length < 160, text);
  assert.equal(G.sum(snap.dishes), G.sum(s.dishes), '台上的一份没少');
  const back = G.deserialize(G.serialize(snap));
  G.Sim.init(back);
  G.Actor.place(G.player, 23, 18);
  assert.deepEqual([back.hawk.sold, back.hawk.coins, back.hawk.left], [sold, coins, 30 - sold]);
  const purse = back.coins;
  run(60);
  assert.equal(back.hawk.sold, 30);
  assert.equal(back.hawk.left, 0);
  assert.equal(back.coins - purse, back.hawk.coins - coins, '只有卖菜的钱，没再收敲锣的钱');
});

test('过了钟点、过了夜才读回来：接不上了，还没露面的按人头退钱；来过没买着的不退', () => {
  quiet();
  const s = shop(6);
  H.strike(s);
  run(8);
  const { came } = s.hawk, text = G.serialize(G.Sim.snapshot()), purse = s.coins + Math.round((8000 * (30 - came)) / 30);
  const back = (move) => { const z = G.deserialize(text); move(z); G.Sim.init(z); return z; };
  assert.ok(came > 5 && came < 30 && s.hawk.left === 30, `露面 ${came} 位，一份没卖`);
  for (const move of [(q) => { q.clock = 15; }, (q) => { q.day++; q.daily = G.newDaily(q.day); q.clock = 11.5; }]) {
    const z = back(move);
    assert.deepEqual([z.hawk.left, z.coins, z.hawk.last], [0, purse, 36], '敲过了就是敲过了');
    run(1);
    assert.equal(H.folk.length, 0);
  }
  // 半道上关了再开，来过的不会又成了没来过的
  const z = back(() => {});
  run(1);
  assert.deepEqual([z.hawk.came, H.folk.length > 0], [came, true], '等着的那几位又跑来一趟，不重数');
  H.clear(z);
  assert.equal(z.coins, purse);
});

test('敲着锣收了市，三十位都来过、一份没卖着：再开页面，一个子儿不退，也不能马上再敲', () => {
  quiet();
  const s = shop(6);
  H.strike(s);
  run(60, () => { s.clock = Math.min(s.clock, 13.95); });
  s.hawk.left = 30; s.clock = 14.02;                            // 收市那一刻还围着
  assert.equal(s.hawk.came, 30);
  const z = G.deserialize(G.serialize(s));
  G.Sim.init(z);
  assert.deepEqual([z.coins, z.hawk.left, z.hawk.last, z.hawk.n], [s.coins, 0, 36, 1]);
});

test('新开的一局、老存档，这一栏一样；坏的收拾干净；空白档还是空白档', () => {
  const n = G.newState(), old = JSON.parse(G.serialize(n));
  delete old.hawk;
  assert.deepEqual(G.deserialize(JSON.stringify(old)).hawk, n.hawk);
  assert.equal(G.isBlank(G.deserialize(JSON.stringify(old))), true);
  for (const bad of [null, 7, [], { last: 'x', n: -3, left: 1e9, size: 2.5, fee: null }, { last: 3, n: 1, size: 30, left: 31, sold: -1, coins: 'a', t: 1e9 }, { last: 999 }, { last: 1, n: 1, size: 30, left: 9, came: 1e6, fee: 8000 }]) {
    const s = G.deserialize(G.serialize(Object.assign({}, n, { hawk: bad })));
    assert.deepEqual(Object.keys(s.hawk).sort(), Object.keys(n.hawk).sort());
    for (const v of Object.values(s.hawk)) assert.ok(Number.isInteger(v * 10) && v >= 0 || Number.isFinite(v) && v >= 0, JSON.stringify(s.hawk));
    assert.ok(s.hawk.left <= s.hawk.size && s.hawk.came <= s.hawk.size && s.hawk.size <= 30 && s.hawk.t <= G.SEC_PER_HOUR, JSON.stringify(s.hawk));
    assert.ok(s.hawk.last <= s.day, '上一回写在将来，就老也敲不了');
    assert.doesNotThrow(() => { G.Sim.init(s); run(1); });
  }
});

test('人去了外镇，家里照样敲、照样卖，不卡住', () => {
  quiet();
  const s = shop(6, { towns: G.newState().towns }, 3);
  s.residents = [{ id: 1, name: '阿木', look: 1, house: 'house1', job: 'chef' }, { id: 2, name: '小栗', look: 2, house: 'house1', job: 'waiter' }]; s.nextResidentId = 3; s.buildings.house1 = 2; s.buildings.road = 3;
  G.Residents.sync(s); G.Residents.init(G.map, s);
  H.strike(s);
  run(2);
  G.Town.go('sand');
  assert.equal(G.Town.at, 'sand');
  assert.ok(H.why(s));
  for (let t = 0; t < 200; t += STEP) G.Sim.update(STEP);
  assert.equal(s.hawk.left, 0);
  assert.equal(s.hawk.sold, 30);
  G.Town.back();
});

test('鱼宴当天到了晚市还差得多，敲得了、菜也有，才提她一句，一天一回', () => {
  quiet();
  const s = feast(6, 'shrimp', 18.5);
  s.dishes.salt_shrimp = 30;
  assert.equal(H.hint(s).lack, 40, '离金匾还差四十份');
  s.daily.sales.salt_shrimp = 40;
  assert.equal(H.hint(s), null, '金匾到手了');
  s.daily.sales.salt_shrimp = 12;
  assert.equal(H.hint(s).lack, 28);
  s.clock = 12; assert.equal(H.hint(s), null, '中午先不提');
  s.clock = 18.5; s.dishes = {}; s.inv = {}; assert.equal(H.hint(s), null, '没菜，敲了也白敲');
  s.dishes.salt_shrimp = 30;
  assert.ok(H.hint(s));
  run(90);
  assert.equal(H.hint(s), null, '提过一阵就不提了');
  const q = shop(6, {}, 9, 36, 18.5); assert.equal(H.hint(q), null, '平常日子不提');
});
