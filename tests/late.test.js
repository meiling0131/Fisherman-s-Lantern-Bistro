'use strict';
// 外镇的画晚到：标题出来以后才下载，路上断了也不碍着村里过日子。一处的画是 js/art/<代号>*.js 和 js/ui/<代号>*.js；
// js/art/<代号>icons.js 不算，那是在自家村子里也看得见的（小图标、家具、那边来的人），跟着头一批来。
// 自家村子里盖起来才用得上的（tests/helpers.js 的 LATER）也晚到，规矩一样。登记过的每一处都查，连 tests/sample 里那份样子也照它该在的位置排进来一起查。添一处新地方不用改这一份。
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { gzipSync } = require('node:zlib');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { LATER } = require('./helpers');

const read = (f) => readFileSync(resolve(__dirname, '..', f), 'utf8');
const files = [...read('index.html').matchAll(/<script (?:type="late" )?src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== 'js/main.js');
for (const [after, f] of [['js/places/snow.js', 'js/places/demo.js'], [files.filter((f) => f.startsWith('js/story/') && !LATER.some((re) => re.test(f))).pop(), 'js/story/demolore.js'], ['js/art/snowicons.js', 'js/art/demoicons.js'], [files[files.length - 1], 'js/art/demo.js']]) files.splice(files.indexOf(after) + 1, 0, 'tests/sample/' + f);

/** 假的浏览器：画布什么都答应，读像素给一片透明；元素什么都有。 */
function browser() {
  const pixels = (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), shade = () => ({ addColorStop() {} });
  const g = new Proxy({ getImageData: pixels, createImageData: (w, h) => pixels(0, 0, w, h), createRadialGradient: shade, createLinearGradient: shade, measureText: () => ({ width: 9 }) }, { get: (t, k) => (k in t ? t[k] : () => {}), set: () => true });
  const el = () => ({ width: 1, height: 1, style: { setProperty() {} }, dataset: {}, children: [], get content() { return { firstElementChild: el() }; }, matches: () => false, closest: () => null, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getContext: () => g, addEventListener() {}, appendChild() {}, append() {}, before() {}, setAttribute() {}, remove() {}, toDataURL: () => 'data:,', querySelector: () => el(), querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, width: 1180, height: 710 }), get parentElement() { return el(); } });
  const doc = { createElement: el, getElementById: el, querySelector: el, querySelectorAll: () => [], addEventListener() {}, body: el(), head: el(), documentElement: el() };
  const box = { document: doc, console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, requestAnimationFrame: () => 0, performance, navigator: { userAgent: '' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, location: { href: '', search: '', hash: '' }, CanvasRenderingContext2D: class { drawImage() {} }, ImageData: class {}, devicePixelRatio: 1, innerWidth: 1180, innerHeight: 710 };
  box.window = box;
  return vm.createContext(box);
}
const run = (box, list) => { for (const f of list) vm.runInContext(read(f), box, { filename: f }); return box.G; };
/** 先不带外镇的画，把别的都装起来。 */
const { TOWNS, Town: { IDS: ids } } = run(browser(), files.filter((f) => /\bjs\/(core|base|shop|village|places|story)/.test(f)));
const own = (id) => files.filter((f) => new RegExp(`\\bjs/(art|ui)/${id}\\w*\\.js$`).test(f) && !f.endsWith(`/${id}icons.js`)), home = files.filter((f) => LATER.some((re) => re.test(f))), late = new Set(ids.flatMap(own).concat(home));
const early = files.filter((f) => !late.has(f));

function begin(G) {
  const s = G.newState();
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 3, storage: 3, road: 3 });
  s.day = 12; s.tale.from = 1; s.side.free = 1; s.coins = 5000; s.clock = 12;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}
/** 这张地图上样样东西都画一遍；返回画不出来的。 */
function lacking(G, s) {
  const bad = new Set(), env = { state: s, time: 1, frame: 0, look: G.Town.at ? G.TownArt.look(G.Town.at, s) : '' };
  for (const o of G.map.objects) if (!G.Objects.sprite(o, env)) bad.add(o.kind);
  return [...bad];
}

