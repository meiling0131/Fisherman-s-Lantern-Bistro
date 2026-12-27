// 连上、渔火槽、渔火时刻。不依赖 DOM。
// 渔火槽 state.glow 存档；连击和正亮着的渔火是运行时的，睡一觉就没了。
(function (G) {
  'use strict';

  const L = (G.Glow = { combo: 0, comboT: 0, left: 0, dur: 0, result: null });
  L.WINDOW = 14;            // 上一单之后这么多秒内再上一单，算连上
  L.DUR = 22;               // 渔火时刻多长（秒）
  const STEP = 0.08, CAP = 0.4;                       // 每连上一单，小费多菜价的几成
  const GAIN = { serve: 5, fast: 2, fine: 3, special: 5 };
  const SLOW = [0, 0.25, 0.5, 0.75, 1, 1, 1];         // 今天每点过一回，往后多费几成油（1 是多一倍），按小馆的级数：一天里越点越难攒满

  L.reset = () => { L.combo = 0; L.comboT = 0; L.left = 0; L.dur = 0; L.result = null; };
  L.active = () => L.left > 0;

  /** 往槽里添渔火；攒满的那一下发 'glow:full'。正亮着的时候不攒。 */
  L.add = (s, n) => {
    if (L.active() || s.glow >= 100) return;
    const rate = (G.has(s, 'oil') ? 1.4 : 1) * (G.Cards.has(s, 'lamp') ? 2 : 1) * G.Year.glow(s);
    s.glow = Math.min(100, s.glow + Math.round(n * rate) / (1 + SLOW[s.buildings.restaurant] * s.daily.lamps));
    if (s.glow >= 100) G.bus.emit('glow:full');
  };

  /**
   * 上了一单：记连击、添渔火。返回因为连击多得的小费。
   * 只有自己上的菜才涨连击；雇员上菜能帮你接住（不断），也沾光多拿小费。
   */
  L.serve = (s, c) => {
    if (!c.helper) {
      L.combo = L.comboT > 0 ? L.combo + 1 : 1;
      s.daily.combo = Math.max(s.daily.combo, L.combo);
    }
    if (L.combo) L.comboT = L.WINDOW;
    const gain = GAIN.serve + (c.fast ? GAIN.fast : 0) + (c.fine ? GAIN.fine : 0) + (c.special ? GAIN.special : 0);
    L.add(s, c.helper ? gain / 2 : gain);                 // 雇员上的菜，渔火只涨一半
    if (L.combo > 1 && !c.helper) G.bus.emit('combo', { n: L.combo, x: c.actor.x, y: c.actor.y });
    return Math.round(G.RECIPES[c.order].price * G.clamp(STEP * (L.combo - 1), 0, CAP));
  };
  /** 有客人等走了：连击断了。 */
  L.miss = () => { L.combo = 0; L.comboT = 0; };

  /** 点亮渔火。没攒满、或者正亮着，返回 false。 */
  L.light = (s) => {
    if (s.glow < 100 || L.active()) return false;
    s.glow = G.Decor.ember(s);
    s.daily.lamps++;
    L.left = L.dur = L.DUR + (G.has(s, 'longlamp') ? 8 : 0);
    L.result = { served: 0, earned: 0 };
    G.bus.emit('glow:on', { dur: L.dur });
    return true;
  };
  /** 渔火时刻里收了一笔钱。 */
  L.paid = (amount) => {
    if (!L.active()) return;
    L.result.served++;
    L.result.earned += amount;
  };

  L.update = (dt) => {
    if (L.comboT > 0) { L.comboT -= dt; if (L.comboT <= 0) L.miss(); }
    if (L.left > 0) {
      L.left -= dt;
      if (L.left <= 0) { L.left = 0; G.bus.emit('glow:off', L.result); }
    }
  };
})(globalThis.G = globalThis.G || {});
