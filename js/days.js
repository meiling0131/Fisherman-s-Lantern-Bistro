// 新鲜事的规则：今天是哪一件、做到哪一步、地图上摆着什么。话都写在 daylore.js。不依赖 DOM。
// state.days = { seen: { 哪件 -> 1 做成了 | 2 没赶上 }, pick: { 选过的话 -> 0 | 1 }, bag: [委托的洗牌袋] }
// state.daily.event = { id, st: '' | 'on' | 'done' | 'late', n 做了几个, step 第几步, foe 对头做了几个,
//   grade 成色：1 成了 | 2 漂亮（比赛赢了、趁热送到、小游戏玩得好）, alt 用的是备用那一套, offer 今早摆出来的两张委托, hold 手上端着的菜 }
// 剧本的样子见设计文档「六包」。那张表以外另认这几样，不写也行：
//   with: ['erniu']        一起站着的人
//   lose: […]              比赛输了说的话；不写就说 done
//   task.tip               一句话说怎么做；不写用现成的
//   task.verb              动作键上写什么
//   写成函数的话里看得到 s.daily.event 的 grade（2 是漂亮、赢了）、n、foe
(function (G) {
  'use strict';

  const TILE = G.TILE;
  // props 摆在地上的东西；folk 站着等说话的人。show(lines, done, opts) 由 talk.js 接上，play(game, opts, done) 由 dayui.js 接上；没接上就当放完了、玩完了
  const D = (G.Days = { props: [], folk: null, show: null, play: null });
  const LAST = 30, MOON = 24;          // 头一轮排到第几天；第几天不放：阿舟回来那晚
  const EXTRA = 0.25;                  // 做得漂亮，金币多给几成
  const QUIET = 0.5;                   // 手上没事这么久，才有人开口（秒）
  const SPARE = 0.7;                   // 半路读进来的存档：离收尾不到这么久，今天这件就不提了（游戏小时）
  const NEAR = 14;                     // 走到这么近就拿到（像素）
  const REACH = 28;                    // 按动作键够得着多远（像素）
  const center = (t) => t * TILE + 8;
  const ev = (s) => s.daily.event;

  let run = null;                      // 正做着的这一步，运行时的：{ t 任务, k 它的种类, rnd, say 还有话没说 }
  let talking = false, calm = 0, turn = 0;

  // ---------- 今天是哪一件 ----------

  const find = (id) => G.DayLore.EVENTS.find((e) => e.id === id) || G.DayLore.JOBS.find((e) => e.id === id) || null;
  /** 今天不合适，又没有备用的。 */
  const unfit = (s, e) => !!e.when && !e.when(s) && !e.alt;
  D.today = (s) => {
    const v = ev(s), e = v.id && find(v.id);
    if (!e) return null;
    return e.alt && (v.st ? v.alt : e.when && !e.when(s)) ? Object.assign({}, e, e.alt) : e;
  };

  /** 只管新鲜事的随机数：按日子定好种子。不碰 G.random，别处的运气不会跟着变。 */
  function dice(a, b) {
    let x = Math.floor(G.hash2(a, b) * 4294967296) >>> 0;
    return () => {
      x = (x + 0x6D2B79F5) >>> 0;
      let t = x;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rnd) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /** 轮到哪一件：头三十天照日子排，往后按节气补没见过的。没有是空串。 */
  function draw(s) {
    const n = G.Year.nth(s), Y = G.Year.DAYS;
    if (n < 2 || n === MOON) return '';
    const e = G.DayLore.EVENTS.find((q) => (n > LAST ? (q.day - 1) % Y === (n - 1) % Y : q.day === n) && !s.days.seen[q.id] && !unfit(s, q));
    return e ? e.id : '';
  }
  /** 从洗牌袋里摸两张街坊的委托；袋里不够了，把没在袋里的洗一洗装进来。 */
  function deal(s) {
    const all = G.DayLore.JOBS.filter((e) => !unfit(s, e)).map((e) => e.id), bag = s.days.bag, out = [];
    const take = () => { const i = bag.findIndex((id) => all.includes(id) && !out.includes(id)); if (i >= 0) out.push(bag.splice(i, 1)[0]); return i >= 0; };
    while (out.length < Math.min(2, all.length)) {
      if (!take()) bag.push(...shuffle(all.filter((id) => !out.includes(id) && !bag.includes(id)), dice(s.day, 71)));
    }
    return out;
  }
  /** 翻到第二天早上：只改数据，不碰随机数（存档要拿副本翻一遍）。 */
  D.morning = (s) => {
    const v = ev(s), n = G.Year.nth(s);
    v.id = draw(s);
    if (!v.id && n > 1 && n !== MOON) v.offer = deal(s);
  };
  /** 两张委托里接了这一张；另一张放回袋底，过些日子再来。 */
  D.take = (s, id) => {
    const v = ev(s);
    if (v.id || !v.offer.includes(id)) return false;
    s.days.bag.push(...v.offer.filter((q) => q !== id));
    v.id = id; v.offer = [];
    G.bus.emit('day:take', { id });
    return true;
  };

  // ---------- 一步一步 ----------

  const steps = (e) => (!e.task ? [] : e.task.kind === 'steps' ? e.task.list : [e.task]);
  const task = (s, e) => steps(e)[ev(s).step] || null;
  const over = (s, e) => ev(s).step >= steps(e).length;
  const from = (e) => e.at || G.DAY_START;
  const end = (e) => e.until || G.DAY_END;
  /** 店开着（有客人），自己又走不开：要跑开的事先收着不提。 */
  const folded = (s, t) => !!t && KINDS[t.kind].away && !G.Sim.staffed(s) && (s.open || G.Sim.hosting());

  /** 说完开头，正式开始。 */
  function start(s, e) {
    if (D.folk) D.folk.bang = false;
    Object.assign(ev(s), { st: 'on', alt: e === find(e.id) ? 0 : 1, n: 0, step: 0, foe: 0, grade: 0 });
    G.bus.emit('day:go', { id: e.id, title: e.title });
    setup(s);
    if (run) run.say = false;                       // 头一步的话跟着开头一起说过了
  }
  /** 摆好这一步要用的东西。读档回来也走这儿：做了几个记着，东西重新摆。 */
  function setup(s) {
    const e = D.today(s), t = e && task(s, e), v = ev(s);
    D.props = D.props.filter((p) => p.st === 'got' || p.st === 'out');
    run = t ? { t, k: KINDS[t.kind], rnd: dice(s.day * 8 + v.step, 5), say: !!t.say && !v.n } : null;
    if (run && run.k.setup) run.k.setup(s, t);
  }
  /** 这一步做成了。 */
  function finish(s, grade) {
    const e = D.today(s), v = ev(s);
    v.grade = Math.max(v.grade, grade || 1);
    v.step++;
    for (const p of D.props) if (p.st !== 'got') { p.st = 'out'; p.t = 0; }
    if (over(s, e)) run = null; else { v.n = v.foe = 0; setup(s); }
    G.bus.emit('day:step', { id: e.id, step: v.step, of: steps(e).length, grade: grade || 1 });
  }
  /** 这一步又做了 k 个；够数了就算成。it 是哪一样东西，how 是怎么拿到的。 */
  function count(s, k, it, how) {
    const v = ev(s), t = run.t;
    v.n = Math.min(t.goal || Infinity, v.n + k);
    G.bus.emit('day:got', { id: v.id, kind: t.kind, prop: t.prop || '', n: v.n, goal: t.goal || 0, k, how: how || '', x: it ? it.x : G.player.x, y: it ? it.y : G.player.y });
    if (it) { it.st = 'got'; it.t = 0; }
    if (t.goal && v.n >= t.goal) finish(s);
  }

  // ---------- 礼 ----------

  /** 该给什么：[{ kind, id, n, icon, name }]。half 是没赶上：金币、东西减半，签、家具、衣裳照给，免得错过了就永远没有。 */
  D.gifts = (s, e, half) => {
    const g = e.gift || {}, out = [], cut = (n) => (half ? Math.floor(n / 2) : n), list = (x) => (x ? [].concat(x) : []);
    const add = (kind, id, n, icon, name) => { if (n > 0) out.push({ kind, id, n, icon, name }); };
    add('coins', '', cut(g.coins || 0) + (!half && ev(s).grade === 2 ? Math.round(g.coins * EXTRA) || 0 : 0), 'coin', '金币');
    add('lot', '', +(g.lot || 0), 'lots', '签');
    for (const id of Object.keys(g.item || {})) if (G.ITEMS[id]) add('item', id, Math.max(1, cut(g.item[id])), id, G.ITEMS[id].name);
    add('wood', '', cut(g.wood || 0), 'wood', '木头');
    add('stone', '', cut(g.stone || 0), 'stone', '石头');
    for (const id of list(g.decor)) add('decor', id, 1, id, G.FURNITURE[id] ? G.FURNITURE[id].name : '一件家具');
    for (const id of list(g.wear).concat(list(g.hat))) add('wear', id, 1, id, (G.CLOTHES[id] || G.HATS[id] || { name: '一身衣裳' }).name);
    add('rep', '', cut(g.rep || 0), 'star', '口碑');
    return out;
  };
  const GIVE = {
    coins: (s, g) => G.addCoins(s, g.n, false), lot: (s, g, e) => G.Cards.add(s, g.n, e.title), item: (s, g) => G.addItem(s, g.id, g.n, true),
    wood: (s, g) => { s.wood += g.n; }, stone: (s, g) => { s.stone += g.n; }, rep: (s, g) => G.addRep(s, g.n),
    decor: (s, g) => G.Decor.give(s, g.id, g.n), wear: (s, g) => G.Wear.give(s, g.id),
  };
  /** 收尾：how 1 做成了 | 2 没赶上。 */
  function close(s, how) {
    const e = D.today(s), v = ev(s), got = D.gifts(s, e, how === 2);
    giveBack(s);
    v.st = how === 1 ? 'done' : 'late';
    if (G.DayLore.EVENTS.some((q) => q.id === e.id)) s.days.seen[e.id] = how;
    run = null;
    for (const p of D.props) if (p.st !== 'got') { p.st = 'out'; p.t = 0; }
    for (const g of got) GIVE[g.kind](s, g, e);
    G.bus.emit(how === 1 ? 'day:done' : 'day:late', { id: e.id, title: e.title, gifts: got, grade: v.grade, open: e.open || '' });
  }
  /** 手上还端着没送出去的菜，放回出餐台。 */
  function giveBack(s) {
    const h = ev(s).hold;
    for (const id of Object.keys(h)) { if (h[id] > 0) s.dishes[id] = (s.dishes[id] || 0) + h[id]; delete h[id]; }
  }
  /** 睡了：还没轮上收尾的，当场把礼结清。 */
  D.settle = (s) => {
    const e = D.today(s), v = ev(s);
    if (!e || v.st === 'done' || v.st === 'late') return;
    close(s, v.st === 'on' && over(s, e) ? 1 : 2);
  };

  // ---------- 话 ----------

  /**
   * 把一段剧本走成一句一句：next() -> { who, text } | { ask, opts } | null；问到二选一时先 choose(0 | 1) 再往下走。peek() 先看一眼下一句。
   * 选过的记在 s.days.pick；没问过的当选了头一个。
   */
  D.script = (s, lines) => {
    const pick = s.days.pick, q = [];
    let last = '', ahead;
    const line = (x) => Array.isArray(x) && typeof x[0] === 'string' && typeof x[1] === 'string' && x.length === 2;
    const put = (x) => { if (Array.isArray(x) && !line(x)) q.unshift(...x); else if (x) q.unshift(x); };
    function take() {
      while (q.length) {
        const x = q.shift();
        if (!x) continue;
        if (typeof x === 'function') put(x(s));
        else if (typeof x === 'string') return { who: '', text: x };
        else if (line(x)) return { who: x[0], text: x[1] };
        else if (Array.isArray(x)) put(x);
        else if (x.ask) { last = x.ask; return x; }
        else if (x.lines && (pick[x.k || last] || 0) === x.on) put(x.lines);
      }
      return null;
    }
    put(lines);
    return {
      peek: () => (ahead === undefined ? (ahead = take()) : ahead),
      next() { const x = this.peek(); ahead = undefined; return x; },
      choose(i) { pick[last] = i; },
    };
  };
  /** 说一段，说完做 then。没有界面就当说完了，二选一选头一个。 */
  function speak(s, lines, then, opts) {
    const my = ++turn, done = () => { if (my !== turn) return; talking = false; calm = 0; then(); };
    talking = true;
    if (D.show) return D.show(lines, done, opts || {});
    const c = D.script(s, lines);
    for (let l; (l = c.next());) if (l.ask) c.choose(0);
    done();
  }

  // ---------- 来说话的人 ----------
  const HAIL = 27;                     // 离多近开口（像素）
  const RUN = 118;                     // 跑过来找人的快慢（像素/秒）
  const FAR = 9;                       // 离得再远，也从这么多格外头跑过来，不让人干等
  const GIVE_UP = 4;                   // 跑了这么久还没到跟前，隔着老远就说（秒）
  /** 站哪儿等：[x, y]，按村里的地标算。 */
  const POSTS = {
    home: (m) => [m.spots.home.x + 1, m.spots.home.y + 1], shop: (m) => [m.restaurant.door[0].x + 4, m.restaurant.door[0].y + 2],
    garden: () => [35, 23], river: (m) => [m.spots.fisherRiver[1].x + 3, m.spots.fisherRiver[1].y], beach: () => [24, 28], bridge: () => [14, 19],
  };
  const place = (post) => { const [x, y] = typeof post === 'string' ? (POSTS[post] || POSTS.home)(G.map) : post || POSTS.home(G.map); return G.Map.nearestWalkable(G.map, x, y, 6) || G.map.spots.home; };
  const cast = (key) => { const c = G.DayLore.CAST[key]; return { key, name: c ? c.name : key, look: c ? c.look : null, small: !!(c && c.small) }; };
  function stand(e) {
    const at = place(e.post), mate = (key, i) => { const t = G.Map.nearestWalkable(G.map, at.x + 1 + i, at.y, 3) || at; return Object.assign(cast(key), { a: G.Actor.create('day', center(t.x), center(t.y)) }); };
    D.folk = Object.assign(cast(e.who), { a: G.Actor.create('day', center(at.x), center(at.y)), at, st: 'wait', t: 0, re: 0, bang: true, mates: (e.with || []).map(mate) });
  }
  /** 让他过来说话：到了跟前（或者跑得够久了）返回 true。 */
  function fetch(dt) {
    const f = D.folk, p = G.player, a = f.a;
    if (f.st !== 'come') { f.st = 'come'; f.t = f.re = 0; }
    f.t += dt; f.re -= dt;
    if (G.dist(a.x, a.y, p.x, p.y) <= HAIL || f.t > GIVE_UP) { G.Actor.stop(a); G.Actor.face(a, p.x, p.y); f.st = 'wait'; return true; }
    if (f.re <= 0) {
      const to = G.Actor.tileOf(p), at = G.Actor.tileOf(a), path = G.Path.find(G.map, at.x, at.y, to.x, to.y);
      f.re = 0.4;
      if (!path) f.t = GIVE_UP + 1;
      else if (path.length > FAR + 3) { const t = path[path.length - FAR]; G.Actor.place(a, t.x, t.y); }
      a.speed = RUN;
      G.Actor.goTo(a, G.map, to.x, to.y);
    }
    G.Actor.update(a, G.map, dt);
    return false;
  }

  /** 手上没事，能听人说话。 */
  function free() {
    const p = G.player, busy = p.intent && ['gather', 'approach', 'serve'].includes(p.intent.type);
    return !G.Town.at && !G.Home.inside && !G.Fight.cur && !G.Events.run && !G.Glow.active() && !G.Tale.night
      && p.floor === 1 && !p.serve && !p.queued && !p.act && !busy && !G.spears.length && !G.Sim.hosting() && !G.Sim.next();
  }

  // ---------- 地方 ----------

  // 每个词是村里的哪几块：[x0, y0, x1, y1]，都含边。走不到的、有东西的、店里和店门口，用的时候再挑掉
  const AREAS = {
    home: [[31, 13, 41, 14], [31, 18, 41, 22]], road: [[16, 21, 47, 24]], garden: [[31, 21, 46, 28]], river: [[13, 6, 17, 28]], beach: [[12, 27, 46, 30]],
    village: [[31, 8, 47, 28], [16, 22, 30, 28], [13, 5, 30, 9]], houses: [[35, 13, 47, 14], [35, 18, 47, 19], [36, 7, 47, 9], [41, 10, 41, 17]],
  };
  let land = null;                     // 从村里走得到的干地：Uint8Array，地图一变就重算
  /** 从村里空地上走得到、又不碍着谁的干地。 */
  function ground() {
    if (land) return land;
    const m = G.map, r = m.restaurant, ok = new Uint8Array(m.w * m.h), seen = new Uint8Array(m.w * m.h), stack = [m.spots.start];
    while (stack.length) {
      const t = stack.pop(), i = t.y * m.w + t.x;
      if (!G.Map.walkable(m, t.x, t.y) || seen[i]) continue;
      seen[i] = 1;
      ok[i] = +(!m.deck[i] && !G.Map.isWater(m, t.x, t.y) && !(t.x >= r.ox - 1 && t.x <= r.ox + r.w && t.y >= r.oy - 2 && t.y <= r.oy + r.h));
      stack.push({ x: t.x + 1, y: t.y }, { x: t.x - 1, y: t.y }, { x: t.x, y: t.y + 1 }, { x: t.x, y: t.y - 1 });
    }
    for (const t of m.restaurant.queue.concat(m.spots.home, ...m.objects.map((o) => o.stands || []))) ok[t.y * m.w + t.x] = 0;      // 排队的、站着用东西的地方让出来
    return (land = ok);
  }
  const open = (x, y) => G.Map.inBounds(G.map, x, y) && ground()[y * G.map.w + x] === 1;
  /** 写死的坐标：[x, y]、[[x, y], …]；是地名返回 null。 */
  const fixed = (spots) => (Array.isArray(spots) && typeof spots[0] === 'number' ? [spots] : Array.isArray(spots) && Array.isArray(spots[0]) ? spots : null);
  /** 这些地方里能放东西的格子。 */
  D.cells = (spots) => {
    const at = fixed(spots), out = new Map(), add = (x, y) => { if (open(x, y)) out.set(y * G.map.w + x, { x, y }); };
    if (at) for (const [x, y] of at) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) add(x + dx, y + dy);
    else for (const w of [].concat(spots || 'village')) for (const [x0, y0, x1, y1] of AREAS[w] || AREAS.village) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) add(x, y);
    return [...out.values()];
  };
  /** 挑 n 格，彼此隔开；写死的坐标照着放。 */
  function scatter(spots, n, rnd) {
    const at = fixed(spots), out = [];
    if (at) for (const [x, y] of at) { const t = open(x, y) ? { x, y } : D.cells([[x, y]]).sort((a, b) => G.dist(a.x, a.y, x, y) - G.dist(b.x, b.y, x, y))[0]; if (t && out.length < n) out.push(t); }
    const all = shuffle(D.cells(spots), rnd);
    for (let gap = 7; gap > 0 && out.length < n; gap--) for (const t of all) { if (out.length >= n) break; if (out.every((q) => Math.abs(q.x - t.x) + Math.abs(q.y - t.y) >= gap)) out.push(t); }
    return out;
  }

  // ---------- 各种玩法 ----------

  /** 东西叫什么、动作键上写什么。画在 art/days.js。 */
  D.PROPS = {
    persimmon: ['柿子', '捡柿子'],
  };
  const nameOf = (prop) => (D.PROPS[prop] || [G.ITEMS[prop] ? G.ITEMS[prop].name : '东西'])[0];
  const verbOf = (t) => t.verb || (D.PROPS[t.prop] || [])[1] || '捡起来';
  const live = (p) => p.st !== 'got' && p.st !== 'out';
  const far = (p) => G.dist(p.x, p.y, G.player.x, G.player.y);
  const nearest = (list) => list.reduce((b, p) => (!b || far(p) < far(b) ? p : b), null);
  const drop = (t, o) => { const p = Object.assign({ art: t.prop, x: 0, y: 0, z: 0, st: 'lie', t: 0 }, o); D.props.push(p); return p; };

  const KINDS = {
    gather: {
      away: true,
      setup(s, t) { for (const c of scatter(t.spots, t.goal - ev(s).n + 2, run.rnd)) drop(t, { x: center(c.x), y: center(c.y) }); },
      update(dt, s) { const it = nearest(D.props.filter(live)); if (it && far(it) <= NEAR) count(s, 1, it); },
      near() { const it = nearest(D.props.filter(live)); return it && far(it) <= REACH ? { label: verbOf(run.t), target: it } : null; },
      act(s, it) { if (live(it)) count(s, 1, it); },
      guide(s, t) { const it = nearest(D.props.filter(live)); return it && { x: it.x, y: it.y, label: verbOf(t) }; },
      tip: (t) => `找到${t.goal}个${nameOf(t.prop)}，走近就拿到`,
    },
  };

  // ---------- 每帧 ----------

  /** 拿到的、收摊的东西，淡出去再清掉。 */
  function fade(dt) {
    for (const p of D.props) p.t += dt;
    if (D.props.some((p) => !live(p) && p.t > 0.5)) D.props = D.props.filter((p) => live(p) || p.t <= 0.5);
  }

  D.update = (dt, s, me) => {
    const e = D.today(s), v = ev(s);
    if (me) fade(dt);
    if (!e || talking || v.st === 'done' || v.st === 'late') return;
    const t = task(s, e), done = v.st === 'on' && over(s, e), gone = !done && s.clock >= end(e);
    if (v.st === 'on' && !done && !gone && run && !run.say && run.k.update) run.k.update(dt, s, run.t, me);
    if (!me) return;
    const up = s.clock >= from(e) || !!v.st;
    if (up && !D.folk) stand(e);
    const say = gone ? 'late' : v.st === 'on' && over(s, e) ? 'done' : !v.st ? up && !folded(s, t) && 'talk' : run && run.say && !folded(s, t) && 'say';
    calm = say && free() ? calm + dt : 0;
    if (!say || calm < QUIET || !fetch(dt)) return;
    tell(s, e, say);
  };
  /** 到跟前了，该说哪一段说哪一段。 */
  function tell(s, e, say) {
    if (D.folk) G.Actor.face(G.player, D.folk.a.x, D.folk.a.y);
    const t = task(s, e), lost = ev(s).foe > ev(s).n && e.lose;
    if (say === 'talk') speak(s, [e.talk, t && t.say], () => start(s, e));
    else if (say === 'say') speak(s, run.t.say, () => { if (run) run.say = false; });
    else if (say === 'done') speak(s, lost ? e.lose : e.done, () => close(s, 1), { gifts: D.gifts(s, e, false), open: e.open });
    else speak(s, e.late, () => close(s, 2), { gifts: D.gifts(s, e, true), open: e.open });
  }

  // ---------- 动作键、点击、指路、横幅 ----------

  D.near = () => {
    const s = G.state, e = D.today(s), v = ev(s), f = D.folk;
    if (!e || talking || v.st === 'done' || v.st === 'late') return null;
    if (f && !v.st && G.dist(f.a.x, f.a.y, G.player.x, G.player.y) <= HAIL + 4) return { kind: 'day', label: '说话', target: { sp: 'chat', talk: true } };
    if (v.st !== 'on' || !run || run.say || !run.k.near) return null;
    const n = run.k.near(s, run.t);
    return n && { kind: 'day', label: n.label, target: Object.assign(n.target, { sp: n.sp || e.icon }) };
  };
  D.act = (target) => {
    const s = G.state, e = D.today(s);
    if (!e || talking) return;
    if (target.talk) { if (!ev(s).st) tell(s, e, 'talk'); return; }
    if (run && !run.say && run.k.act) run.k.act(s, target, run.t);
  };
  /** 箭头指哪儿：{ x, y, label }；没有返回 null。 */
  D.guide = (s) => {
    const e = D.today(s), v = ev(s), f = D.folk;
    if (!e || talking || v.st === 'done' || v.st === 'late' || s.clock >= end(e) || folded(s, task(s, e))) return null;
    if (!v.st) return f && s.clock >= from(e) ? { x: f.a.x, y: f.a.y, label: '找' + f.name } : null;
    return run && !run.say && run.k.guide ? run.k.guide(s, run.t) : null;
  };

  const WHERE = { home: '门口', shop: '店门口', garden: '菜园边', river: '河边', beach: '沙滩上', bridge: '桥头' };
  /** 还剩多久，说成人话。 */
  const left = (h) => (h >= 1 ? `${Math.round(h * 2) / 2} 小时` : `${Math.max(10, Math.round(h * 6) * 10)} 分钟`);
  /** 横幅上写什么：{ id, title, text, n, goal, foe, icon, hot 快来不及了, left, frac }；没有返回 null。 */
  D.card = (s) => {
    const e = D.today(s), v = ev(s);
    if (!e || v.st === 'done' || v.st === 'late' || s.clock >= end(e)) return null;
    const t = task(s, e), base = { id: e.id, title: e.title, icon: e.icon, n: v.n, goal: (t && t.goal) || 0, foe: Math.floor(v.foe), hot: end(e) - s.clock < 1, left: left(end(e) - s.clock), frac: 0 };
    if (!v.st) return s.clock >= from(e) - 1 && !folded(s, t) ? Object.assign(base, { text: `${cast(e.who).name}在${WHERE[e.post] || '外头'}等你`, goal: 0 }) : null;
    if (!t) return Object.assign(base, { text: e.title, goal: 0, frac: 1 });
    if (folded(s, t)) return null;
    return Object.assign(base, { text: e.title, tip: t.tip || KINDS[t.kind].tip(t), frac: t.goal ? v.n / t.goal : 0 });
  };

  // ---------- 开局 ----------

  const hooks = [
    ['map:changed', () => { land = null; }],
  ];
  /** 开局、换了一天，重新摆一遍。 */
  D.init = (s) => {
    for (const [evt, fn] of hooks) { G.bus.off(evt, fn); G.bus.on(evt, fn); }
    if (!G.Sim.extras.includes(D)) G.Sim.extras.push(D);
    turn++;
    talking = false; calm = 0; run = null; land = null;
    D.folk = null; D.props = [];
    const v = ev(s);
    giveBack(s);
    if (!v.id && !v.st && !v.offer.length) {
      D.morning(s);
      const e = D.today(s);
      if (e && s.clock > end(e) - SPARE) v.id = '';
    }
    const e = D.today(s);
    if (e && v.st !== 'done' && v.st !== 'late' && (v.st || s.clock >= from(e))) stand(e);
    if (v.st === 'on') setup(s);
  };
})(globalThis.G = globalThis.G || {});
