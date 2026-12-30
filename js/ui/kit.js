// 界面公用的零件：建节点、转义、断句、逐字露出、二选一、键盘看故事、星星。别的界面文件都从 G.UI 里拿。
(function (G) {
  'use strict';

  const U = (G.UI = {});
  const ico = (U.ico = G.Icons.img);

  /** 一段 HTML 变成一个节点。 */
  U.node = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };
  /** 照着 html 改 host 里头的，只动变了的地方：打到一半的字、正按着的钮，都还是原来那个。 */
  U.morph = (host, html) => {
    const t = document.createElement('template');
    t.innerHTML = html;
    match(host, t.content);
  };
  function match(a, b) {
    const was = [...a.childNodes], now = [...b.childNodes];
    now.forEach((n, i) => {
      const o = was[i];
      if (!o) a.append(n);
      else if (o.nodeName !== n.nodeName) o.replaceWith(n);
      else if (!n.attributes) { if (o.data !== n.data) o.data = n.data; }
      else {
        for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
        for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
        match(o, n);
      }
    });
    for (const o of was.slice(now.length)) o.remove();
  }
  /** 转义后再放进模板。 */
  U.esc = (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /** 一段话按标点切成小截，放不下时只在标点后面换行。 */
  const CLAUSE = /[^，。！？：；]+[，。！？：；]*/g;
  U.phrases = (t) => U.esc(t).replace(CLAUSE, '<i class="ph">$&</i>');

  // ---------- 说故事用的几样（整屏的 ui/scenes.js、当面说话的 ui/talk.js） ----------
  /** 一句话逐字露出来，放进 p 里；没露的先占着位置，换行不会跳。返回 (n) => 露出前 n 个字。 */
  U.typing = (p, text) => {
    p.textContent = '';
    const parts = (text.match(CLAUSE) || [text]).map((t) => {
      const el = p.appendChild(U.node('<i class="ph"><span></span><span class="off"></span></i>'));
      return { t, k: -1, on: el.firstChild, off: el.lastChild };
    });
    return (n) => {
      let from = 0;
      for (const c of parts) {
        const k = G.clamp(n - from, 0, c.t.length);
        from += c.t.length;
        if (k === c.k) continue;
        c.k = k;
        c.on.textContent = c.t.slice(0, k);
        c.off.textContent = c.t.slice(k);
      }
    };
  };
  /** 二选一：两句话摆成两个按钮，放进 box。 */
  U.picks = (box, texts) => texts.forEach((t, i) => { const el = box.appendChild(U.node('<button class="act alt" data-a="pick"></button>')); el.dataset.i = i; el.textContent = t; });
  /** 动作键一按下就开了新的一层、手指还按着底下就换了一排按钮，同一下的 click 会落在新的上头：按下去的和松手时的是同一个才算数。返回 (e) => 这一下算不算误碰。 */
  U.stray = (...nodes) => {
    const which = (e) => { const b = e.target.closest('[data-a]'); return b ? JSON.stringify(b.dataset) : ''; };
    let pressed = null;
    for (const n of nodes) n.addEventListener('pointerdown', (e) => { pressed = which(e); }, true);
    return (e) => e.isTrusted && e.detail > 0 && pressed !== which(e);
  };
  /** 用键盘看故事：空格、回车往下走，1、2 选，Esc 跳过。on() 是正放着，picks() 是摆着的两个按钮。 */
  U.readKeys = ({ on, picks, choose, step, skip }) => window.addEventListener('keydown', (e) => {
    if (!on() || e.metaKey || e.ctrlKey || e.altKey) return;
    const go = [' ', 'Enter', 'ArrowRight', 'ArrowDown'].includes(e.key), two = picks(), at = two.indexOf(document.activeElement);
    if (e.key === 'Escape') skip();
    else if (two.length && ['1', '2'].includes(e.key)) choose(e.key - 1);
    else if (two.length && e.key.startsWith('Arrow')) two[at ? 0 : 1].focus();
    else if (two.length && go) { if (at < 0) two[0].focus(); else choose(at); }
    else if (go) step();
    else return;
    e.preventDefault();
  });

  /** 留一张影，(格子, { theme }, done)：照完、不照都叫一次 done(照了没有)。真的在 ui/album.js，晚到；没到以前当作没照。 */
  U.photo = (slot, o, done) => { if (done) done(false); };

  U.starsHtml = (n, cls) => {
    let out = '';
    for (let i = 1; i <= 5; i++) out += ico(i <= n ? 'star' : 'starOff', cls);
    return out;
  };
})(globalThis.G = globalThis.G || {});
