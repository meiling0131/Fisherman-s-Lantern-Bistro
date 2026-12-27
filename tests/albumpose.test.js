'use strict';
// 相册的姿势画得全不全：拿一张画不上东西的假画布顶着，看每一格列出来的姿势都有画，用到的胳膊、腿都有，他手里的东西该收的收起来。好不好看，得自己拍图看。
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { G } = require('./helpers');

const root = resolve(__dirname, '..');
/** 假画布：什么都答应，读像素给一片透明。 */
const paper = () => {
  const pixels = (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), shade = () => ({ addColorStop() {} });
  const g = new Proxy({ getImageData: pixels, createImageData: (w, h) => pixels(0, 0, w, h), createRadialGradient: shade, createLinearGradient: shade }, { get: (t, k) => (k in t ? t[k] : () => {}) });
  return { width: 1, height: 1, getContext: () => g, addEventListener() {}, toDataURL: () => '' };
};
globalThis.document = { createElement: paper, addEventListener() {} };
globalThis.CanvasRenderingContext2D = class { drawImage() {} };
for (const [, f] of readFileSync(resolve(root, 'index.html'), 'utf8').matchAll(/<script (?:type="late" )?src="(js\/art\/(?!furnturn)[^"]+)"/g)) require(resolve(root, f));

const A = G.Album, Art = G.AlbumArt, S = G.Sprites, WHEN = [0, 0.5, 1.1, 2.7, 4.9, 6.2];
const s = Object.assign(G.newState(), { day: 40 });
s.tale.from = 1; s.tale.home = 24; s.cat.home = 5;
const her = Object.keys(G.CLOTHES).map((k) => S.her(s, [k, ''])), him = (hold) => S.him(s, ['', '', hold]), HOLD = Object.keys(G.HIS).filter((k) => (S.him(s, ['', '', k]) || {}).hold === k);
const TWO = 'side hand hug lean umbrella carry feed brow spin sit back look cheer cat'.split(' '), ONE = 'side wave akimbo chin fish look cheer cat'.split(' ');
/** 不真画，只记下每个人怎么摆的：[{ who, dx, o 站法, w 手脚 }]、摆了哪几样东西。 */
function plan(pose, t, man) {
  const out = { put: [], prop: [] }, who = (n) => (dx, o, w) => out.put.push({ who: n, dx, o: o || {}, w: w || {} });
  Art.POSES[pose](paper().getContext(), 60, 60, { she: who('her'), he: who('him'), her: her[0], him: man || null, man: man || him(''), t, tone: [255, 255, 255], prop: (c, dx, up) => out.prop.push(c) });
  return out;
}

test('每一格列出来的姿势都画得出，换哪一身、手里拿什么都不出错', () => {
  for (const home of [24, 0]) {
    s.tale.home = home; G.Town.mate = home ? {} : null;
    for (const id of A.IDS) for (const theme of Object.keys(G.ALBUM[id].themes || { '': 1 })) for (const k of A.poses(s, id, theme)) assert.equal(typeof Art.POSES[k], 'function', `${id} ${theme} 列了 ${k}，没画`);
  }
  s.tale.home = 24; G.Town.mate = null;
  const g = paper().getContext(), shape = him('');
  for (const pose of Object.keys(A.POSES)) her.forEach((look, i) => { for (const who of [him(HOLD[i % HOLD.length]), null]) Art.couple(g, 60, 60, { her: look, him: who, shape, pose, tone: [200, 200, 240], night: true }, WHEN[i % WHEN.length]); });
});

test('名单和画对得上：列着的都有画，画了的都列着；用到的胳膊、腿一样不缺', () => {
  assert.deepEqual(Object.keys(Art.POSES).sort(), Object.keys(A.POSES).sort());
  const { ARM, LOWER } = Art.kit;
  for (const pose of Object.keys(A.POSES)) for (const t of WHEN) for (const man of [him(''), him('youzhi'), null]) for (const { w } of plan(pose, t, man).put) {
    for (const k of [w.l, w.r]) assert.ok(!k || ARM[k], `${pose} 的胳膊 ${k} 没画`);
    assert.ok(!w.legs || LOWER[w.legs], `${pose} 的腿 ${w.legs} 没画`);
  }
});

