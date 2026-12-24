// 游艺：海湾大集上的套圈、捞金鱼、赛螃蟹，月牙镇的赛骆驼，云顶镇的滑雪橇。
// 只管规则：g 是玩着的那一局，画面和手势在 ui/play.js；彩头怎么花在 places/bazaar.js。不依赖 DOM。
// 场子一律宽 150、高 104，和小窗的画布一样大。
(function (G) {
  'use strict';

  const P = (G.Play = {});
  const W = (P.W = 150), H = (P.H = 104);

  // kind 是哪种手法；how 是怎么玩；town 是要去邻镇才玩得到的；rivals 是对手的名字；names 是跑第几的说法
  G.GAMES = {
    toss: { name: '套圈', kind: 'toss', how: '按住往后拉，松手抛出去。拉得越远，抛得越远' },
    scoop: { name: '捞金鱼', kind: 'scoop', how: '按住下网，松手起网。纸泡久了、动急了会破' },
    crab: { name: '赛螃蟹', kind: 'run', lanes: 3, how: '点哪条道，就往哪条道跑。躲开石头，吃小虾加速', rivals: ['铁钳', '红将军', '横行霸'] },
    camel: { name: '赛骆驼', kind: 'run', lanes: 4, town: 'sand', how: '点哪条道，就往哪条道跑。躲开仙人掌，喝口水加速', rivals: ['沙里飞', '大脚板', '月牙儿'] },
    sled: { name: '滑雪橇', kind: 'run', lanes: 5, town: 'snow', how: '点哪条道，就往哪条道滑。躲开松树，穿过旗门加速', rivals: ['北叔', '小雪', '大山'] },
  };
  P.IDS = Object.keys(G.GAMES);

  // near 拉多远才算数；far 最多拉多远；k 拉一分飞几分；fly 飞多久；hit 离多近算套中；walk 大白鹅一秒走多远
  const TOSS = { rings: 5, near: 4, far: 36, k: 2.4, fly: 0.7, hit: 7, walk: 15 };
  // 摊子上摆的东西：y 是第几排，n 几个，v 值几个彩头
  const PEGS = [
    { kind: 'clay', y: 66, n: 4, v: 1 }, { kind: 'vase', y: 47, n: 3, v: 2 }, { kind: 'ingot', y: 19, n: 2, v: 4 }, { kind: 'goose', y: 33, n: 1, v: 6 },
  ];
  // time 一共几秒；nets 几张网；r 网有多大；dip 下一次网薄多少；soak 泡着一秒薄多少；drag 动一分薄多少；pond 水面从哪到哪
  const SCOOP = { time: 25, nets: 2, r: 11, dip: 0.05, soak: 0.11, drag: 1 / 900, pond: { x0: 10, x1: 140, y0: 20, y1: 88 }, scare: 24, rush: 60 };
  // 赛跑：base 平时一秒跑多远；boost 加速时；slow 撞了以后；hop 换一条道要多长的路；prize 按名次给几个彩头
  const RUN = { base: 10, goal: 200, boost: 1.45, boostFor: 1.3, slow: 0.35, slowFor: 0.95, hop: 3.5, swap: 9, first: 15, gap: [7.5, 10.5], bait: 0.5, prize: [8, 5, 3, 1], pace: [9.3, 10.4], wait: 1 };
  P.RULES = { toss: TOSS, scoop: SCOOP, run: RUN };

  // 金鱼：v 值几个彩头，wet 捞它一条纸薄多少（沉的费纸），n 盆里几条，fast 游得多快
  G.GOLDFISH = {
    red: { name: '小红', v: 1, wet: 0.16, n: 3, fast: 14 },
    white: { name: '玉兔', v: 1, wet: 0.16, n: 2, fast: 15 },
    black: { name: '墨眼', v: 2, wet: 0.25, n: 2, fast: 17 },
    calico: { name: '花锦', v: 2, wet: 0.28, n: 1, fast: 19 },
    lion: { name: '狮子头', v: 4, wet: 0.42, n: 1, fast: 22 },
  };
  P.FISH = Object.keys(G.GOLDFISH);

  /** 开一局。score 是得了几个彩头。 */
  P.start = (id) => {
    const d = G.GAMES[id], g = { id, kind: d.kind, t: 0, done: false, score: 0 };
    if (d.kind === 'toss') setToss(g);
    else if (d.kind === 'scoop') setScoop(g);
    else setRun(g, d);
    return g;
  };
  P.update = (g, dt) => {
    if (g.done) return;
    g.t += dt;
    if (g.kind === 'toss') toss(g, dt);
    else if (g.kind === 'scoop') scoop(g, dt);
    else run(g, dt);
  };
  /** 松手：套圈要带上拉了多少。 */
  P.release = (g, dx, dy) => { if (g.kind === 'toss') throwRing(g, dx, dy); else if (g.kind === 'scoop') lift(g); };
  /** 会玩的人这一下怎么做：套圈给出该拉多少，别的直接动手。 */
  P.auto = (g) => (g.kind === 'toss' ? autoToss(g) : g.kind === 'scoop' ? autoScoop(g) : autoRun(g));

  // ---------- 套圈 ----------

  function setToss(g) {
    Object.assign(g, { from: { x: W / 2, y: 96 }, left: TOSS.rings, ring: null, pegs: [], hits: [] });
    for (const row of PEGS) {
      const wide = 118 / row.n;
      for (let i = 0; i < row.n; i++) {
        const peg = { kind: row.kind, v: row.v, x: 16 + wide * (i + 0.5) + G.randRange(-1, 1) * Math.min(8, wide * 0.18), y: row.y + G.randRange(-3, 3), gone: false };
        if (row.kind === 'goose') { peg.dir = G.chance(0.5) ? 1 : -1; peg.x = W / 2 - peg.dir * G.randRange(10, 34); }
        g.pegs.push(peg);
      }
    }
  }
  /** 手往后拉了 (dx, dy)，圈会落在哪儿。 */
  P.aim = (g, dx, dy) => {
    const n = Math.hypot(dx, dy), k = n > TOSS.far ? TOSS.far / n : 1;
    return { x: g.from.x - dx * k * TOSS.k, y: g.from.y - dy * k * TOSS.k };
  };
  /** 要落在 (x, y)，手得往后拉多少。 */
  P.pull = (g, x, y) => ({ dx: (g.from.x - x) / TOSS.k, dy: (g.from.y - y) / TOSS.k });

  function throwRing(g, dx, dy) {
    if (g.done || g.ring || !g.left || Math.hypot(dx, dy) < TOSS.near) return;
    const to = P.aim(g, dx, dy);
    g.left--;
    g.ring = { x: g.from.x, y: g.from.y, x0: g.from.x, y0: g.from.y, x1: to.x, y1: to.y, t: 0, h: 0 };
    G.bus.emit('play:throw', { id: g.id });
  }
  const reach = (p, x, y) => G.dist(p.x, p.y, x, y);
  function toss(g, dt) {
    for (const p of g.pegs) {
      if (p.kind !== 'goose' || p.gone) continue;
      p.x += p.dir * TOSS.walk * dt;
      if ((p.x < 20 && p.dir < 0) || (p.x > W - 20 && p.dir > 0)) p.dir = -p.dir;
    }
    const r = g.ring;
    if (!r) return;
    r.t += dt;
    const k = Math.min(1, r.t / TOSS.fly);
    r.x = G.lerp(r.x0, r.x1, k); r.y = G.lerp(r.y0, r.y1, k); r.h = 34 * 4 * k * (1 - k);
    if (k < 1) return;
    const peg = g.pegs.filter((p) => !p.gone && reach(p, r.x1, r.y1) <= TOSS.hit).sort((a, b) => reach(a, r.x1, r.y1) - reach(b, r.x1, r.y1))[0];
    g.ring = null;
    g.last = { x: r.x1, y: r.y1, peg: peg || null, t: g.t };
    if (peg) { peg.gone = true; g.score += peg.v; g.hits.push(peg.kind); }
    if (!g.left) g.done = true;
    G.bus.emit('play:land', { id: g.id, kind: peg ? peg.kind : '', v: peg ? peg.v : 0, x: r.x1, y: r.y1 });
  }
  /** 挑最值钱的抛；大白鹅在走，往它前头抛。 */
  function autoToss(g) {
    if (g.done || !g.left) return null;
    const p = g.pegs.filter((q) => !q.gone).sort((a, b) => b.v - a.v || a.y - b.y)[0];
    if (!p) return P.pull(g, W / 2, 80);
    let x = p.x;
    if (p.kind === 'goose') {
      x += p.dir * TOSS.walk * TOSS.fly;
      if (x < 22 || x > W - 22) return null;           // 快转身了，等一等
    }
    return P.pull(g, x, p.y);
  }

  // ---------- 捞金鱼 ----------

  function setScoop(g) {
    const q = SCOOP.pond;
    Object.assign(g, { nets: SCOOP.nets, wet: 0, down: false, x: W / 2, y: H / 2, got: [], fish: [], speed: 0 });
    for (const kind of P.FISH) {
      for (let i = 0; i < G.GOLDFISH[kind].n; i++) {
        g.fish.push({ kind, x: G.randRange(q.x0 + 8, q.x1 - 8), y: G.randRange(q.y0 + 6, q.y1 - 6), a: G.random() * Math.PI * 2, turn: 0, rest: G.random(), dash: 0 });
      }
    }
  }
  const inPond = (g, x, y) => { const q = SCOOP.pond; g.x = G.clamp(x, q.x0, q.x1); g.y = G.clamp(y, q.y0, q.y1); };
  P.press = (g, x, y) => {
    if (g.done || g.kind !== 'scoop' || g.down) return;
    inPond(g, x, y);
    g.down = true;
    g.wet += SCOOP.dip;
    G.bus.emit('play:dip', { id: g.id });
  };
  P.move = (g, x, y) => {
    if (g.done || g.kind !== 'scoop') return;
    const ox = g.x, oy = g.y;
    inPond(g, x, y);
    if (!g.down) return;
    const n = G.dist(ox, oy, g.x, g.y);
    g.wet += n * SCOOP.drag;
    g.speed += n;
    if (g.wet >= 1) tear(g);
  };
  function tear(g) {
    g.down = false;
    g.wet = 0;
    g.nets--;
    g.torn = g.t;
    G.bus.emit('play:tear', { id: g.id, left: g.nets });
    if (!g.nets) g.done = true;
  }
  /** 起网：圈在里面的从轻到重一条条捞；纸撑不住了，剩下的就漏回水里。 */
  function lift(g) {
    if (g.done || !g.down) return;
    g.down = false;
    const inside = g.fish.filter((f) => reach(f, g.x, g.y) <= SCOOP.r).sort((a, b) => G.GOLDFISH[a.kind].wet - G.GOLDFISH[b.kind].wet), got = [];
    for (const f of inside) {
      g.wet += G.GOLDFISH[f.kind].wet;
      if (g.wet >= 1) { if (got.length) landed(g, got); return tear(g); }
      g.fish.splice(g.fish.indexOf(f), 1);
      g.got.push(f.kind);
      got.push(f.kind);
      g.score += G.GOLDFISH[f.kind].v;
    }
    landed(g, got);
    if (!g.fish.length) g.done = true;
  }
  /** 这一网捞上来几条：多出来的每条多给一个彩头。 */
  function landed(g, got) {
    g.score += Math.max(0, got.length - 1);
    G.bus.emit('play:scoop', { id: g.id, got, x: g.x, y: g.y });
  }
  function scoop(g, dt) {
    if (g.t >= SCOOP.time) { g.down = false; g.done = true; return; }
    const q = SCOOP.pond, rush = g.down && g.speed / dt > SCOOP.rush;
    g.speed = 0;
    if (g.down) { g.wet += SCOOP.soak * dt; if (g.wet >= 1) tear(g); }
    for (const f of g.fish) {
      f.rest -= dt;
      f.dash = Math.max(0, f.dash - dt);
      if (f.rest <= 0) { f.rest = G.randRange(0.6, 1.8); f.turn = G.randRange(-1.6, 1.6); }
      if (rush && reach(f, g.x, g.y) < SCOOP.scare) { f.a = Math.atan2(f.y - g.y, f.x - g.x); f.turn = 0; f.dash = 0.5; }      // 网一搅，鱼就窜
      f.a += f.turn * dt;
      const v = G.GOLDFISH[f.kind].fast * (f.dash ? 3.2 : 1) * dt;
      f.x += Math.cos(f.a) * v; f.y += Math.sin(f.a) * v * 0.7;
      if (f.x < q.x0 + 5 || f.x > q.x1 - 5) { f.a = Math.PI - f.a; f.x = G.clamp(f.x, q.x0 + 5, q.x1 - 5); }
      if (f.y < q.y0 + 4 || f.y > q.y1 - 4) { f.a = -f.a; f.y = G.clamp(f.y, q.y0 + 4, q.y1 - 4); }
    }
  }
  /** 会捞的：手慢慢跟过去，到鱼身上再下网、起网；纸薄了就挑轻的。 */
  function autoScoop(g) {
    if (g.done || g.t < (g.next || 0)) return;
    const room = 1 - g.wet, can = g.fish.filter((f) => G.GOLDFISH[f.kind].wet < room), far = (f) => reach(f, g.x, g.y);
    const f = (can.length ? can : g.fish).slice().sort((a, b) => far(a) - 12 * G.GOLDFISH[a.kind].v - far(b) + 12 * G.GOLDFISH[b.kind].v)[0];
    if (!f) return;
    const n = far(f), step = 1.6;
    if (n > 6) { P.move(g, g.x + (f.x - g.x) / n * Math.min(step, n), g.y + (f.y - g.y) / n * Math.min(step, n)); return; }
    P.press(g, g.x, g.y);
    P.release(g);
    g.next = g.t + 0.5;
  }

  // ---------- 赛跑 ----------

  function setRun(g, d) {
    Object.assign(g, { lanes: d.lanes, lane: Math.floor(d.lanes / 2), at: Math.floor(d.lanes / 2), d: 0, goal: RUN.goal, v: 0, boost: 0, slow: 0, rank: 0, items: [], hits: 0, ate: 0 });
    // 先定一条走得通的路，石头摆在路外头；每一排留的道，从上一排都换得过来
    let way = g.lane, last = 0;
    for (let at = RUN.first; at < RUN.goal - 8; at += G.randRange(RUN.gap[0], RUN.gap[1])) {
      const hops = Math.min(d.lanes > 3 && G.chance(0.35) ? 2 : 1, Math.max(1, Math.floor((at - last) / RUN.hop)));
      way = G.clamp(way + G.randInt(-hops, hops), 0, d.lanes - 1);
      const others = [...Array(d.lanes).keys()].filter((l) => l !== way), n = G.randInt(d.lanes > 3 ? 2 : 1, d.lanes - 1);
      for (let i = 0; i < n; i++) g.items.push({ d: at, lane: others.splice(G.randInt(0, others.length - 1), 1)[0], kind: 'block' });
      if (G.chance(RUN.bait)) g.items.push({ d: at + 3.5, lane: G.clamp(way + G.randInt(-1, 1), 0, d.lanes - 1), kind: 'bait' });
      last = at;
    }
    g.rivals = d.rivals.map((name, i) => {
      const lane = i < Math.floor(d.lanes / 2) ? i : (i + 1) % d.lanes;
      return { name, d: 0, lane, at: lane, v: G.randRange(RUN.pace[0], RUN.pace[1]), sway: G.random() * 6 };
    });
  }
  /** 换道：-1 往上（左），1 往下（右）。 */
  P.shift = (g, dir) => {
    if (g.done || g.kind !== 'run') return;
    const to = G.clamp(g.lane + dir, 0, g.lanes - 1);
    if (to === g.lane) return;
    g.lane = to;
    G.bus.emit('play:swap', { id: g.id });
  };
  const slide = (q, dt) => { q.at += G.clamp(q.lane - q.at, -RUN.swap * dt, RUN.swap * dt); };
  /** 名次：前头有几个。 */
  P.place = (g) => 1 + g.rivals.filter((r) => r.d > g.d).length;
  function run(g, dt) {
    if (g.t < RUN.wait) return;                                 // 等枪响
    g.boost = Math.max(0, g.boost - dt); g.slow = Math.max(0, g.slow - dt);
    const v = RUN.base * (g.slow ? RUN.slow : g.boost ? RUN.boost : 1), was = g.d;
    g.v += G.clamp(v - g.v, -90 * dt, 30 * dt);
    g.d += g.v * dt;
    slide(g, dt);
    for (const it of g.items) {
      if (it.done || it.d <= was || it.d > g.d || it.lane !== g.lane) continue;
      it.done = true;
      if (it.kind === 'block') { g.slow = RUN.slowFor; g.boost = 0; g.v *= 0.3; g.hits++; } else { g.boost = RUN.boostFor; g.slow = 0; g.ate++; }
      G.bus.emit(it.kind === 'block' ? 'play:bump' : 'play:boost', { id: g.id });
    }
    for (const r of g.rivals) {
      r.d += r.v * (1 + 0.12 * Math.sin(g.t * 1.3 + r.sway)) * Math.min(1, (g.t - RUN.wait) * 2) * dt;
      const ahead = (l) => g.items.some((it) => it.kind === 'block' && it.lane === l && it.d > r.d && it.d < r.d + 7);
      if (ahead(r.lane)) { const to = [r.lane - 1, r.lane + 1, r.lane - 2, r.lane + 2].find((l) => l >= 0 && l < g.lanes && !ahead(l)); if (to !== undefined) r.lane = to; }
      slide(r, dt);
    }
    if (g.d < g.goal) return;
    g.rank = P.place(g);
    g.score = RUN.prize[g.rank - 1];
    g.done = true;
  }
  const STRIDE = 2.1;                  // 会跑的手快：换一条道，人往前跑了这么远
  /** 会跑的：往前看三排，挑一条走得通、又吃得到东西的道，一步一步换过去。 */
  function autoRun(g) {
    if (g.done || g.t < (g.next || 0)) return;
    const rows = [...new Set(g.items.filter((it) => it.d > g.d).map((it) => it.d))].sort((a, b) => a - b).slice(0, 4);
    const has = (d, l, kind) => g.items.some((it) => it.d === d && it.lane === l && it.kind === kind);
    const best = (i, lane, at) => {
      if (i >= rows.length) return { v: 0, lane };
      let top = null;
      const hops = Math.floor((rows[i] - at) / STRIDE);
      for (let l = Math.max(0, lane - hops); l <= Math.min(g.lanes - 1, lane + hops); l++) {
        const v = (has(rows[i], l, 'block') ? -10 : has(rows[i], l, 'bait') ? 4 : 0) - Math.abs(l - lane) * 0.1 + best(i + 1, l, rows[i]).v;
        if (!top || v > top.v) top = { v, lane: l };
      }
      return top || { v: -10, lane };
    };
    const to = best(0, g.lane, g.d).lane;
    if (to === g.lane) return;
    P.shift(g, Math.sign(to - g.lane));
    g.next = g.t + 0.18;
  }
})(globalThis.G = globalThis.G || {});
