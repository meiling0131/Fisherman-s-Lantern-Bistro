// 小馆门口的牌子：几点开几点收，今天什么由头，明天呢；顶上的营业状态；歇到开门时盖在上头的大钟。
(function (G) {
  'use strict';

  const CU = (G.CrowdUI = {});
  const el = {};
  const { ico, esc } = G.UI;

  // ---------- 由头 ----------

  const ICON = {
    plain: 'people', caravan: 'camel', ferry: 'wave', rain: 'rain', snow: 'snow', opera: 'mask', farm: 'rice', outing: 'kite', heat: 'sun', scholar: 'book',
    dock: 'boat', wedding: 'redbag', fair: 'market', mend: 'hammer', harvest: 'coin', temple: 'lotus', feast: 'plaque3',
  };
  const icon = (q) => ICON[q.id] || G.FestArt.emblem(q.id) || 'lantern';
  /** 一天的由头：图、名字、一句话、几样变化。 */
  function why(s, day) {
    const q = G.Crowd.of(s, day), now = day === s.day;
    return `<div class="why${now ? '' : ' next'}">${ico(icon(q), now ? 'xl' : 'l')}<div><b><small>${now ? '今天' : '明天'}</small>${esc(q.name)}</b>
      <p>${G.UI.phrases(q.line)}</p><div class="tags">${G.Crowd.how(q).map((t) => `<span>${esc(t)}</span>`).join('')}</div></div></div>`;
  }
  const TALL = 20;                       // 客流图顶到头是每个钟头来几位：几天之间好比高矮
  /** 今天两市的客流：半个钟头一根，过去的淡下去，眼下的点亮。 */
  function flow(s) {
    const bars = G.Crowd.flow(s, s.day);
    return `<div class="flow" style="grid-template-columns:${G.Hours.of(s).map((m) => `${m.to - m.from}fr`).join(' ')}">${G.Hours.of(s).map((m) => `<div><div class="bars">${bars.filter((b) => b.key === m.key).map((b) =>
      `<i class="${s.clock >= b.t + 0.5 ? 'past' : s.clock >= b.t ? 'now' : ''}" style="height:${Math.round(100 * Math.min(1, b.n / TALL))}%"></i>`).join('')}</div>
      <div class="ends"><span>${m.from}</span><b>${m.name}</b><span>${m.to} 点</span></div></div>`).join('')}</div>`;
  }
  /** 今天大家爱点、又会做的菜：角上写现在的料能做几份，没料的灰着。 */
  function loved(s) {
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id) && G.Crowd.likes(s, id)).sort((a, b) => G.menuPrice(s, b) - G.menuPrice(s, a)).slice(0, 8);
    const love = G.Crowd.love(G.Crowd.of(s));
    return !love ? '' : `<div class="sec">${love} <small>点的人多，卖贵一成</small></div>` + (ids.length ? `<div class="grid">${ids.map((id) => {
      const n = G.Cooking.wokMax(s, id) * G.serves(id) + (s.dishes[id] || 0);
      return `<div class="cell${n ? '' : ' dim'}">${ico(id, 'l')}<span class="n">${n || ''}</span><span>${esc(G.RECIPES[id].name)}</span>${G.Panels.price(G.menuPrice(s, id))}</div>`;
    }).join('')}</div>` : '<div class="note">这一类的菜，现在还一道都不会做。</div>');
  }

  // ---------- 门口的牌子 ----------

  /** 底下的按钮，和按钮上头那句话。 */
  function acts(s) {
    const H = G.Hours, plan = G.Sim.restPlan(), no = G.Sim.restWhy(), menu = '<button class="act alt" data-a="menu">看菜单</button>';
    const btn = (a, text, cls, off) => `<button class="act ${cls}" data-a="${a}"${off ? ' disabled' : ''}>${text}</button>`;
    let note = '', main;
    if (G.Tale.night) main = '';
    else if (s.open) { main = btn('toggle', '收牌', 'alt'); note = '收了牌，客人先不进门。这一市里想开随时再开。'; }
    else if (plan.kind === 'wait' && !no && H.canOpen(s)) {
      main = btn('toggle', '先开一会儿', 'alt') + btn('rest', restLabel(plan), 'go');
      note = '他今晚就到。想先开一会儿也行，收了牌，船就来。';
    } else if (H.canOpen(s)) main = btn('toggle', H.trial(s) ? '试菜' : '开门', 'go');
    else if (!no) main = btn('rest', restLabel(plan), 'go');
    else if (plan.to < s.clock && !G.Town.at) main = btn('home', '回屋睡觉', 'go');
    else { main = btn('rest', restLabel(plan), 'go', true); note = no + '。'; }
    return `${note ? `<div class="note">${note}</div>` : ''}<div class="btns">${menu}${main}${G.HawkUI && !G.Tale.night ? G.HawkUI.btn(s) : ''}</div>`;
  }
  function stock(s) {
    const n = G.Orders.room(s);
    return `<div class="kv${n < G.tableCount(s) ? ' few' : ''}"><span>${ico('basket')}手上的料</span><b>${n ? `够做 ${n} 份` : '一份也做不出'}</b></div>`;
  }
  const restLabel = (plan) => (plan.kind === 'wait' ? '去渡口等他' : `歇到 ${G.Hours.at(plan.at)}开门`);

  G.Panels.define('door', {
    title: () => G.Hours.say(G.state),
    dialog: true,
    cls: 'door-sheet',
    render: () => {
      const s = G.state;
      return `<div class="duo"><div>${why(s, s.day)}${flow(s)}</div><div>${loved(s)}${why(s, s.day + 1)}${stock(s)}</div></div>${acts(s)}`;
    },
    on: (a) => {
      if (a === 'menu') return G.Panels.open('menu');
      if (a === 'hawk') return G.HawkUI.ask();
      G.Panels.close();
      if (a === 'toggle') G.Sim.toggleOpen();
      else if (a === 'rest') G.Sim.rest();
      else if (a === 'home') G.Sim.visit(G.map.objects.find((o) => o.act === 'home'));
      G.UI.refresh();
    },
  });
  // 单看菜单：哪些菜让客人点。人不在灶台跟前也能改，只是做不了菜
  G.Panels.define('menu', {
    title: '菜单',
    sub: () => G.Hours.say(G.state),
    render: () => G.Panels.tabs.menu(G.state),
    on: (a, d) => {
      if (a !== 'shelf') return;
      if (G.Orders.toggle(G.state, d.id)) G.Panels.redraw(); else G.UI.toast('菜单上总得留一道', 'warn');
    },
  });

  // ---------- 别处要写的由头 ----------

  /** 日程里今天的由头，一行；寻常日子、过节、鱼宴没有。 */
  CU.row = (s) => { const t = G.Crowd.say(s); return t && `<div class="when on"><b>全天</b>${ico(icon(G.Crowd.of(s)))}<span>${esc(t)}</span></div>`; };

  // ---------- 歇到开门 ----------

  /** 没别的事了，大按钮说什么：料不够就去备，不然歇到开门。头两天任务还有路可走的，先不提：任务条上的箭头正领着她认路。 */
  CU.ask = (s) => {
    const plan = G.Sim.restPlan();
    const rest = (label) => (G.Sim.restWhy() ? null : { act: 'rest', label, go: () => G.Sim.rest() });
    if (plan.kind === 'wait') return rest('去渡口等他 · 天黑船就到');
    if (G.UI.target && s.day < 3) return null;
    const prep = !s.open && G.Sim.restock(true);
    return prep ? { act: 'prep', label: `${prep.say} · ${prep.label}`, go: () => G.Sim.navigate(G.Sim.restock(true)) } : rest(restLabel(plan));
  };
  let kept = [];                         // 歇着的时候攒下的话，起来再说
  CU.hold = (text, kind) => { if (kind && !kept.some((k) => k[0] === text)) kept.push([text, kind]); };
  const GOT = { fish: ['条鱼'], wood: ['根木头'], stone: ['块石头'], dish: ['份菜'] };
  /** 起来了：先说攒着的，再报一声为什么起来、多了些什么。 */
  function woke({ why: w, say, got }) {
    const s = G.state, list = Object.keys(GOT).filter((k) => got[k]).map((k) => `${got[k]} ${GOT[k]}`), more = list.length ? `歇着的工夫，多了 ${list.join('、')}` : '';
    const n = G.Orders.room(s), at = G.Hours.at(G.Hours.next(s).at);
    const text = say || { open: `快开门了，料够做 ${n} 份`, short: `离开门还有一个钟头，料${n ? `只够做 ${n} 份` : '还没备'}`, run: `${G.Events.run && G.Events.run.kind === 'sea' ? '海边' : '河里'}来鱼汛了，快去抓`, cat: '馋猫溜过来了，快起来' }[w] || '';
    for (const [t, kind] of kept.slice(-2)) G.UI.toast(t, kind);
    kept = [];
    if (w === 'boat') return;
    G.UI.toast([more, text].filter(Boolean).join('。') || (w ? '' : `起来了，${at}开门`), w === 'short' || w === 'cat' ? 'warn' : 'good');
  }

  // ---------- 挂上去 ----------

  const put = (node, key, v) => { if (el[key] !== v) { el[key] = v; node.textContent = v; } };
  CU.init = (hud) => {
    el.chip = G.UI.node(`<button class="chip door-chip" aria-label="门口的牌子">${ico('open')}<span></span></button>`);
    hud.querySelector('.time').after(el.chip);
    el.chip.addEventListener('click', () => {
      G.Audio.play('tap');
      if (G.Sim.resting) G.Sim.wake(); else G.Panels.open('door');
    });
    el.nap = G.UI.node('<div class="nap" hidden><div><b></b><div class="bar"><i></i></div><em></em><small>点一下就起来</small></div></div>');
    hud.appendChild(el.nap);
    G.bus.on('rest:start', () => { kept = []; G.UI.refresh(); });
    G.bus.on('rest:end', (e) => { woke(e); G.UI.refresh(); });
    let told = 0;                        // 哪天的由头说过了
    G.Town.hear('home:leave', () => {
      const s = G.state, t = G.Crowd.say(s);
      if (told === s.day || s.clock > 11 || !t) return;
      told = s.day;
      G.UI.toast('今天' + t);
    });
    G.bus.on('shift:open', ({ key, away }) => {
      const s = G.state, name = G.Hours.MEALS.find((m) => m.key === key).name, how = G.Crowd.meal(G.Crowd.of(s), key);
      if (away) G.UI.toast(G.Town.at ? `${name}到点了，店里没人照应，客人先不进门` : `${name}到点，门开了。快回店里去，没人照应客人不进门`, 'warn');
      else G.UI.toast(`${name}开门了${how ? '，今天' + how : ''}`, 'good');
    });
  };
  let acc = 0;
  CU.update = (dt) => {
    const s = G.state, r = G.Sim.resting;
    if (!s || G.Town.muted) return;
    if (el.napping !== !!r) { el.napping = !!r; el.nap.hidden = !r; }
    if (r) {
      put(el.nap.querySelector('b'), 'napClock', G.fmtTime(s.clock));
      put(el.nap.querySelector('em'), 'napTo', r.kind === 'wait' ? '等船来' : `${r.name} ${G.Hours.at(r.at)}开门`);
      el.nap.querySelector('i').style.width = Math.round((100 * (s.clock - r.from)) / (r.to - r.from)) + '%';
    }
    if ((acc += dt) < 0.2) return;
    acc = 0;
    put(el.chip.querySelector('span'), 'say', G.Hours.say(s));
    if (el.lit !== s.open) { el.lit = s.open; el.chip.classList.toggle('on', s.open); el.chip.querySelector('img').src = G.Icons.url(s.open ? 'open' : 'closed'); }
  };
})(globalThis.G = globalThis.G || {});
