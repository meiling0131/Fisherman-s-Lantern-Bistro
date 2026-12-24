// 云顶镇自己的两块面板：冰墙上顺着浅痕描鱼、山顶的望筒；还有小鹿、冰鱼那几下冒什么字、出什么声。
// 规则在 places/snow.js、places/snowdeer.js，画在 art/snowland.js。
(function (G) {
  'use strict';

  const P = G.Panels, F = G.Carve, A = G.SnowArt, R = G.Render;
  const now = () => performance.now() / 1000, play = (name, vol) => G.Audio.play(name, vol);
  const spot = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  let cv = null;

  // ---------- 描鱼 ----------
  // 手指顺着浅痕往前划，走多远亮多远；离远了、停下了都不要紧，接着划就是。嫌费事就点「慢慢描」，自己走完
  const REACH = 20, AHEAD = 26, WALK = 44;             // 手指离线多近算数、一下最多带出去多远（像素）；自己走多快（像素/秒）
  let run = null;                                      // 今天这一笔：{ i 第几笔, p 走到哪个点, to 手指带到哪儿, auto, at 上一帧是几秒, bits 冰屑 }；描完了是 { i, done 哪一秒描完的 }
  const all = () => F.STROKES.length, told = (s) => !!s.towns.snow.said.carve;      // told：松伯讲过了

  P.define('carve', {
    title: '冰上的鱼',
    sub: () => (F.whole(G.state) ? '六笔都齐了' : `描好 ${F.done(G.state)} 笔，一共 ${all()} 笔`),
    cls: 'snow-sheet',
    render: () => {
      const s = G.state, n = F.done(s), whole = F.whole(s), rest = F.today(s) || whole;
      const line = !rest ? '顺着浅痕，慢慢划过去' : whole && told(s) ? '一拃长。墙边那几道横，一年一道。' : `${F.STROKES[n - 1].say}${whole ? '' : '剩下的，明天再来。'}`;
      return `<canvas class="mural" width="${F.W}" height="${F.H}" role="img" aria-label="冰墙上刻着一条鱼"></canvas><div class="note">${G.UI.phrases(line)}</div>`
        + (rest ? whole && !told(s) ? '<div class="btns"><button class="act go" data-a="turn">回头看看</button></div>' : '' : '<div class="btns"><button class="act alt" data-a="auto">慢慢描</button></div>');
    },
    on: (a) => {
      if (a === 'auto' && run) run.auto = true;
      if (a === 'turn') P.close();
    },
    onOpen: (body) => {
      const s = G.state;
      run = F.whole(s) || F.today(s) ? null : { i: F.done(s), p: 0, to: 0, at: now(), bits: [] };
      let down = false;
      const pull = (e) => {
        if (!run || run.done) return;
        const [x, y] = spot(cv, e), pts = A.track(run.i);
        let least = REACH * REACH;
        for (let i = Math.floor(run.p); i < Math.min(pts.length, run.p + AHEAD); i++) { const d = (pts[i][0] - x) ** 2 + (pts[i][1] - y) ** 2; if (d < least) { least = d; run.to = Math.max(run.to, i); } }
      };
      body.addEventListener('pointerdown', (e) => { if (e.target !== cv) return; down = true; cv.setPointerCapture(e.pointerId); pull(e); });
      body.addEventListener('pointermove', (e) => { if (down) pull(e); });
      for (const evt of ['pointerup', 'pointercancel']) body.addEventListener(evt, () => { down = false; });
    },
    /** 描齐了，一关上面板，背后就有人进来了。 */
    onClose: () => { cv = run = null; if (F.whole(G.state)) setTimeout(() => F.finish(G.state), 80); },
    tick: () => {
      cv = P.cur.body.querySelector('.mural');
      const s = G.state, g = cv.getContext('2d'), t = now(), whole = F.whole(s);
      g.drawImage(A.ice(F.done(s)), 0, 0);
      if (whole) {                                     // 描齐了，一道光从头游到尾
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 26; i++) { const x = ((t * 34) % 210) - 30 + i; g.globalAlpha = 0.16 * Math.sin(i / 26 * Math.PI); g.fillStyle = '#ffe9a0'; g.fillRect(Math.round(x), 0, 1, F.H); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
      if (!run) return;
      if (run.done) {
        const age = t - run.done;
        if (age < 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - age) * 0.8; g.fillStyle = '#ffffff'; for (const [x, y] of A.track(run.i)) g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 4, 4); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        return;
      }
      const pts = A.track(run.i), dt = Math.min(0.05, t - run.at), was = Math.floor(run.p), end = pts.length - 1;
      run.at = t;
      if (run.auto) run.to = Math.min(end, run.to + WALK * dt);
      run.p += Math.min(run.to - run.p, 150 * dt);
      const k = Math.floor(run.p), [x, y] = pts[k];
      for (let i = was + 1; i <= k; i++) { if (i % 14 === 0) play('clink', 0.35); if (i % 2) run.bits.push({ x: pts[i][0], y: pts[i][1], vx: (i * 37 % 40) - 20, vy: -14 - (i * 53 % 20), t: 0 }); }
      A.cut(g, pts.slice(0, k + 1));
      run.bits = run.bits.filter((q) => (q.t += dt) < 0.7);
      g.fillStyle = '#f4fcff';
      for (const q of run.bits) g.fillRect(Math.round(q.x + q.vx * q.t), Math.round(q.y + q.vy * q.t + 90 * q.t * q.t), q.t < 0.35 ? 2 : 1, 1);
      const glow = 0.5 + 0.5 * Math.sin(t * 5);        // 往哪儿走：前头几点亮着，手底下一个圈
      g.fillStyle = 'rgba(220,244,252,.75)';
      for (let i = k + 6 - (k % 6); i <= end; i += 6) g.fillRect(Math.round(pts[i][0]), Math.round(pts[i][1]), 2, 2);
      for (let i = 0; i < 4; i++) { const q = pts[Math.min(end, k + Math.floor((t * 30) % 60) - i * 3)]; if (q && k + (t * 30) % 60 - i * 3 > k) { g.fillStyle = `rgba(255,236,150,${(1 - i / 4).toFixed(2)})`; g.fillRect(Math.round(q[0]), Math.round(q[1]), 2, 2); } }
      if (run.p === run.to) { g.strokeStyle = `rgba(255,224,130,${(0.4 + 0.5 * glow).toFixed(2)})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x + 1, y + 1, 6 + glow * 3, 0, 7); g.stroke(); }
      g.drawImage(G.Icons.get('pick'), Math.round(x) - 1, Math.round(y) - 13);
      if (run.p >= end - 1.5) {
        run.done = t;
        F.trace(s);
        play(F.whole(s) ? 'stars' : 'chime');
        G.UI.refresh();
        P.redraw();
      }
    },
  });

  // ---------- 望筒 ----------
  const WHEN = (c) => (c < 17.3 ? 'day' : c < 19.2 ? 'dusk' : 'night');
  let view = null;                                     // { x, y 筒口正中对着哪儿, pic, when, line 眼下写着哪句 }
  /** 望得见的几样：对着它就说一句。 */
  const seen = (s, when) => {
    const home = s.tale.home > 0, dark = when === 'night', q = [
      [A.YARD.door, 104, dark ? (home ? '门口的灯亮着。灯底下站着个人。' : '门口那盏灯，亮着。') : home ? '自家的屋顶，在冒烟。他又在烧水。' : '自家的屋顶！就一粒米那么大。'],
      [70, 108, s.cat.home ? '小屋。窗台上有一小团，是猫。' : dark ? '小屋黑着。人在山上呢。' : '小屋。被子还晾在外头，忘了收。'],
      [30, 66, dark ? '海是黑的，漂着几点渔火。' : '岚先生的那线云。云上有两片帆。'],
    ];
    if (s.buildings.pier >= 3) q.push([262, 62, dark ? '灯塔。转一圈，亮一下。' : '自己修的灯塔。从这儿看，像根火柴。']);
    return q;
  };
  P.define('scope', {
    title: '望筒',
    sub: '拖一拖，找找自家',
    cls: 'snow-sheet',
    render: () => `<canvas class="mural" width="${A.VIEW.w}" height="${A.VIEW.h}" role="img" aria-label="望筒里看见的海边"></canvas><div class="note" aria-live="polite">慢慢挪，就在海边上</div>`,
    onOpen: (body) => {
      const s = G.state, when = WHEN(s.clock);
      view = { x: 250, y: 56, when, pic: A.yard(s, when), line: '' };
      let from = null;
      body.addEventListener('pointerdown', (e) => { if (e.target === cv) { from = spot(cv, e); cv.setPointerCapture(e.pointerId); } });
      body.addEventListener('pointermove', (e) => {
        if (!from || !view) return;
        const [x, y] = spot(cv, e), { w, h } = A.YARD, m = A.VIEW.r - 12;
        view.x = G.clamp(view.x + from[0] - x, m, w - m); view.y = G.clamp(view.y + from[1] - y, m, h - m);
        from = [x, y];
      });
      for (const evt of ['pointerup', 'pointercancel']) body.addEventListener(evt, () => { from = null; });
    },
    onClose: () => { cv = view = null; },
    tick: () => {
      cv = P.cur.body.querySelector('.mural');
      const s = G.state, g = cv.getContext('2d'), t = now(), { w, h } = A.VIEW, { pic, when } = view, dark = when === 'night';
      const ox = Math.round(w / 2 - view.x + 1.4 * Math.sin(t * 0.9)), oy = Math.round(h / 2 - view.y + 1.2 * Math.sin(t * 1.3 + 1));      // 手有点抖
      g.fillStyle = '#1a1626'; g.fillRect(0, 0, w, h);
      g.save(); g.translate(ox, oy);
      g.drawImage(pic.c, 0, 0);
      g.fillStyle = dark ? 'rgba(190,214,255,.5)' : 'rgba(255,255,255,.8)';
      for (let i = 0; i < 22; i++) if (Math.sin(t * 1.4 + i * 2.1) > 0.2) g.fillRect(Math.round(G.hash2(i, 5) * 300), 57 + Math.floor(G.hash2(i, 9) * 22), 3, 1);
      const boat = (x, y) => { g.fillStyle = '#fff8e8'; g.fillRect(x, y - 8, 1, 7); g.fillRect(x + 1, y - 7, 3, 6); g.fillStyle = '#7a4c2c'; g.fillRect(x - 3, y - 1, 9, 2); };
      boat(Math.round(26 + 6 * Math.sin(t * 0.12)), 66); boat(Math.round(48 + 4 * Math.sin(t * 0.1 + 2)), 62);
      if (dark) {
        const { door, w: W, h: H } = A.YARD;
        if (s.tale.home > 0) G.Scenery.kit.person(g, G.Sprites.ZHOU, 'down', door + 14, 131);
        G.Scenery.kit.night(g, W, H, 0.42, pic.lamps.concat({ x: 27, y: 62, r: 9 }, { x: 49, y: 58, r: 8 }));
        if (s.buildings.pier >= 3) { const k = Math.max(0, Math.sin(t * 1.3)); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,236,170,${(0.3 * k).toFixed(2)})`; for (let i = 0; i < 40; i++) g.fillRect(274 - i * 2, 38 - (i >> 3), 2, 2 + (i >> 2)); g.globalCompositeOperation = 'source-over'; }
      } else if (s.tale.home > 0) for (let i = 0; i < 4; i++) { const k = (t * 0.22 + i / 4) % 1, n = 2 + Math.floor(k * 4); g.fillStyle = `rgba(250,246,240,${(0.7 * (1 - k)).toFixed(2)})`; g.fillRect(Math.round(A.YARD.door + 22 + 6 * k + 2 * Math.sin(t + k * 5)), Math.round(pic.top + 4 - 26 * k), n, n); }
      g.restore();
      g.drawImage(A.tube(), 0, 0);
      const hit = seen(s, when).filter(([x, y]) => Math.hypot(x - view.x, y - view.y) < 34).sort((a, b) => Math.hypot(a[0] - view.x, a[1] - view.y) - Math.hypot(b[0] - view.x, b[1] - view.y))[0], line = hit ? hit[2] : '';
      if (line && line !== view.line) { view.line = line; P.cur.body.querySelector('.note').innerHTML = G.UI.phrases(line); play('chime', 0.4); }
    },
  });

  // ---------- 小鹿：什么事冒什么 ----------
  const on = G.Town.hear, float = (e, text, more) => R.float(e.x, e.y - 30, text, Object.assign({ color: '#fff6c8', dur: 2.4 }, more)), puffs = (e, cols, n = 10) => R.burst(e.x, e.y - 6, n, cols, 44, 60, 0.6);
  const HEART = ['#ff8a9a', '#ffd0d6', '#ffffff'], SNOW = ['#ffffff', '#dfeaf6', '#b9cde6'];
  on('deer:lay', (e) => { play('place'); float(e, '走远些，躲到雪堆后头'); });
  on('deer:start', (e) => { play('hop', 0.6); puffs(e, SNOW); float(e, '！', { size: 14, dur: 0.8 }); });
  on('deer:ate', (e) => { play(e.n === G.Deer.NEED ? 'good' : 'chime', 0.8); puffs(e, HEART, 8 + e.n * 3); float(e, e.text); R.float(e.x, e.y - 44, `${e.n}/${G.Deer.NEED}`, { icon: 'deer', size: 12, color: '#ffd65a', dur: 2.2 }); });
  on('deer:point', (e) => { play('found', 0.7); puffs(e, SNOW, 14); float(e, '就在这儿！', { icon: 'matsutake', big: true, color: '#ffd65a' }); });
  on('deer:glad', (e) => { play('hop', 0.7); puffs(e, SNOW, 8); });
  on('deer:pet', (e) => { play('warm', 0.6); puffs(e, HEART, 6); float(e, e.text); if (e.item) G.Fx.bag(e.item, e.x, e.y); });
})(globalThis.G = globalThis.G || {});
