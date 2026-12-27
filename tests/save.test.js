'use strict';
// 进度谁也盖不掉谁：几页共用一个浏览器，有新版的，也有还开着的旧版（2.4 和以前的，走开时拿手里的就写，不看别人存过没有）。
// 随便怎么切、怎么关、怎么换，玩过的都找得回来；设备满了、换上来一份坏的，也不把好的弄没。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');

const KEY = 'yuhuo-xiaoguan.save.v1';
const code = ['base/carry.js', 'base/cloudsync.js', 'ui/save.js'].map((f) => new Function('globalThis', 'window', 'navigator', fs.readFileSync(join(__dirname, '../js', f), 'utf8')));
const raw = (day, clock, did, more) => JSON.stringify(Object.assign({ v: 1, savedAt: day, day, clock, coins: 0, buildings: { restaurant: 5 }, did }, more));
const dids = (text) => { try { return JSON.parse(text).did; } catch (e) { return []; } };

/** 一个浏览器存着的东西。full：满了，留底写不进去，别的照常；room：一共放得下多少字；left：再写几回这一页就让系统收走了。 */
function browser(text) {
  const m = new Map(text ? [[KEY, text]] : []);
  const box = {
    full: false, room: Infinity, left: Infinity,
    size: () => [...m.values()].join('').length,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (--box.left < 0) return; if ((box.full && /kept$/.test(k)) || box.size() - (m.get(k) || '').length + v.length > box.room) throw new Error('满了'); m.set(k, String(v)); },
    removeItem: (k) => m.delete(k),
    has: (word) => [...m.values()].some((v) => v.includes(word)),
  };
  return box;
}
const main = (box) => { const s = JSON.parse(box.getItem(KEY)); return s && [s.day, s.clock]; };

