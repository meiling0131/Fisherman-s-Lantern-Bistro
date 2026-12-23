'use strict';
// 触摸测试：二十四节气食单、抽签。写法见 touch.cjs 末尾。
module.exports = ({ assert, forward, says }) => {
  /** 摆到第 day 天早上十点：小馆三级、灶台三级，别的事都不来抢大按钮。 */
  const at = (p, day) => p.evaluate((d) => {
    const s = G.state;
    Object.assign(s.buildings, { restaurant: 3, stove: 3 });
    Object.assign(s, { day: d, draws: 99, lots: 0, coins: 5000, clock: 10 });
    s.tale.from = 1; s.tale.read = 9; s.quest.index = 27; s.quest.done = false;
    s.flags.boat = s.flags.wished = true; s.flags.hopes = 1; s.flags.told = 99;
    s.daily = G.newDaily(d);
    s.daily.offers = [];
    s.inv = {};
    G.Map.refresh(G.map, s);
    G.UI.refresh();
  }, day);
  /** 屏幕上这个零件的框。 */
  const box = (p, sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; }, sel);

  return {
    /** 有签才有签筒：点开、换一批、抽一支、接着抽、收下；没签的时候看得到往后从哪儿得。 */
    '签筒': async ({ p }) => {
      await at(p, 5);
      await p.waitForTimeout(100);
      assert.equal(await p.isVisible('.chip.lots'), false, '手里没有签，签筒不露面');
      await p.evaluate(() => { const c = G.state.cards; c.seen = { full: 2 }; G.Cards.add(G.state, 2, '冬至'); });
      await p.waitForSelector('.chip.lots:not([hidden])');
      assert.equal(await p.textContent('.chip.lots b'), '2');
      const mine = await box(p, '.chip.lots');
      assert.ok(mine.r - mine.x >= 40 && mine.b - mine.y >= 40, '手指点得到');
      for (const other of ['.stars', '.gear', '.quest', '.res.fish']) {
        const o = await box(p, '#hud ' + other);
        assert.ok(mine.r <= o.x || o.r <= mine.x || mine.b <= o.y || o.b <= mine.y, `签筒压住了 ${other}`);
      }
      await p.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('得了 2 支签（冬至）')));

      await p.tap('.chip.lots');
      await p.waitForSelector('.lots-sheet .pick');
      const cards = () => p.evaluate(() => [...document.querySelectorAll('.lots-sheet .pick')].map((b) => b.dataset.id));
      const first = await cards();
      assert.equal(first.length, 3);
      assert.equal(await p.evaluate(() => { G.Panels.open('cards'); document.querySelector('.lots-sheet .pick').click(); return G.state.lots; }), 2, '刚摆出来，手快点着了不算');
      await p.waitForTimeout(600);
      await p.tap('[data-a=swap]');
      const second = await cards();
      assert.ok(second.length === 3 && second.every((id) => !first.includes(id)), '换一批，张张都是新的');
      assert.equal(await p.isDisabled('[data-a=swap]'), true, '一支签只换一回');
      await p.waitForTimeout(600);
      await p.locator('.pick').nth(1).tap();
      await p.waitForSelector('.lot-slip');
      assert.ok((await p.textContent('.lot-slip')).includes(await p.evaluate((id) => G.CARDS[id].name, second[1])));
      assert.equal(await p.evaluate(() => G.state.lots), 1);
      await p.tap('[data-a=again]');
      await p.waitForTimeout(600);
      assert.equal((await cards()).length, 3);
      await p.locator('.pick').first().tap();
      await p.waitForSelector('.lot-slip');
      assert.equal(await p.isVisible('[data-a=again]'), false, '抽完了，没有下一支');
      await p.tap('[data-a=ok]');
      assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false);
      await p.waitForFunction(() => document.querySelector('.chip.lots').hidden);

      // 从背包进来：没有签，写着往后从哪儿得；册子点得开
      await p.tap('.btn.bag');
      await p.waitForTimeout(300);
      await p.tap('.sheet .filters [data-id=perks]');
      await p.tap('.sheet [data-id=cards]');
      await p.waitForSelector('.lots-sheet .lot-ways');
      assert.match(await p.textContent('.lot-ways'), /冬至，还有 1 天/);
      assert.equal(await p.locator('.lot-book button').count(), 39);
      await p.waitForTimeout(300);
      await p.locator('.lot-book .drawn').first().tap();
      assert.match(await p.textContent('.lot-say'), /「.+」/);
      await p.locator('.lot-book .unmet').first().tap();
      assert.match(await p.textContent('.lot-say'), /还没见过/);
    },

    /** 冬至：大按钮带去货郎，羊肉摆最前头；买了料从食单走去灶台做，盖一个戳。年历也点得进食单。 */
    '冬至羊肉汤': async ({ p }) => {
      await at(p, 5);
      await p.evaluate(() => { const s = G.state; s.clock = 23; G.Home.enter(); G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close(); s.daily.offers = []; });
      await p.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => /冬至，家家喝羊肉汤/.test(t.textContent)));
      await p.evaluate(() => { G.state.clock = 9; G.Home.leave(); });
      await says(p, '冬至喝羊肉汤 · 去买羊肉');
      await forward(p, () => G.Panels.current() === 'shop');
      assert.match(await p.textContent('.term-row.grand'), /今天冬至，家家喝羊肉汤/);
      assert.equal(await p.evaluate(() => document.querySelector('.sheet .row:not(.term-row) [data-a=buy]').dataset.id), 'lamb');
      await p.waitForTimeout(400);
      await p.tap('[data-a=buy][data-id=lamb][data-n="10"]');
      await p.tap('[data-a=buy][data-id=radish][data-n="10"]');
      assert.deepEqual(await p.evaluate(() => [G.state.inv.lamb, G.state.inv.radish]), [10, 10]);
      await p.tap('.term-row [data-a=terms]');
      await p.waitForSelector('.terms-sheet .mid');
      assert.match(await p.textContent('.mid'), /冬至.*就是今天.*羊肉汤/s);
      assert.equal(await p.locator('.tm').count(), 24);
      await p.waitForTimeout(400);
      await p.locator('.tm').nth(17).tap();
      assert.match(await p.textContent('.mid'), /夏至.*还有 12 天/s);
      await p.locator('.tm.now').tap();
      await p.tap('.mid [data-a=cook]');
      await forward(p, () => G.Panels.current() === 'wok');
      await p.waitForTimeout(500);
      await p.tap('.wok [data-a=slow]');
      await p.evaluate(() => G.Panels.close());
      await forward(p, () => G.state.terms.lamb_soup === 6);
      await p.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => /食单盖戳：冬至，羊肉汤。1\/24/.test(t.textContent)));

      await p.tap('.time');
      await p.waitForSelector('.year .ate');
      await p.waitForTimeout(400);
      await p.locator('.year .ate').tap();
      await p.waitForSelector('.terms-sheet .mid-pic.done');
      assert.match(await p.textContent('.mid'), /第 6 天盖的戳/);

      // 平常的节气，大按钮也带去买料；新来的衣橱这种点一下就完的，先让它说
      await p.evaluate(() => G.Panels.close());
      await at(p, 4);
      await p.waitForFunction(() => /衣橱/.test(document.querySelector('.service').textContent));
      await p.evaluate(() => { G.state.wear.seen = 1; });
      await says(p, '今天小雪 · 买豆腐做白菜豆腐锅');
      await forward(p, () => G.Panels.current() === 'shop');
    },
  };
};
