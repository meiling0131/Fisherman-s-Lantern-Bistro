'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, grown } = require('./helpers');

const Z = G.Zhou;
const of = (kind) => Object.keys(G.HIS).filter((id) => G.HIS[id].kind === kind);
const JIN = ['zhu', 'xiabu', 'feng', 'zang', 'duanda', 'suo', 'yuebai', 'hongao'];
/** 他回来以后的第 n 天（1 是回来的第二天），早上。 */
function after(n, coins) {
  const s = fresh(3);
  s.tale.from = 1; s.tale.home = 24; s.day = 24 + n; s.coins = coins || 0;
  s.daily = G.newDaily(s.day);
  G.Year.clear(s);
  return s;
}
/** 他还在外头的第 day 天。 */
function before(day, coins) {
  const s = fresh(3);
  s.tale.from = 1; s.day = day || 9; s.coins = coins == null ? 1e6 : coins;
  s.daily = G.newDaily(s.day);
  G.Year.clear(s);
  return s;
}

// ---------- 有哪些 ----------

test('他头上戴的，哪一身都不是绿的', () => {
  const green = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return g > r + 12 && g > b + 12; };
  assert.ok(green('#4f7a4a'));
  for (const [id, { name, look }] of Object.entries(G.HIS)) assert.ok(!look.hatColor || !green(look.hatColor), `${id} ${name} 配了顶绿帽子`);
});

/** 布庄后来一对一对上的那十身不算在里头，它们见 cloth.test.js。 */
const robes = () => of('robe').filter((id) => !(G.CLOTHES[G.HIS[id].pair] || {}).rack);
test('原先十四身衣裳、七顶帽子、九样手里拿的，一样不少', () => {
  assert.deepEqual(robes(), JIN.concat(['jinpao', 'hufu', 'dachang', 'xipao', 'jinshi', 'shenyi']));
  assert.deepEqual(of('hat').sort(), ['caomao', 'dongpo', 'douliu', 'flowerhat', 'futou', 'lunjin', 'zhanmao']);
  assert.deepEqual(of('hold').sort(), ['denglong', 'kite', 'lotusleaf', 'rabbitlamp', 'shujuan', 'tanghulu', 'youzhi', 'yugan', 'zheshan']);
  assert.deepEqual(JIN.filter((id) => G.HIS[id].from !== 'jin'), []);
  for (const id of ['jinpao', 'hufu', 'dachang', 'xipao']) assert.equal(G.HIS[id].from, 'mart', id);
  for (const id of ['jinshi', 'shenyi']) assert.equal(G.HIS[id].from, 'gift', id);
  assert.deepEqual(Object.keys(G.HIS).filter((id) => G.HIS[id].from === 'prize').sort(), ['flowerhat', 'kite', 'lotusleaf', 'rabbitlamp']);
});

test('名字、编号不和她的重；标签都认得，跟她哪身成对照规格那张表', () => {
  const hers = Object.assign({}, G.CLOTHES, G.HATS), names = Object.values(hers).map((q) => q.name);
  for (const [id, it] of Object.entries(G.HIS)) {
    assert.ok(!hers[id], id);
    assert.ok(!names.includes(it.name) || it.name === '蓑衣' || it.name === '过年的红袄', it.name);
    assert.ok(it.tags.length, id + ' 没有标签');
    for (const t of it.tags) assert.ok(G.Wear.TAGS[t], id + ' ' + t);
    assert.ok(it.desc && it.desc.length <= 22, id + '：' + it.desc);
    if (['jin', 'mart'].includes(it.from)) assert.ok(Number.isInteger(it.coins) && it.coins > 0, id);
    else assert.ok(!it.coins, id + ' 不卖');
  }
  const all = Object.values(G.HIS).map((q) => q.name);
  assert.equal(new Set(all).size, all.length);
  const pair = { zhu: 'bamboo', xiabu: 'lotus', feng: 'maple', zang: 'plum', duanda: 'captain', suo: 'straw', yuebai: 'moon', hongao: 'newyear', jinpao: 'brocade', hufu: 'desert', dachang: 'fur', xipao: 'bride', jinshi: 'scholar' };
  for (const id of robes()) assert.equal(G.HIS[id].pair || '', pair[id] || '', id);
  const tags = { zhu: 'spring', xiabu: 'summer', feng: 'autumn', zang: 'winter', duanda: 'sea', suo: 'rain', yuebai: 'fest', hongao: 'joy fest winter', jinpao: 'joy fest', hufu: 'autumn fest', dachang: 'snow winter', xipao: 'joy', jinshi: 'exam', shenyi: 'exam' };
  for (const id of robes()) assert.deepEqual(G.HIS[id].tags, tags[id].split(' '), id);
});

