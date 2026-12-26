// 雇人开的渔船，看得见的那一半：船开出海湾、开回来、拖着浪；夜里点着灯去送晚饭；号子、冒的字泡；点船、点人的回应。
// 规则在 village/crew.js、places/crewnight.js，船怎么画在 art/crew.js。盖了船才用得着，跟着晚到的那一批下载，一装进来就自己挂上。
(function (G) {
  'use strict';

  const C = G.Crew, A = G.CrewArt, R = G.Render, { clamp, TILE } = G;

  // ---------- 开在水上 ----------
  const WAKE = 2.8;                            // 尾浪几秒散掉
  const trail = [];                            // 尾浪：{ x, y, ang, k 多浓, t }
  let at = null;                               // 船这会儿在哪儿（像素）；停着、在外头是 null。她出了海，说的就是海图上

  /** 舱里看得见几篓：打鱼的回来满着，卖货的出去满着；送晚饭的是食盒，送掉一家少一摞。 */
  function cargo(d, out) {
    const q = d.dine;
    return q && q.on ? Math.ceil(3 * (1 - q.k / (q.stops.length || 1))) : (d.job === 'sell') === out && d.job !== 'scout' ? 3 : d.job === 'scout' && !out ? 1 : 0;
  }
  /** 正开着的船，跟人和房子一起按前后排。停着的归 G.Objects 画，这儿只管有人上了船就点上灯。 */
  function things(add, env) {
    const s = env.state, q = !G.Town.at && C.where(s), glow = (p, r) => G.Water.lit.push({ x: q.x * TILE + p.lamp.x, y: q.y * TILE + p.lamp.y, r });
    at = null;
    if (!q || !q.go) { if (q && C.aboard()) glow(A.docked(s, C.level(s)), 44); return; }
    const { st, u } = C.phase(s), { night } = C.voyage(s), out = st === 'leave', x = q.x * TILE, y = q.y * TILE;
    const hoist = clamp(out ? (u - 0.05) / 0.3 : (1 - u) / 0.24, 0, 1);      // 出去一路升帆，快到了落帆
    const p = A.ship({ lv: C.level(s), ang: q.bow, hoist, k: Math.floor(env.time * 2.6) % 2, crew: A.aboard(), load: cargo(s.daily.crew, out), meal: night });
    at = { x, y, ang: q.bow, go: q.go, seen: q.seen };
    add(y + 15, p.c, Math.round(x - p.ax), Math.round(y - p.ay + Math.sin(env.time * 1.8)), q.seen);
    if (G.Town.muted) return;
    glow(p, 44 * q.seen);
    if (night) G.Water.lit.push({ x, y: y - 14, r: 60 * q.seen, cool: true });      // 整条船看得清就够了：再添一层暖光，站船头的脸就白了
  }
  /** 尾浪：船尾两道往外散开的白沫，中间一道搅碎的水。 */
  function wake(wg, cam, time, dt) {
    for (const q of trail) q.t += dt;
    while (trail.length && trail[0].t > WAKE) trail.shift();
    if (at) {
      const { L } = A.size(C.level(G.state)), x = at.x - Math.cos(at.ang) * L * 0.42, y = at.y - Math.sin(at.ang) * L * 0.42, last = trail[trail.length - 1];
      if (!last || Math.hypot(last.x - x, last.y - y) > 4) trail.push({ x, y, ang: at.ang, k: at.go * at.seen, t: 0, n: last ? last.n + 1 : 0 });
    }
    for (const q of trail) {
      const a = q.t / WAKE, off = 5 + q.t * 7, k = q.k * (1 - a), nx = -Math.sin(q.ang), ny = Math.cos(q.ang), e = (G.hash2(q.n, 3) - 0.5) * 9;
      wg.fillStyle = `rgba(240,253,255,${(k * 0.75).toFixed(3)})`;
      for (const s of [-1, 1]) wg.fillRect(Math.round(q.x + nx * off * s - cam.x), Math.round(q.y + ny * off * s * 0.86 - cam.y), a < 0.5 ? 3 : 2, 1);
      if (a > 0.5) continue;
      wg.fillStyle = `rgba(190,234,244,${(k * 0.6).toFixed(3)})`;
      wg.fillRect(Math.round(q.x + nx * e - cam.x), Math.round(q.y + ny * e - cam.y), 3, 1);
    }
  }

  // 她也在海上：渔船在那片海里绕着圈下网，船尾一串浮子；夜里点着灯，一盏一盏挨家送。开到跟前，喊她一声
  const CRY = [['掌柜的——！', '哎——！这边！', '掌柜的来啦！', '嘿——哟！'], ['开饭喽——！', '这几家我们送！', '掌柜的，歇着吧！', '汤没洒——！']];
  let near = false;
  function meet(add, dt, lamps) {
    const s = G.state, d = s.daily.crew, v = C.voyage(s), q = v && C.spot(s), time = R.time;
    at = null;
    if (q) {
      const x = q.x * TILE, y = q.y * TILE, far = G.dist(x, y, G.player.x, G.player.y) / TILE, slow = q.go < 1;
      at = { x, y, ang: q.bow, go: q.go, seen: 1 };
      if (slow && !v.night && d.job === 'fish') for (let i = 3; i < 14; i++) {
        const f = C.spot(s, i * 0.045), bob = Math.round(Math.sin(time * 2 + i));
        R.wg.fillStyle = '#e8f7fb'; R.wg.fillRect(R.sx(f.x * TILE) - 2, R.sy(f.y * TILE) + 2 + bob, 5, 1);
        R.wg.fillStyle = i % 2 ? '#e8663c' : '#fff1d4'; R.wg.fillRect(R.sx(f.x * TILE) - 1, R.sy(f.y * TILE) - 1 + bob, 3, 3);
      }
      R.wg.drawImage(G.SeaArt.shade(34, 14), R.sx(x) - 34, R.sy(y) - 8);
      const p = A.ship({ lv: C.level(s), ang: q.bow, hoist: slow ? 0.5 : 1, k: Math.floor(time * 2.6) % 2, crew: A.aboard(), load: cargo(d, v.to - s.clock > 4), meal: v.night });
      add(y, p, x, y, Math.round(Math.sin(time * 1.6)));
      lamps.push({ x: x + p.lamp.x, y: y + p.lamp.y, r: 46, foot: y + 14 }, { x, y: y - 14, r: 54 });
      if (!near && far < C.MEET) { R.float(x, y - 46, G.pick(CRY[+v.night]), { color: '#fff3d6', dur: 2.6, big: true }); G.Audio.play('shanty', 0.7); }
      near = far < C.MEET + (near ? 4 : 0);
    } else near = false;
    wake(R.wg, R.cam, time, dt);
  }

  // 头一回画到要现画：趁人上了船、趁快回来，一张一张先备好
  let todo = [], ready = '';
  function brew() {
    const t = performance.now();
    while (todo.length && performance.now() - t < 5) todo.shift()();
    if (todo.length) setTimeout(brew, 30);
  }
  function ahead(s) {
    const d = s.daily.crew, q = d.dine, v = C.voyage(s), back = !!v, n = C.aboard(), key = `${s.day}:${back}:${q.on ? `晚 ${q.n}` : n}:${C.level(s)}`;
    if (ready === key || !(v ? v.to - s.clock < 1 : q.on || (d.on === 0 && n > 0 && n >= C.hands(s).length))) return;      // 晚上人一齐就走，去端菜的时候就得备上
    ready = key;
    const busy = todo.length;
    todo = A.ahead({ lv: C.level(s), crew: A.aboard(q.on === 1 && q.who), load: cargo(back || q.on ? d : { job: s.crew.job }, !back), meal: q.on > 0, back });
    if (!busy) brew();
  }

  R.things.push(things);
  R.under.push(wake);
  G.SeaView.things.push(meet);
  G.Px.onLost(() => { ready = ''; });

  /** 每帧：该备的画备一备。 */
  const tick = () => { const s = G.state; if (s && C.level(s) && !G.Sim.paused) ahead(s); };
  R.signs.push(tick);

  // ---------- 听得见 ----------
  // 她在村里哪儿都听得见一声号子，离得远就小声些；人在外镇，回来的消息捎过去
  const FAR = 30 * TILE;
  const play = (name, x, y, vol) => G.Audio.play(name, (vol || 1) * clamp(1.15 - G.dist(x, y, G.player.x, G.player.y) / FAR, 0.2, 1));
  const BERTH = { x: 42.2 * TILE, y: 35 * TILE };
  function call(text) {
    R.float(BERTH.x, BERTH.y - 34, text, { color: '#fff3d6', dur: 2.6, big: true });
    play('shanty', BERTH.x, BERTH.y);
  }
  /** 带回来什么，一句话。 */
  function brought(e, all) {
    const f = e.find && C.FINDS.find((q) => q.id === e.find), got = [e.sold ? `${e.sold} 条都卖了` : '', all ? `带回 ${all} 条鱼` : '', f ? `带回${f.name}` : ''].filter(Boolean);
    return `渔船回来了，${got.length ? `${got.join('，')}，` : ''}挣了 ${e.coins} 金币`;
  }
  const { hear } = G.Town, { on } = G.bus, toast = G.UI.toast, told = {};
  hear('crew:aboard', (e) => { R.burst(e.x, e.y + 6, 7, ['#e9fbff', '#a9dcea'], 30, 110, 0.5); play('hop', e.x, e.y, 0.5); });
  hear('crew:cast', (e) => { call('嘿——哟！'); if (e.first) toast('渔船出海了，下午四点多回来'); });
  hear('crew:back', () => call('回来喽——！'));
  on('crew:back', (e) => toast(brought(e.entry, e.all), 'good'));
  hear('crew:hail', (e) => R.gather(e.x, e.y - 8, e.got));
  for (const evt of ['sea:go', 'sea:home']) on(evt, () => { trail.length = 0; near = false; });      // 换了一张地图，浪不能跟过去
  hear('crew:lift', (e) => { const n = G.npcs.find((q) => q.res === e.resident); if (n && R.sees(n.actor.x, n.actor.y)) play('crate', n.actor.x, n.actor.y, 0.3); });
  on('crew:grow', (e) => toast(`${e.resident.name}「${C.GIFTS[C.gift(G.state, e.resident)].name}」，又长一颗星`, 'good'));
  on('decor:use', (e) => { if (e.id === 'seabell') G.Audio.play('toll', 0.7); });

  // 傍晚送晚饭：来端菜、开船、靠岸各说一声。人在外镇，也捎个信
  const lamps = (ids) => ids.map((id) => G.SeaLore.PEOPLE[id].name).join('、');
  on('crew:fetch', (e) => { if (e.first) toast('船工来端菜了，替你给海上的灯送晚饭。不想叫他们送，点渔船关掉'); });
  hear('crew:take', (e) => { R.float(e.x, e.y - 36, '给海上的灯送去！', { color: '#fff3d6', dur: 2.4 }); play('crate', e.x, e.y, 0.6); });
  hear('crew:dine', () => call('开船喽——！'));
  on('crew:dine', (e) => toast(`渔船点着灯出去了，给${e.ids.length > 2 ? ` ${e.ids.length} 盏灯` : lamps(e.ids)}送晚饭，${Math.ceil(e.to)} 点以前回来`));
  hear('crew:undo', (e) => { if (e.x) R.float(e.x, e.y - 36, '先紧着客人，过会儿再来', { color: '#fff3d6', dur: 2.4 }); });
  on('crew:undo', (e) => { if (e.ask) toast('菜让客人先点走了，这一趟没走成', 'warn'); });
  on('crew:fed', (e) => { const l = G.Sea.trip && G.SeaMap.light(e.id); if (l) R.float(l.x * TILE, l.y * TILE - G.SeaView.MAST[e.id] - 6, `船工送到了 +${e.coins}`, { color: '#ffe0a0', dur: 2.6 }); });
  hear('crew:dined', () => call('回来喽——！'));
  on('crew:dined', (e) => {
    const { ids, coins, gift, word, story } = e, thanks = Object.keys(gift).map((it) => `${G.Panels.itemName(it)} ×${gift[it]}`).join('、'), next = story && told.next !== G.state.day;
    toast(!ids.length ? '送晚饭的船回来了，灯底下的都吃过了，菜放回台上了' : `送晚饭的船回来了，${ids.length > 2 ? `${ids.length} 盏灯都吃上了` : `给${lamps(ids)}送到了`}，挣了 ${coins} 金币${thanks && `，捎回${thanks}`}`, 'good');
    if (next) told.next = G.state.day;                                          // 一天提一回
    [word && C.tell(word), next && `单子上写着「${G.SeaLore.LIST[G.SeaMap.LIGHTS.findIndex((l) => l.id === story)]}」的那盏灯，等你亲自去`]
      .filter(Boolean).forEach((text, i) => setTimeout(() => toast(text), 1600 * (i + 1)));      // 一句一句说，别挤成一堆
  });

  // ---------- 点得着 ----------
  const P = G.Panels, { fresh } = G.CrewUI, diary = () => P.open('crewlog');
  G.Sim.extras.push({
    /** 正开着的船；刚回来的船工，点他就把日记念给她听。 */
    pick(x, y) {
      const s = G.state, n = fresh(s) && s.daily.crew.on > 1 && G.Residents.pick(x, y);
      if (n && s.daily.crew.who.includes(n.res.id)) { diary(); return true; }
      if (!at || Math.hypot(x - at.x, (y - at.y) * 1.3) > A.size(C.level(s)).L * 0.6) return false;
      P.open('crew');
      return true;
    },
  });

  // 老周刚把本子拿出来：头一页当场就念
  on('side:step', (e) => { if (e.id === 'crew4') setTimeout(() => { if (fresh(G.state) && !P.isOpen() && !G.Scenes.on()) diary(); }, 700); });

  // ---------- 大按钮 ----------
  const asks = G.UI.asks, daily = (s, key) => told[key] !== s.day && !G.Hours.due(s);      // 一天提一回的
  const pier = () => { const q = C.GANG[0]; G.Sim.navigate({ x: (q.x + 0.5) * TILE, y: (q.y + 0.5) * TILE }); };
  asks.soon.push((s) => (C.aboard() && C.waits(s) ? { act: 'crew-off', label: '船工上了船，等你一句话 · 去送送', go: pier } : null));
  asks.later.push((s) => {
    const d = s.daily.crew;
    if (!C.level(s)) return null;
    if (d.on > 1 && !G.Side.past(s, 'crew4') && s.clock < 17) return { act: 'crew-in', label: '渔船靠岸了 · 去接一接', go: pier };
    if (fresh(s)) return { act: 'crew-log', label: d.on > 1 ? '渔船回来了 · 念航海日记' : '昨天的航海日记 · 念一念', go: diary };
    if (!C.hands(s).length && G.Residents.openings(s).includes('sailor') && daily(s, 'hire')) return { act: 'crew-hire', label: '渔船还没人开 · 请位船工', go: () => { told.hire = s.day; P.open('people'); } };
    if (C.hands(s).length && s.crew.job !== 'sell' && G.fishCount(s) >= G.fishCap(s) && daily(s, 'sell')) return { act: 'crew-sell', label: '鱼篓满了 · 叫渔船拉去卖', go: () => { told.sell = s.day; C.sail(s, { job: 'sell' }); P.open('crew', { tab: 'job' }); } };
    return null;
  });
})(globalThis.G = globalThis.G || {});
