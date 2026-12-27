'use strict';
// 照 index.html 里的先后加载规则那一层：core.js 和 base、shop、village、places、story 五个文件夹，都不碰浏览器。晚到的几份（type="late"）也一起装。
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
for (const [, file] of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script (?:type="late" )?src="(js\/(?:core\.js|(?:base|shop|village|places|story)\/[^"]+))"/g)) require(path.join(root, file));

const G = globalThis.G || {};

/** 自家村子里开了局才下载的（外镇的另算，照镇的代号认）：盖起来才用得上的，晚一两秒到也不碍事的。 */
const LATER = [/^js\/(places|art|view|ui)\/bath(?!icons)\w+\.js$/, /^js\/(art|ui)\/crew(?!icons)\w*\.js$/, /^js\/(art|ui)\/hawk\.js$|^js\/shop\/hawkfolk\.js$/, /^js\/(art|ui)\/oldstall\.js$|^js\/places\/patron\.js$/, /^js\/(art|ui)\/(farmfield|farmyard|farmpick|farmfair|farmknots|furn\w+)\.js$/, /^js\/(art|view|ui)\/(prize|zhou|album|together)(?!icons)\w*\.js$/,
  /^js\/art\/(sealore|farmlore)\.js$/, /^js\/ui\/(fest|play|dayplay)\.js$/];      // 剧情的大画、小玩法的窗口：打开游戏那一下都用不上
LATER.push(/^js\/(story|art|ui)\/cloth\w*\.js$/);      // 布庄后来上的衣裳

/** 固定随机种子并返回一份开局状态。 */
function fresh(seed) {
  G.setSeed(seed == null ? 1 : seed);
  if (G.bus && G.bus.clear) G.bus.clear();
  return G.newState();
}

/** 记录事件，便于断言。 */
function record(...events) {
  const log = [];
  for (const evt of events) G.bus.on(evt, (p) => log.push({ evt, p }));
  return log;
}

/**
 * 用字符画造一张最小地图，给寻路等测试用。
 * '.' 草地  '#' 障碍  '~' 浅水  'W' 深水  '=' 桥板（盖在深水上）
 */
function asciiMap(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const map = {
    w, h,
    terrain: new Uint8Array(w * h),
    zone: new Uint8Array(w * h),
    deck: new Uint8Array(w * h),
    blocked: new Uint8Array(w * h),
    slow: new Uint8Array(w * h),
    objects: [],
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = rows[y][x];
      const i = y * w + x;
      if (c === '#') map.blocked[i] = 1;
      else if (c === '~') map.terrain[i] = G.T.SHALLOW;
      else if (c === 'W') map.terrain[i] = G.T.DEEP;
      else if (c === '=') { map.terrain[i] = G.T.DEEP; map.deck[i] = 1; }
    }
  }
  return map;
}

/** 厨师样样都会：不测「要人教」的时候用。 */
function schooled(s) { for (const id of G.DISH_ORDER) s.taught[id] = 1; return s; }

/**
 * 写在测试里的一处外镇，样样都只有最少的那些，44×28。登记用 G.Town.add('test', sampleTown())。
 * more 里写了的换掉；map 里写了的只换那几项，things 接在后头。
 */
function sampleTown(more) {
  const at = G.TownMap.at, SAY = { dish: 'cumin_loach', ask: '来。', done: '成了。' }, q = more || {};
  const rows = ['^'.repeat(44), ...Array(26).fill('^' + '.'.repeat(42) + '^'), '^'.repeat(44)];
  rows[10] = '^' + '.'.repeat(20) + '~~~~~~' + '.'.repeat(16) + '^';
  rows[11] = '^p' + '.'.repeat(19) + '~wwww~' + '.'.repeat(14) + 'rr^';
  rows[24] = '^' + '.'.repeat(33) + '#' + 'cc=c' + '.'.repeat(4) + '^';
  rows[12] = rows[10];
  const map = Object.assign({
    rows, tree: 'palm', start: { x: 3, y: 11 }, wander: [[6, 8], [14, 8]], posts: [[10, 6]], lights: [[5, 5, 30, 0]], strung: { foot: 8, at: [[20, 50], [90, 50]] }, fest: { x: 6, y: 14, w: 3, h: 1 }, visits: [],
  }, q.map);
  map.things = [
    { kind: 'cart', act: 'cart', x: 1, y: 13, w: 2, h: 1, tall: 12, stands: at([3, 13]) },
    { kind: 'bazaar', act: 'market', x: 18, y: 4, w: 5, h: 2, tall: 24, stands: at([20, 6]) },
    { kind: 'oven', act: 'master', x: 11, y: 4, w: 4, h: 2, tall: 24, stands: at([12, 6]) },
    { kind: 'branch', act: 'branch', x: 25, y: 4, w: 4, h: 3, tall: 34, stands: at([26, 7]) },
    ...['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ kind: 'folk', act: 'folk', id, x: 8 + i * 5, y: 16 })),
  ].concat((q.map && q.map.things) || []);
  return Object.assign({
    name: '试一镇', land: '纸上', road: 2, hours: 1, desc: '写在测试里的一处地方',
    water: '池子里', fish: 'loach', dish: 'cumin_loach', give: 1, goods: { cumin: 9 }, taste: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 },
    master: { id: 'ma', name: '阿测', ask: '来。', done: '成了。', known: '会了。' }, second: SAY,
    folk: [['a', 'salt'], ['b', 'sweet'], ['c', 'sour'], ['d', 'hot'], ['e', 'aroma']].map(([id, axis]) => ({ id, axis, name: '街坊' + id, say: '一点点。', more: ['嗯。', '好。'] })),
    hello: ['你好。'], fest: { moon: '月亮圆了。' }, notes: ['纸上来的，睡得好。'], way: { go: ['去。'], back: ['回。'] },
    games: { hop: { name: '跳格子', kind: 'run', lanes: 3, how: '跳。', rivals: ['甲', '乙', '丙'] } },
  }, q, { map });
}