test('衣裳的价钱跟她的同档：阿锦的从便宜到贵不过六千，布庄的跟成对那身一样贵', () => {
  for (const id of of('robe')) {
    const it = G.HIS[id], hers = G.CLOTHES[it.pair];
    if (it.coins && hers && hers.coins) assert.equal(it.coins, hers.coins, id);
  }
  for (const id of JIN) assert.ok(G.HIS[id].coins <= 6000, id);
  for (const id of of('hat').concat(of('hold'))) if (G.HIS[id].coins) assert.ok(G.HIS[id].coins >= 60 && G.HIS[id].coins <= 6000, id);
});

// ---------- 买、送、换 ----------

test('他在家：付了钱就换上；钱不够、有了的、送的、彩头铺的都买不成', () => {
  const s = after(1, 100), log = record('zhou:buy', 'zhou:wear');
  assert.equal(Z.buy(s, 'zhu'), 'poor');
  s.coins = 5000;
  assert.equal(Z.buy(s, 'zhu'), 'ok');
  assert.equal(s.coins, 5000 - G.HIS.zhu.coins);
  assert.deepEqual(Z.on(s), ['zhu', '', ''], '买了就换上');
  assert.equal(Z.buy(s, 'zhu'), 'have');
  s.coins = 1e6;
  assert.equal(Z.buy(s, 'shenyi'), 'gift');
  assert.equal(Z.buy(s, 'kite'), 'prize');
  assert.equal(Z.buy(s, 'nosuch'), 'gift', '没有这样东西');
  assert.equal(s.coins, 1e6);
  assert.deepEqual(log.map((x) => [x.evt, x.p.id]), [['zhou:buy', 'zhu'], ['zhou:wear', 'zhu']]);
});

test('布庄的在布庄买；大漠的、雪岭的先去过那儿；喜袍要等他回来', () => {
  const s = after(1, 1e6);
  assert.equal(Z.buy(s, 'jinpao'), 'mart', '阿锦那儿没有');
  assert.equal(Z.buy(s, 'jinpao', 'mart'), 'ok');
  assert.equal(Z.buy(s, 'zhu', 'mart'), 'jin', '布庄不卖阿锦的');
  assert.equal(Z.buy(s, 'hufu', 'mart'), 'lock');
  assert.ok(Z.whyNot(s, 'hufu').includes('月牙镇'));
  s.towns.sand.been = 1;
  assert.equal(Z.buy(s, 'hufu', 'mart'), 'ok');
  assert.ok(Z.whyNot(s, 'dachang').includes('云顶镇'));
  assert.equal(Z.whyNot(s, 'xipao'), '');
  const b = before(9);
  assert.equal(Z.buy(b, 'xipao', 'mart'), 'lock');
  assert.ok(Z.whyNot(b, 'xipao'));
});

test('衣裳空串是平常那身；帽子、手里拿的再点一下就放下；没有的穿不上', () => {
  const s = after(1, 1e5);
  assert.equal(Z.put(s, 'zhu'), false);
  for (const id of ['zhu', 'lunjin', 'zheshan', 'yugan']) assert.equal(Z.buy(s, id), 'ok', id);
  assert.deepEqual(Z.on(s), ['zhu', 'lunjin', 'yugan'], '后买的拿在手里');
  assert.equal(Z.put(s, 'lunjin'), true);
  assert.equal(Z.put(s, 'yugan'), true);
  assert.deepEqual(Z.on(s), ['zhu', '', '']);
  assert.equal(Z.put(s, ''), true);
  assert.deepEqual(Z.on(s), ['', '', '']);
  assert.equal(Z.put(s, 'zheshan'), true);
  assert.equal(s.zhou.hold, 'zheshan');
});

test('送他一样：报一声，送过的不再送，没有的不往存档里塞', () => {
  const s = after(1), log = record('zhou:got');
  assert.equal(Z.give(s, 'kite'), true);
  assert.equal(Z.give(s, 'kite'), false);
  assert.equal(Z.give(s, 'nosuch'), false);
  assert.equal(s.zhou.own.nosuch, undefined);
  assert.deepEqual(log.map((x) => x.p.id), ['kite']);
});

