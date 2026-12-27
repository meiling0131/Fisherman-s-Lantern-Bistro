'use strict';
// 触屏：整间屋转着看（走动的时候、布置的时候、手里拖着东西的时候），四面墙都能挂；家具四面转着摆（按「转个向」、按影子边上的圆钮、一只手拖着另一只手按）；小屋接上厢房、小院以后点哪间看哪间，床拖去厢房，走进院子打水、从院门出去；走到哪间镜头看哪间，人不压在按钮底下；院子里的家具买来摆上，摸蛋、坐石凳、点灯串；早上点一点来串门的、阿舟和猫。
module.exports = ({ assert, forward, says, onScreen, settle, layout }) => {
  /** 第 25 天，小屋盖到几级就几级，手头宽裕，屋里没有别的事。 */
  const calm = (p, cot, own) => p.evaluate(([cot, own]) => {
    const s = G.state;
    G.Home.leave();
    s.day = 25; s.daily = G.newDaily(25); s.coins = 90000; s.draws = 99; s.tale.read = 99; s.wear.seen = 1; s.zhou.seen = 2;
    Object.assign(s.flags, { wished: true, hopes: 1, decor: true, in_wing: true, in_yard: true });
    G.Year.clear(s);
    Object.assign(s.buildings, { restaurant: 6, cottage: cot });
    G.Sim.init(s);
    s.lots = 0; G.Booking.offer = () => []; G.Tale.mail = () => null; G.Decor.caller = () => null;
    for (const id of own || []) s.home.own[id] = 1;
    G.Home.enter();
  }, [cot, own]);
  const furnish = async (p) => { await p.waitForFunction(() => !document.querySelector('.deco-in').hidden); await p.tap('.deco-in'); await p.waitForSelector('.deco'); await settle(p); };
  const put = (p) => p.evaluate(() => G.state.home.put);
  const fix = (p) => p.evaluate(() => G.state.home.fix);
  const cell = (p, x, y, w, h) => onScreen(p, (x + (w || 1) / 2) * 16, (y + (h || 1) / 2) * 16);
  const mid = (p, sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const room = async (p, id) => { await p.tap(`.deco-rooms [data-id="${id}"]`); await settle(p); };
  /** 一根手指从 a 拖到 b；hold 是松手以前做的事。 */
  const slide = async (p, touch, a, b, hold) => {
    await touch('touchStart', a.x, a.y);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8); await p.waitForTimeout(16); }
    if (hold) await hold();
    await touch('touchEnd');
    await p.waitForTimeout(400);
  };

  async function spin({ p, touch, fingers }) {
    await calm(p, 3, ['bookcase', 'loom', 'stool']);
    await furnish(p);
    // 头一次放下以前就能转：圆钮按一下转一面，转一圈回到正面
    await p.tap('.deco-tabs [data-id=mine]');
    await p.tap('.deco-cell[data-id=stool]');
    assert.equal(await p.isVisible('.deco-dial'), false, '竹凳四面一样，用不着转');
    await p.tap('.deco-cell[data-id=bookcase]');
    await p.waitForFunction(() => !document.querySelector('.deco-dial').hidden);
    const big = await p.evaluate(() => { const r = document.querySelector('.deco-dial').getBoundingClientRect(); return Math.min(r.width, r.height); });
    assert.ok(big >= 44, `圆钮只有 ${big} 像素`);
    for (let i = 0; i < 3; i++) await p.tap('.deco-dial');
    await p.tap('.deco-bar [data-a=put]');
    assert.deepEqual((await put(p)).map((q) => [q.id, q.r]), [['bookcase', 3]]);
    // 摆好了的，点一下，按「转个向」：又转一面，正着的不记
    await p.tap('.deco-bar [data-a=turn]');
    assert.deepEqual((await put(p)).map((q) => q.r || 0), [0]);

    // 床也能转；转着拖着都行：一根手指拖着，另一根按圆钮
    let at = await cell(p, 1, 2, 2, 2);
    await p.touchscreen.tap(at.x, at.y);
    assert.match(await p.textContent('.deco-bar'), /床.*转个向/s);
    await p.tap('.deco-bar [data-a=turn]');
    assert.equal((await fix(p)).bed[2], 1);
    await p.waitForTimeout(400);
    const [x, y] = (await fix(p)).bed, a = await cell(p, x, y, 2, 2), b = await cell(p, 10, 8, 2, 2);
    await fingers('touchStart', [[0, a.x, a.y]]);
    for (let i = 1; i <= 8; i++) { await fingers('touchMove', [[0, a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8]]); await p.waitForTimeout(16); }
    await p.waitForTimeout(80);
    const dial = await mid(p, '.deco-dial');
    await fingers('touchStart', [[0, b.x, b.y], [1, dial.x, dial.y]]);
    await fingers('touchEnd', [[1, dial.x, dial.y]]);                  // 写着谁，就是谁抬起来
    await p.waitForTimeout(60);
    await fingers('touchEnd', []);
    await p.waitForTimeout(400);
    const bed = (await fix(p)).bed;
    assert.equal(bed[2], 2, '拖着的时候按圆钮，转了一面');
    assert.ok(Math.abs(bed[0] - 10) <= 1 && Math.abs(bed[1] - 8) <= 1, `还跟着手指走：${bed}`);
    // 键盘 R 也转
    at = await cell(p, bed[0], bed[1], 2, 2);
    await p.touchscreen.tap(at.x, at.y);
    await p.keyboard.press('r');
    assert.equal((await fix(p)).bed[2], 3);

    // 没地方转的时候说一声，原样不动
    await p.evaluate(() => {
      const s = G.state;
      G.HomeUI.on() && document.querySelector('.deco-done').click();
      s.buildings.cottage = 1; s.home.put = []; s.home.fix = {}; s.home.own = { screen: 1, stool: 99 };
      const at = G.Decor.spot(s, 'screen', { x: 3, y: 4 });
      G.Decor.put(s, 'screen', at.x, at.y);
      for (let y = 2; y < 8; y++) for (let x = 1; x < 8; x++) G.Decor.put(s, 'stool', x, y);
      G.Home.refresh();
    });
    await furnish(p);
    const was = JSON.stringify((await put(p))[0]), q = JSON.parse(was), seen = await cell(p, q.x, q.y, 3, 1);
    await p.touchscreen.tap(seen.x, seen.y);
    await p.tap('.deco-bar [data-a=turn]');
    assert.match(await p.textContent('.toasts'), /没地方放/);
    assert.equal(JSON.stringify((await put(p))[0]), was);
  }
  spin.indoors = true;

  /** 整间屋转着看：走动的时候、布置的时候，手里空着、拖着东西；四面墙都能挂。 */
  async function views({ p, touch, fingers }) {
    await calm(p, 3, ['scroll', 'bench', 'nianhua']);
    await p.waitForFunction(() => !document.querySelector('.view-turn').hidden);
    const now = () => p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.kind === 'bed'), m = G.Home.map, me = m.frame.unpt(G.player.x / 16, G.player.y / 16); return { v: G.state.home.view, name: document.querySelector(G.HomeUI.on() ? '.deco-view b' : '.view-turn b').textContent, bed: [o.at.x, o.at.y], size: [m.w, m.h], me: [Math.floor(me.x), Math.floor(me.y)] }; });
    const press = async (d) => { await p.tap(`${await p.evaluate(() => G.HomeUI.on()) ? '.deco-view' : '.view-turn'} [data-d="${d}"]`); await p.waitForTimeout(380); };
    await p.evaluate(() => { G.Actor.place(G.player, 8, 9); });
    // 走动的时候：按一下转一面，人还站在原来那块地上，床还在存档里那个地方；转一圈回到朝北
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    const was = await now();
    assert.deepEqual([was.v, was.name, was.me], [0, '北墙', [8, 9]]);
    for (const [d, v, name] of [[1, 1, '东墙'], [1, 2, '南墙'], [1, 3, '西墙'], [1, 0, '北墙'], [-1, 3, '西墙'], [1, 0, '北墙']]) {
      await press(d);
      const q = await now();
      assert.deepEqual([q.v, q.name, q.bed, q.size], [v, name, was.bed, v % 2 ? [was.size[1] - 1, was.size[0] + 1] : was.size], `转到第 ${v} 面`);
      assert.ok(Math.abs(q.me[0] - 8) <= 1 && Math.abs(q.me[1] - 9) <= 1, `人挪了地方：${q.me}`);
      assert.deepEqual((await p.evaluate(layout)).bad, []);
    }
    await p.keyboard.press('.');
    assert.equal((await now()).v, 1, '键盘也能转');
    await p.waitForTimeout(400);

    // 布置的时候：还是朝东；字画挂到东墙上，收着的时候记着是哪面墙
    await furnish(p);
    assert.equal((await now()).name, '东墙');
    const small = await p.evaluate(() => [...document.querySelectorAll('.deco-view button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth || r.top < 0; }).length);
    assert.equal(small, 0, '圆钮要够大，要在屏幕里');
    await p.tap('.deco-tabs [data-id=mine]');
    await p.tap('.deco-cell[data-id=scroll]');
    await settle(p);
    /** 后墙上第 x 格、上排，在屏幕上哪里。 */
    const wall = (x) => p.evaluate(([X]) => { const v = G.Render, r = document.getElementById('world').getBoundingClientRect(), q = G.Home.map.rooms[0]; return { x: r.left + ((X + 0.5) * 16 - v.cam.x) * v.scale, y: r.top + (q.y * 16 - 69 - v.cam.y) * v.scale }; }, [x]);
    let at = await wall(4);
    await p.touchscreen.tap(at.x, at.y);
    let [q] = await put(p);
    assert.deepEqual([q.id, q.r, q.y], ['scroll', 1, 0], JSON.stringify(q));
    await p.waitForFunction(() => { const o = G.Home.map.objects.find((e) => e.id === 'scroll'); return o && o.x === 4; });
    // 转到南墙：字画看不见了，长凳摆在眼前，存的是朝北的坐标
    await press(1);
    assert.equal(await p.evaluate(() => G.Home.map.objects.some((e) => e.id === 'scroll')), false);
    await p.tap('.deco-cell[data-id=bench]');
    at = await cell(p, 10, 6, 2, 1);
    await p.touchscreen.tap(at.x, at.y);
    [, q] = await put(p);
    const seen = await p.evaluate(() => { const o = G.Home.map.objects.find((e) => e.id === 'bench'); return [o.x, o.y, o.w, o.h]; });
    assert.deepEqual([q.id, seen, q.x, q.y], ['bench', [10, 6, 2, 1], 24 - 10 - 2, 17 - 6 - 1], '左右前后都反过来');
    // 一只手拖着长凳，另一只手转屋子：还在手指底下，松手就放下
    await p.waitForTimeout(400);
    const a = await cell(p, seen[0], seen[1], 2, 1), b = { x: a.x + 6, y: a.y + 50 };
    await fingers('touchStart', [[0, a.x, a.y]]);
    for (let i = 1; i <= 6; i++) { await fingers('touchMove', [[0, a.x + i, a.y + 50 * i / 6]]); await p.waitForTimeout(16); }
    const turn = await mid(p, '.deco-view [data-d="1"]');
    await fingers('touchStart', [[0, b.x, b.y], [1, turn.x, turn.y]]);
    await fingers('touchEnd', [[1, turn.x, turn.y]]);
    await settle(p);
    assert.equal((await now()).v, 3);
    await fingers('touchMove', [[0, b.x + 2, b.y]]);
    await fingers('touchEnd', []);
    await p.waitForTimeout(400);
    const drop = await p.evaluate(([x, y]) => { const o = G.Home.map.objects.find((e) => e.id === 'bench'), w = G.Render.toWorld(x, y); return [o.x + o.w / 2 - w.x / 16, o.y + o.h / 2 - w.y / 16]; }, [b.x + 2, b.y]);
    assert.ok(Math.abs(drop[0]) <= 1.6 && Math.abs(drop[1]) <= 1.6, `不在手指底下：${drop}`);
    // 手里拿着挂的，转过去就比在新的那道墙上
    await p.tap('.deco-cell[data-id=nianhua]');
    await press(1);
    await p.tap('.deco-bar [data-a=put]');
    assert.equal((await put(p)).at(-1).r || 0, 0, '转到北墙，就挂在北墙');
    // 册子里点一样只有一件、挂在别的墙上的：屋子转过去指给看
    await p.evaluate(() => { const s = G.state; G.Decor.give(s, 'kid_drawing'); const at = G.Decor.spot(s, 'kid_drawing', null, null, 2); G.Decor.put(s, 'kid_drawing', at.x, at.y, 2); G.Home.refresh(); });
    await p.tap('.deco-tabs [data-id=wall]');
    await p.tap('.deco-cell[data-id=kid_drawing]');
    assert.equal((await now()).name, '南墙');
    await p.tap('.deco-done');
    // 存下来、读回来，还是这一面
    assert.equal(await p.evaluate(() => G.deserialize(G.serialize(G.state)).home.view), 2);
    await p.waitForFunction(() => !document.querySelector('.view-turn').hidden);
    assert.equal((await now()).name, '南墙');
  }
  views.indoors = true;

  /** 布置的时候屋子放得够大：平板横着拿（照真机的两倍屏算），三级的整间屋一倍半，看得全；转屋的那对钮在两个角上，不挡墙中间。 */
  async function roomy({ p }) {
    await p.evaluate(() => { Object.defineProperty(window, 'devicePixelRatio', { value: 2, configurable: true }); G.Render.resize(); });
    await calm(p, 3, []);
    await furnish(p);
    const see = () => p.evaluate(() => {
      const b = G.Room.box(G.Home.map), v = G.Render, w = document.getElementById('world').getBoundingClientRect(), y = w.top + (b.y - v.cam.y) * v.scale, book = document.querySelector('.deco-book').getBoundingClientRect(), x = w.left + (b.x - v.cam.x) * v.scale;
      const keys = [...document.querySelectorAll('.deco-view button')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }), name = document.querySelector('.deco-view b').getBoundingClientRect();
      return { wide: innerWidth >= 900 && innerHeight > 520, scale: v.scale, top: y, bottom: book.top - y - b.h * v.scale, apart: keys[1][0] - keys[0][1], name: [name.width, (name.left + name.right) / 2 - x - b.w * v.scale / 2] };
    });
    const q = await see();
    if (!q.wide) return;
    assert.ok(q.scale >= 1.5, `三级的屋子只放了 ${q.scale} 倍`);
    assert.ok(q.top >= -10 && q.bottom >= 30, `屋子出了格：上头 ${q.top}，离册子 ${q.bottom}`);
    assert.ok(q.apart > 400, `那对钮挨着，占了一行：隔 ${q.apart}`);
    assert.ok(q.name[0] > 20 && Math.abs(q.name[1]) < 2, `墙名写在屋子正上头：${q.name}`);
  }

  async function wings({ p, touch, fingers }) {
    await calm(p, 5, ['screen', 'stool', 'scroll']);
    await p.evaluate(() => G.Actor.place(G.player, 30, 8));
    await furnish(p);
    const view = () => p.evaluate(() => {
      const m = G.Home.map, v = G.Render.scale, c = G.Render.cam, at = (q) => document.querySelector(q).getBoundingClientRect(), book = at('.deco-book'), tall = book.height > book.width;
      return { k: G.Render.pad.k, tile: 16 * v, on: document.querySelector('.deco-rooms .selected').textContent, left: tall ? at('.deco-top').right : 0, right: tall ? book.left : innerWidth, top: at('.deco-rooms').bottom, foot: tall ? innerHeight : book.top,
        rooms: m.rooms.map((q) => ({ l: (q.x * 16 - c.x) * v, r: ((q.x + q.w) * 16 - c.x) * v, t: (32 - c.y) * v, b: ((m.h - 1) * 16 - c.y) * v })),
        small: [...document.querySelectorAll('.deco-rooms button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.right > innerWidth || r.left < 0; }).length };
    });
    const inside = (v, i) => { const q = v.rooms[i]; return q.l >= v.left - 1 && q.r <= v.right + 1; };
    let v = await view();
    assert.deepEqual([v.on, v.small], ['东厢房', 0], '人在哪间，先看哪间');
    assert.ok(inside(v, 1), JSON.stringify(v));
    // 全屋：三间都看得见；小院：整个院子
    await room(p, '');
    v = await view();
    assert.equal(v.on, '全屋');
    for (const i of [0, 1, 2]) assert.ok(inside(v, i) && v.rooms[i].t >= v.top - 1 && v.rooms[i].b <= v.foot + 1, `第 ${i} 间露不全：${JSON.stringify(v)}`);
    const far = v.tile;
    await room(p, 'yard');
    v = await view();
    assert.ok(v.on === '小院' && inside(v, 2) && v.tile > far, JSON.stringify(v));

    // 屏风摆到草地上；字画没有墙挂，挪不进院子
    await p.tap('.deco-tabs [data-id=mine]');
    await p.tap('.deco-cell[data-id=screen]');
    let at = await cell(p, 39, 12, 3, 1);
    await p.touchscreen.tap(at.x, at.y);
    assert.deepEqual(await put(p), [{ id: 'screen', x: 39, y: 12 }]);
    // 手里拿着一件，点一下「东厢房」：跟过去了
    await p.tap('.deco-cell[data-id=stool]');
    await room(p, 'wing');
    await p.tap('.deco-bar [data-a=put]');
    const [, stool] = await put(p);
    assert.ok(stool.x >= 24 && stool.x < 36, JSON.stringify(stool));

    // 床：在正屋里按住，另一只手点「东厢房」，松手就在厢房里
    await room(p, 'main');
    await p.waitForTimeout(400);
    const a = await cell(p, 1, 2, 2, 2), b = { x: a.x + 60, y: a.y + 40 };
    await fingers('touchStart', [[0, a.x, a.y]]);
    for (let i = 1; i <= 6; i++) { await fingers('touchMove', [[0, a.x + 10 * i, a.y + 40 * i / 6]]); await p.waitForTimeout(16); }
    const wing = await mid(p, '.deco-rooms [data-id=wing]');
    await fingers('touchStart', [[0, b.x, b.y], [1, wing.x, wing.y]]);
    await fingers('touchEnd', [[1, wing.x, wing.y]]);
    await settle(p);
    const to = await cell(p, 27, 9, 2, 2);
    for (let i = 1; i <= 8; i++) { await fingers('touchMove', [[0, b.x + (to.x - b.x) * i / 8, b.y + (to.y - b.y) * i / 8]]); await p.waitForTimeout(16); }
    await fingers('touchEnd', []);
    await p.waitForTimeout(400);
    const { bed } = await fix(p);
    assert.ok(bed && bed[0] >= 24 && bed[0] <= 34, `床该在厢房里：${bed}`);

    // 凑到最近，一格够手指点；做好了，在厢房的床边醒来
    await p.evaluate(() => { const r = document.querySelector('.deco').getBoundingClientRect(); G.Render.near(99, r.width / 2, r.height / 2); });
    assert.ok((await view()).tile >= 44, '一格不到 44 像素');
    await p.tap('.deco-done');
    const woke = await p.evaluate(() => { G.Home.wake(); return G.Actor.tileOf(G.player); });
    assert.ok(Math.abs(woke.x - bed[0]) <= 2.5 && Math.abs(woke.y - bed[1]) <= 2.5, JSON.stringify([woke, bed]));
  }
  wings.indoors = true;

  async function yard({ p, touch }) {
    await calm(p, 5);
    await p.evaluate(() => { delete G.state.flags.in_wing; delete G.state.flags.in_yard; G.Year.look = () => 'autumn'; G.Actor.place(G.player, 20, 8); G.player.dir = 'right'; });
    // 大按钮领着去厢房、去小院；进去说一句
    await says(p, '看看新接的厢房');
    await forward(p, () => G.state.flags.in_wing, 20);
    await p.waitForFunction(() => document.querySelector('.toasts').textContent.includes('东厢房空着一整间'));
    await says(p, '去小院看看');
    await forward(p, () => G.state.flags.in_yard, 20);
    await forward(p, () => !G.player.moving, 20);
    // 镜头跟到院子里：四面是草，看得见天
    await settle(p);
    const cam = await p.evaluate(() => ({ x: G.Render.cam.x, w: G.Render.w, me: G.player.x }));
    assert.ok(cam.me > cam.x && cam.me < cam.x + cam.w, JSON.stringify(cam));
    // 推摇杆走到井边，动作键写着「打水」
    await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.kind === 'well'); G.Actor.place(G.player, o.x, o.y + 2); });
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '打水');
    await p.tap('.act-key');
    await p.waitForFunction(() => /桶|井/.test(document.querySelector('.toasts').textContent));
    // 树上的柿子：手指点着树冠也算
    await p.evaluate(() => { document.querySelectorAll('.toast').forEach((e) => e.remove()); G.Actor.place(G.player, 42, 7); });
    await settle(p);
    const tree = await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.kind === 'persimmon'); return [o.x, o.y]; }), at = await onScreen(p, (tree[0] + 0.5) * 16, tree[1] * 16 - 10);
    await p.touchscreen.tap(at.x, at.y);
    await forward(p, () => G.state.inv.persimmon === 2, 10);
    // 院门：走出去就到了村里
    await p.evaluate(() => G.Actor.place(G.player, 43, 12));
    await settle(p);
    const gate = await cell(p, 43, 15);
    await p.touchscreen.tap(gate.x, Math.min(gate.y, await p.evaluate(() => innerHeight) - 4));
    await forward(p, () => !G.Home.inside, 10);
  }
  yard.indoors = true;

  async function lens({ p }) {
    await calm(p, 5);
    await p.evaluate(() => { G.HomeFolk.clear(); G.HomeFolk.update = () => {}; });
    /** 站到这一格（带不带上哪一间），过两帧量一量：人离右边、下边那几个按钮多近（负的是压着了）、画面里有几成是她那间。 */
    const look = (x, y, i) => p.evaluate(async ([x, y, i]) => {
      const frame = () => new Promise((ok) => requestAnimationFrame(ok)), R = G.Render, m = G.Home.map;
      G.Actor.place(G.player, x, y); G.Home.up(); await frame(); await frame();
      const v = R.scale, box = document.getElementById('world').getBoundingClientRect(), px = box.left + (x * 16 + 8 - R.cam.x) * v, py = box.top + (y * 16 + 10 - R.cam.y) * v, q = m.rooms[i];
      const near = ['.deco-in', '.act-key', '.service'].map((e) => document.querySelector(`#hud ${e}`)).filter((e) => e && !e.hidden && e.offsetParent).map((e) => {
        const r = e.getBoundingClientRect(), dx = Math.max(r.left - px - 8 * v, px - 8 * v - r.right), dy = Math.max(r.top - py, py - 24 * v - r.bottom);
        return dx > 0 && dy > 0 ? Math.hypot(dx, dy) : Math.max(dx, dy);
      });
      const l = Math.max(R.cam.x, q.x * 16), r = Math.min(R.cam.x + R.w, (q.x + q.w) * 16);
      return { at: [x, y], keys: near.length, gap: Math.round(Math.min(...near)), full: +((r - l) / Math.min(R.w, q.w * 16)).toFixed(2), across: +(px / innerWidth).toFixed(2), cam: [R.cam.x, R.cam.y] };
    }, [x, y, i]);
    const { rooms, gates } = await p.evaluate(() => ({ rooms: G.Home.map.rooms, gates: G.Home.map.gates })), row = gates[0].y, seen = [];
    for (const [i, q] of rooms.entries()) {
      const e = q.x + q.w - 1, in2 = Math.min(2, i * 2);
      for (const [x, y, least] of [[q.x, row, i ? 0.6 : 0.8], [q.x + in2, row, 0.75], [q.x + (q.w >> 1), 8, 0.95], [e, i === 2 ? 6 : 2, 0.6], [e, 14, 0.6], [q.x + in2, 14, 0.75]]) {
        const o = await look(x, y, i);
        seen.push(o);
        assert.ok(o.keys >= 2, '按钮没量着');
        assert.ok(o.gap >= 0, `第 ${i} 间，人压在按钮底下：${JSON.stringify(o)}`);
        assert.ok(o.full >= least, `第 ${i} 间，看着的多半是隔壁：${JSON.stringify(o)}`);
        assert.ok(o.across > 0.03 && o.across < 0.95, `第 ${i} 间，人快出画面了：${JSON.stringify(o)}`);
      }
    }
    // 真走过去：过门洞的时候镜头滑过去，只往前，不跳
    for (const g of gates) {
      const got = await p.evaluate(async (g) => {
        G.Actor.place(G.player, g.x - 4, g.y);
        const out = [], R = G.Render, frame = () => new Promise((ok) => requestAnimationFrame(ok));
        await frame(); await frame();
        G.Actor.goTo(G.player, G.Home.map, g.x + 4, g.y);
        for (let n = 0; n < 600 && (n < 5 || G.player.moving); n++) { await frame(); out.push([G.player.x, R.cam.x]); }
        return out;
      }, g);
      assert.ok(got.length && got.at(-1)[0] >= (g.x + 4) * 16, '没走过门洞');
      const jumps = got.slice(1).map(([x, c], n) => [c - got[n][1], x - got[n][0]]);
      assert.ok(jumps.every(([c, x]) => c >= 0 && c <= x * 7 + 2), `镜头跳了：${JSON.stringify(jumps.filter(([c, x]) => c < 0 || c > x * 7 + 2))}`);
    }
    // 一觉在厢房里醒来，头一帧就在厢房
    const woke = await p.evaluate(async () => {
      const s = G.state, frame = () => new Promise((ok) => requestAnimationFrame(ok));
      G.Home.leave(); s.home.fix = { bed: [29, 9] }; G.Home.wake(); G.Render.follow(0);
      const first = [G.Render.cam.x, G.Render.cam.y];
      for (let n = 0; n < 30; n++) await frame();
      return { first, later: [G.Render.cam.x, G.Render.cam.y] };
    });
    assert.deepEqual(woke.first, woke.later);
    // 还是一间的小屋：照从前那样，整间按走到了几成来挪
    await calm(p, 3);
    for (const [x, y] of [[1, 4], [11, 8], [22, 14]]) {
      const { cam } = await look(x, y, 0), was = await p.evaluate(() => {
        const R = G.Render, b = G.Room.box(G.Home.map), [x0, x1] = [b.x - 4, b.x + b.w + 4], at = x0 + R.w / 2 + (x1 - x0 - R.w) * (G.player.x / 16 - 1) / (G.Home.map.w - 2);
        return x1 - x0 < R.w ? Math.round((x0 + x1 - R.w) / 2) : Math.max(x0, Math.min(x1 - R.w, Math.round(at) - (R.w >> 1)));
      });
      assert.equal(cam[0], was);
    }
    if (process.env.SHOW) for (const o of seen) console.log(JSON.stringify(o));
  }
  lens.indoors = true;

  async function things({ p }) {
    const tabs = () => p.$$eval('.deco-tabs button', (list) => list.map((e) => e.dataset.id));
    await calm(p, 4);
    await furnish(p);
    assert.ok((await tabs()).includes('yard'), '接了厢房，先看得见院子那页');
    await p.tap('.deco-tabs [data-id=yard]');
    assert.match(await p.textContent('.deco-list'), /小院/, '没院子的时候说一声等什么');
    await p.tap('.deco-done');
    await calm(p, 5);
    await p.evaluate(() => { const s = G.state; s.inv.egg = 0; s.clock = 9; G.Year.look = () => 'summer'; G.Actor.place(G.player, 43, 9); });
    await furnish(p);
    await p.tap('.deco-tabs [data-id=yard]');
    const coins = await p.evaluate(() => G.state.coins);
    // 鸡窝、石桌、灯串：点一下册子里的，再点一下地，就买来摆上了
    for (const [id, x, y, w, h] of [['henhouse', 46, 12, 2, 1], ['stone_table', 39, 11, 3, 2], ['string_lights', 44, 8, 3, 1]]) {
      await p.evaluate((q) => document.querySelector(`.deco-cell[data-id=${q}]`).scrollIntoView({ block: 'center', inline: 'center' }), id);
      await p.tap(`.deco-cell[data-id=${id}]`);
      await settle(p);
      const at = await cell(p, x, y, w, h);
      await p.touchscreen.tap(at.x, at.y);
      const last = (await put(p)).at(-1);
      assert.equal(last && last.id, id, JSON.stringify([id, last, at, await p.textContent('.deco-bar')]));
      assert.ok(Math.abs(last.x - x) <= 1 && Math.abs(last.y - y) <= 1, JSON.stringify(last));
      const no = await p.$('.deco-bar [data-a=drop]');
      if (no) await no.tap();
    }
    assert.equal(await p.evaluate(() => G.state.coins), coins - 1800 - 1500 - 2600);
    await p.tap('.deco-done');
    /** 走到那件跟前，按动作键。 */
    const press = async (id, word) => {
      await p.evaluate((q) => { document.querySelectorAll('.toast').forEach((e) => e.remove()); const o = G.Home.map.objects.find((e) => e.id === q); G.Actor.place(G.player, o.x, o.y + o.h); G.player.dir = 'up'; }, id);
      await p.waitForFunction((q) => document.querySelector('.act-key span').textContent === q, word);
      await p.tap('.act-key');
    };
    const told = (re) => p.waitForFunction((q) => new RegExp(q).test(document.querySelector('.toasts').textContent), re);
    await press('henhouse', '摸摸蛋');
    await told('两个蛋');
    assert.equal(await p.evaluate(() => G.state.inv.egg), 2);
    await press('henhouse', '摸摸蛋');
    await told('今天的给过了|还来');
    assert.equal(await p.evaluate(() => G.state.inv.egg), 2, '一天就一回');
    await press('stone_table', '坐坐');
    await p.waitForFunction(() => G.Home.seat && G.Home.seat.id === 'stone_table');
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '起来');
    await p.tap('.act-key');
    await p.waitForFunction(() => !G.Home.seat);
    await press('string_lights', '点灯');
    await p.waitForFunction(() => { const o = G.Home.map.objects.find((q) => q.id === 'string_lights'); return !!o.put.off; });
  }
  things.indoors = true;

  async function folk({ p }) {
    await calm(p, 5);
    await p.evaluate(() => {
      const s = G.state;
      G.Home.leave();
      s.day = 26; s.daily = G.newDaily(26); s.daily.weather = '晴天'; s.clock = G.DAY_START; s.tale.home = 24;
      Object.assign(s.cat, { home: true, name: '大福', love: 5 });
      s.cats = [{ id: 'k1', name: '年糕', coat: 'white', temper: 'sleepy', fish: 'carp', love: 2, day: 1 }];
      G.Decor.give(s, 'stone_table'); G.Decor.put(s, 'stone_table', 44, 10);
      G.Decor.caller = () => ({ id: 'father', name: '渔夫老周', seed: 131, gift: ['shrimp', 4], near: '', lines: ['鞋上有泥，我就站这儿', '后河刚捞的虾，还在蹦'] });
      G.Cats.init(s);
      G.Home.wake();
    });
    const words = () => p.evaluate(() => { const e = document.querySelector('.home-say'), r = e && e.getBoundingClientRect(); return e && { who: e.querySelector('b').textContent, text: e.textContent, in: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; });
    /** 手指点到那个人（那只猫）身上。 */
    const poke = async (find) => { const at = await p.evaluate(`(() => { const a = (${find}).actor; return [a.x, a.y - 8]; })()`), q = await onScreen(p, at[0], at[1]); await p.touchscreen.tap(q.x, q.y); };
    await p.waitForFunction(() => !G.Home.waking);
    await poke('G.Home.guest');
    await p.waitForFunction(() => document.querySelector('.home-say'));
    assert.deepEqual([(await words()).who, (await words()).in], ['渔夫老周', true]);
    // 过一会儿，人到院子里坐下了；走过去，点那张桌子就是跟他说话
    await p.evaluate(() => { G.Actor.place(G.player, 43, 8); for (let i = 0; i < 1600; i++) G.HomeFolk.update(0.05); });
    await settle(p);
    const sat = await p.evaluate(() => G.HomeFolk.list.map((g) => [g.id, g.out, G.Actor.tileOf(g.actor).x >= 37]));
    assert.deepEqual(sat, [['call', true, true], ['zhou', true, true]]);
    await poke("G.HomeFolk.list.find((g) => g.id === 'zhou')");
    await p.waitForFunction(() => { const e = document.querySelector('.home-say b'); return e && e.textContent === '阿舟'; });
    assert.equal((await words()).in, true);
    // 猫：点一下，走过去摸摸。它自己在院子里溜达，先叫到她跟前来，免得它在屏幕外头
    await p.evaluate(() => { const [x, y] = [G.player.x / 16, G.player.y / 16].map(Math.floor); G.Actor.place(G.HomeFolk.cat.actor, x - 1, y + 1); });
    const had = await p.evaluate(() => { const c = G.HomeFolk.cat; return G.Cats.get(G.state, c.id).love; });
    await poke('G.HomeFolk.cat');
    await p.waitForFunction((n) => G.Cats.get(G.state, G.HomeFolk.cat.id).love > n, had);
    // 正布置着的时候，人和猫都躲开；做好了又回来
    await furnish(p);
    await p.tap('.deco-done');
    await p.waitForFunction(() => !G.HomeUI.on() && G.HomeFolk.list.length === 2 && G.HomeFolk.cat);
  }
  folk.indoors = true;

  return { '整间屋转着看': views, '布置的时候屋子够大': roomy, '家具四面转': spin, '厢房和小院': wings, '走进院子': yard, '走到哪间看哪间': lens, '院子里的家具': things, '院子里的人和猫': folk };
};
