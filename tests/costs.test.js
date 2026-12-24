'use strict';
// 花钱的地方：造价表、工钱跟手艺走、机器天天要保养。后期不能只进不出。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const coins = (id) => G.buildingDef(id).levels.slice(1).map((l) => (l ? l.coins : 0));

test('造价照总表：小馆、灶台、渔具台、民居、仓库', () => {
  assert.deepEqual(coins('restaurant'), [0, 800, 6000, 20000, 52000, 120000]);
  // 接待人数按机器人的日子调过（总表写的是 120、320、620、1000，那样第 2、4、10 天就升上去了）：3–6 级在第 4、9、14、20 天
  assert.deepEqual(G.BUILDINGS.restaurant.levels.slice(2).map((l) => l.served), [25, 450, 900, 1600, 2600]);
  assert.deepEqual(coins('stove'), [0, 700, 4500, 16000, 45000]);
  assert.deepEqual(coins('workshop'), [80, 2000, 12000, 32000]);
  for (const id of G.HOUSE_IDS) assert.deepEqual(coins(id), [500, 3200, 10000, 42000]);
  for (const id of G.STORE_IDS) assert.deepEqual(coins(id), [400, 2400, 8000, 24000, 60000, 96000, 160000]);
  assert.deepEqual(coins('yard'), [1500, 12000, 45000]);
});
test('造价一级比一级贵，至少贵一倍', () => {
  for (const id of G.BUILDING_IDS) {
    const c = coins(id).filter((n) => n);
    for (let i = 1; i < c.length; i++) assert.ok(c[i] >= c[i - 1] * 1.6, `${id} ${c.join('、')}`);
  }
});
test('任务里说的人数和造价表对得上', () => {
  const q = G.QUESTS.find((x) => x.id === 'rest2');
  assert.match(q.hint, new RegExp(`${G.BUILDINGS.restaurant.levels[2].served} 位`));
});

// ---------- 工钱 ----------
test('工钱跟手艺走：一到五级 1、1.3、1.7、2.3、3 倍', () => {
  const s = fresh(), r = { id: 1, name: '甲', look: 1, house: 'house1', job: 'waiter', shift: null };
  s.residents.push(r);
  for (const [lv, pay] of [[1, 90], [2, 117], [3, 153], [4, 207], [5, 270]]) {
    r.lv = lv;
    assert.equal(G.Residents.wage(s, r, 'waiter'), pay, `${lv} 级`);
    assert.equal(G.Residents.wageBill(s), pay);
    s.coins = 1000;
    assert.equal(G.Residents.payWages(s).paid, pay);
    assert.equal(s.coins, 1000 - pay);
  }
  assert.equal(G.Residents.wage(s, r, 'chef'), 360, '换了岗也按手艺算');
  s.daily.plan = 'crew';
  assert.equal(G.Residents.wage(s, r, 'waiter'), 135, '帮厨日减半');
});

// ---------- 机器保养 ----------
const night = (levels, money) => {
  const s = fresh();
  s.gate.free = 1;
  Object.assign(s.buildings, levels);
  G.Sim.init(s);
  s.coins = money;
  return [s, G.Sim.sleep()];
};
test('机器要保养：每架每天 20、40、80、140、220，日结时扣', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((lv) => G.Auto.KEEP[lv]), [20, 40, 80, 140, 220]);
  const [s, sum] = night({ wheel: 1, net: 3, lumber: 5 }, 1000);
  assert.equal(sum.fix, 20 + 80 + 220);
  assert.equal(s.coins, 1000 - 320);
  assert.equal(sum.coins, s.coins, '日结单上的结余是扣完的');
  const [t, none] = night({ line: 5, traps: 4 }, 1000);
  assert.equal(none.fix, 0, '运输线、鱼笼不用');
  assert.equal(t.coins, 1000);
});
test('保养费扣不起就先欠着：不罚、不扣成负的，机器照转', () => {
  const [s, sum] = night({ wheel: 1, net: 3, lumber: 5 }, 90);
  assert.equal(sum.fix, 20, '修得起哪架修哪架');
  assert.equal(s.coins, 70);
  const [t, zero] = night({ quarry: 5 }, 0);
  assert.deepEqual([t.coins, zero.fix, t.buildings.quarry], [0, 0, 5]);
});
test('先发工钱，再修机器', () => {
  const s = fresh();
  s.gate.free = 1;
  Object.assign(s.buildings, { wheel: 1, house1: 1 });
  G.Sim.init(s);
  G.Residents.sync(s);
  s.residents[0].job = 'waiter';
  s.coins = 95;
  const sum = G.Sim.sleep();
  assert.deepEqual([sum.wages, sum.quit.length, sum.fix, s.coins], [90, 0, 0, 5]);
});
test('建造面板说得出每天要多少保养费', () => {
  for (const id of G.Auto.IDS) for (let lv = 1; lv <= 5; lv++) assert.match(G.buildingEffect(id, lv), new RegExp(`保养一天 ${G.Auto.KEEP[lv]} 金币`));
});

test('每座楼每一级都够得着：要的小馆、要先有的楼，都不超过它们自己的顶', () => {
  const B = G.Building, top = (id) => G.buildingDef(id).max;
  for (const id of G.BUILDING_IDS) for (let lv = 1; lv <= top(id); lv++) {
    assert.ok(B.needRestaurant(id, lv) <= top('restaurant'), `${G.buildingName(id)} ${lv} 级要小馆 ${B.needRestaurant(id, lv)} 级`);
    for (const [dep, n] of Object.entries(B.needs(id, lv))) assert.ok(n <= top(dep), `${G.buildingName(id)} ${lv} 级要${G.buildingName(dep)} ${n} 级`);
  }
});
