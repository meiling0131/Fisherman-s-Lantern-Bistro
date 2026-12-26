// 一天里自己会来的事：鱼汛、馋猫、旅行团，还有快到饭点时的一声提醒。不依赖 DOM。
// 这儿的鱼汛是普通的，天天来；水车、起网机都转起来以后换成稀罕的，见 village/shoal.js。
// 正在发生的都是运行时的（G.Events.run / cat / tour）；今天来过没有记在 state.daily.fired。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const E = (G.Events = { run: null, cat: null, tour: null });
  const center = (t) => t * TILE + 8;
  let map = null;

  /** 每天早上（以及读档时）重新开始。 */
  E.init = (m, s) => {
    map = m;
    E.run = null; E.tour = null; E.cat = null;
    if (!G.Sim.extras.includes(E.shore)) G.Sim.extras.unshift(E.shore);
    if (s.cat.home) E.cat = newCat(G.pick(NAPS), 'home');
  };

  // ---------- 鱼汛 ----------

  // 前 26 秒里一小群一小群地来，一群 school 条；连抓 every 条多送一条
  const RUN = { dur: 36, spread: 26, count: 28, more: 8, school: 4, every: 5 };
  const ROW = [-0.3, 0.26, -0.04, 0.38];     // 一群里每条鱼错开多少（格）
  const LATE = 1;                       // 错过钟点这么久就不补了（游戏小时）
  // 下标是渔具的档：来的都是手上抓得住的；最后一条大个头是 big
  const RIVER = [
    { pool: { crucian: 3, shrimp: 1 }, big: 'crucian' },
    { pool: { crucian: 1, shrimp: 1, carp: 2 }, big: 'carp' },
    { pool: { carp: 2, bass: 2 }, big: 'bass' },
    { pool: { carp: 1, bass: 2, catfish: 2 }, big: 'catfish' },
  ];
  const SEA = [
    null,
    { pool: { sardine: 1 }, big: 'sardine' },
    { pool: { sardine: 2, bream: 2 }, big: 'bream' },
    { pool: { sardine: 1, bream: 2, squid: 1 }, big: 'bream' },
  ];
  let coming = [];                      // 这一汛还没露面的鱼：{ at 第几秒, sp, big, school, off }

  /** 今天的鱼汛：[{ key, at 几点 }]。同一天每次算都一样。fair 是端午，或者昨晚河灯上许了愿：一早多一趟。 */
  function schedule(day, card, fair) {
    const list = day === 1 ? [{ key: 'am', at: 9.8 }]
      : [{ key: 'am', at: 8.3 + 1.5 * G.hash2(day, 11) }, { key: 'pm', at: 15 + 0.8 * G.hash2(day, 23) }];      // 都在开门以前过完；下午那趟，等午市的客人走得差不多
    if (fair) list.unshift({ key: 'fair', at: 7.4 });
    if (card === 'run') list.unshift({ key: 'early', at: 7.2 });
    return list;
  }
  const today = (s) => schedule(s.day, G.Cards.has(s, 'run') && 'run', G.Year.run(s) || G.Fest.run(s)).map((r) => (r.key === 'am' && s.daily.early ? { key: r.key, at: r.at - s.daily.early } : r));      // 早市开门早，鱼汛也早
  E.runTimes = (day, card) => schedule(day, card).map((x) => x.at);
  /** 这一汛走河里还是海边。鱼宴快到了，就走主题鱼那一路。 */
  function route(s, key) {
    const feast = G.Feast.run(s);
    return feast ? feast.kind : key === 'pm' && s.day >= 3 && G.tool(s).tier > 0 ? 'sea' : 'river';
  }

  /** 今天的日程，早的在前：{ kind: 'boat' | 'run' | 'lunch' | 'dinner' | 'book', from, to }；鱼汛、订桌没有 to，各多一个 sea（稀罕的再多一个 rare，就是定好的那一趟）、note。 */
  E.timetable = (s) => {
    const list = G.Hours.of(s).filter((m) => !G.Hours.off(s, m.key)).map(({ key, from, to }) => ({ kind: key, from, to }));
    if (s.day >= G.Boat.DAY) list.push({ kind: 'boat', from: G.Boat.FROM, to: G.Boat.TO });
    const rare = E.today(s);
    if (rare) list.push({ kind: 'run', from: rare.at, sea: rare.kind === 'sea', rare });
    if (!E.rare(s)) for (const r of today(s)) list.push({ kind: 'run', from: r.at, sea: route(s, r.key) === 'sea' });
    const note = G.Booking.today(s);
    if (note) list.push({ kind: 'book', from: note.at, note });
    return list.sort((a, b) => a.from - b.from);
  };

  E.startRun = (kind) => {
    const s = G.state;
    const def = (kind === 'sea' ? SEA : RIVER)[G.tool(s).tier];
    const total = RUN.count + (G.has(s, 'tide') ? RUN.more : 0) + (G.Cards.has(s, 'run') ? RUN.more : 0);
    // 鱼宴快到了：这一汛六成是主题鱼
    const pool = Object.assign({}, def.pool), feast = G.Feast.run(s);
    if (feast && feast.kind === kind) {
      const rest = G.sum(pool);
      for (const sp of feast.fish) pool[sp] = (1.5 * rest) / feast.fish.length;
    }
    const kinds = Object.keys(pool);
    const last = Math.ceil(total / RUN.school) - 1;
    coming = [];
    let school = null;
    for (let i = 0; i < total; i++) {
      const k = Math.floor(i / RUN.school), n = i % RUN.school, big = i === total - 1;
      if (!n) school = { sp: G.weightedPick(kinds, (sp) => pool[sp]), lane: G.random(), v: G.random(), phase: G.random() * 6 };
      coming.push({ at: (RUN.spread * k) / last + n * 0.24, sp: big ? def.big : school.sp, big, school, off: ROW[n] });
    }
    E.run = { kind, t: 0, dur: RUN.dur, total, caught: 0, streak: 0, best: 0 };
    G.bus.emit('run:start', { kind });
  };

  function release(c) {
    const { lane: at, v, phase } = c.school;
    if (E.run.kind === 'sea') {
      const lane = 31.4 + 0.2 * at + c.off;
      G.Fishing.add(c.sp, center(11), center(lane), { big: c.big, run: { kind: 'sea', lane, v: 2.7 + 0.5 * v, end: 37.5, phase } });
    } else {
      const lane = 0.95 + 0.55 * at + c.off;       // 靠东岸走，人站在岸边够得着
      G.Fishing.add(c.sp, center(G.Map.riverCenter(8.5) + lane), center(8.5), { big: c.big, run: { kind: 'river', lane, v: 1.9 + 0.5 * v, end: 27, phase } });
    }
  }

  function updateRun(dt, s) {
    for (const r of today(s)) {
      if (E.run || s.clock < r.at || s.daily.fired[r.key]) continue;
      s.daily.fired[r.key] = 1;
      if (r.key !== 'early' && s.clock > r.at + LATE) continue;
      E.startRun(route(s, r.key));
    }
    const run = E.run;
    if (!run) return;
    run.t += dt;
    while (coming.length && coming[0].at <= run.t) release(coming.shift());
    if (run.t < run.dur) return;
    for (const f of G.fish) if (f.run) f.out = true;
    E.run = null;
    G.bus.emit('run:end', { caught: run.caught, best: run.best });
  }

  /** 汛里抓到一条（鱼入库之后由 village/fishing.js 调用）。 */
  E.hit = (s, f) => {
    const run = E.run;
    if (run.rare) return E.land(s, f);
    run.caught++;
    run.streak++;
    run.best = Math.max(run.best, run.streak);
    G.Glow.add(s, 1);
    if (run.streak % RUN.every) return;
    G.addItem(s, f.sp, 1, true);
    G.bus.emit('run:bonus', { sp: f.sp, streak: run.streak, x: f.x, y: f.y });
  };
  /** 汛里落了空。 */
  E.miss = () => { E.run.streak = 0; };

  /** 老板娘出远门了：没人在，鱼汛和馋猫也就不来。 */
  E.away = () => { E.quit(G.state); E.run = null; coming = []; if (E.catWild()) E.cat = null; };

  // ---------- 馋猫 ----------

  const CAT_WAIT = E.CAT_WAIT = 5;      // 蹲在出餐台边多久下手（秒）
  const CAT_TAME = E.CAT_TAME = 3;      // 喂几次就住下
  const CAT_RUN = 2.6;                  // 逃跑时快几倍
  const CAT_DOOR = { x: 16, y: 22 };    // 从村口的路上来
  const CAT_SPOT = { x: 23, y: 13 };    // 出餐台旁边
  const NAPS = [{ x: 28, y: 14 }, { x: 19, y: 18 }, { x: 26, y: 18 }, { x: 23, y: 18 }, { x: 20, y: 14 }];
  // 喂猫先用便宜的鱼
  const CHEAP = ['crucian', 'shrimp', 'clam', 'crab', 'sardine', 'carp', 'bream', 'bass', 'catfish', 'squid', 'trout', 'lobster', 'tuna'];

  const catHour = (day) => (day === 1 ? 13.5 : 12.5 + 3.5 * G.hash2(day, 37));
  const stock = (s) => G.DISH_ORDER.filter((id) => s.dishes[id] > 0);

  function newCat(at, state) {
    return { actor: G.Actor.create('cat', center(at.x), center(at.y)), state, t: 0, dest: at, stuck: 0, dish: '' };
  }
  function catTo(c, t, state) {
    c.state = state;
    c.dest = t;
    c.stuck = 0;
    if (!G.Actor.goTo(c.actor, map, t.x, t.y)) G.Actor.place(c.actor, t.x, t.y);
  }
  function catThere(c, dt) {
    const a = c.actor;
    if (a.moving) return false;
    const at = G.Actor.tileOf(a);
    if (at.x === c.dest.x && at.y === c.dest.y) return true;
    c.stuck += dt;
    if (c.stuck > 2) G.Actor.place(a, c.dest.x, c.dest.y);
    return false;
  }

  function steal(c, s) {
    const id = G.pick(stock(s));
    s.dishes[id]--;
    // 先叼普通的；只剩完美的、鲜鱼做的，那就连成色一起没了
    for (const k of [s.fine, s.daily.premium]) if (k[id] > s.dishes[id]) k[id] = s.dishes[id];
    c.dish = id;
    c.actor.boost = CAT_RUN;
    G.bus.emit('cat:steal', { id, x: c.actor.x, y: c.actor.y });
    catTo(c, CAT_DOOR, 'leave');
  }

  function updateCat(dt, s) {
    let c = E.cat;
    if (c && c.state === 'home') return;      // 住下以后归 places/cats.js 管
    if (!c) {
      if (G.Town.at || s.cat.home || s.daily.fired.cat || s.clock < catHour(s.day) || s.clock > 21 || G.Tale.night || !stock(s).length) return;
      s.daily.fired.cat = 1;
      c = E.cat = newCat(CAT_DOOR, 'come');
      catTo(c, CAT_SPOT, 'come');
      G.bus.emit('cat:come', {});
    }
    G.Actor.update(c.actor, map, dt);
    const there = catThere(c, dt);
    switch (c.state) {
      case 'come':
        if (!there) break;
        c.state = 'wait'; c.t = CAT_WAIT; c.actor.dir = 'up';
        G.bus.emit('cat:wait', { x: c.actor.x, y: c.actor.y });
        break;
      case 'wait':
        c.t -= dt;
        if (!stock(s).length) catTo(c, CAT_DOOR, 'leave');
        else if (c.t <= 0) steal(c, s);
        break;
      case 'leave':
        if (there) E.cat = null;
        break;
    }
  }

  E.pickCat = (x, y) => {
    const c = E.cat;
    return !!c && Math.abs(x - c.actor.x) <= 11 && y - c.actor.y >= -17 && y - c.actor.y <= 6;
  };
  /** 猫现在能不能赶、能不能喂（还没得手，也没住下）。 */
  E.catWild = () => !!E.cat && (E.cat.state === 'come' || E.cat.state === 'wait');

  E.shoo = () => {
    if (!E.catWild()) return false;
    E.cat.actor.boost = CAT_RUN;
    catTo(E.cat, CAT_DOOR, 'leave');
    G.bus.emit('cat:shoo', { x: E.cat.actor.x, y: E.cat.actor.y });
    return true;
  };
  /** 喂猫会用掉哪条鱼；一条都没有返回 ''。 */
  E.catFood = (s) => CHEAP.find((sp) => s.inv[sp] > 0) || '';
  E.feed = (s) => {
    const sp = E.catFood(s);
    if (!E.catWild() || !sp) return false;
    G.takeItems(s, { [sp]: 1 });
    s.cat.fed++;
    const at = { x: E.cat.actor.x, y: E.cat.actor.y };
    if (s.cat.fed >= CAT_TAME) {
      s.cat.home = true;
      s.cat.love = CAT_TAME;
      E.cat.state = 'home';
      G.Actor.stop(E.cat.actor);
      G.bus.emit('cat:home', at);
    } else {
      catTo(E.cat, CAT_DOOR, 'leave');
      G.bus.emit('cat:fed', Object.assign({ n: s.cat.fed, need: CAT_TAME }, at));
    }
    return true;
  };
  /** 住下的猫每天早上叼两条鱼来，养大的小猫每只多叼一条。返回 { sp, n }，没有返回 null。 */
  E.catGift = (s) => {
    if (!s.cat.home) return null;
    const sp = G.tool(s).tier > 0 && G.chance(0.5) ? 'carp' : 'crucian';
    return { sp, n: G.addItem(s, sp, 2 + G.Cats.grown(s), true) };
  };

  // ---------- 旅行团（签） ----------

  const TOUR = { at: [['noon', 11.6], ['dusk', 18]], size: 6, gap: 0.8, late: 2 };

  function updateTour(dt, s) {
    if (G.Cards.has(s, 'tour')) {
      for (const [key, at] of TOUR.at) {
        if (s.clock < at || s.daily.fired[key]) continue;
        if (!G.Hours.admit(s) && s.clock < at + TOUR.late) continue;  // 还没开门、老板没回来，等一等
        s.daily.fired[key] = 1;
        if (!G.Hours.admit(s)) continue;
        E.tour = { left: TOUR.size, t: 0, ask: tourDish(s) };
        G.bus.emit('tour:come', {});
      }
    }
    const t = E.tour;
    if (!t) return;
    if (!s.open) { E.tour = null; return; }            // 收市了，剩下的不来了
    t.t -= dt;
    if (t.t > 0 || !G.Orders.room(s) || !G.Restaurant.welcome()) return;       // 料不够、坐不下，先在外头等一等
    t.t = TOUR.gap;
    G.Restaurant.spawn('traveler', { easy: true, ask: t.ask });
    if (--t.left <= 0) E.tour = null;
  }
  /** 一队人想吃同一道：手上的料做得出最多份的那道，一样多就挑贵的。 */
  function tourDish(s) {
    const inv = G.Orders.plan(s).inv;
    const n = (id) => Math.min(TOUR.size, ...Object.keys(G.RECIPES[id].needs).map((it) => Math.floor((inv[it] || 0) / G.RECIPES[id].needs[it])));
    return G.Orders.menu(s).filter((id) => G.serves(id) === 1 && !E.only(id)).sort((a, b) => n(b) - n(a) || G.menuPrice(s, b) - G.menuPrice(s, a))[0] || '';
  }

  // ---------- 快到饭点了 ----------

  const EARLY = 0.6;                    // 提前半个多小时说

  function updateRush(s) {
    for (const { key, from } of G.Hours.of(s)) {
      const at = from - EARLY;
      if (s.clock < at || s.daily.fired[key] || E.run || G.Hours.off(s, key)) continue;      // 鱼汛还没过去，等等再说
      s.daily.fired[key] = 1;
      if (s.clock > at + LATE) continue;
      G.bus.emit('rush:soon', { key, n: G.Orders.meals(s) });
    }
  }

  E.update = (dt, ctx) => {
    map = ctx.map;
    if (!E.tide(dt, ctx.state) && !G.Town.at) updateRun(dt, ctx.state);
    updateRush(ctx.state);
    updateCat(dt, ctx.state);
    updateTour(dt, ctx.state);
  };
})(globalThis.G = globalThis.G || {});
