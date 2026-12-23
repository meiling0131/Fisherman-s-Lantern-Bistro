// 画面底下的对话框：放大的小人、名字、逐字出来的话、二选一。比整屏的剧情轻，放的时候世界停着。
(function (G) {
  'use strict';

  const T = (G.Talk = {});
  const SPEED = 30;                // 一秒出几个字
  const GUARD = 160;               // 连着两下点得太近，第二下不算（毫秒）
  const THINK = 350;               // 两句话摆出来，过这么久才点得动，免得手快替自己选了（毫秒）
  const BUST = { from: 1, h: 18 }; // 半身像：小人从第几行像素起、露几行
  const NOD = 0.14;                // 说话时多久点一下头（秒）
  let layer = null;
  let cur = null;                  // 正在放的：{ s, script, done, opts, node, l 这一句, text, shown 出了几个字, t 说了多久, … }

  T.on = () => !!cur;

  /** 一句句放出来，放完（或者跳过）做 done。lines 的样子见 daylore.js。opts：gifts 末了摆出来的礼，open 当天放开了什么。 */
  T.play = (lines, done, opts) => {
    T.stop();
    const s = G.state;
    const node = G.UI.node(`<div class="talk" role="dialog" aria-label="说话"><div class="talk-box">
      <canvas width="16" height="${BUST.h}" aria-hidden="true"></canvas><b></b><p></p>
      <button class="talk-skip" data-a="skip">跳过</button><i class="next"></i></div></div>`);
    const q = (sel) => node.querySelector(sel);
    cur = { s, script: G.Days.script(s, lines), done, opts: opts || {}, node, face: q('canvas'), who: q('b'), p: q('p'), more: q('.next'), clauses: [], text: '', shown: 0, t: 0, last: 0, look: null, gift: false };
    // 动作键一按下就开口，同一下的 click 会落在刚铺满的这一层上：手指重新按过才算数
    let pressed = false;
    node.addEventListener('pointerdown', () => { pressed = true; }, true);
    node.addEventListener('click', (e) => {
      if (!cur || cur.node !== node || (e.isTrusted && e.detail > 0 && !pressed)) return;
      const pick = e.target.closest('[data-a=pick]');
      if (e.target.closest('[data-a=skip]')) skip(); else if (pick) choose(+pick.dataset.i); else step();
    });
    layer.appendChild(node);
    document.getElementById('app').classList.add('talking');
    G.Sim.paused = true;
    G.bus.emit('talk:start', {});
    next();
  };

  // ---------- 一句 ----------

  /** 这个名字长什么样。 */
  function lookOf(name) {
    const C = G.DayLore.CAST, k = Object.keys(C).find((x) => C[x].name === name);
    return name ? G.DaysArt.look(k ? C[k] : { name }) : null;
  }
  function line(l) {
    cur.l = l; cur.text = l.text; cur.t = 0;
    if (l.who !== cur.name) { cur.name = l.who; cur.look = lookOf(l.who); }
    cur.who.textContent = l.who;
    cur.who.className = { [G.Story.HER]: 'her', [G.Story.HIM]: 'him' }[l.who] || '';
    cur.node.classList.toggle('told', !l.who);          // 旁白：没有像，没有名字
    cur.node.classList.toggle('small', !!(cur.look && cur.look.small));
    cur.p.textContent = '';
    cur.clauses = G.UI.clauses(l.text).map((text) => {   // 按标点分段，一段尽量不拆到两行；没露的先占着位置，换行不会跳
      const el = cur.p.appendChild(G.UI.node('<i class="ph"><span></span><span class="off"></span></i>'));
      return { text, k: -1, on: el.firstChild, off: el.lastChild };
    });
    write(0);
    portrait();
    G.bus.emit('talk:line', { who: l.who, small: !!(cur.look && cur.look.small) });
  }
  /** 露出前 n 个字；出完了、后头接着二选一，就把两句话摆出来。 */
  function write(n) {
    cur.shown = n;
    let at = 0;
    for (const c of cur.clauses) {
      const k = G.clamp(n - at, 0, c.text.length);
      at += c.text.length;
      if (k === c.k) continue;
      c.k = k;
      c.on.textContent = c.text.slice(0, k);
      c.off.textContent = c.text.slice(k);
    }
    const full = n >= cur.text.length, l = full && !cur.picks && cur.script.peek();
    if (l && l.ask) offer(cur.script.next());
    cur.more.hidden = !full || !!cur.picks;
  }
  /** 二选一：两句话摆成两个按钮，跟在刚才那句底下。 */
  function offer(l) {
    cur.picks = G.UI.node('<div class="talk-picks"></div>');
    l.opts.forEach((t, i) => { const el = G.UI.node('<button class="act alt" data-a="pick"></button>'); el.dataset.i = i; el.textContent = t; cur.picks.appendChild(el); });
    cur.p.after(cur.picks);
    cur.node.classList.add('ask');
    cur.last = performance.now();
  }
  function choose(i) {
    const now = performance.now();
    if (!cur.picks || now - cur.last < THINK) return;
    cur.last = now;
    cur.picks.remove();
    cur.picks = null;
    cur.node.classList.remove('ask');
    cur.script.choose(i);
    G.bus.emit('talk:pick', { i });
    next();
  }
  /** 点一下：字还没出完就全出来，出完了走下一句。 */
  function step() {
    const now = performance.now();
    if (now - cur.last < GUARD || cur.picks) return;
    cur.last = now;
    if (cur.shown < cur.text.length) write(cur.text.length); else next();
  }
  function next() {
    if (cur.gift) return finish();
    const l = cur.script.next();
    if (!l) return wrap();
    if (l.ask) { cur.p.textContent = cur.text = ''; cur.clauses = []; offer(l); cur.more.hidden = true; } else line(l);      // 一上来就问的，没有上一句
  }
  /** 话说完了：有礼就把礼摆出来看一眼，再点一下收下。 */
  function wrap() {
    const { gifts, open } = cur.opts;
    if (!(gifts && gifts.length) && !open) return finish();
    cur.gift = true; cur.text = ''; cur.clauses = []; cur.shown = 0; cur.name = ''; cur.look = null;
    cur.node.classList.add('told', 'gift');
    cur.node.classList.remove('small', 'ask');
    cur.who.textContent = '';
    if (cur.picks) { cur.picks.remove(); cur.picks = null; }
    cur.p.innerHTML = (gifts || []).map((g, i) => `<span class="got" style="animation-delay:${i * 90}ms">${G.Icons.img(G.Icons.has(g.icon) ? g.icon : 'bag', 'l')}<u>${G.UI.esc(g.name)}${g.n > 1 ? ` ×${g.n}` : ''}</u></span>`).join('')
      + (open ? `<em>${G.UI.phrases(open)}</em>` : '');
    cur.more.hidden = false;
    cur.last = performance.now();
    G.bus.emit('talk:gift', { n: (gifts || []).length });
  }
  /** 跳过：话不听了，礼还是给看一眼。 */
  function skip() { if (cur.gift || performance.now() - cur.last < GUARD) return finish(); wrap(); }

  // ---------- 半身像 ----------
  function portrait() {
    const g = cur.face.getContext('2d'), talks = cur.shown < cur.text.length;
    g.clearRect(0, 0, 16, BUST.h);
    if (!cur.look) return;
    const y = talks && Math.floor(cur.t / NOD) % 2 ? 1 : 0;
    g.drawImage(cur.look.bust.down[0], 0, BUST.from, 16, BUST.h, 0, y, 16, BUST.h);
  }

  // ---------- 收场 ----------
  function finish() {
    const c = cur;
    if (!c) return;
    T.stop();
    if (!G.Panels.isOpen() && !G.UI.titleShown() && !G.Scenes.on()) G.Sim.paused = false;
    if (c.done) c.done();
  }
  T.skip = finish;
  /** 不放了，也不往下走（换了一局的时候）。 */
  T.stop = () => {
    if (!cur) return;
    const { node } = cur;
    cur = null;
    node.classList.add('out');
    document.getElementById('app').classList.remove('talking');
    setTimeout(() => node.remove(), 200);
    G.bus.emit('talk:end', {});
  };

  T.update = (dt) => {
    if (!cur) return;
    if (G.state !== cur.s) return T.stop();
    G.Sim.paused = true;                              // 别的面板关掉的时候会放开，这儿还没说完
    cur.t += dt;
    const n = Math.min(cur.text.length, Math.floor(cur.t * SPEED));
    if (n > cur.shown) write(n);
    portrait();
  };

  T.init = (hud, root) => {
    layer = root;
    G.Days.show = T.play;
    window.addEventListener('keydown', (e) => {
      if (!cur || G.Panels.isOpen() || G.Scenes.on() || e.metaKey || e.ctrlKey || e.altKey) return;
      const go = [' ', 'Enter', 'ArrowRight', 'ArrowDown'].includes(e.key), picks = cur.picks ? [...cur.picks.children] : [];
      if (e.key === 'Escape') skip();
      else if (picks.length && ['1', '2'].includes(e.key)) choose(e.key - 1);
      else if (picks.length && e.key.startsWith('Arrow')) picks[document.activeElement === picks[0] ? 1 : 0].focus();
      else if (picks.length && go) { const i = picks.indexOf(document.activeElement); if (i < 0) picks[0].focus(); else choose(i); }
      else if (go) step();
      else return;
      e.preventDefault();
    });
  };
})(globalThis.G = globalThis.G || {});
