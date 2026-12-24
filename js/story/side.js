// 支线「十年前那场雨」的规则：四条线一段一段往下讲，讲到哪一段才能盖什么；讲完以后每天早上的好处。话都写在 story/lore.js。不依赖 DOM。
// 大集、东山路、客栈照旧要小馆升到那一级，另外还得故事讲到了才开工。故事总在等级一到的当天或第二天找上门。
// state.side = { free 老存档，盖什么都不用等故事, seen { 讲过的步子: 第几个钟头 }, open { 支线: 够条件是第几个钟头 }, news 刚走的客人还没说的那一段, came 他是几时吃完的,
//                pick { 二选一: 0 | 1 }, how { 步子: 放的时候是什么光景，见 story/lore.js }, box 食盒装好了没有, told { 家书: 多写了哪一段 } }
// 时刻都记成 第几天 × 24 + 钟点。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const D = (G.Side = { playing: '' });
  const NOON = 11;                 // 有话说的客人几点以后来
  const AGAIN = 2;                 // 没招待好，隔多久再来（游戏小时）
  const GAP = 1.5;                 // 在家讲的两段之间，至少歇多久
  const DAWN = 8, DARK = 18;       // 早上的几点以前，天黑的几点以后
  const SET = 14;                  // 天黑的那段在外镇：午场收了动身，正好赶上
  const PATIENT = 2;               // 前头那条线等了几天还没开头，后头的就不等它了
  const NEAR = 13, EDGE = 4;       // 在小馆周围几格之内，才算在家；离自家的地几格之内也算
  const BAY = { x: 42, y: 26 };    // 海湾：这一格往东往南
  const DOCK = { x: 38.5, y: 28.5, r: 5 };      // 船坞边上：离这儿几格以内（出海回来就站在那儿）
  const JETTY = { x: 41.5, y: 31.5, r: 3 };     // 造了渔船，栈桥跟前也算，哪怕已经踩进海湾
  const GONE = 11;                 // 小满回家以后，骆驼早上来，几点回去
  const POST = 2;                  // 家里的事，几天以后才写得进家书
  const SPICE = 5, WOOD = 6, FISH = 2, BUTTER = 2;      // 每天早上驮来几份料、门口几根柴；赶集日捎来几条鱼、几份酥油
  const DISH = 'spicy_shrimp', MAN = 524;               // 食盒里装什么；小满的种子，见 story/evening.js

  // 线上写了 free 的（出海、种地、外镇的几条）：不排队，也不挡别的线；老存档也从头看，见 D.why。walk：没讲完，中秋回家路上也提得起它，见 D.recall。
  // apart：带来新地方的线，离上一处开张隔这么多天才开口，见 room。
  // 一步是这几种之一：
  //   guest 有位客人来吃饭，走了以后说这一段（tell：等到几点再说）| site 等哪座楼盖到 lv 级 | box 等食盒装好 | 其余是一段画面
  // 画面在哪讲：place 不写是小馆附近，bay 海湾，sea 海上，外镇写它的代号；who 要走到这个人跟前，verb 是掌勺的时候动作键上怎么说（不写是「搭话」）。dock：在船坞边上也讲得了。什么时候：
  //   morning 早上出门时 | dark 天黑以后，一晚最多一段 | market 赶集日 | gap 离上一步几小时 | days 隔几天 | rest 小馆几级 | quick 不用歇 | when 别的
  // home：在外镇的一步，家里还有东西没备齐，先别催她去，见 D.abroad。
  D.ARCS = [
    {
      id: 'tags', rest: 2, when: (s) => s.day > 1,
      steps: [{ id: 'tags1', guest: 'he' }, { id: 'tags2', gap: 3 }, { id: 'mart', site: 'bazaar', lv: 1 }, { id: 'tags3', place: 'bay', market: true }, { id: 'tags4', dark: true, bay: true }],
    },
    {
      id: 'camel', rest: 3,
      steps: [{ id: 'camel1', morning: true }, { id: 'camel2', guest: 'man', gap: 3 }, { id: 'path', site: 'road', lv: 1 }, { id: 'camel3', dark: true, rest: 4 }, { id: 'desert', site: 'road', lv: 2 },
        { id: 'camel4' }, { id: 'box', box: true }, { id: 'camel5', place: 'sand', who: 'ma', verb: '递上食盒' }, { id: 'camel6', quick: true }, { id: 'camel7', place: 'sand', days: 1 }],
    },
    {
      id: 'bench', rest: 3, when: (s) => past(s, 'camel1'),
      steps: [{ id: 'bench1', guest: 'shu', from: 17, tell: 19 }, { id: 'bench2', morning: true }, { id: 'rooms', site: 'inn', lv: 1 }, { id: 'bench3', dark: true }],
    },
    {
      id: 'jar', rest: 5,
      steps: [{ id: 'jar1', guest: 'ling' }, { id: 'jar2', gap: 3 }, { id: 'peak', site: 'road', lv: 3 }, { id: 'jar3', place: 'snow' }, { id: 'jar4', place: 'bay', market: true, after: 'tags3' }],
    },
    { id: 'table', rest: 5, when: (s) => ['tags', 'camel', 'bench', 'jar'].every((id) => D.done(s, id)), steps: [{ id: 'table', dark: true }] },
    {
      id: 'sea', rest: 3, free: true, when: (s) => s.buildings.pier > 0,
      steps: [{ id: 'sea1' }, { id: 'dock', site: 'dock', lv: 1 }, { id: 'sea2', quick: true, dock: true }]
        .concat(['zheng', 'luo', 'qian', 'mo', 'cai', 'feng'].map((who, i) => ({ id: 'light' + (i + 1), place: 'sea', who })), { id: 'sea9', dark: true, days: 1, dock: true }),
    },
    {
      id: 'field', rest: 1, free: true, when: (s) => G.Year.nth(s) >= 4, walk: (s) => !!s.farm.found.horse,
      steps: [{ id: 'field1', when: (s) => !s.open }, { id: 'field2', dark: true, when: (s) => s.farm.total > 0 },
        { id: 'field3', dark: true, when: (s) => Object.keys(G.Farm.RELICS).every((k) => s.farm.found[k]) }, { id: 'field4', dark: true, days: 1, when: (s) => s.tale.home > 0 }],
    },
  ];
  const AT = {};                   // 步子的名字 -> { arc, i, q }
  const enrol = (arc) => G.join(AT, Object.fromEntries(arc.steps.map((q, i) => [q.id, { arc, i, q }])));
  D.ARCS.forEach(enrol);
  const WIDER = ['desert', 'peak'];      // 讲到这几步，就多出一处外镇：路修通了；写了 apart 的线，头一步也是
  /**
   * 外镇自己的线（story/<代号>lore.js）接在后头，写法同上，另外 gifts { 步子: (s, 光景) => 给了什么 } 讲完那一步就给，见 GIFTS；
   * gates { 楼和级数: 要先讲过哪一步 }；spots { 地名: (x, y 格) => 在不在那儿 }，村里自己圈的一块地方，步子的 place 就写得上它。
   */
  D.add = (arc) => { enrol(arc); D.ARCS.push(arc); if (arc.apart) WIDER.push(arc.steps[0].id); G.join(GIFTS, arc.gifts); G.join(GATES, arc.gates); G.join(SPOTS, arc.spots); };
  const SPOTS = {};
  const GATES = { bazaar1: 'tags2', road1: 'camel1', road2: 'camel3', inn1: 'bench2', road3: 'jar2', dock1: 'sea1' };      // 盖到这一级，要先讲过哪一段

  let retry = 0;                   // 有话说的客人几点以后再来
  let seen = null;                 // 上一次看过的样子：骆驼、长凳上的人变了，地图要重排
  let turn = 0;                    // 聊到第几句了

  /** 每天早上、读档时重新开始。 */
  D.init = () => { D.playing = ''; retry = 0; seen = null; };

  const now = (s) => s.day * 24 + Math.min(s.clock, 23.99);
  const dayOf = (t) => Math.floor(t / 24);
  /** 这一步讲过了（盖楼的是盖好了）。 */
  const past = (D.past = (s, id) => s.side.seen[id] > 0);
  const begun = (s, arc) => past(s, arc.steps[0].id);
  const drawn = (q) => !q.site && !q.box;                                  // 有画面的步子
  /** 这条线讲到哪一步；讲完了是 null。 */
  D.step = (s, id) => D.ARCS.find((a) => a.id === id).steps.find((q) => !past(s, q.id)) || null;
  D.done = (s, id) => !D.step(s, id);
  /** 中秋回家路上，提不提这条线。 */
  D.recall = (s, id) => { const a = D.ARCS.find((q) => q.id === id); return a.walk ? a.walk(s) : D.done(s, id); };
  /** 正等着这一步。 */
  D.at = (s, id) => { const q = D.step(s, AT[id].arc.id); return !!q && q.id === id; };

  // ---------- 什么时候轮到谁 ----------

  const waited = (s, arc) => (s.side.open[arc.id] ? s.day - dayOf(s.side.open[arc.id]) : 0);
  /** 一处新地方先逛几天，再听说下一处：离上一处够 apart 天，前头也没有这样的线在等着开头。 */
  const room = (s, arc) => WIDER.every((id) => !past(s, id) || s.day - dayOf(s.side.seen[id]) >= arc.apart)
    && !D.ARCS.slice(0, D.ARCS.indexOf(arc)).some((a) => a.apart && !begun(s, a) && ready(s, a) && waited(s, a) < PATIENT);
  const ready = (s, arc) => s.buildings.restaurant >= arc.rest && (!arc.when || arc.when(s)) && (!arc.apart || room(s, arc));
  /** 前头还有没开头的线，先让它。free 的不排队。 */
  const behind = (s, arc) => !arc.free && D.ARCS.slice(0, D.ARCS.indexOf(arc)).some((a) => !a.free && ready(s, a) && !begun(s, a) && waited(s, a) < PATIENT);
  /** 一天只开一条新线，free 的不算。 */
  const opened = (s, arc) => !arc.free && D.ARCS.some((a) => !a.free && begun(s, a) && dayOf(s.side.seen[a.steps[0].id]) === s.day);
  const last = (s) => Math.max(0, ...Object.keys(AT).filter((id) => drawn(AT[id].q)).map((id) => s.side.seen[id] || 0));
  const darkToday = (s) => Object.keys(AT).some((id) => AT[id].q.dark && dayOf(s.side.seen[id] || 0) === s.day);

  /** 这一步除了地方，别的都合适了没有。there：人还没到那儿，那边的事（when）先不问。 */
  function can(s, { arc, i, q }, there) {
    if (!begun(s, arc) && (!ready(s, arc) || behind(s, arc) || opened(s, arc))) return false;
    const prev = i ? s.side.seen[arc.steps[i - 1].id] || 0 : 0, from = q.from && waited(s, arc) >= PATIENT ? NOON : q.from || (q.guest ? NOON : 0);
    return s.buildings.restaurant >= (q.rest || 0) && (!q.after || past(s, q.after)) && (there || !q.when || q.when(s))
      && s.clock >= from && (!q.morning || s.clock < DAWN) && (!q.dark || (s.clock >= (there ? SET : DARK) && !darkToday(s))) && (!q.market || G.Bazaar.market(s))
      && now(s) - prev >= (q.gap || 0) && s.day - dayOf(prev) >= (q.days || 0)
      && (q.guest || q.place || q.morning || q.quick || now(s) - last(s) >= GAP);
  }
  /** 老板娘在哪：外镇的代号 | sea | in 屋里、楼上 | bay | 支线自己圈的一块（SPOTS）| home 小馆附近、自家地里 | dock 船坞边上 | out 村里别处。 */
  function where() {
    const p = G.player, map = G.map;
    if (G.Town.at) return G.Town.at;
    if (G.Home.inside || p.floor === 2) return 'in';
    const x = p.x / TILE, y = p.y / TILE, r = map.restaurant;
    const by = (q) => Math.hypot(x - q.x, y - q.y) <= q.r;
    if (G.state.buildings.trawler && by(JETTY)) return 'dock';
    if (x >= BAY.x && y >= BAY.y) return 'bay';
    const own = Object.keys(SPOTS).find((k) => SPOTS[k](x, y));
    if (own) return own;
    return Math.hypot(x - r.ox - r.w / 2, y - r.oy - r.h) <= NEAR || (G.Farm.open(G.state) && G.Farm.gap(p.x, p.y) < EDGE * TILE) ? 'home' : by(DOCK) ? 'dock' : 'out';
  }
  const off = (s) => !s.tale.from || !!G.Tale.night || G.Tale.due(s);       // 他回来那天，支线让一让

  /** 客人走后留下的那一段，现在说得了吗。 */
  const heard = (s) => { const id = s.side.news; return !!id && (dayOf(s.side.came) < s.day || s.clock >= (AT[id].q.tell || 0)); };
  /** 眼下在等的画面，先放机会少的：早上的、到了地方的、天黑的。 */
  const waiting = (s) => D.ARCS.map((a) => D.step(s, a.id)).filter((q) => q && drawn(q) && !q.guest && can(s, AT[q.id]))
    .sort((a, b) => rank(a) - rank(b));
  const rank = (q) => (q.morning ? 0 : q.place ? 1 : q.dark ? 2 : 3);
  function fits(q, at, who) {
    if ((q.who || '') !== (who || '')) return false;
    if (q.place) return at === q.place;
    return at === 'home' || (q.morning && (at === 'out' || at === 'dock')) || (q.bay && at === 'bay') || (q.dock && at === 'dock');
  }
  /** 此时此地该放哪一段；没有返回空串。who：走到了这个人跟前。 */
  D.due = (s, who) => {
    if (off(s)) return '';
    const at = where();
    if (!who && heard(s) && at !== 'in' && !G.Town.at) return s.side.news;
    const q = waiting(s).find((x) => fits(x, at, who));
    return q ? q.id : '';
  };
  /** 哪几条线的下一段要人到外镇去：[{ place, arc }]。日子、时辰都合适了才算；家里还有东西没备齐的（步子里的 home）不算。 */
  D.abroad = (s) => (off(s) ? [] : D.ARCS.filter((a) => begun(s, a)).map((a) => D.step(s, a.id)).filter((q) => q && G.TOWNS[q.place] && !(q.home && q.home(s)) && can(s, AT[q.id], true)).map((q) => ({ place: q.place, arc: AT[q.id].arc.id })));

  const LAST = 21;                 // 天黑的那段，等到这个钟点还讲不成就不是差钟点
  /** 人在外镇，那儿的下一段别的都合适、只差天黑：{ who 在哪样东西跟前讲, at 几点讲得成 }；不是这么回事是 null。 */
  D.dusk = (s) => {
    const q = off(s) || !G.Town.at ? null : D.ARCS.map((a) => D.step(s, a.id)).find((x) => x && x.dark && x.place === G.Town.at), { clock } = s;
    if (!q || can(s, AT[q.id])) return null;
    try {
      for (s.clock = DARK; s.clock <= LAST; s.clock++) if (can(s, AT[q.id])) return { who: q.who, at: s.clock };
      return null;
    } finally { s.clock = clock; }
  };

  /** 走到掌勺的跟前，这一步动作键上怎么说。 */
  D.verb = (id) => AT[id].q.verb || '搭话';
  /** 睡前补一段：手上一直有事，没轮上的。返回 true 表示先别睡，放完自己会接着睡。 */
  D.hold = (s, then) => {
    if (D.playing) return true;
    const q = off(s) ? null : waiting(s).find((x) => !x.place && !x.morning), id = off(s) ? '' : s.side.news || (q ? q.id : '');
    if (!id) return false;
    D.play(id, then);
    return true;
  };

  // ---------- 来吃饭的人 ----------

  /** 这会儿该进门的：{ id, seed, hello }；没有返回 null。 */
  D.visitor = (s) => {
    if (off(s) || s.side.news || s.clock < retry) return null;
    for (const arc of D.ARCS) {
      const q = D.step(s, arc.id);
      if (!q || !q.guest || !can(s, AT[q.id])) continue;
      const g = G.Lore.GUESTS[q.guest];
      if (!G.customers.some((c) => c.seed === g.seed && c.state !== 'leave')) return { id: q.id, seed: g.seed, hello: g.hello };
    }
    return null;
  };
  D.hello = (id) => G.Lore.GUESTS[AT[id].q.guest].hello;
  /** 他吃完了，还有话要说。 */
  D.met = (s, id) => {
    if (!AT[id] || past(s, id) || s.side.news) return;
    s.side.news = id;
    s.side.came = now(s);
    G.bus.emit('side:met', { id, name: G.Lore.GUESTS[AT[id].q.guest].name });
  };
  /** 他没吃上就走了：过一阵子再来。 */
  D.missed = (s) => { retry = s.clock + AGAIN; };
  /** 小满回家的那天和第二天，不来店里。 */
  D.away = (s, seed) => seed === MAN && past(s, 'camel6') && s.day - dayOf(s.side.seen.camel6) <= 1;

  // ---------- 放一段 ----------

  /** 海上的人教做菜，再塞点海货：{ icon, text }。会做的就不再教，也不折成金币。 */
  function teach(s, dishes, goods) {
    const fresh = dishes.filter((id) => !s.known[id]), more = Object.keys(goods).map((id) => `${G.ITEMS[id].name} ×${goods[id]}`).join('、');
    for (const id of fresh) s.known[id] = 1;
    for (const id of Object.keys(goods)) G.addItem(s, id, goods[id], true);
    const say = [fresh.length && `学会${fresh.map((id) => `「${G.RECIPES[id].name}」`).join('')}`, more].filter(Boolean).join('，还有');
    return say ? { icon: fresh[0] || Object.keys(goods)[0], text: say } : null;
  }
  const GIFTS = {
    tags2: (s, f) => (f.mart ? null : G.Evening.accept(s, { wood: 10 })),
    bench2: (s) => G.Evening.accept(s, { wood: 12 }),
    camel4: (s, f) => (f.known ? null : G.Evening.accept(s, { recipe: DISH })),
    camel5: (s) => { s.side.box = 0; return null; },
    table: (s) => G.Evening.accept(s, { draw: 1 }),
    sea2: (s) => { G.Decor.give(s, 'ship_model'); return null; },
    light1: (s) => teach(s, ['salt_hairtail'], { hairtail: 3 }),
    light2: (s) => teach(s, ['urchin_rice'], { urchin: 3 }),
    light3: (s) => teach(s, ['croaker_noodle'], { pepper: 4, croaker: 2 }),
    light4: (s) => { G.Decor.give(s, 'sea_chart'); return teach(s, ['flyfish_ball', 'sweet_carp'], { flyfish: 4 }); },
    light5: (s) => { G.Wear.give(s, 'captain'); return teach(s, ['squirrel_grouper'], { grouper: 2 }); },
    light6: (s) => teach(s, ['pepper_sailfish'], { sailfish: 1, pepper: 2 }),
    sea9: (s) => { G.Cards.add(s, 1, '第七盏渔火'); return teach(s, ['seven_pot'], {}); },
    field1: (s) => { G.Farm.start(s); return null; },
    field3: () => ({ icon: 'lantern', text: '一盏灯，挂在地当中，大个头会长得勤些' }),
    field4: (s) => { G.Cards.add(s, 1, '活都干完了'); return teach(s, [], { wine: 6 }); },
  };
  /** 放这一段，放完记下来。画面由 G.Tale.show 接着；没接上就当放完了。 */
  D.play = (id, done) => {
    const s = G.state, late = s.side.news === id && dayOf(s.side.came) < s.day, facts = G.Lore.facts(s, id);
    const asked = G.Lore.scene(id, s).filter((l) => l.pick).map((l) => l.pick);
    const end = () => {
      D.playing = '';
      if (!past(s, id)) told(s, id, late, facts, asked);
      if (done) done();
    };
    D.playing = id;
    if (G.Tale.show) G.Tale.show(id, end, { late }); else end();
  };
  function told(s, id, late, facts, asked) {
    const d = s.side, gate = Object.keys(GATES).find((k) => GATES[k] === id);
    for (const key of asked) if (d.pick[key] == null) d.pick[key] = 0;
    if (Object.keys(facts).length) d.how[id] = facts;
    d.seen[id] = late ? d.came : now(s);
    if (d.news === id) d.news = '';
    const site = gate && AT[id].arc.steps.find((q) => q.site + q.lv === gate);      // 讲到这儿能盖的那座
    const gift = GIFTS[id] ? GIFTS[id](s, facts) : null;
    G.bus.emit('side:step', { id, arc: AT[id].arc.id, gift, site: site && s.buildings[site.site] < site.lv ? site : null, done: D.done(s, AT[id].arc.id) });
    D.check(s);
  }
  /** 二选一：选了第几句。 */
  D.choose = (s, key, i) => { s.side.pick[key] = i ? 1 : 0; };
  /** 这一句接不接得上他选过的。 */
  D.fits = (s, l) => !l.if || (s.side.pick[l.if[0]] || 0) === l.if[1];

  // ---------- 每帧 ----------

  /** 每帧看一眼：哪条线够条件了，楼盖好了没有，食盒装不装得上，骆驼、长凳上的人换了没有。 */
  D.check = (s) => {
    if (!s.tale.from) return;
    const d = s.side;
    for (const arc of D.ARCS) {
      if (!d.open[arc.id]) { if (!ready(s, arc)) continue; d.open[arc.id] = now(s); }
      if (!begun(s, arc)) continue;
      for (let q = D.step(s, arc.id); q; q = D.step(s, arc.id)) {
        if (q.box) pack(s);
        if (q.site ? s.buildings[q.site] < q.lv : !(q.box && d.box)) break;
        d.seen[q.id] = now(s);
      }
    }
    const look = JSON.stringify(D.sight(s));
    if (seen != null && look !== seen) { seen = look; G.bus.emit('side:look', {}); }
    seen = look;
  };
  /** 出餐台上有富余的香辣虾：装一份进食盒。人得在家。 */
  function pack(s) {
    if (s.side.box || G.Town.at || !(s.dishes[DISH] > 0)) return;
    const n = --s.dishes[DISH];
    for (const pile of [s.fine, s.daily.premium]) if (pile[DISH] > n) pile[DISH] = n;
    s.side.box = 1;
    G.bus.emit('side:box', { id: DISH });
  }

  // ---------- 看得见的 ----------

  /** 谁在哪儿：{ camel 骆驼在小馆门口, stand 是站着的，驮完货就走, bench 长凳上的书生 sit | sleep, he 老何在集上, bei 北叔在集上, man 小满在月牙镇, ling 阿岭在云顶镇 }，不在的不写。 */
  D.sight = (s) => {
    const d = s.side, o = {}, fair = G.Bazaar.market(s), today = (t) => dayOf(t || 0) === s.day;
    if (past(s, 'camel1') && !past(s, 'camel6')) o.camel = 1; else if (past(s, 'camel7') && s.clock < GONE) o.camel = o.stand = 1;
    if (d.news === 'bench1' && today(d.came)) o.bench = 'sit'; else if (today(d.seen.bench1)) o.bench = 'sleep';
    if (fair && past(s, 'tags3')) o.he = 1;
    if (fair && past(s, 'jar4')) o.bei = 1;
    if (past(s, 'camel6')) o.man = 1;
    if (past(s, 'jar3')) o.ling = 1;
    return o;
  };
  const whoIs = (o) => (o.kind === 'camel' ? 'camel' : o.id);
  D.name = (o) => G.Lore.CALLED[whoIs(o)];
  /** 跟他们聊一句，摸摸骆驼。 */
  D.talk = (o) => {
    const p = G.player, who = whoIs(o), list = G.Lore.TALK[who], x = (o.x + o.w / 2) * TILE, y = o.y * TILE;
    if (o.kind === 'folk') { const dx = p.x - x, dy = p.y - y - 8; o.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
    G.bus.emit('side:say', { who, x, y, text: list[turn++ % list.length] });
  };
  D.handy = (o) => (o.kind === 'camel' ? { label: '摸摸', late: 3 } : o.kind === 'bench' ? { label: '看看他', late: 4 } : { label: '聊聊', late: 4 });

  // ---------- 盖什么要等故事 ----------

  /** 故事还没讲到，盖不了：一句话说在等什么；盖得了是空串。老存档不拦，只有出海那条是新故事，人人从头看。 */
  D.why = (s, id, lv) => {
    const key = id + lv, step = GATES[key];
    if (!step || past(s, step) || (!AT[step].arc.free && (!s.tale.from || s.side.free))) return '';
    return G.Lore.wait(key, s);
  };

  // ---------- 任务面板 ----------

  /** 支线那一栏：[{ id, name, icon, hint 讲到哪、在等什么, done, seen 讲过的几段，能回看 }]。 */
  D.list = (s) => (!s.tale.from ? [] : D.ARCS.filter((a) => begun(s, a) || (ready(s, a) && !behind(s, a))).map((a) => {
    const q = D.step(s, a.id), t = G.Lore.ARCS[a.id];
    return {
      id: a.id, name: t.name, icon: t.icon, done: !q,
      hint: !q ? t.after : s.side.news === q.id ? (heard(s) ? G.Lore.WAITING : G.Lore.SITTING) : G.Lore.hint(q.id, s),
      seen: a.steps.filter((x) => drawn(x) && past(s, x.id)).map((x) => x.id),
    };
  }));

  // ---------- 跟主线扣上 ----------

  // 哪一段写进哪几封家书：讲过两天以后，头一封写得下的
  const NOTES = [['bench', 'bench2', ['eve', 'lantern', 'palace', 'post']], ['lamps', 'tags4', ['huaian', 'eve', 'lantern', 'palace', 'post', 'road']], ['sea', 'light6', ['palace', 'post', 'road', 'near']],
    ['field', 'field2', ['eve', 'lantern', 'palace', 'post', 'road']]];
  const LINE = { eve: 2, lantern: 3, near: 2 };                                      // 写在第几句前头；不写的接在回信后头
  /** 这封家书里多写的一段：{ key, at 写在第几句前头, text }；没有返回 null。 */
  D.note = (s, id, day, read) => {
    const t = s.side.told, fresh = ([key, step, ids]) => ids.includes(id) && !Object.values(t).includes(key) && past(s, step) && day - dayOf(s.side.seen[step]) >= POST;
    const hit = read ? null : NOTES.find(fresh), key = read ? t[id] : hit && hit[0];
    return key ? { key, at: LINE[id] || 1, text: G.Lore.NOTES[key](s, id) } : null;
  };
  /** 捎话的客人里，落第的书生要是坐过长凳，话就不一样。 */
  D.fellow = (s, v) => (v.id === 'fellow' && past(s, 'bench1') ? Object.assign({}, v, G.Lore.fellow(s)) : v);

  // ---------- 每天早上 ----------

  /** 沙枣驮来的料、门口的柴、北叔捎来的鱼，记在 daily.side 里，醒来时说一声。 */
  D.morning = (s) => {
    const got = s.daily.side;
    if (D.done(s, 'camel')) got[s.day % 2 ? 'cumin' : 'chili'] = SPICE;
    if (D.done(s, 'bench')) got.wood = WOOD;
    if (D.done(s, 'jar') && G.Bazaar.market(s)) { got.char = FISH; got.butter = BUTTER; }
    for (const id of Object.keys(got)) if (id === 'wood') s.wood += got[id]; else G.addItem(s, id, got[id], true);
  };
})(globalThis.G = globalThis.G || {});
