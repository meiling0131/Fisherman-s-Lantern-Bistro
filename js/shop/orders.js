// 点单：客人点什么，店里做什么。只管规则，谁坐哪桌、付多少钱在 shop/restaurant.js。不依赖 DOM。
// 客人身上：want 点的菜，hint 只说了个大概（HINTS 的 id），order 已经归他的那份菜，stage 做到哪一步：
//   ready 台上等着端 | cooking 灶上锅里正做着 | todo 料够，还没人做 | lack 料被别的菜用掉了
// state.menu = { off: { 撤下的菜: 1 } }
(function (G) {
  'use strict';

  const O = (G.Orders = {});
  const PLAIN = 0.25;          // 大锅菜不抢风头：被点到的机会打几折
  const LIKE = 3;              // 熟客有多偏爱自己爱吃的

  /** 随口点时说的话。鱼虾看用料，soup 看是不是带汤的。 */
  O.HINTS = {
    crucian: '有鲫鱼就行', shrimp: '有虾就行', clam: '想吃蛤蜊', crab: '有螃蟹就行', carp: '来条鲤鱼', sardine: '有沙丁鱼就行',
    bass: '来条鲈鱼', bream: '来条鲷鱼', squid: '想吃鱿鱼', catfish: '来条鲶鱼', lobster: '有龙虾吗',
    spice: '来个辣的', rice: '要带饭的', veg: '要带青菜的', soup: '来碗热汤',
  };
  O.match = (hint, id) => (hint === 'soup' ? G.RECIPES[id].style === 'stew' : !!G.RECIPES[id].needs[hint]);
  /** 只说了个大概的客人、今天爱点一类的，这道配不配得上。稀罕的鱼做的要点名才上，不算在里头。 */
  O.suits = (hint, id) => O.match(hint, id) && !G.Events.only(id);

  // ---------- 菜单 ----------

  /** 这道菜在不在菜单上：会做，而且没撤下。 */
  O.on = (s, id) => G.Cooking.unlocked(s, id) && !s.menu.off[id];
  O.menu = (s) => G.RECIPE_ORDER.filter((id) => O.on(s, id));
  /** 上架、撤下。不会做的上不了，最后一道撤不下来：改不了返回 false。 */
  O.toggle = (s, id) => {
    if (!G.Cooking.unlocked(s, id)) return false;
    if (s.menu.off[id]) delete s.menu.off[id];
    else if (O.menu(s).length > 1) s.menu.off[id] = 1;
    else return false;
    G.bus.emit('menu:changed', { id, on: !s.menu.off[id] });
    return true;
  };

  // ---------- 派单 ----------

  /** 这些料够做几份料的菜。 */
  function sets(inv, id) {
    const needs = G.RECIPES[id].needs;
    let n = Infinity;
    for (const it of Object.keys(needs)) n = Math.min(n, Math.floor((inv[it] || 0) / needs[it]));
    return n;
  }
  /** 手上的料，扣掉给订桌留的。 */
  function stock(s) {
    const inv = Object.assign({}, s.inv), keep = G.Booking.reserve(s);
    for (const it of Object.keys(keep)) inv[it] = Math.max(0, (inv[it] || 0) - keep[it]);
    return inv;
  }
  /** 贵的排前面。每一步都要用，价钱只算一遍。 */
  function dear(s, ids) {
    const price = {};
    for (const id of ids) price[id] = G.menuPrice(s, id);
    return ids.sort((a, b) => price[b] - price[a]);
  }
  const add = (o, id, n) => { if (n) o[id] = (o[id] || 0) + n; };
  const KEEP = 6;              // 灶上那份已经算给他了，别人要急过他这么多秒才让出来：省得两桌来回换
  const hurry = (c) => c.patience - (c.stage === 'cooking' ? KEEP : 0);
  /** 哪些菜这会儿没人会做：只有厨师在，他又没学过的。 */
  const beyond = (s) => (G.Hours.left(s) ? (id) => !G.Craft.taught(s, id) : () => false);
  /** 点了菜、菜还没归他的客人，最急的在前。 */
  O.hungry = () => G.customers.filter((c) => c.state === 'wait' && !c.order && (c.want || c.hint)).sort((a, b) => hurry(a) - hurry(b));

  /**
   * 给每位等菜的客人找好着落：先看台上，再看灶上锅里，再看手上的料。最急的先挑。
   * 返回 { at: Map(客人 -> { stage, id }), have 台上没主的, coming 灶上没主的, extra 照单做也会多出来的, inv 没被点走的料, chef 有没有厨师, beyond(菜) 这会儿没人会做 }。
   * skip(c) 为真的客人当他不在。
   */
  O.plan = (s, skip) => {
    const p = { at: new Map(), have: Object.assign({}, s.dishes), coming: {}, extra: {}, inv: stock(s), chef: G.Residents.count(s, 'chef') > 0, beyond: beyond(s) };
    for (const id of s.stove.queue) add(p.coming, id, G.serves(id));
    for (const slot of s.stove.slots) if (slot) add(p.coming, slot.id, G.serves(slot.id));
    add(p.coming, G.Pot.DISH, s.pot.n);
    for (const c of O.hungry()) if (!skip || !skip(c)) p.at.set(c, place(s, p, c));
    return p;
  };
  function place(s, p, c) {
    if (c.home && !G.Tale.night.cooked) return { stage: 'todo', id: c.want };          // 阿舟那碗要亲手现做，现成的不算
    const ids = c.want ? [c.want] : dear(s, G.DISH_ORDER.filter((id) => O.suits(c.hint, id)));
    for (const [pile, stage] of [[p.have, 'ready'], [p.coming, 'cooking'], [p.extra, 'todo']]) {
      const id = ids.find((q) => pile[q] > 0);
      if (id) { pile[id]--; return { stage, id }; }
    }
    const can = ids.filter((q) => (c.want || O.on(s, q)) && sets(p.inv, q) > 0 && (c.party || !p.beyond(q)));      // 约好的那桌等老板娘回来
    const id = (p.chef && !c.want && can.find((q) => G.Craft.taught(s, q))) || can[0];                              // 随口点的，厨师会哪样就算哪样
    if (!id) return { stage: 'lack', id: c.want };
    const needs = G.RECIPES[id].needs;
    for (const it of Object.keys(needs)) p.inv[it] -= needs[it];
    add(p.extra, id, G.serves(id) - 1);
    return { stage: 'todo', id };
  }

  /** 台上有没有给他的菜：点了哪道就看哪道，随口点的挑最贵的。没有返回空串。 */
  O.ready = (s, c) => {
    if (c.home && !G.Tale.night.cooked) return '';
    if (c.want) return s.dishes[c.want] > 0 ? c.want : '';
    return dear(s, G.DISH_ORDER.filter((id) => s.dishes[id] > 0 && O.suits(c.hint, id)))[0] || '';
  };

  /** 现在点得到的菜：有没着落的现货，或者有人会做、没被点走的料也够。 */
  O.list = (s, plan) => {
    const p = plan || O.plan(s), cook = G.Hours.canCook(s);
    return G.DISH_ORDER.filter((id) => p.have[id] > 0 || p.coming[id] > 0 || p.extra[id] > 0 || (cook && O.on(s, id) && !p.beyond(id) && sets(p.inv, id) > 0));
  };

  /**
   * 客人挑一道：从现在点得到的里选，不看有没有现货。返回 { want, hint }；没得点返回 null。
   * c 上看这几样：ask 指定要哪道，mood，guest，loose 只说个大概。
   */
  O.choose = (s, c) => {
    if (c.party) return { want: c.ask, hint: '' };               // 约好的，料也给他们留着
    const p = O.plan(s), ids = O.list(s, p);
    if (!ids.length) return null;
    if (ids.includes(c.ask)) return { want: c.ask, hint: '' };
    if (c.loose) {
      const hints = Object.keys(O.HINTS).filter((h) => ids.filter((id) => O.suits(h, id)).length > 1);
      if (hints.length) return { want: '', hint: G.pick(hints) };
    }
    const made = ids.filter((id) => p.have[id] > 0);
    let pool = ids;
    if (c.mood === 'rush' || G.Glow.active()) pool = made;                         // 等不及的：有现成的就要现成的
    else if (c.mood === 'critic') {                                                // 美食家：要么完美的，要么现做
      const fine = made.filter((id) => s.fine[id] > 0);
      pool = fine.length ? fine : ids.filter((id) => !made.includes(id));
    } else if (!s.stats.served) pool = ids.filter((id) => G.serves(id) === 1);     // 开店头一单，别从一锅汤开始
    if (!pool.length) pool = ids;
    return {
      want: G.weightedPick(pool, (id) => {
        const recipe = G.RECIPES[id];
        return Math.sqrt(G.basePrice(s, id)) * (G.serves(id) > 1 ? PLAIN : 1) * (s.daily.special === id ? 2 : 1) * (1 - G.stale(s, id))
          * (G.Feast.hot(s, id) || G.Year.liked(s, id) ? G.Feast.LIKE : 1) * (c.guest && c.guest.likes(recipe) ? LIKE : 1)
          * Math.max(G.Crowd.likes(s, id) ? G.Crowd.LIKE : 1, G.Terms.pull(s, id))         // 今天爱点的、节气当天抢着点的：取大的那边，不叠上去
          * (c.town ? 1 + G.Flavor.stars(s, c.town, id) : 1);                          // 外地客人：越合口味越想点
      }),
      hint: '',
    };
  };

  // ---------- 单子 ----------

  /**
   * 顶上那排单子：同一道菜并成一张，先来的在前。正有人端过去的不算。
   * 每张 { key, id, hint, n 几桌, stage, left 最急那位还剩几成耐心, special 有慕名来的, party 有订了桌的, own 请了厨师、可他还不会做, list }。
   */
  O.tickets = (s) => {
    const { at, chef } = O.plan(s), groups = new Map();
    for (const c of G.customers) {
      if (c.state !== 'wait' || c.server || !(c.order || c.want || c.hint)) continue;
      const id = c.order || c.want, key = id || '?' + c.hint;
      if (!groups.has(key)) groups.set(key, { key, id, hint: id ? '' : c.hint, n: 0, stage: '', left: 1, special: false, party: false, own: false, list: [], stages: {} });
      const t = groups.get(key);
      t.n++;
      t.list.push(c);
      t.left = Math.min(t.left, Math.max(0, c.patience / c.patienceMax));
      t.special = t.special || c.special;
      t.party = t.party || c.party;
      const a = c.order ? { stage: 'ready' } : at.get(c);
      t.own = t.own || (chef && a.stage === 'todo' && !G.Craft.taught(s, a.id));
      t.stages[a.stage] = 1;
    }
    for (const t of groups.values()) t.stage = ['ready', 'todo', 'cooking', 'lack'].find((x) => t.stages[x]);
    return [...groups.values()];
  };

  /** 下一张该做的单：最急的、料够、还没人做的。{ id 做哪道, hint, customer }；没有返回 null。ok(菜) 挑哪些菜，不写就是都行。 */
  O.next = (s, ok) => {
    for (const [c, a] of O.plan(s).at) if (a.stage === 'todo' && (!ok || ok(a.id))) return { id: a.id, hint: c.want ? '' : c.hint, customer: c };
    return null;
  };

  /**
   * 掌勺下几份料：{ asked 几桌等着, n 建议下几份, max 最多几份 }。
   * 有人点：点了几份做几份，不到半锅凑半锅；没人点：有多少做多少。多出来的都不动别人点了的料。
   */
  O.batch = (s, id) => {
    const max = G.Cooking.wokMax(s, id), k = G.serves(id);
    const wants = (c) => c.want === id || (!c.want && O.suits(c.hint, id));
    let asked = 0;
    for (const [c, a] of O.plan(s).at) if (wants(c) && (a.stage === 'todo' || a.stage === 'lack')) asked++;
    const room = max ? sets(O.plan(s, wants).inv, id) : 0;
    const n = asked ? Math.max(Math.ceil(asked / k), Math.min(Math.ceil(G.Cooking.batch(s) / 2 / k), room)) : Math.max(1, room);
    return { asked, n: Math.min(max, n), max };
  };

  /** 大约还够招待几份：现成的、灶上锅里的，加上手上的料（贵的先算，大锅菜垫底）。 */
  O.meals = (s) => {
    const inv = stock(s), no = beyond(s);
    let n = G.sum(s.dishes) + G.Cooking.making(s) + s.pot.n;
    for (const id of dear(s, O.menu(s).filter((q) => sets(inv, q) && !no(q))).sort((a, b) => G.serves(a) - G.serves(b))) {      // 料不够的先筛掉：每一步都要算，别白问价钱
      const k = sets(inv, id), needs = G.RECIPES[id].needs;
      n += k * G.serves(id);
      for (const it of Object.keys(needs)) if (k) inv[it] -= k * needs[it];
    }
    return n;
  };
  /** 还能再接几位：扣掉等着菜的，还有坐下没点的、排着队的（订桌的另外留了料，点了菜才算进来）。 */
  O.room = (s) => Math.max(0, O.meals(s) - G.customers.filter((c) => (c.state === 'wait' ? !c.order : !c.party && c.state !== 'eat' && c.state !== 'leave')).length);
})(globalThis.G = globalThis.G || {});
