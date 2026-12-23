'use strict';
// 触屏：布置小屋——大按钮带进去，点一件、点个地方就买下放好；按住放好的拖着挪，点一下收起来、退掉；从家具册里拖出来、拖回去。
// 还有屋里的动静：坐摇椅、书架翻旧事、来串门的人头顶说话。
module.exports = ({ assert, forward, says, onScreen }) => {
  const calm = (p, more) => p.evaluate((o) => {
    const s = G.state;
    G.Home.leave();
    s.day = 5; s.daily = G.newDaily(5); s.coins = 2000; s.draws = 99; s.flags.wished = true; s.flags.hopes = 1; s.tale.read = 1; s.wear.seen = 1;
    G.Year.clear(s);
    Object.assign(s.buildings, o || {});
    G.Sim.init(s);
    s.lots = 0; G.Booking.offer = () => []; G.Tale.mail = () => null;
    G.Home.enter();
  }, more);
  const home = (p) => p.evaluate(() => ({ put: G.state.home.put, own: G.state.home.own, coins: G.state.coins, cosy: G.Decor.cosy(G.state) }));
  /** (x, y) 这一格的正中在屏幕上哪里；w、h 是占几格。 */
  const cell = (p, x, y, w, h) => onScreen(p, (x + (w || 1) / 2) * 16, (y + (h || 1) / 2) * 16);
  const mid = (p, sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const slide = async (p, touch, a, b, hold) => {
    await touch('touchStart', a.x, a.y);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await p.waitForTimeout(16); }
    if (hold) await hold();
    await touch('touchEnd');
    await p.waitForTimeout(400);
  };

  async function decorate({ p, touch }) {
    await calm(p);
    await says(p, '布置小屋');
    await p.waitForSelector('.deco');
    assert.deepEqual(await p.evaluate(() => [G.Sim.paused, G.HomeUI.on(), G.state.flags.decor]), [true, true, true]);
    // 整间屋都看得见，没被家具册和上头那条压住；能按的都够大
    const seen = await p.evaluate(() => {
      const b = G.Room.box(G.Home.map.w, G.Home.map.h), v = G.Render.view().scale, c = G.Render.cam, at = (q) => document.querySelector(q).getBoundingClientRect();
      const small = [...document.querySelectorAll('.deco button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.width < 39.5 || r.height < 39.5); }).map((e) => e.textContent);
      const book = at('.deco-book'), tall = book.height > book.width;      // 手机横着拿，家具册竖在右边
      const room = { left: (b.x - c.x) * v, top: (b.y - c.y) * v, right: (b.x + b.w - c.x) * v, bottom: (b.y + b.h - c.y) * v };
      const over = ['.deco-top', '.deco-card.cosy', '.deco-card.sets', '.deco-book'].filter((q) => { const r = at(q); return r.width && Math.min(r.right, room.right) - Math.max(r.left, room.left) > 1 && Math.min(r.bottom, room.bottom) - Math.max(r.top, room.top) > 1; });
      return { left: room.left, top: room.top, right: (tall ? book.left : innerWidth) - room.right, foot: (tall ? innerHeight : book.top) - room.bottom, small, over };
    });
    for (const k of ['left', 'top', 'right', 'foot']) assert.ok(seen[k] >= 0, `屋子的 ${k} 边露不全：${JSON.stringify(seen)}`);
    assert.deepEqual([seen.small, seen.over], [[], []], '按钮要够大，屋子不能给压住');

    // 点一件，点个地方：买下，放好
    await p.tap('.deco-tabs [data-id=home]');
    await p.tap('.deco-cell[data-id=stool]');
    assert.match(await p.textContent('.deco-bar'), /竹凳.*放这儿.*60/s);
    let at = await cell(p, 5, 6);
    await p.touchscreen.tap(at.x, at.y);
    let h = await home(p);
    assert.deepEqual([h.put, h.own, h.coins, h.cosy], [[{ id: 'stool', x: 5, y: 6 }], { stool: 1 }, 1940, 1]);
    assert.match(await p.textContent('.deco-cell[data-id=stool]'), /摆 1/);

    // 按住拖着走：放得下就挪过去；拖到床上，回原处，说一声
    await p.waitForTimeout(400);
    await slide(p, touch, await cell(p, 5, 6), await cell(p, 2, 6));
    assert.deepEqual((await home(p)).put, [{ id: 'stool', x: 2, y: 6 }]);
    await slide(p, touch, await cell(p, 2, 6), await cell(p, 1, 2), async () => assert.equal(await p.locator('.deco-bar.bad').count(), 1, '拖到床上该标红'));
    assert.deepEqual((await home(p)).put, [{ id: 'stool', x: 2, y: 6 }]);
    assert.match(await p.textContent('.toasts'), /有东西/);

    // 点一下放好的：能收起来；手里就有一件，再摆不花钱
    at = await cell(p, 2, 6);
    await p.touchscreen.tap(at.x, at.y);
    await p.tap('.deco-bar [data-a=take]');
    h = await home(p);
    assert.deepEqual([h.put, h.own], [[], { stool: 1 }]);
    await p.tap('.deco-tabs [data-id=mine]');
    assert.match(await p.textContent('.deco-cell[data-id=stool]'), /有 1 件/);

    // 从家具册里往屋里拖；顺着册子划是在翻，不会拿起来
    const from = await mid(p, '.deco-cell[data-id=stool]'), tall = await p.evaluate(() => document.querySelector('.deco-book').offsetHeight > document.querySelector('.deco-book').offsetWidth);
    await slide(p, touch, from, tall ? { x: from.x + 4, y: from.y + 120 } : { x: from.x + 120, y: from.y - 4 });
    assert.deepEqual((await home(p)).put, []);
    await slide(p, touch, from, await cell(p, 5, 7));
    h = await home(p);
    assert.equal(h.put.length, 1, '从册子里拖进屋，松手就放下');
    assert.equal(h.coins, 1940);
    // 拖回册子上：收起来
    const [q] = h.put;
    await slide(p, touch, await cell(p, q.x, q.y), await mid(p, '.deco-list'));
    assert.deepEqual((await home(p)).put, []);
    // 今天买的能退
    await p.tap('.deco-cell[data-id=stool]');
    await p.tap('.deco-bar [data-a=refund]');
    h = await home(p);
    assert.deepEqual([h.own.stool || 0, h.coins], [0, 2000]);

    // 能转的转个向；买不起的灰着写还差多少，先比一比也行
    await p.tap('.deco-tabs [data-id=play]');
    await p.tap('.deco-cell[data-id=rocker]');
    await p.tap('.deco-bar [data-a=turn]');
    await p.tap('.deco-bar [data-a=put]');
    h = await home(p);
    assert.deepEqual([h.put[0].id, h.put[0].r, h.coins], ['rocker', 1, 1400]);
    assert.match(await p.textContent('.deco-cell[data-id=chess]'), /差 400/);
    await p.evaluate(() => document.querySelector('.deco-cell[data-id=chess]').click());
    assert.match(await p.textContent('.deco-bar'), /还差 400 金币/);
    assert.equal(await p.locator('.deco-bar [data-a=put]:disabled').count(), 1);

    // 墙纸先试样，换上才掏钱
    await p.tap('.deco-tabs [data-id=paper]');
    await p.tap('.deco-cell[data-id=w_peach]');
    assert.deepEqual(await p.evaluate(() => [G.Render.trying.paper, G.state.home.wall]), ['w_peach', '']);
    await p.tap('.deco-bar [data-a=paint]');
    assert.deepEqual(await p.evaluate(() => [G.Render.trying, G.state.home.wall, G.state.coins]), [null, 'w_peach', 500]);

    // 去扩建：收了布置，建造面板里小屋排在最上头；关掉面板，屋里照常
    if (await p.isVisible('.deco-sum')) await p.tap('.deco-sum');
    await p.tap('.deco-card [data-a=grow]');
    assert.deepEqual(await p.evaluate(() => [G.HomeUI.on(), G.Panels.current(), document.querySelector('.row.build .name').textContent.slice(0, 2)]), [false, 'build', '小屋']);
    await p.waitForTimeout(400);
    await p.tap('.sheet .x');
    await p.waitForFunction(() => !document.querySelector('.deco-in').hidden && !G.Panels.isOpen() && !G.Sim.paused);
    await p.tap('.deco-in');

    // 做好了：钟接着走，存了档
    await p.tap('.deco-done');
    assert.deepEqual(await p.evaluate(() => [G.Sim.paused, G.HomeUI.on(), document.querySelector('.deco') === null]), [false, false, true]);
    assert.ok(await p.evaluate(() => G.Home.map.objects.some((o) => o.id === 'rocker')));
  }
  decorate.indoors = true;

  async function living({ p }) {
    await calm(p, { cottage: 2 });
    await p.evaluate(() => {
      const s = G.state;
      s.flags.decor = true;
      for (const [id, x, y] of [['rocker', 9, 4], ['bookcase', 9, 2], ['guqin', 8, 6]]) { G.Decor.give(s, id); if (!G.Decor.put(s, id, x, y)) throw new Error('摆不下 ' + id); }
      G.Home.refresh();
    });
    // 坐上摇椅，动作键变成「起来」；一推摇杆也起来
    await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.id === 'rocker'); G.Sim.visit(o); });
    await forward(p, () => !!G.Home.seat, 15);
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '起来');
    await p.tap('.act-key');
    assert.equal(await p.evaluate(() => G.Home.seat), null);
    // 书架：看过的能再放一遍，放完回到屋里
    await p.evaluate(() => G.Sim.visit(G.Home.map.objects.find((q) => q.id === 'bookcase')));
    await forward(p, () => G.Panels.current() === 'stories', 15);
    await p.waitForTimeout(400);
    await p.tap('.row [data-a=again]');
    assert.equal(await p.evaluate(() => G.Scenes.on()), true);
    await p.tap('.scene:not(.out) [data-a=skip]');
    await p.waitForFunction(() => !G.Scenes.on() && !G.Sim.paused);
    assert.equal(await p.evaluate(() => G.Home.inside), true);
    // 来串门的：话挂在头顶上，不出屏幕
    await p.evaluate(() => {
      const s = G.state;
      s.day = 7; s.daily = G.newDaily(7); s.daily.decor.call = 'father'; s.daily.decor.gave = 'shrimp';
      G.Home.wake();
      G.Home.up();
      G.Sim.visit(G.Home.map.objects.find((q) => q.act === 'guest'));
    });
    await forward(p, () => !!document.querySelector('.home-say'), 15);
    const say = await p.evaluate(() => { const r = document.querySelector('.home-say').getBoundingClientRect(); return { ok: r.left >= 0 && r.right <= innerWidth && r.top >= 0, text: document.querySelector('.home-say').textContent }; });
    assert.ok(say.ok, '话出了屏幕');
    assert.match(say.text, /老周/);
    // 手下的居民来串门：画得出来，还穿着干活那身
    const drew = await p.evaluate(() => {
      const s = G.state, S = G.Sprites, char = S.char, looks = [];
      s.residents.push({ id: 77, name: '春生', look: 52341, house: 'house1', job: 'chef', shift: null });
      s.daily.decor.call = 'r77'; s.daily.decor.gave = 'wood';
      G.Home.wake(); G.Home.up();
      S.char = (look) => { looks.push(look); return char(look); };
      let err = '';
      try { G.Render.draw(1 / 30); } catch (e) { err = e.message; }
      S.char = char;
      return { err, chef: looks.some((q) => q.hat === 'chef') };
    });
    assert.deepEqual(drew, { err: '', chef: true });
  }
  living.indoors = true;

  return { '布置小屋': decorate, '屋里的动静': living };
};
