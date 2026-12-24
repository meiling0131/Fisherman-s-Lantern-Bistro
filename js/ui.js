// HUD：顶栏、点单条、任务条、底部按钮、提示条、标题页。面板在 panels.js。
(function (G) {
  'use strict';

  const U = (G.UI = {});
  const ico = (name, cls) => G.Icons.img(name, cls);
  const url = (name) => G.Icons.url(name);

  let hud = null, layer = null;
  const el = {};
  let cache = {};
  let acc = 0;
  let titleNode = null;
  const live = {};          // 正在显示的提示：文字 -> 节点
  const RUN_BEACH = { x: 19, y: 29 };       // 海边来鱼汛时，站在这儿够得着

  /** 一段 HTML 变成一个节点。 */
  U.node = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  /** 转义后再放进模板。 */
  U.esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /** 一段话按标点切成小截，放不下时只在标点后面换行。 */
  const CLAUSE = /[^，。！？：；]+[，。！？：；]*/g;
  U.phrases = (t) => U.esc(t).replace(CLAUSE, '<i class="ph">$&</i>');

  // ---------- 说故事用的几样（整屏的 scenes.js、当面说话的 talk.js） ----------
  /** 一句话逐字露出来，放进 p 里；没露的先占着位置，换行不会跳。返回 (n) => 露出前 n 个字。 */
  U.typing = (p, text) => {
    p.textContent = '';
    const parts = (text.match(CLAUSE) || [text]).map((t) => {
      const el = p.appendChild(U.node('<i class="ph"><span></span><span class="off"></span></i>'));
      return { t, k: -1, on: el.firstChild, off: el.lastChild };
    });
    return (n) => {
      let from = 0;
      for (const c of parts) {
        const k = G.clamp(n - from, 0, c.t.length);
        from += c.t.length;
        if (k === c.k) continue;
        c.k = k;
        c.on.textContent = c.t.slice(0, k);
        c.off.textContent = c.t.slice(k);
      }
    };
  };
  /** 二选一：两句话摆成两个按钮，放进 box。 */
  U.picks = (box, texts) => texts.forEach((t, i) => { const el = box.appendChild(U.node('<button class="act alt" data-a="pick"></button>')); el.dataset.i = i; el.textContent = t; });
  /** 动作键一按下就开了新的一层，同一下的 click 会落在上头：手指在这几层上重新按过才算数。返回 (e) => 这一下算不算误碰。 */
  U.stray = (...nodes) => {
    let pressed = false;
    for (const n of nodes) n.addEventListener('pointerdown', () => { pressed = true; }, true);
    return (e) => e.isTrusted && e.detail > 0 && !pressed;
  };
  /** 用键盘看故事：空格、回车往下走，1、2 选，Esc 跳过。on() 是正放着，picks() 是摆着的两个按钮。 */
  U.readKeys = ({ on, picks, choose, step, skip }) => window.addEventListener('keydown', (e) => {
    if (!on() || e.metaKey || e.ctrlKey || e.altKey) return;
    const go = [' ', 'Enter', 'ArrowRight', 'ArrowDown'].includes(e.key), two = picks(), at = two.indexOf(document.activeElement);
    if (e.key === 'Escape') skip();
    else if (two.length && ['1', '2'].includes(e.key)) choose(e.key - 1);
    else if (two.length && e.key.startsWith('Arrow')) two[at ? 0 : 1].focus();
    else if (two.length && go) { if (at < 0) two[0].focus(); else choose(at); }
    else if (go) step();
    else return;
    e.preventDefault();
  });

  U.starsHtml = (n, cls) => {
    let out = '';
    for (let i = 1; i <= 5; i++) out += ico(i <= n ? 'star' : 'starOff', cls);
    return out;
  };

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
      <div class="evs">${['day', 'sea', 'trip', 'glow', 'run', 'book', 'feast'].map((k) => `<button class="ev ${k}" data-ev="${k}" hidden><img class="ico" alt="" draggable="false"><span></span><b></b><i></i></button>`).join('')}</div>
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
    el.route.onclick = () => { G.Sim.navigate(U.target); sync(); };
    el.service.onclick = () => {
      const a = el.service.dataset.action;
      if (asked1 && asked1.act === a) asked1.go();
      else if (a === 'cancel') G.Sim.cancel();
      else if (a === 'serve') G.Sim.serveAll();
      else if (a === 'cook') G.Sim.navigate(G.Sim.next());
      else if (a === 'restock') G.Sim.navigate(G.Sim.restock());
      else if (a === 'rest') { if (G.Sim.resting) G.Sim.wake(); else G.Sim.rest(); }
      else if (a === 'prep') G.Sim.navigate(G.Sim.restock(true));
      else if (a === 'room') G.Sim.navigate(U.target);
      else if (a === 'book') G.Panels.seek(G.Booking.lack(G.state));
      else if (a === 'claim') G.Quests.claimAll(G.state);
      else if (a === 'home') G.Sim.visit(G.map.objects.find((q) => q.act === 'home'));
      else if (a === 'boat' || a === 'skiff') { const o = G.map.objects.find((q) => q.kind === a); if (o) G.Sim.visit(o); }
      else if (a === 'lodge') toRoom();
      else if (a === 'fair') G.Sim.visit(G.map.objects.find((q) => q.act === 'fair'));
      else if (a === 'mart') { const m = martNews(G.state); if (m) G.Sim.visit(G.map.objects.find((q) => q.act === 'bazaar' && q.id === m.id)); }
      else if (a === 'upgrade') G.Panels.open('build', { id: G.Sim.upgrade() });
      else if (a === 'forte') { const id = G.Craft.pending(G.state); if (id) G.Panels.open('forte', id); }
      else if (a) G.Panels.open(a);
      sync();
    };
    el.tickets = q('.tickets');
    el.tickets.addEventListener('click', (e) => { const b = e.target.closest('.slip'); if (b) { tick(); onTicket(b.dataset.key); } });
    for (const node of hud.querySelectorAll('.ev')) el['ev-' + node.dataset.ev] = { node, img: node.querySelector('img'), text: node.querySelector('span'), n: node.querySelector('b'), bar: node.querySelector('i') };
    q('.evs').addEventListener('click', (e) => { const b = e.target.closest('.ev'); if (b) { tick(); onEvent(b.dataset.ev); } });
    el.lamp = q('.lamp'); el.lampLit = q('.lamp .lit'); el.lampText = q('.lamp em');
    el.combo = q('.combo'); el.comboN = q('.combo b'); el.comboBar = q('.combo i');
    el.lamp.addEventListener('click', onLamp);
    el.toasts = q('.toasts');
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

    const tick = () => { if (G.Audio) G.Audio.play('tap'); };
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
  /**
   * 别的模块往底下的大按钮上添话：fn(s) -> { act 不重名, label, go() } | null，头一个答得上来的算数。
   * soon 排在领任务奖前头，later 排在过节、抽锦囊后头，last 是没别的事了才说（再没有，就是「歇到开门」）。
   */
  U.asks = { soon: [], later: [], last: [] };
  let asked1 = null;                     // 大按钮上现在这句是谁添的
  const more = (when, s) => { for (const fn of U.asks[when]) { const a = fn(s); if (a) { asked1 = a; return [a.act, a.label]; } } return null; };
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
  /** 楼上有事：去最该去的那间客房。 */
  function toRoom() { const q = G.Inn.todo(G.state)[0]; if (q) G.Sim.toRoom(q.room); }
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
  U.hintName = (h) => HINT[h] || G.ITEMS[h].name + '就行';
  const hintIcon = (h) => (h === 'soup' ? 'pot' : h);
  /** n 张单子里挂得下几张；挂不下的留一截写 +几（宽度和 css 里的 .slip 对得上）。 */
  function slipRoom(n) {
    const w = window.innerWidth, h = window.innerHeight, big = w >= 700 && h >= 700, flat = w > h && h <= 520;
    const room = w - 24 - (flat ? 76 : 0) - (G.state.lots && !(flat && w >= 620) ? 58 : 0), one = big ? 83 : 62;
    return n * one <= room ? n : Math.max(1, Math.floor((room - 40) / one));
  }
  const WANT = { water: 'kettle', dish: 'tray', bed: 'bed' };
  /** 楼上的客人要东西，也挂一张单子。请了小二就归他管。 */
  const roomTickets = (s) => (!s.inn.rooms.length || G.Residents.count(s, 'page') ? [] : G.Inn.todo(s).filter((q) => q.kind !== 'bed')
    .map((q) => ({ key: 'room:' + q.room, icon: WANT[q.kind], name: G.Inn.NAMES[q.room] + '房', stage: q.ok ? 'room' : 'lack', say: q.ok ? '送去' : '没菜', n: 1, left: 1 })));
  function syncTickets(s) {
    const away = G.Sim.staffed(s) && !G.Hours.near();              // 店里有人照应，自己又走远了：不用盯着单子
    const all = G.Town.at ? [] : (away ? [] : G.Orders.tickets(s)).concat(roomTickets(s)), list = all.slice(0, slipRoom(all.length));
    const keys = list.map((t) => t.key).join(), more = all.length - list.length;
    set('tickets', !!all.length, (v) => { el.tickets.hidden = !v; });
    for (const [key, node] of slips) if (!list.some((t) => t.key === key)) { node.remove(); slips.delete(key); }
    for (const t of list) {
      let node = slips.get(t.key);
      if (!node) {
        node = U.node(`<button class="slip" data-key="${t.key}">${ico(t.icon || t.id || hintIcon(t.hint), 'l')}<b></b><span>${t.name || (t.id ? G.RECIPES[t.id].name : U.hintName(t.hint))}</span><i></i><em></em></button>`);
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
      text: here ? `${o.who}那桌` : `${o.at > 12 ? `傍晚 ${o.at - 12}` : `中午 ${o.at}`} 点订桌：${G.RECIPES[o.dish].name}`,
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
    guest: 'chat', seaview: 'wave', up: 'up',
    stairs: 'up', down: 'down', desk: 'key', station: 'cart', cart: 'cart', market: 'basket', folk: 'chat', chat: 'chat', camel: 'heart', branch: 'lantern',
  };
  const MART = { buy: 'coin', fresh: 'basket', mine: 'chat', toss: 'ring', scoop: 'goldfish', prize: 'token', cloth: 'dress', crab: 'crab', stage: 'mask', sky: 'skywheel' };      // 大集的摊子
  const lookingAway = () => !G.Home.inside && G.Render.away() > FAR;
  const holding = (id) => G.Auto.IDS.includes(id) && G.Auto.count(G.state, id) > 0;
  const keyIcon = (n) => (n.kind === 'cat' ? 'cat' : n.kind === 'light' ? 'lantern' : n.kind === 'dash' || n.label === '出海' ? 'sloop' : n.target.kind === 'camel' ? 'heart' : n.target.act === 'bazaar' ? MART[n.target.id] : n.target.act === 'race' ? n.target.id : n.target.act === 'master' ? G.TOWNS[G.Town.at].dish : n.target.act === 'fair' ? G.FestArt.emblem(n.target.id) : n.kind === 'serve' ? 'tray' : n.kind === 'tree' ? 'wood' : n.kind === 'rock' ? 'stone'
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
      const arrow = '→↘↓↙←↖↑↗'[(Math.round(Math.atan2(dy, dx) * 4 / Math.PI) + 8) % 8];
      const n = Math.ceil(Math.hypot(dx, dy) / G.TILE);
      const verb = G.Town.at ? '' : target.fish && G.tool(s).hand ? '抓' : '去';
      set('route', `${arrow} ${verb}${target.label} ${n}格`, v => { el.route.textContent = v; });
    }
    set('inside', G.Home.inside, (v) => { hud.classList.toggle('inside', v); });
    set('away', !!G.Town.at, (v) => { hud.classList.toggle('away', v); });
    syncTickets(s);
    syncEvents(s);
    set('mission', slips.size > 0 && !G.Sim.staffed(s) && !(q && q.done), (v) => { el.mission.hidden = v; });      // 有单子的时候，任务先让一让
    const step = G.Sim.next(), restock = G.Sim.restock();
    const night = G.Tale.night, inn = s.inn.rooms.length && !G.Residents.count(s, 'page') ? G.Inn.todo(s)[0] : null;
    let extra = null;
    asked1 = null;
    const [act, label] = G.Sim.resting ? ['rest', '歇着 · 点一下就起来']
      : G.Home.inside || G.Town.at ? ['room', target.label]
      : night && night.stage === 'boat' ? ['skiff', '他到渡口了 · 去接他']
      : p.serve ? ['cancel', `${p.afterServe ? '送' : '送餐中 ·'} ${p.serve.customer.table + 1} 桌${p.orders.length ? '  排队 ' + p.orders.length : ''}${p.afterServe ? `  → ${thingName(p.afterServe.o)}` : ''}  × 取消`]
      : step && step.kind === 'serve' ? ['serve', step.customer.home ? '汤好了 · 端给他' : `${G.Restaurant.waiting().length} 桌的菜好了 · 端过去`]
      : step ? ['cook', step.customer.home ? '他想喝鱼汤 · 亲手做一锅' : cookLabel(s, step)]
      : night ? ['', '']
      : s.tale.home === s.day ? ['home', '夜深了 · 回屋睡觉']
      : restock ? ['restock', `${restock.say} · ${restock.label}`]
      : inn && inn.ok && inn.kind !== 'bed' ? ['lodge', `${G.Inn.NAMES[inn.room]}房${inn.kind === 'water' ? '要壶热水' : '想吃口热的'} · 送上去`]
      : lateNight(s) ? ['home', '夜深了 · 回屋睡觉']
      : (extra = more('soon', s)) ? extra
      : q && q.done ? ['claim', `「${q.def.text}」做好了 · 领奖`]
      : G.Sim.hosting() ? ['', '']
      : bookSoon(s) ? ['book', `${G.Booking.today(s).at > 12 ? '傍晚' : '中午'}那桌还差 ${G.Booking.short(s)} 份 · 去${G.FISH[G.Booking.lack(s)] ? '抓' : '买'}${G.ITEMS[G.Booking.lack(s)].name}`]
      : G.Boat.list(s).some((o, i) => G.Boat.ready(s, i)) ? ['boat', '货船要的货齐了 · 去交货']
      : G.Boat.here(s) && !s.flags.boat ? ['boat', '收鱼的货船来了 · 去看看']
      : G.Craft.pending(s) ? ['forte', `${G.RECIPES[G.Craft.pending(s)].name}练到拿手了 · 选条路子`]
      : s.lots > 0 && !G.Cards.live(s).length ? ['cards', `手里有 ${s.lots} 支签 · 抽一支`]
      : G.Fest.today(s) && !G.Fest.played(s) ? ['fair', `${G.FESTS[G.Fest.today(s)].name}到了 · 去${G.FESTS[G.Fest.today(s)].play}`]
      : G.Perks.pending(s) ? ['perk', '有锦囊可抽 · 三选一']
      : martNews(s) ? ['mart', martNews(s).say]
      : (extra = more('later', s)) ? extra
      : inn && inn.kind === 'bed' ? ['lodge', `${G.Inn.NAMES[inn.room]}房退了 · 去铺床`]
      : G.Sim.hire() ? ['people', `${G.Sim.hire().name}闲着 · 安排个活儿`]
      : G.Sim.upgrade() ? ['upgrade', `${G.buildingName(G.Sim.upgrade())}能升级了 · 去看看`]
      : more('last', s) || G.CrowdUI.ask(s) || ['', ''];
    set('service', act + label, () => {
      el.service.hidden = !act;
      el.service.textContent = label;
      el.service.dataset.action = act;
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

  const MEAL = { lunch: '午市', dinner: '晚市' };
  /** 订桌的快来了，料还没备齐。 */
  const bookSoon = (s) => { const o = G.Booking.today(s); return !!o && !o.state && s.clock >= o.at - 3 && !!G.Booking.lack(s); };
  /** 大集上眼下的热闹：今晚的戏开锣了；赶集的日子，自家摊上还没请过买主。没有返回 null。 */
  function martNews(s) {
    const Z = G.Bazaar, show = Z.show(s);
    if (show) return { id: 'stage', say: `今晚唱《${G.PLAYS[show].name}》 · 去看戏` };
    const goods = Z.sellable(s).length || Object.values(s.dishes).some((n) => n > 0);
    return Z.level(s) && Z.market(s) && !s.daily.bazaar.guests && goods && s.clock < 21 ? { id: 'mine', say: '今天赶集 · 去摆摊卖货' } : null;
  }
  /** 天晚了，收了牌，店里也用不着自己了。 */
  const lateNight = (s) => s.clock >= 21 && !s.open && (G.Sim.staffed(s) || !G.customers.some((c) => c.state !== 'leave'));
  const THING = { station: '驿站', branch: '铺子', stove: '灶台', counter: '出餐台', sign: '招牌', trap: '鱼笼', boat: '货船', skiff: '渡口', home: '小屋', shop: '货郎', feast: '告示牌', fair: '节庆台', tree: '砍树', rock: '采石', stairs: '楼上', down: '楼下', desk: '客栈柜台', room: '客房' };
  const thingName = (o) => (o.act === 'bazaar' ? G.STALLS[o.id].name : o.act === 'chat' ? G.Side.name(o) : o.act === 'race' ? G.GAMES[o.id].name : THING[o.act] || G.buildingName(o.id));
  /** 大按钮上怎么说下一张单。 */
  function cookLabel(s, step) {
    const t = G.Orders.tickets(s).find((q) => q.list.includes(step.customer));
    if (step.hint) return `${G.Orders.HINTS[step.hint]} · 去做`;
    return `${t.n > 1 ? `${t.n} 桌` : `${step.customer.table + 1} 桌`}点了${G.RECIPES[step.id].name} · 去做`;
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
      idle = G.Panels.isOpen() || G.Scenes.on() || titleNode || G.Tale.night || G.Sim.dayOver || G.Fight.cur ? 0 : idle + dt;
      if (idle > QUIET) { idle = 0; G.Panels.open('fresh'); }
      return;
    }
    hands = s.daily.event.st === 'on' ? Math.max(0, hands - dt) : 0;
    const busy = hands > 0 || G.Panels.isOpen() || G.Scenes.on() || G.Talk.on() || G.HomeUI.on() || titleNode || G.Tale.night || (G.Home.inside && !s.tale.news) || G.Sim.next() || (slips.size && !G.Sim.staffed(s)) || G.Sim.dayOver || G.Sim.resting || G.Town.at || G.Fight.cur || G.Glow.active() || G.Events.run
      || p.serve || p.intent || p.queued || G.spears.length || G.Input.busy();
    quiet = busy ? 0 : quiet + dt;
    if (quiet < QUIET) return;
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
    unclaimed = q && q.done && !titleNode && !G.Scenes.on() && !G.Panels.isOpen() && !G.Home.inside ? unclaimed + dt : 0;
    if (unclaimed > CLAIM) { unclaimed = 0; G.Quests.claimAll(s); }
  }

  const MODS = ['Talk', 'DayUI', 'DayPlay', 'CrowdUI', 'TermUI', 'HomeUI', 'WearUI', 'CatUI', 'SeaUI'];      // 各自挂自己的界面：init(hud, layer)、update(dt)
  let keyAcc = 0;
  U.update = (dt) => {
    G.Arcade.update(dt);
    G.Fair.update(dt);
    G.PlayUI.update(dt);
    G.BazaarUI.update(dt);
    for (const m of MODS) if (G[m].update) G[m].update(dt);
    G.Panels.tick();
    nudge(dt);
    collect(dt);
    speak();
    if ((keyAcc += dt) >= 0.1) { keyAcc = 0; syncKey(); }
    acc += dt;
    if (acc < 0.2) return;
    acc = 0;
    sync();
  };

  // ---------- 提示条 ----------
  const DAWN = 2800, BREATH = 900;        // 早上醒来，先让「第几天」那几个大字露个脸；攒着的话再一句句说，隔这么久（毫秒）
  const early = [];                       // 天一亮就冒出来的那几句：[文字, 颜色]
  let still = 0, say = 0;                 // still 以前冒出来的先攒着（人还没醒透，不会是自己点出来的）；say 以后才说下一句
  const dawn = () => { const now = performance.now(); still = now + 400; say = now + DAWN; };
  function speak() {
    const now = performance.now();
    if (!early.length || now < say || G.Panels.isOpen() || G.Scenes.on() || G.Talk.on() || G.Sim.dayOver) return;
    say = now + BREATH;
    show(...early.shift());
  }
  U.toast = (text, kind) => {
    if (!el.toasts || !text) return;
    if (G.Town.muted) text = '家里捎信：' + text;
    if (G.Sim.resting) return G.CrowdUI.hold(text, kind);      // 歇着呢，起来再说
    if (performance.now() >= still) return show(text, kind);
    if (!early.some((q) => q[0] === text)) early.push([text, kind]);
  };
  function show(text, kind) {
    if (live[text]) return;                       // 同一句话正挂着就不重复弹
    const node = U.node(`<div class="toast ${kind || ''}"></div>`);
    node.innerHTML = U.phrases(text);
    live[text] = node;
    el.toasts.appendChild(node);
    while (el.toasts.children.length > 3) {
      const old = el.toasts.firstElementChild;
      delete live[old.textContent];
      old.remove();
    }
    const stay = Math.max(2000, 600 + 85 * text.length);      // 话长的多挂一会儿
    setTimeout(() => node.classList.add('out'), stay);
    setTimeout(() => { if (live[text] === node) delete live[text]; node.remove(); }, stay + 400);
  }

  // ---------- 标题页 ----------
  U.showTitle = (hasSave) => {
    G.Sim.paused = true;
    early.length = 0;
    hud.classList.add('hidden');
    if (titleNode) titleNode.remove();
    const s = G.state;
    titleNode = U.node(`
      <div class="title-page">
        <canvas></canvas>
        <h1>渔火小馆</h1>
        <p class="tag">点一盏渔火，等一个人回来</p>
        <div class="menu">
          <button class="act wide go" data-a="start">${hasSave ? `继续游戏<small>第 ${s.day} 天${G.Year.term(s) ? ' · ' + G.Year.term(s) : ''}</small>` : '开始游戏'}</button>
          ${hasSave ? '<button class="act wide alt" data-a="new">重新开始</button>' : ''}
        </div>
        <p class="foot">${G.VERSION} ${G.VERSIONS[0].name}　进度会自动保存</p>
      </div>`);
    titleNode.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      if (G.Audio) G.Audio.unlock();
      if (b.dataset.a === 'start') { hideTitle(); return; }
      G.Panels.confirm({
        title: '重新开始',
        text: '现在的进度会被清掉，从第一天重新来。确定吗？',
        yes: '重新开始', no: '算了',
        onYes: () => {
          if (G.Save) G.Save.wipe();
          G.Main.begin(G.newState());
          hideTitle();
        },
      });
    });
    layer.appendChild(titleNode);
    G.Scenes.backdrop(titleNode.querySelector('canvas'));
  };
  function hideTitle() {
    if (titleNode) { titleNode.remove(); titleNode = null; }
    G.Scenes.backdrop(null);
    hud.classList.remove('hidden');
    if (!G.Panels.isOpen()) G.Sim.paused = false;
    G.Main.enter();
    U.refresh();
    if (G.Save) G.Save.now('start');
  }
  U.titleShown = () => !!titleNode;
  /** 关掉标题页进入游戏（读取云端进度后用）。 */
  U.enter = () => { if (titleNode) hideTitle(); };

  /** 新鲜事：都用提示条说一声，头一回说得细一点。 */
  function news() {
    const on = G.Town.hear, far = G.bus.on, name = (id) => G.RECIPES[id].name;      // on 只听跟前的；far 人在外镇也捎个信
    const told = {};
    /** 这次打开游戏以来头一回，说 long；之后说 short（没有就不说）。 */
    const tell = (key, long, short, kind) => { const text = told[key] ? short : long; told[key] = 1; if (text) U.toast(text, kind); };
    far('fish:gone', (e) => U.toast(`最后一条${G.ITEMS[e.sp].name}下锅了，做的是${name(e.id)}`));
    on('perk:chosen', (e) => U.toast(`得到锦囊「${G.PERKS[e.id].name}」：${G.PERKS[e.id].desc}`, 'good'));
    on('run:start', (e) => { if (!G.Sim.resting) U.toast(e.kind === 'sea' ? '海边来鱼汛了！快去抓' : '河里来鱼汛了！快去抓', 'good'); sync(); });
    on('run:end', (e) => U.toast(e.caught ? `鱼汛过去了，抓到 ${e.caught} 条${e.best > 1 ? `，最多连抓 ${e.best} 条` : ''}` : '鱼汛过去了，下回早点去', e.caught ? 'good' : ''));
    on('glow:full', () => { tell('glow', '灯笼攒满了！点它一下，菜价翻倍，客人涌进来', '灯笼满了，挑个好时候点亮', 'good'); sync(); });
    on('glow:on', sync);
    on('glow:off', (r) => { U.toast(r.served ? `渔火时刻：上了 ${r.served} 单，进账 ${r.earned} 金币` : '渔火熄了', r.served ? 'good' : ''); sync(); });
    on('customer:want', sync);
    on('wish:new', (e) => { tell('wish', `有客人慕名来吃「${name(e.id)}」，现做给他，付双倍`, `又有人慕名来吃${name(e.id)}，付双倍`, 'good'); sync(); });
    on('book:chosen', ({ note: o }) => { U.toast(`说好了：${o.who}${o.at > 12 ? `傍晚 ${o.at - 12}` : `中午 ${o.at}`} 点来 ${o.n} 位，都吃${name(o.dish)}`, 'good'); sync(); });
    far('book:short', ({ note: o, n }) => { U.toast(`${o.who}到了，在外头等着：还差 ${n} 份${name(o.dish)}的料`, 'warn'); sync(); });
    on('book:come', ({ note: o }) => { U.toast(`${o.who}带着人来了，${o.n} 位都吃${name(o.dish)}`, 'good'); sync(); });
    far('book:done', ({ note: o }) => { U.toast(`${o.who}那桌都端上了，谢礼 ${o.coins ? `${o.coins} 金币` : o.wood ? `${o.wood} 根木头` : `${o.stone} 块石头`}`, 'good'); sync(); });
    far('book:miss', ({ note: o }) => { U.toast(`${o.who}这回没吃成，改天再来`); sync(); });
    on('customer:swap', (e) => {
      const now = e.id ? name(e.id) : '别的';
      if (e.novice) tell('novice', `厨师还不会做${name(e.from)}，客人改点了${now}`, '', '');
      else if (e.from) tell('swap', `${name(e.from)}的料用完了，客人改点了${now}`, '', '');
      sync();
    });
    /** 这份存档头一回才说。 */
    const once = (flag, text, kind) => { const s = G.state; if (s.flags[flag]) return; s.flags[flag] = true; U.toast(text, kind); };
    on('teach:done', (e) => {
      if (G.Residents.count(G.state, 'chef')) { G.state.flags.teach = true; U.toast(`厨师学会做${name(e.id)}了`, 'good'); }
      else once('teach', `${name(e.id)}做熟了！往后请了厨师，做熟的菜他都会`, 'good');
      sync();
    });
    on('dish:stale', (e) => once('stale', `${name(e.id)}今天卖了 ${e.n} 份，大家有点吃腻了：再卖一份比一份便宜，明天就好`, ''));
    on('customer:soup', () => tell('soup', '客人等急了，自己先盛了碗鱼汤垫垫', ''));
    on('boss:away', () => U.toast('你走远了，新客人先不进门。回到店附近就好', 'warn'));
    far('shift:end', (e) => {
      const what = { trial: '试菜收工', lunch: '午市收摊', dinner: '晚市收摊' }[e.key] || '收摊';
      U.toast(`${what}：接待 ${e.n} 位，进账 ${e.earned} 金币${e.full ? '，一位没怠慢，灯笼添了火' : ''}`, 'good');
      sync();
    });
    on('cat:come', () => tell('cat', '一只馋猫溜过来了，点它一下', '馋猫又来了'));
    on('cat:steal', (e) => U.toast(`馋猫叼走了一份${name(e.id)}`, 'warn'));
    on('cat:home', () => U.toast('它跟你回家了，以后每天早上叼两条鱼来', 'good'));
    on('cat:gift', (e) => { if (e.n) U.toast(`${G.Cats.all(G.state)[0].name}叼来 ${e.n} 条${G.ITEMS[e.sp].name}`, 'good'); });
    on('trap:haul', (e) => {
      if (e.first) U.toast('正好煮一大锅鱼汤！笼子会自己进鱼，记得常来收', 'good');
      if (e.left) U.toast(`鱼篓满了，笼里还剩 ${e.left} 条`, 'warn');
      sync();
    });
    on('auto:collect', (e) => { if (e.left) U.toast(`鱼篓满了，箱子里还剩 ${e.left} 条`, 'warn'); sync(); });
    on('auto:arrive', (e) => { gain(e.got); sync(); });
    on('resident:haul', (e) => { gain(e.got); sync(); });
    on('resident:train', (e) => { U.toast(`${e.resident.name}出师了，现在是${G.SKILLS[e.lv].name}`, 'good'); sync(); });
    // 客栈
    on('floor', sync);
    on('inn:in', () => tell('inn', '有客人上楼住店了，明天早上退房付钱', ''));
    on('inn:ask', () => { if (!G.Residents.count(G.state, 'page')) tell('ask', '楼上的客人想要点东西，送上去，房钱多两成半', '', 'good'); sync(); });
    for (const evt of ['inn:give', 'inn:tidy', 'inn:pay']) on(evt, sync);
    on('inn:morning', (e) => U.toast(`昨晚住了 ${e.n} 位，房钱一共 ${e.coins} 金币`, 'good'));
    on('rush:soon', (e) => G.Sim.resting || U.toast(`快到${MEAL[e.key]}了，手上的料${e.n ? `够做 ${e.n} 份` : '用完了，先去补一点'}`, e.n ? 'good' : 'warn'));
    on('tour:come', () => U.toast('旅行团到了，一队客人正往店里走', 'good'));
    on('pot:new', () => U.toast('老周扛来一口老汤锅。它自己捞笼里的鱼煮汤，客人等急了会先盛一碗垫垫', 'good'));
    on('boat:come', () => { tell('boat', '货船靠岸了，拿木头、石头和金币换鱼，17 点开走', '货船靠岸了', 'good'); sync(); });
    on('boat:full', (e) => U.toast(`装满一船！船家多给 ${e.coins} 金币${e.draw && !e.lot ? '，还送一次锦囊' : ''}`, 'good'));      // 送的是签的话，签筒那边会说
    on('boat:leave', (e) => { if (!e.full) U.toast('货船开走了，明早再来'); sync(); });
    far('feast:medal', (e) => { quiet = -2; U.toast(`${G.THEMES[e.theme].name}得了${G.Feast.MEDALS[e.medal]}，贺礼 ${e.coins} 金币`, 'good'); });      // 得匾的热闹先看完，再弹别的
    on('craft:chosen', (e) => U.toast(`${name(e.id)}走「${G.Craft.PATHS[e.path].name}」的路子：${G.Craft.desc(e.id, e.path)}`, 'good'));
    on('fight:end', (e) => { if (!e.win) tell('tug', '大鱼跑了。它发力时要松手，等它消停了再拉', ''); });
    on('customer:served', sync);
    for (const evt of ['home:enter', 'home:leave', 'home:wake', 'tale:meet', 'tale:seat']) on(evt, sync);
    // 四季和节日
    on('home:wake', () => {
      const s = G.state, F = G.Fest, id = F.today(s), soon = F.next(s), wish = F.WISHES.find((w) => w.id === s.daily.wish);
      if (wish) U.toast(`河灯上的愿应验了：${wish.desc.replace('明天', '今天')}`, 'good');
      if (id) U.toast(`${G.FESTS[id].name}到了，广场上开了台子，去${G.FESTS[id].play}`, 'good');
      else if (soon) U.toast(`明天是${G.FESTS[soon].name}，广场上搭起了台子`);
      if (G.Bazaar.level(s) && G.Bazaar.market(s)) U.toast(`今天赶集！摊上多来 ${G.Bazaar.RULES.extra} 位买主${G.Bazaar.level(s) > 1 ? '，游艺的彩头加倍' : ''}${G.Bazaar.level(s) > 3 ? '，晚上有戏' : ''}`, 'good');
    });
    // 海湾大集
    on('bazaar:fame', (e) => U.toast(`摊位名气升到 ${e.level} 级，每天多来一位买主，要的也多`, 'good'));
    on('bazaar:redeem', (e) => {
      const d = G.DECOR[e.id];
      U.toast(e.decor ? `${d.name}摆进大堂了，${d.desc.split('，').pop()}` : `换到${G.SWAPS[e.id].give.map(([id, n]) => `${G.Bazaar.nameOf(id)} ×${n}`).join('、')}`, 'good');
    });
    on('bazaar:dress', (e) => U.toast(`${G.CLOTHES[e.id].name}裁好了，已经穿上`, 'good'));
    on('play:done', (e) => {                                 // 刚好够换一件摆设了
      const b = G.state.bazaar, d = Object.keys(G.DECOR).filter((id) => G.DECOR[id].tokens && !b.decor[id]).map((id) => G.DECOR[id]).filter((q) => q.tokens <= b.tokens && q.tokens > b.tokens - e.tokens).pop();
      if (d) U.toast(`彩头够换${d.name}了，去彩头铺看看`, 'good');
    });
    on('forage:first', (e) => U.toast(`捡到${G.ITEMS[e.item].name}了，能做${e.dishes.map(name).join('、')}。每天长几处，会闪光`, 'good'));
    on('fest:done', sync);
    on('fest:firework', (e) => { if (!e.i) U.toast('海边放烟花了！看过的客人，小费多五成', 'good'); });
    // 一年的故事
    on('tale:read', (e) => { if (e.gift) U.toast(`收到${e.gift.text}`, 'good'); });
    on('tale:visit', (e) => U.toast(`${e.name}吃好了，留下${e.gift.text}`, 'good'));
    far('tale:hope', (e) => {
      const list = G.Story.HOPES.filter((h) => e.ids.includes(h.id)), n = G.Tale.count(G.state);
      U.toast(`${list.length > 1 ? `一下做成 ${list.length} 桩心愿` : `心愿做成了：${list[0].text}`}，赏 ${e.coins} 金币`, 'good');
      tell('lamps', `小屋墙上亮了 ${n} 盏灯，天黑以后河上也亮着，客人寻着灯来`, '', 'good');
    });
    on('tale:boat', () => { U.toast('一条船顺着灯撑过来，靠了渡口', 'good'); sync(); });
    on('tale:fish', () => U.toast('料不够，他从船上拎来一篓鱼', 'good'));
    on('tale:home', () => { sync(); G.Panels.open('year'); });
  }

  // ---------- 启动 ----------
  U.init = (opts) => {
    hud = document.getElementById('hud');
    layer = document.getElementById('layer');
    build();
    for (const evt of ['day:start', 'home:wake']) G.bus.on(evt, dawn);      // 要排在别人前头：别人一听见就开口
    G.Panels.init(layer);
    G.Scenes.init(layer);
    G.Arcade.init();
    G.Fair.init();
    G.TownUI.init();
    G.FlavorUI.init();
    G.BazaarUI.init();
    G.PlayUI.init();
    G.SideUI.init();
    for (const m of MODS) if (G[m].init) G[m].init(hud, layer);

    G.Town.hear('toast', (e) => U.toast(e.text, e.kind));
    G.Town.hear('ui:open', (e) => G.Panels.open(e.panel, e));
    for (const k of ['go', 'got', 'step', 'take', 'bring', 'load', 'shake']) G.bus.on('day:' + k, () => { hands = HANDS; });      // 新鲜事手上正忙，见 nudge
    G.bus.on('day:end', (sum) => G.Panels.open('summary', sum));
    G.bus.on('open:changed', () => sync());
    G.bus.on('quest:claimed', (e) => {
      U.toast(e.n > 1 ? `${e.n} 桩任务都做好了，一共领到 ${e.reward} 金币` : `领到任务奖励 ${e.reward} 金币`, 'good');
      U.refresh();
    });
    G.bus.on('customer:ordered', sync);
    G.bus.on('day:start', () => {                             // 今天新放开的，早上说一声；眼下还缺别的、用不上的不提
      const s = G.state, cash = ['coins', 'wood', 'stone', 'busy'], open = G.Residents.openings(s);
      const list = G.Gate.today(s).filter(({ key }) => (G.JOBS[key] ? s.residents.length && open.includes(key) : G.BUILDINGS[key] && G.Building.canUpgrade(s, key).reasons.every((r) => cash.includes(r.code))));
      if (list.length) U.toast(`今天起能${list.map((q) => q.text).join('、')}`, 'good');
    });
    G.bus.on('quest:done', (e) => { U.toast(`任务做好了，赏 ${e.reward} 金币`, 'good'); U.refresh(); });
    G.bus.on('build:done', (e) => {
      const gives = G.buildingDef(e.id).gives;
      U.toast(G.doneText(e.id, e.level) + (gives ? '：' + gives[e.level] : ''), 'good');
      U.refresh();
    });
    news();
    G.bus.on('resident:new', (e) => {
      U.toast(`${e.resident.name}搬进了${G.buildingName(e.resident.house)}`, 'good');
      U.refresh();
    });

    U.refresh();
    if (opts && opts.resumed) { hud.classList.remove('hidden'); G.Sim.paused = false; G.Main.enter(); }
    else U.showTitle(!!(opts && opts.hasSave));
  };
})(globalThis.G = globalThis.G || {});
