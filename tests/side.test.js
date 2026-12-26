'use strict';
// 支线「十年前那场雨」：四条线、一场尾声。谁什么时候来、讲到哪一段才能盖什么、选过的话后面接不接得上。
// 出海那条「第七盏渔火」在 sea.test.js 里测，种地那条「她的地」在 farm.test.js 里测；这里只管它们的字写得合不合规矩。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const D = () => G.Side;
const L = () => G.Lore;
const ARCS = ['tags', 'camel', 'bench', 'jar', 'table'];
for (const a of D().ARCS) if (!ARCS.includes(a.id) && a.id !== 'sea') a.when = () => false;      // 免得插进来

/** 开一局：第几天、几点、小馆几级、盖了什么。old 是这一版以前的老存档。 */
function start(o) {
  const q = Object.assign({ day: 2, clock: 12, lv: 2, from: 1 }, o);
  const s = fresh(1);
  s.day = q.day; s.clock = q.clock; s.daily = G.newDaily(q.day);
  s.tale.from = q.from;
  if (q.home) s.tale.home = q.home;
  Object.assign(s.buildings, { restaurant: q.lv }, q.b || {});
  if (q.old) s.side.free = 1;
  G.Tale.show = null;
  G.Sim.init(s);
  G.Side.check(s);
  return s;
}
const stamp = (day, clock) => day * 24 + clock;
/** 讲到 id 为止（id 自己也讲过了），都算在 day 那天的 clock 点。 */
function told(s, id, day, clock) {
  const arc = D().ARCS.find((a) => a.steps.some((q) => q.id === id));
  for (const q of arc.steps) { s.side.seen[q.id] = stamp(day, clock == null ? 12 : clock); if (q.id === id) break; }
  if (!s.side.open[arc.id]) s.side.open[arc.id] = stamp(day, 6);
}
const all = (s, id, day) => told(s, D().ARCS.find((a) => a.id === id).steps.slice(-1)[0].id, day == null ? 1 : day);
function to(s, day, clock) { s.day = day; s.clock = clock; s.daily = G.newDaily(day); }
function run(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return !cond;
}
const text = (lines) => lines.map((l) => (Array.isArray(l.text) ? l.text.join('／') : l.text)).join('\n');
const scene = (s, id, o) => text(L().scene(id, s, o));
const bay = () => G.Actor.place(G.player, 56, 29);
const visitor = (s) => { const v = D().visitor(s); return v ? v.id : ''; };
const reasons = (s, id) => G.Building.canUpgrade(s, id).reasons.map((r) => r.code);

test('讲到哪一段能盖什么，放完当场说一声；已经盖好了的不用说', () => {
  const GATES = { tags2: ['bazaar', 1], camel1: ['road', 1], camel3: ['road', 2], bench2: ['inn', 1], jar2: ['road', 3] };
  for (const [id, [site, lv]] of Object.entries(GATES)) for (const built of [false, true]) {
    const s = start({ day: 9, lv: 6, b: { [site]: built ? lv : lv - 1 } }), arc = D().ARCS.find((a) => a.steps.some((q) => q.id === id)), log = record('side:step');
    told(s, id, 8);
    delete s.side.seen[id];
    D().play(id);
    const say = log.find((e) => e.p.id === id).p.site;
    assert.deepEqual(say && [say.site, say.lv], built ? null : [site, lv], `${arc.id} ${id}`);
  }
});

// ---------- 什么时候开头 ----------

test('没到级数、故事还没开始，谁也不来', () => {
  assert.equal(visitor(start({ lv: 1 })), '');
  assert.equal(visitor(start({ from: 0 })), '');
  assert.equal(visitor(start({ day: 1 })), '', '头一天先学着开店');
  assert.equal(visitor(start({ clock: 9 })), '', '中午以后才来');
  assert.equal(visitor(start()), 'tags1');
});

test('一天只开一条新线；前头的还没开头，后头的先等着', () => {
  const s = start({ day: 3, clock: 6.1, lv: 5 });
  assert.equal(D().due(s), '', '竹牌的老人还没来过，骆驼先不来');
  s.clock = 12;
  assert.equal(visitor(s), 'tags1');
  D().met(s, 'tags1'); D().play(D().due(s));
  s.clock = 13;
  assert.equal(visitor(s), '', '今天已经开过一条');
  to(s, 4, 6.1);
  assert.equal(D().due(s), 'camel1');
  D().play('camel1');
  s.clock = 18;
  assert.notEqual(visitor(s), 'bench1', '骆驼今早才来，书生明天再来');
  to(s, 5, 18);
  s.side.seen.camel2 = stamp(4, 12);
  assert.equal(visitor(s), 'bench1');
});

test('前头那条等了两天还没开头（店一直没开），后头的就不等了', () => {
  const s = start({ day: 3, clock: 6.1, lv: 3 });
  to(s, 4, 6.1);
  assert.equal(D().due(s), '');
  to(s, 5, 6.1);
  assert.equal(D().due(s), 'camel1');
});

test('带来新地方的线隔开来开口：离上一处不到三天不说；两条都够了前头那条先来，它两天没开头就不等了', () => {
  let go = false;
  for (const id of ['far', 'off']) D().add({ id, rest: 1, free: true, apart: 3, when: () => go, steps: [{ id: id + '1', quick: true }, { id: id + '2', place: 'sand' }] });
  try {
    const s = start({ day: 10, lv: 4 }), has = () => D().list(s).map((a) => a.id).filter((id) => ['far', 'off'].includes(id));
    G.Lore.add({ arcs: { far: { name: '远', icon: 'cart', after: '' }, off: { name: '更远', icon: 'cart', after: '' } }, hints: { far1: '等', far2: '等', off1: '等', off2: '等' } });
    go = true;
    s.side.seen.desert = stamp(10, 8);
    for (const day of [10, 11, 12]) { to(s, day, 9); D().check(s); assert.deepEqual(has(), [], `第 ${day} 天：去月牙镇的路第 10 天才修通`); }
    to(s, 13, 9); D().check(s);
    assert.deepEqual(has(), ['far']);
    s.side.seen.far1 = stamp(13, 10);
    to(s, 15, 9); D().check(s);
    assert.deepEqual(has(), ['far'], '头一条第 13 天才讲开头');
    to(s, 16, 9); D().check(s);
    assert.deepEqual(has(), ['far', 'off']);
    delete s.side.seen.far1; delete s.side.open.off;
    to(s, 14, 9); D().check(s);
    assert.deepEqual(has(), ['far'], '前头那条还没开头，先让它');
    to(s, 15, 9); D().check(s);
    assert.deepEqual(has(), ['far', 'off'], '等了两天，不等了');
    s.side.seen.peak = stamp(15, 8);
    assert.deepEqual(has(), [], '去云顶镇的路刚修通，又歇三天');
  } finally { D().ARCS.splice(-2); }
});

