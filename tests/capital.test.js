'use strict';
// 京城：阿舟回来以后才听说；一片一片打开；小吃、灯谜、号舍的墙、替老丁喊、糊得正好、擂台；五段故事；大按钮从头领到尾。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, grown, record, roam } = require('./helpers');
require('../js/art/capitalbook.js');      // 话和手感跟着画晚到，这儿先装上

const T = 16, O = G.Outing, K = G.Capital, A = G.Arena, TOWN = G.TOWNS.capital, AREAS = Object.keys(TOWN.out.areas), AT = { x: 0, y: 0 }, BOOK = K.book;
const me = (s) => s.towns.capital;
G.Tale.show = null;

/** 阿舟回来了，信也读过了，人在京城。 */
function begin(day = 40, seed) {
  const s = grown(day, seed);
  s.tale.home = 28;
  s.side.seen.capital1 = day * 24 - 20;
  assert.equal(G.Town.go('capital'), true, G.Town.why(s, 'capital'));
  return s;
}
/** 每一片都开了、故事讲完了的一局。 */
function wide(seed) { const s = begin(40, seed); for (const a of AREAS) me(s).open[a] = 9; for (const q of G.Side.ARCS.find((a) => a.id === 'capital').steps) s.side.seen[q.id] = 24; for (const t of TOWN.out.talks) me(s).said[t.id] = 9; O.relay(s); return s; }
const things = (act) => G.map.objects.filter((o) => o.act === act);
const run = (sec, dt = 1 / 30) => { for (let t = 0; t < sec - 1e-9; t += dt) G.Sim.update(dt); };
function press(o) { const at = G.Map.standTile(G.map, o, G.player.x, G.player.y); G.Actor.place(G.player, at.x, at.y); return G.Sim.act(); }
const next = (s, days = 1) => { G.Town.back(); s.day += days; s.daily.out = {}; s.clock = 12; assert.equal(G.Town.go('capital'), true, G.Town.why(s, 'capital')); };
const name = (it) => BOOK.called[it] || (G.ITEMS[it] || G.RECIPES[it] || G.FURNITURE[it]).name;

// ---------- 他回来以前 ----------

test('他回来以前，哪儿都不提京城这一处；回来三天以后，一早来了封信，驿站才列出来', () => {
  const s = grown(20);
  for (const a of G.Side.ARCS) if (a.apart && a.id !== 'capital') for (const q of a.steps) s.side.seen[q.id] = 1;      // 别的新地方也在等着开头，先当早讲过了
  for (const home of [0, 18]) { s.tale.home = home; G.Side.check(s); assert.deepEqual([G.Town.known(s, 'capital'), G.Town.list(s).includes('capital'), G.Side.list(s).some((q) => q.id === 'capital')], [false, false, false], `回来在第 ${home} 天`); }
  for (const id of ['capitalhead']) assert.ok(G.Town.unheard(s, G.FISH[id]), '鱼册里先别列');
  for (const id of G.RECIPE_ORDER.filter((k) => G.RECIPES[k].town === 'capital')) assert.ok(G.Town.unheard(s, G.RECIPES[id]) && !G.Cooking.learnt(s, id), id);
  assert.equal(G.Town.go('capital'), false);
  s.day = 21; s.clock = 7; G.Side.check(s);
  G.Sim.init(s); s.clock = 7;
  const r = G.map.restaurant; G.Actor.place(G.player, r.door[0].x, r.door[0].y);
  s.buildings.road = 2;
  assert.notEqual(G.Side.due(s), 'capital1', '东山路还没修到能坐车去的那一级，信先不来');
  s.buildings.road = 3;
  assert.equal(G.Side.due(s), 'capital1');
  G.Side.play('capital1');
  assert.ok(G.Town.known(s, 'capital') && G.Town.list(s).includes('capital'));
});

