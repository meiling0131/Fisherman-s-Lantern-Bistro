// 二楼客栈：楼上的地图、上楼下楼、客房和住客、小二。不依赖 DOM。
// 二楼和一楼用同一套格子坐标，画的时候往上提 I.LIFT 像素；人在几楼看 actor.floor（2 是二楼，别的都是地面）。
// state.inn = { rooms: [{ st: free 空着 | in 住着 | dirty 没收拾, seed, town, ask: '' | water | dish, happy }], stays 住过几回, notes 留言簿 }
// 走在路上的住客 I.guests 是运行时的，不进存档；进了房才算住下。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const I = (G.Inn = {});
  I.LIFT = 32;
  I.FROM = 17;                                   // 几点起有人来住店
  I.TO = 22;                                     // 几点以后没人来了
  I.HUSH = 22.5;                                 // 这以后都睡下了，不再要东西
  const OUT = [6.5, 8.5];                        // 早上几点退房
  const HAPPY = 1.25, DISH = 1.5;                // 要的东西送到了，房钱多给；热菜按菜价的几倍付
  const ASKS = 0.75;                             // 几成的住客会开口要东西
  const BREAKFAST = 0.6;                         // 几成的住客吃了早饭再走
  const GAP = [6, 16];                           // 两位住客前后隔几秒
  const BOOK = 12;                               // 留言簿留最近几条
  const FOOT = { x: 24, y: 13 }, LANDING = { x: 24, y: 14 };      // 楼梯底下、楼梯口站的地方

  /** 五间客房：里头的地方、门、床、桌子、住客坐的椅子、进去站的那一格。最后一间是上房。 */
  I.ROOMS = [
    { x: 18, y: 12, w: 3, h: 2, door: [19, 14], bed: [18, 12], table: [20, 12], seat: [20, 13], at: [19, 13] },
    { x: 27, y: 12, w: 3, h: 2, door: [28, 14], bed: [29, 12], table: [27, 12], seat: [27, 13], at: [28, 13] },
    { x: 18, y: 18, w: 3, h: 2, door: [19, 17], bed: [18, 18], table: [20, 19], seat: [20, 18], at: [19, 18] },
    { x: 27, y: 18, w: 3, h: 2, door: [28, 17], bed: [29, 18], table: [27, 19], seat: [27, 18], at: [28, 18] },
    { x: 22, y: 18, w: 4, h: 2, door: [24, 17], bed: [22, 18], table: [25, 19], seat: [25, 18], at: [24, 18] },
  ];
  const NOTES = {
    happy: ['夜里想喝口热的，热水就到了。', '被窝里有太阳的味道，一觉睡到天亮。', '菜是热的，人也是热的。', '推开窗就是河，舍不得走。', '下回带我娘一起来住。', '给家里写信，头一句就是这间店。', '床软，水热，老板娘好说话。', '楼下那口汤，我在楼上闻着就饿了。'],
    plain: ['一夜好睡。', '窗外有灯，睡得踏实。', '赶路的人，有张床就很好。', '听了一夜的潮声。', '楼梯有点响，不过挺好。', '清早的河面上全是雾，好看。'],
    sand: ['从沙漠里来，头一回听着水声睡觉。', '月牙镇夜里冷，这儿的被窝真暖。', '窗外那么多水，像做梦一样。', '骆驼要是也能上楼就好了。', '回去要告诉镇上的人，这儿有张好床。'],
    snow: ['从雪山下来，这儿的风是软的。', '云顶镇这会儿还下着雪，我在这儿开着窗睡。', '早上看见河没有冻住，愣了好一会儿。', '带了一把沙棘给老板娘，放在桌上了。', '楼下的热汤，走之前再喝一碗。'],
  };

  const FAR = 1.2, ABROAD = 2;                   // 外地来的多付几成；出远门的人，投宿的比例翻几倍

  /** 房间的名字，挂在门牌上。 */
  I.NAMES = ['听潮', '枕月', '观鱼', '望山', '渔火'];
  I.map = null;
  I.guests = [];                                 // { room, actor, stage: come | climb | stay | go | away, day 哪天来的, out 几点走, ask 几点开口, bed 躺下了 }
  let gap = 0;
  let bill = { day: 0, n: 0, coins: 0 };         // 今早退了几位、一共收了多少
  const center = (t) => t * TILE + 8;

  I.level = (s) => s.buildings.inn;
  /** 有几间客房；住一晚多少钱。 */
  I.count = (s) => G.BUILDINGS.inn.rooms[I.level(s)];
  I.price = (s) => G.BUILDINGS.inn.price[I.level(s)];

  // ---------- 楼上的地图 ----------

  function build(s) {
    const w = G.map.w, h = G.map.h;
    const map = { w, h, terrain: new Uint8Array(w * h).fill(G.T.FLOOR), zone: new Uint8Array(w * h), deck: new Uint8Array(w * h), blocked: new Uint8Array(w * h).fill(1), slow: new Uint8Array(w * h), objects: [] };
    const open = (x, y) => { map.blocked[y * w + x] = 0; };
    for (let y = 15; y <= 16; y++) for (let x = 18; x <= 29; x++) open(x, y);            // 走廊
    for (let x = 22; x <= 25; x++) open(x, 14);                                          // 楼梯口
    I.ROOMS.slice(0, I.count(s)).forEach((r, id) => {
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) open(x, y);
      open(r.door[0], r.door[1]);
      for (const [x, y] of [r.bed, [r.bed[0], r.bed[1] + 1], r.table]) map.blocked[y * w + x] = 1;
      map.objects.push({ floor: 2, act: 'room', id, x: r.x, y: r.y, w: r.w, h: r.h, tall: 8, stands: [{ x: r.at[0], y: r.at[1] }] });
    });
    map.objects.push({ floor: 2, act: 'down', x: 23, y: 12, w: 2, h: 2, stands: [LANDING, { x: 23, y: 14 }] });
    map.objects.push({ floor: 2, act: 'desk', x: 25, y: 12, w: 1, h: 2, tall: 8, stands: [{ x: 25, y: 14 }] });
    return map;
  }
  /** 房间数跟着客栈等级走；写坏的当空房。 */
  function sync(s) {
    const old = Array.isArray(s.inn.rooms) ? s.inn.rooms : [];
    s.inn.rooms = Array.from({ length: I.count(s) }, (_, i) => {
      const r = old[i] || {}, ok = ['free', 'in', 'dirty'].includes(r.st);
      return { st: ok ? r.st : 'free', seed: r.seed || 0, town: r.town || '', ask: r.st === 'in' && (r.ask === 'water' || r.ask === 'dish') ? r.ask : '', happy: r.happy ? 1 : 0 };
    });
  }
  /** 盖好、加盖以后：重排楼上。 */
  I.refresh = (s) => { sync(s); I.map = I.level(s) ? build(s) : null; };
  /** 开局、每天早上：住着的人还在房里。 */
  I.init = (_, s) => {
    I.refresh(s);
    I.guests.length = 0;
    gap = G.randRange(2, 8);
    bill = { day: 0, n: 0, coins: 0 };
    s.inn.rooms.forEach((r, i) => {
      if (r.st !== 'in') return;
      const g = guest(s, i, r.seed, r.town);
      g.stage = 'stay';
      g.day = s.clock > OUT[1] ? s.day : s.day - 1;
      g.actor.floor = 2;
      G.Actor.place(g.actor, ...I.ROOMS[i].seat);
    });
  };

  // ---------- 上楼下楼 ----------

  /** 换一层：到了先站住，推着的摇杆松一下（或者换个方向）再走，免得一头又撞回楼梯上。 */
  function shift(a, floor, t) {
    a.floor = floor;
    G.Actor.place(a, t.x, t.y);
    a.dir = 'down';
    if (a === G.player) { a.hush = a.steer; a.intent = null; G.bus.emit('floor', { floor }); }
  }
  I.up = (a) => shift(a, 2, LANDING);
  I.down = (a) => shift(a, 1, FOOT);
  /** 老板娘还在楼上的话，先让她下来（要睡了、阿舟到了）。 */
  I.leave = () => { if (G.player && G.player.floor === 2) I.down(G.player); };
  /** 走到哪一格能换到那一层。 */
  I.steps = (floor) => (floor === 2 ? FOOT : LANDING);
  /** 这个点（二楼的坐标）在不在楼里。 */
  I.over = (x, y) => x >= 17 * TILE && x < 31 * TILE && y >= 11 * TILE && y < 21 * TILE;
  /** 推着摇杆往楼梯上顶：上楼，或者下楼。 */
  function climb(p) {
    const q = p.steer, top = (p.floor === 2 ? LANDING : FOOT).y * TILE, x = Math.floor(p.x / TILE);
    if (!q || p.hush || p.serve || q.y > -0.4 || (x !== 23 && x !== 24) || p.y < top || p.y > top + 5) return;
    if (p.floor === 2) I.down(p); else I.up(p);
  }

  // ---------- 客房 ----------

  /** 端哪道上去：便宜的先端，一样价钱就端多的。没有现成的返回空串。 */
  function spare(s) {
    return Object.keys(s.dishes).filter((id) => s.dishes[id] > 0).sort((a, b) => G.RECIPES[a].price - G.RECIPES[b].price || s.dishes[b] - s.dishes[a])[0] || '';
  }
  /** 楼上有什么事：{ room, kind: water | dish | bed }。做得了的排前头。 */
  I.todo = (s) => {
    const list = [];
    s.inn.rooms.forEach((r, room) => { if (r.ask) list.push({ room, kind: r.ask, ok: r.ask === 'water' || !!spare(s) }); else if (r.st === 'dirty') list.push({ room, kind: 'bed', ok: true }); });
    const rank = { water: 0, dish: 1, bed: 2 };
    return list.sort((a, b) => b.ok - a.ok || rank[a.kind] - rank[b.kind]);
  };
  /** 这间房眼下要老板娘做什么：送热水、送菜、铺床；没事是空串。 */
  I.need = (s, room) => {
    const r = s.inn.rooms[room];
    return !r ? '' : r.ask === 'water' ? '送热水' : r.ask === 'dish' ? '送菜' : r.st === 'dirty' ? '铺床' : '';
  };
  /** 把住客要的送到。返回 { ok, id 哪道菜, coins }；没有现成的菜是 { ok: false, why: 'dish' }；没要东西是 null。 */
  I.give = (s, room) => {
    const r = s.inn.rooms[room];
    if (!r || !r.ask) return null;
    const kind = r.ask, id = kind === 'dish' ? spare(s) : '';
    if (kind === 'dish' && !id) return { ok: false, why: 'dish' };
    let coins = 0;
    if (id) {
      coins = Math.round(G.menuPrice(s, id) * DISH);
      if (--s.dishes[id] <= 0) delete s.dishes[id];
      for (const o of [s.fine, s.daily.premium]) if (o[id] > (s.dishes[id] || 0)) { if (s.dishes[id]) o[id] = s.dishes[id]; else delete o[id]; }
      G.addCoins(s, coins, true);
      s.daily.inn += coins;
    }
    r.ask = '';
    r.happy = 1;
    G.bus.emit('inn:give', { room, kind, id, coins });
    return { ok: true, id, coins };
  };
  /** 铺床：收拾好了才能再住人。 */
  I.tidy = (s, room) => {
    const r = s.inn.rooms[room];
    if (!r || r.st !== 'dirty') return false;
    r.st = 'free';
    G.bus.emit('inn:tidy', { room });
    return true;
  };

  // ---------- 住客 ----------

  function guest(s, room, seed, town) {
    const at = G.pick(G.map.spots.spawn);
    const g = { room, town: town || '', actor: G.Actor.create('customer', center(at.x), center(at.y)), seed, stage: 'come', day: s.day, out: G.randRange(OUT[0], OUT[1]), ask: -1, bed: false };
    I.guests.push(g);
    return g;
  }
  /** 走到那一格：到了返回 true；找不到路直接挪过去。 */
  function walk(a, map, x, y) {
    const t = G.Actor.tileOf(a), key = x + ',' + y;
    if (a.moving && a.goal === key) return false;
    if (t.x === x && t.y === y && !a.moving) return true;
    a.goal = key;
    if (!G.Actor.goTo(a, map, x, y, { avoidWater: true })) G.Actor.place(a, x, y);
    return false;
  }

  function checkout(s, g) {
    const r = s.inn.rooms[g.room], coins = Math.round(I.price(s) * (r.happy ? HAPPY : 1) * (r.town ? FAR : 1) * G.Cats.rent(s));
    const plain = G.pick(NOTES[r.town || (r.happy ? 'happy' : 'plain')].filter((t) => !s.inn.notes.slice(0, 4).some((n) => n.text === t)));
    const text = G.Cats.note(s, g.room) || plain;      // 有时候写的是猫
    G.addCoins(s, coins, true);
    s.daily.inn += coins;
    s.inn.stays++;
    s.inn.notes.unshift({ day: s.day, text });
    s.inn.notes.length = Math.min(BOOK, s.inn.notes.length);
    const happy = r.happy;
    Object.assign(r, { st: 'dirty', ask: '', happy: 0, seed: 0, town: '' });
    G.bus.emit('inn:pay', { room: g.room, coins, happy, text });
    if (bill.day !== s.day) bill = { day: s.day, n: 0, coins: 0 };
    bill.n++;
    bill.coins += coins;
    if (!I.guests.some((q) => q !== g && q.stage === 'stay' && q.day < s.day)) G.bus.emit('inn:morning', { n: bill.n, coins: bill.coins });
  }

  function live(s, g, dt) {
    const a = g.actor, home = I.ROOMS[g.room], r = s.inn.rooms[g.room], clock = s.clock;
    G.Actor.update(a, a.floor === 2 ? I.map : G.map, dt);
    if (g.stage === 'come') { if (walk(a, G.map, FOOT.x, FOOT.y)) { I.up(a); g.stage = 'climb'; } return true; }
    if (g.stage === 'climb') {
      if (!walk(a, I.map, home.seat[0], home.seat[1])) return true;
      g.stage = 'stay';
      a.dir = 'down';
      Object.assign(r, { st: 'in', seed: g.seed, town: g.town, ask: '', happy: 0 });
      g.ask = G.chance(ASKS) ? clock + G.randRange(0.3, 1.2) : -1;
      G.bus.emit('inn:in', { room: g.room });
      return true;
    }
    if (g.stage === 'stay') {
      g.bed = clock >= I.HUSH || clock < g.out;
      if (g.ask > 0 && clock >= g.ask) { g.ask = -1; if (clock < I.HUSH) { r.ask = G.chance(0.5) ? 'water' : 'dish'; G.bus.emit('inn:ask', { room: g.room, kind: r.ask }); } }
      if (s.day > g.day && clock >= g.out && clock < 12) { g.bed = false; checkout(s, g); g.stage = 'go'; }
      return true;
    }
    if (g.stage === 'go') {
      if (!walk(a, I.map, LANDING.x, LANDING.y)) return true;
      I.down(a);
      if (G.chance(BREAKFAST) && G.Hours.admit(s) && G.Orders.room(s) && G.Restaurant.spawn('traveler', { from: FOOT, seed: g.seed, town: g.town, easy: true })) return false;      // 吃了早饭再走
      g.stage = 'away';
      return true;
    }
    const out = G.map.spots.spawn[0];
    return !walk(a, G.map, out.x, out.y);
  }

  I.update = (dt, s) => {
    if (!I.map) return;
    climb(G.player);
    for (let i = 0; i < I.guests.length; i++) if (!live(s, I.guests[i], dt)) I.guests.splice(i--, 1);
    if (s.clock < I.FROM || s.clock >= I.TO || G.Tale.night) return;
    const free = s.inn.rooms.findIndex((r, i) => r.st === 'free' && !I.guests.some((g) => g.room === i && g.stage !== 'go' && g.stage !== 'away'));
    if (free < 0) return;
    gap -= dt;
    if (gap > 0) return;
    gap = G.randRange(GAP[0], GAP[1]);
    guest(s, free, G.randInt(1, 999999), G.Flavor.visitor(s, ABROAD));
  };

  /** 睡到第二天（只改数据）：晚上照样有人来住；雇了小二的，房间收拾了、要的东西也送了。在翻日子之前调。 */
  I.overnight = (s) => {
    const page = G.Residents.count(s, 'page') > 0;
    for (const r of s.inn.rooms) {
      if (r.st === 'dirty' && page) r.st = 'free';
      if (r.st === 'free' && s.clock < I.TO - 1) Object.assign(r, { st: 'in', seed: G.randInt(1, 999999), town: G.Flavor.visitor(s, ABROAD), happy: page ? 1 : 0 });
      else if (r.ask && page) r.happy = 1;
      r.ask = '';
    }
  };

  // ---------- 小二 ----------

  /** 小二的一步：有事去办，没事在楼梯口等着。 */
  I.page = (n, dt, s) => {
    const a = n.actor;
    if (a.floor !== 2) { if (walk(a, G.map, FOOT.x, FOOT.y)) I.up(a); return; }
    const job = I.todo(s).find((q) => q.ok), at = job ? I.ROOMS[job.room].at : [23, 14];
    if (!walk(a, I.map, at[0], at[1])) return;
    if (!job) { a.dir = 'down'; return; }
    n.think += dt;
    if (n.think < 0.8) return;
    n.think = 0;
    a.act = { type: 'grab', t: 0, dur: 0.3 };
    if (job.kind === 'bed') I.tidy(s, job.room); else I.give(s, job.room);
    G.Residents.book(s, n.res).room++;
  };
  /** 收工了、换岗了：还在楼上的先下来。下来了返回 true。 */
  I.off = (n) => {
    const a = n.actor;
    if (a.floor !== 2) return true;
    if (!I.map) { I.down(a); return true; }
    if (walk(a, I.map, LANDING.x, LANDING.y)) { I.down(a); n.dest = null; }
    return false;
  };
})(globalThis.G = globalThis.G || {});
