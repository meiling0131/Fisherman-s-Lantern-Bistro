// 大鱼拉锯：按住就往回拉，它发力时要松手卸力。拉近到头就赢，拉力绷满或者让它挣远了就跑掉。
// 只管规则：界面把手指按没按着写进 G.Fight.hold，画面在 ui/arcade.js。不依赖 DOM。
(function (G) {
  'use strict';

  const F = (G.Fight = { cur: null, hold: false });
  const START = 30;
  const CALM = [1.3, 2.2], SURGE = [0.9, 1.4], WARN = 0.4;       // 每一段多长（秒）
  const STRONG = 1.4;                                            // 「铁腕」拉近的倍率
  let done = null;

  /** 抓住了一条大鱼。opts: { hand 徒手, strong 铁腕 }；结束时调用 cb(赢没赢)。 */
  F.begin = (fish, opts, cb) => {
    F.hold = false;
    F.cur = { fish, sp: fish.sp, tier: fish.def.tier, hand: !!opts.hand, strong: !!opts.strong, pull: START, tension: 0, phase: 'calm', pt: 1.1, t: 0, begun: false };
    done = cb;
    G.bus.emit('fight:start', { fish, hand: !!opts.hand });
  };
  /** 直接放弃（换存档、睡觉时用），不算输赢。 */
  F.reset = () => { F.cur = null; F.hold = false; done = null; };

  function end(win) {
    const c = F.cur, cb = done;
    F.reset();
    if (cb) cb(win);
    G.bus.emit('fight:end', { win, fish: c.fish, hand: c.hand });
  }

  F.update = (dt) => {
    const c = F.cur;
    if (!c) return;
    if (!c.begun) { if (!F.hold) return; c.begun = true; }       // 等玩家按下第一下
    c.t += dt;
    c.pt -= dt;
    if (c.pt <= 0) {
      if (c.phase === 'calm') { c.phase = 'warn'; c.pt = WARN; }
      else if (c.phase === 'warn') { c.phase = 'surge'; c.pt = G.randRange(SURGE[0], SURGE[1]); }
      else { c.phase = 'calm'; c.pt = G.randRange(CALM[0], CALM[1]); }
    }
    const surge = c.phase === 'surge';
    if (F.hold) {
      c.pull += (surge ? 8 : (26 - c.tier * 2) * (c.strong ? STRONG : 1)) * dt;
      c.tension += (surge ? 90 + c.tier * 4 : 14) * dt;
    } else {
      c.pull -= (surge ? 9 : 5) * dt;
      c.tension -= (surge ? 35 : 60) * dt;
    }
    c.tension = Math.max(0, c.tension);
    if (c.pull >= 100) end(true);
    else if (c.tension >= 100 || c.pull <= 0) end(false);
  };
})(globalThis.G = globalThis.G || {});
