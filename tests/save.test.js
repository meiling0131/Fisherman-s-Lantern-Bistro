'use strict';
// 进度谁也盖不掉谁：几页共用一个浏览器，有新版的，也有还开着的旧版（2.4 和以前的，走开时拿手里的就写，不看别人存过没有）。
// 随便怎么切、怎么并排放、怎么关、怎么换，玩过的都找得回来；没人动过的那页，不会无故把她赶回标题页。设备满了、换上来一份坏的，也不把好的弄没。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');

const KEY = 'yuhuo-xiaoguan.save.v1', LAST = 'yuhuo-xiaoguan.last';
const code = ['base/carry.js', 'base/cloudsync.js', 'ui/save.js'].map((f) => new Function('globalThis', 'window', 'navigator', fs.readFileSync(join(__dirname, '../js', f), 'utf8')));
const rules = {};
code[0]({ G: rules }, {}, {});
/** 存着的一份。lv 替楼的级数站岗：文件里写老号（30），手里是新号（3），哪条路漏了换，底下几处当场就红。 */
const raw = (day, clock, did, more) => JSON.stringify(Object.assign({ v: 1, savedAt: day, day, clock, coins: 0, buildings: { restaurant: 5 }, lv: 30, did }, more));
const filed = (text) => { let s = null; try { s = JSON.parse(text); } catch (e) { /* 不是存档 */ } if (s && s.did) assert.equal(s.lv, 30, '文件里要写老号'); return s; };
const dids = (text) => { try { return JSON.parse(text).did; } catch (e) { return []; } };

/** 读一份出来，换成手里的样子；坏的读不出来。 */
const read = (text) => { const s = filed(text); return s && Array.isArray(s.did) ? Object.assign(s, { lv: 3 }) : null; };

/** 一个浏览器存着的东西。full：满了，留底写不进去，别的照常；room：一共放得下多少字；left：再写几回这一页就让系统收走了；deaf：往后第几下读会断一下。 */
function browser(text) {
  const m = new Map(text ? [[KEY, text]] : []);
  const box = {
    full: false, room: Infinity, left: Infinity, deaf: 0, pages: [],
    size: () => [...m.values()].join('').length,
    getItem: (k) => { if (box.deaf && !--box.deaf) throw new Error('没读着'); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (--box.left < 0) return; if ((box.full && /kept$/.test(k)) || box.size() - (m.get(k) || '').length + v.length > box.room) throw new Error('满了'); filed(v); m.set(k, String(v)); },
    removeItem: (k) => m.delete(k),
    has: (word) => [...m.values()].some((v) => v.includes(word)),
  };
  return box;
}
const main = (box) => { const s = JSON.parse(box.getItem(KEY)); return s && [s.day, s.clock]; };

/** 新版的一页：存档的代码是真的，游戏换成几行（做过的事记在 did 里）。hot 是网页更新以后接着玩的那份，mark 是跟着它带过来的凭据，从旧版更新来的没有。 */
function open(box, { hot, mark, claude } = {}) {
  const G = { SAVE_VERSION: 1, BUILD: 'new' }, hears = {};
  let title = true;
  const p = { G, ask: null, said: [], foot: '', told: 0 }, hear = (t) => { if (/更新以前/.test(t)) p.told++; };
  Object.assign(G, {
    bus: { on: (e, fn) => { hears[e] = fn; } },
    newState: () => JSON.parse(raw(1, 6, [], { savedAt: 0, lv: 3 })),
    isBlank: (s) => s.day === 1 && !s.did.length,
    serialize: (s) => { assert.equal(s.lv, 3, '手里的是新号'); return JSON.stringify(Object.assign({}, s, { lv: 30 })); },
    fmtTime: (h) => h + ' 点',
    deserialize: read,
    Sim: { paused: false, snapshot: () => Object.assign(structuredClone(G.state), { savedAt: ++open.now }) },
    Main: { begin: (s) => { assert.equal(s.lv, 3, '接到手里的是新号'); p.ask = p.panel = null; if (!s.bad) G.state = s; return !s.bad; } },
    Panels: { confirm: (o) => { p.ask = o; }, shut() {}, isOpen: () => !!(p.ask || p.panel), current: () => '', open: (id) => { p.panel = id; }, redraw() {} },
    UI: {
      toast: (t) => { p.said.push(t); hear(t); }, titleShown: () => title, showTitle: (has, said) => { title = true; p.foot = said || ''; hear(p.foot); },
      enter: () => { title = false; G.Save.now('start'); },
    },
  });
  const window = { get localStorage() { return box; }, claude };
  for (const run of code) run({ G }, window, {});
  const saved = hot ? null : G.Save.loadLocal();
  G.state = hot || saved || G.newState();
  title = !hot;
  G.Save.init(mark);
  const S = G.Save, answer = (what) => { const o = p.ask; p.ask = null; if (o[what]) o[what](); };
  return Object.assign(p, {
    S, hears, days: () => S.kept().map((k) => [k.why, G.Carry.card(k.raw) && G.Carry.card(k.raw).day]),
    title: () => title,
    start: () => { S.newer(); G.UI.enter(); },
    play: (id, hours = 1) => { G.state.did.push(id); G.state.clock += hours; },
    sleep: () => { Object.assign(G.state, { day: G.state.day + 1, clock: 6 }); hears['day:end'](); },
    hide: () => S.turn(true), show: () => { S.turn(false); S.update(0); },
    frame: () => S.update(0),
    /** 别的页面存了一份，浏览器来说一声；下一帧就看。 */
    look: () => { S.look(); S.update(0); },
    yes: () => answer('onYes'), no: () => answer('onNo'),
    pick: (word) => answer(p.ask.yes.includes(word) ? 'onYes' : 'onNo'),
    /** 网页更新了：照着手里的，换一页接着玩。 */
    renew: () => { const { state, mark: own } = S.hand(); return open(box, { hot: state && G.deserialize(JSON.stringify(state)), mark: own }); },
    restart: () => { if (S.wipe()) { G.Main.begin(G.newState()); if (title) G.UI.enter(); else S.now('reset'); } },
  });
}
open.now = 1000;

