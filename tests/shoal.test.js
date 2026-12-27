'use strict';
// 稀罕的鱼汛：水车转起来以后，寻常的汛不来了，隔两三天来一趟难得的。规则在 js/village/shoal.js。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, grown } = require('./helpers');

const E = G.Events, DT = 0.05, NEW = ['daoyu', 'shiyu', 'sisai', 'wuyu'];
const near = (a, b) => Math.abs(a - b) < 1e-6;

/** 水车、起网机都转着，手上三齿钢叉的一局，第 day 天早上，今天起只来稀罕的。 */
function wheeled(day = 9, seed, tier = 3) {
  const s = grown(day, seed);
  Object.assign(s.buildings, { workshop: tier, wheel: 1, net: 1, pier: 3 });
  s.run.from = day;
  s.clock = 6;
  G.Sim.init(s);
  return s;
}
/** 不跑世界，只把日子一天天翻过去：晚上定明天的，早上定鱼宴那份。 */
function turn(s) {
  E.settle(s);
  s.day++;
  s.daily = G.newDaily(s.day);
  s.clock = 6;
  G.Feast.plan(s);
  E.morning(s);
}
/** 只推进汛和鱼。 */
function run(seconds, cond) {
  let t = 0;
  while (t < seconds && !(cond && cond())) {
    E.update(DT, G.Sim.ctx);
    G.Fishing.update(DT, G.Sim.ctx);
    t += DT;
  }
  return t;
}
/** 今天就来这么一趟：more 换掉定好的几项。 */
function book(s, more) {
  s.run.plan = Object.assign({ day: s.day, key: 'am', at: 8.5, kind: 'river', cls: 'season', waves: [['daoyu', 3], ['daoyu', 3]], king: 0, out: 0, got: 0 }, more);
  return s.run.plan;
}

// ---------- 什么时候换过来 ----------

test('水车、起网机少一架：普通的汛照旧，一天两趟；存档里那一格一个字也不动', () => {
  for (const have of [{ wheel: 0, net: 0 }, { wheel: 3, net: 0 }, { wheel: 0, net: 2 }]) {
    const s = grown(9);
    Object.assign(s.buildings, have);
    s.clock = 6;
    G.Sim.init(s);
    assert.equal(E.rare(s), false);
    assert.equal(E.timetable(s).filter((x) => x.kind === 'run').length, 2);
    run(2);
    E.settle(s);
    E.morning(s);
    assert.deepEqual(s.run, E.blank(), JSON.stringify(have));
  }
});

test('水车和起网机都转起来，当天还照旧，第二天起换成稀罕的；头一趟第二天就来', () => {
  const s = grown(9);
  s.clock = 6;
  G.Sim.init(s);
  s.buildings.wheel = 1;
  run(0.2);
  assert.equal(s.run.from, 0, '海里的还没有机器捞');
  s.buildings.net = 1;
  run(0.2);
  assert.equal(E.rare(s), false, '今天的已经说好了，不收回');
  assert.equal(E.timetable(s).filter((x) => x.kind === 'run').length, 2);
  assert.equal(s.run.from, 10);
  turn(s);
  assert.equal(E.rare(s), true);
  const list = E.timetable(s).filter((x) => x.kind === 'run');
  assert.equal(list.length, 1);
  assert.ok(list[0].rare, '头一趟不用等');
});

test('造起网机以前就说清楚：跟水车都转起来，普通的汛就不来了；造好了的不再啰嗦', () => {
  assert.match(G.buildingEffect('net', 1), /普通的鱼汛就不来了，老周改盯稀罕的/);
  assert.doesNotMatch(G.buildingEffect('net', 2), /鱼汛/);
  assert.doesNotMatch(G.buildingEffect('net', 1, true), /鱼汛/);
  assert.doesNotMatch(G.buildingEffect('wheel', 1), /鱼汛/);
});

test('半夜才完工的起网机：早上醒来那天还照旧，再过一天才换', () => {
  const s = grown(9);
  Object.assign(s.buildings, { wheel: 1, net: 0 });
  E.settle(s);
  s.buildings.net = 1;                   // 睡着的时候完的工
  s.day = 10; s.daily = G.newDaily(10); s.clock = 6;
  E.morning(s);
  assert.equal(s.run.from, 11);
  assert.equal(E.rare(s), false);
});

test('还空着手的，机器都有了也先不换：稀罕的鱼空手抓不住', () => {
  const s = grown(9);
  Object.assign(s.buildings, { workshop: 0, wheel: 1, net: 1 });
  s.clock = 6;
  G.Sim.init(s);
  run(0.2);
  assert.equal(s.run.from, 0);
  s.buildings.workshop = 1;
  run(0.2);
  assert.equal(s.run.from, 10);
});

test('以前的存档：两样都有的读进来当天就是新规矩，今天那趟也用同一副骰子定；过了钟点的不补', () => {
  const s = grown(20);
  Object.assign(s.buildings, { workshop: 4, wheel: 5, net: 5 });
  s.clock = 6;
  delete s.run;
  const a = G.deserialize(G.serialize(s)), b = G.deserialize(G.serialize(s));
  assert.equal(a.run.from, 20);
  assert.equal(E.rare(a), true);
  assert.deepEqual(a.run, b.run);
  assert.ok(E.today(a), '头一趟当天就来');
  assert.deepEqual(G.deserialize(G.serialize(a)).run, a.run, '再存再读，还是那一趟');
  s.clock = 16.9;
  const late = G.deserialize(G.serialize(s));
  assert.equal(E.today(late), null, '过了钟点');
  assert.equal(late.run.n, 0);
  E.settle(late);
  assert.equal(late.run.plan.day, 21, '明天一定来');
  s.buildings.net = 0;
  assert.deepEqual(G.deserialize(G.serialize(s)).run, E.blank());
});

