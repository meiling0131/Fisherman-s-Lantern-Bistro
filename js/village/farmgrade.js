// 成色：熟了的菜分平常、好、顶好，照料得好就高，不掷骰子；客人吃着鲜，多给几个钱。堆肥、蜂箱在 village/farmyard.js。
// state.farm.best = 作物 -> 最好收过几档；fine = 料 -> 手上那一堆平均几档（0–2）；state.daily.farm.savour = 今天多给了多少
(function (G) {
  'use strict';

  const F = G.Farm;
  F.GRADES = ['平常', '好', '顶好'];
  // 开花的，蜂箱先顾它们
  const FLOWER = ['bean', 'cuke', 'eggplant', 'melon', 'tomato', 'potato', 'chili', 'pumpkin', 'pea', 'peanut', 'strawberry'];
  F.blooms = (id) => FLOWER.includes(id);
  /** 蜜蜂顾得上这样菜。 */
  F.buzzed = (s, id) => F.lv(s, 'bees') > (F.blooms(id) ? 0 : 1);
  const FED = [0, 4, F.BEDS];                      // 堆肥几级，够头几垄用

  F.CARES = ['一直没干过', '宜种那天下的种', '堆过肥', '蜜蜂来过'];
  /** 第 i 格占了哪几样好处。 */
  F.care = (s, i) => { const b = s.farm.bed[i]; return [!b.dry, !!b.fast, F.bed(i) < FED[F.lv(s, 'compost')], F.buzzed(s, b.id)].map((ok, k) => ({ text: F.CARES[k], ok })); };
  /** 第 i 格的成色：0 平常 | 1 好 | 2 顶好。 */
  F.grade = (s, i) => G.clamp(F.care(s, i).filter((q) => q.ok).length - 1, 0, 2);

  /** 刚进了 n 份成色是 grade 的：重新平均一下。 */
  F.blend = (s, item, n, grade) => {
    const fine = s.farm.fine, all = Math.max(n, s.inv[item] || 0), was = fine[item] || 0;
    if (n > 0 && (was || grade)) fine[item] = Math.round((100 * (was * (all - n) + grade * n)) / all) / 100;
  };
  /** 收上来：记最好的，搅进手上那一堆。 */
  F.keep = (s, id, n, grade) => { s.farm.best[id] = Math.max(s.farm.best[id] || 0, grade); F.blend(s, F.CROPS[id].item, n, grade); };

  const MORE = [0, 0.04, 0.08];                    // 吃出来了，多给菜价的几成
  /** 这道菜吃得出多鲜（0–2）：看成色最好的那样料。 */
  F.savour = (s, dish) => { const best = Math.max(0, ...Object.keys(G.RECIPES[dish].needs).map((it) => s.farm.fine[it] || 0)); return best >= 1.6 ? 2 : best >= 0.8 ? 1 : 0; };
  function thank({ customer: c, x, y }) {
    const s = G.state, k = c && c.order && F.open(s) ? F.savour(s, c.order) : 0, n = k && Math.max(1, Math.round(G.menuPrice(s, c.order) * MORE[k]));
    if (!n) return;
    G.addCoins(s, n, true);
    s.daily.farm.savour += n;
    G.bus.emit('farm:savour', { grade: k, n, x, y, customer: c });
  }
  const plain = (item, n) => F.blend(G.state, item, n, 0);      // 买来的、菜园里的算平常
  F.hooks.push(['coins', thank], ['garden:harvest', (e) => { for (const [it, n] of Object.entries({ veg: e.amount, ...e.more })) plain(it, n); }], ['shop:buy', (e) => { if (G.ITEMS[e.item]) plain(e.item, e.n); }]);
})(globalThis.G = globalThis.G || {});