test('唱名那天的袍子：他回来那晚自己带回来；老存档读进来也有', () => {
  const s = before(24);
  assert.ok(!Z.has(s, 'jinshi'));
  s.tale.home = s.day;
  G.Sim.init(s);
  Z.update(0.1, s);
  assert.ok(Z.has(s, 'jinshi'));
  assert.deepEqual(Z.on(s), ['', '', ''], '不替他换上');
  const old = JSON.parse(G.serialize(after(3)));
  delete (old.state || old).zhou;
  const back = G.deserialize(JSON.stringify(old));
  assert.ok(Z.has(back, 'jinshi'));
  const early = JSON.parse(G.serialize(before(9)));
  delete (early.state || early).zhou;
  assert.ok(!Z.has(G.deserialize(JSON.stringify(early)), 'jinshi'), '还没回来的没有');
});

// ---------- 应景、成对 ----------

test('应景照她那张日历：下雨穿蓑衣、春天穿竹青', () => {
  const s = after(1);
  s.zhou.own = { suo: 1, zhu: 1, feng: 1, douliu: 1 };
  const sky = G.Year.sky;
  G.Year.sky = () => '小雨';
  try {
    assert.ok(G.Wear.today(s).includes('rain'));
    assert.equal(Z.fit(s), '');
    Z.put(s, 'suo');
    assert.ok(Z.fit(s).includes('蓑衣'));
    Z.put(s, '');
    Z.put(s, 'douliu');
    assert.ok(Z.fit(s).includes('斗笠'), '帽子也算');
  } finally { G.Year.sky = sky; }
});

test('成对：看她身上那身。晚市里两人都在，小费多半成；白天、有一个不在就不多', () => {
  const s = grown(26);
  s.tale.home = 24;
  s.zhou.own.zhu = 1; s.bazaar.clothes.bamboo = 1;
  Z.put(s, 'zhu');
  assert.equal(Z.pair(s), '');
  G.Wear.put(s, 'bamboo');
  assert.equal(Z.pair(s), 'zhu');
  s.clock = 12;
  assert.equal(Z.tip(s), 1, '他还没到门口');
  s.clock = 18.5;
  assert.equal(Z.tip(s), 1);
  G.Tale.update(1 / 30, s);
  assert.ok(G.Tale.zhou);
  assert.equal(Z.tip(s), 1.05);
  G.Town.at = 'sand';
  assert.equal(Z.tip(s), 1, '她出门去了');
  G.Town.at = '';
  G.Wear.put(s, '');
  assert.equal(Z.tip(s), 1);
  s.tale.home = 0;
  G.Wear.put(s, 'bamboo');
  assert.equal(Z.pair(s), '', '他还没回来，说不上成对');
});

test('结账时真的多半成', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/shop/restaurant.js'), 'utf8');
  assert.match(src, /G\.Zhou\.tip\(s\)/);
});

test('帮他搭一身：先挑跟她成对的，再挑应景的；有合适的才动', () => {
  const s = after(1, 1e6);
  assert.equal(Z.best(s), null, '一样都没有');
  s.zhou.own = { feng: 1, zhu: 1, zheshan: 1 };
  s.bazaar.clothes.maple = 1;
  G.Wear.put(s, 'maple');
  assert.equal(Z.best(s).robe, 'feng', '跟她成对');
  assert.equal(Z.dressUp(s), true);
  assert.equal(s.zhou.wear, 'feng');
});

// ---------- 他没回来的时候 ----------

test('没回来：做好了叠着，不穿在谁身上；托驿站捎去才算他的', () => {
  const s = before(9), log = record('zhou:send');
  assert.equal(Z.buy(s, 'zhu'), 'ok');
  assert.deepEqual(Z.on(s), ['', '', '']);
  assert.equal(Z.put(s, 'zhu'), false, '人不在跟前，换不了');
  assert.equal(Z.send(s, 'feng'), 'none');
  assert.equal(Z.send(s, 'zhu'), 'ok');
  assert.deepEqual(Z.on(s), ['zhu', '', '']);
  assert.equal(Z.send(s, 'zhu'), 'sent', '捎过了');
  assert.equal(s.zhou.sent.zhu, 9);
  assert.deepEqual(log.map((x) => x.p.id), ['zhu']);
  Z.buy(s, 'lunjin'); Z.send(s, 'lunjin');
  Z.buy(s, 'zang'); Z.send(s, 'zang');
  assert.deepEqual(Z.on(s), ['zang', 'lunjin', ''], '下船时身上就是最后寄的');
  s.tale.home = s.day; 
  assert.equal(Z.send(s, 'zhu'), 'home');
});

