// 灶台：灶上正做着的、老汤锅，菜谱、菜单、试菜、图鉴几页（「改良」那页在 ui/flavor.js）；练到拿手的菜挑一条路子；缺什么料，带她去弄。
(function (G) {
  'use strict';

  const P = G.Panels, { ico, esc } = G.UI, { cell, itemName, price, pct } = P;

  // ---------- 灶上、老汤锅 ----------
  function stoveLevelFor(tier) {
    for (let lv = 1; lv < G.STOVE.length; lv++) if (G.STOVE[lv].tier >= tier) return lv;
    return G.STOVE.length - 1;
  }
  // 只有队列改变时才重建灶眼。每帧只更新进度，不打断触摸或滚动。
  function kitchen(s) {
    const view = G.Cooking.view(s);
    const ready = G.RECIPE_ORDER.filter(id => s.dishes[id] > 0);
    return `<div class="duo"><div><div class="sec">灶上 · ${G.Cooking.pending(s)}/${G.STOVE_QUEUE_MAX}</div>
      <div class="strip">${view.slots.map((sl, i) => sl
        ? `<div class="cell" data-slot="${i}">${ico(sl.id)}<div class="bar green"><i></i></div><span></span></div>`
        : '<div class="cell dim">空灶眼</div>').join('')}
      ${view.queue.map(id => `<div class="cell dim">${ico(id)}排队</div>`).join('')}</div></div>
      <div><div class="sec">出餐台 · ${ready.reduce((n,id) => n + s.dishes[id], 0)} 份</div><div class="strip">
      ${ready.map(id => cell(id, s.dishes[id])).join('') || '<div class="note">客人点了再做，多的放这儿</div>'}</div></div></div>`;
  }

  /** 老汤锅那一行：在干什么，每桌备几碗。 */
  function potLine(s) {
    const p = s.pot;
    if (!p.got) return '';
    const now = p.n ? `正煮着 ${p.n} 碗鱼汤，还要 ${Math.ceil(G.Pot.TIME - p.t)} 秒` : !p.line ? '歇着火，不会自己煮'
      : G.Trap.count(s) < 2 ? '鱼笼里没鱼了，进了鱼再煮' : `开门前和营业的时候，汤不到 ${G.Pot.line(s)} 碗就自己煮。客人等急了，会先盛一碗垫垫`;
    return `<div class="potline">${ico('pot')}<b>老汤锅</b><span>每桌备</span>
      <div class="seg" role="group" aria-label="每桌备几碗汤">${G.Pot.LINES.map((n) => `<button data-a="pot" data-n="${n}" class="${n === p.line ? 'selected' : ''}">${n ? n + ' 碗' : '歇火'}</button>`).join('')}</div>
      <small>${now}</small></div>`;
  }

  /** 一道菜的手艺：离下一个称号还差多少。到顶了不显示。 */
  P.craftHtml = (s, id) => {
    const p = G.Craft.progress(s, id);
    return p ? `<div class="craft"><span>手艺</span><div class="bar"><i style="width:${Math.round((100 * p.have) / p.need)}%"></i></div><span>${p.have}/${p.need} ${G.Craft.NAMES[G.Craft.level(s, id) + 1]}</span></div>` : '';
  };
  const craftBadge = (s, id) => {
    const lv = G.Craft.level(s, id), path = G.Craft.PATHS[s.forte[id]];
    return lv ? `<span class="lv craft${lv}">${G.Craft.NAMES[lv]}${path ? ' · ' + path.name : ''}</span>` : '';
  };

  /** 请得到厨师以后，才标他会不会做。 */
  const schooling = (s) => G.Residents.count(s, 'chef') > 0 || !G.Gate.why(s, 'chef', 1);
  const noviceBadge = (s, id) => (schooling(s) && !G.Craft.taught(s, id) ? '<span class="lv novice">厨师还不会</span>' : '');
  const staleBadge = (s, id) => { const off = G.stale(s, id); return off ? `<span class="lv red">吃腻了 便宜 ${pct(off)}</span>` : ''; };

  /** 还没做好的单子：n 是哪道菜几桌点了，fit 是随口点的客人说了什么、哪道合适。 */
  function asked(s) {
    const n = {}, fit = {};
    for (const t of G.Orders.tickets(s)) {
      const left = t.list.filter((c) => !c.order).length;
      if (!left) continue;
      if (t.id) n[t.id] = left;
      else for (const id of G.RECIPE_ORDER) if (G.Orders.suits(t.hint, id)) fit[id] = G.Orders.HINTS[t.hint];
    }
    return { n, fit };
  }
  const SEASON = { autumn: '秋天', winter: '冬天', spring: '春天', summer: '夏天' };
  /** 时令菜、节日菜、节气菜什么时候才有；平常的菜是空串。 */
  const inTime = (P.inTime = (id) => { const r = G.RECIPES[id]; return r.season ? SEASON[r.season] + '才有' : r.fest ? `${G.FESTS[r.fest].name}前后才有` : r.term ? `${G.Year.TERMS[r.term - 1]}前后才有` : ''; });
  const seasonTag = (id) => { const r = G.RECIPES[id]; return G.Terms.off(G.state, id) === 0 ? `<span class="lv red">今天${G.Year.term(G.state)}</span>` : r.term && !r.season ? `<span class="lv leaf">${G.Year.TERMS[r.term - 1]}</span>` : r.season ? '<span class="lv leaf">时令</span>' : r.fest ? '<span class="lv leaf">应节</span>' : r.town ? `<span class="lv leaf">${G.Events.only(id) ? '稀客' : G.Town.name(r.town)}</span>` : r.farm ? '<span class="lv leaf">自家种的</span>' : ''; };
  const needsHtml = (s, id) => {
    const r = G.RECIPES[id];
    return Object.keys(r.needs).map((it) => {
      const have = s.inv[it] || 0;
      return `<span class="need ${have >= r.needs[it] ? 'ok' : 'lack'}">${ico(it, 's')}${esc(itemName(it))} ${have}/${r.needs[it]}</span>`;
    }).join('');
  };

  const MANY = 30;                                     // 单子上过了这么多道，才分类翻
  /** 单子太长，上头一排「只看」：有哪几类就出哪几个。 */
  function kinds(ids) {
    const { KINDS, kind } = G.Cooking, has = Object.keys(KINDS).filter((k) => ids.some((id) => kind(id) === k));
    return ids.length > MANY ? `<div class="kinds" role="group" aria-label="只看一类">${['', ...has].map((k) => `<button data-a="only" data-id="${k}" aria-pressed="${k === P.cur.only}">${KINDS[k] || '全部'}</button>`).join('')}</div>` : '';
  }
  const only = (ids) => (P.cur.only ? ids.filter((id) => G.Cooking.kind(id) === P.cur.only) : ids);

  /** 今天大家都爱点的菜。 */
  const likeTag = (s, id) => (G.Crowd.likes(s, id) ? '<span class="lv red">今天爱点</span>' : '');
  /** 会做的菜：有人点的排最前，再是合随口点那几位的、手上有稀客的、鱼宴的主题菜、别的料齐的，最后是缺料的。 */
  function recipes(s) {
    const { n: want, fit } = asked(s), hot = P.cur.hint;
    const rank = (id) => (!G.Cooking.wokMax(s, id) ? (want[id] ? 4 : 5) : hot ? (G.Orders.match(hot, id) ? 0 : 3) : want[id] ? 0 : fit[id] ? 1 : G.Events.only(id) ? 1.2 : G.Terms.off(s, id) === 0 ? 1.5 : G.Feast.hot(s, id) ? 2 : 3);
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)).sort((a, b) => rank(a) - rank(b));
    let h = kinds(ids);
    for (const id of only(ids)) {
      const n = G.Cooking.wokMax(s, id) * G.serves(id);
      const badge = seasonTag(id) + (want[id] ? `<span class="lv gold">${want[id]} 桌点了</span>` : fit[id] ? `<span class="lv gold">「${fit[id]}」配得上</span>` : '') + (G.Orders.on(s, id) ? '' : '<span class="lv off">没上架</span>') + (G.serves(id) > 1 ? `<span class="lv">一份料出 ${G.serves(id)} 份</span>` : '') + (G.Feast.hot(s, id) ? '<span class="lv red">鱼宴 双倍价</span>' : '') + likeTag(s, id) + (s.daily.special === id ? '<span class="lv">今日推荐</span>' : '') + staleBadge(s, id) + noviceBadge(s, id) + craftBadge(s, id);
      h += `<div class="row food${want[id] || fit[id] ? ' asked' : ''}">${ico(id, 'l')}<div>
        <div class="name">${esc(G.RECIPES[id].name)} ${price(G.menuPrice(s, id))} ${badge}</div>
        <div class="needs">${needsHtml(s, id)}</div>${P.craftHtml(s, id)}
        ${s.daily.special ? '' : `<button class="suggest" data-a="special" data-id="${id}">设为推荐</button>`}</div>
        <div class="acts">${n ? `<button class="act" data-a="make" data-id="${id}">做菜 ×${n}</button>` : `<button class="act alt" data-a="source" data-id="${id}">找食材</button>`}</div></div>`;
    }
    return h;
  }

  /** 菜单：哪些菜让客人点。 */
  function menu(s) {
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)), on = G.Orders.menu(s), now = G.Orders.list(s).length;
    const T = G.STALE, school = schooling(s);
    let h = `<div class="note">客人只点上架的菜。撤下便宜的，鱼就留着做贵的；可点得到的菜每多一种，客人多一成。<br>同一道菜一天卖过 ${T.free} 份就吃腻了：往后每多一份便宜 ${pct(T.step)}，最多便宜 ${pct(T.max)}，第二天就好。${school ? '<br>厨师只会你教过的：亲手做一锅完美的，或者做过两锅，他就学会了。' : ''}</div>
      <div class="wallet"><span>上架 ${on.length}/${ids.length} 道</span><span>有料的 ${now} 种</span><span>招客 +${Math.max(0, Math.round((G.Restaurant.appeal(s) - 1) * 100))}%</span>${school ? `<span>厨师会 ${ids.filter((id) => G.Craft.taught(s, id)).length} 道</span>` : ''}</div>${kinds(ids)}`;
    for (const id of only(ids)) {
      const up = on.includes(id);
      h += `<div class="row food${up ? '' : ' off'}">${ico(id, 'l')}<div>
        <div class="name">${esc(G.RECIPES[id].name)} ${price(G.menuPrice(s, id))} ${seasonTag(id)}${likeTag(s, id)}${s.daily.special === id ? '<span class="lv">今日推荐</span>' : ''}${staleBadge(s, id)}${noviceBadge(s, id)}</div>
        <div class="needs">${needsHtml(s, id)}${s.daily.sold[id] ? `<span class="need">今天卖了 ${s.daily.sold[id]} 份</span>` : ''}</div></div>
        <div class="acts"><button class="act ${up ? 'go' : 'alt'}" data-a="shelf" data-id="${id}" aria-pressed="${up}">${up ? '上架中' : '没上架'}</button></div></div>`;
    }
    return h;
  }

  /** 要自己种的料才做得出的菜，怎么学会；别的菜是空串。 */
  function farmHint(s, id) {
    const F = G.Farm, r = G.RECIPES[id], crop = F.ORDER.find((k) => F.CROPS[k].dish === id);
    return !r.farm ? '' : crop ? `自己种出${F.CROPS[crop].name}，收到就会` : id === F.FEAST ? `自己种地，收过 ${F.FEAST_AT} 格就会` : F.open(s) ? '' : '要有自己种的料，才试得出来';
  }
  /** 没学会的隐藏菜：只看得出主料。 */
  const clueHtml = (s, id) => G.Lab.clue(s, id).map((it) => (it ? `<span class="need">${ico(it, 's')}${esc(itemName(it))}</span>` : `<span class="need">${ico('ask', 's')}</span>`)).join('');

  function book(s) {
    const all = G.RECIPE_ORDER.filter((id) => !G.Town.unheard(s, G.RECIPES[id])), known = all.filter((id) => G.Cooking.learnt(s, id));
    let h = `<div class="note">学会了 ${known.length}/${all.length} 道。打问号的菜要自己试出来，或者听熟客讲；过节的菜在节庆台上学，外镇的菜去镇上学，海上的菜给那几盏灯送饭，他们会教；自己种的菜，收到了就想得出做法。</div>${kinds(all)}`;
    for (const id of only(all)) {
      const r = G.RECIPES[id], got = known.includes(id), can = G.Cooking.unlocked(s, id), low = got && stoveLevelFor(r.tier) > s.buildings.stove;
      h += `<div class="row food${can ? '' : ' locked'}">${ico(got ? id : 'ask', 'l')}<div>
        <div class="name">${got ? esc(r.name) + ' ' + price(G.menuPrice(s, id)) : '？？？'} ${seasonTag(id)}</div>
        <div class="needs">${got ? needsHtml(s, id) : r.fest ? `<span class="need">${G.FESTS[r.fest].name}那天，去节庆台${G.FESTS[r.fest].play}就学会</span>` : r.town === 'sea' ? '<span class="need">出海，给渔火上的人送饭，他们会教</span>' : r.town === 'run' ? '<span class="need">稀罕的鱼汛来了，抓到那条鱼就会</span>' : r.town ? `<span class="need">去${G.TOWNS[r.town].name}，跟${G.TOWNS[r.town].master.name}学</span>` : farmHint(s, id) ? `<span class="need">${farmHint(s, id)}</span>` : clueHtml(s, id)}</div></div>
        <div class="acts"><small>${can ? `做过 ${s.stats.cooked[id] || 0} 份` : low ? `灶台 ${stoveLevelFor(r.tier)} 级解锁` : got ? inTime(id) : '还没学会'}</small></div></div>`;
    }
    return h;
  }

  // ---------- 试菜 ----------
  function lab(s) {
    const mix = P.cur.mix = P.cur.mix.filter((it) => s.inv[it] > 0);
    const items = G.Lab.items(s);
    const used = mix.length >= 2 && G.Lab.tried(s, mix);
    const r = P.cur.found;
    let h = r ? `<div class="found ${r.ok ? 'good' : ''}">${ico(r.id, 'xl')}<div><b>${esc(G.RECIPES[r.id].name)}${r.fresh ? ' · 新菜！' : ''}</b><span>${esc(r.text)}</span></div></div>`
      : `<div class="note">挑两三样，各放一份下锅。配对了就学会一道新菜，还有 ${G.Lab.left(s)} 道没试出来。</div>`;
    h += '<div class="mix">';
    for (let i = 0; i < G.Lab.MAX; i++) h += mix[i] ? `<button class="cell" data-a="mix" data-id="${mix[i]}">${ico(mix[i], 'l')}<span>${esc(itemName(mix[i]))}</span></button>` : `<div class="cell empty-slot">${i < 2 ? '必放' : '可选'}</div>`;
    h += `<button class="act go" data-a="test" ${mix.length < 2 || used ? 'disabled' : ''}>${used ? '试过了' : '下锅试试'}</button></div>`;
    h += items.length ? '<div class="grid">' + items.map((it) => `<button class="cell${mix.includes(it) ? ' on' : ''}" data-a="mix" data-id="${it}">${ico(it, 'l')}<span class="n">${s.inv[it]}</span><span>${esc(itemName(it))}</span></button>`).join('') + '</div>'
      : '<div class="note">手上什么都没有。先去抓鱼，或者找货郎买点配菜。</div>';
    const left = G.Lab.todo(s);
    if (left.length) h += `<div class="sec">还没试出来的 <small>只看得出主料</small></div><div class="clues">${left.map((id) => `<div class="needs">${clueHtml(s, id)}</div>`).join('')}</div>`;
    return h;
  }

  /** 灶台上方那一行提示。 */
  function say(text) {
    const node = P.cur && P.cur.body.querySelector('.feedback');
    if (node) node.textContent = text;
  }

  /** 灶台的几页：页 -> 画这一页的函数；上头挂个 on(按钮, 数据)，返回真就算接下了。「改良」在 ui/flavor.js。 */
  const KITCHEN_TABS = (P.tabs = { known: recipes, menu, lab, book });
  /** 横着滑的那一排重画了，还停在原处；挑中的换了一个（data-on）、又在外头的，滑过去。 */
  function slide(strip, was) {
    if (!strip) return;
    if (was) strip.scrollLeft = was.scrollLeft;
    const on = was && was.dataset.on === strip.dataset.on ? null : strip.querySelector('.on');
    if (strip.dataset.on && on && (on.offsetLeft < strip.scrollLeft || on.offsetLeft + on.offsetWidth > strip.scrollLeft + strip.clientWidth)) strip.scrollLeft = on.offsetLeft - 60;
  }
  function refreshKitchen() {
    const s = G.state, strip = () => P.cur.body.querySelector('.recipes .strip'), was = strip(), at = was ? { scrollLeft: was.scrollLeft, dataset: was.dataset } : null;
    P.cur.body.querySelector('.kitchen').hidden = P.cur.tab === 'flavor';
    P.cur.body.querySelector('.kitchen').innerHTML = kitchen(s);
    P.cur.body.querySelector('.potbox').innerHTML = P.cur.tab === 'known' ? potLine(s) : '';
    P.cur.body.querySelector('.recipes').innerHTML = KITCHEN_TABS[P.cur.tab](s);
    slide(strip(), at);
    P.cur.body.querySelector('.feedback').hidden = P.cur.tab !== 'known';
    for (const b of P.cur.body.querySelectorAll('.filters button')) b.classList.toggle('selected', b.dataset.a === P.cur.tab);
    P.cur.pending = G.Cooking.pending(s);
    P.cur.slots = [...P.cur.body.querySelectorAll('[data-slot]')];
  }

  /** 灶上每帧只动进度，不打断触摸或滚动。 */
  function tick() {
    if (P.cur.pending !== G.Cooking.pending(G.state)) refreshKitchen();
    for (const node of P.cur.slots) {
      const slot = G.state.stove.slots[node.dataset.slot];
      if (!slot) continue;
      const left = Math.ceil(slot.dur - slot.t) + ' 秒', label = node.querySelector('span');
      if (label.textContent !== left) label.textContent = left;
      node.querySelector('i').style.width = Math.round(100 * slot.t / slot.dur) + '%';
    }
  }
  G.bus.on('dish:cooked', (e) => { if (P.current() === 'cook') say(itemName(e.id) + ' 已出锅！'); });

  /** 灶台打开时先说的那句话。 */
  const kitchenTip = (s) => (G.Feast.today(s) ? `今天是${G.THEMES[s.feast.theme].name}，主题菜卖双倍价`
    : G.FlavorUI.fresh(s) ? '去过外镇了。翻到「改良」，照那边的口味调一调，外地客人吃得惯就多付钱'
    : s.stats.cookedTotal < 20 ? '每天推荐一道菜，售价 +20%，点的人也多' : '同一道菜亲手做得多，越做越拿手，每锅多得几份');

  P.define('cook', {
    title: '灶台',
    tick,
    sub: () => `${G.state.buildings.stove} 级 · 等餐计时暂停`,
    render: (arg) => {
      P.cur.tab = (arg && arg.tab) || 'known';
      P.cur.hint = (arg && arg.hint) || '';
      P.cur.only = '';
      P.cur.pending = -1;
      P.cur.mix = [];
      G.FlavorUI.reset();
      return `<div class="kitchen"></div><div class="potbox"></div>
        <div class="filters"><button data-a="known">菜谱</button><button data-a="menu">菜单</button>${G.Lab.open(G.state) ? '<button data-a="lab">试菜</button>' : ''}${G.Flavor.open(G.state) ? `<button data-a="flavor">改良${G.FlavorUI.fresh(G.state) ? '<i class="hot"></i>' : ''}</button>` : ''}<button data-a="book">图鉴</button></div>
        <div class="feedback" aria-live="polite">${esc((arg && arg.note) || (P.cur.hint ? `客人说「${G.Orders.HINTS[P.cur.hint]}」，挑一道合适的` : kitchenTip(G.state)))}</div>
        <div class="recipes"></div>`;
    },
    on: (a, d) => {
      const s = G.state, tab = KITCHEN_TABS[P.cur.tab];
      if (tab.on && tab.on(a, d)) { if (P.cur && P.cur.name === 'cook') { refreshKitchen(); tick(); } return; }
      if (a === 'source') return P.seek(Object.keys(G.RECIPES[d.id].needs).find((k) => (s.inv[k] || 0) < G.RECIPES[d.id].needs[k]));
      if (a === 'make') return P.open('wok', { id: d.id });
      if (a === 'pot') {
        G.Pot.setLine(s, +d.n);
        say(+d.n ? `老汤锅给每桌备 ${d.n} 碗汤` : '老汤锅歇火了，不会自己煮汤');
      } else if (a === 'shelf') {
        if (!G.Orders.toggle(s, d.id)) G.UI.toast('菜单上总得留一道', 'warn');
      } else if (a === 'only') {
        P.cur.only = d.id;
      } else if (a === 'special') {
        G.Cooking.recommend(s, d.id);
        say(`今日推荐 · ${itemName(d.id)}，售价 +20%`);
      } else if (a === 'mix') {
        const i = P.cur.mix.indexOf(d.id);
        if (i >= 0) P.cur.mix.splice(i, 1);
        else if (P.cur.mix.length < G.Lab.MAX) P.cur.mix.push(d.id);
        else G.UI.toast('一次最多放三样');
        P.cur.found = null;
      } else if (a === 'test') {
        P.cur.found = G.Lab.test(s, P.cur.mix);
        if (P.cur.found) { P.cur.mix = []; G.bus.emit('lab:test', { ok: P.cur.found.ok, fresh: P.cur.found.fresh }); }
      } else {
        P.cur.tab = a;
        P.cur.found = null;
      }
      refreshKitchen();
      tick();
    },
  });

  // ---------- 拿手菜：两条路选一条 ----------
  const ways = (id) => Object.fromEntries(Object.entries(G.Craft.PATHS).map(([k, w]) => [k, Object.assign({ desc: G.Craft.desc(id, k) }, w)]));
  P.define('forte', {
    title: (id) => `${G.RECIPES[id].name}练到拿手了`,
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio.play('deal'),
    render: (id) => `<div class="center forte-dish">${ico(id, 'xl')}</div><div class="note center">给这道菜挑一条路子，选了不能改。</div>${P.picks(Object.keys(G.Craft.PATHS), ways(id))}`,
    on: (a, d, id) => {
      if (a !== 'pick' || P.tooSoon() || !G.Craft.choose(G.state, id, d.id)) return;
      const more = G.Craft.pending(G.state);
      if (more) P.open('forte', more); else P.close();
      G.UI.refresh();
    },
  });

  // ---------- 去弄料 ----------
  /** 这样料要怎么弄，写在按钮上的那个字。 */
  P.how = (it) => { const from = G.Town.from(G.state, it); return G.FISH[it] ? '抓' : G.FarmUI.has(G.state, it) ? '收' : from ? from.how : '买'; };
  /** 关掉面板，去弄这样东西：笼里有就去收，抓得到就去抓，配菜找货郎。 */
  P.seek = (it) => {
    if (!it) return;
    const s = G.state, from = G.Town.from(s, it), go = (act) => G.Sim.visit(G.map.objects.find((o) => o.act === act));
    if (G.Events.only(it)) return G.RunUI.seek(it);
    const far = G.FISH[it] ? G.FISH[it].town === 'sea' : it === 'pepper' && !from;           // 外海才有的；哪个镇上买得到，就去镇上
    if (far || G.Town.at === 'sea') {
      P.close();
      G.UI.toast(!far ? '先返航，回村再去找' : `${itemName(it)}在外海${G.FISH[it] ? '，追上鱼群就有' : '，送菜、捞箱子会得着'}`);
      const dock = !G.Town.at && G.map.objects.find((o) => o.act === 'build' && o.id === 'dock');
      if (dock) G.Sim.visit(dock);
      return;
    }
    if (G.Town.at) {
      P.close();
      if (!from || from.id !== G.Town.at) return G.UI.toast(from ? `${itemName(it)}要去${G.TOWNS[from.id].name}找` : `先${G.Town.by(G.Town.at).go}回村再去找`);
      const o = G.Outing.find(it);
      if (o) return G.Sim.visit(o);
      if (from.how !== '叉') return G.UI.toast(`${itemName(it)}今天${from.how}完了，明天再来`);
    } else if (G.FarmUI.has(s, it)) return G.FarmUI.seek(it);      // 自家地里熟着：哪儿也不用去
    else if (from) {                                  // 邻镇才有的：去驿站坐车
      P.close();
      G.UI.toast(`${itemName(it)}要去${G.TOWNS[from.id].name}${from.how}，先到驿站${G.Town.by(from.id).go}`);
      return go('station');
    }
    const box = G.Auto.IDS.find((id) => s.buildings[id] && G.Auto.box(s, id)[it]);
    if (G.Trap.fish(s)[it] || box) {                   // 笼里、机器的箱子里就有，去收更快
      P.close();
      G.Sim.visit(G.map.objects.find((o) => (G.Trap.fish(s)[it] ? o.act === 'trap' : o.act === 'build' && o.id === box)));
    } else if (G.FISH[it]) {
      const f = G.Fishing.nearest(G.player.x, G.player.y, Infinity, f => f.sp === it && !G.Fishing.hidden(f));
      P.close();
      if (G.tool(s).tier < G.FISH[it].tier) return G.UI.toast('请先升级渔具台', 'warn');
      if (f) G.Sim.navigate({ fish: f });
      else G.UI.toast(`${itemName(it)}出没时间 ${G.FISH[it].from}–${G.FISH[it].to} 时`);
    } else {
      const p = G.player, wild = it === G.Forage.item(s) && G.Forage.nearest(s, p.x, p.y);
      if (!wild && !G.Building.shopList(s).includes(it)) return G.FarmUI.seek(it);      // 货郎没有：看看自家地里
      P.close();
      if (wild) G.Sim.navigate({ x: wild.x * G.TILE + 8, y: wild.y * G.TILE + 8 });      // 时令料地上还有，走过去就捡
      else G.Sim.visit(G.map.objects.find((o) => o.act === 'shop'));
    }
  };
})(globalThis.G = globalThis.G || {});
