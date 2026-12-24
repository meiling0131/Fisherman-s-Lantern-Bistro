// 掌勺：三种手法的计时和判定。只管规则，画面在 ui/arcade.js。不依赖 DOM。
//   heat 翻面：指针来回扫，扫进金色时点一下，两回合
//   toss 颠勺：火星滑进金框时点，连着四拍
//   stew 看火：按住加火，松手降温，让火候留在带子里
// g.marks 是每一下的得分（2 正好，1 差一点，0 偏了），g.grade 是最后的成色（0 糊了点，1 不错，2 完美）。
(function (G) {
  'use strict';

  const W = (G.Wok = {});
  const HEAT = { sweep: [1.1, 0.95], easySweep: 1.4, gold: 0.075, easyGold: 0.12, green: 0.2, ready: 0.5, flip: 0.45, wait: 6 };
  // 四拍的间隔（秒）：有匀着来的，也有抢半拍的
  const RHYTHM = [[0.75, 0.75, 0.75], [0.8, 0.5, 0.8], [0.6, 0.6, 0.9], [0.8, 0.55, 0.55]];
  const TOSS = { first: 1, gold: 0.08, green: 0.18, near: 0.27 };
  const STEW = { ready: 1, dur: 6, band: 0.17, up: 1.9, down: 1.7, top: 0.7, perfect: 0.68, good: 0.3 };

  /** opts: { easy 第一次做菜，宽松些, wide 金色区放大的倍数 } */
  W.start = (style, opts) => {
    const o = opts || {};
    const wide = o.wide || 1;
    const g = { style, t: 0, done: false, grade: 0, marks: [] };
    if (style === 'heat') {
      g.easy = !!o.easy;
      g.gold = (o.easy ? HEAT.easyGold : HEAT.gold) * wide;
      g.green = Math.max(HEAT.green, g.gold + 0.06);
      g.rest = HEAT.ready;
      aim(g);
    } else if (style === 'toss') {
      g.gold = TOSS.gold * wide * (o.easy ? 1.5 : 1);
      g.green = Math.max(TOSS.green, g.gold + 0.05);
      g.near = Math.max(TOSS.near, g.green);
      g.beats = [TOSS.first];
      for (const gap of G.pick(RHYTHM)) g.beats.push(g.beats[g.beats.length - 1] + gap);
    } else {
      g.band = STEW.band * (o.easy ? 1.4 : 1) * Math.sqrt(wide);
      g.dur = STEW.dur;
      g.phase = G.random() * Math.PI * 2;
      g.v = 0.25; g.vel = 0; g.hold = false; g.inside = 0; g.frac = 0;
      g.center = drift(g);
    }
    return g;
  };

  // ---------- 翻面 ----------
  /** 新的一回合：指针回到头上，换一处金色。 */
  function aim(g) {
    g.sweep = g.easy ? HEAT.easySweep : HEAT.sweep[Math.min(g.marks.length, 1)];
    g.p = 0; g.u = 0; g.wait = 0;
    g.center = G.randRange(0.38, 0.8);
  }
  function mark(g, m) {
    g.marks.push(m);
    if (g.style === 'heat') g.rest = HEAT.flip;
  }

  // ---------- 看火 ----------
  /** 要的火候慢慢飘。 */
  const drift = (g) => 0.55 + 0.16 * Math.sin(g.t * 1.05 + g.phase);

  /** 按下去（点一下，或者开始按住）。 */
  W.press = (g) => {
    if (g.done) return;
    if (g.style === 'heat') {
      if (g.rest > 0 || g.marks.length >= 2) return;
      const d = Math.abs(g.u - g.center);
      mark(g, d <= g.gold ? 2 : d <= g.green ? 1 : 0);
    } else if (g.style === 'toss') {
      const i = g.marks.length;
      if (i >= g.beats.length) return;
      const d = Math.abs(g.t - g.beats[i]);
      if (d > g.near) return;
      mark(g, d <= g.gold ? 2 : d <= g.green ? 1 : 0);
    } else g.hold = true;
  };
  W.release = (g) => { if (g.style === 'stew') g.hold = false; };

  function finish(g, perfect, good) {
    g.done = true;
    g.grade = perfect ? 2 : good ? 1 : 0;
  }
  const sum = (g) => g.marks.reduce((a, b) => a + b, 0);

  /** 按住往上飘、松手往下落，跟住飘来飘去的 g.center（炖菜看火、放风筝）。R 是快慢和时长，g.frac 是跟住了几成。 */
  W.follow = (g, R, band, dt) => {
    g.vel = G.clamp(g.vel + (g.hold ? R.up : -R.down) * dt, -R.top, R.top);
    g.v += g.vel * dt;
    if (g.v < 0 || g.v > 1) { g.v = G.clamp(g.v, 0, 1); g.vel = 0; }
    g.ok = Math.abs(g.v - g.center) <= band;
    if (g.t <= R.ready) return;
    if (g.ok) g.inside += dt;
    g.frac = g.inside / (R.dur - R.ready);
  };

  W.update = (g, dt) => {
    if (g.done) return;
    g.t += dt;
    if (g.style === 'heat') {
      if (g.rest > 0) {
        g.rest = Math.max(0, g.rest - dt);
        if (g.rest > 0) return;
        if (g.marks.length >= 2) finish(g, sum(g) >= 4, sum(g) >= 2);
        else if (g.marks.length) aim(g);
        return;
      }
      g.p = (g.p + dt / g.sweep) % 2;
      g.u = g.p < 1 ? g.p : 2 - g.p;
      g.wait += dt;
      if (g.wait > HEAT.wait) mark(g, 0);
    } else if (g.style === 'toss') {
      while (g.marks.length < g.beats.length && g.t > g.beats[g.marks.length] + g.near) mark(g, 0);
      if (g.t > g.beats[g.beats.length - 1] + 0.45) finish(g, sum(g) >= 7, sum(g) >= 4);
    } else {
      g.center = drift(g);
      W.follow(g, STEW, g.band, dt);
      if (g.t >= STEW.dur) finish(g, g.frac >= STEW.perfect, g.frac >= STEW.good);
    }
  };
  W.STEW = STEW;
})(globalThis.G = globalThis.G || {});
