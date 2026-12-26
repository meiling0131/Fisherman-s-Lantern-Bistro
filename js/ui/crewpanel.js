// 渔船的两块面板：「渔船」——船上有谁、傍晚替不替她送晚饭、明天派什么差事、翻从前的日记；「航海日记」——靠岸那天的一页，问她的那句也在这儿答。
// 规则在 village/crew.js、places/crewnight.js，日记哪天写哪一页在 art/crewbook.js，画在 art/crew.js。盖了船才用得着，跟着晚到的那一批下载。
(function (G) {
  'use strict';

  const C = G.Crew, A = G.CrewArt, P = G.Panels, { ico, esc, phrases: say } = G.UI, name = P.itemName;
  const ICON = { fish: 'net', sell: 'scale', scout: 'chart' }, KEPT = { bottle: 'bottle', isle: 'pouch', lamp: 'beacon' }, about = (n) => (n < 1000 ? Math.round(n / 10) * 10 : Math.round(n / 100) * 100);
  const btn = (a, text, cls, off) => `<button class="act ${cls || 'alt'}" data-a="${a}" ${off ? 'disabled' : ''}>${text}</button>`;
  const urls = new WeakMap(), url = (c) => { if (!urls.has(c)) urls.set(c, c.toDataURL()); return urls.get(c); };

  // ---------- 左边：船在哪儿、船上有谁 ----------

  /** 这会儿船在做什么，一句话。 */
  function where(s) {
    const d = s.daily.crew, q = d.dine, who = C.hands(s).length;
    if (q.on) return q.on === 1 ? (C.aboard() ? '船上点了灯，人齐了就去送晚饭' : '船靠在栈桥边，等船工端菜来') : `送晚饭去了，${P.hm(q.to)} 前后回来`;
    if (d.on === 1) return `${d.job === 'scout' ? '探路去了' : `在${C.seaName(s, d.sea)}${d.job === 'sell' ? '那头卖货' : '打鱼'}`}，${P.hm(C.landAt(s))} 前后回来`;
    if (d.on === 2) return `靠岸了，还有 ${G.sum(d.goods)} 条没搬完`;
    if (!who) return d.on ? '今天跑完了' : '船在这儿，还没人开';
    if (d.on) return C.due(s) ? '白天的跑完了，晚上还去送晚饭' : '今天跑完了，明天一早再走';
    return !C.going(s) ? '今天没出海，明天一早走' : C.aboard() && C.waits(s) ? '人上了船，等你去送一送' : '正收拾，一会儿就出海';
  }
  const star = (n) => `<i class="stars3">${'★'.repeat(n)}<u>${'★'.repeat(3 - n)}</u></i>`;
  function mate(s, r) {
    const q = C.GIFTS[C.gift(s, r)], n = C.toGrow(r);
    return `<div class="mate"><img class="face" src="${P.face(r)}" alt="" draggable="false"><div><b>${esc(r.name)}<span class="lv leaf">${q.name}</span>${star(C.stars(r))}<em>${n ? `再跑 ${n} 趟更拿手` : '全村就数这一位'}</em></b>
      <small>${say(q.text + (dines(s) ? `；${q.night}` : ''))}</small></div></div>`;
  }
  /** 海上的灯开了，才说送晚饭的事。 */
  const dines = (s) => G.Side.past(s, 'sea2');
  /** 傍晚替不替她送晚饭：整条都点得着；今晚的情形写在底下。 */
  const supper = (s) => `<button class="supper" data-a="dine" role="switch" aria-checked="${s.crew.dine}">${ico('crew_box', 'l')}<span><b>傍晚帮我送晚饭</b><small>${say(C.tonight(s))}</small></span><i></i></button>`;
  function ship(s) {
    const lv = C.level(s), who = C.hands(s), most = G.Residents.max(s, 'sailor'), out = !!C.voyage(s), site = G.Building.site(s, 'trawler');
    const pic = A.scene({ lv, out, crew: A.aboard(), load: out ? 2 : 0, meal: s.daily.crew.dine.on > 0, rain: s.daily.weather === '小雨', snow: G.Year.look(s) === 'snow', dark: s.clock >= 18.5 }), next = G.Building.nextCost(s, 'trawler');
    return `<div class="sea-map crew-ship"><div class="sea-chart"><img src="${url(pic)}" alt="" draggable="false"></div>
      <div class="sea-tip"><p><b>${say(where(s))}</b></p><div class="btns">${who.length < most ? btn('people', `请船工<small>${who.length}/${most} 位</small>`, who.length ? 'alt' : 'go') : ''}${site ? btn('build', '老周在加大<small>照样出海</small>') : next ? btn('build', `加大<small>到 ${lv + 1} 级</small>`) : ''}</div></div>
      ${dines(s) ? supper(s) : ''}<div class="mates">${who.map((r) => mate(s, r)).join('')}</div></div>`;
  }

  // ---------- 右边：派差事 ----------

  let tab = 'job';                               // 翻到哪一页

  /** 三张大卡：点一下就派定，天天照着办，想起来再改。 */
  function cards(s) {
    const who = C.hands(s), h = who.length ? C.hold(s) : { coins: 0, n: 0 }, sea = C.seaOf(s), found = s.crew.found;
    const line = {
      fish: who.length ? `一趟约 ${about(C.worth(s, who, sea))} 金币的鱼` : '带新鲜的回来',
      sell: h.n ? `多的 ${h.n} 条，约卖 ${about(h.coins)}` : '多出来的拉去外头卖',
      scout: found < C.FINDS.length ? `探到 ${found}/${C.FINDS.length} 样` : '外头都走遍了',
    };
    return `<div class="crew-jobs">${Object.keys(C.JOBS).map((k) => `<button data-a="job" data-id="${k}" class="${s.crew.job === k ? 'on' : ''}" aria-pressed="${s.crew.job === k}">${ico(ICON[k], 'l')}<b>${C.JOBS[k]}</b><small>${say(line[k])}</small></button>`).join('')}</div>`;
  }
  const fishes = (ids) => `<span class="fishes">${ids.map((id) => ico(id)).join('')}</span>`;
  const DETAIL = {
    fish(s) {
      const now = C.seaOf(s), sea = C.SEAS[now];
      return `<div class="sec">去哪片海 <small>越远的海，鱼越值钱</small></div>
        <div class="crew-seas">${C.seas(s).map((q) => `<button data-a="sea" data-id="${q.id}" class="${q.id === now ? 'on' : ''}" ${q.why ? 'disabled' : ''}><b>${esc(q.name)}</b>${fishes(q.gets)}${q.why ? `<small>${say(q.why)}</small>` : ''}</button>`).join('')}</div>
        <div class="sec">点名带哪样回家 <small>不点，就先补厨房缺的</small></div>
        <div class="grid">${sea.gets.map((id) => `<button class="cell${s.crew.want[id] ? ' on' : ''}" data-a="want" data-id="${id}" aria-pressed="${!!s.crew.want[id]}">${ico(id, 'l')}<span class="n">${s.inv[id] || 0}</span><span>${esc(name(id))}</span></button>`).join('')}</div>
        <div class="note">一趟带回家的不多，挑好的带。其余的在外头卖掉，钱带回来。</div>`;
    },
    sell(s) {
      const rest = C.spare(s), h = C.hold(s), ids = Object.keys(s.inv).filter((id) => rest[id] || (s.crew.off[id] && s.inv[id] > 0)).sort((a, b) => (h.list[b] || 0) - (h.list[a] || 0) || s.inv[b] - s.inv[a]);
      const when = C.going(s) ? '今天' : '明早', why = !ids.length || h.n < 8 ? `多出来的还不够一船。${when}先去打鱼，攒够了再卖。` : h.full === 'hold' ? (C.level(s) < G.BUILDINGS.trawler.max ? '舱装满了。船大一级，装得更多。' : '舱装满了，剩下的下一趟接着拉。') : h.full === 'coins' ? '外头的买主，一天就买得下这么多。' : '';
      return `<div class="sec">每样在家留几条 <small>鱼宴、订桌、货船要的，另外留着</small></div>${P.seg('keep', C.KEEP.map((n) => [n, `${n} 条`]), s.crew.keep)}
        ${ids.length ? `<div class="sec">${when}装船 <small>${h.n} 条，约卖 ${about(h.coins)} 金币。点一下，那样就不卖</small></div>
        <div class="grid">${ids.map((id) => `<button class="cell${s.crew.off[id] ? ' dim' : h.list[id] ? ' on' : ''}" data-a="skip" data-id="${id}" aria-pressed="${!s.crew.off[id]}">${ico(id, 'l')}<span class="n">${s.inv[id]}</span><span>${esc(name(id))}</span><small>${s.crew.off[id] ? '不卖' : h.list[id] ? `卖 ${h.list[id]}` : '先不装'}</small></button>`).join('')}</div>` : ''}
        ${why ? `<div class="note">${say(why)}</div>` : ''}`;
    },
    scout(s) {
      const n = s.crew.found, next = C.next(s, C.hands(s)), named = n >= C.CHART;
      return `<div class="sec">探到的 <small>${n < C.FINDS.length ? '一趟多半有一样新的' : '样样都见过了，往后顺路捎点零钱'}</small></div>
        <div class="grid finds">${C.FINDS.map((f, i) => (i < n ? `<div class="cell">${ico(f.decor || KEPT[f.id] || (f.seed ? 'farm' : ICON.scout), 'l')}<span>${esc(f.name)}</span></div>` : '<div class="cell empty-slot">？</div>')).join('')}</div>
        ${next && next.why ? `<div class="note warn">${say(`${next.why}。或者请一位胆大的上船。`)}</div>` : ''}
        ${named ? `<div class="sec">海图当中那片海 <small>往后能去那儿打鱼，起个名字吧</small></div>${P.seg('name', C.NAMES.map((t) => [t, t]), s.crew.name)}` : ''}`;
    },
  };
  function jobs(s) {
    const d = s.daily.crew, k = s.crew.job, full = G.fishCount(s) >= G.fishCap(s) && k !== 'sell' && C.hands(s).length;
    return `${cards(s)}${d.on ? `<div class="note">${say('今天的已经出过海了，现在改的，明天照办。')}</div>` : ''}${full ? `<div class="note warn">${say('鱼篓满了。派他们去卖货，多的就腾出来了。')}</div>` : ''}${DETAIL[k](s)}`;
  }

  // ---------- 日记 ----------

  const chip = (icon, text) => `<span class="need">${ico(icon, 's')}${text}</span>`;
  /** 带回来什么：鱼、钱、探到的。 */
  function loot(e) {
    const f = e.find && C.FINDS.find((q) => q.id === e.find), seed = e.seed && G.Farm.CROPS[e.seed];
    return `<div class="needs">${e.coins ? chip('coin', `+${e.coins}`) : ''}${e.dine ? chip('crew_box', `送晚饭 +${e.dine.coins}`) : ''}${e.sold ? chip('scale', `卖了 ${e.sold} 条`) : ''}${Object.keys(e.got).map((id) => chip(id, `×${e.got[id]}`)).join('')}${f ? chip(ICON.scout, esc(f.name)) : ''}${seed ? chip(seed.item, `${esc(seed.name)}种子`) : ''}${e.luck ? chip('star', `顺带多挣 ${e.luck}`) : ''}</div>`;
  }
  const leaf = (s, e) => `<div class="msg log"><p class="by">第 ${e.d} 天　${C.JOBS[e.job] || '送晚饭'}${e.job === 'fish' ? `　${esc(C.seaName(s, e.sea))}` : ''}</p>${C.read(e).map((t) => `<p>${say(t)}</p>`).join('')}<p class="by">${esc(e.who.join('、'))}</p>${loot(e)}</div>`;
  /** 船上问她的那句。答过了还能改，船走了就照办。 */
  function asked(s) {
    const q = C.asking(s);
    return !q ? '' : `<div class="crew-ask"><b>${say(q.text)}</b><div>${q.picks.map((t, i) => btn('pick" data-i="' + i, t, q.pick === i ? 'go' : 'alt')).join('')}</div><small>${q.pick < 0 ? '船上等你一句话' : '记下了，下一趟照着办'}</small></div>`;
  }
  const logs = (s) => (s.crew.log.length ? asked(s) + s.crew.log.slice().reverse().map((e) => leaf(s, e)).join('') : '<div class="note">还没出过海。回来那天，船工记一页，念给你听。</div>');

  const last = (s) => s.crew.log[s.crew.log.length - 1];
  /** 最近那一页还没念过。头一趟得等老周把本子拿出来。 */
  const fresh = (s) => !!last(s) && !last(s).read && G.Side.past(s, 'crew4');
  const seen = (s) => { if (last(s)) last(s).read = 1; };

  P.define('crew', {
    title: '渔船',
    sub: () => { const s = G.state; return `${C.level(s)} 级，出过 ${s.crew.trips} 趟`; },
    cls: 'sea-sheet crew-sheet',
    onOpen: (body, arg) => { const s = G.state; tab = (arg && arg.tab) || (fresh(s) ? 'log' : 'job'); if (tab === 'log') seen(s); P.redraw(); },
    render: () => {
      const s = G.state, dot = fresh(s) || (C.asking(s) || { pick: 0 }).pick < 0, t = (k, text, hot) => `<button data-a="tab" data-id="${k}" class="${k === tab ? 'selected' : ''}">${text}${hot ? '<i class="hot"></i>' : ''}</button>`;
      return `<div class="sea-duo">${ship(s)}<div class="sea-side"><div class="filters top-tabs">${t('job', '派差事')}${t('log', '航海日记', dot)}</div>${tab === 'log' ? logs(s) : jobs(s)}</div></div>`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'people') return P.open('people');
      if (a === 'build') return P.open('build', { id: 'trawler' });
      if (a === 'tab') { tab = d.id; if (tab === 'log') seen(s); P.cur.body.scrollTop = 0; }
      else if (a === 'job') C.sail(s, { job: d.id });
      else if (a === 'dine') s.crew.dine = !s.crew.dine;
      else if (a === 'sea') C.sail(s, { sea: d.id });
      else if (a === 'keep') C.sail(s, { keep: +d.v });
      else if (a === 'want') C.want(s, d.id);
      else if (a === 'skip') C.skip(s, d.id);
      else if (a === 'name') C.christen(s, d.v);
      else if (a === 'pick') C.answer(s, +d.i);
      P.redraw();
      G.UI.refresh();
    },
  });

  P.define('crewlog', {
    title: '航海日记',
    sub: () => { const e = last(G.state); return e ? `第 ${e.d} 天` : ''; },
    dialog: true,
    cls: 'crew-log',
    onOpen: () => { seen(G.state); G.Audio.play('sheet'); },
    render: () => {
      const s = G.state, e = last(s), q = C.asking(s);
      return `${e ? leaf(s, e) : ''}${asked(s)}<div class="btns">${btn('job', '改差事')}${btn('ok', '收好', q && q.pick < 0 ? 'alt' : 'go')}</div>`;
    },
    on: (a, d) => {
      if (a === 'pick') { C.answer(G.state, +d.i); P.redraw(); return; }
      P.close();
      if (a === 'job') P.open('crew', { tab: 'job' });
      G.UI.refresh();
    },
  });

  G.CrewUI = { fresh };
})(globalThis.G = globalThis.G || {});