test('两个人一起去；点他，说眼前这一片的话；头一回走进哪一片，他一句她一句，一趟换一段', () => {
  const s = begin(), log = record('capital:say');
  assert.ok(G.Town.mate);
  assert.equal(K.where(s), 'gate');
  run(4);
  assert.deepEqual(log.map((e) => [e.p.spot, e.p.who]), [['gate', 0], ['gate', 1]]);
  assert.deepEqual(TOWN.mateSays(s).slice(0, 2), BOOK.says.gate);
  run(8);
  assert.equal(log.length, 2, '一趟只说一回');
  assert.deepEqual(Object.keys(BOOK.says).sort(), Object.keys(BOOK.banter).sort());
  for (const k of Object.keys(BOOK.banter)) { assert.ok(BOOK.banter[k].length >= 3 && BOOK.says[k].length >= 2, k); for (const p of BOOK.banter[k]) assert.ok(p.length === 2 && p.every((t) => t.length <= 22), p.join('/')); }
});

// ---------- 话 ----------

test('街上每条话都有词：短，谁说的都有脸，二选一都接得上；没有哪个问题重了名', () => {
  const faces = new Set(TOWN.folk.concat(TOWN.master).map((f) => f.name).concat('', G.Story.HER, G.Story.HIM)), asks = new Set(TOWN.out.talks.map((t) => t.id));
  assert.deepEqual(Object.keys(BOOK.talks).sort(), TOWN.out.talks.map((t) => t.id).sort());
  const check = (list, id) => list.reduce((n, l) => {
    if (l.ask) { assert.ok(l.opts.length === 2 && l.opts.every((q) => q.length <= 14) && !asks.has(l.ask), `${id}：${l.ask}`); asks.add(l.ask); return n; }
    if (l.lines) return n + check(l.lines, id);
    assert.ok(faces.has(l[0]) && l[1].length <= 30, `${id}：${l[0]}：${l[1]}`);
    return n + 1;
  }, 0);
  for (const id of Object.keys(BOOK.talks)) { const n = check(BOOK.talks[id], id); assert.ok(n >= 6 && n <= 14, `${id} ${n} 句`); }
  check(BOOK.note, 'note');
});

test('五段故事：一句不超过三十四个字，一段不超过十五句，每段都有一处二选一', () => {
  const s = grown(), all = ['capital1', 'capital2', 'capital3', 'capital4', 'capital5'];
  for (const id of all) {
    const lines = G.Lore.scene(id, s), heard = lines.filter((l) => !l.if || l.if[1] === 0);
    assert.ok(lines.some((l) => l.pick), id);
    assert.ok(heard.length <= 15, `${id} ${heard.length} 句`);
    for (const l of lines) for (const t of [].concat(l.text)) assert.ok(t.length <= (l.pick ? 14 : 34), t);
  }
});

// ---------- 小吃 ----------

test('四个摊子十二样，一天尝三样；尝过就记着；钱不够、吃不下都说得出', () => {
  const s = begin(), { coins } = s;
  assert.deepEqual([things('capitalsnack').map((o) => o.id), BOOK.snacks.length, new Set(BOOK.snacks.map((q) => q.name)).size], [[0, 1, 2, 3], K.SNACKS, K.SNACKS]);
  for (const q of BOOK.snacks) assert.ok(q.say.length >= 2 && q.say.every(([who, t]) => ['', '阿渔', '阿舟'].includes(who) && t.length <= 26), q.name);
  assert.deepEqual([K.eat(s, 0), K.eat(s, 0), K.eat(s, 4), K.eat(s, 7), K.eat(s, 8)], ['new', 'again', 'new', 'new', 'full']);
  assert.equal(coins - s.coins, K.price(0) + K.price(4) + K.price(7));
  assert.deepEqual([K.count(s, 'snack'), K.ate(s)], [3, 3]);
  next(s);
  s.coins = 0;
  assert.deepEqual([K.ate(s), K.eat(s, 1)], [0, 'poor']);
  s.coins = 500;
  assert.deepEqual([K.eat(s, 0), K.eat(s, 1)], ['ok', 'new']);
});

test('尝够八样，小六教艾窝窝；样样尝遍，草靶子归你', () => {
  const s = wide(), said = me(s).said;
  delete said.wowo; delete said.straw;
  me(s).bag.snack = 0b1111111;
  assert.equal(O.wants(s, 'capitalliu'), null);
  me(s).bag.snack = 0b11111111;
  O.tell(s, O.wants(s, 'capitalliu'));
  assert.ok(s.known.capitalwowo && !O.wants(s, 'capitalliu'));
  me(s).bag.snack = (1 << K.SNACKS) - 1;
  O.tell(s, O.wants(s, 'capitalliu'));
  assert.ok(G.Decor.owns(s, 'capitalstraw'));
});

