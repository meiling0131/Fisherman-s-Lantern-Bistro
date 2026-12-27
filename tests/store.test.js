'use strict';
// 仓库：装多少、自动来的只装到八成五、手抓的放不下时把堆得最多的卖给大集腾地方。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const T = 16;
/** 一座大集开张了的村子；more 是另外盖了什么。 */
function begin(more, seed) {
  const s = fresh(seed);
  s.gate.free = 1;
  s.towns.sand.been = 1;                                   // 月牙镇去得了
  Object.assign(s.buildings, { restaurant: 4, storage: 4, workshop: 2, bazaar: 1 }, more || {});
  G.Sim.init(s);
  s.clock = 9;
  s.daily.bazaar.want = ['squid', 'wood'];                 // 今天急收的不是下面用到的鱼
  return s;
}
const run = (sec, until) => { for (let t = 0; t < sec; t += 0.05) { G.Sim.update(0.05); if (until && until()) return true; } return false; };
/** 过到这一天的几点。屋里钟不走，先出门。 */
function until(clock) { if (G.Home.inside) G.Home.leave(); for (let i = 0; i < 20000 && G.state.clock < clock; i++) G.Sim.update(0.1); }
/** 站在河边徒手抓一条小鲫鱼：一定抓得着。 */
function grab(s) {
  const p = G.player, bank = G.map.spots.fisherRiver[1];
  G.Actor.place(p, bank.x, bank.y);
  s.buildings.workshop = 1;
  G.fish.length = 0;
  p.cooldown = 0;
  const f = G.Fishing.add('crucian', p.x - 8, p.y);
  const r = G.Fishing.strike(G.Sim.ctx, f.x, f.y);
  run(1);
  return r;
}

// ---------- 冰窖 ----------

test('冰窖：有一座仓库到了六级，昨天剩下的鱼今天还算鲜的；没有冰窖的隔夜就不算', () => {
  for (const [more, cold] of [[{ storage: 5, storage2: 5, storage3: 5 }, false], [{ storage: 6 }, true], [{ storage: 1, storage3: 6 }, true]]) {
    const s = begin(Object.assign({ bazaar: 0, garden: 0 }, more)), say = JSON.stringify(more);
    assert.equal(G.cellar(s), cold, say);
    s.inv = { squid: 7 };                                  // 前几天的老底子，本来就不算鲜的
    G.addItem(s, 'crucian', 9); G.addItem(s, 'carp', 4);
    G.takeItems(s, { crucian: 1 }, 2);
    s.inv.carp = 3;                                        // 别处拿走了一条，鲜的不能比剩下的还多
    G.Sim.sleep();
    const kept = (q) => ['crucian', 'carp', 'squid'].map((id) => q.daily.fresh[id] || 0), want = cold ? [7, 3, 0] : [0, 0, 0];
    assert.deepEqual(kept(G.deserialize(G.serialize(G.Sim.snapshot()))), want, `${say}：日结时存的档`);
    G.Sim.nextDay();
    assert.deepEqual(kept(s), want, say);
    s.dishes = {}; s.daily.premium = {};
    G.Cooking.wok(s, 'grilled_fish', 2, 1);
    assert.equal(s.daily.premium.grilled_fish || 0, cold ? 2 : 0, `${say}：做出来的菜算不算鲜鱼做的`);
  }
});

// ---------- 渔夫也只装到八成五 ----------

test('渔夫把鱼篓装到八成五就歇着，留一成半给手抓的', () => {
  const s = begin({ house1: 1, bazaar: 0 }), cap = G.fishCap(s), top = Math.floor(cap * 0.85), r = s.residents[0];
  s.inv.crucian = top - 9;
  G.Residents.assign(s, r.id, 'fisher');
  s.clock = 8;
  until(20.5);
  assert.equal(G.fishCount(s), top);
  assert.equal(G.Residents.bag(r), 0, '没地方放就不抓，不用背着干等');
  s.clock = 12;
  run(20);
  assert.equal(G.Residents.status(s, r), '鱼够多了，在水边歇着');
});

