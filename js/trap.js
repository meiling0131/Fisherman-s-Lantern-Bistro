// 鱼笼：小馆西边浅水里的一只旧笼子，放着自己进鱼，走过去一把收走。还能再添四只，收一只就全收。不依赖 DOM。
// state.trap = { hauls 收过几次, t 离上一条进笼多少秒, fish 笼里有什么 }
// 没收过之前笼子原样不动（里面是 FIRST），什么都没玩过的存档才不会自己变。
(function (G) {
  'use strict';

  const T = (G.Trap = {});
  // 笼子跟着小馆长大：装得更多，进得更快。每多一只，多装五成、快两成半
  T.cap = (s) => Math.round(G.BUILDINGS.restaurant.trap[s.buildings.restaurant] * (1 + 0.5 * s.buildings.traps));               // 最多几条
  T.every = (s) => G.BUILDINGS.restaurant.trapEvery[s.buildings.restaurant] / (1 + 0.25 * s.buildings.traps) / G.Cards.haul(s);                   // 几秒进一条
  T.FIRST = { crucian: 4, shrimp: 4 };          // 头一回收，正好够一整锅大锅鱼汤
  // 下标是渔具的档：手上抓得住的，笼里才进
  const POOL = [
    { crucian: 1, shrimp: 1 },
    { crucian: 2, shrimp: 2, carp: 1 },
    { crucian: 2, shrimp: 2, carp: 1, bass: 1 },
  ];

  /** 笼里现在有什么：{ 鱼: 条数 }。 */
  T.fish = (s) => (s.trap.hauls ? s.trap.fish : T.FIRST);
  T.count = (s) => Object.values(T.fish(s)).reduce((a, b) => a + b, 0);

  const poolOf = (s) => POOL[Math.min(G.tool(s).tier, POOL.length - 1)];
  /** 笼里会进哪几种鱼。 */
  T.pool = (s) => Object.keys(poolOf(s));
  function enter(s) {
    const pool = poolOf(s), linked = G.Auto.linked(s, 'trap');
    const sp = G.weightedPick(Object.keys(pool), (id) => pool[id] * (G.Feast.wants(s, id) ? 3 : G.Year.fish(s) === id ? G.Year.MORE : 1)
      * (linked && G.Auto.need(s, id) > 0 ? 3 : 1));                // 接上水槽以后，缺的鱼多进几条，免得笼子被多余的占满
    s.trap.fish[sp] = (s.trap.fish[sp] || 0) + 1;
  }

  /**
   * 收笼：鱼进鱼篓，装不下的留在笼里。
   * 返回 { got: { 鱼: 条数 }, left 笼里还剩几条 }；空笼子、鱼篓满着返回 null，什么都不动。
   */
  T.haul = (s) => {
    const inside = T.fish(s), got = {}, rest = {};
    let left = 0;
    for (const sp of Object.keys(inside)) {
      const n = G.addItem(s, sp, inside[sp]);
      if (n) got[sp] = n;
      if (inside[sp] > n) { rest[sp] = inside[sp] - n; left += rest[sp]; }
    }
    if (!Object.keys(got).length) return null;
    const first = !s.trap.hauls;
    s.trap.hauls++;
    s.trap.fish = rest;
    G.Auto.log(s, 'trap', Object.values(got).reduce((a, b) => a + b, 0));
    G.bus.emit('trap:haul', { got, left, first });
    return { got, left };
  };

  /** 头一回动这只笼子：从此自己进鱼。 */
  function wake(s) { if (!s.trap.hauls) { s.trap.hauls = 1; s.trap.fish = Object.assign({}, T.FIRST); } }
  /** 从笼里拿走一条（运输线用）。 */
  T.take = (s, sp) => {
    wake(s);
    if (!s.trap.fish[sp]) return false;
    if (--s.trap.fish[sp] <= 0) delete s.trap.fish[sp];
    return true;
  };

  const CHEAP = ['crucian', 'shrimp', 'carp', 'bass'];
  /** 从笼里舀 n 条去煮汤，先用便宜的，鱼宴要用的留到最后。不够返回 false，什么都不动。 */
  T.scoop = (s, n) => {
    if (T.count(s) < n) return false;
    wake(s);
    const fish = s.trap.fish;
    for (const sp of CHEAP.slice().sort((a, b) => G.Feast.wants(s, a) - G.Feast.wants(s, b))) {
      const k = Math.min(n, fish[sp] || 0);
      if (!k) continue;
      n -= k;
      if (k < fish[sp]) fish[sp] -= k; else delete fish[sp];
    }
    return true;
  };

  T.update = (s, dt) => {
    const t = s.trap;
    if (!t.hauls) return;
    if (T.count(s) >= T.cap(s)) { t.t = 0; return; }
    t.t += dt;
    if (t.t < T.every(s)) return;
    t.t -= T.every(s);
    enter(s);
  };

  /** 笼子一下子满了。 */
  T.fill = (s) => {
    wake(s);
    while (T.count(s) < T.cap(s)) enter(s);
    s.trap.t = 0;
  };
  /** 过了一夜：笼子满了。 */
  T.overnight = (s) => { if (s.trap.hauls) T.fill(s); };
})(globalThis.G = globalThis.G || {});
