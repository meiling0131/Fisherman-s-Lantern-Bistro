// 邻镇会动的画面：街上的过路人、泉眼的热气、炊烟、飘沙、晚霞、星星和极光，还有谁头顶上该冒个气泡。
// 房子、树、镇民画在 art/town.js；人在哪个镇、问过谁了，看 G.Town。
(function (G) {
  'use strict';

  const V = (G.Trip = {});
  const A = G.TownArt, TILE = G.TILE;
  const SKY = 60;                                // 天占最上面多少像素

  function actors(queue) {
    if (!G.Town.at) return;
    for (const c of G.Town.crowd) queue(c.actor, c.look || (c.look = A.stranger(G.Town.at, c.seed)));
  }

  // ---------- 冒烟、热气、飘沙 ----------

  /** 从 (x, y) 往上飘的一缕：n 团，越往上越大越淡。 */
  function plume(wg, cam, time, x, y, n, rise, col, seed) {
    for (let i = 0; i < n; i++) {
      const t = (time * 0.3 + i / n + seed) % 1, size = 2 + Math.floor(t * 5), px = Math.round(x + Math.sin(time * 0.9 + t * 5 + seed * 9) * 3 * t + t * 6 - size / 2) - cam.x, py = Math.round(y - t * rise - size) - cam.y;
      wg.fillStyle = `rgba(${col},${(0.66 * (1 - t)).toFixed(3)})`;
      wg.fillRect(px, py, size, size); wg.fillRect(px + 1, py - 1, Math.max(1, size - 2), size + 2);
    }
  }
  const CHIMNEYS = { sand: [[190, 82, 18]], snow: [[132, 30, 30], [420, 28, 30]] };      // 馕坑、木屋的烟囱：x, y, 飘多高
  let pool = null;                               // 温泉的水面有哪些格
  function steam(wg, cam, time) {
    if (!pool) { pool = []; G.map.hot.forEach((v, i) => { if (v) pool.push([i % G.map.w, Math.floor(i / G.map.w)]); }); }
    pool.forEach(([x, y], i) => {
      if (i % 3) return;
      const t = (time * 0.22 + G.hash2(x, y)) % 1, w = 5 + Math.round(t * 9);
      wg.fillStyle = `rgba(255,255,255,${(0.42 * Math.sin(Math.PI * t)).toFixed(3)})`;
      const px = Math.round(x * TILE + 8 + Math.sin(time * 0.7 + i) * 5 - w / 2) - cam.x, py = Math.round(y * TILE + 8 - t * 20) - cam.y;
      wg.fillRect(px, py, w, 3); wg.fillRect(px + 2, py - 2, w - 4, 7);
    });
  }
  const wrap = (v, n) => ((v % n) + n) % n;
  /** 贴着沙丘吹过去的沙。 */
  function sand(wg, cam, time) {
    const w = wg.canvas.width, h = wg.canvas.height;
    for (let i = 0; i < 16; i++) {
      const gust = 0.5 + 0.5 * Math.sin(time * 0.5 + i * 0.9), len = 5 + i % 4 * 4;
      const x = Math.floor(wrap(i * 91.7 + time * (46 + i % 5 * 9) - cam.x, w + len) - len), y = Math.floor(wrap(i * 57.3 + Math.sin(time * 1.1 + i) * 5 - cam.y, h));
      wg.fillStyle = `rgba(255,238,196,${(0.6 * gust).toFixed(3)})`;
      wg.fillRect(x, y, len, 1);
    }
  }
  function overlay(wg, cam, time) {
    const id = G.Town.at;
    if (!CHIMNEYS[id]) return;                   // 在村里、在海上，都不归这儿画
    CHIMNEYS[id].forEach(([x, y, rise], i) => plume(wg, cam, time, x, y, 5, rise, '250,246,240', i * 0.37));
    if (id === 'snow') steam(wg, cam, time); else sand(wg, cam, time);
    dusk(wg, cam, G.state.clock);
  }

  // ---------- 天上 ----------

  /** 傍晚天边烧起来，入夜褪掉。 */
  function dusk(wg, cam, clock) {
    const k = G.clamp(1 - Math.abs(clock - 18.6) / 1.4, 0, 1), h = SKY - cam.y;
    if (!k || h <= 0) return;
    for (let y = 0; y < h; y += 4) {
      const u = (y + cam.y) / SKY;
      wg.fillStyle = `rgba(${u < 0.45 ? '226,96,120' : '255,150,70'},${(k * (0.16 + 0.4 * u)).toFixed(3)})`;
      wg.fillRect(0, y, wg.canvas.width, 4);
    }
  }
  /** 夜里的天：星星；月牙镇一弯月亮，云顶镇一道极光。 */
  function sky(wg, cam, time, k) {
    const w = wg.canvas.width, W = G.map.w * TILE;
    if (cam.y > SKY) return;
    for (let i = 0; i < 90; i++) {
      const x = Math.floor(G.hash2(i, 41) * W) - cam.x, y = Math.floor(Math.pow(G.hash2(i, 43), 1.5) * 34) - cam.y;
      if (x < 0 || x >= w || y < 0) continue;
      const a = k * (0.55 + 0.45 * Math.sin(time * (1 + G.hash2(i, 47) * 2) + i));
      wg.fillStyle = `rgba(255,252,232,${a.toFixed(3)})`;
      wg.fillRect(x, y, i % 9 === 0 ? 2 : 1, 1);
    }
    if (G.Town.at === 'sand') {
      const cx = 452 - cam.x, cy = 17 - cam.y;
      for (let y = -12; y <= 12; y++) {
        const o = Math.sqrt(Math.max(0, 144 - y * y)), q = Math.sqrt(Math.max(0, 121 - (y + 3) * (y + 3)));      // 外圈一个圆，里头挖掉一个偏右上的圆
        const x0 = -o, x1 = Math.min(o, 5 - q);
        if (o < 1 || x1 <= x0) continue;
        wg.fillStyle = `rgba(255,240,176,${k.toFixed(3)})`;
        wg.fillRect(Math.round(cx + x0), cy + y, Math.max(1, Math.round(x1 - x0)), 1);
      }
      return;
    }
    wg.globalCompositeOperation = 'lighter';
    for (let x = 0; x < w; x += 2) {
      const X = x + cam.x, top = 8 + 7 * Math.sin(X / 58 + time * 0.12) + 4 * Math.sin(X / 23 - time * 0.2), len = 17 + 8 * Math.sin(X / 31 + time * 0.3), a = k * (0.24 + 0.2 * Math.sin(X / 7 + time * 1.1) * Math.sin(X / 90 + time * 0.25));
      if (a <= 0.02) continue;
      for (const [u, c, m] of [[0, '150,90,220', 0.5], [0.3, '70,220,190', 0.9], [0.65, '90,240,150', 1]]) {
        wg.fillStyle = `rgba(${c},${(a * m).toFixed(3)})`;
        wg.fillRect(x, Math.round(top + len * u) - cam.y, 2, Math.ceil(len * 0.36));
      }
    }
    wg.globalCompositeOperation = 'source-over';
  }

  // ---------- 头顶的气泡 ----------

  function signs(wg, cam, time) {
    const id = G.Town.at, s = G.state, R = G.Render;
    if (!G.TOWNS[id]) return;
    const dark = G.clamp((s.clock - 18.6) / 1.4, 0, 1);
    if (dark > 0) sky(wg, cam, time, dark);
    const t = G.TOWNS[id], heard = s.towns[id].heard, can = !s.known[t.dish] && G.Town.have(s, t.fish) >= t.give;
    for (const o of G.map.objects) {
      const x = (o.x + (o.w || 1) / 2) * TILE;
      if (o.act === 'folk' && !heard[t.folk.find((f) => f.id === o.id).axis]) R.remind(x, o.y * TILE - 34, 'chat');
      else if (o.act === 'master' && can) R.remind(x, o.y * TILE - 40, t.dish, true);
      else if (o.act === 'cart' && s.clock >= G.Town.LATE) R.remind(x, o.y * TILE - 26, 'cart', true);
    }
  }

  V.init = () => {
    const R = G.Render;
    R.actors.push(actors);
    R.overlays.push(overlay);
    R.signs.push(signs);
  };
})(globalThis.G = globalThis.G || {});