// ---------- 灯谜 ----------

test('二十八条谜，谜底各不相同，都是游戏里有的东西；四样里只有一样对', () => {
  assert.equal(BOOK.riddles.length, K.RIDDLES);
  assert.ok(K.RIDDLES >= 24 && K.RIDDLES <= 30);
  assert.equal(new Set(BOOK.riddles.map((q) => q.a[0])).size, K.RIDDLES);
  for (const q of BOOK.riddles) {
    assert.ok(q.a.length === 4 && new Set(q.a).size === 4 && q.a.every((it) => name(it)), q.q);
    assert.ok(q.q.length <= 22 && q.hint.length <= 14 && !q.q.includes(name(q.a[0])), q.q);
  }
});

test('天黑才猜：头一条是他当年那条，一晚三条；猜错不罚，猜中给东西，三条都中添一只锦囊；没猜过的先挂', () => {
  const s = wide();
  s.clock = 17;
  const o = things('capitalriddle')[0], acts = TOWN.out.acts.capitalriddle;
  assert.equal(acts.call(s, o), '');
  s.clock = 19;
  assert.equal(acts.call(s, o), '猜灯谜 0/3');
  const seen = [];
  for (let night = 0; night < 10; night++) {
    const list = K.tonight(s);
    assert.equal(new Set(list).size, 3);
    if (!night) assert.equal(list[0], 0);
    for (const i of list) {
      const { coins } = s, wrong = K.guess(s, i, BOOK.riddles[i].a[2], AT);
      assert.deepEqual([wrong, s.coins], [null, coins]);
      const got = K.guess(s, i, BOOK.riddles[i].a[0], AT);
      assert.ok(got.length >= 1);
      if (i === list[2]) assert.ok(got.some((q) => q.it === 'pepper'), '锦囊');
      seen.push(i);
    }
    assert.deepEqual([K.left(s), K.tonight(s)], [[], list], '猜中的今晚还挂着');
    s.day++; s.daily.out = {};
  }
  assert.deepEqual([new Set(seen.slice(0, 27)).size, new Set(seen).size], [27, K.RIDDLES], '全猜过一遍，才挂旧的');
  assert.equal(K.count(s, 'riddle'), K.RIDDLES);
});

test('天黑了夜市的摊子才摆；茶摊上坐一坐，就到了掌灯的时候，家里照常过', () => {
  const s = wide();
  me(s).open.night = 0; me(s).open.wall = 0; s.clock = 15;
  assert.equal(K.waits(s), false, '夜市没开，不用等');
  me(s).open.night = 38;
  O.relay(s);
  assert.equal(things('swap').length, 0);
  assert.equal(K.waits(s), true);
  press(things('capitaltea')[0]);
  run(0.2);
  assert.ok(s.clock > 18 && s.clock < 18.3, `${s.clock}`);
  assert.deepEqual([K.waits(s), things('swap').length, G.Town.at], [false, 1, 'capital']);
});

test('店里没人照应，大按钮不劝她一坐坐到天黑，误了生意；专为看城墙上那盏灯来的，过了午市才劝', () => {
  const s = wide(), was = G.Sim.staffed, call = (clock, staff) => { s.clock = clock; G.Sim.staffed = () => staff; return O.called(s, things('capitaltea')[0]); };
  G.map.objects = things('capitaltea');                                      // 别的都看过了
  try {
    assert.deepEqual([call(9, true), call(15, true)], ['喝碗茶，歇到掌灯', '喝碗茶，歇到掌灯'], '店里有人');
    assert.deepEqual([call(9, false), call(15, false)], ['', ''], '店里没人');
    delete s.side.seen.capital5;
    assert.deepEqual([call(9, false), call(15, false)], ['', '喝碗茶，歇到掌灯'], '灯只有天黑才看得见');
  } finally { G.Sim.staffed = was; }
});

