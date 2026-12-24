// 温泉馆招呼客人：人在院子里、开着汤的时候，底下那排按钮换成一条：手上这口池子里坐着谁、说了什么、开了几朵花；兑水的闸门、六包草药、蛋篮。她自己泡着的时候，换成她的脸和心里话。
// 一伸手就见效：拖着闸门水温当场走，药包落水就变色，火候到了篮子冒金光。规则在 places/bath*.js，话在 ui/bathtalk.js，池子上头的水温条、花苞在 view/bathshow.js，面板在 ui/bathbook.js。
// 晚到的：界面早就搭好了，自己插进去；每帧的活挂在 R.signs 上（只有看得见村子的时候才跑）。
(function (G) {
  'use strict';

  const M = (G.BathPlay = {});
  const U = G.UI, B = G.Bath, V = G.BathView, W = G.BathTalk, A = G.BathArt, R = G.Render, S = G.Sprites, P = G.Panels, TILE = G.TILE, { ico } = U;
  const hud = document.getElementById('hud'), hear = G.Town.hear;

  // ---------- 搭起来 ----------

  const herbs = Object.keys(B.HERBS);
  const bar = U.node(`<div class="bt" hidden>
    <div class="bt-who"><div class="bt-faces"></div><p class="bt-say"><b></b><span></span></p><button class="bt-next" hidden aria-label="换一口池子"><span></span><i></i></button></div>
    <div class="bt-hand">
      <div class="bt-valve" role="slider" aria-label="闸门：按左边兑凉水，按右边兑热水" aria-valuemin="${B.LOW}" aria-valuemax="${B.HIGH}"><div class="bt-temp"><u></u><s><em></em></s></div><b class="cold">凉</b><canvas width="24" height="24"></canvas><b class="hot">热</b></div>
      <div class="bt-herbs">${herbs.map((id) => `<button class="bt-herb" data-id="${id}" style="--herb:${A.HERB[id][1]};--dark:${A.HERB[id][3]}">${ico(A.HERB_ICON[id], 'l')}<b>${B.HERBS[id].name}</b><small>${B.HERBS[id].use}</small></button>`).join('')}</div>
      <button class="bt-egg"><i class="ring"></i>${ico('bh_egg', 'l')}<b></b><small></small></button>
    </div>
    <div class="bt-own" hidden><canvas width="18" height="21"></canvas><p class="bt-say"><b></b><span></span></p><div class="bar"><i></i></div><button class="act go">起来</button></div>
  </div>`);
  hud.querySelector('.bottom').before(bar);
  const q = (sel) => bar.querySelector(sel);
  const el = {
    who: q('.bt-who'), faces: q('.bt-faces'), name: q('.bt-who b'), text: q('.bt-who .bt-say span'), next: q('.bt-next'), to: q('.bt-next span'), want: q('.bt-next i'), hand: q('.bt-hand'),
    valve: q('.bt-valve'), wheel: q('.bt-valve canvas'), zone: q('.bt-temp u'), pin: q('.bt-temp s'), deg: q('.bt-temp em'), egg: q('.bt-egg'), eggText: q('.bt-egg b'), eggHint: q('.bt-egg small'), ring: q('.bt-egg .ring'),
    own: q('.bt-own'), me: q('.bt-own canvas'), ownName: q('.bt-own b'), ownText: q('.bt-own span'), steep: q('.bt-own .bar i'),
  };
  const now = {};                                // 上一遍写的是什么，没变就不动
  const put = (key, v, fn) => { if (now[key] === v) return; now[key] = v; fn(v); };

  // ---------- 说话 ----------

  const words = new Map();                       // 客人 -> { ask 坐下来说的那句, text 刚说的, t 说了几秒 }
  const mouth = (g) => words.get(g) || (words.set(g, { ask: '', text: '', t: 99 }), words.get(g));
  const HOLD = 3.6;                              // 一句话挂多久（秒）
  let floated = 0;                               // 池子上头刚飘过一句，隔一会儿再飘下一句
  const title = (g) => ({ po: '温婆婆', father: '老周' }[g.who] || (g.room >= 0 ? '住店的客人' : G.TOWNS[g.town] ? `${G.TOWNS[g.town].name}来的客人` : ''));
  /** 谁说一句：在手上这口池子里的，写在底下那条上；别的池子、门口的，头顶飘一句。 */
  function tell(g, text) {
    if (!text) return;
    const m = mouth(g);
    m.text = text; m.t = 0;
    if (!open || !g.tub || g.tub.i !== B.sel) float(g.actor.x, g.actor.y - (g.st === 'soak' ? 32 : 30), text);
  }
  function float(x, y, text, now) {
    if (!V.seen() || (!now && floated > 0) || P.isOpen()) return;
    floated = 1.1;
    const size = (R.scale > 3.2 ? 19 : 14) / R.scale, half = ([...text].length * size) / 2 + 3;      // 院子贴着地图西边：话太长就往右让，别切掉半句
    R.float(Math.max(x, R.cam.x + half), y, text, { dur: 2.6, color: '#fff8e8', size });
  }
  /** 手上这口池子，这会儿该写谁的哪一句。 */
  function speech(list) {
    const talking = list.filter((g) => mouth(g).t < HOLD).sort((a, b) => mouth(a).t - mouth(b).t)[0];
    if (talking && !(talking.who === 'po' && B.debut(G.state) && mouth(talking).t > 2.4)) return [talking, mouth(talking).text];
    const first = list.find((g) => g.who === 'po' && B.debut(G.state));
    if (first) return [first, W.teach(first).text];
    const sick = list.find((g) => !g.cure && g.st === 'soak') || list[0];
    if (!sick) return [null, ''];
    const m = mouth(sick);
    if (!m.ask && sick.ail) m.ask = W.ail(sick);
    return [sick, sick.cure ? m.text || m.ask : m.ask];
  }

  // ---------- 池子里几位 ----------

  const paint = (c, pic) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0); };
  let shown = '';
  function faces(list) {
    const key = list.map((g) => g.id).join();
    if (key !== shown) {
      shown = key;
      el.faces.innerHTML = list.map((g) => `<button class="bt-face" data-id="${g.id}" aria-label="${title(g) || '客人'}"><canvas width="18" height="21"></canvas><canvas width="23" height="7"></canvas></button>`).join('');
    }
    list.forEach((g, i) => {
      const b = el.faces.children[i], hot = g.st === 'hot';
      paint(b.children[0], A.bather(V.look(g), hot ? 'hot' : V.mood(g), Math.floor(R.time * 0.9 + g.id * 0.37) % 2));
      paint(b.children[1], A.flowers(g.flowers));
      if (b.dataset.n !== String(g.flowers)) { b.classList.toggle('pop', +b.dataset.n < g.flowers); b.dataset.n = g.flowers; }
    });
  }
  /** 别的池子里，哪一口最急：烫着的、不舒坦还没治的、水不对的。 */
  const need = (o) => B.around(o).reduce((n, g) => n + (g.st === 'hot' ? 5 : 0) + (g.cure ? 0 : 3) + (o.t < g.lo || o.t > g.hi ? 1 : 0), 0);
  function other() {
    return B.tubs.filter((o) => o.i !== B.sel && B.around(o).length).sort((a, b) => need(b) - need(a))[0] || null;
  }

  // ---------- 水、药、蛋 ----------

  /** 手上做着哪一口的事，她自己小跑到池边；正推着摇杆就不管。 */
  function near(o) {
    const p = G.player, [x, y] = (o.def.post ? o.def.edge.slice(0, 1) : o.def.edge.slice()).sort((a, b) => G.dist(p.x, p.y, a[0] * TILE + 8, a[1] * TILE + 8) - G.dist(p.x, p.y, b[0] * TILE + 8, b[1] * TILE + 8))[0];
    const face = () => { G.Actor.face(p, (o.def.x + o.def.w / 2) * TILE, (o.def.y + o.def.h / 2) * TILE); p.act = { type: 'grab', t: 0, dur: 0.3 }; };
    if (p.steer || p.serve || B.bathing) return;
    if (G.dist(p.x, p.y, x * TILE + 8, y * TILE + 8) < 14) face(); else G.Sim.walk(x * TILE + 8, y * TILE + 8, face, 4, true);
  }
  let grip = null, drip = 0, good = false, turnA = 0;      // 手指按着闸门：往哪边、多大；离下一声水响还有几秒；这会儿水是不是正好；轮子转到哪儿
  function pull(e) {
    const r = el.valve.getBoundingClientRect(), k = ((e.clientX - r.left) / r.width - 0.5) * 2;
    if (Math.abs(k) > 0.04) grip.v = Math.sign(k) * G.clamp(0.45 + Math.abs(k) * 0.75, 0.5, 1);
    B.valve(grip.v);
  }
  function letGo() { if (!grip) return; grip = null; B.valve(0); el.valve.classList.remove('cold', 'hot'); }
  el.valve.addEventListener('pointerdown', (e) => {
    const o = B.tubs[B.sel];
    if (!o || (e.pointerType === 'mouse' && e.button)) return;
    e.preventDefault();
    try { el.valve.setPointerCapture(e.pointerId); } catch (err) { /* 手指已经抬了 */ }
    grip = { id: e.pointerId, v: 0 }; drip = 0;
    pull(e); near(o);
  });
  el.valve.addEventListener('pointermove', (e) => { if (grip && e.pointerId === grip.id) pull(e); });
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture']) el.valve.addEventListener(evt, (e) => { if (grip && e.pointerId === grip.id) letGo(); });

  let flying = false;                            // 药包还在飞
  function herb(id, b) {
    const o = B.tubs[B.sel];
    if (!o || flying) return;
    flying = true;
    b.classList.add('sent');
    G.Audio.play('throw');
    near(o);
    V.toss(id, o, () => { flying = false; b.classList.remove('sent'); if (B.tubs.includes(o)) B.throwHerb(id, o); });
  }
  let lowered = 0;                               // 刚放下去的那一下，多点的不算
  function egg() {
    const state = B.doneness(), s = G.state;
    if (state) { if (performance.now() - lowered > 600) B.lift(s); return; }
    if (!B.lower(s)) return U.toast('买蛋的钱不够');
    near(B.tubs[0]);
  }
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('.bt-herb')) herb(b.dataset.id, b);
    else if (b.matches('.bt-egg')) egg();
    else if (b.matches('.bt-next')) { const o = other(); G.Audio.play('tap'); if (o) B.look(o.i); }
    else if (b.matches('.bt-face')) { const g = B.guests.find((o) => String(o.id) === b.dataset.id); if (g) G.bus.emit('bath:poke', { guest: g, x: g.actor.x, y: g.actor.y }); }
    else B.rise(G.state);
    sync(0);
  });

  // ---------- 每帧对一遍 ----------

  let open = false, there = false;               // 那一条开着；人在院子里
  /** 人在院子里。出去要多走两步才算离开。 */
  const inYard = (s) => { const p = G.player; return B.here(s) || (there && !G.Town.at && !G.Home.inside && p.floor !== 2 && B.inside(p.x, p.y, 10)); };
  /** 眼下有客人的事：正开着汤，或者还有人没走，或者她自己泡着。 */
  const busy = (s) => there && !!s.bath.day && (!!B.bathing || B.session(s) >= 0 || B.guests.some((g) => g.tub));

  // 院子贴着地图西边，镜头到头了挪不动：几条横幅收成一排小图标（css 的 .tuck）；镜头也不跟着人跑，对着院子，摆在顶栏和底下那条当中露出来的那块正中
  const TOP = 10 * TILE, FOOT = 16 * TILE;       // 四口池子从上到下占着哪几行
  const free = { tall: 0, up: 0, h: 0, k: 0 };   // 露出来的那块多高、正中比平常高多少（世界里），是照多大的画面量的
  function measure() {
    const box = hud.getBoundingClientRect(), y0 = hud.querySelector('.top').getBoundingClientRect().bottom - box.top, y1 = open ? bar.getBoundingClientRect().top - box.top : box.height - R.inset.bottom * R.scale;
    Object.assign(free, { tall: (y1 - y0) / R.scale, up: (R.h + R.inset.top - R.inset.bottom) / 2 - (y0 + y1) / 2 / R.scale, h: R.h, k: R.scale });
    hud.style.setProperty('--yard', Math.round((B.YARD.x + B.YARD.w) * TILE * R.scale) + 'px');
  }
  R.gazes.push(() => {
    if (!there) return null;
    if (free.h !== R.h || free.k !== R.scale) measure();
    const half = free.tall / 2, y = half * 2 >= FOOT - TOP ? (TOP + FOOT) / 2 : G.clamp(G.player.y - 8, TOP + half, FOOT - half);      // 画面凑得近、装不下四口的，跟着她上下挪
    return { x: (B.YARD.x + B.YARD.w / 2) * TILE, y: y + free.up };
  });
  function shut() { there = open = false; bar.hidden = true; hud.classList.remove('atbath', 'tuck'); letGo(); }
  const EGGS = { '': ['放蛋', ''], raw: ['煮着', '再等等'], soft: ['捞！', '正溏心'], hard: ['老了', '捞上来'] };
  let lastEgg = '';
  function sync(dt) {
    const s = G.state, was = there;
    there = inYard(s);
    if (was !== there) hud.classList.toggle('tuck', there);
    const on = busy(s), turned = was !== there || on !== open;
    if (on !== open) { open = on; bar.hidden = !on; hud.classList.toggle('atbath', on); if (!on) letGo(); }
    if (turned && there) measure();
    const state = B.doneness();
    if (state !== lastEgg) { if (state === 'soft' && V.seen()) { G.Audio.play('chime'); if (open) G.Audio.buzz(14); } lastEgg = state; }
    if (!on) return;
    put('own', !!B.bathing, (v) => { el.own.hidden = !v; el.who.hidden = el.hand.hidden = v; if (v) letGo(); measure(); });
    if (B.bathing) return mine(s, dt);
    const o = B.tubs[B.sel];
    if (!o) return;
    const list = B.guests.filter((g) => g.tub === o && ['soak', 'hot', 'out'].includes(g.st)), [g, text] = speech(list), band = B.band(o), to = other();
    faces(list);
    for (const b of el.faces.children) b.classList.toggle('on', !!g && list.length > 1 && b.dataset.id === String(g.id));
    put('name', `${o.def.name}${g && title(g) ? ' · ' + title(g) : ''}`, (v) => { el.name.textContent = v; });
    put('text', g ? text : empty(s, o), (v) => { el.text.innerHTML = U.phrases(v); el.text.classList.remove('new'); void el.text.offsetWidth; el.text.classList.add('new'); });
    put('quiet', !g, (v) => el.who.classList.toggle('quiet', v));
    put('next', to ? to.def.name : '', (v) => { el.next.hidden = !v; el.to.textContent = v; });
    put('want', !!to && need(to) > 0, (v) => { el.want.hidden = !v; });
    thermo(o, band);
    const e = B.basket, n = B.EGG.room[B.level(s)];
    put('egg', state, (v) => { el.egg.className = 'bt-egg ' + (v || 'none'); el.eggText.textContent = EGGS[v][0]; });
    put('eggs', state ? EGGS[state][1] : `${n} 个 ${n * B.EGG.cost} 文`, (v) => { el.eggHint.textContent = v; });
    el.ring.style.setProperty('--k', !e ? 0 : state === 'raw' ? (e.t / B.EGG.soft).toFixed(3) : 1);
    put('teach', first(list) ? W.teach(first(list)).step : '', (v) => { bar.dataset.teach = v; });
  }
  const first = (list) => (B.debut(G.state) ? list.find((g) => g.who === 'po' && g.st === 'soak') : null);
  /** 池子空着的时候写什么。 */
  function empty(s, o) {
    const line = B.guests.filter((g) => g.st === 'wait' || g.st === 'come').length, k = B.session(s), got = k >= 0 ? s.daily.bath.got[k] : null;
    if (B.guests.some((g) => g.tub === o)) return '有客人过来了，水先兑上。';
    return line ? `空着。路上还有 ${line} 位。` : got && got.n ? `空着。${k ? '今晚' : '今天'}来过 ${got.n} 位，舒坦的 ${got.ok} 位。` : '空着，水是热的。';
  }
  /** 闸门上头那根水温条。 */
  const at = (t) => (100 * (G.clamp(t, B.LOW, B.HIGH) - B.LOW)) / (B.HIGH - B.LOW);
  function thermo(o, band) {
    const hit = !!band && o.t >= band[0] && o.t <= band[1];
    put('pin', at(o.t).toFixed(1), (v) => { el.pin.style.left = v + '%'; });
    put('deg', Math.round(o.t), (v) => { el.deg.textContent = v + '°'; el.valve.setAttribute('aria-valuenow', v); });
    put('band', band ? band.join() : '', (v) => { el.zone.hidden = !v; if (v) { el.zone.style.left = at(band[0]) + '%'; el.zone.style.width = at(band[1]) - at(band[0]) + '%'; } });
    put('hit', !band ? '' : hit ? 'fit' : o.t < band[0] ? 'low' : 'high', (v) => { el.valve.dataset.now = v; });
    if (hit && !good && (grip || o.hold > 7)) { G.Audio.play('ding', 0.8); G.Audio.buzz(12); }
    good = hit;
  }

  // ---------- 她自己泡着 ----------

  let talk = [], turn = 0, wait = 0;             // 正说着的几句（一个人想的是一句，两个人的是一来一回）；说到第几句；这一句还挂多久
  function mine(s, dt) {
    if ((wait -= dt) <= 0) {
      if (++turn >= talk.length) { talk = [].concat(W.her(s, !!B.mate && Math.random() < 0.7)); turn = 0; }
      wait = talk.length > 1 ? 2.6 : 5;
    }
    const his = turn % 2 === 1, look = his ? S.ZHOU : S.her(s), k = Math.min(1, B.steep / B.STEEP);
    paint(el.me, A.bather(look, B.steep > 6 ? 'bliss' : 'good', Math.floor(R.time * 0.9) % 2));
    put('ownName', his ? G.Story.HIM : G.Story.HER, (v) => { el.ownName.textContent = v; });
    put('ownText', talk[turn], (v) => { el.ownText.innerHTML = U.phrases(v); });
    el.steep.style.width = Math.round(k * 100) + '%';
    put('ownDone', k >= 1, (v) => el.own.classList.toggle('done', v));
  }

  let acc = 0, last = 0;
  function tick(g, cam, time) {
    const dt = G.clamp(time - last, 0, 0.2);
    last = time;
    floated -= dt;
    if (!G.Sim.paused) for (const [who, m] of words) { m.t += dt; if (who.st === 'gone' && m.t > 6) words.delete(who); }
    if (grip) {
      if (G.Sim.paused || !open || !B.tubs[B.sel]) letGo();
      else {
        B.valve(grip.v);
        el.valve.classList.toggle('hot', grip.v > 0); el.valve.classList.toggle('cold', grip.v < 0);
        turnA += grip.v * dt * 16;
        if ((drip -= dt) <= 0) { drip = 0.3; G.Audio.play('pour', 0.55); }
        put('wheel', G.wrap(Math.floor(turnA), 4), (v) => paint(el.wheel, A.wheel(v)));
      }
    }
    if ((acc += dt) >= 0.1) { if (!G.Sim.paused) grumble(acc); sync(acc); acc = 0; }
  }
  /** 水不对，泡着的隔一会儿念叨一句。 */
  function grumble(dt) {
    for (const g of B.guests) {
      if (g.st !== 'soak' || (g.who === 'po' && B.debut(G.state))) continue;
      const m = mouth(g);
      m.off = g.fit < 1 ? (m.off || 0) + dt : 0;
      if (m.off > 4 && m.t > 5) { m.off = 0; tell(g, W.any(g.tub.t < g.lo ? 'cool' : 'warmish')); }
    }
  }
  paint(el.wheel, A.wheel(0));
  R.signs.push(tick);
  /** 招呼着客人，底下那一条开着。 */
  M.on = () => open;
  for (const evt of ['home:enter', 'town:ride', 'day:end']) G.bus.on(evt, () => { if (there) shut(); });

  // ---------- 听见什么，谁说什么、响什么 ----------

  const play = (name, vol, arg) => { if (V.seen()) G.Audio.play(name, vol, arg); };
  const later = (sec, fn) => setTimeout(() => { if (!G.Sim.paused) fn(); }, sec * 1000);
  hear('bath:in', (e) => {
    const g = e.guest;
    play('splash', 0.6);
    if (e.again) return tell(g, W.any('back'));
    const mate = g.party && B.guests.find((o) => o !== g && o.party === g.party && o.tub === g.tub && o.st === 'soak');
    mouth(g).ask = g.who === 'po' && B.debut(G.state) ? W.PO.sit : W.ail(g);
    tell(g, mouth(g).ask);
    if (mate && Math.random() < 0.5) { const [a, b] = W.party(); later(4, () => { if (mate.st === 'soak') tell(mate, a); }); later(5.6, () => { if (g.st === 'soak') tell(g, b); }); }
  });
  hear('bath:wait', (e) => { if (Math.random() < 0.75) tell(e.guest, W.wait(e.guest, G.state)); });
  hear('bath:hot', (e) => { play('hiss', 0.9); if (open) G.Audio.buzz(30); tell(e.guest, e.guest.who === 'po' ? W.PO.hot : W.any('hot')); });
  hear('bath:bloom', (e) => {
    const g = e.guest, po = g.who === 'po' && B.debut(G.state);
    play('reap', 0.8, g.flowers + 1);
    if (po) tell(g, e.by === 'herb' ? W.PO.right : e.by === 'egg' ? W.PO.soft : W.PO.fit);
    else if (e.by !== 'egg') tell(g, e.still ? W.any('still') : e.by === 'herb' ? W.right(g, g.tub.herb) : W.any('full'));
  });
  hear('bath:herb', (e) => {
    play('bubble', 0.9);
    if (!e.right.length && e.wrong.length) { play('miss', 0.7); const g = e.wrong[0]; tell(g, g.who === 'po' && B.debut(G.state) ? W.PO.wrong : W.wrong(g)); }
  });
  hear('bath:basket', () => play('water', 0.7));
  hear('bath:early', () => { const [x, y] = B.POOLS[0].edge[0]; float(x * TILE, y * TILE - 14, '还早，等它冒金光', true); });
  hear('bath:egg', (e) => {
    const g = e.ate[0];
    if (!e.bowl) play(e.state === 'soft' ? 'good' : 'miss');
    if (g) tell(g, g.who === 'po' && B.debut(G.state) ? W.PO[e.state] : W.any(e.bowl ? 'bowl' : e.state));
  });
  hear('bath:out', (e) => { play('water', 0.5); if (e.guest.who !== 'po') tell(e.guest, W.pay(e.guest)); });
  hear('bath:pay', (e) => { play('coin', 0.7); if (V.seen()) R.float(e.x, e.y - 20, `+${e.coins}`, { icon: 'coin', big: true, color: '#ffd65a', dur: 1.7 }); });
  hear('bath:poke', (e) => {
    const say = (t) => float(e.x, e.y - 30, t, true);
    G.Audio.play('hello', 0.8);
    if (e.resident) return say(W.crew(e.resident));
    if (e.mate) { talk = W.her(G.state, true); turn = 0; wait = 2.6; return; }
    const g = e.guest;
    if (!g.tub) return say(W.wait(g, G.state));
    if (g.st === 'soak') tell(g, g.cure ? W.any(g.tub.t < g.lo ? 'cool' : g.tub.t > g.hi ? 'warmish' : 'full') : mouth(g).ask || W.ail(g));
  });
  hear('bath:mate', (e) => { play('splash', 0.4); if (!e.out) later(1.6, () => float(e.x, e.y - 30, W.crew(e.resident))); });
  hear('bath:look', () => G.Audio.play('tap'));
  hear('bath:enter', () => { G.Audio.play('splash'); talk = []; turn = 0; wait = 0; later(0.5, () => G.Audio.play('warm', 0.8)); });
  hear('bath:rise', () => G.Audio.play('water', 0.6));
  hear('bath:dip', () => { G.Audio.play('wish'); U.toast('泡透了。今晚睡得晚，明天也精神', 'good'); });
  hear('bath:flee', () => play('splash', 0.9));

  // 动作键照看着蛋篮，大按钮就别来抢话
  U.asks.here.push(() => (open ? { act: '', label: '' } : null));
})(globalThis.G = globalThis.G || {});
