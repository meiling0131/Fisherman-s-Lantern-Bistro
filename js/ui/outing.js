// 外头玩法的界面：换东西的摊子、游记、看见一处景弹出来的明信片、滑坡时顶上的横幅，还有该说的提示。规则在 places/outing.js，画在 view/outing.js。
(function (G) {
  'use strict';

  const V = (G.OutingUI = {});
  const P = G.Panels, O = G.Outing, { ico, esc, node } = G.UI;
  let layer = null;

  // ---------- 换东西 ----------
  const pile = (list, s) => Object.keys(list).map((it) => `<span class="need${s ? (O.have(s, it) < list[it] ? ' lack' : ' ok') : ''}">${ico(O.icon(it), 'l')}<i>${esc(O.name(it))} ${s ? `${O.have(s, it)}/${list[it]}` : `×${list[it]}`}</i></span>`).join('');
  P.define('swap', {
    title: () => G.TOWNS[G.Town.at].out.swap.name,
    sub: () => '拿东西换东西',
    render: () => {
      const s = G.state, due = O.due(s), q = G.TOWNS[G.Town.at].out.swap;
      if (due) return `<div class="note">${q.away}再过 ${due} 天回来。</div>`;
      return O.offers(s).map((o) => `<div class="row trade${o.done ? ' off' : ''}"><div class="needs">${pile(o.want, s)}</div><b class="turn">→</b><div class="needs">${pile(o.give)}</div>
        <div class="acts"><button class="act" data-a="trade" data-i="${o.i}" ${o.done || o.short ? 'disabled' : ''}>${o.done ? '换过了' : '换'}</button></div></div>`).join('') + `<div class="note">${q.say}</div>`;
    },
    on: (a, d) => { if (a === 'trade' && O.trade(G.state, +d.i)) { P.redraw(); G.UI.refresh(); } },
  });

  // ---------- 游记 ----------
  let kept = { key: '', shots: {} };                             // 裁好的：哪一处、记了哪几格
  const shots = (page) => {
    const seen = page.list.filter((q) => q.seen), key = page.id + seen.map((q) => q.id);
    if (kept.key !== key) kept = { key, shots: G.OutingView.shots(page.id, seen) };
    return kept.shots;
  };
  /** 翻得开的几页：画还没下载到的先不翻。 */
  const book = () => O.pages(G.state).filter((p) => G.TownArt.ready(p.id));
  P.define('journal', {
    title: '游记',
    sub: (arg) => { const q = book().find((p) => p.id === arg.id); return `${q.name} ${q.n}/${q.list.length}`; },
    cls: 'journal-sheet',
    render: (arg) => {
      const pages = book(), page = pages.find((p) => p.id === arg.id), pics = shots(page), { gift } = G.TOWNS[arg.id].out;
      return `${pages.length > 1 ? P.seg('turn', pages.map((p) => [p.id, p.name]), arg.id) : ''}
        <div class="shots">${page.list.map((q) => (q.seen
          ? `<figure class="shot"><img src="${pics[q.id]}" alt="" draggable="false"><figcaption><b>${esc(q.name)}</b><small>第 ${q.seen} 天</small><p>${G.UI.phrases(q.say)}</p></figcaption></figure>`
          : `<figure class="shot blank"><i>${q.night ? ico('moon', 'l') : '？'}</i><figcaption><b>${esc(q.name)}</b></figcaption></figure>`)).join('')}</div>
        <div class="note">${page.n < page.list.length ? `走到跟前就记一格。${gift ? '记满了，那边有人送你一样东西。' : ''}` : `记满了。${page.name}来的客人比从前更多。`}</div>`;
    },
    on: (a, d, arg) => { if (a === 'turn') { arg.id = d.v; P.redraw(); } },
  });
  /** 翻开游记：在外头翻到这一处，在家翻到头一页。 */
  V.open = (id) => { const pages = book(); if (pages.length) P.open('journal', { id: (pages.find((p) => p.id === (id || G.Town.at)) || pages[0]).id }); };
  /** 驿站、回村的车上那个按钮；还没有可看的是空串。 */
  V.button = (id) => { const page = book().find((p) => p.id === id); return page ? `<button class="act alt" data-a="journal" data-id="${id}">${ico('journal', 's')}游记 ${page.n}/${page.list.length}</button>` : ''; };

  // ---------- 明信片 ----------
  const STAY = 4.2;                                              // 弹出来几秒自己收（秒）
  let card = null, left = 0;
  const drop = () => { if (!card) return; const c = card; card = null; c.classList.add('out'); setTimeout(() => c.remove(), 300); };
  function snap({ id, sight, n, all }) {
    if (card) card.remove();
    card = node(`<button class="postcard"><img src="${G.OutingView.shots(id, [sight])[sight.id]}" alt="" draggable="false"><b>${esc(sight.name)}</b><span>${G.UI.phrases(sight.say)}</span><small>游记 ${n}/${all}</small></button>`);
    card.addEventListener('click', () => { drop(); V.open(id); });
    layer.appendChild(card);
    left = STAY;
  }
  V.update = (dt) => { if (card && !G.Talk.on() && !G.Scenes.on() && (left -= dt) < 0) drop(); };      // 说话的时候收着（见 ui.css）、画像的时候盖住了，完了再亮一会儿

  V.init = (hud, root) => {
    const on = G.Town.hear, { toast } = G.UI;
    layer = root;
    G.UI.strips.slide = { data: () => O.run && { icon: 'slide', text: O.run.q.name, n: `${O.run.q.gem} ${O.run.n}/${O.run.all}`, frac: O.run.s / O.run.L.len }, tap: () => {} };
    on('out:sight', snap);
    on('town:back', drop);
    on('out:full', ({ id, gift }) => toast(`${G.TOWNS[id].name}的游记记满了${gift ? `。收到一样礼：${G.FURNITURE[gift].name}，放在小屋里` : ''}`, 'good'));
    on('out:dug', (e) => { if (e.all && e.have >= e.all) toast(`${e.name}找齐了`, 'good'); else if (e.all && e.have === 1) toast(`挖到头一样${e.name}`, 'good'); });
  };
})(globalThis.G = globalThis.G || {});
