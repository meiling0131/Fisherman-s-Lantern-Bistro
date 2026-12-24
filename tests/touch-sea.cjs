'use strict';
// 出海：从船坞点出去、推摇杆、送菜、返航。由 tests/touch.cjs 带着跑：node tests/touch.cjs 出海
module.exports = ({ assert, skip, forward, settle, onScreen }) => {
  /** 停在船坞边上，傍晚六点，今天店歇着；听过 n 盏灯的故事，出餐台上有几样菜。 */
  async function dock(p, n, lv) {
    await p.evaluate(([n, lv]) => {
      const s = G.state;
      Object.assign(s, { coins: 60000, wood: 400, stone: 400, day: 12, clock: 18, open: false }); s.quest.index = 99; s.draws = 99; s.flags.told = 99; s.tale.from = 1; s.stats.served = 300;
      Object.assign(s.buildings, { restaurant: 5, stove: 5, storage: 3, pier: 2, dock: lv }); s.daily = G.newDaily(12); s.daily.fired.lunchShut = s.daily.fired.dinnerShut = 1;      // 今天两市她都自己收了牌
      for (const q of G.Side.ARCS.find((a) => a.id === 'sea').steps) { s.side.seen[q.id] = 200; if (q.id === (n ? 'light' + n : 'sea2')) break; }
      s.side.open.sea = 30; s.sea.trips = 2;
      for (const id of ['spicy_crab', 'steamed_bass', 'grilled_fish']) s.dishes[id] = 4;
      G.Map.refresh(G.map, s);
      const o = G.map.objects.find((q) => q.act === 'build' && q.id === 'dock'), t = G.Map.standTile(G.map, o, G.player.x, G.player.y);
      G.Actor.place(G.player, t.x, t.y);
      assert(!G.Sea.why(s), G.Sea.why(s));
      function assert(ok, why) { if (!ok) throw new Error(why); }
    }, [n, lv]);
    await settle(p);
  }
  const at = (p) => p.evaluate(() => ({ x: G.player.x / 16, y: G.player.y / 16, v: Math.hypot(G.player.vx, G.player.vy) }));
  const middle = async (p, sel) => { const r = await p.locator(sel).boundingBox(); assert.ok(r, sel + ' 不在屏幕上'); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  /** 海上这些东西都在屏幕里，互相不压着，按钮够手指按。 */
  async function tidy(p, names) {
    const bad = await p.evaluate((names) => {
      const seen = names.map((n) => { const e = document.querySelector('#hud ' + n), r = e && e.getBoundingClientRect(); return r && r.width > 1 && getComputedStyle(e).visibility !== 'hidden' ? [n, r] : null; }).filter(Boolean), bad = [];
      seen.forEach(([n, a], i) => {
        if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight) bad.push(n + ' 出了屏幕');
        if (/homeward|act-key/.test(n) && Math.min(a.width, a.height) < 40) bad.push(n + ' 太小');
        for (const [m, b] of seen.slice(i + 1)) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) bad.push(n + ' 压住 ' + m);
      });
      return bad;
    }, names);
    assert.deepEqual(bad, []);
  }
  const HUD = ['.time', '.stars', '.gear', '.coin', '.wood', '.stone', '.res.fish', '.ev.sea', '.service', '.homeward', '.bottom .btn[data-a=build]', '.bottom .btn[data-a=people]', '.bottom .btn[data-a=bag]', '.act-key', '.stick', '.sea-say'];

  async function voyage({ p, touch }) {
    await dock(p, 1, 3);
    // 手指点船坞，面板打开；「照单装」一按，单子上能做的都够了
    const o = await p.evaluate(() => { const q = G.map.objects.find((m) => m.act === 'build' && m.id === 'dock'); return { x: (q.x + (q.w || 1) / 2) * 16, y: (q.y + (q.h || 1) / 2) * 16 }; }), q = await onScreen(p, o.x, o.y);
    await touch('touchStart', q.x, q.y); await touch('touchEnd');
    await forward(p, () => G.Panels.isOpen(), 20);
    assert.match(await p.textContent('.sea-foot .room'), /0\/20/);
    await p.tap('.sea-foot [data-a=fill]');
    assert.match(await p.textContent('.sea-foot .room'), /12\/20/, '三样菜各 4 份都上船');
    assert.equal(await p.locator('.sea-order .lack').count(), 0, '单子上的都够了');
    await p.tap('.sea-side [data-a=less]:not([disabled])');
    assert.match(await p.textContent('.sea-foot .room'), /11\/20/);
    await p.tap('.sea-foot [data-a=go]');
    assert.deepEqual(await p.evaluate(() => [G.Town.at, G.Sea.loaded(), G.Panels.isOpen(), G.Sim.paused]), ['sea', 11, false, false]);
    await p.evaluate(() => { G.Sea.trip.wait = 1e9; });      // 路上不碰见要买菜的小船

    // 方向盘整个离边远远的，推到头手指也还在屏幕里
    await p.waitForTimeout(300);
    await tidy(p, HUD);
    const a = await at(p), k = await middle(p, '.stick'), gap = await p.evaluate(() => { const r = document.querySelector('.stick').getBoundingClientRect(); return [r.left, innerHeight - r.bottom, r.top]; });
    assert.ok(gap.every((n) => n >= 43.5), `方向盘离边 ${gap}`);

    // 推摇杆：船往手指那边走；手指松了船不停，慢一点接着走，方向盘上写着「收帆」；点一下才停
    const south = async (end) => {
      const from = await at(p);
      await touch('touchStart', k.x, k.y);
      await touch('touchMove', k.x, k.y + 45);
      await p.waitForFunction((y) => G.player.y / 16 > y + 4, from.y);
      await touch(end);
      const b = await at(p);
      await p.waitForFunction((y) => G.player.y / 16 > y + 3, b.y);
      assert.ok((await at(p)).v > 30, '松手还在走');
    };
    await south('touchEnd');
    assert.ok(await p.evaluate(() => document.querySelector('.stick').classList.contains('sail')));
    await p.waitForFunction(() => /收帆/.test(document.querySelector('.toasts').textContent));
    await p.touchscreen.tap(k.x + 8, k.y - 6);
    await p.waitForFunction(() => Math.hypot(G.player.vx, G.player.vy) < 4);
    assert.equal(await p.evaluate(() => G.Sea.coasting() || document.querySelector('.stick').classList.contains('sail')), false);
    // 手指被系统抢走也一样；按住方向盘久一点再松开，也算要停
    await south('touchCancel');
    await touch('touchStart', k.x + 4, k.y); await p.waitForFunction(() => document.querySelector('.stick').classList.contains('on')); await touch('touchEnd');
    await p.waitForFunction(() => !G.Sea.coasting() && Math.hypot(G.player.vx, G.player.vy) < 4);
    assert.ok(Math.abs((await at(p)).x - a.x) < 3, '一直往南');

    // 加把劲
    await p.waitForFunction(() => /加把劲/.test(document.querySelector('.act-key').textContent));
    await p.tap('.act-key');
    assert.ok(await p.evaluate(() => G.Sea.trip.cool > 0));

    // 开到郑伯郑婆跟前，靠过去：收菜、付钱、说一句话
    await p.evaluate(() => { const l = G.SeaMap.light('zheng'); Object.assign(G.player, { x: (l.x + l.r * l.wide + 1.6) * 16, y: l.y * 16, vx: 0, vy: 0 }); G.Render.reset(); });
    await p.waitForFunction(() => /靠过去/.test(document.querySelector('.act-key').textContent));
    const coins = await p.evaluate(() => G.state.coins);
    await p.tap('.act-key');
    assert.ok(await p.evaluate((c) => G.state.coins > c, coins), '该收到钱');
    assert.deepEqual(await p.evaluate(() => [G.Sea.trip.fed, G.Sea.trip.sold]), [['zheng'], 4]);
    await p.waitForFunction(() => { const e = document.querySelector('.sea-say'); return !e.hidden && /郑伯/.test(e.textContent); });
    await tidy(p, HUD);

    // 返航：船上还有阿螺等着的菜，先问一句；回家弹「这一趟」，剩下的放回出餐台
    const left = await p.evaluate(() => G.Sea.loaded());
    await p.tap('.homeward');
    assert.match(await p.textContent('.sheet'), /还有 \d+ 份菜/);
    await p.tap('.sheet [data-a=yes]');
    await p.waitForFunction(() => /这一趟/.test((document.querySelector('.sheet header') || document.querySelector('.sheet')).textContent));
    const said = await p.textContent('.sheet');
    assert.match(said, /送到/); assert.match(said, new RegExp(`没送出去的 ${left} 份`));
    await p.tap('.sheet [data-a=ok]');
    assert.deepEqual(await p.evaluate(() => [G.Town.at, G.Sea.trip, G.Panels.isOpen(), G.Sim.paused, G.state.dishes.spicy_crab + G.state.dishes.steamed_bass + G.state.dishes.grilled_fish]), ['', null, false, false, left + 1]);
    assert.equal(await p.locator('.homeward').isVisible(), false);
    assert.equal(await p.evaluate(() => document.querySelector('#hud').classList.contains('sea')), false);
  }

  /** 捞瓶子、给单子上的下一盏送菜、听故事，讲完接着开。 */
  async function light({ p, touch }) {
    await dock(p, 1, 3);
    await p.evaluate(() => { G.state.daily.sea.fed.zheng = 1; G.Sea.go(G.state, { spicy_crab: 2 }); G.Sea.trip.wait = 1e9; });      // 近的那盏今天送过了，大按钮就指单子上的下一盏
    await p.waitForTimeout(300);
    // 推着摇杆撞上瓶子：条子弹出来，船停住；松开手指再收好，船不会自己跑
    await p.evaluate(() => { G.Sea.drop('bottle', G.player.x / 16, G.player.y / 16 + 4); });
    const k = await middle(p, '.stick');
    await touch('touchStart', k.x, k.y);
    await touch('touchMove', k.x, k.y + 45);
    await p.waitForSelector('.sheet [data-a=ok]');
    assert.match(await p.textContent('.sheet'), /第 1 张，一共 12 张/);
    await touch('touchEnd');
    await p.tap('.sheet [data-a=ok]');
    await p.waitForTimeout(1600);
    assert.ok((await at(p)).v < 4, '手指早松开了，船该停着');
    assert.equal(await p.evaluate(() => G.player.steer), null);

    // 大按钮指着阿螺，点一下自己开过去、靠过去；故事一放，跳过，雾退开一圈，人还在海上
    await p.waitForFunction(() => /那盏灯/.test(document.querySelector('.service').textContent));
    await p.tap('.service');
    await forward(p, () => G.Scenes.on(), 60);
    await p.waitForSelector('.scene:not(.out) [data-a=skip]');
    assert.equal(await p.evaluate(() => G.map.n), 1);
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && G.map.n === 2);
    assert.deepEqual(await p.evaluate(() => [G.Town.at, G.Sea.known(G.state).length, G.Sea.next(G.state)]), ['sea', 2, 'qian']);
    // 船舱空了：直接返航，不多问
    await p.tap('.homeward');
    await p.waitForSelector('.sheet [data-a=ok]');
    await p.tap('.sheet [data-a=ok]');
    assert.equal(await p.evaluate(() => G.Town.at), '');
  }

  /** 有了海图：在面板上点一盏灯，「直奔」，船自己开过去靠上；海上点横幅，摊开海图。 */
  async function chart({ p }) {
    await dock(p, 4, 4);
    await p.evaluate(() => { const s = G.state, w = s.day; for (let d = w; !G.Sea.orders(s).some((o) => o.id === 'zheng'); d++) s.day = d; G.Panels.open('sea'); });
    const small = await p.evaluate(() => [...document.querySelectorAll('.sea-chart .mark')].filter((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 40; }).length);
    assert.equal(small, 0, '海图上的灯要够手指按');
    await p.tap('.sea-chart .mark[data-id=zheng]');
    assert.match(await p.textContent('.sea-tip'), /郑伯/);
    await p.tap('.sea-foot [data-a=fill]');
    assert.match(await p.textContent('.sea-foot [data-a=go]'), /直奔郑伯/);
    await p.tap('.sea-foot [data-a=go]');
    await p.evaluate(() => { G.Sea.trip.wait = 1e9; });
    await forward(p, () => G.Sea.trip.fed.includes('zheng'), 60);
    await p.tap('.ev.sea');
    assert.match(await p.textContent('.sheet'), /海图/);
    assert.equal(await p.locator('.sea-chart .me').count(), 1, '图上该有自己的船');
    await p.tap('.sea-foot [data-a=stay]');
    assert.deepEqual(await p.evaluate(() => [G.Panels.isOpen(), G.Sim.paused, G.Town.at]), [false, false, 'sea']);
  }

  return { '出海送菜': voyage, '出海听故事': light, '出海看海图': chart };
};
