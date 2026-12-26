'use strict';
// 三十天的剧本：每件都有头有尾，话短，二选一两边都接得上，任务和礼物都认得，时间不和开门营业打架。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers.js');

const L = G.DayLore, E = L.EVENTS, J = L.JOBS;

/** 总日程（设计文档）：第几天 → 哪一件。 */
const PLAN = {
  2: 'persimmon', 3: 'rival', 4: 'cloth', 5: 'snow', 6: 'shepherd', 7: 'laba', 8: 'couplet', 9: 'kids', 10: 'apprentice', 11: 'bugs', 12: 'egg',
  13: 'kite', 14: 'critic', 15: 'scale', 16: 'birthday', 17: 'field', 18: 'longday', 19: 'sunning', 20: 'firefly', 21: 'notes', 22: 'openseason', 23: 'polish',
  25: 'school', 26: 'sick', 27: 'brew', 28: 'exam', 29: 'snowball', 30: 'longtable',
};
const MODES = ['still', 'fall', 'wind', 'run', 'fly', 'hide', 'pop', 'sweep'];
const GAMES = ['couplet', 'egg', 'scale', 'critic', 'snow', 'brew', 'taste'];
const PLACES = ['home', 'road', 'garden', 'river', 'beach', 'village', 'houses'];
const POSTS = ['home', 'shop', 'garden', 'river', 'beach', 'bridge'];
/** 二包的料、菜，四五包的家具、衣裳：没合进来之前照文档认。 */
const TERM_ITEMS = ['persimmon', 'radish', 'tofu', 'mushroom', 'lamb', 'bean', 'pear', 'cress', 'toon', 'egg', 'plum', 'melon', 'duck', 'wine', 'taro'];
const TERM_DISHES = ['laba_congee', 'lamb_soup', 'cold_noodle'];
const DECOR = ['term_screen', 'kid_drawing', 'firefly_jar', 'snowman', 'village_photo', 'old_kite', 'couplet', 'wine_jar'];
const WEAR = ['padded', 'newyear', 'sundress'];
const isItem = (id) => !!G.ITEMS[id] || TERM_ITEMS.includes(id);
const isDish = (id) => !!G.RECIPES[id] || TERM_DISHES.includes(id);