test('寄去的东西，第二天早上一句回话，一样一封；读过就收起来；他回来了就不用信了', () => {
  const s = before(9);
  Z.buy(s, 'zhu'); Z.send(s, 'zhu');
  Z.buy(s, 'lunjin'); Z.send(s, 'lunjin');
  assert.equal(Z.mail(s), null, '当天没有');
  s.day++;
  const m = Z.mail(s);
  assert.equal(m.id, 'zhu');
  assert.ok(m.lines.length >= 1);
  Z.read(s, 'zhu');
  assert.equal(Z.mail(s).id, 'lunjin');
  Z.read(s, 'lunjin');
  assert.equal(Z.mail(s), null);
  Z.buy(s, 'feng'); Z.send(s, 'feng');
  s.day++;
  assert.equal(Z.mail(s).id, 'feng');
  s.tale.home = s.day;
  assert.equal(Z.mail(s), null);
});

test('没回来的时候，单子上不提唱名的袍子、先生的深衣；学里那页也没有', () => {
  const s = before(9), list = ['robe', 'hat', 'hold'].flatMap((k) => Z.list(s, k));
  for (const id of ['jinshi', 'shenyi']) assert.ok(!list.includes(id), id);
  assert.ok(list.includes('zhu') && list.includes('xipao'));
  assert.equal(Z.kitBuy(s, 'bi'), 'away');
  assert.deepEqual(s.zhou.kit, {});
  const h = after(1);
  for (const id of ['jinshi', 'shenyi']) assert.ok(Z.list(h, 'robe').includes(id), id);
});

// ---------- 学里 ----------

test('学里十一样：照规格的次序，一样比一样贵，合着二十万上下', () => {
  assert.deepEqual(Object.keys(G.KIT), ['bi', 'mo', 'zhi', 'yan', 'shuxiang', 'shihe', 'tideng', 'shu', 'dengzi', 'zhong', 'wuding']);
  const coins = Object.values(G.KIT).map((k) => k.coins), all = G.sum(coins);
  assert.deepEqual(coins, coins.slice().sort((a, b) => a - b));
  assert.equal(new Set(coins).size, coins.length);
  assert.ok(all >= 190000 && all <= 210000, String(all));
  assert.ok(G.KIT.dengzi.wood > 0 && !G.KIT.dengzi.stone);
  assert.ok(G.KIT.wuding.wood > 0 && G.KIT.wuding.stone > 0);
  for (const [id, k] of Object.entries(G.KIT)) assert.ok(k.name && k.desc && k.desc.length <= 24, id);
});

test('置办一样：扣钱扣料，记下哪天，名声往上走；钱、料不够买不成，买过的不再买', () => {
  const s = after(1, 0), log = record('zhou:kit');
  assert.equal(Z.kitBuy(s, 'bi'), 'poor');
  s.coins = 1e6;
  assert.equal(Z.kitBuy(s, 'dengzi'), 'poor', '没有木料');
  assert.equal(s.coins, 1e6);
  s.wood = 1e4; s.stone = 1e4;
  assert.equal(Z.kitBuy(s, 'dengzi'), 'ok');
  assert.deepEqual([s.coins, s.wood], [1e6 - G.KIT.dengzi.coins, 1e4 - G.KIT.dengzi.wood]);
  assert.equal(Z.kitBuy(s, 'dengzi'), 'have');
  assert.equal(s.zhou.kit.dengzi, s.day);
  assert.ok(s.zhou.fame > 0);
  assert.deepEqual(log.map((x) => x.p.id), ['dengzi']);
});

/** 名声够了的那几件事，一件件都来过。 */
const settle = (s) => { while (Z.due(s)) Z.award(s); };

test('名声五档：一档一件事，只来一回；全套加几顿饭够得到顶', () => {
  assert.equal(Z.RANKS.length, 5);
  const at = Z.RANKS.map((r) => r.at);
  assert.deepEqual(at, at.slice().sort((a, b) => a - b));
  const s = after(1, 1e7), log = record('zhou:rank');
  s.wood = s.stone = 1e5; s.clock = 9;
  for (const id of Object.keys(G.KIT)) assert.equal(Z.kitBuy(s, id), 'ok', id);
  assert.ok(Z.rank(s) >= 4, '东西置办齐了至少四档：' + s.zhou.fame);
  let days = 0;
  while (Z.rank(s) < 5 && days++ < 40) Z.gain(s, 2);
  assert.equal(Z.rank(s), 5);
  assert.ok(days <= 10, '再送十来顿饭就到顶：' + days);
  assert.equal(log.length, 0, '名声到了，事还没来');
  assert.equal(G.Decor.owns(s, 'zhouwords'), false);
  settle(s);
  assert.deepEqual(log.map((x) => x.p.n), [1, 2, 3, 4, 5]);
  assert.deepEqual([s.inv.veg || 0, s.inv.egg || 0], [6, 4], '第二档：头一篮谢礼，当场收下');
  assert.ok(Z.has(s, 'shenyi'), '第四档：先生的深衣');
  assert.ok(G.Decor.owns(s, 'zhouwords'), '第三档：学生写的字');
  assert.ok(G.Decor.owns(s, 'zhouplaque'), '第五档：桃李匾');
  Z.gain(s, 50);
  settle(s);
  assert.equal(log.length, 5);
});

