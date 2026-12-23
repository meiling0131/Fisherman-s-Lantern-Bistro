// 小屋里面：早上在床上醒来，晚上回来睡觉。不依赖 DOM。
// 屋里是一张 9×9 格的小地图，和外面的地图同一种结构，寻路和角色照用；人在屋里时，钟不走，外面停着。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = G.T;
  const H = (G.Home = { inside: false, map: null, waking: 0, asleep: false });
  const SIZE = 9;
  const WAKE = 1.7;                   // 睁眼以后还要迷糊多久（秒）
  const EVENING = 18;                 // 几点以后进屋，直接走到床边
  H.REST_BY = 22.5;                   // 这个钟点以前上床，第二天算睡得足
  H.REST = { boost: 1.2, until: 12 }; // 睡得足：走路快几成，管到几点
  const DOOR = { x: 4, y: 8 };

  // lv：小馆几级才有；solid 为 false 的不挡路；挂在墙上的都算在 y 0–1 两行里
  const THINGS = [
    { kind: 'bed', act: 'bed', x: 1, y: 2, w: 2, h: 2, tall: 10, stands: [{ x: 3, y: 3 }, { x: 3, y: 2 }] },
    { kind: 'trophy', act: 'trophy', x: 1, y: 0, w: 2, tall: 12, stands: [{ x: 3, y: 2 }] },
    { kind: 'calendar', act: 'calendar', x: 3, y: 1, tall: 22, stands: [{ x: 3, y: 2 }] },
    { kind: 'window', act: 'window', x: 4, y: 1, w: 2, tall: 22, stands: [{ x: 4, y: 2 }, { x: 5, y: 2 }] },
    { kind: 'medals', act: 'medals', x: 6, y: 0, w: 2, tall: 12, stands: [{ x: 5, y: 2 }] },
    { kind: 'lots', act: 'lots', x: 6, y: 2, tall: 8, stands: [{ x: 6, y: 3 }, { x: 5, y: 2 }] },
    { kind: 'table', act: 'table', x: 6, y: 5, w: 2, tall: 8, stands: [{ x: 6, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 6 }, { x: 7, y: 6 }] },
    { kind: 'basket', act: 'basket', x: 7, y: 3, stands: [{ x: 7, y: 4 }, { x: 6, y: 3 }] },
    { kind: 'rug', x: 3, y: 4, w: 3, h: 3, lv: 2, solid: false },
    { kind: 'plant', act: 'plant', x: 7, y: 7, tall: 10, lv: 3, stands: [{ x: 6, y: 7 }] },
    { kind: 'shelf', act: 'shelf', x: 1, y: 5, tall: 16, lv: 4, stands: [{ x: 1, y: 6 }, { x: 2, y: 5 }] },
    { kind: 'heater', act: 'heater', x: 7, y: 2, tall: 12, lv: 5, stands: [{ x: 6, y: 3 }] },
    { kind: 'lamps', act: 'hopes', x: 1, y: 0, w: 7, tall: 26, stands: [{ x: 4, y: 2 }, { x: 5, y: 2 }] },
    { kind: 'palace', act: 'palace', x: 1, y: 7, tall: 18, lv: 6, stands: [{ x: 2, y: 7 }, { x: 1, y: 6 }] },
    { kind: 'wardrobe', act: 'wardrobe', x: 2, y: 7, tall: 22, when: (s) => !G.Wear.why(s), stands: [{ x: 3, y: 7 }, { x: 2, y: 6 }] },
    Object.assign({ kind: 'door', act: 'door', solid: false, stands: [DOOR] }, DOOR),
  ];

  function build(s) {
    const n = SIZE * SIZE, layer = () => new Uint8Array(n);
    const map = { w: SIZE, h: SIZE, terrain: layer().fill(T.FLOOR), zone: layer(), deck: layer(), blocked: layer(), slow: layer(), objects: [], lights: [] };
    const block = (x, y) => { map.blocked[y * SIZE + x] = 1; };
    for (let i = 0; i < SIZE; i++) { block(0, i); block(SIZE - 1, i); block(i, 0); block(i, 1); if (i !== DOOR.x) block(i, SIZE - 1); }
    for (const t of THINGS) {
      if ((t.lv || 1) > s.buildings.restaurant || (t.when && !t.when(s))) continue;
      const o = Object.assign({ w: 1, h: 1 }, t);
      if (o.solid !== false) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) block(x, y);
      map.objects.push(o);
      if (o.kind === 'table' || o.kind === 'heater') map.lights.push({ x: (o.x + o.w / 2) * TILE, y: o.y * TILE, r: 62 });
      if (o.kind === 'palace') map.lights.push({ x: (o.x + 0.5) * TILE, y: (o.y - 0.5) * TILE, r: 58 });
      if (o.kind === 'lamps') G.Tale.hopes(s).forEach((h, i) => { if (h.day) map.lights.push({ x: 20 + i * 9.35, y: -15, r: 22 }); });      // 点亮的那几盏
    }
    return map;
  }
  const thing = (act) => H.map.objects.find((o) => o.act === act);

  /** 进到屋里，站在 at 这一格。 */
  function step(at, dir) {
    const p = G.player;
    H.inside = true; H.asleep = false; H.waking = 0;
    H.map = build(G.state);
    G.Actor.place(p, at.x, at.y);
    p.dir = dir;
    p.boost = 1;
    p.intent = p.queued = p.afterServe = p.act = null;
  }

  H.reset = () => { H.inside = false; H.asleep = false; H.waking = 0; H.map = null; };
  /** 刚到早上，还没出过门。 */
  H.morning = (s) => s.clock === G.DAY_START;

  /** 早上在床上醒来。头一回先放开场，放完再醒。 */
  H.wake = () => {
    step({ x: 3, y: 3 }, 'down');
    if (G.state.tale.from) rise(); else G.Tale.begin(G.state, rise);
  };
  function rise() {
    H.waking = WAKE;
    G.bus.emit('home:wake', { day: G.state.day, rested: G.state.daily.rested });
  }
  /** 从门口进屋。天黑了就自己走到床边。 */
  H.enter = () => {
    step({ x: DOOR.x, y: DOOR.y - 1 }, 'up');
    G.bus.emit('home:enter', {});
    if (G.state.clock >= EVENING) H.visit(thing('bed'));
  };
  H.leave = () => {
    const p = G.player, at = G.map.spots.home;
    H.reset();
    G.Actor.place(p, at.x, at.y);
    p.dir = 'down';
    p.intent = p.queued = null;
    G.bus.emit('home:leave', {});
  };

  // ---------- 在屋里走动 ----------

  /** 还赖在床上就马上起来。 */
  const up = (H.up = () => { H.waking = 0; });

  function go(x, y, mark) {
    const p = G.player, t = G.Map.nearestWalkable(H.map, G.clamp(Math.floor(x / TILE), 0, SIZE - 1), G.clamp(Math.floor(y / TILE), 0, SIZE - 1), SIZE);
    if (!t || !G.Actor.goTo(p, H.map, t.x, t.y)) return 'blocked';
    p.intent = { type: 'move' };
    if (mark) G.bus.emit('tap:move', { x: t.x * TILE + 8, y: t.y * TILE + 8 });
    return 'move';
  }
  H.pick = (x, y, pad) => G.Map.pickObject(H.map, x, y, pad);
  H.visit = (o) => {
    if (!o) return 'none';
    up();
    const p = G.player, stand = G.Map.standTile(H.map, o, p.x, p.y);
    if (!stand || !G.Actor.goTo(p, H.map, stand.x, stand.y)) return 'blocked';
    p.intent = { type: 'use', obj: o, stand };
    return 'use';
  };
  H.tap = (x, y) => {
    up();
    const o = H.pick(x, y);
    return o ? H.visit(o) : go(x, y, true);
  };
  H.hold = (x, y) => { up(); return go(x, y, false); };

  H.update = (dt) => {
    const p = G.player;
    if (H.waking > 0) { H.waking = Math.max(0, H.waking - dt); return; }
    if (p.steer) p.intent = null;
    const r = p.steer ? G.Actor.steer(p, H.map, p.steer.x, p.steer.y, dt) : G.Actor.update(p, H.map, dt);
    const at = G.Actor.tileOf(p), it = p.intent;
    if (at.x === DOOR.x && at.y === DOOR.y) return H.leave();
    if (!it || r === 'moving' || p.moving) return;
    p.intent = null;
    if (it.type === 'use' && at.x === it.stand.x && at.y === it.stand.y) interact(it.obj);
  };

  const BEDTIME = 17;                                 // 几点以后，站在床边动作键才是「睡觉」；早了也能直接点床
  const LABELS = {
    bed: '睡觉', calendar: '看年历', window: '看窗外', medals: '看牌匾', lots: '竹签', table: '小桌', basket: '猫窝', trophy: '看大鱼',
    plant: '看看花', shelf: '鱼册', heater: '暖炉', hopes: '心愿灯', palace: '宫灯', wardrobe: '换衣裳', door: '出门',
  };
  /** 动作键：身边最近的那样东西。没有返回 null。 */
  H.near = () => {
    const p = G.player;
    let best = null, bestD = 26;                       // 站在它的站位上，或者差半步
    for (const o of H.map.objects) {
      if (!o.act || !o.stands || (o.act === 'bed' && G.state.clock < BEDTIME)) continue;      // 早上刚起来，不催人再躺下
      for (const t of o.stands) {
        const d = G.dist(p.x, p.y, t.x * TILE + 8, t.y * TILE + 8) + (o.act === 'door' ? 0 : 1) + (o.tall > 20 ? 3 : 0);
        if (d < bestD) { bestD = d; best = o; }
      }
    }
    return best && { kind: 'thing', label: LABELS[best.act], target: best };
  };
  /** 不管站得正不正，当场就用。 */
  H.use = (o) => {
    if (o.act === 'door') return H.leave();
    up();
    G.Actor.stop(G.player);
    G.player.intent = null;
    interact(o);
  };

  // ---------- 屋里的东西 ----------

  const SKY = { 和风: '和风轻轻吹，是个开张的好日子', 晴天: '晴天，今天客人多两成', 小雨: '小雨，河里鱼虾更多', 飘雪: '下着雪，河里鱼虾更多' };

  function interact(o) {
    const s = G.state, p = G.player;
    const say = (text) => G.bus.emit('toast', { text, kind: 'info' });
    const open = (panel, more) => G.bus.emit('ui:open', Object.assign({ panel }, more));
    G.Actor.face(p, (o.x + o.w / 2) * TILE, (o.y + o.h / 2) * TILE);
    switch (o.act) {
      case 'bed': open('sleep'); break;
      case 'calendar': open('plan'); break;
      case 'medals': open('plan'); break;
      case 'hopes': open('hopes'); break;
      case 'lots':
        if (G.Cards.offer(s).length) open('cards');
        else if (G.card(s)) say(`今天抽的是「${G.CARDS[G.card(s)].name}」：${G.CARDS[G.card(s)].desc}`);
        else say('一筒竹签。明天早上起，每天能抽一根');
        break;
      case 'table': {
        const note = G.Booking.today(s);
        if (G.Tale.mail(s)) open('letter');
        else if (G.Booking.offer(s).length) open('book');
        else if (note && !note.state) say(`${note.at} 点，${note.who}来 ${note.n} 位，都吃${G.RECIPES[note.dish].name}`);
        else if (s.tale.read) open('letter', { i: s.tale.read - 1 });
        else say('桌上空着，明天早上再来看看');
        break;
      }
      case 'window': say(`窗外${SKY[G.Year.sky(s)]}`); break;
      case 'basket':
        if (s.cat.home) G.bus.emit('cat:pet', { x: (o.x + 0.5) * TILE, y: (o.y + 0.5) * TILE });
        else say('空着的窝，要是有只猫就好了');
        break;
      case 'trophy': {
        const b = H.biggest(s);
        say(b ? `最大的一条：${G.FISH[b.sp].name}，${b.cm} 厘米` : '这儿空着，抓到大鱼就挂上来');
        break;
      }
      case 'shelf': open('bag', { tab: 'fish' }); break;
      case 'wardrobe': open('wear'); break;
      case 'plant': say('叶子又长了一片'); break;
      case 'palace': say('宫灯一点，满屋子都亮堂'); break;
      case 'heater': say('炉子烧得正旺，屋里暖烘烘的'); break;
      default: break;
    }
  }
  /** 抓过的最大一条鱼：{ sp, cm }；还没有返回 null。 */
  H.biggest = (s) => Object.keys(s.records).reduce((best, sp) => (!best || s.records[sp] > best.cm ? { sp, cm: s.records[sp] } : best), null);

  /** 屋里现在该做的事，格式和 Sim.guide() 一样；label 直接写在大按钮上。 */
  H.guide = () => {
    const s = G.state;
    const [act, label] = s.clock >= EVENING ? ['bed', G.Tale.due(s) ? '他今晚就到' : '上床睡觉']
      : G.Tale.mail(s) ? ['table', '看看桌上的信']
      : !s.flags.hopes && G.Year.nth(s) >= 2 ? ['hopes', '看看墙上的灯']
      : G.Cards.offer(s).length ? ['lots', '抽今天的签']
      : G.Booking.offer(s).length ? ['table', '看看桌上的条子']
      : s.day >= 4 && !s.wear.seen && thing('wardrobe') ? ['wardrobe', '看看新来的衣橱'] : ['door', '出门'];
    const o = thing(act);
    return { x: (o.x + o.w / 2) * TILE, y: o.y * TILE + 8, label, obj: o };
  };
})(globalThis.G = globalThis.G || {});
