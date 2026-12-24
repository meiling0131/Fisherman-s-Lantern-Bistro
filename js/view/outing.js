// 外头玩法会动的画面：滑坡（板子、扬起来的沙雪、身后那道印子、往前带的镜头）、挖和采、骑着的脚力、谁有话说，还有明信片怎么从真地图上裁。
// 规则在 places/outing.js，样子在 art/outing.js 和各镇自己的美术文件里。
(function (G) {
  'use strict';

  const V = (G.OutingView = {});
  const R = G.Render, A = G.OutingArt, T = G.TownArt, O = G.Outing, { sx, sy } = R, { TILE, PAL } = G, GOLD = PAL.gold;
  const out = () => G.TOWNS[G.Town.at]?.out;                    // 在村里、在海上没有
  const rnd = (k) => (Math.random() - 0.5) * 2 * k;

  let puffs = [], lines = [], track = [], old = 0;              // 扬起来的；一道道风；身后的印子 [x, y, nx, ny]，滑完又过了几秒
  let owe = 0, shake = 0, flip = false, pop = 0;                // 攒着没扬的；镜头还要抖几秒；脚力脸朝哪边；头顶的数刚跳过
  const ahead = { x: 0, y: 0 };                                 // 镜头往前带多远
  let peek = null;                                              // 新开了一片，镜头送过去看一眼：{ x, y, t }
  const sweep = () => { puffs = []; lines = []; track = []; ahead.x = ahead.y = shake = 0; peek = null; };

  // ---------- 镜头 ----------
  const LEAD = { x: 70, y: 40 }, LOOK = 2.6;
  /** 镜头离主角多远；不用管的时候是 null。 */
  R.lead = (dt) => {
    const r = O.run, p = G.player, look = !r && !peek && O.eye();
    let x = 0, y = 0, k = 2.6;
    if (r) { const at = r.L.at(r.s + 50), far = Math.min(1, r.v / 190); x = at.tx * LEAD.x * far; y = at.ty * LEAD.y * far; }
    else if (peek) {
      if (p.moving || (peek.t += dt) > LOOK) peek = null; else { x = peek.x - p.x; y = peek.y - p.y; k = 3.4; }
    } else if (look) { const wide = R.w / 2 - 20, tall = (R.h - R.inset.top - R.inset.bottom) / 2; x = G.clamp(look.x, -wide, wide); y = G.clamp(look.y, 10 - tall, tall - 34); }      // 眼睛往别处偏，人还得看得见
    const q = 1 - Math.exp(-dt * k);
    ahead.x += (x - ahead.x) * q; ahead.y += (y - ahead.y) * q;
    shake = Math.max(0, shake - dt);
    if (!r && !peek && !look && Math.abs(ahead.x) + Math.abs(ahead.y) < 0.6) { ahead.x = ahead.y = 0; return null; }
    const j = shake > 0 ? Math.sin(shake * 70) * shake * 9 : 0;
    return { x: ahead.x + j, y: ahead.y + j * 0.6 };
  };

  // ---------- 骑着、滑着的人 ----------
  const steed = () => (O.ride && A.of(G.Town.at).steed) || null;
  /** 老板娘这会儿是不是坐着，坐多高；坐着船的，在不在桥底下。 */
  R.perch = () => {
    if (O.run) return A.of(G.Town.at).stand ? { z: 2 } : { sit: true, z: 3 };
    return O.ride ? Object.assign({ sit: true, z: steed() ? steed().seat : 4 }, O.ride.boat && { low: under() }) : null;
  };
  const under = () => O.below(G.player.x, G.player.y);
  const way = (dir) => (dir === 'up' || dir === 'down' ? dir : 'side');
  const flipped = new WeakMap();
  /** 头朝右的那张。 */
  const right = (c) => { if (!flipped.has(c)) flipped.set(c, G.Px.flipX(c)); return flipped.get(c); };

  function carrier(add) {
    const p = G.player, art = A.of(G.Town.at), z = p.z || 0;
    if (p.dir === 'left' || p.dir === 'right') flip = p.dir === 'right';
    if (O.run) {
      const w = way(p.dir), b = art.board(w), c = w === 'side' && flip ? right(b) : b;
      add(p.y - 0.1, c, Math.round(p.x) - (c.width >> 1), Math.round(p.y - z) - c.height + (w === 'side' ? 3 : 5));
    } else if (O.ride) {
      const q = steed(), step = p.moving ? 1 + Math.floor(p.anim * 7) % 4 : 0, c = q ? q.draw(step, way(p.dir)) : A.skiff(way(p.dir)), f = (q || way(p.dir) === 'side') && flip ? right(c) : c;
      add(O.ride.boat && under() ? R.low(p.y - 0.1) : p.y - 0.1, f, Math.round(p.x) - (f.width >> 1), Math.round(p.y) - f.height + (O.ride.boat ? 6 : q && q.low ? q.low(way(p.dir)) : 3));
    }
    if (O.work) shovel(add, p);
  }
  /** 手里的铲子（这一处拿什么挖，就是什么）：举起来，插下去。 */
  function shovel(add, p) {
    const c = G.Icons.get(out().dig.icon || 'shovel'), o = O.work.o, k = G.clamp(O.work.t / 0.36, 0, 1), dig = Math.round(7 * Math.sin(k * Math.PI)), left = o.x * TILE + 8 < p.x + 2;
    add(p.y + 0.2, left ? c : right(c), Math.round(p.x) + (left ? -15 : -1), Math.round(p.y) - 17 - dig);
  }

  // ---------- 坡上 ----------
  /** 一条坡上眼下摆着的，画面里看得见的才给：fn(那一样, x, y, 第几片)。 */
  function course(fn) {
    for (const q of out().slopes) {
      if (!O.isOpen(G.state, q.area)) continue;
      const L = O.trail(q.id), list = O.run && O.run.q === q ? O.run.items : O.course(G.state, q.id);
      list.forEach((it, i) => {
        if (it.off && it.kind !== 'bump' && it.kind !== 'flag') return;
        const at = L.at(it.s), x = at.x + at.nx * it.u, y = at.y + at.ny * it.u;
        if (R.onScreen(x - 40, y - 40, 80, 80)) fn(it, x, y, i, at, q);
      });
    }
  }
  function things(add, env) {
    if (!out()) return;
    const art = A.of(G.Town.at);
    carrier(add);
    course((it, x, y, i, at) => {
      if (it.kind === 'flag') for (const d of [-1, 1]) {
        const c = art.flag(d < 0 ? 0 : 1, it.off, Math.floor(env.time * 6 + i) % 2), px = x + at.nx * d * O.POLE, py = y + at.ny * d * O.POLE;
        add(py, c, Math.round(px) - 2, Math.round(py) + 1 - c.height);
      } else if (it.kind === 'gem') {
        const c = art.gem(art.gems[i % art.gems.length], Math.floor(env.time * 5 + i * 1.3) % 4);
        add(y + 1, c, Math.round(x) - 5, Math.round(y - it.z - 8 + Math.sin(env.time * 3 + i) * 1.2));
      } else if (it.kind === 'rock') { const c = art.rock(i % 3); add(y + 3, c, Math.round(x) - (c.width >> 1), Math.round(y) + 4 - c.height); }
    });
  }
  /** 铺在地上的：坎、印子、悬着的亮片和人的影子。 */
  function floor(wg, cam, time, dt) {
    if (!out()) return;
    const art = A.of(G.Town.at), p = G.player, r = O.run;
    course((it, x, y, i, at, q) => { if (it.kind === 'bump') { const c = A.ridge(art.ridge, at.nx, at.ny, q.w); wg.drawImage(c, sx(x) - (c.width >> 1), sy(y) - (c.height >> 1)); } });
    trail(wg, art, dt);
    course((it, x, y) => { if (it.kind === 'gem') R.ellipse(sx(x), sy(y) + 2, it.z ? 3 : 4, 1, PAL.shadow); });
    if (r) R.ellipse(sx(p.x), sy(p.y), p.z ? 7 : 10, 2, PAL.shadow);
    else if (O.ride && !O.ride.boat) R.ellipse(sx(p.x), sy(p.y), 14, 3, PAL.shadow);
  }
  const KEEP = 16;                                              // 滑完以后，印子还留几秒
  function trail(wg, art, dt) {
    if (!O.run && track.length && (old += dt) > KEEP) track = [];
    if (!track.length) return;
    wg.globalAlpha = G.clamp((KEEP - old) / 4, 0, 1);
    for (const [x, y, nx, ny] of track) {
      if (!R.onScreen(x - 8, y - 8, 16, 16)) continue;
      for (const d of [-5, 5]) {
        wg.fillStyle = art.mark[0]; wg.fillRect(sx(x + nx * d), sy(y + ny * d), 3, 1);
        wg.fillStyle = art.mark[1]; wg.fillRect(sx(x + nx * d), sy(y + ny * d) + 1, 3, 1);
      }
    }
    wg.globalAlpha = 1;
  }
  /** 往后扬：板子底下一直有，拐弯、蹭边的时候甩出去一大片。 */
  function spray(dt) {
    const r = O.run, p = G.player, at = r.L.at(r.s), { dust } = A.of(G.Town.at), last = track[track.length - 1];
    if (r.z) return;
    if (!last || G.dist(last[0], last[1], p.x, p.y) > 3) track.push([p.x, p.y, at.nx, at.ny]);
    const cut = Math.abs(r.du), side = Math.sign(r.du) || 1;
    owe += dt * (24 + cut * 0.9 + (r.rub ? 90 : 0)) * (r.v / 170);
    for (; owe >= 1; owe--) {
      const back = -at.tx * r.v * 0.22 + at.nx * (-side * cut * 0.45 + rnd(16)), up = -at.ty * r.v * 0.22 + at.ny * (-side * cut * 0.45 + rnd(16));
      puffs.push({ x: p.x - at.tx * 8 + at.nx * rnd(7), y: p.y - at.ty * 8 + at.ny * rnd(7) + 1, vx: back, vy: up - 10 - Math.random() * 16, g: 60, t: 0, dur: 0.3 + Math.random() * 0.4, size: Math.random() < 0.35 ? 3 : 2, col: dust[Math.floor(Math.random() * dust.length)] });
    }
    if (r.v > 165 && Math.random() < dt * (r.v - 120) * 0.35) {
      const d = 20 + Math.random() * 90, u = rnd(70), n = 8 + Math.random() * 12;
      lines.push({ x: p.x + at.tx * d + at.nx * u, y: p.y + at.ty * d + at.ny * u, tx: at.tx * n, ty: at.ty * n, t: 0, dur: 0.28 });
    }
  }
  const burst = (n, speed) => { const { dust } = A.of(G.Town.at), p = G.player; for (let i = 0; i < n; i++) puffs.push({ x: p.x + rnd(8), y: p.y + rnd(3), vx: rnd(speed), vy: rnd(speed * 0.4) - speed * 0.35, g: 90, t: 0, dur: 0.35 + Math.random() * 0.3, size: 2, col: dust[i % dust.length] }); };
  function overlay(wg, cam, time, dt) {
    if (!out()) return;
    if (O.run) spray(dt);
    puffs = puffs.filter((q) => (q.t += dt) < q.dur);
    for (const q of puffs) {
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      const n = q.t > q.dur * 0.6 ? q.size - 1 : q.size;
      wg.fillStyle = q.col; wg.fillRect(sx(q.x), sy(q.y), n, n);
    }
    lines = lines.filter((q) => (q.t += dt) < q.dur);
    for (const q of lines) { wg.globalAlpha = 0.5 * Math.sin(Math.PI * q.t / q.dur); R.line(sx(q.x), sy(q.y), sx(q.x + q.tx), sy(q.y + q.ty), '#ffffff'); }
    wg.globalAlpha = 1;
    pop = Math.max(0, pop - dt);
    if (O.run && O.run.chain > 2) {                              // 头顶：连着捡了几片
      const text = String(O.run.chain), p = G.player, x = sx(p.x) - text.length * 2, y = sy(p.y - p.z) - 36 - Math.round(pop * 24);
      for (const [dx, dy, col] of [[-1, 0, PAL.line], [1, 0, PAL.line], [0, -1, PAL.line], [0, 1, PAL.line], [0, 0, GOLD]]) G.Room.digits({ p: (px, py, c) => { wg.fillStyle = c; wg.fillRect(px, py, 1, 1); } }, text, x + dx, y + dy, col);
    }
  }

  // ---------- 头顶的气泡 ----------
  function signs() {
    const d = out(), s = G.state;
    if (!d || O.run) return;
    for (const o of G.map.objects) {
      const x = (o.x + o.w / 2) * TILE, top = o.y * TILE;
      if (o.act === 'folk' && O.wants(s, o.id)) R.remind(x, top - 34, 'chat', true);
      else if (o.act === 'master' && O.wants(s, G.TOWNS[G.Town.at].master.id)) R.remind(x, top - 40, 'chat', true);
      else if (o.act === 'slope' && !O.did(s, 'slope', o.id)) R.remind(x, top - o.tall - 20, 'slide');
      else if (o.act === 'swap' && !O.due(s) && O.offers(s).some((q) => !q.done && !q.short)) R.remind(x, top - (o.tall || 20) - 14, 'gift', true);
      else { const icon = O.marked(s, o); if (icon) R.remind(x, top - o.tall - 14, icon, true); }
    }
  }

  // ---------- 明信片 ----------
  const SHOT = (V.SHOT = { w: 116, h: 76 });
  /** 一处的几张明信片，从真地图上一次裁齐：{ 景: 图片地址 }。她就站在那儿；夜里的景盖一层夜色。 */
  V.shots = (id, list) => {
    const s = G.state, art = T.of(id), here = G.Town.at === id, keep = G.map, map = here ? keep : G.TownMap.build(id, s), look = T.look(id), lay = G.Tiles.plan(map, T.ground(id, look)), env = Object.assign(R.env(look), { who: {} }), res = {};
    G.map = map;                                                // 房子、灯柱照当前地图认是哪一处的
    try {
      for (const q of list) {
        const own = art.cards && art.cards[q.id];
        if (own) { res[q.id] = own(G.Px.brush(SHOT.w, SHOT.h), s).toDataURL(); continue; }      // 自己画的明信片，不从地图上裁
        const b = G.Px.brush(SHOT.w, SHOT.h, true), x = q.at[0] * TILE + 8, y = q.at[1] * TILE + 8, cam = { x: G.clamp(Math.round(x - SHOT.w / 2), 0, map.w * TILE - SHOT.w), y: G.clamp(Math.round(y - SHOT.h * (q.high || 0.62)), 0, map.h * TILE - SHOT.h) };
        const put = (c, px, py) => b.g.drawImage(c, px - cam.x, py - cam.y), near = map.objects.filter((o) => Math.abs((o.x + o.w / 2) * TILE - x) < 130 && Math.abs(o.y * TILE - y) < 130);
        const tx = cam.x >> 4, ty = cam.y >> 4, g = lay(tx, ty, Math.ceil((cam.x + SHOT.w) / TILE) - tx, Math.ceil((cam.y + SHOT.h) / TILE) - ty);
        for (const c of [g.frames[0], g.deck]) if (c) put(c, tx * TILE, ty * TILE);
        Object.assign(env.who, { x, y });
        const her = G.Sprites.char(G.Sprites.her(s))[q.face || 'down'][0], wade = G.Map.isWater(map, ...q.at);      // 站在水里的，下半身看不见
        const queue = near.map((o) => G.Objects.sprite(o, env)).filter(Boolean).concat({ sort: y, c: wade ? G.Px.brush(16, 19).put(her, 0, 0).c : her, x: x - G.Sprites.CHAR_AX, y: y - G.Sprites.CHAR_AY + (wade ? 3 : 0) });
        for (const o of queue.sort((m, n) => m.sort - n.sort)) { b.g.globalAlpha = o.alpha == null ? 1 : o.alpha; put(o.c, Math.round(o.x), Math.round(o.y)); }
        b.g.globalAlpha = 1;
        if (q.night) {
          const dark = G.Px.brush(SHOT.w, SHOT.h, true);
          G.Light.veil(dark.g, SHOT.w, SHOT.h, cam, 0.55, map.lights.concat({ x, y: y - 10, r: 30 }));
          b.g.drawImage(dark.c, 0, 0);
          if (art.night) art.night(b.g, cam, 0, 1);
        }
        res[q.id] = b.c.toDataURL();
      }
    } finally { G.map = keep; }
    return res;
  };

  // ---------- 什么事冒什么 ----------
  V.init = () => {
    const on = G.Town.hear;
    /** 到手了：冒一行字，是料就飞进鱼篓。 */
    const fetch = (e, it, n, name) => { R.float(e.x, e.y - 14, `+${n} ${name}`, { icon: O.icon(it), big: true, color: '#fff6c8', dur: 1.8 }); if (G.ITEMS[it]) G.Fx.bag(it, e.x, e.y); };
    R.things.push(things); R.under.push(floor); R.overlays.push(overlay); R.signs.push(signs);
    for (const evt of ['town:arrive', 'town:back']) on(evt, sweep);
    on('out:go', () => { track = []; old = 0; owe = 0; burst(14, 60); });
    on('out:gem', (e) => { pop = 0.16; R.burst(e.x, e.y - 10, 7, ['#ffffff', ...A.of(G.Town.at).gems[e.n % A.of(G.Town.at).gems.length].slice(1)], 46, 60, 0.4); });
    on('out:hop', () => burst(8, 40));
    on('out:fly', () => burst(18, 70));
    on('out:land', () => { burst(16, 70); shake = 0.12; });
    on('out:bump', () => { burst(20, 80); shake = 0.3; });
    on('out:flag', (e) => R.burst(e.x, e.y - 12, 10, ['#ffffff', GOLD, '#fff6c8'], 56, 40, 0.45));
    on('out:shout', (e) => R.float(e.x, e.y - 38, e.text, { size: 13, color: '#fff6c8', dur: 0.9 }));
    on('out:end', (e) => {
      burst(26, 80); shake = 0.15;
      if (e.say) R.float(e.x, e.y + 6, e.say, { size: 9, color: '#fff6c8', dur: 3.2 });
      R.float(e.x, e.y - 34, `${e.t.toFixed(1)} 秒 · ${e.n}/${e.all}`, { size: 13, color: GOLD, dur: 2.6 });
      if (e.best) R.float(e.x, e.y - 50, '比哪回都好', { color: '#fff6c8', dur: 2.6 });
      Object.keys(e.got).forEach((it, i) => { if (e.got[it]) setTimeout(() => fetch({ x: e.x + 12 * i, y: e.y + 4 }, it, e.got[it], O.name(it)), 500 + i * 160); });
    });
    on('out:hit', (e) => { R.burst(e.x, e.y, 8, A.of(G.Town.at).soil, 40, 130, 0.45); });
    on('out:dug', (e) => {
      R.burst(e.x, e.y - 4, 14, ['#ffd65a', '#fff6c8', ...A.of(G.Town.at).soil], 54, 110, 0.6);
      if (e.all) R.float(e.x, e.y - 18, `${e.name} ${e.have}/${e.all}`, { icon: e.it, big: true, color: GOLD, dur: 2.2 }); else fetch(e, e.it, e.n, e.name);
    });
    on('out:pick', (e) => { fetch(e, e.item, e.n, e.name); burst(4, 30); });
    on('out:earn', (e) => e.got.forEach((q, i) => setTimeout(() => fetch({ x: e.x + 12 * i, y: e.y }, q.it, q.n, q.name), i * 160)));
    on('out:trade', (e) => e.got.forEach((q, i) => R.float(G.player.x, G.player.y - 30 - i * 11, `+${q.n} ${q.name}`, { icon: q.icon, big: true, color: GOLD, dur: 2 })));
    on('out:ride', (e) => { if (O.ride && O.ride.boat) G.Fx.ring(e.x, e.y, 0.5); else burst(8, 40); });
    on('out:shut', (e) => R.float(e.x, e.y - 14, e.text, { dur: 2.4 }));
    on('out:linger', () => { G.Fx.sweep(true); R.float(G.player.x, G.player.y - 34, '掌灯了', { color: GOLD, dur: 2, big: true }); });
    on('out:open', ({ id, area, name }) => {
      const gate = G.TOWNS[id].map.things.find((o) => o.shut === area) || G.TOWNS[id].map.things.find((o) => o.open === area);
      if (!gate) return;
      const x = (gate.x + (gate.w || 1) / 2) * TILE, y = (gate.y + (gate.h || 1)) * TILE;
      peek = { x, y, t: 0 };
      setTimeout(() => { R.burst(x, y - 6, 24, A.of(id).dust, 60, 90, 0.8); R.float(x, y - 24, name, { size: 16, color: GOLD, dur: 2.4 }); }, 700);
    });
  };
})(globalThis.G = globalThis.G || {});
