// 鱼的行为、补充、出手与命中判定。不依赖 DOM。
// 鱼是世界里的实体：G.fish。出手（徒手或飞行中的鱼叉）：G.spears。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const F = (G.Fishing = {});
  G.fish = [];
  G.spears = [];

  const EDGE = 3;            // 鱼离自己水域的边缘至少这么多像素
  const HAND_TIME = 0.12;    // 徒手从出手到落点的时间（秒）
  const CALM_BONUS = 0.1;    // 没受惊的鱼更好抓
  const STILL_TIME = 1.5;    // 玩家站定这么久后，鱼的警觉半径减半
  const STEER = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI];   // 逃跑受阻时依次尝试的转向

  let map = null;
  let nextId = 1;
  let allowed = {};          // 鱼种 -> 按分区编号的许可表
  let pools = {};            // 鱼种 -> 可出生的格子下标
  let timers = {};           // 鱼种 -> 距离下次补鱼的秒数

  function zoneOk(sp, x, y) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return false;
    return allowed[sp][map.zone[ty * map.w + tx]] === 1;
  }
  /** 这个位置对该鱼种是否合法（留出一点边距，免得半条鱼画到岸上）。 */
  function fits(sp, x, y) {
    return zoneOk(sp, x, y) && zoneOk(sp, x - EDGE, y) && zoneOk(sp, x + EDGE, y) && zoneOk(sp, x, y - EDGE) && zoneOk(sp, x, y + EDGE);
  }

  /** 在指定像素位置放一条鱼。 */
  F.add = (sp, x, y) => {
    const f = {
      id: nextId++, sp, def: G.FISH[sp], x, y,
      ang: G.random() * Math.PI * 2,       // 朝向（弧度）
      turn: G.random() < 0.5 ? 1 : -1,     // 受阻时习惯往哪边拐
      mode: 'pause',                       // 'pause' | 'cruise' | 'flee'
      t: G.randRange(0.2, 1.6),
      tx: x, ty: y,
      age: 0,
      out: false, outT: 0, fade: 1,        // 过了出现时间后淡出
      phase: G.random() * 6.28,
    };
    G.fish.push(f);
    return f;
  };

  function spawn(sp, player) {
    const pool = pools[sp];
    if (!pool || !pool.length) return null;
    for (let i = 0; i < 18; i++) {
      const t = pool[Math.floor(G.random() * pool.length)];
      const x = (t % map.w) * TILE + 8 + G.randRange(-4, 4);
      const y = Math.floor(t / map.w) * TILE + 8 + G.randRange(-4, 4);
      // 尽量补在玩家看不到的地方
      if (player && G.dist(x, y, player.x, player.y) < (i < 12 ? 8 : 4) * TILE) continue;
      return F.add(sp, x, y);
    }
    return null;
  }

  /** 各鱼种此刻应有的数量。 */
  F.targetCounts = (clock, state) => {
    const out = {};
    for (const sp of Object.keys(G.FISH)) {
      const d = G.FISH[sp];
      let n = clock >= d.from && clock < d.to ? d.count : 0;
      if (n && state.daily.weather === '小雨' && d.zones.includes('river_shallow')) n += 2;
      if (d.daily && !state.flags[sp]) n = 0;
      out[sp] = n;
    }
    return out;
  };

  F.init = (m, state) => {
    map = m;
    G.fish.length = 0;
    G.spears.length = 0;
    allowed = {}; pools = {}; timers = {};
    for (const sp of Object.keys(G.FISH)) {
      const mask = new Uint8Array(G.ZONE_NAMES.length);
      let pool = [];
      for (const z of G.FISH[sp].zones) { mask[G.ZONE_NAMES.indexOf(z)] = 1; pool = pool.concat(map.zoneTiles[z]); }
      allowed[sp] = mask;
      pools[sp] = pool;
      timers[sp] = G.randRange(6, 10);
    }
    const want = F.targetCounts(state.clock, state);
    // 教学起点留一条岸边小鲫鱼，计入正常鱼群总数。
    const bank = map.spots?.fisherRiver?.[1];
    if (bank && want.crucian && state.day === 1 && !state.stats.caughtToday) {
      const x = (bank.x - 0.5) * TILE, y = (bank.y + 0.5) * TILE;
      if (fits('crucian', x, y)) {
        const f = F.add('crucian', x, y);
        f.t = 15;
        want.crucian--;
      }
    }
    for (const sp of Object.keys(want)) for (let i = 0; i < want[sp]; i++) spawn(sp, null);
  };

  F.inRange = (player, x, y, tool) => G.dist(player.x, player.y, x, y) <= tool.range * TILE + 1e-6;

  const tileIndex = (f) => {
    const tx = Math.floor(f.x / TILE), ty = Math.floor(f.y / TILE);
    return G.Map.inBounds(map, tx, ty) ? ty * map.w + tx : -1;
  };
  /** 这条鱼是不是在岸上（沙滩上的蛤蜊、螃蟹）。桥和码头底下仍然是水。 */
  F.onLand = (f) => {
    const i = tileIndex(f);
    return i < 0 || (map.terrain[i] !== G.T.SHALLOW && map.terrain[i] !== G.T.DEEP);
  };
  /** 这条鱼是不是游到了桥或码头的木板底下（看不见，也点不到）。 */
  F.hidden = (f) => {
    const i = tileIndex(f);
    return i >= 0 && map.deck[i] > 0;
  };

  /** 离 (x,y) 最近、距离不超过 r 像素、且满足 filter 的鱼。 */
  F.nearest = (x, y, r, filter) => {
    let best = null, bestD = r;
    for (const f of G.fish) {
      if (f.out) continue;
      const d = G.dist(f.x, f.y, x, y);
      if (d <= bestD && (!filter || filter(f))) { bestD = d; best = f; }
    }
    return best;
  };

  /**
   * 落点判定（只判定，不改动任何东西）。
   * 徒手：优先抓得住的；等级 0 的按概率，其余归入 tooBig。
   * 鱼叉：鱼的等级不高于鱼叉才叉得住，否则归入 escaped。
   */
  F.resolveHit = (state, tool, list, x, y, isHand) => {
    const res = { caught: [], escaped: [], tooBig: [] };
    const near = [];
    for (const f of list) {
      if (f.out && f.fade < 0.5) continue;
      const d = G.dist(f.x, f.y, x, y);
      if (d <= tool.hitR) near.push({ f, d });
    }
    if (!near.length) return res;
    near.sort((a, b) => a.d - b.d);
    if (isHand) {
      const ok = near.find((n) => n.f.def.hand > 0);
      if (!ok) { res.tooBig.push(near[0].f); return res; }
      const p = Math.min(1, ok.f.def.hand + (ok.f.mode === 'flee' ? 0 : CALM_BONUS));
      (G.chance(p) ? res.caught : res.escaped).push(ok.f);
      return res;
    }
    const can = near.filter((n) => n.f.def.tier <= tool.tier);
    if (!can.length) { res.escaped.push(near[0].f); return res; }
    for (const n of can.slice(0, tool.pierce)) res.caught.push(n.f);
    return res;
  };

  function startle(f, fromX, fromY) {
    if (f.def.still) return;
    f.mode = 'flee';
    f.t = G.randRange(1.2, 2);
    f.ang = Math.atan2(f.y - fromY, f.x - fromX) + G.randRange(-0.35, 0.35);
  }

  /** 惊动 (x,y) 周围 tiles 格内的鱼。 */
  F.scare = (x, y, tiles) => {
    const r = tiles * TILE;
    for (const f of G.fish) if (!f.out && G.dist(f.x, f.y, x, y) <= r) startle(f, x, y);
  };

  /** 朝 f.ang 游一步；前面出了水域就拐弯。 */
  function swim(f, step) {
    const look = Math.max(step, 4);
    for (const off of STEER) {
      const a = f.ang + off * f.turn;
      const c = Math.cos(a), s = Math.sin(a);
      if (!fits(f.sp, f.x + c * look, f.y + s * look)) continue;
      const nx = f.x + c * step, ny = f.y + s * step;
      if (!fits(f.sp, nx, ny)) continue;
      f.x = nx; f.y = ny; f.ang = a;
      return true;
    }
    return false;
  }

  function pickTarget(f, player, calm) {
    // 玩家站着不动时，附近的鱼会好奇地凑过来，但停在警觉半径外
    if (calm && G.chance(0.35)) {
      const d = G.dist(f.x, f.y, player.x, player.y);
      const keep = f.def.alert * TILE * 0.5 + G.randRange(3, 9);
      if (d < 6 * TILE && d > keep) {
        const a = Math.atan2(f.y - player.y, f.x - player.x) + G.randRange(-0.6, 0.6);
        const tx = player.x + Math.cos(a) * keep, ty = player.y + Math.sin(a) * keep;
        if (fits(f.sp, tx, ty)) { f.tx = tx; f.ty = ty; return true; }
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = G.random() * Math.PI * 2;
      const r = G.randRange(1.2, 4) * TILE;
      const tx = f.x + Math.cos(a) * r, ty = f.y + Math.sin(a) * r;
      if (fits(f.sp, tx, ty)) { f.tx = tx; f.ty = ty; return true; }
    }
    return false;
  }

  /** 出手落点：判定、入库、水花。 */
  function land(sp, ctx) {
    const state = ctx.state;
    const tool = sp.tool;
    const res = F.resolveHit(state, tool, G.fish, sp.x1, sp.y1, tool.hand);
    for (const f of res.caught) {
      if (G.addItem(state, f.sp, 1) < 1) { G.bus.emit('toast', { text: '鱼篓满了，先去做菜吧', kind: 'warn' }); continue; }
      const i = G.fish.indexOf(f);
      if (i >= 0) G.fish.splice(i, 1);
      state.stats.caught[f.sp] = (state.stats.caught[f.sp] || 0) + 1;
      state.stats.caughtToday++;
      G.bus.emit('fish:caught', { sp: f.sp, x: f.x, y: f.y, hand: tool.hand });
    }
    for (const f of res.escaped) G.bus.emit('fish:escaped', { sp: f.sp, x: f.x, y: f.y, hand: tool.hand });
    for (const f of res.tooBig) G.bus.emit('fish:toobig', { sp: f.sp, x: f.x, y: f.y });
    const r = tool.hand ? G.SPLASH_HAND : G.SPLASH_SPEAR;
    G.bus.emit('splash', {
      x: sp.x1, y: sp.y1, r, hand: tool.hand,
      water: G.Map.isWater(map, Math.floor(sp.x1 / TILE), Math.floor(sp.y1 / TILE)),
      hit: res.caught.length > 0,
    });
    F.scare(sp.x1, sp.y1, r);
  }

  /**
   * 朝 (x,y) 出手：徒手扑过去，或投出鱼叉。超出射程时落在射程边缘。
   * 返回 'grab' | 'throw' | 'cooldown' | 'full'。
   */
  F.strike = (ctx, x, y) => {
    const { state, player } = ctx;
    const tool = G.tool(state);
    if (player.cooldown > 0) return 'cooldown';
    if (G.fishCount(state) >= G.fishCap(state)) {
      G.bus.emit('toast', { text: '鱼篓满了，先去做菜吧', kind: 'warn' });
      return 'full';
    }
    const max = tool.range * TILE;
    const dx = x - player.x, dy = y - player.y;
    let d = Math.hypot(dx, dy);
    if (d > max) { x = player.x + (dx / d) * max; y = player.y + (dy / d) * max; d = max; }
    player.cooldown = tool.cooldown;
    G.Actor.face(player, x, y);
    player.act = { type: tool.hand ? 'grab' : 'throw', t: 0, dur: 0.3 };
    G.spears.push({
      hand: tool.hand, tool,
      x0: player.x, y0: player.y - 8, x1: x, y1: y,
      t: 0, dur: tool.hand ? HAND_TIME : d / (G.SPEAR_SPEED * TILE),
    });
    G.bus.emit('strike', { hand: tool.hand, x, y });
    return tool.hand ? 'grab' : 'throw';
  };

  F.update = (dt, ctx) => {
    const { state, player } = ctx;
    if (player.cooldown > 0) player.cooldown = Math.max(0, player.cooldown - dt);

    for (let i = G.spears.length - 1; i >= 0; i--) {
      const sp = G.spears[i];
      sp.t += dt;
      if (sp.t >= sp.dur) { G.spears.splice(i, 1); land(sp, ctx); }
    }

    const clock = state.clock;
    const calm = !player.moving && player.still >= STILL_TIME;
    const have = {};
    for (let i = G.fish.length - 1; i >= 0; i--) {
      const f = G.fish[i];
      const def = f.def;
      f.age += dt;
      if (f.out) {
        if (f.outT > 0) f.outT -= dt;
        else { f.fade -= dt / 1.2; if (f.fade <= 0) { G.fish.splice(i, 1); continue; } }
      } else if (clock < def.from || clock >= def.to || (def.daily && !state.flags[f.sp])) {
        f.out = true;
        f.outT = G.randRange(0, 4);
      } else {
        have[f.sp] = (have[f.sp] || 0) + 1;
      }
      if (def.still) continue;

      const alertR = def.alert * TILE * (calm ? 0.5 : 1);
      if (f.mode !== 'flee' && G.dist(f.x, f.y, player.x, player.y) < alertR) startle(f, player.x, player.y);

      if (f.mode === 'flee') {
        f.t -= dt;
        swim(f, def.flee * TILE * dt);
        if (f.t <= 0) { f.mode = 'pause'; f.t = G.randRange(0.3, 0.9); }
      } else if (f.mode === 'cruise') {
        const dx = f.tx - f.x, dy = f.ty - f.y;
        const dd = Math.hypot(dx, dy);
        const step = def.cruise * TILE * dt;
        if (dd <= step + 0.5) { f.mode = 'pause'; f.t = G.randRange(0.5, 2.5); }
        else {
          const nx = f.x + (dx / dd) * step, ny = f.y + (dy / dd) * step;
          f.ang = Math.atan2(dy, dx);
          if (fits(f.sp, nx, ny)) { f.x = nx; f.y = ny; }
          else { f.mode = 'pause'; f.t = G.randRange(0.2, 0.6); }
        }
      } else {
        f.t -= dt;
        if (f.t <= 0) {
          if (pickTarget(f, player, calm)) f.mode = 'cruise';
          else f.t = 0.5;
        }
      }
    }

    // 少了就补：每个鱼种各自每 6–10 秒补一条
    const want = F.targetCounts(clock, state);
    for (const sp of Object.keys(want)) {
      if ((have[sp] || 0) >= want[sp]) continue;
      timers[sp] -= dt;
      if (timers[sp] > 0) continue;
      timers[sp] = spawn(sp, player) ? G.randRange(6, 10) : 2;
    }
  };
})(globalThis.G = globalThis.G || {});
