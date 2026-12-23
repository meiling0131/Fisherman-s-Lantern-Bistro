'use strict';
// 猫一家：喂熟的馋猫、它带来的小猫，亲密度、名字、好处，还有它们一天到晚在哪儿、在干什么。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const C = () => G.Cats, STEP = 1 / 20;
const rate = G.Restaurant.arrivalRate;
test.afterEach(() => { G.Restaurant.arrivalRate = rate; });

/** 第 n 天（从寒露数起），猫已经住下。levels 盖好的楼。 */
function begin(n, levels, more) {
  const s = fresh(3);
  s.day = n; s.tale.from = 1; s.daily = G.newDaily(n);
  G.Year.clear(s);
  Object.assign(s.buildings, { restaurant: 4, stove: 3, inn: 2 }, levels || {});
  Object.assign(s.cat, { fed: 3, home: true, love: 3, name: '橘子' }, more || {});
  G.Restaurant.arrivalRate = () => 0;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}
const run = (sec, until) => { for (let t = 0; t < sec; t += STEP) { G.Sim.update(STEP); if (until && until()) return true; } return !until; };
const kitten = (s, more) => { const k = Object.assign({ id: 'k' + (s.cats.length + 1), name: '年糕', coat: 'white', temper: 'sleepy', fish: 'shrimp', love: 0, day: s.day }, more); s.cats.push(k); return k; };
const cat = (id) => C().list.find((c) => c.id === (id || 'cat'));

// ---------- 名册、好处 ----------

test('没有猫的时候：什么都不加，也不碰随机数', () => {
  const s = fresh(5);
  G.Sim.init(s);
  assert.equal(C().count(s), 0);
  assert.equal(C().patience(s), 1);
  assert.equal(C().rent(s), 1);
  assert.equal(C().guest(s), null);
  assert.equal(C().note(s, 0), '');
  G.setSeed(9); const want = [G.random(), G.random()];
  G.setSeed(9); C().init(s); C().morning(s);
  for (let i = 0; i < 200; i++) C().update(STEP, s, true);
  assert.deepEqual([G.random(), G.random()], want);
});

test('一只猫客人多等一成，和从前一样；再多一只多 3%，房钱每只多 4%', () => {
  const s = begin(5);
  assert.ok(Math.abs(C().patience(s) - 1.1) < 1e-9);
  assert.ok(Math.abs(C().rent(s) - 1.04) < 1e-9);
  kitten(s); kitten(s); kitten(s);
  assert.equal(C().count(s), 4);
  assert.ok(Math.abs(C().patience(s) - 1.19) < 1e-9);
  assert.ok(Math.abs(C().rent(s) - 1.16) < 1e-9);
});

test('老存档：猫早就住下的，亲密度从 3 接着来；坏掉的小猫记录扔掉', () => {
  const s = begin(9, null, { love: 0, name: '' });
  assert.equal(s.cat.love, 3);
  assert.equal(C().all(s)[0].name, '馋猫', '没起名字的先这么叫');
  s.cats = [null, { id: 'k1', coat: 'zebra', love: 'x' }, { id: 'k1', name: '年糕', coat: 'white', temper: 'shy', fish: 'crab', love: 2, day: 3 }];
  C().init(s);
  assert.deepEqual(s.cats.map((k) => k.name), ['年糕']);
  const back = G.deserialize(G.serialize(s));
  assert.equal(back.cats[0].coat, 'white');
  assert.equal(back.cat.love, 3);
});

// ---------- 亲密度 ----------

test('喂三次就住下：亲密度 3，名字还空着等人起', () => {
  const s = begin(3, { inn: 0 }, { fed: 2, home: false, love: 0, name: '' });
  s.dishes.grilled_fish = 2;
  s.inv.crucian = 1;
  s.clock = 16.2;
  assert.ok(run(40, () => G.Events.cat && G.Events.cat.state === 'wait'));
  assert.equal(G.Events.feed(s), true);
  assert.deepEqual([s.cat.home, s.cat.love, s.cat.name], [true, 3, '']);
  run(0.2);
  assert.equal(C().list.length, 1);
  assert.equal(cat().actor, G.Events.cat.actor, '还是那一只，没有变出两只来');
});

