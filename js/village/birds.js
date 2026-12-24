// 麻雀：歇着的白天，一群落到自家地里啄菜。跑到跟前就飞：头一回换个地方接着啄，再惊一回才走，掉下嘴里叼的米。
// 不去管它们，啄一阵自己就走，菜一棵不少。state.daily.farm.birds = 今天来过几群；麻雀是运行时的，不进存档。不依赖 DOM。
// 画在 view/farm.js，提示和大按钮在 ui/farm.js。
(function (G) {
  'use strict';

  const TILE = G.TILE, F = G.Farm;
  const B = (G.Birds = { list: [] });          // 一只：{ i 落在第几格, x y 落脚的地方, fx fy 从哪飞过来, t 飞了、啄了多久, dur 这一程要飞多久, st fly 正飞着 | sit 落着 | off 走了, left 还要惊几回, side 飞走时往哪边 }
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

  let age = 0, got = 0, hunting = false;       // 这群来了多久；掉下几份米了；正追着赶

  const spot = (i) => { const c = F.at(i); return { x: c.x * TILE + 8, y: c.y * TILE + 9 }; };
  /** 种着东西的格子。 */
  const planted = (s) => [...Array(F.N).keys()].filter((i) => F.free(s, i) && F.stage(s, i) >= 0);
  const left = () => B.list.filter((b) => b.st !== 'off');

  /** 该来第几群了；这会儿不来是 -1。雨天不来，雪天找吃的照来；鱼汛里不来，两头顾不上。 */
  function due(s) {
    if (s.open || G.Events.run || (s.daily.weather === '小雨' && G.Year.season(s) !== 'winter')) return -1;
    const k = COMES.findIndex(([from, to], i) => i >= s.daily.farm.birds && s.clock >= from + G.hash2(s.day, 61 + i) && s.clock < to);
    return k > 0 && (G.hash2(s.day, 67) > OFTEN || s.daily.farm.hold.length || s.daily.farm.guests) ? -1 : k;      // 有人来摘菜的那天，午后不来
  }
  function come(s, k) {
    const cells = G.shuffle(planted(s)), n = Math.min(cells.length, 5 + F.beds(s));
    if (cells.length < LEAST) return;
    s.daily.farm.birds = k + 1;
    age = got = 0;
    B.list = cells.slice(0, n).map((i, j) => fly({ left: NERVE, x: (F.AT.x + F.AT.w) * TILE + 60 + j * 9, y: F.AT.y * TILE - 50 - (j % 3) * 14 }, i));
    emit('birds:come', { n });
  }
  /** 从现在的地方飞去第 i 格。 */
  function fly(b, i) {
    const to = spot(i), d = G.dist(b.x, b.y, to.x, to.y);
    return Object.assign(b, { i, fx: b.x, fy: b.y, x: to.x, y: to.y, t: 0, dur: 0.25 + d / SPEED, st: 'fly' });
  }
  /** 飞走：往离人远的那边。 */
  const off = (b) => Object.assign(b, { st: 'off', fx: b.x, fy: b.y, t: 0, dur: AWAY, side: b.x < G.player.x ? -1 : 1 });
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
    if (to >= 0) { fly(b, to); emit('birds:hop', { x, y }); return; }
    off(b);
    got++;
    G.addItem(s, ITEM, 1);
    emit('birds:off', { x, y, item: ITEM, n: 1, k: got });
    if (left().length) return;
    G.addItem(s, ITEM, got);
    G.Auto.log(s, 'farm', got * 2);
    emit('birds:clear', { x, y, item: ITEM, n: got, birds: got });
  }

  /** 每帧。人在外镇的时候不走这儿。 */
  B.update = (dt, s) => {
    if (!B.list.length) { const k = due(s); if (k >= 0) come(s, k); return; }
    const p = G.player, rest = left();
    age += dt;
    if (rest.length && (s.open || age > STAY)) { rest.forEach(off); hunting = false; emit('birds:leave', { n: rest.length }); }
    for (const b of B.list) {
      b.t += dt;
      if (b.st === 'fly' && b.t >= b.dur) { b.st = 'sit'; b.t = 0; } else if (b.st === 'sit' && p.floor !== 2 && G.dist(p.x, p.y, b.x, b.y) < SCARE) startle(s, b);
    }
    B.list = B.list.filter((b) => b.st !== 'off' || b.t < b.dur);
    if (hunting) pursue(p);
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

  /** 开局、换了一天：都不带过来。 */
  B.init = () => { B.list = []; hunting = false; };
})(globalThis.G = globalThis.G || {});
