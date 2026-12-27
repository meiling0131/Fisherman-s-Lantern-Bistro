'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const H = () => G.Home;
const D = () => G.Decor;
/** 各镇送的几样：游记记满了送的、镇上人给的、换来的，在各镇自己的测试里管；渔船带回来的在 crew.test.js 里管。 */
const AFAR = new Set(G.Town.IDS.flatMap((id) => { const o = G.TOWNS[id].out; return [o.gift, ...[...o.talks, ...(o.swap ? o.swap.offers : [])].flatMap((q) => Object.keys(q.give || {}))]; }).concat(G.Crew.FINDS.map((f) => f.decor), 'early_back', G.Zhou.RANKS.flatMap((r) => (r.gift ? r.gift[1] : []))));

for (const g of Object.values(G.Prize.GOODS).flat()) AFAR.add(g.id);      // 彩头铺换的，在 prize.test.js 里管

/** 开一局。day 第几天、clock 几点、lv 小馆几级、cot 小屋几级、coins 金币；故事从第 1 天讲起。 */
function start(o) {
  const q = Object.assign({ day: 5, clock: 10, lv: 1, cot: 1, coins: 99999 }, o);
  const s = fresh(1);
  s.day = q.day;
  s.daily = G.newDaily(q.day);
  s.clock = q.clock;
  s.coins = q.coins;
  s.buildings.restaurant = q.lv;
  s.buildings.cottage = q.cot;
  s.tale.from = 1; s.tale.read = 9;
  G.Sim.init(s);
  return s;
}
function run(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return false;
}
/** 白拿 n 件，摆在 (x, y)。 */
function set(s, id, x, y, r) { D().give(s, id); return D().put(s, id, x, y, r); }
for (const q of G.Album.GIFTS) for (const f of q.furn || []) AFAR.add(f);      // 相册集够了张数送的，在 album.test.js 里管
const thing = (act) => H().map.objects.find((o) => o.act === act);
const furn = (id) => H().map.objects.find((o) => o.id === id);
const FLOOR = () => Object.keys(G.FURNITURE).filter((id) => G.FURNITURE[id].on === 'floor');

// ---------- 扩建 ----------

test('小屋：1 级起，扩到 3 级是一整间，花费照总设计；一级比一级宽敞一倍多，三级的地面是头一级的六倍多。厢房、小院在 tests/homeyard.test.js', () => {
  const def = G.BUILDINGS.cottage;
  assert.deepEqual([def.name, def.start], ['小屋', 1]);
  assert.deepEqual(def.levels.slice(2, 4).map((c) => c.coins), [2400, 48000]);
  assert.deepEqual(def.size.slice(1, 4), [[9, 9], [16, 12], [24, 16]]);
  const floor = def.size.slice(1, 4).map(([w, h]) => (w - 2) * (h - 3));
  for (let i = 1; i < 3; i++) assert.ok(floor[i] >= floor[i - 1] * 2, `${i + 1} 级只比前一级大了一点：${floor}`);
  assert.ok(floor[2] >= floor[0] * 6);
  assert.equal(G.newState().buildings.cottage, 1);
  for (let lv = 1; lv <= 5; lv++) assert.ok(G.buildingEffect('cottage', lv).length > 0);
  for (let lv = 2; lv <= 5; lv++) assert.ok(G.doneText('cottage', lv).includes('小屋'));
});

test('第 5 天起才能扩建：没到日子说还差几天，早先的存档不拦', () => {
  const s = start({ day: 3, lv: 2 });
  s.wood = s.stone = 999;
  const why = () => G.Building.canUpgrade(s, 'cottage').reasons;
  assert.equal(why().length, 1);
  assert.match(why()[0].text, /再过 2 天/);
  assert.equal(why()[0].code, 'gate');
  assert.equal(G.Building.start(s, 'cottage'), false);
  s.gate.free = 1;
  assert.equal(G.Building.canUpgrade(s, 'cottage').ok, true);
  s.gate.free = 0;
  s.day = 5;
  assert.equal(G.Building.canUpgrade(s, 'cottage').ok, true);
  assert.ok(G.Building.start(s, 'cottage'));
  assert.equal(G.Building.sites(s)[0].id, 'cottage');
});

test('一级一级要小馆 2、4、6 级', () => {
  const s = start({ day: 20, coins: 999999 });
  s.wood = s.stone = 9999;
  for (const [cot, rest] of [[1, 2], [2, 4], [3, 6]]) {
    s.buildings.cottage = cot;
    s.buildings.restaurant = rest - 1;
    assert.equal(G.Building.canUpgrade(s, 'cottage').ok, false, `${cot} 级`);
    s.buildings.restaurant = rest;
    assert.equal(G.Building.canUpgrade(s, 'cottage').ok, true, `${cot} 级`);
  }
});

test('每一级屋里都摆得下原来那几样，位置不动，门在最底下那排，样样走得到', () => {
  const at = {};
  for (let cot = 1; cot <= 3; cot++) for (let lv = 1; lv <= 6; lv++) {
    start({ cot, lv });
    H().enter();
    const [w, h] = G.BUILDINGS.cottage.size[cot], map = H().map;
    assert.deepEqual([map.w, map.h], [w, h]);
    assert.deepEqual([thing('door').x, thing('door').y], [4, h - 1]);
    for (let x = 0; x < w; x++) assert.equal(G.Map.walkable(map, x, h - 1), x === 4, `底下那排只有门能走：${x}`);
    for (let y = 2; y < h; y++) assert.equal(G.Map.walkable(map, w - 1, y), false, '右边有墙');
    const me = G.Actor.tileOf(G.player);
    for (const o of map.objects.filter((q) => q.act)) {
      if (o.act !== 'door' && o.act !== 'seaview') assert.deepEqual([o.x, o.y], at[o.act] || (at[o.act] = [o.x, o.y]), `${o.act} 挪了地方`);
      const t = G.Map.standTile(map, o, G.player.x, G.player.y);
      assert.ok(t && G.Path.find(map, me.x, me.y, t.x, t.y), `小屋 ${cot} 级、小馆 ${lv} 级：走不到 ${o.act}`);
    }
  }
});

test('三级多一扇看海的落地窗，在新添的那一头', () => {
  start({ cot: 2, lv: 6 });
  H().enter();
  assert.equal(thing('seaview'), undefined);
  start({ cot: 3, lv: 6 });
  H().enter();
  assert.ok(thing('seaview').x > G.BUILDINGS.cottage.size[2][0] - 2, '二级时挂在墙上的不会被它占了');
  const log = record('toast');
  G.Sim.visit(thing('seaview'));
  assert.ok(run(20, () => log.length > 0));
});

test('扩大以后照样能醒来、走到床边、走出门', () => {
  start({ cot: 3, lv: 6, clock: 20 });
  const log = record('ui:open');
  H().enter();
  assert.ok(run(15, () => log.length > 0));
  assert.equal(log[0].p.panel, 'sleep');
  G.Sim.nextDay && G.Sim.sleep();
  G.Sim.nextDay();
  assert.equal(H().inside, true);
  run(3);
  const at = G.Actor.tileOf(G.player);
  assert.deepEqual([at.x, at.y], [3, 3], '站在床边');
  G.Sim.visit(thing('door'));
  assert.ok(run(20, () => !H().inside));
  assert.deepEqual(G.Actor.tileOf(G.player), G.map.spots.home);
});

// ---------- 家具册 ----------