test('每天摸一回、喂一条、逗一回，各涨一点；喂的是最爱吃的鱼，多涨一点', () => {
  const s = begin(5), log = record('cat:pet', 'cat:eat', 'cat:play');
  assert.equal(C().pet(s, 'cat'), true);
  assert.equal(C().pet(s, 'cat'), false, '摸过了，不再涨');
  assert.equal(s.cat.love, 4);
  assert.equal(C().feed(s, 'cat'), 'none', '没有鱼');
  s.inv.bass = 1;
  assert.equal(C().food(s, 'cat'), 'bass');
  s.inv[C().all(s)[0].fish] = 1;
  assert.equal(C().food(s, 'cat'), C().all(s)[0].fish, '有最爱吃的就先喂它');
  assert.equal(C().feed(s, 'cat'), 'ok');
  assert.equal(s.cat.love, 6);
  assert.equal(s.inv.bass, 1);
  assert.equal(C().feed(s, 'cat'), 'done');
  assert.equal(C().play(s, 'cat'), true);
  assert.equal(C().play(s, 'cat'), false);
  assert.equal(s.cat.love, 7);
  assert.deepEqual(log.map((e) => e.evt), ['cat:pet', 'cat:pet', 'cat:eat', 'cat:play'], '摸过了再摸，照样呼噜');
  assert.deepEqual(log.slice(0, 2).map((e) => e.p.first), [true, false]);
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  assert.equal(C().pet(s, 'cat'), true, '第二天又能摸了');
});

test('挨个来一遍：没做的都做了，鱼不够就只摸只逗', () => {
  const s = begin(5);
  kitten(s); C().init(s);
  s.inv.crucian = 1;
  assert.equal(C().left(s), 6);
  const r = C().round(s);
  assert.deepEqual([r.love > 0, r.fish], [true, 1]);
  assert.equal(C().left(s), 1, '还差一条鱼没喂');
  s.inv.crab = 3;
  assert.equal(C().round(s).fish, 1);
  assert.deepEqual([C().left(s), s.inv.crab], [0, 2]);
});

test('几颗心：越往后越慢，最多五颗；小猫亲密度到 10 就长大', () => {
  assert.deepEqual([0, 2, 3, 6, 14, 24, 40, 400].map(C().hearts), [0, 0, 1, 2, 3, 4, 5, 5]);
  const s = begin(5), k = kitten(s);
  assert.equal(C().all(s)[1].kid, true);
  k.love = 10;
  assert.equal(C().all(s)[1].kid, false);
  assert.equal(C().all(s)[0].kid, false, '头一只本来就是大猫');
});

// ---------- 名字 ----------

test('名字：四个里挑，不重样，不和家里别的猫撞；自己打的只留字，最多六个', () => {
  const s = begin(5);
  for (const coat of Object.keys(C().COATS)) {
    const list = C().names(s, coat);
    assert.equal(new Set(list).size, 4, coat);
    assert.ok(!list.includes('橘子'), '已经有一只叫橘子的了');
    for (const n of list) assert.equal(C().clean(n), n);
  }
  assert.equal(C().clean('  <b>小鱼干</b>!! '), 'b小鱼干b');
  assert.equal(C().clean('一二三四五六七八'), '一二三四五六');
  assert.equal(C().clean('🐱🐱'), '');
  assert.equal(C().clean(null), '');
  assert.equal(C().rename(s, 'cat', '  '), false, '空的不算');
  assert.equal(C().rename(s, 'cat', '大 福'), true);
  assert.equal(s.cat.name, '大福');
});

// ---------- 小猫上门 ----------

const doorDay = (love, more) => { const s = begin(4, null, Object.assign({ love }, more)); s.clock = 18.9; return s; };

test('亲密度到 6，下雪的晚上七点以后，它带着三只小猫在门口等；太早、放晴、不够亲都不来', () => {
  const s = doorDay(6), log = record('cat:kitten');
  G.Actor.place(G.player, 26, 22);
  run(1);
  assert.equal(C().door, null, '还没到七点');
  s.clock = 19.01;
  assert.ok(run(40, () => C().door && C().door.there));
  assert.equal(log.length, 1);
  assert.equal(new Set(C().door.kits.map((k) => k.coat)).size, 3, '三种毛色');
  assert.ok(C().door.kits.every((k) => C().COATS[k.coat] && C().TEMPERS[k.temper] && G.FISH[k.fish]));

  const poor = doorDay(5); poor.clock = 19.5; run(3);
  assert.equal(C().door, null, '还差一点');
  const sunny = begin(5, null, { love: 9 }); sunny.clock = 19.5; run(3);
  assert.equal(C().door, null, '晴天不来');
});

