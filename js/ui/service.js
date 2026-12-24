// 底下的大按钮：眼下最该做的一件事，说一句，点一下就去做。
(function (G) {
  'use strict';

  const U = G.UI;

  /** 一句话：act 是名字（不重名），label 写在按钮上，go() 是点了做什么。 */
  const say = (act, label, go) => ({ act, label, go });
  const HUSH = say('', '');                   // 这会儿什么都不提
  const open = (name) => () => G.Panels.open(name);
  const visit = (find) => { const o = G.map.objects.find(find); if (o) G.Sim.visit(o); };
  const first = (list, s) => { for (const fn of list) { const a = fn(s); if (a) return a; } return null; };

  const THING = { station: '驿站', branch: '铺子', stove: '灶台', counter: '出餐台', sign: '招牌', trap: '鱼笼', boat: '货船', skiff: '渡口', home: '小屋', shop: '货郎', feast: '告示牌', fair: '节庆台', tree: '砍树', rock: '采石', stairs: '楼上', down: '楼下', desk: '客栈柜台', room: '客房', farm: '自家的地', bath: '汤池', vegfair: '菜王赛', zhou: '老周那半垄' };
  const thingName = (o) => (o.act === 'bazaar' ? G.STALLS[o.id].name : o.act === 'chat' ? G.Side.name(o) : o.act === 'race' ? G.GAMES[o.id].name : THING[o.act] || G.buildingName(o.id));
  /** 大按钮上怎么说下一张单。 */
  function cookLabel(s, step) {
    const t = G.Orders.tickets(s).find((q) => q.list.includes(step.customer));
    if (step.hint) return `${G.Orders.HINTS[step.hint]} · 去做`;
    return `${t.n > 1 ? `${t.n} 桌` : `${step.customer.table + 1} 桌`}点了${G.RECIPES[step.id].name} · 去做`;
  }

  /** 眼下的客人：菜好了去端，点了菜去做，正端着就能取消。 */
  function guest(s) {
    const p = G.player, step = G.Sim.next();
    if (p.serve) return say('cancel', `${p.afterServe ? '送' : '送餐中 ·'} ${p.serve.customer.table + 1} 桌${p.orders.length ? '  排队 ' + p.orders.length : ''}${p.afterServe ? `  → ${thingName(p.afterServe.o)}` : ''}  × 取消`, () => G.Sim.cancel());
    if (!step) return null;
    const { home } = step.customer;
    return step.kind === 'serve' ? say('serve', home ? '汤好了 · 端给他' : `${G.Restaurant.waiting().length} 桌的菜好了 · 端过去`, () => G.Sim.serveAll())
      : say('cook', home ? '他想喝鱼汤 · 亲手做一锅' : cookLabel(s, step), () => G.Sim.navigate(G.Sim.next()));
  }
  /** 天晚了，收了牌，店里也用不着自己了。 */
  const lateNight = (s) => s.clock >= 21 && !s.open && (G.Sim.staffed(s) || !G.customers.some((c) => c.state !== 'leave'));
  const toBed = () => say('home', '夜深了 · 回屋睡觉', () => visit((o) => o.act === 'home'));
  /** 楼上最该去的那间客房。 */
  function room(s, bed) {
    const q = G.Inn.mine(s)[0];
    if (!q || !q.ok || (q.kind === 'bed') !== bed) return null;
    return say('lodge', G.Inn.NAMES[q.room] + { water: '房要壶热水 · 送上去', dish: '房想吃口热的 · 送上去', bed: '房退了 · 去铺床' }[q.kind], () => { const now = G.Inn.mine(G.state)[0]; if (now) G.Sim.toRoom(now.room); });
  }
  /** 订桌的快来了，料还没备齐。 */
  function booked(s) {
    const o = G.Booking.today(s), it = o && !o.state && s.clock >= o.at - 3 && G.Booking.lack(s);
    return it && say('book', `${o.at > 12 ? '傍晚' : '中午'}那桌还差 ${G.Booking.short(s)} 份 · 去${G.Panels.how(it)}${G.ITEMS[it].name}`, () => G.Panels.seek(G.Booking.lack(G.state)));
  }
  function boat(s) {
    const go = () => visit((o) => o.kind === 'boat');
    if (G.Boat.list(s).some((o, i) => G.Boat.ready(s, i))) return say('boat', '货船要的货齐了 · 去交货', go);
    return G.Boat.here(s) && !s.flags.boat && say('boat', '收鱼的货船来了 · 去看看', go);
  }
  /** 大集上眼下的热闹：今晚的戏开锣了；赶集的日子，自家摊上还没请过买主。 */
  function mart(s) {
    const Z = G.Bazaar, show = Z.show(s), to = (id) => () => visit((o) => o.act === 'bazaar' && o.id === id);
    if (show) return say('mart', `今晚唱《${G.PLAYS[show].name}》 · 去看戏`, to('stage'));
    const goods = Z.sellable(s).length || Object.values(s.dishes).some((n) => n > 0);
    return Z.level(s) && Z.market(s) && !s.daily.bazaar.guests && goods && s.clock < 21 && say('mart', '今天赶集 · 去摆摊卖货', to('mine'));
  }

  /**
   * 别的模块往大按钮上添话：fn(s) -> { act 不重名, label, go() } | null，头一个答得上来的算数。
   * here 是眼下就得管的（人在地里、地里有动静），排在夜深了前头；soon 排在领任务奖前头，later 排在过节、抽锦囊后头，last 是没别的事了才说（再没有，就是「歇到开门」）。
   */
  U.asks = { here: [], soon: [], later: [], last: [] };

  // 从上往下问，头一条答得上来的算数
  const RULES = [
    () => G.Sim.resting && say('rest', '歇着 · 点一下就起来', () => G.Sim.wake()),
    () => (G.Home.inside || G.Town.at) && say('room', U.target.label, () => G.Sim.navigate(G.Sim.guide())),
    () => G.Tale.night && G.Tale.night.stage === 'boat' && say('skiff', '他到渡口了 · 去接他', () => visit((o) => o.kind === 'skiff')),
    guest,
    () => G.Tale.night && HUSH,
    (s) => s.tale.home === s.day && toBed(),
    () => { const r = G.Sim.restock(); return r && say('restock', `${r.say} · ${r.label}`, () => G.Sim.navigate(G.Sim.restock())); },
    (s) => room(s, false),
    (s) => first(U.asks.here, s),
    (s) => lateNight(s) && toBed(),
    (s) => first(U.asks.soon, s),
    (s) => { const q = G.Quests.now(s); return q && q.done && say('claim', `「${q.def.text}」做好了 · 领奖`, () => G.Quests.claimAll(G.state)); },
    () => G.Sim.hosting() && HUSH,
    booked,
    boat,
    (s) => { const id = G.Craft.pending(s); return id && say('forte', `${G.RECIPES[id].name}练到拿手了 · 选条路子`, () => G.Panels.open('forte', id)); },
    (s) => s.lots > 0 && !G.Cards.live(s).length && say('cards', `手里有 ${s.lots} 支签 · 抽一支`, open('cards')),
    (s) => { const f = G.FESTS[G.Fest.today(s)]; return f && !G.Fest.played(s) && say('fair', `${f.name}到了 · 去${f.play}`, () => visit((o) => o.act === 'fair')); },
    (s) => G.Perks.pending(s) && say('perk', '有锦囊可抽 · 三选一', open('perk')),
    mart,
    (s) => first(U.asks.later, s),
    (s) => room(s, true),
    () => { const r = G.Sim.hire(); return r && say('people', `${r.name}闲着 · 安排个活儿`, open('people')); },
    () => { const id = G.Sim.upgrade(); return id && say('upgrade', `${G.buildingName(id)}能升级了 · 去看看`, () => G.Panels.open('build', { id: G.Sim.upgrade() })); },
    (s) => first(U.asks.last, s),
    (s) => G.CrowdUI.ask(s),
  ];
  /** 大按钮上这会儿说什么：{ act, label, go }；act 是空的就收起来。 */
  U.ask = (s) => first(RULES, s) || HUSH;
})(globalThis.G = globalThis.G || {});
