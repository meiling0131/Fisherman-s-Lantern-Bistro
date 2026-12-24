// 营业的节奏：午市晚市到点自己开、到点自己收，谁在看店，第 1 天早上的试菜。不依赖 DOM。
// 今天哪一市开过、收过，是不是老板娘自己提早收的，记在 state.daily.fired；正开着的这一场 H.shift 是运行时的。
(function (G) {
  'use strict';

  const H = (G.Hours = { shift: null });
  const NEAR = 6;                                // 小馆往外几格以内，算老板在店附近
  const AWAY = 5;                                // 走远这么多秒，才说一声客人先不进门
  const SOON = 1;                                // 开门前多久，该看看料够不够了（游戏小时）
  const TRIAL = { until: 10.4, guests: 3 };      // 第 1 天早上试菜：几点以前，来几位就收
  const FULL = { from: 5, glow: 15 };            // 一场接待满几位、一位没怠慢，灯笼多添多少
  const KEYS = ['lunch', 'dinner'];
  /** 平常的午市、晚市：[{ key, name, from, to }]。今天真正的钟点看 H.of(s)。 */
  H.MEALS = G.CUSTOMER.meals.map(([from, to], i) => ({ key: KEYS[i], name: ['午市', '晚市'][i], from, to }));
  let awayT = 0;

  /** 每天早上、读档时重新开始。关门的钟点里还开着门的，悄悄收了牌。 */
  H.init = () => {
    const s = G.state;
    H.shift = null; awayT = 0;
    if (s && s.open && !H.canOpen(s)) s.open = false;
  };

  // ---------- 谁在看店 ----------

  /** 老板在不在店附近。 */
  H.near = () => {
    const p = G.player, r = G.map && G.map.restaurant;
    if (!p || !r) return true;
    const x = p.x / G.TILE, y = p.y / G.TILE;
    return x > r.ox - NEAR && x < r.ox + r.w + NEAR && y > r.oy - NEAR && y < r.oy + r.h + NEAR;
  };
  const on = (s, job) => G.Residents.count(s, job) > 0;
  /** 现在有没有人能照单做菜。 */
  H.canCook = (s) => H.near() || on(s, 'chef');
  /** 灶台全交给厨师了（老板娘走开了）：没教过的菜，这会儿没人会做。 */
  H.left = (s) => !H.near() && on(s, 'chef');
  /** 现在有没有人招呼客人。老板娘出了远门，得有人端菜，也有人做菜。 */
  H.canServe = (s) => H.near() || (on(s, 'waiter') && (!G.Town.at || on(s, 'chef')));
  /** 新客人现在进不进门。 */
  H.admit = (s) => s.open && H.canServe(s) && !(H.shift && H.shift.trial && H.shift.came >= TRIAL.guests);

  // ---------- 几点了 ----------

  let today = null;
  /** 今天真正的钟点，格式同 H.MEALS：午市早开 daily.early 小时，晚市晚收 daily.late 小时。 */
  H.of = (s) => {
    const { early, late } = s.daily;
    if (!today || today.early !== early || today.late !== late) {
      const [a, b] = H.MEALS;
      today = { early, late, list: [Object.assign({}, a, { from: a.from - (early || 0) }), Object.assign({}, b, { to: b.to + (late || 0) })] };
    }
    return today.list;
  };
  /** 现在正是哪一市；不是饭点返回 null。 */
  H.now = (s) => H.of(s).find((m) => s.clock >= m.from && s.clock < m.to) || null;
  /** 现在是哪一市；不是饭点返回空串。 */
  H.meal = (s) => { const m = H.now(s); return m ? m.key : ''; };
  /** 下一市（正开着的不算）：{ key, name, at 几点, day 第几天, left 还有几个游戏小时 }。 */
  H.next = (s) => {
    const m = H.of(s).find((q) => s.clock < q.from), q = m || H.MEALS[0];
    return { key: q.key, name: q.name, at: q.from, day: s.day + (m ? 0 : 1), left: q.from - s.clock + (m ? 0 : 24) };
  };
  /** 今天这一市歇着，不自己开门：他回来那晚。 */
  H.off = (s, key) => !!G.Tale.night || (key === 'dinner' && G.Tale.due(s));
  /** 快开门了（前一个钟头），说是哪一市：该备料了。用不着说返回空串。 */
  H.due = (s) => { const n = H.next(s); return s.open || n.left > SOON || H.off(s, n.key) ? '' : n.key; };
  /** 第 1 天早上能试菜，只有一场。 */
  H.trial = (s) => s.day === 1 && s.clock < TRIAL.until && !s.daily.fired.trial;
  /** 这会儿开不开得了门。 */
  H.canOpen = (s) => H.trial(s) || !!H.now(s);

  /** 11 -> '11 点'，9.5 -> '9 点半'。 */
  H.at = (h) => `${Math.floor(h)} 点${h % 1 ? '半' : ''}`;
  const left = (h) => (h > 0.9 ? `${Math.max(1, Math.round(h * 2) / 2)} 小时` : `${Math.ceil(h * 6) * 10} 分钟`);
  /** 门口的牌子上怎么写：「午市 · 还有 1 小时」「打烊 · 17 点开门」。 */
  H.say = (s) => {
    const m = H.now(s), n = H.next(s);
    if (H.trial(s) || (s.open && H.shift && H.shift.trial)) return '试菜 · 等三位街坊';
    if (s.open) return m ? `${m.name} · 还有 ${left(m.to - s.clock)}` : G.Glow.active() ? '渔火灭了就收' : '营业中';
    if (H.off(s, m ? m.key : n.key)) return '今晚不开门';
    return m ? '收了牌 · 还能再开' : `打烊 · ${n.day > s.day ? '明天 ' : ''}${H.at(n.at)}开门`;
  };
  /** 底下那个按钮上写得下的：「营业中」「17 点开」。 */
  H.short = (s) => {
    const m = H.now(s), n = H.next(s);
    if (s.open || H.trial(s)) return s.open ? '营业中' : '试菜';
    if (H.off(s, m ? m.key : n.key)) return '今晚不开';
    return m ? '收了牌' : n.day > s.day ? '打烊了' : `${H.at(n.at)}开`;
  };

  // ---------- 这一场 ----------

  /** 开门、关门的时候记一笔（由 base/sim.js 挂到事件上）。饭点里关了门，那是她自己的意思，这一市不再自己开。 */
  H.changed = (s, open) => {
    const st = s.stats, m = H.now(s), fired = s.daily.fired;
    if (open && !H.shift) H.shift = { key: '', trial: H.trial(s), came: 0, served: st.servedToday, lost: st.lostToday, earned: st.earnedToday };
    if (open) H.shift.key = '';
    if (!m) return;
    fired[m.key + 'Shut'] = open ? 0 : 1;
    if (open) fired[m.key + 'End'] = 0;
  };
  H.came = () => { if (H.shift) H.shift.came++; };

  function close(s, key) {
    H.shift.key = key;
    G.Restaurant.setOpen(s, false);
    G.bus.emit('shift:close', { key });
  }
  /** 收了牌、最后一位也走了：算算这一场。 */
  function finish(s) {
    const a = H.shift, st = s.stats;
    H.shift = null;
    const n = st.servedToday - a.served, lost = st.lostToday - a.lost;
    if (n <= 0) return;
    const full = n >= FULL.from && !lost;
    if (full) G.Glow.add(s, FULL.glow);
    G.bus.emit('shift:end', { key: a.key, n, lost, earned: st.earnedToday - a.earned, full });
  }

  /** 到点自己挂牌开门：人在哪儿、雇没雇人都一样。试菜拖到这会儿的，直接接上。 */
  function start(s, fired) {
    const m = H.now(s), k = m && m.key + 'Open';
    if (!m || fired[m.key + 'Shut']) return;
    const trial = !!H.shift && H.shift.trial;
    if (s.open ? !trial : H.off(s, m.key)) return;
    if (trial) { H.shift.trial = false; fired.trial = 1; }
    G.Restaurant.setOpen(s, true);
    const away = !H.canServe(s);
    if (away) awayT = -Infinity;                 // 开门那句已经叫她回来了，这一趟不再说一遍
    if (fired[k]) return;                        // 读档回来接着开的，不用再说
    fired[k] = 1;
    G.bus.emit('shift:open', { key: m.key, away });
  }

  H.update = (dt, s) => {
    if (s.open && !H.shift) H.changed(s, true);            // 读进来的时候店就开着
    const fired = s.daily.fired;
    start(s, fired);
    for (const m of H.of(s)) {
      const k = m.key + 'End';
      if (s.clock < m.to || fired[k] || (s.open && G.Glow.active())) continue;      // 渔火亮着，等它灭
      fired[k] = 1;
      const now = H.now(s);
      if (s.open && (!now || H.off(s, now.key))) close(s, m.key);
    }
    const inside = G.customers.some((c) => c.state !== 'leave'), a = H.shift;
    if (s.open && a.trial && !inside && a.came && (a.came >= TRIAL.guests || !G.Orders.room(s))) {
      fired.trial = 1;
      close(s, 'trial');
    }
    if (H.shift && !s.open && !inside) finish(s);
    awayT = s.open && !H.canServe(s) ? awayT + dt : 0;
    if (awayT > AWAY && !fired.away) { fired.away = 1; G.bus.emit('boss:away', {}); }
  };
})(globalThis.G = globalThis.G || {});