test('书生傍晚才来；店晚上老不开门，过两天中午也来', () => {
  const s = start({ day: 4, clock: 12, lv: 3 });
  told(s, 'tags1', 2); told(s, 'camel2', 3);
  G.Side.check(s);
  assert.equal(visitor(s), '');
  s.clock = 17.2;
  assert.equal(visitor(s), 'bench1');
  to(s, 6, 12);
  assert.equal(visitor(s), 'bench1');
});

// ---------- 客人 ----------

test('有话说的客人：进店吃饭，吃完走了，手上没事时放那一段；一次只来一位', () => {
  const s = start({ clock: 11.1 });
  s.dishes.grilled_fish = 5;
  s.open = true;
  G.Actor.place(G.player, 22, 13);
  const log = record('tale:hello', 'side:step');
  assert.ok(run(10, () => G.customers.some((c) => c.msg === 'tags1')), '一开门就来');
  const c = G.customers.find((q) => q.msg);
  assert.equal(c.seed, L().GUESTS.he.seed);
  assert.ok(run(20, () => c.state === 'wait' && c.order));
  assert.equal(log.find((e) => e.evt === 'tale:hello').p.text, L().GUESTS.he.hello);
  assert.equal(D().due(s), '', '还没吃完，先不说');
  G.Sim.order(c);
  assert.ok(run(40, () => s.side.news === 'tags1'));
  assert.equal(G.customers.filter((q) => q.msg).length <= 1, true);
  assert.equal(D().visitor(s), null, '话没说完，下一位先等等');
  assert.equal(D().past(s, 'tags1'), false);
  assert.equal(D().due(s), 'tags1');
  const again = G.deserialize(G.serialize(s));
  assert.equal(D().due(again), 'tags1', '没来得及听就关了网页，话还在');
  let done = 0;
  D().play('tags1', () => { done++; });
  assert.equal(done, 1);
  assert.equal(D().past(s, 'tags1'), true);
  assert.equal(D().due(s), '');
  assert.equal(log.filter((e) => e.evt === 'side:step').pop().p.id, 'tags1');
});

test('没招待好也不扣口碑，过两个钟头再来', () => {
  const s = start({ clock: 11.1 });
  s.inv.crucian = 5;
  s.open = true;
  G.Actor.place(G.player, 22, 13);
  assert.ok(run(10, () => G.customers.some((c) => c.msg)));
  const c = G.customers.find((q) => q.msg), rep = s.rep, lost = s.stats.lost;
  assert.ok(run(20, () => c.state === 'wait'));
  c.souped = true; c.patience = 0.01;
  assert.ok(run(5, () => c.state === 'leave'));
  assert.deepEqual([s.stats.lost, s.rep >= rep, s.side.news], [lost, true, '']);
  assert.equal(D().visitor(s), null, '不会转身又进来');
  s.clock += 2.1;
  assert.equal(visitor(s), 'tags1');
});

test('替阿舟捎话的客人先进门；行商小满在店里坐着，就不会再来一个小满', () => {
  const s = start({ day: 4, lv: 3, clock: 11.1 });
  told(s, 'tags4', 2); told(s, 'camel1', 3);
  assert.equal(visitor(s), 'camel2');
  s.dishes.grilled_fish = 9; s.open = true;
  G.Actor.place(G.player, 22, 13);
  assert.ok(run(10, () => G.customers.some((c) => c.msg)));
  assert.equal(G.customers.find((c) => c.msg).msg, 'umbrella');
  G.customers.length = 0;
  s.tale.met.umbrella = 4;
  G.Restaurant.spawn('traveler', { guest: G.REGULARS[1], seed: G.REGULARS[1].seed });
  assert.equal(D().visitor(s), null, '小满已经坐在店里了');
});

test('打烊的时候他还吃着：话留到第二天说，开头加一句「昨晚」', () => {
  const s = start({ day: 4, lv: 3, clock: 23 });
  told(s, 'tags1', 2); told(s, 'camel1', 3);
  to(s, 5, 23);
  const c = G.Restaurant.spawn('traveler', { seed: 77, easy: true, msg: 'bench1' });
  Object.assign(c, { state: 'eat', order: 'grilled_fish', paid: { price: 1, tip: 0 }, t: 99 });
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(s.side.news, 'bench1');
  G.Home.leave();
  let first = '';
  G.Tale.show = (id, fn, o) => { first = L().scene(id, s, o)[0].text; fn(); };
  D().play(D().due(s));
  assert.match(first, /昨晚/);
  assert.equal(D().due(s), 'bench2', '他昨晚就在门口了，今早接着看长凳');
  assert.equal(Math.floor(s.side.seen.bench1 / 24), 5);
  assert.equal(D().sight(s).bench, undefined, '昨晚睡的，今早长凳上没人了');
  G.Tale.show = null;
});

// ---------- 讲到了才能盖 ----------

const GATES = [['bazaar', 1, 'tags2', 2], ['road', 1, 'camel1', 3], ['road', 2, 'camel3', 4], ['inn', 1, 'bench2', 4], ['road', 3, 'jar2', 5]];

