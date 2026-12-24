// 枫桥自己的一块面板：夜里站在桥心数渔火。还有鸭子、青蛙、桥洞、落叶、寺钟那几下冒什么字、出什么声。
// 规则在 places/maple.js、places/mapleduck.js，那条夜河画在 art/maplelore.js。
(function (G) {
  'use strict';

  const P = G.Panels, L = G.Lamps, M = G.MapleArt, R = G.Render, { clamp } = G, { ease } = G.Scenery.kit, V = M.VIEW;
  const now = () => performance.now() / 1000, play = (name, vol, n) => G.Audio.play(name, vol, n);

  // ---------- 数渔火 ----------
  // 七盏一盏一盏亮起来。点哪儿就数离得最近的那一盏，不赶时间，也数不错；倒影一道一道拖到桥底下。
  // 数齐了静一会儿，寺里远远一声钟，第八盏在自己船头亮起来。不想动手就点「静静看着」。
  const EACH = 1.5, HUSH = 2.4;                        // 自己数，隔几秒一盏；数齐了静几秒
  const SAY = ['船头有人在补网。', '锅开了，飘过来一点米香。', '小娃娃还不肯睡，在数脚趾头。', '有人吹笛子，吹错一个音，又从头来。', '灯底下蹲着一只鱼鹰，睡着了。', '两条船挨着，在说悄悄话。', '有人把脚伸进水里，一晃一晃。', '那只灯笼，补过两回。', '船篷上晾着一件小褂子。', '有人在念信，念得很慢。', '猫坐在船头，比船家还像船家。', '灯花爆了一下，有人笑了。', '一个人一条船，摆了两副碗筷。', '「你吃。」「你吃。」一条鱼让了半天。', '老两口在下棋，都在悔棋。', '刚刷过桐油，风里有一点香。', '有人冲桥上招手。不认识，也招。'];
  const LAST = ['最远的一盏，像颗掉下来的星。', '那么远，看不清，可是亮着。', '在天边上。也在等谁吧。'];
  const NTH = '一两三四五六七';
  let run = null;                                      // 这一回：{ open 几秒打开的, got 数过的第几盏（按先后）, at 各是几秒数的, auto 自己数的话下一盏几秒数, end 第八盏几秒亮的 }
  const begin = (s) => run || (run = L.today(s) ? { open: -99, got: [0, 1, 2, 3, 4, 5, 6], at: Array(L.N).fill(-99), auto: 0, end: -99 } : { open: now(), got: [], at: [], auto: 0, end: 0 });
  const lit = (i, t) => clamp((t - run.open - 0.5 - i * 0.35) / 0.5, 0, 1);
  function line(s) {
    const n = run.got.length, i = run.got[n - 1];
    if (run.end) return `${G.Town.mate ? '第八盏，是咱家的船。那年他数漏的，就是它。' : L.times(s) > 1 ? '第八盏。低头看，还是自己的船。' : '第八盏在桥底下，是自己的船。'}明天，会有人顺着灯找来。`;
    return !n ? '点一盏，数一盏。不着急。' : `${NTH[n - 1]}盏。${i === L.N - 1 ? LAST[s.day % LAST.length] : SAY[(s.day * 5 + n) % SAY.length]}`;
  }
  /** 数上第 i 盏。 */
  function count(i) {
    run.got.push(i); run.at.push(now());
    play('mpcount', 1, run.got.length);
    if (run.got.length === L.N) return P.redraw();
    P.cur.body.querySelector('.note').innerHTML = G.UI.phrases(line(G.state)); P.cur.subEl.textContent = sub();
  }
  const sub = () => (!run || run.end ? '' : `数了 ${run.got.length} 盏`);

  P.define('lamps', {
    title: '桥心数渔火',
    sub,
    cls: 'maple-sheet',
    render: () => {
      begin(G.state);
      return `<canvas class="mural" width="${V.w}" height="${V.h}" role="img" aria-label="从桥心望出去的河，泊着七条点灯的船"></canvas><div class="note" aria-live="polite">${G.UI.phrases(line(G.state))}</div>`
        + `<div class="btns">${run.end ? '<button class="act go" data-a="done">下桥</button>' : run.got.length < L.N ? '<button class="act alt" data-a="auto">静静看着</button>' : ''}</div>`;
    },
    on: (a) => { if (a === 'done') P.close(); else if (a === 'auto' && !run.auto) run.auto = now(); },
    onOpen: (body) => body.addEventListener('pointerdown', (e) => {
      const cv = e.target.closest('.mural'), t = now(); if (!cv || run.end) return;
      const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * V.w / r.width, y = (e.clientY - r.top) * V.h / r.height, off = (i) => { const q = M.fire(V, i); return Math.hypot(q.x - x, q.y - y); };
      const i = [0, 1, 2, 3, 4, 5, 6].filter((k) => !run.got.includes(k) && lit(k, t) > 0.5).sort((a, b) => off(a) - off(b))[0];
      run.auto = 0; if (i != null) count(i);
    }),
    /** 七盏都数了就关上的，也算数过。 */
    onClose: () => { if (run.got.length === L.N) L.count(G.state); run = null; },
    tick: () => {
      const s = G.state, t = now(), cv = P.cur.body.querySelector('.mural'), g = cv.getContext('2d'), n = run.got.length;
      if (run.auto && n < L.N && t > run.auto) { const i = [0, 1, 2, 3, 4, 5, 6].find((k) => !run.got.includes(k)); if (lit(i, t) === 1) { run.auto = t + EACH; count(i); } }
      if (n === L.N && !run.end && t - run.at[n - 1] > HUSH) { run.end = t; L.count(s); play('mpbell', 0.6); G.UI.refresh(); return P.redraw(); }
      const own = run.end ? ease((t - run.end - 0.6) / 1.8) : 0, met = (i) => { const k = run.got.indexOf(i); return k < 0 ? 0 : ease((t - run.at[k]) / 0.9); };
      const lights = M.river(g, V.w, V.h, V, t, { on: (i) => lit(i, t), met, jolt: run.end ? clamp(1 - (t - run.end) / 6, 0, 1) : 0 }, G.Year.look(s) === 'snow');
      lights.push(M.brink(g, V.w, V.h, V, t, s, own, !!G.Town.mate));
      G.Scenery.kit.night(g, V.w, V.h, 0, lights);
      run.got.forEach((i, k) => { const q = M.fire(V, i), a = ease((t - run.at[k]) / 0.3); M.tally(g, k + 1, clamp(q.x + 8 + 5 * q.s, 6, V.w - 7), q.y - 7 - 20 * q.s - 3 * a, a); });
      if (own) M.tally(g, L.N + 1, V.x - 2, V.foot - 28, own);
    },
  });

  // ---------- 什么事冒什么 ----------
  const on = G.Town.hear, float = (e, text, more) => R.float(e.x, e.y - 20, text, Object.assign({ color: '#fff6c8', dur: 1.8 }, more)), puff = (e, cols, n, speed, grav, life) => R.burst(e.x, e.y - 6, n, cols, speed, grav, life);
  const DOWN = ['#ffffff', '#f4ead0', '#d8b888'], LEAF = ['#e2502f', '#f08a34', '#f2b84a', '#c8382a'], DROP = ['#e6f6ec', '#a4dcc8', '#ffffff'];
  on('duck:quack', (e) => { play('quack', e.text ? 0.9 : 0.35, e.text ? 3 : 1); if (e.text) float(e, e.text, { size: 10, dur: 1 }); });
  on('duck:dive', (e) => { G.Fx.ring(e.x, e.y, 0.6); play('drip', 0.3); });
  on('duck:burst', (e) => { play('flutter', 0.9); puff(e, DOWN, 28, 84, 26, 1.2); });
  on('duck:dash', (e) => puff(e, DOWN, 8, 54, 60, 0.6));
  on('duck:turn', (e) => puff(e, DOWN, 5, 40, 60, 0.5));
  on('duck:in', (e) => { play('mpcount', 1, Math.min(8, e.n)); puff(e, DOWN, 6, 40, 60, 0.6); float(e, `${e.n}/${G.Ducks.N}`, { icon: 'duck', size: 12, color: '#ffd65a' }); });
  on('duck:full', (e) => { play('fanfare', 0.7); puff(e, ['#ffd65a', ...DOWN], 34, 96, 50, 1.3); });
  on('frog:jump', (e) => { G.Fx.ring(e.x, e.y, 0.7); play('splash', 0.35); puff(e, DROP, 7, 44, 130, 0.5); });
  on('maple:under', (e) => { G.Fx.ring(e.x, e.y, 0.9); play('drip', 0.6); });
  on('maple:echo', () => play('mpecho'));
  on('maple:sweep', (e) => { play('sow', 0.8); puff(e, LEAF, 18, 62, 60, 0.9); });
  on('maple:gust', (e) => { play('whoosh', 0.7); for (let i = 0; i < 6; i++) setTimeout(() => puff({ x: e.x + (i % 3 - 1) * 40, y: e.y + (i >> 1) * 14 - 14 }, LEAF, 14, 96, -14, 1.7), i * 130); });
  on('maple:bell', (e) => { M.ring(); M.strike(); play('mpbell'); for (let i = 0; i < 3; i++) setTimeout(() => G.Fx.ring(e.x, e.y + 24, 1.6), i * 380); });
  on('maple:kid', (e) => { play('pop', 0.6); puff(e, ['#e88aa0', '#f0b840', '#5a86c8'], 8, 50, 60, 0.6); });
})(globalThis.G = globalThis.G || {});
