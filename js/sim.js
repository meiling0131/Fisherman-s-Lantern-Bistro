// 模拟调度：开局、每帧更新、点击分发、一天的结束与开始。不依赖 DOM。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  // paused：界面打开了面板；dayOver：今天已经日结，等着进入第二天
  const S = (G.Sim = { paused: false, dayOver: false, ctx: null, summary: null });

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
  const RESTOCK_HAUL = 3;    // 断货了，笼里有这么多条就去收
  const SOON_HAUL = 8;       // 菜还没卖完，要攒到这么多条才值得专门跑一趟
  const GLOW_STOCK = 5;      // 出餐台不到这么多份菜，点亮渔火前提醒一声

  const tileX = (px) => Math.floor(px / TILE);
  const center = (t) => t * TILE + 8;

  // 模拟层自己订阅的事件。init 时先摘再挂，重开一局也不会挂两遍。
  const hooks = [
    ['build:start', () => G.Map.refresh(G.map, G.state)],     // 搭起脚手架
    ['build:done', () => { G.Map.refresh(G.map, G.state); G.Residents.sync(G.state); }],   // 新房子、新桌子、码头、新居民
    ['boat:come', () => G.Map.refresh(G.map, G.state)],       // 货船靠岸、开走
    ['boat:leave', () => G.Map.refresh(G.map, G.state)],
  ];

  let warned = false;        // 菜不够就想点渔火，已经提醒过了

  S.init = (state) => {
    for (const [evt, fn] of hooks) { G.bus.off(evt, fn); G.bus.on(evt, fn); }
    G.state = state;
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
    p.carry = null;       // 手上端着的菜
    p.carry2 = null;      // 另一只手上的菜（双手端菜）
    p.serve = null;       // 正在上的那一单
    p.second = second;    // 取菜时问一声：还要不要顺手端上另一位的
    warned = false;
    S.ctx = { state, map: G.map, player: p };
    S.paused = false;
    S.dayOver = false;
    S.summary = null;
    G.Glow.reset();
    G.Feast.plan(state);
    G.Fishing.init(G.map, state);
    G.Restaurant.init(G.map, state);
    G.Residents.sync(state);
    G.Residents.init(G.map, state);
    G.Events.init(G.map, state);
  };

  // ---------- 找落脚点 ----------

  /** 离像素点最近的可走格（同样近时取离玩家近的）。 */
  function nearestWalkableTo(px, py, maxR) {
    const map = G.map, p = G.player;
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
    const map = G.map, p = G.player;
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

  function moveTo(x, y, marker) {
    const map = G.map, p = G.player;
    const t = nearestWalkableTo(x, y, 8);
    if (!t || !G.Actor.goTo(p, map, t.x, t.y)) {
      if (marker) G.bus.emit('toast', { text: '过不去', kind: 'warn' });
      return 'blocked';
    }
    p.intent = { type: 'move' };
    p.queued = null;
    if (marker) G.bus.emit('tap:move', { x: center(t.x), y: center(t.y) });
    return 'move';
  }

  /**
   * 走到够得着 (x,y) 的地方停下；strike 为真时到了自动出手。
   * 给了 fish 就一路跟着它，鱼游到哪跟到哪。
   */
  function approach(x, y, strike, fish) {
    const map = G.map, p = G.player;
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
    if (!stand || !G.Actor.goTo(p, G.map, stand.x, stand.y)) return false;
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

  /** 点了一位客人：等菜的给他上菜；点了名、菜还没做的，去灶台。 */
  S.order = (c) => {
    const p = G.player;
    if (S.paused || S.dayOver || c.state !== 'wait' || c.server || p.orders.includes(c)) return 'none';
    if (!c.order) return c.wish ? S.visit(G.map.objects.find((o) => o.act === 'stove')) : 'none';
    if (!p.serve) return serve(c);
    p.orders.push(c);
    return 'queued';
  };

  function nextOrder(p) {
    while (p.orders.length) {
      const c = p.orders.shift();
      if (c.state === 'wait' && !c.server && serve(c) === 'serve') return;
    }
    const o = p.afterServe;
    p.afterServe = null;
    if (o) use(o);
  }

  S.visit = (o) => {
    if (S.paused || S.dayOver) return 'none';
    if (o.depleted) { toast('今天采完了，明天再来'); return 'none'; }
    if (!G.player.serve) return use(o);
    if (o.act === 'counter') {
      const c = G.Restaurant.waiting().find(c => !G.player.orders.includes(c));
      if (c) return S.order(c);
    }
    G.player.afterServe = o;
    toast('送完餐后前往');
    return 'queued';
  };

  S.toggleOpen = () => {
    if (S.dayOver || S.paused) return;
    const s = G.state;
    G.Restaurant.setOpen(s, !s.open);
    if (!s.open) return toast('打烊了');
    if (!Object.values(s.dishes).some(n => n > 0) && !G.Cooking.pending(s))
      return toast('已开门，先去灶台做几份菜吧', 'warn');
    toast('开门营业啦', 'good');
  };

  /** 点亮渔火。菜太少时先提醒一次，再点一次照样点亮；没开门就顺便开门。 */
  S.light = () => {
    const s = G.state;
    if (S.dayOver || S.paused || G.Fight.cur || s.glow < 100 || G.Glow.active()) return false;
    const n = Object.values(s.dishes).reduce((a, b) => a + b, 0);
    if (n < GLOW_STOCK && !warned) {
      warned = true;
      toast(n ? `出餐台只有 ${n} 份菜，多备几份再点更划算` : '出餐台还空着，先做几份菜再点吧', 'warn');
      return false;
    }
    warned = false;
    G.Restaurant.setOpen(s, true);
    return G.Glow.light(s);
  };

  /** 走到互动对象旁边，到了再互动。 */
  function use(o) {
    const p = G.player;
    if (o.act === 'counter') {
      const waiting = G.Restaurant.waiting();
      if (waiting.length) return serve(waiting[0]);
    }
    const stand = G.Map.standTile(G.map, o, p.x, p.y);
    if (!stand || !G.Actor.goTo(p, G.map, stand.x, stand.y)) { toast('过不去', 'warn'); return 'blocked'; }
    const gather = o.act === 'tree' || o.act === 'rock';
    p.intent = gather ? { type: 'gather', obj: o, stand, t: GATHER_FIRST } : { type: 'use', obj: o, stand };
    p.queued = null;
    if (p.moving) G.bus.emit('tap:move', { x: center(stand.x), y: center(stand.y) });
    return 'use';
  }

  function interact(o) {
    const s = G.state, p = G.player;
    G.Actor.face(p, (o.x + o.w / 2) * TILE, (o.y + o.h / 2) * TILE);
    switch (o.act) {
      case 'stove': G.bus.emit('ui:open', { panel: 'cook' }); break;
      case 'counter': G.bus.emit('ui:open', { panel: 'bag' }); break;
      case 'sleep': G.bus.emit('ui:open', { panel: 'sleep' }); break;
      case 'sign':
        S.toggleOpen();
        break;
      case 'shop': G.bus.emit('ui:open', { panel: 'shop' }); break;
      case 'trap':
        if (!G.Trap.haul(s)) toast(G.Trap.count(s) ? '鱼篓满了，先去做几道菜' : '笼里还没进鱼，过一会儿再来', 'warn');
        break;
      case 'boat':
        if (G.Boat.here(s)) G.bus.emit('ui:open', { panel: 'boat' });
        else toast(G.Boat.next(s));
        break;
      case 'feast': G.bus.emit('ui:open', { panel: 'plan' }); break;
      case 'build':
        if (o.id === 'garden' && G.Building.harvestGarden(s) > 0) break;      // 菜熟了就直接收
        G.bus.emit('ui:open', { panel: 'build', id: o.id });
        break;
      default: break;
    }
  }

  // 导航和地图共用同一套行动。目标坐标统一用世界像素。
  S.guide = () => {
    const q = G.Quests.current(G.state);
    if (!q || q.done) return null;
    const id = q.def.id, p = G.player;
    const point = (t, label) => ({ x: center(t.x), y: center(t.y), label });
    const object = (o, label) => o && { ...point(o, label), x: (o.x + o.w / 2) * TILE, obj: o };
    const find = act => G.map.objects.find(o => o.act === act);
    if (id === 'river') return point(G.map.spots.fisherRiver[1], '河边');
    if (id === 'hand3' || id === 'carp2' || id === 'bream' || id === 'tuna') {
      const species = id === 'hand3' ? ['crucian', 'shrimp'] : [id === 'carp2' ? 'carp' : id];
      const f = G.Fishing.nearest(p.x, p.y, Infinity, f =>
        species.includes(f.sp) && !G.Fishing.hidden(f) && (id !== 'hand3' || findStand(f.x, f.y, G.tool(G.state).range * TILE - 2)));
      return f && { x: f.x, y: f.y, fish: f, label: f.def.name };
    }
    if (id === 'cook2') return object(find('stove'), '灶台');
    if (id === 'serve3') {
      if (p.serve || G.customers.some(c => c.state === 'eat')) return null;
      if (!G.state.open) return object(find('sign'), '开门');
      const c = G.Restaurant.waiting()[0];
      if (c) return { x: c.actor.x, y: c.actor.y, customer: c, label: '送餐' };
      if (!G.customers.length) return point(G.map.restaurant.door[0], '门口');
      return null;
    }
    if (id === 'wood12' || id === 'stone10') {
      const dist = o => G.dist(center(o.x), center(o.y), p.x, p.y);
      const nodes = G.map.objects.filter(o => o.act === (id === 'wood12' ? 'tree' : 'rock') && !o.depleted);
      return object(nodes.sort((a,b) => dist(a) - dist(b))[0] || find('shop'), '取材');
    }
    const place = { gold: ['feast', '告示牌'], plaques7: ['feast', '告示牌'], sign: ['stove', '灶台'], ship10: ['boat', '渡口'] }[id];
    if (place) return object(find(place[0]), place[1]);
    const plot = G.map.objects.find(o => o.act === 'build' && o.id === (id === 'house' ? 'house1' : id));
    if (plot) return object(plot, '前往');
    return null;
  };

  /**
   * 该补货了：下一步去哪，格式和 guide() 一样，多一句 say 说还剩多少。用不着时返回 null。
   * 台上空着、灶上锅里也没在煮，是真断货：有一点料也去做，没料就去收笼、抓鱼。
   * 只是快没了（有了老汤锅，鱼汤不算数）：料够一轮桌子或满满一锅、笼里攒得够多才说，免得人白跑。
   * 鱼篓满着什么也收不了，不提收笼和抓鱼。
   */
  S.restock = () => {
    const s = G.state;
    if (!s.open || S.dayOver) return null;
    const left = Object.values(s.dishes).reduce((a, b) => a + b, 0), soup = s.pot.got ? s.dishes[G.Pot.DISH] || 0 : 0;
    const out = !left && !G.Cooking.pending(s) && !s.pot.n;
    if (!out && left - soup + G.Cooking.making(s) > G.tableCount(s) / 2) return null;
    const say = !left ? '出餐台空了' : left === soup ? '只剩鱼汤了' : `只剩 ${left - soup} 份菜`;
    const object = (act, label) => {
      const o = G.map.objects.find((q) => q.act === act);
      return { x: (o.x + o.w / 2) * TILE, y: center(o.y), label, say, obj: o };
    };
    const full = G.fishCount(s) >= G.fishCap(s);
    const can = G.Cooking.servings(s), caught = full ? 0 : G.Trap.count(s);
    if (can >= Math.min(G.tableCount(s), G.Cooking.batch(s))) return object('stove', '去灶台');
    if (caught >= (out ? RESTOCK_HAUL : SOON_HAUL)) return object('trap', '去收鱼笼');
    if (!out) return null;
    if (can) return object('stove', '去灶台');
    if (caught) return object('trap', '去收鱼笼');
    if (full || nearRiver(G.player)) return null;
    const t = G.map.spots.fisherRiver[1];
    return { x: center(t.x), y: center(t.y), label: '去抓鱼', say };
  };

  S.navigate = (target) => {
    if (!target || S.paused || S.dayOver) return;
    if (target.customer) return S.order(target.customer);
    if (target.obj) return S.visit(target.obj);
    if (G.player.serve) return toast('送完餐后再出发吧');
    if (target.fish) {
      if (!G.fish.includes(target.fish) || target.fish.out) return toast('鱼游远了');
      if (G.tool(G.state).tier < target.fish.def.tier) return toast('请先升级渔具台', 'warn');
      return S.tap(target.fish.x, target.fish.y);
    }
    return moveTo(target.x, target.y, true);
  };

  // ---------- 输入 ----------

  /** 点到猫：没赶走之前问「赶走还是喂它」，住下以后摸摸头。 */
  S.touchCat = () => {
    const cat = G.Events.cat;
    if (!cat || S.paused || S.dayOver) return 'none';
    if (G.Events.catWild()) G.bus.emit('ui:open', { panel: 'cat' });
    else if (cat.state === 'home') G.bus.emit('cat:pet', { x: cat.actor.x, y: cat.actor.y });
    else return 'none';
    return 'cat';
  };

  /**
   * 世界里的一次点击（逻辑像素坐标）。
   * 沙滩上的蛤蜊螃蟹：走过去抓。水面：圈内点哪叉哪，圈外走到够得着的地方。其余：走过去。
   */
  S.tap = (x, y) => {
    const p = G.player, map = G.map;
    if (!p || S.paused || S.dayOver || G.Fight.cur) return 'none';
    const tool = G.tool(G.state);
    // 馋猫马上要下手，先顾它；住下的猫不跟客人抢
    const onCat = G.Events.pickCat(x, y);
    if (onCat && G.Events.catWild()) return S.touchCat();
    const customer = G.Restaurant.pick(x, y, true);
    if (customer) return S.order(customer);
    if (onCat && S.touchCat() === 'cat') return 'cat';
    if (p.serve) {
      const target = G.Map.pickObject(map, x, y);
      if (target) return S.visit(target);
      toast('正在送餐，拖动可中断');
      return 'none';
    }

    // 点到居民：打个招呼（头顶冒出名字和在做什么）。这一下点击该干什么还干什么，
    // 不然站在码头尽头的渔夫会挡路，手快的时候还会误点。
    const npc = G.Residents.pick(x, y);
    if (npc) G.bus.emit('resident:tap', { resident: npc.res, x: npc.actor.x, y: npc.actor.y, text: G.Residents.status(G.state, npc.res) });

    const o = G.Map.pickObject(map, x, y);
    const spent = o && o.depleted && (o.act === 'tree' || o.act === 'rock');     // 树桩、碎石：今天没得采了
    if (o && !spent) return use(o);

    const critter = G.Fishing.nearest(x, y, PICK_CRITTER, G.Fishing.onLand);
    if (critter) {
      if (G.Fishing.inRange(p, critter.x, critter.y, tool)) return strikeAt(critter.x, critter.y);
      return approach(critter.x, critter.y, true, critter);
    }

    let wx = x, wy = y;
    let water = G.Map.isWater(map, tileX(x), tileX(y));
    const fish = G.Fishing.nearest(x, y, SNAP_FISH, (q) => !G.Fishing.onLand(q) && !G.Fishing.hidden(q));
    if (fish && (!water || tool.hand)) { wx = fish.x; wy = fish.y; water = true; }
    if (water) {
      if (G.Fishing.inRange(p, wx, wy, tool)) return strikeAt(wx, wy);
      return fish ? approach(fish.x, fish.y, tool.hand, fish) : approach(wx, wy, false);
    }

    return moveTo(x, y, true);
  };

  /** 按住拖动：只走路，不出手。 */
  S.hold = (x, y) => {
    if (!G.player || S.paused || S.dayOver || G.Fight.cur) return 'none';
    if (G.player.serve) S.cancel();
    return moveTo(x, y, false);
  };

  /** 出手范围圈的半径（像素）；够得着的范围内没有水面、也没有沙滩上的猎物时为 0。 */
  S.ring = () => {
    const p = G.player;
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

  function updatePlayer(dt) {
    const p = G.player, map = G.map;
    if (p.act) { p.act.t += dt; if (p.act.t >= p.act.dur) p.act = null; }

    p.boost = (G.has(G.state, 'swift') ? SWIFT : 1) * (G.Glow.active() ? GLOW_WALK : 1);
    const r = G.Actor.update(p, map, dt);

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
        if (it.strike) strikeAt(it.x, it.y);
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
      if (r !== 'moving') p.intent = null;
    } else if (it.type === 'use') {
      if (r === 'moving' || p.moving) return;
      p.intent = null;
      const t = G.Actor.tileOf(p);
      if (t.x === it.stand.x && t.y === it.stand.y) interact(it.obj);
    } else if (it.type === 'gather') {
      if (r === 'moving' || p.moving) return;
      const t = G.Actor.tileOf(p);
      if (t.x !== it.stand.x || t.y !== it.stand.y) { p.intent = null; return; }
      it.t -= dt;
      if (it.t > 0) return;
      const o = it.obj;
      G.Actor.face(p, (o.x + 0.5) * TILE, (o.y + 0.5) * TILE);
      const hit = G.Building.hitNode(G.state, map, o.act, o.id);
      if (hit) p.act = { type: 'chop', t: 0, dur: 0.3 };
      if (!hit || hit.done) p.intent = null;
      else it.t = GATHER_TIME;
    } else if (it.type === 'serve') {
      if (G.Restaurant.updateServe(p, map, dt) !== 'running') {
        p.intent = null;
        nextOrder(p);
      }
    }
  }

  S.update = (dt) => {
    const s = G.state;
    if (!s) return;
    if (S.paused && S.cooking && !S.dayOver) G.Cooking.update(s, dt);
    if (S.paused || S.dayOver) { G.Quests.update(s); return; }     // 面板里买东西、开工也可能完成任务
    if (G.Fight.cur) { G.Fight.update(dt); return; }               // 拉大鱼时，别的都先停一停
    s.clock = Math.min(G.DAY_END, s.clock + dt / G.SEC_PER_HOUR);
    G.Building.update(s, dt / G.SEC_PER_HOUR);
    G.Glow.update(dt);
    G.Events.update(dt, S.ctx);
    G.Boat.update(s);
    G.Fishing.update(dt, S.ctx);
    G.Trap.update(s, dt);
    updatePlayer(dt);
    G.Residents.update(dt, S.ctx);
    G.Restaurant.update(dt, S.ctx);
    G.Cooking.update(s, dt);
    G.Pot.update(s, dt);
    if (!s.flags.reachedRiver && nearRiver(G.player)) s.flags.reachedRiver = true;
    G.Quests.update(s);
    if (s.clock >= G.DAY_END) S.sleep();
  };

  // ---------- 一天的结束与开始 ----------

  /** 把一份状态翻到第二天早上（只改数据）。返回猫叼来的鱼 { sp, n }，没有返回 null。 */
  function advanceDay(s) {
    s.day++;
    s.lastCard = s.daily.plan;
    s.daily = G.newDaily(s.day);
    s.clock = G.DAY_START;
    Object.assign(s.stats, { earnedToday: 0, tipsToday: 0, servedToday: 0, lostToday: 0, caughtToday: 0 });
    G.Building.dailyReset(s);
    G.Feast.plan(s);
    G.Trap.overnight(s);
    s.flags.trout = G.chance(G.FISH.trout.daily);
    return G.Events.catGift(s);
  }

  /** 结束今天：打烊、清场、结算。发 'day:end'（带日结数据），之后世界停住，直到 nextDay()。 */
  S.sleep = () => {
    if (S.dayOver || !G.state) return null;
    const s = G.state, p = G.player;
    S.dayOver = true;
    G.Fight.reset();
    G.Restaurant.clear(s);
    G.Glow.reset();
    S.cancel();
    G.Restaurant.setOpen(s, false);
    G.Actor.stop(p);
    p.intent = null;
    p.queued = null;
    const review = G.Evening.review(s) || { grade: '', score: 0, bonus: 0, parts: null };
    if (review.bonus) G.addCoins(s, review.bonus, false);      // 先拿奖金，再发工钱
    const pay = G.Residents.payWages(s);
    const story = G.Evening.story(s);
    const sum = {
      grade: review.grade, score: review.score, bonus: review.bonus, parts: review.parts,
      perfect: s.daily.perfect, combo: s.daily.combo, big: s.daily.big, story, feast: G.Feast.today(s),
      best: Object.keys(s.daily.sales).sort((a, b) => s.daily.sales[b] - s.daily.sales[a])[0],
      day: s.day, hour: s.clock,
      earned: s.stats.earnedToday, tips: s.stats.tipsToday,
      served: s.stats.servedToday, lost: s.stats.lostToday, caught: s.stats.caughtToday,
      wages: pay.paid, quit: pay.quit,
      coins: s.coins, rep: s.rep, stars: G.stars(s),
    };
    // 睡着的时候工地照常干活：今天剩下的钟点，加上夜里的 6 小时
    const site = s.construction;
    if (site && G.Building.update(s, G.DAY_END - s.clock + NIGHT_HOURS)) sum.built = G.buildingName(site.id);
    s.stats.bestDay = Math.max(s.stats.bestDay, s.stats.earnedToday);
    S.summary = sum;
    G.bus.emit('day:end', sum);
    return sum;
  };

  /** 进入第二天早上 6 点，在小屋门口醒来。 */
  S.nextDay = () => {
    if (!S.dayOver) return;
    const s = G.state, p = G.player;
    const gift = advanceDay(s);
    G.Map.refresh(G.map, s);
    G.Glow.reset();
    G.Fishing.init(G.map, s);
    G.Restaurant.init(G.map, s);
    G.Residents.init(G.map, s);
    G.Events.init(G.map, s);
    const home = G.map.spots.home;
    G.Actor.place(p, home.x, home.y);
    p.dir = 'down';
    p.cooldown = 0;
    p.act = null;
    S.dayOver = false;
    S.summary = null;
    G.bus.emit('day:start', { day: s.day });
    if (gift) G.bus.emit('cat:gift', gift);
  };

  /** 可以存档的纯数据：读回来是打烊状态，客人没吃上的菜算回出餐台；日结界面上存的档直接是第二天早上。 */
  S.snapshot = () => {
    const snap = JSON.parse(G.serialize(G.state));
    const reserved = G.Restaurant.reservedCounts();
    for (const id of Object.keys(reserved)) snap.dishes[id] = (snap.dishes[id] || 0) + reserved[id];
    for (const c of G.customers) {
      if (c.state !== 'wait' || !c.order) continue;
      if (c.fresh) snap.daily.premium[c.order]++;
      if (c.fine) snap.fine[c.order]++;
    }
    snap.open = false;
    if (S.dayOver) advanceDay(snap);
    snap.savedAt = Date.now();
    return snap;
  };
})(globalThis.G = globalThis.G || {});
