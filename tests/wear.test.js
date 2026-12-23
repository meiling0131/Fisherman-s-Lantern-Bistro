'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const by = (from) => Object.keys(G.CLOTHES).filter((id) => G.CLOTHES[id].from === from);
/** 从寒露数起的第 n 天，天气照日子来。 */
function onDay(n, seed) {
  const s = fresh(seed);
  s.day = n; s.tale.from = 1; s.daily = G.newDaily(n);
  G.Year.clear(s);
  return s;
}

// ---------- 有哪些衣裳 ----------

test('二十来身衣裳：布庄九身照旧，阿锦的一百五到六千，送的四身一样不少', () => {
  assert.deepEqual(by('mart'), ['indigo', 'bamboo', 'peach', 'fisher', 'chef', 'scholar', 'desert', 'fur', 'bride']);
  assert.deepEqual(by('mart').map((id) => G.CLOTHES[id].coins), [800, 1500, 3000, 4500, 7000, 9000, 14000, 14000, 30000]);
  assert.deepEqual(by('gift').sort(), ['captain', 'newyear', 'padded', 'sundress']);
  const jin = by('jin').map((id) => G.CLOTHES[id].coins);
  assert.ok(jin.length >= 11);
  assert.equal(Math.min(...jin), 150);
  assert.equal(Math.max(...jin), 6000);
  assert.deepEqual(jin, jin.slice().sort((a, b) => a - b), '从便宜到贵');
  assert.ok(jin.slice(0, 3).every((n) => n <= 300), '前三身三百以内');
  const n = Object.keys(G.CLOTHES).length;
  assert.ok(n >= 24 && n <= 28, String(n));
});

test('头饰十六样，名字、编号都不和衣裳重', () => {
  const ids = Object.keys(G.HATS);
  assert.ok(ids.length >= 16);
  for (const id of ids) assert.ok(!G.CLOTHES[id], id);
  const names = ids.map((id) => G.HATS[id].name).concat(Object.values(G.CLOTHES).map((c) => c.name));
  assert.equal(new Set(names).size, names.length);
  for (const id of ids) assert.ok(Number.isInteger(G.HATS[id].coins) && G.HATS[id].coins > 0 && G.HATS[id].desc, id);
});

test('每身衣裳都长得不一样；标签都认得，每样标签都有衣裳配', () => {
  const looks = Object.values(G.CLOTHES).map((c) => JSON.stringify(c.look));
  assert.equal(new Set(looks).size, looks.length);
  const used = new Set();
  for (const it of Object.values(G.CLOTHES).concat(Object.values(G.HATS))) {
    assert.ok(it.desc.length <= 22, it.name + '：' + it.desc);
    for (const t of it.tags) { assert.ok(G.Wear.TAGS[t], it.name + ' ' + t); used.add(t); }
  }
  for (const t of Object.keys(G.Wear.TAGS)) assert.ok(used.has(t), t + ' 没有衣裳配');
  for (const c of Object.values(G.CLOTHES)) assert.ok(c.tags.length, c.name + ' 没有标签');
});

// ---------- 买、送、换 ----------

test('阿锦的衣裳：付了钱就换上，记在老地方；钱不够、有了的、布庄的、送的都买不成', () => {
  const s = fresh(1), first = by('jin')[0], log = record('wear:buy');
  s.coins = 100;
  assert.equal(G.Wear.buy(s, first), 'poor');
  s.coins = 1000;
  assert.equal(G.Wear.buy(s, first), 'ok');
  assert.equal(s.coins, 1000 - G.CLOTHES[first].coins);
  assert.equal(s.bazaar.clothes[first], 1);
  assert.equal(s.bazaar.wear, first, '买了就换上');
  assert.equal(G.Wear.buy(s, first), 'have');
  s.coins = 1e6;
  assert.equal(G.Wear.buy(s, 'indigo'), 'mart', '布庄的在大集买');
  assert.equal(G.Wear.buy(s, 'padded'), 'gift', '送的不卖');
  assert.equal(s.coins, 1e6);
  assert.deepEqual(log.map((x) => x.p.id), [first]);
});

