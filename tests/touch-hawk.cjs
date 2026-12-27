'use strict';
// 叫铁蛋敲锣：从牌子上按下去，到锣歇、人散、日结；鱼宴晚上大按钮提一句。由 tests/touch.cjs 带着跑：node tests/touch.cjs 敲锣
module.exports = ({ assert, forward, settle, says, onScreen, layout }) => {
  /** 第 day 天 clock 点，四级小馆开着门，台上每样 n 份；别的事都不来打岔，客人也不上门。飘的字、冒过的提示都记下来。 */
  const at = async (p, day, clock, n, more) => {
    await p.evaluate(([d, c, k, code]) => {
      const s = G.state;
      Object.assign(s.buildings, { restaurant: 4, stove: 4, storage: 3 });
      Object.assign(s, { day: d, clock: c, draws: 99, coins: 30000, lots: 0, daily: G.newDaily(d) });
      s.tale.from = 1; s.tale.read = 9; s.flags.told = 99; s.flags.wished = s.flags.boat = true; s.quest.index = G.QUESTS.length; s.stats.served = 200; s.trap.hauls = 1;
      s.daily.boat.gone = true; Object.assign(s.daily.fired, { cat: 1, am: 1, pm: 1 });
      s.feast = { day: d + 3, theme: 'river' }; s.inv = { bass: 9 };
      s.dishes = {}; s.menu.off.big_soup = 1;                                   // 老汤锅自己会熬，掺在里头数不清
      for (const id of ['steamed_bass', 'spicy_shrimp', 'sardine_rice', 'braised_carp', 'sweet_carp']) { s.known[id] = 1; if (k) s.dishes[id] = k; }
      new Function('s', code || '')(s);
      G.Sim.init(s);
      G.Tale.due = () => false; G.Side.due = () => ''; G.Album.near = () => ''; G.Restaurant.arrivalRate = () => 0; G.Days.folk = null; G.Days.guide = () => null;
      if (G.Home.inside) G.Home.leave();
      s.clock = c;
      G.Actor.place(G.player, 23, 25);
      if (!s.open) G.Restaurant.setOpen(s, true);
      window.words = []; window.said = [];
      const float = G.Render.float, toast = G.UI.toast;
      G.Render.float = (x, y, text, o) => { window.words.push(text); float(x, y, text, o); };
      G.UI.toast = (text, kind) => { window.said.push(text); toast(text, kind); };
      G.UI.refresh();
    }, [day, clock, n, more]);
    await settle(p);
  };
  const sign = async (p) => { await p.tap('.btn.open'); await p.waitForSelector('.door-sheet .act.hawk'); await p.waitForTimeout(350); };
  /** 按钮够不够手指点，字有没有溢出去，在不在屏幕里。 */
  const fits = (p, sel) => p.evaluate((q) => {
    const bad = [], all = [...document.querySelectorAll(q)];
    if (!all.length) bad.push('没有这个按钮');
    for (const b of all) {
      const r = b.getBoundingClientRect(), name = b.textContent.slice(0, 12);
      if (r.height < 44 || r.width < 44) bad.push(`${name} 只有 ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) bad.push(`${name} 出了屏幕`);
      if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) bad.push(`${name} 的字溢出来了`);
    }
    return bad;
  }, sel);
  const words = (p) => p.evaluate(() => window.words.join('|')), said = (p) => p.evaluate(() => window.said.join('|'));
  const hawk = (p) => p.evaluate(() => { const { came, sold, left, coins } = G.state.hawk; return { came, sold, left, coins, wait: G.Hawk.folk.filter((c) => c.st === 'wait').length, here: G.Hawk.folk.length }; });

  /** 牌子上按下去，问一句，敲起来；人涌过来，点谁谁应声，她穿得过去；锣歇了报数；再按说得出哪天能敲；日结有一格。 */
  async function gong({ p, touch }) {
    await at(p, 15, 12, 8);
    await sign(p);
    const purse = await p.evaluate(() => G.state.coins);
    assert.match(await p.textContent('.act.hawk'), /叫铁蛋敲锣.*来 18 位.*3200 金币/);
    assert.deepEqual(await fits(p, '.door-sheet .btns .act'), []);
    await p.tap('.act.hawk');
    assert.match(await p.textContent('[role=alertdialog]'), /吆喝来 18 位.*不占桌.*菜够：台上有 \d+ 份.*今天多半赚不回锣钱。第 17 天办鱼宴，那天敲才划算.*3200 金币，下一回得等到第 30 天/s);
    await p.waitForTimeout(500);
    assert.deepEqual(await fits(p, '[role=alertdialog] .act'), []);
    await p.tap('[role=alertdialog] [data-a=no]');
    assert.equal(await p.evaluate(() => G.state.coins), purse, '再等等，一个子儿也不收');
    await p.tap('.act.hawk');
    await p.waitForTimeout(500);
    await p.tap('[role=alertdialog] [data-a=yes]');
    assert.deepEqual(await p.evaluate(() => [G.Panels.isOpen(), G.Sim.paused, G.state.coins]), [false, false, purse - 3200]);
    await p.waitForFunction(() => /铁蛋在敲锣，还有 \d+ 分拿走 0\/18/.test(document.querySelector('.ev.hawk').textContent) && !document.querySelector('.ev.hawk').hidden);
    await p.waitForTimeout(400);
    assert.deepEqual((await p.evaluate(layout)).bad, []);

    await forward(p, () => G.Hawk.folk.filter((c) => c.st === 'wait').length >= 6, 9);
    assert.match(await words(p), /当——！/);
    // 点一位：他说句话，她照样往那儿走
    await settle(p);
    const spot = await p.evaluate(() => { const box = document.querySelector('.stick').getBoundingClientRect(), c = G.Hawk.folk.filter((q) => q.st === 'wait').map((q) => ({ q, d: Math.hypot(q.a.x - G.player.x, q.a.y - G.player.y) })).sort((a, b) => a.d - b.d)[0].q; window.words = []; return { x: c.a.x, y: c.a.y - 8, stick: box.width }; });
    const q = await onScreen(p, spot.x, spot.y);
    await touch('touchStart', q.x, q.y); await p.waitForTimeout(60); await touch('touchEnd');
    await p.waitForFunction(() => window.words.some((t) => /排着呢|筷子|带走，带走|大份的|回家|热乎|真香|拎好/.test(t)));
    // 从人堆底下一路走进门：用不了多久
    await p.evaluate(() => { G.Actor.place(G.player, 23, 25); const d = G.map.restaurant.door[0]; G.Sim.walk((d.x + 0.5) * 16, (d.y + 0.5) * 16, null, 2, true); });
    await forward(p, () => Math.floor(G.player.y / 16) <= G.map.restaurant.door[0].y, 4);
    assert.deepEqual(await p.evaluate(() => { const { door } = G.map.restaurant; return G.Hawk.folk.filter((c) => c.st === 'wait' && door.some((d) => Math.floor(c.a.x / 16) === d.x && Math.floor(c.a.y / 16) <= d.y + 1)).length; }), 0, '没人堵着门');

    await forward(p, () => !G.Hawk.on(), 70);
    const h = await hawk(p);
    assert.deepEqual([h.came, h.sold, h.left], [18, 18, 0]);
    assert.match(await said(p), new RegExp(`锣歇了：来了 18 位，卖出 18 份，进账 ${h.coins} 金币`));
    await p.waitForFunction(() => document.querySelector('.ev.hawk').hidden);
    await sign(p);
    assert.match(await p.textContent('.act.hawk'), /下一回要等第 30 天/);
    await p.tap('.act.hawk');
    assert.match(await said(p), /锣是借来的，下一回要等第 30 天/, '敲不了，点了也说得出为什么');
    assert.equal(await p.locator('[role=alertdialog]').count(), 0);
    await p.tap('.sheet .x');
    await forward(p, () => !G.Hawk.folk.length, 20);
    await p.evaluate(() => { const s = G.state; G.Restaurant.setOpen(s, false); s.clock = 23; G.Sim.sleep(s); });
    await p.waitForSelector('.sum-sheet');
    assert.match(await p.textContent('.sum-sheet'), new RegExp(`铁蛋敲锣18 位卖出 18 份，进账 ${h.coins}`));
  }

  /** 台上空着：都端着空碗等；锣歇了再等一会儿，没菜就走，不扣口碑。敲到一半重开页面，没拿到的接着来。 */
  async function bare({ p, touch }) {
    await at(p, 15, 12, 0, 's.inv = {}; s.rep = 60;');
    await sign(p);
    await p.tap('.act.hawk');
    assert.match(await p.textContent('[role=alertdialog]'), /菜只凑得出 0 份。先备足了，再敲不迟/);
    await p.waitForTimeout(500);
    // 手指还按着的时候弹出来的，松手那一下不算「敲吧」
    const yes = await p.evaluate(() => { const r = document.querySelector('[role=alertdialog] [data-a=yes]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.tap('[role=alertdialog] [data-a=no]');
    await touch('touchStart', ...yes); await p.evaluate(() => { G.HawkUI.ask(); return Promise.all(document.querySelector('[role=alertdialog]').getAnimations().map((a) => a.finished)); }); await touch('touchEnd');
    await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('[role=alertdialog]').length, G.state.hawk.n]), [1, 0], '同一下就把钱花了');
    await p.tap('[role=alertdialog] [data-a=yes]');
    await forward(p, () => G.state.hawk.came >= 10, 20);
    await p.evaluate(() => { const s = G.deserialize(G.serialize(G.Sim.snapshot())); G.Main.begin(s); G.Restaurant.arrivalRate = () => 0; });
    await p.evaluate(() => { for (let i = 0; i < 9 && G.Scenes.on(); i++) G.Scenes.skip(); if (G.Panels.isOpen()) G.Panels.close(); });
    await forward(p, () => G.state.open && G.Hawk.on() && G.Hawk.folk.length > 3, 20);
    assert.equal(await p.evaluate(() => G.state.hawk.fee), 3200, '钱不再收');
    await forward(p, () => G.state.hawk.t === 0, 40);
    await p.waitForFunction(() => /锣歇了，\d+ 位还在等菜/.test(document.querySelector('.ev.hawk').textContent));
    await p.waitForTimeout(300);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    const rep = await p.evaluate(() => G.state.rep);
    await forward(p, () => !G.Hawk.on(), 30);
    assert.match(await words(p), /下回早点来/);
    assert.match(await said(p), /锣歇了：来了 18 位，卖出 0 份/);
    assert.equal(await p.evaluate(() => G.state.rep), rep, '不扣口碑');
  }

  /** 鱼宴当天到了晚上，金匾还差得多：大按钮提一句，按下去敲一回，主题菜一份份往外拿。 */
  async function feast({ p }) {
    await at(p, 17, 18.5, 0, "s.feast = { day: 17, theme: 'sea' }; s.dishes = { spicy_shrimp: 20 }; for (const id of G.Feast.dishes('sea').filter((q) => G.Orders.on(s, q))) s.dishes[id] = 14;");
    const lack = await p.evaluate(() => G.Hawk.hint(G.state)?.lack);
    assert.equal(lack, 24);
    await says(p, `金匾还差 ${lack} 份 · 叫铁蛋敲锣`);
    assert.match(await p.textContent('[role=alertdialog]'), /主题菜够：台上有 \d+ 份/);
    assert.doesNotMatch(await p.textContent('[role=alertdialog]'), /赚不回/, '正是该敲的时候');
    await p.waitForTimeout(500);
    await p.tap('[role=alertdialog] [data-a=yes]');
    await forward(p, () => !G.Hawk.on(), 90);
    const sold = await p.evaluate(() => G.Feast.today(G.state));
    assert.equal(sold.sold, 18);
    assert.equal(sold.medal, 2);
    await p.evaluate(() => { G.Panels.close(); G.Panels.open('feast'); });
    await p.waitForTimeout(350);
    assert.deepEqual(await fits(p, '.feast-sheet .btns .act'), []);
    assert.match(await p.textContent('.feast-sheet .act.hawk'), /下一回要等第 32 天/);
  }

  return { '敲锣': gong, '敲锣没有菜': bare, '敲锣赶鱼宴': feast };
};