test('家具五十来件，墙纸地板各四五种，送的二十三件；价钱 60 到 15000', () => {
  const all = Object.entries(G.FURNITURE);
  const sold = all.filter(([, f]) => f.price), gifts = all.filter(([id, f]) => !f.price && !AFAR.has(id)).map(([id]) => id);
  const kind = (on) => sold.filter(([, f]) => f.on === on);
  assert.ok(kind('floor').length + kind('rug').length + kind('wall').length >= 54);
  for (const on of ['paper', 'board']) assert.ok(kind(on).length >= 4 && kind(on).length <= 5, on);
  assert.deepEqual(gifts.sort(), ['carrot_stand', 'coin_jar', 'couplet', 'firefly_jar', 'kid_drawing', 'king_plaque', 'king_stool', 'king_string', 'melon_stool', 'napa_cushion', 'old_kite', 'peanut_bench', 'pumpkin_lamp', 'radish_pillow', 'sea_chart', 'ship_model', 'snowman', 'taro_stool', 'term_screen', 'village_photo', 'wine_jar', 'wood_horse', 'yam_stove']);
  const prices = sold.map(([, f]) => f.price);
  assert.deepEqual([Math.min(...prices), Math.max(...prices)], [60, 15000]);
  assert.ok(prices.filter((p) => p <= 300).length >= 10, '第 5 天就买得起的得有十来件');
  for (const [id, f] of all) {
    assert.ok(f.name && f.text && f.cosy > 0 && Number.isInteger(f.cosy), id);
    assert.ok(f.text.length <= 30, `${id} 的介绍太长`);
    assert.ok(G.FURN_TABS.some(([k]) => k === f.tab), id);
    if (f.price) assert.ok(Number.isInteger(f.price), id);
    if (f.on !== 'paper' && f.on !== 'board') assert.ok(f.w >= 1 && f.h >= 1 && f.w <= (f.part ? 5 : 4) && f.h <= 3, id);
  }
});

test('别处要用到的几样都在：妆台、书架、竹躺椅、猫爬架；衣橱是人家送的，不卖', () => {
  const s = start();
  assert.equal(D().has(s, 'cattree'), false);
  set(s, 'cattree', 3, 5);
  assert.equal(D().has(s, 'cattree'), true);
  for (const id of ['vanity', 'bookcase', 'daybed']) assert.ok(G.FURNITURE[id], id);
  assert.equal(G.FURNITURE.wardrobe, undefined);
});

test('买：扣钱、手里多一件；钱不够、没到第 5 天、送的那几件都买不了', () => {
  const s = start({ coins: 100 });
  const log = record('decor:buy');
  assert.equal(D().buy(s, 'stool'), true);
  assert.deepEqual([s.coins, D().left(s, 'stool'), log.length], [40, 1, 1]);
  assert.equal(D().buy(s, 'stool'), false, '钱不够');
  assert.equal(D().buy(s, 'snowman'), false, '只送不卖');
  assert.equal(D().buy(s, 'nothing'), false);
  assert.equal(s.coins, 40);
  const t = start({ day: 4 });
  assert.equal(D().buy(t, 'stool'), false);
  assert.match(D().wait(t), /再过 1 天|明天/);
  assert.equal(D().wait(s), '');
});

test('当天买的能原价退；摆出去的先收回来才退；送的、昨天买的不退', () => {
  const s = start({ coins: 1000 });
  D().buy(s, 'stool');
  D().give(s, 'orchid');
  assert.equal(D().refund(s, 'orchid'), false);
  assert.equal(D().refund(s, 'stool'), true);
  assert.deepEqual([s.coins, D().left(s, 'stool')], [1000, 0]);
  assert.equal(D().refund(s, 'stool'), false);
  D().buy(s, 'stool');
  D().put(s, 'stool', 5, 5);
  assert.equal(D().refund(s, 'stool'), false, '还摆着');
  D().take(s, 0);
  s.daily = G.newDaily(6);
  assert.equal(D().refund(s, 'stool'), false, '隔了夜');
});

test('送一件：放进手里，发个信儿；不认识的也不出错', () => {
  const s = start();
  const log = record('decor:got');
  D().give(s, 'term_screen');
  D().give(s, 'stool', 3);
  assert.deepEqual(log.map((e) => e.p), [{ id: 'term_screen', n: 1 }, { id: 'stool', n: 3 }]);
  assert.deepEqual([D().left(s, 'term_screen'), D().left(s, 'stool')], [1, 3]);
  D().give(s, 'who_knows');
  assert.equal(D().cosy(s), 0);
});

// ---------- 摆、挪、转、收 ----------

test('摆上、挪走、收起来：手里几件、摆着几件一直对得上', () => {
  const s = start();
  D().give(s, 'stool', 2);
  const log = record('decor:put', 'decor:take');
  assert.equal(D().put(s, 'stool', 5, 5), true);
  assert.deepEqual([D().left(s, 'stool'), D().placed(s, 'stool'), D().count(s), log[0].evt, log[0].p.id, log[0].p.n], [1, 1, 1, 'decor:put', 'stool', 1]);
  assert.equal(D().put(s, 'stool', 5, 5), false, '那儿有东西了');
  assert.equal(D().move(s, 0, 5, 4), true);
  assert.deepEqual([s.home.put[0].x, s.home.put[0].y], [5, 4]);
  assert.equal(D().move(s, 0, 5, 4), true, '放回原处也行');
  assert.equal(D().put(s, 'stool', 5, 5), true);
  assert.equal(D().put(s, 'stool', 3, 6), false, '手里没有了');
  assert.equal(D().take(s, 0), true);
  assert.deepEqual([D().left(s, 'stool'), D().placed(s, 'stool'), D().count(s)], [1, 1, 1]);
  assert.equal(D().take(s, 7), false);
});

test('转个向：能转的才转，记在存档里', () => {
  const s = start();
  set(s, 'rocker', 5, 5);
  set(s, 'orchid', 3, 6);
  for (const r of [1, 2, 3]) { assert.equal(D().turn(s, 0), true); assert.equal(s.home.put[0].r, r); }
  assert.equal(D().turn(s, 0), true);
  assert.ok(!s.home.put[0].r, '转一圈又是正的。细的在 tests/furnturn.test.js');
  assert.equal(D().turn(s, 1), false);
});

test('摆不下的地方：墙里、屋外、床上、桌上、别的家具上', () => {
  const s = start();
  set(s, 'stool', 5, 5);
  D().give(s, 'bench', 1);
  for (const [x, y] of [[0, 5], [8, 5], [7, 6], [5, 1], [5, 8], [1, 2], [2, 3], [6, 5], [4, 5], [-3, 2], [99, 99], [1.3, 4], [1.5, 4.2]]) {
    assert.ok(D().why(s, 'bench', x, y), `(${x}, ${y}) 不该摆得下`);
    assert.equal(D().put(s, 'bench', x, y), false);
  }
  assert.equal(D().why(s, 'bench', 2, 6), '');
});

test('门口那格一直空着；床边总得留一条下床的路', () => {
  const s = start({ day: 3 });
  D().give(s, 'stool', 9);
  assert.match(D().why(s, 'stool', 4, 7), /门口/);
  const side = [[3, 2], [3, 3], [1, 4], [2, 4]];
  const left = side.filter(([x, y]) => !D().put(s, 'stool', x, y));
  assert.equal(left.length, 1, '四面能站的地方，最后一格堵不上');
  assert.match(D().why(s, 'stool', ...left[0]), /走不到床/);
});

test('不许把路堵死：床、桌、签筒、窗、年历、门都要走得到', () => {
  const s = start();
  D().give(s, 'stool', 30);
  // 一件一件往空地上塞，塞到塞不下为止
  for (let y = 2; y < 8; y++) for (let x = 1; x < 8; x++) D().put(s, 'stool', x, y);
  assert.ok(D().count(s) >= 6, '空地上总摆得下几件');
  H().enter();
  const me = G.Actor.tileOf(G.player);
  for (const o of H().map.objects.filter((q) => q.act && q.act !== 'furn')) {
    const ok = o.stands.some((t) => G.Path.find(H().map, me.x, me.y, t.x, t.y));
    assert.ok(ok, `走不到 ${o.act}`);
  }
  assert.match(D().why(s, 'stool', 3, 2) || D().why(s, 'stool', 5, 2) || '走不到', /走不到|东西/);
});

