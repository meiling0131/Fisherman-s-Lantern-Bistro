'use strict';
// 大主顾：摊位名气 7 级起，隔三天来一位，头天傍晚差人来说要什么，第二天在摊前等到天黑。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, schooled } = require('./helpers');

const B = G.Patron, Z = G.Bazaar, STEP = 1 / 20, T = G.TILE;
/** 第 day 天 clock 点，摊位名气 lv 级；厨师样样会做，料备得足。 */
function shop(lv, day = 37, clock = 16.9, more) {
  const s = schooled(fresh(5));
  Object.assign(s.buildings, { restaurant: 6, stove: 5, workshop: 4, storage: 6, pier: 2, bazaar: 5 });
  Object.assign(s, { day, clock, coins: 1000, daily: G.newDaily(day) });
  s.bazaar.sold = lv ? Z.RULES.fame[lv - 1] : 0; s.bazaar.told = lv;
  s.stats.served = 80; s.flags.wished = true; s.daily.boat.gone = true;
  Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1 });
  for (const it of Object.keys(G.FISH).concat(Object.keys(G.SHOP))) if (!['wood', 'stone', 'trout'].includes(it)) s.inv[it] = 60;
  Object.assign(s, more);
  G.Sim.init(s);
  G.Tale.due = () => false; G.Tale.visitor = G.Side.visitor = () => null; G.Side.due = () => ''; G.Side.hold = G.Days.hold = () => false;
  G.Home.leave();
  G.Actor.place(G.player, 23, 18);
  s.clock = clock;
  return s;
}
const run = (secs, each) => { for (let t = 0; t < secs; t += STEP) { G.Sim.tick(STEP, true); if (each && each(t)) return t; } return -1; };
/** 他今天已经在摊前等着，要 n 份 id。 */
function waiting(n = 14, id = 'steamed_bass', clock = 10, more) {
  const s = shop(7, 38, clock, more);
  s.bazaar.big = { day: 38, who: 0, item: id, n, price: 100, got: 0, paid: 0, said: 1 };
  s.dishes[id] = 0;
  run(0.2);
  return s;
}

test('名气七级起才有；赶完集隔一天来，三天一位，头天傍晚就说好要什么', () => {
  for (const lv of [4, 6]) { const s = shop(lv); run(4); assert.equal(s.bazaar.big, null, `${lv} 级不来`); }
  const days = [];
  for (let d = 36; d < 48; d++) {
    const s = shop(7, d, 16.9);
    run(1); assert.equal(s.bazaar.big, null, '还没到傍晚');
    run(4);
    if (s.bazaar.big) { days.push(s.bazaar.big.day); assert.equal(s.bazaar.big.day, d + 1); assert.ok(!Z.market(s, d + 1), '跟赶集错开'); }
  }
  assert.deepEqual(days, [38, 41, 44, 47]);
});

test('厨师一道菜都没学会，他也来：挑她自己会做的', () => {
  const s = shop(7);
  s.taught = {};
  assert.ok(!G.RECIPE_ORDER.some((id) => G.Craft.taught(s, id)));
  run(4);
  assert.ok(s.bazaar.big && G.Cooking.unlocked(s, s.bazaar.big.item));
});

