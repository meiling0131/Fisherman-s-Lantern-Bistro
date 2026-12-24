// 枫桥的鸭子：吃过午饭去草滩上，把十只鸭子赶过小桥、赶进棚。不依赖 DOM，样子在 art/maplepond.js。
// 她往哪边来，鸭子就往反方向挪：慢慢走，它们自己排成一队；追得太急就炸开，过一会儿又凑到一起。没有失败，赶进几只算几只，进了棚的今天就不出来了。
// 逼到墙角的鸭子会从她身边窜回去，所以赶不死、卡不住。领头那只叫「掉头」，走着走着就掉头往回跑；齐过几回以后老崔说破了，往后喊它一声，它带着整队自己回家。
// 今天进了棚的记在 daily.out，齐过几天、最多赶回几只记在 towns.maple.bag；它们在哪儿、正干什么（D.it）是运行时的，不进存档。坐标都是格，带小数，说的是脚底正中。
(function (G) {
  'use strict';

  const TILE = G.TILE, TOWN = 'maple', AREA = 'duck', N = 10, NOON = 12, TRUST = 5;
  const D = (G.Ducks = { N, NOON, it: null });

  // ---------- 它们去得了的地方 ----------
  // 草滩、浅湾、小桥、桥头、棚前的口子、圈里 [x0, y0, x1, y1]。河岸是石头砌的，高，下得去上不来，所以都走桥
  const FIELD = [[1, 34, 13, 40], [14, 34, 16, 40]], BRIDGE = [6, 32, 7, 33], ROAD = [[2, 30, 10, 31], [6, 29, 7, 29]], PEN = [2, 26, 9, 28];
  const SPOTS = [[8.5, 27.6], [6.5, 26.6], [7.6, 26.5], [8.8, 26.6], [9.4, 28.4], [9.5, 27.4], [6.4, 27.7], [4.9, 28.4], [3.8, 28.5], [2.8, 28.4]];      // 进了棚各占一处，谁也不压着谁
  const HERD = [[4.4, 36.2], [8.6, 35.4], [10.8, 37.2], [3.1, 38.6], [6.7, 38.4], [9.4, 39.3], [12.3, 35.8], [15.2, 36.4], [14.8, 38.3], [15.8, 37.6]];      // 午后在哪儿吃草、划水，头一只是掉头
  const inside = (x, y, [x0, y0, x1, y1]) => x >= x0 && y >= y0 && x < x1 + 1 && y < y1 + 1;
  let field = null;                    // { of 哪张地图, home 到圈里还有几步, next 往哪一格走更近 }
  /** 从圈里往外数，一格一格离家多远。 */
  function survey() {
    const map = G.map, w = map.w, home = new Float32Array(w * map.h).fill(Infinity), next = new Int32Array(w * map.h).fill(-1), open = (i) => { const x = i % w, y = (i / w) | 0; return [...FIELD, BRIDGE, ...ROAD, PEN].some((r) => inside(x, y, r)) && !map.blocked[i]; };
    const line = [28 * w + 6, 28 * w + 7];
    for (const i of line) home[i] = 0;
    while (line.length) {
      const i = line.shift(), x = i % w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const j = i + dx + dy * w, d = home[i] + (dx && dy ? 1.42 : 1);
        if (x + dx < 0 || x + dx >= w || !open(j) || d >= home[j] - 1e-6 || (dx && dy && !(open(i + dx) && open(i + dy * w)))) continue;
        home[j] = d; next[j] = i; line.push(j);
      }
    }
    field = { of: map.terrain, home, next };
  }
  const cell = (x, y) => Math.floor(y) * G.map.w + Math.floor(x);
  /** 离圈里还有几步；去不了的地方是无穷远。 */
  const far = (x, y) => field.home[cell(x, y)];
  const fits = (x, y) => far(x - 0.22, y) < Infinity && far(x + 0.22, y) < Infinity;
  /** 顺着哪边是回家的路。 */
  function way(d) {
    const j = field.next[cell(d.x, d.y)];
    return unit(j < 0 ? 0 : (j % G.map.w) + 0.5 - d.x, j < 0 ? -1 : Math.floor(j / G.map.w) + 0.5 - d.y);
  }

  const { did, mark } = G.Outing, me = (s) => s.towns[TOWN];
  const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), dot = (a, b) => a.x * b.x + a.y * b.y;
  const her = () => ({ x: G.player.x / TILE, y: G.player.y / TILE });
  const px = (d) => ({ x: d.x * TILE, y: d.y * TILE });
  const say = (text, q) => G.bus.emit('town:hello', Object.assign({ text }, q));

  // ---------- 今天怎么样了 ----------

  /** 进了棚几只。 */
  D.home = (s) => { let n = 0; for (let i = 0; i < N; i++) n += did(s, 'home', i) ? 1 : 0; return n; };
  D.all = (s) => D.home(s) >= N;
  /** 这会儿赶得了：吃过午饭，还没赶完。 */
  D.time = (s) => !!me(s).open[AREA] && s.clock >= NOON && !D.all(s);
  /** 掉头认了她，喊一声就带队。 */
  D.led = (s) => !!me(s).said.mplead;
  D.TRUST = TRUST;                     // 齐过几天，老崔才说那番话
  /** 这会儿有几只正过桥，桥头上的也算。 */
  D.crossing = () => (D.it ? D.it.flock.filter((d) => inside(d.x, d.y, [6, 31, 7, 34])).length : 0);

  // ---------- 摆上地图 ----------

  D.enter = (s) => { D.it = null; field = null; if (me(s).open[AREA]) arrive(s); };
  function arrive(s) {
    survey();
    const flock = SPOTS.map((spot, i) => {
      const penned = did(s, 'home', i), [x, y] = penned ? spot : HERD[(i + (i ? s.day : 0)) % N || (i ? 1 + (s.day % 3) : 0)];
      return { i, x, y, vx: 0, vy: 0, f: 0, spot, home: penned, mode: penned ? 'home' : 'idle', t: 0.4 + i * 0.37, pose: 'stand', hop: 0, still: 0, best: 99, fed: 0, o: null };
    });
    D.it = { flock, turns: 0, turn: 0.5, job: null, goal: null, wait: 0, tiptoe: false, parade: null, quack: 0, was: her(), pace: 0 };
    for (const d of flock) d.o = G.Outing.release({ kind: 'mpduck', act: 'duck', id: d.i, icon: 'duck', goes: 'both', tall: 9, x: d.x - 0.5, y: d.y - 0.5 });
  }
  /** 地图上那样东西挪到它脚下，带上姿势。 */
  function settle(d) {
    const { o } = d, x = d.x - 0.5, y = d.y - 0.5, run = Math.hypot(x - o.x, y - o.y);
    if (Math.abs(x - o.x) > 0.004) o.side = x < o.x ? -1 : 1;
    if (d.look && run < 0.01) o.side = d.look;
    o.gone += run; o.x = x; o.y = y; o.pose = d.pose; o.hop = d.hop; o.wet = false;
    o.swim = G.Map.isWater(G.map, Math.floor(d.x), Math.floor(d.y));
  }

  // ---------- 一只鸭子怎么走 ----------

  const FEAR = 3.4, CLOSE = 1.1, RUSH = 3.7, NERVE = 2.5;     // 离多近它就挪；近到这样、她又走得这么快（格/秒），就炸开；炸过一回，这么久以内不再炸
  const HEAD = 5.4, FED = 5;                                 // 离家这么近，就是上了桥；被堵着走不动，这么久就自己窜回去
  const CALM = 0.85, SLOW = 1.5, FILED = 1.8, FAST = 3.9, FLY = 5.6;      // 自己溜达、慢慢赶、排着队过桥、赶得急、炸开，一秒几格
  const ELBOW = 0.62, FILE = 0.82, HUDDLE = 1.7;             // 两只至少隔多远；排队的时候隔多远；她来了，凑到离当中多近才算完
  const RAYS = Array.from({ length: 16 }, (_, i) => ({ x: Math.cos(i * Math.PI / 8), y: Math.sin(i * Math.PI / 8) }));

  /** 往前挪一步；正面走不通就蹭着边走，都走不通返回 false。 */
  function move(d, vx, vy, dt) {
    const x = d.x + vx * dt, y = d.y + vy * dt, to = [[x, y], [x, d.y], [d.x, y]].find((q) => fits(q[0], q[1]));
    if (!to) return false;
    d.x = to[0]; d.y = to[1];
    return true;
  }
  /** 照着想去的方向慢慢转过去：不会一下子拐直角。 */
  function steer(d, dir, speed, dt) {
    const k = Math.min(1, dt * 7);
    d.vx += (dir.x * speed - d.vx) * k; d.vy += (dir.y * speed - d.vy) * k;
    if (!move(d, d.vx, d.vy, dt)) d.vx = d.vy = 0;
    d.pose = 'walk';
  }
  /** 她在旁边，它往哪儿走：背着她、顺着回家的路、跟着前头那只、往一块儿凑、别挤着同伴，几样里挑最合适的一边。 */
  function choose(d, p, lead, mid, flock) {
    const off = unit(d.x - p.x, d.y - p.y), home = way(d), behind = dot(off, home), near = gap(d, p) < FEAR;
    const pull = lead && gap(d, lead) > FILE ? unit(lead.x - d.x, lead.y - d.y) : null, was = unit(d.vx, d.vy);
    const apart = mid ? G.clamp((gap(d, mid) - HUDDLE) / 3, 0, 1) : 0, join = apart && unit(mid.x - d.x, mid.y - d.y);
    let best = home, top = -Infinity;
    for (const r of RAYS) {
      if (!fits(d.x + r.x * 0.45, d.y + r.y * 0.45)) continue;
      const open = fits(d.x + r.x * 1.1, d.y + r.y * 1.1);
      let k = (near ? dot(r, off) * 1.35 * d.near : 0) + dot(r, home) * (near ? G.clamp(0.7 + behind, 0.05, 1.5) : 1) + (pull ? dot(r, pull) * 0.9 : 0) + (join ? dot(r, join) * apart : 0) + dot(r, was) * 0.3 - (open ? 0 : 0.7);
      for (const q of flock) if (q !== d && !q.home) { const g = gap(d, q); if (g < 1) k -= dot(r, unit(q.x - d.x, q.y - d.y)) * (1 - g) * 1.6; }
      if (k > top) { top = k; best = r; }
    }
    return best;
  }

  const POSES = ['peck', 'peck', 'stand', 'preen', 'peck', 'shake'], WET = ['swim', 'dive', 'swim', 'preen'];
  /** 没人赶的时候：啄啄草、理理毛、划划水、扎个猛子，隔一会儿换个地方。 */
  function idle(d, dt, put) {
    if (d.to) {
      const v = unit(d.to.x - d.x, d.to.y - d.y);
      if (gap(d, d.to) < 0.15 || !move(d, v.x * CALM, v.y * CALM, dt)) { d.to = null; d.t = 0; } else { d.pose = 'walk'; return; }
    }
    d.vx = d.vy = 0;
    if ((d.t -= dt) > 0) return;
    const wet = G.Map.isWater(G.map, Math.floor(d.x), Math.floor(d.y)), was = d.pose;
    d.t = G.randRange(1.2, 3.2);
    d.pose = G.pick(wet ? WET : POSES);
    if (d.pose === 'dive') { d.t = 1.3; G.bus.emit('duck:dive', px(d)); } else if (was === 'dive') d.pose = 'shake';
    if (!put && G.random() < 0.5) { const a = G.random() * 6.28, r = G.randRange(0.6, 1.8), to = { x: d.x + Math.cos(a) * r, y: d.y + Math.sin(a) * r }; if (fits(to.x, to.y) && fits((to.x + d.x) / 2, (to.y + d.y) / 2) && FIELD.some((q) => inside(to.x, to.y, q))) d.to = to; }
    if (G.random() < 0.12) quack(d);
  }
  /** 她到了草滩上：都抬起头，三三两两往一块儿凑。 */
  function huddle(d, mid, flock, dt) {
    if (gap(d, mid) < HUDDLE) { d.to = null; if (d.pose === 'walk') { d.pose = 'stand'; d.t = G.randRange(0.4, 1.6); } return idle(d, dt, true); }
    const v = unit(mid.x - d.x, mid.y - d.y);
    let x = v.x, y = v.y;
    for (const o of flock) if (o !== d && !o.home) { const g = gap(d, o); if (g < 1) { const u = unit(d.x - o.x, d.y - o.y); x += u.x * (1 - g) * 1.5; y += u.y * (1 - g) * 1.5; } }
    steer(d, unit(x, y), SLOW * 1.2, dt);
  }
  function quack(d, text) { if (D.it.quack > 0 && !text) return; D.it.quack = 0.5; G.bus.emit('duck:quack', Object.assign({ i: d.i, text: text || '' }, px(d))); }

  /** 扑翅膀飞开：往背着她的那边，各歪一点。 */
  function burst(d, p) {
    const off = unit(d.x - p.x, d.y - p.y), a = Math.atan2(off.y, off.x) + G.randRange(-0.9, 0.9);
    d.mode = 'fly'; d.t = G.randRange(0.6, 0.95); d.dur = d.t; d.vx = Math.cos(a) * FLY; d.vy = Math.sin(a) * FLY; d.to = null;
  }
  const MODES = {
    fly(d, dt) {
      d.t -= dt; d.pose = 'fly';
      d.hop = Math.max(0, Math.sin(Math.PI * G.clamp(d.t / d.dur, 0, 1))) * 0.7;
      if (!move(d, d.vx, d.vy, dt)) { const a = Math.atan2(d.vy, d.vx) + 2.2; d.vx = Math.cos(a) * FLY * 0.7; d.vy = Math.sin(a) * FLY * 0.7; }
      if (d.t <= 0) { d.mode = 'shake'; d.t = G.randRange(0.7, 1.3); d.hop = 0; d.vx = d.vy = 0; }
    },
    /** 落了地，抖抖毛，左右看看。 */
    shake(d, dt) { d.pose = 'shake'; if ((d.t -= dt) <= 0) { d.mode = 'idle'; d.t = 0.5; d.calm = NERVE; } },
    /** 逼急了：从她身边窜过去，一路往家跑。 */
    dash(d, dt) { const v = way(d); if (!move(d, v.x * 4.8, v.y * 4.8, dt)) d.t = 0; d.pose = 'run'; if ((d.t -= dt) <= 0) d.mode = 'idle'; },
    /** 掉头又掉头了。 */
    back(d, dt) { const v = way(d); if (!move(d, -v.x * 3.2, -v.y * 3.2, dt) && !move(d, -v.y * 2, v.x * 2, dt)) d.t = 0; d.pose = 'run'; if ((d.t -= dt) <= 0) { d.mode = 'idle'; d.t = 1; } },
  };

  /** 进了圈，各找各的地方蹲下。 */
  function roost(d, dt) {
    const to = { x: d.spot[0], y: d.spot[1] }, g = gap(d, to), v = unit(to.x - d.x, to.y - d.y);
    if (g > 0.08 && move(d, v.x * Math.min(1.7, g / dt), v.y * Math.min(1.7, g / dt), dt)) { d.pose = 'walk'; return; }
    if ((d.t -= dt) > 0) return;
    d.t = G.randRange(2.5, 7); d.pose = G.pick(['sit', 'sit', 'sit', 'preen', 'stand']); d.look = G.random() < 0.5 ? -1 : 1;
  }

  // ---------- 进了棚 ----------

  const COUNT = ['一只。', '两只。', '三只。', '四只。', '五只。一半了。', '六只。', '七只……七只吧？', '八只。', '九只。', '十只。齐了！'];
  const PRIZE = { 2: { duckegg: 1 }, 4: { duckegg: 1 }, 6: { duck: 1 }, 8: { duckegg: 1 }, 10: { duck: 1, coins: 60 } };      // 赶到第几只，当场给什么
  function welcome(s, d) {
    d.home = true; d.mode = 'home'; d.t = 1; d.hop = 0;
    mark(s, 'home', d.i);
    const n = D.home(s), { bag } = me(s), old = G.map.objects.find((o) => o.act === 'folk' && o.id === 'laocui'), at = old ? { x: (old.x + 0.5) * TILE, y: old.y * TILE } : px(d);
    bag.mpducks = Math.max(bag.mpducks || 0, n);
    say(n === N - 1 && D.it.flock[0].home === false ? '九只。……还差掉头。' : COUNT[n - 1], at);
    G.bus.emit('duck:in', Object.assign({ n, i: d.i }, px(d)));
    if (PRIZE[n]) G.Outing.earn(s, PRIZE[n], px(d));
    if (n < N) return;
    bag.mpfull = (bag.mpfull || 0) + 1;
    D.it.parade = null;
    G.bus.emit('duck:full', px(d));
  }

  // ---------- 掉头带队 ----------

  const PACE = 1.9;
  /** 喊一声：掉头走在头里，后头九只踩着它的脚印，排成一队回家。 */
  D.parade = () => { const { flock } = D.it, a = flock[0]; D.it.parade = [{ x: a.x, y: a.y }]; for (const d of flock) if (!d.home) { d.mode = 'line'; d.hop = 0; } quack(a, '嘎！'); };
  function march(dt) {
    const { flock, parade } = D.it, line = flock.filter((d) => !d.home), [a] = line;
    if (!a) return;
    const together = line.every((d, k) => !k || gap(d, line[k - 1]) < 2.4), v = way(a);      // 前头的等一等后头的
    move(a, v.x * PACE * (together ? 1 : 0.35), v.y * PACE * (together ? 1 : 0.35), dt); a.pose = 'walk';
    if (gap(a, parade[0]) > 0.1) parade.unshift({ x: a.x, y: a.y });
    if (parade.length > 260) parade.length = 260;
    line.forEach((d, k) => {
      if (!k) return;
      const lead = line[k - 1], g = gap(d, lead), print = parade[Math.min(parade.length - 1, Math.round(k * FILE / 0.1))], to = g > 3 ? unit(lead.x - d.x, lead.y - d.y) : unit(print.x - d.x, print.y - d.y);
      if (g <= FILE * 0.9) { d.pose = 'stand'; return; }
      const fast = Math.min(3.6, PACE + (g - FILE) * 1.6);
      if (!move(d, to.x * fast, to.y * fast, dt)) { const w = way(d); move(d, w.x * fast, w.y * fast, dt); }
      d.pose = 'walk';
    });
  }

  // ---------- 每一帧 ----------

  D.tick = (dt, s) => {
    if (!me(s).open[AREA]) return;
    if (!D.it) arrive(s);                                    // 鸭棚刚去得了
    if (field.of !== G.map.terrain) survey();
    const q = D.it, { flock } = q, p = her(), herd = D.time(s);
    q.quack -= dt;
    q.pace += (gap(p, q.was) / Math.max(dt, 1e-3) - q.pace) * Math.min(1, dt * 8); q.was = p;
    if (D.busy()) drive(dt, s);
    if (q.parade) march(dt);
    const out = flock.filter((d) => !d.home && !q.parade), soft = D.led(s) ? 0.35 : D.busy() && q.tiptoe ? 0.55 : 1;      // 认了她以后，不怎么躲她
    // 她给的压力，一只传一只：后头的动了，前头的也跟着走
    for (const d of out) { const g = gap(d, p); d.near = G.clamp((FEAR * soft - g) / 2.2, 0, 1); d.f = d.near; d.calm = Math.max(0, (d.calm || 0) - dt); }
    for (let k = 0; k < 3; k++) for (const d of out) for (const o of out) if (o !== d && gap(d, o) < 1.7) d.f = Math.max(d.f, o.f * 0.86 - 0.04);
    const scared = out.filter((d) => d.mode === 'idle' && !d.calm && gap(d, p) < CLOSE);
    if (scared.length && q.pace > RUSH && !D.busy()) {
      for (const d of out) if (d.mode === 'idle' && !d.calm && gap(d, p) < 2.6) burst(d, p);
      quack(scared[0], '嘎嘎嘎！');
      G.bus.emit('duck:burst', px(scared[0]));
    }
    const line = out.slice().sort((a, b) => far(a.x, a.y) - far(b.x, b.y)), band = line.filter((d) => far(d.x, d.y) > HEAD && d.mode !== 'back'), k1 = 1 / (band.length || 1);
    const mid = herd && band.length > 1 && p.y > 32 && p.x < 18 ? { x: band.reduce((a, d) => a + d.x, 0) * k1, y: band.reduce((a, d) => a + d.y, 0) * k1 } : null;      // 她在草滩上：一群的正当中
    line.forEach((d, k) => {
      const own = far(d.x, d.y), knows = herd && own < HEAD;      // 上了桥就认得路，自己往棚里走
      if (MODES[d.mode]) return MODES[d.mode](d, dt);
      if (d.f < 0.06 && !knows) { d.still = 0; return mid ? huddle(d, mid, flock, dt) : idle(d, dt); }
      d.to = null;
      if (!herd && own < 13 && d.near < 0.06) return idle(d, dt);
      const ahead = line[k - 1], lead = ahead && gap(ahead, d) < 2.6 ? ahead : null, speed = knows ? FILED + d.near : SLOW + (FAST - SLOW) * d.f * d.f;
      const ox = d.x, oy = d.y;
      steer(d, herd ? choose(d, p, lead, own > HEAD && mid, flock) : flee(d, p), lead && gap(ahead, d) < FILE && (knows || d.near < 0.5) ? speed * 0.4 : speed, dt);
      d.still = d.near > 0.5 && Math.hypot(d.x - ox, d.y - oy) < 0.35 * dt ? d.still + dt : Math.max(0, d.still - dt);
      if (own < d.best - 0.5 || own > d.best + 4) { d.best = own; d.fed = 0; } else d.fed += dt;      // 离家更近了没有；飞远了的重新算
      if (d.still > 0.7 || (herd && d.fed > FED)) { d.t = d.fed > FED ? 1.6 : 1.1; d.still = d.fed = 0; d.mode = 'dash'; quack(d, '嘎！'); G.bus.emit('duck:dash', px(d)); }
      if (herd && !D.led(s)) turn(d, dt, own);
      if (G.random() < dt * 0.5) quack(d);
    });
    for (const d of flock) if (d.home) roost(d, dt);
    elbow(flock);
    for (const d of flock) { if (!d.home && herd && inside(d.x, d.y, PEN)) welcome(s, d); settle(d); }
  };
  /** 上午还不到回家的时候：只躲她，不过桥。 */
  const flee = (d, p) => { const off = unit(d.x - p.x, d.y - p.y); return RAYS.filter((r) => fits(d.x + r.x * 0.5, d.y + r.y * 0.5) && FIELD.some((q) => inside(d.x + r.x * 0.5, d.y + r.y * 0.5, q))).sort((a, b) => dot(b, off) - dot(a, off))[0] || off; };
  /** 掉头走到桥头，掉头就往回跑：一天最多两回，她领着赶的时候一回。 */
  function turn(d, dt, own) {
    const q = D.it;
    if (d.i || own < HEAD || own > 14 || q.turns >= (D.busy() ? 1 : 2) || (q.turn -= dt) > 0) return;
    q.turns++; q.turn = G.randRange(1, 3);
    d.mode = 'back'; d.t = 1.5;
    G.bus.emit('duck:turn', px(d));
    quack(d, '嘎？');
  }
  /** 谁也别压着谁：挨得太近的两只，各让一半。 */
  function elbow(flock) {
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
      const a = flock[i], b = flock[j], g = gap(a, b), room = a.home && b.home ? 0.55 : a.home || b.home ? 0.3 : ELBOW;
      if (g >= room) continue;
      const v = g > 0.01 ? unit(b.x - a.x, b.y - a.y) : { x: Math.cos(i * 2.4 + j), y: Math.sin(i * 2.4 + j) }, push = (room - g) / 2;
      if (fits(a.x - v.x * push, a.y - v.y * push)) { a.x -= v.x * push; a.y -= v.y * push; }
      if (fits(b.x + v.x * push, b.y + v.y * push)) { b.x += v.x * push; b.y += v.y * push; }
    }
  }

  // ---------- 大按钮领着赶 ----------

  const BACK = 2.1;                                          // 站在它后头多远
  /** 她该站哪儿：离家最远的那一只，它后头两步。 */
  function post() {
    const d = D.it.flock.filter((q) => !q.home).sort((a, b) => far(b.x, b.y) - far(a.x, a.y))[0];
    if (!d) return null;
    const v = way(d), spots = [];
    for (const r of RAYS) for (const g of [BACK, 1.5]) {
      const x = Math.floor(d.x + r.x * g), y = Math.floor(d.y + r.y * g);
      if (G.Map.walkable(G.map, x, y) && inside(x, y, [1, 26, 16, 40]) && !inside(x, y, PEN)) spots.push({ x: x + 0.5, y: y + 0.5, k: dot(r, v) + (g === BACK ? 0 : 0.35) });
    }
    return Object.assign(spots.sort((a, b) => a.k - b.k)[0] || her(), { duck: d });
  }
  /** 按一下大按钮，她就一直赶下去：绕到后头，跟着走，停一停。手上记的是 { type: 'herd', pace 走多快 }，一推摇杆、点了别处它就没了，归她自己走。 */
  D.busy = () => !!D.it && !!D.it.job && G.player.intent === D.it.job;
  D.drive = () => { const p = G.player; if (!D.it) return 'none'; G.Actor.stop(p); p.queued = null; Object.assign(D.it, { job: { type: 'herd', pace: 1 }, goal: null, wait: 0 }); p.intent = D.it.job; return 'move'; };
  function drive(dt, s) {
    const q = D.it, p = G.player, at = her(), to = D.time(s) && post();
    if (!to) { G.Actor.stop(p); p.intent = null; return; }
    if ((q.wait -= dt) > 0) return;
    q.wait = 0.2;
    q.tiptoe = gap(at, to) > 1.4 && dot(unit(to.duck.x - at.x, to.duck.y - at.y), way(to.duck)) < 0.5;      // 还没绕到后头，脚步放轻
    q.job.pace = q.tiptoe || gap(at, to.duck) > 5 ? 1 : 0.62;                                                   // 跟在后头，慢慢走
    if (gap(at, to) < 0.8 || (p.moving && q.goal && gap(q.goal, to) < 0.1)) return;
    q.goal = to;
    G.Actor.goTo(p, G.map, Math.floor(to.x), Math.floor(to.y));
  }

  // ---------- 动作键、大按钮 ----------

  const TOUCH = ['它歪着头看你，嘎了一声', '毛上滚着水珠，一抖就没了', '它把头插进翅膀里，假装你不在', '脚丫子凉凉的，踩了你一脚'];
  let touched = 0;
  D.acts = {
    duck: {
      handy: (s, o) => (D.led(s) && D.time(s) && !D.it.parade && !o.id ? { label: '喊掉头' } : did(s, 'home', o.id) ? { label: '看看', late: 9 } : null),
      use: (s, o) => {
        const at = { x: (o.x + 0.5) * TILE, y: o.y * TILE };
        if (D.time(s) && !did(s, 'home', o.id)) return D.led(s) && !D.it.parade ? D.parade() : undefined;
        quack(D.it.flock[o.id]);
        say(s.clock < NOON && !did(s, 'home', o.id) ? '还没吃饱。吃过午饭再赶' : TOUCH[touched++ % TOUCH.length], at);
      },
      call: (s, o) => (!D.time(s) || !D.it || o.id !== D.it.flock.find((d) => !d.home).i ? '' : D.it.parade ? `跟着它们回家 ${D.home(s)}/${N}` : D.led(s) ? '喊掉头，带队回家' : `赶鸭子回家 ${D.home(s)}/${N}`),
      lead: (s, o) => {
        const label = D.acts.duck.call(s, o);
        if (D.it.parade) return { x: 9.5 * TILE, y: 30.5 * TILE, label };
        if (D.led(s)) return null;
        const to = post();
        return { x: to.x * TILE, y: to.y * TILE, label: her().y < 32 && to.y > 33 ? '过小桥，绕到鸭子后头' : label, go: D.drive };
      },
      mark: () => '',
    },
  };
})(globalThis.G = globalThis.G || {});
