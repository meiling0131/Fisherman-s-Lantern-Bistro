'use strict';
// 可选的 Chrome 触摸回归测试。运行前在仓库根目录 npm install --no-save playwright-core
// 分成互不相干的几段，各开一个页面同时跑。只跑某一段：node tests/touch.cjs 馋猫
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFileSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');
const { stamp } = require('../server');

const PAGE = pathToFileURL(resolve(__dirname, '../index.html')).href;
const LATE = [...readFileSync(resolve(__dirname, '../index.html'), 'utf8').matchAll(/<script type="late" src="([^"]+)"/g)].map((m) => m[1]);      // 外镇的画，开了局才下载
const [WIDE, TALL] = (process.env.TOUCH_SIZE || '390x844').split('x').map(Number);      // 换成平板的大小跑：TOUCH_SIZE=1180x710 node tests/touch.cjs 大集
const PHONE = { viewport: { width: WIDE, height: TALL }, isMobile: true, hasTouch: true };

/** 屏幕上的零件有没有互相压住、有没有跑出屏幕（在页面里执行）。 */
function layout() {
  const names = ['.time', '.door-chip', '.stars', '.gear', '.lots', '.coin', '.wood', '.stone', '.res.fish', '.tickets', '.quest', '.route', '.ev.day', '.ev.trip', '.ev.glow', '.ev.run', '.ev.book', '.ev.bath', '.ev.hawk', '.ev.feast', '.ev.farm', '.lamp-art', '.combo b', '.service', '.btn.open', '.btn.build', '.btn.people', '.btn.bag', '.seeds', '.bt', '.stick', '.act-key', '.deco-in', '.view-turn'];
  const seen = [];
  for (const e of document.querySelectorAll('#hud .bump')) e.classList.remove('bump');      // 数字一变，那格会放大跳一下；量的是跳完以后
  for (const n of names) {
    const el = document.querySelector('#hud ' + n), r = el && el.getBoundingClientRect();
    if (r && r.width > 1 && getComputedStyle(el).visibility !== 'hidden') seen.push([n, r]);
  }
  const bad = [];
  seen.forEach(([n, a], i) => {
    if (a.left < -1 || a.top < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) bad.push(n + ' 出了屏幕');
    for (const [m, b] of seen.slice(i + 1)) {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) bad.push(n + ' 压住 ' + m);
    }
  });
  return { bad, count: seen.length };
}

const skip = (p) => p.tap('.scene:not(.out) [data-a=skip]');

/**
 * 新开一局。indoors 是停在早上醒来的小屋里，默认出了门；opening 是停在开场画面。
 * 返回 { p 页面, touch 发一个触摸事件, close 确认没报错再关掉 }。
 */
async function open(browser, { indoors, opening, field }) {
  const p = await browser.newPage(PHONE);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_(FAILED|INTERNET_DISCONNECTED|NAME_NOT_RESOLVED)|firebase-bridge/.test(m.text())) errors.push(m.text()); });      // 字体要联网，登录用的那份只有部署的地方才有，取不到不算错
  await p.goto(PAGE);
  p.setDefaultTimeout(+process.env.TOUCH_WAIT || 20000);      // 写新段子时调短些，错了马上知道
  await p.tap('[data-a=start]');
  assert.equal(await p.evaluate(() => G.Scenes.on()), true, '新的一局先放开场');
  await p.waitForFunction(() => G.LATE && !G.LATE.length);      // 外镇的画晚一步才到
  if (!opening) {
    await skip(p);
    assert.equal(await p.evaluate(() => G.Home.inside), true, '该在小屋里醒来');
  }
  if (!opening && !indoors) await p.evaluate(() => G.Home.leave());
  if (!field) await p.evaluate(() => { for (const a of G.Side.ARCS) if (a.free && a.id !== 'sea') a.when = () => false; });      // 种地、各处外镇那几条支线到了日子自己冒出来，别的段落里先收着
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: x == null ? [] : [{x,y}],
  });
  /** 好几根手指：type 之后屏幕上按着哪些，[[编号, x, y], …]。 */
  const fingers = (type, list) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([id, x, y]) => ({ id, x, y })) });
  const close = async () => { assert.deepEqual(errors, []); await p.close(); };
  return { p, touch, fingers, close };
}

/** 没有操作要测、只是在等（走路、吃饭）的时候，让世界快进，直到 cond 成立。 */
async function forward(p, cond, seconds = 60) {
  const ok = await p.evaluate(`(() => { const ok = ${cond}; for (let t = 0; t < ${seconds} && !ok(); t += 1 / 60) G.Sim.update(1 / 60); return ok(); })()`);
  assert.ok(ok, `等了 ${seconds} 秒也没等到：${cond}`);
}

/** 等镜头停稳：把主角挪了地方以后，屏幕上的位置要过一两帧才算数。连着四帧没动就算稳了。 */
const settle = async (p) => {
  await p.evaluate(() => { window.lastCam = null; window.still = 0; });
  await p.waitForFunction(() => {
    const a = G.Render.toWorld(0, 0), b = window.lastCam;
    window.lastCam = a;
    window.still = b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 0.01 ? window.still + 1 : 0;
    return window.still > 3;
  }, null, { polling: 'raf' });
};

/** 世界里的一点现在在屏幕上哪里。 */
const onScreen = (p, x, y) => p.evaluate(([wx, wy]) => {
  const a = G.Render.toWorld(0, 0), b = G.Render.toWorld(100, 100);
  return { x: (wx - a.x) / (b.x - a.x) * 100, y: (wy - a.y) / (b.y - a.y) * 100 };
}, [x, y]);
/** 大按钮上写着什么；says 等它写上这几个字再点。 */
const says = async (p, text) => {
  await p.waitForFunction((t) => { const b = document.querySelector('.service'); return !b.hidden && b.textContent.includes(t); }, text, { timeout: 8000 })
    .catch(async () => { throw new Error(`大按钮该写着「${text}」，写的却是「${await p.evaluate(() => { const b = document.querySelector('.service'); return b.hidden ? '' : b.textContent; })}」`); });
  await p.tap('.service');
};

/** 各种按法：点一下、按久一点再松、按住拖走。 */
async function presses({ p, touch }) {
  let at;
  for (const ms of [80, 320, 550]) {
    await p.evaluate(() => {
      if (G.Home.inside) G.Home.leave();
      const o = G.map.objects.find((q) => q.act === 'sign'), t = G.Map.standTile(G.map, o, G.player.x, G.player.y);
      G.Actor.place(G.player, t.x, t.y);
    });
    await settle(p);
    at = await p.evaluate(() => { const o = G.map.objects.find((q) => q.act === 'sign'); return { x: (o.x + 0.5) * 16, y: (o.y + 0.3) * 16 }; });
    at = await onScreen(p, at.x, at.y);
    await touch('touchStart', at.x, at.y);
    await p.waitForTimeout(ms);
    await touch('touchEnd');
    await forward(p, () => G.state.open, 10);
    await p.evaluate(() => G.Main.begin());
    await skip(p);
    await p.waitForTimeout(250);
  }
  // 关掉摇杆：按住拖着走，松手走到手指那儿
  await p.evaluate(() => { G.Home.leave(); G.state.settings.stick = 'off'; G.UI.refresh(); });
  await settle(p);
  assert.equal(await p.isVisible('.stick'), false);
  await touch('touchStart', 98, 383);
  await touch('touchMove', 180, 500);
  await touch('touchEnd');
  assert.equal(await p.evaluate(() => G.player.intent?.type), 'move');
}

/** 摇杆走路、边走边点按钮、拖着看别处、双指缩放、动作键。 */
async function stick({ p, touch, fingers }) {
  const X = (x) => Math.round((x * WIDE) / 390);                                // 右半边的坐标跟着屏幕宽度走
  const low = Math.min(420, TALL - 60), top = Math.min(300, TALL - 300);        // 推摇杆、拖画面从多高的地方下手：横屏手机只有 390 高
  const me = () => p.evaluate(() => ({ x: G.player.x, y: G.player.y, steer: G.player.steer, moving: G.player.moving }));
  const mid = (sel) => p.evaluate((q) => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const start = async () => { await p.evaluate(() => { G.Actor.place(G.player, 24, 22); }); await settle(p); };
  await p.evaluate(() => { G.Restaurant.arrivalRate = () => 0; G.state.draws = 99; });
  await start();

  // 左半边随便哪儿按下去一推，就是摇杆
  let a = await me();
  await touch('touchStart', 100, low);
  await touch('touchMove', 150, low);
  await p.waitForFunction((x) => G.player.x > x + 24, a.x);
  assert.ok((await me()).steer.x > 0.9, '推到底是全速');
  assert.equal(await p.evaluate(() => document.querySelector('.stick').classList.contains('on')), true);
  // 推着的时候，右手点背包
  const bag = await mid('.btn.bag');
  await fingers('touchStart', [[0, 150, low], [1, bag.x, bag.y]]);
  await touch('touchEnd');
  assert.equal(await p.evaluate(() => G.Panels.current()), 'bag', '左手推着摇杆，右手点按钮没反应');
  await p.waitForTimeout(700);
  assert.equal(await p.evaluate(() => G.Panels.current()), 'bag', '开了又被多出来的一下关掉');
  await p.tap('.sheet .x');
  await p.waitForFunction(() => !G.player.steer && !G.player.moving && !document.querySelector('.stick').classList.contains('on'));

  // 手指直接按在底座的左边，不用拖就往左走
  await start();
  a = await me();
  const base = await mid('.stick');
  await touch('touchStart', base.x - 34, base.y);
  await p.waitForFunction((x) => G.player.x < x - 12, a.x);
  await touch('touchEnd');

  // 右半边拖：看别处；看远了动作键变成「回到身边」
  await start();
  await touch('touchStart', X(330), top);
  for (let y = top; y <= top + 180; y += 30) await touch('touchMove', X(330), y);
  await touch('touchEnd');
  const tiles = (px) => p.evaluate((n) => (G.Render.toWorld(0, n).y - G.Render.toWorld(0, 0).y) / 16, px);      // 屏幕上这么长是几格
  assert.ok(await p.evaluate(() => G.Render.away()) > 0.8 * await tiles(180), '拖了画面没动');
  assert.equal((await me()).steer, null);
  await touch('touchStart', X(330), top);
  for (let y = top; y <= top + 180; y += 30) await touch('touchMove', X(330), y);
  await touch('touchEnd');
  await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '回到身边');
  await p.tap('.act-key');
  await p.waitForFunction(() => G.Render.away() < 0.1);
  // 边走边看：右手拖着，左手推着走，镜头不抢；松开右手才跟回来
  await fingers('touchStart', [[0, 100, low]]);
  await fingers('touchMove', [[0, 100, low + 45]]);
  await p.waitForFunction(() => !!G.player.steer);
  await fingers('touchStart', [[0, 100, low + 45], [1, X(330), top]]);
  for (let x = 330; x >= 210; x -= 30) await fingers('touchMove', [[0, 100, low + 45], [1, X(330) - 330 + x, top]]);
  assert.ok(await p.evaluate(() => G.Render.away()) > 0.6 * await tiles(120), '边走边看，画面没动');
  await touch('touchEnd');

  // 两根手指张开：放大
  await p.waitForFunction(() => !G.player.steer);
  await fingers('touchStart', [[0, X(250), top]]);
  await fingers('touchStart', [[0, X(250), top], [1, X(250) + 50, top]]);
  await fingers('touchMove', [[0, X(250) - 15, top], [1, X(250) + 65, top]]);
  await fingers('touchMove', [[0, X(250) - 30, top], [1, X(250) + 80, top]]);
  assert.equal(await p.evaluate(() => G.state.settings.zoom), 1.6);
  await touch('touchEnd');
  assert.equal(await p.evaluate(() => G.Panels.isOpen()), false, '捏完了不算点一下');
  await p.evaluate(() => { G.Render.zoom(1); });

  // 动作键：站在树边，按一下就砍到倒
  await p.evaluate(() => {
    const t = G.map.objects.filter((q) => q.act === 'tree' && q.x > 24).map((q) => G.Map.standTile(G.map, q, G.player.x, G.player.y)).find(Boolean);      // 离河远的那片，不会先叉着鱼
    G.state.wood = 0;
    G.Actor.place(G.player, t.x, t.y);
  });
  await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '砍树');
  await p.tap('.act-key');
  await forward(p, () => !G.player.intent, 10);
  assert.ok(await p.evaluate(() => G.state.wood) >= 2, '按了动作键没砍着树');

  // 换到右边：摇杆去右下角，左右两半跟着换
  await p.evaluate(() => { G.state.settings.stick = 'right'; G.UI.refresh(); });
  await start();
  assert.ok((await mid('.stick')).x > WIDE / 2 && (await mid('.act-key')).x < WIDE / 2, '没有左右对调');
  a = await me();
  await touch('touchStart', X(300), low);
  await touch('touchMove', X(300) - 50, low);
  await p.waitForFunction((x) => G.player.x < x - 20, a.x);
  await touch('touchEnd');
}

