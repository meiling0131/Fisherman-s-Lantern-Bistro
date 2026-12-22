// 老汤锅：渔夫阿舟扛来的大砂锅，坐在备菜台上，不占灶眼，也不用人守。不依赖 DOM。
// 营业中，店里的菜不到「备菜线」，就自己从鱼笼里捞鱼煮汤；够了就停。只兜底，不动鱼篓里的鱼。
// state.pot = { got 送来了没有, line 每桌备几份（0 是歇火）, n 锅里正煮着几份, t 煮了多少秒 }
(function (G) {
  'use strict';

  const P = (G.Pot = {});
  P.DISH = 'big_soup';
  P.TIME = 8;                    // 一锅煮多久（秒）
  P.LINES = [0, 1, 2, 3];        // 备菜线可以选每桌几份
  const FISH = 2;                // 一份料要几条鱼
  const SETS = 3;                // 一锅最多几份料

  /** 店里一共有几份菜：台上、灶上、锅里。 */
  P.supply = (s) => Object.values(s.dishes).reduce((a, b) => a + b, 0) + G.Cooking.making(s) + s.pot.n;
  /** 备菜线：店里的菜不到这么多份就开煮。 */
  P.line = (s) => s.pot.line * G.tableCount(s);
  P.setLine = (s, n) => {
    if (!P.LINES.includes(n)) return false;
    s.pot.line = n;
    return true;
  };

  /** 该不该把锅送来：收过一次笼以后，头一回有人坐着没菜吃；最迟第 2 天开门时。 */
  function due(s) {
    if (s.day >= 2) return true;
    return s.trap.hauls > 0 && !P.supply(s) && G.customers.some((c) => c.state === 'wait' && !c.order && !c.wish);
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
    if (!s.open) return;
    if (!p.got) {
      if (!due(s)) return;
      p.got = true;
      G.bus.emit('pot:new', {});
    }
    start(s);
  };
})(globalThis.G = globalThis.G || {});