test('故事的下一段就在这儿、只差天黑：别的都忙完了，大按钮领她过去坐下等，一坐到天黑就讲，不催她先回村', () => {
  const s = wide(), was = G.Sim.staffed, lamp = things('capitallamp')[0];
  delete s.side.seen.capital5;
  for (const q of TOWN.out.sights) me(s).seen[q.id] = 9;
  G.map.objects = [lamp];                                                   // 别的都看过了，茶摊也不在
  try {
    G.Sim.staffed = () => false; s.clock = 9;
    assert.deepEqual([G.Side.dusk(s), O.guide(s)], [{ who: 'capitallamp', at: 18 }, null], '午市还没开，店里没人，不劝');
    assert.equal(s.clock, 9, '只是问问，钟点没动');
    assert.notEqual(O.handy(lamp).label, '坐下等天黑');
    s.clock = 15;
    assert.deepEqual([O.guide(s).label, O.guide(s).obj, O.handy(lamp).label], ['坐下等天黑', lamp, '坐下等天黑']);
    const log = record('out:linger');
    press(lamp);
    assert.ok(s.clock >= 18 && s.clock < 18.2, `${s.clock}`);
    assert.deepEqual([log.length, G.Side.past(s, 'capital5'), G.Side.dusk(s)], [1, true, null]);
  } finally { G.Sim.staffed = was; }
});

// ---------- 贡院 ----------

test('号舍的墙：十二处一处一处看，捡着一支秃笔、一只鸽哨；看全了自己也刻一样，只刻一回', () => {
  const s = wide();
  assert.equal(BOOK.wall.length, K.MARKS);
  for (const q of BOOK.wall.concat(BOOK.lamp)) assert.ok(q.at[0] > 6 && q.at[0] < 144 && q.at[1] > 6 && q.at[1] < 98 && q.what.length <= 40, q.what);
  for (const [i, a] of BOOK.wall.entries()) for (const b of BOOK.wall.slice(i + 1).concat(BOOK.lamp)) assert.ok(G.dist(...a.at, ...b.at) > 18, `${a.pic} 挨着 ${b.pic || '灯'}`);
  assert.equal(K.carve(s, 0), false, '没看全先不刻');
  const got = BOOK.wall.flatMap((_, i) => K.see(s, i, AT));
  assert.deepEqual(got.map((q) => q.it), ['capitalbrush', 'capitalwhistle']);
  assert.equal(K.see(s, 3, AT), null);
  assert.deepEqual([K.carve(s, 2), K.carve(s, 0), me(s).bag.mark], [true, false, 3]);
});

test('秃笔还给纪先生，换一幅多了一点的字；鸽哨还给崔大爷', () => {
  const s = wide(), { said, bag } = me(s);
  for (const id of ['brush', 'whistle']) delete said[id];
  assert.equal(O.wants(s, 'capitalji'), null);
  bag.capitalbrush = bag.capitalwhistle = 1;
  O.tell(s, O.wants(s, 'capitalji')); O.tell(s, O.wants(s, 'capitalcui'));
  assert.deepEqual([bag.capitalbrush, bag.capitalwhistle], [0, 0]);
  assert.ok(G.Decor.owns(s, 'capitalscroll'));
});

// ---------- 桥头 ----------

/** 照着 when(g) 喊完一回，返回叉中几下。 */
function shout(when) { const g = K.cast(); for (let t = 0; t < 90 && !g.done; t += 1 / 60) { if (g.fish && !g.shout && !g.stab && when(g)) K.shout(g); K.flow(g, 1 / 60); } assert.ok(g.done && g.log.length === K.FORK.FISH, `${g.log}`); return g; }

test('替老丁喊：算上他慢半拍、偏左一点，提前喊才叉得中；对着叉子喊，准差一点', () => {
  G.setSeed(3);
  assert.equal(shout((g) => g.fish.x >= K.cue(g)).hits, 5);
  assert.equal(shout((g) => g.fish.x >= K.FORK.AIM).hits, 0, '等鱼到了叉子底下才喊，晚了');
  assert.equal(shout((g) => g.fish.x >= 5).hits, 0, '一露头就喊，早了');
  assert.deepEqual(shout(() => false).log, Array(5).fill('pass'));
  const early = shout((g) => g.fish.x >= K.cue(g) - 12);
  assert.ok(early.log.every((q) => q === 'near'), `${early.log}`);
});

