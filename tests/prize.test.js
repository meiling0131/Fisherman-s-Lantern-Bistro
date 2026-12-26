'use strict';
// 彩头铺「这一季」：四季各上一批、过季下架、明年再摆；换走给到哪儿；换不完的彩头袋。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const P = G.Prize, F = G.FURNITURE;
// 他的四样、四种相框是另外两份定义的；那边还没写的时候，这儿先垫一份，免得这几条测不着
const HIS = ['flowerhat', 'rabbitlamp', 'kite', 'lotusleaf'], FRAMES = ['gui', 'xue', 'tao', 'he'];
for (const id of HIS) if (!G.HIS[id]) G.HIS[id] = { name: '他的' + HIS.indexOf(id), kind: 'hold', tags: [], desc: '测试里垫的一样', look: {} };
for (const id of FRAMES) if (!G.FRAMES[id]) G.FRAMES[id] = { name: id + '笺', from: 'prize' };

const TABLE = {
  autumn: ['pz_rabbit', 'pz_cricket', 'pz_jade', 'flowerhat', 'gui', 'osmanthus', 'pz_moon'],
  winter: ['pz_fox', 'pz_icelamp', 'pz_earmuff', 'rabbitlamp', 'xue', 'iceboat', 'pz_tent'],
  spring: ['pz_swallow', 'pz_frog', 'pz_spring', 'kite', 'tao', 'kites', 'pz_tree'],
  summer: ['pz_lotus', 'pz_melon', 'pz_dragonfly', 'lotusleaf', 'he', 'icebowl', 'pz_boat'],
};
const QS = Object.keys(TABLE), ALL = QS.flatMap((q) => TABLE[q]);
const good = (id) => QS.flatMap((q) => P.GOODS[q]).find((g) => g.id === id);
const FURN = () => ALL.filter((id) => good(id).kind === 'furn');

/** 大集开着，故事从第 1 天讲起；n 是今天第几天。 */
function start(n = 1, seed) {
  const s = fresh(seed);
  Object.assign(s, { day: n, daily: G.newDaily(n), clock: 10 });
  Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 5, bazaar: 5 });
  s.tale.from = 1; s.tale.read = 9;
  G.Sim.init(s);
  return s;
}
const DAY = { autumn: 1, winter: 4, spring: 10, summer: 16 };      // 每一季里挑一天

// ---------- 这一季 ----------

test('四季各七样，一共二十八样，代号照规格那张表；每季一件大奖，价钱最高', () => {
  assert.deepEqual(Object.keys(P.GOODS), QS);
  for (const q of QS) {
    assert.deepEqual(P.GOODS[q].map((g) => g.id), TABLE[q], q);
    assert.deepEqual(P.GOODS[q].map((g) => g.kind), ['furn', 'furn', 'wear', 'his', 'frame', 'hall', 'furn'], q);
    assert.deepEqual(P.GOODS[q].filter((g) => g.grand).map((g) => g.id), [TABLE[q][6]], q);
    const most = P.GOODS[q][6].tokens;
    assert.ok(P.GOODS[q].slice(0, 6).every((g) => Number.isInteger(g.tokens) && g.tokens >= 30 && g.tokens < most), q);
  }
  assert.equal(new Set(ALL).size, 28);
});

test('一样一样都叫得出名字、有一句话，不出格，不说重样的', () => {
  const names = new Set(), says = new Set();
  for (const id of ALL) {
    const d = P.def(id);
    assert.ok(d && d.name && d.name.length <= 8 && !names.has(d.name), id);
    assert.ok(d.desc && d.desc.length <= 24, `${id}：${d.desc}`);
    if (P.find(id).kind !== 'his') { assert.ok(!says.has(d.desc), `${id}：${d.desc}`); says.add(d.desc); }
    names.add(d.name);
  }
});

