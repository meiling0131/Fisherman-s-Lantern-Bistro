// 把运输线画到画面里：竹水槽和槽里漂的鱼、索道和吊篮、大堂的水道和漂着的菜；还有机器捞上来、送到站时的飘字。
// 村口的门楼（人走到底下变透明）和罩着东山的雾也在这儿画。
// 东西走到哪了看 G.Auto.cargo / G.Auto.floats，这里只管画。
(function (G) {
  'use strict';

  const W = (G.Works = {});
  const A = G.Auto, Mc = G.Machines, S = G.Sprites, TILE = G.TILE;
  const AIR = 1e6;                               // 架在半空的：盖在所有人和房子上面
  const LOW = 330;                               // 水槽低，伸到小馆的屋檐底下去
  const LEGS = 17;                               // 水槽离地多高（像素）
  const HANG = 34;                               // 索道的杆子有多高
  const SIDE = 6;                                // 去的一根绳、回的一根绳，各离杆子中线多远
  const WEST = [[8.9, 13.3], [9.7, 12.3], [13.3, 12.5]];      // 西岸的鱼笼过河接过来的那根竹管

  const has = (s, from) => A.linked(s, from) && (s.buildings[from] == null || s.buildings[from] > 0);
  const sag = (u, len) => Math.min(9, len * 0.05) * 4 * u * (1 - u);

  /** 水槽：木脚各按各的前后排，槽子架在半空。 */
  function pipe(add, key, at) {
    const p = Mc.pipe(key, at), leg = Mc.trestle(LEGS);
    for (const [x, y] of p.legs) add(y + LEGS, leg, Math.round(x - leg.width / 2), Math.round(y));
    add(LOW, p.c, p.x, p.y);
  }
  /** 索道：每个拐点一根杆子，两根缆绳微微垂着。 */
  function cable(add, key, at) {
    const c = Mc.cable(key, at, SIDE, sag), post = Mc.post(key === 'shop');
    for (const [x, y] of at) add(y * TILE + HANG, post, Math.round(x * TILE - post.width / 2), Math.round(y * TILE - 4));
    add(AIR, c.c, c.x, c.y);
  }
  /** 缆绳上 k（0–1）那一点的位置（像素）。 */
  function on(at, k, side) {
    const q = A.along(at, k);
    return { x: q.x * TILE + side, y: q.y * TILE + sag(q.u, q.len * TILE) };
  }

  let shade = 1, last = 0, clearing = 0;                              // 门楼现在多透明；上一帧的时刻；雾还要散几秒
  const CLEAR = 3, HEAP = 7;
  let heap = 0;                                                       // 门口的筐里还要冒几秒尖
  /** 门口的收货筐：雇了渔夫或者杂工才摆出来。 */
  function hamper(add, env) {
    const s = env.state;
    if (!s.residents.some((r) => r.job === 'fisher' || r.job === 'laborer' || G.Residents.bag(r))) return;
    const c = Mc.hamper(heap > env.time), d = G.map.spots.drop, base = d.y * TILE + 5;
    add(base, c, Math.round((d.x - 0.6) * TILE - c.width / 2), base - c.height + 1);
  }
  /** 工匠站定了敲：手上抡着锤子。朝北站着的，锤子在身子那边。 */
  function hammers(add) {
    for (const n of G.npcs) {
      const a = n.actor;
      if (n.res.job !== 'builder' || !n.foot || n.inside || n.customer || a.moving || a.floor === 2 || G.dist(a.x, a.y, (n.foot.x + 0.5) * TILE, (n.foot.y + 0.5) * TILE) > 6) continue;
      const down = !!a.act && a.act.t < a.act.dur * 0.7, left = a.dir === 'left', c = Mc.hammer(down, left);
      add(a.y + (a.dir === 'up' ? -0.5 : 0.5), c, Math.round(a.x + (left ? -4 - c.width : 4)), Math.round(a.y - (down ? 19 : 26)));
    }
  }
  function village(add, env) {
    const p = G.player, g = G.map.gate, dt = G.clamp(env.time - last, 0, 0.1);
    last = env.time;
    const under = p.x > (g.x - 0.6) * TILE && p.x < (g.x + g.w + 0.6) * TILE && p.y > (g.y - 2.6) * TILE && p.y < (g.y + g.h) * TILE + 6;
    shade += G.clamp((under ? 0.4 : 1) - shade, -dt * 4, dt * 4);
    const c = G.East.gate(), base = (g.y + g.h) * TILE;
    add(base - 1, c, Math.round((g.x + g.w / 2) * TILE - c.width / 2), base - c.height + 1, shade);
    // 雾：底下一层不动，上头一层慢慢飘；修通了就升起来散掉
    clearing = Math.max(0, clearing - dt);
    const k = G.map.fog ? 1 : clearing / CLEAR;
    if (!k) return;
    const f = G.map.fogAt, w = (G.map.w - f.x) * TILE, h = (f.y + 1) * TILE, up = Math.round((1 - k) * 40);
    for (const layer of [0, 1]) {
      const m = G.East.fog(w, h, layer), sway = layer ? Math.round(Math.sin(env.time * 0.25) * 14) : 0;
      add(h + layer * 0.1, m, f.x * TILE - m.pad + sway, (layer ? Math.round(Math.sin(env.time * 0.4) * 3) : 0) - up * (1 + layer), k * (layer ? 0.9 : 1));
    }
  }

  function things(add, env) {
    const s = env.state;
    if (G.Town.at) return;
    village(add, env);
    hamper(add, env);
    hammers(add);
    if (!s.buildings.line) return;
    if (has(s, 'trap')) {
      pipe(add, 'trap', A.ROUTES.trap.at);
      if (s.buildings.traps) pipe(add, 'west', WEST);
    }
    if (has(s, 'wheel')) pipe(add, 'wheel', A.ROUTES.wheel.at);
    for (const from of Object.keys(A.ROUTES)) {
      const r = A.ROUTES[from];
      if (!r.cable || !has(s, from)) continue;
      cable(add, from, r.at);
      const b = Mc.basket([]), k = 1 - (env.time / r.dur * 0.8) % 1, q = on(r.at, k, SIDE);      // 回程的空篮
      add(AIR + 1, b, Math.round(q.x - b.width / 2), Math.round(q.y));
    }
    for (const c of A.cargo) {
      const r = A.ROUTES[c.from], k = c.t / c.dur;
      if (r.cable) {
        const kinds = Object.keys(c.load), heap = kinds.length === 1 && c.load[kinds[0]] > 2;      // 就一样东西又装得多：堆三个
        const b = Mc.basket(heap ? [kinds[0], kinds[0], kinds[0]] : kinds), q = on(r.at, k, -SIDE);
        add(AIR + 1, b, Math.round(q.x - b.width / 2), Math.round(q.y + Math.sin(env.time * 5 + c.dur) * 0.6));
      } else {
        const q = A.along(r.at, k), sp = Object.keys(c.load)[0], f = S.fish(sp, Math.atan2(q.dy, q.dx), Math.floor(env.time * 6) % 2);
        add(LOW + 1, f, Math.round(q.x * TILE - f.width / 2), Math.round(q.y * TILE - f.height / 2));
      }
    }
    if (has(s, 'table')) {
      const r = G.map.restaurant, st = Mc.stream(r), raft = Mc.raft();
      add(-1, st.c, st.x, st.y);
      for (const f of A.floats) {
        const q = A.along(f.at, f.t / f.dur), x = q.x * TILE, y = q.y * TILE, bob = Math.floor(env.time * 3) % 2;
        add(y + 14, raft, Math.round(x - raft.width / 2), Math.round(y - 3));
        add(y + 14.1, G.Icons.get(f.id), Math.round(x - 8), Math.round(y - 13 - bob));
      }
    }
  }

  /** 机器的箱子在哪（像素）。 */
  W.boxAt = (id) => {
    const g = G.map.plots[id];
    if (!g) return null;
    return id === 'net' ? { x: g.x * TILE + 32, y: g.y * TILE + 20 } : { x: (g.x + g.w) * TILE - 8, y: (g.y + g.h) * TILE - 12 };
  };
  /** 这件工程在哪：有地块的在地块上，没有的在它起头的地方（像素）。 */
  W.siteAt = (id) => {
    const g = G.map.plots[id];
    if (g) return { x: (g.x + g.w / 2) * TILE, y: (g.y + g.h / 2) * TILE, top: g.y * TILE - (id === 'pier' ? 16 : 10) };
    const r = G.map.restaurant;
    if (id === 'traps') { const o = G.map.objects.find((q) => q.act === 'trap'); return { x: (o.x + 0.5) * TILE, y: (o.y + 0.5) * TILE, top: o.y * TILE - 14 }; }
    if (id === 'road') return { x: 56 * TILE, y: 18.5 * TILE, top: 17 * TILE - 4 };
    if (id === 'bazaar') return { x: 57 * TILE, y: 26 * TILE, top: 23.5 * TILE };      // 牌坊那儿
    if (id === 'cottage') { const o = G.map.objects.find((q) => q.act === 'home'), lv = G.state.buildings.cottage; return { x: (o.x + o.w / 2) * TILE, y: (o.y + o.h / 2) * TILE, top: o.y * TILE - (lv > 3 ? 20 : 6) }; }      // 小屋房顶上
    if (id === 'bath') { const lv = G.state.buildings.bath, q = G.Bath.SITE[G.Building.site(G.state, id) ? lv + 1 : Math.max(1, lv)]; return { x: (q.x + q.w / 2) * TILE, y: (q.y + q.h / 2) * TILE, top: q.y * TILE - 8 }; }      // 正挖着、刚砌好的那一口
    if (id === 'line') return { x: 17.6 * TILE, y: 11 * TILE, top: 9.4 * TILE };
    if (id === 'stove') return { x: (r.ox + 1) * TILE, y: r.oy * TILE, top: r.oy * TILE - 28 };
    if (id === 'inn') return { x: (r.ox + r.w / 2) * TILE, y: (r.oy - 2) * TILE, top: (r.oy - 2) * TILE - 14 };
    return { x: (r.ox + r.w / 2) * TILE, y: r.oy * TILE, top: (r.oy - 1) * TILE - 6 };      // 小馆：屋后正中
  };

  W.init = () => {
    const R = G.Render, bus = { on: G.Town.hear };
    R.things.push(things);
    bus.on('build:done', (e) => { if (e.id === 'road' && e.level === 1) clearing = CLEAR; });
    bus.on('auto:catch', (e) => {
      const q = W.boxAt(e.id);
      if (!q || !R.sees(q.x, q.y)) return;
      R.float(q.x, q.y - 14, '+1', { icon: e.item, color: '#d8f0ff', dur: 1.1 });
    });
    // 帮手手上又多了一件：只冒个图标，送到门口才报数
    bus.on('resident:fish', (e) => R.float(e.x, e.y - 24, '', { icon: e.sp, dur: 0.9 }));
    bus.on('resident:gather', (e) => R.float(e.x, e.y - 24, '', { icon: e.kind, dur: 0.9 }));
    bus.on('resident:haul', (e) => { heap = last + HEAP; if (R.sees(e.x, e.y)) R.gather(e.x - 8, e.y, e.got, true); });
    bus.on('auto:collect', (e) => { const q = W.boxAt(e.id); R.gather(q.x, q.y, e.got); });
    bus.on('auto:arrive', (e) => {
      const at = A.ROUTES[e.from].at, [x, y] = at[at.length - 1];
      if (!R.sees(x * TILE, y * TILE)) return;
      Object.keys(e.got).forEach((it, i) => R.float(x * TILE, y * TILE - 6 - 10 * i, '+' + e.got[it], { icon: it, color: '#fff6c8', dur: 1.1 }));
    });
  };
})(globalThis.G = globalThis.G || {});