test('随便怎么摆，哪一级小屋都不会把自己关住', () => {
  G.setSeed(7);
  for (let cot = 1; cot <= 3; cot++) {
    const s = start({ cot, lv: cot * 2 });
    const [w, h] = G.BUILDINGS.cottage.size[cot], ids = FLOOR();
    for (let i = 0; i < 480; i++) {
      const id = G.pick(ids);
      if (i < 80 || i % 4 === 3) D().move(s, G.pick(FIX()), G.randInt(1, w - 2), G.randInt(0, h - 2));      // 原来的摆设也跟着乱挪
      if (i < 80) continue;
      D().give(s, id);
      if (!D().put(s, id, G.randInt(1, w - 2), G.randInt(2, h - 2))) s.home.own[id]--;
    }
    assert.ok(Object.keys(s.home.fix).length > 3, '挪动了好几样');
    H().enter();
    const me = G.Actor.tileOf(G.player);
    for (const o of H().map.objects.filter((q) => q.act && q.act !== 'furn')) {
      assert.ok(o.stands.some((t) => G.Path.find(H().map, me.x, me.y, t.x, t.y)), `小屋 ${cot} 级：走不到 ${o.act}`);
    }
    H().wake();
    run(3);
    G.Sim.visit(thing('door'));
    assert.ok(run(30, () => !H().inside), `小屋 ${cot} 级：走不出门`);
  }
});

test('毯子能踩、能垫在家具底下；两块毯子不叠着', () => {
  const s = start({ cot: 2 });
  assert.equal(set(s, 'mat', 8, 5), true);
  assert.equal(set(s, 'stool', 8, 5), true, '凳子摆在席子上');
  assert.equal(set(s, 'mat', 9, 6), false);
  assert.equal(set(s, 'mat', 3, 6), true, '门口也能铺');
  H().enter();
  assert.equal(G.Map.walkable(H().map, 9, 5), true);
  assert.equal(G.Map.walkable(H().map, 8, 5), false);
});

test('墙上的只能挂墙：原来挂满的地方挂不下，扩建了就有', () => {
  const s = start();
  D().give(s, 'hat', 3);
  for (let x = 1; x < 8; x++) assert.ok(D().why(s, 'hat', x, 1), `第 ${x} 格原来就挂着东西`);
  assert.equal(D().spot(s, 'hat'), null);
  s.buildings.cottage = 2;
  const at = D().spot(s, 'hat');
  assert.ok(at && at.x >= 8);
  assert.equal(D().put(s, 'hat', 9, 1), true);
  assert.ok(D().why(s, 'hat', 9, 5), '不能挂在地上');
  assert.ok(D().why(s, 'fan', 9, 1), '那儿挂着斗笠');
  assert.equal(D().why(s, 'stool', 9, 2), '', '底下照样摆东西');
});

test('自己找个空地方：哪一件都给得出摆得下的位置', () => {
  const s = start({ cot: 3, lv: 6 });
  for (const [id, f] of Object.entries(G.FURNITURE)) {
    if (f.on === 'paper' || f.on === 'board') continue;
    const at = D().spot(s, id);
    assert.ok(at, id);
    assert.equal(D().why(s, id, at.x, at.y), '', id);
  }
});

test('小馆升级添的那几样：地方被家具占了就先不摆，家具优先', () => {
  const s = start({ lv: 2 });
  assert.equal(set(s, 'stool', 7, 7), true);
  s.buildings.restaurant = 3;
  H().enter();
  assert.equal(thing('plant'), undefined);
  assert.ok(furn('stool'));
  D().take(s, 0);
  H().enter();
  assert.ok(thing('plant'), '挪开了就摆上');
});

test('让着家具的那几样，存了再读也一直让着：家具、挪过的旧摆设都在原处；家具收走了，它才摆出来', () => {
  const s = start({ lv: 3, cot: 2 }), put = [['ricejar', 7, 2], ['orchid', 1, 7]];      // 往后的暖炉、宫灯、鱼册正要摆在这儿
  for (const [id, x, y] of put) assert.equal(set(s, id, x, y), true, id);
  assert.equal(D().move(s, 'basket', 1, 5), true);
  s.buildings.restaurant = 6;
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual(t.home.put.map((q) => [q.id, q.x, q.y]), put);
  assert.deepEqual(t.home.fix.basket, [1, 5]);
  assert.deepEqual(D().plan(t).spare, ['shelf', 'heater', 'palace']);
  assert.notEqual(D().why(t, 'heater', 7, 2), '', '米缸还占着，手里的暖炉放不上去');
  D().take(t, 0);
  assert.deepEqual(D().plan(t).spare, ['shelf', 'palace']);
});

test('拿起来再放回原处、原地转个向：让着它的那样不趁机抢地方', () => {
  const s = start({ lv: 3, cot: 2 });
  assert.equal(set(s, 'rocker', 7, 2), true);
  assert.equal(D().move(s, 'basket', 1, 5), true);
  s.buildings.restaurant = 5;                                          // 添了暖炉、鱼册，正要摆在这两处
  assert.equal(D().why(s, 'rocker', 7, 2, 0), '');
  assert.ok(D().spots(s, 'rocker', 0).some((q) => q.x === 7 && q.y === 2));
  assert.equal(D().turn(s, 0), true);
  assert.deepEqual([s.home.put[0].x, s.home.put[0].y, s.home.put[0].r], [7, 2, 1]);
  assert.equal(D().why(s, 'basket', 1, 5, 'basket'), '', '挪过的旧摆设也一样');
});

test('没地方摆的那一样在「手里的」那页等着，挑个别的地方也行', () => {
  const s = start({ lv: 2, day: 3 });
  set(s, 'stool', 7, 7);
  assert.deepEqual(D().shelf(s, 'mine'), []);
  s.buildings.restaurant = 3;
  assert.deepEqual(D().shelf(s, 'mine').map((q) => [q.id, q.left, q.price]), [['plant', 1, 0]]);
  assert.equal(D().put(s, 'plant', 5, 7), true);
  assert.deepEqual(D().shelf(s, 'mine'), []);
  H().enter();
  assert.deepEqual([thing('plant').x, thing('plant').y], [5, 7]);
});

// ---------- 原来的摆设 ----------

const FIX = () => Object.keys(G.FIXTURES).filter((k) => !G.FIXTURES[k].yard);      // 井和柿子树要有院子，见 tests/homeyard.test.js
const kept = () => FIX().filter((k) => G.FIXTURES[k].keep);
const kind = (k) => H().map.objects.find((o) => o.kind === k);
const inside = (o, t) => t.x >= o.x && t.x < o.x + o.w && t.y >= o.y && t.y < o.y + o.h;
/** 从门里头走不走得到。 */
const goes = (t) => !!G.Path.find(H().map, 4, H().map.h - 2, t.x, t.y);

test('原来的摆设都能挪：挪到哪儿，屋里就在哪儿，存档也记得', () => {
  const s = start({ cot: 3, lv: 6, day: 9 });
  for (const k of FIX()) {
    const f = G.FIXTURES[k], other = D().spots(s, k).filter((q) => q.x !== f.x || q.y !== f.y);
    assert.ok(f.name && f.text && f.text.length <= 24, `${k} 得有名字、有一句话`);
    assert.ok(!G.FURNITURE[k], `${k} 和家具重名了`);
    assert.ok(other.length, `${k} 没有别处可挪`);
    const at = other[other.length >> 1];
    assert.equal(D().move(s, k, at.x, at.y), true, k);
    H().enter();
    assert.deepEqual([kind(k).x, kind(k).y], [at.x, at.y], k);
  }
  assert.deepEqual(G.deserialize(G.serialize(s)).home, s.home);
  assert.equal(D().move(s, 'bed', 0, 0), false);
  assert.equal(D().move(s, 'nope', 5, 5), false);
});

test('收起来的在「手里的」那页，随时再摆；床、小桌、窗、心愿灯只能挪', () => {
  const s = start({ cot: 3, lv: 6, day: 9 });
  assert.deepEqual(kept().sort(), ['bed', 'lamps', 'seaview', 'table', 'window']);
  for (const k of kept()) assert.ok(typeof G.FIXTURES[k].keep === 'string', `${k} 说得出为什么不能收`);
  for (const k of FIX()) assert.equal(D().take(s, k), !G.FIXTURES[k].keep, k);
  const mine = () => D().shelf(s, 'mine').map((q) => q.id), rest = FIX().filter((k) => !kept().includes(k)).sort();
  assert.deepEqual(mine().sort(), rest);
  assert.deepEqual([D().count(s), D().cosy(s), D().bag(s)], [0, 0, []], '不算家具，按钮上不冒数字');
  H().enter();
  assert.deepEqual(H().map.objects.map((o) => o.kind).sort(), kept().concat('door').sort());
  const at = D().spot(s, 'plant');
  assert.equal(D().put(s, 'plant', at.x, at.y), true);
  assert.equal(D().put(s, 'plant', at.x + 2, at.y), false, '只有一盆');
  assert.ok(!mine().includes('plant'));
  assert.deepEqual(G.deserialize(G.serialize(s)).home, s.home);
});

