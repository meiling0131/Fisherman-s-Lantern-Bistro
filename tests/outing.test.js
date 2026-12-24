'use strict';
// 外头的玩法：一片一片打开、坡、挖、采、换、脚力、景。写在登记里的 out，哪处要用就写哪几样。
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record, sampleTown } = require('./helpers');

const O = G.Outing, T = 16, HOUR = G.SEC_PER_HOUR;
/** 东头一道墙隔出「后山」，只留第 20 行一个口子，拦着一块石头。 */
const rows = sampleTown().map.rows.map((r, y) => (y > 0 && y < 27 && y !== 20 ? r.slice(0, 31) + '^' + r.slice(32) : r));
const OUT = {
  areas: { hill: '后山', camp: '营地', ride: '灰灰' },
  curios: { chip: { name: '碎片', all: 3 }, bell: { name: '铃铛', all: 1 } },
  talks: [
    { id: 'go', who: 'a', when: (s, me) => Object.keys(me.heard).length >= 3, lines: [['街坊a', '你上去看看。']], open: 'hill' },
    { id: 'want', who: 'b', when: (s, me) => !!me.open.hill, ask: { veg: 2 }, lines: [['街坊b', '够了。']], give: { cumin: 3 }, open: 'camp' },
    { id: 'last', who: 'b', when: (s, me) => !!me.said.want && me.been > 1, lines: [['街坊b', '又来了。']] },
    { id: 'teach', who: 'c', when: (s, me) => !!me.said.want, ask: { loach: 2 }, lines: [['街坊c', '我教你。']], give: { chili_loach: 1 }, news: '灰灰认你了', open: 'ride' },
  ],
  slopes: [{ id: 'run', name: '后山的坡', area: 'hill', path: [[600, 60], [520, 110], [640, 170], [520, 230], [640, 290], [600, 350]], w: 26, gem: '石子', mix: ['line', 'hop', 'fly'], prize: { cumin: 1 } }],
  dig: {
    name: '挖宝', n: 3, at: { '': [[5, 20], [9, 20], [13, 20], [17, 20], [21, 20]], hill: [[34, 18], [36, 24], [39, 18]] },
    loot: [{ it: 'cumin', n: 2, w: 9 }, { it: 'chip', w: 1, pity: 2 }, { it: 'bell', w: 1, pity: 4, when: (s, me) => me.bag.chip >= 3 }],
  },
  wild: [{ item: 'veg', each: 2, n: 2, at: { hill: [[33, 23], [35, 25], [40, 23]] } }],
  swap: { every: 3, area: 'camp', offers: [{ want: { veg: 2 }, give: { cumin: 3 } }, { want: { grilled_fish: 1 }, give: { chili: 2 } }, { want: { chip: 1 }, give: { stool: 1 } }, { want: { wood: 5 }, give: { spice: 4 } }] },
  mount: { kind: 'camel', name: '灰灰', at: [6, 22], speed: 1.6 },
  sights: [
    { id: 'top', name: '后山顶', at: [35, 3], area: 'hill', say: '看得见海。' }, { id: 'pond', name: '水边', at: [20, 13], say: '水是绿的。' },
    { id: 'moon', name: '月亮', at: [10, 24], night: true, say: '月亮很大。' },
  ],
  gift: 'stool',
  acts: { wall: { handy: (s, o) => ({ label: '看墙' + o.id }), use: (s, o) => { me(s).bag.wall = o.id; }, call: (s, o) => (me(s).bag.chip > 1 ? '补墙' : '') } },
};
G.Town.add('test', sampleTown({
  goods: { cumin: 9, chili: 8 }, out: OUT,
  map: {
    rows, wander: [[6, 8], [14, 8], [36, 12, 'hill']],
    things: [
      { kind: 'gate', act: 'gate', shut: 'hill', x: 31, y: 20, say: '石头堵着路。' },
      { kind: 'flag', act: 'slope', id: 'run', open: 'hill', x: 38, y: 2, stands: G.TownMap.at([37, 3]) },
      { kind: 'tent', act: 'swap', open: 'camp', x: 14, y: 23, w: 3, h: 2, tall: 20 },
      { kind: 'rugs', act: 'wall', id: 7, open: 'hill', x: 36, y: 16, tall: 9 },
    ],
  },
}));
G.Town.add('lake', sampleTown({ name: '有船的地方', games: {}, out: { dig: { name: '挖宝', n: 1, at: { '': [[5, 20]] }, loot: [{ it: 'cumin', w: 1 }] }, mount: { kind: 'skiff', name: '小船', at: [21, 11], speed: 1.2, boat: true } } }));

function begin(id, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 3, road: 3 });
  s.day = 9; s.tale.from = 1; s.side.free = 1; s.coins = 5000;
  G.Sim.init(s);
  s.clock = 12;
  assert.equal(G.Town.go(id || 'test'), true);
  return s;
}
/** 后山已经开了的一局。 */
function beyond(seed) { const s = begin('test', seed); s.towns.test.said.go = 9; O.open(s, 'hill'); return s; }
const run = (sec, dt = 1 / 60) => { for (let t = 0; t < sec - 1e-9; t += dt) G.Sim.update(dt); };
const put = (x, y) => { G.Actor.place(G.player, x, y); };
const things = (act) => G.map.objects.filter((o) => o.act === act);
const me = (s) => s.towns.test;
const reach = (x, y) => !!G.Path.find(G.map, 3, 11, x, y);
/** 站到这样东西跟前，按一下动作键。 */
function press(o) { const at = G.Map.standTile(G.map, o, G.player.x, G.player.y); put(at.x, at.y); return G.Sim.act(); }

// ---------- 一片一片打开 ----------

test('没开的那一片：口子堵着，那边的东西、宝、野菜都还没有', () => {
  const s = begin();
  assert.equal(things('gate').length, 1);
  assert.equal(reach(36, 12), false);
  assert.equal(things('slope').length + things('swap').length + things('wild').length, 0);
  assert.ok(things('dig').length === 3 && things('dig').every((o) => o.x < 31));
  assert.ok(G.map.spots.wander.every((p) => p.x < 31), '过路人不往那边走');
  const log = record('out:shut');
  put(30, 20);
  assert.equal(G.Sim.near().label, '看看');
  G.Sim.act();
  assert.equal(log[0].p.text, '石头堵着路。');
  assert.equal(O.isOpen(s, 'hill'), false);
});

test('有人开了口才打开：话只说一回，说完石头没了，那边的东西当场摆出来，地图还是那一张', () => {
  const s = begin(), map = G.map, log = record('out:open');
  assert.equal(O.wants(s, 'a'), null, '口味还没问够');
  for (const who of ['c', 'd']) G.Town.talk(s, who);
  G.Town.talk(s, 'e');
  assert.equal(O.wants(s, 'a').id, 'go');
  assert.match(G.Sim.guide().label, /街坊a/);
  assert.equal(G.Sim.guide().obj.id, 'a');
  press(things('folk').find((o) => o.id === 'a'));
  assert.equal(O.wants(s, 'a'), null);
  assert.deepEqual([me(s).open.hill, me(s).said.go], [9, 9]);
  assert.deepEqual(log.map((e) => [e.p.id, e.p.area, e.p.name]), [['test', 'hill', '后山']]);
  assert.equal(G.map, map);
  assert.equal(things('gate').length, 0);
  assert.ok(reach(36, 12) && things('slope').length === 1);
  assert.ok(G.map.spots.wander.some((p) => p.x === 36));
  assert.equal(me(s).heard.salt, undefined, '他的口味还没说，下回再问');
});

