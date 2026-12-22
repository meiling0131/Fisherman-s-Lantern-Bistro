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
  U.clauses = (t) => t.match(CLAUSE) || [t];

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
      <div class="evs">${['glow', 'run', 'book', 'feast'].map((k) => `<button class="ev ${k}" data-ev="${k}" hidden><img class="ico" alt="" draggable="false"><span></span><b></b><i></i></button>`).join('')}</div>
      <button class="lamp" aria-label="点亮渔火" hidden><span class="combo" hidden><b></b><i></i></span>
        <span class="lamp-art"><img src="${url('lampOff')}" alt="" draggable="false"><img class="lit" src="${url('lampOn')}" alt="" draggable="false"></span><em></em></button>
      <button class="service" hidden></button>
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
      if (a === 'cancel') G.Sim.cancel();
      else if (a === 'serve') G.Sim.serveAll();
      else if (a === 'cook') G.Sim.navigate(G.Sim.next());
      else if (a === 'restock') G.Sim.navigate(G.Sim.restock());
      else if (a === 'open') G.Sim.door();
      else if (a === 'room') G.Sim.navigate(U.target);
      else if (a === 'book') G.Panels.seek(G.Booking.lack(G.state));
      else if (a === 'home') G.Sim.visit(G.map.objects.find((q) => q.act === 'home'));
      else if (a === 'boat' || a === 'skiff') { const o = G.map.objects.find((q) => q.kind === a); if (o) G.Sim.visit(o); }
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
    else if (s.glow < 100) U.toast(`渔火攒到 ${s.glow}%。上菜、掌勺、抓大鱼都能添火`);
    else G.Sim.light();
    sync();
  }
  /** 点顶上的横幅：去该去的地方。 */
  function onEvent(kind) {
    const run = G.Events.run;
    if (kind === 'glow') U.toast('渔火时刻：菜价翻倍，客人不会等急');
    else if (kind === 'run' && run) {
      const at = run.kind === 'sea' ? RUN_BEACH : G.map.spots.fisherRiver[1];
      G.Sim.navigate({ x: at.x * G.TILE + 8, y: at.y * G.TILE + 8 });
    } else if (kind === 'book') {
      const it = G.Booking.lack(G.state);
      if (it) G.Panels.seek(it); else G.Panels.open('plan');
    } else if (kind === 'feast') G.Panels.open('plan');
    sync();
  }
  /** 点一张单子：好了的端过去，没做的去灶台做。 */
  function onTicket(key) {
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
    const q = G.Quests.current(G.state);
    if (!q) return;
    if (q.done) G.Quests.claim(G.state);        // 完成了：点一下直接领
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
  const STAGE = { ready: '端', todo: '做', cooking: '在做', lack: '没料' };
  const HINT = { spice: '要辣的', rice: '带饭的', veg: '带青菜', soup: '要热汤' };
  const slips = new Map();               // 单子的 key -> 节点；换样子不换节点，免得手指按着的时候没了
  U.hintName = (h) => HINT[h] || G.ITEMS[h].name + '就行';
  const hintIcon = (h) => (h === 'soup' ? 'pot' : h);
  /** 有人端菜也有人做菜，店里离得开人。 */
  const staffed = (s) => G.Residents.count(s, 'waiter') > 0 && G.Residents.count(s, 'chef') > 0;
  /** n 张单子里挂得下几张；挂不下的留一截写 +几（宽度和 css 里的 .slip 对得上）。 */
  function slipRoom(n) {
    const w = window.innerWidth, h = window.innerHeight, big = w >= 700 && h >= 700, flat = w > h && h <= 520;
    const room = w - 24 - (flat ? 76 : 0), one = big ? 83 : 62;
    return n * one <= room ? n : Math.max(1, Math.floor((room - 40) / one));
  }
  function syncTickets(s) {
    const away = staffed(s) && !G.Hours.near();              // 店里有人照应，自己又走远了：不用盯着单子
    const all = away ? [] : G.Orders.tickets(s), list = all.slice(0, slipRoom(all.length));
    const keys = list.map((t) => t.key).join(), more = all.length - list.length;
    set('tickets', !!all.length, (v) => { el.tickets.hidden = !v; });
    for (const [key, node] of slips) if (!list.some((t) => t.key === key)) { node.remove(); slips.delete(key); }
    for (const t of list) {
      let node = slips.get(t.key);
      if (!node) {
        node = U.node(`<button class="slip" data-key="${t.key}">${ico(t.id || hintIcon(t.hint), 'l')}<b></b><span>${t.id ? G.RECIPES[t.id].name : U.hintName(t.hint)}</span><i></i><em></em></button>`);
        slips.set(t.key, node);
      }
      set('tk:' + t.key, [t.stage, t.n, t.special, t.party, t.left < 0.3].join(), (v, first) => {
        node.className = `slip ${t.stage}${t.hint ? ' loose' : ''}${t.special ? ' special' : t.party ? ' party' : ''}${t.left < 0.3 && t.stage !== 'ready' ? ' hurry' : ''}`;
        node.querySelector('b').textContent = t.n > 1 ? '×' + t.n : '';
        node.querySelector('em').textContent = STAGE[t.stage];
        node.setAttribute('aria-label', `${node.querySelector('span').textContent}，${t.n} 桌，${STAGE[t.stage]}`);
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
    const L = G.Glow, run = G.Events.run;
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

  function sync() {
    const s = G.state;
    if (!s || !hud) return;
    set('day', `第${s.day}天 · ${G.Year.term(s) || s.daily.weather}`, (v) => { el.day.textContent = v; });
    set('clock', G.fmtTime(s.clock), (v) => { el.clock.textContent = v; });
    set('sky', G.Icons.sky(s), (v) => { el.timeIco.src = url(v); });
    set('coins', s.coins, (v, first) => { el.coin.textContent = v; bump(el.coinChip, first); });
    set('wood', s.wood, (v, first) => { el.wood.textContent = v; bump(el.woodChip, first); });
    set('stone', s.stone, (v, first) => { el.stone.textContent = v; bump(el.stoneChip, first); });
    const n = G.fishCount(s), cap = G.fishCap(s);
    set('fish', n + '/' + cap, (v, first) => {
      el.fish.textContent = v;
      el.fishChip.classList.toggle('full', n >= cap);
      bump(el.fishChip, first);
    });
    set('stars', G.stars(s), (v) => { el.stars.innerHTML = U.starsHtml(v); });
    const due = G.Hours.due(s);
    set('due', !!due, (v) => { el.open.classList.toggle('call', v); });
    set('open', s.open, (v) => {
      el.open.classList.toggle('on', v);
      el.openIco.src = url(v ? 'open' : 'closed');
      el.openLabel.textContent = v ? '营业中' : '已打烊';
    });
    set('building', s.construction ? Math.ceil(s.construction.hoursLeft * 10) : -1, (v) => {
      el.buildDot.textContent = v < 0 ? '' : '…';
    });
    // 有人闲着：居民按钮上标出人数
    set('idle', s.residents.reduce((k, r) => k + (r.job ? 0 : 1), 0), (v) => { el.peopleDot.textContent = v > 0 ? v : ''; });

    const q = G.Quests ? G.Quests.current(s) : null;
    const p = G.player;
    const target = U.target = G.Sim.guide();
    el.route.hidden = !target;
    if (target) {
      const dx = target.x - p.x, dy = target.y - p.y;
      const arrow = '→↘↓↙←↖↑↗'[(Math.round(Math.atan2(dy, dx) * 4 / Math.PI) + 8) % 8];
      const n = Math.ceil(Math.hypot(dx, dy) / G.TILE);
      const verb = target.fish && G.tool(s).hand ? '抓' : '去';
      set('route', `${arrow} ${target.close ? '歇业' : ''}${verb}${target.label} ${n}格`, v => { el.route.textContent = v; });
    }
    set('inside', G.Home.inside, (v) => { hud.classList.toggle('inside', v); });
    syncTickets(s);
    syncEvents(s);
    set('mission', slips.size > 0 && !staffed(s) && !(q && q.done), (v) => { el.mission.hidden = v; });      // 有单子的时候，任务先让一让
    const step = G.Sim.next(), restock = G.Sim.restock();
    const night = G.Tale.night;
    const [act, label] = G.Home.inside ? ['room', target.label]
      : night && night.stage === 'boat' ? ['skiff', '他到渡口了 · 去接他']
      : p.serve ? ['cancel', `${p.afterServe ? '送' : '送餐中 ·'} ${p.serve.customer.table + 1} 桌${p.orders.length ? '  排队 ' + p.orders.length : ''}${p.afterServe ? `  → ${thingName(p.afterServe.o)}` : ''}  × 取消`]
      : step && step.kind === 'serve' ? ['serve', step.customer.home ? '汤好了 · 端给他' : `${G.Restaurant.waiting().length} 桌的菜好了 · 端过去`]
      : step ? ['cook', step.customer.home ? '他想喝鱼汤 · 亲手做一锅' : cookLabel(s, step)]
      : night ? ['', '']
      : s.tale.home === s.day ? ['home', '夜深了 · 回屋睡觉']
      : restock ? ['restock', `${restock.say} · ${restock.label}`]
      : lateNight(s) ? ['home', '夜深了 · 回屋睡觉']
      : due ? ['open', `${MEAL[due]}${s.clock < G.Hours.MEALS.find((m) => m.key === due).from ? '快到了' : '开始了'} · ${G.Hours.near() ? '开门' : '回店开门'}`]
      : G.Sim.hosting() ? ['', '']
      : bookSoon(s) ? ['book', `${G.Booking.today(s).at > 12 ? '傍晚' : '中午'}那桌还差 ${G.Booking.short(s)} 份 · 去${G.FISH[G.Booking.lack(s)] ? '抓' : '买'}${G.ITEMS[G.Booking.lack(s)].name}`]
      : G.Boat.list(s).some((o, i) => G.Boat.ready(s, i)) ? ['boat', '货船要的货齐了 · 去交货']
      : G.Boat.here(s) && !s.flags.boat ? ['boat', '收鱼的货船来了 · 去看看']
      : G.Craft.pending(s) ? ['forte', `${G.RECIPES[G.Craft.pending(s)].name}练到拿手了 · 选条路子`]
      : G.Cards.offer(s).length ? ['cards', '今天还没抽签 · 抽一根']
      : G.Perks.pending(s) ? ['perk', '有锦囊可抽 · 三选一']
      : G.Sim.hire() ? ['people', `${G.Sim.hire().name}闲着 · 安排个活儿`]
      : G.Sim.upgrade() ? ['upgrade', `${G.buildingName(G.Sim.upgrade())}能升级了 · 去看看`] : ['', ''];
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
  /** 天晚了，店里也用不着自己了。 */
  const lateNight = (s) => s.clock >= 21 && (staffed(s) || (!s.open && !G.customers.some((c) => c.state !== 'leave')));
  const THING = { stove: '灶台', counter: '出餐台', sign: '招牌', trap: '鱼笼', boat: '货船', skiff: '渡口', home: '小屋', shop: '货郎', feast: '告示牌', tree: '砍树', rock: '采石' };
  const thingName = (o) => THING[o.act] || G.buildingName(o.id);
  /** 大按钮上怎么说下一张单。 */
  function cookLabel(s, step) {
    const t = G.Orders.tickets(s).find((q) => q.list.includes(step.customer));
    if (step.hint) return `${G.Orders.HINTS[step.hint]} · 去做`;
    return `${t.n > 1 ? `${t.n} 桌` : `${step.customer.table + 1} 桌`}点了${G.RECIPES[step.id].name} · 去做`;
  }

  // ---------- 自己弹出来的：鱼宴告示、练成的菜、够数的锦囊 ----------
  const QUIET = 0.7;                        // 手上没事这么久才弹（秒）
  let quiet = 0, seen = null, asked = { draws: -1, forte: '' };
  /** 忙着的时候先等等；弹过一次、玩家关掉了，就不再追着弹（按钮还留着）。 */
  function nudge(dt) {
    const s = G.state, p = G.player;
    if (seen !== s) { seen = s; asked = { draws: -1, forte: '' }; }
    if (G.Panels.current() === 'forte') asked.forte = G.Craft.pending(s);      // 已经摆到面前了，关掉就不再追着弹
    const busy = G.Panels.isOpen() || G.Scenes.on() || titleNode || G.Tale.night || (G.Home.inside && !s.tale.news) || G.Sim.next() || (slips.size && !staffed(s)) || G.Sim.dayOver || G.Fight.cur || G.Glow.active() || G.Events.run
      || p.serve || p.intent || p.queued || G.spears.length || G.Input.busy();
    quiet = busy ? 0 : quiet + dt;
    if (quiet < QUIET) return;
    if (s.tale.news) { const v = G.Tale.news(s); G.Tale.heard(s); G.Panels.open('visit', v); }
    else if (G.Feast.news(s)) G.Panels.open('feast');
    else if (asked.forte !== G.Craft.pending(s) && G.Craft.pending(s)) G.Panels.open('forte', G.Craft.pending(s));
    else if (asked.draws !== s.draws && G.Perks.pending(s)) { asked.draws = s.draws; G.Panels.open('perk'); }
  }

  U.refresh = () => { cache = {}; sync(); };
  U.update = (dt) => {
    G.Arcade.update(dt);
    G.Panels.tick();
    nudge(dt);
    acc += dt;
    if (acc < 0.2) return;
    acc = 0;
    sync();
  };

  // ---------- 提示条 ----------
  U.toast = (text, kind) => {
    if (!el.toasts || !text) return;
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
  };

  // ---------- 标题页 ----------
  U.showTitle = (hasSave) => {
    G.Sim.paused = true;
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
        <p class="foot">进度会自动保存</p>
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
    const on = G.bus.on, name = (id) => G.RECIPES[id].name;
    const told = {};
    /** 这次打开游戏以来头一回，说 long；之后说 short（没有就不说）。 */
    const tell = (key, long, short, kind) => { const text = told[key] ? short : long; told[key] = 1; if (text) U.toast(text, kind); };
    on('perk:chosen', (e) => U.toast(`得到锦囊「${G.PERKS[e.id].name}」：${G.PERKS[e.id].desc}`, 'good'));
    on('card:chosen', (e) => U.toast(`今天是「${G.CARDS[e.id].name}」：${G.CARDS[e.id].desc}`, 'good'));
    on('run:start', (e) => { U.toast(e.kind === 'sea' ? '海边来鱼汛了！快去抓' : '河里来鱼汛了！快去抓', 'good'); sync(); });
    on('run:end', (e) => U.toast(e.caught ? `鱼汛过去了，抓到 ${e.caught} 条${e.best > 1 ? `，最多连抓 ${e.best} 条` : ''}` : '鱼汛过去了，下回早点去', e.caught ? 'good' : ''));
    on('glow:full', () => { tell('glow', '灯笼攒满了！点它一下，菜价翻倍，客人涌进来', '灯笼满了，挑个好时候点亮', 'good'); sync(); });
    on('glow:on', sync);
    on('glow:off', (r) => { U.toast(r.served ? `渔火时刻：上了 ${r.served} 单，进账 ${r.earned} 金币` : '渔火熄了', r.served ? 'good' : ''); sync(); });
    on('customer:want', sync);
    on('wish:new', (e) => { tell('wish', `有客人慕名来吃「${name(e.id)}」，现做给他，付双倍`, `又有人慕名来吃${name(e.id)}，付双倍`, 'good'); sync(); });
    on('book:chosen', ({ note: o }) => { U.toast(`说好了：${o.who}${o.at > 12 ? `傍晚 ${o.at - 12}` : `中午 ${o.at}`} 点来 ${o.n} 位，都吃${name(o.dish)}`, 'good'); sync(); });
    on('book:short', ({ note: o, n }) => { U.toast(`${o.who}到了，在外头等着：还差 ${n} 份${name(o.dish)}的料`, 'warn'); sync(); });
    on('book:come', ({ note: o }) => { U.toast(`${o.who}带着人来了，${o.n} 位都吃${name(o.dish)}`, 'good'); sync(); });
    on('book:done', ({ note: o }) => { U.toast(`${o.who}那桌都端上了，谢礼 ${o.coins ? `${o.coins} 金币` : o.wood ? `${o.wood} 根木头` : `${o.stone} 块石头`}`, 'good'); sync(); });
    on('book:miss', ({ note: o }) => { U.toast(`${o.who}这回没吃成，改天再来`); sync(); });
    on('customer:swap', (e) => { if (e.from) tell('swap', `${name(e.from)}的料用完了，客人改点了${e.id ? name(e.id) : '别的'}`, '', ''); sync(); });
    on('customer:soup', () => tell('soup', '客人等急了，自己先盛了碗鱼汤垫垫', ''));
    on('boss:away', () => U.toast('你走远了，新客人先不进门。回到店附近就好', 'warn'));
    on('shift:end', (e) => {
      const what = { trial: '试营业收工', lunch: '午市收摊', dinner: '晚市收摊' }[e.key] || '收摊';
      U.toast(`${what}：接待 ${e.n} 位，进账 ${e.earned} 金币${e.full ? '，一位没怠慢，灯笼添了火' : ''}`, 'good');
      sync();
    });
    on('cat:come', () => tell('cat', '一只馋猫溜过来了，点它一下', '馋猫又来了'));
    on('cat:steal', (e) => U.toast(`馋猫叼走了一份${name(e.id)}`, 'warn'));
    on('cat:home', () => U.toast('馋猫住下了，以后每天早上叼两条鱼来', 'good'));
    on('cat:gift', (e) => { if (e.n) U.toast(`猫叼来 ${e.n} 条${G.ITEMS[e.sp].name}`, 'good'); });
    on('trap:haul', (e) => {
      if (e.first) U.toast('正好煮一大锅鱼汤！笼子会自己进鱼，记得常来收', 'good');
      if (e.left) U.toast(`鱼篓满了，笼里还剩 ${e.left} 条`, 'warn');
      sync();
    });
    on('rush:soon', (e) => U.toast(`快到${MEAL[e.key]}了，手上的料${e.n ? `够做 ${e.n} 份` : '用完了，先去补一点'}`, e.n ? 'good' : 'warn'));
    on('tour:come', () => U.toast('旅行团到了，一队客人正往店里走', 'good'));
    on('pot:new', () => U.toast('老周扛来一口老汤锅。它自己捞笼里的鱼煮汤，客人等急了会先盛一碗垫垫', 'good'));
    on('boat:come', () => { tell('boat', '货船靠岸了，拿木头、石头和金币换鱼，17 点开走', '货船靠岸了', 'good'); sync(); });
    on('boat:full', (e) => U.toast(`装满一船！船家多给 ${e.coins} 金币${e.draw ? '，还送一次锦囊' : ''}`, 'good'));
    on('boat:leave', (e) => { if (!e.full) U.toast('货船开走了，明早再来'); sync(); });
    on('feast:medal', (e) => { quiet = -2; U.toast(`${G.THEMES[e.theme].name}得了${G.Feast.MEDALS[e.medal]}，贺礼 ${e.coins} 金币`, 'good'); });      // 得匾的热闹先看完，再弹别的
    on('craft:chosen', (e) => U.toast(`${name(e.id)}走「${G.Craft.PATHS[e.path].name}」的路子：${G.Craft.desc(e.id, e.path)}`, 'good'));
    on('fight:end', (e) => { if (!e.win) tell('tug', '大鱼跑了。它发力时要松手，等它消停了再拉', ''); });
    on('customer:served', sync);
    for (const evt of ['home:enter', 'home:leave', 'home:wake', 'tale:meet', 'tale:seat']) on(evt, sync);
    // 一年的故事
    on('tale:read', (e) => { if (e.gift) U.toast(`收到${e.gift.text}`, 'good'); });
    on('tale:visit', (e) => U.toast(`${e.name}吃好了，留下${e.gift.text}`, 'good'));
    on('tale:hope', (e) => {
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
    G.Panels.init(layer);
    G.Scenes.init(layer);
    G.Arcade.init();

    G.bus.on('toast', (e) => U.toast(e.text, e.kind));
    G.bus.on('ui:open', (e) => G.Panels.open(e.panel, e));
    G.bus.on('day:end', (sum) => G.Panels.open('summary', sum));
    G.bus.on('open:changed', () => sync());
    G.bus.on('quest:claimed', (e) => {
      U.toast(`领到任务奖励 ${e.reward} 金币`, 'good');
      U.refresh();
    });
    G.bus.on('customer:ordered', sync);
    G.bus.on('quest:done', () => { U.toast('任务完成！点上面的任务条领奖', 'good'); U.refresh(); });
    G.bus.on('build:done', (e) => {
      U.toast(`${G.buildingName(e.id)}${e.level > 1 ? `升到 ${e.level} 级了` : '建好了'}`, 'good');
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
