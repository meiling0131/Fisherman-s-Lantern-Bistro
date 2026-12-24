// 渲染：画布尺寸与缩放、镜头、分层绘制、夜晚光照、粒子与飘字。
// world 是低分辨率像素画布（整数倍放大），fx 是设备分辨率的叠加层，只画文字。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const R = (G.Render = {});
  const PAL = G.PAL, S = G.Sprites, Px = G.Px, X = G.Extras;

  let world = null, wg = null, fx = null, fg = null;
  let viewW = 160, viewH = 240;     // 可见范围（逻辑像素）
  let cssScale = 2, dpr = 1;        // 一个逻辑像素等于多少 CSS 像素
  let ground = null;
  const grounds = {};               // 画好的地面：村子是 ''，两个镇子各一张，来回走不用重画
  const LAND = { sand: 'desert', snow: 'alpine' };
  let light = null, lg = null;
  let time = 0;
  let fxDirty = false;
  const cam = { x: 0, y: 0 };
  const floats = [], parts = [], marks = [], rings = [];
  const catches = [];
  const list = [];                  // 本帧要按 y 排序的东西
  const GOLD = '#ffd342';
  let flash = 0;                    // 点亮渔火那一下的闪光
  let warmth = 0;                   // 渔火时刻的暖光，渐入渐出（0–1）
  let sail = null;                  // 货船正在路上：{ t 走了几秒, out 是不是开走, cargo 装了几箱 }
  let veil = 0;                     // 进出屋子那一下的黑幕（1 全黑，渐渐揭开）
  let baseK = 7, unit = 7;          // 一个逻辑像素占几个设备像素：不放大的时候、现在
  const inset = { top: 0, bottom: 0 };      // 上头顶栏、下头按钮挡住的高度（逻辑像素）
  const pan = { x: 0, y: 0 };       // 拖着看别处：镜头离主角多远（逻辑像素）
  let held = false, homing = false; // 手指还拖着画面；正回到主角身边
  let off = 0;                      // 镜头现在离主角平时的样子差多远（逻辑像素）
  const glide = { x: 0, y: 0 };     // 上楼下楼那一下，镜头慢慢挪过去：还差多远
  let eye = { x: 0, y: 0 };         // 上一帧镜头对着哪儿
  let frame = null;                 // 布置小屋：整间屋放进这四道边里头 { t, r, b, l }（CSS 像素），凑近 k 倍、正中对着屋里的 (x, y)；null 是平常那样跟着人走
  let tilt = 0;                     // 站在小馆门前时镜头往上抬多少，好看见整栋楼
  const TILT = 46;
  const NORTH = 48;                 // 地图上沿外头还能再往上看多少（逻辑像素）
  const ZOOM = [0.5, 1.6];
  const TOP_BAR = 76, FOOT = 96;    // 在屋里：上头顶栏、下头大按钮占的高度（CSS 像素）

  R.cam = cam;
  R.view = () => ({ w: viewW, h: viewH, scale: cssScale });

  // ---------- 尺寸 ----------
  R.resize = () => {
    if (!world) return;
    const box = world.parentElement.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    const tileCss = G.clamp(Math.min(box.width, box.height) / 10, 36, 56);
    baseK = Math.max(1, Math.round((tileCss / TILE) * dpr));           // 每个逻辑像素占几个设备像素
    // 屏幕特别大、或者缩得太小时，别让画面比地图还宽
    const mapW = (G.map ? G.map.w : G.MAP_W) * TILE, mapH = (G.map ? G.map.h : G.MAP_H) * TILE;
    unit = Math.max(1, Math.round(baseK * R.zoom() * reach()), Math.ceil((box.width * dpr) / mapW), Math.ceil((box.height * dpr) / mapH));
    if (frame && G.Home.inside) {
      const b = G.Room.box(G.Home.map), whole = Math.max(1, Math.floor(Math.min((box.width - frame.l - frame.r) / b.w, (box.height - frame.t - frame.b) / b.h) * dpr));
      frame.k = G.clamp(frame.k, 1, Math.max(1, baseK / whole));       // 最近凑到平常那么大
      unit = Math.round(whole * frame.k);
    }
    cssScale = unit / dpr;
    viewW = Math.ceil(box.width / cssScale); viewH = Math.ceil(box.height / cssScale);
    if (!frame) { viewW = Math.min(mapW, viewW); viewH = Math.min(mapH, viewH); }
    const flat = box.width > box.height && box.height <= 520, big = box.width >= 700 && box.height >= 700;
    inset.top = Math.round((flat ? 46 : big ? 52 : 84) / cssScale);
    inset.bottom = Math.round((flat ? 56 : big ? 100 : 96) / cssScale);
    world.width = viewW; world.height = viewH;
    world.style.width = viewW * cssScale + 'px';
    world.style.height = viewH * cssScale + 'px';
    wg = world.getContext('2d');
    wg.imageSmoothingEnabled = false;
    fx.width = Math.round(box.width * dpr); fx.height = Math.round(box.height * dpr);
    fx.style.width = box.width + 'px'; fx.style.height = box.height + 'px';
    fg = fx.getContext('2d');
    light = Px.make(viewW, viewH, true);
    lg = light.getContext('2d');
    fxDirty = true;
  };

  /** 屏幕上的点（CSS 像素）换成世界里的逻辑像素。 */
  R.toWorld = (clientX, clientY) => {
    const rect = world.getBoundingClientRect();
    return { x: cam.x + (clientX - rect.left) / cssScale, y: cam.y + (clientY - rect.top) / cssScale };
  };

  /** 布置小屋的时候整间屋一起看，pad 是四边让出来多少（凑近了的照旧凑着）；不给就回到跟着人走。 */
  R.frame = (pad) => { frame = pad ? Object.assign(frame || { k: 1, x: 0, y: 0 }, pad) : null; R.resize(); };
  /** 布置的时候凑近看：放大到 k 倍（1 是整间屋），屏幕上 (cx, cy) 底下的那一点不动。返回现在 { k, x, y }。 */
  R.near = (k, cx, cy) => {
    if (k == null) return frame;
    const at = R.toWorld(cx, cy);
    frame.k = k; R.resize(); aim();
    const now = R.toWorld(cx, cy);
    frame.x += at.x - now.x; frame.y += at.y - now.y;
    aim();
    return frame;
  };
  /** 布置的时候镜头在哪：对着 frame 的 (x, y)，不出屋子；整间都看得见就摆在让出来的那块正中。 */
  function aim() {
    const b = G.Room.box(G.Home.map), k = 1 / cssScale;
    const mid = (at, lo, size, room) => (size <= room ? lo + size / 2 : G.clamp(at, lo + room / 2 - 6, lo + size - room / 2 + 6));
    const w = viewW - (frame.l + frame.r) * k, h = viewH - (frame.t + frame.b) * k;
    frame.x = mid(frame.x, b.x, b.w, w); frame.y = mid(frame.y, b.y, b.h, h);
    cam.x = Math.round(frame.x - w / 2 - frame.l * k); cam.y = Math.round(frame.y - h / 2 - frame.t * k);
  }

  // ---------- 镜头 ----------
  /** 拖着画面看别处：手指挪了 (dx, dy)（CSS 像素）。 */
  R.look = (dx, dy) => {
    if (frame) { frame.x -= dx / cssScale; frame.y -= dy / cssScale; return; }
    pan.x -= dx / cssScale; pan.y -= dy / cssScale; held = true; homing = false;
  };
  /** 手指松开了：站着不动就停在那儿看，一走动镜头就回来。 */
  R.letGo = () => { held = false; };
  /** 回到主角身边。 */
  R.back = () => { homing = true; };
  /** 看别处看出去多远（格）。 */
  R.away = () => off / TILE;
  /** 画面放大几倍。给了数就改成那么多，记在设置里。 */
  R.zoom = (z) => {
    const set = G.state && G.state.settings;
    if (z != null && set) {
      const before = unit;
      set.zoom = G.clamp(z, ZOOM[0], ZOOM[1]);
      const next = Math.max(1, Math.round(baseK * set.zoom * reach()));
      if (next !== before) R.resize();
    }
    return (set && set.zoom) || 1;
  };
  /** 二楼画得高一截：人在楼上时，画面里比地图上高多少。 */
  const lift = (a) => (a.floor === 2 ? G.Inn.LIFT : 0);
  /** 镜头看得到哪儿为止（世界像素）：[左, 上, 右, 下]。镇子最上面几行就是远景，不用再往上看；屋里连顶栏、按钮挡住的那截一起算。 */
  function edges() {
    if (!G.Home.inside) return [0, G.Town.at ? 0 : -Math.min(NORTH, inset.top), G.map.w * TILE, G.map.h * TILE];
    const b = G.Room.box(G.Home.map);
    return [b.x - 4, b.y - Math.round(TOP_BAR / cssScale), b.x + b.w + 4, b.y + b.h + Math.round(FOOT / cssScale)];
  }
  /** 这一帧镜头在哪：人站在没被顶栏和按钮挡住的那块的正中。屋里不一样：比画面小就整间摆在正中，装不下就按人走到了几成来挪，走到墙边正好看到墙头。 */
  function follow(dt) {
    const me = G.player;
    tilt += (G.Lodge.facing() * TILT - tilt) * (1 - Math.exp(-dt * 4));
    const p = { x: me.x + glide.x, y: me.y - lift(me) + glide.y - Math.round(tilt), moving: me.moving }, [x0, y0, x1, y1] = edges();
    const mid = inset.top + Math.round((viewH - inset.top - inset.bottom) / 2);
    if (G.Home.inside) {
      const { w, h } = G.Home.map;
      p.x = x0 + viewW / 2 + (x1 - x0 - viewW) * (me.x / TILE - 1) / (w - 2);
      p.y = y0 + mid + (y1 - y0 - viewH) * (me.y / TILE - 2) / (h - 3);
    }
    const keep = (v, lo, hi) => (hi < lo ? Math.round((lo + hi) / 2) : G.clamp(v, lo, hi));
    const atX = (x) => keep(Math.round(x) - (viewW >> 1), x0, x1 - viewW);
    const atY = (y) => keep(Math.round(y) - mid, y0, y1 - viewH);
    eye = { x: p.x, y: p.y };
    if (glide.x || glide.y) { const k = Math.exp(-dt * 10); glide.x = Math.abs(glide.x) < 0.5 ? 0 : glide.x * k; glide.y = Math.abs(glide.y) < 0.5 ? 0 : glide.y * k; }
    if (homing || (!held && p.moving)) {
      const k = Math.exp(-dt * 9);
      pan.x *= k; pan.y *= k;
      if (Math.hypot(pan.x, pan.y) < 0.6) { pan.x = pan.y = 0; homing = false; }
    }
    cam.x = atX(p.x + pan.x); cam.y = atY(p.y + pan.y);
    if (held) { pan.x = cam.x + (viewW >> 1) - p.x; pan.y = cam.y + mid - p.y; }      // 拖到头了就停在头上，往回拖马上有反应
    off = Math.hypot(cam.x - atX(p.x), cam.y - atY(p.y));
  }
  /** 把一整张地图大小的底图画到画面上；地图上沿外头，拿最上面几行倒过来补。 */
  function lay(c, mirror) {
    const over = Math.max(0, -cam.y);
    wg.drawImage(c, cam.x, cam.y + over, viewW, viewH - over, 0, over, viewW, viewH - over);
    if (!over || !mirror) return;
    wg.save();
    wg.translate(0, over); wg.scale(1, -1);
    wg.drawImage(c, cam.x, 0, viewW, over, 0, 0, viewW, over);
    wg.restore();
  }
  /** 地图上沿外头的几排树。 */
  function queueNorth(env) {
    if (cam.y >= 0) return;
    for (const t of G.map.border) {
      if (t.y) continue;
      for (let k = 1; k <= 3; k++) {
        if (!onScreen(t.x * TILE - 8, -k * TILE - 40, 32, 60)) continue;
        const s = G.Objects.sprite({ kind: 'tree', x: t.x, y: -k, w: 1, h: 1, tall: 16, variant: (t.variant + k) % 3, border: true }, env);
        if (s) list.push({ sort: s.sort, c: s.c, x: s.x, y: s.y });
      }
    }
  }

  /** 画布白过一回（见 Px.onLost）：地面、灯光、雾没留底稿，重新来。 */
  R.refresh = () => {
    for (const id of Object.keys(grounds)) delete grounds[id];
    fog.mask = fog.layer = null;
    R.resize();
    R.rebuild();
  };
  R.rebuild = () => { const id = G.Town.at; if (id === 'sea') return; ground = grounds[id] = G.Tiles.build(G.map, LAND[id] || G.Year.look(G.state)); };
  /** 没飘完的字、没落地的水花都不要了。 */
  const sweep = () => { for (const a of [floats, parts, marks, rings, catches]) a.length = 0; };
  /** 换了一局：上一局还在路上的船也不要了。 */
  R.reset = () => { arrive(); R.rebuild(); };
  /** 换了一张地图：镜头直接落在人身上。 */
  function arrive() {
    sail = null; sweep(); floating = [];
    pan.x = pan.y = glide.x = glide.y = 0; held = homing = false; tilt = 0;
    G.Lodge.reset();
    R.resize();
  }
  /** 画面正中、从上往下 k 成的地方（世界里的坐标）：到了一个地方，冒大字用。 */
  const middle = (k) => { follow(0); return { x: cam.x + viewW / 2, y: cam.y + inset.top + (viewH - inset.top - inset.bottom) * k }; };

  // ---------- 效果 ----------
  /** 飘字。opts: { color, icon, dur, big, size 字号（逻辑像素） } */
  R.float = (x, y, text, opts) => {
    const o = opts || {};
    floats.push({ x, y, text, color: o.color || '#fff8e8', icon: o.icon || null, t: 0, dur: o.dur || 1.2, size: o.size || (o.big ? 9 : 7) });
    if (floats.length > 14) floats.shift();
  };
  function burst(x, y, n, colors, speed, grav, life) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - speed * 0.5, g: grav, t: 0, dur: life * (0.6 + Math.random() * 0.4), col: colors[i % colors.length] });
    }
    if (parts.length > 160) parts.splice(0, parts.length - 160);
  }
  R.burst = burst;
  /** 一下子收了好几样：一样一行字，图标飞进鱼篓。got：{ 东西: 件数 }；small 是帮手送来的，字小一点、不溅水花。 */
  R.gather = (x, y, got, small) => {
    const b = G.UI.basket();
    Object.keys(got).slice(0, 5).forEach((it, i) => {
      const name = small ? '' : ` ${G.ITEMS[it] ? G.ITEMS[it].name : it === 'wood' ? '木头' : '石头'}`;
      R.float(x, y - 14 - (small ? 9 : 11) * i, `+${got[it]}${name}`, { icon: it, big: !small, color: '#fff6c8', dur: small ? 1.4 : 1.8 });
      if (G.ITEMS[it]) catches.push({ sp: it, x: x + 6 * i - 6, y, t: 0, tx: (b.x + 16) / cssScale, ty: (b.y + 16) / cssScale });
    });
    if (small) return;
    const wet = Object.keys(got).some((it) => G.ITEMS[it]);
    rings.push({ x, y, t: 0, dur: 0.5, water: wet });
    burst(x, y, 16, wet ? [PAL.foam, '#bfeef2', '#8fe0df'] : ['#e6cf9a', '#d7a468', '#cfc6ba'], 46, 120, 0.65);
  };
  /** 离老板娘最近的那只鱼笼。 */
  function trapNear() {
    const p = G.player;
    let best = null, near = Infinity;
    for (const o of G.map.objects) {
      if (o.act !== 'trap') continue;
      const d = G.dist(p.x, p.y, o.x * TILE + 8, o.y * TILE + 8);
      if (d < near) { near = d; best = o; }
    }
    return best;
  }

  /** 某个人头顶冒一句话。隔着屋顶、楼板看不见这个人，就不冒。 */
  const say = (a, dy, text, opts) => { if (G.Sim.seen(a)) R.float(a.x, a.y - lift(a) + dy, text, opts); };
  /** 店里的事隔着屋顶、楼板看不见的时候，换个地方冒字：门口，或者楼梯口。 */
  const spot = (x, y) => G.Lodge.spot(x, y);
  const hello = {};      // 居民 id -> 上次打招呼的时刻
  function hook() {
    const bus = { on: G.Town.hear };                          // 人在镇上时，家里的事不冒字
    bus.on('tap:move', (e) => { marks.length = 0; marks.push({ x: e.x, y: e.y - lift(G.player), t: 0 }); });
    bus.on('floor', () => { const p = G.player; marks.length = 0; pan.x = pan.y = 0; glide.x = eye.x - p.x; glide.y = eye.y + Math.round(tilt) - (p.y - lift(p)); });
    // 坐车去镇上、回村
    bus.on('town:arrive', ({ id }) => {
      arrive(); veil = 1;
      if (!grounds[id]) R.rebuild();
      const t = G.TOWNS[id], at = middle(0.4);
      R.float(at.x, at.y, t.name, { size: 16, color: GOLD, dur: 3.4 });
      R.float(at.x, at.y + 15, t.desc, { size: 7, color: '#fff6c8', dur: 3.4 });
    });
    bus.on('town:back', () => { arrive(); veil = 1; });
    bus.on('town:hello', (e) => R.float(e.x, e.y - 30, e.text, { color: '#fff3d6', dur: 2.2 }));
    bus.on('town:pet', (e) => {
      if (e.n) R.float(e.x, e.y - 22, `驮来一包${G.ITEMS[e.item].name} +${e.n}`, { icon: e.item, big: true, color: '#fff6c8', dur: 2.2 });
      R.float(e.x, e.y - 34, '♥', { color: '#ffbc92', big: true });
      burst(e.x, e.y - 16, 8, ['#ff9ab0', '#ffd65a'], 36, 80, 0.7);
    });
    bus.on('town:buy', (e) => { const p = G.player, b = G.UI.basket(); catches.push({ sp: e.item, x: p.x, y: p.y - 14, t: 0, tx: (b.x + 16) / cssScale, ty: (b.y + 16) / cssScale }); });
    bus.on('town:soak', (e) => { R.float(e.x, e.y - 30, '浑身暖洋洋，今天走路快两成', { color: '#d8f0ff', big: true, dur: 2.8 }); burst(e.x, e.y - 12, 14, ['#ffffff', '#dff6f2'], 30, -20, 1.4); });
    // 进屋、出屋、醒来：换了地方，先前的字和水花都收掉
    for (const evt of ['home:enter', 'home:leave', 'home:wake']) bus.on(evt, () => { sweep(); veil = 1; pan.x = pan.y = glide.x = glide.y = tilt = 0; homing = false; });
    bus.on('home:wake', (e) => {
      const s = G.state, Y = G.Year, term = Y.term(s), fest = Y.fest(s);
      const say = !term ? '' : s.tale.home ? (fest ? `${fest.name}：${fest.desc}` : '') : G.Story.MORNINGS[Y.of(s) - 1];
      const { x, y } = middle(0.76);
      R.float(x, y, `第 ${e.day} 天${term ? ' · ' + term : ''}`, { size: 15, color: GOLD, dur: 3.6 });
      if (say) R.float(x, y + 16, say, { size: 8, color: '#fff6c8', dur: 3.6 });
      if (e.rested) R.float(x, y + (say ? 28 : 16), '睡得足，' + G.Decor.restText(G.state), { color: '#d8f0ff', dur: 3.6 });
    });
    bus.on('splash', (e) => {
      rings.push({ x: e.x, y: e.y, t: 0, dur: 0.45, water: e.water });
      if (e.water) burst(e.x, e.y, 7, [PAL.foam, '#bfeef2', '#8fe0df'], 34, 120, 0.5);
      else burst(e.x, e.y, 6, [PAL.sand[0], PAL.sand[2], '#fff8e8'], 26, 80, 0.45);
    });
    bus.on('fish:caught', e => {
      const name = G.FISH[e.sp].name, rare = G.FISH[e.sp].tier === 3;
      if (e.big) {
        R.float(e.x, e.y - 8, `${e.cm} 厘米的大${name}！`, { icon: e.sp, big: true, color: GOLD, dur: 2.2 });
        burst(e.x, e.y - 4, 16, ['#ffd65a', '#fff6c8', PAL.foam], 58, 110, 0.8);
      } else if (e.run) R.float(e.x, e.y - 6, '+' + e.n, { icon: e.sp, color: '#fff6c8', dur: 0.9 });
      else R.float(e.x, e.y - 6, (rare ? '稀有！' : `+${e.n} `) + name, { icon: e.sp, big: rare, color: rare ? GOLD : '#fff6c8' });
      if (e.record) R.float(e.x, e.y - 20, `新纪录 ${e.cm} 厘米`, { color: GOLD, dur: 1.8 });
      const b = G.UI.basket();
      catches.push({ ...e, t: 0, tx: (b.x + 16) / cssScale, ty: (b.y + 16) / cssScale });
      if (G.state.settings.haptics && navigator.vibrate) navigator.vibrate(18);
    });
    bus.on('guest:hello', ({ customer: c, again }) => {
      say(c.actor, -48, c.guest.name + (again ? '：我又来啦！' : '：' + c.guest.wish), { dur: 2 });
    });
    // 一年的故事：捎话的客人坐下说一句；心愿做成；他点灯、搭话
    bus.on('tale:hello', ({ customer: c, text }) => say(c.actor, -50, text, { color: GOLD, dur: 2.6 }));
    bus.on('tale:hope', (e) => {
      const p = G.player, list = G.Story.HOPES.filter((h) => e.ids.includes(h.id)).slice(0, 4);
      list.forEach((h, i) => say(p, -46 - 13 * i, h.text, { icon: 'lotus', big: true, color: GOLD, dur: 2.8 }));
      burst(p.x, p.y - lift(p) - 26, 20, ['#ffb0c4', '#ffd65a', '#fff6c8'], 62, 70, 1.3);
    });
    bus.on('tale:lamp', (e) => { R.float(e.x, e.y - 30, '点上了', { icon: 'lantern', big: true, color: GOLD, dur: 2.2 }); burst(e.x, e.y - 22, 10, ['#ffd65a', '#fff6c8'], 40, 40, 1); });
    bus.on('tale:chat', (e) => R.float(e.x, e.y - 30, e.text, { color: '#d8f0ff', dur: 2.4 }));
    bus.on('customer:served', ({ customer: c }) => {
      const word = c.home ? '' : c.special ? '就想吃这口！' : c.fine ? '太香了！' : c.fresh ? '好新鲜！' : '';
      say(c.actor, -22, word ? '♥ ' + word : '♥', { color: c.special || c.fine ? GOLD : '#ffbc92' });
      if ((c.fine || c.special) && G.Sim.seen(c.actor)) burst(c.actor.x, c.actor.y - 8, 7, ['#ffd65a', '#fff6c8'], 34, 90, 0.6);
    });
    bus.on('combo', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 38, `连上 ${e.n} 单`, { big: e.n >= 5, color: e.n >= 5 ? '#ff9a3c' : '#ffd9a0', dur: 1.1 }); });
    bus.on('wish:new', ({ customer: c, id }) => say(c.actor, -50, `专程来吃${G.RECIPES[id].name}！`, { color: GOLD, dur: 2.4 }));
    bus.on('customer:want', ({ customer: c, hint }) => { if (hint) say(c.actor, -50, G.Orders.HINTS[hint], { dur: 1.8 }); });
    bus.on('customer:swap', ({ customer: c, id }) => say(c.actor, -50, id ? `那来份${G.RECIPES[id].name}` : '那换一道', { color: '#ffd9a0', dur: 1.8 }));
    bus.on('customer:soup', ({ customer: c, amount }) => say(c.actor, -50, `先喝碗汤 +${amount}`, { icon: 'big_soup', color: '#ffe0b0', dur: 1.6 }));
    bus.on('fish:escaped', (e) => R.float(e.x, e.y - 6, e.big ? '挣脱了！' : e.hand ? '滑走了' : `叉不住${G.FISH[e.sp].name}`, { color: '#ffb48a', big: !!e.big }));
    // 鱼汛、馋猫、渔火
    bus.on('run:bonus', (e) => {
      R.float(e.x, e.y - 18, `连抓 ${e.streak} 条，多送一条！`, { icon: e.sp, color: GOLD, dur: 1.6 });
      burst(e.x, e.y - 4, 10, ['#ffd65a', PAL.foam], 48, 110, 0.6);
    });
    bus.on('cat:wait', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, '喵…', { color: '#ffe0b0', dur: 1.8 }); });
    bus.on('cat:steal', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, `叼走了${G.RECIPES[e.id].name}！`, { icon: e.id, color: '#ffb0a0', dur: 2 }); });
    bus.on('cat:shoo', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, '喵呜！', { color: '#ffb48a' }); });
    bus.on('cat:fed', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, `喵～ 亲密度 ${e.n}/${e.need}`, { icon: 'heart', color: '#ffd0d8', dur: 2 }); burst(q.x, q.y - 10, 6, ['#ff9ab0', '#ffc4d0'], 30, 50, 0.8); });
    bus.on('cat:home', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, '住下不走啦！', { icon: 'heart', color: GOLD, big: true, dur: 2.4 }); burst(q.x, q.y - 8, 12, ['#ff9ab0', '#ffd65a'], 44, 80, 0.9); });
    bus.on('glow:on', () => {
      flash = 1;
      const r = G.map.restaurant;
      for (let i = 0; i < 3; i++) burst((r.ox + r.w * (i + 0.5) / 3) * TILE, r.oy * TILE, 14, ['#ffd65a', '#ff9a3c', '#fff6c8'], 70, 60, 1.3);
    });
    bus.on('fish:toobig', (e) => R.float(e.x, e.y - 6, `${G.FISH[e.sp].name}要用鱼叉`, { color: '#ffb48a' }));
    bus.on('coins', (e) => {
      const q = spot(e.x, e.y);
      R.float(q.x, q.y - 22, '+' + e.amount, { icon: 'coin', color: '#ffe27a', big: true, dur: 1.5 });
      burst(q.x, q.y - 14, 6, ['#ffd65a', '#fff6c8', '#e8a92e'], 30, 110, 0.5);
    });
    // 外地客人吃完说一句：改良过没有，一听就知道
    const TASTE = [['吃不太惯…', '#d8cdbf'], ['还行', '#e8f0c8'], ['挺合口味', '#ffe0a0'], ['跟家里一个味！', GOLD]];
    bus.on('flavor:ate', ({ customer: c, star, extra }) => {
      const a = c.actor;
      say(a, -44, TASTE[star][0] + (extra ? ` 多给 ${extra}` : ''), { icon: star ? 'star' : '', color: TASTE[star][1], big: star === 3, dur: 2.2 });
      if (star === 3 && G.Sim.seen(a)) burst(a.x, a.y - lift(a) - 24, 10, ['#ffd65a', '#fff6c8', '#ff9ab0'], 40, 70, 0.8);
    });
    bus.on('branch:open', () => {
      const o = G.map.objects.find((q) => q.act === 'branch'), x = (o.x + o.w / 2) * TILE, y = o.y * TILE;
      R.float(x, y - 40, '分店开张！', { icon: 'lantern', big: true, color: GOLD, dur: 3 });
      for (const dx of [-26, 0, 26]) burst(x + dx, y - 14, 14, ['#ffd65a', '#ff8a5a', '#fff6c8', '#8fd6d0'], 60, 80, 1.3);
    });
    const SAY = { angry: '等太久，不吃了', nothing: '没得点，走了', noSeat: '排不上，走了', wish: '没吃着，下回吧' };
    bus.on('customer:left', (e) => {
      const q = spot(e.customer.actor.x, e.customer.actor.y);
      if (SAY[e.reason]) R.float(q.x, q.y - 26, SAY[e.reason], { color: '#ffb0a0', dur: 1.8 });
    });
    // 砍树采石、收菜、完工
    bus.on('node:hit', (e) => {
      const o = G.map.objects.find((q) => q.act === e.kind && q.id === e.idx);
      if (o) o.shake = 0.18;
      if (e.kind === 'tree') burst(e.x, e.y - 8, 5, ['#d7a468', '#9a6238', '#7fbf5a'], 38, 150, 0.45);
      else burst(e.x, e.y - 4, 5, ['#c9c4d0', '#8a8496', '#fff8e8'], 34, 150, 0.4);
    });
    bus.on('node:done', (e) => R.float(e.x, e.y - 12, '+' + e.amount, { icon: e.kind === 'tree' ? 'wood' : 'stone', big: true, dur: 1.4 }));
    bus.on('garden:harvest', (e) => {
      const g = G.map.plots.garden;
      R.float((g.x + g.w / 2) * TILE, (g.y + 1) * TILE, '+' + e.amount, { icon: 'veg', color: '#d8f5b0', big: true, dur: 1.5 });
    });
    bus.on('trap:haul', (e) => { const o = trapNear(); R.gather((o.x + 0.5) * TILE, (o.y + 0.5) * TILE, e.got); });
    // 老汤锅、货船、鱼宴、手艺
    const atPot = () => { const o = G.map.objects.find((q) => q.kind === 'prep'); return { x: (o.x + 0.5) * TILE, y: o.y * TILE - 10 }; };
    bus.on('pot:new', () => { const q = atPot(); R.float(q.x, q.y - 10, '老汤锅送来了！', { icon: 'pot', big: true, color: GOLD, dur: 2.6 }); burst(q.x, q.y, 14, ['#fff8e8', '#ffd65a', '#ffe0a0'], 44, 70, 1); });
    bus.on('pot:done', (e) => { const p = atPot(), q = spot(p.x, p.y); R.float(q.x, q.y - 8, `鱼汤 ×${e.n}`, { icon: G.Pot.DISH, color: '#fff6c8', dur: 1.6 }); });
    bus.on('boat:come', () => { sail = { t: 0, out: false, cargo: 0 }; });
    bus.on('boat:leave', () => { sail = { t: 0, out: true, cargo: G.Objects.cargo(G.state) }; });
    bus.on('boat:deliver', (e) => {
      const p = G.player, got = [['coin', e.coins, '#ffe27a'], ['wood', e.wood, '#f2e2c0'], ['stone', e.stone, '#f2e2c0']].filter((q) => q[1]);
      got.forEach(([icon, n, color], i) => say(p, -26 - 12 * i, '+' + n, { icon, big: true, color, dur: 1.9 }));
      burst(p.x - 14, p.y - 6, 10, ['#d7a468', '#ffd65a', '#fff6c8'], 40, 110, 0.7);
    });
    bus.on('boat:full', () => say(G.player, -66, '满载！', { icon: 'boat', big: true, color: GOLD, dur: 2.4 }));
    bus.on('book:done', (e) => {
      const [icon, n] = e.note.coins ? ['coin', e.note.coins] : e.note.wood ? ['wood', e.note.wood] : ['stone', e.note.stone];
      R.float(e.x, e.y - 40, `谢礼 +${n}`, { icon, big: true, color: GOLD, dur: 2.4 });
      burst(e.x, e.y - 20, 14, ['#ffd65a', '#fff6c8', '#8fd46a'], 50, 90, 0.9);
    });
    bus.on('feast:medal', (e) => {
      const r = G.map.restaurant;
      say(G.player, -52, `${G.THEMES[e.theme].name} · ${G.Feast.MEDALS[e.medal]}！`, { icon: 'plaque' + e.medal, big: true, color: GOLD, dur: 2.8 });
      for (let i = 0; i < 3; i++) burst((r.ox + r.w * (i + 0.5) / 3) * TILE, r.oy * TILE, 14, ['#ff6a5a', '#ffd65a', '#fff6c8', '#8fd46a'], 66, 80, 1.2);
    });
    bus.on('build:done', (e) => {
      const { x, y } = G.Town.at ? { x: G.player.x, y: G.player.y - 24 } : G.Works.siteAt(e.id);      // 人在外镇给它加急的：那座楼不在这张图里，字冒在自己头上
      R.float(x, y - 22, G.doneText(e.id, e.level), { color: '#ffe27a', big: true, dur: 2.4 });
      burst(x, y - 12, 18, ['#ffd65a', '#fff6c8', '#f08a6a', '#8fd46a'], 60, 110, 0.9);
    });
    // 点到居民：头顶冒出名字和在做什么
    bus.on('resident:tap', (e) => {
      const r = e.resident;
      if (hello[r.id] && time - hello[r.id] < 1.6) return;      // 连着点不重复冒
      hello[r.id] = time;
      R.float(e.x, e.y - 30, `${r.name}：${e.text}`, { color: '#fff3d6', dur: 1.6 });
    });
    // 居民干活
    bus.on('resident:chop', (e) => {
      const o = G.map.objects.find((q) => q.x === Math.floor(e.x / TILE) && q.y === Math.floor(e.y / TILE) && q.act === e.kind);
      if (o && !o.depleted) o.shake = 0.18;
      if (!onScreen(e.x - 8, e.y - 8, 16, 16)) return;
      if (e.kind === 'tree') burst(e.x, e.y - 8, 3, ['#d7a468', '#9a6238', '#7fbf5a'], 32, 150, 0.4);
      else burst(e.x, e.y - 4, 3, ['#c9c4d0', '#8a8496', '#fff8e8'], 28, 150, 0.35);
    });
    bus.on('site:hit', (e) => {                              // 工匠敲一下，蹦几点木屑
      if (onScreen(e.x - 8, e.y - 8, 16, 16)) burst(e.x, e.y - 8, 3, ['#ecc48a', '#d9c7a8', '#fff6c8'], 30, 150, 0.35);
    });
    bus.on('wok:done', (e) => {
      const st = G.map.restaurant.stoveStand, { x, y } = spot(st.x * TILE + 8, st.y * TILE - 22);
      R.float(x, y, `${G.RECIPES[e.id].name} ×${e.n + e.extra}`, { icon: e.id, big: true, color: e.grade === 2 ? GOLD : '#fff6c8', dur: 2 });
      if (e.grade === 2) burst(x, y + 6, 16, ['#ffd65a', '#fff6c8', '#ff9a3c'], 56, 90, 0.9);
    });
    bus.on('dish:cooked', (e) => {
      const st = G.map.restaurant.stoveStand, q = spot(st.x * TILE, st.y * TILE - 26);
      R.float(q.x, q.y, G.RECIPES[e.id].name + (e.n > 1 ? ` ×${e.n}` : '') + ' 好了', { icon: e.id, color: '#fff6c8', dur: 1.6 });
    });
    hearSea(bus);
  }

  R.init = (worldCanvas, fxCanvas) => {
    world = worldCanvas; fx = fxCanvas;
    Px.lighten(world);
    R.resize();
    R.rebuild();
    hook();
    Px.onLost(R.refresh);
    R.onResize(R.resize);
    if (window.ResizeObserver) new ResizeObserver(R.resize).observe(world.parentElement);
  };

  /** 窗口换了大小、屏幕转了个方向（等它转完），就叫 fn。 */
  R.onResize = (fn) => { window.addEventListener('resize', fn); window.addEventListener('orientationchange', () => setTimeout(fn, 250)); };

  // ---------- 小工具 ----------
  const sx = (x) => Math.round(x) - cam.x;
  const sy = (y) => Math.round(y) - cam.y;
  const onScreen = (x, y, w, h) => x + w > cam.x - 4 && y + h > cam.y - 4 && x < cam.x + viewW + 4 && y < cam.y + viewH + 4;

  const stamps = new Map(), ROOM = 96;       // 收着的小图，最多这么多张，满了先扔最早画的
  /** 画好一回就收着，往后照着贴。 */
  function stamp(key, w, h, paint) {
    let c = stamps.get(key);
    if (c) return c;
    const b = Px.brush(w, h);
    paint(b);
    stamps.set(key, c = b.c);
    if (stamps.size > ROOM) stamps.delete(stamps.keys().next().value);
    return c;
  }
  function ellipse(cx, cy, rx, ry, col) {
    wg.drawImage(stamp(`ellipse:${rx}:${ry}:${col}`, rx * 2, ry * 2 + 1, (b) => {
      for (let y = -ry; y <= ry; y++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
        if (half > 0) b.r(rx - half, ry + y, half * 2, 1, col);
      }
    }), cx - rx, cy - ry);
  }
  function pline(x0, y0, x1, y1, col) {
    wg.fillStyle = col;
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const stepX = x0 < x1 ? 1 : -1, stepY = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let i = 0; i < 400; i++) {
      wg.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += stepX; }
      if (e2 <= dx) { err += dx; y0 += stepY; }
    }
  }

  // ---------- 角色 ----------
  const WALK = [1, 0, 2, 0];
  /** 把角色排进本帧的绘制队列。opts: { sit, carry, alpha } */
  function queueActor(a, look, opts) {
    const up = a.floor === 2, y = a.y - lift(a);
    if (!onScreen(a.x - 10, y - 40, 20, 44)) return;
    if (up && a !== G.player) {                               // 楼上的人跟着二楼一起露出来
      if (!G.Lodge.two) return;
      opts = Object.assign({ alpha: G.Lodge.two }, opts);
    }
    list.push({ sort: up ? G.Lodge.sort(a.y) : a.y, y, actor: a, look, opts: opts || null });
  }
  function drawActor(it) {
    const a = it.actor, o = it.opts || {};
    const frames = S.char(it.look)[a.dir] || S.char(it.look).down;
    const step = a.moving ? WALK[Math.floor(a.anim * 8) % 4] : 0;
    const c = frames[step];
    let x = sx(a.x) - S.CHAR_AX, y = sy(it.y) - S.CHAR_AY - (step ? 1 : 0);
    if (a.act) {                                              // 出手时身体往前探一下
      const k = Math.sin(Math.min(1, a.act.t / a.act.dur) * Math.PI) * 2;
      if (a.dir === 'left') x -= k; else if (a.dir === 'right') x += k; else if (a.dir === 'up') y -= k; else y += k;
      x = Math.round(x); y = Math.round(y);
    }
    if (o.alpha != null) wg.globalAlpha = o.alpha;
    if (a.wade) {
      // 蹚水：下半身没在水里，水面一圈涟漪
      wg.drawImage(c, 0, 0, 16, 19, x, y + 3, 16, 19);
      const wob = Math.floor(time * 3) % 2;
      wg.fillStyle = PAL.foam;
      wg.fillRect(x + 1 - wob, y + 21, 5, 1); wg.fillRect(x + 10 + wob, y + 21, 5, 1);
      wg.fillStyle = PAL.shallow[0];
      wg.fillRect(x + 4, y + 22, 8, 1);
    } else if (o.sit) {
      wg.drawImage(c, 0, 0, 16, 19, x, y + 3, 16, 19);
    } else {
      wg.drawImage(c, x, y);
    }
    if (o.alpha != null) wg.globalAlpha = 1;
    const two = o.carry2 && G.Icons.has(o.carry2) ? 6 : 0;    // 双手端菜：一边一份
    if (two) wg.drawImage(G.Icons.get(o.carry2), x + two, y - 12);
    if (o.carry && G.Icons.has(o.carry)) wg.drawImage(G.Icons.get(o.carry), x - two, y - 13);
  }

  // ---------- 一帧 ----------
  function nightAlpha(clock) {
    if (clock >= 20) return 0.56;
    if (clock >= 18) return ((clock - 18) / 2) * 0.56;
    if (clock < 6.5) return (6.5 - clock) * 0.3;
    return 0;
  }

  function drawFish(water) {
    for (const f of G.fish) {
      const land = G.Fishing.onLand(f);
      if (land === water) continue;
      if (!onScreen(f.x - 18, f.y - 18, 36, 36)) continue;
      if (G.Fight.cur && G.Fight.cur.fish === f) continue;        // 正在拉的那条由 drawFight 画
      const alpha = Math.min(1, f.age / 0.8) * (f.out ? Math.max(0, f.fade) : 1);
      if (f.big) twinkles.push(f);
      if (f.sp === 'clam' || f.sp === 'crab') {
        const step = f.mode === 'pause' ? 0 : Math.floor(time * 8 + f.phase) % 2;
        const c = f.big ? S.shellGiant(f.sp, step) : f.sp === 'clam' ? S.clam() : S.crab(step);
        if (land) { list.push({ sort: f.y, c, x: Math.round(f.x - c.width / 2), y: Math.round(f.y - c.height / 2), alpha }); continue; }
        wg.globalAlpha = alpha * 0.85;
        wg.drawImage(c, sx(f.x - c.width / 2), sy(f.y - c.height / 2));
        wg.globalAlpha = 1;
        continue;
      }
      const rate = f.mode === 'flee' || f.run ? 11 : f.mode === 'cruise' ? 5 : 1.6;
      const c = (f.big ? S.fishGiant : S.fish)(f.sp, f.ang, Math.floor(time * rate + f.phase) % 2);
      const hop = f.run ? leap(f) : 0;
      if (f.run && !hop) {                                        // 鱼汛里的鱼赶得急，身后拖着白浪
        const bx = f.x - Math.cos(f.ang) * (f.def.len * 0.7 + 2), by = f.y - Math.sin(f.ang) * (f.def.len * 0.7 + 2);
        const px = -Math.sin(f.ang) * 3, py = Math.cos(f.ang) * 3, k = Math.floor(time * 9 + f.phase) % 3;
        wg.fillStyle = `rgba(240,253,255,${0.75 * alpha})`;
        wg.fillRect(sx(bx + px), sy(by + py), 2, 1); wg.fillRect(sx(bx - px), sy(by - py), 2, 1);
        wg.fillRect(sx(bx - Math.cos(f.ang) * (3 + k)), sy(by - Math.sin(f.ang) * (3 + k)), 2, 1);
      }
      const deep = G.map.terrain[Math.floor(f.y / TILE) * G.map.w + Math.floor(f.x / TILE)] === G.T.DEEP;
      if (hop) ellipse(sx(f.x), sy(f.y) + 1, 4, 1, PAL.shadow);
      wg.globalAlpha = alpha * (hop ? 1 : deep ? 0.78 : 0.94);
      wg.drawImage(c, sx(f.x - c.width / 2), sy(f.y - c.height / 2) - hop);
      wg.globalAlpha = 1;
    }
  }

  /** 鱼汛里的鱼一跳一跳地跃出水面；落水时溅一下。返回这会儿离水面多高（像素）。 */
  function leap(f) {
    const h = Math.sin(time * 5 + f.phase * 2) - 0.35;
    if (h > 0) { f.air = true; return Math.max(1, Math.round(h * 13)); }
    if (f.air) { f.air = false; burst(f.x, f.y, 4, [PAL.foam, '#ffffff'], 26, 120, 0.4); rings.push({ x: f.x, y: f.y, t: 0, dur: 0.45, water: true }); }
    return 0;
  }

  // ---------- 河灯 ----------
  const FLOAT_ROWS = [21, 24, 16, 27, 14, 20, 12, 25, 9, 17, 28, 7];      // 一盏一盏往外排，先亮离小馆近的
  const FLOATS_AT = 17.5;                                                // 几点以后放河灯
  let floating = [];                                                    // 这一帧亮着的：{ x, y, r }
  /** 做成几桩心愿，傍晚以后河上就漂着几盏灯；元宵和中秋整条河都是。 */
  function drawLamps() {
    const s = G.state, f = G.Year.fest(s);
    const n = s.clock < FLOATS_AT ? 0 : f && f.clear ? FLOAT_ROWS.length : G.Tale.count(s);
    floating = [];
    const skiff = G.Tale.night && G.map.objects.find((o) => o.kind === 'skiff');
    if (skiff) floating.push({ x: (skiff.x + 1) * TILE, y: skiff.y * TILE, r: 46 });      // 他船头那盏灯
    for (let i = 0; i < n; i++) {
      const row = FLOAT_ROWS[i], side = i % 2 ? 1 : -1;
      const x = (G.Map.riverCenter(row) + 0.5 + side * 1.75) * TILE + Math.sin(time * 0.5 + i * 2.1) * 3, y = (row + 0.5) * TILE + Math.sin(time * 0.8 + i) * 1.5;
      floating.push({ x, y, r: 26 });
      if (!onScreen(x - 8, y - 8, 16, 16)) continue;
      const c = X.float(Math.floor(time * 5 + i) % 5 === 0);
      wg.globalAlpha = Math.min(1, (s.clock - FLOATS_AT) * 3 + 0.2);
      ellipse(sx(x), sy(y) + 4, 7, 2, 'rgba(255,214,120,0.35)');
      wg.drawImage(c, sx(x) - (c.width >> 1), sy(y) - (c.height >> 1));
      wg.globalAlpha = 1;
    }
  }

  /** 鱼汛经过的水面：一道道白浪往前赶。 */
  function drawRush() {
    const run = G.Events.run;
    if (!run) return;
    wg.fillStyle = `rgba(240,253,255,${0.55 * Math.min(1, run.t, (run.dur - run.t) / 2)})`;
    for (let i = 0; i < 30; i++) {
      const k = (i * 0.618) % 1, len = 3 + (i % 3) * 2;
      if (run.kind === 'sea') {
        const x = (11 + ((i * 0.9 + time * 3.4) % 26)) * TILE, y = (30.6 + 1.7 * k) * TILE + 8;
        if (onScreen(x, y, len, 1)) wg.fillRect(sx(x), sy(y), len, 1);
      } else {
        const ty = 9 + ((i * 0.6 + time * 2.7) % 18), x = (G.Map.riverCenter(ty) + 0.4 + 1.8 * k) * TILE + 8, y = ty * TILE + 8;
        if (onScreen(x, y, 1, len)) wg.fillRect(sx(x), sy(y), 1, len);
      }
    }
  }

  // ---------- 货船 ----------
  const SAIL = 5.5;                    // 从海上撑到渡口要几秒
  const SEA_Y = 37;                    // 从哪一行露面（格）
  /** 船走到第 k 段（0 在海上，1 靠了岸）时，船身中心在哪。先顺着河道，快到了再拐进水湾。 */
  function course(k, berth) {
    const y = G.lerp(SEA_Y * TILE, berth.y, k), row = y / TILE - 0.5;
    const turn = G.clamp((27.5 - row) / 3.5, 0, 1), ease = turn * turn * (3 - 2 * turn);
    return { x: G.lerp(G.Map.riverCenter(row) * TILE + 30, berth.x, ease), y };
  }
  function queueBoat(dt) {
    if (!sail) return;
    sail.t += dt;
    const t = sail.t / SAIL;
    if (t >= 1) { sail = null; return; }
    const dock = G.map.objects.find((q) => q.kind === 'dock'), berth = { x: (dock.x - 0.5) * TILE, y: (dock.y - 0.5) * TILE };
    const k = sail.out ? 1 - t * t : 1 - (1 - t) * (1 - t);
    const at = course(k, berth), stroke = Math.floor(sail.t * 2.4) % 2;
    const c = G.Objects.boat(sail.cargo, stroke, sail.out);
    const x = Math.round(at.x - c.width / 2), y = Math.round(at.y - c.height / 2 + Math.sin(time * 2));
    list.push({ sort: y + c.height - 2, c, x, y });
    // 船尾拖着两道白浪
    const stern = sail.out ? y + 2 : y + c.height - 3, away = sail.out ? -1 : 1;
    wg.fillStyle = 'rgba(240,253,255,0.8)';
    for (let i = 0; i < 4; i++) {
      const d = 2 + i * 4 + (Math.floor(time * 8) % 3), w = 5 - i;
      wg.fillRect(sx(at.x - 5 - i * 2), sy(stern + away * d), w, 1);
      wg.fillRect(sx(at.x + 2 + i * 2), sy(stern + away * d), w, 1);
    }
  }

  /** 大个头身边一闪一闪的亮点，远远就认得出来。 */
  const twinkles = [];
  function drawTwinkles() {
    for (const f of twinkles) {
      for (let i = 0; i < 3; i++) {
        const k = (time * 1.1 + i / 3 + f.phase) % 1;
        const a = f.phase * 3 + i * 2.4 + Math.floor(time * 1.1 + i / 3 + f.phase) * 1.7;
        const x = sx(f.x + Math.cos(a) * 11), y = sy(f.y + Math.sin(a) * 8), r = k < 0.5 ? 2 : 1;
        if (k > 0.8) continue;
        wg.fillStyle = k < 0.5 ? '#fffbe0' : GOLD;
        wg.fillRect(x - r, y, r * 2 + 1, 1); wg.fillRect(x, y - r, 1, r * 2 + 1);
      }
    }
    twinkles.length = 0;
  }

  /** 拉大鱼：鱼被一点点拖近，绳子随拉力变色，它发力时乱甩、溅水花。 */
  let thrash = 0;
  function drawFight(dt) {
    const c = G.Fight.cur;
    if (!c) return;
    const f = c.fish, p = G.player;
    const wild = c.phase === 'surge', near = G.clamp((c.pull - 30) / 70, -0.25, 1) * 0.62;
    const shake = wild ? 3 : c.phase === 'warn' ? 1.4 : 0.6;
    const x = G.lerp(f.x, p.x, near) + Math.sin(time * 31) * shake, y = G.lerp(f.y, p.y, near) + Math.cos(time * 27) * shake;
    const ang = Math.atan2(y - p.y, x - p.x) + Math.sin(time * (wild ? 24 : 9)) * (wild ? 0.7 : 0.3);
    const t = c.tension;
    const col = t > 75 ? '#ff5a3c' : t > 45 ? '#ffc44d' : '#fff8e8';
    const hx = p.x + (p.dir === 'left' ? -5 : p.dir === 'right' ? 5 : 0), hy = p.y - 9;
    pline(sx(hx), sy(hy) + 1, sx(x), sy(y) + 1, 'rgba(58,36,52,0.5)');
    pline(sx(hx), sy(hy), sx(x), sy(y), col);
    const step = Math.floor(time * (wild ? 16 : 7)) % 2, spr = S.FISH_ART[f.sp] ? S.fishGiant(f.sp, ang, step) : S.shellGiant(f.sp, step);
    wg.drawImage(spr, sx(x - spr.width / 2), sy(y - spr.height / 2));
    thrash -= dt;
    if (thrash <= 0) {
      thrash = wild ? 0.07 : 0.3;
      burst(x, y, wild ? 4 : 2, [PAL.foam, '#bfeef2', '#ffffff'], wild ? 46 : 24, 130, 0.5);
      if (wild) rings.push({ x, y, t: 0, dur: 0.4, water: true });
    }
  }

  // ---------- 馋猫 ----------
  let catLeft = false;
  function queueCat() {
    const c = G.Events.cat;
    if (!c || c.state === 'home') return;                     // 住下的归 ui/cats.js 画
    const a = c.actor;
    if (a.dir === 'left') catLeft = true; else if (a.dir === 'right') catLeft = false;
    const pose = a.moving ? 'walk' : c.state === 'wait' ? 'back' : 'front';
    const spr = X.cat(pose, Math.floor(a.anim * 9) % 2, pose === 'walk' && catLeft);
    if (!onScreen(a.x - 12, a.y - 20, 24, 24)) return;
    ellipse(sx(a.x), sy(a.y), 6, 2, PAL.shadow);
    const x = Math.round(a.x - spr.width / 2), y = Math.round(a.y - spr.height + 2);
    list.push({ sort: a.y, c: spr, x, y });
    if (c.dish && G.Icons.has(c.dish)) list.push({ sort: a.y + 0.1, c: G.Icons.get(c.dish), x: x + (catLeft ? -9 : spr.width - 7), y: y - 2 });
  }
  /** 馋猫头顶的气泡：盯上了菜。 */
  function drawCatBubble() {
    const c = G.Events.cat;
    if (!c || !G.Sim.seen(c.actor)) return;
    const x = sx(c.actor.x), y = sy(c.actor.y);
    if (c.state === 'wait') {
      const bob = Math.floor(time * 4) % 2;
      wg.drawImage(bubble(), x - 11, y - 38 - bob);
      const id = G.DISH_ORDER.find((q) => G.state.dishes[q] > 0);
      if (id) wg.drawImage(G.Icons.get(id), x - 8, y - 37 - bob);
      patienceBar(x - 8, y - 21 - bob, 16, c.t / G.Events.CAT_WAIT);
    }
  }

  // ---------- 渔火时刻 ----------
  /** 整个村子泛起暖光，天灯一盏盏往上飘。 */
  function drawGlow(dt) {
    warmth = G.clamp(warmth + (G.Glow.active() ? dt : -dt) * 1.6, 0, 1);
    if (warmth > 0) {
      const r = G.map.restaurant;
      const cx = (r.ox + r.w / 2) * TILE - cam.x, cy = (r.oy + r.h / 2) * TILE - cam.y;
      wg.globalCompositeOperation = 'lighter';
      const pulse = 0.85 + 0.15 * Math.sin(time * 3);
      const g = wg.createRadialGradient(cx, cy, 6, cx, cy, 190);
      g.addColorStop(0, `rgba(255,150,40,${0.34 * warmth * pulse})`); g.addColorStop(1, `rgba(255,120,30,${0.07 * warmth})`);
      wg.fillStyle = g;
      wg.fillRect(0, 0, viewW, viewH);
      wg.globalCompositeOperation = 'source-over';
      const lamp = X.lamp(), n = Math.round(viewW * viewH / 5200) + 4;
      for (let i = 0; i < n; i++) {
        const k = (time * (0.05 + 0.02 * (i % 3)) + i * 0.618) % 1;
        const x = Math.round(((i * 0.382 + 0.13) % 1) * viewW + Math.sin(time * 0.9 + i) * 5), y = Math.round((1 - k) * (viewH + 24) - 12);
        wg.globalAlpha = warmth * (k > 0.8 ? (1 - k) / 0.2 : Math.min(1, k * 6)) * 0.95;
        wg.fillStyle = 'rgba(255,190,90,0.2)';
        wg.fillRect(x - 3, y - 1, 15, 14); wg.fillRect(x - 1, y - 3, 11, 18);
        wg.drawImage(lamp, x, y);
      }
      wg.globalAlpha = 1;
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 1.8);
      wg.fillStyle = `rgba(255,224,150,${0.55 * flash})`;
      wg.fillRect(0, 0, viewW, viewH);
    }
  }

  const TURN = Math.PI * 2, NOTCH = 9;      // 虚线每转过一节，中间分几张画
  /** 出手范围圈：转动的虚线，底下垫一道暗色，沙地和水面上都看得清。刚出过手时从头补起，补满了才能再出手。 */
  function drawRing() {
    const r = G.Sim.ring();
    if (!r) return;
    const p = G.player, tool = G.tool(G.state), charge = 1 - p.cooldown / tool.cooldown, size = Math.ceil(r) + 2, dashes = Math.max(8, Math.round((TURN * r) / 9));
    const nearby = p.cooldown <= 0 && G.Fishing.nearest(p.x, p.y, r, (f) => !G.Fishing.hidden(f) && f.def.tier <= tool.tier), at = Math.floor(((time * 0.35 * dashes) / TURN) * NOTCH) % NOTCH;
    const c = stamp(`ring:${r}:${at}:${nearby ? 1 : 0}`, size * 2, size * 2, (b) => {
      const n = Math.ceil(TURN * r * 1.3);
      for (const [col, low] of [['rgba(58,36,52,0.38)', 1], [nearby ? '#95ff92' : '#fff8da', 0]]) for (let i = 0, last = ''; i < n; i++) {
        const a = (i / n) * TURN, x = Math.round(size + Math.cos(a) * r), y = Math.round(size + Math.sin(a) * r);
        if (Math.floor((a / TURN) * dashes * 2 + (at / NOTCH) * 2) % 2 || last === x + ',' + y) continue;
        last = x + ',' + y;
        b.p(x, y + low, col);
      }
    });
    const cx = sx(p.x), cy = sy(p.y);
    if (charge < 1) { wg.save(); wg.beginPath(); wg.moveTo(cx, cy); wg.arc(cx, cy, size + 2, 0, TURN * Math.max(0, charge)); wg.clip(); }
    wg.drawImage(c, cx - size, cy - size);
    if (charge < 1) wg.restore();
  }

  function drawSpears() {
    for (const sp of G.spears) {
      const k = sp.dur > 0 ? Math.min(1, sp.t / sp.dur) : 1;
      const x = sp.x0 + (sp.x1 - sp.x0) * k, y = sp.y0 + (sp.y1 - sp.y0) * k;
      const dx = sp.x1 - sp.x0, dy = sp.y1 - sp.y0, d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      if (sp.hand) {
        wg.fillStyle = '#fff8e8';
        wg.fillRect(Math.round(sx(x) - uy * 3), Math.round(sy(y) + ux * 3), 2, 2);
        wg.fillRect(sx(x), sy(y), 2, 2);
        wg.fillRect(Math.round(sx(x) + uy * 3), Math.round(sy(y) - ux * 3), 2, 2);
      } else {
        const lv = G.state.buildings.workshop;
        pline(sx(x - ux * 10), sy(y - uy * 10), sx(x - ux * 2), sy(y - uy * 2), lv === 1 ? '#d8cf78' : '#d7a468');
        pline(sx(x - ux * 2), sy(y - uy * 2), sx(x + ux), sy(y + uy), lv >= 4 ? '#bfe6f6' : '#eef0f4');
      }
    }
  }

  function drawEffects(dt) {
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i];
      m.t += dt;
      if (m.t > 0.5) { marks.splice(i, 1); continue; }
      const r = Math.round(6 - m.t * 8), x = sx(m.x), y = sy(m.y);
      wg.fillStyle = 'rgba(255,248,232,0.9)';
      for (const [ax, ay] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { wg.fillRect(x + ax * r, y + ay * r, 2, 1); wg.fillRect(x + ax * r + (ax > 0 ? 1 : 0), y + ay * r, 1, 2 * ay > 0 ? -2 : 2); }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const g = rings[i];
      g.t += dt;
      if (g.t > g.dur) { rings.splice(i, 1); continue; }
      const k = g.t / g.dur, r = 3 + k * 7;
      wg.fillStyle = g.water ? `rgba(240,253,255,${1 - k})` : `rgba(248,233,184,${1 - k})`;
      const n = 14;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * Math.PI * 2;
        wg.fillRect(Math.round(sx(g.x) + Math.cos(a) * r), Math.round(sy(g.y) + Math.sin(a) * r * 0.6), 1, 1);
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += dt;
      if (p.t > p.dur) { parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      wg.fillStyle = p.col;
      wg.fillRect(sx(p.x), sy(p.y), 1, 1);
    }
  }

  const even = (rgb) => Px.halo([[0, rgb, 1], [1, rgb, 0]]);
  const HOLE = Px.halo([[0, '0,0,0', 0.95], [0.55, '0,0,0', 0.5], [1, '0,0,0', 0]], 2), LAMP = even('255,190,90'), AMBER = even('255,196,112'), EMBER = even('255,170,70');
  /** 把一团光的中心摆在画面的 (x, y)。 */
  const shine = (g, c, x, y) => g.drawImage(c, Math.round(x) - (c.width >> 1), Math.round(y) - (c.height >> 1));
  /** 夜色压下来，灯照到的地方亮着。lit：亮着的灯 [{ x, y, r }]；own：主角身边那一小圈，躺在床上时没有；soft：灯影有多浓，海上淡一点。 */
  function drawNight(alpha, lit, own, soft) {
    lit = lit.filter((l) => onScreen(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2));
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, viewW, viewH);
    lg.fillStyle = `rgba(22,24,66,${alpha})`;
    lg.fillRect(0, 0, viewW, viewH);
    lg.globalCompositeOperation = 'destination-out';
    for (const l of lit) shine(lg, HOLE(l.r), l.x - cam.x, l.y - cam.y);
    if (own !== false) shine(lg, HOLE(30), G.player.x - cam.x, G.player.y - lift(G.player) - 10 - cam.y);
    wg.drawImage(light, 0, 0);
    const glow = (op, reach, art, a) => {
      wg.globalCompositeOperation = op; wg.globalAlpha = Math.min(1, a * alpha / 0.56);
      for (const l of lit) shine(wg, art(l.r * reach), l.x - cam.x, l.y - cam.y);
    };
    // 雪地本来就白，再加亮就成了一片惨白：改成往暖里染
    if (G.Town.at ? G.Town.at === 'snow' : G.Year.look(G.state) === 'snow') { glow('multiply', 1, AMBER, 0.62); glow('lighter', 0.5, EMBER, 0.1); }
    else glow('lighter', 0.8, LAMP, soft || 0.32);
    wg.globalCompositeOperation = 'source-over'; wg.globalAlpha = 1;
  }

  function drawFloats(dt) {
    if (!floats.length && !fxDirty) return;
    fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.clearRect(0, 0, fx.width, fx.height);
    fxDirty = floats.length > 0;
    fg.textAlign = 'left'; fg.textBaseline = 'middle'; fg.lineJoin = 'round';
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      f.t += dt;
      if (f.t > f.dur) { floats.splice(i, 1); continue; }
      const k = f.t / f.dur;
      const px = Math.round(f.size * unit);
      fg.font = `${px}px "ZCOOL KuaiLe", "PingFang SC", "Microsoft YaHei", sans-serif`;
      const w = fg.measureText(f.text).width, iw = f.icon ? 10 * unit : 0;
      const x = (f.x - cam.x) * unit - (w + iw) / 2;
      const y = (f.y - cam.y - 16 * (1 - Math.pow(1 - k, 2))) * unit;
      fg.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      if (f.icon && G.Icons.has(f.icon)) {
        fg.imageSmoothingEnabled = false;
        fg.drawImage(G.Icons.get(f.icon), x, y - 5 * unit, 9 * unit, 9 * unit);
      }
      fg.lineWidth = Math.max(2, unit * 1.3);
      fg.strokeStyle = PAL.line;
      fg.strokeText(f.text, x + iw, y);
      fg.fillStyle = f.color;
      fg.fillText(f.text, x + iw, y);
    }
    fg.globalAlpha = 1;
  }

  // ---------- 客人：身体、桌上的菜、头顶的气泡 ----------
  const SIT = { sit: true };
  const isSitting = (c) => c.state === 'decide' || c.state === 'wait' || c.state === 'eat';
  let bubbleArt = null;
  /** 头顶的气泡。gold 为真时是金色的：菜好了，等着端。 */
  function bubble(gold) {
    if (!bubbleArt) {
      bubbleArt = [['#fff8e8', '#eadfc8'], ['#ffe27a', '#e8b23a']].map(([col, low]) => {
        const b = Px.brush(20, 22);
        b.r(1, 0, 18, 20, col).r(0, 1, 20, 18, col).r(8, 20, 4, 1, col).r(9, 21, 2, 1, col);
        b.r(1, 18, 18, 1, low);
        return Px.out(b);
      });
    }
    return bubbleArt[gold ? 1 : 0];
  }
  function patienceBar(x, y, w, frac) {
    wg.fillStyle = PAL.line;
    wg.fillRect(x - 1, y - 1, w + 2, 4);
    wg.fillStyle = '#6b5560';
    wg.fillRect(x, y, w, 2);
    wg.fillStyle = frac > 0.5 ? '#6fbf55' : frac > 0.25 ? '#f2c03a' : '#e2483a';
    wg.fillRect(x, y, Math.max(1, Math.round(w * G.clamp(frac, 0, 1))), 2);
  }

  function queueCustomers() {
    const tables = G.map.restaurant.tables;
    for (const c of G.customers) {
      if (!c.lookObj) c.lookObj = c.home ? S.ZHOU : c.town ? G.TownArt.stranger(c.town, c.seed) : S.look(c.seed);
      queueActor(c.actor, c.lookObj, isSitting(c) ? SIT : null);
      if (c.state === 'eat' && c.order && tables[c.table] && G.Icons.has(c.order)) {
        const t = tables[c.table];
        list.push({ sort: (t.y + 1) * TILE, c: G.Icons.get(c.order), x: t.x * TILE, y: t.y * TILE - 6 });
      }
    }
  }

  // ---------- 居民 ----------
  function queueResidents() {
    for (const n of G.npcs) {
      if (n.inside || n.customer) continue;          // 进屋了；在小馆吃饭时跟客人一起画
      const job = n.res.job || '';
      if (!n.lookObj || n.lookJob !== job) { n.lookObj = S.jobLook(S.look(n.res.look), n.res.job); n.lookJob = job; }
      queueActor(n.actor, n.lookObj, n.actor.carry ? { carry: n.actor.carry } : null);
    }
  }

  function drawBubbles() {
    for (const c of G.customers) {
      const a = c.actor;
      if (!onScreen(a.x - 12, a.y - 52, 24, 54) || !G.Sim.seen(a)) continue;
      const x = sx(a.x), y = sy(a.y);
      if (c.state === 'queue') {
        patienceBar(x - 6, y - 28, 12, c.patience / c.patienceMax);
      } else if (c.state === 'decide') {
        const n = 1 + (Math.floor(time * 3) % 3);
        wg.drawImage(bubble(), x - 11, y - 47);
        wg.fillStyle = PAL.line;
        for (let i = 0; i < n; i++) wg.fillRect(x - 5 + i * 4, y - 37, 2, 2);
      } else if (c.state === 'wait') {
        const cooking = !c.order && c.stage === 'cooking';
        const bob = c.server || cooking ? 0 : Math.floor(time * (c.order ? 4 : 2) + c.id) % 2;
        if (c.server) wg.globalAlpha = 0.6;                     // 已经有人去上菜了
        wg.drawImage(bubble(!!c.order), x - 11, y - 47 - bob);
        if (c.order) {
          wg.drawImage(G.Icons.get(c.order), x - 8, y - 46 - bob);
          if (c.fine) wg.drawImage(X.mark('fine'), x + 3, y - 36 - bob);
        } else if (c.want || c.hint) {
          const sway = cooking ? Math.floor(time * 6 + c.id) % 2 : 0;      // 灶上做着：菜跟着锅颠
          wg.drawImage(G.Icons.get(c.want || (c.hint === 'soup' ? 'pot' : c.hint)), x - 8, y - 46 - bob - sway);
          if (cooking) for (let i = 0; i < 3; i++) { wg.fillStyle = 'rgba(255,255,255,0.9)'; wg.fillRect(x - 6 + i * 5 + Math.round(Math.sin(time * 5 + i * 2)), y - 50 - Math.floor((time * 6 + i * 2) % 5), 2, 2); }
          else wg.drawImage(X.mark(c.hint ? 'maybe' : c.stage === 'lack' ? 'none' : 'todo'), x + 2, y - 37 - bob);
        } else {
          // 一样都点不到：空盘子加一个红色叹号
          wg.fillStyle = '#d6c8ac'; wg.fillRect(x - 6, y - 36 - bob, 9, 2);
          wg.fillStyle = '#efe4cc'; wg.fillRect(x - 5, y - 38 - bob, 7, 2);
          wg.fillStyle = '#e2483a'; wg.fillRect(x + 4, y - 43 - bob, 2, 5); wg.fillRect(x + 4, y - 36 - bob, 2, 2);
        }
        wg.globalAlpha = 1;
        if (c.special || c.mood || c.guest) wg.drawImage(X.mark(c.special ? 'star' : c.mood || 'guest'), x - 14, y - 50 - bob);
        if (c.server || G.player.orders.includes(c)) {
          wg.fillStyle = '#317444';
          wg.fillRect(x + 4, y - 49, 10, 10);
          wg.fillStyle = '#fff8d2';
          for (let i = 0; i < 7; i++) wg.fillRect(x + 6 + i, y - 43 - Math.abs(i - 2), 1, 2);
        }
        if (!c.home) patienceBar(x - 8, y - 30 - bob, 16, c.patience / c.patienceMax);
      }
    }
  }

  function progressBar(cx, top, frac) {
    const w = 24, x = sx(cx) - w / 2, y = sy(top);
    const k = Math.max(1, Math.round(w * G.clamp(frac, 0, 1)));
    wg.fillStyle = PAL.line; wg.fillRect(x - 1, y - 1, w + 2, 5);
    wg.fillStyle = '#6b5560'; wg.fillRect(x, y, w, 3);
    wg.fillStyle = '#ffc44d'; wg.fillRect(x, y, k, 3);
    wg.fillStyle = '#ffe9a0'; wg.fillRect(x, y, k, 1);
  }

  /** 上方飘个气泡，提醒这里有东西可收。gold 是催得急一点。 */
  function remind(cx, top, icon, gold) {
    if (!onScreen(cx - 12, top - 6, 24, 30)) return;
    const bob = Math.round(Math.sin(time * 4) * 1.5);
    wg.drawImage(bubble(gold), sx(cx) - 11, sy(top) - 2 + bob);
    wg.drawImage(G.Icons.get(icon), sx(cx) - 8, sy(top) - 1 + bob);
  }

  /** 工地上方的进度条；菜园熟了飘一棵菜，鱼笼、机器过半飘一条鱼（满了是金色）。 */
  function drawSites() {
    const s = G.state;
    const going = (id) => G.Building.site(s, id);
    for (const site of G.Building.sites(s)) {
      const { x: cx, top } = G.Works.siteAt(site.id);
      if (!onScreen(cx - 32, top - 10, 64, 20)) continue;
      if (!G.map.plots[site.id]) wg.drawImage(G.Icons.get('hammer'), sx(cx) - 31, sy(top) - 7);
      progressBar(cx, top, G.Building.progress(s, site.id) || 0);
    }
    if (s.buildings.garden > 0 && s.garden.ripe && !going('garden')) {
      const g = G.map.plots.garden;
      remind((g.x + g.w / 2) * TILE, g.y * TILE - 20, 'veg');
    }
    // 笼子、机器的箱子过半了提醒一声；接上运输线的自己会送走，不用管
    const caught = G.Trap.count(s);
    if (caught * 2 >= G.Trap.cap(s) && !G.Auto.linked(s, 'trap')) {
      const o = trapNear();
      remind((o.x + 0.5) * TILE, o.y * TILE - 32, 'crucian', caught >= G.Trap.cap(s));
    }
    for (const id of G.Auto.IDS) {
      const n = G.Auto.count(s, id), cap = G.Auto.cap(s, id);
      if (!s.buildings[id] || n * 2 < cap || G.Auto.linked(s, id) || going(id)) continue;
      const q = G.Works.boxAt(id), box = G.Auto.box(s, id);
      remind(q.x, q.y - 34, Object.keys(box).sort((a, b) => box[b] - box[a])[0], n >= cap);
    }
    const ready = sail ? -1 : s.daily.boat.list.findIndex((q, i) => G.Boat.ready(s, i));      // 船要的货，有一箱齐了
    if (ready >= 0) {
      const o = G.map.objects.find((q) => q.kind === 'boat');
      if (o) remind((o.x + 0.5) * TILE, o.y * TILE - 26, s.daily.boat.list[ready].sp || 'gift', true);
    }
  }

  /** 灶眼和老汤锅上方的小进度条。 */
  function drawStoveBars() {
    const s = G.state, r = G.map.restaurant;
    const def = G.stoveDef(s);
    const x0 = r.ox * TILE, y0 = r.oy * TILE - 20;
    if (G.Sim.where() !== 'one' || !onScreen(x0, y0, 48, 8)) return;
    const bar = (cx, w, frac) => {
      wg.fillStyle = PAL.line;
      wg.fillRect(sx(cx - w / 2) - 1, sy(y0) - 1, w + 2, 4);
      wg.fillStyle = '#6b5560';
      wg.fillRect(sx(cx - w / 2), sy(y0), w, 2);
      wg.fillStyle = '#ffc44d';
      wg.fillRect(sx(cx - w / 2), sy(y0), Math.max(1, Math.round(w * G.clamp(frac, 0, 1))), 2);
    };
    for (let i = 0; i < def.slots; i++) {
      const cur = s.stove.slots[i];
      if (cur) bar(Math.round(x0 + ((i + 0.5) * 32) / def.slots), def.slots > 2 ? 6 : 10, cur.t / cur.dur);
    }
    if (s.pot.n) bar(x0 + 40, 10, s.pot.t / G.Pot.TIME);       // 老汤锅在灶台右边那一格
  }

  Object.assign(R, { bubble, bar: patienceBar, remind });
  /** 外部模块（营业、建造）往这一帧里加东西：气泡、进度条等。 */
  R.overlays = [];

  function drawFeedback(dt) {
    const p = G.player, it = p.intent;
    const selected = G.Input.focus() || it?.obj || it?.fish;
    if (selected) {
      const o = selected;
      const x = sx(o.act && o.w ? o.x * TILE : o.x - 9);
      const y = sy(o.act && o.w ? o.y * TILE - (o.tall || 0) - lift(o) : o.y - 9);
      const w = o.w ? o.w * TILE : 18, h = o.h ? o.h * TILE + (o.tall || 0) : 18;
      wg.fillStyle = '#fff9ca';
      for (const dx of [0, w]) for (const dy of [0, h]) {
        wg.fillRect(x + dx, y + dy, dx ? -5 : 5, 1);
        wg.fillRect(x + dx, y + dy, 1, dy ? -5 : 5);
      }
    }
    const g = G.UI.target;
    if (g && !g.home && !p.serve && !G.Sim.paused) {
      const at = g.fish || g, q = g.obj && g.obj.floor === 2 ? { x: at.x, y: at.y - lift(g.obj) } : spot(at.x, at.y), there = q.x === at.x;      // 屋顶盖着、隔着楼板，就指门口、指楼梯
      const x = sx(q.x);
      const y = sy(q.y) - (!there ? 0 : g.customer ? 53 : g.obj ? 14 + (g.obj.tall || 0) : g.light ? MAST[g.light] + 24 : 10) + Math.round(Math.sin(time * 5) * 2);
      for (let i = 0; i < 6; i++) {
        wg.fillStyle = PAL.line;
        wg.fillRect(x - 6 + i, y - 6 + i, 13 - i * 2, 2);
        wg.fillStyle = '#ffdc4b';
        wg.fillRect(x - 5 + i, y - 6 + i, 11 - i * 2, 1);
      }
    }
    for (let i = catches.length - 1; i >= 0; i--) {
      const c = catches[i], t = Math.min(1, c.t += dt * 1.6);
      const x = G.lerp(sx(c.x), c.tx, t), y = G.lerp(sy(c.y), c.ty, t) - 26 * Math.sin(Math.PI * t);
      const w = c.big ? 32 : 16;
      wg.drawImage(G.Icons.get(c.sp), Math.round(x) - w / 2, Math.round(y) - w / 2, w, w);
      if (t >= 1) catches.splice(i, 1);
    }
  }

  const FLAGS = ['#e2483a', '#ffd342', '#56be9c', '#5a9ad8'];
  const EAVE = 305, TOP_EAVE = 264; // 小馆门前的屋檐、二楼的屋檐在哪一行（像素）
  /** 鱼宴当天：沿后墙拉两串三角彩旗，两张画轮着飘；还没有墙的时候，挂在三根竹竿上。 */
  function bunting(r, y) {
    const w = (r.w * TILE - 4) / 2, poles = r.stage === 'A', wave = Math.floor(time * 3) % 2;
    wg.drawImage(stamp(`bunting:${w}:${poles}:${wave}`, w * 2 + 4, 29, (b) => {
      if (poles) for (let i = 0; i < 3; i++) b.r(i * w, 0, 4, 28, PAL.line).r(1 + i * w, 1, 2, 26, '#c9b45a');
      for (let side = 0; side < 2; side++) for (let i = 0, last = null; i <= w; i++) {
        const k = i / w, top = 3 + Math.round(4 * k * (1 - k) * 11), x = 1 + side * w + i, from = last == null ? top : Math.min(top, last);
        b.r(x, from, 1, Math.max(top, last || 0) - from + 1, PAL.line);
        last = top;
        const n = Math.floor(i / 8), at = i % 8;
        if (at < 6) b.r(x, top + 1, 1, [2, 5, 7, 6, 4, 1][at] + (at > 1 && at < 5 ? (wave + n) % 2 : 0), FLAGS[(n + side) % FLAGS.length]);
      }
    }), sx(r.ox * TILE + 1), sy(y) - 3);
  }

  /** 过节那天，沿后墙挂一串红灯笼；还没有墙的时候挂在竹竿上。 */
  function garland(r, y) {
    const x0 = r.ox * TILE + 2, w = r.w * TILE - 4, n = Math.round(w / 24), id = G.Fest.dress(G.state);
    for (let i = 0; i < n; i++) {
      const x = sx(x0 + (i + 0.5) * w / n), sway = Math.round(Math.sin(time * 1.6 + i));
      if (r.stage === 'A') { wg.fillStyle = PAL.line; wg.fillRect(x - 1, sy(y) - 2, 3, 28); wg.fillStyle = '#c9b45a'; wg.fillRect(x, sy(y) - 1, 1, 26); }
      const c = id ? G.FestArt.hang(id, i) : X.lamp();
      wg.drawImage(c, x - (c.width >> 1) + sway, sy(y));
    }
  }
  const wrap = (v, n) => ((v % n) + n) % n;
  const PETAL = { spring: ['#ffc4d4', '#ffdfe8'], autumn: ['#e2602f', '#f0a03a'] };
  /** 四季在空中飘的：雪花、花瓣、落叶；夏天夜里是萤火虫。跟着地面走，不粘在屏幕上。 */
  function drift(look, sky, clock) {
    const at = (i, vx, vy, sway) => [Math.floor(wrap(i * 97.3 + time * vx + Math.sin(time * 1.3 + i) * sway - cam.x, viewW)), Math.floor(wrap(i * 53.7 + time * vy - cam.y, viewH))];
    if (sky === '飘雪') {
      for (let i = 0; i < 64; i++) {
        const [x, y] = at(i, -9 - i % 5, 24 + i % 7 * 3, 5), big = i % 3 === 0 ? 2 : 1;
        wg.fillStyle = 'rgba(255,255,255,0.92)';
        wg.fillRect(x, y, big, big);
      }
    } else if (PETAL[look] && sky !== '小雨') {
      for (let i = 0; i < 9; i++) {
        const [x, y] = at(i, 14 + i % 4 * 4, 11 + i % 3 * 4, 9), turn = Math.floor(time * 3 + i) % 2;
        wg.fillStyle = PETAL[look][i % 2];
        wg.fillRect(x, y, turn ? 2 : 1, turn ? 1 : 2);
      }
    } else if (look === 'summer' && clock >= 18.5) {
      for (let i = 0; i < 12; i++) {
        const [x, y] = at(i, 3, 2, 14), a = Math.sin(time * 2 + i * 1.7);
        if (a < 0) continue;
        wg.fillStyle = `rgba(216,255,130,${0.3 * a})`; wg.fillRect(x - 1, y - 1, 3, 3);
        wg.fillStyle = `rgba(240,255,170,${a})`; wg.fillRect(x, y, 1, 1);
      }
    }
  }

  function atmosphere(env) {
    const r = G.map.restaurant, fest = G.Year.fest(env.state) || G.Fest.dress(env.state), at = G.Sim.where(), inside = at === 'one';
    if (fest) garland(r, inside ? r.oy * TILE - 27 : at === 'out' && env.state.buildings.inn ? TOP_EAVE : EAVE);      // 掀开屋顶时挂在后墙上；盖着的时候挂在屋檐下
    // 门边挂旗，等级越高越长，配色跟随玩家选的街灯。
    const level = env.state.buildings.restaurant;
    const trim = env.state.lantern === 'red' ? '#ed6951' : env.state.lantern === 'jade' ? '#56be9c' : '#ffca50';
    if (inside) for (const side of [-1, 1]) {
      const x = sx((r.door[0].x + 1 + side * 1.5) * TILE), y = sy(r.door[0].y * TILE);
      wg.fillStyle = PAL.line;
      wg.fillRect(x, y - 8, 2, 18);
      wg.fillRect(x - 4, y - 8, 10, 3);
      wg.fillStyle = trim;
      wg.fillRect(x - 3, y - 6, 8, 6 + level);
      wg.fillStyle = '#ab4532';
      for (let i = 0; i < level; i++) wg.fillRect(x - 2 + i % 3 * 2, y - 4 + Math.floor(i / 3) * 3, 1, 2);
    }
    if (G.Feast.phase(env.state) === 'day') bunting(r, inside ? r.oy * TILE - 25 : EAVE - 2);
    if (env.busy && inside) {
      for (let i = 0; i < 3; i++) {
        const k = (time * 10 + i * 6) % 18;
        wg.fillStyle = `rgba(255,250,223,${0.9 - k / 20})`;
        wg.fillRect(sx(r.ox * TILE + 10 + i * 5 + Math.sin(k / 3) * 2), sy(r.oy * TILE - 8 - k), 2, 4);
      }
    }
    if (G.Year.sky(G.state) === '小雨') {
      wg.fillStyle = 'rgba(197,229,255,.55)';
      for (let i = 0; i < 48; i++) {
        const x = (i * 97 + time * 22) % viewW, y = (i * 53 + time * 116) % viewH;
        wg.fillRect(Math.floor(x), Math.floor(y), 1, 4);
      }
    }
  }

  /** 按前后顺序画一队东西。 */
  function paint(queue) {
    queue.sort((a, b) => a.sort - b.sort);
    for (const it of queue) {
      if (it.actor) {
        if (!it.actor.wade && !(it.opts && (it.opts.sit || it.opts.up))) ellipse(sx(it.actor.x), sy(it.y), 5, 2, PAL.shadow);
        drawActor(it);
      } else {
        if (it.alpha != null && it.alpha < 1) wg.globalAlpha = it.alpha;
        wg.drawImage(it.c, it.x - cam.x, it.y - cam.y);
        wg.globalAlpha = 1;
      }
    }
  }
  function drawVeil(dt) {
    if (veil <= 0) return;
    veil = Math.max(0, veil - dt * 2.6);
    wg.fillStyle = `rgba(36,27,44,${veil})`;
    wg.fillRect(0, 0, viewW, viewH);
  }

  // ---------- 小屋里面 ----------
  const ZED = ['111', '001', '010', '100', '111'];
  /** 站着的照常；坐着的跟着椅子走，躺着的横过来。 */
  function queueSeated(a, look, on) {
    if (!on) return queueActor(a, look);
    const q = G.DecorArt.seat(on, time, look);
    list.push(q.c ? q : { sort: q.sort, y: q.y, actor: { x: q.x, y: q.y, dir: 'down', moving: false }, look, opts: { up: true } });
  }

  function drawInside(dt) {
    const s = G.state, p = G.player, Rm = G.Room, H = G.Home, box = Rm.box(H.map);
    if (frame) aim(); else follow(dt);

    const abed = H.waking > 0 || H.asleep, who = !abed ? '' : H.asleep || H.waking > 0.8 ? 'asleep' : 'awake';
    const env = { state: s, time, who };
    const left = box.x - cam.x, roof = box.y - cam.y;
    const trying = (frame && R.trying) || {};                 // 正试着的墙纸、地板
    wg.drawImage(Rm.shell(H.map, trying.paper != null ? trying.paper : s.home.wall, trying.board != null ? trying.board : s.home.floor), left, roof);
    for (const o of H.map.objects) if (o.kind === 'furn') o.busy = !frame && (H.seat === o || !!(H.guest && H.guest.on === o));      // 有人坐着的摇椅、秋千一直晃
    const things = H.map.objects.filter((o) => o.kind !== 'guest' && !o.held).map((o) => Rm.sprite(o, env));
    paint(things.filter((q) => q.sort < 0));                  // 挂墙上的、铺地上的
    Rm.beam(wg, cam.x, cam.y, s, H.map);
    for (const fn of R.rooms) fn(wg, cam, time, false);
    list.length = 0;
    list.push(...things.filter((q) => q.sort >= 0));
    if (!abed && !frame) queueSeated(p, S.her(s), H.seat);    // 布置的时候人先躲开
    if (H.guest && !frame) queueSeated(H.guest.actor, S.jobLook(S.look(H.guest.actor.seed), H.guest.actor.job), H.guest.on);
    paint(list);
    for (const fn of R.rooms) fn(wg, cam, time, true);

    drawEffects(dt);
    // 天刚亮的时候一点点亮起来；天黑以后靠油灯和炉火
    const dawn = H.waking > 0 ? 0.5 * Math.min(1, H.waking / 1.2) : 0;
    const dark = frame ? 0 : H.asleep ? 0.6 : Math.max(dawn, s.clock >= 18 ? nightAlpha(s.clock) * 0.8 : 0);      // 布置的时候点着大灯
    if (dark > 0.01) drawNight(dark, abed ? [] : H.map.lights, !abed);
    wg.fillStyle = '#241b2c';                                 // 墙外面一片黑，灯光也漏不出去
    wg.fillRect(0, 0, viewW, roof); wg.fillRect(0, roof + box.h, viewW, viewH);
    wg.fillRect(0, 0, left, viewH); wg.fillRect(left + box.w, 0, viewW, viewH);
    const bed = H.map.objects.find((o) => o.kind === 'bed');
    if (who === 'asleep') for (let i = 0; i < 3; i++) {       // 呼噜
      const k = (time * 0.45 + i / 3) % 1, x = Math.round(sx(bed.x * TILE + 22 + k * 9 + Math.sin(k * 7) * 2)), y = Math.round(sy(bed.y * TILE + 4 - k * 22));
      wg.fillStyle = `rgba(255,248,232,${k < 0.15 ? k / 0.15 : 1 - k})`;
      ZED.forEach((row, j) => [...row].forEach((c, n) => { if (c === '1') wg.fillRect(x + n, y + j, 1, 1); }));
    }
    drawFeedback(dt);
    drawVeil(dt);
    drawFloats(dt);
  }

  // ---------- 人在海上 ----------
  // 海图也按像素算坐标，村子嵌在最上头（G.SeaMap.HOME）。船和东西在哪归 places/sea.js 管，长什么样在 art/sea.js；这儿只管摆上去。
  const FAR = 0.72;                 // 海上看得远：画面缩到陆上的几成
  const reach = () => (G.Town.at === 'sea' ? FAR : 1);
  const FOG = 8;                    // 雾按几像素一格算，再放大抹匀
  const WAKE = 2.3;                 // 尾浪几秒散掉
  const BACK = { x: G.SeaMap.HOME.x * TILE, y: G.SeaMap.HOME.y * TILE };      // 村子的 (0, 0) 在海图的哪儿
  const lead = { x: 0, y: 0 };      // 镜头往船头多看多少
  const trail = [];                 // 尾浪：{ x, y, ang, k 多浓, t }
  // 海雾。was → n：正从哪一圈退到哪一圈，退了 k 成；at 上回什么时候算的、那时镜头在哪一格；any 画面里有没有雾
  const fog = { n: -1, was: -1, k: 1, mask: null, data: null, layer: null, at: 0, gx: 0, gy: 0, any: false };
  let jolt = 0, points = [], pointsT = 0, gulls = [];
  const wrapAt = (v, n) => ((v % n) + n) % n;

  /** 镜头朝船头多看一截。 */
  function chase(dt) {
    const p = G.player, top = G.Sea.SPEED[G.state.buildings.dock] * TILE * 1.15, k = 1 - Math.exp(-dt * (p.moving ? 1.5 : 1.1));
    lead.x += (G.clamp(p.vx / top, -1, 1) * viewW * 0.17 - lead.x) * k;
    lead.y += (G.clamp(p.vy / top, -1, 1) * (viewH - inset.top - inset.bottom) * 0.2 - lead.y) * k;
    glide.x = Math.round(lead.x); glide.y = Math.round(lead.y);             // 取整：船和镜头一起走，不抖
    follow(dt);
    glide.x = glide.y = 0;
    if (jolt > 0) { jolt = Math.max(0, jolt - dt); cam.x += Math.round(Math.sin(time * 70) * jolt * 7); }
  }

  /** 拿一张会循环的贴图铺满画面；(ox, oy) 是它在世界里挪了多远，from 是从世界的哪一行往下铺。 */
  function tiled(g, c, ox, oy, from) {
    const top = Math.max(0, (from == null ? -1e9 : from) - cam.y);
    if (top >= viewH) return;
    g.save(); g.beginPath(); g.rect(0, top, viewW, viewH - top); g.clip();
    for (let y = -wrapAt(cam.y - oy, c.height); y < viewH; y += c.height) for (let x = -wrapAt(cam.x - ox, c.width); x < viewW; x += c.width) g.drawImage(c, Math.floor(x), Math.floor(y));
    g.restore();
  }

  const SHORE = (G.MAP_H - 14) * TILE + BACK.y;                              // 从这一行往南都是水：浪从这儿画起
  const EDGE = G.MAP_H * TILE + BACK.y;                                      // 村子的地图到这一行为止
  /** 水面：底子一块块贴，上头两层慢慢涌的水、横纹、一道道浪花、反光。 */
  function drawWater() {
    const A = G.SeaArt, n = A.CHUNK, cx = Math.floor(cam.x / n), cy = Math.floor(cam.y / n), ex = Math.floor((cam.x + viewW - 1) / n), ey = Math.floor((cam.y + viewH - 1) / n);
    for (let y = cy; y <= ey; y++) for (let x = cx; x <= ex; x++) wg.drawImage(A.water(x, y, true), x * n - cam.x, y * n - cam.y);
    ahead: for (let y = cy - 1; y <= ey + 1; y++) for (let x = cx - 1; x <= ex + 1; x++) if (!A.water(x, y)) { A.water(x, y, true); break ahead; }      // 画面外头一圈先画好，一帧画一块
    tiled(wg, A.ripple(Math.floor(time * 2.5) % 4), 0, 0, EDGE);
  }
  /** 水面上动着的几层：涌、云影、浪花、反光。w 是风往哪边吹，warm 是晚霞有几成。 */
  function drawWaves(clock, w, warm) {
    const A = G.SeaArt, day = clock > 7 && clock < 17.5;
    tiled(wg, A.swell(0), time * (w.x * 7 + 2), time * w.y * 5, SHORE);
    tiled(wg, A.swell(1), time * (w.x * 10 - 2), time * (w.y * 7 + 2), SHORE);
    if (day) for (let i = 0; i < 4; i++) {                                    // 云影
      const W = viewW + 700, H = viewH + 520, x = wrapAt(i * 383 + time * (w.x * 9 + 1) - cam.x, W) - 300, y = wrapAt(i * 271 + time * w.y * 7 - cam.y, H) - 200;
      if (y + cam.y > SHORE - 40) wg.drawImage(A.cloud(i % 3), Math.floor(x), Math.floor(y));
    }
    // 浪花：海面分成一格一格，每格隔一阵冒一道，顺着风推一小段就碎了
    const CW = 47, CH = 27;
    for (let j = Math.floor(cam.y / CH) - 1; j * CH < cam.y + viewH; j++) for (let i = Math.floor(cam.x / CW) - 1; i * CW < cam.x + viewW; i++) {
      const h = G.hash2(i * 7 + 3, j * 13 + 1), t = time * (0.16 + h * 0.07) + h * 9, n = Math.floor(t), q = (t - n) / 0.72, roll = G.hash2(i + n * 31, j - n * 17);
      if (q > 1 || roll > 0.6) continue;
      const x = (i + G.hash2(i + n, j * 3)) * CW + w.x * q * 15, y = (j + G.hash2(i * 5, j + n)) * CH + w.y * q * 10;
      if (y > SHORE + 8) wg.drawImage(A.crest(roll < 0.1 ? 2 : roll < 0.32 ? 1 : 0, Math.min(4, Math.floor(q * 5))), sx(x), sy(y));
    }
    // 反光：白天零星几点，傍晚一片碎金，夜里只剩一点点
    const many = (day ? 0.2 : 0.08) + warm * 0.42;
    for (let j = Math.floor(cam.y / 34) - 1; j * 34 < cam.y + viewH; j++) for (let i = Math.floor(cam.x / 41) - 1; i * 41 < cam.x + viewW; i++) {
      const h = G.hash2(i * 11 + 5, j * 7 + 2), t = time * 0.9 + h * 13, n = Math.floor(t), q = (t - n) * (3 - warm);
      if (q > 1 || G.hash2(i - n * 13, j + n * 29) > many) continue;
      const x = (i + G.hash2(i + n * 3, j)) * 41, y = (j + G.hash2(i, j + n * 5)) * 34, c = A.glint(Math.min(3, Math.floor(q * 4)));
      if (y > SHORE) wg.drawImage(c, sx(x), sy(y));
    }
    drawWind(w);
  }
  /** 风：几缕白丝顺着风跑，跑到头打个小卷。看得出今天往哪边吹。 */
  function drawWind(w) {
    for (let i = 0; i < 4; i++) {
      const t = time * 0.21 + i * 0.27, n = Math.floor(t), q = (t - n) * 2.1;
      if (q > 1) continue;
      const x0 = wrapAt(G.hash2(n * 5 + i, 7) * 1400 - cam.x, viewW + 80) - 40, y0 = wrapAt(G.hash2(n * 3 + i, 9) * 1100 - cam.y, viewH) , run = 150 * q, fade = Math.sin(Math.PI * q);
      for (let k = 0; k < 34; k++) {
        const u = run - k * 2, c = Math.max(0, u - 118) / 9, bend = Math.sin(u * 0.045 + i * 2) * 4;
        if (u < 0) break;
        const fx = u - Math.max(0, u - 118) * 0.55 + Math.sin(c) * 4, fy = bend + (1 - Math.cos(c)) * -5;
        const x = Math.round(x0 + fx * w.x - fy * w.y), y = Math.round(y0 + fx * w.y + fy * w.x);
        if (y + cam.y < SHORE) continue;
        wg.fillStyle = `rgba(255,255,255,${(0.34 * fade * (1 - k / 34)).toFixed(3)})`;
        wg.fillRect(x, y, Math.abs(w.x) > 0.5 ? 2 : 1, 1);
      }
    }
  }
  /** 晚霞：水染得发紫，上头暖一点。 */
  function drawDusk(warm) {
    if (warm <= 0) return;
    const wash = (op, top, low) => {
      const g = wg.createLinearGradient(0, 0, 0, viewH), mix = (c, base) => `rgb(${c.map((v) => Math.round(base + (v - base) * warm)).join()})`, base = op === 'multiply' ? 255 : 0;
      g.addColorStop(0, mix(top, base)); g.addColorStop(1, mix(low, base));
      wg.globalCompositeOperation = op; wg.fillStyle = g; wg.fillRect(0, 0, viewW, viewH);
    };
    wash('multiply', [252, 198, 192], [226, 184, 218]);
    wash('lighter', [48, 18, 4], [28, 8, 18]);
    wg.globalCompositeOperation = 'source-over';
  }
  /** 最上头是自家的村子。底图和陆上用的是同一张，看不见村子的时候返回 null。 */
  function homeGround(look) {
    const v = G.map.village;
    if (cam.y >= EDGE + 8) return null;
    let g = grounds[''];
    if (!g || g.stage !== v.restaurant.stage || g.look !== look) g = grounds[''] = G.Tiles.build(v, look);
    else if (g.pier !== v.pier.level) { g.deck = G.Tiles.deck(v); g.pier = v.pier.level; }
    return g;
  }
  /** 把一整张村子大小的图贴到海图上头。sides：两边的岸照着边上倒过来接，反正多半罩在雾里。 */
  function layHome(c, sides) {
    const x = BACK.x - cam.x, y = BACK.y - cam.y;
    wg.drawImage(c, x, y);
    if (sides) for (const e of [x, x + 2 * c.width]) { wg.save(); wg.translate(e, y); wg.scale(-1, 1); wg.drawImage(c, 0, 0); wg.restore(); }
  }
  /** 村里的房子、树、街坊：借陆上那一套，镜头挪过去就行。天黑了返回亮着的灯。 */
  function drawHome(dt, env, dark) {
    const v = G.map.village;
    return G.Town.atHome(() => {
      cam.x -= BACK.x; cam.y -= BACK.y;
      list.length = 0;
      G.Lodge.frame(dt);
      for (const o of v.objects) {
        if (o.kind === 'sloop' || G.Lodge.hides(o) || !onScreen(o.x * TILE - 44, o.y * TILE - 64, o.w * TILE + 88, o.h * TILE + 104)) continue;
        const q = G.Objects.sprite(o, env);
        if (q) list.push({ sort: q.sort, c: q.c, x: q.x, y: q.y });
      }
      queueResidents();
      for (const fn of R.things) fn((sort, c, x, y, alpha) => { if (onScreen(x, y, c.width, c.height)) list.push({ sort, c, x, y, alpha }); }, env);
      paint(list);
      const n = v.lights.length, lit = dark ? G.Lodge.lights(v.lights.filter((_, i) => env.state.clock < 18 || env.state.clock >= 18 + i / n)) : [];
      cam.x += BACK.x; cam.y += BACK.y;
      return lit.map((l) => ({ x: l.x + BACK.x, y: l.y + BACK.y, r: l.r }));
    });
  }

  /** 尾浪：船尾往两边散开的两道白沫，中间一道搅碎的水。 */
  function drawWake(dt, t) {
    const p = G.player, v = Math.hypot(p.vx, p.vy), x = p.x - Math.cos(t.ang) * 21, y = p.y - Math.sin(t.ang) * 21, last = trail[trail.length - 1];
    for (const q of trail) q.t += dt;
    while (trail.length && trail[0].t > WAKE) trail.shift();
    if (v > 16 && (!last || Math.hypot(last.x - x, last.y - y) > 5)) trail.push({ x, y, ang: t.ang, k: Math.min(1, v / 85) * (t.dash > 0 || t.swift > 0 ? 1.25 : 1), t: 0, n: last ? last.n + 1 : 0 });
    for (const q of trail) {
      const a = q.t / WAKE, off = 4 + q.t * 9, k = q.k * (1 - a), nx = -Math.sin(q.ang), ny = Math.cos(q.ang);
      wg.fillStyle = `rgba(236,251,255,${(k * 0.72).toFixed(3)})`;
      for (const s of [-1, 1]) wg.fillRect(sx(q.x + nx * off * s), sy(q.y + ny * off * s * 0.86), a < 0.5 ? 3 : 2, 1);
      if (a > 0.45) continue;
      wg.fillStyle = `rgba(190,234,244,${(k * 0.55).toFixed(3)})`;
      const e = (G.hash2(q.n, 3) - 0.5) * 9;
      wg.fillRect(sx(q.x + nx * e), sy(q.y + ny * e), 3, 1); wg.fillRect(sx(q.x - nx * e * 0.7) + 1, sy(q.y - ny * e * 0.7) + 2, 2, 1);
    }
    if (v < 34) return;                                                       // 船头劈开的两道浪
    const cos = Math.cos(t.ang), sin = Math.sin(t.ang), k = Math.min(1, v / 100);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const u = 21 - i * 6 + Math.sin(time * 9 + i) * 1.2, w = s * (5 + i * 2.6 + (Math.floor(time * 8) + i) % 2);
      wg.fillStyle = `rgba(240,253,255,${(k * (0.9 - i * 0.16)).toFixed(3)})`;
      wg.fillRect(sx(p.x + u * cos - w * sin), sy(p.y + u * sin + w * cos * 0.9), 4 - (i >> 1), 1);
    }
  }

  /** 水底下的鱼群：一片影子，几条鱼；飞鱼躲船的时候跃出水面。 */
  function drawShoals(t) {
    const A = G.SeaArt;
    for (const q of t.shoals) {
      if (!onScreen(q.x - 60, q.y - 50, 120, 100)) continue;
      const def = G.FISH[q.sp], fade = Math.min(1, q.t / 0.9), rx = Math.round(q.wide * TILE * 0.9 + 10), ry = Math.round(rx * 0.72), c = A.shade(rx, ry);
      wg.globalAlpha = fade * 0.8;
      wg.drawImage(c, sx(q.x) - rx, sy(q.y) - ry + 3);
      for (const f of q.fish) {
        if (G.Fight.cur && G.Fight.cur.fish.x === f.x) continue;
        const run = q.v > def.cruise, hop = q.sp === 'flyfish' && run ? Math.max(0, Math.sin(q.t * 4.4 + f.ph * 2) - 0.1) * 15 : 0;
        const s = (def.len > 20 ? S.fishGiant : S.fish)(q.sp, f.ang, Math.floor(time * (def.still ? 1 : run ? 11 : 5) + f.ph) % 2);
        if (hop > 1) { wg.globalAlpha = fade; ellipse(sx(f.x), sy(f.y) + 1, 5, 1, 'rgba(8,22,58,0.4)'); f.air = true; }
        else if (f.air) { f.air = false; rings.push({ x: f.x, y: f.y, t: 0, dur: 0.45, water: true }); }
        wg.globalAlpha = fade * (hop > 1 ? 1 : 0.74);
        wg.drawImage(s, sx(f.x - s.width / 2), sy(f.y - s.height / 2) - Math.round(hop));
      }
      wg.globalAlpha = 1;
    }
  }
  /** 夜里鱼群微微发亮。画在夜色上头。 */
  function glowShoals(t, k) {
    wg.globalCompositeOperation = 'lighter';
    for (const q of t.shoals) {
      if (!onScreen(q.x - 60, q.y - 50, 120, 100)) continue;
      const rx = Math.round(q.wide * TILE * 0.9 + 14), ry = Math.round(rx * 0.72), pulse = 0.75 + 0.25 * Math.sin(time * 1.8 + q.x);
      wg.globalAlpha = k * pulse * Math.min(1, q.t) * 0.62;
      wg.drawImage(G.SeaArt.shade(rx, ry, true), sx(q.x) - rx, sy(q.y) - ry);
      for (const f of q.fish) { const s = S.fish(q.sp, f.ang, 0); wg.globalAlpha = k * 0.5; wg.drawImage(s, sx(f.x - s.width / 2), sy(f.y - s.height / 2)); }
    }
    wg.globalAlpha = 1;
    wg.globalCompositeOperation = 'source-over';
  }

  /** 礁石、灯底下的船和塔、漂着的东西、她的船，都排进队里。返回这一帧亮着的灯 [{ x, y, r, home? }]。 */
  const TALL = { qian: [30, 94], mo: [26, 38], cai: [26, 44], feng: [34, 42] };      // 有帆、有伞、有塔的：船心往上多高开始是高出来的那截，往两边多宽（像素）
  let thin = {};                    // 高出来的那截现在多实（1 是不透）
  function queueSea(dt, t, s, lit) {
    const A = G.SeaArt, M = G.SeaMap, p = G.player, k = Math.floor(time * 2) % 2, lamps = [];
    const add = (sort, q, x, y, bob) => list.push({ sort, c: q.c, x: Math.round(x - q.ax), y: Math.round(y - q.ay) + (bob || 0) });
    for (const r of M.ROCKS) {
      const x = r.x * TILE, y = r.y * TILE;
      if (!onScreen(x - 48, y - 60, 96, 90)) continue;
      const f = A.foam(Math.round(r.r * TILE + 4), Math.round(r.r * TILE * 0.72 + 4), Math.floor(time * 2.6 + r.v) % 4, true);
      wg.drawImage(f, sx(x) - (f.width >> 1), sy(y) - (f.height >> 1) + 2);
      add(y, A.rock(r.r, r.v), x, y);
    }
    for (const l of M.LIGHTS) {
      const x = l.x * TILE, y = l.y * TILE, i = M.LIGHTS.indexOf(l);
      if (!onScreen(x - 130, y - 190, 260, 330) || (M.mist(G.map.n, l.x, l.y) > 6)) continue;
      const far = M.off(l, p.x / TILE, p.y / TILE), bob = Math.round(Math.sin(time * 1.2 + i * 2) * 1.2);
      const q = l.id === 'feng' ? A.tower(k, lit) : A.vessel(l.id, k, l.id === 'luo' && far < 7);
      if (l.id === 'feng') { const f = A.foam(40, 26, Math.floor(time * 2.2) % 4, true); wg.drawImage(f, sx(x) - (f.width >> 1), sy(y) - (f.height >> 1) + 4); }
      else { const c = A.shade(Math.round(l.r * l.wide * TILE * 1.15 + 8), Math.round(l.r * TILE * 0.8 + 6)); wg.drawImage(c, sx(x) - (c.width >> 1), sy(y) - (c.height >> 1) + 5); }
      if (l.id === 'luo' && far >= 7) bubbles(x + 16, y + 26);
      const high = TALL[l.id], up = high ? q.ay - high[0] : 0, hid = high && p.y < y + 6 && p.y - 4 > y - q.ay && Math.abs(p.x - x) < high[1], was = thin[l.id] == null ? 1 : thin[l.id];
      const a = thin[l.id] = was + ((hid ? 0.42 : 1) - was) * Math.min(1, dt * 7);
      if (a > 0.98) add(y, q, x, y, l.id === 'feng' ? 0 : bob);
      else {                                                                                          // 她的船在帆后头、塔后头：高出来的那截变淡，看得见自己
        const b = l.id === 'feng' ? 0 : bob, parts = q.parts || (q.parts = [[0, up], [up, q.c.height - up]].map(([y0, h]) => { const c = document.createElement('canvas'); c.width = q.c.width; c.height = h; c.getContext('2d').drawImage(q.c, 0, -y0); return c; }));
        list.push({ sort: y, c: parts[0], x: Math.round(x - q.ax), y: Math.round(y - q.ay) + b, alpha: a }, { sort: y, c: parts[1], x: Math.round(x - q.ax), y: Math.round(y - q.ay) + b + up });
      }
      if (lit) for (const e of q.lamps) lamps.push({ x: x + e.x, y: y + e.y + (l.id === 'feng' ? 0 : bob), r: e.r * 1.35, foot: y + (l.id === 'feng' ? 30 : 12) });
    }
    for (const q of t.things) {
      if (!onScreen(q.x - 40, q.y - 50, 80, 80)) continue;
      const bob = Math.round(Math.sin(time * 1.9 + q.v) * 1.2), in1 = Math.min(1, q.t / 0.7);
      if (q.kind === 'dolphin') { dolphin(q); continue; }
      const c = q.kind === 'crate' ? A.crate(q.v % 3, k) : q.kind === 'bottle' ? A.bottle(k) : null;
      if (c) { ellipse(sx(q.x), sy(q.y) + 4, 9, 3, 'rgba(8,22,58,0.24)'); list.push({ sort: q.y, c, x: Math.round(q.x - c.width / 2), y: Math.round(q.y - c.height / 2) + bob, alpha: in1 }); continue; }
      const b = A.skiff(q.v, k), sh = A.shade(22, 11);
      wg.drawImage(sh, sx(q.x) - 22, sy(q.y) - 7);
      add(q.y, b, q.x, q.y, bob);
      if (lit && b.lamps) for (const e of b.lamps) lamps.push({ x: q.x + e.x, y: q.y + e.y, r: 40, foot: q.y + 9 });
    }
    // 她的船
    const lv = s.buildings.dock, v = Math.hypot(p.vx, p.vy), going = v > 12 && !G.Fight.cur, row = going ? Math.floor(time * (t.dash > 0 ? 9 : lv >= 3 && !p.steer ? 2.4 : 5)) % 4 : -1;
    const q = A.boat({ lv, ang: t.ang, step: row, her: S.her(s), mate: t.first ? S.OLD_ZHOU : null, food: Math.min(3, Math.ceil(G.Sea.loaded() / G.Sea.room(s) * 3)) }), bob = going ? 0 : Math.round(Math.sin(time * 1.7) * 1.1);
    const cos = Math.cos(t.ang), sin = Math.sin(t.ang), sh = A.shade(17, 11);
    for (const u of [-15, 0, 14]) wg.drawImage(sh, sx(p.x + u * cos) - 17, sy(p.y + u * sin) - 8);
    add(p.y, q, p.x, p.y, bob);
    lamps.push({ x: p.x + q.lamp.x - q.ax, y: p.y + q.lamp.y - q.ay + bob, r: G.Sea.LAMP[lv] * TILE, own: true, foot: p.y + 10 });
    if (q.fire) lamps.push({ x: p.x + q.fire.x - q.ax, y: p.y + q.fire.y - q.ay + bob, r: 24, own: true });
    return lamps;
  }
  /** 阿螺在水底下：一串泡泡冒上来。 */
  function bubbles(x, y) {
    for (let i = 0; i < 5; i++) {
      const k = (time * 0.5 + i / 5) % 1, r = k < 0.5 ? 1 : 2;
      wg.fillStyle = `rgba(226,250,255,${(0.8 * Math.sin(k * Math.PI)).toFixed(3)})`;
      wg.fillRect(sx(x + Math.sin(i * 2.4 + time) * 5), sy(y - k * 11), r, r);
    }
  }
  /** 海豚：一起一伏地跃出水面。 */
  function dolphin(q) {
    const k = wrapAt(q.t * 0.85, 1), right = Math.cos(q.ang) >= 0, air = Math.sin(Math.min(1, k / 0.62) * Math.PI), x = q.x, y = q.y;
    if (k < 0.62) {
      const c = G.SeaArt.dolphin(G.lerp(-0.8, 0.8, k / 0.62), right);
      ellipse(sx(x), sy(y) + 3, 11, 3, 'rgba(8,22,58,0.32)');
      list.push({ sort: y + 1, c, x: Math.round(x - c.width / 2), y: Math.round(y - c.height / 2 - air * 19) });
      q.up = true;
    } else {
      if (q.up) { q.up = false; q.fall = 0.001; }
      wg.globalAlpha = 0.4; wg.drawImage(G.SeaArt.shade(15, 8), sx(x) - 15, sy(y) - 8); wg.globalAlpha = 1;
    }
    const p = k < 0.2 ? k / 0.2 : k >= 0.6 && k < 0.9 ? (k - 0.6) / 0.3 : -1;
    if (p >= 0) { const c = G.SeaArt.splash(p); wg.drawImage(c, sx(x) - 17, sy(y) - 16); }
  }

  /** 哪儿有雾、多浓：一格一格算好，放在 fog.mask 里。 */
  function thicken(gx, gy, w, h) {
    const M = G.SeaMap, A = G.SeaArt, n = fog.n, open = fog.k * fog.k * (3 - 2 * fog.k), mo = M.light('mo'), d = fog.data.data;
    fog.at = time; fog.gx = gx; fog.gy = gy; fog.any = false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (gx + i + 0.5) * FOG, y = (gy + j + 0.5) * FOG, tx = x / TILE, ty = y / TILE;
      let m = M.mist(n, tx, ty), a = 0;
      if (open < 1) m = G.lerp(M.mist(fog.was, tx, ty), m, open);
      if (m > 0) a = G.clamp((m + (A.fuzz(x + time * 6, y + time * 2, 44, 5) - 0.5) * 3.4) / 3.6, 0, 1) * Math.min(1, m * 1.6);
      if (a < 0.6) {                                                           // 墨先生那一带，水面上总飘着几缕
        const q = G.clamp((24 - Math.hypot(tx - mo.x, ty - mo.y)) / 9, 0, 1);
        if (q > 0) a = Math.max(a, q * G.clamp((A.fuzz(x + time * 8, y * 2.8 - time * 2, 96, 15) * 0.66 + A.fuzz(x + time * 13, y * 2.6, 34, 25) * 0.34 - 0.48) * 1.9, 0, 0.42));
      }
      if (a > 0.004) fog.any = true;
      d[(j * w + i) * 4 + 3] = a * 255;
    }
    if (fog.any) fog.mask.getContext('2d').putImageData(fog.data, 0, 0);
  }
  /** 雾：先按格子算浓淡，放大抹匀，再盖上一层流动的雾气。讲完一段故事，它退开一圈。它飘得慢，浓淡一秒算十五回就够。 */
  function drawFog(dt) {
    const A = G.SeaArt, n = G.map.n, w = Math.ceil(viewW / FOG) + 2, h = Math.ceil(viewH / FOG) + 2, gx = Math.floor(cam.x / FOG), gy = Math.floor(cam.y / FOG), wide = !fog.mask || fog.mask.width !== w || fog.mask.height !== h, moved = fog.n !== n;
    if (moved) { fog.was = fog.n < 0 ? n : fog.n; fog.k = fog.was === n ? 1 : 0; fog.n = n; }
    fog.k = Math.min(1, fog.k + dt / 3.4);
    if (wide) { fog.mask = Px.make(w, h, true); fog.data = new ImageData(w, h); }
    if (!fog.layer || fog.layer.width !== viewW || fog.layer.height !== viewH) fog.layer = Px.make(viewW, viewH, true);
    if (wide || moved || gx !== fog.gx || gy !== fog.gy || time - fog.at >= 1 / 15) thicken(gx, gy, w, h);
    if (!fog.any) return;
    const g = fog.layer.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, viewW, viewH);
    tiled(g, A.haze(), time * 7, time * 2);
    g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true;
    g.drawImage(fog.mask, gx * FOG - cam.x, gy * FOG - cam.y, w * FOG, h * FOG);
    wg.drawImage(fog.layer, 0, 0);
  }

  const BLOOM = Px.halo([[0, '255,196,110', 1], [0.35, '255,150,60', 0.4], [1, '255,130,40', 0]]), dot = (rgb) => Px.halo([[0, rgb, 0.7], [0.5, rgb, 0.22], [1, rgb, 0]], 2), DOTS = { home: dot('255,214,120'), lit: dot('255,140,60'), dim: dot('255,220,180') };
  /** 灯自己亮着的那一团。 */
  function bloom(x, y, r, k) { wg.globalAlpha = k; shine(wg, BLOOM(r), sx(x), sy(y)); wg.globalAlpha = 1; }
  /** 灯落在水上的那道光：一截截横条，往下越来越淡。still：一点也不晃。 */
  function gleam(x, y, n, rgb, k, still) {
    for (let i = 0; i < n; i++) {
      const q = 1 - i / n, sway = still ? 0 : Math.sin(time * 2.4 + i * 1.7 + x) * (0.8 + i * 0.14), w = Math.max(1, Math.round((still ? 5 : 3.4 + 2.6 * Math.sin(time * 2.9 + i * 2.3 + x)) * (0.4 + 0.6 * q)));
      wg.fillStyle = `rgba(${rgb},${(k * q).toFixed(3)})`;
      wg.fillRect(Math.round(sx(x) + sway - w / 2), sy(y) + i * 3, w, i % 3 ? 1 : 2);
    }
  }

  // 顶栏、横幅、按钮占着的地方（逻辑像素），光点绕开它们
  const PLATES = ['.chip', '.quest', '.route', '.ev', '.service', '.bottom .btn', '.act-key', '.stick', '.lamp', '.lots-tube', '.homeward'].map((q) => '#hud ' + q).join();
  let plates = [];
  function readPlates() {
    const box = world.getBoundingClientRect();
    plates = [];
    for (const n of document.querySelectorAll(PLATES)) {
      const r = n.getBoundingClientRect();
      if (r.width) plates.push([(r.left - box.left) / cssScale, (r.top - box.top) / cssScale, (r.right - box.left) / cssScale, (r.bottom - box.top) / cssScale]);
    }
  }
  const covered = (x, y, pad) => plates.some((q) => x > q[0] - pad && y > q[1] - pad && x < q[2] + pad && y < q[3] + pad);
  const crowded = (list, x, y, gap) => list.some((q) => Math.hypot(q.x - x, q.y - y) < gap);
  let shown = {}, spots = [], bowls = [];                 // 每颗光点这一帧画在哪；它们要去的地方；小碗都摆在哪
  /** 从船往 (ux, uy) 那边看过去，光点停在画面边上哪儿：让按钮、让别的光点占了，就往里挪、往两边让，挑近的。 */
  function berth(me, ux, uy, x0, y0, x1, y1) {
    const kx = ux > 0 ? (x1 - me.x) / ux : ux < 0 ? (x0 - me.x) / ux : 1e9, ky = uy > 0 ? (y1 - me.y) / uy : uy < 0 ? (y0 - me.y) / uy : 1e9, k = Math.min(kx, ky), x = me.x + ux * k, y = me.y + uy * k, flat = ky <= kx;
    const free = (a, b) => a >= x0 && a <= x1 && b >= y0 && b <= y1 && !covered(a, b, 11) && !crowded(spots, a, b, 22);
    for (let n = 0; n < 90; n++) {
      const e = n * 3, a = k - e;
      if (a > 52 && free(me.x + ux * a, me.y + uy * a)) return { x: me.x + ux * a, y: me.y + uy * a };
      for (const s of [1, -1]) { const px = flat ? x + s * e : x, py = flat ? y : y + s * e; if (free(px, py)) return { x: px, y: py }; }
    }
    return { x, y };
  }
  const ROUND = [[1, 0], [0.7, 0.7], [0.7, -0.7], [0, 1], [0, -1], [-0.7, 0.7], [-0.7, -0.7]];      // 小碗先摆在光点里侧，再往两边绕
  /** 屏幕边上的光点：看不见的那盏灯在哪边。船在晃，灯都跟着晃；家的那颗不晃。 */
  function drawPoints(dt, s) {
    pointsT -= dt;
    if (pointsT <= 0) { points = G.Sea.points(s); pointsT = 0.25; readPlates(); }
    const lit = G.Sea.lit(s), x0 = 12, x1 = viewW - 13, y0 = 12, y1 = viewH - 13, me = { x: G.clamp(G.player.x - cam.x, x0 + 20, x1 - 20), y: G.clamp(G.player.y - cam.y, y0 + 20, y1 - 20) };
    spots = []; bowls = [];
    const marks = [];
    points.forEach((q, i) => {
      const home = q.id === 'home', tx = q.x - cam.x, ty = q.y - 10 - cam.y, was = shown[q.id];
      if (tx > 4 && tx < viewW - 4 && ty > 4 && ty < viewH - 4) { delete shown[q.id]; return; }
      const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const at = berth(me, ux, uy, x0, y0, x1, y1), k = was ? 1 - Math.exp(-dt * 9) : 1, near = was || at;
      spots.push(at); q.spot = at;
      shown[q.id] = { x: near.x + (at.x - near.x) * k, y: near.y + (at.y - near.y) * k };
      const wob = home ? 0 : 1, x = Math.round(shown[q.id].x + wob * Math.sin(time * 1.7 + i * 2.1) * 2.6), y = Math.round(shown[q.id].y + wob * Math.cos(time * 1.3 + i * 1.4) * 2.2);
      wg.globalCompositeOperation = 'lighter'; wg.globalAlpha = home ? 1 : (lit ? 0.72 : 0.42) + (lit ? 0.28 : 0.12) * Math.sin(time * 3.1 + i * 5);
      shine(wg, DOTS[home ? 'home' : lit ? 'lit' : 'dim'](home || q.next ? 17 : 13), x, y);
      wg.globalCompositeOperation = 'source-over'; wg.globalAlpha = 1;
      const c = G.SeaArt.pointer(Math.atan2(ty - y, tx - x), home, lit);
      wg.drawImage(c, x - (c.width >> 1), y - (c.height >> 1));
      if (q.next || q.ask) marks.push([q, x, y, ux, uy]);
    });
    for (const [q, x, y, ux, uy] of marks) {                                  // 等着吃饭的，边上一只小碗
      const e = ROUND.map(([a, b]) => ({ x: x - (ux * a - uy * b) * 15, y: y - (uy * a + ux * b) * 14 })).find((v) => v.x > 8 && v.y > 8 && v.x < viewW - 8 && v.y < viewH - 8 && !covered(v.x, v.y, 7) && !crowded(bowls, v.x, v.y, 15) && !spots.some((o) => o !== q.spot && Math.hypot(o.x - v.x, o.y - v.y) < 13));
      if (!e) continue;
      bowls.push(e);
      wg.drawImage(G.Icons.get('bowlmark'), Math.round(e.x) - 8, Math.round(e.y) - 8);
    }
  }

  /** 灯底下的人要什么：靠近了，头顶冒个气泡，一样一个图标。 */
  function drawAsks(s, t) {
    const M = G.SeaMap;
    if (G.Sea.lit(s)) for (const o of G.Sea.orders(s)) {
      const l = M.light(o.id), left = o.parts.filter((p) => p.got < p.n), top = { zheng: 62, luo: 52, qian: 112, mo: 66, cai: 78, feng: 128 }[o.id], x = l.x * TILE - (left.length - 1) * 12;
      if (!onScreen(l.x * TILE - 20, l.y * TILE - top - 20, 40, 40)) continue;
      left.forEach((p, i) => {
        const bob = Math.round(Math.sin(time * 2.2 + i) * 1.2), px = sx(x + i * 24), py = sy(l.y * TILE - top) + bob;
        wg.drawImage(bubble(o.story), px - 11, py - 2); wg.drawImage(G.Icons.get('ask_' + p.kind), px - 8, py - 1);
        if (p.n - p.got > 1) num(px + 9, py + 9, p.n - p.got);
      });
    }
    for (const q of t.things) if (q.kind === 'boat' && !q.fed && q.dish) remind(q.x, q.y - 48, G.Icons.has(q.dish) ? q.dish : 'ask_any', false);
  }
  /** 气泡角上的小数字。 */
  function num(x, y, n) {
    const w = String(n).length * 4 + 3;
    wg.fillStyle = PAL.line; wg.fillRect(x - w, y, w, 9); wg.fillStyle = '#c8553d'; wg.fillRect(x - w + 1, y + 1, w - 2, 7);
    G.Room.digits({ p: (a, b, col) => { wg.fillStyle = col; wg.fillRect(a, b, 1, 1); } }, String(n), x - w + 2, y + 2, '#fff8e8');
  }

  /** 白天有海鸥跟着船飞一段。 */
  function drawGulls(dt, clock) {
    if (clock > 7 && clock < 18 && gulls.length < 2 && Math.random() < dt / 16) {
      const left = Math.random() < 0.5;
      gulls.push({ x: cam.x + (left ? viewW + 20 : -20), y: cam.y + inset.top + Math.random() * viewH * 0.6, v: (left ? -1 : 1) * (34 + Math.random() * 18), up: (Math.random() - 0.5) * 12, ph: Math.random() * 6 });
    }
    for (let i = gulls.length - 1; i >= 0; i--) {
      const q = gulls[i], beat = Math.sin(time * 0.7 + q.ph) > 0.1, f = beat ? [0, 1, 2, 1][Math.floor(time * 8 + q.ph) % 4] : 1;
      q.x += q.v * dt; q.y += q.up * dt;
      if (q.x < cam.x - 60 || q.x > cam.x + viewW + 60) { gulls.splice(i, 1); continue; }
      ellipse(sx(q.x) + 6, sy(q.y) + 34, 5, 1, 'rgba(8,22,58,0.24)');
      wg.drawImage(G.SeaArt.gull(f, q.v < 0), sx(q.x) - 9, sy(q.y) - 6);
    }
  }

  /** 海上的雨雪：雨点落在水上，一圈一圈的。 */
  function drawSky(sky) {
    if (sky === '飘雪') { drift('', sky, 12); return; }
    if (sky !== '小雨') return;
    wg.fillStyle = 'rgba(197,229,255,.5)';
    for (let i = 0; i < 56; i++) wg.fillRect(Math.floor(wrapAt(i * 97 + time * 22 - cam.x, viewW)), Math.floor(wrapAt(i * 53 + time * 116 - cam.y, viewH)), 1, 4);
    for (let i = 0; i < 26; i++) {
      const k = wrapAt(time * 1.3 + i * 0.37, 1), n = Math.floor(time * 1.3 + i * 0.37), x = Math.floor(wrapAt(G.hash2(i, n) * 2000 - cam.x, viewW)), y = Math.floor(wrapAt(G.hash2(n, i) * 2000 - cam.y, viewH)), r = 1 + Math.floor(k * 4);
      wg.fillStyle = `rgba(225,246,255,${(0.6 * (1 - k)).toFixed(3)})`;
      wg.fillRect(x - r, y, 1, 1); wg.fillRect(x + r, y, 1, 1); wg.fillRect(x - (r >> 1), y - 1, r, 1); wg.fillRect(x - (r >> 1), y + 1, r, 1);
    }
  }

  function drawSea(dt) {
    const s = G.state, t = G.Sea.trip, clock = s.clock, look = G.Year.look(s), ang = G.Sea.wind(s).ang;
    if (!t) return;
    const env = { state: s, time, look, frame: Math.floor(time * 5) % 2, busy: 0 }, dark = nightAlpha(clock) * 1.24, warm = G.clamp(1.25 - Math.abs(clock - 17.8) / 1.35, 0, 1);
    chase(dt);
    drawWater();
    const home = homeGround(look);
    if (home) layHome(home.frames[Math.floor(time * 2.5) % 4], true);
    drawWaves(clock, { x: Math.cos(ang), y: Math.sin(ang) }, warm);
    if (home) layHome(G.SeaArt.land(home), true);
    drawShoals(t);
    drawWake(dt, t);
    if (home) layHome(home.deck);
    const shore = home ? drawHome(dt, env, dark > 0.01) : [];
    list.length = 0;
    const lamps = queueSea(dt, t, s, G.Sea.lit(s));
    paint(list);
    drawFight(dt);
    drawEffects(dt);
    drawGulls(dt, clock);
    drawFog(dt);
    drawSky(G.Year.sky(s));
    drawDusk(warm * G.clamp((cam.y + viewH * 0.55 - SHORE) / 340, 0.3, 1));      // 挨着村子淡一点，和岸上的天色接得上
    if (dark > 0.01) {
      const k = Math.min(1, dark / 0.6), r = G.map.village.restaurant;
      drawNight(dark, shore.concat(lamps), false, 0.1);
      glowShoals(t, k);
      wg.globalCompositeOperation = 'lighter';
      for (const l of lamps) { bloom(l.x, l.y, l.own ? 15 : 22, 0.5 * k); if (l.foot) gleam(l.x, l.foot, l.own ? 9 : 15, '255,170,80', 0.42 * k); }
      if (home) for (const e of [-78, 78]) gleam((r.ox + r.w / 2) * TILE + BACK.x + e, SHORE - 30, 30, '255,206,110', 0.34 * k, true);      // 自家小馆的窗，落在水上也是稳的
      wg.globalCompositeOperation = 'source-over';
    }
    drawAsks(s, t);
    drawPoints(dt, s);
    drawFeedback(dt);
    drawVeil(dt);
    drawFloats(dt);
  }
  // 六盏灯的故事都讲完了：天黑以后，从村里往海上看，它们也都亮着。在村子地图最南边，几格几格
  const YONDER = { cai: [6, 43.4], zheng: [18.2, 40.9], qian: [31, 41.7], feng: [39.5, 45.8], luo: [47, 41.2], mo: [60, 43.2] };
  /** 这一刻看得见的：fn(q 影子, x, y 灯在哪, k 有几成亮, i)。 */
  function yonder(fn) {
    const s = G.state, k = G.clamp((s.clock - G.Sea.LIT) * 1.6, 0, 1);
    if (k <= 0 || !G.Side.past(s, 'sea9')) return;
    Object.keys(YONDER).forEach((id, i) => {
      const [tx, ty] = YONDER[id], still = id === 'feng', x = tx * TILE + (still ? 0 : Math.sin(time * 0.11 + i * 2) * 9), y = ty * TILE + (still ? 0 : Math.sin(time * 1.1 + i * 1.7) * 1.4);
      if (onScreen(x - 14, y - 22, 28, 50)) fn(G.SeaArt.speck(id), x, y, k * (still ? (Math.sin(time * 1.4) > -0.55 ? 1 : 0.2) : 0.85 + 0.15 * Math.sin(time * 3 + i * 2)));      // 塔上那盏一明一灭
    });
  }
  const farLamps = () => yonder((q, x, y, k) => { wg.globalAlpha = Math.min(1, k * 1.2); wg.drawImage(q.c, sx(x - q.x), sy(y - q.y)); wg.globalAlpha = 1; floating.push({ x, y, r: 11 * k + 2 }); });
  /** 那几点亮光：画在夜色上头。 */
  function farGlow() {
    if (G.Town.at) return;
    yonder((q, x, y, k) => {
      bloom(x, y, 17, 0.85 * k); gleam(x, y + 13, 7, '255,176,90', 0.6 * k);
      wg.fillStyle = '#fff0c0'; wg.fillRect(sx(x) - 1, sy(y) - 1, 2, 2);
    });
  }

  const MAST = { zheng: 60, luo: 50, qian: 112, mo: 64, cai: 76, feng: 126 };      // 每盏灯的船（塔）多高，气泡和话冒在它上头
  /** 海上的动静：冒什么字、溅多少水。 */
  function hearSea(bus) {
    R.signs.push(farGlow);
    const top = (id) => { const l = G.SeaMap.light(id); return { x: l.x * TILE, y: l.y * TILE - MAST[id] }; };
    const coins = (x, y, n) => R.float(x, y, '+' + n, { icon: 'coin', color: '#ffe27a', big: true, dur: 1.8 });
    const basket = (sp, x, y, big) => { const b = G.UI.basket(); catches.push({ sp, big, x, y, t: 0, tx: (b.x + 16) / cssScale, ty: (b.y + 16) / cssScale }); };
    bus.on('sea:go', () => {
      const p = G.player, r = G.map.village.restaurant, far = G.Sea.trip.first ? 1 : 0.5;
      arrive(); veil = 1;
      trail.length = gulls.length = 0; fog.n = -1; pointsT = jolt = 0; shown = {};
      lead.x = ((r.ox + r.w / 2) * TILE + BACK.x - p.x) * far; lead.y = ((r.oy + 3) * TILE + BACK.y - p.y) * far;      // 镜头从自家小馆慢慢挪到船上
    });
    bus.on('sea:bump', (e) => {
      jolt = 0.34;
      burst(e.x, e.y, 14, [PAL.foam, '#ffffff', '#d7a468'], 52, 120, 0.6);
      rings.push({ x: e.x, y: e.y, t: 0, dur: 0.5, water: true });
      R.float(e.x, e.y - 22, e.spill ? '磕着礁石，汤洒了点' : '磕着礁石了', { color: '#ffb48a', dur: 1.6 });
      if (G.state.settings.haptics && navigator.vibrate) navigator.vibrate(30);
    });
    bus.on('sea:mist', () => R.float(G.player.x, G.player.y - 46, G.SeaLore.MIST, { color: '#e6eef6', dur: 2.4 }));
    bus.on('sea:clear', () => R.float(G.player.x, G.player.y - 60, '雾退开了一圈', { big: true, color: '#d8f0ff', dur: 3 }));
    bus.on('sea:dash', () => { const p = G.player, a = G.Sea.trip.ang; burst(p.x - Math.cos(a) * 22, p.y - Math.sin(a) * 22, 12, [PAL.foam, '#ffffff', '#bfeef2'], 44, 90, 0.6); });
    bus.on('sea:crate', (e) => {
      const rest = Object.assign({}, e.got);
      delete rest.coins;
      if (e.got.coins) { coins(e.x, e.y - 14, e.got.coins); burst(e.x, e.y - 4, 10, ['#ffd65a', '#fff6c8', PAL.foam], 44, 110, 0.6); }
      if (Object.keys(rest).length) R.gather(e.x, e.y, rest);
    });
    bus.on('sea:note', (e) => { burst(e.x, e.y - 4, 10, [PAL.foam, '#bfeef2', '#a8f0c0'], 40, 100, 0.6); });
    bus.on('sea:sell', (e) => {
      coins(e.x, e.y - 30, e.coins);
      R.float(e.x, e.y - 44, e.hot ? '还烫嘴呢，香！' : '填饱肚子了，多谢！', { icon: e.id, color: '#fff3d6', dur: 2.4 });
      burst(e.x, e.y - 12, 8, ['#ff9ab0', '#ffd65a'], 34, 80, 0.7);
    });
    bus.on('sea:dolphin', () => R.float(G.player.x, G.player.y - 48, '海豚带路，跟上！', { big: true, color: '#d8f0ff', dur: 2 }));
    bus.on('sea:catch', (e) => {
      const name = G.FISH[e.sp].name;
      R.float(e.x, e.y - 8, e.big ? `${e.cm} 厘米的${name}！` : `+1 ${name}`, { icon: e.sp, big: e.big, color: e.big ? GOLD : '#fff6c8', dur: e.big ? 2.4 : 1.1 });
      if (e.record) R.float(e.x, e.y - 20, `新纪录 ${e.cm} 厘米`, { color: GOLD, dur: 1.8 });
      if (!e.left && !e.big && e.n > 3) R.float(G.player.x, G.player.y - 50, `一网打尽 ${e.n} 条！`, { big: true, color: GOLD, dur: 2 });
      rings.push({ x: e.x, y: e.y, t: 0, dur: 0.45, water: true });
      burst(e.x, e.y, e.big ? 16 : 6, [PAL.foam, '#bfeef2', '#ffffff'], e.big ? 58 : 34, 120, 0.6);
      basket(e.sp, e.x, e.y, e.big);
      if (G.state.settings.haptics && navigator.vibrate) navigator.vibrate(14);
    });
    bus.on('sea:lost', (e) => R.float(e.x, e.y - 8, '挣脱了！', { big: true, color: '#ffb48a' }));
    bus.on('sea:sight', (e) => { if (e.first) { const q = top(e.id); R.float(q.x, q.y - 26, '就是那盏灯', { color: GOLD, dur: 2.6 }); } });
    bus.on('sea:fed', (e) => {
      const q = top(e.id), p = G.player;
      coins(p.x, p.y - 40, e.coins);
      if (e.done) burst(q.x, q.y + 26, 16, ['#ff9ab0', '#ffd65a', '#fff6c8'], 56, 80, 1);
      if (e.gift) R.gather(p.x, p.y - 12, e.gift);
    });
  }

  R.draw = (dt) => {
    if (!wg || !G.map || !G.player) return;
    time += dt;
    if (G.Home.inside) return drawInside(dt);
    if (G.Town.at === 'sea') return drawSea(dt);
    const town = G.Town.at, look = town ? '' : G.Year.look(G.state);
    ground = grounds[town];
    if (!ground || ground.stage !== G.map.restaurant.stage || (!town && ground.look !== look)) R.rebuild();
    else if (ground.pier !== G.map.pier.level) { ground.deck = G.Tiles.deck(G.map); ground.pier = G.map.pier.level; }

    const p = G.player;
    G.Lodge.frame(dt);
    follow(dt);
    lay(ground.frames[Math.floor(time * 2.5) % 4], true);

    list.length = 0;
    if (!town) { drawRush(); drawLamps(); farLamps(); }
    drawFish(true);                                           // 水里的鱼在木板下面
    lay(ground.deck);
    drawFish(false);                                          // 沙滩上的排进队列

    const env = { state: G.state, time, look, frame: Math.floor(time * 5) % 2, busy: G.state.stove.slots.filter(Boolean).length };
    if (!town) queueBoat(dt);
    queueNorth(env);
    for (const o of G.map.objects) {
      if (o.kind === 'boat' && sail) continue;                // 还没靠稳，由 queueBoat 画
      if (G.Lodge.hides(o)) continue;
      if (!onScreen(o.x * TILE - 44, o.y * TILE - 64, o.w * TILE + 88, o.h * TILE + 104)) continue;      // 水车、罾网比自己那块地大一圈
      if (o.shake > 0) o.shake = Math.max(0, o.shake - dt);
      const s = G.Objects.sprite(o, env);
      if (!s) continue;
      if ((o.kind === 'tree' || o.kind === 'rock') && !o.depleted) {
        ellipse(sx(o.x * TILE + 8), sy(o.y * TILE + 14), o.kind === 'tree' ? 8 : 6, 2, PAL.shadow);
      }
      if (s.foot) ellipse(sx((o.x + o.w / 2) * TILE), sy((o.y + o.h) * TILE - (o.kind === 'folk' ? 8 : 2)), s.foot, 2, PAL.shadow);
      list.push({ sort: s.sort, c: s.c, x: s.x, y: s.y });
    }

    queueActor(p, S.her(G.state), p.carry ? { carry: p.carry, carry2: p.carry2 } : null);
    if (!town) {
      queueCustomers();
      queueResidents();
      if (G.Tale.zhou) queueActor(G.Tale.zhou.actor, S.ZHOU);
      queueCat();
    }
    for (const fn of R.actors) fn(queueActor);
    for (const fn of R.things) fn((sort, c, x, y, alpha) => { if (onScreen(x, y, c.width, c.height)) list.push({ sort, c, x, y, alpha }); }, env);

    paint(list);

    if (!town) atmosphere(env);
    drawTwinkles();
    if (!G.Fight.cur) drawRing();
    drawSpears();
    drawFight(dt);
    if (!town) { drawStoveBars(); drawSites(); drawBubbles(); drawCatBubble(); }
    drawEffects(dt);
    for (const fn of R.overlays) fn(wg, cam, time, dt);

    const na = nightAlpha(G.state.clock);
    if (na > 0.01) {
      const n = G.map.lights.length, lit = G.map.lights.filter((_, i) => G.state.clock < 18 || G.state.clock >= 18 + i / n);      // 灯一盏盏亮起来，七点前全亮
      drawNight(na, town ? lit : G.Lodge.lights(lit).concat(floating));
    }
    for (const fn of R.signs) fn(wg, cam, time);
    drift(look, town ? (town === 'snow' ? '飘雪' : '') : G.Year.sky(G.state), G.state.clock);
    if (!town) drawGlow(dt);
    drawFeedback(dt);
    drawVeil(dt);
    drawFloats(dt);
  };

  /** 其他模块登记自己的角色：fn(queueActor)。 */
  R.actors = [];
  /** 其他模块登记要按前后排的东西：fn(add(sort, c, x, y, alpha), env)，x、y 是世界里的左上角。 */
  R.things = [];
  /** 画在夜色上头的小牌子：fn(wg, cam, time)。 */
  R.signs = [];
  /** 画在小屋里头：fn(wg, cam, time, 是不是盖在家具上头)。 */
  R.rooms = [];
  /** 世界里这一点现在看得见吗。 */
  R.sees = (x, y) => !G.Home.inside && onScreen(x - 8, y - 8, 16, 16) && spot(x, y).x === x;
})(globalThis.G = globalThis.G || {});
