// 版本公告的面板：老存档头一回打开新版弹出来，设置里随时能看；从前每一版也翻得到。话都在 story/news.js。
(function (G) {
  'use strict';

  const P = G.Panels, { ico } = G.UI;
  let going = false;                      // 点了一样去看，看完还回到这张单子
  let seen = '';                          // 从前的更新里，摊开的是哪一版

  /** 一版里的各条。live 为真时点得开。 */
  function rows(v, live) {
    return v.groups.map(([title, list], g) => `<div class="sec">${title}</div>` + list.map(([icon, name, text, panel], i) => {
      const body = `${ico(icon, 'l')}<span><b class="name">${name}</b><span class="desc">${text}</span></span>`;
      return live && panel ? `<button class="row news" data-a="see" data-g="${g}" data-i="${i}">${body}<i>›</i></button>` : `<div class="row news still">${body}</div>`;
    }).join('')).join('');
  }
  const line = (v) => `<button class="row ver${v.v === seen ? ' on' : ''}" data-a="ver" data-id="${v.v}"><b class="num">${v.v}</b><span class="name">${v.name}</span><small>${v.date}</small><i>›</i></button>`;
  /** 好久没来，跳过去没看着的几版。 */
  const passed = () => G.VERSIONS.slice(1).filter((v) => v.news > G.state.news);

  P.define('fresh', {
    title: () => `${G.VERSION} ${G.VERSIONS[0].name}`,
    sub: '村里添了新东西',
    cls: 'fresh-sheet',
    render: () => `<p class="lead">${G.VERSIONS[0].line}</p>${rows(G.VERSIONS[0], true)}${passed().length ? `<div class="sec">你不在的时候，还添过</div>${passed().map(line).join('')}` : ''}
      <button class="act wide alt" data-a="older">从前的更新</button><button class="act wide go" data-a="ok">知道了</button>`,
    on: (a, d) => {
      if (a === 'ok') { P.close(); return; }
      if (a === 'older' || a === 'ver') { going = true; seen = d.id || ''; P.open('versions'); return; }
      if (a !== 'see') return;
      const [, , , panel, arg] = G.VERSIONS[0].groups[+d.g][1][+d.i];
      going = true;
      P.open(panel, arg);
    },
    onClose: () => { if (going) going = false; else G.state.news = G.NEWS; },
  });

  P.define('versions', {
    title: '从前的更新',
    sub: () => `现在是 ${G.VERSION}`,
    cls: 'fresh-sheet',
    render: () => G.VERSIONS.slice(1).map((v) => line(v) + (v.v === seen ? `<div class="ver-body">${rows(v)}</div>` : '')).join(''),
    on: (a, d) => { if (a === 'ver') { seen = seen === d.id ? '' : d.id; P.redraw(); } },
  });
})(globalThis.G = globalThis.G || {});
