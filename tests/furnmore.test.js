'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

// 后添的十六件家具（places/furnmore.js）、院子那一页、温馨度往上的两档。
const DT = 0.05;
const H = () => G.Home;
const D = () => G.Decor;
const F = G.FURNITURE;
const WING = ['camphor', 'coatrack', 'rodrack', 'desk', 'eight_table', 'puppet', 'kang', 'treasure'];
const YARD = ['pails', 'clothesline', 'pinwheel', 'stone_table', 'henhouse', 'string_lights', 'hammock', 'arbor'];
const ALL = WING.concat(YARD);

function start(o) {
  const q = Object.assign({ day: 25, clock: 10, cot: 5, coins: 99999 }, o);
  const s = fresh(1);
  s.day = q.day;
  s.daily = G.newDaily(q.day);
  s.clock = q.clock;
  s.coins = q.coins;
  s.buildings.restaurant = 6;
  s.buildings.cottage = q.cot;
  s.tale.from = 1; s.tale.read = 9;
  Object.assign(s.flags, { in_wing: true, in_yard: true });
  G.Sim.init(s);
  return s;
}
/** 白拿一件，摆在 near 那头最近的空地方。 */
function set(s, id, near, r) {
  D().give(s, id);
  const at = D().spot(s, id, near, null, r || 0);
  assert.ok(at && D().put(s, id, at.x, at.y, r || 0), id);
  return s.home.put.length - 1;
}
const furn = (id) => H().map.objects.find((o) => o.id === id);
function run(seconds, cond) {
  for (let t = 0; t < seconds; t += DT) { G.Sim.update(DT); if (cond && cond()) return true; }
  return false;
}

test('新家具十六件：厢房八件、院子八件，几百到一万五，越贵越温馨，件件都能转', () => {
  for (const id of ALL) {
    const f = F[id];
    assert.ok(f, id);
    assert.ok(D().turns(id) > 1, `${id} 转不了`);
    assert.ok(f.price >= 200 && f.price <= 15000, `${id} 的价钱 ${f.price}`);
    assert.equal(f.tab === 'yard', YARD.includes(id), id);
  }
  const by = ALL.slice().sort((a, b) => F[a].price - F[b].price).map((id) => F[id].cosy);
  assert.deepEqual(by, by.slice().sort((a, b) => a - b), '越贵的越温馨');
  assert.ok(ALL.filter((id) => F[id].price < 1000).length >= 4, '手头不宽裕也买得起几件');
  assert.equal(new Set(Object.values(F).map((f) => f.name)).size, Object.keys(F).length, '名字重了');
});

test('院子那一页：四级起册子里看得见，盖了小院才买得到；买回来摆哪儿都行', () => {
  const tabs = (s) => D().tabs(s).map(([id]) => id);
  assert.equal(tabs(start({ cot: 3 })).includes('yard'), false);
  const s = start({ cot: 4 });
  assert.ok(tabs(s).includes('yard'));
  assert.deepEqual(D().shelf(s, 'yard').map((q) => [q.id, q.wait]), YARD.map((id) => [id, true]), '便宜的在前，都还等着');
  assert.match(D().hold(s, 'hammock'), /小院/);
  assert.equal(D().buy(s, 'hammock'), false);
  assert.equal(D().hold(s, 'desk'), '');
  assert.ok(D().buy(s, 'desk'));
  s.buildings.cottage = 5;
  assert.equal(D().hold(s, 'hammock'), '');
  assert.ok(D().buy(s, 'hammock'));
  assert.ok(D().spots(s, 'hammock').some((q) => q.x < 20), '搬进屋里也行');
  assert.ok(D().spots(s, 'desk').some((q) => q.x >= 37), '书案抬到院子里也行');
});

test('厢房、院子里摆满新家具，存一回读一回，一件不少，朝哪边也记得', () => {
  const s = start();
  YARD.forEach((id, i) => set(s, id, { x: 44, y: 9 }, i % D().turns(id)));
  WING.forEach((id, i) => set(s, id, { x: 30, y: 8 }, i % D().turns(id)));
  assert.ok(s.home.put.filter((q) => q.x >= 37).length >= 7, '院子里摆得下');
  const t = G.deserialize(G.serialize(s));
  assert.deepEqual(t.home.put, s.home.put);
});

