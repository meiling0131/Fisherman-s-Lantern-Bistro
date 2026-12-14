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
    if (!cur && !dialog && !G.UI.titleShown()) G.Sim.paused = false;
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

  P.close = () => {
    if (!cur) return;
    const c = cur;
    cur = null;
    c.shade.remove();
    c.sheet.remove();
    if (c.def.onClose) c.def.onClose(c.arg);
    resume();
  };

  P.open = (name, arg) => {
    const def = defs[name];
    if (!def) { G.UI.toast('这个还没开放'); return; }
    if (cur) P.close();
    G.Sim.paused = true;
    const shade = G.UI.node('<div class="shade"></div>');
    const sheet = G.UI.node(`
      <div class="sheet${def.dialog ? ' dialog' : ''}" role="dialog" aria-modal="true">
        <div class="head"><span class="title"></span><span class="sub"></span>${def.modal ? '' : '<button class="x" aria-label="关闭">×</button>'}</div>
        <div class="body"></div>
      </div>`);
    cur = { name, arg, def, shade, sheet, body: sheet.querySelector('.body'), titleEl: sheet.querySelector('.title'), subEl: sheet.querySelector('.sub') };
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

  P.init = (root) => { layer = root; };

  // ---------- 小零件 ----------
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : G.RECIPES[id] ? G.RECIPES[id].name : id);
  const cell = (id, n, cls) => `<div class="cell ${cls || ''}">${ico(id, 'l')}<span class="n">${n}</span><span>${esc(itemName(id))}</span></div>`;
  P.cell = cell;
  P.itemName = itemName;
  const price = (n) => `<span class="price">${ico('coin', 's')}${n}</span>`;
  P.price = price;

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
  P.define('cook', {
    title: '灶台',
    sub: () => `${G.state.buildings.stove} 级`,
    render: () => {
      const s = G.state;
      const view = G.Cooking.view(s);
      // 上面两条固定高度：加菜时下面的菜谱不会跟着跳动，免得连点点错。手机横屏时两条并排，把高度让给菜谱
      let h = `<div class="duo"><div><div class="sec">灶上 <small>在做和排队 ${G.Cooking.pending(s)}/${G.STOVE_QUEUE_MAX}</small></div><div class="strip">`;
      for (const sl of view.slots) {
        h += sl
          ? `<div class="cell">${ico(sl.id, 'l')}<div class="bar"><i style="width:${Math.round(sl.frac * 100)}%"></i></div><span>${Math.ceil(sl.left)} 秒</span></div>`
          : '<div class="cell dim"><span>空灶眼</span></div>';
      }
      for (const id of view.queue) h += `<div class="cell dim">${ico(id, 'l')}<span>排队</span></div>`;
      h += '</div></div>';

      const ready = G.RECIPE_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
      h += '<div><div class="sec">出餐台</div>';
      h += `<div class="strip">${ready.length ? ready.map((id) => cell(id, s.dishes[id])).join('') : '<div class="note">还没有做好的菜。客人只会点出餐台上有的菜。</div>'}</div></div></div>`;

      h += '<div class="sec">菜谱</div>';
      for (const id of G.RECIPE_ORDER) {
        const r = G.RECIPES[id];
        const sell = Math.round(r.price * (1 + G.priceBonus(s)));
        if (!G.Cooking.unlocked(s, id)) {
          h += `<div class="row locked">${ico(id, 'l')}<div><div class="name">${esc(r.name)} ${price(sell)}</div><div class="desc">灶台升到 ${stoveLevelFor(r.tier)} 级解锁</div></div>${ico('lock')}</div>`;
          continue;
        }
        const max = G.Cooking.maxCookable(s, id);
        const needs = Object.keys(r.needs).map((it) => {
          const have = s.inv[it] || 0;
          return `<span class="need ${have >= r.needs[it] ? 'ok' : 'lack'}">${ico(it, 's')}${esc(itemName(it))} ${have}/${r.needs[it]}</span>`;
        }).join('');
        h += `<div class="row">${ico(id, 'l')}
          <div><div class="name">${esc(r.name)} ${price(sell)}</div><div class="needs">${needs}<span class="need">${+(r.time / G.stoveDef(s).speed).toFixed(1)} 秒</span></div></div>
          <div class="acts">
            <button class="act" data-a="cook" data-id="${id}" data-n="1" ${max < 1 ? 'disabled' : ''}>做</button>
            ${max > 1 ? `<button class="act alt" data-a="cook" data-id="${id}" data-n="${max}">×${max}</button>` : ''}
          </div></div>`;
      }
      return h;
    },
    on: (a, d) => {
      if (a !== 'cook') return;
      const n = G.Cooking.enqueue(G.state, d.id, +d.n);
      if (!n) G.UI.toast(G.Cooking.pending(G.state) >= G.STOVE_QUEUE_MAX ? '灶台排满了，等做完再加' : '材料不够', 'warn');
      P.redraw();
    },
  });

  // ---------- 背包 ----------
  P.define('bag', {
    title: '背包',
    render: () => {
      const s = G.state;
      const fish = Object.keys(G.ITEMS).filter((id) => G.ITEMS[id].kind === 'fish' && (s.inv[id] || 0) > 0);
      const tool = G.tool(s);
      let h = `<div class="sec">鱼篓 <small>${G.fishCount(s)}/${G.fishCap(s)}${s.buildings.storage < 3 ? '，建仓库能装更多' : ''}</small></div>`;
      h += fish.length ? `<div class="grid">${fish.map((id) => cell(id, s.inv[id])).join('')}</div>` : '<div class="note">空空的。走到水边，点圈里的鱼就能抓。</div>';
      h += '<div class="sec">配菜 <small>货郎那里买，菜园也长蔬菜</small></div><div class="grid">';
      for (const id of ['veg', 'rice', 'spice']) h += cell(id, s.inv[id] || 0, (s.inv[id] || 0) > 0 ? '' : 'dim');
      h += '</div>';
      const ready = G.RECIPE_ORDER.filter((id) => (s.dishes[id] || 0) > 0);
      h += '<div class="sec">出餐台上的菜</div>';
      h += ready.length ? `<div class="grid">${ready.map((id) => cell(id, s.dishes[id])).join('')}</div>` : '<div class="note">还没有。点灶台做菜。</div>';
      h += `<div class="sec">渔具</div>
        <div class="row">${ico(tool.hand ? 'hand' : 'spear', 'l')}<div><div class="name">${esc(tool.name)}</div>
        <div class="desc">够得着 ${tool.range} 格${tool.hand ? '，只抓得住小鱼小虾和蟹贝。建渔具台就有鱼叉' : tool.pierce > 1 ? '，一叉能中两条' : ''}</div></div><span></span></div>`;
      return h;
    },
  });

  // ---------- 睡觉 ----------
  P.define('sleep', {
    title: '小屋',
    dialog: true,
    render: () => {
      const s = G.state;
      const early = s.clock < 20;
      return `<div class="stars-row">${ico('bed', 'xl')}</div>
        <div>现在是${G.fmtTime(s.clock)}。${early ? '天还早，' : ''}睡觉会直接结束今天。没卖完的菜和鱼都会留到明天。</div>
        <div class="btns"><button class="act alt" data-a="no">再等等</button><button class="act go" data-a="yes">睡觉</button></div>`;
    },
    on: (a) => {
      P.close();
      if (a === 'yes') G.Sim.sleep();
    },
  });

  // ---------- 日结 ----------
  P.define('summary', {
    title: (sum) => `第 ${sum.day} 天结束了`,
    dialog: true,
    modal: true,
    render: (sum) => {
      const kv = (k, v, cls) => `<div class="kv"><span>${k}</span><b class="${cls || ''}">${v}</b></div>`;
      let h = '';
      h += kv('营业收入', `${ico('coin', 's')}+${sum.earned}`, 'plus');
      if (sum.tips) h += kv('其中小费', `+${sum.tips}`);
      h += kv('招待客人', `${sum.served} 位`);
      if (sum.lost) h += kv('没招待好', `${sum.lost} 位`, 'minus');
      h += kv('今天抓到', `${sum.caught} 条`);
      if (sum.wages) h += kv('发工资', `${ico('coin', 's')}−${sum.wages}`, 'minus');
      if (sum.quit && sum.quit.length) h += `<div class="note">工资不够，${esc(sum.quit.join('、'))}明天不来上班了。</div>`;
      if (sum.built) h += `<div class="note">夜里，${esc(sum.built)}完工了。</div>`;
      h += `<div class="stars-row">${G.UI.starsHtml(sum.stars)}</div>`;
      h += '<div class="btns"><button class="act wide go" data-a="next">新的一天</button></div>';
      return h;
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
      act = `<button class="act${lv > 0 ? '' : ' go'}" data-a="build" data-id="${id}" ${can.ok ? '' : 'disabled'}>${lv > 0 ? '升级' : '建造'}</button>`;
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
    sub: '配菜管够，木头石头每天限量',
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
          <div><div class="name">${esc(name)} ${price(G.SHOP[item])}</div>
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
        <div class="kv"><span>本机存档</span><b style="font-size:14px">${esc(st.local)}</b></div>
        ${st.cloud ? `<div class="kv"><span>云端存档</span><b style="font-size:14px">${esc(st.cloud)}</b></div>` : ''}
        <div class="sec">怎么玩</div>
        <div class="note">点地面走过去；按住屏幕拖动可以一直走。</div>
        <div class="note">走到水边会出现一个圈：点圈里的鱼就出手，点圈外就是走路。站着不动，鱼会放松警惕、慢慢凑过来。</div>
        <div class="note">点灶台做菜，点招牌开门。客人头顶冒出菜的气泡时，点他就会去上菜。</div>
        <div class="note">点小屋睡觉，结束这一天。树和石头点一下就会去采。</div>
        <div class="btns"><button class="act alt" data-a="reset">重新开始</button><button class="act go" data-a="save">马上存档</button></div>
        <claude-share class="share" hidden><button class="act alt wide" type="button">把游戏分享给朋友</button></claude-share>`;
    },
    on: (a) => {
      const s = G.state;
      if (a === 'sound') {
        s.settings.sound = !s.settings.sound;
        if (G.Audio) G.Audio.setEnabled(s.settings.sound);
        P.redraw();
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