/** 旧版的一页：打开时读一份，走开就写，不问别的。 */
function old(box) {
  const p = { state: JSON.parse(box.getItem(KEY)) || JSON.parse(raw(1, 6, [])), going: false };
  const write = () => box.setItem(KEY, JSON.stringify(Object.assign(p.state, { savedAt: ++open.now })));
  return Object.assign(p, { start: () => { p.going = true; write(); }, play: (id, hours = 1) => { p.state.did.push(id); p.state.clock += hours; }, sleep: () => { Object.assign(p.state, { day: p.state.day + 1, clock: 6 }); write(); }, hide: () => { if (p.going) write(); }, show() {}, frame() {} });
}

// ---------- 旧版的页面盖上来 ----------
test('旧页面把老进度盖回来，新页面早关了：下回打开还是新的那份，盖上来的收进留底', () => {
  const box = browser(raw(36, 11, [1])), a = old(box);
  a.start();
  const b = open(box);
  b.start(); b.play(2); b.sleep(); b.play(3, 9); b.hide();
  a.play(4, 0); a.hide();
  assert.deepEqual(main(box), [36, 11]);
  const c = open(box);
  assert.deepEqual([c.G.state.day, c.G.state.clock, c.G.state.did], [37, 15, [1, 2, 3]]);
  assert.deepEqual(main(box), [37, 15], '存着的也换回来，再有旧页面来读，读到的是新的');
  assert.ok(c.days().some(([why, day]) => why === 'old' && day === 36));
  c.frame();
  assert.equal(c.ask, null, '差着日子的，一看就是老的，不用问');
  assert.deepEqual(c.said, []);
  assert.match(c.foot, /更新以前.*关掉/, '标题页上看不见提示条，写在底下');
});

test('一直在旧标签页里往下玩，过了几天才打开新的：在标题页上就问，绿的那个钮是玩得久的那份，随手一按也不会像退回去了', () => {
  const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
  a.start(); b.start(); b.play(2); b.sleep(); b.hide();
  for (let i = 0; i < 5; i++) a.sleep();
  a.play(3); a.hide();
  const c = open(box);
  c.frame();
  assert.deepEqual([c.title(), c.ask.yes, c.ask.no], [true, '用第 41 天的', '用第 37 天的']);
  assert.match(c.ask.text, /第 41 天[^]*第 37 天/);
  c.yes(); c.frame();
  assert.deepEqual([c.title(), c.ask, c.G.state.did, main(box)], [false, null, [1, 3], [41, 7]]);
  assert.ok(c.days().some(([why, day]) => why === 'swap' && day === 37), '没选的那份也收着');
});

test('屋里钟不走：在新页面忙了半天，翻一眼旧标签页回来，还是手里这份；两份都往下玩了，问她用哪份，只问一回', () => {
  const box = browser(raw(36, 11, [1])), a = old(box);
  a.start();
  const b = open(box);
  b.start();
  for (let i = 0; i < 6; i++) b.play('家具' + i, 0);
  for (let trip = 0; trip < 5; trip++) {
    b.hide();
    a.show(); a.state.clock += 0.4; a.hide();
    b.show();
    assert.deepEqual([b.title(), b.G.state.did.length], [false, 7], `第 ${trip + 1} 趟回来`);
    if (!trip) {
      assert.match(b.ask.text, /第 36 天[^]*第 36 天[^]*留底/);
      b.yes();
      b.frame();
    }
    assert.equal(b.ask, null, '同一天的只问一回');
    b.S.now('auto');
    assert.equal(dids(box.getItem(KEY)).length, 7);
  }
  assert.ok(b.days().some(([why]) => why === 'old'), '旧页面那份也收着');
});

test('旧标签页只翻了一眼，什么都没动：不问也不说；说过一回的，一模一样再盖上来也不再说', () => {
  const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
  a.start(); b.start(); b.play(2); b.hide();
  a.show(); a.hide(); b.show();
  assert.deepEqual([b.ask, b.said, b.G.state.did], [null, [], [1, 2]]);
  b.sleep();
  a.play(3); a.hide(); b.show();
  assert.deepEqual([b.ask, b.said.length], [null, 1]);
  a.hide(); b.show();
  assert.deepEqual([b.ask, b.said.length, b.G.state.day], [null, 1, 37]);
});

test('手上正开着面板：旧标签页的事等关了再问', () => {
  const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
  a.start(); b.start(); b.play(2); b.panel = 'summary';
  a.play(3); a.hide(); b.look();
  assert.equal(b.ask, null);
  b.panel = null; b.frame();
  assert.match(b.ask.text, /第 36 天/);
});

test('问的时候挑了旧标签页那份：换上它，手里的收进留底', () => {
  for (const at of ['玩着的时候', '重新打开']) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
    b.start(); b.play(2); b.hide();
    a.start(); a.play(3); a.sleep(); a.hide();
    const c = at === '重新打开' ? open(box) : b;
    if (at === '重新打开') c.frame(); else c.show();
    assert.match(c.ask.text, /第 37 天[^]*第 36 天/, at);
    assert.deepEqual(c.G.state.did, [1, 2], '没挑以前，还是新页面这份');
    c.pick('第 37 天');
    assert.deepEqual([c.title(), c.G.state.day, c.G.state.did, main(box)], [false, 37, [1, 3], [37, 6]], at);
    assert.ok(c.S.kept().some((k) => dids(k.raw).includes(2)));
  }
});

