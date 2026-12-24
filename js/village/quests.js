// 任务：主线一次一个（G.QUESTS）；见识和它并排，好几件一起摆着，做哪件都行（G.ERRANDS）。条件全是对状态的纯函数，见 base/data.js。不依赖 DOM。
(function (G) {
  'use strict';

  const Q = (G.Quests = {});
  const progress = (s, def) => Math.max(0, +def.cur(s) || 0);

  /** 当前任务 { def, index, cur, goal, done }；全部做完返回 null。达成过一次就算完成，之后花掉东西也不会倒退。 */
  Q.current = (s) => {
    const def = G.QUESTS[s.quest.index];
    if (!def) return null;
    const raw = progress(s, def);
    const done = !!s.quest.done || raw >= def.goal;
    return { def, index: s.quest.index, goal: def.goal, cur: done ? def.goal : Math.min(raw, def.goal), done };
  };

  const SITE = {                // 要先盖楼的任务：哪座楼、盖到几级，按先后
    workshop: [['workshop', 1]], rest2: [['restaurant', 2]], stove2: [['stove', 2]], house: [['house1', 1]], storage: [['storage', 1]],
    garden: [['garden', 1]], pier: [['pier', 1]], bream: [['workshop', 2]], rest3: [['restaurant', 3]], tuna: [['pier', 2], ['workshop', 3]], rest6: [['restaurant', 6]],
    wheel: [['wheel', 1]], bazaar: [['bazaar', 1]], road: [['road', 1]], line: [['line', 1]], machines: [['lumber', 1], ['quarry', 1]], inn: [['inn', 1]], dunes: [['road', 2]], ridge: [['road', 3]],
    toss: [['bazaar', 2]], crab: [['bazaar', 3]], suit: [['bazaar', 3]], opera: [['bazaar', 4]], sky: [['bazaar', 5]], dock: [['dock', 1]], bath: [['bath', 1]], trawler: [['trawler', 1]],
  };
  /** 再多住一位要盖哪间民居：先盖新的，不能再多盖了就给最矮的加盖；都到顶了返回空串。 */
  const nextHouse = (s) => G.HOUSE_IDS
    .filter((id) => !G.Building.canUpgrade(s, id).reasons.some((r) => ['max', 'houses', 'restaurant'].includes(r.code)))
    .sort((a, b) => s.buildings[a] - s.buildings[b])[0] || '';
  /** 做这个任务还差哪座楼没盖（没升）到；用不着盖楼、已经盖到了，都返回空串。 */
  function siteOf(s, id) {
    if (id === 'res6' || id === 'village') return nextHouse(s);
    const B = G.Building, todo = (SITE[id] || []).filter(([at, level]) => s.buildings[at] < level).map((q) => q[0]);
    const going = todo.find((at) => B.site(s, at)), next = todo.find((at) => !B.site(s, at));
    return (going && s.sites.length >= B.crews(s) ? going : next || going) || '';      // 有一处正盖着：还有空着的工匠就接着盖下一处，没有就等它
  }
  /** 眼下的任务还差哪座楼。 */
  Q.site = (s) => { const q = Q.now(s); return q ? siteOf(s, q.def.id) : ''; };
  /** 它正盖着：眼下没事可做，等它盖好。 */
  Q.building = (s) => {
    const id = Q.site(s);
    return !!id && (G.HOUSE_IDS.includes(id) ? G.HOUSE_IDS : [id]).some((at) => G.Building.site(s, at));
  };

  // ---------- 见识 ----------

  // s.quest.side：见识的名字 -> 1 做好了还没领 | 2 领过了
  const side = (s) => s.quest.side || (s.quest.side = {});
  /** 列在任务面板里的见识：{ def, goal, cur, done, side: true }，领过的不算。 */
  Q.errands = (s) => G.ERRANDS.filter((e) => side(s)[e.id] !== 2 && (side(s)[e.id] || e.when(s))).map((def) => {
    const raw = progress(s, def), done = !!side(s)[def.id] || raw >= def.goal;
    return { def, goal: def.goal, cur: done ? def.goal : Math.min(raw, def.goal), done, side: true };
  });
  /** 眼下做得了：不缺别的，要盖楼的付得起工钱（木头石头可以现凑）。 */
  function ripe(s, def) {
    if (def.now && !def.now(s)) return false;
    const id = siteOf(s, def.id);
    return !id || G.Building.canUpgrade(s, id).reasons.every((r) => ['going', 'busy', 'wood', 'stone'].includes(r.code));
  }
  const EASED = G.QUESTS.findIndex((q) => q.id === 'rest3');      // 主线到这儿为止是教人上手的，见识不来抢
  /** 屏幕上挂哪一件：做好的先挂出来领；再是自己挑的；上手以后，挂头一件眼下做得了的见识；都没有就是主线。 */
  Q.now = (s) => {
    const main = Q.current(s), list = Q.errands(s);
    if (main && main.done) return main;
    return list.find((e) => e.done) || list.find((e) => e.def.id === s.quest.pin)
      || list.find((e) => e.def.late && ripe(s, e.def))
      || (main && s.quest.index <= EASED ? main : list.find((e) => ripe(s, e.def)) || main || list[0] || null);
  };
  /** 挑一件见识先做；再点一下放下。 */
  Q.pin = (s, id) => { s.quest.pin = s.quest.pin === id ? '' : id; };

  /** 每帧看一眼：刚达成时记下来，并发一次 'quest:done'。 */
  Q.update = (s) => {
    let def = G.QUESTS[s.quest.index];
    while (def && def.wait && !s.quest.done && progress(s, def) < def.goal && def.wait(s)) {      // 日子没到的先放一放，到了日子挪到见识那边再做
      (s.quest.later || (s.quest.later = {}))[def.id] = 1;      // 见 G.ERRANDS 里带 late 的
      def = G.QUESTS[++s.quest.index];
    }
    if (!s.quest.done && def && progress(s, def) >= def.goal) {
      s.quest.done = true;
      G.bus.emit('quest:done', { id: def.id, index: s.quest.index, reward: def.reward });
    }
    for (const e of G.ERRANDS) {
      if (side(s)[e.id] || !e.when(s) || progress(s, e) < e.goal) continue;
      side(s)[e.id] = 1;
      G.bus.emit('quest:done', { id: e.id, index: -1, reward: e.reward });
    }
  };

  /** 领掉手上这一个，进到下一个。返回赏钱，还没做完返回 0。 */
  function take(s) {
    const q = Q.current(s);
    if (!q || !q.done) return 0;
    G.addCoins(s, q.def.reward, false);
    s.quest.index++;
    s.quest.done = false;
    return q.def.reward;
  }
  /** 领奖并进入下一个任务。返回领到的金币；还没完成返回 0。 */
  Q.claim = (s) => {
    const q = Q.current(s), reward = take(s);
    if (!reward) return 0;
    G.bus.emit('quest:claimed', { id: q.def.id, reward, index: q.index, n: 1 });
    Q.update(s);                // 下一个要是早就满足了，马上记上
    return reward;
  };
  /** 领一件见识的赏钱；没做好、领过了返回 0。 */
  function takeSide(s, id) {
    const e = Q.errands(s).find((q) => q.def.id === id);
    if (!e || !e.done) return 0;
    side(s)[id] = 2;
    if (s.quest.pin === id) s.quest.pin = '';
    G.addCoins(s, e.def.reward, false);
    return e.def.reward;
  }
  Q.claimSide = (s, id) => {
    const reward = takeSide(s, id);
    if (reward) G.bus.emit('quest:claimed', { id, reward, index: -1, n: 1 });
    return reward;
  };
  /** 做完的一次全领，主线和见识都算。返回 { n 几个, coins 一共多少 }。 */
  Q.claimAll = (s) => {
    const q = Q.now(s), sum = { n: 0, coins: 0 }, add = (r) => { if (r) { sum.n++; sum.coins += r; } return r; };
    while (add(take(s))) { /* 接连好几个都做完了 */ }
    for (const e of Q.errands(s)) if (e.done) add(takeSide(s, e.def.id));
    if (sum.n) G.bus.emit('quest:claimed', { id: q.def.id, reward: sum.coins, index: q.index == null ? -1 : q.index, n: sum.n });
    return sum;
  };
})(globalThis.G = globalThis.G || {});
