'use strict';
// 触屏检查：「不够大」那几样——仓库满了腾地方。
module.exports = ({ assert, layout, settle, onScreen }) => ({
  '仓库满了腾地方': async ({ p }) => {
    const chip = (full) => p.waitForFunction((v) => document.querySelector('.res.fish').classList.contains('full') === v, full);
    await p.evaluate(() => {
      const s = G.state, bank = G.map.spots.fisherRiver[1];
      Object.assign(s.buildings, { restaurant: 4, storage: 4, bazaar: 1, workshop: 1 });
      G.Map.refresh(G.map, s);
      s.daily.bazaar.want = ['squid', 'wood'];
      s.inv = { sardine: 200, crucian: 50 };
      G.Fishing.bigChance = () => 0;
      window.fishOne = () => { const q = G.player; G.Actor.place(q, bank.x, bank.y); q.cooldown = 0; G.fish.length = 0; Object.assign(G.FISH.crucian, { cruise: 0, flee: 0, alert: 0 }); G.Fishing.add('crucian', q.x - 10, q.y); };
      G.Panels.open('bag');
    });
    const text = await p.textContent('.sheet .body');
    assert.match(text, /鱼篓 250\/250/);
    assert.match(text, /满了让大集收走多的/);
    await chip(true);
    await p.tap('.sheet [data-a=sell][data-v="0"]');
    assert.equal(await p.evaluate(() => G.state.auto.sell), false);
    await p.tap('.sheet .x');
    // 关着：和从前一样，满了就是满了
    const fish = async () => {
      await p.evaluate(() => window.fishOne());
      await settle(p);
      const f = await p.evaluate(() => { window.fishOne(); return [G.fish[0].x, G.fish[0].y]; }), at = await onScreen(p, ...f);
      await p.touchscreen.tap(at.x, at.y);
      await p.evaluate(() => { for (let t = 0; t < 1.5; t += 1 / 60) G.Sim.update(1 / 60); });
    };
    await fish();
    await p.waitForFunction(() => /鱼篓满了/.test(document.querySelector('.toasts').textContent));
    // 开着：堆得最多的让大集收走，抓的放进去
    await p.evaluate(() => { G.Panels.open('bag'); });
    await p.tap('.sheet [data-a=sell][data-v="1"]');
    await p.tap('.sheet .x');
    await fish();
    await p.waitForFunction(() => /腾地方：大集收走沙丁鱼 25 条，\+\d+ 金币/.test(document.querySelector('.toasts').textContent));
    assert.deepEqual(await p.evaluate(() => [G.state.inv.sardine, G.state.inv.crucian]), [175, 51]);
    await chip(false);
    await p.evaluate(() => G.Panels.open('bag'));
    assert.match(await p.textContent('.sheet .body'), /今天腾了 1 回，收走 25 条，\+\d+ 金币/);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
  },
});