test('同一天的两份，写明各是几点的。就在旧标签页里刷新了一下，绿的是刚玩的那份；手上正玩着的，那边多玩出一个钟头才让它', () => {
  for (const [at, hours, yes, no, did] of [['刷新', 6, '用17 点 的', '用11 点 的', 3], ['刷新', 0, '用后存的', '用先存的', 3], ['玩着', 6, '用17 点 的', '用11 点 的', 3], ['玩着', 0.5, '用11 点 的', '用11.5 点 的', 2]]) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box), say = [at, hours].join(' ');
    a.start(); b.start(); if (at === '玩着') b.play(2, 0); b.hide();
    a.play(3, hours); a.hide();
    const c = at === '刷新' ? open(box) : b;
    if (at === '刷新') c.frame(); else c.show();
    assert.deepEqual([c.ask.yes, c.ask.no], [yes, no], say);
    assert.ok(c.ask.text.indexOf(`第 36 天 ${hours && did === 3 ? 17 : 11} 点 ·`) > 0, say + '：绿的那份写在头一行\n' + c.ask.text);
    assert.doesNotMatch(c.ask.text, /这边|那边/, '刷新过的，分不清哪边是哪边');
    c.yes();
    assert.equal(c.G.state.did.at(-1), did, say);
  }
});

test('问着话没答，页面就重来了：下回打开接着问，答过了才不再提', () => {
  for (const how of ['没答', '还没弹出来', '那边又原样盖了一回', '让别的框顶掉了', '网页更新了']) for (const day of [37, 36]) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box), say = how + ' ' + day;
    a.start(); b.start(); b.play(2); b.hide();
    a.play(3); a.sleep(); a.hide();
    if (how === '还没弹出来') b.panel = 'visit';
    b.show();
    assert.equal(!!b.ask, how !== '还没弹出来', say);
    if (how === '那边又原样盖了一回') a.hide();
    if (how === '让别的框顶掉了') { b.G.Panels.confirm({ title: '别的事' }); b.yes(); }
    const c = how === '让别的框顶掉了' ? b : how === '网页更新了' ? b.renew() : open(box);
    c.frame();
    assert.ok(c.ask, say + '：没再问');
    assert.match(c.ask.text, /第 37 天[^]*第 36 天/, say);
    c.pick(`第 ${day} 天`);
    assert.deepEqual(c.G.state.did, day === 37 ? [1, 3] : [1, 2], say);
    for (const d of [c, open(box)]) { d.frame(); assert.deepEqual([d.ask, d.G.state.day], [null, day], say + '：答过了又问'); }
    assert.ok([2, 3].every((id) => box.has(`${id}]`)), say);
  }
});

test('在一页上问着话没答，切到另一页去，那页也问；那页答过、又往下玩了，回来点还开着的老框，不会退回去', () => {
  for (const day of [37, 36]) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
    a.start(); b.start(); b.play(2); b.hide();
    a.play(3); a.sleep(); a.hide();
    const c = open(box);                                 // 旧标签页刷新了一下
    c.frame();
    assert.ok(c.ask);
    c.hide(); b.show();
    assert.ok(b.ask, '换一页就不问了');
    b.pick('第 37 天'); b.sleep(); b.play(4); b.hide();
    c.show(); c.pick(`第 ${day} 天`); c.frame();
    assert.deepEqual([c.title(), c.ask, c.G.state.did, main(box)], [true, null, [1, 3, 4], [38, 7]], `点了第 ${day} 天的`);
  }
});

test('问着话的工夫，旧标签页又往下玩了：挑它那份，接的是最新的，也不再多说一句', () => {
  for (const at of ['玩着的时候', '标题页']) for (const night of [false, true]) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box), say = [at, night].join(' ');
    a.start(); b.start(); b.play(2); b.hide();
    a.sleep(); a.hide();
    const c = at === '标题页' ? open(box) : b;
    c.show();
    assert.match(c.ask.text, /第 37 天 6 点/, say);
    c.hide(); a.play(3, 5); if (night) a.sleep(); a.hide(); c.show();
    c.pick('第 37 天');
    c.frame();
    assert.deepEqual([c.G.state.did, c.ask, c.told, main(box)], [[1, 3], null, 0, night ? [38, 6] : [37, 11]], say);
  }
});

test('两个旧标签页都往下玩了，都还没来得及说：问的是玩得久的那份，答一回就够', () => {
  const box = browser(raw(36, 11, [1])), far = old(box), near = old(box), b = open(box);
  b.start(); b.play(2); b.panel = 'visit';
  far.start(); far.play(3); far.sleep(); far.sleep(); far.hide(); b.look();
  near.start(); near.play(4); near.sleep(); near.hide(); b.look();
  b.panel = null; b.frame();
  assert.equal(b.ask.yes, '用第 38 天的');
  b.no(); b.frame(); b.hide();
  const c = open(box);
  c.frame();
  assert.deepEqual([b.ask, c.ask, c.G.state.did], [null, null, [1, 2]]);
  assert.deepEqual(c.days().filter(([why]) => why === 'old').map(([, day]) => day), [37, 38]);
});

test('挑了旧标签页那份，可是设备满了没换成：没动的还没动，腾出地方再打开，接着问', () => {
  const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
  a.start(); b.start(); b.play(2); b.hide();
  a.play(3); a.sleep(); a.hide(); b.show();
  box.room = box.size() + 20;                    // 再放一份放不下，改小一点还是行的
  b.pick('第 37 天');
  assert.match(b.ask.text, /留不下底/);
  b.no(); b.frame();
  assert.deepEqual([b.ask, b.G.state.did], [null, [1, 2]], '不追着问');
  box.room = Infinity;
  const c = open(box);
  c.frame(); c.pick('第 37 天');
  assert.deepEqual(c.G.state.did, [1, 3]);
});