test('腾出来的墙挂得上别的', () => {
  const s = start();
  D().give(s, 'hat');
  assert.equal(D().spot(s, 'hat'), null);
  assert.equal(D().take(s, 'trophy'), true);
  const at = D().spot(s, 'hat');
  assert.ok(at && at.x <= 2 && at.y === 1);
  assert.equal(D().put(s, 'hat', at.x, at.y), true);
  assert.notEqual(D().why(s, 'trophy', 1, 1), '', '原来的地方有东西了');
});

test('床挪到哪儿，就在哪儿醒，也走到哪儿睡', () => {
  const s = start({ cot: 2, lv: 3, day: 9 });
  const all = D().spots(s, 'bed');
  assert.ok(all.length > 12);
  for (let i = 0; i < all.length; i += 4) {
    assert.equal(D().move(s, 'bed', all[i].x, all[i].y), true);
    s.clock = 6;
    H().wake();
    run(3);
    const me = G.Actor.tileOf(G.player), bed = thing('bed');
    assert.ok(!inside(bed, me) && goes(me), `床在 (${bed.x}, ${bed.y})，醒来站在 (${me.x}, ${me.y})`);
    assert.ok(Math.abs(me.x + 0.5 - bed.x - 1) <= 2 && Math.abs(me.y + 0.5 - bed.y - 1) <= 2, '挨着床');      // 床摆在半格上，最多隔着半格
  }
  s.clock = 22.5; s.open = false;
  const log = record('ui:open');
  H().enter();
  assert.ok(run(12, () => log.length > 0));
  assert.equal(log[0].p.panel, 'sleep');
});

test('后墙：头一级一排，往后上下两排；2 级起，墙饰一样一件全挂得上', () => {
  const walls = Object.keys(G.FURNITURE).filter((id) => G.FURNITURE[id].on === 'wall' && !AFAR.has(id));
  const hang = (cot) => {
    const s = start({ cot, lv: 6 });
    return walls.filter((id) => { D().give(s, id); const at = D().spot(s, id); return at && D().put(s, id, at.x, at.y); });
  };
  assert.equal(hang(1).length, 0);
  for (const cot of [2, 3]) assert.deepEqual(hang(cot), walls, `小屋 ${cot} 级`);
  const s = start({ cot: 2 });
  assert.deepEqual([set(s, 'hat', 9, 1), set(s, 'hat', 9, 0), set(s, 'chili', 9, 0)], [true, true, false], '一格上下各一件');
  assert.notEqual(D().why(start({ cot: 1 }), 'hat', 1, 0), '');
  H().enter();
  for (const o of H().map.objects.filter((q) => q.on === 'wall')) assert.ok(o.stands.some(goes), `${o.id || o.kind} 够不着`);
});

test('墙跟前摆满了，墙上的照样挂得上、碰得到', () => {
  const s = start({ cot: 1, lv: 1, day: 3 });
  D().give(s, 'stool', 9);
  for (const [x, y] of [[4, 2], [5, 2], [7, 2]]) assert.equal(D().put(s, 'stool', x, y), true, `(${x}, ${y})`);
  H().enter();
  const log = record('toast');
  G.Sim.visit(thing('window'));
  assert.ok(run(10, () => log.length > 0));
  assert.match(log[0].p.text, /窗外/);
});

test('屋子接大一截，靠着东墙、南墙的暖炉就近靠到新的墙边；没挪过的、还靠着墙的不动', () => {
  for (const at of [[14, 6], [6, 10]]) {
    const s = start({ cot: 2, lv: 6, day: 9 });
    assert.equal(D().move(s, 'heater', ...at), true);
    H().enter(); assert.deepEqual(s.home.fix.heater, at); H().leave();
    s.buildings.cottage = 3; H().enter();
    const to = s.home.fix.heater;
    assert.ok(to, `${at}：回老地方去了`); assert.equal(D().why(s, 'heater', ...to), '', `${at} → ${to}`);
    assert.ok(Math.hypot(to[0] - at[0], to[1] - at[1]) <= 4, `${at} → ${to}，跑远了`);
    assert.deepEqual(G.deserialize(G.serialize(s)).home.fix.heater, to);
    H().leave();
  }
  const s = start({ cot: 2, lv: 6, day: 9 });
  assert.equal(D().move(s, 'heater', 1, 6), true);
  s.buildings.cottage = 3; H().enter(); assert.deepEqual(s.home.fix.heater, [1, 6]);
});

test('暖炉的烟管要从墙上出去，得靠着墙；心愿灯顺着房梁挪', () => {
  const s = start({ cot: 2, lv: 6, day: 9 });
  assert.equal(D().why(s, 'heater', 9, 2), '');
  assert.match(D().why(s, 'heater', 9, 5), /靠着墙/);
  assert.ok(D().spots(s, 'lamps').every((q) => q.y === 0));
  assert.equal(D().move(s, 'lamps', 8, 0), true);
  assert.equal(D().move(s, 'lamps', 9, 0), false, '出了屋子');
  H().enter();
  s.tale.hopes = { [G.Story.HOPES[0].id]: 1 };
  H().refresh();
  assert.ok(H().map.lights.some((l) => l.y < 0 && l.x > 8 * 16), '点亮的那盏，光跟着走');
});

test('签筒收起来了：大按钮上的「抽一支签」直接拿出来抽', () => {
  const s = start({ day: 5, clock: 6 });
  s.flags.hopes = true; s.lots = 1; s.daily.cards = [];
  const offer = G.Booking.offer, mail = G.Tale.mail;
  try {
    G.Booking.offer = () => []; G.Tale.mail = () => null;
    assert.equal(D().take(s, 'lots'), true);
    H().enter();
    assert.equal(H().guide().label, '抽一支签');
    const log = record('ui:open');
    G.Sim.navigate(H().guide());
    assert.deepEqual(log.map((e) => e.p.panel), ['cards']);
  } finally { G.Booking.offer = offer; G.Tale.mail = mail; }
});

test('猫窝收起来了，猫夜里就睡在客栈', () => {
  const s = start({ day: 9, clock: 22 });
  s.cat.home = true;
  assert.ok(G.Cats.guest(s));
  assert.equal(D().take(s, 'basket'), true);
  assert.equal(G.Cats.guest(s), null);
});

test('扩建以后，原来摆的都还在', () => {
  const s = start({ cot: 1, lv: 5 });
  const list = [['stool', 5, 5], ['mat', 3, 5], ['bench', 1, 6]];
  for (const [id, x, y] of list) assert.equal(set(s, id, x, y), true, id);
  for (let cot = 2; cot <= 5; cot++) {
    s.buildings.cottage = cot;
    if (cot === 2) for (const [id, x] of [['fan', 12], ['hat', 8]]) assert.equal(set(s, id, x, 1), true, id);
    const n = s.home.put.length, back = G.deserialize(G.serialize(s));
    assert.equal(back.home.put.length, n, `${cot} 级`);
    H().enter();
    assert.equal(H().map.objects.filter((o) => o.id).length, n);
  }
});

// ---------- 存一回读一回，一件不挪 ----------

/** 存一回读一回，摆着的、挪过的、门洞都得一字不差。 */
function same(s, what) {
  const at = (q) => JSON.stringify([q.home.put, q.home.fix, q.home.gate]);
  assert.equal(at(G.deserialize(G.serialize(s))), at(s), what);
}