test('头一回叉中：他把鱼放了，叉子归你；一天给一条他自己买的鱼', () => {
  const s = wide(), had = G.Town.have(s, 'capitalhead');
  delete me(s).said.caught;
  assert.deepEqual([K.landed(s, 0, AT), O.wants(s, 'capitalding')], [[], null]);
  assert.deepEqual([K.landed(s, 2, AT).map((q) => q.it), K.landed(s, 1, AT)], [['capitalhead'], []]);
  assert.equal(G.Town.have(s, 'capitalhead'), had + 1);
  O.tell(s, O.wants(s, 'capitalding'));
  assert.ok(G.Decor.owns(s, 'capitalspear'));
});

// ---------- 灶房 ----------

test('糊得正好：松早了是生的、金黄，松晚了是炭；正好那一段够手松开', () => {
  const C = K.CHAR, fry = (v) => { const g = K.fry(); g.hold = true; let t = 0; while (g.v < v && !g.done) { K.sear(g, 1 / 60); t += 1 / 60; } g.hold = false; K.sear(g, 1 / 60); return { how: g.done, t }; };
  G.setSeed(5);
  assert.deepEqual([0.1, 0.5, 0.78, 0.95, 9].map((v) => fry(v).how), ['raw', 'gold', 'just', 'coal', 'coal']);
  const wide = fry(C.JUST - 0.001).t - fry(C.GOLD + 0.001).t;
  assert.ok(wide > 0.3 && wide < 0.9, `正好那一段 ${wide.toFixed(2)} 秒`);
  const g = K.fry(); for (let i = 0; i < 60; i++) K.sear(g, 1 / 60);
  assert.equal(g.done, '', '还没按，就等着');
});

test('看了墙上的方子就会做糊了的鱼；掌柜求过她以后才接着糊，一天头一回有彩头，另包一份给老秦', () => {
  const s = wide(), call = (act) => O.called(s, things(act)[0]);
  delete s.side.seen.capital4; delete me(s).open.wall; delete me(s).said.wall;
  assert.equal(call('capitalnote'), '看墙上的方子');
  press(things('capitalnote')[0]);
  assert.ok(s.known.capitalburnt && G.Cooking.unlocked(s, 'capitalburnt'));
  assert.equal(call('capitalnote'), '');
  assert.equal(call('capitalstove'), '');
  s.side.seen.capital4 = 24;
  assert.match(call('capitalstove'), /金榜鱼/);
  assert.deepEqual([K.serve(s, AT).map((q) => q.it), K.serve(s, AT)], [['coins', 'capitalparcel'], []]);
  O.tell(s, O.wants(s, 'capitalqin'));
  assert.deepEqual([me(s).bag.capitalparcel, !!me(s).open.wall], [0, true]);
  s.daily.out = {};
  assert.deepEqual(K.serve(s, AT).map((q) => q.it), ['coins'], '城墙开了，不用再包');
});

// ---------- 擂台 ----------

/** 料备齐了。 */
const stock = (s) => { for (const it of Object.keys(G.ITEMS)) s.inv[it] = 30; for (const id of G.RECIPE_ORDER) if (!G.RECIPES[id].odd) s.known[id] = 1; return s; };

test('擂台：头一回一到就有，题目是鱼；比过一回隔六天；没比之前题目不换，几回下来题目不重样', () => {
  const s = stock(wide()), names = [];
  assert.equal(A.wait(s), 0);
  for (let i = 0; i < A.THEMES.length; i++) {
    const t = A.theme(s);
    s.day++; assert.equal(A.theme(s), t, '拖一天，题目还是那个');
    names.push(t.id);
    const [d] = A.dishes(s);
    assert.ok(A.cook(s, d.id));
    A.judge(s, d.id, 1, AT);
    assert.deepEqual([A.wait(s), A.cook(s, d.id)], [6, false]);
    s.day += 6;
    assert.equal(A.wait(s), 0);
  }
  assert.equal(names[0], 'fish');
  assert.equal(new Set(names).size, A.THEMES.length);
});

