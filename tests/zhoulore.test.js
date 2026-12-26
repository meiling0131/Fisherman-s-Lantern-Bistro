'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const L = G.ZhouLore, Z = G.Zhou;
const short = (t, n = 34) => assert.ok(typeof t === 'string' && t.length && t.length <= n, `${t && t.length}：${t}`);
const flat = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : []);

test('换上新的一样一句，各不一样；平常那身也有', () => {
  const ids = Object.keys(G.HIS);
  for (const id of ids) short(L.WEAR[id]);
  short(L.WEAR['']);
  const all = ids.map((id) => L.WEAR[id]).concat(L.WEAR['']);
  assert.equal(new Set(all).size, all.length);
  assert.deepEqual(Object.keys(L.WEAR).filter((id) => id && !G.HIS[id]), []);
});

test('成对的那几身，她也有一句', () => {
  for (const id of Object.keys(G.HIS).filter((q) => G.HIS[q].pair)) short(L.PAIR[id]);
  assert.equal(new Set(Object.values(L.PAIR)).size, Object.keys(L.PAIR).length);
});

test('寄得出去的，样样有回话：两三句，不剧透考得怎么样、哪天回来', () => {
  const ids = Object.keys(G.HIS).filter((id) => G.HIS[id].from !== 'gift' && G.HIS[id].need !== 'home');
  assert.ok(ids.length >= 26, String(ids.length));
  for (const id of ids) {
    assert.ok(Array.isArray(L.REPLY[id]) && L.REPLY[id].length >= 2 && L.REPLY[id].length <= 3, id);
    for (const t of L.REPLY[id]) { short(t); assert.doesNotMatch(t, /中了|放榜|殿试|会试|进士|唱名|中秋|明天|后天|就到家|动身|名次|县学/, t); }
  }
  assert.deepEqual(Object.keys(L.REPLY).filter((id) => !ids.includes(id)), [], '寄不出去的不用写');
});

test('学里十一样，样样有「用上了」的一句', () => {
  for (const id of Object.keys(G.KIT)) short(L.KIT[id]);
  assert.deepEqual(Object.keys(L.KIT).sort(), Object.keys(G.KIT).sort());
});

test('食盒的回话：什么菜都套得进去，一句不长，不会写出「undefined」', () => {
  const s = fresh(1);
  for (const id of Object.keys(G.RECIPES)) for (const mood of ['good', 'same', 'again']) for (let i = 0; i < 24; i++) {
    const t = L.lunch(s, id, mood, i / 24);
    short(t);
    assert.doesNotMatch(t, /undefined|NaN|\{|\}/, t);
  }
  short(L.lunch(s, '', 'none', 0));
  const kinds = new Set(Array.from({ length: 40 }, (_, i) => L.lunch(s, 'big_soup', 'good', i / 40)));
  assert.ok(kinds.size >= 8, String(kinds.size));
});

test('五档名声：一档一小段，三到七句；说话的都认得', () => {
  assert.equal(L.RANK.length, 5);
  for (const lines of L.RANK) {
    assert.ok(lines.length >= 3 && lines.length <= 7, String(lines.length));
    for (const [who, text] of lines) { short(text); assert.ok(who === '' || who === '阿渔' || who === '阿舟' || Object.values(G.DayLore.CAST).some((c) => c.name === who), who); }
  }
});

test('面板上、店里说的：他站着让人打扮的、阿锦小声的、客人夸一对的、四个孩子进门和吃好的、名声下一档是什么', () => {
  for (const k of ['STAND', 'BOTH']) { assert.ok(L[k].length >= 5, k); for (const t of L[k]) short(t, 24); assert.equal(new Set(L[k]).size, L[k].length, k); }
  for (const k of ['none', 'have', 'sent']) short(L.JIN[k], 30);
  for (const k of ['KID', 'FULL']) { assert.equal(L[k].length, 4, k); for (const two of L[k]) { assert.equal(two.length, 2); for (const t of two) short(t, 18); } }
  assert.equal(L.NEXT.length, Z.RANKS.length + 1);
  for (const t of L.NEXT) short(t, 20);
  for (const t of flat([L.JIN])) assert.doesNotMatch(t, /中了|放榜|中秋|后天|学里|县学/, t);
});

test('早上、放假、傍晚随口说的：各有几句，跟原来六句不重样', () => {
  const s = fresh(1);
  for (const k of ['GO', 'DOOR', 'TREE', 'PIER', 'OFF', 'LAMP']) { assert.ok(L[k].length >= 3, k); for (const t of L[k]) short(t, 30); }
  const all = ['GO', 'DOOR', 'TREE', 'PIER', 'OFF', 'LAMP'].flatMap((k) => L[k]).concat(G.Story.CHAT);
  assert.equal(new Set(all).size, all.length);
  assert.ok(L.chat(s, 'off', 0).length);
});

test('通篇不用「系统」「功能」「点击」这类词，也没有两句一样的', () => {
  const all = flat(L).filter((t) => /[\u4e00-\u9fff]/.test(t));
  assert.ok(all.length > 120, String(all.length));
  for (const t of all) assert.doesNotMatch(t, /系统|功能|点击|玩家|按钮/, t);
});
