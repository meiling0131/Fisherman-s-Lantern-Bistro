// 花钱叫铁蛋敲锣：营业的时候敲一个钟头，吆喝来「3×桌数」位，围在门前买了就走，不占桌、不排队。半个月一回。不依赖 DOM。
// state.hawk = { last 上一回是第几天（0 没敲过）, n 敲过几回, fee 花了多少, size 说好来几位, came 露面几位, left 还有几位没拿到（没来的、等着的）, sold 拿走几份, coins 进账多少, t 锣还敲几秒 }。
//   散了以后 left、t 归零，别的留着给日结看。
// 人不存档：H.folk 里每位 { id, a 走路的身子, seed 长什么样, end 从哪一头来, st, want 想要哪道, x, y 站在哪一点, t }，先来的在前。st：
//   come 往门口走 | wait 围着等 | step 轮到他，往门边走 | take 递钱接菜 | leave 走了，got 是拎着哪道（空着手的没有）
(function (G) {
  'use strict';

  const TILE = G.TILE, HOUR = G.SEC_PER_HOUR;
  // beat 这一回敲了几下，hit 上一下敲了多久，soon 离下一下还有多久（秒），post 锣摆在哪儿（格）：铁蛋站 x，锣架在 x + 1
  const H = (G.Hawk = { folk: [], beat: 0, hit: 9, soon: 0, post: null });
  H.FROM = 3;                                    // 小馆几级起
  H.EVERY = 15;                                  // 几天一回
  const FEES = [0, 0, 0, 1800, 3200, 6000, 8000], EACH = 3;      // 几级小馆多少钱；一张桌子顶几位
  const LEAST = 16;                              // 离收摊不到这么多秒就不敲了：半个钟头
  const STAY = 20, SOUP = 0.5;                   // 锣歇了，没菜的再等多久；等过这么几成，有碗大锅汤也肯要
  const SPAN = 0.8, HAND = 0.4;                  // 头几成的工夫里都到齐；递钱接菜那一下多久
  const PACE = [0.7, 1.7];                       // 一位接一位，隔多久递出去一份：三十位也赶得完，十五位也不冷清
  const RUSH = 1.75, HOME = 1.15;                // 听见锣跑着来，拎着菜慢慢走
  const ASIDE = 13;                              // 老板娘走到跟前这么近（像素），往边上让一让
  const SIGHT = 13;                              // 离她这么多格，才看不见人是怎么冒出来的
  const PRAISE = 0.5;                            // 每十位添多少口碑
  const AMPLE = 4;                               // 一道菜台上有这么多份，才算存得多
  const HINT = { from: 18, lack: 0.2, stock: 0.5, secs: 40 };      // 鱼宴晚上提她一句：几点起、金匾还差几成以上、菜够来的人几成、提多少秒

  let live = false, age = 0, over = 0, due = [], spots = [], gates = [null, null], calm = 0, nextId = 1, dice = G.random;
  let look = 0, told = 0;
  const center = (t) => t * TILE + 8, tile = (v) => Math.floor(v / TILE);

  H.blank = () => ({ last: 0, n: 0, fee: 0, size: 0, came: 0, left: 0, sold: 0, coins: 0, t: 0 });
  H.fee = (s) => FEES[s.buildings.restaurant];
  /** 铁蛋和锣这会儿在不在门口：敲着、敲完了人还没散。 */
  H.on = () => live;
  /** 锣歇了，等菜的还肯等几成工夫（1 刚歇，0 不等了）。 */
  H.mood = () => G.clamp(1 - over / STAY, 0, 1);
  /** 来几位。 */
  H.crowd = (s) => EACH * G.tableCount(s);
  /** 最早哪天能再敲。 */
  H.next = (s) => Math.max(s.day, s.hawk.last ? s.hawk.last + H.EVERY : 0);
  /** 今天的新鲜事是铁蛋自己的，他走不开；只是陪着来的，喊一声就过来（那边先少他一个，见 art/days.js）。 */
  const away = () => !!G.Days.folk && G.Days.folk.key === 'tiedan';

  /** 现在为什么敲不了；敲得了是空串。 */
  H.why = (s) => {
    const m = G.Hours.now(s), n = G.Hours.next(s);
    if (s.buildings.restaurant < H.FROM) return `小馆升到 ${H.FROM} 级，才招呼得过来`;
    if (s.hawk.left) return '正敲着呢';
    if (H.next(s) > s.day) return `锣是借来的，下一回要等第 ${H.next(s)} 天`;
    if (G.Tale.night || G.Hours.off(s, m ? m.key : n.key)) return '今晚不开门';
    if (G.Town.at) return '人在外头，回村再敲';
    if (G.Home.inside) return '先出了门再敲';
    if (!s.open) return m ? '先开门，再敲锣' : `开了门才敲得，${G.Hours.at(n.at)}开门`;
    if (!m || (m.to - s.clock) * HOUR < LEAST) return `${m ? m.name : '这一市'}快收摊了，来不及敲`;
    if (away()) return '铁蛋手上有事，等他忙完';
    return s.coins < H.fee(s) ? `金币还差 ${H.fee(s) - s.coins}` : '';
  };

  // ---------- 他们要什么 ----------

  /** 肯要的：鱼宴当天只要主题菜；平常要菜单上有的，稀罕鱼做的、过两天鱼宴要用的不碰。 */
  const keen = (s, id) => {
    const day = G.Feast.phase(s);
    return G.Orders.on(s, id) && (day === 'day' ? G.Feast.hot(s, id) : !G.Events.only(id) && !(day === 'prep' && G.Feast.dishes(s.feast.theme).includes(id)));
  };
  /** 大锅菜不值钱，先不要；锣歇了好一阵还没轮上，有碗汤也行。 */
  const pot = (id) => G.serves(id) > 1;
  /** 台上拿得走的：{ 菜: 几份 }。坐着的点了的、订了桌的、替海上的灯备的都不算；已经轮到的那几位也先扣掉。 */
  function goods(s, me) {
    const { have } = G.Orders.plan(s), note = G.Booking.today(s), { made } = s.daily.crew.dine, out = {};
    const party = note && (note.state === '' || note.state === 'in') ? note.left + G.customers.filter((c) => c.party && !c.order && c.state !== 'leave').length : 0;
    for (const id of Object.keys(have)) {
      if (!keen(s, id) || (pot(id) && over < STAY * SOUP)) continue;
      const n = have[id] - (made[id] || 0) - (party && note.dish === id ? party : 0) - H.folk.filter((c) => c !== me && c.want === id && (c.st === 'step' || c.st === 'take')).length;
      if (n > 0) out[id] = n;
    }
    return out;
  }
  /** 店里的人够不够吃：坐下没点的、排着队的，台上给他们各留一份，料也得富余。 */
  const enough = (s) => G.sum(s.dishes) > G.customers.filter((c) => !['wait', 'eat', 'leave'].includes(c.state)).length && G.Orders.room(s) > 0;
  /** 存得多的先要：够 AMPLE 份的里头挑贵的；都见底了，剩得多的先要。每样总给坐着的留几份。 */
  const plenty = (s, free) => {
    const ample = (id) => (free[id] >= AMPLE ? 1 : 0), worth = (id) => G.menuPrice(s, id);
    return Object.keys(free).sort((a, b) => ample(b) - ample(a) || (ample(a) ? 0 : free[b] - free[a]) || worth(b) - worth(a))[0] || '';
  };
  /** 肯要的、不是大锅菜的，贵的在前。 */
  const dear = (s) => G.Orders.menu(s).filter((id) => keen(s, id) && !pot(id)).sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a));
  /** 手上的料，肯要的那些菜还做得出几份；给订桌留的不算。 */
  function make(s) {
    const inv = Object.assign({}, s.inv), keep = G.Booking.reserve(s);
    for (const it of Object.keys(keep)) inv[it] = (inv[it] || 0) - keep[it];
    let n = 0;
    for (const id of dear(s)) {
      const needs = Object.entries(G.RECIPES[id].needs), k = Math.max(0, Math.min(...needs.map(([it, q]) => Math.floor((inv[it] || 0) / q))));
      for (const [it, q] of needs) if (k) inv[it] -= k * q;
      n += k;
    }
    return n;
  }
  /** 够他们拿几份：have 台上的，make 料还做得出的。 */
  H.stock = (s) => ({ have: G.sum(goods(s)), make: make(s) });

  /**
   * 厨师接着给外头做哪道，排在坐着的客人后头；不用做、灶眼要给店里留着，是空串。plan、spare 见 village/residents.js 的 R.chefCook。
   */
  H.dish = (s, plan, spare) => {
    if (!s.hawk.left) return '';
    const inside = G.customers.some((c) => c.state !== 'leave' && c.state !== 'eat');
    if (G.Cooking.pending(s) >= Math.max(1, G.stoveDef(s).slots - (inside ? 1 : 0))) return '';
    const ids = dear(s).filter((id) => !G.RECIPES[id].town && G.Craft.taught(s, id)), have = (id) => (plan.have[id] || 0) + (plan.coming[id] || 0);
    if (ids.reduce((n, id) => n + have(id), 0) >= s.hawk.left) return '';
    return ids.filter((id) => spare(id) > 0).sort((a, b) => have(a) - have(b))[0] || '';                          // 一样多的先做贵的：本来就按价钱排着
  };

  // ---------- 敲起来 ----------

  /** 敲一回：收钱，人陆续来。敲不了返回 false。 */
  H.strike = (s) => {
    if (H.why(s)) return false;
    const fee = H.fee(s), size = H.crowd(s);
    G.spend(s, { coins: fee });
    Object.assign(s.hawk, { last: s.day, n: s.hawk.n + 1, fee, size, left: size, came: 0, sold: 0, coins: 0, t: Math.min(HOUR, (G.Hours.now(s).to - s.clock) * HOUR) });
    begin(s);
    G.bus.emit('hawk:start', { size, fee });
    return true;
  };
  /** 锣摆在门右边；右边让骆驼、来说话的街坊占着，就摆左边。 */
  function stand() {
    const { door } = G.map.restaurant, y = door[0].y + 1, f = G.Days.folk, taken = f ? [f].concat(f.mates).map((q) => q.a) : [], right = door[door.length - 1].x + 3;
    const ok = (x) => [x, x + 1].every((t) => G.Map.walkable(G.map, t, y) && !taken.some((a) => Math.hypot(a.x - center(t), a.y - center(y)) < 26));
    return { x: [right, door[0].x - 4].find(ok) || right, y };
  }
  /** 门前能站人的地方，离门近的在前：门口、排队的位子、递菜的两处、锣跟前空出来。 */
  function ring() {
    const { door, queue } = G.map.restaurant, [a, b] = [door[0], door[door.length - 1]], cx = (a.x + b.x + 1) / 2, y0 = a.y + 1, out = [], { post: p } = H;
    const shut = new Set(queue.concat([0, 1, 2].flatMap((k) => [p.x, p.x + 1, p.x + 2].concat(k < 2 ? [a.x - 1, a.x, b.x, b.x + 1] : []).map((x) => ({ x, y: y0 + k })))).map((t) => t.x + ',' + t.y));
    for (let y = y0; y < y0 + 7; y++) for (let x = a.x - 8; x <= b.x + 8; x++) {
      if (!shut.has(x + ',' + y) && G.Map.walkable(G.map, x, y)) out.push({ x, y, far: Math.hypot(x + 0.5 - cx, (y - y0) * 1.3), who: null });
    }
    return out.sort((p, q) => p.far - q.far);
  }
  /** 递菜的地方：门的两边。 */
  const gate = (k) => { const { door } = G.map.restaurant, d = door[k ? door.length - 1 : 0]; return { x: d.x + (k ? 1 : -1), y: d.y + 1 }; };
  /** 路的一头，站在那儿她看不见：东头是村口的大路，西头是过桥那边。 */
  function end(k) {
    const at = G.player ? tile(G.player.x) : 24, y = dice() < 0.5 ? 0 : 1, list = [];
    for (let i = 0; i < 13; i++) list.push(k ? { x: 37 + i, y: 22 + y } : { x: 14 - i, y: 18 + y });
    const ok = list.filter((t) => G.Map.walkable(G.map, t.x, t.y));
    return ok.find((t) => Math.abs(t.x - at) >= SIGHT) || ok[ok.length - 1] || G.map.spots.spawn[0];
  }
  /** 人从这会儿起陆续来，前密后疏。 */
  function begin(s) {
    const { left, t, size } = s.hawk, span = Math.max(6, t) * SPAN;
    dice = G.dice(s.day * 131 + s.hawk.n * 7);
    H.folk = []; gates = [null, null]; H.post = stand(); spots = ring();
    due = Array.from({ length: left }, (_, i) => 0.2 + span * Math.pow(i / left, 2));
    live = true; age = over = H.beat = 0; calm = 1; H.soon = 0.7; H.hit = 9;
    H.pace = G.clamp((HOUR * 0.96) / size, ...PACE);
  }
  function enter(s) {
    const spot = spots.find((q) => !q.who) || spots[spots.length - 1], k = dice() < 0.55 ? 1 : 0, from = end(k), a = G.Actor.create('customer', center(from.x), center(from.y));
    const c = { id: nextId++, a, seed: 1e4 + Math.floor(dice() * 9e5), end: k, st: 'come', want: '', got: '', t: 0, stuck: 0, gate: -1, spot, x: center(spot.x) + Math.round(dice() * 8 - 4), y: center(spot.y) + Math.round(dice() * 6 - 3) };
    a.boost = RUSH + dice() * 0.35;
    spot.who = c;
    H.folk.push(c);
    s.hawk.came++;
    const free = goods(s);
    for (const q of H.folk) if (q !== c && q.want && (q.st === 'come' || q.st === 'wait') && free[q.want]) free[q.want]--;
    c.want = plenty(s, Object.fromEntries(Object.entries(free).filter((e) => e[1] > 0))) || dream(s);
    go(c, spot);
    G.bus.emit('hawk:come', { who: c });
  }
  /** 台上没有了，心里惦记哪道：料还够做的里头最贵的，再不然菜单上最贵的。 */
  function dream(s) {
    const ids = dear(s);
    return ids.find((id) => G.hasItems(s, G.RECIPES[id].needs)) || ids[0] || '';
  }

  // ---------- 一位位往前走 ----------

  function go(c, t) {
    c.dest = t; c.stuck = 0;
    if (!G.Actor.goTo(c.a, G.map, t.x, t.y)) G.Actor.place(c.a, t.x, t.y);
  }
  /** 走到了没有；半道上走不动的重新找路，实在不行直接挪过去。 */
  function there(c, dt) {
    const { a, dest: t } = c;
    if (a.path) return false;
    if (tile(a.x) === t.x && tile(a.y) === t.y) return true;
    c.stuck += dt;
    if (c.stuck > 2 || !G.Actor.goTo(a, G.map, t.x, t.y)) { G.Actor.place(a, t.x, t.y); return true; }
    return false;
  }
  /** 站定了：挪到自己那一点上，脸朝着门；老板娘走到跟前，往边上让一让。 */
  function settle(c, dt, me) {
    const { a } = c, p = G.player, { door } = G.map.restaurant;
    let { x, y } = c;
    if (me && p && p.floor !== 2) {
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
      if (d < ASIDE) {
        const k = ASIDE - d, nx = x + (d > 0.5 ? dx / d : 1) * k, ny = y + (d > 0.5 ? dy / d : 0) * k;
        if (G.Map.walkable(G.map, tile(nx), tile(ny))) { x = nx; y = ny; }
      }
    }
    const gx = x - a.x, gy = y - a.y, g = Math.hypot(gx, gy);
    if (g > 0.4) { const v = Math.min(g, 48 * dt); a.x += (gx / g) * v; a.y += (gy / g) * v; a.moving = true; a.anim += dt; }
    if (Math.floor((age + c.id * 1.7) / 2.1) % 5) G.Actor.face(a, (door[0].x + door[door.length - 1].x + 1) * 8, (door[0].y + 1) * TILE); else a.dir = 'down';      // 时不时回头看一眼
  }
  const free = (c) => { if (c.spot && c.spot.who === c) c.spot.who = null; if (c.gate >= 0) gates[c.gate] = null; c.gate = -1; };
  function leave(c, got) {
    free(c);
    c.st = 'leave'; c.got = got || ''; c.t = 0;
    c.a.boost = HOME;
    go(c, end(dice() < 0.5 ? 1 - c.end : c.end));
  }
  /** 没等到菜，走了：不怪谁，也不扣口碑。 */
  function giveUp(c, s) {
    s.hawk.left--;
    leave(c);
    G.bus.emit('hawk:gone', { who: c });
  }
  /** 付菜价，拎走一份；没给小费。轮到他的时候又没了，回去接着等。 */
  function sell(c, s) {
    const list = enough(s) ? goods(s, c) : {}, id = list[c.want] ? c.want : plenty(s, list), h = s.hawk;
    if (!id) { free(c); c.st = 'come'; c.spot = spots.find((q) => !q.who) || c.spot; c.spot.who = c; go(c, c.spot); return; }
    const amount = G.menuPrice(s, id);
    s.dishes[id]--;
    for (const pile of [s.fine, s.daily.premium]) if (pile[id] > s.dishes[id]) pile[id] = s.dishes[id];
    G.sold(s, id, 1);
    G.addCoins(s, amount, true);
    s.daily.sales[id] = (s.daily.sales[id] || 0) + 1;
    s.stats.served++; s.stats.servedToday++;
    h.left--; h.sold++; h.coins += amount;
    if (h.sold % 10 === 0) G.addRep(s, PRAISE);
    leave(c, id);
    G.bus.emit('hawk:sold', { who: c, id, amount, x: c.a.x, y: c.a.y });
    G.Feast.check(s);
  }
  /** 推进一位；走远了返回 true。 */
  function step(c, dt, s, me) {
    c.t += dt;
    G.Actor.update(c.a, G.map, dt);
    if (c.st === 'come') { if (there(c, dt)) { c.st = 'wait'; c.t = 0; } }
    else if (c.st === 'wait') settle(c, dt, me);
    else if (c.st === 'step') { if (there(c, dt)) { c.st = 'take'; c.t = 0; c.a.dir = 'up'; } }
    else if (c.st === 'take') { if (c.t >= HAND) sell(c, s); }
    else return there(c, dt);
    return false;
  }
  /** 轮到先来的那位：门边空着一处、有人招呼、菜也有多的。 */
  function call(dt, s) {
    calm -= dt;
    if (calm > 0 || !G.Hours.canServe(s)) return;
    const k = gates.findIndex((q) => !q), c = H.folk.find((q) => q.st === 'wait');
    if (k < 0 || !c) return;
    const list = enough(s) ? goods(s, c) : {}, id = list[c.want] ? c.want : plenty(s, list);
    if (!id) { calm = 0.3; return; }
    free(c);
    c.want = id; c.st = 'step'; c.gate = k; gates[k] = c;
    c.a.boost = 1.4;
    go(c, gate(k));
    calm = H.pace;
  }
  /** 头三下紧，往后隔两三秒一下。 */
  function gong(dt) {
    H.hit += dt;
    if ((H.soon -= dt) > 0) return;
    H.soon = H.beat < 3 ? 0.85 : 2.1 + 0.5 * (H.beat % 3);
    H.beat++; H.hit = 0;
    G.bus.emit('hawk:beat', { n: H.beat });
  }

  H.update = (dt, s, me) => {
    const h = s.hawk;
    if (!live && !H.folk.length) { remind(dt, s); return; }
    age += dt;
    if (live) {
      if (h.t > 0) { h.t = Math.max(0, h.t - dt); gong(dt); } else { H.hit += dt; if (!due.length) over += dt; }
      while (due.length && due[0] <= age) { due.shift(); enter(s); }
      call(dt, s);
      if (over >= STAY) for (const c of H.folk) if (c.st === 'come' || c.st === 'wait') giveUp(c, s);
    }
    H.folk = H.folk.filter((c) => !step(c, dt, s, me));
    if (live && !h.left) finish(s, 0);
  };
  function finish(s, back) {
    const h = s.hawk;
    live = false; due = [];
    h.left = h.t = 0;
    G.bus.emit('hawk:end', { came: h.came, sold: h.sold, coins: h.coins, fee: h.fee, back });
  }
  /** 断了（睡下了、读回来接不上了）：人散，还没露面的按人头退钱；一位都没来成的，这一回不算。 */
  H.clear = (s) => {
    const h = s.hawk, unseen = h.left - H.folk.filter((c) => c.st !== 'leave').length;
    H.folk = [];
    if (!h.left) return;
    const back = Math.round((h.fee * unseen) / h.size);
    h.came = h.size - unseen; h.fee -= back;
    if (!h.came) { h.last = 0; h.n--; }
    G.addCoins(s, back, false);
    finish(s, back);
  };
  /** 每天早上、读档的时候：营业着就接着来，过了钟点就散了。 */
  H.init = (s) => {
    const h = s.hawk, m = G.Hours.now(s);
    H.folk = []; live = false; due = []; look = told = 0; H.hit = 9;
    if (!h.left) return;
    h.came = h.size - h.left;                                 // 等着的那几位没存下来，一会儿再来
    if (h.last === s.day && m && !s.daily.fired[m.key + 'Shut']) begin(s); else H.clear(s);
  };

  /** 今天敲过：{ came, sold, coins, fee }；没敲是 null。 */
  H.today = (s) => { const { last, came, sold, coins, fee } = s.hawk; return last === s.day ? { came, sold, coins, fee } : null; };

  // ---------- 鱼宴晚上提一句 ----------

  /** 鱼宴当天到了晚上，金匾还差得多，敲得了、菜也有：{ lack 还差几份 }；不用提是 null。 */
  H.hint = (s) => {
    const t = G.Feast.today(s), gold = t && t.goals[t.goals.length - 1];
    if (!t || s.clock < HINT.from || s.daily.fired.hawk || gold - t.sold < gold * HINT.lack || H.why(s)) return null;
    const { have, make: more } = H.stock(s);
    return have + more < H.crowd(s) * HINT.stock ? null : { lack: gold - t.sold };
  };
  /** 提过一阵就算了，一天一回。 */
  function remind(dt, s) {
    if ((look -= dt) > 0) return;
    look = 0.5;
    if (H.hint(s) && (told += look) >= HINT.secs) s.daily.fired.hawk = 1;
  }

  // ---------- 存档 ----------

  H.clean = (s) => {
    const h = s.hawk = Object.assign(H.blank(), Object.fromEntries(Object.entries(s.hawk).filter(([k]) => k in H.blank())));
    for (const k of Object.keys(h)) h[k] = k === 't' ? G.clamp(h.t, 0, HOUR) : Math.max(0, Math.floor(h[k]));
    h.last = Math.min(h.last, s.day);
    h.size = Math.min(h.size, EACH * Math.max(...G.BUILDINGS.restaurant.tables));
    h.fee = Math.min(h.fee, Math.max(...FEES));
    h.left = Math.min(h.left, h.size);
  };
})(globalThis.G = globalThis.G || {});