test('添的那样摆上了也走不到，就先不摆：存一回读一回，围着它的一件不少', () => {
  const s = start({ lv: 5, cot: 2, day: 9 });      // 宫灯该在 (1, 7)：四面和斜角都占上
  assert.equal(D().move(s, 'wardrobe', 9, 7), true);
  for (const [x, y] of [[1, 6], [2, 6], [2, 7], [2, 8], [1, 8]]) assert.equal(set(s, 'stool', x, y), true);
  s.buildings.restaurant = 6;
  assert.deepEqual(D().plan(s).spare, ['palace']);
  same(s, '围起来的那格');
});

test('照真玩的来：进了屋随便摆、转、挪、收，半路上小馆小屋都升级，什么时候存都一件不挪', () => {
  const ids = Object.keys(G.FURNITURE).filter((id) => G.FURNITURE[id].w), fix = Object.keys(G.FIXTURES);
  for (let k = 0; k < 7; k++) {
    const s = start({ day: 9, cot: Math.min(5, k + 1), lv: Math.min(6, k + 1) }), at = () => G.BUILDINGS.cottage.size[s.buildings.cottage], any = () => [G.randInt(1, at()[0] - 2), G.randInt(0, at()[1] - 2), G.randInt(0, 4)];
    G.setSeed(k * 77 + 5);
    H().enter();
    for (let i = 0; i < 160; i++) {
      const id = G.pick(ids), one = () => G.randInt(0, s.home.put.length - 1);
      if (!set(s, id, ...any())) s.home.own[id]--;
      if (s.home.put.length) D().turn(s, one());
      if (s.home.put.length && i % 3 === 0) D().move(s, one(), ...any());
      if (i % 4 === 0) D().move(s, G.pick(fix), ...any());
      if (s.home.put.length > 5 && i % 9 === 0) D().take(s, one());
      H().refresh();
      if (i % 50 === 49) { s.buildings.cottage = Math.min(5, s.buildings.cottage + 1); s.buildings.restaurant = Math.min(6, s.buildings.restaurant + 1); H().leave(); H().enter(); }
      if (i % 10 === 9) same(s, `第 ${k} 组第 ${i} 步，小屋 ${s.buildings.cottage} 级、小馆 ${s.buildings.restaurant} 级`);
    }
    H().leave();
  }
});

// ---------- 坏存档 ----------

test('坏数据读进来：不认识的、摆在墙里的、叠在一起的，自己收回手里', () => {
  const s = start({ cot: 2 });
  s.home.own = { stool: 3, bench: 1, hat: 1, ghost: 2, orchid: -4, rocker: 'x' };
  s.home.put = [
    { id: 'stool', x: 5, y: 5 }, { id: 'stool', x: 5, y: 5 }, { id: 'stool', x: 0, y: 0 },
    { id: 'bench', x: 4, y: 10 }, { id: 'hat', x: 9, y: 4 }, { id: 'ghost', x: 5, y: 6 }, { id: 'mill', x: 9, y: 5 }, null, 7, { x: 3 },
  ];
  s.home.wall = 'nope'; s.home.floor = 'f_brick';
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual(t.home.put.map((q) => q.id), ['stool', 'mill']);
  assert.deepEqual([D().left(t, 'stool'), D().left(t, 'bench'), D().left(t, 'hat')], [2, 1, 1]);
  assert.equal(D().left(t, 'mill'), 0, '摆着的算买过');
  assert.ok(D().left(t, 'orchid') === 0 && D().left(t, 'rocker') === 0);
  assert.deepEqual([t.home.wall, t.home.floor], ['', '']);
  const u = JSON.parse(G.serialize(s));
  u.home = 'broken';
  assert.ok(G.deserialize(JSON.stringify(u)).home.own);
});

test('2.0 的满级小屋读进来：家具一件不动，落地窗还在老地方；新盖到满级的开在新添的那头', () => {
  const s = start({ cot: 3, lv: 6, day: 23 });
  delete s.home.fix;
  s.home.put = [['hat', 8, 1], ['fan', 9, 1], ['tapestry', 11, 1], ['scroll', 13, 1], ['daybed', 13, 3], ['stool', 15, 2], ['bookcase', 15, 11], ['bluerug', 9, 6], ['chess', 10, 7], ['stool', 3, 6]].map(([id, x, y]) => ({ id, x, y }));
  s.home.own = { hat: 1, fan: 1, tapestry: 1, scroll: 1, daybed: 1, stool: 2, bookcase: 1, bluerug: 1, chess: 1 };
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual(t.home.put, s.home.put);
  assert.deepEqual(t.home.fix, { seaview: [14, 0] });
  assert.deepEqual(G.deserialize(G.serialize(t)).home, t.home, '再读一回也一样');
  const u = G.deserialize(G.serialize(start({ cot: 3, lv: 6, day: 23 })));
  assert.deepEqual(u.home.fix, {});
  const v = JSON.parse(G.serialize(start({ cot: 3, lv: 5, day: 20 })));
  v.buildings.cottage = 4; delete v.home.fix;                 // 从前的四级，还没有落地窗
  assert.deepEqual(G.deserialize(JSON.stringify(v)).home.fix, {}, '还没有落地窗的，等盖好了开在新添的那头');
});

test('坏数据：原来的摆设挪到墙里、叠在一起、堵了门、不能收的收了，都回老地方', () => {
  const s = start({ cot: 2, lv: 6, day: 9 });
  const read = (fix) => { const q = JSON.parse(G.serialize(s)); q.home.fix = fix; return G.deserialize(JSON.stringify(q)).home.fix; };
  assert.deepEqual(read({ bed: [0, 0], table: 0, ghost: [5, 5], plant: 'x', shelf: [5, 5.3], lots: [99, 2], rug: null }), {});
  assert.deepEqual(read({ plant: [9, 5], shelf: [9, 5] }), { plant: [9, 5] }, '叠在一起的，后头那件回去');
  assert.deepEqual(read({ basket: [4, 10] }), {}, '门口得留着');
  assert.deepEqual(read({ trophy: 0, calendar: [9, 0], bed: [9, 4] }), { trophy: 0, calendar: [9, 0], bed: [9, 4] });
  assert.deepEqual(read('broken'), {});
});

/** 从前七档的时候存的一份：摆到 n 点以上，到过第 top 档。 */
function seven(n, top) {
  const s = start({ day: 12 });
  if (n) cosy(s, n);
  const raw = JSON.parse(G.serialize(s));
  delete raw.home.tier;
  raw.home.top = top;
  return G.deserialize(JSON.stringify(raw));
}

test('从前七档的时候拿到手的好处，更新以后一样不收回；挪走了家具，到不了从前那么多点，才跟着没了', () => {
  const now = (s) => [D().rest(s).until, D().rest(s).boost, D().tip(s, 40)];
  for (const [n, top, want, kept] of [
    [10, 1, [14, 1.2, 40], ['睡得足管到下午两点']],
    [45, 3, [14, 1.3, 40], ['睡得足走路快三成']],
    [100, 5, [14, 1.3, 42], ['客人小费多半成']],
    [150, 6, [14, 1.3, 42], []], [280, 7, [18, 1.3, 42], []],
    [10, 0, [12, 1.2, 40], []], [100, 99, [14, 1.3, 42], ['客人小费多半成']],
  ]) {
    const s = seven(n, top), say = `${D().cosy(s)} 点，从前第 ${top} 档`;
    assert.ok(D().cosy(s) < n * 1.45, say);
    assert.deepEqual(now(s), want, say);
    assert.deepEqual(D().kept(s), kept, say);
    assert.deepEqual(now(G.deserialize(G.serialize(s))), want, `${say}，再存一回`);
  }
  const s = seven(100, 5);
  while (D().cosy(s) >= 100) D().take(s, 0);
  assert.deepEqual([D().tip(s, 40), D().kept(s)], [40, []]);
  // 新开的一局照新的来：摆到一样多，还不到第三档就没有
  const t = start();
  cosy(t, 100);
  assert.deepEqual([D().tip(G.deserialize(G.serialize(t)), 40), D().kept(t)], [40, []]);
});