test('要东西的话：不够就还没有话说，照指路去弄；够了先拿背着的，给的礼背在身上', () => {
  const s = beyond();
  s.inv.veg = 1;
  assert.equal(O.wants(s, 'b'), null);
  Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
  Object.assign(s.known, { cumin_loach: 1 });
  me(s).trade = true;
  put(34, 24);
  const to = G.Sim.guide();
  assert.match(to.label, /1\/2/);
  assert.equal(to.obj.act, 'wild');
  G.addItem(s, 'veg', 1);
  assert.equal(O.wants(s, 'b').id, 'want');
  O.tell(s, O.wants(s, 'b'));
  assert.deepEqual([s.inv.veg, G.Town.pack.veg, G.Town.pack.cumin], [0, undefined, 3]);
  assert.ok(O.isOpen(s, 'camp'));
  assert.equal(O.wants(s, 'b'), null, '下回来了再说');
  me(s).been = 2;
  assert.equal(O.wants(s, 'b').id, 'last');
});

test('给的可以是手艺：当场学会；开的那一片不是去得了的地方，换一句说；要鱼的，指给她看哪儿有鱼', () => {
  const s = beyond(), log = record('recipe:found');
  me(s).said.want = 9; s.buildings.workshop = 1;
  Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
  s.known.cumin_loach = 1; me(s).trade = true;
  const to = G.Sim.guide();
  assert.equal(to.label, '银鳅 0/2');
  assert.equal(to.fish.sp, 'loach');
  G.addItem(s, 'loach', 2);
  let said = null;
  G.Days.show = (lines, done, opts) => { said = opts; done(); };
  O.tell(s, O.wants(s, 'c'));
  G.Days.show = undefined;
  assert.deepEqual([s.known.chili_loach, G.Town.pack.loach, said.open], [1, undefined, '灰灰认你了']);
  assert.deepEqual(said.gifts, [{ it: 'chili_loach', icon: 'chili_loach', name: '红油银鳅锅', n: 1 }]);
  assert.deepEqual(log.map((e) => e.p.id), ['chili_loach']);
  assert.ok(O.isOpen(s, 'ride'));
});

test('镇上自己的东西：怎么说、怎么用都照它写的；有事要做的，大按钮会指过去', () => {
  const s = beyond(), o = things('wall')[0];
  Object.assign(me(s).heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 });
  s.known.cumin_loach = 1; me(s).trade = true; me(s).said.want = 9; me(s).said.teach = 9;
  put(34, 18);
  assert.notEqual(G.Sim.guide().label, '补墙');
  me(s).bag.chip = 2;
  assert.equal(G.Sim.guide().label, '补墙');
  assert.equal(G.Sim.guide().obj, things('wall')[0]);
  put(36, 17);
  assert.equal(G.Sim.near().label, '看墙7');
  G.Sim.act();
  assert.equal(me(s).bag.wall, o.id);
});

test('话说到一半关了页面：那一片照样算开了，下回来路是通的；话没完人已经回了村，也不报错', (t) => {
  const s = begin(), old = G.Days.show, open = record('out:open');
  let done = null;
  t.after(() => { G.Days.show = old; });
  G.Days.show = (lines, end) => { done = end; };
  Object.assign(me(s).heard, { fresh: 1, hot: 1, sour: 1 });
  O.tell(s, O.wants(s, 'a'));
  assert.deepEqual([things('gate').length, open.length], [1, 0], '话没说完，石头还在');
  const kept = G.deserialize(G.serialize(s));
  assert.equal(kept.towns.test.open.hill, 9);
  done();
  assert.deepEqual([things('gate').length, open.length], [0, 1]);
  const s2 = begin();
  Object.assign(me(s2).heard, { fresh: 1, hot: 1, sour: 1 });
  O.tell(s2, O.wants(s2, 'a'));
  G.Town.back();
  assert.doesNotThrow(done);
  s2.clock = 12;
  G.Town.go('test');
  assert.equal(things('gate').length, 0);
});

test('开过的下回还开着；没有 out 的镇子照旧；老存档缺的补上', () => {
  const s = beyond();
  G.Town.back();
  const old = JSON.parse(G.serialize(s));
  for (const k of ['open', 'said', 'seen', 'bag', 'miss', 'best']) delete old.towns.sand[k];
  delete old.daily.out;
  const back = G.deserialize(JSON.stringify(old));
  assert.deepEqual(back.towns.sand, G.newState().towns.sand);
  assert.deepEqual(back.daily.out, {});
  s.clock = 12;
  G.Town.go('test');
  assert.equal(things('gate').length, 0);
  G.Town.back();
  s.clock = 12;
  G.Town.go('snow');
  assert.equal(things('dig').length + things('mount').length, 0);
  run(1);
});

// ---------- 坡 ----------

test('坡是一条匀匀的弯线，从头到尾一步两个像素；坡底站得住，走得回去', () => {
  beyond();
  const L = O.trail('run'), a = L.at(0), b = L.at(L.len);
  assert.ok(G.dist(a.x, a.y, 600, 60) < 1 && G.dist(b.x, b.y, 600, 350) < 1);
  for (let s = 4; s < L.len; s += 2) { const p = L.at(s - 2), q = L.at(s); assert.ok(Math.abs(G.dist(p.x, p.y, q.x, q.y) - 2) < 0.25); assert.ok(Math.abs(Math.hypot(q.tx, q.ty) - 1) < 1e-6); }
  assert.ok(reach(Math.floor(b.x / T), Math.floor(b.y / T)));
});

test('走到坡边上就滑下去，越滑越快；不碰摇杆也滑得到底，几秒的事，站在坡底', () => {
  beyond();
  const log = record('out:go', 'out:end');
  put(39, 3);
  G.Sim.steer(-1, 0.4);
  for (let i = 0; i < 90 && !O.run; i++) G.Sim.update(1 / 60);
  assert.ok(O.run, '走到边上，自己滑了');
  G.Sim.steer(0, 0);
  const v = [];
  let t = 0;
  while (O.run && t < 20) { v.push(O.run.v); G.Sim.update(1 / 60); t += 1 / 60; }
  assert.ok(t > 2 && t < 8, `滑了 ${t.toFixed(1)} 秒`);
  assert.ok(Math.max(...v) > v[0] * 2, `从 ${v[0]} 到 ${Math.max(...v)}`);
  assert.ok(G.dist(G.player.x, G.player.y, 600, 350) < 6);
  assert.ok(G.Map.walkable(G.map, Math.floor(G.player.x / T), Math.floor(G.player.y / T)));
  assert.deepEqual(log.map((e) => e.evt), ['out:go', 'out:end']);
  run(0.5);
  assert.equal(O.run, null, '坡底不会又滑起来');
});

test('推一下就有反应：往哪边推，人就往哪边让，出不了坡；往后仰慢一点，往前压快一点', () => {
  const aside = (x, y) => {
    beyond(); O.slide('run');
    for (let i = 0; i < 30; i++) G.Sim.update(1 / 60);
    const at = O.run.L.at(O.run.s), u = O.run.u;
    G.Sim.steer(at.nx * x + at.tx * y, at.ny * x + at.ty * y);
    for (let i = 0; i < 9; i++) G.Sim.update(1 / 60);
    return { du: O.run.u - u, v: O.run.v };
  };
  assert.ok(aside(1, 0).du > 8 && aside(-1, 0).du < -8, `${aside(1, 0).du} ${aside(-1, 0).du}`);
  assert.ok(aside(0, 1).v > aside(0, -1).v + 2);
  beyond(); O.slide('run');
  for (let i = 0; i < 900 && O.run; i++) { const at = O.run.L.at(O.run.s); G.Sim.steer(at.nx, at.ny); G.Sim.update(1 / 60); if (O.run) assert.ok(Math.abs(O.run.u) <= O.run.q.w); }
});

