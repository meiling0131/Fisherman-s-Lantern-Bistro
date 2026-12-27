// 相册的画：舞台、小人和从前的六个姿势、天色。后添的姿势在 art/albumpose.js，每一格的布景在 art/albumout.js、albumfest.js、albumhome.js，相框和小张在 art/albumframe.js。开了局才下载。
// 用法：G.AlbumArt.draw(g, 宽, 高, 格子, { theme, her, him, pose }, 秒)；另外认得 day at sky 那天、几点、什么天气（不写是眼下的），foot 脚踩在几成高的地方。
// 小人是游戏里那一套，照边放大一倍（x2），所以布景里眼前的东西也这么放大，远处的照原样一格一格画。
//
// 一格布景：G.AlbumArt.add({ 格子 或 格子:哪一样: {
//   only 总是哪个时辰（night 夜里、day 白天），dry 不管那天下没下雨，look 总是哪一季的样子，dx 两个人偏开正中几格，foot 脚踩在几成高的地方，far 天边在脚上头几格
//   sky(b, L)    天上：底色、星星、云都铺好了，再添月亮、远山、水；这一层不调颜色，照 L.phase 自己挑
//   air(g, L, t) 天上、水上会动的
//   inside 在屋里：back 把窗挖空，望出去就是 sky，雨雪也只在窗外；bob 在船上，人和船一起晃几格
//   back(b, L)   人后头的地方，照白天的颜色画，时辰、灯光由舞台来调
//   live(g, L, t)、front(b, L)、over(g, L, t)  人后头会动的；人前头的；人前头会动的
//   lights(L)    灯：[{ x, y, r 照多远, k 多亮（1 是照得跟白天一样）, cool 是冷光 }]
//   fall         飘什么：petal leaf ginkgo bamboo osmanthus cotton spark，auto 是春天花瓣、秋天落叶；下雨下雪的时候不飘
//   group(g, L, q, t)  两个人不照姿势站的（坐秋千、坐屋顶），自己摆
// } })
// L 是这张画的尺寸：{ W, H, cx 两人正中, gy 脚踩的地方, hz 天边, phase 时辰 dawn day dusk night, wet rain snow 或空串, look 季节, cols 天的几层颜色, night 是不是夜里 }
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = (G.AlbumArt = {});
  const LINE = PAL.line, { wrap, clamp } = G;
  const each = (list, fn) => list.forEach((q, i) => fn(...q, i));      // 最后多给一个：第几个
  const part = Px.memo();

  // ---------- 照边放大一倍 ----------
  const twice = new WeakMap();
  /** 放大一倍，斜边磨圆（Scale2x）：小人、灯笼、船这些小图，放大了还是一格一格的，不糊。 */
  const x2 = (src) => {
    const had = twice.get(src);
    if (had) return had;
    const w = src.width, h = src.height, d = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer), c = Px.make(w * 2, h * 2), g = c.getContext('2d'), im = g.createImageData(w * 2, h * 2), o = new Uint32Array(im.data.buffer);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = at(x, y), u = at(x, y - 1), r = at(x + 1, y), l = at(x - 1, y), n = at(x, y + 1), i = y * 4 * w + x * 2;
      o[i] = l === u && l !== n && u !== r ? u : p; o[i + 1] = u === r && u !== l && r !== n ? r : p;
      o[i + w * 2] = n === l && n !== r && l !== u ? l : p; o[i + w * 2 + 1] = r === n && r !== u && n !== l ? n : p;
    }
    g.putImageData(im, 0, 0);
    twice.set(src, c);
    return c;
  };

  // ---------- 天色 ----------
  const SKY = {
    dawn: ['#5f7cc0', '#97a0d6', '#d6b0d0', '#f6c6b4', '#fde4c0'], day: ['#4fa8e4', '#7cc6f0', '#a8dcf4', '#d0eef2', '#f2f6e2'],
    dusk: ['#3f4488', '#7d5899', '#cf7088', '#f49a70', '#ffd08a'], night: ['#0a0f2c', '#111943', '#1b275c', '#2b3a78', '#42518c'],
  };
  const WET = { rain: ['#8a9db0', 0.62], snow: ['#b4c6dc', 0.6] };
  // 地上的东西照白天的颜色画，再照时辰乘一遍
  const TONE = { dawn: [238, 208, 224], day: [255, 255, 255], dusk: [255, 196, 170], night: [86, 100, 172] }, DAMP = { rain: [200, 212, 224], snow: [226, 236, 252] };
  const WARM = [255, 224, 172];
  const phaseOf = (at) => (at >= 5 && at < 7.5 ? 'dawn' : at >= 7.5 && at < 16.5 ? 'day' : at >= 16.5 && at < 19 ? 'dusk' : 'night');
  const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  /** 灯在 (x, y) 这儿有多亮：0 照不着，1 跟白天一样。 */
  const lit = (lights, x, y) => { let m = 0; for (const l of lights) { const dx = (x - l.x) / l.r, dy = (y - l.y) / (l.r * (l.flat || 1)), d = dx * dx + dy * dy; if (d < 1) m = Math.max(m, (l.k || 0.8) * (1 - d) * (1 - d * 0.35)); } return m; };
  /** 把照白天画的一层调成这个时辰的：整层乘一遍 tone，灯照着的地方还回来，带一点灯色。 */
  function bake(c, tone, lights) {
    if (tone[0] + tone[1] + tone[2] > 762) return c;
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, w = c.width;
    for (let i = 0, n = 0; i < d.length; i += 4, n++) {
      if (!d[i + 3]) continue;
      const m = lights.length ? lit(lights, n % w, (n / w) | 0) : 0;
      for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (tone[k] + (WARM[k] - tone[k]) * m) / 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  const toned = new WeakMap();
  /** 小图调成 tone 那个颜色，调过的留着。 */
  function tint(c, tone) {
    const key = tone.map((v) => Math.round(v / 8)).join();
    let m = toned.get(c);
    if (!m) toned.set(c, (m = {}));
    if (m[key]) return m[key];
    const q = Px.make(c.width, c.height);
    q.getContext('2d').drawImage(c, 0, 0);
    return (m[key] = bake(q, tone.map((v) => Math.round(v / 8) * 8), []));
  }

  // ---------- 小人 ----------
  // 人物照 1 倍拼好（换掉的手臂、手里的东西都在里头），描了边，再放大。内框 14 × 22，左右多留 PX 格、上头多留 PY 格：伸手，撑伞
  const PX = 12, PY = 10, BW = 14 + PX * 2, BH = 23 + PY;
  const AX = (PX + 8) * 2, AY = (PY + 22) * 2;      // 脚底在放大以后的图上哪儿
  // 右边那只手臂走哪几格（左边的翻过来），一格画 2 × 2，最后一格是手。down 垂着，out 往旁边牵，up 举起来，point 指远处，hold 抱在胸前，lift 端着
  const ARM = {
    out: [[10, 14], [11, 15], [12, 16], [13, 16], [14, 17]], low: [[10, 14], [11, 15], [12, 16], [13, 17], [14, 18]], up: [[10, 14], [12, 13], [13, 11], [14, 9], [14, 7]],
    point: [[10, 14], [12, 13], [14, 12], [15, 10], [17, 8]], hold: [[10, 15], [10, 17], [10, 18], [9, 19], [7, 19]], lift: [[10, 14], [11, 14], [12, 13], [13, 12]], hug: [[10, 15], [11, 16], [11, 17]],
    reach: [[7, 15], [9, 15], [11, 15], [12, 14]], give: [[7, 15], [8, 16], [10, 16], [12, 16]], raise: [[7, 14], [9, 13], [11, 11], [12, 9]],
  };
  // 下半身另画的（裙摆扬开、坐着、趴在背上）：名字 -> fn(b, 长相, 颜色, 朝右侧着没有)，照内框的格子画，垫在上半身后头。见 art/albumpose.js
  const LOWER = {};
  /** 去掉描边、去掉要换的那只手臂，摆进大一圈的空白里；bare 是下半身另画，腿不要了。 */
  function strip(b, look, dir, step, gone, bare) {
    const src = S.char(look)[dir === 'left' ? 'right' : dir][step], w = 16, h = 24, d = src.getContext('2d').getImageData(0, 0, w, h).data, [lr, lg, lb] = C.hex2rgb(LINE);
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0, caped = !!look.cape, end = !bare ? 22 : look.cut === 'coat' || look.cut === 'fairy' ? 20 : 19;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!d[i + 3]) continue;
      if (d[i] === lr && d[i + 1] === lg && d[i + 2] === lb && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) continue;
      const ix = x - 1, iy = y - 1;
      if (iy >= end) continue;
      if (!caped && dir !== 'right' && dir !== 'left' && iy > 14 && iy < 18 && ((gone.l && ix < 3) || (gone.r && ix > 10))) continue;
      b.p(PX + ix, PY + iy, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`);
    }
  }
  const figures = new Map();
  /**
   * 拼一个人：look 长相，dir 朝哪边，o = { l r 左右手臂摆成 ARM 里的哪样（朝左朝右的时候只有 r，是靠外的那只）, step 迈步, hold [画布, x, y] 手里的东西（内框里的格子）, back 画在手臂后头的, busy 两只手都有事，自己带的东西先搁下,
   *   legs 下半身换成 LOWER 里的哪样, only 只要胳膊腿、不要身子（搭在另一个人身上的，另外贴在最前头） }。
   * 自己手里拿着东西的（look.hold），画面右边那只手就提着它，不照 r 摆。返回放大好的图，脚底在 (AX, AY)，lamp 是手里亮着的灯 [x, y]（没有就不写）。
   */
  function figure(look, dir, o) {
    const q = Object.assign({}, o), own = !q.busy && look.hold && S.held && (dir === 'down' || dir === 'up') ? S.held(look, dir, q.step || 0) : null, key = JSON.stringify([look, dir, q.l, own ? 'own' : q.r, q.step, q.key, q.legs, q.only]);
    if (own) delete q.r;
    let c = figures.get(key);
    if (!c) {
      const pal = S.pal(look), sleeve = pal.j && pal.j !== 'bare' ? pal.j : look.cape ? pal.y : pal.c, under = C.dim(sleeve, 0.24), bare = look.sleeve === 'bare';
      const b = Px.brush(BW, BH), side = dir === 'left' || dir === 'right';
      if (LOWER[q.legs]) { b.g.translate(PX, PY); LOWER[q.legs](b, look, pal, side); b.g.translate(-PX, -PY); }
      if (!q.only) strip(b, look, dir, q.step || 0, { l: q.l, r: q.r }, !!q.legs);
      const arm = (name, flip) => (ARM[name] || []).forEach(([x, y], i, all) => {
        const last = i === all.length - 1 && !all.tuck, end = i === all.length - 1, px = PX + (flip ? 12 - x : x), py = PY + y, skin = last || (bare && i > 1);
        b.r(px, py, 2, 2, skin ? pal.s : sleeve); if (skin) b.r(px, py + 1, 2, 1, C.dim(pal.s, 0.12)); else b.r(px, py + 1, 2, 1, under);
        if (!end) { const [nx, ny] = all[i + 1], mx = PX + (flip ? 12 - (x + nx) / 2 : (x + nx) / 2), my = PY + (y + ny) / 2; b.r(Math.floor(mx), Math.floor(my), 2, 2, skin ? pal.s : sleeve).r(Math.floor(mx), Math.floor(my) + 1, 2, 1, skin ? pal.s : under); }
      });
      if (q.back) b.put(q.back[0], PX + q.back[1], PY + q.back[2]);
      if (side && q.r && !q.only) b.r(PX + 7, PY + 17, 2, 1, pal.c);
      if (q.hold && q.hold[3]) b.put(q.hold[0], PX + q.hold[1], PY + q.hold[2]);
      if (q.l) arm(q.l, !side);
      if (q.r) arm(q.r, false);
      if (q.hold && !q.hold[3]) b.put(q.hold[0], PX + q.hold[1], PY + q.hold[2]);
      if (q.l === 'hug') for (const x of [1, 10]) b.r(PX + x, PY + 17, 3, 2, pal.s).r(PX + x, PY + 18, 3, 1, C.dim(pal.s, 0.12));      // 两只手搂在外头
      c = Px.out(dir === 'left' ? Px.flipX(b.c) : b.c);
      if (own) {      // 他自己带的：照描好边的小人那张 16 × 24 摆的。背过身去也还拿在画面右边，不去碰她
        const m = Px.brush(c.width, c.height), back = dir === 'up', put = (under) => { for (const h of own) if (!!h.under === under) m.put(back ? Px.flipX(h.c) : h.c, PX + (back ? 16 - h.x - h.c.width : h.x), PY + h.y); };
        put(true); m.put(c, 0, 0); put(false);
        c = m.c;
      }
      c = x2(c);
      c.skin = pal.s;
      const l = own && own.lamps && own.lamps[0];
      if (l) c.lamp = [(PX + (dir === 'up' ? 16 - l.x : l.x)) * 2 - AX, (PY + l.y) * 2 - AY];
      if (figures.size > 140) figures.delete(figures.keys().next().value);
    } else figures.delete(key);
    figures.set(key, c);
    return c;
  }

  const EYES = { down: [[10, 20], [20, 20]], right: [[22, 20]], left: [[8, 20]], up: [] };
  const LIP = '#b4584a';
  /** 脸上那几笔：mood 是 open 睁着（隔一会儿眨一下）、shut 眯着、joy 笑弯了、ah 张着嘴等喂（侧着的）、left right 往旁边瞟一眼。(x, y) 是整张图的左上角。 */
  function face(g, c, x, y, dir, mood, t, seed, tone, lean) {
    const eyes = EYES[dir];
    if (!eyes.length) return;
    const fx = x + PX * 2, fy = y + PY * 2, ink = tint(dot(LINE), tone), skin = tint(dot(c.skin), tone), lip = tint(dot(LIP), tone);
    const blink = (t + seed * 1.7) % 3.7 < 0.13, m = mood === 'open' && blink ? 'shut' : mood || 'open', put = (q, dx, dy, w, h) => g.drawImage(q, fx + dx + lean(PY * 2 + (dy < 25 ? 22 : 26)), fy + dy, w, h);
    for (const [ex, ey] of eyes) {
      if (m === 'open') continue;
      put(skin, ex, ey, 2, 4);
      if (m === 'shut') { put(ink, ex - 1, ey + 1, 1, 1); put(ink, ex, ey + 2, 2, 1); put(ink, ex + 2, ey + 1, 1, 1); }
      else if (m === 'joy' || m === 'ah') { put(ink, ex - 1, ey + 2, 1, 1); put(ink, ex, ey + 1, 2, 1); put(ink, ex + 2, ey + 2, 1, 1); }
      else { const k = m === 'left' ? -1 : 1; put(ink, ex + k, ey, 2, 4); }
    }
    if (dir === 'down') { put(lip, 15, 26, 2, 1); put(lip, 14, 25, 1, 1); put(lip, 17, 25, 1, 1); if (m === 'joy') put(lip, 15, 27, 2, 1); }
    else { const l = dir === 'right' ? 24 : 6; if (m === 'ah') { put(ink, l - 1, 24, 4, 4); put(lip, l, 26, 2, 2); } else put(lip, l, 26, 2, 1); }
  }
  const dots = {}, dot = (col) => dots[col] || (dots[col] = Px.brush(1, 1).r(0, 0, 1, 1, col).c);

  /**
   * 把拼好的人摆上：(x, y) 是脚底。o = { dir, mood, t, seed, tilt 上身往右歪几格, nod 只歪头, slide 头不动、脖子底下往右挪几格, drop 头往下低几格, lift 离地几格, tone, sit 坐着（腿不画、不落影子）, flat 不落影子, limb 只是胳膊腿，没有脸 }。
   */
  function stand(g, c, x, y, o) {
    const q = o || {}, t = q.t || 0, tone = q.tone || TONE.day, pic = tint(c, tone), w = pic.width, h = pic.height, up = q.lift || 0, X = Math.round(x) - AX, Y = Math.round(y) - AY - up;
    if (!q.sit && !q.flat && !q.limb) { g.fillStyle = 'rgba(30,18,44,.26)'; const k = up ? 9 : 13; g.fillRect(Math.round(x) - k, Math.round(y) - 2, k * 2, 3); g.fillRect(Math.round(x) - k + 3, Math.round(y) + 1, k * 2 - 6, 1); }
    const breath = !up && Math.sin(t * 2.1 + (q.seed || 0) * 2) > 0.35 ? 1 : 0, cut = AY - 14, tilt = q.tilt || 0, slide = q.slide || 0, drop = q.drop || 0, low = q.sit ? AY - 6 : h, neck = PY * 2 + 30;      // 腰以上一起一伏
    const lean = (r) => (tilt ? Math.round(tilt * clamp((AY - 12 - r) / (q.nod ? 6 : AY - 28), 0, 1)) : 0) + (r >= neck ? slide : 0);      // 腰往上越高歪得越多，到了头就一起歪
    if (tilt || slide || drop) { for (let r = low - 2; r >= 0; r -= 2) g.drawImage(pic, 0, r, w, 2, X + lean(r), Y + r + (r < cut ? breath : 0) + (r < neck ? drop : 0), w, 2); }
    else { g.drawImage(pic, 0, cut, w, low - cut, X, Y + cut, w, low - cut); g.drawImage(pic, 0, 0, w, cut + 1, X, Y + breath, w, cut + 1); }
    if (q.limb) return;
    face(g, c, X, Y + breath + drop, q.dir || 'down', q.mood, t, q.seed || 0, tone, lean);
    if (c.lamp && tone[2] < 240) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4 + 0.05 * Math.sin(t * 5); g.drawImage(glow.warm(24), X + AX + c.lamp[0] - 24, Y + AY + breath + c.lamp[1] - 24); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
  /** 给他留的地方：照他的样子描一圈淡淡的虚线。 */
  function hollow(g, c, x, y, night, t) {
    const pic = part.ghosts.get(c) || part.ghosts.set(c, (() => {
      const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, on = (px, py) => px >= 0 && py >= 0 && px < w && py < h && d[(py * w + px) * 4 + 3] > 0;
      const make = (rgb) => Px.gen(w, h, (px, py) => (!on(px, py) ? null : !(on(px - 1, py) && on(px + 1, py) && on(px, py - 1) && on(px, py + 1)) ? (((px >> 1) + (py >> 1) * 2) % 5 < 3 ? [...rgb, 255] : null) : [255, 250, 236, 46]));
      return [make([74, 58, 92]), make([255, 240, 208])];
    })()).get(c);
    g.globalAlpha = 0.72 + 0.2 * Math.sin(t * 1.3);
    g.drawImage(pic[night ? 1 : 0], Math.round(x) - AX, Math.round(y) - AY);
    g.globalAlpha = 1;
    const lamp = x2(G.Extras.lamp());      // 地上搁着一盏灯，替他亮着
    g.drawImage(lamp, Math.round(x - lamp.width / 2), Math.round(y) - lamp.height + 1);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.34 + 0.05 * Math.sin(t * 5); g.drawImage(glow.warm(26), Math.round(x) - 26, Math.round(y) - 38); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  part.ghosts = new WeakMap();

  /**
   * 两个人照姿势站好。q = { her him 长相（him 空着是 null）, shape 他不在时照谁的样子留地方, pose, tone, night }，(cx, y) 是两人正中的脚底。
   */
  function couple(g, cx, y, q, t) {
    const { her, him, pose, tone } = q, man = him || q.shape, P = POSES[pose] || POSES.side;
    const put = (look, seed) => (dx, o, w) => { const { dir = 'down', only } = w || {}, c = figure(look, dir, w); if (look === her || him) stand(g, c, cx + dx, y, Object.assign({ t, tone, seed, dir, limb: only }, o)); else if (!only) hollow(g, c, cx + dx, y - ((o && o.lift) || 0), q.night, t); };
    P(g, cx, y, { she: put(her, 1), he: put(man, 2), him, man, t, tone, her, prop: (c, dx, up) => g.drawImage(tint(c, tone), Math.round(cx + dx - c.width / 2), Math.round(y - c.height - (up || 0))) });
  }
  /** 他从背后绕过来、搭在她肩上的那只手：三根指头。 */
  const palm = (skin) => part('palm:' + skin, () => { const c = x2(Px.out(Px.brush(3, 2).r(0, 0, 3, 2, skin).c)), g = c.getContext('2d'); g.fillStyle = C.dim(skin, 0.22); g.fillRect(3, 4, 1, 2); g.fillRect(5, 4, 1, 2); return c; });
  const hop = (t, k) => Math.max(0, Math.round(Math.abs(Math.sin(t * 3.6 + k)) * 9 - 1));
  // 一种姿势：fn(g, cx, y, p)。p.she、p.he(离正中几格, stand 的 o, figure 的 o) 各摆一个人，他不在的时候自己画成虚线；p.prop(图, 离正中几格, 离地几格) 摆一样东西；p.him 他在不在，p.her、p.man 两个人的长相
  const POSES = {
    side: (g, cx, y, p) => { p.she(-17, { mood: 'open' }); p.he(17, { mood: p.him && p.t % 6.5 > 4.6 ? 'left' : 'open' }); },
    hand: (g, cx, y, p) => { const w = Math.sin(p.t * 1.8) > 0 ? 'out' : 'low'; p.he(18, { mood: 'open' }, { l: w }); p.she(-18, { mood: p.t % 7 > 5 ? 'right' : 'open' }, { r: w }); },
    lean: (g, cx, y, p) => {
      p.he(15, { mood: 'shut', tilt: -2, nod: true });
      p.she(-12, { mood: 'shut', tilt: 6 });
      if (p.him) g.drawImage(tint(palm(S.pal(p.him).s), p.tone), Math.round(cx) - 24, y - 15);
    },
    look: (g, cx, y, p) => { p.he(17, {}, { dir: 'up', r: 'point', l: 'out' }); p.she(-17, {}, { dir: 'up', r: 'out' }); },
    cheer: (g, cx, y, p) => { p.he(20, { mood: 'joy', lift: hop(p.t, 1.3) }, { l: 'up', r: 'up' }); p.she(-20, { mood: 'joy', lift: hop(p.t, 0) }, { l: 'up', r: 'up' }); },
    cat: (g, cx, y, p) => {
      const purr = Math.sin(p.t * 1.1) > -0.4, c = part('cat' + purr, () => Px.brush(11, 9).put(G.CatArt(purr ? 'happy' : 'front', 0, false, 'orange', true), 0, 0).c);
      p.she(-14, { mood: 'shut' }, { l: 'hug', r: 'hug', hold: [c, 1, 12], key: 'cat' + purr });
      p.he(17, { mood: p.him ? 'joy' : 'open' }, { dir: 'left', r: 'reach' });
    },
  };

  // ---------- 天 ----------
  /** 一朵云：几团叠起来，底下是平的。 */
  const puff = (v, cols) => part(`puff:${v}:${cols.join()}`, () => {
    const [w, list] = [[46, [[12, 12, 9, 5], [22, 8, 9, 7], [33, 11, 10, 6]]], [30, [[8, 9, 6, 4], [16, 6, 7, 5], [23, 9, 6, 4]]], [64, [[14, 12, 11, 5], [27, 7, 11, 7], [42, 10, 13, 6], [54, 13, 8, 4]]]][v], b = Px.brush(w, 18), y = v === 1 ? 12 : 16;
    for (const [i, c] of [[2, cols[2]], [1, cols[1]], [0, cols[0]]]) for (const [x, cy, rx, ry] of list) b.ell(x - (2 - i) * 0.6, cy - (2 - i) * 1.4, rx - (2 - i) * 1.6, ry - (2 - i) * 1.4, c);
    b.g.clearRect(0, y, w, 18);
    return b.c;
  });
  const CLOUD = { dawn: ['#c89ac0', '#efbcc4', '#ffe2d0'], day: ['#c4e2f2', '#eaf6fa', '#ffffff'], dusk: ['#8a5688', '#d87c84', '#ffbc84'], night: ['#1e2a5c', '#2c3a74', '#3e4e8c'] };
  function clouds(g, L, t, n, y0, y1) {
    const cols = L.wet ? ['#8e9fb2', '#a8b8c6', '#c2d0da'].map((c) => (L.night ? C.mix(c, '#141c48', 0.72) : c)) : CLOUD[L.phase], w = L.W + 90, top = y0 == null ? 4 : y0, low = y1 == null ? Math.max(12, L.hz - 34) : y1;
    for (let i = 0; i < n; i++) { const c = puff((i * 2 + 1) % 3, cols); g.drawImage(c, Math.round(wrap(G.hash2(i, 41 + n) * w + t * (0.9 + (i % 3) * 0.5), w)) - 70, Math.round(top + (low - top) * G.hash2(i, 43))); }
  }
  /** 三笔画成的鸟，扇着翅膀。 */
  function birds(g, t, list, col) {
    g.fillStyle = col || '#4a4058';
    each(list, (x, y, k) => { const f = Math.floor(t * 3 + x) % 2, X = Math.round(x), Y = Math.round(y); g.fillRect(X - 1 - k, Y - (f ? k : 0), k, 1); g.fillRect(X + 1, Y - (f ? k : 0), k, 1); g.fillRect(X - 1, Y, 2, 1); });
  }
  const { stars, moon, ridge, glints, shine, mist } = G.Scenery.kit;

  // ---------- 飘的东西 ----------
  const FALL = {
    petal: [['#ffd0dc', '#ffb0c6', '#fff0f4'], 26, 9, 14], leaf: [['#e2602e', '#f0943a', '#c8402a'], 20, 12, 16], ginkgo: [['#f6cc4a', '#ffe27a', '#dca02e'], 22, 11, 16], bamboo: [['#a8cc5a', '#7fae48', '#d2e488'], 18, 13, 16],
    osmanthus: [['#ffc93a', '#ffe07a', '#f0a02a'], 40, 15, 5], cotton: [['#ffffff', '#f4f8ee'], 24, 5, 16], spark: [['#ffd27a', '#ff9a3c', '#fff2a0'], 18, -10, 7],
  };
  /** 花瓣、叶子飘下来；火星往上走。 */
  function flurry(g, L, kind, t) {
    const [cols, n, fall, sway] = FALL[kind], { W, H } = L;
    for (let i = 0; i < n * W / 200; i++) {
      const v = 0.6 + G.hash2(i, 52) * 0.8, y = wrap(G.hash2(i, 51) * (H + 20) + t * fall * v, H + 20) - 10, x = wrap(G.hash2(i, 53) * (W + 20) + t * 5 * v + Math.sin(t * 1.1 + i) * sway * 0.5, W + 20) - 10, turn = Math.floor(t * 2 * v + i) % 3;
      g.fillStyle = cols[i % cols.length];
      if (kind === 'osmanthus' || kind === 'spark') g.fillRect(Math.round(x), Math.round(y), 1 + (i % 3 ? 0 : 1), 1);
      else if (kind === 'bamboo') { g.fillRect(Math.round(x), Math.round(y), turn ? 4 : 2, 1); if (turn === 2) g.fillRect(Math.round(x) + 1, Math.round(y) + 1, 2, 1); }
      else { g.fillRect(Math.round(x), Math.round(y), turn === 1 ? 3 : 2, 2); if (!turn) g.fillRect(Math.round(x) + 1, Math.round(y) + 2, 1, 1); }
    }
  }
  /** 下雨、下雪：近的大、快，远的小、慢。 */
  function weather(g, L, t) {
    const { W, H, wet } = L, n = Math.round(W * (wet === 'snow' ? 0.36 : 0.3));
    for (let i = 0; i < n; i++) {
      const k = G.hash2(i, 61), v = 0.5 + k;
      if (wet === 'snow') { g.fillStyle = k > 0.6 ? '#ffffff' : 'rgba(255,255,255,.72)'; const s = k > 0.82 ? 2 : 1; g.fillRect(Math.round(wrap(G.hash2(i, 62) * (W + 10) + Math.sin(t * 0.8 + i) * 5 + t * 3, W + 10) - 5), Math.round(wrap(G.hash2(i, 63) * H + t * 15 * v, H)), s, s); }
      else { g.fillStyle = L.night ? 'rgba(170,190,240,.42)' : 'rgba(236,246,255,.5)'; const y = wrap(G.hash2(i, 63) * H + t * 190 * v, H + 8) - 8; g.fillRect(Math.round(wrap(G.hash2(i, 62) * (W + 20) - y * 0.16, W + 20) - 10), Math.round(y), 1, 4 + Math.round(k * 4)); }
    }
  }
  /** 萤火虫：忽明忽暗，绕着小圈。 */
  function fireflies(g, t, list) {
    list.forEach(([x, y], i) => { const a = Math.max(0, Math.sin(t * 1.3 + i * 2.1)); if (a < 0.1) return; const X = Math.round(x + Math.sin(t * 0.5 + i) * 7), Y = Math.round(y + Math.cos(t * 0.7 + i * 1.7) * 5); g.globalAlpha = a * 0.5; g.fillStyle = '#c8f06a'; g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); g.globalAlpha = a; g.fillStyle = '#f8ffc0'; g.fillRect(X, Y, 1, 1); g.globalAlpha = 1; });
  }
  const glow = { warm: Px.halo([[0, '255,196,104', 0.9], [0.35, '255,160,70', 0.42], [1, '255,140,60', 0]]), cool: Px.halo([[0, '190,215,255', 0.8], [0.4, '130,170,255', 0.3], [1, '120,160,255', 0]]) };

  // ---------- 舞台 ----------
  const SCENES = {};
  /** 登记布景，见文件开头。 */
  A.add = (list) => { G.join(SCENES, list); };
  A.names = () => Object.keys(SCENES);
  const LOOK = (s, day) => { const q = G.Year.season(s, day); return q === 'winter' ? (G.Year.term(s, day) === '立冬' ? 'autumn' : 'snow') : q || 'autumn'; };
  const sceneOf = (id, theme) => { const { themes } = G.ALBUM[id] || {}; return SCENES[themes ? `${id}:${themes[theme] ? theme : Object.keys(themes)[0]}` : id]; };
  /** 这一格总是哪个时辰的（night、day），随那天走的是空串。 */
  A.always = (id, theme) => (sceneOf(id, theme) || {}).only || '';
  /** 这一格两个人手上有事做：姿势挑 side，画的就是做那件事。 */
  A.busy = (id, theme) => !!(sceneOf(id, theme) || {}).group;
  // 铺好的底子一套三张（天、人后头、人前头），留最近几套；相册里的小张另外收着，不占这儿
  const sets = new Map(), KEEP = 6;
  function setting(id, q, L) {
    const key = [id, q.key, L.W, L.H, L.gy, L.phase, L.wet, L.look].join();
    let m = sets.get(key);
    if (m) { sets.delete(key); sets.set(key, m); return m; }
    const { W, H } = L, tone = L.tone, lights = q.lights ? q.lights(L) : [], sky = Px.brush(W, H), layer = (fn) => { if (!fn) return null; const b = Px.brush(W, H); fn.call(q, b, L); return bake(b.c, tone, lights); };
    sky.put(Px.bands(W, Math.max(1, L.hz + 6), L.cols, 0.3), 0, 0).r(0, L.hz + 6, W, H, L.cols[4]);
    if (L.night && !L.wet) stars(sky, Math.round(L.hz * 0.95), Math.round(W * 0.3));
    if (q.sky) q.sky(sky, L);
    m = { sky: sky.c, lights, back: layer(q.back), front: layer(q.front) };
    if (sets.size >= KEEP) sets.delete(sets.keys().next().value);
    sets.set(key, m);
    return m;
  }
  Px.onLost(() => { sets.clear(); });

  /** 那天的她、那天的他：没换衣裳的时候，平常那身是哪一件也照那天的来。 */
  function past(s, day) { const met = Object.assign({}, s.tale.met); if (met.porter > day) delete met.porter; return Object.assign(Object.create(s), { tale: Object.assign({}, s.tale, { met }) }); }

  /** 把那一格画上去，见文件开头。 */
  A.draw = (g, W, H, id, o, t) => {
    const s = G.state, q = o || {}, d = sceneOf(id, q.theme), day = q.day || s.day, then = past(s, day), sky = q.sky || G.Year.sky(s);
    g.imageSmoothingEnabled = false;
    if (!d) { g.fillStyle = '#2b3a78'; g.fillRect(0, 0, W, H); return; }
    if (!d.key) d.key = Object.keys(SCENES).find((k) => SCENES[k] === d);
    const raw = phaseOf(q.at == null ? s.clock : q.at), phase = d.only === 'night' ? 'night' : d.only === 'day' && raw === 'night' ? 'dusk' : d.only && d.only !== 'day' ? d.only : raw;
    const look = d.look || LOOK(then, day), wet = d.dry ? '' : sky === '飘雪' || (sky === '小雨' && look === 'snow') ? 'snow' : sky === '小雨' ? 'rain' : '';
    const tall = H > W * 0.95, gy = Math.round(H * (q.foot || (tall ? d.tall || 0.74 : d.foot || 0.8)));
    const mix = (list) => (wet ? list.map((c) => C.mix(c, phase === 'night' ? '#232d58' : WET[wet][0], WET[wet][1])) : list);
    const L = { W, H, gy, tall, cx: Math.round(W / 2 + (d.dx || 0) * clamp(W / 236, 0.5, 1)), hz: gy - (d.far || 40), phase, night: phase === 'night', wet, look, both: !!q.him, pose: q.pose || 'side', cols: mix(d.cols && d.cols[phase] || SKY[phase]) };
    L.tone = (d.tone && d.tone[phase] || TONE[phase]).map((v, i) => (wet ? v * DAMP[wet][i] / 255 : v));
    const m = setting(id, d, L), on = lit(m.lights, L.cx, gy - 18), lamp = L.night ? 1 : phase === 'day' ? 0 : 0.5, tone = L.night ? lerp3(L.tone, WARM, Math.max(on, 0.85)) : lerp3(L.tone, [255, 250, 244], 0.4);      // 人比四周亮一些，穿的什么要看得清
    g.drawImage(m.sky, 0, 0);
    if (!d.clear) clouds(g, L, t, L.wet ? 6 : L.night ? 3 : 4);
    if (d.air) d.air(g, L, t);
    if (wet && d.inside) weather(g, L, t);
    const bob = d.bob ? Math.round(Math.sin(t * 1.25) * d.bob) : 0;
    g.translate(0, bob);
    if (m.back) g.drawImage(m.back, 0, 0);
    if (d.live) d.live(g, L, t);
    const who = { her: S.her(then, q.her), him: q.him ? S.him(then, q.him) : null, shape: S.him(then, ['', '', '']), pose: q.pose || 'side', tone, night: L.night };
    if (d.mirror) reflect(g, L, who, t, d.mirror);
    if (d.group && who.pose === 'side') d.group(g, L, who, t); else couple(g, L.cx, gy, who, t);
    if (m.front) g.drawImage(m.front, 0, 0);
    g.translate(0, -bob);
    if (d.over) d.over(g, L, t);
    g.globalCompositeOperation = 'lighter';
    m.lights.forEach((l, i) => { if (l.dark) return; const c = glow[l.cool ? 'cool' : 'warm'](l.r * 0.62), a = (l.a || 0.3) * (lamp || 0.24); g.globalAlpha = a * (0.9 + 0.1 * Math.sin(t * 5 + i * 2.4) * Math.sin(t * 1.7 + i)); g.drawImage(c, Math.round(l.x - c.width / 2), Math.round(l.y - c.height / 2)); });
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (wet && !d.inside) weather(g, L, t);
    const fall = d.fall === 'auto' ? { spring: 'petal', autumn: 'leaf' }[look] : d.fall;
    if (fall && !wet) flurry(g, L, fall, t);
    g.drawImage(vignette(W, H), 0, 0);
  };
  /** 脚底下映出来的人影，k 多清楚。 */
  let glass = null;
  function reflect(g, L, who, t, k) {
    const w = 128, h = 70, q = (glass || (glass = Px.make(w, h, true))).getContext('2d');
    q.clearRect(0, 0, w, h);
    couple(q, w / 2, h - 2, who, t);
    g.save(); g.globalAlpha = k; g.translate(L.cx - w / 2, L.gy + h - 3); g.scale(1, -1);
    for (let y = 0; y < h; y += 2) g.drawImage(glass, 0, y, w, 2, Math.round(Math.sin(t * 1.2 + y * 0.3) * 0.7), y, w, 2);
    g.restore();
  }
  /** 四角压暗一点，眼睛就往中间走。 */
  const vignette = (W, H) => part(`vig:${W}:${H}`, () => Px.gen(W, H, (x, y) => { const dx = (x - W / 2) / (W * 0.62), dy = (y - H / 2) / (H * 0.64), k = dx * dx + dy * dy; return k > 0.78 ? [26, 14, 40, Math.min(92, (k - 0.78) * 150)] : null; }));

  Object.assign(A, { x2, tint, figure, stand, hollow, couple, POSES, SKY, AX, AY });
  A.kit = { x2, part, each, dot, tint, lit, figure, stand, hollow, couple, ARM, LOWER, clouds, birds, flurry, fireflies, glow, puff, LOOK, AX, AY, stars, moon, ridge, glints, shine, mist };
})(globalThis.G = globalThis.G || {});
