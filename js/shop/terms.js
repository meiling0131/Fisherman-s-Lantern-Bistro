// 二十四节气食单：一个节气一道菜，前一天到后一天做得了，料也只有那三天买得到；头一回做出来盖一个戳。不依赖 DOM。
// 菜是 G.RECIPES 里写着 term（第几个节气）的那二十四道。state.terms = { 菜 -> 第几天头一回做出来的 }
(function (G) {
  'use strict';

  const T = (G.Terms = {});
  T.FROM = 2;                      // 从第几天起才有：头一天要学的已经够多了
  T.EVERY = 4;                     // 盖满几个戳得一支签
  T.PRIZE = 'term_screen';         // 二十四个齐了送的家具：二十四节气屏风
  T.MARKUP = 0.5;                  // 当天卖贵几成
  T.NEAR = 0.1;                    // 前后两天贵几成
  // 当天客人有多抢着点（几倍）：一般的菜；一锅出三碗的（平常大锅菜没人抢，见 shop/orders.js，所以要多些）；冬至那碗羊肉汤
  const PULL = 2, POT = 5, BIG = { lamb_soup: 5 };
  const STOCK = [12, 6];           // 每样料一天卖几份：起头，小馆每高一级多几份
  const DAILY = { veg: 1, rice: 1, spice: 1 };      // 货郎天天有的，不用往前头摆
  const DAYS = G.Year.DAYS;

  /** 二十四道，按节气的先后。 */
  T.list = G.RECIPE_ORDER.filter((id) => G.RECIPES[id].term).sort((a, b) => G.RECIPES[a].term - G.RECIPES[b].term);
  /** 第 nth 个节气（1–24）的那道菜。 */
  T.dish = (nth) => T.list[nth - 1];

  const open = (s) => !!s.gate.free || G.Year.nth(s) >= T.FROM;      // 老存档不拦
  /** 离这道菜的节气还有几天：1 明天 | 0 就是今天 | -1 昨天刚过。不在这三天里、不是节气菜，都是 null。 */
  T.off = (s, id) => {
    const nth = G.RECIPES[id].term, of = nth ? G.Year.of(s) : 0;
    if (!of || !open(s)) return null;
    const left = (nth - of + DAYS) % DAYS;
    return left <= 1 ? left : left === DAYS - 1 ? -1 : null;
  };
  /** 今天这个节气的菜；没有返回空串。 */
  T.now = (s) => T.list.find((id) => T.off(s, id) === 0) || '';
  /** 眼下灶上做得了的节气菜：今天的在前，再是明天的、昨天的。 */
  T.near = (s) => [0, 1, -1].map((k) => T.list.find((id) => T.off(s, id) === k)).filter((id) => id && G.RECIPES[id].tier <= G.stoveDef(s).tier);

  // ---------- 当天 ----------

  /** 卖贵几成。赶上鱼宴、又是主题菜，已经卖两倍了，只再加一成。 */
  T.markup = (s, id) => { const off = T.off(s, id); return off === null ? 0 : off === 0 && !G.Feast.hot(s, id) ? T.MARKUP : T.NEAR; };
  /** 客人有多抢着点：几倍。 */
  T.pull = (s, id) => (T.off(s, id) === 0 ? BIG[id] || (G.serves(id) > 1 ? POT : PULL) : 1);

  // ---------- 货郎 ----------

  /** 货郎今天替节气菜摆出来的料，今天要用的在前：只有这三天卖的，还有配着用的面粉、糖、陈醋。 */
  T.goods = (s) => [...new Set([].concat(...T.near(s).map((id) => Object.keys(G.RECIPES[id].needs))))].filter((it) => G.SHOP[it] && !DAILY[it]);
  /** 这样料一天卖几份：做得出那么多份菜的量，一份要两个的就翻倍。 */
  T.limit = (s, item) => (STOCK[0] + STOCK[1] * s.buildings.restaurant) * Math.max(1, ...T.near(s).map((id) => G.RECIPES[id].needs[item] || 0));

  // ---------- 食单 ----------

  T.count = (s) => T.list.filter((id) => s.terms[id]).length;
  /** 做出来一道：头一回就盖戳。每满四个给一支签，全齐了送屏风。 */
  T.cooked = (s, id) => {
    const nth = G.RECIPES[id].term;
    if (!nth || s.terms[id]) return;
    s.terms[id] = s.day;
    const count = T.count(s), lot = count % T.EVERY === 0, full = count === T.list.length;
    G.bus.emit('term:new', { id, nth, count, lot, full });
    if (lot) G.Cards.earn(s, 1, '食单');
    if (full) G.Decor.give(s, T.PRIZE);
  };
  /** 食单上的二十四格：{ id, nth, term 节气名, done 做过没有, day 哪天头一回做的, left 还有几天（0 是今天，不知道是 null）, off }。 */
  T.rows = (s) => {
    const of = G.Year.of(s);
    return T.list.map((id, i) => ({ id, nth: i + 1, term: G.Year.TERMS[i], done: !!s.terms[id], day: s.terms[id] || 0, left: of ? (i + 1 - of + DAYS) % DAYS : null, off: T.off(s, id) }));
  };
  /** 读档时收拾：没有的菜去掉；早先做过的补上戳。 */
  T.clean = (s) => {
    for (const id of Object.keys(s.terms)) if (!T.list.includes(id)) delete s.terms[id];
    for (const id of T.list) if (!s.terms[id] && s.stats.cooked[id] > 0) s.terms[id] = s.day;
  };
})(globalThis.G = globalThis.G || {});