test('那几件事里都有他的话：他人在跟前才来，上学的白天、跟着出门的时候先等着', () => {
  const s = after(2);
  G.Sim.init(s);
  assert.equal(Z.off(s), false);
  s.zhou.fame = Z.RANKS[0].at;
  s.clock = 7; assert.equal(Z.due(s), 1, '早上还没出门');
  s.clock = 13; assert.equal(Z.due(s), 0, '在学里');
  s.clock = 18.2; G.Tale.zhou = { actor: G.Actor.create('resident', 0, 0) }; assert.equal(Z.due(s), 1, '回来点灯了');
  G.Tale.zhou = null;
  const off = after(1);
  off.zhou.fame = Z.RANKS[0].at; off.clock = 13;
  assert.equal(Z.due(off), 1, '歇课，整天都在');
  G.Town.mate = {}; assert.equal(Z.due(off), 0, '跟着出门了'); G.Town.mate = null;
  Z.award(off);
  assert.equal(Z.due(off), 0);
});

test('只买得起食盒的，光靠送饭也到得了顶', () => {
  const s = after(1, 13000);
  assert.equal(Z.kitBuy(s, 'shihe'), 'ok');
  let n = 0;
  while (Z.rank(s) < 5 && n++ < 200) Z.gain(s, 1);
  assert.equal(Z.rank(s), 5);
  assert.ok(n < 130, String(n));
});

// ---------- 食盒 ----------

/** 上学的日子，早上，出餐台上有菜，食盒买了。 */
function schoolday(dishes) {
  const s = after(2, 0);
  s.zhou.kit.shihe = 25;
  s.dishes = Object.assign({}, dishes || { big_soup: 6, salt_shrimp: 3 });
  s.clock = 7;
  return s;
}

test('食盒：早上装一样，从出餐台上拿走一份；一天一样；放假、没买食盒、过了钟点装不了', () => {
  const s = schoolday();
  assert.equal(Z.off(s), false);
  assert.equal(Z.whyPack(s), '');
  assert.equal(Z.pack(s, 'salt_shrimp'), true);
  assert.equal(s.dishes.salt_shrimp, 2);
  assert.equal(s.daily.zhou.lunch, 'salt_shrimp');
  assert.equal(Z.pack(s, 'big_soup'), false, '已经装了');
  assert.ok(Z.whyPack(s));
  const none = schoolday({ big_soup: 0 });
  assert.equal(Z.pack(none, 'big_soup'), false);
  assert.ok(Z.whyPack(none).length);
  const late = schoolday(); late.clock = 13;
  assert.equal(Z.pack(late, 'big_soup'), false);
  const bare = schoolday(); delete bare.zhou.kit.shihe;
  assert.equal(Z.pack(bare, 'big_soup'), false);
  const off = after(1); off.zhou.kit.shihe = 25; off.dishes = { big_soup: 5 }; off.clock = 7;
  assert.equal(Z.off(off), true);
  assert.equal(Z.pack(off, 'big_soup'), false);
});

test('装走的是最末一份：好的那几份跟着少，账不会对不上', () => {
  const s = schoolday({ big_soup: 1 });
  s.fine.big_soup = 1;
  assert.equal(Z.pack(s, 'big_soup'), true);
  assert.equal(s.dishes.big_soup, 0);
  assert.ok(!(s.fine.big_soup > 0));
});

test('天天照着多的装：挑出餐台上最多的；只剩一份的不动，等厨师添上', () => {
  const s = schoolday({ big_soup: 1, salt_shrimp: 1 });
  s.zhou.auto = 1;
  Z.autoPack(s);
  assert.equal(s.daily.zhou.lunch, '');
  s.dishes.salt_shrimp = 4;
  Z.autoPack(s);
  assert.equal(s.daily.zhou.lunch, 'salt_shrimp');
  assert.equal(s.dishes.salt_shrimp, 3);
  const off = schoolday(); off.zhou.auto = 0;
  Z.autoPack(off);
  assert.equal(off.daily.zhou.lunch, '');
});