test('乱按三千回：旧标签页里往下玩了的，没跟她说过，下回打开一定问', () => {
  let seed = 11;
  const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  for (let n = 0; n < 3000; n++) {
    const box = browser(raw(35, 12, [1])), a = old(box), did = [];
    let b = null, id = 1, heard = 0, told = 0;
    a.start();
    const busy = () => b && !b.title() && !b.ask && !b.panel, ops = {
      old: () => { if (b) b.hide(); a.play(++id, rnd(3)); if (!rnd(3)) a.sleep(); a.hide(); if (b) b.show(); },
      open: () => { if (b) b.hide(); b = open(box); b.frame(); told = b.told; if (told) heard = a.state.did.length; },
      start: () => { if (b && b.title() && !b.ask && !b.panel) b.start(); },
      play: () => { if (busy()) b.play(++id, rnd(3)); },
      sleep: () => { if (busy()) { b.sleep(); b.frame(); } },
      panel: () => { if (b && !b.ask) { b.panel = b.panel ? null : 'visit'; b.frame(); } },
      answer: () => { if (b && b.ask) { heard = a.state.did.length; if (rnd(2)) b.yes(); else b.no(); b.frame(); } },
    }, names = Object.keys(ops).concat('old', 'open', 'start');
    for (let i = 0; i < 14; i++) {
      const name = names[rnd(names.length)];
      did.push(name);
      ops[name]();
      if (b && b.told > told) { told = b.told; heard = a.state.did.length; }
    }
    if (b) b.hide();
    const c = open(box), far = a.state;
    c.frame();
    const mine = c.G.state, more = rules.Carry.more(far, mine);
    if (more > 0 && far.did.length > heard) assert.ok(c.ask && c.ask.text.includes(`第 ${far.day} 天`), did.join(' '));
  }
});

test('头一回打开新版，只看了一眼标题页：旧标签页拿更老的盖上来也认得出；旧标签页真往下玩了，就接着它，不用问', () => {
  const box = browser(raw(30, 11, [1])), far = old(box);
  box.setItem(KEY, raw(36, 11, [1, 2]));
  const near = old(box);
  open(box);
  far.start(); far.hide();
  const b = open(box);
  assert.deepEqual([b.G.state.day, main(box)], [36, [36, 11]]);
  near.start(); near.play(3); near.sleep(); near.hide();
  b.show();
  assert.deepEqual([b.title(), b.G.state.day, b.ask], [true, 37, null]);
  assert.deepEqual(open(box).G.state.did, [1, 2, 3]);
});

test('标题页上正开着「搬存档」：别的页面存了东西，不把它关掉；关了再换上新的', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.panel = 'carry';
  b.start(); b.sleep(); b.hide();
  a.show(); a.look();
  assert.deepEqual([a.G.state.day, a.panel], [36, 'carry']);
  a.panel = null; a.frame();
  assert.deepEqual([a.G.state.day, a.title()], [37, true]);
});

test('停在标题页的时候存着的被盖了：重新开始、搬一份进来，留底的都是手里玩得久的那份，盖上来的也在', () => {
  for (const how of ['重新开始', '搬一份进来', '换回留底的一份']) for (const at of ['标题页', '玩着的时候']) {
    const box = browser(raw(36, 11, [1])), a = old(box);
    a.start();
    const b = open(box);
    b.start(); b.sleep(); b.sleep(); b.play(2, 15); b.hide();
    const c = open(box);
    if (at !== '标题页') c.start();
    a.play(9, 10); a.hide();
    if (how === '重新开始') c.restart(); else if (how === '搬一份进来') c.S.swap(read(raw(12, 9, [7])), 'carry', '');
    else { const k = c.S.kept().find((q) => q.why === 'build'); c.S.swap(read(k.raw), 'back', '', k); }
    for (const did of [2, 9]) assert.ok(c.S.kept().some((k) => dids(k.raw).includes(did)), [how, at, did].join(' '));
    assert.deepEqual(main(box), how === '重新开始' ? [1, 6] : how === '搬一份进来' ? [12, 9] : [36, 11]);
  }
});

test('旧页面盖上来的，设备满了收不下：两份都不动，玩过的照样存；腾出地方再收', () => {
  const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
  a.start(); b.start(); b.play(2); b.hide();
  box.full = true;
  a.play(3, 0); a.hide(); b.show(); b.play(4);
  assert.equal(b.S.now('auto'), true);
  assert.deepEqual([dids(box.getItem(KEY)), dids(box.getItem(LAST))], [[1, 3], [1, 2, 4]]);
  b.restart();
  assert.match(b.ask.text, /留不下底/);
  b.no();
  assert.deepEqual(open(box).G.state.did, [1, 2, 4]);
  box.full = false;
  assert.equal(b.S.now('auto'), true);
  assert.deepEqual(dids(box.getItem(KEY)), [1, 2, 4]);
  assert.ok(b.S.kept().some((k) => k.why === 'old' && dids(k.raw).includes(3)));
});

test('留底里换得下手里的，可是放不下旧标签页那份：也先不重新开始、不换别的', () => {
  for (const how of ['重新开始', '搬一份进来']) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
    a.start(); b.start();
    for (const day of [10, 11, 12, 13]) b.S.swap(read(raw(day, 9, [day])), 'carry', '');
    a.play(3, 0); a.hide();
    box.room = box.size() + 20;
    if (how === '重新开始') b.restart(); else b.S.swap(read(raw(14, 9, [14])), 'carry', '');
    assert.match(b.ask.text, /留不下底/, how);
    assert.deepEqual([b.G.state.day, dids(box.getItem(KEY))], [13, [1, 3]], how);
  }
});

// ---------- 几个新版的页面 ----------
test('两个窗口并排开着：点了「继续游戏」的那页说了算，另一页当场回标题页，搁着不管也不再抢', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.start(); b.start(); a.look();
  assert.deepEqual([a.title(), b.title()], [true, false]);
  assert.match(a.foot, /另一个页面/);
  for (let i = 0; i < 60; i++) {
    b.play('屋里' + i, 0);
    if (i % 5 === 0) { b.S.now('auto'); a.look(); a.S.update(31); }
    assert.equal(b.title(), false);
  }
  b.hide();
  assert.equal(dids(box.getItem(KEY)).length, 61);
  // 又回那边点了继续：接着这边的往下玩，这边让。没收到消息的，自己存的时候也看得出来
  a.start(); a.play(5);
  assert.equal(a.G.state.did.length, 62);
  b.play('刚点了一下', 0); b.S.update(31); b.frame();
  assert.deepEqual([b.title(), a.title()], [true, false]);
  assert.ok(b.S.kept().some((k) => dids(k.raw).includes('刚点了一下')), '没存过的先留底');
});