test('坏了的存档收拾干净，不拦着玩', () => {
  const s = grown(20);
  Object.assign(s.buildings, { workshop: 4, wheel: 5, net: 5 });
  for (const bad of [{ from: 5, plan: { day: 20, waves: 'x' } }, { from: 5, plan: { day: 20, key: 'am', at: 9, kind: 'river', cls: 'few', waves: [['nope', 3]] } }, { from: 5, bag: ['x', 1], seen: { nope: 3 }, news: ['nope'], lost: { sp: 'nope', n: 2 } }, 7, null]) {
    s.run = bad;
    const q = G.deserialize(G.serialize(s));
    assert.equal(E.today(q) && q.run.plan.waves === 'x', E.today(q) ? false : null);
    assert.deepEqual([q.run.bag, q.run.news, q.run.lost], [q.run.bag.filter((c) => ['season', 'sea', 'few'].includes(c)), [], null]);
    G.Sim.init(q);
    run(0.5);
    E.settle(q);
  }
});

// ---------- 几天来一趟 ----------

/** 翻 days 天，记下每一趟。 */
function year(days, set, seed) {
  const s = wheeled(9, seed);
  for (const id of ['salt_hairtail', 'croaker_noodle', 'urchin_rice', 'flyfish_ball', 'squirrel_grouper', 'pepper_sailfish']) s.known[id] = 1;
  if (set) set(s);
  const list = [];
  for (let i = 0; i < days; i++) {
    turn(s);
    if (s.day === 24) s.tale.home = 24;                // 他回来了，下午不用去渡口等
    const p = E.today(s);
    if (p) { p.got = 1; for (const [sp] of p.waves) if (NEW.includes(sp)) s.run.seen[sp] = s.day; }
    if (p && p.cls !== 'feast') list.push(Object.assign({ season: G.Year.season(s) }, JSON.parse(JSON.stringify(p))));
  }
  return list;
}

test('平均两三天一趟，一天最多一趟；连着四天没来，第五天一定来', () => {
  const list = year(1000), gaps = list.slice(1).map((p, i) => p.day - list[i].day), mean = G.sum(gaps) / gaps.length;
  assert.ok(Math.min(...gaps) >= 1 && Math.max(...gaps) <= 5, `隔 ${Math.min(...gaps)}–${Math.max(...gaps)} 天`);
  assert.ok(mean > 2.2 && mean < 3, `平均隔 ${mean.toFixed(2)} 天`);
  for (let k = 1; k <= 5; k++) assert.ok(gaps.includes(k), `有隔 ${k} 天的`);
});

test('三类都轮得到：连着来八趟里少不了哪一类；四种时令稀客一年到头都见得着', () => {
  const list = year(1000), share = (c) => list.filter((p) => p.cls === c).length / list.length;
  for (const c of ['season', 'sea', 'few']) assert.ok(share(c) > 0.2, `${c} 占 ${Math.round(share(c) * 100)}%`);
  for (let i = 0; i + 8 <= list.length; i++) assert.equal(new Set(list.slice(i, i + 8).map((p) => p.cls)).size, 3, `第 ${i} 趟起`);
  const turns = {};                                    // 第几个季节 -> 来过没有
  for (const p of list) (turns[Math.floor((p.day - 3) / 6)] = turns[Math.floor((p.day - 3) / 6)] || []).push(p);
  for (const k of Object.keys(turns).slice(1, -1)) assert.ok(turns[k].some((p) => p.cls === 'season'), `第 ${k} 个季节没见着当季的`);
  const mine = { spring: 'daoyu', summer: 'shiyu', autumn: 'sisai', winter: 'wuyu' };
  for (const p of list) for (const [sp] of p.waves) if (NEW.includes(sp)) assert.equal(sp, mine[p.season], '过了季的不来');
});

test('都在关着门的时候：早上赶在早市开门前过完，下午等午市的客人走了再来、赶在晚市前过完；钟点是整十分', () => {
  for (const tide of [0, 1]) {
    const seen = new Set();
    for (const p of year(600, (s) => { if (tide) s.perks.tide = 1; })) {
      const end = p.at + E.lasts(p.waves.length);
      assert.ok(p.key === 'am' ? p.at >= 8.3 && end <= 10 : p.at >= 15.1 && p.at <= 16 && end <= 16.61, `${p.key} ${p.at.toFixed(2)}–${end.toFixed(2)}`);      // 三点十分，十天里有九天店里已经没有等菜的
      assert.ok(near(p.at * 6, Math.round(p.at * 6)), `${p.at} 不是整十分`);
      seen.add(p.key + p.at.toFixed(2));
    }
    assert.ok(seen.size >= 5, [...seen].join());
  }
});

test('两波六成、三波四成；一趟六到十二条；走河走海各归各', () => {
  const list = year(1000).filter((p) => p.key === 'pm' || p.cls), three = list.filter((p) => p.waves.length === 3).length / list.length;
  assert.ok(list.every((p) => p.waves.length === 2 || p.waves.length === 3));
  assert.ok(three > 0.3 && three < 0.52, `三波的占 ${Math.round(three * 100)}%`);
  for (const p of list) {
    const n = G.sum(p.waves.map((w) => w[1]));
    assert.ok(n >= 6 && n <= 12, `${p.cls} 来了 ${n} 条`);
    for (const [sp, k] of p.waves) {
      assert.ok(p.cls === 'sea' ? k >= 3 && k <= 4 : k >= 2 && k <= 3, `${sp} 一波 ${k} 条`);
      assert.equal(p.kind, ['daoyu', 'shiyu', 'sisai', 'trout'].includes(sp) ? 'river' : 'sea', sp);
    }
  }
  assert.ok(list.some((p) => p.cls === 'sea' && new Set(p.waves.map((w) => w[0])).size > 1), '远海来的，一波一种');
});