test('大集、三段山路、客栈：故事讲到了才能开工；没讲到时有一句话说明在等什么', () => {
  for (const [id, lv, step, rest] of GATES) {
    const s = start({ day: 9, lv: rest, b: { [id]: lv - 1 } });
    s.coins = 1e6; s.wood = s.stone = 9999;
    assert.deepEqual(reasons(s, id), ['story'], `${id} ${lv}`);
    const why = G.Building.canUpgrade(s, id).reasons[0].text;
    assert.ok(why.length >= 8 && why.length <= 40, why);
    assert.equal(G.Building.start(s, id), false);
    told(s, step, 8);
    assert.deepEqual(reasons(s, id), [], `${id} ${lv} 讲过了就能盖`);
    assert.equal(G.Building.start(s, id), true);
  }
});

test('等级没到就只说等级；往上升级不用再等故事', () => {
  const s = start({ day: 3, lv: 2 });
  s.coins = 1e6; s.wood = s.stone = 9999;
  assert.deepEqual(reasons(s, 'road'), ['restaurant']);
  told(s, 'tags2', 2);
  s.buildings.bazaar = 1; s.buildings.restaurant = 3;
  assert.deepEqual(reasons(s, 'bazaar'), []);
});

test('老存档不拦：没有这个字段、小馆 2 级以上的，照旧想盖就盖；1 级的和新开的局一样', () => {
  const old = (lv) => { const s = start({ day: 5, lv }); s.coins = 1e6; s.wood = s.stone = 9999; const o = JSON.parse(G.serialize(s)); delete o.side; return G.deserialize(JSON.stringify(o)); };
  const s = old(5);
  assert.equal(s.side.free, 1);
  for (const id of ['bazaar', 'road', 'inn']) assert.deepEqual(reasons(s, id), [], id);
  assert.equal(old(1).side.free, 0);
  const now = start({ lv: 3 });
  assert.equal(G.deserialize(G.serialize(now)).side.free, 0, '这一版的存档读回来还是照故事走');
  assert.deepEqual(reasons(start({ from: 0, lv: 3 }), 'road').includes('story'), false, '一年的故事还没开始，不拦');
});

test('新的一局还是空白档', () => {
  assert.equal(G.isBlank(G.newState()), true);
  const s = start({ day: 1, lv: 1, clock: 6 });
  s.tale.from = 1;
  G.Side.check(s);
  assert.equal(G.isBlank(s), true);
});

// ---------- 四条线，从头到尾 ----------

/** 照着故事走到底：该来的客人都招待好，能盖的马上盖，该去的地方都去。返回每一段是第几天讲的。 */
function live(s, days) {
  const seen = {}, log = [];
  G.bus.on('side:step', (e) => { log.push(e.id); seen[e.id] = s.day; });
  const play = () => { for (let i = 0, id = D().due(s); id && i < 9; i++, id = D().due(s)) D().play(id); };
  const last = s.day + days;
  while (s.day < last) {
    for (const h of [6.1, 9, 11.5, 13.5, 15.5, 17.5, 19.5, 21.5, 23]) {
      s.clock = Math.max(s.clock, h);
      G.Actor.place(G.player, 24, 22);
      const v = D().visitor(s);
      if (v) D().met(s, v.id);
      play();
      for (const [id, lv] of [['bazaar', 1], ['road', 1], ['road', 2], ['road', 3], ['inn', 1]]) {
        s.coins = 1e6; s.wood = s.stone = 9999;
        if (s.buildings[id] === lv - 1 && G.Building.start(s, id)) G.Building.rush(s, id);
      }
      if (D().step(s, 'camel') && D().step(s, 'camel').box) s.dishes.spicy_shrimp = 1;
      G.Side.check(s);
      play();
      bay(); play();
      G.Actor.place(G.player, 24, 22);
      const cook = D().step(s, 'camel'), ling = D().step(s, 'jar');
      const go = cook && ['camel5', 'camel7'].includes(cook.id) ? 'sand' : ling && ling.id === 'jar3' ? 'snow' : '';
      if (go && !G.Town.why(s, go)) {
        G.Town.go(go);
        play();
        const id = D().due(s, G.TownArt ? '' : go === 'sand' ? 'ma' : 'song');
        if (id) D().play(id);
        G.Town.back();
        play();
      }
    }
    s.buildings.restaurant = Math.min(6, Math.max(s.buildings.restaurant, { 2: 2, 3: 3, 4: 4, 6: 5, 10: 6 }[s.day + 1] || 0));
    G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  }
  return { seen, log };
}

test('正常一局：小馆升到哪一级，故事正好走到哪一步，第 12 天以前全讲完', () => {
  const s = start({ day: 1, clock: 6, lv: 2 });
  const { seen, log } = live(s, 13);
  for (const id of ARCS) for (const q of D().ARCS.find((a) => a.id === id).steps) assert.ok(D().past(s, q.id), `${q.id} 没讲到，讲过的：${log.join(' ')}`);
  assert.equal(new Set(log).size, log.length, '一段只讲一回');
  assert.ok(seen.tags2 <= 2 && seen.camel1 <= 4 && seen.camel3 <= 6 && seen.jar2 <= 8, JSON.stringify(seen));
  assert.ok(seen.table <= 12, JSON.stringify(seen));
  assert.ok(D().list(s).every((a) => a.done));
});

test('满级的老存档：什么都盖好了，故事照样从头讲到尾，一天开一条', () => {
  const s = start({ day: 9, clock: 18, lv: 6, old: true, b: { bazaar: 5, road: 3, inn: 5 } });
  s.towns.sand.been = 3; s.towns.snow.been = 2;
  const { seen, log } = live(s, 9);
  for (const id of ARCS) for (const q of D().ARCS.find((a) => a.id === id).steps) assert.ok(D().past(s, q.id), `${q.id} 没讲到，讲过的：${log.join(' ')}`);
  const began = ['tags1', 'camel1', 'bench1', 'jar1'].map((id) => seen[id]);
  assert.equal(new Set(began).size, 4, began.join());
});

