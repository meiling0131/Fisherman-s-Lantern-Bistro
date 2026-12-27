'use strict';
// 布庄上新：十对新衣裳（五个外镇、四季、压箱底的一对）哪天上架、买不买得了，存档来回，旧页面读过再读回来，画齐不齐。
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { G, fresh, record } = require('./helpers');

const Z = G.Bazaar, H = G.Zhou, L = G.ZhouLore;
const NEW = Object.keys(G.CLOTHES).filter((id) => G.CLOTHES[id].rack), kind = (id) => G.CLOTHES[id].rack;
const TOWNS = NEW.filter((id) => kind(id) === 'town'), LINE = NEW.filter((id) => kind(id) !== 'town'), LAST = NEW.find((id) => kind(id) === 'last');
const his = (id) => Object.keys(G.HIS).find((q) => G.HIS[q].pair === id);
/** 第 day 天早上，大集 lv 级；寒露是第 from 天。 */
function begin(day, lv, more) {
  const s = fresh(5);
  Object.assign(s, { day, coins: 1e6 }); Object.assign(s.buildings, { restaurant: 5, storage: 5, bazaar: lv });
  s.tale.from = 1; s.daily = G.newDaily(day); s.gate.free = 1;
  Object.assign(s, more);
  G.Sim.init(s);
  return s;
}
const next = (s, n) => { for (let i = 0; i < n; i++) { G.Sim.sleep(); G.Sim.nextDay(); } return s; };
/** 照 2.4 的页面走一遍：不认识的他的衣裳从柜子里剔掉，不认识的脱下来，别的字段原样留着。 */
function oldPage(raw) {
  const s = JSON.parse(raw), known = (id) => !(G.HIS[id] && G.CLOTHES[G.HIS[id].pair] && G.CLOTHES[G.HIS[id].pair].rack);
  assert.ok(!kindOf(s.bazaar.wear), '2.4 的衣橱看见身上穿着不认识的，会打不开：' + s.bazaar.wear);
  for (const box of [s.zhou.own, s.zhou.sent, s.zhou.read]) for (const id of Object.keys(box)) if (!known(id)) delete box[id];
  if (!known(s.zhou.wear)) s.zhou.wear = '';
  return s;
}
const kindOf = (id) => (G.CLOTHES[id] || {}).rack;

// ---------- 有哪些 ----------

test('十对二十身：五个外镇、四季、压箱底各一对，两两指得到', () => {
  assert.equal(NEW.length, 10);
  assert.deepEqual(TOWNS.map((id) => G.CLOTHES[id].need).sort(), ['capital', 'grove', 'maple', 'sand', 'snow']);
  assert.deepEqual(LINE.map(kind).sort(), ['autumn', 'last', 'spring', 'summer', 'winter']);
  for (const id of NEW) {
    const she = G.CLOTHES[id], mates = Object.keys(G.HIS).filter((q) => G.HIS[q].pair === id), he = G.HIS[mates[0]];
    assert.equal(mates.length, 1, `${she.name} 该有一身配着`);
    assert.equal(H.mate(id), mates[0]);
    assert.deepEqual([she.from, he.from, he.kind, he.need], ['mart', 'mart', 'robe', she.need], she.name);
    assert.ok(he.tags.some((t) => she.tags.includes(t)), `${she.name}、${he.name} 该有一天一起应景`);
    assert.notEqual(JSON.stringify(she.look), JSON.stringify(he.look));
  }
  assert.equal(H.mate('indigo'), '', '没有配着的');
  assert.equal(H.mate('desert'), 'hufu');
});

test('价钱：外镇九千到一万八，应季的四千五到九千，压箱底六万；他那身一样贵', () => {
  const SPAN = { town: [9000, 18000], last: [60000, 60000] };
  for (const id of NEW) {
    const { coins, name } = G.CLOTHES[id], [least, most] = SPAN[kind(id)] || [4500, 9000];
    assert.ok(coins >= least && coins <= most, `${name} ${coins}`);
    assert.equal(G.HIS[his(id)].coins, coins, name);
  }
});