test('母鸡：一天摸出两个蛋，再摸它就不让了；第二天又有', () => {
  const s = start();
  set(s, 'henhouse', { x: 44, y: 9 });
  G.Actor.place(G.player, 5, 5);
  H().enter();
  const log = record('decor:use'), said = record('toast'), eggs = () => s.inv.egg || 0, had = eggs();
  H().use(furn('henhouse'));
  assert.deepEqual([eggs() - had, log[0].p.got], [2, { item: 'egg', n: 2 }]);
  assert.match(said[0].p.text, /蛋/);
  H().use(furn('henhouse'));
  assert.deepEqual([eggs() - had, log[1].p.got], [2, null]);
  assert.notEqual(said[1].p.text, said[0].p.text);
  const t = G.deserialize(G.serialize(s));
  assert.equal(D().daily(t, 'henhouse'), null, '读档也不能再摸');
  s.daily = G.newDaily(26);
  assert.ok(D().daily(s, 'henhouse'));
  // 早先的存档，当天那一栏里还没有这一项
  const old = JSON.parse(G.serialize(s));
  delete old.daily.decor.got;
  assert.ok(D().daily(G.deserialize(JSON.stringify(old)), 'henhouse'));
});

test('多宝格：九格，抓过鱼、养了猫、得过匾、他回来了、去过哪个镇，一格一格摆上', () => {
  const s = start(), has = () => D().trove(s).filter((q) => q.has).map((q) => q.id);
  assert.equal(D().trove(s).length, 9);
  assert.deepEqual(has(), []);
  s.records.carp = 40;
  assert.deepEqual(has(), ['fish']);
  s.cat.home = true;
  s.towns.maple.been = 1;
  assert.deepEqual(has(), ['fish', 'cat', 'maple']);
  s.plaques[G.Feast.THEMES ? Object.keys(G.Feast.THEMES)[0] : 'fish'] = 1;
  s.tale.home = 20;
  for (const id of G.Town.IDS) s.towns[id].been = 1;
  assert.equal(has().length, 9);
  for (let n = 0; n < 12; n++) { const t = D().line(s, 'treasure', n); assert.ok(t && t.length <= 34, t); }
  // 他还没回来，不提
  s.tale.home = 0;
  for (let n = 0; n < 12; n++) assert.doesNotMatch(D().line(s, 'treasure', n), /他/);
});

test('暖炕、吊床：和竹躺椅一样，能歇到开门；歇完自己起来', () => {
  for (const id of ['kang', 'hammock']) {
    const s = start();
    set(s, id, { x: 30, y: 8 });
    H().enter();
    const old = G.Sim.rest;
    let n = 0;
    try {
      G.Sim.rest = () => { n++; return true; };
      H().use(furn(id));
      assert.deepEqual([n, H().seat], [1, furn(id)], id);
      G.bus.emit('rest:end', { why: 'open' });
      assert.equal(H().seat, null, id);
    } finally { G.Sim.rest = old; }
  }
});

test('说的话：不超过 34 个字；葡萄架跟着季节，下雨晾衣裳不对劲', () => {
  const s = start();
  const old = G.Year.look, said = new Set();
  try {
    for (const look of ['', 'spring', 'summer', 'autumn', 'snow']) {
      G.Year.look = () => look;
      said.add(D().line(s, 'arbor', 0));
      for (const id of ALL) for (let n = 0; n < 4; n++) { const t = D().line(s, id, n); assert.ok(t === '' || t.length <= 34, `${id}：${t}`); }
    }
    assert.ok(said.size >= 4, [...said].join('／'));
  } finally { G.Year.look = old; }
  s.daily.weather = '晴天';
  const dry = D().line(s, 'clothesline', 0);
  s.daily.weather = '小雨';
  assert.notEqual(D().line(s, 'clothesline', 0), dry);
});

