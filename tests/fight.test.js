'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const F = () => G.Fight;
const DT = 1 / 60;
const fishOf = (sp) => ({ sp, def: G.FISH[sp], x: 100, y: 100, k: 1.7, big: true });

/** 拉一场。hold(c, t) 决定这一帧按不按。返回 { win, t }。 */
function pull(sp, hold, opts) {
  let win = null, t = 0;
  F().begin(fishOf(sp), opts || {}, (w) => { win = w; });
  while (F().cur && t < 60) {
    F().hold = !!hold(F().cur, t);
    F().update(DT);
    t += DT;
  }
  return { win, t };
}

test('发力时松手、平静时拉：拉得上来，不用太久', () => {
  for (let seed = 1; seed <= 15; seed++) {
    fresh(seed);
    const r = pull('crucian', (c) => c.phase !== 'surge');
    assert.equal(r.win, true, `种子 ${seed}`);
    assert.ok(r.t > 2.5 && r.t < 14, `用了 ${r.t.toFixed(1)} 秒`);
  }
});

test('反应慢 0.3 秒的人也拉得上来', () => {
  let ok = 0;
  for (let seed = 1; seed <= 30; seed++) {
    fresh(seed);
    const seen = [];
    if (pull('carp', (c) => { seen.push(c.phase); return seen[Math.max(0, seen.length - 1 - 18)] !== 'surge'; }).win) ok++;
  }
  assert.ok(ok >= 26, `30 次里成了 ${ok} 次`);
});

test('一直按着不放：拉力绷断，鱼跑了', () => {
  for (let seed = 1; seed <= 10; seed++) {
    fresh(seed);
    assert.equal(pull('crucian', () => true).win, false);
  }
});

test('按下第一下才开始：之前鱼一直等着', () => {
  fresh();
  let win = null;
  F().begin(fishOf('crucian'), {}, (w) => { win = w; });
  for (let i = 0; i < 1200; i++) F().update(DT);
  assert.equal(win, null);
  assert.equal(F().cur.phase, 'calm');
  assert.equal(F().cur.begun, false);
  F().hold = true;
  F().update(DT);
  assert.equal(F().cur.begun, true);
});

test('开了头又一直不拉：鱼自己挣脱', () => {
  fresh();
  const r = pull('crucian', (c, t) => t === 0);
  assert.equal(r.win, false);
  assert.ok(r.t > 2 && r.t < 8);
});

test('发力之前有预兆', () => {
  fresh(2);
  F().begin(fishOf('carp'), {}, () => {});
  const phases = [];
  for (let t = 0; t < 8 && F().cur; t += DT) {
    F().hold = F().cur.phase !== 'surge';
    if (phases[phases.length - 1] !== F().cur.phase) phases.push(F().cur.phase);
    F().update(DT);
  }
  assert.equal(phases[0], 'calm');
  for (let i = 1; i < phases.length; i++) if (phases[i] === 'surge') assert.equal(phases[i - 1], 'warn');
});

test('铁腕拉得更快', () => {
  const time = (strong) => {
    let sum = 0;
    for (let seed = 1; seed <= 20; seed++) { fresh(seed); sum += pull('bass', (c) => c.phase !== 'surge', { strong }).t; }
    return sum / 20;
  };
  assert.ok(time(true) < time(false) * 0.85);
});

test('开始和结束各发一次事件；结束后不再占着', () => {
  fresh(1);
  const log = record('fight:start', 'fight:end');
  pull('crucian', (c) => c.phase !== 'surge');
  assert.deepEqual(log.map((e) => e.evt), ['fight:start', 'fight:end']);
  assert.equal(log[1].p.win, true);
  assert.equal(F().cur, null);
  assert.equal(F().hold, false);
});