test('应季的带着那一季；名字、说明不重样，不长', () => {
  for (const id of LINE) if (id !== LAST) for (const it of [G.CLOTHES[id], G.HIS[his(id)]]) assert.ok(it.tags.includes(kind(id)), it.name);
  const all = NEW.flatMap((id) => [G.CLOTHES[id], G.HIS[his(id)]]), old = Object.values(G.CLOTHES).concat(Object.values(G.HATS), Object.values(G.HIS)).filter((q) => !all.includes(q));
  assert.equal(new Set(all.map((q) => q.name)).size, 20);
  assert.equal(new Set(all.map((q) => q.desc)).size, 20);
  for (const it of all) {
    assert.ok(!old.some((q) => q.name === it.name || q.desc === it.desc), it.name);
    assert.ok(it.name.length <= 6 && it.desc.length <= 22, `${it.name}：${it.desc}`);
    for (const t of it.tags) assert.ok(G.Wear.TAGS[t], t);
  }
});

test('新的都有人说：客人夸的不过十八个字，阿锦、阿舟的不过三十四个字，各不一样', () => {
  const said = [];
  for (const id of NEW) {
    const { jin, guests } = G.Wear.SAID[id];
    assert.ok(guests.length >= 1 && guests.every((t) => t.length <= 18), id);
    assert.ok(jin.length <= 34 && L.SEE[id].length <= 34, id);
    said.push(jin, L.SEE[id], ...guests);
  }
  assert.equal(new Set(said).size, said.length);
  assert.deepEqual(Object.keys(G.Wear.SAID).concat(Object.keys(L.SEE)).filter((id) => !NEW.includes(id)), []);
  for (const t of said) assert.doesNotMatch(t, /系统|功能|点击|玩家|按钮/, t);
});

// ---------- 哪天上架 ----------

test('外镇的去过就有，没去过买不了；他那身也一样', () => {
  const s = begin(10, 3);
  for (const id of TOWNS) {
    const { need } = G.CLOTHES[id];
    assert.equal(Z.dress(s, id), 'lock');
    assert.equal(H.buy(s, his(id), 'mart'), 'lock');
    assert.ok(Z.whyNot(s, id).includes(G.TOWNS[need].name) && H.whyNot(s, his(id)).includes(G.TOWNS[need].name));
    assert.ok(!Z.fresh(s).includes(id));
    s.towns[need].been = 1;
    assert.ok(Z.fresh(s).includes(id), '去过了就是新到的');
    s.coins = 1e6;
    assert.equal(Z.dress(s, id), 'ok');
    assert.equal(H.buy(s, his(id), 'mart'), 'ok');
  }
});

test('应季的排着队：布庄开张那天上当季的，往后赶集的日子一天一对，压箱底的最后', () => {
  const s = begin(10, 3), from = G.Year.season(s), order = ['autumn', 'winter', 'spring', 'summer'], at = order.indexOf(from);
  const line = [0, 1, 2, 3].map((i) => order[(at + i) % 4]).concat('last').map((q) => LINE.find((id) => kind(id) === q));
  assert.equal(from, 'spring');
  assert.equal(s.bazaar.rack.day, 10);
  assert.deepEqual(Z.line(s), [10, 12, 15, 18, 21].map((day, i) => ({ id: line[i], day })));
  for (let day = 10; day <= 22; day++) {
    s.day = day;
    const n = [10, 12, 15, 18, 21].filter((d) => d <= day).length;
    assert.deepEqual(line.filter((id) => Z.onRack(s, id)), line.slice(0, n), `第 ${day} 天`);
    for (const id of line) { assert.equal(!Z.whyNot(s, id), Z.onRack(s, id)); assert.equal(!H.whyNot(s, his(id)), Z.onRack(s, id)); }
    const soon = Z.soon(s);
    assert.deepEqual(soon, n < 5 ? { id: line[n], days: [10, 12, 15, 18, 21][n] - day } : null, `第 ${day} 天`);
  }
});

test('还没上架的花多少钱也买不着，说得出哪天来', () => {
  const s = begin(10, 3), id = Z.line(s)[1].id;
  assert.equal(Z.dress(s, id), 'lock');
  assert.equal(H.buy(s, his(id), 'mart'), 'lock');
  assert.equal(s.coins, 1e6);
  assert.match(Z.whyNot(s, id), /再过 2 天/);
  s.day = 11;
  assert.match(Z.whyNot(s, id), /明天/);
  assert.doesNotMatch(Z.whyNot(s, LAST), /2 天|明天/, '一个一个来');
});