test('头一回没抓着的时令稀客，这一季里下一趟还是它', () => {
  const s = wheeled(9);
  let n = 0;
  for (let k = 0; k < 6 && n < 2; k++) {
    s.run.last = s.day - 9;
    turn(s);
    if (G.Year.season(s) !== 'spring') break;
    assert.equal(E.today(s).cls, 'season');
    n++;
  }
  assert.ok(n >= 2);
});

test('渔具不够、还没学会做的不来：一把竹叉也有时令稀客可等', () => {
  for (const p of year(200, (s) => { s.buildings.workshop = 1; })) assert.equal(p.cls, 'season', '竹叉够不着远海来的');
  const mid = year(300, (s) => { s.buildings.workshop = 2; for (const id of Object.keys(s.known)) delete s.known[id]; s.known.salt_hairtail = 1; });
  for (const p of mid) for (const [sp] of p.waves) assert.ok(NEW.includes(sp) || sp === 'hairtail', sp);
  assert.ok(mid.some((p) => p.cls === 'sea'));
  const low = year(200, (s) => { s.buildings.stove = 3; });
  assert.ok(low.every((p) => p.cls !== 'few'), '灶台还做不了龙虾，来了也白来');
});

test('端午一定来，三波；河灯许了「年年有鱼」一定来；都在早上', () => {
  for (let seed = 1; seed < 4; seed++) {
    const s = wheeled(9, seed);
    while (G.Year.of(s, s.day + 1) !== 17) turn(s);
    s.run.last = s.day;                                // 今天刚来过
    turn(s);
    assert.equal(E.today(s).waves.length, 3);
    assert.equal(E.today(s).key, 'am');
    while (G.Year.of(s, s.day + 1) !== 22) turn(s);
    s.run.last = s.day;
    s.wish = 'fish';
    turn(s);
    assert.equal(E.today(s) && E.today(s).key, 'am');
  }
});

test('鱼信签把机会翻一倍', () => {
  const often = (on) => year(1000, (s) => { if (on) s.cards.on.run = 9999; }).length;
  const a = often(false), b = often(true);
  assert.ok(b > a * 1.4, `${a} 趟变 ${b} 趟`);
});

test('听涛：每一波多一条，别的一样不变——哪天来、几点、来谁、几波', () => {
  const plain = year(400), tide = year(400, (s) => { s.perks.tide = 1; });
  assert.ok(plain.length > 100);
  assert.deepEqual(tide.map((p) => Object.assign(p, { waves: p.waves.map(([sp, n]) => [sp, n - 1]) })), plain);
});

test('不管有没有听涛、鱼信、河灯愿，端午也好，鱼宴备料也好，波数只会是两波或三波', () => {
  for (const tide of [0, 1]) for (const wish of [0, 1]) for (const card of [0, 1]) {
    const s = wheeled(9, 7), met = { feast: 0, dragon: 0, wish: 0, plain: 0 };
    if (tide) s.perks.tide = 1;
    if (card) s.cards.on.run = 9999;
    for (let i = 0; i < 400; i++) {
      s.wish = wish && i % 5 === 0 ? 'fish' : '';
      const asked = s.wish;
      turn(s);
      const p = E.today(s);
      if (!p) continue;
      met[p.cls === 'feast' ? 'feast' : G.Year.run(s) ? 'dragon' : asked ? 'wish' : 'plain']++;
      assert.ok([2, 3].includes(p.waves.length), `第 ${s.day} 天（${JSON.stringify({ tide, wish, card, cls: p.cls })}）来了 ${p.waves.length} 波`);
    }
    for (const k of ['feast', 'dragon', 'plain'].concat(wish ? 'wish' : [])) assert.ok(met[k] > 3, `${k} 才 ${met[k]} 趟，没量着`);
  }
  // 老存档头一回打开，正赶上端午
  const old = grown(20);
  Object.assign(old.buildings, { workshop: 4, wheel: 5, net: 5 });
  old.perks.tide = 1;
  while (G.Year.of(old) !== 17) old.day++;
  old.clock = 6;
  delete old.run;
  assert.equal(E.today(G.deserialize(G.serialize(old))).waves.length, 3);
});

test('他回来那天，下午要去渡口等：只排早上', () => {
  for (let seed = 1; seed < 6; seed++) {
    const s = wheeled(21, seed);
    while (G.Year.nth(s, s.day + 1) !== G.Year.DAYS) turn(s);
    s.run.last = s.day - 9;
    turn(s);
    assert.equal(E.today(s).key, 'am');
  }
});

test('头天晚上就定死：存档重开、日结界面上存的，都是那一趟', () => {
  const s = wheeled(9, 3);
  s.run.last = 4;                                      // 明天一定来
  s.clock = 22.5;
  G.Sim.sleep();
  const p = JSON.parse(JSON.stringify(E.omen(s)));
  assert.equal(p.day, 10);
  const snap = G.deserialize(G.serialize(G.Sim.snapshot()));
  assert.equal(snap.day, 10);
  assert.deepEqual(E.today(snap), p);
  G.Sim.nextDay();
  assert.deepEqual(E.today(s), p);
  assert.equal(E.omen(s), null, '明天的还没定');
  const again = G.deserialize(G.serialize(s));
  assert.deepEqual(E.today(again), p);
  const row = E.timetable(s).find((x) => x.kind === 'run');
  assert.deepEqual([row.from, row.sea], [p.at, p.kind === 'sea']);
});

// ---------- 来的那一趟 ----------