test('要的是值钱的、做得出来的一样，十二到二十份；大锅菜、时令菜、厨师不会的、明天鱼宴的不要', () => {
  const seen = new Set();
  for (let k = 0; k < 24; k++) {
    const s = shop(7, 37 + 3 * k), o = B.write(s), r = G.RECIPES[o.item];
    seen.add(o.item);
    assert.ok(o.n >= 12 && o.n <= 20, String(o.n));
    assert.ok(G.serves(o.item) === 1 && !r.season && !r.fest && !r.term && !r.town, r.name);
    assert.ok(B.can(s, o.item) >= o.n, `${r.name} 要 ${o.n} 份，只凑得出 ${B.can(s, o.item)}`);
    assert.ok(o.price >= G.basePrice(s, o.item), '照单子的价');
    assert.ok(o.who >= 0 && o.who < B.WHO.length);
  }
  assert.ok(seen.size >= 5, '别老要那一两样：' + [...seen].join());
  const all = shop(7);      // 外镇学来的、稀罕鱼做的，会做、料也有，一样不要
  for (const id of G.RECIPE_ORDER) { all.known[id] = 1; for (const it of Object.keys(G.RECIPES[id].needs)) all.inv[it] = 60; }
  assert.ok(G.RECIPE_ORDER.some((id) => G.RECIPES[id].town === 'run' && G.Cooking.unlocked(all, id) && B.can(all, id) >= 12));
  for (let k = 0; k < 24; k++) { all.day = 37 + 3 * k; const { item } = B.write(all); assert.ok(!G.RECIPES[item].town, G.RECIPES[item].name); }
  const s = shop(7); s.taught = { grilled_fish: 1, steamed_bass: 1 };
  for (let k = 0; k < 9; k++) { s.day = 37 + 3 * k; assert.ok(['grilled_fish', 'steamed_bass'].includes(B.write(s).item)); }
  const f = shop(7, 40, 17, { feast: { day: 41, theme: 'bass' in G.THEMES ? 'bass' : Object.keys(G.THEMES)[0] } });
  assert.ok(!G.Feast.dishes(f.feast.theme).includes(B.write(f).item), '鱼宴要用的留着');
});

test('手上料不多，就要凑得出的那样；哪样都不够十二份，也只要十二份', () => {
  const s = shop(7);
  for (const it of Object.keys(s.inv)) s.inv[it] = 0;
  s.inv.bass = 13; s.inv.veg = 60; s.inv.soy = 60; s.inv.spice = 60;
  for (let k = 0; k < 12; k++) { s.day = 37 + 3 * k; const o = B.write(s); assert.ok(B.can(s, o.item) >= o.n, `${o.item} ${o.n}`); }
  for (const it of Object.keys(s.inv)) s.inv[it] = 0;
  s.dishes = {};
  assert.equal(B.write(s).n, 12);
});

test('他等在摊前：早上九点到天黑；交了货，东西给他，照说好的价付钱，备得齐多给一成', () => {
  const s = waiting(14), id = 'steamed_bass', log = record('bazaar:deal', 'patron:done');
  s.clock = 8.5; assert.equal(B.here(s), false);
  s.clock = 9.1; assert.equal(B.here(s), true);
  s.clock = 21.4; assert.equal(B.here(s), true);
  s.clock = 21.6; assert.equal(B.here(s), false);
  s.clock = 10;
  s.dishes[id] = 20; s.fine[id] = 20; s.daily.premium[id] = 20;
  const coins = s.coins, sold = s.bazaar.sold, price = G.menuPrice(s, id);
  const got = B.hand(s);
  assert.deepEqual([got.n, got.coins, got.full], [14, 1540, true]);
  assert.deepEqual([s.coins - coins, s.bazaar.sold - sold, s.daily.bazaar.coins, s.stats.earnedToday], [1540, 1540, 1540, 1540]);
  assert.deepEqual([s.dishes[id], s.fine[id], s.daily.premium[id]], [6, 6, 6]);
  assert.equal(G.menuPrice(s, id), price, '包回去吃的，不算店里吃腻');
  assert.equal(s.bazaar.big, null);
  assert.deepEqual(log.map((q) => q.evt), ['bazaar:deal', 'patron:done']);
  assert.equal(B.hand(s), null);
});

test('不够也收：有几份给几份，他接着等；后来补齐了，那一成照给', () => {
  const s = waiting(12), id = 'steamed_bass';
  assert.equal(B.hand(s), null, '一份没有，交不了');
  s.dishes[id] = 5;
  let r = B.hand(s);
  assert.deepEqual([r.n, r.coins, r.full, s.bazaar.big.got, B.left(s)], [5, 500, false, 5, 7]);
  s.dishes[id] = 9;
  r = B.hand(s);
  assert.deepEqual([r.n, r.coins, r.full], [7, 700 + 120, true]);
  assert.equal(s.dishes[id], 2);
});