test('他已经回来了，接着过第二年，也讲得完', () => {
  const s = start({ day: 26, clock: 6, lv: 6, old: true, home: 24, b: { bazaar: 1, road: 1 } });
  for (const v of G.Story.VISITORS) s.tale.met[v.id] = 20;
  live(s, 10);
  assert.ok(D().past(s, 'table'));
  for (const id of ['tags4', 'bench1', 'bench2', 'bench3', 'table']) assert.doesNotMatch(scene(s, id), /undefined|NaN/);
  assert.match(scene(s, 'table'), /那张凳子/);
  assert.doesNotMatch(scene(s, 'bench2'), /有没有人给他留张床？/, '他都回来了');
});

test('他回来那天，支线先让一让', () => {
  const s = start({ day: 24, lv: 3 });
  assert.equal(G.Tale.due(s), true);
  assert.equal(visitor(s), '');
  told(s, 'tags1', 22);
  assert.equal(D().due(s), '');
});

// ---------- 快慢 ----------

test('两段之间歇一歇；天黑的段落一晚最多一段', () => {
  const s = start({ day: 9, clock: 18.5, lv: 4, b: { bazaar: 1, road: 1, inn: 1 } });
  told(s, 'tags3', 9, 17.8); told(s, 'camel2', 8); told(s, 'bench2', 8);
  G.Side.check(s);
  assert.equal(D().due(s), '', '刚在海湾说过一段');
  s.clock = 19.5;
  const id = D().due(s);
  assert.ok(id);
  D().play(id);
  s.clock = 23;
  assert.equal(D().due(s), '', '今晚说过一段了，剩下的明晚');
  to(s, 10, 19.5);
  assert.ok(D().due(s) && D().due(s) !== id);
});

test('该等的都等够：老周过三个钟头才来，小满回家隔一天再去看，老何他们没回来北叔先不下山', () => {
  const a = start({ day: 5, clock: 14.9, lv: 2 });
  told(a, 'tags1', 5, 12);
  assert.equal(D().due(a), '', '才过了两个多钟头');
  a.clock = 15.1;
  assert.equal(D().due(a), 'tags2');

  const b = start({ day: 6, clock: 9, lv: 4, b: { road: 2 } });
  told(b, 'camel6', 6, 8);
  assert.equal(G.Town.go('sand'), true);
  assert.equal(D().due(b), '', '他前脚才到家');
  b.day = 7;
  assert.equal(D().due(b), 'camel7');
  G.Town.back();
  G.Actor.place(G.player, 24, 22);
  assert.equal(D().due(b), '', '回了村就听不见麻婶骂人');

  const c = start({ day: 9, clock: 12, lv: 5, b: { bazaar: 1, road: 3 } });
  told(c, 'tags1', 8); told(c, 'jar3', 8);
  bay();
  assert.equal(D().due(c), '', '贰号的位子还没人留着');
  told(c, 'tags3', 9, 9);
  assert.equal(D().due(c), 'jar4');
});

test('在哪儿听得到：早上不管从哪儿出来都算，他娘的灯在海湾也看得见；走远了、上了楼，先不说', () => {
  const s = start({ day: 5, clock: 6.2, lv: 4, b: { bazaar: 1, inn: 1 } });
  all(s, 'tags', 2);
  G.Actor.place(G.player, 62, 21);
  assert.equal(D().due(s), 'camel1');

  const n = start({ day: 5, clock: 19, lv: 4, b: { bazaar: 1, inn: 1 } });
  told(n, 'tags3', 3);
  G.Actor.place(G.player, 62, 21);
  assert.equal(D().due(n), '', '走远了');
  bay();
  assert.equal(D().due(n), 'tags4');
  G.Actor.place(G.player, 24, 22);
  assert.equal(D().due(n), 'tags4');
  G.player.floor = 2;
  assert.equal(D().due(n), '', '在二楼');
  G.player.floor = 1;
});

test('自家的地也算在家：整天种地的人，手一停下来照样听得到', () => {
  const s = start({ day: 12, clock: 9, lv: 4, b: { road: 2 } });
  told(s, 'camel5', 11);
  G.Actor.place(G.player, 34, 5);
  assert.equal(D().due(s), '', '地还不是她的，那是村外头');
  s.farm.at = 1;
  assert.equal(D().due(s), 'camel6');
  G.Actor.place(G.player, 50, 5);
  assert.equal(D().due(s), '', '走远了');
});

test('下一段在外镇的，说得出是哪处、哪条线：日子没到、他回来那天不说；那边还有事没办完也算，家里还没备齐不算', () => {
  const s = start({ day: 12, clock: 9, lv: 4, b: { road: 2 } });
  assert.deepEqual(D().abroad(s), []);
  told(s, 'camel6', 12, 8);                                       // 下一段在月牙镇，隔一天
  assert.deepEqual(D().abroad(s), [], '还没隔天');
  to(s, 13, 9);
  assert.deepEqual(D().abroad(s), [{ place: 'sand', arc: 'camel' }]);
  assert.equal(D().due(s), '', '人在村里，放不了');
  const q = D().step(s, 'camel'), { due } = G.Tale;
  try {
    q.when = () => false; assert.equal(D().abroad(s).length, 1, '那边还有事没办完，也得人到了才办得了');
    q.home = () => true; assert.deepEqual(D().abroad(s), [], '家里还没备齐');
    delete q.home;
    q.dark = true; assert.deepEqual(D().abroad(s), [], '天黑才讲的，早上先不催');
    to(s, 13, 14.5); assert.equal(D().abroad(s).length, 1, '午场收了再动身，赶得上天黑');
    G.Tale.due = () => true; assert.deepEqual(D().abroad(s), [], '他回来那天，哪儿也不去');
  } finally { delete q.when; delete q.home; delete q.dark; G.Tale.due = due; }
  told(s, 'camel7', 13);
  assert.deepEqual(D().abroad(s), []);
});

