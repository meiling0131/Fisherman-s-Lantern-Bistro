// 模拟调度：开局、每帧更新、点击分发、一天的结束与开始。不依赖 DOM。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  // paused：界面打开了面板；dayOver：今天已经日结，等着进入第二天；resting：正歇到开门，见 S.rest
  const S = (G.Sim = { paused: false, dayOver: false, resting: null, ctx: null, summary: null });

  const PICK_CRITTER = 12;   // 点中沙滩上小东西的容差（像素）
  const SNAP_FISH = 9;       // 手指落在岸上、但紧挨着水里的鱼时，算点到鱼
  const QUEUE_WINDOW = 0.35; // 冷却只剩这么久时，点击会排队补上
  const CHASE_TIME = 5;      // 跟着一条鱼最多追这么久（秒）
  const REPATH = 0.4;        // 跟着鱼走时多久重新找一次路
  const GATHER_FIRST = 0.15; // 走到树（石头）跟前，抡第一下之前
  const GATHER_TIME = 0.55;  // 之后每一下的间隔
  const NIGHT_HOURS = G.DAY_START;   // 24:00 到早上 6:00
  const SWIFT = 1.2;         // 「快腿」走路快几成
  const GLOW_WALK = 1.5;     // 渔火时刻里玩家和雇员走路快几成
  const SOON_HAUL = 8;       // 料还没用完，笼里要攒到这么多条才值得专门跑一趟
  const GLOW_STOCK = 5;      // 够做的不到这么多份，点亮渔火前提醒一声
  const RUSHED = 0.4;        // 有雇员的时候，客人的耐心掉到几成才喊玩家来帮忙
  const REACH = 26;          // 动作键：离东西的站位（或者边上）这么近就算在跟前（像素）
  const BY_TABLE = 40;       // 动作键：离等菜的客人这么近，算在他桌边
  const FAR_FISH = 64;       // 动作键：出手圈外再远这么多的鱼，走过去抓
  // 得走出店去做的任务：店里有客人、正是饭点的时候，不指这些
  const OUTSIDE = ['river', 'hand3', 'wood12', 'carp2', 'stone10', 'bream', 'tuna', 'ship10'];

  const tileX = (px) => Math.floor(px / TILE);
  const center = (t) => t * TILE + 8;

  // 重排村里的地图。人在镇上时，眼前的地图不动。
  const refresh = () => G.Town.atHome(() => G.Map.refresh(G.map, G.state));
  // 模拟层自己订阅的事件。init 时先摘再挂，重开一局也不会挂两遍。
  const hooks = [
    ['build:start', refresh],     // 搭起脚手架
    ['build:done', (e) => G.Town.atHome(() => { refresh(); G.Residents.sync(G.state); G.Inn.refresh(G.state); if (e.id === 'bazaar') G.Bazaar.init(G.map, G.state); if (e.id === 'bath') G.Bath.fill(G.state); })],   // 新房子、新桌子、码头、新居民、新客房、大集上多出来的人
    ['build:done', (e) => { if (e.id === 'dock' && !G.Town.at) G.Fishing.shoo(); }],      // 船停下来了，那一片水面的鱼让开
    ['boat:come', refresh],       // 货船靠岸、开走
    ['boat:leave', refresh],
    ['crew:cast', refresh],       // 雇人开的渔船出海、回来
    ['crew:back', refresh],
    ['crew:dine', refresh],       // 傍晚又出去送晚饭、回来
    ['crew:dined', refresh],
    ['open:changed', (p) => G.Hours.changed(G.state, p.open)],
    ['customer:arrive', () => G.Hours.came()],
    ['customer:served', (e) => { if (e.customer.home) G.Tale.fed(); else G.Booking.served(G.state, e.customer); }],
    ['customer:left', (e) => G.Booking.gone(G.state, e.customer, e.reason)],
    ['wok:done', (e) => { G.Tale.cooked(e); G.Restaurant.settle(G.state); }],         // 掌勺时面板开着、外面停着，出了锅也马上归给点了它的人
    ['dish:cooked', () => G.Restaurant.settle(G.state)],
    ['glow:on', () => { G.state.tale.lit = true; }],
    ['tale:boat', refresh],       // 他的船靠岸、下来了人、撑走了
    ['tale:seat', refresh],
    ['tale:home', refresh],
    ['side:look', refresh],       // 骆驼来了、走了，长凳上换了人
    ['farm:open', refresh],       // 开了地、又开一垄；石头敲开、大个头拔走了
    ['farm:bed', refresh],
    ['farm:clear', refresh],
    ['farm:big', refresh],
  ];

  let warned = false;        // 菜不够就想点渔火，已经提醒过了

  S.init = (state) => {
    for (const [evt, fn] of hooks) { G.bus.off(evt, fn); G.bus.on(evt, fn); }
    G.state = state;
    G.Tale.init();
    G.Zhou.init();
    G.Side.init();
    G.Town.init();
    G.Sea.init();
    G.map = G.Map.build(state);
    const st = G.map.spots.start;
    const p = (G.player = G.Actor.create('player', center(st.x), center(st.y)));
    p.orders = [];
    p.afterServe = null;
    S.cooking = false;
    p.cooldown = 0;
    p.intent = null;      // { type: 'move' | 'serve' } | { type: 'approach', … } | { type: 'use' | 'gather', obj, stand }
    p.queued = null;      // 冷却中排队的一次出手
    p.act = null;         // 出手动作（给画面用）
    p.steer = null;       // 摇杆推着的方向 { x, y }，长度 0–1；没推是 null
    p.swing = 0;          // 动作键砍树采石，离下一下还有多久
    p.floor = 1;          // 在几楼，见 places/inn.js
    p.hush = null;        // 刚上（下）完楼：原来推着的方向先不算，松一下再走
    p.carry = null;       // 手上端着的菜
    p.carry2 = null;      // 另一只手上的菜（双手端菜）
    p.serve = null;       // 正在上的那一单
    p.second = second;    // 取菜时问一声：还要不要顺手端上另一位的
    warned = false;
    S.ctx = { state, map: G.map, player: p };
    S.paused = false;
    S.dayOver = false;
    S.resting = null;
    S.summary = null;
    G.Glow.reset();
    G.Hours.init();
    G.Booking.init(state);
    G.Home.reset();
    G.Feast.plan(state);
    G.Fishing.init(G.map, state);
    G.Auto.init();
    G.Farm.init();
    G.Restaurant.init(G.map, state);
    G.Hawk.init(state);
    G.Residents.sync(state);
    G.Residents.init(G.map, state);
    G.Events.init(G.map, state);
    G.Inn.init(G.map, state);
    G.Fest.init();
    G.Bazaar.init(G.map, state);
    G.Bath.init(state);
    G.Cats.init(state);
    G.Days.init(state);
    G.Cards.init();
  };

  /**
   * 别的模块往村里添的东西（新鲜事、猫一家）登记在这儿，动作键、点击、箭头就都认得：
   * { near(p) -> { kind, label, target } | null, act(target), pick(x, y) -> 点中了为真, use(o) -> 走到这样东西跟前、归自己办了为真,
   *   handy(o) -> { label, late } | null 这样东西跟前动作键写什么, guide(s) -> 指路的目标 | null,
   *   sweeps(x, y) -> 手指从这儿划起，是要人跟着手指走 }，用不着的可以不写。
   */
  S.extras = [];
  /** 头一个答得上来的。 */
  const extra = (what, ...arg) => { for (const m of S.extras) { const r = m[what] && m[what](...arg); if (r) return what === 'near' ? Object.assign(r, { mod: m }) : r; } return null; };

  // ---------- 在哪一层 ----------

  /** 老板娘脚下这一层的地图。 */
  const here = () => (G.player.floor === 2 && G.Inn.map ? G.Inn.map : G.Outing.ground());
  const indoors = (a) => {
    const r = G.map.restaurant, x = tileX(a.x), y = tileX(a.y);
    return x >= r.ox - 1 && x <= r.ox + r.w && y >= r.oy - 1 && y <= r.oy + r.h;
  };
  /** 人在哪儿就露出哪一层：out 外头（整栋楼）| one 一楼 | two 二楼。露天小摊没有屋顶，一直是 one。 */
  S.where = () => {
    const p = G.player;
    if (p.floor === 2) return 'two';
    return G.map.restaurant.stage === 'A' || !G.state.settings.roof || indoors(p) ? 'one' : 'out';
  };
  /** 这个人现在看得见吗：在外头看不见店里的，在二楼看不见一楼的。 */
  S.seen = (a) => {
    if (!G.player || !G.map) return true;
    const at = S.where();
    return a.floor === 2 ? at === 'two' : at === 'one' || !indoors(a);
  };
  /** 换到那一层再做 then；已经在那一层就当场做。 */
  function onFloor(floor, then) {
    const p = G.player;
    if ((p.floor === 2) === (floor === 2)) return then();
    const t = G.Inn.steps(floor);
    if (!G.Actor.goTo(p, here(), t.x, t.y)) { toast('过不去', 'warn'); return 'blocked'; }
    p.intent = { type: 'stairs', floor, stand: t, then };
    p.queued = null;
    return 'stairs';
  }

  // ---------- 找落脚点 ----------

  /** 离像素点最近的可走格（同样近时取离玩家近的）。 */
  function nearestWalkableTo(px, py, maxR) {
    const map = here(), p = G.player;
    const tx = G.clamp(tileX(px), 0, map.w - 1), ty = G.clamp(tileX(py), 0, map.h - 1);
    if (G.Map.walkable(map, tx, ty)) return { x: tx, y: ty };
    let best = null, bestScore = Infinity, foundAt = -1;
    for (let r = 1; r <= maxR; r++) {
      if (foundAt >= 0 && r > foundAt + 1) break;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = tx + dx, y = ty + dy;
          if (!G.Map.walkable(map, x, y)) continue;
          const score = G.dist(px, py, center(x), center(y)) + 0.01 * G.dist(p.x, p.y, center(x), center(y));
          if (score < bestScore) { bestScore = score; best = { x, y }; }
          if (foundAt < 0) foundAt = r;
        }
      }
    }
    return best;
  }

  /** 路是不是绕得太远（比如要从桥上绕到河对岸）。 */
  function detour(path, from, to) {
    const straight = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    return path.length > straight * 2 + 6;
  }

  /** 找一个站上去就够得着 (x,y) 的格子；找不到返回 null。 */
  function findStand(x, y, range) {
    const map = here(), p = G.player;
    const from = G.Actor.tileOf(p);
    const r = Math.ceil(range / TILE) + 1;
    const tx = tileX(x), ty = tileX(y);
    const cands = [];
    for (let cy = ty - r; cy <= ty + r; cy++) {
      for (let cx = tx - r; cx <= tx + r; cx++) {
        if (!G.Map.walkable(map, cx, cy)) continue;
        if (G.dist(x, y, center(cx), center(cy)) > range) continue;
        const wet = G.Map.isShallow(map, cx, cy) ? 6 : 0;      // 能不下水就不下水
        cands.push({ x: cx, y: cy, score: G.dist(p.x, p.y, center(cx), center(cy)) + wet });
      }
    }
    cands.sort((a, b) => a.score - b.score);
    for (const c of cands.slice(0, 10)) {
      const path = G.Path.find(map, from.x, from.y, c.x, c.y);
      if (path && !detour(path, from, c)) return c;
    }
    return null;
  }

  // ---------- 玩家意图 ----------

  /** 地上冒个小圈：要走到这儿。二楼画得高一截。 */
  const mark = (t) => G.bus.emit('tap:move', { x: center(t.x), y: center(t.y) - (G.player.floor === 2 ? G.Inn.LIFT : 0) });

  function moveTo(x, y, marker) {
    if (marker && G.Outing.moor({ x: tileX(x), y: tileX(y), w: 1, h: 1, stands: [{ x: tileX(x), y: tileX(y) }] }, () => moveTo(x, y, marker))) return 'move';
    const map = here(), p = G.player;
    const t = nearestWalkableTo(x, y, 8);
    if (!t || !G.Actor.goTo(p, map, t.x, t.y)) {
      if (marker) G.bus.emit('toast', { text: '过不去', kind: 'warn' });
      return 'blocked';
    }
    p.intent = { type: 'move' };
    p.queued = null;
    if (marker) mark(t);
    return 'move';
  }
  /** 人在客栈二楼就先走楼梯下来，再做 then；本来就在楼下，当场做。 */
  S.down = (then) => onFloor(1, then);
  /** 走到村里的 (x, y)，到了再做 then；near 是离这么近（像素）就算到，quiet 不冒圈。半路推了摇杆、点了别处，就不做了。 */
  S.walk = (x, y, then, near, quiet) => {
    if (G.player.floor === 2) return S.down(() => S.walk(x, y, then, near, quiet));
    const r = moveTo(x, y, !quiet);
    if (r === 'move') Object.assign(G.player.intent, { x, y, then, near: near || 0 });
    return r;
  };

  /**
   * 走到够得着 (x,y) 的地方停下；strike 为真时到了自动出手。
   * 给了 fish 就一路跟着它，鱼游到哪跟到哪。
   */
  function approach(x, y, strike, fish) {
    const map = here(), p = G.player;
    const range = G.tool(G.state).range * TILE;
    let stand = findStand(x, y, range - 2);
    let reachable = true;
    if (!stand) {
      // 够不着：走到离目标最近的地方看看
      reachable = false;
      const from = G.Actor.tileOf(p);
      const near = nearestWalkableTo(x, y, 14);
      const path = near && G.Path.find(map, from.x, from.y, near.x, near.y);
      if (path && !detour(path, from, near)) stand = near;
    }
    if (!stand || !G.Actor.goTo(p, map, stand.x, stand.y)) {
      G.bus.emit('toast', { text: '够不着', kind: 'warn' });
      return 'blocked';
    }
    p.intent = {
      type: 'approach', x, y, range,
      strike: !!strike, reachable,
      fish: reachable ? fish || null : null,
      dest: stand, t: 0, repath: REPATH,
    };
    p.queued = null;
    G.bus.emit('tap:move', { x: center(stand.x), y: center(stand.y) });
    return 'approach';
  }

  /** 跟着鱼走：鱼游出了原来落脚点够得着的范围，就换一个落脚点。 */
  function follow(it, dt, walking) {
    const p = G.player;
    it.repath -= dt;
    const destOk = G.dist(center(it.dest.x), center(it.dest.y), it.x, it.y) <= it.range - 2;
    if (destOk && walking) return true;
    if (it.repath > 0 && walking) return true;
    it.repath = REPATH;
    const stand = findStand(it.x, it.y, it.range - 2);
    if (!stand || !G.Actor.goTo(p, here(), stand.x, stand.y)) return false;
    it.dest = stand;
    return true;
  }

  function strikeAt(x, y) {
    const p = G.player;
    const r = G.Fishing.strike(S.ctx, x, y);
    if (r === 'grab' || r === 'throw') {
      G.Actor.stop(p);
      p.intent = null;
      p.queued = null;
    } else if (r === 'cooldown' && p.cooldown <= QUEUE_WINDOW) {
      p.queued = { x, y };
    }
    return r;
  }

  // ---------- 互动对象与上菜 ----------

  function toast(text, kind) { G.bus.emit('toast', { text, kind: kind || 'info' }); }

  /** 走到客人那一单：先去出餐台取菜，再送到桌边。 */
  function serve(c) {
    const p = G.player;
    if (!G.Restaurant.startServe(p, c)) { toast('过不去', 'warn'); return 'blocked'; }
    p.intent = { type: 'serve' };
    p.queued = null;
    return 'serve';
  }

  S.cancel = () => {
    const p = G.player;
    G.Restaurant.cancelServe(p);
    G.Actor.stop(p);
    p.intent = p.queued = p.afterServe = null;
    p.orders.length = 0;
  };

  /** 「双手端菜」：除了手上这一单，顺手再端谁的。先看排好的单，再看谁最急。 */
  function second() {
    if (!G.has(G.state, 'tray')) return null;
    const p = G.player;
    while (p.orders.length) {
      const c = p.orders.shift();
      if (c.state === 'wait' && c.order && !c.server) return c;
    }
    return G.Restaurant.waiting()[0] || null;
  }

  /** 点了一位客人：菜好了就端过去，还没做就去灶台做。 */
  S.order = (c) => {
    const p = G.player;
    if (S.paused || S.dayOver || G.Home.inside || G.Town.at || c.state !== 'wait' || c.server || p.orders.includes(c)) return 'none';
    if (p.floor === 2) return onFloor(1, () => S.order(c));
    if (!c.order) return c.want || c.hint ? S.cook(c.want, c.hint) : 'none';
    if (!p.serve) return serve(c);
    p.orders.push(c);
    return 'queued';
  };

  /** 照单做菜：走到灶台，到了直接开这道菜的掌勺小窗；只说了个大概（hint）的，打开菜谱自己挑。 */
  S.cook = (id, hint) => (G.Home.inside ? 'none' : S.visit(find('stove'), { id: hint ? '' : id, hint: hint || '' }));

  /** 做好的菜一次都排上，最急的先。返回排了几份。 */
  S.serveAll = () => {
    if (G.Town.at) return 0;
    const list = G.Restaurant.waiting();
    if (list.length && G.player.floor === 2) return onFloor(1, S.serveAll) === 'stairs' ? list.length : 0;
    return list.filter((c) => ['serve', 'queued'].includes(S.order(c))).length;
  };

  function nextOrder(p) {
    while (p.orders.length) {
      const c = p.orders.shift();
      if (c.state === 'wait' && !c.server && serve(c) === 'serve') return;
    }
    const next = p.afterServe;
    p.afterServe = null;
    if (next) use(next.o, next.arg);
  }

  const find = (act) => G.map.objects.find((o) => o.act === act);

  S.visit = (o, arg) => {
    if (S.paused || S.dayOver) return 'none';
    if (G.Home.inside) return G.Home.visit(o);
    if (G.Outing.run) return G.Outing.act();
    if (G.Town.at && !G.map.objects.includes(o)) { toast(atSea() ? '先返航，再去忙这件' : `先${G.Town.by(G.Town.at).go}回村，再去忙这件`); return 'none'; }
    if (o.depleted) { toast('今天采完了，明天再来'); return 'none'; }
    if (!G.player.serve) return use(o, arg);
    if (o.act === 'counter') {
      const c = G.Restaurant.waiting().find(c => !G.player.orders.includes(c));
      if (c) return S.order(c);
    }
    G.player.afterServe = { o, arg };
    toast('送完餐后前往');
    return 'queued';
  };

  const board = () => { G.bus.emit('ui:open', { panel: 'door' }); return 'panel'; };
  /** 开门、收牌：饭点里随她，头一天早上是试菜。别的钟点开不了，翻开门口的牌子，上头写着几点开。 */
  S.toggleOpen = () => {
    if (S.dayOver || S.paused || G.Home.inside) return;
    const s = G.state;
    if (G.Tale.night) return toast('今晚只招待一位客人');
    if (!s.open && !G.Hours.canOpen(s)) return board();
    G.Restaurant.setOpen(s, !s.open);
    if (!s.open) return toast('收了牌，客人先不进门。想开随时再开');
    if (!G.Orders.meals(s)) return toast('开门了，可是没料：抓几条鱼，客人才有得点', 'warn');
    toast(G.Hours.trial(s) ? '试菜：先请三位街坊尝尝' : '开门营业啦', 'good');
  };
  /** 底部的小馆按钮、门口的招牌：翻开牌子看，要开要收在牌子上点。试菜是头一回，直接就开；离得远，先走回招牌。 */
  S.door = () => {
    if (S.dayOver || S.paused || G.Home.inside) return 'none';
    const s = G.state;
    if (s.open || !G.Hours.trial(s) || G.Town.at) return board();
    if (G.Hours.near()) { S.toggleOpen(); return 'door'; }
    toast('回店试菜去');
    return S.visit(find('sign'));
  };

  /** 点亮渔火。料太少时先提醒一次，再点一次照样点亮；自己收了牌的就顺便开门，不是营业的钟点不点。 */
  S.light = () => {
    const s = G.state;
    if (S.dayOver || S.paused || G.Home.inside || G.Town.at || G.Fight.cur || s.glow < 100 || G.Glow.active() || G.Tale.night) return false;
    if (!s.open && !G.Hours.canOpen(s)) {
      const next = G.Hours.next(s);
      toast(G.Hours.off(s, next.key) ? '今晚不开门，留着明天点' : `这会儿没客人，等 ${G.Hours.at(next.at)}开门再点`);
      return false;
    }
    const n = G.Orders.meals(s);
    if (n < GLOW_STOCK && !warned) {
      warned = true;
      toast(n ? `手上只够做 ${n} 份，多备些再点更划算` : '手上没料，先备些再点吧', 'warn');
      return false;
    }
    warned = false;
    G.Restaurant.setOpen(s, true);
    return G.Glow.light(s);
  };

  /** 收一只笼就全收：去走得最近的那只，不为对岸的绕过桥。 */
  S.nearTrap = () => {
    const p = G.player, west = (x, y) => x < G.Map.riverCenter(y), at = G.Actor.tileOf(p);
    const far = (o) => apart(o) + (west(o.x, o.y) === west(at.x, at.y) ? 0 : 30 * TILE);
    return G.map.objects.filter((o) => o.act === 'trap').sort((a, b) => far(a) - far(b))[0];
  };

  /** 走到互动对象旁边，到了再互动。arg 原样带到互动的时候。 */
  function use(o, arg) {
    const p = G.player, floor = o.floor || 1;
    if ((p.floor === 2) !== (floor === 2)) return onFloor(floor, () => use(o, arg));
    if (o.act === 'trap') o = S.nearTrap();
    if (o.act === 'counter') {
      const waiting = G.Restaurant.waiting();
      if (waiting.length) return serve(waiting[0]);
    }
    if (G.Outing.moor(o, () => use(o, arg))) return 'use';      // 人在船上，它在岸上：先靠岸
    const stand = G.Map.standTile(here(), o, p.x, p.y);
    if (!stand || !G.Actor.goTo(p, here(), stand.x, stand.y)) { toast('过不去', 'warn'); return 'blocked'; }
    const gather = o.act === 'tree' || o.act === 'rock';
    p.intent = gather ? { type: 'gather', obj: o, stand, t: GATHER_FIRST } : { type: 'use', obj: o, stand, arg };
    p.queued = null;
    if (p.moving) mark(stand);
    return 'use';
  }

  /** 去楼上第 i 间房（从楼下点的，先上楼）。 */
  S.toRoom = (i) => {
    const o = G.Inn.map && G.Inn.map.objects.find((q) => q.act === 'room' && q.id === i);
    return o ? S.visit(o) : 'none';
  };
  /** 走进这间房：要东西的送到，退了房的把床铺好。 */
  function tend(room) {
    const s = G.state, r = s.inn.rooms[room], got = G.Inn.give(s, room);
    if (got && !got.ok) toast('客人想吃口热的，出餐台上还没有现成的菜', 'warn');
    else if (got || G.Inn.tidy(s, room)) G.player.act = { type: 'grab', t: 0, dur: 0.3 };
    else if (r) toast(r.st === 'in' ? '客人住得挺好，别吵着了' : '房间收拾好了，等客人来');
  }

  const FULL_BAG = '鱼篓满了，先去做几道菜';
  /** 人在海上（不算家里那一遍）：动作键、点击、指路都归 places/sea.js。 */
  const atSea = () => G.Town.at === 'sea' && !G.Town.muted;
  /** 这会儿动作键、点击、指路归谁管：海上归 places/sea.js，正滑着坡归 places/outing.js，平常是 null。 */
  const helm = () => (atSea() ? G.Sea : G.Outing.run && !G.Town.muted ? G.Outing : null);
  /** 有船，也下过水了。 */
  const afloat = (s) => s.buildings.dock > 0 && G.Side.past(s, 'sea2');
  /** 这块地上的机器箱子里有几件；不是机器是 0。 */
  const holds = (id) => (G.Auto.IDS.includes(id) ? G.Auto.count(G.state, id) : 0);
  function interact(o, arg) {
    const s = G.state, p = G.player;
    G.Actor.face(p, (o.x + o.w / 2) * TILE, (o.y + o.h / 2) * TILE);
    switch (o.act) {
      case 'stove':
        if (arg && arg.id && G.Cooking.wokMax(s, arg.id)) G.bus.emit('ui:open', { panel: 'wok', id: arg.id });
        else G.bus.emit('ui:open', { panel: 'cook', hint: arg ? arg.hint : '' });
        break;
      case 'counter': if (!extra('use', o)) G.bus.emit('ui:open', { panel: 'bag' }); break;
      case 'home': G.Home.enter(); break;
      case 'sign': S.door(); break;
      case 'shop': G.bus.emit('ui:open', { panel: 'shop' }); break;
      case 'fair': G.bus.emit('ui:open', { panel: 'fair' }); break;
      case 'trap':
        if (!G.Trap.haul(s)) toast(G.Trap.count(s) ? FULL_BAG : '笼里还没进鱼，过一会儿再来', 'warn');
        break;
      case 'boat':
        if (o.kind === 'dock' && G.Town.ferry(s)) G.bus.emit('ui:open', { panel: 'station', by: 'boat' });      // 渡口的牌子：有坐船去的地方，就管出门
        else if (G.Boat.here(s)) G.bus.emit('ui:open', { panel: 'boat' });
        else toast(G.Boat.next(s));
        break;
      case 'skiff': G.Tale.meet(s); break;
      case 'feast': G.bus.emit('ui:open', { panel: 'plan' }); break;
      case 'stairs': G.Inn.up(p); break;
      case 'down': G.Inn.down(p); break;
      case 'desk': G.bus.emit('ui:open', { panel: 'inn' }); break;
      case 'room': tend(o.id); break;
      case 'station': case 'cart': case 'market': case 'master': case 'folk': case 'camel': case 'branch': case 'race': G.Town.use(o); break;
      case 'chat': G.Side.talk(o); break;
      case 'bazaar': G.Bazaar.use(o); break;
      case 'build':
        if (extra('use', o)) break;
        if (o.id === 'garden' && G.Building.harvestGarden(s) > 0) break;      // 菜熟了就直接收
        if (holds(o.id)) { if (!G.Auto.collect(s, o.id)) toast(FULL_BAG, 'warn'); break; }      // 机器的箱子里有东西，先搬空
        if (o.id === 'dock' && afloat(s)) { G.bus.emit('ui:open', { panel: 'sea' }); break; }      // 船下过水了，点它就是要出海
        if (o.id === 'trawler' && s.buildings.trawler) { G.bus.emit('ui:open', { panel: 'crew' }); break; }      // 雇人开的那条：派差事、翻日记
        G.bus.emit('ui:open', { panel: 'build', id: o.id });
        break;
      default: if (!extra('use', o) && G.Town.at) G.Town.use(o);
    }
  }

  // ---------- 摇杆和动作键 ----------

  /** 摇杆推到哪（长度 0–1，松手是 0）。先前点的地方不去了；手上端着的菜不放下。 */
  S.steer = (dx, dy) => {
    const p = G.player, still = Math.hypot(dx, dy) < 0.01;
    if (!p) return;
    if (S.resting) {                                   // 歇着：推一下就起来；一开始就按着的，先松开再算
      if (still) S.resting.held = false;
      if (still || S.resting.held) return;
      S.wake();
    }
    if (still || S.paused || S.dayOver || G.Fight.cur) { p.steer = p.hush = null; return; }
    if (G.Home.inside) G.Home.up();
    p.steer = { x: dx, y: dy };
  };
  /** 手指离开了摇杆（自己松的，或者滑出屏幕、被系统抢走），推着的是 (dx,dy)：船照原来的方向接着走，走路的站住。 */
  S.coast = (dx, dy) => { const h = helm(); if (h && h.coast && !S.paused) h.coast(dx, dy); };
  /** 船自己走着的话收帆停下，返回 true。 */
  S.furl = () => { const h = helm(); return !!(h && h.furl && h.furl()); };

  const NODE = { tree: '砍树', rock: '采石' };
  /** 砍一下、敲一下。返回 G.Building.hitNode 的结果。 */
  function chop(o) {
    const p = G.player;
    G.Actor.face(p, (o.x + 0.5) * TILE, (o.y + 0.5) * TILE);
    const hit = G.Building.hitNode(G.state, G.map, o.act, o.id);
    if (hit) p.act = { type: 'chop', t: 0, dur: 0.3 };
    p.swing = GATHER_TIME;
    return hit;
  }
  /** 离这样东西多远（像素）：说好了站位的看站位，别的看边。 */
  function apart(o) {
    const p = G.player;
    if (o.stands) return Math.min(...o.stands.map((t) => G.dist(p.x, p.y, center(t.x), center(t.y))));
    return 6 + Math.hypot(Math.max(o.x * TILE - p.x, 0, p.x - (o.x + o.w) * TILE), Math.max(o.y * TILE - p.y, 0, p.y - (o.y + o.h) * TILE));
  }
  /** 跟前这样东西现在用不用得上：{ label, arg, late 排后一点 }；用不上返回 null。 */
  function handy(o) {
    const s = G.state;
    switch (o.act) {
      case 'stove': {
        const step = S.next(), cook = step && step.kind === 'cook';
        return { label: cook ? step.label : '灶台', arg: cook ? { id: step.hint ? '' : step.id, hint: step.hint || '' } : undefined };
      }
      case 'home': return { label: '进屋' };
      case 'sign': return G.Tale.night ? null : !s.open && G.Hours.trial(s) ? { label: '试菜' } : { label: '看牌子', late: 6 };
      case 'shop': return { label: '货郎' };
      case 'fair': return { label: o.ready ? G.FESTS[o.id].play : '节庆台', late: G.Fest.played(s) ? 6 : 0 };
      case 'trap': return G.Trap.count(s) ? { label: '收鱼' } : null;
      case 'boat': return o.kind === 'dock' && G.Town.ferry(s) ? { label: '渡口', late: G.Boat.here(s) ? 5 : 0 } : G.Boat.here(s) ? { label: '货船' } : null;
      case 'skiff': return { label: '接他' };
      case 'feast': return { label: '告示牌', late: 4 };
      case 'stairs': return { label: '上楼', late: 6 };
      case 'down': return { label: '下楼', late: 4 };
      case 'desk': return { label: '客栈', late: 6 };
      case 'room': return G.Inn.need(s, o.id) ? { label: G.Inn.need(s, o.id) } : null;
      case 'tree': case 'rock': return o.depleted ? null : { label: NODE[o.act], late: 2 };
      case 'build': { const own = extra('handy', o); if (own) return own; }
        return o.id === 'garden' && s.garden.ripe ? { label: '收菜' } : holds(o.id) ? { label: '收' + (G.buildingDef(o.id).thing || '鱼') } : o.id === 'dock' && afloat(s) ? { label: '出海' } : { label: G.buildingName(o.id), late: 6 };
      case 'station': case 'cart': case 'market': case 'master': case 'folk': case 'camel': case 'branch': case 'race': return G.Town.handy(o);
      case 'chat': return G.Side.handy(o);
      case 'bazaar': return G.Bazaar.handy(o);
      default: return extra('handy', o) || (G.Town.at ? G.Town.handy(o) : null);
    }
  }

  /** 脚下这一层，跟前用得上的东西里最近的一样。 */
  function beside() {
    let best = G.Town.at ? G.Outing.near() : null, bestD = REACH;
    for (const o of (G.player.floor === 2 ? here() : G.map).objects) {
      if (!o.act) continue;
      const d = apart(o);
      if (d > REACH) continue;
      const use = handy(o);
      if (use && d + (use.late || 0) < bestD) { bestD = d + (use.late || 0); best = { kind: NODE[o.act] ? o.act : 'thing', label: use.label, target: o, arg: use.arg, late: use.late || 0 }; }
    }
    return best;
  }

  /**
   * 动作键现在做什么：{ kind, label, target, arg }；四周没事返回 null。
   * 先后：馋猫、等上菜的客人、圈里的鱼、跟前的东西、稍远一点的鱼。
   */
  S.near = () => {
    const s = G.state, p = G.player;
    if (!p || G.Town.muted || S.paused || S.dayOver || S.resting || G.Fight.cur) return null;
    if (helm()) return helm().near();
    if (G.Home.inside) return G.Home.near();
    if (p.floor === 2) return beside() || extra('near', p);
    return (!G.Town.at && people(p)) || (p.serve ? null : (!G.Town.at && extra('near', p)) || around(s, p));
  };
  /** 跟前的馋猫、等着上菜的客人。 */
  function people(p) {
    const cat = G.Events.cat;
    if (cat && G.Events.catWild() && G.dist(p.x, p.y, cat.actor.x, cat.actor.y) < BY_TABLE) return { kind: 'cat', label: '赶猫', target: cat };
    const far = (c) => Math.min(G.dist(p.x, p.y, c.actor.x, c.actor.y), ...G.map.restaurant.pickup.map((t) => G.dist(p.x, p.y, center(t.x), center(t.y)) + BY_TABLE - REACH));
    const c = G.Restaurant.waiting().filter((q) => !p.orders.includes(q) && far(q) < BY_TABLE).sort((a, b) => far(a) - far(b))[0];
    return c ? { kind: 'serve', label: p.serve ? '再端一份' : '上菜', target: c } : null;
  }
  /** 正站在岸边等稀客：远处平常的鱼不去追，走开了就错过下一波。 */
  const waits = (s) => { const q = !G.Town.at && G.Events.shore.guide(s); return !!q && !!q.hush; };
  /** 圈里的鱼、跟前的东西、稍远一点的鱼。镇上的人和摊子都挨着水，跟前有正事就先办。 */
  function around(s, p) {
    const best = beside();
    if (G.Town.at && best && best.late < 4) return best;
    const tool = G.tool(s), r = tool.range * TILE;
    const ok = (f) => !G.Fishing.hidden(f) && (tool.hand ? f.def.hand > 0 : f.def.tier <= tool.tier);
    const verb = (f) => (G.Fishing.onLand(f) ? '抓' + f.def.name : tool.hand ? '抓鱼' : '叉鱼');
    const f = G.Fishing.nearest(p.x, p.y, r - 2, (q) => q.big && ok(q)) || G.Fishing.nearest(p.x, p.y, r - 2, ok);
    if (f) return { kind: 'fish', label: verb(f), target: f };

    if (best) return best;
    const g = !p.steer && !waits(s) && G.Fishing.nearest(p.x, p.y, r + FAR_FISH, (q) => ok(q) && findStand(q.x, q.y, r - 2));
    return g ? { kind: 'far', label: verb(g), target: g } : null;
  }

  /** 按下动作键。推着摇杆也当场做，不绕路。 */
  S.act = () => {
    const n = S.near(), p = G.player;
    if (!n) return 'none';
    if (helm()) return helm().act();
    const o = n.target;
    if (n.kind === 'cat') return S.touchCat();
    if (n.kind === 'serve') { const r = S.order(o); S.serveAll(); return r; }
    if (n.kind === 'fish') { const at = G.Fishing.aim(p, o); return strikeAt(at.x, at.y); }
    if (n.kind === 'far') { const r = approach(o.x, o.y, true, o); if (p.intent) p.intent.aim = true; return r; }
    if (G.Home.inside) { G.Home.use(o); return 'use'; }
    G.Actor.stop(p);
    p.intent = p.queued = null;
    if (n.mod) { n.mod.act(o); return 'use'; }
    if (n.kind === 'thing') { interact(o, n.arg); return 'use'; }
    if (p.swing > 0) return 'cooldown';
    const hit = chop(o);
    if (hit && !hit.done && !p.steer) p.intent = { type: 'gather', obj: o, stand: G.Actor.tileOf(p), t: GATHER_TIME };      // 按一下就一直砍到倒，走开就停
    return hit ? 'chop' : 'none';
  };

  // ---------- 指路 ----------
  // 指路的目标：{ x, y 世界像素, label 去做什么 }，另外看情况带 obj（地图上的东西）、fish、customer、kind；go() 是光走到还不够，自己有一套走法的。

  const spot = (t, label) => ({ x: center(t.x), y: center(t.y), label });
  const thing = (o, label) => o && { x: (o.x + o.w / 2) * TILE, y: center(o.y), label, obj: o };

  /** 店里现在该做的一步：先端做好的，再照单做。有雇员的，等客人快急了才喊人。没有返回 null。 */
  S.next = () => {
    const s = G.state;
    if (S.dayOver || G.Home.inside || G.Town.at || G.player.serve) return null;
    const mine = (c, job) => c.home || !G.Residents.count(s, job) || c.patience < c.patienceMax * RUSHED;
    const c = G.Restaurant.waiting()[0];
    if (c && mine(c, 'waiter')) return { kind: 'serve', x: c.actor.x, y: c.actor.y, label: '端菜', customer: c };
    const own = G.Residents.count(s, 'chef') > 0 && G.Orders.next(s, (id) => !G.Craft.taught(s, id)), t = own || G.Orders.next(s);      // 厨师还不会的，当场就归自己
    if (!t || (!own && !mine(t.customer, 'chef'))) return null;
    return Object.assign(thing(find('stove'), t.hint ? '做菜' : `做${G.RECIPES[t.id].name}`), { kind: 'cook', id: t.id, hint: t.hint, customer: t.customer });
  };

  /** 店里雇齐了人：老板娘不在也开得了门。 */
  const staffed = (S.staffed = (s) => G.Residents.count(s, 'waiter') > 0 && G.Residents.count(s, 'chef') > 0);
  /** 店里有客人、又没雇齐人：自己走不开，出门的差事先不提。 */
  S.hosting = () => !staffed(G.state) && G.customers.some((c) => c.state !== 'leave');
  /** 马上就要用到自己：有客人在想、在排队，或者他那份正做着。都在吃、都没料了才走得开。 */
  S.needed = () => !staffed(G.state)
    && G.customers.some((c) => (c.state === 'wait' ? c.stage !== 'lack' && (c.order || c.want || c.hint) : c.state !== 'eat' && c.state !== 'leave'));

  /**
   * 箭头指哪儿：店里有事先指店里的；客人在想、在吃，什么都不指；都没有才指任务。
   * 店开着、有得卖，得出门的任务先不提；收了市再说。
   */
  S.guide = () => {
    if (G.Home.inside) return G.Home.guide();
    if (G.Town.at) return G.Town.muted ? null : (helm() || G.Town).guide();      // 家里那一遍里问的：人不在，没有该去的地方
    const s = G.state, step = S.next();
    if (step) return step;
    if (G.Tale.night) return G.Tale.night.stage === 'boat' ? thing(find('skiff'), '接阿舟') : null;
    const minded = G.Residents.count(s, 'waiter') > 0;
    if (S.hosting()) return null;
    const more = extra('guide', s);
    if (more) return more.hush ? null : more;          // hush 是正忙着那件，没有哪一点好指
    const q = G.Quests.now(s);
    if (!q || q.done || G.Quests.building(s)) return null;
    const t = questTarget(q.def.id);
    return t && s.open && !minded && (OUTSIDE.includes(q.def.id) || t.away) && G.Orders.list(s).length ? null : t;
  };

  /** 这个任务该往哪走。 */
  function questTarget(id) {
    const p = G.player, s = G.state;
    if (id === 'river') return spot(G.map.spots.fisherRiver[1], '河边');
    const site = G.Quests.site(s), cost = site && G.Building.nextCost(s, site);
    const plot = (at) => G.map.objects.find((o) => o.act === 'build' && o.id === at);
    if (cost) return material(s, cost) || (G.Building.canUpgrade(s, site).ok && plot(site) ? thing(plot(site), G.buildingName(site)) : null);
    if (id === 'hand3' || id === 'carp2' || id === 'bream' || id === 'tuna') {
      const species = id === 'hand3' ? ['crucian', 'shrimp'] : [id === 'carp2' ? 'carp' : id];
      const f = G.Fishing.nearest(p.x, p.y, Infinity, (q) =>
        species.includes(q.sp) && !G.Fishing.hidden(q) && (id !== 'hand3' || findStand(q.x, q.y, G.tool(s).range * TILE - 2)));
      return f && { x: f.x, y: f.y, fish: f, label: f.def.name };
    }
    if (id === 'cook2' || id === 'serve3') return !s.open && G.Hours.canOpen(s) ? thing(find('sign'), G.Hours.trial(s) ? '试菜' : '开门') : S.restock();
    if (id === 'wood12' || id === 'stone10') return nearestNode(id === 'wood12' ? 'tree' : 'rock');
    const place = { gold: ['feast', '告示牌'], plaques7: ['feast', '告示牌'], sign: ['stove', '灶台'], ship10: ['boat', '渡口'], taste: ['stove', '灶台'], fest: ['fair', '节庆台'] }[id];
    if (place) return thing(find(place[0]), place[1]);
    const stall = { haggle: 'mine', fame: 'mine', toss: 'toss', goose: 'toss', goldfish: 'scoop', crab: 'crab', suit: 'cloth', decor: 'prize', opera: 'stage', sky: 'sky' }[id];
    if (stall) { const o = G.map.objects.find((q) => q.act === 'bazaar' && q.id === stall); return o ? Object.assign(thing(o, G.STALLS[stall].name), { away: true }) : null; }
    if (id === 'gong') return Object.assign(thing(plot('bazaar'), '去赶集'), { away: true });
    if (['till', 'crop', 'dig', 'giant', 'sorts'].includes(id)) return Object.assign((id === 'giant' && G.Farm.giant(s)) || G.Farm.spot(s), { away: true });
    if (['sail', 'lights', 'bottle', 'route', 'haul'].includes(id)) return plot('dock') ? Object.assign(thing(plot('dock'), '去船坞'), { away: true }) : null;
    if (id === 'voyage' || id === 'seamap') return plot('trawler') ? Object.assign(thing(plot('trawler'), '渔船'), { away: true }) : null;
    if (['bath', 'bloom', 'yolk', 'beasts'].includes(id)) { const way = G.Bath.way(s); return way !== undefined ? way : plot('bath') ? Object.assign(thing(plot('bath'), s.bath.name || '温泉馆'), { away: true }) : null; }
    if (id === 'shrimp' && !s.side.box) return dish('spicy_shrimp');
    if (['town', 'branch', 'journal', 'places', 'shrimp', 'visit', 'jar'].includes(id)) return find('station') ? Object.assign(thing(find('station'), '驿站'), { away: true }) : null;
    return id === 'garden' && s.garden.ripe ? thing(plot('garden'), '菜园') : null;
  }
  /** 要亲手做的一道菜：料齐了去灶台；缺鱼虾去河边，缺配菜去货郎那儿买。 */
  function dish(id) {
    const s = G.state, needs = G.RECIPES[id].needs, lack = Object.keys(needs).find((it) => (s.inv[it] || 0) < needs[it]);
    if (!lack) return Object.assign(thing(find('stove'), `做${G.RECIPES[id].name}`), { kind: 'cook', id });
    return G.SHOP[lack] ? thing(find('shop'), `买${G.ITEMS[lack].name}`) : Object.assign(spot(G.map.spots.fisherRiver[1], `抓${G.ITEMS[lack].name}`), { away: true });
  }
  const EASE = 4;                  // 外村调来的木石贵：手里有几倍的钱，才算宽裕
  /** 盖楼还缺木头、石头：连料带工钱都付得起，就近找货郎买（调来的贵，手头宽裕才去）；不然自己去砍、去采。不缺返回 null。 */
  function material(s, cost) {
    const lack = ['wood', 'stone'].filter((m) => s[m] < cost[m]);
    if (!lack.length) return null;
    const B = G.Building, dear = (m) => B.cart(s, m) > 0 || cost[m] - s[m] > B.shopLeft(s, m);
    const bill = lack.reduce((sum, m) => sum + B.shopCost(s, m, cost[m] - s[m]) * (dear(m) ? EASE : 1), cost.coins);
    if (s.coins >= bill) return thing(find('shop'), lack[0] === 'wood' ? '买木头' : '买石头');
    return Object.assign(nearestNode(lack[0] === 'wood' ? 'tree' : 'rock'), { away: true });
  }
  /** 最近的一棵树、一块石头；都采光了去货郎那里买。 */
  const nearestNode = (S.nearest = (act) => {
    const p = G.player, dist = (o) => G.dist(center(o.x), center(o.y), p.x, p.y);
    const node = G.map.objects.filter((o) => o.act === act && !o.depleted).sort((a, b) => dist(a) - dist(b))[0];
    return node ? thing(node, act === 'tree' ? '砍树' : '采石') : thing(find('shop'), '货郎摊');
  });
  /** 眼下的任务是升级小馆、灶台、山路，而且样样都够了：返回升哪座，不然返回空串。空地上的楼有箭头指着，不归这里管。 */
  S.upgrade = () => {
    const s = G.state, q = G.Quests.now(s), id = q && !q.done ? G.Quests.site(s) : '';
    return (['restaurant', 'stove', 'line', 'inn'].includes(id) || (id === 'road' && s.buildings.road > 0)) && G.Building.canUpgrade(s, id).ok ? id : '';
  };
  /** 眼下的任务是雇人，村里又有闲着的居民：返回这一位，不然返回 null。 */
  S.hire = () => {
    const s = G.state, q = G.Quests.now(s);
    return (q && !q.done && (q.def.late || q.def.id) === 'hire' && G.Residents.openings(s).length && s.residents.find((r) => !r.job)) || null;
  };

  /**
   * 该补料了：下一步去哪，格式和 guide() 一样，多一句 say 说还剩多少。用不着时返回 null。
   * 店开着、或者快开门了才看。有人点了的料不算富余。
   * 用完了：笼里有几条先收笼，没有就去抓鱼。快用完了：笼里攒得够多才说，免得人白跑。
   * 还没开门的时候走得开：不够一桌一份，就催着去收、去抓。鱼篓满着什么也收不了，都不提。
   * early：离开门还早也看（闲着没事的时候问的）。
   */
  S.restock = (early) => {
    const s = G.state, next = G.Hours.next(s), soon = early ? next.day === s.day && !G.Hours.off(s, next.key) : G.Hours.due(s);
    if (S.dayOver || G.Home.inside || G.Town.at || G.Tale.night || !(s.open || soon)) return null;
    const n = G.Orders.room(s), few = G.tableCount(s);
    if ((s.open ? n > few / 2 : n >= few) || G.fishCount(s) >= G.fishCap(s)) return null;
    const say = (s.open ? '' : `${G.Hours.at(next.at)}开门，`) + (n ? `料只够做 ${n} 份` : s.open ? '料用完了' : '还没备料');
    // 没接上运输线的笼子、机器，攒了鱼就去收，挑近的
    const p = G.player, least = n && s.open ? SOON_HAUL : 1, boxes = [];
    if (!G.Auto.linked(s, 'trap') && G.Trap.count(s) >= least) boxes.push(thing(S.nearTrap(), '收鱼笼'));
    for (const [id, label] of [['wheel', '收水车'], ['net', '收渔网']]) {
      if (s.buildings[id] && !G.Auto.linked(s, id) && G.Auto.count(s, id) >= least) boxes.push(thing(G.map.objects.find((o) => o.act === 'build' && o.id === id), label));
    }
    const far = (t) => G.dist(t.x, t.y, p.x, p.y);
    if (boxes.length) return Object.assign(boxes.sort((a, b) => far(a) - far(b))[0], { say });
    if ((n && s.open) || nearRiver(G.player) || S.needed()) return null;       // 鱼笼就在店边上；去河里就远了，有客人等着不去
    return Object.assign(spot(G.map.spots.fisherRiver[1], '抓鱼'), { say });
  };

  /** 照着指路的目标去做。 */
  S.navigate = (target) => {
    if (!target || S.paused || S.dayOver) return;
    if (helm()) return G.Fight.cur ? 'none' : helm().navigate(target);
    if (G.player.floor === 2 && !(target.obj && target.obj.floor === 2)) return onFloor(1, () => S.navigate(target));      // 楼下、外头的事，先下楼
    if (target.kind === 'serve') return S.serveAll() ? 'serve' : 'none';
    if (target.kind === 'cook') return S.cook(target.id, target.hint);
    if (target.obj) return S.visit(target.obj);
    if (G.player.serve) return toast('送完餐后再出发吧');
    if (target.go) return target.go();
    if (target.fish) {
      if (!G.fish.includes(target.fish) || target.fish.out) return toast('鱼游远了');
      if (G.tool(G.state).tier < target.fish.def.tier) return toast('请先升级渔具台', 'warn');
      return hunt(target.fish);
    }
    return moveTo(target.x, target.y, true);
  };

  // ---------- 输入 ----------

  /** 点到馋猫：没赶走之前问「赶走还是喂它」，住下以后摸摸头（见 places/cats.js）。 */
  S.touchCat = () => {
    const cat = G.Events.cat;
    if (!cat || G.Town.at || S.paused || S.dayOver) return 'none';
    if (G.Events.catWild()) G.bus.emit('ui:open', { panel: 'cat' });
    else if (cat.state !== 'home') return 'none';
    else if (G.Cats.touch('cat') === 'none') G.bus.emit('cat:pet', { x: cat.actor.x, y: cat.actor.y });
    return 'cat';
  };

  /**
   * 世界里的一次点击（逻辑像素坐标）。
   * 沙滩上的蛤蜊螃蟹：走过去抓。水面：圈内点哪叉哪，圈外走到够得着的地方。其余：走过去。
   */
  S.tap = (x, y, pad) => {
    const p = G.player, map = G.map;
    if (!p || S.paused || S.dayOver || G.Fight.cur) return 'none';
    if (helm()) return helm().tap(x, y);
    if (G.Home.inside) return G.Home.tap(x, y);
    if (p.floor === 2) return upstairs(x, y);
    if (map.rise) y = G.Outing.foot(x, y);
    const met = G.Town.at ? '' : meet(x, y);
    if (met) return met;
    if (!G.Town.at && extra('pick', x, y)) return 'extra';
    const hailed = !G.Town.at && hail(x, y);

    const o = S.pick(x, y, pad);
    const behind = o && over(o, x, y) && G.Fishing.nearest(x, y, PICK_CRITTER, (q) => !G.Fishing.hidden(q));      // 摊子、旗子的上半截挡着水面：手指点的是鱼
    if (behind) return hunt(behind);
    if (!o && onHouse(x, y)) return enter();
    const spent = o && o.depleted && (o.act === 'tree' || o.act === 'rock');     // 树桩、碎石：今天没得采了
    if (o && o.act && !spent && !o.mark) return use(o);
    if (G.Town.at ? G.Town.greet(x, y) : G.Bazaar.greet(x, y)) return 'chat';
    if (o && o.mark && !hailed) return use(o);
    const fog = map.fog;
    if (fog && tileX(x) >= fog.x && tileX(y) <= fog.y) {             // 点到雾里：带到路口的落石跟前
      toast('东山罩着雾，得先把路修通');
      return use(map.objects.find((q) => q.kind === 'slide'));
    }

    const tool = G.tool(G.state);
    const critter = G.Fishing.nearest(x, y, PICK_CRITTER, G.Fishing.onLand);
    if (critter) {
      if (G.Fishing.inRange(p, critter.x, critter.y, tool)) return strikeAt(critter.x, critter.y);
      return approach(critter.x, critter.y, true, critter);
    }

    let wx = x, wy = y;
    let water = G.Map.isWater(map, tileX(x), tileX(y));
    const fish = G.Fishing.nearest(x, y, SNAP_FISH, (q) => !G.Fishing.onLand(q) && !G.Fishing.hidden(q));
    if (fish && (!water || tool.hand)) { wx = fish.x; wy = fish.y; water = true; }
    const { ride } = G.Outing;
    if (water && !(ride && ride.boat && !fish)) {                     // 坐着船、点的地方没有鱼：那是要撑过去
      if (G.Fishing.inRange(p, wx, wy, tool)) return strikeAt(wx, wy);
      return fish ? approach(fish.x, fish.y, tool.hand, fish) : approach(wx, wy, false);
    }

    return moveTo(x, y, true);
  };
  /** 冲着这条鱼去：够得着就出手，够不着先走过去。稀罕的汛里一共没几条：替她瞄好提前量，走到了自己出手。 */
  function hunt(f) {
    const tool = G.tool(G.state), rare = !!(f.run && f.run.slow), at = rare ? G.Fishing.aim(G.player, f) : f;
    if (G.Fishing.inRange(G.player, f.x, f.y, tool)) return strikeAt(at.x, at.y);
    const r = approach(f.x, f.y, rare || tool.hand || G.Fishing.onLand(f), f);
    if (rare && G.player.intent) G.player.intent.aim = true;
    return r;
  }
  /** 点在岸上东西露出水面的那半截上（脚下不是水，点的地方是水）。 */
  const over = (o, x, y) => y < o.y * TILE && G.Map.isWater(G.map, tileX(x), tileX(y)) && !G.Map.isWater(G.map, o.x, o.y);
  /** 点到村里的猫、客人、阿舟；手上端着菜时，也归这里管。没点到返回空串。 */
  function meet(x, y) {
    const p = G.player;
    // 馋猫马上要下手，先顾它；住下的猫不跟客人抢
    const onCat = G.Events.pickCat(x, y) && S.seen(G.Events.cat.actor);
    if (onCat && G.Events.catWild()) return S.touchCat();
    const customer = G.Restaurant.pick(x, y, true);
    if (customer) return S.order(customer);
    if (onCat && S.touchCat() === 'cat') return 'cat';
    if (p.serve) {
      const target = G.Map.pickObject(G.map, x, y);
      if (target) return S.visit(target);
      toast('正在送餐，拖动可中断');
      return 'none';
    }

    if (G.Tale.pick(x, y)) { G.Tale.chat(); return 'chat'; }
    return '';
  }
  /**
   * 点到居民：打个招呼（头顶冒出名字和在做什么）。身边有别人等着的，让人家先答，他不插话。
   * 这一下点击该干什么还干什么，不然站在码头尽头的渔夫会挡路，手快的时候还会误点。
   */
  function hail(x, y) {
    const npc = G.Residents.pick(x, y);
    if (npc) G.bus.emit('resident:tap', { resident: npc.res, x: npc.actor.x, y: npc.actor.y, text: G.Residents.status(G.state, npc.res) });
    return !!npc;
  }

  /** 这一点上点得到的东西。在二楼只有楼上的；在外头，盖着屋顶的小馆是一整栋，点不到里头的。 */
  S.pick = (x, y, pad) => {
    if (G.player.floor === 2) return G.Inn.over(x, y + G.Inn.LIFT) ? G.Map.pickObject(here(), x, y + G.Inn.LIFT, pad) : null;
    const o = G.Map.pickObject(G.map, x, y, pad), r = G.map.restaurant;
    return o && onHouse(x, y) && o.y + o.h <= r.oy + r.h + 1 ? null : o;
  };
  /** 盖着屋顶的小馆有没有点中。 */
  function onHouse(x, y) {
    const r = G.map.restaurant;
    return S.where() === 'out' && x >= (r.ox - 1) * TILE && x < (r.ox + r.w + 1) * TILE && y >= (r.oy - 3) * TILE && y < (r.oy + r.h + 1) * TILE;
  }
  /** 从外头点了小馆：有做好的菜就去端，没有就走进门。 */
  function enter() {
    if (S.serveAll()) return 'serve';
    const r = G.map.restaurant;
    return moveTo(center(r.door[0].x), center(r.oy + r.h - 1), true);
  }
  /** 人在二楼时点了一下。二楼画得高一截；点到楼外头，就是要下楼过去。 */
  function upstairs(x, y) {
    const wy = y + G.Inn.LIFT, o = S.pick(x, y);
    if (extra('pick', x, y)) return 'extra';
    if (!G.Inn.over(x, wy)) return onFloor(1, () => S.tap(x, y));
    return o ? use(o) : moveTo(x, wy, true);
  }

  /** 按住拖动：只走路，不出手。 */
  S.hold = (x, y) => {
    if (!G.player || S.paused || S.dayOver || G.Fight.cur) return 'none';
    if (helm()) return helm().hold(x, y);
    if (G.Home.inside) return G.Home.hold(x, y);
    if (G.player.floor === 2) return moveTo(x, y + G.Inn.LIFT, false);
    if (G.player.serve) S.cancel();
    return moveTo(x, y, false);
  };

  /** 手指从 (x, y) 划起，是要人跟着手指走，不是拖着看别处。 */
  S.sweeps = (x, y) => !G.Town.at && !G.Home.inside && !!extra('sweeps', x, y);

  /** 出手范围圈的半径（像素）；够得着的范围内没有水面、也没有沙滩上的猎物时为 0。 */
  S.ring = () => {
    const p = G.player;
    if (p.floor === 2 || atSea()) return 0;
    const tool = G.tool(G.state);
    const r = tool.range * TILE;
    if (G.Map.nearWater(G.map, p.x, p.y, tool.range)) return r;
    return G.Fishing.nearest(p.x, p.y, r, G.Fishing.onLand) ? r : 0;
  };

  // ---------- 每帧 ----------

  function nearRiver(p) {
    const map = G.map;
    const tx = tileX(p.x), ty = tileX(p.y);
    for (let y = ty - 2; y <= ty + 2; y++) {
      for (let x = tx - 2; x <= tx + 2; x++) {
        if (!G.Map.inBounds(map, x, y)) continue;
        const z = map.zone[y * map.w + x];
        if (z !== G.Z.RIVER_SHALLOW && z !== G.Z.RIVER_DEEP) continue;
        const cx = G.clamp(p.x, x * TILE, (x + 1) * TILE), cy = G.clamp(p.y, y * TILE, (y + 1) * TILE);
        if (G.dist(p.x, p.y, cx, cy) <= 1.5 * TILE) return true;
      }
    }
    return false;
  }

  /** 刚上完楼、摇杆还朝老方向推着：先不动，免得一头又撞回楼梯上。 */
  function hushed(p) {
    const a = p.steer, b = p.hush;
    if (b && !(a && a.x * b.x + a.y * b.y > 0.7 * Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y))) p.hush = null;
    return !!p.hush;
  }

  function updatePlayer(dt) {
    const p = G.player, map = here(), still = hushed(p);
    if (p.act) { p.act.t += dt; if (p.act.t >= p.act.dur) p.act = null; }

    const s = G.state, rest = G.Decor.rest(s);
    p.boost = (G.has(s, 'swift') ? SWIFT : 1) * (G.Cards.has(s, 'wind') ? 1.25 : 1) * (G.Glow.active() ? GLOW_WALK : 1) * (s.daily.rested && s.clock < rest.until ? rest.boost : 1) * G.Town.boost(p, s) * G.Farm.drag();
    if (p.swing > 0) p.swing -= dt;
    if (p.steer) {
      if (!p.serve) { p.intent = null; p.afterServe = null; }
      else if (!G.Hours.near()) { S.cancel(); toast('走远了，菜先放回出餐台'); }
    }
    const r = still ? G.Actor.steer(p, map, 0, 0, dt) : p.steer ? G.Actor.steer(p, map, p.steer.x, p.steer.y, dt) : G.Actor.update(p, map, dt);

    if (p.queued && p.cooldown <= 0) {
      const q = p.queued;
      p.queued = null;
      if (G.Fishing.inRange(p, q.x, q.y, G.tool(G.state))) strikeAt(q.x, q.y);
    }

    const it = p.intent;
    if (!it) return;
    if (it.type === 'approach') {
      it.t += dt;
      if (it.fish) {
        if (it.fish.out || G.fish.indexOf(it.fish) < 0) { G.Actor.stop(p); p.intent = null; return; }
        it.x = it.fish.x; it.y = it.fish.y;
      }
      if (it.reachable && G.dist(p.x, p.y, it.x, it.y) <= it.range - 0.5) {
        G.Actor.stop(p);
        p.intent = null;
        G.Actor.face(p, it.x, it.y);
        const at = it.aim && it.fish ? G.Fishing.aim(p, it.fish) : it;
        if (it.strike) strikeAt(at.x, at.y);
      } else if (it.fish) {
        if (it.t > CHASE_TIME || !follow(it, dt, r === 'moving')) {
          G.Actor.stop(p);
          p.intent = null;
          toast('游远了，换个目标吧');
        }
      } else if (r !== 'moving') {
        p.intent = null;
      }
    } else if (it.type === 'move') {
      const there = it.near > 0 && G.dist(p.x, p.y, it.x, it.y) <= it.near;
      if (r === 'moving' && !there) return;
      if (there) G.Actor.stop(p);
      p.intent = null;
      if (it.then && r !== 'blocked') it.then();
    } else if (it.type === 'use') {
      if (r === 'moving' || p.moving) return;
      p.intent = null;
      const t = G.Actor.tileOf(p);
      if (t.x === it.stand.x && t.y === it.stand.y) interact(it.obj, it.arg);
    } else if (it.type === 'stairs') {
      if (r === 'moving' || p.moving) return;
      p.intent = null;
      const t = G.Actor.tileOf(p);
      if (t.x !== it.stand.x || t.y !== it.stand.y) return;
      if (it.floor === 2) G.Inn.up(p); else G.Inn.down(p);
      it.then();
    } else if (it.type === 'gather') {
      if (r === 'moving' || p.moving) return;
      const t = G.Actor.tileOf(p);
      if (t.x !== it.stand.x || t.y !== it.stand.y) { p.intent = null; return; }
      it.t -= dt;
      if (it.t > 0) return;
      const hit = chop(it.obj);
      if (!hit || hit.done) p.intent = null;
      else it.t = GATHER_TIME;
    } else if (it.type === 'serve') {
      if (G.Restaurant.updateServe(p, map, dt) !== 'running') {
        p.intent = null;
        nextOrder(p);
      }
    }
  }

  /** 任务、心愿、支线：看一眼有没有刚做成的。支线放在任务后头，盖好的楼先算进见识里。 */
  function goals(s) { G.Quests.update(s); G.Tale.check(s); G.Side.check(s); }

  S.update = (dt) => {
    const s = G.state;
    if (!s) return;
    if (S.paused && S.cooking && !S.dayOver) G.Cooking.update(s, dt);
    if (S.paused || S.dayOver) { S.wake(); goals(s); return; }     // 面板里买东西、开工也可能完成任务
    if (S.resting) { doze(dt); goals(s); return; }
    if (G.Home.inside) { G.Home.update(dt); goals(s); return; }    // 人在屋里，外面停着，钟也不走
    if (G.Fight.cur) { G.Fight.update(dt); return; }               // 拉大鱼时，别的都先停一停
    if (atSea()) {                                                 // 人在海上：家里照常过，只是慢一半
      G.Town.atHome(() => S.tick(dt * G.Sea.SLOW, false));
      G.Sea.update(dt, s);
    } else if (G.Town.at) {                                        // 人在镇上：家里照常过，眼前是镇子
      G.Town.atHome(() => S.tick(dt * G.Town.SLOW, false));
      G.Fishing.update(dt, S.ctx);
      if (!G.Outing.update(dt, s)) updatePlayer(dt);
      G.Town.update(dt, s);
    } else S.tick(dt, true);
    goals(s);
    if (s.clock >= G.DAY_END) S.sleep();
  };

  /** 村里过一会儿。me 为假：老板娘不在家，她手上的事都跳过。 */
  S.tick = (dt, me) => {
    const s = G.state;
    const hours = (dt / G.SEC_PER_HOUR) * G.Bath.slow(s, me);                             // 在温泉馆里招呼客人、自己泡着，钟走得慢一点
    if (!G.Tale.night) s.clock = Math.min(G.DAY_END, s.clock + hours);                    // 他回来那晚，钟停着等他们
    G.Building.update(s, hours);
    G.Glow.update(dt);
    G.Events.update(dt, S.ctx);
    G.Booking.update(dt, s);
    G.Boat.update(s);
    G.Crew.update(s);
    if (me) G.Fishing.update(dt, S.ctx);
    G.Trap.update(s, dt);
    G.Auto.update(dt, s);
    if (me) updatePlayer(dt);
    if (me && S.where() !== 'two') G.Forage.update(s);
    G.Farm.update(dt, s, me);
    G.Fest.tick(dt, s);
    G.Residents.update(dt, S.ctx);
    G.Restaurant.update(dt, S.ctx);
    G.Hawk.update(dt, s, me);
    G.Inn.update(dt, s);
    G.Bazaar.update(dt, s, me);
    G.Bath.update(dt, s, me);
    G.Hours.update(dt, s);
    G.Cooking.update(s, dt);
    G.Pot.update(s, dt);
    if (me && !s.flags.reachedRiver && nearRiver(G.player)) s.flags.reachedRiver = true;
    G.Tale.update(dt, s);
    G.Zhou.update(dt, s);
    G.Cats.update(dt, s, me);
    G.Days.update(dt, s, me);
  };

  // ---------- 歇到开门 ----------
  // 像坐车赶路那样快进：世界一步不少地照走，人在店门口（小屋里、渡口）歇着，停在开门前一刻。

  const NAP = {
    early: 0.1,                      // 停在开门前多久（游戏小时）
    prep: 1,                         // 料不够一桌一份的，开门前这么久叫起来
    room: 8,                         // 鱼篓还装得下这么多条，鱼汛来了才叫
    speed: { open: 66, wait: 36 },   // 歇着的时候，一秒当几秒过
    step: 1 / 15,                    // 世界一步跑多久（秒）
  };
  const things = (s) => ({ fish: G.fishCount(s), wood: s.wood, stone: s.stone, dish: G.sum(s.dishes) });
  const few = (s) => G.Orders.room(s) < G.tableCount(s) && G.fishCount(s) < G.fishCap(s);

  /** 现在歇，歇到什么时候：{ kind, name 哪一市, at 几点, to 停在几点 }。kind：open 等开门 | wait 他今晚到，去渡口等他。 */
  S.restPlan = () => {
    const s = G.state, n = G.Hours.next(s);
    if (G.Tale.due(s) && (n.day > s.day || G.Hours.off(s, n.key))) return { kind: 'wait', name: '', at: G.Tale.FROM, to: G.Tale.FROM + 0.01 };
    return { kind: 'open', name: n.name, at: n.at, to: n.at - NAP.early };
  };
  /** 现在为什么歇不了；歇得了是空串。 */
  S.restWhy = () => {
    const s = G.state, m = G.Hours.now(s), plan = S.restPlan();
    if (G.Tale.night) return '今晚有客人要招待';
    if (G.Town.at) return '人在外头，回村再歇';
    if (G.Hours.trial(s)) return '三位街坊等着试菜呢';
    if (s.open) return '正开着门呢';
    if (G.customers.some((c) => c.state !== 'leave')) return '店里还有客人，送走了再歇';
    if (s.hawk.left) return '门口还围着人，散了再歇';
    if (plan.kind === 'wait') return G.Home.inside ? '他今晚就到，屋里坐不住' : '';
    if (m) return `${m.name}还没完，开着门等客人吧`;
    if (plan.to < s.clock - 1) return '今天两市都忙完了，回屋睡觉吧';
    return plan.to - s.clock < 0.05 ? '马上就开门了' : '';
  };
  /** 歇到开门（那天下午是去渡口等他）。歇不了说一声，返回 false。 */
  S.rest = () => {
    if (S.resting || S.paused || S.dayOver || G.Fight.cur) return false;
    const s = G.state, p = G.player, why = S.restWhy(), plan = S.restPlan();
    if (why) { toast(why); return false; }
    const held = !!p.steer;
    S.cancel();
    p.steer = null;
    S.resting = Object.assign(plan, { from: s.clock, v: 3, held, had: things(s), run: !!G.Events.run, prep: plan.at - s.clock <= NAP.prep });
    const o = plan.kind === 'wait' ? G.map.objects.find((q) => q.kind === 'dock') : !G.Home.inside && !G.Hours.near() && find('sign');
    if (o) { const t = G.Map.standTile(G.map, o, p.x, p.y); onFloor(1, () => moveTo(center(t.x), center(t.y), false)); }
    G.bus.emit('rest:start', { kind: plan.kind, name: plan.name, at: plan.at });
    return true;
  };
  /**
   * 起来。why：'' 自己起来的 | open 快开门了 | short 料不够，该备了 | run 鱼汛来了 | cat 馋猫来了 | boat 船到了；别的模块要叫醒她，写一句 say。
   * 发 'rest:end' { why, say, got 歇着的工夫多了什么 }。
   */
  S.wake = (why, say) => {
    const r = S.resting, got = {};
    if (!r) return 'none';
    S.resting = null;
    const now = things(G.state);
    for (const k of Object.keys(now)) if (now[k] > r.had[k]) got[k] = now[k] - r.had[k];
    if (!why) { G.Actor.stop(G.player); G.player.intent = null; }
    G.bus.emit('rest:end', { why: why || '', say: say || '', got });
    return 'wake';
  };
  /** 有事该起来了：返回为什么，没事是空串。鱼汛在鱼篓还装得下几条、又没雇渔夫的时候叫；稀罕的那种提前叫过了，见 village/shoal.js。 */
  function rouse(s, r) {
    if (G.Tale.night) return 'boat';
    if (G.Events.catWild()) return 'cat';
    if (r.kind !== 'open') return '';
    if (G.Events.run && !G.Events.run.rare && !r.run) { r.run = true; if (G.fishCap(s) - G.fishCount(s) >= NAP.room && !G.Residents.count(s, 'fisher')) return 'run'; }
    if (r.at - s.clock <= NAP.prep && !r.prep) { r.prep = true; if (few(s)) return 'short'; }
    return '';
  }
  /** 歇着的一帧：先慢后快，快到点了再慢下来。 */
  function doze(dt) {
    const s = G.state, r = S.resting, left = (r.to - s.clock) * G.SEC_PER_HOUR;
    r.v = Math.min(r.v + (NAP.speed[r.kind] - r.v) * Math.min(1, 4 * dt), 3 + 3 * left);
    for (let t = Math.min(left, r.v * dt); t > 1e-6 && S.resting; t -= NAP.step) {
      S.tick(Math.min(t, NAP.step), !G.Home.inside);
      const why = S.resting && rouse(s, r);
      if (why) S.wake(why);
    }
    if (S.resting && r.to - s.clock < 1e-4) S.wake('open');
  }
  // 歇着的时候，点什么都只是起来
  for (const k of ['tap', 'hold', 'act', 'visit', 'order', 'touchCat', 'navigate', 'toggleOpen', 'door']) {
    const fn = S[k];
    S[k] = (...arg) => (S.resting ? S.wake() : fn(...arg));
  }

  // ---------- 一天的结束与开始 ----------

  /** 把一份状态翻到第二天早上（只改数据）。返回猫叼来的鱼 { sp, n }，没有返回 null。 */
  function advanceDay(s) {
    const night = G.DAY_END - s.clock + NIGHT_HOURS;
    G.Inn.overnight(s);
    s.day++;
    const { fresh } = s.daily;
    s.daily = G.newDaily(s.day);
    if (G.cellar(s)) for (const id of Object.keys(fresh)) s.daily.fresh[id] = Math.min(fresh[id], s.inv[id] || 0);
    G.Year.clear(s);
    s.daily.rested = !!s.flags.rested;
    s.flags.rested = false;
    s.clock = G.DAY_START;
    Object.assign(s.stats, { earnedToday: 0, tipsToday: 0, servedToday: 0, lostToday: 0, caughtToday: 0 });
    G.Building.dailyReset(s);
    G.Feast.plan(s);
    G.Trap.overnight(s);
    G.Fest.morning(s);
    G.Auto.overnight(s, night);
    G.Farm.overnight(s, night);
    G.Flavor.morning(s);
    G.Zhou.morning(s);
    G.Side.morning(s);
    G.Sea.morning(s);
    G.Decor.morning(s);
    G.Cats.morning(s);
    G.Days.morning(s);
    G.Cards.morning(s);
    G.Bath.morning(s);
    G.Events.morning(s);
    return G.Events.catGift(s);
  }

  /** 结束今天：打烊、清场、结算。发 'day:end'（带日结数据），之后世界停住，直到 nextDay()。 */
  S.sleep = () => {
    if (S.dayOver || !G.state) return null;
    S.wake();
    G.Town.back('night');                          // 还在镇上，连夜赶回来
    if (G.Tale.hold(G.state)) return null;         // 他回来那晚，先别睡
    if (G.Side.hold(G.state, S.sleep)) return null;      // 支线还有一段没轮上：听完再睡
    if (G.Days.hold(G.state, S.sleep)) return null;      // 今天的新鲜事做成了，收尾还没说上：也听完再睡
    const s = G.state, p = G.player;
    S.dayOver = true;
    G.Inn.leave();
    G.Home.asleep = G.Home.inside;
    s.flags.rested = (G.Home.inside && s.clock <= G.Home.REST_BY) || G.Bath.soaked(s);
    G.Fight.reset();
    G.Hawk.clear(s);
    G.Restaurant.clear(s);
    G.Auto.settle(s);
    G.Crew.settle(s);
    G.Residents.settle(s);
    G.Days.settle(s);
    G.Bath.settle(s);
    G.Events.settle(s);
    G.Glow.reset();
    S.cancel();
    G.Restaurant.setOpen(s, false);
    G.Actor.stop(p);
    p.intent = null;
    p.queued = null;
    const review = G.Evening.review(s) || { grade: '', score: 0, bonus: 0, parts: null };
    if (review.bonus) G.addCoins(s, review.bonus, false);      // 先拿奖金，再发工钱
    const pay = G.Residents.payWages(s), fix = G.Auto.maintain(s);      // 工钱先发，再修机器
    const story = G.Evening.story(s);
    const sum = {
      grade: review.grade, score: review.score, bonus: review.bonus, parts: review.parts,
      perfect: s.daily.perfect, combo: s.daily.combo, big: s.daily.big, story, feast: G.Feast.today(s),
      best: Object.keys(s.daily.sales).sort((a, b) => s.daily.sales[b] - s.daily.sales[a])[0],
      day: s.day, hour: s.clock,
      earned: s.stats.earnedToday, tips: s.stats.tipsToday,
      served: s.stats.servedToday, lost: s.stats.lostToday, caught: s.stats.caughtToday,
      wages: pay.paid, quit: pay.quit, fix, inn: s.daily.inn, mart: s.daily.bazaar.coins, sea: s.daily.sea.coins, bath: G.Bath.today(s), crew: s.daily.crew.coins, dine: G.Crew.dined(s), hawk: G.Hawk.today(s),
      coins: s.coins, rep: s.rep, stars: G.stars(s),
    };
    // 睡着的时候工地照常干活：今天剩下的钟点，加上夜里的 6 小时
    const built = G.Building.update(s, G.DAY_END - s.clock + NIGHT_HOURS);
    if (built.length) sum.built = built.map((e) => G.buildingName(e.id)).join('、');
    s.stats.bestDay = Math.max(s.stats.bestDay, s.stats.earnedToday);
    S.summary = sum;
    G.bus.emit('day:end', sum);
    return sum;
  };

  /** 进入第二天早上 6 点，在小屋的床上醒来。 */
  S.nextDay = () => {
    if (!S.dayOver) return;
    const s = G.state, p = G.player;
    const gift = advanceDay(s);
    G.Map.refresh(G.map, s);
    G.Glow.reset();
    G.Hours.init();
    G.Tale.init();
    G.Zhou.init();
    G.Side.init();
    G.Farm.init();
    G.Fishing.init(G.map, s);
    G.Restaurant.init(G.map, s);
    G.Hawk.init(s);
    G.Residents.init(G.map, s);
    G.Events.init(G.map, s);
    G.Inn.init(G.map, s);
    G.Fest.init();
    G.Bazaar.init(G.map, s);
    G.Bath.init(s);
    G.Cats.init(s);
    G.Days.init(s);
    p.cooldown = 0;
    S.dayOver = false;
    S.summary = null;
    G.bus.emit('day:start', { day: s.day });
    G.Home.wake();
    if (gift) G.bus.emit('cat:gift', gift);
  };

  /** 眼下这局另起的一份，写成字（G.serialize）就能存：读回来是打烊状态，客人没吃上的菜算回出餐台，人在外头背着的算进鱼篓；日结界面上存的档直接是第二天早上。 */
  S.snapshot = () => {
    const snap = JSON.parse(JSON.stringify(G.state));
    const reserved = G.Restaurant.reservedCounts();
    for (const id of Object.keys(reserved)) snap.dishes[id] = (snap.dishes[id] || 0) + reserved[id];
    for (const c of G.customers) {
      if (c.state !== 'wait' || !c.order) continue;
      if (c.fresh) snap.daily.premium[c.order] = (snap.daily.premium[c.order] || 0) + 1;
      if (c.fine) snap.fine[c.order] = (snap.fine[c.order] || 0) + 1;
    }
    G.Auto.giveBack(snap);
    G.Town.unload(snap);
    G.Sea.giveBack(snap);                          // 船舱里的菜算回出餐台：读回来人在村里
    snap.open = false;
    if (S.dayOver) advanceDay(snap);
    snap.savedAt = Date.now();
    return snap;
  };
})(globalThis.G = globalThis.G || {});