test('他的、相框的，那边还没定义就先不上架，也换不走', () => {
  const s = start(1), was = [G.HIS.flowerhat, G.FRAMES.gui];
  s.bazaar.tokens = 999;
  delete G.HIS.flowerhat; delete G.FRAMES.gui;
  assert.deepEqual(P.shelf(s).map((g) => g.id), TABLE.autumn.filter((id) => id !== 'flowerhat' && id !== 'gui'));
  assert.equal(P.redeem(s, 'flowerhat'), 'off');
  assert.equal(P.redeem(s, 'gui'), 'off');
  assert.equal(s.bazaar.tokens, 999);
  G.HIS.flowerhat = was[0]; G.FRAMES.gui = was[1];
  assert.equal(P.shelf(s).length, 7);
});

test('哪一季摆哪一批，换季当天就换；还剩几天，一天一天数得对', () => {
  const s = start(1);
  for (let n = 1; n <= 72; n++) {
    s.day = n;
    const q = G.Year.season(s), left = P.left(s);
    assert.deepEqual(P.shelf(s).map((g) => g.id), TABLE[q], `第 ${n} 天`);
    assert.ok(left >= 1 && left <= 6, `第 ${n} 天还剩 ${left}`);
    assert.equal(G.Year.season(s, n + left - 1), q);
    assert.notEqual(G.Year.season(s, n + left), q);
    assert.equal(P.next(s).season, G.Year.season(s, n + left));
    assert.equal(P.next(s).grand.id, TABLE[P.next(s).season][6]);
    const since = P.since(s);
    assert.ok(since <= n && G.Year.season(s, since) === q && (since === 1 || G.Year.season(s, since - 1) !== q), `第 ${n} 天从 ${since}`);
  }
});

test('老存档的日历从第 7 天数起：照故事的日子上货，不照第几天', () => {
  const s = start(31);
  s.tale.from = 7;
  assert.equal(G.Year.season(s), 'autumn');
  assert.deepEqual([P.shelf(s)[0].id, P.left(s)], ['pz_rabbit', 2]);
  s.day = 33;
  assert.deepEqual([P.shelf(s)[0].id, P.left(s)], ['pz_fox', 6]);
});

test('换走一样：扣彩头、记下哪天，送到各自该去的地方；一样只换一件', () => {
  for (const q of QS) {
    const s = start(DAY[q]), log = record('prize:got');
    s.bazaar.tokens = 2000;
    let left = 2000;
    for (const g of P.GOODS[q]) {
      assert.equal(P.has(s, g.id), false, g.id);
      assert.equal(P.redeem(s, g.id), 'ok', g.id);
      left -= g.tokens;
      assert.equal(s.bazaar.tokens, left);
      assert.equal(s.prize.got[g.id], s.day);
      assert.equal(P.has(s, g.id), true);
      assert.equal(P.redeem(s, g.id), 'have');
      assert.equal(s.bazaar.tokens, left, '有了的不再扣');
    }
    assert.deepEqual(log.map((x) => [x.p.id, x.p.kind]), P.GOODS[q].map((g) => [g.id, g.kind]));
    const [a, b, her, his, frame, hall, grand] = TABLE[q];
    for (const id of [a, b, grand]) assert.equal(s.home.own[id], 1, id);
    assert.ok(G.Wear.has(s, her), her);
    assert.ok(G.Zhou.has(s, his), his);
    assert.equal(s.album.frames[frame], 1);
    assert.equal(s.bazaar.decor[hall], 1);
  }
});

test('他还没回来，他那样照样换得走，先收着', () => {
  const s = start(1);
  s.tale.home = 0;
  s.bazaar.tokens = 200;
  assert.equal(P.redeem(s, 'flowerhat'), 'ok');
  assert.ok(G.Zhou.has(s, 'flowerhat'));
});

test('彩头不够、不当季、没这样东西：换不成，一个彩头也不少', () => {
  const s = start(1);
  s.bazaar.tokens = good('pz_moon').tokens - 1;
  const was = JSON.stringify(s);
  assert.equal(P.redeem(s, 'pz_moon'), 'poor');
  s.bazaar.tokens = 999;
  assert.equal(P.redeem(s, 'pz_tent'), 'off', '秋天换不着冬天的');
  assert.equal(P.redeem(s, 'nosuch'), 'off');
  s.bazaar.tokens = good('pz_moon').tokens - 1;
  assert.equal(JSON.stringify(s), was);
});

