// 彩头铺那块面板：这一季、彩头袋、常备，三页。一张大图看清楚再换；换到手的领回屋摆上、当场换上；上了新，早上说一声、领着去看。
// 规则在 places/prize.js，画在 art/prizeshop.js。开了局才下载：没到以前点开铺子，是 ui/bazaar.js 里那一页常备。
(function (G) {
  'use strict';

  const R = G.Prize, P = G.Panels, A = G.PrizeArt, D = G.Decor, F = G.FURNITURE, TILE = G.TILE;
  const { STALLS, Bazaar: Z } = G, { ico, esc, phrases: words } = G.UI, name = Z.nameOf;

  STALLS.prize.panel = 'prize';

  // ---------- 十二件家具碰了的动静 ----------

  const { PUFF, TUNE, NOISE } = G.HomeUI.FEEL, [WATER] = PUFF.pond, [SPARK] = PUFF.brazier, [SHINE] = PUFF.lantern, [SNOW] = PUFF.snowman;
  G.join(PUFF, {
    pz_rabbit: [SHINE, 6, 22, 40], pz_moon: [SHINE, 8, 22, 6], pz_fox: [SPARK, 9, 30, 20], pz_icelamp: [SHINE, 8, 22, 6], pz_tent: [SNOW, 12, 26, 50], pz_swallow: [['#3a4668', '#fff6e6'], 5, 20, 26],
    pz_tree: [['#ffb7cc', '#ffe3ec'], 16, 30, 26], pz_lotus: [WATER, 9, 24, 70], pz_melon: [WATER, 10, 28, 70], pz_boat: [WATER, 12, 30, 70],
  });
  G.join(TUNE, { pz_cricket: ['♪', '♫'], pz_frog: ['咚', '咚', '呱'] });
  G.join(NOISE, { pz_rabbit: 'pzPestle', pz_cricket: 'pzCricket', pz_moon: 'stars', pz_tent: 'sheet', pz_swallow: 'bird', pz_frog: 'pzDrums', pz_tree: 'flutter', pz_lotus: 'splash', pz_melon: 'drip', pz_boat: 'creak' });
  G.Audio.add({
    pzPestle: (n, { tone, noise }) => { for (let i = 0; i < 3; i++) { noise(0.05, 0.3, 430, 1.4, i * 0.38); tone('sine', 880, 760, 0.16, 0.07, i * 0.38 + 0.01); } },                       // 玉杵捣三下
    pzCricket: (n, { tone }) => { for (let i = 0; i < 10; i++) tone('sine', 4200, 4500, 0.022, 0.05, Math.floor(i / 5) * 0.42 + (i % 5) * 0.04); },                                         // 蛐蛐叫两声
    pzDrums: (n, { tone, noise }) => {                                                                                                                                                  // 敲一段鼓，末了呱呱两声
      [0, 0.2, 0.4, 0.5, 0.6].forEach((d, i) => { tone('sine', i % 2 ? 210 : 165, 72, 0.18, 0.26, d); noise(0.04, 0.18, 300, 1.2, d); });
      for (const d of [0.92, 1.1]) tone('sawtooth', 190, 118, 0.12, 0.05, d);
    },
  });
  // 夜里在屋里，蛐蛐隔一阵轻轻叫一回，跟画上它抖翅膀的时候对得上（见 art/prize.js 的 chirp）
  let sung = -1;
  G.Render.rooms.push((wg, cam, time, front) => {
    const s = G.state, n = Math.floor(time / 8);
    if (!front || n === sung || time % 8 > 2 || (s.clock < 18 && s.clock >= 6) || G.Home.asleep || G.HomeUI.on()) return;
    const o = G.Home.map.objects.find((q) => q.id === 'pz_cricket');
    if (!o) return;
    sung = n;
    G.Audio.play('pzCricket', G.clamp(0.5 - G.dist(o.x * TILE, o.y * TILE, G.player.x, G.player.y) / (40 * TILE), 0.1, 0.4));
  });

  // ---------- 看中哪一样 ----------

  let tab = 'new', pick = '', toy = null, from = 0;      // 翻到哪页；看中哪一样；它在大图上的样子（见 art/prizeshop.js 的 scene），从哪一刻看起
  let got = '';                                          // 刚换走的那袋里是什么
  let want = '';                                         // 说好了回屋摆上的那件

  function choose(id) {
    const { kind } = R.find(id), f = kind === 'furn' && F[id];
    pick = id; from = performance.now(); toy = { id, kind, t: 99, last: 0 };
    if (f) { const [w, h] = D.dims(id, 0); toy.o = { id, x: 0, y: 0, w, h, r: 0, on: f.on, t: 99, n: 0, put: {}, busy: f.use === 'sit' }; }
    toy.near = A.near(toy);
  }
  /** 大图上碰它一下：家具跟在屋里碰一样，别的蹦一蹦。 */
  function poke() {
    const { o, id } = toy;
    toy.t = 0;
    if (!o) return;
    o.t = 0; o.n++;
    if (F[id].use === 'flip') o.put.off = !o.put.off;
    G.Audio.play(NOISE[id] || (o.put.off ? 'snuff' : 'lit'));
  }

  const visit = (find) => { const o = G.map.objects.find(find); if (o) G.Sim.visit(o); }, stall = (id) => visit((o) => o.act === 'bazaar' && o.id === id);
  function home(id) { P.close(); want = id; if (G.Home.inside) arrive(); else visit((o) => o.act === 'home'); }
  function arrive() { const id = want; want = ''; if (id) setTimeout(() => G.HomeUI.hold(id), 350); }      // 等进门那一下亮起来
  /** 走到大堂里那样摆设边上，不挡着它；挂在墙上的，站到墙底下。 */
  function look(id) { const [x, y, high] = G.BazaarUI.ROOM[id]; P.close(); G.Sim.navigate({ x: (high ? x : x + 1.6) * TILE, y: (high ? 14.5 : y - 0.5) * TILE }); }

  /** 大集上今天还有彩头可挣的游艺里，剩得最多的那样；都领完了是空串。 */
  const game = (s) => Object.keys(STALLS).filter((id) => STALLS[id].game && Z.open(s, id) && Z.paidLeft(s, id)).sort((a, b) => Z.paidLeft(s, b) - Z.paidLeft(s, a))[0] || '';
  /** 彩头不够：钮上写还差几个，按下去就领着去玩一把；今天的都领完了，才按不动。 */
  function earn(s, lack) {
    const id = game(s);
    return id ? `<button class="act alt wide" data-a="earn" data-id="${id}">去${STALLS[id].name}<small>还差 ${lack} 个彩头</small></button>` : `<button class="act wide" disabled>还差 ${lack} 个<small>今天的彩头都领完了</small></button>`;
  }

  /** 换到手的在哪儿：[一句话, 接着做什么, 怎么做]。没什么要做的，只有头一句。 */
  const PLACE = {
    furn: (s, id) => (D.left(s, id) ? ['放进小屋的家具册了', '去摆上', () => home(id)] : ['在屋里摆着呢', '回屋看看', () => home('')]),
    wear: (s, id) => (G.HATS[id] ? s.wear.hat === id && ['戴着呢'] : s.bazaar.wear === id && ['穿着呢']) || ['挂进衣橱了', '换上', () => { G.Wear.put(s, id); P.redraw(); }],
    his: (s, id) => {
      const { home, on, put, send } = G.Zhou, { sent, read } = s.zhou;
      if (home(s)) return on(s).includes(id) ? ['在他身上呢'] : ['放进他的柜子了', '给他换上', () => { put(s, id); P.redraw(); }];
      if (sent && sent[id]) return [read[id] ? '捎去了，他收到了' : '捎去了，等他回话'];
      return ['叠好了，等他回来给他'].concat(send ? ['托驿站捎去', () => { send(s, id); P.redraw(); }] : []);
    },
    frame: () => ['收进相册了，哪张画都镶得上'].concat(P.has('album') ? ['翻开相册', () => P.open('album')] : []),
    hall: (s, id) => ['摆进大堂了', '去看看', () => look(id)],
  };

  // ---------- 三页 ----------

  const tok = (n) => `<span class="tok">${ico('token', 's')}${n}</span>`;
  const season = (q) => G.Year.SEASONS[q].name;
  const urls = new WeakMap();
  /** 小图：装进 w × h 的框里，放大到半倍的整数。 */
  function img(c, w, h) {
    if (!urls.has(c)) urls.set(c, c.toDataURL());
    const k = Math.max(1, Math.floor(Math.min(w / c.width, h / c.height) * 2) / 2);
    return `<img src="${urls.get(c)}" style="width:${c.width * k}px;height:${c.height * k}px" alt="" draggable="false">`;
  }
  /** 大图在屏幕上多大：画里一个像素占整数个屏幕点，不糊。大屏一幅占满左边，手机上让出一半给字。 */
  function size() {
    const w = P.cur.body.clientWidth, big = window.matchMedia('(min-width: 700px) and (min-height: 521px)').matches, q = window.devicePixelRatio || 1, u = Math.max(1, Math.floor((big ? 336 : Math.min(192, w * 0.54)) / A.W * q) / q);
    return `width:${A.W * u}px;height:${A.H * u}px`;
  }

  const KIND = { furn: (id) => `摆在小屋里，温馨度 +${F[id].cosy}`, wear: (id) => (G.HATS[id] ? '你戴的' : '你穿的'), his: () => '给他的', frame: () => '相册里用的', hall: () => '摆在小馆大堂里' };
  function show(s) {
    const g = R.find(pick), d = R.def(pick), have = R.has(s, pick), lack = g.tokens - s.bazaar.tokens, n = R.left(s), [where, todo] = have ? PLACE[g.kind](s, pick) : [];
    return `<div class="pz-show"><div class="pz-stage"><canvas style="${size()}" data-a="poke"></canvas>${toy.o && D.turns(pick) > 1 ? `<button data-a="spin" aria-label="转个向">${ico('turn', 'l')}</button>` : ''}</div>
      <div class="pz-what"><b>${esc(d.name)}</b><p>${words(d.desc)}</p><small>${KIND[g.kind](pick)}</small>${have ? `<p class="ok">${words(where)}</p>${todo ? `<button class="act go wide" data-a="go">${todo}</button>` : ''}`
      : `<em>${n > 1 ? `还有 ${n} 天下架` : '今天最后一天'}</em>${lack > 0 ? earn(s, lack) : `<button class="act go wide" data-a="take">换走<small>${g.tokens} 个彩头</small></button>`}`}</div></div>`;
  }
  function card(s, g) {
    const have = R.has(s, g.id), n = R.left(s), t = s.bazaar.tokens;
    const save = g.grand && !have ? `<span class="pz-save"><i style="width:${Math.min(100, Math.round(100 * t / g.tokens))}%"></i><u>${t < g.tokens ? `攒到 ${t}/${g.tokens}` : '攒够了'}</u></span>` : '';
    return `<button class="pz-card${g.grand ? ' grand' : ''}${have ? ' got' : ''}${pick === g.id ? ' look' : ''}" data-a="pick" data-id="${g.id}">${have ? '' : '<i>新</i>'}<span class="pz-pic">${img(A.pic(s, g), g.grand ? 90 : 76, g.grand ? 84 : 60)}</span>
      <span class="pz-tag"><b>${g.grand ? '大奖 · ' : ''}${esc(R.def(g.id).name)}</b>${have ? '<small class="ok">换到了</small>' : `<span>${tok(g.tokens)}<small>${n > 1 ? `还有 ${n} 天` : '最后一天'}</small></span>`}${save}</span></button>`;
  }
  function newPage(s) {
    const list = R.shelf(s), next = R.next(s), n = R.left(s), all = R.count(s), grand = next.grand;
    return `<div class="pz">${show(s)}<div class="pz-side"><div class="sec">${season(R.season(s))}这一批 <small>${n > 1 ? `再摆 ${n} 天` : '明天就换下去'}，过季收起来，明年再摆</small></div>
      <div class="pz-grid">${list.filter((g) => g.grand).concat(list.filter((g) => !g.grand)).map((g) => card(s, g)).join('')}</div>
      <div class="pz-next">${img(A.pic(s, grand), 60, 60)}<p><b>${n > 1 ? `${n} 天后` : '明天'}换成${season(next.season)}那一批</b><span>大奖是「${R.def(grand.id).name}」，${grand.tokens} 个彩头</span><span>四季一共 ${all.all} 样，换到 ${all.got} 样</span></p></div></div></div>`;
  }
  /** 一袋里头：[小图, 字]。 */
  const inside = (b) => b.give.map(([it, n]) => [ico(it, 's'), `${name(it)} ×${n}`]).concat(b.seed ? [[img(G.FarmArt.packet(b.seed), 16, 16), `${name(G.Farm.CROPS[b.seed].item)}种子`]] : [], b.gold ? [[ico('lots', 's'), '签 ×1']] : []);
  function bagPage(s) {
    const lack = R.BAG - s.bazaar.tokens;
    return `<div class="sec">${R.BAG} 个彩头一袋 <small>接下来三袋看得见，换走一袋，后头的往前挪</small></div><div class="pz-bags">${R.bags(s).map((b, i) => `<div class="pz-bag${b.gold ? ' gold' : ''}">
      <small>${['这就换', '下一袋', '再下一袋'][i]}</small>${img(A.bag(b.id, b.give[0][0], b.gold), 126, 92)}<b>${esc(b.name)}</b><ul>${inside(b).map(([pic, t]) => `<li>${pic}${esc(t)}</li>`).join('')}</ul>
      ${i ? '' : lack > 0 ? earn(s, lack) : '<button class="act go wide" data-a="grab">换走</button>'}</div>`).join('')}</div>
      <div class="pz-got${got ? ' on' : ''}">${got || (lack > 0 ? '套圈、捞金鱼、赛螃蟹都给彩头，赶集那天加倍' : `手里的够换 ${Math.floor(s.bazaar.tokens / R.BAG)} 袋`)}</div><div class="note">每第五袋扎着金绳，里头多一支签。袋子换不完，不下架。</div>`;
  }

  const TABS = { new: ['这一季', newPage], bag: ['彩头袋', bagPage], old: ['常备', G.BazaarUI.standing] };
  /** 刚打开：翻到这一季，大图上是还没换的大奖；大奖换过了，就是头一样没换的。 */
  function begin(s) {
    const list = R.shelf(s), left = list.filter((g) => !R.has(s, g.id));
    P.cur.begun = true;
    tab = 'new'; got = '';
    choose((left.find((g) => g.grand) || left[0] || list[0]).id);
    R.look(s);
  }
  P.define('prize', {
    title: STALLS.prize.name,
    sub: () => G.BazaarUI.when(G.state),
    cls: 'bz-sheet pz-sheet',
    render: () => {
      const s = G.state;
      if (!P.cur.begun) begin(s);
      return `<div class="pz-bar"><div class="filters pz-tabs">${Object.keys(TABS).map((id) => `<button data-a="tab" data-id="${id}" class="${id === tab ? 'selected' : ''}">${TABS[id][0]}</button>`).join('')}</div>
        <span class="pz-have" aria-label="手里的彩头">${ico('token')}<b>${s.bazaar.tokens}</b></span></div>${TABS[tab][1](s)}`;
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'poke') return poke();
      if (a === 'spin') { const { o } = toy; o.r = (o.r + 1) % D.turns(o.id); [o.w, o.h] = D.dims(o.id, o.r); return; }
      if (a === 'go') return PLACE[toy.kind](s, pick)[2]();
      if (a === 'earn') { P.close(); return stall(d.id); }
      if (a === 'tab') { tab = d.id; got = ''; P.cur.body.scrollTop = 0; }
      if (a === 'pick') choose(d.id);
      if (a === 'take') { R.redeem(s, pick); poke(); }
      if (a === 'grab') { const [b] = R.bags(s); if (R.grab(s) === 'ok') got = `「${esc(b.name)}」到手：${inside(b).map(([, t]) => esc(t)).join('、')}`; }
      if (a === 'redeem') Z.redeem(s, d.id);
      P.redraw();
      G.UI.refresh();
    },
    tick: () => {
      const c = P.cur.body.querySelector('.pz-stage canvas'), time = (performance.now() - from) / 1000;
      if (!c) return;
      const w = A.W / toy.near, h = A.H / toy.near;
      if (c.width !== w) { c.width = w; c.height = h; }
      toy.t += time - toy.last; if (toy.o) toy.o.t += time - toy.last;
      toy.last = time;
      A.scene(c.getContext('2d'), w, h, G.state, toy, time);
    },
  });
  G.bus.on('home:enter', arrive);

  // ---------- 上新了 ----------

  // 换季那天，和从没来看过的时候提：早上说一声，大按钮领着去，摊子顶上冒个泡
  const SOME = 40;                       // 从没换过东西的，手里有这么多彩头才值得跑一趟
  const call = (s) => R.news(s) && (G.Year.turned(s) || (!s.prize.seen && (s.bazaar.tokens >= SOME || Object.keys(s.bazaar.decor).length > 0)));
  let told = 0;                          // 哪一批说过了
  G.bus.on('home:wake', () => {
    const s = G.state, since = R.since(s);
    if (!call(s) || told === since) return;
    told = since;
    G.UI.toast(`彩头铺上新了：${season(R.season(s))}这一批，大奖是${R.def(R.shelf(s).find((g) => g.grand).id).name}`, 'good');
  });
  G.UI.asks.later.push((s) => (call(s) && !G.Hours.due(s) ? { act: 'prize-new', label: '彩头铺上新了 · 去看看', go: () => stall('prize') } : null));
  G.Render.signs.push(() => {
    const s = G.state, o = G.Map.MARTS.prize, p = G.player;
    if (want && !G.Home.inside && !p.serve && !(p.intent && p.intent.obj && p.intent.obj.act === 'home')) want = '';      // 半路改了主意，回屋就不再替她拿出来
    if (!G.Town.at && G.Sim.where() === 'out' && R.news(s)) G.Render.remind((o.x + o.w / 2) * TILE, (o.y + o.h) * TILE - 66, 'token', true);
  });
})(globalThis.G = globalThis.G || {});
