// A* 寻路：八方向、不切墙角、按地形代价。不依赖 DOM。
(function (G) {
  'use strict';

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const SQRT2 = Math.SQRT2;

  // 多次调用间复用的缓冲；用代数戳代替每次清零
  let size = 0, gScore, cameFrom, stamp, closed, gen = 0;
  function prepare(n) {
    if (n !== size) {
      size = n;
      gScore = new Float32Array(n);
      cameFrom = new Int32Array(n);
      stamp = new Uint32Array(n);
      closed = new Uint32Array(n);
      gen = 0;
    }
    gen++;
  }

  // 最小堆（按 f 值）
  const heapI = [], heapF = [];
  function push(i, f) {
    let c = heapI.length;
    heapI.push(i); heapF.push(f);
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (heapF[p] <= heapF[c]) break;
      [heapI[p], heapI[c]] = [heapI[c], heapI[p]];
      [heapF[p], heapF[c]] = [heapF[c], heapF[p]];
      c = p;
    }
  }
  function pop() {
    const top = heapI[0];
    const li = heapI.pop(), lf = heapF.pop();
    if (heapI.length) {
      heapI[0] = li; heapF[0] = lf;
      let p = 0;
      for (;;) {
        const l = p * 2 + 1, r = l + 1;
        let m = p;
        if (l < heapI.length && heapF[l] < heapF[m]) m = l;
        if (r < heapI.length && heapF[r] < heapF[m]) m = r;
        if (m === p) break;
        [heapI[p], heapI[m]] = [heapI[m], heapI[p]];
        [heapF[p], heapF[m]] = [heapF[m], heapF[p]];
        p = m;
      }
    }
    return top;
  }

  G.Path = {
    /**
     * 从 (sx,sy) 到 (tx,ty) 的格路径，不含起点；到不了返回 null，起点即终点返回 []。
     * opts.avoidWater：把浅水当成很贵的路（居民和客人用）。
     */
    find(map, sx, sy, tx, ty, opts) {
      const M = G.Map;
      if (!M.walkable(map, tx, ty)) return null;
      if (sx === tx && sy === ty) return [];
      const avoid = !!(opts && opts.avoidWater);
      const w = map.w;
      prepare(w * map.h);
      heapI.length = 0; heapF.length = 0;

      const start = sy * w + sx, goal = ty * w + tx;
      const h = (x, y) => {
        const dx = Math.abs(x - tx), dy = Math.abs(y - ty);
        return (dx + dy) + (SQRT2 - 2) * Math.min(dx, dy);
      };
      gScore[start] = 0; stamp[start] = gen; cameFrom[start] = -1;
      push(start, h(sx, sy));

      while (heapI.length) {
        const cur = pop();
        if (cur === goal) {
          const path = [];
          for (let i = goal; i !== start; i = cameFrom[i]) path.push({ x: i % w, y: (i / w) | 0 });
          return path.reverse();
        }
        if (closed[cur] === gen) continue;
        closed[cur] = gen;
        const cx = cur % w, cy = (cur / w) | 0;
        for (const [dx, dy] of DIRS) {
          const nx = cx + dx, ny = cy + dy;
          const c = M.cost(map, nx, ny, avoid);
          if (!c) continue;
          if (dx && dy && (!M.walkable(map, cx + dx, cy) || !M.walkable(map, cx, cy + dy))) continue;
          const ni = ny * w + nx;
          if (closed[ni] === gen) continue;
          const g = gScore[cur] + c * (dx && dy ? SQRT2 : 1);
          if (stamp[ni] === gen && g >= gScore[ni]) continue;
          gScore[ni] = g; stamp[ni] = gen; cameFrom[ni] = cur;
          push(ni, g + h(nx, ny));
        }
      }
      return null;
    },
  };
})(globalThis.G = globalThis.G || {});
