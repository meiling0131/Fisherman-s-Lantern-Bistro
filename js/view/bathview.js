// 温泉馆一帧一帧画的：贴地的院子和水面、热气、落进水里就化的雪、漂着的花瓣红叶和灯、夜里水上的灯影、门匾上的字；动工以前，那块先化雪的地。
// 摆在地上不动的在 art/bathyard.js，水温条、闸门这些在 ui/bathplay.js。晚到的。看不见院子的时候一样都不画。
(function (G) {
  'use strict';

  const V = (G.BathView = {});
  const R = G.Render, A = G.BathArt, B = G.Bath, Px = G.Px, TILE = G.TILE, { wg, cam } = R;
  const X = B.YARD.x * TILE, Y = B.YARD.y * TILE;
  const memo = Px.memo();
  let on = false, look = '', lv = 0;             // 这一帧看不看得见院子；什么季节；几级

  /** 院子里的点换成画面上的。 */
  const at = (x, y) => [Math.round(X + x) - cam.x, Math.round(Y + y) - cam.y];
  const TOPS = [0, 40, 44, 50, 60, 96];          // 几级的院子往上高出多少（像素）
  const seen = () => !G.Town.at && !G.Home.inside && R.onScreen(X - 14, Y - TOPS[lv], 128, 128 + TOPS[lv] + 14);

  // ---------- 贴地的 ----------

  function things(add, env) {
    const s = env.state;
    look = env.look; lv = B.level(s); on = seen();
    if (!on) return;
    if (!lv) { bare(add, s); return; }
    add(-2, A.ground(lv, look), X - A.PAD.l, Y - A.PAD.t);
    B.pools(s).forEach((p, i) => {
      const f = Math.floor(env.time * 4 + i * 3) % A.FRAMES, w = A.water(p.id, f, ''), q = B.tubs[i];
      add(-1.6, w.c, X + w.x, Y + w.y);
      if (q && q.herb && q.tint > 0.02) add(-1.5, A.water(p.id, f, q.herb).c, X + w.x, Y + w.y, q.tint);
    });
    if (lv >= 2) { const c = A.fence(2, look); add(Y + 77, c, X + 64, Y + 78 - c.height); }      // 竹篱池背后的那道篱笆
    lit = lv >= 5 ? G.clamp((G.Light.dark(s.clock) - 0.15) * 3, 0, 1) : 0;
    if (lit) LAMPS.forEach((p, i) => { const [x, y] = drift(p, i, env.time), c = G.Extras.float(Math.floor(env.time * 1.6 + i * 0.7) % 2); add(Y + y, c, X + Math.round(x) - (c.width >> 1), Y + Math.round(y) + 2 - c.height, lit); });
    gate(add, env);
  }
  // 观雪楼盖起来以后，天一黑，大池上漂着三盏河灯，绕开坐人的地方
  const LAMPS = [[61, 35], [63, 56], [79, 51]];
  const drift = ([x, y], i, t) => [x + Math.sin(t * 0.23 + i * 2.1) * 2.6, y + Math.sin(t * 0.4 + i) * 1.4];
  const halo = () => memo('halo', () => { const b = Px.brush(34, 24), q = b.g.createRadialGradient(17, 17, 1, 17, 17, 17); q.addColorStop(0, 'rgba(255,176,84,0.4)'); q.addColorStop(0.45, 'rgba(255,140,60,0.16)'); q.addColorStop(1, 'rgba(255,120,50,0)'); b.g.scale(1, 0.7); b.g.fillStyle = q; b.g.fillRect(0, 0, 34, 34); return b.c; });
  let lit = 0;                                   // 这一帧灯亮了几成
  let shade = 1, last = 0;                       // 门头现在多透明；上一帧的时刻
  /** 门头。人进了院子就变淡，露出底下那两口池子。 */
  function gate(add, env) {
    const p = G.player, inside = p.x > X - 4 && p.x < X + 104 && p.y > Y - 4 && p.y < Y + 127, dt = G.clamp(env.time - last, 0, 0.1), c = A.gate(lv, look, Math.floor(env.time * 1.4) % 4);
    last = env.time;
    shade += G.clamp((inside ? 0.1 : 1) - shade, -dt * 4, dt * 4);
    add(Y + 127, c, X + 56 - (c.width >> 1), Y + 129 - c.height, shade);
  }
  /** 还没动工：冬天那儿的雪先化，绿油油一块；故事讲过，地里冒一缕气；挖开了，一眼小水坑。 */
  function bare(add, s) {
    if (look !== 'snow' && !s.side.seen.spring3) return;
    add(-2, A.patch(look, !!s.side.seen.spring3), X - A.PAD.l, Y - A.PAD.t);
  }

  // ---------- 热气 ----------

  /** 一团热气，r 是多大。 */
  const puff = (r) => memo('puff' + r, () => { const b = Px.brush(r * 2 + 4, r * 2); b.ell(r, r * 1.1, r * 0.92, r * 0.6, '#ffffff').ell(r * 1.5, r * 0.8, r * 0.62, r * 0.56, '#ffffff').ell(r * 0.72, r * 0.72, r * 0.5, r * 0.46, '#ffffff'); return b.c; });
  /** 从 (x, y) 附近（宽 rx、高 ry）往上飘 n 团，up 飘多高，thick 多浓。 */
  function steam(time, x, y, rx, ry, n, up, thick, salt) {
    for (let i = 0; i < n; i++) {
      const h = G.hash2(i, salt), q = G.hash2(salt, i), t = (time * (0.11 + h * 0.06) + q) % 1, r = 3 + Math.round(t * 6 + h * 2), c = puff(r);
      const [px, py] = at(x + (h - 0.5) * 2 * rx + Math.sin(time * 0.7 + i * 1.9) * (2 + t * 5) - r, y + (q - 0.5) * 2 * ry - t * up - r);
      wg.globalAlpha = thick * Math.sin(Math.PI * Math.min(1, t * 1.05));
      wg.drawImage(c, px, py);
    }
    wg.globalAlpha = 1;
  }

  /** 落进池子的雪：碰到水就化，荡开一小圈。 */
  function melt(time, p, n, salt) {
    for (let i = 0; i < n; i++) {
      const u = time * (0.5 + G.hash2(i, salt) * 0.3) + G.hash2(salt, i), k = u % 1, turn = Math.floor(u), a = G.hash2(turn, i + salt) * Math.PI * 2, d = Math.sqrt(G.hash2(i + salt, turn)) * 0.8;
      if (k > 0.5) continue;
      const [x, y] = at(p.x + Math.cos(a) * d * p.rx, p.y + Math.sin(a) * d * p.ry), r = Math.floor(k * 6);
      wg.fillStyle = `rgba(255,255,255,${0.9 - k * 1.7})`;
      if (!r) wg.fillRect(x, y, 2, 1); else { wg.fillRect(x - r, y, 1, 1); wg.fillRect(x + r, y, 1, 1); wg.fillRect(x - (r >> 1), y - 1, r, 1); wg.fillRect(x - (r >> 1), y + 1, r, 1); }
    }
  }
  const FLOAT = { spring: ['#ffc4d4', '#ff9fbe'], autumn: ['#e2502a', '#f0a03a'] };
  /** 水上漂着的花瓣、红叶。 */
  function petals(time, p, n, salt) {
    const cols = FLOAT[look];
    if (!cols) return;
    for (let i = 0; i < n; i++) {
      const a = G.hash2(i, salt) * 6.28 + time * 0.05 * (i % 2 ? 1 : -1), d = 0.3 + G.hash2(salt, i) * 0.52, [x, y] = at(p.x + Math.cos(a) * d * p.rx, p.y + Math.sin(a) * d * p.ry + Math.sin(time * 1.4 + i) * 0.6);
      wg.fillStyle = cols[i % 2]; wg.fillRect(x, y, 2, 1); wg.fillRect(x + (i % 3 ? 0 : 1), y - 1, 1, 1);
      if (look === 'autumn') wg.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  /** 盖在人上头、天黑跟着变暗的：雪、花瓣、热气。 */
  function overlay(g, c, time) {
    if (!on) return;
    if (!lv) { if (G.state.side.seen.spring1) steam(time, 24, 98, G.state.side.seen.spring3 ? 7 : 10, 3, G.state.side.seen.spring3 ? 5 : 2, 34, 0.42, 3); return; }
    const cold = look === 'snow' ? 1.35 : 1, snowy = B.snowing && B.snowing(G.state);
    B.pools(G.state).forEach((p, i) => {
      const q = A.SHAPE[p.id], big = p.id === 'big';
      petals(time, q, big ? 9 : 4, i + 3);
      if (snowy) melt(time, q, big ? 9 : 4, i + 17);
      steam(time, q.x, q.y - 2, q.rx * 0.8, q.ry * 0.6, big ? 9 : 5, 30, 0.3 * cold, i + 5);
    });
    if (lv < 4) for (const [x, y] of [[73, 24], [56, 56], [88, 56]]) steam(time, x, y, 4, 2, 2, 22, 0.3 * cold, x);
  }

  // ---------- 夜里：水上的灯影 ----------

  function night(g, c, time) {
    if (!on || !lv) return;
    const dark = G.Light.dark(G.state.clock);
    if (!dark) return;
    wg.globalCompositeOperation = 'lighter';
    const sat = B.guests.filter((g) => g.st === 'soak').map((g) => g.actor).concat(B.bathing ? [G.player] : []);
    B.pools(G.state).forEach((p, i) => {
      const q = A.SHAPE[p.id];
      for (let k = 0; k < (p.id === 'big' ? 4 : 2); k++) {                // 灯影在水面上一截一截地晃
        const x = q.x + ((k + 0.5) / (p.id === 'big' ? 4 : 2) - 0.5) * q.rx * 1.5; if (sat.some((o) => Math.abs(o.x - X - x) < 9 && Math.abs(o.y - Y - q.y) < 20)) continue;      // 别晃在人脸上
        const a = dark * (0.42 + 0.14 * Math.sin(time * 2.3 + k * 2 + i));
        for (let j = 0; j < 5; j++) { const [px, py] = at(x + Math.sin(time * 1.8 + j * 1.3 + k) * 1.4 - 2, q.y - q.ry * 0.55 + j * 3.4); wg.fillStyle = `rgba(255,190,96,${a * (1 - j * 0.16)})`; wg.fillRect(px, py, 5 - (j % 2), 1); }
      }
    });
    if (lit) LAMPS.forEach((p, i) => { const [x, y] = drift(p, i, time), [px, py] = at(x - 17, y - 15); wg.globalAlpha = lit * (0.86 + 0.14 * Math.sin(time * 3.1 + i * 2)); wg.drawImage(halo(), px, py); });
    wg.globalAlpha = 1; wg.globalCompositeOperation = 'source-over';
  }

  // ---------- 门匾上的字 ----------

  let plate = null, wrote = '';
  /** 匾上的字用网页写：放多大都清清楚楚。人走到门底下，也不挡。 */
  function sign() {
    const s = G.state, show = on && lv > 0 && !G.Panels.isOpen();
    if (!plate) { if (!show) return; plate = document.createElement('div'); plate.className = 'bath-plate'; document.getElementById('fx').before(plate); }
    if (!show) { if (!plate.hidden) plate.hidden = true; return; }
    const text = B.title(s), n = [...text].length, k = R.scale, size = Math.min(lv >= 5 ? 10 : 9, (lv >= 3 ? 38 : 36) / Math.max(3, n)), [x, y] = at(56, 128 - A.GATE[lv] + 0.5), dark = G.Light.dark(s.clock);
    const now = `${text}|${size}|${k}|${lv}|${dark.toFixed(2)}`;
    if (now !== wrote) { wrote = now; plate.textContent = text; plate.style.cssText = `font-size:${size * k}px;color:${lv >= 3 ? '#ffe08a' : '#5a3520'};`; }
    plate.hidden = false;
    plate.style.opacity = (shade * (1 - dark * (lv >= 2 ? 0.25 : 0.8))).toFixed(2);
    plate.style.transform = `translate(${x * k}px,${y * k}px) translate(-50%,-50%)`;
  }

  R.things.push(things);
  R.overlays.push(overlay);
  R.signs.push(night);
  R.signs.push(sign);
  V.seen = () => on;
  V.at = at;
})(globalThis.G = globalThis.G || {});
