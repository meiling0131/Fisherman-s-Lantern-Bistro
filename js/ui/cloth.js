// 布庄那块面板：左边（手机上在顶上）一面镜子，她和他并排穿着看中的那一对，慢慢转着身，换上了还说两句；右边一张卡是一对，新到的排最前，有了的收在后头。
// 上了新：早上说一声，大按钮领着去，摊子顶上挂个「新」，柜台两头的木头人换上那一对。他还没回来，镜子跟前、柜台边上都只有她的。
// 规则在 places/bazaar.js、places/zhou.js，画在 art/cloth.js。开了局才下载：没到以前点开布庄，是 ui/bazaar.js 里那一页。
(function (G) {
  'use strict';

  const { Bazaar: Z, Zhou: H, Wear: W, Sprites: S, Panels: P, ClothArt: A, Render: R, CLOTHES, HIS, TILE } = G;
  const { ico, esc, phrases: words, toast } = G.UI, { HIM, HER } = G.Story, L = G.ZhouLore, T = A.STAGE;

  G.STALLS.cloth.panel = 'cloth';

  const sold = (t) => Object.keys(t).filter((id) => t[id].from === 'mart');
  /** 一张卡一对：[她那身, 他那身]；铺子里没有配的，那头是空串。 */
  const PAIRS = sold(CLOTHES).map((id) => { const q = H.mate(id); return [id, q && HIS[q].from === 'mart' ? q : '']; }).concat(sold(HIS).filter((q) => CLOTHES[HIS[q].pair].from !== 'mart').map((q) => ['', q]));
  const TURN = 1.3, SIDES = [['down', 'down'], ['right', 'left'], ['up', 'up'], ['left', 'right']], STEP = [0, 1, 0, 2];      // 转到每一面停多久（秒）；两人对着看、背着身、各看一边

  let pick = PAIRS[0], order = null;     // 看中哪一对；这回开着，卡片怎么排：{ fresh, want, have }
  let turn = 0, shine = 0, last = 0;     // 转了多久；刚换上，亮晶晶的还剩几秒；上一帧的时刻
  let said = [], stay = 0;               // 镜子跟前轮着说的 [[谁, 什么]]，谁是空串的是铺子里说一声；头一句还挂几秒。面板盖住了提示条，要说的都说在镜子里

  // ---------- 有了没有 ----------

  const own = (s, id) => (HIS[id] ? H : W).has(s, id), off = (s, id) => (HIS[id] ? H.why(s) || H.whyNot(s, id) : Z.whyNot(s, id));
  /** 这一对里她看得见的：他的衣橱还没到日子，就先不提他那身。 */
  const both = (s, q) => q.filter((id) => id && !(HIS[id] && H.why(s)));
  const had = (s, q) => both(s, q).every((id) => own(s, id));
  const dear = (q) => (CLOTHES[q[0]] || HIS[q[1]]).coins, shut = (s, q) => !!off(s, q[0] || q[1]);
  /** 开面板的时候排好，点着点着不换位置。 */
  function sort(s) {
    const fresh = Z.fresh(s), list = PAIRS.filter((q) => both(s, q).length && (!q[0] || Z.shown(s, q[0]))), isNew = (q) => fresh.includes(q[0]);
    const rest = list.filter((q) => !isNew(q)), cheap = (a, b) => shut(s, a) - shut(s, b) || dear(a) - dear(b);
    return { fresh: list.filter(isNew), want: rest.filter((q) => !had(s, q)).sort(cheap), have: rest.filter((q) => had(s, q)) };
  }

  // ---------- 右边：一张卡一对 ----------

  const urls = {}, url = (key, fn) => urls[key] || (urls[key] = fn().toDataURL());
  /** 卡片上看得见的：他还没回来，成对的只画她那身。 */
  const seen = (s, q) => both(s, q).filter((id) => !HIS[id] || H.home(s) || !q[0]);
  /** 两人并排的小图；只一个人就是一个人。 */
  function photo(s, q) {
    const list = seen(s, q);
    return `<img src="${url(list.join() + (s.tale.met.porter ? 1 : 0), () => {
      const c = G.Px.make(16 + (list.length - 1) * 14, 24), g = c.getContext('2d');
      list.forEach((id, i) => g.drawImage(S.char(HIS[id] ? S.him(s, [id, '', '']) : S.dressed(s, id)).down[0], i * 14, 0));
      return c;
    })}" style="width:${list.length > 1 ? 90 : 48}px" alt="" draggable="false">`;
  }
  function card(s, q, fresh) {
    const list = both(s, q), look = seen(s, q), id = q[0] || q[1], why = !had(s, q) && off(s, id), lack = list.filter((k) => !own(s, k)), on = q[0] ? s.bazaar.wear === q[0] : H.home(s) && s.zhou.wear === q[1];
    const say = on ? '穿着呢' : !lack.length ? '有了' : why ? esc(why) : lack.length < list.length ? (HIS[lack[0]] ? '还差他那身' : '还差你那身') : `${look.length > 1 ? '各' : ''}${ico('coin', 's')}${dear(q)}`;
    return `<button class="wr-card cl-card${on ? ' on' : ''}${!lack.length ? ' own' : ''}${why ? ' shut' : ''}${q === pick ? ' look' : ''}" data-a="pick" data-id="${id}">${fresh ? '<i>新到</i>' : ''}${photo(s, q)}
      <b>${look.map((k) => `<span>${(CLOTHES[k] || HIS[k]).name}</span>`).join('')}</b><small>${say}</small></button>`;
  }
  /** 底下一句：下一对哪天来、是哪一季的；都来齐了，就说还能上哪儿找。 */
  function next(s) {
    const q = Z.soon(s), far = PAIRS.filter(([a]) => a && CLOTHES[a].rack === 'town' && !Z.onRack(s, a)).length;
    if (!q) return `<div class="note">${words(far ? `应季的都上齐了。外镇的还有 ${far} 对，去过那个镇就能裁` : PAIRS.every((k) => had(s, k)) ? '布庄里的，都在你们衣橱里了' : '都上齐了，慢慢挑')}</div>`;
    const c = CLOTHES[q.id], when = q.days < 2 ? '明天' : `再过 ${q.days} 天`;
    return `<div class="pz-next cl-next">${photo(s, PAIRS.find(([a]) => a === q.id))}<p><b>${when}赶集，再上一对</b><span>${words(c.rack === 'last' ? `压箱底的，一身 ${c.coins} 金币，先攒着` : `${G.Year.SEASONS[c.rack].name}的样子，一身 ${c.coins} 金币`)}</span></p></div>`;
  }
  const sec = (name, list, fresh) => (list.length ? `<div class="sec">${name}</div><div class="wr-grid cl-grid">${list.map((q) => card(G.state, q, fresh)).join('')}</div>` : '');

  // ---------- 左边：镜子底下 ----------

  /** 一身一行：名字、说明，一颗按钮。 */
  function row(s, id) {
    const he = !!HIS[id], it = he ? HIS[id] : CLOTHES[id], home = H.home(s), why = !own(s, id) && off(s, id), lack = it.coins - s.coins, act = `data-a="${he ? 'his' : 'hers'}" data-id="${id}"`, done = (t) => `<span class="maxed">${words(t)}</span>`;
    const btn = own(s, id) ? (he && !home ? (s.zhou.sent[id] ? done(s.zhou.read[id] ? '他收到了，正穿着' : '捎去了，等他回话') : `<button class="act alt" data-a="send" data-id="${id}">托驿站捎去</button>`)
      : (he ? s.zhou.wear : s.bazaar.wear) === id ? done(he ? '他穿着呢' : '穿着呢') : `<button class="act alt" ${act}>${he ? '给他换上' : '换上'}</button>`)
      : why ? done(why) : `<button class="act go" ${act} ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `差 ${lack}` : he ? '给他裁一身' : '裁一身'}<small>${it.coins} 金币</small></button>`;
    return `<div class="cl-row"><p><b>${esc(it.name)}</b>${words(it.desc)}</p>${btn}</div>`;
  }
  /** 镜子边上：哪些日子应景，是不是一对，两身一口气裁了。 */
  function about(s) {
    const [a, b] = pick, list = both(s, pick), it = CLOTHES[a] || HIS[b], today = W.today(s), home = H.home(s), lack = list.filter((id) => !own(s, id)), sum = lack.reduce((n, id) => n + (CLOTHES[id] || HIS[id]).coins, 0);
    const mate = !a ? HIS[b].pair : !b && home && H.mate(a), kept = mate && own(s, mate), two = home && (H.pair(s) && pick[0] === s.bazaar.wear);
    const line = two ? '<p class="zh-pair on">两人穿成了一对，晚市的小费多半成</p>' : list.length > 1 ? (home ? '<p class="zh-pair">两人穿成一对，晚市的小费多半成</p>' : '')
      : kept ? `<p class="zh-pair">跟${a ? '他' : '你'}的「${(CLOTHES[mate] || HIS[mate]).name}」是一对</p>` : !a ? `<p class="zh-pair">跟阿锦裁的「${CLOTHES[mate].name}」是一对</p>` : '';
    const btn = list.length < 2 || list.some((id) => off(s, id) && !own(s, id)) ? '' : lack.length > 1 ? `<button class="act go" data-a="both" ${s.coins < sum ? 'disabled' : ''}>两身都裁<small>${sum} 金币</small></button>` : !lack.length && home && !two ? '<button class="act" data-a="both">两人都换上</button>' : '';
    return `<div class="cl-what"><div class="wr-tags">${it.tags.map((t) => `<span class="${today.includes(t) ? 'on' : ''}">${W.TAGS[t].name}</span>`).join('')}</div>${line}${btn}</div>${list.map((id) => row(s, id)).join('')}`;
  }

  // ---------- 点了什么 ----------

  const linger = () => (said.length ? 1.6 + said[0][1].length * 0.085 : 0);
  const speak = (...list) => { said = list.filter((q) => q && q[1]); stay = linger(); shine = 1; };
  /** 这几身，没有的裁了，有了的换上，再说上两句。镜子里看的是一整套：头上另戴着的，先收进衣橱。 */
  function dress(s, list) {
    const home = H.home(s), off = [], done = list.filter((id) => {
      const he = !!HIS[id], had = own(s, id), hat = he ? home && s.zhou.hat : s.wear.hat;
      if (!(he ? (had ? H.put(s, id) : H.buy(s, id, 'mart') === 'ok') : had ? Z.wear(s, id) : Z.dress(s, id) === 'ok')) return false;
      if (he && !had) G.Audio.play('coin');
      if (hat && (CLOTHES[id] || HIS[id]).look.pin) { (he ? H : W).put(s, hat); off.push((G.HATS[hat] || HIS[hat]).name); }
      return true;
    }), his = done.find((id) => HIS[id]), two = home && H.pair(s);
    if (!done.length) return;
    speak(off.length && ['', `「${off.join('」「')}」先收进衣橱了`], his ? (home ? [HIM, L.WEAR[his]] : ['', '他那身先叠着。想叫他先穿上，就托驿站捎去']) : home && [HIM, H.see(s)], two && [HER, L.PAIR[two]]);
    if (two) G.Audio.play('chime');
  }
  const ON = {
    spin() { turn = (Math.floor(turn / TURN) + 1) * TURN; return true; },
    pick(s, d) { pick = PAIRS.find((q) => (q[0] || q[1]) === d.id); turn = 0; said = []; },
    hers: (s, d) => dress(s, [d.id]),
    his: (s, d) => dress(s, [d.id]),
    both: (s) => dress(s, both(s, pick)),
    send(s, d) { if (H.send(s, d.id) === 'ok') speak(['', '交给驿站了。明天一早，桌上就有他的回话']); },
    closet() { P.open('wear'); return true; },
  };

  P.define('cloth', {
    title: G.STALLS.cloth.name,
    sub: () => `手上有 ${G.state.coins} 金币`,
    cls: 'wr-sheet zh-sheet cl-sheet',
    render: () => {
      const s = G.state;
      if (!P.cur.begun) {
        P.cur.begun = true;
        order = sort(s); turn = shine = 0; said = []; last = performance.now();
        pick = order.fresh[0] || order.want.find((q) => !shut(s, q)) || order.have[0] || order.want[0];
        Z.looked(s);
      }
      return `<div class="wr"><div class="wr-me cl-me"><div class="cl-glass"><canvas width="${T.w}" height="${T.h}" data-a="spin" aria-label="转个身"></canvas><p class="zh-say" hidden></p></div>${about(s)}</div>
        <div class="wr-side">${sec('新到的', order.fresh, true)}${sec('还没有的', order.want)}${sec('有了的', order.have)}${next(s)}
        <button class="act alt wide" data-a="closet">打开衣橱，看看别的<small>阿锦裁的、人家送的，还有头饰</small></button></div></div>`;
    },
    on: (a, d) => { if (!ON[a] || ON[a](G.state, d) === true) return; P.redraw(); G.UI.refresh(); },
    tick: () => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), c = P.cur.body.querySelector('canvas');
      last = now; turn += dt; shine = Math.max(0, shine - dt);
      if (!c) return;
      mirror(c.getContext('2d'));
      if (said.length && (stay -= dt) <= 0) { said.shift(); stay = linger(); }
      const [who, text] = said[0] || ['', ''], box = c.nextElementSibling;
      if (box.textContent !== text) { box.hidden = !text; box.innerHTML = words(text); box.className = `zh-say cl-say${who === HIM ? ' him' : who === HER ? ' her' : ''}`; }
    },
    onClose: () => { const p = G.player; if (shine && !G.Town.at) R.burst(p.x, p.y - 12, 8, ['#ffd65a', '#fff6c8', '#ffb0c4'], 34, 60, 0.7); shine = 0; G.UI.refresh(); },
  });

  /** 镜子里：两人一起转身，先对看一眼，再一起背过去。 */
  function mirror(g) {
    const s = G.state, [a, b] = pick, home = H.home(s), side = SIDES[Math.floor(turn / TURN) % 4], f = STEP[Math.floor(turn * 5) % 4], x = home ? T.her : T.one;
    const she = a || (own(s, HIS[b].pair) ? HIS[b].pair : s.bazaar.wear), mate = b || H.mate(a), he = b || (home && mate && own(s, mate) ? mate : s.zhou.wear), pin = (t, id) => id && t[id].look.pin;
    g.drawImage(A.stage(), 0, 0);
    if (home && HIS[he] && HIS[he].pair === she) g.drawImage(G.SchoolArt.knot(), 18, Math.round(Math.sin(turn * 2)));
    g.fillStyle = 'rgba(58,36,52,0.22)';
    for (const q of home ? [x, T.him] : [x]) g.fillRect(q - 6, T.foot - 1, 12, 2);
    g.drawImage(S.char(S.dressed(s, she, pin(CLOTHES, she) ? '' : s.wear.hat))[side[0]][f], x - S.CHAR_AX, T.foot - S.CHAR_AY);
    if (home) S.figure(g, S.him(s, [he, pin(HIS, he) ? '' : s.zhou.hat, s.zhou.hold]), side[1], f, T.him - S.CHAR_AX, T.foot - S.CHAR_AY);
    if (shine) for (let i = 0; i < 12; i++) {
      const n = Math.floor(turn * 9 + i) % 3, q = i * 0.9 + turn * 2, r = 8 + (i % 3) * 3, X = Math.round((home && i % 2 ? T.him : x) + Math.cos(q) * r), Y = Math.round(T.foot - 12 + Math.sin(q) * r * 0.9);
      g.fillStyle = i % 4 < 2 ? '#ffd65a' : '#fffaf0';
      if (n) g.fillRect(X, Y, 1, 1);
      if (n > 1) { g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); }
    }
  }

  // ---------- 摊子跟前 ----------

  const o = G.Map.MARTS.cloth, FOOT = (o.y + o.h) * TILE + 4, here = (s) => !G.Town.at && Z.open(s, 'cloth');
  /** 柜台两头的木头人，穿着刚上的那一对；紧挨着柜台，手指点着它们也算点着布庄。 */
  R.things.push((add) => {
    const s = G.state;
    if (!here(s)) return;
    const line = Z.line(s).filter((q) => q.day <= s.day), id = Z.fresh(s)[0] || (line.length ? line[line.length - 1].id : ''), him = id && H.home(s) && H.mate(id);
    if (id) add(FOOT, A.doll(S.dressed(s, id)), o.x * TILE - 4, FOOT - 26);
    if (him) add(FOOT, A.doll(S.him(s, [him, '', ''])), (o.x + o.w) * TILE - 12, FOOT - 26);
  });
  R.signs.push(() => { const s = G.state; if (here(s) && G.Sim.where() === 'out' && Z.fresh(s).length) R.remind((o.x + o.w / 2) * TILE, FOOT - 70, 'cloth_new', true); });

  // 上了哪几对，早上说一声；大按钮只提当天，不天天催
  let of = null, told = '', asked = '', since = 0;
  /** 眼下还没看过的几对；换了一局，从头说起。 */
  const batch = (s) => { if (of !== s) { of = s; told = asked = ''; } return Z.fresh(s); };
  G.bus.on('home:wake', () => {
    const s = G.state, list = batch(s), now = list.join(), q = list[0];
    if (!q || now === told) return;
    told = now;
    toast(list.length > 1 ? `布庄上新了：${list.length} 对没见过的衣裳` : `布庄上新了：${CLOTHES[q].name}${H.home(s) ? `和${HIS[H.mate(q)].name}` : ''}`, 'good');
  });
  G.UI.asks.later.push((s) => {
    const now = batch(s).join();
    if (!now || G.Hours.due(s)) return null;
    if (now !== asked) { asked = now; since = s.day; }
    return since === s.day ? { act: 'cloth-new', label: '布庄上新了 · 去看看', go: () => { const q = G.map.objects.find((k) => k.act === 'bazaar' && k.id === 'cloth'); if (q) G.Sim.visit(q); } } : null;
  });
})(globalThis.G = globalThis.G || {});