test('头饰：买了就戴上，和衣裳随便搭；再点一下摘掉', () => {
  const s = fresh(1);
  s.coins = 1e5;
  assert.equal(G.Wear.buy(s, 'bow'), 'ok');
  assert.equal(s.wear.own.bow, 1);
  assert.equal(s.wear.hat, 'bow');
  G.Wear.buy(s, by('jin')[1]);
  assert.equal(s.wear.hat, 'bow', '换衣裳不动头饰');
  assert.equal(G.Wear.put(s, 'bow'), true);
  assert.equal(s.wear.hat, '', '再点一下就摘了');
  assert.equal(G.Wear.put(s, 'jade'), false, '没有的戴不上');
  assert.equal(s.wear.hat, '');
});

test('换衣裳：有的才换得上，空串是平常那身', () => {
  const s = fresh(1), log = record('bazaar:wear');
  assert.equal(G.Wear.put(s, 'indigo'), false);
  s.bazaar.clothes.indigo = 1;
  assert.equal(G.Wear.put(s, 'indigo'), true);
  assert.equal(s.bazaar.wear, 'indigo');
  assert.equal(G.Wear.put(s, ''), true);
  assert.equal(s.bazaar.wear, '');
  assert.deepEqual(log.map((x) => x.p.id), ['indigo', '']);
});

test('有的要等一等：猫耳朵等猫住下，凤冠等他回来', () => {
  const s = fresh(1);
  s.coins = 1e6;
  assert.equal(G.Wear.buy(s, 'catears'), 'lock');
  assert.ok(G.Wear.whyNot(s, 'catears'));
  s.cat.home = true;
  assert.equal(G.Wear.whyNot(s, 'catears'), '');
  assert.equal(G.Wear.buy(s, 'catears'), 'ok');
});

test('送的：四身都送得出，报一声；送过的不再送；头饰也送得', () => {
  const s = fresh(1), log = record('wear:got');
  for (const id of ['padded', 'newyear', 'sundress', 'captain']) assert.equal(G.Wear.give(s, id), true, id);
  assert.equal(G.Wear.give(s, 'padded'), false);
  assert.equal(G.Wear.give(s, 'tiger'), true);
  assert.equal(s.bazaar.clothes.padded, 1);
  assert.equal(s.wear.own.tiger, 1);
  assert.deepEqual(log.map((x) => x.p.id), ['padded', 'newyear', 'sundress', 'captain', 'tiger']);
  assert.equal(G.Wear.give(s, 'nosuch'), false, '没有这样东西，不往存档里塞');
  assert.equal(s.bazaar.clothes.nosuch, undefined);
});

test('衣橱到了日子才开', () => {
  const s = fresh(1), why = G.Gate.why;
  assert.equal(G.Wear.why(s), '');
  G.Gate.why = (q, key) => (key === 'wardrobe' ? '第 4 天，阿锦上门' : '');
  try {
    assert.equal(G.Wear.why(s), '第 4 天，阿锦上门');
    s.coins = 1e5;
    assert.equal(G.Wear.buy(s, 'bow'), 'lock');
    s.wear.own.bow = 1;
    assert.equal(G.Wear.why(s), '', '手里已经有头饰、衣裳的，照样换得了');
  } finally { G.Gate.why = why; }
});

test('小屋里：第 4 天早上添了衣橱，出门前指过去，走到跟前打开衣橱；看过就不再指', () => {
  const why = G.Gate.why, H = G.Home;
  G.Gate.why = (q, key) => (key === 'wardrobe' && q.day < 4 ? '第 4 天，阿锦上门' : '');
  try {
    const s = fresh(1), box = () => H.map.objects.find((o) => o.act === 'wardrobe');
    const run = (seconds, cond) => { for (let t = 0; t < seconds; t += 0.05) { G.Sim.update(0.05); if (cond()) return true; } return false; };
    s.day = 3; s.daily = G.newDaily(3); s.tale.from = 1; s.tale.read = 9; s.flags.hopes = 1; s.stats.served = 9;
    G.Sim.init(s);
    H.enter();
    assert.equal(box(), undefined, '还没到日子');
    G.Sim.sleep(); G.Sim.nextDay();
    H.wake();
    assert.ok(run(5, () => !(H.waking > 0)));
    assert.equal(s.day, 4);
    assert.ok(H.map.blocked[box().y * H.map.w + box().x], '摆好了，占着地方，走不过去');
    G.Cards.choose(s, G.Cards.offer(s)[0]);                      // 先把签和条子办了
    G.Booking.choose(s, -1);
    const to = G.Sim.guide(), log = record('ui:open');
    assert.deepEqual([to.obj, to.label], [box(), '看看新来的衣橱']);
    G.Sim.navigate(to);
    assert.ok(run(10, () => log.length > 0), '该走得到跟前');
    assert.equal(log[0].p.panel, 'wear');
    s.wear.seen = 1;
    assert.equal(G.Sim.guide().obj.act, 'door');
  } finally { G.Gate.why = why; }
});

