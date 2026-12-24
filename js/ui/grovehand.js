// 竹溪两样手上活的手感：炒茶时手划得快慢对不对，巢脾上哪一格下得了刀。不碰 DOM；得几罐、一天割几格在 places/grovework.js，样子在 ui/grove.js。
(function (G) {
  'use strict';

  // ---------- 炒茶 ----------
  // 旺火：叶子一趴下就粘锅，手要快，抖得它跳起来，水汽才散；水汽散了，撤柴。小火：手要慢，压着推过去，叶子才成形；一急就碎。
  // 一锅是 { stage 0 旺火 1 小火, wet 水汽还剩几成, shape 成形几成, burn 糊了几成, v 手有多快, t, swap 刚换了火还有几秒, auto 青姑把着手, done }。手一停，火也等她
  const F = G.TeaFry, DRY = 0.35;      // 水汽剩这么多，就撤柴
  const QUICK = 150, LAZY = 80, SLOW = [14, 118], HASTY = 190;      // 锅里的像素/秒：旺火上抖得起来、趴下了；小火上压得住、要碎了
  const TOSS = 0.12, PRESS = 0.15, SPOIL = 0.1;      // 一秒散掉几成水汽、压成几成形、弄糊几成

  F.start = () => ({ stage: 0, wet: 1, shape: 0, burn: 0, v: 0, t: 0, swap: 0, auto: false, done: false });
  /** 这一下手法怎么样：good 对了 | lazy 旺火上慢了 | hasty 小火上急了 | '' 不好不坏。 */
  F.touch = (r) => (r.stage ? (r.v > HASTY ? (r.swap > 0 ? '' : 'hasty') : r.v > SLOW[0] && r.v < SLOW[1] ? 'good' : '') : r.v > QUICK ? 'good' : r.v < LAZY ? 'lazy' : '');
  /** 这一段做了几成。 */
  F.part = (r) => (r.stage ? r.shape : Math.min(1, (1 - r.wet) / (1 - DRY)));
  function work(r, k) {
    if (r.stage) r.shape = Math.min(1, r.shape + k * PRESS); else r.wet -= k * TOSS;
    if (r.shape === 1) r.done = true;
    if (!r.stage && r.wet <= DRY) Object.assign(r, { stage: 1, v: 0, swap: 1.5 });      // 刚撤了柴，手还没慢下来：这么久里不算碎
  }
  /** 手在锅里按着，这一帧划了 d 个像素，用了 dt 秒。手的快慢摊在 0.12 秒里看。 */
  F.rub = (r, d, dt) => {
    r.t += dt; r.swap -= dt;
    r.v += (d / dt - r.v) * (r.v ? Math.min(1, dt / 0.12) : 1);
    const how = F.touch(r);
    if (how === 'good') work(r, dt); else if (how) r.burn = Math.min(1, r.burn + SPOIL * dt);
  };
  F.rest = (r) => { r.v = 0; };
  /** 「慢慢炒」：青姑把着手，一段一段自己走完，不好不坏。 */
  F.drift = (r, dt) => { r.t += dt; r.v = r.stage ? 60 : 240; r.burn = Math.max(r.burn, 0.3); work(r, 2 * dt); };

  // ---------- 割蜜 ----------
  const B = G.Bees, { did, mark, earn } = G.Outing;
  /** 今天这张巢脾：[{ cap 封了盖, keep 养蜂人摆手的那格, cut 割过了 }]，上下两排。封了盖的才熟，一共五格。 */
  B.frame = (s) => {
    const order = B.CELLS.slice().sort((a, b) => G.hash2(a * 7 + s.day, 31) - G.hash2(b * 7 + s.day, 31));
    return B.CELLS.map((i) => ({ cap: order.indexOf(i) < 5, keep: order[0] === i, cut: did(s, 'comb', i) }));
  };
  /** 下刀：honey 割下来了 | thin 还稀着 | keep 他摆手 | gone 割过了 | enough 今天够了。 */
  B.cut = (s, i) => {
    const c = B.frame(s)[i], how = c.cut ? 'gone' : !B.left(s) ? 'enough' : c.keep ? 'keep' : c.cap ? 'honey' : 'thin', { bag } = s.towns.grove;
    if (how === 'honey') { mark(s, 'comb', i); bag.honey = (bag.honey || 0) + 1; earn(s, { grovehoney: 1 }, G.player); }
    return how;
  };
})(globalThis.G = globalThis.G || {});
