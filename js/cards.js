// 抽签：第 2 天起每天早上摆三张，选一张，当天有效。不依赖 DOM。
// 摆出来的三张存在 state.daily.cards，选中的存在 state.daily.plan（用 G.card(s) 读）。
(function (G) {
  'use strict';

  const C = (G.Cards = {});

  /** when(s)：用得上才摆出来。 */
  G.CARDS = {
    run: { name: '鱼汛日', desc: '鱼汛多来一次，鱼也更多', icon: 'wave' },
    giant: { name: '大物日', desc: '大个头的鱼多两倍', icon: 'carp' },
    critic: { name: '食评日', desc: '美食家常来，爱吃完美菜', icon: 'star' },
    night: { name: '夜市', desc: '17 点以后客人多七成', icon: 'moon' },
    simple: { name: '家常日', desc: '一档菜卖贵 25%', icon: 'grilled_fish' },
    fine: { name: '宴席日', desc: '三档以上的菜卖贵 20%', icon: 'steamed_bass', when: (s) => s.buildings.stove >= 3 },
    crew: { name: '帮厨日', desc: '雇员快三成，工钱减半', icon: 'people', when: (s) => s.residents.some((r) => r.job) },
    harvest: { name: '丰收日', desc: '砍树采石收菜都得双份', icon: 'wood' },
    tour: { name: '旅行团', desc: '中午傍晚各来一队客人', icon: 'bag' },
    wish: { name: '点菜日', desc: '点名的客人多，多付一倍', icon: 'heart' },
    lamp: { name: '灯会', desc: '渔火涨得快一倍', icon: 'open' },
    steady: { name: '好手气', desc: '掌勺的金色区更宽', icon: 'pan' },
    tide: { name: '大潮日', desc: '沙滩上的蟹贝多一倍', icon: 'crab' },
  };

  /** 今早摆着的三张签；第 1 天、或者今天已经选过了，返回空。 */
  C.offer = (s) => {
    if (s.day < 2 || G.card(s)) return [];
    const cards = s.daily.cards;
    if (!cards.length) {
      const pool = Object.keys(G.CARDS).filter((id) => id !== s.lastCard && (!G.CARDS[id].when || G.CARDS[id].when(s)));
      while (cards.length < 3) cards.push(pool.splice(Math.floor(G.random() * pool.length), 1)[0]);
    }
    return cards;
  };

  /** 给 n 支签，why 是哪来的。 */
  C.add = (s, n, why) => {
    s.lots += n;
    G.bus.emit('lots:got', { n, total: s.lots, why: why || '' });
  };
  C.earn = C.add;
  /** 这支签眼下管不管用。 */
  C.has = (s, id) => G.card(s) === id;

  C.choose = (s, id) => {
    if (!C.offer(s).includes(id)) return false;
    s.daily.plan = id;
    G.bus.emit('card:chosen', { id });
    return true;
  };
})(globalThis.G = globalThis.G || {});
