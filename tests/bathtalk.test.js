'use strict';
// 温泉馆里说的话（ui/bathtalk.js 不碰网页，这儿直接念一遍）：长短、听不听得出要哪包药、说漏没说漏嘴、教头一位的时候一步接一步。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');
require('../js/ui/bathtalk.js');

const W = G.BathTalk, B = G.Bath, long = (t) => [...t].length;

test('一句不过三十四个字，没有没填上的；不提「系统」「功能」「点击」', () => {
  const all = W.all();
  assert.ok(all.length > 200, `一共 ${all.length} 句`);
  for (const t of all) assert.ok(long(t) >= 1 && long(t) <= 34 && !/undefined|NaN|系统|功能|点击|\$\{/.test(t), t);
  assert.equal(new Set(all).size, all.length, '没有两句一样的：' + all.filter((t, i) => all.indexOf(t) !== i));
});

test('每样毛病十来句；话里不直接报药名，听得出来就行；药对了、药错了都有话', () => {
  const names = Object.values(B.HERBS).map((h) => h.name);
  assert.deepEqual(Object.keys(W.AILS).sort(), Object.keys(B.AILS).sort());
  for (const id of Object.keys(W.AILS)) {
    assert.ok(W.AILS[id].length >= 10, id);
    for (const t of W.AILS[id]) assert.ok(!names.some((n) => t.includes(n)), t);
    const g = { ail: id, who: '', seed: 3 };
    assert.ok(W.AILS[id].includes(W.ail(g)));
    assert.ok(W.right(g, B.AILS[id].herb) && W.wrong(g));
    assert.ok(W.ail({ ail: id, who: 'father' }), '老周也会犯这样毛病');
  }
});

test('他没回来以前，一个字都不提；回来了才隔着竹篱说话', () => {
  const s = fresh(); s.day = 12;
  for (const t of W.all()) assert.ok(!/阿舟|他回|等他/.test(t), t);
  s.tale.home = 0; G.state = s;
  for (let i = 0; i < 80; i++) assert.equal(typeof W.her(s, false), 'string');
  s.tale.home = 9;
  const two = W.her(s, true);
  assert.ok(Array.isArray(two) && two.length >= 2);
});

test('刚说过的先不说：连着问同一样毛病，十句以内不重样', () => {
  const g = { ail: 'foot', who: '' }, got = new Set();
  for (let i = 0; i < 10; i++) got.add(W.ail(g));
  assert.equal(got.size, 10);
});

test('条子上那一句：有名有姓的写名字，外镇来的写哪儿来的；写坏了的不出错', () => {
  assert.equal(W.slip(['po', 3, '']).who, '温婆婆');
  assert.equal(W.slip(['foot', 3, 'sand']).who, '月牙镇来的客人');
  assert.equal(W.slip(['cold', 3, '']).who, '一位客人');
  for (const bad of [null, [], ['x', 1, ''], ['constructor', 1, '']]) assert.equal(W.slip(bad), null);
});

test('教头一位：水、药、蛋一步接一步；凉了说凉，烫了说烫，药错了说药错', () => {
  const g = { who: 'po', lo: 41, hi: 44, warm: 0, cure: 0, egg: 0, tries: 0, tub: { t: 38 } }, step = () => W.teach(g).step;
  assert.equal(step(), 'water'); assert.equal(W.teach(g).text, W.PO.cold);
  g.tub.t = 46; assert.equal(W.teach(g).text, W.PO.hot);
  g.tub.t = 42.5; assert.equal(W.teach(g).text, W.PO.fit);
  g.warm = 0.5; assert.equal(step(), 'herb');
  g.tries = 1; assert.equal(W.teach(g).text, W.PO.wrong);
  g.cure = 1; assert.equal(step(), 'egg');
  g.egg = 1; assert.equal(step(), '');
  g.tub.t = 40; assert.equal(step(), 'water');
});

test('八样夜客，各有来的样子和留下的东西', () => {
  assert.deepEqual(Object.keys(W.BEASTS).sort(), Object.keys(B.BEASTS).sort());
  for (const q of Object.values(W.BEASTS)) assert.equal(q.length, 2);
});