/** 一幕故事，一句一句画过去。 */
function play(G, s, id) {
  const canvas = G.Px.make(200, 150), v = { id, s, mem: {}, stops: [] };
  for (const l of G.Story.scene(id, s)) {
    if (l.pic !== v.pic) Object.assign(v, { pic: l.pic, t: 0, i: -1, mem: {} });
    Object.assign(v, { i: v.i + 1, lt: 0, dt: 0.1, l, who: l.who });
    for (const name of l.show || []) v.mem[name] = v.t;
    for (let k = 0; k < 3; k++) { v.t += 0.9; v.lt += 0.9; G.Scenery.draw(canvas.getContext('2d'), 200, 150, v); }
  }
}

test('每一处都有自己的画，都排在别的文件后头，只有 main.js 比它们晚', () => {
  for (const id of ids) assert.ok(own(id).some((f) => f.endsWith(`js/art/${id}.js`)), id);
  assert.deepEqual(files.slice(files.length - late.size), files.filter((f) => late.has(f)));
});

test('外镇的画一份也没到：别的文件都装得进来，村里样样画得出来，那边来的客人、小图标、家具也都有', () => {
  const G = run(browser(), early), s = begin(G), all = run(browser(), files);
  assert.ok(G.UI && G.Panels && G.Render && G.OutingUI);
  assert.deepEqual(lacking(G, s), lacking(all, begin(all)));
  for (const it of [...Object.keys(G.ITEMS), ...Object.keys(G.RECIPES)]) assert.ok(G.Icons.has(it), it);
  for (const id of ids) {
    const { curios, gift, talks, swap } = G.TOWNS[id].out;
    for (const it of Object.keys(curios)) assert.ok(G.Icons.has(it), it);
    for (const it of [gift, ...talks.concat(swap ? swap.offers : []).flatMap((q) => Object.keys(q.give || {}))]) if (G.FURNITURE[it]) assert.ok(G.Icons.has('fu_' + it), it);
    for (let seed = -20; seed < 60; seed++) assert.ok(G.Sprites.char(G.TownArt.stranger(id, seed)));
    assert.equal(G.TownArt.ready(id), false);
    assert.ok(G.RideArt.card(id), '驿站里先挂一张空的');
  }
  for (const step of G.Side.ARCS.flatMap((a) => a.steps)) if (!G.TOWNS[step.place] && !step.site && !step.box) play(G, s, step.id);      // 在自家村子里放的那几幕
});

