// 新鲜事的规则：今天是哪一件、做到哪一步、地图上摆着什么。话都写在 story/daylore.js。不依赖 DOM。
// state.days = { seen: { 哪件 -> 1 做成了 | 2 没赶上 }, pick: { 选过的话 -> 0 | 1 }, bag: [委托的洗牌袋] }
// state.daily.event = { id, st: '' | 'on' | 'done' | 'late', n 做了几个, step 第几步, foe 对头做了几个,
//   grade 成色：1 成了 | 2 漂亮（比赛赢了、趁热送到、小游戏玩得好）, alt 用的是备用那一套, offer 今早摆出来的两张委托, hold 手上端着的菜,
//   base 添家具那件：动手的时候屋里已经有几件 }
// 剧本的样子见设计文档「六包」。那张表以外另认这几样，不写也行：
//   with: ['erniu']           一起来的人，跟着他走
//   lose: […]                 比赛输了说的话；不写就说 done
//   table: { at: [x, y], w }  头一步做完，桌子在这儿拼成一条（几格长）；都做完了，全村坐过来等她入席，走到桌边才说 done
//   task.tip                  一句话说怎么做；不写用现成的
//   task.verb                 动作键上写什么
//   task.bring                { 料: 几份 }，这一步开头当场给到手里；掌勺的不写，缺了买得到的料就捎一锅的来
//   task.who                  人物表里的键（可以几个）：送菜是谁在等；找孩子、捎话是找着谁、谁坐在那儿。
//                             只找一个人又没写的，就是接下来那段话里头一个开口的
//   写成函数的话里看得到 s.daily.event 的 grade（2 是漂亮、赢了）、n、foe
(function (G) {
  'use strict';

  const TILE = G.TILE;
  // props 摆在地上的东西；folk 站着等说话的人。show(lines, done, opts) 由 ui/talk.js 接上，play(game, opts, done) 由 ui/days.js 接上；没接上就当放完了、玩完了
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
  let talking = false, calm = 0, turn = 0, knocked = '';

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
  const dice = (a, b) => G.dice(Math.floor(G.hash2(a, b) * 4294967296) >>> 0);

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
      if (!take()) bag.push(...G.shuffle(all.filter((id) => !out.includes(id) && !bag.includes(id)), dice(s.day, 71)));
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

  /** 这一步可以动手了。 */
  const begin = () => G.bus.emit('day:now', { id: ev(G.state).id, step: ev(G.state).step, kind: run.t.kind });
  /** 说完开头，正式开始。 */
  function start(s, e) {
    if (D.folk) D.folk.bang = false;
    Object.assign(ev(s), { st: 'on', alt: e === find(e.id) ? 0 : 1, n: 0, step: 0, foe: 0, grade: 0, base: 0 });
    G.bus.emit('day:go', { id: e.id, title: e.title });
    setup(s, true);
    if (run) { run.say = false; begin(); }         // 头一步的话跟着开头一起说过了
  }
  /** 摆好这一步要用的东西。读档回来也走这儿：做了几个记着，东西重新摆。 */
  function setup(s, fresh) {
    const e = D.today(s), t = e && task(s, e), v = ev(s);
    D.props = D.props.filter((p) => !live(p));
    run = t ? { t, k: KINDS[t.kind], rnd: dice(s.day * 8 + v.step, 5), say: !!t.say && !v.n, come: !!t.say && speaker(s, t.say) === e.who, rest: false } : null;
    if (e && !fresh) follow(s, e);
    if (!run) return;
    if (fresh) supply(s, t, e);
    if (run.k.setup) run.k.setup(s, t, fresh);
  }
  /** 灶上要用的料：写了 bring 的照着给。没写的，缺了买得到的那几样，来叫她的人就捎一锅的来；鱼还得自己抓。 */
  function supply(s, t, e) {
    let give = t.bring;
    if (!give && t.kind === 'cook') {
      const want = menu(s, t).map((id) => {
        const needs = G.RECIPES[id].needs, out = { fish: 0, n: 0, side: {} };
        for (const it of Object.keys(needs)) {
          const lack = needs[it] * t.goal - (s.inv[it] || 0);
          if (lack > 0 && G.ITEMS[it].kind === 'fish') out.fish += lack; else if (lack > 0) { out.n += lack; out.side[it] = lack; }
        }
        return out;
      });
      give = want.sort((a, b) => a.fish - b.fish || a.n - b.n)[0].side;
    }
    const items = Object.keys(give || {}).filter((id) => G.ITEMS[id]).map((id) => ({ id, n: give[id] }));
    for (const q of items) G.addItem(s, q.id, q.n, true);
    if (items.length) G.bus.emit('day:bring', { id: e.id, who: cast(e.who).name, items });
  }
  /** 这一步做成了。 */
  function finish(s, grade) {
    const e = D.today(s), v = ev(s);
    v.grade = Math.max(v.grade, grade || 1);
    v.step++;
    clear();
    if (over(s, e)) { run = null; if (e.table) D.folk = null; } else { v.n = v.foe = 0; setup(s, true); }
    G.bus.emit('day:step', { id: e.id, step: v.step, of: steps(e).length, grade: grade || 1 });
    if (run && !run.say) begin();
  }
  /** 还摆着的都收了；tail 也收是连身后跟着的一起。 */
  const clear = (tail) => { for (const p of D.props) if (live(p) || (tail && p.st === 'tail')) { p.st = 'out'; p.t = 0; } };
  /** 这一步又做了 k 个；够数了就算成。it 是哪一样东西，how 是怎么拿到的，grade 是够数了算什么成色。 */
  function count(s, k, it, how, grade) {
    const v = ev(s), t = run.t;
    v.n = Math.min(t.goal || Infinity, v.n + k);
    G.bus.emit('day:got', { id: v.id, kind: t.kind, prop: t.prop || '', n: v.n, goal: t.goal || 0, k, how: how || '', x: it ? it.x : G.player.x, y: it ? it.y : G.player.y });
    if (it) { it.st = it.art === t.prop && kindOf(t)[3] ? 'tail' : 'got'; it.t = it.z = 0; }
    if (t.goal && v.n >= t.goal) finish(s, grade || (t.secs && run.k.quick && run.k.quick(t) ? 2 : 1));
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
    clear(true);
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
   * 选过的记在 s.days.pick，外镇的话记在它自己那儿（into）；没问过的当选了头一个。
   */
  D.script = (s, lines, into) => {
    const pick = into || s.days.pick, q = [];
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
        else if (x.text) return x;                            // { who, text, act }：带着动作的一句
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
  const keyOf = (name) => Object.keys(G.DayLore.CAST).find((k) => G.DayLore.CAST[k].name === name) || '';
  /** 这段话里头一个开口的，人物表里的键；不算阿渔，只有旁白是空串。 */
  function speaker(s, lines) {
    const c = D.script(s, lines);
    for (let l; (l = c.next());) if (l.who && l.who !== G.Story.HER) return keyOf(l.who);
    return '';
  }
  /** 第 i 步要找的是谁（键）：写了 who 的照写的；只找一个人又没写，就是接下来开口的那一位。 */
  function whose(s, e, i) {
    const t = steps(e)[i], next = steps(e)[i + 1];
    if (t.kind !== 'gather') return [];
    if (t.who) return [].concat(t.who);
    const who = t.goal === 1 && (t.prop === 'kid' || t.prop === 'note') ? speaker(s, next ? next.say : e.done) : '';
    return who ? [who] : [];
  }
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
  const join = (key, t) => Object.assign(cast(key), { a: G.Actor.create('day', center(t.x), center(t.y)), re: 0, seat: null });
  function stand(e) {
    const s = G.state, at = own(s, e.who) || place(e.post), mate = (i) => G.Map.nearestWalkable(G.map, at.x + 1 + i, at.y, 3) || at;
    D.folk = Object.assign(join(e.who, at), { at, st: 'idle', t: 0, fade: 1, bang: !ev(s).st, mates: (e.with || []).map((key, i) => join(key, mate(i))) });
    // 有几步是去找人说话的：那几位一直坐在那儿
    steps(e).forEach((t, i) => {
      const spot = t.kind === 'gather' && !kindOf(t)[3] && fixed(t.spots), c = spot && beside(spot[0][0], spot[0][1]);
      if (c) for (const key of whose(s, e, i)) sit(key, c);
    });
  }
  function sit(key, c) {
    const f = D.folk;
    let q = key === f.key ? f : f.mates.find((m) => m.key === key);
    if (!q) f.mates.push((q = join(key, c)));
    if (!q.seat) { q.seat = c; G.Actor.place(q.a, c.x, c.y); }
  }
  /** 让 q 往那一格走；没地方去就站着。 */
  function stroll(q, to, speed, dt) {
    if ((q.re -= dt) <= 0 && to) {
      const c = G.Map.nearestWalkable(G.map, to.x, to.y, 3);
      q.re = 0.6;
      if (c && G.dist(center(c.x), center(c.y), q.a.x, q.a.y) > 12) { q.a.speed = speed; G.Actor.goTo(q.a, G.map, c.x, c.y); }
    }
    G.Actor.update(q.a, G.map, dt);
  }
  /** 一起来的跟着他走，落下太远就从近处冒出来；有座位的坐着不动。 */
  function herd(dt, speed) {
    const f = D.folk, h = G.Actor.tileOf(f.a);
    f.mates.forEach((m, i) => {
      const d = G.dist(m.a.x, m.a.y, f.a.x, f.a.y), to = { x: h.x + (i % 2 ? -1 : 1) * (1 + (i >> 1)), y: h.y };
      if (!m.seat && d > 14 * TILE) { const c = G.Map.nearestWalkable(G.map, to.x, to.y, 3) || h; G.Actor.place(m.a, c.x, c.y); }
      stroll(m, m.seat || (d > 34 + i * 8 ? to : null), speed, dt);
    });
  }
  /** 让他过来说话：到了跟前（或者跑得够久了）返回 true。 */
  function fetch(dt) {
    const f = D.folk, p = G.player, a = f.a;
    if (f.st !== 'come') { f.st = 'come'; f.t = f.re = 0; }
    f.t += dt; f.re -= dt;
    if (G.dist(a.x, a.y, p.x, p.y) <= HAIL || f.t > GIVE_UP) { G.Actor.stop(a); G.Actor.face(a, p.x, p.y); return true; }
    if (f.re <= 0) {
      const to = G.Actor.tileOf(p), at = G.Actor.tileOf(a), path = G.Path.find(G.map, at.x, at.y, to.x, to.y);
      f.re = 0.4;
      if (!path) f.t = GIVE_UP + 1;
      else if (path.length > FAR + 3) { const t = path[path.length - FAR]; G.Actor.place(a, t.x, t.y); }
      a.speed = RUN;
      G.Actor.goTo(a, G.map, to.x, to.y);
    }
    G.Actor.update(a, G.map, dt);
    herd(dt, RUN);
    return false;
  }

  /** 手上没事，能听人说话。mid：事情正做到一半，来了鱼汛也接着说，不叫她干等。 */
  function free(mid) {
    const p = G.player, busy = p.intent && ['gather', 'approach', 'serve'].includes(p.intent.type);
    return !G.Town.at && !G.Home.inside && !G.Fight.cur && (mid || !G.Events.run) && !G.Glow.active() && !G.Tale.night
      && p.floor === 1 && !p.serve && !p.queued && !p.act && !busy && !G.spears.length && !G.Sim.hosting() && !G.Sim.next();
  }

  // ---------- 地方 ----------

  // 每个词是村里的哪几块：[x0, y0, x1, y1]，都含边。走不到的、有东西的、店里和店门口，用的时候再挑掉
  const AREAS = {
    home: [[31, 13, 41, 14], [31, 18, 41, 22]], road: [[16, 21, 47, 24]], garden: [[31, 21, 46, 28]], river: [[13, 6, 17, 28]], beach: [[12, 27, 46, 30]],
    village: [[31, 8, 47, 28], [16, 22, 30, 28], [13, 5, 30, 9]], houses: [[35, 13, 47, 14], [35, 18, 47, 19], [36, 7, 47, 9], [41, 10, 41, 17]],
    shop: [[16, 21, 33, 26]], bridge: [[13, 16, 17, 25]], woods: [[16, 3, 47, 9]],
  };
  // 各家门口（要送东西的时候，人就站在这儿）
  const DOORS = [[38, 13], [43, 13], [38, 18], [43, 18], [31, 14], [33, 18], [40, 22], [46, 22], [15, 23], [28, 26]];
  let land = null, moved = false;      // land 从村里走得到的干地：Uint8Array，地图一变就重算；moved 是刚变过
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
    for (let i = G.Farm.open(G.state) ? G.Farm.N : 0; i--;) { const c = G.Farm.at(i); ok[c.y * m.w + c.x] = 0; }                     // 自己种的地里不放
    for (const o of m.objects.concat(dressed())) for (let k = 1; k <= rows(o.tall); k++) for (let x = o.x; x < o.x + (o.w || 1); x++) if (o.y >= k) ok[(o.y - k) * m.w + x] = 0;
    return (land = ok);
  }
  /** 这么高的东西，正后头几排会被它挡住：台子、灯、树、屋子后头放了东西看不见。 */
  const rows = (tall) => (tall >= 90 ? 6 : tall >= 44 ? 3 : tall >= 24 ? 2 : tall >= 12 ? 1 : 0);
  /** 过节的、四季的摆设不在地图的东西里头，也挺高；村口的门楼底下能走人，可屋顶盖着看不见。 */
  const dressed = () => {
    const { decor: at, gate: g } = G.map;
    return [at && G.Fest.stall(G.state) === 'day' && Object.assign({ tall: 48 }, at.fest), at && Object.assign({ tall: 24 }, at.season), g && { x: g.x, y: g.y + g.h - 1, w: g.w, tall: 90 }].filter(Boolean);
  };
  const open = (x, y) => G.Map.inBounds(G.map, x, y) && ground()[y * G.map.w + x] === 1;
  const tile = (v) => Math.floor(v / TILE);
  const dry = (px, py) => open(tile(px), tile(py));
  /** 写死的坐标：[x, y]、[[x, y], …]；是地名返回 null。 */
  const fixed = (spots) => (Array.isArray(spots) && typeof spots[0] === 'number' ? [spots] : Array.isArray(spots) && Array.isArray(spots[0]) ? spots : null);
  const around = (x, y, r) => { const out = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (open(x + dx, y + dy)) out.push({ x: x + dx, y: y + dy }); return out; };
  /** 这一格，不能放就挪到边上最近的空地。 */
  const beside = (x, y) => (open(x, y) ? { x, y } : around(x, y, 5).sort((a, b) => G.dist(a.x, a.y, x, y) - G.dist(b.x, b.y, x, y))[0] || null);
  /** 这些地方里能放东西的格子。 */
  D.cells = (spots) => {
    const at = fixed(spots), out = new Map(), add = (c) => out.set(c.y * G.map.w + c.x, c);
    if (at) for (const [x, y] of at) around(x, y, 3).forEach(add);
    else for (const w of [].concat(spots || 'village')) for (const [x0, y0, x1, y1] of AREAS[w] || AREAS.village) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (open(x, y)) add({ x, y });
    return [...out.values()];
  };
  /** 挑 n 格，彼此隔开，头一格离人不远；写死的坐标照着放。first(格子) 为真的先挑。 */
  function scatter(spots, n, rnd, first) {
    const at = fixed(spots), out = [], p = G.Actor.tileOf(G.player), step = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (at) for (const [x, y] of at) { const t = beside(x, y); if (t && out.length < n && out.every((q) => step(q, t))) out.push(t); }
    let all = G.shuffle(D.cells(spots), rnd);
    if (first) all = all.filter(first).concat(all.filter((c) => !first(c)));
    if (!out.length && n > 0 && all.length) out.push(all.reduce((b, t) => (Math.abs(step(t, p) - 5) < Math.abs(step(b, p) - 5) ? t : b)));
    for (let gap = 7; gap > 0 && out.length < n; gap--) for (const t of all) { if (out.length >= n) break; if (out.every((q) => step(q, t) >= gap)) out.push(t); }
    return out;
  }

  // ---------- 摆着的东西 ----------

  /** 东西叫什么、动作键上写什么、论什么数；第四样是活的：抓到了跟在身后走。画在 art/days.js。 */
  D.PROPS = {
    persimmon: ['柿子', '捡柿子', '个'], chestnut: ['栗子', '捡栗子', '颗'], orange: ['橘子', '捡橘子', '个'], egg: ['鸡蛋', '捡鸡蛋', '个'], bean: ['豆子', '捡豆子', '把'],
    snow: ['积雪', '扫雪', '堆'], leaf: ['落叶', '扫落叶', '堆'], dust: ['灰', '擦一擦', '处'], lamp: ['灯', '擦灯', '盏'], weed: ['杂草', '拔草', '丛'],
    cloth: ['布', '收布', '匹'], quilt: ['被子', '收被子', '床'], coat: ['衣裳', '收衣裳', '件'], scarf: ['围巾', '捡围巾', '条'], kite: ['风筝', '捡风筝', '只'],
    paper: ['红纸', '捡红纸', '张'], note: ['字条', '捡字条', '张'], letter: ['信', '捡信', '封'], book: ['书', '捡书', '本'],
    lamb: ['羊', '牵羊', '只', 1], chick: ['小鸡', '抱小鸡', '只', 1], duck: ['鸭子', '赶鸭子', '只', 1], kid: ['孩子', '找孩子', '个', 1],
    bug: ['虫子', '赶虫子', '只'], firefly: ['萤火虫', '捉萤火虫', '只'], lantern: ['灯笼', '收灯笼', '盏'], boatlamp: ['河灯', '捞河灯', '盏'],
    herb: ['草药', '采药', '株'], mushroom: ['香菇', '采香菇', '朵'], flower: ['花', '摘花', '朵'], greens: ['荠菜', '挖荠菜', '棵'], wood: ['柴', '捡柴', '根'], shell: ['贝壳', '捡贝壳', '枚'],
    bowl: ['碗', '收碗', '只'], stool: ['板凳', '搬板凳', '条'], firecracker: ['炮仗', '捡炮仗', '个'], ribbon: ['彩带', '收彩带', '条'], toy: ['玩具', '捡玩具', '件'],
    string: ['断线', '收线', '截'], table: ['桌子', '搬桌子', '张'], winejar: ['酒坛', '挖酒坛', '坛'], shaving: ['刨花', '捡刨花', '片'], splint: ['竹篾', '捡竹篾', '根'],
  };
  const kindOf = (t) => D.PROPS[t.prop] || [G.ITEMS[t.prop] ? G.ITEMS[t.prop].name : '东西', '捡起来', '样'];
  const verbOf = (t) => t.verb || kindOf(t)[1];
  /** 箭头后头写的「去……」：动作键上光写个「抓住」的，念不通，换成全的。 */
  const aim = (t) => (t.verb && !/[住走了]$/.test(t.verb) ? t.verb : kindOf(t)[1]);
  /** 「 3 只羊」「 6 个柿子」，前头空一格好接在字后面。 */
  const many = (t) => ` ${t.goal} ${kindOf(t)[2]}${kindOf(t)[0]}`;
  const live = (p) => p.st !== 'got' && p.st !== 'out' && p.st !== 'tail';
  const all = (st) => D.props.filter((p) => (st ? p.st === st : live(p)));
  const far = (p) => G.dist(p.x, p.y, G.player.x, G.player.y);
  const nearest = (list) => list.reduce((b, p) => (!b || far(p) < far(b) ? p : b), null);
  const drop = (t, o) => { const p = Object.assign({ art: t.prop, x: 0, y: 0, z: 0, st: 'lie', t: 0, i: 0 }, o); D.props.push(p); return p; };
  /** 在 spots 里摆 n 样。 */
  const lay = (t, n, o, first) => scatter(t.spots, n, run.rnd, first).map((c, i) => drop(t, Object.assign({ x: center(c.x), y: center(c.y), i }, o)));
  /** 走到跟前的拿起来。 */
  function grab(s, list, r) { const it = nearest(list); if (it && far(it) <= (r || NEAR)) count(s, 1, it); }
  /** 贴着地挪 n 像素，方向 a；挪不动返回 false。 */
  function slide(it, a, n) {
    const x = it.x + Math.cos(a) * n, y = it.y + Math.sin(a) * n;
    if (dry(x, y)) { it.x = x; it.y = y; return true; }
    if (dry(x, it.y) && Math.abs(Math.cos(a)) > 0.3) { it.x = x; return true; }
    if (dry(it.x, y) && Math.abs(Math.sin(a)) > 0.3) { it.y = y; return true; }
    return false;
  }
  const HUSH = { hush: true };         // 正忙着这件，可是没有哪一点好指：箭头收起来，也别去指别的差事
  /** 离这片地方还远，就先指过去。 */
  const toward = (cells, label) => { const c = nearest(cells.map((q) => ({ x: center(q.x), y: center(q.y) }))); return c && far(c) > 7 * TILE ? Object.assign(c, { label }) : HUSH; };

  // ---------- 捡、接、追、找、赶、扫、捉 ----------

  const CATCH = 15;                    // 站在落点这么近就接得住（像素）
  const FALL = 1.35, ROT = 13;         // 从树上掉到地上多久、落了地躺多久（秒）
  const SCARE = 44, LEGS = 0.85;       // 走到多近它就躲（像素）、一口气跑多久（秒）
  const LIFE = 4.4;                    // 冒出来的待多久（秒）
  const SWEEP = 1.1;                   // 站着扫一处要多久（秒）
  const DARK = 18.6;                   // 几点以后才有萤火虫

  /** 带路：指着最近的那一个。 */
  const lead = (s, t) => { const it = nearest(all()); return it && { x: it.x, y: it.y, label: aim(t) }; };

  const MODES = {
    /** 摆着，走近就拿到。多摆两样，不用满村找最后一个。 */
    still: {
      setup(s, t) { lay(t, t.goal - ev(s).n + 2); },
      update(dt, s) { grab(s, all()); },
      guide: lead,
      tip: (t) => `找到${many(t)}，走近就拿到。`,
    },

    /** 从树上往下掉：地上先有影子，站到底下接住算两个，落了地捡起来算一个。 */
    fall: {
      setup(s, t) {
        const at = fixed(t.spots), cells = D.cells(t.spots), mid = at ? { x: at[0][0], y: at[0][1] } : t.spots === 'home' ? G.map.spots.home : cells[cells.length >> 1] || G.map.spots.home;
        let best = Infinity;
        run.tree = null;
        for (const o of G.map.objects) {
          if (o.act !== 'tree' || o.depleted) continue;
          const d = G.dist(o.x, o.y, mid.x, mid.y) + Math.max(0, 30 - around(o.x, o.y, 3).length) * 0.6;      // 近的，边上还得宽敞
          if (d < best) { best = d; run.tree = o; }
        }
        run.cells = run.tree ? around(run.tree.x, run.tree.y, 4) : cells;
        run.next = 0.5; run.shook = 0;
        for (const c of G.shuffle(run.cells, run.rnd).slice(0, 2)) drop(t, { x: center(c.x), y: center(c.y), t: -6 });
      },
      update(dt, s, t) {
        if (run.tree && run.tree.depleted) return MODES.fall.setup(s, t);
        run.shook -= dt;
        if (!run.rest && far(crown()) < 9 * TILE && (run.next -= dt) <= 0 && all('air').length < 4 && all('lie').length < 7) { run.next = 0.8 + run.rnd() * 0.5; shed(t); }
        for (const it of all()) {
          if (it.st === 'air') {
            const u = Math.min(1, it.t / FALL);
            it.u = u; it.z = 34 * (1 - u) + 90 * u * (1 - u);
            if (u > 0.8 && far(it) <= CATCH) { count(s, 2, it, 'catch'); if (!run || run.t !== t) return; }
            else if (u >= 1) { it.st = 'lie'; it.t = it.z = 0; G.bus.emit('day:land', { prop: it.art, x: it.x, y: it.y }); }
          } else if (it.t > ROT) { it.st = 'out'; it.t = 0; }
        }
        grab(s, all('lie').filter((it) => it.t < 0 || it.t > 0.15));
      },
      near: (s, t) => (run.tree && G.dist(G.player.x, G.player.y, center(run.tree.x), center(run.tree.y)) <= 42 ? { label: '摇一摇', target: { shake: true } } : null),
      /** 摇一摇：一下子掉三个，歇一会儿才能再摇。 */
      act(s, t) {
        if (run.shook > 0) return;
        run.shook = 2.2;
        for (let i = 0; i < 3; i++) shed(t);
        G.bus.emit('day:shake', { x: center(run.tree.x), y: center(run.tree.y) });
      },
      guide: (s, t) => { const it = nearest(all('lie')), c = crown(); return far(c) > 6 * TILE || !it ? (far(c) > 5 * TILE ? { x: c.x, y: c.y, label: '树底下' } : HUSH) : { x: it.x, y: it.y, label: aim(t) }; },
      tip: (t) => `攒够${many(t)}。看准地上的影子，站到底下接住，一个顶两个；树底下还能摇一摇。`,
    },

    /** 被风吹着，一阵一阵地跑，都往一个方向；风停了好捡。 */
    wind: {
      setup(s, t) { lay(t, t.goal - ev(s).n); run.next = 1.4; run.cells = D.cells(t.spots); D.wind = { on: false, a: 0 }; },
      update(dt, s, t) {
        const W = D.wind, list = all();
        if (!run.rest && (run.next -= dt) <= 0) {
          W.on = !W.on;
          run.next = W.on ? 0.8 + run.rnd() * 0.5 : 1.3 + run.rnd();
          if (W.on) {                                      // 往这片地方的中间偏一点刮，不会越刮越远
            const c = run.cells[Math.floor(run.rnd() * run.cells.length)], n = Math.max(1, list.length), sum = (k) => list.reduce((q, it) => q + it[k], 0) / n;
            W.a = Math.atan2(center(c.y) - sum('y'), center(c.x) - sum('x'));
            G.bus.emit('day:gust', { a: W.a });
          }
        }
        for (const it of list) {
          it.go = W.on;
          it.z = W.on ? Math.abs(Math.sin((it.t + it.i * 0.4) * 8)) * 8 : Math.max(0, it.z - 50 * dt);
          if (W.on && !slide(it, W.a, (50 + (it.i % 3) * 9) * dt)) slide(it, W.a + (it.i % 2 ? 1.3 : -1.3), 40 * dt);
        }
        grab(s, list);
      },
      guide: lead,
      tip: (t) => `追回${many(t)}。风一阵一阵的，等它停了再下手，或者跑到前头去截。`,
    },

    /** 会躲人的：跑一阵就累，逼到角上就抓到了。 */
    run: {
      setup(s, t) { for (const it of lay(t, t.goal - ev(s).n, { legs: LEGS, tired: 0, k: 0, re: 0, a: null })) { it.hx = it.x; it.hy = it.y; } },
      update(dt, s, t) {
        for (const it of all()) {
          it.go = false;
          if (it.tired > 0) { it.tired -= dt; continue; }
          it.re -= dt;
          if (far(it) < SCARE && !run.rest) {
            it.legs -= dt;
            if (it.re <= 0 || it.mood !== 'flee') { it.re = 0.18; it.a = away(it); it.mood = 'flee'; }
            if (it.legs <= 0 || it.a == null) { it.k++; it.tired = 0.8 + 0.5 * it.k; it.legs = LEGS; it.mood = ''; continue; }
            it.go = slide(it, it.a, 64 * dt); it.left = Math.cos(it.a) < 0;
          } else {                                         // 没人惹它，就慢慢溜达
            it.legs = Math.min(LEGS, it.legs + dt * 0.4);
            if (it.mood === 'flee' || it.re <= 0) { it.re = 0.8 + run.rnd() * 1.8; it.mood = run.rnd() < 0.5 ? 'walk' : ''; it.a = G.dist(it.x, it.y, it.hx, it.hy) > 26 ? Math.atan2(it.hy - it.y, it.hx - it.x) : run.rnd() * 6.283; }
            if (it.mood === 'walk') { it.go = slide(it, it.a, 14 * dt); it.left = Math.cos(it.a) < 0; }
          }
        }
        grab(s, all(), NEAR + 2);
      },
      guide: lead,
      tip: (t) => `把${many(t)}找回来。走近了会躲，跑一阵就累，趁它喘气的时候上前。`,
    },

    /** 看不见，走近了冒一声，越近越密。 */
    hide: {
      setup(s, t) {
        const nook = (c) => [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => !G.Map.walkable(G.map, c.x + dx, c.y + dy));      // 贴着树、石头、墙根
        for (const it of lay(t, t.goal - ev(s).n, { st: 'hid' }, nook)) it.off = run.rnd() * 6.283;
        run.next = 0.8;
      },
      update(dt, s, t) {
        const it = nearest(all('hid'));
        if (!it) return;
        const d = far(it);
        if (d <= NEAR + 3) return count(s, 1, it, 'found');
        if (run.rest || (run.next -= dt) > 0) return;
        const near = G.clamp(1 - (d - 20) / 150, 0, 1), k = d > 76 ? 58 / d : 1, p = G.player;      // 还远的时候，声音从那个方向传过来
        run.next = G.lerp(2.3, 0.45, near);
        it.t = 0;
        G.bus.emit('day:hint', { text: t.hint || '……', near, prop: t.prop, x: p.x + (it.x - p.x) * k, y: p.y + (it.y - p.y) * k });
      },
      near: () => { const it = nearest(all('hid')); return it && far(it) <= REACH + 8 ? { label: '找找看', target: it } : null; },
      act: (s, t, it) => { if (it.st === 'hid') count(s, 1, it, 'found'); },
      guide: (s, t) => { const it = nearest(all('hid')); return it && far(it) > 7 * TILE ? { x: it.x + Math.cos(it.off) * 34, y: it.y + Math.sin(it.off) * 34, label: '那边听听' } : HUSH; },
      tip: (t) => `找出${many(t)}。看不见，走近了听得见「${t.hint || '……'}」，越近越密。`,
    },

    /** 冒出来几秒就缩回去：踩上去、点一下，都算赶走。 */
    pop: {
      setup(s, t) { run.next = 0.4; run.cells = D.cells(t.spots); },
      update(dt, s, t) {
        for (const it of all()) if (it.t > LIFE) { it.st = 'out'; it.t = 0; }
        if (!run.rest && (run.next -= dt) <= 0 && all().length < 4) {
          run.next = 0.5 + run.rnd() * 0.5;
          const p = G.Actor.tileOf(G.player), d = (c) => G.dist(c.x, c.y, p.x, p.y), ok = run.cells.filter((c) => all().every((q) => G.dist(tile(q.x), tile(q.y), c.x, c.y) > 2)), near = ok.filter((c) => d(c) >= 2 && d(c) <= 6.5), from = near.length ? near : ok;
          if (from.length) { const c = from[Math.floor(run.rnd() * from.length)]; drop(t, { x: center(c.x), y: center(c.y), i: Math.floor(run.rnd() * 9) }); }
        }
        grab(s, all());
      },
      tap: (s, t, it) => count(s, 1, it, 'tap'),
      guide: (s, t) => toward(run.cells, aim(t)),
      tip: (t) => `赶走${many(t)}。冒出来几秒就缩回去，踩过去、用手点都行。`,
    },

    /** 站在边上一会儿就清掉；按动作键快一些。 */
    sweep: {
      setup(s, t) { lay(t, t.goal - ev(s).n, { k: 0, hit: 0 }); },
      update(dt, s, t) {
        for (const it of all()) it.hit = Math.max(0, it.hit - dt);
        const it = nearest(all());
        if (it && far(it) <= 22 && !run.rest) { it.hit = Math.max(it.hit, 0.05); scrub(s, it, dt / SWEEP); }
      },
      act: (s, t, it) => { it.hit = 0.25; scrub(s, it, 0.3); },
      guide: (s, t) => { const it = fixed(t.spots) ? all()[0] : nearest(all()); return it && { x: it.x, y: it.y, label: aim(t) }; },      // 写死的坐标是排好的，一处一处照着来
      tip: (t) => `清掉${many(t)}。站到边上一会儿就好，按动作键更快。`,
    },

    /** 夜里飘着发光：站着不动它自己飘过来，跑着追它就让一让。 */
    fly: {
      setup(s, t) { run.cells = D.cells(t.spots); run.next = 0; },
      update(dt, s, t) {
        if (s.clock < DARK) return;
        const want = Math.min(6, t.goal - ev(s).n + 1);
        while (all().length < want && run.cells.length) { const c = run.cells[Math.floor(run.rnd() * run.cells.length)]; drop(t, { x: center(c.x), y: center(c.y), a: run.rnd() * 6.283, i: Math.floor(run.rnd() * 9), z: 12 }); }
        const p = G.player;
        for (const it of all()) {
          const d = far(it), to = Math.atan2(p.y - it.y, p.x - it.x), shy = d < 46 && p.moving;
          it.a += Math.sin(it.t * 1.7 + it.i) * dt * 2.4;
          if (!slide(it, shy ? to + Math.PI : d < 60 && !p.moving ? to : it.a, (shy ? 30 : d < 60 && !p.moving ? 22 : 13) * dt)) it.a += 2;
          it.z = 13 + Math.sin(it.t * 2.1 + it.i) * 5;
        }
        grab(s, all(), NEAR + 2);
      },
      guide: (s, t) => (s.clock < DARK ? null : toward(run.cells, aim(t))),
      tip: (t, s) => (s && s.clock < DARK ? `等天黑了，去捉${many(t)}。` : `捉${many(t)}。站住别动，它自己会飘过来。`),
    },
  };
  /** 会掉东西的那棵树，树根底下那一点。 */
  const crown = () => (run.tree ? { x: center(run.tree.x), y: center(run.tree.y) + 10 } : { x: center(run.cells[0].x), y: center(run.cells[0].y) });
  /** 掉一个下来：多半落在离人两三格的地方，赶几步接得住。 */
  function shed(t) {
    const p = G.Actor.tileOf(G.player), free = run.cells.filter((c) => all().every((q) => tile(q.x) !== c.x || tile(q.y) !== c.y)), near = free.filter((c) => { const d = G.dist(c.x, c.y, p.x, p.y); return d >= 1 && d <= 3.4; });
    const from = near.length && run.rnd() < 0.7 ? near : free;
    if (!from.length) return;
    const c = from[Math.floor(run.rnd() * from.length)], top = crown();
    drop(t, { st: 'air', x: center(c.x), y: center(c.y), sx: top.x + (run.rnd() - 0.5) * 18, sy: top.y, u: 0, z: 34, i: Math.floor(run.rnd() * 9) });
    if (run.tree) run.tree.shake = 0.25;
  }
  /** 往哪边躲：离人越远越好，也别跑出自己那一片。没处躲了返回 null。 */
  function away(it) {
    const p = G.player, now = far(it);
    let best = null, top = now + 2;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = it.x + Math.cos(a) * 20, y = it.y + Math.sin(a) * 20;
      if (!dry(x, y) || !dry((it.x + x) / 2, (it.y + y) / 2)) continue;
      const v = G.dist(x, y, p.x, p.y) - Math.max(0, G.dist(x, y, it.hx, it.hy) - 70) * 0.9;
      if (v > top) { top = v; best = a; }
    }
    return best;
  }
  function scrub(s, it, k) { it.k += k; if (it.k >= 1) count(s, 1, it); }
  /** 读档回来：已经找着的（前头几步的也算），还跟在身后。 */
  function follow(s, e) {
    steps(e).slice(0, ev(s).step + 1).forEach((t, k) => {
      if (t.kind !== 'gather' || !kindOf(t)[3]) return;
      const who = whose(s, e, k).map(cast);
      for (let i = 0, n = k < ev(s).step ? t.goal : ev(s).n; i < n; i++) drop(t, { st: 'tail', x: G.player.x, y: G.player.y, i, who: who[i % who.length] || null });
    });
  }

  // ---------- 接待、送菜、抓鱼、掌勺、小游戏 ----------

  const CARRY = 4;                     // 食盒一趟装几份
  const HOT = 40;                      // 装上以后几秒之内送到算热乎（没写 secs 的时候）
  const THANKS = ['真香！', '趁热吃', '多谢掌柜', '暖到脚底了', '还冒着气呢', '我拿碗去'];
  const HUNGRY = ['碗还空着呢', '闻着味儿了，没见着人', '我不急，肚子急', '就等你这一口了'];
  const thing = (act, label) => { const o = G.map.objects.find((q) => q.act === act); return o && { x: center(o.x + (o.w - 1) / 2), y: center(o.y + o.h - 1), obj: o, label }; };
  /** 比到几点：[几点起, 几点止]。写了哪一市照那一市今天真正的钟点（签能让它早开晚收），没写就到 until。 */
  function span(t, e) {
    const m = t.meal && G.Hours.of(G.state).find((q) => q.key === t.meal);
    return [m ? m.from : 0, t.until || (m ? m.to : end(e))];
  }
  /** 对头也在忙：一小时 pace 个，时快时慢。 */
  function rival(dt, s, t, e) {
    const v = ev(s), [a, b] = span(t, e);
    if (!t.rival || s.clock < a || s.clock >= b) return;
    const was = Math.floor(v.foe);
    v.foe += t.rival.pace * (1 + 0.5 * Math.sin(s.clock * 7 + s.day)) * dt / G.SEC_PER_HOUR;
    if (Math.floor(v.foe) > was) G.bus.emit('day:foe', { id: v.id, foe: Math.floor(v.foe), n: v.n, who: cast(t.rival.who).name });
    if (t.goal && v.foe >= t.goal) finish(s, 1);
  }
  /** 时候到了、店里也收了：比多少的，一个没做也算没赶上。 */
  function whistle(s, t, e) {
    const v = ev(s);
    if (!t.rival || s.clock < span(t, e)[1] || (t.meal && G.Sim.hosting() && s.clock < span(t, e)[1] + 1) || !v.n) return;
    finish(s, v.n > Math.floor(v.foe) ? 2 : 1);
  }
  /** 有对头的差事，每帧都这么走。 */
  const race = (dt, s, t, e) => { rival(dt, s, t, e); if (run && run.t === t) whistle(s, t, e); };
  /** 过了那一市，还差着数（或者一个都没做）。 */
  const missed = (s, t, e) => { const b = span(t, e)[1]; return (t.meal || t.until) && s.clock >= b && (!t.rival || !ev(s).n) && (!G.Sim.hosting() || s.clock >= b + 1); };
  /** 又做了几个；和人比的，自己先到就算赢。 */
  const score = (s, k, how) => { const t = run.t; count(s, k, null, how, t.rival ? 2 : 1); };

  /** 送得出去的菜：点了名的那道；还没学会就什么都行。 */
  function menu(s, t) {
    const can = G.DISH_ORDER.filter((id) => G.Cooking.unlocked(s, id)), pick = t.dish ? can.filter((id) => id === t.dish) : t.hint ? can.filter((id) => G.Orders.match(t.hint, id)) : can;
    return pick.length ? pick : can;
  }
  const holding = (s) => G.sum(ev(s).hold);
  const ready = (s, t) => menu(s, t).filter((id) => s.dishes[id] > 0).sort((a, b) => s.dishes[b] - s.dishes[a])[0] || '';
  const dishName = (s, t) => { const l = menu(s, t); return l.length === 1 ? G.RECIPES[l[0]].name : '一份菜'; };
  const counter = () => G.map.restaurant.pickup.map((c) => ({ x: center(c.x), y: center(c.y) }));
  /** 够得着台上那些菜的地方：出餐台跟前，还有灶边，做好了一伸手就是。 */
  const reach = () => { const r = G.map.restaurant; return counter().concat([r.stoveStand, r.chefStand].map((c) => ({ x: center(c.x), y: center(c.y) }))); };
  /** 食盒还装得下几份：有几位等着装几份，一趟顶多四份。 */
  const room = (s) => Math.min(all('wait').length, CARRY) - holding(s);
  /** 把台上的菜装进食盒，这样不够再添那样。返回装了几份。 */
  function load(s, t) {
    const h = ev(s).hold;
    let got = 0;
    for (let id; room(s) > 0 && (id = ready(s, t));) {
      const n = Math.min(s.dishes[id], room(s)), left = (s.dishes[id] -= n);
      for (const pile of [s.fine, s.daily.premium]) if (pile[id] > left) { if (left) pile[id] = left; else delete pile[id]; }
      h[id] = (h[id] || 0) + n;
      got += n;
    }
    if (!got) return 0;
    run.hot = run.full = (t.secs || HOT) + (holding(s) - 1) * 8;
    G.bus.emit('day:load', { n: holding(s) });
    return got;
  }
  /** 送一趟，和店里端菜一样不用自己一步步按：空着手先去台前装上，再一位一位送过去，送到食盒空了为止；台上没菜就去灶上做。to 是点了名先送的那位。 */
  function trip(s, t, to) {
    if (!run || run.t !== t) return 'none';
    const it = to && to.st === 'wait' ? to : nearest(all('wait')), c = nearest(counter());
    if (!it) return 'none';
    if (holding(s)) return G.Sim.walk(it.x, it.y, () => { if (it.st === 'wait') hand(s, it); if (holding(s)) trip(s, t); }, NEAR + 4);
    return ready(s, t) ? G.Sim.walk(c.x, c.y, () => { if (load(s, t) || holding(s)) trip(s, t, it); }) : G.Sim.navigate(stove(s, t, ''));
  }
  /** 去灶台做：点了名的直接翻到那一页。 */
  const stove = (s, t, label) => { const l = menu(s, t); return Object.assign(thing('stove', label), { kind: 'cook', id: l.length === 1 ? l[0] : '', hint: l.length > 1 && t.hint ? t.hint : '' }); };

  const KINDS = {
    gather: {
      away: true,
      setup(s, t) {
        const who = whose(s, D.today(s), ev(s).step).map(cast);
        run.m = MODES[t.mode] || MODES.still; run.time = 0;
        run.m.setup(s, t);
        for (const it of all()) { if (who.length && kindOf(t)[3]) it.who = who[(it.i + ev(s).n) % who.length]; it.i += ev(s).step; }      // 每一步换个样子
      },
      update(dt, s, t, e, me) {
        if (!me) return;
        if (t.secs && !run.rest) run.time += dt;
        run.m.update(dt, s, t);
      },
      near(s, t) {
        const n = run.m.near && run.m.near(s, t);
        if (n) return n;
        const it = run.m === MODES.hide ? null : nearest(all().filter((p) => p.st === 'lie'));
        return it && far(it) <= REACH ? { label: verbOf(t), target: it } : null;
      },
      act(s, it, t) { if (run.m.act) run.m.act(s, t, it); else if (live(it)) count(s, 1, it); },
      guide: (s, t) => run.m.guide(s, t),
      tip: (t, s) => (MODES[t.mode] || MODES.still).tip(t, s) + (t.secs ? `${t.secs} 秒之内做完，另外有赏。` : ''),
      quick: (t) => !t.secs || run.time <= t.secs,
    },

    /** 这一市接待几位；有对头就是比赛。 */
    serve: {
      update: race,
      served(s, t, e, c) {
        const [a, b] = span(t, e);
        if (s.clock < a || s.clock > b + 1 || (t.hint && !G.Orders.match(t.hint, c.id))) return;
        score(s, 1, 'serve');
      },
      dead: missed,
      tip: (t) => (t.rival ? `${MEAL[t.meal] || '今天'}和${cast(t.rival.who).name}比谁接待的客人多${t.goal ? `，先到 ${t.goal} 位的赢` : ''}。照常开门就行。`
        : `${MEAL[t.meal] || '今天'}接待 ${t.goal} 位${t.hint ? `「${G.Orders.HINTS[t.hint]}」的` : ''}客人。照常开门就行。`),
    },

    /** 从出餐台装上食盒，一份份送到等着的人手里；趁热到的多给三成。 */
    carry: {
      away: true,
      setup(s, t) {
        const n = t.goal - ev(s).n, at = t.spots === 'houses' ? G.shuffle(DOORS.map(([x, y]) => beside(x, y)).filter(Boolean), run.rnd).slice(0, n) : [];
        const more = at.length < n ? scatter(t.spots, n - at.length, run.rnd) : [];
        const keys = [].concat(t.who || []), v = ev(s);
        at.concat(more).forEach((c, i) => {
          const key = keys[(v.n + i) % keys.length], q = own(s, key) || c, p = drop(t, { art: 'guest', x: center(q.x), y: center(q.y), i, seed: Math.floor(run.rnd() * 900), who: key ? cast(key) : null });
          p.st = 'wait';
        });
        run.hot = 0; run.cold = false;
      },
      update(dt, s, t, e, me) {
        if (!me) return;
        if (!holding(s)) { if (!s.open && !run.rest && !G.player.moving && G.player.floor === 1 && far(nearest(counter())) <= NEAR) load(s, t); return; }      // 走到台前站住就装上；开着店，台上是客人的，要按一下才拿
        if (run.hot > 0 && (run.hot -= dt) <= 0) { run.hot = 0; run.cold = true; G.bus.emit('day:cold', {}); }
        const it = nearest(all('wait'));
        if (it && far(it) <= NEAR + 6) hand(s, it);
      },
      near(s, t) {
        const it = holding(s) && nearest(all('wait'));
        if (it && far(it) <= REACH + 6) return { label: '递过去', target: it };
        const id = room(s) > 0 && G.player.floor === 1 && ready(s, t);
        return id && far(nearest(s.open ? counter() : reach())) <= REACH ? { label: `装上${G.RECIPES[id].name}`, target: {}, sp: id } : null;
      },
      act(s, it, t) { if (it.st === 'wait') hand(s, it); else load(s, t); },
      use: (s, t) => load(s, t) > 0,
      /** 点了等着的人：食盒里有就送过去；空着手，他应一声，回去装，台上也空着就先做。 */
      tap(s, t, it) {
        if (!holding(s)) G.bus.emit('day:call', { x: it.x, y: it.y, say: HUNGRY[(it.seed + it.i) % HUNGRY.length], dish: ready(s, t) });
        G.Sim.navigate({ x: it.x, y: it.y, go: () => trip(s, t, it) });
      },
      guide(s, t) {
        const it = nearest(all('wait')), c = nearest(counter()), say = `还有 ${all('wait').length} 位等着吃`, go = () => trip(s, t);
        if (holding(s) && it) return { x: it.x, y: it.y, label: it.who ? `送给${it.who.name}` : '送饭', say, btn: '趁热送过去', go };
        return ready(s, t) ? { x: c.x, y: c.y, label: '装食盒', say, btn: '装上送过去', go } : Object.assign(stove(s, t, `做${dishName(s, t)}`), { say, btn: '先去灶上做' });
      },
      tip: (t, s) => `把${s ? dishName(s, t) : '菜'}送到 ${t.goal} 位街坊手里：灶上做好，到出餐台装进食盒，一趟四份。菜钱照给，趁热到的多给三成。`,
    },

    /** 抓几条，或者一共多长。 */
    catch: {
      away: true,
      update: race,
      caught(s, t, e, c) { if ((!t.sp || c.sp === t.sp) && s.clock <= span(t, e)[1]) score(s, t.by === 'cm' ? Math.round(c.cm || 0) : c.n || 1, 'catch'); },
      guide(s, t) { const f = G.Fishing.nearest(G.player.x, G.player.y, 1e9, (q) => !q.out && !q.junk && (!t.sp || q.sp === t.sp) && G.tool(s).tier >= q.def.tier); return f && { x: f.x, y: f.y, fish: f, label: f.def.name }; },
      dead: missed,
      tip: (t) => `${t.rival ? `和${cast(t.rival.who).name}比，看谁先抓满` : '抓'} ${t.goal} ${t.by === 'cm' ? '厘米长的' : '条'}${t.sp ? G.FISH[t.sp].name : '鱼'}${t.by === 'cm' ? '，一条条加起来算' : ''}。`,
    },

    /** 掌勺做成几锅。 */
    cook: {
      /** 捎来的料叫厨师先用掉了：她走到灶边再补一锅的，只补一回。 */
      update(dt, s, t, e, me) {
        const at = me && !run.fed && !t.bring && thing('stove');
        if (at && far(at) < 40) { run.fed = true; supply(s, t, e); }
      },
      cooked(s, t, e, c) { if (c.grade > 0 && (!t.perfect || c.grade === 2) && menu(s, t).includes(c.id)) count(s, 1, null, 'cook'); },
      guide: (s, t) => stove(s, t, `做${dishName(s, t)}`),
      tip: (t, s) => `到灶上${t.perfect ? '火候正好地' : ''}做成 ${t.goal} 锅${s ? dishName(s, t).replace('一份', '') : '菜'}。`,
    },

    /** 要几份料：地里熟着就先收够，再走到他跟前递过去；不够的先给这些。 */
    give: {
      away: true,
      near: (s, t) => (D.folk && s.inv[t.item] > 0 && far(D.folk.a) <= HAIL + 6 ? { label: '给' + G.ITEMS[t.item].name, target: { play: true }, sp: t.item } : null),
      act(s, it, t) {
        const n = Math.min(s.inv[t.item] || 0, t.goal - ev(s).n);
        if (n > 0) { G.takeItems(s, { [t.item]: n }); count(s, n, null, 'give'); }
      },
      guide(s, t) {
        const have = s.inv[t.item] || 0, need = t.goal - ev(s).n, a = D.folk && D.folk.a;
        const give = () => G.Sim.walk(a.x, a.y + 12, () => { if (run && run.t === t && !talking) run.k.act(s, null, t); }, HAIL);
        if (!a || !have || (have < need && G.Farm.ripe(s, t.item))) return G.Farm.lead(s, t.item, need, a && give);
        return { x: a.x, y: a.y, label: '找' + D.folk.name, btn: `送${G.ITEMS[t.item].name}过去`, go: give };
      },
      tip: (t) => `攒够 ${t.goal} 份${G.ITEMS[t.item].name}，走到跟前递过去。一回给不完，分几回也行。`,
    },

    /** 七包的小游戏：说完话就开；没玩好再来一局。 */
    play: {
      away: true,
      setup(s, t, fresh) { run.wait = fresh ? 0.35 : 0; },
      update(dt, s, t, e, me) { if (me && !run.rest && run.wait > 0 && free() && (run.wait -= dt) <= 0) game(s, t); },
      near: (s, t) => (D.folk && !(run.wait > 0) && far(D.folk.a) <= HAIL + 6 ? { label: again(t), target: { play: true } } : null),
      act: (s, it, t) => game(s, t),
      guide: (s, t) => D.folk && { x: D.folk.a.x, y: D.folk.a.y, label: '找' + D.folk.name, btn: again(t),
        go: () => G.Sim.walk(D.folk.a.x, D.folk.a.y + 12, () => { if (run && run.t === t && !talking) game(s, t); }, HAIL) },
      tip: () => (D.folk ? `找${D.folk.name}玩一局。没玩好也不要紧，能再来。` : '玩一局。没玩好也不要紧，能再来。'),
    },

    /** 换一身应景的。手头没有合适的，就不为难人。 */
    wear: {
      away: true,
      update(dt, s, t) { const own = Object.keys(s.bazaar.clothes).concat(Object.keys(s.wear.own)), fits = (id) => { const c = id && (G.CLOTHES[id] || G.HATS[id]); return !!c && (c.tags || []).includes(t.tag); }; if (fits(s.bazaar.wear) || fits(s.wear.hat) || !own.some(fits)) finish(s); },
      guide: () => thing('home', '换身衣裳'),
      tip: () => '回小屋的衣橱，换一身应景的。',
    },
    /** 在小屋里再添几件家具；手里没剩下的，就从已经摆着的里头算，不为难人。 */
    place: {
      away: true,
      setup(s, t, fresh) { if (fresh) ev(s).base = Math.min(s.home.put.length, G.sum(s.home.own) - t.n); },
      update(dt, s, t) { const v = ev(s); v.n = G.clamp(s.home.put.length - v.base, 0, t.n); if (v.n >= t.n) finish(s); },
      guide: () => thing('home', '回小屋'),
      tip: (t) => `回小屋，添上 ${t.n} 件家具。`,
    },
  };
  const MEAL = { lunch: '午市', dinner: '晚市' };
  /** 递一份到人手里：菜钱照给，热乎的多三成。 */
  function hand(s, it) {
    const h = ev(s).hold, id = Object.keys(h).find((k) => h[k] > 0), hot = run.hot > 0, pay = Math.round(G.menuPrice(s, id) * (hot ? 1.3 : 1));
    if (--h[id] <= 0) delete h[id];
    G.addCoins(s, pay, true);
    G.bus.emit('day:hand', { x: it.x, y: it.y, id, hot, pay, say: THANKS[(it.seed + it.i) % THANKS.length], left: holding(s) });
    count(s, 1, it, hot ? 'hot' : 'cold', run.cold ? 1 : 2);
  }
  /** 这一步要走到来叫她的人跟前做：玩小游戏；手上有他要的料。 */
  const meets = (s) => !!run && (run.k === KINDS.play || (run.k === KINDS.give && s.inv[run.t.item] > 0));
  const again = (t) => t.verb || (run.tried ? '再来一局' : '来一局');
  /** 开一局小游戏。没有界面（测试里）就当玩好了。 */
  function game(s, t) {
    const my = ++turn;
    run.wait = 0; run.tried = true;
    talking = true;
    const done = (r) => { if (my !== turn) return; talking = false; if (r && r.grade > 0) finish(s, r.grade); else G.bus.emit('day:retry', { id: ev(s).id }); };
    if (D.play) D.play(t.game, typeof t.opts === 'function' ? t.opts(s) : t.opts || {}, done); else done({ grade: 1 });
  }

  // ---------- 每帧 ----------

  const TRAIL = 5, STEP = 15;          // 跟在身后的：每走这么远记一个脚印、两个之间隔几像素
  let trail = [];
  /** 拿到的、收摊的淡出去再清掉；抓到的一个跟一个走在她身后。 */
  function fade(dt) {
    const p = G.player, last = trail[0];
    if (!last || G.dist(last.x, last.y, p.x, p.y) >= TRAIL) { trail.unshift({ x: p.x, y: p.y }); trail.length = Math.min(trail.length, 60); }
    let k = 0;
    for (const it of D.props) {
      it.t += dt;
      if (it.st !== 'tail') continue;
      const at = Math.round((++k * STEP + 3) / TRAIL);
      if (at >= trail.length) { it.go = false; continue; }        // 她还没走开几步，先在原地等着
      const to = trail[at], d = G.dist(it.x, it.y, to.x, to.y), n = Math.min(d, (d > 60 ? 200 : 78) * dt);
      it.go = d > 3;
      if (d > 0.5) { it.x += (to.x - it.x) / d * n; it.y += (to.y - it.y) / d * n; }
      if (it.go && Math.abs(to.x - it.x) > 1) it.left = to.x < it.x;
    }
    const gone = (q) => (q.st === 'got' || q.st === 'out') && q.t > (q.art === 'guest' ? 1.8 : 0.5);      // 接了碗的人多站一会儿
    if (D.props.some(gone)) D.props = D.props.filter((q) => !gone(q));
  }
  /** 村里又盖了房子：压在底下的挪到边上。 */
  function shuffleOut(s) {
    moved = false;
    for (const it of all()) if (!dry(it.x, it.y)) { const c = beside(tile(it.x), tile(it.y)) || G.map.spots.start; it.x = center(c.x); it.y = center(c.y); }
    if (run && run.cells) run.cells = run.cells.filter((c) => open(c.x, c.y));
    if (D.folk && !G.Map.walkable(G.map, tile(D.folk.a.x), tile(D.folk.a.y))) stand(D.today(s));
  }
  /** 等着说话的人：有座位的回去坐着，接柿子的站到树底下，孩子跟着跑，别的各回各处。收了尾就走开、淡出去。 */
  function mind(dt, s) {
    const f = D.folk;
    f.t += dt;
    if (f.st !== 'bye' && shut(ev(s))) { const g = G.map.spots.start; f.st = 'bye'; f.t = 0; f.a.speed = 44; f.mates.forEach((m) => { m.seat = null; }); G.Actor.goTo(f.a, G.map, g.x, g.y); }
    if (f.st === 'bye') {
      f.fade = Math.max(0, 1 - Math.max(0, f.t - 1.4) / 0.8);
      if (f.t > 2.2) { D.folk = null; return; }
      G.Actor.update(f.a, G.map, dt);
    } else {
      const kid = f.small && run && !run.rest && run.k.away, d = far(f.a), tree = run && run.tree;
      if (kid && !f.seat && !tree && d < 40) G.Actor.stop(f.a);
      stroll(f, f.seat || (tree ? { x: tree.x + 1, y: tree.y + 1 } : kid ? (d > 70 ? G.Actor.tileOf(G.player) : null) : run && f.t > 1.5 ? f.at : null), kid ? 80 : 50, dt);
    }
    herd(dt, f.small ? 80 : 50);
    if (f.st !== 'bye') for (const q of [f].concat(f.mates)) if (!q.a.moving && far(q.a) < 60) G.Actor.face(q.a, G.player.x, G.player.y);
  }

  // ---------- 对门的面摊、第 30 天的长桌 ----------

  const STALL = { day: 3, x: 17, y: 25 };        // 第几天起支着，三娘站在哪一格；柜台在她南边一排，三格宽。挨着渡口，过节搭台子也碍不着
  /** 面摊支在哪儿：{ x, y } 是三娘站的那一格；还没来、长桌摆开了、人在外镇是 null。 */
  D.stall = (s) => (!G.Town.at && G.Year.nth(s) >= STALL.day && !D.feast(s) ? STALL : null);
  /** 自己有地方站的人，站在哪一格；别人是 null。 */
  const own = (s, key) => (key === 'sanniang' ? D.stall(s) : null);

  /** 拼起来的长桌：{ x, y 西头那一格, w 几格长, step 做到第几步, who 坐着的人 }；还没拼起来、没有这回事是 null。 */
  D.feast = (s) => {
    const e = D.today(s), C = G.DayLore.CAST;
    if (!e || !e.table || !ev(s).step) return null;
    const who = over(s, e) ? Object.keys(C).filter((k) => C[k].name !== G.Story.HER && (C[k].name !== G.Story.HIM || s.tale.home > 0)).map(cast) : [];
    return { x: e.table.at[0], y: e.table.at[1], w: e.table.w, step: ev(s).step, who };
  };
  /** 人到齐了，就等她入席：给她留的座在桌子靠外那边的正中。 */
  const waiting = (s, e) => !!e.table && ev(s).st === 'on' && over(s, e);
  const chair = (e) => ({ x: (e.table.at[0] + e.table.w / 2) * TILE, y: (e.table.at[1] + 2) * TILE });
  /** 入席：坐到给她留的位子上，脸朝桌子。 */
  const sitDown = (e) => { const p = G.player; G.Actor.stop(p); p.intent = null; Object.assign(p, chair(e), { dir: 'up' }); };

  // 这两样占着地方，人绕着走。地图重搭过就再占一遍，收走了让出来
  let held = { map: null, key: '', cells: [] };
  function occupy(s) {
    if (G.Town.at) return;
    const m = G.map, F = D.feast(s), at = D.stall(s), key = F ? 'feast' : at ? 'stall' : '';
    if (held.map === m && held.key === key) return;
    if (held.map === m) for (const i of held.cells) m.blocked[i] = 0;
    const row = (x, y, w) => Array.from({ length: w }, (_, i) => y * m.w + x + i);
    const cells = (F ? row(F.x, F.y, F.w).concat(row(F.x, F.y + 1, F.w)) : at ? row(at.x - 1, at.y + 1, 3) : []).filter((i) => !m.blocked[i]);
    for (const i of cells) m.blocked[i] = 1;
    held = { map: m, key, cells };
    land = null;
  }

  const nigh = (e) => { const p = G.player, x0 = e.table.at[0] * TILE; return G.dist(G.clamp(p.x, x0, x0 + e.table.w * TILE), center(e.table.at[1]), p.x, p.y) < 40; };

  D.update = (dt, s, me) => {
    const e = D.today(s), v = ev(s);
    occupy(s);
    if (me) { if (moved) shuffleOut(s); fade(dt); if (D.folk && !talking && D.folk.st !== 'come') mind(dt, s); }
    if (!e || talking || shut(v)) return;
    if (v.st === 'on' && run && going(run) && run.k.update) { run.rest = folded(s, run.t); run.k.update(dt, s, run.t, e, me); }
    const t = task(s, e), done = v.st === 'on' && over(s, e), gone = !done && (s.clock >= end(e) || !!(v.st && t && KINDS[t.kind].dead && KINDS[t.kind].dead(s, t, e)));
    const up = s.clock >= from(e) || !!v.st;
    if (!me && up && !v.st && !gone) knock(e);
    if (!me || talking) return;
    if (up && !D.folk && !waiting(s, e)) stand(e);
    const say = gone ? 'late' : done ? 'done' : !v.st ? up && !folded(s, t) && 'talk' : run && run.say && !folded(s, t) && 'say';
    calm = say && free(say === 'say' || say === 'done') ? calm + dt : 0;
    if (!say || calm < QUIET) { if (D.folk && D.folk.st === 'come') D.folk.st = 'idle'; return; }
    if (waiting(s, e)) { if (nigh(e)) { sitDown(e); tell(s, e, say); } return; }
    if (G.Sim.resting) G.Sim.wake('day', `${cast(e.who).name}来找你了`);
    if ((say === 'say' && !run.come) || fetch(dt)) tell(s, e, say);
  };
  /** 话还没轮上说的那一步先不动手；招呼客人的不等，来了就得接。 */
  const going = (r) => !r.say || r.k === KINDS.serve;
  /** 她在屋里歇着，外头有人来找：敲敲门，叫醒她。一件事只敲一回。 */
  function knock(e) {
    if (!G.Home.inside || !G.Sim.resting || knocked === e.id) return;
    knocked = e.id;
    G.Sim.wake('day', `有人敲门：${cast(e.who).name}在${WHERE[e.post] || '外头'}等你`);
  }
  /** 做成了的收尾：说完当面给礼。比输了的有自己那段。 */
  const ending = (s, e, then) => speak(s, ev(s).foe > ev(s).n && e.lose ? e.lose : e.done, () => { close(s, 1); if (then) then(); }, { gifts: D.gifts(s, e, false), open: e.open });
  /** 做成了、话还没说上，她就要睡了（没雇人的，忙到收市才有空）：先听完再睡，长桌先请她入席。返回 true：这会儿先别睡，听完了自己接着睡。 */
  D.hold = (s, then) => {
    const e = D.today(s), inside = G.Home.inside;
    if (talking) return true;
    if (!D.show || !e || ev(s).st !== 'on' || !over(s, e)) return false;
    if (e.table) { if (inside) G.Home.leave(); sitDown(e); }
    ending(s, e, () => { if (inside && !G.Home.inside) G.Home.enter(); then(); });
    return true;
  };
  /** 到跟前了，该说哪一段说哪一段。 */
  function tell(s, e, say) {
    const t = task(s, e), f = D.folk;
    if (f) {
      f.st = 'idle'; f.t = f.re = 0;
      for (const q of [f].concat(f.mates)) { G.Actor.stop(q.a); G.Actor.face(q.a, G.player.x, G.player.y); }
      if (far(f.a) < 60) G.Actor.face(G.player, f.a.x, f.a.y);
    }
    if (say === 'talk') speak(s, [e.talk, t && t.say], () => start(s, e));
    else if (say === 'say') speak(s, run.t.say, () => { if (run) { run.say = false; begin(); } });
    else if (say === 'done') ending(s, e);
    else speak(s, e.late, () => close(s, 2), { gifts: D.gifts(s, e, true), open: e.open });
  }

  // ---------- 动作键、点击、指路、横幅 ----------

  const shut = (v) => v.st === 'done' || v.st === 'late';
  /** 正做着，也腾得出手。 */
  const doing = (s) => ev(s).st === 'on' && !!run && !run.say && !talking && !folded(s, run.t);
  D.near = () => {
    const s = G.state, e = D.today(s), v = ev(s), f = D.folk;
    if (!e || talking || shut(v)) return null;
    if (f && !v.st && !folded(s, task(s, e)) && far(f.a) <= HAIL + 6) return { kind: 'day', label: '说话', target: { sp: 'chat', talk: true } };
    const n = doing(s) && run.k.near && run.k.near(s, run.t);
    if (!n) return null;
    n.target.sp = n.sp || icon(e, run.t);
    return { kind: 'day', label: n.label, target: n.target };
  };
  /** 动作键、横幅上画什么：收东西就画那样东西（art/days.js 里 day_ 开头的图标），别的画这件事的。 */
  const icon = (e, t) => (t && t.kind === 'gather' ? 'day_' + t.prop : e.icon);
  D.act = (target) => {
    const s = G.state, e = D.today(s);
    if (!e || talking) return;
    if (target.talk) { if (!ev(s).st) tell(s, e, 'talk'); return; }
    if (run && !run.say && run.k.act) run.k.act(s, target, run.t);
  };
  /** 走到地图上这样东西跟前了，归这件事管就办了，返回真：出餐台是装食盒。 */
  D.use = (o) => { const s = G.state; return o.act === 'counter' && doing(s) && !!run.k.use && run.k.use(s, run.t); };
  /** 点了画面上 (x, y) 这一点：点人就走过去说话，点东西就走过去拿。用上了返回 true。 */
  D.pick = (x, y) => {
    const s = G.state, e = D.today(s), v = ev(s), f = D.folk;
    if (!e || talking || shut(v) || folded(s, task(s, e))) return false;
    const on = (q) => Math.abs(x - q.a.x) < 12 && y > q.a.y - 32 && y < q.a.y + 8;
    if (f && (!v.st || meets(s)) && on(f)) {
      if (far(f.a) <= HAIL + 6) D.act(v.st ? { play: true } : { talk: true }); else G.Sim.navigate(v.st ? run.k.guide(s, run.t) : { x: f.a.x, y: f.a.y + 12 });
      return true;
    }
    if (!doing(s)) return false;
    const it = all().filter((p) => p.st !== 'hid').reduce((b, p) => { const d = G.dist(p.x, p.y - 5 - p.z, x, y); return d <= (p.art === 'guest' ? 18 : 15) && (!b || d < b.d) ? { p, d } : b; }, null);
    if (!it) {                                                                  // 点了来叫她的人：把怎么做再说一遍；钟点过了就不说了。这一下该走到哪儿还走到哪儿
      const who = f && [f].concat(f.mates).find(on), card = who && D.card(s);
      if (card) G.bus.emit('day:tip', { who: who.name, text: card.tip });
      return false;
    }
    const tap = (run.m || run.k).tap;
    if (tap) tap(s, run.t, it.p); else G.Sim.navigate({ x: it.p.x, y: it.p.y });
    return true;
  };
  /** 过了钟点，也没什么可等的了。做成了的还欠着一段话；店里还有客人，招呼完了才算。 */
  const past = (s, e) => s.clock >= end(e) && !(ev(s).st === 'on' && (over(s, e) || (task(s, e).meal && G.Sim.hosting())));
  /** 箭头指哪儿：{ x, y, label }，btn 是「带我去」换成更准的说法，赶时间的再带一句 say，大按钮上也写着；{ hush } 是正忙着、没有哪一点好指；没有返回 null。 */
  D.guide = (s) => {
    const e = D.today(s), v = ev(s), f = D.folk;
    if (!e || talking || shut(v) || past(s, e) || folded(s, task(s, e))) return null;
    if (waiting(s, e)) return Object.assign(chair(e), { label: '长桌' });
    if (!v.st) return f && s.clock >= from(e) ? { x: f.a.x, y: f.a.y, label: '找' + f.name } : null;
    return run && !run.say && run.k.guide ? run.k.guide(s, run.t) || null : null;
  };
  /** 会掉东西的那棵树在哪一格；没有返回 null。 */
  D.spot = () => (run && run.tree ? { x: run.tree.x, y: run.tree.y } : null);
  /** 正做着的这一步，画画要看的：{ t, kind, mode, hot 食盒还热几秒, full 装上时能热几秒, hold 端着几份, dish 送的哪道菜, rest 收着, tree 会掉东西的树 }；没有返回 null。 */
  D.now = () => {
    if (!run) return null;
    const s = G.state, t = run.t, held = Object.keys(ev(s).hold)[0] || '';
    return { t, kind: t.kind, mode: t.kind === 'gather' ? t.mode || 'still' : '', hot: run.hot || 0, full: run.full || 1, hold: holding(s), dish: held || (t.kind === 'carry' && menu(s, t).length === 1 ? menu(s, t)[0] : ''), rest: !!run.rest, tree: run.tree || null };
  };
  D.wind = { on: false, a: 0 };
  /** 正比着抓鱼：鱼篓满了也装得下，不然比到一半没处放。 */
  D.racing = () => !!run && run.k === KINDS.catch && !run.say;

  /** 还没接的委托，一句话说怎么做。 */
  D.brief = (s, e) => { const t = steps(e)[0]; return t ? KINDS[t.kind].tip(t, s) : ''; };
  const WHERE = { home: '小屋门口', shop: '小馆门口', garden: '菜园边', river: '河边', beach: '沙滩上', bridge: '桥头' };
  /** 还剩多久，说成人话。 */
  const left = (h) => (h >= 1 ? `${Math.round(h * 2) / 2} 小时` : `${Math.max(10, Math.round(h * 6) * 10)} 分钟`);
  /**
   * 横幅上写什么：{ id, title, text, n, goal, foe, rival 对头叫什么, icon, hot 快来不及了, left 还剩多久, tip 怎么做, secs 还有几秒算漂亮, frac, step 第几步, of 一共几步, st }；没有返回 null。
   * st：'soon' 晚些时候才来 | 'wait' 人在等 | 'on' 正做着 | 'tell' 做完了还没说话。
   */
  D.card = (s) => {
    const e = D.today(s), v = ev(s);
    if (!e || shut(v) || past(s, e)) return null;
    const t = task(s, e), to = t && (t.meal || t.until) && v.st ? Math.min(end(e), span(t, e)[1]) : end(e);
    const base = { id: e.id, title: e.title, icon: icon(e, t), who: cast(e.who).name, n: v.n, goal: (t && (t.goal || t.n)) || 0, foe: t && t.rival ? Math.floor(v.foe) : 0, rival: t && t.rival ? cast(t.rival.who).name : '', hot: to - s.clock < 1, left: left(Math.max(0, to - s.clock)), frac: 0, tip: '', secs: 0, step: v.step + 1, of: steps(e).length };
    if (folded(s, t)) return null;
    if (!v.st && s.clock < from(e)) return Object.assign(base, { st: 'soon', text: e.title, goal: 0, foe: 0, rival: '', left: G.fmtTime(from(e)), hot: false });
    if (!v.st) return Object.assign(base, { st: 'wait', text: `${base.who}在${WHERE[e.post] || '外头'}等你`, goal: 0, foe: 0, rival: '' });
    if (!t) return Object.assign(base, { st: 'tell', text: e.table ? '大伙儿在长桌边等你' : e.title, goal: 0, frac: 1, step: v.step });
    return Object.assign(base, { st: 'on', text: e.title, tip: t.tip || KINDS[t.kind].tip(t, s), frac: (v.step + (base.goal ? v.n / base.goal : 0)) / base.of, secs: t.secs && t.kind === 'gather' && run ? Math.max(0, Math.ceil(t.secs - (run.time || 0))) : 0 });
  };

  // ---------- 开局 ----------

  /** 村里出了件事，正做着的这一步听不听。 */
  const hear = (what) => (x) => { const s = G.state, e = s && D.today(s); if (run && going(run) && ev(s).st === 'on' && run.k[what]) run.k[what](s, run.t, e, x); };
  const hooks = [
    ['map:changed', () => { land = null; moved = true; }],
    ['customer:served', hear('served')], ['fish:caught', hear('caught')], ['wok:done', hear('cooked')],
  ];
  /** 开局、换了一天，重新摆一遍。 */
  D.init = (s) => {
    for (const [evt, fn] of hooks) { G.bus.off(evt, fn); G.bus.on(evt, fn); }
    if (!G.Sim.extras.includes(D)) G.Sim.extras.push(D);
    turn++;
    talking = moved = false; calm = 0; run = null; knocked = ''; land = null; trail = [];
    D.folk = null; D.props = []; D.wind = { on: false, a: 0 };
    const v = ev(s);
    giveBack(s);
    if (!v.id && !v.st && !v.offer.length) {
      D.morning(s);
      const e = D.today(s);
      if (e && s.clock > end(e) - SPARE) v.id = '';
    }
    const e = D.today(s);
    occupy(s);
    if (e && !shut(v) && !waiting(s, e) && (v.st || s.clock >= from(e))) stand(e);
    if (v.st === 'on') setup(s);
  };
})(globalThis.G = globalThis.G || {});
