// 屏幕上「今天」那一条、委托的条子、做成了的礼。规则在 days.js。
(function (G) {
  'use strict';

  const V = (G.DayUI = {});
  const play = (name, vol, arg) => { if (G.Audio) G.Audio.play(name, vol, arg); };

  /** 横幅：图标、哪一件、做了几个、还剩多久。 */
  G.UI.strips.day = {
    data(s) {
      const c = G.Town.at ? null : G.Days.card(s);
      if (!c) return null;
      const n = c.foe || c.rival ? `${c.n} 比 ${c.foe}` : c.goal ? `${c.n}/${c.goal}` : '';
      return { icon: G.Icons.has(c.icon) ? c.icon : 'scroll', text: c.text, n: [n, c.goal && '剩 ' + c.left].filter(Boolean).join(' · '), frac: c.frac };
    },
    tap() { const s = G.state, at = G.Days.guide(s); if (at) G.Sim.navigate(at); },
  };

  V.init = () => {
    G.DaysArt.init();
    G.bus.on('talk:line', (e) => play('say', 1, e.small ? 620 : e.who ? 380 : 494));
    G.bus.on('talk:pick', () => play('order'));
    G.bus.on('talk:gift', () => play('reward'));
    G.bus.on('day:got', (e) => { play('pluck', 0.9); G.Render.float(e.x, e.y - 16, `${e.n}/${e.goal}`, { color: '#fff6c8', big: true }); G.UI.refresh(); });
    G.bus.on('day:go', () => G.UI.refresh());
    G.bus.on('day:done', () => G.UI.refresh());
    G.bus.on('day:late', () => G.UI.refresh());
  };
})(globalThis.G = globalThis.G || {});
