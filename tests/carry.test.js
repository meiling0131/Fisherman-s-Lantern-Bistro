'use strict';
// 存档搬家：写成一串字再读回来一样不差；少一截、改一个字认得出；换下来的留底，玩得最久的那份挤不掉；每晚睡下的存档点留最近三晚。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const C = G.Carry;
/** 一份玩了一阵的存档。 */
function played(day, more) {
  const s = fresh(day);
  Object.assign(s, { day, coins: 1000 * day, savedAt: 5000 + day, daily: G.newDaily(day) });
  s.buildings.restaurant = 5;
  s.cat.name = '小满🐟';                      // 名字是自己起的：中文、小图案都得过得去
  return Object.assign(s, more);
}
const raw = (day, more) => G.serialize(played(day, more));

test('写成一串字再读回来，一样不差', () => {
  const s = played(35), text = C.pack(G.serialize(s)), back = C.unpack(text);
  assert.equal(back.bad, undefined);
  assert.deepEqual(back.state, G.deserialize(G.serialize(s)));
  assert.equal(back.state.cat.name, '小满🐟');
  const [head, code, ...rest] = text.split('\n');
  assert.match(head, /第 35 天.*35000 金币.*小馆 5 级/, '头一行让人看得懂是哪一份');
  assert.match(code, /^[\w.-]+$/, '后头那串只有字母、数字和点，哪儿都贴得过去');
  assert.deepEqual(rest, []);
});

test('贴过来多了换行、空格、别的话，照样读得出', () => {
  const s = played(12), text = C.pack(raw(12)), [head, code] = text.split('\n');
  const day = (t) => (C.unpack(t).state || {}).day;
  assert.equal(day(code), 12, '只复制了后头那串');
  assert.equal(day(`${head}\r\n${code.replace(/.{60}/g, '$&\n')}\n`), 12, '一行一行断开了');
  assert.equal(day(`她发来的：\n「${text}」\n收好`), 12, '前后夹着别的话');
  assert.equal(day(G.serialize(s)), 12, '直接是存档原文也认');
});

test('不是存档、少了一截、改了一个字，各说各的，不会拿半份开局', () => {
  const text = C.pack(raw(20)), at = text.length - 400;
  for (const t of ['', '   ', '你好呀', '{"a":1}', 'https://example.com/']) assert.deepEqual(C.unpack(t), { bad: 'none' }, t);
  for (const t of [text.slice(0, -1), text.slice(0, -200), text.slice(0, text.indexOf('YH1.') + 6)]) assert.deepEqual(C.unpack(t), { bad: 'cut' });
  assert.deepEqual(C.unpack(text.slice(0, at) + (text[at] === 'A' ? 'B' : 'A') + text.slice(at + 1)), { bad: 'cut' });
  assert.deepEqual(C.unpack(text.slice(0, at) + text.slice(at + 5)), { bad: 'cut' }, '中间漏了几个字');
});

test('比这一版还新的存档不硬读', () => {
  assert.deepEqual(C.unpack(C.pack(raw(9, { v: G.SAVE_VERSION + 1 }))), { bad: 'newer' });
});

const days = (list) => list.map((k) => (C.card(k.raw) || {}).day);

test('换下来的留个底：新的在前，一模一样的只留一份', () => {
  let list = C.keep([], raw(3), 'new', 100);
  list = C.keep(list, raw(8), 'swap', 200);
  assert.deepEqual(list.map((k) => [k.why, k.at]), [['swap', 200], ['new', 100]]);
  assert.deepEqual(days(list), [8, 3]);
  list = C.keep(list, raw(3, { savedAt: 77 }), 'swap', 300);      // 只差几时存的，算一样
  assert.deepEqual(days(list), [3, 8]);
});

test('留满了先丢天数最少的：玩了三十五天的那份，后头再重开多少回都挤不掉；刚换下来的也总在', () => {
  let list = C.keep([], raw(35), 'new', 1);
  for (let i = 0; i < 9; i++) list = C.keep(list, raw(2 + (i % 4), { coins: 700 + i }), 'new', 10 + i);
  assert.equal(list.length, C.KEEP);
  assert.ok(days(list).includes(35), '三十五天的没了');
  assert.equal(list[0].at, 18, '刚换下来的没留住');
});

