// 竹溪的三块面板：炒茶、割蜜、还什么礼；还有镇上那几下冒什么字、出什么声。
(function (G) {
  'use strict';

  const P = G.Panels, F = G.TeaFry, B = G.Bees, K = G.GroveGift, R = G.Render, Px = G.Px, C = G.Color, { clamp, lerp, hash2 } = G, { ico, esc } = G.UI;
  const memo = Px.memo(), { out } = Px, FIRE = G.PAL.fire, now = () => performance.now() / 1000, play = (name, vol, arg) => G.Audio.play(name, vol, arg);
  const mural = () => P.cur.body.querySelector('.mural'), sheet = (w, h, label, line, btns) => `<canvas class="mural" width="${w}" height="${h}" role="img" aria-label="${label}"></canvas><div class="note" aria-live="polite">${G.UI.phrases(line)}</div><div class="btns">${btns}</div>`;
  const button = (a, text, go) => `<button class="act ${go ? 'go' : 'alt'}" data-a="${a}">${text}</button>`;
  const say = (q, line) => { if (q.line === line) return; q.line = line; P.cur.body.querySelector('.note').innerHTML = G.UI.phrases(line); };
  /** 手指在画上：at(画里的 x, y, 'down' | 'move' | 'up')。 */
  function pen(body, at) {
    let held = false;
    const go = (e, how) => { const cv = mural(), r = cv.getBoundingClientRect(); at((e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height, how); };
    body.addEventListener('pointerdown', (e) => { if (e.target !== mural()) return; held = true; e.target.setPointerCapture(e.pointerId); go(e, 'down'); });
    body.addEventListener('pointermove', (e) => { if (held) go(e, 'move'); });
    for (const evt of ['pointerup', 'pointercancel']) body.addEventListener(evt, (e) => { if (held) { held = false; go(e, 'up'); } });
  }
  const hand = (cloth) => memo('hand:' + cloth, () => out(Px.map(['.....ss.ss....', '..ss.SS.SS.ss.', '..SS.SS.SS.SS.', '..SS.SS.SS.SS.', '..SSsSSsSSsSS.', '..SSSSSSSSSSS.', 'SSSSSSSSSSSSs.', 'SSSSSSSSSSSss.', '.SSSSSSSSSSs..', '..SSSSSSSSss..', '...CCCCCCCC...', '..cccccccccc..', '..cccccccccd..', '.ccccccccccdd.', '.ccccccccccdd.'], { S: '#ffd9b4', s: '#f0b890', C: '#fff6e4', c: cloth, d: C.dim(cloth, 0.2) })));

  // ---------- 炒茶 ----------
  const W = 192, H = 132, CX = 96, CY = 70, RX = 84, RY = 36, N = 190, PUSH = 23;      // 锅口；几片叶子；手底下
  const TALK = {
    start: '「先旺火。手要快，抖开，别让它趴着。」', lazy: '「慢了！叶子要粘锅了。」', toss: '「对，就这么抖。」', turn: '「软了。……撤柴，小火。」', press: '「这会儿慢下来。手掌压着，推过去，再拖回来。」',
    hasty: '「急什么。碎了。」', roll: '「嗯。……手别停。」', rest: '「手停了，我把柴抽出来。慌什么。」', auto: '「手给我。跟着走。」', fine: '「……这锅，我没话说。」', ok: '「喝得。」', burnt: '「糊了。……泡上，有人爱喝。」',
  };
  /** r 手感，x y 手在哪儿，vx vy 往哪边走，d 这一帧划了多远，fire 火多旺，got 得了什么。 */
  let pot = null;
  const begin = () => {
    const t = now(), leaf = Array.from({ length: N }, (_, i) => { const a = hash2(i, 1) * 6.283, d = Math.sqrt(hash2(i, 2)); return { hx: Math.cos(a) * d, hy: Math.sin(a) * d, x: CX + Math.cos(a) * d * 60, y: CY + 3 + Math.sin(a) * d * 23, z: 0, vx: 0, vy: 0, vz: 0, b: 0, k: i % 4 }; });
    return { r: F.start(), leaf, x: CX + 30, y: CY + 6, px: CX + 30, py: CY + 6, vx: 0, vy: 0, d: 0, down: false, at: t, fire: 0.3, puffs: [], line: TALK.start, hush: t + 2.4, next: '', bad: 0, good: 0, idle: 0, snd: 0, got: null, end: 0 };
  };
  const doing = (q) => (q.got ? `得了 ${q.got.n} 罐茶叶${q.got.how === 'burnt' ? `，老闲掏 ${F.TIP} 个钱喝了一杯` : ''}` : `${q.r.stage ? '小火，压成形' : '旺火，抖水汽'} ${P.pct(F.part(q.r))}`);

  const wall = () => memo('wall', () => { const b = Px.brush(W, 30); b.r(0, 0, W, 30, '#5c4630'); for (let x = 0; x < W; x += 6) { b.r(x, 0, 5, 30, ['#86693f', '#7a5e38', '#917347'][(x / 6 | 0) % 3]).r(x, 0, 1, 30, '#a98a58'); b.r(x, 5 + (x * 7) % 19, 5, 1, '#c2a46c'); } return b.r(0, 0, W, 2, '#3e2e22').r(0, 26, W, 4, 'rgba(40,24,24,.35)').c; });
  const stove = () => memo('stove', () => {
    const b = Px.brush(W, H), iron = ['#2b2936', '#383645', '#454354', '#535166'];
    b.r(0, 27, W, H, '#b08a64').r(0, 27, W, 2, '#e2c8a2').r(0, 29, W, 1, '#c8a47c'); for (let i = 0; i < 240; i++) b.r(hash2(i, 11) * W, 32 + hash2(i, 12) * 100, 2 + i % 3, 1, i % 3 ? '#a27c58' : '#c09a72');
    b.ell(CX, H + 3, 36, 21, '#8a6446').ell(CX, H + 3, 32, 18, '#5c3f30').ell(CX, H + 4, 29, 16, '#241820');
    for (const x of [7, W - 7]) b.ell(x, CY, 7, 8, iron[0]).ell(x, CY - 0.6, 4, 5, '#8f6e50');
    b.ell(CX, CY + 3, RX + 5, RY + 4, '#80604480').ell(CX, CY, RX + 4, RY + 3, iron[0]).ell(CX, CY - 0.8, RX + 2.6, RY + 2, '#aeacc0').ell(CX, CY + 0.6, RX + 1, RY + 0.6, iron[3]);
    b.ell(CX, CY + 1.6, RX - 1, RY - 1, iron[1]).ell(CX, CY + 3, RX - 9, RY - 5, iron[2]).ell(CX, CY + 6, RX - 30, RY - 14, iron[3]);
    for (let i = 0; i < 34; i++) { const a = 3.5 + i * 0.03; b.r(CX + Math.cos(a) * (RX - 6), CY + 2 + Math.sin(a) * (RY - 4), 3, 1, '#7c7a92'); }
    return b.c;
  });
  const tin = (full) => memo('tin:' + full, () => { const b = Px.brush(11, 14), c = full === 2 ? '#8a7a6a' : '#8fb29c'; b.r(0, 4, 11, 10, c).r(0, 4, 2, 10, C.lit(c, 0.4)).r(9, 4, 2, 10, C.dim(c, 0.25)); if (full) b.r(1, 0, 9, 4, '#c8453c').r(1, 0, 9, 1, '#f08a70').r(3, 7, 5, 5, '#fff6dc').r(4, 8, 3, 1, '#5a4a40').r(5, 8, 1, 3, '#5a4a40'); else b.r(1, 2, 9, 3, '#4a4038').r(1, 2, 9, 1, '#cfe0d0'); return out(b); });

  const FRESH = ['#2c7a3c', '#6fc84a', '#d8f79c'], SOFT = ['#3c5c2e', '#86a03e', '#bccb6a'], DONE = ['#22362a', '#46624a', '#c2cdb0'], CHAR = ['#2a1c16', '#5a3a20', '#94663a'];
  const inks = (r) => { const a = Math.round(F.part({ ...r, stage: 0 }) * 10) / 10, c = Math.round(r.shape * 10) / 10; return memo(`inks:${a}:${c}`, () => [0, 0.35, 0.7, 1].map((k) => FRESH.map((_, i) => C.mix(C.mix(C.mix(FRESH[i], SOFT[i], a), DONE[i], c), CHAR[i], k)))); };
  const SHAPE = [[[1, 1, 6, 3], [1, 0, 6, 2], [5, -1, 2, 2]], [[0, 0, 3, 6], [0, 0, 2, 5], [1, -1, 1, 3]], [[0, 1, 6, 3], [0, 1, 5, 2], [0, 0, 3, 1]], [[0, 1, 4, 4], [1, 0, 4, 3], [3, -1, 3, 2]]];
  const TWIST = [[[0, 2, 6, 1], [1, 1, 4, 1], [4, 0, 2, 1]], [[1, 0, 1, 5], [0, 1, 1, 3], [1, -1, 1, 2]], [[0, 1, 5, 1], [1, 2, 5, 1], [0, 0, 2, 1]], [[0, 3, 2, 1], [1, 2, 3, 1], [3, 1, 2, 1]]];
  function put(g, l, tones, tight) { const x = Math.round(l.x), y = Math.round(l.y - l.z), c = tones[Math.min(3, Math.floor(l.b * 4))]; (tight ? TWIST : SHAPE)[l.k].forEach(([dx, dy, w, h], i) => { g.fillStyle = c[i]; g.fillRect(x + dx - 3, y + dy - 2, w, h); }); }

  /** 叶子跟着手走，旺火上跳起来；离了手，滑回锅底。 */
  function toss(q, how, dt) {
    const { r } = q, hot = !r.stage, fast = Math.hypot(q.vx, q.vy), spread = r.stage ? lerp(0.8, 0.58, r.shape) : 1, busy = how != null;
    for (const l of q.leaf) {
      const dx = l.x - q.x, dy = (l.y - q.y) * 1.5, near = busy && dx * dx + dy * dy < PUSH * PUSH;
      if (near) {
        const k = Math.min(1, dt * (hot ? 12 : 7));
        l.vx += (q.vx * 0.8 - l.vx) * k; l.vy += (q.vy * 0.8 - l.vy) * k;
        if (hot && fast > 110 && l.z < 1 && Math.random() < dt * 15) { l.vz = 60 + Math.random() * 110; l.vx += (Math.random() - 0.5) * 120; l.vy += (Math.random() - 0.5) * 50; }
        if (how === 'lazy' || how === 'hasty') l.b = Math.min(1, l.b + dt * 0.42);
      } else { const k = dt * (l.z > 0 ? 0.5 : 1.3); l.x += (CX + l.hx * 62 * spread - l.x) * k; l.y += (CY + 4 + l.hy * 23 * spread - l.y) * k; }
      l.vz -= 430 * dt; l.z += l.vz * dt; if (l.z < 0) l.z = l.vz = 0;
      const drag = Math.exp(-(l.z > 0 ? 1.5 : 8) * dt); l.vx *= drag; l.vy *= drag; l.x += l.vx * dt; l.y += l.vy * dt;
      const u = (l.x - CX) / (RX - 8), w = (l.y - CY - 1) / (RY - 5), m = Math.hypot(u, w); if (m > 1) { l.x = CX + u / m * (RX - 8); l.y = CY + 1 + w / m * (RY - 5); l.vx *= -0.3; l.vy *= -0.3; }
    }
  }
  /** 她把着手走的路。 */
  const path = (stage, t) => { const a = t * (stage ? 1.5 : 5.4); return stage ? [CX + 46 * Math.sin(a), CY + 4 + 17 * Math.cos(a)] : [CX + 54 * Math.sin(a), CY + 4 + 13 * Math.sin(a * 0.43)]; };
  function step(q, dt, t) {
    const { r } = q, was = r.stage, busy = q.down || r.auto;
    if (r.auto) { [q.x, q.y] = path(r.stage, r.t); F.drift(r, dt); } else if (q.down) F.rub(r, q.d, dt); else F.rest(r);
    const k = Math.min(1, dt * 18); q.vx += ((q.x - q.px) / dt - q.vx) * k; q.vy += ((q.y - q.py) / dt - q.vy) * k; q.px = q.x; q.py = q.y; q.d = 0;
    const how = busy ? F.touch(r) : null;
    toss(q, how, dt);
    q.fire += ((busy ? (r.stage ? 0.4 : 1) : 0.16) - q.fire) * Math.min(1, dt * 3);
    const wrong = how === 'lazy' || how === 'hasty';
    q.bad = wrong ? q.bad + dt : Math.max(0, q.bad - dt); q.good = how === 'good' ? q.good + dt : 0; q.idle = busy ? 0 : q.idle + dt;
    if (busy && Math.random() < dt * (r.stage ? 1.5 : 16 * r.wet)) { const l = q.leaf[Math.floor(Math.random() * N)]; q.puffs.push({ x: l.x, y: l.y - 4, t: 0, dark: false }); }
    if (wrong && Math.random() < dt * 14) q.puffs.push({ x: q.x + (Math.random() - 0.5) * 22, y: q.y - 6, t: 0, dark: true });
    if (busy && t > q.snd && how) { play(r.stage ? 'leaves' : 'sizzle', wrong ? 0.9 : 0.5); q.snd = t + (r.stage ? 0.5 : 0.13); }
    // 她在边上说
    const tell = (line, wait) => { say(q, TALK[line]); q.hush = t + wait; q.bad = q.good = q.idle = 0; };
    if (r.stage !== was) { play('chime'); tell('turn', 1.7); q.next = 'press'; } else if (t > q.hush) {
      if (q.next) { tell(q.next, 2.4); q.next = ''; } else if (r.auto) tell('auto', 9); else if (q.bad > 0.45) tell(how || (r.stage ? 'hasty' : 'lazy'), 1.6); else if (q.good > 2) tell(r.stage ? 'roll' : 'toss', 4); else if (q.idle > 3 && r.t > 0.5) tell('rest', 6);
    }
    if (r.done) {
      q.got = F.finish(G.state, r.burn) || { how: 'ok', n: 0 }; q.end = t; q.popped = 0; q.line = TALK[q.got.how];
      play({ fine: 'stars', ok: 'good', burnt: 'burnt' }[q.got.how]);
      G.UI.refresh(); P.redraw();
    }
  }
  function paint(g, q, t) {
    const { r, got } = q, tones = inks(r), her = G.Sprites.char(G.TownArt.LOOKS.qinggu), dir = got ? (got.how === 'fine' ? 'up' : got.how === 'burnt' ? 'left' : 'down') : q.bad > 0.3 ? 'right' : 'down', nod = q.good > 0 && !got ? Math.round(Math.abs(Math.sin(t * 5))) : 0, age = got ? t - q.end : 0;
    g.imageSmoothingEnabled = false;
    g.drawImage(wall(), 0, 0); g.drawImage(her[dir][0], 0, 0, 16, 15, 20, nod, 32, 30); g.drawImage(stove(), 0, 0);
    for (let i = 0; i < 9; i++) { const h = (5 + 9 * Math.abs(Math.sin(t * 7 + i * 1.9)) * (0.6 + 0.4 * hash2(i, 31))) * q.fire, x = CX - 24 + i * 6; for (const [k, w, c] of [[1, 5, FIRE[3]], [0.7, 3, FIRE[2]], [0.36, 1, FIRE[0]]]) { g.fillStyle = c; g.fillRect(x - (w >> 1), Math.round(H - h * k), w, Math.ceil(h * k)); } }
    g.fillStyle = '#ff7a30'; g.globalAlpha = 0.2 * q.fire * (0.8 + 0.2 * Math.sin(t * 11)); g.beginPath(); g.ellipse(CX, CY + 6, RX - 20, RY - 9, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    // 装罐
    const n = got ? got.n : 0, full = (i) => got && i < n && age > 0.7 + i * 0.22;
    for (let i = 0; i < 3; i++) g.drawImage(tin(full(i) ? (got.how === 'burnt' ? 2 : 1) : 0), 142 + i * 15, 14 - (full(i) && age < 0.95 + i * 0.22 ? 2 : 0));
    if (got && q.popped < n && age > 0.7 + q.popped * 0.22) { q.popped++; play('pop', 0.7); }
    if (!got) { g.fillStyle = 'rgba(20,14,20,.34)'; for (const l of q.leaf) if (l.z > 2) g.fillRect(Math.round(l.x) - 3, Math.round(l.y), 6, 2); q.leaf.sort((a, b) => a.y - b.y); for (const l of q.leaf) put(g, l, tones, r.shape > 0.45 + 0.1 * l.k); }
    else q.leaf.forEach((l, i) => { const k = clamp((age - 0.1 - i * 0.004) / 0.45, 0, 1); if (k < 1) put(g, { x: lerp(l.x, 148 + (i % n || 0) * 15, k), y: lerp(l.y, 16, k), z: 34 * Math.sin(k * Math.PI), k: l.k, b: l.b }, tones, true); });
    q.puffs = q.puffs.filter((p) => (p.t += 1 / 60) < 1.1);
    for (const p of q.puffs) { const k = p.t / 1.1, s = 2 + Math.round(k * 4); g.fillStyle = p.dark ? `rgba(70,56,60,${(0.6 * (1 - k)).toFixed(2)})` : `rgba(250,255,250,${(0.5 * (1 - k)).toFixed(2)})`; g.fillRect(Math.round(p.x + 4 * Math.sin(k * 5 + p.x)), Math.round(p.y - 40 * k), s, s); }
    // 两段火各做了几成
    g.fillStyle = 'rgba(40,26,22,.72)'; g.fillRect(60, 6, 74, 13);
    [[63, '#f0843a', r.stage ? 1 : F.part(r)], [99, '#93cc52', r.stage ? r.shape : 0]].forEach(([x, c, k]) => { g.fillStyle = '#6f5a4a'; g.fillRect(x, 10, 32, 5); g.fillStyle = c; g.fillRect(x, 10, Math.round(32 * k), 5); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x, 10, Math.round(32 * k), 1); });
    if (got) return;
    const cloth = G.Sprites.her(G.state).shirtColor || '#f6b25a', how = q.down || r.auto ? F.touch(r) : '', show = (x, y, a, press) => { const c = hand(cloth); g.globalAlpha = a; g.drawImage(c, Math.round(x) - 8, Math.round(y) - 8, c.width, c.height - (press ? 1 : 0)); g.globalAlpha = 1; };
    if (how) { g.strokeStyle = how === 'good' ? 'rgba(214,255,150,.9)' : 'rgba(255,110,70,.95)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(q.x, q.y, PUSH - 3 + Math.sin(t * 12), (PUSH - 3) / 1.5, 0, 0, 7); g.stroke(); }
    if (q.down || r.auto) show(q.x, q.y, 1, r.stage);
    else { for (let i = 6; i > 0; i--) { const [x, y] = path(r.stage, t - i * (r.stage ? 0.12 : 0.035)); g.fillStyle = `rgba(255,246,200,${(0.5 - i * 0.07).toFixed(2)})`; g.fillRect(Math.round(x), Math.round(y), 2, 2); } show(...path(r.stage, t), 0.62); }
  }
  P.define('teafry', {
    title: '炒茶', cls: 'scene-sheet',
    sub: () => doing(pot || (pot = begin())),
    render: () => sheet(W, H, '一口大铁锅，炒着茶叶', pot.line, pot.got ? (F.ready(G.state) ? button('again', '再炒一锅') : '') + button('done', '收好', true) : pot.r.auto ? '' : button('auto', '慢慢炒')),
    on: (a) => {
      if (a === 'auto') { pot.r.auto = true; pot.down = false; say(pot, TALK.auto); pot.hush = now() + 3; P.redraw(); }
      if (a === 'again') { pot = begin(); P.redraw(); }
      if (a === 'done') P.close();
    },
    onOpen: (body) => pen(body, (x, y, how) => {
      if (pot.got || pot.r.auto) return;
      if (how === 'down') { pot.px = x; pot.py = y; pot.vx = pot.vy = 0; } else pot.d += Math.hypot(x - pot.x, y - pot.y);
      pot.x = x; pot.y = y; pot.down = how !== 'up';
    }),
    onClose: () => { pot = null; },
    tick: () => {
      const q = pot, t = now(), dt = clamp(t - q.at, 0.001, 0.05); q.at = t;
      if (!q.got) step(q, dt, t);
      if (!P.cur || P.cur.name !== 'teafry') return;
      paint(mural().getContext('2d'), q, t);
      const text = doing(q); if (P.cur.subEl.textContent !== text) P.cur.subEl.textContent = text;
    },
  });

  // ---------- 割蜜 ----------
  const HW = 192, HH = 116, SIDE = 20, at = (i) => [25 + (i % 4) * 37 + (i > 3 ? 18 : 0), 40 + (i > 3 ? 34 : 0)];
  const LINES = { start: '（他把盖子掀开一条缝，冲你点点头。）', thin: '（他摇摇头。没封盖的，还稀着。）', keep: '（他摆摆手。这一格是它们自己的。）', gone: '这一格割过了。', honey: '（他点点头。刀下去，蜜自己流出来了。）', last: '（他把盖子盖回去，轻轻拍了拍。）' };
  let box = null;      // knife { i, at 几时下的刀 }, got 罐子里几格
  const inHex = (x, y, r) => Math.abs(x) <= r * 0.87 && Math.abs(x) * 0.5 + Math.abs(y) * 0.87 <= r * 0.87;
  /** cap 封着蜡盖，open 还敞着，cut 割过了。 */
  const comb = (kind, v) => memo(`comb:${kind}:${v}`, () => Px.gen(40, 44, (px, py) => {
    const x = px - 19.5, y = py - 21.5, n = hash2(px >> 1, py + v * 50), k = (c) => C.hex2rgb(c);
    if (!inHex(x, y, SIDE)) return null;
    if (!inHex(x, y, SIDE - 1.4)) return k('#6f4520');
    if (!inHex(x, y, SIDE - 4)) return k(x + y < 0 ? '#f0cf88' : '#b98440');
    if (kind === 'cap') return k(n > 0.86 ? '#fff0c4' : x * 0.6 + y < -9 ? '#f8dc9c' : (Math.round(x * 0.5 + y + 3 * Math.sin(x * 0.5 + v)) % 6 === 0) ? '#cf9c52' : x + y > 14 ? '#d8a65a' : '#e9c07a');
    if (kind === 'cut') return k(y > 8 + 2 * Math.sin(x) ? '#e89a26' : (px + py) % 6 === 0 ? '#c8a060' : '#dfbd80');
    return k(!inHex(x, y, SIDE - 7) ? '#5a3216' : y > -2 + Math.sin(x * 0.6 + v) ? (y < 0 ? '#ffd676' : '#d98a22') : '#3c2212');
  }));
  const frame = () => memo('frame', () => {
    const b = Px.brush(HW, HH);
    b.r(0, 0, HW, HH, '#8f5f38').r(2, 2, HW - 4, HH - 4, '#b98049').r(2, 2, HW - 4, 1, '#e0b078').r(6, 12, HW - 12, HH - 20, '#4a2c16').r(0, 0, HW, 9, '#a06a3e').r(0, 0, HW, 2, '#dba870').r(0, 9, HW, 2, '#6a4224');
    b.g.save(); b.g.beginPath(); b.g.rect(7, 13, HW - 14, HH - 22); b.g.clip(); for (let r = 0; r < 14; r++) for (let i = 0; i < 27; i++) { const x = 6 + i * 7 + (r % 2) * 3.5, y = 14 + r * 7; b.ell(x, y, 3.2, 3.2, '#c08a40').ell(x, y + 0.4, 2, 2, hash2(i, r) > 0.4 ? '#7a4a1c' : '#d8a04a'); } b.g.restore();
    return b.c;
  });
  const jar = (k) => memo('honeyjar:' + k, () => { const b = Px.brush(22, 28), h = Math.round(19 * k); b.r(1, 6, 20, 22, '#d6ece8').r(1, 6, 2, 22, '#ffffff'); if (h) b.r(3, 27 - h, 17, h, '#f0a22c').r(3, 27 - h, 17, 1, '#ffe08a').r(17, 27 - h, 3, h, '#cf7f1c'); return out(b.r(0, 2, 22, 4, '#eef8f4').r(4, 0, 14, 3, '#d8b878').r(4, 0, 14, 1, '#f4dca4')); });
  const knife = () => memo('knife', () => { const b = Px.brush(30, 9); return out(b.r(0, 2, 20, 5, '#c4cad8').r(0, 6, 20, 1, '#ffffff').r(0, 2, 20, 1, '#8a90a4').r(20, 1, 10, 6, '#8a5a34').r(20, 1, 10, 1, '#d7a468')); });
  const mine = () => B.frame(G.state).map((c, i) => (c.cap && !c.keep && !c.cut ? i : -1)).filter((i) => i >= 0);
  function slice(i) {
    const q = box, s = G.state, how = B.cut(s, i);
    if (how === 'honey') { q.knife = { i, at: now() }; play('chop', 0.4); setTimeout(() => { if (box === q) { q.got++; play('pour', 0.6); } }, 620); G.UI.refresh(); q.line = LINES[B.left(s) ? 'honey' : 'last']; P.redraw(); return; }
    if (how === 'enough') return;
    q.no = { i, at: now() }; play('buzz', 0.8); say(q, LINES[how]);
  }
  P.define('grovehive', {
    title: '开箱', cls: 'scene-sheet',
    sub: () => (B.left(G.state) ? `封了盖的才熟。今天能割 ${B.left(G.state)} 格` : '剩下的，是它们自己的'),
    render: () => { box = box || { line: LINES.start, got: 0, knife: null, no: null }; return sheet(HW, HH, '一张巢脾，八个大格子', box.line, B.left(G.state) ? button('auto', '挑封了盖的割') : button('done', '走吧，轻点', true)); },
    on: (a) => {
      if (a === 'done') P.close();
      if (a === 'auto' && !(box.knife && now() - box.knife.at < 0.4)) { const [i] = mine(); if (i != null) slice(i); }
    },
    onOpen: (body) => pen(body, (x, y, how) => { if (how !== 'down') return; const i = B.CELLS.find((k) => inHex(x - at(k)[0], y - at(k)[1], SIDE + 1)); if (i != null) slice(i); }),
    onClose: () => { box = null; },
    tick: () => {
      const g = mural().getContext('2d'), s = G.state, t = now(), q = box, cells = B.frame(s);
      g.imageSmoothingEnabled = false; g.drawImage(frame(), 0, 0);
      cells.forEach((c, i) => {
        const [x, y] = at(i), shy = q.no && q.no.i === i && t - q.no.at < 0.4 ? Math.round(2 * Math.sin(t * 50)) : 0, half = q.knife && q.knife.i === i ? clamp((t - q.knife.at) / 0.5, 0, 1) : 1, cut = c.cut ? comb('cut', i) : comb(c.cap ? 'cap' : 'open', i);
        g.drawImage(cut, x - 20 + shy, y - 22);
        if (half < 1) { const w = Math.round(40 * (1 - half)); g.drawImage(comb('cap', i), 0, 0, w, 44, x - 20, y - 22, w, 44); g.drawImage(knife(), Math.round(x + 18 - 40 * half), y - 4 + Math.round(2 * Math.sin(t * 40))); }
        if (!c.cap && !c.cut) { g.fillStyle = 'rgba(255,240,180,.8)'; g.fillRect(Math.round(x - 6 + 5 * Math.sin(t * 1.3 + i)), y + 5, 4, 1); }
      });
      // 蜂
      for (let i = 0; i < 11; i++) { const x = Math.round(90 + 74 * Math.sin(t * 0.13 * (1 + i % 3) + i * 2.3)), y = Math.round(58 + 34 * Math.sin(t * 0.17 * (1 + i % 2) + i * 1.7)); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x - 1, y - 2, 2, 2); g.fillRect(x + 2, y - 2, 2, 2); g.fillStyle = '#ffc62e'; g.fillRect(x - 1, y, 5, 3); g.fillStyle = '#4a2c18'; g.fillRect(x, y, 1, 3); g.fillRect(x + 2, y, 1, 3); g.fillRect(x + 4, y, 1, 2); }
      const keep = cells.findIndex((c) => c.keep), [kx, ky] = at(keep), c = hand(G.TownArt.LOOKS.yangfeng.shirtColor || '#8a94a8');
      g.drawImage(c, kx - 8 + Math.round(2.4 * Math.sin(t * 3)), ky - 8);
      if (q.knife) { const k = clamp((t - q.knife.at - 0.3) / 0.4, 0, 1), [x, y] = at(q.knife.i); if (k > 0 && k < 1) { g.fillStyle = '#ffb030'; g.fillRect(Math.round(lerp(x, 175, k)), Math.round(lerp(y, 76, k) - 26 * Math.sin(k * 3.14)), 4, 5); } }
      g.drawImage(jar(Math.min(1, q.got / B.most(s))), 164, 78);
    },
  });

  // ---------- 还什么礼 ----------
  const WHY = [['她说过山路黑。可我就是卖灯的，送灯，像卖剩下的。', '自己扎一盏'], ['她口重。可我那坛，老周吃一口，喝了三碗水。', '自家的豆子，自己酿'], ['她什么都种得活。可她山上，什么都有。', '地里再收几格，挑好的留种']];
  P.define('grovegift', {
    title: '还什么礼', cls: 'scene-sheet',
    sub: () => (K.of(G.state) ? '没送出去以前，随时能改主意' : '农事本上想了三样，都划掉了'),
    render: () => {
      const s = G.state, mine = K.of(s);
      return `<div class="note">「她挑不出来的，你替她挑。」</div>${K.LIST.map((q, i) => `<div class="row grove-gift${q === mine ? ' focus' : ''}"><span>${ico(q.icon, 'l')}</span>
        <div><div class="name">${esc(q.name)}${q === mine ? '<span class="lv">就它了</span>' : ''}</div><div class="desc grove-note">${G.UI.phrases(WHY[i][0])}</div>
          <div class="needs">${WHY[i][1]}${K.list(s, q).map((n) => `<span class="need ${n.have >= n.need ? 'ok' : 'lack'}">${ico(n.icon, 's')}${esc(n.name)} ${n.have}/${n.need}</span>`).join('')}</div></div>
        <div class="acts">${q === mine ? '' : `<button class="act go" data-a="ok" data-i="${i}">${mine ? '换这样' : '就这样'}</button>`}</div></div>`).join('')}`;
    },
    on: (a, d) => { if (a === 'ok' && K.choose(G.state, +d.i)) { play('paper'); P.close(); } },
  });

  /** 还礼还差的一样，眼下去哪儿弄；没处弄（钱不够、货郎没带来、在地里长着）就先不催。 */
  function hunt(s, it) {
    if (it === 'coins') return null;
    if (it === 'wood') return () => G.Sim.navigate(G.Sim.nearest('tree'));
    if (it === 'crop') return G.Farm.left(s) ? G.Farm.run : null;
    return G.Building.shopLeft(s, it) || G.FarmUI.can(s, it) ? () => P.seek(it) : null;
  }
  // 没别的事了，大按钮领着备礼；备齐以后领去坐车的那句，见 ui/side.js
  G.UI.asks.last.push((s) => {
    const q = !G.Town.at && K.lack(s).find((x) => hunt(s, x.it));
    return q ? { act: 'gift', label: `还礼 · ${q.name} ${q.have}/${q.need}`, go: () => hunt(s, q.it)() } : null;
  });

  // ---------- 什么事冒什么 ----------
  const on = G.Town.hear, float = (e, text, more) => R.float(e.x, e.y - 26, text, Object.assign({ color: '#fff6c8', dur: 2.4 }, more)), bits = (e, cols, n = 10, up = 6) => R.burst(e.x, e.y - up, n, cols, 44, 70, 0.6);
  const LEAF = ['#9bd467', '#69b453', '#d2f09a'], SNOW = ['#ffffff', '#a8c4e0', '#86a8cc'], HEART = ['#ff8a9a', '#ffd0d6', '#ffffff'], CHEW = ['#c8e07a', '#f4ead2', '#8fb84e'];
  on('grove:gift', (q) => G.UI.toast(`还礼：${q.name}。备齐了，隔天带来`, 'good'));
  on('panda:smell', (e) => { play('leaves', 0.9); float(e, '竹子后头，有动静……'); });
  on('panda:hold', (e) => { play('huff', 0.8); float(e, '它坐下来，抓住了一头'); });
  on('panda:pull', (e) => { play('tugged', 0.9, e.k); bits(e, LEAF, 4, 4); });
  on('panda:tumble', (e) => { play('flump'); bits(e, LEAF, 18); float(e, '骨碌——', { size: 12 }); });
  on('panda:flop', (e) => { play('flump'); float(e, '它往上头一躺。归它了'); });
  on('panda:give', (e) => { play('munch', 0.8); bits(e, HEART, 5); });
  on('panda:stare', (e) => { play('huff', 0.6); float(e, '它坐在那儿，看着你手里'); });
  on('panda:ate', (e) => { play('munch', 0.7); bits(e, e.first ? HEART : CHEW, 10); if (e.first && e.n <= G.Panda.NEED) R.float(e.x, e.y - 30, `${e.n}/${G.Panda.NEED}`, { icon: 'groveshoot', size: 12, color: '#ffd65a', dur: 2.2 }); });
  on('panda:gift', (e) => { play('found', 0.7); bits(e, HEART, 10); float(e, `${e.name}推了根大的出来`); });
  on('panda:pat', (e) => { play('warm', 0.6); bits(e, HEART, 6); });
  on('grove:shrug', (e) => { play('flump', 0.8); bits(e, SNOW, 26, 50); });
  on('bees:stir', (e) => { play('buzz'); float(e, '嗡——', { size: 14, dur: 1.1 }); });
  on('out:bump', () => { if (G.Town.at === 'grove') play('knock'); });
})(globalThis.G = globalThis.G || {});