test('傍晚回来说谁吃了：换着花样名声涨得多，连着两天一样少涨，三天一样孩子们抱怨、不涨', () => {
  const s = schoolday({ big_soup: 20, salt_shrimp: 20 }), log = record('zhou:fed');
  const day = (id) => { s.daily = G.newDaily(s.day); s.clock = 7; if (id) assert.equal(Z.pack(s, id), true); const f = s.zhou.fame; s.clock = 17.6; Z.back(s); return s.zhou.fame - f; };
  assert.deepEqual([day('big_soup'), day('big_soup'), day('big_soup')], [2, 1, 0]);
  assert.equal(day('salt_shrimp'), 2, '换一样又高兴了');
  assert.deepEqual(log.map((x) => x.p.mood), ['good', 'same', 'again', 'good']);
  assert.equal(day(''), 0);
  assert.equal(log.length, 5);
  assert.equal(log[4].p.mood, 'none', '空着去的，也说一句');
  for (const e of log) assert.ok(e.p.text && e.p.text.length <= 34, e.p.text);
  const f = s.zhou.fame;
  Z.back(s);
  assert.equal(s.zhou.fame, f, '一天只算一回');
});

test('吃得怎么样那句：她在跟前他当场就说；不在跟前，回头点他先说这句，只说一回', () => {
  const s = schoolday({ big_soup: 20 });
  G.Sim.init(s);
  const say = record('tale:chat'), him = () => { G.Tale.zhou = { actor: G.Actor.create('resident', 19 * G.TILE, 23 * G.TILE) }; return G.Tale.zhou.actor; };
  Z.pack(s, 'big_soup'); s.clock = 17.8;
  G.Actor.place(G.player, 22, 24); him();
  Z.back(s);
  assert.equal(say.length, 1); assert.equal(say[0].p.text, s.daily.zhou.said);
  assert.notEqual(Z.say(s), s.daily.zhou.said, '说过了，不再说');
  s.day += 1; s.daily = G.newDaily(s.day); s.clock = 7; s.daily.zhou.lunch = ''; assert.equal(Z.off(s), false); Z.pack(s, 'big_soup'); s.clock = 17.8;
  G.Actor.place(G.player, 50, 24); him();
  Z.back(s);
  assert.equal(say.length, 1, '隔得远，不喊');
  assert.equal(Z.say(s), s.daily.zhou.said);
  assert.notEqual(Z.say(s), s.daily.zhou.said);
  G.Tale.zhou = null;
});

// ---------- 路上背的、手里提的 ----------

test('背什么、提什么跟着时辰走：上学背书箱提食盒，傍晚提灯，到了门口都放下', () => {
  const s = after(2), was = G.Tale.zhou, walk = { path: [[1, 1]] };
  s.daily.weather = '晴'; s.zhou.own = { zheshan: 1, kite: 1 };
  try {
    G.Tale.zhou = { actor: walk, way: 'go' };
    assert.deepEqual(Z.carry(s), ['', '', ''], '什么都没置办');
    s.zhou.kit = { shuxiang: 1, shihe: 1, tideng: 1 };
    assert.deepEqual(Z.carry(s), ['', '', '', 'shuxiang'], '没装饭，不提空盒子');
    s.daily.zhou.lunch = 'congee';
    assert.deepEqual(Z.carry(s), ['', '', '', 'shuxiang', 'shihe']);
    s.zhou.hold = 'zheshan';
    assert.deepEqual(Z.carry(s), ['', '', 'zheshan', 'shuxiang', 'shihe'], '空着的那只手照样拿扇子');
    s.zhou.hold = 'kite';
    assert.deepEqual(Z.carry(s), ['', '', '', 'shuxiang', 'shihe'], '背上是书箱，纸鸢就不背了');
    G.Tale.zhou = { actor: walk };
    s.zhou.hold = 'zheshan';
    assert.deepEqual(Z.carry(s), ['', '', '', 'shuxiang', 'tideng', 'shihe'], '两只手都占着');
    G.Tale.zhou = { actor: { path: null } };
    assert.deepEqual(Z.carry(s), ['', '', 'zheshan'], '到了门口');
  } finally { G.Tale.zhou = was; }
});

test('下雨自己撑伞：有油纸伞才撑；手里那样挡得了雨，或者披着蓑衣，就不换', () => {
  const s = after(1), was = G.Tale.zhou, sky = G.Year.sky;
  G.Year.sky = () => '小雨'; G.Tale.zhou = { actor: { path: null }, way: 'off' };
  try {
    s.zhou.own = { zheshan: 1, suo: 1, lotusleaf: 1 }; s.zhou.hold = 'zheshan';
    assert.deepEqual(Z.carry(s), ['', '', 'zheshan'], '没有伞');
    s.zhou.own.youzhi = 1;
    assert.deepEqual(Z.carry(s), ['', '', 'youzhi']);
    s.zhou.hold = 'lotusleaf';
    assert.deepEqual(Z.carry(s), ['', '', 'lotusleaf']);
    s.zhou.hold = ''; s.zhou.wear = 'suo';
    assert.deepEqual(Z.carry(s), ['suo', '', '']);
    s.zhou.wear = ''; s.zhou.kit = { shuxiang: 1, shihe: 1, tideng: 1 }; s.daily.zhou.lunch = 'congee';
    G.Tale.zhou = { actor: { path: [[1, 1]] } };
    assert.deepEqual(Z.carry(s), ['', '', 'youzhi', 'shuxiang', 'tideng'], '一手伞一手灯，食盒收进书箱');
  } finally { G.Tale.zhou = was; G.Year.sky = sky; }
});