test('每个题目都有对得上的菜；分数照价钱、火候、对题算，挑菜的时候就看得见前两样', () => {
  const s = stock(wide());
  for (const t of A.THEMES) assert.ok(G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id) && t.is(id)).length >= 2, t.name);
  const list = A.dishes(s), top = list[0];
  assert.ok(top.fit === 10 && top.dear >= 8 && !top.lack);
  for (const d of list.slice(0, 6)) { const m = A.marks(s, d.id, 1); assert.deepEqual([m[0], m[2]], [d.dear, d.fit]); }
  assert.ok(A.marks(s, top.id, 0)[1] < A.marks(s, top.id, 1)[1] && A.marks(s, top.id, 1)[1] < A.marks(s, top.id, 2)[1]);
  s.craft[top.id] = 99;
  assert.equal(A.marks(s, top.id, 2)[1], 10, '拿手菜，火候满分');
  s.inv = {};
  assert.ok(A.dishes(s).every((d) => d.lack));
  assert.equal(A.cook(s, top.id), false);
});

test('下料只下一份；头名有匾，匾只给一回；闷师傅输一回长几分；末一名也有彩头', () => {
  const s = stock(wide()), id = 'berry_char', had = s.inv.char;
  assert.ok(A.cook(s, id));
  assert.equal(s.inv.char, had - 1);
  const a = A.judge(s, id, 2, AT);
  assert.deepEqual([a.rank, a.plaque, me(s).bag.plaque, me(s).bag.wins, a.rows.length], [0, true, 1, 1, 4]);
  assert.ok(a.got.some((q) => q.it === 'coins') && a.got.length >= 2);
  const mo = (r) => r.rows.find((q) => q.who === 'mo').sum, first = mo(a);
  for (const q of a.rows) assert.ok(q.marks.length === 3 && q.sum === G.sum(q.marks) && q.marks.every((v) => v >= 1 && v <= 10));
  assert.equal(a.rows.find((q) => q.who === 'liu').sum, 18);
  s.day += 6;
  const b = A.judge(s, id, 2, AT);
  assert.ok(!b.plaque && mo(b) > first);
  s.day += 6;
  const c = A.judge(s, 'big_soup', 0, AT);
  assert.ok(c.rank >= 2 && c.got.some((q) => q.it === 'coins' && q.n > 0));
  assert.equal(me(s).bag.top, 1, '最好的名次留着');
});

test('同分算她在前；赢过闷师傅两回，他开口说一个字，烤鸭就会做了', () => {
  const s = stock(wide());
  delete me(s).said.duck;
  let tie = 0;
  for (let i = 0; i < 40; i++) for (const id of ['grilled_fish', 'steamed_bass', 'catfish_pot', 'cumin_loach']) for (const g of [0, 1, 2]) {
    const r = A.judge(s, id, g, AT), mine = r.rows[r.rank];
    s.day += 6; me(s).bag.wins = 0;
    if (r.rows.some((q) => q !== mine && q.sum === mine.sum)) { tie++; assert.ok(r.rows.filter((q) => q.sum === mine.sum)[0] === mine); }
  }
  assert.ok(tie > 0);
  me(s).bag.wins = 1; assert.equal(O.wants(s, 'capitalmo'), null);
  me(s).bag.wins = 2;
  O.tell(s, O.wants(s, 'capitalmo'));
  assert.ok(s.known.capitalduck);
});

// ---------- 跟别处扣上 ----------

test('支线等在掌勺的跟前，动作键照步子上写的说：递食盒那回是「递上食盒」，没写的是「搭话」', () => {
  const s = begin();
  assert.equal(G.Side.due(s, 'capitalhu'), 'capital2');
  assert.equal(G.Town.handy(things('master')[0]).label, '搭话');
  assert.equal(G.Side.verb('camel5'), '递上食盒');
});

test('「糊了的鱼」讲完，京城来的客人多半成；看全了景的另算', () => {
  const s = begin(), before = O.fame(s, 'capital');
  assert.equal(before, 0);
  for (const q of G.Side.ARCS.find((a) => a.id === 'capital').steps) s.side.seen[q.id] = 24;
  assert.equal(O.fame(s, 'capital'), 0.05);
  for (const q of TOWN.out.sights) me(s).seen[q.id] = 20;
  assert.ok(O.fame(s, 'capital') > 0.07);
  assert.deepEqual(['sand', 'snow'].map((id) => O.fame(s, id)), [0, 0], '别处的不变');
});

// ---------- 大按钮催什么 ----------

