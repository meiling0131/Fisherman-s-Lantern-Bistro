// 人在海上看见的：水、浪、尾浪、鱼群、灯底下的船和塔、雾，屏幕边上那几颗光点。海图也按像素算坐标，村子嵌在最上头（G.SeaMap.HOME）。
// 船和东西在哪归 places/sea.js 管，长什么样在 art/sea.js，这儿只管摆上去。故事讲完以后，从村里往海上望见的那几点灯也在这儿。
(function (G) {
  'use strict';

  const V = (G.SeaView = {});
  const R = G.Render, { wg, cam, list, inset, sx, sy, onScreen, ellipse } = R, { wrap, PAL, Px, TILE } = G, A = G.SeaArt, M = G.SeaMap, S = G.Sprites;
  const BACK = { x: M.HOME.x * TILE, y: M.HOME.y * TILE };                  // 村子的 (0, 0) 在海图的哪儿
  const EDGE = G.MAP_H * TILE + BACK.y, SHORE = EDGE - 14 * TILE;           // 村子的地图到这一行为止；从这一行往南都是水，浪从这儿画起
  const DIM = 'rgba(8,22,58,0.24)';                                         // 影子落在水上
  /** 每盏灯的船（塔）多高，气泡和话冒在它上头。 */
  V.MAST = { zheng: 60, luo: 50, qian: 112, mo: 64, cai: 76, feng: 126 };

  V.things = [];                              // 海上要按前后排的别的船：fn(add(sort, 画, x, y, 晃), dt, 亮着的灯)，画的格式同 art/sea.js 的船，灯的格式见 fleet

  // ---------- 镜头 ----------
  const lead = { x: 0, y: 0 };                // 往船头多看多少
  let jolt = 0;                               // 磕了礁石，还要晃几秒
  function chase(dt) {
    const p = G.player, top = G.Sea.SPEED[G.state.buildings.dock] * TILE * 1.15, k = 1 - Math.exp(-dt * (p.moving ? 1.5 : 1.1));
    lead.x += (G.clamp(p.vx / top, -1, 1) * R.w * 0.17 - lead.x) * k;
    lead.y += (G.clamp(p.vy / top, -1, 1) * (R.h - inset.top - inset.bottom) * 0.2 - lead.y) * k;
    R.follow(dt, { x: Math.round(lead.x), y: Math.round(lead.y) });         // 取整：船和镜头一起走，不抖
    if (jolt > 0) { jolt = Math.max(0, jolt - dt); cam.x += Math.round(Math.sin(R.time * 70) * jolt * 7); }
  }

  // ---------- 水面 ----------
  /** 拿一张会循环的贴图铺满画面；(ox, oy) 是它在世界里挪了多远，from 是从世界的哪一行往下铺。 */
  function tiled(g, c, ox, oy, from = -1e9) {
    const top = Math.max(0, from - cam.y);
    if (top >= R.h) return;
    g.save(); g.beginPath(); g.rect(0, top, R.w, R.h - top); g.clip();
    for (let y = -wrap(cam.y - oy, c.height); y < R.h; y += c.height) for (let x = -wrap(cam.x - ox, c.width); x < R.w; x += c.width) g.drawImage(c, Math.floor(x), Math.floor(y));
    g.restore();
  }
  /** 底子一块块贴，上头一层横纹。画面外头一圈先画好，一帧画一块。 */
  function water() {
    const n = A.CHUNK, x0 = Math.floor(cam.x / n), y0 = Math.floor(cam.y / n), x1 = Math.floor((cam.x + R.w - 1) / n), y1 = Math.floor((cam.y + R.h - 1) / n);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) wg.drawImage(A.water(x, y, true), x * n - cam.x, y * n - cam.y);
    ahead: for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (!A.water(x, y)) { A.water(x, y, true); break ahead; }
    tiled(wg, A.ripple(R.wave()), 0, 0, EDGE);
  }
  /** 把画面切成 w×h 的格子，画面里的每一格叫一回 fn(i, j)。 */
  function cells(w, h, fn) {
    for (let j = Math.floor(cam.y / h) - 1; j * h < cam.y + R.h; j++) for (let i = Math.floor(cam.x / w) - 1; i * w < cam.x + R.w; i++) fn(i, j);
  }
  /** 水面上动着的几层：涌、云影、浪花、反光、风。w 是风往哪边吹，warm 是晚霞有几成。 */
  function waves(clock, w, warm) {
    const T = R.time, day = clock > 7 && clock < 17.5;
    tiled(wg, A.swell(0), T * (w.x * 7 + 2), T * w.y * 5, SHORE);
    tiled(wg, A.swell(1), T * (w.x * 10 - 2), T * (w.y * 7 + 2), SHORE);
    if (day) for (let i = 0; i < 4; i++) {                                  // 云影
      const x = wrap(i * 383 + T * (w.x * 9 + 1) - cam.x, R.w + 700) - 300, y = wrap(i * 271 + T * w.y * 7 - cam.y, R.h + 520) - 200;
      if (y + cam.y > SHORE - 40) wg.drawImage(A.cloud(i % 3), Math.floor(x), Math.floor(y));
    }
    cells(47, 27, (i, j) => {                                               // 浪花：每格隔一阵冒一道，顺着风推一小段就碎了
      const h = G.hash2(i * 7 + 3, j * 13 + 1), t = T * (0.16 + h * 0.07) + h * 9, n = Math.floor(t), q = (t - n) / 0.72, roll = G.hash2(i + n * 31, j - n * 17);
      if (q > 1 || roll > 0.6) return;
      const x = (i + G.hash2(i + n, j * 3)) * 47 + w.x * q * 15, y = (j + G.hash2(i * 5, j + n)) * 27 + w.y * q * 10;
      if (y > SHORE + 8) wg.drawImage(A.crest(roll < 0.1 ? 2 : roll < 0.32 ? 1 : 0, Math.min(4, Math.floor(q * 5))), sx(x), sy(y));
    });
    const many = (day ? 0.2 : 0.08) + warm * 0.42;
    cells(41, 34, (i, j) => {                                               // 反光：白天零星几点，傍晚一片碎金，夜里只剩一点点
      const h = G.hash2(i * 11 + 5, j * 7 + 2), t = T * 0.9 + h * 13, n = Math.floor(t), q = (t - n) * (3 - warm);
      if (q > 1 || G.hash2(i - n * 13, j + n * 29) > many) return;
      const x = (i + G.hash2(i + n * 3, j)) * 41, y = (j + G.hash2(i, j + n * 5)) * 34;
      if (y > SHORE) wg.drawImage(A.glint(Math.min(3, Math.floor(q * 4))), sx(x), sy(y));
    });
    for (let i = 0; i < 4; i++) {                                           // 风：几缕白丝顺着风跑，跑到头打个小卷。看得出今天往哪边吹
      const t = T * 0.21 + i * 0.27, n = Math.floor(t), q = (t - n) * 2.1;
      if (q > 1) continue;
      const x0 = wrap(G.hash2(n * 5 + i, 7) * 1400 - cam.x, R.w + 80) - 40, y0 = wrap(G.hash2(n * 3 + i, 9) * 1100 - cam.y, R.h), fade = Math.sin(Math.PI * q);
      for (let k = 0; k < 34; k++) {
        const u = 150 * q - k * 2, past = Math.max(0, u - 118), c = past / 9;
        if (u < 0) break;
        const along = u - past * 0.55 + Math.sin(c) * 4, off = Math.sin(u * 0.045 + i * 2) * 4 + (1 - Math.cos(c)) * -5, x = Math.round(x0 + along * w.x - off * w.y), y = Math.round(y0 + along * w.y + off * w.x);
        if (y + cam.y < SHORE) continue;
        wg.fillStyle = `rgba(255,255,255,${(0.34 * fade * (1 - k / 34)).toFixed(3)})`;
        wg.fillRect(x, y, Math.abs(w.x) > 0.5 ? 2 : 1, 1);
      }
    }
  }
  /** 晚霞：水染得发紫，上头暖一点。 */
  function dusk(warm) {
    if (warm <= 0) return;
    for (const [op, base, top, low] of [['multiply', 255, [252, 198, 192], [226, 184, 218]], ['lighter', 0, [48, 18, 4], [28, 8, 18]]]) {
      const g = wg.createLinearGradient(0, 0, 0, R.h), mix = (c) => `rgb(${c.map((v) => Math.round(base + (v - base) * warm)).join()})`;
      g.addColorStop(0, mix(top)); g.addColorStop(1, mix(low));
      wg.globalCompositeOperation = op; wg.fillStyle = g; wg.fillRect(0, 0, R.w, R.h);
    }
    wg.globalCompositeOperation = 'source-over';
  }

  // ---------- 最上头是自家的村子 ----------
  /** 把一整张村子大小的图贴到海图上头。sides：两边的岸照着边上倒过来接，反正多半罩在雾里。 */
  function lay(c, sides) {
    const x = BACK.x - cam.x, y = BACK.y - cam.y;
    wg.drawImage(c, x, y);
    if (sides) for (const e of [x, x + 2 * c.width]) { wg.save(); wg.translate(e, y); wg.scale(-1, 1); wg.drawImage(c, 0, 0); wg.restore(); }
  }
  /** 房子、树、街坊：借陆上那一套，镜头挪过去就行。天黑了返回亮着的灯。 */
  function village(dt, env, dark) {
    const v = G.map.village;
    return G.Town.atHome(() => {
      cam.x -= BACK.x; cam.y -= BACK.y;
      G.Lodge.frame(dt);
      R.objects(v, env, dt, 'sloop');                                       // 她的船开出来了
      G.Folk.residents();
      for (const fn of R.things) fn(R.add, env);
      R.paint(list);
      const lit = dark ? G.Lodge.lights(G.Light.lamps(v)) : [];
      cam.x += BACK.x; cam.y += BACK.y;
      return lit.map((l) => ({ x: l.x + BACK.x, y: l.y + BACK.y, r: l.r }));
    });
  }

  // ---------- 船和鱼 ----------
  const WAKE = 2.3;                           // 尾浪几秒散掉
  const trail = [];                           // 尾浪：{ x, y, ang, k 多浓, t }
  /** 尾浪：船尾往两边散开的两道白沫，中间一道搅碎的水；船头劈开两道浪。 */
  function wake(dt, t) {
    const p = G.player, v = Math.hypot(p.vx, p.vy), cos = Math.cos(t.ang), sin = Math.sin(t.ang), x = p.x - cos * 21, y = p.y - sin * 21, last = trail[trail.length - 1];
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
    if (v < 34) return;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const u = 21 - i * 6 + Math.sin(R.time * 9 + i) * 1.2, w = s * (5 + i * 2.6 + (Math.floor(R.time * 8) + i) % 2);
      wg.fillStyle = `rgba(240,253,255,${(Math.min(1, v / 100) * (0.9 - i * 0.16)).toFixed(3)})`;
      wg.fillRect(sx(p.x + u * cos - w * sin), sy(p.y + u * sin + w * cos * 0.9), 4 - (i >> 1), 1);
    }
  }
  /** 画面里的鱼群，连同底下那片影子多大。 */
  const shoals = (t, pad, fn) => { for (const q of t.shoals) if (onScreen(q.x - 60, q.y - 50, 120, 100)) { const rx = Math.round(q.wide * TILE * 0.9 + pad); fn(q, rx, Math.round(rx * 0.72)); } };
  /** 水底下的鱼群：一片影子，几条鱼；飞鱼躲船的时候跃出水面。 */
  const school = (t) => shoals(t, 10, (q, rx, ry) => {
    const def = G.FISH[q.sp], fade = Math.min(1, q.t / 0.9), run = q.v > def.cruise, art = def.len > 20 ? S.fishGiant : S.fish;
    wg.globalAlpha = fade * 0.8;
    wg.drawImage(A.shade(rx, ry), sx(q.x) - rx, sy(q.y) - ry + 3);
    for (const f of q.fish) {
      if (G.Fight.cur && G.Fight.cur.fish.x === f.x) continue;
      const hop = q.sp === 'flyfish' && run ? Math.max(0, Math.sin(q.t * 4.4 + f.ph * 2) - 0.1) * 15 : 0, up = hop > 1, c = art(q.sp, f.ang, Math.floor(R.time * (def.still ? 1 : run ? 11 : 5) + f.ph) % 2);
      if (up) { wg.globalAlpha = fade; ellipse(sx(f.x), sy(f.y) + 1, 5, 1, 'rgba(8,22,58,0.4)'); }
      else if (f.air) G.Fx.ring(f.x, f.y, 0.45);
      f.air = up;
      wg.globalAlpha = fade * (up ? 1 : 0.74);
      wg.drawImage(c, sx(f.x - c.width / 2), sy(f.y - c.height / 2) - Math.round(hop));
    }
    wg.globalAlpha = 1;
  });
  /** 夜里鱼群微微发亮。画在夜色上头。 */
  function glimmer(t, k) {
    wg.globalCompositeOperation = 'lighter';
    shoals(t, 14, (q, rx, ry) => {
      wg.globalAlpha = k * (0.75 + 0.25 * Math.sin(R.time * 1.8 + q.x)) * Math.min(1, q.t) * 0.62;
      wg.drawImage(A.shade(rx, ry, true), sx(q.x) - rx, sy(q.y) - ry);
      wg.globalAlpha = k * 0.5;
      for (const f of q.fish) { const c = S.fish(q.sp, f.ang, 0); wg.drawImage(c, sx(f.x - c.width / 2), sy(f.y - c.height / 2)); }
    });
    wg.globalAlpha = 1;
    wg.globalCompositeOperation = 'source-over';
  }
  /** 海豚：一起一伏地跃出水面。 */
  function dolphin(q) {
    const { x, y } = q, k = wrap(q.t * 0.85, 1), up = k < 0.62, spray = k < 0.2 ? k / 0.2 : k >= 0.6 && k < 0.9 ? (k - 0.6) / 0.3 : -1;
    if (up) {
      const c = A.dolphin(G.lerp(-0.8, 0.8, k / 0.62), Math.cos(q.ang) >= 0);
      ellipse(sx(x), sy(y) + 3, 11, 3, 'rgba(8,22,58,0.32)');
      list.push({ sort: y + 1, c, x: Math.round(x - c.width / 2), y: Math.round(y - c.height / 2 - Math.sin(k / 0.62 * Math.PI) * 19) });
    } else {
      wg.globalAlpha = 0.4; wg.drawImage(A.shade(15, 8), sx(x) - 15, sy(y) - 8); wg.globalAlpha = 1;
    }
    if (spray >= 0) wg.drawImage(A.splash(spray), sx(x) - 17, sy(y) - 16);
  }
  /** 阿螺在水底下：一串泡泡冒上来。 */
  function bubbles(x, y) {
    for (let i = 0; i < 5; i++) {
      const k = (R.time * 0.5 + i / 5) % 1, r = k < 0.5 ? 1 : 2;
      wg.fillStyle = `rgba(226,250,255,${(0.8 * Math.sin(k * Math.PI)).toFixed(3)})`;
      wg.fillRect(sx(x + Math.sin(i * 2.4 + R.time) * 5), sy(y - k * 11), r, r);
    }
  }
  const TALL = { qian: [30, 94], mo: [26, 38], cai: [26, 44], feng: [34, 42] };      // 有帆、有伞、有塔的：船心往上多高开始是高出来的那截，往两边多宽（像素）
  const thin = {};                            // 高出来的那截现在多实（1 是不透）
  /** 礁石、灯底下的船和塔、漂着的东西、她的船，都排进队里。返回这一帧亮着的灯 [{ x, y, r, foot 光落到水上的哪一行, own 是她船上的 }]。 */
  function fleet(dt, t, s, lit) {
    const T = R.time, p = G.player, k = Math.floor(T * 2) % 2, lamps = [];
    const add = (sort, q, x, y, bob) => list.push({ sort, c: q.c, x: Math.round(x - q.ax), y: Math.round(y - q.ay) + (bob || 0) }), under = (c, x, y) => wg.drawImage(c, sx(x) - (c.width >> 1), sy(y) - (c.height >> 1));
    for (const r of M.ROCKS) {
      const x = r.x * TILE, y = r.y * TILE;
      if (!onScreen(x - 48, y - 60, 96, 90)) continue;
      under(A.foam(Math.round(r.r * TILE + 4), Math.round(r.r * TILE * 0.72 + 4), Math.floor(T * 2.6 + r.v) % 4, true), x, y + 2);
      add(y, A.rock(r.r, r.v), x, y);
    }
    M.LIGHTS.forEach((l, i) => {
      const x = l.x * TILE, y = l.y * TILE, tower = l.id === 'feng', high = TALL[l.id];
      if (!onScreen(x - 130, y - 190, 260, 330) || M.mist(G.map.n, l.x, l.y) > 6) return;
      const bob = tower ? 0 : Math.round(Math.sin(T * 1.2 + i * 2) * 1.2), home = l.id === 'luo' && M.off(l, p.x / TILE, p.y / TILE) < 7;      // 阿螺见人来了才浮上来
      const q = tower ? A.tower(k, lit) : A.vessel(l.id, k, home);
      if (tower) under(A.foam(40, 26, Math.floor(T * 2.2) % 4, true), x, y + 4); else under(A.shade(Math.round(l.r * l.wide * TILE * 1.15 + 8), Math.round(l.r * TILE * 0.8 + 6)), x, y + 5);
      if (l.id === 'luo' && !home) bubbles(x + 16, y + 26);
      const was = thin[l.id] ?? 1, behind = high && p.y < y + 6 && p.y - 4 > y - q.ay && Math.abs(p.x - x) < high[1], a = (thin[l.id] = was + ((behind ? 0.42 : 1) - was) * Math.min(1, dt * 7));
      if (a > 0.98) add(y, q, x, y, bob);
      else {                                                                // 她的船在帆后头、塔后头：高出来的那截变淡，看得见自己
        const cut = q.ay - high[0], part = (y0, h) => Px.brush(q.c.width, h).put(q.c, 0, -y0).c, [top, low] = q.parts || (q.parts = [part(0, cut), part(cut, q.c.height - cut)]);
        list.push({ sort: y, c: top, x: Math.round(x - q.ax), y: Math.round(y - q.ay) + bob, alpha: a }, { sort: y, c: low, x: Math.round(x - q.ax), y: Math.round(y - q.ay) + bob + cut });
      }
      if (lit) for (const e of q.lamps) lamps.push({ x: x + e.x, y: y + e.y + bob, r: e.r * 1.35, foot: y + (tower ? 30 : 12) });
    });
    for (const q of t.things) {
      if (!onScreen(q.x - 40, q.y - 50, 80, 80)) continue;
      if (q.kind === 'dolphin') { dolphin(q); continue; }
      const bob = Math.round(Math.sin(T * 1.9 + q.v) * 1.2), c = q.kind === 'crate' ? A.crate(q.v % 3, k) : q.kind === 'bottle' ? A.bottle(k) : null;
      if (c) { ellipse(sx(q.x), sy(q.y) + 4, 9, 3, DIM); list.push({ sort: q.y, c, x: Math.round(q.x - c.width / 2), y: Math.round(q.y - c.height / 2) + bob, alpha: Math.min(1, q.t / 0.7) }); continue; }
      const b = A.skiff(q.v, k);
      wg.drawImage(A.shade(22, 11), sx(q.x) - 22, sy(q.y) - 7);
      add(q.y, b, q.x, q.y, bob);
      if (lit && b.lamps) for (const e of b.lamps) lamps.push({ x: q.x + e.x, y: q.y + e.y, r: 40, foot: q.y + 9 });
    }
    for (const fn of V.things) fn(add, dt, lamps);
    // 她的船
    const lv = s.buildings.dock, going = Math.hypot(p.vx, p.vy) > 12 && !G.Fight.cur, row = going ? Math.floor(T * (t.dash > 0 ? 9 : lv >= 3 && !p.steer ? 2.4 : 5)) % 4 : -1, bob = going ? 0 : Math.round(Math.sin(T * 1.7) * 1.1);
    const q = A.boat({ lv, ang: t.ang, step: row, her: S.her(s), mate: t.first ? S.OLD_ZHOU : null, food: Math.min(3, Math.ceil(G.Sea.loaded() / G.Sea.room(s) * 3)) }), mine = (e, r, foot) => lamps.push({ x: p.x + e.x - q.ax, y: p.y + e.y - q.ay + bob, r, own: true, foot });
    for (const u of [-15, 0, 14]) wg.drawImage(A.shade(17, 11), sx(p.x + u * Math.cos(t.ang)) - 17, sy(p.y + u * Math.sin(t.ang)) - 8);
    add(p.y, q, p.x, p.y, bob);
    mine(q.lamp, G.Sea.LAMP[lv] * TILE, p.y + 10);
    if (q.fire) mine(q.fire, 24);
    return lamps;
  }

  // ---------- 雾 ----------
  const CELL = 8;                             // 按几像素一格算，再放大抹匀
  // was → n：正从哪一圈退到哪一圈，退了 k 成；at 上回什么时候算的、那时镜头在哪一格；any 画面里有没有雾
  const fog = { n: -1, was: -1, k: 1, mask: null, data: null, layer: null, at: 0, gx: 0, gy: 0, any: false };
  /** 哪儿有雾、多浓：一格一格算好，放在 fog.mask 里。 */
  function thicken(gx, gy, w, h) {
    const open = fog.k * fog.k * (3 - 2 * fog.k), mo = M.light('mo'), d = fog.data.data, T = R.time;
    fog.at = T; fog.gx = gx; fog.gy = gy; fog.any = false;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (gx + i + 0.5) * CELL, y = (gy + j + 0.5) * CELL, tx = x / TILE, ty = y / TILE;
      let m = M.mist(fog.n, tx, ty), a = 0;
      if (open < 1) m = G.lerp(M.mist(fog.was, tx, ty), m, open);
      if (m > 0) a = G.clamp((m + (A.fuzz(x + T * 6, y + T * 2, 44, 5) - 0.5) * 3.4) / 3.6, 0, 1) * Math.min(1, m * 1.6);
      if (a < 0.6) {                                                        // 墨先生那一带，水面上总飘着几缕
        const q = G.clamp((24 - Math.hypot(tx - mo.x, ty - mo.y)) / 9, 0, 1);
        if (q > 0) a = Math.max(a, q * G.clamp((A.fuzz(x + T * 8, y * 2.8 - T * 2, 96, 15) * 0.66 + A.fuzz(x + T * 13, y * 2.6, 34, 25) * 0.34 - 0.48) * 1.9, 0, 0.42));
      }
      if (a > 0.004) fog.any = true;
      d[(j * w + i) * 4 + 3] = a * 255;
    }
    if (fog.any) fog.mask.getContext('2d').putImageData(fog.data, 0, 0);
  }
  /** 先按格子算浓淡，放大抹匀，再盖上一层流动的雾气。讲完一段故事，它退开一圈。它飘得慢，浓淡一秒算十五回就够。 */
  function mist(dt) {
    const n = G.map.n, w = Math.ceil(R.w / CELL) + 2, h = Math.ceil(R.h / CELL) + 2, gx = Math.floor(cam.x / CELL), gy = Math.floor(cam.y / CELL), wide = !fog.mask || fog.mask.width !== w || fog.mask.height !== h, moved = fog.n !== n;
    if (moved) { fog.was = fog.n < 0 ? n : fog.n; fog.k = fog.was === n ? 1 : 0; fog.n = n; }
    fog.k = Math.min(1, fog.k + dt / 3.4);
    if (wide) { fog.mask = Px.make(w, h, true); fog.data = new ImageData(w, h); }
    if (wide || moved || gx !== fog.gx || gy !== fog.gy || R.time - fog.at >= 1 / 15) thicken(gx, gy, w, h);
    if (!fog.any) return;
    fog.layer = R.sheet(fog.layer);
    const g = fog.layer.getContext('2d');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, R.w, R.h);
    tiled(g, A.haze(), R.time * 7, R.time * 2);
    g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true;
    g.drawImage(fog.mask, gx * CELL - cam.x, gy * CELL - cam.y, w * CELL, h * CELL);
    wg.drawImage(fog.layer, 0, 0);
  }

  // ---------- 灯光 ----------
  const BLOOM = Px.halo([[0, '255,196,110', 1], [0.35, '255,150,60', 0.4], [1, '255,130,40', 0]]);
  /** 灯自己亮着的那一团。 */
  function bloom(x, y, r, k) { wg.globalAlpha = k; G.Light.shine(wg, BLOOM(r), sx(x), sy(y)); wg.globalAlpha = 1; }
  /** 灯落在水上的那道光：一截截横条，往下越来越淡。still：一点也不晃。 */
  function gleam(x, y, n, rgb, k, still) {
    for (let i = 0; i < n; i++) {
      const q = 1 - i / n, sway = still ? 0 : Math.sin(R.time * 2.4 + i * 1.7 + x) * (0.8 + i * 0.14), w = Math.max(1, Math.round((still ? 5 : 3.4 + 2.6 * Math.sin(R.time * 2.9 + i * 2.3 + x)) * (0.4 + 0.6 * q)));
      wg.fillStyle = `rgba(${rgb},${(k * q).toFixed(3)})`;
      wg.fillRect(Math.round(sx(x) + sway - w / 2), sy(y) + i * 3, w, i % 3 ? 1 : 2);
    }
  }

  // ---------- 屏幕边上的光点：看不见的那盏灯在哪边 ----------
  const dot = (rgb) => Px.halo([[0, rgb, 0.7], [0.5, rgb, 0.22], [1, rgb, 0]], 2), DOTS = { home: dot('255,214,120'), lit: dot('255,140,60'), dim: dot('255,220,180') };
  // 顶栏、横幅、按钮占着的地方（逻辑像素），光点绕开它们
  const PLATES = ['.chip', '.quest', '.route', '.ev', '.service', '.bottom .btn', '.act-key', '.stick', '.lamp', '.lots-tube', '.homeward'].map((q) => '#hud ' + q).join();
  let points = [], wait = 0;                  // 眼下有哪几盏；再过几秒重新问一回
  let plates = [], shown = {}, spots = [], bowls = [];      // 按钮占着哪儿；每颗光点这一帧画在哪；它们要去的地方；小碗都摆在哪
  function readPlates() {
    const box = wg.canvas.getBoundingClientRect(), at = (v, from) => (v - from) / R.scale;
    plates = [...document.querySelectorAll(PLATES)].map((n) => n.getBoundingClientRect()).filter((r) => r.width).map((r) => [at(r.left, box.left), at(r.top, box.top), at(r.right, box.left), at(r.bottom, box.top)]);
  }
  const covered = (x, y, pad) => plates.some((q) => x > q[0] - pad && y > q[1] - pad && x < q[2] + pad && y < q[3] + pad);
  const crowded = (list, x, y, gap) => list.some((q) => Math.hypot(q.x - x, q.y - y) < gap);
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
  /** 船在晃，灯都跟着晃；家的那颗不晃。等着吃饭的，边上一只小碗。 */
  function pointers(dt, s) {
    if ((wait -= dt) <= 0) { points = G.Sea.points(s); wait = 0.25; readPlates(); }
    const T = R.time, lit = G.Sea.lit(s), x0 = 12, x1 = R.w - 13, y0 = 12, y1 = R.h - 13, me = { x: G.clamp(G.player.x - cam.x, x0 + 20, x1 - 20), y: G.clamp(G.player.y - cam.y, y0 + 20, y1 - 20) }, asking = [];
    spots = []; bowls = [];
    points.forEach((q, i) => {
      const home = q.id === 'home', tx = q.x - cam.x, ty = q.y - 10 - cam.y;
      if (tx > 4 && tx < R.w - 4 && ty > 4 && ty < R.h - 4) { delete shown[q.id]; return; }
      const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, at = berth(me, ux, uy, x0, y0, x1, y1), was = shown[q.id] || at, k = 1 - Math.exp(-dt * 9);
      const now = (shown[q.id] = { x: was.x + (at.x - was.x) * k, y: was.y + (at.y - was.y) * k });
      spots.push(at);
      const x = Math.round(now.x + (home ? 0 : Math.sin(T * 1.7 + i * 2.1) * 2.6)), y = Math.round(now.y + (home ? 0 : Math.cos(T * 1.3 + i * 1.4) * 2.2)), c = A.pointer(Math.atan2(ty - y, tx - x), home, lit);
      wg.globalCompositeOperation = 'lighter'; wg.globalAlpha = home ? 1 : (lit ? 0.72 : 0.42) + (lit ? 0.28 : 0.12) * Math.sin(T * 3.1 + i * 5);
      G.Light.shine(wg, DOTS[home ? 'home' : lit ? 'lit' : 'dim'](home || q.next ? 17 : 13), x, y);
      wg.globalCompositeOperation = 'source-over'; wg.globalAlpha = 1;
      wg.drawImage(c, x - (c.width >> 1), y - (c.height >> 1));
      if (q.next || q.ask) asking.push([at, x, y, ux, uy]);
    });
    for (const [at, x, y, ux, uy] of asking) {
      const free = (v) => v.x > 8 && v.y > 8 && v.x < R.w - 8 && v.y < R.h - 8 && !covered(v.x, v.y, 7) && !crowded(bowls, v.x, v.y, 15) && !crowded(spots.filter((o) => o !== at), v.x, v.y, 13);
      const e = ROUND.map(([a, b]) => ({ x: x - (ux * a - uy * b) * 15, y: y - (uy * a + ux * b) * 14 })).find(free);
      if (!e) continue;
      bowls.push(e);
      wg.drawImage(G.Icons.get('bowlmark'), Math.round(e.x) - 8, Math.round(e.y) - 8);
    }
  }
  /** 灯底下的人要什么：靠近了，头顶冒个气泡，一样一个图标。 */
  function asks(s, t) {
    const high = { zheng: 62, luo: 52, qian: 112, mo: 66, cai: 78, feng: 128 };
    if (G.Sea.lit(s)) for (const o of G.Sea.orders(s)) {
      const l = M.light(o.id), left = o.parts.filter((p) => p.got < p.n), top = l.y * TILE - high[o.id];
      if (!onScreen(l.x * TILE - 20, top - 20, 40, 40)) continue;
      left.forEach((p, i) => {
        const x = sx(l.x * TILE + (i * 2 - left.length + 1) * 12), y = sy(top) + Math.round(Math.sin(R.time * 2.2 + i) * 1.2);
        R.bubble(x, y - 2, o.story, 'ask_' + p.kind);
        if (p.n - p.got > 1) R.badge(x + 9, y + 9, p.n - p.got);
      });
    }
    for (const q of t.things) if (q.kind === 'boat' && !q.fed && q.dish) R.remind(q.x, q.y - 48, G.Icons.has(q.dish) ? q.dish : 'ask_any');
  }

  // ---------- 天上 ----------
  const gulls = [];
  /** 白天有海鸥跟着船飞一段。 */
  function birds(dt, clock) {
    if (clock > 7 && clock < 18 && gulls.length < 2 && Math.random() < dt / 16) {
      const left = Math.random() < 0.5;
      gulls.push({ x: cam.x + (left ? R.w + 20 : -20), y: cam.y + inset.top + Math.random() * R.h * 0.6, v: (left ? -1 : 1) * (34 + Math.random() * 18), up: (Math.random() - 0.5) * 12, ph: Math.random() * 6 });
    }
    for (let i = gulls.length - 1; i >= 0; i--) {
      const q = gulls[i], f = Math.sin(R.time * 0.7 + q.ph) > 0.1 ? [0, 1, 2, 1][Math.floor(R.time * 8 + q.ph) % 4] : 1;
      q.x += q.v * dt; q.y += q.up * dt;
      if (q.x < cam.x - 60 || q.x > cam.x + R.w + 60) { gulls.splice(i, 1); continue; }
      ellipse(sx(q.x) + 6, sy(q.y) + 34, 5, 1, DIM);
      wg.drawImage(A.gull(f, q.v < 0), sx(q.x) - 9, sy(q.y) - 6);
    }
  }
  /** 海上的雨：雨点落在水上，一圈一圈的。 */
  function rain() {
    G.Light.rain();
    for (let i = 0; i < 26; i++) {
      const t = R.time * 1.3 + i * 0.37, n = Math.floor(t), k = t - n, x = Math.floor(wrap(G.hash2(i, n) * 2000 - cam.x, R.w)), y = Math.floor(wrap(G.hash2(n, i) * 2000 - cam.y, R.h)), r = 1 + Math.floor(k * 4);
      wg.fillStyle = `rgba(225,246,255,${(0.6 * (1 - k)).toFixed(3)})`;
      wg.fillRect(x - r, y, 1, 1); wg.fillRect(x + r, y, 1, 1); wg.fillRect(x - (r >> 1), y - 1, r, 1); wg.fillRect(x - (r >> 1), y + 1, r, 1);
    }
  }

  // ---------- 一帧 ----------
  V.draw = (dt) => {
    const s = G.state, t = G.Sea.trip;
    if (!t) return;
    const clock = s.clock, look = G.Year.look(s), sky = G.Year.sky(s), ang = G.Sea.wind(s).ang, env = R.env(look), dark = G.Light.dark(clock) * 1.24, warm = G.clamp(1.25 - Math.abs(clock - 17.8) / 1.35, 0, 1);
    chase(dt);
    water();
    const home = cam.y < EDGE + 8 && R.ground(G.map.village, look);         // 底图和陆上用的是同一张
    if (home) lay(home.frames[R.wave()], true);
    waves(clock, { x: Math.cos(ang), y: Math.sin(ang) }, warm);
    if (home) lay(A.land(home), true);
    school(t);
    wake(dt, t);
    if (home) lay(home.deck);
    const shore = home ? village(dt, env, dark) : [], lamps = fleet(dt, t, s, G.Sea.lit(s));
    R.paint(list);
    G.Water.over(dt);
    G.Fx.draw(dt);
    birds(dt, clock);
    mist(dt);
    if (sky === '小雨') rain(); else if (sky === '飘雪') G.Light.drift('', sky, 12);
    dusk(warm * G.clamp((cam.y + R.h * 0.55 - SHORE) / 340, 0.3, 1));       // 挨着村子淡一点，和岸上的天色接得上
    if (dark) {
      const k = Math.min(1, dark / 0.6), r = G.map.village.restaurant;
      G.Light.night(dark, shore.concat(lamps), false, 0.1);
      glimmer(t, k);
      wg.globalCompositeOperation = 'lighter';
      for (const l of lamps) { bloom(l.x, l.y, l.own ? 15 : 22, 0.5 * k); if (l.foot) gleam(l.x, l.foot, l.own ? 9 : 15, '255,170,80', 0.42 * k); }
      if (home) for (const e of [-78, 78]) gleam((r.ox + r.w / 2) * TILE + BACK.x + e, SHORE - 30, 30, '255,206,110', 0.34 * k, true);      // 自家小馆的窗，落在水上也是稳的
      wg.globalCompositeOperation = 'source-over';
    }
    asks(s, t);
    pointers(dt, s);
  };

  // ---------- 从村里往海上看 ----------
  const FAR = { cai: [6, 43.4], zheng: [18.2, 40.9], qian: [31, 41.7], feng: [39.5, 45.8], luo: [47, 41.2], mo: [60, 43.2] };      // 在村子地图最南边，第几格
  /** 六盏灯的故事都讲完了：天黑以后它们也都亮着。这一刻看得见的叫 fn(影子, x, y 灯在哪, 有几成亮)。 */
  function afar(fn) {
    const s = G.state, T = R.time, k = G.clamp((s.clock - G.Sea.LIT) * 1.6, 0, 1);
    if (k <= 0 || !G.Side.past(s, 'sea9')) return;
    Object.keys(FAR).forEach((id, i) => {
      const [tx, ty] = FAR[id], still = id === 'feng', x = tx * TILE + (still ? 0 : Math.sin(T * 0.11 + i * 2) * 9), y = ty * TILE + (still ? 0 : Math.sin(T * 1.1 + i * 1.7) * 1.4);
      if (onScreen(x - 14, y - 22, 28, 50)) fn(A.speck(id), x, y, k * (still ? (Math.sin(T * 1.4) > -0.55 ? 1 : 0.2) : 0.85 + 0.15 * Math.sin(T * 3 + i * 2)));      // 塔上那盏一明一灭
    });
  }
  /** 船影和塔影，跟河灯一起画。 */
  V.yonder = () => afar((q, x, y, k) => { wg.globalAlpha = Math.min(1, k * 1.2); wg.drawImage(q.c, sx(x - q.x), sy(y - q.y)); wg.globalAlpha = 1; G.Water.lit.push({ x, y, r: 11 * k + 2 }); });
  /** 那几点亮光：画在夜色上头。 */
  function sparks() {
    if (!G.Town.at) afar((q, x, y, k) => { bloom(x, y, 17, 0.85 * k); gleam(x, y + 13, 7, '255,176,90', 0.6 * k); wg.fillStyle = '#fff0c0'; wg.fillRect(sx(x) - 1, sy(y) - 1, 2, 2); });
  }

  // ---------- 海上的动静：冒什么字、溅多少水 ----------
  V.init = () => {
    const on = G.Town.hear, FOAM = PAL.foam, PALE = '#d8f0ff', GOLD = PAL.gold;
    const top = (id) => { const l = M.light(id); return { x: l.x * TILE, y: l.y * TILE - V.MAST[id] }; };
    const coins = (x, y, n) => R.float(x, y, '+' + n, { icon: 'coin', color: '#ffe27a', big: true, dur: 1.8 });
    const over = (up, text, opts) => R.float(G.player.x, G.player.y - up, text, opts);      // 冒在她船上头
    R.signs.push(sparks);
    Px.onLost(() => { fog.mask = fog.layer = null; });

    on('sea:go', () => {
      const p = G.player, r = G.map.village.restaurant, far = G.Sea.trip.first ? 1 : 0.5;
      R.reset(true);
      trail.length = gulls.length = 0; fog.n = -1; wait = jolt = 0; shown = {};
      lead.x = ((r.ox + r.w / 2) * TILE + BACK.x - p.x) * far; lead.y = ((r.oy + 3) * TILE + BACK.y - p.y) * far;      // 镜头从自家小馆慢慢挪到船上
    });
    on('sea:bump', (e) => {
      jolt = 0.34;
      R.burst(e.x, e.y, 14, [FOAM, '#ffffff', '#d7a468'], 52, 120, 0.6);
      G.Fx.ring(e.x, e.y, 0.5);
      R.float(e.x, e.y - 22, e.spill ? '磕着礁石，汤洒了点' : '磕着礁石了', { color: '#ffb48a', dur: 1.6 });
    });
    on('sea:mist', () => over(46, G.SeaLore.MIST, { color: '#e6eef6', dur: 2.4 }));
    on('sea:clear', () => over(60, '雾退开了一圈', { big: true, color: PALE, dur: 3 }));
    on('sea:dash', () => { const p = G.player, a = G.Sea.trip.ang; R.burst(p.x - Math.cos(a) * 22, p.y - Math.sin(a) * 22, 12, [FOAM, '#ffffff', '#bfeef2'], 44, 90, 0.6); });
    on('sea:crate', (e) => {
      const { coins: n, ...rest } = e.got;
      if (n) { coins(e.x, e.y - 14, n); R.burst(e.x, e.y - 4, 10, ['#ffd65a', '#fff6c8', FOAM], 44, 110, 0.6); }
      if (Object.keys(rest).length) R.gather(e.x, e.y, rest);
    });
    on('sea:note', (e) => R.burst(e.x, e.y - 4, 10, [FOAM, '#bfeef2', '#a8f0c0'], 40, 100, 0.6));
    on('sea:sell', (e) => {
      coins(e.x, e.y - 30, e.coins);
      R.float(e.x, e.y - 44, e.hot ? '还烫嘴呢，香！' : '填饱肚子了，多谢！', { icon: e.id, color: '#fff3d6', dur: 2.4 });
      R.burst(e.x, e.y - 12, 8, ['#ff9ab0', '#ffd65a'], 34, 80, 0.7);
    });
    on('sea:dolphin', () => over(48, '海豚带路，跟上！', { big: true, color: PALE, dur: 2 }));
    on('sea:catch', (e) => {
      const name = G.FISH[e.sp].name;
      R.float(e.x, e.y - 8, e.big ? `${e.cm} 厘米的${name}！` : `+1 ${name}`, { icon: e.sp, big: e.big, color: e.big ? GOLD : '#fff6c8', dur: e.big ? 2.4 : 1.1 });
      if (e.record) R.float(e.x, e.y - 20, `新纪录 ${e.cm} 厘米`, { color: GOLD, dur: 1.8 });
      if (!e.left && !e.big && e.n > 3) over(50, `一网打尽 ${e.n} 条！`, { big: true, color: GOLD, dur: 2 });
      G.Fx.ring(e.x, e.y, 0.45);
      R.burst(e.x, e.y, e.big ? 16 : 6, [FOAM, '#bfeef2', '#ffffff'], e.big ? 58 : 34, 120, 0.6);
      G.Fx.bag(e.sp, e.x, e.y, e.big);
    });
    on('sea:lost', (e) => R.float(e.x, e.y - 8, '挣脱了！', { big: true, color: '#ffb48a' }));
    on('sea:sight', (e) => { if (e.first) { const q = top(e.id); R.float(q.x, q.y - 26, '就是那盏灯', { color: GOLD, dur: 2.6 }); } });
    on('sea:fed', (e) => {
      const q = top(e.id), p = G.player;
      coins(p.x, p.y - 40, e.coins);
      if (e.done) R.burst(q.x, q.y + 26, 16, ['#ff9ab0', '#ffd65a', '#fff6c8'], 56, 80, 1);
      if (e.gift) R.gather(p.x, p.y - 12, e.gift);
    });
  };
})(globalThis.G = globalThis.G || {});
