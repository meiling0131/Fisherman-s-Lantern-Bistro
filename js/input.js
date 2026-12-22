// 输入：手指（或鼠标）的点击与按住拖动，外加键盘移动。
// 轻点一下 = G.Sim.tap；按住不放或拖动 = 朝手指方向一直走（G.Sim.hold）。
(function (G) {
  'use strict';

  const I = (G.Input = {});
  const HOLD_MOVE = 16; // 互动对象按多久都可松手确认，拖动才改为走路
  const HOLD_EVERY = 0.12;  // 按住时多久更新一次目标（秒）
  const KEY_EVERY = 0.1;
  const KEY_STEP = 20;      // 键盘每次往前探多远（逻辑像素）

  let el = null;
  let ptr = null;           // { id, x0, y0, x, y, t0, holding }
  let holdT = 0, keyT = 0;
  const keys = new Set();
  const KEYMAP = {
    ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r',
    w: 'u', s: 'd', a: 'l', d: 'r', W: 'u', S: 'd', A: 'l', D: 'r',
  };

  /** 是否接受输入（面板打开或暂停时不接受）。 */
  const active = () => !G.Sim.paused;
  /** 第一次触碰时通知外面（用来启动音频）。 */
  I.onFirstTouch = null;
  let touched = false;

  function down(e) {
    if (!touched) { touched = true; if (I.onFirstTouch) I.onFirstTouch(); }
    if (ptr || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    if (!active()) return;
    const w = G.Render.toWorld(e.clientX, e.clientY), indoors = G.Home.inside;              // 在屋里只点得到屋里的东西
    const obj = indoors ? G.Home.pick(w.x, w.y, 4) : G.Map.pickObject(G.map, w.x, w.y, 4);
    const fish = indoors ? null : G.Fishing.nearest(w.x, w.y, 12, f => !G.Fishing.hidden(f));
    const customer = indoors ? null : G.Restaurant.pick(w.x, w.y, true);
    const cat = !indoors && G.Events.pickCat(w.x, w.y) && G.Events.catWild() ? G.Events.cat : null;      // 馋猫蹲在客人旁边，先点到它
    ptr = { cat, obj, fish, customer, w, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), holding: false };
    holdT = 0;
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* 有的浏览器不支持，不要紧 */ }
  }
  function move(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    ptr.x = e.clientX; ptr.y = e.clientY;
    if (!ptr.holding && Math.hypot(ptr.x - ptr.x0, ptr.y - ptr.y0) > HOLD_MOVE) ptr.holding = true;
  }
  function up(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr;
    ptr = null;
    if (!active()) return;
    const w = G.Render.toWorld(e.clientX, e.clientY);
    if (p.holding) G.Sim.hold(w.x, w.y);
    else if (p.cat) G.Sim.touchCat();
    else if (p.customer) G.Sim.order(p.customer);
    else if (p.obj) G.Sim.visit(p.obj);
    else if (p.fish && !p.fish.out && G.tool(G.state).hand) G.Sim.tap(p.fish.x, p.fish.y);
    else G.Sim.tap(p.w.x, p.w.y);
  }
  function cancel(e) {
    if (ptr && e.pointerId === ptr.id) ptr = null;
  }

  /** 手指正按着，或者正用键盘走路。 */
  I.busy = () => !!ptr || keys.size > 0;
  I.focus = () => ptr && !ptr.holding ? ptr.cat?.actor || ptr.customer?.actor || ptr.obj || ptr.fish || ptr.w : null;

  I.init = (target) => {
    el = target;
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // iOS 上的双指缩放手势
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      const k = KEYMAP[e.key];
      if (!k || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys.add(k);
      e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { const k = KEYMAP[e.key]; if (k) keys.delete(k); });
    window.addEventListener('blur', () => { keys.clear(); ptr = null; });
  };

  /** 每帧调用：处理按住拖动与键盘。 */
  I.update = (dt) => {
    if (!active()) { ptr = null; keys.clear(); return; }
    if (ptr) {
      if (!ptr.holding && !ptr.cat && !ptr.obj && !ptr.customer && !ptr.fish && !G.player.serve && performance.now() - ptr.t0 > 400) ptr.holding = true;
      if (ptr.holding) {
        holdT -= dt;
        if (holdT <= 0) {
          holdT = HOLD_EVERY;
          const w = G.Render.toWorld(ptr.x, ptr.y);
          G.Sim.hold(w.x, w.y);
        }
      }
    }
    if (keys.size && G.player) {
      keyT -= dt;
      if (keyT <= 0) {
        keyT = KEY_EVERY;
        const dx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
        const dy = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
        if (dx || dy) G.Sim.hold(G.player.x + dx * KEY_STEP, G.player.y + dy * KEY_STEP);
      }
    } else keyT = 0;
  };
})(globalThis.G = globalThis.G || {});