test('布庄开张当天就赶集：当天只上一对，下一对等下一集', () => {
  const s = begin(12, 3);
  assert.deepEqual(Z.line(s).map((q) => q.day), [12, 15, 18, 21, 24]);
});

test('大集还没到 3 级，布庄没开张：队伍不动；升上去那天才开始数', () => {
  const s = begin(9, 2);
  assert.equal(s.bazaar.rack.day, 0);
  assert.deepEqual([Z.line(s), Z.fresh(s), Z.soon(s)], [[], [], null]);
  s.towns.sand.been = 1;
  assert.deepEqual(Z.fresh(s), [], '摊子还没支起来');
  next(s, 2);
  assert.equal(s.bazaar.rack.day, 0);
  s.buildings.bazaar = 3;
  G.bus.emit('build:done', { id: 'bazaar', level: 3 });
  Z.init(G.map, s);
  assert.equal(s.bazaar.rack.day, 11);
  assert.equal(Z.fresh(s).length, 2);
});

test('新到的看过就摘；后头再上的又是新到', () => {
  const s = begin(10, 3), [a, b] = Z.line(s);
  s.towns.snow.been = 1;
  const snow = TOWNS.find((id) => G.CLOTHES[id].need === 'snow');
  assert.deepEqual(Z.fresh(s).sort(), [a.id, snow].sort());
  Z.looked(s);
  assert.deepEqual(Z.fresh(s), []);
  s.day = b.day;
  assert.deepEqual(Z.fresh(s), [b.id]);
  Z.looked(s); Z.looked(s);
  assert.equal(s.bazaar.rack.seen.length, 3, '不重着记');
});

test('一天天睡过去：到日子自己上架，睡一夜不会漏', () => {
  const s = next(begin(10, 3), 11);
  assert.equal(s.day, 21);
  assert.deepEqual(LINE.filter((id) => !Z.onRack(s, id)), []);
  assert.equal(Z.soon(s), null);
});

// ---------- 存档 ----------

test('新开的一局：有同样的字段，还是空白档；存出去读回来也是', () => {
  const s = fresh(1);
  assert.deepEqual(s.bazaar.rack, { day: 0, seen: [], own: [], wear: '', him: '' });
  assert.equal(G.isBlank(s), true);
  assert.equal(G.isBlank(G.deserialize(G.serialize(s))), true);
});

test('老存档更新进来当天：去过的镇、当季的那几对都是新到', () => {
  const s = begin(36, 5), raw = JSON.parse(G.serialize(s));
  delete raw.bazaar.rack;
  raw.towns.sand.been = raw.towns.maple.been = 1;
  Object.assign(raw.bazaar.clothes, { indigo: 1, bride: 1 }); raw.bazaar.wear = 'bride';
  const back = G.deserialize(JSON.stringify(raw));
  G.Sim.init(back);
  assert.equal(back.bazaar.rack.day, 36);
  assert.equal(back.bazaar.wear, 'bride');
  const need = Z.fresh(back).map((id) => G.CLOTHES[id].need || kind(id)).sort();
  assert.deepEqual(need, ['maple', 'sand', G.Year.season(back)].sort());
  assert.ok(Z.soon(back).days <= Z.RULES.every);
});

test('存档里坏了的收拾干净：认不得的、重了的不要，日子不对的从今天数', () => {
  const back = (rack, more) => { const s = JSON.parse(G.serialize(begin(20, 3))); s.bazaar.rack = rack; Object.assign(s.bazaar, more); return G.deserialize(JSON.stringify(s)); };
  for (const bad of [null, 7, [], 'x', { day: 'a', seen: 'b', own: 3, wear: 4, him: null }, { day: 99 }, { day: -3 }, { day: 1.5 }]) {
    const s = back(bad);
    assert.deepEqual(s.bazaar.rack, { day: 0, seen: [], own: [], wear: '', him: '' }, JSON.stringify(bad));
    G.Sim.init(s);
    assert.equal(s.bazaar.rack.day, 20);
  }
  assert.deepEqual(back({ day: 4, seen: [LAST, 'nosuch', LAST, 'indigo', 5, '__proto__'] }).bazaar.rack.seen, [LAST]);
  assert.equal(back({}, { wear: 'nosuch' }).bazaar.wear, '', '身上那身没有了，换回平常那身');
  assert.equal(back({}, { wear: 'indigo' }).bazaar.wear, '', '柜子里没有的穿不上');
  assert.deepEqual(back({ own: ['nosuch', 'zhu', 'constructor'] }).zhou.own, {}, '不是新到的那几身，不往柜子里添');
});

