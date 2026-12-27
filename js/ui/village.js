// 村里办事的几块：建造、客栈、货郎、货船、居民。规则在 village/ 和 places/inn.js。
(function (G) {
  'use strict';

  const P = G.Panels, { ico, esc } = G.UI, { itemName, price, kv, seg, wallet } = P;

  // ---------- 建造 ----------
  /** 游戏小时换成玩家等得到的时间。 */
  function realTime(hours) {
    const t = Math.max(1, Math.ceil(hours * G.SEC_PER_HOUR));
    return t >= 90 ? `${Math.round(t / 60)} 分钟` : `${t} 秒`;
  }

  // 建造面板分三页；小屋、工棚、民居在「村子」那页
  const BUILD_TABS = { inn: ['小馆', ['restaurant', 'inn', 'stove'].concat(G.STORE_IDS)], gear: ['渔具和机器', ['workshop', 'traps', 'wheel', 'net', 'lumber', 'quarry', 'line']], town: ['村子', ['cottage', 'yard', 'bazaar', 'bath', 'road', 'garden', 'pier', 'dock', 'trawler'].concat(G.HOUSE_IDS)] };
  const tabOf = (id) => Object.keys(BUILD_TABS).find((k) => BUILD_TABS[k][1].includes(id));

  /** 自己会动的机器：箱里有什么、让它捞什么。运输线：货郎专线开不开。 */
  function machineHtml(s, id) {
    const A = G.Auto, lv = s.buildings[id];
    if (!lv) return '';
    if (id === 'inn') return `<div class="gearline"><span>住着 ${s.inn.rooms.filter((r) => r.st === 'in').length} 位，今天进账 ${s.daily.inn}</span><button class="act alt" data-a="inn">看客房</button></div>`;
    if (id === 'bath') return `<div class="gearline"><span>${s.bath.day ? `今天来了 ${s.daily.bath.got.reduce((n, q) => n + q.n, 0)} 位，进账 ${G.Bath.today(s)}` : '还没起名字'}</span><button class="act alt" data-a="bath">${s.bath.day ? '看看池子' : '起个名字'}</button></div>`;
    if (id === 'yard') return `<div class="gearline"><span>在岗的工匠 ${G.Residents.count(s, 'builder')}/${G.Residents.max(s, 'builder')}</span>${G.Residents.openings(s).includes('builder') ? '<button class="act alt" data-a="people">去雇工匠</button>' : ''}</div>`;
    if (id === 'trawler') return `<div class="gearline"><span>船工 ${G.Residents.count(s, 'sailor')}/${G.Residents.max(s, 'sailor')}</span>${G.Residents.openings(s).includes('sailor') ? '<button class="act alt" data-a="people">去请船工</button>' : ''}<button class="act alt" data-a="crew">派差事</button></div>`;
    if (id === 'line') return lv >= 4 ? `<div class="gearline"><span>货郎专线</span>${seg('buy', [[1, '自动补货'], [0, '停']], s.auto.buy ? 1 : 0)}</div>` : '';
    if (!A.IDS.includes(id)) return '';
    const box = A.box(s, id), pool = A.pool(s, id);
    const inside = Object.keys(box).map((it) => `<span class="need">${ico(it, 's')}${box[it]}</span>`).join('');
    return `<div class="gearline"><span>箱子 ${A.count(s, id)}/${A.cap(s, id)}</span><span class="needs">${inside || '空的'}</span></div>
      ${pool.length > 1 ? `<div class="gearline"><span>捞什么</span><div class="pool">${pool.map((it) => `<button data-a="pool" data-id="${it}" class="${s.auto.off[it] ? 'off' : ''}" aria-pressed="${!s.auto.off[it]}" aria-label="${esc(itemName(it))}">${ico(it)}</button>`).join('')}</div></div>` : ''}`;
  }

  function buildRow(id, focus) {
    const s = G.state, B = G.Building;
    const lv = B.level(s, id);
    const cost = B.nextCost(s, id);
    const site = B.site(s, id);
    const can = B.canUpgrade(s, id);
    let info = '';
    const more = id === 'traps';                                           // 本来就有一只，盖的是「再添一只」
    if (lv > 0 || more) info += `<div class="desc">现在：${esc(more ? `一共 ${lv + 1} 只` : G.buildingEffect(id, lv, true))}</div>`;
    if (cost) info += `<div class="desc next">${more ? '添了以后' : lv > 0 ? '升级后' : '建好后'}：${esc(G.buildingEffect(id, lv + 1))}</div>`;
    let act = '';
    if (site) {
      const rush = B.rushCost(s, id);
      info += `<div class="bar"><i style="width:${Math.round(B.progress(s, id) * 100)}%"></i></div><div class="desc">施工中，还要 ${realTime(site.hoursLeft)}</div>`;
      act = `<button class="act go" data-a="rush" data-id="${id}" ${s.coins < rush ? 'disabled' : ''}>加急 ${ico('coin', 's')}${rush}</button>`;
    } else if (!cost) {
      act = '<span class="maxed">满级</span>';
    } else {
      info += `<div class="needs">${P.costHtml(cost)}<span class="need">${ico('sun', 's')}${realTime(cost.hours)}</span></div>`;
      for (const r of can.reasons) {
        if (['restaurant', 'houses', 'served', 'need'].includes(r.code)) info += `<div class="desc warn">${esc(r.text)}</div>`;
        if (r.code === 'story' || r.code === 'used') info += `<div class="desc wait">${ico(r.code === 'story' ? 'chat' : 'clock', 's')}<span>${G.UI.phrases(r.text)}</span></div>`;
        if (r.code === 'gate') info += `<div class="desc wait gate">${ico('clock', 's')}<span><b>第 ${G.Gate.day(id, lv + 1)} 天起</b> ${G.UI.phrases(r.text)}</span></div>`;
      }
      act = `<button class="act${lv > 0 && !focus ? '' : ' go'}" data-a="build" data-id="${id}" ${can.ok ? '' : 'disabled'}>${more ? '添一只' : lv > 0 ? '升级' : '建造'}</button>`;
    }
    info += machineHtml(s, id);
    return `<div class="row build${focus ? ' focus' : ''}">
      <img class="pic" src="${G.Objects.previewUrl(id, lv + (site ? 1 : 0))}" alt="" draggable="false">
      <div><div class="name">${esc(G.buildingName(id))} <span class="lv${lv > 0 || more ? '' : ' off'}">${more ? lv + 1 + ' 只' : lv > 0 ? lv + ' 级' : '未建'}</span></div>${info}</div>
      <div class="acts">${act}</div></div>`;
  }

  /** 工匠都忙着：说清怎么能再多盖一处，能去办的给个按钮。 */
  function crewNote(s) {
    const B = G.Building;
    if (s.sites.length < B.crews(s)) return '';
    const hire = G.Residents.openings(s).includes('builder') && s.residents.length, yard = !B.site(s, 'yard') && s.buildings.yard < 2 && !hire && s.buildings.restaurant >= G.BUILDINGS.yard.reqRestaurant;
    return `<div class="crewnote">${ico('hammer')}<span>${G.UI.phrases(`工匠都忙着。${B.crewTip(s)}`)}</span>${hire ? '<button class="act alt" data-a="people">去雇工匠</button>' : yard ? '<button class="act alt" data-a="yard">看看工棚</button>' : ''}</div>`;
  }

  P.define('build', {
    title: '建造',
    sub: () => { const s = G.state, n = G.Building.crews(s); return s.sites.length ? `${s.sites.map((c) => G.buildingName(c.id)).join('、')}施工中` : n > 1 ? `能同时盖 ${n} 处` : '一次只能盖一处'; },
    render: (arg) => {
      const s = G.state;
      const focus = arg && arg.id && G.BUILDING_IDS.includes(arg.id) ? arg.id : null;
      const sites = s.sites.map((c) => c.id);
      const empty = (ids) => ids.find((id) => !s.buildings[id] && !sites.includes(id)), lots = [empty(G.HOUSE_IDS), empty(G.STORE_IDS)];
      P.cur.tab = P.cur.tab || tabOf(focus || sites[0] || G.Sim.upgrade() || 'restaurant');
      // 正盖着的几处总在最上面；没盖的民居、仓库各只列一处，免得列表太长
      const top = [...sites, tabOf(focus) === P.cur.tab && focus].filter((id, i, a) => id && a.indexOf(id) === i);
      const ids = BUILD_TABS[P.cur.tab][1].filter((id) => !top.includes(id) && (!(G.HOUSE_IDS.includes(id) || G.STORE_IDS.includes(id)) || s.buildings[id] > 0 || lots.includes(id))), built = (id) => (G.Building.nextCost(s, id) ? 0 : 1);
      ids.sort((a, b) => built(a) - built(b));                                 // 盖到顶的沉到底下，还能动手的在上头
      const tabs = Object.keys(BUILD_TABS).map((k) => {
        const hot = BUILD_TABS[k][1].some((id) => G.Building.canUpgrade(s, id).ok);
        return `<button data-a="tab" data-id="${k}" class="${k === P.cur.tab ? 'selected' : ''}">${BUILD_TABS[k][0]}${hot ? '<i class="hot"></i>' : ''}</button>`;
      }).join('');
      const row = (id) => buildRow(id, id === focus);
      return `<div class="filters top-tabs">${tabs}</div>${wallet()}${sites.map(row).join('')}${crewNote(s)}${top.filter((id) => !sites.includes(id)).concat(ids).map(row).join('')}`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'tab') { P.cur.tab = d.id; P.cur.body.scrollTop = 0; P.redraw(); return; }
      if (a === 'pool') { G.Auto.toggle(s, d.id); P.redraw(); return; }
      if (a === 'inn' || a === 'crew') { P.open(a); return; }
      if (a === 'bath') { P.open(s.bath.day ? 'bath' : 'bathname'); return; }
      if (a === 'people') { P.open('people'); return; }
      if (a === 'yard') { P.open('build', { id: 'yard' }); return; }
      if (a === 'buy') { s.auto.buy = d.v === '1'; P.redraw(); return; }
      if (a === 'rush') { if (G.Building.rush(s, d.id)) P.close(); else P.redraw(); G.UI.refresh(); return; }
      if (a !== 'build') return;
      const cost = G.Building.nextCost(s, d.id);
      if (!G.Building.start(s, d.id)) { P.redraw(); return; }
      P.close();
      G.UI.toast(`${G.buildingName(d.id)}开工了，要 ${realTime(cost.hours)}`, 'good');
      G.UI.refresh();
    },
  });

  // ---------- 客栈 ----------
  const ROOM = { free: '空着，等客人来', in: '住着客人', dirty: '客人走了，床还没铺' };
  const WANT = { water: '想要壶热水', dish: '想吃口热的' };
  const LAMP = { free: 'key', in: 'bed', dirty: 'bed' };
  P.define('inn', {
    title: '客栈',
    sub: () => `${G.Inn.count(G.state)} 间客房，一晚 ${G.Inn.price(G.state)} 金币`,
    render: () => {
      const s = G.state, I = G.Inn, page = G.Residents.count(s, 'page') > 0;
      const rooms = s.inn.rooms.map((r, i) => {
        const need = I.need(s, i), ok = !need || I.todo(s).find((q) => q.room === i).ok;
        const act = !need ? '' : page ? '<span class="maxed">小二去办</span>' : `<button class="act go" data-a="room" data-i="${i}">${need}</button>`;
        return `<div class="row">${ico(r.ask === 'water' ? 'kettle' : r.ask ? 'tray' : LAMP[r.st], 'l')}
          <div><div class="name">${I.NAMES[i]}${i === 4 ? ' <span class="lv">上房</span>' : ''}${r.town ? ` <span class="lv leaf">${G.TOWNS[r.town].name}来的</span>` : ''}</div>
          <div class="desc${need && !ok ? ' warn' : ''}">${r.ask ? WANT[r.ask] + (ok ? '' : '，出餐台上还没有现成的菜') : ROOM[r.st]}</div></div><div class="acts">${act}</div></div>`;
      }).join('');
      const notes = s.inn.notes.map((n) => `<div class="when"><b>第 ${n.day} 天</b>${ico('scroll')}<span>${esc(n.text)}</span></div>`).join('');
      return `<div class="duo"><div>${rooms}
        <div class="note">傍晚 5 点起有人来投宿，第二天早上退房付钱。要的东西送到了，房钱多两成半。${page ? '' : '忙不过来，就在「居民」里请一位小二，送水、送菜、铺床都归他。'}</div></div>
        <div>${kv('今天进账', `${ico('coin', 's')}+${s.daily.inn}`, 'plus')}${kv('一共住过', `${s.inn.stays} 位`)}
        <div class="sec">留言簿</div>${notes || '<div class="note">还没人留言。</div>'}</div></div>
        <div class="btns"><button class="act alt" data-a="build">加盖客房</button></div>`;
    },
    on: (a, d) => {
      if (a === 'build') return P.open('build', { id: 'inn' });
      if (a !== 'room') return;
      P.close();
      G.Sim.toRoom(+d.i);
    },
  });

  // ---------- 货郎 ----------
  /** 摊子最上头那块牌子：这几天的节气菜。冬至羊肉汤挂红底的大牌子。 */
  function termRow(s) {
    const id = G.Terms.near(s)[0];
    if (!id) return '';
    const off = G.Terms.off(s, id), big = id === 'lamb_soup', day = off === 0 ? `今天${G.Year.term(s)}` : off === 1 ? `明天${G.Year.term(s, s.day + 1)}` : `昨天${G.Year.term(s, s.day - 1)}`;
    return `<div class="row term-row${big ? ' grand' : ''}">${ico(id, big ? 'xl' : 'l')}
      <div><div class="name">${G.UI.phrases(`${day}，${big ? '家家喝羊肉汤' : `${off < 0 ? '还能吃' : '该吃'}${itemName(id)}`}`)} ${price(G.menuPrice(s, id))}</div>
      <div class="desc">${G.UI.phrases(`${off === 0 ? '今天卖贵一半，客人抢着点。' : ''}要${Object.keys(G.RECIPES[id].needs).map(itemName).join('、')}。`)}</div></div>
      <div class="acts"><button class="act alt" data-a="terms">食单</button></div></div>`;
  }
  /** 少买、多买两个按钮：钱不够、货不够，就写买得到的数；两个一样多就只留一个。each 给了就写上一共多少钱。 */
  const pair = (item, [few, many], max, each) => {
    const a = Math.max(1, Math.min(few, max)), b = Math.max(2, Math.min(many, max));
    return (a === b ? [a] : [a, b]).map((n, i) => `<button class="act${i ? ' alt' : ''}" data-a="buy" data-id="${item}" data-n="${n}" ${max < n ? 'disabled' : ''}>买 ${n}${each && max >= n ? `<small>${n * each} 金币</small>` : ''}</button>`).join('');
  };
  P.define('shop', {
    title: '货郎',
    sub: () => (G.has(G.state, 'bargain') ? '老主顾半价，木石一车也多一倍' : '平价的木石每天一车，再要就贵'),
    render: () => {
      const s = G.state, B = G.Building;
      let h = wallet() + termRow(s);
      for (const item of B.shopList(s)) {
        const heavy = item === 'wood' || item === 'stone';
        const max = B.shopMax(s, item);
        const have = heavy ? s[item] : s.inv[item] || 0;
        const left = B.shopLeft(s, item), cart = B.cart(s, item), limited = left < Infinity;
        const name = heavy ? (item === 'wood' ? '木头' : '石头') : itemName(item);
        const eat = !heavy && G.ITEMS[item].term && G.Terms.near(s).find((id) => G.RECIPES[id].needs[item]);
        h += `<div class="row">${ico(item, 'l')}
          <div><div class="name">${esc(name)} ${price(B.price(s, item))} ${item === G.Forage.item(s) ? '<span class="lv leaf">时令</span>' : eat ? `<span class="lv ${G.Terms.off(s, eat) === 0 ? 'red' : 'leaf'}">${G.Year.TERMS[G.RECIPES[eat].term - 1]}</span>` : item === 'flour' || item === 'sugar' ? '<span class="lv leaf">应节</span>' : cart ? '<span class="lv red">调来的</span>' : ''}</div>
          <div class="desc">现有 ${have}${limited && left ? `，${!heavy ? '今天' : cart ? '' : '平价的'}还剩 ${left}` : ''}</div></div>
          <div class="acts">
            ${!left ? '<button class="act" disabled>卖完了</button>' : limited ? pair(item, [10, Infinity], max, B.price(s, item)) : pair(item, [1, 10], max)}
          </div></div>`;
      }
      return h;
    },
    on: (a, d) => {
      if (a === 'terms') P.open('terms');
      if (a !== 'buy') return;
      const s = G.state;
      const n = G.Building.shopBuy(s, d.id, +d.n);
      if (!n) G.UI.toast(G.Building.shopLeft(s, d.id) <= 0 ? '今天卖完了，明天再来' : '金币不够', 'warn');
      P.redraw();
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
  /** 船家捎来的种子，一天一包。 */
  function seedRow(s) {
    const o = G.Farm.offer(s), c = o && G.Farm.CROPS[o.id];
    return !o ? '' : `<div class="row">${ico(c.item, 'l')}<div><div class="name">${c.name}种子 ${price(o.coins)} <span class="lv leaf">番邦来的</span></div><div class="desc">买一回，往后随便种</div></div>
      <div class="acts"><button class="act go" data-a="seed" ${s.coins < o.coins ? 'disabled' : ''}>买下</button></div></div>`;
  }
  P.define('boat', {
    title: '货船',
    sub: () => `${G.Boat.TO}:00 开走`,
    onOpen: () => { G.state.flags.boat = true; },
    render: () => {
      const s = G.state, list = s.daily.boat.list;
      return `${wallet()}<div class="note">船家拿木头、石头和金币换鱼。三箱都装上，再给 ${G.Boat.fullPay(s)} 金币。</div>
        ${list.map((o, i) => crateRow(s, o, i)).join('')}${seedRow(s)}
        <div class="note">装满过 ${s.boat.loads} 船，再装满 ${G.Boat.EVERY - (s.boat.loads % G.Boat.EVERY)} 船就送一${G.Perks.room(s) ? '次锦囊' : '支签'}。</div>`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'seek') return P.seek(d.id);
      if (a === 'seed') { if (G.Farm.buySeed(s)) { P.redraw(); G.UI.refresh(); } return; }
      if (a === 'swap') { if (G.Boat.swap(s, +d.i)) P.redraw(); return; }
      if (a !== 'give' || !G.Boat.deliver(s, +d.i)) return;
      if (G.Boat.here(s)) P.redraw(); else P.close();        // 三箱都齐，船就开走了
      G.UI.refresh();
    },
  });

  // ---------- 居民 ----------
  const houseOf = (r) => G.buildingName(r.house);
  /** 现在有哪些岗位：小二要先有客栈。 */
  const jobList = (s) => G.JOB_ORDER.filter((id) => G.Residents.known(s, id));

  /** 居民面板里的「今天」：带回来的、做的，一样样列出来。 */
  function doings(s, r) {
    const w = G.Residents.work(s, r), chip = (id, n) => `<span>${ico(id, 's')}${n}</span>`;
    const list = (o) => Object.keys(o).sort((a, b) => o[b] - o[a]);
    let h = list(w.got).map((it) => chip(it, w.got[it])).join('') + list(w.cook).slice(0, 6).map((id) => chip(id, w.cook[id])).join('');
    if (w.serve) h += `<span>端了 ${w.serve} 盘</span>`;
    if (w.room) h += `<span>客房 ${w.room} 趟</span>`;
    if (w.hit) h += `<span>工地敲了 ${w.hit} 下</span>`;
    if (w.bath) h += `<span>照看了 ${w.bath} 位</span>`;
    if (w.shoo) h += `<span>赶了 ${w.shoo} 只麻雀</span>`;
    return h ? `<div class="did"><i>今天</i>${h}</div>` : r.job ? '<div class="did none"><i>今天</i><span>还没忙出成果</span></div>' : '';
  }
  /** 手艺好了有什么用，按岗位说。 */
  const SKILL = { fisher: '抓鱼快两成半，老师傅抓得住金鳟', laborer: '干活快两成半', farmer: '干活快两成半，赶麻雀跑得更快', chef: '灶上熟得快一成', waiter: '走路快一成，老师傅一趟端两盘', page: '走路快一成', bather: '药拿对的多一成，蛋也捞得更准', builder: '几处工地的工期都短半成', sailor: '一趟多挣一成多' };

  /** 这一位能去的岗位，一排按钮。 */
  function jobsOf(s, r) {
    const Rs = G.Residents, list = jobList(s), n = list.length + 1;                // 加上「歇着」
    let jobs = `<button class="job${r.job ? '' : ' on'}" data-a="job" data-id="${r.id}" data-job="">歇着</button>`;
    for (const id of list) {
      const have = Rs.count(s, id), no = r.job === id ? '' : have >= Rs.max(s, id) ? '满了' : G.Gate.short(s, id, have + 1);
      jobs += `<button class="job${r.job === id ? ' on' : ''}" data-a="job" data-id="${r.id}" data-job="${id}" ${no ? 'disabled' : ''}>${esc(G.JOBS[id].name)}<small>${no || ico('coin', 's') + Rs.wage(s, r, id)}</small></button>`;
    }
    return `<div class="jobs" style="--jobs:${n > 7 ? Math.ceil(n / 2) : n};--jobs-slim:${n > 5 ? Math.ceil(n / 2) : n}">${jobs}</div>`;
  }
  /** 上头一排岗位：各请了几位、还缺不缺，点一下只看这一岗。 */
  function postsOf(s) {
    const Rs = G.Residents, open = Rs.openings(s), idle = s.residents.filter((r) => !r.job).length;
    const chip = (id, name, n, short) => `<button class="post${(P.cur.post || '') === id ? ' on' : ''}${short ? ' short' : ''}" data-a="post" data-job="${id}">${name}<b>${n}</b></button>`;
    return `<div class="posts">${chip('', '全部', s.residents.length)}${chip('idle', '闲着', idle)}${jobList(s).map((id) => chip(id, esc(G.JOBS[id].name), `${Rs.count(s, id)}/${Rs.max(s, id)}`, open.includes(id))).join('')}</div>`;
  }
  /** 谁排在前头：闲着的，再按岗位。面板开着的时候次序不动，免得刚点过的人跑了。 */
  function roster(s) {
    const at = (r) => (r.job ? G.JOB_ORDER.indexOf(r.job) : -1);
    const ids = P.cur.ids || (P.cur.ids = s.residents.slice().sort((a, b) => at(a) - at(b)).map((r) => r.id));
    return s.residents.slice().sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  }

  /** want：正缺这个岗位，闲着的只给一个「来当」的按钮。 */
  function personRow(r, focus, want) {
    const s = G.state, Rs = G.Residents, cost = Rs.trainCost(r, s);
    // 闲着的摊开岗位等着派活；上着班的、岗位都满了的，点一下再摊开
    const job = r.job ? G.JOBS[r.job] : null, open = !want && (focus || P.cur.swap === r.id || (!job && (s.residents.length < 6 || Rs.openings(s).length > 0)));
    return `<div class="person${focus ? ' focus' : ''}">
      <div class="who">
        <img class="face" src="${P.face(r)}" alt="" draggable="false">
        <div><div class="name">${esc(r.name)} <span class="lv${job ? '' : ' off'}">${job ? esc(job.name) : '没上班'}</span><span class="rank r${Rs.skill(r)}">${G.SKILLS[Rs.skill(r)].name}</span></div>
        <div class="desc">住在${esc(houseOf(r))} · ${esc(Rs.status(s, r))}</div></div>
        <div class="mine">${want ? `<button class="act go train" data-a="job" data-id="${r.id}" data-job="${want}">来当${esc(G.JOBS[want].name)}<small>${ico('coin', 's')}${Rs.wage(s, r, want)}</small></button>` : open ? '' : `<button class="act alt swap" data-a="swap" data-id="${r.id}">${job ? '换岗' : '派活'}</button>`}
        ${job ? (cost ? `<button class="act alt train" data-a="train" data-id="${r.id}" ${s.coins < cost ? 'disabled' : ''}>练手艺<small>${ico('coin', 's')}${cost}</small></button>` : '<span class="train done">手艺到顶了</span>') : ''}</div>
      </div>
      ${doings(s, r)}
      ${open ? jobsOf(s, r) : ''}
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
      const all = roster(s), post = P.cur.post || '', idle = all.filter((r) => !r.job);
      const list = post === 'idle' ? idle : post ? all.filter((r) => r.job === post) : focus ? [focus].concat(all.filter((r) => r !== focus)) : all;
      let h = postsOf(s);
      const bill = G.Residents.wageBill(s);
      if (bill > s.coins) h += `<div class="note warn">现在的金币不够发今天的工资（${bill}）。睡觉时发不出工资的人，明天就不来上班了。</div>`;
      if (!G.Residents.openings(s).length && !s.residents.some((r) => r.job)) h += `<div class="note">${G.UI.phrases(G.Gate.why(s, 'waiter', 1))}。</div>`;
      h += list.map((r) => personRow(r, r === focus)).join('');
      if (post && post !== 'idle' && G.Residents.openings(s).includes(post)) h += `<div class="sec">还缺一位${esc(G.JOBS[post].name)} <small>${idle.length ? '闲着的，点一下就来' : '人都有活儿了，盖了民居才有新的人来'}</small></div>${idle.map((r) => personRow(r, false, post)).join('')}`;
      else if (!list.length) h += `<div class="empty">${post === 'idle' ? '人人都有活儿。' : G.UI.phrases(G.Gate.why(s, post, 1) || '这一岗还空着')}</div>`;
      h += `<div class="sec">练手艺 <small>${G.SKILLS.slice(1).map((q) => q.name).join('、')}，一级比一级强，工钱也一级比一级高</small></div>`;
      h += '<div class="legend">' + jobList(s).map((id) => `<b>${esc(G.JOBS[id].name)}</b><span>每级${SKILL[id]}</span>`).join('') + '</div>';
      h += '<div class="sec">岗位 <small>工资每天睡觉时发</small></div>';
      const wait = (id) => { const n = G.Residents.count(s, id), why = n < G.Residents.max(s, id) && G.Gate.why(s, id, n + 1); return why ? `<em class="gate">${ico('clock', 's')}<span>${G.UI.phrases(why)}</span></em>` : ''; };
      h += '<div class="legend">' + jobList(s).map((id) => `<b>${esc(G.JOBS[id].name)}</b><span>${esc(G.JOBS[id].desc)}${wait(id)}</span>`).join('') + '</div>';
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
      if (a === 'post') { P.cur.post = d.job; P.cur.swap = 0; P.cur.body.scrollTop = 0; P.redraw(); return; }
      if (a === 'swap') { P.cur.swap = +d.id; P.redraw(); return; }
      if (a === 'train') {
        if (G.Residents.train(s, +d.id)) { P.redraw(); G.UI.refresh(); }
        return;
      }
      if (a !== 'job') return;
      const r = s.residents.find((x) => x.id === +d.id);
      if (!r) return;
      const job = d.job || null;
      if (r.job === job) return;
      if (!G.Residents.assign(s, r.id, job)) { G.UI.toast(G.Gate.why(s, job, G.Residents.count(s, job) + 1) || '这个岗位满了', 'warn'); P.redraw(); return; }
      G.UI.toast(job ? `${r.name}去当${G.JOBS[job].name}了` : `${r.name}歇着了`, job ? 'good' : '');
      P.redraw();
      G.UI.refresh();
    },
  });
})(globalThis.G = globalThis.G || {});
