// 小游戏的窗口：头一段是底子（画笔、火花、开窗、手指），节庆台、游艺、新鲜事、大集的小窗都从这里拿；往下是掌勺和拉大鱼的界面。
(function (G) {
  'use strict';

  const A = (G.Arcade = {});
  const PAL = G.PAL, Px = G.Px, S = G.Sprites, FIRE = PAL.fire;
  const W = 150, H = 104;            // 掌勺画面的大小（逻辑像素）
  const GOLD = '#ffd342', GREEN = '#6fbf55';

  let clock = 0;                     // 动画用的时间
  let job = null;                    // 正开着的灶台小窗
  let tug = null;                    // 正拉着大鱼时盖在屏幕上的那一层

  // =====================================================================
  // 底子
  // =====================================================================

  /** 一套只画整数像素的画笔。get() 是现在画在哪张画布上（2d 上下文）。 */
  A.pens = (get) => {
    const rect = (x, y, w, h, col) => { const g = get(); g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    function oval(cx, cy, rx, ry, col) {
      const g = get();
      g.fillStyle = col;
      cx = Math.round(cx); cy = Math.round(cy);
      for (let y = -ry; y <= ry; y++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
        if (half > 0) g.fillRect(cx - half, cy + y, half * 2 + 1, 1);
      }
    }
    /** 刻度条的木框。 */
    function frame(x, y, w, h) {
      rect(x - 4, y - 4, w + 8, h + 8, PAL.line);
      rect(x - 3, y - 3, w + 6, h + 6, '#b07a48');
      rect(x - 3, y - 3, w + 6, 1, '#d7a468');
      rect(x - 1, y - 1, w + 2, h + 2, PAL.line);
    }
    /** 贴一张小图，k 是放大几倍。 */
    const put = (img, x, y, k) => get().drawImage(img, Math.round(x), Math.round(y), img.width * (k || 1), img.height * (k || 1));
    /** 一个人站着，脚底在 (x, y)；f 是走路的第几格。 */
    const person = (look, x, y, dir, f) => put(S.char(look)[dir || 'down'][f || 0], x - S.CHAR_AX, y - S.CHAR_AY);
    const dot = { p: (x, y, col) => { rect(x, y, 1, 1, col); return dot; } };
    /** 描了边的数字。 */
    function number(text, x, y, col) {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) G.Room.digits(dot, text, x + dx, y + dy, PAL.line);
      G.Room.digits(dot, text, x, y, col);
    }
    /** 示范用的手指；on 是按下去了。 */
    function finger(x, y, on) {
      if (on) { get().globalAlpha = 0.5; oval(x, y, 5, 3, '#ffffff'); get().globalAlpha = 1; }
      put(G.Icons.get('hand'), x - 4, y - 2 + (on ? 0 : -4));
    }
    /** 玩成了，成品亮相：放大着出来，漂亮的背后转着光。t 是出来几秒了。 */
    function trophy(img, grade, t, clock, fx) {
      const k = Math.min(1, t / 0.28), s = Math.round(48 * (0.6 + 0.4 * k)), y = 40 + Math.round(Math.sin(clock * 3) * 1.4);
      if (grade === 2) for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + clock * 0.7; for (let r = 24; r < 24 + 22 * k; r += 3) rect(75 + Math.cos(a) * r, 40 + Math.sin(a) * r * 0.8, 2, 2, r % 2 ? '#ffb84d' : '#ffe27a'); }
      oval(75, 67, 26, 4, 'rgba(43,34,51,0.42)');
      get().drawImage(img, 75 - s / 2, y - s / 2, s, s);
      if (grade === 2 && Math.random() < 0.25) fx.spark(40 + Math.random() * 70, 20 + Math.random() * 30, 1, ['#fff6c8', GOLD], 10, 4);
    }
    return { rect, oval, frame, put, person, number, finger, trophy };
  };
  /** 火花和热气：一张画面一份，每帧 draw 一次。 */
  A.sparks = (rect) => {
    const list = [], BEST = ['#fff6c8', GOLD, '#ff9a3c'], FINE = ['#c8f0a0', '#fff6c8'];
    return {
      /** 这一下得了几分：0 偏了，1 差一点，2 正好。 */
      hit(x, y, mark, up) { this.spark(x, y, [3, 8, 16][mark], [['#8a8496'], FINE, BEST][mark], [24, 44, 70][mark], up); },
      /** 玩成了：在成品跟前放一把。 */
      cheer(best) { this.spark(75, 44, best ? 34 : 14, best ? BEST : FINE, best ? 90 : 50, 40); },
      spark(x, y, n, cols, speed, up) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6);
          list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - (up || 20), g: 130, t: 0, dur: 0.4 + Math.random() * 0.4, col: cols[i % cols.length], s: Math.random() < 0.4 ? 2 : 1 });
        }
      },
      puff(x, y) { list.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -14 - Math.random() * 8, g: 0, t: 0, dur: 1 + Math.random() * 0.5, col: 'rgba(255,248,232,0.55)', s: 2 }); },
      draw(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.t += dt;
          if (p.t > p.dur) { list.splice(i, 1); continue; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          rect(p.x, p.y, p.s, p.s, p.col);
        }
      },
    };
  };
  /** 小窗的样子：上头是画面，底下（手机横着拿在右边）是字和按钮。cls 加在最外头，over 叠在画面上。 */
  A.html = (cls, over, h) => `<div class="wok ${cls}">
      <div class="wok-view"><canvas width="${W}" height="${h || H}"></canvas>${over || ''}<div class="wok-grade" aria-live="polite"></div></div>
      <div class="wok-side"><div class="wok-tip"></div><div class="wok-foot"></div></div></div>`;
  let win = null;                    // 正开着的小窗：{ cv, how }
  /**
   * 面板一打开，把这一局 to 挂上去（to.root 小窗，to.cv 画布），返回画布的 2d 上下文。
   * how：big 要用手指玩的，放大些；down、move 只认小窗里头的手指，up 在哪儿松手都算；fit 画面换了大小以后再做什么。
   */
  A.mount = (body, to, how) => {
    to.root = body.querySelector('.wok');
    to.cv = to.root.querySelector('canvas');
    win = { cv: to.cv, how };
    for (const k of ['down', 'move']) if (how[k]) body.parentElement.addEventListener('pointer' + k, how[k]);
    refit();
    const g = to.cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    return g;
  };
  /** 手指落在画面的哪儿（逻辑像素）；k 是屏幕上一个像素合这里几个。 */
  A.spot = (cv, e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, k: W / r.width }; };
  const live = () => !!win && win.cv.isConnected;
  const refit = () => { if (live()) { fit(win.cv, win.how.big); if (win.how.fit) win.how.fit(); } };
  /** 小窗里的画面（150×104）按整数倍放大，像素才整齐。big 是要用手指玩的，平板上放得更大。 */
  function fit(cv, big) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const flat = window.matchMedia('(orientation: landscape) and (max-height: 520px)').matches;
    const sheet = Math.min(window.innerWidth - 32, flat ? 640 : big ? 620 : 380);
    const room = flat ? sheet - 34 - 200 : sheet - 34, tall = flat ? window.innerHeight * 0.94 - 80 : window.innerHeight * (big ? 0.52 : 0.45);
    const k = Math.max(1, Math.floor(Math.min((room * dpr) / W, (tall * dpr) / H)));
    cv.style.width = (W * k) / dpr + 'px';
    cv.style.height = (H * k) / dpr + 'px';
  }

  // =====================================================================
  // 掌勺
  // =====================================================================

  let c = null;                      // 掌勺画布的 2d 上下文
  const { rect, oval, frame, trophy } = A.pens(() => c);

  let wall = null;
  /** 厨房：木板墙、调料架、挂着的勺铲、砖灶。 */
  function backdrop() {
    if (wall) return wall;
    const b = Px.brush(W, H);
    b.r(0, 0, W, 66, '#6a4636');
    for (let x = 0; x < W; x += 15) b.r(x, 0, 1, 66, '#553628').r(x + 1, 0, 1, 66, '#77513f');
    b.r(0, 0, W, 2, '#8a6048');
    b.r(6, 20, 36, 2, '#c08a52').r(6, 22, 36, 2, '#7a4c2c').r(10, 24, 2, 3, '#7a4c2c').r(36, 24, 2, 3, '#7a4c2c');
    b.r(9, 11, 7, 9, '#c8553d').r(9, 11, 2, 9, '#e07a62').r(8, 9, 9, 2, '#f2d9a8');
    b.r(20, 13, 6, 7, '#8fc0b0').r(20, 13, 2, 7, '#bfe0d4').r(20, 12, 6, 1, '#fff8e8');
    b.r(30, 10, 8, 10, '#e0b050').r(30, 10, 2, 10, '#f4d080').r(31, 8, 6, 2, '#9a6a36');
    b.r(104, 5, 40, 2, '#3f2a30');
    b.r(111, 7, 1, 13, '#c9c4d0').ell(111, 23, 4, 3, '#c9c4d0').ell(111, 22, 3, 1, '#8a8496');
    b.r(124, 7, 1, 12, '#c9c4d0').r(121, 19, 7, 8, '#c9c4d0').r(122, 20, 1, 6, '#8a8496').r(126, 20, 1, 6, '#8a8496');
    b.r(137, 7, 1, 11, '#c08a52').ell(137, 22, 4, 4, '#c08a52').ell(136, 21, 2, 2, '#dcae78');
    b.r(0, 64, W, 1, PAL.line).r(0, 65, W, 4, '#d89a68').r(0, 69, W, H - 69, '#9a4f3a');
    for (let y = 69, k = 0; y < H; y += 7, k++) {
      b.r(0, y + 6, W, 1, '#743628');
      for (let x = k % 2 ? 0 : 9; x < W; x += 18) b.r(x, y, 1, 6, '#743628').r(x + 1, y, 1, 5, '#b0664e');
    }
    wall = b.c;
    return wall;
  }

  function flames(cx, y, half, power) {
    for (let x = -half; x <= half; x += 5) {
      const h = Math.max(2, Math.round((6 + 3 * Math.sin(clock * 11 + x * 1.9) + 2 * Math.sin(clock * 17 + x)) * power * (1 - 0.35 * Math.abs(x) / half)));
      rect(cx + x - 2, y - h, 5, h, FIRE[3]);
      rect(cx + x - 1, y - Math.round(h * 0.7), 3, Math.round(h * 0.7), FIRE[2]);
      rect(cx + x, y - Math.round(h * 0.4), 1, Math.round(h * 0.4), FIRE[0]);
    }
  }
  function pan(x, y) {
    rect(x + 33, y - 2, 34, 6, PAL.line); rect(x + 34, y - 1, 32, 4, '#a8703f'); rect(x + 34, y - 1, 32, 1, '#d7a468');
    oval(x, y + 4, 38, 9, PAL.line); oval(x, y + 3, 37, 8, '#3a3442');
    oval(x, y, 38, 10, PAL.line); oval(x, y, 37, 9, '#6f697c'); oval(x, y, 34, 7, '#2f2a36'); oval(x - 3, y + 1, 24, 4, '#54443c');
  }
  function pot(x, y, soup) {
    oval(x, y + 19, 32, 8, PAL.line); rect(x - 33, y, 67, 19, PAL.line);
    for (const s of [-1, 1]) { rect(x + s * 35 - 4, y + 4, 9, 7, PAL.line); rect(x + s * 35 - 3, y + 5, 7, 5, '#8a5a3c'); }
    rect(x - 32, y, 65, 19, '#8a5a3c'); oval(x, y + 18, 31, 7, '#8a5a3c');
    rect(x - 28, y + 5, 4, 13, '#b07a50'); rect(x - 22, y + 7, 2, 12, '#a06c46');
    oval(x, y, 34, 9, PAL.line); oval(x, y, 33, 8, '#b98558'); oval(x, y, 29, 6, PAL.line); oval(x, y, 28, 5, soup);
  }

  const puff = (x, y) => job.fx.puff(x, y);

  // ---------- 三种手法的画面 ----------
  const SOUP = {
    clam_soup: '#d8e8ee', carp_soup: '#fff6e0', crucian_soup: '#e6ecc0', shrimp_congee: '#fff0e0', crab_congee: '#ffd98a',
    harbor_pot: '#f4b860', catfish_pot: '#c07a42', steamed_bass: '#e8f0d0', trout_feast: '#ffe08a', lobster_congee: '#ffd0b0',
    osmanthus_cake: '#fff0b0', winter_pot: '#ffd8a0', qingtuan: '#c8e8b0', leaf_carp: '#dcecc0', dumplings: '#f4f0e4', tangyuan: '#fff4e0', zongzi: '#dce8c0',
  };
  const big = {};
  /** 放大一倍的食材；done 为真时煎出了焦黄的纹路。 */
  function slab(id, done) {
    const key = id + (done ? ':1' : ':0');
    if (big[key]) return big[key];
    const out = Px.scale(G.Icons.get(id), 2);
    if (done) {
      const g = out.getContext('2d');
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(176,92,24,0.38)'; g.fillRect(0, 0, 32, 32);
      g.fillStyle = 'rgba(84,40,20,0.75)';
      for (let i = -32; i < 32; i += 9) for (let k = 0; k < 32; k += 2) g.fillRect(i + k, k, 2, 2);
    }
    return (big[key] = out);
  }

  const PAN = 47;                                 // 锅沿的高度
  const BAR = { x: 13, y: 86, w: 124, h: 9 };
  function drawHeat(j) {
    const g = j.g, k = Math.min(1, j.hitT / 0.42);
    const up = j.hits ? Math.sin(Math.PI * k) : 0;
    flames(72, 66, 22, 1.2 + up * 0.6);
    pan(72, PAN - Math.round(up * 3));
    const from = j.hits % 2 ? 1 : -1, sy = j.hits ? from + (-2 * from) * k : 1;      // 翻过来：先变扁，再现出另一面
    const main = slab(j.items[0], j.hits > (k < 0.5 ? 1 : 0));
    c.save();
    c.translate(72, PAN - 5 - Math.round(up * 26));
    c.scale(1, Math.abs(sy) < 0.12 ? 0.12 : sy);
    c.drawImage(main, -16, -16);
    c.restore();
    j.bits.slice(1).forEach((id, i) => c.drawImage(G.Icons.get(id), 42 + (i % 2) * 44, PAN - 11 + (i % 3) * 2 - Math.round(up * (12 + i * 3)), 14, 14));
    if (j.phase === 'pick') return;
    frame(BAR.x, BAR.y, BAR.w, BAR.h);
    const at = (u) => BAR.x + G.clamp(u, 0, 1) * BAR.w;
    rect(BAR.x, BAR.y, BAR.w, BAR.h, '#7fa8bc');
    rect(at(g.center), BAR.y, BAR.x + BAR.w - at(g.center), BAR.h, '#6b3a34');
    rect(at(g.center - g.green), BAR.y, at(g.center + g.green) - at(g.center - g.green), BAR.h, GREEN);
    rect(at(g.center - g.gold), BAR.y, at(g.center + g.gold) - at(g.center - g.gold), BAR.h, GOLD);
    rect(at(g.center - g.gold), BAR.y, at(g.center + g.gold) - at(g.center - g.gold), 2, '#fff2a0');
    const x = Math.round(at(g.u));
    rect(x - 2, BAR.y - 5, 5, BAR.h + 10, PAL.line); rect(x - 1, BAR.y - 4, 3, BAR.h + 8, '#ffffff');
  }

  const LANE = { x: 38, v: 72, y: 91 };      // 判定的位置，火星滑过来有多快（像素/秒）
  function drawToss(j) {
    const g = j.g, k = Math.min(1, j.hitT / 0.46);
    const up = j.hits ? Math.sin(Math.PI * k) : 0;
    flames(72, 66, 22, 1.1 + up * 0.9);
    pan(72 + Math.round(Math.sin(k * Math.PI * 2) * (j.hits ? 2 : 0)), PAN - Math.round(up * 4));
    j.bits.forEach((id, i) => {
      const n = j.bits.length, x = 72 + (i - (n - 1) / 2) * (44 / Math.max(2, n)) - 8;
      const lift = Math.sin(Math.PI * Math.min(1, k * (1 + (i % 3) * 0.12))) * (j.hits ? 20 + (i % 3) * 8 : 0);
      c.drawImage(G.Icons.get(id), Math.round(x + Math.sin(i * 2 + k * 4) * up * 5), Math.round(PAN - 10 + (i % 2) * 3 - Math.max(0, lift)));
    });
    if (j.phase === 'pick') return;
    frame(BAR.x, BAR.y, BAR.w, BAR.h);
    rect(BAR.x, BAR.y, BAR.w, BAR.h, '#4a3444');
    rect(LANE.x - g.green * LANE.v, BAR.y, g.green * 2 * LANE.v, BAR.h, GREEN);
    rect(LANE.x - g.gold * LANE.v, BAR.y, g.gold * 2 * LANE.v, BAR.h, GOLD);
    const flashing = j.hits && j.hitT < 0.16;
    if (flashing) rect(LANE.x - 7, BAR.y - 3, 14, BAR.h + 6, ['#8a8496', '#c8f0a0', '#ffffff'][j.last]);
    for (let i = g.marks.length; i < g.beats.length; i++) {
      const x = LANE.x + (g.beats[i] - g.t) * LANE.v;
      if (x > BAR.x + BAR.w - 5 || x < BAR.x + 4) continue;
      oval(x, LANE.y - 1, 5, 5, PAL.line); oval(x, LANE.y - 1, 4, 4, FIRE[3]); oval(x, LANE.y - 1, 2, 2, FIRE[0]);
    }
  }

  function drawStew(j) {
    const g = j.g;
    const playing = j.phase === 'play';
    j.fire += ((playing && g.hold ? 1.7 : 0.55) - j.fire) * 0.16;
    flames(58, 66, 24, j.fire);
    pot(58, 36, SOUP[j.id] || '#ffe6b0');
    j.bits.slice(0, 4).forEach((id, i) => {
      const x = 58 + (i - 1.5) * 12, bob = Math.sin(clock * (2 + j.fire * 3) + i * 1.8) * (0.6 + j.fire);
      c.drawImage(G.Icons.get(id), 0, 0, 16, 11, Math.round(x - 8), Math.round(28 + bob), 16, 11);
    });
    if (Math.random() < 0.12 * j.fire) puff(40 + Math.random() * 36, 30);
    if (Math.random() < 0.3 * j.fire) { const x = 36 + Math.random() * 44; oval(x, 36, 2, 1, '#ffffff'); }
    if (j.phase === 'pick') return;
    // 右边：火候。绿框慢慢飘，火苗要待在框里
    const x = 124, y0 = 10, h = 62, w = 12, at = (v) => y0 + (1 - G.clamp(v, 0, 1)) * h;
    frame(x, y0, w, h);
    rect(x, y0, w, h, '#c8503a'); rect(x, y0 + h * 0.3, w, h * 0.4, '#d8903a'); rect(x, y0 + h * 0.7, w, h * 0.3, '#5a8ab0');
    const top = at(g.center + g.band), bot = at(g.center - g.band);
    rect(x, top, w, bot - top, g.ok ? '#9be070' : GREEN);
    rect(x, top, w, 1, '#e4ffd0'); rect(x, bot - 1, w, 1, '#3f7e34');
    const y = Math.round(at(g.v));
    rect(x - 5, y - 2, w + 10, 5, PAL.line); rect(x - 4, y - 1, w + 8, 3, g.ok ? '#ffffff' : '#ffd0b0');
    // 下面：入味了多少，两道线是「不错」和「完美」
    const bw = 100, by = BAR.y, S = G.Wok.STEW;
    frame(BAR.x, by, bw, BAR.h);
    rect(BAR.x, by, bw, BAR.h, '#4a3444');
    rect(BAR.x, by, bw * Math.min(1, g.frac), BAR.h, g.frac >= S.perfect ? GOLD : g.frac >= S.good ? GREEN : '#d8903a');
    rect(BAR.x + bw * S.good, by, 1, BAR.h, '#c8f0a0'); rect(BAR.x + bw * S.perfect - 1, by, 2, BAR.h, '#fff2a0');
    rect(BAR.x, by + BAR.h - 2, bw * Math.max(0, 1 - g.t / g.dur), 2, '#ffffff');
  }

  // ---------- 掌勺小窗 ----------
  const HOW = {
    heat: ['翻面', '指针扫进金色，点一下。一共两回。'],
    toss: ['颠勺', '火星滑进金框，点一下。连着四拍。'],
    stew: ['看火', '按住加火，松手降温，白线别出绿框。'],
  };
  const GRADE = [['有点糊', '能卖，下回踩准一点'], ['不错', '香喷喷出锅'], ['完美！', '每份卖贵三成']];
  /** 练到熟手、拿手、招牌有什么好处。 */
  const better = (id, level) => ['', `以后每锅多得 ${G.serves(id)} 份`, '来挑一条路子', '摆上出餐台，客人多来 8%'][level];

  const q = (sel) => job.root.querySelector(sel);
  const styleOf = (id) => G.RECIPES[id].style;

  function pips() {
    const g = job.g, node = q('.pips');
    if (!node) return;
    if (g.style === 'stew') {
      const p = Math.round(Math.min(1, g.frac) * 100);
      node.innerHTML = `<b class="${g.frac >= G.Wok.STEW.perfect ? 'm2' : ''}">入味 ${p}%</b>`;
      return;
    }
    const total = g.style === 'heat' ? 2 : g.beats.length;
    let h = '';
    for (let i = 0; i < total; i++) h += `<i class="${i < g.marks.length ? 'm' + g.marks[i] : ''}">${i < g.marks.length ? ['×', '✓', '★'][g.marks[i]] : ''}</i>`;
    node.innerHTML = h;
  }

  /** 换到新的一步：选份数 pick → 掌勺 play → 出锅 done。当场比的（j.to，见 'wok'）只做一份。 */
  function show() {
    const s = G.state, j = job, r = G.RECIPES[j.id];
    j.root.className = 'wok at-' + j.phase;
    const tip = q('.wok-tip'), foot = q('.wok-foot'), grade = q('.wok-grade');
    grade.textContent = '';
    if (j.phase === 'pick' && j.to) {
      tip.innerHTML = `<b>${HOW[r.style][0]}</b>${G.UI.phrases(HOW[r.style][1])}`;
      foot.innerHTML = '<button class="act go" data-a="go">下锅</button>';
    } else if (j.phase === 'pick') {
      const own = !!G.Tale.night, slow = own ? 0 : Math.min(j.n, G.Cooking.maxCookable(s, j.id));      // 阿舟那碗得亲手做
      const each = +(r.time / (G.stoveDef(s).speed * (G.has(s, 'ember') ? 1.25 : 1))).toFixed(1);
      const k = G.serves(j.id), spare = j.n * k - j.asked;
      q('.wok-count b').textContent = j.n * k + ' 份';
      q('[data-a=less]').disabled = j.n <= 1;
      q('[data-a=more]').disabled = j.n >= j.max;
      tip.innerHTML = `<b>${j.asked ? `${j.asked} 桌点了${spare > 0 ? `，多做 ${spare} 份备着` : ''}` : HOW[r.style][0]}</b>${G.UI.phrases(HOW[r.style][1])}`;
      foot.innerHTML = `<button class="act alt" data-a="slow" ${slow ? '' : 'disabled'}>慢煮${slow ? ' ×' + slow * k : ''}<small>${slow ? `不用看着，${each} 秒${k > 1 ? ` ${k} 份` : '一份'}` : own ? '这碗要亲手做' : '灶眼排满了'}</small></button>
        <button class="act go" data-a="go">下锅<small>掌勺，马上出锅</small></button>`;
    } else if (j.phase === 'play') {
      tip.innerHTML = `<span>${G.UI.phrases(HOW[r.style][1])}</span>`;
      foot.innerHTML = '<div class="pips"></div>';
      pips();
    } else if (j.to) {
      grade.className = 'wok-grade g' + j.g.grade;
      grade.textContent = GRADE[j.g.grade][0];
      tip.innerHTML = `<b>${G.UI.esc(r.name)}</b>`;
      foot.innerHTML = '<button class="act go" data-a="done">端上去</button>';
    } else {
      const g = GRADE[j.g.grade], more = G.Cooking.wokMax(s, j.id) > 0;
      const next = G.Orders.next(s), ready = G.Restaurant.waiting().length;      // 还有单就接着做，做好的一起端
      grade.className = 'wok-grade g' + j.g.grade;
      grade.textContent = g[0];
      const c = j.out.craft;
      tip.innerHTML = `<b>${G.UI.esc(r.name)} ×${j.out.n + j.out.extra}</b>${j.out.extra ? `白得 ${j.out.extra} 份。` : ''}${g[1]}
        ${c.up ? `<div class="craft-up">练成「${G.Craft.NAMES[c.level]}」了！${better(j.id, c.level)}</div>` : ''}<div class="gain"><em>+${c.gain}</em>${G.Panels.craftHtml(s, j.id) || '<div class="craft"><span>手艺到顶了</span></div>'}</div>`;
      foot.innerHTML = G.Craft.pending(s) === j.id ? '<button class="act go" data-a="forte">选条路子</button>'
        : `${next ? `<button class="act alt" data-a="next">下一单<small>${G.UI.esc(G.RECIPES[next.id].name)}</small></button>`
          : `<button class="act alt" data-a="${more ? 'again' : 'menu'}">${more ? '再来一锅' : '换道菜'}</button>`}
        <button class="act go" data-a="${ready ? 'serve' : 'done'}">${ready ? `端菜去<small>${ready} 桌等着</small>` : '好了'}</button>`;
    }
  }

  function begin() {
    const s = G.state, j = job;
    if (!j.to) j.max = G.Cooking.wokMax(s, j.id);
    j.n = Math.min(j.n, j.max);
    if (j.n < 1) { G.Panels.open('cook'); return; }
    j.g = G.Wok.start(styleOf(j.id), G.Cooking.wokOpts(s));
    Object.assign(j, { phase: 'play', hits: 0, hitT: 9, last: 0, out: null, doneT: 0, hiss: 0 });
    j.bits = spread(j);
    show();
  }
  /** 锅里摆几样：按份数多放几块，最多六块。 */
  function spread(j) {
    const needs = G.RECIPES[j.id].needs, out = [];
    for (let i = 0; i < Math.max(1, j.n); i++) for (const it of j.items) for (let k = 0; k < needs[it] && out.length < 6; k++) if (i === 0 || k < 1) out.push(it);
    return out;
  }

  function finish() {
    const j = job;
    j.out = j.to ? { n: 1, extra: 0, grade: j.g.grade } : G.Cooking.wok(G.state, j.id, j.n, j.g.grade);
    if (!j.out) { G.Panels.open('cook'); return; }
    j.g.grade = j.out.grade;                       // 抽到神来之锅，手生也算完美
    j.phase = 'done';
    j.doneT = 0;
    if (j.g.grade) j.fx.cheer(j.g.grade === 2);
    if (j.to) G.Audio.play(['burnt', 'good', 'perfect'][j.g.grade]);      // 平常这一声由 cook:wok 去响
    show();
  }

  /** 按下：不管点在小窗哪里都算。 */
  function press() {
    if (!job || job.phase !== 'play') return;
    const g = job.g, before = g.marks.length;
    G.Wok.press(g);
    if (g.marks.length > before) mark(g.marks[before]);
  }
  function release() { if (job && job.phase === 'play') G.Wok.release(job.g); }
  function mark(m) {
    job.hits++; job.hitT = 0; job.last = m;
    job.fx.hit(72, PAN - 5, m, 26);
    G.bus.emit('wok:hit', { mark: m });
    pips();
  }

  /** 平常是在自家灶上做：{ id }。别处要她当场做一份，给 { id, to }：料是那边先收了的，做完（或者没做就关了，算 0）叫 to(成色 0–2)，怎么算归那边。 */
  G.Panels.define('wok', {
    title: (arg) => G.RECIPES[arg.id].name,
    sub: (arg) => {
      if (arg.to) return '就这一份';
      const s = G.state, k = G.serves(arg.id), more = G.Craft.extra(s, arg.id) * k;
      return `一份 ${G.menuPrice(s, arg.id)} 金币${k > 1 ? ` · 一份料出 ${k} 份` : ''}${more ? ` · 每锅多得 ${more} 份` : ''}`;
    },
    dialog: true,
    cls: 'wok-sheet',
    locked: () => !!job && job.phase === 'play',        // 下了锅就得做完
    render: (arg) => A.html('', arg.to ? '' : '<div class="wok-count"><button data-a="less" aria-label="少做一份">−</button><b></b><button data-a="more" aria-label="多做一份">+</button></div>'),
    onOpen: (body, arg) => {
      const { asked, n, max } = arg.to ? { asked: 0, n: 1, max: 1 } : G.Orders.batch(G.state, arg.id);
      job = { id: arg.id, to: arg.to, items: Object.keys(G.RECIPES[arg.id].needs), asked, max, n, phase: 'pick', fx: A.sparks(rect), fire: 0.5, hits: 0, hitT: 9, last: 0, doneT: 0, hiss: 0, g: null };
      job.bits = spread(job);
      c = A.mount(body, job, { down: (e) => { if (!e.button) press(); }, up: release });
      show();
    },
    onClose: () => { const { to, g } = job; job = null; if (to) setTimeout(() => to(g && g.done ? g.grade : 0), 0); },
    on: (a) => {
      const j = job, s = G.state;
      if (!j || j.phase === 'play' || (j.phase === 'done' && j.doneT < 0.45)) return;      // 手还没停下来，先不认
      if (a === 'less' || a === 'more') { j.n = G.clamp(j.n + (a === 'more' ? 1 : -1), 1, j.max); j.bits = spread(j); show(); }
      else if (a === 'go' || a === 'again') { if (a === 'again') j.n = Math.max(j.n, 1); begin(); }
      else if (a === 'next') G.Panels.open('wok', { id: (G.Orders.next(s) || j).id });
      else if (a === 'serve') { G.Panels.close(); G.Sim.serveAll(); }
      else if (a === 'slow') { const n = G.Cooking.enqueue(s, j.id, j.n); G.Panels.open('cook', { note: `慢煮着 ${G.RECIPES[j.id].name} ×${n * G.serves(j.id)}` }); }
      else if (a === 'menu') G.Panels.open('cook');
      else if (a === 'forte') G.Panels.open('forte', j.id);
      else G.Panels.close();
    },
  });

  function stepWok(dt) {
    const j = job;
    j.hitT += dt;
    if (j.phase === 'play') {
      const g = j.g, before = g.marks.length;
      G.Wok.update(g, dt);
      if (g.marks.length > before) { G.bus.emit('wok:hit', { mark: 0 }); pips(); }      // 错过了一下
      if (g.style === 'stew') pips();
      j.hiss -= dt;
      if (j.hiss <= 0) { j.hiss = 0.5; G.bus.emit('wok:hiss', { hot: g.style !== 'stew' || g.hold }); }
      if (g.done) finish();
      if (!job) return;
    } else j.doneT += dt;
    c.drawImage(backdrop(), 0, 0);
    if (j.phase === 'done') { trophy(G.Icons.get(j.id), j.g.grade, j.doneT, clock, j.fx); if (Math.random() < 0.1) puff(60 + Math.random() * 30, 22); }      // 出锅了，冒着热气
    else ({ heat: drawHeat, toss: drawToss, stew: drawStew })[styleOf(j.id)](j);
    j.fx.draw(dt);
  }

  // =====================================================================
  // 拉大鱼
  // =====================================================================

  const CUE = {
    wait: ['按住屏幕，往回拉！', 'go'],
    calm: ['按住！', 'go'],
    warn: ['它要发力了…', 'warn'],
    surge: ['松手！', 'stop'],
  };
  function openTug(f) {
    const name = G.FISH[f.sp].name;
    const node = G.UI.node(`<div class="tug"><div class="tug-box">
      <div class="tug-name">${G.Icons.img(f.sp, 'l')}<span>大${G.UI.esc(name)}！</span></div>
      <div class="tug-cue"></div>
      <div class="tug-line"><span>拉近</span><div class="bar green"><i></i></div></div>
      <div class="tug-line rope"><span>绳子</span><div class="bar"><i></i></div></div>
    </div></div>`);
    const down = new Set();
    const set = (e, on) => { e.preventDefault(); if (on) down.add(e.pointerId); else down.delete(e.pointerId); G.Fight.hold = down.size > 0; };
    node.addEventListener('pointerdown', (e) => { try { node.setPointerCapture(e.pointerId); } catch (err) { /* 不要紧 */ } set(e, true); });
    for (const evt of ['pointerup', 'pointercancel']) node.addEventListener(evt, (e) => set(e, false));
    node.addEventListener('contextmenu', (e) => e.preventDefault());
    const [pull, rope] = node.querySelectorAll('.bar i');
    tug = { node, cue: node.querySelector('.tug-cue'), pull, rope, phase: '', reel: 0 };
    document.getElementById('layer').appendChild(node);
    document.getElementById('app').classList.add('tugging');
  }
  function closeTug() {
    tug.node.remove();
    tug = null;
    document.getElementById('app').classList.remove('tugging');
  }
  function stepTug(dt) {
    const f = G.Fight.cur;
    if (!f) { if (tug) closeTug(); return; }
    if (!tug) openTug(f);
    const phase = f.begun ? f.phase : 'wait';
    if (phase !== tug.phase) {
      tug.phase = phase;
      tug.cue.textContent = CUE[phase][0];
      tug.node.className = 'tug ' + CUE[phase][1];
      G.bus.emit('fight:phase', { phase });
    }
    tug.pull.style.width = G.clamp(f.pull, 0, 100) + '%';
    tug.rope.style.width = G.clamp(f.tension, 0, 100) + '%';
    tug.rope.style.background = f.tension > 75 ? '#e2483a' : f.tension > 45 ? '#f0a030' : '';
    tug.node.classList.toggle('tight', f.tension > 75);
    if (G.Fight.hold) {
      tug.reel -= dt;
      if (tug.reel <= 0) { tug.reel = 0.13; G.bus.emit('fight:reel', { tension: f.tension }); }
    }
  }

  // ---------- 每帧与键盘 ----------
  /** 每帧调用（面板开着、世界停着的时候也要走）。 */
  A.update = (dt) => {
    clock += dt;
    if (job) stepWok(dt);
    stepTug(dt);
  };

  /** 正开着的灶台小窗（测试用）。 */
  A.current = () => job;

  A.init = () => {
    G.Render.onResize(refit);
    for (const evt of ['pointerup', 'pointercancel']) window.addEventListener(evt, (e) => { if (live() && win.how.up) win.how.up(e); });
    window.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (G.Fight.cur) { G.Fight.hold = true; e.preventDefault(); return; }
      if (!job || e.repeat) { if (job) e.preventDefault(); return; }
      if (job.phase === 'play') { press(); e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (G.Fight.cur) { G.Fight.hold = false; e.preventDefault(); }
      if (job && job.phase === 'play') { release(); e.preventDefault(); }
    });
    window.addEventListener('blur', () => { if (G.Fight.cur) G.Fight.hold = false; release(); });
  };
})(globalThis.G = globalThis.G || {});