test('备不齐也不罚：天黑他就回去了，口碑、金币一样不少；睡过去的也一样', () => {
  const s = waiting(14), log = record('patron:gone'), rep = s.rep, coins = s.coins;
  s.clock = 21.45;
  run(3);
  assert.equal(s.bazaar.big, null);
  assert.deepEqual([log.length, s.rep, s.coins], [1, rep, coins]);
  const q = waiting(14), at = q.coins;
  G.Sim.sleep(); G.Sim.nextDay();
  run(0.5);
  assert.deepEqual([q.bazaar.big, q.coins >= at], [null, true]);
});

test('传话的小厮：从看不见的地方跑来，到跟前说一声，说完跑回去；只说一回', () => {
  const s = shop(7, 37, 16.95), log = record('patron:word');
  let from = null, near = 0;
  run(40, () => { if (B.boy && !from) from = Math.hypot(B.boy.a.x - G.player.x, B.boy.a.y - G.player.y) / T; if (log.length && !near) near = Math.hypot(B.boy.a.x - G.player.x, B.boy.a.y - G.player.y) / T; });
  assert.ok(from >= 11, `不能凭空冒出来：离她 ${from} 格`);
  assert.equal(log.length, 1);
  assert.ok(near > 0 && near < 2.6, `到跟前才说：${near} 格`);
  assert.deepEqual([log[0].p.order.day, s.bazaar.big.said], [38, 1]);
  assert.equal(B.boy, null, '说完走了');
});

test('头天下午就睡了，或者头天没碰上小厮：第二天一早小厮再跑一趟，九点他照样来', () => {
  for (const [bed, said] of [[14, false], [20, true]]) {
    const s = shop(7, 37, bed), log = record('patron:word');
    if (said) { G.Home.inside = true; run(2); assert.ok(s.bazaar.big && !s.bazaar.big.said); }
    G.Sim.sleep(); G.Sim.nextDay();
    G.Home.leave(); G.Actor.place(G.player, 23, 18);
    run(30, () => log.length);
    assert.equal(s.day, 38);
    assert.ok(s.bazaar.big && s.bazaar.big.day === 38, `${bed} 点睡的，这一位就不来了`);
    assert.deepEqual([log.length, !!log[0].p.late, s.clock < B.FROM], [1, false, true], '一早就知道，不等他站到摊前才说');
    s.clock = 9.2;
    run(30, () => B.men.length && !B.men[0].a.moving);
    assert.ok(B.here(s) && B.men.length === 2);
  }
  const s = shop(7, 38, 6.2); run(1);
  assert.equal(s.bazaar.big.day, 38);
  s.bazaar.big = null; s.clock = 9.1; run(1);
  assert.equal(s.bazaar.big, null, '过了九点就算了：是交完货走了的，还是当天才满的七级，都不再来一位');
  for (const [lv, day] of [[6, 38], [7, 37], [7, 39]]) { const q = shop(lv, day, 6.2); run(1); assert.equal(q.bazaar.big, null, `${lv} 级、第 ${day} 天`); }
});

test('早上补写的，跟头天傍晚写的是同一张单子；今明两天鱼宴要用的不要', () => {
  const eve = shop(7, 37), a = B.write(eve), morn = shop(7, 38, 6.2), b = B.write(morn, 38);
  assert.deepEqual([b.day, b.who, b.item, b.n], [a.day, a.who, a.item, a.n]);
  for (const day of [38, 39]) for (const theme of Object.keys(G.THEMES)) {
    const s = shop(7, 38, 6.2, { feast: { day, theme } });
    assert.ok(!G.Feast.dishes(theme).includes(B.write(s, 38).item), `第 ${day} 天办${theme}`);
  }
});