/** 把定好的这一趟放完，不去抓：返回 { fish 露过面的（按先后）, at 各自第几秒露面, log 事件, secs 一共多久 }。 */
function watch(s, look) {
  const seen = new Map(), log = record('run:start', 'run:wave', 'run:end', 'run:lost');
  let t = 0;
  G.fish.length = 0;
  s.clock = E.today(s).at;
  const secs = run(120, () => {
    t += DT;
    for (const f of G.fish) if (f.run && !seen.has(f.id)) seen.set(f.id, { f, t });
    if (look) look();
    return !E.run && t > 1;
  });
  return { fish: [...seen.values()].map((q) => q.f), at: [...seen.values()].map((q) => q.t), log, secs };
}

test('到了钟点就来，一波一波隔八九秒，每一波来之前喊一声；日程写着几点几点就几点来', () => {
  const s = wheeled(9);
  const p = book(s, { waves: [['daoyu', 3], ['daoyu', 2], ['daoyu', 3]] });
  s.clock = p.at - 0.02;
  run(0.3);
  assert.equal(E.run, null, '没到点');
  const { fish, at, log, secs } = watch(s);
  assert.equal(log[0].evt, 'run:start');
  assert.deepEqual([log[0].p.rare, log[0].p.kind, log[0].p.waves, log[0].p.sp], [true, 'river', 3, 'daoyu']);
  assert.deepEqual(log.filter((e) => e.evt === 'run:wave').map((e) => [e.p.i, e.p.n]), [[1, 3], [2, 3]], '头一波就是开场那一声');
  const first = [0, 1, 2].map((i) => at[fish.findIndex((f) => f.run.wave === i)]);
  for (const i of [1, 2]) assert.ok(first[i] - first[i - 1] > 8 && first[i] - first[i - 1] < 9.5, `第 ${i + 1} 波隔了 ${(first[i] - first[i - 1]).toFixed(1)} 秒`);
  assert.equal(s.daily.fired.am, 1);
  assert.ok(secs / G.SEC_PER_HOUR <= E.lasts(3), `${secs.toFixed(1)} 秒，比说好的长`);
  run(3);
  assert.equal(log.filter((e) => e.evt === 'run:start').length, 1, '一天就一趟');
});

test('压轴的是大个头，够今天货船要的；自己长不到那么大的，由追着鱼群来的大家伙收尾', () => {
  const cases = [['river', 'daoyu'], ['river', 'shiyu'], ['river', 'sisai'], ['sea', 'wuyu'], ['river', 'trout'], ['sea', 'lobster'], ['sea', 'tuna'], ['sea', 'hairtail'], ['sea', 'croaker'], ['sea', 'flyfish'], ['sea', 'urchin'], ['sea', 'grouper']];
  for (const tier of [1, 2, 3]) for (const [kind, sp] of cases) for (const seed of [1, 2]) {
    if (G.FISH[sp].tier > tier || (kind === 'sea' && sp !== 'wuyu' && tier < 2)) continue;
    const s = wheeled(9, seed, tier);
    book(s, { kind, waves: [[sp, 3], [sp, 3]] });
    const { fish } = watch(s), last = fish[fish.length - 1];
    assert.ok(last.big, `${sp} 的最后一条`);
    assert.ok(G.Fishing.sizeOf(last) >= G.Boat.size(s), `${tier} 档 ${sp}：最后一条 ${last.sp} ${G.Fishing.sizeOf(last)} 厘米，货船要 ${G.Boat.size(s)}`);
    assert.ok(last.def.tier <= tier, `${last.sp} 抓不住`);
    assert.ok(fish.length === 6 || (fish.length === 7 && last.sp !== sp), `${sp} 来了 ${fish.length} 条`);
  }
});

test('今天有稀罕的汛，货船才要大鱼；没有的日子要四样鱼', () => {
  const s = wheeled(9);
  s.run.plan = null; s.clock = 8.01;
  G.Boat.update(s);
  assert.equal(s.daily.boat.list[2].kind, 'mix');
  s.daily.boat.list = [];
  book(s);
  G.Boat.update(s);
  assert.equal(s.daily.boat.list[2].kind, 'big');
  assert.equal(s.daily.boat.list[2].cm, G.Boat.size(s));
});

test('鱼一路在水里；到了站的地方跟前慢下来，每一条都在圈里待上好几秒，不躲在桥和码头底下', () => {
  for (const [kind, sp, tier] of [['river', 'daoyu', 1], ['river', 'trout', 3], ['sea', 'wuyu', 1], ['sea', 'grouper', 2]]) {
    const s = wheeled(9, 5, tier), at = E.STAND[kind], tool = G.tool(s), inside = {};
    book(s, { kind, waves: [[sp, 3], [sp, 3]] });
    assert.ok(G.Actor.goTo(G.player, G.map, at.x, at.y), '站得上去');
    G.Actor.place(G.player, at.x, at.y);
    const { fish } = watch(s, () => {
      for (const f of G.fish) {
        if (!f.run || f.out) continue;
        assert.ok(!G.Fishing.onLand(f), `${f.sp} 在 ${(f.x / 16).toFixed(1)},${(f.y / 16).toFixed(1)}`);
        if (G.Fishing.inRange(G.player, f.x, f.y, tool) && !G.Fishing.hidden(f)) inside[f.id] = (inside[f.id] || 0) + DT;
      }
    });
    for (const f of fish) assert.ok(inside[f.id] >= 3.5, `${kind} ${tier} 档：${f.sp} 只在圈里 ${(inside[f.id] || 0).toFixed(1)} 秒`);
  }
});

/** 汛里抓到一条：直接过规矩那一层，不比手快。 */
function take(s, f) { G.fish.splice(G.fish.indexOf(f), 1); G.addItem(s, f.sp, f.big ? 3 : 1, true); E.hit(s, f); }

