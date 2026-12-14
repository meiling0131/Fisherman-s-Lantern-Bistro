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