test('存出去再读回来：两人穿着什么、有哪些，一样不变', () => {
  const s = begin(40, 5);
  s.tale.home = 24;
  for (const k of Object.keys(s.towns)) s.towns[k].been = 1;
  s.bazaar.rack.day = 24; s.coins = 1e6;
  for (const id of NEW) { assert.equal(Z.dress(s, id), 'ok', id); assert.equal(H.buy(s, his(id), 'mart'), 'ok', id); }
  s.coins = 5;
  for (const id of NEW) for (const him of [his(id), 'jinshi', '']) {
    s.zhou.own.jinshi = 1; Z.wear(s, id); s.zhou.wear = him;
    const was = JSON.stringify(s), back = G.deserialize(G.serialize(s));
    assert.equal(JSON.stringify(s), was, '存一下，手上这局不能变');
    assert.deepEqual([back.bazaar.clothes, back.bazaar.wear, back.zhou.own, back.zhou.wear], [s.bazaar.clothes, id, s.zhou.own, him]);
    assert.deepEqual(back.bazaar.rack, s.bazaar.rack);
  }
});

test('他还没回来时捎去的：老页面倒一遍，捎过的还是捎过，回话读没读过也不变', () => {
  const s = begin(18, 5), [a, b] = [his(NEW[0]), his(NEW[1])];
  Object.assign(s.zhou.own, { [a]: 1, [b]: 1, zhu: 1 });
  assert.equal(H.send(s, a), 'ok'); s.day++; assert.equal(H.send(s, b), 'ok'); H.read(s, a);
  const old = oldPage(G.serialize(s)), back = G.deserialize(JSON.stringify(old));
  assert.deepEqual([back.zhou.sent, back.zhou.read, back.zhou.wear], [{ [a]: 18, [b]: 19 }, { [a]: 1 }, b]);
  assert.deepEqual(back.bazaar.rack, s.bazaar.rack, '底子不留在手上');
  for (const bad of [3, [], { [a]: 7 }, { [a]: ['x', 1] }, { nosuch: [3, 1] }, { zhu: [3, 1] }]) {
    old.bazaar.rack.sent = bad;
    const { sent, read } = G.deserialize(JSON.stringify(old)).zhou;
    assert.deepEqual([sent, read], [{}, {}], JSON.stringify(bad));
  }
});

test('搬存档、留底：先拿快照再写成字，身上那身照样在；收拾两回跟收拾一回一样', () => {
  const s = begin(40, 5);
  s.tale.home = 24; s.bazaar.clothes[LAST] = 1; Z.wear(s, LAST);
  Object.assign(s.zhou.own, { [his(LAST)]: 1 }); H.put(s, his(LAST));
  assert.deepEqual(Z.pack(Z.pack(s)), Z.pack(s));
  const back = G.deserialize(G.serialize(G.Sim.snapshot()));
  assert.deepEqual([back.bazaar.wear, back.zhou.wear, back.bazaar.rack.wear], [LAST, his(LAST), '']);
  Z.wear(back, '');      // 脱了就是脱了，不会又冒出来
  assert.equal(G.deserialize(G.serialize(back)).bazaar.wear, '');
});

test('拿旧页面打开又存了一回，再回到新的：衣裳一身不少，穿着的也穿回来', () => {
  const s = begin(40, 5);
  s.tale.home = 24; s.bazaar.rack.day = 24;
  for (const k of Object.keys(s.towns)) s.towns[k].been = 1;
  for (const id of NEW) { Z.dress(s, id); H.buy(s, his(id), 'mart'); s.coins = 1e6; }
  const wearing = [s.bazaar.wear, s.zhou.wear], old = oldPage(G.serialize(s)), back = G.deserialize(JSON.stringify(old));
  for (const id of NEW) assert.ok(back.bazaar.clothes[id] && back.zhou.own[his(id)], id);
  assert.deepEqual([back.bazaar.wear, back.zhou.wear], wearing);
  old.bazaar.clothes.indigo = 1; old.bazaar.wear = 'indigo'; old.zhou.own.jinpao = 1; old.zhou.wear = 'jinpao';
  const chose = G.deserialize(JSON.stringify(old));
  assert.deepEqual([chose.bazaar.wear, chose.zhou.wear], ['indigo', 'jinpao'], '在旧页面里自己换过的，照她换的');
  assert.ok(NEW.every((id) => chose.bazaar.clothes[id] && chose.zhou.own[his(id)]));
});

