// 画面的底子：画布多大、镜头对着哪儿、地面、一队东西怎么按前后摆上去，还有村里、镇上的一帧按什么次序画。
// world 是低分辨率像素画布（整数倍放大），fx 是设备分辨率的叠加层，只画文字。
// 各画一摊的在旁边：fx 冒的字和火花，folk 人和气泡，light 天色，water 水里河上，sea 海上，home 小屋里，lodge 小馆，works 工地和机器，dress 过节的打扮，trip 镇上。
(function (G) {
  'use strict';

  const R = (G.Render = {});
  const TILE = G.TILE, PAL = G.PAL, S = G.Sprites, Px = G.Px;
  const world = document.getElementById('world'), fx = document.getElementById('fx'), wg = (R.wg = world.getContext('2d'));
  Px.lighten(world);
  const cam = (R.cam = { x: 0, y: 0 });       // 画面左上角在世界里的哪儿（逻辑像素）
  const list = (R.list = []);                 // 这一帧要按前后排的东西
  const inset = (R.inset = { top: 0, bottom: 0, left: 0, right: 0 });      // 四边挡住多少（逻辑像素）：顶栏、下头的按钮、左边的摇杆、右边的按钮
  R.time = 0;                                 // 画了几秒
  R.w = R.h = 0;                              // 画面多大（逻辑像素）
  R.scale = R.unit = 1;                       // 一个逻辑像素占几个 CSS 像素、几个设备像素
  R.pad = null;                               // 布置小屋的时候：四边让出来多少 t r b l（CSS 像素），凑近 k 倍，正中对着屋里的 (x, y)，on 是正看着哪一间（占的范围）；平常是 null

  // ---------- 别的模块往一帧里加东西 ----------
  R.under = [];                               // 铺在地上、踩在脚下的：fn(wg, cam, time, dt)
  R.actors = [];                              // 人：fn(queue)
  R.things = [];                              // 要按前后排的：fn(add, env)
  R.overlays = [];                            // 盖在上头、天黑了跟着变暗的：fn(wg, cam, time, dt)
  R.signs = [];                               // 画在夜色上头的小牌子：fn(wg, cam, time)
  R.rooms = [];                               // 小屋里头的：fn(wg, cam, time, 是不是盖在家具上头)
  R.gazes = [];                               // 在村里哪一块待着，镜头不跟人，对着那儿看：fn() → { x, y }（世界里），不归它管就是 null。进出都慢慢挪过去
  R.lead = R.perch = null;                    // 镇上，镜头离主角多远（滑坡的时候往前带）；老板娘坐在什么上头，见 view/outing.js

  // ---------- 尺寸 ----------
  const FAR = 0.72;                           // 海上看得远：画面缩到陆上的几成
  const ZOOM = [0.5, 1.6];
  let baseK = 7;                              // 不放大不缩小时，一个逻辑像素占几个设备像素
  const reach = () => (G.Town.at === 'sea' ? FAR : 1);
  const glass = { W: 0, H: 0, dpr: 1 };       // 画布多宽多高（CSS 像素），一个 CSS 像素是几个设备像素

  /**
   * 布置小屋的时候，map 这一面放多大。on 是正看着哪一间占的范围，没有就照凑近的 k 倍看整个地方。返回 { k, unit 一个逻辑像素占几个设备像素 }。
   * 1 倍是整个地方都看得见：放整数倍，边上切掉一丝墙不要紧；一个逻辑像素占不到一个 CSS 像素的，就不讲究整数了。最近凑到平常那么大，一格不小于 44（CSS 像素），手指点得准
   */
  function sized(map, on, k) {
    const p = R.pad, { W, H, dpr } = glass, room = (q) => [(W - p.l - p.r) * dpr / q.w, (H - p.t - p.b) * dpr / q.h], u = Math.min(...room(G.Room.box(map)));
    const whole = Math.floor(u * 1.08) >= dpr ? Math.floor(u * 1.08) : u, most = Math.max(whole, baseK, Math.ceil(44 * dpr / TILE));
    if (on) {                                                   // 看一间：比整个地方大一号，不小于一倍半；又高又窄的（侧着看的屋子）装不下，露出六成，上下拖着看。只有一间的，整间装得下就不凑近
      const [a, b] = room(on);
      k = on.one && whole >= dpr ? 1 : Math.max(Math.round(Math.min(a, b) - 0.2), Math.floor(whole) + 1, Math.floor(Math.min(a, b / 0.58, 1.5 * dpr))) / whole;
    }
    k = G.clamp(k, 1, most / whole);
    return { k, unit: k > 1 ? Math.max(Math.ceil(whole), Math.round(whole * k)) : whole };
  }

  R.resize = () => {
    const box = world.parentElement.getBoundingClientRect(), W = box.width, H = box.height;
    if (W < 2 || H < 2) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), mapW = G.map.w * TILE, mapH = G.map.h * TILE;
    Object.assign(glass, { W, H, dpr });
    baseK = Math.max(1, Math.round((G.clamp(Math.min(W, H) / 10, 36, 56) / TILE) * dpr));
    // 屏幕特别大、或者缩得太小时，别让画面比地图还宽
    R.unit = Math.max(1, Math.round(baseK * R.zoom() * reach()), Math.ceil((W * dpr) / mapW), Math.ceil((H * dpr) / mapH));
    if (R.pad && G.Home.inside) { const q = sized(G.Home.map, R.pad.on, R.pad.k); R.pad.k = q.k; R.unit = q.unit; }
    world.style.imageRendering = R.unit % 1 ? 'auto' : '';
    R.scale = R.unit / dpr;
    R.w = Math.ceil(W / R.scale); R.h = Math.ceil(H / R.scale);
    if (!R.pad) { R.w = Math.min(mapW, R.w); R.h = Math.min(mapH, R.h); }
    const [top, bottom, left, right] = W > H && H <= 520 ? [46, 56, 110, 208] : W >= 700 && H >= 700 ? [52, 100, 148, 124] : [84, 96, 0, 0];
    Object.assign(inset, { top: Math.round(top / R.scale), bottom: Math.round(bottom / R.scale), left: Math.round(left / R.scale), right: Math.round(right / R.scale) });
    world.width = R.w; world.height = R.h;
    world.style.width = R.w * R.scale + 'px';
    world.style.height = R.h * R.scale + 'px';
    wg.imageSmoothingEnabled = false;
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
    fx.style.width = W + 'px'; fx.style.height = H + 'px';
  };
  /** 窗口换了大小、屏幕转了个方向（等它转完），就叫 fn。 */
  R.onResize = (fn) => { window.addEventListener('resize', fn); window.addEventListener('orientationchange', () => setTimeout(fn, 250)); };
  /** 和画面一样大的一层，灯影和雾先在上头画好：c 还合适就接着用，不合适换一张。 */
  R.sheet = (c) => (c && c.width === R.w && c.height === R.h ? c : Px.make(R.w, R.h, true));

  /** 屏幕上的点（CSS 像素）换成世界里的逻辑像素。 */
  R.toWorld = (x, y) => { const box = world.getBoundingClientRect(); return { x: cam.x + (x - box.left) / R.scale, y: cam.y + (y - box.top) / R.scale }; };
  /** 画面放大几倍。给了数就改成那么多，记在设置里。 */
  R.zoom = (z) => {
    const set = G.state.settings;
    if (z != null) {
      set.zoom = G.clamp(z, ZOOM[0], ZOOM[1]);
      if (Math.max(1, Math.round(baseK * set.zoom * reach())) !== R.unit) R.resize();
    }
    return set.zoom || 1;
  };
  /** 布置小屋的时候整间屋一起看，pad 是四边让出来多少（凑近了的照旧凑着）；不给就回到跟着人走。 */
  R.frame = (pad) => { R.pad = pad ? Object.assign(R.pad || { k: 1, x: 0, y: 0 }, pad) : null; R.resize(); };
  /** 布置的时候看一间：span(map) 是它在那一面占的范围（世界里），one 是只有这一间；不给就是整个地方。 */
  R.show = (span) => { const p = R.pad; p.span = span; p.on = span ? span(G.Home.map) : null; p.k = 1; R.resize(); aim(); };
  /** 布置的时候凑近看：放大到 k 倍，屏幕上 (cx, cy) 底下的那一点不动。 */
  R.near = (k, cx, cy) => {
    const p = R.pad, at = R.toWorld(cx, cy);
    p.on = null; p.k = k; R.resize(); aim();
    const now = R.toWorld(cx, cy);
    p.x += at.x - now.x; p.y += at.y - now.y;
    aim();
  };
  /**
   * 布置的时候镜头在哪：对着 (x, y)，不出屋子；整间都看得见就摆在让出来的那块正中。看一间（on）看不全的，先看后墙那头。
   * scale 是放多大（见 R.scale）。返回 { x, y 对着哪儿, left, top 画面左上角 }。
   */
  function aimed(map, on, x, y, scale) {
    const p = R.pad, b = G.Room.box(map), k = 1 / scale, w = Math.ceil(glass.W / scale) - (p.l + p.r) * k, h = Math.ceil(glass.H / scale) - (p.t + p.b) * k;
    const mid = (at, lo, size, room) => (size <= room ? lo + size / 2 : G.clamp(at, lo + room / 2 - 6, lo + size - room / 2 + 6));
    if (on) { x = on.x + on.w / 2; y = on.h > h ? on.y + Math.min(24, (on.h - h) / 2) + h / 2 : on.y + on.h / 2; }
    x = mid(x, b.x, b.w, w); y = mid(y, b.y, b.h, h);
    return { x, y, left: Math.round(x - w / 2 - p.l * k), top: Math.round(y - h / 2 - p.t * k) };
  }
  function aim() { const p = R.pad, q = aimed(G.Home.map, p.on, p.x, p.y, R.scale); p.x = q.x; p.y = q.y; cam.x = q.left; cam.y = q.top; }

  // ---------- 镜头 ----------
  const TILT = 46;                            // 站在小馆门前，镜头最多往上抬多少，好看见整栋楼
  const NORTH = 48;                           // 地图上沿外头还能再往上看多少（逻辑像素）
  const TOP_BAR = 76, FOOT = 96, KEYS = 240;  // 在屋里：上头顶栏、下头大按钮占的高度（CSS 像素）；竖着拿的时候，那几个按钮一直占到多高
  const pan = { x: 0, y: 0 };                 // 拖着看别处：镜头离主角多远（逻辑像素）
  const glide = { x: 0, y: 0 };               // 上楼下楼那一下，镜头慢慢挪过去：还差多远
  let held = false, homing = false;           // 手指还拖着画面；正回到主角身边
  let off = 0;                                // 镜头现在离主角平时的样子差多远
  let eye = { x: 0, y: 0 };                   // 上一帧镜头对着哪儿
  let tilt = 0;                               // 正往上抬着多少
  let lean = 0, spot = null;                  // 正对着哪一块看（R.gazes），挪过去几成了

  /** 拖着画面看别处：手指挪了 (dx, dy)（CSS 像素）。 */
  R.look = (dx, dy) => {
    const at = R.pad || pan;
    at.x -= dx / R.scale; at.y -= dy / R.scale;
    if (at === pan) { held = true; homing = false; } else at.on = null;
  };
  /** 手指松开了：站着不动就停在那儿看，一走动镜头就回来。 */
  R.letGo = () => { held = false; };
  /** 回到主角身边。 */
  R.back = () => { homing = true; };
  /** 看别处看出去多远（格）。 */
  R.away = () => off / TILE;
  /** 画面里比地图上高多少：二楼画得高一截，拱桥的桥面也是。 */
  const lift = (R.lift = (a) => (a.floor === 2 ? G.Inn.LIFT : G.Outing.rise(a)));

  /** 镜头看得到哪儿为止（世界里）：[左, 上, 右, 下]。镇子最上面几行就是远景，不用再往上看；屋里（map 是哪一面）连顶栏、按钮挡住的那截一起算。 */
  function edges(map) {
    if (!map) return [0, G.Town.at ? 0 : -Math.min(NORTH, inset.top), G.map.w * TILE, G.map.h * TILE];
    const b = G.Room.box(map), many = map.rooms.length > 1;      // 隔成几间的，两头和底下让出摇杆、按钮占的：走到角落里人也不压在它们底下
    return [b.x - 4 - (many && map.frame.v === 2 ? inset.left : 0), b.y - Math.round(TOP_BAR / R.scale), b.x + b.w + 4 + (many ? inset.right : 0), b.y + b.h + Math.round((many && R.h > R.w ? KEYS : FOOT) / R.scale)];
  }
  const DOORWAY = 28, SLIDE = 4;              // 门洞那头多看多少，好把门洞露全（逻辑像素）；过门洞的时候，几格里头滑到隔壁
  /**
   * 几间屋横着排的时候，横着对着哪儿：人在哪间就看哪间。那间连着两头摇杆、按钮占的，画面装得下就摆正中，装不下按人在里头走到了几成来挪；过门洞那几步，滑到隔壁去。
   * t 是人站在第几格（带小数），返回画面正中对着的 x。只看人站在哪儿，进屋、醒来、换了一局就直接在那儿了。
   */
  function across(rooms, t) {
    const view = ({ x, w }) => { const lo = x * TILE - Math.max(DOORWAY, inset.left), hi = (x + w) * TILE + Math.max(DOORWAY, inset.right), k = G.clamp((t - x) / w, 0, 1); return hi - lo > R.w ? lo + R.w / 2 + (hi - lo - R.w) * k : (lo + hi) / 2; };
    return rooms.slice().sort((a, b) => a.x - b.x).reduce((at, q, i) => { const k = i ? G.clamp((t - q.x + 0.5) / SLIDE + 0.5, 0, 1) : 1; return at + (view(q) - at) * k * k * (3 - 2 * k); }, 0);
  }
  /** 顶栏和按钮当中那块的正中，在画面里第几行。 */
  const middle = () => inset.top + Math.round((R.h - inset.top - inset.bottom) / 2);
  /** 屋里（map 是哪一面），人站在 (x, y)，镜头对着哪儿：比画面小就整间摆在正中，装不下就按人走到了几成来挪，走到墙边正好看到墙头；几间横着排的见 across。 */
  function indoors(map, x, y) {
    const [x0, y0, x1, y1] = edges(map), { w, h, rooms, frame } = map;
    return { x: rooms.length > 1 && !(frame.v % 2) ? across(rooms, x / TILE) : x0 + R.w / 2 + (x1 - x0 - R.w) * (x / TILE - 1) / (w - 2), y: y0 + middle() + (y1 - y0 - R.h) * (y / TILE - 2) / (h - 3) };
  }
  const keep = (v, lo, hi) => (hi < lo ? Math.round((lo + hi) / 2) : G.clamp(v, lo, hi));
  /** 对着 (x, y) 的时候，画面左上角在哪儿：不出 [x0, y0, x1, y1]。 */
  const corner = (x, y, [x0, y0, x1, y1]) => ({ x: keep(Math.round(x) - (R.w >> 1), x0, x1 - R.w), y: keep(Math.round(y) - middle(), y0, y1 - R.h) });
  /** 屋子转到 map 这一面停稳了，镜头在哪儿：{ unit 放多大（见 R.unit）, x, y 画面左上角, at 绕着哪儿转：她自己，或者正拖着看的那处 }。 */
  R.rest = (map) => {
    const { frame } = G.Home.map, to = (x, y) => { const q = frame.unpt(x / TILE, y / TILE), t = map.frame.pt(q.x, q.y); return [t.x * TILE, t.y * TILE]; }, p = R.pad;
    if (p) {
      const on = p.on && p.span(map), unit = on || p.k <= 1 ? sized(map, on, p.k).unit : R.unit, q = aimed(map, on, ...to(p.x, p.y), unit / glass.dpr);
      return { unit, x: q.left, y: q.top, at: [q.x, q.y] };
    }
    const [x, y] = to(G.player.x, G.player.y), e = indoors(map, x, y), off = G.Spin.tilt(pan.x, pan.y, frame.v - map.frame.v), c = corner(e.x + off.x, e.y + off.y, edges(map));
    return { unit: R.unit, x: c.x, y: c.y, at: [x + off.x, y + off.y] };
  };
  /** 这一帧镜头在哪：人站在没被顶栏和按钮挡住的那块的正中；ahead 是往前多看多少，海上朝着船头。屋里见 indoors，布置的时候看 R.pad。 */
  R.follow = (dt, ahead) => {
    if (R.pad && G.Home.inside) return aim();
    const me = G.player, more = ahead || glide, map = G.Home.inside && G.Home.map, ends = edges(map), mid = middle();
    tilt += (G.Lodge.facing() * TILT - tilt) * (1 - Math.exp(-dt * 4));
    eye = map ? indoors(map, me.x, me.y) : { x: me.x + more.x, y: me.y - lift(me) + more.y - Math.round(tilt) };
    const at = !G.Home.inside && !G.Town.at && R.gazes.reduce((q, fn) => q || fn(), null);
    if (at) spot = at;
    lean = G.clamp(lean + (at ? dt : -dt) * 2.5, 0, 1);
    if (lean) { const k = lean * lean * (3 - 2 * lean); eye.x += (spot.x - eye.x) * k; eye.y += (spot.y - eye.y) * k; }
    if (glide.x || glide.y) { const k = Math.exp(-dt * 10); glide.x = Math.abs(glide.x) < 0.5 ? 0 : glide.x * k; glide.y = Math.abs(glide.y) < 0.5 ? 0 : glide.y * k; }
    if (homing || (!held && me.moving)) {
      const k = Math.exp(-dt * 9);
      pan.x *= k; pan.y *= k;
      if (Math.hypot(pan.x, pan.y) < 0.6) { pan.x = pan.y = 0; homing = false; }
    }
    Object.assign(cam, corner(eye.x + pan.x, eye.y + pan.y, ends));
    if (held) { pan.x = cam.x + (R.w >> 1) - eye.x; pan.y = cam.y + mid - eye.y; }      // 拖到头了就停在头上，往回拖马上有反应
    const home = corner(eye.x, eye.y, ends);
    off = Math.hypot(cam.x - home.x, cam.y - home.y);
  };
  /** 画面正中、从上往下 k 成的地方（世界里）：到了一个地方，冒大字用。 */
  R.middle = (k) => { R.follow(0); return { x: cam.x + R.w / 2, y: cam.y + inset.top + (R.h - inset.top - inset.bottom) * k }; };
  /** 镜头不看别处了，直接落在人身上。 */
  const settle = () => { pan.x = pan.y = glide.x = glide.y = tilt = lean = 0; held = homing = false; };
  /** 换了一局、换了一张地图：没飘完的字、还在路上的船都不要了。dark：从一片黑里慢慢亮起来。 */
  R.reset = (dark) => {
    G.Water.sail = null; G.Fx.sweep(dark);
    settle();
    G.Lodge.reset();
    R.resize();
  };

  // ---------- 地面 ----------
  let village = null;                         // 村子的，整张铺一回；小馆扩建、换了季节就重铺，栈桥接长了只换木板
  R.ground = (map, look) => {
    if (!village || village.stage !== map.restaurant.stage || village.look !== look) village = G.Tiles.build(map, look);
    else if (village.pier !== map.pier.level) { village.deck = G.Tiles.deck(map, 0, 0, map.w, map.h); village.pier = map.pier.level; }
    return village;
  };
  /** 把一整张地图大小的底图画到画面上；地图上沿外头，拿最上面几行倒过来补。 */
  function lay(c, mirror) {
    const over = Math.max(0, -cam.y);
    wg.drawImage(c, cam.x, cam.y + over, R.w, R.h - over, 0, over, R.w, R.h - over);
    if (!over || !mirror) return;
    wg.save();
    wg.translate(0, over); wg.scale(1, -1);
    wg.drawImage(c, cam.x, 0, R.w, over, 0, 0, R.w, over);
    wg.restore();
  }

  const SPAN = 8;                             // 外镇的地图大，这么多格见方一块一块铺，铺过的留着，离开就都丢掉。块越小，趁空铺一块越不会卡住那一帧
  let field = null;                           // { town 哪一处, look 哪一季, lay 怎么铺（见 Tiles.plan）, bits: [{ x, y, w, h 从哪一格起、几格, g 铺好的 }] }
  const block = (q) => (q.g = field.lay(q.x, q.y, q.w, q.h));
  function blocks() {
    const map = G.map, bits = [], T = G.TownArt, look = T.look(map.town);
    if (field && field.town === map.town && field.look === look) return field.bits;
    for (let y = 0; y < map.h; y += SPAN) for (let x = 0; x < map.w; x += SPAN) bits.push({ x, y, w: Math.min(SPAN, map.w - x), h: Math.min(SPAN, map.h - y), g: null });
    field = { town: map.town, look, lay: G.Tiles.plan(map, T.ground(map.town, look)), bits };
    return bits;
  }
  /** 趁空铺一块还没铺的，离画面近的先来。坐车路上就开始铺，到了不用等。 */
  R.ahead = () => {
    if (!G.TownArt.of(G.map.town)) return;
    const gap = (q) => Math.hypot((q.x + q.w / 2) * TILE - cam.x - R.w / 2, (q.y + q.h / 2) * TILE - cam.y - R.h / 2);
    const next = blocks().filter((q) => !q.g).sort((a, b) => gap(a) - gap(b))[0];
    if (next) block(next);
  };
  /** 画面里看得见的那几块，没铺的当场铺；这一帧用不着赶，就趁空铺一块别处的。 */
  function around() {
    const list = blocks().filter((q) => onScreen(q.x * TILE, q.y * TILE, q.w * TILE, q.h * TILE)), lack = list.filter((q) => !q.g);
    lack.forEach(block);
    if (!lack.length) R.ahead();
    return list;
  }

  // ---------- 画笔 ----------
  const sx = (R.sx = (x) => Math.round(x) - cam.x);
  const sy = (R.sy = (y) => Math.round(y) - cam.y);
  const onScreen = (R.onScreen = (x, y, w, h) => x + w > cam.x - 4 && y + h > cam.y - 4 && x < cam.x + R.w + 4 && y < cam.y + R.h + 4);
  /** 世界里这一点现在看得见吗。 */
  R.sees = (x, y) => !G.Home.inside && onScreen(x - 8, y - 8, 16, 16) && G.Lodge.spot(x, y).x === x;

  const stamps = new Map(), ROOM = 96;        // 收着的小图，最多这么多张，满了先扔最早画的
  /** 画好一回就收着，往后照着贴。 */
  const stamp = (R.stamp = (key, w, h, draw) => {
    let c = stamps.get(key);
    if (c) return c;
    const b = Px.brush(w, h);
    draw(b);
    stamps.set(key, c = b.c);
    if (stamps.size > ROOM) stamps.delete(stamps.keys().next().value);
    return c;
  });
  const ellipse = (R.ellipse = (cx, cy, rx, ry, col) => {
    wg.drawImage(stamp(`ellipse:${rx}:${ry}:${col}`, rx * 2, ry * 2 + 1, (b) => {
      for (let y = -ry; y <= ry; y++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
        if (half > 0) b.r(rx - half, ry + y, half * 2, 1, col);
      }
    }), cx - rx, cy - ry);
  });
  /** 一像素宽的直线。 */
  R.line = (x0, y0, x1, y1, col) => {
    wg.fillStyle = col;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), stepX = x0 < x1 ? 1 : -1, stepY = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let i = 0; i < 400; i++) {
      wg.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += stepX; }
      if (e2 <= dx) { err += dx; y0 += stepY; }
    }
  };

  // ---------- 一队东西 ----------
  /** 排一张图进这一帧，(x, y) 是它左上角在世界里的哪儿；画面外头的不排。 */
  R.add = (sort, c, x, y, alpha) => { if (onScreen(x, y, c.width, c.height)) list.push({ sort, c, x, y, alpha }); };
  /** 船正从桥底下过：排在岸上的东西前头画，桥压在它上头，一条船上的先后还照旧。 */
  R.low = (y) => y / 1e4 - 1;
  /** 排一个人进这一帧。opts: { sit 坐着, z 坐多高, low 坐的船正在桥底下, up 脚下没影子, carry、carry2 手上端着, alpha, clip 只看得见哪几块 }；a.z 是跳起来离地几像素 */
  R.queue = (a, look, opts) => {
    const up = a.floor === 2, boat = opts && opts.low != null, y = a.y - (boat ? 0 : lift(a));
    if (!onScreen(a.x - 10, y - 40, 20, 44)) return;
    if (up && a !== G.player) {                               // 楼上的人跟着二楼一起露出来
      if (!G.Lodge.two) return;
      opts = Object.assign({ alpha: G.Lodge.two }, opts);
    }
    list.push({ sort: up ? G.Lodge.sort(a.y) : boat && opts.low ? R.low(a.y) : a.y, y, actor: a, look, opts: opts || {} });
  };
  const SHADE = { tree: 8, fruit: 8, rock: 6, farm_rock: 6, farm_stump: 6 };      // 脚下的影子多宽
  /** 地图上摆着的：房子、树、摊子……skip 是这会儿不在原处的那一种。 */
  R.objects = (map, env, dt, skip) => {
    for (const o of map.objects) {
      const up = Math.max(64, (o.tall || 0) + 24);           // 水车、罾网比自己那块地大一圈，塔和杨树高出一大截
      if (o.kind === skip || G.Lodge.hides(o) || !onScreen(o.x * TILE - 44, o.y * TILE - up, o.w * TILE + 88, o.h * TILE + up + 40)) continue;
      if (o.shake > 0) o.shake = Math.max(0, o.shake - dt);
      const q = G.Objects.sprite(o, env);
      if (!q) continue;
      const foot = q.foot || (o.depleted ? 0 : SHADE[o.kind]);
      if (foot) ellipse(sx((o.x + o.w / 2) * TILE), sy((o.y + o.h) * TILE - (o.kind === 'folk' ? 8 : 2) - G.Outing.rise(o)), foot, 2, PAL.shadow);
      list.push(q);
    }
  };
  /** 地图上沿外头的几排树。 */
  function north(env) {
    if (cam.y >= 0) return;
    for (const t of G.map.border) {
      if (t.y) continue;
      for (let k = 1; k <= 3; k++) if (onScreen(t.x * TILE - 8, -k * TILE - 40, 32, 60)) list.push(G.Objects.sprite({ kind: 'tree', x: t.x, y: -k, w: 1, h: 1, variant: (t.variant + k) % 3 }, env));
    }
  }

  const WALK = [1, 0, 2, 0];
  R.lit = [];                                  // 这一帧谁手里亮着灯：{ x, y, r }
  function person({ actor: a, look, opts: o, y: foot }) {
    const frames = S.char(look), step = a.moving ? WALK[Math.floor(a.anim * 8) % 4] : 0, dir = frames[a.dir] ? a.dir : 'down', c = frames[dir][step];
    let x = sx(a.x) - S.CHAR_AX, y = sy(foot) - S.CHAR_AY - (step ? 1 : 0) - Math.round((a.z || 0) + (o.z || 0));
    if (o.clip) { wg.save(); wg.beginPath(); for (const [u, v, w, h] of o.clip) wg.rect(u - cam.x, v - cam.y, w, h); wg.clip(); }      // 正从墙后头过，只看得见露出来的
    if (!a.wade && !o.sit && !o.up) ellipse(sx(a.x), sy(foot), 5, 2, PAL.shadow);
    if (a.act) {                                              // 出手时身体往前探一下
      const k = Math.sin(Math.min(1, a.act.t / a.act.dur) * Math.PI) * 2;
      if (a.dir === 'left') x -= k; else if (a.dir === 'right') x += k; else if (a.dir === 'up') y -= k; else y += k;
      x = Math.round(x); y = Math.round(y);
    }
    if (o.alpha != null) wg.globalAlpha = o.alpha;
    if (a.wade || o.sit) wg.drawImage(c, 0, 0, 16, 19, x, y + 3, 16, 19);      // 坐着、蹚水：下半身看不见
    else {                                                    // 手里拿的、背着的，有的压在身后，有的在身前；拿着灯的，夜里照亮一圈
      const held = S.held(look, dir, step);
      for (const q of held) if (q.under) wg.drawImage(q.c, x + q.x, y + q.y);
      wg.drawImage(c, x, y);
      for (const q of held) if (!q.under) wg.drawImage(q.c, x + q.x, y + q.y);
      for (const l of held.lamps) R.lit.push({ x: cam.x + x + l.x, y: cam.y + y + l.y, r: l.r });
    }
    if (a.wade) {                                             // 水面一圈涟漪
      const wob = Math.floor(R.time * 3) % 2;
      wg.fillStyle = PAL.foam;
      wg.fillRect(x + 1 - wob, y + 21, 5, 1); wg.fillRect(x + 10 + wob, y + 21, 5, 1);
      wg.fillStyle = PAL.shallow[0];
      wg.fillRect(x + 4, y + 22, 8, 1);
    }
    if (o.alpha != null) wg.globalAlpha = 1;
    const two = o.carry2 && G.Icons.has(o.carry2) ? 6 : 0;    // 双手端菜：一边一份
    if (two) wg.drawImage(G.Icons.get(o.carry2), x + two, y - 12);
    if (o.carry && G.Icons.has(o.carry)) wg.drawImage(G.Icons.get(o.carry), x - two, y - 13);
    if (o.clip) wg.restore();
  }
  /** 按前后顺序画完一队东西，队就空了。 */
  R.paint = (queue) => {
    queue.sort((a, b) => a.sort - b.sort);
    for (const it of queue) {
      if (it.actor) { person(it); continue; }
      if (it.alpha != null && it.alpha < 1) wg.globalAlpha = it.alpha;
      wg.drawImage(it.c, it.x - cam.x, it.y - cam.y);
      wg.globalAlpha = 1;
    }
    queue.length = 0;
  };

  // ---------- 一帧 ----------
  /** 画东西要知道的：这一局、时间、季节、两拍一换的画到哪一拍、灶上开着几个火。 */
  R.env = (look) => ({ state: G.state, time: R.time, look, frame: Math.floor(R.time * 5) % 2, busy: G.state.stove.slots.filter(Boolean).length });
  /** 眼下该画第几张水面。 */
  R.wave = () => Math.floor(R.time * 2.5) % 4;

  /** 村里、镇上。 */
  function ashore(dt) {
    const s = G.state, id = G.Town.at, T = G.TownArt, away = !!T.of(id), home = !away, look = away ? T.look(id) : G.Year.look(s), sky = away ? T.sky(id) : G.Year.sky(s), env = R.env(look), W = G.Water, L = G.Light;
    G.Lodge.frame(dt);
    R.follow(dt, away && R.lead ? R.lead(dt) : null);
    const f = R.wave(), g = home && R.ground(G.map, look), bits = away && around(), put = (q, c) => { if (c) wg.drawImage(c, q.x * TILE - cam.x, q.y * TILE - cam.y); };
    if (home) { lay(g.frames[f], true); W.rush(); W.lamps(); G.SeaView.yonder(); } else for (const q of bits) put(q, q.g.frames[f]);
    W.fish(true);                                             // 水里的鱼在木板下面
    if (home) lay(g.deck); else for (const q of bits) put(q, q.g.deck);
    W.fish(false);                                            // 沙滩上的排进队里
    for (const fn of R.under) fn(wg, cam, R.time, dt);
    if (home) W.boat(dt);
    north(env);
    R.objects(G.map, env, dt, W.sail ? 'boat' : '');          // 还没靠稳的船归 W.boat 画
    G.Folk.queue();
    for (const fn of R.actors) fn(R.queue);
    for (const fn of R.things) fn(R.add, env);
    R.paint(list);
    if (home) G.Lodge.trim(env);
    if (sky === '小雨') L.rain();
    W.over(dt);
    if (home) G.Folk.bubbles();
    G.Fx.draw(dt);
    for (const fn of R.overlays) fn(wg, cam, R.time, dt);
    const dark = L.dark(s.clock), lit = L.lamps(G.map);
    if (dark) L.night(dark, (home ? G.Lodge.lights(lit).concat(W.lit) : lit).concat(R.lit));
    for (const fn of R.signs) fn(wg, cam, R.time);
    L.drift(look, sky, s.clock);
    if (home) L.glow(dt);
  }

  R.draw = (dt) => {
    R.time += dt;
    list.length = R.lit.length = 0;
    (G.Home.inside ? G.HomeView.draw : G.Town.at === 'sea' ? G.SeaView.draw : ashore)(dt);
    G.Fx.over(dt);
  };

  R.init = () => {
    R.resize();
    R.onResize(R.resize);
    if (window.ResizeObserver) new ResizeObserver(R.resize).observe(world.parentElement);
    Px.onLost(() => { village = field = null; R.resize(); });      // 地面没留底稿，重新铺
    setTimeout(() => R.ground(G.map, G.Year.look(G.state)), 300);                                     // 标题先出来，趁人还没点，把村子的地面铺好

    const on = G.Town.hear;
    on('floor', () => { const p = G.player; pan.x = pan.y = 0; glide.x = eye.x - p.x; glide.y = eye.y + Math.round(tilt) - (p.y - lift(p)); });
    for (const evt of ['home:enter', 'home:leave', 'home:wake']) on(evt, settle);
    on('home:spin', ({ n }) => Object.assign(pan, G.Spin.tilt(pan.x, pan.y, -n)));      // 拖着看的那一处跟着屋子转
    on('town:back', () => { field = null; R.reset(true); });
    on('town:arrive', ({ id }) => {
      R.reset(true);
      const t = G.TOWNS[id], { x, y } = R.middle(0.4);
      R.float(x, y, t.name, { size: 16, color: PAL.gold, dur: 3.4 });
      R.float(x, y + 15, t.desc, { size: 7, color: '#fff6c8', dur: 3.4 });
    });
    for (const V of [G.Fx, G.Light, G.Water, G.SeaView]) V.init();
  };
})(globalThis.G = globalThis.G || {});
