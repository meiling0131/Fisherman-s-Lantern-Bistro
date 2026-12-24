'use strict';
// 新鲜事：话一下下点得动、选得了、跳得过；横幅点开能带路；摇杆推过去、动作键按得成；小游戏不玩了还能再来；委托两张挑一张。
module.exports = ({ assert, forward, settle, onScreen }) => {
  /** 第 n 天推开门；o：clock 几点、at 站哪一格、all 三十天的都见过了、dishes 台上的菜。 */
  const day = (p, n, o) => p.evaluate(([nth, q]) => {
    const s = G.state, E = G.DayLore.EVENTS;
    s.day = nth; s.tale.from = 1; s.tale.read = 9; s.tale.home = nth > 24 ? 24 : 0; s.flags.told = nth;
    for (const e of E) if (e.day < nth || q.all) s.days.seen[e.id] = 1;
    s.daily = G.newDaily(nth); Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1 });
    const e = E.find((x) => x.day === nth);
    s.clock = q.clock || (e && !q.all ? e.at : 6) + 0.02;
    if (q.dishes) Object.assign(s.dishes, q.dishes);
    G.Sim.init(s); G.Home.reset();
    const at = q.at || [G.map.spots.home.x, G.map.spots.home.y];
    G.Actor.place(G.player, at[0], at[1]); G.Render.reset(); G.UI.refresh();
  }, [n, o || {}]);
  const ev = (p) => p.evaluate(() => JSON.parse(JSON.stringify(G.state.daily.event)));
  const talking = (p, on = true) => p.waitForFunction((v) => G.Talk.on() === v, on, { timeout: 9000 });
  /** 听到人开口，跳过去，开始做。 */
  const begin = async (p) => { await talking(p); await p.waitForTimeout(200); await p.tap('.talk-skip'); await talking(p, false); assert.equal((await ev(p)).st, 'on'); };
  /** 这些东西有没有互相压住、出了屏幕、小得点不准。 */
  const crowd = (p, box, others, small) => p.evaluate(([a, list, taps]) => {
    const rect = (el) => el.getBoundingClientRect(), out = [], r = rect(document.querySelector(a));
    if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(a + ' 出了屏幕');
    for (const n of list) for (const el of document.querySelectorAll(n)) { const b = rect(el); if (b.width > 1 && Math.min(r.right, b.right) - Math.max(r.left, b.left) > 2 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 2) out.push(a + ' 压住 ' + n); }
    for (const n of taps) for (const el of document.querySelectorAll(n)) { const b = rect(el), pad = parseFloat(getComputedStyle(el, '::after').height) || 0; if (Math.max(b.height, pad) < 40) out.push(`${n} 只有 ${b.height.toFixed(0)} 高`); }
    return out;
  }, [box, others, small]);

  async function talk({ p }) {
    await day(p, 2);
    await talking(p);
    assert.equal(await p.evaluate(() => G.Sim.paused), true, '说话的时候世界停着');
    const whole = () => p.textContent('.talk:not(.out) p'), out = () => p.evaluate(() => [...document.querySelectorAll('.talk:not(.out) .ph span:not(.off)')].map((x) => x.textContent).join(''));
    const first = await whole();
    await p.waitForTimeout(180);
    assert.ok((await out()).length < first.length, '一个字一个字出');
    await p.tap('.talk-box');
    assert.equal(await out(), first, '点一下出全');
    await p.waitForTimeout(200);
    await p.tap('.talk-box');
    assert.notEqual(await whole(), first, '再点走下一句');
    assert.deepEqual(await crowd(p, '.talk-box', ['.time', '.stars', '.gear', '.dock button', '.actions button'], []), []);
    for (let i = 0; i < 60 && !(await p.locator('.talk-picks').count()); i++) { await p.waitForTimeout(170); await p.keyboard.press(i % 2 ? 'Enter' : 'Space'); }
    assert.equal(await p.locator('.talk-picks button').count(), 2, '键盘也走得到二选一');
    assert.deepEqual(await crowd(p, '.talk-box', ['.time', '.stars', '.gear', '.dock button', '.actions button'], ['.talk-picks button', '.talk-skip']), []);
    await p.waitForTimeout(400);
    await p.tap('.talk-picks [data-i="1"]');
    assert.deepEqual(await p.evaluate(() => Object.values(G.state.days.pick)), [1], '选了哪一句记下来');
    await p.waitForTimeout(200);
    await p.tap('.talk-skip');
    await talking(p, false);
    assert.equal((await ev(p)).st, 'on');
    assert.equal(await p.evaluate(() => G.Sim.paused), false, '说完接着走');

    // 做成了：收尾的话末了把礼摆出来看一眼，点一下收下
    const coins = await p.evaluate(() => { const s = G.state, v = s.daily.event; v.step = 1; v.grade = 1; G.Days.init(s); return s.coins; });
    await talking(p);
    await p.waitForTimeout(200);
    await p.tap('.talk-skip');
    await p.waitForSelector('.talk.gift .got');
    assert.equal(await p.evaluate(() => G.state.coins), coins, '还没点');
    await p.waitForTimeout(250);
    await p.tap('.talk-box');
    await talking(p, false);
    assert.equal(await p.evaluate(() => G.state.coins), coins + 60);
    await p.waitForFunction(() => document.querySelector('.ev.day').hidden, null, { timeout: 3000 });

    // 没碰上面、睡下才结清的：没有人当面给，第二天早上说一声留了什么
    await day(p, 4);
    await p.evaluate(() => { G.Sim.sleep(); G.Panels.close(); G.Sim.nextDay(); });
    await p.waitForFunction(() => /风把布吹跑了.*阿锦的棉袄/.test(document.querySelector('.toasts').textContent), null, { timeout: 12000 });      // 早上的话一句句说，轮到它要一会儿
  }

  async function strip({ p, touch }) {
    // 横幅、动作键照名字去找图标，规则那边不管画了没有
    assert.deepEqual(await p.evaluate(() => {
      const out = [], dig = (t) => { if (t && t.kind === 'gather' && !G.Icons.has('day_' + t.prop)) out.push(t.prop); for (const q of (t && t.list) || []) dig(q); };
      for (const e of G.DayLore.EVENTS.concat(G.DayLore.JOBS)) { dig(e.task); dig(e.alt && e.alt.task); if (!G.Icons.has(e.icon)) out.push(e.id); }
      return out;
    }), [], '有图标没画');
    await day(p, 2);
    await p.waitForFunction(() => /等你/.test(document.querySelector('.ev.day').textContent), null, { timeout: 4000 });
    await begin(p);
    await p.waitForFunction(() => /0\/8/.test(document.querySelector('.ev.day').textContent));
    await p.tap('.ev.day');
    await p.waitForSelector('.day-card');
    assert.match(await p.textContent('.day-card'), /豆包[^]*影子[^]*金币/);
    const from = await p.evaluate(() => { G.Actor.place(G.player, 40, 21); return { x: G.player.x, y: G.player.y }; });
    await p.tap('.day-card [data-a=go]');
    await p.waitForFunction((a) => !G.Panels.isOpen() && G.dist(G.player.x, G.player.y, a.x, a.y) > 20, from, { timeout: 5000 });
    await forward(p, '() => { const t = G.Days.spot(); return G.dist(G.player.x, G.player.y, t.x * 16 + 8, t.y * 16 + 8) < 60; }', 40);
    // 掉下来的，走过去就捡着
    await forward(p, "() => G.Days.props.some((q) => q.st === 'lie')", 30);
    await p.evaluate(() => { const q = G.Days.props.find((x) => x.st === 'lie'); G.Actor.stop(G.player); G.player.intent = null; G.player.x = q.x - 30; G.player.y = q.y; });
    await settle(p);
    const box = await p.evaluate(() => { const r = document.querySelector('.stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), n = (await ev(p)).n;
    await touch('touchStart', box.x, box.y);
    await touch('touchMove', box.x + 46, box.y);
    await p.waitForFunction((k) => G.state.daily.event.n > k, n, { timeout: 5000 });
    await touch('touchEnd');
  }

  /** 送热的：刚做好菜、还站在灶边，动作键就能装食盒；走到跟前自动递过去。 */
  async function carry({ p }) {
    await day(p, 17, { dishes: { salt_shrimp: 3 } });
    await begin(p);
    await p.evaluate(() => { const c = G.map.restaurant.stoveStand; G.Actor.place(G.player, c.x, c.y); });
    await p.waitForFunction(() => /装上/.test(document.querySelector('.act-key').textContent), null, { timeout: 4000 });
    await p.tap('.act-key');
    assert.deepEqual((await ev(p)).hold, { salt_shrimp: 3 });
    const coins = await p.evaluate(() => { const q = G.Days.props.find((x) => x.st === 'wait'); G.Actor.place(G.player, Math.floor(q.x / 16), Math.floor(q.y / 16)); return G.state.coins; });
    await p.waitForFunction((c) => G.state.daily.event.n === 1 && G.state.coins > c, coins, { timeout: 4000 });
  }

  /** 台上空着，点外头等着的人，他应一声；大按钮、横幅上都写着下一步；台上有了菜，点一下就装上、一位位送完。 */
  async function deliver({ p }) {
    await day(p, 17);
    await begin(p);
    const toast = (t) => p.waitForFunction((k) => [...document.querySelectorAll('.toast')].some((x) => x.textContent.includes(k)), t, { timeout: 5000 });
    const at = await p.evaluate(() => { const q = G.Days.props.find((x) => x.st === 'wait'), t = G.Map.nearestWalkable(G.map, Math.floor(q.x / 16), Math.floor(q.y / 16) + 3, 4); G.Actor.place(G.player, t.x, t.y); return { x: q.x, y: q.y - 8 }; });
    await settle(p);
    const xy = await onScreen(p, at.x, at.y);
    await p.touchscreen.tap(xy.x, xy.y);
    await toast('先去灶上做');
    assert.equal(await p.evaluate(() => G.player.intent && G.player.intent.obj && G.player.intent.obj.act), 'stove', '人往灶上去了');
    const big = (t) => p.waitForFunction((k) => document.querySelector('.service').textContent === k, t, { timeout: 4000 });
    await big('还有 3 位等着吃 · 先去灶上做');
    await p.evaluate(() => { G.state.dishes.salt_shrimp = 3; });
    await big('还有 3 位等着吃 · 装上送过去');
    await p.tap('.ev.day');
    assert.equal(await p.textContent('.day-card [data-a=go]'), '装上送过去', '按钮上写着点了会怎样');
    await p.waitForTimeout(300);
    await p.tap('.day-card [data-a=go]');
    await forward(p, () => G.state.daily.event.n === 1, 60);
    await toast('趁热送过去');
    await p.evaluate(() => { const f = G.Days.folk.a; G.Sim.tap(f.x, f.y - 10); });
    await toast('出餐台上有菜就行');
    await big('还有 2 位等着吃 · 趁热送过去');
    await p.tap('.service');
    await forward(p, () => G.state.daily.event.step === 1, 60);
  }

  async function game({ p }) {
    await day(p, 12, { at: [27, 22] });
    await begin(p);
    await p.waitForSelector('.dp-sheet', { timeout: 5000 });
    await p.waitForTimeout(300);
    await p.tap('.dp-sheet .x');
    assert.deepEqual([(await ev(p)).st, await p.evaluate(() => G.Panels.isOpen())], ['on', false], '不玩了，事情还在');
    await p.evaluate(() => { const f = G.Days.folk.a; G.player.x = f.x - 18; G.player.y = f.y; });
    await p.waitForFunction(() => /再来一局/.test(document.querySelector('.act-key').textContent), null, { timeout: 4000 });
    await p.tap('.act-key');
    await p.waitForSelector('.dp [data-a=go]');
    await p.waitForTimeout(300);
    await p.tap('.dp [data-a=go]');
    await p.evaluate(() => { const j = G.DayPlayUI.current(); for (let i = 0; i < 9000 && !j.g.done; i++) { G.DayPlay.auto(j.g, 1 / 60); G.DayPlay.tick(j.g, 1 / 60); } });
    await p.waitForFunction(() => { const j = G.DayPlayUI.current(); return j.phase === 'done' && j.doneT > 0.46; });
    await p.tap('.dp .wok-foot .go');
    await talking(p);
    await p.waitForTimeout(200);
    await p.tap('.talk-skip');
    await p.waitForSelector('.talk.gift');
    await p.waitForTimeout(250);
    await p.tap('.talk-box');
    await talking(p, false);
    assert.equal((await ev(p)).st, 'done');
  }

  async function jobs({ p }) {
    await day(p, 40, { all: true });
    await p.waitForFunction(() => /街坊有事相托/.test(document.querySelector('.ev.day').textContent), null, { timeout: 4000 });
    await p.tap('.ev.day');
    await p.waitForSelector('.day-jobs');
    assert.equal(await p.locator('.day-job').count(), 2);
    const two = (await ev(p)).offer;
    assert.deepEqual(await crowd(p, '.day-card', [], ['.day-job button']), []);
    await p.tap('.day-job:nth-child(2) button');
    const v = await ev(p);
    assert.equal(v.id, two[1]);
    assert.equal(await p.evaluate(() => G.Panels.isOpen()), false);
  }
  /** 手上正做着的时候，鱼宴告示先等等；停下来好一会儿了再弹。 */
  async function notice({ p }) {
    await day(p, 11);
    await talking(p);
    await p.evaluate(() => { G.state.flags.told = 10; });
    await begin(p);
    const wait = (sec) => p.evaluate((n) => { for (let i = 0; i < n * 20; i++) G.UI.update(0.05); return [G.Feast.news(G.state), G.Panels.current() || '']; }, sec);
    assert.deepEqual(await wait(4), ['prep', ''], '刚接下来，正要去赶虫子');
    await p.evaluate(() => G.bus.emit('day:got', { id: 'x', n: 1 }));
    assert.deepEqual(await wait(15), ['prep', ''], '又赶走一只，还没停手');
    assert.equal((await wait(10))[1], 'feast', '停手好一会儿了');
  }
  return { '新鲜事：告示先等等': notice, '新鲜事：听人说话': talk, '新鲜事：横幅带路': strip, '新鲜事：送热的': carry, '新鲜事：一路送到': deliver, '新鲜事：小游戏再来一局': game, '新鲜事：挑一张委托': jobs };
};
