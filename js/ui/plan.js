// 每天要看的几块：桌上订桌的条子、鱼宴告示、日程（今天几点有什么，一年的日历）、日结、任务。
(function (G) {
  'use strict';

  const P = G.Panels, { ico, esc } = G.UI, { itemName, price, hm, pct, kv, tile } = P;

  // ---------- 桌上的条子：订桌 ----------
  const bookTime = (at) => (at < 15 ? `中午 ${at} 点` : `傍晚 ${at - 12} 点`);
  P.define('book', {
    title: '桌上的条子',
    sub: () => '有人想订桌',
    dialog: true,
    cls: 'pick-sheet',
    onOpen: () => G.Audio.play('deal'),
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
      if ((a !== 'pick' && a !== 'none') || P.tooSoon()) return;
      G.Booking.choose(G.state, a === 'pick' ? +d.i : -1);
      P.close();
      G.UI.refresh();
    },
  });

  // ---------- 鱼宴、日程 ----------
  const AWAY = ['今天开宴', '明天开宴', '后天开宴'];
  const fishOf = (theme) => G.THEMES[theme].fish.map(itemName).join('、');
  const poster = (s, theme) => `<div class="poster">${ico(G.THEMES[theme].fish[0], 'xl')}<div><b>${G.THEMES[theme].name}</b><span>${AWAY[s.feast.day - s.day]}</span></div></div>`;
  /** 哪些菜算主题菜：会做的标价钱，不会的灰着。 */
  const themeDishes = (s, theme) => `<div class="grid">${G.Feast.dishes(theme).filter((id) => G.Cooking.timely(s, id)).map((id) => {
    const seen = G.Cooking.learnt(s, id), can = G.Cooking.unlocked(s, id);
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
      ${G.UI.album && G.Album.open(s) ? `<button class="act alt wide" data-a="album">相册 · ${G.Album.count(s)}/${G.Album.IDS.length}</button>` : ''}
      ${f ? `<div class="note"><u>${f.name}</u>${f.desc}。</div>` : ''}<div class="note"><u>当季</u>${itemName(Y.fish(s))}多五成，用它做的菜卖贵 ${pct(Y.MARKUP)}。</div>
      ${wild ? `<div class="note"><u>时令</u>${itemName(wild)}，村里每天长几处，还剩 ${G.Forage.spots(s).length} 处没捡。能做${G.Forage.dishes(wild).map(itemName).join('、')}。</div>` : ''}
      <div class="note"><u>下个节</u>${to > 1 ? `${to} 天后` : '明天'}是${soon.name}，去节庆台${soon.play}${teach && !G.Cooking.learnt(s, teach) ? `，学做${itemName(teach)}` : ''}。</div>`;
  }

  P.define('feast', {
    title: () => (G.Feast.phase(G.state) === 'day' ? '今天开宴' : '鱼宴告示'),
    dialog: true,
    cls: 'feast-sheet',
    onOpen: () => { G.Feast.told(G.state); G.Audio.play('gong'); },
    render: () => {
      const s = G.state, theme = G.Feast.theme(s), today = G.Feast.phase(s) === 'day';
      const lead = today ? '今天这些菜卖双倍价，客人也多来两成半。' : `从现在起${fishOf(theme)}多一倍，先攒着。开宴那天，这些菜卖双倍价，客人多来两成半。不想让人提前点走，就在灶台的「菜单」里先撤下。`;
      return `<div class="duo"><div>${poster(s, theme)}<div class="ask">${G.UI.phrases(lead)}</div>${themeDishes(s, theme)}</div>
        <div><div class="note">卖得越多，挂的匾越好，这类菜以后一直卖得贵：</div>${goalsHtml(s)}<div class="note">点顶上的日期，随时能看日程。</div></div></div>
        <div class="btns">${today && G.HawkUI ? G.HawkUI.btn(s) : ''}<button class="act wide go" data-a="ok">${today ? (s.open ? '接着招呼' : '开张') : '知道了'}</button></div>`;
    },
    on: (a) => { if (a === 'hawk') return G.HawkUI.ask(); P.close(); G.UI.refresh(); },
  });

  /** 日程里的一行：几点、什么事、过去了没有。 */
  function timeRow(s, x) {
    const run = G.THEMES[G.Feast.theme(s)], end = x.to || x.from + 1.1, boat = s.daily.boat;
    const past = (x.rare ? s.daily.fired[x.rare.key] : s.clock >= end) || (x.kind === 'boat' && boat.gone) || (x.kind === 'book' && G.Booking.today(s).state !== '');
    const [icon, text] = x.rare ? [x.rare.waves[0][0], G.RunUI.row(s, x.rare)]
      : x.kind === 'run' ? ['wave', (x.sea ? '海边来鱼汛' : '河里来鱼汛') + (run && run.run === (x.sea ? 'sea' : 'river') ? `，多是${fishOf(G.Feast.theme(s))}` : '')]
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
    const big = G.StallUI && G.StallUI.row(s);
    if (big) timed.push({ from: big[0], html: row(`${hm(big[0])}<small>到 ${hm(big[1])}</small>`, big[2], big[3], s.clock >= big[0] ? ' on' : '') });
    if (id && f.show.length) timed.push({ from: 20, html: row('20:00', 'rocket', '海边放烟花，看过的客人小费多五成', f.shot ? ' past' : '') });
    if (s.bath.day) G.Bath.HOURS.forEach(([a, b], k) => { const q = s.daily.bath.got[k]; timed.push({ from: a, html: row(`${hm(a)}<small>到 ${hm(b)}</small>`, 'bh_steam', `${s.bath.name}开汤${q.n ? `，来了 ${q.n} 位` : ''}`, s.clock >= b ? ' past' : s.clock >= a ? ' on' : '') }); });
    return [all, timed];
  }
  P.define('plan', {
    title: '日程',
    sub: () => `${today(G.state)} · ${hm(G.state.clock)}`,
    on: (a, d) => { if (a === 'terms') P.open('terms', d.id); if (a === 'album') G.UI.album(); },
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
  /** 这几个人今天一共干了什么，一句话。都没干活返回空串。 */
  function brief(s, crew) {
    const work = crew.map((r) => G.Residents.work(s, r)), all = (of) => work.reduce((n, w) => n + of(w), 0), out = [];
    const fish = all((w) => Object.keys(w.got).reduce((n, it) => n + (G.ITEMS[it] && G.ITEMS[it].kind === 'fish' ? w.got[it] : 0), 0));
    if (fish) out.push(`抓鱼 ${fish}`);
    for (const [it, name] of [['wood', '木头'], ['stone', '石头']]) { const n = all((w) => w.got[it] || 0); if (n) out.push(`${name} ${n}`); }
    const crop = all((w) => G.Farm.ORDER.reduce((n, id) => n + (w.got[G.Farm.CROPS[id].item] || 0), 0));
    if (crop) out.push(`收菜 ${crop}`);
    for (const [of, name, unit] of [[(w) => G.sum(w.cook), '做菜', ''], [(w) => w.serve, '上菜', ''], [(w) => w.room, '客房', ' 趟'], [(w) => w.bath, '照看泡汤的', ' 位'], [(w) => w.hit, '工地敲了', ' 下'], [(w) => w.shoo, '赶麻雀', ' 只']]) { const n = all(of); if (n) out.push(`${name} ${n}${unit}`); }
    if (crew.some((r) => s.daily.crew.who.includes(r.id))) out.push('出海一趟');
    const fed = G.Crew.dined(s);
    if (fed && crew.some((r) => s.daily.crew.dine.who.includes(r.id))) out.push(`送晚饭 ${fed.n} 盏`);
    return out.map((t) => `<em>${t}</em>`).join(' ');
  }
  /** 帮手们今天：人少一位一格；多了按岗位并成一格，几张脸挨着。 */
  function crewHtml(s) {
    const did = s.residents.filter((r) => brief(s, [r])), job = (r) => r.shift || r.job;
    const cells = did.length <= 8 ? did.map((r) => [r.name, [r]]) : G.JOB_ORDER.map((id) => [G.JOBS[id].name, did.filter((r) => job(r) === id)]).concat([['别的', did.filter((r) => !G.JOBS[job(r)])]]);
    return cells.filter((q) => q[1].length).map(([name, crew]) => `<div><div class="faces">${crew.map((r) => `<img class="face" src="${P.face(r)}" alt="" draggable="false">`).join('')}</div><span>${esc(name)}<b>${brief(s, crew)}</b></span></div>`).join('');
  }
  const PARTS = { guests: ['招待', 40], skill: ['掌勺', 20], combo: ['连上', 20], earned: ['收入', 20] };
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
      left += G.RunUI.omen(G.state);
      if (sum.story) left += P.speaker(Object.assign({ gift: sum.story }, sum.story), `${sum.story.name} · ${sum.story.title}`);
      tiles += tile('营业收入', `${ico('coin', 's')}+${sum.earned}`, 'plus');
      tiles += tile('其中小费', `${ico('coin', 's')}+${sum.tips}`, 'plus');
      tiles += tile('招待客人', `${sum.served} 位${sum.lost ? `<small>等走 ${sum.lost} 位</small>` : ''}`);
      tiles += tile('畅销菜', sum.best ? `${ico(sum.best)}${esc(G.RECIPES[sum.best].name)} ×${G.state.daily.sales[sum.best]}` : '—');
      tiles += tile('完美 / 最多连上', `${sum.perfect} 锅 / ${sum.combo} 单`);
      tiles += tile('今天抓到', `${sum.caught} 条${sum.big.cm ? `<small>最大${ico(sum.big.sp, 's')}${sum.big.cm} 厘米</small>` : ''}`);
      tiles += tile('口碑', G.UI.starsHtml(sum.stars, 's'));
      const crates = G.state.daily.boat.list;
      if (crates.length) tiles += tile('货船', `${crates.filter((o) => o.done).length}/${crates.length} 箱`);
      if (sum.hawk) tiles += tile('铁蛋敲锣', `${sum.hawk.came} 位<small>卖出 ${sum.hawk.sold} 份，进账 ${sum.hawk.coins}</small>`);
      if (sum.mart) tiles += tile('其中大集', `${ico('coin', 's')}+${sum.mart}`, 'plus');
      if (sum.inn) tiles += tile('客栈', `${ico('coin', 's')}+${sum.inn}`, 'plus');
      if (G.state.daily.farm.paid) tiles += tile('来摘菜的', `${ico('coin', 's')}+${G.state.daily.farm.paid}`, 'plus');
      if (sum.bath) tiles += tile(esc(G.state.bath.name), `${ico('coin', 's')}+${sum.bath}`, 'plus');
      if (sum.sea) tiles += tile('出海', `${ico('coin', 's')}+${sum.sea}`, 'plus');
      if (sum.crew) tiles += tile('渔船', `${ico('coin', 's')}+${sum.crew}`, 'plus');
      if (sum.dine) tiles += tile('船工送晚饭', `${ico('coin', 's')}+${sum.dine.coins}<small>${sum.dine.n} 盏灯</small>`, 'plus');
      if (sum.wages) tiles += tile('发工资', `${ico('coin', 's')}−${sum.wages}`, 'minus');
      if (sum.fix) tiles += tile('修机器', `${ico('coin', 's')}−${sum.fix}`, 'minus');
      right += `<div class="tiles">${tiles}</div>`;
      const crew = crewHtml(G.state);
      if (crew) left += `<div class="sec">帮手们今天</div><div class="crew">${crew}</div>`;
      if (sum.quit && sum.quit.length) right += `<div class="note">工资不够，${esc(sum.quit.join('、'))}明天不来上班了。</div>`;
      if (sum.built) right += `<div class="note">夜里，${esc(sum.built)}完工了。</div>`;
      return `<div class="duo"><div>${left}</div><div>${right}</div></div>
        <div class="note">${G.Tale.coming(G.state) ? '算日子，明早该有他的信了。' : ''}${G.Year.left(G.state) === 1 && !G.state.tale.home ? '他明晚就到。' : ''}${tomorrow(G.state)}${G.state.feast.day === G.state.day + 1 ? `明天开${G.THEMES[G.state.feast.theme].name}，手上的${fishOf(G.state.feast.theme)}留着用。` : G.state.lots ? `手里有 ${G.state.lots} 支签，随时能抽。` : ''}</div>
        <div class="btns">${G.CarryUI.night()}<button class="act wide go" data-a="next">新的一天</button></div>`;
    },
    on: (a) => {
      if (a === 'file') G.CarryUI.take();
      if (a !== 'next') return;
      G.Sim.nextDay();
      P.close();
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
      <div class="name">${esc(e.name)}</div><div class="desc">${G.UI.phrases(e.hint)}</div></div>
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
      const sides = G.Side.list(s), on = sides.filter((e) => !e.done), sea = (e) => e.id === 'sea';
      h += sideHtml(on.filter(sea), '出海', '海上有六盏灯') + sideHtml(on.filter((e) => !sea(e)), '支线', '不赶时间，碰上了就听一段');
      if (list.length) h += `<div class="sec">见识 <small>做不做都行，挑一件喜欢的先做</small></div>${list.sort((x, y) => y.done - x.done).map((e) => errandRow(s, e)).join('')}`;
      return h + sideHtml(sides.filter((e) => e.done), '讲完的故事', '随时能再看一遍');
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
})(globalThis.G = globalThis.G || {});
