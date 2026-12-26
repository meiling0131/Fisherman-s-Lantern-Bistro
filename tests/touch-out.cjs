'use strict';
// 触屏：外镇镇子外头的玩法——有人开口才去得了的一片、坡、挖和补墙、换东西、景和游记。
// 末了两段拿 tests/sample 那处样子验月牙镇没有的：坐船去、阿舟跟着、小船、话里选一句、画晚到。
const { resolve } = require('node:path');
module.exports = (kit) => {
  const { assert, WIDE, TALL, skip, forward, settle, onScreen, says, layout } = kit;
  /** 把样子那一处的几份文件装进页面；眼下这一局的存档里先给它留个位子，免得中间那几帧找不着。 */
  async function sample(p, ...files) {
    await p.evaluate(() => { G.state.towns.demo = G.state.towns.demo || structuredClone(G.state.towns.snow); });
    for (const f of files) await p.addScriptTag({ path: resolve(__dirname, `sample/js/${f}.js`) });
  }

  /** 第 12 天上午，路都通了，别的事都不来抢大按钮；人在村里。o：home 他哪天回来的、clock。 */
  const quiet = (p, o = {}) => p.evaluate((q) => {
    const s = G.state;
    if (G.Home.inside) G.Home.leave();
    Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 3, road: 3 });
    Object.assign(s, { day: 12, clock: q.clock || 10, coins: 3000, draws: 99, lots: 0 });
    Object.assign(s.tale, { from: 7, read: 9, home: q.home || 0 });
    s.flags.wished = s.flags.boat = true; s.flags.told = s.day; s.wear.seen = 1; s.zhou.seen = 2; s.quest.index = 99; s.gate.free = s.side.free = 1;
    s.daily = G.newDaily(s.day); s.daily.event.st = 'off'; s.daily.book.pick = 0; s.daily.weather = '晴天';
    Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, boat: 1 });
    G.Side.due = () => ''; G.Side.visitor = G.Tale.visitor = () => null; G.Booking.offer = () => []; G.Restaurant.arrivalRate = () => 0;
    G.map = G.Map.build(s); G.bus.emit('map:changed', {});
  }, o);
  /** 这一处的正事都办过了：口味问遍，手艺学了，市集买过；o：open { 片: 哪天开的 }，left 还没说的话，bag、seen 照存档写。 */
  const been = (p, id, o = {}) => p.evaluate(([town, q]) => {
    const s = G.state, t = G.TOWNS[town], m = s.towns[town];
    Object.assign(m, { been: 4, trade: true, heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }, open: q.open || {}, bag: q.bag || {}, seen: q.seen || {} });
    m.said = Object.fromEntries(t.out.talks.filter((x) => !(q.left || []).includes(x.id)).map((x) => [x.id, 1]));
    s.known[t.dish] = 1;
  }, [id, o]);
  /** 坐车到这一处，路上那几秒跳过。 */
  async function visit(p, id, o) {
    await quiet(p, o);
    await been(p, id, o);
    await p.evaluate((q) => { G.Town.go(q); }, id);
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Sim.paused);
  }
  const sand = (p, o) => visit(p, 'sand', o);
  /** 一句一句点过去，到放完为止；要选的时候选第 pick 句。返回听到的。 */
  async function chat(p, pick = 0) {
    const heard = [];
    await p.waitForFunction(() => G.Talk.on());
    for (let i = 0; i < 40; i++) {
      const now = await p.evaluate(() => { const q = document.querySelector('.talk:not(.out)'); return q && { text: q.querySelector('p').textContent, picks: q.querySelectorAll('.talk-picks button').length }; });
      if (!now) return heard;
      if (heard[heard.length - 1] !== now.text) heard.push(now.text);
      await p.waitForTimeout(now.picks ? 380 : 170);                 // 手太快的不算，见 ui/talk.js
      await p.locator(now.picks ? `.talk:not(.out) .talk-picks button >> nth=${pick}` : '.talk:not(.out) .talk-box p').tap({ timeout: 3000 }).catch(async (e) => { if (await p.evaluate(() => G.Talk.on())) throw e; });
    }
    throw new Error('话说不完：' + heard.join('／'));
  }
  /** 顶上、底下的零件谁也不压谁；刚冒出来的正往屏幕里滑，等它停稳。 */
  async function tidy(p, why) {
    let bad = ['没量'];
    for (let i = 0; i < 12 && bad.length; i++) { if (i) await p.waitForTimeout(150); bad = (await p.evaluate(layout)).bad; }
    assert.deepEqual(bad, [], why);
  }
  const town = (p, id = 'sand') => p.evaluate((q) => JSON.parse(JSON.stringify(G.state.towns[q])), id);
  const key = (p, text) => p.waitForFunction((t) => document.querySelector('.act-key').textContent.includes(t), text);
  /** 点一下世界里的这一点。 */
  const poke = async (p, x, y) => { await settle(p); const at = await onScreen(p, x, y); await p.touchscreen.tap(at.x, at.y); };

  Object.assign(kit, { visit, chat, tidy, key, poke });              // 各镇自己的触屏检查也用这几样，跑的时候再从 kit 里拿

  /** 大按钮领到老沙跟前，听他说完，鸣沙山就去得了了；口子上拦着的没了，梯子能走。 */
  async function area({ p }) {
    await sand(p, { left: ['dune'] });
    const barred = () => p.evaluate(() => [G.map.objects.some((o) => o.shut === 'dune'), !!G.Path.find(G.map, 3, 11, 51, 6)]);
    assert.deepEqual(await barred(), [true, false]);
    await tidy(p, '到了外镇');
    await says(p, '找赶驼的老沙');
    await forward(p, () => G.Talk.on(), 20);
    assert.equal(await p.textContent('.talk:not(.out) b'), '赶驼的老沙');
    const heard = await chat(p);
    assert.ok(heard.length >= 5 && /鸣沙山去得了了/.test(heard[heard.length - 1]), heard.join('／'));
    assert.deepEqual(await barred(), [false, true]);
    assert.equal((await town(p)).open.dune, 12);
    await p.waitForFunction(() => !G.Sim.paused);
    await says(p, '鸣沙坡 · 滑一趟');                                // 说完了，大按钮接着带她去
    assert.equal(await p.evaluate(() => !!G.player.intent), true);
  }

  /** 从坡顶滑到底：顶栏记着几片，左手推着往两边让，动作键是跳，到底按捡到的给。 */
  async function slope({ p, touch }) {
    await sand(p, { open: { dune: 3 } });
    await p.evaluate(() => { G.Actor.place(G.player, 51, 6); });
    await settle(p);
    await says(p, '鸣沙坡 · 滑一趟');
    await forward(p, () => !!G.Outing.run, 10);
    await p.waitForFunction(() => /亮片 \d+\/\d+/.test(document.querySelector('.ev.slide').textContent) && !document.querySelector('.ev.slide').hidden);
    await tidy(p, '滑着的时候');
    await key(p, '跳');
    // 往坡的右手边推，人就往右手边让；松手再往左推
    const lean = async (k) => {
      const was = await p.evaluate(() => G.Outing.run.u), [x, y] = await p.evaluate((q) => { const r = G.Outing.run, at = r.L.at(r.s); return [at.nx * q, at.ny * q]; }, k);
      await touch('touchStart', WIDE * 0.2, TALL * 0.6);
      await touch('touchMove', WIDE * 0.2 + x * 50, TALL * 0.6 + y * 50);
      await p.waitForFunction(([u, q]) => G.Outing.run && (G.Outing.run.u - u) * q > 6, [was, k]);
      await touch('touchEnd');
    };
    await lean(1);
    await lean(-1);
    await p.waitForFunction(() => G.Outing.run && !G.Outing.run.air);
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Outing.run && G.Outing.run.air && G.player.z > 2);
    const coins = await p.evaluate(() => { window.__end = null; G.bus.on('out:end', (e) => { window.__end = e; }); for (const q of G.Outing.run.items) if (q.kind === 'gem' && G.Outing.run.n < 30) { q.off = true; G.Outing.run.n++; } return G.state.coins; });      // 当她一路捡了三十片
    await forward(p, () => !G.Outing.run, 30);
    const end = await p.evaluate(() => window.__end);
    assert.ok(end.n >= 30 && end.all > 40 && end.grade === 2, JSON.stringify(end));
    assert.equal(await p.evaluate(() => G.state.coins), coins + 30);
    assert.equal(await p.evaluate(() => G.Town.pack.cumin), 2);
    assert.equal(await p.evaluate(() => G.Map.walkable(G.map, Math.floor(G.player.x / 16), Math.floor(G.player.y / 16))), true, '坡底站得住');
    await p.waitForFunction(() => document.querySelector('.ev.slide').hidden);
    await says(p, '挖宝 0/4');
    assert.equal((await town(p)).best.hum.n, end.n);
  }

  /** 大按钮领着挖出一块碎片，再领去石窟；拖错了掉回来，拖对了嵌上；先点碎片再点缺口也行；补齐一面看墙角的字。 */
  async function wall({ p, touch }) {
    await sand(p, { open: { dune: 3, cave: 4 } });
    await p.evaluate(() => { const s = G.state; s.towns.sand.miss.shard = 9; s.daily.out['sand:slope:hum'] = 3; });      // 坡滑过了，这一铲准有碎片
    await says(p, '挖宝 0/4');
    await forward(p, () => (G.state.towns.sand.bag.shard || 0) > 0, 30);
    await p.waitForFunction(() => /挖到头一样壁画碎片/.test(document.querySelector('.toasts').textContent));
    await says(p, '补墙上的画');
    await forward(p, () => G.Panels.isOpen(), 40);
    const box = await p.locator('.mural').boundingBox(), k = box.width / 176;
    assert.ok(box.x >= 0 && box.x + box.width <= WIDE + 1 && k > 1.2, `墙画得太小 ${k}`);
    const H = await p.evaluate(() => G.GrottoArt.H), at = (x, y) => [box.x + x * k, box.y + y * k], hole = (i) => p.evaluate((q) => G.GrottoArt.HOLES[q], i), put = (i) => p.evaluate((q) => G.Grotto.placed(G.state, q), i), tray = (i) => [22 + i * 44, H + 26];
    const drag = async (from, to) => { await touch('touchStart', ...at(...from)); await touch('touchMove', ...at((from[0] + to[0]) / 2, (from[1] + to[1]) / 2)); await touch('touchMove', ...at(...to)); await p.waitForTimeout(60); await touch('touchEnd'); await p.waitForTimeout(80); };
    const lift = ([x, y]) => [x, y + 16];                            // 手指底下看不见，碎片画在手指上头 16 像素
    await drag(tray(0), lift(await hole(1)));
    assert.equal(await put(0), false, '放错了地方，掉回托盘');
    await drag(tray(0), lift(await hole(0)));
    assert.equal(await put(0), true);
    assert.match(await p.textContent('.sheet .note'), /还缺 3 块/);
    // 又挖到三块：先点碎片，再点缺口
    await p.evaluate(() => { G.state.towns.sand.bag.shard = 4; G.Panels.redraw(); });
    for (const i of [1, 2, 3]) { await p.touchscreen.tap(...at(...tray(i))); await p.waitForTimeout(90); await p.touchscreen.tap(...at(...await hole(i))); await p.waitForTimeout(90); assert.equal(await put(i), true, `第 ${i} 块`); }
    await p.tap('.sheet [data-a=read]');
    const heard = await chat(p);
    assert.ok(heard.some((t) => t.includes('「')), heard.join('／'));
    assert.equal(await p.evaluate(() => G.Grotto.told(G.state, 0)), true);
    await p.waitForFunction(() => !G.Sim.paused);
    await says(p, '挖宝 1/4');
    // 大按钮指着的那一处刚刚没了（顺手先挖了），紧接着按：去下一处，不是「先回村」
    for (const key of ['.service', '.route']) {
      const [off, said] = await p.evaluate((q) => { const o = G.UI.target.obj; G.map.objects = G.map.objects.filter((x) => x !== o); G.Sim.cancel(); document.querySelector(q).click(); return [!!G.player.intent, document.querySelector('.toasts').textContent]; }, key);
      assert.equal(off, true, `${key} 按了没动`);
      assert.doesNotMatch(said, /回村/);
    }
  }

  /** 驼队今天在：大按钮领过去，够的那样换得成，不够的灰着，一样一天换一回；换来的背在身上。 */
  async function trade({ p }) {
    await sand(p, { open: { camp: 12 } });
    const want = await p.evaluate(() => { const q = G.Outing.offers(G.state)[0]; for (const it of Object.keys(q.want)) G.addItem(G.state, it, q.want[it]); return { i: q.i, give: q.give }; });
    await says(p, '换东西');
    await forward(p, () => G.Panels.isOpen(), 60);
    const rows = () => p.$$eval('.sheet .row.trade', (l) => l.map((e) => { const b = e.querySelector('button'); return [b.dataset.i, b.textContent, b.disabled]; }));
    assert.deepEqual((await rows()).map((q) => q.slice(1)), [['换', false], ['换', true], ['换', true]]);
    assert.equal(await p.evaluate(() => { const b = document.querySelector('.sheet .body'); return b.scrollWidth <= b.clientWidth; }), true);
    await p.tap(`.sheet [data-a=trade][data-i="${want.i}"]`);
    assert.deepEqual(await p.evaluate(() => G.Town.pack), want.give);
    assert.deepEqual((await rows()).map((q) => q.slice(1)), [['换过了', true], ['换', true], ['换', true]]);
    await p.tap('.sheet .x');
    await says(p, '回村');                                          // 今天能做的都做了
    await forward(p, () => G.Panels.isOpen(), 60);
    assert.match(await p.textContent('.sheet .body'), /这一趟带上了/);
    // 过一天再来，驼队已经走了
    await p.tap('.sheet [data-a=back]');
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Town.at);
    await p.evaluate(() => { const s = G.state; s.day++; s.daily.out = {}; s.clock = 10; G.customers.length = 0; G.Town.go('sand'); });
    await skip(p);
    assert.equal(await p.evaluate(() => G.map.objects.some((o) => o.act === 'swap' && !G.Outing.due(G.state))), false);
  }

  /** 走到一处景跟前弹出一张照片，点开是游记；夜里的画着月亮；记满了送一样家具，在家也翻得到。 */
  async function sights({ p }) {
    await sand(p, { open: { dune: 3, cave: 4, vine: 5, ride: 5, camp: 6 }, bag: { shard: 4, wall: 15 } });
    await p.evaluate(() => { G.Actor.place(G.player, 47, 41); });
    await p.waitForSelector('.postcard:not(.out)');
    await p.waitForTimeout(500);                                     // 照片甩进来，等它停稳
    const shot = await p.evaluate(() => { const c = document.querySelector('.postcard'), r = c.getBoundingClientRect(), im = c.querySelector('img'); return { text: c.textContent, wide: im.naturalWidth, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
    assert.ok(/崖上的窗/.test(shot.text) && /游记 1\/8/.test(shot.text) && shot.wide > 60 && shot.inside, JSON.stringify(shot));
    // 正弹着，她去画了一张像：外头停着，这张也等着，画完回来还看得见
    await p.evaluate(() => { G.Scenes.lend(() => {}, () => G.Scenes.lend(null)); });
    await p.waitForTimeout(5000);
    await p.evaluate(() => { G.Scenes.skip(); });
    assert.equal(await p.locator('.postcard:not(.out)').count(), 1);
    await p.tap('.postcard:not(.out)');
    await p.waitForSelector('.sheet .shots');
    const page = await p.evaluate(() => ({ got: document.querySelectorAll('.shot:not(.blank)').length, blank: document.querySelectorAll('.shot.blank').length, moon: document.querySelectorAll('.shot.blank img').length, fit: document.documentElement.scrollWidth <= innerWidth }));
    assert.deepEqual(page, { got: 1, blank: 7, moon: 2, fit: true });
    await p.tap('.sheet .x');
    // 只差烽火台：走过去，记满，送一幅图
    await p.evaluate(() => { const m = G.state.towns.sand; for (const q of G.TOWNS.sand.out.sights) if (q.id !== 'tower') m.seen[q.id] = 12; G.Actor.place(G.player, 66, 29); });
    await p.waitForFunction(() => /游记记满了/.test(document.querySelector('.toasts').textContent));
    assert.equal(await p.evaluate(() => G.state.home.own.springview), 1);
    await p.evaluate(() => { G.Town.back(); });
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Town.at);
    await p.evaluate(() => { G.Sim.visit(G.map.objects.find((o) => o.act === 'station')); });
    await forward(p, () => G.Panels.isOpen(), 20);
    await p.tap('.dest [data-a=journal][data-id=sand]');
    await p.waitForFunction(() => document.querySelectorAll('.shot:not(.blank)').length === 8);
  }

  /** 新的一处（tests/sample）：画没到先等着，到了按钮自己亮；从渡口坐船去，阿舟跟着；话里选一句，后头的话接着她选的说。 */
  async function ferry({ p, touch }) {
    await sample(p, 'places/demo', 'story/demolore', 'art/demoicons');
    await p.evaluate(() => G.Main.begin(G.newState()));
    await skip(p);
    await quiet(p, { home: 9 });
    await been(p, 'demo', { left: ['slope'] });
    // 驿站里多了一处，照样一屏放得下
    await p.evaluate(() => { G.Actor.place(G.player, 62, 21); });
    await key(p, '驿站');
    await p.tap('.act-key');
    await p.waitForSelector('.tr-stop[data-id=demo]');
    assert.equal(await p.locator('.tr-stop').count(), 3);
    await p.tap('.tr-stop[data-id=demo]');
    const go = () => p.evaluate(() => { const b = document.querySelector('.dest [data-a=go][data-id=demo]'); return [b.textContent, b.disabled]; });
    assert.deepEqual(await go(), ['还没套好，稍等', true]);
    await p.tap('.sheet .x');
    // 渡口的牌子也管出门：只列坐船去的
    const sign = await p.evaluate(() => { const o = G.map.objects.find((q) => q.kind === 'dock'); G.Actor.place(G.player, o.x + 2, o.y); return [(o.x + 0.5) * 16, (o.y + 0.6) * 16]; });
    await poke(p, ...sign);
    await p.waitForSelector('.dest [data-a=go][data-id=demo]');
    assert.equal(await p.textContent('.sheet .title'), '渡口');
    assert.equal(await p.locator('.dest').count(), 1);
    await sample(p, 'art/demo');
    await p.waitForFunction(() => !document.querySelector('.dest [data-a=go][data-id=demo]').disabled);      // 开着面板等，自己就亮了
    assert.deepEqual(await go(), ['坐船去', false]);
    await p.tap('.dest [data-a=go][data-id=demo]');
    assert.ok(await p.isVisible('.scene canvas'));
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Sim.paused);
    await tidy(p, '到了新地方');
    // 推着摇杆走一段：阿舟跟着，她停他也停，不踩在她脚底下
    await touch('touchStart', WIDE * 0.2, TALL * 0.6);
    await touch('touchMove', WIDE * 0.2 + 50, TALL * 0.6);
    await p.waitForFunction(() => G.player.x > 16 * 9);
    await touch('touchEnd');
    await p.waitForFunction(() => { const m = G.Town.mate.actor; return !m.moving && !G.player.moving; });
    const gap = await p.evaluate(() => { const m = G.Town.mate.actor; return [G.dist(m.x, m.y, G.player.x, G.player.y), m.x > 16 * 5]; });
    assert.ok(gap[0] > 14 && gap[0] < 70 && gap[1], gap.join());
    // 找阿苏：选第二句，他就接着第二句说
    await says(p, '找撑船的阿苏');
    await forward(p, () => G.Talk.on(), 20);
    const heard = await chat(p, 1);
    assert.ok(heard.includes('往后仰，就慢了。') && !heard.includes('那就别往后仰。'), heard.join('／'));
    assert.equal((await town(p, 'demo')).said.fast, 1);
  }

  /** 镇上的小船：上得去，点水面就撑过去；点岸上的摊子自己靠岸走过去；阿舟一道上下；回村停在渡口。 */
  async function skiff({ p }) {
    await sample(p, 'places/demo', 'story/demolore', 'art/demoicons', 'art/demo');
    await p.evaluate(() => G.Main.begin(G.newState()));
    await skip(p);
    await quiet(p, { home: 9 });
    await been(p, 'demo');
    await p.evaluate(() => { G.Town.go('demo'); });
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Sim.paused);
    await p.evaluate(() => { G.Actor.place(G.player, 13, 13); });
    await key(p, '上船');
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Outing.ride && G.Outing.ride.boat && G.Town.mate.aboard);
    await key(p, '上岸');
    await poke(p, 16 * 16, 16.5 * 16);
    await forward(p, () => G.player.x > 15 * 16 && !G.player.moving, 20);
    assert.equal(await p.evaluate(() => G.Map.isWater(G.map, Math.floor(G.player.x / 16), Math.floor(G.player.y / 16)) && !!G.Outing.ride), true);
    await p.waitForFunction(() => !/上岸/.test(document.querySelector('.act-key').textContent));      // 水中间下不来
    // 撑回西头，点岸上的席子：靠到岸边，下船，走过去，打开
    await poke(p, 12.5 * 16, 15.5 * 16);
    await forward(p, () => G.player.x < 13 * 16 && !G.player.moving, 20);
    await poke(p, 9 * 16, 17.5 * 16);
    await forward(p, () => G.Panels.isOpen(), 40);
    assert.deepEqual(await p.evaluate(() => [!!G.Outing.ride, G.Town.mate.aboard, G.Map.isWater(G.map, Math.floor(G.player.x / 16), Math.floor(G.player.y / 16))]), [false, false, false]);
    await p.tap('.sheet .x');
    // 坐船回去，落在渡口跟前
    await p.evaluate(() => { G.Sim.visit(G.map.objects.find((o) => o.act === 'cart')); });
    await forward(p, () => G.Panels.isOpen(), 40);
    assert.equal(await p.textContent('.sheet [data-a=back]'), '上船');
    await p.tap('.sheet [data-a=back]');
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Town.at && !G.Sim.paused);
    assert.ok(await p.evaluate(() => { const o = G.map.objects.find((q) => q.kind === 'dock'); return G.dist(G.player.x, G.player.y, o.x * 16 + 8, o.y * 16 + 8) < 64; }));
    await tidy(p, '回到村里');
  }

  /** 故事的下一段在外镇：村里闲下来，大按钮领去坐车，单子上已经选好那一处；关了今天就不再提，隔天再说。 */
  async function call({ p }) {
    await quiet(p, { clock: 8 });
    await p.evaluate(() => { const s = G.state; s.tale.from = 11; for (const q of G.Side.ARCS.find((a) => a.id === 'camel').steps) if (q.id !== 'camel7') s.side.seen[q.id] = 24 * 10; });
    await says(p, '去月牙镇');
    await p.waitForFunction(() => G.Panels.current() === 'station');
    assert.equal(await p.evaluate(() => { const b = document.querySelector('.sheet [data-a=go][data-id=sand]'); return !!b && !b.disabled; }), true);
    await p.tap('.sheet .x');
    await p.waitForFunction(() => !G.Panels.isOpen() && !/去月牙镇/.test(document.querySelector('.service').textContent));
    await p.evaluate(() => { const s = G.state; s.day++; });
    await says(p, '去月牙镇');
    await p.waitForFunction(() => G.Panels.current() === 'station');
  }

  return { '外头：故事在那边等着': call, '外头：打开一片': area, '外头：滑坡': slope, '外头：挖和补墙': wall, '外头：换东西': trade, '外头：景和游记': sights, '外头：坐船去的地方': ferry, '外头：小船': skiff };
};
