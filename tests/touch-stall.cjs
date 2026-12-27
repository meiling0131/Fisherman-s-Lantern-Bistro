'use strict';
// 自家摊位名气四级往上：五格货台、金字招牌、大主顾。由 tests/touch.cjs 带着跑：node tests/touch.cjs 五格货台
module.exports = ({ assert, forward, settle, says, onScreen, layout }) => {
  /** 第 day 天 clock 点，大集开到顶，摊位卖过 sold 金币；店没开，别的事都不来打岔。提示、飘的字都记下来。 */
  const at = async (p, day, clock, sold, more) => {
    await p.evaluate(([d, c, n, code]) => {
      const s = G.state;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, workshop: 3, storage: 6, road: 3, bazaar: 5 });
      Object.assign(s, { day: d, clock: c, draws: 99, coins: 3000, daily: G.newDaily(d) });
      s.tale.from = 1; s.tale.read = 9; s.flags.told = 99; s.flags.wished = s.flags.boat = true; s.wear.seen = 1; s.quest.index = G.QUESTS.length; s.stats.served = 200;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
      s.daily.boat.gone = true; Object.assign(s.daily.fired, { cat: 1, am: 1, pm: 1, fair: 1 });
      s.feast = { day: d + 9, theme: 'river' }; s.inv = { bass: 40, carp: 30, veg: 40, ginger: 40 }; s.dishes = {};
      for (const id of ['steamed_bass', 'spicy_shrimp', 'sardine_rice', 'braised_carp', 'sweet_carp']) { s.known[id] = 1; s.dishes[id] = 12; }
      s.bazaar.sold = n; s.bazaar.told = G.Bazaar.fame(s);
      new Function('s', code || '')(s);
      G.Sim.init(s);
      G.Tale.due = () => false; G.Side.due = () => ''; G.Album.near = () => ''; G.Restaurant.arrivalRate = () => 0; G.Days.folk = null; G.Days.guide = () => null;
      if (G.Home.inside) G.Home.leave();
      s.clock = c;
      G.Actor.place(G.player, 48, 32);
      window.words = []; window.said = [];
      const float = G.Render.float, toast = G.UI.toast;
      G.Render.float = (x, y, text, o) => { window.words.push(text); float(x, y, text, o); };
      G.UI.toast = (text, kind) => { window.said.push(text); toast(text, kind); };
      G.UI.refresh();
    }, [day, clock, sold, more]);
    await settle(p);
  };
  const said = (p) => p.evaluate(() => window.said.join('|')), words = (p) => p.evaluate(() => window.words.join('|'));
  /** 这几样够不够手指点，字有没有溢出去，横着出没出屏幕。 */
  const fits = (p, sel) => p.evaluate((q) => {
    const bad = [], all = [...document.querySelectorAll(q)];
    if (!all.length) bad.push('一个也没有');
    for (const b of all) {
      const r = b.getBoundingClientRect(), name = b.textContent.slice(0, 12);
      if (r.height < 44 || r.width < 44) bad.push(`${name} 只有 ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (r.left < 0 || r.right > innerWidth) bad.push(`${name} 出了屏幕`);
      if (b.scrollWidth > b.clientWidth + 1) bad.push(`${name} 的字溢出来了`);
    }
    return bad;
  }, sel);
  const deal = (p) => p.evaluate(() => { const d = G.BazaarUI.current().deal; return d && { state: d.state, offer: d.offer, item: d.item, n: d.n }; });
  const tray = (p) => p.evaluate(() => G.state.bazaar.tray);

  /** 五级：摆得下五样，第六样摆不上；讲价、成交照旧；卖够了当场升六级，摊子换样。 */
  async function shelf({ p }) {
    await at(p, 12, 15, 239900);
    const old = await p.evaluate(() => G.BazaarArt.sprite({ id: 'mine' }, { state: G.state, time: 0 }).height);
    await says(p, '去摆摊卖货');
    await forward(p, () => G.Panels.isOpen(), 60);
    await p.waitForTimeout(400);
    assert.match(await p.textContent('.hg-side'), /摊位名气 5 级.*换上金字招牌，买主肯多加一回.*0\/5 样/s);
    const goods = ['steamed_bass', 'spicy_shrimp', 'sardine_rice', 'braised_carp', 'sweet_carp'];
    for (const id of goods) await p.tap(`.hg-pool [data-id=${id}]`);
    assert.deepEqual(await tray(p), goods);
    await p.tap('.hg-pool [data-id=carp]');
    assert.deepEqual(await tray(p), goods, '第六样摆不上');
    assert.match(await said(p), /摊上摆满了/);
    assert.deepEqual(await fits(p, '.hg-pool .cell'), []);
    await p.tap('.hg-pool [data-id=sweet_carp]'); await p.tap('.hg-pool [data-id=sweet_carp]');
    assert.deepEqual(await tray(p), goods, '拿下来还能再摆上');

    await p.tap('[data-a=call]');
    await p.evaluate(() => { G.BazaarUI.current().deal.limit = 3; });
    await p.waitForTimeout(450);
    const first = await deal(p);
    assert.deepEqual(await fits(p, '.hg-talk .act'), []);
    await p.tap('[data-a=more]');
    await p.waitForTimeout(450);
    const raised = await deal(p), had = await p.evaluate((id) => G.state.dishes[id], raised.item);
    assert.ok(raised.offer > first.offer && raised.state === 'talk', '该加了价');
    await p.tap('[data-a=accept]');
    assert.deepEqual(await p.evaluate((id) => [G.state.coins, G.state.dishes[id], G.Bazaar.fame(G.state)], raised.item), [3000 + raised.offer, had - raised.n, 6]);
    assert.match(await said(p), /摊位名气升到 6 级：换上金字招牌，买主肯多加一回/);
    assert.equal(await p.locator('.hg-fame em.on').count(), 2, '到手的两块牌子亮着');
    await p.waitForTimeout(600);
    await p.tap('.sheet .x');
    const tall = await p.evaluate(() => G.BazaarArt.sprite({ id: 'mine' }, { state: G.state, time: 0 }).height);
    assert.ok(tall > old + 8, `摊子该换了样：${old} → ${tall}`);
    await settle(p);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
  }

  /** 头天傍晚小厮跑来说一声；第二天人在摊前，点他就领着过去；先给几份，再去做，齐了一起交；挑着食盒走。头天睡得早，小厮第二天一早来。 */
  async function patron({ p, touch }) {
    await at(p, 37, 16.95, 350000);
    await p.evaluate(() => { G.Actor.place(G.player, 24, 25); });
    await forward(p, () => window.said.some((t) => /差人来说/.test(t)), 40);
    const o = await p.evaluate(() => { const { item, n, price, day } = G.state.bazaar.big; return { item, n, price, day, name: G.Patron.who(G.state.bazaar.big).name, dish: G.RECIPES[item].name }; });
    assert.equal(o.day, 38);
    assert.match(await said(p), new RegExp(`${o.name}差人来说：明天要 ${o.n} 份${o.dish}`));
    assert.match(await words(p), /明天劳烦您啦/);
    // 明天才来：摊位上看得见单子，先做着
    await p.evaluate(() => { if (G.Panels.isOpen()) G.Panels.close(); G.Panels.open('haggle'); });
    await p.waitForSelector('.hg-big');
    assert.match(await p.textContent('.hg-big'), new RegExp(`明天来取 ${o.n} 份${o.dish}`));
    await p.tap('.sheet .x');

    await p.evaluate((id) => { const s = G.state; s.day = 38; s.daily = G.newDaily(38); s.daily.boat.gone = true; Object.assign(s.daily.fired, { cat: 1, am: 1, pm: 1, fair: 1 }); s.clock = 15; s.dishes[id] = 5; G.Actor.place(G.player, 49, 33); G.UI.refresh(); }, o.item);
    await forward(p, () => G.Patron.men.length === 2, 2);
    await p.waitForFunction(([name, n]) => { const b = document.querySelector('.ev.patron'); return !b.hidden && b.textContent.includes(name) && b.textContent.includes(`5/${n}`); }, [o.name, o.n]);
    await settle(p);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    const spot = await p.evaluate(() => { const a = G.Patron.men[0].a; return [a.x, a.y - 8]; }), q = await onScreen(p, spot[0], spot[1]);
    await touch('touchStart', q.x, q.y); await p.waitForTimeout(60); await touch('touchEnd');
    await forward(p, () => G.Panels.isOpen(), 20);
    assert.ok((await words(p)).includes(await p.evaluate(() => G.Patron.who(G.state.bazaar.big).ask)), '点他有话说');
    await p.waitForTimeout(400);
    assert.match(await p.textContent('.hg-big'), /先给 5 份/);
    assert.deepEqual(await fits(p, '.hg-big .act'), []);
    await p.tap('.hg-big [data-k=give]');
    assert.deepEqual(await p.evaluate((id) => [G.state.coins, G.state.dishes[id], G.Patron.left(G.state)], o.item), [3000 + 5 * o.price, 0, o.n - 5]);
    assert.match(await p.textContent('.hg-talk'), new RegExp(`还差 ${o.n - 5} 份`));
    assert.match(await p.textContent('.hg-big'), new RegExp(`剩下的 ${o.n - 5} 份`));
    await p.tap('.hg-big [data-k=cook]');
    assert.ok(await p.evaluate(() => !document.querySelector('.hg')), '去做菜，摊位的窗子收起来');
    await p.evaluate(() => { if (G.Panels.isOpen()) G.Panels.close(); });

    await p.evaluate(([id, n]) => { G.state.dishes[id] = n; G.Actor.place(G.player, 52, 32); G.UI.refresh(); }, [o.item, o.n]);
    await p.waitForFunction(() => document.querySelector('.act-key').textContent.includes('交货'));      // 站在摊子跟前，动作键也写着
    await p.evaluate(() => { G.Actor.place(G.player, 49, 33); G.UI.refresh(); });
    await says(p, `菜齐了 · 给${o.name}送去`);
    await forward(p, () => G.Panels.isOpen(), 20);
    await p.waitForTimeout(400);
    const extra = Math.round(o.n * o.price * 0.1);
    assert.match(await p.textContent('.hg-big .act'), new RegExp(`交货\\+${(o.n - 5) * o.price + extra}`));
    await p.tap('.hg-big [data-k=give]');
    assert.deepEqual(await p.evaluate((id) => [G.state.coins, G.state.dishes[id], G.state.bazaar.big], o.item), [3000 + o.n * o.price + extra, 5, null]);
    assert.match(await p.textContent('.hg-talk'), new RegExp(`${o.n} 份都齐了，多给了 ${extra}`));
    assert.equal(await p.locator('.hg-big').count(), 0);
    await p.waitForTimeout(500);
    await p.tap('.sheet .x');
    await p.waitForFunction(() => document.querySelector('.ev.patron').hidden);
    assert.ok(await p.evaluate(() => G.Patron.men.every((m) => m.full)), '食盒装满了');
    await forward(p, () => !G.Patron.men.length, 40);

    await p.evaluate(() => { const s = G.state; s.day = 41; s.daily = G.newDaily(41); s.daily.boat.gone = true; Object.assign(s.daily.fired, { cat: 1, am: 1, pm: 1, fair: 1 }); s.clock = 6.2; window.said.length = window.words.length = 0; G.Actor.place(G.player, 24, 25); G.UI.refresh(); });
    await forward(p, () => window.said.some((t) => /差人来说/.test(t)), 40);
    assert.match(await said(p), /差人来说：今天要 \d+ 份/);
    assert.match(await words(p), /今天劳烦您啦/);
    assert.equal(await p.evaluate(() => G.state.bazaar.big.day), 41);
  }

  return { '五格货台讲价': shelf, '大主顾交货': patron };
};