for (const id of ids) {
  test(`${TOWNS[id].name}的画自己一份就够：不等别处的，补装上去进镇样样画得出来`, () => {
    const G = run(browser(), early.concat(own(id))), s = begin(G);
    assert.equal(G.TownArt.ready(id), true);
    s.towns[id].open = Object.fromEntries(Object.keys(G.TOWNS[id].out.areas).map((a) => [a, 1]));
    s.towns[id].been = 1;                                                            // 要故事放行的，当去过一回
    assert.equal(G.Town.go(id), true, G.Town.why(s, id));
    assert.deepEqual(lacking(G, s), []);
    const art = G.TownArt.of(id);
    assert.ok(art.gallery().length >= Object.keys(art.sprites).length, '图鉴里把画了的样子都摆上');
    assert.ok(G.RideArt.card(id) && G.TownArt.backdrop(G.map, 0, 0, 160, 160));
    const steed = G.map.objects.find((o) => o.act === 'mount');
    if (steed) assert.equal(G.Objects.sprite(steed, { state: s, time: 1, frame: 0, look: '', who: { x: steed.x * 16 + 8, y: steed.y * 16 + 16 } }).alpha, undefined, '人走到跟前，脚力不变淡：那是给搭在头顶上的葡萄架的');
  });
  test(`${TOWNS[id].name}：白天、傍晚、夜里都画得出一帧；炊烟、极光、明信片这些可有可无的，不写也一样`, () => {
    const G = run(Object.assign(browser(), { setTimeout: () => 0 }), files), s = begin(G), art = G.TownArt.of(id);
    s.towns[id].been = 1; G.Town.go(id);
    G.Trip.init(); G.OutingView.init(); G.Render.init();
    const frames = () => { for (const clock of [12, 18.6, 21]) { s.clock = clock; G.Render.draw(0.05); } for (const back of [false, true]) G.RideArt.draw(G.Px.make(240, 150).getContext('2d'), 240, 150, { t: 2, s, l: { to: id, back } }); };
    frames();
    if (art.seasons) for (const term of ['大雪', '清明', '小暑', '霜降']) { Object.assign(s, { day: G.Year.TERMS.indexOf(term) + 1 }); s.daily.weather = '小雨'; assert.deepEqual(lacking(G, s), []); frames(); assert.ok(G.RideArt.card(id)); }
    for (const k of ['smoke', 'over', 'night', 'air', 'white', 'song', 'sounds', 'cards', 'out']) delete art[k];
    delete art.ride.weather;
    frames();
  });
  test(`${TOWNS[id].name}那份跟着头一批来的，压好了不过 6KB`, () => {
    const f = files.find((q) => q.endsWith(`js/art/${id}icons.js`)), code = read(f).split('\n').filter((l) => !/^\s*\/\//.test(l)).map((l) => l.trim()).join('\n');
    const size = gzipSync(code, { level: 9 }).length;
    assert.ok(size <= 6144, `${f} 压好了还有 ${size} 字节`);
  });
}

test('自家村里晚到的几份没到：盖好了的照样开得了局、过得了夜；到了当场补上', () => {
  const box = browser(), G = run(box, early), s = begin(G);
  s.buildings.bath = 5; Object.assign(s.bath, { name: '听雪汤', day: 3 });
  for (let n = 0; n < 2; n++) {
    G.Sim.init(s); s.clock = 14.5;
    for (let t = 0; t < 3; t += 0.05) G.Sim.update(0.05);
    G.Sim.sleep(); G.Sim.nextDay();
    G.Map.refresh(G.map, s);
    for (const o of G.map.objects) G.Objects.sprite(o, { state: s, time: 1, frame: 0, look: '' });      // 画不出来就先不画，不报错
  }
  assert.equal(G.Bath.tubs.length, 0);
  run(box, home);
  assert.equal(G.Bath.tubs.length, 4);
  s.clock = 14.5;
  for (let t = 0; t < 3; t += 0.05) G.Sim.update(0.05);
  assert.ok(!lacking(G, s).includes('bath'));
});

test('敲着锣重开页面，那群人的规则还没下到：照样做生意；到了当场接上，不再收钱', () => {
  const box = browser(), G = run(box, early), s = begin(G);
  Object.assign(s.hawk, { last: s.day, n: 1, fee: 6000, size: 24, came: 6, left: 20, sold: 4, coins: 800, t: 20 });
  G.Sim.init(s); s.clock = 12;
  G.Restaurant.setOpen(s, true);
  for (let t = 0; t < 3; t += 0.05) G.Sim.update(0.05);
  assert.deepEqual([s.hawk.left, G.Hawk.on()], [20, false]);
  const was = s.coins;
  run(box, home);
  G.Sim.update(0.05);
  assert.deepEqual([s.hawk.left, G.Hawk.on(), s.hawk.n], [20, true, 1]);
  assert.ok(s.coins >= was);
});

test('石桥底下过长船：船头刚伸进去、船尾还没出来，都压在桥底下，不盖住桥面', () => {
  const G = run(browser(), files), s = begin(G), env = { state: s, time: 1, frame: 0, look: '' };
  let crossed = 0;
  for (const id of ids) {
    s.towns[id].been = 1; s.clock = 12;
    if (!G.Town.go(id)) continue;
    const m = G.map, i = m.deck.indexOf(G.TownMap.ARCH), long = (o) => G.Objects.sprite(o, env).c.height;
    const boat = m.objects.filter((o) => o.goes === 'water').sort((a, b) => long(b) - long(a))[0];
    if (i >= 0 && boat) {
      const x = i % m.w, top = Math.floor(i / m.w); let end = top; while (m.deck[end * m.w + x] === G.TownMap.ARCH) end++;
      const h = long(boat); boat.x = x + 1; crossed++;
      for (let foot = top * 16 - 20; foot < end * 16 + h + 20; foot += 3) {
        boat.y = foot / 16 - boat.h;
        const { sort } = G.Objects.sprite(boat, env), under = foot - 1 >= top * 16 && foot - h + 15 < end * 16;
        assert.equal(sort < 0, under, `${id}：船底在 ${foot}，船长 ${h}，桥在 ${top * 16}–${end * 16}`);
      }
    }
    G.Town.back();
  }
  assert.ok(crossed || !ids.some((id) => G.TOWNS[id].map.rows.join('').includes('b')));
});

test('一处的画分几份下：末一份没到，就还不算到', () => {
  const G = run(browser(), files);
  G.LATE = ['js/ui/sand.js', 'js/art/snow.js'];                  // 排着队还没到的，见 index.html 里的 later
  assert.deepEqual(ids.map(G.TownArt.ready), ids.map((id) => id !== 'sand' && id !== 'snow'));
  G.LATE.shift();
  assert.equal(G.TownArt.ready('sand'), true);
});

test('图标的名字撞上已有的，当场报错：悄悄盖掉的话，别处那个就跟着变了样', () => {
  const G = run(browser(), files);
  for (const add of [() => G.Icons.define('boat', () => {}), () => G.Icons.fish('carp', {}), () => G.Scenery.add({ counter: () => {} })]) assert.throws(add, /撞上/);
});

test('外镇自己的声写在它的画里：规则喊一声 town:sound 就响，到了那儿也响它；回了村、没写过的名字都不出声', () => {
  const box = browser(), param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }), node = () => ({ gain: param(), frequency: param(), Q: param(), connect() {} });
  let rung = 0, now = 0;
  box.AudioContext = class { constructor() { this.state = 'running'; this.sampleRate = 10; } get currentTime() { return (now += 1); } createGain() { return node(); } createOscillator() { return Object.assign(node(), { start: () => { rung++; }, stop() {} }); }
    createBuffer() { return { getChannelData: () => [] }; } createBufferSource() { return Object.assign(node(), { start() {}, stop() {} }); } createBiquadFilter() { return node(); } };
  const G = run(box, files), s = begin(G), ring = (name) => { const was = rung; G.bus.emit('town:sound', { name }); return rung - was; };
  G.Audio.init(); G.Audio.unlock();
  assert.equal(ring('quack'), 0, '人在村里');
  s.towns.demo.been = 1; G.Town.go('demo');
  assert.deepEqual([ring('quack'), ring('nothing')], [1, 0]);
  assert.ok(ring('gong') > 0, '公用的也叫得响');
  assert.equal(ring(G.TownArt.of('demo').song), 5);
  for (const who of ['撑船的阿苏', G.Story.HER]) { const was = rung; G.bus.emit('scene:line', { who }); assert.ok(rung > was, `${who} 说话没声`); }
});