test('挑一只收养：跟着回家，另外两只不见了；当晚不会再来第二回', () => {
  const s = doorDay(30), log = record('cat:adopt');
  s.clock = 19.2;
  assert.ok(run(40, () => C().door && C().door.there));
  const kit = C().door.kits[1];
  assert.equal(C().adopt(s, 1, '年 糕'), 'k1');
  assert.deepEqual([s.cats.length, s.cats[0].name, s.cats[0].coat, s.cats[0].temper, s.cats[0].fish, s.cats[0].love, s.cats[0].day], [1, '年糕', kit.coat, kit.temper, kit.fish, 0, 4]);
  assert.equal(log[0].p.id, 'k1');
  assert.equal(C().door, null);
  run(20);
  assert.equal(C().door, null, '亲密度早就够第二只了，也要等下一个下雨的晚上');
  assert.equal(C().list.length, 2);
  assert.equal(C().adopt(s, 0, 'x'), '', '门口没有了');
});

test('没理它：下一个下雨下雪的晚上再来，不丢；最多三只', () => {
  const s = doorDay(8);
  s.clock = 19.2;
  assert.ok(run(40, () => C().door && C().door.there));
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  assert.equal(C().door, null);
  s.clock = 20; run(2);
  assert.equal(C().door, null, '第 5 天放晴');
  G.Sim.sleep(); G.Sim.nextDay(); G.Home.leave();
  s.clock = 20;
  assert.ok(run(40, () => C().door && C().door.there), '第 6 天又下雪，又来了');
  C().adopt(s, 0, '芝麻');
  assert.equal(C().next(s), 14, '下一只要 14');
  s.cat.love = 99;
  kitten(s); kitten(s);
  C().init(s);
  s.daily.cats = {}; run(3);
  assert.equal(C().door, null, '家里已经有三只小猫了');
  assert.equal(C().next(s), 0);
});

// ---------- 在客栈里玩 ----------

test('盖了客栈就在二楼玩：换着花样，走的都是走得到的路', () => {
  const s = begin(5, { inn: 3 });
  kitten(s, { temper: 'naughty' }); kitten(s, { id: 'k2', name: '芝麻', coat: 'black', temper: 'shy' });
  C().init(s);
  const acts = new Set(), last = new Map(); let hops = 0, moved = 0;
  for (let i = 0; i < 260 / STEP; i++) {
    s.clock = 13;
    G.Sim.update(STEP);
    for (const c of C().list) {
      const a = c.actor, map = a.floor === 2 ? G.Inn.map : G.map;
      if (c.act) acts.add(c.act);
      const t = G.Actor.tileOf(a);
      if (!c.up) assert.ok(G.Map.walkable(map, t.x, t.y), `${c.id} 在 ${a.floor} 楼 ${t.x},${t.y}`); else hops++;
      const was = last.get(c.id);
      if (was && was.floor === a.floor) { const d = G.dist(was.x, was.y, a.x, a.y); assert.ok(d < 40, `${c.id} ${c.act} 一下子挪了 ${d}`); moved += d; }
      last.set(c.id, { x: a.x, y: a.y, floor: a.floor });
    }
  }
  assert.ok(acts.size >= 6, [...acts].join());
  assert.ok(hops > 100, '会跳上床、窗台、柜台');
  assert.ok(moved > 600, '真的走来走去');
  assert.ok(C().list.some((c) => c.actor.floor === 2));
});

