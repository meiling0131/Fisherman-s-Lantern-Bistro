'use strict';
// 触屏：温泉馆——盖好了给门头起名字，开张；温婆婆头一回来，一步一步教；手指按着闸门兑水、撒草药、捞蛋；烫着了跳起来；换一口池子；
// 请了汤倌的，横幅上看几位，收摊飘来一张条子，点门头看账、看夜客簿；清早去看昨晚谁来过；自己下去泡。
module.exports = ({ assert, WIDE, TALL, forward, settle, onScreen, says, layout }) => {
  const FLAT = WIDE > TALL && TALL <= 520;                   // 手机横着拿：四个按钮在右边，不用给这一条让地方

  /** 盖好温泉馆的村子：别的杂事都不来抢按钮。o：lv 几级、clock、name 空着就是还没起名字、hands 几位汤倌、po 温婆婆来过没有、home 他回来了没有、day。 */
  const yard = (p, o) => p.evaluate((q) => {
    const s = G.state;
    if (G.Home.inside) G.Home.leave();
    Object.assign(s, { day: q.day || 22, clock: q.clock || 13, coins: 50000, wood: 300, stone: 300, draws: 99, lots: 0 });
    Object.assign(s.tale, { from: 7, read: 9, home: q.home || 0 });
    s.flags.wished = s.flags.boat = true; s.flags.told = s.day; s.wear.seen = 1; s.quest.index = 99; s.gate.free = s.side.free = 1;
    s.daily = G.newDaily(s.day); s.daily.event.st = 'off'; s.daily.book.pick = 0; s.daily.weather = '晴天';
    Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, boat: 1 });
    G.Side.due = () => ''; G.Side.visitor = G.Tale.visitor = () => null; G.Booking.offer = () => []; G.Farm.prowls = () => false; G.Restaurant.arrivalRate = () => 0; G.Quests.now = () => null;
    for (const id of G.RECIPE_ORDER) if (G.RECIPES[id].term) s.dishes[id] = 1;
    s.buildings.restaurant = 5; s.buildings.house1 = 3; s.buildings.bath = q.lv;
    G.Residents.sync(s);
    for (let i = 0; i < (q.hands || 0); i++) G.Residents.assign(s, s.residents[i].id, 'bather');
    Object.assign(s.bath, { name: q.name == null ? '听雪汤' : q.name, day: q.name === '' ? 0 : 12 }); s.bath.met = q.po === 0 ? {} : { po: s.day - 2 };
    G.map = G.Map.build(s);
    G.bus.emit('map:changed', {});
    G.Bath.init(s);
    G.UI.refresh();
  }, o);
  const stand = async (p, x, y) => { await p.evaluate(([a, b]) => { G.Actor.place(G.player, a, b); }, [x, y]); await settle(p); };
  /** 直接坐进第 i 口池子里一位，哪儿不舒坦自己定。返回他的编号。 */
  const seat = (p, i, n, ail) => p.evaluate(([i, n, ail]) => {
    const B = G.Bath, q = B.tubs[i], [lo, hi] = B.AILS[ail].at, id = 100 + B.guests.length;
    const g = { id, seed: 7 + id, room: -1, who: '', k: 0, party: 0, size: 1, town: '', from: { x: 17, y: 20 }, actor: G.Actor.create('customer', 0, 0), st: 'soak', tub: q, seat: n, ail, lo, hi, t: 0, warm: 0, cure: 0, egg: 0, tries: 0, flowers: 0, waited: 0, soaked: 0, done: 0 };
    B.sit(g.actor, q, n); B.guests.push(g); G.bus.emit('bath:in', { guest: g, x: g.actor.x, y: g.actor.y });
    return id;
  }, [i, n, ail]);
  const guest = (p, id) => p.evaluate((n) => { const g = G.Bath.guests.find((o) => o.id === n || o.who === n); return g && { st: g.st, warm: g.warm, cure: g.cure, egg: g.egg, tries: g.tries, flowers: g.flowers, tub: g.tub && g.tub.i }; }, id);
  const tub = (p, i) => p.evaluate((n) => { const { t, v, herb, hold } = G.Bath.tubs[n]; return { t, v, herb, hold }; }, i);
  const nobody = (p) => p.evaluate(() => { G.Bath.expect = () => 0; G.Bath.init(G.state); });      // 别的客人先不来
  /** 闸门上从左到右 k（0–1）那一点。 */
  const valve = (p, k) => p.evaluate((q) => { const r = document.querySelector('.bt-valve').getBoundingClientRect(); return { x: r.left + r.width * q, y: r.top + r.height * 0.6 }; }, k);
  /** 按住闸门，直到水温到了 cond。 */
  async function pour({ p, touch }, k, cond) {
    const a = await valve(p, k);
    await touch('touchStart', a.x, a.y);
    await p.waitForFunction(cond, null, { polling: 'raf' });
    await touch('touchEnd');
  }
  const line = (p) => p.textContent('.bt-who .bt-say span');
  const small = (p, sel) => p.evaluate((q) => [...document.querySelectorAll(q)].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.width < 40 || r.height < 40); }).map((b) => b.className + b.textContent), sel);

  async function naming({ p, touch }) {
    await yard(p, { lv: 1, clock: 13, name: '', po: 0 });
    await stand(p, 13, 19);
    // 大按钮带着走到门口，自己弹出来问名字
    await says(p, '去起个名字');
    await p.waitForSelector('.bt-name');
    await p.waitForTimeout(300);                                                         // 等它弹完再量
    assert.equal(await p.evaluate(() => document.querySelectorAll('.bt-name [data-name]').length), 5);
    assert.deepEqual(await small(p, '.bt-name button, .bt-name input'), []);
    await p.tap('.bt-name [data-name=打烊汤]');
    assert.equal(await p.textContent('.bt-gate b'), '打烊汤', '匾上跟着变');
    await p.tap('.bt-name input');
    await p.fill('.bt-name input', ' 泡 一<b>泡就走啦 ');
    assert.equal(await p.textContent('.bt-gate b'), '泡一b泡就走', '空白、尖括号去掉，最多六个字');
    await p.fill('.bt-name input', '泡一泡');
    assert.equal(await p.textContent('.bt-name [data-a=ok]'), '挂上「泡一泡」');
    await p.waitForTimeout(120);
    await p.tap('.bt-name [data-a=ok]');
    await p.waitForFunction(() => !G.Panels.isOpen());
    assert.deepEqual(await p.evaluate(() => [G.state.bath.name, G.state.bath.day]), ['泡一泡', 22]);
    await p.waitForFunction(() => { const e = document.querySelector('.bath-plate'); return e && !e.hidden && e.textContent === '泡一泡'; });
    assert.ok((await p.textContent('.toasts')).includes('下午 2 点开汤'));

    // 两点到了，温婆婆头一个来：她在院子里，婆婆才下水
    await p.evaluate(() => { G.state.clock = 14; });
    await stand(p, 4, 15);
    await forward(p, () => G.Bath.guests.some((g) => g.who === 'po' && g.st === 'soak'), 60);
    await p.waitForFunction(() => document.querySelector('.bt').dataset.teach === 'water');
    assert.equal(await p.isVisible('.btn.bag'), FLAT, '底下那排按钮让开');
    assert.deepEqual(await small(p, '.bt-valve, .bt-herb, .bt-egg'), []);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    assert.match(await p.textContent('.bt-who .bt-say b'), /温婆婆/);
    // 先看水：凉了，按住热的那一边，推进绿格子里
    assert.match(await line(p), /凉了|膝盖/);
    await pour({ p, touch }, 0.9, () => G.Bath.tubs[0].t > 42);
    assert.equal((await tub(p, 0)).v, 0, '松了手，闸门自己关上');
    assert.equal(await p.getAttribute('.bt-valve', 'data-now'), 'fit');
    // 水好了，问哪包管腰腿：先拿错一包，再拿对
    await p.waitForFunction(() => document.querySelector('.bt').dataset.teach === 'herb');
    await p.tap('.bt-herb[data-id=mint]');
    await p.waitForFunction(() => G.Bath.guests[0].tries === 1);
    await p.waitForFunction(() => /这包不管腿/.test(document.querySelector('.bt-who .bt-say span').textContent));
    await p.tap('.bt-herb[data-id=mugwort]');
    await p.waitForFunction(() => G.Bath.guests[0].cure > 0);
    assert.equal((await tub(p, 0)).herb, 'mugwort');
    // 放一篮蛋，冒了金光再捞
    await p.waitForFunction(() => document.querySelector('.bt').dataset.teach === 'egg');
    await p.tap('.bt-egg');
    assert.equal(await p.evaluate(() => G.Bath.doneness()), 'raw');
    await p.waitForTimeout(700);
    await forward(p, () => G.Bath.doneness() === 'soft', 20);
    await p.waitForFunction(() => document.querySelector('.bt-egg').classList.contains('soft'));
    await p.tap('.bt-egg', { force: true });                                             // 它一跳一跳地招手
    assert.equal((await guest(p, 'po')).egg, 1);
    // 三朵都开了：付了钱，回去
    const had = await p.evaluate(() => { G.Bath.tubs[0].t = 42.5; return G.state.coins; });
    await forward(p, () => !G.Bath.guests.some((g) => g.who === 'po' && g.st !== 'gone'), 40);
    const end = await p.evaluate(() => ({ coins: G.state.coins, met: G.state.bath.met.po, three: G.state.bath.three }));
    assert.ok(end.coins > had && end.met === 22 && end.three === 1, JSON.stringify(end));
  }

  async function host({ p, touch, fingers }) {
    await yard(p, { lv: 4, clock: 14.3 });
    await nobody(p);
    await stand(p, 4, 15);
    await p.waitForSelector('.bt:not([hidden])');
    const a = await seat(p, 0, 0, 'cold'), b = await seat(p, 3, 0, 'fire'), c = await seat(p, 3, 1, 'fire');
    await p.waitForFunction(() => document.querySelectorAll('.bt-face').length === 1 && !document.querySelector('.bt-next').hidden);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    assert.deepEqual(await small(p, '.bt-valve, .bt-herb, .bt-egg, .bt-next, .bt-face'), []);
    assert.ok((await line(p)).length > 5, '条上写着他说的话');

    // 左手推着摇杆（往池子那边推，挡着，人不走开），右手照样按得动闸门
    await stand(p, 3, 15);
    const v = await valve(p, 0.9), k = await p.evaluate(() => { const r = document.querySelector('.stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await fingers('touchStart', [[0, k.x, k.y]]);
    await fingers('touchMove', [[0, k.x - 30, k.y]]);
    await p.waitForFunction(() => !!G.player.steer);
    await fingers('touchStart', [[0, k.x - 30, k.y], [1, v.x, v.y]]);
    const t0 = (await tub(p, 0)).t;
    await p.waitForFunction((t) => G.Bath.tubs[0].t > t + 0.6, t0);
    await touch('touchEnd');
    await p.waitForFunction(() => !G.player.steer);
    await stand(p, 4, 15);
    await p.evaluate(() => G.Bath.look(0));

    // 推过了头：烫得跳起来；兑凉水，自己又坐回去
    await pour({ p, touch }, 0.97, () => G.Bath.guests[0].st === 'hot');
    await p.waitForFunction(() => /[烫热熟凉饺锅]/.test(document.querySelector('.bt-who .bt-say span').textContent));
    await pour({ p, touch }, 0.03, () => G.Bath.tubs[0].t < 44.5);
    await forward(p, () => G.Bath.guests[0].st === 'soak', 5);
    // 对症的药一撒，水变了色，开一朵；草药在天上飞的时候，再点一包不算
    await p.tap('.bt-herb[data-id=ginger]');
    await p.waitForFunction((id) => G.Bath.guests.find((g) => g.id === id).cure === 1, a);
    assert.equal(await p.evaluate(() => G.Bath.tubs[0].herb), 'ginger');
    await forward(p, () => G.Bath.guests[0].warm >= 1, 20);
    assert.equal((await guest(p, a)).flowers, 2);

    // 换到大池那几位：一个按钮就过去，她自己小跑到池边
    await p.tap('.bt-next');
    await p.waitForFunction(() => G.Bath.sel === 3 && document.querySelectorAll('.bt-face').length === 2);
    await p.tap('.bt-herb[data-id=leaf]');
    await p.waitForFunction((id) => G.Bath.guests.find((g) => g.id === id).cure === 1, b);
    assert.equal((await guest(p, c)).cure, 1, '同一口里两位都对症，一包就够');
    await forward(p, () => G.dist(G.player.x, G.player.y, 4 * 16 + 8, 13 * 16 + 8) < 16, 8);

    // 蛋煮老了也能捞，就是不香
    await p.evaluate(() => { for (const g of G.Bath.guests) { g.warm = 0; g.hi = 48; g.lo = 47; } });      // 水先不对，免得等蛋的工夫泡透了走人
    await p.tap('.bt-egg');
    await p.waitForTimeout(700);
    await forward(p, () => G.Bath.doneness() === 'hard', 30);
    await p.waitForFunction(() => document.querySelector('.bt-egg').classList.contains('hard'));
    await p.tap('.bt-egg');
    assert.equal(await p.evaluate(() => G.Bath.basket), null);
    assert.equal((await guest(p, b)).egg, 0.3);

    // 走出院子，这一条收起来，底下的按钮回来
    await stand(p, 12, 19);
    await p.waitForFunction(() => document.querySelector('.bt').hidden);
    assert.equal(await p.isVisible('.btn.bag'), true);
  }

  async function crew({ p }) {
    await yard(p, { lv: 4, clock: 13.95, hands: 2 });
    await stand(p, 20, 19);
    // 两点一到自己开汤：横幅上看几位；请了人，大按钮不催
    await forward(p, () => G.state.daily.bath.got[0].n >= 3, 60);
    await p.waitForFunction(() => /听雪汤来了 \d+ 位/.test(document.querySelector('.ev.bath').textContent));
    await p.waitForTimeout(400);
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    // 收摊：条子自己飘过来，点开是往日的那些
    await forward(p, () => G.state.bath.slip.length === 1, 130);
    await p.waitForSelector('.bt-note');
    assert.match(await p.textContent('.bt-note'), /听雪汤 · 下午.*来了 \d+ 位，舒坦 \d+ 位/s);
    await p.tap('.bt-note');
    await p.waitForSelector('.bt-slips .bt-paper');
    assert.equal(await p.evaluate(() => document.querySelectorAll('.bt-slips .bt-paper').length), 1);
    await p.tap('.bt-sheet [data-id=night]');
    assert.equal(await p.evaluate(() => document.querySelectorAll('.bt-beast.none').length), 8, '一位都还没见过');
    await p.tap('.bt-sheet [data-id=today]');
    assert.match(await p.textContent('.bt-crew'), /看火候|学徒|熟手|师傅|\S/);
    assert.deepEqual(await small(p, '.bt-sheet .act'), []);
    // 换块匾
    await p.tap('.bt-sheet [data-a=rename]');
    await p.waitForSelector('.bt-name');
    await p.tap('.bt-name [data-name=半日闲]');
    await p.waitForTimeout(550);
    await p.tap('.bt-name [data-a=ok]');
    await p.waitForFunction(() => document.querySelector('.sheet .title').textContent === '半日闲');
    await p.tap('.sheet .x');
    // 走到门头底下点它，也是这一块
    await stand(p, 9, 18);
    const at = await onScreen(p, 4.5 * 16, 15.4 * 16);
    await p.touchscreen.tap(at.x, at.y);
    await forward(p, () => G.Panels.current() === 'bath', 10);
    await p.tap('.sheet .x');
    // 建造里也看得见，日程上写着两场
    await p.evaluate(() => G.Panels.open('build', { id: 'bath' }));
    assert.match(await p.textContent('.row.focus'), /半日闲|温泉馆/);
    await p.evaluate(() => G.Panels.open('plan'));
    assert.equal(await p.evaluate(() => [...document.querySelectorAll('.when')].filter((e) => /半日闲开汤/.test(e.textContent)).length), 2);
    await p.tap('.sheet .x');
  }

  async function night({ p }) {
    await yard(p, { lv: 2, clock: 7.8 });
    await stand(p, 20, 19);
    await p.evaluate(() => { G.state.bath.left = 'hedgehog'; });
    // 清早池边有脚印：大按钮带过去，捡起来，头一回见的停下来看一眼
    const had = await p.evaluate(() => G.state.inv.persimmon || 0);
    await says(p, '池边有脚印');
    await forward(p, () => G.Panels.current() === 'bathguest', 20);
    assert.equal(await p.evaluate(() => G.state.inv.persimmon), had + 2);
    assert.match(await p.textContent('.bt-guest'), /刺猬/);
    await p.waitForTimeout(550);
    await p.tap('.bt-guest [data-a=ok]');
    await p.waitForFunction(() => !G.Panels.isOpen());

    // 歇业的时候自己下去泡：动作键就写着；泡透了起来
    await p.evaluate(() => { G.state.clock = 18; });
    await stand(p, 3, 14);
    await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '泡一会儿');
    await p.tap('.act-key');
    await p.waitForFunction(() => !!G.Bath.bathing && !document.querySelector('.bt-own').hidden);
    assert.ok((await p.textContent('.bt-own .bt-say span')).length > 3, '心里有句话');
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    await forward(p, () => G.state.bath.dip === G.state.day, 20);
    await p.waitForFunction(() => document.querySelector('.bt-own').classList.contains('done'));
    await p.tap('.bt-own .act');
    await p.waitForFunction(() => !G.Bath.bathing && document.querySelector('.bt').hidden);
  }

  return { '温泉馆：起名开张，温婆婆教一遍': naming, '温泉馆：兑水撒药捞蛋': host, '温泉馆：汤倌开着，收摊有条子': crew, '温泉馆：昨晚谁来过，自己泡': night };
};
