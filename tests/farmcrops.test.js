'use strict';
// 后添的九样作物：四季都有得种，种子各有来路，新菜学得会、价钱不出格；长相晚一步到，没到的时候也不出错。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G } = require('./helpers');

const F = G.Farm, NEW = ['garlic', 'carrot', 'pea', 'scallion', 'ginger', 'sweetpotato', 'cane', 'peanut', 'strawberry'];
function field(day = 9) {
  G.setSeed(5); G.bus.clear();
  const s = G.newState();
  Object.assign(s, { day, clock: 9 });
  G.Sim.init(s); F.start(s);
  s.farm.land.fill(0);
  return s;
}
const heard = (evt) => { const list = []; G.bus.on(evt, (e) => list.push(e)); return list; };
const own = () => F.ORDER.filter((id) => F.CROPS[id].from !== 'gift');

test('自家种得出二十四样；四季各有八样往上，冬天也不冷清', () => {
  assert.equal(own().length, 24);
  for (const id of NEW) assert.ok(F.CROPS[id], id);
  for (const q of ['spring', 'summer', 'autumn', 'winter']) assert.ok(own().filter((id) => F.CROPS[id].when.includes(q)).length >= 8, q);
});

test('每样都写着种子在哪儿、包上那句话；一格卖的钱跟原来那些差不多', () => {
  const rate = (id) => { const c = F.CROPS[id], rounds = c.again ? c.times || F.TIMES : 1; return ((c.n + 1) * rounds * G.worth(c.item)) / (c.grow + (rounds - 1) * (c.again || 0)); };
  const old = own().filter((id) => !NEW.includes(id)).map(rate), top = Math.max(...old), low = Math.min(...old);
  for (const id of NEW) {
    const c = F.CROPS[id], note = G.FarmLore.NOTES[id];
    assert.ok(note && note.text.length <= 34, id);
    assert.ok(typeof c.from === 'number' || c.from === 'boat' || c.where, `${id} 没说种子在哪儿`);
    assert.ok(rate(id) <= top && rate(id) >= low * 0.8, `${id} 一格一小时 ${rate(id).toFixed(2)}，原来 ${low.toFixed(2)}–${top.toFixed(2)}`);
  }
});

test('灶台边的葱和姜搁一晚就发芽：用掉一份，第二天会种；没开地、手上没有的不算', () => {
  const s = field();
  s.inv.ginger = 1; s.inv.scallion = 3;
  F.overnight(s, 8);
  assert.deepEqual([!!s.farm.known.ginger, !!s.farm.known.scallion], [true, true]);
  assert.deepEqual([s.inv.ginger || 0, s.inv.scallion], [0, 2]);
  assert.deepEqual(s.daily.farm.sprout, ['scallion', 'ginger']);
  F.overnight(s, 8);
  assert.equal(s.inv.scallion, 2, '会种了就不再拿');
  const t = G.newState(); t.inv.ginger = 1;
  F.overnight(t, 8);
  assert.equal(t.inv.ginger, 1);
});

test('草莓一茬接一茬，收得比别的多两回', () => {
  const s = field(), c = F.CROPS.strawberry;
  s.farm.known.strawberry = 1;
  s.farm.bed[0] = { id: 'strawberry', age: 0, wet: 99, dry: 0, n: 0 };
  let n = 0;
  for (let k = 0; k < 9; k++) { s.farm.bed[0].wet = 99; F.grow(s, 40); if (F.todo(s, 0) !== 'reap') break; F.work(s, 0); n++; }
  assert.equal(n, c.times);
  assert.ok(c.times > F.TIMES);
  assert.deepEqual([s.farm.bed[0].id, s.farm.bed[0].was], [undefined, 'strawberry']);
});

