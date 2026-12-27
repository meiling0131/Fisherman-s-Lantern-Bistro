// 鱼汛在界面上的样子：顶上的横幅、大按钮上那句、老周捎的话、头一回抓到新鱼的那张卡片、日程和日结里的几句。
// 规则在 village/events.js（普通的）、village/shoal.js（稀罕的）。
(function (G) {
  'use strict';

  const R = (G.RunUI = {}), U = G.UI, P = G.Panels, E = G.Events, TILE = G.TILE;
  const { ico, esc } = U, { itemName, price } = P;
  const WHERE = { river: '河边', sea: '海边' }, NTH = ['头一波', '第二波', '第三波'], N = ['', '一', '两', '三'];
  const SEASON = { spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' };
  const when = (sp) => SEASON[Object.keys(E.SEASON).find((k) => E.SEASON[k] === sp)];

  /** 只有汛里才有的四种：一句来历。 */
  const LORE = {
    daoyu: '开春头一拨，逆着水往上游。清明以前，鱼骨软得能一起咽下去；过了清明，硬得像针。',
    shiyu: '年年端午前后从海里回来，到日子就来，到日子就走，所以叫「时鱼」。一身的油都在鳞底下，下锅不刮鳞。',
    sisai: '鳃边两道红，看着像长了四片鳃。从前有个人在外头做官，见秋风起，想起家里这口汤，官也不做就回去了。',
    wuyu: '年年冬至前后来，说来就来，老渔夫叫它信鱼。肚里那副子，压平了晒干，比鱼还金贵。',
  };

  // ---------- 各处说的那几句：钟点、地方都从定好的那一趟里拿 ----------

  const fish = (p) => [...new Set(p.waves.map((w) => w[0]))].map(itemName).join('、');
  const what = (p) => (p.cls === 'feast' ? `${WHERE[p.kind]}过一小群${fish(p)}，正好备鱼宴` : `${WHERE[p.kind]}来${fish(p)}，${N[p.waves.length]}波`);
  /** 日程里的一行。过去了的说抓到几条。 */
  R.row = (s, p) => what(p) + (!s.daily.fired[p.key] ? '' : p.got ? `。抓到 ${p.got} 条` : '。错过了');
  /** 早上捎来的话。 */
  const word = (p) => `${G.fmtTime(p.at)}，${what(p)}`;
  /** 日结里那句：明天有稀客。没有是空串。 */
  R.omen = (s) => {
    const p = E.omen(s);
    return p ? `<div class="feast-end omen">${ico('wave', 'xl')}<div><b>明天要来稀客</b><span>老周看了水色，说是${p.key === 'am' ? '一早' : '下午'}的事。来的是谁、在哪儿，天亮了捎话来。</span></div></div>` : '';
  };
  /** 鱼册里：这种鱼在哪儿。 */
  R.home = (sp) => `${when(sp)}，跟着鱼汛来`;
  /** 鱼册底下：见过的稀客，各是什么来历。 */
  R.lore = (s) => {
    const met = Object.keys(LORE).filter((sp) => s.stats.caught[sp] || s.run.seen[sp]);
    return met.length ? `<div class="sec">稀客的来历</div>${met.map((sp) => `<div class="note"><u>${itemName(sp)}</u>${LORE[sp]}</div>`).join('')}` : '';
  };
  /** 去弄这种鱼：今天就来的，领到岸边；不然说一声要等。 */
  R.seek = (sp) => {
    const s = G.state, p = E.due(s);
    P.close();
    if (p && p.waves.some((w) => w[0] === sp)) { U.toast(`${word(p)}。先去等着`, 'good'); if (E.soon(s)) go(); return; }
    U.toast(`${itemName(sp)}只跟着稀罕的鱼汛来，${when(sp)}最多见。${E.rare(s) ? '水色一变，老周头天晚上就捎信' : '等水车、起网机都转起来，老周就替你盯着'}`);
  };

  // ---------- 横幅、大按钮 ----------

  const BEACH = { x: 19, y: 29 };       // 普通的汛走海边时，站在这儿够得着
  const center = (at) => ({ x: at.x * TILE + 8, y: at.y * TILE + 8 });
  /** 去岸边。 */
  function go() {
    const run = E.run, p = E.soon(G.state);
    if (p) G.Sim.navigate(center(E.STAND[p.kind]));
    else if (run) G.Sim.navigate(center(run.kind === 'sea' ? BEACH : G.map.spots.fisherRiver[1]));
  }
  const waiting = () => { const q = E.shore.guide(G.state); return !!q && q.hush; };      // 已经站在岸边了
  U.strips.run = {
    data: (s) => {
      const run = E.run, p = E.soon(s);
      if (run && !run.rare) return { icon: 'wave', text: run.kind === 'sea' ? '海边来鱼汛了，快去' : '河里来鱼汛了，快去', n: run.streak > 1 ? `连抓 ${run.streak}` : `${run.caught} 条`, frac: 1 - run.t / run.dur };
      if (run) { const w = run.waves[run.wave]; return { icon: w.sp, text: `${NTH[run.wave]} · ${itemName(w.sp)}`, n: `${run.caught}/${run.total} 条`, frac: 1 - run.t / run.dur }; }
      return p && { icon: p.waves[0][0], text: `${G.fmtTime(p.at)} ${WHERE[p.kind]}来${fish(p)}`, n: `${N[p.waves.length]}波`, frac: (p.at - s.clock) / E.SOON };
    },
    tap: () => (E.soon(G.state) && waiting() ? U.toast('就在这儿等，游到跟前会慢下来') : go()),
  };
  U.asks.here.unshift((s) => {                   // 一趟就半分钟，排在地里、池子边的事前头
    const p = E.soon(s), run = E.run;
    if (!p) return null;
    const name = run ? itemName(run.waves[run.wave].sp) : fish(p);
    if (!waiting()) return { act: 'run', label: run ? `${name}来了 · 去${WHERE[p.kind]}` : `${G.fmtTime(p.at)} 来${name} · 去${WHERE[p.kind]}`, go };
    const n = run && E.shore.near(G.player), next = run && (!run.t || G.fish.some((f) => f.run && !f.out) ? name + '这就到' : '下一波这就来');
    return n ? { act: 'spear', label: n.label, go: () => E.shore.near(G.player) && G.Sim.act() } : { act: 'wait', label: run ? next + ' · 盯着水面' : `${G.fmtTime(p.at)} 来${name} · 在这儿等`, go: () => U.toast('游到跟前会慢下来，那时候再出手') };
  });

  // ---------- 老周的话，头一回到手的那张卡片：关着门、手上没事的时候才拿出来 ----------

  R.due = (s) => E.rare(s) && (!s.run.told || s.run.news.length > 0) && !s.open && !G.customers.length;
  R.play = (s) => {
    if (s.run.told) return P.open('runfish', s.run.news[0]);
    const p = E.due(s), say = (text) => [G.Story.FATHER, text];
    s.run.told = 1;
    G.Talk.play([say('河里有水车，海里有起网机。好。寻常的鱼有它们捞着，用不着我喊了。'), say('往后我只替你盯稀罕的。水色一变，头天晚上就给你捎信。'),
      say(p ? `今天就有一趟：${word(p)}。一共没几条，早点去等着。` : '隔两三天准有一趟。来了别贪睡，一共没几条。')], () => {});
  };
  P.define('runfish', {
    title: (sp) => `头一回抓到${itemName(sp)}`,
    sub: () => '稀客',
    dialog: true,
    onOpen: () => { G.state.run.news.shift(); G.Audio.play('found'); },
    render: (sp) => {
      const s = G.state, id = E.dishOf(sp), can = G.Cooking.wokMax(s, id), needs = Object.keys(G.RECIPES[id].needs);
      const low = !G.Cooking.unlocked(s, id);
      return `<div class="poster">${ico(sp, 'xl')}<div><b>${itemName(sp)}</b><span>${s.records[sp] ? `最大 ${s.records[sp]} 厘米` : `大的有 ${G.FISH[sp].cm} 厘米`}</span></div></div>
        <div class="ask">${U.phrases(LORE[sp])}</div>
        <div class="row food">${ico(id, 'l')}<div><div class="name">学会了${esc(G.RECIPES[id].name)} ${price(G.menuPrice(s, id, true))}</div>
          <div class="needs">${needs.map((it) => `<span class="need ${s.inv[it] ? 'ok' : 'lack'}">${ico(it, 's')}${itemName(it)} ${s.inv[it] || 0}</span>`).join('')}</div>
          <div class="desc">${low ? '灶台 2 级就能做。' : ''}要点了名，厨师才动这种鱼；也不会自己卖掉。</div></div></div>
        <div class="btns"><button class="act${can ? ' alt' : ' wide go'}" data-a="ok">收下</button>${can ? '<button class="act go" data-a="cook">去做这道菜</button>' : ''}</div>`;
    },
    on: (a, d, sp) => { P.close(); if (a === 'cook') G.Sim.cook(E.dishOf(sp)); },
  });

  // ---------- 来了、过去了 ----------

  R.init = () => {
    const on = G.Town.hear, title = (text, sub) => {
      const { x, y } = G.Render.middle(0.3);
      G.Render.float(x, y, text, { size: 14, color: G.PAL.gold, dur: 2.2 });
      if (sub) G.Render.float(x, y + 14, sub, { size: 8, color: '#fff6c8', dur: 2.2 });
    };
    on('home:wake', () => { const s = G.state, p = E.due(s); if (p && s.run.told) U.toast(`老周捎话：${word(p)}`, 'good'); });
    on('run:start', (e) => {
      if (e.rare) title(`${itemName(e.sp)}来了`, waiting() ? `一共${N[e.waves]}波，一波不漏多送一条` : `在${WHERE[e.kind]}，一共${N[e.waves]}波，快去`);
    });
    on('run:wave', (e) => title(e.i === e.n - 1 ? '最后一波' : NTH[e.i] + '来了', itemName(e.sp)));
    on('run:end', (e) => { if (e.rare) U.toast(e.caught >= e.total ? `鱼汛过去了：${e.total} 条，一条没漏！` : `鱼汛过去了：来了 ${e.total} 条，抓到 ${e.caught} 条`, 'good'); });
    on('run:lost', (e) => U.toast(e.n ? `没赶上${itemName(e.sp)}。${e.who}在${WHERE[e.kind]}替你拦下 ${e.n} 条，放进鱼篓了` : `${itemName(e.sp)}来过又走了，这回错过了`, e.n ? 'good' : ''));
  };
})(globalThis.G = globalThis.G || {});
