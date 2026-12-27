// 海湾大集的画面和面板。画面：栈道、牌坊、逛集的人、席子上踱步的大白鹅、赛道上的螃蟹、台上的角儿、大堂里换来的摆设。
// 面板：收货、鲜货、讲价、彩头铺、布庄、戏台、观海轮。规则在 places/bazaar.js，美术在 art/bazaar.js，三样游艺的小窗在 ui/play.js。
(function (G) {
  'use strict';

  const V = (G.BazaarUI = {});
  const Z = G.Bazaar, A = G.BazaarArt, Y = G.PlayArt, S = G.Sprites, P = G.Panels, TILE = G.TILE;

  // ---------- 摆到画面里 ----------

  const MARTS = G.Map.MARTS;
  let shade = 1, last = 0;                       // 牌坊现在多透明；上一帧的时刻
  /** 牌坊：人走到它背后、底下就变透。 */
  function arch(add, env) {
    const o = G.map.objects.find((q) => q.kind === 'arch');
    if (!o) return;
    const p = G.player, dt = G.clamp(env.time - last, 0, 0.1), under = p.x > (o.x - 0.6) * TILE && p.x < (o.x + o.w + 0.6) * TILE && p.y > (o.y - 3.2) * TILE && p.y < (o.y + 1) * TILE - 1;
    last = env.time;
    shade += G.clamp((under ? 0.4 : 1) - shade, -dt * 4, dt * 4);
    let c = A.arch(o.level, Math.floor(env.time * 1.2) % 2, o.building);
    if (env.look === 'snow') c = c.snow || (c.snow = G.Objects.kit.snowed(c, 2));
    add((o.y + 1) * TILE - 1, c, Math.round((o.x + o.w / 2) * TILE - c.width / 2), (o.y + 1) * TILE - c.height + 1, shade);
  }

  /** 大白鹅在席子上来回踱步。 */
  function goose(add, time) {
    const o = MARTS.toss, x0 = o.x * TILE + 12, wide = o.w * TILE - 24, u = (time * 8) % (wide * 2), back = u > wide, x = x0 + (back ? wide * 2 - u : u);
    const c = A.peg('goose', Math.floor(time * 4) % 2), q = back ? c.flip || (c.flip = G.Px.flipX(c)) : c, foot = (o.y + o.h) * TILE - 12;
    add((o.y + o.h) * TILE - 0.5, q, Math.round(x - q.width / 2), foot - q.height);
  }
  /** 三只螃蟹：跑一趟、歇一歇、爬回起点。 */
  const SHELL = ['#e2483a', '#5a86c8', '#f0a43c'];
  function crabs(add, time) {
    const o = MARTS.crab, x0 = o.x * TILE + 8, wide = o.w * TILE - 22, T = 13, n = Math.floor(time / T), t = time % T;
    SHELL.forEach((col, i) => {
      const slow = 4.6 + G.hash2(n, i * 7) * 1.8, k = t < 8 ? Math.min(1, t / slow) : Math.max(0, 1 - (t - 8) / 4), run = t < 8 ? k < 1 : k > 0;
      const c = A.crab(col, run ? Math.floor(time * 8 + i) % 2 : 0);
      add((o.y + o.h) * TILE - 0.5 + i * 0.1, c, Math.round(x0 + wide * k - c.width / 2), (o.y + o.h) * TILE - 32 + i * 9);
    });
  }

  // 八出戏里的角儿：[左边的, 右边的]
  const man = (skin, col, hat, hatColor, more) => Object.assign({ skin, hair: 1, style: 'short', shirtColor: col, pantsColor: G.Color.dim(col, 0.2), cut: 'robe', hat, hatColor }, more);
  const maid = (col, more) => Object.assign({ skin: 0, hair: 1, style: 'bun', shirtColor: col, pantsColor: G.Color.dim(col, 0.2), cut: 'dress' }, more);
  const ACTORS = {
    carp: [man(0, '#f07a3a', 'band', '#ffd24a'), man(1, '#8fa0b0', 'band', '#5a86c8')], umbrella: [man(0, '#6f9fc4', 'scholar', '#4a4258'), maid('#fff3dc')],
    cook: [man(1, '#c8453a', 'cap', '#ffd24a', { beard: true }), man(2, '#fdf8ec', 'chef', '#ffffff', { apron: true, cut: '' })], dragon: [man(1, '#3f8f86', 'cap', '#ffd24a', { beard: true }), maid('#f28aa0')],
    fool: [man(1, '#f2c84a', 'cap', '#6fb55a'), man(1, '#7a5a8a', 'cap', '#5a3f7a', { beard: true, hair: 4 })], tide: [man(0, '#5b88ae', 'scholar', '#3f4a66'), maid('#b8a0e0')],
    judge: [man(2, '#e2603a', 'band', '#e2603a', { cut: '' }), man(1, '#35508c', 'cap', '#2f2536', { beard: true })], lamp: [maid('#8fd0c8'), maid('#fbe3d6', { hair: 4 })],
  };
  V.ACTORS = ACTORS;
  /** 正演着的是哪一出：看完了，台上也要唱到收锣。 */
  const playing = (s) => Z.show(s) || (s.daily.bazaar.show && s.clock < Z.STAGE[1] ? s.daily.bazaar.show : '');
  function troupe(add, env) {
    const id = playing(env.state), o = MARTS.stage;
    if (!id) return;
    ACTORS[id].forEach((look, i) => {
      const step = Math.sin(env.time * 0.7 + i * 2.4), hop = Math.abs(Math.sin(env.time * 3 + i)) > 0.93 ? 1 : 0, c = S.char(look)[step > 0.6 ? (i ? 'left' : 'right') : 'down'][Math.abs(step) > 0.6 ? Math.floor(env.time * 5) % 3 : 0];
      add((o.y + o.h) * TILE - 0.5, c, Math.round((o.x + (i ? 4 : 2)) * TILE - 8 + step * 7), (o.y + o.h) * TILE - 45 - hop);
    });
  }

  // ---------- 大堂里的摆设 ----------

  // 每样摆在哪：底边正中在第几格（可以带小数）；flat 是铺在地上的，high 是挂在墙上、比底边那一行靠后的。
  // 贴着墙、不压客桌，也不压跑堂上菜站的格子（桌子东边那格）
  const ROOM = {
    rug: [24, 20, 'flat'], tank: [27, 13.2], chime: [20.5, 13, 'high'], painting: [28.9, 13.1, 'high'], cat: [27.5, 20], bonsai: [18.55, 15.4], vase: [18.55, 17.5], lamp: [29.45, 15.95], screen: [29.35, 18.95], pipa: [18.62, 20],
    osmanthus: [21.5, 20], iceboat: [21.38, 17], icebowl: [20.5, 14.95], kites: [27.4, 11.3, 'high'],      // 四季换的。那三格一天里最少有人踩，跟落地灯、屏风那两处一样
  };
  V.ROOM = ROOM;
  const FRAME = { tank: 1.6, chime: 1.5, cat: 1.4, lamp: 5, pipa: 3, osmanthus: 1.4, iceboat: 1.8, icebowl: 1.6, kites: 1.6 };      // 会动的几样，一秒换几张
  /** 摆设现在的样子。 */
  V.piece = (s, id, time) => {
    const f = FRAME[id] ? Math.floor(time * FRAME[id]) : 0;
    return id === 'pipa' ? A.pipa(f % 2) : A.decor(id, id === 'lamp' || id === 'tank' ? f % 4 : f % 2, id === 'tank' ? Object.keys(G.GOLDFISH).filter((k) => s.bazaar.fish[k]) : null);
  };
  function hall(add, env) {
    const s = env.state;
    for (const id of Object.keys(s.bazaar.decor)) {
      const at = ROOM[id];
      if (!at || G.Lodge.hides({ x: Math.floor(at[0]), y: Math.floor(at[1]) - 1, w: 1, h: 1 })) continue;
      const c = V.piece(s, id, env.time), y = Math.round(at[1] * TILE);
      if (c) add(at[2] === 'flat' ? 0.5 : at[2] === 'high' ? 12 * TILE + 1 : y - 1, c, Math.round(at[0] * TILE - c.width / 2), y - c.height + 1);
    }
  }

  function things(add, env) {
    if (G.Town.at) return;
    const s = env.state, lv = Z.level(s), g = A.GROUND, wave = Math.floor(env.time * 1.3) % 2;
    hall(add, env);
    arch(add, env);
    for (const [k, x, y, need, till] of A.PROPS) {
      if (lv < need || Z.fame(s) >= till) continue;
      let c = A.prop(k, k === 'flags' ? wave : 0);
      if (env.look === 'snow' && k !== 'shells') c = c.snow || (c.snow = G.Objects.kit.snowed(c, 2));
      add(k === 'shells' ? -0.5 : y * TILE - 1, c, Math.round(x * TILE - c.width / 2), Math.round(y * TILE) - c.height + 1);
    }
    if (!lv) return;
    add(-1, A.ground(lv, env.look), g.x * TILE, g.y * TILE);
    strings(add, lv);
    if (Z.open(s, 'toss')) goose(add, env.time);
    if (Z.open(s, 'crab')) crabs(add, env.time);
    if (Z.open(s, 'stage')) troupe(add, env);
  }
  function actors(queue) {
    if (G.Town.at) return;
    for (const c of Z.folk) queue(c.actor, c.look || (c.look = S.look(c.seed)));
  }

  // ---------- 夜市的灯 ----------

  /** 白天是一串串没点着的灯泡，跟着棚檐排前后。 */
  function strings(add, lv) {
    A.STRINGS.forEach((o, i) => { if (lv >= o[4]) { const t = A.string(i); add(o[5] * TILE - 0.2, t.c, t.x, t.y); } });
  }
  /** 天黑以后画在夜色上头：灯串、观海轮上那一圈灯，一闪一闪。 */
  function glow(wg, cam, time) {
    const s = G.state, lv = Z.level(s), k = s.clock < 6.5 ? 1 : G.clamp((s.clock - 17.6) / 0.8, 0, 1);
    if (G.Town.at || !lv || k <= 0) return;
    const bulb = (x, y, col, on) => {
      const px = Math.round(x - cam.x), py = Math.round(y - cam.y);
      if (!G.Render.onScreen(x - 8, y - 8, 16, 16)) return;
      wg.globalCompositeOperation = 'lighter';
      wg.globalAlpha = k * (on ? 0.75 : 0.4);
      wg.drawImage(A.halo(col), px - 8, py - 8);
      wg.globalCompositeOperation = 'source-over';
      wg.globalAlpha = k;
      wg.fillStyle = on ? '#fffbe0' : col;
      wg.fillRect(px, py, 2, 2);
    };
    A.STRINGS.forEach((o, i) => { if (lv >= o[4]) A.string(i).spots.forEach(([x, y, col], n) => bulb(x, y, col, (Math.floor(time * 1.6) + n) % 4 > 0)); });
    if (Z.open(s, 'sky')) {
      const o = MARTS.sky, step = Math.floor(time * 3) % 24, x0 = Math.round((o.x + o.w / 2) * TILE - 49), y0 = (o.y + o.h) * TILE - 107;
      for (const [x, y, n] of A.skyBulbs(step)) bulb(x0 + x - 1, y0 + y - 1, n ? '#ffd24a' : '#ff9a5a', n);
    }
    wg.globalAlpha = 1;
  }

  /** 摊子顶上的气泡：急收什么、有买主等着、要开戏了。 */
  function signs(wg, cam, time) {
    const s = G.state, R = G.Render;
    if (G.Town.at || !Z.level(s) || G.Sim.where() !== 'out') return;
    const over = (id, dy) => { const o = MARTS[id]; return [(o.x + o.w / 2) * TILE, (o.y + o.h) * TILE - dy]; };
    const want = Z.wants(s).find((id) => Z.wantLeft(s, id) > 0 && Z.stock(s, id) > 0);
    if (want) R.remind(...over('buy', 66), want);
    if (Z.guests(s) && s.bazaar.tray.some((id) => Z.stock(s, id) > 0)) R.remind(...over('mine', 66 + (G.StallArt ? G.StallArt.up(Z.fame(s)) : 0)), 'chat');
    if (Z.show(s)) R.remind(...over('stage', 100), 'mask', true);
  }

  // ---------- 面板里的零件 ----------

  const { ico, esc, phrases: words } = G.UI, name = Z.nameOf;
  const token = (n) => `<span class="tok">${ico('token', 's')}${n}</span>`;
  const urls = {};
  const url = (key, fn) => urls[key] || (urls[key] = fn().toDataURL());
  const piece = (id, kinds) => url(`decor:${id}:${kinds}`, () => (id === 'pipa' ? A.pipa(0) : A.decor(id, 0, kinds)));
  /** 离赶集还有几天：0 是今天。 */
  V.daysTo = (s) => { const n = Z.RULES.every; return (n - (s.day % n)) % n; };
  const when = (s) => { const n = V.daysTo(s); return n ? (n === 1 ? '明天赶集' : `再过 ${n} 天赶集`) : '今天赶集'; };
  V.when = when;
  const hands = (s, id) => `现有 ${Z.stock(s, id)}`;

  // ---------- 收货摊 ----------

  function buyPage(s) {
    const wants = Z.wants(s), list = Z.sellable(s);
    const card = (id) => { const left = Z.wantLeft(s, id); return `<div class="bz-want${left ? '' : ' full'}">${ico(id, 'l')}<div><b>${esc(name(id))} ${P.price(Z.give(s, id, true))}</b><span>${words(left ? `还收 ${left} ${Z.unitOf(id)}，${hands(s, id)}` : '收够了，再卖按平价')}</span></div></div>`; };
    const row = ({ id, n }) => {
      const hot = Z.wantLeft(s, id), some = hot ? Math.min(hot, n) : n > 20 ? 10 : n > 5 ? 5 : 1;
      const btn = (k, text, cls) => `<button class="act ${cls}" data-a="sell" data-id="${id}" data-n="${k}">${text}<small>+${Z.quote(s, id, k)}</small></button>`;
      return `<div class="row${hot ? ' hot' : ''}">${ico(id, 'l')}<div><div class="name">${esc(name(id))} ${P.price(Z.price(s, id))}</div><div class="desc">${hands(s, id)}${hot ? '，急收' : ''}</div></div>
        <div class="acts">${some < n ? btn(some, `卖 ${some}`, 'alt') : ''}${btn(n, n > 1 ? '全卖' : '卖掉', hot ? 'go' : 'alt')}</div></div>`;
    };
    return `${P.wallet()}<div class="sec">今天急收 <small>价钱高六成</small></div><div class="bz-wants">${wants.map(card).join('')}</div>
      <div class="sec">手上能卖的 <small>做成菜更值钱，多出来的再卖</small></div>${list.map(row).join('') || '<div class="empty">手上空着，没什么好卖的</div>'}`;
  }

  // ---------- 鲜货摊 ----------

  function freshPage(s) {
    return `${P.wallet()}${Z.deals(s).map((d, i) => {
      const fish = !!G.FISH[d.item], why = !d.left ? '卖完了' : s.coins < d.price ? '钱不够' : '';
      return `<div class="row${d.left ? '' : ' locked'}">${ico(d.item, 'l')}<div><div class="name">${esc(name(d.item))} ×${d.n} ${P.price(d.price)}</div>
        <div class="desc">${hands(s, d.item)}，${fish ? '刚靠岸的' : '比货郎便宜三成'}</div></div>
        <div class="acts"><button class="act${why ? '' : ' go'}" data-a="buy" data-i="${i}" ${why ? 'disabled' : ''}>${why || '买一包'}${d.left ? `<small>还剩 ${d.left} 包</small>` : ''}</button></div></div>`;
    }).join('')}<div class="note">每天换一批货。${Z.market(s) ? '赶集的日子多两样。' : '赶集的日子会多两样。'}</div>`;
  }

  // ---------- 彩头铺 ----------

  /** 常备的：原来十样摆设，和换多少回都行的四样料。这一季的、彩头袋在 ui/prize.js（晚到），那边的第三页也是它。 */
  V.standing = (s) => {
    const b = s.bazaar, fishes = G.Play.FISH.filter((k) => b.fish[k]), ids = Object.keys(G.DECOR).filter((id) => !G.DECOR[id].season);
    const row = (id) => {
      const d = G.DECOR[id], have = !!b.decor[id], lack = d.tokens - b.tokens;
      const act = have ? '<span class="maxed">摆着呢</span>' : !d.tokens ? '<span class="maxed">捞鱼送</span>' : `<button class="act go" data-a="redeem" data-id="${id}" ${lack > 0 ? 'disabled' : ''}>换<small>${lack > 0 ? `差 ${lack} 个` : `${d.tokens} 个`}</small></button>`;
      return `<div class="row${have ? ' have' : ''}"><img class="pic" src="${piece(id, id === 'tank' ? (fishes.length ? fishes : ['red']) : [])}" alt="" draggable="false"><div><div class="name">${d.name} ${d.tokens ? token(d.tokens) : ''}</div><div class="desc">${words(d.desc)}${id === 'tank' ? `。养了 ${fishes.length}/${G.Play.FISH.length} 种` : ''}</div></div><div class="acts">${act}</div></div>`;
    };
    const swap = (id) => {
      const q = G.SWAPS[id], lack = q.tokens - b.tokens;
      return `<div class="row">${ico(q.give[0][0], 'l')}<div><div class="name">${q.name} ${token(q.tokens)}</div><div class="desc">${q.give.map(([it, n]) => `${esc(name(it))} ×${n}`).join('，')}</div></div>
        <div class="acts"><button class="act alt" data-a="redeem" data-id="${id}" ${lack > 0 ? 'disabled' : ''}>换<small>${lack > 0 ? `差 ${lack} 个` : `${q.tokens} 个`}</small></button></div></div>`;
    };
    const rows = (head, list, one) => (list.length ? `<div class="sec">${head}</div>${list.map(one).join('')}` : '');
    return rows('摆进大堂 <small>摆上就一直管用</small>', ids.filter((id) => !b.decor[id]), row) + rows('换别的 <small>换多少回都行</small>', Object.keys(G.SWAPS), swap) + rows('大堂里摆着的', ids.filter((id) => b.decor[id]), row);
  };
  const prizePage = (s) => `<div class="wallet"><span>${ico('token')} 彩头 ${s.bazaar.tokens}</span><small class="bz-tip">套圈、捞金鱼、赛螃蟹得来的</small></div>${V.standing(s)}`;

  // ---------- 布庄 ----------

  let men = false;                               // 布庄翻到男装那半边了
  function clothPage(s) {
    const half = G.Zhou.panel ? `<div class="seg zh-half">${[['', '女装'], ['1', '男装']].map(([v, name]) => `<button data-a="half" data-v="${v}" class="${!!v === men ? 'selected' : ''}">${name}</button>`).join('')}</div>` : '';
    if (half && men) return half + G.ZhouUI.cloth(s);
    const suit = (id) => {
      const d = G.CLOTHES[id], on = s.bazaar.wear === id, own = !id || s.bazaar.clothes[id], why = id && !own ? Z.whyNot(s, id) : '', poor = !own && !why && s.coins < d.coins;
      const btn = on ? '<span class="maxed">穿着呢</span>' : own ? `<button class="act alt" data-a="wear" data-id="${id}">换上</button>`
        : why ? `<span class="maxed">${words(why)}</span>` : `<button class="act go" data-a="dress" data-id="${id}" ${poor ? 'disabled' : ''}>裁一身<small>${d.coins} 金币</small></button>`;
      return `<div class="bz-suit${on ? ' on' : ''}${why ? ' shut' : ''}"><img src="${url('suit:' + id + (s.tale.met.porter ? 1 : 0), () => S.char(S.dressed(s, id)).down[0])}" alt="" draggable="false"><b>${id ? d.name : '平常那身'}</b><p>${words(id ? d.desc : '系着围裙，干活最顺手')}</p>${btn}</div>`;
    };
    return `${half}${P.wallet()}<div class="bz-suits">${[''].concat(Object.keys(G.CLOTHES).filter((id) => G.CLOTHES[id].from === 'mart')).map(suit).join('')}</div>
      <button class="act alt wide" data-a="closet">打开衣橱，看看别的<small>阿锦裁的、人家送的，还有头饰</small></button>`;
  }

  const PAGE = { buy: buyPage, fresh: freshPage, prize: prizePage, cloth: clothPage };
  P.define('bazaar', {
    title: (arg) => G.STALLS[arg.id].name,
    sub: () => when(G.state),
    cls: 'bz-sheet',
    render: (arg) => PAGE[arg.id](G.state),
    on: (a, d) => {
      const s = G.state, warn = (t) => G.UI.toast(t, 'warn');
      if (a === 'sell') Z.sell(s, d.id, +d.n);
      else if (a === 'buy') { const r = Z.buy(s, +d.i); if (r === 'full') warn('鱼篓装不下了'); else if (r === 'poor') warn('金币不够'); }
      else if (a === 'redeem') Z.redeem(s, d.id);
      else if (a === 'dress') Z.dress(s, d.id);
      else if (a === 'wear') Z.wear(s, d.id);
      else if (a === 'closet') { P.open('wear'); return; }
      else if (a === 'half') men = !!d.v;
      else if (a === 'his') { G.ZhouUI.clothOn(s, d.id); if (!d.id) return; }
      P.redraw();
      G.UI.refresh();
    },
  });

  // ---------- 会动的小窗：讲价、看戏、观海轮 ----------

  const W = 150;
  let c = null, clock = 0, win = null;           // win 是正开着的那个
  const { rect, oval, put, person } = G.Arcade.pens(() => c);
  const q = (sel) => win.root.querySelector(sel);
  function openWin(kind, body, extra) {
    win = Object.assign({ kind, fx: G.Arcade.sparks(rect), t: 0 }, extra);
    c = G.Arcade.mount(body, win, { big: kind !== 'haggle', fit });
  }
  function fit() {
    if (!win) return;
    const flat = window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches, dpr = Math.min(3, window.devicePixelRatio || 1);
    if (win.kind === 'haggle' && flat) win.cv.style.width = W * Math.floor(240 * dpr / W) / dpr + 'px';      // 手机横屏：画面小一点，右边留给摆摊的东西
    win.cv.style.height = parseFloat(win.cv.style.width) * win.cv.height / W + 'px';
  }
  const shut = () => { win = null; };

  // ---------- 自家摊位 ----------

  const DESK = 62, HALF = 75;
  const EASE = (t) => 1 - Math.pow(1 - G.clamp(t, 0, 1), 3);
  const goods = (s) => Object.keys(s.dishes).filter((id) => s.dishes[id] > 0).map((id) => ({ id })).concat(Z.sellable(s)).map((g) => g.id);
  /** 能摆的东西：正摆着的一直在前头，次序开面板的时候定下来，点着点着不换位置。 */
  function trayHtml(s) {
    const on = s.bazaar.tray, slots = Z.slots(s), full = on.length >= slots, list = win.order.filter((id) => Z.stock(s, id) > 0 || on.includes(id));
    return `<div class="sec">摆什么 <small>${on.length}/${slots} 样，点一下摆上、拿下</small></div>
      <div class="grid hg-pool">${list.map((id) => { const has = on.includes(id), n = Z.stock(s, id); return `<button class="cell${has ? ' on' : full || !n ? ' dim' : ''}" data-a="put" data-id="${id}">${ico(id, 'l')}<span class="n">${n}</span><span>${esc(name(id))}</span><small>${P.price(Math.round(Z.unit(s, id)))}</small></button>`; }).join('') || '<div class="note">手上还没有东西。先去打几条鱼，或者多做几份菜。</div>'}</div>`;
  }
  function fameHtml(s) {
    const lv = Z.fame(s), next = Z.fameNext(s), from = lv ? Z.RULES.fame[lv - 1] : 0, rank = Z.RANKS;
    const tags = lv > 3 ? `<p>${Object.keys(rank).map((k) => `<em class="${lv >= k ? 'on' : ''}">${rank[k][0]}</em>`).join('')}</p>` : '';
    return `<div class="hg-fame"><b>摊位名气 ${lv} 级</b>${next ? `<div class="bar"><i style="width:${Math.round(100 * (s.bazaar.sold - from) / (next - from))}%"></i></div><span>${words(`再卖 ${next - s.bazaar.sold} 金币，${lv > 3 ? rank[lv + 1][1] : '多来一位买主，要的也多'}`)}</span>` : '<span>远近都知道你这个摊子了</span>'}${tags}</div>`;
  }
  function haggle() {
    const s = G.state, d = win.deal, tip = q('.wok-tip'), foot = q('.wok-foot'), left = Z.guests(s), b = d && G.BUYERS[d.type], ready = s.bazaar.tray.some((id) => Z.stock(s, id) > 0);
    const next = left && ready ? `<button class="act go" data-a="call">请${d ? '下' : ''}一位<small>今天还有 ${left} 位买主</small></button>` : '';
    if (d && d.state === 'talk') {
      tip.innerHTML = `<p class="hg-line">${words(d.line)}</p><div class="hg-want">${ico(d.item, 's')}<span>${esc(name(d.item))} ×${d.n}</span><span>行价 ${Math.round(d.worth)}</span></div><div class="hg-offer">${ico('coin')}<b>${d.offer}</b></div><small class="hg-who">${b.who[d.who]}，${b.name}：${words(b.tip)}</small>`;
      foot.innerHTML = '<button class="act alt" data-a="more">再添点</button><button class="act go" data-a="accept">成交</button>';
    } else if (d) {
      const sold = d.state === 'sold', top = sold && d.raises >= d.limit;
      tip.innerHTML = `<p class="hg-line">${words(d.line)}</p>${sold ? `<div class="hg-offer">${ico('coin')}<b>+${d.offer}</b></div><small>${d.tip || (top ? '卖到顶了！再加一口就走人' : d.offer >= d.worth ? '比行价还高' : '好像还能再添一点')}</small>` : '<small>谈崩了，东西还在摊上</small>'}`;
      foot.innerHTML = next || `<button class="act alt" data-a="close">${left ? '摊上空了，添点东西' : '今天的买主都来过了'}</button>`;
    } else {
      tip.innerHTML = `<p class="hg-line">${!left ? '今天的买主都来过了，明天再摆。' : ready ? '东西摆好了，请人来看看？' : '先挑几样东西摆上。'}</p><small>${left && ready ? '他开价，你说「再添点」。看脸色收手，加过头人就走了' : `${when(s)}，赶集的日子多来 ${Z.RULES.extra} 位买主`}</small>`;
      foot.innerHTML = next;
    }
    win.root.parentElement.querySelector('.hg-side').innerHTML = (G.StallUI ? G.StallUI.card(s, d) : '') + fameHtml(s) + trayHtml(s);
  }
  /** 站在柜台跟前的人放大一倍：脸色要看得清。 */
  const near = (img) => img.near || (img.near = G.Px.scale(img, 2));
  const SPOTS = [22, 45, 106, 129], RACK = [[34, 15], [106], [129], [20], [48]];      // 东西摆在柜台上哪几处：正中间让给买主。五格货台：头一样高出一层，摆在架子上
  function drawHaggle(dt) {
    const s = G.state, d = win.deal, lv = Z.fame(s), X = lv > 4 && G.StallArt, gold = X && lv > 5;
    win.t += dt;
    put((gold ? X : Y).counter(), 0, 0);
    // 路过的人
    for (let i = 0; i < win.pass.length; i++) { const u = ((clock * (0.035 + i * 0.012) + i * 0.4) % 1), left = i % 2, x = left ? 160 - u * 170 : u * 170 - 10; person(win.pass[i], x, 58 + i, left ? 'left' : 'right', Math.floor(clock * 6 + i) % 3); }
    if (s.clock >= 17.5) { c.fillStyle = 'rgba(24,20,60,0.42)'; c.fillRect(8, 12, 134, 52); }
    if (d) {
      const look = d.look || Y.BUYERS[d.type][d.who], t = win.t, inn = EASE(t / 0.5), away = d.state === 'talk' ? 0 : EASE((t - 0.7) / 0.8), dirOut = d.state === 'sold' ? -1 : 1;
      const x = HALF + (1 - inn) * 90 + away * 100 * dirOut, walk = (inn < 1 && d.state === 'talk') || away > 0, mad = d.state === 'talk' && d.face === 3 && !walk ? Math.round(Math.sin(clock * 40)) : 0;
      put(near(S.char(look)[walk ? (away ? (dirOut < 0 ? 'left' : 'right') : 'left') : 'down'][walk ? Math.floor(clock * 9) % 3 : 0]), x + mad - 16, 19 - (d.state === 'sold' && t < 0.6 ? Math.abs(Math.sin(t * 10)) * 5 : 0));
      if (inn > 0.9 && away < 0.5) {
        const m = Y.mood(d.face), up = win.faceT < 0.25 ? Math.round((1 - win.faceT / 0.25) * 4) : 0;
        const bx = x + 32, by = 25 - up;
        oval(bx, by, 13, 13, G.PAL.line); rect(bx - 14, by + 8, 6, 4, G.PAL.line); oval(bx, by, 12, 12, '#fffaf0'); rect(bx - 13, by + 9, 6, 2, '#fffaf0');
        put(m, bx - m.width / 2, by - m.height / 2);
      }
      if (d.state === 'sold' && away < 1) put(G.Icons.get(d.item), x - 8, 50);
    }
    const on = s.bazaar.tray.filter((id) => Z.stock(s, id) > 0);
    if (X && on.length) put(X.rack(gold), 16, DESK - 15);
    put((gold ? X : Y).desk(), 0, DESK);
    on.forEach((id, i) => {
      const [x, up = 0] = X ? RACK[i] : [SPOTS[on.length < 3 ? i + 1 : i]], picked = d && d.state === 'talk' && d.item === id, img = G.Icons.get(id), y = DESK + 1 - up;
      oval(x, y, 6, 1, 'rgba(58,36,52,0.35)');
      put(img, x - img.width / 2, y - img.height - (picked ? Math.abs(Math.sin(clock * 5)) * 4 : 0));
    });
    win.faceT = (win.faceT || 0) + dt;
    win.fx.draw(dt);
  }
  P.define('haggle', {
    title: '自家摊位',
    sub: () => when(G.state),
    cls: 'hg-sheet',
    render: () => `<div class="hg">${G.Arcade.html('hg-talk', '', 80)}<div class="hg-side"></div></div>`,
    onOpen: (body) => {
      const s = G.state, tray = s.bazaar.tray, seed = Math.floor(Math.random() * 400);
      openWin('haggle', body, { deal: null, order: tray.concat(goods(s).filter((id) => !tray.includes(id))), pass: [0, 1, 2, 3, 4].slice(0, Z.fame(s) > 7 ? 5 : 3).map((i) => S.look(seed + i * 13)), faceT: 9 });
      haggle();
    },
    onClose: shut,
    on: (a, d) => {
      const s = G.state, w = win;
      if (a === 'close') return P.close();
      if (a === 'put') { if (s.bazaar.tray.includes(d.id)) Z.unput(s, d.id); else if (!Z.put(s, d.id)) G.UI.toast(s.bazaar.tray.length >= Z.slots(s) ? '摊上摆满了，先拿下一样' : '手上没有了', 'warn'); }
      else if (a === 'call') { w.deal = Z.call(s); w.t = 0; w.faceT = 0; }
      else if (a === 'big') { const r = G.StallUI.hand(s, d.k); if (!r) return; w.deal = r; w.t = 0; w.fx.spark(HALF, 50, 40, ['#ffe27a', '#fff6c8', '#ff9a3c'], 80, 50); }
      else if (a === 'more' && w.t > 0.35) { Z.more(s, w.deal); w.faceT = 0; if (w.deal.state !== 'talk') w.t = 0; }
      else if (a === 'accept' && w.t > 0.35) { Z.accept(s, w.deal); w.t = 0; w.fx.spark(HALF, 50, 26, ['#ffe27a', '#fff6c8', '#ff9a3c'], 70, 50); }
      haggle();
      G.UI.refresh();
    },
  });

  // ---------- 戏台 ----------

  const LINE = 2.7;                              // 一句唱多久（秒），点一下就接着往下唱
  function opera() {
    const s = G.state, w = win, tip = q('.wok-tip'), foot = q('.wok-foot'), seen = Object.keys(G.PLAYS).filter((id) => s.bazaar.shows[id]);
    const bill = `<div class="op-bill">${Object.keys(G.PLAYS).map((id) => `<span class="${s.bazaar.shows[id] ? 'on' : ''}">${s.bazaar.shows[id] ? G.PLAYS[id].name : '？'}</span>`).join('')}</div>`;
    if (w.play) {
      const [who, text] = G.PLAYS[w.play].lines[w.i];
      tip.innerHTML = `<b>《${G.PLAYS[w.play].name}》</b><p class="op-line ${who ? 'right' : 'left'}">${words(text)}</p>`;
      foot.innerHTML = `<button class="act alt" data-a="next">${w.i < G.PLAYS[w.play].lines.length - 1 ? '接着听' : '好！'}</button>`;
      return;
    }
    const id = Z.show(s), today = Z.billed(s);
    tip.innerHTML = w.done ? `<b>台下一片叫好</b><span>${words('今晚店里的客人都在说戏，小费多三成')}</span>${bill}`
      : id ? `<b>今晚唱《${G.PLAYS[id].name}》</b><span>${words('看完了，今晚店里的小费多三成')}</span>${bill}`
      : `<b>${s.daily.bazaar.show ? '今晚的戏看过了' : today ? `今晚 ${Z.STAGE[0] - 12} 点开锣` : '今晚没有戏'}</b><span>${words(`赶集和过节的晚上唱戏，${when(s)}`)}</span>${bill}`;
    foot.innerHTML = id && !w.done ? '<button class="act go" data-a="watch">开锣</button>' : `<button class="act go" data-a="close">${w.done ? '回去了' : '知道了'}</button>`;
    if (seen.length === Object.keys(G.PLAYS).length && w.done) tip.querySelector('b').textContent = '八出戏全看过了！';
  }
  function drawOpera(dt) {
    const w = win, id = w.play || (w.done ? w.done : ''), open = !!id || !!Z.show(G.state);
    w.t += dt;
    put(Y.sky(G.state.clock), 0, 0);
    rect(0, 86, W, 18, '#5a4438');
    put(A.stage(open, Math.floor(clock * 1.2) % 2), 20, -4);
    if (id) {
      const line = w.play ? G.PLAYS[w.play].lines[w.i] : null, k = EASE(w.t / 0.6);
      V.ACTORS[id].forEach((look, i) => {
        const on = line && line[0] === i, hop = on ? Math.abs(Math.sin(w.t * 9)) * 2.4 * Math.max(0, 1 - w.t / 1.6) : 0, x = (i ? 94 : 56) + (i ? 1 : -1) * (w.i ? 0 : (1 - k) * 26);
        person(look, x, 65 - hop, w.done ? 'down' : on ? 'down' : i ? 'left' : 'right', w.i || k === 1 ? 0 : Math.floor(clock * 8) % 3);
        if (on && w.t < 1.4) { const bx = x + (i ? -13 : 13); oval(bx, 36, 6, 5, G.PAL.line); oval(bx, 36, 5, 4, '#fffaf0'); for (let n = 0; n < 3; n++) if (w.t * 6 > n) rect(bx - 3 + n * 3, 36, 1, 1, '#4a2f27'); }
      });
    }
    put(Y.crowd(G.state.day), 0, 84 + (w.done && w.t < 2 ? Math.round(Math.abs(Math.sin(clock * 9)) * 2) : 0));
    w.fx.draw(dt);
    if (w.play && w.t > LINE + 1.4) next();
  }
  function next() {
    const s = G.state, w = win;
    w.t = 0;
    if (w.i < G.PLAYS[w.play].lines.length - 1) { w.i++; G.bus.emit('bazaar:line', { who: G.PLAYS[w.play].lines[w.i][0] }); } else { w.done = w.play; w.play = ''; Z.watch(s); w.fx.spark(75, 56, 30, ['#ffe27a', '#ff9ab0', '#fff6c8'], 80, 50); G.UI.refresh(); }
    opera();
  }
  P.define('opera', {
    title: '戏台',
    sub: () => when(G.state),
    dialog: true,
    cls: 'wok-sheet play-sheet op-sheet',
    render: () => G.Arcade.html('playing'),
    onOpen: (body) => { openWin('opera', body, { play: '', i: 0, done: '' }); opera(); },
    onClose: shut,
    on: (a) => {
      const w = win;
      if (a === 'close') P.close();
      else if (a === 'watch') { w.play = Z.show(G.state); w.i = 0; w.t = 0; if (w.play) G.bus.emit('bazaar:gong', {}); opera(); }
      else if (a === 'next' && w.play && w.t > 0.3) next();
    },
  });

  // ---------- 观海轮 ----------

  const TURN = 12;                               // 转一圈几秒
  /** 转到顶上说的话：看故事走到哪一步了。 */
  function sight(s) {
    if (s.tale.home) return ['他抓着栏杆，不敢往下看。', '「当年在京城，我就往这边望。」'];
    return s.day < 11 ? ['小馆的灯笼，看着只有米粒大。', '官道尽头就是京城。他这会儿，在温书吧？']
      : s.day < 14 ? ['风从官道那头吹过来。', '会试的日子。他进考场了吧？'] : ['官道上走着好多人。', '哪一个是他呢？'];
  }
  function skyride() {
    const s = G.state, w = win, tip = q('.wok-tip'), foot = q('.wok-foot'), rode = Z.rode(s);
    if (w.phase === 'ride') { tip.innerHTML = '<p class="op-line"></p>'; foot.innerHTML = ''; w.said = ''; return; }
    tip.innerHTML = w.phase === 'done' ? `<b>${w.fresh ? '吹了海风，浑身轻快' : '又看了一回海'}</b><span>${words(w.fresh ? '今天走路快一成半' : '今天已经轻快过了')}</span>`
      : `<b>${words('转到顶上，看得见官道的尽头')}</b><span>${words(rode ? '今天坐过了，想看风景还能再坐' : '坐一圈，今天走路快一成半')}</span>`;
    foot.innerHTML = `${w.phase === 'done' ? '<button class="act alt" data-a="ride">再坐一圈</button><button class="act go" data-a="close">下去了</button>' : '<button class="act go" data-a="ride">坐上去</button>'}`;
  }
  function drawRide(dt) {
    const s = G.state, w = win, look = G.Year.look(s), dark = s.clock >= 17.5 || s.clock < 6, u = w.phase === 'ride' ? Math.min(1, w.t / TURN) : 0, h = (1 - Math.cos(u * Math.PI * 2)) / 2;
    w.t += dt;
    put(Y.sky(s.clock), 0, 0);
    for (let i = 0; i < 3; i++) { const x = ((clock * (2 + i) + i * 70) % 210) - 40; c.globalAlpha = dark ? 0.25 : 0.9; oval(x, 16 + i * 9, 13 - i * 2, 3, '#ffffff'); oval(x - 4, 14 + i * 9, 7, 3, '#ffffff'); c.globalAlpha = 1; }
    put(Y.beyond(look), 0, 6 + h * 4);
    put(Y.village(look, dark), 0, -20 + h * 72);
    if (dark) { c.fillStyle = 'rgba(24,20,60,0.38)'; c.fillRect(0, 0, W, 104); }
    for (let i = 0; i < 4; i++) { const t = (clock * 0.07 + i * 0.27) % 1, x = t * 190 - 20, y = 26 + i * 8 + Math.sin(clock * 1.4 + i * 2) * 4 + h * 6, f = Math.floor(clock * 5 + i) % 2; rect(x - 3, y - f, 3, 1, '#ffffff'); rect(x, y, 1, 1, '#ffffff'); rect(x + 1, y - f, 3, 1, '#ffffff'); }      // 海鸥
    const sway = Math.round(Math.sin(clock * 1.3) * 1);
    put(Y.cabin(), 0, sway);
    person(S.her(s), s.tale.home ? 64 : 75, 96 + sway, w.phase === 'ride' ? 'up' : 'down');
    if (s.tale.home) person(S.him(s), 87, 96 + sway, u > 0.3 && u < 0.7 ? 'down' : 'up');
    w.fx.draw(dt);
    if (w.phase !== 'ride') return;
    const text = u > 0.2 && u < 0.46 ? w.lines[0] : u >= 0.46 && u < 0.86 ? w.lines[1] : '';
    if (text !== w.said) { w.said = text; q('.op-line').innerHTML = words(text); }
    if (u >= 1) { w.phase = 'done'; w.fresh = Z.ride(s); G.UI.refresh(); skyride(); }
  }
  P.define('skyride', {
    title: '观海轮',
    sub: () => (Z.rode(G.state) ? '今天坐过了' : ''),
    dialog: true,
    cls: 'wok-sheet play-sheet op-sheet',
    render: () => G.Arcade.html('playing'),
    onOpen: (body) => { openWin('ride', body, { phase: 'start', lines: sight(G.state), said: '', fresh: false }); skyride(); },
    onClose: shut,
    on: (a) => {
      if (a === 'close') P.close();
      else if (a === 'ride' && win.phase !== 'ride') { win.phase = 'ride'; win.t = 0; G.bus.emit('bazaar:turn', {}); skyride(); }
    },
  });

  const DRAW = { haggle: drawHaggle, opera: drawOpera, ride: drawRide };
  /** 每帧调用（面板开着、世界停着的时候也要走）。 */
  V.update = (dt) => { clock += dt; if (win) DRAW[win.kind](Math.min(dt, 0.1)); };
  /** 正开着的小窗（测试用）。 */
  V.current = () => win;

  V.init = () => {
    const R = G.Render;
    R.things.push(things);
    R.actors.push(actors);
    R.signs.push(glow);
    R.signs.push(signs);
    G.Town.hear('bazaar:hello', (e) => R.float(e.x, e.y - 30, e.text, { color: '#fff3d6', dur: 2.2 }));
  };
})(globalThis.G = globalThis.G || {});