test('住客上楼来：醒着的猫多半跟过去，送到房里；胆小的不去', () => {
  const s = begin(5, { restaurant: 5, inn: 5 });
  kitten(s, { temper: 'naughty' }); kitten(s, { id: 'k2', name: '芝麻', coat: 'black', temper: 'shy' });
  C().init(s);
  const met = new Set(), led = new Set();
  for (let day = 0; day < 6; day++) {
    s.inn.rooms.forEach((r) => Object.assign(r, { st: 'free', ask: '' })); G.Inn.guests.length = 0;
    for (let i = 0; i < 80 / STEP; i++) {
      s.clock = 18;
      G.Sim.update(STEP);
      for (const g of G.Inn.guests) {
        if (g.stage !== 'climb') continue;
        met.add(g);
        for (const c of C().list) if (c.act === 'follow' && c.plan.who() === g.actor) { led.add(g); assert.notEqual(c.id, 'k2'); }
      }
    }
  }
  assert.ok(met.size >= 15, `来了 ${met.size} 位`);
  assert.ok(led.size / met.size > 0.35 && led.size < met.size, `${met.size} 位里送了 ${led.size} 位`);
});

test('没盖客栈：在大堂里玩，不出门，不挡在门口', () => {
  const s = begin(5, { inn: 0, restaurant: 2 });
  run(20);                                           // 早上它从小屋出来，先走回店里
  for (let i = 0; i < 150 / STEP; i++) {
    s.clock = 13;
    G.Sim.update(STEP);
    const c = cat(), t = G.Actor.tileOf(c.actor), r = G.map.restaurant;
    assert.notEqual(c.actor.floor, 2);
    assert.ok(t.x >= r.ox && t.x < r.ox + r.w && t.y >= r.oy && t.y < r.oy + r.h, `${t.x},${t.y}`);
    if (!c.actor.moving && !c.up) assert.ok(!r.door.some((d) => Math.abs(d.x - t.x) < 1 && t.y >= d.y - 1), '没坐在门口');
  }
});

test('晚上有一只跟着回小屋；早上出门，它跟着你出来，走回客栈', () => {
  const s = begin(5);
  kitten(s); C().init(s);
  s.clock = 12;
  assert.equal(C().guest(s), null, '白天窝里没有');
  s.clock = 19.5;
  const who = C().guest(s).id;
  assert.ok(run(60, () => cat(who).away), '走回小屋去了');
  assert.equal(C().list.filter((c) => c.away).length, 1);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.ok(C().guest(s), '早上还睡在窝里');
  G.Home.leave();
  run(0.2);
  assert.ok(C().list.every((c) => !c.away));
  const c = C().list.find((q) => q.actor.floor !== 2);
  assert.ok(c && G.dist(c.actor.x, c.actor.y, G.player.x, G.player.y) < 40, '就在你脚边');
  assert.ok(run(60, () => c.actor.floor === 2), '自己走回客栈');
});

test('戴上猫耳朵，猫就跟着走；摘了就不跟了', () => {
  const s = begin(5, { inn: 0 });
  G.Actor.place(G.player, 24, 22);
  run(1);
  s.wear.own.catears = 1; s.wear.hat = 'catears';
  run(14);
  assert.equal(cat().act, 'follow');
  assert.ok(G.dist(cat().actor.x, cat().actor.y, G.player.x, G.player.y) < 48);
  s.wear.hat = '';
  run(16);
  assert.notEqual(cat().act, 'follow');
});

// ---------- 摸摸、碰翻东西、签、留言 ----------

test('点一下：先摸摸，今天摸过了就打开猫一家的面板；楼上的在楼上点得到', () => {
  const s = begin(5), log = record('cat:pet', 'ui:open');
  G.Actor.place(G.player, 24, 13); G.Inn.up(G.player);
  assert.ok(run(30, () => cat().actor.floor === 2 && cat().there));
  const c = cat(), a = c.actor;
  const x = a.x, y = a.y - G.Inn.LIFT - (c.up || 0);
  assert.equal(C().at(x, y - 5), 'cat');
  assert.equal(G.Sim.tap(x, y - 5), 'extra');
  assert.deepEqual([log[0].evt, log[0].p.id, log[0].p.first], ['cat:pet', 'cat', true]);
  assert.equal(G.Sim.tap(x, y - 5), 'extra');
  assert.deepEqual([log[1].evt, log[1].p.panel, log[1].p.id], ['ui:open', 'cats', 'cat']);
  G.Inn.down(G.player);
  assert.equal(C().at(x, y - 5), '', '在楼下就点不着楼上的');
});

