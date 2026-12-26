// 邻镇的界面：驿站和渡口（挑去哪、口味本）、回村的车、市集、掌勺的、镇民说话；坐车那几秒的画面；镇上的提示。
// 规则在 places/town.js，画在 art/town.js、art/ride.js 和各镇自己的美术文件。
(function (G) {
  'use strict';

  const V = (G.TownUI = {});
  const P = G.Panels, { ico, esc } = G.UI, name = P.itemName;
  const here = () => G.TOWNS[G.Town.at];

  // ---------- 零件 ----------

  /** 五样口味，一样一块；没问到的写问号。 */
  V.tastes = (id, heard) => `<div class="tastes">${Object.keys(G.TASTES).map((k) => (heard[k]
    ? `<span class="taste ${k}"><b>${G.TASTES[k]}</b>${G.MUCH[G.TOWNS[id].taste[k]]}</span>` : `<span class="taste off"><b>${G.TASTES[k]}</b>？</span>`)).join('')}</div>`;
  const urls = {};
  const url = (key, fn) => urls[key] || (urls[key] = fn().toDataURL());
  /** 说话的人：头像、名字、一句话。 */
  const speaker = (who, title, text) => `<div class="story"><img class="face" src="${url('face:' + who, () => G.TownArt.folk(who, 'down', 0))}" alt="" draggable="false">
    <div><b>${esc(title)}</b><p><span>${G.UI.phrases(text)}</span></p></div></div>`;
  const goodsOf = (t) => [t.fish, ...Object.keys(t.goods)];
  const things = (ids, cls) => `<div class="needs">${ids.map((it) => `<span class="need">${ico(it, cls || 's')}${esc(name(it))}</span>`).join('')}</div>`;

  // ---------- 驿站 ----------
  const HALVES = ['', '半个', '一个', '一个半', '两个', '两个半', '三个'];
  /** 几个钟头怎么说。 */
  const span = (h) => HALVES[Math.round(h * 2)] + '钟头';
  /** 名字旁边挂的牌子：[样子, 写什么]；没什么可说的是 null。 */
  const badge = (s, id) => {
    const t = G.TOWNS[id], news = G.Outing.news(s, id);
    return s.buildings.road < t.road ? ['off', '路没通'] : news ? ['hot', news] : t.open && !s.towns[id].been ? ['hot', '新'] : null;
  };
  /** 小画；画还没下载到就先挂一张空的，到了自己换上。 */
  const view = V.view = (id) => url(`card:${id}:${G.TownArt.ready(id)}`, () => G.RideArt.card(id));
  /** 阿舟跟不跟着去，一句话；他没回来、那儿不带人的，不提。 */
  const mate = (s, id) => (!G.TOWNS[id].mate || !G.Zhou.home(s) ? '' : G.TOWNS[id].mate(s) ? `<p class="with">${ico('heart', 's')}阿舟一道去</p>` : `<p class="with off">阿舟去不了：${G.Together.why(s)}</p>`);
  /** 一处一张：小画、去过几回、有什么、口味本、去的按钮。 */
  function dest(s, id) {
    const t = G.TOWNS[id], me = s.towns[id], shut = s.buildings.road < t.road, why = G.Town.why(s, id), mark = badge(s, id);
    return `<div class="dest${shut ? ' shut' : ''}">
      <img class="view" src="${view(id)}" alt="" draggable="false">
      <div class="where"><b>${t.name}</b>${mark && mark[0] === 'hot' ? `<span class="lv hot">${mark[1]}</span>` : ''}<span class="lv${me.been ? '' : ' off'}">${me.been ? `去过 ${me.been} 回` : '没去过'}</span>${me.been ? `<span class="star-n">${ico('star', 's')}${G.Flavor.total(s, id)}</span>` : ''}${s.branch[id] ? '<span class="lv leaf">开着分店</span>' : ''}</div>
      <p>${t.desc}</p>${mate(s, id)}
      ${things(goodsOf(t).concat([t.dish, t.second.dish].filter((q) => s.known[q])))}
      ${me.been ? `<div class="sec">口味本 <small>${G.Town.heard(s, id)}/5</small></div>${V.tastes(id, me.heard)}` : ''}
      ${why ? `<div class="note warn">${why}</div>` : ''}
      <div class="tr-go">${G.OutingUI.button(id)}${shut ? '<button class="act alt wide" data-a="road">去看东山路</button>'
        : `<button class="act go wide" data-a="go" data-id="${id}" ${why || !G.TownArt.ready(id) ? 'disabled' : ''}>${G.TownArt.ready(id) ? `${G.Town.by(id).go}去` : '还没套好，稍等'}</button>`}</div>
    </div>`;
  }
  /** 三处以上，上头那一排里的一格。 */
  const stop = (s, id, on) => {
    const q = badge(s, id);
    return `<button class="tr-stop${on ? ' on' : ''}" data-a="stop" data-id="${id}"><img src="${view(id)}" alt="" draggable="false"><b>${G.TOWNS[id].name}</b>${q ? `<i class="${q[0]}">${q[1]}</i>` : ''}</button>`;
  };
  /** 从哪儿出发：驿站去得了全部；渡口的牌子（by 是 'boat'）只管坐船的。 */
  const bound = (s, by) => G.Town.order(s).filter((id) => !by || G.TOWNS[id].by === by);
  /** 头一回画、画到了几处变了：该重画。 */
  const landed = (arg) => bound(G.state, arg.by).filter(G.TownArt.ready).length;
  P.define('station', {
    title: (arg) => (arg.by ? '渡口' : '驿站'),
    sub: (arg) => {
      const ids = bound(G.state, arg.by), far = new Set(ids.map((id) => G.TOWNS[id].hours));
      return `${far.size === 1 ? `单程${span([...far][0])}，` : ''}末班${arg.by ? '船' : '车'} ${G.fmtTime(G.Town.LAST)}`;
    },
    cls: 'trip-sheet',
    render: (arg) => {
      const s = G.state, ids = bound(s, arg.by), now = ids.includes(arg.id) ? arg.id : ids[0];
      arg.landed = landed(arg);
      return `${arg.by ? `<div class="note ship">${G.Boat.here(s) ? '货船正靠着岸。<button class="act alt" data-a="ship">看看它收什么</button>' : G.Boat.next(s)}</div>` : ''}
      ${ids.length === 2 ? `<div class="trips">${G.Town.IDS.filter((id) => ids.includes(id)).map((id) => dest(s, id)).join('')}</div>`      // 正好两处，一眼看得全，不用挑也不用排
        : `<div class="trips tr-big${ids.length > 2 ? ' tr-many' : ''}">${ids.length > 2 ? `<div class="tr-stops">${ids.map((id) => stop(s, id, id === now)).join('')}</div>` : ''}${dest(s, now)}</div>`}
      <div class="note">${G.Sim.staffed(s) ? '厨师和服务员都在，你出门以后，小馆到了饭点照样开门，回来再数钱。' : '厨师和服务员还没请齐，你不在，客人先不进门。请齐了，人在外头也有进账。'}</div>`;
    },
    tick: () => { if (landed(P.cur.arg) !== P.cur.arg.landed) P.redraw(); },
    on: (a, d, arg) => {
      if (a === 'road') return P.open('build', { id: 'road' });
      if (a === 'journal') return G.OutingUI.open(d.id);
      if (a === 'ship') return P.open('boat');
      if (a === 'stop') { arg.id = d.id; return P.redraw(); }
      if (a !== 'go') return;
      P.close();
      G.Town.go(d.id);
      G.UI.refresh();
    },
  });

  // ---------- 回村的车 ----------
  P.define('cart', {
    title: '回村',
    sub: () => `${span(here().hours)}到家`,
    dialog: true,
    render: () => {
      const s = G.state, t = here(), n = G.Town.news(s), got = G.Town.haul(), ids = Object.keys(got), heard = G.Town.heard(s, G.Town.at), todo = [];
      if (heard < 5) todo.push(`口味问了 ${heard}/5`);
      if (!s.known[t.dish]) todo.push(`${t.master.name}的手艺还没学`);
      if (!s.towns[G.Town.at].trade) todo.push('市集上还没买过东西');
      return `<div class="kv"><span>家里</span><b>${n.open ? (n.guests ? `开着门，${n.guests} 位客人` : '开着门，等客人来') : '歇着业'}</b></div>
        ${n.earned ? `<div class="kv"><span>出门以后进账</span><b class="plus">${ico('coin', 's')}+${n.earned}</b></div>` : ''}
        <div class="sec">这一趟带上了</div>${ids.length ? `<div class="grid">${ids.map((it) => P.cell(it, got[it])).join('')}</div>` : '<div class="note">还空着手。水里能叉鱼，市集上能买料。</div>'}
        ${todo.length ? `<div class="note">还没做的：${todo.join('，')}。</div>` : ''}
        <div class="btns">${G.OutingUI.button(G.Town.at)}<button class="act alt" data-a="stay">再逛逛</button><button class="act go" data-a="back">${G.Town.by(G.Town.at).on}</button></div>`;
    },
    on: (a, d) => {
      if (a === 'journal') return G.OutingUI.open(d.id);
      P.close();
      if (a === 'back') G.Town.back();
      G.UI.refresh();
    },
  });

  // ---------- 市集 ----------
  P.define('market', {
    title: () => `${here().name}的市集`,
    sub: () => (G.has(G.state, 'bargain') ? '老主顾半价' : '当地价，比货郎便宜'),
    render: () => {
      const s = G.state, t = here();
      return P.wallet() + Object.keys(t.goods).map((it) => {
        const p = G.Town.price(s, it), max = Math.floor(s.coins / p), dish = G.RECIPES[t.dish].needs[it] ? `做${name(t.dish)}要用，` : '';
        return `<div class="row">${ico(it, 'l')}<div><div class="name">${esc(name(it))} ${P.price(p)}</div><div class="desc">${dish}现有 ${G.Town.have(s, it)}</div></div>
          <div class="acts"><button class="act" data-a="buy" data-id="${it}" data-n="1" ${max < 1 ? 'disabled' : ''}>买 1</button>
          <button class="act alt" data-a="buy" data-id="${it}" data-n="10" ${max < 2 ? 'disabled' : ''}>买 ${Math.max(2, Math.min(10, max))}</button></div></div>`;
      }).join('') + `<div class="note">${s.towns[G.Town.at].trade ? '跟这儿搭上线了，村里的货郎也捎得来，只是贵一半。' : '在这儿买过一回，村里的货郎以后也肯捎，只是贵一半。'}</div>`;
    },
    on: (a, d) => {
      if (a !== 'buy') return;
      if (!G.Town.buy(G.state, d.id, +d.n)) G.UI.toast('金币不够', 'warn');
      P.redraw();
      G.UI.refresh();
    },
  });

  // ---------- 掌勺的 ----------
  P.define('master', {
    title: () => here().master.name,
    sub: () => `${here().name}掌勺的`,
    dialog: true,
    render: (arg) => {
      // got 刚学会的那样；q 下一样；两样都会了就只聊聊
      const s = G.state, t = here(), q = arg.got || G.Town.lesson(s), id = q ? q.dish : t.second.dish, R = G.RECIPES[id];
      const have = G.Town.have(s, t.fish), stars = G.Flavor.total(s, G.Town.at), wait = q && !arg.got && stars < q.star;
      const gift = `${name(Object.keys(R.needs).find((it) => t.goods[it]))} ×${G.Town.LESSON}`;
      return `${speaker(t.master.id, t.master.name, arg.got ? q.done : !q || wait ? t.master.known : q.ask)}
        <div class="row${arg.got ? ' focus' : ''}">${ico(id, 'xl')}<div><div class="name">${esc(R.name)} ${P.price(R.price)} <span class="lv leaf">当地菜</span></div>
          ${things(Object.keys(R.needs))}<div class="desc${arg.got ? ' next' : ''}">${arg.got ? `学会了，回灶台就能做。还送你${gift}` : !q ? '两样手艺都会了' : wait ? `攒够 ${q.star} 星才教。回灶台翻到「改良」，照这儿的口味加料` : `学会了还送你${gift}`}</div>
          ${wait ? `<div class="bar green"><i style="width:${Math.round((100 * stars) / q.star)}%"></i></div>` : ''}</div>${wait ? `<div class="acts"><b class="star-n">${ico('star', 's')}${stars}/${q.star}</b></div>` : ''}</div>
        <div class="btns">${arg.got || !q || wait ? '<button class="act go wide" data-a="ok">好</button>'
          : !q.give ? '<button class="act go wide" data-a="learn">跟着学</button>'
          : have >= q.give ? `<button class="act go wide" data-a="learn">拿 ${q.give} 条${esc(name(t.fish))}换手艺</button>`
          : `<button class="act go wide" data-a="fish">去叉${esc(name(t.fish))} <small>手上 ${have}/${q.give} 条</small></button>`}</div>`;
    },
    on: (a, d, arg) => {
      if (a === 'learn') { const q = G.Town.lesson(G.state); arg.got = G.Town.learn(G.state) === 'ok' ? q : null; if (arg.got && G.Audio) G.Audio.play('perfect'); P.redraw(); G.UI.refresh(); return; }
      P.close();
      if (a === 'fish') P.seek(here().fish);
      G.UI.refresh();
    },
  });

  // ---------- 镇民 ----------
  /** 走到跟前只说一句：重画面板的时候不换词。 */
  const said = (arg) => arg.said || (arg.said = G.Town.talk(G.state, arg.id));
  P.define('folk', {
    title: (arg) => said(arg).name,
    sub: () => here().name,
    dialog: true,
    render: (arg) => {
      const s = G.state, q = said(arg), me = s.towns[G.Town.at], n = G.Town.heard(s, G.Town.at);
      return `${speaker(arg.id, q.name, q.text)}
        ${q.fresh ? `<div class="jot">记进口味本：<span class="taste ${q.axis}"><b>${G.TASTES[q.axis]}</b>${G.MUCH[q.level]}</span></div>` : ''}
        ${q.axis ? `<div class="sec">${here().name}的口味 <small>${n}/5${n < 5 ? '，再问问别人' : '，全问到了'}</small></div>${V.tastes(G.Town.at, me.heard)}` : ''}
        <div class="btns"><button class="act go wide" data-a="ok">${q.axis ? '记下了' : '好'}</button></div>`;
    },
    on: () => { P.close(); G.UI.refresh(); },
  });

  // ---------- 路上的画面和提示 ----------
  let later = [], brought = '';             // 等车停了再说的话；昨晚是从哪儿连夜回来的
  const tell = (text, kind) => { if (later) later.push([text, kind]); else G.UI.toast(text, kind); };
  function stopped() {
    const id = G.Side.due(G.state), list = later;
    if (id) return G.Side.play(id, stopped);             // 支线正好讲到这个镇：先讲，讲完再说别的
    later = null;
    if (list) for (const [text, kind] of list) G.UI.toast(text, kind);
    G.UI.refresh();
  }

  V.init = () => {
    const on = G.Town.hear, toast = G.UI.toast;
    later = null;
    on('town:ride', (e) => { later = []; G.Scenes.play('ride', stopped, e); });
    on('town:arrive', ({ id, first }) => { if (first) tell(`头一回来${G.TOWNS[id].name}。跟镇民聊聊，就知道外地客人爱吃什么`, 'good'); });
    on('town:back', ({ id, how, got }) => {
      const ids = Object.keys(got);
      brought = how === 'night' ? id : '';
      if (how === 'due') tell(`他今晚就到，${id === 'sea' ? '掉头' : G.TOWNS[id].by === 'boat' ? '催着船' : '赶着车'}回来了`, 'good');
      if (ids.length) tell(`这趟带回${ids.map((it) => `${name(it)} ×${got[it]}`).join('、')}，都放好了`, 'good');
    });
    on('home:wake', () => { if (brought) toast(brought === 'sea' ? '昨晚在海上待到半夜，是认着家里那盏灯回来的' : `昨晚太晚了，${G.Town.by(brought).who}连夜把你送回来的`); brought = ''; });
    on('town:heard', ({ id, n }) => { if (n === G.Town.tasters(id).length) toast(`${G.TOWNS[id].name}的口味全问到了。回灶台翻到「改良」，照着加料`, 'good'); });
    on('town:buy', ({ first }) => { if (first) toast('跟市集搭上线了，货郎以后也会捎这儿的料', 'good'); });
  };
})(globalThis.G = globalThis.G || {});
