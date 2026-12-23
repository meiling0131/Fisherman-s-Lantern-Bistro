// 二十四节气食单、抽签两个面板；右上角的签筒；早上说一声今天该吃什么，得了签、盖了戳也说一声。
(function (G) {
  'use strict';

  const U = (G.TermUI = {});
  const P = G.Panels, T = G.Terms, C = G.Cards;
  const ico = (name, cls) => G.Icons.img(name, cls), say = G.UI.phrases;
  const dish = (id) => G.RECIPES[id].name;
  const list = (needs) => Object.keys(needs).map(P.itemName).join('、');
  const play = (name) => { if (G.Audio) G.Audio.play(name); };

  // ---------- 二十四节气食单 ----------
  const N = T.list.length;
  let sel = 1;                             // 正看着第几个节气（1–24）

  /** 二十四格绕成一圈，从左上角顺着走。w 列 h 行，返回 [列, 行]，从 1 数。 */
  function around(i, w, h) {
    if (i < w) return [i + 1, 1];
    i -= w - 1;
    if (i < h) return [w, i + 1];
    i -= h - 1;
    return i < w ? [w - i, h] : [1, h - (i - w + 1)];
  }
  /** 每格的位置：宽屏 8 × 6，竖着拿的手机 6 × 8，都正好一圈。 */
  const SPOT = Array.from({ length: N }, (_, i) => { const [c, r] = around(i, 8, 6), [pc, pr] = around(i, 6, 8); return `--c:${c};--r:${r};--pc:${pc};--pr:${pr}`; });
  const season = (nth) => G.Year.season({ day: nth, tale: { from: 1 } });
  /** 离这个节气还有多久。 */
  const when = (r) => (r.left === null ? '' : r.left === 0 ? '就是今天' : r.off === -1 ? '昨天刚过' : r.left === 1 ? '明天' : `还有 ${r.left} 天`);

  /** 圈子中间：正看着的那道菜，要什么料，什么时候做得了。 */
  function middle(s, r, next) {
    const need = G.RECIPES[r.id].needs, near = r.off !== null, here = near && G.Cooking.unlocked(s, r.id) && !G.Home.inside && !G.Town.at;
    const lack = Object.keys(need).find((it) => G.Town.have(s, it) < need[it]);
    const needs = Object.keys(need).map((it) => { const have = G.Town.have(s, it); return `<span class="need${near ? (have >= need[it] ? ' ok' : ' lack') : ''}">${ico(it)}${P.itemName(it)}${near ? ` ${have}/${need[it]}` : need[it] > 1 ? ` ×${need[it]}` : ''}</span>`; }).join('');
    const sale = r.off === 0 ? '今天卖贵一半，客人抢着点。' : near ? '卖贵一成。' : '';
    const how = r.done ? `第 ${r.day} 天盖的戳。${sale}` : near ? `${sale}做出来就盖一个戳。` : r.left === 0 ? '今天先忙开张，明天就做得了。' : `还没做过。${r.term}前后三天做得了。`;
    const act = !here ? '' : lack ? `<button class="act" data-a="seek" data-id="${lack}">去${G.FISH[lack] ? '抓' : '买'}${P.itemName(lack)}</button>` : '<button class="act go" data-a="cook">去灶台做</button>';
    return `<div class="mid"><div class="mid-pic${r.done ? ' done' : ''}">${ico(r.id, 'xl')}</div>
      <div class="mid-say"><div class="mid-day"><b>${r.term}</b><span>${when(r)}</span></div>
      <div class="mid-dish">${dish(r.id)}${near ? ` ${P.price(G.menuPrice(s, r.id))}` : ''}</div>
      <div class="needs">${needs}</div><div class="note">${say(how)}</div>${act}</div>
      ${next ? `<button class="mid-next" data-a="see" data-id="${next.nth}"><b>明天${next.term}</b>${ico(next.id, 's')}<span>${dish(next.id)}，要${list(G.RECIPES[next.id].needs)}</span></button>` : ''}</div>`;
  }

  P.define('terms', {
    title: '二十四节气食单',
    sub: () => `盖了 ${T.count(G.state)}/${N} 个戳`,
    cls: 'terms-sheet',
    onOpen: (body, nth) => { sel = +nth || G.Year.of(G.state) || 1; P.redraw(); },
    render: () => {
      const s = G.state, rows = T.rows(s), of = G.Year.of(s), n = T.count(s), left = T.EVERY - (n % T.EVERY);
      const cells = rows.map((r, i) => `<button class="tm ${season(r.nth)}${r.done ? ' done' : ''}${of === r.nth ? ' now' : ''}${sel === r.nth ? ' on' : ''}" style="${SPOT[i]}" data-a="see" data-id="${r.nth}" aria-label="${r.term}，${dish(r.id)}${r.done ? '，盖过戳了' : ''}">${ico(r.id, 'l')}<b>${r.term}</b></button>`).join('');
      return `<div class="ring">${cells}${middle(s, rows[sel - 1], of && rows[of % N].nth !== sel && rows[of % N])}</div>
        <div class="note center">${say(n === N ? '二十四道都尝遍了，节气屏风收在家具册里。' : `一个节气一道菜，头一回做出来就盖戳。再盖 ${left} 个得一支签，全齐了送一架节气屏风。`)}</div>`;
    },
    on: (a, d) => {
      if (a === 'see') { sel = +d.id; P.redraw(); }
      else if (a === 'seek') P.seek(d.id);
      else if (a === 'cook') { P.close(); G.Sim.cook(T.dish(sel)); }
    },
  });

  // ---------- 抽签 ----------
  const GUARD = 500;                       // 刚摆出来的半秒里点不动，免得手快误选（毫秒）
  const WAY = { feast: ['plaque3', '鱼宴'], term: ['tray', '食单'], errand: ['scroll', '见识'], build: ['hammer', '小馆'] };
  let at = 0;                              // 什么时候摆出来的
  let dealt = false;                       // 这几张已经发过牌了，重画的时候别再飞进来一遍
  let last = null, got = null;             // 最近抽中的那支；正摆在面前给人看的那支
  let eye = '';                            // 册子里正看着哪一支
  let page = null;                         // 面板的滚动区

  const line = (id, tail) => { const q = G.CARDS[id]; return `<div class="lot-line">${ico(q.icon)}<span><b>${q.name}</b>${q.desc}</span><em>${tail}</em></div>`; };

  /** 摆出来的几张，底下能换一批。 */
  function table(s) {
    const ids = C.offer(s), more = Math.min(2, s.cards.more);
    return `<div class="note center">${say(`${ids.length} 张里选一张。几支签能一起管用。`)}</div>
      <div class="picks n${ids.length}${dealt ? ' still' : ''}">${ids.map((id, i) => { const q = G.CARDS[id]; return `<button class="pick" style="--i:${i}" data-a="pick" data-id="${id}">${ico(q.icon, 'xl')}<b>${q.name}</b><span>${say(q.desc)}</span><em>${say(C.lasts(s, id))}</em></button>`; }).join('')}</div>
      <div class="lot-foot"><button class="act alt" data-a="swap" ${s.cards.swap ? 'disabled' : ''}>${s.cards.swap ? '换过一批了' : '都不中意，换一批'}</button>${more ? `<span>${say(`好事攒着呢：下一支多摆 ${more} 张`)}</span>` : ''}</div>`;
  }
  /** 刚抽中的那支：签文、好处、管到哪天；大吉带出来的两支、天上掉的一箱料也列出来。 */
  function drawn(s) {
    const q = G.CARDS[got.id], items = Object.keys(got.got), only = got.id === 'only' && s.cards.only;
    return `<div class="lot-slip">${ico(q.icon, 'xl')}<b>${q.name}</b><i>${say(q.line)}</i></div>
      <div class="ask center">${say(only ? `${dish(only)}卖贵六成` : q.desc)}<small>${got.text}</small></div>
      ${items.length ? `<div class="grid">${items.map((it) => P.cell(it, '+' + got.got[it])).join('')}</div>` : ''}${got.with.map((id) => line(id, (C.live(s).find((x) => x.id === id) || { text: '当场见效' }).text)).join('')}
      <div class="btns">${s.lots ? `<button class="act alt" data-a="again">再抽一支</button>` : ''}<button class="act go" data-a="ok">收下</button></div>`;
  }
  /** 签从哪来，各差多少。 */
  const ways = (s) => `<div class="sec">签从哪来</div><div class="lot-ways">${C.ways(s).map((w) => { const [icon, name] = w.fest ? [G.FestArt.emblem(w.fest), '过节'] : WAY[w.id]; return `<div>${ico(icon)}<b>${name}</b><span>${w.text}</span></div>`; }).join('')}<div>${ico('cat')}<b>还有</b><span>${say('门口的新鲜事，猫叼来的，小屋够温馨')}</span></div></div>`;
  /** 册子：见过的看得到图，抽过的描金边，没见过的是问号。 */
  function album(s) {
    const all = C.album(s), q = all.find((x) => x.id === eye), card = G.CARDS[eye];
    return `<div class="sec">见过的签 <small>${all.filter((x) => x.seen).length}/${all.length} 种，抽过 ${all.filter((x) => x.drawn).length} 种</small></div>
      <div class="lot-say">${!q ? '点一支，看签上写了什么。' : q.seen ? `<b>${card.name}</b>${card.desc}。<i>「${card.line}」</i>` : '这一支还没见过。没见过的总是先摆出来。'}</div>
      <div class="lot-book">${all.map((x) => `<button class="${x.drawn ? 'drawn' : x.seen ? 'seen' : 'unmet'}${x.id === eye ? ' on' : ''}" data-a="eye" data-id="${x.id}" aria-label="${x.seen ? G.CARDS[x.id].name : '还没见过'}">${ico(x.seen ? G.CARDS[x.id].icon : 'ask')}</button>`).join('')}</div>`;
  }

  P.define('cards', {
    title: '抽签',
    sub: () => (G.state.lots ? `手里有 ${G.state.lots} 支` : '手里没有签'),
    dialog: true,
    cls: 'pick-sheet lots-sheet',
    onOpen: (body) => { page = body; got = null; eye = ''; fresh(); P.redraw(); },
    render: () => {
      const s = G.state, live = C.live(s);
      if (got) return drawn(s);
      const top = s.lots ? table(s) : `<div class="note center lot-none">${say('做成了事就有签：街坊的新鲜事，过节，鱼宴，节气菜都算。攒着随时能抽。')}</div>`;
      dealt = true;
      return `${top}<div class="duo"><div>${live.length ? `<div class="sec">眼下管着用的</div>${live.map((q) => line(q.id, q.text)).join('')}` : ''}${ways(s)}</div><div>${album(s)}</div></div>`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'eye') { eye = eye === d.id ? '' : d.id; P.redraw(); return; }
      if (a === 'ok') { P.close(); return; }
      if (performance.now() - at < GUARD) return;
      if (a === 'swap') { if (!C.swap(s)) return; }
      else if (a === 'pick') {
        const text = C.lasts(s, d.id);     // 抽之前问：抽完了，今天算不算一天就变了
        if (!C.choose(s, d.id)) return;
        got = Object.assign({ text }, last);
      } else if (a === 'again') got = null;
      else return;
      if (!got) fresh();
      page.scrollTop = 0;
      P.redraw();
      G.UI.refresh();
    },
  });
  /** 新摆出来几张。 */
  function fresh() { at = performance.now(); dealt = false; if (G.state.lots) play('deal'); }

  // ---------- 说一声 ----------
  const GAP = 0.7, TITLE = 2.6;            // 一句一句说，隔这么久；早上先让「第几天」那几个大字露个脸（秒）
  const queue = [];                        // 攒着没说的：[文字, 颜色]
  let wait = 0, seen = null, told = false;       // told：说过「签筒在右上角」没有
  /** 正开着面板、天已经过完的时候说了也看不见，先攒着。 */
  const tell = (text, kind) => queue.push([(G.Town.muted ? '家里捎信：' : '') + text, kind || 'good']);
  const deaf = () => P.isOpen() || G.Scenes.on() || G.Talk.on() || G.UI.titleShown() || G.Sim.dayOver || G.Fight.cur;

  /** 早上：今天该吃什么，要什么料。冬至那碗说得最响。 */
  function morning() {
    const s = G.state, id = T.now(s);
    if (!id || !G.Cooking.unlocked(s, id)) return;
    wait = TITLE;
    const need = list(G.RECIPES[id].needs);
    if (id === 'lamb_soup') tell(`冬至，家家喝羊肉汤！要${need}，摆在货郎摊最前头。今天一碗卖 ${G.menuPrice(s, id)}，客人抢着点`);
    else tell(`今天${G.Year.term(s)}，该吃${dish(id)}，要${need}。今天卖贵一半，客人抢着点`);
  }
  function news() {
    G.Town.hear('home:wake', morning);
    G.bus.on('term:new', (e) => {
      tell(`食单盖戳：${G.Year.TERMS[e.nth - 1]}，${dish(e.id)}。${e.count}/${N}`);
      if (e.full) tell('二十四个节气都尝遍了！送来一架节气屏风，摆进小屋看看');
    });
    G.bus.on('lots:got', (e) => {
      tell(`得了${e.n > 1 ? ` ${e.n} 支` : '一支'}签${e.why ? `（${e.why}）` : ''}${told ? '' : '，点右上角的签筒抽'}`);
      told = true;
      btn.classList.remove('bump');
      void btn.offsetWidth;                // 催浏览器先认下「去掉了」，动画才会从头再来一遍
      btn.classList.add('bump');
    });
    G.bus.on('lots:more', (e) => tell(`好事挨着来${e.why ? `（${e.why}）` : ''}：下回抽签多摆一张`));
    G.bus.on('card:chosen', (e) => {
      last = e;
      if (P.current() !== 'cards') tell(`抽到「${G.CARDS[e.id].name}」：${G.CARDS[e.id].desc}`);
    });
  }

  // ---------- 大按钮：今天的节气菜还缺料 ----------
  let shopped = 0;                         // 第几天已经逛过货郎了：去过一趟就不再念叨
  /** 缺哪样、货郎还有得卖，带去买。冬至排在前头，别的节气排在杂事后头。 */
  function errand(s, big) {
    const id = T.now(s);
    if (!id || (id === 'lamb_soup') !== big || shopped === s.day || s.clock >= 17 || !G.Cooking.unlocked(s, id) || G.Cooking.wokMax(s, id) || s.dishes[id]) return null;
    const need = G.RECIPES[id].needs, lack = Object.keys(need).find((it) => (s.inv[it] || 0) < need[it] && G.ITEMS[it].term && G.Building.shopMax(s, it) > 0);
    return lack ? { act: 'term', label: big ? '冬至喝羊肉汤 · 去买羊肉' : `今天${G.Year.term(s)} · 买${P.itemName(lack)}做${dish(id)}`, go: () => P.seek(lack) } : null;
  }

  /** 平常的节气：这句能挂大半天，客房的活儿、别处一点就完的事（换上新衣裳、给猫起名）先说。 */
  const daily = (s) => {
    const inn = s.inn.rooms.length && !G.Residents.count(s, 'page') && G.Inn.todo(s).length;
    return inn || G.UI.asks.later.some((fn) => fn !== daily && fn(s)) ? null : errand(s, false);
  };

  // ---------- 右上角的签筒 ----------
  let btn = null, top = null, shown = -1;
  function sync() {
    const n = G.state.lots;
    if (n === shown) return;
    shown = n;
    btn.hidden = !n;
    top.classList.toggle('with-lots', n > 0);
    btn.querySelector('b').textContent = n;
    btn.setAttribute('aria-label', `签筒，有 ${n} 支签`);
  }

  U.init = (hud) => {
    top = hud;
    btn = G.UI.node(`<button class="chip lots" hidden>${ico('lots')}<b></b></button>`);
    btn.addEventListener('click', () => { play('tap'); P.open('cards'); });
    hud.querySelector('.top').appendChild(btn);
    G.UI.asks.soon.push((s) => (G.Hours.due(s) ? null : errand(s, true)));
    G.UI.asks.later.push(daily);
    news();
  };
  U.update = (dt) => {
    const s = G.state;
    if (!s || !btn) return;
    if (seen !== s) { seen = s; queue.length = 0; shopped = 0; }      // 换了一局，上一局的话不说了
    if (P.current() === 'shop') shopped = s.day;
    sync();
    wait -= dt;
    if (queue.length && wait <= 0 && !deaf()) { G.UI.toast(...queue.shift()); wait = GAP; }
  };
})(globalThis.G = globalThis.G || {});