test('从前摆到几档的，读进来不重新报一遍；从前到顶的是第四档，上头还有两档', () => {
  const s = seven(280, 7), log = record('decor:tier');
  assert.deepEqual([D().tier(s), D().next(s).need, s.home.tier], [4, 420, 4]);
  s.buildings.cottage = 5;
  for (const id of Object.keys(G.FURNITURE).filter((k) => G.FURNITURE[k].w && !D().has(s, k))) {
    if (D().cosy(s) >= 420) break;
    assert.equal(log.length, 0);
    const at = (D().give(s, id), D().spot(s, id));
    if (at) D().put(s, id, at.x, at.y, at.r, at.room);
  }
  assert.deepEqual(log.map((e) => e.p.need), [420]);
});

test('老存档没有小屋这一项：读进来是 1 级，手里空着', () => {
  const s = JSON.parse(JSON.stringify(G.newState()));
  delete s.home; delete s.gate; delete s.buildings.cottage;
  s.day = 9;
  const t = G.deserialize(JSON.stringify(s));
  assert.equal(t.buildings.cottage, 1);
  assert.deepEqual([D().count(t), D().cosy(t)], [0, 0]);
  assert.equal(D().wait(t), '', '早先的存档不用等');
});

// ---------- 温馨度 ----------

test('温馨度：摆出来的才算；一样的第二件算一半，再多不算；凑成套多几点', () => {
  const s = start({ cot: 3, lv: 6 });
  const f = G.FURNITURE;
  D().give(s, 'screen', 3);
  assert.equal(D().cosy(s), 0, '手里的不算');
  const add = (id) => { const at = D().spot(s, id); assert.ok(D().put(s, id, at.x, at.y), id); };
  add('screen');
  assert.equal(D().cosy(s), f.screen.cosy);
  add('screen');
  assert.equal(D().cosy(s), f.screen.cosy + Math.floor(f.screen.cosy / 2));
  add('screen');
  assert.equal(D().cosy(s), f.screen.cosy + Math.floor(f.screen.cosy / 2));
  while (D().count(s)) D().take(s, 0);
  const q = G.FURN_SETS.find((x) => x.id === 'scholar'), log = record('decor:set');
  let sum = 0;
  for (const id of q.ids) { D().give(s, id); add(id); sum += f[id].cosy; }
  assert.equal(D().cosy(s), sum + q.cosy);
  assert.deepEqual(log.map((e) => e.p.name), ['琴棋书画']);
  assert.ok(D().sets(s).find((x) => x.id === 'scholar').full);
});

test('墙纸、地板：没买不能换，换上才算温馨度，换回原来那样也行', () => {
  const s = start();
  assert.equal(D().paint(s, 'paper', 'w_bamboo'), false);
  assert.ok(D().buy(s, 'w_bamboo'));
  assert.equal(D().buy(s, 'w_bamboo'), false, '买一回就够');
  assert.equal(D().cosy(s), 0);
  assert.equal(D().paint(s, 'board', 'w_bamboo'), false, '墙纸铺不到地上');
  assert.ok(D().paint(s, 'paper', 'w_bamboo'));
  assert.deepEqual([s.home.wall, D().cosy(s)], ['w_bamboo', G.FURNITURE.w_bamboo.cosy]);
  assert.ok(D().paint(s, 'paper', ''));
  assert.deepEqual([s.home.wall, D().cosy(s)], ['', 0]);
});

/** 凭空凑出 n 点以上的温馨度（刚好过线的那一档）。 */
function cosy(s, n) {
  s.buildings.cottage = 3;
  const ids = Object.keys(G.FURNITURE).filter((id) => G.FURNITURE[id].w).sort((a, b) => G.FURNITURE[a].cosy - G.FURNITURE[b].cosy);
  for (const id of ids) {
    if (D().cosy(s) >= n) break;
    const at = (D().give(s, id), D().spot(s, id));
    if (at) D().put(s, id, at.x, at.y);
  }
  assert.ok(D().cosy(s) >= n, `凑不出 ${n}`);
}

test('六档：25、70、150、280、420、600，一档两样好处；下一档还差多少说得出来；每到新的一档报一声，只报一回', () => {
  const s = start();
  assert.deepEqual(D().TIERS.map((t) => t.need), [25, 70, 150, 280, 420, 600]);
  for (const t of D().TIERS) assert.deepEqual([t.text.split('；').length, t.text.length <= 24], [2, true], t.text);
  assert.deepEqual([D().tier(s), D().next(s).left], [0, 25]);
  const log = record('decor:tier');
  cosy(s, 25);
  assert.equal(D().tier(s), 1);
  assert.equal(log.length, 1);
  const i = s.home.put.length - 1, q = s.home.put[i];
  D().take(s, i);
  D().put(s, q.id, q.x, q.y);
  assert.equal(log.length, 1);
  cosy(s, 150);
  assert.deepEqual([D().tier(s), D().next(s).need, log.length], [3, 280, 3]);
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual([t.home.tier, t.home.top], [3, 0], '记得报过到第几档');
});

test('25 点：睡得足管到 14 点；70 点：睡得足走得更快', () => {
  const s = start();
  const boost = (clock) => { s.clock = clock; s.daily.rested = true; run(0.1); return +G.player.boost.toFixed(2); };
  assert.deepEqual([boost(11), boost(13)], [1.2, 1]);
  cosy(s, 25);
  assert.deepEqual([boost(11), boost(13), boost(14.1)], [1.2, 1.2, 1]);
  cosy(s, 70);
  assert.deepEqual([boost(11), boost(13), boost(14.1)], [1.3, 1.3, 1]);
});

test('150 点：小费多半成，420 点共多一成，至少多 1 金币；没到就照旧', () => {
  const s = start();
  assert.equal(D().tip(s, 40), 40);
  cosy(s, 150);
  assert.deepEqual([D().tip(s, 40), D().tip(s, 3), D().tip(s, 0)], [42, 4, 0]);
  cosy(s, 420);
  assert.deepEqual([D().tip(s, 40), D().tip(s, 3), D().tip(s, 0)], [44, 4, 0]);
});

test('280 点：点过一回渔火，灯笼里还留三成；没到就从头攒', () => {
  const s = start(), left = () => { s.glow = 100; G.Glow.reset(); assert.equal(G.Glow.light(s), true); return s.glow; };
  cosy(s, 150);
  assert.equal(left(), 0);
  cosy(s, 280);
  assert.equal(left(), 30);
  G.Glow.reset();
});

test('420 点：来串门的带双份；鱼篓装不下双份的虾，就换成双份的菜', () => {
  const s = start({ day: 7 });
  s.daily.decor.call = 'father';
  cosy(s, 280);
  assert.deepEqual(D().caller(s).gift, ['shrimp', 4]);
  cosy(s, 420);
  assert.deepEqual(D().caller(s).gift, ['shrimp', 8]);
  s.inv.crucian = G.fishCap(s) - 6;
  const had = s.inv.veg || 0;
  D().wake(s);
  assert.deepEqual([s.inv.shrimp || 0, (s.inv.veg || 0) - had], [0, 8]);
});

test('600 点：三天就有一支签；进门的客人更肯等', () => {
  const s = start({ day: 9, clock: 12 });
  /** 一位客人坐下来，肯等多久。 */
  const wait = () => {
    H().leave(); s.day = 9; s.clock = 12; s.stats.served = 0; G.setSeed(9);
    const c = G.Restaurant.spawn('traveler', { easy: true, ask: 'grilled_fish' });
    for (let i = 0; i < 2000 && c.state !== 'wait'; i++) G.Restaurant.update(0.05, G.Sim.ctx);
    G.Restaurant.clear(s);
    assert.ok(c.patienceMax > 0);
    return c.patienceMax;
  };
  cosy(s, 420);
  const was = wait();
  const lots = () => [9, 10, 12, 15].filter((d) => { const n = s.lots; s.day = d; s.daily = G.newDaily(d); D().wake(s); return s.lots > n; });
  assert.deepEqual(lots(), [10, 15]);
  s.day = 9; s.daily = G.newDaily(9);
  cosy(s, 600);
  assert.equal(D().next(s), null);
  assert.ok(Math.abs(wait() / was - 1.1) < 1e-9, `耐心 ${was} → ${wait()}`);
  assert.deepEqual(lots(), [9, 12, 15]);
});

