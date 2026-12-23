'use strict';
// 触屏：衣橱——屋里的箭头指过去，试穿、裁一身、戴头饰；人家送的，大按钮一点就换上；穿得应景，客人夸一句。
module.exports = ({ assert, forward, says }) => {
  async function wardrobe({ p }) {
    // 睡到第 4 天早上：说一声衣橱来了
    const told = await p.evaluate(() => {
      const s = G.state, toast = G.UI.toast, out = [];
      s.day = 3; s.daily = G.newDaily(3); s.stats.served = 9; s.draws = 99; s.flags.wished = true; s.flags.hopes = 1; s.tale.read = 1;
      G.Year.clear(s);
      G.Sim.init(s);
      G.UI.toast = (text, kind) => { out.push(text); toast(text, kind); };
      G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close();
      G.UI.toast = toast;
      s.coins = 900;
      G.Cards.offer = () => []; G.Booking.offer = () => []; G.Tale.mail = () => null;
      return out;
    });
    assert.ok(told.some((text) => text.includes('衣橱')), told.join(' / '));
    await says(p, '看看新来的衣橱');
    await forward(p, () => G.Panels.current() === 'wear', 15);
    await p.waitForTimeout(400);

    // 没买的先试穿：左边的小人换上了，身上的没变，钱也没动
    await p.tap('.wr-card[data-id=coarse]');
    assert.deepEqual(await p.evaluate(() => [G.state.bazaar.wear, G.state.coins]), ['', 900]);
    assert.match(await p.textContent('.wr-what [data-a=buy]'), /裁一身 · 150 金币/);
    await p.tap('.wr-what [data-a=buy]');
    assert.deepEqual(await p.evaluate(() => [G.state.bazaar.wear, G.state.coins]), ['coarse', 750]);
    assert.equal(await p.locator('.wr-card[data-id=coarse].on').count(), 1);

    // 头饰那一页：买一样就戴上，再点一下摘掉
    await p.tap('[data-a=tab][data-id=hat]');
    await p.tap('.wr-card[data-id=bow]');
    await p.tap('.wr-what [data-a=buy]');
    assert.deepEqual(await p.evaluate(() => [G.state.wear.hat, G.state.coins]), ['bow', 660]);
    await p.tap('.wr-card[data-id=bow]');
    assert.equal(await p.evaluate(() => G.state.wear.hat), '');
    await p.tap('.wr-card[data-id=bow]');
    await p.tap('.sheet .x');
    assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false);

    // 人家送的棉袄：出了门，大按钮一点就换上
    await p.evaluate(() => { G.Home.leave(); G.state.open = false; G.Wear.give(G.state, 'padded'); });
    await says(p, '换上阿锦的棉袄');
    assert.equal(await p.evaluate(() => G.state.bazaar.wear), 'padded');

    // 今天穿得应景：头一位客人吃上了，夸一句
    const said = await p.evaluate(() => {
      const out = [], old = G.Render.float;
      G.Render.float = (x, y, text, o) => { out.push(text); old(x, y, text, o); };
      const s = G.state, c = G.Restaurant.spawn('traveler', { from: G.map.restaurant.door[0] });
      G.Actor.place(G.player, 24, 15);
      const fit = G.Wear.fit(s);
      G.bus.emit('customer:served', { customer: c });
      G.Render.float = old;
      return { out, fit };
    });
    assert.ok(said.fit, '第 4 天下雪，棉袄该应景');
    assert.ok(said.out.length >= 1, '客人该夸一句');
  }
  wardrobe.indoors = true;
  return { '衣橱': wardrobe };
};
