// 游艺的小窗：套圈、捞金鱼、赛螃蟹，镇上的赛骆驼、滑雪橇。规则在 play.js，彩头的账在 bazaar.js，这里只管画，接住手指和键盘。
// 先看一眼怎么玩（intro，里头有人在示范）→ 玩（play）→ 结账（done）。
(function (G) {
  'use strict';

  const V = (G.PlayUI = {});
  const R = G.Play, Z = G.Bazaar, Y = G.PlayArt, A = G.BazaarArt, PAL = G.PAL, Px = G.Px;
  const W = R.W, H = R.H, TAU = Math.PI * 2;
  const GOLD = '#ffd342', DARK = '#4a3444';
  const ico = (n, k) => G.Icons.img(n, k);

  let c = null, clock = 0, job = null;           // job 是正开着的小窗
  V.demo = false;                                // 正在走示范那一局：声音先别响
  const { rect, oval } = G.Arcade.pens(() => c);
  const busy = () => !!job && job.phase === 'play' && !job.quit;
  const q = (sel) => job.root.querySelector(sel);
  const put = (img, x, y) => c.drawImage(img, Math.round(x), Math.round(y));
  const flip = (img) => img.flip || (img.flip = Px.flipX(img));
  const pixel = { p: (x, y, col) => { rect(x, y, 1, 1, col); return pixel; } };
  /** 描了边的数字。 */
  function number(text, x, y, col) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) G.Room.digits(pixel, text, x + dx, y + dy, PAL.line);
    G.Room.digits(pixel, text, x, y, col);
  }
  /** 往上飘的「+几」。 */
  function pops(j, dt) {
    for (const p of j.pops) { p.t += dt; if (p.t < 1.1) number('+' + p.n, p.x - 4, p.y - 6 - p.t * 14, p.n > 3 ? GOLD : '#fff8e8'); }
    j.pops = j.pops.filter((p) => p.t < 1.1);
  }
  /** 示范用的手指。 */
  function finger(x, y, down) { put(G.Icons.get('hand'), x - 4, y - 2 + (down ? 0 : -4)); if (down) { c.globalAlpha = 0.5; oval(x, y, 5, 3, '#ffffff'); c.globalAlpha = 1; put(G.Icons.get('hand'), x - 4, y - 2); } }

  // ---------- 套圈 ----------

  const ringAt = (i, x, y, half) => put(Y.ring(i, half), x - 10, y - 6);
  function drawToss(j, g) {
    put(Y.mat(), 0, 0);
    for (const m of j.missed) { ringAt(m.i, m.x, m.y, 'back'); ringAt(m.i, m.x, m.y, 'front'); }
    for (const p of g.pegs.slice().sort((a, b) => a.y - b.y)) {
      const walk = p.kind === 'goose' && !p.gone, art = A.peg(p.kind, walk ? Math.floor(clock * 6) % 2 : 0), img = p.dir < 0 ? flip(art) : art;
      const hop = p.gone ? Math.max(0, 1 - (g.t - p.at) * 4) * 5 * Math.abs(Math.sin((g.t - p.at) * 14)) : 0;
      oval(p.x, p.y + 2, img.width / 2 - 2, 2, 'rgba(58,36,52,0.28)');
      if (p.gone) ringAt(p.ring, p.x, p.y + 1, 'back');
      put(img, p.x - img.width / 2, p.y + 3 - img.height - hop);
      if (p.gone) ringAt(p.ring, p.x, p.y + 1, 'front');
    }
    const r = g.ring, i = 5 - g.left;
    // 剩下的圈码在右下角
    for (let k = 0; k < g.left - (r || j.hold ? 0 : 1); k++) { ringAt(i + k + (r || j.hold ? 0 : 1), 134, 99 - k * 3, 'back'); ringAt(i + k + (r || j.hold ? 0 : 1), 134, 99 - k * 3, 'front'); }
    if (r) {
      oval(r.x, r.y + 1, 7, 2, 'rgba(58,36,52,0.3)');
      const tilt = Math.sin(r.t * 16) * 1.5;
      ringAt(i - 1, r.x, r.y - r.h + tilt, 'back'); ringAt(i - 1, r.x, r.y - r.h + tilt, 'front');
    } else if (g.left && !g.done) {
      const h = j.hold, n = h ? Math.hypot(h.dx, h.dy) : 0, k = n > R.RULES.toss.far ? R.RULES.toss.far / n : 1, x = g.from.x + (h ? h.dx * k * 0.35 : 0), y = g.from.y + (h ? h.dy * k * 0.12 : 0);
      if (h && n >= R.RULES.toss.near) {
        const to = R.aim(g, h.dx, h.dy);
        for (let s = 1; s <= 9; s++) { const u = s / 18, px = G.lerp(x, to.x, u), py = G.lerp(y, to.y, u) - 34 * 4 * u * (1 - u); rect(px - 1, py - 1, 3, 3, DARK); rect(px, py, 1, 1, s % 2 ? '#fff8e8' : GOLD); }      // 只画前半段，落点要靠手感
        const w = 30 * n * k / R.RULES.toss.far; rect(g.from.x - 17, 100, 34, 3, DARK); rect(g.from.x - 15, 101, w, 1, w > 26 ? '#ff8a3a' : GOLD);
      }
      const bob = h ? 0 : Math.round(Math.sin(clock * 4));
      ringAt(i, x, y - 4 + bob, 'back'); ringAt(i, x, y - 4 + bob, 'front');
    }
  }

  // ---------- 捞金鱼 ----------

  function drawScoop(j, g) {
    put(Y.pond(), 0, 0);
    for (let i = 0; i < 7; i++) { const u = (clock * 0.12 + i / 7) % 1, x = 18 + ((i * 53) % 100) + Math.sin(clock + i) * 3; c.globalAlpha = 0.5 * Math.sin(Math.PI * u); rect(x, 28 + ((i * 29) % 52), 8, 1, '#ffffff'); }
    c.globalAlpha = 1;
    for (const f of g.fish.slice().sort((a, b) => a.y - b.y)) {
      const art = A.goldfish(f.kind, Math.floor(clock * (f.dash ? 12 : 5) + f.x) % 2), img = Math.cos(f.a) < 0 ? flip(art) : art;
      oval(f.x, f.y + 7, 7, 2, 'rgba(20,60,90,0.25)');
      put(img, f.x - img.width / 2, f.y - img.height / 2);
    }
    const k = Math.min(4, Math.floor(g.wet * 5));
    if (g.torn != null && g.t - g.torn < 0.5) put(Y.net(5), g.x - 15, g.y - 15);
    else if (!g.done) {
      if (g.down) { const u = (g.t * 1.4) % 1; c.globalAlpha = 0.6 * (1 - u); ellipse(g.x, g.y, 14 + u * 9, 14 + u * 9, '#ffffff'); c.globalAlpha = 1; put(Y.net(k), g.x - 15, g.y - 15); }
      else { oval(g.x + 2, g.y + 5, 12, 11, 'rgba(20,60,90,0.18)'); put(Y.net(k), g.x - 15, g.y - 19); }
    }
    // 上头：时间；左上角：还剩几张网
    const left = 1 - g.t / R.RULES.scoop.time;
    rect(44, 3, 62, 5, DARK); rect(45, 4, 60 * left, 3, left < 0.25 ? '#ff6a4a' : '#8fd05a');
    for (let i = 0; i < g.nets; i++) { oval(12 + i * 12, 5, 4, 4, '#d8432f'); oval(12 + i * 12, 5, 3, 3, i === g.nets - 1 ? ['#fffcf4', '#f0f6f8', '#d8eaf0', '#b8d4de', '#98c0ce'][k] : '#fffcf4'); }
  }
  function ellipse(x, y, rx, ry, col) { for (let i = 0; i < 40; i++) rect(x + Math.cos(i * TAU / 40) * rx, y + Math.sin(i * TAU / 40) * ry, 1, 1, col); }

  // ---------- 赛跑 ----------

  function drawRun(j, g) {
    const o = Y.COURSE[g.id], px = o.px, far = g.d * px, ahead = (d) => (d - g.d) * px, lane = (l) => o.top + (l + 0.5) * o.size;
    const strip = Y.strip(g.id), off = Math.round(far) % 96, line = (d, a, b) => {
      const at = ahead(d);
      if (o.up) { const y = o.at - at; if (y > -8 && y < H + 8) for (let x = 0; x < o.size * g.lanes; x += 4) { rect(o.top + x, y, 4, 3, (x >> 2) % 2 ? a : b); rect(o.top + x, y + 3, 4, 3, (x >> 2) % 2 ? b : a); } }
      else { const x = o.at + at + 8; if (x > -8 && x < W + 8) for (let y = o.top; y < H; y += 4) { rect(x, y, 3, 4, (y >> 2) % 2 ? a : b); rect(x + 3, y, 3, 4, (y >> 2) % 2 ? b : a); } }
    };
    if (o.up) for (let y = off - 96; y < H; y += 96) put(strip, 0, y);
    else {
      const back = Y.far(g.id), slow = Math.round(far * 0.18) % 300;
      put(back, -slow, 0); put(back, 300 - slow, 0);
      for (let x = -off; x < W; x += 96) put(strip, x, 0);
    }
    line(0, '#fffaf0', '#e8d8b0'); line(g.goal, '#fffaf0', DARK);
    if (o.up) for (let i = Math.floor((g.d - 6) / 5); i < (g.d + 18) / 5; i++) for (const s of [0, 1]) { const y = o.at - ahead(i * 5 + s * 2.5), b = Y.block('sled', 0); put(b, s ? W - 13 : -9, y - b.height); }      // 两边的松树
    const all = [];
    const place = (img, d, l, extra) => { const at = ahead(d), x = o.up ? lane(l) : o.at + at, y = o.up ? o.at - at : lane(l); if (x > -24 && x < W + 24 && y > -20 && y < H + 24) all.push({ img, x, y, sort: o.up ? y : l, extra }); };
    for (const it of g.items) {
      if (it.done && it.kind === 'bait') continue;
      const v = Math.floor(G.hash2(Math.round(it.d * 10), it.lane) * 3), img = it.kind === 'bait' ? Y.bait(g.id) : Y.block(g.id, v);
      place(img, it.d, it.lane, it.kind === 'bait' ? { bob: Math.sin(clock * 6 + it.d) * 1.5 } : it.done ? { lean: 1 } : null);
    }
    const pace = Math.floor(clock * (g.t < R.RULES.run.wait ? 0 : 9));
    g.rivals.forEach((r, i) => place(Y.racer(g.id, i + 1, (pace + i) % 2), r.d, r.at));
    place(Y.racer(g.id, 0, g.slow ? 0 : pace % 2), g.d, g.at, { me: true });
    all.sort((a, b) => a.sort - b.sort || (a.extra && a.extra.me ? 1 : 0) - (b.extra && b.extra.me ? 1 : 0));
    for (const s of all) {
      const e = s.extra || {}, w = s.img.width, h = s.img.height, foot = o.up ? s.y : s.y + o.size / 2 - 3, shake = e.me && g.slow ? Math.round(Math.sin(clock * 50)) : 0;
      if (!e.lean) oval(s.x, foot, w / 2 - 2, 2, 'rgba(40,24,50,0.25)');
      if (e.me && g.boost) for (let i = 0; i < 5; i++) { const u = (clock * 5 + i * 0.37) % 1; if (o.up) rect(s.x - 8 + i * 4, foot + 2 + u * 12, 1, 5, '#ffffff'); else rect(s.x - 12 - u * 16, foot - 12 + i * 3, 7, 1, '#fff6c8'); }
      if (e.lean) { c.globalAlpha = 0.45; put(s.img, s.x - w / 2, foot - h + 2); c.globalAlpha = 1; } else put(s.img, s.x - w / 2 + shake, foot - h + 2 - (e.bob || 0));
      if (e.me) { const y = foot - h - 6 + Math.round(Math.sin(clock * 6)); rect(s.x - 3, y, 7, 1, DARK); rect(s.x - 2, y, 5, 2, GOLD); rect(s.x - 1, y + 2, 3, 1, GOLD); rect(s.x, y + 3, 1, 1, GOLD); }      // 头顶的小箭头：这个是自己
      if (e.me && g.slow) for (let i = 0; i < 3; i++) { const a = clock * 7 + i * TAU / 3; rect(s.x + Math.cos(a) * 9, foot - h + 2 + Math.sin(a) * 3, 2, 2, GOLD); }
    }
    // 上头：谁跑到哪了
    rect(29, 2, 92, 7, DARK); rect(30, 3, 90, 5, '#f7e9c4'); rect(30, 5, 90, 1, '#c9a361'); for (let i = 0; i < 4; i++) rect(118 + (i % 2), 3 + i, 1, 1, DARK);
    const dot = (d, col, big) => { const x = 31 + 86 * Math.min(1, d / g.goal); rect(x - 1, 2, big ? 5 : 4, big ? 7 : 6, DARK); rect(x, 3, big ? 3 : 2, big ? 5 : 4, col); };
    g.rivals.forEach((r, i) => dot(r.d, ['#e2483a', '#8b6fc0', '#5a86c8'][i]));
    dot(g.d, GOLD, true);
  }
  const DRAW = { toss: drawToss, scoop: drawScoop, run: drawRun };

  // ---------- 窗口里的字和按钮 ----------

  const PLACE = ['', '第一名', '第二名', '第三名', '第四名'], PEG = { clay: '泥人', vase: '瓷瓶', ingot: '元宝', goose: '大白鹅' };
  const chips = (list) => `<div class="pl-prize">${list.map(([img, n, name]) => `<span><img class="px" src="${img}" alt="${name}" draggable="false"><b>${n}</b></span>`).join('')}</div>`;
  const urls = {};
  const url = (k, fn) => urls[k] || (urls[k] = fn().toDataURL());
  /** 什么值几个彩头。 */
  function worth(id) {
    const kind = G.GAMES[id].kind;
    if (kind === 'toss') return chips([['clay', 1], ['vase', 2], ['ingot', 4], ['goose', 6]].map(([k, n]) => [url('peg' + k, () => A.peg(k)), n, PEG[k]]));
    if (kind === 'scoop') return chips(R.FISH.map((k) => [url('fish' + k, () => A.goldfish(k, 0)), G.GOLDFISH[k].v, G.GOLDFISH[k].name]));
    return `<div class="pl-prize">${R.RULES.run.prize.map((n, i) => `<span>${PLACE[i + 1]}<b>${n}</b></span>`).join('')}</div>`;
  }
  const token = (n) => `<span class="tok">${ico('token', 's')}${n}</span>`;
  V.token = token;
  function feeText(s, id) {
    const n = Z.paidLeft(s, id), t = Z.times(s, id);
    return n ? `今天还有 ${n} 把给彩头${t > 1 ? `，${G.GAMES[id].town ? '过节' : '赶集'}加倍` : ''}` : '今天的彩头领完了，再玩不收钱，图个乐';
  }
  const goBtn = (s, id, word) => { const fee = Z.fee(s, id); return `<button class="act go" data-a="go" ${s.coins < fee ? 'disabled' : ''}>${word}${fee ? `<small>${s.coins < fee ? '钱不够，' : ''}${fee} 金币</small>` : '<small>不收钱</small>'}</button>`; };

  function show() {
    const j = job, s = G.state, d = G.GAMES[j.id], tip = q('.wok-tip'), foot = q('.wok-foot'), grade = q('.wok-grade');
    j.root.className = `wok playing k-${d.kind} at-${j.phase}`;
    grade.textContent = ''; grade.className = 'wok-grade';
    if (j.phase === 'intro') {
      tip.innerHTML = `<b>${G.UI.phrases(d.how)}</b>${worth(j.id)}<span>${feeText(s, j.id)}${s.bazaar.best[j.id] ? `　最好 ${s.bazaar.best[j.id]} 个` : ''}</span>`;
      foot.innerHTML = goBtn(s, j.id, '来一把');
    } else if (j.phase === 'play') {
      tip.innerHTML = '<span class="pl-now"></span>';
      foot.innerHTML = d.kind === 'run' ? (Y.COURSE[j.id].up ? '<button class="act alt" data-a="shift" data-n="-1">往左</button><button class="act alt" data-a="shift" data-n="1">往右</button>' : '<button class="act alt" data-a="shift" data-n="-1">往上</button><button class="act alt" data-a="shift" data-n="1">往下</button>') : '<div class="pl-got" aria-live="off"></div>';
      j.said = '';
      now();
    } else {
      const g = j.g, o = j.out, good = d.kind === 'run' ? g.rank === 1 : g.score >= 10;
      grade.className = 'wok-grade g' + (good ? 2 : g.score ? 1 : 0);
      grade.textContent = d.kind === 'run' ? PLACE[g.rank] : g.score ? `${g.score} 个彩头` : '没得着';
      const got = d.kind === 'toss' ? (g.hits.length ? `套中${[...new Set(g.hits)].map((k) => { const n = g.hits.filter((h) => h === k).length; return PEG[k] + (n > 1 ? ` ×${n}` : ''); }).join('、')}` : '一个也没套中，下回手稳一点')
        : d.kind === 'scoop' ? (g.got.length ? `捞到${R.FISH.filter((k) => g.got.includes(k)).map((k) => { const n = g.got.filter((h) => h === k).length; return G.GOLDFISH[k].name + (n > 1 ? ` ×${n}` : ''); }).join('、')}` : '纸破了，鱼都跑了')
        : g.rank === 1 ? '跑在最前头！' : g.hits ? `撞了 ${g.hits} 回，躲开就追得上` : '就差一点，多吃几口再冲';
      tip.innerHTML = `<b>${got}</b><div class="fair-gain">${o.tokens ? `<span>${token(`<b>+${o.tokens}</b>`)}${o.times > 1 ? '加倍' : ''}</span>` : '<span>今天的彩头领完了</span>'}${o.record ? '<span>新纪录</span>' : ''}${o.fresh.map((k) => `<span><img class="px" src="${url('fish' + k, () => A.goldfish(k, 0))}" alt="">头一回捞到${G.GOLDFISH[k].name}</span>`).join('')}</div>
        <span>${o.fresh.length && Z.kinds(s) === o.fresh.length ? '摊主送了一口鱼缸，摆进大堂了' : feeText(s, j.id)}</span>`;
      foot.innerHTML = `${goBtn(s, j.id, '再来一把').replace('act go', 'act alt')}<button class="act go" data-a="close">好了</button>`;
    }
  }
  /** 玩着的时候那一行字：变了才改。 */
  function now() {
    const j = job, g = j.g;
    let text = '', got = '';
    if (g.kind === 'toss') { text = g.t < 4 && !g.hits.length && g.left === 5 ? '按住往后拉，松手抛出去' : `还有 ${g.left} 个圈`; got = g.hits.map((k) => `<img class="px" src="${url('peg' + k, () => A.peg(k))}" alt="${PEG[k]}">`).join(''); }
    else if (g.kind === 'scoop') { text = g.torn != null && g.t - g.torn < 1.2 ? (g.nets ? '纸破了！换一张网' : '两张网都破了') : g.t < 3 && !g.got.length ? '对准鱼按下去，松手捞起来' : `还有 ${Math.max(0, Math.ceil(R.RULES.scoop.time - g.t))} 秒`; got = g.got.map((k) => `<img class="px" src="${url('fish' + k, () => A.goldfish(k, 0))}" alt="${G.GOLDFISH[k].name}">`).join(''); }
    else text = g.t < R.RULES.run.wait ? '预备——' : g.t < R.RULES.run.wait + 0.7 ? '跑！' : g.slow ? '哎哟，撞上了' : g.boost ? '快快快！' : `现在${PLACE[R.place(g)]}`;
    if (text === j.said && got === j.gotten) return;
    if (text === '跑！') G.bus.emit('play:go', {});
    j.said = text; j.gotten = got;
    q('.pl-now').textContent = text;
    const box = q('.pl-got');
    if (box) box.innerHTML = got || `<span>${g.kind === 'toss' ? '套中的摆在这儿' : '捞到的养在这儿'}</span>`;
  }

  // ---------- 开局、收场 ----------

  const blank = () => ({ missed: [], pops: [], hold: null, want: null, doneT: 0, said: '', gotten: '' });
  function begin() {
    const j = job, g = Z.begin(G.state, j.id);
    if (!g) { G.UI.toast('金币不够', 'warn'); return; }
    Object.assign(j, blank(), { g, phase: 'play', out: null });
    G.UI.refresh();
    show();
  }
  function finish() {
    const j = job;
    j.out = Z.finish(G.state, j.g);
    j.phase = 'done';
    j.doneT = 0;
    if (j.g.score) j.fx.spark(75, 44, j.g.score >= 8 ? 34 : 14, ['#fff6c8', GOLD, '#ff9a3c'], j.g.score >= 8 ? 90 : 50, 40);
    G.UI.refresh();
    show();
  }

  /** 示范：自己跟自己玩，旁边画一只手。 */
  function rehearse(j, dt) {
    V.demo = true;
    if (!j.g || j.g.done) { j.rest = (j.rest || 0) + dt; if (!j.g || j.rest > 0.8) { Object.assign(j, blank(), { g: R.start(j.id), rest: 0, lead: 0, plan: null }); } }
    const g = j.g;
    if (g.kind === 'toss') {
      if (!g.ring && !g.done) {
        if (!j.plan) { j.lead = (j.lead || 0) + dt; if (j.lead > 0.4) { j.plan = R.auto(g); j.lead = 0; } }
        else { j.lead += dt; const k = Math.min(1, j.lead / 0.6); j.hold = { dx: j.plan.dx * k, dy: j.plan.dy * k }; if (j.lead > 0.75) { const p = R.auto(g); if (p) { R.release(g, p.dx, p.dy); j.plan = null; j.hold = null; j.lead = 0; } } }
      }
    } else R.auto(g);
    R.update(g, dt);
    V.demo = false;
  }
  function hint(j) {
    const g = j.g;
    if (g.kind === 'toss') { if (j.hold) finger(g.from.x + j.hold.dx, Math.min(92, g.from.y - 6 + j.hold.dy * 0.5), true); }
    else if (g.kind === 'scoop') finger(g.x + 3, g.y + 3, g.down || (g.next && g.next - g.t > 0.35));
    else { const o = Y.COURSE[g.id], tap = g.next && g.next - g.t > 0, at = o.top + (g.lane + 0.5) * o.size; if (tap) j.tapT = 0.35; if ((j.tapT = (j.tapT || 0) - 1 / 60) > 0) { if (o.up) finger(at, 60, true); else finger(96, at, true); } }
  }

  // ---------- 手指和键盘 ----------

  const spot = (e) => { const r = job.cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, k: W / r.width }; };
  function down(e) {
    if (e.target.closest('.x')) { if (job) job.quit = true; return; }
    if (e.button || !job || job.phase !== 'play' || job.g.done || e.target.closest('button')) return;
    const p = spot(e), g = job.g, on = p.x > -8 && p.x < W + 8 && p.y > -8 && p.y < H + 8;
    if (g.kind === 'toss') { if (!g.ring && g.left) job.hold = { id: e.pointerId, x: e.clientX, y: e.clientY, k: p.k, dx: 0, dy: 0 }; }
    else if (g.kind === 'scoop') { if (on) { job.finger = e.pointerId; R.press(g, p.x, p.y); } }
    else if (on) { const o = Y.COURSE[g.id]; job.want = G.clamp(Math.floor(((o.up ? p.x : p.y) - o.top) / o.size), 0, g.lanes - 1); }
  }
  function move(e) {
    if (!job || job.phase !== 'play') return;
    const g = job.g, h = job.hold;
    if (g.kind === 'toss') { if (h && h.id === e.pointerId) { h.dx = (e.clientX - h.x) * h.k; h.dy = (e.clientY - h.y) * h.k; } }
    else if (g.kind === 'scoop' && (g.down ? job.finger === e.pointerId : e.pointerType === 'mouse')) { const p = spot(e); R.move(g, p.x, p.y); }
  }
  function up(e) {
    if (!job || job.phase !== 'play') return;
    const g = job.g, h = job.hold;
    if (g.kind === 'toss') { if (h && (!e || h.id === e.pointerId)) { job.hold = null; if (!e || e.type !== 'pointercancel') R.release(g, h.dx, h.dy); } }
    else if (g.kind === 'scoop' && (!e || job.finger === e.pointerId)) R.release(g);
  }

  G.Panels.define('play', {
    title: (arg) => G.GAMES[arg.id].name,
    sub: () => (job && job.phase === 'play' ? '' : `手上 ${G.state.bazaar.tokens} 个彩头`),
    dialog: true,
    cls: 'wok-sheet play-sheet',
    locked: busy,
    render: () => `<div class="wok playing">
      <div class="wok-view"><canvas width="${W}" height="${H}"></canvas><div class="pl-demo">看人玩一把</div><div class="wok-grade" aria-live="polite"></div></div>
      <div class="wok-side"><div class="wok-tip"></div><div class="wok-foot"></div></div></div>`,
    onOpen: (body, arg) => {
      const root = body.querySelector('.wok'), cv = root.querySelector('canvas'), sheet = body.parentElement;
      job = Object.assign({ id: arg.id, phase: 'intro', root, cv, fx: G.Arcade.sparks(rect), g: null, out: null, quit: false }, blank());
      c = cv.getContext('2d');
      c.imageSmoothingEnabled = false;
      G.Arcade.fit(cv, true);
      show();
      sheet.addEventListener('pointerdown', down);
      sheet.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    },
    onClose: () => { job = null; V.demo = false; window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); },
    on: (a, d) => {
      const j = job;
      if (!j || (j.phase === 'done' && j.doneT < 0.45)) return;                 // 手还没停下来，先不认
      if (a === 'close') G.Panels.close();
      else if (a === 'go' && j.phase !== 'play') begin();
      else if (a === 'shift' && j.phase === 'play') { j.want = null; R.shift(j.g, +d.n); }
    },
  });

  // ---------- 每帧 ----------

  function step(dt) {
    const j = job;
    if (j.phase === 'intro') rehearse(j, dt);
    else if (j.phase === 'play') {
      const g = j.g;
      if (g.done) { if ((j.doneT += dt) > 0.7) finish(); }                      // 最后一下看清楚了再结账
      else {
        if (j.want != null) { if (g.lane === j.want) j.want = null; else R.shift(g, Math.sign(j.want - g.lane)); }
        for (let left = dt; left > 0; left -= 1 / 30) R.update(g, Math.min(left, 1 / 30));
      }
      if (!job) return;
      if (j.phase === 'play') now();
    } else j.doneT += dt;
    DRAW[j.g.kind](j, j.g);
    if (j.phase === 'intro') hint(j);
    j.fx.draw(dt);
    pops(j, dt);
    if (j.phase === 'done') { rect(0, 0, W, H, 'rgba(43,34,51,0.35)'); j.fx.draw(0); }
  }
  /** 每帧调用（面板开着、世界停着的时候也要走）。 */
  V.update = (dt) => { clock += dt; if (job) step(Math.min(dt, 0.1)); };
  /** 正开着的小窗（测试用）。 */
  V.current = () => job;

  V.init = () => {
    const refit = () => { if (job) G.Arcade.fit(job.cv, true); };
    window.addEventListener('resize', refit);
    window.addEventListener('orientationchange', () => setTimeout(refit, 250));
    window.addEventListener('keydown', (e) => {
      if (!busy() || job.g.kind !== 'run') return;
      const n = { ArrowUp: -1, ArrowLeft: -1, w: -1, a: -1, ArrowDown: 1, ArrowRight: 1, s: 1, d: 1 }[e.key];
      if (n) { e.preventDefault(); job.want = null; R.shift(job.g, n); }
    });
    window.addEventListener('blur', () => { if (job && job.hold) job.hold = null; });
    // 套圈落地：没套中的圈留在席子上，套中的记下是哪个圈
    G.bus.on('play:land', (e) => {
      if (!job || !job.g) return;
      const g = job.g, i = 4 - g.left;
      if (g.last.peg) { g.last.peg.ring = i; g.last.peg.at = g.t; job.pops.push({ n: e.v, x: e.x, y: e.y - 10, t: 0 }); job.fx.spark(e.x, e.y - 6, e.v > 3 ? 20 : 9, ['#fff6c8', GOLD, '#ff9a3c'], e.v > 3 ? 60 : 36, 30); }
      else { job.missed.push({ i, x: e.x, y: e.y }); for (let k = 0; k < 5; k++) job.fx.puff(e.x - 6 + k * 3, e.y); }
    });
    G.bus.on('play:scoop', (e) => {
      if (!job) return;
      job.fx.spark(e.x, e.y, 10, ['#dff6ff', '#8fe0df', '#ffffff'], 40, 30);
      if (e.got.length) job.pops.push({ n: e.got.reduce((n, k) => n + G.GOLDFISH[k].v, 0) + e.got.length - 1, x: e.x, y: e.y - 8, t: 0 });
    });
    G.bus.on('play:tear', () => { if (job) job.fx.spark(job.g.x, job.g.y, 14, ['#ffffff', '#dff6ff'], 44, 24); });
    G.bus.on('play:bump', () => { if (job && job.phase === 'play') { const o = Y.COURSE[job.g.id], at = o.top + (job.g.at + 0.5) * o.size; job.fx.spark(o.up ? at : o.at + 6, o.up ? o.at - 8 : at, 12, ['#ffffff', GOLD, '#ff8a6a'], 50, 24); } });
  };
})(globalThis.G = globalThis.G || {});
