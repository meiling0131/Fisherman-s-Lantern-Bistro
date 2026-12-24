// 温泉馆关了门以后：半夜来偷泡的小家伙、它们留在池边的东西；帮手轮着来泡；老板娘自己泡一池，阿舟在隔壁。
// 动作键、点击、指路也在这儿接（登记给 base/sim.js 的 S.extras）。话在 ui/bathtalk.js，画在 art/bathfolk.js。晚到的，不依赖 DOM。
(function (G) {
  'use strict';

  const TILE = G.TILE, B = G.Bath, S = G.Sim;
  const UNTIL = 7.5;                             // 清早到几点，它们还赖在池子里
  const SCARE = 34, FLEE = 78;                   // 人走到这么近（像素）就溜；溜得多快（像素/秒）
  const COMES = 0.4, DRY = 3;                    // 开过门的夜里，几成有谁来；连着几夜没有，下一夜准有
  const STEEP = 12;                              // 泡多久（秒）算泡透
  const CREW = 1.1;                              // 帮手泡过，第二天手脚快几成

  // 谁会来、留下什么、什么时候才有它。认识的先后不论，没来过的先来
  B.BEASTS = {
    hedgehog: { name: '刺猬', gift: ['persimmon', 2] }, rabbit: { name: '兔子', gift: ['radish', 2] }, deer: { name: '小鹿', gift: ['berry', 2] },
    monkey: { name: '猴子', gift: ['coins', 88] }, badger: { name: '獾', gift: ['stone', 6] },
    duck: { name: '野鸭一家', gift: ['egg', 3], when: (s) => s.towns.maple.been > 0 }, panda: { name: '熊猫', gift: ['bamboo', 2], when: (s) => s.towns.grove.been > 0 },
    fox: { name: '雪狐', gift: ['mushroom', 3], when: (s) => G.Year.look(s) === 'snow' },
  };
  const LEFT = { x: 3, y: 15 };                  // 东西放在哪一格：头泉边上，一进门就看得见
  B.LEFT = LEFT;

  // ---------- 夜里来过谁 ----------

  /** 每天早上（只改数据）：昨晚开过门的，有时候就有谁来过。上回留下的还没捡，就不来。 */
  B.morning = (s) => {
    const b = s.bath, last = b.slip[0];
    s.daily.bath.warm = b.dip === s.day - 1 ? 1 : 0;
    if (!last || last.day !== s.day - 1 || last.k !== 1 || b.left) return;
    const list = Object.keys(B.BEASTS).filter((id) => !B.BEASTS[id].when || B.BEASTS[id].when(s)), fresh = list.filter((id) => !b.seen[id]);
    if (Object.keys(b.seen).length && b.quiet < DRY && !G.chance(COMES)) { b.quiet++; return; }      // 头一个开了门的夜里准来
    b.left = G.pick(fresh.length ? fresh : list);
    b.quiet = 0;
  };
  let tonight = { day: 0, ids: [] };             // 今晚轮到哪几位帮手来泡
  /** 开局、天亮：还早的话，它还在池子里。 */
  B.wake = (s) => {
    const q = B.tubs[0];
    for (const id of Object.keys(s.bath.seen)) if (!B.BEASTS[id]) delete s.bath.seen[id];      // 不认得的（存档坏了）不算
    if (!B.BEASTS[s.bath.left]) s.bath.left = '';
    B.bathing = null; B.steep = 0; B.mate = null;
    tonight.day = 0;
    B.beast = s.bath.left && s.clock < UNTIL && q ? { id: s.bath.left, x: 1.95 * TILE, y: 15 * TILE, st: 'soak', t: 0 } : null;
  };
  /** 捡起它留下的。返回 { id, item, n, first }。 */
  B.gather = (s) => {
    const id = s.bath.left, q = B.BEASTS[id];
    if (!q) return null;
    const [item, n] = q.gift, first = !s.bath.seen[id];
    if (item === 'coins') G.addCoins(s, n, true); else if (item === 'stone') s.stone += n; else G.addItem(s, item, n, true);
    if (first) s.bath.seen[id] = s.day;
    s.bath.left = '';
    const e = { id, item, n, first, x: (LEFT.x + 0.5) * TILE, y: (LEFT.y + 0.5) * TILE };
    G.bus.emit('bath:gift', e);
    return e;
  };
  function beast(dt, s, me) {
    const q = B.beast, p = G.player;
    if (!q) return;
    q.t += dt;
    if (q.st === 'soak') {
      if (s.clock >= UNTIL || (me && G.dist(p.x, p.y, q.x, q.y) < SCARE + 12)) { q.st = 'flee'; q.t = 0; G.bus.emit('bath:flee', { id: q.id, x: q.x, y: q.y }); }
      return;
    }
    if (q.t > 0.35) { q.x -= FLEE * 0.35 * dt; q.y -= FLEE * dt; }      // 先愣一下，再往西北边的林子里窜
    if (q.y < 7 * TILE) B.beast = null;
  }

  // ---------- 帮手轮着来 ----------

  /** 今晚轮到谁：没来过的、隔得久的先来。 */
  B.crew = (s) => {
    if (tonight.day !== s.day) {
      const been = (r) => s.bath.crew[r.id] || 0;
      tonight = { day: s.day, ids: s.residents.filter((r) => r.job && r.job !== 'bather').sort((a, b) => been(a) - been(b) || a.id - b.id).slice(0, B.level(s) >= 4 ? 3 : 2).map((r) => r.id) };
    }
    return tonight.ids;
  };
  /** 昨晚泡过汤的，今天手脚快一成。 */
  B.fresh = (s, r) => (r && s.bath.crew[r.id] === s.day - 1 ? CREW : 1);
  /** 帮手夜里来泡的一步：收了工过桥来，有空位、没有客人等着才下去，不收钱。归这儿管返回 true。 */
  B.dipping = (n, dt, s) => {
    const r = n.res, a = n.actor, kitchen = r.job === 'chef' || r.job === 'waiter';
    if (n.soak) {
      n.soak.t += dt;
      if (n.soak.t < STEEP) return true;
      const [x, y] = n.soak.tub.def.edge[n.soak.seat % n.soak.tub.def.edge.length];
      n.soak = null;
      s.bath.crew[r.id] = s.day;
      G.Actor.place(a, x, y);
      G.bus.emit('bath:mate', { resident: r, out: true, x: a.x, y: a.y });
      return false;
    }
    if (!B.level(s) || B.coming(s) !== 1 || s.clock < B.HOURS[1][0] || s.bath.crew[r.id] === s.day || !B.crew(s).includes(r.id) || !B.tended(s)) return false;
    if (B.debut(s) || (kitchen && (s.open || G.customers.length > 0))) return false;
    n.dest = null;
    const at = !B.guests.some((g) => g.st === 'come' || g.st === 'wait') && B.room();
    if (!at || (n.pool && n.pool.tub !== at.tub)) n.pool = null;
    if (!at) { const [x, y] = B.WAITS[B.WAITS.length - 1 - (r.id % 2)]; if (B.walk(a, x, y)) a.dir = 'up'; return true; }
    const [x, y] = at.tub.def.edge[at.seat % at.tub.def.edge.length];
    if (!B.walk(a, x, y)) return true;
    n.soak = { tub: at.tub, seat: at.seat, t: 0 };
    B.sit(a, at.tub, at.seat);
    G.bus.emit('bath:mate', { resident: r, out: false, x: a.x, y: a.y });
    return true;
  };

  // ---------- 自己泡 ----------

  /** 哪一口空着，下得去：里头没客人，也没人正往里走。 */
  B.empty = (q) => !!q && !B.guests.some((g) => g.tub === q) && !G.npcs.some((n) => n.soak && n.soak.tub === q);
  /** 下去泡一会儿。下不去返回 false。 */
  B.enter = (s, i) => {
    const p = G.player, q = B.tubs[i];
    if (!B.here(s) || p.serve || B.bathing || !B.empty(q)) return false;
    G.Actor.stop(p);
    p.intent = p.queued = null;
    B.bathing = q; B.steep = 0; B.sel = i;
    q.aim = 41; q.hold = 0;
    B.sit(p, q, 0);
    const near = s.tale.home > 0 && !G.Town.at && B.tubs.find((o) => o !== q && B.empty(o));
    B.mate = near ? { tub: near, seat: near.def.seats.length - 1, t: 0 } : null;      // 阿舟在家：隔着竹篱，隔壁那一口
    G.bus.emit('bath:enter', { tub: q, x: p.x, y: p.y });
    return true;
  };
  /** 起来。 */
  B.rise = (s) => {
    const p = G.player, q = B.bathing;
    if (!q) return false;
    B.bathing = null; B.mate = null;
    q.aim = 0;
    const [x, y] = q.def.edge[0];
    G.Actor.place(p, x, y);
    p.intent = null;
    G.bus.emit('bath:rise', { tub: q, dip: s.bath.dip === s.day, x: p.x, y: p.y });
    return true;
  };
  function bath(dt, s, me) {
    if (!B.bathing) return;
    if (!me || G.player.steer || !B.inside(G.player.x, G.player.y)) { B.rise(s); return; }
    if (B.mate) B.mate.t += dt;
    const was = B.steep;
    B.steep += dt;
    if (was < STEEP && B.steep >= STEEP) { s.bath.dip = s.day; G.bus.emit('bath:dip', { x: G.player.x, y: G.player.y }); }
  }
  // 泡着的时候要去做别的：先起来
  for (const k of ['tap', 'hold', 'act', 'visit', 'order', 'navigate', 'walk']) {
    const fn = S[k];
    S[k] = (...arg) => {
      if (k === 'tap' && B.bathing && !G.Town.muted && poke(G.state, ...arg)) return 'extra';      // 隔着篱笆说句话，用不着起来
      if (B.bathing && !G.Town.muted) { const p = B.bathing; B.rise(G.state); if (k === 'act' || (k === 'tap' && arg[0] > p.def.x * TILE && arg[0] < (p.def.x + p.def.w) * TILE && arg[1] > p.def.y * TILE && arg[1] < (p.def.y + p.def.h) * TILE)) return 'use'; }
      return fn(...arg);
    };
  }

  B.nightly = (dt, s, me) => { beast(dt, s, me); bath(dt, s, me); };
  /** 睡下了：轮到的帮手都算泡过；她自己从水里起来。 */
  B.bed = (s) => {
    if (B.bathing) B.rise(s);
    if (B.hands(s) && !B.debut(s)) for (const id of B.crew(s)) s.bath.crew[id] = s.day;
    for (const n of G.npcs) n.soak = null;
  };

  // ---------- 动作键、点击 ----------

  /** 点在谁身上：客人、泡着的帮手、隔壁的阿舟，各答一声（见 ui/bathplay.js）。泡在水里的，那一口顺手归她照看；在外头站着的，照旧还能走过去。 */
  function poke(s, x, y) {
    const on = (a, tall) => Math.abs(x - a.x) <= 9 && y <= a.y + 5 && y >= a.y - tall, say = (who, a) => G.bus.emit('bath:poke', Object.assign({ x: a.x, y: a.y }, who));
    const guest = B.guests.find((g) => on(g.actor, g.st === 'soak' ? 21 : 26));
    if (guest) { say({ guest }, guest.actor); if (!guest.tub || !B.here(s)) return false; if (!B.bathing) B.look(guest.tub.i); return true; }
    const n = G.npcs.find((o) => o.soak && on(o.actor, 21));
    if (n) { say({ resident: n.res }, n.actor); return B.here(s); }
    const [mx, my] = B.mate ? B.mate.tub.def.seats[B.mate.seat] : [0, 0], him = { x: mx * TILE, y: my * TILE };
    if (B.mate && on(him, 21)) { say({ mate: true }, him); return true; }
    return false;
  }
  /** 这一口下得去泡：空着；客人还在、又没请人的时候，得先招呼。 */
  const free = (s, i) => B.empty(B.tubs[i]) && (B.hands(s) > 0 || !B.guests.some((g) => g.st !== 'gone'));

  const mod = {
    near(p) {
      const s = G.state;
      if (!B.here(s)) return null;
      if (B.bathing) return { kind: 'bath', label: '起来', target: { icon: 'bh_steam', rise: true } };
      if (s.bath.left && !B.beast && G.dist(p.x, p.y, (LEFT.x + 0.5) * TILE, (LEFT.y + 0.5) * TILE) < 26) return { kind: 'bath', label: '捡起来', target: { icon: 'bh_paw', gift: true } };
      const egg = B.doneness(), [q, far] = B.beside(p);
      if (B.guests.some((g) => g.st === 'soak')) return { kind: 'bath', label: !egg ? '放蛋' : egg === 'raw' ? '看着蛋' : '捞蛋', target: { icon: 'bh_egg', egg: egg || 'none' } };      // 招呼客人的时候，动作键管蛋篮
      return q && far < 20 ? { kind: 'bath', label: free(s, q.i) ? '泡一会儿' : '照看这池', target: { icon: 'bh_steam', tub: q.i } } : null;
    },
    act(o) {
      const s = G.state;
      if (o.gift) B.gather(s);
      else if (o.egg === 'none') { if (!B.lower(s)) G.bus.emit('toast', { text: '买蛋的钱不够' }); }
      else if (o.egg === 'raw') G.bus.emit('bath:early', {});
      else if (o.egg) B.lift(s);
      else if (o.tub >= 0) mod.use({ act: 'bath', id: o.tub });
    },
    /** 点中了池边留下的东西：走过去捡。 */
    pick(x, y) {
      if (poke(G.state, x, y)) return true;
      const s = G.state, gx = (LEFT.x + 0.5) * TILE, gy = (LEFT.y + 0.5) * TILE;
      if (!s.bath.left || B.beast || Math.abs(x - gx) > 10 || y < gy - 14 || y > gy + 8) return false;
      S.walk(gx, gy, () => B.gather(s), 12);
      return true;
    },
    use(o) {
      const s = G.state;
      if (o.act === 'build' && o.id === 'bath') { if (!B.level(s)) return false; G.bus.emit('bath:door', {}); return true; }      // 还没起名字的，先起名
      if (o.act !== 'bath') return false;
      B.look(o.id);
      if (free(s, o.id)) B.enter(s, o.id); else G.bus.emit('bath:look', { tub: B.tubs[o.id] });
      return true;
    },
    handy(o) {
      if (o.act === 'build' && o.id === 'bath') return { label: B.title(G.state), late: 6 };
      if (o.act !== 'bath') return null;
      return { label: free(G.state, o.id) ? '泡一会儿' : '照看这池', late: 3 };
    },
  };
  /** 登记给动作键。开局、每天早上各来一回，不会登记两遍。 */
  B.join = () => { if (!S.extras.includes(mod)) S.extras.push(mod); };
  if (G.state) B.init(G.state);                  // 这几份是晚到的：局已经开了，当场补上
})(globalThis.G = globalThis.G || {});
