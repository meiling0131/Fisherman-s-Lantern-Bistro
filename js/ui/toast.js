// 提示条：一句话冒一下就走。村里出了什么事，多半在这儿说一声。
(function (G) {
  'use strict';

  const U = G.UI, T = (G.Toasts = {});
  let box = null;
  const live = {};                        // 正在显示的提示：文字 -> 节点
  const DAWN = 2800, BREATH = 900;        // 早上醒来，先让「第几天」那几个大字露个脸；攒着的话再一句句说，隔这么久（毫秒）
  const early = [];                       // 天一亮就冒出来的那几句：[文字, 颜色]
  let still = 0, say = 0;                 // still 以前冒出来的先攒着（人还没醒透，不会是自己点出来的）；say 以后才说下一句
  const dawn = () => { const now = performance.now(); still = now + 400; say = now + DAWN; };

  T.update = () => {
    const now = performance.now();
    if (!early.length || now < say || G.Panels.isOpen() || G.Scenes.on() || G.Talk.on() || G.Sim.dayOver) return;
    say = now + BREATH;
    show(...early.shift());
  };
  /** 攒着没说的都不说了。 */
  T.hush = () => { early.length = 0; };

  /** wait：不是她点出来的，早上那几个大字还挂着就先攒着。 */
  U.toast = (text, kind, wait) => {
    if (!box || !text) return;
    if (G.Town.muted) text = '家里捎信：' + text;
    if (G.Sim.resting) return G.CrowdUI.hold(text, kind);      // 歇着呢，起来再说
    if (performance.now() >= (wait ? say : still)) return show(text, kind);
    if (!early.some((q) => q[0] === text)) early.push([text, kind]);
  };
  function show(text, kind) {
    if (live[text]) return;                       // 同一句话正挂着就不重复弹
    const node = U.node(`<div class="toast ${kind || ''}"></div>`);
    node.innerHTML = U.phrases(text);
    live[text] = node;
    box.appendChild(node);
    while (box.children.length > 3) {
      const old = box.firstElementChild;
      delete live[old.textContent];
      old.remove();
    }
    const stay = Math.max(2000, 600 + 85 * text.length);      // 话长的多挂一会儿
    setTimeout(() => node.classList.add('out'), stay);
    setTimeout(() => { if (live[text] === node) delete live[text]; node.remove(); }, stay + 400);
  }

  /** 村里有什么事，都用提示条说一声，头一回说得细一点。别的模块自己的事自己说。 */
  T.listen = () => {
    const on = G.Town.hear, far = G.bus.on, name = (id) => G.RECIPES[id].name;      // on 只听跟前的；far 人在外镇也捎个信
    const told = {};
    /** 这次打开游戏以来头一回，说 long；之后说 short（没有就不说）。 */
    const tell = (key, long, short, kind) => { const text = told[key] ? short : long; told[key] = 1; if (text) U.toast(text, kind); };
    /** 这份存档头一回才说。 */
    const once = (flag, text, kind) => { const s = G.state; if (s.flags[flag]) return; s.flags[flag] = true; U.toast(text, kind); };
    on('toast', (e) => U.toast(e.text, e.kind));
    far('quest:done', (e) => U.toast(`任务做好了，赏 ${e.reward} 金币`, 'good'));
    far('quest:claimed', (e) => U.toast(e.n > 1 ? `${e.n} 桩任务都做好了，一共领到 ${e.reward} 金币` : `领到任务奖励 ${e.reward} 金币`, 'good'));
    far('build:done', (e) => {
      const gives = G.buildingDef(e.id).gives;
      U.toast(G.doneText(e.id, e.level) + (gives ? '：' + gives[e.level] : ''), 'good');
    });
    far('resident:new', (e) => U.toast(`${e.resident.name}搬进了${G.buildingName(e.resident.house)}`, 'good'));
    far('day:start', () => {                                   // 今天新放开的，早上说一声；眼下还缺别的、用不上的不提
      const s = G.state, cash = ['coins', 'wood', 'stone', 'busy'], open = G.Residents.openings(s);
      const list = G.Gate.today(s).filter(({ key }) => (G.JOBS[key] ? s.residents.length && open.includes(key) : G.BUILDINGS[key] && G.Building.canUpgrade(s, key).reasons.every((r) => cash.includes(r.code))));
      if (list.length) U.toast(`今天起能${list.map((q) => q.text).join('、')}`, 'good');
    });
    far('fish:gone', (e) => U.toast(`最后一条${G.ITEMS[e.sp].name}下锅了，做的是${name(e.id)}`));
    on('perk:chosen', (e) => U.toast(`得到锦囊「${G.PERKS[e.id].name}」：${G.PERKS[e.id].desc}`, 'good'));
    on('run:start', (e) => { if (!G.Sim.resting && !e.rare) U.toast(e.kind === 'sea' ? '海边来鱼汛了！快去抓' : '河里来鱼汛了！快去抓', 'good'); });
    on('run:end', (e) => e.rare || U.toast(e.caught ? `鱼汛过去了，抓到 ${e.caught} 条${e.best > 1 ? `，最多连抓 ${e.best} 条` : ''}` : '鱼汛过去了，下回早点去', e.caught ? 'good' : ''));
    on('glow:full', () => tell('glow', '灯笼攒满了！点它一下，菜价翻倍，客人涌进来', '灯笼满了，挑个好时候点亮', 'good'));
    on('glow:off', (r) => U.toast(r.served ? `渔火时刻：上了 ${r.served} 单，进账 ${r.earned} 金币` : '渔火熄了', r.served ? 'good' : ''));
    on('wish:new', (e) => tell('wish', `有客人慕名来吃「${name(e.id)}」，现做给他，付双倍`, `又有人慕名来吃${name(e.id)}，付双倍`, 'good'));
    on('book:chosen', ({ note: o }) => U.toast(`说好了：${o.who}${G.Booking.when(o)}来 ${o.n} 位，都吃${name(o.dish)}`, 'good'));
    far('book:short', ({ note: o, n }) => U.toast(`${o.who}到了，在外头等着：还差 ${n} 份${name(o.dish)}的料`, 'warn'));
    on('book:come', ({ note: o }) => U.toast(`${o.who}带着人来了，${o.n} 位都吃${name(o.dish)}`, 'good'));
    far('book:done', ({ note: o }) => U.toast(`${o.who}那桌都端上了，谢礼 ${o.coins ? `${o.coins} 金币` : o.wood ? `${o.wood} 根木头` : `${o.stone} 块石头`}`, 'good'));
    far('book:miss', ({ note: o }) => U.toast(`${o.who}这回没吃成，改天再来`));
    on('customer:swap', (e) => {
      const now = e.id ? name(e.id) : '别的';
      if (e.novice) tell('novice', `厨师还不会做${name(e.from)}，客人改点了${now}`, '', '');
      else if (e.from) tell('swap', `${name(e.from)}的料用完了，客人改点了${now}`, '', '');
    });
    on('teach:done', (e) => {
      if (G.Residents.count(G.state, 'chef')) { G.state.flags.teach = true; U.toast(`厨师学会做${name(e.id)}了`, 'good'); }
      else once('teach', `${name(e.id)}做熟了！往后请了厨师，做熟的菜他都会`, 'good');
    });
    on('dish:stale', (e) => once('stale', `${name(e.id)}今天卖了 ${e.n} 份，大家有点吃腻了：再卖一份比一份便宜，明天就好`, ''));
    on('customer:soup', () => tell('soup', '客人等急了，自己先盛了碗鱼汤垫垫', ''));
    on('boss:away', () => U.toast('你走远了，新客人先不进门。回到店附近就好', 'warn'));
    far('shift:end', (e) => {
      const what = { trial: '试菜收工', lunch: '午市收摊', dinner: '晚市收摊' }[e.key] || '收摊';
      U.toast(`${what}：接待 ${e.n} 位，进账 ${e.earned} 金币${e.full ? '，一位没怠慢，灯笼添了火' : ''}`, 'good');
    });
    on('cat:come', () => tell('cat', '一只馋猫溜过来了，点它一下', '馋猫又来了'));
    on('cat:steal', (e) => U.toast(`馋猫叼走了一份${name(e.id)}`, 'warn'));
    on('cat:home', () => U.toast('它跟你回家了，以后每天早上叼两条鱼来', 'good'));
    on('cat:gift', (e) => { if (e.n) U.toast(`${G.Cats.all(G.state)[0].name}叼来 ${e.n} 条${G.ITEMS[e.sp].name}`, 'good'); });
    on('trap:haul', (e) => {
      if (e.first) U.toast('正好煮一大锅鱼汤！笼子会自己进鱼，记得常来收', 'good');
      if (e.left) U.toast(`鱼篓满了，笼里还剩 ${e.left} 条`, 'warn');
    });
    on('store:clear', (e) => {
      const sold = Object.keys(e.got).sort((a, b) => e.got[b] - e.got[a]), more = sold.length > 2 ? '等' : '';
      U.toast(`腾地方：大集收走${sold.slice(0, 2).map((sp) => `${G.ITEMS[sp].name} ${e.got[sp]} ${G.Bazaar.unitOf(sp)}`).join('、')}${more}，+${e.coins} 金币`, 'good');
    });
    on('auto:collect', (e) => { if (e.left) U.toast(`鱼篓满了，箱子里还剩 ${e.left} 条`, 'warn'); });
    on('resident:train', (e) => U.toast(`${e.resident.name}出师了，现在是${G.SKILLS[e.lv].name}`, 'good'));
    // 客栈
    on('inn:in', () => tell('inn', '有客人上楼住店了，明天早上退房付钱', ''));
    on('inn:ask', () => { if (!G.Residents.count(G.state, 'page')) tell('ask', '楼上的客人想要点东西，送上去，房钱多两成半', '', 'good'); });
    on('inn:morning', (e) => U.toast(`昨晚住了 ${e.n} 位，房钱一共 ${e.coins} 金币`, 'good'));
    on('rush:soon', (e) => G.Sim.resting || U.toast(`快到${G.Hours.MEALS.find((m) => m.key === e.key).name}了，手上的料${e.n ? `够做 ${e.n} 份` : '用完了，先去补一点'}`, e.n ? 'good' : 'warn'));
    on('tour:come', () => U.toast('旅行团到了，一队客人正往店里走', 'good'));
    on('pot:new', () => U.toast('老周扛来一口老汤锅。它自己捞笼里的鱼煮汤，客人等急了会先盛一碗垫垫', 'good'));
    on('boat:come', () => tell('boat', '货船靠岸了，拿木头、石头和金币换鱼，17 点开走', '货船靠岸了', 'good'));
    on('boat:full', (e) => U.toast(`装满一船！船家多给 ${e.coins} 金币${e.draw && !e.lot ? '，还送一次锦囊' : ''}`, 'good'));      // 送的是签的话，签筒那边会说
    on('boat:leave', (e) => { if (!e.full) U.toast('货船开走了，明早再来'); });
    far('feast:medal', (e) => U.toast(`${G.THEMES[e.theme].name}得了${G.Feast.MEDALS[e.medal]}，贺礼 ${e.coins} 金币`, 'good'));
    on('craft:chosen', (e) => U.toast(`${name(e.id)}走「${G.Craft.PATHS[e.path].name}」的路子：${G.Craft.desc(e.id, e.path)}`, 'good'));
    on('fight:end', (e) => { if (!e.win) tell('tug', '大鱼跑了。它发力时要松手，等它消停了再拉', ''); });
    // 四季和节日
    on('home:wake', () => {
      const s = G.state, F = G.Fest, id = F.today(s), soon = F.next(s), wish = F.WISHES.find((w) => w.id === s.daily.wish);
      if (wish) U.toast(`河灯上的愿应验了：${wish.desc.replace('明天', '今天')}`, 'good');
      if (id) U.toast(`${G.FESTS[id].name}到了，广场上开了台子，去${G.FESTS[id].play}`, 'good');
      else if (soon) U.toast(`明天是${G.FESTS[soon].name}，广场上搭起了台子`);
      if (G.Bazaar.level(s) && G.Bazaar.market(s)) U.toast(`今天赶集！摊上多来 ${G.Bazaar.RULES.extra} 位买主${G.Bazaar.level(s) > 1 ? '，游艺的彩头加倍' : ''}${G.Bazaar.level(s) > 3 ? '，晚上有戏' : ''}`, 'good');
    });
    // 海湾大集
    on('bazaar:fame', (e) => U.toast(`摊位名气升到 ${e.level} 级，每天多来一位买主，要的也多`, 'good'));
    on('bazaar:redeem', (e) => {
      const d = G.DECOR[e.id];
      U.toast(e.decor ? `${d.name}摆进大堂了，${d.desc.split('，').pop()}` : `换到${G.SWAPS[e.id].give.map(([id, n]) => `${G.Bazaar.nameOf(id)} ×${n}`).join('、')}`, 'good');
    });
    on('bazaar:dress', (e) => U.toast(`${G.CLOTHES[e.id].name}裁好了，已经穿上`, 'good'));
    on('play:done', (e) => {                                 // 刚好够换一件摆设了
      const b = G.state.bazaar, d = Object.keys(G.DECOR).filter((id) => G.DECOR[id].tokens && !b.decor[id]).map((id) => G.DECOR[id]).filter((q) => q.tokens <= b.tokens && q.tokens > b.tokens - e.tokens).pop();
      if (d) U.toast(`彩头够换${d.name}了，去彩头铺看看`, 'good');
    });
    on('forage:first', (e) => U.toast(`捡到${G.ITEMS[e.item].name}了，能做${e.dishes.map(name).join('、')}。每天长几处，会闪光`, 'good'));
    on('fest:firework', (e) => { if (!e.i) U.toast('海边放烟花了！看过的客人，小费多五成', 'good'); });
    // 一年的故事
    on('tale:read', (e) => { if (e.gift) U.toast(`收到${e.gift.text}`, 'good'); });
    on('tale:visit', (e) => U.toast(`${e.name}吃好了，留下${e.gift.text}`, 'good'));
    far('tale:hope', (e) => {
      const list = G.Story.HOPES.filter((h) => e.ids.includes(h.id)), n = G.Tale.count(G.state);
      U.toast(`${list.length > 1 ? `一下做成 ${list.length} 桩心愿` : `心愿做成了：${list[0].text}`}，赏 ${e.coins} 金币`, 'good');
      tell('lamps', `小屋墙上亮了 ${n} 盏灯，天黑以后河上也亮着，客人寻着灯来`, '', 'good');
    });
    on('tale:boat', () => U.toast('一条船顺着灯撑过来，靠了渡口', 'good'));
    on('tale:fish', () => U.toast('料不够，他从船上拎来一篓鱼', 'good'));
  };

  T.init = (hud) => {
    box = hud.querySelector('.toasts');
    for (const evt of ['day:start', 'home:wake']) G.bus.on(evt, dawn);      // 要排在别人前头：别人一听见就开口
  };
})(globalThis.G = globalThis.G || {});
