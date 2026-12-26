// 货船：第 2 天起每天上午沿小河撑来，收三箱货，拿木头、石头和金币换。只收鱼，不收菜；错过不罚。不依赖 DOM。
// state.daily.boat = { list 三箱, swaps 今天还能换几次, gone 开走了没有 }，state.boat = { loads 满载过几次 }
// 一箱是 { kind, coins, done }，另外：
//   fish 要 n 条 sp（needs 是同一件事的材料写法），多给 wood 或 stone
//   mix  任意四样鱼各 1 条 ｜ big 今天抓到过 cm 厘米以上的鱼，看一眼就行，不收走
(function (G) {
  'use strict';

  const B = (G.Boat = {});
  B.DAY = 2;                       // 从第几天起有船
  B.FROM = 8; B.TO = 17;           // 几点来、几点走
  B.KINDS = 4;                     // 「四样鱼」
  B.EVERY = 3;                     // 每满载几次送一次锦囊
  const PAY = 1.2;                 // 鱼价比自己做成最便宜的菜多两成
  const TREAT = 0.08;              // 彩头箱、满载各给当天收入目标的几成
  const FULL = 0.05;
  // 下标是渔具的档：要的都是手上抓得住、白天抓得到的
  const POOL = [
    ['crucian', 'shrimp', 'clam', 'crab'],
    ['crucian', 'shrimp', 'clam', 'crab', 'carp', 'sardine'],
    ['shrimp', 'crab', 'carp', 'sardine', 'bass', 'bream'],
    ['crab', 'carp', 'sardine', 'bass', 'bream'],
  ];
  const COUNT = { crucian: 5, shrimp: 5, clam: 4, crab: 3, carp: 3, sardine: 4, bass: 2, bream: 2 };
  const BIG = [20, 50, 60, 80];    // 多大才算够大（厘米），下标是渔具的档：平常的鱼到不了，鱼汛最后那条一定够
  B.size = (s) => BIG[G.tool(s).tier];

  const level = (s) => s.buildings.restaurant;
  const goal = (s, rate) => Math.round(G.Evening.EARN_GOAL[level(s)] * rate);

  /** 白天抓得到、手上的渔具也抓得住的鱼。 */
  B.pool = (s) => POOL[G.tool(s).tier];

  /** 一条鱼值多少：单独做成最便宜的菜能卖的钱。 */
  B.worth = (sp) => Math.min(...G.RECIPE_ORDER.map((id) => G.RECIPES[id])
    .filter((r) => r.needs[sp] && !r.hidden && !r.serves).map((r) => r.price / r.needs[sp]));

  /** 排一箱鱼：material 是 'wood' 或 'stone'，not 是不要再出的鱼。 */
  function crate(s, material, not) {
    const pool = B.pool(s).filter((id) => !not.includes(id));
    const free = pool.filter((id) => !G.Feast.wants(s, id));      // 鱼宴要用的鱼，不跟它抢
    const sp = G.pick(free.length ? free : pool);
    const n = Math.round(COUNT[sp] * (1 + 0.15 * (level(s) - 1)));
    return {
      kind: 'fish', sp, n, needs: { [sp]: n }, done: false,
      coins: Math.round(n * B.worth(sp) * PAY),
      [material]: material === 'wood' ? 12 + 3 * level(s) : 8 + 2 * level(s),
    };
  }
  function make(s) {
    const a = crate(s, 'wood', []), b = crate(s, 'stone', [a.sp]);
    const c = { coins: goal(s, TREAT), done: false }, big = G.Events.rare(s) ? G.Events.today(s) : s.day % 2;      // 要大鱼的那箱，得赶上今天有汛
    return [a, b, big ? Object.assign(c, { kind: 'big', cm: B.size(s) }) : Object.assign(c, { kind: 'mix', n: B.KINDS })];
  }

  /** 三箱都交齐，另给多少金币。 */
  B.fullPay = (s) => goal(s, FULL);

  /** 今天的三箱；船没来的时候是空的。 */
  B.list = (s) => (B.here(s) ? s.daily.boat.list : []);
  /** 船现在靠着岸吗。 */
  B.here = (s) => {
    const b = s.daily.boat;
    return b.list.length > 0 && !b.gone && s.clock < B.TO;
  };

  /** 船不在的时候，说一声下一班什么时候来。 */
  B.next = (s) => {
    if (s.day < B.DAY) return `明天早上 ${B.FROM} 点起，每天都有货船来收鱼`;
    return s.clock < B.FROM ? `收鱼的货船早上 ${B.FROM} 点靠岸` : `货船开走了，明早 ${B.FROM} 点再来`;
  };

  B.update = (s) => {
    if (s.day < B.DAY) return;
    const b = s.daily.boat;
    if (!b.list.length && s.clock >= B.FROM && s.clock < B.TO) {
      b.list = make(s);
      G.bus.emit('boat:come', {});
    }
    if (b.list.length && !b.gone && s.clock >= B.TO) leave(s, false);
  };
  function leave(s, full) {
    s.daily.boat.gone = true;
    G.bus.emit('boat:leave', { full });
  }

  /** 手上有哪些鱼，存得多的在前；只有汛里才有的不拿去凑数。 */
  const mine = (s) => Object.keys(G.FISH).filter((sp) => s.inv[sp] > 0 && !G.Events.only(sp)).sort((a, b) => s.inv[b] - s.inv[a]);
  /** 这一箱现在备了几份、一共要几份（给界面和 ready 用）。 */
  B.have = (s, o) => {
    if (o.kind === 'fish') return { have: s.inv[o.sp] || 0, need: o.n };
    if (o.kind === 'mix') return { have: mine(s).length, need: o.n };
    return { have: s.daily.big.cm, need: o.cm };
  };
  /** 第 i 箱现在交得了吗。 */
  B.ready = (s, i) => {
    const o = s.daily.boat.list[i];
    if (!B.here(s) || !o || o.done) return false;
    const { have, need } = B.have(s, o);
    return have >= need;
  };

  /** 交第 i 箱。返回 { i, coins, wood, stone }；交不了返回 null。三箱都交了就满载，船提前开走。 */
  B.deliver = (s, i) => {
    if (!B.ready(s, i)) return null;
    const list = s.daily.boat.list, o = list[i];
    if (o.kind === 'fish') G.takeItems(s, o.needs);
    if (o.kind === 'mix') for (const sp of mine(s).slice(0, o.n)) G.takeItems(s, { [sp]: 1 });
    o.done = true;
    const got = { i, coins: o.coins, wood: o.wood || 0, stone: o.stone || 0 };
    G.addCoins(s, got.coins, true);
    s.wood += got.wood;
    s.stone += got.stone;
    G.bus.emit('boat:deliver', got);
    if (list.every((x) => x.done)) {
      const coins = B.fullPay(s), draw = ++s.boat.loads % B.EVERY === 0;
      G.addCoins(s, coins, true);
      const lot = draw && G.Perks.extra(s, '船家送的') === 'lot';
      G.bus.emit('boat:full', { coins, loads: s.boat.loads, draw, lot });
      leave(s, true);
    }
    return got;
  };

  /** 换一单：只能换要鱼的两箱，一天一次。 */
  B.swap = (s, i) => {
    const b = s.daily.boat, o = b.list[i];
    if (!B.here(s) || !o || o.done || o.kind !== 'fish' || !b.swaps) return false;
    b.swaps--;
    b.list[i] = crate(s, o.wood ? 'wood' : 'stone', b.list.map((x) => x.sp));
    return true;
  };

  /** 没交的箱子还要哪些鱼：厨师下锅时留出来。 */
  B.reserve = (s) => {
    const out = {};
    if (B.here(s)) for (const o of s.daily.boat.list) if (o.kind === 'fish' && !o.done) out[o.sp] = o.n;
    return out;
  };
})(globalThis.G = globalThis.G || {});
