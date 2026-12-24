// 竹溪两样手上活的手感，不碰 DOM；样子在 ui/grove.js。
(function (G) {
  'use strict';

  // 旺火：叶子一趴下就粘锅，手要快，水汽散了撤柴。小火：手要慢，压着推，叶子才成形；一急就碎。
  // stage 0 旺火 1 小火, wet 水汽还剩几成, shape 成形几成, burn 糊了几成, v 手有多快, swap 刚换了火, auto 青姑把着手
  const F = G.TeaFry, DRY = 0.35;
  const QUICK = 150, LAZY = 80, SLOW = [14, 118], HASTY = 190;      // 像素/秒
  const TOSS = 0.12, PRESS = 0.15, SPOIL = 0.1;      // 一秒几成

  F.start = () => ({ stage: 0, wet: 1, shape: 0, burn: 0, v: 0, t: 0, swap: 0, auto: false, done: false });
  /** good 对了 | lazy 旺火上慢了 | hasty 小火上急了 | '' 不好不坏。 */
  F.touch = (r) => (r.stage ? (r.v > HASTY ? (r.swap > 0 ? '' : 'hasty') : r.v > SLOW[0] && r.v < SLOW[1] ? 'good' : '') : r.v > QUICK ? 'good' : r.v < LAZY ? 'lazy' : '');
  /** 这一段做了几成。 */
  F.part = (r) => (r.stage ? r.shape : Math.min(1, (1 - r.wet) / (1 - DRY)));
  function work(r, k) {
    if (r.stage) r.shape = Math.min(1, r.shape + k * PRESS); else r.wet -= k * TOSS;
    if (r.shape === 1) r.done = true;
    if (!r.stage && r.wet <= DRY) Object.assign(r, { stage: 1, v: 0, swap: 1.5 });      // 手还没慢下来，不算碎
  }
  /** 这一帧划了 d 个像素，用了 dt 秒；快慢摊在 0.12 秒里看。 */
  F.rub = (r, d, dt) => {
    r.t += dt; r.swap -= dt;
    r.v += (d / dt - r.v) * (r.v ? Math.min(1, dt / 0.12) : 1);
    const how = F.touch(r);
    if (how === 'good') work(r, dt); else if (how) r.burn = Math.min(1, r.burn + SPOIL * dt);
  };
  F.rest = (r) => { r.v = 0; };
  /** 青姑把着手，自己走完，不好不坏。 */
  F.drift = (r, dt) => { r.t += dt; r.v = r.stage ? 60 : 240; r.burn = Math.max(r.burn, 0.3); work(r, 2 * dt); };

  const B = G.Bees, { did, mark, earn } = G.Outing;
  /** 今天这张巢脾：cap 封了盖才熟, keep 养蜂人摆手的那格, cut 割过了。 */
  B.frame = (s) => {
    const order = B.CELLS.slice().sort((a, b) => G.hash2(a * 7 + s.day, 31) - G.hash2(b * 7 + s.day, 31));
    return B.CELLS.map((i) => ({ cap: order.indexOf(i) < 5, keep: order[0] === i, cut: did(s, 'comb', i) }));
  };
  /** honey | thin 还稀着 | keep 他摆手 | gone 割过了 | enough 今天够了 */
  B.cut = (s, i) => {
    const c = B.frame(s)[i], how = c.cut ? 'gone' : !B.left(s) ? 'enough' : c.keep ? 'keep' : c.cap ? 'honey' : 'thin', { bag } = s.towns.grove;
    if (how === 'honey') { mark(s, 'comb', i); bag.honey = (bag.honey || 0) + 1; earn(s, { grovehoney: 1 }, G.player); }
    return how;
  };
})(globalThis.G = globalThis.G || {});