test('收到的东西：大集还没盖的送几根木头，不会做香辣虾的送做法；已经有了的不白给', () => {
  for (const mart of [0, 1]) {
    const s = start({ day: 3, b: { bazaar: mart } }), wood = s.wood, log = record('side:step');
    told(s, 'tags1', 2);
    D().play('tags2');
    assert.deepEqual([s.wood - wood, !!log[0].p.gift], mart ? [0, false] : [10, true]);
  }
  for (const known of [false, true]) {
    const s = start({ day: 6, lv: 4, b: { road: 2 } }), log = record('side:step');
    told(s, 'desert', 5);
    if (known) s.known.spicy_shrimp = 1;
    D().play('camel4');
    assert.deepEqual([!!s.known.spicy_shrimp, !!log[0].p.gift], [true, !known]);
  }
  const s = start({ day: 12, lv: 6 }), wood = s.wood, draws = s.bonusDraws;
  told(s, 'bench1', 11);
  D().play('bench2');
  for (const a of ARCS.slice(0, 4)) all(s, a, 11);
  D().play('table');
  assert.deepEqual([s.wood - wood, s.bonusDraws - draws], [12, 1], '误船的人还了柴，一桌人散了留下一个锦囊');
});

test('一早又回屋躺下：门口的事等推开门再说', () => {
  const s = start({ day: 5, clock: 6.2, lv: 3 });
  all(s, 'tags', 2);
  G.Actor.place(G.player, 24, 22);
  assert.equal(D().due(s), 'camel1');
  assert.equal(D().hold(s, () => {}), false);
  assert.equal(D().past(s, 'camel1'), false);
});

test('手上一直有事，上床前补放，放完照常睡', () => {
  const s = start({ day: 5, clock: 22, lv: 4, b: { road: 1 } });
  told(s, 'tags1', 2); told(s, 'camel2', 4); G.Side.check(s);
  assert.equal(D().due(s), 'camel3');
  const shown = [];
  G.Tale.show = (id, fn) => { shown.push(id); fn(); };
  G.Sim.sleep();
  G.Tale.show = null;
  assert.deepEqual(shown, ['camel3']);
  assert.equal(G.Sim.dayOver, true);
  assert.equal(D().past(s, 'camel3'), true);
});

test('画面还放着就不往下走；放完再睡', () => {
  const s = start({ day: 5, clock: 22, lv: 4, b: { road: 1 } });
  told(s, 'tags1', 2); told(s, 'camel2', 4); G.Side.check(s);
  let done = null;
  G.Tale.show = (id, fn) => { done = fn; };
  assert.equal(G.Sim.sleep(), null);
  assert.equal(G.Sim.dayOver, false);
  assert.equal(D().past(s, 'camel3'), false);
  done();
  G.Tale.show = null;
  assert.equal(G.Sim.dayOver, true);
});

// ---------- 选了哪句，后面接着说 ----------

test('每一处二选一：后面的话跟着变，以后还有人提起；跳过当选了第一句', () => {
  const s = start({ day: 6, lv: 5, b: { bazaar: 1, road: 3, inn: 1 } });
  const says = {
    tag: ['tags1', 'tags3'], feed: ['camel1'], hat: ['camel2'], fat: ['camel5', 'camel7'], warm: ['bench1', 'bench2'], pot: ['jar1', 'jar3'],
  };
  for (const key of Object.keys(says)) {
    for (const id of says[key]) {
      const at = [0, 1].map((i) => { s.side.pick[key] = i; return text(L().scene(id, s, { again: true }).filter((l) => D().fits(s, l))); });
      assert.notEqual(at[0], at[1], `${key} 选哪句，${id} 都一样`);
    }
    delete s.side.pick[key];
  }
  told(s, 'tags1', 2); s.side.seen = {};
  s.side.news = 'tags1'; s.side.came = stamp(6, 11);
  D().play('tags1');
  assert.equal(s.side.pick.tag, 0);
  s.side.news = 'jar1'; s.side.came = stamp(6, 12);
  G.Tale.show = (id, fn) => { D().choose(s, 'pot', 1); fn(); };
  D().play('jar1');
  G.Tale.show = null;
  assert.equal(s.side.pick.pot, 1, '选过了，不会被盖掉');
});

test('回头再看：选过的那句当成一句话说出来，说的还是当时的话', () => {
  const s = start({ day: 6, lv: 3 });
  told(s, 'tags1', 2, 12);
  assert.equal(D().due(s), 'tags2');
  D().play('tags2');
  const first = scene(s, 'tags2');
  assert.match(first, /棚子再支起来/);
  s.buildings.bazaar = 1;
  assert.equal(scene(s, 'tags2', { again: true }), first, '后来集开了，回头看还是当时那几句');
  s.side.pick.tag = 1;
  const list = L().scene('tags1', s, { again: true });
  assert.ok(list.every((l) => !l.pick && typeof l.text === 'string'));
  assert.ok(list.some((l) => l.who === '阿渔' && /收好/.test(l.text)));
});

test('已经盖好了的，话换一种说法，不会叫人再盖一遍', () => {
  const s = start({ day: 9, lv: 6, old: true, b: { bazaar: 3, road: 3, inn: 2 } });
  assert.doesNotMatch(scene(s, 'tags2'), /支起来/);
  assert.doesNotMatch(scene(s, 'camel1'), /塌死/);
  assert.doesNotMatch(scene(s, 'camel3'), /照着它的脚印修/);
  assert.doesNotMatch(scene(s, 'bench2'), /一直空着/);
  assert.doesNotMatch(scene(s, 'jar2'), /我来修/);
});

// ---------- 食盒 ----------

