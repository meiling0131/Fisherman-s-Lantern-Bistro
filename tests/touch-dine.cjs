'use strict';
// 船工送晚饭：渔船面板里的开关、船坞面板上写着谁去送、端菜上船点着灯开出去、回来说话、日结和日记、她也在海上、她在外镇。由 tests/touch.cjs 带着跑：node tests/touch.cjs 送晚饭
module.exports = (kit) => {
  const { assert, skip, forward, settle, onScreen, says } = kit, { bay, roomy, poke } = require('./touch-crew.cjs').tools(kit);
  /** 白天那趟办完了，台上 n 份菜一样；六盏灯都认得，今晚五盏点了菜。story：石头塔那盏还没去过。 */
  async function dusk(p, clock, o = {}) {
    await bay(p, o.lv || 3, 3, { trips: 9, clock });
    await p.evaluate(([n, story]) => {
      const s = G.state;
      if (story) for (const id of ['light6', 'sea9']) delete s.side.seen[id];
      s.daily.crew.on = 3; s.sea.trips = 9; s.flags.dined = false;
      for (const id of ['spicy_shrimp', 'sweet_carp']) s.known[id] = 1;
      s.dishes = n ? { spicy_shrimp: n, sweet_carp: n, carp_soup: n, tuna_bowl: n, steamed_bass: n } : {};
      s.pot = { got: true, line: 0, n: 0, t: 0 };
      G.Side.due = () => ''; G.Album.near = () => ''; G.UI.refresh();                   // 就站在船边：不提留影
    }, [o.n == null ? 12 : o.n, o.story]);
  }
  const text = (p, sel) => p.textContent(sel), toasts = (p, re) => p.waitForFunction((q) => new RegExp(q).test(window.said.join('|')), re).catch(async () => { throw new Error(`该说「${re}」，说过的是：${await p.evaluate(() => window.said.join('|'))}`); });
  /** 冒过的提示都记下来：几条一起冒，挂不了多久。 */
  const listen = async (p) => { await p.waitForTimeout(450); await p.evaluate(() => { G.Toasts.hush(); window.said = []; new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) window.said.push(n.textContent); }).observe(document.querySelector('.toasts'), { childList: true }); }); };      // 刚开局那几句是攒着慢慢说的，先不要了
  const dock = (p) => p.evaluate(() => G.Panels.open('sea'));

  /** 点停着的船，开关一打开就看得见；关了，船坞面板和大按钮都说得她自己去；再开回来。 */
  async function lever({ p, touch }) {
    await dusk(p, 15);
    const o = await p.evaluate(() => { const q = G.map.objects.find((m) => m.kind === 'trawler'); return { x: (q.x + q.w / 2) * 16, y: (q.y + q.h / 2) * 16 }; });
    await poke(p, touch, o.x, o.y);
    await forward(p, () => G.Panels.isOpen(), 30);
    const row = '.crew-sheet .supper[role=switch]', on = () => p.getAttribute(row, 'aria-checked');
    assert.equal(await on(), 'true', '原来就开着');
    assert.match(await text(p, row), /傍晚帮我送晚饭.*今晚 5 盏灯点了菜，17 点以后送去，菜钱分他们两成/s);
    assert.ok(await p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(), b = document.querySelector('.sheet .body').getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= Math.min(b.bottom, innerHeight) + 1; }, row), '不用往下找');
    await roomy(p);
    await p.tap(row);
    assert.equal(await on(), 'false');
    assert.equal(await p.evaluate(() => G.state.crew.dine), false);
    assert.match(await text(p, row), /还有 5 盏灯，得你自己去送/);
    await p.tap('.sheet .x');
    await p.evaluate(() => { G.state.clock = 17.2; });
    await forward(p, () => G.state.clock > 17.4, 20);
    assert.equal(await p.evaluate(() => G.state.daily.crew.dine.on), 0, '关着就不去');
    await says(p, '外海 5 盏灯等着吃饭');
    await forward(p, () => G.Panels.isOpen(), 30);
    assert.equal(await p.locator('.sea-order .by-crew').count(), 0);
    await roomy(p, '.sea-side');
    await p.tap('.sheet .supper [data-a=dine]');                                    // 开关关着，也叫得动这一趟
    assert.match(await text(p, '.sheet .supper'), /正往船上端菜/);
    assert.equal(await p.locator('.sheet .supper [data-a=dine]:not([disabled])').count(), 0, '已经在装了');
    await p.tap('.sheet .x');
    await forward(p, () => G.state.daily.crew.dine.on === 2, 40);
  }

  /** 从端菜到回来：头一回说清楚是怎么回事；开着的船点得着；回来说送了几盏、谁带了话；日结一格，日记一行。 */
  async function trip({ p, touch }) {
    await dusk(p, 16.95);
    await listen(p);
    await forward(p, () => G.state.daily.crew.dine.on === 1, 20);
    const ship = () => p.evaluate(() => { G.Panels.open('crew'); const t = document.querySelector('.crew-ship .sea-tip').textContent; G.Panels.close(); return t; });
    assert.match(await ship(), /等船工端菜来/, '船上还没人，灯没点呢');
    await toasts(p, '船工来端菜了.*点渔船');
    await forward(p, () => G.npcs.some((n) => n.box), 40);
    assert.ok(await p.evaluate(() => G.npcs.find((n) => n.box).actor.carry === 'crew_box' && G.Icons.has('crew_box')), '手上提着食盒');
    await forward(p, () => { const A = G.CrewArt, lv = G.state.buildings.trawler; return G.npcs.some((n) => n.box && n.sea) && A.docked(G.state, lv) !== A.ship({ lv, ang: Math.PI, crew: A.aboard() }); }, 40);      // 上了船，食盒码在甲板上
    assert.match(await ship(), /船上点了灯/);
    await forward(p, () => G.Crew.phase(G.state).st === 'leave', 40);
    await toasts(p, '渔船点着灯出去了.*5 盏灯.*点');
    const at = await p.evaluate(() => { const q = G.Crew.where(G.state); return { x: q.x * 16, y: q.y * 16 }; });
    await p.evaluate(([x, y]) => G.Actor.place(G.player, 41, Math.min(34, Math.round(y / 16) - 2)), [at.x, at.y]);
    await settle(p);
    const now = await p.evaluate(() => { const q = G.Crew.where(G.state); return { x: q.x * 16, y: q.y * 16 }; });
    await poke(p, touch, now.x, now.y);
    await p.waitForFunction(() => G.Panels.isOpen());
    assert.match(await text(p, '.crew-ship .sea-tip'), /送晚饭去了/);
    assert.match(await text(p, '.crew-sheet .supper'), /点以前回来/);
    await roomy(p);
    await p.tap('.sheet .x');
    await forward(p, () => G.state.daily.crew.dine.n > 0, 90);
    await toasts(p, '送晚饭的船回来了，5 盏灯都吃上了，挣了 \\d+ 金币');
    await toasts(p, '让带句话：「');
    await p.evaluate(() => G.Panels.open('crew', { tab: 'log' }));
    assert.match(await text(p, '.crew-sheet .msg'), /晚上又跑一趟，给.*送了饭/);
    assert.match(await text(p, '.crew-sheet .supper'), /今晚送到 5 盏，挣了 \d+ 金币/);
    await roomy(p);
    await p.tap('.sheet .x');
    await dock(p);
    assert.match(await text(p, '.sea-side'), /船工送到了/);
    await p.tap('.mark[data-id=zheng]');
    assert.match(await text(p, '.sea-tip'), /船工送到了，挣了 \d+ 金币/);
    await roomy(p, '.sea-side');
    await p.tap('.sheet .x');
    await p.evaluate(() => { G.state.clock = 23.99; });
    await forward(p, () => G.Sim.dayOver, 60);
    await p.waitForSelector('.sum-sheet');
    assert.match(await text(p, '.sum-sheet .tiles'), /送晚饭\s*\+\d+5 盏灯/);
    assert.match(await text(p, '.sum-sheet .crew'), /送晚饭 5 盏/);
  }

  /** 单子上一盏一盏写着谁去送；大按钮只催讲故事的那一单。 */
  async function mine({ p }) {
    await dusk(p, 17.02, { story: true });
    await p.evaluate(() => { G.state.daily.crew.dine.on = 0; G.state.clock = 16.9; });
    await dock(p);
    const tags = () => p.locator('.sea-order .by-crew').allTextContents(), n = await p.locator('.sea-order').count();
    assert.equal(await p.locator('.sea-order.story .by-crew').count(), 0, '头一回的那盏归她');
    assert.equal((await tags()).length, n - 1);
    assert.match((await tags())[0], /船工替你送/);
    assert.match(await text(p, '.sheet .supper [data-a=dine]'), /17 点才亮/);
    await roomy(p, '.sea-side');
    await p.tap('.sheet .x');
    await forward(p, () => G.state.daily.crew.dine.on === 2, 60);
    await dock(p);
    assert.ok((await tags()).some((t) => /正送过去/.test(t)));
    await p.tap('.sheet .x');
    await p.evaluate(() => { G.state.dishes = { carp_soup: 9, tuna_bowl: 9, spicy_shrimp: 9, sweet_carp: 9 }; G.UI.refresh(); });
    await says(p, '外海 1 盏灯等着吃饭');
    await p.evaluate(() => { G.Panels.close(); G.state.side.seen.light6 = G.state.side.seen.sea9 = 32; G.player.intent = null; G.UI.refresh(); });
    await p.waitForFunction(() => !/外海/.test(document.querySelector('.service').textContent) || document.querySelector('.service').hidden);
  }

  /** 她自己也在海上：海图上有自家的船，开着灯挨家送；她带着谁家的菜，那家不抢。 */
  async function afloat({ p }) {
    await dusk(p, 17.02, { n: 14 });
    await forward(p, () => G.state.daily.crew.dine.on === 2 && G.Crew.phase(G.state).st === 'gone', 60);
    await dock(p);
    assert.equal(await p.locator('.sea-chart .me').count(), 1);
    assert.match(await text(p, '.sea-tip'), /替你送晚饭/);
    await p.tap('.sea-foot [data-a=go]');
    await p.waitForFunction(() => G.Town.at === 'sea');
    const off = () => p.evaluate(() => { const q = G.Crew.spot(G.state); return Math.hypot(G.player.x / 16 - q.x, G.player.y / 16 - q.y); });
    await p.evaluate(() => { const q = G.Crew.spot(G.state); G.Sea.trip.wait = 1e9; Object.assign(G.player, { x: (q.x - 4) * 16, y: (q.y + 4) * 16, vx: 0, vy: 0 }); });
    await settle(p);
    await p.waitForTimeout(400);
    assert.ok(await off() > 1.3, '挨着，不钻到船底下');
    await forward(p, () => Object.keys(G.state.daily.crew.dine.fed).length > 0, 90);
    await p.evaluate(() => G.Panels.open('sea'));
    assert.match(await text(p, '.sea-side'), /船工送到了/);
  }
  afloat.field = true;

  /** 她在外镇：船工照样送，回来捎个信。 */
  async function away({ p }) {
    await dusk(p, 16.6);
    await p.evaluate(() => { G.state.buildings.road = 5; G.Town.go('sand'); });
    await p.waitForFunction(() => G.Town.at === 'sand');
    await listen(p);
    await p.evaluate(() => { const s = G.state; s.clock = Math.max(s.clock, 17); });
    await forward(p, () => G.Scenes.on(), 40);                                      // 头一回到镇上，有人招呼
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on());
    await forward(p, () => G.state.daily.crew.dine.n > 0, 260);
    await toasts(p, '家里捎信：送晚饭的船回来了');
  }

  return { '船工送晚饭：开关、叫他们走一趟': lever, '船工送晚饭：端菜、开船、回来说话': trip, '船工送晚饭：只催讲故事的那一盏': mine, '船工送晚饭：她也在海上': afloat, '船工送晚饭：她在外镇': away };
};