test('新添三套，凑得齐；一套里的几件都买得到', () => {
  const s = start(), ids = ['wing', 'yard', 'chores'];
  for (const id of ids) {
    const q = G.FURN_SETS.find((x) => x.id === id);
    assert.ok(q && q.ids.length >= 3, id);
    for (const k of q.ids) { assert.ok(F[k].price > 0, k); if (!D().has(s, k)) set(s, k, { x: 40, y: 9 }); }
    assert.ok(D().sets(s).find((x) => x.id === id).full, q.name);
  }
});

test('成套那一栏里的每一件，家具册里都翻得到：厢房没接，院子那几套先不列', () => {
  for (let cot = 1; cot <= G.BUILDINGS.cottage.max; cot++) {
    const s = start({ cot }), tabs = D().tabs(s).map(([id]) => id);
    for (const q of D().sets(s)) for (const id of q.ids) assert.ok(tabs.includes(F[id].tab), `${cot} 级：${q.name} ${F[id].name}`);
    assert.equal(D().sets(s).some((q) => q.id === 'yard'), cot >= 4, `${cot} 级`);
  }
});

/** 温馨度凑到 n 点以上：从便宜的买起，先摆屋里，再摆院子。返回花了多少。 */
function furnish(s, n) {
  let cost = 0;
  for (const id of Object.keys(F).filter((k) => F[k].w && F[k].price).sort((a, b) => F[a].price - F[b].price)) {
    if (D().cosy(s) >= n) break;
    if (D().hold(s, id)) continue;
    const at = D().spot(s, id);
    if (!at) continue;
    D().give(s, id); D().put(s, id, at.x, at.y); cost += F[id].price;
  }
  return cost;
}

test('150 点起隔一天就有人来，280 点起睡得足管到天黑', () => {
  const s = start({ day: 24 });
  furnish(s, 100);
  assert.equal(D().tier(s), 2);
  const calls = () => { const out = []; for (let d = 30; d < 42; d++) { const t = G.deserialize(G.serialize(s)); t.day = d; t.daily = G.newDaily(d); D().morning(t); if (t.daily.decor.call) out.push(d); } return out; };
  assert.deepEqual(calls(), [31, 34, 37, 40], '起先每三天');
  furnish(s, 150);
  assert.equal(D().tier(s), 3);
  assert.deepEqual(calls(), [31, 33, 35, 37, 39, 41], '隔一天');
  assert.deepEqual([D().rest(s).until, D().restText(s)], [14, '下午两点前走路快三成']);
  const log = record('decor:tier');
  furnish(s, 280);
  assert.deepEqual([D().tier(s), D().next(s).need, D().rest(s).until, D().restText(s)], [4, 420, 18, '天黑前走路快三成']);
  assert.deepEqual(log.map((e) => e.p.need), [280]);
  s.daily.rested = true;
  s.clock = 17.5; run(0.1);
  assert.equal(+G.player.boost.toFixed(2), 1.3);
  s.clock = 18.1; run(0.1);
  assert.equal(+G.player.boost.toFixed(2), 1);
});

test('光靠买就到得了第四档，不用等别人送；不过得慢慢攒。五级的屋子，顶上那档也摆得下', () => {
  const s = start(), first = furnish(s, 150), cost = first + furnish(s, 280);
  assert.equal(D().tier(s), 4);
  assert.ok(first > 15000 && cost > 60000, `到 150 花 ${first}，到 280 花 ${cost}`);
  for (const id of Object.keys(F).filter((k) => F[k].w && !F[k].part).sort((a, b) => F[b].cosy - F[a].cosy)) { if (D().cosy(s) >= 600) break; if (D().has(s, id)) continue; const at = D().spot(s, id); if (at) { D().give(s, id); D().put(s, id, at.x, at.y, at.r, at.room); } }
  assert.equal(D().tier(s), 6, `摆了 ${s.home.put.length} 件，${D().cosy(s)} 点`);
});
