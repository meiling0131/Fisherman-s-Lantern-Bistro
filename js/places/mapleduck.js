// 枫桥的鸭子：她往哪边来，鸭子往反方向挪；慢慢走排成一队，追急了炸开，过一会儿又凑到一起。逼到墙角的从她身边窜回家，卡不住。
// 领头那只叫「掉头」，爱往回跑；齐过几回，喊它一声，它带整队回家。坐标是格，带小数；它们在哪儿（D.it）不进存档。
(function (G) {
  'use strict';

  const { TILE } = G, { did, mark } = G.Outing, N = 10, NOON = 12;
  const D = (G.Ducks = { N, TRUST: 5, it: null });
  const me = (s) => s.towns.maple;
  // [x0, y0, x1, y1] 草滩，圈里，小桥，桥头。河岸高，都得走桥
  const FIELD = [1, 34, 16, 40], PEN = [2, 26, 9, 28], LAND = [FIELD, PEN, [6, 32, 7, 33], [2, 30, 10, 31], [6, 29, 7, 29]];
  const SPOTS = [[8.5, 27.6], [6.5, 26.6], [7.6, 26.5], [8.8, 26.6], [9.4, 28.4], [9.5, 27.4], [6.4, 27.7], [4.9, 28.4], [3.8, 28.5], [2.8, 28.4]];
  const HERD = [[4.4, 36.2], [8.6, 35.4], [10.8, 37.2], [3.1, 38.6], [6.7, 38.4], [9.4, 39.3], [12.3, 35.8], [15.2, 36.4], [14.8, 38.3], [15.8, 37.6]];

  const ray = (a, n) => ({ x: Math.cos(a) * n, y: Math.sin(a) * n }), RAYS = Array.from({ length: 16 }, (_, i) => ray(i * Math.PI / 8, 1));
  const unit = (v) => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; }, dot = (a, b) => a.x * b.x + a.y * b.y;
  const to = (a, b) => unit({ x: b.x - a.x, y: b.y - a.y }), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const inside = (d, [x0, y0, x1, y1]) => d.x >= x0 && d.y >= y0 && d.x < x1 + 1 && d.y < y1 + 1;
  const best = (list, k) => list.reduce((a, q) => { const n = k(q); return a && a.n >= n ? a : { n, q }; }, null);
  const wet = (d) => G.Map.isWater(G.map, Math.floor(d.x), Math.floor(d.y));
  const px = (d) => ({ x: d.x * TILE, y: d.y * TILE }), tell = (what, d, more) => G.bus.emit('duck:' + what, Object.assign(px(d), more));
  const say = (text, at) => G.bus.emit('town:hello', Object.assign({ text }, at));

  let field = null;
  function survey() {
    const { map } = G, { w, h } = map, home = new Float32Array(w * h).fill(Infinity), next = new Int32Array(w * h).fill(-1), line = [28 * w + 6, 28 * w + 7];
    const open = (i) => !map.blocked[i] && LAND.some((r) => inside({ x: i % w, y: (i / w) | 0 }, r));
    for (const i of line) home[i] = 0;
    for (const i of line) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const j = i + dx + dy * w, d = home[i] + (dx && dy ? 1.42 : 1);
      if (open(j) && d < home[j] - 1e-6 && !(dx && dy && !(open(i + dx) && open(i + dy * w)))) { home[j] = d; next[j] = i; line.push(j); }
    }
    field = { of: map.terrain, home, next };
  }
  const cell = (x, y) => Math.floor(y) * G.map.w + Math.floor(x), far = (d) => field.home[cell(d.x, d.y)];
  const fits = (x, y) => field.home[cell(x - 0.22, y)] < Infinity && field.home[cell(x + 0.22, y)] < Infinity;
  const way = (d) => { const j = field.next[cell(d.x, d.y)], { w } = G.map; return j < 0 ? { x: 0, y: -1 } : to(d, { x: (j % w) + 0.5, y: Math.floor(j / w) + 0.5 }); };

  D.home = (s) => RAYS.filter((_, i) => did(s, 'home', i)).length;
  D.all = (s) => D.home(s) >= N;
  D.time = (s) => !!me(s).open.duck && s.clock >= NOON && !D.all(s);
  D.led = (s) => !!me(s).said.mplead;
  D.crossing = () => (D.it ? D.it.flock.filter((d) => inside(d, [6, 31, 7, 34])).length : 0);

  D.enter = (s) => { D.it = field = null; if (me(s).open.duck) arrive(s); };
  function arrive(s) {
    survey();
    const flock = SPOTS.map((spot, i) => {
      const home = did(s, 'home', i), [x, y] = home ? spot : HERD[(i + (i ? s.day : 0)) % N || (i ? 1 + (s.day % 3) : 0)];
      return { i, x, y, v: { x: 0, y: 0 }, f: 0, spot, home, mode: home ? 'home' : 'idle', t: 0.4 + i * 0.37, pose: 'stand', hop: 0, still: 0, best: 99, fed: 0, calm: 0, o: G.Outing.release({ kind: 'mpduck', act: 'duck', id: i, icon: 'duck', goes: 'both', tall: 9, x: x - 0.5, y: y - 0.5 }) };
    });
    D.it = { flock, turns: 0, turn: 0.5, wait: 0, quack: 0, was: her(), pace: 0 };
  }
  const her = () => ({ x: G.player.x / TILE, y: G.player.y / TILE });
  function settle(d) {
    const { o } = d, x = d.x - 0.5, y = d.y - 0.5, run = Math.hypot(x - o.x, y - o.y);
    o.side = Math.abs(x - o.x) > 0.004 ? (x < o.x ? -1 : 1) : (run < 0.01 && d.look) || o.side;
    Object.assign(o, { x, y, gone: o.gone + run, pose: d.pose, hop: d.hop, swim: wet(d) });
  }

  const FEAR = 3.4, CLOSE = 1.1, RUSH = 3.7, NERVE = 2.5;      // 离多近就挪；多近、她多快就炸开；炸过，几秒不再炸
  const HEAD = 5.4, FED = 5;      // 离家这么近就认得路；困住几秒就自己窜回去
  const CALM = 0.85, SLOW = 1.5, FILED = 1.8, PACE = 1.9, FAST = 3.9, FLY = 5.6;      // 一秒几格
  const ELBOW = 0.62, FILE = 0.82, HUDDLE = 1.7;      // 至少隔多远，排队隔多远，凑多近算完
  function go(d, v, n) {
    const x = d.x + v.x * n, y = d.y + v.y * n, q = [[x, y], [x, d.y], [d.x, y]].find((c) => fits(c[0], c[1]));
    if (q) { d.x = q[0]; d.y = q[1]; }
    return !!q;
  }
  function steer(d, dir, speed, dt) {
    const { v } = d, k = Math.min(1, dt * 7);
    v.x += (dir.x * speed - v.x) * k; v.y += (dir.y * speed - v.y) * k;
    if (!go(d, v, dt)) v.x = v.y = 0;
    d.pose = 'walk';
  }
  function crowd(d) {
    const v = { x: 0, y: 0 };
    for (const o of D.it.flock) if (o !== d && !o.home) { const g = gap(d, o), u = to(o, d); if (g < 1) { v.x += u.x * (1 - g); v.y += u.y * (1 - g); } }
    return v;
  }
  /** 背着她、顺着回家的路、跟着前头那只、往一块儿凑、别挤着同伴，十六边里挑一边。 */
  function choose(d, p, lead, mid) {
    const off = to(p, d), home = way(d), near = gap(d, p) < FEAR, was = unit(d.v), room = crowd(d), k = near ? G.clamp(0.7 + dot(off, home), 0.05, 1.5) : 1;
    const pull = lead && gap(d, lead) > FILE && to(d, lead), apart = mid ? G.clamp((gap(d, mid) - HUDDLE) / 3, 0, 1) : 0, join = to(d, mid || d);
    const got = best(RAYS.filter((r) => fits(d.x + r.x * 0.45, d.y + r.y * 0.45)), (r) => (near ? dot(r, off) * 1.35 * d.near : 0) + dot(r, home) * k + (pull ? dot(r, pull) * 0.9 : 0) + dot(r, join) * apart + dot(r, was) * 0.3 + dot(r, room) * 1.6 - (fits(d.x + r.x * 1.1, d.y + r.y * 1.1) ? 0 : 0.7));
    return got ? got.q : home;
  }
  const grass = (d, r, n) => { const q = { x: d.x + r.x * n, y: d.y + r.y * n }; return fits(q.x, q.y) && inside(q, FIELD) && q; };
  const flee = (d, p) => { const off = to(p, d), got = best(RAYS.filter((r) => grass(d, r, 0.5)), (r) => dot(r, off)); return got ? got.q : off; };
  function idle(d, dt, stay) {
    if (d.to) {
      if (gap(d, d.to) >= 0.15 && go(d, to(d, d.to), CALM * dt)) { d.pose = 'walk'; return; }
      d.to = null; d.t = 0;
    }
    d.v.x = d.v.y = 0;
    if ((d.t -= dt) > 0) return;
    const was = d.pose;
    d.t = G.randRange(1.2, 3.2);
    d.pose = G.pick(wet(d) ? ['swim', 'dive', 'swim', 'preen'] : ['peck', 'peck', 'stand', 'preen', 'peck', 'shake']);
    if (d.pose === 'dive') { d.t = 1.3; tell('dive', d); } else if (was === 'dive') d.pose = 'shake';
    if (!stay && G.random() < 0.5) { const r = G.pick(RAYS), n = G.randRange(0.6, 1.8); d.to = grass(d, r, n / 2) && grass(d, r, n) || null; }
    if (G.random() < 0.12) quack(d);
  }
  function huddle(d, mid, dt) {
    if (gap(d, mid) >= HUDDLE) { const v = to(d, mid), u = crowd(d); return steer(d, unit({ x: v.x + u.x * 1.5, y: v.y + u.y * 1.5 }), SLOW * 1.2, dt); }
    d.to = null;
    if (d.pose === 'walk') { d.pose = 'stand'; d.t = G.randRange(0.4, 1.6); }
    idle(d, dt, true);
  }
  function quack(d, text) { if (D.it.quack > 0 && !text) return; D.it.quack = 0.5; tell('quack', d, { i: d.i, text: text || '' }); }
  function burst(d, p) { const off = to(p, d), t = G.randRange(0.6, 0.95); Object.assign(d, { mode: 'fly', t, dur: t, v: ray(Math.atan2(off.y, off.x) + G.randRange(-0.9, 0.9), FLY), to: null }); }
  const MODES = {
    fly(d, dt) {
      d.t -= dt; d.pose = 'fly'; d.hop = Math.sin(Math.PI * G.clamp(d.t / d.dur, 0, 1)) * 0.7;
      if (!go(d, d.v, dt)) d.v = ray(Math.atan2(d.v.y, d.v.x) + 2.2, FLY * 0.7);
      if (d.t <= 0) Object.assign(d, { mode: 'shake', t: G.randRange(0.7, 1.3), hop: 0, v: { x: 0, y: 0 } });
    },
    shake(d, dt) { d.pose = 'shake'; if ((d.t -= dt) <= 0) { d.mode = 'idle'; d.t = 0.5; d.calm = NERVE; } },
    dash(d, dt) { d.pose = 'run'; if (!go(d, way(d), 4.8 * dt) || (d.t -= dt) <= 0) { d.mode = 'idle'; d.t = 0; } },
    back(d, dt) { const v = way(d); d.pose = 'run'; if ((!go(d, v, -3.2 * dt) && !go(d, { x: -v.y, y: v.x }, 2 * dt)) || (d.t -= dt) <= 0) { d.mode = 'idle'; d.t = 1; } },
  };
  function roost(d, dt) {
    const at = { x: d.spot[0], y: d.spot[1] }, g = gap(d, at);
    if (g > 0.08 && go(d, to(d, at), Math.min(1.7 * dt, g))) { d.pose = 'walk'; return; }
    if ((d.t -= dt) <= 0) Object.assign(d, { t: G.randRange(2.5, 7), pose: G.pick(['sit', 'sit', 'sit', 'preen', 'stand']), look: G.random() < 0.5 ? -1 : 1 });
  }

  const COUNT = ['一只。', '两只。', '三只。', '四只。', '五只。一半了。', '六只。', '七只……七只吧？', '八只。', '九只。', '十只。齐了！'];
  const PRIZE = { 2: { duckegg: 1 }, 4: { duckegg: 1 }, 6: { duck: 1 }, 8: { duckegg: 1 }, 10: { duck: 1, coins: 60 } };
  function welcome(s, d) {
    Object.assign(d, { home: true, mode: 'home', t: 1, hop: 0 });
    mark(s, 'home', d.i);
    const n = D.home(s), { bag } = me(s), old = G.map.objects.find((o) => o.act === 'folk' && o.id === 'laocui');
    bag.mpducks = Math.max(bag.mpducks || 0, n);
    say(n === N - 1 && !D.it.flock[0].home ? '九只。……还差掉头。' : COUNT[n - 1], old ? px({ x: old.x + 0.5, y: old.y }) : px(d));
    tell('in', d, { n, i: d.i });
    if (PRIZE[n]) G.Outing.earn(s, PRIZE[n], px(d));
    if (n < N) return;
    bag.mpfull = (bag.mpfull || 0) + 1;
    D.it.parade = null;
    tell('full', d);
  }
  D.parade = () => { const { flock } = D.it, [a] = flock; D.it.parade = [{ x: a.x, y: a.y }]; for (const d of flock) if (!d.home) { d.mode = 'line'; d.hop = 0; } quack(a, '嘎！'); };
  function march(dt) {
    const { flock, parade } = D.it, line = flock.filter((d) => !d.home), [a] = line;
    if (!a) return;
    go(a, way(a), (line.every((d, k) => !k || gap(d, line[k - 1]) < 2.4) ? 1 : 0.35) * PACE * dt); a.pose = 'walk';
    if (gap(a, parade[0]) > 0.1) parade.unshift({ x: a.x, y: a.y });
    if (parade.length > 260) parade.length = 260;
    line.forEach((d, k) => {
      if (!k) return;
      const lead = line[k - 1], g = gap(d, lead), n = Math.min(3.6, PACE + (g - FILE) * 1.6) * dt;
      d.pose = g <= FILE * 0.9 ? 'stand' : 'walk';
      if (d.pose === 'walk' && !go(d, to(d, g > 3 ? lead : parade[Math.min(parade.length - 1, Math.round(k * FILE / 0.1))]), n)) go(d, way(d), n);
    });
  }

  D.tick = (dt, s) => {
    if (!me(s).open.duck) return;
    if (!D.it) arrive(s);
    if (field.of !== G.map.terrain) survey();
    const q = D.it, { flock } = q, p = her(), herd = D.time(s), led = D.led(s);
    q.quack -= dt;
    q.pace += (gap(p, q.was) / Math.max(dt, 1e-3) - q.pace) * Math.min(1, dt * 8); q.was = p;
    if (D.busy()) drive(dt, s);
    if (q.parade) march(dt);
    const out = flock.filter((d) => !d.home && !q.parade), soft = led ? 0.35 : D.busy() && q.tiptoe ? 0.55 : 1;
    for (const d of out) { d.f = d.near = G.clamp((FEAR * soft - gap(d, p)) / 2.2, 0, 1); d.calm = Math.max(0, d.calm - dt); }
    // 她给的压力，一只传一只
    for (let k = 0; k < 3; k++) for (const d of out) for (const o of out) if (o !== d && gap(d, o) < 1.7) d.f = Math.max(d.f, o.f * 0.86 - 0.04);
    const jumpy = out.filter((d) => d.mode === 'idle' && !d.calm), hit = jumpy.find((d) => gap(d, p) < CLOSE);
    if (hit && q.pace > RUSH && !D.busy()) {
      for (const d of jumpy) if (gap(d, p) < 2.6) burst(d, p);
      quack(hit, '嘎嘎嘎！'); tell('burst', hit);
    }
    const line = out.slice().sort((a, b) => far(a) - far(b)), band = line.filter((d) => far(d) > HEAD && d.mode !== 'back'), sum = (k) => band.reduce((a, d) => a + d[k], 0) / band.length;
    const mid = herd && band.length > 1 && p.y > 32 && p.x < 18 ? { x: sum('x'), y: sum('y') } : null;
    line.forEach((d, k) => {
      const own = far(d), knows = herd && own < HEAD;
      if (MODES[d.mode]) return MODES[d.mode](d, dt);
      if (d.f < 0.06 && !knows) { d.still = 0; return mid ? huddle(d, mid, dt) : idle(d, dt); }
      d.to = null;
      if (!herd && own < 13 && d.near < 0.06) return idle(d, dt);
      const lead = k && gap(line[k - 1], d) < 2.6 ? line[k - 1] : null, was = { x: d.x, y: d.y };
      steer(d, herd ? choose(d, p, lead, own > HEAD && mid) : flee(d, p), (knows ? FILED + d.near : SLOW + (FAST - SLOW) * d.f * d.f) * (lead && gap(lead, d) < FILE && (knows || d.near < 0.5) ? 0.4 : 1), dt);
      d.still = d.near > 0.5 && gap(d, was) < 0.35 * dt ? d.still + dt : Math.max(0, d.still - dt);
      if (own < d.best - 0.5 || own > d.best + 4) { d.best = own; d.fed = 0; } else d.fed += dt;
      if (d.still > 0.7 || (herd && d.fed > FED)) { Object.assign(d, { mode: 'dash', t: d.fed > FED ? 1.6 : 1.1, still: 0, fed: 0 }); quack(d, '嘎！'); tell('dash', d); }
      if (herd && !led && !d.i && own >= HEAD && own <= 14 && q.turns < (D.busy() ? 1 : 2) && (q.turn -= dt) <= 0) { q.turns++; q.turn = G.randRange(1, 3); d.mode = 'back'; d.t = 1.5; quack(d, '嘎？'); tell('turn', d); }
      if (G.random() < dt * 0.5) quack(d);
    });
    for (const d of flock) if (d.home) roost(d, dt);
    flock.forEach((a, i) => flock.slice(i + 1).forEach((b) => {
      const g = gap(a, b), n = ((a.home && b.home ? 0.55 : a.home || b.home ? 0.3 : ELBOW) - g) / 2, v = g > 0.01 ? to(a, b) : ray(i * 2.4 + b.i, 1);
      if (n > 0) for (const [d, k] of [[a, -n], [b, n]]) if (fits(d.x + v.x * k, d.y + v.y * k)) { d.x += v.x * k; d.y += v.y * k; }
    }));
    for (const d of flock) { if (!d.home && herd && inside(d, PEN)) welcome(s, d); settle(d); }
  };
  function post() {
    const got = best(D.it.flock.filter((q) => !q.home), far);
    if (!got) return null;
    const d = got.q, v = way(d), spots = RAYS.flatMap((r) => [2.1, 1.5].map((g) => ({ x: Math.floor(d.x + r.x * g) + 0.5, y: Math.floor(d.y + r.y * g) + 0.5, k: dot(r, v) + (g < 2 ? 0.35 : 0) })));
    const at = best(spots.filter((q) => G.Map.walkable(G.map, q.x - 0.5, q.y - 0.5) && inside(q, [1, 26, 16, 40]) && !inside(q, PEN)), (q) => -q.k);
    return Object.assign(at ? at.q : her(), { duck: d });
  }
  // 她手上的活儿就是 D.it.job：一推摇杆、点了别处就没了
  D.busy = () => !!D.it && !!D.it.job && G.player.intent === D.it.job;
  D.drive = () => { const p = G.player; if (!D.it) return 'none'; G.Actor.stop(p); p.queued = null; p.intent = { type: 'herd', pace: 1 }; Object.assign(D.it, { job: p.intent, goal: null, wait: 0 }); return 'move'; };
  function drive(dt, s) {
    const q = D.it, p = G.player, at = her(), goal = D.time(s) && post();
    if (!goal) { G.Actor.stop(p); p.intent = null; return; }
    if ((q.wait -= dt) > 0) return;
    q.wait = 0.2;
    q.tiptoe = gap(at, goal) > 1.4 && dot(to(at, goal.duck), way(goal.duck)) < 0.5;
    q.job.pace = q.tiptoe || gap(at, goal.duck) > 5 ? 1 : 0.62;
    if (gap(at, goal) < 0.8 || (p.moving && q.goal && gap(q.goal, goal) < 0.1)) return;
    q.goal = goal;
    G.Actor.goTo(p, G.map, Math.floor(goal.x), Math.floor(goal.y));
  }

  const TOUCH = ['它歪着头看你，嘎了一声', '毛上滚着水珠，一抖就没了', '它把头插进翅膀里，假装你不在', '脚丫子凉凉的，踩了你一脚'];
  let touched = 0;
  D.acts = {
    duck: {
      handy: (s, o) => (did(s, 'home', o.id) ? { label: '看看', late: 9 } : D.led(s) && D.time(s) && !D.it.parade && !o.id ? { label: '喊掉头' } : null),
      use: (s, o) => {
        const out = !did(s, 'home', o.id);
        if (out && D.time(s)) return D.led(s) && !D.it.parade ? D.parade() : undefined;
        quack(D.it.flock[o.id]);
        say(out && s.clock < NOON ? '还没吃饱。吃过午饭再赶' : TOUCH[touched++ % TOUCH.length], px({ x: o.x + 0.5, y: o.y }));
      },
      call: (s, o) => (!D.time(s) || !D.it || o.id !== D.it.flock.find((d) => !d.home).i ? '' : D.it.parade ? `跟着它们回家 ${D.home(s)}/${N}` : D.led(s) ? '喊掉头，带队回家' : `赶鸭子回家 ${D.home(s)}/${N}`),
      lead: (s, o) => {
        const label = D.acts.duck.call(s, o), at = D.it.parade ? { x: 9.5, y: 30.5 } : D.led(s) ? null : post();
        return at && Object.assign(px(at), at.duck ? { label: her().y < 32 && at.y > 33 ? '过小桥，绕到鸭子后头' : label, go: D.drive } : { label });
      },
      mark: () => '',
    },
  };
})(globalThis.G = globalThis.G || {});
