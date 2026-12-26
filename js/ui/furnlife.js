// 小院里的动静：来串门的说完话到院子里坐，天刚亮他在井边打水，猫晒太阳、扑蝴蝶。小屋七级才用得上，开局以后才下载；没下到以前，院子里就是空的。
// 不碰 DOM。人怎么站、怎么说话在 places/furnfolk.js；哪只猫来在 places/cats.js；猫和蝴蝶长什么样在 art/furnyard.js。
(function (G) {
  'use strict';

  const TILE = G.TILE, H = G.Home, F = G.HomeFolk, { mark, thing, person, settle, arrive } = F.kit;
  const SCHOOL = 9, STROLL = 8;                 // 几点他去学里教书；歇课那天几点他出门，在村里转
  const LINGER = { call: 12, zhou: 18 };        // 说完话、打完水，过几秒挪到院子里坐下
  const dry = (s) => s.daily.weather !== '小雨';      // 冬天的「飘雪」也是它

  /** 走得进去的那间厢房、院子；没有是 undefined。 */
  const room = (id) => H.map.reach.find((q) => q.id === id);
  const within = (q, t) => H.within(q, t.x, t.y);
  const open = (t) => !!H.map.open[t.y * H.map.w + t.x];
  /** 那一格能不能待：走得到、没别人占着、不挡在门口，也别贴着跟前那道墙。p 是谁要去。 */
  const vacant = (q, p) => (t) => within(q, t) && open(t) && t.y < q.y + q.h - 1 && !F.gateway(t) && !F.list.some((g) => g !== p && g.spot && g.spot.x === t.x && g.spot.y === t.y);
  /** 院子里所有待得住的格子。 */
  function tiles() {
    const out = [], q = room('yard'), ok = vacant(q);
    for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (ok({ x, y })) out.push({ x, y });
    return out;
  }
  /** 她正往这边走：站住等着。 */
  const wanted = (p) => { const it = G.player.intent; return !!it && it.obj === p.obj; };

  // ---------- 人 ----------

  /** 一间里坐哪儿：空着的凳子、椅子；没有就站到树下、井边；都没有就站当中。 */
  function perch(p, q) {
    const ok = vacant(q, p), stand = (o) => o.stands && o.stands.find(ok), all = H.map.objects.filter((o) => !o.live && stand(o));
    const seats = all.filter((o) => o.kind === 'furn' && G.FURNITURE[o.id].use === 'sit' && (o !== H.seat || F.roomy(o)) && !F.list.some((g) => g !== p && g.spot && g.spot.o === o));
    const o = seats.length ? seats[Math.floor(G.hash2(G.state.day, 71 + F.list.indexOf(p)) * seats.length)] : all.find((e) => e.kind === 'persimmon') || all.find((e) => e.kind === 'well');
    return Object.assign({ o, sit: seats.length > 0 }, o ? stand(o) : H.closest(H.map, q.x + q.w / 2, q.y + q.h / 2 + 0.5, (t) => !ok(t)) || G.Actor.tileOf(p.actor));
  }
  /** 他头一处：在井边打水。 */
  function draw(p) {
    const o = H.map.objects.find((q) => q.kind === 'well'), at = o && o.stands.find(vacant(room('yard'), p));
    return at ? Object.assign({ o, sit: false }, at) : perch(p, room('yard'));
  }
  /** 刚进屋、刚布置完，该在哪儿：出去了的还在院子里；他在井边，下雨就在厢房。别的归 furnfolk.js，返回 null。 */
  function spot(p) {
    const s = G.state, q = room('yard');
    p.stay = LINGER[p.id]; p.going = false;
    p.keen = !!q && dry(s);                     // 想到院子里去
    if (!q) return null;
    if (p.id === 'zhou') return !dry(s) ? perch(p, room('wing') || q) : p.out ? perch(p, q) : draw(p);
    return p.out ? perch(p, q) : null;
  }
  /** 起身，走到院子里去。 */
  function go(p) {
    p.on = null; p.out = p.going = true;
    p.spot = perch(p, room('yard'));
    if (!G.Actor.goTo(p.actor, H.map, p.spot.x, p.spot.y)) G.Actor.place(p.actor, p.spot.x, p.spot.y);
  }
  function mind(p, dt) {
    if (wanted(p)) p.hold = Math.max(p.hold, 0.5);
    if (p.hold > 0) { p.hold -= dt; p.actor.moving = false; p.actor.still += dt; return; }
    if (p.going) {
      G.Actor.update(p.actor, H.map, dt);
      if (!p.actor.path) { p.going = false; if (p.spot.sit && p.spot.o === H.seat && !F.roomy(H.seat)) go(p); else arrive(p); }      // 凳子叫她先坐了，换一处
      mark(p);
    } else if (p.keen && !p.out && (p.stay -= dt) <= 0) { go(p); chatty(p); mark(p); }
  }
  /** 到了院子里，来客多说一句：坐的那张有话说就说它。 */
  const YARD = ['还是外头敞亮。你忙你的，我再坐会儿', '你这院子，摆三桌酒都够', '风一吹就想打盹，别管我', '我家后头也有块地，回去就收拾'];
  function chatty(p) {
    if (p.id !== 'call') return;
    p.lines = p.lines.concat((p.spot.sit && G.Decor.remark(p.spot.o.id)) || YARD[G.state.day % YARD.length]);
    p.n = p.lines.length - 1;
  }

  // 他在院子里说的：[什么时候才说, 说什么]。老实，会接话；说过的事都跟故事里对得上
  const has = (id) => (s) => s.home.put.some((q) => q.id === id), look = (id) => (s) => G.Year.look(s) === id && dry(s), any = () => true;
  const HIS = [
    [dry, '水缸打满了。鞋也打满了。'], [(s) => !dry(s), '下着呢，院子不用浇了。'], [any, '粥在锅里温着，你先吃。'], [has('clothesline'), '衣裳晾上了。袜子只找着一只。'],
    [any, '昨晚改作业。豆包那张，画的是碗。'], [has('henhouse'), '我去摸蛋，它啄我。还是你去。'], [look('autumn'), '高处那几个柿子，留给鸟吧。我够不着。'], [(s) => !dry(s), '伞挂在门后头了，出门记着拿。'],
    [has('hammock'), '吊床我试过了。翻了一回，不疼。'], [look('snow'), '雪扫出一条道了，别踩边上。'], [has('string_lights'), '这一溜灯我数过了，一盏没坏。'], [look('spring'), '草冒出来了。我绕着走的。'],
    [() => !!F.cat && !!F.fly, () => `${F.cat.name}扑了一早上蝴蝶，一只没扑着。`], [has('arbor'), '藤我绑了三道，风吹不倒。'], [look('summer'), '井里镇着西瓜，晌午回来切。'], [(s) => !G.Zhou.off(s), '学里还早，我再坐一会儿。'],
    [(s) => G.Zhou.off(s), '今天歇课。有什么要搬的、要修的，先紧着我。'],
  ];
  /** 今早他在不在院子里：回来了、有院子、还没到上学的钟点，外头也没有他的事。 */
  function around(s) {
    const e = G.Days.today(s), t = e && (typeof e.task === 'function' ? e.task(s) : e.task);
    return s.tale.home > 0 && s.clock < (G.Zhou.off(s) ? STROLL : SCHOOL) && !G.Tale.zhou && !!room('yard') && !(e && e.who === 'azhou') && !(t && t.who && t.who.includes('azhou'));
  }

  // ---------- 猫 ----------

  const WANTS = { sun: 3, groom: 1.4, stroll: 1.2, hunt: 2.6 };      // 每件事的分量；哪种脾气更爱做，几倍
  const TASTE = { sleepy: { sun: 2.5, hunt: 0.4 }, naughty: { hunt: 2, sun: 0.5 }, clingy: { stroll: 2 }, shy: { groom: 1.6 } };
  const TIME = { sun: [10, 18], groom: [4, 7], stroll: [0.5, 2], hunt: [12, 20] };
  const LEAP = 0.36, WING = 46;                 // 扑过去要多久（秒）；蝴蝶飞多快（像素/秒）
  const mid = (t) => t * TILE + 8;

  function cat(s) {
    const v = room('yard') && G.Cats.yard(s), at = v && G.pick(tiles());
    if (!at) return null;
    const c = { id: v.id, name: v.name, coat: v.coat, kid: v.kid, temper: v.temper, actor: G.Actor.create('cat', 0, 0), act: '', t: 0, there: false, left: false, glad: 0, hold: 0, crouch: 0, hop: null };
    c.obj = thing('cat', c);
    G.Actor.place(c.actor, at.x, at.y);
    return c;
  }
  /** 蝴蝶落脚的格子：旁边隔一格也空着，猫好蹲。离 from 远一点。 */
  function petal(from) {
    const list = [], q = room('yard'), free = (x, y) => open({ x, y }) && within(q, { x, y });
    for (const t of tiles()) for (const side of [-1, 1]) if (free(t.x + side, t.y) && free(t.x + side * 2, t.y)) list.push({ x: t.x, y: t.y, side });
    const far = from ? list.filter((t) => { const d = Math.abs(t.x - from.x) + Math.abs(t.y - from.y); return d > 2 && d < 8; }) : list;
    return far.length ? G.pick(far) : list.length ? G.pick(list) : null;
  }
  function flit() { const f = F.fly; f.at = petal(f.at) || f.at; f.rest = G.randRange(3, 7); }
  function flutter(dt) {
    const f = F.fly, x = mid(f.at.x), y = mid(f.at.y), d = G.dist(f.x, f.y, x, y), n = WING * dt;
    if (d > n) { f.x += (x - f.x) / d * n; f.y += (y - f.y) / d * n; return; }
    f.x = x; f.y = y;
    if ((f.rest -= dt) <= 0 && !(F.cat && F.cat.act === 'hunt')) flit();      // 有猫盯着的时候，等它扑了才飞
  }

  /** 换一件事做：不接着做刚做完的那件。 */
  function next(c) {
    const acts = Object.keys(WANTS).filter((a) => a !== c.act && (a !== 'hunt' || F.fly));
    c.act = G.weightedPick(acts, (a) => WANTS[a] * ((TASTE[c.temper] || {})[a] || 1));
    c.t = G.randRange(...TIME[c.act]);
    head(c);
  }
  /** 往做这件事的地方走。扑蝴蝶的，蹲到隔着一格的旁边。 */
  function head(c) {
    const hunt = c.act === 'hunt', f = hunt && F.fly.at, at = hunt ? { x: f.x + f.side * 2, y: f.y } : G.pick(tiles()) || G.Actor.tileOf(c.actor);
    c.there = false; c.crouch = 0; c.goal = f; c.actor.boost = hunt ? 1.5 : 1;
    if (!G.Actor.goTo(c.actor, H.map, at.x, at.y)) { c.act = 'groom'; c.there = true; }
  }
  function pounce(c, dt) {
    const h = c.hop, a = c.actor;
    h.t = Math.min(1, h.t + dt / LEAP);
    a.x = h.x0 + (h.x - h.x0) * h.t; a.y = h.y0 + (h.y - h.y0) * h.t;
    if (h.t < 1) return;
    c.hop = null; c.crouch = -0.9;              // 扑空了，愣一会儿
  }
  function prowl(c, dt) {
    const a = c.actor;
    c.glad = Math.max(0, c.glad - dt);
    if (c.hop) return pounce(c, dt);
    if (wanted(c)) c.hold = Math.max(c.hold, 0.5);
    if (c.hold > 0) { c.hold -= dt; a.moving = false; return; }
    if (!c.there) {
      if (c.act === 'hunt' && c.goal !== F.fly.at) return head(c);
      G.Actor.update(a, H.map, dt);
      if (a.moving && (a.dir === 'left' || a.dir === 'right')) c.left = a.dir === 'left';
      if (a.path) return;
      c.there = true;
      if (c.act === 'hunt') { c.left = F.fly.at.side > 0; c.crouch = G.randRange(0.8, 1.5); }
    }
    c.t -= dt;
    if (c.act !== 'hunt') { if (c.t <= 0) next(c); return; }
    if (c.crouch > 0) {
      if ((c.crouch -= dt) > 0) return;
      c.hop = { x0: a.x, y0: a.y, x: mid(F.fly.at.x), y: a.y, t: 0 };
      flit();
    } else if ((c.crouch += dt) >= 0) { if (c.t <= 0) next(c); else head(c); }
  }

  // ---------- 接上 ----------

  const SPLASH = 5;                             // 他隔几秒提一桶水上来
  F.yard = {
    spot,
    come(s) {
      const at = room('yard') && dry(s) && s.clock < G.Cats.DUSK && G.Year.look(s) !== 'snow' && petal();
      F.cat = cat(s);
      F.fly = at ? { x: mid(at.x), y: mid(at.y), at, rest: 4 } : null;
      if (around(s)) {
        const all = HIS.filter(([when]) => when(s)).map(([, text]) => (typeof text === 'function' ? text() : text)), k = s.day % all.length;
        settle(person('zhou', G.Story.HIM, all.slice(k).concat(all.slice(0, k)), ''));      // 每天早上从不一样的一句说起
      }
      if (F.cat) next(F.cat);
    },
    settle() {
      const c = F.cat;
      if (F.fly) F.fly.at = petal() || F.fly.at;
      if (!c) return;
      const t = G.Actor.tileOf(c.actor), at = open(t) ? t : H.closest(H.map, t.x, t.y, (q) => !within(room('yard'), q));
      c.hop = null;
      G.Actor.place(c.actor, at.x, at.y);
      next(c);
    },
    /** 整间屋转了一面：猫还趴在原处，扑到一半的接着扑；盯着蝴蝶的，换件事做。 */
    turn({ actor, tile, pt }) {
      const c = F.cat, f = F.fly, px = (x, y) => { const q = pt(x / TILE, y / TILE); return [q.x * TILE, q.y * TILE]; };
      if (f) { [f.x, f.y] = px(f.x, f.y); f.at = petal(tile(f.at)) || tile(f.at); }
      if (!c) return;
      actor(c.actor);
      if (c.hop) { const h = c.hop; [h.x0, h.y0] = px(h.x0, h.y0); [h.x, h.y] = px(h.x, h.y); } else if (c.act === 'hunt') next(c);
    },
    /** 该去教书的走了，天要黑了猫也回去了。 */
    later(s) {
      F.list = F.list.filter((p) => p.id !== 'zhou' || around(s));
      if (!G.Cats.yard(s)) F.cat = null;
      if (s.clock >= G.Cats.DUSK) F.fly = null;
      if (F.cat && F.cat.act === 'hunt' && !F.fly) next(F.cat);
    },
    update(dt) {
      for (const p of F.list) {
        mind(p, dt);
        const o = p.spot.o;
        if (p.id !== 'zhou' || p.out || p.hold > 0 || !o || o.kind !== 'well' || (p.dip = (p.dip || 2) - dt) > 0) continue;
        p.dip = SPLASH;
        if (within(room('yard'), G.Actor.tileOf(G.player))) G.bus.emit('home:touch', { kind: 'well', x: (o.x + 1) * TILE, y: (o.y + 1) * TILE });
      }
      if (F.fly) flutter(dt);
      if (F.cat) { prowl(F.cat, dt); mark(F.cat); }
    },
  };
  if (H.inside) { for (const p of F.list) spot(p); F.come(G.state); }      // 下到的时候人已经在屋里了：这就出来
})(globalThis.G = globalThis.G || {});
