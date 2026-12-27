// 输入：左手摇杆，右手点、拖着看别处、双指缩放，一个动作键，外加鼠标和键盘。在小屋里横着滑，整间屋跟着手指转（I.wheel，布置的时候 ui/home.js 也用它）。
// 轻点一下 = G.Sim.tap；推摇杆 = G.Sim.steer；动作键 = G.Sim.act；关掉摇杆以后，按住地面朝手指走（G.Sim.hold）；在自家地里，手指划到哪人跟到哪。
(function (G) {
  'use strict';

  const I = (G.Input = {});
  const HOLD_MOVE = 16;     // 互动对象按多久都可松手确认，挪动超过这么多才不算点
  const STICK_MOVE = 10;    // 摇杆那半边，挪动这么多就成了摇杆
  const STICK_WAIT = 130;   // 直接按在底座上，过这么多毫秒开始走；更短的算点一下
  const BRIEF = 420;        // 在底座上按了不到这么多毫秒、又没怎么挪，算点了一下底座：船收帆
  const PAD = 4;            // 东西点偏了这么多（世界里的像素）也算点中
  const PINCH_GAP = 260;    // 两根手指前后脚落下来（毫秒），是捏合
  const ZONE = 0.45;        // 摇杆那半边占屏幕多宽
  const DEAD = 0.18, FULL = 0.6, SLOW = 0.45;    // 圈里多少不动、推到几成就是全速、最慢走几成
  const FACE = [0.3, 170, 320];      // 在屋里横着滑过屏幕宽的几成，屋子转过去一面；最少、最多几个像素
  const FRESH = 90;         // 松手前这么多毫秒里挪得多快，算甩出去的劲头
  const HOLD_EVERY = 0.12;  // 按住地面走路时多久更新一次目标（秒）
  const REPEAT = 0.35;      // 动作键按住不放，多久来一下（秒）
  const AGAIN = ['fish', 'tree', 'rock'];

  let el = null, stickEl = null, knobEl = null;
  const fingers = new Map();      // 按在画面上的手指：id -> { role, x0, y0, x, y, t0, … }
  // role：tap 还没动 | press 右键按着还没动 | stick 摇杆 | look 拖着看别处 | turn 滑着转屋子 | pinch 捏合 | walk 按住走路 | none 不管了
  let pinch = null;               // { a, b, d, zoom }
  let key = null;                 // 动作键按着：{ t 离下一下还有多久 }
  let holdT = 0;
  const keys = new Set();
  const KEYMAP = {
    ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r',
    w: 'u', s: 'd', a: 'l', d: 'r', W: 'u', S: 'd', A: 'l', D: 'r',
  };
  const ACT = [' ', 'e', 'E', 'Enter'];

  /** 是否接受输入（面板打开或暂停时不接受）。 */
  const active = () => !G.Sim.paused;
  /** 第一次触碰时通知外面（用来启动音频）。 */
  I.onFirstTouch = null;
  let touched = false;

  // ---------- 摇杆 ----------

  const side = () => G.state.settings.stick;
  /** 底座的圆心和半径（屏幕上的像素）。 */
  function base() {
    const box = el.getBoundingClientRect(), r = stickEl.offsetWidth / 2;
    return { x: box.left + stickEl.offsetLeft + r, y: box.top + stickEl.offsetTop + r, r };
  }
  const has = (role) => [...fingers.values()].find((f) => f.role === role);
  const stickOn = (I.slides = () => side() !== 'off' && !!stickEl && stickEl.offsetWidth > 0);      // 用着摇杆的，另一只手才腾得出来：拖着看别处、在屋里横着滑
  function inZone(x) {
    if (!stickOn() || has('stick')) return false;
    const box = el.getBoundingClientRect(), k = (x - box.left) / box.width;
    return side() === 'left' ? k < ZONE : k > 1 - ZONE;
  }
  function grab(f, x, y) {
    f.role = 'stick'; f.cx = x; f.cy = y;
    G.Audio.buzz(6);
  }
  /** 推到哪了：长度 0–1。手指拖出圈，圆心跟着走。 */
  function push(f) {
    const { r } = base();
    let dx = f.x - f.cx, dy = f.y - f.cy, d = Math.hypot(dx, dy);
    if (d > r) { f.cx += dx * (1 - r / d); f.cy += dy * (1 - r / d); dx *= r / d; dy *= r / d; d = r; }
    const k = d / r;
    if (k < DEAD) return { x: 0, y: 0 };
    const v = k >= FULL ? 1 : SLOW + (1 - SLOW) * (k - DEAD) / (FULL - DEAD);
    return { x: dx / d * v, y: dy / d * v };
  }
  /** 底座和摇杆头画在哪。 */
  function show(f) {
    if (!stickEl) return;
    stickEl.classList.toggle('on', !!f);
    if (!f) { stickEl.style.transform = knobEl.style.transform = ''; return; }
    const b = base();
    stickEl.style.transform = `translate(${f.cx - b.x}px, ${f.cy - b.y}px)`;
    knobEl.style.transform = `translate(${f.x - f.cx}px, ${f.y - f.cy}px)`;
  }

  // ---------- 横着滑：转屋子 ----------

  /** 手指从 x 那儿起横着滑，屋子跟着转，往右滑跟前的往右走。to(x) 滑到哪儿了；end 松手，quiet 是叫别的事打断了，不带劲头。 */
  I.wheel = (x) => {
    const face = G.clamp(el.getBoundingClientRect().width * FACE[0], FACE[1], FACE[2]), trail = [[performance.now(), x]];
    return {
      to(nx) {
        const t = performance.now();
        G.Home.slide((nx - trail[trail.length - 1][1]) / face);
        trail.push([t, nx]);
        while (t - trail[0][0] > FRESH) trail.shift();
      },
      end(quiet) {
        const t = performance.now(), [t0, x0] = trail.find((q) => t - q[0] <= FRESH) || [t, 0];
        G.Home.settle(quiet || t - t0 < 1 ? 0 : (trail[trail.length - 1][1] - x0) / face / (t - t0) * 1000);
      },
    };
  };
  /** 手指在画面上挪开了：屋里横着的是转屋子，别的是拖着看别处。 */
  function drag(f) {
    f.role = G.Home.inside && Math.abs(f.x - f.x0) > Math.abs(f.y - f.y0) ? 'turn' : 'look';
    if (f.role === 'turn') f.wheel = I.wheel(f.x); else G.Render.look(f.x - f.x0, f.y - f.y0);
  }

  // ---------- 手指 ----------

  /** 手指底下是什么。 */
  function beneath(w) {
    const home = G.Home.inside, up = G.player.floor === 2;                               // 在屋里、在楼上，只点得到这一层的东西
    return {
      w,
      obj: home ? G.Home.pick(w.x, w.y, PAD) : G.Sim.pick(w.x, w.y, PAD),
      fish: home || up ? null : G.Fishing.nearest(w.x, w.y, 12, (f) => !G.Fishing.hidden(f)),
      customer: home || up ? null : G.Restaurant.pick(w.x, w.y, true),
      cat: !home && !up && G.Events.pickCat(w.x, w.y) && G.Events.catWild() && G.Sim.seen(G.Events.cat.actor) ? G.Events.cat : null,      // 馋猫蹲在客人旁边，先点到它
      pet: G.Cats.at(w.x, w.y),                                                          // 家里的猫，排在客人后头
    };
  }

  function down(e) {
    if (!touched) { touched = true; if (I.onFirstTouch) I.onFirstTouch(); }
    const mouse = e.pointerType === 'mouse';
    if (mouse && e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    if (!active() || fingers.size > 3) return;
    const x = e.clientX, y = e.clientY, now = performance.now();
    const f = { id: e.pointerId, mouse, role: 'tap', x0: x, y0: y, x, y, t0: now, zone: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* 有的浏览器不支持，不要紧 */ }
    if (mouse && e.button === 2) f.role = 'press';
    else {
      const other = !mouse && [...fingers.values()].find((q) => !q.mouse && ((q.role === 'tap' && !q.onBase && now - q.t0 < PINCH_GAP) || ((q.role === 'look' || q.role === 'turn') && !inZone(x))));
      if (other) {
        if (other.role === 'turn') other.wheel.end(true);
        fingers.set(f.id, f);
        f.role = other.role = 'pinch';
        pinch = { a: other, b: f, d: Math.max(30, Math.hypot(x - other.x, y - other.y)), zoom: G.Render.zoom() };
        return;
      }
      f.zone = !mouse && inZone(x);
      const b = f.zone && base();
      f.onBase = f.zone && Math.hypot(x - b.x, y - b.y) < b.r * 1.25;
      Object.assign(f, beneath(G.Render.toWorld(x, y)));
      f.sweep = G.Sim.sweeps(f.w.x, f.w.y);
      holdT = 0;
    }
    fingers.set(f.id, f);
  }

  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX; f.y = e.clientY;
    if (f.role === 'look') G.Render.look(dx, dy);
    else if (f.role === 'turn') f.wheel.to(f.x);
    else if (f.role === 'press') { if (far(f) > (G.Home.inside ? STICK_MOVE : 0)) drag(f); }
    else if (f.role === 'pinch' && pinch) {
      const { a, b } = pinch;
      G.Render.zoom(pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d);
      G.Render.look(dx / 2, dy / 2);
    } else if (f.role === 'tap') {
      if (f.zone && far(f) > STICK_MOVE) { const b = base(); if (f.onBase) grab(f, b.x, b.y); else grab(f, f.x0, f.y0); }
      else if (far(f) > HOLD_MOVE) { if (f.mouse || f.sweep || !stickOn()) f.role = 'walk'; else drag(f); }
    }
  }

  function tap(p) {
    if (p.cat) G.Sim.touchCat();
    else if (p.customer) G.Sim.order(p.customer);
    else if (p.pet) G.Cats.touch(p.pet);
    else if (p.obj && !p.obj.mark) G.Sim.visit(p.obj);
    else if (p.fish && !p.fish.out && G.tool(G.state).hand) G.Sim.tap(p.fish.x, p.fish.y);
    else G.Sim.tap(p.w.x, p.w.y, PAD);                                                 // 地上的记号也归它：上头站着人，点的就是人
  }
  const far = (f) => Math.hypot(f.x - f.x0, f.y - f.y0);
  /** 在底座上轻轻点了一下。 */
  const nudge = (f) => f.onBase && far(f) < STICK_MOVE && performance.now() - f.t0 < BRIEF;
  /** 手指离开了：自己抬起来、滑出屏幕、被系统的手势抢走都算。推着摇杆的，船照原来的方向接着走；quiet 是面板弹出来了，都停下。 */
  function lift(f, quiet) {
    fingers.delete(f.id);
    if (f.role === 'stick' && !quiet && !nudge(f)) { const v = push(f); G.Sim.coast(v.x, v.y); }
    if (f.role === 'pinch' && pinch) { for (const q of [pinch.a, pinch.b]) q.role = 'none'; pinch = null; G.Render.letGo(); }
    if (f.role === 'look') G.Render.letGo();
    if (f.role === 'turn') f.wheel.end(quiet);
  }
  function up(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    lift(f);
    if (!active()) return;
    if (f.role === 'tap') { if (!f.onBase || !G.Sim.furl()) tap(f); }
    else if (f.role === 'walk') { const w = G.Render.toWorld(e.clientX, e.clientY); G.Sim.hold(w.x, w.y); }
  }
  function cancel(e) { const f = fingers.get(e.pointerId); if (f) lift(f); }
  function clear() {
    for (const f of [...fingers.values()]) lift(f, true);
    keys.clear();
    key = null;
    show(null);
  }

  /** 手指正按着，或者正用键盘走路。 */
  I.busy = () => fingers.size > 0 || keys.size > 0 || !!key;
  /** 手指按着还没松、松了就会点到的东西。 */
  I.focus = () => { const f = has('tap'); return f && f.w ? f.cat?.actor || f.customer?.actor || f.obj || f.fish || f.w : null; };

  // ---------- 动作键 ----------

  /** 按下、松开动作键。按住不放，叉鱼砍树会接着来。 */
  I.press = (on) => {
    key = on && active() ? { t: REPEAT } : null;
    if (key) G.Sim.act();
  };

  // ---------- 左手推着摇杆，右手点按钮 ----------
  // 画面上还按着一根手指的时候，浏览器不给第二根手指发 click，自己补一个。

  function helpHud(hud) {
    let wait = null, done = { b: null, t: 0 };
    hud.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      wait = b && e.pointerType !== 'mouse' && fingers.size ? { id: e.pointerId, b } : null;
    }, true);
    hud.addEventListener('pointerup', (e) => {
      const w = wait;
      if (!w || w.id !== e.pointerId) return;
      wait = null;
      const at = document.elementFromPoint(e.clientX, e.clientY);
      if (!at || at.closest('button') !== w.b || w.b.disabled) return;
      done = { b: w.b, t: performance.now() };
      w.b.click();
    }, true);
    hud.addEventListener('click', (e) => {                        // 浏览器自己也发了一个：只算一次
      if (e.isTrusted && done.b && done.b.contains(e.target) && performance.now() - done.t < 600) { done.b = null; e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
  }

  I.init = (target, hud) => {
    el = target;
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (active()) G.Render.zoom(G.Render.zoom() * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
    }, { passive: false });
    if (hud) helpHud(hud);
    // iOS 上的双指缩放手势
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      const k = KEYMAP[e.key], act = ACT.includes(e.key);
      if ((!k && !act) || e.metaKey || e.ctrlKey || e.altKey || !active()) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (k) keys.add(k); else if (!e.repeat) I.press(true);
      e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      const k = KEYMAP[e.key];
      if (k) keys.delete(k);
      if (ACT.includes(e.key) && key) { key = null; e.preventDefault(); }
    });
    window.addEventListener('blur', clear);
  };
  /** 摇杆的底座（界面搭好以后交过来）。 */
  I.wear = (node) => { stickEl = node; knobEl = node && node.firstElementChild; };

  /** 每帧调用：推摇杆、按住走路、按住动作键。 */
  I.update = (dt) => {
    if (!active()) { if (I.busy()) clear(); G.Sim.steer(0, 0); return; }
    const now = performance.now();
    let v = null;
    for (const f of fingers.values()) {
      if (f.role === 'tap' && f.onBase && now - f.t0 > STICK_WAIT) { const b = base(); grab(f, b.x, b.y); G.Sim.furl(); }      // 按住了不推：船自己走着的话，停下
      if (f.role === 'tap' && (f.mouse || !stickOn()) && !f.cat && !f.obj && !f.customer && !f.fish && !G.player.serve && now - f.t0 > 400) f.role = 'walk';
      if (f.role === 'stick') { v = push(f); show(f); }
      if (f.role === 'walk') {
        holdT -= dt;
        if (holdT <= 0) { holdT = HOLD_EVERY; const w = G.Render.toWorld(f.x, f.y); G.Sim.hold(w.x, w.y); }
      }
    }
    if (!v && stickEl && stickEl.classList.contains('on')) show(null);
    if (!v && keys.size) v = { x: (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0), y: (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0) };
    G.Sim.steer(v ? v.x : 0, v ? v.y : 0);
    if (key && (key.t -= dt) <= 0) {
      key.t = REPEAT;
      const n = G.Sim.near();
      if (n && AGAIN.includes(n.kind)) G.Sim.act();
    }
  };
})(globalThis.G = globalThis.G || {});
