// 麻雀：歇着的白天，一群落到自家地里啄菜。跑到跟前就飞：头一回换个地方接着啄，再惊一回才走，掉下嘴里叼的米。
// 不去管它们，啄一阵自己就走，菜一棵不少。请了农人的，他瞧见了就跑过去，一嗓子全轰飞。state.daily.farm.birds = 今天来过几群；麻雀是运行时的，不进存档。不依赖 DOM。
// 画在 view/farm.js，提示和大按钮在 ui/farm.js。
(function (G) {
  'use strict';

  const TILE = G.TILE, F = G.Farm;
  const B = (G.Birds = { list: [], by: null });      // by：正跑去赶的农人（G.npcs 里那一位）
  // list 里一只：{ i 落在第几格, x y 落脚的地方, fx fy 从哪飞过来, t 飞了、啄了多久, dur 这一程要飞多久, st fly 正飞着 | sit 落着 | off 走了, left 还要惊几回, side 飞走时往哪边 }
  const emit = (evt, e) => G.bus.emit(evt, e);

  const COMES = [[7.2, 9.6], [14.3, 16.2]];    // 上午一群、午后一群：从几点起，过了几点就不来了
  const LEAST = 6;                             // 地里种着这么多格才来
  const OFTEN = 0.6;                           // 午后那群几成的日子来
  const NERVE = 2;                             // 惊几回才走
  const SCARE = 24;                            // 离这么近就惊（像素）
  const HOP = 3;                               // 换地方，最好飞出这么多格
  const STAY = 26;                             // 没人管，待多久（秒）
  const SPEED = 130, AWAY = 1.5;               // 飞多快（像素/秒）；飞走要多久才看不见（秒）
  const ITEM = 'rice';

  const NOTICE = 1.2, YIELD = 3;               // 落下来多久，农人才瞧见；她动过手，歇手多久他才来（秒）
  const WAVE = 170;                            // 一嗓子传多快（像素/秒）：离得近的先飞

  let age = 0, got = 0, hunting = false;       // 这群来了多久；掉下几份米了；正追着赶
  let down = 0, quiet = 0;                     // 落下来多久了；她上回惊它们过去多久了

  const spot = (i) => { const c = F.at(i); return { x: c.x * TILE + 8, y: c.y * TILE + 9 }; };
  /** 种着东西的格子。 */
  const planted = (s) => [...Array(F.N).keys()].filter((i) => F.free(s, i) && F.stage(s, i) >= 0);
  const left = () => B.list.filter((b) => b.st !== 'off');

  /** 该来第几群了；这会儿不来是 -1。雨天不来，雪天找吃的照来；鱼汛里不来，两头顾不上。 */
  function due(s) {
    if (s.open || G.Events.run || (s.daily.weather === '小雨' && G.Year.season(s) !== 'winter')) return -1;
    const k = COMES.findIndex(([from, to], i) => i >= s.daily.farm.birds && s.clock >= from + G.hash2(s.day, 61 + i) && s.clock < to);
    return k > 0 && (G.hash2(s.day, 67) > OFTEN || s.daily.farm.hold.length || s.daily.farm.guests) ? -1 : k;      // 有人摘菜的那天，午后不来
  }
  function come(s, k) {
    const cells = G.shuffle(planted(s)), n = Math.min(cells.length, 5 + F.beds(s));
    if (cells.length < LEAST) return;
    s.daily.farm.birds = k + 1;
    age = got = down = 0; quiet = YIELD;
    B.list = cells.slice(0, n).map((i, j) => fly({ left: NERVE, x: (F.AT.x + F.AT.w) * TILE + 60 + j * 9, y: F.AT.y * TILE - 50 - (j % 3) * 14 }, i));
    emit('birds:come', { n });
  }
  /** 从现在的地方飞去第 i 格。 */
  function fly(b, i) {
    const to = spot(i), d = G.dist(b.x, b.y, to.x, to.y);
    return Object.assign(b, { i, fx: b.x, fy: b.y, x: to.x, y: to.y, t: 0, dur: 0.25 + d / SPEED, st: 'fly' });
  }
  /** 飞走：往离人 a 远的那边，隔 wait 秒才起飞。半空里的，从半空里走。 */
  function off(b, a, wait) {
    if (b.st === 'fly') { const u = Math.min(1, b.t / b.dur); b.x = G.lerp(b.fx, b.x, u); b.y = G.lerp(b.fy, b.y, u); }
    return Object.assign(b, { st: 'off', fx: b.x, fy: b.y, t: -wait || 0, dur: AWAY, side: b.x < a.x ? -1 : 1 });
  }
  /** 换去哪一格：没别的鸟、离人也远的里头，飞出 HOP 格的随便挑一个；都不够远，就去最远的。 */
  function elsewhere(s, b) {
    const p = G.player, far = (i) => { const c = spot(i); return G.dist(c.x, c.y, b.x, b.y); }, busy = new Set(B.list.map((q) => q.i));
    const list = planted(s).filter((i) => { const c = spot(i); return !busy.has(i) && G.dist(c.x, c.y, p.x, p.y) > SCARE + 8; }).sort((u, v) => far(v) - far(u));
    const good = list.filter((i) => far(i) >= HOP * TILE);
    return good.length ? G.pick(good) : list.length ? list[0] : -1;
  }
  /** 惊了一只。 */
  function startle(s, b) {
    const x = b.x, y = b.y, to = --b.left > 0 ? elsewhere(s, b) : -1;
    quiet = 0;
    if (to >= 0) { fly(b, to); emit('birds:hop', { x, y }); return; }
    off(b, G.player);
    got++;
    G.addItem(s, ITEM, 1);
    emit('birds:off', { x, y, item: ITEM, n: 1, k: got });
    if (!left().length) cleared(s, x, y);
  }
  /** 一只不剩，她赶走几只，再添几份。 */
  function cleared(s, x, y) {
    G.addItem(s, ITEM, got);
    G.Auto.log(s, 'farm', got * 2);
    emit('birds:clear', { x, y, item: ITEM, n: got, birds: got });
  }

  /** 每帧。人在外镇的时候不走这儿。 */
  B.update = (dt, s) => {
    if (!B.list.length) { const k = due(s); if (k >= 0) come(s, k); return; }
    const p = G.player, rest = left();
    age += dt; quiet += dt;
    if (rest.some((b) => b.st === 'sit')) down += dt;
    if (rest.length && (s.open || age > STAY)) { rest.forEach((b) => off(b, p)); hunting = false; emit('birds:leave', { n: rest.length }); }
    for (const b of B.list) {
      b.t += dt;
      if (b.st === 'fly' && b.t >= b.dur) { b.st = 'sit'; b.t = 0; } else if (b.st === 'sit' && p.floor !== 2 && G.dist(p.x, p.y, b.x, b.y) < SCARE) startle(s, b);
    }
    B.list = B.list.filter((b) => b.st !== 'off' || b.t < b.dur);
    if (hunting) pursue(p);
    if (B.by && (!left().length || !free(s, B.by))) B.by = null;
  };

  // ---------- 去赶 ----------

  B.chasing = () => hunting;
  /** 哪只近往哪只跑，直到一只不剩。推一下摇杆、点了别处就停。 */
  B.chase = () => { if (G.player.floor === 2) return G.Sim.down(B.chase); hunting = left().length > 0; age = Math.min(age, STAY / 2); if (hunting) seek(G.player); };
  B.stop = () => { const p = G.player; hunting = false; if (p.intent && p.intent.birds) { G.Actor.stop(p); p.intent = null; } };
  function seek(p) {
    const b = left().sort((u, v) => G.dist(u.x, u.y, p.x, p.y) - G.dist(v.x, v.y, p.x, p.y))[0];
    if (b && G.Sim.walk(b.x, b.y, null, SCARE - 10, true) === 'move') p.intent.birds = b;
  }
  function pursue(p) {
    if (!left().length || p.steer || (p.intent && !p.intent.birds)) { hunting = false; return; }
    if (!p.intent || p.intent.birds.st === 'off' || G.dist(p.intent.x, p.intent.y, p.intent.birds.x, p.intent.birds.y) > 1) seek(p);      // 追着的那只挪了地方，跟着改道
  }

  // ---------- 农人来赶 ----------
  // 她正赶着，就让给她；两位三位里头，只去离得最近的一位。走路见 residents.js 的 shoo。

  const far = (n, b) => G.dist(n.actor.x, n.actor.y, b.x, b.y), nearest = (n) => left().sort((u, v) => far(n, u) - far(n, v))[0];
  /** 这一位上着工。 */
  const free = (s, n) => { const { from, to } = G.JOBS.farmer; return n.res.job === 'farmer' && !n.inside && s.clock >= from && s.clock < to; };
  /** 归哪位农人去赶；都没上工是 null。 */
  B.hand = (s) => (B.by && free(s, B.by) ? B.by : G.npcs.filter((n) => left().length && free(s, n)).sort((u, v) => far(u, nearest(u)) - far(v, nearest(v)))[0] || null);
  /** 有农人管，用不着她。 */
  B.minded = (s) => !hunting && quiet >= YIELD && !!B.hand(s);
  /** 农人 n 这会儿要不要去赶：要去，返回离他最近的那只。 */
  B.call = (s, n) => {
    const go = left().length > 0 && down >= NOTICE && B.minded(s) && B.hand(s) === n;
    if (go) B.by = n; else if (B.by === n) B.by = null;
    return go ? nearest(n) : null;
  };
  /** 他到了跟前没有。 */
  B.reach = (n, b) => far(n, b) < SCARE;
  /** 他一嗓子，一轮全轰飞。两只掉一份米，记在他账上；她先赶走的那几只，照样算她的。 */
  B.shoo = (s, n) => {
    const { x, y } = n.actor, rest = left(), k = rest.length, rice = Math.floor(k / 2), w = G.Residents.book(s, n.res);
    for (const b of rest) off(b, n.actor, far(n, b) / WAVE);
    B.by = null;
    if (rice) { G.addItem(s, ITEM, rice); G.Auto.log(s, 'farm', rice); w.got[ITEM] = (w.got[ITEM] || 0) + rice; }
    w.shoo = (w.shoo || 0) + k;
    emit('birds:shoo', { resident: n.res, x, y, n: k, item: ITEM, got: rice });
    if (got) cleared(s, x, y);
  };

  /** 开局、换了一天：都不带过来。 */
  B.init = () => { B.list = []; B.by = null; hunting = false; };
})(globalThis.G = globalThis.G || {});
