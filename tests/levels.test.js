'use strict';
// 楼的级数换号：仓库、小屋从七级并成五级，菜园六级并成五级，仓库上头再开第六级。
// 存档文件里一直写老号，旧标签页、旧备份、还没更新的地方都读得懂；玩的时候都是新号。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');
const { G, fresh } = require('./helpers');

const B = G.BUILDINGS, IDS = [...G.STORE_IDS, 'garden', 'cottage'];
// 2.4.1 的样子，照抄下来比：老的几级装多少、收多少、多大
const store = [0, 30, 60, 120, 200, 320, 440, 600];
const WAS = {
  storage: [30, 50, 90, 160, 250, 400, 560, 760].map((n) => [n]), storage2: store.map((n) => [n]), storage3: store.map((n) => [n]),
  garden: [[0, 0, 0], [4, 0, 0], [8, 0, 0], [14, 0, 0], [24, 3, 2], [38, 5, 3], [56, 8, 5]],
  cottage: [null, [9, 9, 1], [13, 10, 2], [16, 12, 2], [20, 14, 2], [24, 16, 2], [37, 16, 2], [52, 16, 2]],
};
/** 同样几样，照现在的表。 */
const now = (id, lv) => (id === 'garden' ? [B.garden.yield[lv], B.garden.scallion[lv], B.garden.ginger[lv]] : id === 'cottage' ? [...B.cottage.size[lv], B.cottage.rows[lv]] : [B[id].cap[lv]]);
/** 老的几级换成新的几级。 */
const TO = { storage: [0, 1, 2, 3, 4, 4, 5, 5], garden: [0, 1, 2, 3, 3, 4, 5], cottage: [0, 1, 2, 2, 3, 3, 4, 5] };
const to = (id, lv) => (TO[id] || TO.storage)[lv];
const first = (id) => (id === 'cottage' ? 1 : 0);

/** 2.4.1 存的一份：楼是老号。 */
const file = (levels, more) => { const s = JSON.parse(JSON.stringify(G.newState())); Object.assign(s.buildings, levels); return JSON.stringify(Object.assign(s, { day: 30, savedAt: 5 }, more)); };
const site = (id, toLevel, hoursLeft = 3) => ({ id, toLevel, hoursLeft, hoursTotal: 8 });
const read = (levels, more) => G.deserialize(file(levels, more));
const all = (fn) => { for (const id of IDS) for (let lv = first(id); lv < WAS[id].length; lv++) fn(id, lv); };

test('老存档读进来，数字小了，装的、收的、屋子的大小一样不少', () => {
  all((id, lv) => {
    const s = read({ [id]: lv }), n = s.buildings[id];
    assert.equal(n, to(id, lv), `${id} 老 ${lv} 级`);
    now(id, n).forEach((v, i) => assert.ok(v >= WAS[id][lv][i], `${id} 老 ${lv} 级第 ${i} 样：${WAS[id][lv][i]} → ${v}`));
  });
  assert.deepEqual([B.storage.max, B.storage2.max, B.storage3.max, B.garden.max, B.cottage.max, B.restaurant.max], [6, 6, 6, 5, 5, 6]);
});

test('存出去写的是老号：2.4.1 读得懂，看到的和这边一样大', () => {
  for (const id of IDS) for (let lv = first(id); lv <= 5; lv++) {
    const s = fresh();
    s.buildings[id] = lv;
    const raw = JSON.parse(G.serialize(s)), old = raw.buildings[id];
    assert.deepEqual(WAS[id][old], now(id, lv), `${id} 新 ${lv} 级写成老 ${old} 级`);
    assert.equal(raw.over, undefined);
  }
});

