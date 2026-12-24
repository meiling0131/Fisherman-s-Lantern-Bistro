// 京城的小窗。底子是 ui/arcade.js，规矩在 places/capital*.js，话在 art/capitalbook.js。
(function (G) {
  'use strict';

  const P = G.Panels, K = G.Capital, A = G.Arena, B = K.book, O = G.Outing, S = G.Sprites, I = G.Icons, U = G.UI, { sprites, parts: T } = G.TownArt.of('capital'), L = G.TownArt.LOOKS, R = G.Render, memo = G.Px.memo();
  const { ico, phrases } = U, { clamp, lerp, hash2, TILE } = G, HER = G.Story.HER, HIM = G.Story.HIM, INK = '#2a2430', GOLD = '#ffd65a', PAPER = '#fffaf0', FOAM = '#a8dcf0', RED = '#a8362e';
  const play = (name, vol) => G.Audio.play(name, vol), times = (n, fn) => { for (let i = 0; i < n; i++) fn(i); }, bag = () => G.state.towns.capital.bag;

  let j = null, c = null;
  const { rect, oval, frame, put, person, number } = G.Arcade.pens(() => c);
  const big = (look, x, y, k, dir = 'down') => put(S.char(look)[dir][0], x - 8 * k, y - 22 * k, k), her = () => S.her(G.state), mid = (img, x, y, k = 1) => put(img, x - img.width * k / 2, y - img.height * k / 2, k);
  const pale = (a, fn) => { c.globalAlpha = a; fn(); c.globalAlpha = 1; }, glow = (x, y, r, a) => pale(a, () => { c.globalCompositeOperation = 'lighter'; put(T.halo(r), x - r, y - r); c.globalCompositeOperation = 'source-over'; });
  /** 只画一回的底：一层层 [y, 高, 颜色]。 */
  const still = (key, rows, fn) => put(memo(key, () => { const b = G.Px.brush(150, 104); rows.forEach(([y, h, col]) => b.r(0, y, 150, h, col)); if (fn) fn(b); return b.c; }), 0, 0);

  /** 一句旁白、[谁, 一句]，或者几句。 */
  const talk = (q) => (typeof q === 'string' ? [['', q]] : Array.isArray(q[0]) ? q : [q]).map(([who, text]) => `<p>${who ? `<em>${who}</em>` : ''}${phrases(text)}</p>`).join(''), by = (who, q) => talk(Array.isArray(q) ? q : [who, q]);
  const btn = (a, text, cls = 'alt', i = '', off) => `<button class="act ${cls}" data-a="${a}" data-i="${i}"${off ? ' disabled' : ''}>${text}</button>`, done = (text = '好了') => btn('done', text, 'go');
  const got = (list) => (list && list.length ? `<div class="pl-got">${list.map((q) => `${ico(O.icon(q.it), 's')}${q.name} ×${q.n}`).join('　')}</div>` : '');
  const pop = (text, x, y) => { const n = U.node(`<div class="cap-pop" style="left:${x / 1.5}%;top:${y / 1.04}%">${text}</div>`); j.cv.after(n); n.onanimationend = () => n.remove(); };
  /** 换底下的字和按钮；放不下就把画面缩小，不叫人往下翻。 */
  const show = (to) => {
    Object.assign(j, to);
    const q = (k) => j.root.querySelector(k), { body, subEl } = P.cur, { style } = j.cv, step = 1 / Math.min(3, window.devicePixelRatio || 1), fit = (k) => { style.width = 150 * k + 'px'; style.height = 104 * k + 'px'; };
    q('.wok-tip').innerHTML = j.d.tip(); q('.wok-foot').innerHTML = j.d.foot(); subEl.textContent = j.d.sub();
    fit(j.zoom = j.zoom || parseFloat(style.width) / 150);
    for (let k = j.zoom; k > 1.4 && body.scrollHeight > body.clientHeight + 1 && j.cv.parentNode.offsetTop < q('.wok-side').offsetTop; ) fit((k -= step));
  };
  /** 登记一块：start 这一局记什么，tip、foot 底下写什么，draw 每帧，on 按钮，down、move、up 手指在画面或 .hot 按钮上，over 叠在画面上的。 */
  const pane = (id, title, d) => P.define('capital' + id, {
    title, sub: d.sub, dialog: true, cls: 'wok-sheet play-sheet cap-sheet', render: () => G.Arcade.html('playing cap', d.over),
    onOpen: (body, arg) => {
      j = { d, t: 0, last: performance.now(), fx: G.Arcade.sparks(rect) }; Object.assign(j, d.start(arg || {}));
      const hand = (fn) => fn && ((e) => { if (j && (e.target === j.cv || e.target.closest('.hot'))) fn(G.Arcade.spot(j.cv, e)); });
      c = G.Arcade.mount(body, j, { big: true, down: hand(d.down), move: hand(d.move), up: () => { if (j && d.up) d.up(); } });
      show();
    },
    onClose: () => { j = null; },
    on: (a, { i }) => { if (a === 'done') P.close(); else if (d.on[a]) d.on[a](+i); },
    tick: () => { const now = performance.now(), dt = Math.min(0.05, (now - j.last) / 1000); j.last = now; j.t += dt; d.draw(dt); if (j) j.fx.draw(dt); },
  });

  // 小吃
  pane('snack', '尝小吃', {
    sub: () => `今天还吃得下 ${K.MEALS - K.ate(G.state)} 样`,
    start: ({ id = 0 }) => ({ id, eat: -1, say: '一样来一个，两个人分。' }), tip: () => talk(j.say),
    foot: () => [0, 1, 2].map((k) => { const s = G.state, i = j.id * 3 + k, no = O.did(s, 'snack', i) ? '尝过了' : K.ate(s) >= K.MEALS ? '吃不下了' : s.coins < K.price(i) ? '钱不够' : ''; return btn('ok', `${ico('capitalbite' + i)}${B.snacks[i].name}<small>${no || K.price(i) + ' 金币'}</small>`, 'alt', i, no); }).join('') + done('走吧'),
    on: { ok: (i) => { if (!['new', 'ok'].includes(K.eat(G.state, i))) return; play('coin'); U.refresh(); show({ eat: i, from: j.t, say: B.snacks[i].say, n: 0 }); } },
    draw: () => {
      const e = j.eat < 0 ? -1 : j.t - j.from, n = Math.floor(clamp((e - 0.5) / 0.55, 0, 4)), chew = e > 0.5 && e < 3.2 && Math.floor(e * 7) % 2, idle = e < 0 || e > 3, dark = K.dark(G.state);
      still('snack' + dark, [[0, 104, dark ? '#343960' : '#ecc48a'], [78, 26, dark ? '#5a4c60' : '#c8a890']]); put(sprites.capitalsnack(j, j.t), 19, -2, 2);
      big(her(), 20, 122 + (n % 2 && chew), 3, idle ? 'right' : 'down'); big(S.ZHOU, 130, 122 + (!(n % 2) && chew), 3, idle ? 'left' : 'down');
      if (e < 0 || n > 3) return;
      const k = 1 - n / 4, y = 104 - Math.min(1, e / 0.4) * 50;
      if (n > j.n) { j.n = n; play('pop', 0.6); j.fx.spark(51 + 48 * k, y + 26, 9, [GOLD, '#e0a04a', PAPER], 30); }
      c.drawImage(I.get('capitalbite' + j.eat), 0, 0, 16 * k, 16, 51, y, 48 * k, 48);
    },
  });

  // 灯谜。k 是眼前哪一条，猜完了是 -1
  const hang = () => { const k = j.list.findIndex((i) => !O.did(G.state, 'riddle', i)); return Object.assign(j, { k, no: 0, off: [], prize: null, say: k < 0 ? B.fang.done : B.fang.hang, q: k < 0 ? { a: [] } : B.riddles[j.list[k]], opts: k < 0 ? [] : G.shuffle(B.riddles[j.list[k]].a) }); };
  const solve = (it, say) => {
    const list = K.guess(G.state, j.list[j.k], it, G.player);
    if (!list) { j.off.push(it); play('miss'); return show({ say: j.no++ ? B.fang.cough : j.q.hint }); }
    play('found'); j.fx.spark(27 + j.k * 48, 32, 26, [GOLD, '#ff9a3c', PAPER], 60); show({ prize: list, say: K.left(G.state).length ? say || B.fang.right[j.k] : B.fang.all });
  };
  const called = (it) => (B.called[it] ? [it, B.called[it]] : [O.icon(it), O.name(it)]);
  pane('riddle', '猜灯谜', {
    sub: () => `猜中 ${K.count(G.state, 'riddle')} 条，一共 ${K.RIDDLES} 条`,
    start: () => { j.list = K.tonight(G.state); return hang(); },
    tip: () => (j.k < 0 ? '' : `<b>${phrases(j.q.q)}</b>`) + by('方婆婆', j.say) + got(j.prize),
    foot: () => (j.k < 0 || (j.prize && !K.left(G.state).length) ? done() : j.prize ? btn('ok', '下一条', 'go')
      : j.opts.map((it, i) => { const [icon, name] = called(it); return btn('pick', ico(icon) + name, j.no > 1 && it === j.q.a[0] ? 'alt cap-hint' : 'alt', i, j.off.includes(it)); }).join('') + btn('auto', '让他猜')),
    on: { pick: (i) => solve(j.opts[i]), auto: () => solve(j.q.a[0], B.fang.him), ok: () => show(hang()) },
    draw: () => {
      still('night', [[0, 104, '#20233e'], [74, 30, '#3a3150'], [5, 3, '#b8443a']], (b) => times(40, (i) => b.p(hash2(i, 3) * 150, 9 + hash2(5, i) * 60, i % 3 ? '#5a5488' : '#ffeb9c')));
      j.list.forEach((i, n) => {
        const on = O.did(G.state, 'riddle', i), x = 27 + n * 48, y = 32 + Math.round(1.6 * Math.sin(j.t * 1.7 + n * 2));
        if (on) glow(x, y, 40, 0.8 + 0.15 * Math.sin(j.t * 5 + n));
        rect(x, 7, 1, y - 16, '#8a5a48'); mid(T.lantern((n * 2 + G.state.day) % 5, on), x, y, 2.5);
        if (on) mid(I.get(called(B.riddles[i].a[0])[0]), x, y, 1.5); else if (n === j.k) { rect(x - 5, y + 18, 10, 21, PAPER); rect(x - 5, y + 18, 10, 2, RED); times(3, (k) => { rect(x - 3, y + 24 + k * 5, 6, 1, INK); rect(x - k % 2, y + 22 + k * 5, 1, 4, INK); }); }
      });
      big(her(), 34, 116, 2, 'up'); big(S.ZHOU, 58, 116, 2, 'up'); big(L.capitalfang, 124, 112, 2, 'left');
    },
  });

  // 号舍的墙。12 是他刻的灯，13 是自己刻的
  const SPOT = [102, 46], MARKS = B.wall.concat(B.lamp), trace = (q, warm) => [T.mark(q.pic || 'lamp', warm), q.at[0] - 12, q.at[1] - 8];
  const wall = (lit) => still('wall' + lit, [], (b) => { T.bricks(b, 0, 0, 150, 104, lit ? ['#4a5468', '#666874', '#7d8090', '#9093a0'] : ['#121020', '#10142c', '#1d1a28', '#20233e']); if (lit) MARKS.forEach((q) => b.put(...trace(q))); });
  const aim = (p) => { j.to = [p.x, p.y - 20 * (1 - p.y / 104)]; }, far = ([x, y]) => Math.hypot(x - j.x, y - j.y);
  pane('wall', '那间号舍的墙', {
    sub: () => `找着 ${K.count(G.state, 'wall')} 处，一共 ${K.MARKS} 处`,
    start: () => ({ x: 75, y: 96, to: [76, 50], on: -1, hold: 0 }),
    tip: () => { const q = MARKS[j.on] || B.mine[j.on - 13]; return q ? `<b>${phrases(q.what || `你也刻了${q.name}。`)}</b>${talk(q.say)}` : talk('举着灯，慢慢照。墙上有字。'); },
    foot: () => (!K.read(G.state) ? btn('auto', '让他指给你看') + done('先看到这儿') : bag().mark ? done() : B.mine.map((q, i) => btn('ok', `<small>也刻一样</small>${q.name}`, 'alt', i)).join('')),
    on: {
      auto: () => { const q = B.wall.filter((_, n) => !K.has(G.state, 'wall', n)).sort((a, b) => far(a.at) - far(b.at))[0]; if (q) j.to = q.at; },
      ok: (i) => { if (K.carve(G.state, i)) { play('stamp'); show({ on: 13 + i, to: SPOT, near: -9 }); } },
    },
    down: (p) => { aim(p); j.drag = true; }, move: (p) => { if (j.drag) aim(p); }, up: () => { j.drag = false; },
    draw: (dt) => {
      const { mark } = bag(), all = mark ? MARKS.concat({ at: SPOT, pic: 'mine' + (mark - 1) }) : MARKS, k = Math.min(1, dt * 110 / (far(j.to) || 1)), seen = (i) => i > 11 || K.has(G.state, 'wall', i);
      j.x = lerp(j.x, j.to[0], k); j.y = lerp(j.y, j.to[1], k); wall(0);
      [24, 18, 12].forEach((r, i) => { c.save(); c.beginPath(); c.arc(j.x, j.y, r + Math.sin(j.t * 6 + i), 0, 7); c.clip(); c.globalAlpha = 0.45 + i * 0.1; wall(1); c.restore(); });
      all.forEach((q, i) => { if (seen(i)) pale(i > 11 ? 0.9 : 0.55, () => put(...trace(q, true))); });
      glow(j.x, j.y, 34, 0.5); mid(I.get('lampOn'), j.x + 1, j.y + 20);
      const near = all.findIndex((q) => far(q.at) < 11);
      j.hold = near < 0 || near !== j.near ? 0 : j.hold + dt; j.near = near;
      if (j.hold < 0.25 || near === j.on || near > 12) return;
      if (near < 12 && K.see(G.state, near, G.player)) { play('found', 0.7); j.fx.spark(...all[near].at, 10, [GOLD, PAPER], 26); }
      show({ on: near });
    },
  });

  // 桥头
  const yell = () => { if (K.shout(j.g)) { play('grab'); pop('叉！', 34, 24); setTimeout(() => j && j.g && pop(B.ding.huh, 118, 12), 180); } }, cast = () => ({ g: K.cast(), say: B.ding.begin, prize: null, auto: false });
  pane('fork', '替老丁喊', {
    sub: () => '他慢半拍，还总偏左', start: cast, tip: () => by('老丁', j.say) + got(j.prize),
    foot: () => (j.g.done ? btn('more', '再来一回') + done() : btn('turn', '叉！', 'go hot') + (j.auto ? '' : btn('auto', '让阿舟喊'))),
    on: { auto: () => show({ auto: true, say: B.ding.him }), more: () => show(cast()) },
    down: yell,
    draw: (dt) => {
      const { g } = j, was = g.done, how = K.flow(g, dt), f = g.fish, kind = how === 'stab' ? g.log[g.log.length - 1] : how, hit = kind === 'hit', dip = g.stab > 0 ? Math.min(1, (0.7 - g.stab) * 9, g.stab * 5) : 0, head = I.get('capitalhead');
      if (kind) { play(hit ? 'catch' : 'splash'); if (how === 'stab') j.fx.spark(73, 70, hit ? 26 : 12, [PAPER, FOAM], 60); if (hit) j.up = j.t; show({ say: G.pick(B.ding[kind]) }); }
      if (g.done && !was) { const prize = K.landed(G.state, g.hits, G.player); show({ prize, say: !g.hits ? B.ding.none : prize.length ? B.ding.gift : j.say }); }
      if (j.auto && f && f.x >= K.cue(g)) yell();
      still('river', [[0, 40, '#8fba5e'], [30, 10, '#a89a88'], [30, 2, '#d8ccb8'], [40, 64, '#3f86a8'], [40, 5, '#2f6a88']], (b) => times(26, (i) => b.r(hash2(i, 1) * 150, hash2(2, i) * 28, 3, 1, i % 2 ? '#b4d88a' : '#6a944e')));
      times(16, (i) => rect((hash2(i, 7) * 170 + j.t * 12) % 170 - 12, 48 + hash2(7, i) * 52, 8 + (i % 3) * 5, 1, '#6ab0cc'));
      times(4, (i) => { const u = (j.t * 0.9 + i / 4) % 1; pale(1 - u, () => oval((f ? K.cue(g) : 40) + (i % 2) * 5 - 2, 82 - u * 16, 2, 2, FOAM)); });      // 鱼游到水泡这儿就喊
      if (f) { oval(f.x, 89 + f.y, 13, 2, 'rgba(20,50,80,.4)'); mid(head, f.x, 76 + f.y + Math.sin(j.t * 1.6), 2); }
      rect(98, 46, 32, 14, '#7a6e60'); rect(98, 46, 32, 5, '#d8ccb8'); big(L.capitalding, 114, 52, 2, g.shout ? 'down' : 'left');
      const x = lerp(84, 73, dip), y = lerp(48, 78, dip), pole = (w, d, col) => times(30, (i) => rect(x + i + d, y - i * 1.7 + d, w, w, col)), tines = (w, d, col) => times(3, (i) => rect(x - 5 + i * 5 + d, y, w, 10, col));
      pole(4, -1, INK); tines(4, -1, INK); pole(2, 0, '#c08a52'); tines(2, 0, '#e2e8f0'); rect(x - 5, y, 12, 2, '#c4c8d4');
      if (j.t - j.up < 1.4) mid(head, x + 1, y + 9 + Math.sin(j.t * 24), 2);
      person(her(), 18, 38, 'right'); person(S.ZHOU, 36, 38, 'right');
      times(K.FORK.FISH, (i) => pale(g.log[i] === 'hit' ? 1 : i < g.log.length ? 0.35 : 0.12, () => put(head, 3 + i * 14, 88)));
    },
  });

  // 灶房
  const lay = (say) => ({ g: K.fry(), auto: false, prize: null, say });
  pane('char', '糊一条金榜鱼', {
    sub: () => '早了好吃，晚了是炭', start: () => lay('按住添火。糊得正好，就松手。'), tip: () => talk(j.say) + got(j.prize),
    foot: () => (j.g.done === 'just' ? done('端上桌') : j.g.done ? btn('start', '再糊一条', 'go') + done('不糊了') : j.auto ? btn('hold', '他看着火呢', 'alt', '', 1) : btn('hold', '按住添火', 'go hot') + btn('auto', '让他看火')),
    on: { auto: () => { j.g.hold = true; show({ auto: true, say: B.char.him }); }, start: () => show(lay('再来。')) },
    down: () => { j.g.hold = true; }, up: () => { if (!j.auto) j.g.hold = false; },
    draw: (dt) => {
      const { g } = j, { RAW, GOLD: AU, JUST, FULL } = K.CHAR, was = g.done, v = g.v / FULL, just = () => g.done === 'just';
      if (j.auto && g.v > (AU + JUST) / 2) g.hold = false;
      K.sear(g, dt);
      if (g.done && !was) { play(just() ? 'fanfare' : g.done === 'coal' ? 'burnt' : 'miss'); if (just()) { j.prize = K.serve(G.state, G.player); j.fx.cheer(true); } show({ say: ['胡掌柜', G.pick(B.char[g.done])] }); }
      still('hearth', [[0, 104, '#8a5a48']]); put(sprites.capitalstove({}, 0, G), 5, -6, 3);
      mid(T.fried(Math.round(g.v * 20)), 52, 24 - (g.done ? 6 : 0) + (g.hold ? Math.sin(j.t * 30) : 0));
      times(8, (i) => { const h = g.hold ? 9 + 7 * Math.sin(j.t * 13 + i * 2) : 3; rect(38 + i * 4, 94 - h, 4, h, i % 2 ? '#f0883a' : GOLD); });
      if (g.hold && Math.random() < 0.5) { play('sizzle', 0.2); j.fx.puff(38 + Math.random() * 30, 14); }
      times(Math.round(clamp((v - 0.45) * 26, 0, 14)), (i) => { const u = (j.t * 0.6 + i / 9) % 1; pale(0.6 * (1 - u), () => oval(52 + Math.sin(i * 2 + j.t) * 12 + u * 20, 20 - u * 30, 4 + u * 9, 3 + u * 6, INK)); });
      big(L.capitalhu, 108, 88, 2, 'left'); big(S.ZHOU, 135, 90 - (just() ? Math.abs(Math.sin(j.t * 9)) * 5 : 0), 2, 'left');
      frame(10, 94, 130, 6); [[0, RAW, '#8fb4c8'], [RAW, AU, '#e8b84a'], [AU, JUST, INK], [JUST, FULL, RED]].forEach(([a, b, col]) => rect(10 + a / FULL * 130, 94, (b - a) / FULL * 130, 6, col));
      rect(10 + AU / FULL * 130, 91, (JUST - AU) / FULL * 130, 2, GOLD); rect(9 + v * 130, 90, 3, 13, INK); rect(10 + v * 130, 91, 1, 11, PAPER);
    },
  });

  // 擂台
  const F = B.fair, [JIN, LONG, LIU, MO] = ['铁嘴', '龙大厨', '小六', '闷师傅'], COOKS = ['long', 'liu', 'mo', 'me'], NAMES = { long: LONG, liu: LIU, mo: MO, me: '渔火小馆' }, NTH = ['头名', '第二', '第三', '第四'], CROWD = Object.values(S.CAST);
  const LOOK = { long: { skin: 1, hair: 1, style: 'short', shirtColor: '#efe9df', pantsColor: '#4a4450', hat: 'scholar', hatColor: '#e8b84a', beard: true, cut: 'robe' }, liu: L.capitalliu, mo: L.capitalmo }, look = (w) => LOOK[w] || her();
  const seat = (w) => 31 + COOKS.indexOf(w) * 29, fill = (text, o) => text.replace(/\{(\w)\}/g, (_, k) => o[k]), bang = () => { play('gong'); j.bang = j.t; }, cheer = () => { j.cheer = j.t + 1.6; play('chime', 0.6); };
  const enter = (w) => () => { j.in[w] = j.t; play(w === 'liu' ? 'whistle' : 'drum', 0.7); }, lift = (w) => () => { const me = w === 'me'; j.up[w] = j.t; play(me ? 'reward' : 'pop'); j.fx.spark(seat(w), 48, me ? 40 : 16, [GOLD, PAPER, '#ff9a3c'], me ? 80 : 45); };
  /** 开场：头一回挨个上来。 */
  const opening = (n, t) => {
    const { come } = F, all = () => { bang(); COOKS.forEach((w) => enter(w)()); };
    return [[1.7, JIN, fill(F.open, { n }), n > 1 ? all : bang],
      ...(n > 1 ? [] : [[1.5, JIN, come.long[0], enter('long')], [1.7, LONG, come.long[1]], [0.8, JIN, come.liu[0], enter('liu')], [1.7, LIU, come.liu[1]], [1.5, JIN, come.mo[0], enter('mo')], [1.2, MO, come.mo[1]], [1.5, JIN, F.heard], [1.4, JIN, come.me[0], enter('me')], [1.7, '', come.me[1], cheer]]),
      [2, JIN, fill(F.topic, { t }), () => { bang(); j.big = t; }], [2.2, LONG, fill(F.astray, { t })]];
  };
  /** 揭盖子，亮分，她的压在最后。 */
  const finale = ({ res, t, n, him }) => {
    const J = F.judge, k = n % 3, marks = (w) => res.rows.find((q) => q.who === w).marks, mine = marks('me'), say = F.rank[res.rank], a = J[k], b = J[(k + 1) % 3];
    const card = (w) => { if (j.card !== w) { j.card = w; j.show = []; } }, mark = (w, i) => () => { card(w); j.show[i] = marks(w)[i]; j.sum[w] = (j.sum[w] || 0) + marks(w)[i]; play('stamp', 0.7); }, all = (w) => () => { j.cam = 1; J.forEach((_, i) => mark(w, i)()); };
    return [...(him ? [[1.8, '', F.him]] : []), [1.4, JIN, F.lids, bang], [1.9, LONG, F.dish.long[n % 5], lift('long')], [1.6, LIU, fill(F.dish.liu, { t }), lift('liu')], [1.7, JIN, `……他说，${F.dish.mo}！`, lift('mo')], [2, HER, G.RECIPES[res.id].name + '。', lift('me')],
      [2.2, a.who, a.long, all('long')], ...J.map((q, i) => [i > 1 ? 1.7 : 0.8, q.who, q.liu, mark('liu', i)]), [1.4, '', F.crowd, cheer], [2.2, b.who, b.mo, all('mo')],
      ...J.flatMap((q, i) => [[0.9, '', '……', () => { card('me'); play('drum'); }], [2, q.who, q.me[mine[i] < 5 ? 0 : mine[i] < 8 ? 1 : 2], mark('me', i)]]),
      [2.2, JIN, say[0], () => { bang(); j.cam = 0; if (res.rank < 2) { cheer(); j.fx.cheer(!res.rank); play('fanfare'); } }], [1.6, HIM, say[1]], [1.6, HER, say[2]], ...(res.plaque ? [[2, JIN, F.plaque[0], () => { bang(); cheer(); j.hung = j.t; }], [2, J[0].who, F.plaque[1]]] : [])];
  };
  const next = () => { const q = j.beats.shift(); if (!q) { j.beats = null; return j.then(); } j.left = q[0]; if (q[3]) q[3](); show({ say: [q[1], q[2]] }); };
  const menu = () => show({ menu: A.dishes(G.state).filter((q, i, l) => !q.lack || i - l.filter((p) => !p.lack).length < 4), at: 0, cam: 1 });
  /** 台上。 */
  const stage = () => {
    const img = sprites.capitalstage({}, j.t, {}), hop = (k) => (j.t < j.cheer ? Math.abs(Math.sin(j.t * 9 + k)) * 4 : 0), dark = K.dark(G.state);
    still('hall' + dark, [[0, 104, dark ? '#232a52' : '#a6c6d5'], [60, 44, dark ? '#5a5668' : '#c6bba4']]); put(img, 6, -2);
    COOKS.forEach((w) => {
      if (j.in[w] == null) return;
      const u = Math.min(1, (j.t - j.in[w]) / (w === 'liu' ? 0.35 : 1.1)), left = w === 'long', x = lerp(left ? -24 : 172, seat(w), u);
      person(look(w), x, 61 - hop(x), u < 1 ? (left ? 'right' : 'left') : 'down', u < 1 ? 1 + (Math.floor(j.t * 9) % 2) : 0);
      if (left && !j.res) put(T.platter(), x - 32, 8);
    });
    c.drawImage(img, 14, 56, 112, 18, 20, 54, 112, 18);
    if (j.hung) mid(T.plaque(), 74, Math.min(34, (j.t - j.hung) * 90 - 20), 2);
    if (j.res) COOKS.forEach((w) => {
      const x = seat(w), e = j.t - j.up[w];
      if (j.hung && w !== 'me') return;
      if (e >= 0) { if (w === 'me') glow(x, 48, 30, 0.7); mid(w === 'long' ? T.platter() : I.get({ liu: 'capitalbite9', mo: 'capitalduck' }[w] || j.res.id), x, w === 'long' ? 42 : 48, w === 'me' ? 2 : 1); }
      if (!(e > 0.6)) pale(e > 0 ? 1 - e / 0.6 : 1, () => put(T.cover(), x - 11, 43 - (e > 0 ? e * 60 : 0)));
    });
    put(sprites.capitalgong({}, j.t - j.bang < 0.7 ? j.t * 9 : 0), 0, 58); person(L.capitaljin, 36, 100);
    times(6, (i) => put(S.char(i === 2 ? S.ZHOU : CROWD[i]).up[0], 48 + i * 17, 92 - hop(i * 2)));
  };
  /** 三位跟前。 */
  const bench = () => {
    const q = j.menu && j.menu[j.at], v = !j.menu ? j.show : q ? [q.dear, null, q.fit] : [];
    still('bench', [[0, 104, '#6a2430']], (b) => times(25, (i) => b.r(i * 6, 0, 2, 104, '#7f2c38')));
    ['ji', 'cui', 'qin'].forEach((k, i) => big(L['capital' + k], 27 + i * 48, 82 - (j.show[i] != null), 2)); rect(0, 80, 150, 24, RED); rect(0, 80, 150, 2, '#e8806a');
    times(3, (i) => { const x = 14 + i * 48, n = v[i]; rect(x, 71, 27, 20, INK); rect(x + 1, 72, 25, 18, n == null ? '#c8483a' : PAPER); if (n != null) mid(digit(n), x + 13.5, 81, 2); });
    if (j.menu) { if (q) { glow(75, 22, 40, 0.6); mid(I.get(q.id), 75, 22, 2); } return; }
    COOKS.forEach((w, i) => { const x = 3 + (i % 2) * 75, y = 3 + (i >> 1) * 19, now = (j.bar[w] = Math.min(j.sum[w] || 0, (j.bar[w] || 0) + 0.3)); c.drawImage(S.char(look(w)).down[0], 0, 2, 16, 15, x, y, 16, 15); rect(x + 18, y + 6, 32, 6, INK); rect(x + 19, y + 7, now, 4, w === 'me' ? GOLD : '#d8925a'); number(String(Math.round(now)), x + 54, y + 7, w === j.card ? GOLD : PAPER); });
  };
  const digit = (n) => memo('n' + n, () => { const b = G.Px.brush(n > 9 ? 7 : 3, 5); G.Room.digits(b, String(n), 0, 0, RED); return b.c; });
  pane('fair', '厨艺大会', {
    sub: () => { const { top, turns } = bag(); return j && j.res && !j.over ? '看三位怎么说' : top ? `比过 ${turns} 回，最好是${NTH[top - 1]}` : '头一回来'; },
    over: '<div class="cap-big"></div><div class="cap-who"><i>菜硬不硬</i><i>火候</i><i>对不对题</i></div>',
    start: (arg) => {
      let { res, t, n } = arg;
      const wait = A.wait(G.state), to = { res, cam: 0, in: {}, up: {}, sum: {}, bar: {}, show: [], say: [], cheer: 0, bang: -9, left: 0 };
      if (res) { COOKS.forEach((w) => { to.in[w] = -9; }); return Object.assign(to, { beats: finale(arg), then: () => show({ over: true, cam: 0 }) }); }
      if (wait) return Object.assign(to, { say: [JIN, fill(F.wait, { n: wait })], over: true });
      t = A.theme(G.state).name; n = (bag().turns || 0) + 1; return Object.assign(to, { t0: t, n, beats: opening(n, t), then: menu });
    },
    tip: () => {
      j.root.classList.toggle('at-bench', !!j.cam); j.root.querySelector('.cap-big').textContent = j.big || '';
      if (j.menu) return `${talk('三位街坊，一人最多打十分。火候看这一锅。')}<div class="cap-menu">${j.menu.map((q, i) => `<button data-a="pick" data-i="${i}" class="${i === j.at ? 'on' : ''}"${q.lack ? ' disabled' : ''}>${ico(q.id)}<b>${G.RECIPES[q.id].name}</b>${q.lack ? `<i>缺${G.ITEMS[q.lack].name}</i>` : `<i>菜硬 ${q.dear}</i><i>对题 ${q.fit}</i>`}</button>`).join('')}</div>`;
      if (j.over && j.res) return `<div class="cap-rank">${j.res.rows.map((q, i) => `<p${q.who === 'me' ? ' class="me"' : ''}><b>${NTH[i]}</b><span>${NAMES[q.who]}</span><i>${q.marks.join('＋')}</i><b>${q.sum}</b></p>`).join('')}</div>${got(j.res.got)}`;
      return talk(j.say);
    },
    foot: () => (j.over ? done() : !j.menu ? btn('ok', '往下看') + btn('start', '跳过') : j.menu[0] && !j.menu[0].lack ? btn('auto', '让阿舟看火') + btn('start', '我来掌勺', 'go') : done('备齐了料再来')),
    on: {
      pick: (at) => { const box = () => j.root.querySelector('.cap-menu'), y = box().scrollTop; play('tap'); show({ at }); box().scrollTop = y; },
      start: () => { if (j.menu) return cook(true); j.beats.splice(0).forEach((q) => q[3] && q[3]()); next(); }, ok: () => { j.left = 0; }, auto: () => cook(),
    },
    down: () => { j.left = 0; },
    draw: (dt) => { if (j.beats && (j.left -= dt) <= 0) next(); if (j) (j.cam ? bench : stage)(); },
  });
  /** hands 是她自己掌勺，不然是阿舟看火。 */
  const cook = (hands) => {
    const { id } = j.menu[j.at], o = { t: j.t0, n: j.n, him: !hands }, to = (grade) => A.cook(G.state, id) && P.open('capitalfair', Object.assign(o, { res: A.judge(G.state, id, grade, G.player) }));      // 比完才下料：掌着勺关了网页，不白搭
    if (hands) P.open('wok', { id, to }); else to(0);
  };

  // 一路冒的话，歇到掌灯，小馆后墙的匾
  G.bus.on('capital:say', ({ spot, n, who, x, y }) => {
    const list = B.banter[spot], text = list[n % list.length][who], half = text.length * 4 + 6;
    R.float(clamp(x, R.cam.x + half, R.cam.x + R.w - half), y - 30, text, { color: who ? '#ffe2b8' : '#d4ecff', dur: 2.6, size: 8 }); play('say', 0.6, who ? 620 : 300);
  });
  G.bus.on('capital:rest', () => { G.Fx.sweep(true); play('lit'); R.float(G.player.x, G.player.y - 34, '掌灯了', { color: GOLD, dur: 2, big: true }); });
  R.things.push((add) => { const r = G.map.restaurant; if (!G.Town.at && bag().plaque && r.stage !== 'A') add(r.oy * TILE + 1, T.plaque(), (r.ox + r.w - 3) * TILE - 14, r.oy * TILE - 20); });
})(globalThis.G = globalThis.G || {});
