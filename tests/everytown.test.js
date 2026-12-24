'use strict';
// 每一处外镇都得守的规矩：登记过的一处一处查，连 tests/sample 里那份样子也查。添一处新地方不用改这一份；它自己的事另写 tests/<代号>.test.js。
const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const { G, fresh, grown, roam } = require('./helpers');
require('./sample/js/places/demo.js');
require('./sample/js/story/demolore.js');

const O = G.Outing, M = G.Map, DAILY = ['veg', 'rice', 'spice', 'wood', 'stone'];
const flat = (s, lines) => (typeof lines === 'function' ? lines(s) : lines).flatMap((l) => (typeof l === 'function' ? flat(s, l) : l.lines ? flat(s, l.lines) : [l]));
/** 这处的地图；wide 是每一片都开了、今天样样都在。 */
const build = (id, wide) => { const s = fresh(); s.day = 9; if (wide) for (const a of Object.keys(G.TOWNS[id].out.areas)) s.towns[id].open[a] = 9; return G.TownMap.build(id, s); };
const reach = (map, x, y) => !!G.Path.find(map, map.spots.start.x, map.spots.start.y, x, y);
const dry = (map, [x, y]) => reach(map, x, y) && !M.isWater(map, x, y);
/** 坐着船到得了的水面。 */
const afloat = (map, { boat, at }, [x, y]) => { if (!boat || !M.isWater(map, x, y)) return false; G.map = map; O.ride = { boat }; const sea = O.ground(); O.ride = null; return !!G.Path.find(sea, ...at, x, y); };
const many = (n) => (typeof n === 'function' ? Math.max(...['晴', '小雨'].map((weather) => { const s = fresh(); s.day = 9; s.daily.weather = weather; return n(s); })) : n);

