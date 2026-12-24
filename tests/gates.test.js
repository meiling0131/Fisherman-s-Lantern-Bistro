'use strict';
// 自动的东西按日子一样一样放开：第几天起请得到谁、造得了什么；日子没到怎么说；主线里要雇人的那一步不催也不卡。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const J = G.Gate, B = G.Building, R = G.Residents, Q = G.Quests;
/** 第 day 天的状态；o.free 是早先的存档；people 几位闲着的居民。 */
function at(day, o) {
  const s = fresh();
  s.day = day;
  Object.assign(s, { coins: 9e6, wood: 9e4, stone: 9e4 });
  s.stats.served = 9999;
  if (o && o.free) s.gate.free = 1;
  for (let i = 0; i < ((o && o.people) || 0); i++) s.residents.push({ id: i + 1, name: '邻居' + i, look: 1, house: 'house1', job: null, shift: null });
  return s;
}
const WHEN = {                 // 合同里的日程：第 1、2、3……个（级）各是第几天
  traps: [2, 4, 8, 12], waiter: [4, 9, 15], laborer: [5, 11, 17], fisher: [6, 12, 18], chef: [10], sailor: [15, 18, 22], wheel: [7], line: [8, 11, 14, 18, 22],
  net: [12], lumber: [13], quarry: [13], cottage: [5], wardrobe: [4],
};

// ---------- 日程 ----------
test('日程照表：前一天还不行，到了那天就行', () => {
  for (const key of Object.keys(WHEN)) {
    WHEN[key].forEach((day, i) => {
      assert.equal(J.day(key, i + 1), day, `${key} ${i + 1}`);
      assert.notEqual(J.why(at(day - 1), key, i + 1), '', `${key} 第 ${i + 1} 个，第 ${day - 1} 天`);
      assert.equal(J.why(at(day), key, i + 1), '', `${key} 第 ${i + 1} 个，第 ${day} 天`);
    });
  }
});
test('表里没写的不拦：别的楼、更高的级；不说第几个就是头一个', () => {
  const s = at(1);
  for (const [key, nth] of [['restaurant', 2], ['storage', 1], ['waiter', 4], ['chef', 2], ['wheel', 2], ['wheel', 5], ['builder', 1], ['page', 1]]) {
    assert.equal(J.why(s, key, nth), '', key);
    assert.equal(J.day(key, nth), 0, key);
  }
  assert.equal(J.why(s, 'waiter'), J.why(s, 'waiter', 1));
  assert.equal(J.day('waiter'), 4);
});
test('早先的存档一律不拦', () => {
  const s = at(1, { free: true });
  for (const key of Object.keys(WHEN)) WHEN[key].forEach((d, i) => assert.equal(J.why(s, key, i + 1), ''));
  assert.deepEqual(J.today(at(4, { free: true })), []);
});
test('日子从故事开头数：晚几天才开始的，晚几天放开', () => {
  const s = at(8);
  assert.equal(J.why(s, 'wheel'), '');
  s.tale.from = 3;                                   // 第 3 天才过寒露，今天是第 6 天
  assert.notEqual(J.why(s, 'wheel'), '');
  assert.equal(J.why(s, 'fisher'), '');
});
test('怎么说：还有几天、到时候村里有什么事、就能怎样；一句话说完', () => {
  assert.equal(J.why(at(7), 'chef'), '再过 3 天，收了徒弟就能请厨师');
  assert.equal(J.why(at(9), 'chef'), '明天收了徒弟，就能请厨师');
  assert.equal(J.why(at(8), 'waiter', 2), '明天拜过了年，就能再请一位服务员');
  const seen = new Set();
  for (const key of Object.keys(WHEN)) WHEN[key].forEach((day, i) => {
    for (const d of [1, day - 1]) {
      const t = J.why(at(d), key, i + 1);
      assert.match(t, day - d === 1 ? /^明天.+，就能.+/ : new RegExp(`^再过 ${day - d} 天，.+就能.+`), t);
      assert.ok(t.length <= 30 && !/undefined|。$/.test(t), t);
      seen.add(t);
    }
  });
  assert.ok(seen.size > 30);
});
test('今天新放开了哪几样', () => {
  const names = (d) => J.today(at(d)).map((q) => q.key + q.nth).sort();
  assert.deepEqual(names(1), []);
  assert.deepEqual(names(4), ['traps2', 'waiter1', 'wardrobe1']);
  assert.deepEqual(names(12), ['fisher2', 'net1', 'traps4']);
  assert.deepEqual(names(23), []);
  for (const q of J.today(at(4))) assert.ok(q.text && !/就能/.test(q.text), q.text);
});

// ---------- 雇人 ----------
test('雇人：第 4 天才请得到服务员，第 2 位要到第 9 天；请了的不动', () => {
  const s = at(3, { people: 3 }), log = record('resident:job');
  assert.equal(R.assign(s, 1, 'waiter'), false);
  assert.equal(s.residents[0].job, null);
  assert.equal(log.length, 0);
  s.day = 4;
  assert.equal(R.assign(s, 1, 'waiter'), true);
  assert.equal(R.assign(s, 1, 'waiter'), true, '本来就是，不算再请一位');
  assert.equal(R.assign(s, 2, 'waiter'), false);
  s.day = 9;
  assert.equal(R.assign(s, 2, 'waiter'), true);
  assert.equal(R.assign(s, 1, null), true);
  s.day = 4;                                         // 早就有两位的，日子不对也照样上班
  s.residents[0].job = s.residents[1].job = 'waiter';
  R.payWages(s);
  assert.equal(R.count(s, 'waiter'), 2);
});
test('还能请哪几样：日子到了、没满员的才算；一样都没有就不催', () => {
  const s = at(1, { people: 2 });
  assert.deepEqual(R.openings(s), []);
  s.day = 5;
  assert.deepEqual(R.openings(s).sort(), ['laborer', 'waiter']);
  R.assign(s, 1, 'waiter');
  assert.deepEqual(R.openings(s), ['laborer']);
  s.buildings.yard = 1;
  assert.deepEqual(R.openings(s).sort(), ['builder', 'laborer'], '工匠不看日子，有工棚就行');
});