test('读不出来的那份最金贵：原样收着，挤不掉', () => {
  let list = C.keep([], '{"v":1,"day":', 'broken', 1);
  for (let i = 0; i < 6; i++) list = C.keep(list, raw(40 + i), 'new', 10 + i);
  assert.equal(C.card(list.at(-1).raw), null);
  assert.equal(list.at(-1).raw, '{"v":1,"day":');
});

test('每晚睡下的存档点另算：最近三晚的都在，重开多少回也挤不掉，也不挤别的', () => {
  let list = [];
  for (let i = 0; i < C.KEEP; i++) list = C.keep(list, raw(30 + i), 'new', i);
  list = C.keep(list, raw(50), 'build', 50);
  for (let i = 1; i <= 5; i++) list = C.keep(list, raw(i), 'night', 100 + i);
  const nights = () => list.filter((k) => k.why === 'night').map((k) => k.at);
  assert.deepEqual(nights(), [105, 104, 103], '新的在前');
  assert.equal(list.length, C.KEEP + 1 + 3);
  for (let i = 0; i < 6; i++) list = C.keep(list, raw(3 + i), 'swap', 200 + i);
  assert.deepEqual(nights(), [105, 104, 103], '换下来的几份把存档点挤掉了');
  list = C.keep(list, raw(5), 'swap', 300);
  assert.deepEqual(nights(), [105, 104, 103], '和存档点一模一样的一份换下来，存档点也还在');
});

test('另一个页面的另算：两页你盖我、我盖你，也只占两个位置，玩得久的那份挤不掉', () => {
  let list = [{ raw: raw(50), why: 'new', at: 1 }];
  const tabs = () => list.filter((k) => k.why === 'tab').map((k) => [C.card(k.raw).day, k.at]);
  for (const [day, at] of [[41, 400], [36, 401], [37, 402], [36, 403]]) list = C.keep(list, raw(day), 'tab', at);
  assert.deepEqual(tabs(), [[36, 403], [41, 400]]);
  list = C.keep(list, raw(41).replace(/"savedAt":\d+/, '"savedAt":9'), 'tab', 404);
  assert.deepEqual(tabs(), [[41, 404], [36, 403]], '只差几时存的，算同一份');
  assert.equal(list.length, 3);
});

test('同一时刻放进去的几份各有各的号：点哪份换哪份，不会认错', () => {
  let list = [];
  for (const [day, why] of [[30, 'new'], [31, 'swap'], [32, 'tab'], [33, 'night']]) list = C.keep(list, raw(day), why, 7);
  assert.deepEqual(list.map((k) => [C.card(k.raw).day, k.at]), [[33, 10], [32, 9], [31, 8], [30, 7]]);
});

test('谁玩得久：先比天数再比钟点，读不出来的最短', () => {
  const at = (day, clock) => ({ day, clock });
  assert.ok(C.more(at(5, 6), at(4, 23)) > 0 && C.more(at(5, 6), at(5, 7)) < 0);
  assert.deepEqual([C.more(at(5, 6), at(5, 6)), C.more(null, null)], [0, 0]);
  assert.ok(C.more(null, at(1, 6)) < 0 && C.more(at(1, 6), null) > 0);
});

test('换新版以前的那份另算：只留最近一回的，不占别的位置', () => {
  let list = [];
  for (let i = 0; i < C.KEEP; i++) list = C.keep(list, raw(30 + i), 'new', i);
  list = C.keep(list, raw(50), 'build', 90);
  list = C.keep(list, raw(51), 'build', 91);
  assert.equal(list.length, C.KEEP + 1);
  assert.deepEqual(list.filter((k) => k.why === 'build').map((k) => k.at), [91]);
  list = C.keep(list, raw(51), 'new', 95);
  assert.deepEqual(list.filter((k) => k.at > 90).map((k) => k.why), ['new', 'build'], '换新版以后接着就重新开始：两份各算各的');
});
