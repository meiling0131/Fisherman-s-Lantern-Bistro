// 时令料：地上每天长几处，走过去就捡起来。桂花落在树下，冬笋在树边冒头，艾草长在草地里，荷叶漂在河岸的浅水上。不依赖 DOM。
// 长在哪儿按日子算，同一天不变；捡过的记在 state.daily.picked = { 第几个候选格: 1 }
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const F = (G.Forage = {});
  F.FROM = 3;                  // 头两天先不长：刚开店的人够忙了
  F.COUNT = 6;                 // 一天长几处
  F.EACH = 2;                  // 一处捡几份
  const ITEMS = { autumn: 'osmanthus', winter: 'bamboo', spring: 'mugwort', summer: 'leaf' };
  const WHERE = { osmanthus: 'tree', bamboo: 'tree', mugwort: 'grass', leaf: 'water' };      // 长在哪种地方，见 map.wild
  const NEAR = 14;             // 走到这么近就捡起来（像素）
  const APART = 5;             // 两处至少隔几格；实在排不下才挨近些

  /** 眼下长什么；故事没开始、头两天是空串。 */
  F.item = (s) => (s.day >= F.FROM && ITEMS[G.Year.season(s)]) || '';
  const many = (s) => { const f = G.Year.fest(s); return F.COUNT * (f && f.wild ? 2 : 1); };

  /** 从候选 [{ i, x, y, k 先后 }] 里挑 n 处，先挑隔开 apart 格的，排不下再挨近些。 */
  F.spread = (all, n, apart) => {
    const list = [];
    all.sort((a, b) => a.k - b.k);
    for (let gap = apart; gap > 1 && list.length < n; gap--) {
      for (const p of all) {
        if (list.length >= n) break;
        if (list.every((q) => Math.abs(p.x - q.x) + Math.abs(p.y - q.y) >= gap)) list.push({ i: p.i, x: p.x, y: p.y });
      }
    }
    return list;
  };

  let memo = { key: '', map: null, list: [] };
  /** 今天长出来的每一处（捡过的也算）：[{ i 第几个候选格, x, y }]。 */
  function grown(s) {
    const item = F.item(s);
    if (!item || !G.map || !G.map.wild) return [];
    const n = many(s), key = `${s.day}:${item}:${n}:${G.Farm.open(s)}`;
    if (memo.key === key && memo.map === G.map) return memo.list;
    const all = G.map.wild[WHERE[item]].map((p, i) => ({ i, x: p.x, y: p.y, k: G.hash2(p.x * 31 + s.day * 7, p.y * 17 + s.day * 101) }))
      .filter((p) => !G.Farm.open(s) || G.Farm.index(p.x, p.y) < 0);      // 自己的地里不长野的
    memo = { key, map: G.map, list: F.spread(all, n, APART) };
    return memo.list;
  }

  /** 地上还有哪几处没捡。 */
  F.spots = (s) => grown(s).filter((p) => !s.daily.picked[p.i]);
  /** 离像素点 (x, y) 最近的一处；没有返回 null。 */
  F.nearest = (s, x, y) => {
    let best = null, bestD = Infinity;
    for (const p of F.spots(s)) {
      const d = G.dist(x, y, p.x * TILE + 8, p.y * TILE + 8);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  };
  /** 用得上这样料的时令菜。 */
  F.dishes = (item) => G.RECIPE_ORDER.filter((id) => G.RECIPES[id].season && G.RECIPES[id].needs[item]);

  F.update = (s) => {
    if (!F.item(s)) return;
    const p = G.player, spot = F.nearest(s, p.x, p.y);
    if (!spot || G.dist(p.x, p.y, spot.x * TILE + 8, spot.y * TILE + 8) > NEAR) return;
    const item = F.item(s), n = G.addItem(s, item, F.EACH);
    s.daily.picked[spot.i] = 1;
    G.Auto.log(s, 'wild', n);
    G.bus.emit('forage:pick', { item, n, x: spot.x * TILE + 8, y: spot.y * TILE + 8 });
    if (s.flags.forage[item]) return;
    s.flags.forage[item] = 1;
    G.bus.emit('forage:first', { item, dishes: F.dishes(item) });
  };
})(globalThis.G = globalThis.G || {});
