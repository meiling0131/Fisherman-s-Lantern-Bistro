// 小屋里头的一帧：四面墙和地板、摆着的东西、坐着躺着的人、窗里照进来的光。屋子和家具长什么样在 art/room.js、art/decor.js，摆在哪归 places/home.js 和 places/decor.js；转到一半的样子在 art/furnturn.js。
(function (G) {
  'use strict';

  const V = (G.HomeView = {});
  const R = G.Render, { wg, cam, list } = R, S = G.Sprites, Rm = G.Room, TILE = G.TILE;
  const ZED = ['111', '001', '010', '100', '111'], VOID = '#241b2c';      // 睡着了冒的字；墙外头的黑

  /** 站着的照常，正从墙上的门洞里穿过去的只画露出来的；坐着的跟着椅子走，躺着的横过来。 */
  function seated(a, look, on) {
    const gap = !on && Rm.through(G.Home.map, a.x, a.y);
    if (!on) return R.queue(gap ? Object.assign({}, a, { x: gap.x }) : a, look, gap ? { clip: gap.clip } : null);
    const q = G.DecorArt.seat(on, R.time, look);
    list.push(q.c ? q : { sort: q.sort, y: q.y, actor: { x: q.x, y: q.y, dir: q.dir, moving: false }, look, opts: { up: true } });
    if (q.over) list.push(q.over);                            // 靠背、近处的扶手挡在人前头
  }
  /** 刚转过的弹一下：这会儿抬多高。at 是哪一刻转的。 */
  V.hop = (at) => { const k = at == null ? 1 : (R.time - at) / 0.24; return k < 1 ? Math.round(5 * Math.sin(k * Math.PI)) : 0; };
  const PILLOW = [[22, 4], [27, 8], [24, 22], [10, 8]];      // 呼噜从枕头边哪儿冒：床朝哪边放，枕头就在哪边
  /** 睡着了，枕头边冒呼噜。 */
  function snore() {
    const bed = G.Home.map.objects.find((o) => o.kind === 'bed'), [px, py] = PILLOW[(bed.r || 0) % 4];
    for (let i = 0; i < 3; i++) {
      const k = (R.time * 0.45 + i / 3) % 1, x = R.sx(bed.x * TILE + px + k * 9 + Math.sin(k * 7) * 2), y = R.sy(bed.y * TILE + py - k * 22);
      wg.fillStyle = `rgba(255,248,232,${k < 0.15 ? k / 0.15 : 1 - k})`;
      ZED.forEach((row, j) => [...row].forEach((c, n) => { if (c === '1') wg.fillRect(x + n, y + j, 1, 1); }));
    }
  }

  const SPILL = 48;                           // 院子在上头、下头的时候，屋子两边也画着一截草，这么高
  /** 墙外头一片黑，灯光也漏不出去。side 是院子在屋子的哪一边，那边不盖：天和草接着往外画了一截。 */
  function hush(l, t, r, b, side) {
    const x0 = side === 'left' ? l : 0, y0 = side === 'up' ? t : 0, x1 = side === 'right' ? r : R.w, y1 = side === 'down' ? b : R.h, box = (u, v, w, h) => { if (w > 0 && h > 0) wg.fillRect(u, v, w, h); };
    const top = side === 'up' ? t + SPILL : t, low = side === 'down' ? b - SPILL : b;
    wg.fillStyle = VOID;
    box(x0, y0, x1 - x0, t - y0); box(x0, b, x1 - x0, y1 - b); box(x0, top, l - x0, low - top); box(r, top, x1 - r, low - top);
  }

  // ---------- 转一面 ----------
  let turning = false;                        // 上一帧正转着
  G.bus.on('home:spin', () => G.Fx.sweep(false));
  /** 转到一半的时候，世界里的一点画在画面哪儿；静着的时候没有。 */
  V.turned = null;
  /** 世界里的一点，这一帧在画面哪儿（逻辑像素）。 */
  V.spot = (x, y) => (V.turned ? V.turned(x, y) : { x: x - cam.x, y: y - cam.y });
  /** 屋子的壳，照眼下贴的墙纸、铺的地板；布置的时候正试着的也算。 */
  V.shell = (map) => { const { wall, floor } = G.state.home, { paper = wall, board = floor } = (R.pad && R.trying) || {}; return Rm.shell(map, paper, board); };
  /** 屋里看得见的人，躺着的不算：{ a 这个人, look 长什么样, on 坐在哪件上 }。 */
  V.crowd = (s) => [...(G.Home.waking > 0 || G.Home.asleep ? [] : [{ a: G.player, look: S.her(s), on: G.Home.seat }]),
    ...G.HomeFolk.list.map((g) => ({ a: g.actor, look: g.id === 'zhou' ? S.him(s, [s.zhou.wear, s.zhou.hat, '']) : S.jobLook(S.look(g.actor.seed), g.actor.job), on: g.on }))];

  // ---------- 隔墙挡着人 ----------
  const veils = new WeakMap(), THIN = 0.36;      // 哪一道眼下淡成几成；最淡几成
  V.inHand = () => false;                     // 这一样正拿在手里挪着，老地方就不画：归 ui/home.js 说
  V.thin = false;                             // 正拿着落地的家具比地方：隔墙都淡一点，后头看得见
  /** 墙后头有人的、正比着地方的，那道墙慢慢变淡；挂在上头的跟着。返回 { 哪一件 -> 几成 }。 */
  const veil = (V.veil = (objects, people, dt) => {
    const walls = objects.filter((o) => o.part && o.w > 1), out = new Map();
    for (const w of walls) {
      const x0 = w.x * TILE - 5, x1 = (w.x + w.w) * TILE + 5, y1 = (w.y + 1) * TILE, hide = V.thin || people.some((a) => a.x > x0 && a.x < x1 && a.y < y1 - 2 && a.y > y1 - G.Home.PART - 2);
      const was = veils.has(w.put) ? veils.get(w.put) : 1, now = hide ? Math.max(THIN, was - dt * 5) : Math.min(1, was + dt * 5);
      veils.set(w.put, now);
      if (now === 1) continue;
      out.set(w, now);
      for (const o of objects) if (o.low && o.base === w.y + 1 && o.x >= w.x && o.x < w.x + w.w) out.set(o, now);
    }
    return out;
  });
  /** 这道隔墙眼下淡成几成。 */
  V.haze = (o) => (veils.has(o.put) ? veils.get(o.put) : 1);

  V.draw = (dt) => {
    const s = G.state, H = G.Home, fit = !!R.pad, crowd = fit ? [] : V.crowd(s);      // fit：正在布置，人和猫都先躲开，点着大灯
    const abed = H.waking > 0 || H.asleep, who = !abed ? '' : H.asleep || H.waking > 0.8 ? 'asleep' : 'awake';
    H.ease(dt);
    if (H.sway && !abed && V.whirl && (Rm.plot || !H.map.rooms.some((q) => q.out))) { V.whirl(dt, !turning); turning = true; return; }      // 画还没下到：不画当中那一段，一转就到
    turning = false; V.turned = null;
    const box = Rm.box(H.map, true);
    R.follow(dt);
    const left = box.x - cam.x, roof = box.y - cam.y, right = left + box.w, foot = roof + box.h;
    const yard = H.map.rooms.find((q) => q.out);
    if (yard) { wg.fillStyle = VOID; wg.fillRect(0, 0, R.w, R.h); Rm.yard(yard, s); }
    wg.drawImage(V.shell(H.map), left, roof);
    for (const o of H.map.objects) if (o.kind === 'furn') o.busy = crowd.some((g) => g.on === o);      // 有人坐着的摇椅、秋千一直晃
    // 画面外头的不画：往两边伸出去最远的是柿子树冠，不到两格；往上最高的也是它
    const seen = (o) => !o.live && !V.inHand(o) && (o.x - 2) * TILE < cam.x + R.w && (o.x + o.w + 2) * TILE > cam.x && (o.box ? o.box[0] : o.y * TILE - 80) < cam.y + R.h && (o.box ? o.box[1] : (o.y + o.h) * TILE) > cam.y - 8;
    const env = { state: s, time: R.time, who, snowy: G.Year.look(s) === 'snow' }, faint = veil(H.map.objects, abed ? [] : crowd.map((g) => g.a), dt);
    const things = H.map.objects.filter(seen).map((o) => { const q = Rm.sprite(o, env); if (o.hop) q.y -= V.hop(o.hop); if (faint.has(o)) q.alpha = faint.get(o); return q; });
    const arches = H.map.gates.filter((g) => g.w === 1);      // 侧着看的月洞门；开在后墙上的已经画在墙上了
    R.paint(things.filter((q) => q.sort < 0).concat(arches.map((g) => Rm.gate(g))));      // 挂墙上的、铺地上的
    Rm.beam(wg, cam.x, cam.y, s, H.map);
    for (const fn of R.rooms) fn(wg, cam, R.time, false);
    list.push(...things.filter((q) => q.sort >= 0), ...arches.map((g) => Rm.gate(g, true)), ...(yard ? Rm.posts(yard, s) : []));
    for (const g of crowd) seated(g.a, g.look, g.on);
    if (yard && !fit) list.push(...Rm.pets(G.HomeFolk, R.time));
    R.paint(list);
    if (yard) Rm.air(yard, s);
    for (const fn of R.rooms) fn(wg, cam, R.time, true);
    G.Fx.draw(dt);
    // 天刚亮的时候一点点亮起来；天黑以后靠油灯和炉火
    const dawn = H.waking > 0 ? 0.5 * Math.min(1, H.waking / 1.2) : 0, dark = fit ? 0 : H.asleep ? 0.6 : Math.max(dawn, s.clock >= 18 ? G.Light.dark(s.clock) * 0.8 : 0);
    if (dark > 0.01) G.Light.night(dark, abed ? [] : H.map.lights.concat(R.lit), !abed);
    hush(left, roof, right, foot, yard ? ['right', 'up', 'left', 'down'][H.map.frame.v] : '');
    if (who === 'asleep') snore();
    if (V.ahead) V.ahead();
  };
})(globalThis.G = globalThis.G || {});
