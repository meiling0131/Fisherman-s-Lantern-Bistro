// 村子的打扮：地上的时令料、四季的小东西；过节时街灯之间的彩串、门联、广场上摆的，河里的龙舟、海上的月亮、天上的烟花。
// 哪天照哪个节打扮在 G.Fest.dress，时令料长在哪儿在 G.Forage，这里只管画。
(function (G) {
  'use strict';

  const D = (G.Dress = {});
  const A = G.FestArt, TILE = G.TILE, PAL = G.PAL, Px = G.Px;
  const FACE = 335;                              // 小馆的墙面排在哪一层，见 view/lodge.js
  const DOOR = 384;                              // 小馆的门在哪一竖线上（像素）

  // ---------- 彩串 ----------

  const top = (l) => (l.px != null ? { x: l.px, y: l.py, foot: 7 * TILE - 0.5 } : { x: l.x * TILE + 8, y: (l.y + 1) * TILE - 25, foot: (l.y + 1) * TILE - 2 });      // 邻镇的绳子拴在房檐、棚檐上
  const cords = {};
  /** 两根街灯之间的一根绳：微微垂着。 */
  function cord(a, b) {
    const key = `${a.x},${a.y},${b.x},${b.y}`;
    if (cords[key]) return cords[key];
    const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.floor(len / 20)), sag = Math.min(44, len * 0.35), at = (u) => ({ x: G.lerp(a.x, b.x, u), y: G.lerp(a.y, b.y, u) + sag * u * (1 - u) });
    const y0 = Math.min(a.y, b.y) - 1, br = Px.brush(Math.abs(b.x - a.x) + 2, Math.abs(b.y - a.y) + 16), x0 = Math.min(a.x, b.x);
    for (let i = 0; i <= 200; i++) { const q = at(i / 200); br.p(Math.round(q.x - x0), Math.round(q.y - y0), PAL.line); }
    const spots = [];
    for (let i = 0; i < n; i++) spots.push(at((i + 0.5) / n));
    return (cords[key] = { c: br.c, x: Math.round(x0), y: Math.round(y0), spots });
  }
  function strings(add, env, id) {
    const posts = G.map.strung;
    let k = 0;
    for (let i = 1; i < posts.length; i++) {
      const a = top(posts[i - 1]), b = top(posts[i]), s = cord(a, b), foot = Math.min(a.foot, b.foot);      // 照街灯脚下排前后：站在南边的人、台子都在它前头
      add(foot, s.c, s.x, s.y);
      for (const q of s.spots) {
        const c = A.hang(id, k++), sway = Math.round(Math.sin(env.time * 1.4 + k * 1.3) * 1.2);
        add(foot + 0.5, c, Math.round(q.x - c.width / 2) + sway, Math.round(q.y));
      }
    }
  }

  // ---------- 摆在地上的 ----------

  const stand = (add, c, o) => { const y = (o.y + o.h) * TILE; add(y - 1, c, Math.round((o.x + o.w / 2) * TILE - c.width / 2), y - c.height + 1); };

  function wild(add, env) {
    const s = env.state, item = G.Forage.item(s);
    if (!item) return;
    for (const p of G.Forage.spots(s)) {
      const c = item === 'leaf' ? A.pad(p.i) : G.Icons.get(item), bob = item === 'leaf' ? Math.round(Math.sin(env.time * 1.3 + p.i)) : 0;
      add(item === 'leaf' ? -2 : (p.y + 1) * TILE - 3, c, p.x * TILE + 8 - (c.width >> 1), (p.y + 1) * TILE - c.height - 1 + bob);
    }
  }
  /** 门两边：过年贴门联，端午挂艾草。楼盖着的时候才看得见。 */
  function door(add, id) {
    if (!G.Lodge.out || G.map.restaurant.stage === 'A') return;
    const year = id === 'eve' || id === 'newyear';
    if (!year && id !== 'dragon') return;
    for (const side of [0, 1]) {
      const c = year ? A.couplet(side) : A.herbs(), x = DOOR + (side ? 20 : -20);
      add(FACE + 0.03, c, Math.round(x - c.width / 2), FACE - c.height + (year ? 0 : -1), G.Lodge.out);
    }
  }
  function dragonBoat(add, env) {
    const c = A.dragonBoat(Math.floor(env.time * 1.6) % 2), x = (G.Map.riverCenter(23) + 0.5) * TILE;
    add(-3, c, Math.round(x - c.width / 2 - 6 + Math.sin(env.time * 0.7) * 2), Math.round(20.9 * TILE + Math.sin(env.time * 1.1) * 2));
  }

  function things(add, env) {
    const s = env.state, id = G.Fest.dress(s), look = G.Year.look(s), spots = G.map.decor;
    if (!G.Town.at) {
      wild(add, env);
      if (look) stand(add, A.season(look), spots.season);
    }
    if (!id) return;
    strings(add, env, id);
    stand(add, A.piece(id, Math.floor(env.time * (id === 'solstice' ? 6 : id === 'eve' ? 4 : 1)) % 2), spots.fest);
    if (G.Town.at) return;
    door(add, id);
    if (id === 'dragon') dragonBoat(add, env);
  }

  // ---------- 半空和天上的 ----------

  let kite = null;
  function overlay(wg, cam, time) {
    const s = G.state;
    if (G.Town.at || G.Sim.where() === 'two') return;
    // 时令料隔一会儿闪一下，远远就看得见
    for (const p of G.Forage.spots(s)) {
      const t = (time * 0.45 + p.i * 0.37) % 1;
      if (t > 0.22) continue;
      const x = p.x * TILE + 12 - cam.x, y = p.y * TILE + 3 - cam.y, n = t < 0.06 || t > 0.16 ? 1 : 2;
      wg.fillStyle = '#ffffff';
      wg.fillRect(x - n, y, n * 2 + 1, 1); wg.fillRect(x, y - n, 1, n * 2 + 1);
    }
    if (G.Fest.dress(s) !== 'qingming') return;
    if (!kite) kite = Px.scale(G.Icons.get('kite'), 2);
    const f = G.map.decor.fest, x0 = (f.x + 1.5) * TILE - cam.x, y0 = f.y * TILE - 14 - cam.y;
    const x = 25.5 * TILE + Math.sin(time * 0.5) * 26 - cam.x, y = 14.5 * TILE + Math.sin(time * 0.8) * 9 - cam.y;
    wg.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i <= 60; i++) { const u = i / 60; wg.fillRect(Math.round(G.lerp(x0, x, u)), Math.round(G.lerp(y0, y, u) + 26 * u * (1 - u)), 1, 1); }
    wg.drawImage(kite, Math.round(x - 16), Math.round(y - 14));
  }

  /** 中秋夜里，海上一轮月亮的倒影：上半截整的，越往下越被水纹切碎；月亮里有只捣药的兔子。 */
  const RABBIT = ['..x.x...', '..x.x...', '.xxxx...', '.xxxxx..', '..xxxxx.', '..xxxxxx', '..x.xxx.', '.xx.xxxx'];
  function moon(wg, cam, time, k) {
    const cx = Math.round(31 * TILE - cam.x), cy = Math.round(36 * TILE - cam.y), R = 27;
    const line = (y, half, off, a) => { if (half >= 1) { wg.fillStyle = `rgba(255,241,184,${(a * k).toFixed(3)})`; wg.fillRect(Math.round(cx - half + off), Math.round(cy + y), Math.round(half * 2), 1); } };
    for (let y = -R - 9; y <= R + 9; y++) line(y, Math.sqrt((R + 9) * (R + 9) - y * y), 0, 0.07);
    for (let y = -R; y <= R; y++) {
      const low = Math.max(0, (y + 6) / (R + 6)), wave = Math.sin(y * 0.9 - time * 2.4);      // low：离水近的那头碎得厉害
      if (wave < -1 + low * 0.95) continue;
      line(y, Math.sqrt(R * R - y * y) + wave * 3 * low, Math.sin(time * 1.6 + y * 0.4) * 3 * low, 0.9 - 0.25 * low);
    }
    for (let i = 0; i < 12; i++) line(R + 5 + i * 4, 15 - i + Math.sin(time * 2 + i) * 5, Math.sin(time * 1.7 + i * 1.3) * 5, 0.42 * (1 - i / 12));
    wg.fillStyle = `rgba(214,176,92,${(0.55 * k).toFixed(3)})`;
    RABBIT.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === 'x') wg.fillRect(cx - 9 + x * 2, cy - 18 + y * 2, 2, 2); });
  }

  // ---------- 烟花 ----------

  const COLS = { peony: ['#ff6a8a', '#ffb0c4', '#fff2d0'], fish: ['#ff8a3a', '#ffc45a', '#fff2a0'], willow: ['#ffd65a', '#ffe9a0', '#d89a3a'], star: ['#8fe0ff', '#ffffff', '#ff9ad0'], ring: ['#b088ff', '#7af0c0', '#ffffff'] };
  const RISE = 0.95, LAST = 2.6;
  let shells = [];                               // { kind, mark, t, x, y } x、y 是在画面里的几成
  /** 一条鲤鱼的样子，给「锦鲤」用。 */
  const FISH = ['.....xxx.......', '...xxxxxxx....x', '.xxxxxxxxxxx.xx', 'xxoxxxxxxxxxxx.', 'xxxxxxxxxxxxxx.', '.xxxxxxxxxxx.xx', '...xxxxxxx....x', '.....xx........'];
  /** 炸开以后每一点往哪儿飞：[dx, dy, 颜色第几种]，半径 1。big 是画在整个天上，点子多一倍。 */
  function petals(kind, big) {
    const list = [], n = big ? 2 : 1, turn = (r, m, c) => { for (let i = 0; i < m; i++) list.push([r * Math.cos(i * 2 * Math.PI / m), r * Math.sin(i * 2 * Math.PI / m), c]); };
    if (kind === 'fish') FISH.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') for (let k = 0; k < n * n; k++) list.push([(x - 7 + (k % n) / n) / 6.4, (y - 3.5 + Math.floor(k / n) / n) / 6.4, r[x] === 'o' ? 2 : (x + y) % 2]); });
    else if (kind === 'ring') { turn(1, 26 * n, 0); turn(0.55, 16 * n, 1); if (big) turn(0.94, 40, 2); }
    else if (kind === 'star') for (let k = 0; k < 6; k++) for (let i = 0; i < 9 * n; i++) { const a = k * Math.PI / 3, b = i * 6.3 / (9 * n), r = i % 2 ? 0.26 : 0.16; list.push([0.68 * Math.cos(a) + r * Math.cos(b), 0.68 * Math.sin(a) + r * Math.sin(b), k % 3]); }
    else for (let i = 0; i < 54 * n; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / (54 * n)); list.push([r * Math.cos(a), r * Math.sin(a), Math.floor(r * 3) % 3]); }
    return list;
  }
  const PETALS = {};
  /** 在画布上画一朵：t 是升空以后几秒，R 是炸开的半径。整个天空和小窗里都用它。 */
  D.burst = (g, kind, mark, t, x, y, from, R) => {
    const col = COLS[kind], wide = R > 50, dot = wide ? 3 : 2;
    if (t < RISE) {
      const k = t / RISE, h = G.lerp(from, y, 1 - (1 - k) * (1 - k));
      for (let i = 0; i < (wide ? 14 : 7); i++) { g.fillStyle = i ? `rgba(255,214,120,${(0.85 - i * (wide ? 0.06 : 0.11)).toFixed(2)})` : '#ffffff'; g.fillRect(Math.round(x + Math.sin(k * 14 + i) * (i ? 0.8 : 0)), Math.round(h + i * 3), i ? 1 : 2, i ? 2 : 3); }
      return;
    }
    const u = (t - RISE) / (LAST - RISE);
    if (u > 1) return;
    const big = R * [0.42, 0.78, 1][mark], ease = 1 - Math.pow(1 - Math.min(1, u * 1.7), 3), fade = u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1;
    const fall = kind === 'willow' ? 1.1 : 0.22, key = kind + (wide ? '+' : '');
    if (u < 0.16) { g.fillStyle = `rgba(255,248,220,${(0.9 * (1 - u / 0.16)).toFixed(2)})`; const r = big * (0.1 + u); g.fillRect(Math.round(x - r), Math.round(y - r / 3), Math.round(r * 2), Math.round(r * 2 / 3)); g.fillRect(Math.round(x - r / 3), Math.round(y - r), Math.round(r * 2 / 3), Math.round(r * 2)); }
    const tail = kind === 'fish' ? 0 : kind === 'willow' ? 7 : wide ? 5 : 2;                  // 拖着的光尾巴有几节
    for (const [i, p] of (PETALS[key] || (PETALS[key] = petals(kind, wide))).entries()) {
      if (mark === 0 && i % 3) continue;
      if (fade < 1 && (i * 7 + Math.floor(t * 18)) % 5 === 0) continue;                    // 快灭的时候忽明忽暗
      g.fillStyle = col[p[2]];
      for (let k = tail; k >= 0; k--) {
        const e = ease * (1 - k * 0.045), v = Math.max(0, u - k * 0.03);                       // 尾巴是它刚才待过的地方
        g.globalAlpha = fade * (k ? 0.5 * (1 - k / (tail + 1)) : 1);
        g.fillRect(Math.round(x + p[0] * big * e), Math.round(y + p[1] * big * e + fall * big * v * v), k ? dot - 1 : dot, k ? dot - 1 : dot);
      }
    }
    g.globalAlpha = 1;
  };
  D.LAST = LAST; D.RISE = RISE;

  let last = 0;
  function sky(wg, cam, time) {
    const dt = G.clamp(time - last, 0, 0.1), s = G.state, w = wg.canvas.width, h = wg.canvas.height;
    last = time;
    if (!G.Town.at && G.Fest.dress(s) === 'moon' && s.clock > 18) moon(wg, cam, time, G.clamp((s.clock - 18) / 1.5, 0, 1));
    const o = G.map.objects.find((q) => q.act === 'fair');
    if (o && o.ready && !G.Fest.played(s) && G.Sim.where() === 'out') G.Render.remind((o.x + o.w / 2) * TILE, o.y * TILE - 34, G.FestArt.emblem(o.id), true);
    for (const f of shells) {
      f.t += dt;
      const u = f.t - RISE;
      if (u > 0 && u < 0.3) { wg.fillStyle = `rgba(255,236,190,${(0.2 * (1 - u / 0.3) * (1 + f.mark)).toFixed(3)})`; wg.fillRect(0, 0, w, h); }
      D.burst(wg, f.kind, f.mark, f.t, f.x * w, f.y * h, h * 0.96, Math.min(w, h) * 0.3);
    }
    shells = shells.filter((f) => f.t < LAST);
  }

  D.init = () => {
    const R = G.Render;
    R.things.push(things);
    R.overlays.push(overlay);
    R.signs.push(sky);
    G.Town.hear('fest:firework', (e) => shells.push({ kind: e.kind, mark: e.mark, t: 0, x: [0.3, 0.7, 0.5][e.i % 3], y: [0.3, 0.26, 0.34][e.i % 3] }));
    G.bus.on('forage:pick', (e) => { R.float(e.x, e.y - 16, '+' + e.n, { icon: e.item, color: '#e8ffd0', dur: 1.2 }); });
  };
})(globalThis.G = globalThis.G || {});
