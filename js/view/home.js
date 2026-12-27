// 小屋里头的一帧：四面墙和地板、摆着的东西、坐着躺着的人、窗里照进来的光。屋子和家具长什么样在 art/room.js、art/decor.js，摆在哪归 places/home.js 和 places/decor.js。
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
  const SWING = 0.32;                         // 转过去要多久（秒）
  let swing = null;                           // { c 转以前那一帧, t 哪一刻转的, d 往哪边 }
  G.bus.on('home:turning', () => { const c = G.Px.make(R.w, R.h); c.getContext('2d').drawImage(wg.canvas, 0, 0); swing = { c, t: R.time, d: 1 }; });
  G.bus.on('home:spin', (e) => { if (swing) swing.d = e.d; G.Fx.sweep(false); });
  /** 旧的那一面滑出去，新的跟着滑进来。 */
  function slide() {
    const k = (R.time - swing.t) / SWING;
    if (!(k >= 0 && k < 1) || swing.c.width !== R.w || swing.c.height !== R.h) { swing = null; return; }
    const x = Math.round(R.w * Math.pow(1 - k, 3)) * swing.d;
    wg.drawImage(wg.canvas, x, 0); wg.drawImage(swing.c, x - R.w * swing.d, 0);
  }

  // ---------- 隔墙挡着人 ----------
  const veils = new WeakMap(), THIN = 0.36;      // 哪一道眼下淡成几成；最淡几成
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

  V.draw = (dt) => {
    const s = G.state, H = G.Home, fit = !!R.pad, folk = fit ? [] : G.HomeFolk.list;      // fit：正在布置，人和猫都先躲开，点着大灯
    const abed = H.waking > 0 || H.asleep, who = !abed ? '' : H.asleep || H.waking > 0.8 ? 'asleep' : 'awake';
    const box = Rm.box(H.map, true), { paper = s.home.wall, board = s.home.floor } = (fit && R.trying) || {};      // 正试着哪张墙纸、哪种地板
    R.follow(dt);
    const left = box.x - cam.x, roof = box.y - cam.y, right = left + box.w, foot = roof + box.h;
    const yard = H.map.rooms.find((q) => q.out);
    if (yard) { wg.fillStyle = VOID; wg.fillRect(0, 0, R.w, R.h); Rm.yard(yard, s); }
    wg.drawImage(Rm.shell(H.map, paper, board), left, roof);
    for (const o of H.map.objects) if (o.kind === 'furn') o.busy = !fit && (H.seat === o || folk.some((g) => g.on === o));      // 有人坐着的摇椅、秋千一直晃
    // 画面外头的不画：往两边伸出去最远的是柿子树冠，不到两格；往上最高的也是它
    const seen = (o) => !o.live && !o.held && (o.x - 2) * TILE < cam.x + R.w && (o.x + o.w + 2) * TILE > cam.x && (o.box ? o.box[0] : o.y * TILE - 80) < cam.y + R.h && (o.box ? o.box[1] : (o.y + o.h) * TILE) > cam.y - 8;
    const env = { state: s, time: R.time, who, snowy: G.Year.look(s) === 'snow' }, faint = veil(H.map.objects, abed || fit ? [] : [G.player, ...folk.map((g) => g.actor)], dt);
    const things = H.map.objects.filter(seen).map((o) => { const q = Rm.sprite(o, env); if (o.hop) q.y -= V.hop(o.hop); if (faint.has(o)) q.alpha = faint.get(o); return q; });
    const arches = H.map.gates.filter((g) => g.w === 1);      // 侧着看的月洞门；开在后墙上的已经画在墙上了
    R.paint(things.filter((q) => q.sort < 0).concat(arches.map((g) => Rm.gate(g))));      // 挂墙上的、铺地上的
    Rm.beam(wg, cam.x, cam.y, s, H.map);
    for (const fn of R.rooms) fn(wg, cam, R.time, false);
    list.push(...things.filter((q) => q.sort >= 0), ...arches.map((g) => Rm.gate(g, true)), ...(yard ? Rm.posts(yard, s) : []));
    if (!abed && !fit) seated(G.player, S.her(s), H.seat);
    for (const g of folk) seated(g.actor, g.id === 'zhou' ? S.him(s, [s.zhou.wear, s.zhou.hat, '']) : S.jobLook(S.look(g.actor.seed), g.actor.job), g.on);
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
    if (swing) slide();
  };
})(globalThis.G = globalThis.G || {});
