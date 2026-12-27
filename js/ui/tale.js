// 等他回来这一年，屋里看的几样：睡觉、桌上的信、捎话的客人、墙上那串灯（心愿单）、他回来以后回头看这一年。规则在 story/tale.js。
(function (G) {
  'use strict';

  const P = G.Panels, { ico, esc } = G.UI, { itemName, price, hm, tile } = P;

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
        <div>现在是${G.fmtTime(s.clock)}。${s.open ? '店还开着门呢，' : s.clock < 20 ? '天还早，' : ''}睡觉会直接结束今天，也存一个存档点。没卖完的菜和鱼都会留到明天。</div>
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
    onOpen: () => G.Audio.play('deal'),
    render: (arg) => {
      const m = theLetter(arg), n = G.state.tale.read;
      const paper = `<div class="letter">${m.lines.map((t) => `<p>${esc(t)}</p>`).join('')}<b>${G.Story.HIM}</b></div>`;
      if (kept(arg)) return `${paper}${m.said ? `<div class="note">回了他一句：${esc(m.said)}</div>` : ''}
        <div class="btns"><button class="act alt" data-a="turn" data-i="${m.i - 1}" ${m.i > 0 ? '' : 'disabled'}>上一封</button>
        <button class="act alt" data-a="turn" data-i="${m.i + 1}" ${m.i + 1 < n ? '' : 'disabled'}>下一封</button><button class="act go" data-a="ok">收好</button></div>
        ${G.UI.album && G.Album.open(G.state) ? '<div class="btns"><button class="act alt wide" data-a="album">信底下压着相册 · 翻开</button></div>' : ''}`;
      return `${paper}${m.gift ? `<div class="enclosed">随信寄来：${ico(m.gift.icon)}${esc(m.gift.text)}</div>` : ''}
        ${m.replies.length ? `<div class="note center wide-only">回他一句：</div><div class="btns replies">${m.replies.map((t, i) => `<button class="act alt" data-a="reply" data-i="${i}">${G.UI.phrases(t)}</button>`).join('')}</div>`
    : '<div class="btns"><button class="act wide go" data-a="reply" data-i="0">收好</button></div>'}`;
    },
    on: (a, d, arg) => {
      if (a === 'turn') { arg.i = +d.i; P.cur.body.scrollTop = 0; P.redraw(); return; }
      if (a === 'album') return G.UI.album();
      if (a === 'reply') { if (P.tooSoon()) return; G.Tale.read(G.state, +d.i); }
      P.close();
      G.UI.refresh();
    },
  });

  // ---------- 捎话的客人 ----------
  P.define('visit', {
    title: (v) => v.name,
    sub: () => '留了几句话',
    dialog: true,
    onOpen: () => G.Audio.play('wish'),
    render: (v) => `${P.speaker(v)}<div class="btns"><button class="act wide go" data-a="ok">收下</button></div>`,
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
        ${tile('抓过', `${G.sum(s.stats.caught)} 条鱼`)}${tile('最大一条', big ? `${ico(big)}${s.records[big]} 厘米` : '—')}
        ${tile('小馆', `${lv} 级`)}${tile('街坊', `${s.residents.length} 位`)}</div>
        <div class="note">${G.UI.phrases('日子还接着过。每天傍晚，他从学里回来，给你点灯。')}</div>
        <div class="btns"><button class="act alt" data-a="again">再看一遍</button><button class="act go" data-a="ok">接着过日子</button></div>`;
    },
    on: (a) => {
      if (P.tooSoon()) return;
      P.close();
      G.UI.refresh();
      if (a === 'again') G.Scenes.again(NIGHT);
    },
  });
})(globalThis.G = globalThis.G || {});
