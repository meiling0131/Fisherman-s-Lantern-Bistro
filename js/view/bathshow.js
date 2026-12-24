// 温泉馆里的人和手上的事，一帧一帧画的：泡着的客人、换衣裳的、烫得跳脚的、帮手、她自己、隔壁那一口的阿舟；竹筒里出来的水、水温条、头顶的花苞、蛋篮、扔下去的药包；
// 半夜的小家伙和它留下的东西；开了花、烫着了、付了钱，各溅点什么。院子和水面在 view/bathview.js，话在 ui/bathtalk.js。晚到的。
(function (G) {
  'use strict';

  const V = G.BathView, R = G.Render, A = G.BathArt, B = G.Bath, S = G.Sprites, Px = G.Px, TILE = G.TILE, { wg } = R;
  const X = B.YARD.x * TILE, Y = B.YARD.y * TILE;
  const PO = { skin: 1, hair: 4, style: 'bun', shirtColor: '#8b6fc0', pantsColor: '#5f4a8a', cut: 'dress', apron: true };      // 守温泉的温婆婆
  const GAUGE = { spring: [35, 70], fence: [97, 70], herb: [36, 19], big: [99, 19] };                                          // 水温条的左上角，院子里的点
  const BASKET = [31, 109], BOWL = [42, 112];                                                                                   // 蛋篮、碗的底边正中

  // ---------- 人 ----------

  /** 这位长什么样。 */
  V.look = (g) => g.look || (g.look = g.who === 'po' ? PO : g.who === 'father' ? S.OLD_ZHOU : g.town ? G.TownArt.stranger(g.town, g.seed) : S.look(g.seed));
  const wraps = new WeakMap(), wrap = (look) => wraps.get(look) || (wraps.set(look, A.wrap(look)), wraps.get(look));
  /** 泡得怎么样，脸上是哪一副。 */
  V.mood = (g) => { const { t } = g.tub, off = t < g.lo ? t - g.lo : t > g.hi ? t - g.hi : 0; return off < -2 ? 'cold' : off > 0.8 ? 'hot' : off ? 'so' : g.warm >= 1 || g.flowers ? 'bliss' : 'good'; };

  let put = null;                                // 这一帧的 add
  /** 泡在水里的一位：露着肩膀，水面荡一圈。 */
  function soaking(a, look, mood, herb, salt) {
    const x = Math.round(a.x), y = Math.round(a.y), shiver = mood === 'cold' ? Math.floor(R.time * 14) % 2 : 0;
    put(a.y, A.bather(look, mood, Math.floor(R.time * 0.9 + salt * 0.37) % 2), x - 9 + shiver, y - 19);
    put(a.y + 0.01, A.ripple(Math.floor(R.time * 2 + salt) % 3, herb), x - 13, y - 4);
  }
  function people(queue) {
    if (!V.seen()) return;
    for (const g of B.guests) {
      const look = V.look(g);
      if (g.st === 'soak') continue;                                  // 在水里的，见 things
      if (g.st === 'hot') { queue({ x: g.actor.x, y: g.actor.y, dir: 'down', moving: false, z: Math.abs(Math.sin(g.t * 9)) * 6 * Math.max(0.25, 1 - g.t) }, wrap(look)); continue; }
      queue(g.actor, g.st === 'dress' || g.st === 'out' ? wrap(look) : look);
    }
  }
  function things(add, env) {
    if (!V.seen() || !B.level(env.state)) return;
    put = add;
    const herb = (q) => (q.tint > 0.15 ? q.herb : '');
    for (const g of B.guests) if (g.st === 'soak') soaking(g.actor, V.look(g), V.mood(g), herb(g.tub), g.id);
    for (const n of G.npcs) if (n.soak) soaking(n.actor, S.look(n.res.look), n.soak.t > 4 ? 'bliss' : 'good', herb(n.soak.tub), n.res.id);
    if (B.bathing) soaking(G.player, S.her(env.state), B.steep > 6 ? 'bliss' : 'good', herb(B.bathing), 1);
    if (B.mate) { const [x, y] = B.mate.tub.def.seats[B.mate.seat]; soaking({ x: x * TILE, y: y * TILE }, S.ZHOU, B.mate.t > 6 ? 'bliss' : 'good', herb(B.mate.tub), 2); }
    if (B.level(env.state) >= 5) { const c = A.falls(env.look, Math.floor(env.time * 7) % 6), [x, y] = A.FALLS; add(Y + y, c, X + x - (c.width >> 1), Y + y + 7 - c.height); }
    house(add, env);
    beast(add, env);
    if (toss) { const k = toss.t / FLY, x = G.lerp(toss.x, toss.to[0], k), y = G.lerp(toss.y, toss.to[1], k); add(9999, A.pouch(toss.herb), Math.round(x) - 5, Math.round(y - 14 * Math.sin(Math.PI * k)) - 5); }
  }
  /** 蛋篮、碗。 */
  function house(add, env) {
    const s = env.state, state = B.doneness(), c = A.basket(state, Math.floor(env.time * 5) % 2), bob = state ? Math.round(Math.sin(env.time * 2.6)) * 0.5 : 0, [x, y] = BASKET;
    if (s.bath.day) add(Y + y, c, X + x - (c.width >> 1), Math.round(Y + y - c.height + bob) + (state === 'soft' ? 4 : 0) + (state ? 1 : 0));
    if (B.bowl) add(Y + BOWL[1], A.bowl(B.bowl), X + BOWL[0] - 8, Y + BOWL[1] - 13);
  }
  /** 半夜来的小家伙，和它留在池边的东西、一路的脚印。 */
  function beast(add, env) {
    const s = env.state, q = B.beast, id = s.bath.left;
    if (id && B.BEASTS[id]) {
      const [x, y] = [(B.LEFT.x + 0.5) * TILE, (B.LEFT.y + 0.5) * TILE], c = G.Icons.get(B.BEASTS[id].gift[0] === 'coins' ? 'coin' : B.BEASTS[id].gift[0]), up = q ? 0 : Math.round(Math.abs(Math.sin(env.time * 2.4)) * 2);
      add(-1, A.paw(id), x - 14, y + 6); add(-1, A.paw(id), x - 3, y + 14); add(-1, A.paw(id), x - 12, y + 22); add(-1, A.paw(id), x, y + 30);
      add(y, c, x - (c.width >> 1), y - c.height + 4 - up);
    }
    if (!q) return;
    const wake = q.st === 'flee', x = Math.round(q.x), y = Math.round(q.y);
    if (wake && q.t > 0.35) { const c = A.dash(q.id, Math.floor(q.t * 12) % 2); add(q.y + 20, c, x - (c.width >> 1), y - c.height + 6 - Math.round(Math.abs(Math.sin(q.t * 16)) * 4)); return; }
    const c = A.beast(q.id, wake); add(q.y, c, x - (c.width >> 1), y - c.height + 3 + (wake ? -2 : Math.round(Math.sin(env.time * 1.6) * 0.8)));
    add(q.y + 0.01, A.ripple(Math.floor(env.time * 2) % 3), x - 13, y - 3);
  }

  // ---------- 手上的事 ----------

  const FLY = 0.38;
  let toss = null;                               // 正飞着的药包 { herb, x, y 从哪儿, to: [x, y], t, done }
  /** 她把一包药扔进第 i 口池子，落了水做 done。 */
  V.toss = (herb, q, done) => { const p = G.player; if (toss) toss.done(); toss = { herb, x: p.x, y: p.y - 14, to: [(q.def.x + q.def.w / 2) * TILE, (q.def.y + q.def.h / 2) * TILE], t: 0, done }; };

  /** 竹筒里出来的水：热的冒白气，凉的发蓝。 */
  function pour(q, time) {
    if (q.def.id === 'big' && B.level(G.state) >= 5) return;           // 满级的大池，水从石头上挂下来
    const [x, y] = V.at(...A.SPOUT[q.def.id]), hot = q.v > 0, n = Math.abs(q.v) > 0.55 ? 3 : 2;
    for (let j = 0; j < 9; j++) { wg.fillStyle = (j + Math.floor(time * 20)) % 3 ? (hot ? '#ffe9d8' : '#a8d8ff') : '#ffffff'; wg.fillRect(x - (n >> 1) + (n > 2 ? 0 : 1), y - 2 + j, n, 1); }
    const r = 2 + Math.floor(time * 9) % 4;
    wg.fillStyle = '#ffffff'; wg.fillRect(x - r, y + 7, 2, 1); wg.fillRect(x + r - 1, y + 7, 2, 1); wg.fillRect(x - 1, y + 8, 3, 1);
  }
  function overlay(g, cam, time, dt) {
    if (toss && (toss.t += dt) >= FLY) { const q = toss; toss = null; q.done(); }
    if (!V.seen()) return;
    for (const q of B.tubs) if (q.v || (q.aim && q.hold <= 0 && Math.abs(q.aim - q.t) > 0.3 && B.around(q).length)) pour(q.v ? q : { def: q.def, v: q.aim > q.t ? 0.4 : -0.4 }, time);
  }

  /** 各要多少度：[[低, 高], …]。 */
  const each = (q) => B.around(q).map((g) => [g.lo, g.hi]);
  /** 夜色也盖不住的：水温条、头顶的花苞。 */
  function marks(g, cam, time) {
    if (!V.seen() || G.Panels.isOpen()) return;
    const hers = B.here(G.state);
    for (const q of B.tubs) {
      const list = B.around(q), mine = hers && B.sel === q.i;
      if (!list.length && !(mine && (q.v || q.hold > 5))) continue;
      const zone = B.band(q), [x, y] = V.at(...GAUGE[q.def.id]);
      wg.globalAlpha = mine || !hers ? 1 : 0.8;
      wg.drawImage(A.gauge(q.t, zone, list.length > 1 ? each(q) : null, mine), x, y);
      wg.globalAlpha = 1;
      if (mine) { wg.fillStyle = '#ffd65a'; const k = Math.floor(time * 3) % 2; wg.fillRect(x + 4, y - 5 - k, 5, 1); wg.fillRect(x + 5, y - 4 - k, 3, 1); wg.fillRect(x + 6, y - 3 - k, 1, 1); }
    }
    for (const o of B.guests) if (o.st === 'soak' || o.st === 'hot') { const c = A.flowers(o.flowers); wg.drawImage(c, R.sx(o.actor.x) - (c.width >> 1), R.sy(o.actor.y) - (o.st === 'hot' ? 34 : 28)); }
  }

  // ---------- 溅起来的 ----------

  const PINK = ['#ff9ab0', '#ffc4d0', '#ffd65a'], MIST = ['#ffffff', '#e8f8f4'];
  const on = G.Town.hear;
  on('bath:in', (e) => { G.Fx.ring(e.x, e.y, 0.6); R.burst(e.x, e.y - 2, 9, ['#ffffff', '#bfeef2', '#8fe0df'], 34, 130, 0.5); R.burst(e.x, e.y - 12, 8, MIST, 22, -24, 0.9); });
  on('bath:out', (e) => { R.burst(e.x, e.y - 12, 10, MIST, 24, -26, 0.9); });
  on('bath:hot', (e) => { R.burst(e.x, e.y - 6, 14, ['#ffffff', '#ffd8c8', '#bfeef2'], 52, 130, 0.6); R.burst(e.x, e.y - 24, 6, MIST, 20, -30, 1); });
  on('bath:bloom', (e) => R.burst(e.x, e.y - 24, 14, PINK, 38, 60, 0.9));
  on('bath:herb', (e) => { const c = A.HERB[e.herb]; G.Fx.ring(e.x, e.y, 0.7); R.burst(e.x, e.y, 18, [c[1], c[0], c[2]], 44, 70, 0.8); R.burst(e.x, e.y - 6, 12, [c[0], c[1]], 26, -26, 1.3); });
  on('bath:enter', () => { const p = G.player; G.Fx.ring(p.x, p.y, 0.7); R.burst(p.x, p.y - 2, 12, ['#ffffff', '#bfeef2', '#8fe0df'], 40, 130, 0.6); });
  on('bath:dip', (e) => R.burst(e.x, e.y - 16, 18, PINK, 40, 40, 1.2));
  on('bath:flee', (e) => { G.Fx.ring(e.x, e.y, 0.5); R.burst(e.x, e.y - 6, 18, ['#ffffff', '#bfeef2', '#8fe0df'], 56, 140, 0.7); });
  on('bath:gift', (e) => { R.gather(e.x, e.y, e.item === 'coins' ? {} : { [e.item]: e.n }); if (e.item === 'coins') R.float(e.x, e.y - 14, `+${e.n}`, { icon: 'coin', big: true, color: '#ffd65a', dur: 1.8 }); });
  on('bath:egg', (e) => { const x = X + BASKET[0], y = Y + BASKET[1] - 8; if (!e.bowl) { G.Fx.ring(x, y + 6, 0.5); R.burst(x, y, 10, e.state === 'soft' ? ['#fffaf0', '#ffd65a', '#ffffff'] : ['#ffffff', '#cfe0ee'], 36, 110, 0.6); } });

  R.actors.push(people);
  R.things.push(things);
  R.overlays.push(overlay);
  R.signs.push(marks);
})(globalThis.G = globalThis.G || {});
