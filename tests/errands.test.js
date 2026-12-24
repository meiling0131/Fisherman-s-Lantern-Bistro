'use strict';
// 见识：和主线并排的一串任务，讲后来才有的新鲜玩意儿。做不做、先做哪件都行。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const Q = () => G.Quests;
const ids = (s) => Q().errands(s).map((e) => e.def.id);
/** 主线做到小馆 3 级往后，什么都不缺。 */
function mid(seed) {
  const s = fresh(seed);
  s.quest.index = G.QUESTS.findIndex((q) => q.id === 'star3');
  s.buildings.restaurant = 3; s.buildings.pier = 1;
  s.coins = 1e6; s.wood = s.stone = 9999;
  s.gate.free = 1;                                   // 不看日子，见 gates.test.js
  G.Sim.init(s);
  return s;
}

test('见识：样样写得齐全，名字不重，一开局一件都没有', () => {
  const seen = {};
  for (const e of G.ERRANDS) {
    assert.ok(e.text && e.hint && e.goal >= 1 && e.reward > 0, e.id);
    assert.ok(e.text.length <= 14, e.text);
    assert.ok(!seen[e.id] && !G.QUESTS.some((q) => q.id === e.id), e.id + ' 和别的任务重名');
    seen[e.id] = 1;
  }
  assert.deepEqual(ids(fresh()), []);
});

test('见识：小馆、大集升上去，一件件冒出来；领过的不再出现', () => {
  const s = fresh();
  s.buildings.restaurant = 2;
  assert.deepEqual(ids(s), ['wheel', 'bazaar']);
  s.buildings.wheel = 1;
  const log = record('quest:done', 'quest:claimed'), coins = s.coins;
  Q().update(s); Q().update(s);
  assert.equal(log.filter((e) => e.evt === 'quest:done').length, 1, '做好了只报一声');
  assert.equal(Q().claimSide(s, 'bazaar'), 0, '没做好的领不了');
  const pay = Q().claimSide(s, 'wheel');
  assert.equal(s.coins, coins + pay);
  assert.ok(pay > 0 && log.some((e) => e.evt === 'quest:claimed' && e.p.reward === pay));
  assert.equal(Q().claimSide(s, 'wheel'), 0);
  assert.deepEqual(ids(s), ['bazaar']);
});

test('屏幕上挂哪一件：先是主线；小馆 3 级往后，挂头一件做得起的见识', () => {
  const s = fresh();
  s.buildings.restaurant = 2; s.coins = 1e6;
  assert.equal(Q().now(s).def.id, 'river', '教人上手的那几步还没走完，不来抢');
  const m = mid();
  assert.equal(Q().now(m).def.id, 'wheel');
  assert.equal(Q().now(m).side, true);
  m.coins = 0;
  assert.equal(Q().now(m).def.id, 'star3', '钱不够盖，就还是主线');
});

test('见识：自己挑一件先做；做完领了，挑的那件自己放下', () => {
  const s = mid();
  Q().pin(s, 'bazaar');
  assert.equal(Q().now(s).def.id, 'bazaar');
  s.coins = 0;
  assert.equal(Q().now(s).def.id, 'bazaar', '自己挑的，钱不够也挂着');
  Q().pin(s, 'bazaar');
  assert.notEqual(Q().now(s).def.id, 'bazaar', '再点一下就放下');
  Q().pin(s, 'bazaar');
  s.buildings.bazaar = 1;
  Q().claimSide(s, 'bazaar');
  assert.equal(s.quest.pin, '');
  assert.equal(Q().now(s).def.id, 'haggle', '集开了，接着去摆摊');
});

test('见识：做好的先挂出来等着领；一次全领，主线和见识都算上', () => {
  const s = mid();
  s.buildings.road = 1; s.buildings.bazaar = 1;
  Q().update(s);
  assert.equal(Q().now(s).done, true);
  s.rep = 60;                                            // 口碑也够 3 星了
  const coins = s.coins, sum = Q().claimAll(s);
  assert.ok(sum.n >= 3, '东山路、大集、口碑');
  assert.equal(s.coins, coins + sum.coins);
  assert.ok(!Q().now(s) || !Q().now(s).done);
});

test('见识：要盖楼的指着工地；那座楼正盖着就先不催', () => {
  const s = mid();
  Q().pin(s, 'bazaar');
  assert.equal(Q().site(s), 'bazaar');
  assert.equal(G.Sim.guide().obj.id, 'bazaar');
  s.sites = [{ id: 'bazaar', toLevel: 1, hoursLeft: 1, hoursTotal: 1 }];
  assert.equal(Q().building(s), true);
  assert.equal(G.Sim.guide(), null);
});

test('见识：地图上没有工地的（运输线、客栈），大按钮提醒去升级', () => {
  const s = mid();
  s.buildings.restaurant = 4; s.buildings.stove = 3;
  for (const id of ['line', 'inn']) { Q().pin(s, id); assert.equal(G.Sim.upgrade(), id); }
});

