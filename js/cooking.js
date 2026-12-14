// 灶台：排队、灶眼并行、做好上出餐台。不依赖 DOM。
// state.stove = { queue: [菜谱 id…], slots: [null | { id, t, dur }…] }
(function (G) {
  'use strict';

  const C = (G.Cooking = {});

  const busy = (s) => s.stove.slots.reduce((n, x) => n + (x ? 1 : 0), 0);

  /** 灶台等级够不够做这道菜。 */
  C.unlocked = (s, id) => G.RECIPES[id].tier <= G.stoveDef(s).tier;

  /** 排队加上正在做的份数。 */
  C.pending = (s) => s.stove.queue.length + busy(s);

  /** 现在最多还能下几份：受材料、灶台等级和队列上限约束。 */
  C.maxCookable = (s, id) => {
    const r = G.RECIPES[id];
    if (!r || !C.unlocked(s, id)) return 0;
    let n = G.STOVE_QUEUE_MAX - C.pending(s);
    for (const item of Object.keys(r.needs)) n = Math.min(n, Math.floor((s.inv[item] || 0) / r.needs[item]));
    return Math.max(0, n);
  };

  /** 把排队的菜放上空着的灶眼。 */
  function load(s) {
    const def = G.stoveDef(s);
    const st = s.stove;
    while (st.slots.length < def.slots) st.slots.push(null);
    for (let i = 0; i < def.slots && st.queue.length; i++) {
      if (st.slots[i]) continue;
      const id = st.queue.shift();
      st.slots[i] = { id, t: 0, dur: G.RECIPES[id].time / def.speed };
    }
  }

  /** 下单 n 份：立即扣材料，空着的灶眼马上上菜，返回实际下单的份数。 */
  C.enqueue = (s, id, n) => {
    const k = Math.min(n, C.maxCookable(s, id));
    if (k <= 0) return 0;
    G.takeItems(s, G.RECIPES[id].needs, k);
    for (let i = 0; i < k; i++) s.stove.queue.push(id);
    load(s);
    G.bus.emit('stove:queued', { id, n: k });
    return k;
  };

  /** 推进灶台。做好的菜进出餐台（state.dishes）并发 'dish:cooked'。 */
  C.update = (s, dt) => {
    const def = G.stoveDef(s);
    const st = s.stove;
    load(s);
    for (let i = 0; i < def.slots; i++) {
      const cur = st.slots[i];
      if (!cur) continue;
      cur.t += dt;
      if (cur.t >= cur.dur - 1e-9) {
        st.slots[i] = null;
        s.dishes[cur.id] = (s.dishes[cur.id] || 0) + 1;
        s.stats.cookedTotal++;
        s.stats.cooked[cur.id] = (s.stats.cooked[cur.id] || 0) + 1;
        G.bus.emit('dish:cooked', { id: cur.id });
      }
    }
  };

  /** 给界面看的：每个灶眼在做什么、做到几成，以及排队的菜。 */
  C.view = (s) => {
    const def = G.stoveDef(s);
    const slots = [];
    for (let i = 0; i < def.slots; i++) {
      const cur = s.stove.slots[i];
      slots.push(cur ? { id: cur.id, frac: G.clamp(cur.t / cur.dur, 0, 1), left: Math.max(0, cur.dur - cur.t) } : null);
    }
    return { slots, queue: s.stove.queue.slice() };
  };
})(globalThis.G = globalThis.G || {});
