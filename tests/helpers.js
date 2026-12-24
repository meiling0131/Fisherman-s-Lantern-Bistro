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

module.exports = { G, fresh, record, asciiMap, schooled };
