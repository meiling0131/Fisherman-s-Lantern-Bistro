// 水里和河上的：鱼、鱼汛的白浪、河灯、来去的货船；还有出手的范围圈、飞着的鱼叉、跟大鱼较劲的那根绳（在海上也用）。
(function (G) {
  'use strict';

  const W = (G.Water = {});
  const R = G.Render, { wg, list, sx, sy, onScreen, ellipse } = R, S = G.Sprites, PAL = G.PAL, TILE = G.TILE;
  W.sail = null;                              // 货船正在路上：{ t 走了几秒, out 是不是开走, cargo 装了几箱 }
  W.lit = [];                                 // 这一帧水上亮着的灯：{ x, y, r }

  // ---------- 鱼 ----------
  const twinkles = [];                        // 这一帧看得见的大个头
  /** 鱼汛里的鱼一跳一跳地跃出水面；落水时溅一下。返回这会儿离水面多高（像素）。 */
  function leap(f) {
    const h = Math.sin(R.time * 5 + f.phase * 2) - 0.35;
    if (h > 0) { f.air = true; return Math.max(1, Math.round(h * 13)); }
    if (f.air) { f.air = false; R.burst(f.x, f.y, 4, [PAL.foam, '#ffffff'], 26, 120, 0.4); G.Fx.ring(f.x, f.y, 0.45); }
    return 0;
  }
  const edged = new WeakMap();
  /** 描一圈亮边：稀罕的鱼一共没几条，混在寻常的鱼里也要一眼认得出。 */
  const edge = (c) => { if (!edged.has(c)) edged.set(c, G.Px.outline(c, '#fff2a6')); return edged.get(c); };
  /** water：水里的当场就画；不是的话是沙滩上的，跟人和东西一起排前后。 */
  W.fish = (water) => {
    for (const f of G.fish) {
      const land = G.Fishing.onLand(f);
      if (land === water || !onScreen(f.x - 18, f.y - 18, 36, 36) || (G.Fight.cur && G.Fight.cur.fish === f)) continue;      // 正在拉的那条由 fight 画
      const alpha = Math.min(1, f.age / 0.8) * (f.out ? Math.max(0, f.fade) : 1), shell = f.sp === 'clam' || f.sp === 'crab', cos = Math.cos(f.ang), sin = Math.sin(f.ang);
      const beat = Math.floor(R.time * (shell ? 8 : f.mode === 'flee' || f.run ? 11 : f.mode === 'cruise' ? 5 : 1.6) + f.phase) % 2, step = shell && f.mode === 'pause' ? 0 : beat;
      const rare = !!(f.run && f.run.slow), turn = Math.floor(R.time * 1.2 + f.phase);
      let c = !shell ? (f.big ? S.fishGiant : S.fish)(f.sp, f.ang, step) : f.big ? S.shellGiant(f.sp, step) : f.sp === 'clam' ? S.clam() : S.crab(step);
      if (f.big) twinkles.push(f);
      if (land) { list.push({ sort: f.y, c, x: Math.round(f.x - c.width / 2), y: Math.round(f.y - c.height / 2), alpha }); continue; }
      const hop = f.run && !shell ? leap(f) : 0;
      if (rare) {
        c = edge(c);
        if (f.ripple !== turn && !f.out && !G.Fishing.hidden(f)) { f.ripple = turn; G.Fx.ring(f.x, f.y, 0.6); }      // 走一段荡一圈水纹
      }
      if (hop) ellipse(sx(f.x), sy(f.y) + 1, 4, 1, PAL.shadow);
      else if (f.run && !shell) {                               // 鱼汛里的鱼赶得急，身后拖着白浪
        const back = f.def.len * 0.7 + 2, bx = f.x - cos * back, by = f.y - sin * back, k = 3 + Math.floor(R.time * 9 + f.phase) % 3;
        wg.fillStyle = `rgba(240,253,255,${0.75 * alpha})`;
        for (const s of [1, -1]) wg.fillRect(sx(bx - sin * 3 * s), sy(by + cos * 3 * s), 2, 1);
        wg.fillRect(sx(bx - cos * k), sy(by - sin * k), 2, 1);
      }
      const deep = G.map.terrain[Math.floor(f.y / TILE) * G.map.w + Math.floor(f.x / TILE)] === G.T.DEEP;
      wg.globalAlpha = alpha * (shell ? 0.85 : hop || rare ? 1 : deep ? 0.78 : 0.94);
      wg.drawImage(c, sx(f.x - c.width / 2), sy(f.y - c.height / 2) - hop);
      wg.globalAlpha = 1;
    }
  };
  /** 大个头身边一闪一闪的亮点，远远就认得出来。 */
  function twinkle() {
    for (const f of twinkles) for (let i = 0; i < 3; i++) {
      const t = R.time * 1.1 + i / 3 + f.phase, k = t % 1, a = f.phase * 3 + i * 2.4 + Math.floor(t) * 1.7, x = sx(f.x + Math.cos(a) * 11), y = sy(f.y + Math.sin(a) * 8), r = k < 0.5 ? 2 : 1;
      if (k > 0.8) continue;
      wg.fillStyle = k < 0.5 ? '#fffbe0' : PAL.gold;
      wg.fillRect(x - r, y, r * 2 + 1, 1); wg.fillRect(x, y - r, 1, r * 2 + 1);
    }
    twinkles.length = 0;
  }

  // ---------- 河面 ----------
  const ROWS = [21, 24, 16, 27, 14, 20, 12, 25, 9, 17, 28, 7];      // 河灯在第几行：一盏一盏往外排，先亮离小馆近的
  const LIT = 17.5;                                                 // 几点以后放河灯
  /** 做成几桩心愿，傍晚以后河上就漂着几盏灯；元宵和中秋整条河都是。 */
  W.lamps = () => {
    const s = G.state, T = R.time, f = G.Year.fest(s), n = s.clock < LIT ? 0 : f && f.clear ? ROWS.length : G.Tale.count(s), skiff = G.Tale.night && G.map.objects.find((o) => o.kind === 'skiff');
    W.lit.length = 0;
    if (skiff) W.lit.push({ x: (skiff.x + 1) * TILE, y: skiff.y * TILE, r: 46 });      // 他船头那盏灯
    for (let i = 0; i < n; i++) {
      const row = ROWS[i], x = (G.Map.riverCenter(row) + 0.5 + (i % 2 ? 1.75 : -1.75)) * TILE + Math.sin(T * 0.5 + i * 2.1) * 3, y = (row + 0.5) * TILE + Math.sin(T * 0.8 + i) * 1.5;
      W.lit.push({ x, y, r: 26 });
      if (!onScreen(x - 8, y - 8, 16, 16)) continue;
      const c = G.Extras.float(Math.floor(T * 5 + i) % 5 === 0);
      wg.globalAlpha = Math.min(1, (s.clock - LIT) * 3 + 0.2);
      ellipse(sx(x), sy(y) + 4, 7, 2, 'rgba(255,214,120,0.35)');
      wg.drawImage(c, sx(x) - (c.width >> 1), sy(y) - (c.height >> 1));
      wg.globalAlpha = 1;
    }
  };
  /** 鱼汛经过的水面：一道道白浪往前赶。 */
  W.rush = () => {
    const run = G.Events.run;
    if (!run) return;
    wg.fillStyle = `rgba(240,253,255,${0.55 * Math.min(1, run.t, (run.dur - run.t) / 2)})`;
    for (let i = 0; i < 30; i++) {
      const k = (i * 0.618) % 1, len = 3 + (i % 3) * 2, sea = run.kind === 'sea', row = sea ? 30.6 + 1.7 * k : 9 + ((i * 0.6 + R.time * 2.7) % 18);
      const x = (sea ? 11 + ((i * 0.9 + R.time * 3.4) % 26) : G.Map.riverCenter(row) + 0.9 + 1.8 * k) * TILE, y = (row + 0.5) * TILE, w = sea ? len : 1, h = sea ? 1 : len;
      if (onScreen(x, y, w, h)) wg.fillRect(sx(x), sy(y), w, h);
    }
  };
  const SAIL = 5.5;                           // 货船从海上撑到渡口要几秒
  const FROM = 37;                            // 从哪一行露面
  /** 走到第 k 成（0 在海上，1 靠了岸）时，船身中心在哪。先顺着河道，快到了再拐进水湾。 */
  function course(k, berth) {
    const y = G.lerp(FROM * TILE, berth.y, k), row = y / TILE - 0.5, turn = G.clamp((27.5 - row) / 3.5, 0, 1);
    return { x: G.lerp(G.Map.riverCenter(row) * TILE + 30, berth.x, turn * turn * (3 - 2 * turn)), y };
  }
  W.boat = (dt) => {
    const q = W.sail, t = q && (q.t += dt) / SAIL;
    if (!q || t >= 1) { W.sail = null; return; }
    const dock = G.map.objects.find((o) => o.kind === 'dock'), at = course(q.out ? 1 - t * t : 1 - (1 - t) * (1 - t), { x: (dock.x - 0.5) * TILE, y: (dock.y - 0.5) * TILE });
    const c = G.Objects.boat(q.cargo, Math.floor(q.t * 2.4) % 2, q.out), x = Math.round(at.x - c.width / 2), y = Math.round(at.y - c.height / 2 + Math.sin(R.time * 2));
    list.push({ sort: y + c.height - 2, c, x, y });
    const stern = q.out ? y + 2 : y + c.height - 3;           // 船尾拖着两道白浪
    wg.fillStyle = 'rgba(240,253,255,0.8)';
    for (let i = 0; i < 4; i++) {
      const d = (2 + i * 4 + (Math.floor(R.time * 8) % 3)) * (q.out ? -1 : 1);
      wg.fillRect(sx(at.x - 5 - i * 2), sy(stern + d), 5 - i, 1); wg.fillRect(sx(at.x + 2 + i * 2), sy(stern + d), 5 - i, 1);
    }
  };

  // ---------- 出手 ----------
  const TURN = Math.PI * 2, NOTCH = 9;        // 虚线每转过一节，中间分几张画
  /** 出手范围圈：转动的虚线，底下垫一道暗色，沙地和水面上都看得清。刚出过手时从头补起，补满了才能再出手。 */
  function ring() {
    const r = G.Sim.ring();
    if (!r) return;
    const p = G.player, tool = G.tool(G.state), charge = 1 - p.cooldown / tool.cooldown, size = Math.ceil(r) + 2, dashes = Math.max(8, Math.round((TURN * r) / 9)), cx = sx(p.x), cy = sy(p.y);
    const near = p.cooldown <= 0 && G.Fishing.nearest(p.x, p.y, r, (f) => !G.Fishing.hidden(f) && f.def.tier <= tool.tier), at = Math.floor(((R.time * 0.35 * dashes) / TURN) * NOTCH) % NOTCH;
    const c = R.stamp(`ring:${r}:${at}:${near ? 1 : 0}`, size * 2, size * 2, (b) => {
      const n = Math.ceil(TURN * r * 1.3);
      for (const [col, low] of [['rgba(58,36,52,0.38)', 1], [near ? '#95ff92' : '#fff8da', 0]]) for (let i = 0, last = ''; i < n; i++) {
        const a = (i / n) * TURN, x = Math.round(size + Math.cos(a) * r), y = Math.round(size + Math.sin(a) * r);
        if (Math.floor((a / TURN) * dashes * 2 + (at / NOTCH) * 2) % 2 || last === x + ',' + y) continue;
        last = x + ',' + y;
        b.p(x, y + low, col);
      }
    });
    if (charge < 1) { wg.save(); wg.beginPath(); wg.moveTo(cx, cy); wg.arc(cx, cy, size + 2, 0, TURN * Math.max(0, charge)); wg.clip(); }
    wg.drawImage(c, cx - size, cy - size);
    if (charge < 1) wg.restore();
  }
  /** 飞着的鱼叉；徒手抓的是三点水光。 */
  function spears() {
    for (const q of G.spears) {
      const k = q.dur > 0 ? Math.min(1, q.t / q.dur) : 1, dx = q.x1 - q.x0, dy = q.y1 - q.y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, x = q.x0 + dx * k, y = q.y0 + dy * k, lv = G.state.buildings.workshop;
      if (q.hand) { wg.fillStyle = '#fff8e8'; for (const e of [-3, 0, 3]) wg.fillRect(Math.round(sx(x) + uy * e), Math.round(sy(y) - ux * e), 2, 2); continue; }
      R.line(sx(x - ux * 10), sy(y - uy * 10), sx(x - ux * 2), sy(y - uy * 2), lv === 1 ? '#d8cf78' : '#d7a468');
      R.line(sx(x - ux * 2), sy(y - uy * 2), sx(x + ux), sy(y + uy), lv >= 4 ? '#bfe6f6' : '#eef0f4');
    }
  }
  let thrash = 0;                             // 再过几秒溅一回水
  /** 拉大鱼：鱼被一点点拖近，绳子随拉力变色，它发力时乱甩、溅水花。 */
  function fight(dt) {
    const c = G.Fight.cur;
    if (!c) return;
    const f = c.fish, p = G.player, T = R.time, wild = c.phase === 'surge', near = G.clamp((c.pull - 30) / 70, -0.25, 1) * 0.62, shake = wild ? 3 : c.phase === 'warn' ? 1.4 : 0.6;
    const x = G.lerp(f.x, p.x, near) + Math.sin(T * 31) * shake, y = G.lerp(f.y, p.y, near) + Math.cos(T * 27) * shake, hx = sx(p.x + (p.dir === 'left' ? -5 : p.dir === 'right' ? 5 : 0)), hy = sy(p.y - 9);
    const ang = Math.atan2(y - p.y, x - p.x) + Math.sin(T * (wild ? 24 : 9)) * (wild ? 0.7 : 0.3), step = Math.floor(T * (wild ? 16 : 7)) % 2, q = S.FISH_ART[f.sp] ? S.fishGiant(f.sp, ang, step) : S.shellGiant(f.sp, step);
    R.line(hx, hy + 1, sx(x), sy(y) + 1, 'rgba(58,36,52,0.5)');
    R.line(hx, hy, sx(x), sy(y), c.tension > 75 ? '#ff5a3c' : c.tension > 45 ? '#ffc44d' : '#fff8e8');
    wg.drawImage(q, sx(x - q.width / 2), sy(y - q.height / 2));
    if ((thrash -= dt) > 0) return;
    thrash = wild ? 0.07 : 0.3;
    R.burst(x, y, wild ? 4 : 2, [PAL.foam, '#bfeef2', '#ffffff'], wild ? 46 : 24, 130, 0.5);
    if (wild) G.Fx.ring(x, y, 0.4);
  }
  /** 画在人和东西上头的。 */
  W.over = (dt) => {
    twinkle();
    if (!G.Fight.cur) ring();
    spears();
    fight(dt);
  };

  W.init = () => {
    G.Town.hear('boat:come', () => { W.sail = { t: 0, out: false, cargo: 0 }; });
    G.Town.hear('boat:leave', () => { W.sail = { t: 0, out: true, cargo: G.Objects.cargo(G.state) }; });
  };
})(globalThis.G = globalThis.G || {});
