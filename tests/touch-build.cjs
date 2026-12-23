'use strict';
// 建造和居民面板的触屏段落：几处同时盖、按哪一处加急、去雇工匠、没到日子的灰着；菜单上标厨师会不会、吃没吃腻。
module.exports = ({ assert, forward }) => {
  /** 摆成第 day 天的村子，别的杂事都不来抢按钮。 */
  const village = (p, day, buildings, more) => p.evaluate(([d, b, m]) => {
    const s = G.state;
    G.Home.leave();
    Object.assign(s, { day: d, clock: 9, coins: 50000, wood: 500, stone: 500, draws: 99, lots: 0, daily: G.newDaily(d) }, m || {});
    s.daily.plan = 'lamp'; s.daily.book.pick = 0; s.quest.index = 99; s.stats.served = 5000;
    s.tale.from = 1;
    Object.assign(s.buildings, b);
    G.map = G.Map.build(s);
    G.Residents.sync(s);
    G.Residents.init(G.map, s);
    G.UI.refresh();
  }, [day, buildings, more]);
  const rows = (p) => p.evaluate(() => [...document.querySelectorAll('.sheet .row.build')].map((r) => r.querySelector('.name').firstChild.textContent.trim()));

  async function sites({ p }) {
    await village(p, 5, { restaurant: 4, house1: 2, yard: 1, storage: 2, stove: 2 });
    // 一位工匠还没雇：先盖一处，再点别的，说清怎么能再多盖一处，按钮带去雇人
    await p.evaluate(() => G.Panels.open('build', { id: 'stove' }));
    await p.tap('.row.build.focus [data-a=build]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    await p.evaluate(() => G.Panels.open('build'));
    assert.match(await p.textContent('.crewnote'), /工匠都忙着/);
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('.sheet [data-a=build]')].every((b) => b.disabled)), true, '工匠忙着，别的开不了工');
    await p.tap('.crewnote [data-a=people]');
    await p.waitForSelector('.sheet .person');

    // 雇一位工匠；厨师要等到第 10 天，灰着、写着日子
    const chef = p.locator('.person').first().locator('[data-job=chef]');
    assert.equal(await chef.isDisabled(), true);
    assert.match(await chef.textContent(), /第 10 天/);
    await p.locator('.person').first().locator('[data-job=builder]').tap();
    assert.equal(await p.evaluate(() => [G.Residents.count(G.state, 'builder'), G.Building.crews(G.state)].join()), '1,2');
    await p.tap('.sheet .x');

    // 能盖两处了：再开一处，两处都摆在最上面，各有各的进度和加急
    await p.evaluate(() => G.Panels.open('build', { id: 'storage2' }));
    await p.tap('.row.build.focus [data-a=build]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    await p.evaluate(() => G.Panels.open('build'));
    assert.deepEqual((await rows(p)).slice(0, 2), ['灶台', '二号仓库']);
    assert.equal(await p.locator('.sheet [data-a=rush]').count(), 2);
    assert.equal(await p.locator('.sheet .row.build .bar').count(), 2);
    assert.equal(await p.evaluate(() => { const b = document.querySelector('.sheet .body'); return b.scrollWidth <= b.clientWidth; }), true, '横着出了界');

    // 加急按哪一处分别算钱：只有点的那处完工，另一处接着盖
    const [coins, fee] = await p.evaluate(() => [G.state.coins, G.Building.rushCost(G.state, 'storage2')]);
    await p.tap('.sheet [data-a=rush][data-id=storage2]');
    await p.waitForFunction(() => document.querySelector('.toasts').textContent.includes('二号仓库建好了'));
    assert.deepEqual(await p.evaluate(() => [G.state.buildings.storage2, G.state.sites.map((c) => c.id).join(), G.state.buildings.stove]), [1, 'stove', 2]);
    assert.equal(await p.evaluate(() => G.state.coins), coins - fee);

    // 工匠走到工地上敲敲打打
    await p.evaluate(() => { globalThis.__hits = 0; G.bus.on('site:hit', () => globalThis.__hits++); });
    await forward(p, () => globalThis.__hits > 3, 90);
  }

  async function days({ p }) {
    await village(p, 3, { restaurant: 3, house1: 1, storage: 1, stove: 2, pier: 1 });
    await p.evaluate(() => G.Panels.open('build', { id: 'wheel' }));
    const wheel = p.locator('.row.build.focus');
    assert.match(await wheel.textContent(), /第 7 天起.*再过 4 天/s);
    assert.equal(await wheel.locator('[data-a=build]').isDisabled(), true);
    await p.tap('.sheet .x');
    // 老存档一律不拦
    await p.evaluate(() => { G.state.gate.free = 1; G.Panels.open('build', { id: 'wheel' }); });
    assert.equal(await p.locator('.row.build.focus [data-a=build]').isDisabled(), false);
    await p.tap('.sheet .x');
  }

  async function kitchen({ p }) {
    await village(p, 11, { restaurant: 4, house1: 3, stove: 3, workshop: 3 });
    await p.evaluate(() => {
      const s = G.state;
      for (const k of Object.keys(G.ITEMS)) s.inv[k] = 9;
      s.residents[0].job = 'chef'; G.Residents.init(G.map, s);
      s.taught = { grilled_fish: 1, steamed_bass: 1 };
      s.daily.sold = { steamed_bass: 14 };
      G.Panels.open('cook');
    });
    await p.tap('.filters [data-a=menu]');
    const badge = (id) => p.evaluate((d) => { const r = document.querySelector(`.sheet [data-a=shelf][data-id=${d}]`).closest('.row'); return r.querySelector('.name').textContent; }, id);
    assert.match(await badge('spicy_crab'), /厨师还不会/);
    assert.doesNotMatch(await badge('grilled_fish'), /厨师还不会|吃腻/);
    assert.match(await badge('steamed_bass'), /吃腻了 便宜 15%/);
    assert.match(await p.textContent('.sheet .wallet:last-of-type, .sheet .wallet'), /厨师会 2 道/);
    assert.equal(await p.evaluate(() => { const b = document.querySelector('.sheet .body'); return b.scrollWidth <= b.clientWidth; }), true, '横着出了界');
    await p.tap('.sheet .x');
  }

  return { '几处同时盖': sites, '没到日子的灰着': days, '厨师会不会、吃没吃腻': kitchen };
};
