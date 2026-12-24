// 订桌：第 2 天起，每天早上桌上有两张条子，挑一张接下；到点来一桌人，都吃说好的那道菜。不依赖 DOM。
// state.daily.book = { list 两张条子, pick 接了第几张（-1 还没挑，2 都不接）, left 还有几位没进门, got 端上了几位, state, told 说过料不够没有 }
//   state：'' 还没来 | 'in' 来了 | 'done' 都端上了，谢礼给过 | 'miss' 没吃成，改天再来（不罚）
// 一张条子：{ who, line, at 几点, n 几位, dish, coins | wood | stone 谢礼 }
(function (G) {
  'use strict';

  const K = (G.Booking = {});
  K.DAY = 2;                       // 从第几天起有条子
  K.UNTIL = 10;                    // 几点以前挑，再晚就来不及备料了
  K.WAIT = 90;                     // 约好的人愿意等多久（秒）
  const AT = [12, 18];
  const MOST = 4;                  // 一桌最多几位
  const THANKS = 1;                // 谢礼抵这桌菜钱的几成
  const GAP = 0.7;                 // 一位接一位进门，隔几秒
  const WHO = [
    ['码头的工头', '弟兄们卸了半天货，就馋这一口。'],
    ['邻村的戏班', '唱完这场，想吃口热乎的。'],
    ['私塾的先生', '学生背下了整本书，说好了请客。'],
    ['磨坊的老板', '成亲十年，叫上亲友好好吃一顿。'],
    ['跑船的老哥', '难得靠岸，就惦记你家的味道。'],
    ['村东的阿婆', '孙儿回来了，添两个好菜。'],
    ['修桥的师傅', '桥通了，大伙儿庆一庆。'],
    ['赶集的货商', '走了三十里路，总得吃顿好的。'],
  ];
  let gap = 0;

  // ---------- 早上的条子 ----------

  /** 今天能拿来订桌的菜：会做，要的鱼白天抓得到。配菜够不够见 most。 */
  function dishes(s) {
    const pool = G.Boat.pool(s);
    return G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id) && G.serves(id) === 1
      && Object.keys(G.RECIPES[id].needs).every((it) => !G.FISH[it] || pool.includes(it)));
  }
  /** 到点以前最多凑得出几份：水里同时有几条，中午那张就算几条，傍晚的多半天，算两倍；配菜看手上的、货郎还有的、地里熟着的。 */
  const most = (s, id, at) => Math.min(MOST, ...Object.entries(G.RECIPES[id].needs)
    .map(([it, k]) => Math.floor((G.FISH[it] ? G.FISH[it].count * (at < 15 ? 1 : 2) : (s.inv[it] || 0) + G.Building.shopLeft(s, it) + G.Farm.crop(s, it)) / k)));
  function write(s) {
    const ids = dishes(s), who = WHO.slice(), rich = G.randInt(0, 1), goods = s.day % 2 ? 'stone' : 'wood';
    return AT.map((at, i) => {
      const dish = G.weightedPick(ids, (id) => (most(s, id, at) >= 2 ? Math.sqrt(G.RECIPES[id].price) : 0));
      if (ids.length > 1) ids.splice(ids.indexOf(dish), 1);
      const [name, line] = who.splice(G.randInt(0, who.length - 1), 1)[0];
      const n = G.randInt(2, Math.max(2, Math.min(most(s, dish, at), G.tableCount(s) - 1)));
      const worth = n * G.menuPrice(s, dish) * THANKS, note = { who: name, line, at, n, dish, coins: 0, wood: 0, stone: 0 };
      if (i === rich) note.coins = 5 * Math.max(3, Math.round(worth / 5));
      else note[goods] = Math.max(4, Math.round(worth / G.SHOP[goods]));
      return note;
    });
  }
  /** 摆在桌上还没挑的两张；没有返回空的。 */
  K.offer = (s) => {
    const b = s.daily.book;
    if (s.day < K.DAY || s.clock >= K.UNTIL || b.pick !== -1) return [];
    if (!b.list.length) b.list = write(s);
    return b.list;
  };
  /** 说好几点来：「中午 12 点」「傍晚 6 点」。 */
  K.when = (o) => (o.at > 12 ? `傍晚 ${o.at - 12} 点` : `中午 ${o.at} 点`);
  /** 接下第 i 张；-1 是都不接。 */
  K.choose = (s, i) => {
    const list = K.offer(s), b = s.daily.book;
    if (!list.length || (i !== -1 && !list[i])) return false;
    b.pick = i === -1 ? 2 : i;
    if (i !== -1) { b.left = list[i].n; G.bus.emit('book:chosen', { note: list[i] }); }
    return true;
  };
  /** 今天接下的那张，连同进展：{ …条子, left, got, state }；没接返回 null。 */
  K.today = (s) => {
    const b = s.daily.book, note = b.list[b.pick];
    return note ? Object.assign({ left: b.left, got: b.got, state: b.state }, note) : null;
  };

  // ---------- 备料 ----------

  const seated = (c) => c.party && c.state !== 'wait' && c.state !== 'eat' && c.state !== 'leave';      // 进了门、还没点菜
  /** 除开做好的、灶上的，还要留几份料。 */
  function owed(s, o) {
    const n = o.state === '' ? o.n : o.state === 'in' ? o.left + G.customers.filter(seated).length : 0;
    return Math.max(0, n - (s.dishes[o.dish] || 0) - G.Cooking.making(s, o.dish));
  }
  /** 给这桌留着的料：别的客人点不走，厨师也不拿去备菜。 */
  K.reserve = (s) => {
    const o = K.today(s), n = o ? owed(s, o) : 0, out = {};
    if (n) for (const [it, k] of Object.entries(G.RECIPES[o.dish].needs)) out[it] = k * n;
    return out;
  };
  /** 人还没来：还差几份。 */
  K.short = (s) => {
    const o = K.today(s);
    if (!o || o.state !== '') return 0;
    const needs = G.RECIPES[o.dish].needs;
    return Math.max(0, owed(s, o) - Math.min(...Object.keys(needs).map((it) => Math.floor((s.inv[it] || 0) / needs[it]))));
  };

  /** 人还没来：还缺哪一样（鱼在前），都齐了返回空串。 */
  K.lack = (s) => {
    if (!K.short(s)) return '';
    const keep = K.reserve(s), items = Object.keys(keep).sort((a, b) => !G.FISH[a] - !G.FISH[b]);
    return items.find((it) => (s.inv[it] || 0) < keep[it]) || '';
  };

  // ---------- 到点来人 ----------

  /** 读档：正在店里的那桌没存下来，当他们还没来。 */
  K.init = (s) => {
    const b = s.daily.book;
    gap = 0;
    if (b.state === 'in') { b.state = ''; b.got = 0; b.left = b.list[b.pick].n; }
  };
  /** 正一位位往里走：这时别的客人先不来，免得占了桌。 */
  K.seating = (s) => s.daily.book.state === 'in' && s.daily.book.left > 0;

  function over(s, state) {
    s.daily.book.state = state;
    s.daily.book.left = 0;
  }
  K.update = (dt, s) => {
    const o = K.today(s);
    if (!o || !o.left || s.clock < o.at) return;
    if (s.clock >= G.Hours.of(s).find((m) => o.at >= m.from && o.at < m.to).to) {
      over(s, 'miss');
      G.bus.emit('book:miss', { note: o });
      return;
    }
    if (!G.Hours.admit(s)) return;
    if (o.state === '') {
      const n = K.short(s);
      if (n) {
        if (!s.daily.book.told) { s.daily.book.told = true; G.bus.emit('book:short', { note: o, n }); }
        return;
      }
      s.daily.book.state = 'in';
      G.bus.emit('book:come', { note: o });
    }
    gap -= dt;
    if (gap > 0 || !G.Restaurant.hasTable()) return;
    gap = GAP;
    if (G.Restaurant.spawn('traveler', { easy: true, party: true, ask: o.dish })) s.daily.book.left--;
  };

  /** 端上了一位（由 base/sim.js 挂到事件上）。最后一位也端上了，就给谢礼。 */
  K.served = (s, c) => {
    const b = s.daily.book, o = K.today(s);
    if (!c.party || !o || o.state !== 'in' || ++b.got < o.n) return;
    over(s, 'done');
    G.addCoins(s, o.coins, true);
    s.wood += o.wood;
    s.stone += o.stone;
    G.bus.emit('book:done', { note: o, x: c.actor.x, y: c.actor.y });
  };
  /** 有一位没吃上就走了：这桌算没办成。 */
  K.gone = (s, c, reason) => {
    const o = K.today(s);
    if (!c.party || reason === 'done' || !o || o.state !== 'in') return;
    over(s, 'miss');
    G.bus.emit('book:miss', { note: o });
  };
})(globalThis.G = globalThis.G || {});
