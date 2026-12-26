// 小屋里头的一帧：四面墙和地板、摆着的东西、坐着躺着的人、窗里照进来的光。屋子和家具长什么样在 art/room.js、art/decor.js，摆在哪归 places/home.js 和 places/decor.js。
(function (G) {
  'use strict';

  const V = (G.HomeView = {});
  const R = G.Render, { wg, cam, list } = R, S = G.Sprites, Rm = G.Room, TILE = G.TILE;
  const ZED = ['111', '001', '010', '100', '111'], VOID = '#241b2c';      // 睡着了冒的字；墙外头的黑

  /** 站着的照常；坐着的跟着椅子走，躺着的横过来。 */
  function seated(a, look, on) {
    if (!on) return R.queue(a, look);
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

  V.draw = (dt) => {
    const s = G.state, H = G.Home, fit = !!R.pad, folk = fit ? [] : G.HomeFolk.list;      // fit：正在布置，人和猫都先躲开，点着大灯
    const abed = H.waking > 0 || H.asleep, who = !abed ? '' : H.asleep || H.waking > 0.8 ? 'asleep' : 'awake';
    const box = Rm.box(H.map), { paper = s.home.wall, board = s.home.floor } = (fit && R.trying) || {};      // 正试着哪张墙纸、哪种地板
    R.follow(dt);
    const left = box.x - cam.x, roof = box.y - cam.y, right = left + box.w, foot = roof + box.h;
    const yard = H.map.rooms.find((q) => q.out);
    if (yard) { wg.fillStyle = VOID; wg.fillRect(0, 0, R.w, R.h); Rm.yard(yard, s); }
    wg.drawImage(Rm.shell(H.map, paper, board), left, roof);
    for (const o of H.map.objects) if (o.kind === 'furn') o.busy = !fit && (H.seat === o || folk.some((g) => g.on === o));      // 有人坐着的摇椅、秋千一直晃
    const seen = (o) => !o.live && !o.held && (o.x - 2) * TILE < cam.x + R.w && (o.x + o.w + 2) * TILE > cam.x;      // 隔壁那间的不画；伸出去最远的是柿子树冠，不到两格
    const env = { state: s, time: R.time, who, snowy: yard && G.Year.look(s) === 'snow' ? yard.x : 0 }, things = H.map.objects.filter(seen).map((o) => { const q = Rm.sprite(o, env); if (o.hop) q.y -= V.hop(o.hop); return q; });
    R.paint(things.filter((q) => q.sort < 0));                // 挂墙上的、铺地上的
    Rm.beam(wg, cam.x, cam.y, s, H.map);
    for (const fn of R.rooms) fn(wg, cam, R.time, false);
    list.push(...things.filter((q) => q.sort >= 0), ...H.map.gates.map(Rm.sill), ...(yard ? Rm.posts(yard, s) : []));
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
    const edge = yard ? yard.x * TILE - cam.x : R.w;
    wg.fillStyle = VOID;                                      // 墙外面一片黑，灯光也漏不出去；院子外头天和草接着往外画了一截，不盖
    wg.fillRect(0, 0, edge, roof); wg.fillRect(0, foot, edge, R.h);
    wg.fillRect(0, 0, left, R.h); if (!yard) wg.fillRect(right, 0, R.w, R.h);
    if (who === 'asleep') snore();
  };
})(globalThis.G = globalThis.G || {});
