// 衣橱：左边是阿渔转着身的大样子，右边一格格的衣裳、头饰。有的点一下就换上，没有的先试穿，看中了再买。
// 样子学的是《动森》的衣橱：一格一件，旁边一个会转身的小人。面板参数 { tab: 'dress' | 'hat' }。
(function (G) {
  'use strict';

  const U = (G.WearUI = {});
  const P = G.Panels, W = G.Wear, S = G.Sprites, A = G.WearArt;
  const { ico, esc, phrases: words } = G.UI;
  const TURN = 0.9;                      // 转到每一面停多久（秒）
  const ROUND = ['down', 'right', 'up', 'left'], STEP = [0, 1, 0, 2];
  const PRAISE = 0.1;                    // 当天头一位一定夸一句，往后十位里大约有一位

  let tab = 'dress';                     // 开着哪一页
  let look = { dress: '', hat: '' };     // 左边小人身上的：平常就是真穿着的，试穿时是看中的那样
  let pick = '';                         // 说明写的是哪一样；空串是平常那身
  let turn = 0, shine = 0;               // 转了多久；刚换上，亮晶晶的还剩几秒
  let gift = '';                         // 人家刚送来、还没上过身的
  let praised = 0;                       // 今天有没有人夸过（记日子）

  const thing = (id) => G.HATS[id] || G.CLOTHES[id];
  const isHat = (id) => !!G.HATS[id];
  const urls = {};
  const url = (key, fn) => urls[key] || (urls[key] = fn().toDataURL());
  /** 她穿着这身（戴着这样）的小图。 */
  const photo = (s, id, hat) => { const k = `${id}|${s.tale.met.porter ? 1 : 0}${S.SUIT[id] ? 1 : ''}`; return hat ? url('hat:' + k, () => A.head(s, id)) : url('suit:' + k, () => S.char(S.dressed(s, id)).down[0]); };
  const real = (s) => { look = { dress: s.bazaar.wear, hat: s.wear.hat }; };

  // ---------- 右边：一格一件 ----------

  function card(s, id, hat) {
    const it = thing(id), own = !id || W.has(s, id), on = hat ? s.wear.hat === id : s.bazaar.wear === id;
    const fit = id && it.tags.some((t) => W.today(s).includes(t)), dark = !own && it.from === 'gift', why = !own && !dark && W.whyNot(s, id);
    const say = on ? '穿着' : own ? '' : dark ? '人家送的' : it.from === 'mart' ? '布庄有卖' : it.from === 'prize' ? '彩头铺有换' : why ? '还不卖' : `${ico('coin', 's')}${it.coins}`;
    const cls = ['wr-card', on && 'on', own && 'own', dark && 'dark', why && 'shut', pick === id && isHat(pick) === !!hat && 'look'].filter(Boolean).join(' ');
    return `<button class="${cls}" data-a="pick" data-id="${id}" data-hat="${hat ? 1 : ''}">${fit ? '<i>应景</i>' : ''}<img class="${hat ? 'pate' : ''}" src="${photo(s, id, hat)}" alt="" draggable="false">
      <b>${dark ? '？？？' : id ? it.name : '平常那身'}</b><small>${hat && on ? '戴着' : say}</small></button>`;
  }
  /** 衣橱里列哪几身：布庄还没上架的先不提。 */
  const dresses = (s) => Object.keys(G.CLOTHES).filter((id) => G.CLOTHES[id].from !== 'mart' || G.Bazaar.shown(s, id));
  const grid = (list) => `<div class="wr-grid">${list.join('')}</div>`;
  function dressPage(s) {
    const of = (from) => dresses(s).filter((id) => G.CLOTHES[id].from === from);
    return `<div class="sec">阿锦裁的</div>${grid([card(s, '')].concat(of('jin').map((id) => card(s, id))))}
      <div class="sec">人家送的</div>${grid(of('gift').map((id) => card(s, id)))}
      <div class="sec">大集布庄 <small>${G.Bazaar.level(s) > 2 ? '想要就去大集裁' : '大集升到 3 级，布庄就开张'}</small></div>${grid(of('mart').map((id) => card(s, id)))}
      <div class="sec">彩头铺换的 <small>一季上一批，过季了明年再来</small></div>${grid(of('prize').map((id) => card(s, id)))}`;
  }
  const hatPage = (s) => `<div class="sec">头饰 <small>和衣裳随便搭，戴着的再点一下就摘</small></div>${grid(Object.keys(G.HATS).map((id) => card(s, id, true)))}`;

  // ---------- 左边：大样子和说明 ----------

  const tags = (s, it) => it.tags.map((t) => `<span class="${W.today(s).includes(t) ? 'on' : ''}">${W.TAGS[t].name}</span>`).join('');
  function about(s) {
    if (!pick) return tab === 'hat' ? '<b>什么也没戴</b><p>两个髻，一根红头绳</p>' : '<b>平常那身</b><p>系着围裙，干活最顺手</p>';
    const it = thing(pick), hat = isHat(pick), own = W.has(s, pick), on = hat ? s.wear.hat === pick : s.bazaar.wear === pick;
    if (!own && it.from === 'gift') return `<b>？？？</b><p>${words(it.hint)}</p>`;
    const why = W.whyNot(s, pick), lack = it.coins - s.coins, cap = hat && W.covered({ bazaar: { wear: look.dress } });
    const foot = own ? (on ? (hat ? '<button class="act alt wide" data-a="off">摘下来</button>' : '') : '')
      : it.from === 'mart' ? `<span class="maxed">大集布庄有卖，${it.coins} 金币</span>${why ? `<p class="warn">${words(why)}</p>` : ''}`
      : it.from === 'prize' ? `<span class="maxed">彩头铺${G.Year.SEASONS[G.Prize.find(pick).season].name}那一批里有，${G.Prize.find(pick).tokens} 个彩头</span>`
      : why ? `<span class="maxed">${words(why)}</span>`
      : `<button class="act go wide" data-a="buy" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? `还差 ${lack} 金币` : `${hat ? '买下' : '裁一身'} · ${it.coins} 金币`}</button>`;
    return `<b>${esc(it.name)}</b><p>${words(it.desc)}</p>${it.tags.length ? `<div class="wr-tags">${tags(s, it)}</div>` : ''}${cap ? '<p class="warn">帽子盖着呢，换身衣裳就看得见</p>' : ''}${foot}`;
  }

  // 阿锦说的话，声音很小。按今天最要紧的那个标签说
  const JIN = {
    joy: '今天穿红的，准没错。', fest: '过节呢……穿亮一点嘛。', exam: '先生们都在，长衫最合适。', feast: '办鱼宴呀？厨师那身最精神。',
    snow: '下雪了。斗篷的毛边，我缝了两层。', rain: '蓑衣不漏的。我站在雨里试过。', sea: '海风大，扣子我都钉牢了。',
    spring: '春天了，裙子也该发芽了。', summer: '热吧？袖子我都裁短了。', autumn: '秋天的颜色，我都染好了。', winter: '天冷，棉花我多絮了一层。',
  };
  function jin(s) {
    const today = W.today(s), fit = W.fit(s), best = !fit && W.best(s);
    return `<div class="wr-jin"><img class="face" src="${url('jin', () => S.char(A.JIN).down[0])}" alt="" draggable="false">
      <p><b>阿锦（小声）</b>${words(W.jin(s) || JIN[today[0]])}</p>
      <div class="wr-now${fit ? ' ok' : ''}">${fit ? `<b>${words(fit)}</b><span>今天小费多一成</span>` : `<b>今天应景 <span class="wr-tags">${today.map((t) => `<span class="on">${W.TAGS[t].name}</span>`).join('')}</span></b><span>有一样对上，小费就多一成</span>`}
      ${best ? '<button class="act" data-a="best">帮我搭一身</button>' : ''}</div></div>`;
  }

  P.define('wear', {
    title: '衣橱',
    sub: () => `手上有 ${G.state.coins} 金币`,
    cls: 'wr-sheet',
    render: (arg) => {
      const s = G.state, why = W.why(s);
      if (why) return `<div class="empty">${words(why)}</div>`;
      const hats = Object.keys(G.HATS), all = dresses(s), got = (list) => list.filter((id) => W.has(s, id)).length;
      return `${G.Zhou.panel ? `<div class="zh-nav">${G.ZhouUI.who('wear')}</div>` : ''}${jin(s)}<div class="wr"><div class="wr-me"><canvas width="${A.W}" height="${A.H}" data-a="spin" aria-label="转个身"></canvas><div class="wr-what">${about(s)}</div></div>
        <div class="wr-side"><div class="filters"><button data-a="tab" data-id="dress" class="${tab === 'dress' ? 'selected' : ''}">衣裳 ${got(all)}/${all.length}</button><button data-a="tab" data-id="hat" class="${tab === 'hat' ? 'selected' : ''}">头饰 ${got(hats)}/${hats.length}</button></div>
        ${tab === 'hat' ? hatPage(s) : dressPage(s)}</div></div>`;
    },
    onOpen: (body, arg) => {
      const s = G.state;
      s.wear.seen = 1;
      real(s);
      tab = (arg && arg.tab) || 'dress';
      pick = tab === 'hat' ? s.wear.hat : s.bazaar.wear;
      turn = 0; shine = 0;
      P.redraw();
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'who') { if (d.v !== 'wear') G.ZhouUI.swap(d.v); return; }      // 旁边那只是阿舟的
      if (a === 'spin') { turn = (Math.floor(turn / TURN) + 1) * TURN; return; }
      if (a === 'tab') { tab = d.id; pick = tab === 'hat' ? look.hat : look.dress; }
      if (a === 'best') { W.dressUp(s); real(s); pick = tab === 'hat' ? look.hat : look.dress; shine = 0.7; }
      if (a === 'off') { W.put(s, pick); real(s); }
      if (a === 'buy' && W.buy(s, pick) === 'ok') { real(s); shine = 1; }
      if (a === 'pick') {
        const id = d.id, hat = !!d.hat, kind = hat ? 'hat' : 'dress';
        pick = id;
        if (id && !W.has(s, id)) look[kind] = thing(id).from === 'gift' ? look[kind] : id;       // 没有的先试穿；人家还没送的看不着
        else if (hat || s.bazaar.wear !== id) { W.put(s, id); look[kind] = hat ? s.wear.hat : id; shine = 0.7; }
        else look[kind] = id;
        turn = 0;
      }
      P.redraw();
    },
    onClose: () => { const p = G.player; if (shine && !G.Home.inside) G.Render.burst(p.x, p.y - 12, 8, ['#ffd65a', '#fff6c8', '#ffb0c4'], 34, 60, 0.7); shine = 0; G.UI.refresh(); },
  });

  /** 面板开着：小人慢慢转身，刚换上的时候亮一下。 */
  function twirl(dt) {
    const c = document.querySelector('.wr-me canvas');
    if (!c) return;
    turn += dt;
    if (shine > 0) shine = Math.max(0.01, shine - dt);
    const g = c.getContext('2d'), side = ROUND[Math.floor(turn / TURN) % 4], f = STEP[Math.floor(turn * 5) % 4];
    g.drawImage(A.stage(), 0, 0);
    g.fillStyle = 'rgba(58,36,52,0.22)'; g.fillRect(12, A.FEET - 1, 12, 2);
    g.drawImage(S.char(S.dressed(G.state, look.dress, look.hat))[side][f], A.W / 2 - S.CHAR_AX, A.FEET - S.CHAR_AY);
    if (shine > 0.02) for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + turn * 2, r = 8 + (i % 3) * 3, x = Math.round(18 + Math.cos(a) * r), y = Math.round(17 + Math.sin(a) * r * 0.9), on = Math.floor(turn * 9 + i) % 3;
      g.fillStyle = i % 2 ? '#ffd65a' : '#fffaf0';
      if (on) { g.fillRect(x, y, 1, 1); if (on > 1) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
    }
  }

  U.init = () => {
    G.bus.on('wear:got', ({ id }) => { gift = id; G.UI.toast(`收到「${thing(id).name}」，挂进衣橱了`, 'good'); });
    // 衣橱到日子的那天早上说一声（别的到日子的东西在 ui/toast.js 里说）
    G.bus.on('day:start', () => { const s = G.state; if (!s.wear.seen && G.Gate.today(s).some((q) => q.key === 'wardrobe')) G.UI.toast('小屋里多了只衣橱，条子上只有两个字：阿锦', 'good'); });
    // 客人夸一句：应景的日子，或者身上那身值得单说
    G.Town.hear('customer:served', ({ customer: c }) => {
      const s = G.state;
      if (c.home || !W.praise(s, 0) || !G.Sim.seen(c.actor)) return;
      if (praised === s.day && Math.random() >= PRAISE) return;
      praised = s.day;
      G.Render.float(c.actor.x, c.actor.y - 38, W.praise(s, Math.random()), { color: '#ffe9a8', dur: 2.6 });
    });
    // 底下的大按钮：人家刚送的，一点就换上；阿锦来了，去看看（在楼上忙着就先不提）
    G.UI.asks.later.push((s) => {
      if (gift && W.has(s, gift) && s.bazaar.wear !== gift && s.wear.hat !== gift) return { act: 'wear-new', label: `换上${thing(gift).name}`, go: () => { W.put(s, gift); gift = ''; } };
      return s.day >= 4 && !s.wear.seen && !W.why(s) && G.player.floor !== 2 ? { act: 'wear', label: '看看阿锦送来的衣橱', go: () => P.open('wear') } : null;
    });
  };
  U.update = (dt) => { if (P.current() === 'wear') twirl(dt); };
})(globalThis.G = globalThis.G || {});