test('一波一条不漏，多送一条；漏了一条就没有；平常就在水里的鱼不算数', () => {
  const s = wheeled(9);
  book(s, { waves: [['shiyu', 3], ['shiyu', 3]] });
  s.glow = 0;
  const log = record('run:bonus', 'run:end');
  let left = 1;
  run(0.1);
  s.clock = 8.5;
  run(120, () => {
    for (const f of G.fish.slice()) {
      if (!f.run || f.out || f.age < 1) continue;
      if (f.run.wave === 1 && left) { left--; f.out = true; continue; }
      take(s, f);
    }
    return !E.run && s.daily.fired.am;
  });
  const bonus = log.filter((e) => e.evt === 'run:bonus');
  assert.deepEqual(bonus.map((e) => [e.p.sp, e.p.wave]), [['shiyu', 0]]);
  assert.equal(log.at(-1).p.caught, 5);
  assert.equal(log.at(-1).p.total, 6);
  assert.ok(s.glow >= 15, '抓一条添一点渔火');
  const q = wheeled(9);
  book(q); q.clock = 8.5;
  run(0.2);
  const was = E.run.caught;
  E.hit(q, G.Fishing.add('carp', 200, 330));
  assert.equal(E.run.caught, was);
});

test('头一回抓到新鱼，那道菜就会做了；只有汛里才有的，平常抓不到，渔夫、货船、鱼宴都不碰', () => {
  const s = wheeled(9);
  for (const [sp, dish] of [['daoyu', 'daoyu_wonton'], ['shiyu', 'shiyu_steam'], ['sisai', 'sisai_soup'], ['wuyu', 'wuyu_roe']]) {
    assert.ok(G.RECIPES[dish].needs[sp]);
    assert.equal(G.Cooking.learnt(s, dish), false);
    book(s, { waves: [[sp, 3], [sp, 3]] });
    s.daily.fired = {}; s.clock = 8.5;
    run(3);
    take(s, G.fish.find((f) => f.sp === sp));
    assert.ok(G.Cooking.unlocked(s, dish), G.RECIPES[dish].name);
    assert.equal(s.run.seen[sp], 9);
    run(120, () => !E.run);
    assert.equal(G.Fishing.reachable(s, sp), false);
    assert.equal(G.Fishing.targetCounts(12, s)[sp], undefined);
    assert.ok(!G.Boat.pool(s).includes(sp));
  }
  assert.deepEqual(s.run.news, ['daoyu', 'shiyu', 'sisai', 'wuyu']);
});

test('拉锯输了：外头来的一溜烟跑掉，不留在河里；赢了照样算一条', () => {
  const s = wheeled(9);
  book(s, { waves: [['shiyu', 3], ['shiyu', 3]] });
  s.clock = 8.5;
  G.Actor.place(G.player, 13, 21);
  for (const win of [false, true]) {
    run(20, () => G.fish.some((q) => q.run && !q.out && q.y > 20.5 * 16));
    const f = G.fish.find((q) => q.run && !q.out && q.y > 20.5 * 16);
    G.fish.splice(0, G.fish.length, f);
    f.big = true; f.k = 1.7;
    G.player.cooldown = 0;
    const at = G.Fishing.aim(G.player, f);
    G.Fishing.strike(G.Sim.ctx, at.x, at.y);
    for (let t = 0; t < 1 && !G.Fight.cur; t += DT) G.Fishing.update(DT, G.Sim.ctx);
    assert.ok(G.Fight.cur, '大个头要拉一阵');
    const was = E.run.caught;
    if (win) G.Fight.cur.pull = 99.9; else G.Fight.cur.tension = 99.9;
    G.Fight.hold = true;
    for (let t = 0; t < 1 && G.Fight.cur; t += DT) G.Fight.update(DT);
    assert.equal(E.run.caught, was + (win ? 1 : 0));
    run(2);
    assert.ok(!G.fish.includes(f), win ? '收下了' : '跑远了');
  }
  assert.doesNotThrow(() => G.Fishing.shoo(), '水面让东西占了去，汛里的鱼不用收');
});

// ---------- 没赶上 ----------

test('一条没抓着：当班的渔夫替她拦下两三条，回头说一声，菜也会做；没请渔夫就只说错过了', () => {
  for (const hired of [true, false]) {
    const s = wheeled(9);
    s.residents = hired ? [{ id: 1, name: '阿拙', look: 1, house: 'house1', job: 'fisher' }] : [];
    book(s);
    const { log } = watch(s);
    run(0.2);
    const lost = log.find((e) => e.evt === 'run:lost');
    assert.ok(lost);
    assert.equal(log.filter((e) => e.evt === 'run:end').length, 0);
    if (hired) {
      assert.ok(lost.p.n === 2 || lost.p.n === 3);
      assert.deepEqual([lost.p.sp, lost.p.who, s.inv.daoyu], ['daoyu', '阿拙', lost.p.n]);
      assert.ok(G.Cooking.unlocked(s, 'daoyu_wonton'));
    } else assert.deepEqual([lost.p.n, s.inv.daoyu || 0], [0, 0]);
    assert.equal(s.run.lost, null, '说过就不再说');
  }
});

