// 枫桥街上会动的：货船、青蛙、伞、桥洞的回声、扫叶子、敲钟、数渔火。街上的话（M.talks）在 art/maplebook.js，晚到。
(function (G) {
  'use strict';

  const ID = 'maple', { TILE } = G, { did, mark, earn, release, step, recall } = G.Outing, DARK = 18, NIGHT = 19;      // 几点以后敲得了钟、数得着渔火
  const M = (G.Maple = { talks: {}, wet: (s) => ['小雨', '飘雪'].includes(G.Year.sky(s)) });
  const me = (s) => s.towns[ID], past = (s, n) => G.Side.past(s, ID + n), mid = (o) => ({ x: (o.x + 0.5) * TILE, y: (o.y + 0.5) * TILE });
  const say = (text, x = G.player.x / TILE - 0.5, y = G.player.y / TILE - 0.5) => G.bus.emit('town:hello', Object.assign({ text }, mid({ x, y })));

  // ---------- 船 ----------

  const LANE = 21.4;      // 货船走哪一道
  let barge, frogs;
  /** 货船来回跑；她的船挡在前头，它让一让。 */
  function sail(dt) {
    const b = barge, p = G.player, { ride } = G.Outing, dx = p.x / TILE - 0.5 - b.x, ahead = (p.y / TILE - 0.5 - b.y) * b.dir;
    const near = ride && ride.boat && ahead > -1.5 && ahead < 5 && Math.abs(dx) < 2.4, lane = b.y > 11.5 && b.y < 16.5 ? 21 : near ? (dx + b.x > LANE ? 19.6 : 22.4) : LANE;
    b.hey = Math.max(0, (b.hey || 0) - dt);
    if (!near || ahead >= 2.4 || Math.abs(dx) >= 1.2) step(b, b.x, b.y + b.dir, near ? 1.2 : 1.7, dt);
    else if (!b.hey) { b.hey = 8; say('借过借过——', b.x, b.y - 1); }
    if (Math.abs(b.x - lane) > 0.02) step(b, b.x + G.clamp(lane - b.x, -0.6 * dt, 0.6 * dt), b.y, 9, 1);
    if (b.dir > 0 ? b.y > 39.4 : b.y < 4.4) b.dir = -b.dir;
    // 在码头边上了岸，自家的船荡回石阶底下
    const o = !ride && G.map.objects.find((q) => q.act === 'mount');
    if (o && o.x < 23 && o.y > 14.5 && o.y < 21.6) step(o, ...G.TOWNS[ID].out.mount.at, 1.6, dt);
  }
  const THROWN = [{ tofu: 2 }, { wine: 1 }, { coins: 30 }, { sugar: 2 }, { osmanthus: 1 }];
  let echo = 0;
  /** 坐着船钻桥洞：一天头一回喊一声，桥洞慢半拍应一声。 */
  function under(dt, s) {
    const { ride } = G.Outing, p = G.player, now = !!ride && !!ride.boat && G.Outing.below(p.x, p.y);
    if (now && !under.was) {
      G.bus.emit('maple:under', { x: p.x, y: p.y });
      if (!did(s, 'echo', 0) && p.y > 200 && p.y < 260) { mark(s, 'echo', 0); say('喂——'); echo = 0.9; }
    }
    under.was = now;
    if (echo > 0 && (echo -= dt) <= 0) { say(s.day % 2 ? '喂……' : '（桥洞慢了半拍，也喊了一声）', 21, 14); G.bus.emit('maple:echo', {}); }
  }

  // ---------- 青蛙、伞 ----------

  const PADS = [[57, 21], [60, 22], [57, 24], [60, 24], [54, 27], [54, 29], [63, 27], [63, 30], [56, 31], [60, 31], [48, 21], [52, 21], [64, 21], [48, 26], [48, 31], [69, 25]];      // 蹲得下青蛙的荷叶
  function seat(f) {
    const [x, y] = f.pad = G.pick(PADS.filter((q) => frogs.every((g) => g.pad !== q)));
    f.o = release({ kind: 'mpfrog', act: 'frog', goes: 'water', x, y, tall: 6, stands: [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]].map(([u, v]) => ({ x: x + u, y: y + v })) });
  }
  function leap(f) { G.bus.emit('frog:jump', mid(f.o)); recall(f.o); f.o = null; f.t = G.randRange(7, 14); }
  /** 走近了扑通一声，过一会儿换一片叶子冒出来。 */
  function croak(dt) {
    const p = G.player;
    for (const f of frogs) if (!f.o) { if ((f.t -= dt) <= 0) seat(f); } else { const q = mid(f.o); if (p.moving && G.dist(p.x, p.y, q.x, q.y) < 26) leap(f); }
  }
  const shades = new Map();      // 谁头上是哪把伞
  /** 下雨、下雪，街上的人都撑伞；补过的那把要回来以后，她也撑。阿舟不撑。 */
  function shelter(s) {
    const who = M.wet(s) ? G.Town.crowd.map((c) => c.actor).concat(past(s, 2) && !G.Outing.ride && !G.Outing.work ? G.player : []) : [];
    for (const [a, o] of shades) if (!who.includes(a)) { recall(o); shades.delete(a); }
    who.forEach((a, i) => {
      if (shades.has(a)) return;
      const o = release({ kind: 'mpshade', goes: 'both', who: a, v: a === G.player ? 7 : i % 7, tall: 20 });
      Object.defineProperties(o, { x: { get: () => a.x / TILE - 0.5 }, y: { get: () => a.y / TILE - 0.5 } });      // 跟着人走
      shades.set(a, o);
    });
  }

  // ---------- 样样怎么用 ----------

  const GUST = ['一阵风，三堆叶子全散了', '风从山门进来，转了一圈，又白扫了', '叶子自己跑回树底下去了'];
  const swept = (s) => [0, 1, 2].filter((i) => did(s, 'sweep', i)).length;
  /** 扫完三堆，来一阵风。 */
  function sweep(s, o) {
    if (did(s, 'sweep', o.id)) return say('这一堆，刚刚还是一堆', o.x, o.y);
    G.player.act = { type: 'chop', t: 0, dur: 0.3 };
    mark(s, 'sweep', o.id);
    const n = swept(s), p = mid(o);
    G.bus.emit('maple:sweep', Object.assign({ n, id: o.id }, p));
    if (n < 3) return;
    G.bus.emit('maple:gust', p);
    say(GUST[s.day % 3], 52, 9);
    earn(s, { osmanthus: 1, coins: 20 }, p);
  }

  const RING = ['河上的灯，一盏一盏晃过去', '远远一条船，敲了两下船帮，算是应了', '对岸有扇窗开了，又关上', '钟声走了很远，才想起回头'];
  let toll = 0;      // 敲完钟，过多久有人应
  /** 支线等在这儿就讲支线。 */
  const due = (s, who) => { const id = G.Side.due(s, who); if (id) G.Side.play(id); return !!id; };
  /** 夜里敲钟，一晚一下；过一会儿，河上有人应。 */
  function ring(s) {
    if (due(s, 'bell')) return;
    const why = s.clock < DARK ? '白天不敲。摸一摸，凉的' : !past(s, 3) ? (past(s, 2) ? '今晚小沙弥还没数到这儿，明晚再来' : '钟槌拿绳子拴着，结打得很小心') : did(s, 'bell', 0) ? '还在响。贴着手，嗡嗡的' : '';
    if (why) return say(why, 64, 8);
    const { bag } = me(s);
    mark(s, 'bell', 0); toll = 2.6; bag.mpbell = (bag.mpbell || 0) + 1;
    G.bus.emit('maple:bell', { n: bag.mpbell, x: 65 * TILE, y: 8 * TILE });
  }
  function answer(s) { const n = me(s).bag.mpbell; say(RING[n % 4]); earn(s, n % 12 ? { coins: 30, wine: n % 2 } : { coins: 120 }, G.player); }

  // 桥心数渔火（面板在 ui/maple.js）：一晚一回，第二天小馆多两位客人
  M.N = 7;
  M.today = (s) => did(s, 'lamps', 0);
  M.times = (s) => me(s).bag.mplamps || 0;
  M.count = (s) => {
    if (M.today(s)) return false;
    mark(s, 'lamps', 0);
    Object.assign(me(s).bag, { mplamps: M.times(s) + 1, mpnight: s.day });      // mpnight：哪一晚数的
    G.bus.emit('maple:lamps', { n: M.times(s) });
    return true;
  };
  function lamps(s) {
    if (due(s, 'lamps')) return;
    const why = s.clock < 16 ? '白天数不着。夜里再来' : s.clock < NIGHT ? '灯还没亮齐，再等等' : past(s, 4) ? '' : past(s, 3) ? '等他一块儿来了再数' : '一盏，两盏……风一吹，又得从头数';
    if (why) say(why, 21, 13); else G.bus.emit('ui:open', { panel: 'lamps' });
  }
  const SIGN = { 小雨: '明天雨。伞在，人也在', 飘雪: '明天雪。伞上落一层，抖抖就好', 晴天: '明天晴。买伞的，都是替别人买' };      // 伞铺门口挂的牌子

  M.acts = {
    umb: { handy: (s) => (G.Side.due(s, 'umb') ? { label: '还伞' } : { label: '看牌子', late: 5 }), use: (s) => due(s, 'umb') || say(`牌子上写着：${SIGN[G.Year.next(s).sky] || '明天再说'}`, 30.5, 11), call: (s) => (G.Side.due(s, 'umb') ? '去伞铺还伞' : '') },
    bell: {
      handy: (s) => (s.clock >= DARK && !did(s, 'bell', 0) && past(s, 2) ? { label: '敲钟' } : { label: '看看', late: 5 }), use: ring,
      call: (s) => (G.Side.due(s, 'bell') ? '去寺里敲钟' : me(s).open.temple && s.clock >= DARK && past(s, 3) && !did(s, 'bell', 0) ? '敲今晚这一下钟' : ''),
    },
    lamps: {
      handy: (s) => (G.Outing.ride || s.clock < NIGHT || M.today(s) ? null : { label: '数渔火', late: 1 }), use: lamps, mark: () => '',
      call: (s) => (G.Side.due(s, 'lamps') || (past(s, 4) && s.clock >= NIGHT && !M.today(s)) ? '去桥心数渔火' : ''),
    },
    sweep: { handy: (s, o) => (did(s, 'sweep', o.id) ? null : { label: '扫叶子' }), use: sweep, call: (s, o) => (did(s, 'sweep', o.id) ? '' : `帮小沙弥扫院子 ${swept(s)}/3`), mark: () => '' },
    kid: { handy: () => ({ label: '逗逗他', late: 5 }), use: (s, o) => { G.bus.emit('maple:kid', mid(o)); say(G.pick(['小橹把伞翻过来，坐进去：「开船！」', '他拿手指头蘸水，在石板上画了一条船', '「嘎！」他学得比鸭子还像']), o.x, o.y); } },
    frog: { handy: () => ({ label: '逗逗', late: 6 }), use: (s, o) => { const f = frogs.find((q) => q.o === o); if (f) { say(G.pick(['呱。', '它鼓着腮帮子，不理你', '呱——呱。']), o.x, o.y); leap(f); } } },      // 它也许先跳了
    /** 跟船家招招手：一天头一回，他扔过来一样东西。 */
    hail: {
      handy: (s) => ({ label: '招招手', late: did(s, 'hail', 0) ? 6 : 3 }),
      use: (s, o) => {
        const first = !did(s, 'hail', 0);
        say(first ? '「接着——」' : G.pick(['船家抬了抬斗笠', '他指指前头：桥洞矮，忙着呢', '「回头见——」']), o.x, o.y - 1);
        if (first) { mark(s, 'hail', 0); earn(s, THROWN[s.day % THROWN.length], G.player); }
      },
    },
  };
  Object.assign(M, {
    PADS,
    enter(s) {
      shades.clear(); echo = toll = 0; under.was = false;
      barge = release({ kind: 'mpbarge', act: 'hail', icon: 'boat', goes: 'water', x: LANE, y: 9.6, tall: 14, dir: 1 });
      frogs = me(s).open.pond && G.Year.season(s) !== 'winter' ? [1, 2, 3, 4].map(() => ({ t: 0 })) : [];
    },
    tick(dt, s) { if (toll > 0 && (toll -= dt) <= 0) answer(s); sail(dt); under(dt, s); croak(dt); shelter(s); },
  });
})(globalThis.G = globalThis.G || {});
