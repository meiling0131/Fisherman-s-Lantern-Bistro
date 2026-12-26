// 竹林里那只熊猫。她挖出笋来，它坐到对面抓住一头：能拔，不抢就当送它的；送熟了，天天给她推根大的。
// 记在 towns.grove.bag：fed 送过几回, tug 拔过几回（单数回她赢，双数回它赢）
(function (G) {
  'use strict';

  const TILE = G.TILE, SHOOT = 'groveshoot', { did, mark, earn, release, recall, wants, tell } = G.Outing, { place, goTo, stop, face } = G.Actor;
  const at = ([x, y]) => ({ x: x * TILE + 8, y: y * TILE + 8 }), far = (a, b) => G.dist(a.x, a.y, b.x, b.y), me = (s) => s.towns.grove, free = ([x, y]) => G.Map.walkable(G.map, x, y);
  const spots = (...list) => G.TownMap.at(...list.filter(free)), around = (x, y) => spots([x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]);

  // it：a 会走的那个, o 地图上那样东西, mode 在忙什么, t 还要几秒, pull 拔到几成, prey 地上那根笋, big 它推来的
  const P = (G.Panda = { it: null, NEED: 4, NAMES: ['饭团', '歇歇'], GIFT: 3 });      // 送几回就熟，大的顶几份
  const HOME = [[8, 33], [10, 34], [6, 34], [9, 31]], DEN = [4, 40], LAY = [8, 34];      // 爱坐哪儿、在哪儿睡、大的推到哪儿
  const WALK = 17, TROT = 44, SIT = 5;      // 走多快；她不拔，等几秒就开吃
  const LAZE = [['sit', 3, 6], ['scratch', 2.2, 3.4], ['sit', 2, 4], ['look', 1.4, 2.4], ['roll', 1.5, 1.5], ['lounge', 4, 7], ['sit', 2, 3], ['walk', 0, 0]];
  const PATS = ['它没躲，也没理你', '毛比看着的扎手', '它打了个嗝，竹子味的'];

  P.fed = (s) => me(s).bag.fed || 0;
  P.tame = (s) => P.fed(s) >= P.NEED && me(s).said.name > 0;
  P.name = (s) => P.NAMES[me(s).said.bear ? 1 : 0];
  P.score = (s) => { const n = me(s).bag.tug || 0; return { her: Math.ceil(n / 2), bear: Math.floor(n / 2) }; };
  P.asleep = () => !!P.it && P.it.pose === 'sleep';
  const tugs = (s) => did(s, 'tug', 0) + did(s, 'tug', 1), night = (s) => s.clock >= 19, drowsy = (s) => (s.clock >= 13 && s.clock < 14.6) || night(s) || s.clock < 6.5 || (!!P.it && P.it.lull > 0);

  const set = (mode, t, pose) => Object.assign(P.it, { mode, t }, pose && { pose });
  const go = (d, to, speed) => { d.a.speed = speed; return goTo(d.a, G.map, ...to); };
  const look = (d, x) => { if (Math.abs(x - d.a.x) > 2) d.a.dir = x < d.a.x ? 'left' : 'right'; };
  const say = (text) => G.bus.emit('town:hello', { x: P.it.a.x, y: P.it.a.y - 6, text });
  const emit = (name, more) => G.bus.emit('panda:' + name, { x: P.it.a.x, y: P.it.a.y, ...more });

  const DOZE = 90;      // 听人念完书，睡多久（秒）
  /** 有人在窝边念书：放下手上的，回窝里睡一阵。正忙着吃、忙着抢的，先不理。 */
  P.lull = () => {
    const d = P.it;
    if (!d || !['idle', 'nap', 'stare', 'tumble', 'offer'].includes(d.mode)) return;
    d.lull = DOZE;
    if (d.mode !== 'nap') { stop(d.a); set('nap', 0); }
  };

  // ---------- 摆到地图上 ----------
  let pits = [];      // 还没挖的坑：少了一处，就是刚挖的
  const holes = () => G.map.objects.filter((o) => o.act === 'dig');
  P.enter = (s) => { P.it = null; if (me(s).open.wood) arrive(s); };
  function arrive(s) {
    const { x, y } = at(drowsy(s) ? DEN : HOME[s.day % 4]);
    P.it = { a: G.Actor.create('panda', x, y), o: release({ kind: 'panda', act: 'panda', icon: SHOOT, x: 0, y: 0, tall: 14, flat: true }), mode: 'idle', pose: 'sit', t: 1, turn: s.day, pull: 0, prey: null, big: null };
    pits = holes();
    settle();
  }
  function settle() {
    const { a, o } = P.it, x = Math.floor(a.x / TILE), y = Math.floor(a.y / TILE);
    Object.assign(o, { x: (a.x - 8) / TILE, y: (a.y - 8) / TILE, side: { left: -1, right: 1 }[a.dir] || o.side });
    if (o.on !== x + y * 99) { o.on = x + y * 99; o.stands = around(x, y); }
  }

  // ---------- 地上那根笋 ----------
  /** 刚挖过的坑边上还带出来一根。一天抢两根。 */
  function smell(s) {
    const d = P.it, left = holes(), dug = pits.find((o) => !left.some((q) => q.i === o.i));
    pits = left;
    if (!dug || d.prey || d.big || night(s) || tugs(s) > 1 || ['eat', 'flop'].includes(d.mode)) return;
    const { x, y } = dug, her = Math.floor(G.player.x / TILE), off = (q) => far(at(q), d.a) + (q[0] === her ? 1e4 : 0);
    const seat = [[x + 1, y], [x - 1, y]].filter(free).sort((a, b) => off(a) - off(b)).find((q) => go(d, q, TROT));
    if (!seat) return;
    d.prey = release({ kind: 'shoot', act: 'shoot', icon: SHOOT, x, y, tall: 6, flat: true, side: seat[0] - x, stands: spots([x * 2 - seat[0], y], [x, y + 1], [x, y - 1], [x, y]) });
    Object.assign(d, { seat, mode: 'come', pull: 0 });
    emit('smell', at([x, y]));
  }
  function done(s) { mark(s, 'tug', tugs(s)); me(s).bag.tug = (me(s).bag.tug || 0) + 1; clear(); }
  const clear = () => { const d = P.it; if (d.prey) recall(d.prey); d.prey = null; };
  const feast = () => { clear(); stop(P.it.a); set('eat', 7); };
  function ate(s) {
    const first = !did(s, 'fed', 0);
    if (first) { mark(s, 'fed', 0); me(s).bag.fed = P.fed(s) + 1; }
    set('idle', 5, 'lounge');
    emit('ate', { n: P.fed(s), first });
  }
  /** 拽一下。它要赢的那回，眼看不行了，就往上头一躺。 */
  function tug(s) {
    const d = P.it, hers = !((me(s).bag.tug || 0) % 2), p = G.player;
    d.pull = Math.min(1, d.pull + 0.21); d.t = SIT;
    face(p, d.a.x, d.a.y);
    emit('pull', { k: d.pull });
    if (d.pull < (hers ? 1 : 0.72)) return;
    done(s);
    if (hers) { set('tumble', 1.5, 'roll'); earn(s, { [SHOOT]: 2 }, p); } else set('flop', 2.2, 'flop');
    emit(d.mode);
  }
  function snatch(s) {
    done(s); stop(P.it.a);
    earn(s, { [SHOOT]: 1 }, G.player);
    set('stare', 4, 'stare'); emit('stare');
  }

  // ---------- 它自己 ----------
  const DO = {
    idle(d, s) {
      if (d.a.path || d.t > 0) return;
      if (drowsy(s)) { d.mode = 'nap'; return; }
      const [pose, least, most] = LAZE[d.turn++ % LAZE.length];
      if (most) { d.pose = pose; d.t = G.randRange(least, most); } else go(d, HOME[(d.turn >> 3) % 4], WALK);
    },
    nap(d, s) {
      if (!drowsy(s)) return set('idle', 2, 'look');
      if (!d.a.path && d.t <= 0) { d.t = 0.6; d.pose = far(d.a, at(DEN)) < 10 || !go(d, DEN, 27) ? 'sleep' : 'sit'; }
    },
    come(d) {
      const off = far(d.a, at(d.seat));
      if (off < 5) { stop(d.a); set('hold', SIT, 'hold'); look(d, at([d.prey.x, 0]).x); return emit('hold'); }
      d.a.speed = off > 58 ? TROT : 26;
      if (!d.a.path && !go(d, d.seat, d.a.speed)) { clear(); set('idle', 0); }
    },
    hold(d, s, dt) {
      d.pull = Math.max(0, d.pull - 0.03 * dt);
      d.pose = d.pull > 0.02 ? 'tug' : 'hold';
      if (d.t <= 0) feast();
    },
    flop(d) { if (d.t <= 0) feast(); },
    eat(d, s) { d.pose = d.t > 4 ? 'peel' : 'eat'; if (d.t <= 0) ate(s); },
    tumble(d) { if (d.t <= 0) set('idle', 3, 'lounge'); },
    stare(d) { look(d, G.player.x); if (d.t <= 0) set('idle', 2, 'sit'); },
    push(d, s) {
      const { a, big } = d, [x, y] = LAY;
      if (a.path) { d.pose = 'push'; big.x = (a.x - 8) / TILE + (a.dir === 'left' ? -0.8 : 0.8); big.y = (a.y - 6) / TILE; return; }
      Object.assign(big, { x, y, stands: around(x, y), act: 'bigshoot' });
      set('offer', 0); look(d, G.player.x);
      emit('gift', { name: P.name(s) });
    },
    offer(d) { d.pose = Math.floor(d.t) % 6 ? 'sit' : 'look'; },
  };
  /** 熟了的：她一进竹林，今天那根大的就推出来。 */
  function fetch(s) {
    const d = P.it, p = G.player, den = at(DEN);
    if (!P.tame(s) || me(s).said.name === s.day || did(s, 'big', 0) || d.big || d.prey || !['idle', 'nap'].includes(d.mode) || night(s) || p.x > 18 * TILE || p.y < 23 * TILE) return;
    stop(d.a);
    if (far(d.a, den) > 40 && far(p, den) > 120) place(d.a, ...DEN);
    if (!go(d, [LAY[0] - 1, LAY[1]], 31)) return;
    d.big = release({ kind: 'bigshoot', act: '', icon: SHOOT, x: d.o.x, y: d.o.y, tall: 14, flat: true });
    d.mode = 'push';
  }
  P.tick = (dt, s) => {
    if (!me(s).open.wood) return;
    if (!P.it) arrive(s);
    const d = P.it;
    d.t -= dt; d.lull = Math.max(0, (d.lull || 0) - dt);
    smell(s); fetch(s);
    DO[d.mode](d, s, dt);
    if (d.a.path) { G.Actor.update(d.a, G.map, dt); if (d.mode !== 'push') d.pose = 'walk'; }
    settle();
  };

  // ---------- 动作键、大按钮 ----------
  const can = (s) => !did(s, 'fed', 0) && ['idle', 'nap', 'stare', 'tumble'].includes(P.it.mode) && !P.it.big && G.Town.have(s, SHOOT) > 0, asks = (s) => can(s) && !P.tame(s);
  const word = (s) => wants(s, 'panda'), held = () => P.it.mode === 'hold';
  P.acts = {
    panda: {
      handy: (s) => (word(s) ? { label: '看看它' } : held() ? { label: '让给它', late: 2 } : can(s) ? { label: '给一根' } : { label: P.tame(s) ? '摸摸' : '看看', late: 6 }),
      use(s) {
        const d = P.it, w = word(s);
        if (w) return tell(s, w);
        if (held()) { done(s); return feast(); }
        if (can(s)) { G.Town.hand(s, SHOOT, 1); look(d, G.player.x); emit('give'); return feast(); }
        if (d.mode === 'eat') return say('它抱紧了，斜着看你一眼');
        if (P.asleep()) return say('肚子一起一伏的，叫不醒');
        if (!P.tame(s)) return say(did(s, 'fed', 0) ? '它吃饱了，不认得你了' : '它坐着。它看着你手里。没有笋，它又坐着');
        say(PATS[(d.pats = (d.pats || 0) + 1) % 3]);
        emit('pat');
      },
      call: (s) => (word(s) ? '看看那只熊猫' : asks(s) ? `给熊猫一根笋 ${P.fed(s)}/${P.NEED}` : ''),
      mark: (s) => (word(s) ? 'chat' : asks(s) ? SHOOT : ''),
    },
    shoot: {
      handy: () => ({ label: held() ? '拽！' : '捡起来' }),
      use: (s) => (held() ? tug(s) : P.it.prey && snatch(s)),
      call: () => (held() ? `跟它拔 ${Math.min(9, Math.round(P.it.pull * 10))}/10` : '等它过来抢'),
      lead: () => (held() ? null : { x: G.player.x, y: G.player.y, label: '等它过来抢' }),
      mark: () => '',
    },
    bigshoot: {
      handy: () => ({ label: '抱走' }),
      use(s, o) {
        recall(o); P.it.big = null;
        mark(s, 'big', 0);
        earn(s, { [SHOOT]: P.GIFT }, at(LAY));
        say(P.fed(s) % 2 ? '它拍拍肚子，回去接着睡' : '它等你走了才肯动。不是送，是搁那儿的');
        set('idle', 2, 'sit');
      },
      call: () => '抱走那根大的',
    },
  };
})(globalThis.G = globalThis.G || {});
