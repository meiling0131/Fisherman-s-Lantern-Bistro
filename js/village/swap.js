// 田头换东西：歇着的钟点，街坊走到自家地的田头，拿他那一行的东西换地里的菜。不依赖 DOM。
// state.farm.swap = { who 谁, want 要什么, n 要几份, give 拿什么换, m 换几份, day 哪天提的 }：没换成就留着，他下一趟还为这个来，过两天才另说一桩；swaps 一共换成几回。
// state.daily.farm.swap = 今天来过几趟了。人走到哪了是运行时的，不进存档。话在 story/farmlore.js，画在 view/farm.js，提示和大按钮在 ui/farm.js。
(function (G) {
  'use strict';

  const TILE = G.TILE, F = G.Farm, center = (t) => t * TILE + 8;
  const W = (G.Swap = { guest: null });            // guest 来了的那位：{ who, name, look, a, st come 走过来 | wait 等着 | bye 走了, t, fade, trip 今天第几趟 }
  const emit = (evt, e) => G.bus.emit(evt, e);

  /** 谁会来，拿得出什么：都是货郎那儿不常有的，跟他那一行有关。 */
  W.GOODS = {
    qin: ['mushroom', 'bamboo', 'cress', 'butter'],           // 放羊的山上捡的，羊奶打的
    laohe: ['crab', 'squid', 'lobster', 'clam', 'sardine'],   // 新编的鱼笼，自己先试一晚
    sanniang: ['flour', 'vinegar', 'spice', 'egg'],           // 面摊上使的
    lu: ['mushroom', 'toon', 'pear', 'plum'],                 // 木头上长的
    yunjie: ['tofu', 'duck', 'sugar', 'persimmon'],           // 买多了，不会做
    ajin: ['osmanthus', 'mugwort', 'leaf'],                   // 熏布、染布剩的
    tao: ['pepper', 'cumin', 'wine', 'berry'],                // 走一路带回来的
  };
  const WHO = Object.keys(W.GOODS);
  const TRIPS = [[6.4, 8.9], [9.1, 10.8], [14.2, 15.5], [15.6, 16.8]];      // 一天几趟：几点来，几点走。都在歇着的钟点里
  const SOON = 14;                                 // 几个钟头里能熟的，现种也赶得上
  const STAY = 2;                                  // 一桩没换成，留几天
  const FAIR = 1.3;                                // 他拿来的比菜值钱几成
  const EVERY = 10;                                // 换成这么多回，给一支签
  const POST = { x: F.AT.x + 2, y: F.AT.y + F.AT.h };         // 站在田头哪一格
  const HAIL = 28;                                 // 离多近说得上话（像素）
  const FADE = 0.6, GONE = 2.2;                    // 多久现出来；转身走了多久看不见（秒）

  /** 一份值多少：鱼按船上收的价，别的按货郎的价。 */
  W.value = (id) => (G.ITEMS[id].kind === 'fish' ? G.Boat.worth(id) : G.worth(id));
  /** 眼下做得上的菜里，用不用得着这样料。 */
  const useful = (s, id) => G.RECIPE_ORDER.some((r) => G.RECIPES[r].needs[id] && G.Cooking.learnt(s, r) && G.Cooking.timely(s, r));
  /** 今天有别的事、来不了的：新鲜事里的那几位；赶集日老何在集上摆摊。 */
  function away(s) {
    const e = G.Days.today(s);
    return (e ? [e.who].concat(e.with || []) : []).concat(G.Bazaar.market(s) ? 'laohe' : []);
  }
  /** 手上有的、地里正长着的、赶一赶就熟的；一样都没有就都算。 */
  function handy(s, items) {
    const ok = items.filter((id) => s.inv[id] > 1 || F.ORDER.some((k) => F.CROPS[k].item === id && (F.CROPS[k].grow <= SOON || s.farm.bed.some((b) => b && b.id === k))));
    return ok.length ? ok : items;
  }
  /** 新的一桩：要的是她收过、正当季的；拿来的是她眼下用得着、手上最少的。 */
  function think(s) {
    const k = s.farm.swaps + s.day, off = away(s), who = WHO.filter((id) => !off.includes(id)), at = who[k % who.length], goods = W.GOODS[at];
    const fits = goods.filter((id) => useful(s, id)), give = (fits.length ? fits : goods).slice().sort((a, b) => (s.inv[a] || 0) - (s.inv[b] || 0))[0];
    const crops = handy(s, F.grown(s).filter((id) => id !== give)), want = crops[Math.floor(G.hash2(k, 31) * crops.length)];
    if (!want) return null;
    const n = G.clamp(Math.floor((18 + 5.5 * F.beds(s)) / G.worth(want)), 2, 10);
    return { who: at, want, n, give, m: G.clamp(Math.ceil((n * G.worth(want) * FAIR) / W.value(give)), 1, 9), day: s.day };
  }
  /** 眼下这一桩：上回没换成、还没过期的接着来。没收过菜是 null。 */
  W.offer = (s) => { const o = s.farm.swap; return o && s.day - o.day < STAY && !away(s).includes(o.who) ? o : think(s); };
  /** 他这会儿说哪一句：头一轮头一句，下一轮第二句。 */
  const line = (s, what) => G.FarmLore.SWAP[s.farm.swap.who][what][Math.floor(s.farm.swaps / WHO.length) % 2];

  // ---------- 来，等，走 ----------

  /** 这会儿该是第几趟；不该有人来是 -1。 */
  const trip = (s) => (s.open ? -1 : TRIPS.findIndex(([from, to], i) => i >= s.daily.farm.swap && s.clock >= from && s.clock < to));
  function come(s, i) {
    const o = W.offer(s);
    if (!o) return;
    s.farm.swap = o;
    const to = G.Map.nearestWalkable(G.map, POST.x, POST.y, 3), from = to && G.Map.nearestWalkable(G.map, to.x - 9, to.y + 1, 4);
    if (!from) return;
    const c = G.DayLore.CAST[o.who], a = G.Actor.create('day', center(from.x), center(from.y));
    W.guest = { who: o.who, name: c.name, look: c.look, a, st: 'come', t: 0, fade: 0, trip: i, from };
    G.Actor.goTo(a, G.map, to.x, to.y);
  }
  function leave(s) {
    const g = W.guest;
    s.daily.farm.swap = g.trip + 1;
    g.st = 'bye'; g.t = 0;
    G.Actor.goTo(g.a, G.map, g.from.x, g.from.y);
  }
  /** 每帧。人在外镇的时候不走这儿：不在家，就不催。 */
  W.update = (dt, s) => {
    const g = W.guest;
    if (!g) { const i = F.open(s) ? trip(s) : -1; if (i >= 0) come(s, i); return; }
    g.t += dt;
    G.Actor.update(g.a, G.map, dt);
    if (g.st === 'bye') { g.fade = G.clamp((GONE - g.t) / FADE, 0, 1); if (g.t > GONE) W.guest = null; return; }
    g.fade = Math.min(1, g.t / FADE);
    if (trip(s) !== g.trip) { leave(s); return; }
    if (g.st === 'come') { if (!g.a.moving) { g.st = 'wait'; emit('swap:come', told(s)); } } else if (near()) G.Actor.face(g.a, G.player.x, G.player.y);
  };
  const near = () => !!W.guest && W.guest.st !== 'bye' && G.dist(W.guest.a.x, W.guest.a.y, G.player.x, G.player.y) <= HAIL;
  /** 报给界面的：这一桩、他站在哪、还差几份。 */
  const told = (s) => { const { a, name } = W.guest, o = s.farm.swap; return Object.assign({ name, x: a.x, y: a.y, lack: W.lack(s) }, o); };

  // ---------- 换 ----------

  /** 还差几份。 */
  W.lack = (s) => { const o = s.farm.swap; return o ? Math.max(0, o.n - (s.inv[o.want] || 0)) : 0; };
  /** 够就换，不够说一声差几份。换成了返回真。 */
  W.deal = (s) => {
    const g = W.guest, o = s.farm.swap;
    if (!g || g.st === 'bye' || !o) return false;
    if (W.lack(s)) { emit('swap:ask', Object.assign({ text: line(s, 'ask') }, told(s))); return false; }
    const e = Object.assign({ text: line(s, 'done') }, told(s));
    G.takeItems(s, { [o.want]: o.n });
    G.addItem(s, o.give, o.m, true);               // 换来的鱼不跟鱼篓抢地方
    s.farm.swap = null;
    s.farm.swaps++;
    leave(s);
    emit('swap:done', e);
    if (s.farm.swaps % EVERY === 0) G.Cards.earn(s, 1, `跟街坊换了 ${s.farm.swaps} 回`);
    return true;
  };
  /** 不够的，地里熟着的补不补得上。 */
  W.able = (s) => { const o = s.farm.swap, c = o && Object.values(F.CROPS).find((q) => q.item === o.want); return !!c && F.ripe(s, o.want) * c.n >= W.lack(s); };
  /** 一路办完：不够先去地里收够，再走过去换。 */
  W.fetch = (s) => (W.lack(s) ? F.run({ item: s.farm.swap.want, enough: () => !W.lack(s), then: () => W.go(s) }) : W.go(s) !== 'none');
  /** 走过去找他。 */
  W.go = (s) => { const g = W.guest; return !g ? 'none' : near() ? W.deal(s) : G.Sim.walk(g.a.x, g.a.y + 12, () => W.deal(G.state), HAIL - 4); };

  // ---------- 跟村里接上 ----------

  const mod = {
    near: () => { const o = G.state.farm.swap; return near() && o ? { kind: 'swap', label: '换' + G.ITEMS[o.give].name, target: { sp: o.give } } : null; },
    act: () => W.deal(G.state),
    pick(x, y) { const g = W.guest; if (!g || g.st === 'bye' || !G.Actor.hit(g.a, x, y)) return false; W.go(G.state); return true; },
  };
  /** 存档里的那一桩认不得了，就不要了。 */
  W.clean = (s) => { const o = s.farm.swap; if (o && !(W.GOODS[o.who] && G.ITEMS[o.want] && G.ITEMS[o.give] && o.n > 0 && o.m > 0)) s.farm.swap = null; };
  /** 开局、换了一天：在路上的不带过来。 */
  W.init = () => { W.guest = null; if (!G.Sim.extras.includes(mod)) G.Sim.extras.push(mod); };
})(globalThis.G = globalThis.G || {});