test('大按钮只催眼下做得成的：钱不够不催小吃；一道料也凑不齐不催擂台，走过去照旧点得开，看得见差什么', () => {
  const s = stock(wide()), call = (act) => O.called(s, things(act)[0]), log = record('ui:open');
  s.coins = K.price(0) - 1;
  assert.equal(call('capitalsnack'), '', '钱不够');
  s.coins = K.price(0);
  assert.match(call('capitalsnack'), /尝小吃/);
  me(s).bag.snack = 0b11;
  assert.equal(call('capitalsnack'), '', '买得起的都尝过了');
  assert.match(call('capitalfair'), /上擂台/);
  s.inv = {};
  assert.equal(call('capitalfair'), '', '一道也做不成');
  assert.equal(TOWN.out.acts.capitalfair.handy(s).label, '上擂台');
  press(things('capitalfair')[0]);
  assert.deepEqual(log.map((e) => e.p.panel), ['capitalfair']);
  assert.ok(A.dishes(s)[0].lack);
  const id = G.RECIPE_ORDER.find((k) => G.Cooking.unlocked(s, k));
  s.inv = Object.assign({}, G.RECIPES[id].needs); s.day++; s.daily.out = {};
  assert.match(call('capitalfair'), /上擂台/, '有一道齐了就催');
});

test('小吃、墙上的字、替老丁喊、糊一条、灯谜、擂台：今天领去过一趟，玩没玩成都不再催；隔天接着催', () => {
  const s = stock(wide()), at = { capitalriddle: 19 }, ask = (act) => { s.clock = at[act] || 12; return O.called(s, things(act)[0]); };
  for (const day of [0, 1]) {
    for (const act of ['capitalsnack', 'capitalcell', 'capitalfork', 'capitalstove', 'capitalriddle', 'capitalfair']) {
      assert.ok(ask(act), `${act} 第 ${day} 天该催`);
      press(things(act)[0]);
      assert.equal(ask(act), '', `${act} 去过了还在催`);
    }
    assert.ok(ask('capitalsnack') === '' && O.called(s, things('capitalsnack')[1]), '换一个摊子照样催');
    next(s);
  }
});

test('家里什么也没有，兜里也没钱：大按钮照样一样一样领，不会在哪一处来回转', () => {
  const s = grown(40, 5), quiet = Object.fromEntries(['snack', 'riddle', 'wall', 'fork', 'char', 'fair'].map((k) => ['capital' + k, () => {}]));      // 小窗打开就关上，什么也不做
  s.tale.home = 28; s.side.seen.capital1 = 39 * 24; s.inv = {}; s.coins = 0; s.wood = 0;
  const { trips, stuck } = roam('capital', s, 6, quiet);
  assert.equal(stuck, '', JSON.stringify(trips.at(-1)));
  for (const t of trips) for (const label of new Set(t)) { const n = t.filter((x) => x === label).length; assert.ok(n <= (/小吃/.test(label) ? 4 : 2), `${label} 催了 ${n} 回：${t}`); }      // 小吃有四个摊子
});

// ---------- 从头走到尾 ----------

test('在村里：信来了才催她动身，下一段隔一天的隔天再催；天黑才讲的那一段，午场收了催，到那儿喝碗茶正好赶上掌灯', () => {
  const s = grown(40), calls = () => G.Side.abroad(s).filter((q) => q.arc === 'capital').map((q) => q.place), at = (day, clock) => { s.day = day; s.clock = clock; }, told = (n, day) => { s.side.seen['capital' + n] = day * 24 + 12; };
  s.tale.home = 28; at(40, 9);
  assert.deepEqual(calls(), [], '信还没来，哪儿也不提');
  told(1, 39); assert.deepEqual(calls(), ['capital']);
  told(2, 40); at(41, 9); assert.deepEqual(calls(), ['capital'], '那间号舍');
  told(3, 41); at(41, 15); assert.deepEqual(calls(), [], '掌柜的改天才求她');
  at(42, 9); assert.deepEqual(calls(), ['capital']);
  told(4, 42); at(43, 9); assert.deepEqual(calls(), [], '城墙上看灯，早上去了也是等');
  at(43, 14.1); assert.deepEqual(calls(), ['capital']);
  assert.equal(G.Town.go('capital'), true, G.Town.why(s, 'capital'));
  for (const a of AREAS) me(s).open[a] = 30;
  O.relay(s);
  assert.deepEqual([G.Side.due(s, 'capitallamp'), K.waits(s)], ['', true], '天还亮着，茶摊上歇一歇');
  K.rest(s);
  assert.equal(G.Side.due(s, 'capitallamp'), 'capital5');
  told(5, 43); assert.deepEqual(calls(), []);
});