test('动作键是跳：跳起来过得了石头，撞上了慢一截、不丢东西；悬着的亮片跳起来才捡得到', () => {
  const one = (hop) => {
    beyond(); O.slide('run');
    const r = O.run, log = record('out:bump', 'out:gem');
    r.items = [{ kind: 'rock', s: 160, u: 0, z: 0 }, { kind: 'gem', s: 160, u: 0, z: 13 }];
    while (O.run && r.s < 230) {
      r.u = 0;
      if (hop && r.s > 125 && !r.air) { assert.equal(G.Sim.near().label, '跳'); G.Sim.act(); }
      G.Sim.update(1 / 60);
    }
    return { v: r.v, evt: log.map((e) => e.evt) };
  };
  const hit = one(false), over = one(true);
  assert.deepEqual(hit.evt, ['out:bump']);
  assert.deepEqual(over.evt, ['out:gem']);
  assert.ok(over.v > hit.v + 20);
});

test('路上摆的一天一个样，同一天不变；亮片都在路里头，头一段没有石头', () => {
  const s = beyond(), a = JSON.stringify(O.course(s, 'run')), L = O.trail('run');
  assert.equal(JSON.stringify(O.course(s, 'run')), a);
  const seen = new Set([a]);
  for (let d = 10; d < 20; d++) {
    s.day = d;
    const list = O.course(s, 'run');
    seen.add(JSON.stringify(list));
    for (const q of list) assert.ok(Math.abs(q.u) <= 26 && q.s > 0 && q.s < L.len);
    assert.ok(Math.min(...list.filter((q) => q.kind === 'rock').map((q) => q.s)) > 90);
    assert.ok(list.filter((q) => q.kind === 'gem').length >= 8);
  }
  assert.ok(seen.size > 4, `十一天里有 ${seen.size} 个样`);
});

test('滑到底按捡到的给：全捡到三份；一天里再滑，只补多出来的；最好的一回记下来', () => {
  const s = beyond(), log = record('out:end');
  const go = (share) => {
    O.slide('run');
    const r = O.run;
    r.n = Math.round(r.all * share); r.items = [];
    while (O.run) G.Sim.update(1 / 60);
    return log.at(-1).p;
  };
  assert.equal(go(0).got.cumin, undefined);
  assert.equal(go(0.6).got.cumin, 2);
  assert.equal(go(0.3).got.cumin, undefined, '不如刚才那趟，没有');
  assert.equal(go(1).got.cumin, 1);
  assert.equal(G.Town.pack.cumin, 3);
  assert.equal(me(s).best.run.n, O.course(s, 'run').filter((q) => q.kind === 'gem').length);
  assert.ok(log.at(-1).p.best);
  s.daily = G.newDaily(10); s.day = 10;
  assert.equal(go(1).got.cumin, 3, '换了一天又有');
});

test('滑到一半回了村：坡就算了，回来还是好好的', () => {
  const s = beyond();
  O.slide('run');
  run(0.5);
  G.Town.back();
  assert.equal(O.run, null);
  s.clock = 12;
  run(0.2);
});

// ---------- 挖 ----------

test('挖：一天几处，按一下接着挖三下；挖过的没了，明天换地方', () => {
  const s = begin(), log = record('out:hit', 'out:dug'), where = () => things('dig').map((o) => o.x + ',' + o.y).sort().join(' '), day9 = where();
  const o = things('dig')[0];
  press(o);
  assert.equal(log.length, 0, '还没挖下去');
  run(2);
  assert.deepEqual(log.map((e) => e.evt), ['out:hit', 'out:hit', 'out:hit', 'out:dug']);
  assert.equal(things('dig').length, 2);
  G.Town.back();
  s.clock = 12;
  G.Town.go('test');
  assert.equal(things('dig').length, 2, '今天挖过的，回来也没有');
  const days = new Set([day9]);
  for (let d = 10; d < 16; d++) { G.Town.back(); s.day = d; s.daily = G.newDaily(d); s.clock = 12; G.Town.go('test'); assert.equal(things('dig').length, 3); days.add(where()); }
  assert.ok(days.size > 2);
});

test('挖到一半走开就不挖了，那一处还在', () => {
  begin();
  press(things('dig')[0]);
  run(0.6);
  G.Sim.steer(1, 0);
  run(0.3);
  G.Sim.steer(0, 0);
  const log = record('out:dug');
  run(2);
  assert.equal(log.length, 0);
  assert.equal(things('dig').length, 3);
});

test('挖到什么：料背在身上，小玩意进匣子；稀罕的连着几回没有就一定有，集齐了不再出', () => {
  const s = begin('test', 5);
  const dig = () => { const e = record('out:dug'); G.map.objects.push(Object.assign({}, G.map.objects.find((o) => o.act === 'dig') || {}, { act: 'dig', kind: 'dig', x: 5, y: 20, w: 1, h: 1, i: 99 })); O.use(G.map.objects.at(-1)); run(2); return e[0].p; };
  let cumin = 0;
  const chips = [];
  for (let i = 0; i < 16; i++) { const e = dig(); if (e.it === 'cumin') cumin += e.n; if (e.it === 'chip') chips.push(i); }
  assert.equal(G.Town.pack.cumin, cumin);
  assert.ok(cumin > 0);
  assert.equal(me(s).bag.chip, 3);
  assert.ok(chips[0] <= 2 && chips[1] - chips[0] <= 3 && chips[2] - chips[1] <= 3, chips.join());
  assert.equal(me(s).bag.bell, 1, '碎片齐了才有铃铛');
  assert.equal(G.Town.pack.chip, undefined);
  assert.equal(O.have(s, 'chip'), 3);
  OUT.talks.push({ id: 'hang', who: 'a', ask: { bell: 1 }, lines: [] });
  try {
    me(s).bag.bell = 0; me(s).said.hang = 9;
    for (let i = 0; i < 12; i++) assert.equal(dig().it, 'cumin', '答应了人、交出去的也算有过，不会再挖到一个');
  } finally { OUT.talks.pop(); }
});

// ---------- 采 ----------

test('采：走过去就摘下来，今天摘过的没了，明天又长', () => {
  const s = beyond(), log = record('out:pick');
  assert.equal(things('wild').length, 2);
  const o = things('wild')[0];
  put(o.x, o.y);
  run(0.1);
  assert.deepEqual(log.map((e) => [e.p.item, e.p.n]), [['veg', 2]]);
  assert.equal(G.Town.pack.veg, 2);
  assert.equal(things('wild').length, 1);
  G.Town.back();
  s.day++; s.daily = G.newDaily(s.day); s.clock = 12;
  G.Town.go('test');
  assert.equal(things('wild').length, 2);
});

test('采：摘下来的也可以只是带在身上的小东西，嫩茶叶那样的，照样叫得出名字', () => {
  G.Town.add('leafy', sampleTown({ name: '有茶的地方', games: {}, out: { curios: { bud: { name: '嫩叶', all: 9 } }, wild: [{ item: 'bud', each: 2, n: 1, at: { '': [[30, 20]] } }] } }));
  const s = begin('leafy'), log = record('out:pick'), o = things('wild')[0];
  put(o.x, o.y);
  run(0.1);
  assert.deepEqual(log.map((e) => [e.p.item, e.p.n, e.p.name]), [['bud', 2, '嫩叶']]);
  assert.equal(s.towns.leafy.bag.bud, 2);
});

// ---------- 换 ----------