/** 样样升满、路都通了的一局，第 day 天中午，人在村里，没有别的事缠着。 */
function grown(day = 9, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, { restaurant: 5, stove: 5, workshop: 3, storage: 3, road: 3 });
  s.day = day; s.tale.from = 1; s.side.free = 1; s.coins = 5000;
  G.Sim.init(s);
  s.clock = 12;
  return s;
}

/**
 * 机器人：一天去一趟 id，大按钮叫去哪儿就到哪儿、按一下，写着「回村」才回；天黑了把夜里的景也看一眼。鱼直接给，坡上当它一片不落，别的都照真的来。
 * 大按钮把同一句话又说一遍，就在原地等两秒再看（等小鹿出来吃东西）。
 * 弹出来的面板自己会办的有街坊、掌勺的、市集、换东西；各镇自己的写在 panels 里：{ 面板: (s, 那样东西的 id) => … }。
 * 返回 { trips 每趟大按钮依次写过什么, stuck 点了没动静的那一句（没有是空串） }。
 */
function roam(id, s, days, panels) {
  const trips = [], due = { folk: (q, who) => G.Town.talk(q, who), master: (q) => G.Town.learn(q), market: (q) => G.Town.buy(q, Object.keys(G.TOWNS[id].goods)[0], 1), swap: (q) => { const o = G.Outing.offers(q).find((x) => !x.done && !x.short); if (o) G.Outing.trade(q, o.i); }, ...panels };
  const open = G.bus.on('ui:open', (e) => { if (due[e.panel]) due[e.panel](s, e.id); }), end = G.bus.on('out:end', (e) => { s.towns[id].best[e.id] = { n: e.all, t: e.t }; });
  let stuck = '';
  if (!G.Town.known(s, id)) s.towns[id].been = 1;      // 故事还没讲到的，当去过一回，放行
  for (let day = 0; day < days && !stuck; day++, s.day++) {
    s.daily.out = {}; s.clock = 12; G.customers.length = 0;
    if (!G.Town.go(id)) { stuck = G.Town.why(s, id); break; }
    const said = [];
    trips.push(said);
    for (let i = 0, same = 0; i < 200; i++) {
      const g = G.Town.guide(), p = G.player;
      if (g.obj && g.obj.act === 'cart') break;
      same = g.label === said[said.length - 1] ? same + 1 : 0;
      if (same > 9) { stuck = g.label; break; }
      said.push(g.label);
      if (g.fish) { G.addItem(s, g.fish.sp, 1); continue; }
      if (!G.Outing.ride || !G.Outing.ride.boat) {      // 坐着船，就真的撑过去
        const at = g.obj ? G.Map.standTile(G.map, g.obj, p.x, p.y) : { x: Math.floor(g.x / G.TILE), y: Math.floor(g.y / G.TILE) };
        if (!at) { stuck = g.label; break; }
        G.Actor.place(p, at.x, at.y);
      }
      G.Sim.navigate(g);
      for (let t = 0; t < 30 && (!t || p.intent || G.Outing.run || G.Outing.work || (same && t < 2)); t += 1 / 30) G.Sim.update(1 / 30);
    }
    s.clock = 20;
    for (const q of G.TOWNS[id].out.sights) { G.Actor.place(G.player, q.at[0], q.at[1]); G.Outing.update(1 / 30, s); if (G.Outing.run) G.Outing.reset(); }
    G.Town.back();
  }
  G.bus.off('ui:open', open); G.bus.off('out:end', end);
  return { trips, stuck };
}

module.exports = { G, LATER, fresh, record, asciiMap, schooled, sampleTown, grown, roam };
