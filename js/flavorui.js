// 灶台上的「改良」页：挑镇、挑菜、加料，五根味道条跟着变，请那边来的客人尝一口。规则在 flavor.js。
// 还有镇上那间铺子（分店）的面板，和外地客人吃过以后的提示。
(function (G) {
  'use strict';

  const V = (G.FlavorUI = {});
  const F = G.Flavor, P = G.Panels, ico = (n, c) => G.Icons.img(n, c), esc = (v) => G.UI.esc(v), name = P.itemName;
  const AXES = Object.keys(G.TASTES), PIPS = 5;
  const WORD = ['不要', '一点点', '要', '越多越好'];
  const stars = (n, cls) => `<span class="fl-stars ${cls || ''}">${[1, 2, 3].map((i) => ico(i <= n ? 'star' : 'starOff', 's')).join('')}</span>`;
  V.stars = stars;
  const what = (it) => Object.keys(F.ADDS[it]).map((k) => `${G.TASTES[k]}+${F.ADDS[it][k]}`).join(' ');

  let me = null;                       // 这一页的样子：{ town, dish, add, res, seed, order }，关了灶台再开还记得
  const faces = {};
  const face = (town, seed) => faces[town + seed] || (faces[town + seed] = G.Sprites.char(G.TownArt.stranger(town, seed)).down[0].toDataURL());

  /** 菜怎么排：料齐、还能更好的在前。开这一页的时候排一次，免得点着点着位置变了。 */
  function sorted(s, town) {
    const rank = (id) => (G.hasItems(s, G.RECIPES[id].needs) ? 0 : 2) + (F.stars(s, town, id) >= F.best(town, id).star ? 1 : 0);
    return F.dishes(s, town).map((id, i) => [rank(id), i, id]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]);
  }
  function pickTown(s, town) { me = { town, dish: '', add: [], res: null, seed: 1 + Math.floor(Math.random() * 900), order: sorted(s, town) }; me.dish = me.order[0]; }
  /** 打开灶台的时候：上回说的话收起来，菜重新排一遍；挑的是哪个镇还记着。换了一局也从这里重来。 */
  V.reset = () => { if (me) { me.res = null; me.order = []; } };
  function pickDish(s, id) { me.dish = id; me.add = s.flavor[me.town][id] ? s.flavor[me.town][id].add.slice() : []; me.res = null; }

  // ---------- 改良页 ----------

  function bars(s) {
    const base = F.base(me.dish), now = F.mix(me.dish, me.add), t = G.TOWNS[me.town], heard = s.towns[me.town].heard;
    return `<div class="fl-bars">${AXES.map((k) => {
      const want = t.taste[k], known = heard[k], d = now[k] - want, hit = known && !d;
      let pips = '';
      for (let i = 1; i <= PIPS; i++) pips += `<i class="${i <= base[k] ? 'on' : i <= now[k] ? 'add' : ''}${known && i === want ? ' want' : ''}"></i>`;
      return `<div class="fl-bar ${k}${hit ? ' hit' : ''}"><b>${G.TASTES[k]}</b><span class="fl-pips">${pips}</span><em>${!known ? '？' : hit ? '正好' : d > 0 ? (want ? '重了' : '不要') : WORD[want]}</em></div>`;
    }).join('')}</div>`;
  }
  /** 这样料现在怎么拿：手上有 | 货郎卖，点一下买一份 | 得去镇上买。 */
  function adds(s) {
    const needs = G.RECIPES[me.dish].needs;
    return `<div class="fl-adds">${Object.keys(F.ADDS).map((it) => {
      const on = me.add.includes(it), have = (s.inv[it] || 0) - (needs[it] || 0), sold = G.Building.shopMax(s, it) > 0;
      return `<button class="cell${on ? ' on' : have > 0 || sold ? '' : ' dim'}" data-a="fl-add" data-id="${it}">${ico(it, 'l')}${have > 0 ? `<span class="n">${have}</span>` : ''}<span>${esc(name(it))}</span><small>${what(it)}</small>${have > 0 || on ? '' : sold ? P.price(G.Building.price(s, it)) : '<small class="far">镇上有</small>'}</button>`;
    }).join('')}</div>`;
  }
  /** 客人那一栏：头像、说的话、尝一口的按钮、离下一道槛还差几颗。 */
  function guest(s) {
    const r = me.res, t = G.TOWNS[me.town], n = F.total(s, me.town), next = F.next(s, me.town), mine = F.stars(s, me.town, me.dish), full = mine >= F.best(me.town, me.dish).star;
    const why = F.why(s, me.town, me.dish, me.add), lack = !G.hasItems(s, G.RECIPES[me.dish].needs);
    let words = '', more = '';
    if (r) {
      words = r.line;
      more = r.goal ? `<span class="fl-goal-hit">攒够 ${r.goal.at} 星：${esc(r.goal.text(t))}</span>`
        : r.top && r.star < 3 ? `<span>这道菜底子就这样，在${t.name}最多 ${F.best(me.town, me.dish).star} 星</span>`
        : r.was && r.star <= r.was ? '<span>没比上回好，还照原来的方子做</span>' : '';
    } else words = full ? (mine === 3 ? '这道跟家里一个味，不用再改啦。' : '这道就这样挺好，换一道试试。') : me.add.length ? '闻着有点意思，端来我尝尝。' : '你们这儿的菜，吃着总觉得差点什么。';
    return `<div class="fl-said${r ? ' done s' + r.star : ''}"><img class="face" src="${face(me.town, me.seed)}" alt="" draggable="false">
        <div>${r ? stars(r.star) : `<b>${t.name}来的客人</b>`}<p>${G.UI.phrases(words)}</p>${more}</div></div>
      ${lack ? '<button class="act alt wide" data-a="fl-source">缺主料，去找食材</button>' : `<button class="act go wide" data-a="fl-try" ${why ? 'disabled' : ''}>${me.add.length && why ? esc(why) : '请人尝尝'}</button>`}
      <div class="fl-next">${next ? `<div class="bar"><i style="width:${Math.round((100 * n) / next.at)}%"></i></div><span>再得 ${next.left} 星，${esc(next.text)}</span>`
        : `<span>${s.branch[me.town] ? `多一颗星，分店一天多挣 ${F.BRANCH.per}` : `${t.name}的人都认得你了，去镇上开分店吧`}</span>`}</div>`;
  }

  function render(s) {
    const towns = F.towns(s);
    if (!me || !towns.includes(me.town) || !F.dishes(s, me.town).includes(me.dish)) pickTown(s, me && towns.includes(me.town) ? me.town : towns[towns.length - 1]);
    if (me.order.length !== F.dishes(s, me.town).length || me.order.some((id) => !G.Cooking.unlocked(s, id))) me.order = sorted(s, me.town);
    const t = G.TOWNS[me.town];
    return `<div class="seg fl-towns">${G.Town.IDS.map((id) => `<button data-a="fl-town" data-id="${id}" class="${id === me.town ? 'selected' : ''}" ${towns.includes(id) ? '' : 'disabled'}>${G.TOWNS[id].name}${towns.includes(id) ? ` <b>${ico('star', 's')}${F.total(s, id)}</b>` : ' <small>没去过</small>'}</button>`).join('')}</div>
      <div class="strip fl-dishes">${me.order.map((id) => `<button class="cell${id === me.dish ? ' on' : G.hasItems(s, G.RECIPES[id].needs) ? '' : ' dim'}" data-a="fl-dish" data-id="${id}">${ico(id, 'l')}<span>${esc(name(id))}</span>${stars(F.stars(s, me.town, id))}</button>`).join('')}</div>
      <div class="fl-page">
        <div class="fl-dish"><div class="fl-title"><b>${esc(G.RECIPES[me.dish].name)}</b>${stars(F.stars(s, me.town, me.dish))}</div>${bars(s)}</div>
        <div class="fl-guest">${guest(s)}</div>
        <div class="fl-more"><div class="sec">加点什么 <small>${me.add.length}/${F.MAX}，一样放一份</small></div>${adds(s)}</div>
      </div>
      <div class="note">尝一口要用掉一份菜的料。合口味就记住方子，往后${t.name}来的客人点它，一颗星多付两成。${G.Town.heard(s, me.town) < 5 ? '打问号的口味，去镇上问问镇民。' : ''}</div>`;
  }
  render.on = (a, d) => {
    const s = G.state;
    if (a === 'fl-town') { if (F.towns(s).includes(d.id)) pickTown(s, d.id); }
    else if (a === 'fl-dish') pickDish(s, d.id);
    else if (a === 'fl-add') {
      const i = me.add.indexOf(d.id), have = (s.inv[d.id] || 0) - (G.RECIPES[me.dish].needs[d.id] || 0);
      if (i >= 0) me.add.splice(i, 1);
      else if (me.add.length >= F.MAX) G.UI.toast(`最多加 ${F.MAX} 样`);
      else if (have > 0) me.add.push(d.id);
      else if (G.Building.shopBuy(s, d.id, 1)) me.add.push(d.id);                    // 货郎就在村里，当场要一份
      else { const t = G.Town.IDS.find((id) => G.TOWNS[id].goods[d.id]); G.UI.toast(t && !G.Town.traded(s, d.id) ? `${name(d.id)}要去${G.TOWNS[t].name}的市集买` : '金币不够', 'warn'); }
      me.res = null;
    } else if (a === 'fl-source') { const needs = G.RECIPES[me.dish].needs; P.seek(Object.keys(needs).find((it) => (s.inv[it] || 0) < needs[it])); return true; }
    else if (a === 'fl-try') { me.res = F.trial(s, me.town, me.dish, me.add); G.UI.refresh(); }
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
        <div class="note">菜越合这儿的口味，分店生意越好：多一颗星，一天多挣 ${B.per}。</div>
        <div class="btns"><button class="act go wide" data-a="ok">好好干</button></div>`;
      const why = F.branchWhy(s, id), ready = n >= B.star;
      return `<div class="note center">门上贴着招租的纸。盘下来，就是渔火小馆在${t.name}的分店。</div>
        <div class="kv"><span>镇上的人认这块招牌</span><b class="${ready ? 'plus' : ''}">${ico('star', 's')}${n}/${B.star}</b></div>
        <div class="bar green"><i style="width:${Math.min(100, Math.round((100 * n) / B.star))}%"></i></div>
        ${ready ? '' : `<div class="note">回灶台翻到「改良」，照${t.name}的口味加料，请人尝，攒星。</div>`}
        <div class="sec">开了以后，每天早上 <small>一颗星 ${B.per} 金币</small></div><div class="kv"><span>送来的账</span><b class="plus">${ico('coin', 's')}+${Math.max(n, B.star) * B.per}</b></div>${gets}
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
      toast(`${G.TOWNS[town].name}来的客人吃不太惯。去灶台翻到「改良」，照他们的口味加点料`, 'good');
    });
    on('branch:open', ({ town }) => { toast(`${G.TOWNS[town].name}的分店开张了！明天早上送头一笔账来`, 'good'); });
    on('day:start', () => {
      const got = G.state.daily.branch, ids = Object.keys(got);
      if (ids.length) toast(`${ids.map((id) => `${G.TOWNS[id].name}分店 +${got[id]}`).join('，')}，还捎来当地的鱼和料`, 'good');
    });
  };
})(globalThis.G = globalThis.G || {});
