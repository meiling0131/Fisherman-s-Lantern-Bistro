// 把「一亩三分地」画到村里：土和田埂一张底，荒草和作物一行一张，跟人按前后排；水渠、暖棚、鸡、夜里的小动物、帮着拔的人；干活时溅起来的、冒出来的字。
// 规则在 village/farm.js，画在 art/farm.js，提示和面板在 ui/farm.js。
(function (G) {
  'use strict';

  const V = (G.FarmView = {});
  const F = G.Farm, A = G.FarmArt, R = G.Render, Px = G.Px, TILE = G.TILE;
  const COLS = F.AT.w, ROWS = F.AT.h, X = F.AT.x * TILE, Y = F.AT.y * TILE, W = COLS * TILE, H = ROWS * TILE;
  const HEAD = 24;                             // 一行的画比格子高出多少：长得最高的那样也放得下
  const LOOK = 0.4;                            // 隔多久看一眼，长大了没有（秒）
  const FEET = 7;                              // 人走在一行当中：挡得住自己这行的，挡不住前头那行的
  const MANY = 5;                              // 熟了这么多格，田上头冒个气泡

  // ---------- 土和作物：变了才重画 ----------
  let soil = null, rows = [];                  // 五行作物的画
  let drawn = [];                              // 上回画的是什么样：头一个是土，后头五个是五行
  let next = 0;                                // 几时再看一眼
  let ripe = 0, most = '';                     // 熟了几格，最多的是哪样
  let stir = null, tread = -1;                 // 人刚走进去的那一格，叶子晃一晃：{ i, until }；踩着的是第几格

  const DIRS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
  /** 翻过的土：开了的那几垄里，清干净了的格子。 */
  const tilled = (s, x, y) => { const i = F.index(x, y); return i >= 0 && F.free(s, i) && !(s.farm.land[i] > 0); };

  function paintSoil(s, look) {
    const g = soil.getContext('2d');
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < F.N; i++) {
      if (look[i] === '.') continue;
      const c = F.at(i), x = (c.x - F.AT.x) * TILE, y = (c.y - F.AT.y) * TILE;
      g.drawImage(A.soil((c.x + c.y * 3) % 4, look[i] === 'w'), x, y);
      const mask = DIRS.reduce((m, [dx, dy, bit]) => m + (tilled(s, c.x + dx, c.y + dy) ? 0 : bit), 0);
      if (mask) g.drawImage(A.edge(mask), x, y);
    }
  }
  /** 第 r 行。cells 每格一小段：'草|石|空' 或者「作物 长到哪步」；sway 是正晃着的那一列，往哪边偏。 */
  function paintRow(r, cells, look, beds, sway) {
    const c = rows[r], g = c.getContext('2d'), put = (img, x) => g.drawImage(img, x, c.height - img.height);
    g.clearRect(0, 0, c.width, c.height);
    cells.forEach((q, k) => {
      const x = TILE + k * TILE + (sway && sway[0] === k ? sway[1] : 0), h = G.hash2(k * 7 + r, 13);
      if (q === 'grass') put(A.weed(Math.floor(h * 4), look), x);
      else if (q) { const [id, step] = q.split(' '); put(A.crop(id, +step, h > 0.5 ? 1 : 0), x); }
    });
    if (beds < F.BEDS) for (const k of [beds * 2, COLS]) put(A.fence('v', r & 1), TILE + k * TILE - 3);
  }
  function fresh(s, env) {
    if (!soil) { soil = Px.make(W, H, true); rows = [...Array(ROWS)].map(() => Px.make(W + 2 * TILE, TILE + HEAD, true)); drawn = []; next = 0; stir = null; }
    const p = G.player, on = F.index(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
    if (on !== tread) { tread = on; if (on >= 0 && !stir && F.stage(s, on) > 0) stir = { i: on, until: env.time + 0.28, swing: 0 }; }
    const beds = F.beds(s), rain = s.daily.weather === '小雨', f = s.farm, at = stir && stir.until > env.time ? stir.i : -1;
    if (env.time >= next || env.time < next - LOOK) {
      next = env.time + LOOK;
      const n = {};
      ripe = 0;
      const look = f.land.map((left, i) => (left > 0 || !F.free(s, i) ? '.' : rain || (f.bed[i] && f.bed[i].wet > 0) ? 'w' : 'd')).join('');
      if (drawn[0] !== look) { drawn[0] = look; paintSoil(s, look); }
      for (let r = 0; r < ROWS; r++) {
        const cells = [...Array(COLS).keys()].map((k) => {
          const i = r * COLS + k, b = f.bed[i], step = F.stage(s, i);
          if (step === 4) { ripe++; n[b.id] = (n[b.id] || 0) + 1; }
          return f.land[i] > 0 ? (F.wild(i) === 'grass' ? 'grass' : '') : step < 0 ? '' : b.id + ' ' + step;
        }), key = [env.look, beds, cells.join()].join('|');
        if (drawn[r + 1] !== key) { drawn[r + 1] = key; paintRow(r, cells, env.look, beds); }
      }
      most = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '';
    }
    if (at >= 0) {                              // 走过去带起来的：只重画那一行，晃完再画正
      const r = Math.floor(at / COLS), swing = Math.floor(env.time * 14) % 2 ? 1 : -1, was = drawn[r + 1];
      if (stir.swing !== swing) { stir.swing = swing; const [look, n, cells] = was.split('|'); paintRow(r, cells.split(','), look, +n, [at % COLS, swing]); }
    } else if (stir) { const r = Math.floor(stir.i / COLS), [look, n, cells] = drawn[r + 1].split('|'); paintRow(r, cells.split(','), look, +n); stir = null; }
  }

  // ---------- 鸡 ----------
  const YARD = { x0: (F.COOP.x - 0.6) * TILE, x1: (F.COOP.x + 2.8) * TILE, y0: (F.COOP.y + 2.15) * TILE, y1: (F.COOP.y + 2.85) * TILE };
  const hens = [];                             // { v 哪种毛色, x, y, dir, f 什么样子, t 还这样多久, to 走去哪 }
  const LAID = [[4, 1], [12, 2], [20, 1]];     // 没捡的蛋摆在哪
  function coop(add, s, dt) {
    const lv = F.lv(s, 'coop'), up = s.clock >= 6.3 && s.clock < 19.5, eggs = s.daily.farm.eggs;
    if (!lv) return;
    while (hens.length < lv + 1) hens.push({ v: hens.length % 3, x: G.lerp(YARD.x0, YARD.x1, Math.random()), y: G.lerp(YARD.y0, YARD.y1, Math.random()), dir: 'left', f: 0, t: 0, to: null });
    if (up) for (const q of hens) {
      q.t -= dt;
      if (q.to) {
        const d = Math.hypot(q.to.x - q.x, q.to.y - q.y), v = Math.min(1, 18 * dt / (d || 1));
        q.dir = q.to.x < q.x ? 'left' : 'right'; q.x += (q.to.x - q.x) * v; q.y += (q.to.y - q.y) * v; q.f = Math.floor(q.t * -8) & 1;
        if (d < 1) { q.to = null; q.f = 0; q.t = 0.6; }
      } else if (q.t <= 0) {
        if (Math.random() < 0.45) { q.to = { x: G.lerp(YARD.x0, YARD.x1, Math.random()), y: G.lerp(YARD.y0, YARD.y1, Math.random()) }; q.t = 0; } else { q.f = [0, 2, 2, 3][Math.floor(Math.random() * 4)]; q.t = 0.4 + Math.random(); }
      }
      const c = A.hen(q.v, q.dir, q.f);
      add(q.y, c, Math.round(q.x - c.width / 2), Math.round(q.y - c.height + 1));
    }
    if (eggs > 0) LAID.slice(0, Math.ceil(eggs / 3)).forEach(([x, y]) => add((F.COOP.y + 2) * TILE + y, A.egg(), F.COOP.x * TILE + x, (F.COOP.y + 2) * TILE - 6 + y));
  }

  // ---------- 拔大个头：拔一下，来一个帮手，一个拽着一个 ----------
  const CREW = [['laozhou', '来，搭把手'], ['erniu', '使劲！'], ['doubao', '嘿——哟！'], ['cat', '喵！']];
  const APART = 11, STAY = 1.6;                // 一个挨着一个，隔多少像素；拔完过多久散（秒）
  let crew = 0, till = 0, tug = 0;             // 来了几个；到几时散；这一下拔到几时
  const helper = (id) => G.DaysArt.look(G.DayLore.CAST[id]).sprite;
  function haulers(add, env) {
    if (env.time >= till) { crew = 0; return; }
    const p = G.player, side = p.dir === 'left' ? 1 : p.dir === 'right' ? -1 : 0, away = p.dir === 'up' ? 1 : p.dir === 'down' ? -1 : 0, lean = env.time < tug ? 2 : 0;
    for (let k = 0; k < crew; k++) {
      const x = p.x + side * (APART * (k + 1) + lean) + (side ? 0 : (k % 2 ? 7 : -7)), y = p.y + away * (6 * (k + 1) + lean);
      const c = CREW[k][0] === 'cat' ? G.Extras.cat('walk', lean ? 1 : 0, p.dir === 'left') : helper(CREW[k][0])[p.dir][lean ? 1 : 0];
      add(y, c, Math.round(x - c.width / 2), Math.round(y - c.height + 2));
    }
  }

  // ---------- 麻雀，见 village/birds.js ----------
  const PERCH = 6;                             // 落在菜尖上，离地多高
  /** 落着的一下一下啄；换地方划一道弧；飞走的越飞越高。 */
  function sparrows(add, env) {
    for (const b of G.Birds.list) {
      const u = Math.min(1, b.t / b.dur), sit = b.st === 'sit', far = b.st === 'off', left = sit ? b.i % 2 > 0 : far ? b.side < 0 : b.x < b.fx;
      const x = sit ? b.x : far ? b.fx + b.side * u * 150 : G.lerp(b.fx, b.x, u), y = sit || far ? b.y : G.lerp(b.fy, b.y, u), z = PERCH + (sit ? 0 : far ? u * 140 : Math.sin(Math.PI * u) * 20);
      const c = A.sparrow(sit ? (Math.sin(env.time * 7 + b.i * 2.1) > 0.4 ? 1 : 0) : 2 + (Math.floor(env.time * 15 + b.i) & 1), left);
      add(y + 2, c, Math.round(x - c.width / 2), Math.round(y - c.height - z));
    }
  }

  // ---------- 排进画面 ----------
  let last = 0;
  /** 下雪天头上顶一层雪。 */
  const capped = (c, env) => (env.look === 'snow' ? c.snow || (c.snow = G.Objects.kit.snowed(c, 2)) : c);
  const near = () => R.onScreen(X - 64, Y - 44, W + 100, H + 70);
  function things(add, env) {
    const s = env.state, dt = G.clamp(env.time - last, 0, 0.1);
    last = env.time;
    if (G.Town.at || !F.open(s) || !near()) return;
    fresh(s, env);
    add(-2, soil, X, Y);
    rows.forEach((c, r) => add(Y + r * TILE + FEET, c, X - TILE, Y + r * TILE - HEAD));
    const beds = F.beds(s), left = X + beds * 2 * TILE;
    if (beds < F.BEDS) for (const [y, sort] of [[Y + 3, Y - 1], [Y + H + 3, Y + H + 2]]) {
      const c = R.stamp('fence:' + beds, X + W - left, 13, (b) => { for (let x = 0; x < X + W - left; x += TILE) b.put(A.fence('h', (x / TILE) & 1), x, 0); });
      add(sort, capped(c, env), left, y - c.height);
    }
    if (F.lv(s, 'canal')) add(Y - 1, A.canal(Math.floor(env.time * 6) % 4), X, Y - 17);
    for (let k = 0; k < F.roofed(s); k++) {
      const x = X + k * 2 * TILE, y = Y + H - 96;
      add(-1.5, A.shed('back', 0), x, y);
      add(Y + H + 1, A.shed('front', Math.floor(env.time * 1.3 + k * 0.4) % 2), x, y);
    }
    const foot = Y + 2 * TILE + 6, pole = capped(A.pole(), env), kept = F.kept(s);
    add(foot, pole, X + W / 2 - 5, foot - pole.height);
    if (F.lit(s)) add(foot + 0.1, G.Extras.lamp(), X + W / 2 + 3 + Math.round(Math.sin(env.time * 1.6) * 0.8), foot - 34);
    if (kept) { const c = A.kept(kept, env.look); add(Y + H - 6, c, X + W + 5, Y + H - 6 - c.height); }
    if (F.beds(s) > 2) { const c = capped(A.scare(), env); add(Y + 2 * TILE, c, X + W + 2, Y + 2 * TILE - c.height); }
    coop(add, s, dt);
    haulers(add, env);
    sparrows(add, env);
    const b = F.beast;
    if (b) { const c = A.critter(b.kind, b.dir, b.st === 'eat' ? 3 : Math.floor(env.time * 9) % 3); add(b.y, c, Math.round(b.x - c.width / 2), Math.round(b.y - c.height + 2)); }
  }
  // ---------- 来田头换东西的街坊，见 village/swap.js ----------
  const trader = (queue) => { const g = G.Swap.guest; if (g && !G.Town.at) queue(g.a, G.DaysArt.dress(g), g.fade < 1 ? { alpha: g.fade } : null); };
  /** 他头顶两个气泡：左边要什么、几份，右边拿什么换。够了左边打个勾。 */
  function bargain(s) {
    const g = G.Swap.guest, o = s.farm.swap;
    if (!g || g.st !== 'wait' || !o || !R.onScreen(g.a.x - 26, g.a.y - 54, 52, 30)) return;
    const x = R.sx(g.a.x), y = R.sy(g.a.y) - 48 + Math.round(Math.sin(R.time * 3) * 1.2), ok = !G.Swap.lack(s);
    R.bubble(x - 12, y, false, o.want); R.badge(x - 2, y + 10, o.n);
    R.bubble(x + 12, y, ok, o.give); R.badge(x + 22, y + 10, o.m);
  }
  /** 田上头的气泡：熟了一片；蛋下好了；夜里有动静。 */
  function bubbles() {
    const s = G.state, p = G.player;
    if (!G.Town.at) bargain(s);
    if (G.Town.at || !F.open(s) || !near()) return;
    if (F.beast && F.beast.st !== 'flee') R.remind(F.beast.x, F.beast.y - 42, 'alarm', true);
    if (F.covers(p.x, p.y)) return;
    if (ripe >= MANY) R.remind(X + W / 2, Y - 14, F.CROPS[most].item);
    if (s.daily.farm.eggs > 0) R.remind((F.COOP.x + F.COOP.w / 2) * TILE, F.COOP.y * TILE - 34, 'egg');
  }

  // ---------- 地图上的那几样 ----------
  const hurt = (o) => F.HARD[F.wild(o.id)] - G.state.farm.land[o.id];
  Object.assign(G.Objects.more, {
    farm_rock: (o) => A.rock(o.id % 3, hurt(o)),
    farm_stump: (o) => A.stump(o.id % 2, hurt(o)),
    farm_big: (o, { state: s }) => (s.farm.big ? A.giant(s.farm.big.id) : null),
    farm_sign: () => A.sign(),
    farm_coop: (o, { state: s, time }) => A.coop(F.lv(s, 'coop'), Math.floor(time * 0.7) % 3 === 0 ? 1 : 0),
    farm_mill: (o, { state: s, time }) => A.mill(F.lv(s, 'mill'), Math.floor(time * 4) % 4, s.clock < 10),
    fruit: (o, { state: s, look }) => A.fruit(o.item, look, F.fruits(s).some((t) => t.tree === o.id && t.ripe)),
  });

  // ---------- 溅起来的、冒出来的 ----------
  const DIRT = ['#dcc79f', '#a4855f', '#7a4f38'], LEAFY = ['#8fd46a', '#5aa040', '#c6e08a'], DROPS = ['#d8f6f8', '#8fdce4', '#58bcd2'], JOY = ['#ffd65a', '#fff6c8', '#8fd46a'];
  const CHIPS = { rock: ['#c9c4d0', '#8a8496', '#fff8e8'], stump: ['#d7a468', '#9a6238', '#ecc48a'] };
  const SAY = { rabbit: '一溜烟跑了', hedgehog: '缩成球滚走了', badger: '钻林子里去了' };

  V.init = () => {
    const on = G.Town.hear, thing = (kind, id) => G.map.objects.find((o) => o.kind === kind && (id == null || o.id === id));
    const now = () => { next = 0; };
    /** 帮手干的，看得见才冒。 */
    const seen = (e) => !e.by || R.sees(e.x, e.y);
    R.things.push(things);
    R.overlays.push(bubbles);
    R.actors.push(trader);
    Px.onLost(() => { soil = null; });
    for (const evt of ['farm:open', 'farm:cut', 'farm:clear', 'farm:reap', 'farm:sow', 'farm:water', 'farm:strip', 'farm:big', 'farm:bed', 'map:changed']) on(evt, now);
    on('farm:cut', (e) => R.burst(e.x, e.y, 6, LEAFY, 34, 120, 0.45));
    on('farm:hit', (e) => {
      const o = thing('farm_' + e.kind, e.i);
      if (o) o.shake = 0.18;
      R.burst(e.x, e.y - 4, 5, CHIPS[e.kind], 36, 150, 0.45);
    });
    on('farm:clear', (e) => { R.float(e.x, e.y - 10, '+' + e.n, { icon: e.kind === 'rock' ? 'stone' : 'wood', big: true, dur: 1.4 }); R.burst(e.x, e.y - 4, 12, CHIPS[e.kind], 46, 150, 0.6); });
    on('farm:reap', (e) => {
      if (!seen(e)) return;
      R.float(e.x, e.y - 12, '+' + e.n, { icon: e.item, color: '#fff6c8', dur: 0.9 });
      R.burst(e.x, e.y, 4, LEAFY, 30, 130, 0.4);
      if (!e.by) G.Fx.bag(e.item, e.x, e.y);
    });
    on('farm:sow', (e) => { if (seen(e)) R.burst(e.x, e.y + 4, 3, DIRT, 18, 90, 0.3); });
    on('farm:water', (e) => { if (seen(e)) R.burst(e.x, e.y - 2, 5, DROPS, 28, 130, 0.35); });
    on('farm:relic', (e) => { R.float(e.x, e.y - 14, F.RELICS[e.id], { color: G.PAL.gold, big: true, dur: 2 }); R.burst(e.x, e.y - 4, 14, JOY, 46, 80, 0.9); });
    on('farm:pull', (e) => {
      const o = thing('farm_big'), p = G.player, k = Math.min(e.n, CREW.length);
      if (o) o.shake = 0.18;
      tug = R.time + 0.3; till = R.time + STAY;
      R.burst(e.x, e.y + 6, 8, DIRT, 40, 140, 0.5);
      if (k > crew) R.float(p.x + (p.dir === 'left' ? 1 : p.dir === 'right' ? -1 : 0) * APART * k, p.y - 28, CREW[k - 1][1], { color: '#fff3d6', dur: 1 });
      crew = k;
    });
    on('farm:big', (e) => { R.float(e.x, e.y - 40, `大${F.CROPS[e.id].name}！+${e.n}`, { icon: e.item, big: true, color: G.PAL.gold, dur: 2.6 }); R.burst(e.x, e.y - 10, 26, JOY.concat(DIRT), 74, 110, 1); });
    on('farm:strip', (e) => { if (R.sees(e.x, e.y)) { R.float(e.x, e.y - 12, '咔嚓', { color: '#ffd9a0', dur: 0.9 }); R.burst(e.x, e.y, 5, LEAFY, 28, 120, 0.4); } });
    on('farm:shoo', (e) => R.float(e.x, e.y - 22, e.n ? `${SAY[e.kind]} +${e.n}` : SAY[e.kind], { icon: e.item, color: '#fff3d6', dur: 1.8 }));
    on('farm:egg', (e) => R.gather(e.x, e.y, { [e.item]: e.n }, true));
    const FLUFF = ['#c08a56', '#ead9b8', '#fff6e6'];
    on('birds:hop', (e) => R.burst(e.x, e.y - 8, 3, FLUFF, 30, 60, 0.5));
    on('birds:off', (e) => { R.burst(e.x, e.y - 8, 5, FLUFF, 36, 60, 0.6); R.gather(e.x, e.y, { [e.item]: e.n }, true); });
    on('birds:clear', (e) => { R.float(G.player.x, G.player.y - 34, `一只不剩！+${e.n}`, { icon: e.item, big: true, color: G.PAL.gold, dur: 2.2 }); R.burst(G.player.x, G.player.y - 20, 16, JOY, 56, 70, 0.9); });
    const said = (e) => R.float(e.x, e.y - (e.lack ? 58 : 34), `${e.name}：${e.text}`, { color: '#fff3d6', dur: 2.4 });      // 没换成，气泡还在：话冒在气泡上头
    on('swap:ask', said);
    on('swap:done', (e) => { said(e); R.gather(e.x, e.y - 8, { [e.give]: e.m }, true); });
    on('farm:done', (e) => R.float(e.x, e.y - 30, '都干完了', { color: '#d8f5b0', big: true, dur: 1.6 }));
  };
})(globalThis.G = globalThis.G || {});