test('见识：每一件的箭头都指得对地方', () => {
  const s = mid();
  Object.assign(s.buildings, { restaurant: 6, bazaar: 5, road: 3, wheel: 1, line: 1, lumber: 1, quarry: 1, inn: 1 });
  s.towns.sand.been = 1; s.bazaar.sold = 5000; s.day = 9; s.clock = 19; s.daily = G.newDaily(9);
  G.Map.refresh(G.map, s);
  const to = { haggle: 'mine', toss: 'toss', goose: 'toss', goldfish: 'scoop', crab: 'crab', suit: 'cloth', decor: 'prize', opera: 'stage', sky: 'sky', fame: 'mine' };
  for (const e of G.ERRANDS) {
    s.quest.pin = '';
    if (!ids(s).includes(e.id)) continue;
    Q().pin(s, e.id);
    if (Q().now(s).done) continue;
    const t = G.Sim.guide();
    if (to[e.id]) assert.equal(t.obj.act === 'bazaar' && t.obj.id, to[e.id], e.id);
    else if (['town', 'branch', 'journal', 'places'].includes(e.id)) assert.equal(t.obj.act, 'station', e.id);
    else if (e.id === 'taste') assert.equal(t.obj.act, 'stove', e.id);
  }
});

test('见识：游记数记得最多的那一处；外镇数去过几处，没有新去处的时候不催', () => {
  const s = mid(), { IDS } = G.Town, row = (id) => Q().errands(s).find((e) => e.def.id === id), def = (id) => G.ERRANDS.find((e) => e.id === id);
  assert.deepEqual([def('places').goal, ...IDS.map((id) => G.TOWNS[id].out.sights.length)], [IDS.length, ...IDS.map(() => def('journal').goal)]);
  assert.deepEqual([row('journal'), row('places')], [undefined, undefined], '还没出过门');
  s.buildings.road = 3;
  Object.assign(s.towns.sand, { been: 2, seen: { a: 3, b: 4 } }); Object.assign(s.towns.snow, { been: 1, seen: { a: 5, b: 5, c: 6 } });
  assert.deepEqual([row('journal').cur, row('places').cur, def('places').now(s)], [3, 2, false]);
  s.towns.snow.been = 0;
  assert.equal(def('places').now(s), true);
});

test('见识：眼下做不了的不挂到屏幕上（没有戏、不过节）', () => {
  const s = mid();
  Object.assign(s.buildings, { restaurant: 6, bazaar: 5 });
  s.day = 10; s.clock = 9; s.daily = G.newDaily(10);
  for (const e of G.ERRANDS) if (e.id !== 'opera' && e.id !== 'fest') s.quest.side[e.id] = 2;
  assert.ok(ids(s).includes('opera'));
  assert.equal(Q().now(s).side, undefined, '今晚没戏，也不过节，挂主线');
  s.day = 9; s.daily = G.newDaily(9);
  assert.equal(Q().now(s).def.id, 'opera', '赶集的日子晚上有戏');
});

test('见识：大白鹅、观海轮这些，做过一回就一直算数', () => {
  const s = mid();
  s.buildings.restaurant = 6; s.buildings.bazaar = 5;
  G.Map.refresh(G.map, s);
  const at = (id) => Q().errands(s).find((e) => e.def.id === id);
  assert.equal(at('goose').cur, 0);
  const g = G.Bazaar.begin(s, 'toss');
  g.hits.push('goose'); g.score = 6; g.done = true;
  G.Bazaar.finish(s, g);
  assert.equal(at('goose').done, true);
  assert.equal(at('sky').cur, 0);
  G.Bazaar.ride(s);
  s.daily = G.newDaily(s.day + 1);
  assert.equal(at('sky').done, true);
});

test('见识：老存档没有这几个字段，也照样能玩', () => {
  const s = mid();
  s.quest = { index: 3, done: false };
  const back = G.deserialize(G.serialize(s));
  assert.deepEqual(back.quest, { index: 3, done: false, side: {}, pin: '', later: {} });
  delete s.quest.side; delete s.quest.pin;
  Q().update(s);
  assert.ok(Q().now(s));
  assert.ok(G.isBlank(G.newState()));
});

test('见识：满级老玩家（第 9 天、主线一件没领）一进来就有新鲜事可做', () => {
  const s = fresh();
  for (const id of ['restaurant', 'stove', 'workshop', 'garden', 'storage', 'pier']) s.buildings[id] = G.buildingDef(id).max;
  s.coins = 250000; s.day = 9; s.flags.reachedRiver = true; s.wood = s.stone = 137;
  Object.assign(s.stats, { served: 400, cookedTotal: 400 });
  s.stats.caught = { crucian: 9, shrimp: 9, carp: 9, bream: 3, tuna: 3 }; s.stats.cooked.braised_carp = 9;
  Q().update(s);
  Q().claimAll(s);
  const list = Q().errands(s);
  assert.ok(list.length >= 5, list.map((e) => e.def.id).join());
  assert.ok(list.every((e) => !e.done));
});