/** 新版的一页：存档的代码是真的，游戏换成几行（做过的事记在 did 里）。hot 是网页更新以后接着玩的那份。 */
function open(box, { hot, claude } = {}) {
  const G = { SAVE_VERSION: 1, BUILD: 'new' }, hears = {};
  let title = true;
  const p = { G, ask: null, said: [] };
  Object.assign(G, {
    bus: { on: (e, fn) => { hears[e] = fn; } },
    newState: () => JSON.parse(raw(1, 6, [], { savedAt: 0 })),
    isBlank: (s) => s.day === 1 && !s.did.length,
    serialize: (s) => JSON.stringify(s),
    deserialize: (t) => { try { const s = JSON.parse(t); return Array.isArray(s.did) ? s : null; } catch (e) { return null; } },
    Sim: { paused: false, snapshot: () => Object.assign(JSON.parse(JSON.stringify(G.state)), { savedAt: ++open.now }) },
    Main: { begin: (s) => { if (!s.bad) G.state = s; return !s.bad; } },
    Panels: { confirm: (o) => { p.ask = o; }, shut() {}, isOpen: () => false, current: () => '', open: (id) => { p.panel = id; }, redraw() {} },
    UI: {
      toast: (t) => p.said.push(t), titleShown: () => title, showTitle: () => { title = true; },
      enter: () => { title = false; G.Save.now('start'); },
    },
  });
  const window = { get localStorage() { return box; }, claude };
  for (const run of code) run({ G }, window, {});
  const saved = hot ? null : G.Save.loadLocal();
  G.state = hot || saved || G.newState();
  title = !hot;
  G.Save.init();
  const S = G.Save;
  return Object.assign(p, {
    S, hears, days: () => S.kept().map((k) => [k.why, G.Carry.card(k.raw) && G.Carry.card(k.raw).day]),
    title: () => title,
    start: () => { S.newer(); G.UI.enter(); },
    play: (id, hours = 1) => { G.state.did.push(id); G.state.clock += hours; },
    sleep: () => { Object.assign(G.state, { day: G.state.day + 1, clock: 6 }); hears['day:end'](); },
    hide: () => S.turn(true), show: () => { S.turn(false); S.update(0); },
    frame: () => S.update(0),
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

test('旧页面把老进度盖回来，新页面早关了：下回打开还是玩得久的那份，盖上来的收进留底', () => {
  const box = browser(raw(36, 11, [1])), a = old(box);
  a.start();
  const b = open(box);
  b.start(); b.play(2); b.sleep(); b.play(3, 9); b.hide();
  a.hide();
  assert.deepEqual(main(box), [36, 11]);
  const c = open(box);
  assert.deepEqual([c.G.state.day, c.G.state.clock, c.G.state.did], [37, 15, [1, 2, 3]]);
  assert.deepEqual(main(box), [37, 15], '存着的也换回来，再有旧页面来读，读到的是新的');
  assert.ok(c.days().some(([why, day]) => why === 'tab' && day === 36));
});

test('旧页面接着玩，玩得更久：认它的，新页面那份收进留底', () => {
  const box = browser(raw(36, 11, [1])), a = old(box), b = open(box);
  b.start(); b.play(2); b.hide();
  a.start(); a.play(3); a.sleep(); a.hide();
  const c = open(box);
  assert.deepEqual([c.G.state.day, c.G.state.did], [37, [1, 3]]);
  assert.ok(c.S.kept().some((k) => dids(k.raw).includes(2)));
});

test('停在标题页的时候存着的被盖了：重新开始、搬一份进来，留底的都是手里玩得久的那份', () => {
  for (const how of ['重新开始', '搬一份进来']) {
    const box = browser(raw(36, 11, [1])), a = old(box);
    a.start();
    const b = open(box);
    b.start(); b.sleep(); b.play(2, 15); b.hide();
    const c = open(box);
    a.hide();
    if (how === '重新开始') c.restart(); else c.S.swap(JSON.parse(raw(12, 9, [7])), 'carry', '');
    assert.ok(c.S.kept().some((k) => dids(k.raw).includes(2)), how);
    assert.deepEqual(main(box), how === '重新开始' ? [1, 6] : [12, 9]);
  }
});

test('一样久的：旧页面盖上来的不算数，这边刚买的还在', () => {
  const box = browser(raw(37, 6, [1])), a = old(box), b = open(box);
  a.start(); b.start();
  b.play('家具', 0); b.hide(); a.hide(); b.show();
  assert.equal(b.title(), false);
  assert.deepEqual(b.G.state.did, [1, '家具']);
  b.S.now('auto');
  assert.deepEqual(dids(box.getItem(KEY)), [1, '家具']);
});

test('让给玩得久的那页以前，手里没存过的先留底：一走开就让，页面随后被收走也不要紧', () => {
  const box = browser(raw(36, 11, [1])), a = open(box), b = open(box);
  a.start(); a.hide(); b.start(); b.sleep(); b.S.now('auto');
  a.play(5); a.hide();
  assert.ok(a.S.kept().some((k) => dids(k.raw).includes(5)));
  a.show();
  assert.deepEqual([a.title(), a.G.state.day], [true, 37]);
  // 新开的一局也一样
  a.restart(); a.play(6); a.S.now('auto');
  b.S.now('auto');
  a.play(7); a.hide();
  assert.ok(a.S.kept().some((k) => dids(k.raw).join() === '6,7'));
});

test('换上来的一份开不了局：接着玩原来那份，存着的、留底里的都没动过', () => {
  const box = browser(raw(36, 11, [1])), a = open(box);
  a.start(); a.play(2);
  const kept = a.days();
  assert.equal(a.S.swap(JSON.parse(raw(50, 9, [8], { bad: true })), 'carry', '接上了'), false);
  assert.deepEqual([a.G.state.day, a.G.state.did, a.title()], [36, [1, 2], false]);
  assert.deepEqual(a.days(), kept, '没换成，不多占一个位置');
  a.hide();
  assert.deepEqual(dids(box.getItem(KEY)), [1, 2]);
  assert.ok(!a.said.includes('接上了'));
});

test('别的页面那份玩得更久，可是开不了局：接着玩手里的，那份原样收着', () => {
  for (const at of ['标题页', '玩着的时候']) {
    const box = browser(raw(36, 11, [1])), a = open(box);
    if (at === '玩着的时候') a.start();
    box.setItem(KEY, raw(50, 9, [8], { bad: true }));
    if (at === '标题页') a.start(); else a.show();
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
  a.S.now('auto'); a.frame();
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

test('存到一半页面让系统收走了：下回打开是新的那份，不是上回存的', () => {
  for (const left of [1, 2]) {
    const box = browser(raw(36, 6, [1])), a = open(box);
    a.start(); a.play('家具', 0);
    box.left = left;
    a.S.now('auto');
    box.left = Infinity;
    assert.deepEqual(open(box).G.state.did, [1, '家具'], `写完 ${left} 回`);
  }
});

test('网页更新以后接着玩：别的页面玩得更久，不拿手里的盖；没有别的页面，照常接着存', () => {
  const box = browser(raw(41, 20, [1, 2])), a = open(box, { hot: JSON.parse(raw(36, 11, [1])) });
  a.S.now('auto'); a.frame();
  assert.deepEqual([main(box), a.G.state.day, a.title()], [[41, 20], 41, true]);
  // 交接的时候又走了几帧，存着的比手里的晚一眨眼，还是自己那份
  for (const clock of [11, 11.25]) {
    const own = browser(raw(36, clock, [1])), b = open(own, { hot: JSON.parse(raw(36, 11.2, [1, 3])) });
    assert.equal(b.S.status.savedAt, 36);
    assert.equal(b.S.now('auto'), true);
    assert.deepEqual([main(own), b.title(), b.days()], [[36, 11.2], false, [['build', 36]]]);
  }
});

const wait = () => new Promise((r) => setImmediate(r));
/** 云端：doc 是存着的那份，claude 交给页面。 */
function sky(doc) {
  const cloud = { doc };
  const ref = { onSnapshot: (next) => { next({ exists: !!cloud.doc, data: () => cloud.doc, metadata: {} }); return () => {}; }, set: (d) => { cloud.doc = d; return Promise.resolve(); } };
  cloud.claude = { use: (n) => Promise.resolve(n === 'user' ? { id: () => Promise.resolve('u') } : { doc: () => ref }) };
  return cloud;
}

test('云端那份开不了局：接着玩本机的，那份收进留底', async () => {
  const { claude } = sky({ v: 1, device: '别处', savedAt: 5, blob: raw(50, 9, [8], { bad: true }) });
  const box = browser(raw(36, 11, [1])), a = open(box, { claude });
  await wait();
  a.ask.onYes();
  assert.deepEqual([a.G.state.day, a.days().filter(([why]) => why === 'broken')], [36, [['broken', 50]]]);
  assert.ok(a.said.some((t) => /打不开/.test(t)) && !a.said.some((t) => /已读取/.test(t)));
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

test('乱按四千回：新页面随便开几个，再加一个旧页面，做过的事没有一件凭空不见', () => {
  let seed = 7, id = 100;
  const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) % n; };
  const ops = {
    open: (w) => { if (w.pages.length > 2) return; away(w); w.pages.push(w.cur = open(w.box)); },
    old: (w) => { if (w.pages.length > 2 || w.pages.some((p) => !p.S)) return; away(w); w.pages.push(w.cur = old(w.box)); },
    go: (w) => { const p = w.pages[rnd(w.pages.length || 1)]; if (!p || p === w.cur) return; away(w); w.cur = p; p.show(); },
    close: (w) => { if (!w.cur) return; w.cur.hide(); w.pages.splice(w.pages.indexOf(w.cur), 1); w.cur = null; },
    gone: (w) => { const i = rnd(w.pages.length || 1); if (w.pages[i] && w.pages[i] !== w.cur) w.pages.splice(i, 1); },
    start: (w) => { if (w.cur && !busy(w.cur)) w.cur.start(); },
    play: (w) => { if (busy(w.cur)) w.cur.play(++id, rnd(2)); },
    sleep: (w) => { if (busy(w.cur)) { w.cur.sleep(); w.cur.frame(); } },
    save: (w) => { if (w.cur && w.cur.S && busy(w.cur)) { w.cur.S.now('auto'); w.cur.frame(); } },
    restart: (w) => { if (w.cur && w.cur.S && !w.cur.G.isBlank(w.cur.G.state)) w.cur.restart(); },
    carry: (w) => { if (w.cur && w.cur.S) w.cur.S.swap(JSON.parse(raw(20, 9, [++id])), 'carry', ''); },
    back: (w) => { const k = w.cur && w.cur.S && w.cur.S.kept()[rnd(4)]; if (k) w.cur.S.swap(JSON.parse(k.raw), 'back', '', k); },
  };
  const busy = (p) => !!p && (p.S ? !p.title() : p.going), away = (w) => { if (w.cur) w.cur.hide(); }, names = Object.keys(ops);
  /** 每件事现在在哪儿：shelf 留底里的，live 别处的（存着的、哪一页手里的）。 */
  const where = (w) => {
    const live = new Set(dids(w.box.getItem(KEY))), shelf = new Set();
    for (const p of w.pages) for (const d of (p.S ? p.G.state : p.state).did) live.add(d);
    for (const k of JSON.parse(w.box.getItem('yuhuo-xiaoguan.kept') || '[]')) for (const d of dids(k.raw)) shelf.add(d);
    for (const d of dids(w.box.getItem('yuhuo-xiaoguan.last'))) live.add(d);
    return { live, shelf };
  };
  for (let n = 0; n < 4000; n++) {
    const w = { box: browser(raw(35, 12, [1])), pages: [], cur: null }, did = [], out = new Set();      // out：留底满了按规矩挤掉的，不算丢
    let had = where(w);
    for (let i = 0; i < 16; i++) {
      const name = names[rnd(names.length)];
      ops[name](w);
      did.push(name);
      const now = where(w), hand = w.cur && w.cur.S ? w.cur.G.state.did : [];
      for (const d of had.shelf) if (!now.shelf.has(d) && !hand.includes(d)) out.add(d);
      assert.deepEqual([...had.live].filter((d) => !now.live.has(d) && !now.shelf.has(d) && !out.has(d)), [], did.join(' '));
      had = now;
    }
  }
});
