// 小馆这栋楼怎么露出来：人在外头看见整栋楼，进门就掀开屋顶看一楼，上了楼看二楼。
// 人算在哪一层、点得到什么是规则，在 G.Sim.where / G.Sim.pick；这里只管画，还有隔着屋顶、楼板时，店里、楼上有事怎么让人知道。
(function (G) {
  'use strict';

  const L = (G.Lodge = {});
  const Ho = G.House, S = G.Sprites, TILE = G.TILE, LIFT = G.Inn.LIFT, PAL = G.PAL;
  const BASE = 335;                              // 整栋楼按墙脚排前后
  const FADE = 0.25;                             // 掀开、盖上要几秒
  const THIN = 0.4;                              // 人走到楼背后，楼变得多透
  const DOOR = { x: 384, y: 286 }, STAIRS = { x: 384, y: 164 };      // 门口、楼梯口：看不见的事从这儿冒出来
  let at = 'one', thin = 1, snap = true;

  L.out = 0;                                     // 整栋楼现在露出几成（0–1）
  L.two = 0;                                     // 二楼现在露出几成
  const floors = () => (G.state.buildings.inn ? 2 : 1);
  const dusk = () => G.clamp((G.state.clock - 17) * 1.5, 0, 1);
  /** 二楼的人和东西画在楼板上头，自己按 y 排前后。 */
  L.sort = (y) => BASE + y / 1000;
  const inHouse = (x, y) => { const r = G.map.restaurant; return x >= (r.ox - 1) * TILE && x < (r.ox + r.w + 1) * TILE && y >= (r.oy - 2) * TILE && y < (r.oy + r.h + 1) * TILE; };

  /** 每帧先调：这会儿该露出哪一层，掀到几成了。 */
  L.frame = (dt) => {
    const p = G.player, was = at;
    at = G.Sim.where();
    const go = (v, on) => (snap ? +on : G.clamp(v + (on ? dt : -dt) / FADE, 0, 1));
    L.out = go(L.out, at === 'out');
    L.two = go(L.two, at === 'two');
    const top = Ho.at(floors()).y, behind = at === 'out' && p.y > top && p.y < G.map.restaurant.oy * TILE - TILE && p.x > 258 && p.x < 510;
    thin = snap ? 1 : thin + G.clamp((behind ? THIN : 1) - thin, -dt * 4, dt * 4);
    snap = false;
    return was !== at;
  };
  /** 盖严实了的屋顶、楼板底下的东西不用画（省得墙角从收窄的屋顶边上露出来）。 */
  L.hides = (o) => {
    const r = G.map.restaurant;
    return ((L.out === 1 && thin === 1) || L.two === 1) && o.x >= r.ox - 1 && o.x + o.w <= r.ox + r.w + 1 && o.y >= r.oy - 1 && o.y + o.h <= r.oy + r.h + 1;
  };
  /** 人是不是正站在门前看这栋楼（0–1）：越往南走远越淡。 */
  L.facing = () => {
    const p = G.player, r = G.map.restaurant, foot = (r.oy + r.h + 1) * TILE;
    if (at !== 'out' || p.y < foot || p.x < (r.ox - 4) * TILE || p.x > (r.ox + r.w + 4) * TILE) return 0;
    return G.clamp(1 - (p.y - foot - 2 * TILE) / (2 * TILE), 0, 1);
  };
  /** 换了一局、从小屋出来：直接就是该有的样子，不用慢慢掀。 */
  L.reset = () => { snap = true; };

  /** 一楼 (x, y) 出了点事，字从哪儿冒：看得见就是原处；在外头是门口，在二楼是楼梯口。 */
  L.spot = (x, y) => (at === 'one' || !inHouse(x, y) ? { x, y } : at === 'out' ? DOOR : STAIRS);
  /** 楼上第 i 间出了点事，字从哪儿冒：在二楼是那间房，在外头是那扇窗，在一楼是楼梯顶上。 */
  L.room = (i) => {
    const r = G.Inn.ROOMS[i], w = Ho.windowOf(i);
    return at === 'two' ? { x: r.at[0] * TILE + 8, y: r.at[1] * TILE + 8 - LIFT - 24 } : at === 'out' ? { x: w.x + w.w / 2, y: w.y } : { x: STAIRS.x, y: STAIRS.y + 12 };
  };

  const lookOf = (g) => g.look || (g.look = g.town ? G.TownArt.stranger(g.town, g.seed) : S.look(g.seed));
  const lodger = (i) => G.Inn.guests.find((g) => g.room === i && g.stage === 'stay');
  /** 第 i 间的窗户亮不亮：有人住，还没睡。 */
  const awake = (s, i) => { const g = s.inn.rooms[i] && s.inn.rooms[i].st === 'in' && lodger(i); return !!g && !g.bed; };

  // ---------- 楼 ----------

  function front(add, env, k) {
    const s = env.state, n = floors(), a = Ho.at(n), st = G.map.restaurant.stage, up = env.state.construction;
    add(BASE, Ho.front(st, n, env.look), a.x, a.y, k);
    const lit = dusk() * k;
    if (lit > 0) {
      const shop = s.open || G.customers.length > 0;
      if (shop) for (const w of Ho.WINDOWS.one) add(BASE + 0.01, Ho.pane(w.w, w.h, true), w.x, w.y, lit);
      if (n === 2) s.inn.rooms.forEach((r, i) => { if (awake(s, i)) { const w = Ho.windowOf(i); add(BASE + 0.01, Ho.pane(w.w, w.h, true), w.x, w.y, lit); } });
    }
    if (up && (up.id === 'inn' || up.id === 'restaurant')) { const q = Ho.scaffoldAt(n); add(BASE + 0.02, Ho.scaffold(n), q.x, q.y, k); }
  }

  function upstairs(add, env, k) {
    const s = env.state, night = s.clock >= 17.5 || s.clock < 7;
    add(BASE, Ho.upper(G.map.restaurant.stage, s.inn.rooms.length, env.look), Ho.UP.x, Ho.UP.y, k);
    const dark = s.clock < 7 ? 1 : dusk();
    if (dark > 0) for (const x of Ho.SKY) add(BASE + 0.001, Ho.nightSky(), x, 135, k * dark);
    s.inn.rooms.forEach((q, i) => {
      const r = G.Inn.ROOMS[i], g = lodger(i), abed = !!g && g.bed, foot = (r.bed[1] + 2) * TILE, low = (r.table[1] + 1) * TILE;
      const bed = Ho.bed(i, q.st === 'dirty' ? 'mess' : abed ? 'in' : 'made', abed ? lookOf(g) : null), table = Ho.table(!!g && !abed && night);
      add(L.sort(foot - 1), bed, r.bed[0] * TILE, foot - LIFT - bed.height, k);
      add(L.sort(low - 1), table, r.table[0] * TILE, low - LIFT - table.height, k);
    });
  }

  function things(add, env) {
    if (G.map.restaurant.stage === 'A') return;
    if (L.two > 0 && G.Inn.map) upstairs(add, env, L.two);
    if (L.out > 0) front(add, env, L.out * thin);
  }
  /** 住客。睡下的跟床一起画。 */
  function actors(queue) {
    if (G.Town.at) return;
    for (const g of G.Inn.guests) if (!(g.bed && g.stage === 'stay')) queue(g.actor, lookOf(g));
  }

  // ---------- 灯 ----------

  /** 屋里的灯只有看得见那一层才照得出来；在外头换成门口的灯笼和亮着的窗，在二楼换成走廊和客房的灯。 */
  L.lights = (list) => {
    if (at === 'one') return list;
    const s = G.state, all = list.filter((l) => !l.in);
    if (at === 'out') {
      for (const l of Ho.LAMPS) all.push({ x: l.x, y: l.y, r: 44 });
      const pane = (w, r) => all.push({ x: w.x + w.w / 2, y: w.y + w.h / 2 + 3, r });
      if (s.open || G.customers.length) for (const w of Ho.WINDOWS.one) pane(w, 26);
      if (s.buildings.inn) s.inn.rooms.forEach((_, i) => { if (awake(s, i)) pane(Ho.windowOf(i), i < 2 ? 20 : 28); });
      return all;
    }
    for (const x of [320, 384, 448]) all.push({ x, y: 214, r: 54 });                   // 走廊
    s.inn.rooms.forEach((_, i) => { const r = G.Inn.ROOMS[i]; if (awake(s, i)) all.push({ x: r.table[0] * TILE + 8, y: r.table[1] * TILE - LIFT, r: 44 }); });
    return all;
  };

  // ---------- 盖在上头的：炊烟、小牌子、气泡 ----------

  let puff = 0;
  function smoke(wg, cam, time, k) {
    const q = Ho.smoke(floors());
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.32 + i / 5) % 1, size = 2 + Math.floor(t * 5), x = q.x + 5 + Math.sin(time * 0.9 + t * 5) * 3 * t + t * 9, y = q.y - t * 30;
      wg.fillStyle = `rgba(250,246,240,${(0.7 * (1 - t) * k * puff).toFixed(3)})`;
      wg.fillRect(Math.round(x - size / 2) - cam.x, Math.round(y - size) - cam.y, size, size);
      wg.fillRect(Math.round(x - size / 2) - cam.x + 1, Math.round(y - size) - cam.y - 1, Math.max(1, size - 2), size + 2);
    }
  }
  /** 气泡角上的数。 */
  function badge(wg, x, y, n) {
    const text = String(n), w = text.length * 4 + 3;
    wg.fillStyle = PAL.line; wg.fillRect(x - w, y, w, 9);
    wg.fillStyle = '#c8553d'; wg.fillRect(x - w + 1, y + 1, w - 2, 7);
    G.Room.digits({ p: (px, py, col) => { wg.fillStyle = col; wg.fillRect(px, py, 1, 1); } }, text, x - w + 2, y + 2, '#fff8e8');
  }
  /** 店里有人等着：做好了的金底、催得急的红条。 */
  function news(wg, cam, time, x, y) {
    const R = G.Render, q = G.Restaurant.brief(), cat = G.Events.cat && G.Events.cat.state === 'wait' && !G.Sim.seen(G.Events.cat.actor);
    if (!q && !cat) return false;
    const bob = Math.floor(time * (q && (q.ready || q.left < 0.4) ? 4 : 2)) % 2, left = x - cam.x, top = y - cam.y - bob;
    if (cat) { wg.drawImage(R.bubble(false), left + (q ? 14 : -11), top); wg.drawImage(G.Icons.get('cat'), left + (q ? 17 : -8), top + 1); }
    if (!q) return true;
    wg.drawImage(R.bubble(q.ready), left - 11, top);
    wg.drawImage(G.Icons.get(q.icon === 'soup' ? 'pot' : q.icon), left - 8, top + 1);
    if (q.n > 1) badge(wg, left + 13, top - 3, q.n);
    R.bar(left - 8, top + 17, 16, q.left);
    return true;
  }
  const ICON = { water: 'kettle', dish: 'tray', bed: 'bed' };
  function overlay(wg, cam, time, dt) {
    if (G.map.restaurant.stage === 'A' || at !== 'out') return;
    const s = G.state;
    puff = G.clamp(puff + (s.stove.slots.some(Boolean) || s.pot.n ? dt : -dt) * 0.8, 0, 1);
    if (puff > 0) smoke(wg, cam, time, L.out * thin);
  }
  /** 小牌子和气泡画在夜色上头，天黑了也看得清。 */
  function signs(wg, cam, time) {
    if (G.map.restaurant.stage === 'A' || at === 'one') return;
    const s = G.state, R = G.Render, door = at === 'out' ? news(wg, cam, time, DOOR.x, DOOR.y - 26) : (news(wg, cam, time, STAIRS.x, STAIRS.y - 14), false);
    for (const job of G.Inn.todo(s)) {
      if (at === 'out' && job.kind === 'bed') continue;                                // 铺床不急，在外头不催
      const r = G.Inn.ROOMS[job.room], w = Ho.windowOf(job.room);
      const x = at === 'out' ? w.x + w.w / 2 : (job.kind === 'bed' ? r.bed[0] : r.seat[0]) * TILE + 8;
      const y = at === 'out' ? w.y - (door && job.room === 4 ? 33 : 24) : (job.kind === 'bed' ? r.bed[1] * TILE - 18 : r.seat[1] * TILE - 38) - LIFT;
      R.remind(x, y, ICON[job.kind], job.ok && job.kind !== 'bed');
    }
  }

  L.init = () => {
    const R = G.Render, bus = { on: G.Town.hear };
    R.things.push(things);
    R.actors.push(actors);
    R.overlays.push(overlay);
    R.signs.push(signs);
    bus.on('home:leave', L.reset);
    bus.on('inn:in', (e) => { const q = L.room(e.room); if (at !== 'one') R.float(q.x, q.y, '住下了', { icon: 'bed', dur: 1.4 }); });
    bus.on('inn:give', (e) => {
      const q = L.room(e.room);
      R.float(q.x, q.y, e.coins ? '+' + e.coins : '♥ 多谢', { icon: e.coins ? 'coin' : 'kettle', big: !!e.coins, color: e.coins ? '#ffe27a' : '#ffbc92', dur: 1.6 });
    });
    bus.on('inn:tidy', (e) => { const q = L.room(e.room); if (at !== 'one') { R.float(q.x, q.y, '铺好了', { icon: 'bed', color: '#d8f5b0', dur: 1.2 }); R.burst(q.x, q.y + 14, 6, ['#ffffff', '#fff6c8'], 26, 60, 0.6); } });
    bus.on('inn:pay', (e) => {
      const q = L.room(e.room);
      R.float(q.x, q.y, '房钱 +' + e.coins, { icon: 'coin', big: true, color: '#ffe27a', dur: 2 });
      R.float(q.x, q.y - 13, e.text, { color: e.happy ? '#ffd342' : '#fff3d6', dur: 2.6 });
      R.burst(q.x, q.y + 8, 8, ['#ffd65a', '#fff6c8', '#e8a92e'], 34, 100, 0.6);
    });
  };
})(globalThis.G = globalThis.G || {});