test('过季收起来，明年再摆：换过的还算换过，没换的还换得着', () => {
  const s = start(1);
  s.bazaar.tokens = 500;
  P.redeem(s, 'pz_rabbit');
  s.day = 5;
  assert.equal(P.redeem(s, 'pz_cricket'), 'off');
  s.day = 25;
  assert.deepEqual([P.has(s, 'pz_rabbit'), P.has(s, 'pz_cricket'), P.redeem(s, 'pz_cricket')], [true, false, 'ok']);
  assert.deepEqual(P.count(s), { got: 2, all: 28 });
});

// ---------- 价钱 ----------

// 拿小玩意量出来的（每样四百把，固定种子）：套圈落点抖四五像素、捞鱼慢三分之一秒、赛跑反应慢三分之一秒的人，
// 大集三样各玩三把，平日一天 97，赶集那天 194；一季六天有两天赶集。只在赶集那天玩，一季 387。
const SEASON = 387;

test('一季的货，认真玩的人换得走一半；大奖省两季够得着；手里几百彩头的，打开就换得着两三样', () => {
  for (const q of QS) {
    const sum = P.GOODS[q].reduce((n, g) => n + g.tokens, 0), grand = P.GOODS[q][6].tokens;
    assert.ok(sum > SEASON * 1.7 && sum < SEASON * 1.95, `${q} 一共 ${sum}`);
    assert.ok(grand >= 200 && grand <= 260, `${q} 大奖 ${grand}`);
    assert.ok(grand < SEASON * 0.7, '每季省下三分之一，两季就够');
    let have = 300, n = 0;
    for (const t of P.GOODS[q].map((g) => g.tokens).sort((a, b) => a - b)) if (have >= t) { have -= t; n++; }
    assert.ok(n >= 3, `${q}：三百彩头换得着 ${n} 样`);
  }
});

// ---------- 大堂 ----------

test('大堂四样各有一点小长处：百分之二三；连原来十样加在一起，哪样都不过三成', () => {
  const s = start(1), sum = () => [G.Bazaar.crowd(s, 12), G.Bazaar.patience(s), G.Bazaar.tip(s)], none = sum();
  for (const q of QS) {
    const id = TABLE[q][5], d = G.DECOR[id], perks = ['crowd', 'patience', 'tip'].filter((k) => d[k]);
    assert.equal(perks.length, 1, id);
    assert.ok(d[perks[0]] >= 0.02 && d[perks[0]] <= 0.03, id);
    assert.ok(d.desc.includes(`${Math.round(d[perks[0]] * 100)}%`), d.desc);
    assert.equal(G.Bazaar.redeem(s, id), 'have', '这四样不在常备里卖');
  }
  for (const id of Object.keys(G.DECOR)) s.bazaar.decor[id] = 1;
  sum().forEach((n, i) => assert.ok(n / none[i] < 1.3, `第 ${i} 样 ${n / none[i]}`));
});

// ---------- 小屋里的家具 ----------

test('十二件家具：只送不卖，碰了都有动静、有话说；能转的四面都转得出来', () => {
  assert.equal(FURN().length, 12);
  for (const id of FURN()) {
    const f = F[id];
    assert.equal(f.price, 0, id);
    assert.ok(G.FURN_TABS.some(([t]) => t === f.tab), id);
    assert.ok(f.use && f.use !== 'open' && f.label && f.label.length <= 5, id);
    assert.ok(f.say.length >= 2, id);
    assert.ok(f.on === 'wall' || f.turn === 4, id);
  }
  assert.equal(F.pz_swallow.on, 'wall');
  for (const id of ['pz_moon', 'pz_tent', 'pz_boat']) assert.ok(F[id].use === 'sit' && F[id].seats === 2, `${id} 坐得下两个人`);
  for (const id of ['pz_fox', 'pz_icelamp', 'pz_moon', 'pz_tent', 'pz_boat']) assert.ok(F[id].lamp >= 30, `${id} 夜里照得亮`);
  const grand = QS.map((q) => TABLE[q][6]), size = (id) => F[id].w * F[id].h * 16 + F[id].tall;
  for (const id of grand) assert.ok(FURN().filter((k) => !grand.includes(k)).every((k) => size(k) < size(id)), `${id} 要比别的都大`);
});