test('一种鱼备到六十条就够了：仓库再大也不多捞，空出来的地方留给人', () => {
  const s = begin({ house1: 3, storage: 5, storage2: 5, storage3: 5, wheel: 5, net: 5, pier: 3, line: 5, workshop: 4, restaurant: 6 }), A = G.Auto;
  s.inv = {}; s.coins = 1e5;                               // 工钱发得起
  assert.deepEqual(['crucian', 'squid', 'tuna', 'trout'].map((sp) => A.target(s, sp)), [60, 60, 18, 18]);
  s.day = 5; s.feast = { day: 5, theme: 'carp' };
  assert.equal(A.target(s, 'carp'), 120, '鱼宴要用的照旧加倍');
  s.day = 1; s.feast = G.newState().feast;
  s.trap.hauls = 1;
  s.residents.forEach((r, i) => { r.lv = 5; if (i < 3) G.Residents.assign(s, r.id, 'fisher'); });
  for (let d = 0; d < 3; d++) { until(21); G.Sim.sleep(); G.Sim.nextDay(); }
  G.Home.leave();
  assert.ok(G.fishCount(s) < G.fishCap(s) * 0.5, `${G.fishCount(s)}/${G.fishCap(s)}`);
  s.clock = 9;
  for (const sp of Object.keys(G.FISH)) if (!G.FISH[sp].town) s.inv[sp] = A.target(s, sp) + 5;
  assert.ok(A.room(s) > 0);
  s.residents.forEach((r) => { r.load = {}; });
  run(30);
  assert.equal(G.Residents.status(s, s.residents[0]), '鱼够多了，在水边歇着');
  assert.equal(G.Residents.bag(s.residents[0]), 0);
  s.inv.bream = 3;                                                       // 海里的缺了：过去抓
  run(60, () => G.Residents.bag(s.residents[0]) > 0);
  assert.deepEqual(Object.keys(s.residents[0].load), ['bream']);
});

test('客人正等着的那种，八成五以外照样收', () => {
  const s = begin({ house1: 1, bazaar: 0 }), cap = G.fishCap(s), r = s.residents[0];
  s.inv.carp = Math.floor(cap * 0.9);
  G.customers.push({ id: 1, state: 'wait', want: 'grilled_fish', hint: '', order: null, stage: 'lack', patience: 40, patienceMax: 45, actor: {} });
  r.load = { crucian: 3, shrimp: 3 };
  assert.deepEqual(G.Residents.unload(s, r), { crucian: 1 }, '只收他等着的那一条');
  assert.deepEqual(r.load, { crucian: 2, shrimp: 3 });
});

test('过夜的时候背着的都算数，不看八成五', () => {
  const s = begin({ house1: 1 }), r = s.residents[0], cap = G.fishCap(s);
  s.inv.carp = Math.floor(cap * 0.9);
  r.load = { crucian: 6 };
  G.Residents.settle(s);
  assert.equal(s.inv.crucian, 6);
});

// ---------- 腾地方 ----------

test('手抓的放不下：堆得最多的让大集收走，一回腾出一成，当场说一声', () => {
  const s = begin(), cap = G.fishCap(s), log = record('store:clear'), coins = s.coins, n = Math.ceil(cap * 0.1);
  s.inv = { sardine: cap - 60, crucian: 60 };
  assert.equal(grab(s), 'throw');
  assert.equal(s.inv.crucian, 61, '抓到的放进去了');
  assert.equal(s.inv.sardine, cap - 60 - n);
  assert.deepEqual(log.map((q) => q.p), [{ got: { sardine: n }, n, coins: n * G.Bazaar.plain('sardine') }]);
  assert.equal(s.coins - coins, n * G.Bazaar.plain('sardine'), '照大集的价');
  assert.deepEqual(s.daily.clear, { times: 1, n, coins: n * G.Bazaar.plain('sardine') });
  assert.equal(s.daily.bazaar.coins, n * G.Bazaar.plain('sardine'), '也记在大集的账上');
  grab(s);
  assert.equal(log.length, 1, '腾出来的够装一阵，不是抓一条卖一条');
});

test('两样差不多多：两样都卖一点；鱼宴、货船、订桌要的一条不动', () => {
  const s = begin(), cap = G.fishCap(s), n = Math.ceil(cap * 0.1), { reserve } = G.Boat;
  s.inv = { sardine: 80, crucian: 80, carp: cap - 160 };
  G.Boat.reserve = () => ({ carp: cap });
  const r = G.Auto.fit(s, 1);
  G.Boat.reserve = reserve;
  assert.equal(s.inv.carp, cap - 160);
  assert.equal(r.got.sardine + r.got.crucian, n);
  assert.ok(Math.abs(r.got.sardine - r.got.crucian) <= 1, JSON.stringify(r.got));
});