// ---------- 盖楼 ----------
test('盖楼：日子没到开不了工，说得出原因；到了就行', () => {
  const s = at(6);
  s.buildings.restaurant = 6;
  const r = B.canUpgrade(s, 'wheel');
  assert.equal(r.ok, false);
  assert.deepEqual(r.reasons.map((q) => q.code), ['gate']);
  assert.equal(r.reasons[0].text, J.why(s, 'wheel', 1));
  assert.equal(B.start(s, 'wheel'), false);
  s.day = 7;
  assert.equal(B.canUpgrade(s, 'wheel').ok, true);
  s.buildings.wheel = 1;
  assert.equal(B.canUpgrade(s, 'wheel').ok, true, '第二级不用等');
});
test('鱼笼：第 2 只第 2 天，往后一只一只来；运输线一段一段来', () => {
  const s = at(1), day = (id) => { for (s.day = 1; !B.canUpgrade(s, id).ok; s.day++) assert.ok(s.day < 40); return s.day; };
  s.buildings.restaurant = 6; s.buildings.road = 3;
  for (const id of ['traps', 'line']) WHEN[id].forEach((d, lv) => { s.buildings[id] = lv; assert.equal(day(id), d, `${id} ${lv + 1}`); });
});
test('牌子也等到那天才立', () => {
  const s = at(6);
  s.buildings.restaurant = 6; s.buildings.road = 3;
  assert.equal(B.known(s, 'wheel'), false);
  s.day = 7;
  assert.equal(B.known(s, 'wheel'), true);
  assert.equal(B.known(s, 'net'), false);
});
test('第二天早上地图重新摆，水车的牌子就立出来了', () => {
  const s = at(6);
  s.buildings.restaurant = 6;
  G.Sim.init(s);
  const sign = () => G.map.objects.some((o) => o.act === 'build' && o.id === 'wheel');
  assert.equal(sign(), false);
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(s.day, 7);
  assert.equal(sign(), true);
});

// ---------- 主线里的「雇一位居民上班」 ----------
const HIRE = G.QUESTS.findIndex((q) => q.id === 'hire');
/** 主线走到雇人这一步。 */
function hiring(day, o) {
  const s = at(day, Object.assign({ people: 1 }, o));
  s.buildings.restaurant = 2; s.buildings.house1 = 1;
  s.quest.index = HIRE;
  Q.update(s);
  return s;
}
test('主线：雇人的日子没到，先做后面的，不卡住也不催', () => {
  const s = hiring(2);
  assert.equal(Q.current(s).def.id, 'storage');
  assert.equal(Q.now(s).def.id, 'storage');
  assert.equal(G.Quests.errands(s).some((e) => e.def.id === 'helper'), true, '任务面板里还看得见');
  s.day = 4;
  Q.update(s);
  assert.equal(Q.now(s).def.id, 'helper', '日子到了就挂出来');
  assert.equal(R.assign(s, 1, 'waiter'), true);
  const log = record('quest:done'), c = s.coins;
  Q.update(s);
  assert.deepEqual(log.map((e) => e.p.id), ['helper']);
  assert.equal(Q.claimSide(s, 'helper'), 200);
  assert.equal(s.coins, c + 200);
  assert.equal(Q.claimSide(s, 'helper'), 0, '只赏一回');
  assert.equal(Q.now(s).def.id, 'storage');
  assert.equal(Q.errands(s).some((e) => e.def.id === 'helper'), false);
});
test('主线：日子到了才走到这一步的，和从前一样；已经有人上班的直接算做好', () => {
  const s = hiring(4);
  assert.equal(Q.current(s).def.id, 'hire');
  assert.equal(Q.errands(s).some((e) => e.def.id === 'helper'), false, '不重复列');
  const t = hiring(2, { free: true });
  assert.equal(Q.current(t).def.id, 'hire', '早先的存档不等日子');
  const u = at(2, { people: 1 });
  u.residents[0].job = 'waiter'; u.quest.index = HIRE;
  Q.update(u);
  assert.equal(Q.current(u).def.id, 'hire');
  assert.equal(Q.current(u).done, true);
});
test('主线：放一放的那一步存得住；空白档还是空白档', () => {
  const s = hiring(2), t = G.deserialize(G.serialize(s));
  t.day = 4;
  assert.equal(Q.now(t).def.id, 'helper');
  assert.equal(G.isBlank(fresh()), true);
  assert.equal(G.isBlank(G.deserialize(G.serialize(fresh()))), true);
});
test('见识：水车的日子没到就只列着，不挂到屏幕上', () => {
  const s = at(5);
  s.buildings.restaurant = 3; s.quest.index = G.QUESTS.findIndex((q) => q.id === 'star3');
  assert.ok(Q.errands(s).some((e) => e.def.id === 'wheel'));
  assert.notEqual(Q.now(s).def.id, 'wheel');
  s.day = 7;
  assert.equal(Q.now(s).def.id, 'wheel');
});
test('大按钮：没有岗位可请的时候，不叫人去雇人', () => {
  const s = at(2, { people: 1 });
  s.buildings.house1 = 1; s.quest.index = HIRE;
  G.Sim.init(s);
  assert.equal(G.Sim.hire(), null);
  s.day = 4;
  assert.equal(G.Sim.hire().id, 1);
});