for (const id of G.Town.IDS) {
  const t = G.TOWNS[id], { out } = t, { areas } = out, folk = t.folk.concat(t.master);
  const floats = (map, o) => o.act === 'wild' && !!out.mount && afloat(map, out.mount, [o.x, o.y]);      // 长在水面上的，坐船去摘
  const known = (it) => ['wood', 'stone', 'coins'].includes(it) || out.curios[it] || G.ITEMS[it] || G.RECIPES[it] || G.FURNITURE[it];

  test(`${t.name}：话说得全，五位镇民把五种味道说全，鱼、料、菜对得上`, () => {
    assert.ok(t.name && t.land && t.water && t.desc.length <= 20, t.desc);
    assert.ok(Number.isInteger(t.hours * 2) && t.hours > 0 && t.hours <= 3, '路上几个钟头，只认半个半个的');
    for (const list of [t.way.go, t.way.back, t.hello, t.notes]) assert.ok(list.length > 0);
    assert.deepEqual(Object.keys(G.FESTS).filter((k) => !t.fest[k]), [], '这几个节没有话说');
    assert.deepEqual(G.Town.tasters(id).map((f) => f.axis).sort(), Object.keys(G.TASTES).sort());
    for (const k of Object.keys(G.TASTES)) assert.ok(t.taste[k] >= 0 && t.taste[k] <= 3, k);
    for (const f of t.folk) assert.ok(f.name && (f.say || !f.axis) && f.more.length >= 2, f.id);
    assert.deepEqual([G.FISH[t.fish].town, G.ITEMS[t.fish].kind, G.RECIPES[t.dish].town, G.RECIPES[t.second.dish].town], [id, 'fish', id, id]);
    assert.ok(G.RECIPES[t.dish].needs[t.fish], '当地菜用当地鱼');
    assert.ok(Object.keys(t.goods).length >= 2);
    for (const it of Object.keys(t.goods)) {
      assert.ok(G.ITEMS[it].kind === 'side' && !DAILY.includes(it), `${it}：米、菜这些货郎天天有的，不用上那儿买`);
      assert.ok(G.SHOP[it] > t.goods[it], `${it}：市集上比货郎便宜`);
    }
  });

  test(`${t.name}：每道当地菜的料都弄得到，写得出味道`, () => {
    const found = [...DAILY, ...Object.keys(t.goods), ...out.wild.map((q) => q.item), ...(out.dig ? out.dig.loot.map((q) => q.it) : []), ...Object.keys(out.makes)];
    for (const r of G.RECIPE_ORDER.map((k) => G.RECIPES[k]).filter((q) => q.town === id)) {
      for (const it of Object.keys(r.needs)) assert.ok(found.includes(it) || G.FISH[it] || G.SHOP[it], `${r.name} 的 ${it}`);
      assert.ok(G.sum(Object.values(G.Flavor.base(G.RECIPE_ORDER.find((k) => G.RECIPES[k] === r)))) >= 2, r.name);
    }
  });

  test(`${t.name}：地图四四方方，边上是远景，写到的片都登记过`, () => {
    const { rows, things, wander, lights } = t.map, w = rows[0].length, h = rows.length;
    rows.forEach((r, y) => {
      assert.ok(r.length === w && /^[\^.:~wco=bisrp#]+$/.test(r), `第 ${y} 行`);
      if (y < 4 || y >= h - 3) assert.match(r, /^\^+$/, `第 ${y} 行是远景`);
      else assert.ok(r[0] !== '#' && r[w - 1] !== '#', `第 ${y} 行的两头`);
    });
    const used = [...things.flatMap((q) => [q.open, q.shut]), ...wander.map((q) => q[2]), ...lights.map((q) => q[4]), ...(out.dig ? Object.keys(out.dig.at) : []), ...out.wild.flatMap((q) => Object.keys(q.at)),
      ...[...out.slopes, ...out.sights, ...Object.values(out.makes), out.swap || {}, out.mount || {}].map((q) => q.area), ...out.talks.map((q) => q.open)].filter(Boolean);
    assert.deepEqual([...new Set(used)].filter((a) => !areas[a]), [], '没登记过的片');
    assert.deepEqual(Object.keys(areas).filter((a) => !out.talks.some((q) => q.open === a)), [], '没人开的片');
  });

  for (const wide of [false, true]) test(`${t.name}（${wide ? '全开了' : '一片没开'}）：样样东西走陆路走得到跟前，不叠着，不压在水上`, () => {
    const map = build(id, wide), taken = new Map(), { start } = map.spots;
    assert.ok(M.walkable(map, start.x, start.y));
    for (const o of map.objects) {
      if (o.act) { const at = M.standTile(map, o, start.x * 16 + 8, start.y * 16 + 8); assert.ok((at && reach(map, at.x, at.y)) || floats(map, o), `${o.act} ${o.id || ''} (${o.x},${o.y})`); }
      for (const q of o.stands || []) assert.ok(q.x >= o.x - 2 && q.x <= o.x + o.w + 1 && q.y >= o.y - 2 && q.y <= o.y + o.h + 1, `${o.act} (${o.x},${o.y}) 隔着 (${q.x},${q.y}) 够不着`);
      if (o.flat) continue;
      for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) {
        const k = `${x},${y}`;
        assert.ok(!taken.has(k), `(${k}) ${o.kind} 压着 ${taken.get(k)}`);
        assert.ok(o.wet || !M.isWater(map, x, y), `(${k}) ${o.kind} 在水里；真要摆在水里，写 wet: true`);
        taken.set(k, o.kind);
      }
    }
    for (const act of ['cart', 'market', 'master', 'branch']) assert.equal(map.objects.filter((o) => o.act === act).length, 1, act);
    for (const p of map.spots.wander) assert.ok(reach(map, p.x, p.y), `闲逛的点 (${p.x},${p.y})`);
    if (wide) assert.deepEqual(map.objects.filter((o) => o.act === 'folk').map((o) => o.id).sort(), t.folk.map((f) => f.id).sort());
    assert.ok(map.lights.length >= 4);
  });

  test(`${t.name}：自己的玩法出的料，写得出怎么弄、去点哪样东西`, () => {
    const own = [...out.wild.map((q) => q.item), ...(out.dig ? out.dig.loot.map((q) => q.it) : []), ...Object.keys(t.goods)];
    for (const it of Object.keys(out.makes)) {
      const q = out.makes[it];
      assert.ok(G.ITEMS[it] && !own.includes(it), `${it}：是一样料；买得到、挖得到、摘得到的不用写`);
      assert.match(q.how, /^.$/, `${it} 怎么弄，写一个字`);
      assert.ok(out.acts[q.act], `${it} 要去点的 ${q.act}，acts 里没有`);
    }
  });

  test(`${t.name}：过节那几天摆一件，占着地方但不挡路，灯也多几盏；平日那块空着`, () => {
    const s = grown(), on = (day) => { s.day = day; return G.TownMap.build(id, s); }, plain = on(26), dressed = on(24), f = dressed.decor.fest, { start } = dressed.spots;
    for (let x = f.x; x < f.x + f.w; x++) for (let y = f.y; y < f.y + f.h; y++) assert.ok(M.walkable(plain, x, y) && !M.walkable(dressed, x, y), `(${x},${y})`);
    assert.ok(dressed.lights.length > plain.lights.length);
    for (const o of dressed.objects) if (o.act) { const at = M.standTile(dressed, o, start.x * 16 + 8, start.y * 16 + 8); assert.ok((at && reach(dressed, at.x, at.y)) || floats(dressed, o), `${o.act} ${o.id || ''}`); }
    for (const p of dressed.spots.wander) assert.ok(reach(dressed, p.x, p.y), `闲逛的点 (${p.x},${p.y})`);
  });

  test(`${t.name}：水里有地方养鱼，站在岸边叉得到`, () => {
    const map = build(id), wet = G.FISH[t.fish].zones.flatMap((z) => map.zoneTiles[z]);
    assert.ok(wet.length >= 12);
    const near = wet.filter((i) => {
      const x = i % map.w, y = Math.floor(i / map.w);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) <= 3 && M.walkable(map, x + dx, y + dy) && reach(map, x + dx, y + dy)) return true;
      return false;
    });
    assert.ok(near.length >= wet.length * 0.8);
  });

  test(`${t.name}：坡从头到尾滑得通；要挖的、野生的、景，都走得到`, () => {
    const map = build(id, true), at = (p) => [Math.floor(p.x / 16), Math.floor(p.y / 16)], has = (act, k) => map.objects.some((o) => o.act === act && (k == null || o.id === k));
    for (const q of out.slopes) {
      const L = O.trail(q.id), gems = O.course(grown(), q.id).filter((x) => x.kind === 'gem').length;
      assert.ok(has('slope', q.id), `坡顶没有 act: 'slope', id: '${q.id}' 的东西`);
      assert.ok(reach(map, ...at(L.at(0))) && reach(map, ...at(L.at(L.len))), `${q.name}的两头要站得住人`);
      for (let s = 0; s <= L.len; s += 2) { const [x, y] = at(L.at(s)); assert.ok(!map.far[y * map.w + x], `${q.name}滑到远景里去了 (${x},${y})`); }
      assert.ok(gems >= 6 && Object.keys(q.prize).every(known), q.name);
    }
    for (const q of [...(out.dig ? [out.dig] : []), ...out.wild]) {
      const spots = Object.values(q.at).flat();
      assert.ok(spots.length >= many(q.n));
      for (const p of spots) assert.ok(reach(map, ...p) || (q.item && out.mount && afloat(map, out.mount, p)), `${q.name || q.item} (${p})`);
    }
    for (const q of out.sights) {
      const r = q.r || 40, near = [];
      for (let y = q.at[1] - 6; y <= q.at[1] + 6; y++) for (let x = q.at[0] - 6; x <= q.at[0] + 6; x++) if (Math.hypot(x - q.at[0], y - q.at[1]) * 16 < r && M.walkable(map, x, y) && reach(map, x, y)) near.push([x, y]);
      assert.ok(near.length, `${q.name}：走不到离它 ${r} 像素以内`);
    }
    assert.equal(new Set(out.sights.map((q) => q.id)).size, out.sights.length);
    if (out.dig) for (const q of out.dig.loot) assert.ok(known(q.it) && q.w > 0, q.it);
    if (out.swap) { assert.ok(has('swap')); assert.ok(out.swap.offers.length >= 3 && out.swap.offers.every((q) => Object.keys(q.want).concat(Object.keys(q.give)).every(known))); }
    if (out.gift) assert.ok(G.FURNITURE[out.gift]);
    if (out.mount) assert.ok(out.mount.boat ? M.isWater(map, ...out.mount.at) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => dry(map, [out.mount.at[0] + x, out.mount.at[1] + y])) : dry(map, out.mount.at), '船停在挨着岸的水里，别的脚力停在陆上');
  });

  test(`${t.name}：话都短，谁说的都有脸，要的给的都有名字；二选一记得住`, () => {
    const faces = new Set(folk.map((f) => f.name).concat('', G.Story.HER, G.Story.HIM)), ids = out.talks.map((q) => q.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const q of out.talks) {
      assert.ok(folk.some((f) => f.id === q.who) || out.acts[q.who], `${q.id} 找谁说`);
      for (const it of Object.keys(q.ask || {}).concat(Object.keys(q.give || {}))) assert.ok(known(it), `${q.id} 的 ${it}`);
      for (const home of [0, 9]) for (const pick of [0, 1]) {
        const s = fresh(); s.tale.home = home;
        for (const l of flat(s, q.lines)) {
          if (l.ask) { assert.ok(l.opts.length === 2 && !ids.includes(l.ask), `${q.id}：${l.ask} 跟话的名字重了`); s.towns[id].said[l.ask] = pick; continue; }
          assert.ok(faces.has(l[0]), `${l[0]} 没有脸`);
          assert.ok(l[1].length <= 30, l[1]);
        }
      }
    }
    for (const q of out.sights) assert.ok(q.say.length <= 16 && q.name.length <= 8, q.name);
    for (const o of t.map.things) if (o.act === 'gate') assert.ok(o.say && o.say.length <= 16 && o.shut, o.say);
    for (const f of folk) for (const text of [f.say, f.ask, f.done, f.known, ...(f.more || [])]) assert.ok(!text || text.length <= 40, text);
  });

  test(`${t.name}：在村里问那儿有没有新鲜事，不管去没去过、做到哪一步，都答得上来`, () => {
    for (const been of [0, 3]) for (const day of [1, 9, 40]) for (const wide of [false, true]) {
      const s = fresh(), m = s.towns[id];
      Object.assign(s, { day }); m.been = been;
      if (wide) { for (const a of Object.keys(areas)) m.open[a] = 1; for (const c of Object.keys(out.curios)) m.bag[c] = out.curios[c].all; for (const q of out.talks) m.said[q.id] = 1; }
      assert.equal(typeof O.news(s, id), 'string');
      assert.equal(G.Town.at, '');
      if (t.open) assert.equal(typeof t.open(s), 'boolean');
    }
    if (!t.mate) return;
    assert.equal(!!t.mate(fresh()), false, '他还没回来，跟不了');
    const s = fresh(); s.tale.home = 5;
    assert.ok(t.mateSays(s).length >= 2);
  });

  test(`${t.name}：到了那儿待上一分钟，自家的玩法转得动；会走的小家伙不进墙、不出图，站着的地方跟它走哪儿对得上`, () => {
    const s = grown(9, 5);
    if (!G.Town.known(s, id)) s.towns[id].been = 1;
    for (const a of Object.keys(areas)) s.towns[id].open[a] = 1;
    assert.ok(G.Town.go(id), G.Town.why(s, id));
    const loose = G.map.objects.filter((o) => o.goes);
    for (let i = 0; i < 1800; i++) {
      if (i % 300 === 0) G.Sim.steer(...[[1, 0], [0, 1], [-1, 0], [0, -1]][(i / 300) % 4]);
      G.Sim.update(1 / 30);
      for (const o of loose) {
        const x = Math.floor(o.x + 0.5), y = Math.floor(o.y + 0.5), wet = M.isWater(G.map, x, y), arch = G.map.deck[y * G.map.w + x] === G.TownMap.ARCH;      // 石桥底下是水，桥面上是路
        assert.ok(M.inBounds(G.map, x, y) && (wet ? o.goes !== 'land' : M.walkable(G.map, x, y) && (o.goes !== 'water' || arch)), `${o.kind} 走到 (${o.x.toFixed(2)},${o.y.toFixed(2)}) 去了`);
      }
    }
    G.Town.back();
  });

  test(`${t.name}：滑到底，手一路往边上推着也好，人都落在走得了的地方`, () => {
    const s = grown(9, 5);
    if (!G.Town.known(s, id)) s.towns[id].been = 1;
    for (const a of Object.keys(areas)) s.towns[id].open[a] = 1;
    assert.ok(G.Town.go(id), G.Town.why(s, id));
    for (const q of out.slopes) for (const side of [-1, 0, 1]) {
      const top = O.trail(q.id).at(0);
      G.Actor.stop(G.player);
      G.player.x = top.x; G.player.y = top.y;
      assert.ok(O.slide(q.id));
      for (let i = 0; i < 3600 && O.run; i++) { const at = O.run.L.at(O.run.s); G.Sim.steer(at.nx * side, at.ny * side); G.Sim.update(1 / 60); }
      G.Sim.steer(0, 0);
      const { x, y } = G.Actor.tileOf(G.player);
      assert.ok(!O.run && reach(G.map, x, y), `${q.name}，往${['左', '中间', '右'][side + 1]}推着，落在 (${x},${y})`);
    }
    G.Town.back();
  });

  const mine = Object.values(out.acts).some((q) => q.call);
  test(`${t.name}：大按钮一路领着走得通`, () => {
    if (mine) {      // 有自己的面板，得自己告诉机器人怎么办
      const f = `${__dirname}/${id}.test.js`;
      return assert.ok(existsSync(f) && readFileSync(f, 'utf8').includes(`roam('${id}'`), `有自己的面板，在 tests/${id}.test.js 里用 roam('${id}', …) 走一遍`);
    }
    const s = grown(9, 3), m = s.towns[id], { stuck } = roam(id, s, 12);
    assert.equal(stuck, '');
    assert.deepEqual([out.talks.filter((q) => !m.said[q.id]).map((q) => q.id), Object.keys(areas).filter((a) => !m.open[a]), out.sights.filter((q) => !m.seen[q.id]).map((q) => q.id)], [[], [], []], '十二趟还没说的、没开的、没看的');
    assert.ok(G.Cooking.learnt(s, t.dish));
  });
}

