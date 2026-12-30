// 搬存档：把这份进度带到别处接着玩，或者从别处搬过来；每晚的存档点、换下来的几份也在这儿，随时回得去。写法和留底的规矩在 base/carry.js。
(function (G) {
  'use strict';

  const P = G.Panels, C = G.Carry, { node } = G.UI, U = (G.CarryUI = {});
  const EARLY = 3;                 // 头两晚还没什么好丢的，不提醒
  const WHY = { night: '睡下时存的', new: '重新开始以前的', swap: '换下来的', broken: '这一版读不出来，原样收着', build: '换新版以前的', old: '旧标签页的', tab: '另一个页面的' };
  const BAD = { none: '这里头没有存档码。', cut: '这串不全，回去重新复制一遍。', newer: '这是更新的版本存的。先刷新一下，再来搬。' };
  let dud = 0;                     // 留底里哪一条试过打不开（它的 at）：换不回来，就让它能存成文件带走

  const when = (t) => { const d = new Date(t); return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  /** 一处的回话：out 带走那边，into 搬进来那边。直接改字，不重画，粘贴框里的东西还在。 */
  const say = (at, text, bad) => { const el = P.cur && P.cur.body.querySelector(`[data-say=${at}]`); if (el) { el.textContent = text; el.classList.toggle('warn', !!bad); } };
  const tell = (text, bad) => { if (P.current() === 'carry') say('out', text, bad); else G.UI.toast(text, bad ? 'warn' : 'good'); };
  /** 带走了一份：记下来，这几天不再提醒。 */
  const took = (text) => { G.Save.took(); if (P.current() === 'summary') P.redraw(); tell(text); };

  // ---------- 带走 ----------
  /** 放进剪贴板；浏览器不让，换老办法再试。返回成没成。 */
  function copy(text) {
    const old = () => {
      const box = document.body.appendChild(node('<textarea readonly style="position:fixed;top:0;opacity:0"></textarea>'));
      box.value = text;
      box.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { /* 那就是不让 */ }
      box.remove();
      return ok;
    };
    try { return navigator.clipboard.writeText(text).then(() => true, old); } catch (e) { return Promise.resolve(old()); }
  }
  /** 存成文件：平板手机上弹分享单，能存进「文件」，也能发给人；电脑上直接下载。done(说什么) 存好了叫一声。 */
  function send(text, name, done) {
    const file = new File([text], name, { type: 'text/plain' }), pad = matchMedia('(pointer: coarse)').matches || ('standalone' in navigator && navigator.maxTouchPoints > 1);      // 平板接了键盘也算
    const down = () => {
      const a = node('<a></a>');
      a.href = URL.createObjectURL(file);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      done('存成文件了，在下载里。');
    };
    if (!pad || !navigator.canShare || !navigator.canShare({ files: [file] })) { down(); return; }
    navigator.share({ files: [file] }).then(() => done('存成文件了。'), (e) => { if (e.name !== 'AbortError') down(); });
  }
  const fileName = (day) => { const d = new Date(); return `渔火小馆 第${day}天 ${d.getMonth() + 1}月${d.getDate()}日.txt`; };
  const clip = () => copy(C.pack(G.Save.raw())).then((ok) => { if (ok) took('复制好了。到要接着玩的地方点「搬存档」，再点「粘贴存档码」。'); else tell(G.Save.boxed() ? '这儿不让复制。' : '这儿不让复制，点「存成文件」吧。', true); });
  /** 眼下这份带走一份：存成文件，不让存的地方就复制。 */
  U.take = () => { const raw = G.Save.raw(); if (G.Save.boxed()) clip(); else send(C.pack(raw), fileName(C.card(raw).day), took); };
  /** 日结底下的一句：今晚存好了没有；进度只在这一处的，提醒带走一份。 */
  U.night = () => {
    const { local, night } = G.Save.status, bad = local !== 'ok', alone = G.state.day >= EARLY && G.Save.alone();
    const text = bad ? '这台设备存不下，关掉页面就没了。' : !night ? '可是设备满了，存档点留不下。' : !alone ? '想回到这一晚，去设置里点「搬存档」。'
      : G.UI.desk() ? '只在桌面版里，删了图标就没了。' : 'standalone' in navigator ? '只在这个浏览器里，一个星期没来，可能让它自己清掉。' : '只在这个浏览器里，清了数据就没了。';      // 苹果的浏览器：一个星期没碰过的网站，存的东西会清
    return `<div class="saved"><p class="note${bad || !night ? ' warn' : ''}"><b>${bad ? '今晚没存上' : '今晚存好了'}</b>${G.UI.phrases(text)}</p>${bad || !night || alone ? '<button class="act alt" data-a="file">带走一份</button>' : ''}</div>`;
  };

  // ---------- 搬进来 ----------
  /** 先说清楚是哪一份，点了头才换。from 是留底里的那一条。 */
  function offer(state, from) {
    const c = C.card(G.serialize(state)), mine = C.card(G.Save.raw());
    P.confirm({
      title: from ? '换回这一份' : '接着这份玩', yes: '接着玩', no: '算了', danger: false,
      text: `${C.line(c)}${c.savedAt ? `\n${when(c.savedAt)}存的` : ''}${mine ? `\n眼下这份（第 ${mine.day} 天）${G.Save.fate()}。` : ''}`,
      onYes: () => {
        if (G.Save.swap(state, from ? 'back' : 'carry', `接上了，第 ${c.day} 天`, from)) return;
        if (from) dud = from.at;
        P.open('carry');
        say('into', '这一份有地方坏了，打不开。原来的没动。', true);
      },
    });
  }
  /** 收到一段字：是存档就问，不是就说哪儿不对。 */
  function take(text) {
    const got = C.unpack(text);
    say('into', got.state ? '' : BAD[got.bad], true);
    if (got.state) offer(got.state);
    return !!got.state;
  }
  function paste() {
    const box = P.cur.body.querySelector('textarea'), byHand = () => { box.hidden = false; box.focus(); say('into', '长按上面的框，点「粘贴」。'); };
    try { navigator.clipboard.readText().then(take, byHand); } catch (e) { byHand(); }
  }

  const row = (k) => {
    const c = C.unpack(k.raw).state && C.card(k.raw);
    return `<button class="row news keep" data-a="kept" data-at="${k.at}"><span><b class="name">${c ? C.line(c) : '读不出来的一份'}</b>
      <span class="desc">${WHY[k.why]} · ${when(k.at)}</span></span><b>${c && k.at !== dud ? '换回来' : G.Save.boxed() ? '复制' : '存成文件'}</b></button>`;
  };
  const rows = (name, tip, list) => (list.length ? `<div class="sec">${name}<small>${tip}</small></div>${list.map(row).join('')}` : '');
  /** 进度跟不跟人走，照这儿的实情说：有的地方登录不了，就别叫人去登录。 */
  function where() {
    const { user, available } = G.Account.state;
    if (G.Save.status.cloud === 'ok') return user ? '进度跟着你的账号走，换台设备登录就在。到不能登录的地方玩，才用得着这个。' : '进度跟着你的 Claude 账号走，换台设备打开这个页面就在。搬到别的地方玩，才用得着这个。';
    if (user) return '云端这会儿没存上，进度只在这台设备的这个浏览器里。';
    return `进度只存在这台设备的这个浏览器里。添加到桌面的那个、别的设备，都各存各的。${available ? '登录账号，就能跟着你走。' : ''}`;
  }
  P.define('carry', {
    title: '搬存档',
    cls: 'carry-sheet',
    render: () => {
      const boxed = G.Save.boxed(), raw = G.Save.raw(), c = C.card(raw), kept = G.Save.kept().filter((k) => k.raw !== raw);      // 刚换新版、还没往下玩的时候，留的那份和眼下一样
      return `${c ? `
        <div class="sec">带走这一份<small>${C.line(c)}</small></div>
        <p class="note">${where()}</p>
        <div class="btns"><button class="act go" data-a="copy">复制存档码</button>${boxed ? '' : '<button class="act alt" data-a="file">存成文件</button>'}</div>
        <p class="note" data-say="out"></p>` : ''}
        <div class="sec">搬一份进来</div>
        <p class="note">到原来玩的地方，点「搬存档」里的「复制存档码」，再回到这儿粘贴。存成文件的，就选文件。</p>
        <textarea rows="3" placeholder="长按这里，粘贴存档码" hidden></textarea>
        <p class="note" data-say="into"></p>
        <div class="btns"><button class="act ${c ? 'alt' : 'go'}" data-a="paste">粘贴存档码</button><label class="act alt">选文件<input type="file" accept=".txt,text/plain"></label></div>
        ${rows('存档点', '最近三晚睡下时的，点一下就回去', kept.filter((k) => k.why === 'night'))}
        ${rows('留底', '换下来的，点一下就换回来', kept.filter((k) => k.why !== 'night'))}`;
    },
    onOpen: (body) => {
      body.addEventListener('input', (e) => { if (e.target.tagName === 'TEXTAREA' && e.target.value.trim() && take(e.target.value)) e.target.blur(); });
      body.addEventListener('change', (e) => {
        const f = e.target.type === 'file' && e.target.files[0];
        if (f) f.text().then(take);
        if (f) e.target.value = '';
      });
    },
    on: (a, d) => {
      if (a === 'copy') clip();
      else if (a === 'file') U.take();
      else if (a === 'paste') paste();
      else if (a === 'kept') {
        const k = G.Save.kept().find((q) => q.at === +d.at), got = C.unpack(k.raw);
        if (got.state && k.at !== dud) offer(got.state, k);
        else if (G.Save.boxed()) copy(k.raw).then((ok) => tell(ok ? '复制好了。' : '这儿不让复制。', !ok));
        else send(k.raw, fileName('？'), tell);
      }
    },
  });
})(globalThis.G = globalThis.G || {});