test('人在外头：等她半个钟头，回来还赶得上；再晚就算错过了，回到村里才说', () => {
  const s = wheeled(9);
  s.residents = [{ id: 1, name: '阿拙', look: 1, house: 'house1', job: 'fisher' }];
  const log = record('run:start', 'run:lost');
  book(s);
  G.Town.at = 'sand';
  s.clock = 8.6;
  E.update(DT, G.Sim.ctx);
  assert.equal(s.daily.fired.am, undefined);
  G.Town.at = '';
  E.update(DT, G.Sim.ctx);
  assert.equal(log.length, 1, '赶上了');
  G.Town.at = 'sand';
  E.away();
  assert.equal(E.run, null);
  s.daily.fired = {}; s.run.lost = null; s.inv.daoyu = 0;
  book(s);
  s.clock = 9.1;
  E.update(DT, G.Sim.ctx);
  assert.equal(s.daily.fired.am, 1);
  assert.ok(s.inv.daoyu >= 2, '放进家里的鱼篓，不在她背上');
  E.update(DT, G.Sim.ctx);
  assert.equal(log.length, 1, '人还没回来，先不说');
  G.Town.at = '';
  E.update(DT, G.Sim.ctx);
  assert.equal(log.at(-1).evt, 'run:lost');
});

test('还没来就去睡了，也算没赶上；第二天早上说', () => {
  const s = wheeled(9);
  s.residents = [{ id: 1, name: '阿拙', look: 1, house: 'house1', job: 'fisher' }];
  book(s, { key: 'pm', at: 15 });
  s.clock = 14.2;
  E.settle(s);
  assert.ok(s.inv.daoyu >= 2);
  assert.equal(s.run.lost.who, '阿拙');
});

test('正游着的时候这一趟没了着落（日子换了）：作罢，画面照走，水里的自己游走', () => {
  const s = wheeled(9, 5);
  book(s);
  s.clock = 8.5;
  run(20, () => G.fish.some((f) => f.run));
  assert.ok(E.run && E.run.rare);
  s.day++;
  s.daily = G.newDaily(s.day);
  run(12);
  assert.equal(E.run, null);
  assert.ok(!G.fish.some((f) => f.run && !f.out));
});

test('放到一半存了档：读回来接着放后面几波，抓过的还算数；都放完了的不再来', () => {
  const s = wheeled(9);
  book(s, { waves: [['daoyu', 3], ['daoyu', 3], ['daoyu', 3]] });
  s.clock = 8.5;
  run(5, () => G.fish.some((f) => f.run && f.age > 1));
  take(s, G.fish.find((f) => f.run));
  run(12, () => s.run.plan.out === 2);
  s.clock = 8.9;
  const back = (q) => { const t = G.deserialize(G.serialize(q)); G.Sim.init(t); return t; };
  const a = back(s), log = record('run:start', 'run:end', 'run:lost');
  run(1);
  assert.deepEqual([...new Set(G.fish.filter((f) => f.run).map((f) => f.run.wave))], [2]);
  assert.equal(E.run.caught, 1);
  run(60, () => !E.run);
  assert.deepEqual(log.map((e) => e.evt), ['run:start', 'run:end']);
  assert.equal(a.run.lost, null);
  s.run.plan.out = 3;
  const b = back(s);
  run(1);
  assert.equal(E.run, null);
  assert.equal(b.daily.fired.am, 1);
});

// ---------- 鱼宴备料的小汛 ----------

test('鱼宴快到的两天，没有稀客就来一趟主题鱼的小汛；有稀客就让给稀客；头天晚上不说「稀客」', () => {
  let small = 0, rare = 0;
  for (let seed = 1; seed < 5; seed++) {
    const s = wheeled(9, seed);
    for (let i = 0; i < 40; i++) {
      const q = E.omen(s);
      assert.ok(!q || q.cls !== 'feast');
      const was = { n: s.run.n, last: s.run.last };
      turn(s);
      const p = E.today(s), prep = G.Feast.phase(s) === 'prep', theme = G.Feast.run(s);
      if (!prep) { assert.ok(!p || p.cls !== 'feast'); continue; }
      if (!p) { assert.equal(theme, null, '沙滩上的、远海的不成汛'); continue; }
      if (p.cls !== 'feast') { rare++; continue; }
      small++;
      assert.equal(p.kind, theme.kind);
      for (const [sp, n] of p.waves) { assert.ok(theme.fish.includes(sp)); assert.ok(n >= 4 && n <= 5); }
      assert.ok(p.waves.length >= 2 && p.waves.length <= 3);
      assert.deepEqual([s.run.last, s.run.n], [was.last, was.n], '不占稀客的份');
    }
  }
  assert.ok(small > 20 && rare > 5, `${small} 趟小汛，${rare} 回让给了稀客`);
});

test('一副存档连翻两遍早上，小汛也是同一趟', () => {
  const s = wheeled(9, 2);
  s.run.last = 9; s.run.n = 3;
  for (let i = 0; i < 12; i++) {
    E.settle(s);
    const a = G.deserialize(G.serialize(s)), b = G.deserialize(G.serialize(s));
    for (const q of [a, b]) { q.day++; q.daily = G.newDaily(q.day); q.clock = 6; G.Feast.plan(q); E.morning(q); }
    assert.deepEqual(a.run, b.run);
    s.day++; s.daily = G.newDaily(s.day); s.clock = 6; G.Feast.plan(s); E.morning(s);
  }
});

// ---------- 抓得着 ----------

/** 照真的来：世界一帧一帧走，大鱼自动拉上来。play(s) 每 react 秒动一下。 */
function live(s, react, play) {
  let t = 0, next = 0;
  while (t < 90) {
    G.Sim.update(1 / 30); t += 1 / 30;
    if (G.Fight.cur) { G.Fight.hold = G.Fight.cur.phase !== 'surge' && G.Fight.cur.tension < 80; continue; }
    if ((next -= 1 / 30) <= 0) { next = react; play(s); }
    if (s.daily.fired[s.run.plan.key]) break;
  }
  return t;
}
/** 今天这一趟马上就来，人已经站在岸边。 */
function onShore(kind, sp, tier, n = 3, at) {
  const s = wheeled(9, 4, tier), st = at || E.STAND[kind];
  s.daily.fired = { cat: 1 }; s.daily.boat.gone = true;
  book(s, { kind, waves: [[sp, n], [sp, n]], at: 8.5 });
  s.clock = 8.49;
  G.Actor.place(G.player, st.x, st.y);
  return s;
}