test('有四季的地方：地面、远景、树跟着节气换样子，下雨下雪也跟着村里；没写四季的照旧', () => {
  const G = run(browser(), files), s = begin(G), A = G.TownArt, was = A.of('demo').ground, asked = [];
  const day = (term) => { s.day = G.Year.TERMS.indexOf(term) + 1; };
  day('大雪'); assert.deepEqual([A.look('demo', s), A.look('sand', s)], ['snow', '']);
  A.add('demo', { seasons: true, ground: Object.assign({}, was, { looks: { snow: { deep: ['#111111', '#222222', '#333333'] } }, parts: [{ at: [0, 0, 4, 4], tuft: '#444444', looks: { snow: { tuft: '#555555' } } }] }) });
  day('小暑'); assert.equal(A.look('demo', s), 'summer');
  assert.deepEqual([A.ground('demo', 'snow').deep[0], A.ground('demo', 'summer').deep, A.ground('demo', 'snow').parts[0].tuft, A.ground('demo', '').parts[0].tuft], ['#111111', was.deep, '#555555', '#444444']);
  assert.equal(A.ground('demo', 'snow').looks, undefined);
  day('大雪'); const white = G.OutingArt.of('demo').lane; day('小暑'); assert.notDeepEqual(white, G.OutingArt.of('demo').lane, '坡也换颜色');
  const me = A.of('demo');
  for (const k of ['horizon', 'rim', 'land']) { const fn = me[k]; me[k] = (...a) => { asked.push(k + ':' + a[a.length - 1]); return fn(...a); }; }
  const sky = me.ride.sky; me.ride.sky = (...a) => { asked.push('ride:' + a[2]); return sky(...a); };
  s.towns.demo.been = 1; s.clock = 12; day('大雪'); s.daily.weather = '小雨'; G.Town.go('demo');
  G.Render.init(); G.Render.draw(0.05); G.RideArt.card('demo'); G.RideArt.draw(G.Px.make(240, 150).getContext('2d'), 240, 150, { t: 2, s, l: { to: 'demo' } });
  assert.deepEqual([...new Set(asked)].sort(), ['horizon:snow', 'land:snow', 'ride:snow', 'rim:snow']);
  assert.deepEqual([A.sky('demo', s), A.sky('snow', s), A.sky('sand', s)], ['飘雪', '飘雪', '']);
  day('小暑'); s.daily.weather = '小雨';
  assert.equal(A.sky('demo', s), '小雨');
});

