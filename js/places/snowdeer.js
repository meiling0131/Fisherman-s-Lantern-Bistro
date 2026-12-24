// 云顶镇松林里的小鹿：一开始见人就躲，一天喂一回，五回以后踩着她的脚印走，走近藏着松茸的树就停下来拿鼻子指。不依赖 DOM，样子在 art/snowland.js。
// 吃的放在树桩上，人得走远，或者躲到雪堆后头，它才肯出来；第五回从手心里吃。没有失败：吓跑了，过一会儿又来。
// 喂过几回记在 towns.snow.bag.fed，今天喂过没有、指过哪几处记在 daily.out；它在哪儿、正干什么（D.it）是运行时的，不进存档。
(function (G) {
  'use strict';

  const TILE = G.TILE, TOWN = 'snow', NEED = 5;
  const D = (G.Deer = { NEED, it: null });

  const FEAR = [96, 78, 60, 44, 30];                       // 喂过几回，人走到多近它就跑（像素）
  const FOOD = ['berry', 'veg', 'pinenut'];                // 爱吃的，手边有哪样拿哪样，先拿前头的
  const STUMP = [52, 38], PLATE = [53, 38], BANK = [[47, 38], [48, 38]];      // 放吃的树桩，它站在哪儿吃；躲人的雪堆后头
  const HOME = [[55, 38], [57, 38], [55, 40], [59, 39], [57, 37]], AWAY = [[61, 37], [60, 42], [59, 34], [53, 34], [52, 42], [66, 38]];      // 平时待的几处，躲人的几处
  const START = [5, 12];                                   // 跟熟了以后，在车站边上等她
  const NOSE = [[39, 35], [41, 42], [50, 41], [55, 36], [58, 42], [61, 37], [63, 41], [63, 38], [68, 38], [44, 41]], HIDDEN = 3;      // 松茸藏在哪几棵树底下（树背后看不见的不算），一天藏几处
  const PACE = { graze: 22, come: 46, flee: 120, run: 108 };      // 走多快（像素/秒）
  const SCENT = 110, NEAR = 34, LOST = 250, STEPS = 4;     // 离多近闻得见；跟到多近算跟上了；落下多远就从近处冒出来；跟着的时候隔开几个脚印
  const NAMES = (D.NAMES = ['松果', '麻团']);
  const ATE = ['它只露出两只耳朵', '嚼两口，看你一眼', '它没跑，退了两步，又回来了', '吃完了，还舔了舔树桩'];      // 头四回各是什么样

  const { did, mark } = G.Outing, me = (s) => s.towns[TOWN];
  const mid = (t) => t * TILE + 8, far = (a, b) => G.dist(a.x, a.y, b.x, b.y), tile = G.Actor.tileOf;
  const at = ([x, y]) => ({ x: mid(x), y: mid(y) });

  /** 喂过几回；跟熟了没有；叫什么。 */
  D.fed = (s) => me(s).bag.fed || 0;
  D.tame = (s) => !!me(s).said.deer;
  D.name = (s) => NAMES[me(s).said.name || 0];
  /** 手边有什么它爱吃的。 */
  D.food = (s) => FOOD.find((it) => G.Town.have(s, it) > 0) || '';
  let hid = { key: '', list: [] };
  /** 今天松茸藏在哪几处，一天一换。它每一帧都在闻，算过就记着。 */
  const spots = (s) => { const key = `${s.day}:${me(s).open.pine}`; if (hid.key !== key) hid = { key, list: G.Outing.sown(s, TOWN, { pine: NOSE }, HIDDEN, 9) }; return hid.list; };
  /** 还没指出来的几处：[{ i, x, y }]。 */
  D.left = (s) => spots(s).filter((q) => !did(s, 'nose', q.i));

  // ---------- 摆上地图 ----------

  /** 刚到镇上：它自己，还有今天指过、还没摘的松茸。松林还没去得了，就等开了那天再出来。 */
  D.enter = (s) => {
    D.it = null;
    if (me(s).open.pine) arrive(s);
  };
  /** 指出来的一朵松茸，摘法跟地上长的一样。 */
  const cap = (q) => G.Outing.release({ kind: 'wild', act: 'wild', icon: 'matsutake', item: 'matsutake', each: 1, i: 'nose' + q.i, x: q.x, y: q.y, tall: 6, flat: true, stands: beside(q) });
  const beside = (q) => G.TownMap.at([q.x, q.y], [q.x - 1, q.y], [q.x + 1, q.y], [q.x, q.y + 1]);
  function arrive(s) {
    const p = at(D.tame(s) ? START : HOME[s.day % HOME.length]);
    D.it = { a: G.Actor.create('deer', p.x, p.y), o: G.Outing.release({ kind: 'deer', act: 'deer', icon: 'deer', id: 0, x: 0, y: 0, tall: 12, flat: true }), mode: D.tame(s) ? 'follow' : 'graze', pose: 'stand', t: 2, bait: null, spot: null, prints: [] };
    settle();
    for (const q of spots(s)) if (did(s, 'nose', q.i) && !did(s, 'wild', 'nose' + q.i)) cap(q);
  }
  /** 地图上那样东西挪到它脚下。 */
  function settle() {
    const { a, o } = D.it, t = tile(a);
    o.x = Math.round(a.x - 8) / TILE; o.y = Math.round(a.y - 8) / TILE;
    if (!o.stands || o.stands[0].x !== t.x || o.stands[0].y !== t.y) o.stands = beside(t).concat({ x: t.x, y: t.y - 1 });
  }

  // ---------- 喂 ----------

  /** 树桩上能做什么：fed 今天喂过了，none 手边没吃的，hand 今天从手里喂，lay 放吃的，tame 早跟熟了。 */
  const step = (s) => (D.tame(s) ? 'tame' : did(s, 'deer', 0) ? 'fed' : !D.food(s) ? 'none' : D.fed(s) >= NEED - 1 ? 'hand' : 'lay');
  const say = (text, q = G.player) => G.bus.emit('town:hello', { x: q.x, y: q.y, text });
  function feed(s) {
    const d = D.it, it = D.food(s), how = step(s);
    if (how === 'none') return say('它爱吃沙棘、蔬菜、松子，手边一样都没有');
    if (how === 'fed') return say(d.bait ? '先走远点，它才肯出来' : '树桩舔得干干净净');
    if (how === 'tame') return say('坐一会儿，雪从树上滑下来一块');
    if (how === 'hand') { d.bait = { it, hand: true, x: G.player.x, y: G.player.y }; d.mode = 'come'; return say('别动，手伸平'); }
    G.Town.hand(s, it, 1);
    mark(s, 'deer', 0);
    me(s).bag.fed = D.fed(s) + 1;
    d.bait = { it };
    G.bus.emit('deer:lay', { it, x: mid(STUMP[0]), y: mid(STUMP[1]) });
  }
  /** 吃完了。第五回是从手心里吃的：从此跟着她走。 */
  function ate(s) {
    const d = D.it, { bait } = d, n = D.fed(s);
    d.bait = null; d.mode = 'graze'; d.t = 3;
    if (!bait.hand) return G.bus.emit('deer:ate', { n, x: d.a.x, y: d.a.y, text: ATE[n - 1] });
    G.Town.hand(s, bait.it, 1);
    mark(s, 'deer', 0);
    me(s).bag.fed = NEED;
    d.mode = 'follow'; d.prints = [];
    G.bus.emit('deer:ate', { n: NEED, x: d.a.x, y: d.a.y, text: '手心痒痒的，热乎乎的' });
    G.Outing.tell(s, G.Outing.wants(s, 'deer'));
  }

  // ---------- 它自己 ----------

  const go = (d, to, speed) => { d.a.speed = speed; return G.Actor.goTo(d.a, G.map, to.x, to.y); };
  const look = (d, q) => { if (Math.abs(q.x - d.a.x) > 2) d.a.dir = q.x < d.a.x ? 'left' : 'right'; };
  /** 人藏好了没有：蹲在雪堆后头，没在动。 */
  const hidden = (p) => { const t = tile(p); return !p.moving && BANK.some(([x, y]) => x === t.x && y === t.y); };
  const scary = (s, p, more = 0) => !hidden(p) && far(D.it.a, p) < FEAR[Math.min(D.fed(s), FEAR.length - 1)] + more;

  const WILD = {
    /** 在老地方转悠，低头找吃的；树桩上有吃的就过去。 */
    graze(d, s, p, dt) {
      if (scary(s, p)) return startle(d, p);
      if (d.bait) { d.mode = 'come'; d.t = 0.8; return; }
      if (d.a.path) return;
      d.pose = Math.floor(d.t) % 4 === 1 ? 'look' : 'graze';
      if ((d.t -= dt) > 0) return;
      const to = G.pick(HOME);
      d.t = G.randRange(3, 7);
      go(d, { x: to[0], y: to[1] }, PACE.graze);
    },
    /** 竖起耳朵愣一下，再跑。 */
    alert(d, s, p, dt) {
      d.pose = 'alert'; look(d, p);
      if ((d.t -= dt) > 0) return;
      const safe = FEAR[Math.min(D.fed(s), FEAR.length - 1)] + 50;
      const to = AWAY.map(([x, y]) => ({ x, y, off: G.dist(mid(x), mid(y), p.x, p.y), run: G.dist(mid(x), mid(y), d.a.x, d.a.y) })).filter((q) => q.run > TILE)
        .sort((q, r) => (r.off > safe) - (q.off > safe) || q.run - r.run).find((q) => go(d, q, PACE.flee));
      d.mode = to ? 'flee' : 'peek'; d.t = 2;
    },
    flee(d) { if (!d.a.path) { d.mode = 'peek'; d.t = 2; } },
    /** 躲在远处探头看，人走开了才回来。 */
    peek(d, s, p, dt) {
      d.pose = 'look'; look(d, p);
      if (scary(s, p)) return startle(d, p);
      if ((d.t -= dt) <= 0 && !scary(s, p, 20)) { d.mode = 'graze'; d.t = 0; }
    },
    /** 往吃的那儿凑：走几步，停一停。从手里吃的时候，人一动它就站住。 */
    come(d, s, p, dt) {
      const { hand, x, y } = d.bait, to = hand ? palm(p) : { x: PLATE[0], y: PLATE[1] };
      if (hand && G.dist(p.x, p.y, x, y) > 30) { d.bait = null; d.mode = 'graze'; d.t = 0; return; }
      if (hand ? p.moving : scary(s, p)) { if (!hand) return startle(d, p); G.Actor.stop(d.a); d.pose = 'alert'; d.t = 1; return; }
      if ((d.t -= dt) > 0) { d.pose = 'look'; look(d, p); G.Actor.stop(d.a); return; }
      if (far(d.a, { x: mid(to.x), y: mid(to.y) }) < 2) { G.Actor.stop(d.a); d.mode = 'eat'; d.t = hand ? 2 : 2.6; look(d, hand ? p : at(STUMP)); return; }
      if (d.t < -1.6) { d.t = 0.7; return; }
      if (!d.a.path && !go(d, to, PACE.come)) { d.bait = null; d.mode = 'graze'; }
    },
    eat(d, s, p, dt) {
      d.pose = 'eat';
      if (!d.bait.hand && scary(s, p)) return startle(d, p);
      if (d.bait.hand && p.moving) { d.mode = 'come'; d.t = 1; return; }
      if ((d.t -= dt) <= 0) ate(s);
    },
  };
  function startle(d, p) {
    G.Actor.stop(d.a);
    d.mode = 'alert'; d.t = 0.35; look(d, p);
    G.bus.emit('deer:start', { x: d.a.x, y: d.a.y });
  }
  /** 伸着手的人，它站在哪一格吃：从哪边来，就在哪边。 */
  const palm = (p) => { const t = tile(p); return G.Map.standTile(G.map, { stands: beside(t).slice(1).concat(t) }, D.it.a.x, D.it.a.y); };

  const PAL = {
    /** 踩着她的脚印走，跟阿舟一样，见 places/town.js；闻见松茸了就自己跑过去。 */
    follow(d, s, p, dt) {
      if (scent(d, s, p)) return;
      if (far(d.a, p) > NEAR * 4) { d.mode = 'run'; d.t = 0; return; }
      const { a } = d;
      a.moving = G.Town.tail(a, d.prints, p, STEPS, G.Actor.SPEED.player * p.boost, dt);
      if (a.moving) { a.anim += dt; a.still = 0; } else a.still += dt;
      d.pose = a.moving ? 'walk' : a.still > 5 ? 'graze' : 'stand';
    },
    /** 落下了：找着路跑回来；落得太远，就从近处的树后头冒出来。 */
    run(d, s, p, dt) {
      if (scent(d, s, p)) return;
      if (far(d.a, p) <= NEAR) { G.Actor.stop(d.a); d.mode = 'follow'; d.prints = []; return; }
      if ((d.t -= dt) > 0 && d.a.path) return;
      d.t = 0.5;
      if (far(d.a, p) > LOST) appear(d, p);
      const t = tile(p);
      go(d, t, PACE.run * Math.max(1, p.boost));
    },
    /** 往藏着松茸的那棵树跑。 */
    sniff(d, s) {
      if (d.a.path) return;
      const q = d.spot;
      d.mode = 'point'; d.pose = 'nose'; d.t = 0;
      look(d, at([q.x, q.y]));
      mark(s, 'nose', q.i);
      d.cap = cap(q);
      G.bus.emit('deer:point', { x: mid(q.x), y: mid(q.y) });
    },
    /** 低着头，拿鼻子指。摘了就蹦一下，跟回来；人走远了也跟回来，那一朵还在那儿。 */
    point(d, s, p, dt) {
      d.pose = 'nose';
      const got = !G.map.objects.some((o) => o.act === 'wild' && o.i === d.cap.i);
      d.t = far(d.a, p) > SCENT * 2 ? d.t + dt : 0;
      if (!got && d.t < 3) return;
      if (got) G.bus.emit('deer:glad', { x: d.a.x, y: d.a.y });
      d.spot = null; d.mode = 'run'; d.t = 0;
    },
  };
  function scent(d, s, p) {
    const off = (o) => far(p, at([o.x, o.y])), q = D.left(s).filter((o) => off(o) < SCENT).sort((a, b) => off(a) - off(b))[0];      // 看她离得近不近：她走远了，它不自己留下来闻
    if (!q) return false;
    const by = G.Map.standTile(G.map, { stands: beside(q).slice(1) }, d.a.x, d.a.y);
    if (!by || !go(d, by, PACE.run * Math.max(1, p.boost))) return false;
    d.spot = q; d.mode = 'sniff';
    return true;
  }
  /** 从她近处走得过来的地方冒出来，离着十来步。 */
  function appear(d, p) {
    const t = tile(p);
    for (const r of [9, 8, 7, 6, 5, 4]) for (const [x, y] of [[-r, 0], [r, 0], [0, r], [0, -r], [-r, 2], [r, 2], [-r, -2], [r, -2]]) {
      const q = { x: t.x + x, y: t.y + y };
      if (!G.Map.walkable(G.map, q.x, q.y) || G.Map.isWater(G.map, q.x, q.y)) continue;
      const path = G.Path.find(G.map, q.x, q.y, t.x, t.y);
      if (path && path.length < r + 6) { G.Actor.place(d.a, q.x, q.y); return; }
    }
    G.Actor.place(d.a, t.x, t.y);
  }

  D.tick = (dt, s) => {
    if (!me(s).open.pine) return;
    if (!D.it) arrive(s);                                  // 松林刚去得了
    const d = D.it, p = G.player;
    if (G.Outing.run && D.tame(s)) { d.pose = 'look'; look(d, p); d.mode = 'run'; G.Actor.stop(d.a); return settle(); }      // 她滑坡的时候，它在上头看着，滑完了自己跑下来
    (D.tame(s) ? PAL : WILD)[d.mode](d, s, p, dt);
    if (d.a.path) { G.Actor.update(d.a, G.map, dt); d.pose = 'walk'; }
    settle();
  };

  /** 躲在雪堆后头等的时候，眼睛往树桩那边偏，它出来了看得见。 */
  D.eye = () => (D.it && D.it.bait && !D.it.bait.hand && hidden(G.player) ? { x: 40, y: 0 } : null);

  // ---------- 动作键、大按钮 ----------

  const antler = (s) => D.tame(s) && G.Outing.wants(s, 'deer');      // 叼着一只角来了
  const nut = () => G.map.objects.find((o) => o.act === 'wild' && FOOD.includes(o.item));
  const lead = ({ x, y }, label, obj) => (obj ? { x, y, label, obj } : { x, y, label });
  D.acts = {
    stump: {
      handy: (s) => ({ tame: { label: '坐坐', late: 6 }, fed: { label: '看看', late: 6 }, none: { label: '看看', late: 4 }, hand: { label: '伸手' }, lay: { label: '放吃的' } }[step(s)]),
      use: (s) => feed(s),
      call: (s) => {
        const how = step(s);
        if (D.it.bait) return D.it.bait.hand ? '别动，等它过来' : hidden(G.player) ? '等它出来' : '躲到雪堆后头';
        return how === 'hand' || how === 'lay' ? `喂小鹿 ${D.fed(s)}/${NEED}` : how === 'none' && nut() ? '捡松子，喂小鹿' : '';
      },
      lead: (s, o) => {
        if (D.it.bait) return lead(D.it.bait.hand || hidden(G.player) ? G.player : at(BANK[1]), D.acts.stump.call(s, o));      // 藏好了、伸着手，就别再挪
        const q = step(s) === 'none' && nut();
        return q ? lead(at([q.x, q.y]), D.acts.stump.call(s, o), q) : null;
      },
      mark: (s) => (['hand', 'lay'].includes(step(s)) ? 'berry' : ''),
    },
    deer: {
      handy: (s) => (antler(s) ? { label: '看看' } : D.tame(s) ? { label: '摸摸', late: 9 } : null),
      use: (s) => (antler(s) ? G.Outing.tell(s, antler(s)) : D.tame(s) ? pet(s) : say('它跑得比你快。先把吃的放下')),
      call: (s) => {
        if (!D.tame(s)) return '';
        if (antler(s)) return `看看${D.name(s)}叼着什么`;
        const n = D.left(s).length;
        return n || D.it.mode === 'point' ? `跟${D.name(s)}找松茸 ${HIDDEN - n}/${HIDDEN}` : '';
      },
      lead: (s, o) => {
        if (antler(s)) return null;
        if (D.it.mode === 'point') return lead(at([D.it.spot.x, D.it.spot.y]), '摘松茸', G.map.objects.find((q) => q.i === D.it.cap.i));
        const q = D.it.spot || D.left(s).sort((a, b) => far(G.player, at([a.x, a.y])) - far(G.player, at([b.x, b.y])))[0];
        return q ? lead(at([q.x, q.y]), D.acts.deer.call(s, o)) : null;
      },
      mark: (s) => (antler(s) ? 'gift' : D.it.mode === 'point' ? 'matsutake' : ''),
    },
  };
  const PET = ['耳朵抖了一下，没躲', '它拿脸蹭了蹭你的手', '鼻子凉凉的，湿的', '它打了个喷嚏，喷你一手雪'];
  let petted = 0;
  /** 摸摸它：一天头一回，毛里抖出一颗松子。 */
  function pet(s) {
    const { a } = D.it, first = !did(s, 'pet', 0);
    look(D.it, G.player);
    if (first) { mark(s, 'pet', 0); G.Outing.earn(s, { pinenut: 1 }, a); }
    G.bus.emit('deer:pet', { x: a.x, y: a.y, text: first ? '毛里抖出来一颗松子' : PET[petted++ % PET.length] });
  }
})(globalThis.G = globalThis.G || {});