test('停在标题页并排放着：那边过了一天，这边写的日子跟着换；同一天里存了又存，不去折腾', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.frame(); b.frame();
  b.start(); b.play(2); b.S.now('auto'); a.look();
  assert.deepEqual(a.G.state.did, [1]);
  b.sleep(); a.look();
  assert.deepEqual([a.title(), a.G.state.day, b.title()], [true, 37, false]);
});

test('别的页面只点了一下「继续游戏」，什么都没干：这边换上别的时候，不为它多占一个留底的位置', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  b.start();
  a.S.swap(read(raw(12, 9, [7])), 'carry', '');
  assert.deepEqual(a.days(), [['swap', 36], ['build', 36]]);
});

test('那页还没看见这边存的（两页隔着几毫秒），拿老的盖了上来：让的时候，这边存过的那份先留底；停在标题页的也一样', () => {
  for (const rest of [false, true]) {
    const box = browser(raw(35, 10, ['从前'])), a = open(box), b = open(box), real = box.getItem;
    a.start();
    const old = { [KEY]: real(KEY), [LAST]: real(LAST) };
    b.start(); b.play('在这边玩的', 2); assert.equal(b.S.now('auto'), true);
    const c = rest ? open(box) : b;                          // rest：又打开一页，停在标题页
    box.getItem = (k) => (k in old ? old[k] : real(k));      // a 眼里还是老样子
    assert.equal(a.S.now('auto'), true);
    box.getItem = real;
    assert.deepEqual(main(box), [35, 10]);
    c.show();
    assert.deepEqual([c.title(), c.G.state.clock], [true, 10]);
    assert.deepEqual(c.S.kept().filter((k) => k.why === 'tab').map((k) => dids(k.raw)), [['从前', '在这边玩的']]);
  }
});

test('停在标题页，别的页面里重新开始了：换下来的那份已经在留底里，不多占一格', () => {
  const box = browser(raw(35, 10, ['从前'])), a = open(box), b = open(box);
  a.start(); a.restart(); a.play('新的一局'); a.S.now('auto');
  const had = b.days();
  b.show();
  assert.deepEqual([b.G.state.day, b.days()], [1, had]);
});

test('让给别的页面以前，手里没存过的先留底：一走开就让，页面随后被收走也不要紧', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.start(); a.hide(); b.start(); b.sleep(); b.S.now('auto');
  a.play(5); a.hide();
  assert.ok(a.S.kept().some((k) => dids(k.raw).includes(5)));
  a.show();
  assert.deepEqual([a.title(), a.G.state.day], [true, 37]);
  // 在这边重新开始了，那边也认新的一局；换下来的都在留底里
  b.play(6); b.S.now('auto');
  a.restart(); a.play(7);
  assert.equal(a.S.now('auto'), true);
  b.show();
  assert.deepEqual([b.title(), b.G.state.did], [true, [7]]);
  assert.ok(b.S.kept().some((k) => dids(k.raw).includes(6)));
});

test('手里没存过的留不下底：先不让，也不去盖别人的，跟她说一声；腾出地方再让', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.start(); b.start(); b.play(2); b.hide();
  a.play(5);
  box.full = true;
  a.show();
  assert.deepEqual([a.title(), a.G.state.did], [false, [1, 5]]);
  assert.ok(a.said.some((t) => /没存上/.test(t)));
  assert.equal(a.S.now('auto'), false);
  assert.deepEqual(dids(box.getItem(KEY)), [1, 2]);
  box.full = false;
  a.show();
  assert.deepEqual([a.title(), a.G.state.did], [true, [1, 2]]);
  assert.ok(a.S.kept().some((k) => dids(k.raw).includes(5)));
});

test('换上来的一份开不了局：接着玩原来那份，存着的、留底里的都没动过', () => {
  const box = browser(raw(36, 11, [1])), a = open(box);
  a.start(); a.play(2);
  const kept = a.days();
  assert.equal(a.S.swap(read(raw(50, 9, [8], { bad: true })), 'carry', '接上了'), false);
  assert.deepEqual([a.G.state.day, a.G.state.did, a.title()], [36, [1, 2], false]);
  assert.deepEqual(a.days(), kept, '没换成，不多占一个位置');
  a.hide();
  assert.deepEqual(dids(box.getItem(KEY)), [1, 2]);
  assert.ok(!a.said.includes('接上了'));
});

test('别的页面那份开不了局：接着玩手里的，那份原样收着', () => {
  for (const at of ['标题页', '玩着的时候', '标题页上重新开始']) {
    const box = browser(raw(36, 11, [1])), a = open(box);
    if (at === '玩着的时候') a.start();
    for (const k of [LAST, KEY]) box.setItem(k, raw(50, 9, [8], { bad: true }) + '\n');
    a.show();
    if (at !== '玩着的时候') assert.equal(a.title(), true);
    if (at === '标题页') a.start();
    if (at === '标题页上重新开始') { a.restart(); assert.ok(a.S.kept().some((k) => dids(k.raw).join() === '1' && k.why === 'new')); continue; }
    assert.deepEqual([a.G.state.day, a.title(), a.days()[0]], [36, false, ['broken', 50]], at);
    a.S.now('auto');
    assert.deepEqual(dids(box.getItem(KEY)), [1], at);
  }
});

test('设备满了：读不出来的那份不盖掉，腾出地方先收好它', () => {
  const box = browser('{"v":1,"day":35,"只剩":"半截'), a = open(box);
  box.full = true;
  const b = open(box);
  box.setItem(KEY, '{"v":1,"day":35,"另外":"半截');
  const c = open(box);
  assert.ok(b && c.S.status.lost);
  assert.ok(c.S.kept().some((k) => k.raw.includes('另外')), '留底里看得见它，好存成文件');
  c.start();
  assert.ok(box.getItem(KEY).includes('另外'), '没收好就盖掉了');
  assert.ok(c.said.some((t) => /没存上/.test(t)));
  box.full = false;
  assert.equal(c.S.now('auto'), true);
  assert.ok(a && box.has('另外') && main(box)[0] === 1);
});

