// 下地的客人：隔一两天，午后来几位，自己摘、自己拔，走的时候照价给钱。拔不动的，过去帮一把多给一倍；不管也行，他自己慢慢使劲。
// state.farm.visits 来过几拨, came 上回是哪天；state.daily.farm.hold 早上起给他们留着的几格, guests 今天来了几位, paid 给了多少钱。
// 人走到哪了是运行时的，不进存档。话、画、提示和大按钮在 ui/farmpick.js（晚到）。不依赖 DOM。
(function (G) {
  'use strict';

  const TILE = G.TILE, F = G.Farm, center = (t) => t * TILE + 8, emit = (evt, e) => G.bus.emit(evt, e);
  // 一位：{ who, a 演员, from 从哪来, cells 他那几格, k 摘到第几格, t, fade, owe 该给多少, hard 第几格要人帮,
  //   st walk 走过去 | pick 正摘 | stuck 摘不下来，等人 | heave 两个人一起使劲 | flop 一屁股坐地上 | purse 去木牌跟前给钱 | bye 走了 }
  const K = (G.Pickers = { list: [], all: 0, done: 0 });      // 这一拨一共摘几格、摘了几格

  const PAIRS = [['dama', 'pang'], ['scholar', 'granny'], ['squire', 'clerk'], ['bride', 'groom']];      // 谁跟谁一块儿来
  const FROM = 14.2, LATE = 15.6, TILL = 16.8;     // 几点来；过了几点还没来，就当她歇着的时候来过了；几点收摊
  const GAP = 2;                                   // 隔几天来一拨
  const RATE = 2.5, FINE = 0.25, HELP = 2;         // 照货郎价的几倍给；成色高一档多几成；帮了一把的几倍
  const PICK = 1, WAIT = 11, HEAVE = 0.8, FLOP = 1.3, FADE = 0.5, GONE = 2.4;      // 摘一格、等人帮、一起拔、坐在地上、现出来、走出多久看不见（秒）
  const HAIL = 26;                                 // 离多近搭得上手（像素）
  const GUEST = (K.GUEST = { id: 'guest', guest: true });
  K.EACH = 3;                                      // 一位摘几格
  let mine = [];                                   // 她今天自己等着用的几样，不留给客人

  /** 这一拨是谁：两三垄来两位，四五垄三位，再大四位。 */
  K.party = (s) => {
    const k = s.farm.visits, n = F.beds(s), [a, b] = [PAIRS[k % 4], PAIRS[(k + 2) % 4]];
    return n < 4 ? a : a.concat(n < 6 ? 'doubao' : k % 3 === 2 ? ['doubao', b[0]] : b);
  };
  /** 今天午后还有没有人来：天好，不开宴、不过节，也没有别的热闹。 */
  K.today = (s) => {
    const e = G.Days.today(s);
    return F.open(s) && F.beds(s) > 1 && !s.daily.farm.guests && s.day - s.farm.came >= GAP && s.daily.weather !== '小雨' && !G.Feast.today(s) && !G.Fest.today(s) && !G.VegFair.on(s) && !(e && e.at >= 13 && e.at < 17);
  };

  /** 从早上起，熟了的先留出来几格，尽量样样都有。 */
  function reserve(s) {
    const { hold } = s.daily.farm, want = K.party(s).length * K.EACH, id = (i) => s.farm.bed[i].id, had = hold.length;
    if (had >= want) return;
    const ripe = s.farm.bed.map((b, i) => i).filter((i) => F.todo(s, i) === 'reap' && !mine.includes(id(i)));
    while (ripe.length && hold.length < want) {
      const many = (i) => hold.filter((k) => id(k) === id(i)).length + G.hash2(i, s.day) * 0.9;
      hold.push(ripe.splice(ripe.indexOf(ripe.reduce((a, b) => (many(b) < many(a) ? b : a))), 1)[0]);
    }
    if (!had && hold.length) emit('pick:hold', { n: hold.length });
  }

  /** 她缺这样料，专程去收：给客人留着的让出来，今天也不再留这一样。 */
  K.spare = (s, item) => { const d = s.daily.farm, id = F.ORDER.find((k) => F.CROPS[k].item === item); mine.push(id); d.hold = d.hold.filter((i) => (s.farm.bed[i] || {}).id !== id); return true; };

  // ---------- 来，摘，给钱，走 ----------

  /** 站在第 i 格边上：东边那格走得过去就在东边。 */
  function beside(i) { const c = F.at(i); for (const x of [c.x + 1, c.x - 1]) if (F.index(x, c.y) >= 0 && G.Map.walkable(G.map, x, c.y)) return { x, y: c.y }; return c; }
  const walk = (g, x, y) => { g.st = g.k < g.cells.length ? 'walk' : 'purse'; g.t = 0; if (!G.Actor.goTo(g.a, G.map, x, y)) G.Actor.stop(g.a); };
  const next = (g) => { const to = g.k < g.cells.length ? beside(g.cells[g.k]) : { x: F.SIGN.x - 1, y: F.SIGN.y + 1 }; walk(g, to.x, to.y); };
  function come(s) {
    const who = K.party(s), cells = s.daily.farm.hold.slice().sort((a, b) => F.bed(a) - F.bed(b) || a - b), each = Math.ceil(cells.length / who.length);
    Object.assign(s.farm, { came: s.day, visits: s.farm.visits + 1 });
    Object.assign(K, { all: cells.length, done: 0 });
    s.daily.farm.guests = who.length;
    K.list = who.map((id, j) => {
      const from = G.Map.nearestWalkable(G.map, F.SIGN.x - 6 + j, F.SIGN.y + 2, 4) || F.SIGN, a = G.Actor.create('day', center(from.x), center(from.y));
      return { who: id, a, from, cells: cells.slice(j * each, (j + 1) * each), k: 0, t: 0, fade: 0, age: -j * 0.7, owe: 0, hard: -1 };
    });
    // 总有一两位摘不下来；白奶奶不会
    const weak = K.list.filter((g) => g.who !== 'granny' && g.cells.length), n = Math.floor(G.hash2(s.day, 83) * weak.length);
    for (const g of [weak[n], weak.length > 2 && weak[(n + 2) % weak.length]]) if (g) g.hard = Math.min(1, g.cells.length - 1);
    K.list.forEach(next);
    emit('pick:come', { n: who.length, who });
  }
  /** 摘下来一格。how：'' 顺顺当当 | self 自己使了半天劲 | help 帮了他一把。 */
  function take(s, g, how) {
    const i = g.cells[g.k++], d = s.daily.farm, b = s.farm.bed[i];
    d.hold = d.hold.filter((k) => k !== i);
    K.done++;
    if (F.todo(s, i, GUEST) !== 'reap') return;
    const { item } = F.CROPS[b.id], n = F.yields(s, i), grade = F.grade(s, i), coins = Math.round(RATE * n * G.worth(item) * (1 + FINE * grade)) * (how === 'help' ? HELP : 1);
    g.owe += coins;
    F.work(s, i, GUEST);
    emit('pick:take', Object.assign({ who: g.who, how, id: b.id, item, n, grade, coins, k: g.k }, { x: g.a.x, y: g.a.y }));
  }
  /** 给钱。豆包没有钱，给一块石头。 */
  function pay(s, g) {
    const e = { who: g.who, coins: g.owe, stone: 0, x: g.a.x, y: g.a.y };
    if (g.who === 'doubao') { e.coins = 0; e.stone = 1; s.stone++; } else if (g.owe) G.addCoins(s, g.owe, false);
    s.daily.farm.paid += e.coins;
    g.owe = 0;
    emit('pick:pay', e);
  }
  const over = (s) => { s.daily.farm.hold = []; emit('pick:done', { n: s.daily.farm.guests, coins: s.daily.farm.paid }); };
  /** 不等了，剩下的当场算清：她出门在外、歇过了头、快开店了。 */
  function settle(s) {
    for (const g of K.list) if (g.st !== 'bye') { while (g.k < g.cells.length) take(s, g, ''); pay(s, g); }
    K.list = [];
    over(s);
  }

  function step(dt, s, g) {
    if ((g.age += dt) < 0) return;
    g.t += dt;
    g.fade = Math.min(1, g.age / FADE);
    G.Actor.update(g.a, G.map, dt);
    const at = g.k < g.cells.length ? F.at(g.cells[g.k]) : F.SIGN, t = g.t, to = (st) => { g.st = st; g.t = 0; }, say = (evt) => emit(evt, { who: g.who, id: (s.farm.bed[g.cells[g.k]] || {}).id, x: g.a.x, y: g.a.y });
    if (g.a.moving) { if (g.st === 'bye') g.fade = G.clamp((GONE - t) / FADE, 0, 1); return; }
    if (g.st === 'walk') { to('pick'); G.Actor.face(g.a, center(at.x), center(at.y)); } else if (g.st === 'pick') { if (t > PICK) { if (g.k === g.hard) { to('stuck'); say('pick:stuck'); } else { take(s, g, ''); next(g); } } }
    else if (g.st === 'stuck' || g.st === 'heave') { const help = g.st === 'heave'; if (t > (help ? HEAVE : WAIT)) { take(s, g, help ? 'help' : 'self'); to('flop'); } }
    else if (g.st === 'flop') { if (t > FLOP) next(g); }
    else if (g.st === 'purse') { pay(s, g); to('bye'); G.Actor.goTo(g.a, G.map, g.from.x, g.from.y); if (K.list.every((q) => q.st === 'bye')) over(s); }
  }
  let calm = 0;
  /** 每帧。me：她在家；人在外镇的时候，农人照看着，到了钟点一起算。 */
  K.update = (dt, s, me) => {
    const d = s.daily.farm;
    if (K.list.length) {
      if ((!me || s.clock > TILL || s.open) && K.list.some((g) => g.st !== 'bye')) return settle(s);
      for (const g of K.list) step(dt, s, g);
      K.list = K.list.filter((g) => g.st !== 'bye' || g.t < GONE);
      return;
    }
    if (d.guests) { if (d.hold.length) d.hold = []; return; }      // 来到一半存的档：留着的那几格还给地里
    if ((calm -= dt) > 0) return;
    calm = 0.5;
    if (s.open || s.clock > TILL || !K.today(s)) return;
    reserve(s);
    if (!d.hold.length || s.clock < (me ? FROM : LATE)) return;
    come(s);
    if (s.clock >= LATE) settle(s);
  };

  // ---------- 帮一把 ----------

  /** 正等着人搭手的。 */
  K.stuck = () => K.list.filter((g) => g.st === 'stuck');
  const near = (p) => K.stuck().find((g) => p.floor !== 2 && G.dist(g.a.x, g.a.y, p.x, p.y) <= HAIL);
  function help(g) {
    if (!g || g.st !== 'stuck') return false;
    const p = G.player;
    g.st = 'heave'; g.t = 0;
    G.Actor.stop(p); G.Actor.face(p, g.a.x, g.a.y);
    p.act = { type: 'grab', t: 0, dur: HEAVE };
    emit('pick:help', { who: g.who, x: g.a.x, y: g.a.y });
    return true;
  }
  /** 走过去，帮他拔出来。 */
  K.go = (s, g) => (near(G.player) === g ? help(g) : G.Sim.walk(g.a.x, g.a.y + 12, () => help(g), HAIL - 8, true) !== 'none');

  const mod = {
    near: (p) => { const g = near(p); return g ? { kind: 'pick', label: '帮一把', target: { who: g.who } } : null; },
    act: () => help(near(G.player)),
    pick(x, y) {
      const g = K.list.find((q) => q.st !== 'bye' && q.age > 0 && G.Actor.hit(q.a, x, y));
      if (!g) return false;
      if (g.st === 'stuck') K.go(G.state, g); else emit('pick:chat', { who: g.who, x: g.a.x, y: g.a.y });
      return true;
    },
  };
  /** 开局、换了一天：在路上的不带过来。要排在地里那一份前头：人站在菜上，点的是人。 */
  K.init = () => { K.list = []; mine = []; calm = 0; if (!G.Sim.extras.includes(mod)) G.Sim.extras.unshift(mod); };
})(globalThis.G = globalThis.G || {});