test('大集的任务只数布庄裁的', () => {
  const s = fresh(1), q = G.ERRANDS.find((x) => x.id === 'suit');
  s.coins = 1e6;
  G.Wear.give(s, 'padded');
  G.Wear.buy(s, by('jin')[0]);
  assert.equal(q.cur(s), 0);
  G.Bazaar.dress(s, 'indigo');
  assert.equal(q.cur(s), 1);
});

// ---------- 应景 ----------

test('今天什么应景：季节、天气、节日、鱼宴、赶考、出海', () => {
  const tags = (n) => G.Wear.today(onDay(n));
  assert.deepEqual(tags(1), ['autumn']);
  assert.ok(tags(2).includes('rain'), '双日下雨');
  assert.ok(tags(4).includes('snow') && tags(4).includes('winter'), '小雪那天下雪');
  assert.ok(!tags(4).includes('rain'));
  assert.ok(tags(8).includes('fest') && tags(8).includes('joy'), '除夕');
  assert.ok(tags(13).includes('fest') && !tags(13).includes('joy'), '清明不喜庆');
  assert.ok(tags(11).includes('exam'), '会试');
  assert.ok(tags(14).includes('exam') && tags(14).includes('joy'), '放榜');
  assert.ok(tags(16).includes('summer'));
  const s = onDay(5);
  s.feast = { day: 5, theme: Object.keys(G.THEMES)[0] };
  assert.ok(G.Wear.today(s).includes('feast'), '鱼宴当天');
  const b = onDay(17);
  assert.ok(!G.Wear.today(b).includes('sea'));
  b.buildings.dock = 1;
  assert.ok(G.Wear.today(b).includes('sea'), '船下了水，好天就能出海');
  b.day = 18; b.daily = G.newDaily(18);
  assert.ok(!G.Wear.today(b).includes('sea'), '下雨不算');
});

test('故事还没开始：没有季节，天气照算', () => {
  const s = fresh(1);
  s.tale.from = 0; s.day = 2; s.daily = G.newDaily(2);
  assert.deepEqual(G.Wear.today(s), ['rain']);
});

test('穿对了说一句，不对是空串；头饰也算；平常那身从不算', () => {
  const s = onDay(4);
  assert.equal(G.Wear.fit(s), '');
  assert.equal(G.Wear.tip(s), 1);
  G.Wear.give(s, 'padded'); G.Wear.put(s, 'padded');
  assert.match(G.Wear.fit(s), /棉袄/);
  assert.ok(G.Wear.tip(s) > 1);
  G.Wear.give(s, 'sundress'); G.Wear.put(s, 'sundress');
  assert.equal(G.Wear.fit(s), '', '下雪天穿夏天的裙子不应景，也不扣');
  assert.equal(G.Wear.tip(s), 1);
  G.Wear.give(s, 'meihua'); G.Wear.put(s, 'meihua');
  assert.match(G.Wear.fit(s), /梅花/, '头上戴对了也算');
});

test('草帽这类帽子占着头，头饰先让一让，也就不算应景', () => {
  const s = onDay(4);
  s.bazaar.clothes.chef = 1; G.Wear.put(s, 'chef');
  G.Wear.give(s, 'meihua'); G.Wear.put(s, 'meihua');
  assert.equal(G.Wear.covered(s), true);
  assert.equal(G.Wear.fit(s), '');
  G.Wear.put(s, '');
  assert.equal(G.Wear.covered(s), false);
  assert.match(G.Wear.fit(s), /梅花/);
});

test('按标签问：换没换上雨天的、喜庆的（新鲜事用）', () => {
  const s = onDay(2);
  assert.equal(G.Wear.wears(s, 'rain'), false);
  s.coins = 1e5;
  G.Wear.buy(s, 'straw');
  assert.equal(G.Wear.wears(s, 'rain'), true);
  assert.equal(G.Wear.wears(s, 'joy'), false);
  assert.equal(G.Wear.wears(s, ''), true, '不写标签，就是今天应不应景');
  G.Wear.put(s, '');
  assert.equal(G.Wear.wears(s, ''), false);
});

