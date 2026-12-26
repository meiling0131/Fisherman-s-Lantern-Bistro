// 和阿舟一起出门、一起过节：哪天约得到、去得了哪几处、一趟停哪三处、走到了两个人怎么站；过节挑今天做哪一样；心里甜的那天小费多半成。不依赖 DOM。
// 话在 ui/togetherlore.js，跟着晚到的那一批来：T.words 还是空的时候，地上没有停留点，大按钮也不提，别的照常。
// state.together = {
//   trips { 镇 -> 走完了几趟，到 2 为止 }, half { 镇 -> 这一趟说完了几处 }, days { 镇 -> 最近一回一起去是哪天 }, chat { 镇 -> 说过的随口话，最近的在后 },
//   fests { 节 -> { 做过的哪一样 -> 哪天 } }, last 最近一回一起出门是哪天, met 头一回约是哪天
// }
// state.daily.together = { spots [今天说完的停留点], sweet 心里甜不甜, asked 早上问过了, plan 说好下午去哪儿, fest 过节做了哪一样, later 过节的事推到哪一段以后, tease 街坊打趣过几句, papa 老周说过了 }
(function (G) {
  'use strict';

  const TILE = G.TILE;
  /** out 是眼下这一趟，运行时的：{ id 哪个镇, n 第几趟, casual 只说随口的, stops 停哪几处, i 到第几处, led 从单子上出发的, st walk | gather | talk, t, told 说完几处, over 走完了, awake 熊猫是听他念书才睡着的 }；lead 是单子上挑好的镇。 */
  const T = (G.Together = { out: null, lead: '', words: null });
  const BACK = 17, NIGHT = 19, OPEN = [11, 14, 17], NOON = 14;      // 他几点下学；几点算夜里；上午十一点前、下午两点到五点关着门；店里没人的，过了几点才劝她等天黑
  const center = (t) => t * TILE + 8;

  // ---------- 停在哪儿 ----------

  const stop = (at, dir, more) => Object.assign({ at, dir, by: [-1, 0] }, more);
  // 她站在 at，他站她哪一边（by，不写是左手边），两个人脸朝 dir。sight 是那镇的哪一景：哪一片开了才有、夜里才有，都照它；name 接在「去」后头念得顺，不写就是那一景的名字
  //   slot 留影是相册的哪一格；day 天黑了照不清；need(s, 那镇的记录) 还差什么；via 从上一处过来，先一起坐、一起滑的那条坡；nap 熊猫得睡着
  const STOPS = {
    sand: {
      camel: stop([8, 16], 'up', { name: '骆驼跟前' }), pond: stop([16, 13], 'left', { name: '月牙泉' }), crest: stop([49, 6], 'down', { sight: 'crest', slot: 'sand_crest' }),
      mural: stop([43, 39], 'up', { name: '崖洞里', area: 'cave' }), tower: stop([66, 28], 'up', { sight: 'tower' }), moon: stop([16, 13], 'left', { name: '泉边', sight: 'moon', slot: 'sand_spring' }),
    },
    snow: {
      aman: stop([9, 11], 'up', { name: '雪人跟前' }), bath: stop([25, 15], 'down', { name: '热汤池' }), lake: stop([8, 13], 'down', { name: '冰湖', sight: 'lake', slot: 'snow_lake' }),
      crest: stop([41, 16], 'down', { sight: 'crest' }), deer: stop([52, 39], 'up', { name: '小鹿那儿', area: 'pine', via: 'piste' }), aurora: stop([56, 11], 'up', { name: '山顶', sight: 'aurora', slot: 'snow_aurora' }),
    },
    maple: {
      umbs: stop([30, 13], 'up', { name: '伞铺', sight: 'mpumbs' }), tea: stop([11, 21], 'up', { name: '茶馆门口' }), arch: stop([21, 13], 'down', { sight: 'mparch', slot: 'maple_bridge', day: true }),
      pond: stop([58, 23], 'down', { sight: 'mppond', by: [1, 0] }), bell: stop([64, 9], 'up', { sight: 'mpbell' }),
      eight: stop([21, 13], 'down', { name: '桥心', sight: 'mpeight', slot: 'maple_eight', need: (s, m) => (m.bag.mplamps > 0 ? '' : '夜里先在桥心数一回渔火') }),
    },
    grove: {
      stone: stop([19, 14], 'right', { name: '溪边', sight: 'stone' }), bridge: stop([22, 10], 'down', { sight: 'bridge' }), sea: stop([7, 27], 'down', { name: '竹海', sight: 'sea', slot: 'grove_sea' }),
      top: stop([51, 7], 'down', { sight: 'top' }), pool: stop([26, 43], 'down', { name: '溪尾的水潭', area: 'creek', via: 'raft' }), nap: stop([5, 39], 'down', { name: '熊猫窝边', area: 'wood', slot: 'grove_panda', nap: true }),
    },
    capital: {
      street: stop([26, 23], 'down', { sight: 'street' }), sky: stop([40, 10], 'up', { name: '宫门外头' }), gate: stop([40, 38], 'down', { sight: 'gate', slot: 'capital_gate' }),
      bridge: stop([53, 30], 'down', { sight: 'bridge' }), inn: stop([13, 16], 'up', { name: '客栈灶房', sight: 'inn' }),
      lamps: stop([18, 37], 'up', { name: '城墙上', sight: 'lamps', slot: 'capital_lamps', need: (s) => (G.Side.past(s, 'capital5') ? '' : '先听他把城墙上的事讲完') }),
    },
  };
  /** 每镇两趟，一趟三处，末一处留影。 */
  T.TRIPS = {
    sand: [['camel', 'pond', 'crest'], ['mural', 'tower', 'moon']], snow: [['aman', 'bath', 'lake'], ['crest', 'deer', 'aurora']], maple: [['umbs', 'tea', 'arch'], ['pond', 'bell', 'eight']],
    grove: [['stone', 'bridge', 'sea'], ['top', 'pool', 'nap']], capital: [['street', 'sky', 'gate'], ['bridge', 'inn', 'lamps']],
  };
  const folk = (id, who) => { const t = G.TOWNS[id]; return (t.master.id === who ? t.master : t.folk.find((f) => f.id === who)).name; };
  /** 那一片还没开：去找谁。 */
  const shut = (id, area) => { const { areas, talks } = G.TOWNS[id].out; return `${areas[area]}还没开，去找${folk(id, talks.find((q) => q.open === area).who)}`; };
  /** 一处停留点这会儿怎么样：lack 还差什么，wait 要等天黑，late 天黑了照不清。 */
  function look(s, id, key) {
    const q = STOPS[id][key], m = s.towns[id], v = (q.sight && G.TOWNS[id].out.sights.find((o) => o.id === q.sight)) || {}, area = q.area || v.area;
    return {
      key, name: q.name || v.name, at: q.at, dir: q.dir, by: q.by, slot: q.slot || '', via: q.via || '', nap: !!q.nap, night: !!v.night,
      lack: area && !m.open[area] ? shut(id, area) : q.need ? q.need(s, m) : '', wait: !!v.night && s.clock < NIGHT, late: !!q.day && s.clock >= NIGHT, done: false,
    };
  }
  /** 他站哪一格。 */
  T.beside = (q) => ({ x: q.at[0] + q.by[0], y: q.at[1] + q.by[1] });
  /** 两趟都走完了、下一趟的路还没通：说一段随口的。没说过的先说，夜里先挑夜里那处；都不合适，还有一段垫着的（spare）。 */
  function chat(s, id) {
    const said = s.together.chat[id] || [], age = (q) => said.indexOf(q.idle);
    const all = ((T.words && T.words.idle[id]) || []).map((w, idle) => Object.assign(look(s, id, w.at), { key: 'idle', idle, spare: !!w.spare })).filter((q) => !q.lack && !q.wait && !q.late);
    const free = all.filter((q) => !q.spare);
    return (free.length ? free : all).sort((a, b) => age(a) - age(b) || b.night - a.night || a.idle - b.idle)[0];
  }
  /** 这会儿去，停哪几处：{ id, n 走完过几趟, at 从第几处接着走, casual, stops }。两趟都走完了、接下来那一处还去不了，就随口说一段；raw 是不管去不去得了，只看下一趟是哪三处。 */
  T.plan = (s, id, raw) => {
    const n = s.together.trips[id] || 0, at = s.together.half[id] || 0, trip = T.TRIPS[id][n];
    const stops = trip && trip.map((key, i) => Object.assign(look(s, id, key), { done: i < at }));
    if (stops && (raw || !(stops[at].lack || stops[at].late))) return { id, n, at, casual: false, stops };
    return { id, n, at: 0, casual: true, stops: [chat(s, id)].filter(Boolean) };
  };
  /** 照今天说得通的话：他回来满一年了，「去年」就改口叫「那年」。 */
  T.tell = (s, l) => {
    if (typeof l === 'function') return T.tell(s, l(s));
    if (!l || s.day - s.tale.home <= G.Year.DAYS) return l;
    if (Array.isArray(l)) return l.map((q) => (typeof q === 'string' ? q.replace(/去年/g, '那年') : T.tell(s, q)));
    return Object.assign({}, l, l.text && { text: l.text.replace(/去年/g, '那年') });
  };
  T.lines = (id, q) => T.tell(G.state, q.key === 'idle' ? T.words.idle[id][q.idle].lines : T.words.stops[id][q.key]);

  // ---------- 约不约得到 ----------

  const home = (s) => G.Zhou.home(s);
  /** 今天的新鲜事里有他，还没办完。 */
  T.busy = (s) => {
    const e = G.Days.today(s), v = s.daily.event, F = G.Days.feast(s), task = e && (typeof e.task === 'function' ? e.task(s) : e.task);
    if (F && F.who.some((q) => q.key === 'azhou')) return true;
    if (!e || v.st === 'done' || v.st === 'late' || s.clock > (e.until || G.DAY_END)) return false;
    return [e.who, e.with].concat(((task && task.list) || [task || {}]).map((t) => t.who)).some((w) => [].concat(w || []).includes('azhou'));
  };
  /** 他这会儿走得开：下了学，或者今天歇课。 */
  T.free = (s) => home(s) && (s.clock >= BACK || G.Zhou.off(s)) && !(s.daily && T.busy(s));
  /** 为什么约不到；约得到是空串。 */
  T.why = (s) => (T.free(s) ? '' : s.clock < BACK && !G.Zhou.off(s) ? '他在学里，傍晚才回' : (G.Days.today(s) || {}).id === 'school' ? '他在老树底下上课，散了学就回来' : '他手上还有事，忙完了再约');
  /** 去这个镇，他跟不跟。京城远，他跟学里告了假，一直跟着；竹溪那条线没讲完以前也一样。 */
  T.along = (s, id) => home(s) && (id === 'capital' || (id === 'grove' && !(G.Side.done(s, 'grove') && s.towns.grove.said.son)) || T.free(s));

  /** 这会儿是关着门的哪一段：am 开门前 | pm 两市当中 | night 收了摊；别的时候是空串。 */
  const part = (s) => (s.clock < OPEN[0] ? 'am' : s.clock >= OPEN[1] && s.clock < OPEN[2] ? 'pm' : s.clock >= NIGHT ? 'night' : '');
  /** 店关着，里头也没客人。 */
  const calm = (s) => !s.open && !G.Tale.night && !G.Town.at && !G.customers.some((c) => c.state !== 'leave');
  /** 大按钮这会儿提哪一件：fest 过节 | plan 说好了下午去的 | trip 今天去哪儿走走；没有是空串。 */
  T.ask = (s) => {
    const d = s.daily.together, now = part(s);
    if (!home(s) || !now || !calm(s) || !T.free(s)) return '';
    const f = T.festival(s);
    if (f && !f.today && d.later !== now && f.list.some((q) => q.ok)) return 'fest';
    if (now === 'pm' && d.plan) return 'plan';
    return now !== 'night' && !d.asked && G.Zhou.off(s) && T.ways(s).some((q) => !q.why) ? 'trip' : '';
  };
  /** 问过了：今天不再问。 */
  T.asked = (s) => { s.daily.together.asked = 1; s.together.met = s.together.met || s.day; };
  /** 头一回约，说哪一套：next 他回来的第二天 | later 早回来了的老存档；约过了是空串。 */
  T.first = (s) => (s.together.met ? '' : s.day === s.tale.home + 1 ? 'next' : 'later');
  /** 说好了，过了午市去。 */
  T.promise = (s, id) => { s.daily.together.plan = id; G.bus.emit('together:plan', { id }); };

  // ---------- 去哪儿的单子 ----------

  const STAY = 0.7;                              // 三处走下来，外头的钟走多少（小时）；说话、留影的时候钟停着
  /** 这会儿出门赶不赶得上：{ text 怎么跟她说, later 不如说好过了午市再去 }。 */
  function timing(s, id, plan) {
    const next = G.Hours.next(s), at = G.Hours.at(next.at), back = s.clock + G.TOWNS[id].hours * 2 + STAY, early = s.clock < NOON;
    const night = !plan.casual && plan.stops.some((q) => !q.done && q.wait), meal = next.left > 0 && next.day === s.day && back <= next.at;
    const text = night ? (early ? '末一处要等天黑，过了午市去正好' : '末一处要等天黑，回来还有半个晚市') : meal ? `赶得上 ${at}开门` : G.Sim.staffed(s) ? '店里有人看着，不用赶' : early ? `赶不上 ${at}开门，过了午市去正好` : '回来晚市已经开了，不急';
    return { text, later: early && (night || !meal) };
  }
  /** 去得了、听说过的几处，一处一项：{ id, name, why 为什么去不了, last 上回一起去是哪天, n 走完几趟, casual 今天只能随便走走, stops 看什么, when }。 */
  T.ways = (s) => (!home(s) ? [] : G.Town.list(s).filter((id) => T.TRIPS[id]).map((id) => {
    const plan = T.plan(s, id), { trips, days } = s.together;
    return { id, name: G.TOWNS[id].name, why: G.Town.why(s, id), last: days[id] || 0, n: trips[id] || 0, casual: plan.casual, stops: plan.casual && (trips[id] || 0) < 2 ? T.plan(s, id, true).stops : plan.stops, when: timing(s, id, plan) };
  }));

  // ---------- 走到一处 ----------

  const REACH = 18, REST = 0.15, SLACK = 26;     // 离记号多近算走上去了；站定多久才开口（秒）；等他过来的时候，走开多远就算了（像素）
  const GATHER = 5;                              // 他最多走几秒，再不到就站过去
  const spot = (q) => ({ x: center(q.at[0]), y: center(q.at[1]) });
  const near = (q, r) => { const c = spot(q), p = G.player; return G.dist(p.x, p.y, c.x, c.y) <= r; };
  /** 眼下该去的那一处；没有、走完了是 null。 */
  T.next = () => { const o = T.out; return o && !o.over ? o.stops[o.i] || null : null; };
  /** 从单子上出发的这一趟。 */
  T.led = () => !!T.out && T.out.led;

  T.init = () => { T.out = null; T.lead = ''; hush = 0; };
  /** 随口说哪一段，是照着这个挑的：镇上开了几片，话到了没有。 */
  const stamp = (s, id) => `${Object.keys(s.towns[id].open).length}${!T.words}`;
  /** 他跟着到了镇上。 */
  T.begin = (s, id) => {
    if (!T.TRIPS[id]) return;
    const plan = T.plan(s, id), d = s.daily.together;
    T.out = { id, n: plan.n, casual: plan.casual, stops: plan.stops, i: plan.at, led: T.lead === id, st: 'walk', t: 0, told: 0, over: false, slid: false, stamp: stamp(s, id) };
    T.lead = '';
    s.together.days[id] = s.together.last = s.day;
    if (d.plan) d.plan = '';
  };
  /** 回家了：说过话的，这一天心里就甜。 */
  T.end = (s) => { const o = T.out; T.out = null; if (o && o.told) T.sweeten(s); };

  const again = (s) => { if (T.led()) T.lead = T.out.id; T.begin(s, T.out.id); };
  T.update = (dt, s) => {
    const m = G.Town.mate, p = G.player;
    if (!m || !T.words || !T.out) return;
    if (T.out.casual && !T.out.told && T.out.stamp !== stamp(s, T.out.id)) again(s);      // 刚开了一片：下一趟没准就走得了
    const o = T.out, q = T.next(), { run, work, ride } = G.Outing;
    if (run) o.slid = true;
    if (!q) return;
    if (o.st === 'talk') { if ((o.t += dt) > 1) o.st = 'walk'; return; }      // 话放着的时候世界停着；走到这儿，是话半路没了
    if (o.st === 'walk') {
      const now = look(s, o.id, q.key === 'idle' ? T.words.idle[o.id][q.idle].at : q.key);
      if (now.late && o.casual) again(s);
      if (run || work || p.moving || p.steer || (ride && ride.boat) || now.wait || now.late || now.lack || !near(q, REACH)) { o.t = 0; return; }
      if ((o.t += dt) < REST) return;
      if (ride) getOff(q);
      G.Actor.stop(p); p.intent = p.queued = null;
      const c = spot(q);
      p.x = c.x; p.y = c.y;
      o.awake = q.nap && !G.Panda.asleep();
      if (q.nap) G.Panda.lull();
      const by = T.beside(q);
      m.to = { x: by.x, y: by.y, dir: q.dir }; m.there = false;
      p.dir = q.dir; o.st = 'gather'; o.t = 0;
      return;
    }
    if (p.steer || !near(q, SLACK)) { m.to = null; o.st = 'walk'; o.t = 0; return; }      // 她走开了：下回再说
    if (p.moving) return;
    o.t += dt;
    if (!m.there && o.t < GATHER) return;
    if (!m.there) G.Actor.place(m.actor, m.to.x, m.to.y);
    if (q.nap && !G.Panda.asleep() && o.t < GATHER * 2) return;
    p.dir = m.actor.dir = q.dir;
    talk(s, o, q);
  };
  /** 骑着来的：脚力停到两格开外，人站到记号上。 */
  function getOff(q) {
    const p = G.player, [x, y] = q.at, by = T.beside(q), away = [[2, 1], [-3, 1], [2, -1], [-3, -1], [0, 2], [3, 0], [-4, 0], [0, -2]].map(([a, b]) => [x + a, y + b]).find(([a, b]) => G.Map.walkable(G.map, a, b) && !(a === by.x && b === by.y));
    if (away) G.Actor.place(p, away[0], away[1]);
    G.Outing.near().mod.act();
    G.Actor.place(p, x, y);
  }
  function talk(s, o, q) {
    o.st = 'talk'; o.t = 0;
    const fin = () => { if (T.out === o) told(s, o, q); };
    if (G.Days.show) G.Days.show(T.lines(o.id, q), fin, { pick: {} }); else fin();
  }
  /** 这一处说完了，记一笔。 */
  function told(s, o, q) {
    const g = s.together, { id } = o;
    G.Town.mate.to = null;
    s.daily.together.spots.push(`${id}:${q.key}`);
    o.told++; o.i++; o.st = 'walk'; o.t = 0; o.slid = false; o.over = o.i >= o.stops.length;
    if (o.casual) g.chat[id] = (g.chat[id] || []).filter((k) => k !== q.idle).concat(q.idle); else g.half[id] = o.i;
    G.bus.emit('together:spot', { id, key: q.key, left: o.stops.length - o.i });
    if (!o.over) return;
    if (!o.casual) { g.trips[id] = o.n + 1; delete g.half[id]; }
    T.sweeten(s);
    G.bus.emit('together:done', { id, n: o.n, casual: o.casual, slot: q.slot });
  }
  const VIA = { piste: '滑雪坡', raft: '坐竹筏' };
  /** 大按钮上领去下一处，写明是跟谁去；没有、眼下去不了是 null。 */
  T.guide = (s) => {
    const o = T.out, q = T.next();
    if (!q || !T.words) return null;
    const now = q.key === 'idle' ? q : look(s, o.id, q.key), c = spot(q), slope = q.via && !o.slid && !near(q, 10 * TILE) && G.map.objects.find((v) => v.act === 'slope' && v.id === q.via);
    const to = (label, more) => Object.assign({ x: c.x, y: c.y, label: '和阿舟' + label }, more);
    if (now.lack || now.late) return null;
    if (now.wait) {
      if (!G.Sim.staffed(s) && s.clock < NOON) return null;
      const sit = () => G.Outing.linger(s, NIGHT);
      return to(near(q, REACH) ? '坐下等天黑' : `去${q.name} · 等天黑`, { go: () => (near(q, REACH) && !G.Outing.ride ? sit() : G.Sim.walk(c.x, c.y, sit)) });
    }
    return slope ? to(VIA[q.via], { x: center(slope.x), y: center(slope.y), obj: slope }) : to(`去${q.name}`);
  };

  // ---------- 过节 ----------

  // 三样里只有这会儿做得了的：day 天还亮着，night 收了摊以后；没写的都行
  const HOURS = {
    couplet: 'day', feast: 'night', vigil: 'night', snow: 'day', lion: 'day', walk: 'night', willow: 'day', picnic: 'day', swing: 'day', thread: 'day', herb: 'day',
    star: 'night', needle: 'night', grape: 'night', roof: 'night',
  };
  /** 今天过的节，能一起做哪三样：{ id, name, slot 相册哪一格, today 今天做了哪样, list: [{ id, name, ok 这会儿做得了, when 什么时候行, done 往年做过 }] }；不过节、他还没回来、今天才到家的，是 null。 */
  T.festival = (s) => {
    const id = G.Fest.today(s), slot = 'fest_' + id;
    if (!id || !home(s) || s.day <= s.tale.home || !G.ALBUM[slot]) return null;
    const { themes } = G.ALBUM[slot], now = part(s), done = s.together.fests[id] || {}, today = s.daily.together.fest;
    const list = Object.keys(themes).map((k) => {
      const h = HOURS[k], fits = !h || (h === 'night') === (now === 'night');
      return { id: k, name: themes[k], ok: !today && !!now && fits && calm(s), when: fits ? '' : h === 'night' ? '收了摊再来' : '要趁天亮', done: !!done[k] };
    });
    return { id, name: G.FESTS[id].name, slot, today, list };
  };
  /** 今天做了这一样（一天一样）。做不了、做过了返回 false。 */
  T.choose = (s, theme) => {
    const f = T.festival(s), q = f && f.list.find((o) => o.id === theme);
    if (!q || !q.ok) return false;
    (s.together.fests[f.id] = s.together.fests[f.id] || {})[theme] = s.day;
    s.daily.together.fest = theme;
    T.sweeten(s);
    G.bus.emit('together:fest', { id: f.id, theme, slot: f.slot });
    return true;
  };
  /** 过节的事先放一放：这一段不再提，下一段再问。 */
  T.later = (s) => { s.daily.together.later = part(s); };

  // ---------- 心里甜 ----------

  const TIP = 0.05;                              // 晚市的小费多几成
  T.sweeten = (s) => { const d = s.daily.together; if (d.sweet) return; d.sweet = 1; G.bus.emit('together:sweet', {}); };
  T.sweet = (s) => s.daily.together.sweet > 0;
  T.tip = (s, tip) => (T.sweet(s) && s.clock >= OPEN[2] && tip > 0 ? tip + Math.max(1, Math.round(tip * TIP)) : tip);

  const GAP = 40, MOST = 3, EAR = 72;            // 两句打趣隔多久（秒）；街坊一天几句；离多近听得见（像素）
  let hush = 0;
  const by = (a) => G.dist(a.x, a.y, G.player.x, G.player.y) < EAR;
  /** 心里甜的那天，街坊、来吃饭的老周打趣一句。在村里每帧叫一次。 */
  T.tick = (dt, s) => {
    const d = s.daily.together;
    if (!d.sweet || !T.words || G.Town.at || G.Home.inside || (hush -= dt) > 0) return;
    const papa = !d.papa && G.customers.find((c) => c.guest && c.guest.name === G.Story.FATHER && c.state === 'eat' && by(c.actor));
    const npc = !papa && d.tease < MOST && G.npcs.find((n) => !n.inside && !n.customer && by(n.actor));
    if (!papa && !npc) return;
    const list = papa ? T.words.father : T.words.tease, { x, y } = (papa || npc).actor, text = list[(s.day * MOST + d.tease) % list.length];
    if (papa) d.papa = 1; else d.tease++;
    hush = GAP;
    G.bus.emit('together:tease', { text, x, y });
  };

  // ---------- 存档 ----------

  T.blank = () => ({ trips: {}, half: {}, days: {}, chat: {}, fests: {}, last: 0, met: 0 });
  /** 只管一天的，早上换新的。 */
  T.daily = () => ({ spots: [], sweet: 0, asked: 0, plan: '', fest: '', later: '', tease: 0, papa: 0 });
  /** 读档时收拾坏的：不认得的地方、节日不要，数目不对的归零。 */
  T.clean = (s) => {
    const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), day = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
    const g = obj(s.together), out = (s.together = T.blank());
    for (const id of Object.keys(T.TRIPS)) {
      const n = Math.min(2, day(obj(g.trips)[id])), half = day(obj(g.half)[id]), said = obj(g.chat)[id];
      if (n) out.trips[id] = n;
      if (half && half < 3 && n < 2) out.half[id] = half;
      if (day(obj(g.days)[id])) out.days[id] = g.days[id];
      if (Array.isArray(said) && said.length) out.chat[id] = [...new Set(said.filter((k) => Number.isInteger(k) && k >= 0 && k < 20))];
    }
    for (const id of Object.keys(G.FESTS)) for (const k of Object.keys(obj(obj(g.fests)[id]))) if (G.ALBUM['fest_' + id].themes[k] && day(g.fests[id][k])) (out.fests[id] = out.fests[id] || {})[k] = g.fests[id][k];
    out.last = day(g.last); out.met = day(g.met);
    s.daily.together = Object.assign(T.daily(), obj(s.daily.together));
    if (!Array.isArray(s.daily.together.spots)) s.daily.together.spots = [];
    if (s.daily.together.spots.length) s.daily.together.sweet = 1;      // 说过话、没回到家就关了的
  };
})(globalThis.G = globalThis.G || {});