test('四季各成一套：凑齐了多几分温馨', () => {
  for (const q of QS) {
    const ids = [TABLE[q][0], TABLE[q][1], TABLE[q][6]], set = G.FURN_SETS.find((k) => ids.every((id) => k.ids.includes(id)));
    assert.ok(set && set.ids.length === 3 && set.cosy > 0 && set.name, q);
  }
});

// ---------- 她的四样 ----------

test('她的四样：彩头铺才有，钱买不着；衣橱里换得上，标着哪些日子应景', () => {
  for (const q of QS) {
    const s = start(DAY[q]), id = TABLE[q][2], it = G.CLOTHES[id] || G.HATS[id];
    s.coins = 1e6; s.bazaar.tokens = 500;
    assert.equal(it.from, 'prize');
    assert.equal(G.Wear.buy(s, id), 'prize');
    assert.equal(s.coins, 1e6);
    assert.ok(it.tags.length && it.tags.every((t) => G.Wear.TAGS[t]), id);
    assert.equal(P.redeem(s, id), 'ok');
    assert.equal(G.Wear.put(s, id), true);
    assert.ok(G.Wear.wears(s, it.tags[0]), `${id} 当季穿正应景`);
  }
});

// ---------- 彩头袋 ----------

const worth = (it) => (it === 'wood' || it === 'stone' ? G.SHOP[it] : G.FISH[it] ? G.Boat.worth(it) : G.worth(it));
const value = (give) => give.reduce((n, [it, k]) => n + worth(it) * k, 0);

test('彩头袋：看得见接下来三袋，换走一袋后头的往前挪；三袋不重样', () => {
  const s = start(1);
  s.bazaar.tokens = 15 * 40;
  let shown = P.bags(s);
  for (let i = 0; i < 40; i++) {
    assert.equal(shown.length, 3);
    assert.equal(new Set(shown.map((b) => b.id)).size, 3, `第 ${i} 袋起重样了：${shown.map((b) => b.id)}`);
    const had = shown[0].give.map(([it]) => G.Bazaar.stock(s, it)), log = record('prize:bag');
    assert.equal(P.grab(s), 'ok');
    assert.equal(s.bazaar.tokens, 15 * (39 - i));
    shown[0].give.forEach(([it, n], k) => assert.equal(G.Bazaar.stock(s, it), had[k] + n, it));
    assert.equal(s.prize.bags, i + 1);
    assert.deepEqual(log[0].p.give, shown[0].give);
    const now = P.bags(s);
    assert.deepEqual(now.slice(0, 2).map((b) => b.id), shown.slice(1).map((b) => b.id), '后头两袋往前挪');
    shown = now;
    G.bus.clear();
  }
  assert.equal(P.grab(s), 'poor');
  assert.equal(s.prize.bags, 40);
});

test('存了再开，袋子还是那三袋；同一局里往后也还是那些', () => {
  const s = start(1);
  s.bazaar.tokens = 900;
  for (let i = 0; i < 7; i++) P.grab(s);
  const ids = (q) => P.bags(q).map((b) => b.id), was = ids(s), again = G.deserialize(G.serialize(s));
  assert.deepEqual(ids(again), was);
  const far = (q) => { const out = []; for (let i = 0; i < 9; i++) { out.push(ids(q)[0]); P.grab(q); } return out; };
  assert.deepEqual(far(again), far(s));
});

