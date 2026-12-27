// 稀罕的鱼汛：河里有水车、海里有起网机以后，寻常的鱼有机器捞着，普通的汛就不来了；老周只替她盯难得一见的几样。不依赖 DOM。
// 两样都有了才换：光有一架一级水车，顶不上一天两趟的汛，换早了反倒断货。
// 学《潜水员戴夫》的金枪鱼派对：事先来信，平时难得一见。哪天来、几点、在哪儿、来谁、来几波，头天打烊时就定好写进存档，日结、日程、大按钮、指路和真来的那一趟，读的是同一份。
// state.run = {
//   from 从哪天起只来稀罕的（0 还照旧来普通的，见 village/events.js）, told 老周交代过了没有, last 上一趟是哪天, n 来过几趟, bag 三类洗牌袋里还没来的,
//   plan 定好的那一趟（没有是 null）= { day 哪天, key 早上 'am' | 下午 'pm', at 几点, kind 'river' | 'sea', cls 时令稀客 'season' | 远海来的 'sea' | 少见的 'few' | 给鱼宴备料的小汛 'feast',
//          waves [[鱼, 几条]…], king 压轴的是不是旗鱼, out 放出来几波了, got 抓到几条了, rung 歇着的时候叫过她了 },
//   seen { 只有汛里才有的鱼 -> 哪天头一回到手 }, news 头一回到手、还没给她看的, lost 没赶上、还没跟她说的 { sp, n 替她留下几条, who 谁拦的, kind } }
(function (G) {
  'use strict';

  const E = G.Events, TILE = G.TILE, center = (t) => t * TILE + 8;

  // ---------- 四种新鱼、四道菜：只有稀罕的汛里才有 ----------

  G.addFood('run', {
    fish: {
      daoyu: { name: '刀鱼', zones: [], tier: 1, hand: 0, cruise: 1.2, flee: 3.6, alert: 2.5, from: 6, to: 24, count: 0, len: 15, cm: 32 },
      shiyu: { name: '鲥鱼', zones: [], tier: 1, hand: 0, cruise: 1.3, flee: 3.8, alert: 2.5, from: 6, to: 24, count: 0, len: 14, cm: 50 },
      sisai: { name: '四鳃鲈', zones: [], tier: 1, hand: 0, cruise: 0.8, flee: 3.0, alert: 2.5, from: 6, to: 24, count: 0, len: 11, cm: 18 },
      wuyu: { name: '乌鱼', zones: [], tier: 1, hand: 0, cruise: 1.4, flee: 4.0, alert: 2.5, from: 6, to: 24, count: 0, len: 16, cm: 55, salt: true },
    },
    recipes: {
      daoyu_wonton: { name: '刀鱼馄饨', tier: 2, needs: { daoyu: 1, veg: 1 }, time: 12, price: 180, style: 'stew' },
      shiyu_steam: { name: '清蒸鲥鱼', tier: 2, needs: { shiyu: 1, spice: 1 }, time: 12, price: 185, style: 'stew' },
      sisai_soup: { name: '秋风鲈鱼羹', tier: 2, needs: { sisai: 1, veg: 1 }, time: 12, price: 175, style: 'stew' },
      wuyu_roe: { name: '炭烤乌鱼子', tier: 2, needs: { wuyu: 1, spice: 1 }, time: 12, price: 180, style: 'heat' },
    },
  });
  /** 只有汛里才有的鱼、拿它做的菜：不自动卖，不拿去凑数，谁也不会来要，点了名才做。 */
  E.only = (id) => (G.FISH[id] || G.RECIPES[id] || {}).town === 'run';
  const dishOf = (E.dishOf = (sp) => G.RECIPE_ORDER.find((id) => G.RECIPES[id].needs[sp]));

  // ---------- 什么时候来、来谁 ----------

  const CHANCE = 1 / 3, MOST = 5;                    // 一天有多大机会；最久隔几天
  const CLASSES = ['season', 'sea', 'few'];
  const SEASON = (E.SEASON = { spring: 'daoyu', summer: 'shiyu', autumn: 'sisai', winter: 'wuyu' });
  const FAR = ['hairtail', 'croaker', 'flyfish', 'urchin', 'grouper'], KING = 'sailfish', FEW = ['lobster', 'tuna', 'trout'];
  const RIVER = ['daoyu', 'shiyu', 'sisai', 'trout'];              // 走河里的；别的都走海边
  const MANY = { season: [2, 3], few: [2, 3], sea: [3, 4], feast: [4, 5] }, LEAST = 6;      // 一波几条（有听涛再多一条）；一趟最少几条
  const WAVE = { gap: 8.5, each: 1.1, most: 5, tail: 14 };      // 一波和一波隔几秒，一波里一条和一条隔几秒、最多几条（备料的小汛有听涛会到六条，晚散一秒，不碍事），末一条从露面到游远要几秒
  const SLOT = { am: [50, 60], pm: [91, 99.6] };     // 早上、下午各从几点到几点，一格十分钟：连早市都没开门；三点十分，午市的客人十天有九天走光了
  const LATE = 0.5;                                  // 人在外头，等她这么久（游戏小时）
  const GLOW = 3;                                    // 抓到一条，渔火添多少
  const TOP = 1.9;                                   // 大个头顶多是常见尺寸的几倍，见 village/fishing.js
  const CHASE = { river: ['crucian', 'carp', 'bass', 'catfish'], sea: ['sardine', 'sardine', 'bream', 'tuna'] };      // 追着鱼群来的大家伙，下标是渔具的档
  const WHERE = { river: '河边', sea: '海边' };
  // 从哪儿露面、到哪儿散，离中线（离岸）几格；站位跟前那一段慢下来：[从哪, 到哪, 一秒几格]
  const WAY = {
    river: { from: 8.5, end: 27, lane: [0.95, 0.45], v: 3.4, slow: [18.4, 26.8, 0.72] },
    sea: { from: 3, end: 28, lane: [31.35, 0.2], v: 3.8, slow: [13, 24.6, 0.95] },
  };
  /** 站在哪儿等：河边、海边。 */
  E.STAND = { river: { x: 13, y: 21 }, sea: { x: 19, y: 30 } };
  const SOON = (E.SOON = 0.6), WAKE = 0.4;           // 提前多久说快来了、把歇着的她叫起来（游戏小时）
  const TOUCH = 17;                                  // 手指离鱼这么近就算点中（像素）

  E.blank = () => ({ from: 0, told: 0, last: 0, n: 0, bag: [], plan: null, seen: {}, news: [], lost: null });
  /** 今天起是不是只来稀罕的了。 */
  E.rare = (s) => s.run.from > 0 && s.day >= s.run.from;
  /** 今天定好的那一趟，来过了也算；没有返回 null。 */
  E.today = (s) => (E.rare(s) && s.run.plan && s.run.plan.day === s.day ? s.run.plan : null);
  /** 今天还没过去的那一趟（正来着的也是）。 */
  E.due = (s) => { const p = E.today(s); return p && !s.daily.fired[p.key] ? p : null; };
  /** 快来了，或者正来着：该往岸边去了。 */
  E.soon = (s) => { const p = E.due(s); return p && s.clock >= p.at - SOON ? p : null; };
  /** 头天晚上看水色：明天要来的稀客。鱼宴备料的小汛不算稀客。 */
  E.omen = (s) => { const p = s.run.plan; return p && p.day === s.day + 1 ? p : null; };
  /** 几波的汛，从头到尾多久（游戏小时）。 */
  E.lasts = (waves) => (WAVE.gap * (waves - 1) + WAVE.each * (WAVE.most - 1) + WAVE.tail) / G.SEC_PER_HOUR;

  /** 水车、起网机都转着，手上有叉子了：稀罕的鱼空手抓不住。 */
  const ready = (s) => s.buildings.wheel > 0 && s.buildings.net > 0 && G.tool(s).tier > 0;
  /** 那一天的骰子：同一天每次掷都一样。 */
  const dice = (day, salt) => G.dice(Math.floor(G.hash2(day, salt) * 4294967296) >>> 0);
  /** 这种鱼来了有没有用：渔具抓得住，灶台上也做得出。只有汛里才有的，抓到就会做。 */
  const useful = (s, sp) => G.FISH[sp].tier <= G.tool(s).tier && (E.only(sp) || G.RECIPE_ORDER.some((id) => G.RECIPES[id].needs[sp] && G.Cooking.unlocked(s, id)));
  /** 这一类那天能来谁。远海的要长鱼叉。 */
  const guests = (s, cls, day) => ({ season: [SEASON[G.Year.season(s, day)]].filter(Boolean), sea: G.tool(s).tier > 1 ? FAR : [], few: FEW }[cls].filter((sp) => useful(s, sp)));

  /**
   * 下一趟轮到哪一类：换了季头一趟一定是当季的，一年到头四样都见得着，头一回没抓着的这一季里还来；别的从洗牌袋里摸。
   * 返回 [哪一类, 袋里还剩什么]，谁都来不了是空串。
   */
  function draw(s, day, rnd) {
    const r = s.run, can = CLASSES.filter((c) => guests(s, c, day).length), wash = (list) => G.shuffle(list, rnd), now = G.Year.season(s, day);
    if (can.includes('season') && (!r.n || G.Year.season(s, r.last) !== now || !r.seen[SEASON[now]])) {
      return ['season', r.bag.includes('season') ? r.bag.filter((c) => c !== 'season') : r.bag.concat(wash(['sea', 'few']))];      // 袋里已经没有它了：算提前摸走了下一袋的
    }
    const bag = r.bag.some((c) => can.includes(c)) ? r.bag.slice() : wash(CLASSES), cls = bag.find((c) => can.includes(c)) || '';
    if (cls) bag.splice(bag.indexOf(cls), 1);
    return [cls, bag];
  }
  /** 排一趟：哪一类、有谁、几波（只会是两波或三波）。early 是只排早上。 */
  function plan(s, day, cls, fish, n, early, rnd) {
    const [few, many] = MANY[cls], list = G.shuffle(fish, rnd), kind = cls === 'feast' ? G.Feast.run(s).kind : RIVER.includes(list[0]) ? 'river' : 'sea';
    const same = cls === 'feast' ? list : list.filter((sp) => RIVER.includes(sp) === (kind === 'river')), waves = [];
    for (let i = 0; i < n; i++) waves.push([same[i % same.length], few + Math.floor(rnd() * (many - few + 1))]);
    for (let i = 0; G.sum(waves.map((w) => w[1])) < LEAST; i++) waves[i % n][1] = many;
    if (G.has(s, 'tide')) for (const w of waves) w[1]++;              // 听涛添在每一波里，波数不动：玩的人说一趟两三波就够了
    const key = early || rnd() < 0.5 ? 'am' : 'pm', [from, to] = SLOT[key], slots = Math.floor(to - from - E.lasts(n) * 6 + 1e-6) + 1;
    const at = (from + Math.floor(rnd() * slots)) / 6, king = cls === 'sea' && rnd() < 0.3 && useful(s, KING) ? 1 : 0;
    return { day, key, at, kind, cls, waves, king, out: 0, got: 0, rung: 0 };
  }
  /** 第 day 天（明天，或者今天）来不来，来的话记下来。同一份存档，什么时候算都一样。 */
  function decide(s, day) {
    const r = s.run, rnd = dice(day, 71), fest = G.Year.fest(s, day), dragon = !!(fest && fest.run), wish = (day === s.day ? s.daily.wish : s.wish) === 'fish';
    const luck = rnd(), more = rnd(), must = dragon || wish || !r.n || day - r.last >= MOST;
    if (!must && luck >= CHANCE * (G.Cards.has(s, 'run') ? 2 : 1)) return null;
    const [cls, bag] = draw(s, day, rnd);
    if (!cls) return null;
    const him = s.tale.from > 0 && !s.tale.home && G.Year.nth(s, day) >= G.Year.DAYS;            // 他回来那天，下午要去渡口等
    return { bag, plan: plan(s, day, cls, guests(s, cls, day), dragon || more < 0.4 ? 3 : 2, dragon || wish || him, rnd) };
  }
  function book(s, q) { if (q) Object.assign(s.run, { plan: q.plan, bag: q.bag, last: q.plan.day, n: s.run.n + 1 }); }

  /** 打烊的时候：今天那趟还没来就睡了，算没赶上；再定明天的。 */
  E.settle = (s) => {
    const p = E.due(s);
    if (p) over(s, p);
    if (!s.run.from || s.day + 1 < s.run.from) return;
    s.run.plan = null;
    book(s, decide(s, s.day + 1));
  };
  /** 每天早上：半夜完工的机器，明天起换规矩；鱼宴快到了，今天又没有稀客，就来一趟主题鱼的小汛。存档时会拿一份副本先走一遍，只许改传进来的 s。 */
  E.morning = (s) => {
    if (!s.run.from && ready(s)) s.run.from = s.day + 1;
    const f = E.rare(s) && !E.today(s) && G.Feast.phase(s) === 'prep' && G.Feast.run(s);
    if (!f) return;
    const rnd = dice(s.day, 89);
    s.run.plan = plan(s, s.day, 'feast', f.fish, rnd() < 0.4 ? 3 : 2, false, rnd);
  };
  /** 读档时：坏了的收拾干净；还没有这一格的时候存的，两样机器早就转着，当天起就是新规矩。 */
  E.clean = (s) => {
    const r = s.run, p = r.plan, fish = (sp) => !!G.FISH[sp];
    const sound = p && Array.isArray(p.waves) && p.waves.length > 0 && p.waves.every((w) => Array.isArray(w) && fish(w[0]) && w[1] > 0) && WAY[p.kind] && SLOT[p.key] && [p.day, p.at, p.out, p.got].every(Number.isFinite);
    if (!sound) r.plan = null;
    r.bag = r.bag.filter((c) => CLASSES.includes(c));
    r.news = r.news.filter(fish);
    for (const sp of Object.keys(r.seen)) if (!fish(sp)) delete r.seen[sp];
    if (!r.lost || !fish(r.lost.sp)) r.lost = null;
    if (r.from || !ready(s)) return;
    r.from = s.day;
    const q = decide(s, s.day);
    if (q && s.clock < q.plan.at) book(s, q);
  };

  // ---------- 来了 ----------

  let queue = [];                       // 还没露面的：{ at 第几秒, sp, wave, big, k, run }

  /** 压轴的那条：个头一定够今天货船要的。自己长不到那么大的，由追着鱼群来的大家伙收尾。 */
  function closing(s, p) {
    const need = Math.max(G.Boat.size(s), ...s.daily.boat.list.map((o) => o.cm || 0)), last = p.waves[p.waves.length - 1][0];
    const fit = (sp) => Math.round(G.FISH[sp].cm * TOP) >= need, sp = p.king ? KING : fit(last) ? last : CHASE[p.kind][G.tool(s).tier];
    return { sp, k: Math.min(TOP, Math.max(G.randRange(1.5, TOP), need / G.FISH[sp].cm)) };
  }
  function begin(s, p) {
    const way = WAY[p.kind], waves = p.waves.map(([sp, n]) => ({ sp, n, got: 0 })), last = waves.length - 1, end = closing(s, p);
    if (end.sp !== waves[last].sp) waves[last].n++;                  // 追来的那条，算在末一波里
    queue = [];
    waves.forEach((w, i) => {
      if (i < p.out) return;                                         // 存档以前已经放出来过的
      const lane = way.lane[0] + way.lane[1] * G.random(), phase = G.random() * 6;
      for (let k = 0; k < w.n; k++) {
        const fin = i === last && k === w.n - 1, off = [-0.28, 0.24, -0.02, 0.36][k % 4];
        queue.push({
          at: (i - p.out) * WAVE.gap + k * WAVE.each, wave: i, sp: fin ? end.sp : w.sp, big: fin || G.chance(G.Fishing.bigChance(s)), k: fin ? end.k : 0,
          run: { kind: p.kind, wave: i, lane: lane + off, v: way.v, slow: way.slow, end: way.end, phase: phase + k },
        });
      }
    });
    E.run = { rare: true, cls: p.cls, kind: p.kind, t: 0, dur: E.lasts(waves.length - p.out) * G.SEC_PER_HOUR, total: G.sum(waves.map((w) => w.n)), caught: p.got, streak: 0, best: 0, waves, wave: p.out };
    G.bus.emit('run:start', { kind: p.kind, rare: true, cls: p.cls, sp: waves[p.out].sp, waves: waves.length });
  }
  function release(c) {
    const { from } = WAY[c.run.kind], { lane } = c.run;
    const [x, y] = c.run.kind === 'sea' ? [center(from), center(lane)] : [center(G.Map.riverCenter(from) + lane), center(from)];
    G.Fishing.add(c.sp, x, y, { big: c.big, k: c.k, run: c.run });
  }
  /** 水里剩下的不等人了，自己游走。 */
  const drift = () => { for (const f of G.fish) if (f.run) f.out = true; };
  /** 这一趟过去了。抓着了报个数；一条没抓着算没赶上：当班的渔夫替她拦下两三条，回头说一声。 */
  function over(s, p) {
    const run = E.run;
    s.daily.fired[p.key] = 1;
    E.run = null; queue = [];
    drift();
    if (p.got) return run && G.bus.emit('run:end', { rare: true, caught: p.got, total: run.total, best: 0, waves: run.waves });
    const hand = s.residents.find((r) => r.job === 'fisher'), sp = p.waves[0][0], n = hand ? 2 + Math.floor(dice(p.day, 97)() * 2) : 0;
    if (n) { G.stow(s, sp, n); G.Auto.log(s, 'fisher', n); meet(s, sp); }
    s.run.lost = { sp, n, who: hand ? hand.name : '', kind: p.kind };
  }

  /** 每帧一次。还照旧来普通的汛时返回 false，归 village/events.js 管。 */
  E.tide = (dt, s) => {
    const r = s.run;
    if (!r.from && ready(s)) r.from = s.day + 1;
    if (!E.rare(s) || (E.run && !E.run.rare)) return false;
    if (r.lost && !G.Town.at) { const e = r.lost; r.lost = null; G.bus.emit('run:lost', e); }
    const p = E.due(s);
    if (p && !p.rung && G.Sim.resting && s.clock >= p.at - WAKE) { p.rung = 1; G.Sim.wake('run', `快来${G.ITEMS[p.waves[0][0]].name}了，去${WHERE[p.kind]}等着`); }
    if (p && !E.run && s.clock >= p.at) {
      const wait = p.at + LATE + (p.out * WAVE.gap) / G.SEC_PER_HOUR;       // 存档时放到一半的，接着往下放
      if (s.clock > wait || p.out >= p.waves.length) over(s, p);
      else if (!G.Town.at) begin(s, p);
    }
    const run = E.run;
    if (!run) return true;
    if (!p) { E.run = null; queue = []; drift(); return true; }          // 没了着落（日子换了）：作罢
    run.t += dt;
    while (queue.length && queue[0].at <= run.t) {
      const c = queue.shift();
      if (c.wave >= p.out) {
        p.out = c.wave + 1; run.wave = c.wave;
        if (run.t > 1) G.bus.emit('run:wave', { i: c.wave, n: run.waves.length, sp: c.sp, kind: run.kind });
      }
      release(c);
    }
    if (!queue.length && !G.fish.some((f) => f.run && !f.out)) over(s, p);
    return true;
  };
  /** 出门去了：正来着的那一趟就算过去。 */
  E.quit = (s) => { const p = E.run && E.run.rare && E.due(s); if (p) over(s, p); };

  // ---------- 岸边：动作键、手指、箭头都认得它们（登记给 base/sim.js 的 S.extras） ----------

  /** 游到哪儿了：河里看行，海里看列。 */
  const gone = (f) => (f.run.kind === 'sea' ? f.x : f.y) / TILE;
  const loose = (f) => f.run && f.run.slow && !f.out && !G.Fishing.hidden(f);
  const visit = (p) => { const at = E.STAND[p.kind]; return { x: center(at.x), y: center(at.y), label: WHERE[p.kind] }; };
  E.shore = {
    /** 手指点在它身边就算点中：隔得远先走过去，出手带上提前量，见 base/sim.js 的 hunt。 */
    pick: (x, y) => {
      const f = E.run && E.run.rare && G.Fishing.nearest(x, y, TOUCH, loose);
      if (f) G.Sim.navigate({ fish: f });
      return !!f;
    },
    /** 圈里最快要游走的那条；不在圈里、可已经到了跟前这一段的，走过去抓。 */
    near: (p) => {
      if (!E.run || !E.run.rare) return null;
      const r = G.tool(G.state).range * TILE - 2, list = G.fish.filter(loose).sort((a, b) => gone(b) - gone(a));
      const at = (f) => G.dist(p.x, p.y, f.x, f.y), here = list.find((f) => at(f) <= r), far = !here && !p.steer && list.find((f) => at(f) <= r + 4 * TILE && gone(f) > f.run.slow[0] + 1);
      const f = here || far;
      return f ? { kind: here ? 'fish' : 'far', label: '叉' + f.def.name, target: f } : null;
    },
    guide: (s) => {
      const p = E.soon(s), to = p && visit(p);
      return to && (G.dist(G.player.x, G.player.y, to.x, to.y) < 2.5 * TILE ? { hush: true } : to);
    },
  };

  /** 只有汛里才有的鱼，头一回到手：记下来，那道菜跟着就会做了。 */
  function meet(s, sp) {
    const r = s.run;
    if (!E.only(sp) || r.seen[sp]) return;
    r.seen[sp] = s.day;
    r.news.push(sp);
    s.known[dishOf(sp)] = 1;
  }
  /** 稀罕的汛里抓到一条。一波一条不漏，多送一条。 */
  E.land = (s, f) => {
    const run = E.run, w = f.run && run.waves[f.run.wave];
    if (!w) return;                                  // 平常就在水里的，不算这一趟的
    run.caught++; w.got++; s.run.plan.got++;
    G.Glow.add(s, GLOW);
    meet(s, f.sp);
    if (w.got < w.n) return;
    G.addItem(s, w.sp, 1, true);
    G.bus.emit('run:bonus', { sp: w.sp, wave: f.run.wave, x: f.x, y: f.y });
  };
})(globalThis.G = globalThis.G || {});
