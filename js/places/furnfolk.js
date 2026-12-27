// 小屋里的别人：早上来串门的；小屋圈了院子以后，还有天刚亮在院里忙活的他，和到院子里晒太阳、扑蝴蝶的猫。不依赖 DOM。
// 这儿管他们站着、坐着，点得着、说得上话；院子里的动静盖了小院才用得上，在晚到的 ui/furnlife.js。都是运行时的，不进存档。
(function (G) {
  'use strict';

  const TILE = G.TILE, H = G.Home, TALK = 4;      // 说完一句，站多久再走（秒）
  /** list 屋里的人：[{ id 来客是 'call'、他是 'zhou', name, lines, actor, spot 站哪一格、坐哪件, on 坐着哪件, obj 在地图上算哪件东西 }]；cat 院子里的猫，fly 那只蝴蝶；yard 院子里的动静，没下到是 null。 */
  const F = (G.HomeFolk = { list: [], cat: null, fly: null, yard: null });

  // ---------- 地图上算哪件东西：点得着，走得过去 ----------

  /** 坐着的占多大一块：坐得下两个人的（seats: 2），他只占一头，点那头是点他，空着的那头还是椅子。哪一头跟画里对得上，见 art/decor.js 的 seat。 */
  function end(o) {
    const r = (o.r || 0) % 4, { x, y, w, h } = o;
    if (!F.roomy(o)) return o;
    if (r === 3) return { x, y, w, h, span: [y * TILE - 14, (y + h / 2) * TILE] };      // 靠里那一头：前后一样靠前，点着的才是人，不是椅子
    return r === 1 ? { x, y: y + h - 1, w, h: 1 } : { x: r ? x : x + w - 1, y, w: 1, h };
  }
  /** 照着现在站的、坐的地方改一改。 */
  function mark(p) {
    const o = p.obj, b = p.on ? end(p.on) : Object.assign({ w: 1, h: 1 }, G.Actor.tileOf(p.actor));
    o.span = b.span;
    if (o.x === b.x && o.y === b.y && o.w === b.w && o.h === b.h) return;
    o.x = b.x; o.y = b.y; o.w = b.w; o.h = b.h; o.stands = [];
    const [x0, y0, x1, y1] = G.Decor.cover(b);
    for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) if (x < x0 || x >= x1 || y < y0 || y >= y1) o.stands.push({ x, y });
  }
  function attach() {
    const all = F.list.concat(F.cat || []);
    all.forEach(mark);
    H.map.objects = all.map((p) => p.obj).concat(H.map.objects.filter((o) => !o.live));
  }
  const thing = (kind, who) => ({ kind, act: kind, live: true, who, solid: false, tall: kind === 'cat' ? 6 : 14 });

  // ---------- 站哪儿、坐哪儿 ----------

  function person(id, name, lines, near) {
    const p = { id, name, lines, near, n: 0, on: null, spot: null, hold: 0, actor: G.Actor.create('resident', 0, 0) };
    p.obj = thing('guest', p);
    F.list.push(p);
    return p;
  }
  /** 来串门的：在说起的那件跟前（能坐的就坐上去），先找床那间的。床边、门口别站着人。 */
  function greet(p) {
    const map = H.map, bed = H.bedside(), home = H.roomAt(map.rooms, bed.x, bed.y) || map.rooms[0], at = map.frame.pt(5.5, 4.5);
    const no = (t) => (t.x === bed.x && t.y === bed.y) || F.gateway(t);
    const like = map.objects.filter((q) => q.id && q.id === p.near), o = like.find((q) => H.within(home, q.x, q.base || q.y)) || like[0];
    return Object.assign({ o, sit: !!o && G.FURNITURE[o.id].use === 'sit' }, (o && o.stands.find((t) => !no(t))) || H.closest(map, at.x, at.y, no) || bed);
  }
  /** 正挡在门口的那一格。 */
  F.gateway = (t) => H.map.doors.some((d) => d.inside.x === t.x && d.inside.y === t.y);
  /** 到地方了：有凳子坐下，没有就脸朝着那样东西。 */
  function arrive(p) {
    const { o, sit } = p.spot;
    p.on = sit ? o : null;
    if (sit) p.actor.dir = G.Decor.face(o); else if (o) G.Actor.face(p.actor, (o.x + o.w / 2) * TILE, (o.base ? o.base - 1 : o.y + o.h / 2) * TILE); else p.actor.dir = 'down';
  }
  /** 一下子就在该在的地方：刚醒来、刚布置完。 */
  function settle(p) {
    p.on = p.spot = null;
    p.spot = (F.yard && F.yard.spot(p)) || greet(p);
    G.Actor.place(p.actor, p.spot.x, p.spot.y);
    arrive(p);
  }

  F.chat = (o) => {
    const p = o.who;
    if (p.id === 'zhou' && G.Zhou.again()) return;      // 刚跟他说过话：给他换衣裳
    if (!p.on) { G.Actor.face(p.actor, G.player.x, G.player.y); p.hold = TALK; }
    G.bus.emit('home:say', { name: p.name, text: p.lines[p.n++ % p.lines.length], who: p });
  };
  /** 这件上头坐着谁。 */
  F.on = (o) => F.list.find((p) => p.on === o) || null;
  /** 坐得下两个人：来的人只占一头，另一头总给她留着。 */
  F.roomy = (o) => G.FURNITURE[o.id].seats > 1;
  /** 摸摸院子里的猫。 */
  F.stroke = (o) => {
    const c = o.who, first = G.Cats.pet(G.state, c.id, true);
    c.glad = 1.8; c.hold = 2.2;
    G.bus.emit('cat:pet', { id: c.id, name: c.name, first, x: c.actor.x, y: c.actor.y, nest: true });
  };

  // ---------- 进屋、出门 ----------

  /** 醒来：来串门的先安顿好，再是院子里的。c 见 D.caller。 */
  F.wake = (s) => {
    const c = G.Decor.caller(s);
    if (c) { const p = (H.guest = person('call', c.name, c.lines.slice(), c.near)); Object.assign(p.actor, { seed: c.seed, job: c.job || '' }); settle(p); }
    F.come(s);
  };
  /** 进了屋：院子里该有谁。 */
  F.come = (s) => { if (F.yard) F.yard.come(s); attach(); };
  /** 屋子重搭过（摆了家具、盖大了）：地图是新的，记着的凳子不算数了，各人重新找地方。 */
  F.settle = () => { for (const p of F.list) p.on = p.spot = null; F.list.forEach(settle); if (F.yard) F.yard.settle(); attach(); };
  /** 整间屋转了一面：各人还在原来那格、坐着的还坐着。k 是换坐标的那几样，见 H.face。 */
  F.turn = (k) => {
    for (const p of F.list) {
      k.actor(p.actor);
      if (p.spot) Object.assign(p.spot, k.tile(p.spot), { o: k.same(p.spot.o) });
      p.on = k.same(p.on) || null;
      if (p.on) p.actor.dir = G.Decor.face(p.on);
    }
    if (F.yard) F.yard.turn(k);
    attach();
  };
  /** 歇了一觉，钟走了：该走的走。 */
  F.later = (s) => { if (F.yard) F.yard.later(s); attach(); };
  F.update = (dt) => { if (F.yard) F.yard.update(dt); };
  F.clear = () => { F.list = []; F.cat = F.fly = H.guest = null; };

  F.kit = { mark, thing, person, settle, arrive };      // 院子里的动静也用这些
})(globalThis.G = globalThis.G || {});