test('摆出来的三袋，去了新镇、盖好房子也不变；往后的才跟着多出新花样', () => {
  const s = start(1), was = P.bags(s).map((b) => b.id);
  for (const t of G.Town.IDS) s.towns[t].been = 1;
  s.sea.trips = 3;
  assert.deepEqual(P.bags(s).map((b) => b.id), was);
  const seen = new Set();
  s.bazaar.tokens = 15 * 80;
  for (let i = 0; i < 80; i++) { seen.add(P.bags(s)[0].id); P.grab(s); }
  for (const t of G.Town.IDS) assert.ok(seen.has('far:' + t), `去过${G.TOWNS[t].name}，袋子里该有那边的`);
});

test('没去过的镇、没出过的海，袋子里不冒出来；房子都盖满了，不塞木石', () => {
  const s = start(1), seen = new Set();
  s.bazaar.tokens = 15 * 80;
  for (let i = 0; i < 80; i++) { seen.add(P.bags(s)[0].id); P.grab(s); }
  assert.ok(![...seen].some((id) => id.startsWith('far:')), [...seen].join());
  assert.ok(!seen.has('sea'));
  assert.ok(seen.has('timber'));
  assert.ok(seen.size >= 5, `来来去去就 ${seen.size} 种`);
  const t = start(1);
  for (const id of Object.keys(t.buildings)) while (G.Building.nextCost(t, id)) t.buildings[id]++;
  t.bazaar.tokens = 15 * 80;
  for (let i = 0; i < 80; i++) { assert.notEqual(P.bags(t)[0].id, 'timber'); P.grab(t); }
});

test('一袋值多少：比常备那四样料划算一成到四成半，哪袋都一样', () => {
  const four = Object.values(G.SWAPS), per = four.reduce((n, q) => n + value(q.give) / q.tokens, 0) / four.length;
  const s = start(1);
  for (const t of G.Town.IDS) s.towns[t].been = 1;
  s.sea.trips = 3;
  s.bazaar.tokens = 15 * 120;
  const rate = {};
  for (let i = 0; i < 120; i++) { const b = P.bags(s)[0]; rate[b.id] = value(b.give) / 15 / per; P.grab(s); }
  for (const id of Object.keys(rate)) assert.ok(rate[id] > 1.1 && rate[id] < 1.45, `${id} 是常备的 ${rate[id].toFixed(2)} 倍`);
  assert.ok(Object.keys(rate).length >= 11, Object.keys(rate).join());
});

test('每第五袋扎着金绳，多一支签；签还是照老规矩，两天里挣来的并进下一支', () => {
  const s = start(4);
  s.bazaar.tokens = 15 * 10;
  const gold = [], lots = s.lots, log = record('lots:more');
  for (let i = 0; i < 10; i++) { gold.push(P.bags(s)[0].gold); P.grab(s); }
  assert.deepEqual(gold, [0, 0, 0, 0, 1, 0, 0, 0, 0, 1].map(Boolean));
  assert.equal(s.lots, lots + 1);
  assert.equal(log.length, 1);
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => { s.prize.bags = 4 + n; return P.bags(s).findIndex((b) => b.gold); }), [-1, -1, 2, 1, 0], '金绳那袋摆出来就看得见');
});

test('种子袋：地开了、还有船上带的那几样没见过，才有；换走就会种', () => {
  const s = start(1), seeds = () => G.Farm.ORDER.filter((id) => G.Farm.CROPS[id].from === 'boat' && !s.farm.known[id]);
  s.bazaar.tokens = 15 * 200;
  for (let i = 0; i < 30; i++) { assert.notEqual(P.bags(s)[0].id, 'seed', '地还没开'); P.grab(s); }
  s.farm.at = 1;
  const had = seeds().length;
  assert.ok(had >= 5);
  for (let i = 0; i < 150 && seeds().length; i++) {
    const b = P.bags(s)[0], left = seeds();
    P.grab(s);
    assert.equal(seeds().length, left.length - (b.seed ? 1 : 0));
    if (b.seed) assert.equal(b.seed, left[0]);
  }
  assert.equal(seeds().length, 0, '五样都给到了');
  s.bazaar.tokens = 15 * 60;
  for (let i = 0; i < 60; i++) { const b = P.bags(s)[0]; assert.ok(!b.seed && b.give.length, b.id); P.grab(s); }
});