/** 真的坐下一位客人、端上一份，返回付了多少。 */
function served(n, dress) {
  const s = onDay(n, 5);
  s.buildings.restaurant = 6; s.clock = 12;
  G.Sim.init(s);
  if (dress) { G.Wear.give(s, dress); G.Wear.put(s, dress); }
  s.dishes.lobster_feast = 1;
  const c = G.Restaurant.spawn('traveler');
  for (let i = 0; i < 1800 && c.state !== 'wait'; i++) G.Restaurant.update(1 / 30, G.Sim.ctx);
  assert.equal(c.state, 'wait');
  c.patience = c.patienceMax;
  const p = G.map.restaurant.pickup[0], w = G.Actor.create('worker', p.x * 16 + 8, (p.y + 2) * 16 + 8);
  assert.equal(G.Restaurant.startServe(w, c), true);
  for (let i = 0; i < 1800; i++) {
    G.Actor.update(w, G.map, 1 / 30);
    G.Restaurant.update(1 / 30, G.Sim.ctx);
    if (G.Restaurant.updateServe(w, G.map, 1 / 30) !== 'running') break;
  }
  return c.paid;
}

test('应景的日子小费多一成，收的是整数；不应景一文不少', () => {
  const plain = served(4), wrong = served(4, 'sundress'), right = served(4, 'padded');
  assert.deepEqual(wrong, plain, '不应景和平常一样');
  assert.equal(right.price, plain.price, '菜价不变');
  assert.ok(Number.isInteger(right.tip));
  assert.ok(Math.abs(right.tip - plain.tip * 1.1) <= 1 && right.tip > plain.tip, `${plain.tip} → ${right.tip}`);
});

test('客人夸人的话：每个标签都有，短，不说教', () => {
  for (const t of Object.keys(G.Wear.TAGS)) {
    const list = G.Wear.PRAISE[t];
    assert.ok(list && list.length >= 2, t);
    for (const line of list) assert.ok(line.length <= 18, line);
  }
  const s = onDay(4);
  assert.equal(G.Wear.praise(s, 0.5), '');
  G.Wear.give(s, 'padded'); G.Wear.put(s, 'padded');
  assert.ok(G.Wear.praise(s, 0));
  assert.ok(G.Wear.praise(s, 0.999));
});

test('手里有应景的，一下搭好一身：身上已经对的不动，贵的先拿', () => {
  const s = onDay(4);
  assert.equal(G.Wear.best(s), null, '一样都没有');
  G.Wear.give(s, 'sundress');
  assert.equal(G.Wear.best(s), null, '夏天的裙子帮不上忙');
  G.Wear.give(s, 'padded');
  assert.deepEqual(G.Wear.best(s), { dress: 'padded', hat: '' });
  G.Wear.give(s, 'plum'); G.Wear.give(s, 'meihua');
  assert.deepEqual(G.Wear.best(s), { dress: 'plum', hat: 'meihua' }, '都是冬天的，拿贵的那身');
  G.Wear.put(s, 'padded');
  assert.deepEqual(G.Wear.best(s), { dress: 'padded', hat: 'meihua' }, '自己挑的已经应景，就不换');
  assert.equal(G.Wear.wears(s), true);
  G.Wear.dressUp(s);
  assert.equal(s.bazaar.wear, 'padded');
  assert.equal(s.wear.hat, 'meihua');
  G.Wear.dressUp(s);
  assert.equal(s.wear.hat, 'meihua', '再搭一回也不会摘下来');
  s.bazaar.clothes = { chef: 1 }; s.bazaar.wear = 'chef';
  G.Wear.dressUp(s);
  assert.equal(s.bazaar.wear, '', '厨师帽盖着梅花簪，换回平常那身才看得见');
  assert.equal(G.Wear.wears(s), true);
});

// ---------- 存档 ----------

test('老存档照样读得进来：买过的还在，头饰从空的开始', () => {
  const s = fresh(1);
  s.bazaar.clothes = { bamboo: 1 }; s.bazaar.wear = 'bamboo';
  const raw = JSON.parse(JSON.stringify(s));
  delete raw.wear;
  const back = G.deserialize(JSON.stringify(raw));
  assert.equal(back.bazaar.wear, 'bamboo');
  assert.deepEqual(back.wear.own, {});
  assert.equal(back.wear.hat, '');
  assert.equal(G.Wear.fit(back), '');
});