test('手指点在鱼身边就算点中，还替她瞄提前量：手慢的也抓得着八成', () => {
  for (const [kind, sp, tier, n] of [['river', 'daoyu', 1, 3], ['sea', 'wuyu', 1, 3], ['river', 'shiyu', 2, 3], ['sea', 'grouper', 2, 4], ['river', 'trout', 3, 3], ['sea', 'tuna', 3, 3], ['sea', 'urchin', 2, 4]]) {
    const s = onShore(kind, sp, tier, n), p = G.player, seen = new Set();
    live(s, 0.6, () => {
      const f = G.fish.filter((q) => q.run && !q.out && G.Fishing.inRange(p, q.x, q.y, G.tool(s))).sort((a, b) => b.x + b.y - a.x - a.y)[0];
      if (!f) return;
      seen.add(f.id);
      G.Sim.tap(f.x + G.randRange(-11, 11), f.y + G.randRange(-9, 9));
    });
    const total = G.sum(s.run.plan.waves.map((w) => w[1]));
    assert.ok(s.run.plan.got >= Math.floor(total * 0.8), `${sp} ${tier} 档：${total} 条抓到 ${s.run.plan.got} 条`);
  }
});

test('隔得远的，点一下就走过去、够得着了自己出手；动作键先抓快游走的那条', () => {
  const s = onShore('river', 'shiyu', 2, 3, { x: 17, y: 24 });
  live(s, 0.6, () => {
    const f = G.fish.find((q) => q.run && !q.out && q.y > 20 * 16 && q.y < 24 * 16);
    if (f && !G.player.intent) G.Sim.tap(f.x, f.y);
  });
  assert.ok(s.run.plan.got >= 3, `抓到 ${s.run.plan.got} 条`);
  const q = onShore('river', 'shiyu', 2);
  let first = null;
  live(q, 0.05, () => {
    const all = G.fish.filter((f) => f.run && !f.out && !G.Fishing.hidden(f) && G.Fishing.inRange(G.player, f.x, f.y, { range: G.tool(q).range - 0.2 }));
    if (first || all.length < 2) return;
    first = all.sort((a, b) => b.y - a.y)[0];
    const n = G.Sim.near();
    assert.deepEqual([n.kind, n.target === first], ['fish', true]);
    assert.match(n.label, /鲥鱼/);
  });
  assert.ok(first);
  const k = onShore('river', 'daoyu', 1);
  live(k, 0.3, () => { const n = G.Sim.near(); if (n && n.kind === 'fish' && n.target.run) G.Sim.act(); });
  assert.ok(k.run.plan.got >= 5, `只按动作键，抓到 ${k.run.plan.got} 条`);
});

test('站在岸边等稀客：动作键不领着人去追远处平常的鱼，跟前的照样抓；没有稀客的日子、人不在岸边，照旧', () => {
  const s = onShore('river', 'shiyu', 3), p = G.player, far = G.tool(s).range * 16 + 30;
  const put = (d) => { G.fish.length = 0; const f = G.Fishing.add('trout', p.x - 8, p.y - d); f.x = p.x - 8; f.y = p.y - d; return f; };
  const f = put(far), plan = s.run.plan;
  s.run.plan = null;
  assert.deepEqual([(G.Sim.near() || {}).kind, (G.Sim.near() || {}).target === f], ['far', true], '平常日子，走过去抓');
  s.run.plan = plan;
  assert.notEqual((G.Sim.near() || {}).kind, 'far', '快来了，站着等');
  s.clock = 8.5; G.Sim.update(1 / 30);
  assert.ok(E.run && E.run.rare);
  put(far);
  assert.notEqual((G.Sim.near() || {}).kind, 'far', '两波当中，站着等');
  put(20);
  assert.equal(G.Sim.near().kind, 'fish', '跟前的照样抓');
  G.Actor.place(p, 13, 27);
  put(far);
  assert.equal(E.shore.guide(s).hush, undefined, '走开了');
  assert.equal((G.Sim.near() || {}).kind, 'far', '走开了的，照旧');
});

test('快来了：箭头指到岸边，走过去就到；站在那儿等着就不指了；歇着的提前叫起来', () => {
  for (const kind of ['river', 'sea']) {
    const s = wheeled(9), at = E.STAND[kind];
    s.daily.fired = { cat: 1 }; s.daily.boat.gone = true; s.daily.event.st = 'done';      // 这一天别的事都不来打岔
    book(s, { kind, waves: [['daoyu', 3], ['daoyu', 3]], at: 9 });
    s.clock = 8;
    assert.equal(E.soon(s), null, '还早');
    s.clock = 8.6;
    assert.ok(E.soon(s));
    const g = G.Sim.guide();
    assert.deepEqual([Math.floor(g.x / 16), Math.floor(g.y / 16)], [at.x, at.y]);
    G.Sim.navigate(g);
    for (let t = 0; t < 12 && G.player.intent; t += 1 / 30) G.Sim.update(1 / 30);
    assert.deepEqual(G.Actor.tileOf(G.player), at);
    assert.equal(G.Sim.guide(), null, '到了，等着');
    s.clock = 8;
    let woke = null;
    G.bus.on('rest:end', (e) => { woke = woke || e; });
    G.Sim.rest();
    for (let t = 0; t < 40 && G.Sim.resting; t += 1 / 30) G.Sim.update(1 / 30);
    assert.equal(woke.why, 'run');
    assert.ok(s.clock < 9 && s.clock > 8.5, `${s.clock.toFixed(2)} 点叫的，还来得及走过去`);
    G.Sim.rest();
    for (let t = 0; t < 1; t += 1 / 30) G.Sim.update(1 / 30);
    assert.ok(G.Sim.resting, '叫过一回，再歇就不叫了');
    G.Sim.wake();
  }
});

