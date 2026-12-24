// 雇人开的渔船，看得见的那一半：船开出海湾、开回来、拖着浪；号子、冒的字泡；点船、点人的回应。
// 规则在 village/crew.js，船怎么画在 art/crew.js。盖了船才用得着，跟着晚到的那一批下载，一装进来就自己挂上。
(function (G) {
  'use strict';

  const C = G.Crew, A = G.CrewArt, R = G.Render, { clamp, TILE } = G;

  // ---------- 开在水上 ----------
  const WAKE = 2.8;                            // 尾浪几秒散掉
  const trail = [];                            // 尾浪：{ x, y, ang, k 多浓, t }
  let at = null;                               // 船这会儿在哪儿（像素）；停着、在外头是 null

  /** 舱里看得见几篓：打鱼的回来满着，卖货的出去满着。 */
  const cargo = (d, out) => ((d.job === 'sell') === out && d.job !== 'scout' ? 3 : d.job === 'scout' && !out ? 1 : 0);
  /** 正开着的船，跟人和房子一起按前后排。停着的归 G.Objects 画。 */
  function things(add, env) {
    const s = env.state, q = !G.Town.at && C.where(s);
    at = null;
    if (!q || !q.go) return;
    const { st, u } = C.phase(s), out = st === 'leave', x = q.x * TILE, y = q.y * TILE;
    const hoist = clamp(out ? (u - 0.05) / 0.3 : (1 - u) / 0.24, 0, 1);      // 出去一路升帆，快到了落帆
    const p = A.ship({ lv: C.level(s), ang: q.bow, hoist, k: Math.floor(env.time * 2.6) % 2, crew: A.aboard(), load: cargo(s.daily.crew, out) });
    at = { x, y, ang: q.bow, go: q.go, seen: q.seen };
    add(y + 15, p.c, Math.round(x - p.ax), Math.round(y - p.ay + Math.sin(env.time * 1.8)), q.seen);
    if (!G.Town.muted) G.Water.lit.push({ x: x + p.lamp.x, y: y + p.lamp.y, r: 44 });
  }
  /** 尾浪：船尾两道往外散开的白沫，中间一道搅碎的水。 */
  function wake(wg, cam, time, dt) {
    for (const q of trail) q.t += dt;
    while (trail.length && trail[0].t > WAKE) trail.shift();
    if (at) {
      const { L } = A.size(C.level(G.state)), x = at.x - Math.cos(at.ang) * L * 0.42, y = at.y - Math.sin(at.ang) * L * 0.42, last = trail[trail.length - 1];
      if (!last || Math.hypot(last.x - x, last.y - y) > 4) trail.push({ x, y, ang: at.ang, k: at.go * at.seen, t: 0, n: last ? last.n + 1 : 0 });
    }
    for (const q of trail) {
      const a = q.t / WAKE, off = 5 + q.t * 7, k = q.k * (1 - a), nx = -Math.sin(q.ang), ny = Math.cos(q.ang), e = (G.hash2(q.n, 3) - 0.5) * 9;
      wg.fillStyle = `rgba(240,253,255,${(k * 0.75).toFixed(3)})`;
      for (const s of [-1, 1]) wg.fillRect(Math.round(q.x + nx * off * s - cam.x), Math.round(q.y + ny * off * s * 0.86 - cam.y), a < 0.5 ? 3 : 2, 1);
      if (a > 0.5) continue;
      wg.fillStyle = `rgba(190,234,244,${(k * 0.6).toFixed(3)})`;
      wg.fillRect(Math.round(q.x + nx * e - cam.x), Math.round(q.y + ny * e - cam.y), 3, 1);
    }
  }

  // 头一回画到要现画：趁人上了船、趁快回来，一张一张先备好
  let todo = [], ready = '';
  function brew() {
    const t = performance.now();
    while (todo.length && performance.now() - t < 5) todo.shift()();
    if (todo.length) setTimeout(brew, 30);
  }
  function ahead(s) {
    const d = s.daily.crew, back = d.on === 1, near = back ? C.landAt(s) - s.clock < 1 : C.aboard() > 0 && C.aboard() >= C.hands(s).length, key = `${s.day}:${back}:${C.aboard()}:${C.level(s)}`;
    if (!near || d.on > 1 || ready === key) return;
    ready = key;
    const busy = todo.length;
    todo = A.ahead(C.level(s), A.aboard(), cargo(back ? d : { job: s.crew.job }, !back), back);
    if (!busy) brew();
  }

  R.things.push(things);
  R.under.push(wake);
  G.Px.onLost(() => { ready = ''; });

  /** 每帧：该备的画备一备。 */
  const tick = () => { const s = G.state; if (s && C.level(s) && !G.Sim.paused) ahead(s); };
  R.signs.push(tick);
})(globalThis.G = globalThis.G || {});