test('存了读、读了存，来回多少趟都不走样', () => {
  for (const id of IDS) for (let lv = first(id); lv <= B[id].max; lv++) for (const c of [null, lv < B[id].max && site(id, lv + 1)]) {
    if (c === false) continue;
    let s = fresh();
    s.day = 30;
    s.buildings[id] = lv;
    if (c) s.sites.push(c);
    const want = JSON.stringify(s);
    for (let k = 0; k < 3; k++) { s = G.deserialize(G.serialize(s)); assert.equal(JSON.stringify(s), want, `${id} ${lv} 级${c ? '，正盖着' : ''}，第 ${k + 1} 趟`); }
  }
});

test('存的时候不动手里这份；别的楼、别的字段原样写出去', () => {
  const s = fresh();
  Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 6, storage2: 4, garden: 5, cottage: 5 });
  s.sites = [site('storage2', 5), site('inn', 2)];
  const was = JSON.stringify(s), raw = JSON.parse(G.serialize(s));
  assert.equal(JSON.stringify(s), was);
  assert.deepEqual([raw.buildings.restaurant, raw.buildings.stove, raw.sites[1]], [6, 5, site('inn', 2)]);
  const same = (o) => JSON.stringify(Object.assign({}, o, { buildings: 0, sites: 0, over: undefined }));
  assert.equal(same(raw), same(s));
});

test('正盖着的一起换：还差一级的接着盖，换完就是眼下这一级的，当场算盖好', () => {
  all((id, lv) => {
    if (lv === first(id)) return;
    const s = read({ [id]: lv - 1 }, { sites: [site(id, lv), site('stove', 2)] }), from = to(id, lv - 1), goal = to(id, lv);
    assert.equal(s.buildings[id], from);
    assert.deepEqual(s.sites, goal > from ? [site(id, goal), site('stove', 2)] : [site('stove', 2)], `${id} 老 ${lv - 1} 级往 ${lv} 级盖`);
  });
});

test('菜园正从老 3 级往 4 级扩：当场算扩好，盖好该有的那一茬照样送', () => {
  const s = read({ garden: 3 }, { sites: [site('garden', 4)], garden: { ripe: false } });
  assert.deepEqual([s.buildings.garden, s.sites, s.garden.ripe], [3, [], true]);
  assert.equal(read({ garden: 4 }, { sites: [site('garden', 5)], garden: { ripe: false } }).garden.ripe, false, '还在扩的，扩好了再送');
  assert.equal(read({ garden: 3, storage: 4 }, { sites: [site('storage', 5)], garden: { ripe: false } }).garden.ripe, false, '不关仓库的事');
});

test('小屋换了号当场变大：靠着东墙、南墙的暖炉就近找面墙靠着，不回老地方，也不收回手里', () => {
  for (const [cot, w, h] of [[2, 13, 10], [4, 20, 14]]) for (const [at, side] of [[[w - 2, 3], 0], [[5, h - 2], 1]]) {
    const more = { home: Object.assign(G.newState().home, { fix: { heater: at }, own: { f_moon: 1, stool: 1 }, put: [{ id: 'stool', x: 5, y: 5 }] }) }, s = read({ cottage: cot, restaurant: 6 }, more), v = s.home.fix.heater;
    assert.ok(v, `老 ${cot} 级、靠着${side ? '南' : '东'}墙：暖炉回老地方去了`);
    assert.equal(G.Decor.why(s, 'heater', ...v), '', '还靠着墙');
    assert.ok(Math.hypot(v[0] - at[0], v[1] - at[1]) <= 2, `老 ${cot} 级：从 ${at} 跑到 ${v}，太远了`);
    assert.equal(s.home.put.length, 1);
    assert.deepEqual(G.deserialize(G.serialize(s)).home.fix.heater, v, '再读一遍不再挪');
  }
});

