'use strict';
// 触屏：布置小屋——大按钮带进去，点一件、点个地方就买下放好；按住放好的拖着挪，点一下收起来、退掉；从家具册里拖出来、拖回去。
// 原来就有的摆设一样能挪能收；屋子大了，两指捏开凑近看、按着空地拖着看。还有屋里的动静：坐摇椅、书架翻旧事、来串门的人头顶说话。
module.exports = ({ assert, forward, says, onScreen, settle }) => {
  const calm = (p, more) => p.evaluate((o) => {
    const s = G.state;
    G.Home.leave();
    s.day = 5; s.daily = G.newDaily(5); s.coins = 2000; s.draws = 99; s.flags.wished = true; s.flags.hopes = 1; s.tale.read = 1; s.wear.seen = 1; s.zhou.seen = 2;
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

  /** 整间屋都看得见，没被家具册和上头那条压住；能按的都够大。 */
  async function whole(p) {
    await settle(p);
    const seen = await p.evaluate(() => {
      const b = G.Room.box(G.Home.map), v = G.Render.scale, c = G.Render.cam, at = (q) => document.querySelector(q).getBoundingClientRect();
      const small = [...document.querySelectorAll('.deco button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.width < 39.5 || r.height < 39.5); }).map((e) => e.textContent);
      const book = at('.deco-book'), tall = book.height > book.width;      // 手机横着拿，家具册竖在右边
      const room = { left: (b.x - c.x) * v, top: (b.y - c.y) * v, right: (b.x + b.w - c.x) * v, bottom: (b.y + b.h - c.y) * v };
      const over = ['.deco-top', '.deco-card.cosy', '.deco-card.sets', '.deco-book'].filter((q) => { const r = at(q); return r.width && Math.min(r.right, room.right) - Math.max(r.left, room.left) > 1 && Math.min(r.bottom, room.bottom) - Math.max(r.top, room.top) > 1; });
      return { left: room.left, top: room.top, right: (tall ? book.left : innerWidth) - room.right, foot: (tall ? innerHeight : book.top) - room.bottom, small, over };
    });
    for (const k of ['left', 'top', 'right', 'foot']) assert.ok(seen[k] >= 0, `屋子的 ${k} 边露不全：${JSON.stringify(seen)}`);
    assert.deepEqual([seen.small, seen.over], [[], []], '按钮要够大，屋子不能给压住');
  }

  async function decorate({ p, touch }) {
    await calm(p);
    await says(p, '布置小屋');
    await p.waitForSelector('.deco');
    assert.deepEqual(await p.evaluate(() => [G.Sim.paused, G.HomeUI.on(), G.state.flags.decor]), [true, true, true]);
    await whole(p);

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
    await slide(p, touch, await cell(p, 5, 6), await cell(p, 3, 6));
    assert.deepEqual((await home(p)).put, [{ id: 'stool', x: 3, y: 6 }]);
    await slide(p, touch, await cell(p, 3, 6), await cell(p, 1, 2), async () => assert.equal(await p.locator('.deco-bar.bad').count(), 1, '拖到床上该标红'));
    assert.deepEqual((await home(p)).put, [{ id: 'stool', x: 3, y: 6 }]);
    assert.match(await p.textContent('.toasts'), /有东西/);

    // 点一下放好的：能收起来；手里就有一件，再摆不花钱
    at = await cell(p, 3, 6);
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

  async function rearrange({ p, touch, fingers }) {
    await calm(p, { cottage: 5, restaurant: 6 });
    const fix = () => p.evaluate(() => G.state.home.fix), look = () => p.evaluate(() => Object.assign({ cx: G.Render.cam.x, cy: G.Render.cam.y }, G.Render.pad));
    /** 墙上第 x 格的正中在屏幕上哪里；up 是上排。 */
    const wall = (x, up) => onScreen(p, (x + 0.5) * 16, up ? -35 : -3);
    await p.evaluate(() => { G.state.flags.decor = true; });
    await p.waitForFunction(() => !document.querySelector('.deco-in').hidden);
    await p.tap('.deco-in');
    await whole(p);

    // 床：按住拖到屋子当中，松手就在那儿了
    await slide(p, touch, await cell(p, 1, 2, 2, 2), await cell(p, 12, 6, 2, 2));
    assert.deepEqual(await fix(), { bed: [12, 6] });
    assert.deepEqual(await p.evaluate(() => { const b = G.Home.map.objects.find((o) => o.act === 'bed'); return [b.x, b.y]; }), [12, 6]);

    // 大鱼匾：点一下收起来，再从「手里的」拿出来，挂到上排
    let at = await wall(1.5);
    await p.touchscreen.tap(at.x, at.y);
    assert.match(await p.textContent('.deco-bar'), /大鱼匾.*收起来/s);
    await p.tap('.deco-bar [data-a=take]');
    assert.equal((await fix()).trophy, 0);
    await p.tap('.deco-tabs [data-id=mine]');
    await p.tap('.deco-cell[data-id=trophy]');
    assert.match(await p.textContent('.deco-bar'), /大鱼匾.*放这儿/s);
    at = await wall(9.5, true);
    await p.touchscreen.tap(at.x, at.y);
    assert.deepEqual((await fix()).trophy, [9, 0]);

    // 小桌只能挪：点着没有「收起来」，拖回册子上会说为什么，还在原处
    at = await cell(p, 6, 5, 2, 1);
    await p.touchscreen.tap(at.x, at.y);
    assert.match(await p.textContent('.deco-bar'), /小桌/);
    assert.equal(await p.locator('.deco-bar [data-a=take]').count(), 0);
    await p.waitForTimeout(400);
    await slide(p, touch, at, await mid(p, '.deco-list'));
    assert.match(await p.textContent('.toasts'), /没处搁/);
    assert.equal((await fix()).table, undefined);

    // 两指捏开：凑近了，什么都没挪；按着空地能拖着看
    const before = await fix(), c = await cell(p, 9, 8), v0 = await look();
    const two = (d) => [[0, c.x - d, c.y], [1, c.x + d, c.y]];
    await fingers('touchStart', two(24).slice(0, 1));
    await fingers('touchStart', two(24));
    for (let d = 32; d <= 72; d += 8) { await fingers('touchMove', two(d)); await p.waitForTimeout(16); }
    await fingers('touchEnd', []);
    const v1 = await look();
    assert.ok(v0.k === 1 && v1.k > 1.8, `该凑近了：${v0.k} → ${v1.k}`);
    await p.waitForTimeout(400);
    const spot = await cell(p, 9, 8);
    assert.ok(Math.hypot(spot.x - c.x, spot.y - c.y) < 40, '手指底下还是那一块');
    await slide(p, touch, spot, { x: spot.x - 60, y: spot.y + 40 });
    const v2 = await look();
    assert.ok(v2.cx > v1.cx + 8 && v2.cy < v1.cy - 5, '拖着看到了别处');
    assert.deepEqual(await fix(), before);
    // 拿着东西停在边上，镜头自己往那边走
    const plant = await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.act === 'plant'), v = G.Render.pad; v.x = (o.x + 2) * 16; v.y = o.y * 16; return [o.x, o.y]; });
    await p.waitForTimeout(100);
    const edge = await p.evaluate(() => { const r = document.querySelector('.deco-book').getBoundingClientRect(), s = document.querySelector('.deco-card.sets').getBoundingClientRect(); return r.height > r.width ? r.left : s.width ? s.left : innerWidth; });
    const from = await cell(p, plant[0], plant[1]), v3 = await look();
    await slide(p, touch, from, { x: edge - 24, y: from.y }, () => p.waitForTimeout(700));
    assert.ok((await look()).cx > v3.cx + 20, '镜头该跟过去');
    assert.ok((await fix()).plant[0] > plant[0] + 3, '挪到了右边');

    // 做好了再进来，又是整间屋；第二天在床边醒来，灯和匾都在新地方
    await p.tap('.deco-done');
    await p.waitForFunction(() => !document.querySelector('.deco-in').hidden);
    await p.tap('.deco-in');
    assert.equal((await look()).k, 1);
    await p.tap('.deco-done');
    const woke = await p.evaluate(() => { const s = G.deserialize(G.serialize(G.state)); G.Home.wake(); const me = G.Actor.tileOf(G.player); return { me, fix: s.home.fix }; });
    assert.ok(Math.abs(woke.me.x - 12.5) <= 1.5 && Math.abs(woke.me.y - 6.5) <= 1.5, JSON.stringify(woke.me));
    assert.deepEqual([woke.fix.bed, woke.fix.trophy], [[12, 6], [9, 0]]);
  }
  rearrange.indoors = true;

  /** 屋子比画面大：走到墙边看得到墙头，两根手指拖着能看别处，动作键上写着回到身边。 */
  async function roomy({ p, fingers }) {
    await calm(p, { cottage: 5 });
    const frame = () => p.evaluate(() => { const c = G.Render.cam, v = G.Render, b = G.Room.box(G.Home.map); return { up: (b.y - c.y) * v.scale, right: (b.x + b.w - c.x) * v.scale - innerWidth, x: c.x }; });
    await p.evaluate(() => { G.Actor.place(G.player, 9, 2); });
    await p.waitForTimeout(300);
    assert.ok((await frame()).up >= 0, '站在后墙跟前，看得到墙头');
    await p.evaluate(() => { G.Actor.place(G.player, 3, 9); });
    await p.waitForTimeout(300);
    const a = await frame();
    if (a.right < 90) return;                                     // 屏幕够宽，一眼看得到右墙
    const y = await p.evaluate(() => innerHeight * 0.5), x = await p.evaluate(() => innerWidth * 0.85);
    const two = (d) => [[0, x - d, y], [1, x - 60 - d, y]];        // 一根手指横着滑是转屋子，两根一起拖才是看别处
    await fingers('touchStart', two(0).slice(0, 1)); await fingers('touchStart', two(0));
    for (let d = 15; d <= 150; d += 15) { await fingers('touchMove', two(d)); await p.waitForTimeout(16); }
    await fingers('touchEnd', []);
    const b = await frame();
    assert.ok(b.x > a.x + 20, '拖着看到了右边');
    if (await p.evaluate(() => G.Render.away() > 5)) {
      await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '回到身边');
      await p.tap('.act-key');
    } else await p.evaluate(() => G.Render.back());
    await p.waitForFunction((x0) => Math.abs(G.Render.cam.x - x0) < 2, a.x);
  }
  roomy.indoors = true;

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

  return { '布置小屋': decorate, '挪原来的摆设': rearrange, '大屋子里拖着看': roomy, '屋里的动静': living };
};
