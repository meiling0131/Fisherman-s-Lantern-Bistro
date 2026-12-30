// 面板的底子：从底部弹出的羊皮纸，打开时世界暂停。这儿管开关和大家都用的零件，一块块面板在别的文件里登记。
// 每个面板是一份定义：{ title, sub, cls, dialog, modal, render(arg) -> html, on(action, data, arg), onOpen(body, arg), onClose(arg), tick() 每帧, locked() 这会儿关不掉 }。
(function (G) {
  'use strict';

  const P = (G.Panels = {});
  const defs = {};
  let layer = null;
  let dialog = null;     // 确认框（可以叠在面板上面）
  /** 开着的那块：{ name, arg, def, shade, sheet, body, titleEl, subEl, at 什么时候弹出来的 }，没有是 null。面板要记的（翻到哪页）也写在这儿，关了就忘。 */
  P.cur = null;

  const { ico, esc } = G.UI;
  const val = (v, arg) => (typeof v === 'function' ? v(arg) : v);

  P.define = (name, def) => { defs[name] = def; };
  P.has = (name) => !!defs[name];
  P.isOpen = () => !!P.cur || !!dialog;
  P.current = () => (P.cur ? P.cur.name : null);

  function resume() {
    if (!P.cur && !dialog && !G.UI.titleShown() && !G.Scenes.on()) G.Sim.paused = false;
  }

  /** 内容变了，重画当前面板（保留滚动位置）。soft 是只换变了的地方。 */
  function paint(soft) {
    if (!P.cur) return;
    const { def, arg } = P.cur;
    P.cur.titleEl.textContent = val(def.title, arg) || '';
    P.cur.subEl.textContent = val(def.sub, arg) || '';
    if (soft) { G.UI.morph(P.cur.body, def.render(arg)); return; }
    const keep = P.cur.body.scrollTop;
    P.cur.body.innerHTML = def.render(arg);
    P.cur.body.scrollTop = keep;
  }
  P.redraw = () => paint();
  /** 不是她点的，是后台有了动静（存了一回、云端回了话）：手里打着的、按着的都不打断。 */
  P.freshen = () => paint(true);

  function shut() {
    if (!P.cur) return;
    const c = P.cur;
    P.cur = null;
    G.Sim.cooking = false;
    c.shade.remove();
    c.sheet.remove();
    if (c.def.onClose) c.def.onClose(c.arg);
    resume();
  }
  /** 关掉当前面板。正忙着的（锅还没离火）关不掉。 */
  P.close = () => { if (P.cur && !(P.cur.def.locked && P.cur.def.locked())) shut(); };
  /** 正忙着的、问到一半的也关掉：换了一局，从前那局的都不作数了。 */
  P.shut = () => { if (dialog) dialog.close(); shut(); };

  P.open = (name, arg) => {
    const def = defs[name];
    if (!def) { G.UI.toast((G.LATE || []).length ? '还在路上，过几秒再点' : '这个还没开放'); return; }      // 晚到的界面开了局才下载
    shut();
    G.Sim.paused = true;
    G.Sim.cooking = name === 'cook' || name === 'wok';
    const shade = G.UI.node('<div class="shade"></div>');
    const sheet = G.UI.node(`
      <div class="sheet${def.dialog ? ' dialog' : ''} ${def.cls || ''}" role="dialog" aria-modal="true">
        <div class="head"><span class="title"></span><span class="sub"></span>${def.modal ? '' : '<button class="x" aria-label="关闭">×</button>'}</div>
        <div class="body"></div>
      </div>`);
    P.cur = { name, arg, def, shade, sheet, at: performance.now(), body: sheet.querySelector('.body'), titleEl: sheet.querySelector('.title'), subEl: sheet.querySelector('.sub') };
    const stray = G.UI.stray(shade, sheet), close = (e) => { if (!stray(e)) P.close(); };
    if (!def.modal) {
      shade.addEventListener('click', close);
      sheet.querySelector('.x').addEventListener('click', close);
    }
    P.cur.body.addEventListener('click', (e) => {
      if (stray(e)) return;
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled || !P.cur) return;
      G.Audio.play('tap');
      if (def.on) def.on(b.dataset.a, b.dataset, P.cur.arg);
    });
    layer.append(shade, sheet);
    paint();
    if (def.onOpen) def.onOpen(P.cur.body, arg);
    P.update();
  };

  /** 确认框。opts: { title, text（可以用 \n 换行）, yes, no, onYes, onNo, danger } */
  P.confirm = (opts) => {
    if (dialog) dialog.close();
    G.Sim.paused = true;
    const shade = G.UI.node('<div class="shade"></div>');
    const sheet = G.UI.node(`
      <div class="sheet dialog" role="alertdialog" aria-modal="true">
        <div class="head"><span class="title">${esc(opts.title || '确认')}</span></div>
        <div class="body">
          <div class="ask">${String(opts.text || '').split('\n').map(esc).join('<br>')}</div>
          <div class="btns">
            <button class="act alt" data-a="no">${esc(opts.no || '取消')}</button>
            <button class="act${opts.danger === false ? ' go' : ''}" data-a="yes">${esc(opts.yes || '确定')}</button>
          </div>
        </div>
      </div>`);
    const stray = G.UI.stray(sheet), close = () => { shade.remove(); sheet.remove(); dialog = null; resume(); };
    dialog = { close };
    sheet.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b || stray(e)) return;
      close();
      G.Audio.play('tap');
      if (b.dataset.a === 'yes' && opts.onYes) opts.onYes();
      if (b.dataset.a === 'no' && opts.onNo) opts.onNo();
    });
    layer.append(shade, sheet);
  };

  P.init = (hud, root) => { layer = root; };
  /** 开着的面板自己动。 */
  P.update = () => { if (P.cur && P.cur.def.tick) P.cur.def.tick(); };

  // ---------- 零件 ----------
  const itemName = (id) => (G.ITEMS[id] ? G.ITEMS[id].name : G.RECIPES[id] ? G.RECIPES[id].name : id);
  P.itemName = itemName;
  P.cell = (id, n, cls) => `<div class="cell ${cls || ''}">${ico(id, 'l')}<span class="n">${n}</span><span>${esc(itemName(id))}</span></div>`;
  P.price = (n) => `<span class="price">${ico('coin', 's')}${n}</span>`;
  /** 钟点：9.3 → 9:18。 */
  P.hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  P.pct = (x) => Math.round(x * 100) + '%';
  /** 花费一览：金币、木头、石头，够不够用颜色区分。 */
  P.costHtml = (cost) => {
    const s = G.state;
    const part = (icon, need, have) => (need ? `<span class="need ${have >= need ? 'ok' : 'lack'}">${ico(icon, 's')}${need}</span>` : '');
    return part('coin', cost.coins, s.coins) + part('wood', cost.wood, s.wood) + part('stone', cost.stone, s.stone);
  };
  /** 手上的金币、木头、石头。 */
  P.wallet = () => {
    const s = G.state;
    return `<div class="wallet"><span>${ico('coin')}${s.coins}</span><span>${ico('wood')}${s.wood}</span><span>${ico('stone')}${s.stone}</span></div>`;
  };
  /** 一排选一个：opts 是 [值, 写什么]，now 是现在选着的。 */
  P.seg = (act, opts, now) => `<div class="seg">${opts.map(([v, text]) => `<button data-a="${act}" data-v="${v}" class="${v === now ? 'selected' : ''}">${text}</button>`).join('')}</div>`;
  /** 左边是什么、右边是多少：一行；小方块。 */
  P.kv = (k, v, cls) => `<div class="kv"><span>${k}</span><b class="${cls || ''}">${v}</b></div>`;
  P.tile = (k, v, cls) => `<div class="tile"><span>${k}</span><b class="${cls || ''}">${v}</b></div>`;
  /** 几张里选一张。 */
  P.picks = (ids, table) => `<div class="picks n${ids.length}">${ids.map((id, i) => `<button class="pick" style="--i:${i}" data-a="pick" data-id="${id}">
    ${ico(table[id].icon, 'xl')}<b>${esc(table[id].name)}</b><span>${G.UI.phrases(table[id].desc)}</span>${table[id].tip ? `<em>${G.UI.phrases(table[id].tip)}</em>` : ''}</button>`).join('')}</div>`;
  const GUARD = 500;                     // 刚弹出来的半秒里点不动，免得手快误选（毫秒）
  P.tooSoon = () => performance.now() - P.cur.at < GUARD;

  const faces = {};
  /** 村里人的头像：r 是 { look 长相, job 穿哪一行的衣服 }。 */
  P.face = (r) => {
    const key = r.look + ':' + (r.job || '');
    if (!faces[key]) {
      const S = G.Sprites;
      faces[key] = S.char(S.jobLook(S.look(r.look), r.job)).down[0].toDataURL();
    }
    return faces[key];
  };
  /** 说的话，一句一行。 */
  P.said = (lines) => lines.map((t) => `<span>${G.UI.phrases(t)}</span>`).join('');
  /** 客人说的一段话，连同留下的东西。 */
  P.speaker = (v, name) => `<div class="story"><img class="face" src="${P.face({ look: v.seed })}" alt="" draggable="false"><div>${name ? `<b>${esc(name)}</b>` : ''}
          <p>${P.said(v.lines)}</p><span class="gift">${ico(v.gift.icon)}${esc(v.gift.text)}</span></div></div>`;
})(globalThis.G = globalThis.G || {});
