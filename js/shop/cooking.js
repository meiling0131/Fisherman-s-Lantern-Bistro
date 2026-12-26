// 灶台：亲手掌勺立刻出锅；小火慢煮排队、灶眼并行、做好上出餐台。不依赖 DOM。
// state.stove = { queue: [菜谱 id…], slots: [null | { id, t, dur }…] }
(function (G) {
  'use strict';

  const C = (G.Cooking = {});

  const busy = (s) => s.stove.slots.reduce((n, x) => n + (x ? 1 : 0), 0);

  /** 学会了没有：试出来的、节日的、邻镇的、地里来的新菜要学，别的本来就会。应不应季、灶台够不够另算。 */
  C.learnt = (s, id) => { const r = G.RECIPES[id]; return !(r.hidden || r.fest || r.town || r.farm) || !!s.known[id]; };
  /** 是不是时候：时令菜、节日菜过了时候就不做；节气菜盖过戳以后，手上有料平日也做得了。 */
  C.timely = (s, id) => { const r = G.RECIPES[id]; return !(r.season || r.fest || r.term) || G.Year.timely(s, id) || (!!r.term && !!s.terms[id]); };
  /** 会不会做这道菜：灶台等级够，学会了，也是时候。 */
  C.unlocked = (s, id) => {
    const r = G.RECIPES[id];
    return !r.odd && r.tier <= G.stoveDef(s).tier && C.learnt(s, id) && C.timely(s, id);
  };

  /** 菜分五类，好在单子上翻：一道只归一类。先看是不是外镇学来的、自己种的、到了时候才有的，剩下的看主料是海里的还是河里的。 */
  C.KINDS = { river: '河里', sea: '海里', farm: '地里', time: '时令', town: '外镇' };
  C.kind = (id) => {
    const r = G.RECIPES[id], salty = r.town === 'sea' || Object.keys(r.needs).some((it) => G.FISH[it] && (G.FISH[it].salt || /^(sea|beach)/.test(G.FISH[it].zones[0])));
    return G.TOWNS[r.town] ? 'town' : r.farm ? 'farm' : r.season || r.fest || r.term ? 'time' : salty ? 'sea' : 'river';
  };

  /** 排队加上正在做的份数。 */
  C.pending = (s) => s.stove.queue.length + busy(s);
  /** 灶上的（排队的、在煮的）一共能出几份菜；给了 only 就只数那一道。 */
  C.making = (s, only) => s.stove.queue.concat(s.stove.slots.filter(Boolean).map((x) => x.id))
    .reduce((n, id) => n + (!only || id === only ? G.serves(id) : 0), 0);

  C.recommend = (s, id) => {
    if (s.daily.special || !G.RECIPE_ORDER.includes(id) || !C.unlocked(s, id)) return false;
    s.daily.special = id;
    return true;
  };

  /** 手上的材料够做几份（不超过 limit）。 */
  function afford(s, id, limit) {
    const r = G.RECIPES[id];
    if (!r || !C.unlocked(s, id)) return 0;
    let n = limit;
    for (const item of Object.keys(r.needs)) n = Math.min(n, Math.floor((s.inv[item] || 0) / r.needs[item]));
    return Math.max(0, n);
  }
  /** 小火慢煮现在最多还能下几份：受材料、灶台等级和队列上限约束。 */
  C.maxCookable = (s, id) => afford(s, id, G.STOVE_QUEUE_MAX - C.pending(s));

  /** 亲手掌勺，一锅最多几份。 */
  C.batch = (s) => G.WOK_BATCH[s.buildings.stove] + (G.has(s, 'ember') ? 2 : 0) + (G.Cards.has(s, 'blaze') ? 3 : 0);
  C.wokMax = (s, id) => afford(s, id, C.batch(s));
  /** 这一锅的判定有多宽松。 */
  C.wokOpts = (s) => ({
    easy: !s.stats.cookedTotal,
    wide: 1 + (G.has(s, 'hands') ? 0.5 : 0) + (G.Cards.has(s, 'steady') ? 0.5 : 0),
  });

  /** 从 k 份里算出几份用的是当天的鲜鱼。 */
  function freshOf(s, id, k) {
    const needs = G.RECIPES[id].needs;
    const fish = Object.keys(needs).filter((it) => G.ITEMS[it].kind === 'fish');
    return Math.min(k, ...fish.map((it) => Math.floor((s.daily.fresh[it] || 0) / needs[it])));
  }
  const addTo = (o, id, n) => { if (n > 0) o[id] = (o[id] || 0) + n; };
  /** 下 k 份料。外地的鱼是自己跑一趟叉来的，用到最后一条说一声，省得回头找不着。 */
  function use(s, id, k) {
    const needs = G.RECIPES[id].needs;
    G.takeItems(s, needs, k);
    for (const sp of Object.keys(needs)) if (G.FISH[sp] && G.FISH[sp].town && !s.inv[sp]) G.bus.emit('fish:gone', { sp, id });
  }

  /**
   * 掌勺出锅：下 n 份料，菜立刻上出餐台。grade 是掌勺的成色（0 糊了点，1 不错，2 完美）。
   * 返回 { n 出了几份菜, extra 白得的份数, grade, craft 手艺涨了多少, taught 厨师是不是刚学会 }；做不了返回 null。
   */
  C.wok = (s, id, n, grade) => {
    const sets = Math.min(n, C.wokMax(s, id)), k = sets * G.serves(id);
    if (k <= 0) return null;
    const fresh = freshOf(s, id, sets) * G.serves(id);
    use(s, id, sets);
    if (G.Cards.use(s, 'divine')) grade = 2;
    const extra = (G.has(s, 'double') && G.chance(0.3) ? 1 : 0) + (G.Craft.extra(s, id) + (G.Cards.has(s, 'more') ? 1 : 0)) * G.serves(id), before = s.stats.cooked[id] || 0;
    addTo(s.dishes, id, k + extra);
    addTo(s.daily.premium, id, fresh);
    s.stats.cookedTotal += k;
    addTo(s.stats.cooked, id, k);
    if (grade === 2) { addTo(s.fine, id, k + extra); s.daily.perfect++; }
    if (grade) G.Glow.add(s, grade === 2 ? 4 : 2);
    const out = { n: k, extra, grade, craft: G.Craft.practice(s, id, grade) };
    G.bus.emit('wok:done', Object.assign({ id }, out));
    out.taught = G.Craft.teach(s, id, before, grade === 2);
    G.Terms.cooked(s, id);
    return out;
  };

  /** 把排队的菜放上空着的灶眼。 */
  function load(s) {
    const def = G.stoveDef(s);
    const st = s.stove;
    // 与菜谱队列同步，旧存档中的订单按普通菜处理。
    if (!st.freshDays) st.freshDays = Array(st.queue.length).fill(0);
    while (st.slots.length < def.slots) st.slots.push(null);
    for (let i = 0; i < def.slots && st.queue.length; i++) {
      if (st.slots[i]) continue;
      const id = st.queue.shift();
      st.slots[i] = { id, freshDay: st.freshDays.shift(), t: 0, dur: G.RECIPES[id].time / (def.speed * (G.has(s, 'ember') ? 1.25 : 1) * (G.Cards.has(s, 'blaze') ? 1.5 : 1)) };
    }
  }

  /** 小火慢煮 n 份料：立即扣材料，空着的灶眼马上上菜，返回实际下单的份数。 */
  C.enqueue = (s, id, n) => {
    const k = Math.min(n, C.maxCookable(s, id));
    if (k <= 0) return 0;
    load(s);
    const fresh = freshOf(s, id, k);
    for (let i = 0; i < k; i++) s.stove.freshDays.push(i < fresh ? s.day : 0);
    use(s, id, k);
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
        const n = G.serves(cur.id);
        st.slots[i] = null;
        addTo(s.dishes, cur.id, n);
        if (cur.freshDay === s.day) addTo(s.daily.premium, cur.id, n);
        const before = s.stats.cooked[cur.id] || 0;
        s.stats.cookedTotal += n;
        addTo(s.stats.cooked, cur.id, n);
        G.bus.emit('dish:cooked', { id: cur.id, n });
        G.Craft.teach(s, cur.id, before);
        G.Terms.cooked(s, cur.id);
      }
    }
    load(s);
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
