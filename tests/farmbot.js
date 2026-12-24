'use strict';
// 机器人怎么种地：先挑种子，再「一趟干完」；捡蛋、摘果、拔大个头、赶走来偷菜的、赶麻雀、上船买种子、添置；田头有人来换东西，够就换；来摘菜的客人拔不动，过去帮一把；菜王赛走到桌子跟前摆九样。
// 只用界面用得到的那些接口。bot.js 的 createBot({ farm: true }) 用它：不营业、又没有更急的事的时候来问一声。
const { G } = require('./helpers');
const T = G.TILE, F = G.Farm, V = G.VegFair;
const WANT = ['tool', 'coop', 'compost', 'canal', 'dry', 'mill', 'bees', 'graft', 'shed'];      // 添置的先后
const FEW = 4;                                                         // 没几格活，就先不专门跑一趟

function createFarmer() {
  const me = { trips: 0, swaps: 0, fairs: 0, why: '' };
  const gap = (x, y) => G.dist(x, y, G.player.x, G.player.y);
  const go = (why, x, y, near) => { me.why = why; if (!G.player.moving) G.Sim.walk(x, y, null, near || 0); return true; };

  /** 手上拿哪样种子：刚得着的先种上看看；会种六样以上就搭着种；再就是种得了的里头，家里存得最少的，宜种的、街坊等着要的看着更划算。 */
  function choose(s) {
    const asked = s.farm.swap && s.farm.swap.want;
    const left = (id) => (s.inv[F.CROPS[id].item] || 0) * (id === F.lucky(s) ? 0.5 : 1) * (F.CROPS[id].item === asked ? 0.3 : 1), can = F.ORDER.filter((id) => s.farm.known[id] && F.inSeason(s, id));
    const fresh = can.filter((id) => !s.farm.got[id] && !s.farm.bed.some((b) => b && b.id === id)).sort((a, b) => s.farm.known[b] - s.farm.known[a])[0];
    s.farm.pick = fresh || (can.length > 5 && 'lack') || can.sort((a, b) => left(a) - left(b))[0] || 'same';
  }
  /** 添得起、又不耽误盖房子的，添一样。 */
  function order(s) {
    const id = WANT.find((k) => !F.why(s, k) && s.coins > F.next(s, k).coins * 2.5);
    if (id) F.build(s, id);
  }

  /** 问一次：地里这会儿有没有事。有就去做，返回真。 */
  me.step = () => {
    const s = G.state, p = G.player, scene = G.Sim.dayOver ? '' : G.Side.due(s);
    me.why = '';
    if (/^field/.test(scene)) { G.Side.play(scene); return true; }
    if (!F.open(s) || G.Town.at || G.Home.inside || G.Sim.dayOver) return false;      // 半夜钟停了，该睡就睡
    order(s);
    if (F.beast && F.beast.st !== 'flee') { me.why = '赶小动物'; F.chase(); return true; }
    if (G.Birds.chasing() || G.Birds.list.some((b) => b.st !== 'off')) { me.why = '赶麻雀'; if (!G.Birds.chasing()) G.Birds.chase(); return true; }
    const weak = G.Pickers.stuck()[0];
    if (weak) { me.why = '帮客人拔'; if (!p.moving) G.Pickers.go(s, weak); return true; }
    if (V.busy(s) && V.best(s).length) {
      const c = V.STANDS[V.MINE], x = (c.x + 1) * T, y = (c.y + 2) * T;
      if (gap(x, y) > 28) return go('菜王赛', x, y, 16);
      V.judge(s, V.best(s));
      me.fairs++;
      return true;
    }
    const guest = G.Swap.guest;
    if (guest && guest.st === 'wait' && !G.Swap.lack(s)) { me.why = '换东西'; if (!p.moving) { G.Swap.go(s); me.swaps++; } return true; }
    const seed = F.offer(s), boat = seed && s.coins > seed.coins * 3 && G.map.objects.find((o) => o.kind === 'boat');
    if (boat) {
      const t = G.Actor.tileOf(p);
      if (boat.stands.some((q) => q.x === t.x && q.y === t.y)) F.buySeed(s);
      else if (!(p.intent && p.intent.type === 'use')) G.Sim.visit(boat);
      me.why = '买种子';
      return true;
    }
    if (F.running()) { me.why = '种地'; return true; }
    if (s.farm.big) { const c = F.at(s.farm.big.i); me.why = '拔大个头'; if (!p.moving && !p.act) G.Sim.tap((c.x + 1.5) * T, (c.y + 1.5) * T); return true; }
    const left = F.left(s);
    if (left >= FEW || (left && F.gap(p.x, p.y) < T)) { choose(s); if (F.left(s) && F.run()) { me.trips++; me.why = '种地'; return true; } }
    if (s.daily.farm.eggs > 0) return go('捡蛋摘果', (F.COOP.x + 1) * T, (F.COOP.y + F.COOP.h) * T + 8, 14);
    const tree = F.fruits(s).find((q) => q.ripe && G.map.trees[q.tree]), o = tree && G.map.trees[tree.tree];
    if (o && gap(o.x * T + 8, o.y * T + 8) > 20) return go('捡蛋摘果', o.x * T + 8, o.y * T + 8, 20);
    return false;
  };
  return me;
}

module.exports = { createFarmer };
