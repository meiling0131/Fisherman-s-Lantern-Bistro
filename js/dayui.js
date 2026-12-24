// 屏幕上「今天」那一条、点开看的说明、街坊的委托两张挑一张，还有捡到东西时飘的字、响的声。规则在 days.js，画在 art/days.js。
(function (G) {
  'use strict';

  const V = (G.DayUI = {});
  const U = G.UI, esc = U.esc;
  const PAN = { go: 0.45, stay: 1.1, all: 1.6 };       // 「带我去」：镜头过去、停一停、回来（秒）
  const NEARBY = 7;                                    // 这么几格以内一眼就看得见，镜头不用挪
  const play = (name, vol, arg) => { if (G.Audio) G.Audio.play(name, vol, arg); };
  let hud = null, pan = null, tick = 0;

  // ---------- 横幅 ----------

  const offers = (s) => (!G.Town.at && !s.daily.event.id ? s.daily.event.offer.map((id) => G.DayLore.JOBS.find((e) => e.id === id)).filter(Boolean) : []);
  const card = (s) => (G.Town.at ? null : G.Days.card(s));
  const icon = (id) => (G.Icons.has(id) ? id : 'scroll');
  /** 几比几、还剩多久；和人比的写两边各多少；一步只做一样的，写做完了几步。 */
  function tally(c) {
    if (c.st === 'soon') return c.left;
    if (c.st === 'wait') return '';
    if (c.st === 'tell') return '做完了';
    const n = c.rival ? `你 ${c.n} · ${c.rival} ${c.foe}` : c.goal > 1 ? `${c.n}/${c.goal}` : c.of > 1 ? `${c.step - 1}/${c.of}` : '';
    return [n, c.secs ? `${c.secs} 秒` : c.rival && !c.hot ? '' : '剩 ' + c.left].filter(Boolean).join(' · ');
  }
  U.strips.day = {
    data(s) {
      const c = card(s);
      if (c) return { icon: icon(c.st === 'wait' ? 'day_talk' : c.icon), text: c.text, n: tally(c), frac: c.frac };
      return offers(s).length ? { icon: 'day_talk', text: '街坊有事相托', n: '两张挑一张', frac: 0 } : null;
    },
    tap: () => G.Panels.open('day'),
  };

  // ---------- 点开看的说明 ----------

  const face = (who) => `<img class="bust" src="${G.DaysArt.bust(who)}" alt="" draggable="false">`;
  const gifts = (s, e) => { const l = G.Days.gifts(s, e, false); return l.length ? `<div class="day-gifts">${l.map((g) => `<span>${G.Icons.img(icon(g.icon))}${esc(g.name)}${g.n > 1 ? ` ×${g.n}` : ''}</span>`).join('')}</div>` : ''; };
  const bar = (name, n, goal, cls) => `<div class="day-bar ${cls || ''}"><span>${esc(name)}</span><div class="bar"><i style="width:${Math.round(100 * G.clamp(n / Math.max(1, goal), 0, 1))}%"></i></div><b>${n}</b></div>`;
  function sheet(s, c) {
    const e = G.Days.today(s), at = c.st === 'soon' ? null : G.Days.guide(s), top = Math.max(c.goal, c.n, c.foe);
    const say = c.st === 'soon' ? `${c.left}来，到时候会来叫你。` : c.st === 'wait' ? '有话跟你说，过去听听。' : c.st === 'tell' ? (e.table ? '桌子拼好了，人也到齐了，就等你入席。' : '都做完了，等手上没事，人就过来说一声。') : c.tip;
    return `<div class="day-top">${face(e.who)}<div><b>${esc(c.who)}</b><p>${U.phrases(say)}</p></div></div>
      ${c.st !== 'on' || (!c.rival && c.goal < 2) ? '' : c.rival ? bar('你', c.n, top) + bar(c.rival, c.foe, top, 'foe') : bar(`${c.n}/${c.goal}`, c.n, c.goal, 'solo')}
      ${c.st === 'on' ? `<div class="note${c.hot ? ' warn' : ''}">${c.of > 1 ? `第 ${c.step} 步，共 ${c.of} 步。` : ''}还剩 ${c.left}，没做完也不要紧。</div>` : ''}
      <div class="sec">做成了有</div>${gifts(s, e)}
      <div class="btns">${at && !at.hush ? `<button class="act go" data-a="go">${c.st === 'wait' ? '过去找' + esc(c.who) : at.btn || '带我去'}</button>` : '<button class="act alt" data-a="shut">知道了</button>'}</div>`;
  }
  const job = (s, e) => `<div class="day-job"><div class="day-top">${face(e.who)}<div><b>${esc(e.title)}</b><p>${U.phrases((e.task && e.task.tip) || G.Days.brief(s, e))}</p></div></div>${gifts(s, e)}<button class="act go" data-a="take" data-id="${esc(e.id)}">接这件</button></div>`;

  G.Panels.define('day', {
    title: () => { const c = card(G.state); return c ? c.title : '街坊有事相托'; },
    sub: () => (card(G.state) ? '今天的新鲜事' : '两张里挑一张，不挑也行'),
    dialog: true, cls: 'day-card',
    render() { const s = G.state, c = card(s), o = offers(s); return c ? sheet(s, c) : o.length ? `<div class="day-jobs">${o.map((e) => job(s, e)).join('')}</div>` : '<div class="note">今天没别的事了。</div>'; },
    on(a, d) {
      const s = G.state;
      if (a === 'take') { if (G.Days.take(s, d.id)) { play('stamp'); G.Panels.close(); U.refresh(); } return; }
      G.Panels.close();
      if (a === 'go') lead(G.Days.guide(s));
    },
  });

  /** 带我去：人走过去，镜头先过去看一眼。 */
  function lead(at) {
    if (!at || at.hush) return;
    G.Sim.navigate(at);
    const p = G.player, dx = at.x - p.x, dy = at.y - p.y;
    if (Math.hypot(dx, dy) > NEARBY * G.TILE) pan = { dx, dy, t: 0, k: 0 };
  }
  const ease = (t) => (t < PAN.go ? 1 - Math.pow(1 - t / PAN.go, 3) : 1);
  function glide(dt) {
    if (!pan || G.Sim.paused) return;
    if (G.player.steer) { pan = null; G.Render.letGo(); return; }          // 自己推摇杆了，镜头马上还给她
    pan.t += dt;
    const k = ease(pan.t), z = G.Render.view().scale;
    if (pan.t < PAN.stay) { G.Render.look(-pan.dx * (k - pan.k) * z, -pan.dy * (k - pan.k) * z); pan.k = k; return; }
    G.Render.letGo(); G.Render.back(); pan = null;
  }

  // ---------- 飘的字、响的声 ----------

  const float = (x, y, text, o) => G.Render.float(x, y, text, Object.assign({ color: '#fff6c8' }, o));
  /** 这一步怎么做：目标横幅上写着，这儿只说窍门。 */
  function cue() {
    const c = card(G.state);
    if (!c || c.st !== 'on' || !c.tip) return;
    const i = c.tip.indexOf('。') + 1;
    U.toast((i < c.tip.length ? c.tip.slice(i) : c.tip).replace(/。$/, ''), 'good');
  }
  /** 当面给的，对话框末尾一样样摆出来看过了；没碰上面、睡下才结清的，第二天早上说一声。 */
  let note = '';
  const bye = (how) => (e) => {
    if (G.Sim.dayOver && e.gifts.length) note = `昨天「${e.title}」${how}：${e.gifts.map((g) => g.name + (g.n > 1 ? ` ×${g.n}` : '')).join('、')}`;
    U.refresh();
  };
  const EVENTS = {
    'talk:line': (e) => play('say', 1, e.small ? 620 : e.who ? 392 : 494),
    'talk:pick': () => play('order'),
    'talk:gift': () => play('reward'),
    'day:now': cue,
    'day:bring': (e) => { play('pop'); U.toast(`${e.who}捎来了${e.items.map((q) => `${G.ITEMS[q.id].name} ×${q.n}`).join('、')}`, 'good'); },
    'day:take': () => U.toast('接下了，一会儿就来找你', 'good'),
    'day:got': (e) => {
      const got = e.goal > 1 ? `${e.n}/${e.goal}` : e.goal ? '好了' : `${e.n}`;
      if (e.kind !== 'gather') { if (e.kind !== 'carry' && e.how !== 'serve') float(G.player.x, G.player.y - 26, got, { big: true }); return U.refresh(); }
      play('combo', 0.8, Math.min(12, e.n + 1));
      if (e.how === 'catch') { play('catch', 0.7); float(e.x, e.y - 24, '接住了 +2', { big: true, color: '#ffe27a', icon: 'day_' + e.prop }); G.Render.burst(e.x, e.y - 16, 10, ['#ffe27a', '#fff8e8', '#ffab62'], 60, 90, 0.5); }
      else { float(e.x, e.y - 18, e.how !== 'found' ? got : e.goal > 1 ? '找到了 ' + got : '找到了！', { big: true }); G.Render.burst(e.x, e.y - 6, 6, ['#fff8e8', '#ffe9a0'], 40, 80, 0.4); }
      if (e.how === 'found') play('found', 0.7);
      U.refresh();
    },
    'day:land': (e) => { play('thud', 0.35); G.Render.burst(e.x, e.y, 4, ['#d0a56b', '#b98952'], 26, 60, 0.3); },
    'day:shake': (e) => { play('paper', 0.8); G.Render.burst(e.x, e.y - 24, 12, ['#d8622e', '#e8a03a', '#6fae5a'], 46, 70, 0.8); },
    'day:gust': () => play('whistle', 0.35),
    'day:hint': (e) => {
      play(/叮|铃|当/.test(e.text) ? 'bell' : 'hello', 0.25 + 0.75 * e.near);
      float(e.x + (Math.random() - 0.5) * 10, e.y - 14 - Math.random() * 6, e.text, { size: 7 + Math.round(4 * e.near), dur: 0.9, color: e.near > 0.66 ? '#ffe27a' : '#fff8e8' });
    },
    'day:tip': (e) => { play('hello'); U.toast(`${e.who}：${e.text.split('。')[0]}`, 'good'); },
    'day:call': (e) => { play('hello'); float(e.x, e.y - 30, e.say, { dur: 1.5 }); U.toast(e.dish ? '先去出餐台装上，这就送过来' : '出餐台上还没有菜，先去灶上做'); },
    'day:load': (e) => { play('clink'); U.toast(`装了 ${e.n} 份，趁热送过去`, 'good'); },
    'day:hand': (e) => { play('coin'); float(e.x, e.y - 30, e.say, { dur: 1.5 }); float(e.x, e.y - 18, `+${e.pay}`, { icon: 'coin', color: e.hot ? '#ffe27a' : '#fff8e8', big: e.hot }); },
    'day:cold': () => U.toast('食盒凉了，照样收，只是少了赏钱'),
    'day:foe': (e) => { if (e.foe > e.n && e.foe - 1 <= e.n) U.toast(`${e.who}赶到前头了，${e.foe} 比 ${e.n}`, 'warn'); },
    'day:step': (e) => { play('chime'); if (e.grade === 2) U.toast('做得漂亮，金币多给两成半', 'good'); U.refresh(); },
    'day:retry': () => U.toast('没关系，歇口气再来一局'),
    'day:go': () => U.refresh(), 'day:done': bye('的谢礼'), 'day:late': bye('没赶上，给你留了'),
    'day:start': () => { U.toast(note, 'good'); note = ''; },
  };

  /** 横幅快来不及了变红；左右上角的提示由 sync 照着 data 画。 */
  V.update = (dt) => {
    glide(dt);
    if ((tick -= dt) > 0) return;
    tick = 0.25;
    const el = hud.querySelector('.ev.day'), c = G.state && card(G.state);
    if (el) el.classList.toggle('hot', !!c && c.hot && c.st === 'on');
  };
  V.init = (h) => {
    hud = h;
    G.DaysArt.init();
    G.Days.play = (game, opts, done) => G.DayPlay.open(game, opts, done);
    for (const k of Object.keys(EVENTS)) G.bus.on(k, EVENTS[k]);
    // 有人等着、赶时间的：底下的大按钮写着下一步，点一下就去办
    U.asks.soon.push((s) => { const at = !G.Town.at && G.Days.guide(s); return at && at.say ? { act: 'day', label: `${at.say} · ${at.btn}`, go: () => lead(G.Days.guide(G.state)) } : null; });
  };
})(globalThis.G = globalThis.G || {});
