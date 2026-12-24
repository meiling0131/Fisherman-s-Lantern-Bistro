// 竹溪的两样手上活，炒茶、割蜜，还有它们要看的天。手怎么动在 ui/grovehand.js。
// 记在 towns.grove.bag：grovebud 鲜叶, fry 炒过几锅, fine 炒得好的, honey 割过几格
(function (G) {
  'use strict';

  const TILE = G.TILE, me = (s) => s.towns.grove, { did, earn } = G.Outing;

  // ---------- 看天 ----------
  const W = (G.GroveSky = {});
  W.raining = (s) => s.daily.weather === '小雨';
  W.snowy = (s) => G.Year.look(s) === 'snow';
  W.rained = (s) => { const day = s.day - 1, q = { day, tale: s.tale, daily: G.newDaily(day) }; G.Year.clear(q); return W.raining(q); };
  W.after = (s) => W.rained(s) && !W.raining(s);

  // ---------- 炒茶 ----------
  const F = (G.TeaFry = { NEED: 3, TINS: { fine: 3, ok: 2, burnt: 1 }, TIP: 18 });      // 一锅几把鲜叶，各得几罐
  F.how = (burn) => (burn < 0.14 ? 'fine' : burn < 0.55 ? 'ok' : 'burnt');
  F.buds = (s) => me(s).bag.grovebud || 0;
  F.ready = (s) => F.buds(s) >= F.NEED;
  /** 起锅，burn 是糊了几成。鲜叶不够是 null。 */
  F.finish = (s, burn) => {
    if (!F.ready(s)) return null;
    const { bag } = me(s), how = F.how(burn);
    bag.grovebud -= F.NEED;
    for (const k of how === 'fine' ? ['fry', 'fine'] : ['fry']) bag[k] = (bag[k] || 0) + 1;
    return { how, n: earn(s, { grovetea: F.TINS[how], ...(how === 'burnt' && { coins: F.TIP }) }, G.player)[0].n };
  };

  // ---------- 蜂场 ----------
  // 走得急，蜂就惊起来；站着别动，散了才开得了箱
  const B = (G.Bees = { stir: 0, want: false, AT: [46, 39], CELLS: [0, 1, 2, 3, 4, 5, 6, 7], MOST: 3 });      // stir 惊起来几成, want 她在等着开箱
  const box = { x: 47 * TILE, y: 39 * TILE + 8 };
  let from = null, loud = false;
  B.reset = () => { B.stir = 0; B.want = loud = false; from = null; };
  B.out = (s) => !W.raining(s) && !W.snowy(s) && s.clock >= 6 && s.clock < 18.5;
  B.calm = () => B.stir < 0.3;
  B.most = (s) => (W.snowy(s) ? 1 : B.MOST);
  B.left = (s) => Math.max(0, B.most(s) - B.CELLS.filter((i) => did(s, 'comb', i)).length);
  B.tick = (dt, s) => {
    const p = G.player, v = from ? G.dist(p.x, p.y, from.x, from.y) / dt : 0, near = G.dist(p.x, p.y, box.x, box.y);
    from = { x: p.x, y: p.y };
    B.stir = B.out(s) && near < 96 && v > 36 ? Math.min(1, B.stir + 1.1 * dt * Math.min(1, v / 70)) : Math.max(0, B.stir - 0.42 * dt);
    if (!loud && B.stir > 0.6) { loud = true; G.bus.emit('bees:stir', from); }
    if (B.calm()) loud = false;
    if (near > 56) B.want = false;
    if (B.want && B.calm()) { B.want = false; G.bus.emit('ui:open', { panel: 'grovehive' }); }
  };
  /** 明天下不下雨。 */
  B.rain = (s) => ['小雨', '飘雪'].includes(G.Year.next(s).sky);
  /** 蜂往哪边飞：那边还有没采完的。 */
  B.toward = () => {
    const o = G.map && ['grovebud', 'grovenet', 'dig'].map((k) => G.map.objects.find((q) => q.item === k || q.act === k)).find(Boolean);
    return o && { name: o.item === 'grovebud' ? '茶山' : '竹林', x: o.x * TILE + 8, y: o.y * TILE + 8 };
  };
  B.says = (s) => {
    if (!s || !me(s)) return ['（他点点头。）', '（他看着蜂，蜂看着花。）'];
    if (W.snowy(s)) return ['（他点点头，拍拍裹着稻草的箱子。）', '（贴着箱子听，里头嗡嗡的，挤成一团。）'];
    if (W.raining(s)) return ['（他点点头。雨打在箱盖上，里头嗡嗡的。）', '（他把箱盖上的石头，又挪正了一点。）'];
    if (!B.out(s)) return ['（他指指箱子，又把指头竖在嘴边。）', '（蜂都睡了。他还坐着。）'];
    const to = B.toward();
    return [`（他点点头。${B.rain(s) ? '蜂贴着草尖飞，回得急——明天有雨。' : '蜂飞得高，一圈一圈的——明天是晴天。'}）`,
      to ? `（他抬抬下巴。蜂一串一串，都往${to.name}那边去了。）` : '（他抬抬下巴。蜂在头顶上转圈，四处的花都看遍了。）', '（他点点头。有一只蜂也点了点头。）'];
  };
})(globalThis.G = globalThis.G || {});