// ---------- 名声带来的事 ----------

test('学生送的字和匾，小屋三级起的后墙上挂得下', () => {
  for (const cot of [3, 4, 5]) for (const id of ['zhouwords', 'zhouplaque']) {
    const s = after(9);
    s.buildings.cottage = cot;
    G.Decor.give(s, id);
    const at = G.Decor.spot(s, id);
    assert.ok(at && G.Decor.put(s, id, at.x, at.y), `${id} 小屋 ${cot} 级`);
  }
});

test('束脩：第二档起隔几天早上送一回，走支线那条路进鱼篓', () => {
  const s = after(1);
  G.Sim.init(s);
  s.zhou.fame = Z.RANKS[1].at; s.zhou.rank = 1;
  let got = 0;
  for (let i = 0; i < 12; i++) { s.day++; s.daily = G.newDaily(s.day); if (Z.gifts(s)) got++; }
  assert.equal(got, 0, '头一篮还没送来过，往后的不先来');
  s.zhou.rank = 2;
  const days = [];
  for (let i = 0; i < 16; i++) { s.day++; s.daily = G.newDaily(s.day); Z.morning(s); if (Object.keys(s.daily.side).length) days.push(s.day); }
  assert.ok(days.length >= 3 && days.length <= 5, String(days));
  for (const id of Object.keys(s.daily.side)) assert.ok(G.ITEMS[id], id);
  assert.ok(days.every((d, i) => !i || d - days[i - 1] === days[1] - days[0]), '隔的天数一样');
});

test('歇课那天中午，孩子们来吃饭：点出餐台上最多的，不排队、不点名、不添乱', () => {
  const s = grown(26);
  s.tale.home = 25; s.day = 26; s.daily = G.newDaily(26);
  G.Sim.init(s);
  assert.equal(Z.off(s), true);
  s.zhou.fame = Z.RANKS[0].at; s.zhou.rank = 1;
  s.dishes = { big_soup: 9, salt_shrimp: 2 };
  s.open = true; s.clock = 12;
  G.customers.length = 0;
  for (let i = 0; i < 600; i++) { s.clock = 12 + i / 600; Z.kids(1 / 6, s); }
  const kids = G.customers.filter((c) => c.pupil);
  assert.ok(kids.length >= 2 && kids.length <= 4, String(kids.length));
  for (const c of kids) { assert.equal(c.easy, true); assert.equal(c.ask, 'big_soup'); assert.ok(c.table >= 0, '有空桌才来'); }
  const n = G.customers.length;
  for (let i = 0; i < 600; i++) Z.kids(1 / 6, s);
  assert.equal(G.customers.length, n, '来过一拨就不再来');
  const no = grown(26); no.tale.home = 25; no.zhou.fame = 0; no.open = true; no.dishes = { big_soup: 9 };
  G.customers.length = 0;
  for (let i = 0; i < 600; i++) Z.kids(1 / 6, no);
  assert.equal(G.customers.length, 0, '没到第一档不来');
});

// ---------- 放假、上学 ----------

/** 村子跑几个钟头，看他在哪儿。 */
function watch(s, from, to, look) {
  s.clock = from;
  for (let i = 0; i < 40000 && s.clock < to; i++) { G.Sim.tick(0.1, true); if (look) look(G.Tale.zhou && G.Tale.zhou.actor); }
}

test('放假那天：八点起整天在村里走动，去过不止一处，傍晚照旧点灯', () => {
  const s = grown(26);
  s.tale.home = 25; s.daily = G.newDaily(26);
  G.Sim.init(s);
  assert.equal(Z.off(s), true);
  const spots = new Set(), lamp = record('tale:lamp');
  watch(s, 6.5, 7.6, (a) => assert.equal(a, null, '八点前还在屋里'));
  let seen = 0, all = 0;
  watch(s, 8.3, 17, (a) => { all++; if (a) { seen++; spots.add(Math.round(a.x / 64) + ',' + Math.round(a.y / 64)); } });
  assert.ok(seen / all > 0.95, seen + '/' + all);
  assert.ok(spots.size >= 6, '走来走去：' + spots.size);
  watch(s, 17, 19);
  assert.equal(lamp.length, 1);
  const t = G.Actor.tileOf(G.Tale.zhou.actor);
  assert.deepEqual([t.x, t.y], [19, 23]);
});

