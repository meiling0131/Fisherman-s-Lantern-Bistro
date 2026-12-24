// 小馆这栋楼怎么露出来：人在外头看见整栋楼，进门就掀开屋顶看一楼，上了楼看二楼；过节、办鱼宴时的打扮也在这儿。
// 人算在哪一层、点得到什么是规则，在 G.Sim.where / G.Sim.pick；这里只管画，还有隔着屋顶、楼板时，店里、楼上有事怎么让人知道。
(function (G) {
  'use strict';

  const L = (G.Lodge = {});
  const R = G.Render, { wg, sx, sy } = R, Ho = G.House, S = G.Sprites, TILE = G.TILE, LIFT = G.Inn.LIFT, PAL = G.PAL;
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
    const s = env.state, n = floors(), a = Ho.at(n), st = G.map.restaurant.stage;
    add(BASE, Ho.front(st, n, env.look), a.x, a.y, k);
    const lit = dusk() * k;
    if (lit > 0) {
      const shop = s.open || G.customers.length > 0;
      if (shop) for (const w of Ho.WINDOWS.one) add(BASE + 0.01, Ho.pane(w.w, w.h, true), w.x, w.y, lit);
      if (n === 2) s.inn.rooms.forEach((r, i) => { if (awake(s, i)) { const w = Ho.windowOf(i); add(BASE + 0.01, Ho.pane(w.w, w.h, true), w.x, w.y, lit); } });
    }
    if (G.Building.site(s, 'inn') || G.Building.site(s, 'restaurant')) { const q = Ho.scaffoldAt(n); add(BASE + 0.02, Ho.scaffold(n), q.x, q.y, k); }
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
  function smoke(k) {
    const q = Ho.smoke(floors());
    for (let i = 0; i < 5; i++) {
      const t = (R.time * 0.32 + i / 5) % 1, size = 2 + Math.floor(t * 5), x = sx(q.x + 5 + Math.sin(R.time * 0.9 + t * 5) * 3 * t + t * 9 - size / 2), y = sy(q.y - t * 30 - size);
      wg.fillStyle = `rgba(250,246,240,${(0.7 * (1 - t) * k * puff).toFixed(3)})`;
      wg.fillRect(x, y, size, size); wg.fillRect(x + 1, y - 1, Math.max(1, size - 2), size + 2);
    }
  }
  /** 店里有人等着：做好了的金底、催得急的红条。 */
  function news(x, y) {
    const q = G.Restaurant.brief(), cat = G.Events.cat && G.Events.cat.state === 'wait' && !G.Sim.seen(G.Events.cat.actor);
    if (!q && !cat) return false;
    const left = sx(x), top = sy(y) - Math.floor(R.time * (q && (q.ready || q.left < 0.4) ? 4 : 2)) % 2;
    if (cat) R.bubble(left + (q ? 25 : 0), top, false, 'cat');
    if (!q) return true;
    R.bubble(left, top, q.ready, q.icon === 'soup' ? 'pot' : q.icon);
    if (q.n > 1) R.badge(left + 13, top - 3, q.n);
    R.bar(left - 8, top + 17, 16, q.left);
    return true;
  }
  const ICON = { water: 'kettle', dish: 'tray', bed: 'bed' };
  function overlay(_, cam, time, dt) {
    if (G.map.restaurant.stage === 'A' || at !== 'out') return;
    const s = G.state;
    puff = G.clamp(puff + (s.stove.slots.some(Boolean) || s.pot.n ? dt : -dt) * 0.8, 0, 1);
    if (puff > 0) smoke(L.out * thin);
  }
  /** 小牌子和气泡画在夜色上头，天黑了也看得清。 */
  function signs() {
    if (G.map.restaurant.stage === 'A' || at === 'one') return;
    const s = G.state, door = at === 'out' ? news(DOOR.x, DOOR.y - 26) : (news(STAIRS.x, STAIRS.y - 14), false);
    for (const job of G.Inn.todo(s)) {
      if (at === 'out' && job.kind === 'bed') continue;                                // 铺床不急，在外头不催
      const r = G.Inn.ROOMS[job.room], w = Ho.windowOf(job.room);
      const x = at === 'out' ? w.x + w.w / 2 : (job.kind === 'bed' ? r.bed[0] : r.seat[0]) * TILE + 8;
      const y = at === 'out' ? w.y - (door && job.room === 4 ? 33 : 24) : (job.kind === 'bed' ? r.bed[1] * TILE - 18 : r.seat[1] * TILE - 38) - LIFT;
      R.remind(x, y, ICON[job.kind], job.ok && job.kind !== 'bed');
    }
  }

  // ---------- 打扮 ----------

  const EAVE = 305, TOP_EAVE = 264;              // 一楼、二楼的屋檐在哪一行（像素）
  const FLAGS = ['#e2483a', '#ffd342', '#56be9c', '#5a9ad8'], TRIM = { red: '#ed6951', jade: '#56be9c' };
  /** 鱼宴当天拉两串三角彩旗，两张画轮着飘；还没有墙的时候，挂在三根竹竿上。 */
  function bunting(r, y) {
    const w = (r.w * TILE - 4) / 2, poles = r.stage === 'A', wave = Math.floor(R.time * 3) % 2;
    wg.drawImage(R.stamp(`bunting:${w}:${poles}:${wave}`, w * 2 + 4, 29, (b) => {
      if (poles) for (let i = 0; i < 3; i++) b.r(i * w, 0, 4, 28, PAL.line).r(1 + i * w, 1, 2, 26, '#c9b45a');
      for (let side = 0; side < 2; side++) for (let i = 0, last = null; i <= w; i++) {
        const k = i / w, top = 3 + Math.round(4 * k * (1 - k) * 11), x = 1 + side * w + i, from = last == null ? top : Math.min(top, last), n = Math.floor(i / 8), q = i % 8;
        b.r(x, from, 1, Math.max(top, last || 0) - from + 1, PAL.line);
        last = top;
        if (q < 6) b.r(x, top + 1, 1, [2, 5, 7, 6, 4, 1][q] + (q > 1 && q < 5 ? (wave + n) % 2 : 0), FLAGS[(n + side) % FLAGS.length]);
      }
    }), sx(r.ox * TILE + 1), sy(y) - 3);
  }
  /** 过节那天挂一串红灯笼；还没有墙的时候挂在竹竿上。 */
  function garland(r, y) {
    const x0 = r.ox * TILE + 2, w = r.w * TILE - 4, n = Math.round(w / 24), id = G.Fest.dress(G.state);
    for (let i = 0; i < n; i++) {
      const x = sx(x0 + (i + 0.5) * w / n), c = id ? G.FestArt.hang(id, i) : G.Extras.lamp();
      if (r.stage === 'A') { wg.fillStyle = PAL.line; wg.fillRect(x - 1, sy(y) - 2, 3, 28); wg.fillStyle = '#c9b45a'; wg.fillRect(x, sy(y) - 1, 1, 26); }
      wg.drawImage(c, x - (c.width >> 1) + Math.round(Math.sin(R.time * 1.6 + i)), sy(y));
    }
  }
  /** 灯笼、彩旗、门边的旗、灶上的热气，画在人和东西上头。掀开屋顶时挂在后墙上，盖着的时候挂在屋檐下。 */
  L.trim = (env) => {
    const s = env.state, r = G.map.restaurant, wall = r.oy * TILE, inside = at === 'one', level = s.buildings.restaurant;
    if (G.Year.fest(s) || G.Fest.dress(s)) garland(r, inside ? wall - 27 : at === 'out' && s.buildings.inn ? TOP_EAVE : EAVE);
    if (inside) for (const side of [-1, 1]) {                 // 门边挂旗，等级越高越长，配色跟着玩家选的街灯
      const x = sx((r.door[0].x + 1 + side * 1.5) * TILE), y = sy(r.door[0].y * TILE);
      wg.fillStyle = PAL.line; wg.fillRect(x, y - 8, 2, 18); wg.fillRect(x - 4, y - 8, 10, 3);
      wg.fillStyle = TRIM[s.lantern] || '#ffca50'; wg.fillRect(x - 3, y - 6, 8, 6 + level);
      wg.fillStyle = '#ab4532'; for (let i = 0; i < level; i++) wg.fillRect(x - 2 + i % 3 * 2, y - 4 + Math.floor(i / 3) * 3, 1, 2);
    }
    if (G.Feast.phase(s) === 'day') bunting(r, inside ? wall - 25 : EAVE - 2);
    if (env.busy && inside) for (let i = 0; i < 3; i++) {
      const k = (R.time * 10 + i * 6) % 18;
      wg.fillStyle = `rgba(255,250,223,${0.9 - k / 20})`;
      wg.fillRect(sx(r.ox * TILE + 10 + i * 5 + Math.sin(k / 3) * 2), sy(wall - 8 - k), 2, 4);
    }
  };

  L.init = () => {
    const bus = { on: G.Town.hear };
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
