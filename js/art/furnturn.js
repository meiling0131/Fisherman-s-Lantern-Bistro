// 小屋转到一半的画：手指滑着转整间屋，地板整块地转，后头两道墙斜着立，家具和人一直朝着镜头站着。院子也一样，后头的天和远山当成两道画着画的墙。
// 转到哪儿了、停在哪面归 places/home.js 的 H.sway，静着的时候归 view/home.js。开局以后才下来，没到以前一转就到了，没有当中这一段。
(function (G) {
  'use strict';

  const R = G.Render, { wg, cam, list } = R, H = G.Home, Rm = G.Room, Sp = G.Spin, V = G.HomeView, TILE = G.TILE;
  const CAP = '#7d5238', SIDE = '#8a5c3e', LIT = '#a8764c', DARK = '#5a3520', POST = G.PAL.wood, VOID = '#241b2c';      // 墙头、墙角，同 art/room.js；墙外头的黑
  const mix = (a, b, k) => a + (b - a) * k, hung = (o) => o.on === 'wall' || o.on === 'beam';
  // 往右手边转，画面往左转。A 是转以前那一面，B 是右手边那一面，t 是走了几成；照 A 量的东西斜 -t 面，照 B 量的斜 1 - t 面

  /** 斜着画：(0, 0) 落在 p，横的转过去 k 面；up 是立着的，竖的还朝上。 */
  function slant(p, k, up, fn) {
    const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2);
    wg.save(); wg.transform(c, s, up ? 0 : -s, up ? 1 : c, p.x, p.y); fn(); wg.restore();
  }
  const quad = (col, ...pts) => { wg.fillStyle = col; wg.beginPath(); pts.forEach((p, i) => (i ? wg.lineTo(p.x, p.y) : wg.moveTo(p.x, p.y))); wg.fill(); };
  const plus = (p, x, y, k, z = 0) => { const q = Sp.tilt(x, y, k); return { x: p.x + q.x, y: p.y + q.y - z }; };

  // ---------- 先画好的 ----------
  let kept = new Map();                                  // 这一回转用得上的几张，转完就不要了
  const once = (key, fn) => { if (!kept.has(key)) kept.set(key, fn()); return kept.get(key); };
  /** map 这一面的屋子：墙上挂的、地上铺的、窗里照进来的光，都描在一张上。(x, y) 是左上角在世界里的哪儿。 */
  const bake = (map, env) => once('face' + map.frame.v, () => {
    const { x, y, w, h } = Rm.box(map, true), c = G.Px.make(w, h), g = c.getContext('2d');
    g.drawImage(V.shell(map), 0, 0);
    for (const q of map.objects.filter((o) => !o.live && !V.inHand(o)).map((o) => Rm.sprite(o, env)).filter((q) => q.sort < 0).sort((a, b) => a.sort - b.sort)) g.drawImage(q.c, q.x - x, q.y - y);
    Rm.beam(g, x, y, env.state, map);
    return { c, x, y };
  });

  // ---------- 一间屋 ----------
  /** 屋子的壳。u 见 whirl；a、b 是那两面先画好的，tall 是墙多高，da、db 是那两面的门。 */
  function shell(u, t, a, b, tall, da, db) {
    const hw = u.a.w * 8, hh = u.a.h * 8, back = 4 * t, side = 4 * (1 - t), ta = 6 + 2 * t, tb = 8 - 2 * t;      // 静着的时候后墙贴着地板，两边离开四像素：转着转着换过来。墙头的厚薄也是
    const x0 = -hw - 4, x1 = hw + side, y0 = -hh - back, y1 = hh + 4, at = (x, y, z) => plus(u.c, x, y, -t, z);
    quad(CAP, at(x0 - 8, y0 - ta), at(x1 + tb, y0 - ta), at(x1 + tb, y1 + 9), at(x0 - 8, y1 + 9));
    /** 地板。 */
    const floor = (q, pic, k, alpha) => slant(u.c, k, false, () => { const w = q.w * TILE + 8, h = q.h * TILE + 4; wg.globalAlpha = alpha; wg.drawImage(pic.c, q.x * TILE - 4 - pic.x, q.y * TILE - pic.y, w, h, -w / 2, -q.h * 8, w, h); });
    const swap = G.clamp((t - 0.42) / 0.16, 0, 1);      // 两面的木板铺得不一样，当中淡着换
    if (swap < 1) floor(u.a, a, -t, 1);
    if (swap > 0) floor(u.b, b, 1 - t, swap);
    quad(DARK, at(x0, y1), at(x1, y1), at(x1, y1 + 1), at(x0, y1 + 1)); quad(DARK, at(x0 - 1, y0), at(x0, y0), at(x0, y1), at(x0 - 1, y1));
    for (const d of da) {                                // 开在跟前两边的门：石头门槛
      if (!H.within(u.a, d.inside.x, d.inside.y) || (d.side !== 'down' && d.side !== 'left')) continue;
      const x = (d.x - u.a.x) * TILE - hw, y = (d.y - u.a.y) * TILE - hh, box = d.side === 'down' ? (m, n) => [[x, y1 + m], [x + 16, y1 + m], [x + 16, y1 + n], [x, y1 + n]] : (m, n) => [[x0 - m, y], [x0 - m, y + 16], [x0 - n, y + 16], [x0 - n, y]];
      quad('#cfc6ba', ...box(0, 9).map((p) => at(...p))); quad('#b9a48c', ...box(0, 6).map((p) => at(...p))); quad('#ece4d6', ...box(6, 7).map((p) => at(...p)));
    }
    /** 后头的一道墙，out 是往外挪了几像素。 */
    const wall = (q, pic, k, out) => slant(plus(u.c, -q.w * 8 - 4, -q.h * 8 - out, k), k, true, () => { const w = q.w * TILE + 8; wg.drawImage(pic.c, q.x * TILE - 4 - pic.x, q.y * TILE - tall - pic.y, w, tall, 0, -tall, w, tall); });
    wall(u.a, a, -t, back); wall(u.b, b, 1 - t, side);
    for (const [x, y] of [[x1, y0 - 8], [x0 - 8, y0 - 8], [x1, y1]]) {      // 三根墙角：看得见左边和跟前两面
      const l = at(x, y), m = at(x, y + 8), r = at(x + 8, y + 8), up = (p) => ({ x: p.x, y: p.y - tall });
      quad(SIDE, l, m, up(m), up(l)); quad(CAP, m, r, up(r), up(m));
    }
    quad(CAP, at(x0 - 8, y0 - ta, tall), at(x1 + tb, y0 - ta, tall), at(x1 + tb, y0, tall), at(x0 - 8, y0, tall)); quad(LIT, at(x0 - 8, y0 - ta, tall), at(x1 + tb, y0 - ta, tall), at(x1 + tb, y0 - ta + 1, tall), at(x0 - 8, y0 - ta + 1, tall));
    quad(CAP, at(x1, y0 - ta, tall), at(x1 + tb, y0 - ta, tall), at(x1 + tb, y1 + 9, tall), at(x1, y1 + 9, tall)); quad(LIT, at(x1 + tb - 1, y0 - ta, tall), at(x1 + tb, y0 - ta, tall), at(x1 + tb, y1 + 9, tall), at(x1 + tb - 1, y1 + 9, tall));
    /** 开在后头那两道墙上的，静着的时候侧着只见一块门槛：刚离开、快停稳的时候淡着换。 */
    const sill = (q, pic, k, doors, side, alpha) => { for (const d of alpha > 0 ? doors : []) if (d.side === side && H.within(q, d.inside.x, d.inside.y)) slant(u.c, k, false, () => { const x = d.x * TILE + (side === 'right' ? 3 : 2), y = d.y * TILE - 3; wg.globalAlpha = alpha; wg.drawImage(pic.c, x - pic.x, y - pic.y, 11, 23, x - (q.x + q.w / 2) * TILE, y - (q.y + q.h / 2) * TILE, 11, 23); }); };
    sill(u.a, a, -t, da, 'right', 1 - t / 0.12); sill(u.b, b, 1 - t, db, 'left', 1 - (1 - t) / 0.12);
    u.rim = [at(x0 - 8, y1 + 9), at(x1 + tb, y1 + 9), at(x1 + tb, y1 + 9, tall), at(x1 + tb, y0 - ta, tall), at(x0 - 8, y0 - ta, tall), at(x0 - 8, y0 - ta)];
  }

  // ---------- 小院 ----------
  /**
   * 院子：地跟着转，后头两边的墙连着天立着，跟前两边的篱笆也立着；院墙外头只留一圈，往外化进黑里。
   * 静着的时候外头望得出去好远：刚离开、快停稳的时候，淡着换。A、B 是那两面的画，见 art/furnyard.js 的 Rm.plot。
   */
  function garden(u, t, A, B) {
    const swap = G.clamp((t - 0.42) / 0.16, 0, 1), na = Math.max(1 - t / 0.2, 0), nb = Math.max(1 - (1 - t) / 0.2, 0), wa = u.a.w * TILE, wb = u.b.w * TILE, ha = u.a.h * TILE;
    /** 平铺在地上的一块：c 是哪张，(sx, sy, w, h) 剪哪块，x 是贴在离院子左边多远。 */
    const flat = (q, k, c, sx, sy, w, h, x, alpha) => slant(u.c, k, false, () => { wg.globalAlpha = alpha; wg.drawImage(c, sx, sy, w, h, x - q.w * 8, -q.h * 8, w, h); });
    /** 立着的一条，脚在离后墙 foot 的地方。 */
    const stand = (q, k, c, sx, sy, w, h, x, foot, alpha) => slant(plus(u.c, -q.w * 8, foot - q.h * 8, k), k, true, () => { wg.globalAlpha = alpha; wg.drawImage(c, sx, sy, w, h, x, -h, w, h); });
    if (swap < 1) flat(u.a, -t, A.ground, 0, A.N.t, A.N.l + wa + A.N.r * na, A.N.H - A.N.t, -A.N.l, 1);
    if (swap > 0) { const l = B.N.l * nb; flat(u.b, 1 - t, B.ground, B.N.l - l, B.N.t, l + wb + B.N.r, B.N.H - B.N.t, -l, swap); }
    for (const [q, { K, sky, all, from }, k, alpha] of [[u.a, A, -t, na], [u.b, B, 1 - t, nb]]) {      // 静着的那张
      if (!alpha) continue;
      const w = q.w * TILE, high = (x0, x1) => stand(q, k, sky, x0 + K.l, 0, x1 - x0, sky.height, x0, sky.height - K.t, alpha);
      if (K.back === 'house') { high(-K.l, -13); high(w + 13, w + K.r); } else high(-K.l, w + K.r);
      flat(q, k, all, 0, K.t, K.W, K.H - K.t, -K.l, alpha); stand(q, k, all, 0, from, K.W, K.t - from, -K.l, 0, alpha);
    }
    const far = (q, { c, l, r, up, wall }, k, near) => { const x0 = k > 0 && !wall ? l * near : l, x1 = k > 0 || wall ? r : r * near; stand(q, k, c, l - x0, 0, x0 + q.w * TILE + x1, up + 2, -x0, 2, 1); };      // 两道墙在当中的墙角碰头，谁也不伸过去；屋子的外墙有自己的墙头
    far(u.a, A.back, -t, na); far(u.b, B.back, 1 - t, nb);
    for (const [q, { K, all }, k, near] of [[u.b, B, 1 - t, nb], [u.a, A, -t, na]]) {      // 跟前的篱笆、花墙：从静着的那张上剪一条，立起来
      const [top, h] = { gate: [-5, 21], bamboo: [-5, 21], flower: [4, 24] }[K.front] || [], y = q.h * TILE + top;
      if (h) stand(q, k, all, K.l - 8, K.t + y, q.w * TILE + 16, h, -8, y + h, 1 - near);
    }
    const at = (x, y, z) => plus(u.c, x - wa / 2, y - ha / 2, -t, z);
    /** 院子连着外头占的一整块的边；p、q 是那两面静着的样子还剩几成，out 是再往外放多少：篱笆的头伸出去一点。 */
    const rim = (p, q, out) => {
      const l = Math.max(mix(A.N.l, A.K.l, p), mix(B.N.b, B.K.b, q)) + out, r = A.K.r * p + out, b = Math.max(mix(A.N.b, A.K.b, p), mix(B.N.r, B.K.r, q)), y = -B.K.l * q;
      return [at(-l, ha + b), at(wa + r, ha + b), at(wa + r, ha + b, B.back.up), at(wa + r, y, B.back.up), at(wa + r, y, A.back.up), at(-l, y, A.back.up), at(-l, y)];
    };
    u.rim = rim(na && 1, nb && 1, 9); u.sky = rim(na, nb, 0);
  }

  // ---------- 隔墙 ----------
  const THICK = 8, FACE = G.Home.PART - 7;               // 多厚；墙头底下的墙面多高，见 art/furnpart.js
  /** 一道隔墙，一格一格地画，好跟边上的东西排先后。o 是正对着人的那一面里的它，map 是那一面，k 是那一面斜着多少；c 是它的正中眼下在哪儿。返回 [{ sort, draw }]。 */
  function part(o, map, k, c, env) {
    const pic = once(`part${o.i}:${map.frame.v}`, () => {      // 墙面连上头挂的
      const { c: art } = Rm.sprite(o, env), b = G.Px.make(o.w * TILE, FACE), g = b.getContext('2d'), x = (art.width - b.width) >> 1;
      g.drawImage(art, x, art.height - 1 - FACE, b.width, FACE, 0, 0, b.width, FACE);
      for (const q of map.objects) if (q.low && !V.inHand(q) && q.base === o.y + 1 && q.x >= o.x && q.x < o.x + o.w) { const p = Rm.sprite(q, env); g.drawImage(p.c, p.x - o.x * TILE, p.y - (o.y + 1) * TILE + FACE); }
      return b;
    });
    const off = 4 * (1 - Math.abs(k)), at = (x, y, z) => plus(c, x, y, k, z), alpha = V.haze(o), end = k < 0 ? 0 : o.w - 1;
    return Array.from({ length: o.w }, (_, i) => {
      const x0 = i * TILE - o.w * 8, x1 = x0 + TILE, y0 = off - THICK / 2, y1 = off + THICK / 2;
      return { sort: at(x0 + 8, y1).y, draw: () => {
        wg.globalAlpha = alpha;
        slant(at(x0, y1), k, true, () => wg.drawImage(pic, i * TILE, 0, TILE, FACE, 0, -FACE, TILE, FACE));
        if (i === end) { const x = k < 0 ? x0 : x1; quad(POST, at(x, y0), at(x, y1), at(x, y1, FACE), at(x, y0, FACE)); }
        quad(CAP, at(x0, y0, FACE), at(x1, y0, FACE), at(x1, y1, FACE), at(x0, y1, FACE)); quad(LIT, at(x0, y0, FACE), at(x1, y0, FACE), at(x1, y0 + 1, FACE), at(x0, y0 + 1, FACE));
        wg.globalAlpha = 1;
      } };
    });
  }

  // ---------- 趁空先画好 ----------
  let ahead = null;                                      // { of 照着哪张地图, from 从哪一刻起, jobs 还没画的 }
  /** 静着的时候一帧画一样：左右两面的壳、院子、家具都先画好收着，手指一滑就转得动。 */
  V.ahead = () => {
    const s = G.state, env = { state: s, time: R.time, who: '', snowy: G.Year.look(s) === 'snow' };
    if (!ahead || ahead.of !== H.map) {
      ahead = { of: H.map, from: R.time + 0.4, jobs: [1, 3].flatMap((d) => {
        const map = H.side(H.map.frame.v + d), yard = Rm.plot && map.rooms.some((q) => q.out);
        return [() => V.shell(map), ...(yard ? [() => Rm.plot(map.frame.v, s)] : []), ...map.objects.filter((o) => !o.live).map((o) => (env) => Rm.sprite(o, env))];
      }) };
      if (Rm.plot && H.map.rooms.some((q) => q.out)) ahead.jobs.unshift(() => Rm.plot(H.map.frame.v, s));
    }
    if (ahead.jobs.length && R.time > ahead.from) ahead.jobs.shift()(env);
  };

  // ---------- 一帧 ----------
  /** 转到一半的这一帧。fresh 是刚开始转。 */
  V.whirl = (dt, fresh) => {
    if (fresh) kept = new Map();
    const s = G.state, live = H.map, way = live.frame.v + H.sway, n = Math.floor(way), t = way - n, A = H.side(n), B = H.side(n + 1), M = t < 0.5 ? A : B, k = t < 0.5 ? -t : 1 - t;      // M 是离得近的那一面，家具和人照它的样子画
    const fit = !!R.pad, crowd = fit ? [] : V.crowd(s), env = { state: s, time: R.time, who: '', snowy: G.Year.look(s) === 'snow' };
    if (fresh) G.Fx.sweep(false);
    R.follow(dt);
    // 镜头：两头停稳了各在哪儿，当中匀着挪、匀着缩放
    const a = R.rest(A), b = R.rest(B), unit = mix(a.unit, b.unit, t), z = unit / R.unit, [p, q] = [[A, a], [B, b]].map(([m, r]) => m.frame.unpt(r.at[0] / TILE, r.at[1] / TILE)), hub = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    const [ha, hb] = [[A, a], [B, b]].map(([m, r]) => { const o = m.frame.pt(hub.x, hub.y); return { x: (o.x * TILE - r.x) * r.unit / unit, y: (o.y * TILE - r.y) * r.unit / unit }; }), ox = mix(ha.x, hb.x, t), oy = mix(ha.y, hb.y, t), go = Sp.between(A.frame, B.frame, t, hub);
    /** m 那一面里的一点（世界里的像素），眼下在画面哪儿。 */
    const to = (m, x, y) => { const o = m.frame.unpt(x / TILE, y / TILE), e = go(o.x, o.y); return { x: ox + e.x * TILE, y: oy + e.y * TILE }; };
    V.turned = (x, y) => { const o = to(live, x, y); return { x: o.x * z, y: o.y * z }; };

    const rooms = A.rooms.map((r, i) => ({ i, a: r, b: B.rooms[i], c: to(A, (r.x + r.w / 2) * TILE, (r.y + r.h / 2) * TILE), things: [] }));
    /** 站在 M 那一面 (x, y) 的，算哪一间的：远的那间先画。 */
    const add = (x, y, ...it) => { const far = (u) => { const r = M === A ? u.a : u.b; return Math.hypot(Math.max(r.x - x / TILE, x / TILE - r.x - r.w, 0), Math.max(r.y - y / TILE, y / TILE - r.y - r.h, 0)); }; rooms.reduce((u, v) => (far(v) < far(u) ? v : u)).things.push(...it); };
    const X = (x) => Math.round(x) + cam.x, Y = (y) => Math.round(y) + cam.y;
    /** 一件家具占的那块地：正中在哪儿，画上去往哪儿挪，跟前那边有多靠前。 */
    const base = (o) => { const x = (o.x + o.w / 2) * TILE, y = (o.y + o.h / 2) * TILE, c = to(M, x, y), deep = (Math.cos(k * Math.PI / 2) * o.h + Math.abs(Math.sin(k * Math.PI / 2)) * o.w) * 8, down = c.y + deep - (o.y + o.h) * TILE; return { x, y, c, move: (e) => Object.assign({}, e, { x: X(e.x + c.x - x), y: Y(e.y + c.y - y), sort: e.sort + down }) }; };
    /** 单独立着的一张，脚在它自己的 sort 那一行。 */
    const lone = (m, e) => { const x = e.x + e.c.width / 2, c = to(m, x, e.sort), o = m.frame.unpt(x / TILE, e.sort / TILE), w = M.frame.pt(o.x, o.y); add(w.x * TILE, w.y * TILE, Object.assign({}, e, { x: X(c.x - e.c.width / 2), y: Y(c.y + e.y - e.sort), sort: c.y })); };
    for (const o of M.objects) {
      if (o.live || V.inHand(o) || hung(o)) continue;
      if (o.kind === 'furn') o.busy = crowd.some((g) => g.on && g.on.i === o.i);
      const e = base(o);
      if (o.part) { const [m, tilt] = (A.objects.find((v) => v.part && v.i === o.i).w > 1) ? [A, -t] : [B, 1 - t]; add(e.x, e.y, ...part(m.objects.find((v) => v.part && v.i === o.i), m, tilt, e.c, env)); continue; }
      const c = Rm.sprite(o, env);
      if (c.sort >= 0) add(e.x, e.y, e.move(c));
    }
    for (const { a: who, look, on } of crowd) {
      const o = on && M.objects.find((v) => v.kind === on.kind && v.i === on.i);
      if (o) {
        const e = base(o), c = G.DecorArt.seat(o, R.time, look), m = e.move(c);
        add(e.x, e.y, c.c ? m : { sort: m.sort, y: m.y, actor: { x: m.x, y: m.y, dir: c.dir, moving: false }, look, opts: { up: true } }, ...(c.over ? [e.move(c.over)] : []));
        continue;
      }
      const c = to(live, who.x, who.y), at = live.frame.unpt(who.x / TILE, who.y / TILE), w = M.frame.pt(at.x, at.y);
      add(w.x * TILE, w.y * TILE, { sort: c.y, y: Y(c.y), actor: Object.assign({}, who, { x: X(c.x), y: Y(c.y), dir: Sp.dir(Sp.undir(who.dir, live.frame.v), M.frame.v) }), look, opts: {} });
    }
    const yard = rooms.find((u) => u.a.out);
    if (yard) { for (const e of Rm.posts(M === A ? yard.a : yard.b, s, M.frame.v)) lone(M, e); if (!fit) for (const e of Rm.pets(G.HomeFolk, R.time)) lone(live, e); }

    /** 只画在屋子、院子里头：外头还是一片黑。 */
    const within = (rims, fn) => { wg.save(); wg.beginPath(); for (const rim of rims) { rim.forEach((e, i) => (i ? wg.lineTo(e.x, e.y) : wg.moveTo(e.x, e.y))); wg.closePath(); } wg.clip(); fn(); wg.restore(); };
    /** 灯：两面都看得见的，跟着从那边挪到这边；只有一面看得见的，是挂在墙上的，一点点亮起来、暗下去。 */
    const lamps = () => {
      const next = new Map(B.lights.map((l) => [l.id, l])), at = (m, l) => { const c = to(m, l.x, l.y + l.up); return { x: c.x + cam.x, y: c.y - l.up + cam.y, r: l.r }; }, dim = (p, k) => Object.assign(p, { r: Math.round(p.r * Math.round(k * 4) / 4) });
      const out = A.lights.map((l) => { const e = at(A, l), v = next.get(l.id), w = v && at(B, v); next.delete(l.id); return w ? { x: mix(e.x, w.x, t), y: mix(e.y, w.y, t), r: l.r } : dim(e, 1 - t); });
      for (const l of next.values()) out.push(dim(at(B, l), t));
      return out.filter((l) => l.r);
    };

    wg.fillStyle = VOID; wg.fillRect(0, 0, R.w, R.h);
    wg.save(); wg.scale(z, z);
    const [pa, pb] = [bake(A, env), bake(B, env)], tall = 28 + H.TOP(A.rows);
    let last = null;
    for (const u of rooms.sort((v, w) => v.c.y - w.c.y)) {
      if (u.a.out) garden(u, t, ...[A, B].map((m) => once('yard' + m.frame.v, () => Rm.plot(m.frame.v, s)))); else shell(u, t, pa, pb, tall, A.doors, B.doors);
      if (last) for (const [m, far] of [[A, t], [B, 1 - t]]) {                    // 侧着看的月洞门是立着的一小片，转开了就淡掉：正面的画在墙上
        const g = m.gates[Math.min(last.i, u.i)];
        if (!g || g.w > 1 || far > 0.2) continue;
        const x = (g.x + 0.5) * TILE, y = (g.y + 1) * TILE, c = to(m, x, y);
        wg.globalAlpha = 1 - far / 0.2;
        for (const e of [Rm.gate(g), Rm.gate(g, true)]) wg.drawImage(e.c, Math.round(c.x + e.x - x), Math.round(c.y + e.y - y));
        wg.globalAlpha = 1;
      }
      for (const it of u.things.sort((v, w) => v.sort - w.sort)) if (it.draw) it.draw(); else { list.push(it); R.paint(list); }
      if (u.sky) within([u.sky], () => Rm.weather(s));
      last = u;
    }
    const dark = fit || s.clock < 18 ? 0 : G.Light.dark(s.clock) * 0.8, me = to(live, G.player.x, G.player.y);
    if (dark > 0.01) within(rooms.map((u) => u.rim), () => G.Light.night(dark, lamps().concat(R.lit, { x: me.x + cam.x, y: me.y - 10 + cam.y, r: 30, cool: true }), false));
    wg.restore();
    for (const fn of R.rooms) fn(wg, cam, R.time, true);
  };
})(globalThis.G = globalThis.G || {});
