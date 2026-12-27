// 小屋里面：早上在床上醒来，晚上回来睡觉。不依赖 DOM。
// 屋里是一张小地图（9×9 到 52×16 格，跟着小屋的级数），和外面的地图同一种结构，寻路和角色照用；人在屋里时，钟不走，外面停着。
// 三级以前就一间；四级往东接一间厢房，五级再往东圈一片小院，隔着墙，走月洞门。
// 整间屋能转着看：H.map 永远是眼下看着的这一面，走路、点东西、摆灯、前后遮挡都照着它；存档里记的永远是朝北那一面，两头怎么换见 places/spin.js。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = G.T;
  const Sp = G.Spin, H = (G.Home = { inside: false, map: null, waking: 0, asleep: false, seat: null, guest: null });      // guest：早上来串门的，见 places/furnfolk.js
  const WAKE = 1.7;                   // 睁眼以后还要迷糊多久（秒）
  const EVENING = 18;                 // 几点以后、店也不开着了，进屋直接走到床边
  H.REST_BY = 23.5;                   // 这个钟点以前上床，第二天算睡得足（晚市 22 点收，留出走回来的工夫）
  H.REST = { boost: 1.2, until: 12 }; // 睡得足：走路快几成，管到几点
  /** 屋里几格宽、几格高，连墙算。每一级往右、往下长，左上角不动。 */
  H.size = (s) => G.BUILDINGS.cottage.size[s.buildings.cottage] || G.BUILDINGS.cottage.size[1];
  /** 墙上能挂几排。墙上的东西 y 是 0 上排、1 下排；只有一排的时候都在 1。 */
  H.rows = (s) => G.BUILDINGS.cottage.rows[s.buildings.cottage] || 1;
  H.ROW = 32;                         // 上排比下排高多少像素
  /** 后墙比第 0 行高出多少像素：挂 rows 排东西，顶上留一截挂灯笼、架房梁。 */
  H.TOP = (rows) => 44 + (rows - 1) * H.ROW;
  /** 一间一间从西往东：x 从第几格起、w 几格宽（不连墙），lv 小屋几级才有；out 是露天的，后头没有墙挂东西。正屋多宽跟着级数走。 */
  const ROOMS = [
    { id: 'main', name: '正屋', x: 1, w: 22, lv: 1 },
    { id: 'wing', name: '东厢房', x: 24, w: 12, lv: 4, ask: '看看新接的厢房', text: '东厢房空着一整间，后墙也空着，随你摆' },
    { id: 'yard', name: '小院', x: 37, w: 14, lv: 5, out: true, ask: '去小院看看', text: '一抬头就是天。地方宽着呢，怎么摆都行' },
  ];
  H.rooms = (s) => ROOMS.filter((q) => q.lv <= s.buildings.cottage).map((q, i, all) => (all.length > 1 ? q : Object.assign({}, q, { w: H.size(s)[0] - 2 })));
  /** 出得去的门，朝北看都开在最底下那排：头一扇是正门，有院子就多一扇院门。眼下在哪儿，看 H.map.doors。 */
  H.doors = (s) => [4].concat(H.rooms(s).some((q) => q.out) ? 43 : []).map((x) => ({ x, y: H.size(s)[1] - 1 }));
  const QUICK = 1.35;                 // 屋子不止一间了，在里头走快几成

  /**
   * 原来就有的摆设，和家具（G.FURNITURE）一样能挪。on：floor 落地 | rug 铺着，能踩 | wall 挂墙 | beam 挂在梁上。
   * x、y 是原来摆在哪儿；挪过的、转过的、收起来的记在 state.home.fix 里。turn、tall 同 G.FURNITURE。lv：小馆几级才有；cot：小屋几级才有；when：什么时候才有。
   * keep：只能挪、不能收，写着为什么；back：得靠着一面墙，写着为什么；dry：不能搬到院子里，写着为什么；yard：只能在院子里，写着为什么；out：不能挂在两间当中那堵墙上，写着为什么。
   */
  const PANE = '这面墙后头是间屋，看不见外头';
  const THINGS = (G.FIXTURES = {
    bed: { name: '床', on: 'floor', turn: 4, x: 1, y: 2, w: 2, h: 2, tall: 10, text: '早上从这儿醒来', keep: '床收了，晚上睡哪儿？', dry: '睡院子里，半夜要淋雨' },
    trophy: { name: '大鱼匾', on: 'wall', x: 1, y: 1, w: 2, tall: 21, text: '抓过最大的那条，就挂在这儿' },
    calendar: { name: '年历', on: 'wall', x: 3, y: 1, tall: 21, text: '一天一页，数着日子' },
    window: { name: '窗户', on: 'wall', x: 4, y: 1, w: 2, tall: 27, text: '外头什么天，一看就知道', keep: '窗是墙上开的，只能换个地方开', out: PANE },
    medals: { name: '牌匾', on: 'wall', x: 6, y: 1, w: 2, tall: 26, text: '鱼宴得的匾，一块一块攒着' },
    lots: { name: '签筒', on: 'floor', x: 6, y: 2, tall: 8, text: '手里有签的时候，来抽一支' },
    table: { name: '小桌', on: 'floor', turn: 4, x: 6, y: 5, w: 2, tall: 8, text: '信和条子都搁在这儿', keep: '收了它，信和条子没处搁' },
    basket: { name: '猫窝', on: 'floor', x: 7, y: 3, text: '夜里有只猫会跟回来睡' },
    rug: { name: '圆毯', on: 'rug', act: '', x: 3, y: 4, w: 3, h: 3, lv: 2, text: '小馆头一回翻新，铺上的' },
    plant: { name: '盆栽', on: 'floor', x: 7, y: 7, tall: 10, lv: 3, text: '隔几天，长一片新叶子' },
    shelf: { name: '鱼册', on: 'floor', turn: 4, x: 1, y: 5, tall: 16, lv: 4, text: '抓过的鱼，都记在里头' },
    heater: { name: '暖炉', on: 'floor', x: 7, y: 2, tall: 12, lv: 5, text: '烧得旺旺的，满屋都暖', back: '烟管要从墙上出去，得靠着墙放' },
    lamps: { name: '心愿灯', on: 'beam', act: 'hopes', x: 1, y: 0, w: 7, text: '做成一桩心愿，亮一盏', keep: '灯得一直亮着，他认得' },
    palace: { name: '宫灯', on: 'floor', x: 1, y: 7, tall: 18, lv: 6, text: '小馆到顶那天，立起来的' },
    wardrobe: { name: '衣橱', on: 'floor', turn: 4, x: 2, y: 7, tall: 22, when: (s) => !G.Wear.why(s), text: '换衣裳，都在这儿' },
    seaview: { name: '落地窗', on: 'wall', x: 20, y: 0, w: 3, h: 2, tall: 90, cot: 3, text: '海就在外头', keep: '窗是墙上开的，只能换个地方开', out: PANE },
    persimmon: { name: '柿子树', on: 'floor', x: 40, y: 4, tall: 62, cot: 5, text: '屋后那棵，圈进院子里了', keep: '长了这么多年，舍不得刨', yard: '树得种在院子里' },
    well: { name: '水井', on: 'floor', x: 47, y: 3, w: 2, h: 2, tall: 24, cot: 5, text: '井水凉，西瓜放下去一夜', keep: '井填了，上哪儿打水去？', yard: '井得打在院子里' },
  });
  for (const [kind, t] of Object.entries(THINGS)) THINGS[kind] = Object.assign({ kind, act: kind, w: 1, h: 1, tall: 0 }, t);
  /** 这会儿该有哪些原来的摆设，各在哪儿。moved 是挪过的，off 是收起来的。 */
  H.layout = (s) => Object.values(THINGS).filter((t) => (t.lv || 1) <= s.buildings.restaurant && (t.cot || 1) <= s.buildings.cottage && (!t.when || t.when(s))).map((t) => {
    const at = s.home.fix[t.kind], [w, h] = G.Decor.dims(t.kind, at && at[2]);
    return Object.assign({}, t, at ? { x: at[0], y: at[1], w, h, r: at[2] || 0, moved: true } : at === 0 ? { off: true } : {}, at && at[3] ? { room: at[3] } : {});
  });

  const hung = (o) => o.on === 'wall' || o.on === 'beam';
  H.PART = 52;                        // 隔墙多高（像素），连墙头
  /** 挂着的：画从哪儿到哪儿（box，世界里的 y，像素），手指点哪一截算点着它（span）。下排的连着底下的护墙板。 */
  H.hang = (o, rows) => {
    if (o.low) {                                                                    // 挂在隔墙上的：墙矮，挂得也低些
      const floor = o.base * TILE, mid = floor - 26, half = (o.tall || 28) / 2;
      o.box = [mid - half, mid + half]; o.span = [Math.min(o.box[0], mid - 12), floor - 1]; o.foot = o.base + 0.01;      // 比墙靠前一丁点
      return o;
    }
    const foot = (o.base - 2) * TILE, up = foot + 4 - H.TOP(rows), mid = foot - 5 - (1 - o.y) * H.ROW, half = (o.tall || 28) / 2, near = Math.max(half, 12);
    o.box = o.on === 'beam' ? [up, up + 15] : o.h > 1 ? [foot + 26 - o.tall, foot + 26] : [mid - half, mid + half];      // 占两排的是落地窗，底边坐在护墙板上
    o.span = o.on === 'beam' ? o.box : [Math.min(o.box[0], mid - near), o.y + o.h > 1.5 ? foot + 32 : mid + near];
    return o;
  };
  /** 朝北那张图上的一件，换到眼下看着的这一面；挂在别的墙上的看不见，是 null。at 是存档里的那个位置。part 是它挂着的那道隔墙，不写就照存档里的。 */
  function onto(f, o, part) {
    const at = { x: o.x, y: o.y, r: o.r || 0 }, b = hung(o) && (part || G.Decor.slab(G.state, o.room)), q = b ? f.mount(o, b) : hung(o) ? f.hang(o) : f.rect(o);
    if (o.room) at.room = o.room;
    if (!q) return null;
    Object.assign(o, q, { at });
    if (b) { const t = f.rect(b); o.edge = [t.x * TILE + 1, (t.x + t.w) * TILE - 1]; }      // 画得比格子宽的，别探出隔墙两头
    if (hung(o)) return Object.assign(o, { r: 0 });
    o.r = Sp.r(o.id || o.kind, at.r, f.v);
    const inn = inside(f.rooms, o.x + o.w / 2, o.y + o.h / 2);
    o.out = !!(inn && inn.out);
    if (o.back) o.flue = !inn ? '' : o.y === inn.y ? 'back' : o.x === inn.x ? 'left' : o.x + o.w === inn.x + inn.w ? 'right' : '';      // 烟管从挨着的那道墙出去：后头的、左边右边的；挨着跟前那道的，直着往上走
    return o;
  }
  /** 当它就摆在屋里，换到眼下这一面看是什么样；挂在别的墙上的看不见，是 null。写法同 map.objects，坐标给存档里的；part 同上。 */
  H.onto = (o, part) => { const q = onto(H.map.frame, o, part); return q && hung(q) ? H.hang(q, H.map.rows) : q; };
  /** (x, y)（格）在不在 q 这一间里；在哪一间，墙里、门洞里、屋外是 undefined。 */
  H.within = (q, x, y) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h;
  const inside = (H.roomAt = (rooms, x, y) => rooms.find((q) => H.within(q, x, y)));
  /** 照着格子图搭一遍第 v 面，不说就是眼下这一面。open 是从门口走得到的格子，frame 是坐标怎么换。 */
  function build(s, v = Sp.view(s)) {
    G.Decor.pierce(s);
    const p = G.Decor.plan(s), seen = G.Decor.flood(p), f = Sp.frame(p, v, H.doors(s)), { w, h, rooms, gates, doors } = f, layer = () => new Uint8Array(w * h);
    const map = { w, h, rows: p.rows, rooms, gates, doors, frame: f, terrain: layer().fill(T.FLOOR), zone: layer(), deck: layer(), blocked: layer().fill(1), slow: layer(), open: layer(), objects: [], lights: [] };
    const copy = (x, y) => { const q = f.rect({ x, y, w: 1, h: 1 }), k = y * p.w + x; for (let j = q.y; j < q.y + q.h; j++) for (let i = q.x; i < q.x + q.w; i++) { map.blocked[j * w + i] = p.grid[k]; map.open[j * w + i] = seen[k]; } };
    for (const q of p.rooms) for (let y = 2; y < p.h - 1; y++) for (let x = q.x; x < q.x + q.w; x++) copy(x, y);
    for (const g of p.gates) { copy(g.x, g.y); copy(g.x, g.y + 1); }
    for (const d of doors) map.blocked[d.y * w + d.x] = 0;
    map.objects = p.things.concat(p.items.map((q) => furn(s, q))).filter((o) => onto(f, o));
    for (const o of map.objects) {
      if (hung(o)) H.hang(o, p.rows);
      if (!o.act) continue;
      const near = G.Decor.around(o).filter((t) => map.open[t.y * w + t.x]);
      o.stands = near.length ? near : [closest(map, o.x + o.w / 2, hung(o) ? o.base + 0.5 : o.y + o.h / 2)];      // 跟前站不了人，就站在走得到的里头最近的那格
    }
    doors.forEach((at, i) => { if (map.open[at.inside.y * w + at.inside.x]) map.objects.push({ kind: 'door', act: 'door', solid: false, i, side: at.side, stands: [{ x: at.x, y: at.y }], x: at.x, y: at.y, w: 1, h: 1, tall: at.side === 'up' ? 26 : 0 }); });      // 朝南看，门开在后墙上，门板也点得着
    map.reach = rooms.filter((q, i) => i && map.open.some((v, k) => v && H.within(q, k % w, Math.floor(k / w))));      // 走得进去的厢房、院子
    light(map, s);
    return map;
  }
  /** 走得到的格子里，离 (x, y)（格）最近的。no 说不行的不算；一格都没有是 null。 */
  const closest = (H.closest = (map, x, y, no) => {
    let best = null, bestD = Infinity;
    map.open.forEach((v, i) => {
      const t = { x: i % map.w, y: Math.floor(i / map.w) }, d = v ? G.dist(t.x + 0.5, t.y + 0.5, x, y) : Infinity;
      if (d < bestD && !(no && no(t))) { bestD = d; best = t; }
    });
    return best;
  });
  /**
   * 屋里的灯：桌上的油灯、炉火、宫灯、亮着的心愿灯，和点着的家具；月洞门边、院门两边各有挂着的。
   * { x, y, r 照多远, id 是哪一盏，转到哪面都是这个名字, up 离地多高（像素）}
   */
  function light(map, s) {
    const add = (id, x, y, r, up) => map.lights.push({ id, x, y, r, up });
    map.lights = [];
    map.gates.forEach((g, i) => add('gate' + i, (g.x + g.w / 2) * TILE, g.w > 1 ? (g.y + g.h) * TILE - 34 : g.y * TILE - 6, 66, g.w > 1 ? 42 : 22));      // 门在后墙上的，灯笼挂在门洞两边
    for (const d of map.doors.slice(1)) for (const k of [-1, 1]) {
      const flat = d.side === 'down' || d.side === 'up', x = d.x + 0.5 + (flat ? k : 0), y = d.y + 0.5 + (flat ? 0 : k);
      add('door' + Math.floor(map.frame.unpt(x, y).x), x * TILE, y * TILE - 14, 44, 14);
    }
    for (const o of map.objects) {
      if (o.kind === 'table' || o.kind === 'heater') add(o.kind, (o.x + o.w / 2) * TILE, o.y * TILE, 62, o.h * 8);
      if (o.kind === 'palace') add(o.kind, (o.x + 0.5) * TILE, (o.y - 0.5) * TILE, 58, 16);
      if (o.kind === 'lamps') G.Tale.hopes(s).forEach((h, i) => { if (h.day) add('hope' + i, o.x * TILE + 4 + i * 9.35, o.span[1] - 6, 22, o.base * TILE - o.span[1] + 6); });      // 点亮的那几盏
      if (o.lamp && G.Decor.lit(o.put)) { const y = (o.y + o.h) * TILE - 10 - o.tall / 2; add('furn' + o.i, (o.x + o.w / 2) * TILE, y, o.lamp, (hung(o) ? o.base : o.y + o.h / 2) * TILE - y); }
    }
  }
  /** 一件摆出来的家具，写成地图上的东西。 */
  function furn(s, q) {
    const f = G.FURNITURE[q.id];
    return { kind: 'furn', act: f.use ? 'furn' : '', id: q.id, i: q.i, on: q.on, put: s.home.put[q.i], x: q.x, y: q.y, w: q.w, h: q.h, r: q.r, room: q.room, tall: f.tall, lamp: f.lamp || 0, part: !!f.part, n: 0, t: 99 };
  }
  /** 屋里变了（摆了家具、盖大了）：照着重搭一遍，人站的地方不动。 */
  H.refresh = () => {
    if (!H.inside) return;
    H.map = build(G.state);
    H.seat = null;
    G.HomeFolk.settle();
    const p = G.player, t = G.Actor.tileOf(p);
    if (H.map.open[t.y * H.map.w + t.x]) return;
    const at = closest(H.map, t.x + 0.5, t.y + 0.5);
    G.Actor.place(p, at.x, at.y);
  };
  const thing = (act) => H.map.objects.find((o) => o.act === act);
  /** 这样东西挂在别的墙上，眼下看不见：写成一样「先转过去」的，behind 是在哪面墙上。看得见、收起来了的是 undefined。 */
  const behind = (act) => { const o = H.layout(G.state).find((t) => t.act === act && hung(t) && !t.off), p = G.player; const v = o && G.Decor.faces(G.state, o); return o && v !== H.map.frame.v ? { act, behind: v, x: p.x / TILE - 0.5, y: p.y / TILE - 3, w: 1, h: 1 } : undefined; };

  /** 屋里管这件事的那样东西；挂在别的墙上的，见 behind。 */
  H.aim = (act) => thing(act) || behind(act);

  // ---------- 转着看 ----------

  const FLING = 0.25;                 // 松手那会儿的劲头，再往前带这么久（秒）
  let grip = false;                   // 手指正按着滑
  /** 画面比眼下这一面多转了几面：正的往右手边。手指正滑着、刚按了圆钮还没转到的时候才不是 0；走路、点东西一直照着眼下这一面，它总是离画面最近的。 */
  H.sway = 0;
  const upright = () => { H.sway = 0; grip = false; };
  let sides = {};                     // 看过一眼的别的面，屋里没变就留着：of 是照着哪张搭的
  /** 第 v 面是什么样：人和东西都不动，只看一眼。写法同 H.map。 */
  H.side = (v) => {
    v = ((v % 4) + 4) % 4;
    if (v === H.map.frame.v) return H.map;
    if (sides.of !== H.map) sides = { of: H.map };
    return sides[v] || (sides[v] = build(G.state, v));
  };
  /** 手指又滑过去 k 面（带小数，正的往右手边转）：滑过一半，就算转到下一面了。 */
  H.slide = (k) => {
    if (!H.inside || H.asleep || H.waking > 0) return;
    grip = true;
    H.sway += k;
    while (Math.abs(H.sway) > 0.5) H.spin(Math.sign(H.sway));
  };
  /** 松手：停在近的那一面；正往哪边甩（speed，一秒几面），就再转过去一面。 */
  H.settle = (speed) => {
    if (!grip) return;
    grip = false;
    const to = G.clamp(Math.round(H.sway + speed * FLING), -1, 1);
    if (to) H.spin(to);
  };
  /** 没按着的时候，画面一点点转正。每一帧叫一回。 */
  H.ease = (dt) => { if (!grip && H.sway) { const n = Math.abs(H.sway), to = n - (8 * n + 0.7) * dt; H.sway = to > 0 ? to * Math.sign(H.sway) : 0; } };

  /** 整间屋转一面：d 是 1（镜头往右手边转）或 -1。人和东西都在原处。返回转到了哪面。 */
  H.spin = (d) => H.face((Sp.view(G.state) + d + 4) % 4, d);
  /** 转到看得见第 v 面墙。d 是从哪边转过去，不说就挑近的。 */
  H.face = (v, d) => {
    const old = H.map, from = old && old.frame;
    if (!H.inside || v === from.v) return Sp.view(G.state);
    const far = (v - from.v + 4) % 4, n = d < 0 || (!d && far === 3) ? far - 4 : far;      // 转几面，往哪边
    G.state.home.view = v;
    G.bus.emit('home:turning', {});                        // 画面趁这会儿把转以前的样子留下来
    H.map = build(G.state);
    const to = H.map.frame, pt = (x, y) => { const q = from.unpt(x, y); return to.pt(q.x, q.y); };
    const same = (o) => o && H.map.objects.find((q) => q.kind === o.kind && q.i === o.i);
    const tile = (t) => { const q = pt(t.x + 0.5, t.y + 0.5); return { x: Math.floor(q.x), y: Math.floor(q.y) }; };
    /** 走动的人跟着换：站哪儿、脸朝哪边、走到一半的路。 */
    const actor = (a) => {
      const q = pt(a.x / TILE, a.y / TILE);
      a.x = q.x * TILE; a.y = q.y * TILE; a.dir = Sp.dir(Sp.undir(a.dir, from.v), v);
      if (a.path) a.path = a.path.map(tile);
    };
    for (const o of old.objects) { const q = o.kind === 'furn' && same(o); if (q) { q.n = o.n; q.t = o.t; } }
    const p = G.player, it = p.intent;
    actor(p);
    if (H.seat) { H.seat = same(H.seat); p.dir = G.Decor.face(H.seat); }
    if (it && it.type === 'use') { const o = it.obj.live ? it.obj : same(it.obj); if (o) p.intent = { type: 'use', obj: o, stand: tile(it.stand) }; else { G.Actor.stop(p); p.intent = null; } }
    G.HomeFolk.turn({ actor, same, tile, pt });
    H.sway -= n;                                           // 画面还在原来那面，慢慢转过来
    G.bus.emit('home:spin', { view: v, n });
    return v;
  };
  /** 从床的哪边下来：右手边靠下最好，走不到就换一边。 */
  const bedside = H.bedside = () => { const b = thing('bed'), far = (t) => G.dist(t.x, t.y, b.x + b.w, b.y + 1); return b.stands.slice().sort((p, q) => far(p) - far(q))[0]; };

  /** 进到屋里，站在 where 说的那一格。 */
  function step(where, dir) {
    const p = G.player;
    H.inside = true; H.asleep = false; H.waking = 0; H.seat = null;
    upright();
    H.map = build(G.state);
    const at = where();
    G.Actor.place(p, at.x, at.y);
    p.dir = dir;
    p.boost = H.map.rooms.length > 1 ? QUICK : 1;
    p.intent = p.queued = p.afterServe = p.act = null;
  }

  H.reset = () => {
    H.inside = false; H.asleep = false; H.waking = 0; H.map = null; H.seat = null;
    upright();
    G.HomeFolk.clear();
    G.bus.off('rest:end', rested); G.bus.on('rest:end', rested);
  };
  /** 歇到点了，从躺椅上起来。 */
  function rested() { if (H.seat && G.FURNITURE[H.seat.id].use === 'rest') H.seat = null; if (H.inside) G.HomeFolk.later(G.state); }
  /** 刚到早上，还没出过门。 */
  H.morning = (s) => s.clock === G.DAY_START;

  /** 早上在床上醒来。头一回先放开场，放完再醒。 */
  H.wake = () => {
    step(bedside, 'down');
    if (G.state.tale.from) rise(); else G.Tale.begin(G.state, rise);
  };
  function rise() {
    if (!H.inside) return;                        // 开场还没放完就换了一局
    H.waking = WAKE;
    G.bus.emit('home:wake', { day: G.state.day, rested: G.state.daily.rested });
    G.Decor.wake(G.state);
    G.HomeFolk.wake(G.state);
  }
  /** 天黑了，店也不开着：该睡了。 */
  const bedtime = (s) => s.clock >= EVENING && !s.open;
  /** 从门口进屋。该睡了就自己走到床边。 */
  H.enter = () => {
    step(() => H.map.doors[0].inside, Sp.dir('up', Sp.view(G.state)));
    G.HomeFolk.come(G.state);
    G.bus.emit('home:enter', {});
    if (bedtime(G.state)) H.visit(thing('bed'));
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

  /** 还赖在床上、还坐着，就马上起来。 */
  const up = (H.up = () => { H.waking = 0; H.seat = null; });

  function go(x, y, mark) {
    const p = G.player, { w, h } = H.map, t = G.Map.nearestWalkable(H.map, G.clamp(Math.floor(x / TILE), 0, w - 1), G.clamp(Math.floor(y / TILE), 0, h - 1), w);
    if (!t || !G.Actor.goTo(p, H.map, t.x, t.y)) return 'blocked';
    p.intent = { type: 'move' };
    if (mark) G.bus.emit('tap:move', { x: t.x * TILE + 8, y: t.y * TILE + 8 });
    return 'move';
  }
  H.pick = (x, y, pad) => G.Map.pickObject(H.map, x, y, pad);
  H.visit = (o) => {
    if (!o) return 'none';
    if (o.behind != null) { H.face(o.behind); return H.visit(thing(o.act)); }          // 挂在别的墙上：先转过去
    up();
    if (o.act === 'decorate') { G.bus.emit('decor:open', {}); return 'open'; }      // 大按钮上那句「布置小屋」
    if (o.act === 'room') return go((o.x + 0.5) * TILE, (o.y + 0.5) * TILE, true);
    if (o.away) { interact(o); return 'open'; }                                    // 收起来了的：不用走过去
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
    for (const o of H.map.objects) if (o.t != null) o.t += dt;
    G.HomeFolk.update(dt);
    if (H.waking > 0) { H.waking = Math.max(0, H.waking - dt); return; }
    if (p.steer) { p.intent = null; H.seat = null; }
    if (H.seat) return;
    const to = p.steer && Sp.tilt(p.steer.x, p.steer.y, H.sway);      // 屋子转到一半，也往屏幕上推的那边走
    const r = to ? G.Actor.steer(p, H.map, to.x, to.y, dt) : G.Actor.update(p, H.map, dt);
    const at = G.Actor.tileOf(p), it = p.intent, q = unseen(G.state);
    if (q && H.within(q, at.x, at.y)) { G.state.flags['in_' + q.id] = true; G.bus.emit('home:room', { id: q.id, name: q.name, text: q.text }); }
    if (H.map.doors.some((d) => d.x === at.x && d.y === at.y)) return H.leave();
    if (!it || r === 'moving' || p.moving) return;
    p.intent = null;
    if (it.type === 'use' && at.x === it.stand.x && at.y === it.stand.y) interact(it.obj);
  };

  const BEDTIME = 17;                                 // 几点以后，站在床边动作键才是「睡觉」；早了也能直接点床
  const LABELS = {
    bed: '睡觉', calendar: '看年历', window: '看窗外', medals: '看牌匾', lots: '竹签', table: '小桌', basket: '猫窝', trophy: '看大鱼',
    plant: '看看花', shelf: '鱼册', heater: '暖炉', hopes: '心愿灯', palace: '宫灯', wardrobe: '换衣裳', door: '出门', seaview: '看海', guest: '打招呼', well: '打水', persimmon: '看看树',
  };
  /** 动作键：身边最近的那样东西。没有返回 null。 */
  H.near = () => {
    const p = G.player;
    if (H.seat) return { kind: 'thing', label: '起来', target: { act: 'up', x: H.seat.x, y: H.seat.y, w: H.seat.w, h: H.seat.h, tall: H.seat.tall } };
    let best = null, bestD = 26;                       // 站在它的站位上，或者差半步
    for (const o of H.map.objects) {
      if (!o.act || !o.stands || o.part || (o.act === 'bed' && G.state.clock < BEDTIME) || (o.act === 'trophy' && !H.biggest(G.state))) continue;      // 早上刚起来，不催人再躺下；还没挂上鱼的空板、光光的隔墙也不提
      for (const t of o.stands) {
        const d = G.dist(p.x, p.y, t.x * TILE + 8, t.y * TILE + 8) + (o.act === 'door' ? 0 : 1) + (o.tall > 20 || hung(o) ? 3 : 0);
        if (d < bestD) { bestD = d; best = o; }
      }
    }
    return best && { kind: 'thing', label: best.act === 'furn' ? G.FURNITURE[best.id].label : best.act === 'cat' ? '摸摸' + best.who.name : best.act === 'guest' && best.who.id === 'zhou' && G.Zhou.panel && G.Zhou.warm() ? '给他换身衣裳' : LABELS[best.act], target: best };
  };
  /** 刚接出来、还没进去过，又走得进去的那一间。 */
  const middle = (q) => ({ x: q.x + (q.w >> 1), y: q.y + (q.h >> 1) + 1 });
  const unseen = (s) => H.map.reach.find((q) => !s.flags['in_' + q.id]);
  /** 不管站得正不正，当场就用。 */
  H.use = (o) => {
    if (o.act === 'door') return H.leave();
    up();
    if (o.act === 'up') return;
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
    if (!o.away) G.Actor.face(p, (o.x + o.w / 2) * TILE, (o.y + o.h / 2) * TILE);
    switch (o.act) {
      case 'bed': open('sleep'); break;
      case 'calendar': open('plan'); break;
      case 'medals': open('plan'); break;
      case 'hopes': open('hopes'); break;
      case 'lots': open('cards'); break;
      case 'table': {
        const note = G.Booking.today(s);
        if (G.Tale.mail(s)) open('letter');
        else if (G.Zhou.panel && G.Zhou.mail(s)) open('zhoumail');
        else if (G.Booking.offer(s).length) open('book');
        else if (note && !note.state) say(`${note.at} 点，${note.who}来 ${note.n} 位，都吃${G.RECIPES[note.dish].name}`);
        else if (s.tale.read) open('letter', { i: s.tale.read - 1 });
        else if (G.Album.open(s)) open('album');
        else say('桌上空着，明天早上再来看看');
        break;
      }
      case 'window': say(`窗外${SKY[G.Year.sky(s)]}`); break;
      case 'basket':
        if (!G.Cats.nest(s, (o.x + 0.5) * TILE, (o.y + 0.5) * TILE)) say(!s.cat.home ? '空着的窝，要是有只猫就好了' : `窝里一个圆圆的坑，还热着。猫${G.HomeFolk.cat ? '上院子里去了' : '都在客栈里玩呢'}`);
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
      case 'seaview': say(SEA[Math.min(3, Math.floor((s.clock - 6) / 4.5))]); break;
      case 'well': say(WELL[o.n = ((o.n || 0) + 1) % WELL.length]); G.bus.emit('home:touch', { kind: 'well', x: (o.x + 1) * TILE, y: (o.y + 1) * TILE }); break;
      case 'persimmon': say(shake(s, o)); break;
      case 'furn': play(o); break;
      case 'guest': G.HomeFolk.chat(o); break;
      case 'cat': G.HomeFolk.stroke(o); break;
      default: break;
    }
  }
  const WELL = ['桶放下去，咚的一声，半天才到底', '井水冰手，洗把脸就醒了', '井里也有个月亮，捞不上来'];
  const TREE = { spring: '开了一树小黄花，不凑近看不见', summer: '果子还青着，咬一口涩三天', autumn: '够得着的摘完了，高处的留给鸟', snow: '叶子掉光了，剩几个柿子挂着雪' };
  const RIPE = 2;                     // 秋天一天能摘几个柿子
  /** 柿子树：秋天一天摘一回，别的时候看看。返回说哪句。 */
  function shake(s, o) {
    const look = G.Year.look(s);
    if (look !== 'autumn' || s.daily.decor.tree) return TREE[look] || TREE.summer;
    s.daily.decor.tree = 1;
    s.inv.persimmon = (s.inv.persimmon || 0) + RIPE;
    G.bus.emit('home:touch', { kind: 'persimmon', x: (o.x + 0.5) * TILE, y: o.y * TILE - 30, n: RIPE });
    return `够得着的摘了 ${RIPE} 个，软的，揣兜里要当心`;
  }
  const SEA = ['海面刚亮，头一条船已经出去了', '海蓝得发亮，看得见灯塔', '日头往海里落，帆都成了金的', '黑漆漆的海上，漂着几点灯'];      // 落地窗外，一个时辰一样

  // ---------- 家具 ----------

  /** 碰一下家具：坐上去、点着、动一阵、开面板、说一句。画面和声音听 decor:use。 */
  function play(o) {
    const s = G.state, p = G.player, f = G.FURNITURE[o.id];
    const taken = G.HomeFolk.on(o);
    if (f.use === 'open') { G.bus.emit('ui:open', Object.assign({}, f.open)); return; }
    if (taken && !G.HomeFolk.roomy(o) && (f.use === 'sit' || f.use === 'rest')) { G.bus.emit('toast', { text: `${taken.name}正坐着呢，${taken === H.guest ? '让客人先坐' : '换一张吧'}`, kind: 'info' }); return; }
    const lit = f.use === 'flip' ? G.Decor.flip(s, o.i) : null, n = lit === null ? o.n : lit ? 0 : 1;      // 点着说头一句，熄了说第二句
    o.n++; o.t = 0;
    if (lit !== null) light(H.map, s);
    const got = G.Decor.daily(s, o.id);
    G.bus.emit('decor:use', { id: o.id, use: f.use, how: f.how || '', n: o.n, lit, got, x: (o.x + o.w / 2) * TILE, y: hung(o) ? o.span[0] + 14 : (o.y + o.h) * TILE - 8 - o.tall });
    const nap = f.use === 'rest' && !!G.Sim.rest;
    if (nap) G.Sim.rest();                                                            // 歇到开门。歇不了（没到时候、店里有客人）它自己说为什么，人就只是躺一躺
    if (f.use === 'sit' || f.use === 'rest') { H.seat = o; p.dir = G.Decor.face(o); }
    const text = !nap && (got ? f.given : G.Decor.line(s, o.id, n));
    if (text) G.bus.emit('toast', { text, kind: 'info' });
  }

  /** 抓过的最大一条鱼：{ sp, cm }；还没有返回 null。 */
  H.biggest = (s) => Object.keys(s.records).reduce((best, sp) => (!best || s.records[sp] > best.cm ? { sp, cm: s.records[sp] } : best), null);

  /** 屋里现在该做的事，格式和 Sim.guide() 一样；label 直接写在大按钮上。 */
  H.guide = () => {
    const s = G.state, fresh = unseen(s);
    const [act, label] = bedtime(s) ? ['bed', G.Tale.due(s) ? '他今晚就到' : '上床睡觉']
      : G.Tale.mail(s) ? ['table', '看看桌上的信'] : G.Zhou.panel && G.Zhou.mail(s) ? ['table', '看看他的回话']
      : !s.flags.hopes && G.Year.nth(s) >= 2 ? ['hopes', '看看墙上的灯']
      : fresh ? ['room', fresh.ask]                                                   // 只提这一回，天天有的往后放
      : G.Booking.offer(s).length ? ['table', '看看桌上的条子']
      : s.lots > 0 && !G.Cards.live(s).length ? ['lots', '抽一支签']
      : s.day >= 4 && !s.wear.seen && thing('wardrobe') ? ['wardrobe', '看看新来的衣橱']
      : !s.flags.decor && !G.Decor.wait(s) ? ['decorate', '布置小屋'] : ['door', '出门'];
    const p = G.player, near = (q) => G.dist(p.x, p.y, (q.x + 0.5) * TILE, q.y * TILE);
    const o = (act === 'room' ? Object.assign({ act, w: 1, h: 1 }, middle(fresh)) : act === 'door' ? H.map.objects.filter((q) => q.act === act).sort((a, b) => near(a) - near(b))[0] : H.aim(act)) || { act, away: true, x: 5, y: 4, w: 1, h: 1 };      // 门有两扇，说最近的那扇
    return { x: (o.x + o.w / 2) * TILE, y: o.span ? o.span[1] + 17 : o.y * TILE + 8, label, obj: o };
  };
})(globalThis.G = globalThis.G || {});
