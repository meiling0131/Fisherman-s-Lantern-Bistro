'use strict';
// 机器人怎么做当天的新鲜事：推着摇杆走过去，说话、装食盒按动作键，做菜、抓鱼、招呼客人还是它平常那一套。
// 从不直接改数目、也不瞬移，所以做成了就是真做得成。
// bot.js 的 createBot({ days: true }) 用它；店里没客人的时候先做这件事，做完再去备料、砍树。
const { G } = require('./helpers');
const T = G.TILE, px = (c) => ({ x: c.x * T + 8, y: c.y * T + 8 });

/** does.wok(id, n)：掌勺 n 套，做成了返回真。 */
function createDays(does) {
  const D = G.Days, me = { fishing: false };          // fishing：这会儿缺鱼，或者正在比抓鱼，交给机器人去抓
  let way = null, re = 0, still = 0, cool = 0, moving = false;
  const gap = (q) => Math.hypot(q.x - G.player.x, q.y - G.player.y);
  const near = (list) => list.sort((a, b) => gap(a) - gap(b))[0] || null;

  /** 往 to 那儿走一步，绕开房子；到了、没处去就站住。 */
  function stride(to, dt) {
    const p = G.player, stop = () => { if (moving) G.Sim.steer(0, 0); moving = false; };
    if (!to) return stop();
    const at = G.Actor.tileOf(p), goal = { x: Math.floor(to.x / T), y: Math.floor(to.y / T) };
    if ((re -= dt) <= 0) { re = 0.2; way = G.Path.find(G.map, at.x, at.y, goal.x, goal.y); }
    const n = way && way.map(px).find((q) => gap(q) > 7), d = way && way.length > 1 && n ? n : to;
    if (gap(d) < 2.5) return stop();
    G.Sim.steer(d.x - p.x, d.y - p.y);
    moving = true;
  }
  /** 掌勺：这件事要的菜里挑一道会做、料也够的，做 n 份。只差买得到的料就买；缺鱼就去抓；鱼篓满着抓不进，先随便做两锅腾地方。 */
  function cook(s, t, n) {
    const can = G.DISH_ORDER.filter((id) => G.Cooking.unlocked(s, id)), fit = can.filter((id) => (t.dish ? id === t.dish : !t.hint || G.Orders.match(t.hint, id)));
    for (const id of fit) {
      const lack = Object.entries(G.RECIPES[id].needs).filter(([it, k]) => (s.inv[it] || 0) < k);
      if (cool <= 0 && lack.length && lack.every(([it]) => G.SHOP[it])) { for (const [it, k] of lack) G.Building.shopBuy(s, it, k - (s.inv[it] || 0)); break; }
    }
    const ripe = (list) => list.find((id) => G.Cooking.wokMax(s, id) > 0), id = ripe(fit.length ? fit : can), full = G.fishCount(s) >= G.fishCap(s);
    if (!id && !full) { me.fishing = true; return; }
    if (cool <= 0) { cool = 2; does.wok(id || ripe(can), id ? Math.max(1, Math.ceil(n / G.serves(id))) : 6); }
  }
  /** 动作键上写着这几个字就按一下。 */
  function press(label) {
    const n = G.Sim.near();
    if (cool > 0 || !n || !label.test(n.label || '')) return;
    cool = 0.6;
    G.Sim.act();
  }
  /** 挑一身应景的换上。 */
  function wear(s, tag) {
    const fits = (id) => ((G.CLOTHES[id] || G.HATS[id] || {}).tags || []).includes(tag);
    const id = Object.keys(s.bazaar.clothes).find(fits), hat = Object.keys(s.wear.own).find(fits);
    if (id) G.Bazaar.wear(s, id); else if (hat && s.wear.hat !== hat && G.Wear.put) G.Wear.put(s, hat);
  }
  /** 手里还有的家具，挑一件摆出去。 */
  function place(s) {
    if (!G.Decor.put) return;
    const id = Object.keys(s.home.own).find((k) => G.Decor.left(s, k) > 0 && G.Decor.spot(s, k)), at = id && G.Decor.spot(s, id);
    if (at) G.Decor.put(s, id, at.x, at.y);
  }
  const slow = (fn) => { if (cool <= 0) { cool = 1; fn(); } return null; };

  /** 正做着的这一步：返回该往哪儿走；不用走的（掌勺、玩游戏、换衣裳）当场做了，返回 null。 */
  function aim(s, t, dt) {
    const live = D.props.filter((q) => !['got', 'out', 'tail'].includes(q.st));
    switch (t.kind) {
      case 'gather': {
        if (t.mode === 'fly') {                                                              // 走近了就站住等它飘过来；等不来再挪两步
          const it = near(live), close = it && gap(it) < 44;
          still = close ? still + dt : 0;
          if (still > 3.5) still = -1;
          return close && still >= 0 ? null : it;
        }
        const spot = D.spot();
        return near(live.filter((q) => q.st !== 'air' || q.t < 1)) || (spot && px({ x: spot.x, y: spot.y + 1 }));
      }
      case 'carry': {
        const now = D.now(), left = live.length;
        if (now.hold) return near(live.filter((q) => q.st === 'wait'));
        const fit = Object.keys(s.dishes).filter((id) => s.dishes[id] > 0 && (t.dish && G.RECIPES[t.dish] ? id === t.dish : !t.hint || G.Orders.match(t.hint, id)));
        if (!fit.length) { cook(s, t, left); return null; }
        press(/装上/);
        return near(G.map.restaurant.pickup.map(px));
      }
      case 'cook': cook(s, t, 1); return null;
      case 'play': press(/来一局/); return null;
      case 'wear': return slow(() => wear(s, t.tag));
      case 'place': return slow(() => place(s));
      default: return null;
    }
  }

  /** 先顾别的：在屋里、端着菜；有客人等着自己；到点了店里又没雇齐人。鱼汛让一让，先把这件做了。 */
  function busy(s) {
    if (G.Sim.dayOver || G.Home.inside || G.Town.at || G.Tale.night || G.Fight.cur || G.player.serve) return true;
    if (G.Sim.next() || G.Sim.hosting()) return true;
    return !G.Sim.staffed(s) && G.CUSTOMER.meals.some(([a, b]) => s.clock >= a - 0.4 && s.clock < b);
  }

  /** 每帧问一次：这会儿归不归新鲜事管。返回真，机器人这一帧就别做别的（天黑了也先不睡）。 */
  me.step = (dt) => {
    const s = G.state;
    cool -= dt;
    me.fishing = false;
    if (s.daily.event.offer.length && !s.daily.event.id && s.clock >= 7 && !G.Home.inside) D.take(s, s.daily.event.offer[0]);      // 街坊的委托接头一张
    const c = D.card(s), now = D.now();
    if (!c || c.st === 'soon' || busy(s)) { stride(null, dt); return false; }
    me.fishing = c.st === 'on' && now.kind === 'catch';
    if (me.fishing || (c.st === 'on' && now.kind === 'serve')) { stride(null, dt); return false; }
    let to = null;
    if (c.st === 'on') to = aim(s, now.t, dt);
    else { const g = D.guide(s); press(/说话/); to = g && !g.hush && gap(g) > 26 ? g : null; }       // 过去找他；做完了站着等他过来，有长桌就过去入席
    stride(me.fishing ? null : to, dt);
    return !me.fishing;
  };
  return me;
}

module.exports = { createDays };
