// 京城里的几样玩：尝小吃、猜灯谜、看号舍的墙、替老丁喊叉、把鱼糊得正好，还有他们俩走到哪儿说到哪儿。这儿只管记到第几样、给什么；不依赖 DOM。
// 话、谜面、叉鱼和糊鱼的手感是 K.book，跟着画晚到，见 art/capitalbook.js；面板在 ui/capital.js；擂台另有一份，见 places/capitalfair.js。
// 存档在 towns.capital.bag：snack、riddle、wall 尝过、猜中、看过哪几样，一样占一位；mark 自己刻了哪一样（1 起），fork 老丁叉中过几回，char 糊得正好过几回
(function (G) {
  'use strict';

  const TOWN = 'capital', TILE = G.TILE, DARK = 18;
  const K = (G.Capital = { book: null }), O = G.Outing;
  const bag = (s) => s.towns[TOWN].bag, isOpen = (s, area) => !!s.towns[TOWN].open[area];

  /** 第 i 样有了没有；一共有几样。 */
  K.has = (s, what, i) => !!((bag(s)[what] || 0) & (1 << i));
  K.count = (s, what) => { let n = 0; for (let v = bag(s)[what] || 0; v; v &= v - 1) n++; return n; };
  const put = (s, what, i) => { bag(s)[what] = (bag(s)[what] || 0) | (1 << i); };
  K.dark = (s) => s.clock >= DARK || s.clock < 6.5;

  // ---------- 小吃：四个摊子，一摊三样，一天尝得下三样 ----------

  const PRICE = [8, 8, 10, 12, 6, 14, 8, 6, 12, 10, 10, 8];
  K.SNACKS = PRICE.length; K.MEALS = 3;
  K.price = (i) => PRICE[i];
  K.ate = (s) => PRICE.filter((_, i) => O.did(s, 'snack', i)).length;
  /** 尝第 i 样：again 今天尝过这样 | full 今天吃不下了 | poor 钱不够 | new 头一回尝 | ok */
  K.eat = (s, i) => {
    const fresh = !K.has(s, 'snack', i), no = O.did(s, 'snack', i) ? 'again' : K.ate(s) >= K.MEALS ? 'full' : s.coins < PRICE[i] ? 'poor' : '';
    if (no) return no;
    s.coins -= PRICE[i];
    O.mark(s, 'snack', i); put(s, 'snack', i);
    return fresh ? 'new' : 'ok';
  };

  // ---------- 灯谜：天黑才挂，一晚三条，错了不罚 ----------

  K.RIDDLES = 28; K.NIGHTLY = 3;
  const PRIZE = [{ sugar: 1 }, { capitalsesame: 1 }, { coins: 12 }, { bean: 2 }, { capitalpaste: 1 }, { coins: 15 }], POUCH = { coins: 30, pepper: 1 };      // 猜中一条给一样；三条都中，添一只锦囊
  /** 今晚挂着哪三条：先挂没猜过的，头一条是他当年猜的那条；今晚猜中的还挂着。 */
  K.tonight = (s) => {
    const key = (i) => (K.has(s, 'riddle', i) && !O.did(s, 'riddle', i) ? 9 : 0) + (i ? 1 + G.hash2(i * 7, s.day) : 0);
    return Array.from({ length: K.RIDDLES }, (_, i) => i).sort((a, b) => key(a) - key(b)).slice(0, K.NIGHTLY).sort((a, b) => a - b);
  };
  K.left = (s) => K.tonight(s).filter((i) => !O.did(s, 'riddle', i));
  /** 猜第 i 条是 it：没中是 null；中了返回得了什么，at 是摊子在哪儿。 */
  K.guess = (s, i, it, at) => {
    if (O.did(s, 'riddle', i) || it !== K.book.riddles[i].a[0]) return null;
    O.mark(s, 'riddle', i); put(s, 'riddle', i);
    return O.earn(s, PRIZE[i % PRIZE.length], at).concat(K.left(s).length ? [] : O.earn(s, POUCH, at));
  };

  // ---------- 号舍的墙：举着灯一处一处照；都看过了，自己也刻一样，刻了就一直在 ----------

  const FOUND = { 7: 'capitalbrush', 9: 'capitalwhistle' };      // 墙缝里塞着的
  K.MARKS = 12;
  /** 看见第 i 处：头一回返回捡着了什么，看过的是 null。 */
  K.see = (s, i, at) => { if (K.has(s, 'wall', i)) return null; put(s, 'wall', i); return FOUND[i] ? O.earn(s, { [FOUND[i]]: 1 }, at) : []; };
  K.read = (s) => K.count(s, 'wall') >= K.MARKS;
  K.carve = (s, k) => { if (!K.read(s) || bag(s).mark) return false; bag(s).mark = k + 1; return true; };

  // ---------- 叉鱼、糊鱼 ----------

  /** 替老丁喊完一回，叉中了几下。一天头一回叉中，他从篓里摸一条给你。 */
  K.landed = (s, hits, at) => {
    const first = !O.did(s, 'fork', 0);
    if (!hits) return [];
    bag(s).fork = (bag(s).fork || 0) + 1;
    O.mark(s, 'fork', 0);
    return first ? O.earn(s, { capitalhead: 1 }, at) : [];
  };
  const TABLE = 45;                    // 一桌赶考的凑的彩头钱，一天一回
  /** 糊得正好，端上桌；老秦还等着的，另包一份带走。 */
  K.serve = (s, at) => {
    const first = !O.did(s, 'char', 0);
    bag(s).char = (bag(s).char || 0) + 1;
    O.mark(s, 'char', 0);
    return (first ? O.earn(s, { coins: TABLE }, at) : []).concat(isOpen(s, 'wall') || bag(s).capitalparcel ? [] : O.earn(s, { capitalparcel: 1 }, at));
  };
  /** 掌柜的求她把鱼做对，那一回讲过了，才让她接着糊。 */
  K.lit = (s) => G.Side.past(s, 'capital4');
  /** 墙上的方子，看一遍就会了。 */
  K.note = (s, at) => { const done = () => { if (!s.known.capitalburnt) O.earn(s, { capitalburnt: 1 }, at); }; if (G.Days.show) G.Days.show(K.book.note, done); else done(); };

  // ---------- 等天黑 ----------

  /** 今晚有什么要等到天黑：灯谜没猜完，城墙上那段还没讲。 */
  K.waits = (s) => !K.dark(s) && ((isOpen(s, 'night') && K.count(s, 'riddle') < K.RIDDLES) || (isOpen(s, 'wall') && G.Side.at(s, 'capital5')));
  /** 坐下喝碗茶，歇到掌灯，家里照常过。 */
  K.rest = (s) => { G.Town.atHome(() => { while (s.clock < DARK + 0.1) G.Sim.tick(1 / 15, false); }); G.bus.emit('capital:rest', {}); };

  // ---------- 走到哪儿说到哪儿：头一回走进哪一片，他说一句，她回一句；下一趟换一段 ----------

  const SPOTS = { gate: [37, 41, 7, 4], road: [36, 28, 9, 5], street: [1, 22, 30, 6], square: [28, 9, 24, 5], inn: [10, 15, 10, 6], night: [4, 30, 29, 4], river: [55, 22, 5, 6], bridge: [49, 29, 6, 5], exam: [62, 10, 16, 11], wall: [2, 36, 33, 2] };
  const HUSH = 0.7, REPLY = 1.9, NEXT = 5;       // 走进来多久他开口，她隔多久接，两段之间至少隔多久
  let said = {}, line = null, quiet = 0, lit = false;
  /** 她在哪一片；不在哪一片是空串。 */
  K.where = (s) => { const x = G.player.x / TILE, y = G.player.y / TILE; return Object.keys(SPOTS).find((k) => { const [a, b, w, h] = SPOTS[k]; return x >= a && x < a + w && y >= b && y < b + h && (k !== 'night' || K.dark(s)); }) || ''; };
  function banter(dt, s) {
    const m = G.Town.mate;
    quiet = Math.max(0, quiet - dt);
    if (!m) return;
    if (!line) {
      const spot = quiet ? '' : K.where(s);
      if (spot && !said[spot]) { said[spot] = 1; line = { spot, n: s.towns[TOWN].been, t: HUSH, who: 0 }; }
      return;
    }
    if ((line.t -= dt) > 0) return;
    const { x, y } = line.who ? G.player : m.actor;
    G.bus.emit('capital:say', { spot: line.spot, n: line.n, who: line.who, x, y });
    if (line.who) { line = null; quiet = NEXT; } else { line.who = 1; line.t = REPLY; }
  }
  K.enter = (s) => { said = {}; line = null; quiet = 0; lit = K.dark(s); };
  K.tick = (dt, s) => {
    banter(dt, s);
    if (K.dark(s) !== lit) { lit = K.dark(s); O.relay(s); }      // 天一黑，夜市的摊子摆出来
  };
})(globalThis.G = globalThis.G || {});
