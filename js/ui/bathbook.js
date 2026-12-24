// 温泉馆的几块面板：盖好那天给门头起名字；推开门头看见的（今天两场、名声、汤倌、夜客簿、往日的条子）；头一回遇见一位夜客，停下来看一眼。
// 还有收摊时飘过来的那张条子、顶上的横幅、大按钮上怎么说。招呼客人的那一条在 ui/bathplay.js。晚到的。
(function (G) {
  'use strict';

  const M = (G.BathBook = {});
  const U = G.UI, P = G.Panels, B = G.Bath, A = G.BathArt, V = G.BathView, W = G.BathTalk, S = G.Sim, R = G.Render, TILE = G.TILE, { ico, esc, phrases: words } = U;
  const hud = document.getElementById('hud'), hear = G.Town.hear;
  const coins = (n) => `<span class="price">${ico('coin', 's')}+${n}</span>`;

  // ---------- 起名字：门头跟着一起变 ----------

  let typed = '';
  /** 门头的样子，匾上写着 name。手机横着拿，画小一点。 */
  function gate(s, name) {
    const lv = Math.max(1, B.level(s)), c = A.gate(lv, G.Year.look(s), 0), k = window.innerHeight < 521 ? 3 : 4, n = Math.max(3, [...name].length);
    return `<div class="bt-gate" style="width:${c.width * k}px"><img src="${c.toDataURL()}" alt="" draggable="false" style="width:${c.width * k}px">
      <b style="top:${(c.height - 0.5 - A.GATE[lv]) * k}px;font-size:${Math.min(9, 37 / n) * k}px;color:${lv >= 3 ? '#ffe08a' : '#5a3520'}">${esc(name)}</b></div>`;
  }
  const hang = () => `挂上「${esc(typed)}」`;
  P.define('bathname', {
    title: () => (G.state.bath.day ? '换一块匾' : '给温泉馆起个名字'),
    dialog: true,
    cls: 'bt-name',
    render: () => {
      const s = G.state;
      return `${gate(s, typed)}<div class="ct-names">${B.NAMES.map((n) => `<button class="${n === typed ? 'on' : ''}" data-a="name" data-name="${n}">${n}</button>`).join('')}</div>
        <label class="ct-type"><span>自己写</span><input type="text" maxlength="14" value="${esc(B.NAMES.includes(typed) ? '' : typed)}" placeholder="最多 ${B.LONG} 个字" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="自己写一个名字"></label>
        <button class="act go wide" data-a="ok">${hang()}</button>`;
    },
    onOpen: (body) => {
      typed = G.state.bath.name || B.NAMES[0];
      P.redraw();
      body.addEventListener('input', (e) => {      // 打字的时候只改匾和按钮，不重画，免得键盘收回去
        if (e.target.tagName !== 'INPUT' || e.isComposing) return;
        typed = B.tidy(e.target.value) || B.NAMES[0];
        for (const b of body.querySelectorAll('[data-name]')) b.classList.toggle('on', b.dataset.name === typed);
        body.querySelector('.bt-gate').outerHTML = gate(G.state, typed);
        body.querySelector('[data-a="ok"]').innerHTML = hang();
      });
      body.addEventListener('compositionend', (e) => e.target.dispatchEvent(new Event('input', { bubbles: true })));
      body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT') { e.preventDefault(); finish(); } });
      G.CatUI.keyboard(body);
    },
    on: (a, d) => { if (a === 'name') { typed = d.name; P.redraw(); } else if (a === 'ok') finish(); },
  });
  function finish() {
    const s = G.state, first = !s.bath.day;
    B.rename(s, typed);
    if (first) P.close(); else P.open('bath');
    U.refresh();
  }

  // ---------- 推开门头 ----------

  const PART = ['下午', '夜里'], WHEN = ['下午 2 点', '夜里 10 点'];
  /** 今天的一场：几点、来了几位、进账。 */
  function round(s, k) {
    const q = s.daily.bath.got[k], [from, to] = B.HOURS[k], on = B.session(s) === k;
    return `<div class="bt-round${on ? ' on' : s.clock >= to ? ' past' : ''}"><b>${PART[k]}</b><small>${on ? '正开着' : s.clock < from ? `${WHEN[k]}开汤` : '收汤了'}</small>
      ${q.n ? `<span>来了 ${q.n} 位，舒坦 ${q.ok} 位</span>${coins(q.coins)}` : `<span>${s.clock < from ? `约莫来 ${B.expect(s, k)} 位` : on ? '还没人下水' : '没人来过'}</span>`}</div>`;
  }
  /** 汤倌几位：在岗的头像，空着的位子去请。 */
  function crew(s) {
    const list = s.residents.filter((r) => r.job === 'bather'), max = G.Residents.max(s, 'bather'), why = list.length < max && G.Gate.short(s, 'bather', list.length + 1);
    return `<div class="bt-crew">${list.map((r) => `<span><img class="face" src="${P.face(r)}" alt="" draggable="false">${esc(r.name)}<small>${G.SKILLS[G.Residents.skill(r)].name}</small></span>`).join('')}
      ${list.length < max ? `<button class="act alt" data-a="hire" ${why ? 'disabled' : ''}>${why || '请一位汤倌'}</button>` : ''}</div>
      <div class="note">${words(list.length ? `请了汤倌，你不在，池子也天天开。手艺越好，水兑得越准，药拿得越对。${list.length < max ? '再请一位，几口池子都照看得过来。' : ''}` : '没请汤倌的时候，你在院子里，客人才进门。')}</div>`;
  }
  function today(s) {
    const lv = B.level(s), t = B.tier(s), next = B.FAME[t + 1], was = B.FAME[t].at, site = G.Building.site(s, 'bath');
    return `<div class="duo"><div>
        <div class="bt-top"><img class="bt-pic ${G.Year.look(s)}" src="${A.preview(lv, G.Year.look(s)).toDataURL()}" alt="" draggable="false">
        <div><b>${esc(B.title(s))}</b><span>${lv} 级，${B.pools(s).length} 口池子</span><button class="act alt" data-a="rename">换块匾</button>
        ${lv < 5 ? `<button class="act alt" data-a="grow">${site ? '正在扩' : '再扩一处'}</button>` : ''}<button class="act go" data-a="dip">自己泡会儿</button></div></div>
      </div><div>
        <div class="bt-rounds">${round(s, 0)}${round(s, 1)}</div>
        <div class="kv"><span>名声</span><b>${B.FAME[t].name}</b></div>
        <div class="bar"><i style="width:${next ? Math.round((100 * (s.bath.fame - was)) / (next.at - was)) : 100}%"></i></div>
        <div class="note">${words(next ? `客人舒坦几分，就留下几朵热气花。再收 ${next.at - s.bath.fame} 朵，就是「${next.name}」，来的人也多。` : `收过 ${s.bath.fame} 朵热气花。没有谁不知道这儿了。`)}</div>
        <div class="sec">汤倌 <small>${B.hands(s)}/${G.Residents.max(s, 'bather')} 位</small></div>${crew(s)}
      </div></div>`;
  }
  /** 夜客簿：见过的画着样子，写着头一回是哪天；没见过的只有个影子。 */
  function nights(s) {
    const ids = Object.keys(B.BEASTS), n = ids.filter((id) => s.bath.seen[id]).length;
    return `<div class="note">${words(n === ids.length ? '八位都来过了。谁也没说出去。' : '关了门，灯也灭了，还有谁来泡。早上去看看池边。')}</div><div class="bt-beasts">${ids.map((id) => {
      const day = s.bath.seen[id];
      return day ? `<div class="bt-beast"><img src="${A.beast(id).toDataURL()}" alt="" draggable="false"><b>${B.BEASTS[id].name}</b><p>${words(W.BEASTS[id][0])}</p><small>第 ${day} 天头一回来</small></div>`
        : `<div class="bt-beast none"><img src="${A.beast(id).toDataURL()}" alt="" draggable="false"><b>还没见过</b><p>${words(id === 'fox' ? '雪天的夜里才来。' : W.PAW)}</p></div>`;
    }).join('')}</div>`;
  }
  /** 往日的条子，一场一张。 */
  function slips(s) {
    const b = s.bath;
    return `<div class="bt-sums">${P.tile('来过', `${b.guests} 位`)}${P.tile('三朵都开的', `${b.three} 位`)}${P.tile('溏心蛋', `${b.eggs} 个`)}</div>`
      + (b.slip.length ? `<div class="bt-slips">${b.slip.map((q) => paper(`第 ${q.day} 天${PART[q.k]}`, q)).join('')}</div>` : `<div class="empty">${words('收一回汤，留一张条子。头一张还没写呢。')}</div>`);
  }
  /** 一张条子：来了几位，舒坦几位，挣了多少，谁说了句什么。 */
  function paper(head, q) {
    const say = W.slip(q.say);
    return `<div class="bt-paper"><b>${head}</b>${coins(q.coins)}<span>来了 ${q.n} 位，舒坦 ${q.ok} 位</span>${say ? `<i>「${esc(say.text)}」<u>${esc(say.who)}</u></i>` : ''}</div>`;
  }
  const PAGES = { today: ['今天', today], night: ['夜客簿', nights], slip: ['条子', slips] };
  P.define('bath', {
    title: () => B.title(G.state),
    cls: 'bt-sheet',
    sub: () => { const n = B.today(G.state); return n ? `今天进账 ${n}` : '西岸，桥头往北'; },
    render: (arg) => {
      P.cur.tab = P.cur.tab || (arg && PAGES[arg.tab] ? arg.tab : 'today');
      return `<div class="filters top-tabs">${Object.keys(PAGES).map((k) => `<button data-a="tab" data-id="${k}" class="${k === P.cur.tab ? 'selected' : ''}">${PAGES[k][0]}</button>`).join('')}</div>${PAGES[P.cur.tab][1](G.state)}`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'tab') { P.cur.tab = d.id; P.redraw(); P.cur.body.scrollTop = 0; }
      if (a === 'rename') P.open('bathname');
      if (a === 'hire') P.open('people');
      if (a === 'grow') P.open('build', { id: 'bath' });
      if (a === 'dip') { P.close(); dip(s); }
    },
  });
  /** 挑一口空着的，走过去泡下去。 */
  function dip(s) {
    const q = B.tubs.filter((o) => B.empty(o)).sort((a, b) => b.i - a.i)[0];
    if (!q) return U.toast('池子都坐着人，等空出来一口');
    const [x, y] = q.def.edge[0];
    S.walk(x * TILE + 8, y * TILE + 8, () => { if (!B.enter(s, q.i)) U.toast('这口刚坐下了人，换一口'); }, 6, true);
  }

  // ---------- 头一回遇见一位夜客 ----------

  let frame = 0;
  P.define('bathguest', {
    title: '昨晚来过一位', dialog: true, cls: 'bt-guest',
    render: ({ id }) => `<canvas width="64" height="40"></canvas><b>${B.BEASTS[id].name}</b>${W.BEASTS[id].map((t) => `<p>${words(t)}</p>`).join('')}
      <small>夜客簿上第 ${Object.keys(G.state.bath.seen).length} 位，一共 ${Object.keys(B.BEASTS).length} 位</small><div class="btns"><button class="act go wide" data-a="ok">收好</button></div>`,
    onOpen: () => { frame = -1; G.Audio.play('found'); },
    tick: () => {
      const f = Math.floor(performance.now() / 160);
      if (f === frame) return;
      frame = f;
      const { id } = P.cur.arg, gift = B.BEASTS[id].gift[0];
      A.nook(P.cur.body.querySelector('canvas').getContext('2d'), id, f, G.Year.look(G.state), gift === 'coins' ? 'coin' : gift);
    },
    on: () => P.close(),
  });

  // ---------- 飘过来的条子 ----------

  let slip = null;
  /** 收摊了，条子从边上滑进来；点一下打开，不点自己走。 */
  function note(e) {
    if (slip) slip.remove();
    const node = (slip = U.node(`<button class="bt-note">${paper(`${esc(B.title(G.state))} · ${PART[e.k]}`, e)}</button>`));
    node.addEventListener('click', () => { G.Audio.play('tap'); node.remove(); P.open('bath', { tab: 'slip' }); });
    hud.append(node);
    G.Audio.play('paper');
    setTimeout(() => node.classList.add('out'), 7500);
    setTimeout(() => { node.remove(); if (slip === node) slip = null; }, 7900);
  }

  // ---------- 听见什么 ----------

  hear('bath:door', () => P.open(G.state.bath.day ? 'bath' : 'bathname'));
  hear('bath:name', (e) => {
    const s = G.state;
    if (!e.first) return U.toast(`匾换好了，往后叫「${e.name}」`, 'good');
    const x = 4.5 * TILE, y = 15.6 * TILE;
    G.Audio.play('fanfare');
    for (let i = 0; i < 4; i++) setTimeout(() => { R.burst(x + (i - 1.5) * 14, y - 12, 16, ['#ff9ab0', '#ffc4d0', '#ffd65a', '#ffffff'], 52, 70, 1.4); G.Audio.play('chime', 0.7); }, i * 260);
    const k = B.HOURS.findIndex(([, to]) => s.clock < to), open = k >= 0 && s.clock >= B.HOURS[k][0];
    U.toast(`「${e.name}」挂上了。${open ? '头一位客人这就来' : `${WHEN[k < 0 ? 0 : k]}开汤，头一位客人会来`}`, 'good');
  });
  G.bus.on('bath:slip', (e) => {
    const s = G.state;
    if (S.dayOver || !B.hands(s) && !e.n) return;
    if (G.Town.muted || G.Town.at || G.Home.inside) U.toast(`${B.title(s)}${PART[e.k]}收汤：来了 ${e.n} 位，进账 ${e.coins} 金币`, 'good'); else note(e);
  });
  hear('bath:fame', (e) => { G.Audio.play('reward'); U.toast(`${B.title(G.state)}的名声传开了：${e.name}。来的人更多`, 'good'); });
  hear('bath:gift', (e) => {
    if (e.first) return P.open('bathguest', { id: e.id });
    G.Audio.play('found', 0.8);
    U.toast(`${B.BEASTS[e.id].name}留下的：${W.BEASTS[e.id][1]}`, 'good');
  });

  // ---------- 大按钮、顶上的横幅 ----------

  const say = (label, go) => ({ act: 'bath', label, go });
  /** 过桥去院子里。 */
  const cross = () => S.walk(4.5 * TILE, 15.5 * TILE, null, 6, true);
  M.go = cross;
  let been = '';                                 // 这一场去过了没有
  const round_ = (s) => `${s.day}:${B.session(s)}`, went = (s) => been === round_(s);
  const outside = (s) => G.Town.at || G.Home.inside || G.player.floor === 2 || B.here(s);
  const line = () => B.guests.filter((g) => g.st === 'wait').length;
  U.asks.here.push((s) => {
    if (!s.bath.day || B.session(s) !== 1 || went(s) || outside(s)) return null;
    if (s.clock > (B.hands(s) ? 22.5 : 23)) return null;      // 刚开汤的时候提一声；不想去的，不耽误她睡觉（顶上的横幅还在）
    return say(`${B.title(s)}${line() ? `门口等着 ${line()} 位 · 过桥去` : '开汤了 · 过桥去看看'}`, cross);
  });
  U.asks.soon.push((s) => {
    if (B.level(s) && !s.bath.day) return say('温泉馆盖好了 · 去起个名字', () => S.walk(4.5 * TILE, 17.5 * TILE, () => P.open('bathname'), 6, true));
    if (s.bath.left && !B.here(s)) return say('池边有脚印 · 去看看谁来过', () => S.walk((B.LEFT.x + 0.5) * TILE, (B.LEFT.y + 0.5) * TILE, () => { if (!B.beast) B.gather(s); }, 12, true));
    if (B.session(s) === 0 && !B.hands(s) && !went(s) && !outside(s)) return say(line() ? `${line()} 位在${B.title(s)}门口等 · 过桥去` : `${B.title(s)}开汤了 · 过桥去`, cross);
    return null;
  });
  U.asks.later.push((s) => (B.session(s) === 0 && !went(s) && !outside(s) ? say(`${B.title(s)}开着 · 过桥去看看`, cross) : null));
  U.strips.bath = {
    data: (s) => {
      const k = B.session(s);
      if (B.here(s) && k >= 0) been = round_(s);
      if (k < 0 || outside(s)) return null;
      const q = s.daily.bath.got[k], [from, to] = B.HOURS[k], n = line();
      return { icon: 'bh_steam', text: !B.hands(s) && n ? `${n} 位在${B.title(s)}门口等` : q.n ? `${B.title(s)}来了 ${q.n} 位` : `${B.title(s)}开着`, n: q.coins ? `+${q.coins}` : '', frac: (to - s.clock) / (to - from) };
    },
    tap: cross,
  };

  // 盖好了还没名字，人走进院子：自己弹出来问一回
  let asked = null, calm = 0, last = 0;
  R.signs.push((g, cam, time) => {
    const s = G.state, dt = G.clamp(time - last, 0, 0.2);
    last = time;
    if (s.bath.day || asked === s || !B.level(s)) return;
    const p = G.player, near = !G.Town.at && !G.Home.inside && B.inside(p.x, p.y, 20);
    calm = near && !P.isOpen() && !G.Scenes.on() && !G.Talk.on() && !G.Tale.night && !p.serve && !S.dayOver ? calm + dt : 0;
    if (calm > 0.6) { asked = s; P.open('bathname'); }
  });
})(globalThis.G = globalThis.G || {});
