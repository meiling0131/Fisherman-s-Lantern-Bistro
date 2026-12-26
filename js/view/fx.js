// 冒出来的东西：飘字、火花、水圈、飞进鱼篓的鱼、进出屋子那一下黑幕；村里的大事小事各冒什么，都登记在这儿（海上的在 view/sea.js）。
// 别处要冒个字、溅点火花，用 G.Render.float / burst / gather。
(function (G) {
  'use strict';

  const E = (G.Fx = {});
  const R = G.Render, { wg, cam, sx, sy, onScreen, lift } = R, PAL = G.PAL, TILE = G.TILE, GOLD = PAL.gold;
  const fg = document.getElementById('fx').getContext('2d');
  const floats = [], marks = [], rings = [], parts = [], catches = [];
  let veil = 0;                               // 黑幕（1 全黑，渐渐揭开）
  let inked = false;                          // 写字那层上有没有字

  /** 没飘完的字、没落地的水花都不要了。dark：画面从一片黑里慢慢亮起来。 */
  E.sweep = (dark) => { for (const a of [floats, marks, rings, parts, catches]) a.length = 0; if (dark) veil = 1; };

  /** 飘字。opts: { color, icon, dur, big, size 字号（逻辑像素） } */
  R.float = (x, y, text, opts) => {
    const o = opts || {};
    floats.push({ x, y, text, color: o.color || '#fff8e8', icon: o.icon, t: 0, dur: o.dur || 1.2, size: o.size || (o.big ? 9 : 7), keep: o.keep });
    if (floats.length > 14) floats.shift();
  };
  const LINE = 14, STEP = 9, TOP = 8;         // 说一句话：一行几个字，行距，离画面顶上多远（逻辑像素；顶上那一排是牌子）
  /** 头顶冒出一句话：长的断在标点后头，叠成几行，末一行在 y；人站在画面边上，字也不出去（keep 是第几行）。opts 跟 R.float 一样，不写 dur 就按长短来。 */
  R.say = (x, y, text, opts) => {
    const rows = [''];
    for (const p of text.match(/[^，。！？；：…]*[，。！？；：…]*[」』]?/g)) { const k = rows.length - 1; if (rows[k] && (rows[k] + p).length > LINE) rows.push(p); else rows[k] += p; }
    rows.forEach((row, i) => R.float(x, y - STEP * (rows.length - 1 - i), row, Object.assign({ dur: 1.7 + text.length * 0.07, keep: i + 1 }, opts)));
  };
  /** 从 (x, y) 迸出 n 点碎屑：speed 多快，grav 往下坠多快，life 飞几秒。 */
  R.burst = (x, y, n, colors, speed, grav, life) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - speed * 0.5, g: grav, t: 0, dur: life * (0.6 + Math.random() * 0.4), col: colors[i % colors.length] });
    }
    if (parts.length > 160) parts.splice(0, parts.length - 160);
  };
  /** 一圈荡开的水，dry 是扬起来的沙。 */
  E.ring = (x, y, dur, dry) => { rings.push({ x, y, t: 0, dur, dry }); };
  /** 一样东西从 (x, y) 飞进鱼篓。 */
  E.bag = (item, x, y, big) => { const b = G.UI.basket(); catches.push({ item, x, y, big, t: 0, dur: 0.625, tx: (b.x + 16) / R.scale, ty: (b.y + 16) / R.scale }); };
  /** 一下子收了好几样：一样一行字，图标飞进鱼篓。got：{ 东西: 件数 }；small 是帮手送来的，字小一点、不溅水花。 */
  R.gather = (x, y, got, small) => {
    Object.keys(got).slice(0, 5).forEach((it, i) => {
      const name = small ? '' : ` ${G.ITEMS[it] ? G.ITEMS[it].name : it === 'wood' ? '木头' : '石头'}`;
      R.float(x, y - 14 - (small ? 9 : 11) * i, `+${got[it]}${name}`, { icon: it, big: !small, color: '#fff6c8', dur: small ? 1.4 : 1.8 });
      if (G.ITEMS[it]) E.bag(it, x + 6 * i - 6, y);
    });
    if (small) return;
    const wet = Object.keys(got).some((it) => G.ITEMS[it]);
    E.ring(x, y, 0.5, !wet);
    R.burst(x, y, 16, wet ? WATER : ['#e6cf9a', '#d7a468', '#cfc6ba'], 46, 120, 0.65);
  };

  // ---------- 画 ----------
  /** 一件件往前走 dt 秒：到点的拿掉，没到的交给 show(它, 走了几成)。 */
  function each(list, dt, show) {
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i];
      q.t += dt;
      if (q.t > q.dur) list.splice(i, 1); else show(q, q.t / q.dur);
    }
  }
  /** 地上、水面上的：脚下的记号、水圈、碎屑。 */
  E.draw = (dt) => {
    each(marks, dt, (m, k) => {
      const r = Math.round(6 - k * 4), x = sx(m.x), y = sy(m.y);
      wg.fillStyle = 'rgba(255,248,232,0.9)';
      for (const ax of [-1, 1]) for (const ay of [-1, 1]) { wg.fillRect(x + ax * r, y + ay * r, 2, 1); wg.fillRect(x + ax * r + (ax > 0 ? 1 : 0), y + ay * r, 1, ay > 0 ? -2 : 2); }
    });
    each(rings, dt, (g, k) => {
      const r = 3 + k * 7;
      wg.fillStyle = `rgba(${g.dry ? '248,233,184' : '240,253,255'},${1 - k})`;
      for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2; wg.fillRect(Math.round(sx(g.x) + Math.cos(a) * r), Math.round(sy(g.y) + Math.sin(a) * r * 0.6), 1, 1); }
    });
    each(parts, dt, (p) => {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      wg.fillStyle = p.col;
      wg.fillRect(sx(p.x), sy(p.y), 1, 1);
    });
  };

  /** 选中的东西四角亮起来；「带我去」的目标上头有个一跳一跳的箭头。 */
  function pointers() {
    const p = G.player, it = p.intent, o = G.Input.focus() || it?.obj || it?.fish, g = G.UI.target;
    if (o) {
      const box = o.act && o.w, tall = box ? o.tall || 0 : 0, x = sx(box ? o.x * TILE : o.x - 9), y = sy(o.box ? o.box[0] : box ? o.y * TILE - tall - lift(o) : o.y - 9), w = box ? o.w * TILE : 18, h = o.box ? o.box[1] - o.box[0] : box ? o.h * TILE + tall : 18;
      wg.fillStyle = '#fff9ca';
      for (const dx of [0, w]) for (const dy of [0, h]) { wg.fillRect(x + dx, y + dy, dx ? -5 : 5, 1); wg.fillRect(x + dx, y + dy, 1, dy ? -5 : 5); }
    }
    if (!g || g.home || p.serve || G.Sim.paused) return;
    const at = g.fish || g, q = g.obj && g.obj.floor === 2 ? { x: at.x, y: at.y - lift(g.obj) } : G.Lodge.spot(at.x, at.y);      // 屋顶盖着、隔着楼板，就指门口、指楼梯
    const up = q.x !== at.x ? 0 : g.customer ? 53 : g.obj ? 14 + (g.obj.tall || 0) : g.light ? G.SeaView.MAST[g.light] + 24 : 10, x = sx(q.x), y = sy(q.y) - up + Math.round(Math.sin(R.time * 5) * 2);
    for (let i = 0; i < 6; i++) {
      wg.fillStyle = PAL.line;
      wg.fillRect(x - 6 + i, y - 6 + i, 13 - i * 2, 2);
      wg.fillStyle = '#ffdc4b';
      wg.fillRect(x - 5 + i, y - 6 + i, 11 - i * 2, 1);
    }
  }
  /** 飘字写在全分辨率那一层，没有字的时候那层一动不动。 */
  function words(dt) {
    if (!floats.length && !inked) return;
    const U = R.unit;
    fg.clearRect(0, 0, fg.canvas.width, fg.canvas.height);
    inked = floats.length > 0;
    fg.textAlign = 'left'; fg.textBaseline = 'middle'; fg.lineJoin = 'round'; fg.imageSmoothingEnabled = false;
    fg.lineWidth = Math.max(2, U * 1.3); fg.strokeStyle = PAL.line;
    each(floats, dt, (f, k) => {
      fg.font = `${Math.round(f.size * U)}px "ZCOOL KuaiLe", "PingFang SC", "Microsoft YaHei", sans-serif`;
      const icon = f.icon && 10 * U || 0, wide = fg.measureText(f.text).width + icon;
      let x = (f.x - cam.x) * U - wide / 2, y = (f.y - cam.y - 16 * (1 - Math.pow(1 - k, 2))) * U;
      if (f.keep && onScreen(f.x - 40, f.y - 60, 80, 90)) { x = G.clamp(x, 3 * U, Math.max(3 * U, fg.canvas.width - wide - 3 * U)); y = Math.max(y, (TOP + STEP * f.keep) * U); }
      fg.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
      if (icon && G.Icons.has(f.icon)) fg.drawImage(G.Icons.get(f.icon), x, y - 5 * U, 9 * U, 9 * U);
      fg.strokeText(f.text, x + icon, y);
      fg.fillStyle = f.color;
      fg.fillText(f.text, x + icon, y);
    });
    fg.globalAlpha = 1;
  }
  /** 盖在最上头的：提示框、箭头、飞进鱼篓的、黑幕、飘字。 */
  E.over = (dt) => {
    pointers();
    each(catches, dt, (c, k) => {
      const x = G.lerp(sx(c.x), c.tx, k), y = G.lerp(sy(c.y), c.ty, k) - 26 * Math.sin(Math.PI * k), w = c.big ? 32 : 16;
      wg.drawImage(G.Icons.get(c.item), Math.round(x) - w / 2, Math.round(y) - w / 2, w, w);
    });
    if (veil > 0) {
      veil = Math.max(0, veil - dt * 2.6);
      wg.fillStyle = `rgba(36,27,44,${veil})`;
      wg.fillRect(0, 0, R.w, R.h);
    }
    words(dt);
  };

  // ---------- 什么事冒什么 ----------
  const WATER = [PAL.foam, '#bfeef2', '#8fe0df'], SPARKS = ['#ffd65a', '#fff6c8'], LOVE = ['#ff9ab0', '#ffd65a'];
  const CHIPS = { tree: [8, ['#d7a468', '#9a6238', '#7fbf5a'], 38, 0.45], rock: [4, ['#c9c4d0', '#8a8496', '#fff8e8'], 34, 0.4] };      // 砍树采石蹦出来的渣：离地多高、颜色、多快、飞几秒
  const TASTE = [['吃不太惯…', '#d8cdbf'], ['还行', '#e8f0c8'], ['挺合口味', '#ffe0a0'], ['跟家里一个味！', GOLD]];      // 外地客人吃完说一句：改良过没有，一听就知道
  const LEFT = { angry: '等太久，不吃了', nothing: '没得点，走了', noSeat: '排不上，走了', wish: '没吃着，下回吧' };
  const hello = {};                           // 街坊 id -> 上次打招呼的时刻

  /** 某个人头顶冒一句话。隔着屋顶、楼板看不见这个人，就不冒。 */
  const say = (a, dy, text, opts) => { if (G.Sim.seen(a)) R.float(a.x, a.y - lift(a) + dy, text, opts); };
  /** 店里的事：隔着屋顶、楼板看不见的时候，换到门口、楼梯口去冒。返回冒在哪儿。 */
  const pop = (at, dy, text, opts) => { const q = G.Lodge.spot(at.x, at.y); R.float(q.x, q.y + dy, text, opts); return q; };
  const chips = (e, n, k) => { const [up, cols, v, life] = CHIPS[e.kind]; R.burst(e.x, e.y - up, n, cols, v * k, 150, life * k); };
  /** 小馆的屋檐上放一排三朵。 */
  const eaves = (cols, v, grav, life) => { const r = G.map.restaurant; for (let i = 0; i < 3; i++) R.burst((r.ox + r.w * (i + 0.5) / 3) * TILE, r.oy * TILE, 14, cols, v, grav, life); };
  const find = (test) => G.map.objects.find(test);
  /** 灶台边人站的地方，往上 up 像素。 */
  const stove = (dx, up) => { const q = G.map.restaurant.stoveStand; return { x: q.x * TILE + dx, y: q.y * TILE - up }; };
  const pot = () => { const o = find((q) => q.kind === 'prep'); return { x: (o.x + 0.5) * TILE, y: o.y * TILE - 10 }; };

  E.init = () => {
    const on = G.Town.hear;                   // 人在镇上时，家里的事不冒字
    on('tap:move', (e) => { marks.length = 0; marks.push({ x: e.x, y: e.y - lift({ floor: G.player.floor, x: e.x, y: e.y }), t: 0, dur: 0.5 }); });
    on('floor', () => { marks.length = 0; });

    // 进屋、出屋、醒来：换了地方，先前的字和水花都收掉
    for (const evt of ['home:enter', 'home:leave', 'home:wake']) on(evt, () => E.sweep(true));
    on('home:wake', (e) => {
      const s = G.state, Y = G.Year, term = Y.term(s), fest = Y.fest(s), { x, y } = R.middle(0.76);
      const line = !term ? '' : s.tale.home ? (fest ? `${fest.name}：${fest.desc}` : '') : G.Story.MORNINGS[Y.of(s) - 1];
      R.float(x, y, `第 ${e.day} 天${term ? ' · ' + term : ''}`, { size: 15, color: GOLD, dur: 3.6 });
      if (line) R.float(x, y + 16, line, { size: 8, color: '#fff6c8', dur: 3.6 });
      if (e.rested) R.float(x, y + (line ? 28 : 16), '睡得足，' + G.Decor.restText(s), { color: '#d8f0ff', dur: 3.6 });
    });

    // 镇上
    on('town:hello', (e) => R.float(e.x, e.y - 30, e.text, { color: '#fff3d6', dur: 2.2 }));
    on('town:pet', (e) => {
      if (e.n) R.float(e.x, e.y - 22, `驮来一包${G.ITEMS[e.item].name} +${e.n}`, { icon: e.item, big: true, color: '#fff6c8', dur: 2.2 });
      R.float(e.x, e.y - 34, '♥', { color: '#ffbc92', big: true });
      R.burst(e.x, e.y - 16, 8, LOVE, 36, 80, 0.7);
    });
    on('town:buy', (e) => E.bag(e.item, G.player.x, G.player.y - 14));
    on('town:soak', (e) => { R.float(e.x, e.y - 30, '浑身暖洋洋，今天走路快两成', { color: '#d8f0ff', big: true, dur: 2.8 }); R.burst(e.x, e.y - 12, 14, ['#ffffff', '#dff6f2'], 30, -20, 1.4); });
    on('branch:open', () => {
      const o = find((q) => q.act === 'branch'), x = (o.x + o.w / 2) * TILE, y = o.y * TILE;
      R.float(x, y - 40, '分店开张！', { icon: 'lantern', big: true, color: GOLD, dur: 3 });
      for (const dx of [-26, 0, 26]) R.burst(x + dx, y - 14, 14, ['#ffd65a', '#ff8a5a', '#fff6c8', '#8fd6d0'], 60, 80, 1.3);
    });

    // 抓鱼
    on('splash', (e) => {
      E.ring(e.x, e.y, 0.45, !e.water);
      if (e.water) R.burst(e.x, e.y, 7, WATER, 34, 120, 0.5);
      else R.burst(e.x, e.y, 6, [PAL.sand[0], PAL.sand[2], '#fff8e8'], 26, 80, 0.45);
    });
    on('fish:caught', (e) => {
      const { name, tier } = G.FISH[e.sp], rare = tier === 3 || G.Events.only(e.sp);
      if (e.big) {
        R.float(e.x, e.y - 8, `${e.cm} 厘米的大${name}！`, { icon: e.sp, big: true, color: GOLD, dur: 2.2 });
        R.burst(e.x, e.y - 4, 16, ['#ffd65a', '#fff6c8', PAL.foam], 58, 110, 0.8);
      } else if (e.run && !rare) R.float(e.x, e.y - 6, '+' + e.n, { icon: e.sp, color: '#fff6c8', dur: 0.9 });
      else R.float(e.x, e.y - 6, (rare ? '稀有！' : `+${e.n} `) + name, { icon: e.sp, big: rare, color: rare ? GOLD : '#fff6c8' });
      if (e.record) R.float(e.x, e.y - 20, `新纪录 ${e.cm} 厘米`, { color: GOLD, dur: 1.8 });
      E.bag(e.sp, e.x, e.y, e.big);
    });
    on('fish:escaped', (e) => R.float(e.x, e.y - 6, e.big ? '挣脱了！' : e.hand ? '滑走了' : `叉不住${G.FISH[e.sp].name}`, { color: '#ffb48a', big: !!e.big }));
    on('fish:toobig', (e) => R.float(e.x, e.y - 6, `${G.FISH[e.sp].name}要用鱼叉`, { color: '#ffb48a' }));
    on('run:bonus', (e) => {
      R.float(e.x, e.y - (e.streak ? 18 : 34), e.streak ? `连抓 ${e.streak} 条，多送一条！` : '一条没漏，多送一条！', { icon: e.sp, color: GOLD, dur: 1.6 });
      R.burst(e.x, e.y - 4, 10, ['#ffd65a', PAL.foam], 48, 110, 0.6);
    });
    on('trap:haul', (e) => { const o = G.Sim.nearTrap(); R.gather((o.x + 0.5) * TILE, (o.y + 0.5) * TILE, e.got); });

    // 砍树采石、收菜、完工
    on('node:hit', (e) => { const o = find((q) => q.act === e.kind && q.id === e.idx); if (o) o.shake = 0.18; chips(e, 5, 1); });
    on('resident:chop', (e) => {
      const o = find((q) => q.act === e.kind && q.x === Math.floor(e.x / TILE) && q.y === Math.floor(e.y / TILE));
      if (o && !o.depleted) o.shake = 0.18;
      if (onScreen(e.x - 8, e.y - 8, 16, 16)) chips(e, 3, 0.85);
    });
    on('site:hit', (e) => { if (onScreen(e.x - 8, e.y - 8, 16, 16)) R.burst(e.x, e.y - 8, 3, ['#ecc48a', '#d9c7a8', '#fff6c8'], 30, 150, 0.35); });      // 工匠敲一下，蹦几点木屑
    on('node:done', (e) => R.float(e.x, e.y - 12, '+' + e.amount, { icon: e.kind === 'tree' ? 'wood' : 'stone', big: true, dur: 1.4 }));
    on('garden:harvest', (e) => { const g = G.map.plots.garden; R.float((g.x + g.w / 2) * TILE, (g.y + 1) * TILE, '+' + e.amount, { icon: 'veg', color: '#d8f5b0', big: true, dur: 1.5 }); R.gather((g.x + g.w / 2) * TILE, (g.y + 2) * TILE, e.more, true); });
    on('build:done', (e) => {
      const { x, y } = G.Town.at ? { x: G.player.x, y: G.player.y - 24 } : G.Works.siteAt(e.id);      // 人在外镇给它加急的：那座楼不在这张图里，字冒在自己头上
      R.float(x, y - 22, G.doneText(e.id, e.level), { color: '#ffe27a', big: true, dur: 2.4 });
      R.burst(x, y - 12, 18, ['#ffd65a', '#fff6c8', '#f08a6a', '#8fd46a'], 60, 110, 0.9);
    });

    // 客人
    on('guest:hello', ({ customer: c, again }) => say(c.actor, -48, c.guest.name + (again ? '：我又来啦！' : '：' + c.guest.wish), { dur: 2 }));
    on('wish:new', ({ customer: c, id }) => say(c.actor, -50, `专程来吃${G.RECIPES[id].name}！`, { color: GOLD, dur: 2.4 }));
    on('customer:want', ({ customer: c, hint }) => { if (hint) say(c.actor, -50, G.Orders.HINTS[hint], { dur: 1.8 }); });
    on('customer:swap', ({ customer: c, id }) => say(c.actor, -50, id ? `那来份${G.RECIPES[id].name}` : '那换一道', { color: '#ffd9a0', dur: 1.8 }));
    on('customer:soup', ({ customer: c, amount }) => say(c.actor, -50, `先喝碗汤 +${amount}`, { icon: 'big_soup', color: '#ffe0b0', dur: 1.6 }));
    on('customer:served', ({ customer: c }) => {
      const a = c.actor, best = c.special || c.fine, word = c.home ? '' : c.special ? '就想吃这口！' : c.fine ? '太香了！' : c.fresh ? '好新鲜！' : '';
      say(a, -22, word ? '♥ ' + word : '♥', { color: best ? GOLD : '#ffbc92' });
      if (best && G.Sim.seen(a)) R.burst(a.x, a.y - 8, 7, SPARKS, 34, 90, 0.6);
    });
    on('flavor:ate', ({ customer: c, star, extra }) => {
      const a = c.actor;
      say(a, -44, TASTE[star][0] + (extra ? ` 多给 ${extra}` : ''), { icon: star ? 'star' : '', color: TASTE[star][1], big: star === 3, dur: 2.2 });
      if (star === 3 && G.Sim.seen(a)) R.burst(a.x, a.y - lift(a) - 24, 10, ['#ffd65a', '#fff6c8', '#ff9ab0'], 40, 70, 0.8);
    });
    on('customer:left', (e) => { if (LEFT[e.reason]) pop(e.customer.actor, -26, LEFT[e.reason], { color: '#ffb0a0', dur: 1.8 }); });
    on('coins', (e) => {
      const q = pop(e, -22, '+' + e.amount, { icon: 'coin', color: '#ffe27a', big: true, dur: 1.5 });
      R.burst(q.x, q.y - 14, 6, ['#ffd65a', '#fff6c8', '#e8a92e'], 30, 110, 0.5);
    });
    on('combo', (e) => pop(e, -38, `连上 ${e.n} 单`, { big: e.n >= 5, color: e.n >= 5 ? '#ff9a3c' : '#ffd9a0', dur: 1.1 }));

    // 灶上、老汤锅
    on('wok:done', (e) => {
      const best = e.grade === 2, q = pop(stove(8, 22), 0, `${G.RECIPES[e.id].name} ×${e.n + e.extra}`, { icon: e.id, big: true, color: best ? GOLD : '#fff6c8', dur: 2 });
      if (best) R.burst(q.x, q.y + 6, 16, ['#ffd65a', '#fff6c8', '#ff9a3c'], 56, 90, 0.9);
    });
    on('dish:cooked', (e) => pop(stove(0, 26), 0, G.RECIPES[e.id].name + (e.n > 1 ? ` ×${e.n}` : '') + ' 好了', { icon: e.id, color: '#fff6c8', dur: 1.6 }));
    on('pot:new', () => { const q = pot(); R.float(q.x, q.y - 10, '老汤锅送来了！', { icon: 'pot', big: true, color: GOLD, dur: 2.6 }); R.burst(q.x, q.y, 14, ['#fff8e8', '#ffd65a', '#ffe0a0'], 44, 70, 1); });
    on('pot:done', (e) => pop(pot(), -8, `鱼汤 ×${e.n}`, { icon: G.Pot.DISH, color: '#fff6c8', dur: 1.6 }));

    // 渔火、鱼宴、请柬、货船
    on('glow:on', () => eaves(['#ffd65a', '#ff9a3c', '#fff6c8'], 70, 60, 1.3));
    on('feast:medal', (e) => {
      say(G.player, -52, `${G.THEMES[e.theme].name} · ${G.Feast.MEDALS[e.medal]}！`, { icon: 'plaque' + e.medal, big: true, color: GOLD, dur: 2.8 });
      eaves(['#ff6a5a', '#ffd65a', '#fff6c8', '#8fd46a'], 66, 80, 1.2);
    });
    on('book:done', (e) => {
      const icon = ['coins', 'wood', 'stone'].find((k) => e.note[k]);
      R.float(e.x, e.y - 40, `谢礼 +${e.note[icon]}`, { icon: icon === 'coins' ? 'coin' : icon, big: true, color: GOLD, dur: 2.4 });
      R.burst(e.x, e.y - 20, 14, ['#ffd65a', '#fff6c8', '#8fd46a'], 50, 90, 0.9);
    });
    on('boat:deliver', (e) => {
      const p = G.player, got = [['coin', e.coins, '#ffe27a'], ['wood', e.wood, '#f2e2c0'], ['stone', e.stone, '#f2e2c0']].filter((q) => q[1]);
      got.forEach(([icon, n, color], i) => say(p, -26 - 12 * i, '+' + n, { icon, big: true, color, dur: 1.9 }));
      R.burst(p.x - 14, p.y - 6, 10, ['#d7a468', '#ffd65a', '#fff6c8'], 40, 110, 0.7);
    });
    on('boat:full', () => say(G.player, -66, '满载！', { icon: 'boat', big: true, color: GOLD, dur: 2.4 }));

    // 馋猫
    on('cat:wait', (e) => pop(e, -18, '喵…', { color: '#ffe0b0', dur: 1.8 }));
    on('cat:steal', (e) => pop(e, -18, `叼走了${G.RECIPES[e.id].name}！`, { icon: e.id, color: '#ffb0a0', dur: 2 }));
    on('cat:shoo', (e) => pop(e, -18, '喵呜！', { color: '#ffb48a' }));
    on('cat:fed', (e) => { const q = pop(e, -18, `喵～ 亲密度 ${e.n}/${e.need}`, { icon: 'heart', color: '#ffd0d8', dur: 2 }); R.burst(q.x, q.y - 10, 6, ['#ff9ab0', '#ffc4d0'], 30, 50, 0.8); });
    on('cat:home', (e) => { const q = pop(e, -18, '住下不走啦！', { icon: 'heart', color: GOLD, big: true, dur: 2.4 }); R.burst(q.x, q.y - 8, 12, LOVE, 44, 80, 0.9); });

    // 一年的故事：捎话的客人坐下说一句；心愿做成；他点灯、搭话
    on('tale:hello', ({ customer: c, text }) => say(c.actor, -50, text, { color: GOLD, dur: 2.6 }));
    on('tale:hope', (e) => {
      const p = G.player;
      G.Story.HOPES.filter((h) => e.ids.includes(h.id)).slice(0, 4).forEach((h, i) => say(p, -46 - 13 * i, h.text, { icon: 'lotus', big: true, color: GOLD, dur: 2.8 }));
      R.burst(p.x, p.y - lift(p) - 26, 20, ['#ffb0c4', '#ffd65a', '#fff6c8'], 62, 70, 1.3);
    });
    on('tale:lamp', (e) => { R.float(e.x, e.y - 30, '点上了', { icon: 'lantern', big: true, color: GOLD, dur: 2.2 }); R.burst(e.x, e.y - 22, 10, SPARKS, 40, 40, 1); });
    on('tale:chat', (e) => R.say(e.x, e.y - 30, e.text, { color: '#d8f0ff' }));
    // 点到街坊：头顶冒出名字和在做什么
    on('resident:tap', (e) => {
      const r = e.resident;
      if (hello[r.id] && R.time - hello[r.id] < 1.6) return;      // 连着点不重复冒
      hello[r.id] = R.time;
      R.float(e.x, e.y - 30, `${r.name}：${e.text}`, { color: '#fff3d6', dur: 1.6 });
    });
  };
})(globalThis.G = globalThis.G || {});