test('各处自己的线接在后头：轮得到、讲得完、给得了东西；头一步讲完，那儿才去得成', () => {
  const s = fresh(), D = G.Side;
  Object.assign(s.buildings, { restaurant: 3, stove: 3 });
  Object.assign(s, { day: 2, clock: 12 }); s.tale.from = 1; s.side.free = 1;
  G.Tale.show = null;
  G.Sim.init(s);
  for (const a of D.ARCS) if (a.id !== 'reed') for (const q of a.steps) s.side.seen[q.id] = 1;      // 别的线都讲过了
  const list = () => D.list(s).find((q) => q.id === 'reed');
  assert.equal(list(), undefined, '还没到日子');
  s.day = 3; D.check(s);
  assert.ok(list().hint.includes('河上'));
  assert.equal(G.Town.known(s, 'demo'), false);
  assert.deepEqual([D.visitor(s).id, D.visitor(s).seed], ['reed1', 905]);
  D.met(s, 'reed1'); D.play(D.due(s));
  assert.ok(D.past(s, 'reed1') && G.Town.known(s, 'demo'));
  const { wood } = s, log = [];
  G.bus.on('side:step', (e) => log.push(e));
  assert.ok(G.Town.go('demo'), G.Town.why(s, 'demo'));
  assert.equal(D.due(s), 'reed2');
  D.play('reed2');
  assert.deepEqual([s.wood - wood, log[0].done, list().done, list().hint], [6, true, true, '芦花荡的水路，走熟了。']);
  for (const id of ['reed1', 'reed2']) for (const l of G.Lore.scene(id, s)) assert.ok(l.pic === 'reedboat' && [].concat(l.text).every((q) => q.length <= 38));
  G.Town.back();
  const leads = (a) => G.Town.IDS.some((id) => { const q = fresh(); q.side.seen[a.steps[0].id] = 1; return !!G.TOWNS[id].open && !!G.TOWNS[id].open(q); });
  for (const a of D.ARCS.filter(leads)) assert.ok(a.apart >= 2, `「${G.Lore.ARCS[a.id].name}」带出一处新地方，写上 apart，别跟别处挤在同一天`);
  assert.throws(() => D.add({ id: 'again', steps: [{ id: 'tags1' }] }), /撞上/);
  assert.throws(() => G.Lore.add({ scenes: { tags1: () => [] } }), /撞上/);
});