test('设备满了：换新版以前的那份，这回没留下，下回接着留；存档点没留住，说得出来', () => {
  const box = browser(raw(36, 11, [1]));
  box.full = true;
  const a = open(box);
  assert.deepEqual(a.days(), []);
  a.start(); a.sleep();
  assert.equal(a.S.status.night, false);
  assert.deepEqual(main(box), [37, 6], '存档点留不住，进度照样存');
  box.full = false;
  const b = open(box);
  assert.deepEqual(b.days(), [['build', 37]]);
  b.start(); b.sleep();
  assert.equal(b.S.status.night, true);
});

test('设备满了：重新开始停住以后，别的页面玩得久的那份也不会让这边盖掉', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.start(); a.hide(); b.start(); b.play(2); b.sleep(); b.hide();
  box.full = true;
  a.restart();
  assert.match(a.ask.text, /留不下底/);
  a.no(); a.S.now('auto'); a.frame();
  assert.deepEqual([main(box), a.G.state.day], [[37, 6], 37]);
});

test('设备一个字也多放不下了：眼下这份最要紧，另存的那一遍先让开', () => {
  const box = browser(raw(36, 11, [1])), a = open(box);
  a.start();
  box.room = box.size();
  for (let i = 0; i < 5; i++) {
    a.play('又玩了好一会儿' + i);
    assert.equal(a.S.now('auto'), true);
    assert.deepEqual(main(box), [36, 12 + i]);
  }
});

test('存到一半页面让系统收走了：下回打开是新的那份，不是上回存的，也不拿断在半路的去问她', () => {
  for (const left of [1, 2]) {
    const box = browser(raw(36, 6, [1])), a = open(box);
    a.start(); a.play('桌子', 0); a.S.now('auto'); a.play('家具', 0);
    box.left = left;
    a.S.now('auto');
    box.left = Infinity;
    const b = open(box);
    b.frame();
    assert.deepEqual([b.G.state.did, b.ask, b.days()], [[1, '桌子', '家具'], null, [['build', 36]]], `写完 ${left} 回`);
  }
});

test('设备满得一个字都写不进：存着的照样读得出来，不当成没玩过', () => {
  const box = browser(raw(36, 11, [1]));
  box.room = box.size();
  const a = open(box);
  assert.deepEqual([a.G.state.day, a.S.status.local], [36, 'ok']);
  // 头一回来，浏览器又干脆不让存：那才是存不住
  const none = browser('');
  none.room = 0;
  assert.equal(open(none).S.status.local, 'off');
});

test('网页更新以后接着玩：别的页面玩得更久，不拿手里的盖；没有别的页面，照常接着存', () => {
  const box = browser(raw(41, 20, [1, 2])), a = open(box, { hot: read(raw(36, 11, [1])) });
  a.S.now('auto'); a.frame();
  assert.deepEqual([main(box), a.G.state.day, a.title()], [[41, 20], 41, true]);
  // 别的页面重新开始了：那份再短，也不拿手里的盖掉
  const anew = browser(raw(3, 20, ['新的一局'])), c = open(anew, { hot: read(raw(36, 11, [1])) });
  c.S.now('auto'); c.frame();
  assert.deepEqual([main(anew), c.G.state.day, c.title()], [[3, 20], 3, true]);
  assert.ok(c.days().some(([, day]) => day === 36));
  // 交接的时候又走了几帧，存着的比手里的晚一眨眼，还是自己那份
  for (const clock of [11, 11.25]) {
    const own = browser(raw(36, clock, [1])), b = open(own, { hot: read(raw(36, 11.2, [1, 3])) });
    assert.equal(b.S.status.savedAt, 36);
    assert.equal(b.S.now('auto'), true);
    assert.deepEqual([main(own), b.title(), b.days()], [[36, 11.2], false, [['build', 36]]]);
  }
});

test('网页更新的那一刻，别的页面也存过：钟点一模一样（屋里钟不走），也认得出不是自己那份；是自己那份的，照常接着玩', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.start(); a.play('灶台', 0); a.S.now('auto');
  b.start(); b.play('屏风', 0); b.S.now('auto');
  const mine = b.renew(), other = a.renew();
  mine.play('花瓶', 0); mine.frame();
  assert.deepEqual([mine.title(), mine.S.now('auto'), dids(box.getItem(KEY))], [false, true, [1, '灶台', '屏风', '花瓶']]);
  other.frame();
  assert.deepEqual([other.title(), other.G.state.did], [true, [1, '灶台', '屏风', '花瓶']]);
  // 换下去的那一页，交出手里的以后、走的时候还会再存一回，早点晚点都有：那也是自己存的
  const next = mine.renew();
  mine.hide();
  next.frame();
  next.play('矮几', 0);
  assert.deepEqual([next.title(), next.S.now('auto')], [false, true]);
  mine.hide();
  next.show();
  assert.deepEqual([next.title(), next.S.now('auto'), dids(box.getItem(KEY))], [false, true, [1, '灶台', '屏风', '花瓶', '矮几']]);
});

test('读的时候断一下：没读着不等于没有，存着的、留底的，一样都不拿别的盖掉', () => {
  for (let n = 1; n < 40; n++) {
    const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
    a.start(); b.start(); b.play(2); b.sleep(); b.play(3); b.hide(); a.play('旧', 0); a.hide();
    box.deaf = n;
    const c = open(box);
    c.start(); c.frame();
    if (c.title()) c.start();
    c.play(4); c.sleep(); c.hide();
    box.deaf = 0;
    assert.deepEqual(dids(box.getItem(KEY)), [1, 2, 3, 4], `第 ${n} 下没读着，后来玩的也没存上`);
    const d = open(box), days = d.days().map(([why, day]) => why + day);
    assert.ok(box.has('"did":[1,2,3'), `第 ${n} 下没读着，玩过的那份就没了`);
    assert.deepEqual(['build36', 'night37', 'old36'].filter((k) => !days.includes(k)), [], `第 ${n} 下没读着，留底的就少了`);
  }
});