test('一身新的都没有，存出去的跟从前一个样：旧页面认得', () => {
  const s = begin(20, 3);
  s.bazaar.clothes.indigo = 1; s.bazaar.wear = 'indigo';
  assert.equal(Z.pack(s), s);
});

// ---------- 穿上 ----------

test('身上穿着什么都不认得的，衣橱照样开得开', () => {
  const s = begin(20, 3);
  s.bazaar.wear = 'nosuch'; s.bazaar.clothes.nosuch = 1; s.bazaar.clothes.moon = 1;
  assert.doesNotThrow(() => G.Wear.best(s));
});

test('新衣裳客人看得见：不应景的日子也有话说；应景的日子两样都有', () => {
  const s = begin(20, 3);
  assert.equal(G.Wear.praise(s, 0), '');
  s.bazaar.clothes.gungun = 1; Z.wear(s, 'gungun');
  const all = Array.from({ length: 40 }, (_, i) => G.Wear.praise(s, i / 40));
  assert.ok(all.every(Boolean));
  for (const t of G.Wear.SAID.gungun.guests) assert.ok(all.includes(t), t);
});

test('她穿了新的，他傍晚回来头一句就说这个；一天一句，换一身再说', () => {
  const s = begin(40, 5);
  s.tale.home = 24; s.bazaar.rack.day = 24;
  const heard = (n) => Array.from({ length: n }, () => H.say(s));
  G.Tale.zhou = { actor: { x: 0, y: 0 } };
  s.clock = 18;
  Z.wear(s, '');
  assert.ok(!heard(6).some((t) => Object.values(L.SEE).includes(t)));
  s.bazaar.clothes[LAST] = s.bazaar.clothes.yinxing = 1;
  Z.wear(s, LAST);
  const six = heard(6);
  assert.equal(six[0], L.SEE[LAST]);
  assert.equal(H.see(s), '', '今天说过了');
  assert.equal(six.filter((t) => t === L.SEE[LAST]).length, 1);
  Z.wear(s, 'yinxing');
  assert.equal(H.say(s), L.SEE.yinxing);
  G.Tale.zhou = null;
});

test('穿成一对照旧多半成小费；给他搭一身，先挑跟她成对的', () => {
  const s = begin(40, 5);
  s.tale.home = 24;
  s.bazaar.clothes[LAST] = 1; Z.wear(s, LAST);
  Object.assign(s.zhou.own, { [his(LAST)]: 1, zhu: 1 });
  assert.equal(H.best(s).robe, his(LAST));
  assert.equal(H.dressUp(s), true);
  assert.equal(H.pair(s), his(LAST));
});

test('裁好了报一声，她的、他的各一回', () => {
  const s = begin(40, 5), log = record('bazaar:dress', 'zhou:buy');
  s.bazaar.rack.day = 24;
  Z.dress(s, LAST); H.buy(s, his(LAST), 'mart');
  assert.deepEqual(log.map((x) => [x.evt, x.p.id]), [['bazaar:dress', LAST], ['zhou:buy', his(LAST)]]);
});

// ---------- 画 ----------

