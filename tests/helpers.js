'use strict';
// 照 index.html 里的先后加载规则那一层：core.js 和 base、shop、village、places、story 五个文件夹，都不碰浏览器。
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
for (const [, file] of fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="(js\/(?:core\.js|(?:base|shop|village|places|story)\/[^"]+))"/g)) require(path.join(root, file));

const G = globalThis.G || {};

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

module.exports = { G, fresh, record, asciiMap, schooled, sampleTown };
