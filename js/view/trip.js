// 邻镇会动的画面：街上的过路人、炊烟、温泉的热气、雨点打在水上的圈、晚霞、星星，还有谁头顶上该冒个气泡。各镇自己的（飘沙、月牙、极光）在它的美术文件里。
// 房子、树、镇民画在 art/town.js 和各镇的文件里；人在哪个镇、问过谁了，看 G.Town。
(function (G) {
  'use strict';

  const V = (G.Trip = {});
  const A = G.TownArt, R = G.Render, { TILE } = G;
  const SKY = 60;                                // 天占最上面多少像素

  const SEAT = { left: [10, 0], right: [-10, 0], up: [0, 7], down: [0, 7] };      // 两个人坐在船上，阿舟往旁边挪多少、往上抬多少（像素）；竖着划时他总在远的那头，不挡着她
  function actors(queue) {
    if (!G.Town.at) return;
    for (const c of G.Town.crowd) queue(c.actor, c.look || (c.look = A.stranger(G.Town.at, c.seed)), V.fade && V.fade(c.actor));
    const m = G.Town.mate, p = G.player, him = m && G.Sprites.him(G.state);
    if (!m) return;
    if (!m.aboard || m.own) return queue(m.actor, him, m.own ? R.perch() : m.pose);      // 各滑各的，他坐他那块板；说话时蹲下、跳一下，见 view/together.js
    const [x, z] = SEAT[p.dir], seat = R.perch();
    queue(Object.assign({}, m.actor, { x: p.x + x, y: p.y - (z && 0.05), dir: p.dir, moving: false }), him, Object.assign({}, seat, { z: seat.z + z }));      // 竖着划：排在船后头、她前头，船身、狗都盖不住他
  }

  // ---------- 冒烟、热气 ----------

  /** 从 (x, y) 往上飘的一缕：n 团，越往上越大越淡。 */
  function plume(wg, cam, time, x, y, n, rise, col, seed) {
    for (let i = 0; i < n; i++) {
      const t = (time * 0.3 + i / n + seed) % 1, size = 2 + Math.floor(t * 5), px = Math.round(x + Math.sin(time * 0.9 + t * 5 + seed * 9) * 3 * t + t * 6 - size / 2) - cam.x, py = Math.round(y - t * rise - size) - cam.y;
      wg.fillStyle = `rgba(${col},${(0.66 * (1 - t)).toFixed(3)})`;
      wg.fillRect(px, py, size, size); wg.fillRect(px + 1, py - 1, Math.max(1, size - 2), size + 2);
    }
  }
  let pool = { map: null, at: [] };              // 这张地图上，温泉的水面有哪些格
  function steam(wg, cam, time) {
    const map = G.map;
    if (pool.map !== map) { pool = { map, at: [] }; map.hot.forEach((v, i) => { if (v) pool.at.push([i % map.w, Math.floor(i / map.w)]); }); }
    pool.at.forEach(([x, y], i) => {
      if (i % 3 || !R.onScreen(x * TILE - 6, y * TILE - 16, 30, 34)) return;
      const t = (time * 0.22 + G.hash2(x, y)) % 1, w = 5 + Math.round(t * 9);
      wg.fillStyle = `rgba(255,255,255,${(0.42 * Math.sin(Math.PI * t)).toFixed(3)})`;
      const px = Math.round(x * TILE + 8 + Math.sin(time * 0.7 + i) * 5 - w / 2) - cam.x, py = Math.round(y * TILE + 8 - t * 20) - cam.y;
      wg.fillRect(px, py, w, 3); wg.fillRect(px + 2, py - 2, w - 4, 7);
    });
  }
  /** 铺在人脚底下、夜色还没压下来的：冰里游着的影子，夜里的远景。 */
  function under(wg, cam, time) { const me = A.of(G.Town.at); if (me && me.under) me.under(wg, cam, time); }
  function overlay(wg, cam, time) {
    const me = A.of(G.Town.at);
    if (!me) return;                             // 在村里、在海上，都不归这儿画
    me.smoke?.forEach(([x, y, rise], i) => { if (R.onScreen(x - 8, y - rise - 10, 26, rise + 14)) plume(wg, cam, time, x, y, 5, rise, '250,246,240', i * 0.37); });
    steam(wg, cam, time);
    if (me.over) me.over(wg, cam, time);
    dusk(wg, cam, G.state.clock, me);
  }

  /** 下雨的时候，水面上一圈一圈地起、散。跟着地面走，不粘在屏幕上。 */
  function rings(wg, cam, time) {
    if (!A.of(G.Town.at) || A.sky(G.Town.at) !== '小雨') return;
    const { map } = G, { width: w, height: h } = wg.canvas;
    for (let i = 0; i < 70; i++) {
      const k = time * 0.8 + i * 0.37, n = Math.floor(k), t = k - n, r = 1 + Math.floor(t * 5), low = Math.max(1, r >> 1);
      const x = Math.floor(G.wrap(G.hash2(i, n) * w - cam.x, w)), y = Math.floor(G.wrap(G.hash2(n, i + 90) * h - cam.y, h));
      if (!G.Map.isWater(map, Math.floor((x + cam.x) / TILE), Math.floor((y + cam.y) / TILE))) continue;
      wg.fillStyle = `rgba(235,248,255,${(0.6 * (1 - t)).toFixed(2)})`;
      wg.fillRect(x - r, y, 1, 1); wg.fillRect(x + r, y, 1, 1); wg.fillRect(x - r + 1, y - low, 2 * r - 1, 1); wg.fillRect(x - r + 1, y + low, 2 * r - 1, 1);
    }
  }

  // ---------- 天上 ----------

  /** 晚霞这会儿有多浓，0 到 1。 */
  V.dusk = (clock) => G.clamp(1 - Math.abs(clock - 18.6) / 1.4, 0, 1);
  /** 傍晚天边烧起来，入夜褪掉。天只画到 me.heaven 那么宽的，右边是那一处自己画的。 */
  function dusk(wg, cam, clock, me) {
    const k = V.dusk(clock), h = SKY - cam.y, w = Math.min(wg.canvas.width, (me.heaven || Infinity) - cam.x);
    if (!k || h <= 0 || w <= 0) return;
    for (let y = 0; y < h; y += 4) {
      const u = (y + cam.y) / SKY;
      wg.fillStyle = `rgba(${u < 0.45 ? '226,96,120' : '255,150,70'},${(k * (0.16 + 0.4 * u)).toFixed(3)})`;
      wg.fillRect(0, y, w, 4);
    }
  }
  /** 夜里的天：星星，还有各处自己的：月牙镇一弯月亮，云顶镇一道极光。 */
  function sky(wg, cam, time, k) {
    const w = wg.canvas.width, me = A.of(G.Town.at), n = cam.y > SKY ? 0 : Math.min(G.map.w * TILE, me.heaven || Infinity) / 6.05;
    for (let i = 0; i < n; i++) {                                // 每 544 像素宽的天上撒九十颗
      const x = Math.floor((G.hash2(i, 41) + Math.floor(i / 90)) * 544) - cam.x, y = Math.floor(Math.pow(G.hash2(i, 43), 1.5) * 34) - cam.y;
      if (x < 0 || x >= w || y < 0) continue;
      const a = k * (0.55 + 0.45 * Math.sin(time * (1 + G.hash2(i, 47) * 2) + i));
      wg.fillStyle = `rgba(255,252,232,${a.toFixed(3)})`;
      wg.fillRect(x, y, i % 9 === 0 ? 2 : 1, 1);
    }
    if (me.night) me.night(wg, cam, time, k);
  }

  // ---------- 头顶的气泡 ----------

  function signs(wg, cam, time) {
    const id = G.Town.at, s = G.state;
    if (!G.TOWNS[id]) return;
    const dark = G.clamp((s.clock - 18.6) / 1.4, 0, 1);
    if (dark > 0) sky(wg, cam, time, dark);
    const t = G.TOWNS[id], heard = s.towns[id].heard, can = !s.known[t.dish] && G.Town.have(s, t.fish) >= t.give;
    for (const o of G.map.objects) {
      const x = (o.x + (o.w || 1) / 2) * TILE;
      if (o.act === 'folk' && !G.Outing.wants(s, o.id) && t.folk.some((f) => f.id === o.id && f.axis && !heard[f.axis])) R.remind(x, o.y * TILE - 34, 'chat');
      else if (o.act === 'master' && can) R.remind(x, o.y * TILE - 40, t.dish, true);
      else if (o.act === 'cart' && s.clock >= G.Town.LATE) R.remind(x, o.y * TILE - 26, o.icon || 'cart', true);
    }
  }

  V.init = () => {
    R.actors.push(actors);
    R.under.push(under, rings);
    R.overlays.push(overlay);
    R.signs.push(signs);
  };
})(globalThis.G = globalThis.G || {});