test('换：隔几天来一回，一天三样，拿东西换东西；一样一天换一回，菜也能拿来换', () => {
  const s = beyond();
  s.day = 10;
  O.open(s, 'camp');
  const days = [];
  for (let d = 10; d < 19; d++) { s.day = d; if (!O.due(s)) days.push(d); }
  assert.deepEqual(days, [10, 13, 16], '营地哪天开的，那天就有一队来');
  assert.equal(O.due(s, 'test'), O.due(s));
  s.day = days[0] + 1;
  assert.equal(O.due(s), 2);
  const seen = new Set();
  for (const d of days) { s.day = d; const list = O.offers(s); assert.equal(list.length, 3); list.forEach((q) => seen.add(q.i)); }
  assert.equal(seen.size, 4, '几回下来，样样都摆出来过');
  s.day = days.find((d) => { s.day = d; return O.offers(s).some((q) => q.want.grilled_fish); });
  const q = O.offers(s).find((x) => x.want.grilled_fish);
  assert.equal(O.trade(s, q.i), false, '没有烤鱼');
  s.dishes.grilled_fish = 2; s.fine.grilled_fish = 2;
  assert.equal(O.trade(s, q.i), true);
  assert.deepEqual([s.dishes.grilled_fish, s.fine.grilled_fish, G.Town.pack.chili], [1, 1, 2]);
  assert.equal(O.trade(s, q.i), false, '今天换过了');
  assert.equal(O.offers(s).find((x) => x.i === q.i).done, true);
  const log = record('ui:open');
  press(things('swap')[0]);
  assert.deepEqual(log[0].p, { panel: 'swap', id: undefined });
});

test('换家具、换木头也行', () => {
  const s = beyond();
  me(s).bag.chip = 1; s.wood = 6;
  const find = (k) => { for (let d = 9; ; d++) { s.day = d; const q = !O.due(s) && O.offers(s).find((x) => x.want[k]); if (q) return q.i; } };
  assert.equal(O.trade(s, find('chip')), true);
  assert.equal(s.home.own.stool, 1);
  assert.equal(me(s).bag.chip, 0);
  assert.equal(O.trade(s, find('wood')), true);
  assert.equal(s.wood, 1);
});

// ---------- 脚力 ----------

test('骑上去走得快，下来就停在那儿，不挡路；挖东西先下来，挖完又骑上', () => {
  begin();
  const o = things('mount')[0];
  assert.deepEqual([o.x, o.y, o.name], [6, 22, '灰灰']);
  assert.ok(G.Map.walkable(G.map, 6, 22));
  press(o);
  assert.ok(O.ride);
  assert.equal(things('mount').length, 0);
  const far = (sec) => { const x = G.player.x; G.Sim.steer(1, 0); run(sec); G.Sim.steer(0, 0); return G.player.x - x; };
  put(8, 24);
  const fast = far(1);
  assert.equal(G.Sim.near().label, '下来');
  G.Sim.act();
  assert.equal(O.ride, null);
  assert.equal(things('mount').length, 1);
  assert.ok(Math.abs(things('mount')[0].x * T + 8 - G.player.x) < 20);
  put(8, 24);
  assert.ok(Math.abs(fast / far(1) - 1.6) < 0.05);
  press(things('mount')[0]);
  press(things('dig')[0]);
  run(0.5);
  assert.equal(O.ride, null);
  run(2);
  assert.ok(O.ride, '挖完又骑上了');
});

test('路远，绕过去骑上还更快，大按钮就先领去骑上；近的不领，骑着的时候照旧', () => {
  const s = begin(), far = { x: 38 * T, y: 23 * T, label: '老远' }, close = { x: 9 * T, y: 13 * T, label: '跟前' };
  put(5, 14);
  const to = O.lift(far);
  assert.deepEqual([to.label, to.obj], ['骑上灰灰', things('mount')[0]]);
  assert.equal(O.lift(close), close);
  assert.equal(O.lift(Object.assign({ fish: {} }, far)).label, '老远', '叉鱼的不领');
  s.known.cumin_loach = 1; me(s).trade = true; Object.assign(me(s).heard, { sweet: 1, sour: 1, hot: 1, aroma: 1, salt: 1 }); me(s).said.go = me(s).said.want = me(s).said.teach = 1;
  O.open(s, 'hill');
  put(8, 22);
  assert.equal(G.Sim.guide().label, '骑上灰灰', '指路的一上来就问过它');
  press(G.Sim.guide().obj);
  assert.ok(O.ride);
  assert.equal(O.lift(far), far);
  O.reset(); G.Town.back(); s.clock = 12;
  G.Town.go('lake'); put(18, 11);
  assert.equal(O.lift(far), far, '船要靠岸上下，不替她拿主意');
});

test('骑着到坡顶：骆驼自己绕下来，在坡底等着', () => {
  beyond();
  press(things('mount')[0]);
  put(37, 3);
  O.slide('run');
  assert.equal(O.ride, null);
  while (O.run) G.Sim.update(1 / 60);
  assert.ok(G.dist(things('mount')[0].x * T + 8, things('mount')[0].y * T + 8, G.player.x, G.player.y) < 40);
});

test('船：站在岸边上得去，只在水上走，靠着岸才下得来', () => {
  begin('lake');
  const o = things('mount')[0];
  press(o);
  assert.ok(O.ride);
  assert.equal(G.map.terrain[11 * G.map.w + Math.floor(G.player.x / T)] >= G.T.SHALLOW, true, '人到了船上');
  G.Sim.steer(1, 0);
  run(6);
  G.Sim.steer(0, 0);
  const x = Math.floor(G.player.x / T);
  assert.equal(x, 26, `水面东头，停在 ${x}`);
  assert.equal(G.Sim.near().label, '上岸');
  G.Sim.act();
  assert.equal(O.ride, null);
  assert.equal(G.map.terrain[Math.floor(G.player.y / T) * G.map.w + Math.floor(G.player.x / T)], G.T.GRASS);
  assert.ok(reach(Math.floor(G.player.x / T), Math.floor(G.player.y / T)));
});

/** 坐着船，到了水中间。 */
function adrift() { const s = begin('lake'); press(things('mount')[0]); G.Actor.place(G.player, 23, 11); assert.ok(O.ride && O.ride.boat); return s; }
const dry = () => { const t = G.Actor.tileOf(G.player); return G.Map.walkable(G.map, t.x, t.y) && !G.Map.isWater(G.map, t.x, t.y); };

test('坐着船点岸上的东西：自己撑到最近的岸边，下了船走过去；大按钮领路也一样；点岸上的空地就是要上去走走', () => {
  adrift();
  const log = record('ui:open'), stall = things('market')[0];
  assert.equal(G.Sim.visit(stall), 'use');
  run(12);
  assert.deepEqual(log.map((e) => e.p.panel), ['market']);
  assert.ok(!O.ride && dry());
  const boat = things('mount')[0];
  assert.ok(boat && G.map.terrain[boat.y * G.map.w + boat.x] >= G.T.SHALLOW, '船停在水上');
  assert.ok(reach(...Object.values(G.Map.standTile(G.map, boat, G.player.x, G.player.y))), '回头还上得了船');
  adrift();
  G.Sim.navigate({ x: 40 * T + 8, y: 20 * T + 8, label: '去那边看看' });
  run(14);
  assert.ok(!O.ride && dry());
  assert.ok(G.dist(G.player.x, G.player.y, 40 * T + 8, 20 * T + 8) < 4);
});

test('坐着船点水面：没有鱼就撑过去，点着鱼才出手', () => {
  adrift();
  G.fish.length = 0;
  G.Sim.tap(25 * T + 8, 10 * T + 8);
  run(3);
  assert.ok(O.ride && G.dist(G.player.x, G.player.y, 25 * T + 8, 10 * T + 8) < 4, '近处的水面也过得去，不是叉一下');
  adrift();
  const sp = G.TOWNS.lake.fish, x = G.player.x + 20, y = G.player.y;
  G.fish.length = 0;
  G.Fishing.add(sp, x, y);
  G.Sim.tap(x, y);
  assert.ok(G.spears.length || G.player.swing > 0, '叉它');
});

