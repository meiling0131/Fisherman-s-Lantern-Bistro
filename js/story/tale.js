// 一年的故事：桌上的家书、捎话的客人、十二桩心愿，还有他回来的那一晚。话都写在 story/story.js，这里只管规则。不依赖 DOM。
// state.tale = { from 哪天过寒露（0 还没开始）, read 读过几封信, said 每封回了哪一句, met 来过的捎话客人, news 刚走的那位（话还没说给玩家听）,
//                hopes 心愿 -> 哪天做成的, lit 点过渔火没有, home 他哪天回来的（0 还没回来）, grade 那碗汤做得怎么样 }
// 那一晚走到哪一步是运行时的 T.night = { stage, dish, cooked, grade, guest }，读档回来从船来重新开始：
//   boat 船到了渡口 | walk 接上了，正往家走 | cook 坐下了，等一碗鱼汤 | eat 端上了
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = (G.Tale = { night: null, zhou: null, show: null });
  const NOON = 11;                 // 捎话的客人几点以后来
  const AGAIN = 2;                 // 没招待好，隔多久再来（游戏小时）
  const LOOK = 3;                  // 到第几天，没看过心愿单也开始算
  const DARK = 18;                 // 几点以后，客人寻着河灯来
  const LAMP = 0.01;               //           亮一盏多百分之几
  T.FROM = 20;                     // 他回来那晚：收了摊，最早几点船到
  T.LATEST = 23;                   //             还开着门，最晚等到几点
  const SIP = 1.2;                 // 端上桌以后，过多久才往下说（秒）
  const OUT = 17.4, LIGHT = 18;    // 回来以后：每天几点从村口走过来，几点点灯
  const OIL = 30;                  //           添多少渔火
  const POST = { x: 19, y: 23 };   //           站在小馆门前的灯下
  let retry = 0;                   // 捎话的客人几点以后再来
  let clock = 0;                   // 端上桌以后过了几秒

  /** 每天早上、读档时重新开始。 */
  T.init = () => { T.night = null; T.zhou = null; retry = 0; };

  // 放一段画面，放完再往下走。ui/scenes.js 会把 T.show 接上；没接上就当放完了。
  const play = (id, done, o) => { if (T.show) T.show(id, done, o); else done(); };

  /** 故事开始：放完开场，今天就是寒露。 */
  T.begin = (s, done) => play('prologue', () => { s.tale.from = s.day; done(); });

  // ---------- 家书 ----------

  /** 第 i 封信写了什么：{ id, term, where, lines, gift, replies, said 回了哪句 }。 */
  T.letter = (s, i) => {
    const l = G.Story.LETTERS[i], prev = G.Story.LETTERS[i - 1];
    const echo = l.echo && l.echo[s.tale.said[prev.id] || 0];
    const lines = l.lines.map((t) => (t === '*' ? echo : t)), note = noteOf(s, i);
    if (note) lines.splice(note.at, 0, note.text);
    return {
      i, id: l.id, term: G.Year.TERMS[(l.day - 1) % G.Year.DAYS], where: l.where, replies: l.replies, lines,
      gift: l.gift ? G.Evening.gift(s, l.gift) : null,
      said: s.tale.read > i ? l.replies[s.tale.said[l.id]] || '' : '',
    };
  };
  /** 第 i 封信里，说起支线的那一段，见 story/side.js；没有返回 null。 */
  const noteOf = (s, i) => { const l = G.Story.LETTERS[i]; return G.Side.note(s, l.id, l.day + s.tale.from - 1, s.tale.read > i); };
  /** 今早桌上还没读的那封；没有返回 null。 */
  T.mail = (s) => {
    const i = s.tale.read, l = G.Story.LETTERS[i];
    return l && G.Year.nth(s) >= l.day && (!l.after || s.tale.home) ? T.letter(s, i) : null;
  };
  /** 明早桌上会不会有新的信。 */
  T.coming = (s) => { const l = G.Story.LETTERS[s.tale.read]; return s.tale.from > 0 && !!l && !l.after && l.day === G.Year.nth(s) + 1; };
  /** 读完、回了第 pick 句。返回随信收到的东西 { icon, text }，没有返回 null。 */
  T.read = (s, pick) => {
    const m = T.mail(s);
    if (!m) return null;
    const l = G.Story.LETTERS[m.i], note = noteOf(s, m.i);
    if (note) s.side.told[l.id] = note.key;
    s.tale.read++;
    if (l.replies.length) s.tale.said[l.id] = pick ? 1 : 0;
    const got = l.gift ? G.Evening.accept(s, l.gift) : null;
    G.bus.emit('tale:read', { id: l.id, gift: got });
    return got;
  };

  // ---------- 捎话的客人 ----------

  /** 这会儿该进门的捎话客人；没有返回 null。 */
  T.visitor = (s) => {
    if (!s.tale.from || s.tale.home || s.clock < NOON || s.clock < retry) return null;
    const n = G.Year.nth(s);
    const v = G.Story.VISITORS.find((q) => n >= q.day && !s.tale.met[q.id]);
    return v ? G.Side.fellow(s, v) : null;
  };
  const caller = (s, id) => { const v = G.Story.VISITORS.find((q) => q.id === id); return v && G.Side.fellow(s, v); };
  /** 他坐下时头顶那句。支线的客人也从这儿问。 */
  T.hello = (s, id) => { const v = caller(s, id); return v ? v.hello : G.Side.hello(id); };
  /** 他吃完了：留下话和东西。话先记着，等玩家手上没事再说。 */
  T.met = (s, id) => {
    const v = caller(s, id);
    if (!v) return G.Side.met(s, id);
    if (s.tale.met[id]) return;
    s.tale.met[id] = s.day;
    s.tale.news = id;
    G.bus.emit('tale:visit', { id, name: v.name, gift: G.Evening.accept(s, v.gift) });
  };
  /** 捎来的话还没说给玩家听：{ name, seed, lines, gift }；没有返回 null。 */
  T.news = (s) => { const v = caller(s, s.tale.news); return v ? { name: v.name, seed: v.seed, lines: v.lines, gift: G.Evening.gift(s, v.gift) } : null; };
  T.heard = (s) => { s.tale.news = ''; };
  /** 他没吃上就走了：过一阵子再来。 */
  T.missed = (s, id) => { if (caller(s, id)) retry = s.clock + AGAIN; else G.Side.missed(s); };

  // ---------- 心愿 ----------

  const kinds = (o) => Object.keys(o).filter((k) => o[k] > 0).length;
  // 一下就做成的
  const DONE = {
    glow: (s) => s.tale.lit,
    forte: (s) => Object.keys(s.forte).length > 0,
    garden: (s) => s.buildings.garden > 0,
    pier: (s) => s.buildings.pier > 0,
  };
  // 要攒着数的：[现在有多少, 要多少]
  const AT = {
    hall: (s) => [s.buildings.restaurant, 3],
    cat: (s) => [s.cat.home ? G.Events.CAT_TAME : s.cat.fed, G.Events.CAT_TAME],
    village: (s) => [G.HOUSE_IDS.filter((id) => s.buildings[id] > 0).length, 3],
    stars: (s) => [G.stars(s), 5],
    fish: (s) => [kinds(s.stats.caught), 10],
    father: (s) => [s.story[G.Story.FATHER] || 0, 3],
    gold: (s) => [Object.keys(s.plaques).filter((id) => s.plaques[id] === 3).length, 3],
    tower: (s) => [s.buildings.restaurant, 6],
  };
  const done = (s, id) => { if (DONE[id]) return DONE[id](s); const [n, need] = AT[id](s); return n >= need; };
  /** 心愿单：[{ id, text, how 怎么做, coins, day 哪天做成的（0 还没有）, at [有多少, 要多少] 或 null }]。 */
  T.hopes = (s) => G.Story.HOPES.map((h) => ({ id: h.id, text: h.text, how: h.how, coins: h.coins, day: s.tale.hopes[h.id] || 0, at: AT[h.id] ? AT[h.id](s) : null }));
  /** 做成了几桩，也就是河上亮着几盏灯。 */
  T.count = (s) => Object.keys(s.tale.hopes).length;
  /** 天黑以后，客人多几倍；白天是 1。 */
  T.crowd = (s, clock) => (clock >= DARK ? 1 + LAMP * T.count(s) : 1);
  /** 每帧看一眼：刚做成的记下来，给钱。做成就是做成了，以后掉下来也不收回。 */
  T.check = (s) => {
    if (!s.tale.from || (!s.flags.hopes && G.Year.nth(s) < LOOK)) return;
    const list = G.Story.HOPES.filter((h) => !s.tale.hopes[h.id] && done(s, h.id));
    if (!list.length) return;
    const coins = list.reduce((n, h) => n + h.coins, 0);
    for (const h of list) s.tale.hopes[h.id] = s.day;
    G.addCoins(s, coins, false);
    G.bus.emit('tale:hope', { ids: list.map((h) => h.id), coins });
  };

  // ---------- 他回来的那一晚 ----------

  /** 今晚（或者早就）该到了，人还没回来。 */
  T.due = (s) => s.tale.from > 0 && !s.tale.home && G.Year.nth(s) >= G.Year.DAYS;

  /** 船到渡口：店里清场，钟停住。 */
  T.arrive = (s) => {
    G.Sim.cancel();
    G.Restaurant.clear(s);
    G.Glow.reset();
    G.Restaurant.setOpen(s, false);
    if (G.Events.catWild()) G.Events.shoo();                    // 馋猫今晚别来添乱
    T.night = { stage: 'boat', dish: '', cooked: false, grade: 0, guest: null, gave: false };
    G.bus.emit('tale:boat', {});
  };
  /** 他来之前不许睡：直接去渡口等。返回 true 表示今晚先别睡。 */
  T.hold = (s) => {
    if (!T.night && !T.due(s)) return false;
    if (G.Home.inside) G.Home.leave();
    G.Inn.leave();
    if (!T.night) { s.clock = Math.max(s.clock, T.FROM); T.arrive(s); }
    return true;
  };

  /** 走到船边，接上他，一路走回小馆。 */
  T.meet = (s) => {
    if (!T.night || T.night.stage !== 'boat') return;
    T.night.stage = 'walk';
    G.bus.emit('tale:meet', {});
    play('meet', () => play('walk', () => seat(s)));
  };
  /** 他坐下，点一碗鱼汤。 */
  function seat(s) {
    const n = T.night, at = G.map.restaurant.pickup[0];
    n.stage = 'cook';
    n.dish = G.Cooking.unlocked(s, 'crucian_soup') ? 'crucian_soup' : 'big_soup';
    G.Actor.place(G.player, at.x, at.y);
    n.guest = G.Restaurant.host(s, n.dish);
    G.bus.emit('tale:seat', { dish: n.dish });
    supply(s);
  }
  /** 料不够，用他船上拎来的。 */
  function supply(s) {
    const n = T.night, needs = G.RECIPES[n.dish].needs;
    if (n.cooked || G.hasItems(s, needs)) return;
    for (const it of Object.keys(needs)) s.inv[it] = Math.max(s.inv[it] || 0, needs[it]);
    if (!n.gave) G.bus.emit('tale:fish', {});
    n.gave = true;
  }
  /** 掌勺出锅（由 base/sim.js 挂到事件上）：给他的那碗得亲手现做。 */
  T.cooked = (e) => {
    const n = T.night;
    if (n && n.stage === 'cook' && e.id === n.dish) { n.cooked = true; n.grade = e.grade; }
  };
  /** 端到他面前了（由 base/sim.js 挂到事件上）。 */
  T.fed = () => { T.night.stage = 'eat'; clock = SIP; };
  function finish(s) {
    s.tale.home = s.day;
    s.tale.grade = T.night.grade;
    T.night = null;
    G.Restaurant.clear(s);
    T.zhou = { actor: post(POST), lit: true };
    G.bus.emit('tale:home', { count: T.count(s) });
  }

  // ---------- 他留下来以后 ----------

  function post(at) {
    const a = G.Actor.create('resident', at.x * TILE + 8, at.y * TILE + 8);
    a.dir = 'down';
    return a;
  }
  /** 傍晚从村口走来，18 点把门口的灯点上。 */
  function evening(dt, s) {
    if (s.clock < OUT || G.Town.mate) return;      // 跟着她出门去了
    const lit = !!s.daily.fired.zhou;
    if (!T.zhou) {
      T.zhou = { actor: post(lit ? POST : G.map.spots.spawn[0]) };
      if (!lit) G.Actor.goTo(T.zhou.actor, G.map, POST.x, POST.y);
    }
    const a = T.zhou.actor;
    if (G.Actor.update(a, G.map, dt) === 'moving') return;
    const at = G.Actor.tileOf(a);
    if (at.x !== POST.x || at.y !== POST.y) { if (!G.Actor.goTo(a, G.map, POST.x, POST.y)) G.Actor.place(a, POST.x, POST.y); return; }
    a.dir = 'down';
    if (lit || s.clock < LIGHT) return;
    s.daily.fired.zhou = 1;
    G.Glow.add(s, OIL);
    G.bus.emit('tale:lamp', { x: a.x, y: a.y });
  }
  /** 像素点上是不是他。 */
  T.pick = (x, y) => { const a = T.zhou && T.zhou.actor; return !!a && G.Sim.seen(a) && G.Actor.hit(a, x, y); };
  T.chat = () => {
    const a = T.zhou.actor;
    G.bus.emit('tale:chat', { text: G.pick(G.Story.CHAT), x: a.x, y: a.y });
  };

  T.update = (dt, s) => {
    const n = T.night;
    if (n) {
      if (n.stage === 'cook') supply(s);
      if (n.stage !== 'eat' || clock <= 0) return;
      clock -= dt;
      if (clock <= 0) play('feast', () => finish(s), { grade: n.grade });
    } else if (T.due(s)) {
      const busy = s.open || G.customers.some((c) => c.state !== 'leave');
      if (s.clock >= (busy ? T.LATEST : T.FROM)) T.arrive(s);
    } else if (s.tale.home) evening(dt, s);
  };
})(globalThis.G = globalThis.G || {});