test('坡上的亮片能换个样子画：没写的，还是圆圆的一颗', () => {
  const G = run(browser(), files), A = G.OutingArt, boat = () => null; begin(G);
  assert.equal(A.of('sand').gem, A.gem);
  G.TownArt.add('demo', { out: Object.assign({}, G.TownArt.of('demo').out, { gem: boat }) });
  assert.equal(A.of('demo').gem, boat);
});

test('晚到的一份一份来：每到一份，全盖满的村子都照常过日子、照常画，不用等到齐', () => {
  const box = Object.assign(browser(), { setTimeout: () => 0 }), G = run(box, early), s = begin(G);
  for (const id of G.BUILDING_IDS) s.buildings[id] = G.buildingDef(id).max;
  Object.assign(s, { coins: 1e6 }); s.gate.free = 1;
  Object.assign(s.bath, { day: 3, name: '听雪汤' }); s.bath.met.po = 3; s.farm.at = 1;
  G.Residents.sync(s);
  s.residents.forEach((r, i) => { const job = i < 2 ? 'bather' : G.Residents.openings(s)[0]; if (job) G.Residents.assign(s, r.id, job); });      // 岗位比人多，汤倌先占两位
  s.clock = 14.2;
  G.Sim.init(s);
  if (G.Home.inside) G.Home.leave();
  G.Trip.init(); G.OutingView.init(); G.Render.init(); G.UI.basket = () => ({ x: 0, y: 0 });      // 抓着的鱼往哪儿飞
  const SPOTS = [[4, 17], [41, 29], [33, 5], [24, 22]];      // 温泉馆门口、码头、地里、小馆门口
  const live = (f) => {
    try {
      for (let i = 0; i < 80; i++) { s.clock = Math.min(s.clock, 16); G.Sim.update(1 / 30); }
      for (const [x, y] of SPOTS) { G.Actor.place(G.player, x, y); G.Render.draw(0.05); }
      G.Home.enter(); G.Sim.update(1 / 30); G.Render.draw(0.05); G.Home.leave();
      G.Sim.sleep(); G.Sim.nextDay(); if (G.Home.inside) G.Home.leave(); s.clock = 14.2;      // 正下着，她睡了一觉
    } catch (e) { assert.fail(`到了 ${f} 的时候：${e.stack}`); }
  };
  live('头一批');
  for (const f of home) { run(box, [f]); live(f); }
});