// ---------- 谁也不会来要 ----------

const DISHES = ['daoyu_wonton', 'shiyu_steam', 'sisai_soup', 'wuyu_roe'];
/** 四样都到过手、四道菜都会做，灶台到顶。 */
function met(s, stove = 5) {
  s.buildings.stove = stove;
  for (const sp of NEW) s.run.seen[sp] = s.day;
  for (const id of DISHES) s.known[id] = 1;
  return s;
}
const guest = (more) => { const c = Object.assign({ state: 'wait', want: '', hint: '', order: null, patience: 50, patienceMax: 60, stage: '', table: G.customers.length }, more); G.customers.push(c); return c; };

test('四道新菜跟着灶台涨价，灶台到顶和旗鱼排差不多；归在河里、海里两类', () => {
  const s = met(wheeled(20));
  const top = G.basePrice(s, 'pepper_sailfish');
  for (const id of DISHES) assert.ok(Math.abs(G.basePrice(s, id) / top - 1) < 0.12, `${G.RECIPES[id].name} ${G.basePrice(s, id)}，旗鱼排 ${top}`);
  s.buildings.stove = 3;
  for (const id of DISHES) assert.ok(G.basePrice(s, id) < top * 0.7, '灶台没到顶，卖不到那个价');
  assert.deepEqual(DISHES.map(G.Cooking.kind), ['river', 'river', 'river', 'sea']);
});

test('要点名才上：只说个大概的客人、厨师补货、旅行团都不动稀罕的鱼', () => {
  const s = met(wheeled(20));
  Object.assign(s.inv, { daoyu: 6, veg: 20, spice: 20, rice: 20 });
  for (const id of G.RECIPE_ORDER) s.craft[id] = 99;
  G.customers.length = 0;
  const loose = guest({ hint: 'soup' });
  assert.equal(G.Orders.plan(s).at.get(loose).stage, 'lack', '来碗热汤：不拿刀鱼去煮');
  s.dishes.daoyu_wonton = 1;
  assert.equal(G.Orders.ready(s, loose), '', '台上那碗也留给点名的');
  assert.notEqual(G.Orders.plan(s).at.get(loose).id, 'daoyu_wonton');
  const named = guest({ want: 'daoyu_wonton' });
  assert.equal(G.Orders.plan(s).at.get(named).stage, 'ready');
  G.customers.length = 0;
  s.dishes = {};
  assert.equal(G.Residents.chefCook(s), null, '没人点，厨师不动');
  guest({ want: 'daoyu_wonton' });
  assert.equal(G.Orders.next(s).id, 'daoyu_wonton', '点了才做');
  G.customers.length = 0;
  Object.assign(s.inv, { crucian: 6 });
  s.open = true; s.clock = 12; s.daily.fired = { cat: 1 };
  s.cards.on = [{ id: 'tour', until: s.day + 1 }];
  E.tour = null;
  for (let t = 0; t < 40 && !E.tour; t++) { E.update(DT, G.Sim.ctx); s.clock += 0.1; }
  if (E.tour) assert.ok(!DISHES.includes(E.tour.ask), E.tour.ask);
});

test('签上挑一道菜、送一箱料，试菜，今天爱点的：都不会挑到稀罕的鱼', () => {
  const s = met(wheeled(20));
  Object.assign(s.inv, { daoyu: 6, wuyu: 6, veg: 20, spice: 20 });
  s.cards.only = '';
  G.CARDS.only.begin(s);
  assert.ok(s.cards.only && !DISHES.includes(s.cards.only), s.cards.only);
  const out = {};
  G.CARDS.pie.now(s, out);
  assert.ok(Object.keys(out.got).length && !NEW.some((sp) => out.got[sp]));
  for (let d = 9; d < 60; d++) { s.day = d; assert.ok(!DISHES.some((id) => G.Crowd.likes(s, id)), `第 ${d} 天爱点的`); }
  const items = G.Lab.items(s);
  assert.ok(items.includes('veg') && !NEW.some((sp) => items.includes(sp)), '下错了锅就白瞎一条');
});

test('连过四十天，存档里除了鱼汛自己那一格，没有一处向她要这四种鱼、这四道菜', () => {
  const s = met(wheeled(9));
  Object.assign(s.buildings, { market: 2, pier: 3, house1: 2, house2: 2 });
  s.coins = 5e5;
  const asks = [];
  for (let i = 0; i < 40; i++) {
    for (const clock of [6.5, 8.2, 12, 18]) {
      s.clock = clock;
      G.Sim.update(DT);
      s.run.plan = null; E.run = null;
      const text = JSON.stringify([s.daily, s.boat, s.feast, s.quests, s.bazaar, s.cards, s.tale, s.booking].filter(Boolean));
      const hit = [...NEW, ...DISHES].filter((id) => text.includes(`"${id}"`));
      if (hit.length) asks.push(`第 ${s.day} 天 ${clock} 点：${hit}`);
    }
    G.Booking.offer(s).forEach((o) => { if (DISHES.includes(o.dish)) asks.push(`订桌 ${o.dish}`); });
    G.Sim.dayOver = false;
    G.Sim.sleep();
    if (!G.Sim.dayOver) { s.daily.event.st = 'done'; G.Sim.sleep(); }
    G.Sim.nextDay();
  }
  assert.deepEqual(asks, []);
});