test('给麻婶带的那份香辣虾：先顾等菜的客人，人在家才装得进食盒', () => {
  const s = start({ day: 6, lv: 4, b: { road: 2 } });
  told(s, 'camel3', 5); G.Side.check(s);
  assert.equal(D().due(s), 'camel4');
  D().play('camel4');
  assert.equal(s.known.spicy_shrimp, 1, '不会做的当场教');
  assert.equal(s.side.box, 0);
  s.dishes.spicy_shrimp = 2; s.fine.spicy_shrimp = 2;
  G.Town.go('sand');
  run(0.2);
  assert.equal(s.side.box, 0, '人在镇上，家里做好的装不了');
  assert.equal(D().due(s, 'ma'), '');
  G.Town.back();
  run(0.2);
  assert.deepEqual([s.side.box, s.dishes.spicy_shrimp, s.fine.spicy_shrimp], [1, 1, 1]);
  run(0.2);
  assert.equal(s.dishes.spicy_shrimp, 1, '只装一份');
  G.Town.go('sand');
  assert.equal(D().due(s), '', '到了镇上，得走到麻婶跟前');
  const o = G.map.objects.find((q) => q.act === 'master');
  assert.equal(G.Town.guide().obj, o);
  assert.match(G.Town.handy(o).label, /食盒/);
  const open = record('ui:open');
  G.Town.use(o);
  assert.equal(D().past(s, 'camel5'), true);
  assert.equal(open.length, 0, '先把故事说完，不弹学菜的面板');
  assert.equal(s.side.box, 0);
  G.Town.use(o);
  assert.equal(open.length, 1, '再点一下才是学菜');
});

test('食盒装着，读档回来还在', () => {
  const s = start({ day: 6, lv: 4, b: { road: 2 } });
  told(s, 'camel4', 5);
  s.dishes.spicy_shrimp = 1;
  G.Side.check(s);
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual([t.side.box, D().step(t, 'camel').id], [1, 'camel5']);
});

// ---------- 跟主线扣上 ----------

test('家书里提到门口的长凳、提到他娘的灯，一封最多多一段，回头翻看也在', () => {
  const s = start({ day: 5, lv: 4 });
  for (let i = 0; i < 3; i++) G.Tale.read(s, 0);
  all(s, 'tags', 3); told(s, 'bench2', 4);
  s.side.pick.warm = 1;
  const base = (i) => { const o = start({ day: 23 }); return G.Tale.letter(o, i).lines.length; };
  assert.deepEqual([4, 5, 6].map((day) => (D().note(s, 'eve', day, false) || {}).key), [undefined, 'lamps', 'bench'], '信在路上要走两天');
  const more = [];
  for (const day of [8, 10, 14, 16, 18, 20, 23]) {
    to(s, day, 6);
    for (let m = G.Tale.mail(s); m; m = G.Tale.mail(s)) {
      const lines = m.lines.slice(), i = m.i, extra = lines.length - base(i);
      assert.ok(extra === 0 || extra === 1, m.id);
      if (extra) more.push(m.id);
      G.Tale.read(s, 0);
      assert.deepEqual(G.Tale.letter(s, i).lines, lines, '收着的信和当时读的一样');
      assert.ok(lines.join('').length <= 240, `${m.id} 太长：${lines.join('').length}`);
    }
  }
  assert.equal(more.length, 2, more.join());
  const texts = G.Story.LETTERS.map((l, i) => (i < s.tale.read ? G.Tale.letter(s, i).lines.join('') : '')).join('\n');
  assert.match(texts, /误了船/);
  assert.match(texts, /热汤/, '那晚端给书生的是热汤');
  assert.match(texts, /我娘的灯/);
  assert.ok(!more.includes('pass') && !more.includes('near'), '「中了」和「明晚到家」不添话');
});

test('第 19 天落第的书生，就是坐过长凳的那位；没坐过的还说原来的话', () => {
  const s = start({ day: 19, lv: 4 });
  for (const id of ['umbrella', 'trader']) s.tale.met[id] = 13;
  const plain = G.Tale.visitor(s);
  assert.equal(plain.hello, '阿舟叫我一定来');
  told(s, 'bench1', 5);
  const v = G.Tale.visitor(s);
  assert.equal(v.id, 'fellow');
  assert.match(v.hello, /没误船/);
  G.Tale.met(s, 'fellow');
  assert.match(G.Tale.news(s).lines.join(''), /海湾那道堤/);
});

test('中秋那晚走回家，讲完的支线一条一条都提到', () => {
  const s = start({ day: 24, lv: 6 });
  const hopes = () => [...new Set(G.Story.scene('walk', s).map((b) => b.hope).filter(Boolean))];
  assert.deepEqual(hopes(), []);
  for (const a of ARCS) all(s, a, 9);
  s.tale.hopes = { hall: 3 };
  assert.deepEqual(hopes(), ['hall', 'tags', 'camel', 'bench', 'jar']);
});

// ---------- 讲完以后的好处 ----------

test('每天早上：沙枣驮来五份料，门口多一垛柴，赶集日北叔捎来雪鳟和酥油；大集上每天多一位老主顾', () => {
  const s = start({ day: 7, clock: 22, lv: 6, b: { bazaar: 1, road: 3, inn: 1 } });
  const guests = G.Bazaar.guests(s);
  for (const id of ['tags', 'camel', 'bench', 'jar']) all(s, id, 6);
  s.side.seen.table = stamp(6, 20);
  assert.equal(G.Bazaar.guests(s), guests + 1);
  const night = () => { const was = { cumin: s.inv.cumin || 0, chili: s.inv.chili || 0, wood: s.wood, char: s.inv.char || 0, butter: s.inv.butter || 0 }; G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave(); s.clock = 22; return [(s.inv.cumin || 0) + (s.inv.chili || 0) - was.cumin - was.chili, s.wood - was.wood, (s.inv.char || 0) - was.char, (s.inv.butter || 0) - was.butter]; };
  assert.deepEqual(night(), [5, 6, 0, 0], '第 8 天不赶集');
  assert.deepEqual(night(), [5, 6, 2, 2], '第 9 天赶集');
  assert.ok(s.inv.cumin && s.inv.chili, '两样轮着来');
  assert.ok(Object.keys(s.daily.side).length >= 4, '早上那条提示要用');
  const t = start({ day: 7, clock: 22, lv: 6 }), wood = t.wood;
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(t.wood, wood);
  assert.deepEqual(t.daily.side, {});
});

// ---------- 看得见的 ----------

const here = (kind, id) => G.map.objects.filter((o) => o.kind === kind && (id == null || o.id === id));