test('动作键：走到没摸过的猫跟前是「摸摸」；灶上有事时不抢', () => {
  const s = begin(5, { inn: 0 });
  s.clock = 15;                                // 两市中间，店里没人
  run(3);
  const a = cat().actor;
  G.Actor.stop(a);
  G.player.x = a.x + 6; G.player.y = a.y + 4;
  const n = G.Sim.near();
  assert.equal(n.label, '摸摸橘子');
  assert.equal(n.kind, 'pet');
  G.Sim.act();
  assert.equal(s.cat.love, 4);
  assert.ok(!G.Sim.near() || G.Sim.near().kind !== 'pet', '摸过了，不再占着动作键');
});

test('碰翻东西：店里坐着人、看得见的时候才演，一天最多一回，客人多给一点', () => {
  let seen = 0;
  for (let day = 5; day < 25; day++) {
    const s = begin(day, { inn: 0 });
    s.open = true;
    G.Actor.place(G.player, 24, 15);
    for (let i = 0; i < 3; i++) { const c = G.Restaurant.spawn('traveler'); Object.assign(c, { state: 'eat', t: 999 }); G.Actor.place(c.actor, 19 + i * 3, 15); }
    const log = record('cat:oops'), coins = s.coins, tips = s.stats.tipsToday;
    for (let i = 0; i < 60 / STEP; i++) { s.clock = 12.5; for (const c of G.customers) { c.state = 'eat'; c.t = 999; } G.Sim.update(STEP); }
    assert.ok(log.length <= 1);
    if (!log.length) { assert.equal(s.stats.tipsToday, tips); continue; }
    seen++;
    const { n, coins: got } = log[0].p;
    assert.ok(n >= 2 && Number.isInteger(got) && got > 0 && got < 60 * n);
    assert.equal(s.stats.tipsToday - tips, got);
    assert.ok(s.coins - coins >= got);
  }
  assert.ok(seen >= 4 && seen <= 14, `二十天里碰翻 ${seen} 回`);
});

test('偶尔叼回一支签：推门出去才给，一天一支；预先翻日子的存档副本不会多给', () => {
  const s = begin(5), log = record('lots:got');
  let days = 0;
  for (let i = 0; i < 40; i++) {
    G.Sim.sleep();
    const before = s.lots;
    G.Sim.snapshot(); G.Sim.snapshot();
    assert.equal(s.lots, before);
    G.Sim.nextDay(); G.Home.leave();
    run(0.3);
    if (s.lots > before) { days++; assert.equal(s.lots, before + 1); }
    run(0.5);
    if (s.day > 28) { s.day = 5; }
  }
  assert.ok(days >= 3 && days <= 16, `四十天叼回 ${days} 支`);
  assert.equal(log.filter((e) => /橘子/.test(e.p.why)).length, days);      // 别的签，是当天的新鲜事没赶上给的
});

test('房钱多 4%，留言簿里有时候写的是猫', () => {
  const s = begin(5, { inn: 1 }), log = record('inn:pay');
  let named = 0, n = 0;
  for (let i = 0; i < 30; i++) {
    Object.assign(s.inn.rooms[0], { st: 'in', seed: 7 + i, town: '', ask: '', happy: 0 });
    s.day = 5 + (i % 20); s.clock = 9;
    G.Inn.init(G.map, s);
    G.Inn.guests.forEach((g) => { g.day = s.day - 1; g.out = 6; });
    G.Inn.update(STEP, s);
    const e = log[log.length - 1].p;
    n++;
    assert.equal(e.coins, Math.round(G.Inn.price(s) * 1.04));
    if (/橘子/.test(e.text)) { named++; assert.equal(s.inn.notes[0].text, e.text); }
    assert.ok(e.text.length <= 44 && !/\$|undefined/.test(e.text));
  }
  assert.ok(named >= 3 && named <= 20, `${n} 条里 ${named} 条写猫`);
});

test('早上叼来的鱼：大猫两条，养大的小猫每只多一条', () => {
  const s = begin(5);
  assert.equal(G.Events.catGift(s).n, 2);
  kitten(s, { love: 12 }); kitten(s, { love: 1 });
  assert.equal(G.Events.catGift(s).n, 3);
});
