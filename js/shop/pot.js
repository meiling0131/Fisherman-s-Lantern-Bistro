// 老汤锅：渔夫老周扛来的大砂锅，坐在备菜台上，不占灶眼，也不用人守。不依赖 DOM。
// 开门前一个钟头起，鱼汤不到「备汤线」，就自己从鱼笼里捞鱼煮；够了就停，不动鱼篓里的鱼。
// 等急了的客人会自己盛一碗垫垫（例汤，见 shop/restaurant.js），也有人就是来喝汤的。
// state.pot = { got 送来了没有, line 每桌备几碗（0 是歇火）, n 锅里正煮着几碗, t 煮了多少秒 }
(function (G) {
  'use strict';

  const P = (G.Pot = {});
  P.DISH = 'big_soup';
  P.TIME = 8;                    // 一锅煮多久（秒）
  P.LINES = [0, 1, 2, 3];        // 备汤线可以选每桌几碗
  const FISH = 2;                // 一份料要几条鱼
  const SETS = 3;                // 一锅最多几份料

  /** 店里一共有几碗鱼汤：台上、灶上、锅里。 */
  P.supply = (s) => (s.dishes[P.DISH] || 0) + G.Cooking.making(s, P.DISH) + s.pot.n;
  /** 备汤线：鱼汤不到这么多碗就开煮。 */
  P.line = (s) => s.pot.line * G.tableCount(s);
  P.setLine = (s, n) => {
    if (!P.LINES.includes(n)) return false;
    s.pot.line = n;
    return true;
  };

  /** 该不该把锅送来：收过一次笼以后，头一回有人等急了；最迟第 2 天开门时。 */
  function due(s) {
    if (s.day >= 2) return true;
    return s.trap.hauls > 0 && G.customers.some((c) => c.state === 'wait' && !c.order && c.patience < c.patienceMax / 2);
  }

  function start(s) {
    const each = G.serves(P.DISH), lack = P.line(s) - P.supply(s);
    const sets = Math.min(SETS, Math.ceil(lack / each), Math.floor(G.Trap.count(s) / FISH));
    if (sets <= 0 || !G.Trap.scoop(s, sets * FISH)) return;
    s.pot.n = sets * each;
    s.pot.t = 0;
    G.bus.emit('pot:start', { n: s.pot.n });
  }

  function finish(s) {
    const n = s.pot.n;
    s.pot.n = s.pot.t = 0;
    s.dishes[P.DISH] = (s.dishes[P.DISH] || 0) + n;
    s.stats.cookedTotal += n;
    s.stats.cooked[P.DISH] = (s.stats.cooked[P.DISH] || 0) + n;
    G.bus.emit('pot:done', { n });
  }

  P.update = (s, dt) => {
    const p = s.pot;
    if (p.n) {
      p.t += dt;
      if (p.t < P.TIME - 1e-9) return;
      finish(s);
    }
    if (!s.open && !G.Hours.due(s)) return;
    if (!p.got) {
      if (!due(s)) return;
      p.got = true;
      G.bus.emit('pot:new', {});
    }
    start(s);
  };
})(globalThis.G = globalThis.G || {});