test('胳膊的颜色照长相里的通用字段来：写了袖子的照袖子，披着的没写就照披的，都没有照衣裳', () => {
  const real = document.createElement, used = [];
  document.createElement = () => { const c = paper(), g = c.getContext(); g.fillRect = () => used.push(g.fillStyle); return c; };
  try {
    const arm = (o) => { const look = Object.assign({}, her[0], { shirtColor: '#111111', sleeve: '', cape: '' }, o); S.char(look); used.length = 0; Art.figure(look, 'down', { l: 'hip' }); return ['#111111', '#222222', '#333333'].filter((k) => used.includes(k)); };
    assert.deepEqual(arm({}), ['#111111']);
    assert.deepEqual(arm({ sleeve: '#333333' }), ['#333333']);
    assert.deepEqual(arm({ cape: 'cloak', capeColor: '#222222' }), ['#222222']);
    assert.deepEqual(arm({ cape: 'cloak', capeColor: '#222222', sleeve: '#333333' }), ['#333333'], '白斗篷底下黑胳膊的，抬起来还是黑胳膊');
    assert.deepEqual(arm({ cape: 'cloak', capeColor: '#222222', sleeve: 'bare' }), ['#222222'], '披着的，挽着袖子也看不见');
  } finally { document.createElement = real; }
});

test('他手里拿着东西：两只手都有事的先收起来，别的姿势照旧拿着', () => {
  const g = paper().getContext(), real = S.held, shape = him('');
  let seen = 0;
  S.held = (...a) => { seen++; return real(...a); };
  try {
    assert.ok(HOLD.length >= 8);
    for (const hold of HOLD) for (const pose of TWO) {
      seen = 0;
      Art.couple(g, 60, 60, { her: her[0], him: him(hold), shape, pose, tone: [255, 255, 255], night: false }, 1.1);
      assert.equal(seen > 0, 'side hand lean spin sit look cheer'.split(' ').includes(pose), `${pose} ${hold}`);
    }
  } finally { S.held = real; }
});

test('合打一把伞：他本来就带着油纸伞、荷叶伞的，撑他那把；没带的，都是同一把', () => {
  const top = (hold) => plan('umbrella', 0, him(hold)).prop[0], plain = top('');
  assert.ok(plain);
  for (const hold of HOLD) assert.equal(top(hold) === plain, !['youzhi', 'lotusleaf'].includes(hold), hold);
  assert.notEqual(top('youzhi'), top('lotusleaf'));
});

test('背着走，她两脚离地、他踩着地；坐着的两个人一样高；转圈的裙摆扬起来', () => {
  const lift = (pose, who) => plan(pose, 0, him('')).put.filter((q) => q.who === who && !q.w.only).map((q) => q.o.lift || 0);
  assert.ok(Math.min(...lift('carry', 'her')) >= 8);
  assert.deepEqual(lift('carry', 'him'), [0]);
  assert.deepEqual(lift('sit', 'her'), lift('sit', 'him'));
  for (const t of WHEN) assert.match(plan('spin', t, him('')).put.find((q) => q.who === 'her').w.legs, /^flare/);
  for (const pose of ONE) assert.ok(plan(pose, 0, null).put.some((q) => q.who === 'her' && !q.w.only), pose);
});

test('姿势只认长相里的字段，不点名哪一身衣裳', () => {
  const src = readFileSync(resolve(root, 'js/art/albumpose.js'), 'utf8');
  assert.doesNotMatch(src, /CLOTHES|G\.HATS|G\.HIS\b/);
  for (const k of [...Object.keys(G.CLOTHES), ...Object.keys(G.HATS)]) assert.ok(!new RegExp(`['"]${k}['"]`).test(src), `写死了「${k}」`);
});
