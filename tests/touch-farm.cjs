'use strict';
// 触屏：种田——人进了地，底下那排按钮换成种子，挑一样，走过去就种上；手指在地上划，人跟着走；一趟干完；动作键敲石头、拔大个头；
// 农事本三页；挖出旧东西放大看；夜里的动静；船上卖种子；料没了带去地里。
module.exports = ({ assert, WIDE, TALL, forward, settle, onScreen, says, layout }) => {
  const FLAT = WIDE > TALL && TALL <= 520;                   // 手机横着拿：四个按钮在右边，不用给种子让地方

  /** 开好地的村子：别的杂事都不来抢按钮。o：day 日历上第几天（故事从第 7 天起，不写是春分）、clock、beds 开几垄、clear 清没清干净、lv 添置、known 会种的（不写就全会）。 */
  const field = (p, o) => p.evaluate((q) => {
    const s = G.state, F = G.Farm;
    if (G.Home.inside) G.Home.leave();
    Object.assign(s, { day: q.day || 18, clock: q.clock || 7, coins: 50000, wood: 300, stone: 300, draws: 99, lots: 0 });
    Object.assign(s.tale, { from: 7, read: 9 });
    s.flags.wished = s.flags.boat = true; s.flags.told = s.day; s.wear.seen = 1; s.zhou.seen = 2; s.quest.index = 99; s.gate.free = s.side.free = 1;
    s.daily = G.newDaily(s.day); s.daily.event.st = 'off'; s.daily.book.pick = 0; s.daily.weather = '晴天';
    Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, boat: 1 });
    G.Side.due = () => ''; G.Side.visitor = G.Tale.visitor = () => null; G.Booking.offer = () => []; G.Farm.prowls = () => false;
    for (const id of G.RECIPE_ORDER) if (G.RECIPES[id].term) s.dishes[id] = 1;      // 今天的节气菜做好了，大按钮不催
    F.start(s);
    const n = q.beds || 1;
    s.farm.total = n > 5 ? 5000 : F.OPEN[n - 1] + 1; s.farm.rope = n > 5 ? 5000 - F.FAR[n - 6] : 0;      // 后三垄要先有那根绳子
    s.farm.came = s.day;                                                                               // 自己来摘菜的客人今天不来，有一段专门测
    Object.assign(s.farm.lv, q.lv || {});
    if (q.known) { s.farm.known = {}; for (const id of q.known) s.farm.known[id] = 1; } else for (const id of F.ORDER) s.farm.known[id] = 1;
    if (q.clear) for (let i = 0; i < F.N; i++) if (F.free(s, i)) s.farm.land[i] = 0;
    G.map = G.Map.build(s);
    G.bus.emit('map:changed', {});
    G.UI.refresh();
  }, o);
  /** 站到地里第 x 列第 y 行（从 0 数）；在地外头就写负的，或者比十六列八行还大。 */
  const stand = async (p, x, y) => { await p.evaluate(([a, b]) => { G.Actor.place(G.player, G.Farm.AT.x + a, G.Farm.AT.y + b); }, [x, y]); await settle(p); };
  const farm = (p) => p.evaluate(() => { const f = G.state.farm; return { pick: f.pick, bed: f.bed.map((b) => (b && b.id) || ''), land: f.land.slice(), left: G.Farm.left(G.state), total: f.total }; });
  const spot = (p, x, y) => p.evaluate(([a, b]) => ({ x: (G.Farm.AT.x + a) * 16 + 8, y: (G.Farm.AT.y + b) * 16 + 8 }), [x, y]).then((q) => onScreen(p, q.x, q.y));

  async function seeds({ p, touch }) {
    await field(p, { beds: 2, clear: 1 });                                               // 春分
    await stand(p, 1, 10);
    await p.waitForFunction(() => document.querySelector('.seeds').hidden);
    assert.equal(await p.isVisible('.btn.bag'), true);
    // 走进地里，种子栏出来，底下的按钮让开
    await stand(p, 1, 4);
    await p.waitForFunction(() => !document.querySelector('.seeds').hidden);
    assert.equal(await p.isVisible('.btn.bag'), FLAT);
    const look = await p.evaluate(() => {
      const box = document.querySelector('.seeds .reel').getBoundingClientRect(), list = [...document.querySelectorAll('.seeds .seed')];
      return { ids: list.map((b) => b.dataset.id), off: list.filter((b) => b.classList.contains('off')).map((b) => b.dataset.id), lucky: list.filter((b) => b.querySelector('u')).map((b) => b.dataset.id),
        want: G.Farm.lucky(G.state), small: list.concat(document.querySelector('.seed-note')).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).length, on: document.querySelector('.seed.on').dataset.id,
        note: document.querySelector('.seed-note').getBoundingClientRect().right <= innerWidth && box.left >= 0, page: document.documentElement.scrollWidth <= innerWidth };
    });
    assert.equal(look.on, 'same', '头一格是照旧');
    assert.deepEqual([look.small, look.note, look.page], [0, true, true], '格子要够大，不能把屏幕撑宽');
    assert.deepEqual(look.ids.slice(0, 6), ['same', 'lack', 'greens', 'radish', 'bean', 'cress'], '当季的排在前头');
    assert.deepEqual(look.off, ['napa', 'eggplant', 'melon', 'taro', 'corn', 'chili', 'pumpkin', 'sweetpotato', 'cane'], '过了季的灰着，排在后头');
    assert.ok(look.ids.indexOf('') > look.ids.indexOf('potato') && look.ids.indexOf('') < look.ids.indexOf('napa'), '「先不种」排在当季的后头');
    assert.deepEqual(look.lucky, [look.want], '宜种的那样盖一个红字');
    assert.deepEqual((await p.evaluate(layout)).bad, [], '不能压住别的按钮');

    // 挑萝卜，推着摇杆走一趟：走过的都种上了，也浇了水
    await p.tap('.seed[data-id=radish]');
    assert.equal((await farm(p)).pick, 'radish');
    assert.equal(await p.getAttribute('.seed[data-id=radish]', 'aria-pressed'), 'true');
    await touch('touchStart', 60, TALL * 0.55);
    await touch('touchMove', 60, TALL * 0.55 - 60);
    await forward(p, () => !!G.state.farm.bed[1] && G.state.farm.bed[1].wet > 0, 12);      // 一直推到顶头那排，再往上是林子
    await touch('touchEnd');
    const f = await farm(p);
    assert.deepEqual([1, 17, 33, 49].map((i) => f.bed[i]), Array(4).fill('radish'));      // 第 65 格是刚走进来踩着的那格，照旧种上了青菜
    assert.equal(f.bed[65], 'greens');

    // 过了季的点了没用，说清楚几时能种
    await stand(p, 2, 2);
    await p.waitForFunction(() => !document.querySelector('.seeds').hidden);
    await p.evaluate(() => document.querySelector('.seed[data-id=melon]').scrollIntoView());
    await p.tap('.seed[data-id=melon]');
    assert.equal((await farm(p)).pick, 'radish');
    await p.waitForFunction(() => /西瓜.*夏天/.test(document.querySelector('.toasts').textContent));
    // 走开，换回来
    await stand(p, 1, 10);
    await p.waitForFunction(() => document.querySelector('.seeds').hidden);
    assert.equal(await p.isVisible('.btn.bag'), true);
  }

  async function sweep({ p, touch }) {
    await field(p, { beds: 5, clear: 1 });
    await stand(p, 5, 2);
    // 右半边，手指按在地上一划，人跟着手指走
    const a = await spot(p, 6, 2), b = await spot(p, 8, 2);
    assert.ok(a.x > WIDE * 0.45, '这一格该在右半边');
    await touch('touchStart', a.x, a.y);
    for (let i = 1; i <= 10; i++) { await touch('touchMove', a.x + ((b.x - a.x) * i) / 10, a.y); await p.waitForTimeout(16); }
    await p.waitForFunction(() => G.player.x > (G.Farm.AT.x + 7) * 16);
    await touch('touchEnd');
    assert.equal(await p.evaluate(() => Math.round(G.Render.away())), 0, '画面不该跟着跑');
    await forward(p, () => !G.player.intent, 12);
    await forward(p, () => G.Farm.drag() === 1, 6);
    const f = await farm(p);
    assert.ok([38, 39].every((i) => f.bed[i]), '划过的地都该种上：' + f.bed.slice(32, 48));
    // 地外头起手，还是拖着看别处。落点在右半边现找：左半边是摇杆，也不能压着按钮；人停在哪儿，每回差几步
    const c = await p.evaluate(() => {
      for (let y = innerHeight * 0.25; y < innerHeight * 0.75; y += 8) for (let x = innerWidth * 0.92; x > innerWidth * 0.62; x -= 8) {
        const at = G.Render.toWorld(x, y);
        if (/CANVAS/.test(document.elementFromPoint(x, y).tagName) && !G.Sim.sweeps(at.x, at.y)) return { x, y };
      }
    });
    await touch('touchStart', c.x, c.y);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', c.x - 12 * i, c.y); await p.waitForTimeout(16); }
    await p.waitForFunction(() => G.Render.away() > 1);                   // 拖着看别处还灵
    await touch('touchEnd');
  }

  async function errand({ p, touch }) {
    await field(p, { beds: 1 });
    await p.evaluate(() => { G.state.farm.land[0] = 0; });      // 动过一格了：一格没动过的时候，写的是「那块荒地归你了」
    // 人在别处：没别的事了，大按钮提一句，点了自己走过去干
    await p.evaluate(() => { const at = G.map.spots.home || { x: 33, y: 14 }; G.Actor.place(G.player, at.x || 33, at.y || 14); });
    await says(p, '地里还有 16 格活');
    await forward(p, () => G.Farm.running() && G.Farm.covers(G.player.x, G.player.y), 40);
    await p.evaluate(() => { G.Sim.paused = true; });      // 停着点：手慢一步，挖出来的木牌就把按钮盖住了
    await p.waitForFunction(() => /歇手/.test(document.querySelector('.service').textContent));
    // 歇手，再接着干，干到一格不剩；半路挖出她的木牌，看完收好，接着干
    await p.tap('.service');
    await p.evaluate(() => { G.Sim.paused = false; });
    assert.equal(await p.evaluate(() => G.Farm.running() || !!(G.player.intent && G.player.intent.farm)), false);
    await says(p, '一趟干完');
    await forward(p, () => G.Panels.current() === 'relic', 60);
    await p.tap('.sheet [data-a=ok]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    await forward(p, () => !G.Farm.running() && G.Farm.left(G.state) === 0, 60);
    const f = await farm(p);
    assert.equal(f.bed.filter(Boolean).length, 16);
    // 推一下摇杆也停
    await p.evaluate(() => { G.state.farm.bed.fill(null); });
    await says(p, '一趟干完');
    await touch('touchStart', 60, TALL * 0.55);
    await touch('touchMove', 60, TALL * 0.55 - 50);
    await p.waitForFunction(() => !G.Farm.running());
    await touch('touchEnd');
  }

  async function strike({ p }) {
    await field(p, { beds: 1 });
    await p.evaluate(() => { const i = 49; G.Actor.place(G.player, G.Farm.at(i).x - 1, G.Farm.at(i).y); G.player.dir = 'right'; });
    await settle(p);
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '敲石头');
    const stone = await p.evaluate(() => G.state.stone);
    await p.tap('.act-key');
    await forward(p, () => G.state.farm.land[49] === 0, 6);
    assert.equal(await p.evaluate(() => G.state.stone), stone + 2);
    // 大个头：按一下，自己一下一下拔到出来
    await p.evaluate(() => {
      const s = G.state;
      s.farm.total = G.Farm.OPEN[4];
      s.farm.land.fill(0);
      for (const k of [0, 1, 2, 16, 17, 18, 32, 33, 34]) s.farm.bed[19 + k] = { was: 'radish' };
      s.farm.big = { id: 'radish', i: 19, pulls: 0 };
      G.map = G.Map.build(s);
      G.Actor.place(G.player, G.Farm.AT.x + 4, G.Farm.AT.y + 4);
    });
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '拔萝卜');
    await p.tap('.act-key');
    await forward(p, () => !G.state.farm.big, 8);
    await p.waitForFunction(() => /大萝卜/.test(document.querySelector('.toasts').textContent));
  }

  async function book({ p }) {
    await field(p, { beds: 3, clear: 1, known: ['greens', 'radish', 'bean', 'cuke'] });
    await stand(p, 1, 2);
    await p.waitForFunction(() => !document.querySelector('.seeds').hidden);
    await p.tap('.seed-note');
    await p.waitForSelector('.sheet .crop');
    const fits = () => p.evaluate(() => { const b = document.querySelector('.sheet .body'); return b.scrollWidth <= b.clientWidth; });
    // 种子：会的写着她那句话，没有的写在哪儿找；点一样就拿在手上
    assert.equal(await p.locator('.sheet .crop').count(), await p.evaluate(() => G.Farm.ORDER.filter((id) => G.Farm.told(G.state, id)).length));
    assert.match(await p.textContent('.sheet .crop[data-id=greens]'), /不用谢我/);
    assert.match(await p.textContent('.sheet .crop[data-id=napa]'), /第二垄.*石头底下/s);
    assert.match(await p.textContent('.sheet .crop[data-id=corn]'), /货船/);
    assert.equal(await fits(), true, '横着出了界');
    await p.tap('.sheet .crop[data-id=cuke] [data-a=pick]');
    assert.equal((await farm(p)).pick, 'cuke');
    // 添置：买得起、收够了的能添，添一样要等到明早
    await p.tap('.sheet [data-a=tab][data-id=work]');
    assert.equal(await p.locator('.sheet .work').count(), await p.evaluate(() => Object.keys(G.Farm.WORKS).length));
    assert.equal(await fits(), true, '横着出了界');
    assert.match(await p.textContent('.sheet .work[data-id=shed]'), /再收 \d+ 格/);
    assert.equal(await p.locator('.sheet .work[data-id=shed] [data-a=build]').isDisabled(), true);
    const coins = await p.evaluate(() => G.state.coins);
    await p.tap('.sheet .work[data-id=coop] [data-a=build]');
    assert.deepEqual(await p.evaluate(() => [G.state.farm.due, G.state.coins]), ['coop', coins - 1200]);
    assert.match(await p.textContent('.sheet .work[data-id=coop]'), /明早/);
    assert.equal(await p.locator('.sheet [data-a=build]:not([disabled])').count(), 0, '一回装一样');
    // 旧东西：没挖着的不说是什么
    await p.tap('.sheet [data-a=tab][data-id=old]');
    const old = await p.locator('.sheet .relic').count();
    assert.ok(old >= 5);
    assert.equal(await p.locator('.sheet .relic.none').count(), old);
    await p.tap('.sheet .x');
    await p.waitForSelector('.sheet', { state: 'detached' });

    // 挖出一样：放大给人看，收好以后农事本里有
    await p.evaluate(() => { const f = G.state.farm, i = f.land.findIndex((n, k) => G.Farm.under(k) === 'plaque'); f.land[i] = 1; G.Farm.work(G.state, i); });
    await p.waitForSelector('.sheet .dug');
    assert.match(await p.textContent('.sheet .dug'), /别踩，有菜/);
    await p.tap('.sheet [data-a=ok]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    await p.evaluate(() => G.Panels.open('farm', { tab: 'old' }));
    assert.equal(await p.locator('.sheet .relic.none').count(), old - 1);
    await p.tap('.sheet .x');

    // 第二天早上装好了，说一声
    await p.evaluate(() => { G.state.clock = 23; G.Home.enter(); G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close(); });
    assert.equal(await p.evaluate(() => G.Farm.lv(G.state, 'coop')), 1);
    await p.waitForFunction(() => /鸡舍装好了/.test(document.querySelector('.toasts').textContent));
  }

  async function night({ p }) {
    await field(p, { beds: 5, clear: 1, clock: 22.4 });
    await p.evaluate(() => {
      const s = G.state, F = G.Farm;
      for (let i = 0; i < F.N; i++) if (F.free(s, i)) s.farm.bed[i] = { id: 'greens', age: 7, wet: 20, dry: 0, n: 0 };
      G.Actor.place(G.player, 34, 13);
      F.prowls = () => true;
    });
    await forward(p, () => !!G.Farm.beast, 5);
    await says(p, '地里有动静');
    await forward(p, () => !G.Farm.beast || G.Farm.beast.st === 'flee', 40);
    await p.waitForFunction(() => /种子|跑/.test(document.querySelector('.toasts').textContent) || G.Farm.beast === null);
    assert.ok(await p.evaluate(() => G.state.farm.bed.filter((b) => b && !b.id).length <= 3), '最多啃三格');
  }

  async function trade({ p }) {
    // 船上每天一包种子，买了就会
    await field(p, { beds: 1, clear: 1, clock: 10, known: ['greens'] });
    await p.evaluate(() => { const s = G.state; s.buildings.restaurant = Math.max(2, s.buildings.restaurant); s.buildings.pier = 1; G.Quests.now = () => null; G.map = G.Map.build(s); G.Boat.here = () => true; if (!s.daily.boat.list || !s.daily.boat.list.length) s.daily.boat = { list: [], swaps: 0 }; G.Panels.open('boat'); });
    await p.waitForTimeout(300);                                                          // 主线的赏钱开局头一帧才发，等它到了账再数
    const id = await p.evaluate(() => G.Farm.offer(G.state).id), coins = await p.evaluate(() => G.state.coins);
    await p.tap('.sheet [data-a=seed]');
    assert.deepEqual(await p.evaluate((q) => [!!G.state.farm.known[q], G.Farm.offer(G.state)], id), [true, null]);
    assert.equal(await p.evaluate(() => G.state.coins), coins - 100);
    await p.tap('.sheet .x');
    // 菜谱上缺自家才有的料：带去地里；种子都没有，就说去哪儿找
    await p.evaluate(() => { G.state.farm.known.cuke = 1; G.Panels.seek('cuke'); });
    await forward(p, () => G.Farm.covers(G.player.x, G.player.y), 40);
    await p.evaluate(() => G.Panels.seek('eggplant'));
    await p.waitForFunction(() => /茄子.*第四垄/.test(document.querySelector('.toasts').textContent));
  }

  /** 菜谱上缺一样料，点「去弄」：地里熟着就去收那一样，种子不给换掉；邻镇也有的，先看自家地里；树上结的，没接到、不当季的照实说。 */
  async function fetch({ p }) {
    const said = async (it, words) => { await p.evaluate((q) => { document.querySelector('.toasts').innerHTML = ''; G.Panels.seek(q); }, it); await p.waitForFunction((w) => new RegExp(w).test(document.querySelector('.toasts').textContent), words); };
    await field(p, { beds: 5, clear: 1, day: 11 });                                       // 大雪：荠菜当季
    await p.evaluate(() => {
      const s = G.state;
      s.farm.pick = 'radish';
      for (const i of [0, 1, 2, 16, 17, 18]) s.farm.bed[i] = { id: 'greens', age: 9, wet: 9, dry: 0, n: 0 };
      for (const i of [8, 9, 25]) s.farm.bed[i] = { id: 'cress', age: 99, wet: 9, dry: 0, n: 0 };
    });
    await stand(p, 1, 10);
    await said('cress', '荠菜熟了');
    await forward(p, () => (G.state.inv.cress || 0) >= 6 && !G.Farm.running(), 40);
    assert.deepEqual(await p.evaluate(() => [G.state.farm.pick, G.Farm.ripe(G.state, 'veg'), G.Farm.ripe(G.state)]), ['radish', 6, 6], '只收荠菜，手里还是萝卜种子');
    // 辣椒邻镇有卖，可自家地里正熟着：不领去驿站
    await p.evaluate(() => { const s = G.state; s.buildings.road = 2; G.Sim.init(s); G.Home.reset(); G.Actor.place(G.player, 34, 14); s.farm.bed[48] = { id: 'chili', age: 99, wet: 9, dry: 0, n: 0 }; });
    // 订桌那桌差的正是它：大按钮写「去收」，不写「去买」
    await p.evaluate(() => { const s = G.state, note = { who: '修桥的师傅', line: '', at: 12, n: 2, dish: 'tiger_chili', coins: 40, wood: 0, stone: 0 }; s.clock = 9.5; G.Swap.guest = null; s.daily.farm.birds = s.daily.farm.swap = 9; s.daily.book = { list: [note, note], pick: 0, left: 2, got: 0, state: '', told: false }; });
    await says(p, '去收辣椒');                                                              // 说完就点了它
    await p.waitForFunction(() => /辣椒熟了/.test(document.querySelector('.toasts').textContent));
    await forward(p, () => (G.state.inv.chili || 0) > 0, 40);
    // 嫁接：只接了头一棵（柿子，秋冬结）
    await p.evaluate(() => { G.state.farm.lv.graft = 1; });
    await said('toon', '香椿');
    await p.waitForSelector('.sheet [data-id=graft]');
    await p.tap('.sheet .x');
    await said('persimmon', '柿子.*摘');
    await forward(p, () => (G.state.inv.persimmon || 0) > 0, 40);
    await said('persimmon', '柿子.*明天');
    await p.evaluate(() => { G.state.day = 18; });
    await said('persimmon', '柿子.*秋天');
  }

  /** 支线「她的地」头一段：第 4 天一推门老周就说，说完地就是她的了，任务栏指过去。 */
  async function told({ p }) {
    await p.evaluate(() => {
      const s = G.state;
      Object.assign(s, { day: 4, clock: 8, draws: 99 }); Object.assign(s.tale, { from: 1, read: 9 });
      s.flags.wished = s.flags.boat = true; s.flags.told = 9; s.wear.seen = 1; s.zhou.seen = 2; s.quest.index = G.QUESTS.length; s.daily = G.newDaily(4); s.daily.event.st = 'off';
      Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, boat: 1 });
      for (const a of G.Side.ARCS) if (a.id !== 'field') a.when = () => false;
      G.map = G.Map.build(s); G.UI.refresh();
      G.Actor.place(G.player, 34, 14);
    });
    await p.waitForFunction(() => G.Side.playing === 'field1' && document.querySelector('.scene:not(.out) canvas'), null, { timeout: 8000 });
    assert.equal(await p.evaluate(() => G.Farm.open(G.state)), false, '还没说完');
    await p.tap('.scene:not(.out) [data-a=skip]');
    await p.waitForSelector('.scene', { state: 'detached' });
    assert.equal(await p.evaluate(() => G.Farm.open(G.state)), true);
    // 任务栏里冒出「把头一垄荒地清出来」，带路带到地里；一格一格走过去，数就往上长
    await p.evaluate(() => { G.state.quest.pin = 'till'; G.UI.refresh(); });
    await p.waitForFunction(() => /头一垄/.test(document.querySelector('.quest').textContent) && !document.querySelector('.route').hidden);
    await p.tap('.route');
    await p.waitForFunction(() => G.Farm.gap(G.player.x, G.player.y) < 20, null, { timeout: 15000 });
    // 一格还没动过的时候，大按钮也领着去看，别的事先不提；头一脚就挖着东西：那块「别踩，有菜」的木牌
    await p.evaluate(() => { G.Actor.stop(G.player); G.player.intent = null; G.Actor.place(G.player, 34, 14); });
    await says(p, '那块荒地归你了');
    await p.waitForSelector('.sheet .dug');
    assert.match(await p.textContent('.sheet .dug'), /别踩，有菜/);
    await p.tap('.sheet [data-a=ok]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    await p.evaluate(() => G.Sim.walk((G.Farm.AT.x + 0.5) * 16, (G.Farm.AT.y + 0.5) * 16));
    await p.waitForFunction(() => G.state.farm.land.filter((n, i) => G.Farm.bed(i) === 0 && !(n > 0)).length >= 4, null, { timeout: 12000 });
  }
  /** 歇着的早上，街坊站在田头等：不够数，按钮带去收；够了走过去就换，头顶写着拿什么换什么。 */
  async function barter({ p }) {
    await field(p, { beds: 2, clear: 1, clock: 6.5 });
    await p.evaluate(() => {
      const s = G.state;
      Object.assign(s.farm, { got: { greens: 9 }, swaps: 0, swap: { who: 'laohe', want: 'veg', n: 5, give: 'crab', m: 2, day: s.day } });
      s.inv.veg = 1; s.inv.crab = 0; s.daily.farm.birds = 2;                               // 麻雀今天不来，免得抢按钮
      for (let i = 0; i < G.Farm.N; i++) if (G.Farm.bed(i) < 1) s.farm.bed[i] = { id: 'greens', age: 5, wet: 20, dry: 0, n: 0 };
      G.Actor.place(G.player, 35, 9);
    });
    await forward(p, () => G.Swap.guest && G.Swap.guest.st === 'wait', 20);
    await p.waitForFunction(() => /老何.*田头/.test(document.querySelector('.toasts').textContent));
    // 差几份，地里有熟的：按一下，收够了走回来换好
    await says(p, '去地里收');
    await forward(p, () => G.state.farm.swaps === 1, 40);
    assert.deepEqual(await p.evaluate(() => [G.state.inv.crab, G.state.farm.swap]), [2, null]);
    // 够数的，人就在地里也是先提这一桩；走到跟前，动作键也认得；点人也行
    await p.evaluate(() => { const s = G.state; s.farm.swap = { who: 'laohe', want: 'veg', n: 2, give: 'clam', m: 3, day: s.day }; s.inv.veg = 9; s.clock = 9.3; G.Actor.place(G.player, 30, 4); });
    await forward(p, () => G.Swap.guest && G.Swap.guest.st === 'wait', 30);
    await p.waitForFunction(() => /拿蔬菜换蛤蜊/.test(document.querySelector('.service').textContent));
    await p.evaluate(() => { const a = G.Swap.guest.a; G.Actor.stop(G.player); G.player.intent = null; G.player.x = a.x + 14; G.player.y = a.y + 8; });
    await settle(p);
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '换蛤蜊');
    await p.evaluate(() => { const a = G.Swap.guest.a, t = G.Actor.tileOf(a); G.map.objects.push({ kind: 'album', act: 'album', mark: true, slot: 'field', on: G.map, x: t.x, y: t.y, w: 1, h: 1, tall: 34, flat: true, stands: [t] }); });      // 他脚底下正好有个留影的记号：点人就是点人
    const at = await p.evaluate(() => ({ x: G.Swap.guest.a.x, y: G.Swap.guest.a.y - 10 })), q = await onScreen(p, at.x, at.y);
    await p.touchscreen.tap(q.x, q.y);
    await forward(p, () => G.state.farm.swaps === 2, 8);
  }

  /** 一群麻雀落到地里：大按钮一路赶到一只不剩；推一下摇杆就歇手。 */
  async function birds({ p, touch }) {
    await field(p, { beds: 3, clear: 1, clock: 8.4 });
    await p.evaluate(() => {
      const s = G.state;
      s.daily.farm.swap = 9;
      for (let i = 0; i < G.Farm.N; i++) if (G.Farm.bed(i) < 3) s.farm.bed[i] = { id: 'radish', age: 6, wet: 20, dry: 0, n: 0 };
      G.Actor.place(G.player, 34, 13);
    });
    await forward(p, () => G.Birds.list.length > 0 && G.Birds.list.every((b) => b.st === 'sit'), 20);
    await p.waitForFunction(() => /麻雀/.test(document.querySelector('.toasts').textContent));
    const rice = await p.evaluate(() => G.state.inv.rice || 0), n = await p.evaluate(() => G.Birds.list.length);
    await says(p, '去赶');
    await p.waitForFunction(() => /歇手/.test(document.querySelector('.service').textContent));
    await touch('touchStart', 60, TALL * 0.55);
    await touch('touchMove', 60, TALL * 0.55 - 50);
    await p.waitForFunction(() => !G.Birds.chasing());
    await touch('touchEnd');
    await says(p, '去赶');
    await forward(p, () => !G.Birds.list.some((b) => b.st !== 'off'), 60);
    assert.equal(await p.evaluate(() => G.state.inv.rice || 0) - rice, n * 2, '一只一份，全赶走再翻一番');
    assert.equal(await p.evaluate(() => G.state.farm.bed.filter((b) => b && b.id).length), 48, '菜一棵不少');
  }

  /** 请了农人：麻雀落下来，他举着竹竿跑过去，一嗓子全轰飞；大按钮从头到尾不喊她去赶；报一声赶了几只，居民那一页也写着。 */
  async function shooed({ p }) {
    await field(p, { beds: 3, clear: 1, clock: 8.4 });
    const who = await p.evaluate(() => {
      const s = G.state, float = G.Render.float, toast = G.UI.toast;
      s.daily.farm.swap = 9; s.buildings.house1 = 2;
      G.Residents.sync(s);
      s.residents[0].job = 'farmer';
      G.Sim.update(1 / 30);
      for (let i = 0; i < G.Farm.N; i++) if (G.Farm.bed(i) < 3) s.farm.bed[i] = { id: 'radish', age: 6, wet: 20, dry: 0, n: 0 };
      G.Actor.place(G.player, 34, 13);
      window.words = []; window.said = []; window.asked = [];
      G.Render.float = (x, y, text, o) => { window.words.push(text); float(x, y, text, o); };
      G.UI.toast = (text, kind) => { window.said.push(text); toast(text, kind); };
      setInterval(() => { if (G.Birds.by) window.ran = 1; if (G.Birds.list.some((b) => b.st !== 'off')) window.asked.push(document.querySelector('.service').textContent); }, 50);
      return s.residents[0].name;
    });
    await forward(p, () => G.Birds.list.some((b) => b.st === 'sit'), 20);
    const n = await p.evaluate(() => { const q = G.npcs.find((k) => k.res.job === 'farmer'); G.Actor.place(q.actor, 41, 10); q.dest = null; return G.Birds.list.length; });      // 离远一点，看他跑过去
    await p.waitForFunction(() => window.words.includes('去！去！'));
    await p.waitForFunction(() => !G.Birds.list.length);
    const { ran, said, asked } = await p.evaluate(() => ({ ran: window.ran, said: window.said, asked: window.asked }));
    assert.ok(ran, '看得见他跑过去');
    assert.deepEqual(said.filter((t) => /麻雀/.test(t)), [`一群麻雀落到地里了，${who}去赶`, `${who}赶走 ${n} 只麻雀，捡回 ${Math.floor(n / 2)} 份米`]);
    assert.deepEqual(asked.filter((t) => /去赶/.test(t)), [], '有农人管，大按钮不喊她');
    await p.tap('.btn.people');
    await p.waitForFunction((k) => [...document.querySelectorAll('.did')].some((q) => q.textContent.includes(`赶了 ${k} 只麻雀`)), n);
  }

  /** 午后来了几位自己摘菜的：横幅说一声，点了走过去；拔不动的，大按钮领着去帮一把，他多给一倍；点别的客人，他应一声；都走了说一共留下多少。 */
  async function pickers({ p }) {
    await field(p, { beds: 6, clear: 1, day: 22, clock: 14 });
    await p.evaluate(() => {
      const s = G.state;
      s.farm.came = 0; s.daily.farm.birds = s.daily.farm.swap = 9;
      for (let i = 0; i < G.Farm.N; i++) if (G.Farm.free(s, i)) s.farm.bed[i] = { id: ['radish', 'tomato', 'greens'][(i % 16 >> 1) % 3], age: 99, wet: 20, dry: 0, n: 0 };
      G.Actor.place(G.player, 34, 12);
      window.helped = []; window.chats = 0;
      G.bus.on('pick:take', (e) => window.helped.push([e.how, e.coins])); G.bus.on('pick:chat', () => window.chats++);
    });
    await forward(p, () => G.state.daily.farm.hold.length > 0, 5);
    assert.equal(await p.isVisible('.ev.farm'), false, '人还没来');
    await forward(p, () => G.Pickers.list.length === 4 && G.Pickers.list.every((g) => g.age > 1), 20);
    await p.waitForFunction(() => /来了 4 位摘菜的客人/.test(document.querySelector('.toasts').textContent) && /4 位客人在地里/.test(document.querySelector('.ev.farm').textContent));
    await p.waitForFunction(() => document.querySelector('.ev.farm').getAnimations().every((a) => a.playState === 'finished'));      // 横幅是从左边滑进来的，停稳了再量
    assert.deepEqual((await p.evaluate(layout)).bad, [], '横幅不能压住别的');
    // 点横幅：走到他们跟前
    await p.tap('.ev.farm');
    await forward(p, () => G.Pickers.list.some((g) => G.dist(g.a.x, g.a.y, G.player.x, G.player.y) < 40), 20);
    // 点客人：应一声
    await p.evaluate(() => { window.walk = G.Pickers.update; G.Pickers.update = () => {}; G.Actor.stop(G.player); G.player.intent = null; });      // 他们先站住：整个停着的时候手指点不动
    await settle(p);
    const at = await p.evaluate(() => {
      const a = G.Render.toWorld(0, 0), b = G.Render.toWorld(100, 100);
      return G.Pickers.list.filter((q) => q.st !== 'stuck').map(({ a: q }) => ({ x: (q.x - a.x) / (b.x - a.x) * 100, y: (q.y - 9 - a.y) / (b.y - a.y) * 100 })).find((q) => /CANVAS/.test((document.elementFromPoint(q.x, q.y) || {}).tagName));
    });
    await p.touchscreen.tap(at.x, at.y);
    await p.waitForFunction(() => window.chats === 1);
    await p.evaluate(() => { G.Pickers.update = window.walk; });
    // 摘不下来的：大按钮领过去，一起使劲，多给一倍
    await forward(p, () => G.Pickers.stuck().length > 0, 30);
    await says(p, '去帮一把');
    await forward(p, () => window.helped.some(([how]) => how === 'help'), 20);
    const n = await p.evaluate(() => window.helped);
    assert.ok(n.find(([how]) => how === 'help')[1] > n.find(([how]) => !how)[1], '帮过的那格给得多');
    const coins = await p.evaluate(() => [G.state.coins, G.state.daily.farm.paid]);
    await forward(p, () => !G.Pickers.list.length, 60);
    const end = await p.evaluate(() => [G.state.coins, G.state.daily.farm.paid]);
    assert.equal(end[0] - coins[0], end[1] - coins[1], '给的钱都进了账');
    assert.ok(end[1] > 100);
    await p.waitForFunction(() => /一共留下 \d+ 金币/.test(document.querySelector('.toasts').textContent) && document.querySelector('.ev.farm').hidden !== false);
  }
  /** 菜王赛：大按钮领到台子跟前，九样已经挑好，能换；开比，老周一桌一桌评过来；比完花别在谁那儿，谁的桌上就有；点在场的人，应一声。 */
  async function fair({ p }) {
    await field(p, { beds: 5, clear: 1, day: 26, clock: 14.2 });                         // 年内第二十天，老周要水灵的
    await p.evaluate(() => {
      const s = G.state;
      s.farm.at = 1; s.daily.farm.birds = s.daily.farm.swap = 9;
      ['cuke', 'tomato', 'melon', 'greens', 'radish', 'corn', 'bean', 'chili', 'garlic', 'pumpkin'].forEach((id, i) => { s.farm.fair.crop[id] = i % 3; });
      G.map = G.Map.build(s); G.bus.emit('map:changed', {});
      G.Actor.place(G.player, 44, 10);
      window.lines = []; window.heard = [];
      G.bus.on('scene:line', () => window.lines.push(document.querySelector('.scene-box p').getAttribute('aria-label') || ''));
      const float = G.Render.float; G.Render.float = (x, y, text, o) => { window.heard.push(text); return float(x, y, text, o); };
    });
    await p.waitForFunction(() => /菜王赛/.test(document.querySelector('.ev.farm').textContent) && document.querySelector('.ev.farm').getAnimations().every((a) => a.playState === 'finished'));
    assert.deepEqual((await p.evaluate(layout)).bad, [], '横幅不能压住别的');
    await says(p, '去摆台');
    await forward(p, () => G.Panels.current() === 'vegfair', 20);
    const box = () => p.evaluate(() => { const go = document.querySelector('[data-a=go]').getBoundingClientRect(), all = [...document.querySelectorAll('.sheet button')].map((b) => b.getBoundingClientRect()); return { small: [...document.querySelectorAll('.sheet .body button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9; }).map((b) => b.textContent), wide: all.filter((r) => r.right > innerWidth || r.left < 0).length, go: go.bottom <= innerHeight && go.top >= 0, on: document.querySelectorAll('.cell[aria-pressed=true]').length, alt: document.querySelector('.veg-tray img').alt }; });
    await p.waitForTimeout(400);
    assert.deepEqual(await box(), { small: [], wide: 0, go: true, on: 9, alt: '台子上摆着 9 样菜' }, '开比的按钮不用往下找');
    await p.tap('.cell[data-id=corn]');
    assert.equal((await box()).on, 8);
    await p.tap('.cell[data-id=pumpkin]');
    assert.equal((await box()).on, 9);
    await p.tap('.cell[data-id=corn]');
    assert.equal((await box()).on, 9, '满了就先拿下来一样');
    await p.tap('[data-a=go]');
    await p.waitForSelector('.scene');
    for (let k = 0; k < 60 && await p.$('.scene:not(.out)'); k++) { await p.touchscreen.tap(WIDE / 2, TALL * 0.4); await p.waitForTimeout(190); }
    assert.deepEqual(await p.evaluate(() => { const s = G.state, f = s.farm.fair; return [f.n, f.wins, f.king, s.home.own.king_plaque, s.farm.known.strawberry > 0, s.daily.farm.fair.length]; }), [1, 1, 'her', 1, true, 9]);
    await p.waitForFunction(() => document.querySelector('.ev.farm').hidden !== false);
    // 点一下鲁木匠：他应一声
    await settle(p);
    const at = await p.evaluate(() => { const { x, y } = G.VegFair.STANDS[2]; return { x: (x + 1) * 16, y: (y - 0.9) * 16 - 12 }; }).then((q) => onScreen(p, q.x, q.y));
    await p.touchscreen.tap(at.x, at.y);
    await p.waitForFunction(() => window.heard.includes('差一厘。就一厘。'));
    // 五回里各样光景的话，一句不长，一场不超过十四句
    const bad = await p.evaluate(() => {
      const s = G.state, V = G.VegFair, out = [], full = { cuke: 2, tomato: 0, melon: 0, greens: 1, radish: 0, corn: 0, bean: 0, chili: 0, garlic: 0 };
      for (let n = 0; n < 6; n++) for (const kind of [full, { corn: 0, bean: 0, chili: 0, garlic: 0, napa: 0 }, { corn: 0 }]) for (const wins of [0, 2]) for (const at of [1, 2, 3, 4]) {
        const r = { ids: Object.keys(kind), crop: kind, bigs: { melon: 1 }, n, wins, rank: at, rivals: V.rivals(s, n), whim: Object.keys(V.WHIMS)[n % 4] };
        r.king = at === 1 ? 'her' : r.rivals[2].who;
        Object.assign(G.FarmArt.fairNow, r, { tray: r.ids.map((id) => G.Farm.CROPS[id].item), at: at === 1 ? 3 : 2 });
        const lines = G.Story.scene('vegfair', s);
        if (lines.length > 14 || lines.length < 11) out.push([n, at, lines.length]);
        for (const l of lines) if (!l.text || l.text.length > 34 || !(l.at >= 0 && l.at < 4)) out.push(l.text);
      }
      return out;
    });
    assert.deepEqual(bad, []);
  }
  /** 「八个结」：五垄开齐、旧东西挖齐的，不营业的时候老周自己拿出绳子；一句一句点到底，选一句；第六垄当场开了，挖出盒子就会种花生；他那半垄、屋里的罐子都点得着。 */
  async function knots({ p }) {
    await p.evaluate(() => {
      const s = G.state, F = G.Farm;
      Object.assign(s, { day: 16, clock: 9, draws: 99 }); Object.assign(s.tale, { from: 1, read: 9 });
      s.flags.wished = s.flags.boat = true; s.flags.told = 99; s.wear.seen = 1; s.zhou.seen = 2; s.quest.index = G.QUESTS.length; s.daily = G.newDaily(16); s.daily.event.st = 'off'; s.daily.weather = '晴天';
      Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, boat: 1 });
      for (const a of G.Side.ARCS) if (a.id !== 'field' && a.id !== 'knots') a.when = () => false;
      F.start(s); s.farm.at = 4; s.farm.total = 700; s.farm.came = 16; s.daily.farm.birds = s.daily.farm.swap = 9; F.prowls = () => false;
      F.HERS.forEach((id) => { s.farm.found[id] = 9; }); ['greens', 'radish', 'bean', 'cuke'].forEach((id) => { s.farm.known[id] = 4; });
      for (let i = 0; i < F.N; i++) if (F.free(s, i)) s.farm.land[i] = 0;
      for (const id of ['field1', 'field2', 'field3']) s.side.seen[id] = 14 * 24;
      G.map = G.Map.build(s); G.bus.emit('map:changed', {}); G.UI.refresh();
      G.Actor.place(G.player, 34, 14);
    });
    const playing = (id) => p.waitForFunction((q) => G.Side.playing === q && document.querySelector('.scene:not(.out) canvas'), id, { timeout: 9000 });
    /** 一直点到完，要选就选第 k 个。 */
    const through = async (k) => {
      let asked = 0;
      for (let i = 0; i < 90 && await p.$('.scene:not(.out)'); i++) {
        await p.waitForTimeout(190);
        const pick = p.locator('.scene.ask:not(.out) [data-a=pick]');
        if (await pick.count()) { asked++; await p.waitForTimeout(400); await pick.nth(k).tap(); } else await p.touchscreen.tap(WIDE / 2, TALL * 0.4);
      }
      await p.waitForSelector('.scene', { state: 'detached' });
      return asked;
    };
    await playing('field5');
    assert.equal(await p.evaluate(() => G.Farm.beds(G.state)), 5);
    assert.equal(await through(1), 1, '选了一回');
    assert.equal(await p.evaluate(() => G.Farm.beds(G.state)), 6);
    await p.waitForFunction(() => /第六垄/.test(document.querySelector('.toasts').textContent));
    // 农事本：写着再收几格开第七垄；旧东西多出三格空的
    await p.evaluate(() => G.Panels.open('farm', { tab: 'old' }));
    await p.waitForSelector('.sheet .relic');
    assert.match(await p.textContent('.sheet'), /再收 \d+ 格开第七垄/);
    assert.deepEqual([await p.locator('.sheet .relic').count(), await p.locator('.sheet .relic.none').count()], [8, 3]);
    await p.tap('.sheet .x');
    await p.waitForSelector('.sheet', { state: 'detached' });
    // 敲开压着盒子的那块石头：放大给人看，种子栏里多一样花生
    await p.evaluate(() => { const F = G.Farm, i = [...Array(F.N).keys()].find((k) => F.under(k) === 'box'); G.state.farm.land[i] = 1; F.work(G.state, i); });
    await p.waitForSelector('.sheet .dug');
    assert.match(await p.textContent('.sheet'), /谁挖谁是小狗[^]*地里还埋着 2 样/);
    await p.tap('.sheet [data-a=ok]');
    await p.waitForSelector('.sheet', { state: 'detached' });
    await stand(p, 1, 4);
    await p.waitForFunction(() => !!document.querySelector('.seeds:not([hidden]) .seed[data-id=peanut]'));
    // 他那半垄：长成了，点一下，歪萝卜给两根；再点，有话说
    await p.evaluate(() => {
      const s = G.state;
      Object.assign(s.side.seen, { field6: 16 * 24, field7: 19 * 24 }); s.farm.found.pipe = s.farm.found.jar = 16;
      Object.assign(s, { day: 20, clock: 9 }); G.Decor.give(s, 'coin_jar'); G.map = G.Map.build(s); G.bus.emit('map:changed', {});
      window.said = []; G.bus.on('farm:peek', (e) => window.said.push(e.text));
      G.Actor.place(G.player, 48, 9);
    });
    await settle(p);
    const had = await p.evaluate(() => G.state.inv.radish || 0), plot = await p.evaluate(() => { const o = G.map.objects.find((q) => q.kind === 'farm_zhou'); return { x: (o.x + 1.5) * 16, y: o.y * 16 + 6 }; });
    const tap = async () => { const q = await onScreen(p, plot.x, plot.y); await p.touchscreen.tap(q.x, q.y); };
    await tap();
    await forward(p, () => window.said.length === 1, 12);
    assert.equal(await p.evaluate(() => G.state.inv.radish), had + 2);
    await settle(p);
    await tap();
    await forward(p, () => window.said.length === 2, 12);
    assert.equal(await p.evaluate(() => G.state.inv.radish), had + 2, '一天两根');
  }

  /**
   * 线上 2.2 的老存档，第 24 天、开了三垄、收过 77 格，一路点到八垄：四五垄、那坛酒、绳子、敲开盒子、种花生、收花生、后三垄。
   * 点的都是「一趟干完」和种子栏；只把庄稼长的那一夜拨快，格数一格一格真收。
   */
  async function eight({ p }) {
    await p.evaluate((raw) => {
      const s = G.deserialize(JSON.stringify(raw));
      Object.assign(s, { day: 24, clock: 7, draws: 99, news: 99 }); s.farm.total = 77; Object.assign(s.tale, { from: 7, news: '' });
      s.flags.told = 99; s.wear.seen = 1; s.zhou.seen = 2; s.quest.index = G.QUESTS.length; s.gate.free = 1; s.cat.name = '柿子';      // 自己弹出来的那几样，都当办过了
      for (const a of G.Side.ARCS) if (a.id !== 'field' && a.id !== 'knots') a.when = () => false;
      G.Tale.visitor = () => null; G.Booking.offer = () => []; G.Farm.prowls = () => false; G.Pickers.today = () => false; G.VegFair.busy = () => false;
      G.Main.begin(s);
      if (G.Home.inside) G.Home.leave();
    }, require('./sample/farm50.json').half);
    /** 新的一早，别的热闹都不来；人站在 (x, y)。 */
    const morning = (x, y) => p.evaluate(([a, b]) => {
      const s = G.state, d = s.daily;
      s.clock = 7; d.event = Object.assign(G.newDaily(s.day).event, { st: 'off' }); d.weather = '晴天'; d.farm.birds = d.farm.swap = 9; Object.assign(d.fired, { am: 1, pm: 1, cat: 1, fair: 1, boat: 1 });
      G.Swap.guest = null; G.Panels.close(); G.Actor.place(G.player, a, b);
    }, [x, y]);
    const inField = () => morning(24 + 8, 4), now = () => p.evaluate(() => ({ beds: G.Farm.beds(G.state), total: G.state.farm.total, rope: G.state.farm.rope, found: Object.keys(G.state.farm.found).length, peanut: G.state.farm.got.peanut || 0 }));
    /** 一夜过去都熟了：点「一趟干完」，干到没活；挖出东西，看完收好，人自己接着干。 */
    const round = async () => {
      await inField();
      await p.evaluate(() => { for (const b of G.state.farm.bed) if (b && b.id) b.age = 99; });
      await says(p, '一趟干完');
      for (;;) {
        await forward(p, () => G.Panels.current() === 'relic' || (!G.Farm.running() && !G.Farm.left(G.state)), 120);
        if (!await p.$('.sheet .dug')) return now();
        await p.tap('.sheet [data-a=ok]');
        await p.waitForSelector('.sheet', { state: 'detached' });
      }
    };
    /** 一幕戏，点到完；要选就选头一个。 */
    const watch = async (id) => {
      await p.waitForFunction((q) => G.Side.playing === q && document.querySelector('.scene:not(.out) canvas'), id, { timeout: 9000 });
      for (let i = 0; i < 90 && await p.$('.scene:not(.out)'); i++) {
        await p.waitForTimeout(190);
        const pick = p.locator('.scene.ask:not(.out) [data-a=pick]');
        if (await pick.count()) { await p.waitForTimeout(400); await pick.first().tap(); } else await p.touchscreen.tap(WIDE / 2, TALL * 0.4);
      }
      await p.waitForSelector('.scene', { state: 'detached' });
    };
    const grow = async (beds) => { let f = await now(); for (let i = 0; i < 9 && f.beds < beds; i++) f = await round(); assert.equal(f.beds, beds, `收到 ${f.total} 格，开了 ${f.beds} 垄`); return f; };

    assert.deepEqual(await now(), { beds: 3, total: 77, rope: 0, found: 2, peanut: 0 });
    await inField();
    await p.waitForFunction(() => !document.querySelector('.seeds').hidden);
    await p.tap('.seed[data-id=same]');
    await grow(4);
    let f = await grow(5);
    for (let i = 0; i < 3 && f.found < 5; i++) f = await round();
    assert.deepEqual([f.found, f.rope], [5, 0], '头五垄底下，她的五样都在');
    // 天黑，那坛酒；隔天一早，老周取下绳子：第六垄当场开
    await p.evaluate(() => { G.state.clock = 22.4; G.Actor.place(G.player, 34, 14); });
    await watch('field3');
    await p.evaluate(() => { G.Home.enter(); G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close(); G.Home.leave(); });
    await morning(34, 14);
    await watch('field5');
    f = await now();
    assert.deepEqual([f.beds, f.rope], [6, f.total]);
    // 第六垄那块石头底下是盒子：花生会种了，点它，种下去，收上来
    f = await round();
    assert.equal(f.found, 6);
    await p.evaluate(() => document.querySelector('.seed[data-id=peanut]').scrollIntoView());
    await p.tap('.seed[data-id=peanut]');
    await round();
    assert.ok(await p.evaluate(() => G.state.farm.bed.filter((b) => b && b.id === 'peanut').length) > 60);
    f = await round();
    assert.ok(f.peanut > 60, `花生收了 ${f.peanut} 格`);
    f = await grow(7);
    assert.ok(f.total - f.rope >= 300);
    f = await grow(8);
    assert.ok(f.total - f.rope >= 800);
    if (f.found < 8) f = await round();
    assert.deepEqual([f.found, await p.evaluate(() => G.state.farm.land.every((n) => !n))], [8, true], '八样都挖着，地都清出来了');
  }
  told.field = knots.field = eight.field = true;
  return { '老存档开到八垄': eight, '老周的八个结': knots, '地东头的菜王赛': fair, '她的地：老周说的': told, '地里来摘菜的客人': pickers, '地里的种子栏': seeds, '地里手指划着走': sweep, '地里一趟干完': errand, '地里敲石头拔大个头': strike, '农事本': book, '地里夜里有动静': night, '船上买种子': trade, '田头换东西': barter, '地里来麻雀': birds, '麻雀来了农人赶': shooed, '缺料去地里收': fetch };
};
