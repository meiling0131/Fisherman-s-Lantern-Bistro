// 放故事：整屏的画（scenery.js）配底下的字幕。点一下走一句，随时能跳过；放的时候外面的世界停着。
// 标题页的背景也在这里画。
(function (G) {
  'use strict';

  const Sc = (G.Scenes = {});
  const SPEED = 26;                // 一秒出几个字
  const GUARD = 160;               // 连着两下点得太近，第二下不算（毫秒）
  const THINK = 350;               // 两句话摆出来，过这么久才点得动，免得手快替自己选了（毫秒）
  const VEIL = 0.5;                // 每换一幅，从黑里亮起来要多久（秒）
  Sc.hands = {};                   // 手上做一做的：{ 名字: () => { opts 按钮上写什么, tap(第几个按钮), frame(dt) 做完了返回真 } }，一句话写着 hand 就等做完了再往下走
  const CUES = { sail: [0.3, 'oar'], door: [1, 'lit'], ferry: [0.3, 'oar'], ride: [0.1, 'cart'], row: [0.1, 'oar'] };      // 画到第几秒，该出个声
  let layer = null;
  let cur = null;                  // 正在放的：{ id, lines, i 第几句, stops, view 给 scenery 的参数, shown 出了几个字, done, … }
  let back = null;                 // 标题页的背景：{ canvas, g, view }
  let guest = null;                // 别处满屏的一页（留影）借这儿画：{ paint(dt), quit() 怎么收起来 }

  Sc.on = () => !!cur || !!guest;

  // ---------- 画布：整屏，一个像素放大成好几个 ----------
  function fit(o) {
    const w = window.innerWidth, h = window.innerHeight, k = Math.max(1, Math.round(Math.min(w / 100, h / 150)));
    if (o.w === w && o.h === h) return;
    o.w = w; o.h = h;
    o.canvas.width = Math.ceil(w / k); o.canvas.height = Math.ceil(h / k);
    o.canvas.style.width = o.canvas.width * k + 'px';
    o.canvas.style.height = o.canvas.height * k + 'px';
    o.g = o.canvas.getContext('2d');
  }
  function paint(o, dt) {
    fit(o);
    const cue = CUES[o.view.pic], t = o.view.t;
    o.view.dt = dt; o.view.t += dt; o.view.lt += dt;
    if (cue && t < cue[0] && o.view.t >= cue[0]) G.bus.emit('scene:cue', { name: cue[1] });
    G.Scenery.draw(o.g, o.canvas.width, o.canvas.height, o.view);
    if (o.view.t < VEIL) { o.g.fillStyle = `rgba(18,14,30,${1 - o.view.t / VEIL})`; o.g.fillRect(0, 0, o.canvas.width, o.canvas.height); }
  }

  // ---------- 一幕 ----------

  /** 放一幕，放完（或者跳过）调 done。 */
  Sc.play = (id, done, opts) => {
    Sc.stop();
    const s = G.state, lines = G.Story.scene(id, s, opts);
    const node = G.UI.node(`<div class="scene" role="dialog" aria-label="故事">
      <canvas></canvas><button class="scene-skip" data-a="skip">跳过</button>
      <div class="scene-box"><b></b><p></p><i class="next"></i></div></div>`);
    cur = {
      id, lines, done, node, i: -1, shown: 0, last: 0, canvas: node.querySelector('canvas'),
      who: node.querySelector('b'), p: node.querySelector('p'), more: node.querySelector('.next'),
      view: { id, s, stops: [...new Set(lines.map((l) => l.hope).filter(Boolean))] },
    };
    const stray = G.UI.stray(node);
    node.addEventListener('click', (e) => {
      if (stray(e)) return;
      const pick = e.target.closest('[data-a=pick]');
      if (e.target.closest('[data-a=skip]')) finish(); else if (pick) choose(+pick.dataset.i); else if (cur.busy) work(e.clientX > innerWidth / 2 ? 1 : 0); else step();
    });
    layer.appendChild(node);
    G.Sim.paused = true;
    G.bus.emit('scene:start', { id });
    line(0);
    paint(cur, 0);
  };
  function line(i) {
    const l = cur.lines[i], v = cur.view;
    if (l.pic !== v.pic) Object.assign(v, { pic: l.pic, t: 0, i: -1, mem: {} });
    cur.i = i; cur.text = l.text; cur.shown = 0;
    v.i++; v.lt = 0; v.l = l; v.who = l.who; v.hope = l.hope || v.hope;
    cur.who.textContent = l.who;
    cur.who.className = { [G.Story.HER]: 'her', [G.Story.HIM]: 'him' }[l.who] || '';
    for (const name of l.show || []) { v.mem[name] = v.t; G.bus.emit('scene:cue', { name }); }      // 画里跟着这句话变的：东西摆出来了，人走了，灯亮了
    cur.node.classList.toggle('told', !l.who);          // 旁白：没有名字，字居中
    cur.node.classList.toggle('ask', !!l.pick);
    cur.p.textContent = '';
    cur.busy = l.hand && Sc.hands[l.hand] ? (v.hand = Sc.hands[l.hand]()) : null;
    if (v.hand && !cur.busy && v.hand.stay-- <= 0) v.hand = null;      // 做完的东西多摆几句再收
    cur.node.classList.toggle('work', !!cur.busy);
    if (cur.busy) {                                     // 手上做一做：一句话，底下一两个按钮，点画也算
      cur.text = ''; cur.last = performance.now(); cur.more.hidden = true;
      cur.p.append(G.UI.node('<span></span>'), G.UI.node('<div class="scene-work"></div>'));
      cur.p.firstChild.textContent = l.text;
      G.UI.picks(cur.p.lastChild, cur.busy.opts);
      G.bus.emit('scene:line', { who: l.who });
      return;
    }
    if (l.pick) {                                       // 二选一：两句话摆成两个按钮
      cur.text = ''; cur.last = performance.now();
      G.UI.picks(cur.p, l.text);
      cur.more.hidden = true;
      G.bus.emit('scene:line', { who: l.who });
      return;
    }
    cur.reveal = G.UI.typing(cur.p, l.text);
    write(0);
    G.bus.emit('scene:line', { who: l.who });
  }
  /** 露出前 n 个字。 */
  function write(n) {
    cur.shown = n;
    cur.reveal(n);
    cur.more.hidden = n < cur.text.length;
  }
  /** 点一下：字还没出完就全出来，出完了走下一句。 */
  function step() {
    const now = performance.now();
    if (now - cur.last < GUARD || cur.view.l.pick || cur.busy) return;
    cur.last = now;
    if (cur.shown < cur.text.length) write(cur.text.length); else next();
  }
  /** 走下一句，跟选过的接不上的跳过去；没有了就放完。 */
  function next() {
    let i = cur.i + 1;
    while (i < cur.lines.length && !G.Side.fits(cur.view.s, cur.lines[i])) i++;
    if (i < cur.lines.length) line(i); else finish();
  }
  /** 手上做一下：点第 i 个按钮，或者点在画的左半边、右半边。 */
  function work(i) {
    const now = performance.now();
    if (now - cur.last < GUARD) return;
    cur.last = now;
    cur.busy.tap(cur.busy.opts.length > 1 ? i : 0);
  }
  /** 选了第 i 句。 */
  function choose(i) {
    if (cur.busy) return work(i);
    const now = performance.now();
    if (now - cur.last < THINK) return;
    cur.last = now;
    G.Side.choose(cur.view.s, cur.view.l.pick, i);
    G.bus.emit('scene:pick', { i });
    next();
  }
  function finish() {
    const c = cur;
    if (!c) return;
    Sc.stop();
    if (!guest && !G.Panels.isOpen() && !G.UI.titleShown()) G.Sim.paused = false;
    if (c.done) c.done();
  }
  Sc.skip = () => { if (cur) finish(); else if (guest) guest.quit(); };
  /** 不放了，也不往下走（换了一局的时候）。 */
  Sc.stop = () => {
    if (!cur) return;
    const { node, id } = cur;
    cur = null;
    node.classList.add('out');
    setTimeout(() => node.remove(), 260);
    G.bus.emit('scene:end', { id });
  };
  /** 再看一遍：一幕接一幕放，什么都不改。 */
  Sc.again = (ids) => {
    const [id, ...rest] = ids;
    if (id) Sc.play(id, () => Sc.again(rest), { grade: G.state.tale.grade, again: true });
  };

  /** 别处满屏的一页：开着的时候外面的世界停着、也不画，每帧叫一次 paint(dt)；quit 是把它收起来。给 null 就还回来。 */
  Sc.lend = (paint, quit) => { guest = paint && { paint, quit }; G.Sim.paused = !!guest || !!cur || G.Panels.isOpen() || G.UI.titleShown(); };

  /** 标题页的背景画在这张画布上；给 null 就收起来。 */
  Sc.backdrop = (canvas) => { back = canvas && { canvas, view: { pic: 'title', t: 0, lt: 0, i: 0, mem: {} } }; };

  /** 每帧调用。画面占满了屏幕（外面的世界不用画）就返回 true。 */
  Sc.frame = (dt) => {
    if (cur) {
      const n = Math.min(cur.text.length, Math.floor((cur.view.lt + dt) * SPEED));
      if (n > cur.shown) write(n);
      const over = cur.view.hand && cur.view.hand.frame(dt) && cur.busy;
      paint(cur, dt);
      if (over) { next(); return true; }
      const { hold } = cur.lines[cur.i];
      if (hold && cur.view.lt > hold) next();      // 赶路的那几句不用点，到时候自己往下走
      return true;
    }
    if (guest) { guest.paint(dt); return true; }
    if (!back) return false;
    back.view.s = G.state;
    paint(back, dt);
    return true;
  };

  Sc.init = (hud, root) => {
    layer = root;
    G.Tale.show = Sc.play;
    G.UI.readKeys({ on: () => cur, picks: () => [...cur.p.querySelectorAll('[data-a=pick]')], choose, step, skip: finish });
  };
})(globalThis.G = globalThis.G || {});