test('各处的代号不撞：人、坡、小玩意、小游戏，一个名字只归一处；爱吃的也各不相同', () => {
  const seen = {};
  assert.equal(new Set(G.Town.IDS.map((id) => JSON.stringify(G.TOWNS[id].taste))).size, G.Town.IDS.length);
  for (const id of G.Town.IDS) {
    const t = G.TOWNS[id];
    for (const k of [...t.folk.concat(t.master).map((f) => '人 ' + f.id), ...t.out.slopes.map((q) => '坡 ' + q.id), ...Object.keys(t.out.curios).map((c) => '小玩意 ' + c), ...Object.keys(t.games).map((c) => '小游戏 ' + c)]) {
      assert.ok(!seen[k], `${k}：${id} 和 ${seen[k]} 都用了`);
      seen[k] = id;
    }
    for (const other of G.Town.IDS) assert.ok(other === id || !other.startsWith(id), `${other} 前头不能正好是 ${id}：晚到的画认文件名`);
  }
  for (const id of G.Town.IDS) for (const c of Object.keys(G.TOWNS[id].out.curios)) assert.ok(!G.ITEMS[c] && !G.RECIPES[c], `${c} 是小玩意，也是吃的`);
});

test('登记的时候名字撞上先来的，当场报错，不悄悄盖掉：料、鱼、菜、家具、小游戏、镇子', () => {
  const x = { name: 'x' }, before = JSON.stringify([G.ITEMS.melon, G.FISH.carp, G.RECIPES.gulouzi, G.FURNITURE.moonrug, G.GAMES.crab, G.Town.IDS]);
  for (const add of [() => G.addFood('demo', { items: { melon: x } }), () => G.addFood('demo', { fish: { carp: x } }), () => G.addFood('demo', { recipes: { gulouzi: x } }), () => G.Decor.add('wall', 'wall', 'moonrug', 'x', 1, 1, 22, 0, 1, ''), () => G.Play.add('crab', x), () => G.Town.add('sand', G.TOWNS.sand)]) assert.throws(add, /撞/);
  assert.equal(JSON.stringify([G.ITEMS.melon, G.FISH.carp, G.RECIPES.gulouzi, G.FURNITURE.moonrug, G.GAMES.crab, G.Town.IDS]), before);
});