const page = readFileSync(resolve(__dirname, '..', 'index.html'), 'utf8');
/** 假的浏览器：画布什么都答应，读像素给一片透明；够把小人那几份装起来。 */
function studio(more) {
  const pixels = (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), g = new Proxy({ getImageData: pixels, createImageData: (w, h) => pixels(0, 0, w, h) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
  const el = () => ({ width: 1, height: 1, style: {}, getContext: () => g, addEventListener() {}, toDataURL: () => 'data:,' });
  const box = { document: { createElement: el, addEventListener() {} }, console, performance, setTimeout, CanvasRenderingContext2D: class { drawImage() {} } };
  box.window = box;
  vm.createContext(box);
  const list = [...page.matchAll(/<script (?:type="late" )?src="(js\/[^"]+)"/g)].map((m) => m[1]).filter((f) => /^js\/(core|base|shop|village|places|story)/.test(f) || /^js\/art\/(palette|pixel|sprites|icons|decor|wear|zhouicons)\.js$/.test(f) || more.includes(f));
  for (const f of list) vm.runInContext(readFileSync(resolve(__dirname, '..', f), 'utf8'), box, { filename: f });
  return box.G;
}
const ART = 'js/art/cloth.js', DIRS = ['down', 'up', 'right'];
const looks = (g, s = g.newState()) => NEW.flatMap((id) => [[g.CLOTHES[id].name, g.Sprites.dressed(s, id), false], [g.HIS[his(id)].name, g.Sprites.him(s, [his(id), '', '']), true]]);

test('画还没到：照平常的剪裁先凑合着，不报错；到了就换上，存着的旧样子不留', () => {
  const g = studio([]), s = g.newState(), was = NEW.map((id) => g.Sprites.char(g.Sprites.dressed(s, id)));
  assert.deepEqual(Object.keys(g.Sprites.SUIT), []);
  for (const id of NEW) { for (const dir of ['down', 'up', 'right', 'left']) assert.equal(g.Sprites.char(g.Sprites.him(s, [his(id), '', '']))[dir].length, 3); assert.ok(g.Icons.has('suit_' + id) && g.Icons.has('zhou_' + his(id))); }
  assert.ok(page.includes(`<script type="late" src="${ART}"></script>`), '画晚一步到');
  const all = studio([ART]);
  assert.equal(Object.keys(all.Sprites.SUIT).length, 20);
  const box = vm.createContext(Object.assign({ G: g }, { console }));
  vm.runInContext(readFileSync(resolve(__dirname, '..', ART), 'utf8'), box);
  NEW.forEach((id, i) => assert.notEqual(g.Sprites.char(g.Sprites.dressed(s, id)), was[i], id));
});

test('二十身各有各的画：三面、三帧，一行十四格，用到的颜色都调了；走起来看得出在走', () => {
  const g = studio([ART]), S = g.Sprites, seen = new Set();
  for (const [name, look] of looks(g)) {
    const suit = S.SUIT[look.suit], pal = Object.assign(S.pal(look), suit && suit.pal);
    assert.ok(suit, name + ' 没有画');
    assert.ok(!seen.has(look.suit)); seen.add(look.suit);
    for (const dir of DIRS) {
      const set = suit[dir];
      assert.equal(set.length, 3, `${name} ${dir}`);
      for (const [top, ...rows] of set) {
        assert.ok(top >= 11 && top + rows.length === 22, `${name} ${dir} 从 ${top} 行起、${rows.length} 行，该到脚底`);
        for (const r of rows) { assert.equal(r.length, 14, `${name} ${dir}「${r}」`); for (const ch of r) assert.ok(ch === '.' || pal[ch], `${name} ${dir} 不认得的颜色 ${ch}`); }
      }
      assert.notDeepEqual(set[1], set[2], `${name} ${dir} 左右脚一个样`);
    }
    assert.notDeepEqual(suit.down[0], suit.up[0], name + ' 前后一个样');
  }
});

test('头上戴的：画得全，颜色认得；他的哪一顶都不带绿', () => {
  const g = studio([ART]), green = (hex) => { const [r, gg, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return gg > r + 12 && gg > b + 12; };
  for (const [name, look, him] of looks(g)) {
    if (!look.pin) continue;
    const pin = g.Pins[look.pin], pal = Object.assign(g.Sprites.pal(look), pin && pin.pal);
    assert.ok(pin, `${name} 的 ${look.pin}`);
    for (const dir of DIRS) for (const r of pin[dir].slice(1)) { assert.ok(r.length <= 14, `${name} ${r}`); for (const ch of r) assert.ok(ch === '.' || pal[ch], `${name} 不认得的颜色 ${ch}`); }
    if (him) for (const c of Object.values(pin.pal)) assert.ok(!green(c), `${name} 头上有绿的 ${c}`);
  }
  assert.ok(looks(g).filter(([, , him]) => him).every(([, look]) => !look.hatColor || !green(look.hatColor)));
});
