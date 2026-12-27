'use strict';
// 触屏：京城——大街上尝小吃、买胡椒；歇到掌灯猜灯谜；举着灯照号舍的墙；替老丁喊「叉」、糊一条金榜鱼；擂台亲手掌勺。
module.exports = (kit) => {
  const { assert, forward, says } = kit;
  const bag = (p) => p.evaluate(() => JSON.parse(JSON.stringify(G.state.towns.capital.bag)));
  /** 到京城：故事讲过了，景也看过了；only 是这一段要玩的，别的都当今天去过一趟。 */
  async function town(p, only, o = {}) {
    await p.evaluate(() => { for (let i = 1; i < 6; i++) G.state.side.seen['capital' + i] = 1; G.state.known.capitalburnt = 1; window.__say = []; G.bus.on('capital:say', (e) => window.__say.push(e.spot + e.who)); });
    await kit.visit(p, 'capital', { home: 3, open: { inn: 3, night: 3, exam: 4, bridge: 5, wall: 6 }, seen: { gate: 3, street: 3, sky: 3, inn: 3, cell: 4, bridge: 5, night: 3, lamps: 6 }, ...o });
    await p.evaluate((keep) => { for (const q of G.map.objects) if (G.TOWNS.capital.out.acts[q.act] && !keep.includes(q.act)) G.Outing.mark(G.state, 'went', q.act + (q.id || 0)); }, only);
  }
  /** 小窗不出屏、不用往下翻；按钮够大，字不出框，谁也不压谁。菜单自己会滚，另算。 */
  async function roomy(p, why) {
    await p.waitForTimeout(350);
    await p.waitForFunction(() => { const q = document.querySelector('.sheet'); return !!q && !q.getAnimations().length; });      // 等它弹到位：弹的时候比真的小一圈
    const bad = await p.evaluate(() => {
      const q = document.querySelector('.sheet'), s = q.getBoundingClientRect(), body = q.querySelector('.body'), out = [], seen = [];
      if (s.left < -1 || s.top < -1 || s.right > innerWidth + 1 || s.bottom > innerHeight + 1) out.push('小窗出了屏幕');
      if (body.scrollHeight > body.clientHeight + 1) out.push(`要往下翻 ${body.scrollHeight - body.clientHeight}`);
      for (const b of q.querySelectorAll('button')) {
        const r = b.getBoundingClientRect(), name = b.textContent || b.className;
        if (r.width < 44 || r.height < (b.className === 'x' ? 40 : 44)) out.push(`${name} 只有 ${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
        if (b.scrollWidth > b.clientWidth + 1) out.push(`${name} 的字出了框`);
        if (b.closest('.cap-menu')) continue;
        for (const [m, a] of seen) if (Math.min(a.right, r.right) - Math.max(a.left, r.left) > 1 && Math.min(a.bottom, r.bottom) - Math.max(a.top, r.top) > 1) out.push(`${name} 压住 ${m}`);
        seen.push([name, r]);
      }
      return out;
    });
    assert.deepEqual(bad, [], why);
  }
  /** 大按钮领着走到，小窗开了。 */
  const go = async (p, text, why) => { await says(p, text); await forward(p, () => G.Panels.isOpen(), 90); await roomy(p, why); };
  const quiet = (p, text) => p.waitForFunction((t) => !document.querySelector('.service').textContent.includes(t), text);
  const tip = (p) => p.textContent('.sheet .wok-tip');
  const at = (p, sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);

  /** 进了城门，他先开口；大按钮领去小吃摊，一样一样分着吃，一天三样；去过一趟不再催，自己走过去照样点得开。胡椒这街上就买得着。 */
  async function street({ p }) {
    await town(p, ['capitalsnack']);
    await kit.tidy(p, '到了京城');
    await go(p, '尝小吃 0/3', '小吃摊');
    assert.deepEqual(await p.evaluate(() => window.__say.slice(0, 2)), ['gate0', 'gate1'], '一进城门，他一句，她一句');
    const was = await p.evaluate(() => G.state.coins);
    for (let i = 0; i < 3; i++) { await p.tap('.sheet [data-a=ok]:not([disabled])'); await p.waitForTimeout(300); await roomy(p, `尝第 ${i + 1} 样`); }
    const paid = await p.evaluate(() => { const l = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((i) => G.Capital.has(G.state, 'snack', i)); return [l.length, G.sum(l.map(G.Capital.price))]; });
    assert.deepEqual([paid[0], was - await p.evaluate(() => G.state.coins)], [3, paid[1]]);
    assert.equal(await p.locator('.sheet [data-a=ok]:not([disabled])').count(), 0, '一天三样');
    await p.tap('.sheet [data-a=done]');
    await quiet(p, '尝小吃');
    await p.evaluate(() => { const o = G.map.objects.find((q) => q.act === 'capitalsnack' && !G.Outing.did(G.state, 'went', q.act + (q.id || 0))); G.Sim.visit(o); });
    await forward(p, () => G.Panels.isOpen(), 60);
    assert.match(await p.textContent('.sheet .wok-foot'), /吃不下了/);
    await p.tap('.sheet [data-a=done]');
    await p.evaluate(() => { G.Panels.seek('pepper'); });
    await forward(p, () => G.Panels.isOpen(), 60);
    assert.match(await p.textContent('.sheet .body'), /胡椒/);
    await p.tap('.sheet .x');
    await kit.tidy(p, '在大街上');
  }

  /** 天还亮着：大按钮领去喝碗茶，歇到掌灯，夜市摆出来；猜错了灰掉、婆婆多说半句，让他猜也行；三条都中，一只锦囊。 */
  async function night({ p }) {
    await town(p, ['capitalriddle'], { clock: 14 });
    await p.evaluate(() => { G.Together.out = null; });                          // 他想去看的那几处不算，这一段只看镇上的
    await says(p, '回村');                                                       // 店里没人照应，不劝她耗到天黑
    await p.evaluate(() => { G.Town.back(); G.Sim.staffed = () => true; });
    await town(p, ['capitalriddle'], { clock: 14 });
    await says(p, '喝碗茶，歇到掌灯');
    await forward(p, () => G.state.clock >= 18, 60);
    assert.ok(await p.evaluate(() => G.map.objects.some((o) => o.act === 'capitalriddle')) && await p.evaluate(() => G.state.clock < 18.5));
    await kit.tidy(p, '掌了灯');
    await go(p, '猜灯谜 0/3', '灯谜');
    const pick = async (right) => {
      const i = await p.evaluate((ok) => { const { riddles, called } = G.Capital.book, text = document.querySelector('.sheet .wok-tip b').textContent, a = riddles.find((r) => r.q === text).a[0], name = called[a] || G.Outing.name(a); return [...document.querySelectorAll('.sheet [data-a=pick]')].find((b) => !b.disabled && (b.textContent === name) === ok).dataset.i; }, right);
      await p.tap(`.sheet [data-a=pick][data-i="${i}"]`);
      return i;
    };
    const hung = await tip(p), i = await pick(false);
    assert.equal(await p.locator(`.sheet [data-a=pick][data-i="${i}"][disabled]`).count(), 1, '猜过的灰掉');
    assert.notEqual(await tip(p), hung, '婆婆多说半句');
    await roomy(p, '猜错一回');
    await pick(true);
    assert.equal(await p.locator('.sheet .pl-got').count(), 1);
    await roomy(p, '猜中一条');
    await p.tap('.sheet [data-a=ok]');
    await p.tap('.sheet [data-a=auto]');                             // 猜不着，让他猜
    await p.waitForSelector('.sheet [data-a=ok]');
    await p.tap('.sheet [data-a=ok]');
    await pick(true);
    await roomy(p, '三条都中');
    assert.deepEqual(await p.evaluate(() => [G.Capital.count(G.state, 'riddle'), G.Capital.left(G.state).length, G.Town.pack.pepper]), [3, 0, 1]);
    await p.tap('.sheet [data-a=done]');
    await quiet(p, '猜灯谜');
  }

  /** 手指按着灯在墙上慢慢照，照着一处停一停才看清；墙缝里的秃笔带走；看不见的让他指；看全了，自己也刻一样。 */
  async function wall({ p, touch }) {
    await town(p, ['capitalcell'], { bag: { wall: 4095 & ~(1 << 1) & ~(1 << 7) & ~(1 << 10) } });
    await go(p, '看墙上的字 9/12', '号舍的墙');
    const box = await p.locator('.sheet canvas').boundingBox(), k = box.width / 150, spot = (i) => p.evaluate((q) => G.Capital.book.wall[q].at, i);
    const over = ([x, y]) => [box.x + x * k, box.y + (y + 20) / (1 + 20 / 104) * k];      // 灯在手指上头一点，手不挡着字
    await touch('touchStart', ...over([75, 60]));
    for (const i of [1, 7]) { await touch('touchMove', ...over(await spot(i))); await p.waitForFunction((q) => G.Capital.has(G.state, 'wall', q), i); }
    await touch('touchEnd');
    assert.match(await tip(p), /秃笔/);
    assert.equal((await bag(p)).capitalbrush, 1);
    await roomy(p, '照着一处');
    await p.tap('.sheet [data-a=auto]');
    await p.waitForFunction(() => G.Capital.read(G.state));
    await p.waitForSelector('.sheet [data-a=ok]');
    await roomy(p, '看全了');
    await p.tap('.sheet [data-a=ok][data-i="1"]');
    await p.waitForSelector('.sheet [data-a=done]');
    assert.equal((await bag(p)).mark, 2);
    await p.tap('.sheet [data-a=done]');
    await quiet(p, '看墙上的字');
    await quiet(p, '也刻一样');
  }

  /** 替老丁喊：早喊半拍就叉着了，送一条胖头鱼，也能让阿舟喊；按住添火，糊得正好松手，多出一包带给守城门的老秦。 */
  async function river({ p, touch }) {
    await p.evaluate(() => { for (const k of ['cast', 'fry']) { const old = G.Capital[k]; G.Capital[k] = () => (window.__g = old()); } });      // 眼前这一局，好看着鱼到哪儿了
    await town(p, ['capitalfork', 'capitalstove'], { open: { inn: 3, night: 3, exam: 4, bridge: 5 }, left: ['wall'] });
    await p.evaluate(() => { G.Actor.place(G.player, 50, 26); });
    await go(p, '替老丁喊「叉」', '替老丁喊');
    for (let i = 0; i < 12 && !(await p.evaluate(() => window.__g.hits)); i++) {
      await p.waitForFunction(() => { const g = window.__g; return g.done || (g.fish && !g.shout && g.tried !== g.fish.k && g.fish.x >= G.Capital.cue(g) - 1); }, null, { polling: 'raf' });
      if (await p.evaluate(() => window.__g.done)) { await p.tap('.sheet [data-a=more]'); continue; }
      const n = await p.evaluate(() => window.__g.log.length), [x, y] = await at(p, '.sheet [data-a=turn]');
      await touch('touchStart', x, y); await touch('touchEnd');
      await p.waitForFunction((m) => window.__g.log.length > m, n);
    }
    assert.ok(await p.evaluate(() => window.__g.hits) > 0, '早喊半拍还是叉不着');
    // 手指还按着，这一局刚好完了，底下换了一排按钮：松手那一下不算，小窗不会自己关，也不会又开一局
    const over = () => p.evaluate(async () => { Object.assign(window.__g, { n: 5, stab: 0, wait: 0, fish: null, shout: 0 }); while (!document.querySelector('.sheet [data-a=more]')) await new Promise((ok) => requestAnimationFrame(ok)); });
    for (const a of ['auto', 'turn']) {
      const [x, y] = await at(p, `.sheet [data-a=${a}]`);
      await touch('touchStart', x, y); await over(); await touch('touchEnd');
      await p.waitForTimeout(300);
      assert.ok(await p.evaluate(() => G.Panels.isOpen() && window.__g.done), `按着「${a}」的时候刚好完了`);
      await p.tap('.sheet [data-a=more]');
      await p.waitForSelector('.sheet [data-a=turn]');
    }
    await p.evaluate(() => { window.__g.n = 4; });                   // 当前头几条都游过了，末一条让他喊
    await p.tap('.sheet [data-a=auto]');
    await p.waitForSelector('.sheet [data-a=more]');
    await roomy(p, '叉完了');
    assert.deepEqual([(await bag(p)).fork, await p.evaluate(() => G.Town.pack.capitalhead)], [2, 1], '叉着过两回，鱼头一天只送一条');
    await p.tap('.sheet [data-a=done]');
    await go(p, '糊一条「金榜鱼」', '糊鱼');
    const [x, y] = await at(p, '.sheet [data-a=hold]');
    await touch('touchStart', x, y);
    await p.waitForFunction(() => window.__g.v > G.Capital.CHAR.GOLD + 0.05, null, { polling: 'raf' });
    await touch('touchEnd');
    await p.waitForFunction(() => window.__g.done);
    assert.equal(await p.evaluate(() => window.__g.done), 'just');
    await roomy(p, '糊得正好');
    assert.deepEqual([(await bag(p)).char, (await bag(p)).capitalparcel], [1, 1]);
    await p.tap('.sheet [data-a=done]');
    await says(p, '找守城门的老秦');
    await forward(p, () => G.Talk.on(), 60);
    const heard = await kit.chat(p, 1);
    assert.ok(heard.includes('好吃的，考完再吃。') && /城墙上/.test(heard[heard.length - 1]), heard.join('／'));
    await kit.tidy(p, '在城门口');
  }

  /** 擂台：听他们一个个上来，嫌慢就跳过；挑一道，亲手掌勺，只做这一份；亮了分，看得见是怎么算的；头名挂匾，家里后墙上也有。 */
  async function fair({ p, touch }) {
    await town(p, ['capitalfair']);
    await p.evaluate(() => { const s = G.state; for (const r of ['capitalpot', 'capitalnoodle']) { s.known[r] = 1; for (const it of Object.keys(G.RECIPES[r].needs)) G.addItem(s, it, 3); } });
    await go(p, '上擂台 · 厨艺大会', '擂台');
    const one = await tip(p);
    await p.tap('.sheet [data-a=ok]');
    await p.waitForFunction((t) => document.querySelector('.sheet .wok-tip').textContent !== t, one);
    await p.tap('.sheet [data-a=start]');
    await p.waitForSelector('.sheet .cap-menu');
    await roomy(p, '挑菜');
    const dish = await p.evaluate(() => { const b = document.querySelector('.cap-menu [data-i="1"]'); return b.querySelector('b').textContent; });
    await p.tap('.cap-menu [data-i="1"]');
    assert.equal(await p.textContent('.cap-menu .on b'), dish);
    await p.tap('.sheet [data-a=start]');                            // 我来掌勺
    await p.waitForSelector('.wok [data-a=go]');
    assert.deepEqual([await p.textContent('.sheet .title'), await p.locator('.sheet .wok-count').count()], [dish, 0], '就做这一份');
    await roomy(p, '当场掌勺');
    await kit.wok({ p, touch });
    const grade = await p.evaluate(() => G.Arcade.current().g.grade), coins = await p.evaluate(() => G.state.coins);
    await roomy(p, '出锅了');
    await p.tap('.wok [data-a=done]');
    await p.waitForFunction(() => document.querySelector('.sheet .cap-who'));
    await roomy(p, '揭盖子');
    await p.tap('.sheet [data-a=start]');
    await p.waitForSelector('.sheet .cap-rank');
    await roomy(p, '亮了分');
    const rows = await p.$$eval('.cap-rank p', (l) => l.map((e) => ({ me: e.className === 'me', marks: e.querySelector('i').textContent.split('＋').map(Number), sum: +e.lastElementChild.textContent })));
    assert.equal(rows.length, 4);
    for (const r of rows) assert.equal(r.marks.reduce((a, b) => a + b), r.sum, '三样加起来就是总分');
    assert.deepEqual(rows.map((r) => r.sum), rows.map((r) => r.sum).sort((a, b) => b - a));
    const rank = rows.findIndex((r) => r.me), b = await bag(p);
    assert.equal(rows[rank].marks[1], [4, 7, 9][grade], '火候照她这一锅的成色');
    assert.deepEqual([b.top, b.turns, await p.evaluate(() => G.state.coins) - coins], [rank + 1, 1, [260, 160, 110, 70][rank]]);
    await p.tap('.sheet [data-a=done]');
    await quiet(p, '上擂台');
    await kit.key(p, '看榜');                                        // 隔六天一回；这几天走过去是看榜
    await p.tap('.act-key');
    await p.waitForSelector('.sheet .wok-tip');
    assert.match(await tip(p), /6天以后/);
    await roomy(p, '歇着');
    await p.tap('.sheet [data-a=done]');
    // 匾挂回小馆后墙
    await p.evaluate(() => { const { add } = G.Render, plaque = G.TownArt.of('capital').parts.plaque(); G.state.towns.capital.bag.plaque = 1; window.__hung = 0; G.Render.add = (y, img, ...q) => { if (img === plaque) window.__hung = 1; add(y, img, ...q); }; G.Town.back(); });
    await kit.skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Town.at && window.__hung);
  }

  return { '京城：大街和小吃': street, '京城：掌灯猜谜': night, '京城：号舍的墙': wall, '京城：叉鱼和糊鱼': river, '京城：擂台': fair };
};