test('骆驼来了就站在小馆门口，摸得着，小满回家它也回家；长凳一直在，书生那晚睡在上头', () => {
  const s = start({ day: 3, clock: 6.1, lv: 3 });
  const log = record('side:say');
  assert.equal(here('camel').length, 0);
  assert.equal(here('bench').length, 1);
  told(s, 'tags1', 2);
  D().play('camel1');
  run(0.1);
  assert.equal(here('camel').length, 1);
  const o = here('camel')[0];
  const at = G.Map.standTile(G.map, o, G.player.x, G.player.y);
  assert.ok(at && G.Path.find(G.map, 24, 22, at.x, at.y), '走得到它跟前');
  G.Actor.place(G.player, at.x, at.y);
  assert.equal(G.Sim.near().target, o);
  G.Sim.act();
  assert.ok(log.length === 1 && log[0].p.text);
  told(s, 'camel6', 5);
  run(0.1);
  assert.equal(here('camel').length, 0);
  told(s, 'camel7', 5);
  to(s, 6, 7);
  assert.equal(D().sight(s).stand, 1, '早上驮着香料来，站着等人卸货');
  to(s, 6, 11.5);
  assert.equal(D().sight(s).camel, undefined, '卸完货就回去了');
  to(s, 6, 19);
  told(s, 'bench1', 6, 19);
  run(0.1);
  assert.equal(here('bench')[0].asleep, true);
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  run(0.1);
  assert.equal(!!here('bench')[0].asleep, false);
});

test('小满回家以后站在麻婶灶边，阿岭回家以后站在松伯旁边，都能聊两句', () => {
  const s = start({ day: 8, lv: 5, b: { road: 3 } });
  const log = record('side:say');
  G.Town.go('sand');
  assert.equal(here('folk', 'man').length, 0);
  G.Town.back();
  told(s, 'camel7', 6); told(s, 'jar3', 7);
  for (const [town, id] of [['sand', 'man'], ['snow', 'ling']]) {
    s.clock = 12;
    G.Town.go(town);
    const o = here('folk', id)[0];
    assert.ok(o, id);
    const at = G.Map.standTile(G.map, o, G.player.x, G.player.y), from = G.Actor.tileOf(G.player);
    assert.ok(at && G.Path.find(G.map, from.x, from.y, at.x, at.y), id);
    assert.equal(G.Town.handy(o).label, '聊聊');
    log.length = 0;
    G.Town.use(o);
    assert.equal(log.length, 1);
    G.Town.back();
  }
});

test('赶集的日子，老何和北叔站在各自的位子上；平日不在', () => {
  const s = start({ day: 9, clock: 12, lv: 5, b: { bazaar: 2, road: 3 } });
  assert.equal(here('folk').length, 0);
  told(s, 'tags3', 6); run(0.1);
  assert.deepEqual(here('folk').map((o) => o.id), ['he']);
  told(s, 'jar4', 6); run(0.1);
  assert.deepEqual(here('folk').map((o) => o.id).sort(), ['bei', 'he']);
  for (const o of here('folk')) { const at = G.Map.standTile(G.map, o, 56 * 16, 28 * 16); assert.ok(at && G.Path.find(G.map, 24, 22, at.x, at.y), o.id); }
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave(); run(0.1);
  assert.equal(here('folk').length, 0);
});

test('小满回家那天和第二天不来店里吃饭，以后两头跑', () => {
  const s = start({ day: 6, lv: 4 });
  assert.equal(D().away(s, 524), false);
  told(s, 'camel6', 6);
  assert.equal(D().away(s, 524), true);
  assert.equal(D().away(s, 131), false);
  to(s, 7, 12);
  assert.equal(D().away(s, 524), true);
  to(s, 8, 12);
  assert.equal(D().away(s, 524), false);
});

// ---------- 任务面板 ----------

test('支线那一栏：开了头才列出来，写着讲到哪、在等什么，讲过的能回看', () => {
  const s = start({ day: 2, lv: 2 });
  assert.deepEqual(D().list(s).map((a) => a.id), ['tags'], '到了级数就列出来，免得不知道等什么');
  const at = () => D().list(s).find((a) => a.id === 'tags');
  assert.ok(at().hint && at().name && !at().seen.length);
  D().met(s, 'tags1'); D().play('tags1');
  assert.deepEqual(at().seen, ['tags1']);
  for (const a of D().ARCS) for (const q of a.steps) {
    const h = L().hint(q.id, s);
    assert.ok(h && h.length >= 6 && h.length <= 44, `${q.id} ${h}`);
  }
  all(s, 'tags', 3);
  assert.equal(at().done, true);
  assert.deepEqual(at().seen, ['tags1', 'tags2', 'tags3', 'tags4'], '盖楼那一步没有画面');
});

