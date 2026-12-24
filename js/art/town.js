// 外镇的美术里大家公用的：镇民和过路人、灯柱、车、分店的门脸、村里的驿站，还有怎么把各镇的画摆到地图上。
// 各镇自己的房子、树、摊子写在自己的文件里（art/sand.js、art/snow.js），用 A.add 登记；画得多就分几个文件写，后一回 A.add 接着往里添。
// 镇子的画标题出来以后才下载，所以别的文件装载的时候不许来取，用到时再问 A.of、A.ready；在自家村子里也看得见的（folk props stranger，小图标，家具）另放 art/<代号>icons.js，跟着头一批来。
// 每一项是：
//   seasons 写了 true，就跟村里一样有四季、会下雨下雪；下头几样末尾都多收一个 look：spring、summer、autumn、snow，不写的一直是空串
//   snow { kind: 几 } 有四季的地方，冬天哪样东西顶上积雪、积几个像素厚（房子 2，树 3）；灯柱、车、分店自己会积
//   ground 地面的颜色，写法跟 tiles.js 的 LOOKS 一样；里头写 looks: { snow: { … } } 是那一季换掉哪几样，parts 里也能写
//   folk 镇民和掌勺的长相，代号别跟别处的重；props 正对着人时手上拿的，画在 16×24 上；stranger(k, n, shirt) 过路人、住客的打扮，k、n 都是 0–4
//   sprites 地图上的东西怎么画：{ kind: (o, t, env) => 画布 }，o 是那样东西，t 是几秒，env.state 是存档；底边对齐占的地、左右居中，高出来的往上长。foot 脚下的影子半宽多少
//   horizon(b, W, look) 最上头四行的天和远山，b 是画笔，W 是地图多宽；rim(b, W, H, map, look) 左右、底下走不进去的那一圈；land(b, W, H, map, look) 地上大块的景（沙丘、崖壁），可以不写
//   out 外头玩法的样子（坡、挖的、骑的），见 art/outing.js；也能写 looks
//   post 灯柱：lamp 灯的颜色，foot 柱脚的颜色，cap 柱头；cart 回村的车，画在 44×38 上
//   shop 分店：house 是哪座房子，front 门脸 [棚子左边, 棚子顶, 棚子宽, 棚子高, 铺面左边, 铺面宽]，clerk 伙计；没盘下来时 door 门 [左边, 多高]、window 窗 [左边, 顶]、note 招租的纸在哪
//   ride 坐车路上，见 art/ride.js；card 驿站里那张小画，见 V.card；cards { 景: (b, s) => 画布 } 游记里不从地图上裁、自己画的那几张，116×76
//   smoke 哪几处冒烟 [x, y, 飘多高]；over(wg, cam, time) 一直在飘的，under(wg, cam, time) 铺在人脚底下的，night(wg, cam, time, k) 夜里天上的，k 是多黑（人在哪儿都会叫到，看不看得见天自己拿 cam.y 判断）
//   air 从天上落什么（跟 G.Year.sky 一样的说法），有的地方落、有的地方不落就写 air(人)；heaven 顶上那片天只到多宽（像素），再往右的星星、晚霞这一处自己画，不写就是一整条
//   sounds { 名字: (arg, k) => … } 自己的声，k 是 { tone, noise, run }，见 ui/audio.js，规则里喊一声 G.bus.emit('town:sound', { name, x, y }) 就响；song 到了那儿响哪一声，自己的、公用的都行
//   white 是不是雪地（夜里的灯光往暖里染）；gallery 图鉴里摆哪些
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, K = G.Objects.kit;
  const A = (G.TownArt = {});
  const TILE = G.TILE, lit = C.lit, dim = C.dim;
  const memo = Px.memo(), { out } = Px;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', GOLD = '#ffd65a';

  const ARTS = {};
  const LOOKS = (A.LOOKS = {}), PROPS = {};
  A.add = (id, def) => {
    const me = ARTS[id] || {}, list = (q) => (q.gallery ? q.gallery() : []);
    ARTS[id] = Object.assign({}, me, def, { sprites: Object.assign({}, me.sprites, def.sprites), foot: Object.assign({}, me.foot, def.foot), gallery: () => list(me).concat(list(def)) });
    G.join(LOOKS, def.folk); G.join(PROPS, def.props);
  };
  /** 这一处的画；在村里、在海上没有。 */
  A.of = (id) => ARTS[id];
  /** 镇子本身的画到齐了没有，没到先别去：外镇的画开了局才下载，一处分几份，还在排队的记在 G.LATE，见 index.html 里的 later。 */
  A.ready = (id) => !!ARTS[id].horizon && !(G.LATE || []).some((f) => f.includes('/' + id));

  // ---------- 四季 ----------
  /** 这一处眼下是哪一季的样子，跟 G.Year.look 一样；没写 seasons 的一年到头一个样，是空串。 */
  A.look = (id, s = G.state) => (ARTS[id].seasons ? G.Year.look(s) : '');
  /** 天上落什么，跟 G.Year.sky 一样。 */
  A.sky = (id, s = G.state) => { const { seasons, air = '' } = ARTS[id]; return seasons ? G.Year.sky(s) : typeof air === 'function' ? air(G.player) : air; };
  /** 是不是雪地；不是外镇的都不算。 */
  A.white = (id) => !!ARTS[id] && (!!ARTS[id].white || A.look(id) === 'snow');
  /** 一套颜色照那一季换：looks 里写的盖在本来的上头，parts 里的也一样。 */
  const tint = (A.tint = ({ looks = {}, ...g }, look) => { Object.assign(g, looks[look]); if (g.parts) g.parts = g.parts.map((q) => tint(q, look)); return g; });
  A.ground = (id, look) => tint(ARTS[id].ground, look);

  // ---------- 镇民 ----------
  /** 那边来的过路人、住客：衣裳照常，头上是当地的打扮。 */
  A.stranger = (town, seed) => {
    const base = Object.assign({}, S.plain(Math.abs(seed % 97) + 5));
    return Object.assign(base, ARTS[town].stranger(Math.abs(seed) % 5, Math.abs(seed >> 3) % 5, base.shirt));
  };
  /** 镇民一帧：dir 朝哪边，step 0–2 走路的帧。 */
  A.folk = (id, dir, step) => memo(`folk:${id}:${dir}:${step}`, () => {
    const src = S.char(LOOKS[id])[dir][step];
    if (dir !== 'down' || !PROPS[id]) return src;
    const b = Px.brush(16, 24);
    b.put(src, 0, 0);
    PROPS[id](b);
    return b.c;
  });

  /** 眼前这个镇上叫这个名字的人的脸（16×24），说话的时候用；不是镇上的人是 null。 */
  A.face = (name) => { const t = G.TOWNS[G.Town.at], f = t && t.folk.concat(t.master).find((q) => q.name === name); return f ? A.folk(f.id, 'down', 0) : null; };

  // ---------- 远景 ----------
  const LONG = 544;                              // 一段山画多长，地图更宽就一段一段接下去
  const SKY = 96;                                // 天和远山只在最上头这么高
  const again = (W, fn) => { for (let x = 0; x < W; x += LONG) fn(x); };
  const sky = (b, w, h, stops) => b.put(Px.bands(w, h, stops, 0.25), 0, 0);
  function puff(b, x, y, r, a, c) { b.ell(x, y, r, r * 0.55, c).ell(x - r * 0.2, y - r * 0.18, r * 0.8, r * 0.4, a); }
  /** 左右两边走不出去的那一列，从上到下。 */
  A.sides = (map, fn) => {
    for (let y = 4; y < map.h - 3; y++) for (const x of [0, map.w - 1]) if (map.far[y * map.w + x]) fn(x, y, x * 5 + y * 3);
  };
  /** 盖在地面上的远景和大块的景，只要从 (x, y) 起 w × h 像素的那一块。铺地面的时候才画，不留着。 */
  A.backdrop = (map, x, y, w, h) => {
    const W = map.w * TILE, H = map.h * TILE, b = Px.window(x, y, w, h), me = ARTS[map.town], look = A.look(map.town);
    if (y < SKY) me.horizon(b, W, look);
    if (me.land) me.land(b, W, H, map, look);
    G.OutingArt.lanes(b, map.town);
    me.rim(b, W, H, map, look);
    return b.c;
  };

  // ---------- 小零件 ----------
  function jar(b, x, y, r, col) { b.ell(x, y - r, r, r * 1.05, col).ell(x - r * 0.3, y - r * 1.2, r * 0.4, r * 0.5, lit(col, 0.4)).r(Math.round(x - r * 0.6), Math.round(y - r * 2.2), Math.round(r * 1.2), 2, dim(col, 0.25)); }
  /** 布棚：一道道条纹，边上一圈波浪。 */
  function awning(b, x, y, w, h, a, c) {
    for (let i = 0; i < w; i++) {
      const s = Math.floor(i / 6) % 2, col = s ? c : a, sag = Math.round(2 * Math.sin(Math.PI * i / w)), hem = [2, 3, 3, 3, 2, 1][i % 6];
      b.r(x + i, y + sag, 1, h, col).r(x + i, y + sag, 1, 2, lit(col, 0.4)).r(x + i, y + sag + h, 1, hem, dim(col, 0.14)).p(x + i, y + sag + h - 1, dim(col, 0.24));
    }
  }
  function glassLamp(b, x, y, col) { b.r(x, y - 3, 1, 3, WOODD).r(x - 1, y, 3, 1, GOLD).ell(x + 0.5, y + 3, 2.8, 2.8, col).p(x - 1, y + 2, '#fff8e8').r(x - 1, y + 5, 3, 1, GOLD); }

  // ---------- 灯柱、车、驿站 ----------
  const post = (id) => memo('post:' + id, () => {
    const b = Px.brush(16, 36), q = ARTS[id].post;
    b.r(6, 6, 3, 29, WOOD).r(6, 6, 1, 29, WOODL).r(8, 6, 1, 29, WOODD).r(4, 33, 7, 3, q.foot).r(8, 7, 7, 2, WOODD);
    q.cap(b);
    b.r(13, 9, 1, 2, WOODD).r(11, 11, 5, 1, GOLD).ell(13.5, 15, 3, 3.4, q.lamp).p(12, 13, '#fff8e8').r(11, 18, 5, 1, GOLD).p(13, 19, GOLD);
    return out(b);
  });
  /** 车轮；turn 是转过去多少。 */
  function wheel(b, x, y, r, turn) { b.ell(x, y, r, r, WOODD).ell(x, y, r - 1.6, r - 1.6, '#caa06a'); for (let i = 0; i < 4; i++) { const a = (turn || 0) + i * Math.PI / 4; b.line(Math.round(x - Math.cos(a) * (r - 1)), Math.round(y - Math.sin(a) * (r - 1)), Math.round(x + Math.cos(a) * (r - 1)), Math.round(y + Math.sin(a) * (r - 1)), WOOD); } b.ell(x, y, 1.6, 1.6, PAL.iron); }
  /** 带篷的车，朝左。cloth 是篷子的颜色。 */
  function wagon(b, x, y, cloth, turn) {
    b.r(x + 2, y + 21, 32, 6, WOOD).r(x + 2, y + 21, 32, 1, WOODL).r(x + 2, y + 26, 32, 1, WOODD);
    for (let i = 0; i < 32; i++) { const k = (i - 15.5) / 16, h = Math.round(18 * Math.sqrt(1 - k * k)); b.r(x + 2 + i, y + 21 - h, 1, h, i % 8 === 0 ? dim(cloth, 0.22) : i > 23 ? dim(cloth, 0.1) : cloth).p(x + 2 + i, y + 21 - h, lit(cloth, 0.6)); }
    b.ell(x + 7, y + 14, 4.4, 6.4, '#6a4a44').r(x + 3, y + 14, 9, 7, '#6a4a44').r(x + 2, y + 17, 32, 2, '#d2453a').r(x + 2, y + 17, 32, 1, '#f08a6a');
    wheel(b, x + 9, y + 28, 6, turn); wheel(b, x + 27, y + 28, 6, turn);
    b.line(x + 2, y + 24, x - 4, y + 26, WOODD);
  }
  /** 骆驼：v 0 卧着、1 站着，f 嚼两下。支线里老沙的骆驼会到村里来，所以放在公用的这一份。 */
  const camel = (v, f) => memo(`camel:${v}:${f}`, () => {
    const W = 42, H = v ? 38 : 30, b = Px.brush(W, H), fur = '#d29a5a', lt = '#efc084', dk = '#a8703c', y0 = v ? 0 : 1;
    if (v) for (const [x, c] of [[17, dk], [32, dk], [14, fur], [35, fur]]) b.r(x, 25, 3, 12, c).r(x - 1, 36, 5, 2, '#7a4c2c').r(x, 25, 1, 11, c === fur ? lt : fur);
    else b.ell(16, 26, 8, 3, dk).ell(33, 26, 7, 3, dk).r(10, 26, 8, 3, fur).r(9, 27, 5, 2, '#7a4c2c');
    b.ell(26, 20 + y0, 14, 8, fur).ell(24, 17 + y0, 11, 5, lt).ell(28, 25 + y0, 11, 3, dk);
    b.ell(20, 12 + y0, 5, 6, fur).ell(19, 10 + y0, 3, 3.6, lt).ell(32, 12 + y0, 5, 6, fur).ell(31, 10 + y0, 3, 3.6, lt).r(18, 6 + y0, 4, 2, dk).r(30, 6 + y0, 4, 2, dk);      // 两座驼峰
    b.r(23, 11 + y0, 7, 14, '#d2453a').r(23, 13 + y0, 7, 2, '#f2c84a').r(23, 19 + y0, 7, 2, '#3f9f9a').r(23, 23 + y0, 7, 2, '#f2c84a'); for (let i = 0; i < 4; i++) b.r(23 + i * 2, 25 + y0, 1, 3, '#f2c84a');      // 鞍毯
    b.line(12, 21 + y0, 8, 9 + y0, fur).line(13, 21 + y0, 9, 9 + y0, fur).line(14, 20 + y0, 10, 8 + y0, fur).line(15, 21 + y0, 11, 10 + y0, dk).line(12, 20 + y0, 8, 8 + y0, lt).ell(14, 21 + y0, 4, 4, fur);
    const h = f ? 1 : 0;
    b.ell(7, 6 + y0 + h, 5, 3.6, fur).ell(3.5, 7.5 + y0 + h, 3.4, 2.6, lt).r(9, 1 + y0 + h, 2, 3, dk).r(1, 9 + y0 + h, 4, 1, f ? dk : fur).p(6, 5 + y0 + h, PAL.line).p(6, 4 + y0 + h, dk).p(1, 7 + y0 + h, dk);
    b.r(10, 5 + y0 + h, 2, 6, '#d2453a').p(10, 11 + y0 + h, GOLD).p(11, 11 + y0 + h, GOLD).r(4, 5 + y0 + h, 1, 5, '#d2453a');
    if (v) b.line(39, 18, 41, 24, dk).p(41, 25, '#7a4c2c');
    return out(b);
  });
  const cart = (id) => memo('cart:' + id, () => { const b = Px.brush(44, 38); ARTS[id].cart(b); return out(b); });

  // ---------- 分店 ----------
  /** 渔火小馆的招牌：红底金边，一条白鱼。 */
  function plaque(b, x, y, w) {
    b.r(x, y, w, 11, GOLD).r(x + 1, y + 1, w - 2, 9, '#b83a34').r(x + 1, y + 1, w - 2, 1, '#e0685a');
    const cx = x + w / 2, cy = y + 5.5;
    b.ell(cx - 1, cy, 5, 2.4, '#fff8e8').r(Math.round(cx + 4), y + 3, 2, 5, '#fff8e8').r(Math.round(cx + 3), y + 5, 2, 1, '#fff8e8').p(Math.round(cx - 4), y + 5, PAL.line).r(Math.round(cx), y + 4, 1, 3, '#e0c8b0');
  }
  function redLamp(b, x, y) { b.r(x, y, 1, 3, WOODD).r(x - 2, y + 3, 5, 1, GOLD).ell(x + 0.5, y + 7, 4, 3.6, '#e2483a').ell(x + 0.5, y + 7, 1.4, 3, '#ff9a5a').r(x - 2, y + 10, 5, 1, GOLD).r(x, y + 11, 1, 3, '#f2c84a'); }
  /** 摆上门脸：棚子、招牌、灯笼、一张柜台、一位伙计，台上的汤冒着热气。 */
  function shopfront(b, q, f) {
    const [x, top, w, h, cx, cw] = q.front, H = b.h, cy = H - 14;
    b.r(cx, top + 6, cw, H - top - 8, '#6a3f36').r(cx, top + 6, cw, 6, '#54302c');                    // 敞开的铺面
    b.put(S.char(q.clerk).down[0], Math.round(cx + cw / 2) - 8, cy - 18);
    b.r(cx - 1, cy, cw + 2, 12, WOOD).r(cx - 1, cy, cw + 2, 2, PALE).r(cx - 1, cy + 10, cw + 2, 2, WOODD);
    for (let i = 6; i < cw; i += 8) b.r(cx - 1 + i, cy + 3, 1, 7, WOODD);
    for (const [k, col] of [[3, '#f0c060'], [cw - 8, '#e8603a']]) b.r(cx + k, cy - 4, 7, 3, '#5fa0b8').r(cx + k + 1, cy - 1, 5, 1, '#3f7f96').r(cx + k, cy - 5, 7, 1, '#ffffff').r(cx + k + 1, cy - 5, 5, 1, col);
    for (const k of [5, cw - 6]) b.p(cx + k + f, cy - 8, '#fff8e8').p(cx + k + 1 - f, cy - 10, '#fff8e8').p(cx + k + f, cy - 12, '#fff8e8');
    awning(b, x, top, w, h, '#fff3dc', '#d2453a');
    redLamp(b, x + 3, top + h + 2); redLamp(b, x + w - 4, top + h + 2);
    plaque(b, Math.round(x + w / 2 - 14), top - 9, 28);
  }
  /** 镇上那间铺子：空着的时候门窗钉着板、贴着招租的纸；盘下来以后是渔火小馆的分店。 */
  const branch = (id, open, f) => memo(`branch:${id}:${open ? 1 : 0}:${open ? f : 0}`, () => {
    const q = ARTS[id].shop, src = q.house(), b = Px.brush(src.width, src.height), H = b.h;
    b.put(src, 0, 0);
    if (open) { shopfront(b, q, f); return out(b); }
    const [dx, dh] = q.door, [wx, wy] = q.window;
    b.r(dx, H - dh - 1, 13, dh, '#5a3a30');                                                          // 门上钉着两道板
    for (const k of [4, 12]) b.r(dx - 2, H - dh + k, 17, 3, WOODL).r(dx - 2, H - dh + k, 17, 1, PALE).p(dx - 1, H - dh + k + 1, PAL.iron).p(dx + 13, H - dh + k + 1, PAL.iron);
    b.line(wx - 1, wy, wx + 12, wy + 10, WOODL).line(wx - 1, wy + 1, wx + 12, wy + 11, WOOD).line(wx + 12, wy, wx - 1, wy + 10, WOODL).line(wx + 12, wy + 1, wx - 1, wy + 11, WOOD);
    const px = q.note, py = H - 24;                                                                  // 招租的纸
    b.r(px, py, 10, 13, '#fff3dc').r(px, py, 10, 1, '#ffffff').r(px, py + 12, 10, 1, '#d8c39a').r(px + 2, py + 2, 6, 2, '#c8483a');
    for (const k of [5, 7, 9]) b.r(px + 2, py + k, k === 9 ? 4 : 6, 1, '#8a6a5a');
    b.p(px + 5, py, '#c8483a');
    return out(b);
  });

  /** 村里大路边的驿站：瓦房、马厩里探出头的马、停着的车。 */
  A.station = (f) => memo('station:' + (f ? 1 : 0), () => {
    const W = 72, H = 76, b = Px.brush(W, H), roof = '#5f8f8a', wy = H - 40;
    b.r(4, wy, 40, 38, '#f2e2c0').r(4, wy, 40, 2, dim('#f2e2c0', 0.35)).r(4, H - 5, 40, 3, '#cfc6ba').r(4, wy, 2, 38, WOODD).r(42, wy, 2, 38, WOODD).r(4, wy + 17, 40, 2, WOODD);
    K.windowAt(b, 11, wy + 5, 10, 8); K.windowAt(b, 28, wy + 5, 10, 8); K.windowAt(b, 28, wy + 23, 10, 9);
    K.doorAt(b, 11, H - 21, 11, 19, '#8a5630');
    b.r(44, wy + 8, 26, 30, '#6a4a3c').r(44, wy + 8, 26, 5, '#54382e').r(66, wy + 6, 3, 32, WOOD).r(66, wy + 6, 1, 32, WOODL);                              // 马厩
    const hx = 52, hy = wy + 13 + (f ? 1 : 0);
    b.ell(hx + 5, hy + 9, 6, 8, '#b0683a').ell(hx + 2, hy + 6, 4.6, 5, '#c87e48').ell(hx - 1, hy + 10, 4, 3.6, '#e0a878').r(hx + 2, hy - 2, 2, 4, '#b0683a').r(hx + 6, hy - 1, 2, 4, '#8a4f2c').r(hx + 7, hy + 1, 3, 12, '#5a3422').p(hx, hy + 5, PAL.line).p(hx - 3, hy + 10, '#8a4f2c').r(hx + 2, hy + 1, 3, 3, '#5a3422');
    b.r(45, H - 17, 22, 2, WOODL).r(45, H - 10, 22, 2, WOODL).r(45, H - 16, 2, 14, WOOD).r(56, H - 16, 2, 14, WOOD).r(47, H - 6, 18, 4, '#e8c86a').r(47, H - 6, 18, 1, '#fff0a8');      // 栏杆和草料
    K.roofAt(b, 42, wy - 3, 30, 12, 3, '#8a6a4a', 'thatch');
    K.roofAt(b, 0, wy - 20, 48, 22, 6, roof, 'tile');
    b.r(6, wy - 22, 36, 3, lit(roof, 0.35)).r(5, wy - 24, 3, 4, '#e8b23a').r(40, wy - 24, 3, 4, '#e8b23a');
    b.r(47, 4, 2, wy + 4, WOODD).r(47, 5, 14, 2, WOODD).r(50, 7, 12, 20, '#c8483a').r(50, 7, 12, 1, '#f08a6a').r(50, 25, 12, 2, GOLD).ell(56, 15, 4.4, 4.4, '#ffe27a').ell(56, 15, 2.6, 2.6, '#c8483a').r(55, 10, 2, 10, '#ffe27a').r(51, 14, 10, 2, '#ffe27a').ell(56, 15, 1.4, 1.4, '#fff6c8');      // 幌子上一只车轮
    return out(b);
  });

  // ---------- 摆到地图上 ----------
  const fire = (t) => Math.floor(t * 5) % 2, slow = (t, k) => Math.floor(t * 1.1 + k * 0.7) % 4 === 0 ? 1 : 0;
  const COMMON = (A.COMMON = {
    station: (o, t, env) => { const c = A.station(slow(t, 0)); return env.look === 'snow' ? c.snow || (c.snow = K.snowed(c, 2)) : c; },
    branch: (o, t) => branch(G.map.town, o.open, slow(t * 3, 1)),
    cart: () => cart(G.map.town),
    post: () => post(G.map.town),
    track: (o, t) => G.BazaarArt.track(slow(t * 2, 0)),
    camel: (o, t) => camel(o.id, slow(t * 2, o.id * 2)),
  });
  const FOOT = { post: 4, camel: 14 };           // 脚下影子的半宽
  const SNOW = { branch: 2, cart: 2, post: 1 };
  /** 地图上的东西对应哪张画。返回 { c, x, y, sort, flat }；不认识返回 null。 */
  A.sprite = (o, env) => {
    const t = env.time, me = ARTS[G.map.town];
    if (o.kind === 'folk') {
      const px = o.x * TILE + 8, py = o.y * TILE + 8, bob = o.dir && o.dir !== 'down' ? 0 : slow(t * 1.6, o.x);
      return { c: A.folk(o.id, o.dir || 'down', 0), x: px - S.CHAR_AX, y: py - S.CHAR_AY + bob - G.Outing.rise(o), sort: py, foot: 5 };
    }
    const draw = (me && me.sprites[o.kind]) || COMMON[o.kind];
    if (!draw) return null;
    const deep = me && env.look === 'snow' && ((me.snow || {})[o.kind] || SNOW[o.kind]), bare = draw(o, t, env), bottom = Math.round((o.y + o.h) * TILE);
    const c = deep ? bare.snow || (bare.snow = K.snowed(bare, deep)) : bare;
    const afloat = o.goes === 'water', up = afloat || o.wet || o.sort != null ? 0 : G.Outing.rise(o);      // 站在拱桥上的跟着桥面抬；桥自己、水里的不用
    return {
      c, x: Math.round(o.x * TILE + (o.w * TILE - c.width) / 2), y: bottom - c.height + 1 - up, foot: (me && me.foot[o.kind]) || FOOT[o.kind] || 0,
      sort: afloat && G.Outing.below((o.x + o.w / 2) * TILE, bottom - 1, c.height - TILE) ? G.Render.low(bottom) : o.sort != null ? o.sort * TILE - 1 : o.flat && !o.tall ? 0 : bottom - 1,      // 走得上去、又没有高度的，是铺在地上的
      alpha: o.flat && o.tall > 16 && o.act !== 'mount' ? roof(o, env.who || G.player) : undefined,        // 走得进去、又高过人的，是搭在头顶上的；脚力不算
    };
  };
  /** 搭在头顶上的（葡萄架），人走到底下就淡下去，看得见人。 */
  const roof = (o, a) => G.clamp(0.4 + Math.hypot(Math.max(o.x * TILE - a.x, 0, a.x - (o.x + o.w) * TILE), Math.max(o.y * TILE - o.tall - a.y, 0, a.y - (o.y + o.h) * TILE)) / 30, 0, 1);

  /** 各镇的文件、路上那几秒（ride.js）、大集、游艺、支线的画（story/lore.js）都接着用。各镇把别处也用得上的添进来。 */
  A.kit = { sky, puff, again, wagon, camel, awning, jar, glassLamp, fire, slow };

  /** 图鉴用。 */
  A.gallery = () => {
    const list = [['驿站', A.station(0)], ...G.OutingArt.gallery()];
    for (const id of G.Town.IDS) list.push(...ARTS[id].gallery(), ...[['车', cart(id)], ['灯柱', post(id)], ['空铺子', branch(id, false, 0)], ['分店', branch(id, true, 0)]].map((q) => q.concat(ARTS[id].white ? '' : 'sand')));
    for (const k of Object.keys(LOOKS)) list.push([k, A.folk(k, 'down', 0)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
