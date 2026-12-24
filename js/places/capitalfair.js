// 京城的擂台「厨艺大会」：隔六天一回，头一回去就赶上。出题、从会做的菜里挑一道、当场掌勺、三位街坊各打十分、排名次、发彩头。只管规则，不依赖 DOM；热闹在 ui/capital.js。
// 三位街坊各看各的：纪先生看菜硬不硬（价钱），崔大爷看火候（掌勺的成色和手艺），老秦看对不对题。三样都在挑菜的时候写给她看，只有火候要看这一锅。
// 三个对手各有脾气：龙大厨只讲排场，盘子一定大，题一向看不清；小六次次压线，三个六，不多不少；闷师傅从不说话，她赢他几回，他下回就长几分。
// 存档在 towns.capital.bag：fair 最近一回是哪天，turns 办过几回，topic 出到第几个题目，top 最好的名次（1 是头名，0 没比过），wins 赢过闷师傅几回，plaque 有没有匾
(function (G) {
  'use strict';

  const A = (G.Arena = {}), EVERY = 6, FULL = 10;
  const bag = (s) => s.towns.capital.bag;
  const kind = (k) => (id) => Object.keys(G.RECIPES[id].needs).some((it) => G.ITEMS[it].kind === k), any = (...list) => (id) => list.some((it) => G.RECIPES[id].needs[it]);
  const tastes = (axis, n) => (id) => G.Flavor.base(id)[axis] >= n;

  /** 题目：name 牌子上写什么，is 对题的，near 沾边的。头一回总是「鱼」，往后一个一个轮。 */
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

  /** 还有几天开锣；今天就有是 0。 */
  A.wait = (s) => (bag(s).fair ? Math.max(0, bag(s).fair + EVERY - s.day) : 0);
  /** 这一回的题目：没比之前不换，比过了轮到下一个；她一道对题的都不会，就再往下挪。 */
  A.theme = (s) => {
    const n = A.THEMES.length, from = bag(s).topic || 0, can = mine(s);
    for (let k = 0; k < n; k++) { const t = A.THEMES[(from + k) % n]; if (can.some(t.is)) return t; }
    return A.THEMES[0];
  };
  /** 硬不硬：两百九的菜满分，便宜的也有一分。 */
  const dear = (id) => G.clamp(Math.round(G.RECIPES[id].price / 29), 1, FULL);
  const fire = (s, id, grade) => Math.min(FULL, [4, 7, 9][grade] + (G.Craft.level(s, id) >= 2 ? 1 : 0));
  /** 三位各打几分：[硬不硬, 火候, 对题]。 */
  A.marks = (s, id, grade) => [dear(id), fire(s, id, grade), fit(A.theme(s), id)];
  /** 拿得出手的菜：[{ id, dear, fit, lack 缺哪一样料 }]，料齐的、分高的在前。 */
  A.dishes = (s) => {
    const t = A.theme(s), needs = (id) => G.RECIPES[id].needs;
    return mine(s).map((id) => ({ id, dear: dear(id), fit: fit(t, id), lack: Object.keys(needs(id)).find((it) => G.Town.have(s, it) < needs(id)[it]) || '' }))
      .sort((a, b) => !!a.lack - !!b.lack || b.dear + b.fit - a.dear - a.fit);
  };
  /** 下料。料不够、今天没擂台返回 false。 */
  A.cook = (s, id) => {
    const { needs } = G.RECIPES[id], all = Object.keys(needs);
    if (A.wait(s) || !mine(s).includes(id) || all.some((it) => G.Town.have(s, it) < needs[it])) return false;
    for (const it of all) G.Town.hand(s, it, needs[it]);
    return true;
  };

  const MO = [[7, 7, 7], [7, 8, 7], [8, 8, 8], [8, 9, 9], [9, 9, 10]];      // 闷师傅：输过她几回，一回比一回好
  const rivals = (s) => { const r = (k) => G.hash2(s.day * 3 + k, 53); return [['long', [10, 3 + Math.floor(r(1) * 3), r(2) < 0.5 ? 2 : 6]], ['liu', [6, 6, 6]], ['mo', MO[Math.min(bag(s).wins || 0, MO.length - 1)]]]; };
  const PRIZE = [{ coins: 260 }, { coins: 160 }, { coins: 110 }, { coins: 70 }], EXTRA = [{ pepper: 3 }, { capitalsesame: 4 }, { duck: 2 }, { capitalpaste: 4 }];
  /** 比完了：排名次、发彩头、记下来。同分算她在前。返回 { rows: [{ who 'me' 是她, marks, sum }], rank 0 是头名, got, plaque 是不是刚得了匾 }。 */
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
