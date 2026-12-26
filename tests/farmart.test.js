'use strict';
// 「一亩三分地」的画：该有的一样不少，尺寸对得上。拿一张画不上东西的假画布顶着，只看画不画得出来、多宽多高。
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
let before = [];
for (const [, f] of readFileSync(resolve(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/art\/[^"]+)"/g)) {
  if (f === 'js/art/farm.js') before = G.Icons.names();
  require(resolve(root, f));
}
const F = G.FarmArt, size = (c) => [c.width, c.height], words = (s) => s.split(' '), OWN = F.IDS.filter((id) => G.Farm.CROPS[id].from !== 'gift');      // OWN：自家的，别处的人给的不算

test('十五样作物，五步都有，两种样子，都是一格宽', () => {
  assert.deepEqual(OWN.slice().sort(), words('greens radish bean cress napa chive cuke eggplant melon taro tomato chili corn potato pumpkin').sort());
  for (const id of F.IDS) for (const step of [0, 1, 2, 3, 4]) for (const v of [0, 1]) {
    const [w, h] = size(F.crop(id, step, v));
    assert.ok(w === 16 && h >= 8 && h <= 32, `${id} 第 ${step} 步是 ${w}×${h}`);
  }
});

test('地里的东西：尺寸跟摆的时候说好的一样', () => {
  for (const i of [0, 1, 2, 3]) assert.deepEqual([F.soil(i, false), F.soil(i, true), F.weed(i)].map((c) => c.width), [16, 16, 16]);
  for (let m = 1; m < 16; m++) assert.deepEqual(size(F.edge(m)), [16, 16]);
  for (const hurt of [0, 1, 2]) for (const v of [0, 1]) assert.deepEqual([F.rock(v, hurt).width, F.stump(v, hurt).width], [16, 16]);
  for (const id of words('radish napa melon pumpkin taro')) { const [w, h] = size(F.giant(id)); assert.ok(w === 48 && h >= 40 && h <= 64, `大个头 ${id} 是 ${w}×${h}`); }
  for (const f of [0, 1, 2, 3]) for (const n of [1, 8]) assert.equal(F.canal(f, n).width, n * 32);
  assert.deepEqual(size(F.pole()), [16, 42]);
  for (const look of ['', 'spring', 'summer', 'autumn', 'snow']) for (const kind of ['tree', 'wine']) assert.ok(F.kept(kind, look).width <= 20 && F.kept(kind, look).height <= 26, kind);
  assert.deepEqual(size(F.shed('back', 0)), size(F.shed('front', 1)));
  assert.equal(F.shed('front', 0).width, 32);
  for (const lv of [1, 2, 3]) assert.equal(F.coop(lv, 0).width, 32);
  assert.deepEqual(size(F.mill(1, 0, false)), size(F.mill(2, 3, true)));
  for (const dir of ['left', 'right']) for (const f of [0, 1, 2, 3]) for (const kind of words('rabbit hedgehog badger')) assert.deepEqual(size(F.critter(kind, dir, f)), size(F.critter(kind, 'right', 0)));
  const tree = G.Objects.sprite({ kind: 'tree', variant: 0, x: 0, y: 0, w: 1, h: 1 }, { state: G.newState(), time: 0, frame: 0, look: '' }).c;
  for (const kind of words('persimmon pear plum toon')) for (const look of ['', 'spring', 'summer', 'autumn', 'snow']) for (const ripe of [0, 1]) assert.deepEqual(size(F.fruit(kind, look, ripe)), size(tree), `${kind} ${look} 跟平常的树不一样大`);
});

test('种子包、旧东西、图标、家具：名单齐全，图标没有跟原来的重名', () => {
  for (const id of OWN) assert.deepEqual(size(F.packet(id)), [16, 16]);
  for (const id of words('plaque spool horse hoe wine')) assert.deepEqual([size(F.relic(id)), size(F.relic(id, true))], [[16, 16], [32, 32]]);
  const icons = words('napa chive cuke tomato eggplant corn pumpkin potato smashed_cuke salt_bean roast_corn pumpkin_congee tomato_egg chive_shrimp napa_shrimp braised_eggplant tiger_chili sour_potato chive_box tomato_fish catfish_eggplant three_treasures chop_head big_harvest pumpkin_cup farm same lack nosow eggs');
  assert.deepEqual(F.ICONS.slice().sort(), icons.sort());
  for (const id of icons) { assert.ok(!before.includes(id), `图标 ${id} 原来就有`); assert.deepEqual(size(G.Icons.get(id)), [16, 16]); }
  assert.deepEqual(Object.keys(F.FURN), words('radish_pillow melon_stool pumpkin_lamp napa_cushion taro_stool wood_horse'));
  for (const id of Object.keys(F.FURN)) assert.ok(F.furn(id, 0).width > 12);
});

test('三幅剧情画晚一步来：到了自己登记上，中秋回家路上多一站', () => {
  assert.ok(!G.Scenery.names().includes('field') && !G.Scenery.STOPS.includes('field'), '该是晚到的');
  require(resolve(root, 'js/art/farmlore.js'));
  for (const name of ['field', 'bowl', 'fieldwine']) assert.ok(G.Scenery.names().includes(name), name);
  assert.ok(G.Scenery.STOPS.includes('field'), '中秋回家路上的那一站');
});

test('别处的种子，画也登记得进来：五步都有，自己的画法写在自己那份里；名字撞上当场报错', () => {
  F.add('testtea', { leaf: '#4c8a4a', seed: '#5a4030', more: { Y: '#ffd65a' }, rows: [['..LG..LG......', '..LGDLGD......'], ['..LG..LG..LG..', '..LGDLGDLGD...'], ['.LYG..LG..LG..', '.LGGDLGDLGD...', '..LGDLGDLGD...']] });
  for (const step of [0, 1, 2, 3, 4]) for (const v of [0, 1]) assert.equal(F.crop('testtea', step, v).width, 16);
  assert.deepEqual(F.tint('testtea'), ['#4c8a4a', '#ffd65a']);
  assert.ok(F.IDS.includes('testtea'));
  assert.throws(() => F.add('testtea', {}), /撞上/);
});

test('后添的九样：长相晚一步到，没到的时候画成刚冒芽，不出错；到了以后五步都有，大个头也有', () => {
  const late = words('garlic carrot pea scallion ginger sweetpotato cane peanut strawberry'), wait = F.crop('peanut', 4, 0);
  assert.deepEqual(size(wait), size(F.crop('greens', 1, 0)));
  assert.equal(F.giant('carrot').width, 48);
  for (const id of late) assert.ok(G.Icons.has(id) && G.Icons.has(G.Farm.CROPS[id].dish), id + ' 的图标跟着头一批来');
  require(resolve(root, 'js/art/farmfield.js'));
  assert.deepEqual(late.filter((id) => !F.IDS.includes(id)), []);
  for (const id of late) for (const step of [0, 1, 2, 3, 4]) for (const v of [0, 1]) {
    const [w, h] = size(F.crop(id, step, v));
    assert.ok(w === 16 && h >= 8 && h <= 40, `${id} 第 ${step} 步是 ${w}×${h}`);
  }
  assert.ok(F.crop('cane', 4, 0).height > 28, '甘蔗比人高');
  assert.notEqual(F.crop('peanut', 4, 0), wait);
  for (const id of Object.keys(G.Farm.CROPS)) if (G.Farm.CROPS[id].from === 'boat') assert.deepEqual(size(F.packet(id)), [16, 16], `船上的${G.Farm.CROPS[id].name}也有一包种子`);
  for (const id of words('carrot_stand yam_stove peanut_bench')) assert.ok(G.DecorArt.draw(id, 0).width > 12, id);
  { const [w, h] = size(G.DecorArt.draw('peanut_bench', 0, 1)); assert.ok(w <= 20 && h >= 32, `花生长凳竖过来是 ${w}×${h}`); }
  for (const id of words('carrot sweetpotato peanut')) { const [w, h] = size(F.giant(id)); assert.ok(w === 48 && h >= 40 && h <= 64, `大个头 ${id} 是 ${w}×${h}`); }
});

test('晚到的几件家具：画没到的时候，屋里那一块、家具册、图标都空着，不出错；到了自己补上', () => {
  const D = G.DecorArt, late = words('king_plaque king_string king_stool coin_jar'), s = G.newState();
  const thing = (id) => { const { w, h, on } = G.FURNITURE[id]; return { id, x: 2, y: 2, w, h, on, put: {} }; };
  const blank = late.map((id) => {
    assert.ok(!D.IDS().includes(id), `${id} 该是晚到的`);
    D.sprite(thing(id), { state: s, time: 1 }); D.seat(thing(id), 1, {}); D.pic(id, s);
    return G.Icons.get('fu_' + id);
  });
  for (const f of ['farmfair', 'farmknots']) require(resolve(root, `js/art/${f}.js`));
  late.forEach((id, i) => {
    assert.ok(D.draw(id, 0).width > 12, id);
    assert.equal(D.pic(id, s).w, D.draw(id, 0).width, id);
    assert.notEqual(G.Icons.get('fu_' + id), blank[i], `${id} 的图标该重画`);
  });
  for (const id of words('box pipe jar')) assert.deepEqual([size(F.relic(id)), size(F.relic(id, true))], [[16, 16], [32, 32]], id);
  for (const name of words('knots knotjar knotworm')) assert.ok(G.Scenery.names().includes(name), name);
  for (const age of [0, 1, 2, 3]) for (const look of ['', 'snow']) assert.ok(G.Objects.more.farm_zhou({ age }, { look, time: 1 }).width >= 48);
});

test('图鉴：一栏一栏都画得出来，六幅剧情画每个时候、横着竖着也都行', () => {
  require(resolve(root, 'js/art/farmyard.js'));
  for (const [name, title, list] of F.gallery()) {
    const all = list();
    assert.ok(all.length, title);
    for (const [cap, c] of all) assert.ok(typeof cap === 'string' && c.width > 0 && c.height > 0, `${name} ${cap}`);
  }
  assert.ok(G.FarmLoreArt.gallery().length >= 40);
});
