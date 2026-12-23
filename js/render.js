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
  let frame = null;                 // 布置小屋：整间屋放进这四道边里头 { t, r, b, l }（CSS 像素）；null 是平常那样跟着人走
  let tilt = 0;                     // 站在小馆门前时镜头往上抬多少，好看见整栋楼
  const TILT = 46;
  const NORTH = 48;                 // 地图上沿外头还能再往上看多少（逻辑像素）
  const ZOOM = [0.5, 1.6];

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
    unit = Math.max(1, Math.round(baseK * R.zoom()), Math.ceil((box.width * dpr) / mapW), Math.ceil((box.height * dpr) / mapH));
    if (frame && G.Home.inside) { const b = G.Room.box(G.Home.map.w, G.Home.map.h); unit = Math.max(1, Math.floor(Math.min((box.width - frame.l - frame.r) / b.w, (box.height - frame.t - frame.b) / b.h) * dpr)); }
    cssScale = unit / dpr;
    viewW = Math.min(mapW, Math.ceil(box.width / cssScale));
    viewH = Math.min(mapH, Math.ceil(box.height / cssScale));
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
    light = Px.make(viewW, viewH);
    lg = light.getContext('2d');
    fxDirty = true;
  };

  /** 屏幕上的点（CSS 像素）换成世界里的逻辑像素。 */
  R.toWorld = (clientX, clientY) => {
    const rect = world.getBoundingClientRect();
    return { x: cam.x + (clientX - rect.left) / cssScale, y: cam.y + (clientY - rect.top) / cssScale };
  };

  /** 布置小屋的时候整间屋一起看，pad 是四边让出来多少；不给就回到跟着人走。 */
  R.frame = (pad) => { frame = pad || null; R.resize(); };

  // ---------- 镜头 ----------
  /** 拖着画面看别处：手指挪了 (dx, dy)（CSS 像素）。 */
  R.look = (dx, dy) => { pan.x -= dx / cssScale; pan.y -= dy / cssScale; held = true; homing = false; };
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
      const next = Math.max(1, Math.round(baseK * set.zoom));
      if (next !== before) R.resize();
    }
    return (set && set.zoom) || 1;
  };
  /** 二楼画得高一截：人在楼上时，画面里比地图上高多少。 */
  const lift = (a) => (a.floor === 2 ? G.Inn.LIFT : 0);
  /** 这一帧镜头在哪：人站在没被顶栏和按钮挡住的那块的正中。 */
  function follow(dt) {
    const me = G.player;
    tilt += (G.Lodge.facing() * TILT - tilt) * (1 - Math.exp(-dt * 4));
    const p = { x: me.x + glide.x, y: me.y - lift(me) + glide.y - Math.round(tilt), moving: me.moving }, mw = G.map.w * TILE, mh = G.map.h * TILE;
    const mid = inset.top + Math.round((viewH - inset.top - inset.bottom) / 2);
    const atX = (x) => G.clamp(Math.round(x) - (viewW >> 1), 0, Math.max(0, mw - viewW));
    const atY = (y) => G.clamp(Math.round(y) - mid, G.Town.at ? 0 : -Math.min(NORTH, inset.top), Math.max(0, mh - viewH));      // 镇子最上面几行就是远景，不用再往上看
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

  R.rebuild = () => { const id = G.Town.at; ground = grounds[id] = G.Tiles.build(G.map, LAND[id] || G.Year.look(G.state)); };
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
  /** 画面正中偏上（世界里的坐标）：到了一个地方，冒大字用。 */
  const middle = () => { follow(0); return { x: cam.x + viewW / 2, y: cam.y + inset.top + (viewH - inset.top - inset.bottom) * 0.4 }; };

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
      const t = G.TOWNS[id], at = middle();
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
    for (const evt of ['home:enter', 'home:leave', 'home:wake']) bus.on(evt, () => { sweep(); veil = 1; });
    bus.on('home:wake', (e) => {
      const s = G.state, Y = G.Year, term = Y.term(s), fest = Y.fest(s);
      const say = !term ? '' : s.tale.home ? (fest ? `${fest.name}：${fest.desc}` : '') : G.Story.MORNINGS[Y.of(s) - 1];
      R.float(72, 102, `第 ${e.day} 天${term ? ' · ' + term : ''}`, { size: 15, color: GOLD, dur: 3.6 });
      if (say) R.float(72, 118, say, { size: 8, color: '#fff6c8', dur: 3.6 });
      if (e.rested) R.float(72, say ? 130 : 118, '睡得足，' + G.Decor.restText(G.state), { color: '#d8f0ff', dur: 3.6 });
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
    bus.on('cat:fed', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, `喵～ ${e.n}/${e.need}`, { icon: 'heart', color: '#ffd0d8', dur: 1.8 }); });
    bus.on('cat:home', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 18, '住下不走啦！', { icon: 'heart', color: GOLD, big: true, dur: 2.4 }); burst(q.x, q.y - 8, 12, ['#ff9ab0', '#ffd65a'], 44, 80, 0.9); });
    bus.on('cat:pet', (e) => { const q = spot(e.x, e.y); R.float(q.x, q.y - 16, '呼噜呼噜…', { icon: 'heart', color: '#ffd0d8' }); });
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
  }

  R.init = (worldCanvas, fxCanvas) => {
    world = worldCanvas; fx = fxCanvas;
    R.resize();
    R.rebuild();
    hook();
    window.addEventListener('resize', R.resize);
    window.addEventListener('orientationchange', () => setTimeout(R.resize, 250));
    if (window.ResizeObserver) new ResizeObserver(R.resize).observe(world.parentElement);
  };

  // ---------- 小工具 ----------
  const sx = (x) => Math.round(x) - cam.x;
  const sy = (y) => Math.round(y) - cam.y;
  const onScreen = (x, y, w, h) => x + w > cam.x - 4 && y + h > cam.y - 4 && x < cam.x + viewW + 4 && y < cam.y + viewH + 4;

  function ellipse(cx, cy, rx, ry, col) {
    wg.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
      if (half > 0) wg.fillRect(cx - half, cy + y, half * 2, 1);
    }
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
    if (!c) return;
    const a = c.actor;
    if (a.dir === 'left') catLeft = true; else if (a.dir === 'right') catLeft = false;
    const pose = a.moving ? 'walk' : c.state === 'home' ? 'nap' : c.state === 'wait' ? 'back' : 'front';
    const spr = X.cat(pose, Math.floor(a.anim * 9) % 2, pose === 'walk' && catLeft);
    if (!onScreen(a.x - 12, a.y - 20, 24, 24)) return;
    ellipse(sx(a.x), sy(a.y), 6, 2, PAL.shadow);
    const x = Math.round(a.x - spr.width / 2), y = Math.round(a.y - spr.height + 2);
    list.push({ sort: a.y, c: spr, x, y });
    if (c.dish && G.Icons.has(c.dish)) list.push({ sort: a.y + 0.1, c: G.Icons.get(c.dish), x: x + (catLeft ? -9 : spr.width - 7), y: y - 2 });
  }
  /** 猫头顶的气泡：盯上了菜，或者睡着了。 */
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
    } else if (c.state === 'home' && !c.actor.moving) {
      const k = (time * 0.6) % 1;
      wg.fillStyle = `rgba(255,248,232,${1 - k})`;
      const zx = x + 5 + Math.round(k * 5), zy = y - 12 - Math.round(k * 9);
      wg.fillRect(zx, zy, 4, 1); wg.fillRect(zx + 2, zy + 1, 1, 1); wg.fillRect(zx + 1, zy + 2, 1, 1); wg.fillRect(zx, zy + 3, 4, 1);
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

  /** 出手范围圈：转动的虚线，底下垫一道暗色，沙地和水面上都看得清。 */
  function drawRing() {
    const r = G.Sim.ring();
    if (!r) return;
    const p = G.player;
    const cx = sx(p.x), cy = sy(p.y);
    const n = Math.ceil(Math.PI * 2 * r * 1.3);
    const dashes = Math.max(8, Math.round((Math.PI * 2 * r) / 9));
    const spin = time * 0.35;
    const ready = p.cooldown <= 0;
    const nearby = ready && G.Fishing.nearest(p.x, p.y, r, f => !G.Fishing.hidden(f) && f.def.tier <= G.tool(G.state).tier);
    const charge = 1 - p.cooldown / G.tool(G.state).cooldown;
    let lx = null, ly = null;
    for (let pass = 0; pass < 2; pass++) {
      wg.fillStyle = pass === 0 ? 'rgba(58,36,52,0.38)' : nearby ? '#95ff92' : '#fff8da';
      lx = ly = null;
      for (let i = 0; i < n; i++) {
        if (i / n > charge) break;
        const a = (i / n) * Math.PI * 2;
        if (Math.floor(((a + spin) / (Math.PI * 2)) * dashes * 2) % 2) continue;
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
        if (x === lx && y === ly) continue;
        lx = x; ly = y;
        wg.fillRect(x, y + (pass === 0 ? 1 : 0), 1, 1);
      }
    }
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

  /** 夜色压下来，灯照到的地方亮着。lit：亮着的灯 [{ x, y, r }]；own：主角身边那一小圈，躺在床上时没有。 */
  function drawNight(alpha, lit, own) {
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, viewW, viewH);
    lg.fillStyle = `rgba(22,24,66,${alpha})`;
    lg.fillRect(0, 0, viewW, viewH);
    lg.globalCompositeOperation = 'destination-out';
    const lights = own === false ? lit : lit.concat([{ x: G.player.x, y: G.player.y - lift(G.player) - 10, r: 30 }]);
    for (const l of lights) {
      if (!onScreen(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2)) continue;
      const x = l.x - cam.x, y = l.y - cam.y;
      const g = lg.createRadialGradient(x, y, 2, x, y, l.r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.55, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      lg.fillStyle = g;
      lg.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
    }
    wg.drawImage(light, 0, 0);
    const k = alpha / 0.56, glow = (op, reach, rgb, a) => {
      wg.globalCompositeOperation = op;
      for (const l of lit) {
        if (!onScreen(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2)) continue;
        const x = l.x - cam.x, y = l.y - cam.y;
        const g = wg.createRadialGradient(x, y, 1, x, y, l.r * reach);
        g.addColorStop(0, `rgba(${rgb},${a * k})`); g.addColorStop(1, `rgba(${rgb},0)`);
        wg.fillStyle = g;
        wg.fillRect(x - l.r, y - l.r, l.r * 2, l.r * 2);
      }
    };
    // 雪地本来就白，再加亮就成了一片惨白：改成往暖里染
    if (G.Town.at ? G.Town.at === 'snow' : G.Year.look(G.state) === 'snow') { glow('multiply', 1, '255,196,112', 0.62); glow('lighter', 0.5, '255,170,70', 0.1); }
    else glow('lighter', 0.8, '255,190,90', 0.32);
    wg.globalCompositeOperation = 'source-over';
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
        return Px.outline(b.c, PAL.line);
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
    if (g && !p.serve && !G.Sim.paused) {
      const at = g.fish || g, q = g.obj && g.obj.floor === 2 ? { x: at.x, y: at.y - lift(g.obj) } : spot(at.x, at.y), there = q.x === at.x;      // 屋顶盖着、隔着楼板，就指门口、指楼梯
      const x = sx(q.x);
      const y = sy(q.y) - (!there ? 0 : g.customer ? 53 : g.obj ? 14 + (g.obj.tall || 0) : 10) + Math.round(Math.sin(time * 5) * 2);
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
  /** 鱼宴当天：沿后墙拉两串三角彩旗；还没有墙的时候，挂在三根竹竿上。 */
  function bunting(r, y) {
    const x0 = r.ox * TILE + 2, w = (r.w * TILE - 4) / 2;
    if (r.stage === 'A') for (let i = 0; i < 3; i++) {
      wg.fillStyle = PAL.line; wg.fillRect(sx(x0 + i * w) - 1, sy(y) - 3, 4, 28);
      wg.fillStyle = '#c9b45a'; wg.fillRect(sx(x0 + i * w), sy(y) - 2, 2, 26);
    }
    for (let side = 0; side < 2; side++) {
      const from = x0 + side * w;
      let last = null;
      for (let i = 0; i <= w; i++) {
        const k = i / w, sag = Math.round(4 * k * (1 - k) * 11);
        const px = sx(from + i), py = sy(y + sag);
        wg.fillStyle = PAL.line;
        wg.fillRect(px, last == null ? py : Math.min(py, last), 1, last == null ? 1 : Math.abs(py - last) + 1);
        last = py;
        const n = Math.floor(i / 8), at = i % 8;
        if (at > 5) continue;
        const wave = Math.floor(time * 3 + n) % 2, h = [2, 5, 7, 6, 4, 1][at] + (at > 1 && at < 5 ? wave : 0);
        wg.fillStyle = FLAGS[(n + side) % FLAGS.length];
        wg.fillRect(px, py + 1, 1, h);
      }
    }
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
  const TOP_BAR = 76, FOOT = 96;    // 上头顶栏、下头大按钮占的高度（CSS 像素）
  const ZED = ['111', '001', '010', '100', '111'];
  /** 一边够宽就摆在正中，不够就跟着人走。 */
  const frameAt = (lo, size, view, at) => (size <= view + 10 ? lo - Math.round((view - size) / 2) : G.clamp(Math.round(at) - (view >> 1), lo - 4, lo + size + 4 - view));

  /** 站着的照常；坐着的跟着椅子走，躺着的横过来。 */
  function queueSeated(a, look, on) {
    if (!on) return queueActor(a, look);
    const q = G.DecorArt.seat(on, time, look);
    list.push(q.c ? q : { sort: q.sort, y: q.y, actor: { x: q.x, y: q.y, dir: 'down', moving: false }, look, opts: { up: true } });
  }

  function drawInside(dt) {
    const s = G.state, p = G.player, Rm = G.Room, H = G.Home, box = Rm.box(H.map.w, H.map.h);
    const top = Math.round(TOP_BAR / cssScale), free = viewH - top - Math.round(FOOT / cssScale);
    cam.x = frameAt(box.x, box.w, viewW, p.x);
    cam.y = box.h <= free + 14 ? box.y - Math.round((free - box.h) / 2) - top : frameAt(box.y, box.h, viewH, p.y);
    if (frame) {                                              // 布置的时候：摆在让出来的那块正中
      cam.x = Math.round(box.x + box.w / 2 - (frame.l + (viewW * cssScale - frame.l - frame.r) / 2) / cssScale);
      cam.y = Math.round(box.y + box.h / 2 - (frame.t + (viewH * cssScale - frame.t - frame.b) / 2) / cssScale);
    }

    const abed = H.waking > 0 || H.asleep, who = !abed ? '' : H.asleep || H.waking > 0.8 ? 'asleep' : 'awake';
    const env = { state: s, time, who };
    const left = box.x - cam.x, roof = box.y - cam.y;
    const trying = (frame && R.trying) || {};                 // 正试着的墙纸、地板
    wg.drawImage(Rm.shell(H.map.w, H.map.h, trying.paper != null ? trying.paper : s.home.wall, trying.board != null ? trying.board : s.home.floor), left, roof);
    for (const o of H.map.objects) if (o.kind === 'furn') o.busy = !frame && (H.seat === o || !!(H.guest && H.guest.on === o));      // 有人坐着的摇椅、秋千一直晃
    const things = H.map.objects.filter((o) => o.kind !== 'guest' && !o.held).map((o) => Rm.sprite(o, env));
    paint(things.filter((q) => q.sort < 0));                  // 挂墙上的、铺地上的
    Rm.beam(wg, cam.x, cam.y, s, H.map);
    for (const fn of R.rooms) fn(wg, cam, time, false);
    list.length = 0;
    list.push(...things.filter((q) => q.sort >= 0));
    if (!abed && !frame) queueSeated(p, S.her(s), H.seat);    // 布置的时候人先躲开
    if (H.guest && !frame) queueSeated(H.guest.actor, H.guest.actor.look || S.look(H.guest.actor.seed), H.guest.on);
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
    if (who === 'asleep') for (let i = 0; i < 3; i++) {       // 呼噜
      const k = (time * 0.45 + i / 3) % 1, x = Math.round(sx(38 + k * 9 + Math.sin(k * 7) * 2)), y = Math.round(sy(36 - k * 22));
      wg.fillStyle = `rgba(255,248,232,${k < 0.15 ? k / 0.15 : 1 - k})`;
      ZED.forEach((row, j) => [...row].forEach((c, n) => { if (c === '1') wg.fillRect(x + n, y + j, 1, 1); }));
    }
    drawFeedback(dt);
    drawVeil(dt);
    drawFloats(dt);
  }

  R.draw = (dt) => {
    if (!wg || !G.map || !G.player) return;
    time += dt;
    if (G.Home.inside) return drawInside(dt);
    const town = G.Town.at, look = town ? '' : G.Year.look(G.state);
    ground = grounds[town];
    if (!ground || ground.stage !== G.map.restaurant.stage || (!town && ground.look !== look)) R.rebuild();
    else if (ground.pier !== G.map.pier.level) { ground.deck = G.Tiles.deck(G.map); ground.pier = G.map.pier.level; }

    const p = G.player;
    G.Lodge.frame(dt);
    follow(dt);
    lay(ground.frames[Math.floor(time * 2.5) % 4], true);

    list.length = 0;
    if (!town) { drawRush(); drawLamps(); }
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
