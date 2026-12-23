// 面板：从底部弹出的羊皮纸。打开时世界暂停。
// 每个面板是一份定义：{ title, sub, dialog, modal, render(arg) -> html, on(action, data, arg) }。
(function (G) {
  'use strict';

  const P = (G.Panels = {});
  const defs = {};
  let layer = null;
  let cur = null;        // { name, arg, def, shade, sheet, body, titleEl, subEl }
  let dialog = null;     // 确认框（可以叠在面板上面）

  const ico = (name, cls) => G.Icons.img(name, cls);
  const esc = (v) => G.UI.esc(v);
  const val = (v, arg) => (typeof v === 'function' ? v(arg) : v);

  P.define = (name, def) => { defs[name] = def; };
  P.isOpen = () => !!cur || !!dialog;
  P.current = () => (cur ? cur.name : null);

  function resume() {
    if (!cur && !dialog && !G.UI.titleShown() && !G.Scenes.on()) G.Sim.paused = false;
  }

  function paint() {
    if (!cur) return;
    const { def, arg } = cur;
    cur.titleEl.textContent = val(def.title, arg) || '';
    cur.subEl.textContent = val(def.sub, arg) || '';
    const keep = cur.body.scrollTop;
    cur.body.innerHTML = def.render(arg);
    cur.body.scrollTop = keep;
  }
  /** 内容变了，重画当前面板（保留滚动位置）。 */
  P.redraw = () => paint();

  function shut() {
    if (!cur) return;
    const c = cur;
    cur = null;
    G.Sim.cooking = false;
    c.shade.remove();
    c.sheet.remove();
    if (c.def.onClose) c.def.onClose(c.arg);
    resume();
  }
  /** 关掉当前面板。正忙着的（锅还没离火）关不掉。 */
  P.close = () => { if (cur && !(cur.def.locked && cur.def.locked())) shut(); };

  P.open = (name, arg) => {
    const def = defs[name];
    if (!def) { G.UI.toast('这个还没开放'); return; }
    shut();
    G.Sim.paused = true;
    G.Sim.cooking = name === 'cook' || name === 'wok';
    const shade = G.UI.node('<div class="shade"></div>');
    const sheet = G.UI.node(`
      <div class="sheet${def.dialog ? ' dialog' : ''} ${def.cls || ''}" role="dialog" aria-modal="true">
        <div class="head"><span class="title"></span><span class="sub"></span>${def.modal ? '' : '<button class="x" aria-label="关闭">×</button>'}</div>
        <div class="body"></div>
      </div>`);
    cur = { name, arg, def, shade, sheet, at: performance.now(), body: sheet.querySelector('.body'), titleEl: sheet.querySelector('.title'), subEl: sheet.querySelector('.sub') };
    // 动作键一按下就开面板，同一下的 click 会落在刚弹出来的面板上：手指重新按过才算数
    const c = cur, stray = (e) => e.isTrusted && e.detail > 0 && !c.pressed, close = (e) => { if (!stray(e)) P.close(); };
    for (const n of [shade, sheet]) n.addEventListener('pointerdown', () => { c.pressed = true; }, true);
    if (!def.modal) {
      shade.addEventListener('click', close);
      sheet.querySelector('.x').addEventListener('click', close);
    }
    cur.body.addEventListener('click', (e) => {
      if (stray(e)) return;
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled || !cur) return;
      if (G.Audio) G.Audio.play('tap');
      if (def.on) def.on(b.dataset.a, b.dataset, cur.arg);
    });
    layer.appendChild(shade);
    layer.appendChild(sheet);
    paint();
    if (def.onOpen) def.onOpen(cur.body, arg);
    P.tick();
  };

  /** 确认框。opts: { title, text（可以用 \n 换行）, yes, no, onYes, onNo, danger } */
  P.confirm = (opts) => {
    if (dialog) dialog.close();
    G.Sim.paused = true;
    const shade = G.UI.node('<div class="shade"></div>');
    const sheet = G.UI.node(`
      <div class="sheet dialog" role="alertdialog" aria-modal="true">
        <div class="head"><span class="title">${esc(opts.title || '确认')}</span></div>
        <div class="body">
          <div class="ask">${String(opts.text || '').split('\n').map(esc).join('<br>')}</div>
          <div class="btns">
            <button class="act alt" data-a="no">${esc(opts.no || '取消')}</button>
            <button class="act${opts.danger === false ? ' go' : ''}" data-a="yes">${esc(opts.yes || '确定')}</button>
          </div>
        </div>
      </div>`);
    const close = () => { shade.remove(); sheet.remove(); dialog = null; resume(); };
    dialog = { close };
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      close();
      if (G.Audio) G.Audio.play('tap');
      if (b.dataset.a === 'yes' && opts.onYes) opts.onYes();
      if (b.dataset.a === 'no' && opts.onNo) opts.onNo();
    });
    layer.appendChild(shade);
    layer.appendChild(sheet);
  };

  P.init = (root) => {
    layer = root;
    G.bus.on('dish:cooked', e => {
      if (cur?.name === 'cook') say(itemName(e.id) + ' 已出锅！');
    });
  };

  // ---------- 小零件 ----------
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : G.RECIPES[id] ? G.RECIPES[id].name : id);
  const cell = (id, n, cls) => `<div class="cell ${cls || ''}">${ico(id, 'l')}<span class="n">${n}</span><span>${esc(itemName(id))}</span></div>`;
  P.cell = cell;
  P.itemName = itemName;
  const price = (n) => `<span class="price">${ico('coin', 's')}${n}</span>`;
  P.price = price;

  /** 钟点：9.3 → 9:18。 */
  const hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const pct = (x) => Math.round(x * 100) + '%';

  /** 花费一览：金币、木头、石头，够不够用颜色区分。 */
  P.costHtml = (cost) => {
    const s = G.state;
    const part = (icon, need, have) => (need ? `<span class="need ${have >= need ? 'ok' : 'lack'}">${ico(icon, 's')}${need}</span>` : '');
    return part('coin', cost.coins, s.coins) + part('wood', cost.wood, s.wood) + part('stone', cost.stone, s.stone);
  };

  // ---------- 灶台 ----------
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
      else for (const id of G.RECIPE_ORDER) if (G.Orders.match(t.hint, id)) fit[id] = G.Orders.HINTS[t.hint];
    }
    return { n, fit };
  }
  const SEASON = { autumn: '秋天', winter: '冬天', spring: '春天', summer: '夏天' };
  /** 会不会做：隐藏菜要试出来，节日菜要在节庆台上学，当地菜要去镇上学。应不应季另算。 */
  const learnt = (s, id) => !(G.RECIPES[id].hidden || G.RECIPES[id].fest || G.RECIPES[id].town) || !!s.known[id];
  /** 时令菜、节日菜、节气菜什么时候才有；平常的菜是空串。 */
  const inTime = (id) => { const r = G.RECIPES[id]; return r.season ? SEASON[r.season] + '才有' : r.fest ? `${G.FESTS[r.fest].name}前后才有` : r.term ? `${G.Year.TERMS[r.term - 1]}前后才有` : ''; };
  const seasonTag = (id) => { const r = G.RECIPES[id]; return G.Terms.off(G.state, id) === 0 ? `<span class="lv red">今天${G.Year.term(G.state)}</span>` : r.term && !r.season ? `<span class="lv leaf">${G.Year.TERMS[r.term - 1]}</span>` : r.season ? '<span class="lv leaf">时令</span>' : r.fest ? '<span class="lv leaf">应节</span>' : r.town ? `<span class="lv leaf">${G.Town.name(r.town)}</span>` : ''; };
  const needsHtml = (s, id) => {
    const r = G.RECIPES[id];
    return Object.keys(r.needs).map((it) => {
      const have = s.inv[it] || 0;
      return `<span class="need ${have >= r.needs[it] ? 'ok' : 'lack'}">${ico(it, 's')}${esc(itemName(it))} ${have}/${r.needs[it]}</span>`;
    }).join('');
  };

  /** 今天大家都爱点的菜。 */
  const likeTag = (s, id) => (G.Crowd.likes(s, id) ? '<span class="lv red">今天爱点</span>' : '');
  /** 会做的菜：有人点的排最前，再是合随口点那几位的、鱼宴的主题菜、别的料齐的，最后是缺料的。 */
  function recipes(s) {
    const { n: want, fit } = asked(s), hot = cur.hint;
    const rank = (id) => (!G.Cooking.wokMax(s, id) ? (want[id] ? 4 : 5) : hot ? (G.Orders.match(hot, id) ? 0 : 3) : want[id] ? 0 : fit[id] ? 1 : G.Terms.off(s, id) === 0 ? 1.5 : G.Feast.hot(s, id) ? 2 : 3);
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)).sort((a, b) => rank(a) - rank(b));
    let h = '';
    for (const id of ids) {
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
      <div class="wallet"><span>上架 ${on.length}/${ids.length} 道</span><span>有料的 ${now} 种</span><span>招客 +${Math.max(0, Math.round((G.Restaurant.appeal(s) - 1) * 100))}%</span>${school ? `<span>厨师会 ${ids.filter((id) => G.Craft.taught(s, id)).length} 道</span>` : ''}</div>`;
    for (const id of ids) {
      const up = on.includes(id);
      h += `<div class="row food${up ? '' : ' off'}">${ico(id, 'l')}<div>
        <div class="name">${esc(G.RECIPES[id].name)} ${price(G.menuPrice(s, id))} ${seasonTag(id)}${likeTag(s, id)}${s.daily.special === id ? '<span class="lv">今日推荐</span>' : ''}${staleBadge(s, id)}${noviceBadge(s, id)}</div>
        <div class="needs">${needsHtml(s, id)}${s.daily.sold[id] ? `<span class="need">今天卖了 ${s.daily.sold[id]} 份</span>` : ''}</div></div>
        <div class="acts"><button class="act ${up ? 'go' : 'alt'}" data-a="shelf" data-id="${id}" aria-pressed="${up}">${up ? '上架中' : '没上架'}</button></div></div>`;
    }
    return h;
  }

  /** 没学会的隐藏菜：只看得出主料。 */
  const clueHtml = (s, id) => G.Lab.clue(s, id).map((it) => (it ? `<span class="need">${ico(it, 's')}${esc(itemName(it))}</span>` : `<span class="need">${ico('ask', 's')}</span>`)).join('');

  function book(s) {
    const known = G.RECIPE_ORDER.filter((id) => learnt(s, id));
    let h = `<div class="note">学会了 ${known.length}/${G.RECIPE_ORDER.length} 道。打问号的菜要自己试出来，或者听熟客讲；过节的菜在节庆台上学，邻镇的菜去镇上学，海上的菜给那几盏灯送饭，他们会教。</div>`;
    for (const id of G.RECIPE_ORDER) {
      const r = G.RECIPES[id], got = known.includes(id), can = G.Cooking.unlocked(s, id), low = got && stoveLevelFor(r.tier) > s.buildings.stove;
      h += `<div class="row food${can ? '' : ' locked'}">${ico(got ? id : 'ask', 'l')}<div>
        <div class="name">${got ? esc(r.name) + ' ' + price(G.menuPrice(s, id)) : '？？？'} ${seasonTag(id)}</div>
        <div class="needs">${got ? needsHtml(s, id) : r.fest ? `<span class="need">${G.FESTS[r.fest].name}那天，去节庆台${G.FESTS[r.fest].play}就学会</span>` : r.town === 'sea' ? '<span class="need">出海，给渔火上的人送饭，他们会教</span>' : r.town ? `<span class="need">去${G.TOWNS[r.town].name}，跟${G.TOWNS[r.town].master.name}学</span>` : clueHtml(s, id)}</div></div>
        <div class="acts"><small>${can ? `做过 ${s.stats.cooked[id] || 0} 份` : low ? `灶台 ${stoveLevelFor(r.tier)} 级解锁` : got ? inTime(id) : '还没学会'}</small></div></div>`;
    }
    return h;
  }

  // ---------- 试菜 ----------
  function lab(s) {
    const mix = cur.mix = cur.mix.filter((it) => s.inv[it] > 0);
    const items = G.Lab.items(s);
    const used = mix.length >= 2 && G.Lab.tried(s, mix);
    const r = cur.found;
    let h = r ? `<div class="found ${r.ok ? 'good' : ''}">${ico(r.id, 'xl')}<div><b>${esc(G.RECIPES[r.id].name)}${r.fresh ? ' · 新菜！' : ''}</b><span>${esc(r.text)}</span></div></div>`
      : `<div class="note">挑两三样，各放一份下锅。配对了就学会一道新菜，还有 ${G.Lab.left(s)} 道没试出来。</div>`;
    h += '<div class="mix">';
    for (let i = 0; i < G.Lab.MAX; i++) h += mix[i] ? `<button class="cell" data-a="mix" data-id="${mix[i]}">${ico(mix[i], 'l')}<span>${esc(itemName(mix[i]))}</span></button>` : `<div class="cell empty-slot">${i < 2 ? '必放' : '可选'}</div>`;
    h += `<button class="act go" data-a="test" ${mix.length < 2 || used ? 'disabled' : ''}>${used ? '试过了' : '下锅试试'}</button></div>`;
    h += items.length ? '<div class="grid">' + items.map((it) => `<button class="cell${mix.includes(it) ? ' on' : ''}" data-a="mix" data-id="${it}">${ico(it, 'l')}<span class="n">${s.inv[it]}</span><span>${esc(itemName(it))}</span></button>`).join('') + '</div>'
      : '<div class="note">手上什么都没有。先去抓鱼，或者找货郎买点配菜。</div>';
    const left = G.Lab.ids.filter((id) => !s.known[id]);
    if (left.length) h += `<div class="sec">还没试出来的 <small>只看得出主料</small></div><div class="clues">${left.map((id) => `<div class="needs">${clueHtml(s, id)}</div>`).join('')}</div>`;
    return h;
  }

  /** 灶台上方那一行提示。 */
  function say(text) {
    const node = cur && cur.body.querySelector('.feedback');
    if (node) node.textContent = text;
  }

  /** 灶台的几页：页 -> 画这一页的函数；上头挂个 on(按钮, 数据)，返回真就算接下了。「改良」在 flavorui.js。 */
  const KITCHEN_TABS = (P.tabs = { known: recipes, menu, lab, book });
  function refreshKitchen() {
    const s = G.state, strip = cur.body.querySelector('.recipes .strip'), sx = strip ? strip.scrollLeft : 0;
    cur.body.querySelector('.kitchen').hidden = cur.tab === 'flavor';
    cur.body.querySelector('.kitchen').innerHTML = kitchen(s);
    cur.body.querySelector('.potbox').innerHTML = cur.tab === 'known' ? potLine(s) : '';
    cur.body.querySelector('.recipes').innerHTML = KITCHEN_TABS[cur.tab](s);
    if (sx) { const now = cur.body.querySelector('.recipes .strip'); if (now) now.scrollLeft = sx; }
    cur.body.querySelector('.feedback').hidden = cur.tab !== 'known';
    for (const b of cur.body.querySelectorAll('.filters button')) b.classList.toggle('selected', b.dataset.a === cur.tab);
    cur.pending = G.Cooking.pending(s);
    cur.slots = [...cur.body.querySelectorAll('[data-slot]')];
  }

  P.tick = () => {
    if (cur?.name !== 'cook') return;
    if (cur.pending !== G.Cooking.pending(G.state)) refreshKitchen();
    for (const node of cur.slots) {
      const slot = G.state.stove.slots[node.dataset.slot];
      if (!slot) continue;
      const left = Math.ceil(slot.dur - slot.t) + ' 秒';
      const label = node.querySelector('span');
      if (label.textContent !== left) label.textContent = left;
      node.querySelector('i').style.width = Math.round(100 * slot.t / slot.dur) + '%';
    }
  };

  function source(id) {
    const needs = G.RECIPES[id].needs, it = Object.keys(needs).find((k) => (G.state.inv[k] || 0) < needs[k]);
    if (it) seek(it);
  }
  /** 关掉面板，去弄这样东西：笼里有就去收，抓得到就去抓，配菜找货郎。 */
  P.seek = seek;
  function seek(it) {
    const s = G.state, town = G.Town.IDS.find((id) => G.TOWNS[id].fish === it || G.TOWNS[id].goods[it]), go = (act) => G.Sim.visit(G.map.objects.find((o) => o.act === act));
    const far = G.FISH[it] ? G.FISH[it].town === 'sea' : it === 'pepper';                    // 外海才有的
    if (far || G.Town.at === 'sea') {
      P.close();
      G.UI.toast(!far ? '先返航，回村再去找' : `${itemName(it)}在外海${G.FISH[it] ? '，追上鱼群就有' : '，送菜、捞箱子会得着'}`);
      const dock = !G.Town.at && G.map.objects.find((o) => o.act === 'build' && o.id === 'dock');
      if (dock) G.Sim.visit(dock);
      return;
    }
    if (G.Town.at) {
      P.close();
      if (town !== G.Town.at) return G.UI.toast(town ? `${itemName(it)}要去${G.TOWNS[town].name}找` : '先坐车回村再去找');
      if (!G.FISH[it]) return go('market');
    } else if (town && (G.FISH[it] || !G.Town.traded(s, it))) {      // 邻镇才有的：去驿站坐车
      P.close();
      G.UI.toast(`${itemName(it)}要去${G.TOWNS[town].name}${G.FISH[it] ? '叉' : '买'}，先到驿站坐车`);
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
      P.close();
      if (wild) G.Sim.navigate({ x: wild.x * G.TILE + 8, y: wild.y * G.TILE + 8 });      // 时令料地上还有，走过去就捡
      else G.Sim.visit(G.map.objects.find((o) => o.act === 'shop'));
    }
  }

  /** 灶台打开时先说的那句话。 */
  const kitchenTip = (s) => (G.Feast.today(s) ? `今天是${G.THEMES[s.feast.theme].name}，主题菜卖双倍价`
    : G.FlavorUI.fresh(s) ? '去过外镇了。翻到「改良」，照那边的口味加点料，外地客人吃得惯就多付钱'
    : s.stats.cookedTotal < 20 ? '每天推荐一道菜，售价 +20%，点的人也多' : '同一道菜亲手做得多，越做越拿手，每锅多得几份');

  P.define('cook', {
    title: '灶台',
    sub: () => `${G.state.buildings.stove} 级 · 等餐计时暂停`,
    render: (arg) => {
      cur.tab = (arg && arg.tab) || 'known';
      cur.hint = (arg && arg.hint) || '';
      cur.pending = -1;
      cur.mix = [];
      G.FlavorUI.reset();
      return `<div class="kitchen"></div><div class="potbox"></div>
        <div class="filters"><button data-a="known">菜谱</button><button data-a="menu">菜单</button>${G.Lab.open(G.state) ? '<button data-a="lab">试菜</button>' : ''}${G.Flavor.open(G.state) ? `<button data-a="flavor">改良${G.FlavorUI.fresh(G.state) ? '<i class="hot"></i>' : ''}</button>` : ''}<button data-a="book">图鉴</button></div>
        <div class="feedback" aria-live="polite">${esc((arg && arg.note) || (cur.hint ? `客人说「${G.Orders.HINTS[cur.hint]}」，挑一道合适的` : kitchenTip(G.state)))}</div>
        <div class="recipes"></div>`;
    },
    on: (a, d) => {
      const s = G.state, tab = KITCHEN_TABS[cur.tab];
      if (tab.on && tab.on(a, d)) { if (cur && cur.name === 'cook') { refreshKitchen(); P.tick(); } return; }
      if (a === 'source') return source(d.id);
      if (a === 'make') return P.open('wok', { id: d.id });
      if (a === 'pot') {
        G.Pot.setLine(s, +d.n);
        say(+d.n ? `老汤锅给每桌备 ${d.n} 碗汤` : '老汤锅歇火了，不会自己煮汤');
      } else if (a === 'shelf') {
        if (!G.Orders.toggle(s, d.id)) G.UI.toast('菜单上总得留一道', 'warn');
      } else if (a === 'special') {
        G.Cooking.recommend(s, d.id);
        say(`今日推荐 · ${itemName(d.id)}，售价 +20%`);
      } else if (a === 'mix') {
        const i = cur.mix.indexOf(d.id);
        if (i >= 0) cur.mix.splice(i, 1);
        else if (cur.mix.length < G.Lab.MAX) cur.mix.push(d.id);
        else G.UI.toast('一次最多放三样');
        cur.found = null;
      } else if (a === 'test') {
        cur.found = G.Lab.test(s, cur.mix);
        if (cur.found) { cur.mix = []; G.bus.emit('lab:test', { ok: cur.found.ok, fresh: cur.found.fresh }); }
      } else {
        cur.tab = a;
        cur.found = null;
      }
      refreshKitchen();
      P.tick();
    },
  });

  // ---------- 背包 ----------
  const line = (icon, name, desc, right) => `<div class="row">${ico(icon, 'l')}<div><div class="name">${esc(name)}</div><div class="desc">${esc(desc)}</div></div><span class="acts">${right || ''}</span></div>`;
  /** 熟客说的话，一句一行。 */
  const said = (lines) => lines.map((t) => `<span>${G.UI.phrases(t)}</span>`).join('');
  const WHERE = { oasis: '月牙镇的泉里', ice: '云顶镇的冰湖', river_shallow: '浅河', river_deep: '深河', beach: '沙滩', sea_shallow: '近海', sea_deep: '深海', sea_far: '远海' };

  const STAPLE = { veg: 1, rice: 1, spice: 1 };              // 常年要用的配菜，手上没有也列着
  // 今天的东西从哪来（state.daily.log 的来源）
  const FROM = { hand: ['basket', '自己抓'], fisher: ['spear', '渔夫'], trap: ['trap', '鱼笼'], wheel: ['wheel', '水车'], net: ['net', '起网机'], laborer: ['axe', '杂工'], lumber: ['lumber', '伐木风车'], quarry: ['quarry', '采石吊架'], garden: ['veg', '菜园'], wild: ['leaf', '路边捡'], bazaar: ['market', '大集买的'], sea: ['sloop', '出海'] };
  /** 今天进账：谁带回来多少，一样一条，长短照件数。 */
  function sources(s) {
    const log = s.daily.log, ids = Object.keys(FROM).filter((k) => log[k]).sort((a, b) => log[b] - log[a]);
    if (!ids.length) return '';
    return `<div class="sec">今天的东西从哪来</div><div class="from">${ids.map((k) => `<span>${ico(FROM[k][0], 's')}${FROM[k][1]}</span><div class="bar"><i style="width:${Math.max(4, Math.round((100 * log[k]) / log[ids[0]]))}%"></i></div><b>${log[k]}</b>`).join('')}</div>`;
  }
  /** 鱼篓怎么还能更大：头一座没到顶的仓库。 */
  function roomier(s) {
    const id = G.STORE_IDS.find((q) => s.buildings[q] < G.BUILDINGS[q].max), name = id && G.buildingName(id);
    return id ? `，${s.buildings[id] ? `${name}升级` : `盖${name}`}能装更多` : '';
  }
  const BAG_TABS = {
    bag: ['背包', (s) => {
      const fish = Object.keys(G.ITEMS).filter((id) => G.ITEMS[id].kind === 'fish' && (s.inv[id] || 0) > 0);
      const tool = G.tool(s), pack = G.Town.haul(), mine = Object.keys(pack), sea = G.Town.at === 'sea';
      let h = !G.Town.at ? '' : `<div class="sec">${sea ? '船上的 <small>返航' : '背在身上的 <small>回村'}就放进鱼篓</small></div>${mine.length ? `<div class="grid">${mine.map((id) => cell(id, pack[id])).join('')}</div>` : `<div class="note">${sea ? '还空着。追上鱼群、捞起漂箱，都收在这儿。' : '还空着手。水里能叉鱼，市集上能买料。'}</div>`}`;
      h += `<div class="sec">${G.Town.at ? '家里的' : ''}鱼篓 <small>${G.fishCount(s)}/${G.fishCap(s)}${roomier(s)}</small></div>`;
      h += fish.length ? `<div class="grid">${fish.map((id) => cell(id, s.inv[id])).join('')}</div>` : '<div class="note">空空的。走到水边，点圈里的鱼就能抓。</div>';
      h += sources(s);
      h += '<div class="sec">配菜 <small>货郎那里买，菜园长蔬菜，时令料在村里捡</small></div><div class="grid">';
      for (const id of Object.keys(G.ITEMS)) if (G.ITEMS[id].kind === 'side' && (STAPLE[id] || s.inv[id] > 0)) h += cell(id, s.inv[id] || 0, (s.inv[id] || 0) > 0 ? '' : 'dim');
      h += '</div>';
      const ready = G.DISH_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
      h += '<div class="sec">出餐台上的菜</div>';
      h += ready.length ? `<div class="grid">${ready.map((id) => cell(id, s.dishes[id], s.fine[id] ? 'fine' : '')).join('')}</div>` : '<div class="note">空着。客人点了菜，去灶台现做。</div>';
      h += '<div class="sec">渔具</div>' + line(tool.hand ? 'hand' : 'spear', tool.name, `够得着 ${tool.range} 格${tool.hand ? '，只抓得住小鱼小虾和蟹贝。建渔具台就有鱼叉' : tool.pierce > 1 ? '，一叉能中两条' : ''}`);
      if (!G.Wear.why(s)) {
        const suit = G.CLOTHES[s.bazaar.wear], hat = G.HATS[s.wear.hat];
        h += '<div class="sec">身上穿的</div>' + line(suit ? 'suit_' + s.bazaar.wear : 'dress', (suit ? suit.name : '平常那身') + (hat ? `，戴${hat.name}` : ''), G.Wear.fit(s) || '穿戴应景，小费多一成', '<button class="act alt" data-a="open" data-id="wear">换一身</button>');
      }
      h += '<div class="sec">街灯颜色</div><div class="filters">';
      for (const [id, name] of Object.entries({ gold: '暖黄', red: '朱红', jade: '青玉' })) h += `<button data-a="lantern" data-id="${id}" class="${s.lantern === id ? 'selected' : ''}">${name}</button>`;
      return h + '</div>';
    }],
    perks: ['锦囊', (s) => {
      const live = G.Cards.live(s), mine = Object.keys(s.perks), next = G.Perks.next(s);
      let h = `<div class="sec">签 <small>见过 ${G.Cards.album(s).filter((q) => q.seen).length}/${Object.keys(G.CARDS).length} 种</small></div>`;
      h += live.map((q) => line(G.CARDS[q.id].icon, G.CARDS[q.id].name, `${G.CARDS[q.id].desc}。${q.text}`)).join('') || '<div class="note">眼下没有管着用的签。</div>';
      h += `<button class="act wide${s.lots ? '' : ' alt'}" data-a="open" data-id="cards">${s.lots ? `手里有 ${s.lots} 支签 · 抽一支` : '签从哪来'}</button>`;
      h += `<div class="sec">锦囊 <small>${next ? `再接待 ${next} 位，抽下一个` : ''}</small></div>`;
      if (G.Perks.pending(s)) h += `<button class="act wide" data-a="open" data-id="perk">抽锦囊（${G.Perks.pending(s)} 次）</button>`;
      h += mine.length ? mine.map((id) => line(G.PERKS[id].icon, G.PERKS[id].name, G.PERKS[id].desc)).join('') : '<div class="note">还没有。接待第一位客人就能抽，三张里选一张，永久有效。</div>';
      return h;
    }],
    fish: ['鱼册', (s) => {
      const ids = Object.keys(G.FISH), met = ids.filter((id) => s.stats.caught[id]);
      let h = `<div class="note">抓到过 ${met.length}/${ids.length} 种。闪着光的是大个头，抓住了要拉一会儿，一条顶三条。</div><div class="fishbook">`;
      for (const id of ids) {
        const d = G.FISH[id], n = s.stats.caught[id] || 0;
        const lines = [d.zones.map((z) => WHERE[z]).join('、') || G.SeaLore.WHERE[id], d.to < 24 || d.from > 6 ? `${d.from}–${d.to} 点` : '全天'];
        if (n) lines.push(`最大 ${s.records[id] || d.cm} 厘米`, `抓过 ${n} 条`);
        else lines.push(d.town === 'sea' ? '开船去捞' : d.tier ? `渔具 ${d.tier} 级` : '徒手能抓');
        h += `<div class="fishcard${n ? '' : ' unmet'}">${ico(id, 'xl')}<b>${n ? esc(d.name) : '？？？'}</b>${lines.map((t) => `<span>${t}</span>`).join('')}</div>`;
      }
      return h + '</div>';
    }],
    friends: ['熟客', (s) => {
      let h = '<div class="note">他们隔三差五会来。吃高兴了，打烊后会跟你讲点心事，再留样东西。</div>';
      for (const g of G.REGULARS) {
        const at = s.story[g.name] || 0, wait = G.Evening.nextIn(s, g), n = s.regulars[g.name] || 0;
        h += `<div class="person"><div class="who"><img class="face" src="${face({ look: g.seed })}" alt="" draggable="false">
          <div><div class="name">${esc(g.name)} <span class="lv${n ? '' : ' off'}">来过 ${n} 次</span></div>
          <div class="desc">${wait ? `再来 ${wait} 次，就会讲讲「${esc(g.chapters[at].title)}」` : '心事都讲给你听了'}</div></div></div>`;
        for (const ch of g.chapters.slice(0, at)) h += `<div class="tale"><b>${esc(ch.title)}</b>${said(ch.lines)}</div>`;
        h += '</div>';
      }
      const cats = G.Cats.all(s);
      h += `<div class="person"><div class="who"><img class="face cat" src="${G.Extras.cat('front').toDataURL()}" alt="" draggable="false">
        <div><div class="name">${cats.length ? '猫一家' : '馋猫'} <span class="lv${cats.length ? '' : ' off'}">${cats.length ? `${cats.length} 只` : `喂过 ${s.cat.fed} 次`}</span></div>
        <div class="desc">${cats.length ? cats.map((c) => esc(c.name)).join('、') : `常来偷吃。喂够 ${G.Events.CAT_TAME} 次，它就跟你回家`}</div></div>${cats.length ? '<button class="act" data-a="open" data-id="cats">去看看</button>' : ''}</div></div>`;
      return h;
    }],
  };

  P.define('bag', {
    title: (arg) => BAG_TABS[cur.tab || (arg && arg.tab) || 'bag'][0],
    render: (arg) => {
      cur.tab = cur.tab || (arg && arg.tab) || 'bag';
      return `<div class="filters top-tabs">${Object.keys(BAG_TABS).map((k) => `<button data-a="tab" data-id="${k}" class="${k === cur.tab ? 'selected' : ''}">${BAG_TABS[k][0]}</button>`).join('')}</div>${BAG_TABS[cur.tab][1](G.state)}`;
    },
    on: (a, d) => {
      if (a === 'open') { P.open(d.id); return; }
      if (a === 'lantern') G.state.lantern = d.id;
      if (a === 'tab') { cur.tab = d.id; cur.body.scrollTop = 0; }
      P.redraw();
    },
  });

  // ---------- 睡觉 ----------
  P.define('sleep', {
    title: '小屋',
    dialog: true,
    render: () => {
      const s = G.state;
      if (G.Tale.due(s)) return `<div class="stars-row">${ico('lantern', 'xl')}</div>
        <div class="ask center">${G.UI.phrases('中秋了，他今晚就到。先别睡，去渡口等他。')}</div>
        <div class="btns"><button class="act alt" data-a="no">再等等</button><button class="act go" data-a="yes">去渡口</button></div>`;
      return `<div class="stars-row">${ico('bed', 'xl')}</div>
        <div>现在是${G.fmtTime(s.clock)}。${s.open ? '店还开着门呢，' : s.clock < 20 ? '天还早，' : ''}睡觉会直接结束今天。没卖完的菜和鱼都会留到明天。</div>
        <div class="note">${s.clock <= G.Home.REST_BY ? `现在睡，能睡足：明天${G.Decor.restText(s)}。` : `${hm(G.Home.REST_BY)} 以前睡下，第二天${G.Decor.restText(s)}。`}</div>
        <div class="btns"><button class="act alt" data-a="no">再等等</button><button class="act go" data-a="yes">睡觉</button></div>`;
    },
    on: (a) => {
      P.close();
      if (a === 'yes') G.Sim.sleep();
    },
  });

  // ---------- 桌上的信 ----------
  // 参数里有 i 是翻看收着的第 i 封，没有就是今早新到的那封。
  const kept = (arg) => !!arg && arg.i != null;
  const theLetter = (arg) => (kept(arg) ? G.Tale.letter(G.state, arg.i) : G.Tale.mail(G.state));
  P.define('letter', {
    title: (arg) => (kept(arg) ? '收着的信' : '桌上的信'),
    sub: (arg) => { const m = theLetter(arg); return `${m.term} · ${m.where}`; },
    dialog: true,
    cls: 'letter-sheet',
    onOpen: () => G.Audio && G.Audio.play('deal'),
    render: (arg) => {
      const m = theLetter(arg), n = G.state.tale.read;
      const paper = `<div class="letter">${m.lines.map((t) => `<p>${esc(t)}</p>`).join('')}<b>${G.Story.HIM}</b></div>`;
      if (kept(arg)) return `${paper}${m.said ? `<div class="note">回了他一句：${esc(m.said)}</div>` : ''}
        <div class="btns"><button class="act alt" data-a="turn" data-i="${m.i - 1}" ${m.i > 0 ? '' : 'disabled'}>上一封</button>
        <button class="act alt" data-a="turn" data-i="${m.i + 1}" ${m.i + 1 < n ? '' : 'disabled'}>下一封</button><button class="act go" data-a="ok">收好</button></div>`;
      return `${paper}${m.gift ? `<div class="enclosed">随信寄来：${ico(m.gift.icon)}${esc(m.gift.text)}</div>` : ''}
        ${m.replies.length ? `<div class="note center wide-only">回他一句：</div><div class="btns replies">${m.replies.map((t, i) => `<button class="act alt" data-a="reply" data-i="${i}">${G.UI.phrases(t)}</button>`).join('')}</div>`
    : '<div class="btns"><button class="act wide go" data-a="reply" data-i="0">收好</button></div>'}`;
    },
    on: (a, d, arg) => {
      if (a === 'turn') { arg.i = +d.i; cur.body.scrollTop = 0; P.redraw(); return; }
      if (a === 'reply') { if (tooSoon()) return; G.Tale.read(G.state, +d.i); }
      P.close();
      G.UI.refresh();
    },
  });

  // ---------- 捎话的客人 ----------
  const speaker = (v, name) => `<div class="story"><img class="face" src="${face({ look: v.seed })}" alt="" draggable="false"><div>${name ? `<b>${esc(name)}</b>` : ''}
          <p>${said(v.lines)}</p><span class="gift">${ico(v.gift.icon)}${esc(v.gift.text)}</span></div></div>`;
  P.define('visit', {
    title: (v) => v.name,
    sub: () => '留了几句话',
    dialog: true,
    onOpen: () => G.Audio && G.Audio.play('wish'),
    render: (v) => `${speaker(v)}<div class="btns"><button class="act wide go" data-a="ok">收下</button></div>`,
    on: () => P.close(),
  });

  // ---------- 墙上那串灯：心愿单 ----------
  const bulbs = {};
  const bulb = (on) => { on = !!on; if (!bulbs[on]) bulbs[on] = G.Extras.bulb(on).toDataURL(); return `<img class="bulb" src="${bulbs[on]}" alt="" draggable="false">`; };
  const NIGHT = ['meet', 'walk', 'feast'];
  P.define('hopes', {
    title: '心愿单',
    sub: () => `亮了 ${G.Tale.count(G.state)}/${G.Story.HOPES.length} 盏`,
    onOpen: () => { G.state.flags.hopes = true; },
    render: () => {
      const s = G.state;
      return `<div class="note">${s.tale.home ? '等他回来那一年写下的。没做完的，接着慢慢做。' : '他回来之前想做好的事。做成一桩，墙上亮一盏灯，夜里河上也多一盏，客人寻着灯来。'}</div>
        ${G.Tale.hopes(s).map((h) => `<div class="hope${h.day ? ' on' : ''}">${bulb(h.day)}<div><b>${esc(h.text)}</b><span>${h.day ? `第 ${h.day} 天，${G.Year.term(s, h.day)}，做成了` : esc(h.how)}</span></div>
          ${h.day ? '' : `<em>${h.at ? `${h.at[0]}/${h.at[1]}` : ''}${price(h.coins)}</em>`}</div>`).join('')}
        ${s.tale.home ? '<div class="btns"><button class="act wide alt" data-a="again">再看一遍他回来那晚</button></div>' : ''}`;
    },
    on: (a) => { if (a === 'again') { P.close(); G.Scenes.again(NIGHT); } },
  });

  // ---------- 他回来了：这一年 ----------
  const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const most = (o) => Object.keys(o).sort((a, b) => o[b] - o[a])[0];
  P.define('year', {
    title: '这一年',
    sub: () => `第 ${G.state.day} 天 · ${G.Year.term(G.state)}`,
    dialog: true,
    modal: true,
    cls: 'sum-sheet',
    render: () => {
      const s = G.state, n = G.Tale.count(s), dish = most(s.stats.cooked), big = most(s.records), lv = s.buildings.restaurant;
      return `<div class="lamps">${G.Tale.hopes(s).map((h) => bulb(h.day)).join('')}</div>
        <div class="ask center">${G.UI.phrases(n === G.Story.HOPES.length ? '十二盏灯，一盏不落，全亮着。' : n ? `墙上亮着 ${n} 盏灯，河上也是。` : '灯还没亮过。不要紧，人回来了。')}</div>
        <div class="tiles">${tile('招待过', `${s.stats.served} 位客人`)}${tile('最拿手', dish ? `${ico(dish)}${esc(itemName(dish))}` : '—')}
        ${tile('抓过', `${total(s.stats.caught)} 条鱼`)}${tile('最大一条', big ? `${ico(big)}${s.records[big]} 厘米` : '—')}
        ${tile('小馆', `${lv} 级`)}${tile('街坊', `${s.residents.length} 位`)}</div>
        <div class="note">${G.UI.phrases('日子还接着过。每天傍晚，他从学里回来，给你点灯。')}</div>
        <div class="btns"><button class="act alt" data-a="again">再看一遍</button><button class="act go" data-a="ok">接着过日子</button></div>`;
    },
    on: (a) => {
      if (tooSoon()) return;
      P.close();
      G.UI.refresh();
      if (a === 'again') G.Scenes.again(NIGHT);
    },
  });

  // ---------- 桌上的条子：订桌 ----------
  const bookTime = (at) => (at < 15 ? `中午 ${at} 点` : `傍晚 ${at - 12} 点`);
  P.define('book', {
    title: '桌上的条子',
    sub: () => '有人想订桌',
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio && G.Audio.play('deal'),
    render: () => {
      const s = G.state;
      return `<div class="note center wide-only">${G.UI.phrases('挑一张接下，到点他们就来。菜都端上了，另给谢礼。')}</div>
        <div class="picks n2">${G.Booking.offer(s).map((o, i) => {
    const [icon, n] = o.coins ? ['coin', o.coins] : o.wood ? ['wood', o.wood] : ['stone', o.stone];
    const needs = Object.entries(G.RECIPES[o.dish].needs).map(([it, k]) => `<span class="need${(s.inv[it] || 0) >= k * o.n ? ' ok' : ''}">${ico(it, 's')}${Math.min(s.inv[it] || 0, k * o.n)}/${k * o.n}</span>`).join('');
    return `<button class="pick book" style="--i:${i}" data-a="pick" data-i="${i}"><small>${bookTime(o.at)}</small>${ico(o.dish, 'xl')}<b>${esc(G.RECIPES[o.dish].name)} ×${o.n}</b>
          <span class="needs">${needs}</span><span class="says">${G.UI.phrases(o.line)}<u>${esc(o.who)}</u></span><em>谢礼 ${ico(icon, 's')}${n}</em></button>`;
  }).join('')}</div>
        <div class="btns"><button class="act wide alt" data-a="none">今天都不接</button></div>`;
    },
    on: (a, d) => {
      if ((a !== 'pick' && a !== 'none') || tooSoon()) return;
      G.Booking.choose(G.state, a === 'pick' ? +d.i : -1);
      P.close();
      G.UI.refresh();
    },
  });

  // ---------- 三张里选一张：锦囊（抽签在 termui.js） ----------
  const PICK_GUARD = 500;          // 刚弹出来的半秒里点不动，免得手快误选（毫秒）
  const picks = (ids, table) => `<div class="picks n${ids.length}">${ids.map((id, i) => `<button class="pick" style="--i:${i}" data-a="pick" data-id="${id}">
    ${ico(table[id].icon, 'xl')}<b>${esc(table[id].name)}</b><span>${G.UI.phrases(table[id].desc)}</span>${table[id].tip ? `<em>${G.UI.phrases(table[id].tip)}</em>` : ''}</button>`).join('')}</div>`;
  const tooSoon = () => performance.now() - cur.at < PICK_GUARD;

  P.define('perk', {
    title: '锦囊',
    sub: () => { const n = G.Perks.pending(G.state); return n > 1 ? `能抽 ${n} 次` : ''; },
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio && G.Audio.play('deal'),
    render: () => {
      const s = G.state, mine = Object.keys(s.perks);
      return `<div class="note center">三张里选一张，永久有效。</div>${picks(G.Perks.offer(s), G.PERKS)}
        ${mine.length ? `<div class="mine">已有${mine.map((id) => ico(G.PERKS[id].icon)).join('')}</div>` : ''}`;
    },
    on: (a, d) => {
      if (a !== 'pick' || tooSoon() || !G.Perks.choose(G.state, d.id)) return;
      if (G.Perks.pending(G.state)) { cur.at = performance.now(); P.redraw(); } else P.close();
      G.UI.refresh();
    },
  });

  // ---------- 拿手菜：两条路选一条 ----------
  const ways = (id) => Object.fromEntries(Object.entries(G.Craft.PATHS).map(([k, w]) => [k, Object.assign({ desc: G.Craft.desc(id, k) }, w)]));
  P.define('forte', {
    title: (id) => `${G.RECIPES[id].name}练到拿手了`,
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio && G.Audio.play('deal'),
    render: (id) => `<div class="center forte-dish">${ico(id, 'xl')}</div><div class="note center">给这道菜挑一条路子，选了不能改。</div>${picks(Object.keys(G.Craft.PATHS), ways(id))}`,
    on: (a, d, id) => {
      if (a !== 'pick' || tooSoon() || !G.Craft.choose(G.state, id, d.id)) return;
      const more = G.Craft.pending(G.state);
      if (more) P.open('forte', more); else P.close();
      G.UI.refresh();
    },
  });

  // ---------- 货船 ----------
  function crateRow(s, o, i) {
    const { have, need } = G.Boat.have(s, o), ok = G.Boat.ready(s, i);
    const [icon, name, desc] = o.kind === 'fish' ? [o.sp, `${itemName(o.sp)} ${o.n} 条`, `手上有 ${have} 条`]
      : o.kind === 'mix' ? ['basket', '四样鱼，各要 1 条', `手上有 ${have} 样`]
      : ['star', `${o.cm} 厘米以上的大鱼`, have ? `今天最大 ${have} 厘米。看一眼就行，不收走` : '今天抓到就算，看一眼就行，不收走'];
    const pay = [['coin', o.coins], ['wood', o.wood], ['stone', o.stone]].filter((q) => q[1]).map(([k, n]) => `<span class="need">${ico(k, 's')}+${n}</span>`).join('');
    const act = o.done ? `<span class="maxed">装船了</span>` : ok ? `<button class="act go" data-a="give" data-i="${i}">交货</button>`
      : o.kind === 'fish' ? `<button class="act alt" data-a="seek" data-id="${o.sp}">去抓</button>` : `<span class="maxed">还差${o.kind === 'mix' ? ` ${need - have} 样` : '一点'}</span>`;
    return `<div class="row crate${o.done ? ' done' : ok ? ' focus' : ''}">${ico(icon, 'l')}<div>
      <div class="name">${esc(name)}</div>${o.done ? '' : `<div class="desc">${esc(desc)}</div>`}<div class="needs">${pay}</div></div>
      <div class="acts">${act}${o.kind === 'fish' && !o.done && s.daily.boat.swaps ? `<button class="suggest" data-a="swap" data-i="${i}">换一单</button>` : ''}</div></div>`;
  }
  P.define('boat', {
    title: '货船',
    sub: () => `${G.Boat.TO}:00 开走`,
    onOpen: () => { G.state.flags.boat = true; },
    render: () => {
      const s = G.state, list = s.daily.boat.list;
      return `${wallet()}<div class="note">船家拿木头、石头和金币换鱼。三箱都装上，再给 ${G.Boat.fullPay(s)} 金币。</div>
        ${list.map((o, i) => crateRow(s, o, i)).join('')}
        <div class="note">装满过 ${s.boat.loads} 船，再装满 ${G.Boat.EVERY - (s.boat.loads % G.Boat.EVERY)} 船就送一${G.Perks.room(s) ? '次锦囊' : '支签'}。</div>`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'seek') return seek(d.id);
      if (a === 'swap') { if (G.Boat.swap(s, +d.i)) P.redraw(); return; }
      if (a !== 'give' || !G.Boat.deliver(s, +d.i)) return;
      if (G.Boat.here(s)) P.redraw(); else P.close();        // 三箱都齐，船就开走了
      G.UI.refresh();
    },
  });

  // ---------- 鱼宴、日程 ----------
  const AWAY = ['今天开宴', '明天开宴', '后天开宴'];
  const fishOf = (theme) => G.THEMES[theme].fish.map(itemName).join('、');
  const poster = (s, theme) => `<div class="poster">${ico(G.THEMES[theme].fish[0], 'xl')}<div><b>${G.THEMES[theme].name}</b><span>${AWAY[s.feast.day - s.day]}</span></div></div>`;
  /** 哪些菜算主题菜：会做的标价钱，不会的灰着。 */
  const themeDishes = (s, theme) => `<div class="grid">${G.Feast.dishes(theme).filter((id) => !inTime(id) || G.Year.timely(s, id)).map((id) => {
    const seen = learnt(s, id), can = G.Cooking.unlocked(s, id);
    const cost = G.menuPrice(s, id, true) * (G.Feast.hot(s, id) ? 1 : G.Feast.TIMES);
    return `<div class="cell${can ? '' : ' dim'}">${ico(seen ? id : 'ask', 'l')}<span>${seen ? esc(itemName(id)) : '？？？'}</span>${can ? price(cost) : '<small>还不会</small>'}</div>`;
  }).join('')}</div>`;
  /** 三块匾各要卖几份，得了的亮着。 */
  const goalsHtml = (s) => `<div class="goals">${G.Feast.goals(s).map((n, i) => {
    const m = i + 1;
    return `<div class="${s.feast.day === s.day && s.daily.medal >= m ? 'on' : ''}">${ico('plaque' + m, 'l')}<b>卖 ${n} 份</b><span>以后卖贵 ${pct(G.Feast.MARKUP[m])}</span></div>`;
  }).join('')}</div>`;
  /** 第几天、什么节气、什么天气。 */
  const today = (s) => [`第 ${s.day} 天`, G.Year.term(s), G.Year.sky(s)].filter(Boolean).join(' · ');
  const SKY = { 小雨: '小雨，河里鱼虾更多', 飘雪: '飘雪，河里鱼虾更多', 晴天: '晴天，客流增加 20%' };
  /** 明天什么节气、什么天气、过什么节。 */
  const tomorrow = (s) => {
    const t = G.Year.next(s), q = G.Year.SEASONS[t.season], eat = G.Terms.dish(G.Year.of(s, s.day + 1));
    const why = G.Crowd.say(s, s.day + 1);
    return `明天${t.term ? t.term + '，' : ''}${SKY[t.sky]}。${eat ? `该吃${itemName(eat)}。` : ''}${why ? why + '。' : ''}${q ? `入${q.name[0]}了，${itemName(q.fish)}正当季。` : ''}${t.fest ? `${t.fest.name}：${t.fest.desc}。` : ''}${G.Bazaar.market(s, s.day + 1) ? '赶集的日子，多备点东西去摆摊。' : ''}`;
  };
  /** 一年的日历：二十四格，一格一个节气，底色是四季。 */
  function yearHtml(s) {
    const Y = G.Year, of = Y.of(s), first = s.day - of, f = Y.fest(s), left = Y.left(s), wild = G.Forage.item(s);
    if (!of) return '';
    let to = 1;                                             // 下一个能去台子上玩的节还有几天
    while (!G.FESTS[(Y.fest(s, s.day + to) || {}).id]) to++;
    const soon = G.FESTS[Y.fest(s, s.day + to).id], teach = G.Fest.dish(Y.fest(s, s.day + to).id);
    const cells = Y.TERMS.map((t, i) => {
      const day = first + i + 1, g = Y.fest(s, day);
      return `<div class="${Y.season(s, day)}${day < s.day ? ' past' : day === s.day ? ' on' : ''}${s.terms[G.Terms.dish(i + 1)] ? ' ate' : ''}" data-a="terms" data-id="${i + 1}" role="button"><b>${t}</b><small>${g && g.name !== t ? g.name : ''}</small></div>`;
    }).join('');
    return `<div class="sec">${s.tale.home && Y.year(s) > 1 ? `第 ${Y.year(s)} 年` : '这一年'} <small>${left ? `离中秋还有 ${left} 天` : '今天就是中秋'}</small></div><div class="year">${cells}</div>
      <button class="act alt wide" data-a="terms">二十四节气食单 · ${G.Terms.count(s)}/${G.Terms.list.length}</button>
      ${f ? `<div class="note"><u>${f.name}</u>${f.desc}。</div>` : ''}<div class="note"><u>当季</u>${itemName(Y.fish(s))}多五成，用它做的菜卖贵 ${pct(Y.MARKUP)}。</div>
      ${wild ? `<div class="note"><u>时令</u>${itemName(wild)}，村里每天长几处，还剩 ${G.Forage.spots(s).length} 处没捡。能做${G.Forage.dishes(wild).map(itemName).join('、')}。</div>` : ''}
      <div class="note"><u>下个节</u>${to > 1 ? `${to} 天后` : '明天'}是${soon.name}，去节庆台${soon.play}${teach && !learnt(s, teach) ? `，学做${itemName(teach)}` : ''}。</div>`;
  }

  P.define('feast', {
    title: () => (G.Feast.phase(G.state) === 'day' ? '今天开宴' : '鱼宴告示'),
    dialog: true,
    cls: 'feast-sheet',
    onOpen: () => { G.Feast.told(G.state); if (G.Audio) G.Audio.play('gong'); },
    render: () => {
      const s = G.state, theme = G.Feast.theme(s), today = G.Feast.phase(s) === 'day';
      const lead = today ? '今天这些菜卖双倍价，客人也多来两成半。' : `从现在起${fishOf(theme)}多一倍，先攒着。开宴那天，这些菜卖双倍价，客人多来两成半。不想让人提前点走，就在灶台的「菜单」里先撤下。`;
      return `<div class="duo"><div>${poster(s, theme)}<div class="ask">${G.UI.phrases(lead)}</div>${themeDishes(s, theme)}</div>
        <div><div class="note">卖得越多，挂的匾越好，这类菜以后一直卖得贵：</div>${goalsHtml(s)}<div class="note">点顶上的日期，随时能看日程。</div></div></div>
        <div class="btns"><button class="act wide go" data-a="ok">${today ? '开张' : '知道了'}</button></div>`;
    },
    on: () => { P.close(); G.UI.refresh(); },
  });

  /** 日程里的一行：几点、什么事、过去了没有。 */
  function timeRow(s, x) {
    const run = G.THEMES[G.Feast.theme(s)], end = x.to || x.from + 1.1, boat = s.daily.boat;
    const past = s.clock >= end || (x.kind === 'boat' && boat.gone) || (x.kind === 'book' && G.Booking.today(s).state !== '');
    const [icon, text] = x.kind === 'run' ? ['wave', (x.sea ? '海边来鱼汛' : '河里来鱼汛') + (run && run.run === (x.sea ? 'sea' : 'river') ? `，多是${fishOf(G.Feast.theme(s))}` : '')]
      : x.kind === 'book' ? [x.note.dish, `${x.note.who}来 ${x.note.n} 位，都吃${G.RECIPES[x.note.dish].name}${{ done: '。都端上了', miss: '。没吃成', in: '。已经来了' }[x.note.state] || ''}`]
      : x.kind === 'boat' ? ['boat', boat.gone ? `货船开走了，装了 ${boat.list.filter((o) => o.done).length} 箱` : '货船靠岸，来收三箱鱼']
      : ['open', [x.kind === 'lunch' ? '午市' : '晚市', G.Crowd.meal(G.Crowd.of(s), x.kind)].filter(Boolean).join('，')];
    return `<div class="when${past ? ' past' : s.clock >= x.from ? ' on' : ''}"><b>${hm(x.from)}${x.to ? `<small>到 ${hm(x.to)}</small>` : ''}</b>${ico(icon)}<span>${esc(text)}</span></div>`;
  }
  /** 日程里过节和赶集的几行：全天的排最上头，烟花、戏台按钟点插进去。返回 [全天的, 有钟点的 { from, html }]。 */
  function extraRows(s) {
    const id = G.Fest.today(s), f = s.daily.fest, Z = G.Bazaar, play = Z.tonight(s), [from, to] = Z.STAGE, seen = !!s.daily.bazaar.show;
    const row = (at, icon, text, cls) => `<div class="when${cls}"><b>${at}</b>${ico(icon)}<span>${esc(text)}</span></div>`;
    const all = (id ? row('全天', G.FestArt.emblem(id), `${G.FESTS[id].name}，广场上能${G.FESTS[id].play}${G.Fest.played(s) ? '。玩过了' : ''}`, G.Fest.played(s) ? ' past' : ' on') : '')
      + (Z.market(s) ? row('全天', 'market', `赶集，多来 ${Z.RULES.extra} 位买主${Z.level(s) > 1 ? '，游艺的彩头加倍' : ''}`, ' on') : '');
    const timed = [];
    if (play) timed.push({ from, html: row(`${hm(from)}<small>到 ${hm(to)}</small>`, 'mask', `戏台唱《${G.PLAYS[play].name}》${seen ? '。看过了' : '，看完当晚小费多三成'}`, seen || s.clock >= to ? ' past' : s.clock >= from ? ' on' : '') });
    if (id && f.show.length) timed.push({ from: 20, html: row('20:00', 'rocket', '海边放烟花，看过的客人小费多五成', f.shot ? ' past' : '') });
    return [all, timed];
  }
  P.define('plan', {
    title: '日程',
    sub: () => `${today(G.state)} · ${hm(G.state.clock)}`,
    on: (a, d) => { if (a === 'terms') P.open('terms', d.id); },
    render: () => {
      const s = G.state, theme = G.Feast.theme(s), t = G.Feast.today(s), next = G.Feast.nextDay(s.day + (t ? 1 : 0));
      let feast = '<div class="sec">鱼宴</div>';
      if (theme) feast += poster(s, theme) + (t ? `<div class="note">已经卖出 ${t.sold} 份主题菜。</div>` : `<div class="note">${fishOf(theme)}正多，先攒着。开宴那天，这些菜卖双倍价。</div>`) + themeDishes(s, theme) + goalsHtml(s);
      else feast += `<div class="note">下一场在第 ${next} 天，提前两天贴告示，说办什么宴。</div>`;
      const [all, timed] = extraRows(s), rows = G.Events.timetable(s).map((x) => ({ from: x.from, html: timeRow(s, x) })).concat(timed).sort((x, y) => x.from - y.from);
      return `<div class="duo"><div><div class="sec">今天</div>${G.CrowdUI.row(s)}${all}${rows.map((x) => x.html).join('')}
        <div class="note">${tomorrow(s)}</div></div><div>${yearHtml(s)}${feast}</div></div>
        <div class="sec">挂着的匾 <small>让这类菜一直卖得贵</small></div>
        <div class="plaques">${Object.keys(G.THEMES).map((id) => { const m = s.plaques[id] || 0; return `<div class="${m ? '' : 'off'}">${ico('plaque' + m, 'l')}<b>${G.THEMES[id].name}</b><small>${m ? '+' + pct(G.Feast.MARKUP[m]) : '还没得'}</small></div>`; }).join('')}</div>`;
    },
  });

  // ---------- 日结 ----------
  const PARTS = { guests: ['招待', 40], skill: ['掌勺', 20], combo: ['连上', 20], earned: ['收入', 20] };
  const kv = (k, v, cls) => `<div class="kv"><span>${k}</span><b class="${cls || ''}">${v}</b></div>`;
  const tile = (k, v, cls) => `<div class="tile"><span>${k}</span><b class="${cls || ''}">${v}</b></div>`;
  P.define('summary', {
    title: (sum) => `第 ${sum.day} 天结束了`,
    sub: () => G.Year.term(G.state),
    dialog: true,
    modal: true,
    cls: 'sum-sheet',
    render: (sum) => {
      let left = '', right = '', tiles = '';
      if (sum.grade) {
        left += `<div class="grade-row"><b class="grade g-${sum.grade}">${sum.grade}</b><div class="parts">${Object.keys(PARTS).map((k) => `<div><span>${PARTS[k][0]}</span><div class="bar green"><i style="width:${Math.round((100 * sum.parts[k]) / PARTS[k][1])}%"></i></div></div>`).join('')}</div></div>`;
        if (sum.bonus) left += kv('评级奖金', `${ico('coin', 's')}+${sum.bonus}`, 'plus');
        const tip = sum.parts.guests < 36 ? '上菜快一点，别让客人等走' : sum.parts.skill < 14 ? `掌勺出「完美」${G.Evening.PERFECT_GOAL} 锅，能拿满掌勺分` : sum.parts.combo < 14 ? `亲手连上 ${G.Evening.COMBO_GOAL} 单，能拿满连上分` : sum.parts.earned < 14 ? '把便宜的菜撤下菜单，收入分就上来了' : '';
        if (tip) left += `<div class="note">${tip}。</div>`;
      } else left += '<div class="note">今天没有客人。备好料、开了门，客人就来了。</div>';
      if (sum.feast) {
        const f = sum.feast, name = G.THEMES[f.theme].name;
        left += `<div class="feast-end">${ico('plaque' + f.medal, 'xl')}<div><b>${name} · ${f.medal ? '得了' + G.Feast.MEDALS[f.medal] : '没得匾'}</b><span>卖出 ${f.sold} 份主题菜${f.medal < 3 ? `，${G.Feast.MEDALS[f.medal + 1]}要 ${f.goals[f.medal]} 份` : '，这类菜以后都卖贵 ' + pct(G.Feast.MARKUP[3])}</span></div></div>`;
      }
      if (sum.story) left += speaker(Object.assign({ gift: sum.story }, sum.story), `${sum.story.name} · ${sum.story.title}`);
      tiles += tile('营业收入', `${ico('coin', 's')}+${sum.earned}`, 'plus');
      tiles += tile('其中小费', `${ico('coin', 's')}+${sum.tips}`, 'plus');
      tiles += tile('招待客人', `${sum.served} 位${sum.lost ? `<small>等走 ${sum.lost} 位</small>` : ''}`);
      tiles += tile('畅销菜', sum.best ? `${ico(sum.best)}${esc(G.RECIPES[sum.best].name)} ×${G.state.daily.sales[sum.best]}` : '—');
      tiles += tile('完美 / 最多连上', `${sum.perfect} 锅 / ${sum.combo} 单`);
      tiles += tile('今天抓到', `${sum.caught} 条${sum.big.cm ? `<small>最大${ico(sum.big.sp, 's')}${sum.big.cm} 厘米</small>` : ''}`);
      tiles += tile('口碑', G.UI.starsHtml(sum.stars, 's'));
      const crates = G.state.daily.boat.list;
      if (crates.length) tiles += tile('货船', `${crates.filter((o) => o.done).length}/${crates.length} 箱`);
      if (sum.mart) tiles += tile('其中大集', `${ico('coin', 's')}+${sum.mart}`, 'plus');
      if (sum.inn) tiles += tile('客栈', `${ico('coin', 's')}+${sum.inn}`, 'plus');
      if (sum.sea) tiles += tile('出海', `${ico('coin', 's')}+${sum.sea}`, 'plus');
      if (sum.wages) tiles += tile('发工资', `${ico('coin', 's')}−${sum.wages}`, 'minus');
      if (sum.fix) tiles += tile('修机器', `${ico('coin', 's')}−${sum.fix}`, 'minus');
      right += `<div class="tiles">${tiles}</div>`;
      const crew = G.state.residents.map((r) => [r, brief(G.state, r)]).filter((q) => q[1]);
      if (crew.length) left += `<div class="sec">帮手们今天</div><div class="crew">${crew.map(([r, text]) => `<div><img class="face" src="${face(r)}" alt="" draggable="false"><span>${esc(r.name)}<b>${text}</b></span></div>`).join('')}</div>`;
      if (sum.quit && sum.quit.length) right += `<div class="note">工资不够，${esc(sum.quit.join('、'))}明天不来上班了。</div>`;
      if (sum.built) right += `<div class="note">夜里，${esc(sum.built)}完工了。</div>`;
      return `<div class="duo"><div>${left}</div><div>${right}</div></div>
        <div class="note">${G.Tale.coming(G.state) ? '算日子，明早该有他的信了。' : ''}${G.Year.left(G.state) === 1 && !G.state.tale.home ? '他明晚就到。' : ''}${tomorrow(G.state)}${G.state.feast.day === G.state.day + 1 ? `明天开${G.THEMES[G.state.feast.theme].name}，手上的${fishOf(G.state.feast.theme)}留着用。` : G.state.lots ? `手里有 ${G.state.lots} 支签，随时能抽。` : ''}</div>
        <div class="btns"><button class="act wide go" data-a="next">新的一天</button></div>`;
    },
    on: (a) => {
      if (a !== 'next') return;
      G.Sim.nextDay();
      P.close();
      G.UI.refresh();
    },
  });

  // ---------- 建造 ----------
  /** 游戏小时换成玩家等得到的时间。 */
  function realTime(hours) {
    const t = Math.max(1, Math.ceil(hours * G.SEC_PER_HOUR));
    return t >= 90 ? `${Math.round(t / 60)} 分钟` : `${t} 秒`;
  }
  P.realTime = realTime;
  /** 一排选一个：opts 是 [值, 写什么]，now 是现在选着的。 */
  const seg = (act, opts, now) => `<div class="seg">${opts.map(([v, text]) => `<button data-a="${act}" data-v="${v}" class="${v === now ? 'selected' : ''}">${text}</button>`).join('')}</div>`;
  const wallet = P.wallet = () => {
    const s = G.state;
    return `<div class="wallet"><span>${ico('coin')}${s.coins}</span><span>${ico('wood')}${s.wood}</span><span>${ico('stone')}${s.stone}</span></div>`;
  };

  // 建造面板分三页；小屋、工棚、民居在「村子」那页
  const BUILD_TABS = { inn: ['小馆', ['restaurant', 'inn', 'stove'].concat(G.STORE_IDS)], gear: ['渔具和机器', ['workshop', 'traps', 'wheel', 'net', 'lumber', 'quarry', 'line']], town: ['村子', ['cottage', 'yard', 'bazaar', 'road', 'garden', 'pier', 'dock'].concat(G.HOUSE_IDS)] };
  const tabOf = (id) => Object.keys(BUILD_TABS).find((k) => BUILD_TABS[k][1].includes(id));

  /** 自己会动的机器：箱里有什么、让它捞什么。运输线：货郎专线开不开。 */
  function machineHtml(s, id) {
    const A = G.Auto, lv = s.buildings[id];
    if (!lv) return '';
    if (id === 'inn') return `<div class="gearline"><span>住着 ${s.inn.rooms.filter((r) => r.st === 'in').length} 位，今天进账 ${s.daily.inn}</span><button class="act alt" data-a="inn">看客房</button></div>`;
    if (id === 'yard') return `<div class="gearline"><span>在岗的工匠 ${G.Residents.count(s, 'builder')}/${G.Residents.max(s, 'builder')}</span>${G.Residents.openings(s).includes('builder') ? '<button class="act alt" data-a="people">去雇工匠</button>' : ''}</div>`;
    if (id === 'line') return lv >= 4 ? `<div class="gearline"><span>货郎专线</span>${seg('buy', [[1, '自动补货'], [0, '停']], s.auto.buy ? 1 : 0)}</div>` : '';
    if (!A.IDS.includes(id)) return '';
    const box = A.box(s, id), pool = A.pool(s, id);
    const inside = Object.keys(box).map((it) => `<span class="need">${ico(it, 's')}${box[it]}</span>`).join('');
    return `<div class="gearline"><span>箱子 ${A.count(s, id)}/${A.cap(s, id)}</span><span class="needs">${inside || '空的'}</span></div>
      ${pool.length > 1 ? `<div class="gearline"><span>捞什么</span><div class="pool">${pool.map((it) => `<button data-a="pool" data-id="${it}" class="${s.auto.off[it] ? 'off' : ''}" aria-pressed="${!s.auto.off[it]}" aria-label="${esc(itemName(it))}">${ico(it)}</button>`).join('')}</div></div>` : ''}`;
  }

  function buildRow(id, focus) {
    const s = G.state, B = G.Building;
    const lv = B.level(s, id);
    const cost = B.nextCost(s, id);
    const site = B.site(s, id);
    const can = B.canUpgrade(s, id);
    let info = '';
    const more = id === 'traps';                                           // 本来就有一只，盖的是「再添一只」
    if (lv > 0 || more) info += `<div class="desc">现在：${esc(more ? `一共 ${lv + 1} 只` : G.buildingEffect(id, lv, true))}</div>`;
    if (cost) info += `<div class="desc next">${more ? '添了以后' : lv > 0 ? '升级后' : '建好后'}：${esc(G.buildingEffect(id, lv + 1))}</div>`;
    let act = '';
    if (site) {
      const rush = B.rushCost(s, id);
      info += `<div class="bar"><i style="width:${Math.round(B.progress(s, id) * 100)}%"></i></div><div class="desc">施工中，还要 ${realTime(site.hoursLeft)}</div>`;
      act = `<button class="act go" data-a="rush" data-id="${id}" ${s.coins < rush ? 'disabled' : ''}>加急 ${ico('coin', 's')}${rush}</button>`;
    } else if (!cost) {
      act = '<span class="maxed">满级</span>';
    } else {
      info += `<div class="needs">${P.costHtml(cost)}<span class="need">${ico('sun', 's')}${realTime(cost.hours)}</span></div>`;
      for (const r of can.reasons) {
        if (['restaurant', 'houses', 'served', 'need'].includes(r.code)) info += `<div class="desc warn">${esc(r.text)}</div>`;
        if (r.code === 'story') info += `<div class="desc wait">${ico('chat', 's')}<span>${G.UI.phrases(r.text)}</span></div>`;
        if (r.code === 'gate') info += `<div class="desc wait gate">${ico('clock', 's')}<span><b>第 ${G.Gate.day(id, lv + 1)} 天起</b> ${G.UI.phrases(r.text)}</span></div>`;
      }
      act = `<button class="act${lv > 0 && !focus ? '' : ' go'}" data-a="build" data-id="${id}" ${can.ok ? '' : 'disabled'}>${more ? '添一只' : lv > 0 ? '升级' : '建造'}</button>`;
    }
    info += machineHtml(s, id);
    return `<div class="row build${focus ? ' focus' : ''}">
      <img class="pic" src="${G.Objects.previewUrl(id, lv + (site ? 1 : 0))}" alt="" draggable="false">
      <div><div class="name">${esc(G.buildingName(id))} <span class="lv${lv > 0 || more ? '' : ' off'}">${more ? lv + 1 + ' 只' : lv > 0 ? lv + ' 级' : '未建'}</span></div>${info}</div>
      <div class="acts">${act}</div></div>`;
  }

  /** 工匠都忙着：说清怎么能再多盖一处，能去办的给个按钮。 */
  function crewNote(s) {
    const B = G.Building;
    if (s.sites.length < B.crews(s)) return '';
    const hire = G.Residents.openings(s).includes('builder') && s.residents.length, yard = !B.site(s, 'yard') && s.buildings.yard < 2 && !hire && s.buildings.restaurant >= G.BUILDINGS.yard.reqRestaurant;
    return `<div class="crewnote">${ico('hammer')}<span>${G.UI.phrases(`工匠都忙着。${B.crewTip(s)}`)}</span>${hire ? '<button class="act alt" data-a="people">去雇工匠</button>' : yard ? '<button class="act alt" data-a="yard">看看工棚</button>' : ''}</div>`;
  }

  P.define('build', {
    title: '建造',
    sub: () => { const s = G.state, n = G.Building.crews(s); return s.sites.length ? `${s.sites.map((c) => G.buildingName(c.id)).join('、')}施工中` : n > 1 ? `能同时盖 ${n} 处` : '一次只能盖一处'; },
    render: (arg) => {
      const s = G.state;
      const focus = arg && arg.id && G.BUILDING_IDS.includes(arg.id) ? arg.id : null;
      const sites = s.sites.map((c) => c.id);
      const empty = (ids) => ids.find((id) => !s.buildings[id] && !sites.includes(id)), lots = [empty(G.HOUSE_IDS), empty(G.STORE_IDS)];
      cur.tab = cur.tab || tabOf(focus || sites[0] || G.Sim.upgrade() || 'restaurant');
      // 正盖着的几处总在最上面；没盖的民居、仓库各只列一处，免得列表太长
      const top = [...sites, tabOf(focus) === cur.tab && focus].filter((id, i, a) => id && a.indexOf(id) === i);
      const ids = BUILD_TABS[cur.tab][1].filter((id) => !top.includes(id) && (!(G.HOUSE_IDS.includes(id) || G.STORE_IDS.includes(id)) || s.buildings[id] > 0 || lots.includes(id)));
      const tabs = Object.keys(BUILD_TABS).map((k) => {
        const hot = BUILD_TABS[k][1].some((id) => G.Building.canUpgrade(s, id).ok);
        return `<button data-a="tab" data-id="${k}" class="${k === cur.tab ? 'selected' : ''}">${BUILD_TABS[k][0]}${hot ? '<i class="hot"></i>' : ''}</button>`;
      }).join('');
      const row = (id) => buildRow(id, id === focus);
      return `<div class="filters top-tabs">${tabs}</div>${wallet()}${sites.map(row).join('')}${crewNote(s)}${top.filter((id) => !sites.includes(id)).concat(ids).map(row).join('')}`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'tab') { cur.tab = d.id; cur.body.scrollTop = 0; P.redraw(); return; }
      if (a === 'pool') { G.Auto.toggle(s, d.id); P.redraw(); return; }
      if (a === 'inn') { P.open('inn'); return; }
      if (a === 'people') { P.open('people'); return; }
      if (a === 'yard') { P.open('build', { id: 'yard' }); return; }
      if (a === 'buy') { s.auto.buy = d.v === '1'; P.redraw(); return; }
      if (a === 'rush') { if (G.Building.rush(s, d.id)) P.close(); else P.redraw(); G.UI.refresh(); return; }
      if (a !== 'build') return;
      const cost = G.Building.nextCost(s, d.id);
      if (!G.Building.start(s, d.id)) { P.redraw(); return; }
      P.close();
      G.UI.toast(`${G.buildingName(d.id)}开工了，要 ${realTime(cost.hours)}`, 'good');
      G.UI.refresh();
    },
  });

  // ---------- 客栈 ----------
  const ROOM = { free: '空着，等客人来', in: '住着客人', dirty: '客人走了，床还没铺' };
  const WANT = { water: '想要壶热水', dish: '想吃口热的' };
  const LAMP = { free: 'key', in: 'bed', dirty: 'bed' };
  P.define('inn', {
    title: '客栈',
    sub: () => `${G.Inn.count(G.state)} 间客房，一晚 ${G.Inn.price(G.state)} 金币`,
    render: () => {
      const s = G.state, I = G.Inn, page = G.Residents.count(s, 'page') > 0;
      const rooms = s.inn.rooms.map((r, i) => {
        const need = I.need(s, i), ok = !need || I.todo(s).find((q) => q.room === i).ok;
        const act = !need ? '' : page ? '<span class="maxed">小二去办</span>' : `<button class="act go" data-a="room" data-i="${i}">${need}</button>`;
        return `<div class="row">${ico(r.ask === 'water' ? 'kettle' : r.ask ? 'tray' : LAMP[r.st], 'l')}
          <div><div class="name">${I.NAMES[i]}${i === 4 ? ' <span class="lv">上房</span>' : ''}${r.town ? ` <span class="lv leaf">${G.TOWNS[r.town].name}来的</span>` : ''}</div>
          <div class="desc${need && !ok ? ' warn' : ''}">${r.ask ? WANT[r.ask] + (ok ? '' : '，出餐台上还没有现成的菜') : ROOM[r.st]}</div></div><div class="acts">${act}</div></div>`;
      }).join('');
      const notes = s.inn.notes.map((n) => `<div class="when"><b>第 ${n.day} 天</b>${ico('scroll')}<span>${esc(n.text)}</span></div>`).join('');
      return `<div class="duo"><div>${rooms}
        <div class="note">傍晚 5 点起有人来投宿，第二天早上退房付钱。要的东西送到了，房钱多两成半。${page ? '' : '忙不过来，就在「居民」里请一位小二，送水、送菜、铺床都归他。'}</div></div>
        <div>${kv('今天进账', `${ico('coin', 's')}+${s.daily.inn}`, 'plus')}${kv('一共住过', `${s.inn.stays} 位`)}
        <div class="sec">留言簿</div>${notes || '<div class="note">还没人留言。</div>'}</div></div>
        <div class="btns"><button class="act alt" data-a="build">加盖客房</button></div>`;
    },
    on: (a, d) => {
      if (a === 'build') return P.open('build', { id: 'inn' });
      if (a !== 'room') return;
      P.close();
      G.Sim.toRoom(+d.i);
    },
  });

  // ---------- 货郎 ----------
  /** 摊子最上头那块牌子：这几天的节气菜。冬至羊肉汤挂红底的大牌子。 */
  function termRow(s) {
    const id = G.Terms.near(s)[0];
    if (!id) return '';
    const off = G.Terms.off(s, id), big = id === 'lamb_soup', day = off === 0 ? `今天${G.Year.term(s)}` : off === 1 ? `明天${G.Year.term(s, s.day + 1)}` : `昨天${G.Year.term(s, s.day - 1)}`;
    return `<div class="row term-row${big ? ' grand' : ''}">${ico(id, big ? 'xl' : 'l')}
      <div><div class="name">${G.UI.phrases(`${day}，${big ? '家家喝羊肉汤' : `${off < 0 ? '还能吃' : '该吃'}${itemName(id)}`}`)} ${price(G.menuPrice(s, id))}</div>
      <div class="desc">${G.UI.phrases(`${off === 0 ? '今天卖贵一半，客人抢着点。' : ''}要${Object.keys(G.RECIPES[id].needs).map(itemName).join('、')}。`)}</div></div>
      <div class="acts"><button class="act alt" data-a="terms">食单</button></div></div>`;
  }
  /** 少买、多买两个按钮：钱不够、货不够，就写买得到的数；两个一样多就只留一个。each 给了就写上一共多少钱。 */
  const pair = (item, [few, many], max, each) => {
    const a = Math.max(1, Math.min(few, max)), b = Math.max(2, Math.min(many, max));
    return (a === b ? [a] : [a, b]).map((n, i) => `<button class="act${i ? ' alt' : ''}" data-a="buy" data-id="${item}" data-n="${n}" ${max < n ? 'disabled' : ''}>买 ${n}${each && max >= n ? `<small>${n * each} 金币</small>` : ''}</button>`).join('');
  };
  P.define('shop', {
    title: '货郎',
    sub: () => (G.has(G.state, 'bargain') ? '老主顾半价，木石一车也多一倍' : '平价的木石每天一车，再要就贵'),
    render: () => {
      const s = G.state, B = G.Building;
      let h = wallet() + termRow(s);
      for (const item of B.shopList(s)) {
        const heavy = item === 'wood' || item === 'stone';
        const max = B.shopMax(s, item);
        const have = heavy ? s[item] : s.inv[item] || 0;
        const left = B.shopLeft(s, item), cart = B.cart(s, item), limited = left < Infinity;
        const name = heavy ? (item === 'wood' ? '木头' : '石头') : itemName(item);
        const eat = !heavy && G.ITEMS[item].term && G.Terms.near(s).find((id) => G.RECIPES[id].needs[item]);
        h += `<div class="row">${ico(item, 'l')}
          <div><div class="name">${esc(name)} ${price(B.price(s, item))} ${item === G.Forage.item(s) ? '<span class="lv leaf">时令</span>' : eat ? `<span class="lv ${G.Terms.off(s, eat) === 0 ? 'red' : 'leaf'}">${G.Year.TERMS[G.RECIPES[eat].term - 1]}</span>` : item === 'flour' || item === 'sugar' ? '<span class="lv leaf">应节</span>' : cart ? '<span class="lv red">调来的</span>' : ''}</div>
          <div class="desc">现有 ${have}${limited && left ? `，${!heavy ? '今天' : cart ? '' : '平价的'}还剩 ${left}` : ''}</div></div>
          <div class="acts">
            ${!left ? '<button class="act" disabled>卖完了</button>' : limited ? pair(item, [10, Infinity], max, B.price(s, item)) : pair(item, [1, 10], max)}
          </div></div>`;
      }
      return h;
    },
    on: (a, d) => {
      if (a === 'terms') P.open('terms');
      if (a !== 'buy') return;
      const s = G.state;
      const n = G.Building.shopBuy(s, d.id, +d.n);
      if (!n) G.UI.toast(G.Building.shopLeft(s, d.id) <= 0 ? '今天卖完了，明天再来' : '金币不够', 'warn');
      P.redraw();
      G.UI.refresh();
    },
  });

  // ---------- 居民 ----------
  const faces = {};
  /** 居民的头像：穿着现在这份工作的衣服。 */
  function face(r) {
    const key = r.look + ':' + (r.job || '');
    if (!faces[key]) {
      const S = G.Sprites;
      faces[key] = S.char(S.jobLook(S.look(r.look), r.job)).down[0].toDataURL();
    }
    return faces[key];
  }
  const houseOf = (r) => G.buildingName(r.house);
  /** 现在有哪些岗位：小二要先有客栈。 */
  const jobList = (s) => G.JOB_ORDER.filter((id) => !G.JOBS[id].needs || s.buildings[G.JOBS[id].needs] > 0);

  const add = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  /** 这个人今天的成绩，一句话。没干活返回空串。 */
  function brief(s, r) {
    const w = G.Residents.work(s, r), out = [], fish = Object.keys(w.got).filter((it) => G.ITEMS[it] && G.ITEMS[it].kind === 'fish').reduce((n, it) => n + w.got[it], 0);
    if (fish) out.push(`抓鱼 ${fish}`);
    for (const [it, name] of [['wood', '木头'], ['stone', '石头'], ['veg', '青菜']]) if (w.got[it]) out.push(`${name} ${w.got[it]}`);
    if (add(w.cook)) out.push(`做菜 ${add(w.cook)}`);
    if (w.serve) out.push(`上菜 ${w.serve}`);
    if (w.room) out.push(`客房 ${w.room} 趟`);
    if (w.hit) out.push(`工地敲了 ${w.hit} 下`);
    return out.map((t) => `<em>${t}</em>`).join(' ');
  }
  /** 居民面板里的「今天」：带回来的、做的，一样样列出来。 */
  function doings(s, r) {
    const w = G.Residents.work(s, r), chip = (id, n) => `<span>${ico(id, 's')}${n}</span>`;
    const list = (o) => Object.keys(o).sort((a, b) => o[b] - o[a]);
    let h = list(w.got).map((it) => chip(it, w.got[it])).join('') + list(w.cook).slice(0, 6).map((id) => chip(id, w.cook[id])).join('');
    if (w.serve) h += `<span>端了 ${w.serve} 盘</span>`;
    if (w.room) h += `<span>客房 ${w.room} 趟</span>`;
    if (w.hit) h += `<span>工地敲了 ${w.hit} 下</span>`;
    return h ? `<div class="did"><i>今天</i>${h}</div>` : r.job ? '<div class="did none"><i>今天</i><span>还没忙出成果</span></div>' : '';
  }
  /** 手艺好了有什么用，按岗位说。 */
  const SKILL = { fisher: '抓鱼快两成半', laborer: '干活快两成半', chef: '灶上熟得快一成', waiter: '走路快一成，老师傅一趟端两盘', page: '走路快一成', builder: '几处工地的工期都短半成' };

  function personRow(r, focus) {
    const s = G.state, Rs = G.Residents, cost = Rs.trainCost(r, s);
    const job = r.job ? G.JOBS[r.job] : null;
    let jobs = `<button class="job${r.job ? '' : ' on'}" data-a="job" data-id="${r.id}" data-job="">歇着</button>`;
    const list = jobList(s), n = list.length + 1;                // 加上「歇着」
    for (const id of list) {
      const def = G.JOBS[id], n = Rs.count(s, id);
      const no = r.job === id ? '' : n >= Rs.max(s, id) ? '满了' : G.Gate.why(s, id, n + 1) && `第 ${G.Gate.day(id, n + 1)} 天`;
      jobs += `<button class="job${r.job === id ? ' on' : ''}" data-a="job" data-id="${r.id}" data-job="${id}" ${no ? 'disabled' : ''}>${esc(def.name)}<small>${no || ico('coin', 's') + Rs.wage(s, r, id)}</small></button>`;
    }
    return `<div class="person${focus ? ' focus' : ''}">
      <div class="who">
        <img class="face" src="${face(r)}" alt="" draggable="false">
        <div><div class="name">${esc(r.name)} <span class="lv${job ? '' : ' off'}">${job ? esc(job.name) : '没上班'}</span><span class="rank r${Rs.skill(r)}">${G.SKILLS[Rs.skill(r)].name}</span></div>
        <div class="desc">住在${esc(houseOf(r))} · ${esc(Rs.status(s, r))}</div></div>
        ${job ? (cost ? `<button class="act alt train" data-a="train" data-id="${r.id}" ${s.coins < cost ? 'disabled' : ''}>练手艺<small>${ico('coin', 's')}${cost}</small></button>` : '<span class="train done">手艺到顶了</span>') : ''}
      </div>
      ${doings(s, r)}
      <div class="jobs" style="--jobs:${n};--jobs-slim:${n > 5 ? Math.ceil(n / 2) : n}">${jobs}</div>
    </div>`;
  }

  P.define('people', {
    title: '居民',
    sub: () => {
      const s = G.state;
      const bill = G.Residents.wageBill(s);
      return s.residents.length ? `${s.residents.length} 位` + (bill ? `，今天工资 ${bill}` : '') : '';
    },
    render: (arg) => {
      const s = G.state;
      if (!s.residents.length) {
        return `<div class="empty">村里还没有人住。<br>盖一间民居，就会搬来一位居民，可以请他来帮忙。</div>
          <div class="btns"><button class="act wide go" data-a="house">去盖民居</button></div>`;
      }
      const focus = arg && arg.id != null ? s.residents.find((r) => r.id === arg.id) : null;
      const list = focus ? [focus].concat(s.residents.filter((r) => r !== focus)) : s.residents;
      let h = '';
      const bill = G.Residents.wageBill(s);
      if (bill > s.coins) h += `<div class="note warn">现在的金币不够发今天的工资（${bill}）。睡觉时发不出工资的人，明天就不来上班了。</div>`;
      if (!G.Residents.openings(s).length && !s.residents.some((r) => r.job)) h += `<div class="note">${G.UI.phrases(G.Gate.why(s, 'waiter', 1))}。</div>`;
      h += list.map((r) => personRow(r, r === focus)).join('');
      h += `<div class="sec">练手艺 <small>${G.SKILLS.slice(1).map((q) => q.name).join('、')}，一级比一级强，工钱也一级比一级高</small></div>`;
      h += '<div class="legend">' + jobList(s).map((id) => `<b>${esc(G.JOBS[id].name)}</b><span>每级${SKILL[id]}</span>`).join('') + '</div>';
      h += '<div class="sec">岗位 <small>工资每天睡觉时发</small></div>';
      const wait = (id) => { const n = G.Residents.count(s, id), why = n < G.Residents.max(s, id) && G.Gate.why(s, id, n + 1); return why ? `<em class="gate">${ico('clock', 's')}<span>${G.UI.phrases(why)}</span></em>` : ''; };
      h += '<div class="legend">' + jobList(s).map((id) => `<b>${esc(G.JOBS[id].name)}</b><span>${esc(G.JOBS[id].desc)}${wait(id)}</span>`).join('') + '</div>';
      h += '<div class="note">没上班的居民会在饭点来小馆吃饭。民居每升一级，多搬来一位。</div>';
      return h;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'house') {
        const id = G.HOUSE_IDS.find((h) => !s.buildings[h]) || G.HOUSE_IDS[0];
        P.open('build', { id });
        return;
      }
      if (a === 'train') {
        if (G.Residents.train(s, +d.id)) { P.redraw(); G.UI.refresh(); }
        return;
      }
      if (a !== 'job') return;
      const r = s.residents.find((x) => x.id === +d.id);
      if (!r) return;
      const job = d.job || null;
      if (r.job === job) return;
      if (!G.Residents.assign(s, r.id, job)) { G.UI.toast(G.Gate.why(s, job, G.Residents.count(s, job) + 1) || '这个岗位满了', 'warn'); P.redraw(); return; }
      G.UI.toast(job ? `${r.name}去当${G.JOBS[job].name}了` : `${r.name}歇着了`, job ? 'good' : '');
      P.redraw();
      G.UI.refresh();
    },
  });

  // ---------- 任务 ----------
  /** 见识的一行：说什么、怎么做、做到几了、赏多少；没挑过的能挑出来先做。 */
  function errandRow(s, e) {
    const d = e.def, on = s.quest.pin === d.id, many = e.goal > 1;
    const act = e.done ? `<button class="act go" data-a="side" data-id="${d.id}">领奖<small>${d.reward}</small></button>` : `<button class="act alt${on ? ' on' : ''}" data-a="pin" data-id="${d.id}">${on ? '正在做' : '先做它'}</button>`;
    return `<div class="row errand${on ? ' focus' : ''}">${ico(d.icon, 'l')}<div><div class="name">${esc(d.text)} ${many ? `<span class="lv${e.done ? ' leaf' : ' off'}">${e.cur}/${e.goal}</span>` : ''}</div>
      <div class="desc">${G.UI.phrases(d.hint)}</div>${e.done ? '' : `<div class="needs">${price(d.reward)}</div>`}</div><div class="acts">${act}</div></div>`;
  }
  /** 支线那一栏：讲到哪了、在等什么；讲过的能回看。 */
  const sideHtml = (list, title, sub) => (!list.length ? '' : `<div class="sec">${title} <small>${sub}</small></div>${list.map((e) => `<div class="row side">${ico(e.icon, 'l')}<div>
      <div class="name">${esc(e.name)} ${e.done ? '<span class="lv leaf">讲完了</span>' : ''}</div><div class="desc">${G.UI.phrases(e.hint)}</div></div>
      <div class="acts">${e.seen.length ? `<button class="act alt" data-a="again" data-id="${e.id}">回看</button>` : ''}</div></div>`).join('')}`);
  P.define('quest', {
    title: '任务',
    sub: () => `主线 ${Math.min(G.state.quest.index, G.QUESTS.length)}/${G.QUESTS.length}`,
    render: () => {
      const s = G.state, q = G.Quests.current(s), list = G.Quests.errands(s);
      let h = '';
      const ready = list.filter((e) => e.done).concat(q && q.done ? [q] : []);
      if (ready.length > 1) h += `<div class="btns"><button class="act wide go" data-a="all">一起领<small>${ready.length} 件做好了，共 ${ready.reduce((n, e) => n + e.def.reward, 0)} 金币</small></button></div>`;
      if (q) {
        h += `<div class="big">${esc(q.def.text)}</div><div class="note">${esc(q.def.hint)}</div>`;
        if (q.goal > 1) h += `<div class="kv"><span>进度</span><b>${q.cur}/${q.goal}</b></div><div class="bar green"><i style="width:${Math.round((q.cur / q.goal) * 100)}%"></i></div>`;
        h += `<div class="kv"><span>奖励</span><b>${ico('coin', 's')}${q.def.reward}</b></div>`;
        if (q.done) h += '<button class="act wide go" data-a="claim">领奖</button>';
        const next = G.QUESTS.slice(q.index + 1, q.index + (list.length ? 3 : 4));
        for (const d of next) h += `<div class="kv dim"><span>${esc(d.text)}</span><b>${ico('coin', 's')}${d.reward}</b></div>`;
      } else h += '<div class="note">主线都做完了。小馆是你的了，慢慢经营吧。</div>';
      const sides = G.Side.list(s), sea = (e) => e.id === 'sea';
      h += sideHtml(sides.filter(sea), '出海', '海上有六盏灯') + sideHtml(sides.filter((e) => !sea(e)), '支线', G.Lore.TITLE);
      if (list.length) h += `<div class="sec">见识 <small>做不做都行，挑一件喜欢的先做</small></div>${list.sort((x, y) => y.done - x.done).map((e) => errandRow(s, e)).join('')}`;
      return h;
    },
    on: (a, d) => {
      if (a === 'claim') G.Quests.claim(G.state);
      else if (a === 'all') G.Quests.claimAll(G.state);
      else if (a === 'side') G.Quests.claimSide(G.state, d.id);
      else if (a === 'pin') G.Quests.pin(G.state, d.id);
      else if (a === 'again') { P.close(); G.Scenes.again(G.Side.list(G.state).find((e) => e.id === d.id).seen); return; }
      P.redraw();
      G.UI.refresh();
    },
  });

  // ---------- 设置 ----------
  const STICK = { left: '左边', right: '右边', off: '不用' };
  const ZOOMS = [[0.75, '小'], [1, '中'], [1.35, '大']];
  // 怎么玩：分五页，一页一类。每条是 [叫什么, 怎么玩]
  const HELP = {
    start: ['上手', [
      ['走路', '左手推摇杆，左半边按哪儿都行。想去哪儿也可以直接点，点任务旁的箭头自动前往。键盘用方向键或 WASD。'],
      ['动作键', '右下角的圆按钮，做身边最近的一件事：叉鱼、上菜、收鱼笼、砍树、进屋。叉鱼、砍树可以按住不放。键盘按空格。'],
      ['看别处', '右半边拖一拖，能看遍整个村子，一走动就回来。两根手指捏一捏，画面放大缩小。'],
      ['抓鱼', '徒手点鱼会走近抓一次，用鱼叉要在圈内瞄准。闪光的是大个头：按住往回拉，它发力时松手。'],
      ['楼上楼下', '小馆 3 级以后盖起屋顶：人在外头看见整栋楼，走进门就掀开屋顶，上了二楼就看二楼。在外头点一下楼，就走进店里。'],
      ['小屋', '每天在这儿醒来，夜里回来上床，结束这一天。23 点半以前躺下，明天中午前走路快两成。'],
      ['任务', '屏幕上那张条子就是眼下要做的，点一下看怎么做，点旁边的箭头带你去。支线讲到哪儿、在等什么，也写在任务里。小馆 3 级往后还多一串「见识」：不分先后，挑喜欢的先做。'],
    ]],
    stock: ['备料', [
      ['鱼笼', '小馆西边的河里有只笼子，放着自己进鱼，过一夜准满。隔一会儿去收一趟。第 2、4、8、12 天能各添一只，收一只就全收。'],
      ['渔机', '捞鱼水车第 7 天能造，捞河里的；起网机第 12 天能造，捞海里的。自己装箱，缺什么先捞什么，每天要点保养费。在「建造」里点鱼的图案，能划掉不想捞的。'],
      ['运输线', '第 8 天起，一级一级接过去：先是鱼笼和水车，再是起网机、菜园，后头货郎的菜也自己来，最后连上菜都有水道漂着去。接上了就不用跑腿去收。'],
      ['东山', '出了村口往东，山上罩着雾，路塌了十年。小馆 3 级以后，留神哪天早上门口来了谁，落石就能动手清了。上去砍树采石，再造伐木风车和采石吊架，木头石头自己往箱子里攒。'],
      ['时令', '地上会闪光的就是时令料：秋天桂花、冬天冬笋、春天艾草、夏天荷叶，走过去就捡起来，货郎也卖。时令菜只有当季能做，客人爱点。'],
      ['鱼汛', '每天都来，看顶上的横幅。连抓五条多送一条，鱼篓满了也装得下。'],
      ['木石', '砍树、采石，或者找货郎买。平价的每天一车，卖完再要，一车比一车贵。'],
      ['工棚', '小馆 2 级能盖。雇一位工匠就能多盖一处，最多三处一起动工，没工地的日子不要工钱。等不及就加急，多花点金币，当场盖好。'],
      ['仓库', '小馆 3 级能盖二号仓库，4 级能盖三号，装得下多少加在一起算。'],
      ['帮手', '日子到了，一样一样放开：服务员第 4 天，杂工第 5 天，渔夫第 6 天，厨师第 10 天。带回来的东西先放进小馆门口的收货筐，再进仓库。谁干了多少，「居民」和每晚的日结里都写着。'],
      ['练手艺', '在「居民」里花金币教他们，学徒能一直练到行家。练高一级，干活快一截，带回来的也多，工钱也跟着涨。'],
    ]],
    shop: ['开店', [
      ['点单', '客人坐下才说想吃什么，单子排在屏幕上边。点一张就去灶台做那道，做好了单子变黄，再点就端过去。有的只说个大概，合得上就行。'],
      ['菜单', '在灶台的「菜单」里撤下不想卖的菜，客人就不点它。料够做几份，才放几位进门。'],
      ['掌勺', '踩准火候马上出锅，「完美」的菜卖贵三成。不想动手就慢煮。'],
      ['手艺', '同一道菜亲手做得多，就成了拿手菜：每锅多得几份，还能挑一条路子。'],
      ['教厨师', '厨师只会你教过的菜。亲手做出一锅「完美」，或者做过两锅，他就学会了。'],
      ['吃腻了', '同一道菜一天卖过 10 份，再卖一份比一份便宜，第二天就好。换着花样卖。'],
      ['老汤锅', '开门前和营业的时候，自己捞鱼笼里的鱼煮汤。客人等急了先盛一碗垫垫，肯多等一会儿。在灶台里定每桌备几碗。'],
      ['送餐', '连着点客人，会依次送过去。上菜越连贯，小费越多。拖动可以中断。'],
      ['点名', '金边的单子是慕名来的，专点一道现做的菜，付双倍。'],
      ['钟点', '午市 11 点到 14 点，晚市 17 点到 22 点，到点自己开门、自己收牌，雇没雇人都一样。你走远了、又没服务员，客人先不进门。点底下的灯笼看牌子，饭点里也能提早收。'],
      ['由头', '一天一个样：商队过境，中午人多、爱吃辣；下雨天人少，来了坐得住。今天爱点的菜点的人多，还卖贵一成。牌子上、日程里都写着明天的。四季也不同，夏天要到天黑才热闹。'],
      ['歇一歇', '离开门还早，又没别的事，就点「歇到开门」，几秒就过去了。鱼笼、工地、帮手一样不耽误，点一下就起来。'],
      ['渔火', '上菜、好手艺、大鱼都给灯笼添火。满了点亮它，菜价翻倍，客人涌进来。一天里越点越难攒满，挑人多的时候点。'],
      ['订桌', '第 2 天起，早上桌上有两张条子，挑一张接下。到点来一桌人，都吃说好的那道菜，全端上了另给谢礼。'],
      ['货船', '第 2 天起每天早上 8 点靠在小河东岸，拿木头、石头和金币换三箱鱼。'],
      ['鱼宴', '隔几天办一场，提前两天贴告示。主题菜卖双倍价，卖得多就得匾，一直卖得贵。点顶上的日期看日程。'],
      ['锦囊', '接待够人数就抽一个，三张里选一张，一直管用。没见过的先摆出来。'],
      ['抽签', '签是挣来的：街坊的新鲜事、过节玩一回、鱼宴得金匾、食单和见识攒够数、小馆升级。攒着随时抽，点右上角的签筒。多数管两三天，几支能一起管用；都不中意，能换一批。'],
      ['试菜', '灶台上挑两三样料下锅，配对了就学会一道新菜。'],
    ]],
    life: ['日子', [
      ['食单', '一个节气有一道菜，前后三天做得了，料找货郎买。当天卖贵一半，客人抢着点，卖多少份都不算吃腻。冬至记得喝羊肉汤。头一回做出来盖一个戳，每四个得一支签，二十四个齐了送一架屏风。'],
      ['节气', '一天过一个节气，二十四天是一年。四季各有一种鱼正当季，过节有过节的热闹。点顶上的日期看年历。'],
      ['节庆台', '逢年过节，广场上搭起台子：包饺子、放烟花、猜灯谜、赛龙舟、做月饼。玩一回有节礼，还学会那道节日菜，节前两天到节后一天都能卖。'],
      ['支线', '有的客人吃完了不走，是有话要说。话听到了，沙滩、山路和二楼才好动工。没招呼好也不要紧，过一阵他还来。听过的，在任务里能回看。'],
      ['客栈', '小馆 4 级，有人在门口的长凳上过了一夜，二楼就能盖客房。傍晚来人投宿，要热水、要热菜就送上去，早上退房付钱，走了把床铺好。也能请一位小二来办。'],
      ['家书', '隔几天早上，小屋桌上有他的信，常带着东西。回他哪一句，下封信里会接着说。'],
      ['心愿', '小屋墙上那串灯。做成一桩亮一盏，有赏钱，夜里来的客人也多一点。做不完也不要紧，中秋他照样回来。'],
      ['新鲜事', '每天早上或午后，有人在门口等你，头上冒着感叹号，走过去说说话，就有一件新鲜事。左上角的紫色横幅写着做到哪儿、还剩多久，点一下给你带路。店里忙的时候它自己收起来，没赶上也有一半的礼。三十天以后，街坊每天送来两张委托，挑一张做，不挑也行。'],
      ['布置小屋', '第 5 天起能扩建小屋、买家具。进屋点「布置」，点一件家具，再点个地方放下；按住放好的能拖着挪，点一下能收起来。屋里越温馨，好处越多。'],
      ['衣橱', '第 4 天起小屋里有衣橱，点一下就换上。穿得应景，比如下雪穿棉袄、过节戴灯笼，小费多一成。'],
      ['猫一家', '馋猫来偷菜别赶，喂三次它就跟你回家。每天摸摸、喂喂、逗逗，下雨下雪的晚上它会带小猫来。收养的小猫在二楼客栈里玩，房钱也跟着涨。'],
    ]],
    trip: ['出门', [
      ['出海', '小馆 3 级、码头也修好以后，留意码头底下漂来了什么。船造好就泊在沙滩东头：点它，「照单装」一按，把出餐台上的菜装满，推摇杆开出去。右下角的按钮是加把劲，跟前有灯就靠过去。'],
      ['渔火', '海上有六盏灯，傍晚 5 点亮，各点各的口味。屏幕边上的亮点就是它们的方向，边上带只小碗的在等饭吃。菜越热卖得越贵，凉透了也照原价收。'],
      ['海上', '追上鱼群就进网，箱子、瓶子开过去就捡起来，头顶冒着一道菜的小船会买你的。撞上礁石只洒点汤。从哪儿都能返航，没送出去的菜放回出餐台。'],
      ['大集', '出村口往南的沙滩空了十年。小馆 2 级以后，等有人在店里押下一块竹牌，那儿就能重新开集。多出来的鱼和木石有人收，还有便宜的鲜货。每三天赶一回集，人最多。'],
      ['摆摊', '大集上有你自己的摊位。摆几样东西，请买主来看：他开价，你说「再添点」。看他脸色，快恼了就成交，加过头他就走了。'],
      ['游艺', '大集 2 级有套圈和捞金鱼，3 级有赛螃蟹；月牙镇能赛骆驼，云顶镇能滑雪橇。每样每天头三把给彩头；大集上的三样，赶集那天加倍。'],
      ['彩头铺', '彩头拿来换大堂里的摆设，摆上就一直管用。捞到的金鱼养在缸里，每养一种，客人多一点。'],
      ['衣裳', '大集 3 级开布庄，买了就换上，也挂进小屋的衣橱。去过外镇，那边的衣裳也能裁。'],
      ['看戏', '大集 4 级搭起戏台，赶集和过节的晚上 6 点开锣。看完一出，当晚小费多三成。'],
      ['观海轮', '大集升到 5 级转起来，一天能坐一回，看得见官道的尽头。坐过了，当天走路都轻快。'],
      ['邻镇', '东山路一段一段往外修，故事讲到哪儿，路就能修到哪儿：2 级通到沙漠里的月牙镇，3 级通到雪山下的云顶镇，坐村东驿站的车。镇上能问口味、买当地的料、叉当地的鱼、跟掌勺的学菜。鱼和料先背在自己身上，回村才放进鱼篓；那儿的鱼，厨师等客人点了才用，不会拿去备菜。单程半个钟头。你出门以后，小馆到了饭点照样开门，厨师和服务员都雇齐了，客人才有人照应。'],
      ['改良', '去过外镇，那边的人就会来小馆吃饭、住店。在灶台翻到「改良」，挑一道菜加一到三样料，请人尝尝。五样味道越接近那边的口味，星越多，一颗星多付两成。'],
      ['分店', '在一个镇攒够 15 颗星，镇上的空铺子就能盘下来开分店。每天早上送账来，还捎当地的鱼和料；菜改得越合口味，账越多。'],
    ]],
  };
  P.define('settings', {
    title: '设置',
    render: () => {
      const s = G.state;
      const st = G.Save ? G.Save.describe() : { local: '', cloud: '' };
      return `
        <div class="kv"><span>摇杆</span>${seg('stick', Object.entries(STICK), s.settings.stick)}</div>
        <div class="kv"><span>画面大小</span>${seg('zoom', ZOOMS, s.settings.zoom)}</div>
        <div class="kv"><span>人在外头时的小馆</span>${seg('roof', [[1, '整栋楼'], [0, '只看一楼']], s.settings.roof ? 1 : 0)}</div>
        <div class="kv"><span>声音</span><button class="act alt" data-a="sound">${ico(s.settings.sound ? 'sound' : 'mute')}</button></div>
        <div class="kv"><span>震动（支持的设备）</span><button class="act alt" data-a="haptics">${s.settings.haptics ? '开' : '关'}</button></div>
        <div class="kv"><span>本机存档</span><b style="font-size:14px">${esc(st.local)}</b></div>
        ${st.cloud ? `<div class="kv"><span>云端存档</span><b style="font-size:14px">${esc(st.cloud)}</b></div>` : ''}
        <div class="sec">怎么玩</div>
        <div class="filters top-tabs">${Object.keys(HELP).map((k) => `<button data-a="help" data-id="${k}" class="${k === (cur.tab = cur.tab || 'start') ? 'selected' : ''}">${HELP[k][0]}</button>`).join('')}</div>
        <div class="legend">${HELP[cur.tab][1].map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('')}
        </div>
        ${s.tale.from ? '<button class="act wide alt" data-a="opening">再看一遍开场</button>' : ''}
        <button class="act wide alt" data-a="versions">${G.VERSION} ${G.VERSIONS[0].name} · 看看更新了什么</button>
        <div class="btns"><button class="act alt" data-a="reset">重新开始</button><button class="act go" data-a="save">马上存档</button></div>
        <claude-share class="share" hidden><button class="act alt wide" type="button">把游戏分享给朋友</button></claude-share>`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'help') { cur.tab = d.id; P.redraw(); }
      else if (a === 'stick') { s.settings.stick = d.v; P.redraw(); G.UI.refresh(); }
      else if (a === 'zoom') { G.Render.zoom(+d.v); P.redraw(); }
      else if (a === 'roof') { s.settings.roof = d.v === '1'; P.redraw(); }
      else if (a === 'sound') {
        s.settings.sound = !s.settings.sound;
        if (G.Audio) G.Audio.setEnabled(s.settings.sound);
        P.redraw();
      } else if (a === 'haptics') {
        s.settings.haptics = !s.settings.haptics;
        P.redraw();
      } else if (a === 'versions') {
        P.open('fresh');
      } else if (a === 'opening') {
        P.close();
        G.Scenes.again(['prologue']);
      } else if (a === 'save') {
        const ok = G.Save && G.Save.now('manual');
        G.UI.toast(ok ? '存好了' : '这台设备现在存不了档', ok ? 'good' : 'warn');
        P.redraw();
      } else if (a === 'reset') {
        P.confirm({
          title: '重新开始',
          text: '现在的进度会被清掉，从第一天重新来。确定吗？',
          yes: '重新开始', no: '算了',
          onYes: () => {
            P.close();
            if (G.Save) G.Save.wipe();
            G.Main.begin(G.newState());
            if (G.Save) G.Save.now('reset');
          },
        });
      }
    },
  });
})(globalThis.G = globalThis.G || {});