test('外头带回来的、金贵的不卖；没有别的可卖，就还是满着', () => {
  const s = begin(), cap = G.fishCap(s);
  s.inv = { lobster: 60, tuna: 60, trout: 20, loach: cap - 140 };
  const was = JSON.stringify(s.inv), said = record('toast');
  assert.equal(G.Auto.fit(s, 1), null);
  assert.equal(grab(s), 'full');
  assert.equal(JSON.stringify(s.inv), was);
  assert.match(said[0].p.text, /鱼篓满了/);
});

test('大集没开张、关了开关：和从前一样，满了就是满了', () => {
  for (const [more, sell] of [[{ bazaar: 0 }, true], [{}, false]]) {
    const s = begin(more), cap = G.fishCap(s);
    s.auto.sell = sell;
    s.inv = { sardine: cap };
    assert.equal(grab(s), 'full');
    assert.equal(s.inv.sardine, cap);
    assert.equal(s.daily.clear.times, 0);
  }
});

test('收鱼笼、搬空机器的箱子，放不下的也先腾地方', () => {
  const s = begin({ wheel: 2 }), cap = G.fishCap(s);
  s.inv = { sardine: cap };
  s.trap.hauls = 1; s.trap.fish = { shrimp: 5 };
  assert.deepEqual(G.Trap.haul(s), { got: { shrimp: 5 }, left: 0 });
  s.inv.sardine += cap - G.fishCount(s);
  s.auto.box.wheel = { carp: 9 };
  assert.deepEqual(G.Auto.collect(s, 'wheel'), { got: { carp: 9 }, left: 0 });
  assert.equal(s.daily.clear.times, 2);
});

test('从外镇、海上带回来的都放得进去，家里多的腾出去', () => {
  const s = begin({ road: 2 }), cap = G.fishCap(s);
  s.inv = { sardine: cap - 40, crucian: 40 };
  G.Town.go('sand');
  assert.equal(G.addItem(s, 'loach', 30), 30);
  const log = record('store:clear');
  G.Town.back();
  assert.equal(s.inv.loach, 30);
  assert.ok(G.fishCount(s) <= cap, `${G.fishCount(s)}/${cap}`);
  assert.equal(log.length, 1);
  assert.equal(log[0].p.got.loach, undefined);
});

test('机器、渔夫自己不会为了多捞去卖鱼：一天下来一回也不腾', () => {
  const s = begin({ house1: 2, wheel: 5, net: 5, pier: 3, line: 5, storage: 3 });
  s.trap.hauls = 1;
  s.residents.forEach((r) => G.Residents.assign(s, r.id, 'fisher'));
  until(23);
  assert.ok(G.fishCount(s) <= Math.floor(G.fishCap(s) * 0.85));
  G.Sim.sleep(); G.Sim.nextDay();
  assert.equal(s.daily.clear.times, 0);
  assert.equal(s.daily.bazaar.coins, 0);
});

test('自动存档时只看不动：人在外头，家里满着，不会偷偷卖鱼', () => {
  const s = begin({ road: 2 }), cap = G.fishCap(s);
  s.inv = { sardine: cap };
  G.Town.go('sand');
  G.addItem(s, 'loach', 10);
  const log = record('store:clear'), snap = G.Sim.snapshot();
  assert.equal(snap.inv.loach, 10); assert.equal(snap.inv.sardine, cap);
  assert.equal(log.length, 0);
});

test('开关、今天腾了几回都存得住；老存档默认开着', () => {
  const s = begin();
  s.auto.sell = false; s.daily.clear = { times: 2, n: 40, coins: 300 };
  const back = G.deserialize(G.serialize(s));
  assert.equal(back.auto.sell, false);
  assert.deepEqual(back.daily.clear, { times: 2, n: 40, coins: 300 });
  const old = JSON.parse(G.serialize(s));
  delete old.auto.sell; delete old.daily.clear;
  const was = G.deserialize(JSON.stringify(old));
  assert.equal(was.auto.sell, true);
  assert.deepEqual(was.daily.clear, { times: 0, n: 0, coins: 0 });
});
