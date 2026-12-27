// 大主顾：摊位名气 7 级起，赶完集隔一天来一位，一口气要一样菜十几份。头天傍晚差小厮跑来说一声（睡得早没赶上的，第二天一早再跑一趟）；第二天他带着挑食盒的脚夫，在摊前等到天黑。
// 有几份给几份，照说好的价，不还价；备得齐多给一成，备不齐也不罚。晚到的：没下到以前谁也不来，见 places/bazaar.js 里垫的几个空的。不依赖 DOM。
// state.bazaar.big = { day 哪天来, who 第几位, item 要哪道, n 几份, price 一份多少, got 拿到几份, paid 付过多少, said 小厮说过没有 }，没有是 null。
(function (G) {
  'use strict';

  const TILE = G.TILE, Z = G.Bazaar, B = (G.Patron = { men: [], boy: null });
  B.LV = 7;                                // 名气几级起
  B.FROM = 9; B.TO = 21.5;                 // 在摊前等的钟点
  const WORD = 17;                         // 头天几点差人来
  const LOT = [12, 20], DEAR = 8;          // 要几份；从备得出的里头最贵的几道里挑
  const FULL = 0.1;                        // 备得齐多给几成
  const SIGHT = 13, REACH = 27;            // 离她这么多格才看不见人是怎么冒出来的；跑到这么近（像素）就开口
  const RUSH = 1.8, TIRED = 14, SAY = 2.8; // 小厮跑多快；追不上她，隔着多少秒也喊了；说完站多久

  // 轮着来的几位。why 是为什么要这么多；ask 他等着的时候说的，some 没给齐，yes 齐了，no 空着手回去；look 见 art/oldstall.js
  B.WHO = [
    { name: '沈员外', why: '老太太做寿', ask: '家里摆寿酒，老太太点名要你家的。', some: '剩下的不急，我就在这儿晒太阳。', yes: '老太太该多吃一碗了！', no: '不打紧，老太太说了，好饭不怕晚。' },
    { name: '船队的龙把头', why: '弟兄们要出远门', ask: '船后半夜走，弟兄们想带着上路。', some: '有一份算一份，船上抢着吃才香。', yes: '痛快！这一路不啃干粮了。', no: '没事，海上有鱼。就是没你做得好吃。' },
    { name: '喜铺的花婆婆', why: '村口有人成亲', ask: '新娘子说了，席上得有这一道。', some: '先端头两桌，后头的我再等等。', yes: '这席面，说出去都有脸！', no: '那就多放两挂鞭炮，一样热闹。' },
    { name: '镖局的高镖头', why: '押镖回来，摆庆功酒', ask: '人一个没少，回来就嚷着要吃这个。', some: '够大伙儿先抢一轮的。', yes: '下趟镖，绕路也走你这儿。', no: '人平安就好，酒管够就行。' },
    { name: '府学的梅山长', why: '一院子学生放了榜', ask: '考上的、没考上的，都得吃饱。', some: '先紧着没考上的吃。', yes: '有劳有劳，今晚的书可以不背了。', no: '无妨。我回去煮面，他们会背得更快。' },
  ];
  B.who = (o) => B.WHO[o.who % B.WHO.length];
  /** 还差几份没给。 */
  B.left = (s) => (s.bazaar.big ? s.bazaar.big.n - s.bazaar.big.got : 0);
  /** 备得齐，多给多少。 */
  B.extra = (o) => Math.round(o.n * o.price * FULL);
  /** 他这会儿在不在摊前等着。 */
  B.here = (s) => { const o = s.bazaar.big; return !!o && o.day === s.day && s.clock >= B.FROM && s.clock < B.TO; };

  // ---------- 要什么 ----------

  /** 凑得出几份：台上的，加上料还做得出的；配菜算上货郎那儿的、地里熟着的。 */
  B.can = (s, id) => (s.dishes[id] || 0) + Math.min(...Object.entries(G.RECIPES[id].needs)
    .map(([it, k]) => Math.floor(((s.inv[it] || 0) + (G.FISH[it] ? 0 : G.Building.shopLeft(s, it) + G.Farm.crop(s, it))) / k)));
  /** 他肯要的：厨师会做、那天做得了的，厨师一道不会就挑她会的；大锅菜、应景的、外镇的、稀罕鱼做的、那两天鱼宴要用的不算。 */
  function menu(s, day) {
    const feast = s.feast.day === day || s.feast.day === day + 1 ? G.Feast.dishes(s.feast.theme) : [];
    const all = G.RECIPE_ORDER.filter((id) => { const r = G.RECIPES[id]; return G.Cooking.unlocked(s, id) && G.serves(id) === 1 && !r.season && !r.fest && !r.term && !r.town && !feast.includes(id); });
    const easy = all.filter((id) => G.Craft.taught(s, id));
    return easy.length ? easy : all;
  }
  /** 写一张单子，第 day 天来取：挑得出十几份的里头最贵的几道，按日子挑一道；都不够，就要最凑得出的那道。 */
  B.write = (s, day = s.day + 1) => {
    const dice = G.dice((day - 1) * 733 + 11), ids = menu(s, day), worth = (id) => G.basePrice(s, id), ok = ids.filter((id) => B.can(s, id) >= LOT[0]).sort((a, b) => worth(b) - worth(a)).slice(0, DEAR);
    const item = ok.length ? ok[Math.floor(dice() * ok.length)] : ids.sort((a, b) => B.can(s, b) - B.can(s, a))[0];
    if (!item) return null;
    const n = G.clamp(LOT[0] + Math.floor(dice() * (LOT[1] - LOT[0] + 1)), LOT[0], Math.max(LOT[0], B.can(s, item)));
    return { day, who: Math.floor(day / Z.RULES.every) % B.WHO.length, item, n, price: Math.round(worth(item) * (1 + G.priceBonus(s) + G.Craft.markup(s, item))), got: 0, paid: 0, said: 0 };
  };
  /** 这会儿该写哪天的单子：傍晚写明天的，早上他来以前补今天的；赶完集的第二天才有，不该写是 0。 */
  const due = (s) => { const day = s.clock >= WORD ? s.day + 1 : s.clock < B.FROM ? s.day : 0; return Z.fame(s) >= B.LV && day % Z.RULES.every === 2 ? day : 0; };

  // ---------- 交货 ----------

  /** 手上有几份给几份；齐了多给一成，他就走。{ n 几份, coins 付了多少, full 齐了没有, who }；没东西给、他不在，返回 null。 */
  B.hand = (s) => {
    const o = s.bazaar.big, n = B.here(s) ? Math.min(B.left(s), Z.stock(s, o.item)) : 0;
    if (!n) return null;
    const full = n === B.left(s), extra = full ? B.extra(o) : 0, coins = n * o.price + extra;
    o.got += n; o.paid += coins;
    if (full) s.bazaar.big = null;
    Z.hand(s, o.item, n, coins, full);
    if (full) { off(1.6); G.bus.emit('patron:done', { order: o, coins }); }
    return { n, coins, extra, full, order: o };
  };
  /** 说定了、还没给他的那几份：坐着的客人吃得，外头围来的人拿不走。 */
  Z.owed = (s, id) => (s.bazaar.big && s.bazaar.big.item === id ? B.left(s) : 0);
  /** 还得替他做几份；给这几份留着的料：{ 料: 几份 }。 */
  const short = (s) => { const o = s.bazaar.big; return o ? Math.max(0, B.left(s) - (s.dishes[o.item] || 0) - G.Cooking.making(s, o.item)) : 0; };
  Z.reserve = (s) => { const n = short(s); return n ? Object.fromEntries(Object.entries(G.RECIPES[s.bazaar.big.item].needs).map(([it, k]) => [it, k * n])) : {}; };
  /** 厨师接着替他备哪道，排在坐着的客人后头；不用做、灶眼要给店里留着，是空串。spare 见 village/residents.js 的 R.chefCook。 */
  Z.asked = (s, spare) => {
    const inside = G.customers.some((c) => c.state !== 'leave' && c.state !== 'eat');
    if (!short(s) || G.Cooking.pending(s) >= Math.max(1, G.stoveDef(s).slots - (inside ? 1 : 0))) return '';
    const { item } = s.bazaar.big;
    return G.Craft.taught(s, item) && spare(item) > 0 ? item : '';
  };

  // ---------- 人 ----------

  const at = (t) => t * TILE + 8, tile = (v) => Math.floor(v / TILE), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const mine = G.Map.MARTS.mine, SPOT = [[mine.x + 3, mine.y + 2], [mine.x + 4, mine.y + 3]];      // 他站摊子右边，脚夫在他身后
  let map = null, bye = 0;

  /** 他和脚夫来了：早上从牌坊那头走来；读档、她刚回村，本来就在。 */
  function come(s) {
    const walk = s.clock < B.FROM + 0.1, g = map.gateway;
    B.men = SPOT.map(([x, y], i) => {
      const a = G.Actor.create('resident', at(walk ? g.x + i : x), at(walk ? g.y : y));
      if (walk) G.Actor.goTo(a, map, x, y, { avoidWater: true });
      return { a, i, full: false };
    });
    bye = 0;
  }
  /** 过一会儿就走；食盒装满了没有。 */
  function off(wait) { bye = wait; for (const m of B.men) m.full = true; }
  function leave() { for (const m of B.men) { m.gone = true; m.a.boost = 1.1; if (!G.Actor.goTo(m.a, map, map.gateway.x + m.i, map.gateway.y, { avoidWater: true })) m.a.path = null; } }
  function stand(dt, s) {
    if (B.here(s) && !B.men.length) come(s);
    if (bye > 0 && (bye -= dt) <= 0) leave();
    B.men = B.men.filter(({ a, gone }) => { const st = G.Actor.update(a, map, dt); if (st !== 'moving' && !gone && a.still > 0.1) a.dir = 'down'; return !gone || st === 'moving'; });
  }

  /** 小厮从哪儿跑来：路上离她够远的几处里，最近的那处。 */
  function door(p) {
    const list = [[56, 24], [37, 22], [48, 22], [72, 22], [14, 18], [30, 22]].map(([x, y]) => ({ x: at(x), y: at(y) })).filter((q) => far(q, p) >= SIGHT * TILE && G.Map.walkable(map, tile(q.x), tile(q.y)));
    return list.sort((a, b) => far(a, p) - far(b, p))[0];
  }
  function runner(dt, s, me) {
    const o = s.bazaar.big, p = G.player, out = me && !G.Home.inside && p.floor !== 2 && !G.Tale.night;
    if (!B.boy) {
      if (!o || o.said || !out) return;
      if (B.here(s)) { o.said = 1; G.bus.emit('patron:word', { order: o, late: true }); return; }      // 一直没碰上她：人已经在摊前了
      const from = door(p);
      if (!from) return;
      B.boy = { a: G.Actor.create('customer', from.x, from.y), from, t: 0, think: 0, st: 'come' };
      B.boy.a.boost = RUSH;
    }
    const b = B.boy, st = G.Actor.update(b.a, map, dt);
    b.t += dt;
    if (b.st === 'come') {
      if (!out || !o) { B.boy = null; return; }                      // 她又出门了，回来再说
      if (far(b.a, p) <= REACH || b.t > TIRED) {
        G.Actor.stop(b.a); G.Actor.face(b.a, p.x, p.y);
        b.st = 'say'; b.t = 0; o.said = 1;
        G.bus.emit('patron:word', { order: o, x: b.a.x, y: b.a.y });
      } else if ((b.think -= dt) <= 0 || st !== 'moving') { b.think = 0.4; G.Actor.goTo(b.a, map, tile(p.x), tile(p.y), { avoidWater: true }); }
    } else if (b.st === 'say') {
      if (b.t > SAY) { b.st = 'back'; if (!G.Actor.goTo(b.a, map, tile(b.from.x), tile(b.from.y), { avoidWater: true })) B.boy = null; }
    } else if (st !== 'moving' || far(b.a, p) > (SIGHT + 2) * TILE) B.boy = null;
  }

  /** 每帧。me 是她在村里；fresh 是新的一天、刚读完档。 */
  Z.serve = (dt, s, me, fresh) => {
    map = Z.map;
    if (fresh || !map) { B.men = []; B.boy = null; bye = 0; return; }
    const o = s.bazaar.big;
    if (o && (o.day < s.day || (o.day === s.day && s.clock >= B.TO))) {
      s.bazaar.big = null;
      if (o.day === s.day) { bye = 1.5; G.bus.emit('patron:gone', { order: o }); }
    }
    const day = s.bazaar.big ? 0 : due(s);
    if (day) s.bazaar.big = B.write(s, day);
    stand(dt, s);
    runner(dt, s, me);
  };
})(globalThis.G = globalThis.G || {});