test('水中间下不了船：动作键不写上岸，挖、采也不会把人留在水里；一路上开了新的一片，船还是船', () => {
  const s = adrift(), wet = () => { const t = G.Actor.tileOf(G.player); return G.Map.isWater(G.map, t.x, t.y); };
  const n = G.Sim.near();
  assert.ok(!n || n.label !== '上岸', n && n.label);
  G.map.objects.push({ kind: 'dig', act: 'dig', i: 9, x: 23, y: 10, w: 1, h: 1, flat: true, stands: [{ x: 23, y: 11 }] });
  O.use(G.map.objects[G.map.objects.length - 1]);
  run(3);
  assert.ok(O.ride || !wet(), '要么还在船上，要么站在岸上');
  adrift();
  O.relay(G.state);
  G.Sim.steer(1, 0); run(5); G.Sim.steer(0, 0);
  assert.equal(Math.floor(G.player.x / T), 26);
  assert.equal(G.Sim.near().label, '上岸');
});

test('一天几处可以看天；长在深水里的坐着船去摘：大按钮先领去上船，再一处一处撑过去', () => {
  const rows = sampleTown().map.rows.map((r, y) => (y < 9 || y > 14 ? r : r.slice(0, 20) + (y === 9 || y === 14 ? '~~~~~~~~' : '~wwwwww~') + r.slice(28)));
  G.Town.add('pond', sampleTown({ name: '有菱角的地方', games: {}, map: { rows }, out: {
    wild: [{ item: 'veg', each: 1, n: (s) => (s.daily.weather === '小雨' ? 2 : 1), at: { '': [[23, 11], [25, 12]] } }],
    mount: { kind: 'skiff', icon: 'boat', name: '小船', at: [20, 11], speed: 1.5, boat: true },
  } }));
  const s = begin('pond');
  Object.assign(s.towns.pond, { heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }, trade: true }); s.known.cumin_loach = 1;
  s.daily.weather = '晴';
  assert.equal(G.TownMap.build('pond', s).objects.filter((o) => o.act === 'wild').length, 1);
  s.daily.weather = '小雨'; O.relay(s);
  assert.equal(things('wild').length, 2);
  assert.equal(G.Sim.guide().label, '坐小船 · 摘蔬菜');
  G.Sim.navigate(G.Sim.guide());
  run(12);
  assert.ok(O.ride && O.ride.boat, '没上船');
  for (const n of [0, 1]) { assert.equal(G.Sim.guide().label, `摘蔬菜 ${n}/2`); G.Sim.navigate(G.Sim.guide()); run(5); }
  assert.deepEqual([things('wild').length, G.Town.pack.veg], [0, 2]);
  assert.doesNotMatch(G.Sim.guide().label, /蔬菜/);
  // 答应了人要这一样的，也一样：先领去上船，不会叫她走到水当中去
  G.TOWNS.pond.out.talks = [{ id: 'greens', who: 'a', ask: { veg: 9 }, lines: [['街坊a', '够了。']] }];
  G.Town.back(); s.day++; s.daily.out = {}; s.clock = 12; s.inv.veg = 0; G.Town.go('pond');
  assert.equal(G.Sim.guide().label, '坐小船 · 摘蔬菜');
  G.Sim.navigate(G.Sim.guide());
  run(12);
  assert.ok(O.ride && O.ride.boat);
  assert.equal(G.Sim.guide().label, '蔬菜 0/9');
  G.Sim.navigate(G.Sim.guide());
  run(5);
  assert.equal(G.Town.have(s, 'veg'), 1);
});

// ---------- 石桥：桥上走人，桥下过船 ----------

/** 一条河从北往南（第 20 到 25 列，当中两列没有鱼），第 11、12 行一座拱起来的石桥跨过去；船拴在西岸。 */
const span = sampleTown().map.rows.map((r, y) => { const pier = y === 10 || y === 13 ? '#' : '.'; return y < 8 || y > 15 ? r : r.slice(0, 19) + pier + (y === 11 || y === 12 ? 'bbbbbb' : 'wwooww') + pier + r.slice(27); });
const hump = (x, y) => (y >= 11 * T && y < 13 * T ? Math.max(0, 20 - Math.abs(x - 23 * T) / 4) : 0);
G.Town.add('arch', sampleTown({ name: '有石桥的地方', games: {}, map: { rows: span, rise: hump, things: [{ kind: 'lamp', act: 'lamp', x: 22, y: 11, flat: true }] }, out: {
  mount: { kind: 'skiff', icon: 'boat', name: '小船', at: [20, 9], speed: 1.5, boat: true },
  enter: () => { YARD.fish = O.release({ kind: 'barge', goes: 'water', x: 22, y: 9 }); },
  acts: { lamp: { handy: () => ({ label: '看灯' }), use: () => { YARD.lamp = 1; } } },
}, draw: (s) => (s.daily.weather === '小雨' ? 1.5 : 1) }));
/** 站在哪一格。 */
const tile = () => G.Actor.tileOf(G.player);

test('石桥：桥面走得过去，桥底下是水、没有鱼；o 是深水，也没有鱼', () => {
  begin('arch');
  const m = G.map, zone = m.zoneTiles.pool_deep.map((i) => [i % m.w, Math.floor(i / m.w)]);
  assert.deepEqual([G.Map.walkable(m, 22, 11), G.Map.isWater(m, 22, 11), G.Map.isShallow(m, 22, 11)], [true, false, false]);
  assert.deepEqual([G.Map.walkable(m, 22, 9), G.Map.isWater(m, 22, 9)], [false, true]);
  assert.ok(zone.some(([x, y]) => x === 20 && y === 9) && !zone.some(([x, y]) => (x === 22 && y === 9) || y === 11), '鱼只在 w 里');
  put(17, 11);
  G.Sim.steer(1, 0); run(3); G.Sim.steer(0, 0);
  assert.ok(tile().x > 26 && !O.ride, `走到 ${tile().x}`);
});

test('船从桥底下撑过去：底下靠不了岸，也上不了桥；桥拱得再高，船和坐在船上的人不跟着抬', () => {
  begin('arch');
  press(things('mount')[0]);
  assert.ok(O.ride);
  G.Actor.place(G.player, 22, 9);
  assert.equal(O.below(G.player.x, G.player.y), false);
  G.Sim.steer(0, 1);
  const under = [];
  for (let i = 0; i < 90; i++) { G.Sim.update(1 / 60); if (O.below(G.player.x, G.player.y)) { under.push(tile().y); assert.equal(O.rise(G.player), 0); const n = G.Sim.near(); assert.ok(!n || n.label !== '上岸', '桥洞底下不上岸'); } }
  G.Sim.steer(0, 0);
  assert.ok(tile().y > 12, `撑到第 ${tile().y} 行`);
  assert.deepEqual([...new Set(under)], [11, 12]);
  G.Actor.place(G.player, 20, 12); G.Sim.update(1 / 60);                              // 桥墩边上：旁边那一格是引桥，抬着呢
  assert.ok(O.below(G.player.x, G.player.y));
  const n = G.Sim.near();
  assert.ok(!n || n.label !== '上岸', n && n.label);
  G.Actor.place(G.player, 20, 14); G.Sim.update(1 / 60);
  assert.equal(G.Sim.near().label, '上岸', '出了桥洞，挨着岸就上得去');
});

test('桥面上的东西，坐着船从桥洞底下够不着：动作键不提，点了它就先靠岸，再走上桥去', () => {
  begin('arch');
  press(things('mount')[0]);
  G.Actor.place(G.player, 22, 11); G.Sim.update(1 / 60);
  const n = G.Sim.near(), lamp = things('lamp')[0];
  assert.ok(!n || n.label !== '看灯', '在桥洞底下');
  YARD.lamp = 0;
  G.Sim.visit(lamp);
  assert.equal(YARD.lamp, 0, '人还在船上');
  run(12);
  assert.deepEqual([YARD.lamp, O.ride], [1, null]);
  assert.ok(O.rise(G.player) > 10, '人在桥上');
});

