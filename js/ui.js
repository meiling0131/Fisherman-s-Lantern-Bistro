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

  /** 一段 HTML 变成一个节点。 */
  U.node = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  /** 转义后再放进模板。 */
  U.esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  U.starsHtml = (n, cls) => {
    let out = '';
    for (let i = 1; i <= 5; i++) out += ico(i <= n ? 'star' : 'starOff', cls);
    return out;
  };

  // ---------- 搭建 ----------
  function build() {
    hud.innerHTML = `
      <div class="top">
        <div class="chip time">${ico('sun')}<span class="day"></span><span class="clock"></span></div>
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
      if (el.service.dataset.action === 'cancel') G.Sim.cancel();
      else if (G.Restaurant.waiting().length) G.Sim.order(G.Restaurant.waiting()[0]);
      else if (!G.state.perk && G.state.stats.served) G.Panels.open('perk');
      sync();
    };
    el.toasts = q('.toasts');
    el.open = q('.btn.open'); el.openIco = q('.btn.open img'); el.openLabel = q('.btn.open span');
    el.buildDot = q('.btn.build .dot');
    el.peopleDot = q('.btn.people .dot');

    const tick = () => { if (G.Audio) G.Audio.play('tap'); };
    q('.gear').addEventListener('click', () => { tick(); G.Panels.open('settings'); });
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
    const waiting = G.Restaurant.waiting().length;
    const action = p.serve ? `送餐中 · ${p.serve.customer.table + 1} 桌${p.orders.length ? '  排队 ' + p.orders.length : ''}${p.afterServe ? '  → 互动' : ''}  × 取消`
      : waiting ? `有 ${waiting} 桌等菜 · 去送餐`
      : !s.perk && s.stats.served ? '首单礼物 · 选一项升级' : '';
    set('service', action, v => {
      el.service.hidden = !v;
      el.service.textContent = v;
      el.service.dataset.action = p.serve ? 'cancel' : 'start';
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

  U.refresh = () => { cache = {}; sync(); };
  U.update = (dt) => {
    G.Panels.tick();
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
    node.textContent = text;
    live[text] = node;
    el.toasts.appendChild(node);
    while (el.toasts.children.length > 3) {
      const old = el.toasts.firstElementChild;
      delete live[old.textContent];
      old.remove();
    }
    setTimeout(() => node.classList.add('out'), 2000);
    setTimeout(() => { if (live[text] === node) delete live[text]; node.remove(); }, 2400);
  };

  // ---------- 标题页 ----------
  U.showTitle = (hasSave) => {
    G.Sim.paused = true;
    hud.classList.add('hidden');
    if (titleNode) titleNode.remove();
    titleNode = U.node(`
      <div class="title-page">
        <img class="lamp" src="${url('open')}" alt="">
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

  // ---------- 启动 ----------
  U.init = (opts) => {
    hud = document.getElementById('hud');
    layer = document.getElementById('layer');
    build();
    G.Panels.init(layer);

    G.bus.on('toast', (e) => U.toast(e.text, e.kind));
    G.bus.on('ui:open', (e) => G.Panels.open(e.panel, e));
    G.bus.on('day:end', (sum) => G.Panels.open('summary', sum));
    G.bus.on('open:changed', () => sync());
    G.bus.on('quest:claimed', (e) => {
      U.toast(`领到任务奖励 ${e.reward} 金币`, 'good');
      U.refresh();
    });
    G.bus.on('customer:ordered', sync);
    G.bus.on('coins', e => {
      if (G.state.stats.served === 1 && !G.Sim.dayOver) U.toast('首单完成！可领取免费升级', 'good');
    });
    G.bus.on('quest:done', () => { U.toast('任务完成！点上面的任务条领奖', 'good'); U.refresh(); });
    G.bus.on('build:done', (e) => {
      U.toast(`${G.buildingName(e.id)}${e.level > 1 ? `升到 ${e.level} 级了` : '建好了'}`, 'good');
      U.refresh();
    });
    G.bus.on('resident:new', (e) => {
      U.toast(`${e.resident.name}搬进了${G.buildingName(e.resident.house)}`, 'good');
      U.refresh();
    });

    U.refresh();
    if (opts && opts.resumed) { hud.classList.remove('hidden'); G.Sim.paused = false; }
    else U.showTitle(!!(opts && opts.hasSave));
  };
})(globalThis.G = globalThis.G || {});
