// 布置小屋：整间屋一起看，底下一排家具册；两个圆钮把整间屋转着看，走动的时候也有。点一件、点个地方就放下；屋里的（买来的、原来就有的）都能按住拖着挪，点一下能转、能收；拿着的时候边上有个圆钮，按一下转一面；两指捏开凑近看。
// 屋里的几样小事也在这儿：来串门的人头顶那句话、碰家具冒的火星水花、书架上翻旧事。规则在 places/decor.js，屋子在 places/home.js，画在 art/decor.js。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const U = (G.HomeUI = {});
  const D = G.Decor, F = G.FURNITURE, { def, pinned } = D;
  const { ico, esc } = G.UI, sound = G.Audio.play;

  const SLOP = 7;                      // 手指挪过这么多才算拖（CSS 像素）
  const PULL = 14;                     // 从家具册里往屋里拖出这么多，才算拿起来；再少还是在翻册子（CSS 像素）
  const HOLD = 380;                    // 按住这么久再动，往哪边拖都算拿起来（毫秒）；到了时候那一格会跳一下
  const RAISE = 36;                    // 从册子里拖出来的画得比手指高这么多，别叫手指挡住（CSS 像素）
  const EDGE = 46, GLIDE = 320;        // 凑近了看的时候，拿着东西离边上这么近，镜头就自己往那边走；一秒走多远（CSS 像素）
  const DIAL = 48, GAP = 10;           // 影子边上那个转向的圆钮多大、离影子多远（CSS 像素）
  const SLOT = { paper: 'wall', board: 'floor' };      // 墙纸、地板记在 state.home 的哪一格

  const WALLS = ['北墙', '东墙', '南墙', '西墙'];      // 第几面，后头是哪道墙

  let hud = null, enter = null, around = null;      // 布置小屋的钮；走动的时候转视角的那一对
  let root = null, el = {};            // 正在布置：那一层界面，和里头的几块
  let tab = 'home';                    // 家具册翻到哪一页
  let held = null;                     // 手里拿着的：{ id, i 挪着的是哪一件（null 是新拿的）, x, y, r, room 记法同存档（一直是朝北那面的，见 places/spin.js）, why 这儿为什么放不下, obj 屋里那件, hop 哪一刻转的 }
  let pick = null;                     // 点中的是哪一件：put 里第几个，或者原来的摆设叫什么；null 没有
  let trial = null;                    // 正试着的墙纸、地板：{ on, id, worn 就是眼下用着的 }
  let free = null;                     // 手里这件摆得下的地方，盖得到的是 1：地上半格一块；墙上横着半格、高低四分之一格一块，后墙不止一道的，一道一张 { 墙根在第几行: 格子 }
  let finger = null;                   // 按着的那根手指，见 down
  let pinch = null;                    // 两根手指捏着：{ at 两根各在哪儿（手指编号 -> { x, y }）, d 刚捏上时隔多远, k 那时凑近几倍 }
  let pad = null;                      // 屋子摆在哪一块：四边让出来多少（CSS 像素）
  let dragged = 0;                     // 刚拖完的那一刻：紧跟着的 click 不算
  let coins = 0;                       // 界面上写着的金币；做成心愿得了赏，跟着变
  let eye = null;                      // 转整间屋以前凑近了看着哪儿：{ x, y 存档里的坐标, k 那时放大几倍 }；看着整间的是 null

  // ---------- 进去、出来 ----------

  U.on = () => !!root;
  U.open = () => {
    const s = G.state;
    if (root || !G.Home.inside || G.Home.asleep || G.Sim.resting || G.Panels.isOpen() || G.Scenes.on() || G.Talk.on()) return;
    s.flags.decor = true;                                        // 来过一回，大按钮就不再提了
    G.Home.up(); G.Actor.stop(G.player);
    G.player.intent = G.player.steer = null;
    G.Sim.paused = true;
    if (mine(s)) tab = 'mine'; else if (!D.tabs(s).some(([id]) => id === tab)) tab = 'home';
    root = G.UI.node(`<div class="deco">
      <div class="deco-top deco-ui"><button class="deco-sum" data-a="more"></button><span class="chip coin">${ico('coin')}<b></b></span><button class="act go deco-done" data-a="done">做好了</button><div class="deco-rooms"></div></div>
      <div class="deco-side"><div class="deco-card cosy deco-ui"></div><div class="deco-card sets deco-ui"></div></div>
      <div class="deco-bar"></div><button class="deco-dial deco-ui" data-a="spin" aria-label="转个向" hidden>${ico('turn', 'l')}</button>
      <div class="deco-book deco-ui"><div class="deco-tabs"></div><div class="deco-list"></div></div></div>`);
    const q = (sel) => root.querySelector(sel);
    el = { top: q('.deco-top'), rooms: q('.deco-rooms'), sum: q('.deco-sum'), coins: q('.chip b'), cosy: q('.cosy'), sets: q('.sets'), bar: q('.deco-bar'), book: q('.deco-book'), tabs: q('.deco-tabs'), list: q('.deco-list'), dial: q('.deco-dial') };
    root.addEventListener('pointerdown', down);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', (e) => { pinch = null; if (finger && e.pointerId === finger.id) { still(); if (held && held.i != null) letGo(); } });
    root.addEventListener('click', click);
    root.addEventListener('wheel', (e) => { if (e.target.closest('.deco-ui')) return; e.preventDefault(); G.Render.near(G.Render.pad.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientX, e.clientY); }, { passive: false });
    el.list.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (finger && (!finger.cell || pulls(finger, t.clientX, t.clientY)) && e.cancelable) e.preventDefault(); }, { passive: false });      // 往屋里拖的时候，册子别跟着滑
    el.list.addEventListener('wheel', (e) => { if (!upright()) el.list.scrollLeft += e.deltaY; }, { passive: true });
    hud.appendChild(root);
    hud.classList.add('deco-on');
    const { rooms } = G.Home.map, many = rooms.length > 1;
    if (many) root.classList.add('many'); else root.appendChild(el.rooms);      // 只有一间的，转视角的那对钮自己待在正中
    el.rooms.innerHTML = (many ? rooms.concat({ id: '', name: '全屋' }).map((q) => `<button data-a="room" data-id="${q.id}">${q.name}</button>`).join('') : '') + pair('deco-view');
    face();
    paint();
    fit();
    look(many ? nearest(G.player.x, G.player.y - 1).id : '');    // 人在哪间，先看哪间
    sound('sheet');
    if (!s.flags.spun) { s.flags.spun = true; G.UI.toast('家具四面都能摆：拿着的时候，按边上的圆钮转', 'good'); }
    else if (!s.flags.hung) { s.flags.hung = true; G.UI.toast('四面墙都能挂：转过去，后头就是那道墙', 'good'); }
  };
  /** 做好了。lost：屋子已经不在了（换了存档），只把界面收掉。 */
  function close(lost) {
    if (!root) return;
    if (!lost) letGo();
    still();
    G.Render.trying = null;
    root.remove();
    root = held = trial = finger = pinch = pick = null;
    hud.classList.remove('deco-on');
    G.Render.frame(null);
    if (lost) return;
    G.Sim.paused = false;
    G.Home.refresh();
    G.UI.refresh();
    G.Save.now('decor');
  }

  /** 离 (x, y)（世界里的像素）最近的那一间。wall：挂东西的，看离谁的后墙近，院子不算。 */
  function nearest(x, y, wall) {
    const far = (q) => { const y0 = q.y * TILE - (wall ? 110 : 0), y1 = (q.y + (wall ? 0 : q.h)) * TILE; return Math.hypot(Math.max(q.x * TILE - x, x - (q.x + q.w) * TILE, 0), Math.max(y0 - y, y - y1, 0)); };
    return G.Home.map.rooms.filter((q) => !wall || !q.out).reduce((a, b) => (far(b) < far(a) ? b : a));
  }
  /** q 这一间的正中，写成存档里的坐标，给 Decor.spot 当「离哪儿近」。up：要的是它后头那道墙上，上排优先，不叫柜子挡着。 */
  function middleOf(q, up) {
    const { frame } = G.Home.map;
    return Object.assign(up ? frame.unhang({ x: q.x + q.w / 2, y: 0.5, w: 0, h: 1, base: q.y }) : frame.unpt(q.x + q.w / 2, q.y + q.h / 2), { whole: 1 });
  }
  /** 看一间，id 是空串就看整个地方。拿着东西的，跟着过去。stay：手里的先别动。 */
  function look(id, stay) {
    const { rooms, rows } = G.Home.map, one = rooms.length < 2, room = (m) => (one ? m.rooms[0] : m.rooms.find((r) => r.id === id)), q = room(G.Home.map), top = q && q.out ? 62 : G.Home.TOP(rows) + 35;      // 院子上头是花墙和天，露一截就够
    G.Render.show(q && ((m) => { const t = room(m); return { id, one, x: t.x * TILE - 8, y: t.y * TILE - top, w: t.w * TILE + 16, h: t.h * TILE + top + 14 }; }));
    if (!held) bar();
    if (!held || !q || stay) return;
    if (finger && finger.moved) { track(); return; }                                       // 一只手拖着，另一只手点的：还在手指底下
    const up = pinned(held.id), at = held.i == null && !(up && q.out) && D.spot(G.state, held.id, middleOf(q, up), null, up ? G.Home.map.frame.v : held.r);
    if (at) { Object.assign(held, { room: undefined }, at, up ? { r: G.Home.map.frame.v } : null); check(); bar(); }
  }
  /** 自己凑近了、挪开了看：按着空地是拖着看别处。整个地方都看得见、正对着哪一间的不算，横着滑是转屋子。 */
  const roams = () => { const v = G.Render.pad; return !!v && !v.on && v.k > 1; };
  /** 正看着哪一间，那一间的按钮亮着；整个地方都看得见是空串。 */
  function where() {
    const v = G.Render.pad, id = v.on ? v.on.id : v.k <= 1 ? '' : nearest(v.x, v.y).id;
    if (!held && el.bar.dataset.roam !== String(roams())) bar();
    if (el.rooms.dataset.on === id) return;
    el.rooms.dataset.on = id;
    for (const b of el.rooms.querySelectorAll('[data-a=room]')) b.classList.toggle('selected', b.dataset.id === id);
  }

  // ---------- 整间屋转着看 ----------
  /** 一对圆钮：往左转、往右转。 */
  const pair = (cls) => `<div class="${cls}"><button data-a="view" data-d="-1" aria-label="往左转着看" title="往左转着看（,）">${ico('viewl', 'l')}</button><b></b><button data-a="view" data-d="1" aria-label="往右转着看" title="往右转着看（.）">${ico('viewr', 'l')}</button></div>`;
  /** 底下写着正看的是哪面墙，变了才写。 */
  const facing = () => { const b = around.querySelector('b'), name = WALLS[G.Home.map.frame.v]; if (b.textContent !== name) b.textContent = name; };
  /** 转一面。d：1 往右手边转，-1 往左。 */
  function swing(d) { G.Home.spin(d); sound('swing'); }
  /** 就要转了：记下眼下凑近看着哪儿。 */
  function leaving() {
    const v = G.Render.pad;
    eye = root && v && !v.on && v.k > 1 ? Object.assign(G.Home.map.frame.unpt(v.x / TILE, v.y / TILE), { k: G.Render.scale }) : null;
  }
  /** 转过来了：布置的还看着那一处；手里落地的还在原处，挂着的换到新的后墙上；点中的要是挂在别的墙上，就不点着了。 */
  function swung() {
    facing();
    if (!root) return;
    const v = G.Render.pad, id = v.on ? v.on.id : '', near = eye && nearest(...Object.values(G.Home.map.frame.pt(eye.x, eye.y)).map((n) => n * TILE)).id;
    face(); look(id, true); fit();
    if (eye) {
      const at = G.Home.map.frame.pt(eye.x, eye.y);
      Object.assign(v, { k: eye.k / G.Render.scale, x: at.x * TILE, y: at.y * TILE });
      G.Render.frame(pad);
    }
    if (pick != null && !find(pick)) pick = null;
    if (held) {
      held.obj = held.i == null ? null : find(held.i) || null;
      if (held.obj) { held.obj.held = true; for (const q of along()) q.held = true; }
      if (pinned(held.id)) hangOn(G.Home.map.rooms.find((q) => q.id === (near || id)));
      if (finger && finger.moved) track();
      check(); survey();
    }
    bar(); mark();
  }
  /** 手里挂着的，换到眼下这道后墙上：先找空地方，没有就挂在正中比着。 */
  function hangOn(q) {
    const at = q && !q.out ? middleOf(q, true) : middleOf(G.Home.map.rooms[0], true), r = G.Home.map.frame.v, to = D.spot(G.state, held.id, at, held.i, r);
    Object.assign(held, { room: at.room }, to || { x: Math.round(at.x), y: 0 }, { r });
  }
  const face = () => { el.rooms.querySelector('b').textContent = WALLS[G.Home.map.frame.v]; };

  /** 家具册竖在右边（横着拿的手机），还是横在底下。 */
  const upright = () => el.book.offsetHeight > el.book.offsetWidth;
  /** 量一量四边各占了多少，剩下的地方放得下整间屋。 */
  function fit() {
    if (!root) return;
    const R = root.getBoundingClientRect(), at = (e) => e.getBoundingClientRect(), book = at(el.book), top = at(el.top), rooms = at(el.rooms), tall = upright();
    const wide = !tall && top.left - R.left > R.width * 0.3;                                 // 平板横着拿、只有一间：顶上那条只在右上角
    pad = { t: tall && !root.classList.contains('many') || wide ? 4 : rooms.bottom - R.top + 6, r: 4, b: 8, l: 4 };      // 横着拿、只有一间的时候，那对钮在屋子两个角上，不占地方
    if (tall) { pad.r = R.right - book.left + 8; pad.l = top.right - R.left + 8; }           // 手机横着拿：左边一列字和按钮，右边册子，屋子占满高度
    else {
      pad.b = R.bottom - book.top + (wide ? 44 : 58);                                        // 按钮条那一条 58；平板上叫它压着一丝墙脚，屋子好放大一号
      if (wide) pad.r = R.right - top.left + 8; else pad.t = Math.max(pad.t, top.bottom - R.top + 6);
    }
    if (!root.classList.contains('more')) for (const c of [at(el.cosy), at(el.sets)]) {
      if (!c.width) continue;
      if (c.left - R.left < R.width / 2) pad.l = Math.max(pad.l, c.right - R.left + 8); else pad.r = Math.max(pad.r, R.right - c.left + 8);
    }
    root.style.setProperty('--mid', (pad.l + R.width - pad.r) / 2 + 'px');      // 屋子的正中，按钮条和提示条对着它；左右让出来多少，那对钮照着放
    root.style.setProperty('--l', pad.l + 'px');
    root.style.setProperty('--r', pad.r + 'px');
    hud.style.setProperty('--mid', (pad.l + R.width - pad.r) / 2 + 'px');
    G.Render.frame(pad);
  }

  // ---------- 界面上的字 ----------

  /** 等着摆的有几件：手里的家具，和屋里没地方摆的（自己收起来的不算）。 */
  const mine = (s) => D.bag(s).filter((id) => F[id].w).length + D.plan(s).spare.filter((k) => s.home.fix[k] !== 0).length;
  /** 第几个、叫什么的那件，是什么家具；没有是 undefined。 */
  const idOf = (i) => (typeof i === 'string' ? i : i != null && G.state.home.put[i] ? G.state.home.put[i].id : undefined);
  /** 同上，在屋里是哪一样。 */
  const find = (i) => (i == null ? undefined : G.Home.map.objects.find((o) => (o.kind === 'furn' ? o.i : o.kind) === i));
  /** 多摆这一件，温馨度多几点：第二件算一半，凑成套另算。 */
  function gain(s, id) {
    const was = D.cosy(s);
    s.home.put.push({ id });
    const now = D.cosy(s);
    s.home.put.pop();
    return now - was;
  }

  function paint() {
    const s = G.state;
    tabs(s); list(s); card(s); bar();
    el.coins.textContent = coins = s.coins;
  }
  function tabs(s) {
    const n = mine(s);
    el.tabs.innerHTML = [['mine', '手里的']].concat(D.tabs(s)).map(([id, name]) => `<button data-a="tab" data-id="${id}" class="${id === tab ? 'selected' : ''}">${name}${id === 'mine' && n ? `<em>${n}</em>` : ''}</button>`).join('');
    const on = el.tabs.querySelector('.selected'), left = on.offsetLeft - el.tabs.offsetLeft;
    if (left < el.tabs.scrollLeft || left + on.offsetWidth > el.tabs.scrollLeft + el.tabs.clientWidth) el.tabs.scrollLeft = left - 60;
  }
  function list(s) {
    const rows = D.shelf(s, tab), later = rows.find((q) => q.wait), wait = later && D.hold(s, later.id), keep = [el.list.scrollLeft, el.list.scrollTop];
    el.list.innerHTML = (wait ? `<div class="deco-note">${ico('clock')}<span>${G.UI.phrases(wait)}</span></div>` : '')
      + (rows.length ? rows.map((q) => cell(s, q)).join('') : '<div class="deco-note"><span>手里没有闲着的。收起来的、别人送的，都会放在这儿</span></div>');
    el.list.scrollLeft = keep[0]; el.list.scrollTop = keep[1];
    mark();
  }
  /** 册子里的一格：画、名字，底下一行写价钱、手里几件，还是差多少。 */
  function cell(s, q) {
    const f = def(q.id), pic = G.DecorArt.pic(q.id || tab, s), fit = (w, h) => Math.min(w / pic.w, h / pic.h), most = Math.max(fit(40, 56), fit(80, 45)), k = most < 1 ? Math.max(fit(40, 50), fit(80, 45)) : Math.min(2.5, Math.floor(most * 2) / 2);      // 高的瘦一点，宽的矮一点，别压着角上的字；又高又宽的缩小
    const flat = !f || !f.w;
    const foot = flat && q.placed ? '<span class="have">用着</span>' : flat && !q.price ? '<span class="have">换上</span>'
      : q.left ? `<span class="have">有 ${q.left} 件</span>` : !q.price ? '<span>摆着呢</span>'
      : q.wait ? `<span>${ico('coin', 's')}${q.price}</span>` : q.short ? `<span class="lack">差 ${q.short}</span>` : `<span>${ico('coin', 's')}${q.price}</span>`;
    return `<button class="deco-cell${q.wait || (q.short && !q.left) ? ' dim' : ''}" data-id="${q.id}" aria-label="${f ? f.name : '原来的'}">
      <i class="up">${f && f.cosy ? `${ico('heart', 's')}${f.cosy}` : ''}</i>${!flat && q.placed ? `<i class="out">摆 ${q.placed}</i>` : ''}
      <span class="look"><img src="${pic.url}" width="${Math.round(pic.w * k)}" height="${Math.round(pic.h * k)}" ${k < 1 ? 'class="shrunk" ' : ''}alt="" draggable="false"></span><b>${f ? f.name : tab === 'paper' ? '白灰墙' : '松木板'}</b>${foot}</button>`;
  }
  /** 手里拿着的、试着的、点中的那一格描一圈。 */
  function mark() {
    const id = held ? held.id : trial ? trial.id : idOf(pick);
    for (const c of el.list.querySelectorAll('.deco-cell')) c.classList.toggle('on', c.dataset.id === id);
  }
  /** 温馨度：现在多少、下一档差多少、每一档的好处；旁边是凑成套的。 */
  function card(s) {
    const n = D.cosy(s), next = D.next(s), tier = D.tier(s), low = tier ? D.TIERS[tier - 1].need : 0, kept = D.kept(s);
    const part = next ? Math.round(100 * (n - low) / (next.need - low)) : 100, left = next ? `再 ${next.left} 点到下一档` : '到顶了，样样好处都有';
    el.sum.innerHTML = `${ico('heart')}<span>温馨度 <b>${n}</b><small>${next ? left : '好处都齐了'}</small></span><i class="more"></i>`;
    el.cosy.innerHTML = `<div class="big">${ico('heart', 'l')}<span>温馨度</span><b>${n}</b></div><div class="bar"><i style="width:${part}%"></i></div><p>${left}</p>
      <ul>${D.TIERS.map((t, i) => `<li class="${i < tier ? 'got' : i === tier ? 'next' : ''}"><b>${t.need}</b><span>${G.UI.phrases(t.text)}</span></li>`).join('')}</ul>${kept.length ? `<p class="kept">${G.UI.phrases(`从前拿到的也留着：${kept.join('，')}`)}</p>` : ''}${grow(s)}`;
    el.sets.innerHTML = `<h4>凑成一套，再多几点</h4>${D.sets(s).map((q) => `<div class="set${q.full ? ' got' : ''}"><span>${q.name}<em>${q.full ? '齐了' : `${q.n}/${q.ids.length}`} +${q.cosy}</em></span>
      <div>${q.ids.map((id) => `<button data-a="find" data-id="${id}" class="${D.has(s, id) ? 'has' : ''}" aria-label="${F[id].name}">${ico('fu_' + id)}</button>`).join('')}</div></div>`).join('')}<p>一样的摆两件，第二件算一半</p>`;
  }
  /** 屋子多大、扩一级多什么，点了去建造面板。 */
  function grow(s) {
    const lv = s.buildings.cottage, top = lv >= G.BUILDINGS.cottage.max, busy = G.Building.sites(s).some((q) => q.id === 'cottage'), wait = D.wait(s) || (!top && G.Gate.why(s, 'cottage', lv + 1));
    const text = busy ? '木匠正在扩建' : top ? '全盖好了：正屋、厢房连着小院' : wait || `扩一级：${G.buildingEffect('cottage', lv + 1)}`;
    return `<div class="grow"><span><b>小屋 ${lv} 级</b><small>${G.UI.phrases(text)}</small></span>${busy || top || wait ? '' : '<button class="act alt" data-a="grow">去扩建</button>'}</div>`;
  }
  /** 屋子底下那条：手里是什么、放不下是为什么，能按什么。 */
  function bar() {
    const s = G.state, b = (a, text, cls, off) => `<button class="act ${cls || ''}" data-a="${a}" ${off ? 'disabled' : ''}>${text}</button>`, coin = (n) => ` ${ico('coin', 's')}${n}`;
    const id = held ? held.id : trial ? trial.id : idOf(pick), f = def(id);
    let note = '', acts = '', bad = false;
    const more = () => { const n = f.kind ? 0 : gain(s, id); return n ? `温馨度 +${n}` : f.kind ? f.text : '这样东西够多了，不再添温馨度'; };
    if (held) {
      const old = held.i != null, pay = !old && !D.left(s, id) ? f.price : 0, lack = Math.max(0, pay - s.coins);
      bad = !!held.why || !!(held.drop && f.keep);
      note = held.drop ? (old ? f.keep || '松手就收起来' : '往屋里拖') : held.why || (old ? '松手就放在这儿' : lack ? `还差 ${lack} 金币，先比一比` : more());
      if (!old) acts = b('put', `放这儿${pay ? coin(pay) : ''}`, 'go', bad || lack) + (D.turns(id) > 1 ? b('turn', '转个向', 'alt') : '') + (D.canRefund(s, id) ? b('refund', `退掉${coin(f.price)}`, 'alt') : '') + b('drop', '算了', 'alt');
    } else if (trial) {
      const lack = Math.max(0, f.price - s.coins);
      note = trial.worn ? '正用着' : D.wait(s) || (lack ? `还差 ${lack} 金币，先看看样子` : `${f.text}。温馨度 +${f.cosy}`);
      acts = (trial.worn ? b('refund', `退掉${coin(f.price)}`, 'alt') : b('paint', `换上${coin(f.price)}`, 'go', lack || D.wait(s))) + b('drop', '算了', 'alt');
    } else if (id) {
      note = f.keep ? `${f.text}。按住拖着能挪` : f.text;
      acts = (D.turns(id) > 1 ? b('turn', '转个向', 'alt') : '') + (f.keep ? '' : b('take', '收起来', 'alt')) + (s.daily.decor.bought[id] ? b('refund', `退掉${coin(f.price)}`, 'alt') : '');
    }
    el.bar.className = 'deco-bar deco-ui' + (id ? '' : ' hint') + (bad ? ' bad' : '');
    el.bar.innerHTML = id ? `${ico('fu_' + id, 'l')}<span class="say"><b>${f.name}</b><small>${G.UI.phrases(note)}</small></span>${acts}`
      : `<span>${G.UI.phrases(shut(s) || (s.home.put.length ? '屋里的都能按住拖着挪，点一下能转、能收' : '点一件家具，再点屋里放下；原来有的也能拖着挪') + (roams() ? '；按着空地拖着看别处' : '；空地上横着滑，屋子跟着转'))}</span>`;
    el.bar.dataset.roam = roams();
  }
  /** 有一间进不去：说一句是叫什么挡着，都进得去是空串。 */
  function shut(s) {
    const p = D.plan(s), q = p.rooms.find((r) => !p.open.includes(r));
    return q ? `去${q.name}的月洞门叫家具挡着，挪开一点就通了` : '';
  }

  /** 刚得了一件，回屋就摆：打开册子，直接拿在手里。 */
  U.hold = (id) => { U.open(); if (root && D.left(G.state, id) && grab(id)) seek(id); };

  // ---------- 拿起来、放下、收起来 ----------

  const check = () => { held.why = D.why(G.state, held.id, held.x, held.y, held.i, held.r, held.room); };
  /** 手里这件，当它就在屋里摆着，眼下这一面看见的样子。 */
  const ghost = () => { const f = def(held.id), [w, h] = D.dims(held.id, held.r); return G.Home.onto({ kind: f.kind || 'furn', id: held.id, on: f.on, back: f.back, put: {}, x: held.x, y: held.y, w, h, r: held.r, room: held.room, tall: f.tall, n: 0, t: 99 }); };
  const BAND = 53, ROWS = 8;           // 墙上挂东西的那一截：从墙根往上这么高起，八条，一条四分之一格
  /** 手里这件，哪些地方盖得到。 */
  function survey() {
    const s = G.state, m = G.Home.map, { frame } = m, W = m.w * 2, [w, h] = D.dims(held.id, held.r), up = pinned(held.id), spots = D.spots(s, held.id, held.i, up ? frame.v : held.r);
    G.HomeView.thin = !up && !def(held.id).part;
    const fill = (a, x0, y0, x1, y1) => { for (let y = Math.max(0, y0); y < y1; y++) for (let x = x0; x < x1; x++) a[y * W + x] = 1; };
    free = up ? {} : new Uint8Array(W * m.h * 2);
    if (up) for (const q of m.rooms) if (!q.out) free[q.y] = new Uint8Array(W * ROWS);
    for (const q of spots) {
      if (!up) { const c = frame.rect({ x: q.x, y: q.y, w, h }); fill(free, c.x * 2, c.y * 2, (c.x + c.w) * 2, (c.y + c.h) * 2); continue; }
      const o = G.Home.hang(Object.assign({ on: def(held.id).on, tall: def(held.id).tall }, frame.hang({ x: q.x, y: q.y, w, h, r: frame.v, room: q.room })), m.rows), y0 = (o.base - 2) * TILE - BAND;
      fill(free[o.base], o.x * 2, Math.floor((o.box[0] - y0 + 3) / 8), (o.x + o.w) * 2, Math.min(ROWS, Math.ceil((o.box[1] - y0 - 3) / 8)));
    }
    if (up) for (const p of facingYou()) free[p.key] = new Uint8Array(p.w * 2);      // 隔墙上，从眼前的左头数，半格一块
    if (up) for (const q of D.slots(s, held.id, held.i, frame.v)) { const p = facingYou().find((t) => t.key === q.room), at = frame.mount(Object.assign({ w, h }, q), p.at); free[p.key].fill(1, (at.x - p.x) * 2, (at.x - p.x + w) * 2); }
  }
  /** 册子翻到隔墙那儿。 */
  function build() { const id = Object.keys(F).find((k) => F[k].part && (D.left(G.state, k) || !D.hold(G.state, k))); if (id) { letGo(); tab = 'wall'; paint(); seek(id); } }
  /** 从册子里拿一件，先找个空地方比着。 */
  function grab(id) {
    const s = G.state, f = def(id), v = G.Render.pad;
    if (!D.left(s, id)) {
      if (!f.price) { choose(s.home.put.findIndex((q) => q.id === id)); return false; }      // 送的只有这一件，已经摆着：指给看
      if (D.hold(s, id)) { G.UI.toast(D.hold(s, id)); return false; }
    }
    const up = pinned(id), { frame, rooms } = G.Home.map, room = nearest(v.x, v.y, up), view = frame.v;
    const near = up ? (r) => (r === view ? middleOf(room, true) : undefined) : v.k > 1 ? () => Object.assign(frame.unpt(v.x / TILE, v.y / TILE), { whole: 1 }) : () => (rooms.length > 1 && v.on ? middleOf(room) : undefined);      // 凑近看着哪儿，就先比在哪儿
    // 落地的先正对着看的人，放不下转过来试试；挂墙的先挂眼下这面，挂满了换一面
    const ways = up ? [0, 1, 2, 3].map((k) => (view + k) % 4) : Array.from({ length: Math.min(4, D.turns(id)) }, (_, k) => G.Spin.unr(id, k, view));
    let r = 0, at = null;
    for (r of ways) if ((at = D.spot(s, id, near(r), null, r))) break;
    if (!at && up) {                                             // 四面墙都满了：找隔墙，先挑眼前看得见的
      at = D.slots(s, id, null, view)[0] || D.slots(s, id)[0];
      if (at) r = at.r;
    }
    if (!at) { G.UI.toast(up ? '四面墙都挂满了。砌一道隔墙吧，两面都能挂' : `${f.name}放不下了，先收起来几件`, 'warn'); if (up) build(); return false; }
    tryOn(null);
    pick = null;
    const on = up && at.room && at.room[0] === 'd' ? D.faces(s, at) : r;
    if (up && on !== view) { G.Home.face(on); if (on === r) G.UI.toast(`${WALLS[view]}挂满了，转到了${WALLS[r]}`, 'good'); }
    held = Object.assign({ id, i: null, why: '', obj: null }, at, { r });
    survey(); bar(); mark(); reveal();
    return true;
  }
  /** 挂在手里这道隔墙上的：屋里的那几样。 */
  const along = () => { const q = held && held.i != null && G.state.home.put[held.i], key = q && q.no && 'd' + q.no; return key ? G.Home.map.objects.filter((o) => o.at && o.at.room === key) : []; };
  /** 把摆着的拿起来。 */
  function lift(o) {
    tryOn(null);
    held = Object.assign({ id: o.id || o.kind, i: o.kind === 'furn' ? o.i : o.kind, why: '', obj: o }, o.at);
    o.held = true;
    for (const q of along()) q.held = true;
    pick = null;
    survey(); bar(); mark();
    sound('grab');
  }
  /** 手里的不要了：新拿的放回册子，挪着的回原处。 */
  function letGo() {
    if (held && held.obj) { held.obj.held = false; for (const q of along()) q.held = false; }
    held = free = null;
    G.HomeView.thin = false;
  }
  const say = (text) => G.UI.toast(text, 'warn');
  /** 转个向：拿在手里的绕着自己转，摆着的转完放不下就近挪。真没地方，说一句。 */
  function turn() {
    const s = G.state, id = held ? held.id : idOf(pick);
    if (!id || D.turns(id) < 2) return;
    if (!held) {
      if (!D.turn(s, pick)) { say(`转过来${F[id] ? '' : '就'}没地方放了，先把边上的挪开点`); return; }
      G.Home.refresh();
      find(pick).hop = G.Render.time;
      bar();
      return;
    }
    const tow = finger && finger.moved, to = tow ? { x: held.x, y: held.y, r: D.twist(id, held.r) } : D.spin(s, id, held, held.i);      // 正拖着的跟着手指，放不放得下松手再说
    if (!to) { say('转过来没地方放，先收起来几件'); return; }
    Object.assign(held, to, { hop: G.Render.time });
    if (tow) track();
    check(); survey(); bar();
    sound('turn');
  }
  /** 屋里变了：重搭一遍，界面跟着变。i 是刚动过的那件，冒一圈灰。 */
  function done(i) {
    letGo();
    G.Home.refresh();
    pick = i;
    const o = find(i);
    if (o) G.Render.burst((o.x + o.w / 2) * TILE, o.span ? middle(o) + 11 : (o.y + o.h) * TILE - 2, 6 + 2 * o.w, ['#fff3d6', '#d8c4a0'], 22, 30, 0.5);
    paint();
  }
  /** 就放在这儿。手里没有的，这时候才掏钱。 */
  function put() {
    const s = G.state, h = held, i = h.i;
    if (h.why) { say(h.why); if (i != null) { letGo(); pick = i; bar(); mark(); } return; }
    if (i != null) { D.move(s, i, h.x, h.y, h.r, h.room); done(i); return; }
    if (!D.left(s, h.id) && !D.buy(s, h.id)) { say(D.hold(s, h.id) || `还差 ${F[h.id].price - s.coins} 金币`); return; }
    D.put(s, h.id, h.x, h.y, h.r, h.room);
    done(G.FIXTURES[h.id] ? h.id : s.home.put.length - 1);
  }
  /** 收起来；只能挪的那几样，说一声为什么。 */
  function take(i) {
    if (D.take(G.state, i)) { done(null); return; }
    say(def(idOf(i)).keep);
    letGo(); choose(i);
  }
  function choose(i) {
    const id = idOf(i), on = id && pinned(id) ? D.sees(G.state, i) : G.Home.map.frame.v;
    if (on !== G.Home.map.frame.v) G.Home.face(on);              // 挂在别的墙上的，转过去指给看
    pick = i; tryOn(null); bar(); mark();
    if (i != null) sound('tap');
  }

  /** 墙纸、地板：有的点了就换；没买的先试给看。给 null 就换回原来的样子。 */
  function tryOn(on, id) {
    const s = G.state;
    trial = null;
    if (on) {
      letGo(); pick = null;
      if (id && (id === s.home[SLOT[on]] || !D.owns(s, id))) { if (id !== s.home[SLOT[on]] || s.daily.decor.bought[id]) trial = { on, id, worn: id === s.home[SLOT[on]] }; } else D.paint(s, on, id);
    }
    G.Render.trying = trial ? { [trial.on]: trial.id } : null;
    if (on) paint();
  }
  /** 退掉今天买的。 */
  function refund() {
    const s = G.state;
    if (trial) { const { on, id } = trial; D.paint(s, on, ''); D.refund(s, id); tryOn(null); paint(); return; }
    const id = held ? held.id : idOf(pick);
    if (!held) D.take(s, pick);
    D.refund(s, id);
    done(null);
  }

  function click(e) {
    if (performance.now() - dragged < 350) return;
    const c = e.target.closest('.deco-cell'), b = e.target.closest('[data-a]');
    if (c) {
      sound('tap');
      if (SLOT[tab]) tryOn(tab, c.dataset.id); else if (held && held.id === c.dataset.id) { letGo(); bar(); mark(); } else { letGo(); grab(c.dataset.id); }
      return;
    }
    if (!b || b.disabled) return;
    const a = b.dataset.a, s = G.state;
    if (a !== 'spin' && a !== 'turn' && a !== 'view') sound('tap');
    if (a === 'done') close();
    else if (a === 'grow') { close(); G.Panels.open('build', { id: 'cottage' }); }
    else if (a === 'more') { root.classList.toggle('more'); }
    else if (a === 'room') look(b.dataset.id);
    else if (a === 'view') { if (!e.detail) swing(+b.dataset.d); }      // 圆钮一按下去就转，见 down；这儿管键盘按的
    else if (a === 'tab') { letGo(); tryOn(null); tab = b.dataset.id; el.list.scrollLeft = el.list.scrollTop = 0; paint(); }
    else if (a === 'find') { root.classList.remove('more'); letGo(); tab = F[b.dataset.id].tab; paint(); seek(b.dataset.id); }
    else if (a === 'put') put();
    else if (a === 'paint') { if (D.buy(s, trial.id)) { D.paint(s, trial.on, trial.id); tryOn(null); G.Home.refresh(); paint(); } }
    else if (a === 'drop') { letGo(); tryOn(null); bar(); mark(); }
    else if (a === 'turn' || (a === 'spin' && !e.detail)) turn();      // 圆钮一按下去就转了，见 down；这儿管键盘按的
    else if (a === 'take') take(pick);
    else if (a === 'refund') refund();
  }
  /** 在册子里翻到这一件：翻过去，亮一下。 */
  function seek(id) {
    const c = el.list.querySelector(`[data-id="${id}"]`);
    if (!c) return;
    c.scrollIntoView({ block: 'nearest', inline: 'center' });
    c.classList.add('here');
  }

  // ---------- 手指 ----------

  const world = (e, raise) => G.Render.toWorld(e.clientX, e.clientY - (raise || 0));
  /** 一样东西的正中在哪一行（世界里的像素）。 */
  const middle = (o) => (o.box ? (o.box[0] + o.box[1]) / 2 : (o.y + o.h / 2) * TILE);
  /** 眼下正对着人的一道道隔墙：{ key 叫什么（见 Decor.slab）, at 存档里占的地方, x, y, w 眼下在哪儿（格） }。 */
  const facingYou = () => G.state.home.put.filter((q) => q.no).map((q) => { const key = 'd' + q.no, at = D.slab(G.state, key); return Object.assign({ key, at }, G.Home.map.frame.rect(at)); }).filter((q) => q.w > 1);
  /** (x, y) 指着哪道隔墙：离它比离后墙近才算；没有是 undefined。 */
  function partAt(x, y) {
    const off = (x0, x1, y0, y1) => Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(y0 - y, y - y1, 0)), back = nearest(x, y, true), top = back.y * TILE;
    let best, far = off(back.x * TILE, (back.x + back.w) * TILE, top - 110, top);
    for (const q of facingYou()) { const foot = (q.y + 1) * TILE, d = off(q.x * TILE, (q.x + q.w) * TILE, foot - G.Home.PART, foot); if (d < far || (d === far && best && q.y > best.y)) { far = d; best = q; } }
    return best;
  }
  /** 手里这件的正中挪到 (x, y)（世界里的像素），对准格子：地上半格一挪（隔墙一格），墙上横着半格、高低四分之一格。手指在哪一间，就贴着哪一间的墙；指着隔墙，就挂在隔墙上。 */
  function aim(x, y) {
    const f = def(held.id), m = G.Home.map, { frame } = m, up = pinned(held.id), step = f.part ? 1 : 2, half = (v) => Math.round(v * step) / step;
    const p = up && f.on === 'wall' && f.h === 1 && !f.out && partAt(x, y);
    if (p) {
      const to = frame.unmount({ x: G.clamp(half(x / TILE - f.w / 2), p.x, Math.max(p.x, p.x + p.w - f.w)), w: f.w }, p.at);
      if (to.x === held.x && to.r === held.r && held.room === p.key) return;
      Object.assign(held, to, { room: p.key });
      check(); bar();
      return;
    }
    const q = nearest(x, y, up);
    const [w, h] = up ? [f.w, f.h] : D.dims(held.id, G.Spin.r(held.id, held.r, frame.v)), tx = G.clamp(half(x / TILE - w / 2), q.x, q.x + q.w - w);
    const high = () => G.clamp(1 - Math.round((q.y * TILE - 37 - y) / G.Home.ROW * 4) / 4, 2 - m.rows, 1);      // 挂多高
    const to = up ? frame.unhang({ x: tx, y: f.on === 'beam' || f.h > 1 ? 0 : high(), w, h, base: q.y }) : frame.unrect({ x: tx, y: G.clamp(half(y / TILE - h / 2), q.y, q.y + q.h - h), w, h });
    if (to.x === held.x && to.y === held.y && to.room === held.room && (!up || to.r === held.r)) return;
    Object.assign(held, { x: to.x, y: to.y, room: to.room }, up ? { r: to.r } : null);
    check(); bar();
  }
  /** 屋子摆着的那一块（屏幕上）：[左, 上, 右, 下]。 */
  const field = () => { const r = root.getBoundingClientRect(); return [r.left + pad.l, r.top + pad.t, r.right - pad.r, r.bottom - pad.b]; };
  /** 凑近了看的时候，手里这件比在画面外头：挪过去看。 */
  function reveal() {
    const o = ghost(), v = G.Render.pad, at = G.Render.toWorld(0, 0), k = G.Render.scale, [l, t, r, b] = field();
    if (v.k <= 1 || !o) return;
    const x = ((o.x + o.w / 2) * TILE - at.x) * k, y = (middle(o) - at.y) * k;
    if (x < l || x > r || y < t || y > b) G.Render.look((l + r) / 2 - x, (t + b) / 2 - y);
  }
  /** 转向的圆钮跟着影子：在它左上方，右手拖着的时候挡不着；左边没地方就换到右边。 */
  function dial() {
    const on = !!held && !held.drop && D.turns(held.id) > 1, q = el.dial;
    if (q.hidden === on) q.hidden = !on;
    if (!on) return;
    const o = ghost(), { cam, scale } = G.Render, box = root.getBoundingClientRect(), [l, t, r, b] = field(), x0 = (o.x * TILE - cam.x) * scale, left = x0 - DIAL - GAP;
    const x = left >= l - box.left ? left : Math.min(x0 + o.w * TILE * scale + GAP, r - box.left - DIAL), y = G.clamp((middle(o) - cam.y) * scale - DIAL, t - box.top, b - box.top - DIAL);
    q.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  /** 手指点着的是哪一件：画着东西的地方优先，挨着前头的优先；毯子最后才算，叠着的先拿上头那块。没有返回 null。 */
  function hit(x, y) {
    const env = { state: G.state, time: 0, who: '' };
    let best = null, top = 0;
    for (const o of G.Home.map.objects) {
      if (o.kind === 'door' || o.live) continue;
      const q = G.Room.sprite(o, env), px = Math.floor(x - q.x), py = Math.floor(y - q.y);
      if (px < -2 || py < -2 || px > q.c.width + 2 || py > q.c.height + 2) continue;
      const solid = q.c.getContext('2d').getImageData(px - 1, py - 1, 3, 3).data.some((v, i) => i % 4 === 3 && v > 40);
      const rank = (o.on === 'rug' ? 1 : G.Map.foot(o) * TILE) + (solid ? 10000 : 0) - (o.on === 'rug' ? 9999 : 0);
      if (rank >= top) { top = rank; best = o; }
    }
    return best;
  }
  /** 按够了时候：那一格跳一下，这就往哪边拖都行了。 */
  function ripen() {
    finger.ripe = true;
    const c = el.list.querySelector(`[data-id="${finger.cell}"]`);
    if (!c) return;
    c.classList.remove('here');
    void c.offsetWidth;                                          // 叫它从头跳
    c.classList.add('here');
  }
  /** 按着册子里一格的手指，是往屋里拖，不是在翻册子。斜着也算：册子那头的东西拖到屋子当中，走得很平。 */
  function pulls(f, x, y) {
    const dx = x - f.x, dy = y - f.y, tall = upright(), [out, along] = tall ? [-dx, Math.abs(dy)] : [-dy, Math.abs(dx)];
    const long = tall ? el.list.scrollHeight > el.list.clientHeight + 2 : el.list.scrollWidth > el.list.clientWidth + 2;      // 一眼看得完的册子没什么好翻，往哪边拖都是拿
    return !long || performance.now() - f.at > HOLD ? Math.hypot(dx, dy) > SLOP : out > SLOP && out > along * 0.36;
  }
  function down(e) {
    if (e.pointerType === 'mouse' && e.button) return;
    if (e.target.closest('.deco-dial')) { turn(); return; }      // 一只手拖着，另一只手也按得着：第二根手指没有 click
    const view = e.target.closest('[data-a=view]');
    if (view) { swing(+view.dataset.d); return; }                // 转视角的也一样：一只手拖着家具，另一只手转屋子
    const go = finger && finger.moved && held && e.target.closest('[data-a=room]');
    if (go) { sound('tap'); look(go.dataset.id); return; }       // 拖着东西换一间：另一只手点一下那间
    const c = e.target.closest('.deco-cell');
    if (!c && e.target.closest('.deco-ui')) return;
    if (finger) {                                                // 又来一根手指：手里没拖着东西就是捏合
      if (pinch || c || finger.cell || (finger.moved && held)) return;
      pinch = { at: { [finger.id]: { x: finger.nx, y: finger.ny }, [e.pointerId]: { x: e.clientX, y: e.clientY } }, d: Math.max(30, Math.hypot(e.clientX - finger.nx, e.clientY - finger.ny)), k: G.Render.pad.k };
      still();
      return;
    }
    if (pinch) return;
    const f = finger = { id: e.pointerId, x: e.clientX, y: e.clientY, nx: e.clientX, ny: e.clientY, at: performance.now(), touch: e.pointerType !== 'mouse', moved: false, ox: 0, oy: 0, raise: 0, cell: '', obj: null };
    if (c) { f.cell = c.dataset.id || '-'; return; }             // 先等等看：往屋里拖，还是在翻册子
    root.classList.remove('more');
    root.setPointerCapture(e.pointerId);
    const w = world(e);
    if (held) aim(w.x, w.y);
    else { f.obj = hit(w.x, w.y); if (f.obj) { f.ox = w.x - (f.obj.x + f.obj.w / 2) * TILE; f.oy = w.y - middle(f.obj); } }
  }
  /** 手指不管了；正滑着转屋子的，停在近的那一面。 */
  function still() { if (finger && finger.wheel) finger.wheel.end(true); finger = null; }
  /** 两根手指捏开、捏拢：凑近、退远；一起挪就是拖着看。 */
  function spread(e) {
    const q = pinch.at[e.pointerId];
    if (!q) return;
    const dx = e.clientX - q.x, dy = e.clientY - q.y;
    q.x = e.clientX; q.y = e.clientY;
    const [a, b] = Object.values(pinch.at);
    G.Render.look(dx / 2, dy / 2);
    G.Render.near(pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
  }
  function move(e) {
    if (pinch) { spread(e); return; }
    const f = finger;
    if (!f || e.pointerId !== f.id) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y, mx = e.clientX - f.nx, my = e.clientY - f.ny;
    f.nx = e.clientX; f.ny = e.clientY;
    if (f.cell) {
      if (Math.hypot(dx, dy) < PULL || !pulls(f, e.clientX, e.clientY)) return;
      const id = f.cell, q = def(id);
      letGo();
      if (!q || !q.w || !grab(id)) { finger = null; dragged = performance.now(); return; }
      f.cell = ''; f.moved = f.fresh = true; f.raise = f.touch ? RAISE : 0;
      root.setPointerCapture(f.id);
    }
    if (!f.moved) {
      if (Math.hypot(dx, dy) < SLOP) return;
      f.moved = true;
      if (f.obj && !held) lift(f.obj);
      else if (!held && !roams() && Math.abs(dx) > Math.abs(dy)) f.wheel = G.Input.wheel(e.clientX);
      else if (!held) G.Render.look(dx - mx, dy - my);
    }
    if (f.wheel) { f.wheel.to(e.clientX); return; }              // 按着空地横着滑：屋子跟着转
    if (!held) { G.Render.look(mx, my); return; }                // 竖着滑、自己挪开了看的：拖着看
    const book = el.book.getBoundingClientRect(), drop = (held.i != null || f.fresh) && e.clientX >= book.left && e.clientY >= book.top;
    track();
    if (drop !== !!held.drop) { held.drop = drop; root.classList.toggle('drop', drop && held.i != null && !def(held.id).keep); bar(); }
  }
  /** 手里的跟到手指底下。 */
  function track() {
    const f = finger, w = G.Render.toWorld(f.nx, f.ny - f.raise);
    aim(w.x - f.ox, w.y - f.oy);
  }
  /** 拿着东西拖到边上：镜头往那边走，整间屋都看得见的时候不动。 */
  function glide(dt) {
    const f = finger, [l, t, r, b] = field(), go = (v, a, z) => (v < a + EDGE ? 1 : v > z - EDGE ? -1 : 0) * GLIDE * dt, dx = go(f.nx, l, r), dy = go(f.ny, t, b);
    if ((!dx && !dy) || G.Render.pad.k <= 1) return;
    G.Render.look(dx, dy);
    track();
  }
  function up(e) {
    if (pinch) { if (pinch.at[e.pointerId]) { pinch = null; dragged = performance.now(); } return; }
    const f = finger;
    if (!f || e.pointerId !== f.id) return;
    finger = null;
    root.classList.remove('drop');
    if (f.moved) dragged = performance.now();
    if (f.wheel) { f.wheel.end(); return; }
    if (f.cell) return;                                          // 点了一下册子，归 click 管
    if (held) {
      if (!held.drop) put(); else if (held.i != null) take(held.i); else { letGo(); bar(); mark(); }      // 拖回册子上松手：收起来
    } else if (f.moved) return;
    else if (f.obj) choose(f.obj.kind === 'furn' ? f.obj.i : f.obj.kind);
    else {
      const w = world(e), o = G.Home.pick(w.x, w.y);
      if (o && o.act === 'door' && pick == null && !trial) G.UI.toast('门开在这儿，挪不了');
      tryOn(null); choose(null);
    }
  }

  // ---------- 画在屋里的 ----------

  /** 地上淡淡的格子，挂东西的时候墙上也有；手里拿着东西时，摆不下的地方标红，东西跟着手指走。 */
  function draw(g, cam, time, above) {
    if (!root || (G.Home.sway && !held)) return;                // 正转着：只画手里拿的
    const m = G.Home.map, X = (x) => x * TILE - cam.x, Y = (y) => y * TILE - cam.y;
    if (!above) {
      const up = !!held && pinned(held.id);
      for (const q of m.rooms) {
        const y0 = up ? (q.y - 2) * TILE - BAND + (2 - m.rows) * 32 - cam.y : Y(q.y), h = up ? m.rows * 32 : q.h * TILE, dx = X(q.x), w = q.w * TILE;
        if (up && q.out) continue;
        g.fillStyle = up ? 'rgba(120,72,40,0.16)' : 'rgba(255,248,232,0.16)';
        for (let x = 0; x <= q.w; x++) g.fillRect(dx + x * TILE, y0, 1, h);
        for (let y = 0; y <= h; y += TILE) g.fillRect(dx, y0 + y, w, 1);
        if (!held) continue;
        for (let y = 8; y < h; y += TILE) for (let x = 8; x < w; x += TILE) g.fillRect(dx + x, y0 + y, 1, 1);      // 半格的地方点一点
      }
      if (!held || !free) return;
      g.fillStyle = 'rgba(206,58,40,0.34)';
      if (def(held.id).on === 'beam') return;
      const W = m.w * 2;
      for (const q of m.rooms) {
        const a = up ? free[q.y] : free, y0 = up ? (2 - m.rows) * 4 : q.y * 2, y1 = up ? ROWS : (q.y + q.h) * 2, oy = up ? (q.y - 2) * TILE - BAND - cam.y : -cam.y;
        if (!a) continue;
        for (let y = y0; y < y1; y++) for (let x = q.x * 2; x < (q.x + q.w) * 2; x++) if (!a[y * W + x]) g.fillRect(x * 8 - cam.x, oy + y * 8, 8, 8);
      }
      return;
    }
    if (held && pinned(held.id)) for (const p of facingYou()) {      // 隔墙上：挂得下的描一圈，挂不下的标红
      const a = free && free[p.key], y0 = Y(p.y + 1) - G.Home.PART + 9;
      if (!a) continue;
      g.fillStyle = 'rgba(206,58,40,0.34)';
      a.forEach((v, k) => { if (!v) g.fillRect(X(p.x) + k * 8, y0, 8, G.Home.PART - 18); });
      corners(g, X(p.x), y0 - 2, p.w * TILE, G.Home.PART - 14, '#fff3d6');
    }
    if (held) {
      const o = ghost();
      if (!o) return;
      const q = G.Room.sprite(o, { state: G.state, time, who: '' }), wall = !!o.box, ty = wall ? q.y - cam.y - 1 : Y(o.y), th = wall ? q.c.height + 2 : o.h * TILE;
      g.fillStyle = held.why ? 'rgba(222,70,48,0.62)' : 'rgba(132,204,96,0.6)';
      g.fillRect(X(o.x), ty, o.w * TILE, th);
      g.globalAlpha = held.why ? 0.6 : 0.92;
      g.drawImage(q.c, q.x - cam.x, q.y - cam.y - (wall || o.on === 'rug' ? 0 : 1 + G.HomeView.hop(held.hop)));
      for (const k of along()) {                                    // 隔墙挪到哪儿，挂着的跟到哪儿
        const t = D.dims(held.id, held.r), it = G.Home.onto(Object.assign({}, k, k.at, { w: def(k.id || k.kind).w, h: 1 }), { x: held.x, y: held.y, w: t[0], h: t[1], r: held.r || 0 });
        if (it) { const p = G.Room.sprite(it, { state: G.state, time, who: '' }); g.drawImage(p.c, p.x - cam.x, p.y - cam.y); }
      }
      g.globalAlpha = 1;
      corners(g, X(o.x) - 1, ty - 1, o.w * TILE + 2, th + 2, held.why ? '#ffb0a0' : '#eaffd0');
    } else if (pick != null) {
      const o = find(pick);
      if (!o) return;
      const q = G.Room.sprite(o, { state: G.state, time, who: '' }), out = Math.floor(time * 2.5) % 2;
      corners(g, q.x - cam.x - 1 - out, q.y - cam.y - 1 - out, q.c.width + 2 + 2 * out, q.c.height + 2 + 2 * out, '#ffe27a');
    }
  }
  /** 四个角各画一个小折角。 */
  function corners(g, x, y, w, h, col) {
    for (const [fill, d] of [['#3a2434', 1], [col, 0]]) {
      g.fillStyle = fill;
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
        g.fillRect(sx > 0 ? cx - d : cx - 5 - d, (sy > 0 ? cy : cy - 2) - d, 5 + 2 * d, 2 + 2 * d);
        g.fillRect((sx > 0 ? cx : cx - 2) - d, sy > 0 ? cy - d : cy - 5 - d, 2 + 2 * d, 5 + 2 * d);
      }
    }
  }

  // ---------- 来串门的，说在头顶上 ----------

  let words = null;                    // 正挂着的一句：{ node, left 还挂多久, who 谁说的，见 places/furnfolk.js }
  let hello = null;                    // 进门头一句，等睁开眼再说：{ text, wait }
  function speak(name, text, who) {
    hush();
    words = { node: G.UI.node(`<div class="home-say"><b>${esc(name)}</b>${G.UI.phrases(text)}</div>`), left: 1.6 + 0.13 * text.length, who };
    hud.appendChild(words.node);
    place();
  }
  function hush() { if (words) { words.node.remove(); words = null; } }
  function place() {
    const { on, actor } = words.who, { scale } = G.Render, box = words.node.parentElement.getBoundingClientRect(), half = words.node.offsetWidth / 2 + 8;
    const { x, y } = G.HomeView.spot(on ? (on.x + on.w / 2) * TILE : actor.x, on ? (on.y + on.h) * TILE - 6 : actor.y);
    words.node.style.transform = `translate(${Math.round(G.clamp(x * scale, half, box.width - half))}px, ${Math.round((y - 24) * scale)}px) translate(-50%, -100%)`;
  }

  // ---------- 碰一下冒点什么 ----------

  const WATER = ['#9fe0ee', '#dff6f2'], SPARK = ['#ffd65a', '#ff9a3c'], SMOKE = ['#d8cfc8', '#b0a4a4'], LEAF = ['#8fc46a', '#5f9a45'], FLOUR = ['#fff8e8', '#e8dcc0'], SHINE = ['#ffe27a', '#fff6c8'];
  // [颜色, 几点, 多快, 往下坠多少（负的往上飘）]。点着的冒火星，熄了都冒一缕烟
  const PUFF = {
    brazier: [SPARK, 10, 34, 20], stovelet: [SPARK, 8, 30, 20], lantern: [SHINE, 8, 24, 10], runlamp: [SHINE, 8, 24, 10], ship_model: [SHINE, 5, 18, 10], censer: [SMOKE, 6, 12, -24],
    tank: [WATER, 8, 30, 70], pond: [WATER, 14, 38, 70], orchid: [WATER, 6, 16, 70], bamboo_pot: [LEAF, 5, 20, 24], bonsai: [LEAF, 5, 20, 50], ricejar: [FLOUR, 8, 22, 50], vat: [['#8a4a2c', '#c07a3c'], 5, 16, 50],
    mill: [FLOUR, 8, 24, 40], teatable: [SMOKE, 5, 10, -24], snowman: [FLOUR, 8, 24, 40], firefly_jar: [['#e8f58a', '#b8e05a'], 9, 22, -16], globe: [SHINE, 12, 40, 0], loom: [['#6fa8c0', '#d4eef6'], 4, 16, 30],
    puppet: [SHINE, 8, 24, 10], string_lights: [SHINE, 14, 34, 10], pails: [WATER, 10, 30, 70], desk: [['#3a3648', '#5b5866'], 4, 18, 60], henhouse: [['#fff6e6', '#e0a868'], 9, 26, 16], arbor: [LEAF, 6, 18, 24], treasure: [SHINE, 4, 16, 10],
  };
  const TUNE = { guqin: ['♪', '♫', '♪'], cage: ['♪', '♪'] };      // 飘出来的音符，一个接一个
  // 碰一下响什么。没写的：能点灯的看点着还是熄了，挂墙上的沙沙一声，别的轻轻一磕
  const NOISE = {
    guqin: 'zither', cage: 'bird', chess: 'piece', loom: 'loom', mill: 'mill', globe: 'stars', firefly_jar: 'stars', tank: 'splash', pond: 'splash', orchid: 'drip', teatable: 'pour', bonsai: 'clink',
    stool: 'creak', bench: 'creak', rocker: 'creak', swing: 'creak', daybed: 'creak', couch: 'sheet', ricejar: 'thud', vat: 'bubble', snowman: 'pop',
    pails: 'pour', clothesline: 'sheet', pinwheel: 'whoosh', stone_table: 'thud', henhouse: 'flutter', hammock: 'creak', arbor: 'creak', kang: 'sheet', eight_table: 'creak', desk: 'order', rodrack: 'reel', treasure: 'clink',
  };
  U.FEEL = { PUFF, TUNE, NOISE };      // 晚到的家具，动静自己添进来
  const notes = [];                    // 还没飘的：{ x, y, text, wait }
  function react(e) {
    const p = e.lit === false ? [SMOKE, 6, 10, -24] : PUFF[e.id];
    if (p) G.Render.burst(e.x, e.y + 6, p[1], p[0], p[2], p[3], 0.9);
    sound(NOISE[e.id] || (e.lit != null ? (e.lit ? 'lit' : 'snuff') : F[e.id].on === 'wall' ? 'paper' : 'piece'), e.id === 'tank' || e.id === 'pond' ? 0.5 : 1, e.n);
    if (e.got) G.Render.float(e.x, e.y - 4, `${G.ITEMS[e.got.item].name} +${e.got.n}`, { size: 10, color: '#ffe9a0', dur: 1.4 });
    (TUNE[e.id] || []).forEach((text, i) => notes.push({ x: e.x - 8 + 9 * i, y: e.y - 2 - 3 * (i % 2), text, wait: 0.32 * i }));
  }

  /** 院子里那两样：井里溅水，树上掉叶子，摘着了柿子冒个数。 */
  function touched(e) {
    const wet = e.kind === 'well', snow = G.Year.look(G.state) === 'snow';
    G.Render.burst(e.x, wet ? e.y + 2 : e.y, wet ? 14 : 12, wet ? WATER : snow ? FLOUR : G.Year.look(G.state) === 'autumn' ? ['#f0a04a', '#d2703a'] : LEAF, wet ? 34 : 26, wet ? 70 : 40, 0.9);
    sound(wet ? 'splash' : e.n ? 'pluck' : 'flutter');
    if (e.n) G.Render.float(e.x, e.y, `柿子 +${e.n}`, { size: 10, color: '#ffd28a', dur: 1.4 });
  }

  // ---------- 挂上去 ----------

  U.init = (h) => {
    hud = h;
    enter = G.UI.node(`<button class="deco-in" hidden>${ico('fu_rocker', 'l')}<span>布置</span><em hidden></em></button>`);
    enter.addEventListener('click', () => { sound('tap'); U.open(); });
    hud.appendChild(enter);
    around = G.UI.node(pair('view-turn'));
    around.hidden = true;
    around.addEventListener('click', (e) => { const b = e.target.closest('[data-a=view]'); if (b) swing(+b.dataset.d); });
    hud.appendChild(around);
    G.Render.rooms.push(draw);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(hud);
    window.addEventListener('keydown', (e) => {
      const d = { ',': -1, '<': -1, '.': 1, '>': 1 }[e.key];
      if (d && !e.repeat && !around.classList.contains('off') && G.Home.inside && !G.Panels.isOpen() && !G.Talk.on()) { swing(d); return; }
      if (!root || G.Panels.isOpen()) return;
      if (e.key === 'Escape') { if (held || trial) { letGo(); tryOn(null); bar(); mark(); } else close(); }
      if ((e.key === 'r' || e.key === 'R') && !e.repeat && !e.metaKey && !e.ctrlKey) turn();
    });
    const on = (evt, fn) => G.bus.on(evt, fn), named = (id) => (F[id] ? F[id].name : '新家具');
    on('decor:open', U.open);
    on('decor:got', (e) => { G.UI.toast(`${named(e.id)}放进家具册了`, 'good'); if (root) paint(); });
    on('decor:set', (e) => { G.UI.toast(`凑齐了「${e.name}」，温馨度多 ${e.cosy} 点`, 'good'); sound('chime'); });
    on('decor:tier', (e) => { G.UI.toast(`温馨度到 ${e.need} 了：${e.text}`, 'good'); sound('skill'); });
    on('decor:call', (e) => {
      G.UI.toast(`${e.name}来串门，带了${e.item === 'wood' ? '木头' : G.ITEMS[e.item].name} ×${e.n}`, 'good');
      hello = { text: e.text, wait: 2.4 };
    });
    on('decor:use', react);
    on('home:touch', touched);
    on('home:room', (e) => { G.UI.toast(e.text, 'good'); sound('chime'); });
    on('decor:buy', () => sound('buy'));
    on('decor:refund', () => sound('coin'));
    const settle = (e) => sound({ wall: 'hang', beam: 'hang', rug: 'sheet' }[def(e.id).on] || 'place');
    on('decor:put', settle);
    on('decor:move', settle);
    on('decor:turn', () => sound('turn'));
    on('decor:take', () => sound('stow'));
    on('decor:paint', () => sound('sheet'));
    on('home:say', (e) => { hello = null; speak(e.name, e.text, e.who); sound('hello'); });
    on('home:leave', hush);
    on('home:turning', leaving);
    on('home:spin', swung);
    on('decor:down', (e) => G.UI.toast(`${e.why === 'part' ? '隔墙收起来了' : '墙上开了月洞门'}，挂着的 ${e.n} 件收回手里了`, 'good'));
  };

  let tick = 0;
  U.update = (dt) => {
    const s = G.state, inside = G.Home.inside;
    if (root) {
      if (!inside || G.Home.asleep) close(true);
      else {
        if (!G.Panels.isOpen() && !G.Scenes.on()) G.Sim.paused = true;      // 布置的时候屋里停着，面板开过又关了也一样
        if (!finger && s.coins !== coins) paint();
        if (finger && finger.cell && !finger.ripe && performance.now() - finger.at > HOLD) ripen();
        if (finger && finger.moved && held && !held.drop) glide(dt);
        dial();
        where();
      }
    }
    for (let i = notes.length - 1; i >= 0; i--) if ((notes[i].wait -= dt) <= 0) { const n = notes.splice(i, 1)[0]; if (inside) G.Render.float(n.x, n.y, n.text, { size: 9, color: '#ffe9a0', dur: 1.3 }); }
    if (hello && (hello.wait -= dt) <= 0) { const g = G.Home.guest; if (g) speak(g.name, hello.text, g); hello = null; }
    if (words) { if (!G.HomeFolk.list.includes(words.who) || root || (words.left -= dt) <= 0) hush(); else place(); }
    if ((tick -= dt) > 0 || !s) return;
    tick = 0.2;
    const busy = !inside || G.Home.asleep || G.Home.waking > 0 || !!G.Sim.resting || !D.ready(s);      // 睡着、歇着的时候不提
    enter.hidden = around.hidden = busy || !!root;
    around.classList.toggle('off', busy);
    if (enter.hidden) return;
    facing();
    if (!s.flags.slid) { s.flags.slid = true; G.UI.toast(`整间屋能转着看：${G.Input.slides() ? '手指在屋里横着滑，按「布置」上头那两个圆钮也行' : '按「布置」上头那两个圆钮'}`, 'good', true); }
    const n = mine(s), dot = enter.querySelector('em');
    dot.hidden = !n;
    dot.textContent = n;
  };

  // ---------- 书架：看过的都能再翻一遍 ----------

  /** 书架上的：[{ name, icon, text, ids 哪几幕 }]，最后一样是他的信。 */
  function books(s) {
    const out = [{ name: '开场', icon: 'lantern', text: '他出门那天早上', ids: ['prologue'] }];
    for (const a of G.Side.list(s)) if (a.seen.length) out.push({ name: a.name, icon: a.icon, text: a.done ? '讲完了' : '还没讲完', ids: a.seen });
    if (s.tale.home) out.push({ name: '他回来那晚', icon: 'heart', text: '船靠岸，汤还热着', ids: ['meet', 'walk', 'feast'] });
    return out;
  }
  G.Panels.define('stories', {
    title: '书架', sub: '看过的，都能再翻一遍',
    render: () => {
      const s = G.state, row = (icon, name, text, a, i, say) => `<div class="row"><div class="pic">${ico(icon, 'l')}</div><div><div class="name">${esc(name)}</div><div class="desc">${esc(text)}</div></div><div class="acts"><button class="act alt" data-a="${a}" data-i="${i}">${say}</button></div></div>`;
      return books(s).map((b, i) => row(b.icon, b.name, b.text, 'again', i, '再看一遍')).join('') + (s.tale.read ? row('scroll', '他寄来的信', `收着 ${s.tale.read} 封`, 'mail', 0, '翻一翻') : '');
    },
    on: (a, d) => {
      if (a === 'mail') { G.Panels.open('letter', { i: 0 }); return; }
      const b = books(G.state)[+d.i];
      G.Panels.close();
      G.Scenes.again(b.ids);
    },
  });
})(globalThis.G = globalThis.G || {});
