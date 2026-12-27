// 满屏的一页：留一张影，翻照好的大图。画在 art/album*.js，题字在 ui/albumwords.js，相册那块面板在 ui/album.js。开了局才下载。
// G.UI.photo(格子, { theme }, done)  留影，见 ui/kit.js。过节的不给 theme，就让她自己挑做哪样
// G.AlbumPage.look(格子, { label, go })  翻到那一格的大图，关上就回到原来那儿。{ label, go } 可以不给；给了，底下多一个按钮，点了先关上再 go()
(function (G) {
  'use strict';

  const V = (G.AlbumPage = {});
  const U = G.UI, A = G.Album, Art = G.AlbumArt, W = G.AlbumWords, Sc = G.Scenes, { esc } = U, { clamp, hash2 } = G;
  const play = (name, vol) => G.Audio.play(name, vol);

  /**
   * 开着的那一页：{ mode take 留影 | look 看大图, slot 哪一格, st pose 挑着 | ink 正画着 | write 题着字 | done 画好了, o 她挑的 { theme, pose, frame, line }（姿势、题字没挑过的空着，见 plan）, pic 眼下这张,
   *   was 原来那张, shot 照了没有, fixed 做哪样别处定好了, done 关上叫谁, extra 多一个按钮, tab 窄屏翻到哪一栏, node, el, canvas, g, W, H, k 放大几倍, low 底下留几格写字, t 画到第几秒, ink 墨洇到哪儿了 }
   */
  let cur = null, last = 'plain', stance = '';              // last 上回挑的相框，stance 上回挑的姿势
  V.on = () => !!cur;

  // ---------- 字 ----------
  const PARTS = [[5, '后半夜'], [7.5, '清早'], [11, '上午'], [13.5, '晌午'], [16.5, '下午'], [19, '傍晚'], [24, '夜里']];
  /** 哪天、什么节气、什么时辰、什么天。 */
  V.when = (id, p) => {
    const s = G.state;
    if (id === 'reunion') return `照着第 ${s.tale.home} 天那晚画的`;
    return [`第 ${p.day} 天`, G.Year.term(s, p.day), Art.always(id, p.theme) ? '' : PARTS.find(([h]) => p.at < h || h === 24)[1], p.sky === '晴天' ? '' : p.sky].filter(Boolean).join(' · ');
  };
  const name = (id, theme) => { const { name, themes } = G.ALBUM[id]; return themes ? `${name} · ${themes[theme] || ''}` : name; };
  /** 那天穿的什么；都是平常那身就不说。 */
  function wore(p) {
    const list = (v, books) => v.map((k, i) => k && books[i][k] && books[i][k].name).filter(Boolean).join('、'), her = list(p.her, [G.CLOTHES, G.HATS]), him = p.him ? list(p.him, [G.HIS, G.HIS, G.HIS]) : '';
    return [her && `她：${her}`, him && `他：${him}`].filter(Boolean).join('　');
  }
  // 先生站在画架后头说的
  const SAYS = { two: ['站好了，一盏茶就得', '挨近些，纸就这么宽', '想笑就笑，笑了好画', '下巴收一收。好，就这样'], one: ['站好了，一盏茶就得', '旁边空着的，我照空着的画', '眉毛别动，话可以说', '看我这儿。对，别看路'] };
  const AWAY = '他在学里？不要紧，我记得他的样子';
  const WET = ['别动，墨还没干', '别动，画到眉毛了', '别眨眼，正画眼睛'];
  const DRY = ['干了。收好，别折着', '像不像？像就收着', '好了。能动了'];
  const pick = (list, n) => list[n % list.length];
  const words = () => W.of(cur.slot, cur.pic);

  // ---------- 开、关 ----------
  function open(q) {
    while (cur) close();                                                   // 收起来的时候又翻开一页的，也收掉
    const s = G.state, node = U.node(`<div class="ap ${q.mode}" role="dialog" aria-label="${q.mode === 'take' ? '留影' : '相片'}">
      <div class="ap-art"><div class="ap-pic"><canvas></canvas><div class="ap-cap"><div><p class="ap-say"></p><p class="ap-his"></p></div><i class="ap-seal"></i></div></div>
        <button class="ap-turn prev" data-a="prev" aria-label="上一张">‹</button><button class="ap-turn next" data-a="next" aria-label="下一张">›</button></div>
      <div class="ap-side"><div class="ap-head"><b></b><span></span></div><div class="ap-tabs filters"></div><div class="ap-body"></div><div class="ap-acts"></div></div>
      <button class="ap-x" data-a="close" aria-label="${q.mode === 'take' ? '不照了' : '关上'}">×</button></div>`);
    const at = (sel) => node.querySelector(sel), canvas = at('canvas');
    cur = Object.assign({ st: q.mode === 'take' ? 'pose' : 'done', t: 0, tt: 9, tab: '', seed: s.day + A.count(s), node, canvas, g: canvas.getContext('2d') }, q);
    cur.el = { art: at('.ap-art'), pic: at('.ap-pic'), cap: at('.ap-cap'), say: at('.ap-say'), his: at('.ap-his'), seal: at('.ap-seal'), title: at('.ap-head b'), line: at('.ap-head span'), tabs: at('.ap-tabs'), body: at('.ap-body'), acts: at('.ap-acts') };
    const stray = U.stray(node);
    node.addEventListener('click', (e) => {
      if (stray(e) || !cur) return;
      const b = e.target.closest('[data-a]');
      if (b && !b.disabled) { play('tap'); act(b.dataset.a, b.dataset.v); } else if (!b && cur.st === 'ink' && e.target.closest('.ap-art')) cur.ink.t = 9;      // 等不及：点一下就画好
    });
    let from = null;                                                       // 看大图：手指左右一划就翻页
    cur.el.art.addEventListener('pointerdown', (e) => { from = { x: e.clientX, y: e.clientY }; });
    cur.el.art.addEventListener('pointerup', (e) => { const dx = from ? e.clientX - from.x : 0; if (cur && cur.mode === 'look' && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(e.clientY - from.y) * 1.5) turn(dx < 0 ? 1 : -1); from = null; });
    cur.el.body.addEventListener('scroll', edges, true);
    document.getElementById('layer').appendChild(node);
    window.addEventListener('keydown', keys, true);
    Sc.lend(paint, close);
    render();
    paint(0);
  }
  function close() {
    const c = cur;
    if (!c) return;
    cur = null;
    window.removeEventListener('keydown', keys, true);
    c.node.classList.add('out');
    setTimeout(() => c.node.remove(), 260);
    Sc.lend(null);
    if (G.Panels.current() === 'album') G.Panels.redraw();
    U.refresh();
    if (c.shot && A.count(G.state) === 1) U.toast('相册收在背包里，想看随时翻', 'good');
    if (c.done) c.done(!!c.shot);
  }
  function keys(e) {
    if (!cur || e.metaKey || e.ctrlKey || e.altKey) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') close();
    else if (cur.mode === 'look' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) turn(e.key === 'ArrowLeft' ? -1 : 1);
    else return;
    e.preventDefault();
  }

  /** 上一回挑的姿势；重开过页面的，看最后照的那一张。 */
  const before = (s) => stance || Object.values(s.album.pics).reduce((a, b) => (a.day * 24 + a.at > b.day * 24 + b.at ? a : b), { day: 0, at: 0 }).pose;
  /** 照她挑的摆好。姿势没挑过、这会儿摆不成的：那一格手上有事的先忙着，别的照上一回；题字没挑过的：这个姿势自己有一句就写那句。 */
  function plan(s, slot, o) {
    const pic = A.sketch(s, slot, o), own = (p) => W.lines(slot, p.theme, !!p.him, p.pose).length > A.LINES;
    if (pic.pose !== o.pose && !Art.busy(slot, pic.theme)) pic.pose = A.sketch(s, slot, Object.assign({}, o, { pose: before(s) })).pose;
    if (o.line == null || o.line === A.LINES) pic.line = own(pic) ? A.LINES : 0;
    return pic;
  }

  U.photo = (slot, o, done) => {
    const s = G.state, why = A.why(s, slot), was = s.album.pics[slot] || null, theme = o && o.theme;
    if (why) { U.toast(why, 'warn'); if (done) done(false); return; }
    const q = { theme: theme || (was && was.day === s.day && was.theme) || '', pose: was ? was.pose : '', frame: last, line: null };
    open({ mode: 'take', slot, o: q, pic: plan(s, slot, q), was, fixed: !!theme, done });
  };
  /** 翻到那一格的大图；没照过的返回 false。 */
  V.look = (slot, extra) => {
    const pic = G.state.album.pics[slot];
    if (!pic) return false;
    open({ mode: 'look', slot, pic, extra });
    return true;
  };
  const taken = () => A.IDS.filter((id) => G.state.album.pics[id]);
  /** 看大图的时候翻到前一张、后一张，翻过头就接着从另一头来。 */
  function turn(n) {
    const all = taken(), id = all[(all.indexOf(cur.slot) + n + all.length) % all.length];
    if (cur.ink || id === cur.slot) return;
    show(id);
    play('paper');
  }
  function show(id) {
    Object.assign(cur, { slot: id, pic: G.state.album.pics[id], t: 0, tab: '', st: 'done', extra: null });
    cur.el.pic.classList.remove('in'); void cur.el.pic.offsetWidth; cur.el.pic.classList.add('in');
    render();
  }

  // ---------- 画多大 ----------
  /** 画尽量大：一格放大 k 倍，两个人占得住画面，四周还看得见景。 */
  function fit() {
    const { node, el, canvas } = cur, vw = window.innerWidth, vh = window.innerHeight, tall = vw <= vh * 1.05, short = !tall && vh < 520, his = words().his, key = [vw, vh, !!his].join();
    if (cur.fit === key) return;
    cur.fit = key;
    node.classList.toggle('tall', tall); node.classList.toggle('short', short); node.classList.toggle('tabs', tall ? vw < 700 : vh < 640);
    const w = el.art.clientWidth, h = el.art.clientHeight;
    let k = Math.max(2, Math.floor(Math.min(w, h) / 118));
    while (k > 3 && h / k < 132) k--;
    const big = Math.min(vw, vh) > 640, foot = short ? 0 : big ? 64 : 54;                            // 底下留多高写字
    while (k > 2 && (h - foot) / k < 112) k -= window.devicePixelRatio >= 2 ? 0.5 : 1;      // 画太矮，前头的东西要挡着人；细的屏幕上半格也齐整
    const w1 = clamp(Math.ceil(w / k), 118, 236), h1 = Math.min(Math.ceil(h / k), Math.ceil(w1 * 1.28));
    Object.assign(cur, { k, W: w1, H: h1, low: short ? 0 : Math.ceil((foot + (his ? 24 : 0)) / k) });
    if (canvas.width !== w1 || canvas.height !== h1) { canvas.width = w1; canvas.height = h1; }      // 大小没变就别动它：一动，画就白了
    canvas.style.width = w1 * k + 'px'; canvas.style.height = h1 * k + 'px';
    el.cap.style.cssText = `left:${10 * k}px;right:${9 * k}px;top:${(h1 - cur.low - 3) * k}px;height:${cur.low * k}px`;
    reach();                                                               // 转了个方向：那一排姿势，要不要翻也跟着变
  }
  function paint(dt) {
    fit();
    if (cur.st === 'ink') wash(dt);
    else {
      cur.t += dt;
      Art.photo(cur.g, cur.W, cur.H, cur.slot, cur.pic, cur.t, cur.low);
      if (cur.st === 'write') write(dt);
    }
    if ((cur.tt += dt) > 0.12) { cur.tt = 0; tiles(); }
  }

  // ---------- 挑姿势、相框那一栏里的小图 ----------
  /** 姿势那几格是活的：就是画上那两个人。 */
  function tiles() {
    const s = G.state, S = G.Sprites, p = cur.pic;
    const man = cur.el.body.querySelector('.ap-man');
    if (man) {
      const g = man.getContext('2d'), w = man.width, h = man.height;
      g.clearRect(0, 0, w, h);
      g.fillStyle = 'rgba(90,53,32,.16)'; g.fillRect(6, h - 5, w - 12, 4); g.fillRect(12, h - 6, w - 24, 6);
      Art.painter(g, (w >> 1) - 6, h - 4, cur.t + (cur.ink ? cur.ink.t : 0), { rest: cur.st === 'done' });
    }
    const row = strip(), [x0, x1] = row ? [row.scrollLeft, row.scrollLeft + row.clientWidth] : [];
    for (const c of row ? row.querySelectorAll('canvas') : []) {
      const at = c.parentNode;
      if (!c.offsetParent || at.offsetLeft > x1 || at.offsetLeft + at.offsetWidth < x0) continue;      // 翻过去的、还没露出来的，不画
      const g = c.getContext('2d'), w = c.width, h = c.height;
      g.imageSmoothingEnabled = false;
      if (c.dataset.pose === 'side' && Art.busy(cur.slot, p.theme)) { const b = Art.thumb(cur.slot, Object.assign({}, p, { pose: 'side', frame: 'plain' })); g.drawImage(b, (b.width - w) / 2, 38, w, h, 0, 0, w, h); continue; }      // 手上有事的：从那张里裁
      g.fillStyle = '#d3e6ea'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e4d3a4'; g.fillRect(0, h - 15, w, 15); g.fillStyle = '#cdb888'; g.fillRect(0, h - 15, w, 1);
      Art.couple(g, w / 2, h - 4, { her: S.her(s, p.her), him: p.him ? S.him(s, p.him) : null, shape: S.him(s, ['', '', '']), pose: c.dataset.pose, tone: [255, 255, 255], night: false }, cur.t);
    }
    for (const c of cur.el.body.querySelectorAll('canvas[data-frame]:not([data-ok])')) {      // 相框：从正画着的这张里裁一小块垫在里头
      if (!c.offsetParent) continue;
      const g = c.getContext('2d'), w = c.width, h = c.height, q = Art.hole(w, h, c.dataset.frame, 0), sw = q.w * 1.7, sh = q.h * 1.7;
      g.imageSmoothingEnabled = true;
      g.drawImage(cur.canvas, (cur.W - sw) / 2, (cur.H - cur.low) * 0.5, sw, sh, q.x, q.y, q.w, q.h);
      g.drawImage(Art.card(w, h, c.dataset.frame, 0), 0, 0);
      c.dataset.ok = 1;
    }
  }

  // ---------- 挑姿势那一排：两三行，横着翻 ----------
  const EDGE = 50, strip = () => cur && cur.el.body.querySelector('.ap-poses');      // EDGE 翻页的按钮占着边上几格
  /** 哪边还有，哪边亮出翻页的按钮。 */
  function edges() {
    const row = strip();
    if (!row) return;
    const [l, r] = row.parentNode.querySelectorAll('.ap-roll'), x = row.scrollLeft;
    l.hidden = x < 6; r.hidden = x > row.scrollWidth - row.clientWidth - 6;
  }
  /** 往后（v 是 1）、往前（-1）翻：头一个没露全的，翻到露全。 */
  function roll(v) {
    const row = strip(), w = row.clientWidth, x = row.scrollLeft, all = [...row.children], q = v > 0 ? all.find((b) => b.offsetLeft + b.offsetWidth > x + w - EDGE) : all.reverse().find((b) => b.offsetLeft < x + EDGE);
    if (q) row.scrollTo({ left: v > 0 ? q.offsetLeft - EDGE : q.offsetLeft + q.offsetWidth + EDGE - w, behavior: 'smooth' });
  }
  /** 挑中的那个要看得见。 */
  function reach() {
    const row = strip(), on = row && row.querySelector('.on');
    if (on && (on.offsetLeft < row.scrollLeft + EDGE || on.offsetLeft + on.offsetWidth > row.scrollLeft + row.clientWidth - EDGE)) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
    edges();
  }

  // ---------- 那一栏 ----------
  const TITLE = { info: '这一张', theme: '过节', pose: '姿势', frame: '相框', line: '题字' };
  const from = (k) => { const q = G.FRAMES[k]; return q.from === 'prize' ? '彩头铺' : q.from ? `集 ${A.GIFTS.find((o) => o.frame === k).n} 张` : ''; };
  const SECTION = {
    info: () => {
      const s = G.state, p = cur.pic, w = wore(p), alone = !p.him && G.ALBUM[cur.slot];
      return `<p class="ap-when">${V.when(cur.slot, p)}</p>${w ? `<p>${esc(w)}</p>` : ''}${p.late ? `<p>第 ${p.late} 天，补上了他</p>` : ''}${alone ? `<p>${G.Zhou.home(s) ? '旁边还给他空着' : '旁边空着的，是给他留的'}</p>` : ''}${cur.low ? '' : caption()}`;
    },
    theme: () => { const { themes } = G.ALBUM[cur.slot], now = cur.pic.theme; return Object.keys(themes).map((k) => `<button class="ap-line${k === now ? ' on' : ''}" data-a="theme" data-v="${k}">${themes[k]}</button>`).join(''); },
    pose: () => {
      const { pic, slot } = cur, list = A.poses(G.state, slot, pic.theme);
      return `<div class="ap-strip"><div class="ap-poses${list.length > 12 ? '' : list.length > 8 ? ' some' : ' few'}">${list.map((k) => `<button class="${k === pic.pose ? 'on' : ''}" data-a="pose" data-v="${k}"><canvas data-pose="${k}" width="88" height="66"></canvas><b>${k === 'side' && Art.busy(slot, pic.theme) ? '忙着' : A.poseName(k, !!pic.him)}</b></button>`).join('')}</div>
        <button class="ap-roll prev" data-a="roll" data-v="-1" aria-label="往前翻" hidden><i>‹</i></button><button class="ap-roll next" data-a="roll" data-v="1" aria-label="往后翻" hidden><i>›</i></button></div>`;
    },
    frame: () => { const have = A.frames(G.state); return `<div class="ap-frames">${Object.keys(G.FRAMES).map((k) => `<button class="${k === cur.pic.frame ? 'on' : ''}${have.includes(k) ? '' : ' off'}" data-a="frame" data-v="${k}"><canvas data-frame="${k}" width="68" height="48"></canvas><b>${have.includes(k) ? G.FRAMES[k].name : from(k)}</b></button>`).join('')}</div>`; },
    line: () => {      // 照姿势写的那句（排第四的）摆在最前头
      const { pic, slot } = cur, list = W.lines(slot, pic.theme, !!pic.him && !pic.late, pic.pose).map((t, i) => `<button class="ap-line${i === (pic.line || 0) ? ' on' : ''}" data-a="line" data-v="${i}">${U.phrases(t)}</button>`);
      return [...list.slice(A.LINES), ...list.slice(0, A.LINES)].join('');
    },
  };
  /** 重写那一栏里的一段。 */
  const redo = (...list) => { for (const k of list) { const q = cur.el.body.querySelector('.ap-sec.' + k); if (q) q.innerHTML = `<h4>${TITLE[k]}</h4>${SECTION[k]()}`; } reach(); };
  /** 手机横着拿，画上没地方写字，写在旁边。 */
  const caption = () => { const q = words(); return `<blockquote>${U.phrases(q.text)}${q.his ? `<u>${U.phrases(q.his)}</u>` : ''}</blockquote>`; };
  const secs = () => (cur.st === 'pose' ? [!cur.fixed && G.ALBUM[cur.slot].themes && 'theme', 'pose', 'frame', 'line'] : cur.mode === 'look' ? ['info', 'frame', 'line'] : []).filter(Boolean);
  const btn = (a, text, cls, v) => `<button class="act ${cls || ''}" data-a="${a}"${v ? ` data-v="${v}"` : ''}>${text}</button>`;

  /** 一份礼的小图：相框画出来，家具用它自己的图标。相册封面上也用。 */
  V.prize = (q) => (q.frame ? `<canvas width="45" height="33" data-frame="${q.frame}"></canvas>` : U.ico('fu_' + q.furn[0], 'l'));
  /** 他在旁边画着；照完了，写着第几张，送了什么，下一份礼还差几张。 */
  function result() {
    const s = G.state, n = A.count(s), next = A.next(s), { gift } = cur, man = '<canvas class="ap-man" width="84" height="44"></canvas>';
    if (cur.st !== 'done') return `<div class="ap-done">${man}</div>`;
    return `<div class="ap-done${gift ? ' got' : ''}">${man}<div class="ap-n">相册里有 <b>${n}</b> 张了<small>${next ? `再照 ${next.n - n} 张，送你${esc(next.name)}` : '二十八格，都满了'}</small></div>${cur.low ? '' : caption()}
      ${gift ? `<div class="ap-gift">${V.prize(gift)}<div><b>${U.phrases(`集够 ${gift.n} 张，先生送你${gift.name}`)}</b><span>${U.phrases(!gift.frame ? '家具收好了，回小屋布置的时候摆出来' : gift.furn ? `${G.FRAMES[gift.frame].name}这就能换上，相框回小屋挂起来` : '下回留影就能用，照好的也能换上')}</span></div></div>` : ''}</div>`;
  }
  const lone = () => cur.mode === 'look' && !cur.pic.him && G.Zhou.home(G.state);
  function acts() {
    if (cur.st === 'pose') return btn('shoot', '画下来', 'wide');
    if (cur.st !== 'done') return '';
    if (cur.mode === 'take') return btn('close', '收进相册', 'go wide') + btn('again', '再画一张', 'alt') + (cur.was ? btn('undo', '留原来那张', 'alt') : '');
    const next = cur.mended && A.lone(G.state)[0];
    return (lone() ? btn('mend', '补上他', 'wide') : next ? btn('to', '还有空着的 · 下一张', 'wide', next) : '') + (cur.extra ? btn('extra', esc(cur.extra.label), 'alt') : '') + (A.why(G.state, cur.slot) ? '' : btn('retake', '重画一张', 'alt'));
  }
  function render() {
    const { el, mode, st, slot } = cur, list = secs(), both = !!cur.pic.him;
    if (!list.includes(cur.tab)) cur.tab = list[0] || '';
    cur.fit = ''; fit();                                                   // 题字几行变了，画跟着让一让
    el.title.innerHTML = (mode === 'take' && !cur.fixed ? G.ALBUM[slot].name : name(slot, cur.pic.theme)).split(' · ').map((t) => `<i class="ph">${esc(t)}</i>`).join(' · ');
    say(mode === 'look' ? `${taken().indexOf(slot) + 1} / ${taken().length} 张` : st === 'pose' ? (both && !G.Town.at && G.Zhou.here && !G.Zhou.here(G.state) ? AWAY : pick(both ? SAYS.two : SAYS.one, cur.seed)) : st === 'done' ? pick(DRY, cur.seed) : pick(WET, cur.seed));
    el.tabs.innerHTML = list.length > 1 ? list.map((k) => `<button data-a="tab" data-v="${k}" class="${k === cur.tab ? 'selected' : ''}">${TITLE[k]}</button>`).join('') : '';
    el.body.innerHTML = list.map((k) => `<section class="ap-sec ${k}${k === cur.tab ? ' on' : ''}"><h4>${TITLE[k]}</h4>${SECTION[k]()}</section>`).join('') + (mode === 'take' && st !== 'pose' ? result() : '');
    el.body.scrollTop = 0;
    reach();
    el.acts.innerHTML = acts();
    cur.node.classList.toggle('one', mode !== 'look' || taken().length < 2);
    sign(st === 'done');
    cur.tt = 9;
  }
  const say = (text) => { cur.el.line.textContent = text; };
  /** 底下题的字：inked 是写定了、盖过印的；没写定的淡淡的，像拿炭笔先比着。 */
  function sign(inked) {
    const q = words(), { cap, seal } = cur.el, two = !!cur.pic.him;
    cur.el.say.innerHTML = U.phrases(q.text); cur.el.his.innerHTML = q.his ? U.phrases(q.his) : '';
    seal.innerHTML = two ? '渔<br>舟' : '渔';
    cap.classList.toggle('inked', inked); cap.classList.toggle('two', two); cap.classList.remove('stamp');
  }

  // ---------- 点了什么 ----------
  function act(a, v) {
    const s = G.state, { el } = cur, mark = () => { for (const b of el.body.querySelectorAll(`[data-a=${a}]`)) b.classList.toggle('on', b.dataset.v === v); };
    if (a === 'close') return close();
    if (a === 'prev' || a === 'next') return turn(a === 'prev' ? -1 : 1);
    if (a === 'tab') { cur.tab = v; for (const b of el.tabs.children) b.classList.toggle('selected', b.dataset.v === v); for (const q of el.body.children) q.classList.toggle('on', q.classList.contains(v)); cur.tt = 9; reach(); return; }
    if (a === 'roll') return roll(+v);
    if (a === 'frame' && !A.frames(s).includes(v)) return say(G.FRAMES[v].from === 'prize' ? `${G.FRAMES[v].name}：大集的彩头铺里换` : `${G.FRAMES[v].name}：${from(v).replace('集', '集够')}，先生就送`);
    if (cur.mode === 'look' && (a === 'frame' || a === 'line')) { A.dress(s, cur.slot, { [a]: a === 'line' ? +v : v }); mark(); sign(true); return; }
    if (cur.st === 'pose' && ['theme', 'pose', 'frame', 'line'].includes(a)) {
      cur.o[a] = a === 'line' ? +v : v;
      if (a === 'frame') last = v;
      if (a === 'pose') stance = v;
      cur.pic = plan(s, cur.slot, cur.o);
      mark(); sign(false);
      if (a === 'theme') redo('pose', 'line'); else if (a === 'pose') redo('line');
      cur.tt = 9;
      return;
    }
    if (a === 'shoot') return shoot();
    if (a === 'again') { cur.st = 'pose'; cur.gift = null; cur.seed++; cur.pic = plan(s, cur.slot, cur.o); return render(); }
    if (a === 'undo') { A.keep(s, cur.slot, cur.was); return close(); }
    if (a === 'mend') return mend();
    if (a === 'to') { show(v); return; }
    if (a === 'retake') { const { slot } = cur; close(); return U.photo(slot, null, () => V.look(slot)); }
    if (a === 'extra') { const { go } = cur.extra; close(); go(); }
  }

  // ---------- 画下来：笔来回几趟，墨从笔底下洇开，颜色跟着上来；题字，盖印 ----------
  const WASH = 2, MOST = 1.35, WORD = 0.055, PRESS = 0.32;      // 画多久（秒）；墨走到头是几；一个字多久；印落下来以前那一声起多早
  /** 笔走的路，和每一格轮到的先后（0 到 1）。him 是只添身边那个人：几笔都落在他那半边。 */
  function strokes(w, h, q, him) {
    const N = 26, path = [], at = new Float32Array(w * h), R = Math.max(q.w, q.h) * (him ? 0.9 : 0.55);
    for (let i = 0; i <= N; i++) {
      const u = i / N, row = Math.min(2, Math.floor(u * 3)), f = u * 3 - row, x = row % 2 ? 1 - f : f;
      path.push(him ? { x: q.x + q.w / 2 + 6 + x * 24, y: q.y + q.h * (0.42 + u * 0.4) } : { x: q.x + q.w * (0.06 + x * 0.88), y: q.y + q.h * (0.2 + row * 0.3) + Math.sin(f * 6.28) * 5 });
    }
    let most = 0;
    for (let y = 0, n = 0; y < h; y++) for (let x = 0; x < w; x++, n++) {
      let m = 9;
      for (let i = 0; i <= N; i++) { const dx = x - path[i].x, dy = (y - path[i].y) * 1.2, v = i / N * 0.62 + Math.sqrt(dx * dx + dy * dy) / R * 0.5; if (v < m) m = v; }
      at[n] = m + (hash2(x >> 1, y >> 1) - 0.5) * 0.07 + Math.sin(x * 0.21 + y * 0.13) * 0.016;
      if (at[n] > most) most = at[n];
    }
    for (let n = 0; n < at.length; n++) at[n] /= most;
    return { path, at, pace: 0.62 / most };
  }
  const data = (fn) => { const c = G.Px.make(cur.W, cur.H, true), g = c.getContext('2d'); fn(g); return g.getImageData(0, 0, cur.W, cur.H); };
  const full = (pic) => data((g) => Art.photo(g, cur.W, cur.H, cur.slot, pic, cur.t, cur.low));
  function start(a, b, him) {
    const q = Art.hole(cur.W, cur.H, cur.pic.frame, cur.low);
    cur.ink = Object.assign({ t: 0, from: a, to: b, out: cur.g.createImageData(cur.W, cur.H), swish: 0 }, strokes(cur.W, cur.H, q, him));
    cur.st = 'ink';
    render();
  }
  function shoot() {
    fit();
    const { W: w, H: h, low, pic } = cur, to = full(pic), q = Art.hole(w, h, pic.frame, low), gift = (e) => { cur.gift = e; };
    const blank = data((c) => { c.fillStyle = '#fbf4e2'; c.fillRect(q.x, q.y, q.w, q.h); for (let i = 0; i < q.w * q.h / 120; i++) { c.fillStyle = i % 2 ? '#fffcf2' : '#efe4c8'; c.fillRect(q.x + hash2(i, 5) * q.w, q.y + hash2(i, 6) * q.h, 3, 1); } c.drawImage(Art.card(w, h, pic.frame, low), 0, 0); });
    G.bus.on('album:gift', gift);
    A.take(G.state, cur.slot, Object.assign({}, cur.o, { theme: pic.theme, pose: pic.pose, line: pic.line }));      // 先记下来：画到一半关了页面，这一张也在
    G.bus.off('album:gift', gift);
    cur.pic = G.state.album.pics[cur.slot]; cur.shot = true;
    start(blank, to);
  }
  function mend() {
    fit();
    A.mend(G.state, cur.slot);
    cur.fit = ''; fit();                                                   // 底下多了他那一行，画短一点
    cur.mended = true;
    start(full(Object.assign({}, cur.pic, { him: null })), full(cur.pic), true);
  }
  function wash(dt) {
    const { ink, g, W: w } = cur, a = ink.from.data, b = ink.to.data, o = ink.out.data, { at, path, pace } = ink;
    ink.t += dt;
    const p = Math.min(1, ink.t / WASH) * MOST;
    for (let n = 0, i = 0; n < at.length; n++, i += 4) {
      const u = clamp((p - at[n]) / 0.09, 0, 1), v = clamp((p - at[n] - 0.17) / 0.15, 0, 1);
      if (!u || (a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2])) {      // 框上没动的地方，墨不洇过去
        o[i] = a[i]; o[i + 1] = a[i + 1]; o[i + 2] = a[i + 2]; o[i + 3] = a[i + 3]; continue; }
      const L = (b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11) * 0.84 + 26, wet = 1 - 0.34 * Math.sin(u * Math.PI);      // 墨走到的那一道边，湿的，颜色深
      for (let c = 0; c < 3; c++) { const grey = L + (c - 1) * 5, x = grey + (b[i + c] - grey) * v; o[i + c] = (a[i + c] + (x - a[i + c]) * u) * wet; }
      o[i + 3] = Math.max(a[i + 3], b[i + 3]);
    }
    g.putImageData(ink.out, 0, 0);
    const go = clamp(p / pace, 0, 1) * (path.length - 1), n = Math.min(path.length - 2, Math.floor(go)), f = go - n, x = path[n].x + (path[n + 1].x - path[n].x) * f, y = path[n].y + (path[n + 1].y - path[n].y) * f, away = Math.max(0, p / pace - 1) * 160;
    if (away < w) g.drawImage(brush(), Math.round(x + away * 0.7), Math.round(y - 34 - away));
    if (go / (path.length - 1) * 3 > ink.swish && ink.swish < 3) { ink.swish++; play('stroke', 0.8); }
    if (p < MOST) return;
    cur.ink = null; cur.st = 'write'; cur.n = 0; cur.said = 0; cur.hit = 0;
    const q = words(), his = cur.mode === 'look';
    cur.reveal = U.typing(his ? cur.el.his : cur.el.say, his ? q.his : q.text);
    cur.text = his ? q.his : q.text;
    cur.el.cap.classList.add('inked');
    play('zither', 0.6);
  }
  /** 一支蘸饱了墨的笔，笔尖在左下角。 */
  const kept = G.Px.memo(), brush = () => kept('brush', () => {
    const b = G.Px.brush(30, 36);
    b.line(28, 0, 12, 22, '#6e4426').line(29, 1, 13, 23, '#c89058').line(27, 0, 11, 22, '#8f5a3a').r(9, 21, 6, 4, '#e8c060').r(9, 24, 6, 1, '#a8701f').r(6, 25, 7, 4, '#f4ead4').r(4, 28, 6, 3, '#4a4a5c').r(2, 31, 5, 2, '#2c2c3c').r(1, 33, 3, 2, '#1c1c28');
    return G.Px.out(b.c);
  });
  /** 一个字一个字题上，盖印。 */
  function write(dt) {
    cur.said += dt;
    const n = Math.min(cur.text.length, Math.floor(cur.said / WORD));
    if (n > cur.n) { cur.n = n; cur.reveal(n); }
    if (n < cur.text.length) return;
    if (!cur.hit) { cur.hit = cur.said; if (cur.mode === 'take') play('stamp'); }
    if (cur.said - cur.hit < PRESS) return;
    cur.st = 'done';
    const took = cur.mode === 'take', { gift } = cur;
    render();
    if (took) cur.el.cap.classList.add('stamp');
    play(gift ? 'reward' : took ? 'good' : 'chime', 0.8);
  }
})(globalThis.G = globalThis.G || {});