test('支线里要动手的几步也挂成见识，做完有赏钱，箭头指得对地方；老存档已经盖好的不白给', () => {
  const s = start({ day: 6, lv: 5, b: { bazaar: 1 } });
  s.quest.index = G.QUESTS.length; s.coins = 1e6; s.wood = s.stone = 9999;
  const has = (id) => G.Quests.errands(s).some((e) => e.def.id === id);
  const arrow = (id) => { G.Quests.claimAll(s); s.quest.pin = id; return G.Sim.guide(); };      // 做好的会先挂出来领，领掉再看
  told(s, 'tags2', 5); G.Side.check(s);
  assert.equal(has('gong'), true);
  assert.equal(arrow('gong').obj.kind, 'arch', '去海湾的牌坊');
  assert.equal(has('road'), false, '骆驼还没来，不提山路');
  told(s, 'camel1', 5); G.Side.check(s);
  assert.equal(has('road'), true);
  s.buildings.road = 1; told(s, 'camel3', 5); G.Side.check(s); G.Map.refresh(G.map, s);
  assert.equal(has('dunes'), true);
  G.Quests.claimAll(s); s.quest.pin = 'dunes';
  assert.equal(G.Sim.upgrade(), 'road', '地图上没有工地，大按钮带去建造面板');
  s.buildings.road = 2; G.Quests.update(s); G.Side.check(s);
  assert.equal(s.quest.side.dunes, 1, '修到了就算做完');
  s.known.spicy_shrimp = 1;
  told(s, 'camel4', 5); G.Side.check(s);
  assert.equal(arrow('shrimp').label, '抓溪虾');
  s.inv.shrimp = 2;
  assert.equal(arrow('shrimp').obj.act, 'shop', '有虾没香料，去货郎那儿买');
  s.inv.spice = 1;
  assert.deepEqual([arrow('shrimp').kind, arrow('shrimp').id], ['cook', 'spicy_shrimp']);
  s.side.box = 1; G.Side.check(s); s.side.seen.box = stamp(5, 13);
  assert.equal(arrow('shrimp').obj.act, 'station');
  told(s, 'camel6', 5); G.Side.check(s);
  assert.equal(arrow('visit').obj.act, 'station');
  told(s, 'jar2', 5); s.side.seen.jar1 = stamp(5, 11); G.Side.check(s);
  assert.equal(has('ridge'), true);
  s.buildings.road = 3; G.Quests.update(s); G.Side.check(s);
  assert.equal(arrow('jar').obj.act, 'station');

  const old = start({ day: 9, lv: 6, old: true, b: { bazaar: 5, road: 3, inn: 5 } });
  told(old, 'camel3', 9); G.Side.check(old); G.Quests.update(old);
  assert.equal(old.quest.side.dunes, undefined, '早就修好了，不算这一件');
  assert.equal(D().step(old, 'camel').id, 'camel4', '直接往下走');
});

// ---------- 文字 ----------

test('每一段都写得短：一句不超过两行，选项不超过八个字，名字都认得', () => {
  const names = ['', '阿渔', '阿舟', '老周', '老人', '老何', '小满', '麻婶', '书生', '阿岭', '松伯', '北叔', '郑伯', '郑婆', '阿螺', '钱管事', '墨先生', '海上飞', '冯伯', '赶考的', '画像先生']
    .concat(Object.values(G.TOWNS).flatMap((t) => t.folk.concat(t.master)).map((f) => f.name), Object.values(L().GUESTS).map((g) => g.name));
  const picks = {}, used = [];
  let n = 0;
  const states = [
    start({ day: 5, lv: 5 }), start({ day: 12, lv: 5, b: { road: 1 } }), start({ day: 9, lv: 6, old: true, b: { bazaar: 5, road: 3, inn: 5 } }),
    start({ day: 27, lv: 6, home: 24, b: { bazaar: 1, road: 3, inn: 1 } }), start({ day: 6, lv: 5, clock: 22.5, b: { road: 2 } }),
  ];
  states[2].towns.sand.been = 3; states[3].towns.sand.been = 2; states[3].tale.met.fellow = 19;
  states[2].known.spicy_shrimp = 1; all(states[3], 'tags', 20);
  for (const s of states) {
    for (const a of D().ARCS) for (const q of a.steps) {
      if (q.site || q.box) { assert.throws(() => L().scene(q.id, s)); continue; }
      const list = L().scene(q.id, s);
      assert.ok(list.length >= 5 && list.length <= 24, `${q.id} ${list.length} 句`);
      for (const l of list) {
        n++;
        assert.ok(l.pic, q.id);
        assert.ok(names.includes(l.who), `${q.id} ${l.who}`);
        for (const t of [].concat(l.text)) { assert.ok(t && t.length <= (l.pick ? 8 : 38), `太长：${t}`); assert.doesNotMatch(t, /undefined|NaN/); }
        if (l.pick) { assert.equal(l.text.length, 2); assert.equal(l.who, '阿渔'); picks[l.pick] = q.id; }
        if (l.if) used.push([l.if[0], l.if[1]]);
      }
    }
  }
  assert.ok(n > 200);
  assert.ok(Object.keys(picks).length >= 19);
  for (const key of Object.keys(picks)) for (const i of [0, 1]) assert.ok(used.some(([k, v]) => k === key && v === i), `${key} 选 ${i} 没有下文`);
  for (const g of Object.values(L().GUESTS)) assert.ok(g.hello.length <= 12, g.hello);
});

test('先有的那一句才接得上：每个 if 前头都问过', () => {
  const s = start({ day: 5, lv: 5 });
  const order = D().ARCS.map((a) => a.steps);
  for (const steps of order) {
    const asked = {};
    for (const q of steps) {
      if (q.site || q.box) continue;
      for (const l of L().scene(q.id, s)) { if (l.if) assert.ok(asked[l.if[0]], `${q.id} 用到了还没问的 ${l.if[0]}`); if (l.pick) asked[l.pick] = 1; }
    }
  }
});

test('驿站、建造里说的「还不能去」，也是故事里的话', () => {
  const s = start({ day: 5, lv: 5, b: { road: 1 } });
  assert.equal(G.Town.why(s, 'sand'), D().why(s, 'road', 2));
  told(s, 'camel3', 5);
  assert.match(G.Town.why(s, 'sand'), /修到 2 级/);
});

test('上一版存下的空白局，读进来还是空白局；头一天的存档不用说添了什么', () => {
  const old = (edit) => { const s = JSON.parse(JSON.stringify(G.newState())); delete s.side; delete s.daily.side; s.news = 2; edit(s); return G.deserialize(JSON.stringify(s)); };
  const blank = old(() => {});
  assert.equal(G.isBlank(blank), true, '云端有这么一份，不该问玩家用哪份');
  assert.equal(blank.news, G.NEWS);
  assert.equal(old((s) => { s.day = 5; }).news, 2, '玩过几天的，添了什么要说一声');
  assert.equal(old((s) => { s.day = 5; delete s.news; }).news, 1);
});

test('能聊的都叫得出名字，也都有话说', () => {
  assert.deepEqual(Object.keys(L().CALLED).sort(), Object.keys(L().TALK).sort());
  assert.equal(D().name({ kind: 'camel', act: 'chat' }), '骆驼');
  assert.equal(D().name({ kind: 'folk', act: 'chat', id: 'he' }), '老何');
});