const wait = () => new Promise((r) => setImmediate(r));
/** 云端：doc 是存着的那份，claude 交给页面。 */
function sky(doc) {
  const cloud = { doc };
  const ref = { onSnapshot: (next) => { next({ exists: !!cloud.doc, data: () => cloud.doc, metadata: {} }); return () => {}; }, set: (d) => { cloud.doc = d; return Promise.resolve(); } };
  cloud.ref = ref;
  // Claude 的 set 只收一份内容，隔着一层传过去：多塞一个函数，整份都传不过去
  const strict = { onSnapshot: ref.onSnapshot, set: (...a) => (a.length === 1 ? ref.set(a[0]) : Promise.reject(Object.assign(new Error('传不过去'), { code: 'transform_error' }))) };
  cloud.claude = { use: (n) => Promise.resolve(n === 'user' ? { id: () => Promise.resolve('u') } : { doc: () => strict }) };
  return cloud;
}

test('云端那份开不了局：接着玩本机的，那份收进留底', async () => {
  const { claude } = sky({ v: 1, device: '别处', savedAt: 5, blob: raw(50, 9, [8], { bad: true }) });
  const box = browser(raw(36, 11, [1])), a = open(box, { claude });
  await wait();
  a.yes();
  assert.deepEqual([a.G.state.day, a.days().filter(([why]) => why === 'broken')], [36, [['broken', 50]]]);
  assert.ok(a.said.some((t) => /打不开/.test(t)) && !a.said.some((t) => /已读取/.test(t)));
});

test('在标题页登录：存着的当场就传上去，传到了才说同步好了；还没玩过的不传，也不在本机留一份空的', async () => {
  const cloud = sky(null), a = open(browser(raw(36, 11, [1])));
  assert.equal(a.S.synced(), false);
  a.S.connectCloud('u1', cloud.ref);
  assert.equal(a.S.synced(), false, '还在路上');
  await wait();
  assert.deepEqual([cloud.doc && cloud.doc.day, a.S.synced(), a.title()], [36, true, true]);
  a.S.disconnectCloud();
  assert.equal(a.S.synced(), false);
  const sky2 = sky(null), box = browser(), b = open(box);
  b.S.connectCloud('u1', sky2.ref);
  b.S.forceCloudSync();
  await wait();
  assert.deepEqual([sky2.doc, b.S.synced(), box.getItem(KEY)], [null, false, null]);
});

test('两台都有进度，选了留用本机：云里就换成本机这份，不来回问。那份没写着存的时间，也一样', async () => {
  for (const savedAt of [5, 0]) {
    const cloud = sky({ v: 1, device: '别处', savedAt, blob: raw(50, 9, [8]) }), a = open(browser(raw(36, 11, [1])));
    cloud.ref.set = async (body, may) => { if (!may(cloud.doc)) throw Object.assign(new Error('没见过'), { code: 'conflict', doc: cloud.doc }); cloud.doc = body; };
    a.S.connectCloud('u1', cloud.ref);
    await wait();
    a.no();
    await wait();
    assert.deepEqual([cloud.doc.day, a.ask, a.S.synced()], [36, null, true], `云端那份写着 ${savedAt}`);
  }
});

test('标题页上选了留用本机：传的是存着的那份，不是手里那份；再打开不会又问一遍', async () => {
  const cloud = sky({ v: 1, device: '别处', savedAt: 5, blob: raw(50, 9, [8]) }), box = browser(raw(36, 11, [1])), a = open(box);
  a.G.state.did = [1, 2];                                     // 手里的和存着的差了一点
  a.S.connectCloud('u1', cloud.ref);
  await wait();
  a.no();
  await wait();
  assert.deepEqual([cloud.doc.day, read(cloud.doc.blob).did], [36, [1]]);
  const b = open(box);
  b.S.connectCloud('u1', cloud.ref);
  await wait();
  assert.deepEqual([b.ask, b.S.synced(), cloud.doc.day], [null, true, 36]);
});

test('标题页上放着的一页还停在前天，别的页面玩到后头了：登录时传的是存着的最新那份', async () => {
  const cloud = sky(null), box = browser(raw(35, 11, [1])), a = open(box), b = open(box);
  b.start(); b.play(2); b.sleep();
  assert.equal(a.G.state.day, 35);
  a.S.connectCloud('u1', cloud.ref);
  await wait();
  assert.equal(cloud.doc.day, 36);
});

test('让给玩得久的那份以后，云端也写新的，不把老的传上去', async () => {
  const cloud = sky(null), { claude } = cloud;
  const box = browser(raw(36, 11, [1])), real = Date.now;
  let time = 1e12;
  Date.now = () => time;
  /** 过了十分钟，该传的都传上去。 */
  const pass = async (p) => { time += 600000; p.frame(); await wait(); };
  try {
    const a = open(box, { claude });
    await wait(); a.start(); a.play(2); a.S.now('auto'); await wait();
    a.play(3); a.hide();                            // 刚传过，这一份先压着，页面就到后台去了
    const b = open(box, { claude });
    await wait(); b.start(); b.sleep(); await pass(b); b.S.now('auto'); await pass(b);
    assert.equal(cloud.doc.day, 37);
    a.show(); await pass(a); await pass(a);
    assert.deepEqual([a.G.state.day, cloud.doc.day], [37, 37]);
  } finally { Date.now = real; }
});