test('上学的日子：早上从家门口走到村口，出了村就看不见；傍晚走回来', () => {
  const s = grown(27);
  s.tale.home = 25; s.daily = G.newDaily(27);
  G.Sim.init(s);
  assert.equal(Z.off(s), false);
  let first = null, last = null;
  watch(s, 6.5, 11, (a) => { if (a) { first = first || G.Actor.tileOf(a); last = G.Actor.tileOf(a); } });
  assert.ok(first && Math.abs(first.x - G.map.spots.home.x) <= 3, JSON.stringify(first));
  assert.ok(last.x >= 47, JSON.stringify(last));
  assert.equal(G.Tale.zhou, null, '去学里了');
  watch(s, 17.3, 17.6);
  assert.ok(G.Tale.zhou);
});

test('昨晚还站在门口的他，天亮了不算数：重新从家门口出来', () => {
  for (const [day, way] of [[26, 'off'], [27, 'go']]) {
    const s = grown(day);
    s.tale.home = 25; s.daily = G.newDaily(day);
    G.Sim.init(s);
    G.Tale.zhou = { actor: G.Actor.create('resident', 19 * 16 + 8, 23 * 16 + 8) };      // 傍晚那趟的，没写 way
    s.clock = 9.05;
    G.Zhou.update(1 / 30, s);
    assert.equal(G.Tale.zhou.way, way);
    const t = G.Actor.tileOf(G.Tale.zhou.actor);
    assert.ok(Math.abs(t.x - G.map.spots.home.x) <= 1 && Math.abs(t.y - G.map.spots.home.y) <= 1, JSON.stringify(t));
  }
});

test('跟着她出门、有归他的新鲜事：村里不再冒出一个他', () => {
  const s = grown(26);
  s.tale.home = 25; s.daily = G.newDaily(26);
  G.Sim.init(s);
  G.Town.mate = { actor: G.Actor.create('resident', 0, 0) };
  watch(s, 9, 10, (a) => assert.equal(a, null));
  G.Town.mate = null;
  watch(s, 10, 10.2);
  assert.ok(G.Tale.zhou, '回来了照旧');
  // 回来的第二天正赶上「学堂开学」：上午他在老树底下教书，那件事过了才闲下来
  const q = grown(25);
  q.tale.home = 24; q.daily = G.newDaily(25); q.days.seen = {}; q.clock = 6;
  G.Sim.init(q);
  assert.equal((G.Days.today(q) || {}).id, 'school');
  assert.equal(Z.off(q), true);
  watch(q, 8.2, 10.8, (a) => assert.equal(a, null));
  watch(q, 11.2, 12.2);
  assert.ok(G.Tale.zhou, '下课了');
});

// ---------- 存档 ----------

test('存了再读：样样都在；坏的收拾干净', () => {
  const s = after(5, 1e6);
  s.wood = s.stone = 1e5;
  Z.buy(s, 'zhu'); Z.buy(s, 'lunjin'); Z.buy(s, 'zheshan'); Z.kitBuy(s, 'shihe'); s.zhou.auto = 1;
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(Z.on(back), ['zhu', 'lunjin', 'zheshan']);
  assert.equal(back.zhou.kit.shihe, s.day);
  assert.equal(back.zhou.auto, 1);
  const raw = JSON.parse(G.serialize(s)), z = (raw.state || raw).zhou;
  Object.assign(z, { wear: 'nosuch', hat: 'zhu', hold: 7, fame: 'x', kit: { bi: 'a', nope: 3, mo: 4 }, own: { zhu: 1, bad: 1 }, sent: null, ate: 'x' });
  const fixed = G.deserialize(JSON.stringify(raw));
  assert.deepEqual(Z.on(fixed), ['', '', '']);
  assert.equal(fixed.zhou.fame, 0);
  assert.deepEqual(Object.keys(fixed.zhou.kit), ['mo']);
  assert.ok(fixed.zhou.own.zhu && !fixed.zhou.own.bad);
  assert.deepEqual(fixed.zhou.sent, {});
  assert.deepEqual(fixed.zhou.ate, []);
});

test('刚开的新档还是空档：不会被当成有进度', () => {
  assert.equal(G.isBlank(G.newState()), true);
});