test('船上又多一包：番薯藤绞在缆绳里带来的，等前五样都有了才卖', () => {
  const s = field();
  s.clock = 10;
  const boat = own().filter((id) => F.CROPS[id].from === 'boat');
  assert.equal(boat.at(-1), 'sweetpotato');
  for (const id of boat.slice(0, 5)) s.farm.known[id] = 1;
  G.Boat.here = ((was) => { const fn = () => true; fn.was = was; return fn; })(G.Boat.here);
  try { assert.equal(F.offer(s).id, 'sweetpotato'); } finally { G.Boat.here = G.Boat.here.was; }
});

test('新菜：头一回收到就会，藏着的试得出来；二到五级灶台都有，价钱跟同一级的差不多', () => {
  const news = G.RECIPE_ORDER.filter((id) => Object.keys(G.RECIPES[id].needs).some((it) => NEW.some((c) => F.CROPS[c].item === it)));
  assert.ok(news.length >= 9 && news.length <= 12, `${news.length} 道`);
  assert.deepEqual([...new Set(news.map((id) => G.RECIPES[id].tier))].sort(), [2, 3, 4, 5]);
  const farm = G.RECIPE_ORDER.filter((id) => G.RECIPES[id].farm && !news.includes(id) && !G.RECIPES[id].serves);
  for (const id of news) {
    const r = G.RECIPES[id], same = farm.filter((k) => G.RECIPES[k].tier === r.tier).map((k) => G.RECIPES[k].price), n = Object.keys(r.needs).length;
    assert.equal(r.farm, true, id);
    assert.ok(r.price >= Math.min(...same) * 0.9 && r.price <= Math.max(...same) * 1.1, `${r.name} ${r.price}，同一级的 ${same}`);
    assert.ok(!r.hidden || n <= G.Lab.MAX, `${r.name} 要 ${n} 样，试不出来`);
  }
  for (const id of NEW) { const c = F.CROPS[id]; assert.ok(c.dish && G.RECIPES[c.dish].needs[c.item], `${id} 头一回收到，没有拿它做的菜`); }
  const keys = G.RECIPE_ORDER.map((id) => G.Lab.key(Object.keys(G.RECIPES[id].needs)));
  for (const id of news) assert.equal(keys.filter((k) => k === G.Lab.key(Object.keys(G.RECIPES[id].needs))).length, 1, `${id} 跟别的菜用料一样，试菜分不出来`);
});

test('大个头又多三样，头一回各送一件家具', () => {
  const big = NEW.filter((id) => F.CROPS[id].big);
  assert.deepEqual(big.sort(), ['carrot', 'peanut', 'sweetpotato']);
  for (const id of big) { const d = G.FURNITURE[F.CROPS[id].big]; assert.ok(d && d.price === 0 && d.say.length >= 2, id); }
});

test('见识：先集十五样，再把二十四样集齐；大个头的说明把长得出来的都数到了', () => {
  const goal = (id) => G.ERRANDS.find((q) => q.id === id);
  assert.equal(goal('sorts2').goal, own().length);
  assert.match(goal('sorts2').text, new RegExp(String(own().length)));
  for (const id of own().filter((k) => F.CROPS[k].big && !NEW.includes(k))) assert.ok(goal('giant').hint.includes(F.CROPS[id].name), id);
  const s = field(); s.farm.total = F.OPEN[3];
  assert.equal(goal('sorts2').when(s), false);
  for (const id of own().slice(0, 15)) s.farm.known[id] = 1;
  assert.equal(goal('sorts2').when(s), true);
});

test('过了年的老存档：新添的种子埋在新开出来的那几行，照样挖得着', () => {
  const s = field();
  for (const [id, bed] of [['garlic', 2], ['carrot', 3], ['pea', 4], ['cane', 6]]) {
    const i = [...Array(F.N).keys()].find((k) => F.under(k) === id);
    assert.ok(i != null, id);
    assert.equal(F.CROPS[id].from, bed, id);
    assert.equal(F.bed(i) + 1, bed, id);
    const r = Math.floor(i / F.AT.w), c = i % F.AT.w;
    assert.ok(r < 2 || r > 6 || c > 9, `${id} 埋在老地那五十格里，老存档挖不着了`);
  }
});
