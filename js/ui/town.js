// 邻镇的界面：驿站（挑去哪、口味本）、回村的车、市集、掌勺的、镇民说话；坐车那几秒的画面；镇上的提示。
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
  P.define('station', {
    title: '驿站',
    sub: () => `单程半个钟头，末班车 ${G.fmtTime(G.Town.LAST)}`,
    cls: 'trip-sheet',
    render: () => {
      const s = G.state;
      return `<div class="trips">${G.Town.IDS.map((id) => {
        const t = G.TOWNS[id], me = s.towns[id], shut = s.buildings.road < t.road, here = G.TownArt.here(id), why = G.Town.why(s, id) || (here ? '' : '车夫在套车，稍等一下');
        return `<div class="dest${shut ? ' shut' : ''}">
          <img class="view" src="${here ? url('card:' + id, () => G.RideArt.card(id)) : url('card', () => G.Px.make(176, 88))}" alt="" draggable="false">
          <div class="where"><b>${t.name}</b><span class="lv${me.been ? '' : ' off'}">${me.been ? `去过 ${me.been} 回` : '没去过'}</span>${me.been ? `<span class="star-n">${ico('star', 's')}${G.Flavor.total(s, id)}</span>` : ''}${s.branch[id] ? '<span class="lv leaf">开着分店</span>' : ''}</div>
          <p>${t.desc}</p>
          ${things(goodsOf(t).concat([t.dish, t.second.dish].filter((q) => s.known[q])))}
          ${me.been ? `<div class="sec">口味本 <small>${G.Town.heard(s, id)}/5</small></div>${V.tastes(id, me.heard)}${G.OutingUI.button(id)}` : ''}
          ${shut ? `<div class="note warn">${why}</div><button class="act alt wide" data-a="road">去看东山路</button>`
            : `${why ? `<div class="note warn">${why}</div>` : ''}<button class="act go wide" data-a="go" data-id="${id}" ${why ? 'disabled' : ''}>坐车去</button>`}
        </div>`;
      }).join('')}</div>
      <div class="note">${G.Sim.staffed(s) ? '厨师和服务员都在，你出门以后，小馆到了饭点照样开门，回来再数钱。' : '厨师和服务员还没请齐，你不在，客人先不进门。请齐了，人在外头也有进账。'}</div>`;
    },
    on: (a, d) => {
      if (a === 'road') return P.open('build', { id: 'road' });
      if (a === 'journal') return G.OutingUI.open(d.id);
      if (a !== 'go') return;
      P.close();
      G.Town.go(d.id);
      G.UI.refresh();
    },
  });

  // ---------- 回村的车 ----------
  P.define('cart', {
    title: '回村',
    sub: '半个钟头到家',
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
        <div class="btns">${G.OutingUI.button(G.Town.at)}<button class="act alt" data-a="stay">再逛逛</button><button class="act go" data-a="back">上车</button></div>`;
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
    G.bus.on('late:in', () => { if (P.current() === 'station') P.redraw(); });      // 外镇的画到了，车也套好了
    on('town:ride', (e) => { later = []; G.Scenes.play('ride', stopped, e); });
    on('town:arrive', ({ id, first }) => { if (first) tell(`头一回来${G.TOWNS[id].name}。跟镇民聊聊，就知道外地客人爱吃什么`, 'good'); });
    on('town:back', ({ id, how, got }) => {
      const ids = Object.keys(got);
      brought = how === 'night' ? id : '';
      if (how === 'due') tell(id === 'sea' ? '他今晚就到，掉头回来了' : '他今晚就到，赶着车回来了', 'good');
      if (ids.length) tell(`这趟带回${ids.map((it) => `${name(it)} ×${got[it]}`).join('、')}，都放好了`, 'good');
    });
    on('home:wake', () => { if (brought) toast(brought === 'sea' ? '昨晚在海上待到半夜，是认着家里那盏灯回来的' : '昨晚太晚了，车夫连夜把你送回来的'); brought = ''; });
    on('town:heard', ({ id, n }) => { if (n === G.Town.tasters(id).length) toast(`${G.TOWNS[id].name}的口味全问到了。回灶台翻到「改良」，照着加料`, 'good'); });
    on('town:buy', ({ first }) => { if (first) toast('跟市集搭上线了，货郎以后也会捎这儿的料', 'good'); });
  };
})(globalThis.G = globalThis.G || {});