test('横着走的船，船头刚伸到桥底下就算在底下了；竖着走的长船，尾巴还没出来也算', () => {
  begin('arch');
  assert.equal(O.below(19.5 * T, 11 * T + 8), true, '半条船在里头');
  assert.equal(O.below(18.5 * T, 11 * T + 8), false);
  assert.equal(O.below(22 * T, 13 * T + 1), false);
  assert.deepEqual([1, 3 * T].map((long) => O.below(22 * T, 13 * T + 4, long)), [false, true]);
  assert.deepEqual([O.below(22 * T, 11 * T - 1, 3 * T), O.below(22 * T, 16 * T + 4, 3 * T)], [false, false], '还没到、全出来了');
});

test('脚下抬高多少照登记的来：人和东西都问它；点在拱起来的桥面上，算点着桥，不是桥后头的水', () => {
  begin('arch');
  assert.equal(O.rise({ x: 23 * T, y: 11 * T + 8 }), 20);
  assert.equal(O.rise({ x: 21.5, y: 11, w: 2, h: 1 }), 18, '地图上的东西按格子算，量正中');
  assert.equal(O.rise({ x: 23 * T, y: 9 * T }), 0);
  put(17, 11);
  G.Sim.tap(23 * T, 11 * T + 8 - 20);                                             // 画面上桥心在这儿
  run(4);
  assert.deepEqual([tile().x, tile().y], [23, 11]);
  YARD.lamp = 0; put(17, 11);
  G.Sim.tap(22.5 * T, 11 * T + 8 - 18);
  run(4);
  assert.equal(YARD.lamp, 1, '桥上的东西也点得着');
  G.Town.back(); G.state.clock = 12; G.Town.go('lake');
  assert.equal(O.rise(G.player), 0, '没写的地方是平的');
});

test('水里走的小家伙也从桥底下过；陆上走的走桥面', () => {
  begin('arch');
  const b = YARD.fish;
  for (let i = 0; i < 240 && !O.step(b, 22, 14, 2, 1 / 60); i++) assert.ok(G.map.deck[Math.floor(b.y + 0.5) * G.map.w + 22] === 3 || G.Map.isWater(G.map, 22, Math.floor(b.y + 0.5)));
  assert.ok(Math.abs(b.y - 14) < 0.01, `停在 ${b.y}`);
  const d = O.release({ kind: 'duck', x: 18, y: 12 });
  for (let i = 0; i < 400 && !O.step(d, 28, 12, 3, 1 / 60); i++);
  assert.ok(Math.abs(d.x - 28) < 0.01, `停在 ${d.x}`);
});

test('外镇能替小馆多招几成客人：照登记里写的乘上去，不写就不动', () => {
  const s = begin('arch');
  s.daily.weather = '晴天';
  const base = [G.Town.draw(s), G.Restaurant.arrivalRate(s, 12)];
  s.daily.weather = '小雨';
  const wet = [G.Town.draw(s), G.Restaurant.arrivalRate(s, 12)];
  const def = G.TOWNS.arch, { draw } = def;
  def.draw = null;
  const plain = G.Restaurant.arrivalRate(s, 12);
  def.draw = draw;
  assert.deepEqual([base[0], wet[0]], [1, 1.5]);
  assert.ok(Math.abs(wet[1] / plain - 1.5) < 1e-9);
});

test('小船就在手边，又有长在水当中的：先坐船去摘，再上岸挖，不用挖完了走回来上船；坑离得更近就先挖', () => {
  const mud = (r) => r.slice(0, 32) + '~~~~~' + r.slice(37), rows = sampleTown().map.rows.map((r, y) => (y > 20 && y < 26 ? mud(r) : y < 9 || y > 14 ? r : r.slice(0, 20) + (y === 9 || y === 14 ? '~~~~~~~~' : '~wwwwww~') + r.slice(28)));      // 东南角一块藕田：也是浅水，可船进不去
  G.Town.add('marsh', sampleTown({ name: '有菱角也有藕', games: {}, map: { rows }, out: {
    wild: [{ item: 'veg', each: 1, n: 2, at: { '': [[23, 11], [8, 22]] } }],                                 // 一处在深水里，一处在岸上
    dig: { name: '挖宝', n: 1, at: { '': [[34, 23]] }, loot: [{ it: 'cumin', n: 1, w: 1 }] },
    mount: { kind: 'skiff', icon: 'boat', name: '小船', at: [20, 11], speed: 1.5, boat: true },
  } }));
  const s = begin('marsh');
  Object.assign(s.towns.marsh, { heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }, trade: true }); s.known.cumin_loach = 1;
  assert.equal(things('wild').length + things('dig').length, 3);
  put(34, 22); assert.equal(G.Sim.guide().label, '挖宝 0/1');
  put(18, 11); assert.equal(G.Sim.guide().label, '坐小船 · 摘蔬菜');
  G.Sim.navigate(G.Sim.guide()); run(8);
  assert.ok(O.ride && O.ride.boat, '没上船');
  assert.equal(G.Sim.guide().label, '摘蔬菜 0/2');
  G.Sim.navigate(G.Sim.guide()); run(5);
  assert.deepEqual(things('wild').map((o) => [o.x, o.y]), [[8, 22]], '先摘水当中的');
  assert.equal(G.Sim.guide().label, '挖宝 0/1');
  G.Sim.navigate(G.Sim.guide()); run(20);
  assert.equal(O.ride, null, '岸上的，自己靠岸走过去');
  assert.equal(things('dig').length, 0);
  assert.equal(G.Sim.guide().label, '摘蔬菜 1/2');
});

// ---------- 会走的小家伙、自家的玩法 ----------

const YARD = { duck: null, goal: null, fed: 0, entered: 0, ticks: 0 };
G.Town.add('yard', sampleTown({ name: '有鸭子的地方', games: {}, map: { rows: sampleTown().map.rows.map((r, y) => (y >= 17 && y <= 20 ? r.slice(0, 12) + '#' + r.slice(13) : r)) }, out: {
  enter: () => { YARD.entered++; YARD.duck = O.release({ kind: 'duck', act: 'duck', x: 6, y: 21 }); },
  tick: (dt) => { YARD.ticks++; if (YARD.goal === 'her') O.follow(YARD.duck, G.player, 2, 6, dt); else if (YARD.goal) O.step(YARD.duck, ...YARD.goal, 4, dt); },
  acts: { duck: { handy: () => ({ label: '喂一口' }), use: () => { YARD.fed++; }, call: () => (YARD.fed ? '' : '喂鸭子') } },
} }));
/** 到了有鸭子的地方。 */
function yard(goal) { Object.assign(YARD, { goal: null, fed: 0, entered: 0, ticks: 0 }); const s = begin('yard'); YARD.goal = goal || null; return s; }

test('自家的玩法：一到就放出来，每帧叫一次；回了村就都没了，也不再叫', () => {
  const s = yard();
  assert.equal(YARD.entered, 1);
  assert.ok(G.map.objects.includes(YARD.duck));
  run(0.5);
  assert.equal(YARD.ticks, 30);
  O.relay(s);
  assert.ok(G.map.objects.includes(YARD.duck), '地图重摆一遍，还是那一只');
  G.Town.back();
  run(0.5);
  assert.equal(YARD.ticks, 30);
  assert.ok(!G.map.objects.some((o) => o.kind === 'duck'));
});

test('会走的小家伙：一格一格的坐标带着小数走，走不了的地方蹭着边过去；到了、动不了说一声', () => {
  yard([9, 21]);
  const d = YARD.duck;
  run(0.5);
  assert.ok(d.x > 7.9 && d.x < 8.1 && d.side === 1 && d.gone > 1.9, `一秒四格，走到 ${d.x}`);
  run(1);
  assert.ok(Math.abs(d.x - 9) < 1e-3 && Math.abs(d.y - 21) < 1e-3, `停在 ${d.x},${d.y}`);
  assert.equal(O.step(d, 9, 21, 4, 0.1), true);
  YARD.goal = [14, 18];                                                              // 中间隔着一道墙（第 12 列，17 到 20 行）
  for (let i = 0; i < 300; i++) { G.Sim.update(1 / 60); assert.ok(G.Map.walkable(G.map, Math.floor(d.x + 0.5), Math.floor(d.y + 0.5)), `进了墙里 ${d.x},${d.y}`); }
  assert.ok(d.x < 12);
  assert.equal(O.step(d, 14, d.y, 4, 1 / 60), true, '顶着墙，动不了');
  assert.equal(d.side, 1);
});

