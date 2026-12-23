'use strict';
// 按依赖顺序加载逻辑层。尚未写出的模块先跳过，对应测试会因接口不存在而失败。
const fs = require('node:fs');
const path = require('node:path');

const ORDER = [
  'core', 'data', 'state', 'news', 'story', 'lore', 'sealore', 'year', 'fest', 'forage', 'terms', 'perks', 'cards', 'glow', 'crowd', 'gates', 'map', 'pathfind', 'actor',
  'fight', 'fishing', 'wok', 'craft', 'cooking', 'trap', 'pot', 'auto', 'lab', 'evening', 'orders', 'hours', 'restaurant', 'building', 'feast', 'boat', 'residents', 'quests', 'events', 'booking', 'tale', 'side',
  'decor', 'home', 'inn', 'cats', 'townmap', 'town', 'flavor', 'play', 'bazaar', 'wear', 'seamap', 'sea', 'daylore', 'dayplay', 'days', 'sim', 'cloudsync',
];

for (const name of ORDER) {
  const file = path.join(__dirname, '..', 'js', name + '.js');
  if (fs.existsSync(file)) require(file);
}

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

module.exports = { G, fresh, record, asciiMap, schooled };
