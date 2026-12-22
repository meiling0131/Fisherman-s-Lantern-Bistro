// 鱼笼：小馆西边浅水里的一只旧笼子，放着自己进鱼，走过去一把收走。不依赖 DOM。
// state.trap = { hauls 收过几次, t 离上一条进笼多少秒, fish 笼里有什么 }
// 没收过之前笼子原样不动（里面是 FIRST），什么都没玩过的存档才不会自己变。
(function (G) {
  'use strict';

  const T = (G.Trap = {});
  T.CAP = 10;                                   // 最多几条
  T.EVERY = 10;                                 // 几秒进一条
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

  function enter(s) {
    const pool = POOL[Math.min(G.tool(s).tier, POOL.length - 1)];
    const sp = G.weightedPick(Object.keys(pool), (id) => pool[id]);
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
    G.bus.emit('trap:haul', { got, left, first });
    return { got, left };
  };

  T.update = (s, dt) => {
    const t = s.trap;
    if (!t.hauls) return;
    if (T.count(s) >= T.CAP) { t.t = 0; return; }
    t.t += dt;
    if (t.t < T.EVERY) return;
    t.t -= T.EVERY;
    enter(s);
  };

  /** 过了一夜：笼子满了。 */
  T.overnight = (s) => {
    if (!s.trap.hauls) return;
    while (T.count(s) < T.CAP) enter(s);
    s.trap.t = 0;
  };
})(globalThis.G = globalThis.G || {});