test('跟着她走：踩着她的脚印，她绕得过去的地方它也绕得过去，隔开几步，不挤在她脚底下', () => {
  yard();
  put(9, 18); run(0.1);
  Object.assign(YARD.duck, { x: 8, y: 18 });
  YARD.goal = 'her';
  for (const [x, y, t] of [[0, 1, 1.2], [1, 0, 1.6], [0, -1, 1.2]]) { G.Sim.steer(x, y); run(t); }      // 往下、往右、再往上：绕过墙角
  G.Sim.steer(0, 0); run(1);
  const at = G.player, d = YARD.duck, far = G.dist(at.x, at.y, d.x * T + 8, d.y * T + 8);
  assert.ok(at.x > 13 * T && d.x > 12, `她 ${at.x / T}，它 ${d.x}`);
  assert.ok(far > 10 && far < 40, `隔着 ${far}`);
});

test('会走的也点得到、动作键够得着，大按钮领得过去', () => {
  yard();
  assert.equal(G.Sim.guide().label, '问问口味 0/5');
  const s = G.state, m = s.towns.yard;
  Object.assign(m, { heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }, trade: true }); s.known.cumin_loach = 1;
  YARD.duck.x = 8.4; YARD.duck.y = 20.7;
  assert.equal(G.Sim.guide().label, '喂鸭子');
  G.Sim.navigate(G.Sim.guide());
  run(5);
  assert.equal(YARD.fed, 1);
  put(9, 21); run(0.05);
  assert.equal(G.Sim.near().label, '喂一口');
  put(4, 21); run(0.05);
  G.Sim.tap(8.9 * T, 21.2 * T);
  run(4);
  assert.equal(YARD.fed, 2);
});

test('话里能让她选一句：选了哪句记在这一处的 said 里，后头的话看得见；没有界面就当选了头一句', () => {
  const s = begin(), show = G.Days.show, said = [];
  const talk = (id, lines) => ({ id, who: 'a', lines });
  const pick = (i) => { G.Days.show = (lines, done, opts) => { const c = G.Days.script(s, lines, opts.pick); for (let l; (l = c.next());) if (l.ask) c.choose(i); else said.push(l.text); done(); }; };
  const LINES = [['街坊a', '唱一个？'], { ask: 'sing', opts: ['唱', '下回'] }, { on: 0, lines: [['', '唱了。']] }, { on: 1, lines: [['', '没唱。']] }];
  try {
    pick(1);
    O.tell(s, talk('one', LINES));
    assert.deepEqual(said, ['唱一个？', '没唱。']);
    assert.equal(me(s).said.sing, 1);
    assert.deepEqual(s.days.pick, {}, '不跟村里选过的话混在一起');
    O.tell(s, talk('two', [{ k: 'sing', on: 1, lines: [['街坊a', '上回说好的。']] }, (q) => (q.towns.test.said.sing === 1 ? [['', '她记着。']] : [])]));
    assert.deepEqual(said.slice(2), ['上回说好的。', '她记着。']);
    G.Days.show = null;
    O.tell(s, talk('three', LINES));
    assert.ok(me(s).said.three);
  } finally { G.Days.show = show; }
});

// ---------- 景 ----------

test('景：走到跟前记一格，夜里的夜里才有；集满了送家具，那边的客人来得更多', () => {
  const s = beyond(), log = record('out:sight', 'out:full'), base = G.Flavor.share(s, 'test');
  put(20, 13); run(0.1); run(0.1);
  assert.deepEqual(log.map((e) => [e.evt, e.p.sight.id, e.p.n, e.p.all]), [['out:sight', 'pond', 1, 3]]);
  put(10, 24); run(0.1);
  assert.equal(log.length, 1, '白天没有月亮');
  s.clock = 20.5;
  run(0.1);
  assert.equal(log.length, 2);
  put(35, 3); run(0.1);
  assert.deepEqual(log.map((e) => e.evt), ['out:sight', 'out:sight', 'out:sight', 'out:full']);
  assert.equal(s.home.own.stool, 1);
  assert.ok(G.Flavor.share(s, 'test') > base);
  const page = O.pages(s).find((q) => q.id === 'test');
  assert.deepEqual([page.n, page.list.length, page.list.every((q) => q.seen === 9)], [3, 3, true]);
  assert.ok(!O.pages(s).some((q) => q.id === 'lake'), '没去过的不列；没有景的也不列');
});

// ---------- 时辰、指路 ----------

test('外头的时辰走得慢一半，家里跟着慢；路上照旧', () => {
  const s = begin(), was = s.clock;
  assert.ok(Math.abs(was - 13) < 0.02, '路上一个钟头');
  run(HOUR, 1 / 30);
  assert.ok(Math.abs(s.clock - was - 0.5) < 0.01, `过了 ${s.clock - was}`);
});

test('大按钮：正经事办完了，带着去新开的一片，再是今天还没滑、没挖的，都做过了才说回村', () => {
  const s = begin(), label = () => G.Sim.guide().label;
  press(things('mount')[0]);                                                     // 骑着，不然远一点的都先领去骑它
  Object.assign(me(s).heard, { sweet: 1, sour: 1, hot: 1, aroma: 1 });
  s.known.cumin_loach = 1; me(s).trade = true;
  assert.match(label(), /街坊a/);
  O.tell(s, O.wants(s, 'a'));
  assert.match(label(), /口味 4\/5/);
  me(s).heard.salt = 1;
  me(s).said.want = me(s).said.teach = 1;
  assert.match(label(), /后山的坡/);
  s.daily.out['test:slope:run'] = 0; me(s).best.run = { n: 0, t: 9 };
  assert.match(label(), /挖宝 0\/3/);
  G.map.objects = G.map.objects.filter((o) => o.act !== 'dig');
  assert.match(label(), /摘蔬菜 0\/2/);
  G.map.objects = G.map.objects.filter((o) => o.act !== 'wild');
  assert.equal(label(), '去后山看看');
  me(s).seen.top = 1;
  assert.equal(label(), '回村');
  O.slide('run');
  assert.ok(label(), '滑着的时候也答得上来');
});

// ---------- 各处自己的脾气 ----------

const ICE = [];
G.Town.add('ice', sampleTown({
  name: '结冰的地方', games: {},
  out: {
    slopes: [{
      id: 'icy', name: '冰坡', path: [[600, 60], [520, 130], [640, 230], [520, 330], [600, 400]], w: 24, gem: '冰片', mix: ['line', 'flag', 'soar'], prize: { coins: 5 },
      feel: { push: 100, slow: 190, fast: 280, ease: 0.2, fly: { t: 0.95, h: 34 } },
      shout: (r) => (r.s > 100 && !r.said ? ((r.said = 1), '喂——') : ''), after: (s, r) => `喊了 ${r.said} 声`,
    }],
    dig: { name: '凿冰', icon: 'pick', verb: '凿', n: 2, at: { '': [[5, 20], [12, 20]] }, loot: [{ it: 'cumin', w: 1 }] },
    wild: [{ item: 'veg', each: 1, n: 1, at: { '': [[30, 20]] } }],
    acts: { owl: { handy: () => ({ label: '看看' }), use: () => {}, call: (s, o) => o.wish || '', lead: (s, o) => o.goal || null } },
    enter: (s) => O.release({ kind: 'owl', act: 'owl', id: s.day, x: 6, y: 22, flat: true, stands: [{ x: 6, y: 23 }] }), tick: (dt) => ICE.push(dt),
    eye: () => (G.player.y < 200 ? { x: 0, y: -40 } : null),
  },
}));

