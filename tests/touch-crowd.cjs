'use strict';
// 定时营业、客流、歇到开门：手指点一遍。由 tests/touch.cjs 带起来跑：node tests/touch.cjs 牌子
module.exports = ({ assert, WIDE, TALL, forward, settle, says }) => {
  /** 第 day 天 clock 点，站在店门口，料够一轮，没有别的事来打岔。 */
  const at = (p, day, clock, more) => p.evaluate(([d, c, code]) => {
    const s = G.state;
    Object.assign(s, { day: d, clock: c, draws: 99, daily: G.newDaily(d) });
    s.stats.served = 30; s.trap.hauls = 1; s.flags.boat = s.flags.wished = true; s.flags.told = 99;
    s.daily.plan = 'giant'; s.daily.boat.gone = true; Object.assign(s.daily.fired, { cat: 1, am: 1, pm: 1 });      // 馋猫和鱼汛会把她叫起来
    G.Album.near = () => '';                               // 站在店门口，大按钮上会换成「在这儿画一张」
    s.inv = { crucian: 9, shrimp: 6 };
    s.quest = { index: G.QUESTS.findIndex((q) => q.id === 'rest2'), done: false };
    G.Actor.place(G.player, 23, 22);
    G.Hours.init();
    new Function('s', code || '')(s);
    G.UI.refresh();
  }, [day, clock, more]);
  /** 弹出来的面板：字有没有溢出去，按钮够不够手指点。 */
  const fits = (p) => p.evaluate(() => {
    const sheet = document.querySelector('.sheet'), box = sheet.getBoundingClientRect(), bad = [];
    if (box.left < 0 || box.right > innerWidth || box.top < 0 || box.bottom > innerHeight + 1) bad.push('面板出了屏幕');
    for (const e of sheet.querySelectorAll('*')) {
      const words = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()), body = e.classList.contains('body');
      if ((words || body) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push(`${e.className || e.tagName} 里的字溢出来了：${e.textContent.trim().slice(0, 20)}`);
    }
    for (const b of sheet.querySelectorAll('.btns .act')) if (b.getBoundingClientRect().height < 40) bad.push(`${b.textContent} 太矮`);
    return bad;
  });
  const label = (p) => p.textContent('.btn.open span');
  const sign = async (p) => { await p.tap('.btn.open'); await p.waitForSelector('.door-sheet'); await p.waitForTimeout(350); };

  /** 翻牌子：今天明天什么由头、客流、爱点的菜；改菜单、收牌、再开门。 */
  async function board({ p }) {
    await at(p, 16, 9, 's.tale.from = 1; s.buildings.stove = 3; s.inv.carp = 4; s.inv.spice = 6;');
    await p.waitForFunction(() => document.querySelector('.btn.open span').textContent === '11 点开');
    await sign(p);
    const say = await p.evaluate(() => document.querySelector('.door-sheet').innerText);
    assert.match(say, /打烊 · 11 点开门/);
    assert.match(say, /今天\s*商队过境/);
    assert.match(say, /明天\s*端午/);
    assert.match(say, /爱点辣的[\s\S]*红烧鲤鱼/);
    assert.equal(await p.locator('.flow i').count(), 16);
    for (const [width, height] of [[WIDE, TALL], [1180, 710], [1080, 810], [844, 390], [375, 667], [320, 640]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(120);
      assert.deepEqual(await fits(p), [], `${width}×${height}`);
    }
    await p.setViewportSize({ width: WIDE, height: TALL });

    await p.tap('.door-sheet [data-a=menu]');
    await p.waitForTimeout(350);
    assert.equal(await p.locator('.sheet [data-a=make]').count(), 0, '不在灶台跟前，只能改菜单，做不了菜');
    await p.locator('.sheet [data-a=shelf]').first().tap();
    assert.equal(await p.evaluate(() => G.Orders.menu(G.state).includes(G.RECIPE_ORDER[0])), false);
    await p.tap('.sheet .x');

    await p.evaluate(() => { G.state.clock = 10.99; });
    await forward(p, () => G.state.open);                                    // 到点自己开
    await p.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('午市开门了')));
    assert.equal(await label(p), '营业中');
    await sign(p);
    await p.tap('.door-sheet [data-a=toggle]');
    assert.deepEqual(await p.evaluate(() => [G.state.open, G.Panels.isOpen(), G.Sim.paused]), [false, false, false]);
    assert.equal(await label(p), '收了牌');
    await sign(p);
    await p.tap('.door-sheet [data-a=toggle]');
    assert.equal(await p.evaluate(() => G.state.open), true);
  }

  /** 歇到开门：大按钮点一下就快进，再点一下就起来；停在开门前一刻，到点自己开。宽屏顶上还挂着一块牌子。 */
  async function nap({ p, touch }) {
    await at(p, 3, 7, 's.inv.radish = 3;');                                   // 今天立冬，萝卜也买好了：真没别的事了
    await says(p, '歇到 11 点开门');
    await p.waitForSelector('.nap');
    await p.waitForFunction(() => G.state.clock > 7.6);
    assert.match(await p.textContent('.nap'), /午市 11 点开门/);
    await touch('touchStart', WIDE / 2, TALL * 0.55);                          // 点在地上：只是起来，不走过去
    await touch('touchEnd');
    await p.waitForFunction(() => !G.Sim.resting && document.querySelector('.nap').hidden);
    assert.equal(await p.evaluate(() => G.player.intent), null);
    await says(p, '歇到 11 点开门');
    await says(p, '点一下就起来');
    assert.equal(await p.evaluate(() => G.Sim.resting), null);
    await says(p, '歇到 11 点开门');
    await p.waitForFunction(() => !G.Sim.resting, null, { timeout: 8000 });
    assert.ok(await p.evaluate(() => G.state.clock > 10.8 && G.state.clock < 11.01));
    await p.waitForFunction(() => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('快开门了')));
    await forward(p, () => G.state.open);

    await p.setViewportSize({ width: 1080, height: 810 });
    await at(p, 9, 22.8, 's.coins = 1234567; s.wood = s.stone = 999; G.Restaurant.setOpen(s, false); G.customers.length = 0;');
    await p.waitForFunction(() => document.querySelector('.door-chip').textContent.includes('打烊 · 明天 11 点开门'));
    const row = await p.evaluate(() => [...document.querySelectorAll('.top > button, .top > .chip')].filter((e) => !e.hidden && !e.matches('.lots')).map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.top), r.right <= innerWidth]));
    assert.deepEqual([...new Set(row.map((r) => r[0]))].length, 1, '顶栏挤成了两行');
    assert.ok(row.every((r) => r[1]));
    await p.tap('.door-chip');
    await p.waitForSelector('.door-sheet [data-a=home]');
    await p.setViewportSize({ width: WIDE, height: TALL });
    await settle(p);
  }

  /** 歇着的时候轮到讲故事：把她叫起来，接着就讲。整天一歇了事的人，也听得到只在关门的时候讲的那几段。 */
  async function knock({ p }) {
    await at(p, 12, 14.1, "s.tale.from = 1; s.tale.read = 9; s.lots = 0; s.wear.seen = 1; s.zhou.seen = 2; s.news = G.NEWS; s.dishes[G.Terms.now(s)] = 1; G.Side.due = () => (s.clock > 14.4 ? 'camel6' : ''); G.Side.abroad = () => []; G.Input.busy = () => s.clock < 15;");
    await says(p, '歇到 17 点开门');
    await p.waitForFunction(() => !G.Sim.resting, null, { timeout: 8000 });
    const up = await p.evaluate(() => G.state.clock);
    assert.ok(up > 15 && up < 16.8, `轮到了，可眼下还讲不成，就让她接着歇；讲得成了才叫：${up}`);
    await p.waitForSelector('.scene:not(.out)');
    await p.evaluate(() => { G.Side.due = () => ''; G.Scenes.skip(); });
    await settle(p);
  }

  /** 他回来那晚：晚市不自己开。牌子上两样都给，先开一会儿，或者去渡口等他；等着等着船就到了。 */
  async function wait({ p }) {
    await at(p, 24, 17.6, 's.tale.from = 1; G.Restaurant.arrivalRate = () => 0; G.Tale.visitor = G.Side.visitor = () => null;');      // 没有客人进来，收了牌就能走
    await p.waitForFunction(() => document.querySelector('.btn.open span').textContent === '今晚不开');
    assert.equal(await p.evaluate(() => G.state.open), false, '不自己开门');
    await sign(p);
    for (const [width, height] of [[WIDE, TALL], [1180, 710], [844, 390], [320, 640]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(120);
      assert.deepEqual(await fits(p), [], `${width}×${height}`);
    }
    await p.setViewportSize({ width: WIDE, height: TALL });
    assert.deepEqual(await p.locator('.door-sheet .btns .act').allTextContents(), ['看菜单', '先开一会儿', '去渡口等他']);
    await p.tap('.door-sheet [data-a=toggle]');
    assert.equal(await p.evaluate(() => G.state.open), true);
    await sign(p);
    await p.tap('.door-sheet [data-a=toggle]');                               // 收牌
    assert.equal(await p.evaluate(() => G.state.open), false);
    await sign(p);
    await p.tap('.door-sheet [data-a=rest]');
    await p.waitForSelector('.nap');
    await p.waitForFunction(() => !G.Sim.resting && G.Tale.night, null, { timeout: 9000 });
    await says(p, '他到渡口了');
  }

  return { '门口的牌子': board, '歇到开门': nap, '歇着的时候来了故事': knock, '他回来那晚的牌子': wait };
};
