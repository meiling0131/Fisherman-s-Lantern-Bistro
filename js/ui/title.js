// 标题页：打开游戏先看见它，点「继续游戏」进去。重新开始也在这儿问一声。
(function (G) {
  'use strict';

  const U = G.UI;
  let page = null;
  const hud = (on) => document.getElementById('hud').classList.toggle('hidden', !on);

  /** 从第一天重新来：先问一声，点了头才清存档；done 是新的一局摆好以后做的。 */
  U.restart = (done) => G.Panels.confirm({
    title: '重新开始',
    text: '现在的进度会被清掉，从第一天重新来。确定吗？',
    yes: '重新开始', no: '算了',
    onYes: () => { G.Panels.close(); G.Save.wipe(); G.Main.begin(G.newState()); done(); },
  });

  U.showTitle = (hasSave) => {
    G.Sim.paused = true;
    G.Toasts.hush();
    hud(false);
    if (page) page.remove();
    const s = G.state;
    page = U.node(`
      <div class="title-page">
        <canvas></canvas>
        <h1>渔火小馆</h1>
        <p class="tag">点一盏渔火，等一个人回来</p>
        <div class="menu">
          <button class="act wide go" data-a="start">${hasSave ? `继续游戏<small>第 ${s.day} 天${G.Year.term(s) ? ' · ' + G.Year.term(s) : ''}</small>` : '开始游戏'}</button>
          ${hasSave ? '<button class="act wide alt" data-a="new">重新开始</button>' : ''}
        </div>
        <p class="foot">${G.VERSION} ${G.VERSIONS[0].name}　进度会自动保存</p>
      </div>`);
    page.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      G.Audio.unlock();
      if (b.dataset.a === 'start') hide(); else U.restart(hide);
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
