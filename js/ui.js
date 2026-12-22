// HUD：顶栏、任务条、底部按钮、提示条、标题页。面板在 panels.js。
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
  U.phrases = (t) => U.esc(t).replace(/[^，。！？：；]+[，。！？：；]*/g, '<i class="ph">$&</i>');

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
      <div class="mission"><button class="quest none">${ico('scroll')}<span class="q-text"></span><span class="q-prog"></span></button>
        <button class="route" hidden></button></div>
      <div class="evs">${['glow', 'run', 'wish', 'feast'].map((k) => `<button class="ev ${k}" data-ev="${k}" hidden><img class="ico" alt="" draggable="false"><span></span><b></b><i></i></button>`).join('')}</div>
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
    el.quest = q('.quest'); el.qText = q('.q-text'); el.qProg = q('.q-prog');
    el.route = q('.route');
    el.service = q('.service');
    U.basket = () => el.fishChip.getBoundingClientRect();
    el.route.onclick = () => { G.Sim.navigate(U.target); sync(); };
    el.service.onclick = () => {
      const a = el.service.dataset.action, waiting = G.Restaurant.waiting();
      if (a === 'cancel') G.Sim.cancel();
      else if (a === 'serve') { if (waiting.length) G.Sim.order(waiting[0]); }
      else if (a === 'restock') G.Sim.navigate(G.Sim.restock());
      else if (a === 'boat') { const o = G.map.objects.find((q) => q.kind === 'boat'); if (o) G.Sim.visit(o); }
      else if (a === 'forte') { const id = G.Craft.pending(G.state); if (id) G.Panels.open('forte', id); }
      else if (a) G.Panels.open(a);
      sync();
    };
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
      if (a === 'open') G.Sim.toggleOpen();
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
    const run = G.Events.run, w = asking();
    if (kind === 'glow') U.toast('渔火时刻：菜价翻倍，客人不会等急');
    else if (kind === 'run' && run) {
      const at = run.kind === 'sea' ? RUN_BEACH : G.map.spots.fisherRiver[1];
      G.Sim.navigate({ x: at.x * G.TILE + 8, y: at.y * G.TILE + 8 });
    } else if (kind === 'wish' && w) G.Sim.order(w);
    else if (kind === 'feast') G.Panels.open('plan');
    sync();
  }
  /** 点了名、菜还没做出来的客人，最急的那位。 */
  const asking = () => G.customers.filter((c) => c.wish && c.state === 'wait' && !c.order).sort((a, b) => a.patience - b.patience)[0];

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

  function syncEvents(s) {
    const L = G.Glow, run = G.Events.run, w = asking();
    banner('glow', L.active() && { icon: 'open', text: '渔火时刻，菜价翻倍', n: '+' + L.result.earned, frac: L.left / L.dur });
    banner('run', run && { icon: 'wave', text: run.kind === 'sea' ? '海边来鱼汛了，快去' : '河里来鱼汛了，快去', n: run.streak > 1 ? `连抓 ${run.streak}` : `${run.caught} 条`, frac: 1 - run.t / run.dur });
    let lack = '';
    if (w) {
      const needs = G.RECIPES[w.wish].needs, it = Object.keys(needs).find((k) => (s.inv[k] || 0) < needs[k]);
      lack = it ? '缺' + G.ITEMS[it].name : '去做';
    }
    banner('wish', w && { icon: w.wish, text: `点名要${G.RECIPES[w.wish].name}`, n: lack, frac: w.patience / w.patienceMax });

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
    set('day', s.day, v => { el.day.textContent = `第${v}天 · ${s.daily.weather}`; });
    set('clock', G.fmtTime(s.clock), (v) => { el.clock.textContent = v; });
    set('night', s.clock >= 18.5, (v) => { el.timeIco.src = url(v ? 'moon' : 'sun'); });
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
      const verb = target.fish && G.tool(s).hand ? '抓' : target.label === '前往' ? '' : '去';
      set('route', `${arrow} ${verb}${target.label} ${n}格`, v => { el.route.textContent = v; });
    }
    syncEvents(s);
    const waiting = G.Restaurant.waiting().length;
    const restock = G.Sim.restock();
    const [act, label] = p.serve ? ['cancel', `${p.afterServe ? '送' : '送餐中 ·'} ${p.serve.customer.table + 1} 桌${p.orders.length ? '  排队 ' + p.orders.length : ''}${p.afterServe ? '  → 互动' : ''}  × 取消`]
      : waiting ? ['serve', `有 ${waiting} 桌等菜 · 去送餐`]
      : restock ? ['restock', `${restock.say} · ${restock.label}`]
      : G.Boat.list(s).some((o, i) => G.Boat.ready(s, i)) ? ['boat', '货船要的货齐了 · 去交货']
      : G.Boat.here(s) && !s.flags.boat ? ['boat', '收鱼的货船来了 · 去看看']
      : G.Craft.pending(s) ? ['forte', `${G.RECIPES[G.Craft.pending(s)].name}练到拿手了 · 选条路子`]
      : G.Cards.offer(s).length ? ['cards', '今天还没抽签 · 抽一根']
      : G.Perks.pending(s) ? ['perk', '有锦囊可抽 · 三选一'] : ['', ''];
    set('service', act + label, () => {
      el.service.hidden = !act;
      el.service.textContent = label;
      el.service.dataset.action = act;
    });
    const key = q ? `${q.def.id}:${Math.min(q.cur, q.goal)}:${q.done}` : 'none';
    set('quest', key, () => {
      el.quest.classList.toggle('none', !q);
      if (!q) return;
      el.quest.classList.toggle('done', q.done);
      el.qText.textContent = q.def.text;
      if (q.done) el.qProg.innerHTML = `领奖 ${ico('coin', 's')}${q.def.reward}`;
      else el.qProg.textContent = q.goal > 1 ? `${Math.min(q.cur, q.goal)}/${q.goal}` : '';
    });
  }

  // ---------- 自己弹出来的：早上的签、鱼宴告示、练成的菜、够数的锦囊 ----------
  const QUIET = 0.7;                        // 手上没事这么久才弹（秒）
  let quiet = 0, seen = null, asked = { day: 0, draws: -1, forte: '' };
  /** 忙着的时候先等等；弹过一次、玩家关掉了，就不再追着弹（按钮还留着）。 */
  function nudge(dt) {
    const s = G.state, p = G.player;
    if (seen !== s) { seen = s; asked = { day: 0, draws: -1, forte: '' }; }
    if (G.Panels.current() === 'forte') asked.forte = G.Craft.pending(s);      // 已经摆到面前了，关掉就不再追着弹
    const busy = G.Panels.isOpen() || titleNode || G.Sim.dayOver || G.Fight.cur || G.Glow.active() || G.Events.run
      || p.serve || p.intent || p.queued || G.spears.length || G.Input.busy();
    quiet = busy ? 0 : quiet + dt;
    if (quiet < QUIET) return;
    if (asked.day !== s.day && G.Cards.offer(s).length) { asked.day = s.day; G.Panels.open('cards'); }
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
    titleNode = U.node(`
      <div class="title-page">
        <img class="sign" src="${url('open')}" alt="">
        <h1>渔火小馆</h1>
        <p class="tag">抓鱼 · 做菜 · 开店 · 盖房子</p>
        <div class="menu">
          <button class="act wide go" data-a="start">${hasSave ? '继续游戏' : '开始游戏'}</button>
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
  };
  function hideTitle() {
    if (titleNode) { titleNode.remove(); titleNode = null; }
    hud.classList.remove('hidden');
    if (!G.Panels.isOpen()) G.Sim.paused = false;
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
    on('wish:new', (e) => { tell('wish', `有客人点名要「${name(e.id)}」，做好端过去付双倍`, `又有人点名：${name(e.id)}`, 'good'); sync(); });
    on('cat:come', () => tell('cat', '一只馋猫溜过来了，点它一下', '馋猫又来了'));
    on('cat:steal', (e) => U.toast(`馋猫叼走了一份${name(e.id)}`, 'warn'));
    on('cat:home', () => U.toast('馋猫住下了，以后每天早上叼两条鱼来', 'good'));
    on('cat:gift', (e) => { if (e.n) U.toast(`猫叼来 ${e.n} 条${G.ITEMS[e.sp].name}`, 'good'); });
    on('trap:haul', (e) => {
      if (e.first) U.toast('正好煮一大锅鱼汤！笼子会自己进鱼，记得常来收', 'good');
      if (e.left) U.toast(`鱼篓满了，笼里还剩 ${e.left} 条`, 'warn');
      sync();
    });
    on('rush:soon', (e) => U.toast(`快到${e.key === 'lunch' ? '午市' : '晚市'}了，出餐台${e.n ? `有 ${e.n} 份菜` : '还空着，先备点菜'}`, e.n ? 'good' : 'warn'));
    on('tour:come', () => U.toast('旅行团到了，一队客人正往店里走', 'good'));
    on('pot:new', () => U.toast('渔夫阿舟扛来一口老汤锅。菜不够卖时，它自己捞鱼笼里的鱼煮汤', 'good'));
    on('boat:come', () => { tell('boat', '货船靠岸了，拿木头、石头和金币换鱼，17 点开走', '货船靠岸了', 'good'); sync(); });
    on('boat:full', (e) => U.toast(`装满一船！船家多给 ${e.coins} 金币${e.draw ? '，还送一次锦囊' : ''}`, 'good'));
    on('boat:leave', (e) => { if (!e.full) U.toast('货船开走了，明早再来'); sync(); });
    on('feast:medal', (e) => { quiet = -2; U.toast(`${G.THEMES[e.theme].name}得了${G.Feast.MEDALS[e.medal]}，贺礼 ${e.coins} 金币`, 'good'); });      // 得匾的热闹先看完，再弹别的
    on('craft:chosen', (e) => U.toast(`${name(e.id)}走「${G.Craft.PATHS[e.path].name}」的路子：${G.Craft.desc(e.id, e.path)}`, 'good'));
    on('fight:end', (e) => { if (!e.win) tell('tug', '大鱼跑了。它发力时要松手，等它消停了再拉', ''); });
    on('customer:served', sync);
  }

  // ---------- 启动 ----------
  U.init = (opts) => {
    hud = document.getElementById('hud');
    layer = document.getElementById('layer');
    build();
    G.Panels.init(layer);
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
    if (opts && opts.resumed) { hud.classList.remove('hidden'); G.Sim.paused = false; }
    else U.showTitle(!!(opts && opts.hasSave));
  };
})(globalThis.G = globalThis.G || {});
