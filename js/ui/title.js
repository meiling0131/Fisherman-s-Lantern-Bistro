// 标题页：打开游戏先看见它，点「继续游戏」进去。重新开始也在这儿问一声，从别处搬存档也从这儿进。
(function (G) {
  'use strict';

  const U = G.UI;
  let page = null;
  const hud = (on) => document.getElementById('hud').classList.toggle('hidden', !on);

  /** 从桌面图标打开的：它和浏览器里各存各的，头一回打开是空的。 */
  const desk = U.desk = () => !G.Save.boxed() && (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches);
  /** 最底下那句话：进度有什么不对，就先说这个。said 是为什么回到标题页的。 */
  function foot(hasSave, said) {
    const st = G.Save.status;
    const say = st.lost ? '上回的进度没读出来。原样收着，没有丢，在「搬存档」里。' : st.local === 'off' ? '这个浏览器存不住进度，关掉就没了。' : hasSave ? said
      : desk() ? '桌面版另存一份进度。在浏览器里玩过的，点「搬存档」接过来。' : '在别的浏览器、别的设备上玩过的，点「搬存档」接过来。';
    return say ? `<p class="foot say">${U.phrases(say)}</p>` : `<p class="foot">${G.VERSION} ${G.VERSIONS[0].name}　进度会自动保存</p>`;
  }

  /** 从第一天重新来：先问一声，点了头才清存档；done 是新的一局摆好以后做的。 */
  U.restart = (done) => G.Panels.confirm({
    title: '重新开始',
    text: `从第一天重新来。\n现在这份${G.Save.fate()}。`,
    yes: '重新开始', no: '算了',
    onYes: () => { if (G.Save.wipe()) { G.Main.begin(G.newState()); done(); } },
  });

  U.syncTitleAccount = () => {
    if (!page || !G.Account) return;
    const host = page.querySelector('.title-acct-slot');
    if (host) host.innerHTML = G.Account.titleHtml();
    const h1 = page.querySelector('h1');
    if (h1 && G.Account.isSignedIn()) h1.textContent = G.Account.bistroName();
    else if (h1) h1.textContent = '渔火小馆';
  };

  U.showTitle = (hasSave, said) => {
    G.Sim.paused = true;
    G.Toasts.hush();
    hud(false);
    if (page) page.remove();
    const s = G.state;
    const titleName = G.Account && G.Account.isSignedIn() ? G.Account.bistroName() : '渔火小馆';
    page = U.node(`
      <div class="title-page">
        <canvas></canvas>
        <h1>${U.esc(titleName)}</h1>
        <p class="tag">点一盏渔火，等一个人回来</p>
        <div class="menu">
          <button class="act wide go" data-a="start">${hasSave ? `继续游戏<small>第 ${s.day} 天${G.Year.term(s) ? ' · ' + G.Year.term(s) : ''}</small>` : '开始游戏'}</button>
          <div class="btns">${hasSave ? '<button class="act alt" data-a="new">重新开始</button>' : ''}<button class="act alt" data-a="carry">搬存档</button></div>
        </div>
        <div class="title-acct-slot">${G.Account ? G.Account.titleHtml() : ''}</div>
        ${foot(hasSave, said)}
      </div>`);
    page.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      G.Audio.unlock();
      if (b.dataset.a === 'carry') { G.Save.turn(); if (!G.Panels.isOpen()) G.Panels.open('carry'); }      // 带走的得是最新的：停在这儿的时候，别的页面可能又玩了几天
      else if (b.dataset.a === 'new') U.restart(hide);
      else if (b.dataset.a === 'account-signin') { if (G.Account) G.Account.signIn(); }
      else if (b.dataset.a === 'account-open') { G.Panels.open('account'); }
      else { G.Save.newer(); hide(); }
    });
    document.getElementById('layer').appendChild(page);
    G.Scenes.backdrop(page.querySelector('canvas'));
  };
  function hide() {
    page.remove();
    page = null;
    G.Scenes.backdrop(null);
    hud(true);
    if (!G.Panels.isOpen()) G.Sim.paused = false;
    G.Main.enter();
    U.refresh();
    G.Save.now('start');
  }
  U.titleShown = () => !!page;
  /** 关掉标题页进入游戏（读取云端进度后用）。 */
  U.enter = () => { if (page) hide(); };
})(globalThis.G = globalThis.G || {});
