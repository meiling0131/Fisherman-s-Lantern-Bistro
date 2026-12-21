// 角色：位置、朝向、沿路径行走。玩家、客人、居民共用。不依赖 DOM。
// x、y 是脚底中心的逻辑像素坐标。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const A = (G.Actor = {});

  A.SPEED = { player: 72, customer: 60, resident: 48, worker: 56, cat: 40 };   // 像素/秒
  A.WADE = 0.6;                                                       // 浅水里的速度倍率

  A.create = (kind, x, y, look) => ({
    kind, x, y,
    look: look || null,
    dir: 'down',
    path: null, pi: 0,
    speed: A.SPEED[kind] || 48,
    boost: 1,       // 走路快几成（锦囊、渔火时刻）
    moving: false,
    still: 99,      // 已经站定多少秒
    anim: 0,        // 走路动画计时
    wade: false,    // 正踩在浅水里
  });

  A.tileOf = (a) => ({ x: Math.floor(a.x / TILE), y: Math.floor(a.y / TILE) });

  A.stop = (a) => { a.path = null; a.pi = 0; a.moving = false; };

  A.place = (a, tx, ty) => { a.x = tx * TILE + 8; a.y = ty * TILE + 8; A.stop(a); };

  /** 转向某个像素点。 */
  A.face = (a, x, y) => {
    const dx = x - a.x, dy = y - a.y;
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
    a.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  };

  /** 寻路并出发；到不了返回 false。已经在目标格时走到格子正中。 */
  A.goTo = (a, map, tx, ty, opts) => {
    const t = A.tileOf(a);
    const path = G.Path.find(map, t.x, t.y, tx, ty, opts);
    if (!path) return false;
    if (!path.length && G.dist(a.x, a.y, tx * TILE + 8, ty * TILE + 8) > 0.5) path.push({ x: tx, y: ty });
    a.path = path.length ? path : null;
    a.pi = 0;
    a.moving = path.length > 0;
    return true;
  };

  /** 沿路径走一步。返回 'moving' | 'arrived' | 'blocked' | 'idle'。 */
  A.update = (a, map, dt) => {
    const tx = Math.floor(a.x / TILE), ty = Math.floor(a.y / TILE);
    a.wade = G.Map.isShallow(map, tx, ty);
    if (!a.path) {
      a.moving = false;
      a.still += dt;
      return 'idle';
    }
    let budget = a.speed * a.boost * dt * (a.wade ? A.WADE : 1);
    while (budget > 0 && a.pi < a.path.length) {
      const n = a.path[a.pi];
      if (!G.Map.walkable(map, n.x, n.y)) { A.stop(a); return 'blocked'; }
      const nx = n.x * TILE + 8, ny = n.y * TILE + 8;
      const dx = nx - a.x, dy = ny - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01) A.face(a, nx, ny);
      if (d <= budget) { a.x = nx; a.y = ny; budget -= d; a.pi++; }
      else { a.x += (dx / d) * budget; a.y += (dy / d) * budget; budget = 0; }
    }
    a.anim += dt;
    a.still = 0;
    if (a.pi >= a.path.length) { A.stop(a); return 'arrived'; }
    a.moving = true;
    return 'moving';
  };
})(globalThis.G = globalThis.G || {});