/** 掌勺：煎炸看指针扫进金色点两下，颠锅跟着拍子点四下，炖汤按住松开；直接端给点它的客人。 */
async function wok({ p, touch }) {
  await p.tap('.wok [data-a=go]');
  const at = await p.evaluate(() => { const r = document.querySelector('.wok-view').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const style = await p.evaluate(() => G.Arcade.current().g.style), stew = style === 'stew';
  for (let i = 0; style === 'toss' && i < 4; i++) {
    await p.waitForFunction((n) => { const j = G.Arcade.current(), g = j.g; return j.phase !== 'play' || g.marks.length > n || (g.marks.length === n && g.beats[n] - g.t < 0.06); }, i, { polling: 'raf' });
    await touch('touchStart', at.x, at.y);
    await touch('touchEnd');
  }
  for (let i = 0; style === 'heat' && i < 2; i++) {
    await p.waitForFunction((n) => { const j = G.Arcade.current(), g = j.g; return j.phase !== 'play' || (g.marks.length === n && g.rest <= 0 && Math.abs(g.u - g.center) < g.gold * 0.7); }, i, { polling: 'raf' });
    await touch('touchStart', at.x, at.y);
    await touch('touchEnd');
  }
  let down = false;
  for (let i = 0; stew && i < 900; i++) {                                    // 炖汤：火候低了按住，高了松手
    const low = await p.evaluate(() => { const j = G.Arcade.current(), g = j.g; return j.phase === 'play' ? g.v + g.vel * 0.2 < g.center : null; });
    if (low === null) break;
    if (low !== down) { down = low; await touch(low ? 'touchStart' : 'touchEnd', at.x, at.y); }
    await p.waitForTimeout(12);
  }
  if (down) await touch('touchEnd');
  await p.waitForSelector('.wok.at-done');
  assert.ok(await p.evaluate(() => { const g = G.Arcade.current().g; return g.frac > 0.3 || g.marks.some((m) => m > 0); }), '掌勺没点中');
  await p.waitForTimeout(500);
}

/** 从屋里醒来走到首单：看信、出门、抓鱼、开门、照单掌勺、端菜、抽锦囊。 */
async function firstOrder({ p, touch }) {
  await says(p, '桌上的信');
  await forward(p, () => G.Panels.isOpen());
  await p.waitForTimeout(700);                                              // 刚弹出来的半秒点不动
  await p.locator('.letter-sheet [data-a=reply]').first().tap();
  assert.equal(await p.evaluate(() => G.state.tale.read), 1);
  await says(p, '出门');
  await forward(p, () => !G.Home.inside);
  await p.tap('.route');
  await forward(p, () => G.state.quest.done);
  await p.tap('.quest.done');
  for (let i = 0; i < 10 && !await p.isVisible('.quest.done'); i++) {
    await p.tap('.route');
    await forward(p, () => !G.player.intent);
    await p.waitForTimeout(650);
  }
  await p.tap('.quest.done');
  await p.tap('.route');                                                   // 箭头指着招牌：走过去开门
  await forward(p, () => G.state.open);
  await forward(p, () => G.customers.some((c) => c.want));                 // 客人先开口
  const want = await p.evaluate(() => G.customers.find((c) => c.want).want);
  await p.tap('.slip');                                                    // 点单子：走到灶台，直接就是这一道
  await forward(p, () => G.Panels.isOpen());
  await p.waitForSelector('.wok [data-a=go]');
  assert.equal(await p.evaluate(() => G.Arcade.current().id), want);
  const clock = await p.evaluate(() => G.state.clock);
  await wok({ p, touch });
  assert.equal(await p.evaluate(() => G.state.clock), clock, '掌勺的时候外面停着');
  assert.ok(await p.evaluate((id) => G.customers.some((c) => c.order === id), want), '出了锅就归点它的人');
  await p.tap('.wok [data-a=serve]');                                      // 端上去：不用再去找是哪桌
  await forward(p, () => G.state.stats.served === 1);
  // 首单之后，等没有客人要招呼了，锦囊自己弹出来，三张里选一张
  await p.evaluate(() => { G.state.open = false; });
  await forward(p, () => !G.customers.length, 400);
  await p.waitForSelector('.pick-sheet .pick');
  await p.waitForTimeout(600);
  await p.locator('.pick').first().tap();
  assert.equal(await p.evaluate(() => Object.keys(G.state.perks).length), 1);
  assert.equal(await p.evaluate(() => G.Panels.isOpen()), false);
}

/** 拉大鱼：按住拉，它发力就松手。先看看每一种大个头都画得出来（螃蟹不是鱼的样子，画法不同）。 */
async function bigFish({ p, touch }) {
  const broken = await p.evaluate(() => Object.keys(G.FISH).filter((sp) => {
    G.Fight.begin(G.Fishing.add(sp, G.player.x - 14, G.player.y + 2, { big: true }), { hand: true }, () => {});
    try { G.Render.draw(1 / 60); return false; } catch (e) { return true; } finally { G.Fight.reset(); G.fish.pop(); }
  }));
  assert.deepEqual(broken, [], '这些大个头一拉画面就报错');
  await p.evaluate(() => {
    const spot = G.map.spots.fisherRiver[1];
    G.Actor.place(G.player, spot.x, spot.y);
    const f = G.Fishing.add('crucian', G.player.x - 14, G.player.y + 2, { big: true });
    window.tugWon = null;
    G.Fight.begin(f, { hand: true }, (win) => { window.tugWon = win; });
  });
  await p.waitForSelector('.tug');
  let down = false;
  for (let i = 0; i < 1500; i++) {
    const phase = await p.evaluate(() => (G.Fight.cur ? (G.Fight.cur.begun ? G.Fight.cur.phase : 'wait') : 'over'));
    if (phase === 'over') break;
    const want = phase !== 'surge' && phase !== 'warn';
    if (want !== down) { await touch(want ? 'touchStart' : 'touchEnd', 200, 300); down = want; }
    await p.waitForTimeout(16);
  }
  if (down) await touch('touchEnd');
  assert.equal(await p.evaluate(() => window.tugWon), true, '大鱼跑了');
  await p.waitForFunction(() => !document.querySelector('.tug'));
}

/** 馋猫蹲在出餐台边，身上还叠着一位等菜的客人：手指点下去点到的是猫。 */
async function thief({ p, touch }) {
  await p.evaluate(() => {
    G.Actor.place(G.player, 23, 15);
    G.state.dishes.grilled_fish = 9;
    G.state.clock = 13.6;
  });
  await forward(p, () => G.Events.cat && G.Events.cat.state === 'wait');
  await settle(p);
  const paw = await p.evaluate(() => {
    const cat = G.Events.cat;
    cat.t = 60;
    const c = G.Restaurant.spawn('traveler', { from: G.map.restaurant.door[0] });
    Object.assign(c, { state: 'wait', want: 'grilled_fish', order: 'grilled_fish', stage: 'ready', patience: 60, patienceMax: 60 });
    c.actor.path = null; c.actor.moving = false;
    c.actor.x = cat.actor.x - 6; c.actor.y = cat.actor.y;
    // 用 toWorld 反推猫在屏幕上的位置
    const a = G.Render.toWorld(0, 0), b = G.Render.toWorld(100, 100);
    return { x: (cat.actor.x - a.x) / (b.x - a.x) * 100, y: (cat.actor.y - 6 - a.y) / (b.y - a.y) * 100, both: !!G.Restaurant.pick(cat.actor.x, cat.actor.y - 6, true) };
  });
  assert.ok(paw.both, '测试没把客人和猫叠在一起');
  await touch('touchStart', paw.x, paw.y);
  await touch('touchEnd');
  await p.waitForSelector('.cat-pic');
  await p.waitForTimeout(400);
  await p.tap('[data-a=shoo]');
  await p.waitForFunction(() => G.Events.cat && G.Events.cat.state === 'leave');
}

/** 第二天在屋里醒来：手里有签就抽、挑一张订桌的条子、出门；顶上记着这一桌，点它就去凑缺的料。 */
async function morning({ p }) {
  await p.evaluate(() => {
    const s = G.state;
    s.stats.served = 9; s.draws = 99; s.flags.wished = true;
    G.Tale.read(s, 0);                                                     // 头一封信已经读过了
    G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close();
    s.inv = {}; s.wood = 0;
    G.Cards.add(s, 1, '过节');                                              // 签要挣，不是天天有
  });
  await says(p, '看看墙上的灯');                                             // 第 2 天还没看过心愿单，先指一回
  await forward(p, () => G.Panels.current() === 'hopes');
  await p.waitForTimeout(600);
  await p.tap('.sheet .x');
  await says(p, '看看桌上的条子');
  await p.waitForSelector('.pick.book');
  await p.waitForTimeout(700);
  assert.equal(await p.locator('.pick.book').count(), 2);
  await p.locator('.pick.book').first().tap();
  assert.equal(await p.evaluate(() => G.Booking.today(G.state).at), 12);
  await says(p, '抽一支签');
  await p.waitForSelector('.lots-sheet .pick');
  await p.waitForTimeout(700);
  await p.locator('.pick').first().tap();
  await p.tap('.lots-sheet [data-a=ok]');
  await says(p, '出门');
  await forward(p, () => !G.Home.inside);
  await p.waitForFunction(() => G.Talk.on(), null, { timeout: 9000 });      // 豆包在门口等着说话，听完再忙订桌的事
  await p.waitForTimeout(250);
  await p.tap('.talk-skip');
  await p.waitForSelector('.ev.book');
  assert.match(await p.locator('.ev.book').innerText(), /中午 12 点订桌/);
  const lack = await p.evaluate(() => G.Booking.lack(G.state));
  await p.tap('.ev.book');
  await forward(p, () => G.player.intent || G.state.stats.caughtToday > 0 || G.Panels.isOpen());
  assert.ok(lack, '料还没备，该说缺哪样');
}

/** 任务要去砍树：店开着、有得卖的时候不指路；有客人就只指店里的事，任务条让开；收了市再指，点了就去。 */
async function closeUp({ p }) {
  await p.evaluate(() => {
    const s = G.state;
    s.day = 2; s.daily.weather = '晴天'; s.clock = 12;
    s.stats.served = 9; s.draws = 99; s.flags.wished = true;
    s.quest = { index: G.QUESTS.findIndex((q) => q.id === 'wood12'), done: false };
    s.wood = 0; s.inv = { crucian: 9 };
    G.Actor.place(G.player, 23, 14);
    G.Restaurant.arrivalRate = () => 0;
    G.Restaurant.setOpen(s, true);
    G.UI.refresh();
  });
  assert.equal(await p.isVisible('.route'), false, '开着门，不指她出门');
  await p.evaluate(() => {
    const s = G.state;
    s.daily.boat = Object.assign(s.daily.boat, { gone: false, list: [{ kind: 'fish', sp: 'crucian', n: 2, needs: { crucian: 2 }, coins: 20, done: false, wood: 5 }] });
    s.flags.boat = true;
    G.UI.refresh();
  });
  await p.waitForFunction(() => document.querySelector('.service').textContent.includes('去交货'));
  await p.evaluate(() => { G.Restaurant.spawn('traveler', { from: G.map.restaurant.door[0], ask: 'grilled_fish' }); });
  await p.waitForFunction(() => document.querySelector('.service').hidden);                       // 客人进了门，出门的差事先不提
  await forward(p, () => G.customers.some((c) => c.want));
  await p.waitForSelector('.slip.todo');
  assert.equal(await p.isVisible('.quest'), false, '有单子的时候任务条让开');
  assert.equal(await p.evaluate(() => G.Sim.guide().obj.act), 'stove');
  await p.evaluate(() => { for (const c of G.customers) c.patience = 0.01; });
  await forward(p, () => !G.customers.length);
  await p.evaluate(() => { G.state.clock = 13.99; });
  await forward(p, () => !G.state.open);                                                          // 14 点自己收牌
  await p.waitForSelector('.route');
  await p.tap('.route');
  await forward(p, () => G.state.wood > 0);
}

/** 断货了：跟着按钮收鱼笼、去灶台、煮一大锅；再用手指直接点笼子收一回。 */
async function restock({ p, touch }) {
  await p.evaluate(() => {
    const s = G.state;
    s.trap.hauls = 1; s.quest.index = 3;                     // 任务停在「招待三位客人」，不来抢大按钮
    s.trap.fish = { crucian: 5, shrimp: 5 };
    s.clock = 11.5; s.open = true;
    G.Restaurant.arrivalRate = () => 0;
    G.Actor.place(G.player, 24, 14);
    G.UI.refresh();
  });
  await says(p, '料用完了 · 收鱼笼');
  await forward(p, () => G.state.trap.hauls === 2);
  assert.deepEqual(await p.evaluate(() => [G.state.inv.crucian, G.state.inv.shrimp]), [5, 5]);
  await p.waitForFunction(() => document.querySelector('.service').hidden);                       // 有料了，按钮收起来，等客人开口
  await p.evaluate(() => { G.Restaurant.setOpen(G.state, false); G.Sim.visit(G.map.objects.find((o) => o.act === 'stove')); });
  await forward(p, () => G.Panels.isOpen());
  await p.waitForTimeout(400);
  const make = p.locator('[data-a=make][data-id=big_soup]');
  assert.match(await make.innerText(), /×12/);                         // 一锅放得下四份料，出十二份汤
  await make.tap();
  assert.match(await p.locator('.wok-count').innerText(), /12 份/);
  await p.tap('.wok [data-a=slow]');
  await p.waitForSelector('.kitchen');
  await p.evaluate(() => G.Panels.close());
  await forward(p, () => G.state.dishes.big_soup > 0);
  assert.equal(await p.evaluate(() => G.state.dishes.big_soup), 3);

  await p.evaluate(() => {
    G.state.inv = {};
    G.state.trap.fish = { shrimp: 6 };
    const t = G.map.objects.find((o) => o.act === 'trap').stands[0];
    G.Actor.place(G.player, t.x + 1, t.y - 1);
  });
  await settle(p);
  const at = await p.evaluate(() => {
    const o = G.map.objects.find((q) => q.act === 'trap'), a = G.Render.toWorld(0, 0), b = G.Render.toWorld(100, 100);
    return { x: ((o.x + 0.5) * 16 - a.x) / (b.x - a.x) * 100, y: ((o.y + 0.5) * 16 - a.y) / (b.y - a.y) * 100 };
  });
  await touch('touchStart', at.x, at.y);
  await touch('touchEnd');
  await forward(p, () => G.state.trap.hauls === 3);
  assert.equal(await p.evaluate(() => G.state.inv.shrimp), 6);
}

/** 灯笼满了，点一下就亮；再摆出最挤的画面，各种屏幕都看一遍。 */
async function lantern({ p }) {
  await p.evaluate(() => {
    const s = G.state;
    s.glow = 100; s.clock = 12;
    s.draws = 99;                                            // 不让锦囊弹出来挡住
    s.wood = 888; s.stone = 999;
    s.dishes.grilled_fish = 9;
    G.Actor.place(G.player, 23, 14);
    G.UI.refresh();
  });
  await p.tap('.lamp');
  assert.ok(await p.evaluate(() => G.Glow.active()));
  await forward(p, () => G.customers.filter((c) => c.state === 'wait').length > 1);
  await p.evaluate(() => {
    G.Events.startRun('river');
    const w = G.customers.find((c) => c.state === 'wait');
    Object.assign(w, { order: null, want: 'carp_soup', hint: '', stage: 'todo', special: true, patience: 999, patienceMax: 999 });
    G.state.daily.book = { list: [{ who: '修桥的师傅', line: '', at: 18, n: 4, dish: 'fried_sardine', coins: 40, wood: 0, stone: 0 }], pick: 0, left: 4, got: 0, state: '', told: false };
    G.Glow.combo = 12; G.Glow.comboT = G.Glow.WINDOW; G.Glow.left = 20;
    G.state.coins = 123456;
    G.state.lots = 12;                                                     // 签筒也占一格
    G.Sim.paused = true;
    G.UI.refresh();
  });
  for (const [width, height] of [[390, 844], [375, 667], [844, 390], [640, 360], [320, 640], [1024, 768], [768, 1024], [1080, 810], [1180, 710]]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(300);
    await p.waitForFunction(() => !document.getAnimations().some((x) => ['slide-in', 'bump'].includes(x.animationName) && x.playState === 'running'));      // 横幅滑进来停稳了再量
    for (const font of ['标题字体', '系统字体']) {
      await p.evaluate((off) => { for (const s of document.styleSheets) if (/googleapis/.test(s.href)) s.disabled = off; }, font === '系统字体');
      const res = await p.evaluate(layout);
      assert.deepEqual(res.bad, [], `${width}×${height}，${font}`);
      assert.ok(res.count >= 15, `${width}×${height}，${font}，只看到 ${res.count} 个零件`);
    }
  }
}

/** 有的网络连不上谷歌字体，请求发出去一直没有回应：照样要能开局，字体晚到了再换上。 */
async function slowFont({ p }) {
  const q = await p.context().browser().newPage(PHONE);
  let held = null;
  await q.route(/^https:/, (r) => { if (r.request().resourceType() === 'stylesheet') held = r; });
  await q.goto(PAGE, { waitUntil: 'commit' });
  await q.tap('[data-a=start]', { timeout: 5000 });
  assert.ok(held, '没有去要字体');
  await held.fulfill({ contentType: 'text/css', body: '@font-face { font-family: "ZCOOL KuaiLe"; src: local("Arial"); }' });
  await q.waitForFunction(() => [...document.fonts].some((f) => f.family.includes('ZCOOL KuaiLe')), null, { timeout: 5000 });
  await q.close();
}

/**
 * 一个会出错的网站。fate(文件, 第几回要它) 说这一回怎么样：
 * 0 照常给，数字是出错的状态码，'cut' 给一半就断，'junk' 给的是别的东西，'boom' 一跑就错，'hold' 先压着，等 release(文件, 这时怎么样)，
 * 'old' 给上一版的：版次不一样，跑到底记的是「旧 文件」，样式里多一条旧规矩。
 * 每个脚本跑到底了，就在页面的 ran 里记一笔。tag 是像部署的服务器那样，给网址盖上记号。返回 { url, asked 每个文件被要过几回, marks 头一回要的时候网址带着什么, release, close }。
 */
async function flaky(fate, tag) {
  const asked = {}, marks = {}, held = {};
  const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png' };
  const server = createServer((q, r) => {
    const { pathname, search } = new URL(q.url, 'http://x'), file = pathname.slice(1) || 'index.html', kind = file.split('.').pop();
    asked[file] = (asked[file] || 0) + 1;
    if (asked[file] === 1) marks[file] = search;
    const type = { 'content-type': TYPE[kind], 'cache-control': 'max-age=600' };      // 和 GitHub Pages 一样，存十分钟
    const give = (body) => { r.writeHead(200, type); r.end(body); };
    const real = () => give(kind === 'html' && tag ? stamp(readFileSync(resolve(__dirname, '..', file), 'utf8'), tag) : kind === 'js' ? readFileSync(resolve(__dirname, '..', file), 'utf8') + `\n(globalThis.ran = globalThis.ran || []).push('${file}');` : readFileSync(resolve(__dirname, '..', file)));
    const answer = (how) => {
      if (/^dist\//.test(file)) { r.writeHead(404); r.end(); }      // 登录用的那份，打过包才有
      else if (how === 'hold') held[file] = answer;
      else if (how === 'cut') { r.writeHead(200, { ...type, 'content-length': 99999 }); r.write('(function (G) {'); setTimeout(() => r.destroy(), 30); }
      else if (how === 'junk') give('<!DOCTYPE html><title>请先登录</title>');
      else if (how === 'old' && /^(html|js|css)$/.test(kind)) give(readFileSync(resolve(__dirname, '..', file), 'utf8').replace(/(BUILD = ')[^']+/, '$1上一版') + (kind === 'js' ? `\n(globalThis.ran = globalThis.ran || []).push('旧 ${file}');` : kind === 'css' ? '\n:root { --stale: 1; }' : ''));
      else if (how === 'boom') give("(function (G) { throw new TypeError('这里坏了'); })(globalThis.G = globalThis.G || {});");
      else if (how > 0 || !TYPE[kind]) { r.writeHead(how > 0 ? how : 404); r.end(); }
      else real();
    };
    answer(fate(file, asked[file], search));
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  server.unref();                                 // 中途查出错来，别让它拖着不退
  return { url: `http://127.0.0.1:${server.address().port}/`, asked, marks, release: (file, how) => { const go = held[file]; delete held[file]; go(how); }, close: () => { server.closeAllConnections(); server.close(); } };
}

/** 有文件没下载下来：自己补，每个脚本只跑一遍；补不回来就写明是哪个、为什么，点一下接着补；慢也说一声。 */
async function missing({ p }) {
  const browser = p.context().browser();
  const LIST = [...readFileSync(resolve(__dirname, '../index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const visit = async (fate, { plugin, tag } = {}) => {
    const site = await flaky(fate, tag), q = await browser.newPage(PHONE), box = q.locator('#boot');      // 不拦字体：一拦，浏览器就不存文件了，和真的不一样
    await q.clock.install();                      // 等重试、等「太慢了」都拨快着走
    if (plugin) await q.addInitScript((src) => {
      new MutationObserver((_, me) => { if (document.head) { me.disconnect(); document.head.append(Object.assign(document.createElement('script'), { src })); } }).observe(document, { childList: true, subtree: true });
    }, plugin);
    await q.goto(site.url, { waitUntil: 'commit' });
    const until = async (what, ok) => {
      for (let i = 0; i < 80; i++) { if (await ok()) return; await q.clock.runFor(250); await q.waitForTimeout(25); }
      assert.fail(`没等到：${what}。页面上写着「${await q.evaluate(() => document.documentElement.innerText)}」`);
    };
    /** 提示上有这几个词。要不要有按钮：补不回来了才有。 */
    const says = (button, ...words) => until(`写明「${words.join('」「')}」`, async () => {
      if (!await box.count()) return false;
      const text = await box.innerText();
      return words.every((w) => text.includes(w)) && !!await box.locator('button').isVisible() === button;
    });
    /** 好好地开了局：标题在，提示收了，样式在，画面铺满，每个脚本照着先后跑过一遍、也只跑一遍。 */
    const opened = async (when) => {
      await until(`${when}，出标题`, () => q.locator('[data-a=start]').isVisible());
      await until(`${when}，提示收起来`, async () => !await box.count());
      assert.deepEqual(await q.evaluate((late) => ran.filter((f) => !late.includes(f)), LATE), LIST, `${when}，脚本没有照着先后各跑一遍`);
      const look = await q.evaluate(() => { const w = document.querySelector('#world').getBoundingClientRect(); return { hud: getComputedStyle(document.querySelector('#hud')).position, wide: w.width >= innerWidth, tall: w.height >= innerHeight }; });
      assert.deepEqual(look, { hud: 'absolute', wide: true, tall: true }, `${when}，样子不对`);
      await q.locator('[data-a=start]').tap();
      assert.equal(await q.evaluate(() => G.Scenes.on()), true, `${when}，点开始没反应`);
    };
    return { q, box, until, says, opened, site, close: async () => { await q.close(); site.close(); } };
  };

  let v = await visit(() => 0, { plugin: 'http://127.0.0.1:9/js/inject.js' });      // 浏览器插件塞进来的脚本断了，不关游戏的事
  await v.opened('一切正常');
  assert.deepEqual(Object.entries(v.site.asked).filter(([, n]) => n !== 1), [], '好好的时候，每个文件只要一回');
  await v.close();

  v = await visit((f, n) => (f === 'js/village/fishing.js' && n < 4 ? [503, 'cut', 'junk'][n - 1] : f === 'css/ui.css' && n < 3 ? [503, 'junk'][n - 1] : f === 'js/main.js' && n < 2 ? 503 : 0));
  await v.opened('中间、最后一个脚本和样式都断过');
  assert.equal(v.site.asked['js/village/fishing.js'], 4);
  await v.close();

  const tag = (f) => 'k' + f.length;             // 部署的服务器给网址盖的记号：内容没变，网址就不变，换了版也不用重下
  v = await visit((f, n) => (/^js\/(village\/fishing|art\/sand)\.js$/.test(f) && n < 4 ? 503 : 0), { tag });
  await v.opened('网址盖着记号，中间还断过');
  await v.until('晚到的也都到了', () => v.q.evaluate(() => G.LATE && !G.LATE.length));
  assert.deepEqual(LIST.concat(LATE, 'css/ui.css').filter((f) => v.site.marks[f] !== '?v=' + tag(f)), [], '网址得原样用');
  await v.close();

  v = await visit((f, n) => (f === 'js/core.js' && n < 2 ? 'junk' : 0));
  await v.opened('头一个脚本给错了，还被浏览器存了下来');
  assert.deepEqual(Object.entries(v.site.asked).filter(([, n]) => n !== 1), [['js/core.js', 2]], '只该重新下载断了的那个');
  await v.close();

  let bad = 503;
  const broken = (f) => (f === 'js/village/fishing.js' ? bad : 0);
  v = await visit(broken);
  await v.says(true, 'js/village/fishing.js', '下载不下来', '进度');
  const fits = await v.box.evaluate((e) => { const r = e.firstElementChild.getBoundingClientRect(), b = e.querySelector('button').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && b.height >= 44; });
  assert.ok(fits, '提示要整个在屏幕里，按钮够手指按');
  assert.equal(await v.q.locator('[data-a=start]').count(), 0, '文件没齐，不该开局');
  await v.q.context().setOffline(true);
  await v.box.locator('button').tap();
  await v.says(true, '没连上网');
  bad = 0;
  await v.q.context().setOffline(false);          // 网一回来就自己接着补，不用点
  await v.opened('连上网以后');
  await v.close();

  bad = 'junk';
  v = await visit(broken);
  await v.says(true, 'js/village/fishing.js', '读不懂');
  bad = 0;
  await v.box.locator('button').tap();
  await v.opened('点一下接着补');
  await v.close();

  v = await visit((f) => (/^(css\/ui\.css|js\/village\/fishing\.js)$/.test(f) ? 'hold' : 0));
  for (const f of ['css/ui.css', 'js/village/fishing.js']) {
    await v.says(false, '还在下载', f);
    v.site.release(f);
  }
  await v.opened('慢慢下完了');
  await v.close();

  v = await visit((f, n) => (f === 'css/ui.css' && n < 2 ? 'hold' : 0));      // 样式最后才断：脚本早下好了，一口气跑完，断了的消息反而在后头
  await v.until('脚本都下好了', () => Object.keys(v.site.asked).length > LIST.length);
  await v.q.waitForTimeout(300);
  v.site.release('css/ui.css', 503);
  await v.opened('样式最后才断');
  await v.close();

  v = await visit((f) => (f === 'js/view/works.js' ? 'boom' : 0));
  await v.says(false, '没能打开', '这里坏了');
  await v.close();
}

/** 网站换版的那十分钟：网页是新的，程序还是浏览器存着的旧的。认出来，整套换新；网站上也还是旧的，就照旧开局。 */
async function swap({ p }) {
  const LIST = [...readFileSync(resolve(__dirname, '../index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const build = readFileSync(resolve(__dirname, '../index.html'), 'utf8').match(/var BUILD = '([^']+)'/)[1];
  let now = 'old';
  const site = await flaky((f, n) => (typeof now === 'function' ? now(f, n) : now)), q = await p.context().browser().newPage(PHONE);
  const ready = () => q.waitForFunction(() => document.querySelector('[data-a=start]') && !document.querySelector('#boot'), null, { timeout: 15000 });
  const seen = () => q.evaluate((late) => ({ ran: ran.filter((f) => !late.includes(f.replace('旧 ', ''))), build: G.BUILD, stale: getComputedStyle(document.documentElement).getPropertyValue('--stale').trim() }), LATE);
  const lateIn = () => q.waitForFunction((late) => late.every((f) => ran.includes(f) || ran.includes('旧 ' + f)), LATE);
  await q.goto(site.url);
  await ready();
  await lateIn();
  assert.deepEqual(await seen(), { ran: LIST.map((f) => '旧 ' + f), build: '上一版', stale: '1' }, '上一版自己是一整套，该照常开');

  now = 0;                                        // 站上换成新的，马上刷新
  await q.addInitScript(() => { const said = window.said = []; setInterval(() => { const b = document.querySelector('#boot'); if (b && !said.includes(b.innerText)) said.push(b.innerText); }, 10); });
  await q.reload();
  await ready();
  assert.match((await q.evaluate(() => said)).join(), /网站刚更新过.*进度不会丢/s, '换的时候该说一声');
  assert.deepEqual(await seen(), { ran: ['旧 js/core.js', ...LIST], build, stale: '' }, '该整套换成新的，旧样式也撤掉');
  await lateIn();
  assert.deepEqual(await q.evaluate((late) => late.filter((f) => !ran.includes(f) || ran.includes('旧 ' + f)), LATE), [], '晚到的画也得是新的');
  await q.tap('[data-a=start]');
  assert.equal(await q.evaluate(() => G.Scenes.on()), true, '点开始没反应');

  // 换新的时候又断了一个：接着补的也得是新的，不能退回去拿存着的旧的
  let cut = 0;
  now = (f) => (f === 'js/village/fishing.js' && !cut++ ? 503 : 0);
  await q.reload();
  await ready();
  const o = await seen();
  assert.deepEqual([o.ran.filter((f) => /^旧 /.test(f)), o.build, cut > 1], [['旧 js/core.js'], build, true]);

  // 站上的程序迟迟没换过来：不拦着，照旧开局
  now = (f) => (f === 'index.html' ? 0 : 'old');
  await q.reload();
  await ready();
  assert.equal((await seen()).build, '上一版');
  await q.close();
  site.close();
}

/** 外镇的画晚到：标题不等它们；没到的时候车还在套，断过自己补，到了面板上马上看得见、马上能走。 */
async function later({ p }) {
  let fate = 'hold', slow = '';
  const site = await flaky((f) => (f === slow ? 'hold' : LATE.includes(f) ? fate : 0)), q = await p.context().browser().newPage(PHONE), errors = [];
  q.on('pageerror', (e) => errors.push(e.message));
  await q.goto(site.url, { waitUntil: 'commit' });
  await q.tap('[data-a=start]');
  await skip(q);
  await q.evaluate(() => {
    const s = G.state;
    G.Home.leave();
    for (const a of G.Side.ARCS) a.when = () => false;      // 支线别在路上开口
    Object.assign(s, { day: 9, clock: 8, daily: G.newDaily(9) });
    s.buildings.road = 3; s.tale.from = 1; s.towns.sand.been = 2; s.towns.snow.been = 1;
    G.Panels.open('station', {});
  });
  assert.equal(await q.evaluate(() => G.TownArt.ready('sand')), false);
  assert.match(await q.textContent('.dest:has-text("月牙镇")'), /还没套好，稍等/);
  assert.equal(await q.locator('[data-a=go][data-id=sand]').isDisabled(), true, '画没到，先不让走');
  assert.equal(await q.evaluate(() => !!G.TownArt.stranger('sand', 7) && G.Town.at), '', '那边来的客人照样进得了店');
  await q.waitForTimeout(200);
  assert.equal(site.asked[LATE[1]], undefined, '一个跟一个地下');
  await q.waitForTimeout(400);                    // 刚醒来那一下冒的话都先攒着
  await q.evaluate(() => G.Panels.open('zhou'));      // 界面还没到就点开了：说一声等等，别说成没开放
  await q.waitForSelector('.toast:has-text("还在路上")', { timeout: 3000 });
  fate = 0; slow = LATE.filter((f) => /\/sand/.test(f)).pop();
  site.release(LATE[0], 503);                     // 头一个断了：过一会儿自己再要
  for (let i = 0; i < 90 && !site.asked[slow]; i++) await q.waitForTimeout(100);
  assert.deepEqual(await q.evaluate(() => [!!G.TownArt.of('sand').horizon, G.TownArt.ready('sand')]), [true, false], '还差一份，不算到');
  site.release(slow, 0);
  slow = '';
  await q.waitForFunction(() => G.TownArt.ready('sand') && G.TownArt.ready('snow'), null, { timeout: 15000 });
  assert.equal(site.asked[LATE[0]], 2);
  await q.tap('[data-a=go][data-id=sand]:not([disabled])');
  assert.equal(await q.evaluate(() => G.Town.at), 'sand');
  assert.deepEqual(errors, []);
  await q.close();
  site.close();
  // 有的地方不认网址后头带的版次：换原来的网址再要，一样到得齐
  const plain = await flaky((f, n, tail) => (LATE.includes(f) && tail ? 404 : 0)), w = await p.context().browser().newPage(PHONE);
  await w.goto(plain.url, { waitUntil: 'commit' });
  await w.waitForFunction((n) => window.G && G.LATE && G.LATE.length < n, LATE.length - 2, { timeout: 9000 });
  await w.close();
  plain.close();
}

/** 只打开看一眼、没点开始就切走：不存档。不然没玩过的人下次来也会看到「继续游戏」。 */
async function peek({ p }) {
  const q = await p.context().browser().newPage(PHONE);
  const kept = () => q.evaluate(() => localStorage.getItem('yuhuo-xiaoguan.save.v1'));
  const hide = () => q.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    delete document.hidden;
  });
  await q.goto(PAGE);
  await q.waitForSelector('[data-a=start]');
  await hide();
  assert.equal(await kept(), null, '标题页上切走，存了一份没玩过的');
  await q.tap('[data-a=start]');
  await hide();
  assert.ok(await kept(), '玩起来以后切走要存');
  await q.reload();
  await q.waitForSelector('[data-a=new]');
  const before = await kept();
  await hide();
  assert.equal(await kept(), before, '回到标题页又切走，存档不该动');
  await q.close();
}

/** 老存档换上新版：先说村里添了什么，点一样就去看，看完回到单子；说过一次就不再说。 */
async function whatsNew({ p }) {
  const old = await p.evaluate(() => {
    const s = G.newState();
    Object.assign(s, { day: 10, clock: 15, coins: 50000, draws: 99, daily: G.newDaily(10) });      // 不挑鱼宴那天：告示自己会弹
    s.tale.from = 1; s.quest.index = 27; s.buildings.restaurant = 4;
    delete s.news;
    return JSON.stringify(s);
  });
  const q = await p.context().browser().newPage(PHONE);
  await q.route(/^https:/, (r) => r.abort());
  await q.goto(PAGE);
  await q.evaluate((raw) => localStorage.setItem('yuhuo-xiaoguan.save.v1', raw), old);      // 页面开好了再放：抢在开页前写的，浏览器偶尔会丢
  await q.reload();
  await q.tap('[data-a=start]');
  await q.waitForSelector('.row.news', { timeout: 5000 });
  assert.equal(await q.evaluate(() => document.querySelector('.sheet .body').scrollWidth <= document.querySelector('.sheet .body').clientWidth), true, '单子横着出了界');
  assert.deepEqual(await q.evaluate(() => G.ERRANDS.map((e) => e.icon).filter((n) => !G.Icons.has(n))), [], '见识里有图标没画');
  assert.deepEqual(await q.evaluate(() => G.VERSIONS.flatMap((v) => v.groups.flatMap(([, list]) => list.map((x) => x[0]))).filter((n) => !G.Icons.has(n))), [], '公告上有图标没画');
  assert.ok((await q.textContent('.sheet')).includes(await q.evaluate(() => `${G.VERSION} ${G.VERSIONS[0].name}`)), '公告上头该写着这一版');
  const link = await q.evaluate(() => G.VERSIONS[0].groups.flatMap(([, list]) => list).find((x) => x[3]));      // 带「›」的头一条：一点就到那儿
  await q.tap(`.row.news:has-text("${link[1]}")`);
  await q.waitForFunction((name) => G.Panels.current() === name, link[3]);
  await q.tap('.sheet .x');
  await q.waitForSelector('.row.news', { timeout: 5000 });
  const passed = await q.evaluate(() => G.VERSIONS.slice(1).filter((v) => v.news > G.state.news).map((v) => v.v));      // 好久没来：跳过去的几版也列着，点开就看
  assert.ok(passed.length > 1);
  assert.deepEqual(await q.locator('.sheet .row.ver .num').allTextContents(), passed);
  await q.tap('.sheet .row.ver');
  await q.waitForSelector('.ver-body');
  assert.equal(await q.textContent('.row.ver.on .num'), passed[0]);
  await q.tap('.sheet .x');
  await q.waitForSelector('.row.news', { timeout: 5000 });
  await q.tap('.sheet [data-a=older]');
  await q.tap('.row.ver:has-text("山海之间")');
  assert.match(await q.textContent('.ver-body'), /海湾大集/, '从前的更新翻不开');
  await q.tap('.sheet .x');
  await q.waitForSelector('.row.news', { timeout: 5000 });
  await q.tap('.sheet [data-a=ok]');
  await q.waitForTimeout(1500);
  assert.equal(await q.evaluate(() => G.Panels.isOpen()), false, '说过了还在说');
  await q.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; });
  await q.reload();
  await q.tap('[data-a=start]');
  await q.waitForTimeout(1800);
  assert.equal(await q.locator('.row.news').count(), 0, '下回打开又说一遍');
  // 设置里随时能再看
  await q.evaluate(() => G.Panels.open('settings'));
  await q.tap('.sheet [data-a=versions]');
  await q.waitForSelector('.row.news', { timeout: 5000 });
  assert.equal(await q.locator('.sheet .row.ver').count(), 0, '都说过了，没有漏下的');
  await q.close();
}

/** 支线：早上门口多了一峰骆驼。二选一点得动；任务里看得到讲到哪，能回看；故事没讲到，大集盖不了；上床前把没听的听完；车到镇上接着讲。 */
async function side({ p }) {
  const begin = (day, clock, more) => p.evaluate(([d, at, code]) => {
    const s = G.newState();
    Object.assign(s, { day: d, clock: at, coins: 60000, wood: 400, stone: 400, draws: 99, daily: G.newDaily(d) });
    s.tale.from = 1; s.quest.index = 27; s.daily.plan = 'simple'; s.flags.told = 99; s.buildings.restaurant = 3;
    for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
    for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
    new Function('s', code)(s);
    if (G.Scenes.on()) G.Scenes.stop();
    G.Panels.close();
    G.Main.begin(s);
    if (G.Home.inside) G.Home.leave();
  }, [day, clock, more]);
  const playing = (id) => p.waitForFunction((q) => G.Side.playing === q && document.querySelector('.scene:not(.out) canvas'), id, { timeout: 8000 });
  const line = () => p.locator('.scene:not(.out) .scene-box p').textContent();
  const sky = () => p.touchscreen.tap(WIDE / 2, TALL * 0.3);

  // 早上推开门：手上没事就自己放起来，一句句点到二选一
  await begin(3, 6.6, 's.buildings.bazaar = 1; Object.assign(s.side.seen, { tags1: 60, tags2: 63 });');
  await playing('camel1');
  const early = p.evaluate(() => new Promise((ok) => { const t = setInterval(() => { const b = document.querySelector('.scene:not(.out).ask [data-a=pick]'); if (b) { clearInterval(t); b.click(); ok(!!document.querySelector('.scene.ask')); } }, 5); }));
  for (let i = 0; i < 40 && !(await p.locator('.scene.ask').count()); i++) { await p.waitForTimeout(190); await sky(); }
  assert.equal(await early, true, '两句话刚摆出来，手快点到的不能算');
  await p.waitForTimeout(400);
  await sky();
  assert.equal(await p.locator('.scene.ask [data-a=pick]').count(), 2, '点别处不该替人选');
  const [a, b] = await p.locator('.scene.ask [data-a=pick]').evaluateAll((list) => list.map((q) => { const r = q.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, fit: q.scrollWidth <= q.clientWidth + 1 }; }));
  for (const q of [a, b]) assert.ok(q.l >= 0 && q.r <= WIDE && q.b <= TALL && q.b - q.t >= 44 && q.r - q.l >= 120 && q.fit, `选项摆不下：${JSON.stringify(q)}`);
  assert.ok(a.r <= b.l || a.b <= b.t, '两个选项叠在一起');
  await p.tap('.scene.ask [data-a=pick] >> nth=1');
  await p.waitForTimeout(500);
  assert.match(await line(), /放回了篮子里/, '接的该是选过的那一句');
  await skip(p);
  await p.waitForFunction(() => /东山路/.test(document.querySelector('.toasts').textContent));      // 讲到这儿，路能动工了
  assert.deepEqual(await p.evaluate(() => [G.state.side.pick.feed, G.state.side.seen.camel1 > 0, G.Sim.paused]), [1, true, false]);

  // 骆驼卧在门口，走过去能摸
  await p.evaluate(() => { const o = G.map.objects.find((q) => q.kind === 'camel'), t = G.Map.standTile(G.map, o, G.player.x, G.player.y); G.Actor.place(G.player, t.x, t.y); });
  await p.waitForFunction(() => document.querySelector('.act-key').textContent.includes('摸摸'));
  await p.evaluate(() => { const R = G.Render, float = R.float; window.heard = ''; R.float = (x, y, text, o) => { window.heard += text; float(x, y, text, o); }; });
  await p.tap('.act-key');
  await p.waitForFunction(() => G.Lore.TALK.camel.some((t) => window.heard.includes(t)));      // 话从它头顶冒出来

  // 能动工了：小馆还差几级的，一并说
  assert.deepEqual(await p.evaluate(() => [4, 3].map((lv) => G.SideUI.open(Object.assign({}, G.state, { sites: [], buildings: Object.assign({}, G.state.buildings, { restaurant: lv, road: 1 }) }), { site: 'road', lv: 2 }))),
    ['照着沙枣的脚印，东山路能修进大漠了', '照着沙枣的脚印，东山路能修进大漠了，要先把小馆升到 4 级']);

  // 任务里：讲到哪、在等什么；讲过的能回看，看的是当时选的那句
  await p.evaluate(() => G.Panels.open('quest'));
  await p.waitForSelector('.row.side');
  assert.equal(await p.locator('.row.side').count(), 3);                   // 逢三、骆驼、骆驼来了才轮到的长凳
  assert.deepEqual(await p.evaluate(() => Object.values(G.Lore.ARCS).map((q) => q.icon).filter((n) => !G.Icons.has(n))), [], '支线有图标没画');
  assert.match(await p.textContent('.row.side:has-text("认路的骆驼")'), /骆驼赖在门口不走/);
  const before = await p.evaluate(() => JSON.stringify(G.state.side));
  await p.tap('.row.side:has-text("认路的骆驼") [data-a=again]');
  await p.waitForSelector('.scene:not(.out)');
  for (let i = 0; i < 9; i++) { await p.waitForTimeout(190); await sky(); assert.equal(await p.locator('.scene.ask').count(), 0, '回看不用再选'); }
  await skip(p);
  await p.waitForSelector('.scene', { state: 'detached' });
  assert.equal(await p.evaluate(() => JSON.stringify(G.state.side)), before, '回看一遍，什么都不该变');

  // 跳过的算选了头一句
  await begin(8, 12, "Object.assign(s.buildings, { restaurant: 5, bazaar: 1, road: 2 }); Object.assign(s.side.seen, { tags1: 60, tags2: 63, camel1: 78, camel2: 84, bench1: 110 }); s.side.news = 'jar1'; s.side.came = 203;");
  await playing('jar1');
  await skip(p);
  await p.waitForFunction(() => G.state.side.seen.jar1 > 0);
  assert.equal(await p.evaluate(() => G.state.side.pick.pot), 0);

  // 故事没讲到，大集盖不了：说在等什么；讲到了就能盖
  await begin(2, 10, 's.buildings.restaurant = 2;');
  await p.evaluate(() => G.Panels.open('build', { id: 'bazaar' }));
  assert.match(await p.textContent('.row.build.focus'), /那片沙滩空了十年/);
  assert.equal(await p.locator('.row.build.focus [data-a=build]').isDisabled(), true);
  await p.evaluate(() => { Object.assign(G.state.side.seen, { tags1: 50, tags2: 53 }); G.Panels.redraw(); });
  assert.equal(await p.locator('.row.build.focus [data-a=build]').isDisabled(), false);

  // 忙到半夜，老周的灯还没看：躺下之前先放，放完接着睡
  await begin(3, 21, 's.buildings.bazaar = 1; Object.assign(s.side.seen, { tags1: 50, tags2: 53, camel1: 78, tags3: 84 }); s.side.open.tags = 40;');
  await p.evaluate(() => { G.player.x = 30 * 16; G.player.y = 40 * 16; G.Panels.open('sleep'); });
  await p.tap('.sheet .act.go');
  await playing('tags4');
  await skip(p);
  await p.waitForSelector('.sum-sheet', { timeout: 8000 });
  assert.equal(await p.evaluate(() => G.state.side.seen.tags4 > 0), true);

  // 谁吃好了、什么装进了食盒、收到什么、哪条讲完了，都说一声
  const told = (text) => p.waitForFunction((t) => document.querySelector('.toasts').textContent.includes(t), text);
  await begin(9, 19, 'Object.assign(s.buildings, { restaurant: 5, bazaar: 1, road: 3, inn: 1 }); for (const a of G.Side.ARCS.slice(0, 4)) for (const q of a.steps) s.side.seen[q.id] = 100;');
  await p.evaluate(() => G.Actor.place(G.player, 24, 22));
  await playing('table');
  await skip(p);
  await told('能多抽一次锦囊了');
  await told('支线「一桌人」讲完了');
  await p.evaluate(() => { G.state.side.seen.field1 = 100; G.Panels.open('quest'); });      // 任务里正在讲的排在前头，讲完的收到最底下
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.sheet .sec, .row.side .name')].map((q) => q.firstChild.textContent.trim())),
    ['支线', '她的地', '讲完的故事', '逢三', '认路的骆驼', '门口的长凳', '一罐海水', '一桌人']);
  await begin(9, 13, 'Object.assign(s.buildings, { restaurant: 5, bazaar: 1, road: 2 }); Object.assign(s.side.seen, { tags1: 50, tags2: 53, camel1: 78, camel2: 84, camel3: 90, camel4: 130 });');
  await p.evaluate(() => { G.state.dishes.spicy_shrimp = 1; });
  await told('装进食盒了');
  await p.evaluate(() => G.Side.met(G.state, 'bench1'));
  await told('书生吃好了，坐到门口的长凳上去了');

  // 坐车到月牙镇，车一停就接着讲
  await begin(9, 10, 'Object.assign(s.buildings, { road: 2, bazaar: 1 }); Object.assign(s.side.seen, { tags1: 50, tags2: 53, camel1: 78, camel2: 84, camel3: 90, camel4: 130, box: 134, camel5: 135, camel6: 180 }); s.towns.sand.been = 1;');
  await p.evaluate(() => G.Town.go('sand'));
  await skip(p);
  await playing('camel7');
  await skip(p);
  await p.waitForFunction(() => G.state.side.seen.camel7 > 0 && !G.Sim.paused);
  assert.equal(await p.evaluate(() => G.map.objects.some((o) => o.kind === 'folk' && o.id === 'man')), true, '小满该在他娘的灶边');

  // 骆驼那条讲完了：第二天早上出门，看见它驮来的料
  await p.evaluate(() => { const s = G.state; if (G.Town.at) G.Town.back(); s.day = 13; s.clock = 22; G.Home.enter(); G.Sim.sleep(); G.Sim.nextDay(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { G.Panels.close(); if (G.Scenes.on()) G.Scenes.skip(); });
  const chili = await p.evaluate(() => G.state.inv.chili || 0);
  assert.ok(chili >= 5, '第 14 天该驮来辣椒');
  await p.evaluate(() => { if (G.Home.inside) G.Home.leave(); });
  await p.waitForFunction(() => /沙枣驮来辣椒 ×5/.test(document.querySelector('.toasts').textContent));

  // 端着菜的时候又点了别处，大按钮上写「送 1 桌 → 哪儿」：村里每样能点的都叫得出名字
  await begin(9, 13, 'Object.assign(s.buildings, { restaurant: 5, bazaar: 5, road: 3, inn: 2, garden: 1, pier: 1 }); for (const a of G.Side.ARCS) for (const q of a.steps) s.side.seen[q.id] = 100; delete s.side.seen.camel6; delete s.side.seen.camel7; delete s.side.seen.table; s.side.came = 9 * 24 + 1; s.side.seen.bench1 = 9 * 24 + 1;');
  const names = await p.evaluate(() => {
    const me = G.player, was = [me.serve, me.afterServe], out = {};
    const all = () => {
      G.Map.refresh(G.map, G.state);
      for (const o of G.map.objects.filter((q) => q.act)) {
        const key = `${o.act} ${o.id || o.kind}`;
        me.serve = { customer: { table: 0 } }; me.afterServe = { o };
        try { G.UI.refresh(); out[key] = document.querySelector('.service').textContent.trim(); } catch (e) { out[key] = '报错 ' + e.message; }
      }
    };
    const s = G.state, { day, buildings } = s;
    G.Farm.start(s); all();                                               // 地里的木牌也算
    s.buildings = Object.assign({}, buildings); for (const id of G.BUILDING_IDS) s.buildings[id] = G.buildingDef(id).max;
    s.day = day + G.VegFair.next(s); all();                               // 楼全盖满，又赶上菜王赛那天
    Object.assign(s, { day, buildings }); G.Map.refresh(G.map, s);
    [me.serve, me.afterServe] = was;
    G.UI.refresh();
    return out;
  });
  for (const [key, label] of Object.entries(names)) assert.match(label, /^送 1 桌\s+→ [^\s\w]+\s+× 取消$/, `${key} 叫不出名字：${label}`);
  assert.deepEqual(['chat camel', 'chat shu', 'chat he', 'chat bei'].map((k) => names[k].match(/→ (\S+)/)[1]), ['骆驼', '书生', '老何', '北叔']);
}

/** 一年的故事：开场一句句点过去；墙上的心愿单；中秋去接他，做一碗汤，团圆。 */
async function tale({ p, touch }) {
  const line = () => p.locator('.scene:not(.out) .scene-box p').textContent();
  assert.equal(await p.evaluate(() => G.Sim.paused), true, '放画面的时候外面停着');
  const hidden = () => [...document.querySelectorAll('.scene .off')].map((q) => q.textContent).join('');
  await p.waitForFunction(`!(${hidden})()`);
  const first = await line();
  await p.touchscreen.tap(195, 300);
  const second = await line();
  assert.notEqual(second, first, '字出完了，点一下是下一句');
  await p.waitForTimeout(200);
  const rest = (await p.evaluate(hidden)).length;                          // 这句长，还没出完：点一下就全出来，不用等它一个个蹦
  assert.ok(rest > 0, '这句短了，换一句长的来试');
  await p.touchscreen.tap(195, 300);
  let left = rest;
  for (let i = 0; i < 4 && left; i++) { await p.evaluate(() => new Promise(requestAnimationFrame)); left = (await p.evaluate(hidden)).length; }      // 数帧不数毫秒：机器忙的时候一帧能拖很久
  assert.equal(left, 0, '点一下，剩下的字该一下子全出来');
  assert.equal(await line(), second);
  for (let i = 0; i < 60 && await p.evaluate(() => G.Scenes.on()); i++) { await p.waitForTimeout(190); await p.touchscreen.tap(195, 300); }
  assert.deepEqual(await p.evaluate(() => [G.Scenes.on(), G.state.tale.from, G.Home.inside, G.Sim.paused]), [false, 1, true, false], '放完在小屋里醒来');
  await p.waitForSelector('.scene', { state: 'detached' });

  const at = await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.act === 'hopes'); return { x: (o.x + o.w / 2) * G.TILE, y: o.span[0] + 8 }; });      // 灯挂在窗户上头
  await p.waitForTimeout(300);
  const lamps = await onScreen(p, at.x, at.y);
  await p.touchscreen.tap(lamps.x, lamps.y);
  await forward(p, () => G.Panels.isOpen());
  assert.equal(await p.locator('.hope').count(), 12);
  await p.waitForTimeout(600);
  await p.tap('.sheet .x');

  await p.evaluate(() => {
    const s = G.newState();
    s.day = 24; s.tale.from = 1; s.tale.read = 10; s.daily = G.newDaily(24); s.daily.plan = 'none'; s.daily.offers = [];
    s.clock = 19.98; s.flags.told = 99; s.draws = 99; s.stats.served = 50; s.buildings.restaurant = 3; s.tale.hopes = { glow: 3, hall: 8 };
    G.Main.begin(s);
  });
  // 走到船边按动作键：开出来的那一幕，头一句照样一个字一个字地出，不会被同一下点完
  await p.waitForFunction(() => document.querySelector('.service').textContent.includes('去接他'));
  await p.evaluate(() => { const t = G.Map.standTile(G.map, G.map.objects.find((q) => q.act === 'skiff'), G.player.x, G.player.y); G.Actor.place(G.player, t.x, t.y); });
  await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '接他');
  const key = await p.evaluate(() => { const r = document.querySelector('.act-key').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await touch('touchStart', key.x, key.y);
  await p.waitForFunction(() => G.Scenes.on());
  await touch('touchEnd');
  await p.waitForTimeout(60);
  assert.notEqual(await p.evaluate(hidden), '', '按动作键的那一下把头一句点完了');
  await skip(p);
  assert.equal(await p.evaluate(() => G.Scenes.on()), true, '跳过一段，还有一段');
  await p.waitForTimeout(300);
  await skip(p);
  await says(p, '亲手做一锅');
  await forward(p, () => G.Panels.isOpen());
  await p.waitForSelector('.wok [data-a=go]');
  assert.equal(await p.isDisabled('.wok [data-a=slow]'), true, '这一碗得亲手做');
  await wok({ p, touch });
  await p.tap('.wok [data-a=serve]');
  await forward(p, () => G.Scenes.on());
  await p.waitForTimeout(300);
  await skip(p);
  await p.waitForSelector('.lamps');
  assert.equal(await p.evaluate(() => G.state.tale.home), 24);
  await p.waitForTimeout(700);
  await p.tap('.sheet [data-a=ok]');
  await says(p, '回屋睡觉');
  await forward(p, () => G.Home.inside);
}

/** 二楼客栈：外头看见整栋楼，点一下楼就进门；推着摇杆上楼；看见哪层就点哪层；单子、大按钮、动作键都通到楼上。 */
async function lodge({ p, touch }) {
  const tap = async (x, y) => { const q = await onScreen(p, x, y); await touch('touchStart', q.x, q.y); await p.waitForTimeout(60); await touch('touchEnd'); };
  const showing = (out, two) => p.waitForFunction(([a, b]) => G.Lodge.out === a && G.Lodge.two === b, [out, two]);
  await p.evaluate(() => {
    const s = G.state;
    Object.assign(s.buildings, { restaurant: 5, stove: 4, inn: 3 });
    s.quest.index = 27; s.quest.done = false; s.draws = 99; s.flags.boat = true; s.day = 5; s.daily = G.newDaily(5); s.daily.plan = 'giant'; s.clock = 14.8;      // 午市过了，晚市还早
    s.inn.rooms = [{ st: 'in', seed: 11, ask: 'water' }, { st: 'in', seed: 12, ask: '' }, { st: 'dirty' }, { st: 'free' }];
    G.Restaurant.arrivalRate = () => 0;
    G.Map.refresh(G.map, s);
    G.Inn.init(G.map, s);
    G.Actor.place(G.player, 28, 22);
  });

  // 在外头：整栋楼。点一下墙，走进门，屋顶就掀开
  await showing(1, 0);
  await settle(p);
  await tap(420, 290);
  await forward(p, () => G.Sim.where() === 'one' && !G.player.moving, 15);
  await showing(0, 0);

  // 推着摇杆往楼梯上顶，就上了二楼
  await p.evaluate(() => { G.Actor.place(G.player, 24, 15); });
  const base = await p.evaluate(() => { const r = document.querySelector('.stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await touch('touchStart', base.x, base.y);
  await touch('touchMove', base.x, base.y - 50);
  await p.waitForFunction(() => G.Sim.where() === 'two');
  await touch('touchEnd');
  await showing(0, 1);
  assert.equal(await p.textContent('.act-key span'), '下楼');

  // 看见哪层点哪层：点客房，走过去把热水给了
  await p.waitForFunction(() => !G.player.steer && !G.player.moving);
  await settle(p);
  const at = await p.evaluate(() => { const r = G.Inn.ROOMS[0]; return { x: r.at[0] * 16 + 8, y: r.at[1] * 16 + 8 - G.Inn.LIFT }; });
  await tap(at.x, at.y);
  await forward(p, () => !G.state.inn.rooms[0].ask, 12);
  // 大按钮：去铺床
  await says(p, '观鱼房退了 · 去铺床');
  await forward(p, () => G.state.inn.rooms[2].st === 'free', 12);
  assert.equal(await p.evaluate(() => G.Sim.where()), 'two');

  // 动作键下楼；到了楼下，点楼上的单子又回到楼上
  await p.evaluate(() => { G.Actor.place(G.player, 24, 14); G.player.floor = 2; });
  await p.waitForFunction(() => document.querySelector('.act-key span').textContent === '下楼');
  await p.tap('.act-key');
  await forward(p, () => G.Sim.where() === 'one', 5);
  await showing(0, 0);
  await p.evaluate(() => { G.Actor.place(G.player, 30, 23); G.state.inn.rooms[1].ask = 'water'; });
  await p.tap('.slip.room');
  await forward(p, () => G.Sim.where() === 'two' && !G.state.inn.rooms[1].ask, 30);

  // 设置里改成「只看一楼」：在外头也不盖屋顶
  await p.evaluate(() => { G.Inn.leave(); G.Actor.place(G.player, 28, 23); G.Panels.open('settings'); });
  await p.tap('[data-a=roof][data-v="0"]');
  await p.tap('.sheet .x');
  await showing(0, 0);
  await p.evaluate(() => { G.state.settings.roof = true; });
  await showing(1, 0);
}

/** 过节：前一天台子先搭着；当天大按钮领过去，手指包饺子、拆红包、压月饼，领节礼；地上的时令料走过去就捡。 */
async function festival({ p, touch }) {
  const day = (n) => p.evaluate((d) => {
    const s = G.state;
    if (G.Panels.isOpen()) G.Panels.close(true);
    Object.assign(s.buildings, { restaurant: 4, stove: 3 });
    s.quest.index = 27; s.quest.done = false; s.draws = 99; s.flags.boat = true; s.day = d; s.daily = G.newDaily(d); s.daily.plan = 'giant'; s.clock = 9;
    for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
    G.Restaurant.arrivalRate = () => 0;
    G.Map.refresh(G.map, s);
    G.Actor.place(G.player, 24, 24);
  }, n);
  const view = (x, y) => p.evaluate(([a, b]) => { const r = document.querySelector('.fair canvas').getBoundingClientRect(); return { x: r.left + r.width * a, y: r.top + r.height * b }; }, [x, y]);
  const paid = () => p.evaluate(() => ({ coins: G.state.coins, grade: G.state.daily.fest && G.state.daily.fest.grade }));
  /** 按住，等到 cond 成立再松手。 */
  const hold = async (at, cond) => { await touch('touchStart', at.x, at.y); await p.waitForFunction(cond, null, { polling: 'raf' }); await touch('touchEnd'); };

  // 冬至前一天：点台子只说明天来
  await day(5);
  await settle(p);
  const stall = await p.evaluate(() => { const o = G.map.objects.find((q) => q.act === 'fair'); return { x: (o.x + o.w / 2) * 16, y: (o.y + 0.5) * 16 }; });
  const s0 = await onScreen(p, stall.x, stall.y);
  await touch('touchStart', s0.x, s0.y); await p.waitForTimeout(60); await touch('touchEnd');
  await forward(p, () => G.Panels.isOpen(), 10);
  assert.match(await p.textContent('.fair .wok-tip'), /明天是冬至/);
  await p.waitForTimeout(500);
  await p.tap('.fair [data-a=close]');

  // 冬至当天：大按钮领过去，到了褶子就点一下
  await day(6);
  await p.evaluate(() => { G.state.inv.lamb = G.state.inv.radish = 9; });                       // 羊肉汤的料备齐了，才轮到过节
  await says(p, '冬至到了 · 去包饺子');
  await forward(p, () => G.Panels.isOpen(), 15);
  const before = (await paid()).coins;
  await p.tap('.fair [data-a=go]');
  const dough = await view(0.5, 0.5);
  for (let i = 0; i < 5; i++) {
    await p.waitForFunction((n) => { const g = G.Fair.current().g; return g.marks.length > n || g.u >= g.notches[n] - 0.012; }, i, { polling: 'raf' });
    if (await p.evaluate((n) => G.Fair.current().g.marks.length > n, i)) continue;      // 机器太忙，这一下错过了
    await touch('touchStart', dough.x, dough.y);
    await touch('touchEnd');
  }
  await p.waitForSelector('.fair.at-done');
  assert.ok(await p.evaluate(() => G.Fair.current().g.marks.some((m) => m > 0)), '包饺子一下也没点中');
  const after = await paid();
  assert.ok(after.coins > before && after.grade >= 0, '没领到节礼');
  assert.ok(await p.evaluate(() => G.state.known.dumplings && G.state.dishes.dumplings > 0), '没学会包饺子');
  await p.waitForTimeout(600);
  await p.tap('.fair [data-a=close]');
  assert.equal(await p.evaluate(() => G.Panels.isOpen()), false);

  // 新年：手指点在红包上才算
  await day(9);
  await p.evaluate(() => G.Panels.open('fair'));
  await p.tap('.fair [data-a=go]');
  for (const [x, y] of [[26, 45], [124, 45], [75, 89]]) { const at = await view(x / 150, y / 104); await touch('touchStart', at.x, at.y); await touch('touchEnd'); await p.waitForTimeout(80); }
  await p.waitForSelector('.fair.at-done');
  assert.ok((await paid()).grade >= 0, '红包没拆成');
  await p.waitForTimeout(600);
  await p.tap('.fair [data-a=close]');

  // 中秋：按住压模子，到金线松手
  await day(24);
  await p.evaluate(() => G.Panels.open('fair'));
  await p.tap('.fair [data-a=go]');
  const press = await view(0.4, 0.6);
  for (let i = 0; i < 3; i++) {
    await p.waitForFunction((n) => { const g = G.Fair.current().g; return g.marks.length === n && !g.rest; }, i, { polling: 'raf' });
    await hold(press, () => { const g = G.Fair.current().g; return g.v >= g.line - 0.03; });
  }
  await p.waitForSelector('.fair.at-done');
  assert.ok(await p.evaluate(() => G.Fair.current().g.marks.some((m) => m > 0)), '月饼一块也没压好');
  assert.ok(await p.evaluate(() => G.state.known.mooncake && G.state.dishes.mooncake > 0), '没学会做月饼');
  await p.waitForTimeout(600);
  await p.tap('.fair [data-a=close]');

  // 桂花落在树下，走过去就捡起来
  const had = await p.evaluate(() => { const s = G.state, q = G.Forage.spots(s)[0]; G.Actor.place(G.player, q.x, q.y); return s.inv.osmanthus || 0; });
  await p.waitForFunction((n) => (G.state.inv.osmanthus || 0) > n, had);
}

/** 去邻镇：驿站坐车 → 挨个问口味 → 叉三条鱼学菜 → 市集买料 → 坐车回来；人在外头，家里照常开着。 */
async function trip({ p, touch }) {
  await p.evaluate(() => {
    const s = G.state;
    Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 3, road: 3, house1: 2 });
    s.quest.index = 27; s.quest.done = false; s.draws = 99; s.flags.boat = true; s.day = 10; s.daily = G.newDaily(10); s.daily.plan = 'giant'; s.clock = 10; s.coins = 3000;
    s.inv.crucian = 30;
    for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
    G.Tale.visitor = G.Side.visitor = () => null;                                 // 故事里的客人不来：一回村就弹出他的话，后头点不着
    for (const t of G.TOWNS.sand.out.talks) s.towns.sand.said[t.id] = 1;          // 镇子外头的事另有一份，见 touch-out.cjs
    G.Residents.sync(s);
    s.residents[0].job = 'chef'; s.residents[1].job = 'waiter';
    G.Map.refresh(G.map, s);
    G.Residents.init(G.map, s);
    G.Restaurant.setOpen(s, true);
    G.Actor.place(G.player, 62, 21);
  });
  const keySays = (text) => p.waitForFunction((t) => document.querySelector('.act-key').textContent.includes(t), text);
  const settled = () => p.evaluate(layout);
  // 外地客人长什么样是按号头来的：哪个号都画得出来，也不会撞上故事里有名有姓的人
  assert.deepEqual(await p.evaluate(() => {
    const bad = [];
    for (const town of G.Town.IDS) for (let seed = -100; seed < 500; seed++) { try { G.Sprites.char(G.TownArt.stranger(town, seed)); } catch (e) { bad.push(`${town} ${seed} ${e.message}`); } }
    return bad;
  }), []);
  // 每处邻镇的地图上，样样东西都有画
  assert.deepEqual(await p.evaluate(() => {
    const bad = new Set(), here = G.map, env = { state: G.state, time: 0, frame: 0, look: '' };
    for (const id of G.Town.IDS) { G.map = G.TownMap.build(id, G.state); for (const o of G.map.objects) if (!G.Objects.sprite(o, env)) bad.add(`${id} ${o.kind}`); }
    G.map = here;
    return [...bad];
  }), []);

  // 站在驿站跟前，动作键打开它，挑月牙镇
  await keySays('驿站');
  await p.tap('.act-key');
  await p.waitForSelector('.dest');
  await p.tap('.dest [data-a=go][data-id=sand]');
  assert.equal(await p.evaluate(() => G.Town.at), 'sand');
  assert.ok(await p.isVisible('.scene canvas'), '路上该有几秒画面');
  await p.waitForSelector('.scene', { state: 'detached', timeout: 20000 });      // 不用点，自己走完；机器忙的时候画得慢，画面里的钟也跟着慢
  assert.equal(await p.evaluate(() => G.Sim.paused), false);
  assert.equal(await p.isVisible('.lamp'), false, '外镇点不着家里的灯笼');
  await p.waitForFunction(() => /家里/.test(document.querySelector('.ev.trip').textContent) && !document.querySelector('.ev.trip').hidden);
  assert.deepEqual((await settled()).bad, []);

  // 大按钮一个一个带过去问口味
  for (let i = 0; i < 5; i++) {
    await says(p, `问问口味 ${i}/5`);
    await forward(p, () => G.Panels.isOpen(), 40);
    assert.ok(await p.isVisible('.jot .taste'), '头一回该记一笔');
    await p.tap('.sheet [data-a=ok]');
  }
  assert.equal(await p.evaluate(() => G.Town.heard(G.state, 'sand')), 5);

  // 叉鱼：大按钮领到水边，再用动作键叉。大鱼要拉锯，在「拉大鱼」那段测，这里不碰
  await p.evaluate(() => { G.Fishing.bigChance = () => 0; Object.assign(G.FISH.loach, { cruise: 0, flee: 0, alert: 0 }); for (const f of G.fish) f.big = false;
    for (const sp of Object.keys(G.FISH)) if (sp !== 'loach' && G.FISH[sp].town === 'sand') G.FISH[sp].count = 0;
    G.fish = G.fish.filter((f) => f.sp === 'loach'); });      // 鱼不乱游，回回叉得着；泉眼里另外那种先捞走，后头数的都是银鳅
  await says(p, '叉银鳅 0/3');
  await forward(p, () => !G.player.moving && !G.player.intent, 20);
  for (let i = 0; i < 60 && (await p.evaluate(() => G.Town.fishes())) < 3; i++) {
    const near = await p.evaluate(() => { const n = G.Sim.near(); return n && n.kind; });
    if (near === 'fish') await p.tap('.act-key'); else { await p.evaluate(() => { const f = G.Fishing.nearest(G.player.x, G.player.y, Infinity, (q) => !G.Fishing.hidden(q)); if (f) G.Sim.navigate({ fish: f }); }); }
    await p.waitForTimeout(40);                                                   // 按键要过一帧才起作用
    await p.evaluate(() => { const q = G.player; let t = 0; do { G.Sim.update(1 / 60); t += 1 / 60; } while (t < 20 && (t < 0.5 || q.moving || q.intent || q.swing > 0 || G.spears.length)); });      // 至少让这一下做完
  }
  assert.ok(await p.evaluate(() => G.Town.pack.loach >= 3), '叉不到银鳅');
  // 顶栏写的是背着几条，背包里和家里的鱼篓分开
  await p.waitForFunction(() => document.querySelector('.res.fish b').textContent === `背着 ${G.Town.fishes()}`);
  assert.deepEqual((await settled()).bad, []);
  await p.evaluate(() => G.Panels.open('bag'));
  assert.match(await p.textContent('.sheet .body'), /背在身上的[\s\S]*银鳅[\s\S]*家里的鱼篓/);
  await p.tap('.sheet .x');
  await says(p, '找麻婶学菜');
  await forward(p, () => G.Panels.isOpen(), 40);
  await p.tap('.sheet [data-a=learn]');
  assert.ok(await p.evaluate(() => G.state.known.cumin_loach && G.Town.pack.cumin === 3));
  await p.tap('.sheet [data-a=ok]');
  await says(p, '逛逛市集');
  await forward(p, () => G.Panels.isOpen(), 40);
  await p.tap('.sheet [data-id=cumin][data-n="10"]');
  assert.equal(await p.evaluate(() => G.Town.pack.cumin), 13);
  await p.tap('.sheet .x');

  // 学会了菜，料也有了：再叉几条，家里的厨师开着店也拿不到
  await p.evaluate(() => { G.state.inv.cumin = 20; G.addItem(G.state, 'loach', 9); });
  const mine = await p.evaluate(() => G.Town.fishes());
  await p.evaluate(() => { const from = G.state.clock; while (G.state.clock < from + 0.5) G.Sim.update(1 / 30); });
  assert.deepEqual(await p.evaluate(() => [G.Town.fishes(), G.state.inv.loach || 0]), [mine, 0], '人还在镇上，鱼就让家里的厨师用掉了');

  // 人在外头这一阵，家里没停
  assert.ok(await p.evaluate(() => G.state.open && G.state.stats.servedToday > 0), '家里没接着开');

  // 在外头也能给家里的工程加急：面板关上，提示照出，字冒在自己头上（那座楼不在这张图里）
  for (const [id, word] of [['traps', '一共 2 只'], ['bazaar', '海湾大集开张了']]) {
    await p.evaluate((what) => {
      const s = G.state, R = G.Render, float = R.float;
      s.coins += 5000;
      s.sites = [{ id: what, toLevel: 1, hoursLeft: 1, hoursTotal: 3 }];
      R.float = (x, y, ...rest) => { globalThis.__float = [x - G.player.x, y - G.player.y].map(Math.round); R.float = float; float(x, y, ...rest); };
      G.Panels.open('build');
    }, id);
    await p.tap('.sheet [data-a=rush]');
    await p.waitForSelector('.sheet', { state: 'detached', timeout: 3000 });
    await p.waitForFunction((t) => document.querySelector('.toasts').textContent.includes(t), word);
    assert.deepEqual(await p.evaluate(() => globalThis.__float), [0, -46], id + ' 的字冒在哪儿');
  }
  await says(p, '回村');
  await forward(p, () => G.Panels.isOpen(), 40);
  assert.match(await p.textContent('.sheet .body'), /进账/);
  await p.tap('.sheet [data-a=back]');
  assert.equal(await p.evaluate(() => G.Town.at), '');
  await p.tap('.scene:not(.out) [data-a=skip]');                                  // 路上也能跳过
  assert.equal(await p.evaluate(() => G.state.inv.loach), mine, '带回来的鱼少了');
  await p.waitForFunction((n) => document.querySelector('.toasts').textContent.includes(`这趟带回银鳅 ×${n}`), mine);
  await p.waitForSelector('.scene', { state: 'detached' });
  assert.match(await p.textContent('.res.fish b'), /^\d+\/\d+$/);
  // 客人点了才用；用到最后一条，说一声下了哪道锅
  await p.evaluate(() => { const s = G.state; s.inv.loach = 1; s.inv.cumin = 5; G.Cooking.enqueue(s, 'cumin_loach', 1); });
  await p.waitForFunction(() => /最后一条银鳅下锅了，做的是孜然烤鳅/.test(document.querySelector('.toasts').textContent));
  assert.equal(await p.evaluate(() => G.Sim.paused && `停着，开着的是：${[...document.querySelectorAll('.scene, .sheet, .talk')].map((e) => e.textContent).join('｜')}`), false);
  assert.ok(await p.evaluate(() => Math.hypot(G.player.x - 62.5 * 16, G.player.y - 21.5 * 16) < 40), '该站在驿站跟前');
  assert.deepEqual((await settled()).bad, []);

  // 灶台上有这道菜了
  await p.evaluate(() => G.Panels.open('cook'));
  assert.ok((await p.textContent('.sheet .body')).includes('孜然'), '菜单上没有当地菜');
}

/** 会的菜过了三十道，灶台上能只看一类；没有的那类不出按钮，换到菜单还是那一类，关了再开又是全部。菜少的时候没有这一排。 */
async function sieve({ p }) {
  const names = () => p.$$eval('.recipes .food .name', (l) => l.map((e) => e.firstChild.textContent.trim())), chips = () => p.$$eval('.kinds button', (l) => l.map((e) => e.textContent));
  await p.evaluate(() => { const s = G.state; s.day = 10; s.buildings.stove = 5; G.Panels.open('cook'); });
  const few = await names();
  assert.ok(few.length <= 30);
  assert.deepEqual(await chips(), []);
  await p.evaluate(() => { G.Panels.close(); for (const id of G.RECIPE_ORDER) if (!G.TOWNS[G.RECIPES[id].town]) { G.state.known[id] = 1; G.state.terms[id] = 1; } G.Panels.open('cook'); });
  assert.deepEqual(await chips(), ['全部', '河里', '海里', '地里', '时令']);
  const all = await names();
  await p.tap('.kinds [data-id=farm]');
  const farm = await names();
  assert.ok(farm.length > 8 && farm.length < all.length / 2 && farm.includes('烤玉米') && !farm.includes('烤小鱼'), farm.join(' '));
  await p.tap('.filters [data-a=menu]');
  assert.deepEqual([(await names()).sort(), await p.getAttribute('.kinds [data-id=farm]', 'aria-pressed')], [farm.sort(), 'true']);
  assert.deepEqual(await p.$$eval('.kinds button', (l) => l.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 38 || r.width < 38 || r.left < 0 || r.right > innerWidth; }).length), 0, '按钮够大，不出屏幕');
  await p.tap('.kinds [data-id=""]');
  assert.equal((await names()).length, all.length);
  await p.tap('.sheet .x');
}

/** 改良菜：在灶台加料、请人尝，攒够星跟掌勺的学第二道、盘下分店，第二天早上收账。 */
async function flavor({ p }) {
  await p.evaluate(() => {
    const s = G.state;
    Object.assign(s.buildings, { restaurant: 5, stove: 4, workshop: 3, storage: 4, road: 3 });
    s.quest.index = 27; s.quest.done = false; s.draws = 99; s.flags.boat = true; s.day = 10; s.daily = G.newDaily(10); s.daily.plan = 'giant'; s.clock = 10; s.coins = 60000; s.wood = s.stone = 160;
    for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
    Object.assign(s.towns.sand, { been: 1, trade: 1, heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 } });
    s.known.cumin_loach = 1;
    Object.assign(s.inv, { crucian: 6, carp: 3, bass: 3, veg: 8, rice: 6, cumin: 3, chili: 1, soy: 0 });
    G.Map.refresh(G.map, s);
    G.Panels.open('cook');
  });
  const body = () => p.textContent('.sheet .body'), stars = () => p.evaluate(() => G.Flavor.total(G.state, 'sand'));

  // 五处都去过、星数到了两位，一排名字还是各占各的一块
  assert.ok(await p.isVisible('.filters [data-a=flavor] .hot'));
  await p.evaluate(() => { const F = G.Flavor, five = () => ['sand', 'snow', 'sand', 'snow', 'sand']; window.kept = [G.Town.list, F.towns, F.total]; G.Town.list = F.towns = five; F.total = () => 48; });
  await p.tap('.filters [data-a=flavor]');
  assert.deepEqual(await p.evaluate(() => {
    const range = document.createRange();
    [G.Town.list, G.Flavor.towns, G.Flavor.total] = window.kept;
    return [...document.querySelectorAll('.fl-towns button')].filter((b) => { range.selectNodeContents(b); const q = range.getBoundingClientRect(), k = b.getBoundingClientRect(); return q.left < k.left || q.right > k.right || q.bottom > k.bottom; }).map((b) => b.textContent);
  }), []);
  await p.tap('.filters [data-a=known]');

  // 页签上有红点，翻过去：没去过的镇点不了
  await p.tap('.filters [data-a=flavor]');
  assert.ok(await p.isDisabled('.fl-towns [data-id=snow]'));
  await p.tap('.fl-dishes [data-id=grilled_fish]');
  assert.match(await p.textContent('.fl-title'), /烤小鱼/);
  const hits = () => p.locator('.fl-bar.hit').count(), more = (k) => p.tap(`[data-a=fl-more][data-id=${k}]`), less = (k) => p.tap(`[data-a=fl-less][data-id=${k}]`);
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.fl-bars button, .fl-adds .cell')].filter((b) => { const q = b.getBoundingClientRect(); return q.width < 43.5 || q.height < 43.5; }).map((b) => b.dataset.a + b.dataset.id)), [], '手指点得准');

  // 一味一味地加，减一下拿出来：怎么试都不花钱
  await more('salt');
  await more('aroma'); await more('aroma'); await more('aroma');
  assert.equal(await p.locator('.fl-bar.aroma .add').count(), 3, '香味长三格');
  await less('aroma');
  assert.equal(await p.locator('.fl-bar.aroma .add').count(), 2);
  // 重料一份顶两份；多点一下，放得下就再放
  await p.tap('.fl-adds [data-id=chili]');
  assert.equal(await p.locator('.fl-bar.hot .add').count(), 2);
  assert.equal(await hits(), 5, '五样都该正好');
  assert.deepEqual(await p.evaluate(() => [G.state.inv.soy, G.state.coins]), [0, 60000]);
  // 请人尝：手上没有的，货郎一并补上，按钮上写着多少钱
  assert.match(await p.textContent('[data-a=fl-try]'), /22/);
  await p.tap('[data-a=fl-try]');
  assert.match(await body(), /就是这个味/);
  assert.ok(await p.isVisible('.fl-said .fl-seal'), '盖上「正好」的印');
  assert.equal(await stars(), 3);
  assert.deepEqual(await p.evaluate(() => [G.state.coins, ...['crucian', 'chili', 'soy', 'cumin'].map((it) => G.state.inv[it])]), [59978, 5, 0, 0, 3]);
  assert.match(await body(), /攒够 3 星/);

  // 底味带甜的，减得掉；拼准三道以后，一把就放好，尝完接着下一道
  await p.tap('.fl-dishes [data-id=carp_soup]');
  await less('sweet');
  assert.ok(await p.isVisible('.fl-bar.sweet.hit .cut'), '甜味去掉了');
  assert.ok(await p.isDisabled('[data-a=fl-less][data-id=sweet]'), '没得再减');
  assert.equal(await p.isVisible('[data-a=fl-match]'), false);
  await p.evaluate(() => { for (const id of ['salt_shrimp', 'big_soup']) { const m = G.Flavor.match('sand', id); G.state.flavor.sand[id] = { star: 3, add: m.add, cut: m.cut }; } });
  await p.tap('.filters [data-a=flavor]');
  await p.tap('[data-a=fl-match]');
  assert.equal(await hits(), 5);
  await p.tap('[data-a=fl-try]');
  assert.equal(await p.evaluate(() => G.Flavor.exacts(G.state, 'sand')), 4);
  await p.tap('[data-a=fl-next]');
  assert.doesNotMatch(await p.textContent('.fl-title'), /鲤鱼汤/, '换到下一道');
  await p.evaluate(() => { const f = G.state.flavor.sand; for (const id of Object.keys(f)) if (id !== 'grilled_fish') delete f[id]; G.state.coins = 60000; });

  // 离开再回来，做得怎么样还记着
  await p.tap('.filters [data-a=known]');
  assert.ok(await p.isVisible('.kitchen'));
  await p.tap('.filters [data-a=flavor]');
  assert.equal(await p.isVisible('.kitchen'), false);
  await p.tap('.sheet .x');

  // 攒够了星再去一趟：先学第二道菜，再盘铺子
  await p.evaluate(() => {
    const s = G.state;
    let n = 0;
    for (const id of G.RECIPE_ORDER) if (!s.flavor.sand[id] && !G.RECIPES[id].town && n < 4) { s.flavor.sand[id] = { star: 3, add: ['cumin'] }; n++; }
    for (const t of G.TOWNS.sand.out.talks) s.towns.sand.said[t.id] = 1;          // 镇子外头的事另有一份，见 touch-out.cjs
    G.Town.go('sand');
  });
  await p.tap('.scene:not(.out) [data-a=skip]');
  await p.waitForSelector('.scene', { state: 'detached' });
  await says(p, '找麻婶学菜');
  await forward(p, () => G.Panels.isOpen(), 40);
  await p.tap('.sheet [data-a=learn]');
  assert.ok(await p.evaluate(() => G.state.known.chili_loach));
  await p.tap('.sheet [data-a=ok]');
  await says(p, '盘下铺子');
  await forward(p, () => G.Panels.isOpen(), 40);
  assert.match(await body(), /15\/15/);
  await p.tap('.sheet [data-a=open]');
  assert.deepEqual(await p.evaluate(() => [G.state.branch.sand, G.state.coins, G.map.objects.find((o) => o.act === 'branch').open]), [10, 30000, true]);
  assert.match(await p.textContent('.sheet .head'), /分店/);
  await p.tap('.sheet [data-a=ok]');
  await says(p, '回村');
  await p.evaluate(() => { G.Panels.close(); G.Town.back('ride'); G.Scenes.skip(); });

  // 过一夜：账和货都送来了
  const coins = await p.evaluate(() => { const s = G.state; G.Restaurant.setOpen(s, false); G.customers.length = 0; s.inv.loach = 0; const c = s.coins; G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close(); return c; });
  assert.equal(await p.evaluate(() => G.state.day), 11);
  assert.deepEqual(await p.evaluate(() => G.state.daily.branch), { sand: 3000 });
  assert.ok(await p.evaluate((c) => G.state.coins >= c + 3000 - 400 && G.state.inv.loach === 6, coins), '分店的账没送到');
  await p.waitForFunction(() => /月牙镇分店 \+3000/.test(document.querySelector('.toasts').textContent));
}

/** 大集那几段共用：集市开到顶，任务和别的杂事都不来抢按钮。 */
const bay = (p, day, clock) => p.evaluate(([d, at]) => {
  const s = G.state;
  Object.assign(s.buildings, { restaurant: 6, stove: 4, workshop: 3, storage: 4, road: 3, bazaar: 5 });
  s.quest.index = 27; s.quest.done = false; s.draws = 99; s.flags.boat = true; s.day = d; s.daily = G.newDaily(d); s.daily.plan = 'giant'; s.daily.boat.gone = true; s.clock = at; s.coins = 3000; s.rep = 60;
  for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
  for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
  G.Map.refresh(G.map, s);
  G.Bazaar.init(G.map, s);
}, [day, clock]);
/** 走到一个摊子跟前，等动作键认出它。 */
async function stand(p, id, word) {
  await p.evaluate((n) => { const o = G.map.objects.find((q) => q.act === 'bazaar' && q.id === n), t = G.Map.standTile(G.map, o, G.player.x, G.player.y); G.Actor.place(G.player, t.x, t.y); }, id);
  await p.waitForFunction((w) => document.querySelector('.act-key').textContent.includes(w), word);
  await settle(p);
}
/** 小窗的画面里第 (x, y) 个像素在屏幕上哪里。 */
const inView = (p, x, y) => p.evaluate(([a, b]) => { const v = document.querySelector('.wok-view canvas'), r = v.getBoundingClientRect(); return { x: r.left + r.width * a / v.width, y: r.top + r.height * b / v.height }; }, [x, y]);

/** 大集上买卖：大按钮带去自家摊位，讲价成交；收货摊卖木头；鲜货摊买一包；彩头换摆设；布庄裁衣裳。 */
async function market({ p }) {
  await bay(p, 12, 15);
  await p.evaluate(() => { const s = G.state; s.inv = { carp: 12, veg: 5 }; s.wood = 60; });
  await says(p, '去摆摊卖货');
  await forward(p, () => G.Panels.isOpen(), 60);
  assert.equal(await p.locator('.hg-pool .cell').count() >= 3, true);
  assert.ok(await p.isHidden('[data-a=call]').catch(() => true), '还没摆东西，不能请人');
  await p.tap('.hg-pool [data-id=carp]');
  await p.tap('.hg-pool [data-id=wood]');
  assert.deepEqual(await p.evaluate(() => G.state.bazaar.tray), ['carp', 'wood']);
  const deal = () => p.evaluate(() => { const d = G.BazaarUI.current().deal; return d && { state: d.state, offer: d.offer, item: d.item, n: d.n, face: d.face }; });
  // 头一位：加一回，成交
  await p.tap('[data-a=call]');
  await p.evaluate(() => { G.BazaarUI.current().deal.limit = 2; });
  const first = await deal(), had = await p.evaluate((it) => G.Bazaar.stock(G.state, it), first.item);
  await p.waitForTimeout(450);
  await p.tap('[data-a=more]');
  const raised = await deal();
  assert.ok(raised.offer > first.offer && raised.state === 'talk', '该加了价');
  await p.waitForTimeout(450);
  await p.tap('[data-a=accept]');
  assert.deepEqual(await p.evaluate((it) => [G.state.coins, G.state.bazaar.sold, G.Bazaar.stock(G.state, it)], first.item), [3000 + raised.offer, raised.offer, had - first.n]);
  // 第二位：一直加，他走了，东西还在
  await p.tap('[data-a=call]');
  const second = await deal(), kept = await p.evaluate((it) => G.Bazaar.stock(G.state, it), second.item);
  for (let i = 0; i < 9 && (await deal()).state === 'talk'; i++) { await p.waitForTimeout(400); await p.tap('[data-a=more]'); }
  assert.equal((await deal()).state, 'gone');
  assert.equal(await p.evaluate((it) => G.Bazaar.stock(G.state, it), second.item), kept);
  assert.equal(await p.evaluate(() => G.Bazaar.guests(G.state)), 4, '赶集的日子六位，来过两位');
  await p.tap('.sheet .x');

  // 收货摊：按钮上写多少，就到手多少
  await stand(p, 'buy', '卖东西');
  await p.tap('.act-key');
  const sell = p.locator('[data-a=sell][data-id=wood]').last(), quote = +(await sell.locator('small').textContent()).replace('+', ''), was = await p.evaluate(() => G.state.coins);
  await sell.tap();
  assert.deepEqual(await p.evaluate(() => [G.state.coins, G.state.wood]), [was + quote, 0]);
  await p.tap('.sheet .x');

  // 鲜货摊
  await stand(p, 'fresh', '买鲜货');
  await p.tap('.act-key');
  const pack = await p.evaluate(() => { const d = G.Bazaar.deals(G.state)[0]; return { item: d.item, n: d.n, price: d.price, coins: G.state.coins, stock: G.Bazaar.stock(G.state, d.item) }; });
  await p.tap('[data-a=buy][data-i="0"]');
  assert.deepEqual(await p.evaluate((it) => [G.state.coins, G.Bazaar.stock(G.state, it)], pack.item), [pack.coins - pack.price, pack.stock + pack.n]);
  await p.tap('.sheet .x');

  // 彩头铺：彩头不够点不动，够了换一件，大堂里就有
  await stand(p, 'prize', '换彩头');
  await p.tap('.act-key');
  await p.tap('.pz-tabs [data-id=old]');
  assert.ok(await p.isDisabled('[data-a=redeem][data-id=chime]'));
  await p.evaluate(() => { G.state.bazaar.tokens = 25; G.Panels.redraw(); });
  await p.tap('[data-a=redeem][data-id=chime]');
  assert.deepEqual(await p.evaluate(() => [G.state.bazaar.tokens, !!G.state.bazaar.decor.chime]), [0, true]);
  await p.waitForFunction(() => /贝壳风铃摆进大堂了/.test(document.querySelector('.toasts').textContent));
  await p.tap('.sheet .x');

  // 布庄：挑一身，裁了当场换上；再从底下那颗按钮到衣橱里，换回平常那身
  await stand(p, 'cloth', '看衣裳');
  await p.tap('.act-key');
  await p.evaluate(() => { G.state.coins = 1500; G.Panels.redraw(); });
  await p.tap('.cl-card[data-id=bamboo]');
  await p.tap('[data-a=hers][data-id=bamboo]');
  assert.deepEqual(await p.evaluate(() => [G.state.coins, G.state.bazaar.wear]), [0, 'bamboo']);
  await p.tap('.sheet .body [data-a=closet]');
  await p.tap('.wr-card[data-id=""]');
  assert.equal(await p.evaluate(() => G.state.bazaar.wear), '');
}

/** 三样游艺：套圈往后拉再松手，捞金鱼对准了按下去，赛螃蟹点哪条道换到哪条道。 */
async function games({ p, touch }) {
  await bay(p, 10, 15);
  const job = () => p.evaluate(() => { const j = G.PlayUI.current(), g = j.g; return { phase: j.phase, left: g.left, score: g.score, hits: g.hits, got: g.got, lane: g.lane, at: g.at, done: g.done, tokens: G.state.bazaar.tokens, coins: G.state.coins }; });
  const start = async (id, word) => {
    await stand(p, id, word);
    await p.tap('.act-key');
    await p.waitForSelector('.pl-demo');                                          // 先看人玩一把
    await p.tap('.wok-foot [data-a=go]');
    assert.equal((await job()).phase, 'play');
  };
  const over = async () => { await p.waitForFunction(() => G.PlayUI.current().phase === 'done', null, { timeout: 15000 }); await p.waitForTimeout(500); };

  // 套圈：瞄着一只泥人，算好该往后拉多少，真拉、真松
  await start('toss', '套圈');
  assert.equal((await job()).coins, 2960, '一把 40 金币');
  for (let i = 0; i < 5; i++) {
    const pull = await p.evaluate(() => { const g = G.PlayUI.current().g, q = g.pegs.find((k) => !k.gone && k.kind !== 'goose'), v = document.querySelector('.wok-view canvas'), d = G.Play.pull(g, q.x, q.y), k = v.getBoundingClientRect().width / 150; return { dx: d.dx * k, dy: d.dy * k }; });
    const from = await inView(p, 75, 70);
    await touch('touchStart', from.x, from.y);
    await touch('touchMove', from.x + pull.dx / 2, from.y + pull.dy / 2);
    await touch('touchMove', from.x + pull.dx, from.y + pull.dy);
    await touch('touchEnd');
    await p.waitForFunction((n) => { const g = G.PlayUI.current().g; return g.left === n && !g.ring; }, 4 - i);
  }
  const rings = await job();
  assert.ok(rings.hits.length >= 4, `瞄准了还只套中 ${rings.hits.length} 个`);
  await over();
  assert.equal((await job()).tokens, rings.score);
  assert.match(await p.textContent('.wok-tip'), /套中泥人/);
  await p.tap('.wok-foot [data-a=close]');

  // 捞金鱼：跟着最近的一条，按下去再松手
  await start('scoop', '捞金鱼');
  for (let i = 0; i < 12 && (await job()).phase === 'play' && !(await job()).got.length; i++) {
    const f = await p.evaluate(() => { const g = G.PlayUI.current().g; return g.fish.map((q) => ({ x: q.x, y: q.y, s: q.kind === 'red' ? 0 : 1 })).filter((q) => q.x > 24 && q.x < 126 && q.y > 30 && q.y < 80).sort((a, b) => a.s - b.s)[0]; });
    if (!f) { await p.waitForTimeout(200); continue; }
    const at = await inView(p, f.x, f.y);
    await touch('touchStart', at.x, at.y);
    await p.waitForTimeout(260);
    await touch('touchEnd');
    await p.waitForTimeout(120);
  }
  assert.ok((await job()).got.length > 0, '一条都捞不着');
  await p.waitForFunction(() => { const j = G.PlayUI.current(); if (j.phase === 'play') for (let i = 0; i < 20; i++) G.PlayUI.update(0.1); return j.phase === 'done'; });
  assert.ok(await p.evaluate(() => G.state.bazaar.decor.tank), '头一条金鱼送鱼缸');
  await p.waitForTimeout(500);
  await p.tap('.wok-foot [data-a=close]');

  // 赛螃蟹：点第三条道就跑到第三条；按钮一次换一条；跑到头出名次
  await start('crab', '赛螃蟹');
  await p.waitForFunction(() => { const g = G.PlayUI.current().g; return g.t > 1.6; });
  for (const lane of [2, 0]) {
    const at = await p.evaluate((l) => { const o = G.PlayArt.COURSE.crab; return { x: 90, y: o.top + (l + 0.5) * o.size }; }, lane), q = await inView(p, at.x, at.y);
    await touch('touchStart', q.x, q.y); await touch('touchEnd');
    await p.waitForFunction((l) => G.PlayUI.current().g.lane === l, lane);
  }
  await p.tap('[data-a=shift][data-n="1"]');
  await p.waitForFunction(() => G.PlayUI.current().g.lane === 1);
  await p.waitForFunction(() => { const j = G.PlayUI.current(); if (j.phase === 'play') for (let i = 0; i < 20; i++) G.PlayUI.update(0.05); return j.phase === 'done'; });
  assert.match(await p.textContent('.wok-grade'), /第.名/);
  await p.waitForTimeout(500);
  await p.tap('.wok-foot [data-a=go]');                                           // 再来一把
  assert.equal((await job()).phase, 'play');
  await p.evaluate(() => { const j = G.PlayUI.current(); while (j.phase === 'play') G.PlayUI.update(0.1); });
  await p.waitForTimeout(500);
  await p.tap('.wok-foot [data-a=close]');
  assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false);
  assert.deepEqual((await p.evaluate(layout)).bad, []);
}

/** 晚上：大按钮带去看戏，一句一句点完，小费多三成；再去坐观海轮。 */
async function evening({ p }) {
  await bay(p, 9, 18.5);
  await p.evaluate(() => { const s = G.state; s.daily.fest.id = G.Fest.today(s) || ''; G.Restaurant.setOpen(s, false); });
  await p.waitForFunction(() => /戏台开锣了/.test(document.querySelector('.toasts').textContent) || !!G.Bazaar.show(G.state));
  await p.evaluate(() => { const o = G.map.objects.find((q) => q.act === 'bazaar' && q.id === 'stage'); G.Sim.visit(o); });
  await forward(p, () => G.Panels.isOpen(), 60);
  await p.tap('[data-a=watch]');
  const play = await p.evaluate(() => G.BazaarUI.current().play), lines = await p.evaluate((id) => G.PLAYS[id].lines.length, play);
  for (let i = 0; i < lines; i++) { await p.waitForTimeout(380); await p.tap('[data-a=next]'); }
  assert.match(await p.textContent('.wok-tip'), /叫好/);
  assert.deepEqual(await p.evaluate((id) => [G.state.daily.bazaar.show, G.state.bazaar.shows[id], G.Bazaar.tip(G.state) >= 1.3], play), [play, 1, true]);
  await p.tap('.wok-foot [data-a=close]');

  await stand(p, 'sky', '坐一圈');
  await p.tap('.act-key');
  await p.tap('[data-a=ride]');
  await p.evaluate(() => { for (let i = 0; i < 40; i++) G.BazaarUI.update(0.1); });
  assert.ok((await p.textContent('.op-line')).length > 4, '转到半腰该说句话');
  await p.evaluate(() => { for (let i = 0; i < 100; i++) G.BazaarUI.update(0.1); });
  assert.match(await p.textContent('.wok-tip'), /浑身轻快/);
  assert.ok(await p.evaluate(() => G.Town.boost(G.player, G.state) > 1.1), '今天该走得快些');
  await p.tap('.wok-foot [data-a=close]');
  assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false);
}

/** 面板里钉着不动的条（页签、灶台、彩头铺的大图、出海的按钮）都得在确认框底下，不然那两个按钮让它们盖住，按不着。云端随时会问，哪块面板开着都可能碰上。 */
async function asked({ p }) {
  await p.evaluate(() => {
    const s = G.newState();
    Object.assign(s, { day: 36, clock: 15, coins: 900000, wood: 900, stone: 900, draws: 99, news: 99, daily: G.newDaily(36) });
    s.tale.from = 1; s.tale.read = 9; s.quest.index = 27; s.flags.told = 99;
    for (const id of G.RECIPE_ORDER) if (!G.TOWNS[G.RECIPES[id].town]) s.known[id] = 1;
    G.Main.begin(s);
  });
  await p.waitForFunction(() => G.LATE && !G.LATE.length);
  const [pinned, hid] = await p.evaluate(() => {
    const pinned = [], hid = [];
    for (const name of ['cook', 'people', 'wear', 'prize', 'zhou', 'sea', 'build', 'bag', 'settings', 'plan', 'quest']) {
      G.Panels.open(name);
      const { body, sheet } = G.Panels.cur;
      for (const a of sheet.getAnimations()) a.finish();      // 正升上来的那一下自成一层，压不着别人
      if ([...body.querySelectorAll('*')].some((e) => getComputedStyle(e).position === 'sticky')) pinned.push(name);
      for (const at of [0, 1e5]) {
        body.scrollTop = at;
        G.Panels.confirm({ title: '问一句', text: '头一行\n第二行\n第三行' });
        const box = document.querySelector('[role=alertdialog]'), r = box.getBoundingClientRect();
        for (let i = 1; i < 200; i++) if (!box.contains(document.elementFromPoint(r.left + r.width * (i % 10 + 0.5) / 10, r.top + r.height * (Math.floor(i / 10) + 0.5) / 20))) { hid.push(name); break; }
        box.querySelector('[data-a=no]').click();
      }
      G.Panels.shut();
    }
    return [pinned, [...new Set(hid)]];
  });
  assert.ok(pinned.length > 4, `带着钉住的条的才查得出来：${pinned}`);
  assert.deepEqual(hid, []);
}

firstOrder.indoors = true;
tale.opening = true;
const PARTS = { '确认框在最上头': asked, '大集上买卖': market, '大集的游艺': games, '大集的晚上': evening, '一年的故事': tale, '连不上字体也能开局': slowFont, '有文件没下载下来': missing, '换版那一刻': swap, '外镇的画晚到': later, '标题页不存档': peek, '老存档换新版': whatsNew, '支线故事': side, '点、按、拖': presses, '摇杆、看别处、动作键': stick, '从开局到首单': firstOrder, '第二天早上': morning, '收了市去砍树': closeUp, '拉大鱼': bigFish, '馋猫': thief, '二楼客栈': lodge, '过节': festival, '去邻镇': trip, '灶台只看一类': sieve, '改良菜': flavor, '断货补货': restock, '渔火和各种屏幕的布局': lantern };

// 别的段落各自放一个文件：tests/touch-名字.cjs 导出 (kit) => ({ '段名': async ({ p, touch, fingers }) => { … } })，函数上可以挂 indoors、opening
const KIT = { assert, WIDE, TALL, skip, open, forward, settle, onScreen, says, layout, wok };
for (const f of require('node:fs').readdirSync(__dirname).filter((n) => /^touch-.+\.cjs$/.test(n))) Object.assign(PARTS, require('./' + f)(KIT));

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const [k, n] = (process.env.TOUCH_PART || '1/1').split('/').map(Number);      // TOUCH_PART=1/3：分成三份，只跑第一份
    const todo = Object.keys(PARTS).filter((name) => name.includes(process.argv[2] || '')).filter((_, i) => i % n === k - 1);
    await Promise.all(Array.from({ length: +process.env.TOUCH_PAGES || 8 }, async () => { for (let name = todo.shift(); name; name = todo.shift()) {      // 一次最多开 8 个页面，挤多了掌勺会点慢
      const t = Date.now();
      try {
        const page = await open(browser, PARTS[name]);
        await PARTS[name](page);
        await page.close();
        console.log(`✔ ${name}（${((Date.now() - t) / 1000).toFixed(0)} 秒）`);
      } catch (e) {
        console.error(`✖ ${name}\n`, e);
        process.exitCode = 1;
      }
    } }));
  } finally { await browser.close(); }
})();