test('大按钮从头领到尾：信、招牌、灶房、夜市、贡院、桥头、城墙、那盏小灯；没卡住，话说完，片全开，景看全，家具到手', () => {
  const s = grown(40, 3), m = me(s);
  s.tale.home = 28; s.side.seen.capital1 = 39 * 24; s.wood = 60;
  stock(s);
  for (const id of G.RECIPE_ORDER) if (G.RECIPES[id].town === 'capital') delete s.known[id];
  s.inv.capitalhead = 0; s.flavor.capital = { a: { star: 9 } };
  const due = {
    capitalsnack: (q, id) => { const i = [0, 1, 2].map((k) => id * 3 + k).find((k) => !K.has(q, 'snack', k) && !O.did(q, 'snack', k)); if (i != null) K.eat(q, i); },
    capitalriddle: (q) => { for (const i of K.left(q)) K.guess(q, i, BOOK.riddles[i].a[0], AT); },
    capitalwall: (q) => { BOOK.wall.forEach((_, i) => K.see(q, i, AT)); K.carve(q, 1); },
    capitalfork: (q) => K.landed(q, 1, AT),
    capitalchar: (q) => K.serve(q, AT),
    capitalfair: (q) => { const d = A.dishes(q).find((x) => !x.lack); if (d && A.cook(q, d.id)) A.judge(q, d.id, 2, AT); },
  };
  const was = G.Sim.staffed;
  G.Sim.staffed = () => true;                                               // 店里有人照应，才劝她歇到天黑
  const { trips, stuck } = roam('capital', s, 24, due);
  G.Sim.staffed = was;
  if (process.env.TRIPS) trips.forEach((t, i) => console.log(i + 1, t.join(' → ')));
  assert.equal(stuck, '', JSON.stringify(trips.at(-1)));
  assert.equal(G.Side.done(s, 'capital'), true, '五段都讲了');
  assert.deepEqual([TOWN.out.talks.filter((q) => !m.said[q.id]).map((q) => q.id), AREAS.filter((a) => !m.open[a]), TOWN.out.sights.filter((q) => !m.seen[q.id]).map((q) => q.id)], [[], [], []], '还没说的、没开的、没看的');
  assert.deepEqual([K.count(s, 'snack'), K.count(s, 'wall'), K.count(s, 'riddle')], [K.SNACKS, K.MARKS, K.RIDDLES]);
  for (const id of ['capitalpot', 'capitalnoodle', 'capitalburnt', 'capitalwowo', 'capitalduck']) assert.ok(s.known[id], id);
  assert.ok(m.bag.plaque && m.bag.mark && m.bag.fork && m.bag.char);
  for (const id of ['capitalturn', 'capitalstraw', 'capitalscroll', 'capitalspear']) assert.ok(G.Decor.owns(s, id), id);
  const days = AREAS.map((a) => m.open[a]);
  assert.ok(new Set(days).size >= 3, `一趟开不完：${days}`);
  const talked = new Set(Object.values(m.said));
  trips.slice(0, 5).forEach((t, i) => assert.ok(talked.has(40 + i) || t.some((x) => !trips.slice(0, i).flat().includes(x)), `第 ${i + 1} 趟没有新鲜的`));
});

test('在那儿待到半夜送回来，手上的东西一样不少；存一份读回来，做过的都在', () => {
  const s = wide();
  G.addItem(s, 'capitalhead', 2); G.addItem(s, 'capitalsesame', 3);
  K.eat(s, 5); K.see(s, 7, AT); me(s).bag.fair = 40;
  const saved = JSON.parse(JSON.stringify(s));
  G.Town.back('night');
  assert.deepEqual([G.Town.at, s.inv.capitalhead, s.inv.capitalsesame], ['', 2, 3]);
  assert.deepEqual(saved.towns.capital.bag, me(s).bag);
  G.Sim.init(saved);
  assert.ok(K.has(saved, 'snack', 5) && K.has(saved, 'wall', 7) && me(saved).bag.capitalbrush === 1 && G.Town.known(saved, 'capital'));
});