test('坡的手感各写各的：不写就是老样子；写了的更快、更飘，飞得更高更久', () => {
  const a = G.TOWNS.test.out.slopes[0].feel, b = G.TOWNS.ice.out.slopes[0].feel;
  assert.deepEqual([a.push, a.slow, a.fast, a.side, a.fly], [70, 150, 230, 120, { t: 0.72, h: 26 }]);
  assert.deepEqual([b.push, b.fast, b.side, b.hop], [100, 280, 120, a.hop], '没写的照旧');
  begin('ice');
  O.slide('icy');
  assert.equal(O.run.v, 100);
  O.run.items = [{ kind: 'bump', s: 60, u: 0, z: 0 }];
  let top = 0, air = 0;
  while (O.run) { if (O.run) { top = Math.max(top, O.run.z); air += O.run.air ? 1 / 60 : 0; } G.Sim.update(1 / 60); }
  assert.ok(top > 32 && top <= 34 && Math.abs(air - 0.95) < 0.06, `${top} 高，${air} 秒`);
});

test('旗门：从两根旗杆当中穿过去快一截，偏了不算，也不碍事', () => {
  const through = (u) => {
    begin('ice'); O.slide('icy');
    const r = O.run, log = record('out:flag');
    r.items = [{ kind: 'flag', s: 130, u: 0, z: 0 }];
    while (r.s < 136) { r.u = u; G.Sim.update(1 / 60); }
    return { v: r.v, n: log.length };
  };
  const yes = through(4), no = through(20);
  assert.deepEqual([yes.n, no.n], [1, 0]);
  assert.ok(yes.v > no.v + 25, `${yes.v} ${no.v}`);
});

test('滑着的时候喊一声、到底说一句，都照它自己写的', () => {
  begin('ice');
  const log = record('out:shout', 'out:end');
  O.slide('icy');
  while (O.run) G.Sim.update(1 / 60);
  assert.deepEqual(log.map((e) => [e.evt, e.p.text || e.p.say]), [['out:shout', '喂——'], ['out:end', '喊了 1 声']]);
});

test('挖的叫法、工具各写各的；镇上自己的东西每一帧动一动，地图重摆了还在；眼睛往哪儿偏也问它', () => {
  const s = begin('ice'), pit = things('dig')[0];
  assert.equal(pit.icon, 'pick');
  put(pit.x, pit.y);
  assert.equal(G.Sim.near().label, '凿');
  assert.equal(O.yields(s, 'ice', 'cumin').how, '凿', '灶台上缺了这样料，按钮也照它的叫法说');
  ICE.length = 0;
  run(0.5);
  O.slide('icy'); run(0.5);
  assert.ok(ICE.length >= 58, '滑着的时候也动');
  assert.deepEqual(things('owl').map((o) => o.id), [9]);
  O.relay(s);
  assert.equal(things('owl').length, 1);
  O.reset();
  put(6, 8);
  assert.deepEqual(O.eye(), { x: 0, y: -40 });
  put(6, 20);
  assert.equal(O.eye(), null);
  G.Town.back(); s.clock = 12; G.Town.go('test');
  assert.equal(O.eye(), null, '没写的地方不偏');
});

test('有事的那样东西说了去哪儿，大按钮就领去那儿；跟前几步有能摘的，先摘了再走', () => {
  const s = begin('ice'), t = s.towns.ice;
  Object.assign(t.heard, { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }); s.known.cumin_loach = 1; t.trade = true;
  put(9, 8);
  const owl = things('owl')[0];
  owl.wish = '喂猫头鹰';
  assert.deepEqual([G.Sim.guide().label, G.Sim.guide().obj], ['喂猫头鹰', owl]);
  owl.goal = { x: 200, y: 300, label: '躲到树后头' };
  assert.deepEqual([G.Sim.guide().label, G.Sim.guide().x], ['躲到树后头', 200]);
  owl.wish = '';
  assert.match(G.Sim.guide().label, /凿冰/);
  put(27, 20);
  assert.match(G.Sim.guide().label, /摘/);
});

test('镇上自己的玩法给东西：料背在身上，小玩意进匣子，给了几件、打哪儿冒出来都说得清；满了的不算', () => {
  const s = begin(), log = record('out:earn');
  const had = G.Town.have(s, 'cumin'), got = O.earn(s, { cumin: 2, coins: 15 }, { x: 40, y: 50 });
  assert.deepEqual([G.Town.have(s, 'cumin') - had, got.map((q) => q.it + q.n)], [2, ['cumin2', 'coins15']]);
  assert.deepEqual([log.length, log[0].p.x, log[0].p.y, log[0].p.got.length], [1, 40, 50, 2]);
});

test('手上的活儿自己定走多快：pace 写几成就走几成，放下了照旧', () => {
  begin();
  const p = G.player, walked = (it) => { put(6, 8); G.Actor.goTo(p, G.map, 20, 8); p.intent = it; const x = p.x; run(1); return p.x - x; };
  const whole = walked({ type: 'herd' }), half = walked({ type: 'herd', pace: 0.5 });
  assert.ok(Math.abs(half / whole - 0.5) < 0.05, `${half} / ${whole}`);
  assert.equal(p.intent.type, 'herd', '不认得的活儿不去碰它，由那处自己收尾');
  assert.ok(Math.abs(walked(null) - whole) < 2);
});

test('支线这一步等在自己的哪样东西跟前，大按钮先领去那儿，问口味都往后排；讲完了照旧', () => {
  const s = begin('ice'), owl = things('owl')[0];
  assert.match(G.Sim.guide().label, /问问口味/);
  G.Side.add({ id: 'owlarc', rest: 1, free: true, when: () => true, steps: [{ id: 'owl1', place: 'ice', who: 'owl' }] });
  owl.wish = '猫头鹰在等你';
  assert.deepEqual([G.Sim.guide().label, G.Sim.guide().obj], ['猫头鹰在等你', owl]);
  s.side.seen.owl1 = 1;
  assert.match(G.Sim.guide().label, /问问口味/);
});

test('那边来的客人多几成：景看全了多一点，那处自己写了 fame 的再加上它', () => {
  const s = begin('test'), { out } = G.TOWNS.test, was = out.fame;
  assert.deepEqual([O.fame(s, 'test'), O.fame(s, 'lake')], [0, 0], '没写的、没看全的都是 0');
  out.fame = (q, m) => (q === s && m.said.go ? 0.05 : 0);
  assert.equal(O.fame(s, 'test'), 0);
  s.towns.test.said.go = 9;
  assert.equal(O.fame(s, 'test'), 0.05);
  for (const q of OUT.sights) s.towns.test.seen[q.id] = 9;
  assert.ok(Math.abs(O.fame(s, 'test') - 0.08) < 1e-9, '两样加在一起');
  out.fame = was;
});

test('不是滑的坡（撑筏、坐车）自己写怎么说：动作键、大按钮、路上那一句', () => {
  const s = beyond(), q = OUT.slopes[0], was = q.go, o = G.map.objects.find((x) => x.act === 'slope');
  Object.assign(s.towns.test.said, { want: 9, teach: 9 });
  const said = () => {
    O.run = null; put(37, 3);
    const list = [O.handy(o).label, O.guide(s).label];
    O.slide('run'); list.push(O.guide(s).label);
    O.run = null;
    return list;
  };
  assert.deepEqual(said(), ['滑下去', '后山的坡 · 滑一趟', '一路滑到底'], '不写还是滑');
  q.go = ['上筏子', '撑一趟', '一路漂到底'];
  assert.deepEqual(said(), ['上筏子', '后山的坡 · 撑一趟', '一路漂到底']);
  q.go = was;
});
