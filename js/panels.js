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
    if (!def.modal) {
      shade.addEventListener('click', P.close);
      sheet.querySelector('.x').addEventListener('click', P.close);
    }
    cur.body.addEventListener('click', (e) => {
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
      : G.Trap.count(s) < 2 ? '鱼笼里没鱼了，进了鱼再煮' : `营业时汤不到 ${G.Pot.line(s)} 碗就自己煮。客人等急了，会先盛一碗垫垫`;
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
  const needsHtml = (s, id) => {
    const r = G.RECIPES[id];
    return Object.keys(r.needs).map((it) => {
      const have = s.inv[it] || 0;
      return `<span class="need ${have >= r.needs[it] ? 'ok' : 'lack'}">${ico(it, 's')}${esc(itemName(it))} ${have}/${r.needs[it]}</span>`;
    }).join('');
  };

  /** 会做的菜：有人点的排最前，再是合随口点那几位的、鱼宴的主题菜、别的料齐的，最后是缺料的。 */
  function recipes(s) {
    const { n: want, fit } = asked(s), hot = cur.hint;
    const rank = (id) => (!G.Cooking.wokMax(s, id) ? (want[id] ? 4 : 5) : hot ? (G.Orders.match(hot, id) ? 0 : 3) : want[id] ? 0 : fit[id] ? 1 : G.Feast.hot(s, id) ? 2 : 3);
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)).sort((a, b) => rank(a) - rank(b));
    let h = '';
    for (const id of ids) {
      const n = G.Cooking.wokMax(s, id) * G.serves(id);
      const badge = (want[id] ? `<span class="lv gold">${want[id]} 桌点了</span>` : fit[id] ? `<span class="lv gold">「${fit[id]}」配得上</span>` : '') + (G.Orders.on(s, id) ? '' : '<span class="lv off">没上架</span>') + (G.serves(id) > 1 ? `<span class="lv">一份料出 ${G.serves(id)} 份</span>` : '') + (G.Feast.hot(s, id) ? '<span class="lv red">鱼宴 双倍价</span>' : '') + (s.daily.special === id ? '<span class="lv">今日推荐</span>' : '') + craftBadge(s, id);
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
    let h = `<div class="note">客人只点上架的菜。撤下便宜的，鱼就留着做贵的；可点得到的菜每多一种，客人多一成。</div>
      <div class="wallet"><span>上架 ${on.length}/${ids.length} 道</span><span>有料的 ${now} 种</span><span>招客 +${Math.max(0, Math.round((G.Restaurant.appeal(s) - 1) * 100))}%</span></div>`;
    for (const id of ids) {
      const up = on.includes(id);
      h += `<div class="row food${up ? '' : ' off'}">${ico(id, 'l')}<div>
        <div class="name">${esc(G.RECIPES[id].name)} ${price(G.menuPrice(s, id))} ${s.daily.special === id ? '<span class="lv">今日推荐</span>' : ''}</div>
        <div class="needs">${needsHtml(s, id)}</div></div>
        <div class="acts"><button class="act ${up ? 'go' : 'alt'}" data-a="shelf" data-id="${id}" aria-pressed="${up}">${up ? '上架中' : '没上架'}</button></div></div>`;
    }
    return h;
  }

  /** 没学会的隐藏菜：只看得出主料。 */
  const clueHtml = (s, id) => G.Lab.clue(s, id).map((it) => (it ? `<span class="need">${ico(it, 's')}${esc(itemName(it))}</span>` : `<span class="need">${ico('ask', 's')}</span>`)).join('');

  function book(s) {
    const known = G.RECIPE_ORDER.filter((id) => !G.RECIPES[id].hidden || s.known[id]);
    let h = `<div class="note">学会了 ${known.length}/${G.RECIPE_ORDER.length} 道。打问号的菜要自己试出来，或者听熟客讲。</div>`;
    for (const id of G.RECIPE_ORDER) {
      const r = G.RECIPES[id], got = known.includes(id), can = G.Cooking.unlocked(s, id);
      h += `<div class="row food${can ? '' : ' locked'}">${ico(got ? id : 'ask', 'l')}<div>
        <div class="name">${got ? esc(r.name) + ' ' + price(G.menuPrice(s, id)) : '？？？'}</div>
        <div class="needs">${got ? needsHtml(s, id) : clueHtml(s, id)}</div></div>
        <div class="acts"><small>${can ? `做过 ${s.stats.cooked[id] || 0} 份` : got ? `灶台 ${stoveLevelFor(r.tier)} 级解锁` : '还没学会'}</small></div></div>`;
    }
    return h;
  }

  // ---------- 试菜 ----------
  function lab(s) {
    const mix = cur.mix = cur.mix.filter((it) => s.inv[it] > 0);
    const items = Object.keys(G.ITEMS).filter((it) => s.inv[it] > 0);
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

  const KITCHEN_TABS = { known: recipes, menu, lab, book };
  function refreshKitchen() {
    const s = G.state;
    cur.body.querySelector('.kitchen').innerHTML = kitchen(s);
    cur.body.querySelector('.potbox').innerHTML = cur.tab === 'known' ? potLine(s) : '';
    cur.body.querySelector('.recipes').innerHTML = KITCHEN_TABS[cur.tab](s);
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
    const s = G.state;
    if (G.Trap.fish(s)[it]) {                          // 笼里就有，去收更快
      P.close();
      G.Sim.visit(G.map.objects.find(o => o.act === 'trap'));
    } else if (G.FISH[it]) {
      const f = G.Fishing.nearest(G.player.x, G.player.y, Infinity, f => f.sp === it && !G.Fishing.hidden(f));
      P.close();
      if (G.tool(s).tier < G.FISH[it].tier) return G.UI.toast('请先升级渔具台', 'warn');
      if (f) G.Sim.navigate({ fish: f });
      else G.UI.toast(`${itemName(it)}出没时间 ${G.FISH[it].from}–${G.FISH[it].to} 时`);
    } else {
      P.close();
      G.Sim.visit(G.map.objects.find(o => o.act === 'shop'));
    }
  }

  /** 灶台打开时先说的那句话。 */
  const kitchenTip = (s) => (G.Feast.today(s) ? `今天是${G.THEMES[s.feast.theme].name}，主题菜卖双倍价`
    : s.stats.cookedTotal < 20 ? '每天推荐一道菜，售价 +20%，点的人也多' : '同一道菜亲手做得多，越做越拿手，每锅多得几份');

  P.define('cook', {
    title: '灶台',
    sub: () => `${G.state.buildings.stove} 级 · 等餐计时暂停`,
    render: (arg) => {
      cur.tab = (arg && arg.tab) || 'known';
      cur.hint = (arg && arg.hint) || '';
      cur.pending = -1;
      cur.mix = [];
      return `<div class="kitchen"></div><div class="potbox"></div>
        <div class="filters"><button data-a="known">菜谱</button><button data-a="menu">菜单</button>${G.Lab.open(G.state) ? '<button data-a="lab">试菜</button>' : ''}<button data-a="book">图鉴</button></div>
        <div class="feedback" aria-live="polite">${esc((arg && arg.note) || (cur.hint ? `客人说「${G.Orders.HINTS[cur.hint]}」，挑一道合适的` : kitchenTip(G.state)))}</div>
        <div class="recipes"></div>`;
    },
    on: (a, d) => {
      const s = G.state;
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
  const WHERE = { river_shallow: '浅河', river_deep: '深河', beach: '沙滩', sea_shallow: '近海', sea_deep: '深海', sea_far: '远海' };

  const BAG_TABS = {
    bag: ['背包', (s) => {
      const fish = Object.keys(G.ITEMS).filter((id) => G.ITEMS[id].kind === 'fish' && (s.inv[id] || 0) > 0);
      const tool = G.tool(s);
      let h = `<div class="sec">鱼篓 <small>${G.fishCount(s)}/${G.fishCap(s)}${s.buildings.storage < 3 ? '，建仓库能装更多' : ''}</small></div>`;
      h += fish.length ? `<div class="grid">${fish.map((id) => cell(id, s.inv[id])).join('')}</div>` : '<div class="note">空空的。走到水边，点圈里的鱼就能抓。</div>';
      h += '<div class="sec">配菜 <small>货郎那里买，菜园也长蔬菜</small></div><div class="grid">';
      for (const id of ['veg', 'rice', 'spice']) h += cell(id, s.inv[id] || 0, (s.inv[id] || 0) > 0 ? '' : 'dim');
      h += '</div>';
      const ready = G.DISH_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
      h += '<div class="sec">出餐台上的菜</div>';
      h += ready.length ? `<div class="grid">${ready.map((id) => cell(id, s.dishes[id], s.fine[id] ? 'fine' : '')).join('')}</div>` : '<div class="note">空着。客人点了菜，去灶台现做。</div>';
      h += '<div class="sec">渔具</div>' + line(tool.hand ? 'hand' : 'spear', tool.name, `够得着 ${tool.range} 格${tool.hand ? '，只抓得住小鱼小虾和蟹贝。建渔具台就有鱼叉' : tool.pierce > 1 ? '，一叉能中两条' : ''}`);
      h += '<div class="sec">街灯颜色</div><div class="filters">';
      for (const [id, name] of Object.entries({ gold: '暖黄', red: '朱红', jade: '青玉' })) h += `<button data-a="lantern" data-id="${id}" class="${s.lantern === id ? 'selected' : ''}">${name}</button>`;
      return h + '</div>';
    }],
    perks: ['锦囊', (s) => {
      const card = G.CARDS[G.card(s)], mine = Object.keys(s.perks), next = G.Perks.next(s);
      let h = '';
      if (card) h += '<div class="sec">今天的签</div>' + line(card.icon, card.name, card.desc);
      else if (G.Cards.offer(s).length) h += '<div class="sec">今天的签</div><button class="act wide" data-a="open" data-id="cards">抽今天的签</button>';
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
        const lines = [d.zones.map((z) => WHERE[z]).join('、'), d.to < 24 || d.from > 6 ? `${d.from}–${d.to} 点` : '全天'];
        if (n) lines.push(`最大 ${s.records[id] || d.cm} 厘米`, `抓过 ${n} 条`);
        else lines.push(d.tier ? `渔具 ${d.tier} 级` : '徒手能抓');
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
      const cat = s.cat;
      h += `<div class="person"><div class="who"><img class="face cat" src="${G.Extras.cat('front').toDataURL()}" alt="" draggable="false">
        <div><div class="name">馋猫 <span class="lv${cat.home ? '' : ' off'}">${cat.home ? '住下了' : `喂过 ${cat.fed} 次`}</span></div>
        <div class="desc">${cat.home ? '每天早上叼两条鱼来，客人也更愿意等' : `常来偷吃。喂够 ${G.Events.CAT_TAME} 次，它就赖着不走了`}</div></div></div></div>`;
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
        <div>现在是${G.fmtTime(s.clock)}。${s.clock < 20 ? '天还早，' : ''}睡觉会直接结束今天。没卖完的菜和鱼都会留到明天。</div>
        <div class="note">${s.clock <= G.Home.REST_BY ? '现在睡，能睡足：明天中午前走路快两成。' : `${hm(G.Home.REST_BY)} 以前睡下，第二天中午前走路快两成。`}</div>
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

  // ---------- 三张里选一张：锦囊、抽签 ----------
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

  P.define('cards', {
    title: '今日抽签',
    sub: () => today(G.state),
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio && G.Audio.play('deal'),
    render: () => `<div class="note center">选一根，今天一整天都有效。</div>${picks(G.Cards.offer(G.state), G.CARDS)}`,
    on: (a, d) => {
      if (a !== 'pick' || tooSoon() || !G.Cards.choose(G.state, d.id)) return;
      P.close();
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
        <div class="note">装满过 ${s.boat.loads} 船，再装满 ${G.Boat.EVERY - (s.boat.loads % G.Boat.EVERY)} 船就送一次锦囊。</div>`;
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
  const themeDishes = (s, theme) => `<div class="grid">${G.Feast.dishes(theme).map((id) => {
    const seen = !G.RECIPES[id].hidden || s.known[id], can = G.Cooking.unlocked(s, id);
    const cost = G.menuPrice(s, id) * (G.Feast.hot(s, id) ? 1 : G.Feast.TIMES);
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
    const t = G.Year.next(s), q = G.Year.SEASONS[t.season];
    return `明天${t.term ? t.term + '，' : ''}${SKY[t.sky]}。${q ? `入${q.name[0]}了，${itemName(q.fish)}正当季。` : ''}${t.fest ? `${t.fest.name}：${t.fest.desc}。` : ''}`;
  };
  /** 一年的日历：二十四格，一格一个节气，底色是四季。 */
  function yearHtml(s) {
    const Y = G.Year, of = Y.of(s), first = s.day - of, f = Y.fest(s), left = Y.left(s);
    if (!of) return '';
    const cells = Y.TERMS.map((t, i) => {
      const day = first + i + 1, g = Y.fest(s, day);
      return `<div class="${Y.season(s, day)}${day < s.day ? ' past' : day === s.day ? ' on' : ''}"><b>${t}</b><small>${g && g.name !== t ? g.name : ''}</small></div>`;
    }).join('');
    return `<div class="sec">${s.tale.home && Y.year(s) > 1 ? `第 ${Y.year(s)} 年` : '这一年'} <small>${left ? `离中秋还有 ${left} 天` : '今天就是中秋'}</small></div><div class="year">${cells}</div>
      ${f ? `<div class="note"><u>${f.name}</u>${f.desc}。</div>` : ''}<div class="note"><u>当季</u>${itemName(Y.fish(s))}多五成，用它做的菜卖贵 ${pct(Y.MARKUP)}。</div>`;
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
      : ['open', x.kind === 'lunch' ? '午市，客人多' : '晚市，客人最多'];
    return `<div class="when${past ? ' past' : s.clock >= x.from ? ' on' : ''}"><b>${hm(x.from)}${x.to ? `<small>到 ${hm(x.to)}</small>` : ''}</b>${ico(icon)}<span>${esc(text)}</span></div>`;
  }
  P.define('plan', {
    title: '日程',
    sub: () => `${today(G.state)} · ${hm(G.state.clock)}`,
    render: () => {
      const s = G.state, theme = G.Feast.theme(s), t = G.Feast.today(s), next = G.Feast.nextDay(s.day + (t ? 1 : 0));
      let feast = '<div class="sec">鱼宴</div>';
      if (theme) feast += poster(s, theme) + (t ? `<div class="note">已经卖出 ${t.sold} 份主题菜。</div>` : `<div class="note">${fishOf(theme)}正多，先攒着。开宴那天，这些菜卖双倍价。</div>`) + themeDishes(s, theme) + goalsHtml(s);
      else feast += `<div class="note">下一场在第 ${next} 天，提前两天贴告示，说办什么宴。</div>`;
      return `<div class="duo"><div><div class="sec">今天</div>${G.Events.timetable(s).map((x) => timeRow(s, x)).join('')}
        <div class="note">${tomorrow(s)}</div></div><div>${yearHtml(s)}${feast}</div></div>
        <div class="sec">挂着的匾 <small>让这类菜一直卖得贵</small></div>
        <div class="plaques">${Object.keys(G.THEMES).map((id) => { const m = s.plaques[id] || 0; return `<div class="${m ? '' : 'off'}">${ico('plaque' + m, 'l')}<b>${G.THEMES[id].name}</b><small>${m ? '+' + pct(G.Feast.MARKUP[m]) : '还没得'}</small></div>`; }).join('')}</div>`;
    },
  });

  // ---------- 馋猫 ----------
  P.define('cat', {
    title: '馋猫',
    dialog: true,
    render: () => {
      const s = G.state, food = G.Events.catFood(s), left = G.Events.CAT_TAME - s.cat.fed;
      return `<div class="center"><img class="cat-pic" src="${G.Extras.cat('front').toDataURL()}" alt="" draggable="false"></div>
        <div class="ask center">它盯上了出餐台上的菜。<br>${G.UI.phrases(`${left > 1 ? `喂它 ${left} 次，就会住下来` : '再喂一次，它就住下来了'}：每天叼两条鱼给你，客人也更愿意等。`)}</div>
        <div class="btns"><button class="act alt" data-a="shoo">赶走</button>
        <button class="act go" data-a="feed" ${food ? '' : 'disabled'}>${food ? `喂一条${esc(itemName(food))}` : '没有鱼可喂'}</button></div>`;
    },
    on: (a) => {
      P.close();
      if (a === 'feed') G.Events.feed(G.state); else G.Events.shoo();
      G.UI.refresh();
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
      if (sum.wages) tiles += tile('发工资', `${ico('coin', 's')}−${sum.wages}`, 'minus');
      right += `<div class="tiles">${tiles}</div>`;
      if (sum.quit && sum.quit.length) right += `<div class="note">工资不够，${esc(sum.quit.join('、'))}明天不来上班了。</div>`;
      if (sum.built) right += `<div class="note">夜里，${esc(sum.built)}完工了。</div>`;
      return `<div class="duo"><div>${left}</div><div>${right}</div></div>
        <div class="note">${G.Tale.coming(G.state) ? '算日子，明早该有他的信了。' : ''}${G.Year.left(G.state) === 1 && !G.state.tale.home ? '他明晚就到。' : ''}${tomorrow(G.state)}${G.state.feast.day === G.state.day + 1 ? `明天开${G.THEMES[G.state.feast.theme].name}，手上的${fishOf(G.state.feast.theme)}留着用。` : '早上先抽签，选明天的花样。'}</div>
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
  const wallet = () => {
    const s = G.state;
    return `<div class="wallet"><span>${ico('coin')}${s.coins}</span><span>${ico('wood')}${s.wood}</span><span>${ico('stone')}${s.stone}</span></div>`;
  };

  function buildRow(id, focus) {
    const s = G.state, B = G.Building;
    const lv = B.level(s, id);
    const cost = B.nextCost(s, id);
    const site = s.construction && s.construction.id === id ? s.construction : null;
    const can = B.canUpgrade(s, id);
    let info = '';
    if (lv > 0) info += `<div class="desc">现在：${esc(G.buildingEffect(id, lv))}</div>`;
    if (cost) info += `<div class="desc next">${lv > 0 ? '升级后' : '建好后'}：${esc(G.buildingEffect(id, lv + 1))}</div>`;
    let act = '';
    if (site) {
      info += `<div class="bar"><i style="width:${Math.round(B.progress(s, id) * 100)}%"></i></div><div class="desc">施工中，还要 ${realTime(site.hoursLeft)}</div>`;
    } else if (!cost) {
      act = '<span class="maxed">满级</span>';
    } else {
      info += `<div class="needs">${P.costHtml(cost)}<span class="need">${ico('sun', 's')}${realTime(cost.hours)}</span></div>`;
      for (const r of can.reasons) {
        if (r.code === 'restaurant' || r.code === 'houses' || r.code === 'served') info += `<div class="desc warn">${esc(r.text)}</div>`;
      }
      act = `<button class="act${lv > 0 && !focus ? '' : ' go'}" data-a="build" data-id="${id}" ${can.ok ? '' : 'disabled'}>${lv > 0 ? '升级' : '建造'}</button>`;
    }
    return `<div class="row build${focus ? ' focus' : ''}">
      <img class="pic" src="${G.Objects.previewUrl(id, lv + (site ? 1 : 0))}" alt="" draggable="false">
      <div><div class="name">${esc(G.buildingName(id))} <span class="lv${lv > 0 ? '' : ' off'}">${lv > 0 ? lv + ' 级' : '未建'}</span></div>${info}</div>
      <div class="acts">${act}</div></div>`;
  }

  P.define('build', {
    title: '建造',
    sub: () => (G.state.construction ? `${G.buildingName(G.state.construction.id)}施工中` : '一次只能盖一处'),
    render: (arg) => {
      const s = G.state;
      const focus = arg && arg.id && G.BUILDING_IDS.includes(arg.id) ? arg.id : null;
      const site = s.construction ? s.construction.id : null;
      const firstEmpty = G.HOUSE_IDS.find((id) => !s.buildings[id]);
      // 没盖的民居只列一间，免得列表太长
      let ids = G.BUILDING_IDS.filter((id) => !G.HOUSE_IDS.includes(id) || s.buildings[id] > 0 || id === focus || id === site || id === firstEmpty);
      const top = [focus, site].filter((id, i, a) => id && a.indexOf(id) === i);
      ids = top.concat(ids.filter((id) => !top.includes(id)));
      return wallet() + ids.map((id) => buildRow(id, id === focus)).join('');
    },
    on: (a, d) => {
      if (a !== 'build') return;
      const s = G.state;
      const cost = G.Building.nextCost(s, d.id);
      if (!G.Building.start(s, d.id)) { P.redraw(); return; }
      P.close();
      G.UI.toast(`${G.buildingName(d.id)}开工了，要 ${realTime(cost.hours)}`, 'good');
      G.UI.refresh();
    },
  });

  // ---------- 货郎 ----------
  P.define('shop', {
    title: '货郎',
    sub: () => (G.has(G.state, 'bargain') ? '老主顾半价，木石多卖一倍' : '配菜管够，木头石头每天限量'),
    render: () => {
      const s = G.state, B = G.Building;
      let h = wallet();
      for (const item of G.SHOP_ORDER) {
        const limited = item === 'wood' || item === 'stone';
        const max = B.shopMax(s, item);
        const have = limited ? s[item] : s.inv[item] || 0;
        const left = B.shopLeft(s, item);
        const name = limited ? (item === 'wood' ? '木头' : '石头') : itemName(item);
        h += `<div class="row">${ico(item, 'l')}
          <div><div class="name">${esc(name)} ${price(B.price(s, item))}</div>
          <div class="desc">现有 ${have}${limited ? `，今天还剩 ${left}` : ''}</div></div>
          <div class="acts">
            <button class="act" data-a="buy" data-id="${item}" data-n="1" ${max < 1 ? 'disabled' : ''}>买 1</button>
            <button class="act alt" data-a="buy" data-id="${item}" data-n="10" ${max < 2 ? 'disabled' : ''}>买 ${Math.max(2, Math.min(10, max))}</button>
          </div></div>`;
      }
      return h;
    },
    on: (a, d) => {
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

  function personRow(r, focus) {
    const s = G.state, Rs = G.Residents;
    const job = r.job ? G.JOBS[r.job] : null;
    let jobs = `<button class="job${r.job ? '' : ' on'}" data-a="job" data-id="${r.id}" data-job="">歇着</button>`;
    for (const id of G.JOB_ORDER) {
      const def = G.JOBS[id];
      const full = r.job !== id && def.max && Rs.count(s, id) >= def.max;
      jobs += `<button class="job${r.job === id ? ' on' : ''}" data-a="job" data-id="${r.id}" data-job="${id}" ${full ? 'disabled' : ''}>${esc(def.name)}<small>${full ? '满了' : ico('coin', 's') + def.wage}</small></button>`;
    }
    return `<div class="person${focus ? ' focus' : ''}">
      <div class="who">
        <img class="face" src="${face(r)}" alt="" draggable="false">
        <div><div class="name">${esc(r.name)} <span class="lv${job ? '' : ' off'}">${job ? esc(job.name) : '没上班'}</span></div>
        <div class="desc">住在${esc(houseOf(r))} · ${esc(Rs.status(s, r))}</div></div>
      </div>
      <div class="jobs">${jobs}</div>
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
      h += list.map((r) => personRow(r, r === focus)).join('');
      h += '<div class="sec">岗位 <small>工资每天睡觉时发</small></div>';
      h += '<div class="legend">' + G.JOB_ORDER.map((id) => `<b>${esc(G.JOBS[id].name)}</b><span>${esc(G.JOBS[id].desc)}</span>`).join('') + '</div>';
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
      if (a !== 'job') return;
      const r = s.residents.find((x) => x.id === +d.id);
      if (!r) return;
      const job = d.job || null;
      if (r.job === job) return;
      if (!G.Residents.assign(s, r.id, job)) { G.UI.toast('这个岗位满了', 'warn'); P.redraw(); return; }
      G.UI.toast(job ? `${r.name}去当${G.JOBS[job].name}了` : `${r.name}歇着了`, job ? 'good' : '');
      P.redraw();
      G.UI.refresh();
    },
  });

  // ---------- 任务 ----------
  P.define('quest', {
    title: '任务',
    sub: () => `${Math.min(G.state.quest.index, G.QUESTS.length)}/${G.QUESTS.length}`,
    render: () => {
      const s = G.state;
      const q = G.Quests.current(s);
      if (!q) return '<div class="empty">任务全部完成了。小馆是你的了，慢慢经营吧。</div>';
      let h = `<div class="big">${esc(q.def.text)}</div><div class="note">${esc(q.def.hint)}</div>`;
      if (q.goal > 1) h += `<div class="kv"><span>进度</span><b>${q.cur}/${q.goal}</b></div><div class="bar green"><i style="width:${Math.round((q.cur / q.goal) * 100)}%"></i></div>`;
      h += `<div class="kv"><span>奖励</span><b>${ico('coin', 's')}${q.def.reward}</b></div>`;
      h += `<div class="btns"><button class="act wide go" data-a="claim" ${q.done ? '' : 'disabled'}>${q.done ? '领奖' : '还没完成'}</button></div>`;
      const next = G.QUESTS.slice(q.index + 1, q.index + 4);
      if (next.length) {
        h += '<div class="sec">接下来</div>';
        for (const d of next) h += `<div class="kv dim"><span>${esc(d.text)}</span><b>${ico('coin', 's')}${d.reward}</b></div>`;
      }
      return h;
    },
    on: (a) => {
      if (a !== 'claim') return;
      if (G.Quests.claim(G.state)) { P.redraw(); G.UI.refresh(); }
    },
  });

  // ---------- 设置 ----------
  P.define('settings', {
    title: '设置',
    render: () => {
      const s = G.state;
      const st = G.Save ? G.Save.describe() : { local: '', cloud: '' };
      return `
        <div class="kv"><span>声音</span><button class="act alt" data-a="sound">${ico(s.settings.sound ? 'sound' : 'mute')}</button></div>
        <div class="kv"><span>震动（支持的设备）</span><button class="act alt" data-a="haptics">${s.settings.haptics ? '开' : '关'}</button></div>
        <div class="kv"><span>本机存档</span><b style="font-size:14px">${esc(st.local)}</b></div>
        ${st.cloud ? `<div class="kv"><span>云端存档</span><b style="font-size:14px">${esc(st.cloud)}</b></div>` : ''}
        <div class="sec">怎么玩</div>
        <div class="legend">
          <b>走路</b><span>点地面走过去，按住拖动一直走。点树、点石头会去采。点任务旁的箭头自动前往。</span>
          <b>抓鱼</b><span>徒手点鱼会走近抓一次，用鱼叉要在圈内瞄准。闪光的是大个头：按住往回拉，它发力时松手。</span>
          <b>鱼笼</b><span>小馆西边的河里有只笼子，放着自己进鱼，过一夜准满。隔一会儿去收一趟。</span>
          <b>点单</b><span>客人坐下才说想吃什么，单子排在屏幕上边。点一张就去灶台做那道，做好了单子变黄，再点就端过去。有的只说个大概，合得上就行。</span>
          <b>菜单</b><span>在灶台的「菜单」里撤下不想卖的菜，客人就不点它。料够做几份，才放几位进门。</span>
          <b>掌勺</b><span>踩准火候马上出锅，「完美」的菜卖贵三成。不想动手就慢煮。</span>
          <b>手艺</b><span>同一道菜亲手做得多，就成了拿手菜：每锅多得几份，还能挑一条路子。</span>
          <b>老汤锅</b><span>营业时自己捞鱼笼里的鱼煮汤。客人等急了先盛一碗垫垫，肯多等一会儿。在灶台里定每桌备几碗。</span>
          <b>送餐</b><span>连着点客人，会依次送过去。上菜越连贯，小费越多。拖动可以中断。</span>
          <b>点名</b><span>金边的单子是慕名来的，专点一道现做的菜，付双倍。</span>
          <b>收市</b><span>午市、晚市到点自己收牌子，空下来再去砍柴、盖房子。没雇服务员的时候，你走远了客人先不进门。</span>
          <b>渔火</b><span>上菜、好手艺、大鱼都给灯笼添火。满了点亮它，菜价翻倍，客人涌进来。</span>
          <b>节气</b><span>一天过一个节气，二十四天是一年。四季各有一种鱼正当季，过节有过节的热闹。点顶上的日期看年历。</span>
          <b>家书</b><span>隔几天早上，小屋桌上有他的信，常带着东西。回他哪一句，下封信里会接着说。</span>
          <b>心愿</b><span>小屋墙上那串灯。做成一桩亮一盏，有赏钱，夜里来的客人也多一点。做不完也不要紧，中秋他照样回来。</span>
          <b>鱼汛</b><span>每天都来，看顶上的横幅。连抓五条多送一条，鱼篓满了也装得下。</span>
          <b>订桌</b><span>第 2 天起，早上桌上有两张条子，挑一张接下。到点来一桌人，都吃说好的那道菜，全端上了另给谢礼。</span>
          <b>货船</b><span>第 2 天起每天早上 8 点靠在小河东岸，拿木头、石头和金币换三箱鱼。</span>
          <b>鱼宴</b><span>隔几天办一场，提前两天贴告示。主题菜卖双倍价，卖得多就得匾，一直卖得贵。点顶上的日期看日程。</span>
          <b>花样</b><span>接待够人数抽锦囊，第 2 天起早上抽签，灶台上还能试菜。</span>
          <b>小屋</b><span>每天在这儿醒来，夜里回来上床，结束这一天。22 点半以前躺下，明天中午前走路快两成。</span>
        </div>
        ${s.tale.from ? '<button class="act wide alt" data-a="opening">再看一遍开场</button>' : ''}
        <div class="btns"><button class="act alt" data-a="reset">重新开始</button><button class="act go" data-a="save">马上存档</button></div>
        <claude-share class="share" hidden><button class="act alt wide" type="button">把游戏分享给朋友</button></claude-share>`;
    },
    on: (a) => {
      const s = G.state;
      if (a === 'sound') {
        s.settings.sound = !s.settings.sound;
        if (G.Audio) G.Audio.setEnabled(s.settings.sound);
        P.redraw();
      } else if (a === 'haptics') {
        s.settings.haptics = !s.settings.haptics;
        P.redraw();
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