// ---------- 上新 ----------

test('换季上了新、还没去看过，才提；看过就不提了，下一季再提；铺子没开、都换齐了不提', () => {
  const s = start(1);
  assert.equal(P.news(s), true, '头一回：还没看过这一季的');
  P.look(s);
  assert.equal(P.news(s), false);
  s.day = 2;
  assert.equal(P.news(s), false);
  s.day = 3;
  assert.equal(P.news(s), true, '入冬了');
  s.bazaar.tokens = 9999;
  for (const g of P.shelf(s)) P.redeem(s, g.id);
  assert.equal(P.news(s), false, '都换齐了');
  s.day = 9;
  assert.equal(P.news(s), true);
  s.buildings.bazaar = 1;
  assert.equal(P.news(s), false, '大集两级才有彩头铺');
  // 隔了整整一年没来，又是秋天：还是新的
  const t = start(1);
  P.look(t);
  t.day = 24;
  assert.equal(P.news(t), true);
});

// ---------- 存档 ----------

test('玩完一把看得见奔头：还差几个换大奖；正好够换哪一样了，说得出名字', () => {
  const s = start(1);
  s.bazaar.tokens = 58;
  assert.deepEqual(P.goal(s), { name: '月亮椅', lack: 162 });
  assert.equal(P.reached(s, 10), '蛐蛐罐', '刚过五十五');
  assert.equal(P.reached(s, 3), '', '早就够了的不再说');
  s.bazaar.tokens = 230;
  assert.deepEqual([P.goal(s).lack, P.reached(s, 200)], [0, '月亮椅'], '一下够好几样，说最贵的');
  s.prize.got.pz_moon = 1;
  assert.deepEqual(P.goal(s), { name: P.def('osmanthus').name, lack: 0 }, '大奖换走了，奔下一样');
  for (const id of TABLE.autumn) s.prize.got[id] = 1;
  assert.equal(P.goal(s), null);
  s.bazaar.tokens = 26;
  assert.equal(P.reached(s, 5), G.DECOR.chime.name, '常备的那十样也算');
  s.buildings.bazaar = 1;
  assert.deepEqual([P.goal(s), P.reached(s, 5)], [null, ''], '铺子没开，不提');
});

test('没动过就是空的；写坏了的收拾干净，照样换得了', () => {
  const s = G.newState();
  assert.deepEqual(s.prize, P.blank());
  const bad = start(1);
  bad.prize = { got: { pz_rabbit: 3, nosuch: 5, pz_moon: 'x', gui: -1 }, bags: -7.5, rack: ['timber', 'timber', 7, 'nosuch', 'far:nowhere', 'deep'], seen: 'autumn' };
  const t = G.deserialize(G.serialize(bad));
  assert.deepEqual(t.prize, { got: { pz_rabbit: 3 }, bags: 0, rack: ['timber', 'deep'], seen: 0 });
  assert.equal(P.bags(t).length, 3);
  for (const junk of [null, 5, 'x', [], { got: [], rack: {} }]) {
    const q = start(1);
    q.prize = junk;
    const k = G.deserialize(G.serialize(q));
    k.bazaar.tokens = 999;
    assert.equal(P.bags(k).length, 3, JSON.stringify(junk));
    assert.equal(P.redeem(k, 'pz_rabbit'), 'ok', JSON.stringify(junk));
  }
});

test('老存档：摆设、彩头都在，多出来的这块是空的', () => {
  const s = start(31);
  s.tale.from = 7;
  s.bazaar.tokens = 333; s.bazaar.decor = { cat: 1, pipa: 1 };
  const raw = JSON.parse(G.serialize(s));
  delete (raw.state || raw).prize;
  const t = G.deserialize(JSON.stringify(raw));
  assert.deepEqual([t.bazaar.tokens, t.bazaar.decor, t.prize], [333, { cat: 1, pipa: 1 }, P.blank()]);
});
