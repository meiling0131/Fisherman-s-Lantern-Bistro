// 一起出门、一起过节的界面：大按钮上问一声、去哪儿的单子、走完了留影；过节换身衣裳、三样里挑一样、放那一小段；心里甜的记号和街坊的打趣，「阿舟」面板上那一页。
// 规则在 story/together.js，话在 ui/togetherlore.js，画在 art/together.js、art/togetherhands.js、view/together.js。开了局才下载。
(function (G) {
  'use strict';

  const T = G.Together, P = G.Panels, U = G.UI, R = G.Render, A = G.TogetherArt, W = T.words, { ico, esc } = U, { on } = G.bus;
  const say = (lines, done, got) => G.Days.show(lines, done, { pick: got || {} });
  const ofDay = (list) => list[G.state.day % list.length];

  // 等世界走起来了再做的：话说完了才留影，留完影才说心里甜
  const todo = [];
  const quiet = () => !G.Sim.paused && !P.isOpen() && !G.Talk.on() && !G.Scenes.on();

  /** 他到跟前来，两个人脸对脸：在村里走着的叫过来，清早还在屋里的就出来（白天在村里的他怎么记，见 places/zhou.js）。 */
  function call() {
    const p = G.player, t = G.Actor.tileOf(p), z = G.Tale.zhou || (G.Tale.zhou = { actor: G.Actor.create('resident', -99, -99), way: 'off', where: 'off', at: 0, stay: 2, hold: 0, cool: 0 }), a = z.actor;
    const at = G.dist(a.x, a.y, p.x, p.y) > 40 && [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [t.x + x, t.y + y]).find(([x, y]) => G.Map.walkable(G.map, x, y));
    if (at) G.Actor.place(a, ...at);
    G.Actor.face(a, p.x, p.y); G.Actor.face(p, a.x, a.y);
  }

  // ---------- 约他出门 ----------

  const list = (id) => P.open('together', { id: id || '' });
  function invite() {
    const first = T.first(G.state);
    call();
    if (first) say(W.first[first], () => list()); else list();
  }
  function leave(id) {
    T.lead = id;
    if (P.cur) P.cur.arg.gone = true;
    P.close();
    if (!G.Town.go(id)) T.lead = '';
    U.refresh();
  }
  /** 说好下午去的：到了时候，一点就走；车还没套好、去不了了，就再看一眼单子。 */
  const promised = (id) => (!G.Town.why(G.state, id) && G.TownArt.ready(id) ? leave(id) : list(id));

  /** 他的头像、他说的一句。 */
  const him = (text) => `<div class="story tg-says"><img class="face" src="${G.Sprites.char(G.Sprites.him(G.state)).down[0].toDataURL()}" alt="" draggable="false"><div><b>${G.Story.HIM}</b><p><span>${U.phrases(text)}</span></p></div></div>`;
  /** 停哪几处：走过的打个勾，夜里的画弯月亮，末一处留影。 */
  const spots = (q) => `<div class="tg-spots">${q.stops.map((v, i) => `<span class="${v.done ? 'done' : v.lack ? 'lack' : ''}">${ico(v.night ? 'moon' : i === q.stops.length - 1 && v.slot ? 'village_photo' : 'heart', 's')}${esc(v.name)}${v.done ? '<i>✓</i>' : ''}</span>`).join('')}</div>`;
  const TURN = ['头一趟', '第二趟', '常去了'];
  function card(s, q) {
    const { id } = q, ready = G.TownArt.ready(id), lack = q.stops.find((v) => v.lack && !v.done), half = !q.casual && q.stops.filter((v) => v.done).length;
    const go = (cls, text) => `<button class="act ${cls}" data-a="go" data-id="${id}" ${ready ? '' : 'disabled'}>${ready ? text : '还没套好，稍等'}</button>`;
    return `<div class="dest${q.why ? ' shut' : ''}"><img class="view" src="${G.TownUI.view(id)}" alt="" draggable="false">
      <div class="where"><b>${q.name}</b><span class="lv${q.n < 2 ? ' hot' : ' leaf'}">${TURN[q.n]}</span></div>
      <p>${q.last ? `上回一起去是第 ${q.last} 天${half ? `，走到第 ${half} 处` : ''}` : '还没一起去过'}</p>
      ${q.n < 2 || q.stops.length ? `<div class="sec">${q.n < 2 ? '这一趟去看' : '这回去看'}</div>${spots(q)}` : ''}
      ${q.why ? `<div class="note warn">${q.why}</div>` : `<div class="note">${q.when.text}</div>${lack ? `<div class="note">${esc(lack.name)}：${lack.lack}${q.casual ? '，先随便走走' : ''}</div>` : ''}`}
      ${q.why ? (s.buildings.road < G.TOWNS[id].road ? '<div class="btns"><button class="act alt" data-a="road">去看东山路</button></div>' : '')
        : `<div class="btns">${q.when.later ? `${go('alt', '现在就去')}<button class="act go" data-a="later" data-id="${id}">过了午市去</button>` : go('go', `${G.Town.by(id).go}去`)}</div>`}</div>`;
  }
  /** 先摆哪一处：去得了的里头，还没走完两趟的、最久没一起去的。 */
  const choice = (all) => all.slice().sort((a, b) => !!a.why - !!b.why || (a.n > 1) - (b.n > 1) || a.last - b.last)[0];
  const landed = () => G.Town.IDS.filter(G.TownArt.ready).length;
  P.define('together', {
    title: '去哪儿走走',
    sub: () => '约阿舟出门',
    cls: 'trip-sheet tg-sheet',
    render: (arg) => {
      const s = G.state, all = T.ways(s), q = all.find((v) => v.id === arg.id) || choice(all);
      arg.landed = landed();
      if (!q) return him('等东山路修通了，咱们再去。');
      return `${him(ofDay(W.open))}<div class="trips tr-big${all.length > 1 ? ' tr-many' : ''}">
        ${all.length > 1 ? `<div class="tr-stops">${all.map((v) => `<button class="tr-stop${v === q ? ' on' : ''}" data-a="stop" data-id="${v.id}"><img src="${G.TownUI.view(v.id)}" alt="" draggable="false"><b>${v.name}</b>${v.why ? '<i class="off">去不了</i>' : v.n ? `<i>${'✓'.repeat(v.n)}</i>` : ''}</button>`).join('')}</div>` : ''}${card(s, q)}</div>
        <div class="btns tg-stay"><button class="act alt" data-a="stay">今天就在家待着</button></div>`;
    },
    onOpen: () => T.asked(G.state),
    /** 没挑就关了：话说清楚，往后还能去。 */
    onClose: (arg) => { if (!arg.gone) U.toast('想去了，去驿站坐车，阿舟跟着去'); },
    tick: () => { if (landed() !== P.cur.arg.landed) P.redraw(); },
    on: (a, d, arg) => {
      if (a === 'stop') { arg.id = d.id; return P.redraw(); }
      if (a === 'go') return leave(d.id);
      arg.gone = true;
      if (a === 'road') return P.open('build', { id: 'road' });
      P.close();
      if (a === 'later') { T.promise(G.state, d.id); say([ofDay(W.later)]); } else say([ofDay(W.stay)]);
    },
  });

  // ---------- 过节 ----------

  /** 照 best 说的换，是不是真要动手换：[她, 他]。 */
  function changes(s) {
    const a = G.Wear.best(s), b = G.Zhou.best && G.Zhou.best(s), z = s.zhou;
    return [!!a && (a.dress !== s.bazaar.wear || a.hat !== s.wear.hat), !!b && (b.robe !== z.wear || b.hat !== z.hat || b.hold !== z.hold)];
  }
  function hail() {
    const s = G.state, f = T.festival(s), got = {}, [her, his] = changes(s), ask = her || his;
    if (!f) return;
    call();
    say([T.tell(s, W.hail[f.id]), ask && [ofDay(W.dress.ask), { ask: 'dress', opts: [her && his ? '两个人都换上' : '换上', '就穿这身'] }, { on: 1, lines: [ofDay(W.dress.off)] }]], () => {
      if (!ask || got.dress) return choose();
      G.Wear.dressUp(s);
      if (G.Zhou.dressUp) G.Zhou.dressUp(s);
      U.refresh();
      say(ofDay(W.dress.on), choose);
    }, got);
  }
  const choose = () => { if (T.festival(G.state)) P.open('tgfest', {}); };
  const theme = (s, id) => ({ theme: id, her: [s.bazaar.wear, s.wear.hat], him: G.Zhou.on(s) });
  /** 一样一张小画：就是待会儿说话、留影的那地方。 */
  function thumb(s, slot, id) {
    const c = G.Px.make(132, 84);
    A.behind(c.getContext('2d'), 132, 84, slot, Object.assign(theme(s, id), { still: true }), 1);
    return c.toDataURL();
  }
  P.define('tgfest', {
    title: () => `${T.festival(G.state).name}，跟阿舟做点什么`,
    dialog: true,
    cls: 'tg-fest',
    render: (arg) => {
      const s = G.state, f = T.festival(s), pics = arg.pics || (arg.pics = {});
      return `<div class="picks n3">${f.list.map((q, i) => `<button class="pick" style="--i:${i}" data-a="pick" data-id="${q.id}" ${q.ok ? '' : 'disabled'}><img src="${pics[q.id] || (pics[q.id] = thumb(s, f.slot, q.id))}" alt="" draggable="false">
        <b>${q.name}</b><em>${q.when || (q.done ? '✓ 往年做过' : '')}</em></button>`).join('')}</div>
        <div class="note">一天做一样，明年还能挑别的</div><div class="btns"><button class="act alt" data-a="later">过一会儿再说</button></div>`;
    },
    /** 没挑就关了，跟「过一会儿再说」一样：这一段不再提，下一段再问。 */
    onClose: (arg) => { if (!arg.gone) T.later(G.state); },
    on: (a, d, arg) => {
      if (P.tooSoon()) return;
      if (a !== 'pick') return P.close();
      arg.gone = true;
      const f = T.festival(G.state);
      P.close();
      G.Scenes.play(`tg_${f.id}_${d.id}`, () => T.choose(G.state, d.id));
    },
  });

  // 二十四段，一段一幕；布景是相册里那一格的。手上有事的时候，镜头往左挪一挪，给小框让出地方
  const scenes = {}, handy = new Set(), lineOf = (l) => Object.assign({ pic: 'tg_fest', who: '' }, Array.isArray(l) ? { who: l[0], text: l[1] } : l), show = (lines) => () => T.tell(G.state, lines).map(lineOf);
  for (const [fest, all] of Object.entries(W.fests)) for (const [id, lines] of Object.entries(all)) { const at = `tg_${fest}_${id}`; scenes[at] = show(lines); if (lines.some((l) => l.hand)) handy.add(at); }
  G.Lore.add({ scenes });
  G.Scenery.add({ tg_fest: (g, w, h, v) => {
    const [, fest, id] = v.id.split('_'), { mem } = v, aside = handy.has(v.id) ? A.aside(w, h) : 0;
    if (v.l.pose) mem.pose = v.l.pose;
    mem.k = G.clamp((mem.k || 0) + (v.hand ? 4 : -4) * (v.dt || 0), 0, 1);
    const { pose = 'side', k } = mem;
    g.save();
    g.translate(Math.round(aside * (k * k * (3 - 2 * k) - 1)), 0);
    A.behind(g, w + aside * 2, h, 'fest_' + fest, Object.assign(theme(v.s, id), { pose, foot: w > h ? 0.62 : A.FOOT }), v.t);      // foot：底下让出字框的地方
    g.restore();
    if (v.hand) A.hand(g, w, h, v.hand);
  } });

  // ---------- 留影、心里甜 ----------

  /** 末了翻到留影那一页。画像先生还没来过的，不提这茬，免得扫兴。 */
  const shoot = (slot, o) => todo.unshift(() => { if (!G.Album.why(G.state, slot)) U.photo(slot, o, () => {}); });
  on('together:done', (e) => { if (e.slot) shoot(e.slot, {}); });
  on('together:fest', (e) => shoot(e.slot, { theme: e.theme }));
  on('together:sweet', () => todo.push(() => {
    const m = G.Town.mate ? G.Town.mate.actor : G.player;
    for (const a of [G.player, m]) R.float(a.x, a.y - 28 - R.lift(a), '', { icon: 'heart', dur: 2 });
    U.toast('心里甜，今天晚市的小费多半成', 'good');
  }));
  on('together:tease', (e) => R.float(e.x, e.y - 30, e.text, { color: '#ffe0e8', dur: 3.2 }));
  /** 晚市上看得见：今天的小费多一点。 */
  U.strips.sweet = {
    data: (s) => T.sweet(s) && !G.Town.at && s.clock >= 16 && s.clock < 22 && { icon: 'heart', text: '心里甜', n: '小费多半成' },
    tap: () => U.toast(G.state.daily.together.fest ? '今天一起过了节，晚市的小费多半成' : '今天一起出了门，晚市的小费多半成'),
  };
  R.under.push((wg, cam, time, dt) => {
    if (!quiet()) return;
    T.tick(dt, G.state);
    if (todo.length) todo.shift()();
  });

  // ---------- 大按钮 ----------

  const label = (s) => ({
    fest: () => ({ act: 'tg-fest', label: `${T.festival(s).name}，和阿舟过节 · 去叫他`, go: hail }),
    plan: () => ({ act: 'tg-plan', label: `说好了 · 和阿舟去${G.TOWNS[s.daily.together.plan].name}`, go: () => promised(G.state.daily.together.plan) }),
    trip: () => ({ act: 'tg-trip', label: '阿舟今天歇课 · 去哪儿走走', go: invite }),
  });
  const offer = (s) => { const k = T.ask(s); return k ? label(s)[k]() : null; };
  U.asks.here.push((s) => (s.clock >= 19 ? offer(s) : null));      // 收了摊的：赶在「夜深了」前头
  U.asks.soon.push(offer);

  // ---------- 「阿舟」面板上那一页 ----------

  const page = {
    id: 'together', name: '一起', when: (s) => G.Zhou.home(s),
    html: (s) => {
      const g = s.together, why = T.why(s);
      return `<div class="sec">一起去过的地方</div>${T.ways(s).map((q) => P.kv(`${q.name}<small> ${q.last ? `最近是第 ${q.last} 天` : '还没一起去过'}</small>`, [0, 1].map((i) => `<i class="tg-heart${i < q.n ? '' : ' off'}">${ico('heart', 's')}</i>`).join(''))).join('') || '<div class="note">路还没通，等修好了再说</div>'}
        <div class="btns"><button class="act go" data-a="tg-list" ${why || G.Town.at || s.open ? 'disabled' : ''}>${why ? '约他出门' : s.open ? '收了摊再约' : '约他出门'}</button></div>${why ? `<div class="note">${why}</div>` : ''}
        <div class="sec">一起过的节</div>${Object.keys(G.FESTS).filter((id) => W.fests[id]).map((id) => P.kv(G.FESTS[id].name, Object.entries(G.ALBUM['fest_' + id].themes).map(([k, name]) => `<i class="tg-did${(g.fests[id] || {})[k] ? '' : ' off'}">${name}${(g.fests[id] || {})[k] ? ' ✓' : ''}</i>`).join(''))).join('')}`;
    },
    on: (a) => { if (a === 'tg-list') list(); },
  };
  (U.zhouTabs = U.zhouTabs || []).push(page);

  T.ui = { invite, hail, list, page };
})(globalThis.G = globalThis.G || {});
