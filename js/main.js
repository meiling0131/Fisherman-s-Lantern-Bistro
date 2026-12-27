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
      G.UI.update(dt);
      G.Save.update(dt);
    } catch (e) { report('update', e); }
    try { G.Px.tend(dt); if (G.Scenes.frame(dt)) G.Render.ahead(); else G.Render.draw(dt); } catch (e) { report('draw', e); }
  }

  const open = (state) => {
    G.Panels.shut();                 // 从前那局的面板、问到一半的话都不作数了
    G.Scenes.stop();
    G.Sim.init(state);
    G.Sim.paused = G.UI.titleShown();
    G.Render.reset();
    if (!G.UI.titleShown()) M.enter();
    G.UI.refresh();
  };
  /** 换上这一份（没给就是新的一局）开局，返回成没成：读得出来的，有一处坏了也会断在半路，那就退回手里这局，背着的鱼、船舱里的菜都算上。 */
  M.begin = (state = G.newState()) => {
    let was = G.state;
    try { was = G.Sim.snapshot(); } catch (e) { /* 拿不出来，就用手里的 */ }
    try { open(state); return true; } catch (e) { console.error('[begin]', e); open(was); return false; }
  };
  /** 进到这一局里：正好是早上，就从小屋的床上醒来。 */
  M.enter = () => { if (G.Home.morning(G.state) && !G.Home.inside) G.Home.wake(); };

  function start(hot) {
    if (started) return;
    started = true;
    const opens = (s) => { try { G.Sim.init(s); return true; } catch (e) { console.error('[start]', e); return false; } };
    let state = null;
    try { if (hot && hot.state) state = G.deserialize(JSON.stringify(hot.state)); } catch (e) { state = null; }
    const resumed = !!state && opens(state);
    let saved = resumed ? null : G.Save.loadLocal();
    if (saved && !opens(saved)) { G.Save.spoiled(); saved = null; }       // 标题页照样出来
    if (!resumed && !saved) G.Sim.init(G.newState());

    G.Works.init(); G.FarmView.init();
    G.Lodge.init();
    G.Dress.init();
    G.Trip.init();
    G.OutingView.init();
    G.Render.init();
    G.Input.init(document.getElementById('stage'), document.getElementById('hud'));
    G.Audio.init();
    G.Input.onFirstTouch = G.Audio.unlock;
    G.Save.init(hot && hot.mark);                   // 排在界面前头：日结上要说今晚存好了没有，得先存
    G.UI.init({ hasSave: !!saved, resumed });

    document.addEventListener('visibilitychange', () => G.Save.turn(document.hidden));
    for (const evt of ['blur', 'pagehide']) window.addEventListener(evt, () => G.Save.turn(true));      // 并排开着的，点到另一个窗口去了
    window.addEventListener('storage', G.Save.look);
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // 重新发布后保留进度：把当前状态交给平台，下次启动时再拿回来。停在标题页的不用，存着的就是最新的
  const hot = window.claude && window.claude.hot;
  try {
    if (hot && hot.snapshot) hot.snapshot(() => (G.UI.titleShown() ? {} : { state: G.Sim.snapshot(), mark: G.Save.mark() }));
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
