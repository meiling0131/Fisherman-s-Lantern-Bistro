// 猫一家看得见的部分：客栈里跑来跑去的猫、门口那篮小猫、头顶冒的心，还有四张面板：馋猫、起名、收养小猫、猫一家。
// 规则在 cats.js，样子在 art/wear.js。
(function (G) {
  'use strict';

  const U = (G.CatUI = {});
  const C = G.Cats, P = G.Panels, A = G.WearArt, TILE = G.TILE, LIFT = G.Inn.LIFT;
  const esc = G.UI.esc, words = G.UI.phrases;
  const ico = (name, cls) => G.Icons.img(name, cls);
  const PINK = '#ffd0d8', LOVE = ['#ff9ab0', '#ffc4d0', '#ffd65a'];
  const pct = (x) => Math.round(x * 100) + '%';

  // ---------- 地图上的猫 ----------

  /** 每只猫错开一点，不一起眨眼、一起换腿。 */
  const off = (id) => (id.charCodeAt(id.length - 1) * 0.37) % 3;
  /** 正在做这件事的猫是什么姿势：[姿势, 第几帧, 朝左]。t 是画面上走的秒数。 */
  function poseOf(c, t) {
    const a = c.actor, k = t + off(c.id);
    if (c.hop) return ['pounce', 1, c.left];
    if (a.moving) return ['walk', Math.floor(a.anim * 9) % 2, c.left];
    if (c.glad > 0) return ['happy', 0, false];
    if (c.there) {
      if (c.act === 'nap') return ['nap', Math.floor(k * 0.8) % 2, false];
      if (c.act === 'groom') return Math.floor(k * 0.4) % 3 ? ['groom', Math.floor(k * 3) % 2, false] : ['front', 0, false];
      if (c.act === 'tail') return [['walk', 0, false], ['back', 0, false], ['walk', 1, true], ['front', 0, false]][Math.floor(k * 7) % 4];
      if (c.act === 'yarn') return c.crouch ? ['pounce', Math.floor(k * 8) % 2, c.left] : ['walk', 0, c.left];
      if (c.act === 'counter') return ['loaf', Math.floor(k * 0.9) % 2, false];
      if (c.act === 'sill' || c.act === 'stairs' || c.act === 'beg') return [Math.floor(k * 0.5) % 4 ? 'back' : 'front', 0, false];
      if (c.act === 'oops') return c.spilt ? ['happy', 0, false] : ['front', 0, false];
    }
    return ['front', 0, false];
  }
  const z = (wg, x, y) => { wg.fillRect(x, y, 4, 1); wg.fillRect(x + 2, y + 1, 1, 1); wg.fillRect(x + 1, y + 2, 1, 1); wg.fillRect(x, y + 3, 4, 1); };

  function things(add, env) {
    const s = env.state, t = env.time, L = G.Lodge, all = C.all(s);
    if (G.Town.at || !all.length) return;
    if (L.out > 0) peeking(add, s, t, all);
    for (const c of C.list) {
      const a = c.actor, two = a.floor === 2, k = two ? L.two : 1, v = all.find((q) => q.id === c.id);
      if (c.away || !v || k <= 0) continue;
      const [pose, step, left] = poseOf(c, t), spr = G.CatArt(pose, step, left, v.coat, v.kid);
      const y = a.y - (two ? LIFT : 0) - c.up, foot = a.y + (c.act === 'hide' && c.up ? -3 : c.up ? 1 : 0), sort = two ? L.sort(foot) : foot;      // 躲着的画在桌子后头
      const x = Math.round(a.x - spr.width / 2), top = Math.round(y - spr.height + 2);
      if (!c.up) add(sort - (two ? 0.0004 : 0.2), A.shade(v.kid), Math.round(a.x) - 6, Math.round(y) - 1, k);
      add(sort, spr, x, top, k);
      if (c.ball) { const b = c.ball, ball = A.yarn(Math.floor(Math.abs(b.x) / 5) % 2), by = b.y - (two ? LIFT : 0); add(two ? L.sort(b.y + 0.5) : b.y + 0.5, ball, Math.round(b.x - ball.width / 2), Math.round(by - ball.height + 2), k); }
      if (c.act === 'door' && !c.there && C.door) { const q = G.CatArt('peek', 0, c.left, C.door.kits[0].coat, true); add(sort + 0.1, q, x + (c.left ? -8 : spr.width - 5), top + 4, k); }      // 叼着一只来的
      if (c.act === 'oops' && c.there && !c.hop && c.spilt !== s.day) add(sort + 0.1, A.bowl(), x + spr.width - 1, Math.round(y) - 6, k);
    }
    const d = C.door;
    if (d && d.there) { const b = A.litter(d.kits.map((q) => q.coat), Math.floor(t * 1.6) % 2); add(d.y + 0.5, b, Math.round(d.x + C.BASKET - b.width / 2), d.y - b.height + 3); }
  }
  const PEEK = 13;      // 秒：露一会儿脸，换一扇窗
  /** 站在外头看：二楼的窗台上，露出一只猫的脑袋（顶多两只，一只猫不会同时在两扇窗里）。待在窗子正中，两头挂的灯挡不着。 */
  function peeking(add, s, t, all) {
    const n = C.list.filter((c) => !c.away && c.actor.floor === 2).map((c) => all.find((v) => v.id === c.id)).filter(Boolean);
    const beat = Math.floor(t / PEEK), u = t - beat * PEEK, two = G.House.WINDOWS.two, from = Math.floor(G.hash2(beat, 11) * two.length);
    for (let i = 0; i < Math.min(2, n.length); i++) {
      if (G.hash2(beat, 7 + i) > (i ? 0.35 : 0.7)) continue;
      const v = n[(beat + i) % n.length], w = two[(from + i) % two.length], spr = G.CatArt('peek', 0, false, v.coat, v.kid);
      add(335.012, spr, w.x + Math.round((w.w - spr.width) / 2), w.y + w.h - spr.height + 1, G.Lodge.out * Math.min(1, u * 3, (PEEK - u) * 3));
    }
  }
  /** 睡着的头顶冒 z。 */
  function overlay(wg, cam, time) {
    if (G.Town.at) return;
    for (const c of C.list) {
      if (c.act !== 'nap' || !c.there || c.hop || c.away || c.glad > 0 || !G.Sim.seen(c.actor)) continue;
      const q = C.where(c.id), k = ((time + off(c.id)) * 0.5) % 1;
      wg.fillStyle = `rgba(255,248,232,${1 - k})`;
      z(wg, Math.round(q.x + 5 + k * 5) - cam.x, Math.round(q.y - 12 - k * 9) - cam.y);
    }
  }

  /** 店里出了事，看得见才冒字。 */
  const seen = (id) => { const c = C.list.find((q) => q.id === id); return !!c && !c.away && G.Sim.seen(c.actor); };
  function hearts(x, y, n) { G.Render.burst(x, y, n || 7, LOVE, 34, 40, 1); }

  // ---------- 样子 ----------

  const urls = {};
  /** 一只猫的小图。 */
  const pic = (coat, kid, pose) => { const k = [coat, kid ? 1 : 0, pose || 'front'].join(); return urls[k] || (urls[k] = G.CatArt(pose || 'front', 0, false, coat, kid).toDataURL()); };
  const img = (coat, kid, cls, pose) => `<img class="${cls}" src="${pic(coat, kid, pose)}" alt="" draggable="false">`;
  /** 一排心：n 颗亮着，一共 of 颗。 */
  const heartRow = (n, of) => `<span class="ct-hearts" role="img" aria-label="亲密度 ${n} / ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}">${ico('heart', 's')}</i>`).join('')}</span>`;
  const fishName = (sp) => G.ITEMS[sp].name;

  // ---------- 面板：馋猫来了 ----------

  const GREED = ['它盯上了出餐台上的菜，还装作在看天花板。', '又是它。上回那条鱼的味道，它记得清清楚楚。', '它端端正正坐着，就差围个饭兜了。'];
  P.define('cat', {
    title: '馋猫',
    dialog: true,
    render: () => {
      const s = G.state, need = G.Events.CAT_TAME, food = G.Events.catFood(s), n = Math.min(need, s.cat.fed), left = need - n;
      return `<div class="center ct-top">${heartRow(n, need)}${img('orange', false, 'cat-pic')}</div>
        <div class="ask center">${words(GREED[n] || GREED[0])}<br><b class="ct-left">${left > 1 ? `再喂 ${left} 次，它就跟你回家` : '再喂一次，它就跟你回家了'}</b></div>
        <div class="note center">${words('住下以后，每天早上叼两条鱼来；客人多等一成，房钱多 4%；往后还会带小猫回来。')}</div>
        <div class="btns"><button class="act alt" data-a="shoo">赶走</button>
        <button class="act go" data-a="feed" ${food ? '' : 'disabled'}>${food ? `喂一条${esc(fishName(food))}` : '没有鱼可喂'}</button></div>`;
    },
    on: (a) => {
      const s = G.state;
      P.close();
      if (a !== 'feed') G.Events.shoo();
      else if (G.Events.feed(s) && s.cat.home) P.open('catname', { id: 'cat', fresh: true });
      G.UI.refresh();
    },
  });

  // ---------- 起名：四个里挑一个，也能自己打字 ----------

  let naming = { text: '', turn: 0 };
  const chips = (s, coat) => C.names(s, coat, naming.turn);
  /** 起名的那一块：coat 是哪种毛色，button 是大按钮上写什么（name => 字）。 */
  function nameBox(s, coat, button) {
    const list = chips(s, coat);
    if (!naming.text) naming.text = list[0];
    return `<div class="ct-names">${list.map((n) => `<button class="${n === naming.text ? 'on' : ''}" data-a="name" data-name="${n}">${n}</button>`).join('')}<button class="more" data-a="more">换一批</button></div>
      <label class="ct-type"><span>自己起</span><input type="text" maxlength="12" value="${esc(list.includes(naming.text) ? '' : naming.text)}" placeholder="最多 ${C.NAME} 个字" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false"></label>
      <button class="act go wide" data-a="ok">${button(esc(naming.text))}</button>`;
  }
  /** 打字的时候只改按钮和选中的那一格，不重画，免得键盘收回去。 */
  function listen(body, s, coatOf, button, ok) {
    body.addEventListener('input', (e) => {
      if (e.target.tagName !== 'INPUT' || e.isComposing) return;
      naming.text = C.clean(e.target.value) || chips(s, coatOf())[0];
      for (const b of body.querySelectorAll('.ct-names [data-name]')) b.classList.toggle('on', b.dataset.name === naming.text);
      body.querySelector('[data-a="ok"]').innerHTML = button(esc(naming.text));
    });
    body.addEventListener('compositionend', (e) => e.target.dispatchEvent(new Event('input', { bubbles: true })));
    body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT') { e.preventDefault(); ok(); } });
    keyboard(body);
  }
  /** 键盘弹起来要占半个屏幕：一打字，面板就挪到露出来的那块最上头，高矮也照着它来，按钮滚到眼前。收了键盘不挪回去，免得按钮从手指底下溜走。 */
  function keyboard(body) {
    const sheet = body.closest('.sheet'), v = window.visualViewport;
    const fit = () => {
      if (!sheet.isConnected) { v.removeEventListener('resize', fit); v.removeEventListener('scroll', fit); return; }
      sheet.style.setProperty('--from', Math.round(v.offsetTop) + 'px');
      sheet.style.setProperty('--room', Math.round(v.height) + 'px');
      body.scrollTop = body.scrollHeight;
    };
    if (v) body.addEventListener('focusin', (e) => {
      if (e.target.tagName !== 'INPUT' || sheet.classList.contains('typing')) return;
      setTimeout(() => { sheet.classList.add('typing'); fit(); v.addEventListener('resize', fit); v.addEventListener('scroll', fit); }, 60);      // 等这一下点完再挪
    });
  }
  /** 点了名字、换一批；别的按钮返回 false。 */
  function named(a, d) {
    if (a === 'name') naming.text = d.name;
    else if (a === 'more') { naming.turn++; naming.text = ''; }
    else return false;
    P.redraw();
    return true;
  }

  const callIt = (n) => `就叫「${n}」`;
  P.define('catname', {
    title: (arg) => (arg.back ? '换个名字' : '给它起个名字'),
    dialog: true,
    cls: 'ct-name',
    render: (arg) => {
      const s = G.state, v = C.get(s, arg.id);
      return `<div class="ct-who">${img(v.coat, v.kid, 'ct-big', 'happy')}<p>${words(arg.back ? `${v.name}抬起头：又怎么了？` : arg.fresh ? '三条鱼，换来一只猫。它自己跨进门槛，再没提走的事。' : '它住下这么久，还一直叫「馋猫」。该有个正经名字了。')}</p></div>${nameBox(s, v.coat, callIt)}`;
    },
    onOpen: (body, arg) => {
      const s = G.state, v = C.get(s, arg.id);
      naming = { text: arg.back ? v.name : '', turn: 0 };
      asked.name = s;
      P.redraw();
      listen(body, s, () => v.coat, callIt, () => finish(arg));
    },
    on: (a, d, arg) => { if (!named(a, d) && a === 'ok') finish(arg); },
    onClose: (arg) => { const s = G.state; if (arg.id === 'cat' && !s.cat.name) s.cat.name = C.NAMELESS; G.UI.refresh(); },      // 没起就先叫馋猫，不再追着问；在猫一家里随时能改
  });
  function finish(arg) {
    C.rename(G.state, arg.id, naming.text);
    if (arg.back) return P.open('cats', { id: arg.id });
    P.close();
    if (arg.fresh) U.cheer(arg.id, `${C.get(G.state, arg.id).name}！`);
  }

  // ---------- 收养小猫 ----------

  const BRING = [
    (n) => `${n}叼来一篮小猫，还撑着一把不知道谁家的伞。`,
    (n) => `${n}又领回来三只。它不解释，只是看着你。`,
    (n) => `还有三只。${n}这回连看都不看你了，直接往屋里推。`,
  ];
  let choice = -1, brought = null;           // 看中了第几只；带回家以后，说说它
  const takeIt = (n) => `带${n}回家`;
  P.define('kitten', {
    title: () => (brought ? '回家喽' : '门口有动静'),
    dialog: true,
    cls: 'ct-kitten',
    render: () => {
      const s = G.state, mum = C.all(s)[0];
      if (brought) {
        const v = C.get(s, brought);
        return `<div class="ct-duo">${img(mum.coat, false, 'ct-big')}${img(v.coat, true, 'ct-big kid', 'happy')}</div>
          <div class="ask center"><b class="ct-left">${esc(v.name)}跟你回家了！</b><br>${words(`${C.COATS[v.coat].name}，${C.TEMPERS[v.temper].name}：${C.TEMPERS[v.temper].desc}。`)}</div>
          <div class="note center">${words('另外两只，隔壁和对门一家抱走一只，早就说好了。')}</div>
          <div class="ct-good">${good(s)}</div><button class="act go wide" data-a="in">进屋喽</button>`;
      }
      if (!C.door) return `<div class="empty">${words('门口空空的。下雨下雪的晚上，再来看看。')}</div>`;
      const cards = C.door.kits.map((k, i) => `<button class="ct-kit${choice === i ? ' on' : ''}" data-a="kit" data-i="${i}">${img(k.coat, true, 'ct-big kid', choice === i ? 'happy' : 'front')}
        <b>${C.COATS[k.coat].name}</b><em>${C.TEMPERS[k.temper].name}</em><span>${words(C.TEMPERS[k.temper].desc)}</span><small>爱吃${ico(k.fish, 's')}${esc(fishName(k.fish))}</small></button>`).join('');
      return `<div class="note center">${words(BRING[Math.min(2, s.cats.length)](mum.name))}<b> 挑一只，跟你回家。</b></div><div class="ct-kits">${cards}</div>${choice < 0 ? '' : nameBox(s, C.door.kits[choice].coat, takeIt)}`;
    },
    onOpen: (body) => {
      const s = G.state;
      choice = -1; brought = null; naming = { text: '', turn: 0 };
      if (C.door) C.door.asked = true;
      P.redraw();
      listen(body, s, () => C.door.kits[choice].coat, takeIt, adopt);
    },
    on: (a, d) => {
      if (named(a, d)) return;
      if (a === 'kit') { if (choice !== +d.i) { choice = +d.i; naming = { text: '', turn: 0 }; P.redraw(); const b = document.querySelector('.ct-kitten .body'); b.scrollTop = b.scrollHeight; } }
      else if (a === 'ok') adopt();
      else if (a === 'in') P.close();
    },
    onClose: () => { if (brought) U.cheer(brought); brought = null; G.UI.refresh(); },
  });
  function adopt() {
    const id = C.adopt(G.state, choice, naming.text);
    if (!id) return P.close();
    brought = id;
    P.redraw();
  }
  /** 关了面板，猫头顶冒一串心。 */
  U.cheer = (id, text) => {
    const q = C.where(id);
    if (!q || !seen(id)) return;
    if (text) G.Render.float(q.x, q.y - 26, text, { color: '#ffe27a', big: true, dur: 2 });
    hearts(q.x, q.y - 10, 14);
  };

  // ---------- 面板：猫一家 ----------

  /** 好处写明白。 */
  const good = (s) => {
    return `<span>${ico('coin', 's')}房钱 <b>+${pct(C.rent(s) - 1)}</b></span><span>${ico('clock', 's')}客人多等 <b>+${pct(C.patience(s) - 1)}</b></span><span>${ico('crucian', 's')}每天早上 <b>${2 + C.grown(s)} 条鱼</b></span>`;
  };
  const DOES = [['pet', '摸摸', '摸过了'], ['fed', '喂', '喂过了'], ['play', '逗逗', '逗过了']];
  function row(s, v, focus) {
    const food = C.food(s, v.id), rest = C.toHeart(v.love), grow = v.kid ? C.GROWN - v.love : 0;
    const buttons = DOES.map(([what, label, over]) => {
      const did = C.did(s, v.id, what), text = did ? over : what === 'fed' ? (food ? `喂${esc(fishName(food))}` : '没有鱼') : label;
      return `<button class="act" data-a="${what}" data-id="${v.id}" ${did || (what === 'fed' && !food) ? 'disabled' : ''}>${what === 'fed' && food && !did ? ico(food, 's') : ''}${text}</button>`;
    }).join('');
    return `<div class="person ct-cat${focus ? ' focus' : ''}" data-row="${v.id}"><div class="who">${img(v.coat, v.kid, 'ct-face')}
      <div><div class="name"><button class="ct-rename" data-a="rename" data-id="${v.id}">${esc(v.name)}<u>改名</u></button>${heartRow(C.hearts(v.love), C.HEARTS)}</div>
      <div class="desc"><b>${v.kid ? '小' : ''}${C.COATS[v.coat].name} · ${C.TEMPERS[v.temper].name}</b>${words(C.TEMPERS[v.temper].desc)}</div>
      <div class="desc ct-now">${words(C.doing(s, v.id))}</div></div></div>
      <div class="ct-do">${buttons}</div>
      <div class="ct-foot"><span>最爱吃${ico(v.fish, 's')}${esc(fishName(v.fish))}</span><span>${grow > 0 ? `再亲近 ${grow} 点就长大，早上多叼一条鱼` : rest ? `再亲近 ${rest} 点，多一颗心` : '亲得不能再亲了'}</span></div></div>`;
  }
  /** 下一只小猫还差多少。 */
  function nextKit(s) {
    const need = C.next(s), mum = C.all(s)[0];
    if (C.door && C.door.there) return '<button class="act go wide" data-a="door">门口有三只小猫等着，去看看</button>';
    if (!need) return `<div class="note center">${words('三只小猫都到齐了，家里再也没有一把椅子是空的。')}</div>`;
    const ok = mum.love >= need, which = ['', '第二只', '第三只'][s.cats.length];
    return `<div class="ct-next">${img('white', true, 'ct-face dark', 'peek')}<div><b>${words(ok ? `${mum.name}最近老往外跑，像是有什么事瞒着你` : `${mum.name}的亲密度到 ${need}，会带${which || ''}小猫回来`)}</b>
      ${ok ? `<span>${words('下雨下雪的晚上，七点以后，留意一下小馆门口')}</span>` : `<div class="bar"><i style="width:${Math.round(100 * mum.love / need)}%"></i></div><span>现在 ${mum.love} / ${need}</span>`}</div></div>`;
  }
  P.define('cats', {
    title: '猫一家',
    sub: () => (G.state.cat.home ? `家里 ${C.count(G.state)} 只` : ''),
    cls: 'ct-sheet',
    render: (arg) => {
      const s = G.state, all = C.all(s), left = C.left(s);
      if (!all.length) return `<div class="center ct-top">${heartRow(s.cat.fed, G.Events.CAT_TAME)}${img('orange', false, 'cat-pic')}</div><div class="ask center">${words(`有只馋猫常来偷吃。喂够 ${G.Events.CAT_TAME} 次，它就跟你回家。`)}</div>`;
      return `<canvas class="ct-stage" height="${A.PARLOR}"></canvas><div class="ct-good">${good(s)}</div>
        <button class="act wide" data-a="round" ${left ? '' : 'disabled'}>${left ? '挨个摸摸、喂喂、逗逗' : '今天都陪过了，明天再来'}</button>
        <div class="ct-list">${all.map((v) => row(s, v, arg && arg.id === v.id && all.length > 1)).join('')}</div>${nextKit(s)}`;
    },
    onOpen: (body, arg) => {
      show = null;
      const r = arg && arg.id && body.querySelector(`[data-row="${arg.id}"]`);
      if (r && C.count(G.state) > 2) r.scrollIntoView({ block: 'nearest' });
    },
    on: (a, d) => {
      const s = G.state;
      if (a === 'door') return P.open('kitten');
      if (a === 'rename') return P.open('catname', { id: d.id, back: true });
      if (a === 'pet') { C.pet(s, d.id); react(d.id); }
      if (a === 'fed') { const sp = C.food(s, d.id); if (C.feed(s, d.id) === 'ok') react(d.id, sp); }
      if (a === 'play') { C.play(s, d.id); react(d.id, '', true); }
      if (a === 'round') {
        const r = C.round(s);
        for (const v of C.all(s)) react(v.id, r.fish ? v.fish : '');
        if (r.love) G.UI.toast(C.left(s) ? `亲密度 +${r.love}。鱼不够，还有猫没喂上` : `全家都陪了一遍，亲密度 +${r.love}`, 'good');
      }
      P.redraw();
    },
    onClose: () => { show = null; G.UI.refresh(); },
  });

  // ---------- 猫一家面板上头那间屋：它们在里头走来走去（只是画着玩，不算数） ----------

  let show = null;                          // { w, list: [{ id, x, y, to, act, t, left, glad, sp, toy }], hearts }
  const near = (a, b) => a + Math.random() * (b - a);
  function react(id, sp, toy) { const m = show && show.list.find((q) => q.id === id); if (m) Object.assign(m, { glad: 1.8, sp: sp || '', act: 'front', t: 1.8, to: m.x, toy: toy ? 4 : m.toy }); }
  function stroll(m, dt) {
    m.glad = Math.max(0, m.glad - dt); m.toy = Math.max(0, m.toy - dt);
    if (m.act === 'walk') {
      const d = m.to - m.x, n = (m.toy ? 46 : 20) * dt;
      m.left = d < 0;
      m.x = Math.abs(d) <= n ? m.to : m.x + Math.sign(d) * n;
      if (m.x !== m.to) return;
      m.act = m.toy ? 'pounce' : ['front', 'groom', 'front', 'tail', 'nap'][Math.floor(Math.random() * 5)];
      m.t = m.toy ? 0.7 : m.act === 'nap' ? near(5, 9) : near(1.5, 3.5);
      return;
    }
    m.t -= dt;
    if (m.t > 0) return;
    m.act = 'walk'; m.to = m.toy ? G.clamp(m.x + (Math.random() < 0.5 ? -34 : 34), 30, show.w - 14) : near(30, show.w - 14);
  }
  function stage(dt) {
    const c = document.querySelector('.ct-stage'), s = G.state;
    if (!c) return;
    const w = Math.max(90, Math.floor(c.clientWidth / (c.clientWidth > 560 ? 3 : 2))), all = C.all(s), time = performance.now() / 1000;
    if (c.width !== w) c.width = w;
    if (!show || show.w !== w || show.list.length !== all.length) show = { w, list: all.map((v, i) => ({ id: v.id, x: 34 + (w - 50) * (i + 0.5) / all.length, y: 44 + (i * 5) % 13, to: 0, act: 'front', t: near(0.5, 2), left: false, glad: 0, sp: '', toy: 0 })) };
    const g = c.getContext('2d');
    g.drawImage(A.parlor(w, s.clock >= 18 || s.clock < 6), 0, 0);
    for (const m of show.list) stroll(m, dt);
    for (const m of show.list.slice().sort((a, b) => a.y - b.y)) {
      const v = all.find((q) => q.id === m.id), k = time + off(m.id);
      const [pose, step, left] = m.glad > 0 ? ['happy', 0, false] : m.act === 'walk' ? ['walk', Math.floor(k * 8) % 2, m.left] : m.act === 'pounce' ? ['pounce', Math.floor(k * 8) % 2, m.left]
        : m.act === 'nap' ? ['nap', Math.floor(k * 0.8) % 2, false] : m.act === 'groom' ? ['groom', Math.floor(k * 3) % 2, false]
        : m.act === 'tail' ? [['walk', 0, false], ['back', 0, false], ['walk', 1, true], ['front', 0, false]][Math.floor(k * 7) % 4] : ['front', 0, false];
      const spr = G.CatArt(pose, step, left, v.coat, v.kid), jump = m.glad > 1.3 ? Math.round(Math.sin((1.8 - m.glad) * Math.PI / 0.5) * 5) : 0, x = Math.round(m.x - spr.width / 2), y = Math.round(m.y - spr.height + 2);
      g.drawImage(A.shade(v.kid), Math.round(m.x) - 6, m.y - 1);
      g.drawImage(spr, x, y - jump);
      if (m.toy) { const ball = A.yarn(Math.floor(m.x / 5) % 2); g.drawImage(ball, Math.round(m.x + (m.left ? -16 : 7)), m.y - 6); }
      if (m.sp) g.drawImage(G.Icons.get(m.sp), x + (spr.width >> 1) - 8, y - 14 + Math.round((1.8 - m.glad) * 6));
      if (m.glad > 0) for (let i = 0; i < 3; i++) { const q = (1.8 - m.glad) * 0.9 - i * 0.18; if (q > 0 && q < 1) { g.globalAlpha = 1 - q; heart(g, Math.round(m.x - 9 + i * 8), Math.round(y - 4 - q * 12)); g.globalAlpha = 1; } } else m.sp = '';
      if (pose === 'nap') { const q = (k * 0.5) % 1; g.fillStyle = `rgba(90,60,80,${1 - q})`; z(g, Math.round(m.x + 4 + q * 5), Math.round(y - 2 - q * 7)); }
    }
  }
  const heart = (g, x, y) => { g.fillStyle = '#e8506a'; g.fillRect(x, y, 2, 1); g.fillRect(x + 3, y, 2, 1); g.fillRect(x, y + 1, 5, 1); g.fillRect(x + 1, y + 2, 3, 1); g.fillRect(x + 2, y + 3, 1, 1); };

  // ---------- 自己弹出来的 ----------

  const asked = { name: null };             // 这一局问过名字没有
  const waiting = () => !!C.door && C.door.there;
  /** 手上没事的时候该弹哪张：门口有小猫；老存档里那只还没名字。一样只弹一回，按钮还留着。 */
  U.due = (s) => (waiting() && !C.door.asked) || (s.cat.home && !s.cat.name && asked.name !== s);
  U.play = () => { if (waiting() && !C.door.asked) P.open('kitten'); else P.open('catname', { id: 'cat' }); };

  U.init = () => {
    const R = G.Render, on = G.Town.hear, name = (id) => (C.get(G.state, id) || { name: C.NAMELESS }).name;
    R.things.push(things);
    R.overlays.push(overlay);
    on('cat:pet', (e) => {
      if (P.isOpen() || e.x == null || (e.id && !e.nest && !seen(e.id))) return;
      R.float(e.x, e.y - 20, e.first === false ? '呼噜呼噜…' : '呼噜呼噜… 亲密度 +1', { icon: 'heart', color: PINK, dur: 1.6 });
      hearts(e.x, e.y - 8);
    });
    on('cat:eat', (e) => { if (e.fave) G.UI.toast(`${e.name}最爱吃${fishName(e.sp)}！亲密度 +2`, 'good'); });
    on('cat:heart', (e) => {
      G.UI.toast(`${e.name}跟你更亲了，${e.hearts} 颗心`, 'good');
      if (e.next) G.UI.toast(`${e.name}最近老往外跑……下雨下雪的晚上，留意一下小馆门口`);
    });
    on('cat:grown', (e) => G.UI.toast(`${e.name}长大了！以后每天早上也叼一条鱼来`, 'good'));
    on('cat:lot', (e) => { if (e.x != null) R.float(e.x, e.y - 20, '叼回一支签！', { icon: 'cat', color: '#ffe27a', big: true, dur: 2.2 }); });
    on('cat:kitten', (e) => {
      R.float(e.x + C.BASKET / 2, e.y - 40, '喵——', { color: '#ffe0b0', big: true, dur: 2.4 });
      G.UI.toast(`小馆门口有动静，是${name('cat')}`);
    });
    on('cat:adopt', (e) => R.burst(e.x + C.BASKET, e.y - 12, 16, LOVE, 46, 60, 1));
    on('cat:oops', (e) => {
      const s = G.state;
      R.float(e.x, e.y - 18, '哐当！', { color: '#ffb48a', big: true, dur: 1.6 });
      R.burst(e.x + 10, e.y + 8, 12, ['#ffffff', '#6f9fc4', '#fff8e8'], 46, 160, 0.7);
      G.customers.filter((c) => c.table >= 0 && (c.state === 'eat' || c.state === 'wait')).forEach((c, i) => setTimeout(() => {
        if (G.state === s && !G.Home.inside && G.Sim.seen(c.actor)) R.float(c.actor.x, c.actor.y - 40, i % 2 ? '哈哈哈！' : '哎哟，好猫！', { icon: 'coin', color: '#ffe9a8', dur: 1.8 });
      }, 260 + i * 160));
      G.UI.toast(`${e.name}碰翻一只空碗，满堂大笑，小费多了 ${e.coins} 金币`, 'good');
    });
    G.UI.asks.soon.push((s) => (waiting() ? { act: 'cat-door', label: `${name('cat')}带着小猫在门口`, go: () => P.open('kitten') } : null));
    G.UI.asks.later.push((s) => (s.cat.home && !s.cat.name ? { act: 'cat-name', label: '给馋猫起个名字', go: () => P.open('catname', { id: 'cat' }) } : null));
    G.UI.asks.last.push((s) => (s.cat.home && s.clock > 9 && !C.all(s).some((v) => C.did(s, v.id, 'pet')) ? { act: 'cats', label: '陪陪猫一家', go: () => P.open('cats') } : null));
  };
  U.update = (dt) => { if (P.current() === 'cats') stage(dt); };
})(globalThis.G = globalThis.G || {});
