// 相册那块面板、挑一张相片的面板；走到照得成的地方提一句、领着她去照；画像先生头一回来过，当场照一张。
// 满屏的那一页（留影、看大图）在 ui/albumpage.js。开了局才下载，一装进来就自己挂上。别处用得着的：
// G.UI.album()               翻开相册
// G.UI.album(格子, more)     直接翻到那一格的大图，关上就回到原来那儿；还没照过的，翻开相册、翻到它那一页。more 是 { label, go }，可以不给：大图底下多一个按钮，点了先关上再 go()
// G.UI.pickPhoto(now, done)  从照好的里头挑一张。now 是眼下这张的格子（没有就给空串），挑中了叫一次 done(格子)；没挑就关上了，不叫
// G.UI.hungPhoto(q)          点了墙上的相框：q 是 s.home.put 里的那一件。看它挂着的那张，底下有「换一张挂上」；一张都没照过，就翻开相册
(function (G) {
  'use strict';

  const U = G.UI, P = G.Panels, A = G.Album, Art = G.AlbumArt, V = G.AlbumPage, S = G.Sim, R = G.Render, TILE = G.TILE, { esc, ico } = U;
  const pics = () => G.state.album.pics, total = A.IDS.length, page = (group) => A.IDS.filter((id) => G.ALBUM[id].group === group);

  // ---------- 相册 ----------
  const TABS = Object.assign({ cover: '封面' }, A.GROUPS);
  const lead = (id) => `<button class="act go" data-a="go" data-id="${id}">${id === 'red' && A.why(G.state, id) ? '换上，画一张' : '带我去'}</button>`;
  /** 一格：照过的点开看大图；空着的写怎么才照得成，照得成的领着去。 */
  function cell(id) {
    const s = G.state, p = pics()[id], d = G.ALBUM[id], how = p ? null : A.how(s, id);
    if (p) return `<button class="al-cell" data-a="see" data-id="${id}"><i class="al-pic" data-id="${id}"></i><b>${esc(d.name)}</b><small>${esc(V.when(id, p))}</small></button>`;
    return `<div class="al-cell off"><i class="al-pic" data-id="${id}"></i><b>${A.known(s, id) ? esc(d.name) : '？？'}</b><small>${U.phrases(how.say)}</small>${how.go ? lead(id) : ''}</div>`;
  }
  /** 六份礼排一排，送过的亮着。 */
  const gifts = (s) => `<div class="al-gifts">${A.GIFTS.map((q) => `<div class="${s.album.got[q.n] ? 'on' : ''}">${V.prize(q)}<b>${q.n} 张</b></div>`).join('')}</div>`;
  /** 眼下照得成、还没照过的几处：今天过的节最先，再是村里的，再是外头的。 */
  const RANK = { fest: 0, home: 1, out: 2 };
  const ready = (s) => A.IDS.filter((id) => !pics()[id] && A.how(s, id).go).sort((a, b) => RANK[G.ALBUM[a].group] - RANK[G.ALBUM[b].group]);
  function cover(s) {
    const n = A.count(s), next = A.next(s), last = A.IDS.filter((id) => pics()[id]).sort((a, b) => pics()[b].day - pics()[a].day || pics()[b].at - pics()[a].at)[0], lone = A.lone(s), can = ready(s).slice(0, 3);
    return `<div class="al-cover"><div>${last ? `<button class="al-cell big" data-a="see" data-id="${last}"><canvas class="al-pic" data-live="${last}" width="264" height="177"></canvas><b>${esc(G.ALBUM[last].name)}</b><small>${esc(V.when(last, pics()[last]))}</small></button>`
      : `<div class="al-cell big off"><i class="al-pic" data-id="door"></i><small>${A.open(s) ? '头一张还空着' : '还没碰上画像先生。过几天，他会路过小馆'}</small></div>`}</div>
      <div><p class="ap-n">照好了 <b>${n}</b> 张，一共 ${total} 格</p>${gifts(s)}<p class="note">${next ? `再照 ${next.n - n} 张，先生送你${esc(next.name)}` : '二十八格，都满了'}</p>
      ${lone.length ? `<div class="row al-way">${ico('albumpen', 'l')}<div><div class="name">有 ${lone.length} 张还空着半边</div><div class="desc">他回来了，添两笔就成</div></div><span class="acts"><button class="act" data-a="see" data-id="${lone[0]}">去补上他</button></span></div>` : ''}
      ${can.map((id) => `<div class="row al-way">${ico('album', 'l')}<div><div class="name">${esc(G.ALBUM[id].name)}</div><div class="desc">${U.phrases(A.how(s, id).say)}</div></div><span class="acts">${lead(id)}</span></div>`).join('')}</div></div>`;
  }
  /** 小张一帧画一张，画好的直接摆上：翻页不卡。封面上那张是活的，一秒画十来回。 */
  function fill() {
    let drew = false;
    const live = P.cur.body.querySelector('[data-live]'), now = performance.now() / 1000;
    if (live && !(now - live.at < 0.08)) { live.at = now; Art.photo(live.getContext('2d'), live.width, live.height, live.dataset.live, pics()[live.dataset.live], now, 0); }
    for (const c of P.cur.body.querySelectorAll('canvas[data-frame]:not([data-ok])')) { c.dataset.ok = 1; c.getContext('2d').drawImage(Art.card(45, 33, c.dataset.frame, 0), 0, 0); }
    for (const box of P.cur.body.querySelectorAll('i.al-pic:empty')) {
      const { id } = box.dataset, p = pics()[id];
      if (!Art.has(id, p)) { if (drew) continue; drew = true; }
      box.appendChild(p ? Art.thumb(id, p) : Art.draft(id));
    }
  }
  const tabs = (now) => `<div class="filters top-tabs">${Object.keys(TABS).map((k) => `<button data-a="tab" data-id="${k}" class="${k === now ? 'selected' : ''}">${TABS[k]}${k === 'cover' ? '' : ` <small>${page(k).filter((id) => pics()[id]).length}/${page(k).length}</small>`}</button>`).join('')}</div>`;
  P.define('album', {
    title: '相册',
    sub: () => `${A.count(G.state)}/${total} 张`,
    cls: 'album-sheet',
    render: (arg) => {
      const now = (P.cur.tab = P.cur.tab || (arg && arg.tab) || 'cover');
      return tabs(now) + (now === 'cover' ? cover(G.state) : `<div class="al-grid">${page(now).map(cell).join('')}</div>`);
    },
    tick: fill,
    on: (a, d) => {
      if (a === 'tab') { P.cur.tab = d.id; P.redraw(); P.cur.body.scrollTop = 0; G.Audio.play('paper', 0.7); }
      if (a === 'see') V.look(d.id);
      if (a === 'go') go(d.id);
    },
  });
  U.album = (id, more) => {
    if (id && V.look(id, more)) return;
    P.open('album', { tab: (G.ALBUM[id] || {}).group || 'cover' });
  };

  // ---------- 挑一张 ----------
  P.define('albumpick', {
    title: '挑一张',
    sub: () => `照好的有 ${A.count(G.state)} 张`,
    cls: 'album-sheet',
    render: (arg) => `<div class="al-grid">${A.IDS.filter((id) => pics()[id]).map((id) => `<button class="al-cell${id === arg.now ? ' on' : ''}" data-a="pick" data-id="${id}"><i class="al-pic" data-id="${id}"></i><b>${esc(G.ALBUM[id].name)}</b><small>${id === arg.now ? '现在挂的就是它' : esc(V.when(id, pics()[id]))}</small></button>`).join('')}</div>`,
    tick: fill,
    on: (a, d, arg) => { if (a !== 'pick') return; P.close(); arg.done(d.id); U.refresh(); },
  });
  U.pickPhoto = (now, done) => { if (A.count(G.state)) P.open('albumpick', { now, done }); else U.album(); };
  U.hungPhoto = (q) => {
    const id = A.hung(G.state, q);
    U.album(id, { label: '换一张挂上', go: () => U.pickPhoto(id, (to) => { A.hang(G.state, q, to); U.toast(`挂上了「${G.ALBUM[to].name}」`, 'good'); }) });
  };

  // ---------- 领着去照 ----------
  let wish = '', from = 0;             // 说好了要去照哪一格（在外头的那些）；画面第几秒起，一照得成就画
  const shoot = (id) => { wish = ''; from = 0; if (id === 'red') A.wed(G.state); U.photo(id); };
  const HOLD = 25;                     // 站在跟前等它一会儿：熊猫走回窝里、躺下，要好几秒
  /** 带她去照那一格，照到为止。 */
  function go(id) {
    const s = G.state, q = A.where(s, id), { town } = G.ALBUM[id];
    P.close();
    if (!q) return shoot(id);                                              // 过节的，当天在哪儿都行
    if (town) {
      wish = id;
      if (G.Town.at === town) { const t = way(s); if (t) S.navigate(t); U.refresh(); } else P.open('station', { id: town });
      return;
    }
    if (q.room) return G.Home.inside ? shoot(id) : S.walk(...door(), () => { G.Home.enter(); shoot(id); }, 0);
    if (G.Home.inside) G.Home.leave();
    S.walk(q.x, q.y, () => shoot(id), 6);
  }
  const door = () => { const { x, y } = G.map.spots.home; return [x * TILE + 8, y * TILE + 8]; };
  const NOON = 14;                     // 店里没人照应的，过了几点才劝她坐下等（同 places/outing.js）
  /** 在镇上：说好要照的那一格，眼下该往哪儿去、做什么；没说好、照过了、眼下没办法的是 null。 */
  function way(s) {
    if (!wish || G.Town.at !== G.ALBUM[wish].town || s.clock >= G.Town.LATE || G.Outing.run) return null;
    const id = wish, { name } = G.ALBUM[id], { x, y, r } = A.where(s, id), until = A.wait(s, id), p = G.player, far = G.dist(p.x, p.y, x, y) > r;
    if (from && !far && !until && A.why(s, id)) return { x, y, label: '它回窝了 · 等它躺下', go: () => U.toast('轻点儿，它正找地方躺') };
    if (!A.how(s, id).go || (until && !S.staffed(s) && s.clock < NOON)) return null;
    if (far) return { x, y, label: `去留影 · ${name}`, go: () => S.walk(x, y, until ? null : () => { from = R.time; }, Math.max(8, r - 20)) };
    return { x, y, label: until ? (id === 'grove_panda' ? '坐下等它睡着' : '坐下等天黑') : `留影 · ${name}`, go: () => { if (until) { G.Outing.linger(s, until + 0.02); from = R.time + 1.3; } else shoot(id); } };
  }
  G.Town.leads.push(way);
  for (const evt of ['town:back', 'home:wake']) G.bus.on(evt, () => { wish = ''; });

  // ---------- 走到跟前，提一句 ----------
  const SEE = 104;                     // 离多近看得见记号（像素）
  let marks = [], since = 0, near = '', told = {};      // 眼下摆在地上的记号；站在哪一格跟前；今天大按钮上提过哪几格
  /** 附近照得成、还没照过的，地上摆个记号：点得着，走上去动作键也认得。 */
  function survey(s) {
    const p = G.player, map = G.map, was = near;
    const ids = !A.open(s) || G.Tale.night || S.hosting() ? [] : A.IDS.filter((id) => { const d = G.ALBUM[id]; return d.group !== 'fest' && (d.town || '') === G.Town.at && !pics()[id] && A.how(s, id).go && !A.wait(s, id); });
    const now = ids.map((id) => { const q = A.where(s, id); return q.room || G.dist(p.x, p.y, q.x, q.y) > Math.max(SEE, q.r + 40) ? null : marks.find((m) => m.slot === id && m.on === map) || spot(id, q); }).filter(Boolean);
    for (const m of marks) if (!now.includes(m)) m.on.objects = m.on.objects.filter((o) => o !== m);      // 换了地图，也从原来那张上收走
    for (const m of now) if (!map.objects.includes(m)) map.objects.push(m);
    marks = now;
    near = A.near(s);
    if (was && was !== near) told[was] = s.day;
  }
  function spot(slot, q) {
    const t = G.Map.nearestWalkable(G.map, Math.floor(q.x / TILE), Math.floor(q.y / TILE), 3) || { x: Math.floor(q.x / TILE), y: Math.floor(q.y / TILE) };
    return { kind: 'album', act: 'album', mark: true, icon: 'albumpen', slot, on: G.map, x: t.x, y: t.y, w: 1, h: 1, tall: 34, flat: true, stands: [t] };
  }
  const rings = G.Px.memo();
  /** 地上一圈白灰点子，慢慢转：站这儿。 */
  G.Objects.more.album = (o, env) => {
    const f = Math.floor((env.time || 0) * 5) % 8;
    return rings(f, () => {
      const b = G.Px.brush(26, 14);
      for (let i = 0; i < 12; i++) { const a = (i + f / 4) / 12 * 6.283; b.r(Math.round(12 + Math.cos(a) * 11), Math.round(6 + Math.sin(a) * 6), 2, 1, i % 2 ? '#fff8e2' : '#ffd66e'); }
      return Object.assign(b.c, { flat: true });
    });
  };
  R.signs.push(() => {
    const s = G.state;
    if (R.time - since > 0.3 || R.time < since) { since = R.time; survey(s); }
    for (const m of marks) R.remind((m.x + 0.5) * TILE, m.y * TILE - 38, 'albumpen', true);
    if (from && R.time > from && !S.paused && !G.Talk.on()) { if (wish && !A.why(s, wish)) shoot(wish); else if (!wish || R.time > from + HOLD) from = 0; }      // 走到了、等到了就画；正说着话，等说完
  });
  S.extras.push({
    handy: (o) => (o.act === 'album' ? { label: '留影', late: 5 } : null),
    use: (o) => o.act === 'album' && (U.photo(o.slot), true),
  });

  // ---------- 大按钮 ----------
  const daily = (s, key) => told[key] !== s.day && !G.Hours.due(s), once = (key, fn) => () => { told[key] = G.state.day; fn(); };
  U.asks.soon.push((s) => { const id = near; return id && daily(s, id) ? { act: 'album-here', label: `在这儿画一张 · ${G.ALBUM[id].name}`, go: once(id, () => U.photo(id)) } : null; });
  // 过节一年才一回，排头一个。他回来以后，过节的事另有安排（ui/together.js）
  U.asks.later.unshift((s) => {
    const fest = 'fest_' + (G.Fest.today(s) || '');
    return !G.Zhou.home(s) && G.ALBUM[fest] && !pics()[fest] && !A.why(s, fest) && daily(s, fest) ? { act: 'album-fest', label: `${G.ALBUM[fest].name}了 · 画一张，给他留着`, go: once(fest, () => U.photo(fest)) } : null;
  });
  U.asks.later.push((s) => {
    const n = A.lone(s).length;
    return n && daily(s, 'lone') ? { act: 'album-lone', label: `相册里 ${n} 张空着半边 · 去补上他`, go: once('lone', () => V.look(A.lone(G.state)[0])) } : null;
  });

  // 先生头一回来过，册子也递到手里了：就在门口照头一张
  G.bus.on('side:step', (e) => { if (e.id === 'album1') setTimeout(() => { if (!P.isOpen() && !G.Scenes.on() && !G.Talk.on() && !A.why(G.state, 'door') && !pics().door) U.photo('door'); }, 700); });
})(globalThis.G = globalThis.G || {});
