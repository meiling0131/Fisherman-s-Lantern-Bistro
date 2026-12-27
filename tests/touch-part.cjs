'use strict';
// 触屏：小屋里砌隔墙——册子「墙上」那页头一格，点一下、点个地方就砌好；墙上的画拖到它上头就挂住，转到背面还能再挂；挪墙挂的跟着，收墙挂的回手里；四面墙都满了，点一下提示就翻到隔墙。
module.exports = ({ assert, says, onScreen, settle }) => {
  const start = (p) => p.evaluate(() => {
    const s = G.state;
    G.Home.leave();
    s.day = 6; s.daily = G.newDaily(6); s.coins = 9000; s.draws = 99; s.flags.wished = true; s.flags.hopes = 1; s.flags.decor = true; s.tale.read = 1; s.wear.seen = 1; s.zhou.seen = 2;
    G.Year.clear(s);
    Object.assign(s.buildings, { restaurant: 3, cottage: 2 });
    G.Sim.init(s);
    s.lots = 0; G.Booking.offer = () => []; G.Tale.mail = () => null;
    G.Home.enter();
  });
  const home = (p) => p.evaluate(() => ({ put: G.state.home.put, coins: G.state.coins, v: G.Home.map.frame.v }));
  const cell = (p, x, y, w, h) => onScreen(p, (x + (w || 1) / 2) * 16, (y + (h || 1) / 2) * 16);
  const slide = async (p, touch, a, b) => {
    await touch('touchStart', a.x, a.y);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await p.waitForTimeout(16); }
    await touch('touchEnd');
    await p.waitForTimeout(400);
  };
  /** 隔墙的脸，从左头数第 x 格，在屏幕上哪里。 */
  const face = (p, x) => p.evaluate((k) => { const o = G.Home.map.objects.find((q) => q.part); return [(o.x + k) * 16, (o.y + 1) * 16 - 26]; }, x).then((at) => onScreen(p, ...at));

  async function wall({ p, touch }) {
    await start(p);
    await p.waitForFunction(() => !document.querySelector('.deco-in').hidden);
    await p.tap('.deco-in');
    await p.waitForSelector('.deco');
    await settle(p);

    // 「墙上」那页头两格就是隔墙：点一下，点个地方，砌好了
    await p.tap('.deco-tabs [data-id=wall]');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.deco-cell')].slice(0, 2).map((e) => e.dataset.id)), ['part3', 'part5']);
    await p.tap('.deco-cell[data-id=part5]');
    assert.match(await p.textContent('.deco-bar'), /长隔墙.*放这儿.*2400/s);
    let at = await cell(p, 8, 6, 5, 1);
    await p.touchscreen.tap(at.x, at.y);
    let h = await home(p);
    assert.deepEqual([h.put, h.coins], [[{ id: 'part5', no: 1, x: 8, y: 6 }], 6800]);

    // 挑一张画，点着隔墙的脸：挂上去
    await p.tap('.deco-cell[data-id=scroll]');
    at = await face(p, 1.5);
    await p.touchscreen.tap(at.x, at.y);
    h = await home(p);
    assert.deepEqual(h.put[1], { id: 'scroll', x: 1, y: 1, room: 'd1' });

    // 后墙上的拖过来，也挂得住
    assert.ok(await p.evaluate(() => { G.Decor.give(G.state, 'fan'); const ok = G.Decor.put(G.state, 'fan', 10, 0, 0); G.Home.refresh(); return ok; }));
    await p.waitForTimeout(400);
    const fan = await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.id === 'fan'); return [(o.x + 1) * 16, (o.box[0] + o.box[1]) / 2]; });
    await slide(p, touch, await onScreen(p, ...fan), await face(p, 4));
    h = await home(p);
    assert.deepEqual(h.put[2], { id: 'fan', x: 3, y: 1, room: 'd1' });

    // 转到背面：正面那两张看不见了，这面还空着，再挂一张
    for (let i = 0; i < 2; i++) { await p.tap('.deco [data-a=view][data-d="1"]'); await p.waitForTimeout(500); }
    assert.equal((await home(p)).v, 2);
    assert.equal(await p.evaluate(() => G.Home.map.objects.some((o) => o.id === 'scroll' || o.id === 'fan')), false);
    await settle(p);
    await p.tap('.deco-cell[data-id=hat]');
    at = await face(p, 0.5);
    await p.touchscreen.tap(at.x, at.y);
    h = await home(p);
    assert.deepEqual(h.put[3], { id: 'hat', x: 4, y: 1, r: 1, room: 'd1' });

    // 点中墙上的画，说的是画；按住光着的那截拖走，挪的是墙，挂的跟着
    await p.waitForTimeout(400);
    at = await face(p, 0.5);
    await p.touchscreen.tap(at.x, at.y);
    assert.match(await p.textContent('.deco-bar'), /斗笠.*收起来/s);
    await p.waitForTimeout(400);
    const from = await face(p, 3);
    const step = await p.evaluate(() => 16 * G.Render.scale);
    await slide(p, touch, from, { x: from.x, y: from.y - 2 * step });
    const far = await home(p);
    assert.deepEqual([far.put[0].x, far.put[0].y, JSON.stringify(far.put.slice(1))], [8, 8, JSON.stringify(h.put.slice(1))]);
    assert.ok(await p.evaluate(() => { const [w, c] = ['part5', 'hat'].map((id) => G.Home.map.objects.find((o) => o.id === id)); return c.base === w.y + 1; }), '挂着的没跟着走');

    // 有人走到墙后头，墙和挂着的一起变淡；走开又回来；站在跟前的不算
    assert.deepEqual(await p.evaluate(() => {
      const all = G.Home.map.objects, [w, c] = ['part5', 'hat'].map((id) => all.find((o) => o.id === id)), at = (dy) => [{ x: (w.x + 2) * 16, y: (w.y + 1) * 16 + dy }];
      const see = (people) => { let m; for (let i = 0; i < 12; i++) m = G.HomeView.veil(all, people, 0.1); return [m.has(w) && m.get(w) < 0.5, m.has(c) && m.get(c) < 0.5]; };
      return [see(at(-18)), see([]), see(at(8))];
    }), [[true, true], [false, false], [false, false]]);

    // 收墙：挂在两面的都回手里，说一声几件
    at = await face(p, 3);
    await p.touchscreen.tap(at.x, at.y);
    assert.match(await p.textContent('.deco-bar'), /长隔墙.*收起来/s);
    await p.tap('.deco-bar [data-a=take]');
    assert.match(await p.textContent('.toasts'), /隔墙收起来了，挂着的 3 件收回手里了/);
    assert.deepEqual((await home(p)).put, []);

    // 四面墙都挂满了：点一件挂的，说一声，册子翻到隔墙那格
    await p.evaluate(() => {
      const s = G.state;
      for (let r = 0; r < 4; r++) for (let at; (at = G.Decor.spot(s, 'hat', null, null, r));) { G.Decor.give(s, 'hat'); G.Decor.put(s, 'hat', at.x, at.y, r, at.room); }
      G.Decor.give(s, 'hat'); G.Home.refresh();
    });
    await p.waitForTimeout(400);
    await p.tap('.deco-tabs [data-id=mine]');
    await p.tap('.deco-cell[data-id=hat]');
    assert.match(await p.textContent('.toasts'), /四面墙都挂满了。砌一道隔墙吧，两面都能挂/);
    assert.equal(await p.evaluate(() => document.querySelector('.deco-cell.here').dataset.id), 'part3');
    // 有一道隔墙的，直接挂到它上头
    await p.evaluate(() => { const s = G.state; G.Decor.give(s, 'part3'); const at = G.Decor.spot(s, 'part3'); G.Decor.put(s, 'part3', at.x, at.y); G.Home.refresh(); });
    await p.tap('.deco-tabs [data-id=mine]');
    await p.tap('.deco-cell[data-id=hat]');
    await p.tap('.deco-bar [data-a=put]');
    assert.match((await home(p)).put.at(-1).room, /^d1$/);
  }
  wall.indoors = true;
  return { '砌隔墙': wall };
};
