// 邻镇：坐驿站的车去外头，在镇上问口味、买料、叉当地的鱼、学当地菜。不依赖 DOM。
// 人在镇上时，G.map、G.player、G.Sim.ctx 都是镇上的；家里照常过日子：每一帧先在 T.atHome 里把村子的地图换回来跑一遍，
// 那时候 G.player 是个站在天边的替身，T.muted 为真，家里的事不冒字、不出声。
// 在外头到手的鱼和料先背在身上（T.pack），家里的厨师拿不到，回村才放进鱼篓。T.pack 也是运行时的，存档时算进鱼篓里。
// state.towns = { 镇: { been 去过几回, last 最近一回是哪天去的, trade 买过东西（货郎以后肯捎）, heard: { 问到了的那几样味道: 1 }, 别的见 places/outing.js } }
// 人在哪个镇是运行时的 T.at，不进存档：读档回来人在村里。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = (G.Town = { at: '', muted: false, crowd: [], mate: null, trip: null, pack: {} });

  // 去得了哪几处，照登记的先后。一处一个文件，用 T.add 登记，每一项是：
  //   name 叫什么，land 在什么地方，desc 一句话；road 要东山路几级，hours 单程几个钟头，way 路上看见的（go 去，back 回）
  //   draw(s) 那儿的事替小馆多招几成客人（1.25 是多两成半），不写是 1
  //   open(s) 故事讲到了没有，不写就是一直有：没讲到的，驿站不列，别处也都不提；by 'boat' 是坐船去的，渡口也出发得了，不写是坐车
  //   mate(s) 阿舟这一趟跟不跟着去（要写上他回来了没有），mateSays(s) 点到他时轮着说的几句；这两样不写就是一个人去
  //   water 那儿的水叫什么，fish 水里是什么鱼（掌勺的要的那种），dish 掌勺的教哪道菜、give 要几条鱼才教，goods 市集上的料和价钱，taste 那儿的人爱吃什么味道（0–3）
  //   master 掌勺的；second 攒够了星，再教一道，见 shop/flavor.js
  //   folk 镇民：五位各说一样口味（axis），say 是那句话，more 是问过以后的闲话；别的人不写 axis，只有 more。hello 过路人随口说的；fest 过节那天说的
  //   food 只有那儿才有的料、鱼、菜，见 base/food.js 的 G.addFood；notes 从那儿来的客人在客栈留的条子；games 自己的跑道，跟 places/play.js 里的一样写法；map 见 places/townmap.js；out 见 places/outing.js
  G.TOWNS = {};
  T.IDS = [];
  T.add = (id, def) => {
    G.join(G.TOWNS, { [id]: def });
    def.by = def.by || 'cart';
    def.out = G.Outing.fit(def.out);
    if (def.food) G.addFood(id, def.food);
    T.IDS.push(id);
    for (const k of Object.keys(def.games)) G.Play.add(k, Object.assign({ town: id }, def.games[k]));
  };

  // ---------- 有哪几处 ----------

  /** 外头那几处，眼下给小馆多招几成客人：各处登记里的 draw(s) 乘在一起。 */
  T.draw = (s) => T.IDS.reduce((k, id) => k * (G.TOWNS[id].draw ? G.TOWNS[id].draw(s) : 1), 1);

  /** 听说过这地方没有：故事放行了才有；去过的一直算。 */
  T.known = (s, id) => !G.TOWNS[id].open || s.towns[id].been > 0 || !!G.TOWNS[id].open(s);
  T.list = (s) => T.IDS.filter((id) => T.known(s, id));
  /** 这条鱼、这道菜是还没听说过的地方的：册子里先别列。 */
  T.unheard = (s, def) => !!G.TOWNS[def.town] && !T.known(s, def.town);
  /** 驿站里的先后：有新鲜事的，再是最近去的，再照登记的次序。 */
  T.order = (s) => T.list(s).map((id, i) => ({ id, i, k: (G.Outing.news(s, id) ? 1e6 : 0) + s.towns[id].last })).sort((a, b) => b.k - a.k || a.i - b.i).map((q) => q.id);
  const BY = { cart: { go: '坐车', on: '上车', who: '车夫' }, boat: { go: '坐船', on: '上船', who: '船家' } };
  /** 去那儿坐什么，话里怎么说：{ go 坐车, on 上车, who 车夫 }。 */
  T.by = (id) => BY[G.TOWNS[id].by];
  /** 有没有坐船去的地方：有的话，村里渡口的牌子也管出门。 */
  T.ferry = (s) => T.list(s).some((id) => G.TOWNS[id].by === 'boat');

  const LAST = 21.5;                   // 几点以后没有车了
  const LATE = 22;                     // 在镇上待到几点，催着回
  const DUE = 17, DUSK = 19.4;         // 他回来那天：几点以后不出门；人在外头的，几点往回赶
  T.SLOW = 0.5;                        // 外头的时辰走得慢一半，家里跟着慢
  const STEP = 1 / 15;                 // 路上那些工夫，家里一步跑多久（秒）
  const SOAK = 3;                      // 在温泉里待够几秒
  const WARM = 1.2, ICE = 1.55, SKY = 1.15;      // 泡过温泉、踩在冰上、坐过观海轮，走路快几成
  const PEOPLE = 5, STROLL = 8;        // 街上至少几个过路的；一个人只在离得最近的几处闲逛点之间走
  const SECOND = 8;                    // 攒够几颗星，掌勺的教第二道
  const GIFT = 2, LESSON = 3;          // 骆驼驮来几份料；学会了菜，掌勺的送几份料
  let home = null;                     // 人在外头时，村里那一套：{ map, ctx, ghost }
  let wet = 0, talked = 0;

  /** 只听跟前的动静：人在镇上时，家里的事不算。画面、声音、提示都从这儿订。 */
  T.hear = (evt, fn) => G.bus.on(evt, (e) => { if (!T.muted) fn(e); });

  T.init = () => { T.at = ''; T.muted = false; T.crowd = []; T.mate = null; T.trip = null; T.pack = {}; home = null; wet = 0; G.Outing.reset(); G.Together.init(); };

  // ---------- 背在身上的 ----------

  /** 说的是不是外头的事：人在镇上，又不是家里那一遍。 */
  T.away = () => !!T.at && !T.muted;
  /** 背着几条鱼。 */
  T.fishes = () => G.fishIn(T.pack);
  /** 这样东西一共有几件：背着的加上家里的。 */
  T.have = (s, it) => (T.pack[it] || 0) + (s.inv[it] || 0);
  /** 交出去 n 件：先拿背着的，不够再算家里的。两处加起来不够就都不动，返回 false。 */
  T.hand = (s, it, n) => {
    const k = Math.min(n, T.pack[it] || 0);
    if (T.have(s, it) < n) return false;
    if (k && !(T.pack[it] -= k)) delete T.pack[it];
    return G.takeItems(s, { [it]: n - k });
  };
  /** 把背着的放进 s 的鱼篓，满着也装得下。存档时 s 是另抄的一份，身上的不动。 */
  T.unload = (s) => { for (const it of Object.keys(T.pack)) G.stow(s, it, T.pack[it]); };

  // ---------- 家里 ----------

  /** 照着村里的样子做 fn：人在镇上时，先把地图、主角换成村里那一套，做完换回来。 */
  T.atHome = (fn) => {
    if (!T.at || T.muted) return fn();
    const S = G.Sim, map = G.map, me = G.player, ctx = S.ctx;
    G.map = home.map; G.player = home.ghost; S.ctx = home.ctx;
    T.muted = true;
    try { return fn(); } finally { G.map = map; G.player = me; S.ctx = ctx; T.muted = false; }
  };
  /** 站在天边的替身：离哪儿都远，手上没有活。 */
  const ghost = () => Object.assign(G.Actor.create('player', -9999, -9999), { orders: [], cooldown: 0, swing: 0, floor: 1, afterServe: null, intent: null, queued: null, act: null, steer: null, hush: null, carry: null, carry2: null, serve: null });
  /** 赶路的工夫，家里照样过。 */
  function pass(hours) {
    const s = G.state;
    T.atHome(() => { for (let t = hours * G.SEC_PER_HOUR; t > 1e-6 && s.clock < G.DAY_END; t -= STEP) G.Sim.tick(Math.min(t, STEP), false); });
  }
  /** 家里现在什么样：{ open, idle 开着门没人照应, guests 店里几位, earned 出门以后进了多少账 }。 */
  T.news = (s) => ({ open: s.open, idle: s.open && !G.Hours.canServe(s), guests: G.customers.filter((c) => c.state !== 'leave').length, earned: Math.max(0, s.stats.earnedToday - (T.trip ? T.trip.earned : 0)) });

  // ---------- 来回 ----------

  /** 现在为什么去不了；去得了是空串。 */
  T.why = (s, id) => {
    const t = G.TOWNS[id];
    if (!T.known(s, id)) return '还没听人说起过这地方';
    if (s.buildings.road < t.road) return G.Side.why(s, 'road', t.road) || `去${t.land}的路还没通，先把东山路修到 ${t.road} 级`;
    if (G.Tale.night || (G.Tale.due(s) && s.clock >= DUE)) return '他今晚就到了，哪儿也不去';
    if (s.clock >= LAST) return `太晚了，${T.by(id).who}睡了，明天再去`;
    if (G.Sim.hosting()) return '店里还有客人，招呼完再走';
    return '';
  };
  /** 离家：手上的事放下，家里那一套收起来接着过，眼前换成 map。去邻镇、出海都走这一步。 */
  T.leave = (id, map, at, dir) => {
    const s = G.state, S = G.Sim, p = G.player;
    S.cancel();
    G.Inn.leave();
    G.Events.away();
    home = { map: G.map, ctx: { state: s, map: G.map, player: ghost() } };
    home.ghost = home.ctx.player;
    T.at = id;
    T.trip = { earned: s.stats.earnedToday };
    T.pack = {};
    G.map = map;
    S.ctx = { state: s, map, player: p };
    put(p, at, dir);
  };
  /** 到家：换回村里那一套，站在 act 那样东西（id 是哪一座）跟前，背着的放进鱼篓。返回这一趟带回了什么。 */
  T.land = (act, id, dir) => {
    const s = G.state, p = G.player, got = T.haul();
    G.Fight.reset();
    G.Outing.reset();
    G.Together.end(s);
    const o = home.map.objects.find((q) => q.act === act && (id == null || q.id === id));
    G.map = home.map;
    G.Sim.ctx = { state: s, map: G.map, player: p };
    T.at = ''; T.crowd = []; T.mate = null; home = null;
    T.unload(s);
    T.pack = {};
    G.Auto.fit(s, 0);                              // 带回来的都放得进去，家里多的腾出去
    put(p, o.stands[0], dir);
    G.Fishing.init(G.map, s);
    return got;
  };
  T.go = (id) => {
    const s = G.state;
    if (T.at || !G.TOWNS[id] || T.why(s, id)) return false;
    const t = s.towns[id], first = !t.been;
    t.been++;
    t.last = s.day;
    const map = G.TownMap.build(id, s);
    T.leave(id, map, map.spots.start, 'right');
    G.Fishing.init(G.map, s);
    G.Outing.arrive(s);
    const { wander } = G.map.spots;
    T.crowd = wander.slice(0, Math.max(PEOPLE, wander.length >> 1)).map((at, i) => {
      const a = G.Actor.create('resident', at.x * TILE + 8, at.y * TILE + 8);
      return { actor: a, seed: s.day * 31 + i * 7 + 1, rest: G.randRange(1, 6) };
    });
    if (G.TOWNS[id].mate && G.TOWNS[id].mate(s)) { join(map.spots.start); G.Together.begin(s, id); }
    wet = 0;
    pass(G.TOWNS[id].hours);
    G.bus.emit('town:ride', { id, back: false, mate: !!T.mate });
    G.bus.emit('town:arrive', { id, first });
    return true;
  };
  /** 回村。how：'' 自己要回 | due 他今晚到，赶回去 | night 半夜了，连夜回来（不另外算时间）。 */
  T.back = (how) => {
    if (T.at === 'sea') return G.Sea.back(how);
    if (!T.at) return false;
    const id = T.at, mate = !!T.mate;
    if (how !== 'night') pass(G.TOWNS[id].hours);
    const got = G.TOWNS[id].by === 'boat' ? T.land('boat', null, 'right') : T.land('station', null, 'down');
    if (how !== 'night') G.bus.emit('town:ride', { id, back: true, mate });
    G.bus.emit('town:back', { id, how: how || '', got });
    T.trip = null;
    return true;
  };
  function put(p, at, dir) {
    G.Actor.place(p, at.x, at.y);
    p.dir = dir;
    p.boost = 1;
    p.intent = p.queued = p.afterServe = p.act = p.steer = null;
  }
  /** 人在哪儿，怎么称呼；在村里是空串。 */
  T.name = (id) => (id === 'sea' ? '海上' : id ? G.TOWNS[id].name : '');
  /** 要先去过那儿才行的事：去过了是空串，没去过说一声。 */
  T.unseen = (s, id) => (s.towns[id].been ? '' : `先去一趟${G.TOWNS[id].name}`);
  /** 这一趟带上了什么：{ 东西: 几件 }，鱼在前，料在后。 */
  T.haul = () => { const out = {}; for (const it of Object.keys(G.ITEMS)) if (T.pack[it]) out[it] = T.pack[it]; return out; };

  // ---------- 每帧 ----------

  const under = (a) => Math.floor(a.y / TILE) * G.map.w + Math.floor(a.x / TILE);
  /** 走路快几成：泡过温泉、坐过观海轮的一整天，踩在冰上的时候。 */
  T.boost = (p, s) => (s.daily.soak ? WARM : 1) * (s.daily.bazaar.ride ? SKY : 1) * (T.at && G.map.slick[under(p)] ? ICE : 1) * G.Outing.pace();

  T.update = (dt, s) => {
    for (const c of T.crowd) stroll(c, dt);
    if (T.mate) { follow(T.mate, dt); G.Together.update(dt, s); }
    const p = G.player;
    wet = G.map.hot[under(p)] ? wet + dt : 0;
    if (wet >= SOAK && !s.daily.soak) { s.daily.soak = 1; G.bus.emit('town:soak', { x: p.x, y: p.y }); }
    if (G.Tale.due(s) && s.clock >= DUSK) T.back('due');
  };
  function stroll(c, dt) {
    const a = c.actor;
    if (G.Actor.update(a, G.map, dt) === 'moving') return;
    c.rest -= dt;
    if (c.rest > 0) return;
    c.rest = G.randRange(2, 8);
    const far = (q) => Math.hypot(q.x * TILE - a.x, q.y * TILE - a.y), to = G.pick(G.map.spots.wander.slice().sort((q, r) => far(q) - far(r)).slice(0, STROLL));
    G.Actor.goTo(a, G.map, to.x + G.randInt(-1, 1), to.y, { avoidWater: true });
  }

  // ---------- 一起去的人 ----------
  // 阿舟踩着她的脚印走，隔开 STEPS 个，所以她去得了的地方他都去得了，也不用另外找路；她骑上什么、坐上什么，他坐在她身后；她滑下坡，他踩着自己那块板跟在后头
  // to 是叫他站过去的那一格 { x, y, dir }（停留点上，见 story/together.js），站好了 there 是真

  const PRINT = 8, STEPS = 5;          // 隔多远留一个脚印（像素）；她身后留几个不踩
  const TAIL = 34, CATCH = 10;         // 滑坡的时候落后多远（像素）；多快跟得上
  function join(at) {
    const t = G.Map.nearestWalkable(G.map, at.x - 1, at.y, 3) || at;
    T.mate = { actor: G.Actor.create('resident', t.x * TILE + 8, t.y * TILE + 8), prints: [], aboard: false, own: false, n: 0, to: null, there: false };
    T.mate.actor.speed = G.Actor.SPEED.player;
    G.Tale.zhou = null;                // 一个人不能在两处；回了家照样去门口点灯
  }
  function follow(c, dt) {
    const a = c.actor, p = G.player, { ride, run } = G.Outing, was = c.aboard;
    c.aboard = !!(ride || run); c.own = !!run && !run.q.go;
    if (c.aboard) { c.prints.length = 0; along(a, c.own && run, dt); return; }
    if (was) down(a);
    if (c.to) return stand(c, dt);
    a.moving = T.tail(a, c.prints, p, STEPS, G.Actor.SPEED.player * p.boost, dt);
    if (a.moving) { a.anim += dt; a.still = 0; } else a.still += dt;
  }
  /** 骑着、坐着、同一张竹筏上：跟她在一处；各滑各的（own）：在她后头那一段坡上。 */
  function along(a, run, dt) {
    const p = G.player, at = run && run.L.at(Math.max(0, run.s - TAIL)), k = Math.min(1, dt * CATCH);
    if (run) { a.x += (at.x + at.nx * run.u * 0.5 - a.x) * k; a.y += (at.y + at.ny * run.u * 0.5 - a.y) * k; } else { a.x = p.x; a.y = p.y; }
    a.dir = p.dir; a.moving = false;
  }
  /** 从骆驼背上、船上、坡上下来：站到她边上走得到的那一格。 */
  function down(a) {
    const t = G.Actor.tileOf(G.player), at = [[-1, 0], [1, 0], [0, 1], [0, -1]].map(([x, y]) => [t.x + x, t.y + y]).find(([x, y]) => G.Map.walkable(G.map, x, y)) || [t.x, t.y];
    G.Actor.place(a, ...at);
  }
  /** 走到叫他站的那一格，脸朝着该看的那边。 */
  function stand(c, dt) {
    const a = c.actor, { x, y, dir } = c.to;
    c.prints.length = 0;
    if (!c.there && !a.path && !G.Actor.goTo(a, G.map, x, y)) G.Actor.place(a, x, y);
    G.Actor.update(a, G.map, dt);
    if (a.path || c.there) return;
    c.there = true; a.dir = dir;
  }
  /** 踩着 lead 的脚印走，隔开 gap 个：他去得了的地方都去得了，不用另外找路。a 是走的那个（像素；有 dir 的会转身），prints 记着还没踩的；返回这一帧动了没有。 */
  T.tail = (a, prints, lead, gap, speed, dt) => {
    const last = prints[prints.length - 1] || a;
    if (G.dist(last.x, last.y, lead.x, lead.y) >= PRINT) prints.push({ x: lead.x, y: lead.y });
    let left = prints.length > gap ? speed * dt * (1 + (prints.length - gap) * 0.12) : 0;      // 落得越远，追得越快
    const moved = left > 0;
    while (left > 0 && prints.length > gap) {
      const q = prints[0], d = G.dist(a.x, a.y, q.x, q.y), k = d > left ? left / d : 1;
      if (a.dir && d > 0.5) G.Actor.face(a, q.x, q.y);
      a.x += (q.x - a.x) * k; a.y += (q.y - a.y) * k;
      if (k === 1) prints.shift();
      left -= d;
    }
    return moved;
  };
  /** 点到一起去的人、过路的人：说句话。没点到返回 false。 */
  T.greet = (x, y) => {
    const m = T.mate;
    if (m && !m.aboard && G.Actor.hit(m.actor, x, y)) {
      const says = G.TOWNS[T.at].mateSays(G.state);
      G.Actor.face(m.actor, G.player.x, G.player.y);
      G.bus.emit('town:hello', { x: m.actor.x, y: m.actor.y, text: says[m.n++ % says.length] });
      return true;
    }
    const c = T.crowd.find((q) => G.Actor.hit(q.actor, x, y));
    if (!c) return false;
    const t = G.TOWNS[T.at], day = t.fest[G.Fest.today(G.state)];
    G.bus.emit('town:hello', { x: c.actor.x, y: c.actor.y, text: day && G.chance(0.6) ? day : G.pick(t.hello) });
    return true;
  };

  // ---------- 镇上的人和东西 ----------

  /** 问到了几样口味。 */
  T.heard = (s, id) => Object.keys(s.towns[id].heard).length;
  /** 说得出口味的那几位。 */
  T.tasters = (id) => G.TOWNS[id].folk.filter((f) => f.axis);
  /** 镇民、掌勺的叫什么。 */
  T.called = (who) => { const t = G.TOWNS[T.at]; return (t.master.id === who ? t.master : t.folk.find((f) => f.id === who)).name; };
  /** 跟这位镇民说话：{ name, axis, level, text, fresh 是不是头一回说口味 }。 */
  T.talk = (s, who) => {
    const t = G.TOWNS[T.at], f = t && t.folk.find((q) => q.id === who);
    if (!f) return null;
    const heard = s.towns[T.at].heard, fresh = !!f.axis && !heard[f.axis];
    if (f.axis) heard[f.axis] = 1;
    if (fresh) G.bus.emit('town:heard', { id: T.at, axis: f.axis, n: T.heard(s, T.at) });
    return { name: f.name, axis: f.axis, level: t.taste[f.axis], fresh, text: fresh ? f.say : f.more[talked++ % f.more.length] };
  };
  /** 掌勺的下一样手艺：{ dish, give 要几条鱼, star 要在这儿攒几颗星, ask, done }；都教完了是 null。 */
  T.lesson = (s) => {
    const t = G.TOWNS[T.at];
    if (!s.known[t.dish]) return { dish: t.dish, give: t.give, star: 0, ask: t.master.ask, done: t.master.done };
    if (!s.known[t.second.dish]) return Object.assign({ give: 0, star: SECOND }, t.second);
    return null;
  };
  /** 跟掌勺的学当地菜：known 都学会了 | lack 鱼不够、星不够 | ok 学会了，还送几份料。 */
  T.learn = (s) => {
    const t = G.TOWNS[T.at], q = t && T.lesson(s);
    if (!q) return 'known';
    if (G.Flavor.total(s, T.at) < q.star || (q.give && !T.hand(s, t.fish, q.give))) return 'lack';
    s.known[q.dish] = 1;
    G.addItem(s, Object.keys(G.RECIPES[q.dish].needs).find((it) => t.goods[it]), LESSON);
    G.bus.emit('recipe:found', { id: q.dish });
    return 'ok';
  };
  T.LESSON = LESSON;
  T.LATE = LATE;
  T.LAST = LAST;

  /** 市集上的价钱；老主顾半价。 */
  T.price = (s, item) => { const t = T.IDS.map((id) => G.TOWNS[id].goods[item]).find(Boolean) || 0; return G.has(s, 'bargain') ? Math.ceil(t / 2) : t; };
  /** 在市集上买 n 份，钱够几份买几份。返回买到几份。 */
  T.buy = (s, item, n) => {
    const t = G.TOWNS[T.at];
    if (!t || !t.goods[item]) return 0;
    const price = T.price(s, item), k = Math.min(Math.floor(n), Math.floor(s.coins / price));
    if (k <= 0) return 0;
    s.coins -= k * price;
    G.addItem(s, item, k);
    const first = !s.towns[T.at].trade;
    s.towns[T.at].trade = true;
    G.bus.emit('town:buy', { item, n: k, first });
    return k;
  };
  /** 货郎肯不肯捎这样料：在当地买过一回，就搭上线了。 */
  T.traded = (s, item) => T.IDS.some((id) => s.towns[id].trade && G.TOWNS[id].goods[item]);
  /** 这样东西要去哪个镇弄：{ id, how 叉、买、摘、挖，或者那儿自己的说法 }，人在的那一处先说；哪儿都没有是 null，人在村里、货郎今天就有的也是 null。 */
  T.from = (s, item) => {
    if (!T.at && G.Building.shopList(s).includes(item)) return null;
    for (const id of T.list(s).sort((a, b) => (b === T.at) - (a === T.at))) {
      const own = G.Outing.yields(s, id, item), how = G.FISH[item] ? (G.FISH[item].town === id ? '叉' : '') : G.TOWNS[id].goods[item] ? '买' : own ? own.how : '';
      if (how) return { id, how };
    }
    return null;
  };

  /** 支线这一步是不是等在掌勺的跟前（比如带给他的那只食盒，该递上去了）。 */
  const gift = () => G.Side.due(G.state, G.TOWNS[T.at].master.id);
  /** 走到跟前的这个人有要紧话说。 */
  const word = (o) => (o.act === 'folk' ? G.Outing.wants(G.state, o.id) : o.act === 'master' ? G.Outing.wants(G.state, G.TOWNS[T.at].master.id) : null);
  /** 动作键上怎么说，见 G.Sim 的 handy()。 */
  T.handy = (o) => {
    const s = G.state, t = G.TOWNS[T.at];
    if (word(o)) return { label: '搭话' };
    switch (o.act) {
      case 'station': return { label: '驿站' };
      case 'cart': return { label: '回村', late: 2 };
      case 'market': return { label: '市集' };
      case 'chat': return G.Side.handy(o);
      case 'master': { if (gift()) return { label: G.Side.verb(gift()) }; const q = T.lesson(s); return q && G.Flavor.total(s, T.at) >= q.star ? { label: '学菜' } : { label: '聊聊', late: 4 }; }
      case 'branch': return s.branch[T.at] ? { label: '分店', late: 3 } : { label: '看铺子', late: 3 };
      case 'folk': { const f = t.folk.find((q) => q.id === o.id); return !f.axis || s.towns[T.at].heard[f.axis] ? { label: '聊聊', late: 4 } : { label: '搭话' }; }
      case 'camel': return { label: '摸摸', late: s.daily.pet ? 5 : 1 };
      case 'race': return { label: G.GAMES[o.id].name, late: 2 };
      default: return G.Outing.handy(o);
    }
  };
  /** 走到跟前以后做什么。 */
  T.use = (o) => {
    const p = G.player;
    if (o.act === 'camel') return T.pet(G.state, o);
    if (o.act === 'race') return G.bus.emit('ui:open', { panel: 'play', id: o.id });
    if (o.act === 'chat') return G.Side.talk(o);
    if (o.act === 'master' && gift()) return G.Side.play(gift());      // 先把这一段讲了，别的回头再说
    if (o.act === 'market') T.trip.browsed = true;
    if (o.act === 'folk') { const dx = p.x - (o.x + 0.5) * TILE, dy = p.y - (o.y + 0.5) * TILE; o.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
    const say = word(o);
    if (say) return G.Outing.tell(G.state, say);
    if (!G.Outing.use(o)) G.bus.emit('ui:open', { panel: o.act, id: o.id });
  };
  /** 摸摸骆驼：一天头一回，它驮来一包料。 */
  T.pet = (s, o) => {
    const item = Object.keys(G.TOWNS[T.at].goods)[0], n = s.daily.pet ? 0 : GIFT;
    s.daily.pet = 1;
    if (n) G.addItem(s, item, n);
    G.bus.emit('town:pet', { n, item, x: (o.x + o.w / 2) * TILE, y: o.y * TILE });
  };

  /** 镇上该做什么，格式和 Sim.guide() 一样；label 直接写在大按钮上。 */
  /** 别处要在镇上领她去哪儿的（去留影），登记一个 (s) => 指路的目标 | null，头一个答得上来的算数。 */
  T.leads = [];
  T.guide = () => { for (const fn of T.leads) { const at = fn(G.state); if (at) return at; } return G.Outing.lift(lead()); };
  function lead() {
    const s = G.state, p = G.player, t = G.TOWNS[T.at], n = T.heard(s, T.at);
    const to = (o, label) => ({ x: (o.x + o.w / 2) * TILE, y: o.y * TILE + 8, label, obj: o });
    const find = (act) => G.map.objects.find((o) => o.act === act);
    if (s.clock >= LATE) return to(find('cart'), '天晚了 · 回村');
    if (gift()) return to(find('master'), `找${t.master.name}`);
    const mine = G.Together.guide(s), led = G.Together.led(), call = G.Outing.calls(s), folk = T.tasters(T.at);
    if (mine && led) return mine;                                         // 说好了一起出来走走的，先走完
    if (call) return call;
    if (led) return to(find('cart'), '和阿舟回村');
    if (n < folk.length) {
      const far = (o) => G.dist(p.x, p.y, o.x * TILE + 8, o.y * TILE + 8);
      const left = G.map.objects.filter((o) => o.act === 'folk' && folk.some((f) => f.id === o.id && !s.towns[T.at].heard[f.axis]));
      return to(left.sort((a, b) => far(a) - far(b))[0], `问问口味 ${n}/${folk.length}`);
    }
    if (!s.known[t.dish]) {
      const have = T.have(s, t.fish), def = G.FISH[t.fish];
      if (have >= t.give) return to(find('master'), `找${t.master.name}学菜`);
      const f = def.tier <= G.tool(s).tier && G.Fishing.nearest(p.x, p.y, Infinity, (q) => q.sp === t.fish && !G.Fishing.hidden(q));
      if (f) return { x: f.x, y: f.y, fish: f, label: `叉${def.name} ${have}/${t.give}` };
    }
    if (!s.towns[T.at].trade && !T.trip.browsed) return to(find('market'), '逛逛市集');      // 看过了没买，这一趟就不再催
    const more = T.lesson(s);
    if (more && G.Flavor.total(s, T.at) >= more.star) return to(find('master'), `找${t.master.name}学菜`);
    if (!G.Flavor.branchWhy(s, T.at)) return to(find('branch'), '盘下铺子，开分店');
    return G.Outing.guide(s) || mine || to(find('cart'), '回村');      // 他只是跟着来的：镇上的事办完了，再领去他想看的那几处
  }
})(globalThis.G = globalThis.G || {});
