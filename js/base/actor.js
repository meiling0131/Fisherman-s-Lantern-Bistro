// 角色：位置、朝向、沿路径行走、推摇杆走。玩家、客人、居民共用。不依赖 DOM。
// x、y 是脚底中心的逻辑像素坐标。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const A = (G.Actor = {});

  A.SPEED = { player: 72, customer: 60, resident: 48, worker: 56, cat: 40 };   // 像素/秒
  A.WADE = 0.6;                                                       // 浅水里的速度倍率
  const FOOT_W = 5, FOOT_H = 4;                                       // 脚底那个小方框的半宽、半高（像素）
  const STRIDE = 2;                                                   // 推摇杆时一次最多挪这么多，走得再快也穿不过墙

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

  /** 点在 (x, y) 上，点没点中这个人。 */
  A.hit = (a, x, y) => Math.abs(x - a.x) <= 9 && y > a.y - 24 && y < a.y + 5;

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

  // ---------- 推摇杆 ----------

  const TL = 1, TR = 2, BL = 4, BR = 8;
  const CORNERS = [[-FOOT_W, -FOOT_H, TL], [FOOT_W, -FOOT_H, TR], [-FOOT_W, FOOT_H, BL], [FOOT_W, FOOT_H, BR]];
  const tile = (v) => Math.floor(v / TILE);
  /** 脚底在 (x, y) 的时候，有多大一块压在障碍上（像素见方）。 */
  function press(map, x, y) {
    const x0 = x - FOOT_W, x1 = x + FOOT_W, y0 = y - FOOT_H, y1 = y + FOOT_H;
    let sum = 0;
    for (let ty = tile(y0); ty <= tile(y1); ty++) for (let tx = tile(x0); tx <= tile(x1); tx++) {
      if (!G.Map.walkable(map, tx, ty)) sum += (Math.min(x1, (tx + 1) * TILE) - Math.max(x0, tx * TILE)) * (Math.min(y1, (ty + 1) * TILE) - Math.max(y0, ty * TILE));
    }
    return sum;
  }
  /** 脚底挪到 (x, y)，哪几个角会压上障碍。房子盖在脚下、屋子转了一面，本来就压着一点的：不比原来压得多就由她走，走得出来，钻不过去。 */
  function bumps(a, map, x, y) {
    let hit = 0;
    for (const [cx, cy, bit] of CORNERS) if (!G.Map.walkable(map, tile(x + cx), tile(y + cy))) hit |= bit;
    return hit && press(map, x, y) > press(map, a.x, a.y) + 1e-6 ? hit : 0;
  }
  /** 往一个方向挪 n 像素。只蹭到一个角、手又没往那边推，就往空的那边让一让，拐进口子里。 */
  function shift(a, map, n, sideways, other) {
    if (!n) return;
    const hit = sideways ? bumps(a, map, a.x + n, a.y) : bumps(a, map, a.x, a.y + n);
    if (!hit) { if (sideways) a.x += n; else a.y += n; return; }
    const low = sideways ? TL | TR : TL | BL, high = sideways ? BL | BR : TR | BR;       // 靠上（左）的两个角、靠下（右）的两个角
    const give = !(hit & high) ? 1 : !(hit & low) ? -1 : 0;
    if (!give || (Math.abs(other) > 0.35 * Math.abs(n) && Math.sign(other) !== give)) return;
    const d = give * Math.abs(n);
    if (sideways) { if (!bumps(a, map, a.x, a.y + d)) a.y += d; } else if (!bumps(a, map, a.x + d, a.y)) a.x += d;
  }

  /** 推着摇杆走一步。(dx, dy) 是推的方向，长度 0–1。返回 'moving' | 'blocked' | 'idle'。 */
  A.steer = (a, map, dx, dy, dt) => {
    a.path = null; a.pi = 0;
    a.wade = G.Map.isShallow(map, tile(a.x), tile(a.y));
    const len = Math.hypot(dx, dy);
    if (len < 0.01) { a.moving = false; a.still += dt; return 'idle'; }
    if (len > 1) { dx /= len; dy /= len; }
    const ax = Math.abs(dx), ay = Math.abs(dy), side = a.dir === 'left' || a.dir === 'right';
    if (side ? ax >= ay * 0.8 : ax > ay * 1.25) a.dir = dx < 0 ? 'left' : 'right'; else a.dir = dy < 0 ? 'up' : 'down';      // 差不多正斜着，脸就不来回扭
    const x0 = a.x, y0 = a.y;
    for (let left = a.speed * a.boost * dt * (a.wade ? A.WADE : 1); left > 1e-6; left -= STRIDE) {
      const n = Math.min(STRIDE, left);
      shift(a, map, dx * n, true, dy * n);
      shift(a, map, dy * n, false, dx * n);
    }
    a.moving = Math.hypot(a.x - x0, a.y - y0) > 0.01;
    if (!a.moving) { a.still += dt; return 'blocked'; }
    a.anim += dt * Math.max(0.5, Math.min(1, len));
    a.still = 0;
    return 'moving';
  };
})(globalThis.G = globalThis.G || {});