test('她走来走去，小厮也找得着；找不着的，隔着老远也喊一声', () => {
  const s = shop(7, 37, 16.95), log = record('patron:word');
  let k = 0;
  const at = run(40, () => { if (k++ % 40 === 0) { const c = [[23, 18], [30, 22], [36, 22], [28, 22]][(k / 40 | 0) % 4]; G.Actor.place(G.player, ...c); } return log.length; });
  assert.ok(at > 0 && at < 30, `等了 ${at} 秒`);
  assert.ok(s.bazaar.big);
});

test('她在外镇、在屋里：先不跑来，话记着，回来再说；重开页面也不会忘', () => {
  const s = shop(7, 37, 16.95), log = record('patron:word');
  G.Home.inside = true;
  run(8);
  assert.ok(s.bazaar.big && !s.bazaar.big.said);
  assert.equal(log.length, 0);
  G.Home.inside = false;
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual(t.bazaar.big, s.bazaar.big);
  G.Sim.init(t); G.Home.leave(); G.Actor.place(G.player, 23, 18); t.clock = 18;
  run(30, () => log.length);
  assert.equal(log.length, 1);
  assert.equal(t.bazaar.big.said, 1);
});

test('他和挑食盒的脚夫：早上从牌坊走来，站在摊子旁边，不挡摊前那一格；拿到了就走', () => {
  const s = waiting(12, 'steamed_bass', 8.97), { mine } = G.Map.MARTS, o = { x: mine.x + 1, y: mine.y + mine.h }, id = 'steamed_bass';
  run(20);
  assert.ok(B.men.length === 2);
  for (const m of B.men) {
    const x = Math.floor(m.a.x / T), y = Math.floor(m.a.y / T);
    assert.ok(!(x === o.x && y === o.y), '摊前那格是她站的');
    assert.ok(Math.abs(x - o.x) <= 4 && y >= o.y && y <= o.y + 1, `${x},${y}`);
  }
  assert.ok(!B.men[0].a.moving);
  s.dishes[id] = 12; B.hand(s);
  run(25);
  assert.equal(B.men.length, 0, '走了');
  const t = waiting(12, id, 12);                     // 晌午才读档：他本来就在
  assert.ok(t && B.men.length === 2 && !B.men[0].a.moving);
});

test('厨师替他备：坐着的先上，还差几份补几份，够了就停；打了烊不做', () => {
  const s = waiting(13, 'steamed_bass', 11.5), R = G.Residents, id = 'steamed_bass';
  G.Restaurant.setOpen(s, true); G.customers.length = 0;
  s.stove = { queue: [], slots: [] };
  assert.equal(R.chefCook(s, true), null, '打了烊');
  assert.equal(R.chefCook(s), id);
  s.stove = { queue: [], slots: [] }; s.dishes[id] = 13;
  assert.notEqual(R.chefCook(s), id, '够了');
  s.stove = { queue: [id], slots: [] }; s.dishes[id] = 12;
  assert.notEqual(R.chefCook(s), id, '末一份已经在灶上');
  s.stove = { queue: [], slots: [] }; s.dishes[id] = 12; delete s.taught[id];
  assert.notEqual(R.chefCook(s), id, '不会做的不碰');
});

test('存档：坏了的单子扔掉，好的一字不差；新开的局没有这位', () => {
  assert.equal(fresh().bazaar.big, null);
  const read = (big) => { const s = JSON.parse(G.serialize(shop(7))); s.bazaar.big = big; return G.deserialize(JSON.stringify(s)).bazaar.big; };
  const good = { day: 38, who: 2, item: 'steamed_bass', n: 14, price: 120, got: 3, paid: 360, said: 1 };
  assert.deepEqual(read(good), good);
  for (const bad of [7, 'x', [], {}, { ...good, item: 'nothing' }, { ...good, n: 'x' }, { ...good, n: 999 }, { ...good, price: -5 }, { ...good, price: 1e9 }, { ...good, got: 14 }, { ...good, day: 99 }]) assert.equal(read(bad), null, JSON.stringify(bad));
  assert.ok(B.who(read({ ...good, who: 77 })).name, '没这一位，就换一位来');
});
