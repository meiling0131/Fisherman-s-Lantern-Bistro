// 炒茶的手感：一口锅两段火，手划得快慢对不对。不碰 DOM，样子和面板在 ui/grove.js，起锅得几罐在 places/grovework.js。
// 旺火：叶子一趴下就粘锅，手要快，抖得它跳起来，水汽才散；水汽散了，撤柴。小火：手要慢，压着推过去，叶子才成形；一急就碎。
// 没有时候管着：手一停，火也等她。手法不对的时候才慢慢糊。一趟是 { stage 0 旺火 1 小火, wet 水汽还剩几成, shape 成形几成, burn 糊了几成, v 手有多快, t, swap 刚换了火还有几秒, auto 青姑把着手, done }，不进存档
(function (G) {
  'use strict';

  const F = G.TeaFry;
  F.DRY = 0.35;                        // 水汽剩这么多，就撤柴
  const QUICK = 150, LAZY = 80;        // 旺火上，手这么快（锅里的像素/秒）才抖得起来，慢过这个就趴下了
  const SLOW = [14, 118], HASTY = 190; // 小火上，快慢在这两个数中间才压得住，快过那个就碎
  const TOSS = 0.12, PRESS = 0.15, SPOIL = 0.1;      // 一秒散掉几成水汽、压成几成形、弄糊几成
  const FEEL = 0.12;                   // 手的快慢，摊在这么久里看（秒）
  const SWAP = 1.5;                    // 刚撤了柴，手还没慢下来：这么久里不算碎（秒）
  const HELP = 0.3;                    // 青姑把着手炒的：不好不坏

  F.start = () => ({ stage: 0, wet: 1, shape: 0, burn: 0, v: 0, t: 0, swap: 0, auto: false, done: false });
  /** 这一下手法怎么样：good 对了 | lazy 旺火上慢了 | hasty 小火上急了 | '' 不好不坏。 */
  F.touch = (r) => (r.stage ? (r.v > HASTY ? (r.swap > 0 ? '' : 'hasty') : r.v > SLOW[0] && r.v < SLOW[1] ? 'good' : '') : r.v > QUICK ? 'good' : r.v < LAZY ? 'lazy' : '');
  /** 这一段做了几成。 */
  F.part = (r) => (r.stage ? r.shape : Math.min(1, (1 - r.wet) / (1 - F.DRY)));
  function turn(r) {
    if (!r.stage && r.wet <= F.DRY) { r.stage = 1; r.v = 0; r.swap = SWAP; } else if (r.stage && r.shape >= 1) { r.shape = 1; r.done = true; }
  }
  /** 手在锅里按着，这一帧划了 d 个像素，用了 dt 秒。 */
  F.rub = (r, d, dt) => {
    if (r.done) return;
    r.t += dt; r.swap -= dt;
    r.v += (d / dt - r.v) * (r.v ? Math.min(1, dt / FEEL) : 1);
    const how = F.touch(r);
    if (how === 'good') { if (r.stage) r.shape += PRESS * dt; else r.wet -= TOSS * dt; } else if (how) r.burn = Math.min(1, r.burn + SPOIL * dt);
    turn(r);
  };
  /** 手离了锅：火也等着，什么都不变。 */
  F.rest = (r) => { r.v = 0; };
  /** 「慢慢炒」：她把着手，一段一段自己走完。 */
  F.drift = (r, dt) => {
    if (r.done) return;
    r.t += dt; r.v = r.stage ? 60 : 240;
    if (r.stage) r.shape += 2 * PRESS * dt; else r.wet -= 2 * TOSS * dt;
    r.burn = Math.max(r.burn, HELP);
    turn(r);
  };
})(globalThis.G = globalThis.G || {});
