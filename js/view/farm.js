// 把「一亩三分地」画到村里：土和田埂一张底，荒草和作物一行一张，跟人按前后排；水渠、暖棚、鸡、夜里的小动物、帮着拔的人；干活时溅起来的、冒出来的字。
// 规则在 village/farm.js，画在 art/farm.js，提示和面板在 ui/farm.js。
(function (G) {
  'use strict';

  const V = (G.FarmView = {});
  const F = G.Farm, A = G.FarmArt, R = G.Render, Px = G.Px, TILE = G.TILE;
  const COLS = F.AT.w, ROWS = F.AT.h, X = F.AT.x * TILE, Y = F.AT.y * TILE, H = ROWS * TILE, BED = 2 * TILE;
  const HEAD = 24;                             // 一行的画比格子高出多少：长得最高的那样也放得下
  const LOOK = 0.4;                            // 隔多久看一眼，长大了没有（秒）
  const FEET = 7;                              // 人走在一行当中：挡得住自己这行的，挡不住前头那行的
  const MANY = 5;                              // 熟了这么多格，田上头冒个气泡

  // ---------- 土和作物：土一张底图，作物一行一张，哪格变了重画哪格 ----------
  let soil = null, rows = [];                  // 地占到多宽就多宽
  let dirt = [], crops = [], drawn = '';       // 每格上回画的什么样；上回是哪个季节、多宽
  let next = 0;                                // 几时再看一眼
  let ripe = 0, most = '';                     // 熟了几格，最多的是哪样
  let choice = [];                             // 熟了、成色又好的：[第几格, 成色]
  let stir = null, tread = -1;                 // 人刚走进去的那一格，叶子晃一晃：{ i, until }；踩着的是第几格

  const DIRS = [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]];
  /** 翻过的土：开了的那几垄里，清干净了的格子。 */
  const tilled = (s, x, y) => { const i = F.index(x, y); return i >= 0 && F.free(s, i) && !(s.farm.land[i] > 0); };

  function paintSoil(s, i) {
    const g = soil.getContext('2d'), c = F.at(i), x = (c.x - F.AT.x) * TILE, y = (c.y - F.AT.y) * TILE, odd = i & 1;
    g.clearRect(x, y, TILE, TILE);
    if (dirt[i] === '.') return;
    g.drawImage(A.soil((c.x + c.y * 3) % 4, dirt[i] === 'w'), x, y);
    if (tilled(s, c.x + (odd ? 1 : -1), c.y)) g.drawImage(A.ditch(odd), x, y);      // 两垄之间一道沟
    const mask = DIRS.reduce((m, [dx, dy, bit]) => m + (tilled(s, c.x + dx, c.y + dy) ? 0 : bit), 0);
    if (mask) g.drawImage(A.edge(mask), x, y);
  }
  /** 第 i 格长着什么：「草」或者「作物 长到哪步」，空着是 null。 */
  function picture(i, look) {
    const q = crops[i], h = G.hash2((i % COLS) * 7 + Math.floor(i / COLS), 13), [id, step] = (q || '').split(' ');
    return !q ? null : q === 'grass' ? A.weed(Math.floor(h * 4), look) : A.crop(id, +step, h > 0.5 ? 1 : 0);
  }
  /** 重画第 i 格；bare 只擦掉，晃着的另外画。 */
  function paintCrop(i, look, bare) {
    const c = rows[Math.floor(i / COLS)], g = c.getContext('2d'), x = (i % COLS) * TILE, img = bare ? null : picture(i, look);
    g.clearRect(x, 0, TILE, c.height);
    if (img) g.drawImage(img, x, c.height - img.height);
  }
  function fresh(s, env) {
    const wide = F.reach(s) * BED, f = s.farm, rain = s.daily.weather === '小雨', key = env.look + wide + ':' + (G.LATE || []).length;      // 晚到的画到了，重画
    if (!soil || soil.width !== wide) { soil = Px.make(wide, H, true); rows = [...Array(ROWS)].map(() => Px.make(wide, TILE + HEAD, true)); drawn = ''; }
    if (drawn !== key) { drawn = key; dirt = []; crops = []; next = 0; stir = null; for (const c of rows) c.getContext('2d').clearRect(0, 0, wide, c.height); }
    const p = G.player, on = F.index(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
    if (on !== tread) { tread = on; if (on >= 0 && !stir && F.stage(s, on) > 0 && crops[on]) { stir = { i: on, until: env.time + 0.28 }; paintCrop(on, env.look, true); } }
    if (env.time >= next || env.time < next - LOOK) {
      next = env.time + LOOK;
      const n = {}, turned = [];
      ripe = 0; choice = [];
      for (let i = 0; i < F.N; i++) {
        if (F.bed(i) * BED >= wide) continue;
        const b = f.bed[i], step = F.stage(s, i), wild = f.land[i] > 0;
        const d = wild || !F.free(s, i) ? '.' : rain || (b && b.wet > 0) ? 'w' : 'd', q = wild ? (F.wild(i) === 'grass' ? 'grass' : '') : step < 0 ? '' : b.id + ' ' + step;
        if (step === 4) { const k = F.grade(s, i); ripe++; n[b.id] = (n[b.id] || 0) + 1; if (k) choice.push([i, k]); }
        if (dirt[i] !== d) { if ((dirt[i] || '.') === '.' || d === '.') for (const k of [i - COLS, i - 1, i + 1, i + COLS]) turned.push(k); dirt[i] = d; turned.push(i); }      // 挨着的田埂也要改
        if (crops[i] !== q) { crops[i] = q; if (!stir || stir.i !== i) paintCrop(i, env.look); }
      }
      for (const i of new Set(turned)) if (dirt[i]) paintSoil(s, i);
      most = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '';
    }
    if (stir && stir.until <= env.time) { paintCrop(stir.i, env.look); stir = null; }
  }
  /** 走过去带起来的那一棵，左一下右一下。 */
  function swaying(add, env) {
    const c = stir && picture(stir.i, env.look), at = c && F.at(stir.i);
    if (c) add(at.y * TILE + FEET + 0.1, c, at.x * TILE + (Math.floor(env.time * 14) % 2 ? 1 : -1), (at.y + 1) * TILE - c.height);
  }

  const GLEAM = 5, SHINE = [null, ['#ffffff', '#e8f4ff'], ['#ffe27a', '#fff6c8']];      // 好的闪白，顶好的闪金
  const star = Px.memo(), gleam = (k, f) => star(k + ':' + f, () => { const b = Px.brush(7, 7), [c, w] = SHINE[k]; return b.r(3, 3 - f, 1, 1 + 2 * f, c).r(3 - f, 3, 1 + 2 * f, 1, c).p(3, 3, w).c; });
  /** 成色好的，一闪一闪。 */
  function glint(add, env) {
    if (choice.length) for (let k = 0; k < GLEAM; k++) {
      const t = env.time * 1.1 + k / GLEAM, slot = Math.floor(t), u = (t - slot) * 2, [i, grade] = choice[Math.floor(G.hash2(slot * 5 + k, 31) * choice.length)];
      if (u >= 1 || crops[i] == null || !/ 4$/.test(crops[i])) continue;
      const c = F.at(i), x = c.x * TILE + 3 + Math.floor(G.hash2(slot, k + 7) * 7), y = c.y * TILE - 1 + Math.floor(G.hash2(k, slot + 3) * 8);
      add(c.y * TILE + FEET + 0.2, gleam(grade, u < 0.3 || u > 0.7 ? 1 : 2), x - 3, y - 3);
    }
  }

  // ---------- 收上来的 ----------
  let pops = [];                               // 刚收的那几棵往上一提：{ c 画, x, y, from 几时起, dur }
  function popping(add, env) {
    pops = pops.filter((q) => env.time - q.from < q.dur);
    for (const { c, x, y, from, dur } of pops) { const u = (env.time - from) / dur; add(y + 1, c, x, Math.round(y - c.height - 15 * Math.sin(u * 1.6)), 1 - u * u); }
  }
  let pile = {};                               // 同一帧里收的，一样只冒一个字、飞一个图标。东西 -> { n 几份, k 几格, x, y、成色都加起来, by }
  function tally() {
    for (const [key, { n, k, x, y, by, grade }] of Object.entries(pile)) {
      const item = key.split(' ')[0], at = [x / k, y / k], g = Math.round(grade / k);
      R.float(at[0], at[1] - 12, `+${n}${g ? ' ' + F.GRADES[g] : ''}`, { icon: item, color: g > 1 ? G.PAL.gold : '#fff6c8', dur: k > 2 ? 1.2 : 0.9, big: k > 2 });
      if (!by) G.Fx.bag(item, ...at);
    }
    pile = {};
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

  // ---------- 蜜蜂：白天在蜂箱和开花的那几格之间飞 ----------
  const HIVE = { x: (F.YARD.bees.x + 1) * TILE, y: F.YARD.bees.y * TILE + 4 };
  function bees(add, env) {
    const s = env.state, lv = F.lv(s, 'bees');
    if (!lv || !A.bee || s.clock < 7 || s.clock > 18 || env.look === 'snow' || s.daily.weather === '小雨') return;
    for (let k = 0; k < 3 + lv * 2; k++) {
      const t = env.time / 9 + k * 0.37, trip = Math.floor(t), u = t - trip, w = Math.min(1, 1.6 * Math.sin(u * Math.PI)), i = Math.floor(G.hash2(trip * 3 + k, 19) * F.beds(s) * 2) + F.AT.w * Math.floor(G.hash2(k, trip) * ROWS);
      const c = F.at(i), there = k > 1 && /^(\S+) [234]$/.test(crops[i] || '') && F.blooms(crops[i].split(' ')[0]);      // 头两只守着蜂箱打转
      const x = there ? G.lerp(HIVE.x, c.x * TILE + 8, w) : HIVE.x + Math.sin(env.time * 1.7 + k * 2) * 15, y = (there ? G.lerp(HIVE.y, c.y * TILE + 2, w) : HIVE.y - 6) + Math.sin(env.time * 5 + k * 3) * 3;
      add(y + 24, A.bee(Math.floor(env.time * 14 + k) & 1), Math.round(x - 2), Math.round(y - 6));
    }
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
      const u = G.clamp(b.t / b.dur, 0, 1), sit = b.st === 'sit', far = b.st === 'off', left = sit ? b.i % 2 > 0 : far ? b.side < 0 : b.x < b.fx;
      const x = sit ? b.x : far ? b.fx + b.side * u * 150 : G.lerp(b.fx, b.x, u), y = sit || far ? b.y : G.lerp(b.fy, b.y, u), z = PERCH + (sit ? 0 : far ? u * 140 : Math.sin(Math.PI * u) * 20);
      const c = A.sparrow(sit ? (Math.sin(env.time * 7 + b.i * 2.1) > 0.4 ? 1 : 0) : 2 + (Math.floor(env.time * 15 + b.i) & 1), left);
      add(y + 2, c, Math.round(x - c.width / 2), Math.round(y - c.height - z));
    }
  }

  const swing = { n: null, till: 0 };          // 哪位农人喊完了还在抡竹竿，抡到几时
  /** 农人举着竹竿跑过去；到了跟前抡几下。 */
  function whisk(add, env) {
    const go = G.Birds.by, n = go || (env.time < swing.till ? swing.n : null);
    if (!n || n.inside) return;
    const a = n.actor, left = a.dir === 'left', c = A.whisk(Math.floor(env.time * (go ? 4 : 8)) % 2, left);
    add(a.y + (a.dir === 'up' ? -0.5 : 0.5), c, Math.round(a.x + (left ? 1 - c.width : -1)), Math.round(a.y - 6 - c.height));
  }

  // ---------- 排进画面 ----------
  let last = 0;
  /** 下雪天头上顶一层雪。 */
  const capped = (c, env) => (env.look === 'snow' ? c.snow || (c.snow = G.Objects.kit.snowed(c, 2)) : c);
  const near = () => R.onScreen(X - 64, Y - 44, COLS * TILE + 100, H + 70);
  function things(add, env) {
    const s = env.state, dt = G.clamp(env.time - last, 0, 0.1);
    last = env.time;
    tally();
    if (G.Town.at || !F.open(s) || !near()) return;
    fresh(s, env);
    add(-2, soil, X, Y);
    rows.forEach((c, r) => add(Y + r * TILE + FEET, c, X, Y + r * TILE - HEAD));
    swaying(add, env);
    popping(add, env);
    glint(add, env);
    bees(add, env);
    const beds = F.beds(s), left = X + beds * BED, edge = X + F.reach(s) * BED;
    if (edge > left) {                          // 下一垄拿矮篱笆围着
      for (const [y, sort] of [[Y + 3, Y - 1], [Y + H + 3, Y + H + 2]]) for (const k of [0, 1]) { const c = capped(A.fence('h', k), env); add(sort, c, left + k * TILE, y - c.height); }
      for (let r = 0; r < ROWS; r++) for (const x of [left, edge]) { const c = A.fence('v', r & 1); add(Y + r * TILE + FEET + 0.2, c, x - 3, Y + (r + 1) * TILE - c.height); }
    }
    if (F.lv(s, 'canal')) { const c = A.canal(Math.floor(env.time * 6) % 4, beds); add(Y + 1, c, X, Y - 14); }
    for (let k = 0; k < F.roofed(s); k++) {
      const back = A.shed('back', 0), x = X + k * BED, y = Y + H - back.height;
      add(-1.5, back, x, y);
      add(Y + H + 1, A.shed('front', Math.floor(env.time * 1.3 + k * 0.4) % 2), x, y);
    }
    const at = F.POLE.x * TILE, foot = F.POLE.y * TILE + 6, pole = capped(A.pole(), env), kept = F.kept(s);
    add(foot, pole, at - 5, foot - pole.height);
    if (F.lit(s)) add(foot + 0.1, G.Extras.lamp(), at + 3 + Math.round(Math.sin(env.time * 1.6) * 0.8), foot - 34);
    if (kept) { const c = A.kept(kept, env.look); add(Y + TILE + 10, c, X + COLS * TILE + 6, Y + TILE + 10 - c.height); }
    if (beds > 2) { const c = capped(A.scare(), env); add(Y + 4 * TILE - 4, c, edge + 2, Y + 4 * TILE - 4 - c.height); }      // 稻草人站在东头，跟着地往外挪
    coop(add, s, dt);
    haulers(add, env);
    sparrows(add, env);
    whisk(add, env);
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
    if (ripe >= MANY) R.remind(X + F.beds(s) * TILE, Y + 2 * TILE, F.CROPS[most].item);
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
    farm_mill: (o, { state: s, time }) => A.mill(Math.min(2, F.lv(s, 'mill')), Math.floor(time * 4) % 4, s.clock < 10),
    farm_well: (o, { time }) => A.well && A.well(Math.floor(time * 0.8) & 1),
    farm_sail: (o, { time }) => A.windmill && A.windmill(Math.floor(time * 5) % 4),
    farm_compost: (o, { state: s, time }) => A.compost && A.compost(F.lv(s, 'compost'), Math.floor(time * 1.5) & 1),
    farm_bees: (o, { state: s }) => A.hive && A.hive(F.lv(s, 'bees')),
    farm_dry: (o, { state: s }) => A.racks && A.racks(F.lv(s, 'dry'), s.daily.farm.dried && s.daily.farm.dried.item),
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
      const own = A.PULLED[e.id];
      if (pops.length < 40) pops.push({ c: A.pulled(e.id, e.i & 1), x: e.x - 8, y: e.y + 8, from: R.time, dur: own ? 0.75 : 0.32 });
      if (e.by && e.by.guest) return;          // 客人自己摘走的
      const key = `${e.item} ${e.by ? e.by.id : ''}`, q = pile[key] || (pile[key] = { n: 0, k: 0, x: 0, y: 0, grade: 0, by: e.by });
      q.n += e.n; q.k++; q.x += e.x; q.y += e.y; q.grade += e.grade;
      R.burst(e.x, e.y, 4, LEAFY, 30, 130, 0.4);
    });
    let praised = -9;                          // 夸菜鲜，隔一会儿一句
    on('farm:savour', (e) => { if (R.time - praised < 2 && R.time >= praised) return; praised = R.time; R.float(e.x, e.y - 36, `${e.grade > 1 ? '这菜真鲜' : '菜挺鲜'} +${e.n}`, { icon: 'veg', color: '#d8f5b0', dur: 1.8 }); });
    on('farm:peek', (e) => R.float(e.x, e.y - 26, e.text, { color: '#fff3d6', dur: 2.6 }));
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
    on('birds:shoo', (e) => {
      Object.assign(swing, { n: G.npcs.find((n) => n.res === e.resident), till: R.time + 0.9 });
      R.float(e.x + (swing.n && swing.n.actor.dir === 'left' ? 24 : -24), Math.max(e.y - 16, 40), '去！去！', { big: true, color: '#fff3d6', dur: 1.5 });      // 喊在脸旁边：地在最北头，再高就让顶栏挡住了
      for (const b of G.Birds.list) R.burst(b.x, b.y - 8, 4, FLUFF, 34, 60, 0.6);
      if (e.got) R.gather(e.x, e.y - 20, { [e.item]: e.got }, true);
    });
    on('birds:clear', (e) => { R.float(G.player.x, G.player.y - 34, `一只不剩！+${e.n}`, { icon: e.item, big: true, color: G.PAL.gold, dur: 2.2 }); R.burst(G.player.x, G.player.y - 20, 16, JOY, 56, 70, 0.9); });
    const said = (e) => R.float(e.x, e.y - (e.lack ? 58 : 34), `${e.name}：${e.text}`, { color: '#fff3d6', dur: 2.4 });      // 没换成，气泡还在：话冒在气泡上头
    on('swap:ask', said);
    on('swap:done', (e) => { said(e); R.gather(e.x, e.y - 8, { [e.give]: e.m }, true); });
    on('farm:done', (e) => R.float(e.x, e.y - 30, '都干完了', { color: '#d8f5b0', big: true, dur: 1.6 }));
  };
})(globalThis.G = globalThis.G || {});
