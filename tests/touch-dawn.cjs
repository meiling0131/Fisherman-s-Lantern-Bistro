'use strict';
// 早上醒来头几秒：先看清「第几天」那几个大字，攒着的话再一句句说；自己点出来的话不用等。
// 由 tests/touch.cjs 带起来跑：node tests/touch.cjs 早上的飘字
module.exports = ({ assert }) => {
  async function dawn({ p }) {
    await p.evaluate(() => {
      const s = G.state;
      Object.assign(s, { day: 4, clock: 22.5, coins: 90000, draws: 9 });
      s.tale.from = 1; s.tale.read = 9; s.flags.told = 9; s.buildings.restaurant = 3; s.stats.served = 200;
      for (const e of G.DayLore.EVENTS) if (e.day <= 4) s.days.seen[e.id] = 1;
      s.daily = G.newDaily(4);
      G.Sim.init(s);
      window.SAID = [];
      new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) window.SAID.push([n.textContent, performance.now()]); }).observe(document.querySelector('.toasts'), { childList: true });
      G.bus.on('home:wake', () => { window.WOKE = performance.now(); window.SAID.length = 0; });
      G.Panels.close(); G.Sim.sleep(); G.Panels.close(); G.Sim.nextDay();
      if (G.Scenes.on()) G.Scenes.skip();
    });
    await p.waitForFunction(() => performance.now() - window.WOKE > 1500);
    assert.deepEqual(await p.evaluate(() => window.SAID.map((q) => q[0])), [], '大字还在，先不说话');
    const mine = await p.evaluate(() => { G.Home.use(G.Home.map.objects.find((o) => o.act === 'window')); return document.querySelector('.toasts').textContent; });
    assert.match(mine, /窗外/, '自己点出来的话当场就说');
    await p.waitForFunction(() => window.SAID.length >= 4, null, { timeout: 12000 });
    const said = (await p.evaluate(() => window.SAID.map(([text, at]) => [text, at - window.WOKE]))).filter((q) => !/窗外/.test(q[0]));
    assert.ok(said[0][1] > 2400, `头一句 ${said[0][1].toFixed(0)} 毫秒就冒出来了`);
    for (const word of [/今天起能扩建小屋/, /明天是冬至/, /今天大雪，该吃/]) assert.ok(said.some((q) => word.test(q[0])), `没说 ${word}`);
    assert.ok(await p.evaluate(() => document.querySelectorAll('.toast').length <= 3));
  }
  dawn.indoors = true;
  return { '早上的飘字': dawn };
};
