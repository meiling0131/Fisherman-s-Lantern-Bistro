// 灶台上的「改良」页：挑镇、挑菜，五味各一行，左边减、右边加，重料一份顶两份；配好了请那边来的客人尝一口。规则在 shop/flavor.js。
// 还有镇上那间铺子（分店）的面板，和外地客人吃过以后的提示。
(function (G) {
  'use strict';

  const V = (G.FlavorUI = {});
  const F = G.Flavor, P = G.Panels, { ico, esc } = G.UI, name = P.itemName;
  const AXES = Object.keys(G.TASTES), PIPS = 5;
  const stars = (n, cls) => `<span class="fl-stars ${cls || ''}">${[1, 2, 3].map((i) => ico(i <= n ? 'star' : 'starOff', 's')).join('')}</span>`;
  V.stars = stars;
  const SEAL = '<span class="fl-seal">正好</span>';
  const what = (it) => Object.keys(F.ADDS[it]).map((k) => `${G.TASTES[k]}+${F.ADDS[it][k]}`).join(' ');

  let me = null;                       // 这一页的样子：{ town, dish, way 眼下的方子 { add, cut }, res, seed, order }，关了灶台再开还记得
  const raw = () => ({ add: [], cut: {} });
  const faces = {};
  const face = (town, seed) => faces[town + seed] || (faces[town + seed] = G.Sprites.char(G.TownArt.stranger(town, seed)).down[0].toDataURL());

  /** 菜怎么排：料齐、还没拼准的在前。开这一页的时候排一次，免得点着点着位置变了。 */
  function sorted(s, town) {
    const rank = (id) => (G.hasItems(s, G.RECIPES[id].needs) ? 0 : 2) + (F.exact(s, town, id) ? 1 : 0);
    return F.dishes(s, town).map((id, i) => [rank(id), i, id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]);
  }
  function pickTown(s, town) { me = { town, dish: '', way: raw(), res: null, seed: 1 + Math.floor(Math.random() * 900), order: sorted(s, town) }; pickDish(s, me.order[0]); }
  /** 打开灶台的时候：上回说的话收起来，菜重新排一遍；挑的是哪个镇还记着。换了一局也从这里重来。 */
  V.reset = () => { if (me) { me.res = null; me.order = []; } };
  function pickDish(s, id) { const q = s.flavor[me.town][id]; me.dish = id; me.way = q ? { add: q.add.slice(), cut: Object.assign({}, q.cut) } : raw(); me.res = null; }
  /** 接着改哪一道：从眼下这道往后数，头一道还没拼准的，料齐的先来；都拼准了是空串。 */
  function follow(s) {
    const at = me.order.indexOf(me.dish), rest = me.order.slice(at + 1).concat(me.order.slice(0, at)).filter((id) => !F.exact(s, me.town, id));
    return rest.find((id) => G.hasItems(s, G.RECIPES[id].needs)) || rest[0] || '';
  }

  // ---------- 改良页 ----------

  const mixed = () => F.mix(me.dish, me.way.add, me.way.cut), used = (it) => me.way.add.reduce((n, q) => n + (q === it ? 1 : 0), 0);
  /** 这样料除了做菜的、已经放进去的，手上还剩几份。 */
  const spare = (s, it) => (s.inv[it] || 0) - (G.RECIPES[me.dish].needs[it] || 0) - used(it);
  const cost = (s, it) => ico('coin', 's') + G.Building.price(s, it);
  /** 五味，一味一行：减、现在几格、加一份单料、还差多少。小三角指着那边的口味。 */
  function bars(s) {
    const base = F.base(me.dish), now = mixed(), t = G.TOWNS[me.town], heard = s.towns[me.town].heard;
    return `<div class="fl-bars">${AXES.map((k) => {
      const want = t.taste[k], known = heard[k], d = now[k] - want, hit = known && !d, kept = base[k] - (me.way.cut[k] || 0), it = F.ONE[k], n = spare(s, it), say = G.TASTES[k];
      let pips = '';
      for (let i = 1; i <= PIPS; i++) pips += `<i class="${i <= kept ? 'on' : i <= now[k] ? 'add' : i <= base[k] ? 'cut' : ''}${known && i === want ? ' want' : ''}"></i>`;
      return `<div class="fl-bar ${k}${hit ? ' hit' : ''}"><b>${say}</b>
        <button class="fl-less" data-a="fl-less" data-id="${k}" aria-label="${say}味减一格" ${F.less(me.dish, me.way, k) ? '' : 'disabled'}>−</button><span class="fl-pips">${pips}</span>
        <button class="fl-plus" data-a="fl-more" data-id="${k}" aria-label="${say}味加一格，放一份${name(it)}" ${F.more(me.dish, me.way, k) ? '' : 'disabled'}>${ico(it)}<i>＋</i>${me.way.cut[k] ? '' : `<small>${n > 0 ? n : cost(s, it)}</small>`}</button>
        <em>${!known ? '？' : hit ? '正好' : d > 0 ? (want ? `多 ${d}` : '不要') : `差 ${-d}`}</em></div>`;
    }).join('')}</div>`;
  }
  /** 底下那一排：从头来、照口味一把放好。口味还没摸透的，说还差什么。 */
  function tools(s) {
    const h = F.hand(s, me.town), dirty = me.way.add.length || Object.keys(me.way.cut).length, ready = !F.gap(me.town, mixed());
    const tip = h.heard < AXES.length ? `还有 ${AXES.length - h.heard} 样口味没打听到` : `再拼准 ${h.need - h.exact} 道，往后一把就放好`;
    return `<div class="fl-tools"><button class="act alt" data-a="fl-clear" ${dirty ? '' : 'disabled'}>从头来</button>${!h.ok ? `<small>${tip}</small>` : ready ? `<small>拼准了 ${h.exact} 道</small>` : `<button class="act go" data-a="fl-match">照口味放</button>`}</div>`;
  }
  /** 重料，一份顶两份。角上是放了几份 | 手上有几份 | 货郎卖多少钱；放进去会过头的、手上没有又没处买的发暗。 */
  function adds(s) {
    return `<div class="fl-adds">${F.RICH.map((it) => {
      const n = used(it), have = spare(s, it), sold = G.Building.shopLeft(s, it) > 0, fits = F.pour(me.dish, me.way, it);
      return `<button class="cell${n ? ' on' : ''}${fits && (have > 0 || sold) ? '' : ' dim'}" data-a="fl-add" data-id="${it}">${ico(it)}<span class="n">${n ? `×${n}` : have > 0 ? have : sold ? cost(s, it) : ''}</span><span>${esc(name(it))}</span><small>${what(it)}</small></button>`;
    }).join('')}</div>`;
  }
  /** 客人那一栏：头像、说的话、尝一口的按钮、离下一道槛还差几颗。 */
  function guest(s) {
    const r = me.res, t = G.TOWNS[me.town], n = F.total(s, me.town), next = F.next(s, me.town), mine = F.stars(s, me.town, me.dish), done = F.exact(s, me.town, me.dish);
    const why = F.why(s, me.town, me.dish, me.way.add, me.way.cut), lack = !G.hasItems(s, G.RECIPES[me.dish].needs), bill = F.short(s, me.dish, me.way.add).cost, settled = done && !F.gap(me.town, mixed()), on = settled ? follow(s) : '';
    let words = '', more = '';
    if (r) {
      words = r.line;
      more = r.goal ? `<span class="fl-goal-hit">攒够 ${r.goal.at} 星：${esc(r.goal.text(t, s))}</span>` : r.was && r.star <= r.was && !r.exact ? '<span>没比上回好，还照原来的方子做</span>' : '';
    } else words = settled ? '这道跟家里一个味，不用再改啦。' : mine === 3 && !done ? '就差那么一点点，就跟家里一样了。' : me.way.add.length || Object.keys(me.way.cut).length ? '闻着有点意思，端来我尝尝。' : '你们这儿的菜，吃着总觉得差点什么。';
    const go = settled ? (on ? `<button class="act go wide" data-a="fl-next">下一道 <small>${esc(name(on))}</small></button>` : `<button class="act wide" disabled>${t.name}的口味，道道都拼准了</button>`)
      : lack ? '<button class="act alt wide" data-a="fl-source">缺主料，去找食材</button>' : `<button class="act go wide" data-a="fl-try" ${why ? 'disabled' : ''}>${why ? esc(why) : '请人尝尝'}${why || !bill ? '' : ` ${P.price(bill)}`}</button>`;
    return `<div class="fl-said${r ? ' done s' + r.star : ''}"><img class="face" src="${face(me.town, me.seed)}" alt="" draggable="false">
        <div>${r ? stars(r.star) + (r.exact ? SEAL : '') : `<b>${t.name}来的客人</b>`}<p>${G.UI.phrases(words)}</p>${more}</div></div>
      ${go}
      <div class="fl-next">${next ? `<div class="bar"><i style="width:${Math.round((100 * n) / next.at)}%"></i></div><span>再得 ${next.left} 星，${esc(next.text)}</span>`
        : `<span>${s.branch[me.town] ? `多一颗星，分店一天多挣 ${F.per(s, me.town)}` : `${t.name}的人都认得你了，去镇上开分店吧`}</span>`}</div>`;
  }

  function render(s) {
    const towns = F.towns(s);
    if (!me || !towns.includes(me.town) || !F.dishes(s, me.town).includes(me.dish)) pickTown(s, me && towns.includes(me.town) ? me.town : towns[towns.length - 1]);
    if (me.order.length !== F.dishes(s, me.town).length || me.order.some((id) => !G.Cooking.unlocked(s, id))) me.order = sorted(s, me.town);
    const t = G.TOWNS[me.town];
    return `<div class="seg fl-towns">${G.Town.list(s).map((id) => `<button data-a="fl-town" data-id="${id}" class="${id === me.town ? 'selected' : ''}" ${towns.includes(id) ? '' : 'disabled'}>${G.TOWNS[id].name}${towns.includes(id) ? ` <b>${ico('star', 's')}${F.total(s, id)}</b>` : ' <small>没去过</small>'}</button>`).join('')}</div>
      <div class="strip fl-dishes" data-on="${me.dish}">${me.order.map((id) => `<button class="cell${id === me.dish ? ' on' : G.hasItems(s, G.RECIPES[id].needs) ? '' : ' dim'}${F.exact(s, me.town, id) ? ' exact' : ''}" data-a="fl-dish" data-id="${id}">${ico(id, 'l')}<span>${esc(name(id))}</span>${stars(F.stars(s, me.town, id))}</button>`).join('')}</div>
      <div class="fl-page">
        <div class="fl-dish"><div class="fl-title"><b>${esc(G.RECIPES[me.dish].name)}</b>${F.exact(s, me.town, me.dish) ? SEAL : ''}${stars(F.stars(s, me.town, me.dish))}</div>${bars(s)}${tools(s)}</div>
        <div class="fl-more"><div class="sec">重料 <small>一份顶两份</small></div>${adds(s)}</div>
        <div class="fl-guest">${guest(s)}</div>
      </div>
      <div class="note">尝一口要用掉一份菜的料。合口味就记住方子，往后${t.name}来的客人点它，一颗星多付两成。${G.Town.heard(s, me.town) < 5 ? '打问号的口味，去镇上问问镇民。' : ''}</div>`;
  }
  render.on = (a, d) => {
    const s = G.state;
    if (a === 'fl-town') { if (F.towns(s).includes(d.id)) pickTown(s, d.id); }
    else if (a === 'fl-dish') pickDish(s, d.id);
    else if (a === 'fl-next') { const id = follow(s); if (id) pickDish(s, id); }
    else if (a === 'fl-more' || a === 'fl-less' || a === 'fl-add') {
      const way = a === 'fl-add' ? F.pour(me.dish, me.way, d.id) : F[a === 'fl-more' ? 'more' : 'less'](me.dish, me.way, d.id), it = way && way.add.length > me.way.add.length ? way.add[way.add.length - 1] : '';
      const from = it && spare(s, it) <= 0 && !G.Building.shopLeft(s, it) && G.Town.from(s, it);
      if (!way) { if (a === 'fl-add') G.UI.toast('再放就过头了，先减一格'); }
      else if (from) G.UI.toast(`${name(it)}要去${G.TOWNS[from.id].name}弄`);
      else { me.way = way; me.res = null; }
    } else if (a === 'fl-clear') { me.way = raw(); me.res = null; }
    else if (a === 'fl-match') { me.way = F.match(me.town, me.dish, s); me.res = null; }
    else if (a === 'fl-source') { const needs = G.RECIPES[me.dish].needs; P.seek(Object.keys(needs).find((it) => (s.inv[it] || 0) < needs[it])); return true; }
    else if (a === 'fl-try') { me.res = F.trial(s, me.town, me.dish, me.way.add, me.way.cut); G.UI.refresh(); }
    else return false;
    return true;
  };
  P.tabs.flavor = render;
  /** 去过邻镇、还一道菜都没改过：页签上点个红点，灶台的提示也说一句。 */
  V.fresh = (s) => F.open(s) && !F.towns(s).some((id) => F.total(s, id));

  // ---------- 镇上的铺子 ----------
  P.define('branch', {
    title: () => (G.state.branch[G.Town.at] ? '渔火小馆分店' : '空铺子'),
    sub: () => G.TOWNS[G.Town.at].name,
    dialog: true,
    render: () => {
      const s = G.state, id = G.Town.at, t = G.TOWNS[id], B = F.BRANCH, n = F.total(s, id), goods = [t.fish, ...Object.keys(t.goods)];
      const gets = `<div class="needs">${goods.map((it) => `<span class="need">${ico(it, 's')}${esc(name(it))} ×${it === t.fish ? B.fish : B.goods}</span>`).join('')}</div>`;
      if (s.branch[id]) return `<div class="kv"><span>开了几天</span><b>${s.day - s.branch[id]} 天</b></div>
        <div class="kv"><span>${t.name}的星</span><b>${ico('star', 's')}${n}</b></div>
        <div class="kv"><span>一天能挣</span><b class="plus">${ico('coin', 's')}+${F.income(s, id)}</b></div>
        <div class="sec">每天早上还捎来</div>${gets}
        <div class="note">菜越合这儿的口味，分店生意越好：多一颗星，一天多挣 ${F.per(s, id)}。</div>
        <div class="btns"><button class="act go wide" data-a="ok">好好干</button></div>`;
      const why = F.branchWhy(s, id), ready = n >= B.star;
      return `<div class="note center">门上贴着招租的纸。盘下来，就是渔火小馆在${t.name}的分店。</div>
        <div class="kv"><span>镇上的人认这块招牌</span><b class="${ready ? 'plus' : ''}">${ico('star', 's')}${n}/${B.star}</b></div>
        <div class="bar green"><i style="width:${Math.min(100, Math.round((100 * n) / B.star))}%"></i></div>
        ${ready ? '' : `<div class="note">回灶台翻到「改良」，照${t.name}的口味调一调，请人尝，攒星。</div>`}
        <div class="sec">开了以后，每天早上 <small>多一颗星，多 ${F.per(s, id)} 金币</small></div><div class="kv"><span>送来的账</span><b class="plus">${ico('coin', 's')}+${F.earns(s, id, Math.max(n, B.star))}</b></div>${gets}
        <div class="sec">盘下来要</div><div class="needs">${P.costHtml(B.cost)}</div>
        <div class="btns"><button class="act alt" data-a="ok">再想想</button><button class="act go" data-a="open" ${why ? 'disabled' : ''}>盘下来${why ? ` <small>${ready ? why : `还差 ${B.star - n} 星`}</small>` : ''}</button></div>`;
    },
    on: (a) => {
      if (a === 'open' && F.openBranch(G.state, G.Town.at)) { P.redraw(); G.UI.refresh(); return; }
      P.close();
      G.UI.refresh();
    },
  });

  // ---------- 提示 ----------
  V.init = () => {
    const toast = G.UI.toast, on = G.bus.on;
    on('flavor:ate', ({ town, star }) => {
      const s = G.state;
      if (star || s.flags.plain) return;
      s.flags.plain = true;                                                           // 头一回听说吃不惯，指条路
      toast(`${G.TOWNS[town].name}来的客人吃不太惯。去灶台翻到「改良」，照他们的口味调一调`, 'good');
    });
    on('branch:open', ({ town }) => { toast(`${G.TOWNS[town].name}的分店开张了！明天早上送头一笔账来`, 'good'); });
    on('day:start', () => {
      const got = G.state.daily.branch, ids = Object.keys(got);
      if (ids.length) toast(`${ids.map((id) => `${G.TOWNS[id].name}分店 +${got[id]}`).join('，')}，还捎来当地的鱼和料`, 'good');
    });
  };
})(globalThis.G = globalThis.G || {});
