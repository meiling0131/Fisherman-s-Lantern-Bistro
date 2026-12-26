// 「阿舟」那块面板：衣裳（他站在左边让人打扮，旁边是她）、学里（一间学堂，买一样多一样）；别的模块能往里添一页，见 G.UI.zhouTabs。
// 桌上他的回话、布庄的男装，还有跟他有关的提示、气泡、大按钮也在这儿。规则在 places/zhou.js，话在 story/zhoulore.js，画在 art/zhou.js。开了局才下载。
(function (G) {
  'use strict';

  const U = (G.ZhouUI = {});
  const P = G.Panels, Z = G.Zhou, W = G.Wear, S = G.Sprites, A = G.SchoolArt, L = G.ZhouLore, R = G.Render, T = A.STAGE, TILE = G.TILE;
  const { ico, esc, phrases: words, toast } = G.UI, HER = G.Story.HER, HIM = G.Story.HIM;
  const TURN = 0.9, ROUND = ['down', 'right', 'up', 'left'], STEP = [0, 1, 0, 2];      // 转到每一面停多久（秒）
  /** 三类东西：i 是 G.Zhou.on 里的第几个，slot 是存档里的哪一格，base 是平常那样。 */
  const KINDS = {
    robe: { i: 0, slot: 'wear', name: '衣裳', buy: '裁一身', on: '穿着', base: ['平常那身', '青布衫，洗得发白了'] },
    hat: { i: 1, slot: 'hat', name: '帽子', buy: '买下', on: '戴着', off: '摘下来', base: ['平常那顶方巾', '挡不了雨，也挡不了风'] },
    hold: { i: 2, slot: 'hold', name: '手里', buy: '买下', on: '拿着', off: '放下', base: ['空着手', '好帮你端菜'] },
  };

  /** 别的模块往这块面板里添一页：{ id, name, when(s), html(s), on(a, data) }。按钮写 data-a，点了交给 on，回头自己重画。 */
  const MORE = (G.UI.zhouTabs = G.UI.zhouTabs || []);

  let tab = 'clothes', kind = 'robe';    // 开着哪一页；衣裳那页看着哪一类
  let look = ['', '', ''], pick = '';    // 左边他身上的 [衣裳, 帽子, 手里]：平常是真穿着的，试穿时是看中的那样；说明写的是哪一样
  let turn = 0, shine = 0, said = [];    // 转了多久；刚换上，亮晶晶的还剩几秒；顶上说着的话 [[谁, 什么]]
  let fresh = '', pop = 0, peek = 0;     // 学里刚置办的是哪样，还亮几秒；点了画，孩子们扭头看你几秒
  let clock = 0, last = 0, changed = false;

  const urls = {}, url = (key, fn) => urls[key] || (urls[key] = fn().toDataURL());
  const real = (s) => { look = Z.on(s).slice(); };
  const today = (s, it) => it.tags.some((t) => W.today(s).includes(t));
  const face = (key, one) => `<img class="face" src="${url(key, () => S.char(one).down[0])}" alt="" draggable="false">`;
  const WHO = { [HIM]: (s) => face('him:' + Z.on(s).join(), S.him(s, [s.zhou.wear, s.zhou.hat, ''])), [HER]: (s) => face('her:' + [s.bazaar.wear, s.wear.hat, s.tale.met.porter ? 1 : 0].join(), S.her(s)), 阿锦: () => face('jin', G.WearArt.JIN) };

  // ---------- 衣裳：右边一格一件 ----------

  function photo(s, id, k) {
    if (k === 'robe') return url('robe:' + id, () => S.char(S.him(s, [id, '', ''])).down[0]);
    return url(`hat:${id}:${look[0]}`, () => { const c = G.Px.make(16, 15); c.getContext('2d').drawImage(S.char(S.him(s, [look[0], id, ''])).down[0], 0, 0); return c; });
  }
  function card(s, id, k) {
    const it = id && G.HIS[id], here = Z.home(s), own = !id || Z.has(s, id), on = here && s.zhou[KINDS[k].slot] === id;
    const dark = !own && it.from === 'gift', why = !own && !dark && Z.whyNot(s, id), base = KINDS[k].base;
    const say = on ? KINDS[k].on : own ? (here || !id ? '' : s.zhou.sent[id] ? '捎去了' : '做好了') : dark ? '人家送的' : it.from === 'mart' ? '布庄有卖' : it.from === 'prize' ? '彩头铺有' : why ? '还不卖' : `${ico('coin', 's')}${it.coins}`;
    const pic = k === 'hold' ? (id ? ico('zhou_' + id, 'xl') : '<span class="zh-bare"></span>') : `<img class="${k === 'hat' ? 'pate' : ''}" src="${photo(s, id, k)}" alt="" draggable="false">`;
    return `<button class="${['wr-card', on && 'on', own && 'own', dark && 'dark', why && 'shut', pick === id && 'look'].filter(Boolean).join(' ')}" data-a="pick" data-id="${id}">${it && here && today(s, it) ? '<i>应景</i>' : ''}${pic}<b>${dark ? '？？？' : it ? it.name : base[0]}</b><small>${say}</small></button>`;
  }
  const FROM = [['jin', '阿锦裁的'], ['gift', '人家送的'], ['mart', '大集布庄'], ['prize', '大集彩头铺']];
  function cards(s) {
    const list = Z.list(s, kind);
    return FROM.map(([from, name]) => {
      const ids = list.filter((id) => G.HIS[id].from === from), all = (from === 'jin' ? [''] : []).concat(ids);
      return all.length ? `<div class="sec">${kind === 'robe' || from !== 'jin' ? name : '阿锦捎来的'}</div><div class="wr-grid">${all.map((id) => card(s, id, kind)).join('')}</div>` : '';
    }).join('');
  }

  // ---------- 衣裳：左边的说明、顶上的话 ----------

  const tags = (s, it) => `<div class="wr-tags">${it.tags.map((t) => `<span class="${Z.home(s) && W.today(s).includes(t) ? 'on' : ''}">${W.TAGS[t].name}</span>`).join('')}</div>`;
  /** 做这一样、换这一样的按钮。 */
  function foot(s, id) {
    const it = G.HIS[id], k = KINDS[it.kind], own = Z.has(s, id), here = Z.home(s), why = Z.whyNot(s, id), lack = it.coins - s.coins, mate = it.pair && G.CLOTHES[it.pair];
    if (!own) {
      if (it.from === 'prize') return '<span class="maxed">大集彩头铺里，拿彩头换</span>';
      if (it.from === 'mart') return `<span class="maxed">大集布庄有卖，${it.coins} 金币</span>${why ? `<p class="warn">${words(why)}</p>` : ''}`;
      return `<button class="act go wide" data-a="buy" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `还差 ${lack} 金币` : `${here ? k.buy : it.kind === 'robe' ? '先做好' : '先备下'} · ${it.coins} 金币`}</button>`;
    }
    if (!here) return s.zhou.sent[id] ? `<span class="maxed">${s.zhou.read[id] ? '他收到了，正用着' : '捎去了，等他回话'}</span>` : '<button class="act go wide" data-a="send">托驿站捎去</button>';
    const off = s.zhou[k.slot] === id && k.off ? `<button class="act alt wide" data-a="off">${k.off}</button>` : '';
    return off + (mate && W.has(s, it.pair) && s.bazaar.wear !== it.pair ? `<button class="act go wide" data-a="both">你也换上<small>${mate.name}，跟他这身是一对</small></button>` : '');
  }
  function about(s) {
    const it = pick && G.HIS[pick], base = KINDS[kind].base;
    if (!it) return Z.home(s) || kind !== 'robe' ? `<b>${base[0]}</b><p>${base[1]}</p>` : '<b>他走那天穿的</b><p>青布衫。袖口，该磨破了</p>';
    if (!Z.has(s, pick) && it.from === 'gift') return '<b>？？？</b><p>学里的名声传出去了，自然有人送来</p>';
    const mate = it.pair && G.CLOTHES[it.pair], two = mate && s.bazaar.wear === it.pair;
    return `<b>${esc(it.name)}</b><p>${words(it.desc)}</p>${tags(s, it)}${mate ? `<p class="zh-pair${two ? ' on' : ''}">${two ? '跟你身上这件，是一对' : `跟你的「${mate.name}」是一对`}</p>` : ''}${foot(s, pick)}`;
  }
  /** 帮他搭的那身，跟现在的不一样。 */
  const better = (s) => { const b = Z.best(s); return b && Object.keys(KINDS).some((k) => b[k] !== s.zhou[KINDS[k].slot]); };
  function top(s) {
    const here = Z.home(s), made = Object.keys(s.zhou.own).length, wait = Object.keys(s.zhou.sent).some((id) => !s.zhou.read[id]), all = W.today(s);
    const lines = said.length ? said : here ? [[HIM, L.STAND[s.day % L.STAND.length]]] : [['阿锦', L.JIN[wait ? 'sent' : made ? 'have' : 'none']]];
    const fit = here && Z.fit(s), two = here && Z.pair(s), note = !here ? ['他还没回来', '捎去的，他到家那天就穿着'] : two ? ['两人穿成了一对', '晚市的小费，多半成'] : fit ? [words(fit), '跟你穿成一对，晚市小费多半成'] : [`今天应景 <span class="wr-tags">${all.map((t) => `<span class="on">${W.TAGS[t].name}</span>`).join('')}</span>`, '跟你穿成一对，晚市小费多半成'];
    return `<div class="wr-jin zh-top"><div class="zh-lines">${lines.map(([who, text]) => `<div>${WHO[who](s)}<p><b class="${who === HER ? 'her' : who === HIM ? 'him' : ''}">${who}${who === '阿锦' ? '（小声）' : ''}</b>${words(text)}</p></div>`).join('')}</div>
      <div class="wr-now${two || fit ? ' ok' : ''}"><b>${note[0]}</b><span>${note[1]}</span>${here && better(s) ? '<button class="act" data-a="best">帮他搭一身</button>' : ''}</div></div>`;
  }
  function clothesPage(s) {
    const count = (k) => { const l = Z.list(s, k); return `${l.filter((id) => Z.has(s, id)).length}/${l.length}`; };
    return `${top(s)}<div class="wr zh-wr"><div class="wr-me"><canvas width="${T.w}" height="${T.h}" data-a="spin" aria-label="转个身"></canvas><div class="wr-what">${about(s)}</div></div>
      <div class="wr-side"><div class="filters">${Object.keys(KINDS).map((k) => `<button data-a="kind" data-id="${k}" class="${k === kind ? 'selected' : ''}">${KINDS[k].name} ${count(k)}</button>`).join('')}</div>${cards(s)}</div></div>`;
  }

  /** 换上了，说一句；跟她成了一对，她也说一句。 */
  function speak(s, id) {
    said = [[HIM, L.WEAR[id]]];
    if (Z.pair(s) && (id === s.zhou.wear || !id)) said.push([HER, L.PAIR[Z.pair(s)]]);
    changed = true; shine = 0.7;
    G.Audio.play(said.length > 1 ? 'chime' : 'sheet');
  }
  const worn = (s, id) => !!id && Z.on(s).includes(id);
  const CLOTHES = {
    spin() { turn = (Math.floor(turn / TURN) + 1) * TURN; },
    kind(s, d) { kind = d.id; pick = look[KINDS[kind].i]; },
    pick(s, d) {
      const id = d.id, i = KINDS[kind].i, it = G.HIS[id], now = s.zhou[KINDS[kind].slot];
      pick = id; turn = 0;
      if (id && !Z.has(s, id)) { if (it.from !== 'gift') look[i] = id; return; }      // 没有的先试穿；人家还没送的看不着
      look[i] = id;
      if (!Z.home(s) || id === now) return;
      if (id) Z.put(s, id); else if (kind === 'robe') Z.put(s, ''); else Z.put(s, now);
      if (id || kind === 'robe') speak(s, id); else { said = []; shine = 0.7; }
    },
    off(s) { Z.put(s, pick); real(s); pick = ''; said = []; },
    buy(s) {
      if (Z.buy(s, pick) !== 'ok') return;
      G.Audio.play('coin');
      if (Z.home(s)) { real(s); speak(s, pick); shine = 1; } else { said = []; shine = 1; }
    },
    send(s) { if (Z.send(s, pick) === 'ok') { said = []; shine = 0.7; toast('交给驿站了。明天一早，桌上就有他的回话', 'good'); } },
    both(s) { W.put(s, G.HIS[pick].pair); if (!worn(s, pick)) Z.put(s, pick); real(s); speak(s, pick); },
    best(s) { const was = Z.on(s); if (Z.dressUp(s)) { real(s); const id = Z.on(s).find((q, i) => q && q !== was[i]); pick = look[KINDS[kind].i]; if (id) speak(s, id); } },
  };

  // ---------- 学里 ----------

  function fameBar(s) {
    const f = s.zhou.fame, n = Z.rank(s), most = Z.RANKS[Z.RANKS.length - 1].at, wait = s.zhou.rank < n;
    return `<div class="zh-fame"><p><b>学里的名声 ${f}</b><span>${n ? Z.RANKS[n - 1].name : '刚开张'}</span></p>
      <div class="zh-line"><i style="width:${Math.min(100, (100 * f) / most)}%"></i>${Z.RANKS.map((r, i) => `<u class="${i < n ? 'on' : ''}" style="left:${(100 * r.at) / most}%"></u>`).join('')}</div>
      <small>${words(wait ? '有人要上门来，等他在家的时候' : n < Z.RANKS.length ? `再攒 ${Z.RANKS[n].at - f}：${L.NEXT[n]}` : L.NEXT[n])}</small></div>`;
  }
  function lunchBox(s) {
    if (!s.zhou.kit.shihe) return '';
    const why = Z.whyPack(s), d = s.daily.zhou, ate = s.zhou.ate, ids = Object.keys(s.dishes).filter((id) => s.dishes[id] > 0 && G.RECIPES[id]).sort((a, b) => ate.includes(a) - ate.includes(b) || s.dishes[b] - s.dishes[a]);
    const body = d.said ? `<p class="zh-said">${WHO[HIM](s)}<span>${words(d.said)}</span></p>` : why ? `<div class="note">${words(why)}</div>`
      : `<div class="strip">${ids.map((id) => `<button class="cell" data-a="pack" data-id="${id}">${ico(id)}<span class="n">${s.dishes[id]}</span><span>${esc(P.itemName(id))}</span>${ate.includes(id) ? '<em>刚带过</em>' : ''}</button>`).join('')}</div>`;
    return `<div class="zh-box"><div class="sec">今天的食盒 <small>${d.lunch ? '' : why ? '' : '点一样装上，换着花样名声涨得快'}</small></div>${body}
      <button class="zh-auto${s.zhou.auto ? ' on' : ''}" role="checkbox" aria-checked="${!!s.zhou.auto}" data-a="auto"><i></i>天天照着多的装</button></div>`;
  }
  function kitRow(s, id) {
    const q = G.KIT[id], own = !!s.zhou.kit[id], poor = s.coins < q.coins || s.wood < (q.wood || 0) || s.stone < (q.stone || 0);
    return `<div class="row zh-kit${own ? ' have' : ''}">${ico('zhou_' + id, 'l')}<div><div class="name">${q.name}</div><div class="desc">${words(q.desc)}</div></div>
      <div class="acts">${own ? '<span class="maxed">学里有了</span>' : `<button class="act go" data-a="kit" data-id="${id}" ${poor ? 'disabled' : ''}>置办<small>${q.coins} 金币</small></button>`}</div>
      ${!own && (q.wood || q.stone) ? `<div class="zh-cost">${P.costHtml(q)}</div>` : ''}</div>`;
  }
  function schoolPage(s) {
    const ids = Object.keys(G.KIT), have = ids.filter((id) => s.zhou.kit[id]);
    return `<div class="zh-school"><div class="zh-left"><div class="zh-view"><canvas class="zh-room" width="${A.W}" height="${A.H}" data-a="peek" aria-label="朝里头看一眼"></canvas><div class="zh-say" hidden></div>
        <p class="zh-cap"><b>学生 ${A.kids(s)} 位</b><span>${Z.off(s) ? '今天歇课，这是平日里的样子' : s.clock < 9 ? '还没上课，先生在路上' : s.clock < 17 ? '这会儿正上着课' : '散学了，明天接着上'}</span></p></div>${fameBar(s)}</div>
      <div class="zh-side">${lunchBox(s)}<div class="sec">带去学里 <small>${have.length === ids.length ? '样样都有了' : `有了 ${have.length} 样，还有 ${ids.length - have.length} 样`}</small></div>
        ${ids.filter((id) => !s.zhou.kit[id]).concat(have).map((id) => kitRow(s, id)).join('')}</div></div>`;
  }
  const SCHOOL = {
    peek(s) {
      const box = P.cur.body.querySelector('.zh-say');
      peek = 2.6; box.textContent = L.PEEK[Math.floor(clock * 7) % L.PEEK.length]; box.hidden = false;
      return true;                               // 不用重画
    },
    kit(s, d) {
      if (Z.kitBuy(s, d.id) !== 'ok') return;
      fresh = d.id; pop = 1.6;
      G.Audio.play('coin'); setTimeout(() => G.Audio.play('chime'), 180);
    },
    pack(s, d) { Z.pack(s, d.id); },
    auto(s) { s.zhou.auto = s.zhou.auto ? 0 : 1; if (s.zhou.auto) Z.autoPack(s); },
  };

  // ---------- 整块面板 ----------

  const PAGES = [{ id: 'clothes', name: '衣裳', html: clothesPage, on: (a, d) => CLOTHES[a] && CLOTHES[a](G.state, d) }, { id: 'school', name: '学里', when: Z.home, html: schoolPage, on: (a, d) => SCHOOL[a] && SCHOOL[a](G.state, d) }];
  const pages = (s) => PAGES.concat(MORE).filter((q) => !q.when || q.when(s)), page = (s) => { const l = pages(s); return l.find((q) => q.id === tab) || l[0]; };
  /** 阿渔、阿舟两只衣橱顶上的切换，now 是正开着谁的。 */
  U.who = (now) => P.seg('who', [['wear', HER], ['zhou', HIM]], now);
  /** 换到另一只衣橱：同一个地方换个人，不用再弹一回。 */
  U.swap = (name, arg) => { P.open(name, arg); for (const q of [P.cur.shade, P.cur.sheet]) q.style.animation = 'none'; };
  P.define('zhou', {
    title: HIM,
    sub: () => `手上有 ${G.state.coins} 金币`,
    cls: 'wr-sheet zh-sheet',
    render: () => {
      const s = G.state, why = Z.why(s), list = pages(s), now = page(s);
      return `<div class="zh-nav">${U.who('zhou')}${list.length > 1 ? `<div class="filters">${list.map((q) => `<button data-a="tab" data-id="${q.id}" class="${q === now ? 'selected' : ''}">${q.name}</button>`).join('')}</div>` : ''}</div>${why ? `<div class="empty">${words(why)}</div>` : now.html(s)}`;
    },
    onOpen: (body, arg) => {
      const s = G.state;
      s.zhou.seen = Z.home(s) ? 2 : Math.max(1, s.zhou.seen);
      real(s);
      tab = (arg && arg.tab) || 'clothes'; kind = 'robe'; pick = s.zhou.wear;
      turn = shine = pop = peek = 0; said = []; changed = false;
      last = performance.now();
      P.redraw();
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'who') { if (d.v !== 'zhou') U.swap(d.v); return; }
      if (a === 'tab') { tab = d.id; P.cur.body.scrollTop = 0; } else if (page(s).on(a, d) === true) return;
      if (P.current() === 'zhou') P.redraw();
      G.UI.refresh();
    },
    tick: () => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), c = P.cur.body.querySelector('canvas');
      last = now; clock += dt;
      if (!c) return;
      if (page(G.state).id === 'clothes') twirl(c, dt); else if (c.classList.contains('zh-room')) teach(c, dt);
    },
    // 换过衣裳了：他人在跟前，那句话在外头也说一声
    onClose: () => {
      const z = G.Tale.zhou, p = G.player;
      if (changed && z && !G.Town.at && !G.Home.inside && G.dist(p.x, p.y, z.actor.x, z.actor.y) < 110) { R.burst(z.actor.x, z.actor.y - 14, 8, ['#ffd65a', '#fff6c8', '#a9d0ff'], 34, 60, 0.7); if (said.length) G.bus.emit('tale:chat', { text: said[0][1], x: z.actor.x, y: z.actor.y }); }
      G.UI.refresh();
    },
  });

  const glint = (g, x, y, n) => { g.fillStyle = n % 2 ? '#ffd65a' : '#fffaf0'; const on = Math.floor(clock * 9 + n) % 3; if (on) g.fillRect(x, y, 1, 1); if (on > 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } };
  /** 他慢慢转身，转到她那头，两人对看一眼。他还没回来，就淡淡一个影子。 */
  function twirl(c, dt) {
    const s = G.state, g = c.getContext('2d'), here = Z.home(s), it = G.HIS[look[0]], two = here && it && it.pair && it.pair === s.bazaar.wear;
    turn += dt; shine = Math.max(0, shine - dt);
    const side = ROUND[Math.floor(turn / TURN) % 4], step = STEP[Math.floor(turn * 5) % 4];
    g.drawImage(A.stage(), 0, 0);
    if (two) g.drawImage(A.knot(), 17, Math.round(Math.sin(clock * 2)));
    g.fillStyle = 'rgba(58,36,52,0.22)'; g.fillRect(T.him - 6, T.foot - 1, 12, 2); g.fillRect(T.her - 6, T.foot - 1, 12, 2);
    g.drawImage(S.char(S.her(s))[side === 'right' ? 'left' : 'down'][0], T.her - S.CHAR_AX, T.foot - S.CHAR_AY);
    g.globalAlpha = here ? 1 : 0.55;
    S.figure(g, S.him(s, look), side, step, T.him - S.CHAR_AX, T.foot - S.CHAR_AY);
    g.globalAlpha = 1;
    if (shine > 0) for (let i = 0; i < 7; i++) { const a = i * 0.9 + turn * 2, r = 8 + (i % 3) * 3; glint(g, Math.round(T.him + Math.cos(a) * r), Math.round(T.foot - 12 + Math.sin(a) * r * 0.9), i); }
  }
  function teach(c, dt) {
    const g = c.getContext('2d'), at = A.SPOT[fresh];
    if (peek > 0 && (peek -= dt) <= 0) { const box = P.cur.body.querySelector('.zh-say'); if (box) box.hidden = true; }
    A.draw(g, G.state, clock, peek > 0);
    pop = Math.max(0, pop - dt);
    if (pop > 0 && at) for (let i = 0; i < 9; i++) { const a = i * 0.7 + clock * 1.6, r = 6 + (i % 3) * 4; glint(g, Math.round(at[0] + Math.cos(a) * r), Math.round(at[1] + Math.sin(a) * r * 0.8), i); }
  }

  // ---------- 桌上他的回话 ----------

  P.define('zhoumail', {
    title: '桌上的回话',
    sub: () => { const m = Z.mail(G.state); return m ? `寄去的「${G.HIS[m.id].name}」` : ''; },
    dialog: true,
    cls: 'letter-sheet',
    onOpen: () => G.Audio.play('deal'),
    render: () => {
      const m = Z.mail(G.state);
      return m ? `<div class="letter">${m.lines.map((t) => `<p>${esc(t)}</p>`).join('')}<b>${HIM}</b></div><div class="btns"><button class="act wide go" data-a="ok">收好</button></div>` : '';
    },
    on: () => { if (P.tooSoon()) return; const m = Z.mail(G.state); if (m) Z.read(G.state, m.id); P.close(); G.UI.refresh(); },
  });

  // ---------- 布庄的男装 ----------

  /** 布庄那页翻到男装：他人在，买了就换上；没回来的先叠着。按钮的 data-a 都是 his。 */
  U.cloth = (s) => `${P.wallet()}<div class="bz-suits">${Z.list(s, 'robe').filter((id) => G.HIS[id].from === 'mart').map((id) => {
    const it = G.HIS[id], own = Z.has(s, id), on = Z.home(s) && s.zhou.wear === id, why = own ? '' : Z.why(s) || Z.whyNot(s, id), mate = G.CLOTHES[it.pair];
    const btn = on ? '<span class="maxed">他穿着呢</span>' : own ? (Z.home(s) ? `<button class="act alt" data-a="his" data-id="${id}">给他换上</button>` : '<span class="maxed">做好叠着了</span>') : why ? `<span class="maxed">${words(why)}</span>` : `<button class="act go" data-a="his" data-id="${id}" ${s.coins < it.coins ? 'disabled' : ''}>裁一身<small>${it.coins} 金币</small></button>`;
    return `<div class="bz-suit${on ? ' on' : ''}${why ? ' shut' : ''}"><img src="${photo(s, id, 'robe')}" alt="" draggable="false"><b>${it.name}</b><p>${words(it.desc)}</p><p class="zh-pair">${words(`跟「${mate.name}」，是一对`)}</p>${btn}</div>`;
  }).join('')}</div><button class="act alt wide" data-a="his" data-id="">打开他的衣橱，看看别的<small>阿锦裁的，还有帽子、手里拿的</small></button>`;
  U.clothOn = (s, id) => {
    if (!id) { P.open('zhou'); return; }
    if (Z.has(s, id)) { if (!Z.put(s, id)) return; } else if (Z.buy(s, id, 'mart') !== 'ok') return; else G.Audio.play('coin');
    toast(Z.home(s) ? `${HIM}：${L.WEAR[id]}` : '裁好了，先叠着。想叫他先穿上，衣橱里能捎去', 'good');
  };

  // ---------- 外头的提示、气泡 ----------

  const on = G.bus.on, near = G.Town.hear;
  on('zhou:got', ({ id }) => { if (id !== 'jinshi') toast(`收到「${G.HIS[id].name}」，挂进他的衣橱了`, 'good'); });      // 唱名那身是他自己带回来的，那晚不打岔
  on('zhou:kit', ({ id }) => toast(`${G.KIT[id].name}，送到学里了`, 'good'));
  on('zhou:pack', ({ id }) => { if (P.current() !== 'zhou' || G.state.zhou.auto) toast(`食盒里装上${G.RECIPES[id].name}，带去学里了`, 'good'); });
  /** 客人头顶冒一句。她那身应景的日子，客人还会夸她（见 ui/wear.js），给那一行让出地方。 */
  const over = (c, text, more) => { if (G.Sim.seen(c.actor)) R.say(c.actor.x, c.actor.y - (W.wears(G.state) ? 49 : 38), text, Object.assign({ color: '#fff3d6', dur: 2.6 }, more)); };
  near('customer:ordered', ({ customer: c }) => { if (c.pupil) over(c, L.KID[(c.pupil - 1) % 4][G.state.day % 2]); });
  let was = 0;                           // 上一帧是几秒
  const bye = [], TURNED = 1.1;          // 吃好了往外走的孩子：走出几步（秒）才回头说一句，不跟桌上冒的饭钱叠在一起
  near('customer:left', ({ customer: c, reason }) => { if (c.pupil && reason === 'done') bye.push({ c, at: was + TURNED }); });
  const PRAISE = 0.1;                    // 当天头一位一定夸，往后十位里大约有一位
  let praised = 0;
  near('customer:served', ({ customer: c }) => {
    const s = G.state;
    if (c.home || c.pupil || Z.tip(s) === 1 || !G.Sim.seen(c.actor) || (praised === s.day && Math.random() >= PRAISE)) return;
    praised = s.day;
    over(c, L.BOTH[Math.floor(Math.random() * L.BOTH.length)], { color: '#ffd0d8' });
  });

  // 早上门口的一篮子束脩：东西一早就收进鱼篓了，篮子搁到开门；头一篮等她来看了才收
  const TILL = 11, basket = (s) => !G.Town.at && (Z.due(s) === 2 || (!!s.daily.zhou.gift && s.clock < TILL));
  R.things.push((add) => { const s = G.state, r = G.map.restaurant; if (!basket(s)) return; const [d] = r.door, x = (d.x - 1) * TILE + 8, y = (d.y + 2) * TILE; add(y, A.basket(), x - 9, y - 15); });
  // 话音落了，他头顶飘着件衣裳：再点一下就是给他换
  R.signs.push(() => { const z = G.Tale.zhou; if (z && Z.warm(2.6) && !G.Town.at) R.remind(z.actor.x, z.actor.y - 44, 'zhou_' + (G.state.zhou.wear || 'zhu')); });

  // 名声到了档，等他在跟前、手上没事了，那件事才来
  const ICON = { zhouwords: 'zhou_words', zhouplaque: 'zhou_plaque' };
  /** 送来的东西，话说完摆出来看一眼。 */
  const gifts = ([kind, what]) => (kind === 'food' ? Object.keys(what).map((id) => ({ icon: id, name: G.ITEMS[id].name, n: what[id] })) : [{ icon: ICON[what] || 'zhou_' + what, name: kind === 'decor' ? G.FURNITURE[what].name : G.HIS[what].name, n: 1 }]);
  let calm = 0;
  const idle = (s) => !P.isOpen() && !G.Scenes.on() && !G.Talk.on() && !G.UI.titleShown() && !G.Tale.night && !G.Sim.dayOver && !G.Home.inside && !G.Town.at && !G.player.serve && !s.open && !G.customers.some((c) => c.state !== 'leave');
  R.signs.push((g, cam, time) => {
    const s = G.state, dt = G.clamp(time - was, 0, 0.2), n = Z.due(s);
    was = time;
    while (bye.length && bye[0].at <= time) { const { c } = bye.shift(); over(c, L.FULL[(c.pupil - 1) % 4][s.day % 2]); }
    calm = n && idle(s) ? calm + dt : 0;
    if (calm < 1.2) return;
    calm = 0;
    const { gift } = Z.RANKS[n - 1];
    G.Talk.play(L.RANK[n - 1], () => { if (Z.due(G.state) === n) Z.award(G.state); G.UI.refresh(); }, { gifts: gift ? gifts(gift) : null, open: { 1: '歇课那天中午，孩子们会来吃饭', 2: '往后隔几天，门口就有一篮子' }[n] || '' });
  });

  // ---------- 大按钮 ----------

  const HINT = 6;                                // 等到第几个节气，才提给他捎衣裳
  let skipped = 0;
  /** 只提一个早上：翻过了，过了那天，都不再说。since 是从哪天算起的，seen 翻到第几回算翻过。 */
  const once = (s, since, seen, label) => {
    const z = s.zhou;
    if (z.seen >= seen || s.clock > TILL || (z.hint > since && z.hint !== s.day)) return null;
    z.hint = s.day;
    return { act: 'zhou', label, go: () => P.open('zhou') };
  };
  const dress = (s) => (Z.home(s) && s.day > s.tale.home ? once(s, s.tale.home, 2, '给阿舟添身衣裳') : null);
  // 他回来的头一个早上，先提这一句；老存档里他早回来了，跟没回来的时候一样，手上没别的事了才提
  G.UI.asks.soon.unshift((s) => (s.day === s.tale.home + 1 ? dress(s) : null));
  G.UI.asks.later.push(dress, (s) => (!Z.home(s) && s.wear.seen && !Z.why(s) && G.Year.nth(s) >= HINT ? once(s, 0, 1, '给阿舟也做身衣裳') : null));
  // 食盒：上学的早上，菜出锅了还没装。过了中午就送不去了，排在不赶时间的前头；点开看过今天就不再提
  G.UI.asks.later.unshift((s) => (s.zhou.kit.shihe && !s.zhou.auto && skipped !== s.day && s.clock >= 8 && !G.Hours.due(s) && !Z.whyPack(s) ? { act: 'zhou-box', label: '孩子们的食盒还空着 · 去装一样', go: () => { skipped = s.day; P.open('zhou', { tab: 'school' }); } } : null));

  Z.panel = true;
})(globalThis.G = globalThis.G || {});
