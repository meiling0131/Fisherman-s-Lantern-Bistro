// 顶栏和底下的按钮：时辰、金币、点单条、任务条、横幅、灯笼、动作键，每 0.2 秒照着 G.state 对一遍；手上没事的时候，该看的自己弹出来。
// 大按钮说什么在 ui/service.js，提示条在 ui/toast.js，标题页在 ui/title.js，一块块面板见 ui/panels.js。
(function (G) {
  'use strict';

  const U = G.UI, { ico } = U, { url } = G.Icons;

  let hud = null, cache = {}, big = null;      // cache 上一遍写的是什么，没变就不动节点；big 大按钮上现在这句
  const el = {};
  const RUN_BEACH = { x: 19, y: 29 };       // 海边来鱼汛时，站在这儿够得着

  // ---------- 搭建 ----------
  function build() {
    hud.innerHTML = `
      <div class="top">
        <button class="chip time" aria-label="今天的日程">${ico('sun')}<span class="day"></span><span class="clock"></span><i class="more"></i></button>
        <div class="spacer"></div>
        <div class="chip stars" aria-label="口碑"></div>
        <button class="chip gear" aria-label="设置">${ico('gear')}</button>
        <div class="break"></div>
        <div class="chip res coin" aria-label="金币">${ico('coin')}<b>0</b></div>
        <div class="chip res wood" aria-label="木头">${ico('wood')}<b>0</b></div>
        <div class="chip res stone" aria-label="石头">${ico('stone')}<b>0</b></div>
        <div class="chip res fish" aria-label="鱼篓">${ico('basket')}<b>0/20</b></div>
      </div>
      <div class="tickets" aria-label="客人点的菜" hidden></div>
      <div class="mission"><button class="quest none">${ico('scroll')}<span class="q-text"></span><span class="q-prog"></span></button>
        <button class="route" hidden></button></div>
      <div class="evs">${['slide', 'day', 'sea', 'trip', 'glow', 'run', 'book', 'bath', 'feast', 'farm', 'sweet'].map((k) => `<button class="ev ${k}" data-ev="${k}" hidden><img class="ico" alt="" draggable="false"><span></span><b></b><i></i></button>`).join('')}</div>
      <button class="lamp" aria-label="点亮渔火" hidden><span class="combo" hidden><b></b><i></i></span>
        <span class="lamp-art"><img src="${url('lampOff')}" alt="" draggable="false"><img class="lit" src="${url('lampOn')}" alt="" draggable="false"></span><em></em></button>
      <button class="service" hidden></button>
      <div class="stick" aria-hidden="true"><i></i></div>
      <button class="act-key idle" aria-label="动作"><img class="ico" alt="" draggable="false"><span></span></button>
      <div class="toasts" aria-live="polite"></div>
      <div class="bottom">
        <button class="btn open" data-a="open">${ico('closed', 'l')}<span>已打烊</span></button>
        <button class="btn build" data-a="build">${ico('hammer', 'l')}<span>建造</span><i class="dot"></i></button>
        <button class="btn people" data-a="people">${ico('people', 'l')}<span>居民</span><i class="dot"></i></button>
        <button class="btn bag" data-a="bag">${ico('basket', 'l')}<span>背包</span></button>
      </div>`;
    const q = (sel) => hud.querySelector(sel);
    el.timeIco = q('.time img');
    el.day = q('.time .day');
    el.clock = q('.time .clock');
    el.stars = q('.stars');
    el.coinChip = q('.coin'); el.coin = q('.coin b');
    el.woodChip = q('.wood'); el.wood = q('.wood b');
    el.stoneChip = q('.stone'); el.stone = q('.stone b');
    el.fishChip = q('.fish'); el.fish = q('.fish b');
    el.mission = q('.mission'); el.quest = q('.quest'); el.qText = q('.q-text'); el.qProg = q('.q-prog');
    el.route = q('.route');
    el.service = q('.service');
    U.basket = () => el.fishChip.getBoundingClientRect();
    el.route.onclick = () => { G.Sim.navigate(G.Sim.guide()); sync(); };      // 按下那一刻现算：条子上写的那样，她顺手可能刚做完
    el.service.onclick = () => { if (big.go) big.go(); sync(); };
    el.tickets = q('.tickets');
    el.tickets.addEventListener('click', (e) => { const b = e.target.closest('.slip'); if (b) { tick(); onTicket(b.dataset.key); } });
    for (const node of hud.querySelectorAll('.ev')) el['ev-' + node.dataset.ev] = { node, img: node.querySelector('img'), text: node.querySelector('span'), n: node.querySelector('b'), bar: node.querySelector('i') };
    q('.evs').addEventListener('click', (e) => { const b = e.target.closest('.ev'); if (b) { tick(); onEvent(b.dataset.ev); } });
    el.lamp = q('.lamp'); el.lampLit = q('.lamp .lit'); el.lampText = q('.lamp em');
    el.combo = q('.combo'); el.comboN = q('.combo b'); el.comboBar = q('.combo i');
    el.lamp.addEventListener('click', onLamp);
    el.open = q('.btn.open'); el.openIco = q('.btn.open img'); el.openLabel = q('.btn.open span');
    el.buildDot = q('.btn.build .dot');
    el.peopleDot = q('.btn.people .dot');
    el.key = q('.act-key'); el.keyIco = q('.act-key img'); el.keyText = q('.act-key span');
    el.key.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button) return;
      el.key.classList.add('down');
      if (lookingAway()) G.Render.back(); else G.Input.press(true);
      syncKey();
    });
    for (const evt of ['pointerup', 'pointercancel', 'pointerleave']) el.key.addEventListener(evt, () => { el.key.classList.remove('down'); G.Input.press(false); });
    G.Input.wear(q('.stick'));

    const tick = () => G.Audio.play('tap');
    q('.gear').addEventListener('click', () => { tick(); G.Panels.open('settings'); });
    q('.time').addEventListener('click', () => { tick(); G.Panels.open('plan'); });
    el.quest.addEventListener('click', () => { tick(); onQuest(); });
    q('.bottom').addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      tick();
      const a = b.dataset.a;
      if (a === 'open') G.Sim.door();
      else G.Panels.open(a);
    });
  }

  function onLamp() {
    const s = G.state;
    if (G.Glow.active()) U.toast('渔火正亮着，快上菜，菜价翻倍', 'good');
    else if (s.glow < 100) U.toast(`渔火攒到 ${Math.floor(s.glow)}%。${s.daily.lamps ? `今天点过 ${s.daily.lamps} 回，越往后攒得越慢` : '上菜、掌勺、抓大鱼都能添火'}`);
    else G.Sim.light();
    sync();
  }
  /** 别的模块登记自己的横幅：U.strips.day = { data(s) -> { icon, text, n, frac } | null, tap() }。名字要在 build() 的 .evs 里。 */
  U.strips = {};
  /** 点顶上的横幅：去该去的地方。 */
  function onEvent(kind) {
    if (U.strips[kind]) { U.strips[kind].tap(); return sync(); }
    const run = G.Events.run;
    if (kind === 'trip') G.Sim.visit(G.map.objects.find((o) => o.act === 'cart'));
    else if (kind === 'glow') U.toast('渔火时刻：菜价翻倍，客人不会等急');
    else if (kind === 'run' && run) {
      const at = run.kind === 'sea' ? RUN_BEACH : G.map.spots.fisherRiver[1];
      G.Sim.navigate({ x: at.x * G.TILE + 8, y: at.y * G.TILE + 8 });
    } else if (kind === 'book') {
      const it = G.Booking.lack(G.state);
      if (it) G.Panels.seek(it); else G.Panels.open('plan');
    } else if (kind === 'feast') G.Panels.open('plan');
    sync();
  }
  /** 点一张单子：好了的端过去，没做的去灶台做。客房的单子：上楼去那间房。 */
  function onTicket(key) {
    if (key.startsWith('room:')) { G.Sim.toRoom(+key.slice(5)); return sync(); }
    const t = G.Orders.tickets(G.state).find((q) => q.key === key);
    if (!t) return;
    const ready = t.list.filter((c) => c.order);
    if (ready.length) ready.forEach((c) => G.Sim.order(c));
    else if (t.stages.todo) G.Sim.cook(t.id, t.hint);
    else U.toast(t.stage === 'cooking' ? '灶上正做着，好了单子会变成金色' : '料用完了，客人马上改点别的');
    sync();
  }

  function onQuest() {
    if (!G.Quests) return;
    const q = G.Quests.now(G.state);
    if (!q) return;
    if (q.done) G.Quests.claimAll(G.state);     // 完成了：点一下直接领，后头早就做完的一起领
    else G.Panels.open('quest');                // 没完成：看看怎么做
  }

  // ---------- 同步显示 ----------
  function set(key, value, fn) {
    if (cache[key] === value) return;
    const first = !(key in cache);
    cache[key] = value;
    fn(value, first);
  }
  function bump(node, first) {
    if (first) return;
    node.classList.remove('bump');
    void node.offsetWidth;
    node.classList.add('bump');
  }

  /** 东西自己进来了：牌子底下冒一个「+n」，不在跟前也看得见。 */
  function gain(got) {
    const n = { fish: 0, wood: 0, stone: 0 };
    for (const it of Object.keys(got)) if (it === 'wood' || it === 'stone') n[it] += got[it]; else if (G.ITEMS[it].kind === 'fish') n.fish += got[it];
    for (const k of Object.keys(n)) {
      if (!n[k]) continue;
      const chip = el[k + 'Chip'], old = chip.querySelector('.gain'), b = document.createElement('i');
      if (old) { n[k] += +old.dataset.n; old.remove(); }      // 前脚后脚进来的，加在一起报
      b.className = 'gain'; b.dataset.n = n[k]; b.textContent = '+' + n[k];
      b.addEventListener('animationend', () => b.remove());
      chip.appendChild(b);
    }
  }

  /** 顶上的一条横幅。data: { icon, text, n, frac }，没有就收起来。 */
  function banner(kind, data) {
    const b = el['ev-' + kind];
    set('ev:' + kind, !!data, (v) => { b.node.hidden = !v; });
    if (!data) return;
    set('evi:' + kind, data.icon, (v) => { b.img.src = url(v); });
    set('evt:' + kind, data.text, (v) => { b.text.textContent = v; });
    set('evn:' + kind, data.n, (v) => { b.n.textContent = v; });
    b.bar.style.width = Math.round(100 * G.clamp(data.frac, 0, 1)) + '%';
  }

  // ---------- 点单条 ----------
  const STAGE = { ready: '端', todo: '做', cooking: '在做', lack: '没料', own: '厨师不会' };
  const HINT = { spice: '要辣的', rice: '带饭的', veg: '带青菜', soup: '要热汤' };
  const slips = new Map();               // 单子的 key -> 节点；换样子不换节点，免得手指按着的时候没了
  const hintName = (h) => HINT[h] || G.ITEMS[h].name + '就行';
  const hintIcon = (h) => (h === 'soup' ? 'pot' : h);
  /** n 张单子里挂得下几张；挂不下的留一截写 +几（宽度和 css 里的 .slip 对得上）。 */
  function slipRoom(n) {
    const w = window.innerWidth, h = window.innerHeight, big = w >= 700 && h >= 700, flat = w > h && h <= 520;
    const room = w - 24 - (flat ? 76 : 0) - (G.state.lots && !(flat && w >= 620) ? 58 : 0), one = big ? 83 : 62;
    return n * one <= room ? n : Math.max(1, Math.floor((room - 40) / one));
  }
  const WANT = { water: 'kettle', dish: 'tray', bed: 'bed' };
  /** 楼上的客人要东西，也挂一张单子。请了小二就归他管。 */
  const roomTickets = (s) => G.Inn.mine(s).filter((q) => q.kind !== 'bed')
    .map((q) => ({ key: 'room:' + q.room, icon: WANT[q.kind], name: G.Inn.NAMES[q.room] + '房', stage: q.ok ? 'room' : 'lack', say: q.ok ? '送去' : '没菜', n: 1, left: 1 }));
  function syncTickets(s) {
    const away = G.Sim.staffed(s) && !G.Hours.near();              // 店里有人照应，自己又走远了：不用盯着单子
    const all = G.Town.at ? [] : (away ? [] : G.Orders.tickets(s)).concat(roomTickets(s)), list = all.slice(0, slipRoom(all.length));
    const keys = list.map((t) => t.key).join(), more = all.length - list.length;
    set('tickets', !!all.length, (v) => { el.tickets.hidden = !v; });
    for (const [key, node] of slips) if (!list.some((t) => t.key === key)) { node.remove(); slips.delete(key); }
    for (const t of list) {
      let node = slips.get(t.key);
      if (!node) {
        node = U.node(`<button class="slip" data-key="${t.key}">${ico(t.icon || t.id || hintIcon(t.hint), 'l')}<b></b><span>${t.name || (t.id ? G.RECIPES[t.id].name : hintName(t.hint))}</span><i></i><em></em></button>`);
        slips.set(t.key, node);
      }
      const own = t.own && t.stage === 'todo';                 // 请了厨师，可这道得自己做
      set('tk:' + t.key, [t.stage, t.n, t.special, t.party, t.left < 0.3, own].join(), (v, first) => {
        node.className = `slip ${t.stage}${t.hint ? ' loose' : ''}${t.special ? ' special' : t.party ? ' party' : ''}${own ? ' own' : ''}${t.left < 0.3 && t.stage !== 'ready' ? ' hurry' : ''}`;
        node.querySelector('b').textContent = t.n > 1 ? '×' + t.n : '';
        const say = t.say || STAGE[own ? 'own' : t.stage];
        node.querySelector('em').textContent = say;
        node.setAttribute('aria-label', `${node.querySelector('span').textContent}，${t.icon ? '' : t.n + ' 桌，'}${own ? '厨师还不会，自己做' : say}`);
        if (t.stage === 'ready') bump(node, first);
      });
      node.querySelector('i').style.width = Math.round(100 * t.left) + '%';
    }
    for (const key of Object.keys(cache)) if (key.startsWith('tk:') && !slips.has(key.slice(3))) delete cache[key];
    set('tkOrder', keys + '+' + more, () => {
      for (const t of list) el.tickets.appendChild(slips.get(t.key));
      let tail = el.tickets.querySelector('.rest');
      if (tail) tail.remove();
      if (more) el.tickets.appendChild(U.node(`<div class="rest">+${more}</div>`));
    });
  }

  function syncEvents(s) {
    const L = G.Glow, run = G.Events.run, home = G.Town.at && G.Town.news(s);
    for (const k of Object.keys(U.strips)) banner(k, U.strips[k].data(s));
    banner('trip', home && { icon: home.open ? 'open' : 'closed', frac: (G.Town.LATE - s.clock) / (G.Town.LATE - G.DAY_START),
      text: home.idle ? '家里到点开了门，没人照应' : home.open ? `家里开着门，${home.guests ? home.guests + ' 位客人' : '等客人来'}` : home.guests ? `家里收了牌，还有 ${home.guests} 位在吃` : '家里' + G.Hours.say(s), n: home.earned ? '+' + home.earned : '' });
    banner('glow', L.active() && { icon: 'open', text: '渔火时刻，菜价翻倍', n: '+' + L.result.earned, frac: L.left / L.dur });
    banner('run', run && { icon: 'wave', text: run.kind === 'sea' ? '海边来鱼汛了，快去' : '河里来鱼汛了，快去', n: run.streak > 1 ? `连抓 ${run.streak}` : `${run.caught} 条`, frac: 1 - run.t / run.dur });
    const o = G.Booking.today(s), here = o && o.state === 'in', have = o && o.n - G.Booking.short(s);
    banner('book', o && (here || !o.state) && {
      icon: o.dish, frac: here ? o.got / o.n : have / o.n, n: here ? `端上 ${o.got}/${o.n}` : have < o.n ? `料 ${have}/${o.n}` : '料齐了',
      text: here ? `${o.who}那桌` : `${G.Booking.when(o)}订桌：${G.RECIPES[o.dish].name}`,
    });
    const f = G.Feast.today(s), top = f && f.medal >= 3;
    banner('feast', f && {
      icon: 'plaque' + (top ? 3 : f.medal + 1), n: `${f.sold} 份`, frac: top ? 1 : f.sold / f.goals[f.medal],
      text: G.THEMES[f.theme].name + (top ? '，金匾到手' : `，再卖 ${f.goals[f.medal] - f.sold} 份得${G.Feast.MEDALS[f.medal + 1]}`),
    });

    const lit = L.active(), pct = lit ? Math.round((100 * L.left) / L.dur) : s.glow;
    set('lamp', s.stats.served > 0 || s.glow > 0, (v) => { el.lamp.hidden = !v; });
    // 灯笼罩子只占图的中间一段，按这一段来露
    set('lampFill', pct, (v) => { el.lampLit.style.clipPath = `inset(${v >= 100 ? 0 : v <= 0 ? 100 : 76 - 62 * v / 100}% 0 0 0)`; });
    set('lampState', lit ? 'on' : s.glow >= 100 ? 'full' : '', (v) => { el.lamp.className = 'lamp ' + v; });
    set('lampText', lit ? Math.ceil(L.left) + ' 秒' : s.glow >= 100 ? '点亮' : '', (v) => { el.lampText.textContent = v; });
    set('combo', L.combo > 1 ? L.combo : 0, (v, first) => { el.combo.hidden = !v; el.comboN.textContent = '连上 ' + v; if (v) bump(el.combo, first); });
    if (L.combo > 1) el.comboBar.style.width = Math.round((100 * L.comboT) / L.WINDOW) + '%';
  }

  // ---------- 动作键 ----------
  const FAR = 5;                         // 拖着画面看出去这么多格，动作键就变成「回到身边」
  const KEY = {
    stove: 'pan', home: 'bed', sign: 'open', shop: 'bag', trap: 'basket', boat: 'boat', skiff: 'boat', feast: 'plaque3', build: 'hammer',
    bed: 'bed', calendar: 'plan', window: 'sun', medals: 'plaque3', lots: 'lots', table: 'tea', basket: 'cat', trophy: 'basket', plant: 'veg', shelf: 'book', heater: 'flame', hopes: 'lantern', palace: 'lantern', door: 'boots', wardrobe: 'dress',
    guest: 'chat', seaview: 'wave', up: 'up', well: 'pail', persimmon: 'persimmon',
    slope: 'slide', swap: 'bag', gate: 'chat',
    stairs: 'up', down: 'down', desk: 'key', station: 'cart', cart: 'cart', market: 'basket', folk: 'chat', chat: 'chat', camel: 'heart', branch: 'lantern', farm: 'farm',
  };
  const MART = { buy: 'coin', fresh: 'basket', mine: 'chat', toss: 'ring', scoop: 'goldfish', prize: 'token', cloth: 'dress', crab: 'crab', stage: 'mask', sky: 'skywheel' };      // 大集的摊子
  const lookingAway = () => G.Render.away() > FAR;
  const holding = (id) => G.Auto.IDS.includes(id) && G.Auto.count(G.state, id) > 0;
  const keyIcon = (n) => (n.target && n.target.icon ? n.target.icon : n.kind === 'cat' ? 'cat' : n.kind === 'farm' ? G.Farm.CROPS[G.state.farm.big.id].item : n.kind === 'light' ? 'lantern' : n.kind === 'dash' || n.label === '出海' ? 'sloop' : n.target.kind === 'camel' ? 'heart' : n.target.act === 'bazaar' ? MART[n.target.id] : n.target.act === 'race' ? n.target.id : n.target.act === 'master' ? G.TOWNS[G.Town.at].dish : n.target.act === 'fair' ? G.FestArt.emblem(n.target.id) : n.kind === 'serve' ? 'tray' : n.kind === 'tree' ? 'wood' : n.kind === 'rock' ? 'stone'
    : n.target.act === 'room' ? WANT[G.state.inn.rooms[n.target.id].ask] || 'bed' : n.target.sp ? n.target.sp : n.target.id === 'garden' && G.state.garden.ripe ? 'veg' : n.target.act === 'build' && holding(n.target.id) ? { lumber: 'wood', quarry: 'stone' }[n.target.id] || 'basket' : n.target.act === 'furn' ? 'fu_' + n.target.id : KEY[n.target.act] || 'hand');
  /** 动作键上画什么、写什么：跟着身边的东西变。 */
  function syncKey() {
    const away = lookingAway(), n = away ? null : G.Sim.near();
    set('key', away ? 'boots|回到身边' : n ? `${keyIcon(n)}|${n.label}` : 'hand|', (v) => {
      const [icon, label] = v.split('|');
      el.keyIco.src = url(icon);
      el.keyText.textContent = label;
      el.key.classList.toggle('idle', !label);
      el.key.setAttribute('aria-label', label || '动作');
    });
  }

  function sync() {
    const s = G.state;
    if (!s || !hud || G.Town.muted) return;      // 家里那一遍里，地图和人都换成了村里的，不照着它画
    set('stickSide', s.settings.stick, (v) => { hud.classList.toggle('flip', v === 'right'); hud.classList.toggle('nostick', v === 'off'); });
    set('day', `第${s.day}天 · ${G.Year.term(s) || s.daily.weather}`, (v) => { el.day.textContent = v; });
    set('clock', G.fmtTime(s.clock), (v) => { el.clock.textContent = v; });
    set('sky', G.Icons.sky(s), (v) => { el.timeIco.src = url(v); });
    set('coins', s.coins, (v, first) => { el.coin.textContent = v; bump(el.coinChip, first); });
    set('wood', s.wood, (v, first) => { el.wood.textContent = v; bump(el.woodChip, first); });
    set('stone', s.stone, (v, first) => { el.stone.textContent = v; bump(el.stoneChip, first); });
    const out = !!G.Town.at, n = out ? G.Town.fishes() : G.fishCount(s), cap = G.fishCap(s);      // 人在外头，看自己背着几条
    set('fish', out ? (G.Town.at === 'sea' ? '船上 ' : '背着 ') + n : n + '/' + cap, (v, first) => {
      el.fish.textContent = v;
      el.fishChip.classList.toggle('full', n >= cap);
      bump(el.fishChip, first);
    });
    set('stars', G.stars(s), (v) => { el.stars.innerHTML = U.starsHtml(v); });
    set('open', s.open, (v) => { el.open.classList.toggle('on', v); el.openIco.src = url(v ? 'open' : 'closed'); });
    set('sign', G.Hours.short(s), (v) => { el.openLabel.textContent = v; });
    set('building', s.sites.length, (v) => { el.buildDot.textContent = v ? '…' : ''; });
    set('stage', G.Bazaar.show(s), (v, first) => { if (v && !first) U.toast(`戏台开锣了，今晚唱《${G.PLAYS[v].name}》`, 'good'); });
    // 有人闲着、又有岗位请得到人：居民按钮上标出人数
    set('idle', G.Residents.openings(s).length ? s.residents.reduce((k, r) => k + (r.job ? 0 : 1), 0) : 0, (v) => { el.peopleDot.textContent = v > 0 ? v : ''; });

    const q = G.Quests.now(s);
    const p = G.player;
    const target = U.target = G.Sim.guide();
    set('route', !!target, (v) => { el.route.hidden = !v; });
    if (target) {
      const dx = target.x - p.x, dy = target.y - p.y;
      const arrow = '→↘↓↙←↖↑↗'[G.wrap(Math.round(Math.atan2(dy, dx) * 4 / Math.PI), 8)];
      const n = Math.ceil(Math.hypot(dx, dy) / G.TILE);
      const verb = G.Town.at ? '' : target.fish && G.tool(s).hand ? '抓' : '去';
      set('route', `${arrow} ${verb}${target.label} ${n}格`, v => { el.route.textContent = v; });
    }
    set('inside', G.Home.inside, (v) => { hud.classList.toggle('inside', v); });
    set('away', !!G.Town.at, (v) => { hud.classList.toggle('away', v); });
    syncTickets(s);
    syncEvents(s);
    set('mission', slips.size > 0 && !G.Sim.staffed(s) && !(q && q.done), (v) => { el.mission.hidden = v; });      // 有单子的时候，任务先让一让
    big = U.ask(s);
    set('service', big.act + big.label, () => {
      el.service.hidden = !big.act;
      el.service.textContent = big.label;
      el.service.dataset.action = big.act;
    });
    const site = !!q && !q.done && G.Quests.building(s);
    const key = q ? `${q.def.id}:${Math.min(q.cur, q.goal)}:${q.done}:${site}` : 'none';
    set('quest', key, () => {
      el.quest.classList.toggle('none', !q);
      if (!q) return;
      el.quest.classList.toggle('done', q.done);
      el.qText.textContent = q.def.text;
      if (q.done) el.qProg.innerHTML = `领奖 ${ico('coin', 's')}${q.def.reward}`;
      else el.qProg.textContent = site ? '施工中' : q.goal > 1 ? `${Math.min(q.cur, q.goal)}/${q.goal}` : '';
    });
  }

  // ---------- 自己弹出来的：捎来的话、支线、鱼宴告示、练成的菜、够数的锦囊、门口的小猫 ----------
  const QUIET = 0.7;                        // 手上没事这么久才弹（秒）
  const HANDS = 20;                         // 新鲜事正做着，放下手这么久才弹（秒）
  let quiet = 0, idle = 0, hands = 0, seen = null, asked = { draws: -1, forte: '' };
  /** 忙着的时候先等等；弹过一次、玩家关掉了，就不再追着弹（按钮还留着）。 */
  function nudge(dt) {
    const s = G.state, p = G.player;
    if (seen !== s) { seen = s; asked = { draws: -1, forte: '' }; }
    if (G.Panels.current() === 'forte') asked.forte = G.Craft.pending(s);      // 已经摆到面前了，关掉就不再追着弹
    if (s.news < G.NEWS) {                                                     // 老存档头一回打开新版：先说说村里添了什么
      idle = G.Panels.isOpen() || G.Scenes.on() || U.titleShown() || G.Tale.night || G.Sim.dayOver || G.Fight.cur ? 0 : idle + dt;
      if (idle > QUIET) { idle = 0; G.Panels.open('fresh'); }
      return;
    }
    hands = s.daily.event.st === 'on' ? Math.max(0, hands - dt) : 0;
    const held = hands > 0 || G.Panels.isOpen() || G.Scenes.on() || G.Talk.on() || G.HomeUI.on() || U.titleShown() || G.Tale.night || (G.Home.inside && !s.tale.news) || G.Sim.next() || (slips.size && !G.Sim.staffed(s)) || G.Sim.dayOver || G.Town.at || G.Fight.cur || G.Glow.active() || G.Events.run
      || p.serve || p.intent || p.queued || G.spears.length || G.Input.busy() || (G.Bath.guests.length && G.Bath.here(s));
    quiet = held ? 0 : quiet + dt;
    if (quiet < QUIET) return;
    if (G.Sim.resting) { if (G.Side.due(s)) G.Sim.wake('side', '外头好像有人来了'); return; }      // 歇着就不弹；有的段落关着门才讲，叫起来听
    if (s.tale.news) { const v = G.Tale.news(s); G.Tale.heard(s); G.Panels.open('visit', v); }
    else if (G.Side.due(s)) G.Side.play(G.Side.due(s));
    else if (G.Feast.news(s)) G.Panels.open('feast');
    else if (asked.forte !== G.Craft.pending(s) && G.Craft.pending(s)) G.Panels.open('forte', G.Craft.pending(s));
    else if (asked.draws !== s.draws && G.Perks.pending(s)) { asked.draws = s.draws; G.Panels.open('perk'); }
    else if (G.CatUI.due(s)) G.CatUI.play(s);
  }

  U.refresh = () => { cache = {}; sync(); };
  const CLAIM = 6;                           // 做完的任务放着不领，过这么多秒自己领（秒）
  let unclaimed = 0;
  /** 奖励没人领就自己领：第一回做完的时候，不是人人都看得见要点哪儿。 */
  function collect(dt) {
    const s = G.state, q = G.Quests.now(s);
    unclaimed = q && q.done && !U.titleShown() && !G.Scenes.on() && !G.Panels.isOpen() && !G.Home.inside ? unclaimed + dt : 0;
    if (unclaimed > CLAIM) { unclaimed = 0; G.Quests.claimAll(s); }
  }

  // 各块界面：init(hud, layer) 挂上去，update(dt) 每帧。先挂的先听见消息，提示条得排头一个
  const MODS = ['Toasts', 'Panels', 'Scenes', 'Arcade', 'Fair', 'TownUI', 'OutingUI', 'FlavorUI', 'BazaarUI', 'PlayUI', 'SideUI', 'Talk', 'DayUI', 'DayPlayUI', 'FarmUI', 'CrowdUI', 'TermUI', 'HomeUI', 'WearUI', 'CatUI', 'SeaUI'];
  let keyAcc = 0, acc = 0;
  U.update = (dt) => {
    for (const m of MODS) if (G[m].update) G[m].update(dt);
    nudge(dt);
    collect(dt);
    if ((keyAcc += dt) >= 0.1) { keyAcc = 0; syncKey(); }
    if ((acc += dt) >= 0.2) { acc = 0; sync(); }
  };

  // 这些事一出，马上对一遍，不等那 0.2 秒
  const NOW = ['open:changed', 'floor', 'run:start', 'glow:full', 'glow:on', 'glow:off', 'customer:want', 'customer:ordered', 'customer:swap', 'customer:served', 'wish:new', 'teach:done', 'shift:end', 'trap:haul', 'auto:collect', 'resident:train',
    'book:chosen', 'book:short', 'book:come', 'book:done', 'book:miss', 'inn:ask', 'inn:give', 'inn:tidy', 'inn:pay', 'boat:come', 'boat:leave', 'home:enter', 'home:leave', 'home:wake', 'fest:done', 'tale:meet', 'tale:seat', 'tale:boat', 'tale:home', 'farm:open', 'farm:done', 'farm:prowl', 'farm:shoo'];
  U.init = (opts) => {
    const layer = document.getElementById('layer'), on = G.bus.on, near = G.Town.hear;      // near 只听跟前的，人在外镇时家里的不算
    hud = document.getElementById('hud');
    build();
    for (const m of MODS) if (G[m].init) G[m].init(hud, layer);
    G.Toasts.listen();
    for (const evt of NOW) on(evt, sync);
    for (const evt of ['quest:claimed', 'quest:done', 'build:done', 'resident:new']) on(evt, U.refresh);
    for (const evt of ['auto:arrive', 'resident:haul']) near(evt, (e) => { gain(e.got); sync(); });
    for (const k of ['go', 'got', 'step', 'take', 'bring', 'load', 'shake']) on('day:' + k, () => { hands = HANDS; });      // 新鲜事手上正忙，见 nudge
    on('feast:medal', () => { quiet = -2; });                 // 得匾的热闹先看完，再弹别的
    near('ui:open', (e) => G.Panels.open(e.panel, e));
    near('tale:home', () => G.Panels.open('year'));
    on('day:end', (sum) => G.Panels.open('summary', sum));

    U.refresh();
    if (opts && opts.resumed) { hud.classList.remove('hidden'); G.Sim.paused = false; G.Main.enter(); }
    else U.showTitle(!!(opts && opts.hasSave));
  };
})(globalThis.G = globalThis.G || {});
