// 启动与主循环。每帧的更新和绘制各自兜底，出错不至于整个停掉。
(function (G) {
  'use strict';

  const M = (G.Main = {});
  let last = 0;
  let started = false;
  let errCount = 0;

  function report(where, e) {
    errCount++;
    if (errCount <= 5) console.error('[' + where + ']', e);
    if (errCount === 1) G.bus.emit('toast', { text: '出了点小问题，游戏会继续运行', kind: 'warn' });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    try {
      G.Input.update(dt);
      G.Sim.update(dt);
      if (G.UI) G.UI.update(dt);
      if (G.Save) G.Save.update(dt);
    } catch (e) { report('update', e); }
    try { G.Px.tend(dt); if (!G.Scenes.frame(dt)) G.Render.draw(dt); } catch (e) { report('draw', e); }
  }

  /** 用给定状态（或新游戏）开局。 */
  M.begin = (state) => {
    G.Scenes.stop();
    G.Sim.init(state || G.newState());
    G.Render.reset();
    if (!G.UI.titleShown()) M.enter();
    G.UI.refresh();
  };
  /** 进到这一局里：正好是早上，就从小屋的床上醒来。 */
  M.enter = () => { if (G.Home.morning(G.state) && !G.Home.inside) G.Home.wake(); };

  function start(hot) {
    if (started) return;
    started = true;
    let state = null, resumed = false;
    try {
      if (hot && hot.state) { state = G.deserialize(JSON.stringify(hot.state)); resumed = !!state; }
    } catch (e) { state = null; }
    const saved = !state && G.Save ? G.Save.loadLocal() : null;

    G.Sim.init(state || saved || G.newState());
    G.Works.init();
    G.Lodge.init();
    G.Dress.init();
    G.Trip.init();
    G.Render.init(document.getElementById('world'), document.getElementById('fx'));
    G.Input.init(document.getElementById('stage'), document.getElementById('hud'));
    if (G.Audio) { G.Audio.init(); G.Input.onFirstTouch = () => G.Audio.unlock(); }
    if (G.UI) G.UI.init({ hasSave: !!saved, resumed });
    if (G.Save) G.Save.init();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && G.Save && !G.UI.titleShown()) G.Save.now('hidden');       // 还在标题页，没什么好存的
    });
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // 重新发布后保留进度：把当前状态交给平台，下次启动时再拿回来
  const hot = window.claude && window.claude.hot;
  try {
    if (hot && hot.snapshot) hot.snapshot(() => ({ state: G.Sim.snapshot ? G.Sim.snapshot() : null }));
  } catch (e) { /* 没有这个能力也不要紧 */ }
  const boot = () => {
    try {
      if (hot && hot.ready) {
        hot.ready((data) => start(data || {}));
        setTimeout(() => start({}), 1500);          // 平台迟迟不回话也照常开局（start 只会生效一次）
      } else start((hot && hot.data) || {});
    } catch (e) { start({}); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(globalThis.G = globalThis.G || {});
