// 试菜：挑两三样食材下锅，配对了就学会一道隐藏菜。不依赖 DOM。
// state.known 记学会的菜，state.tried 记试过的组合。
(function (G) {
  'use strict';

  const L = (G.Lab = {});
  L.FROM_DAY = 2;
  L.MAX = 3;                 // 一次最多放几样

  L.ids = G.RECIPE_ORDER.filter((id) => G.RECIPES[id].hidden);
  L.open = (s) => s.day >= L.FROM_DAY;
  /** 手上能拿来试的：节气的料不算，没有哪道隐藏菜用得上，摆出来白白多出许多配不成的。 */
  L.items = (s) => Object.keys(G.ITEMS).filter((it) => s.inv[it] > 0 && !G.ITEMS[it].term);
  /** 还有几道没试出来。 */
  L.left = (s) => L.ids.filter((id) => !s.known[id]).length;

  L.key = (items) => items.slice().sort().join('+');
  L.tried = (s, items) => !!s.tried[L.key(items)];

  const BOOK = {};           // 食材组合 -> 菜
  for (const id of G.RECIPE_ORDER) BOOK[L.key(Object.keys(G.RECIPES[id].needs))] = id;

  /** 这道菜的用料。没学会时只露出主料，其余是 null。 */
  L.clue = (s, id) => Object.keys(G.RECIPES[id].needs).map((it, i) => (i === 0 || s.known[id] ? it : null));

  /** 配错了，离哪道没学会的菜近一点。 */
  function hintFor(s, items) {
    const sets = L.ids.filter((id) => !s.known[id]).map((id) => Object.keys(G.RECIPES[id].needs));
    if (sets.some((n) => n.length > items.length && items.every((it) => n.includes(it)))) return { hint: 'less', text: '有点意思，好像还差一样' };
    if (sets.some((n) => n.length < items.length && n.every((it) => items.includes(it)))) return { hint: 'more', text: '味道打架了，像是多了一样' };
    const fish = items.find((it) => G.ITEMS[it].kind === 'fish' && sets.some((n) => n.includes(it)));
    if (fish) return { hint: 'swap', text: `${G.ITEMS[fish].name}有戏，换个搭档试试` };
    return { hint: 'none', text: '这几样凑不到一块去' };
  }

  /**
   * 试一次：各用掉 1 份，当场得一份成品。
   * 返回 { ok 配没配对, id 得到的菜, fresh 是不是新学会的, hint, text }；
   * 样数不对、手上没有、或者这个组合试过了，返回 null，什么都不动。
   */
  L.test = (s, items) => {
    if (!L.open(s) || items.length < 2 || items.length > L.MAX || new Set(items).size !== items.length) return null;
    if (items.some((it) => !(s.inv[it] > 0)) || L.tried(s, items)) return null;
    G.takeItems(s, Object.fromEntries(items.map((it) => [it, 1])));
    s.tried[L.key(items)] = 1;
    const id = BOOK[L.key(items)] || 'hodgepodge';
    s.dishes[id] = (s.dishes[id] || 0) + 1;
    if (id === 'hodgepodge') return Object.assign({ ok: false, id, fresh: false }, hintFor(s, items));
    const r = G.RECIPES[id];
    const fresh = !!(r.hidden || r.fest || r.town) && !s.known[id];
    if (fresh) { s.known[id] = 1; G.bus.emit('recipe:found', { id }); }
    const later = r.tier > G.stoveDef(s).tier ? `，灶台 ${r.tier} 级就能做` : (r.season || r.fest || r.term) && !G.Year.timely(s, id) ? '，到了时候就能做' : '';
    return { ok: true, id, fresh, hint: '', text: fresh ? `学会了「${r.name}」${later}` : `这不就是${r.name}嘛${later}` };
  };
})(globalThis.G = globalThis.G || {});