test('结账的时候真的多给：满 150 以后，同一单的小费多半成', () => {
  const pay = (full) => {
    const s = start({ day: 9, clock: 12 });
    s.tale.from = 0;                       // 不赶节、不赶季，只看小屋
    if (full) cosy(s, 150);
    const c = G.Restaurant.spawn('traveler', { ask: 'grilled_fish' });
    Object.assign(c, { order: 'grilled_fish', mood: '', guest: null, state: 'wait', patience: 60, patienceMax: 60 });
    G.Restaurant.deliver(G.player, c);
    return c.paid.tip;
  };
  const before = pay(false);
  assert.ok(before > 0);
  assert.equal(pay(true), before + Math.max(1, Math.round(before * D().TIP)));
});

/** 睡一觉，到第二天早上醒来。 */
function night(s) { s.clock = 21; H().enter(); G.Sim.sleep(); G.Sim.nextDay(); }

test('25 点：每三天早上有人来串门，说句话、留点东西；读档再醒不会给两回', () => {
  const s = start({ day: 6 });
  cosy(s, 25);
  const log = record('decor:call');
  night(s);
  assert.equal(s.day, 7);
  assert.equal(log.length, 1);
  const e = log[0].p;
  assert.ok(e.name && e.text && e.n > 0);
  assert.ok(e.text.length <= 44);
  assert.ok(H().guest, '人就站在屋里');
  run(3);
  const said = record('home:say');
  G.Sim.visit(thing('guest'));
  assert.ok(run(20, () => said.length > 0));
  G.Sim.visit(thing('guest'));
  run(20, () => said.length > 1);
  assert.notEqual(said[0].p.text, said[1].p.text);
  // 早上存的档再读进来：人还在，东西不再给
  const t = G.deserialize(G.serialize(s)), before = JSON.stringify([t.inv, t.wood]);
  G.Sim.init(t);
  H().wake();
  assert.equal(log.length, 1);
  assert.ok(H().guest);
  assert.equal(JSON.stringify([t.inv, t.wood]), before);
  H().leave();
  assert.equal(H().guest, null);
  H().enter();
  assert.equal(H().guest, null, '出过门，人就走了');
  // 隔一天不来，再隔两天又来
  night(t);
  assert.equal(log.length, 1);
  night(t); night(t);
  assert.deepEqual([t.day, log.length], [10, 2]);
});

test('日结界面上存的档，第二天早上照样有人来，只给一回', () => {
  const s = start({ day: 6 });
  cosy(s, 25);
  s.clock = 21;
  H().enter();
  G.Sim.sleep();
  const t = G.deserialize(G.serialize(G.Sim.snapshot()));
  const log = record('decor:call');
  G.Sim.init(t);
  H().wake();
  assert.equal(log.length, 1);
});

test('老周送的虾，鱼篓装不下就换成青菜', () => {
  const s = start({ day: 7 });
  cosy(s, 25);
  s.daily.decor.call = 'father';
  s.inv.crucian = G.fishCap(s) - 2;
  const log = record('decor:call');
  D().wake(s);
  assert.deepEqual([log[0].p.item, s.inv.shrimp || 0], ['veg', 0]);
  assert.ok(G.fishCount(s) <= G.fishCap(s));
});

test('温馨度不到，没人来串门', () => {
  const s = start({ day: 6 });
  const log = record('decor:call');
  night(s);
  assert.deepEqual([log.length, H().guest], [0, null]);
});

test('串门的话：每位都有话说，不超过 44 个字；说到的家具都在册子里', () => {
  const s = start({ day: 7 });
  cosy(s, 100);
  s.residents = [{ id: 1, name: '春生', look: 52341, house: 'house1', job: 'chef' }];
  for (const id of ['father', 'xiaoman', 'yunjie', 'r1']) for (let day = 1; day < 40; day++) {
    s.day = day;
    s.daily.decor.call = id;
    const c = D().caller(s);
    assert.ok(c && c.name && c.lines.length === 2, id);
    for (const t of c.lines) assert.ok(t && t.length <= 44, t);
    assert.ok(G.ITEMS[c.gift[0]] || c.gift[0] === 'wood');
    assert.ok(Number.isInteger(c.seed) && !c.look, `${id} 长什么样按编号认，别的都画不出来：${JSON.stringify(c)}`);
  }
});

test('手下的居民来串门，还是村里那副长相、那身行头', () => {
  const s = start({ day: 7 });
  cosy(s, 25);
  s.residents = [{ id: 4, name: '春生', look: 52341, house: 'house1', job: 'chef' }];
  s.daily.decor.call = 'r4';
  s.daily.decor.gave = 'wood';
  H().wake();
  const a = H().guest.actor;
  assert.deepEqual([H().guest.name, a.seed, a.job, a.look], ['春生', 52341, 'chef', null]);
});

test('70 点：每五天早上多一支签，一天只给一支', () => {
  const s = start({ day: 9 });
  cosy(s, 70);
  const log = record('lots:got');
  const had = s.lots;
  night(s);
  assert.deepEqual([s.day, log.length, s.lots], [10, 1, had + 1]);
  H().wake();
  assert.equal(log.length, 1);
  night(s);
  assert.equal(log.length, 1);
});

// ---------- 碰一下 ----------

test('每件家具在哪一天碰，都说得出话来；浑天仪认得会试、放榜那几天', () => {
  const s = start({ lv: 6 });
  for (const from of [0, 1]) for (let day = 1; day <= 50; day++) {
    Object.assign(s, { day }); s.tale.from = from;
    for (const [id, f] of Object.entries(G.FURNITURE)) for (let n = 0; n < (f.say || []).length; n++) {
      const text = D().line(s, id, n);
      assert.ok(typeof text === 'string' && text && !/undefined|NaN/.test(text), `第 ${day} 天碰 ${id}：${text}`);
    }
  }
});

test('春联写的是哪一副，看看就念哪一副；没亲手写过的照旧', () => {
  const s = start({ lv: 6 }), q = G.DayLore.COUPLETS[2];
  s.days.pick.couplet = 2;
  assert.equal(D().line(s, 'couplet', 0), `${q.up}，${q.down.join('')}`);
  delete s.days.pick.couplet;
  assert.equal(D().line(s, 'couplet', 0), '墨早干了，看着还像刚写的');
});

test('每件家具碰了都有动静；坐上去的能起来', (t) => {
  const old = G.Sim.rest;                          // 躺椅「歇到开门」另有一条测试，这儿只看坐上去、起来
  delete G.Sim.rest;
  t.after(() => { if (old) G.Sim.rest = old; });
  for (const [id, f] of Object.entries(G.FURNITURE)) {
    if (!f.w || f.on === 'rug') continue;
    const s = start({ cot: 3, lv: 6 });
    const at = (D().give(s, id), D().spot(s, id));
    D().put(s, id, at.x, at.y);
    H().enter();
    run(0.2);
    const log = record('decor:use', 'ui:open', 'toast');
    assert.ok(f.label && f.label.length <= 4, `${id} 动作键上写什么`);
    assert.equal(G.Sim.visit(furn(id)), 'use', id);
    assert.ok(run(20, () => log.length > 0), `${id} 没有动静`);
    if (f.use === 'sit' || f.use === 'rest') {
      assert.equal(H().seat, furn(id), id);
      const p = G.player, x = p.x;
      run(1);
      assert.equal(p.x, x);
      assert.equal(G.Sim.near().label, '起来');
      G.Sim.act();
      assert.equal(H().seat, null);
    }
    if (f.use !== 'open') assert.ok(log.some((e) => e.evt === 'toast' && e.p.text.length <= 44), `${id} 没话说`);
  }
});

test('灯和火：点着、熄掉，屋里跟着亮、跟着暗；存档里记着', () => {
  const s = start();
  set(s, 'lantern', 5, 5);
  H().enter();
  const lamp = () => H().map.lights.filter((l) => l.r === G.FURNITURE.lantern.lamp).length;
  assert.equal(lamp(), 1, '刚摆上就亮着');
  H().use(furn('lantern'));
  assert.equal(lamp(), 0);
  const t = G.deserialize(G.serialize(s));
  assert.equal(t.home.put[0].off, 1);
  H().use(furn('lantern'));
  assert.deepEqual([lamp(), s.home.put[0].off], [1, undefined]);
});