/** 第几天的一份存档。o：home 阿舟回来了 | seen 前头的都见过（1 做成 2 没赶上）| pick 前头选的都是第几个 | max 房子都盖满 | camel 小满回过家了。 */
function world(day, o) {
  const p = o || {}, s = fresh(3);
  s.day = day; s.tale.from = 1; s.tale.read = 9;
  s.daily = G.newDaily(day);
  if (p.home) { s.tale.home = 24; s.tale.said = { post: p.pick || 0 }; }
  if (p.seen) for (const e of E) if (e.day < day) s.days.seen[e.id] = p.seen;
  if (p.seen) for (const k of KEYS) s.days.pick[k] = p.pick || 0;
  if (p.max) for (const id of Object.keys(s.buildings)) s.buildings[id] = G.buildingDef(id).max;
  if (p.max || p.farm) { G.Farm.start(s); for (const id of G.Farm.ORDER) s.farm.got[id] = 1; }      // 地也开了，样样都收过
  if (p.camel) for (const id of ['camel1', 'camel2', 'camel3', 'camel4', 'camel5', 'camel6', 'camel7']) s.side.seen[id] = 1;
  G.state = s;
  return s;
}
/** 剧本里问过的每一处二选一的名字。 */
const KEYS = [];
(function walk(x) {
  if (typeof x === 'function') { const m = String(x).match(/ask\('(\w+)'/g); if (m) for (const q of m) KEYS.push(q.slice(5, -1)); return; }
  if (!x || typeof x !== 'object') return;
  if (x.ask) KEYS.push(x.ask);
  for (const k of Object.keys(x)) walk(Object.getOwnPropertyDescriptor(x, k).get ? null : x[k]);
})(E.map((e) => [e.talk, e.done, e.lose, e.late, e.alt, e.task]));

/** 会碰上的几种光景：头一遍玩的、没赶上的、老存档头一回碰见的、第二年的。 */
const LIVES = [
  ['头一遍，都赶上了，选头一个', { seen: 1, pick: 0 }],
  ['头一遍，都赶上了，选后一个', { seen: 1, pick: 1 }],
  ['一件都没赶上', { seen: 2, pick: 0 }],
  ['老存档，前头的都没见过', { max: true, camel: true }],
  ['老存档，阿舟回来了', { max: true, camel: true, home: true }],
  ['第二年，前头的都见过', { seen: 1, pick: 1, home: true, max: true }],
];
const life = (e, o) => world(e.day, e.day > 24 && !o.max ? Object.assign({ home: true }, o) : o);
/** 这时候演的是哪一套。 */
const cast = (e, s) => (e.alt && e.when && !e.when(s) ? Object.assign({}, e, e.alt) : e);
/** 走一遍：二选一都选 i。返回 [{ who, text } | { ask, opts }]。 */
function run(s, lines, i) {
  const c = G.Days.script(s, lines), out = [];
  for (let l; (l = c.next());) { out.push(l); if (l.ask) c.choose(i); }
  return out;
}
const steps = (e) => (!e.task ? [] : e.task.kind === 'steps' ? e.task.list : [e.task]);
/** 一件事里的每一段话：[哪一段, 剧本]。 */
const parts = (e) => [['talk', e.talk], ['done', e.done], ['late', e.late]].concat(e.lose ? [['lose', e.lose]] : [], steps(e).filter((t) => t.say).map((t, i) => ['say' + i, t.say]));
/** 每件、每种光景、每种选法，都叫 fn(哪一件, 哪一段, 一句句, 说明)。 */
function every(list, fn) {
  for (const e of list) for (const [day, [name, o]] of LIVES.map((l) => [dayOf(e), l])) for (const i of [0, 1]) {
    const s = life({ day }, o), v = cast(e, s);
    if (e.when && !e.when(s) && !e.alt) continue;                 // 这时候轮不到它
    for (const [part, lines] of parts(v)) fn(v, part, run(s, lines, i), `${e.id}.${part}（${name}，选 ${i}）`);
  }
}
const said = (list) => list.filter((l) => !l.ask);
/** 这一件放在哪天看：新鲜事是它自己那天，委托是第 31 天往后头一个合适的日子。 */
const dayOf = (e) => { if (e.day || !e.when) return e.day || 31; for (let d = 31; d < 55; d++) if (e.when(world(d, { max: true, home: true }))) return d; return 31; };

// ---------- 排得对不对 ----------

test('二十八件，一天一件，和总日程一样；第 24 天没有', () => {
  assert.equal(E.length, 28);
  assert.deepEqual(Object.fromEntries(E.map((e) => [e.day, e.id])), PLAN);
  assert.equal(new Set(E.map((e) => e.id)).size, E.length);
  assert.deepEqual(E.map((e) => e.day), E.map((e) => e.day).sort((a, b) => a - b), '照日子排');
});

test('每件都齐：题目、图标、谁来说、几点、站哪儿、开头收尾没赶上、礼', () => {
  for (const e of E.concat(J)) {
    assert.ok(e.title && e.title.length <= 9, `${e.id} 的题目：${e.title}`);
    assert.ok(e.icon, e.id + ' 没有图标');
    assert.ok(L.CAST[e.who], `${e.id} 的 ${e.who} 不在名单里`);
    for (const k of e.with || []) assert.ok(L.CAST[k], `${e.id} 一起来的 ${k} 不在名单里`);
    assert.ok(e.at >= 6 && e.until <= 24 && e.until - e.at >= 2, `${e.id} 的时辰 ${e.at}–${e.until}`);
    assert.ok(POSTS.includes(e.post) || (Array.isArray(e.post) && e.post.length === 2), e.id + ' 站哪儿');
    assert.ok(e.talk && e.done && e.late && e.task && e.gift, e.id + ' 缺一段');
    if (e.when) assert.ok(typeof e.when === 'function');
  }
});

test('出场的人：十二位街坊都在，名字不和村里的居民重，孩子标着小', () => {
  const names = Object.values(L.CAST).map((c) => c.name);
  for (const n of ['豆包', '二妞', '铁蛋', '柳三娘', '阿锦', '鲁木匠', '秦羊倌', '陶先生', '老周', '老何', '小满', '云姐', '阿渔', '阿舟']) assert.ok(names.includes(n), n + ' 不在名单里');
  assert.equal(new Set(names).size, names.length);
  for (const n of names) assert.ok(!G.NAMES.includes(n), n + ' 和居民重名');
  for (const k of ['doubao', 'erniu', 'tiedan']) assert.equal(L.CAST[k].small, true);
  const looks = Object.values(L.CAST).filter((c) => c.look).map((c) => JSON.stringify(c.look));
  assert.equal(new Set(looks).size, looks.length, '没有两个人长得一样');
});

// ---------- 话 ----------

test('每句话：说话的人在名单里，不超过 44 个字，有标点收住，没有占位的字', () => {
  const names = Object.values(L.CAST).map((c) => c.name).concat('');
  every(E.concat(J), (e, part, list, at) => {
    for (const l of list) {
      if (l.ask) {
        assert.equal(l.opts.length, 2, at);
        for (const o of l.opts) assert.ok(o.length >= 2 && o.length <= 14 && !/[。]$/.test(o), `${at}：选项「${o}」`);
        assert.notEqual(l.opts[0], l.opts[1]);
        continue;
      }
      assert.ok(names.includes(l.who), `${at}：${l.who} 是谁`);
      assert.ok(l.text.length > 0 && l.text.length <= 44, `${at}：${l.text.length} 字「${l.text}」`);
      assert.match(l.text, /[。！？…」—]$/, `${at}：没收住「${l.text}」`);
      assert.doesNotMatch(l.text, /undefined|null|NaN|TODO|XX|待补|占位|\.\.\.|[a-zA-Z]{2,}/, `${at}「${l.text}」`);
      assert.doesNotMatch(l.text, /["'“”‘’,;:!?]/, `${at}：标点「${l.text}」`);
    }
  });
});

test('不解释情绪、不喊口号：不用这些词', () => {
  const BAN = /仿佛|似乎|不禁|忍不住|感动|温暖|幸福|热泪|眼眶|心里一|心头|不由得|宛如|犹如|默默地|微微一笑|加油|努力|梦想|坚持就是/;
  every(E.concat(J), (e, part, list, at) => { for (const l of said(list)) assert.doesNotMatch(l.text, BAN, `${at}「${l.text}」`); });
});

test('长短：开头 5–12 句，收尾 3–10 句，没赶上 1–4 句；全村长桌那天可以长', () => {
  every(E, (e, part, list, at) => {
    const n = said(list).length, big = e.id === 'longtable';
    if (part === 'talk') assert.ok(n >= 5 && n <= 12, `${at}：${n} 句`);
    if (part === 'done' || part === 'lose') assert.ok(n >= 3 && n <= (big ? 34 : 10), `${at}：${n} 句`);
    if (part === 'late') assert.ok(n >= 1 && n <= 4, `${at}：${n} 句`);
    if (part.startsWith('say')) assert.ok(n >= 1 && n <= 6, `${at}：${n} 句`);
  });
});

test('二选一：多数的日子都有，选了哪边都有回应，两边不一样', () => {
  const asked = new Set();
  for (const e of E) for (const [name, o] of LIVES) {
    const s = life(e, o), v = cast(e, s);
    for (const [part, lines] of parts(v)) {
      const a = run(s, lines, 0), b = run(s, lines, 1), i = a.findIndex((l) => l.ask);
      if (i < 0) continue;
      asked.add(e.id);
      const tail = (list) => said(list.slice(i + 1)).map((l) => l.text).join('|');
      assert.notEqual(tail(a), tail(b), `${e.id}.${part}（${name}）：选哪边都一样`);
      assert.ok(a[i + 1] && !a[i + 1].ask && b[i + 1] && !b[i + 1].ask, `${e.id}.${part}（${name}）：选完没人接话`);
    }
  }
  assert.ok(asked.size >= 22, `只有 ${asked.size} 天有得选`);
});

test('隔几天还有人提起：前头选的，后头的话跟着变', () => {
  const text = (id, o, i) => { const e = E.find((q) => q.id === id), s = life(e, o), v = cast(e, s); return parts(v).map(([, lines]) => said(run(s, lines, i || 0)).map((l) => l.text).join('|')).join('||'); };
  const swap = (id, key) => { const e = E.find((q) => q.id === id), s = life(e, { seen: 1, pick: 0 }), at = (k) => { s.days.pick[key] = k; return parts(cast(e, s)).map(([, lines]) => said(run(s, lines, 0)).map((l) => l.text).join('|')).join('||'); }; return [at(0), at(1)]; };
  for (const [id, key] of [['longtable', 'lamb'], ['longtable', 'ledger'], ['longtable', 'wine'], ['school', 'kite']]) { const [a, b] = swap(id, key); assert.notEqual(a, b, `${id} 没人提起 ${key}`); }
  // 没见过的，不会凭空提起
  const none = text('longtable', { max: true, home: true });
  assert.doesNotMatch(none, /账本|那本账|那年满街跑/);
  assert.doesNotMatch(text('school', { max: true, home: true }), /风筝|去年的糖/);
});

test('阿舟回来以后，没人再说他在京城、在路上', () => {
  for (const e of E) {
    const s = life(e, { max: true, camel: true, home: true }), v = cast(e, s);
    for (const [part, lines] of parts(v)) for (const i of [0, 1]) for (const l of said(run(s, lines, i))) assert.doesNotMatch(l.text, /京城|等他回来|往年都是他写|还没回来/, `${e.id}.${part}「${l.text}」`);
  }
});

test('没走到阿舟回来的存档，第 25 天以后不会让他开口', () => {
  for (const e of E.filter((q) => q.day > 24)) for (const o of [{ max: true }, { seen: 1, pick: 1, max: true }]) {
    const s = world(e.day, o), v = cast(e, s);
    for (const [part, lines] of parts(v)) for (const i of [0, 1]) for (const l of said(run(s, lines, i))) assert.notEqual(l.who, '阿舟', `${e.id}.${part}「${l.text}」`);
  }
});

test('不泄底：海上的事一个字不提', () => {
  every(E.concat(J), (e, part, list, at) => { for (const l of said(list)) assert.doesNotMatch(l.text, /第七盏|七盏|海上看|外海|冯伯/, `${at}「${l.text}」`); });
});

test('一句话不说两遍：除了几个人的口头禅', () => {
  const TIC = ['老夫只是路过。', '我先准备准备。', '叮。'], from = {};
  for (const e of E.concat(J)) {
    const own = new Set();
    for (const [, o] of LIVES) for (const i of [0, 1]) { const s = life({ day: dayOf(e) }, o); for (const [, lines] of parts(cast(e, s))) for (const l of said(run(s, lines, i))) if (l.text.length > 5) own.add(l.text); }
    for (const t of own) { if (from[t] && !TIC.includes(t)) assert.fail(`${from[t]} 和 ${e.id} 都说了「${t}」`); from[t] = e.id; }
  }
});

// ---------- 任务 ----------

const walk = {};
/** 第 day 天，一开局、都盖满，这一格都走得到（过节那几天空地上搭着台子）。 */
function reach(x, y, day) {
  for (const max of [false, true]) {
    const k = (day || 31) + ':' + max;
    if (!walk[k]) { const was = G.state; walk[k] = G.Map.build(world(day || 31, { max })); G.state = was; }
    if (!G.Map.walkable(walk[k], x, y)) return false;
  }
  return true;
}
function check(t, at, e) {
  const has = (...ks) => { for (const k of Object.keys(t)) assert.ok(['kind', 'tip', 'verb', 'say', 'bring', ...ks].includes(k), `${at}：不认得的参数 ${k}`); };
  const int = (n, k) => assert.ok(Number.isInteger(n) && n > 0, `${at}：${k}＝${n}`);
  const spots = () => { const w = t.spots; if (typeof w === 'string') return assert.ok(PLACES.includes(w), `${at}：地方 ${w}`); assert.ok(Array.isArray(w) && w.length, at + '：没写地方'); for (const p of w) if (typeof p === 'string') assert.ok(PLACES.includes(p), `${at}：地方 ${p}`); else assert.ok(reach(p[0], p[1], e.day), `${at}：[${p}] 走不到`); };
  const hint = () => { assert.ok(!(t.dish && t.hint), at); if (t.hint) assert.ok(G.Orders.HINTS[t.hint], `${at}：没有这类菜 ${t.hint}`); if (t.dish) assert.ok(isDish(t.dish), `${at}：没有这道菜 ${t.dish}`); };
  if (t.tip != null) assert.ok(t.tip.length > 4 && t.tip.length <= 30, `${at}：说明 ${t.tip}`);
  if (t.verb != null) assert.ok(t.verb.length <= 5, `${at}：动作键 ${t.verb}`);
  if (t.bring) for (const k of Object.keys(t.bring)) { assert.ok(isItem(k), `${at}：捎来的 ${k}`); int(t.bring[k], k); }
  if (t.rival) { assert.ok(L.CAST[t.rival.who], at); assert.ok(t.rival.pace > 0, at); }
  if (t.kind === 'gather') { has('prop', 'goal', 'spots', 'mode', 'secs', 'hint'); assert.ok(t.prop, at); assert.ok(MODES.includes(t.mode), `${at}：${t.mode}`); int(t.goal, 'goal'); assert.ok(t.goal <= 10, at); spots(); if (t.secs) assert.ok(t.secs >= 40, at); if (t.mode === 'hide') assert.ok(t.hint, at + '：躲着的要有动静'); }
  else if (t.kind === 'serve') { has('goal', 'meal', 'hint', 'rival'); int(t.goal, 'goal'); assert.ok(['lunch', 'dinner'].includes(t.meal), at); hint(); }
  else if (t.kind === 'carry') { has('goal', 'dish', 'hint', 'spots', 'secs', 'who'); for (const k of [].concat(t.who || [])) assert.ok(L.CAST[k], `${at}：${k} 是谁`); int(t.goal, 'goal'); assert.ok(t.goal <= 4, at + '：别跑断腿'); spots(); hint(); }
  else if (t.kind === 'catch') { has('goal', 'sp', 'by', 'rival', 'until'); int(t.goal, 'goal'); assert.ok(['n', 'cm'].includes(t.by), at); if (t.sp) assert.ok(G.FISH[t.sp], at); }
  else if (t.kind === 'cook') { has('goal', 'dish', 'hint', 'perfect'); int(t.goal, 'goal'); assert.ok(t.goal <= 3, at); hint(); }
  else if (t.kind === 'play') { has('game', 'opts'); assert.ok(GAMES.includes(t.game), `${at}：${t.game}`); }
  else if (t.kind === 'give') { has('goal', 'item'); int(t.goal, 'goal'); assert.ok(t.goal <= 24, at); assert.ok(isItem(t.item), `${at}：没有 ${t.item}`); }
  else if (t.kind === 'wear') { has('tag'); assert.ok(['spring', 'summer', 'autumn', 'winter'].includes(t.tag), `${at}：${t.tag}`); }
  else if (t.kind === 'place') { has('n'); int(t.n, 'n'); }
  else assert.fail(`${at}：不认得的任务 ${t.kind}`);
  // 要跑开的排在关门的时候，招呼客人的排在那一市里
  if (t.kind === 'serve') assert.ok(t.meal === 'lunch' ? e.at < 11 && e.until >= 14 : e.at < 17 && e.until >= 22, `${at}：时辰对不上${t.meal}`);
  else if (steps(e).every((q) => q.kind !== 'serve')) assert.ok(e.until <= 11 || (e.at >= 14 && e.until <= 17) || e.until >= 23, `${at}：${e.at}–${e.until} 撞上开门营业`);
}

test('任务：种类和参数都认得，地方都走得到，不和开门营业打架', () => {
  for (const e of E) for (const [name, o] of LIVES) {
    const v = cast(e, life(e, o));
    assert.ok(steps(v).length >= 1 && steps(v).length <= 5, e.id);
    steps(v).forEach((t, i) => check(t, `${e.id}（${name}）第 ${i + 1} 步`, v));
  }
});

test('小游戏接着前头选的走：石头掏出来就不掉了，他在家才有他煮的那碗，横批是谁写的有人提', () => {
  const by = (id) => E.concat(J).find((e) => e.id === id), opts = (id, s) => { const o = by(id).task.opts; return typeof o === 'function' ? o(s) : o || {}; };
  const s = world(15, { seen: 1 });
  s.days.pick.stone = 0;
  assert.notEqual(opts('scale', s).stone, false, '当没看见，石头就还在兜里');
  s.days.pick.stone = 1;
  assert.equal(opts('scale', s).stone, false, '叫他掏出来了');
  for (const id of ['exam', 'imitate']) { assert.ok(!opts(id, world(31, {})).home, id); assert.equal(opts(id, world(31, { home: true })).home, true, id); }
  const text = (banner) => { const q = world(8, {}); q.days.pick.couplet = 2; q.days.pick.banner = banner; return said(run(q, by('couplet').done, 0)).map((l) => l.text).join('|'); };
  assert.match(text(0), /积善人家庆有余/, '写的那副念得出来');
  assert.match(text(1), /横批/); assert.doesNotMatch(text(0), /横批/);
});

test('三娘真让了三位：让了，她就慢一点', () => {
  const e = E.find((q) => q.id === 'rival'), s = world(3, {}), pace = (k) => { s.days.pick.yield = k; return e.task.rival.pace; };
  G.state = s;
  assert.ok(pace(1) < pace(0));
});

test('全村的长桌：桌子摆在走得到的一溜空地上，两边都坐得下人', () => {
  const t = E.find((e) => e.id === 'longtable').table, on = (x, y) => reach(x, y, 30);
  assert.ok(t && t.w >= 10, '桌子要够长');
  for (let x = t.at[0]; x < t.at[0] + t.w; x++) assert.ok(on(x, t.at[1]), `[${x}, ${t.at[1]}] 摆不下`);
  let seats = 0;
  for (const dy of [-1, 1]) for (let x = t.at[0]; x < t.at[0] + t.w; x++) if (on(x, t.at[1] + dy)) seats++;
  assert.ok(seats >= Object.keys(L.CAST).length, `只坐得下 ${seats} 位`);
  assert.ok(on(Math.floor(t.at[0] + t.w / 2), t.at[1] + 1), '给她留的座在外边正中，得走得到');
});

test('玩法天天换：同一种玩法不连着两天，三十天里用全了', () => {
  const kind = (e) => { const t = steps(e)[0]; return t.kind + (t.mode || t.game || ''); }, used = new Set();
  for (const e of E) for (const t of steps(e)) used.add(t.kind + ':' + (t.mode || t.game || ''));
  for (let i = 1; i < E.length; i++) assert.notEqual(kind(E[i]), kind(E[i - 1]), `${E[i - 1].id} 和 ${E[i].id} 一样`);
  for (const g of GAMES) assert.ok(used.has('play:' + g), '没用上小游戏 ' + g);
  for (const m of MODES) assert.ok(used.has('gather:' + m), '没用上 ' + m);
  for (const k of ['serve:', 'carry:', 'catch:', 'cook:']) assert.ok(used.has(k), '没用上 ' + k);
});

// ---------- 礼 ----------

function gift(g, at) {
  for (const k of Object.keys(g)) assert.ok(['coins', 'lot', 'item', 'wood', 'stone', 'decor', 'wear', 'rep'].includes(k), `${at}：礼 ${k}`);
  for (const k of ['coins', 'lot', 'wood', 'stone', 'rep']) if (g[k] != null) assert.ok(Number.isInteger(g[k]) && g[k] > 0, `${at}：${k}＝${g[k]}`);
  for (const id of Object.keys(g.item || {})) { assert.ok(isItem(id), `${at}：没有 ${id}`); assert.ok(Number.isInteger(g.item[id]) && g.item[id] > 0 && g.item[id] <= 12, at); }
  for (const id of [].concat(g.decor || [])) assert.ok(DECOR.includes(id) || (G.FURNITURE && G.FURNITURE[id]), `${at}：没有家具 ${id}`);
  for (const id of [].concat(g.wear || [])) assert.ok(WEAR.includes(id), `${at}：没有衣裳 ${id}`);
}

test('礼：照总日程给；金币跟着家底慢慢涨；签八支上下，不连着给', () => {
  const FIXED = { 4: ['wear', 'padded'], 9: ['decor', 'kid_drawing'], 13: ['decor', 'old_kite'], 19: ['wear', 'sundress'], 20: ['decor', 'firefly_jar'], 27: ['decor', 'wine_jar'], 29: ['decor', 'snowman'], 30: ['decor', 'village_photo'] };
  let last = 0, lots = 0, lotDay = 0;
  for (const e of E) {
    gift(e.gift, e.id);
    assert.ok(e.gift.coins >= last, `${e.id} 的金币比前一天少`);
    last = e.gift.coins;
    if (e.gift.lot) { assert.equal(e.gift.lot, 1); assert.ok(e.day - lotDay > 1, '连着两天给签'); lots++; lotDay = e.day; }
    if (FIXED[e.day]) assert.equal(e.gift[FIXED[e.day][0]], FIXED[e.day][1], e.id);
  }
  const at = (day) => E.find((e) => e.day === day).gift;
  assert.equal(at(3).lot, 1, '第 3 天头一支签');
  assert.deepEqual([at(8).decor, at(8).wear], ['couplet', 'newyear']);
  assert.ok(at(2).coins === 60 && at(15).coins === 800 && at(30).coins === 3000);
  assert.ok(lots >= 7 && lots <= 9, `一共 ${lots} 支签`);
});

test('当天放开了什么，用一句话说一声', () => {
  for (const day of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13]) { const e = E.find((q) => q.day === day); assert.ok(e.open, `第 ${day} 天没说`); }
  for (const e of E) if (e.open) assert.ok(e.open.length <= 44 && !/[。]$/.test(e.open), `${e.id}：${e.open}`);
  assert.match(E.find((e) => e.day === 10).open, /厨师/);
  assert.match(E.find((e) => e.day === 6).open, /羊肉/);
});

// ---------- 街坊的委托 ----------

test('委托：十六张以上，话短，跟着小馆的级数走', () => {
  assert.ok(J.length >= 16, `只有 ${J.length} 张`);
  const ids = J.map((e) => e.id);
  assert.equal(new Set(ids.concat(E.map((e) => e.id))).size, ids.length + E.length);
  every(J, (e, part, list, at) => {
    const n = said(list).length;
    if (part === 'talk') assert.ok(n >= 2 && n <= 5, `${at}：${n} 句`);
    else assert.ok(n >= 1 && n <= 4, `${at}：${n} 句`);
  });
  for (const e of J) {
    const low = world(31, {}), a = { coins: e.gift.coins || 0, goal: steps(e)[0].goal || 0 };
    steps(e).forEach((t, i) => check(t, `${e.id} 第 ${i + 1} 步（低）`, e)); gift(e.gift, e.id);
    assert.ok(low);
    world(31, { max: true });
    steps(e).forEach((t, i) => check(t, `${e.id} 第 ${i + 1} 步（满）`, e)); gift(e.gift, e.id);
    assert.ok((e.gift.coins || 0) >= a.coins && (steps(e)[0].goal || 0) >= a.goal, e.id + ' 级数高了反倒少');
  }
  assert.ok(new Set(J.map((e) => steps(e)[0].kind + (steps(e)[0].mode || steps(e)[0].game || ''))).size >= 12, '玩法不够花');
  assert.ok(new Set(J.map((e) => e.who)).size >= 9, '来的人不够多');
});

test('委托：一年四季、老少存档，哪天都凑得出两张以上合适的', () => {
  for (const o of [{}, { max: true, home: true, camel: true }]) for (let day = 31; day < 31 + 24; day++) {
    const s = world(day, o), ok = J.filter((e) => !e.when || e.when(s) || e.alt);
    assert.ok(ok.length >= 10, `第 ${day} 天只有 ${ok.length} 张`);
  }
});

// ---------- 照着开门的钟点 ----------

test('招呼客人的：午市 11–14 点、晚市 17–22 点，客人一个钟头十来位；数目够比一阵，又不用一晚上都绷着', () => {
  const all = [];
  for (const max of [false, true]) { world(31, { max }); for (const e of E.concat(J)) for (const t of steps(e)) if (t.kind === 'serve') all.push({ e, at: `${e.id}（${max ? '满级' : '一级'}）`, t: { meal: t.meal, goal: t.goal, foe: t.rival && t.rival.pace }, tip: t.tip }); }
  assert.ok(all.length >= 8);
  for (const { e, at, t } of all) {
    assert.ok(t.goal >= 12, `${at}：${t.goal} 位，半个钟头就到了`);
    assert.ok(t.goal <= (t.meal === 'lunch' ? 30 : 50), `${at}：${t.goal} 位，人少的日子凑不齐`);
    if (t.meal === 'dinner') assert.ok(e.at <= 14, `${at}：${e.at} 点才来找人，17 点一开门就没空说话了`);
    if (t.foe) { const h = t.goal / t.foe; assert.ok(h >= 3.4 && h <= 4.2, `${at}：对头 ${h.toFixed(1)} 个钟头就满了`); }
  }
  // 说了让三位，一晚上五个钟头，真少接三位
  const s = world(3), foe = E.find((e) => e.id === 'rival').task.rival, pace = (k) => { s.days.pick.yield = k; return foe.pace; };
  assert.ok(Math.abs((pace(0) - pace(1)) * 5 - 3) < 0.01, `差 ${((pace(0) - pace(1)) * 5).toFixed(1)} 位`);
});

test('没赶上的话，几点说都对：没碰上面、店里忙了一晚上也说得通；上午的不说天黑，下午的不说天已经黑了', () => {
  every(E.concat(J), (e, part, list, at) => {
    if (part !== 'late') return;
    const words = said(list).map((l) => l.text).join('');
    if (steps(e).some((t) => t.kind === 'serve')) assert.doesNotMatch(words, /清静|冷清|这么几位|没几位|没客人/, at);
    if (e.until <= 14) assert.doesNotMatch(words, /傍晚|天黑|天都黑|夜里|半夜/, at);
    else if (e.until <= 17) assert.doesNotMatch(words, /天都黑|天黑了|夜里|半夜/, at);
  });
});

test('说到天气，和当天的天是一回事：下雨的日子不说太阳，晴天不说正下着；由头是躲雨的那天提得到雨', () => {
  let rainy = 0;
  for (const e of E) {
    const s = world(e.day, e.day > 24 ? { home: true, seen: 1 } : { seen: 1 }), words = [];
    G.Year.clear(s);
    for (const i of [0, 1]) for (const [part, lines] of parts(cast(e, s))) if (part !== 'late') words.push(...said(run(s, lines, i)).map((l) => l.text));
    const sky = G.Year.sky(s), all = words.join('');
    if (sky === '小雨') { rainy++; assert.doesNotMatch(all, /太阳(站|晒|底下|一晒)|大晴天|晒衣裳/, `${e.id}：第 ${e.day} 天下着雨`); }
    if (sky === '晴天') assert.doesNotMatch(all, /站在雨里|下着[^，。]*雨|雨丝/, `${e.id}：第 ${e.day} 天是晴天`);
    if (G.Crowd && G.Crowd.of(s, e.day).id === 'rain') assert.match(all, /雨/, `${e.id}：今天的由头是躲雨`);
  }
  assert.ok(rainy >= 4, '这些日子本来就有几天下雨');
});

test('长桌：下午就吃完的，先天黑、点上灯，灯芯才跳', () => {
  const s = world(30, { home: true, seen: 1 }), e = E.find((q) => q.day === 30), last = (clock) => { s.clock = clock; return said(run(s, e.done, 0)).slice(-2).map((l) => l.text); };
  assert.match(last(15)[0], /天黑.*灯/);
  assert.match(last(15)[1], /灯芯跳了一下/);
  assert.doesNotMatch(last(20)[0], /天黑/);
  assert.match(last(20)[1], /灯芯跳了一下/);
});

// ---------- 真的演一遍 ----------

test('引擎接得住：第 2 天到第 30 天，天天推得开门、说得上话', () => {
  for (const e of E) {
    const s = world(e.day, e.day > 24 ? { home: true, seen: 1 } : { seen: 1 }), heard = [];
    G.Days.show = (lines, done) => { heard.push(...said(run(s, lines, 0))); done(); };
    s.daily.fired = { am: 1, pm: 1, cat: 1, fair: 1, lunch: 1, dinner: 1, lunchShut: 1, dinnerShut: 1 };
    s.clock = e.at;
    G.Days.morning(s);
    assert.equal(s.daily.event.id, e.id, `第 ${e.day} 天`);
    G.Sim.init(s); G.Home.reset();
    const at = G.map.spots.home;
    G.Actor.place(G.player, at.x, at.y);
    for (let t = 0; t < 12 && s.daily.event.st !== 'on'; t += 1 / 30) G.Sim.update(1 / 30);
    assert.equal(s.daily.event.st, 'on', e.id + ' 没开口');
    assert.ok(heard.length >= 5, e.id);
    assert.ok(G.Days.card(s), e.id + ' 没有横幅');
  }
  G.Days.show = null;
});

// ---------- 真的做一遍 ----------

const TILE = G.TILE, gap = (q) => Math.hypot(q.x - G.player.x, q.y - G.player.y), cell = (q) => ({ x: Math.floor(q.x / TILE), y: Math.floor(q.y / TILE) });
/** 照平常的脚程走一步，绕开房子往 to 去；没有要去的地方就站着。 */
let way = null, re = 0, still = 0;
function stride(to) {
  const p = G.player;
  if (!to) return G.Sim.steer(0, 0);
  const at = cell(p), goal = cell(to);
  if ((re -= 1 / 30) <= 0) { re = 0.2; way = G.Path.find(G.map, at.x, at.y, goal.x, goal.y); }
  const n = way && way.find((q) => Math.hypot(q.x * TILE + 8 - p.x, q.y * TILE + 8 - p.y) > 7), d = way && way.length > 1 && n ? { x: n.x * TILE + 8, y: n.y * TILE + 8 } : to;
  if (gap(d) < 2) G.Sim.steer(0, 0); else G.Sim.steer(d.x - p.x, d.y - p.y);
}
/** 会做的菜里挑一道对路的；没有对路的，什么都行。 */
const dish = (s, t) => { const can = G.DISH_ORDER.filter((k) => G.Cooking.unlocked(s, k)); return (t.dish && can.includes(t.dish) && t.dish) || (t.hint && can.find((k) => G.Orders.match(t.hint, k))) || can[0]; };
/** 眼下这一步该往哪儿走；顺手把灶上、桌边、水里的事做了（那些另有测试）。 */
function chore(s, t, clock) {
  const D = G.Days, live = D.props.filter((q) => !['got', 'out', 'tail'].includes(q.st)), near = (list) => list.sort((a, b) => gap(a) - gap(b))[0], tick = Math.floor(clock * 30), every3 = tick % 90 === 0;
  if (t.kind === 'gather') {
    if (t.mode === 'fly') { const it = near(live), close = it && gap(it) < 44; still = close ? still + 1 / 30 : 0; if (still > 3.5) still = -1; return close && still >= 0 ? null : it; }      // 走近了就站住，等它飘过来；等不来再挪两步
    const spot = D.spot();
    return near(live.filter((q) => q.st !== 'air' || q.t < 1)) || (spot && { x: spot.x * TILE + 8, y: (spot.y + 1) * TILE + 8 });
  }
  if (t.kind === 'carry') {
    if (D.now().hold) return near(live);
    if (!s.dishes[dish(s, t)]) s.dishes[dish(s, t)] = 6;                                                             // 台上有菜
    const at = near(G.map.restaurant.pickup.map((c) => ({ x: c.x * TILE + 8, y: c.y * TILE + 8 }))), n = D.near();
    if (n && n.target.load) G.Sim.act();
    return at;
  }
  if (t.kind === 'cook' && every3) G.bus.emit('wok:done', { id: dish(s, t), grade: 2 });
  // 客人两秒来一位：一个钟头十六七位，照一包的客流
  if (t.kind === 'serve') { s.clock = Math.max(s.clock, t.meal === 'lunch' ? 11.5 : 17.5); if (tick % 60 === 0) G.bus.emit('customer:served', { customer: { kind: 'traveler', x: 0, y: 0 }, id: G.DISH_ORDER[0], bonus: {} }); }
  if (t.kind === 'catch' && every3) G.bus.emit('fish:caught', { sp: 'crucian', n: 1, cm: 30 });
  if (t.kind === 'place') s.home.put.push({ id: 'stool', x: 1, y: 1 });
  if (t.kind === 'give') { s.inv[t.item] = t.goal; if (gap(D.folk.a) < 24) G.Sim.act(); return { x: D.folk.a.x, y: D.folk.a.y + 14 }; }
  if (t.kind === 'wear') { const id = Object.keys(G.CLOTHES)[0]; s.bazaar.clothes[id] = 1; s.bazaar.wear = id; }
  return null;
}
/** 从开口到收尾走一遍，返回每一步用了几秒。 */
function play(e, o) {
  const old = (day) => { const q = world(day, Object.assign({ seen: 1, home: !e.day || e.day > 24, farm: !e.day }, o)); if (!e.day) q.buildings.garden = Math.max(1, q.buildings.garden); return q; };
  let day = e.day || 31;
  if (!e.day && e.when) while (!e.when(old(day))) assert.ok(++day < 56, e.id + ' 哪天都轮不到');                          // 委托：头一个合适的日子
  const s = old(day), legs = [];
  if (e.day) G.Days.morning(s); else { s.daily.event.id = e.id; }
  s.daily.fired = { am: 1, pm: 1, cat: 1, fair: 1, lunch: 1, dinner: 1, lunchShut: 1, dinnerShut: 1 };
  s.clock = e.at;
  assert.equal(s.daily.event.id, e.id);
  G.Sim.init(s); G.Home.reset();
  G.Actor.place(G.player, G.map.spots.home.x, G.map.spots.home.y);
  let at = -1, t0 = 0;
  for (let t = 0; t < 300; t += 1 / 30) {
    const v = s.daily.event, step = steps(e)[v.step];
    if (v.st === 'done' || v.st === 'late') { if (at >= 0) legs.push(t - t0); break; }
    if (v.st === 'on') { if (v.step !== at) { if (at >= 0) legs.push(t - t0); at = v.step; t0 = t; } if (step) stride(chore(s, step, t)); else { const g = G.Days.guide(s); stride(g && !g.hush ? g : null); } }
    G.Sim.update(1 / 30);
  }
  G.Sim.steer(0, 0);
  return { s, st: s.daily.event.st, legs };
}

test('每件都做得成，跑腿不费工夫：新村子、盖满的村子，机器人照平常的脚程各走一遍', () => {
  for (const e of E.concat(J)) for (const max of [false, true]) {
    const at = `${e.id}（${max ? '盖满了' : '新村子'}）`, { st, legs } = play(e, { max }), all = legs.reduce((a, b) => a + b, 0);
    if (process.env.LEGS) console.error(at, st, legs.map((n) => n.toFixed(0)).join(' + '), '=', all.toFixed(0), '秒');
    assert.equal(st, 'done', at + ' 没做成');
    assert.ok(all < 130, `${at} 用了 ${all.toFixed(0)} 秒`);
  }
});

test('开渔那天比抓鱼：老周一分多钟凑够三米，手生的人（六十来秒）赢得了，磨蹭就输', () => {
  const t = E.find((e) => e.id === 'openseason').task, sec = t.goal / t.rival.pace * G.SEC_PER_HOUR;
  assert.ok(sec > 75 && sec < 90, `老周要 ${sec.toFixed(0)} 秒`);
});

test('学里歇课的日子，不来说今天学里的事：送饭、讲南瓜都挑上学的日子', () => {
  const days = (id, o) => { const e = J.find((q) => q.id === id), out = []; for (let d = 31; d < 55; d++) if (e.when(world(d, o))) out.push(d); return out; };
  const back = { max: true, home: true };
  for (const id of ['lunchbox', 'heavy']) {
    assert.ok(days(id, back).length >= 2, `${id} 只有 ${days(id, back).length} 天来`);
    for (const d of days(id, back)) assert.equal(G.Zhou.off(world(d, back)), false, `${id}：第 ${d} 天歇课`);
  }
  assert.ok(days('heavy', { max: true }).length > days('heavy', back).length, '他没回来以前没有歇课一说，南瓜熟着就来');
});

test('街坊要菜：自己种过、又正当季的才来要；没开地的人碰不上', () => {
  world(31, {});
  const list = J.filter((e) => e.task.kind === 'give');
  assert.ok(list.length >= 4, `只有 ${list.length} 张`);
  const seen = {};
  for (const e of list) {
    const s = world(31, {});
    assert.equal(e.when(s), false, e.id + '：还没开地');
    G.Farm.start(s);
    assert.equal(e.when(s), false, e.id + '：没种过');
    for (const id of G.Farm.ORDER) s.farm.got[id] = 1;
    for (let d = 31; d < 55; d++) { s.day = d; if (e.when(s)) (seen[G.Year.season(s)] || (seen[G.Year.season(s)] = new Set())).add(e.id); }
  }
  for (const q of ['spring', 'summer', 'autumn', 'winter']) assert.ok(seen[q] && seen[q].size >= 1, q + ' 没人来要菜');
});
