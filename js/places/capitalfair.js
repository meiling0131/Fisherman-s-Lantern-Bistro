// 京城的擂台「厨艺大会」，不依赖 DOM。三位各打十分：菜硬不硬（价钱）、火候（成色和手艺）、对不对题。
// 存在 towns.capital.bag：fair 哪天比的，turns 几回，topic 第几题，top 最好名次，wins 赢过闷师傅几回，plaque 有匾
(function (G) {
  'use strict';

  const A = (G.Arena = {}), EVERY = 6, FULL = 10;
  const bag = (s) => s.towns.capital.bag;
  const kind = (k) => (id) => Object.keys(G.RECIPES[id].needs).some((it) => G.ITEMS[it].kind === k), any = (...list) => (id) => list.some((it) => G.RECIPES[id].needs[it]);
  const tastes = (axis, n) => (id) => G.Flavor.base(id)[axis] >= n;

  /** 题目，一个一个轮：is 对题，near 沾边。 */
  A.THEMES = [
    { id: 'fish', name: '鱼', is: kind('fish'), near: () => false },
    { id: 'bean', name: '豆', is: any('tofu', 'bean'), near: any('soy', 'capitalpaste') },
    { id: 'aroma', name: '香', is: tastes('aroma', 2), near: tastes('aroma', 1) },
    { id: 'grain', name: '米面', is: any('rice', 'flour'), near: any('corn', 'potato', 'taro') },
    { id: 'hot', name: '辣', is: tastes('hot', 1), near: tastes('aroma', 2) },
    { id: 'green', name: '青菜', is: any('veg', 'napa', 'chive', 'cress', 'cuke'), near: any('mushroom', 'toon', 'bamboo', 'radish') },
    { id: 'sour', name: '酸', is: tastes('sour', 1), near: any('vinegar', 'tomato', 'wine') },
    { id: 'salt', name: '咸', is: tastes('salt', 2), near: tastes('salt', 1) },
    { id: 'sweet', name: '甜', is: (id) => tastes('sweet', 2)(id) || any('sugar', 'pumpkin', 'corn', 'raisin')(id), near: tastes('sweet', 1) },
  ];
  const fit = (t, id) => (t.is(id) ? FULL : t.near(id) ? 6 : 2);
  const mine = (s) => G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id));

  A.wait = (s) => (bag(s).fair ? Math.max(0, bag(s).fair + EVERY - s.day) : 0);
  /** 这一回的题目；她一道对题的都不会，就往下挪。稀罕的鱼做的不算会：那条鱼不是想要就有。 */
  A.theme = (s) => {
    const n = A.THEMES.length, from = bag(s).topic || 0, can = mine(s).filter((id) => !G.Events.only(id));
    for (let k = 0; k < n; k++) { const t = A.THEMES[(from + k) % n]; if (can.some(t.is)) return t; }
    return A.THEMES[0];
  };
  /** 两百九的菜满分。 */
  const dear = (id) => G.clamp(Math.round(G.RECIPES[id].price / 29), 1, FULL);
  const fire = (s, id, grade) => Math.min(FULL, [4, 7, 9][grade] + (G.Craft.level(s, id) >= 2 ? 1 : 0));
  /** [硬不硬, 火候, 对题]。 */
  A.marks = (s, id, grade) => [dear(id), fire(s, id, grade), fit(A.theme(s), id)];
  const lack = (s, id) => { const { needs } = G.RECIPES[id]; return Object.keys(needs).find((it) => G.Town.have(s, it) < needs[it]) || ''; };
  /** 有一道料齐的，才催。 */
  A.ready = (s) => mine(s).some((id) => !lack(s, id));
  /** 会做的菜，lack 是缺哪样料；料齐的、分高的在前。 */
  A.dishes = (s) => {
    const t = A.theme(s);
    return mine(s).map((id) => ({ id, dear: dear(id), fit: fit(t, id), lack: lack(s, id) }))
      .sort((a, b) => !!a.lack - !!b.lack || b.dear + b.fit - a.dear - a.fit);
  };
  /** 下料。 */
  A.cook = (s, id) => {
    const { needs } = G.RECIPES[id];
    if (A.wait(s) || !mine(s).includes(id) || lack(s, id)) return false;
    for (const it of Object.keys(needs)) G.Town.hand(s, it, needs[it]);
    return true;
  };

  const MO = [[7, 7, 7], [7, 8, 7], [8, 8, 8], [8, 9, 9], [9, 9, 10]];      // 输一回，长几分
  const rivals = (s) => { const r = (k) => G.hash2(s.day * 3 + k, 53); return [['long', [10, 3 + Math.floor(r(1) * 3), r(2) < 0.5 ? 2 : 6]], ['liu', [6, 6, 6]], ['mo', MO[Math.min(bag(s).wins || 0, MO.length - 1)]]]; };
  const PRIZE = [{ coins: 260 }, { coins: 160 }, { coins: 110 }, { coins: 70 }], EXTRA = [{ pepper: 3 }, { capitalsesame: 4 }, { duck: 2 }, { capitalpaste: 4 }];
  /** 排名次、发彩头；同分她在前，rank 0 是头名。 */
  A.judge = (s, id, grade, at) => {
    const b = bag(s), rows = [['me', A.marks(s, id, grade)], ...rivals(s)].map(([who, marks]) => ({ who, marks, sum: G.sum(marks) })).sort((x, y) => y.sum - x.sum);
    const rank = rows.findIndex((q) => q.who === 'me'), won = rank < rows.findIndex((q) => q.who === 'mo'), plaque = !rank && !b.plaque;
    b.top = Math.min(b.top || 9, rank + 1);
    if (won) b.wins = (b.wins || 0) + 1;
    if (plaque) b.plaque = 1;
    const got = G.Outing.earn(s, rank ? PRIZE[rank] : Object.assign({}, PRIZE[0], EXTRA[(b.turns || 0) % EXTRA.length]), at);
    b.topic = A.THEMES.indexOf(A.theme(s)) + 1; b.fair = s.day; b.turns = (b.turns || 0) + 1;
    G.Craft.practice(s, id, grade);
    return { id, grade, rows, rank, got, plaque };
  };
})(globalThis.G = globalThis.G || {});