test('妆台开头饰，书架翻旧事', () => {
  const s = start({ cot: 2 });
  for (const id of ['vanity', 'bookcase']) { const at = (D().give(s, id), D().spot(s, id)); D().put(s, id, at.x, at.y); }
  H().enter();
  const log = record('ui:open');
  for (const id of ['vanity', 'bookcase']) H().use(furn(id));
  assert.deepEqual(log.map((e) => [e.p.panel, e.p.tab]), [['wear', 'hat'], ['stories', undefined]]);
});

test('竹躺椅：能歇到开门就躺着歇，歇完自己起来；歇不了就只是躺一躺', () => {
  const s = start();
  set(s, 'daybed', 5, 4);
  H().enter();
  const old = G.Sim.rest, said = record('toast');
  let n = 0;
  try {
    G.Sim.rest = () => { n++; assert.equal(H().seat, null, '先歇再躺下：歇的时候会让人放下手里的事'); return true; };
    H().use(furn('daybed'));
    assert.deepEqual([n, H().seat], [1, furn('daybed')]);
    G.bus.emit('rest:end', { why: 'open' });
    assert.equal(H().seat, null, '到点了，起来');
    G.Sim.rest = () => false;                      // 为什么歇不了，它自己会说
    H().use(furn('daybed'));
    assert.deepEqual([n, H().seat, said.length], [1, furn('daybed'), 0]);
    H().up();
    delete G.Sim.rest;                             // 还没有「歇到开门」：就是躺一躺，说一句
    H().use(furn('daybed'));
    assert.deepEqual([H().seat, said.length], [furn('daybed'), 1]);
  } finally { G.Sim.rest = old; }
});

test('家具被围在角落里也碰得到：走到最近的地方', () => {
  const s = start({ cot: 2, lv: 1 });
  set(s, 'orchid', 14, 2);
  for (const [x, y] of [[13, 2], [14, 3]]) set(s, 'stool', x, y);
  assert.equal(D().count(s), 3);
  H().enter();
  const log = record('decor:use');
  assert.equal(H().visit(furn('orchid')), 'use');
  assert.ok(run(20, () => log.length > 0));
});

// ---------- 家具册 ----------

test('家具册：分好类，写明价钱、手里几件、还差多少；送的到手了才列出来', () => {
  const s = start({ coins: 500 });
  const row = (tab, id) => D().shelf(s, tab).find((q) => q.id === id);
  const all = G.FURN_TABS.flatMap(([tab]) => D().shelf(s, tab).map((q) => q.id).filter(Boolean));
  assert.deepEqual(all.slice().sort(), Object.keys(G.FURNITURE).filter((id) => G.FURNITURE[id].price).sort(), '卖的都在册上，一样只列一回');
  assert.deepEqual(row('home', 'stool'), { id: 'stool', price: 60, left: 0, placed: 0, short: 0, wait: false });
  assert.equal(row('home', 'vanity').short, 150);
  assert.equal(row('glow', 'snowman'), undefined);
  assert.deepEqual(D().shelf(s, 'mine'), []);
  D().give(s, 'snowman'); D().give(s, 'stool', 2);
  D().put(s, 'stool', 5, 7);
  assert.deepEqual(D().shelf(s, 'mine').map((q) => [q.id, q.left, q.placed]), [['stool', 1, 1], ['snowman', 1, 0]]);
  assert.ok(row('play', 'snowman'));
  // 墙纸、地板头一格是原来那样；买过的不再要钱
  assert.deepEqual(D().shelf(s, 'paper')[0], { id: '', price: 0, left: 0, placed: 1, short: 0, wait: false });
  D().give(s, 'w_bamboo'); D().paint(s, 'paper', 'w_bamboo');
  assert.deepEqual([row('paper', 'w_bamboo').placed, D().shelf(s, 'paper')[0].placed], [1, 0]);
  // 便宜的在前，隔墙不算（它排在最前头，见 part.test.js）
  for (const [tab] of G.FURN_TABS) { const p = D().shelf(s, tab).filter((q) => !(G.FURNITURE[q.id] || {}).part).map((q) => q.price).filter(Boolean); assert.deepEqual(p, p.slice().sort((a, b) => a - b)); }
});

test('没到第 5 天：册子能翻，卖的都写着要等；手里有的照样能摆', () => {
  const s = start({ day: 3 });
  assert.equal(D().shelf(s, 'home').every((q) => q.wait), true);
  assert.equal(D().ready(s), false, '还没有能摆的，按钮先不出来');
  D().give(s, 'orchid');
  assert.deepEqual([D().ready(s), D().shelf(s, 'mine')[0].wait], [true, false]);
  s.day = 5;
  assert.equal(D().shelf(s, 'home').some((q) => q.wait), false);
  assert.equal(D().ready(start({ day: 5 })), true);
});

test('屋里的大按钮：先看新来的衣橱，再布置小屋，翻过一回就不提了；信和条子在前', () => {
  const s = start({ day: 5, clock: 6 });
  s.flags.hopes = true;
  s.daily.card = '';
  s.lots = 0;
  H().enter();
  const others = ['抽今天的签', '看看桌上的条子', '看看桌上的信'];
  s.daily.cards = [];
  const label = () => H().guide().label;
  assert.ok(others.concat('看看新来的衣橱').includes(label()), label());
  // 别的都做完了
  G.Cards.offer = ((old) => { G.Cards.offerOld = old; return () => []; })(G.Cards.offer);
  const offer = G.Booking.offer, mail = G.Tale.mail;
  try {
    G.Booking.offer = () => []; G.Tale.mail = () => null;
    assert.equal(label(), '看看新来的衣橱');
    s.wear.seen = 1;
    assert.equal(label(), '布置小屋');
    const log = record('decor:open');
    G.Sim.navigate(H().guide());
    assert.equal(log.length, 1, '点大按钮就打开布置');
    s.flags.decor = true;
    assert.equal(label(), '出门');
    delete s.flags.decor;
    s.day = 4;
    assert.equal(label(), '出门');
    s.day = 6; s.clock = 20;
    assert.equal(label(), '上床睡觉');
  } finally { G.Cards.offer = G.Cards.offerOld; delete G.Cards.offerOld; G.Booking.offer = offer; G.Tale.mail = mail; }
});

test('雇着工匠扩建小屋：两位站在门的两边，朝着小屋敲，不堵门；扩到哪一级都一样', () => {
  for (let lv = 1; lv < 5; lv++) {
    const s = fresh();
    Object.assign(s, { coins: 999999, wood: 9999, stone: 9999 });
    s.gate.free = 1; s.stats.served = 9999;
    Object.assign(s.buildings, { restaurant: 6, yard: 2, house1: 3, house2: 1, cottage: lv });
    G.Sim.init(s);
    G.Home.leave();
    G.Residents.sync(s);
    s.day = 6; s.clock = 9;
    for (let i = 0; i < 2; i++) assert.ok(G.Residents.assign(s, s.residents[i].id, 'builder'));
    const log = record('site:hit');
    assert.equal(G.Building.start(s, 'cottage'), true, `${lv} 级`);
    G.Building.site(s, 'cottage').hoursLeft = 50;
    for (let t = 0; t < 30; t += 0.05) G.Sim.update(0.05);
    const at = G.npcs.filter((n) => n.res.job === 'builder').map((n) => G.Actor.tileOf(n.actor)), door = G.map.spots.home;
    assert.deepEqual(at.map((t) => t.x).sort(), [door.x - 1, door.x + 1], `${lv} 级，站在 ${JSON.stringify(at)}`);
    assert.ok(at.every((t) => t.y === door.y));
    assert.ok(log.length > 3 && log.every((e) => e.p.id === 'cottage'));
    assert.match(G.Residents.status(s, s.residents[0]), /小屋/);
  }
});
