'use strict';
// 触屏：喂熟馋猫、起名、摸摸、猫一家；雨夜门口的一篮小猫，挑一只带回家；上楼找它们，回屋摸摸篮子里那只。
module.exports = ({ assert, forward, settle, onScreen }) => {
  const calm = (p) => p.evaluate(() => { G.Restaurant.arrivalRate = () => 0; G.Feast.news = () => false; G.Side.due = () => null; G.Days.today = () => null; G.state.draws = 99; G.state.news = G.NEWS; G.state.flags.wished = true; });
  const shut = async (p) => { await p.tap('.sheet .x'); assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false); };
  /** 点一下画面上这只猫。 */
  async function tapCat(p, touch, id) {
    await settle(p);
    const q = await p.evaluate((n) => { const c = G.Cats.list.find((v) => v.id === n); G.Actor.stop(c.actor); c.t = 99; c.want = ''; return G.Cats.where(n); }, id), at = await onScreen(p, q.x, q.y - 5);
    await touch('touchStart', at.x, at.y);
    await touch('touchEnd');
  }

  async function tame({ p, touch }) {
    await calm(p);
    await p.evaluate(() => {
      const s = G.state;
      G.Actor.place(G.player, 23, 15);
      s.dishes.grilled_fish = 5; s.inv.crucian = 4; s.cat.fed = 2; s.clock = 13.6;
    });
    await forward(p, () => G.Events.cat && G.Events.cat.state === 'wait');
    await p.evaluate(() => { G.Events.cat.t = 60; });
    await settle(p);
    const q = await p.evaluate(() => ({ x: G.Events.cat.actor.x, y: G.Events.cat.actor.y })), at = await onScreen(p, q.x, q.y - 6);
    await touch('touchStart', at.x, at.y);
    await touch('touchEnd');
    await p.waitForSelector('.cat-pic');
    assert.equal(await p.locator('.ct-top .ct-hearts i.on').count(), 2, '喂过两次，亮两颗心');
    await p.waitForTimeout(300);
    await p.tap('[data-a=feed]');

    // 起名：换一批、点一个，再自己打字；怪字符去掉
    await p.waitForSelector('.ct-names');
    const first = await p.locator('.ct-names [data-name]').allTextContents();
    assert.equal(new Set(first).size, 4);
    await p.tap('.ct-names .more');
    await p.locator('.ct-names [data-name]').nth(2).tap();
    const picked = await p.locator('.ct-names [data-name]').nth(2).textContent();
    assert.equal(await p.textContent('.ct-name [data-a=ok]'), `就叫「${picked}」`);
    await p.fill('.ct-type input', '<小> 鱼干!');
    assert.equal(await p.textContent('.ct-name [data-a=ok]'), '就叫「小鱼干」');
    assert.equal(await p.inputValue('.ct-type input'), '<小> 鱼干!', '打字的时候不重画');
    // 键盘弹起来，只剩上头 330 像素看得见：按钮还在
    await p.waitForSelector('.ct-name.typing');
    const low = await p.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 330 });
      visualViewport.dispatchEvent(new Event('resize'));
      return document.querySelector('.ct-name [data-a=ok]').getBoundingClientRect().bottom;
    });
    assert.ok(low < 330, `键盘弹起来挡住了按钮：${low}`);
    await p.tap('.ct-name [data-a=ok]');
    assert.deepEqual(await p.evaluate(() => [G.state.cat.home, G.state.cat.name, G.state.cat.love, G.Panels.isOpen(), G.Sim.paused]), [true, '小鱼干', 3, false, false]);

    // 点它：先摸摸头，再点就打开猫一家
    await p.evaluate(() => { for (let i = 0; i < 20; i++) G.Sim.update(0.05); });
    await tapCat(p, touch, 'cat');
    await p.waitForFunction(() => G.state.cat.love === 4);
    await tapCat(p, touch, 'cat');
    await p.waitForSelector('.ct-stage');
    await p.waitForTimeout(300);
    await p.tap('.ct-do [data-a=play]');
    await p.tap('.ct-do [data-a=fed]');
    assert.ok(await p.evaluate(() => G.state.cat.love >= 6 && G.Cats.left(G.state) === 0));
    assert.equal(await p.locator('.ct-sheet [data-a=round]').isDisabled(), true);
    // 改名：回到猫一家
    await p.tap('[data-a=rename]');
    await p.waitForSelector('.ct-names');
    await p.tap('.ct-names [data-name]');
    await p.tap('.ct-name [data-a=ok]');
    await p.waitForSelector('.ct-stage');
    assert.notEqual(await p.evaluate(() => G.state.cat.name), '小鱼干');
    await p.waitForTimeout(300);
    await shut(p);
  }

  async function family({ p, touch }) {
    await calm(p);
    await p.evaluate(() => {
      const s = G.state;
      s.day = 6; s.daily = G.newDaily(6); s.stats.served = 9; s.flags.hopes = 1;
      Object.assign(s.buildings, { restaurant: 4, stove: 3, inn: 2 });
      Object.assign(s.cat, { fed: 3, home: true, love: 6, name: '橘子' });
      G.Sim.init(s);
      s.clock = 19.05; s.open = false;
      G.Actor.place(G.player, 25, 24);
    });
    // 下雨的晚上，手上没事，自己弹出来
    await forward(p, () => G.Cats.door && G.Cats.door.there, 40);
    await p.waitForSelector('.ct-kit', { timeout: 6000 });
    await p.waitForTimeout(400);
    assert.equal(await p.locator('.ct-kitten [data-a=ok]').count(), 0, '还没挑，先不起名');
    await p.locator('.ct-kit').nth(1).tap();
    await p.locator('.ct-names [data-name]').nth(1).tap();
    const name = await p.locator('.ct-names [data-name]').nth(1).textContent();
    await p.tap('.ct-kitten [data-a=ok]');
    await p.waitForSelector('.ct-duo');
    assert.deepEqual(await p.evaluate(() => [G.state.cats.length, G.state.cats[0].name, G.Cats.door]), [1, name, null]);
    await p.tap('[data-a=in]');
    assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false);

    // 第二天上楼，点得到楼上的猫
    await p.evaluate(() => { G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close(); });
    await p.evaluate(() => { const s = G.state; G.Tale.mail = () => null; G.Home.leave(); s.clock = 12; G.Actor.place(G.player, 24, 13); G.Inn.up(G.player); });
    await forward(p, () => G.Cats.list.some((c) => c.actor.floor === 2 && c.there && !c.hop && c.t > 3), 60);
    const id = await p.evaluate(() => G.Cats.list.find((c) => c.actor.floor === 2 && c.there && !c.hop && c.t > 3).id);
    const was = await p.evaluate((n) => G.Cats.get(G.state, n).love, id);
    await tapCat(p, touch, id);
    await p.waitForFunction(([n, v]) => G.Cats.get(G.state, n).love === v + 1, [id, was]);

    // 晚上回屋：篮子里睡着一只，走过去摸摸
    await p.evaluate(() => { const s = G.state; G.Inn.leave(); s.clock = 20; s.daily.cats = {}; G.Home.enter(); G.Panels.close(); G.Home.visit(G.Home.map.objects.find((o) => o.act === 'basket')); });
    await forward(p, () => Object.values(G.state.daily.cats).some((q) => q && q.pet), 12);
  }
  /** 老存档里早就住下的那只：手上没事时补问一次名字，关掉就不再追着问。 */
  async function nameless({ p }) {
    await calm(p);
    await p.evaluate(() => {
      const s = G.state;
      s.stats.served = 9; s.flags.hopes = 1;
      s.cat = { fed: 3, home: true, love: 0, name: '', kits: [] };
      G.Sim.init(s);
      s.clock = 14; s.open = false;
      G.Actor.place(G.player, 24, 22);
    });
    await p.waitForSelector('.ct-name', { timeout: 6000 });
    await p.waitForTimeout(300);
    await shut(p);
    assert.deepEqual(await p.evaluate(() => [G.state.cat.name, G.state.cat.love, G.Cats.patience(G.state)]), ['馋猫', 3, 1.1]);
    await p.waitForTimeout(1600);
    assert.equal(await p.evaluate(() => G.Panels.isOpen()), false, '关掉了还追着问');
  }
  return { '猫一家': tame, '小猫上门': family, '老存档的猫': nameless };
};