test('仓库第六级：写成老的顶级，另记一笔；老页面替她盖完了、把工地弄丢了，回来都算第六级', () => {
  for (const id of G.STORE_IDS) {
    const s = fresh();
    s.day = 30;
    s.buildings[id] = 5;
    s.sites = [site(id, 6)];
    const raw = JSON.parse(G.serialize(s));
    assert.deepEqual([raw.buildings[id], raw.sites, raw.over], [7, [site(id, 7)], { [id]: 1 }], '老页面看着是满级，工地也不越界');
    const back = G.deserialize(JSON.stringify(raw));
    assert.deepEqual([back.buildings[id], back.sites, 'over' in back], [5, [site(id, 6)], false]);
    const done = G.deserialize(JSON.stringify(Object.assign({}, raw, { sites: [] })));
    assert.deepEqual([done.buildings[id], done.sites], [6, []]);
    assert.deepEqual(JSON.parse(G.serialize(done)).over, { [id]: 1 });
    // 只有这一座记了，别的不跟着涨
    assert.deepEqual(G.STORE_IDS.filter((q) => done.buildings[q] === 6), [id]);
  }
});

test('缺着的、写坏的读进来都是有的那几级；还没玩过的照样认得出来', () => {
  const raw = JSON.parse(file({ storage: 7 }));
  delete raw.buildings.storage2; delete raw.buildings.cottage; delete raw.sites;
  const s = G.deserialize(JSON.stringify(raw));
  assert.deepEqual([s.buildings.storage, s.buildings.storage2, s.buildings.cottage, s.sites], [5, 0, 1, []]);
  for (const bad of [99, -3, 2.5, 'x', null]) for (const id of IDS) {
    const n = read({ [id]: bad }, { over: 7 }).buildings[id];
    assert.ok(Number.isInteger(n) && n >= 0 && n <= B[id].max, `${id} ${bad} → ${n}`);
  }
  assert.equal(G.deserialize(JSON.stringify(Object.assign(JSON.parse(file()), { buildings: 5 }))).buildings.cottage, 1);
  assert.equal(G.isBlank(G.deserialize(G.serialize(G.newState()))), true);
});

test('小屋还没这么宽的时候存的：落地窗还在原来那儿', () => {
  for (const [old, on] of [[4, false], [5, true], [7, true]]) {
    const raw = JSON.parse(file({ cottage: old }));
    delete raw.home.fix;
    const at = G.deserialize(JSON.stringify(raw)).home.fix.seaview;
    assert.deepEqual(at, on ? [14, 0] : undefined, `老 ${old} 级${on ? '' : '：那时候还没有落地窗，往后开在新添的那一头'}`);
  }
});

test('拿出来存的那份是新号，写成字才是老号；睡一觉、过一天也一样', () => {
  const s = fresh();
  s.gate.free = 1;
  Object.assign(s.buildings, { restaurant: 6, storage: 5, storage2: 4, garden: 4, cottage: 4 });
  s.sites = [site('storage', 6, 40)];
  G.Sim.init(s);
  const levels = (q) => IDS.map((id) => q.buildings[id]), want = [5, 4, 0, 4, 4];
  assert.deepEqual(levels(G.Sim.snapshot()), want);
  assert.deepEqual(levels(G.deserialize(G.serialize(G.Sim.snapshot()))), want);
  G.Sim.sleep();
  const q = G.Sim.snapshot(), back = G.deserialize(G.serialize(q));
  assert.deepEqual([levels(q), levels(back), back.sites[0].toLevel, back.day], [want, want, 6, 2]);
});

test('写成字只走一条路：谁也不把手里的、拿出来的那份直接写成字', () => {
  const root = join(__dirname, '..'), bad = [];
  const walk = (dir) => fs.readdirSync(join(root, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${dir}/${f.name}`) : /\.c?js$/.test(f.name) ? [`${dir}/${f.name}`] : []));
  for (const f of [...walk('js'), ...walk('tests')]) {
    if (f === 'tests/levels.test.js') continue;
    fs.readFileSync(join(root, f), 'utf8').split('\n').forEach((line, i) => { if (/JSON\.stringify\((snap|G\.state|G\.Sim\.snapshot\(\))\)/.test(line)) bad.push(`${f}:${i + 1}`); });
  }
  assert.deepEqual(bad.filter((at) => !/^js\/base\/sim\.js/.test(at)), [], '要写成字，用 G.serialize');
});
