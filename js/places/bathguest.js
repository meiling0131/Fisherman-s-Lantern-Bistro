// 温泉馆的客人和汤倌：一场来几位、门口等着、下水、烫着了跳起来、起来付钱、回去；温泉蛋的篮子；汤倌一口一口照看过去。
// 水温、草药、价钱见 places/bathwater.js。晚到的，不依赖 DOM。
// 客人 { id, seed, town 哪儿来的, room 住哪间客房（-1 不是住店的）, who 有名有姓的是谁, party 一起来的是同一个数、size 一共几位, actor, from 从哪儿来, k 第几场,
//   st: come 路上 | wait 门口等 | in 往池边走 | dress 换衣裳 | soak 泡着 | hot 烫得跳出来了 | out 起来了 | gone 回去,
//   tub, seat, ail 身上怎么了, lo hi 爱多烫的水, warm 泡透了几成, cure 药对了几成, egg 蛋好不好, tries 撒错几回, flowers 开了几朵, waited 在门口等了多久 }
(function (G) {
  'use strict';

  const TILE = G.TILE, B = G.Bath;
  const AHEAD = 0.3, SPAN = [2.3, 1.25];         // 开门前多早（钟头）就有人动身；一场里头，前多少个钟头把人来齐
  const KEEP = 4;                                // 门口最多等几位，再来的等有人进去了才来
  const DRESS = 0.7, PAYS = 0.8;                 // 换衣裳、起来掏钱，各要几秒
  const SIP = 2, LINGER = 8, MOST = 40;          // 样样都有了，再享受几秒；泡透了，还等几秒药和蛋；最多泡多久
  const FIT = 1.3;                               // 同一口里几位爱的水温，至少有这么宽一段是都合适的
  const SHOP = { x: 23, y: 20 };                 // 从小馆门里出来的
  const FROM_SHOP = 0.7, STAYS = 0.35;           // 几成是逛完馆子过来的；夜里几成是楼上住店的
  const PO = 5, FATHER = 4;                      // 温婆婆、老周隔几天来泡一回
  const PAIR = [0, 0, 0.35, 0.45, 0.5, 0.55], TRIO = 0.4;      // 几级起有结伴来的；有了大池，其中几成是三位一起
  const center = (t) => t * TILE + 8;

  let due = [], cur = -1, last = 0, recent = [];

  // ---------- 几点来几位 ----------

  /** 就要开、正开着的是哪一场；都不是是 -1。 */
  const coming = (B.coming = (s) => (B.level(s) && s.bath.day && !G.Tale.night ? B.HOURS.findIndex(([from, to]) => s.clock >= from - AHEAD && s.clock < to) : -1));
  /** 头一回：只来温婆婆一位，等老板娘自己招呼。 */
  const debut = (B.debut = (s) => !s.bath.met.po);
  /** 今天这一场有没有哪位熟人。 */
  function regular(s, k) {
    const po = s.day - s.bath.met.po;
    if (k === 0 && po > 0 && po % PO === 0) return 'po';
    return k === 1 && po > 0 && po % FATHER === 2 ? 'father' : '';
  }
  function plan(s, k) {
    const [from] = B.HOURS[k], end = from + SPAN[k], start = Math.max(from - AHEAD, s.clock);
    if (debut(s)) { due = [{ at: start, size: 1, who: 'po' }]; return; }
    const who = regular(s, k), lv = B.level(s);
    due = [];
    for (let left = Math.max(0, B.expect(s, k) - s.daily.bath.got[k].n); left > 0;) {
      const size = Math.min(left, due.length === 1 && who ? 1 : !G.chance(PAIR[lv]) ? 1 : lv >= 4 && G.chance(TRIO) ? 3 : 2);
      due.push({ size, who: due.length === 1 ? who : '' });
      left -= size;
    }
    const gap = Math.max(0.02, (end - start) / Math.max(1, due.length));
    due.forEach((q, i) => { q.at = start + gap * (i + (i ? G.randRange(-0.3, 0.3) : 0)); });
  }
  /** 一拨人动身。结伴的从一个地方来，前后脚。 */
  function arrive(s, k, q) {
    const from = G.pick(G.map.spots.spawn), shop = G.chance(FROM_SHOP), town = q.who ? '' : G.Flavor.visitor(s);
    last++;
    for (let i = 0; i < q.size; i++) one(s, k, q.who, { party: q.size > 1 ? last * 10 : 0, size: q.size, town, from: !town && !q.who && shop ? SHOP : from }, i);
  }
  function one(s, k, who, more, nth) {
    const rooms = k === 1 ? s.inn.rooms.map((r, i) => i).filter((i) => s.inn.rooms[i].st === 'in' && !s.inn.rooms[i].soak && !B.guests.some((g) => g.room === i)) : [];
    const room = !who && !more.party && rooms.length && G.chance(STAYS) ? G.pick(rooms) : -1;
    if (room >= 0) Object.assign(more, { town: s.inn.rooms[room].town, from: SHOP });
    const g = Object.assign({
      id: ++last, seed: room >= 0 ? s.inn.rooms[room].seed : G.randInt(1, 999999), room, who, k,
      actor: G.Actor.create('customer', center(more.from.x) + nth * 9, center(more.from.y) + (nth % 2) * 6), st: 'come', tub: null, seat: 0, ail: '', lo: 0, hi: 0, t: -nth * 0.35,
      warm: 0, cure: 0, egg: 0, tries: 0, flowers: 0, waited: 0,
    }, more);
    B.guests.push(g);
    G.bus.emit('bath:come', { guest: g });
    return g;
  }

  /** 开局、每天早上：池子放满，路上没人。 */
  B.init = (s) => {
    B.join();
    B.guests.length = 0; B.tubs.length = 0;
    due = []; cur = -1; recent = [];
    B.basket = null; B.bowl = 0; B.sel = 0;
    B.fill(s);
    B.wake(s);
  };

  // ---------- 下水 ----------

  /** 走到那一格：到了返回 true；找不到路直接挪过去。 */
  const walk = (B.walk = (a, x, y) => {
    const t = G.Actor.tileOf(a), key = x + ',' + y;
    if (a.moving && a.goal === key) return false;
    if (t.x === x && t.y === y && !a.moving) return true;
    a.goal = key;
    if (!G.Actor.goTo(a, G.map, x, y, { avoidWater: true })) G.Actor.place(a, x, y);
    return false;
  });
  /** 哪一口还有空位：跟着同伴坐，不然挑坐得下一拨人的、人少的。她自己泡着的那一口不去打扰。返回 { tub, seat }。 */
  const room = (B.room = (g) => {
    const mate = g && g.party && B.guests.find((o) => o !== g && o.party === g.party && o.tub);
    const free = B.tubs.filter((q) => q !== B.bathing).map((q) => {
      const taken = B.guests.filter((g) => g.tub === q && g.st !== 'gone').map((g) => g.seat).concat(G.npcs.filter((n) => n.soak && n.soak.tub === q).map((n) => n.soak.seat));
      return { tub: q, seat: q.def.seats.findIndex((_, i) => !taken.includes(i)), n: taken.length + (mate ? (mate.tub === q ? -9 : 0) : g && g.size > q.def.seats.length - taken.length ? 5 : 0) };
    }).filter((q) => q.seat >= 0);
    return free.sort((a, b) => a.n - b.n || a.tub.i - b.tub.i)[0] || null;
  });
  /** 身上怎么了：坐下来才定，跟同一口的人总有一段水温都合适；刚说过的先不说。 */
  function ailing(g, q) {
    const band = B.band(q), wide = (id) => { const [lo, hi] = B.AILS[id].at; return !band || Math.min(hi, band[1]) - Math.max(lo, band[0]) >= FIT; };
    const all = Object.keys(B.AILS).filter(wide), mates = B.guests.filter((o) => o.tub === q && o.st === 'soak'), fresh = all.filter((id) => !recent.includes(id) && !mates.some((o) => o.ail === id));
    g.ail = g.who === 'po' && debut(G.state) ? 'foot' : fresh.length ? G.pick(fresh) : all.length ? G.pick(all) : mates[0].ail;
    [g.lo, g.hi] = B.AILS[g.ail].at;
    recent = [g.ail].concat(recent).slice(0, 2);
  }
  const sit = (B.sit = (a, q, seat) => { const [x, y] = q.def.seats[seat]; a.x = x * TILE; a.y = y * TILE; G.Actor.stop(a); a.dir = 'down'; });
  const rim = (q, seat) => q.def.edge[seat % q.def.edge.length];
  const step = (g, st) => { g.st = st; g.t = 0; };

  function live(s, g, dt) {
    const a = g.actor, q = g.tub;
    if (g.st !== 'soak' && g.st !== 'hot') G.Actor.update(a, G.map, dt);
    g.t += dt;
    switch (g.st) {
      case 'come': case 'wait': {
        const open = B.session(s) >= 0, ready = open && (g.who === 'po' && debut(s) ? B.here(s) : B.tended(s)), near = a.y < 19 * TILE && a.x < 8 * TILE;
        if (!open && coming(s) < 0) { g.late = 1; step(g, 'gone'); return true; }      // 收摊了还没轮上：明天再来
        if (ready && near) {
          const at = room(g);
          if (at) { g.tub = at.tub; g.seat = at.seat; step(g, 'in'); return true; }
        }
        const line = B.guests.filter((o) => o.st === 'come' || o.st === 'wait').indexOf(g), [x, y] = B.WAITS[Math.min(line, B.WAITS.length - 1)];
        if (!walk(a, x, y)) return true;
        if (g.st === 'come') { step(g, 'wait'); G.bus.emit('bath:wait', { guest: g }); }
        a.dir = 'up';
        g.waited += dt;
        return true;
      }
      case 'in': {
        const [x, y] = rim(q, g.seat);
        if (walk(a, x, y)) { G.Actor.face(a, (q.def.x + q.def.w / 2) * TILE, (q.def.y + q.def.h / 2) * TILE); step(g, 'dress'); }
        return true;
      }
      case 'dress':
        if (g.t < DRESS) return true;
        ailing(g, q);
        sit(a, q, g.seat);
        step(g, 'soak');
        g.soaked = 0; g.done = 0;
        G.bus.emit('bath:in', { guest: g, x: a.x, y: a.y });
        return true;
      case 'soak': {
        if (B.scalds(g, q)) {
          const [x, y] = rim(q, g.seat);
          G.Actor.place(a, x, y);
          step(g, 'hot');
          G.bus.emit('bath:hot', { guest: g, x: a.x, y: a.y });
          return true;
        }
        g.fit = B.soak(g, q, dt);
        g.soaked += dt;
        B.lucky(g, q);
        const all = g.warm >= 1 && g.cure > 0 && g.egg > 0, first = g.who === 'po' && debut(s);
        g.done = all || (g.warm >= 1 && !first && !g.last) ? g.done + dt : 0;
        if (first) { if (g.done >= SIP) { s.bath.met.po = s.day; g.last = 1; g.done = 0; G.bus.emit('bath:first', { guest: g }); } return true; }      // 会了：话说完再起来
        if (g.done < (g.last ? 3 : all ? SIP : LINGER) && g.soaked < MOST + (g.last ? 999 : 0)) return true;
        const [x, y] = rim(q, g.seat);
        G.Actor.place(a, x, y);
        step(g, 'out');
        G.bus.emit('bath:out', { guest: g, x: a.x, y: a.y });
        return true;
      }
      case 'hot':
        if (B.cooled(g, q)) { sit(a, q, g.seat); step(g, 'soak'); G.bus.emit('bath:in', { guest: g, again: true, x: a.x, y: a.y }); }
        return true;
      case 'out':
        if (g.t < PAYS) return true;
        B.take(s, g, g.k);
        credit(s, q);
        if (g.last) cur = -1;                                         // 她走了，别的客人这才来
        step(g, 'gone');
        g.tub = null;
        return true;
      default: return !walk(a, g.from.x, g.from.y);
    }
  }

  // ---------- 温泉蛋：一只竹篮，吊在泉眼边上 ----------

  /** 篮子里的蛋怎么样了：raw 太稀 | soft 正是时候 | hard 老了；没放是空串。 */
  B.doneness = () => { const b = B.basket; return !b ? '' : b.t < B.EGG.soft ? 'raw' : b.t < B.EGG.hard ? 'soft' : 'hard'; };
  /** 泡着、还没吃上蛋的几位。 */
  const hungry = () => B.guests.filter((g) => g.st === 'soak' && !g.egg);
  /** 放蛋：几个一文不少地买来。钱不够返回 false。 */
  B.lower = (s) => {
    const n = B.EGG.room[B.level(s)];
    if (B.basket || !n || s.coins < n * B.EGG.cost) return false;
    s.coins -= n * B.EGG.cost;
    B.basket = { t: 0, n };
    G.bus.emit('bath:basket', { n });
    return true;
  };
  const feed = (g, good) => { g.egg = good ? 1 : B.EGG.plain; if (good) B.bloom(g, 'egg'); };
  /** 捞起来：泡着的一人一个，溏心的多出来先搁碗里，谁来谁先吃。返回 { state, ate 吃上的几位, left }。 */
  B.lift = (s) => {
    const state = B.doneness(), good = state === 'soft';
    if (!state) return null;
    const { n } = B.basket, ate = hungry().slice(0, n);
    B.basket = null;
    for (const g of ate) feed(g, good);
    if (good) { s.bath.eggs += n; B.bowl = Math.min(3, B.bowl + n - ate.length); }
    const e = { state, ate, left: n - ate.length };
    G.bus.emit('bath:egg', e);
    return e;
  };
  /** 碗里有现成的：刚坐下的先吃上。 */
  function serveBowl() {
    if (!B.bowl) return;
    const g = hungry().find((o) => o.soaked > 1.5);
    if (g) { B.bowl--; feed(g, true); G.bus.emit('bath:egg', { state: 'soft', ate: [g], left: 0, bowl: true }); }
  }

  // ---------- 汤倌 ----------

  const POSTS = [[3, 13], [4, 13], [2, 13]], CARE = 1.6;      // 没事站在哪儿；兑水、撒药，一样要几秒
  const pale = (g) => !g.egg && !g.asked && g.warm > 0.4;
  /** 这一口要不要人管：老板娘刚碰过的归她；头一位客人（温婆婆）也归她。 */
  const wants = (q) => q.hold <= 0 && !debut(G.state) && B.around(q).length > 0 && (q.key !== B.who(q) || !q.aim || B.inTub(q).some((g) => !g.cure || pale(g)));
  function tend(n, dt, s) {
    const a = n.actor, r = n.res, lv = G.Residents.skill(r), i = s.residents.filter((q) => q.job === 'bather').indexOf(r);
    n.swing -= dt;
    if (!n.tub || !B.tubs.includes(n.tub) || !wants(n.tub)) n.tub = B.tubs.filter((q) => wants(q) && !G.npcs.some((o) => o !== n && o.tub === q)).sort((p, q) => B.inTub(q).length - B.inTub(p).length)[0] || null;
    const q = n.tub;
    if (!q) { const [x, y] = POSTS[i % POSTS.length]; if (walk(a, x, y)) a.dir = 'down'; return; }
    const [x, y] = q.def.post || q.def.edge[q.def.edge.length - 1];
    if (!walk(a, x, y)) return;
    G.Actor.face(a, (q.def.x + q.def.w / 2) * TILE, (q.def.y + q.def.h / 2) * TILE);
    if (n.swing > 0) return;
    n.swing = CARE / (1 + 0.15 * (lv - 1));
    a.act = { type: 'grab', t: 0, dur: 0.3 };
    q.by = r.id;
    const list = B.inTub(q), sick = list.find((g) => !g.cure), next = list.find(pale), k = B.knack(lv);
    if (!q.aim || q.key !== B.who(q)) { const [lo, hi] = B.band(q); q.key = B.who(q); q.aim = (lo + hi) / 2 + G.randRange(-1, 1) * Math.max(0.2, 1.7 - 0.35 * lv); return; }      // 手艺越好，兑得越准
    if (sick) { const herb = B.AILS[sick.ail].herb; B.dose(q, G.chance(k.right) ? herb : G.pick(Object.keys(B.HERBS).filter((id) => id !== herb))); return; }
    if (next) { next.asked = 1; if (G.chance(k.egg)) feed(next, true); }
  }
  function credit(s, q) { const r = q.by && s.residents.find((o) => o.id === q.by && o.job === 'bather'); if (r) { const w = G.Residents.book(s, r); w.bath = (w.bath || 0) + 1; } }
  /** 街坊的一步，归不归温泉馆管：汤倌上着工、帮手夜里来泡。见 village/residents.js。 */
  B.mind = (n, dt, s) => {
    if (n.res.job === 'bather' && B.level(s) && s.clock >= G.JOBS.bather.from && (coming(s) >= 0 || B.guests.some((g) => g.tub))) { n.dest = null; tend(n, dt, s); return true; }
    n.tub = null;
    return B.dipping(n, dt, s);
  };

  // ---------- 每帧 ----------

  let stay = 0;                                  // 她自己挑的这一口，还有几秒不替她换
  /** 手上归哪一口。 */
  B.look = (i) => { B.sel = i; stay = STAY; };
  /** 池边离得最近的一口，隔着几像素：[池子, 几像素]。 */
  B.beside = (p) => B.tubs.map((q) => [q, Math.min(...q.def.edge.map(([x, y]) => G.dist(p.x, p.y, center(x), center(y))))]).sort((a, b) => a[1] - b[1])[0] || [null, Infinity];
  /** 推着摇杆走到哪口池边，手上就是哪一口。手上那一口空了，别的有人：自己换过去，省得来回点。 */
  function turn(dt) {
    const q = B.tubs[B.sel], p = G.player, [by, far] = p.steer && B.here(G.state) ? B.beside(p) : [null, 0];
    stay -= dt;
    if (by && by !== q && far < 18) return B.look(by.i);
    if (!q || stay > 0 || q.hold > HANDS || B.guests.some((g) => g.tub === q && (g.st === 'soak' || g.st === 'hot' || g.st === 'dress'))) return;
    const next = B.tubs.filter((o) => B.inTub(o).length).sort((a, b) => Math.max(...B.inTub(b).map((g) => g.soaked)) - Math.max(...B.inTub(a).map((g) => g.soaked)))[0];
    if (next) B.sel = next.i;
  }
  const HANDS = 6.5, STAY = 4;                   // 刚碰过的这一口，先不替她换；她点着挑的，多等几秒

  B.update = (dt, s, me) => {
    if (!B.level(s)) return;
    const k = coming(s), out = B.guests.filter((g) => g.st === 'come' || g.st === 'wait').length;
    if (k !== cur) { cur = k; if (k >= 0) plan(s, k); else due = []; }
    if (due.length && s.clock >= due[0].at && out < KEEP) arrive(s, k, due.shift());
    if (B.basket) B.basket.t += dt;
    B.flow(dt, s);
    serveBowl();
    for (let i = 0; i < B.guests.length; i++) if (!live(s, B.guests[i], dt)) B.guests.splice(i--, 1);
    if (me) turn(dt);
    [0, 1].forEach((i) => { if (!s.daily.bath.got[i].shut && s.clock >= B.HOURS[i][1] && !B.guests.some((g) => g.k === i && g.st !== 'gone')) B.close(s, i); });
    B.nightly(dt, s, me);
  };

  /** 睡下了：还在水里的起来付了钱；汤倌守着的，把夜里那场剩下的招呼完，照平常的手艺算。 */
  B.settle = (s) => {
    if (!B.level(s) || !s.bath.day) return;
    for (const g of B.guests) if (g.tub && g.st !== 'out' && !(g.who === 'po' && debut(s))) { if (!g.ail) ailing(g, g.tub); B.take(s, g, g.k); } else if (g.st === 'out') B.take(s, g, g.k);
    B.guests.length = 0;
    const got = s.daily.bath.got[1], more = Math.max(0, B.expect(s, 1) - got.n);
    if (B.hands(s) && more && !debut(s) && !G.Tale.night) {
      const coins = Math.round(B.fee(s) * B.mean(s)) * more;
      G.addCoins(s, coins, true);
      got.n += more; got.coins += coins; got.ok += Math.round(more * 0.7);
      if (!got.say) got.say = [G.pick(Object.keys(B.AILS)), G.randInt(0, 996), ''];
      s.bath.guests += more; s.bath.fame += more * 2;
    }
    for (const k of [0, 1]) B.close(s, k);
    B.bed(s);
  };
})(globalThis.G = globalThis.G || {});