test('乱按四千回：新页面随便开几个、并排放着，再加一个旧页面。做过的事没有一件凭空不见，最后点了继续的那页没人赶得走', () => {
  let seed = 7, id = 100;
  const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  const busy = (p) => !!p && !p.ask && (p.S ? !p.title() : p.going), names = [];
  /** 翻到 p 这一页；beside 是并排放着，原来那页还看得见。 */
  const front = (w, p, beside) => {
    if (!beside) for (const q of w.seen) if (q !== p) q.hide();
    w.seen = (beside ? w.seen : []).filter((q) => q !== p).concat(p);
    w.cur = p;
  };
  const add = (w, make, beside) => { if (w.pages.length < 3) { if (!beside) for (const q of w.seen) q.hide(); const p = make(w.box); w.pages.push(p); if (!beside) w.seen = []; front(w, p, beside); } };
  const drop = (w, p) => { w.pages.splice(w.pages.indexOf(p), 1); w.seen = w.seen.filter((q) => q !== p); if (w.cur === p) w.cur = w.seen[0] || null; if (w.own === p) w.own = null; };
  /** 这一页接过去了：新版的才算数，留不下底、没换成的不算。 */
  const owns = (w, p) => { if (p.S && !p.title() && !p.ask) w.own = p; };
  const ops = {
    open: (w) => add(w, open, false),
    split: (w) => add(w, open, true),
    old: (w) => { if (!w.pages.some((p) => !p.S)) add(w, old, rnd(2)); },
    go: (w) => { const p = w.pages[rnd(w.pages.length || 1)]; if (p && p !== w.cur) { const was = w.seen.includes(p); front(w, p, was); if (!was) p.show(); } },
    close: (w) => { if (w.cur) { w.cur.hide(); drop(w, w.cur); } },
    gone: (w) => { const p = w.pages[rnd(w.pages.length || 1)]; if (p && !w.seen.includes(p)) drop(w, p); },
    start: (w) => { if (w.cur && !w.cur.ask && !busy(w.cur)) { w.cur.start(); owns(w, w.cur); } },
    play: (w) => { if (busy(w.cur)) w.cur.play(++id, rnd(2)); },
    sleep: (w) => { if (busy(w.cur)) { w.cur.sleep(); w.cur.frame(); } },
    save: (w) => { const p = w.seen[rnd(w.seen.length || 1)]; if (busy(p)) { if (p.S) p.S.now('auto'); else p.hide(); p.frame(); } },
    told: (w) => { const p = w.seen[rnd(w.seen.length || 1)]; if (p && p.S) p.look(); },
    answer: (w) => { const p = w.cur, was = p && p.G && p.G.state; if (p && p.ask) { if (rnd(2)) p.yes(); else p.no(); if (p.G.state !== was) owns(w, p); } },
    renew: (w) => { const p = w.cur; if (p && p.S && busy(p)) { const q = p.renew(), swap = (x) => (x === p ? q : x); w.pages = w.pages.map(swap); w.seen = w.seen.map(swap); w.cur = q; w.own = swap(w.own); } },
    restart: (w) => { const p = w.cur; if (p && p.S && !p.ask && !p.G.isBlank(p.G.state)) { p.restart(); owns(w, p); } },
    carry: (w) => { const p = w.cur; if (p && p.S && !p.ask) { p.S.swap(read(raw(20, 9, [++id])), 'carry', ''); owns(w, p); } },
    back: (w) => { const p = w.cur, k = p && p.S && !p.ask && p.S.kept()[rnd(4)]; if (k) { p.S.swap(read(k.raw), 'back', '', k); owns(w, p); } },
  };
  names.push(...Object.keys(ops), 'play', 'start', 'go');
  /** 每件事现在在哪儿：main 存着的，hand 哪一页手里的，shelf 留底里的（在哪一组），full 哪几组满了。 */
  const where = (w) => {
    const main = new Set([KEY, LAST].flatMap((k) => dids(w.box.getItem(k)))), hand = new Set(), shelf = new Map(), size = {}, { OWN, KEEP } = rules.Carry;
    for (const p of w.pages) for (const d of (p.S ? p.G.state : p.state).did) hand.add(d);
    for (const k of JSON.parse(w.box.getItem('yuhuo-xiaoguan.kept') || '[]')) {
      const set = OWN[k.why] ? k.why : '别的';
      size[set] = (size[set] || 0) + 1;
      for (const d of dids(k.raw)) shelf.set(d, (shelf.get(d) || []).concat(set));
    }
    return { main, hand, shelf, busy: w.pages.filter((p) => p.S && !p.title()), full: (set) => size[set] >= (OWN[set] || KEEP) };
  };
  /** 这一步以后哪儿都找不着的。留底满了按规矩挤掉的不算（记在 out 里）；没满就少了，也是丢。 */
  const gone = (had, now, out) => {
    for (const [d, sets] of had.shelf) if (!now.shelf.has(d) && !now.main.has(d) && sets.some(now.full)) out.add(d);
    if (had.busy.filter((p) => p.title()).length > 1 && now.full('tab')) for (const d of had.hand) if (!now.shelf.has(d) && !now.main.has(d) && !now.hand.has(d)) out.add(d);      // 几页一起让的，前脚收进去、后脚就挤掉
    return [...new Set([...had.main, ...had.hand, ...had.shelf.keys()])].filter((d) => !now.main.has(d) && !now.hand.has(d) && !now.shelf.has(d) && !out.has(d));
  };
  for (let n = 0; n < 4000; n++) {
    const w = { box: browser(raw(35, 12, [1])), pages: [], seen: [], cur: null, own: null }, did = [], out = new Set();      // out：留底满了按规矩挤掉的，不算丢
    let had = where(w);
    for (let i = 0; i < 18; i++) {
      const name = names[rnd(names.length)], own = w.own, last = w.box.getItem(LAST);
      ops[name](w);
      did.push(name);
      const now = where(w);
      assert.deepEqual(gone(had, now, out), [], did.join(' '));
      if (own && own === w.own) assert.equal(own.title(), false, '没人接过去，却给赶回了标题页：' + did.join(' '));
      if (last && last.includes('\n') && w.box.getItem(LAST) !== last) assert.deepEqual(dids(w.box.getItem(LAST)), (w.own || own || w.cur).G.state.did, '不是最后玩的那页存的：' + did.join(' '));
      had = now;
    }
  }
});
