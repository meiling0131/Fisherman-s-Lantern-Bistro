'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const L = () => G.Glow;
/** 一位刚上好菜的客人。 */
const guest = (o) => Object.assign({ order: 'grilled_fish', fast: true, fine: false, special: false, actor: { x: 10, y: 20 } }, o);
function begin() { const s = fresh(); L().reset(); return s; }

test('连着上菜，小费加成一单比一单高，封顶四成', () => {
  const s = begin();
  const got = [];
  for (let i = 0; i < 8; i++) got.push(L().serve(s, guest({ order: 'tuna_bowl' })));     // 170
  assert.deepEqual(got, [0, 14, 27, 41, 54, 68, 68, 68]);
  assert.equal(L().combo, 8);
  assert.equal(s.daily.combo, 8);
});

test('雇员上的菜不涨连击，但能帮你接住，也沾光多拿小费', () => {
  const s = begin();
  const log = record('combo');
  assert.equal(L().serve(s, guest({ helper: true, order: 'tuna_bowl' })), 0);
  assert.equal(L().combo, 0, '光靠雇员没有连击');
  for (let i = 0; i < 3; i++) L().serve(s, guest());
  assert.equal(L().combo, 3);
  L().update(L().WINDOW - 1);
  assert.equal(L().serve(s, guest({ helper: true, order: 'tuna_bowl' })), 27);
  assert.equal(L().combo, 3);
  L().update(L().WINDOW - 1);
  assert.equal(L().combo, 3, '雇员接了一手，没断');
  assert.equal(s.daily.combo, 3);
  assert.equal(log.length, 2, '只有自己的连击才报');
});

test('隔太久没上菜，连击就断了', () => {
  const s = begin();
  L().serve(s, guest()); L().serve(s, guest());
  L().update(L().WINDOW - 0.5, s);
  L().serve(s, guest());
  assert.equal(L().combo, 3);
  L().update(L().WINDOW + 0.1, s);
  assert.equal(L().combo, 0);
  L().serve(s, guest());
  assert.equal(L().combo, 1);
  assert.equal(s.daily.combo, 3, '记的是今天最高');
});

test('有客人等走了，连击清零', () => {
  const s = begin();
  L().serve(s, guest()); L().serve(s, guest());
  L().miss();
  assert.equal(L().combo, 0);
});

test('上得快、完美菜、点名菜都让渔火涨得更多', () => {
  const s = begin();
  L().serve(s, guest({ fast: false }));
  assert.equal(s.glow, 5);
  L().serve(s, guest());
  assert.equal(s.glow, 12);
  L().serve(s, guest({ fine: true, special: true }));
  assert.equal(s.glow, 27);
});

test('一天里点得越多，灯笼越难攒满，店越大慢得越多；头一回总是照旧，睡一觉又从头算', () => {
  const s = begin();
  s.buildings.restaurant = 4;
  const fill = () => { let n = 0; while (s.glow < 100) { L().serve(s, guest()); n++; } return n; };
  const again = () => { assert.equal(L().light(s), true); L().update(99); return fill(); };
  assert.equal(fill(), 15);
  assert.equal(again(), 29);
  assert.equal(again(), 43);
  assert.equal(s.daily.lamps, 2);
  s.glow = 0; s.daily = G.newDaily(2);
  assert.equal(fill(), 15);
  const t = begin(), slow = [1, 2, 3, 4, 5, 6].map((lv) => { t.buildings.restaurant = lv; t.daily.lamps = 1; t.glow = 0; let n = 0; while (t.glow < 100) { L().serve(t, guest()); n++; } return n; });
  assert.deepEqual(slow, [18, 22, 25, 29, 29, 29]);
});

test('添灯油和灯会让渔火涨得快', () => {
  const s = begin();
  s.perks.oil = 1;
  L().add(s, 10);
  assert.equal(s.glow, 14);
  s.daily.plan = 'lamp';
  L().add(s, 10);
  assert.equal(s.glow, 42);
});

test('攒满只通知一次；没满点不亮', () => {
  const s = begin();
  const log = record('glow:full');
  assert.equal(L().light(s), false);
  L().add(s, 99);
  assert.equal(L().light(s), false);
  L().add(s, 9);
  L().add(s, 9);
  assert.equal(s.glow, 100);
  assert.equal(log.length, 1);
});

test('点亮：持续 22 秒，槽清空，期间不再攒，结束时报成绩', () => {
  const s = begin();
  s.glow = 100;
  const log = record('glow:on', 'glow:off');
  assert.equal(L().light(s), true);
  assert.equal(s.glow, 0);
  assert.equal(L().active(), true);
  L().add(s, 50);
  assert.equal(s.glow, 0);
  L().paid(40); L().paid(36);
  L().update(21.9, s);
  assert.equal(L().active(), true);
  L().update(0.2, s);
  assert.equal(L().active(), false);
  assert.deepEqual(log.map((e) => e.evt), ['glow:on', 'glow:off']);
  assert.deepEqual(log[1].p, { served: 2, earned: 76 });
});

test('长明灯多亮 8 秒', () => {
  const s = begin();
  s.glow = 100;
  s.perks.longlamp = 1;
  L().light(s);
  assert.equal(L().left, 30);
});
