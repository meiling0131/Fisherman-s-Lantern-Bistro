// 出海的界面：船坞的「出海」面板（海图、单子、装船、航线、漂流瓶）、海上的横幅和返航、谁说的一句话、回来的「这一趟」。
// 规则在 places/sea.js，话在 story/sealore.js，画在 art/sea.js；水面和船在 view/render.js 的「人在海上」那一段。
(function (G) {
  'use strict';

  const V = (G.SeaUI = {});
  const P = G.Panels, Z = G.Sea, M = G.SeaMap, L = G.SeaLore, C = G.Crew;
  const { ico, esc } = G.UI, name = (it) => ({ coins: '金币', wood: '木头', stone: '石头' }[it] || P.itemName(it));
  const dear = (s) => (a, b) => G.menuPrice(s, b, true) - G.menuPrice(s, a, true);      // 贵的在前。和 places/sea.js 一样按原价比，不管本村吃腻了什么

  // ---------- 算给人看的 ----------

  const TO = '→↘↓↙←↖↑↗', FROM = ['西', '西北', '北', '东北', '东', '东南', '南', '西南'];      // 往哪边吹、是什么风，一一对着
  /** 今天的风：{ name 东北风, arrow 往哪边吹 }。 */
  V.wind = (s) => { const i = G.wrap(Math.round(Z.wind(s).ang / (Math.PI / 4)), 8); return { name: FROM[i] + '风', arrow: TO[i] }; };
  /** 去这盏灯：{ far 几格, secs 大约开几秒, wind 1 顺风 -1 顶风 0 都不算 }。人在海上从船算起，在家从船坞算起。 */
  V.leg = (s, id) => {
    const l = M.light(id), q = Z.trip ? { x: G.player.x / G.TILE, y: G.player.y / G.TILE } : M.START, dx = l.x - q.x, dy = l.y - q.y, far = Math.hypot(dx, dy);
    const w = Z.wind(s), lv = Math.max(1, s.buildings.dock), along = Math.cos(Math.atan2(dy, dx) - w.ang);
    return { far: Math.round(far), secs: Math.max(1, Math.round(far / Z.SPEED[lv] / (1 + w.k * along * (along < 0 && lv >= Z.SAIL ? 0.4 : 1)))), wind: along > 0.5 ? 1 : along < -0.5 ? -1 : 0 };
  };
  /** 出餐台上能装船的，贵的在前。 */
  V.stock = (s) => Object.keys(s.dishes).filter((id) => s.dishes[id] > 0).sort(dear(s));
  /** 船上装了这些，单子上每一样够不够：[{ id, story, parts: [{ kind, n 还要几份, on 船上有几份 }] }]。挑菜的顺序和送菜时一样。 */
  V.check = (s, load) => {
    const left = Object.assign({}, load), ids = Object.keys(left).sort(dear(s));
    return Z.orders(s).map((o) => ({ id: o.id, story: o.story, parts: o.parts.map((p) => {
      const n = p.n - p.got;
      let on = 0;
      for (const id of ids) { const k = Math.min(n - on, left[id]); if (k > 0 && Z.KINDS[p.kind](id)) { left[id] -= k; on += k; } }
      return { kind: p.kind, n, on };
    }) }));
  };
  /** 差一道这样的菜，做哪道好：料缺得少的先挑，一样齐的挑贵的；一道也不会是空串。 */
  V.suggest = (s, kind) => {
    const lack = (id) => { const q = G.RECIPES[id].needs; return Object.keys(q).filter((it) => (s.inv[it] || 0) < q[it]).length; };
    return Object.keys(G.RECIPES).filter((id) => G.Cooking.unlocked(s, id) && Z.KINDS[kind](id)).sort((a, b) => lack(a) - lack(b) || dear(s)(a, b))[0] || '';
  };
  /** 要装的比出餐台上的多，或者船舱装不下，就减到装得下。 */
  V.trim = (s, load) => {
    const out = {};
    let room = Z.room(s);
    for (const id of Object.keys(load)) { const k = Math.min(load[id], s.dishes[id] || 0, room); if (k > 0) { out[id] = k; room -= k; } }
    return out;
  };

  // ---------- 零件 ----------

  const KIND = { any: '什么都行', hot: '辣的', mild: '不辣的', soup: '热汤', dry: '不带汤的', sweet: '甜的' };
  const WHO = { zheng: ['郑伯', '郑婆'], luo: ['阿螺'], qian: ['钱管事'], mo: ['墨先生'], cai: ['海上飞'], feng: ['冯伯'] };
  const urls = {};
  const url = (key, fn) => urls[key] || (urls[key] = fn().toDataURL());
  /** 一张脸（只露上半身）。 */
  const face = (who) => `<img class="mug" src="${url('face:' + who, () => G.Sprites.char(who === '老周' ? G.Sprites.OLD_ZHOU : G.SeaArt.WHO[who]).down[0])}" alt="" draggable="false">`;
  const faces = (id) => `<span class="mugs">${WHO[id].map(face).join('')}</span>`;
  const cells = (got) => `<div class="grid">${Object.keys(got).filter((it) => got[it] > 0).map((it) => `<div class="cell">${ico(it, 'l')}<span class="n">${got[it]}</span><span>${esc(name(it))}</span></div>`).join('')}</div>`;
  const list = (ids) => ids.map((id) => L.PEOPLE[id].name).join('、');
  const way = (s, id) => { const q = V.leg(s, id); return `${q.far} 格 · 约 ${q.secs} 秒${q.wind ? `<i class="${q.wind > 0 ? 'with' : 'into'}">${q.wind > 0 ? '顺风' : '顶风'}</i>` : ''}`; };

  let load = {}, pick = '', tab = 'pack';        // 打算装哪几样、海图上点了哪盏、翻到哪一页

  // ---------- 海图 ----------

  const W = 210, H = 196;                        // 图画多大（逻辑像素），界面上按格子宽放大
  function map(s) {
    const n = Z.known(s).length, star = Z.chart(s), smear = star && s.side.pick.ink === 0, c = G.SeaArt.chart(W, H, { n, star, smear });
    const spot = (x, y) => { const q = c.at(x, y); return `left:${(q.x / W * 100).toFixed(1)}%;top:${(q.y / H * 100).toFixed(1)}%`; };
    const asks = Z.orders(s).map((o) => o.id), next = Z.next(s), w = V.wind(s);
    const marks = Z.shown(s).map((id) => { const l = M.light(id); return `<button class="mark${asks.includes(id) ? ' ask' : s.daily.sea.fed[id] ? ' fed' : ''}${id === next ? ' next' : ''}${id === pick ? ' sel' : ''}" data-a="light" data-id="${id}" style="${spot(l.x, l.y)}">${ico('lantern')}<b>${id === next ? '？' : L.PEOPLE[id].name}</b></button>`; });
    const me = Z.trip ? `<i class="me" style="${spot(G.player.x / G.TILE, G.player.y / G.TILE)}">${ico('sloop')}</i>` : '', crew = C.voyage(s) && C.spot(s), ours = crew ? `<i class="me" style="${spot(crew.x, crew.y)}">${ico('trawler')}</i>` : '';      // 自家的渔船，见 village/crew.js
    return `<div class="sea-map"><div class="sea-chart"><img src="${url(['chart', n, star, smear].join(), () => c)}" alt="" draggable="false">
      <span class="gust">${ico('wind')}${w.name}<b>${w.arrow}</b></span>${marks.join('')}${ours}${me}</div>${tip(s)}</div>`;
  }
  const HAND = { soon: '船工替你送', way: '船工正送过去', fed: '船工送到了' };      // 这盏灯的饭归谁，见 places/crewnight.js 的 C.hand
  /** 海图底下那几句：点了灯说灯，没点说风和钟点。 */
  function tip(s) {
    if (!pick) {
      const lit = Z.lit(s), v = C.voyage(s);
      return `<div class="sea-tip"><p>${ico('lantern', 's')}${lit ? '灯都亮着，有人等着吃饭' : `${G.fmtTime(Z.LIT)} 亮灯。白天去，捞鱼捡箱子`}</p>
        <p>${ico('warm', 's')}菜越热越值钱：刚出锅翻倍，凉了照原价</p>${v && C.spot(s) ? `<p>${ico('trawler', 's')}${v.night ? '小渔船是自家的，正替你送晚饭' : '小渔船是自家的，碰得上就打个招呼'}</p>` : ''}<p class="soft">点一盏灯，看看有多远${Z.chart(s) ? '，去过的能自己开过去' : ''}</p></div>`;
    }
    const known = Z.known(s).includes(pick), who = L.PEOPLE[pick], i = M.LIGHTS.findIndex((l) => l.id === pick), o = Z.orders(s).some((q) => q.id === pick), hand = C.hand(s, pick);
    return `<div class="sea-tip"><p><b>${known ? who.name : '那盏灯'}</b> ${known ? `${who.place}，${who.boat}` : `单子上的第 ${i + 1} 行`}</p><p>${way(s, pick)}</p>
      <p class="soft">${o ? `今天点了菜${hand && `，${HAND[hand]}`}` : hand ? `${HAND.fed}，挣了 ${s.daily.crew.dine.fed[pick]} 金币` : s.daily.sea.fed[pick] ? '今天送过了' : '今天没点菜'}${s.sea.fed[pick] ? `，前后送到 ${s.sea.fed[pick]} 回` : ''}</p>
      ${Z.trip && known && Z.chart(s) ? `<button class="act go wide" data-a="sail" data-id="${pick}">开过去</button>` : ''}</div>`;
  }

  // ---------- 单子、船舱 ----------

  /** 船工今晚送晚饭的情形；叫得动的时候，一个按钮叫他们这就去。没有渔船就没有这一条。 */
  function helpers(s) {
    if (!C.level(s)) return '';
    const now = C.tonight(s), why = C.dineWhy(s), fed = Object.entries(s.daily.crew.dine.fed);
    return `<div class="supper">${ico('trawler', 'l')}<span><b>船工送晚饭</b><small>${G.UI.phrases(now)}</small></span>${Z.trip || s.daily.crew.dine.on || why === now ? '' : `<button class="act alt" data-a="dine" ${why ? 'disabled' : ''}>这就走一趟${why && `<small>${G.UI.phrases(why)}</small>`}</button>`}
      ${fed.length ? `<div class="needs">${HAND.fed}：${fed.map(([id, n]) => `<span class="need">${L.PEOPLE[id].name} ${ico('coin', 's')}+${n}</span>`).join('')}</div>` : ''}</div>`;
  }
  function orders(s, have) {
    const all = V.check(s, have);
    if (!all.length) return `<div class="note">${G.sum(s.daily.sea.fed) ? '今天点菜的都送到了。明天换几家等着。' : '今天没人点菜。'}</div>`;
    const best = Z.trip ? all : V.check(s, Z.fill(s, false));                  // 出餐台上的全用上，能凑到几份
    return all.map((o, i) => {
      const lack = o.parts.find((p, k) => p.on < p.n && best[i].parts[k].on < p.n), hand = C.hand(s, o.id), dish = lack && !Z.trip && hand !== 'way' ? V.suggest(s, lack.kind) : '';
      return `<div class="sea-order${o.story ? ' story' : ''}${o.id === pick ? ' sel' : ''}" role="button" data-a="light" data-id="${o.id}">
        ${o.story ? ico('lantern', 'l') : faces(o.id)}
        <div class="who"><b>${o.story ? '单子上的下一盏' : L.PEOPLE[o.id].name}</b><small>${way(s, o.id)}</small>${hand ? `<small class="by-crew">${ico('crew_box', 's')}${HAND[hand]}</small>` : ''}${o.story ? `<em>「${L.LIST[M.LIGHTS.findIndex((l) => l.id === o.id)]}」</em>` : ''}</div>
        <div class="want">${o.parts.map((p, k) => `<span class="${hand === 'way' ? 'can' : p.on >= p.n ? 'ok' : best[i].parts[k].on >= p.n ? 'can' : 'lack'}">${ico('ask_' + p.kind)}${KIND[p.kind]}<b>${hand === 'way' ? `×${p.n}` : `${p.on}/${p.n}`}</b></span>`).join('')}
        ${dish ? `<button class="act alt" data-a="cook" data-id="${dish}">去做${esc(name(dish))}</button>` : ''}</div></div>`;
    }).join('');
  }
  function hold(s) {
    const ids = V.stock(s);
    if (!ids.length) return '<div class="note">出餐台上还没有菜。做好的放在那儿，再来装船。</div><button class="act alt" data-a="cook" data-id="">去灶台</button>';
    return `<div class="sea-hold">${ids.map((id) => {
      const k = load[id] || 0;
      return `<div class="berth${k ? ' on' : ''}">${ico(id, 'l')}<span>${esc(name(id))}</span><div class="step"><button data-a="less" data-id="${id}" aria-label="少装一份" ${k ? '' : 'disabled'}>−</button><b>${k}<small>/${s.dishes[id]}</small></b><button data-a="more" data-id="${id}" aria-label="多装一份" ${k < s.dishes[id] && G.sum(load) < Z.room(s) ? '' : 'disabled'}>+</button></div></div>`;
    }).join('')}</div>`;
  }
  /** 底下一直看得见的那一条：船舱多满、为什么走不了、两个大按钮。 */
  function foot(s) {
    const n = G.sum(load), room = Z.room(s), why = Z.why(s), to = pick && Z.chart(s) && Z.known(s).includes(pick) ? pick : '';
    return `<div class="sea-foot"><div class="room">${ico('hold')}<span>船舱</span><div class="bar green"><i style="width:${Math.round(100 * n / Math.max(1, room))}%"></i></div><b>${n}/${room}</b></div>
      ${why ? `<div class="note warn">${esc(why)}</div>` : ''}
      <div class="btns"><button class="act${n ? ' alt' : ''}" data-a="fill" ${V.stock(s).length ? '' : 'disabled'}>照单装<small>先装单子上的，空处也装满</small></button>
      <button class="act go" data-a="go" ${why ? 'disabled' : ''}>${to ? `直奔${L.PEOPLE[to].name}` : n ? '出海' : '空船出海'}<small>${n ? `带 ${n} 份菜，${Z.lit(s) ? '灯亮着' : `${G.fmtTime(Z.LIT)} 亮灯`}` : '捞鱼、捡箱子'}</small></button></div></div>`;
  }

  // ---------- 航线、漂流瓶 ----------

  const goods = (r) => `${ico('coin', 's')}${r.coins}${Object.keys(r.goods).map((it) => ` ${ico(it, 's')}${esc(name(it))} ×${r.goods[it]}`).join('')}`;
  function routes(s) {
    const got = s.daily.sea.morning, ids = Object.keys(got).filter((it) => it !== 'coins');
    return `${got.coins ? `<div class="note good">今早捎回来 ${got.coins} 金币${ids.map((it) => `、${esc(name(it))} ×${got[it]}`).join('')}</div>` : ''}
      ${Z.known(s).map((id) => {
        const r = Z.ROUTES[id], open = s.sea.route[id], why = Z.routeWhy(s, id);
        return `<div class="row">${faces(id)}<div><div class="name">${L.PEOPLE[id].name} <span class="lv${open ? ' leaf' : ' off'}">${open ? '每天一班' : L.PEOPLE[id].place}</span></div>
          <div class="needs"><span class="need">每早捎回 ${goods(r)}</span></div>${!open && why ? `<div class="desc warn">${why}</div>` : ''}</div>
          <div class="acts">${open ? '' : `<button class="act go" data-a="route" data-id="${id}" ${why ? 'disabled' : ''}>开航线<small>${r.cost} 金币</small></button>`}</div></div>`;
      }).join('')}<div class="note">开一条航线，付一次钱。以后每天早上船自己跑一趟，不用你去。</div>`;
  }
  const slip = (id) => { const q = L.NOTES[id]; return `<div class="msg">${q.text.map((t) => `<p>${esc(t)}</p>`).join('')}${q.by ? `<p class="by">${esc(q.by)}</p>` : ''}${q.note ? `<p class="seen">${esc(q.note)}</p>` : ''}</div>`; };
  const bottles = (s) => Object.keys(s.sea.notes).filter((id) => L.NOTES[id]).sort((a, b) => s.sea.notes[b] - s.sea.notes[a]).map(slip).join('');

  const TABS = { pack: () => '装船', route: (s) => (Z.known(s).length ? '航线' : ''), note: (s) => (Z.found(s) ? `漂流瓶 ${Z.found(s)}/${Object.keys(L.NOTES).length}` : '') };
  function tabs(s) {
    const ids = Object.keys(TABS).filter((k) => TABS[k](s));
    return ids.length < 2 ? '' : `<div class="filters top-tabs">${ids.map((k) => `<button data-a="tab" data-id="${k}" class="${k === tab ? 'selected' : ''}">${k === 'pack' && Z.trip ? '单子' : TABS[k](s)}</button>`).join('')}</div>`;
  }

  // ---------- 面板：在船坞是出海，在海上是摊开海图 ----------

  const aboard = () => { const out = {}; for (const id of Object.keys(Z.trip.hold)) out[id] = Z.trip.hold[id].n; return out; };
  function pack(s) {
    const lit = Z.lit(s), sec = (t, small) => `<div class="sec">${t} <small>${small}</small></div>`;
    if (Z.trip) {
      const have = aboard();
      return `${helpers(s)}${sec('谁在等菜', lit ? '灯都亮着' : `${G.fmtTime(Z.LIT)} 亮灯`)}${orders(s, have)}${sec('船舱', G.sum(have) ? `还有 ${G.sum(have)} 份，现在卖 ${Z.rate().toFixed(1)} 倍价` : '空着')}${cells(have)}`;
    }
    return `${helpers(s)}${sec('谁在等菜', lit ? '灯都亮着' : `${G.fmtTime(Z.LIT)} 亮灯`)}${orders(s, load)}${sec('出餐台上的菜', '点加号装上船')}${hold(s)}`;
  }
  P.define('sea', {
    title: () => (Z.trip ? '海图' : '出海'),
    sub: () => { const s = G.state; return Z.trip ? '船停着，慢慢看' : `船坞 ${s.buildings.dock} 级，装得下 ${Z.room(s)} 份`; },
    cls: 'sea-sheet',
    render: () => {
      const s = G.state;
      load = V.trim(s, load);
      if (!TABS[tab](s)) tab = 'pack';
      const foots = Z.trip ? `<div class="sea-foot"><div class="btns"><button class="act alt" data-a="home">返航</button><button class="act go" data-a="stay">接着走</button></div></div>` : tab === 'pack' ? foot(s) : '';
      return `<div class="sea-duo">${map(s)}<div class="sea-side">${tabs(s)}${tab === 'route' ? routes(s) : tab === 'note' ? bottles(s) : pack(s)}</div></div>${foots}`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'light') pick = pick === d.id ? '' : d.id;
      else if (a === 'tab') tab = d.id;
      else if (a === 'fill') load = Z.fill(s, true);
      else if (a === 'dine') C.callDine(s);
      else if (a === 'more') load[d.id] = (load[d.id] || 0) + 1;
      else if (a === 'less') load[d.id] = Math.max(0, (load[d.id] || 0) - 1);
      else if (a === 'route') Z.openRoute(s, d.id);
      else if (a === 'cook') { P.close(); G.Sim.cook(d.id); return; }
      else if (a === 'stay') { P.close(); return; }
      else if (a === 'home') { P.close(); homeward(); return; }
      else if (a === 'sail') { P.close(); Z.sail(d.id, true); return; }
      else if (a === 'go') {
        const to = pick && Z.chart(s) && Z.known(s).includes(pick) ? pick : '';
        P.close();
        if (Z.go(s, load)) { load = {}; if (to) Z.sail(to, true); }
        G.UI.refresh();
        return;
      }
      P.redraw();
      G.UI.refresh();
    },
    onOpen: () => { pick = ''; tab = 'pack'; P.redraw(); if (!Z.trip) setTimeout(ready, 300); },
  });

  // ---------- 返航 ----------

  /** 返航：船上还有人家等着的菜，先问一句。 */
  function homeward() {
    if (!Z.trip || G.Sim.paused || G.Fight.cur) return;
    const go = () => { Z.back(''); G.UI.refresh(); }, g = Z.guide();
    if (!g.light) return go();
    P.confirm({ title: '返航', text: `船舱里还有 ${Z.loaded()} 份菜，${Z.known(G.state).includes(g.light) ? L.PEOPLE[g.light].name : '那盏灯'}还等着。\n现在就回去？`, yes: '返航', no: '再走走', danger: false, onYes: go });
  }

  // ---------- 这一趟 ----------

  P.define('voyage', {
    title: '这一趟',
    sub: (e) => { const m = Math.floor(e.secs / 60); return `在海上${m ? ` ${m} 分` : ''} ${e.secs % 60} 秒`; },
    dialog: true,
    render: (e) => {
      const ids = Object.keys(e.got), s = G.state;
      return `${e.coins ? `<div class="big purse">${ico('coin')}+${e.coins}</div>` : ''}${e.record ? '<div class="center"><span class="lv leaf best">最好的一趟</span></div>' : ''}
        ${e.fed.length ? `<div class="lit-row">${Z.known(s).map((id) => `<span class="${e.fed.includes(id) ? 'on' : ''}">${ico('lantern', 'l')}${L.PEOPLE[id].name}</span>`).join('')}</div>` : ''}
        ${e.fed.length ? `<div class="kv"><span>送到</span><b>${list(e.fed)}</b></div>` : ''}
        ${e.sold ? `<div class="kv"><span>卖出去</span><b>${e.sold} 份</b></div>` : ''}
        ${e.notes.length ? `<div class="kv"><span>捞到条子</span><b>${ico('bottle', 's')}${e.notes.length} 张</b></div>` : ''}
        ${ids.length ? `<div class="sec">捎回来 <small>${e.crates ? `捡了 ${e.crates} 个箱子` : ''}</small></div>${cells(e.got)}` : ''}
        ${e.left ? `<div class="note">没送出去的 ${e.left} 份，放回出餐台了。</div>` : ''}
        <div class="btns">${Z.why(s) ? '' : '<button class="act alt" data-a="again">再装一船</button>'}<button class="act go" data-a="ok">好</button></div>`;
    },
    on: (a) => { P.close(); if (a === 'again') P.open('sea'); G.UI.refresh(); },
  });
  P.define('bottle', {
    title: '漂流瓶',
    sub: (e) => `第 ${e.n} 张，一共 ${e.all} 张`,
    dialog: true,
    render: (e) => `<div class="cork">${ico('bottle', 'xl')}</div>${slip(e.id)}${e.gift ? `<div class="note good">十二张都齐了。${esc(e.gift)}</div>` : ''}<div class="btns"><button class="act go wide" data-a="ok">收好</button></div>`,
    on: () => { P.close(); G.UI.refresh(); },
  });

  // ---------- 谁说的一句话 ----------
  // 一张小条：脸、名字、一句话。灯底下的人一开口就换上；头一趟老周的话排着队说，一样只说一回。

  let box = null, now = null, queue = [], told = {};
  const speak = (who, title, text, wait) => ({ who, title, text, wait: wait || 0, t: 2.2 + text.length * 0.13 });
  function show(q) {
    now = q;
    box.hidden = !q;
    if (q) box.innerHTML = `<span class="mugs">${q.who.map(face).join('')}</span><p><b>${esc(q.title)}</b><span>${G.UI.phrases(q.text)}</span></p>`;
  }
  const zhou = (key, wait) => { if (Z.trip && Z.trip.first && !told[key]) { told[key] = 1; queue.push(speak(['老周'], '老周', L.FIRST[key], wait)); } };
  const lamp = (e) => { if (e.text) show(speak(WHO[e.id], L.PEOPLE[e.id].name, e.text)); };
  function talk(dt) {
    if (!Z.trip) { if (now || queue.length) { queue = []; show(null); } return; }
    box.classList.toggle('off', G.Scenes.on());
    if (G.Sim.paused || G.Scenes.on()) return;
    if (Z.trip.first && G.state.clock >= 21.5) zhou('late');
    if (now && (now.t -= dt) <= 0) show(null);
    if (!now && queue.length && (queue[0].wait -= dt) <= 0) show(queue.shift());
  }

  // ---------- 趁装船先把海上的画备好 ----------

  let todo = [];
  function brew() {
    const t = performance.now();
    while (todo.length && performance.now() - t < 5) todo.shift()();
    if (todo.length) setTimeout(brew, 24);
  }
  function ready() {
    const s = G.state, busy = todo.length, first = Z.trip ? Z.trip.first : !s.sea.trips, n = Z.trip ? Z.loaded() : Z.room(s);
    todo = G.SeaArt.ahead({ ids: Z.shown(s), lv: Math.max(1, s.buildings.dock), food: Math.min(3, Math.ceil(n / Math.max(1, Z.room(s)) * 3)), her: G.Sprites.her(s), mate: first ? G.Sprites.OLD_ZHOU : null });
    if (!busy) brew();
  }

  // ---------- 海上的横幅、按钮 ----------

  G.UI.strips.sea = {
    data: (s) => {
      const t = Z.trip;
      if (!t) return null;
      const n = Z.loaded(), w = V.wind(s), warm = t.warm;
      return n ? { icon: warm > 0 ? 'warm' : 'hold', text: warm >= 50 ? '菜还烫着' : warm > 0 ? '菜快凉了' : '菜凉了，照原价收', n: `×${Z.rate().toFixed(1)} 剩 ${n} 份`, frac: warm / 100 }
        : { icon: 'wind', text: `${w.name}${w.arrow}`, n: '船舱空着', frac: 0 };
    },
    tap: () => { if (!G.Fight.cur) P.open('sea'); },
  };
  // 晚上没别的急事：灯亮了，出餐台上又有人家要的菜，提一句。船工会去送的不催她
  G.UI.asks.later.push((s) => {
    if (G.Town.at || !Z.lit(s) || Z.why(s)) return null;
    const have = Z.fill(s, false), n = V.check(s, have).filter((o) => o.parts.some((p) => p.on) && !C.hand(s, o.id)).length;
    return n ? { act: 'sail', label: `外海 ${n} 盏灯等着吃饭 · 出海`, go: () => G.Sim.visit(G.map.objects.find((o) => o.act === 'build' && o.id === 'dock')) } : null;
  });

  let hud = null, key = null;
  V.init = (root) => {
    const on = G.bus.on, toast = G.UI.toast;
    hud = root;
    key = hud.querySelector('.act-key');
    box = G.UI.node('<div class="sea-say" aria-live="polite" hidden></div>');
    hud.appendChild(box);
    const back = G.UI.node(`<button class="btn homeward">${ico('homeward', 'l')}<span>返航</span></button>`);
    back.addEventListener('click', () => { G.Audio.play('tap'); homeward(); });
    hud.querySelector('.bottom').prepend(back);

    on('sea:go', () => { told = {}; queue = []; show(null); zhou('go', 1.6); ready(); });
    on('sea:clear', ready);
    on('sea:meet', (e) => zhou(e.kind, 1));
    on('sea:bump', () => zhou('bump', 0.4));
    on('sea:mist', () => zhou('mist'));
    on('sea:coast', (e) => { if (e.first) toast('松了手船也接着走。点一下「收帆」就停'); });
    on('sea:sight', (e) => { if (e.first) zhou('light'); });
    on('sea:say', lamp);
    on('sea:fed', (e) => { lamp(e); if (e.story && e.done) zhou('fed', 0.8); });
    on('sea:note', (e) => P.open('bottle', e));
    on('sea:home', (e) => { if (!e.how && (e.coins || e.sold || e.notes.length || Object.keys(e.got).length)) P.open('voyage', e); });
    on('sea:route', ({ id }) => toast(`跟${L.PEOPLE[id].name}说好了，明天早上就有船捎东西回来`, 'good'));
    on('home:wake', () => {
      const got = G.state.daily.sea.morning, ids = Object.keys(got).filter((it) => it !== 'coins');
      if (got.coins) toast(`航线上的船回来了：${got.coins} 金币${ids.map((it) => `、${name(it)} ×${got[it]}`).join('')}`, 'good');
    });
  };

  let was = '', sail = false;
  V.update = (dt) => {
    const t = Z.trip, n = t && Z.near(), cool = n && n.wait ? n.wait.toFixed(2) : '';
    hud.classList.toggle('sea', !!t);
    hud.classList.toggle('homing', !!t && !!G.UI.target && G.UI.target.label === '返航');      // 没什么要送的了：左下角有「返航」，大按钮和路标不用再说一遍
    if (sail !== Z.coasting()) { sail = !sail; hud.querySelector('.stick').classList.toggle('sail', sail); }      // 船自己走着：方向盘上写着「收帆」，点一下就停，见 ui/input.js
    if (cool !== was) { was = cool; key.classList.toggle('cooling', !!cool); key.style.setProperty('--wait', cool || 0); }
    talk(dt);
  };
})(globalThis.G = globalThis.G || {});
