// 任务：一条线，一次一个。条件全是对状态的纯函数（见 data.js 的 G.QUESTS）。不依赖 DOM。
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
  };
  /** 再多住一位要盖哪间民居：先盖新的，不能再多盖了就给最矮的加盖；都到顶了返回空串。 */
  const nextHouse = (s) => G.HOUSE_IDS
    .filter((id) => !G.Building.canUpgrade(s, id).reasons.some((r) => ['max', 'houses', 'restaurant'].includes(r.code)))
    .sort((a, b) => s.buildings[a] - s.buildings[b])[0] || '';
  /** 眼下的任务还差哪座楼没盖（没升）到；用不着盖楼、已经盖到了，都返回空串。 */
  Q.site = (s) => {
    const def = G.QUESTS[s.quest.index];
    if (def && def.id === 'res6') return nextHouse(s);
    const step = ((def && SITE[def.id]) || []).find(([id, level]) => s.buildings[id] < level);
    return step ? step[0] : '';
  };
  /** 它正盖着：眼下没事可做，等它盖好。 */
  Q.building = (s) => {
    const id = Q.site(s), at = s.construction && s.construction.id;
    return !!id && !!at && (G.HOUSE_IDS.includes(id) ? G.HOUSE_IDS.includes(at) : at === id);
  };

  /** 每帧看一眼：刚达成时记下来，并发一次 'quest:done'。 */
  Q.update = (s) => {
    if (s.quest.done) return;
    const def = G.QUESTS[s.quest.index];
    if (!def || progress(s, def) < def.goal) return;
    s.quest.done = true;
    G.bus.emit('quest:done', { id: def.id, index: s.quest.index, reward: def.reward });
  };

  /** 领奖并进入下一个任务。返回领到的金币；还没完成返回 0。 */
  Q.claim = (s) => {
    const q = Q.current(s);
    if (!q || !q.done) return 0;
    G.addCoins(s, q.def.reward, false);
    s.quest.index++;
    s.quest.done = false;
    G.bus.emit('quest:claimed', { id: q.def.id, reward: q.def.reward, index: q.index });
    Q.update(s);                // 下一个要是早就满足了，马上记上
    return q.def.reward;
  };
})(globalThis.G = globalThis.G || {});
