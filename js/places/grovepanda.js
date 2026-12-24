// 竹林里那只熊猫的规矩。她挖出笋来，它慢吞吞地过来坐下，前掌抓住一头：可以一人一头地拔，不抢就当是送它的。送过几回，它天天给她推一根大的出来。
// 画在 art/grovepanda.js；话在 places/grove.js 的 talks 里。记在 towns.grove.bag：fed 送过几回, tug 拔过几回（单数回她赢，双数回它赢）；今天做过的记在 daily.out
(function (G) {
  'use strict';

  const TILE = G.TILE, TOWN = 'grove', AREA = 'wood';
  const mid = (t) => t * TILE + 8, tile = (q) => ({ x: Math.floor(q.x / TILE), y: Math.floor(q.y / TILE) }), at = ([x, y]) => ({ x: mid(x), y: mid(y) }), far = (a, b) => G.dist(a.x, a.y, b.x, b.y);
  const me = (s) => s.towns[TOWN], { did, mark } = G.Outing;

  /** it 是它眼下的样子：{ a 会走的那个, o 地图上那样东西, mode 在忙什么, pose 画成什么样, t 还要多久, pull 拔到几成, prey 地上那根笋, big 它推来的那根大的 }。运行时的，不进存档。 */
  const P = (G.Panda = { it: null });
  P.NEED = 4;                          // 送过几回，就跟她熟了
  P.NAMES = ['饭团', '歇歇'];
  P.GIFT = 3;                          // 它推来的那根大的，顶几份
  const TUGS = 2;                      // 一天跟她抢几根

  // ---------- 竹林里的地方（格） ----------
  const HOME = [[8, 33], [10, 34], [6, 34], [9, 31]];      // 空地上爱坐的几处
  const DEN = [4, 40];                 // 睡觉的地方，大的那根也从这儿推出来
  const LAY = [8, 34];                 // 推到这儿
  const EDGE = { x: 18, y: 23 };       // 竹林在这一格往西、往南

  const PACE = { walk: 17, trot: 44 }, CLOSE = 58;       // 走多快（像素/秒）；离笋这么近，就又慢下来
  const SIT = 5;                       // 抓住了一头，她不拔，等几秒就开吃
  const PULL = 0.21, SLACK = 0.03;     // 拽一下多几成，不拽的时候一秒溜回去几成
  const FLOP = 0.72;                   // 轮到它赢的那回：拔到这儿，它往上头一躺
  const TIME = { eat: 7, tumble: 1.5, flop: 2.2, stare: 4, rest: 5 };
  // 没事的时候：一样一样换着来，[样子, 最少几秒, 最多几秒]
  const LAZE = [['sit', 3, 6], ['scratch', 2.2, 3.4], ['sit', 2, 4], ['look', 1.4, 2.4], ['roll', 1.5, 1.5], ['lounge', 4, 7], ['sit', 2, 3], ['walk', 0, 0]];
  const PATS = ['它没躲，也没理你', '毛比看着的扎手', '它打了个嗝，竹子味的', '它往你这边挪了挪，占了你的位子'];

  P.fed = (s) => me(s).bag.fed || 0;
  P.tame = (s) => P.fed(s) >= P.NEED && me(s).said.name > 0;
  P.name = (s) => P.NAMES[me(s).said.bear ? 1 : 0];
  /** 拔河比到几比几：{ her, bear }。 */
  P.score = (s) => { const n = me(s).bag.tug || 0; return { her: Math.ceil(n / 2), bear: Math.floor(n / 2) }; };
  P.asleep = () => !!P.it && P.it.pose === 'sleep';
  const tugs = (s) => (did(s, 'tug', 0) ? 1 : 0) + (did(s, 'tug', 1) ? 1 : 0);
  const drowsy = (s) => (s.clock >= 13 && s.clock < 14.6) || s.clock >= 19 || s.clock < 6.5, night = (s) => s.clock >= 19;

  // ---------- 摆到地图上 ----------
  let pits = [];                       // 地上还有哪几处笋没挖，少了一处就是刚挖出来的
  const holes = () => G.map.objects.filter((o) => o.act === 'dig');
  const beside = (t) => G.TownMap.at([t.x, t.y + 1], [t.x - 1, t.y], [t.x + 1, t.y], [t.x, t.y - 1]).filter((q) => G.Map.walkable(G.map, q.x, q.y));
  P.enter = (s) => { P.it = null; pits = []; if (me(s).open[AREA]) arrive(s); };
  function arrive(s) {
    const p = at(drowsy(s) ? DEN : HOME[s.day % HOME.length]);
    P.it = { a: G.Actor.create('panda', p.x, p.y), o: G.Outing.release({ kind: 'panda', act: 'panda', icon: 'groveshoot', x: 0, y: 0, tall: 14, flat: true }), mode: drowsy(s) ? 'nap' : 'idle', pose: 'sit', t: 1, turn: s.day, pull: 0, prey: null, big: null };
    pits = holes();
    settle();
  }
  function settle() {
    const { a, o } = P.it, t = tile(a), side = a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : o.side;
    o.x = (a.x - 8) / TILE; o.y = (a.y - 8) / TILE; o.side = side;
    if (!o.stands || !o.at || o.at.x !== t.x || o.at.y !== t.y) { o.at = t; o.stands = beside(t); }
  }
  const go = (d, to, speed) => { d.a.speed = speed; return G.Actor.goTo(d.a, G.map, to[0], to[1]); };
  const look = (d, q) => { if (Math.abs(q.x - d.a.x) > 2) d.a.dir = q.x < d.a.x ? 'left' : 'right'; };
  const say = (text, q = P.it.a) => G.bus.emit('town:hello', { x: q.x, y: q.y - 6, text });
  const emit = (name, more) => G.bus.emit('panda:' + name, Object.assign({ x: P.it.a.x, y: P.it.a.y }, more));

  // ---------- 地上那根笋 ----------

  /** 刚挖过的坑边上，还带出来一根：它闻着味就来了。 */
  function smell(s) {
    const left = holes(), dug = pits.find((o) => !left.some((q) => q.i === o.i));
    pits = left;
    const d = P.it;
    if (!dug || d.prey || d.big || night(s) || tugs(s) >= TUGS || ['eat', 'flop'].includes(d.mode)) return;
    const her = tile(G.player), off = (q) => far(at(q), d.a) + (q[0] === her.x ? 1e4 : 0);      // 坐到她对面去
    const seat = [dug.x + 1, dug.x - 1].map((x) => [x, dug.y]).filter(([x, y]) => G.Map.walkable(G.map, x, y)).sort((a, b) => off(a) - off(b)).find((q) => go(d, q, PACE.trot));
    if (!seat) return;
    d.prey = G.Outing.release({ kind: 'shoot', act: 'shoot', icon: 'groveshoot', x: dug.x, y: dug.y, tall: 6, flat: true, side: seat[0] > dug.x ? 1 : -1, stands: G.TownMap.at([dug.x * 2 - seat[0], dug.y], [dug.x, dug.y + 1], [dug.x, dug.y - 1], [dug.x, dug.y]).filter((q) => G.Map.walkable(G.map, q.x, q.y)) });
    d.seat = seat; d.mode = 'come'; d.pull = 0;
    emit('smell', { x: mid(dug.x), y: mid(dug.y) });
  }
  const clear = (d) => { if (d.prey) G.Outing.recall(d.prey); d.prey = null; };
  /** 这一根有了着落，记一笔。 */
  function count(s) { mark(s, 'tug', tugs(s)); me(s).bag.tug = (me(s).bag.tug || 0) + 1; }
  /** 归它了：坐着一层一层撕了皮啃。 */
  function feast(d) { clear(d); G.Actor.stop(d.a); d.mode = 'eat'; d.t = TIME.eat; }
  function ate(s) {
    const d = P.it, first = !did(s, 'fed', 0);
    if (first) { mark(s, 'fed', 0); me(s).bag.fed = P.fed(s) + 1; }
    d.mode = 'idle'; d.pose = 'lounge'; d.t = TIME.rest;
    emit('ate', { n: P.fed(s), first });
  }

  /** 拽一下。单数回她赢，它抱着个空往后滚；双数回，眼看要赢了，它往上头一躺。 */
  function tug(s) {
    const d = P.it, hers = !((me(s).bag.tug || 0) % 2);
    d.pull = Math.min(1, d.pull + PULL); d.t = SIT;
    G.Actor.face(G.player, d.a.x, d.a.y);
    emit('pull', { k: d.pull });
    if (hers && d.pull >= 1) {
      count(s); clear(d);
      d.mode = 'tumble'; d.t = TIME.tumble;
      G.Outing.earn(s, { groveshoot: 2 }, { x: G.player.x, y: G.player.y });
      emit('tumble');
    } else if (!hers && d.pull >= FLOP) {
      count(s); clear(d);
      d.mode = 'flop'; d.t = TIME.flop;
      emit('flop');
    }
  }
  /** 没等它到，先捡起来了：它坐下来，看着她。 */
  function snatch(s) {
    const d = P.it;
    count(s); clear(d); G.Actor.stop(d.a);
    G.Outing.earn(s, { groveshoot: 1 }, { x: G.player.x, y: G.player.y });
    d.mode = 'stare'; d.pose = 'stare'; d.t = TIME.stare; look(d, G.player);
    emit('stare');
  }

  // ---------- 它自己 ----------

  const DO = {
    /** 坐着、挠肚子、打滚、仰着；隔一阵挪个地方。 */
    idle(d, s) {
      if (d.a.path || d.t > 0) return;
      if (drowsy(s)) { d.mode = 'nap'; return; }
      const [pose, least, most] = LAZE[d.turn++ % LAZE.length];
      if (pose === 'walk') { go(d, HOME[(d.turn >> 3) % HOME.length], PACE.walk); d.pose = 'sit'; d.t = 0.5; return; }
      d.pose = pose; d.t = G.randRange(least, most);
    },
    /** 走回老地方，趴下。 */
    nap(d, s) {
      if (!drowsy(s)) { d.mode = 'idle'; d.pose = 'look'; d.t = 2; return; }
      if (d.a.path || d.t > 0) return;
      if (far(d.a, at(DEN)) < 10) { d.pose = 'sleep'; return; }
      d.pose = 'sit'; d.t = 0.6;
      if (!go(d, DEN, PACE.walk * 1.6)) d.pose = 'sleep';
    },
    /** 远的时候颠着跑，近了又慢下来，像是才想起来自己是熊猫。 */
    come(d) {
      const to = at(d.seat), off = far(d.a, to);
      if (off < 5) { G.Actor.stop(d.a); d.mode = 'hold'; d.pose = 'hold'; d.t = SIT; d.pull = 0; look(d, at([d.prey.x, d.prey.y])); emit('hold'); return; }
      d.a.speed = off > CLOSE ? PACE.trot : PACE.walk * 1.5;
      if (!d.a.path && !go(d, d.seat, d.a.speed)) { clear(d); d.mode = 'idle'; d.t = 0; }
    },
    /** 抓着一头。她拽，它就往后仰；她不拽，它就当是给它的。 */
    hold(d, s, dt) {
      d.pull = Math.max(0, d.pull - SLACK * dt);
      d.pose = d.pull > 0.02 ? 'tug' : 'hold';
      if (d.t <= 0) feast(d);
    },
    flop(d) { d.pose = 'flop'; if (d.t <= 0) feast(d); },
    /** 头三秒撕皮，后头是啃。 */
    eat(d, s) { d.pose = d.t > TIME.eat - 3 ? 'peel' : 'eat'; if (d.t <= 0) ate(s); },
    tumble(d) { d.pose = 'roll'; if (d.t <= 0) { d.mode = 'idle'; d.pose = 'lounge'; d.t = 3; } },
    stare(d) { look(d, G.player); if (d.t <= 0) { d.mode = 'idle'; d.pose = 'sit'; d.t = 2; } },
    /** 从竹子后头推一根大的出来，推到空地当中，坐到边上。 */
    push(d, s) {
      if (d.big) { const k = d.a.dir === 'left' ? -1 : 1; d.big.x = (d.a.x - 8) / TILE + k * 0.8; d.big.y = (d.a.y - 8) / TILE + 0.12; }
      if (d.a.path) { d.pose = 'push'; return; }
      Object.assign(d.big, { x: LAY[0], y: LAY[1], stands: beside({ x: LAY[0], y: LAY[1] }), act: 'bigshoot' });
      d.mode = 'offer'; d.pose = 'sit'; look(d, G.player);
      emit('gift', { name: P.name(s) });
    },
    offer(d) { d.pose = Math.floor(d.t) % 6 === 0 ? 'look' : 'sit'; if (!d.big) { d.mode = 'idle'; d.t = 2; } },
  };
  const inside = (p) => p.x < EDGE.x * TILE && p.y > EDGE.y * TILE;
  /** 跟熟了的：她一进竹林，今天那根大的就推出来。 */
  function fetch(s) {
    const d = P.it;
    if (!P.tame(s) || me(s).said.name === s.day || did(s, 'big', 0) || d.big || d.prey || !['idle', 'nap'].includes(d.mode) || night(s) || !inside(G.player)) return;
    const to = [LAY[0] - 1, LAY[1]];
    G.Actor.stop(d.a);
    if (far(d.a, at(DEN)) > 40 && far(G.player, at(DEN)) > 120) G.Actor.place(d.a, DEN[0], DEN[1]);      // 她看不见的时候，早就回窝里去了
    if (!go(d, to, PACE.trot * 0.7)) return;
    d.big = G.Outing.release({ kind: 'bigshoot', act: '', icon: 'groveshoot', x: d.o.x, y: d.o.y, tall: 14, flat: true });
    d.mode = 'push';
  }

  P.tick = (dt, s) => {
    if (!me(s).open[AREA]) return;
    if (!P.it) arrive(s);                                  // 竹林刚去得了
    const d = P.it;
    d.t -= dt;
    smell(s); fetch(s);
    DO[d.mode](d, s, dt);
    if (d.a.path) { G.Actor.update(d.a, G.map, dt); if (d.mode !== 'push') d.pose = 'walk'; }
    settle();
  };

  // ---------- 动作键、大按钮 ----------

  const given = (s) => did(s, 'fed', 0), loafing = () => ['idle', 'nap', 'stare', 'tumble'].includes(P.it.mode);
  const can = (s) => !given(s) && loafing() && !P.it.big && G.Town.have(s, 'groveshoot') > 0;
  const word = (s) => G.Outing.wants(s, 'panda');
  P.acts = {
    panda: {
      handy: (s) => (word(s) ? { label: '看看它' } : P.it.mode === 'hold' ? { label: '让给它', late: 2 } : can(s) ? { label: '给一根' } : { label: P.tame(s) ? '摸摸' : '看看', late: 6 }),
      use(s) {
        const d = P.it;
        if (word(s)) return G.Outing.tell(s, word(s));
        if (d.mode === 'hold') { count(s); return feast(d); }
        if (can(s)) { G.Town.hand(s, 'groveshoot', 1); look(d, G.player); emit('give'); return feast(d); }
        if (d.mode === 'eat') return say('它抱紧了，斜着看你一眼');
        if (P.asleep()) return say('肚子一起一伏的，叫不醒');
        if (!P.tame(s)) return say(given(s) ? '它吃饱了，不认得你了' : '它坐着。它看着你手里。没有笋，它又坐着');
        say(PATS[(d.pats = (d.pats || 0) + 1) % PATS.length]);
        emit('pat');
      },
      call: (s) => (word(s) ? '看看那只熊猫' : can(s) && !P.tame(s) ? `给熊猫一根笋 ${P.fed(s)}/${P.NEED}` : ''),
      mark: (s) => (word(s) ? 'chat' : can(s) && !P.tame(s) ? 'groveshoot' : ''),
    },
    shoot: {
      handy: () => ({ label: P.it.mode === 'hold' ? '拽！' : '捡起来' }),
      use: (s) => (P.it.mode === 'hold' ? tug(s) : P.it.prey && snatch(s)),
      call: () => (P.it.mode === 'hold' ? `跟它拔 ${Math.min(9, Math.round(P.it.pull * 10))}/10` : '等它过来抢'),
      lead: () => (P.it.mode === 'hold' ? null : { x: G.player.x, y: G.player.y, label: '等它过来抢' }),
      mark: () => '',
    },
    bigshoot: {
      handy: () => ({ label: '抱走' }),
      use(s, o) {
        const d = P.it;
        G.Outing.recall(o); d.big = null;
        mark(s, 'big', 0);
        G.Outing.earn(s, { groveshoot: P.GIFT }, { x: mid(LAY[0]), y: mid(LAY[1]) });
        say(P.fed(s) % 2 ? '它拍拍肚子，回去接着睡' : '它等你走了才肯动。不是送，是搁那儿的', d.a);
        d.mode = 'idle'; d.pose = 'sit'; d.t = 2;
      },
      call: () => '抱走那根大的',
    },
  };
})(globalThis.G = globalThis.G || {});
