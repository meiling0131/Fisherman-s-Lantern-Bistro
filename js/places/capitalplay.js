// 京城的几样玩：小吃、灯谜、号舍的墙、叉鱼、糊鱼，两个人走到哪儿说到哪儿。不依赖 DOM；话是 K.book，晚到，见 art/capitalbook.js。
// 存在 towns.capital.bag：snack、riddle、wall 一样占一位，mark 刻了哪一样（1 起），fork、char 成了几回
(function (G) {
  'use strict';

  const TOWN = 'capital', TILE = G.TILE, DARK = 18;
  const K = (G.Capital = { book: null }), O = G.Outing;
  const bag = (s) => s.towns[TOWN].bag, isOpen = (s, area) => !!s.towns[TOWN].open[area];

  K.has = (s, what, i) => !!((bag(s)[what] || 0) & (1 << i));
  K.count = (s, what) => { let n = 0; for (let v = bag(s)[what] || 0; v; v &= v - 1) n++; return n; };
  const put = (s, what, i) => { bag(s)[what] = (bag(s)[what] || 0) | (1 << i); };
  K.dark = (s) => s.clock >= DARK || s.clock < 6.5;

  // 小吃：一摊三样
  const PRICE = [8, 8, 10, 12, 6, 14, 8, 6, 12, 10, 10, 8];
  K.SNACKS = PRICE.length; K.MEALS = 3;
  K.price = (i) => PRICE[i];
  K.ate = (s) => PRICE.filter((_, i) => O.did(s, 'snack', i)).length;
  /** 尝第 i 样：again 尝过了 | full | poor | new 头一回 | ok */
  K.eat = (s, i) => {
    const fresh = !K.has(s, 'snack', i), no = O.did(s, 'snack', i) ? 'again' : K.ate(s) >= K.MEALS ? 'full' : s.coins < PRICE[i] ? 'poor' : '';
    if (no) return no;
    s.coins -= PRICE[i];
    O.mark(s, 'snack', i); put(s, 'snack', i);
    return fresh ? 'new' : 'ok';
  };

  // 灯谜：错了不罚
  K.RIDDLES = 28; K.NIGHTLY = 3;
  const PRIZE = [{ sugar: 1 }, { capitalsesame: 1 }, { coins: 12 }, { bean: 2 }, { capitalpaste: 1 }, { coins: 15 }], POUCH = { coins: 30, pepper: 1 };      // 三条都中，添只锦囊
  /** 先挂没猜过的，头一条是他当年猜的。 */
  K.tonight = (s) => {
    const key = (i) => (K.has(s, 'riddle', i) && !O.did(s, 'riddle', i) ? 9 : 0) + (i ? 1 + G.hash2(i * 7, s.day) : 0);
    return Array.from({ length: K.RIDDLES }, (_, i) => i).sort((a, b) => key(a) - key(b)).slice(0, K.NIGHTLY).sort((a, b) => a - b);
  };
  K.left = (s) => K.tonight(s).filter((i) => !O.did(s, 'riddle', i));
  /** 没中是 null；中了返回得了什么。 */
  K.guess = (s, i, it, at) => {
    if (O.did(s, 'riddle', i) || it !== K.book.riddles[i].a[0]) return null;
    O.mark(s, 'riddle', i); put(s, 'riddle', i);
    return O.earn(s, PRIZE[i % PRIZE.length], at).concat(K.left(s).length ? [] : O.earn(s, POUCH, at));
  };

  // 号舍的墙
  const FOUND = { 7: 'capitalbrush', 9: 'capitalwhistle' };      // 墙缝里塞着的
  K.MARKS = 12;
  /** 头一回看见，返回捡着了什么；看过的是 null。 */
  K.see = (s, i, at) => { if (K.has(s, 'wall', i)) return null; put(s, 'wall', i); return FOUND[i] ? O.earn(s, { [FOUND[i]]: 1 }, at) : []; };
  K.read = (s) => K.count(s, 'wall') >= K.MARKS;
  K.carve = (s, k) => { if (!K.read(s) || bag(s).mark) return false; bag(s).mark = k + 1; return true; };

  // 叉鱼：喊完慢半拍才出手，还偏左
  const F = (K.FORK = { W: 150, AIM: 88, LATE: 0.55, OFF: -15, HALF: 9, NEAR: 26, FISH: 5 });
  K.cast = () => ({ n: 0, t: 0, wait: 0.6, fish: null, shout: 0, stab: 0, hits: 0, log: [], done: false });
  const swim = (g) => { const k = g.n++; return { x: -14, v: 38 + 9 * (k % 3) + G.randRange(0, 8), y: G.randRange(-4, 4), k }; };
  /** 一条鱼只叉一下。 */
  K.shout = (g) => { if (g.done || g.shout || g.stab || !g.fish || g.tried === g.fish.k) return false; g.shout = F.LATE; return true; };
  /** 鱼到哪儿该喊。 */
  K.cue = (g) => F.AIM + F.OFF - g.fish.v * F.LATE;
  /** 走一步：stab 叉了，中没中在 g.log 末尾 | pass 游过去了。 */
  K.flow = (g, dt) => {
    if (g.done) return '';
    g.t += dt; g.stab = Math.max(0, g.stab - dt);
    const f = g.fish;
    if (!f) {
      if (g.stab || (g.wait -= dt) > 0) return '';
      if (g.n >= F.FISH) g.done = true; else g.fish = swim(g);
      return '';
    }
    f.x += f.v * dt;
    if (g.shout && (g.shout = Math.max(0, g.shout - dt)) === 0) {
      const off = Math.abs(f.x - F.AIM - F.OFF), how = off <= F.HALF ? 'hit' : off <= F.NEAR ? 'near' : 'miss';
      g.stab = 0.7; g.wait = 0.9; g.log.push(how); g.tried = f.k;
      if (how === 'hit') { g.hits++; g.fish = null; } else f.v *= 2.4;      // 吓得一窜
      return 'stab';
    }
    if (f.x <= F.W + 14) return '';
    g.fish = null; g.wait = 0.4;
    if (g.tried === f.k) return '';
    g.log.push('pass');
    return 'pass';
  };

  // 糊鱼：按住添火，松手起锅
  const C = (K.CHAR = { RAW: 0.32, GOLD: 0.7, JUST: 0.86, FULL: 1.12 });
  K.fry = () => ({ v: 0, hold: false, begun: false, done: '', k: G.randRange(0.85, 1.2) });
  K.sear = (g, dt) => {
    if (g.done) return;
    if (g.hold) { g.begun = true; g.v += dt * g.k * (0.17 + 0.2 * g.v); }
    if ((g.begun && !g.hold) || g.v >= C.FULL) g.done = g.v < C.RAW ? 'raw' : g.v < C.GOLD ? 'gold' : g.v < C.JUST ? 'just' : 'coal';
  };

  /** 喊完一回；一天头一回叉中，送一条。 */
  K.landed = (s, hits, at) => {
    const first = !O.did(s, 'fork', 0);
    if (!hits) return [];
    bag(s).fork = (bag(s).fork || 0) + 1;
    O.mark(s, 'fork', 0);
    return first ? O.earn(s, { capitalhead: 1 }, at) : [];
  };
  const TABLE = 45;      // 凑的彩头钱，一天一回
  /** 端上桌；老秦还等着的，另包一份。 */
  K.serve = (s, at) => {
    const first = !O.did(s, 'char', 0);
    bag(s).char = (bag(s).char || 0) + 1;
    O.mark(s, 'char', 0);
    return (first ? O.earn(s, { coins: TABLE }, at) : []).concat(isOpen(s, 'wall') || bag(s).capitalparcel ? [] : O.earn(s, { capitalparcel: 1 }, at));
  };
  /** 掌柜的求过她了，才接着糊。 */
  K.lit = (s) => G.Side.past(s, 'capital4');
  /** 墙上的方子，看一遍就会。 */
  K.note = (s, at) => { const done = () => { if (!s.known.capitalburnt) O.earn(s, { capitalburnt: 1 }, at); }; if (G.Days.show) G.Days.show(K.book.note, done); else done(); };

  K.waits = (s) => !K.dark(s) && ((isOpen(s, 'night') && K.count(s, 'riddle') < K.RIDDLES) || (isOpen(s, 'wall') && G.Side.at(s, 'capital5')));
  /** 劝不劝她留到天黑：店里有人照应才劝；没人照应，得是专为看城墙上那盏灯来的，午市也过了。 */
  K.stays = (s) => G.Sim.staffed(s) || (s.clock >= 14 && G.Side.at(s, 'capital5'));
  /** 坐下喝碗茶，歇到掌灯，家里照常过。 */
  K.rest = (s) => { G.Town.atHome(() => { while (s.clock < DARK + 0.1) G.Sim.tick(1 / 15, false); }); G.bus.emit('capital:rest', {}); };

  // 头一回走进哪一片，两个人说一段；下一趟换一段
  const SPOTS = { gate: [37, 41, 7, 4], road: [36, 28, 9, 5], street: [1, 22, 30, 6], square: [28, 9, 24, 5], inn: [10, 15, 10, 6], night: [4, 30, 29, 4], river: [55, 22, 5, 6], bridge: [49, 29, 6, 5], exam: [62, 10, 16, 11], wall: [2, 36, 33, 2] };
  const HUSH = 0.7, REPLY = 1.9, NEXT = 5;
  let said = {}, line = null, quiet = 0, lit = false;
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
    if (K.dark(s) !== lit) { lit = K.dark(s); O.relay(s); }      // 夜市摆出来
  };
})(globalThis.G = globalThis.G || {});
