// 16 × 16 的图标：鱼虾蟹贝、配菜、材料、菜、锦囊与签、界面图标。给界面和订单气泡用。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites;
  const I = (G.Icons = {});
  const defs = {};
  const { out } = Px, cache = {}, urls = {};
  const N = 16;

  /** 把一张小图居中放进 16 × 16。 */
  function fit(src) {
    const c = Px.make(N, N);
    c.getContext('2d').drawImage(src, Math.floor((N - src.width) / 2), Math.floor((N - src.height) / 2));
    return c;
  }
  /** 在 14 × 14 的画布上画，描边后正好 16 × 16。 */
  function draw(fn) {
    const b = Px.brush(N - 2, N - 2);
    fn(b);
    return out(b);
  }
  const fromMap = (rows, pal) => fit(out(Px.map(rows, pal)));

  I.get = (name) => cache[name] || (cache[name] = defs[name] ? defs[name]() : Px.make(N, N));
  I.url = (name) => urls[name] || (urls[name] = I.get(name).toDataURL());
  I.names = () => Object.keys(defs);
  /** 别的文件添图标：fn(b) 在 14 × 14 的画布上画，外头自动描一圈边。名字和已有的重了当场报错。 */
  I.define = (name, fn) => { G.join(defs, { [name]: () => draw(fn) }); I.forget(name); };
  /** 画晚到了一步：照旧画存下的那张不要了，下回重画。 */
  I.forget = (name) => { delete cache[name]; delete urls[name]; };
  /** 同上，照字符画（14 × 14 以内）添。 */
  I.defineMap = (name, rows, pal) => { defs[name] = () => fromMap(rows, pal); };
  I.has = (name) => !!defs[name];
  /** 一段 <img> 标签，界面拼模板时用。 */
  I.img = (name, cls) => `<img class="ico${cls ? ' ' + cls : ''}" src="${I.url(name)}" alt="" draggable="false">`;

  // ---------- 鱼虾蟹贝 ----------
  /** 添一条鱼：水里游的、图标都照 art 来，写法见 art/sprites.js 的 FISH_ART。 */
  I.fish = (sp, art) => { S.FISH_ART[sp] = art; G.join(defs, { [sp]: () => fit(S.fishBig(sp, Math.min(1.7, 12.5 / G.FISH[sp].len))) }); };
  for (const sp of Object.keys(S.FISH_ART)) I.fish(sp, S.FISH_ART[sp]);
  defs.crab = () => fromMap([
    '.rr........rr.',
    'rrrr......rrrr',
    'rr.r......r.rr',
    '.r..rrrrrr..r.',
    '..rrrrrrrrrr..',
    '.rrrwrrrrwrrr.',
    '.rrrerrrrerrr.',
    '..rrrrrrrrrr..',
    '.s.srrrrrrs.s.',
    's..s.s..s.s..s',
  ], { r: '#e2603a', s: '#b8452c', w: '#fff8e8', e: PAL.line });
  defs.clam = () => fromMap([
    '....wwww....',
    '..wwpwwpww..',
    '.wwpwwpwwpw.',
    '.wpwwpwwpww.',
    'wwpwwpwwpwww',
    'wpwwpwwpwwpw',
    'wwwwwwwwwwww',
    '.xxxxxxxxxx.',
    '..xxxxxxxx..',
  ], { w: '#f6ead6', p: '#d6aec4', x: '#c9b29a' });

  // ---------- 配菜与材料 ----------
  defs.veg = () => draw((b) => {
    b.ell(4.5, 5, 3.6, 4.6, '#5fae4a').ell(9.5, 5, 3.6, 4.6, '#6fbf55').ell(7, 4, 2.6, 3.6, '#8fd46a');
    b.ell(7, 10.5, 3.4, 3.2, '#f6f1d8').r(5, 9, 4, 3, '#f6f1d8');
    b.line(4, 3, 5, 8, '#3f8544').line(10, 3, 9, 8, '#3f8544').line(7, 2, 7, 8, '#5fae4a');
    b.r(5, 12, 4, 1, '#d8d2b4');
  });
  defs.rice = () => draw((b) => {
    b.ell(7, 6, 5.2, 4, '#fffaf0').ell(7, 5, 3.6, 2.6, '#ffffff');
    b.ell(7, 9.5, 6.4, 3.6, '#d8604a').r(1, 7, 12, 2, '#d8604a').r(1, 7, 12, 1, '#f08a6a');
    b.r(4, 12, 6, 1, '#b0453c');
    b.p(5, 4, '#e8dcc0').p(9, 5, '#e8dcc0').p(7, 3, '#e8dcc0');
  });
  defs.spice = () => draw((b) => {
    for (let i = 0; i <= 8; i++) b.ell(4 + i * 0.9, 4.5 + i * 0.85, 2.4 - i * 0.18, 2.4 - i * 0.18, i < 3 ? '#f0553a' : '#d8402e');
    b.p(5, 4, '#ff9a80').p(6, 5, '#ff9a80');
    b.r(2, 1, 2, 3, '#5fae4a').p(4, 2, '#5fae4a').p(1, 1, '#3f8544');
  });
  defs.osmanthus = () => fromMap([
    '......yy......',
    '.....yYYy.....',
    '.gg..yYYy.....',
    'gGLg.yYYyyy...',
    'gGGLyyoOYYYy..',
    '.gGYYYOoYYYy..',
    '..gyYYYYyyy...',
    '..yy.yYYy.gg..',
    '.yYYyyYYygGLg.',
    'yYYYYYyygGLGg.',
    'yYoOYYy.gGGg..',
    '.yYYYy...gg...',
    '..yyy.........',
  ], { y: '#e8a42e', Y: '#ffd95e', o: '#c8742a', O: '#ff9a3a', g: '#3f8544', G: '#5fae4a', L: '#8fd46a' });
  // 笋壳一片压一片，斜着包上去，尖上露一点绿
  defs.bamboo = () => fromMap(['......gg......', '.....gGG......', '.....bGgb.....', '....bBdgb.....', '....bBBdb.....', '...bBBBBdb....', '...bdBBBBb....', '..bBBdBBBBb...', '..bBBBdBBBdb..', '.bBBBBBdBBBb..', '.bdBBBBBdBBBb.', '.bBdBBBBBdBBb.', '.bBBddBBBBdbb.', '..cccccccccc..'], { g: '#6fa84a', G: '#a8d870', b: '#8a5a34', B: '#d8a868', d: '#a87444', c: '#f2dcae' });
  defs.mugwort = () => fromMap([
    '......l.......',
    '..l..lgl...l..',
    '.lgl.lgl..lgl.',
    '..lgl.gl.lgl..',
    '...lglglgll...',
    'll..lgsgl..ll.',
    'lggl..s..lggl.',
    '.lggl.s.lggl..',
    '...lggsggl....',
    '.....lsl......',
    '......s.......',
    '......s.......',
    '.....ss.......',
  ], { l: '#b4d8a4', g: '#6fa868', s: '#8a7a4a' });
  defs.leaf = () => fromMap([
    '....dddddd....',
    '..ddGGLLGGdd..',
    '.dGLGGLLGGLGd.',
    'dGGGLGLLGLGGGd',
    'dLLLLLccLLLLLd',
    'dGGGLGLLGLGGGd',
    '.dGLGGssGGLGd.',
    '..ddGGssGGdd..',
    '....ddssdd....',
    '......sd......',
    '......sd......',
    '.....ss.......',
  ], { d: '#2f7a44', G: '#4fa862', L: '#8fd894', c: '#e8f8c8', s: '#2f6a3c' });
  defs.flour = () => draw((b) => {
    b.ell(7, 9, 5.6, 4.6, '#efe0c0').r(2, 7, 10, 5, '#efe0c0').r(2, 7, 1, 5, '#d8c39a').r(10, 8, 2, 4, '#d8c39a');
    b.ell(7, 5, 5, 2.4, '#d8c39a').ell(7, 4.4, 4, 2.2, '#ffffff').ell(6, 3.4, 2, 1.2, '#ffffff');
    b.r(5, 8, 4, 3, '#c8553d').r(6, 9, 2, 1, '#fff8e8').p(12, 12, '#ffffff').p(1, 12, '#ffffff');
  });
  defs.sugar = () => draw((b) => {
    b.ell(7, 11, 6, 2, '#c8553d').r(1, 10, 12, 1, '#f08a6a');
    b.r(2, 6, 4, 4, '#f6e2b0').r(2, 6, 4, 1, '#fffaf0').r(5, 7, 1, 3, '#e0b46a').r(7, 6, 5, 4, '#f2d08a').r(7, 6, 5, 1, '#fffaf0').r(11, 7, 1, 3, '#d8a04a');
    b.r(4, 2, 5, 4, '#fbeec8').r(4, 2, 5, 1, '#ffffff').r(8, 3, 1, 3, '#e8c07a').p(5, 4, '#ffffff').p(3, 8, '#ffffff').p(9, 8, '#ffffff');
  });
  // 邻镇来的料
  const chili = (b, x, y, c, d) => b.r(x + 4, y, 2, 1, '#4f9a4a').r(x + 3, y + 1, 3, 2, c).r(x + 2, y + 3, 3, 2, c).r(x + 1, y + 5, 3, 1, c).r(x, y + 6, 2, 1, c).p(x + 3, y + 2, '#ffb0a0').p(x + 5, y + 2, d).p(x + 4, y + 4, d).p(x + 3, y + 5, d);
  defs.cumin = () => draw((b) => {                         // 一小碗孜然，冒着尖
    b.ell(7, 5.6, 4.6, 3.2, '#b8803a');
    for (const [x, y, c] of [[4, 5, '#e0b46a'], [6, 3, '#e0b46a'], [8, 5, '#8a5a24'], [6, 6, '#8a5a24'], [9, 4, '#e0b46a'], [10, 6, '#8a5a24'], [3, 6, '#8a5a24'], [7, 4, '#8a5a24'], [5, 4, '#8a5a24'], [8, 3, '#8a5a24']]) b.r(x, y, 1, 2, c);
    b.r(1, 7, 12, 3, '#3f8f96').r(2, 10, 10, 2, '#3f8f96').r(4, 12, 6, 1, '#2f6f78').r(1, 7, 12, 1, '#8fd6d0').r(3, 9, 2, 1, '#ffe27a').r(6, 9, 2, 1, '#ffe27a').r(9, 9, 2, 1, '#ffe27a');
  });
  defs.chili = () => draw((b) => { chili(b, 7, 0, '#d8382c', '#9a2420'); chili(b, 1, 3, '#e2483a', '#a82a22'); chili(b, 6, 6, '#e2483a', '#a82a22'); });
  defs.butter = () => draw((b) => {                        // 一块酥油，切开一片
    b.r(0, 11, 14, 2, '#d7a468').r(0, 11, 14, 1, '#ecc48a').r(4, 4, 9, 7, '#ffd95a').r(4, 4, 9, 2, '#fff0a0').r(11, 6, 2, 5, '#e8b03a').r(1, 6, 3, 5, '#ffe58a').r(1, 6, 3, 1, '#fff6c8').r(3, 7, 1, 4, '#e8b03a').r(6, 7, 3, 1, '#fff0a0');
  });
  defs.berry = () => draw((b) => {                         // 一枝沙棘
    b.line(1, 13, 12, 1, '#7a5236').line(2, 13, 12, 2, '#9a6c44').r(9, 0, 3, 1, '#8fa880').r(11, 3, 3, 1, '#8fa880').r(2, 7, 3, 1, '#8fa880').r(7, 11, 3, 1, '#8fa880');
    for (const [x, y] of [[4.5, 5.5], [8, 3.5], [8.5, 7.5], [5, 9.5], [11, 5.5]]) b.ell(x, y, 2, 2, '#ff962a').p(Math.floor(x) - 1, Math.floor(y) - 1, '#ffe0a0').p(Math.floor(x) + 1, Math.floor(y) + 1, '#d8641a');
  });
  // 改良菜的调料
  defs.soy = () => draw((b) => {                           // 一只黑釉酱油罐，贴着红纸
    b.ell(7, 8.6, 5, 4.6, '#4a2f2c').r(4, 2, 6, 3, '#4a2f2c').r(3, 2, 8, 1, '#7a5048').r(5, 0, 4, 2, '#d7a468').r(5, 0, 4, 1, '#ecc48a').r(3, 6, 1, 4, '#8a6058').r(5, 6, 5, 5, '#d2453a').r(6, 7, 3, 3, '#ffe27a').r(3, 12, 8, 1, '#2f1c1c');
  });
  defs.vinegar = () => draw((b) => {                       // 细颈的醋瓶，绿纸
    b.r(5, 0, 4, 2, '#8a5a30').r(6, 2, 2, 3, '#b8603a').ell(7, 8.6, 4.6, 4.4, '#b8603a').r(3, 7, 1, 3, '#e8a070').r(5, 6, 5, 5, '#4f8a4a').r(6, 7, 3, 3, '#e8f0c0').r(4, 12, 6, 1, '#7a3a24').p(6, 3, '#e8a070');
  });
  defs.ginger = () => draw((b) => {                        // 一块老姜，分着两个杈
    b.ell(6, 9, 5, 3.6, '#d9a85a').ell(9.6, 5.4, 3, 3.6, '#d9a85a').ell(3, 5, 2.2, 2.6, '#d9a85a').ell(12, 10, 1.8, 1.8, '#d9a85a');
    b.ell(5, 8, 3.4, 1.6, '#f0cc86').ell(9, 4, 1.6, 1.6, '#f0cc86').p(2, 4, '#f0cc86').ell(9.8, 1.8, 1.8, 0.9, '#fff0b8').ell(3, 2.8, 1.4, 0.8, '#fff0b8');
    b.r(4, 10, 4, 1, '#b07f38').r(7, 6, 1, 3, '#b07f38').r(11, 6, 1, 2, '#b07f38').p(2, 7, '#b07f38').p(9, 11, '#b07f38').r(2, 11, 6, 1, '#a06f30');
  });
  defs.scallion = () => draw((b) => {                      // 三根葱，红绳一扎
    for (const [x0, x1, c, l] of [[4, 1, '#3f8a3a', '#6fb55a'], [7, 7, '#4f9a44', '#8fcf6a'], [10, 12, '#3f8a3a', '#6fb55a']]) b.line(x0, 7, x1, 0, c).line(x0 + 1, 7, x1 + 1, 0, l);
    b.line(6, 6, 4, 1, '#5aa84c').line(9, 6, 10, 1, '#5aa84c');
    b.r(4, 7, 7, 5, '#eef6dc').r(4, 7, 7, 1, '#a8d488').r(6, 8, 1, 4, '#cfe0b8').r(8, 8, 1, 4, '#cfe0b8').r(4, 8, 1, 4, '#ffffff').r(3, 8, 9, 1, '#d2453a').r(4, 12, 7, 1, '#d8cfae').p(4, 13, '#c8b98a').p(6, 13, '#c8b98a').p(8, 13, '#c8b98a').p(10, 13, '#c8b98a');
  });
  // 坐车、搭话
  defs.cart = () => draw((b) => {
    b.ell(7.5, 6, 5.6, 5, '#fff0d4').r(2, 6, 12, 3, '#fff0d4').r(5, 1, 1, 8, '#dcc49a').r(9, 1, 1, 8, '#dcc49a').ell(3.4, 6, 1.8, 3, '#7a5236').r(1, 9, 13, 2, '#a8703f').r(1, 9, 13, 1, '#d7a468').r(2, 7, 12, 1, '#d2453a');
    b.ell(4, 11.6, 2.2, 2.2, '#6b4028').ell(11, 11.6, 2.2, 2.2, '#6b4028').p(4, 11, '#ecc48a').p(11, 11, '#ecc48a');
  });
  defs.chat = () => draw((b) => {
    b.r(1, 1, 12, 8, '#ffffff').r(0, 2, 14, 6, '#ffffff').r(3, 9, 3, 1, '#ffffff').r(3, 10, 2, 1, '#ffffff').r(3, 11, 1, 1, '#ffffff').r(1, 8, 12, 1, '#d8e4ee').r(3, 4, 2, 2, '#4f7fb0').r(6, 4, 2, 2, '#4f7fb0').r(9, 4, 2, 2, '#4f7fb0');
  });
  defs.town_sand = () => draw((b) => {                     // 月牙镇
    b.r(0, 0, 14, 14, '#4a5f96').r(0, 6, 14, 8, '#7f86a8').ell(9.4, 3.6, 3, 3, '#fff0b0').ell(11, 2.8, 2.6, 2.6, '#4a5f96').p(2, 2, '#ffffff').p(5, 4, '#ffffff').p(1, 5, '#dfe4f4');
    for (let x = 0; x < 14; x++) { const y = Math.round(11.4 - 3 * Math.sin((x + 1) / 14 * Math.PI)); b.r(x, y, 1, 14 - y, x > 7 ? '#d0954f' : '#f2cc80').p(x, y, '#ffe9b0'); }
  });
  defs.town_snow = () => draw((b) => {                     // 云顶镇
    b.r(0, 0, 14, 14, '#7fb8de').r(0, 8, 14, 6, '#bcdcf0');
    for (let i = 0; i < 10; i++) b.r(6 - Math.round(i * 0.62), 2 + i, Math.round(i * 0.62) + 1, 1, i < 5 ? '#ffffff' : '#8ea2be').r(7, 2 + i, Math.round(i * 0.62) + 1, 1, i < 4 ? '#cfe0f0' : '#6f84a6');
    b.r(0, 11, 14, 3, '#ffffff').r(1, 8, 2, 4, '#3f7a72').r(0, 10, 4, 1, '#3f7a72').r(11, 8, 2, 4, '#3f7a72').r(10, 10, 4, 1, '#3f7a72');
  });
  defs.wood = () => draw((b) => {
    b.r(1, 5, 11, 6, PAL.wood).r(1, 5, 11, 1, C.lit(PAL.wood, 0.3)).r(1, 10, 11, 1, PAL.woodDark);
    b.r(3, 7, 4, 1, PAL.woodDark).r(8, 8, 2, 1, PAL.woodDark);
    b.ell(11.5, 8, 2.2, 3.2, '#e8c48a').ell(11.5, 8, 1.1, 1.8, '#c99a5c').p(11, 8, PAL.woodDark);
  });
  defs.stone = () => draw((b) => {
    b.ell(7, 8.5, 6.2, 4.6, PAL.stone).ell(5, 6, 3.4, 2.6, C.lit(PAL.stone, 0.35)).ell(9.5, 10.5, 3.4, 2, C.dim(PAL.stone, 0.3));
    b.line(8, 5, 9, 8, C.dim(PAL.stone, 0.4)).p(10, 8, C.dim(PAL.stone, 0.4));
  });
  defs.coin = () => draw((b) => {
    b.ell(7, 7, 6.4, 6.4, '#e8a92e').ell(7, 6.6, 5.4, 5.4, '#ffd65a').ell(7, 7.2, 4.2, 4.2, '#f2bb3a');
    b.r(6, 6, 2, 2, '#a86a1c').p(4, 3, '#fff6c8').p(5, 2, '#fff6c8').p(3, 4, '#fff6c8');
  });
  const STAR = ['.....y.....', '....yyy....', '....yyy....', 'yyyyyyyyyyy', '.yyyyyyyyy.', '..yyyyyyy..', '..yyyyyyy..', '.yyyy.yyyy.', '.yy.....yy.', '.y.......y.'];
  defs.star = () => fromMap(STAR, { y: '#ffd03a' });
  defs.starOff = () => fromMap(STAR, { y: '#b9a58a' });

  // ---------- 界面 ----------
  defs.hammer = () => draw((b) => {
    b.line(3, 12, 8, 7, PAL.wood).line(4, 13, 9, 8, PAL.wood).line(4, 12, 8, 8, C.lit(PAL.wood, 0.3));
    b.r(6, 2, 7, 4, PAL.iron).r(6, 2, 7, 1, C.lit(PAL.iron, 0.4)).r(5, 3, 1, 2, PAL.iron).r(12, 5, 1, 2, C.dim(PAL.iron, 0.3));
  });
  defs.people = () => {
    const c = Px.make(N, N);
    c.getContext('2d').drawImage(S.char(S.look(5)).down[0], 0, -3);
    return c;
  };
  defs.basket = () => draw((b) => {
    b.ell(7, 6, 6.2, 2.6, '#8a5a32').ell(7, 6, 5, 1.6, '#5a3a22');
    b.r(1, 6, 12, 5, '#c08a4a').ell(7, 11, 5.6, 2.4, '#c08a4a');
    for (let x = 2; x < 12; x += 2) b.line(x, 7, x, 12, '#9a6a36');
    b.r(1, 8, 12, 1, '#dba865');
    b.ell(8, 3.5, 2.6, 1.6, '#7fa8c8').r(10, 2, 2, 3, '#5a86a8');
  });
  const lantern = (body, cap) => draw((b) => {
    b.r(6, 0, 2, 2, cap).r(4, 2, 6, 1, cap);
    b.ell(7, 7.5, 5.2, 5, body).ell(5.4, 6.5, 1.6, 3.2, C.lit(body, 0.35));
    b.line(7, 3, 7, 12, C.dim(body, 0.25)).line(10, 4, 10, 11, C.dim(body, 0.25));
    b.r(4, 12, 6, 1, cap).r(6, 13, 2, 1, '#f2c84a');
  });
  defs.open = () => lantern('#e2483a', '#f2c84a');
  defs.closed = () => lantern('#8a7f85', '#6b6068');
  defs.gear = () => fromMap([
    '....ii.ii....',
    '..i.iiiii.i..',
    '.iiiiiiiiiii.',
    '..iii...iii..',
    'iiii.....iiii',
    'iii.......iii',
    'iiii.....iiii',
    '..iii...iii..',
    '.iiiiiiiiiii.',
    '..i.iiiii.i..',
    '....ii.ii....',
  ], { i: '#8a8496' });
  defs.moon = () => draw((b) => {
    b.ell(7, 7, 6, 6, '#ffe08a');
    b.g.globalCompositeOperation = 'destination-out';
    b.ell(10, 5, 5, 5, '#000');
    b.g.globalCompositeOperation = 'source-over';
    b.p(11, 3, '#fff6c8').p(12, 9, '#fff6c8').p(10, 11, '#fff6c8');
  });
  defs.sun = () => draw((b) => {
    for (const [x, y] of [[7, 0], [7, 13], [0, 7], [13, 7], [2, 2], [11, 2], [2, 11], [11, 11]]) b.p(x, y, '#ffb43a');
    b.p(6, 0, '#ffb43a').p(6, 13, '#ffb43a').p(0, 6, '#ffb43a').p(13, 6, '#ffb43a');
    b.ell(7, 7, 4.4, 4.4, '#ffc83a').ell(6.4, 6.4, 3, 3, '#ffe27a').p(5, 5, '#fff6c8');
  });
  const cloud = (b, y, col) => b.ell(4.5, y + 3, 3.6, 2.6, col).ell(9, y + 2.4, 4, 3.2, col).r(2, y + 3, 11, 3, col).ell(8, y + 1.4, 2.2, 1.2, '#ffffff');
  defs.breeze = () => draw((b) => {
    b.ell(10, 4, 3.6, 3.6, '#ffc83a').ell(9.5, 3.5, 2.4, 2.4, '#ffe27a');
    cloud(b, 5, '#eef4fa').r(1, 12, 8, 1, '#b9d4e6').r(10, 12, 3, 1, '#b9d4e6');
  });
  defs.rain = () => draw((b) => { cloud(b, 1, '#b7c4d2').r(3, 9, 1, 3, '#5aa4dc').r(6, 10, 1, 3, '#5aa4dc').r(9, 9, 1, 3, '#5aa4dc').r(12, 10, 1, 2, '#5aa4dc'); });
  defs.snow = () => draw((b) => { cloud(b, 1, '#dce6f0').r(3, 9, 2, 2, '#ffffff').r(7, 11, 2, 2, '#ffffff').r(10, 9, 2, 2, '#ffffff'); });
  /** 这会儿天上是什么：夜里看月亮，下雨下雪照样画。 */
  I.sky = (s) => ({ 小雨: 'rain', 飘雪: 'snow' }[G.Year.sky(s)] || (s.clock >= 18.5 ? 'moon' : s.daily.weather === '和风' ? 'breeze' : 'sun'));
  defs.lantern = () => fit(G.Extras.lamp());
  defs.lotus = () => fit(G.Extras.float(0));
  defs.letter = () => draw((b) => {
    b.r(0, 3, 14, 9, '#fffaf0').r(0, 11, 14, 1, '#d6c49a').line(0, 3, 6, 8, '#d6c49a').line(13, 3, 7, 8, '#d6c49a').ell(7, 8, 2, 2, '#d8404a').p(6, 7, '#ff8a8a');
  });
  defs.dress = () => draw((b) => {
    b.r(4, 1, 6, 5, '#fbe3d6').r(1, 1, 3, 4, '#fbe3d6').r(10, 1, 3, 4, '#fbe3d6').r(1, 4, 3, 1, '#e8b9a8').r(10, 4, 3, 1, '#e8b9a8').line(5, 1, 7, 4, '#e2483a').line(8, 1, 7, 4, '#e2483a');
    b.r(3, 6, 8, 1, '#e2483a').r(3, 7, 8, 3, '#4f9d93').r(2, 10, 10, 3, '#4f9d93').r(5, 7, 1, 6, '#3f837a').r(8, 7, 1, 6, '#3f837a');
  });
  defs.bed = () => draw((b) => {
    b.r(0, 3, 2, 10, PAL.wood).r(12, 6, 2, 7, PAL.wood).r(2, 8, 10, 3, '#d7a468');
    b.r(2, 5, 4, 3, '#fff8e8').r(6, 6, 6, 3, '#5a86c8').r(6, 6, 6, 1, '#8fb0e0').r(2, 11, 10, 1, PAL.woodDark);
  });
  // 东西从哪来：鱼笼、水车、起网机、斧头、伐木风车、采石吊架
  defs.trap = () => draw((b) => {
    b.ell(7, 8, 6.2, 5, '#c99a5c').ell(7, 7, 5.4, 4, '#dcb478');
    for (let x = 2; x < 13; x += 2) b.line(x, 4, x, 12, '#a8763e');
    b.ell(7, 8.5, 2.6, 2.8, '#3a2a34').r(3, 3, 8, 1, '#a8763e').r(6, 1, 2, 2, '#8a5a32');
  });
  defs.wheel = () => draw((b) => {
    b.ell(7, 7, 6.6, 6.6, PAL.woodDark).ell(7, 7, 5.4, 5.4, PAL.wood).ell(7, 7, 4, 4, '#8fd6e0');
    b.line(1, 7, 12, 7, PAL.woodDark).line(7, 1, 7, 12, PAL.woodDark).line(3, 3, 11, 11, PAL.woodDark).line(11, 3, 3, 11, PAL.woodDark);
    b.ell(7, 7, 1.4, 1.4, '#ecc48a').r(0, 12, 14, 2, '#5fb7c8').r(2, 12, 4, 1, '#d8f4f4').r(9, 12, 3, 1, '#d8f4f4');
  });
  defs.net = () => draw((b) => {
    b.line(1, 13, 8, 1, PAL.wood).line(2, 13, 9, 1, PAL.woodDark).line(8, 1, 13, 6, '#8a7a6a');
    for (let y = 6; y < 13; y++) { const w = y > 10 ? 13 - y : 4; for (let x = 9 - w; x <= 9 + w; x++) if ((x + y) % 2) b.p(x, y, '#eef0f4'); }
    b.r(5, 5, 9, 1, '#d7a468').p(9, 9, '#5fa8d8').p(10, 9, '#5fa8d8').p(10, 10, '#5fa8d8');
  });
  defs.axe = () => draw((b) => {
    b.line(2, 13, 9, 3, PAL.wood).line(3, 13, 10, 3, PAL.woodDark);
    b.r(5, 1, 6, 5, PAL.iron).r(3, 2, 2, 5, C.lit(PAL.iron, 0.45)).r(5, 1, 6, 1, C.lit(PAL.iron, 0.35)).p(3, 1, PAL.iron).p(4, 7, C.lit(PAL.iron, 0.3));
  });
  defs.lumber = () => draw((b) => {
    b.r(5, 6, 4, 8, PAL.wood).r(5, 6, 1, 8, C.lit(PAL.wood, 0.3)).r(8, 6, 1, 8, PAL.woodDark).r(6, 10, 2, 4, '#3a2a34');
    b.line(7, 5, 1, 1, '#fff4dc').line(7, 6, 2, 1, '#e8d4a8').line(7, 5, 13, 1, '#fff4dc').line(7, 6, 12, 1, '#e8d4a8').line(7, 5, 1, 9, '#fff4dc').line(7, 5, 13, 9, '#fff4dc');
    b.ell(7, 5, 1.3, 1.3, '#c8542a');
  });
  defs.quarry = () => draw((b) => {
    b.r(1, 1, 2, 13, PAL.wood).r(1, 1, 1, 13, C.lit(PAL.wood, 0.3)).r(1, 1, 11, 2, PAL.wood).r(1, 2, 11, 1, PAL.woodDark).line(3, 6, 6, 3, PAL.woodDark);
    b.line(10, 3, 10, 6, '#5a4a52').ell(10, 9.5, 3.6, 3, PAL.stone).ell(9, 8.5, 1.8, 1.2, C.lit(PAL.stone, 0.4)).r(0, 13, 6, 1, PAL.woodDark);
  });
  defs.spear = () => draw((b) => {
    b.line(1, 12, 9, 4, '#d7a468').line(2, 13, 10, 5, '#b98952');
    b.line(9, 4, 12, 1, '#eef0f4').line(10, 5, 12, 1, '#d8dce4').p(12, 0, '#eef0f4').p(13, 1, '#eef0f4').p(8, 2, '#d8dce4').p(11, 5, '#d8dce4');
  });
  defs.hand = () => draw((b) => {
    b.r(4, 5, 7, 7, PAL.skin[1]).r(4, 1, 2, 5, PAL.skin[1]).r(6, 0, 2, 6, PAL.skin[1]).r(8, 1, 2, 5, PAL.skin[1]).r(10, 3, 2, 5, PAL.skin[1]);
    b.r(1, 6, 3, 2, PAL.skin[1]).r(2, 8, 2, 2, PAL.skin[1]).r(5, 12, 5, 1, PAL.skin[2]).r(4, 5, 7, 1, PAL.skin[0]);
  });
  defs.lock = () => draw((b) => {
    b.r(4, 1, 6, 1, '#8a8496').r(3, 2, 2, 5, '#8a8496').r(9, 2, 2, 5, '#8a8496');
    b.r(1, 6, 12, 7, '#e8b23a').r(1, 6, 12, 1, '#ffd65a').r(1, 12, 12, 1, '#b8791f').r(6, 8, 2, 3, '#7a4c2c');
  });
  defs.scroll = () => draw((b) => {
    b.r(2, 2, 10, 10, '#f7e9c4').r(1, 1, 12, 2, '#e0c890').r(1, 11, 12, 2, '#e0c890');
    b.r(4, 5, 6, 1, '#b08a5a').r(4, 7, 6, 1, '#b08a5a').r(4, 9, 4, 1, '#b08a5a');
  });
  defs.sound = () => draw((b) => {
    b.r(1, 5, 3, 4, '#8a8496').line(4, 5, 7, 2, '#8a8496').line(4, 9, 7, 12, '#8a8496').r(4, 5, 3, 5, '#8a8496').r(6, 3, 2, 9, '#8a8496');
    b.line(10, 5, 10, 9, '#8a8496').line(12, 3, 12, 11, '#8a8496');
  });
  defs.mute = () => draw((b) => {
    b.r(1, 5, 3, 4, '#8a8496').r(4, 5, 3, 5, '#8a8496').r(6, 3, 2, 9, '#8a8496').line(4, 5, 7, 2, '#8a8496').line(4, 9, 7, 12, '#8a8496');
    b.line(10, 5, 13, 9, '#c8553d').line(13, 5, 10, 9, '#c8553d');
  });

  // ---------- 锦囊、签、玩法 ----------
  defs.tray = () => draw((b) => {
    b.ell(7, 10.5, 7, 2.6, '#9a6a36').ell(7, 9.8, 6.4, 1.9, '#e0b67c');
    b.ell(3.8, 7.6, 3, 1.7, '#fff8e8').ell(3.8, 6.8, 2, 1.1, '#e8873a').ell(10.2, 7.6, 3, 1.7, '#fff8e8').ell(10.2, 6.8, 2, 1.1, '#6fbf55');
    b.p(3, 3, '#fff8e8').p(4, 2, '#fff8e8').p(9, 3, '#fff8e8').p(10, 2, '#fff8e8');
  });
  defs.boots = () => draw((b) => {
    b.r(5, 1, 5, 8, '#b5652f').r(5, 1, 2, 8, '#d08a4a').r(5, 8, 8, 4, '#b5652f').r(9, 8, 4, 1, '#d08a4a').r(5, 12, 9, 1, '#5b3826');
    b.r(4, 1, 7, 2, '#f2d45c');
    b.r(0, 4, 3, 1, '#fff8e8').r(1, 7, 2, 1, '#fff8e8').r(0, 10, 3, 1, '#fff8e8');
  });
  defs.pan = () => draw((b) => {
    b.r(9, 5, 5, 2, '#7a4c2c').r(9, 5, 5, 1, '#a8703f');
    b.ell(5.5, 7, 5.6, 3.4, '#4a4654').ell(5.5, 6.3, 4.6, 2.3, '#2f2a36').ell(5.5, 6.2, 2.8, 1.3, '#f0a848').p(4, 6, '#fff2a0');
    b.r(3, 11, 1, 2, '#ff8a2e').r(6, 11, 1, 3, '#ffc44d').r(8, 11, 1, 2, '#ff8a2e');
  });
  defs.flame = () => draw((b) => {
    const F = PAL.fire;
    b.ell(7, 9, 5, 4.6, F[3]).r(6, 1, 2, 5, F[3]).r(5, 3, 4, 4, F[3]).p(3, 5, F[3]).p(11, 4, F[3]);
    b.ell(7, 9.6, 3.6, 3.6, F[2]).r(6, 4, 2, 4, F[2]).ell(7, 10.6, 2.2, 2.4, F[1]).p(7, 11, F[0]).p(6, 11, F[0]);
  });
  defs.tea = () => draw((b) => {
    b.ell(6.5, 7, 5, 2, '#fff8e8').r(2, 7, 9, 3, '#8fc0b0').ell(6.5, 10, 4.5, 2.6, '#8fc0b0').ell(6.5, 7, 4, 1.4, '#b06a3a');
    b.r(11, 7, 2, 1, '#8fc0b0').r(12, 8, 1, 2, '#8fc0b0').r(10, 10, 2, 1, '#8fc0b0').r(3, 8, 1, 2, '#c8e8dc');
    b.p(5, 3, '#fff8e8').p(6, 2, '#fff8e8').p(8, 3, '#fff8e8').p(7, 1, '#fff8e8').r(3, 13, 7, 1, '#d7a468');
  });
  defs.kettle = () => draw((b) => {                       // 铜壶，热水
    b.ell(6, 9.6, 5, 3.6, '#c8783a').ell(4.6, 8.4, 2, 1.9, '#eab070').r(3, 6, 6, 1, '#8a4a24').r(5, 5, 2, 1, '#8a4a24').r(2, 12, 8, 1, '#8a4a24');
    b.r(10, 8, 2, 2, '#c8783a').r(11, 6, 2, 2, '#c8783a').r(1, 3, 1, 4, '#6b3a20').r(2, 2, 7, 1, '#6b3a20').r(9, 3, 1, 3, '#6b3a20');
    b.p(12, 4, '#fff8e8').p(13, 3, '#fff8e8').p(12, 1, '#fff8e8').p(11, 2, '#fff8e8');
  });
  defs.key = () => draw((b) => {                          // 房门钥匙，拴着木牌
    b.r(1, 1, 5, 1, '#f2c84a').r(1, 5, 5, 1, '#d8a02e').r(0, 2, 1, 3, '#f2c84a').r(6, 2, 1, 3, '#d8a02e').r(6, 3, 7, 2, '#f2c84a').r(9, 5, 1, 2, '#d8a02e').r(11, 5, 2, 3, '#d8a02e');
    b.r(2, 6, 1, 2, '#8a5a32').r(0, 8, 6, 5, '#c98a4a').r(0, 8, 6, 1, '#ecc48a').r(2, 10, 2, 1, '#6b3a20');
  });
  const steps = (b) => { for (let i = 0; i < 4; i++) b.r(1 + i * 3, 10 - i * 3, 12 - i * 3, 3, ['#8a5a32', '#a8703f', '#c9935a', '#dcae72'][i]).r(1 + i * 3, 10 - i * 3, 3, 1, '#fff3d6'); };
  defs.up = () => draw((b) => { steps(b); b.r(3, 1, 1, 5, '#6fbf55').r(2, 2, 3, 1, '#6fbf55').r(1, 3, 1, 1, '#6fbf55').r(5, 3, 1, 1, '#6fbf55'); });
  defs.down = () => draw((b) => { steps(b); b.r(3, 1, 1, 5, '#ffb04a').r(2, 4, 3, 1, '#ffb04a').r(1, 3, 1, 1, '#ffb04a').r(5, 3, 1, 1, '#ffb04a'); });
  defs.oil = () => draw((b) => {
    b.r(4, 0, 4, 2, '#7a4c2c').r(4, 2, 4, 2, '#c9a35a').ell(6, 9, 5, 4.6, '#c08a3a').ell(4.6, 7.6, 1.8, 2.6, '#e8c06a');
    b.r(4, 8, 5, 4, '#c8553d').p(6, 9, '#ffd65a').r(5, 10, 3, 1, '#ffd65a');
    b.r(12, 5, 1, 1, '#ffd65a').r(11, 6, 3, 2, '#ffd65a').p(12, 8, '#e8a92e');
  });
  defs.bag = () => draw((b) => {
    b.ell(7, 9, 5.8, 4.8, '#c88a4a').ell(5.2, 7.6, 2.4, 2.4, '#e0ac6a').r(4, 2, 6, 3, '#c88a4a').r(4, 1, 2, 2, '#e0ac6a').r(8, 1, 2, 2, '#e0ac6a');
    b.r(4, 4, 6, 1, '#c8553d').p(10, 5, '#c8553d').p(11, 6, '#c8553d').r(6, 8, 3, 3, '#9a6a36').p(7, 9, '#ffd65a');
  });
  defs.heart = () => fromMap([
    '..rrr...rrr..',
    '.rwwrr.rrrrr.',
    'rwwrrrrrrrrrr',
    'rwrrrrrrrrrrr',
    'rrrrrrrrrrrdr',
    '.rrrrrrrrrdr.',
    '..rrrrrrrdr..',
    '...rrrrrdr...',
    '....rrrdr....',
    '.....rdr.....',
    '......r......',
  ], { r: '#e8506a', w: '#ffc0cc', d: '#b8344e' });
  defs.wave = () => fromMap([
    '.....fff......',
    '...ffwwwff....',
    '..fwwbbbwwf...',
    '.fwwbb.bbwf...',
    '.wwbb...bbf...',
    'wwbbb....f....',
    'wbbbb.........',
    'wbbbbb.......f',
    'bbbbbbb....ffw',
    'bbbbbbbbbffwwb',
    'dbbbbbbbbwwbbd',
    'dddddddddddddd',
  ], { f: '#ffffff', w: '#a8e8ea', b: '#4f9ed0', d: '#2f74aa' });
  defs.pouch = () => draw((b) => {
    b.ell(7, 9, 5.6, 4.6, '#d8404a').ell(5.2, 7.8, 2.2, 2.4, '#f0707a').r(4, 1, 6, 3, '#d8404a').p(3, 1, '#d8404a').p(10, 1, '#d8404a').p(5, 1, '#f0707a');
    b.r(4, 4, 6, 1, '#ffd65a').p(10, 5, '#ffd65a').p(11, 6, '#ffd65a').p(11, 7, '#ffd65a').p(3, 5, '#ffd65a');
    b.ell(7, 9.5, 2.2, 2.2, '#ffd65a').r(6, 9, 2, 1, '#d8404a');
  });
  // 大集：彩头、套圈的圈、捞金鱼的网、脸谱、大木轮、螃蟹旗、赛道的格子旗
  defs.token = () => draw((b) => { b.ell(7, 7, 6, 6, '#d8432f').ell(6.4, 6.2, 4.4, 4.2, '#f0705a').ell(7, 7, 4, 4, '#d8432f').r(6, 2, 2, 2, '#ffd24a').r(6, 10, 2, 2, '#ffd24a').r(2, 6, 2, 2, '#ffd24a').r(10, 6, 2, 2, '#ffd24a').r(5, 5, 4, 4, '#ffe27a').r(6, 6, 2, 2, '#d8432f'); });
  defs.ring = () => draw((b) => { b.ell(7, 8, 6.6, 4.8, '#f0a43c').ell(7, 7, 6.6, 4.4, '#ffd98a').ell(7, 7.6, 4, 2.4, '#8a5a30').clear(4, 7, 6, 2); for (const x of [1, 11]) b.r(x, 6, 2, 3, '#e2483a'); });
  defs.goldfish = () => draw((b) => { b.ell(8.4, 7, 4.6, 3.6, '#f2603a').ell(8, 5.6, 2.8, 1.4, '#ff9a6a').ell(2.4, 4.6, 2.2, 1.8, '#ff9a6a').ell(2.4, 9.4, 2.2, 1.8, '#ff9a6a').r(6, 1, 4, 3, '#ff9a6a').r(11, 6, 1, 2, '#fff').p(12, 6, PAL.line).p(12, 7, PAL.line); });
  defs.mask = () => draw((b) => { b.ell(7, 7, 6, 6.6, '#fff3dc').ell(7, 3.4, 5, 3, '#e2483a').r(6, 1, 2, 7, '#e2483a').ell(4, 6.4, 1.8, 1.4, PAL.line).ell(10, 6.4, 1.8, 1.4, PAL.line).p(4, 6, '#ffffff').p(9, 6, '#ffffff').ell(3, 9.6, 1.4, 1, '#ff9ab0').ell(11, 9.6, 1.4, 1, '#ff9ab0').r(5, 10, 4, 1, '#c8322a').p(4, 9, '#c8322a').p(9, 9, '#c8322a'); });
  defs.skywheel = () => draw((b) => { b.line(7, 7, 3, 13, '#7a4c2c').line(7, 7, 11, 13, '#7a4c2c').ell(7, 6, 5.6, 5.6, '#a8703f').ell(7, 6, 4.4, 4.4, '#bfe3ea').line(7, 2, 7, 10, '#a8703f').line(3, 6, 11, 6, '#a8703f').r(6, 0, 3, 2, '#e2634a').r(6, 11, 3, 2, '#5a86c8').r(0, 5, 2, 3, '#f2c84a').r(12, 5, 2, 3, '#6fb55a').r(6, 5, 2, 2, '#ffd24a'); });
  // 运输线：竹水道架在木桩上，漂着一筐鱼
  defs.line = () => draw((b) => { b.r(1, 9, 2, 5, '#7a4c2c').r(11, 12, 2, 2, '#7a4c2c'); for (let i = 0; i < 14; i++) { const y = 5 + (i >> 2); b.r(i, y, 1, 2, i % 5 === 1 ? '#d8fbff' : '#5fbfd0').r(i, y + 2, 1, 2, '#a8703f').p(i, y + 3, '#7a4c2c'); } b.r(4, 2, 7, 5, '#c89a62').r(4, 2, 7, 1, '#ecc48a').r(4, 4, 7, 1, '#a8703f').r(4, 6, 7, 1, '#a8703f').r(5, 0, 2, 2, '#7fc04f').r(7, 1, 3, 1, '#ff8a5a').r(9, 0, 1, 2, '#ff8a5a'); });
  defs.market = () => draw((b) => { for (let i = 0; i < 7; i++) b.r(i * 2, 1, 2, 5, i % 2 ? '#fff3dc' : '#e2483a').r(i * 2, 6, 2, i % 2 ? 1 : 2, i % 2 ? '#fff3dc' : '#e2483a'); b.r(1, 7, 1, 6, '#7a4c2c').r(12, 7, 1, 6, '#7a4c2c').r(2, 8, 10, 5, '#a8703f').r(2, 8, 10, 1, '#ecc48a').ell(5, 7.4, 1.6, 1.4, '#7fc04f').ell(9, 7.4, 1.6, 1.4, '#ffb84a'); });
  defs.camel = () => draw((b) => { b.ell(8, 8, 5, 3, '#d29a5a').ell(6, 5, 2, 2.6, '#d29a5a').ell(10, 5, 2, 2.6, '#d29a5a').r(7, 5, 2, 5, '#d2453a').r(4, 10, 1, 4, '#a8703c').r(6, 10, 1, 3, '#a8703c').r(10, 10, 1, 4, '#a8703c').r(12, 10, 1, 3, '#a8703c').line(3, 8, 2, 4, '#d29a5a').ell(2, 3, 2.2, 1.6, '#efc084').p(1, 3, PAL.line); });
  defs.sled = () => draw((b) => { b.line(1, 12, 12, 12, '#7a4c2c').p(13, 11, '#7a4c2c').p(13, 10, '#7a4c2c').r(3, 9, 1, 3, '#7a4c2c').r(9, 9, 1, 3, '#7a4c2c').r(1, 6, 11, 3, '#c8483a').r(1, 6, 11, 1, '#e88a6a').r(1, 2, 2, 5, '#c8483a').r(5, 2, 5, 4, '#efe2c4').r(5, 2, 5, 1, '#fffaf0').r(7, 2, 1, 4, '#5a86c8'); });
  defs.lots = () => draw((b) => {
    b.r(3, 1, 2, 7, '#f0d8a8').r(6, 0, 2, 8, '#f7e9c4').r(9, 2, 2, 6, '#f0d8a8').r(3, 1, 2, 2, '#c8553d').r(6, 0, 2, 2, '#c8553d').r(9, 2, 2, 2, '#c8553d');
    b.r(2, 6, 10, 7, '#b5652f').r(2, 6, 10, 1, '#d08a4a').r(2, 12, 10, 1, '#7a4c2c').r(3, 8, 8, 2, '#ffd65a').r(2, 6, 1, 7, '#d08a4a');
  });
  defs.gift = () => draw((b) => {
    b.r(1, 5, 12, 8, '#e8b23a').r(1, 5, 12, 1, '#ffd65a').r(0, 3, 14, 3, '#f2c84a').r(6, 3, 2, 10, '#d8404a').r(1, 8, 12, 1, '#d8404a');
    b.ell(4.6, 1.8, 2.2, 1.4, '#d8404a').ell(9.4, 1.8, 2.2, 1.4, '#d8404a').r(6, 1, 2, 2, '#f0707a');
  });
  defs.pot = () => draw((b) => {
    b.r(1, 6, 12, 5, '#8a5a3c').ell(7, 11, 5.6, 2.4, '#8a5a3c').ell(7, 6, 6.4, 2.2, '#b07a50').ell(7, 6.1, 5.2, 1.5, '#ffd9a0');
    b.r(0, 7, 1, 2, '#6b4430').r(13, 7, 1, 2, '#6b4430').p(5, 6, '#6fbf55').p(8, 6, '#e2634a').p(10, 5, '#f29aa6');
    b.p(4, 2, '#fff8e8').p(5, 1, '#fff8e8').p(8, 2, '#fff8e8').p(9, 0, '#fff8e8').p(9, 1, '#fff8e8');
  });
  defs.boat = () => draw((b) => {
    b.ell(7, 6.4, 4.4, 4, '#453f4e').ell(6, 5.4, 2.4, 2.4, '#6a6274').r(4, 3, 1, 5, '#8d8494').r(9, 3, 1, 5, '#8d8494');
    b.r(0, 7, 14, 2, PAL.wood).r(1, 9, 12, 2, PAL.woodDark).r(0, 7, 14, 1, '#d7a468').r(0, 5, 2, 2, PAL.wood).r(12, 5, 2, 2, PAL.wood);
    b.r(0, 12, 5, 1, '#4f9ed0').r(6, 11, 4, 1, '#4f9ed0').r(9, 12, 5, 1, '#4f9ed0');
  });
  defs.plan = () => draw((b) => {
    b.r(1, 2, 12, 11, '#fff8e8').r(1, 2, 12, 4, '#d8604a').r(1, 2, 12, 1, '#f08a6a').r(3, 0, 2, 4, PAL.iron).r(9, 0, 2, 4, PAL.iron).r(1, 12, 12, 1, '#d6c8ac');
    for (const [x, y] of [[3, 7], [6, 7], [9, 7], [3, 10], [9, 10]]) b.r(x, y, 2, 2, '#c9b999');
    b.r(6, 10, 2, 2, '#e2483a');
  });
  /** 鱼宴的匾：0 还没得，1 铜 2 银 3 金。 */
  const plaque = (col) => draw((b) => {
    b.r(4, 0, 1, 3, '#c8553d').r(9, 0, 1, 3, '#c8553d');
    b.r(0, 2, 14, 10, col).r(0, 2, 14, 1, C.lit(col, 0.5)).r(0, 11, 14, 1, C.dim(col, 0.35)).r(2, 4, 10, 6, C.dim(col, 0.55));
    b.ell(6.4, 7, 2.8, 1.7, C.lit(col, 0.4)).r(9, 5, 2, 1, C.lit(col, 0.4)).r(9, 8, 2, 1, C.lit(col, 0.4)).p(9, 6, C.lit(col, 0.4)).p(9, 7, C.lit(col, 0.4)).p(5, 6, PAL.line);
  });
  defs.plaque1 = () => plaque('#d08a56');
  defs.plaque2 = () => plaque('#c3c9d6');
  defs.plaque3 = () => plaque('#f2c03a');
  defs.plaque0 = () => draw((b) => {
    const c = '#b9a58a';
    b.r(0, 2, 14, 10, '#e0cfa4');
    for (let x = 0; x < 14; x += 3) b.r(x, 2, 2, 1, c).r(x, 11, 2, 1, c);
    for (let y = 2; y < 12; y += 3) b.r(0, y, 1, 2, c).r(13, y, 1, 2, c);
  });
  defs.book = () => draw((b) => {
    b.r(1, 1, 11, 12, '#4f8fb8').r(1, 1, 2, 12, '#2f6690').r(3, 11, 9, 2, '#f7e9c4').r(3, 12, 9, 1, '#d6c8ac');
    b.ell(8, 6, 2.6, 1.6, '#fff8e8').r(4, 5, 2, 2, '#fff8e8').p(9, 5, PAL.line);
  });
  defs.cat = () => fromMap([
    '.o.........o.',
    '.oo.......oo.',
    '.opo.....opo.',
    '.ooodododooo.',
    'ooooododooooo',
    'ooeeoooooeeoo',
    'ooeeoooooeeoo',
    'ooooownwooooo',
    'oowwwnnnwwwoo',
    '.owwwwnwwwwo.',
    '..owwwwwwwo..',
    '...ooooooo...',
  ], { o: '#f0a040', d: '#c87428', p: '#f8c0a8', w: '#fff8e8', e: PAL.line, n: '#e8707a' });
  defs.clock = () => draw((b) => {
    b.ell(7, 7, 6.4, 6.4, '#c8553d').ell(7, 7, 5, 5, '#fff8e8').r(6, 3, 2, 5, PAL.line).r(6, 7, 5, 1, PAL.line).p(5, 3, '#ffffff');
  });
  defs.ask = () => draw((b) => {
    const c = '#b9a58a';
    b.r(4, 1, 6, 2, c).r(2, 2, 3, 3, c).r(9, 2, 3, 4, c).r(8, 5, 3, 2, c).r(6, 6, 3, 3, c).r(6, 11, 3, 2, c).r(4, 1, 5, 1, '#d6c8ac');
  });
  defs.alarm = () => draw((b) => { b.r(5, 0, 4, 9, '#e2483a').r(5, 0, 1, 9, '#ff8a70').r(6, 8, 2, 1, '#a8302a').r(5, 11, 4, 3, '#e2483a').r(5, 11, 1, 3, '#ff8a70'); });
  // 过节用的
  defs.kite = () => draw((b) => {
    b.line(7, 1, 0, 5, '#3a4a6a').line(7, 2, 0, 6, '#4f9ad0').line(7, 3, 1, 7, '#4f9ad0').line(7, 1, 13, 5, '#3a4a6a').line(7, 2, 13, 6, '#4f9ad0').line(7, 3, 12, 7, '#4f9ad0');
    b.r(6, 0, 3, 8, '#e2483a').p(6, 1, PAL.line).p(8, 1, PAL.line).p(7, 2, '#ffd65a').r(6, 5, 3, 1, '#ffd65a').line(6, 8, 3, 13, '#e2483a').line(8, 8, 11, 13, '#e2483a').line(6, 9, 4, 13, '#ffd65a').line(8, 9, 10, 13, '#ffd65a');
  });
  defs.rocket = () => draw((b) => {
    b.line(4, 13, 7, 6, PAL.wood).line(5, 6, 8, 0, '#e2483a').line(6, 6, 9, 0, '#e2483a').line(7, 7, 10, 1, '#e2483a').line(8, 7, 11, 1, '#c8342a').r(8, 0, 4, 1, '#ffd65a').p(6, 4, '#ffd65a').p(7, 5, '#ffd65a').p(8, 5, '#ffd65a');
    b.p(1, 3, '#ffe27a').p(2, 1, '#ff9a3c').p(3, 4, '#ffe27a').p(12, 6, '#ffe27a').p(13, 9, '#ff9a3c').p(11, 10, '#ffe27a').p(1, 8, '#ff9a3c').p(3, 13, '#ffe27a');
  });
  defs.redbag = () => draw((b) => {
    b.r(2, 0, 10, 14, '#e2483a').r(2, 0, 10, 1, '#ff8a6a').r(11, 1, 1, 13, '#a82a20').line(2, 1, 6, 5, '#a82a20').line(11, 1, 7, 5, '#a82a20').ell(7, 7, 3, 3, '#ffd65a').r(6, 6, 2, 2, '#c8902a').r(4, 12, 6, 1, '#ffd65a');
  });
  defs.drum = () => draw((b) => {
    b.ell(7, 10, 6.4, 3.4, '#a82a20').r(1, 5, 12, 5, '#d8403a').r(1, 5, 2, 5, '#ff8a6a').ell(7, 5, 6.4, 3, '#c8902a').ell(7, 4.6, 5.4, 2.2, '#fff2d8').p(3, 8, '#ffd65a').p(6, 9, '#ffd65a').p(9, 9, '#ffd65a').p(12, 8, '#ffd65a');
    b.line(8, 4, 13, 0, PAL.wood).p(8, 4, '#e2483a').line(5, 4, 1, 0, PAL.wood).p(5, 4, '#e2483a');
  });
  /** 灯笼按钮用的大灯笼：灭的垫底，亮的从下往上露出来。 */
  const bigLamp = (body, cap, tassel, lit) => {
    const b = Px.brush(24, 32);
    b.r(11, 0, 2, 3, cap).r(7, 3, 10, 2, cap).r(8, 2, 8, 1, C.lit(cap, 0.3));
    b.ell(12, 14, 11, 9.4, body).ell(8, 12, 3.4, 6, C.lit(body, 0.3));
    for (const x of [5, 9, 14, 18]) b.line(x, 7 + Math.abs(12 - x) / 3, x, 21 - Math.abs(12 - x) / 3, C.dim(body, 0.22));
    if (lit) b.ell(12, 15, 4, 5, '#ffc44d').ell(12, 16, 2.4, 3.4, '#fff2a0').r(11, 9, 2, 3, '#ffc44d');
    b.r(7, 23, 10, 2, cap).r(8, 25, 8, 1, C.dim(cap, 0.3)).r(11, 26, 2, 5, tassel).p(10, 30, tassel).p(13, 30, tassel);
    return out(b);
  };
  defs.lampOff = () => bigLamp('#8f8290', '#7a6e70', '#8a7f85', false);
  defs.lampOn = () => bigLamp('#e8503a', '#f2c84a', '#f2c84a', true);

  // ---------- 支线：竹牌、长凳、罐子（骆驼用赛骆驼那张） ----------
  defs.plate3 = () => draw((b) => {
    b.r(6, 0, 1, 2, '#c8353f').r(7, 0, 1, 1, '#e8606a').r(2, 2, 10, 12, '#d9b36a').r(2, 2, 10, 1, '#f8e0a0').r(2, 2, 1, 12, '#f0d088').r(11, 3, 1, 11, '#a8813f').r(2, 13, 10, 1, '#a8813f').r(6, 3, 2, 1, '#7a5228');
    b.r(4, 5, 6, 1, '#6a3224').r(5, 8, 4, 1, '#6a3224').r(3, 11, 8, 1, '#6a3224');
  });
  defs.bench = () => draw((b) => {
    b.r(0, 7, 14, 2, '#d7a468').r(0, 7, 14, 1, '#ecc48a').r(0, 9, 14, 1, '#7a4c2c').r(2, 10, 2, 4, '#a8703f').r(10, 10, 2, 4, '#a8703f');
    b.r(3, 3, 8, 4, '#5f86c0').r(3, 3, 8, 1, '#a8c4e8').r(3, 5, 8, 1, '#eaf0f8').p(5, 4, '#ffd9e0').p(9, 6, '#ffd9e0');
  });
  defs.jar = () => draw((b) => {
    b.r(4, 0, 6, 2, '#e8dcc0').r(3, 2, 8, 1, '#c8353f').ell(7, 8.4, 6, 5.4, '#7fa8b8').ell(5.2, 6.8, 2.6, 2.6, '#a8d0dc').r(3, 13, 8, 1, '#56808f');
    b.r(2, 8, 10, 1, '#dff0f4').r(4, 9, 2, 1, '#dff0f4').r(8, 9, 2, 1, '#dff0f4').r(3, 11, 8, 1, '#5f8c9c');
  });

  // ---------- 菜 ----------
  function plate(b, col) {
    b.ell(7, 9.5, 7, 4, col || '#fff8e8').ell(7, 9, 5.4, 2.8, '#efe4cc').r(2, 12, 10, 1, '#d6c8ac');
  }
  function bowl(b, col, soup) {
    b.ell(7, 9.5, 6.6, 4.2, col).r(1, 6, 12, 3, col).ell(7, 6.5, 6, 2.4, C.lit(col, 0.35)).ell(7, 6.6, 5, 1.7, soup);
    b.r(4, 13, 6, 1, C.dim(col, 0.3));
  }
  function steam(b) { b.p(5, 1, '#fff8e8').p(6, 0, '#fff8e8').p(9, 2, '#fff8e8').p(10, 1, '#fff8e8'); }
  function fishOn(b, body, dark, y) {
    const cy = y == null ? 8 : y;
    b.ell(7.5, cy, 4.6, 2.3, body).line(1, cy - 2, 3, cy, body).line(1, cy + 2, 3, cy, body).r(1, cy - 1, 2, 2, body);
    b.p(10, cy - 1, PAL.line);
    if (dark) { b.line(5, cy - 1, 6, cy + 1, dark).line(7, cy - 1, 8, cy + 1, dark); }
  }
  /** 圆滚滚的一只，带一圈深边，挤在一起也分得清。 */
  function ball(b, x, y, r, edge, body, light) { b.ell(x, y, r, r * 0.94, edge).ell(x, y, r - 0.8, r * 0.94 - 0.8, body).ell(x - 0.7, y - 0.9, r * 0.38, r * 0.3, light); }
  I.kit = { plate, bowl, steam, ball };
  const DISH = {
    grilled_fish: (b) => { plate(b); fishOn(b, '#c88a4a', '#7a4c2c'); b.p(12, 10, '#6fbf55').p(11, 11, '#6fbf55'); },
    salt_shrimp: (b) => {
      plate(b);
      for (const [x, y] of [[4, 8], [8, 7], [10, 10]]) { b.ell(x, y, 2, 1.6, '#f08a5a').p(x - 2, y + 1, '#f4a87a').p(x + 1, y - 1, '#d8603a'); }
      b.p(6, 10, '#ffffff').p(3, 10, '#ffffff').p(12, 8, '#ffffff');
    },
    big_soup: (b) => {
      b.line(10, 4, 13, 0, '#d7a468').line(9, 4, 12, 0, '#8a5a32');                        // 汤勺
      b.r(1, 6, 12, 6, '#4f7f9c').ell(7, 12, 6, 1.6, '#4f7f9c').r(1, 7, 1, 5, '#7fb0c8');
      b.ell(7, 6, 6.8, 2.6, '#8fbdd2').ell(7, 6.2, 5.6, 1.9, '#fff0c8');
      b.r(0, 8, 1, 2, '#33586e').r(13, 8, 1, 2, '#33586e');
      b.ell(4.8, 6, 1.9, 0.9, '#a9b888').p(3, 6, '#7f8c62').ell(9, 6.4, 1.5, 0.9, '#f49a7a').p(10, 6, '#d8603a').p(7, 5, '#6fbf55').p(7, 7, '#6fbf55');
      b.p(3, 1, '#fff8e8').p(4, 0, '#fff8e8').p(6, 2, '#fff8e8').p(7, 1, '#fff8e8');
    },
    clam_soup: (b) => {
      bowl(b, '#5a86c8', '#f2e8c8');
      b.ell(5, 6.4, 1.6, 1.1, '#f6ead6').ell(9, 6.6, 1.6, 1.1, '#f6ead6').p(5, 6, '#d6aec4').p(9, 6, '#d6aec4').p(7, 7, '#6fbf55');
      steam(b);
    },
    braised_carp: (b) => { plate(b); b.ell(7, 9.5, 5, 2.2, '#8a3a20'); fishOn(b, '#c8552a', '#7a2a18'); b.p(6, 6, '#6fbf55').p(8, 6, '#6fbf55'); },
    fried_sardine: (b) => {
      plate(b);
      for (const y of [6, 8, 10]) { b.r(3, y, 8, 2, '#e8b040').r(3, y, 8, 1, '#f6cf6a').p(11, y, '#c88a2a').p(2, y + 1, '#c88a2a'); }
      b.p(12, 10, '#f2d45c');
    },
    spicy_crab: (b) => {
      plate(b);
      b.ell(7, 8.5, 3.6, 2.6, '#d8452a').ell(2.5, 6.5, 1.6, 1.4, '#d8452a').ell(11.5, 6.5, 1.6, 1.4, '#d8452a');
      b.p(6, 8, PAL.line).p(8, 8, PAL.line).p(4, 11, '#e8302a').p(10, 11, '#e8302a').p(7, 12, '#6fbf55');
    },
    steamed_bass: (b) => {
      plate(b); b.ell(7, 9.5, 5.2, 2, '#b98952'); fishOn(b, '#f0ead8', null);
      b.line(5, 7, 9, 7, '#6fbf55').line(6, 9, 8, 9, '#6fbf55').p(7, 8, '#e2634a'); steam(b);
    },
    bream_sushi: (b) => {
      plate(b);
      for (const x of [2, 8]) { b.r(x, 8, 5, 3, '#fffaf0').r(x, 6, 5, 3, '#f29aa6').r(x, 6, 5, 1, '#f8c0c8').p(x + 2, 7, '#fff8e8'); }
    },
    catfish_pot: (b) => {
      b.r(1, 6, 12, 6, '#4a4654').ell(7, 12, 6, 1.6, '#4a4654').ell(7, 6, 6.4, 2.4, '#6d6a7c').ell(7, 6.2, 5.2, 1.7, '#b06a3a');
      b.r(0, 7, 1, 2, '#4a4654').r(13, 7, 1, 2, '#4a4654');
      b.p(5, 6, '#6fbf55').p(8, 6, '#f0ead8').p(10, 6, '#6fbf55').p(6, 7, '#e2634a'); steam(b);
    },
    squid_plate: (b) => {
      b.ell(7, 9.5, 7, 4, '#3f3a48').ell(7, 9, 5.6, 3, '#55505f');
      for (const [x, y] of [[4, 9], [7, 8], [10, 9], [7, 11]]) { b.ell(x, y, 1.6, 1.2, '#f6eaf2').p(x, y, '#55505f'); }
      b.p(3, 7, '#ffd65a').p(11, 7, '#ffd65a'); steam(b);
    },
    tuna_bowl: (b) => {
      bowl(b, '#3f3a48', '#fffaf0');
      b.r(3, 5, 3, 2, '#d8404a').r(6, 6, 3, 2, '#e85a5a').r(9, 5, 2, 2, '#d8404a').p(7, 5, '#6fbf55').p(4, 5, '#f08a8a');
    },
    lobster_feast: (b) => {
      plate(b, '#fff2c8');
      b.ell(7, 8, 3, 3.4, '#d8403a').ell(7, 11.2, 2.2, 1.4, '#e2655a').ell(3, 5, 2, 1.6, '#d8403a').ell(11, 5, 2, 1.6, '#d8403a');
      b.line(4, 6, 6, 7, '#d8403a').line(10, 6, 8, 7, '#d8403a').p(6, 7, PAL.line).p(8, 7, PAL.line);
      b.p(2, 10, '#6fbf55').p(3, 11, '#6fbf55').p(11, 11, '#ffd65a').p(12, 10, '#ffd65a');
    },
    trout_feast: (b) => {
      plate(b, '#fff2c8'); fishOn(b, '#f2c03a', '#c8902a', 8);
      b.r(4, 6, 6, 1, '#fff2a0').p(3, 11, '#6fbf55').p(4, 12, '#6fbf55').p(11, 11, '#e2634a').p(12, 10, '#6fbf55').p(2, 6, '#ffd65a');
    },
    steamed_crab: (b) => {
      plate(b);
      b.ell(7, 8.5, 3.8, 2.7, '#f08a3a').ell(2.6, 6.4, 1.7, 1.5, '#f08a3a').ell(11.4, 6.4, 1.7, 1.5, '#f08a3a').ell(6.4, 7.6, 2, 1, '#f8b870');
      b.p(6, 7, PAL.line).p(8, 7, PAL.line).r(3, 11, 2, 1, '#f08a3a').r(9, 11, 2, 1, '#f08a3a').p(12, 10, '#f2d45c').p(11, 11, '#f2d45c'); steam(b);
    },
    carp_soup: (b) => {
      bowl(b, '#4f8fb8', '#fffaf0');
      b.ell(8, 6.2, 3, 1.4, '#f4aa55').r(3, 5, 2, 3, '#f4aa55').p(10, 6, PAL.line).p(6, 7, '#6fbf55').p(9, 7, '#6fbf55').p(4, 6, '#6fbf55'); steam(b);
    },
    crucian_soup: (b) => {
      bowl(b, '#6fa85a', '#f6f1d8');
      b.ell(7.6, 6, 2.6, 1.1, '#a9b888').p(4, 6, '#7f8c62').p(9, 6, PAL.line).r(4, 7, 3, 1, '#5fae4a').r(9, 7, 2, 1, '#8fd46a').p(6, 5, '#8fd46a'); steam(b);
    },
    shrimp_congee: (b) => {
      bowl(b, '#d8604a', '#fffaf0');
      for (const [x, y] of [[5, 6], [9, 6]]) b.ell(x, y, 1.7, 1.2, '#f49a7a').p(x + 1, y, '#d8603a');
      b.p(7, 5, '#6fbf55').p(7, 7, '#6fbf55').p(3, 6, '#e8dcc0'); steam(b);
    },
    clam_rice: (b) => {
      plate(b);
      b.ell(7, 7.6, 4.8, 3.4, '#f0cf7a').ell(6, 6.4, 3, 1.8, '#f8e2a0');
      b.ell(4.4, 8.6, 1.6, 1.1, '#f6ead6').ell(9.6, 7.8, 1.6, 1.1, '#f6ead6').p(4, 8, '#d6aec4').p(9, 7, '#d6aec4').p(7, 6, '#6fbf55').p(6, 9, '#6fbf55').p(8, 9, '#e2634a');
    },
    spicy_shrimp: (b) => {
      plate(b);
      for (const [x, y] of [[4, 8], [8, 7], [10, 10], [5, 10]]) b.ell(x, y, 2, 1.5, '#e2402a').p(x - 1, y - 1, '#ff8a6a').p(x + 1, y, '#a82418');
      b.p(7, 9, '#6fbf55').p(12, 8, '#ff4a2e').p(2, 9, '#ff4a2e').p(7, 11, '#ff4a2e');
    },
    crab_congee: (b) => {
      bowl(b, '#e8a93a', '#ffe9a8');
      b.ell(7, 6, 2.2, 1.3, '#f08a3a').p(4, 5, '#f08a3a').p(10, 5, '#f08a3a').p(4, 6, '#d86a2a').p(10, 6, '#d86a2a').p(6, 7, '#6fbf55').p(9, 7, '#6fbf55'); steam(b);
    },
    sweet_carp: (b) => {
      plate(b); b.ell(7, 9.8, 5.6, 2.4, '#e2482a'); fishOn(b, '#f0703a', '#b8321a', 7);
      b.r(5, 6, 4, 1, '#ffb070').p(4, 10, '#ffd65a').p(8, 10, '#6fbf55').p(10, 10, '#ffd65a').p(6, 11, '#6fbf55');
    },
    sardine_rice: (b) => {
      bowl(b, '#3f5a7a', '#fffaf0');
      b.r(3, 5, 7, 1, '#7fa0c0').r(4, 6, 7, 1, '#d2dfec').r(3, 7, 5, 1, '#7fa0c0').p(10, 5, '#6fbf55').p(9, 7, '#e2634a').p(10, 7, '#6fbf55');
    },
    seafood_rice: (b) => {
      plate(b, '#f7d9a8');
      b.ell(7, 8.4, 5.6, 3.2, '#f0a83a').ell(6, 7.4, 3.6, 1.8, '#f8c86a');
      b.ell(4, 8, 1.6, 1.1, '#f6ead6').ell(8, 6.6, 2, 1.2, '#e2503a').ell(10.4, 9, 1.5, 1.1, '#f49a7a').p(6, 10, '#6fbf55').p(7, 8, '#6fbf55').p(11, 7, '#6fbf55').p(8, 6, PAL.line);
    },
    harbor_pot: (b) => {
      b.r(1, 6, 12, 6, '#8a4a34').ell(7, 12, 6, 1.6, '#8a4a34').ell(7, 6, 6.6, 2.5, '#b86a4a').ell(7, 6.2, 5.4, 1.8, '#ffe0a0');
      b.r(0, 7, 1, 2, '#8a4a34').r(13, 7, 1, 2, '#8a4a34');
      b.ell(5, 6, 1.7, 1.1, '#f4aa55').ell(9.4, 6, 1.7, 1.1, '#e2503a').p(7, 6, '#6fbf55').p(7, 7, '#6fbf55').p(3, 6, '#6fbf55').p(9, 6, PAL.line); steam(b);
    },
    spicy_bass: (b) => {
      plate(b); b.ell(7, 9.8, 5.4, 2.2, '#c8b83a'); fishOn(b, '#f0ead8', null, 7);
      for (const [x, y] of [[4, 6], [6, 7], [8, 6], [5, 9], [9, 9], [7, 10]]) b.p(x, y, '#5fae4a');
      b.p(7, 6, '#e2382a').p(9, 7, '#e2382a').p(6, 10, '#e2382a').p(3, 9, '#5fae4a');
    },
    squid_rice: (b) => {
      plate(b);
      b.ell(7, 8, 5, 3.4, '#3a3444').ell(6, 6.8, 3, 1.6, '#5a5266');
      for (const [x, y] of [[4, 8], [8, 7], [9, 10]]) b.ell(x, y, 1.6, 1.2, '#f6eaf2').p(x, y, '#3a3444');
      b.p(6, 9, '#ffd65a').p(11, 8, '#6fbf55').p(6, 6, '#6fbf55');
    },
    lobster_congee: (b) => {
      bowl(b, '#e8b23a', '#fffaf0');
      b.ell(7, 5.6, 2.4, 1.9, '#d8403a').ell(3.6, 4.4, 1.6, 1.3, '#d8403a').ell(10.4, 4.4, 1.6, 1.3, '#d8403a').p(6, 5, PAL.line).p(8, 5, PAL.line).p(5, 7, '#6fbf55').p(9, 7, '#6fbf55').p(3, 7, '#e8dcc0');
    },
    // 时令菜
    osmanthus_cake: (b) => {
      plate(b);
      for (const [x, y] of [[3, 8], [8, 8], [5, 5]]) {
        b.r(x, y - 1, 5, 1, '#fff6d8').r(x - 1, y, 6, 2, '#ffe9a0').r(x - 1, y + 2, 6, 1, '#e8b83a').p(x + 1, y, '#f2a83a').p(x + 3, y + 1, '#f2a83a');
      }
      b.p(6, 4, '#ffb81e').p(8, 4, '#ffb81e').p(7, 3, '#ffb81e').p(12, 10, '#5fae4a').p(11, 11, '#5fae4a');
    },
    osmanthus_crab: (b) => {
      plate(b, '#f0f4e0');
      b.ell(7, 8.5, 3.9, 2.8, '#e8703a').ell(2.6, 6.2, 1.8, 1.6, '#e8703a').ell(11.4, 6.2, 1.8, 1.6, '#e8703a').ell(6.4, 7.4, 2.2, 1.1, '#f8a870');
      b.p(6, 7, PAL.line).p(8, 7, PAL.line);
      for (const [x, y] of [[4, 9], [7, 6], [10, 9], [7, 10], [2, 10], [12, 10]]) b.p(x, y, '#ffd65a').p(x + 1, y, '#ffb81e');
      steam(b);
    },
    bamboo_carp: (b) => {
      plate(b);
      for (const [x, y] of [[1, 6], [8, 6], [4, 9]]) b.r(x, y, 5, 3, '#c89a78').r(x, y, 5, 2, '#fffaf0').r(x + 1, y, 3, 1, '#ffffff').p(x + 4, y + 1, '#f4a088');
      for (const [x, y] of [[5, 4], [10, 9], [1, 9]]) b.r(x, y, 3, 3, '#c09030').r(x, y, 3, 2, '#f8e08a').p(x + 1, y + 1, '#c8a04a');
      b.p(7, 7, '#5fae4a').p(6, 8, '#5fae4a').p(9, 5, '#5fae4a');
    },
    winter_pot: (b) => {
      b.r(5, 0, 4, 5, '#c87f3a').r(5, 0, 1, 5, '#f0b060').r(6, 0, 2, 1, '#ff8a3a');
      b.ell(7, 6.4, 6.8, 2.6, '#e8a050').ell(7, 6.6, 5.6, 1.8, '#ffe6b0').r(5, 4, 4, 3, '#c87f3a').r(5, 4, 1, 3, '#f0b060');
      b.r(1, 8, 12, 3, '#c87f3a').r(1, 8, 12, 1, '#f0b060').r(4, 11, 6, 2, '#a05f2a').r(3, 13, 8, 1, '#c87f3a').r(6, 11, 2, 1, '#ff8a3a');
      b.p(3, 6, '#f49a7a').p(4, 7, '#d8603a').p(10, 6, '#6fbf55').p(11, 7, '#f2dc8a').p(0, 8, '#a05f2a').p(13, 8, '#a05f2a').p(2, 2, '#fff8e8').p(3, 1, '#fff8e8').p(11, 2, '#fff8e8').p(12, 1, '#fff8e8');
    },
    qingtuan: (b) => {
      plate(b);
      ball(b, 7, 4.4, 3.4, '#28602f', '#7cc064', '#d0f0b0');
      ball(b, 3.6, 8.8, 3.4, '#28602f', '#7cc064', '#d0f0b0');
      ball(b, 10.4, 8.8, 3.4, '#28602f', '#7cc064', '#d0f0b0');
    },
    mugwort_clam: (b) => {
      plate(b);
      b.ell(7, 8.4, 5.4, 3, '#e8c25a').ell(7, 8, 4.4, 2.2, '#f6d98a');
      for (const [x, y] of [[4, 8], [7, 6], [10, 8], [7, 10]]) b.ell(x, y, 1.5, 1.1, '#f6ead6').p(x, y, '#d6aec4');
      for (const [x, y] of [[5, 6], [9, 6], [3, 10], [8, 8], [11, 10], [5, 9]]) b.p(x, y, '#5f9a4a');
    },
    leaf_carp: (b) => {
      b.ell(7, 8.6, 7, 5, '#3f8544').ell(7, 8.2, 5.8, 3.8, '#6fbf72');
      for (const [x, y] of [[1, 6], [3, 12], [11, 12], [13, 6]]) b.line(7, 8, x, y, '#4f9a5a');
      fishOn(b, '#f4aa55', '#d07a30', 8); b.p(5, 5, '#e2634a').p(8, 5, '#fff8e8').p(9, 10, '#fff8e8'); steam(b);
    },
    leaf_rice: (b) => {
      b.ell(7, 9, 7, 4.6, '#3f8544').ell(7, 8.4, 6, 3.4, '#5fae62');
      b.ell(7, 7.4, 4.4, 2.8, '#fffaf0').ell(6, 6.4, 2.6, 1.5, '#ffffff');
      b.ell(4.6, 7.4, 1.6, 1.1, '#f49a7a').ell(9.4, 7, 1.6, 1.1, '#f49a7a').p(5, 7, '#d8603a').p(10, 7, '#d8603a').p(7, 5, '#6fbf55').p(7, 9, '#6fbf55').p(8, 6, '#ffd65a');
      b.p(1, 5, '#5fae62').p(13, 5, '#5fae62'); steam(b);
    },
    // 邻镇的当地菜
    cumin_loach: (b) => {
      plate(b);
      for (const [x, y] of [[1, 9], [3, 6], [5, 3]]) {                                   // 三串
        b.line(x, y + 2, x + 9, y - 2 + 2, '#e8c890').r(x + 1, y, 7, 2, '#c8843c').r(x + 1, y, 7, 1, '#f0b86a').p(x + 7, y, PAL.line).r(x + 8, y, 1, 2, '#8a4f24').p(x + 3, y + 1, '#7a4420').p(x + 5, y, '#e2382a').p(x + 2, y, '#7a4420');
      }
      b.p(2, 5, '#e2382a').p(12, 9, '#6fbf55').p(11, 10, '#6fbf55');
    },
    butter_char: (b) => {
      plate(b); b.ell(7, 9.8, 5.8, 2.4, '#ffd95a'); fishOn(b, '#f0a070', '#c86a3a', 7);
      b.r(4, 6, 5, 1, '#ffd0a8').r(6, 5, 3, 2, '#fff0a0').r(6, 6, 3, 1, '#ffd95a').p(3, 11, '#ff962a').p(10, 11, '#ff962a').p(12, 10, '#6fbf55').p(5, 11, '#6fbf55'); steam(b);
    },
    chili_loach: (b) => {                                                               // 一口铜锅，红油里浮着辣椒和鱼
      b.r(0, 6, 14, 2, '#c8803a').ell(7, 9.5, 6.6, 4.2, '#c8803a').ell(7, 6.4, 6, 2.6, '#e8a85a').ell(7, 6.4, 5, 2, '#d8301c').ell(5, 6, 1.6, 0.8, '#ff7a4a');
      b.r(6, 5, 5, 1, '#d8d0d8').r(7, 6, 5, 1, '#b8a8b8').p(11, 5, PAL.line).r(3, 7, 2, 1, '#ffb03a').p(9, 8, '#6fbf55').p(4, 5, '#6fbf55').r(4, 13, 6, 1, '#8a5020').p(0, 7, '#8a5020').p(13, 7, '#8a5020'); steam(b);
    },
    berry_char: (b) => {                                                                // 一只砂锅，橙黄的汤，浮着沙棘
      bowl(b, '#8a6a5a', '#ffc05a'); fishOn(b, '#f0a070', '#c86a3a', 6);
      for (const [x, y] of [[3, 6], [11, 7], [9, 5], [6, 8]]) b.p(x, y, '#ff7a1a'); b.p(4, 8, '#6fbf55').p(12, 6, '#6fbf55'); steam(b);
    },
    // 节日菜
    dumplings: (b) => {
      // 一只大的：半月的身子，边上一溜褶子
      const rows = ['....o.oo.o....', '...owowwowo...', '..owdwdwdwdo..', '.owwdwdwdwdwo.', 'owwwdwdwdwdwwo', 'owWWwwwwwwwwwo', 'oWWWWWWWWwwwso', 'owWWWWWWwwwwso', '.owwwwwwwwsso.', '..osssssssso..', 'pppoooooooopPP', '.PPPPPPPPPPPP.'];
      const pal = { o: '#b98a52', w: '#fff0d2', W: '#ffffff', d: '#d2a468', s: '#ecd0a0', p: '#c4dcea', P: '#86aec8' };
      rows.forEach((row, y) => { for (let x = 0; x < 14; x++) if (pal[row[x]]) b.p(x, y + 1, pal[row[x]]); });
    },
    new_year_carp: (b) => {
      plate(b, '#e2483a'); b.ell(7, 9, 5.8, 2.8, '#ffd98a'); fishOn(b, '#e8482a', '#a82418', 8);
      b.r(5, 6, 4, 1, '#ff9a6a').p(3, 11, '#6fbf55').p(4, 11, '#6fbf55').p(10, 11, '#6fbf55').p(12, 9, '#ffd65a').p(1, 10, '#ffd65a').p(8, 5, '#6fbf55').p(6, 5, '#ffd65a'); steam(b);
    },
    tangyuan: (b) => {
      bowl(b, '#d8604a', '#f0dcb0');
      for (const [x, y] of [[3.6, 6], [10.4, 6], [7, 6.8], [7, 3.6]]) ball(b, x, y, 2.4, '#c8b090', '#ffffff', '#ffffff');
      b.p(4, 10, '#ffd65a').p(6, 11, '#ffd65a').p(8, 11, '#ffd65a').p(10, 10, '#ffd65a').p(3, 1, '#fff8e8').p(11, 1, '#fff8e8').p(12, 2, '#fff8e8');
    },
    zongzi: (b) => {
      const rows = ['......dd......', '.....dGLd.....', '....dGGLLd....', '....dGGGLd....', '...dGGGGLLd...', '..wwGGGGGLwd..', '..dGwwGGwwLd..', '.dGGGGwwGGLLd.', '.dGGGwwwwGGLd.', 'dGGGwwGGwwGGLd', 'dGwwwGGGGGwwLd', 'dwdddddddddddd', '.dddddddddddd.'];
      const pal = { d: '#2f6a34', G: '#58984a', L: '#9ad07a', w: '#f6e6c0' };
      b.each((x, y) => (rows[y] ? pal[rows[y][x]] : null));
      b.p(9, 1, '#d8403a').p(10, 0, '#d8403a').p(11, 1, '#d8403a').p(12, 2, '#d8403a');
    },
    qiaoguo: (b) => {
      plate(b);
      const knot = ['.dd.dd.', 'dyydyyd', 'dyyyyyd', '.dyoyd.', 'dyyyyyd', 'dyydyyd', '.dd.dd.'], pal = { d: '#a05a20', y: '#f4b440', o: '#ff8a9a' };
      for (const [x, y] of [[0, 5], [7, 5], [3, 0]]) knot.forEach((row, r) => { for (let i = 0; i < 7; i++) if (pal[row[i]]) b.p(x + i, y + r, pal[row[i]]); });
    },
    mooncake: (b) => {
      const rows = ['....oo..oo....', '..ooLLooLLoo..', '.oLLLLLLLLLLo.', '.oLddddddddLo.', 'oLLdLLddLLdLLo', 'oLLdLddddLdLLo', '.oLddLddLddLo.', '.oLddLddLddLo.', 'oLLdLddddLdSSo', 'oLLdLLddLLdSSo', '.oLddddddddSo.', '.oLLLSSSSSSSo.', '..ooSSooSSoo..', '....oo..oo....'];
      const pal = { o: '#a8602a', L: '#f2c066', d: '#bf7a32', S: '#dc9a42' };
      rows.forEach((row, y) => { for (let x = 0; x < 14; x++) if (pal[row[x]]) b.p(x, y, pal[row[x]]); });
    },
    hodgepodge: (b) => {
      bowl(b, '#7a6a8a', '#8fa04a');
      b.ell(5, 6, 1.5, 1.1, '#c0d070').ell(9.4, 6.4, 1.3, 1, '#b06a8a').p(7, 5, '#fff8e8').r(7, 3, 1, 2, '#e8dcc0').p(3, 6, '#e2634a');
      b.p(4, 2, '#c0d070').p(5, 1, '#c0d070').p(9, 2, '#c0a0d0').p(10, 1, '#c0a0d0');
    },
  };
  for (const id of Object.keys(DISH)) defs[id] = () => draw(DISH[id]);
})(globalThis.G = globalThis.G || {});
