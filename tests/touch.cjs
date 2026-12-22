'use strict';
// 可选的 Chrome 触摸回归测试。运行前在仓库根目录 npm install --no-save playwright-core
// 分成互不相干的几段，各开一个页面同时跑。只跑某一段：node tests/touch.cjs 馋猫
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');

const PAGE = pathToFileURL(resolve(__dirname, '../index.html')).href;
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

/** 屏幕上的零件有没有互相压住、有没有跑出屏幕（在页面里执行）。 */
function layout() {
  const names = ['.time', '.stars', '.gear', '.coin', '.wood', '.stone', '.res.fish', '.tickets', '.quest', '.route', '.ev.glow', '.ev.run', '.ev.book', '.ev.feast', '.lamp-art', '.combo b', '.service', '.btn.open', '.btn.build', '.btn.people', '.btn.bag'];
  const seen = [];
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
async function open(browser, { indoors, opening }) {
  const p = await browser.newPage(PHONE);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_(FAILED|INTERNET_DISCONNECTED|NAME_NOT_RESOLVED)/.test(m.text())) errors.push(m.text()); });      // 只有字体要联网，取不到不算错
  await p.goto(PAGE);
  p.setDefaultTimeout(20000);
  await p.tap('[data-a=start]');
  assert.equal(await p.evaluate(() => G.Scenes.on()), true, '新的一局先放开场');
  if (!opening) {
    await skip(p);
    assert.equal(await p.evaluate(() => G.Home.inside), true, '该在小屋里醒来');
  }
  if (!opening && !indoors) await p.evaluate(() => G.Home.leave());
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{x,y}],
  });
  const close = async () => { assert.deepEqual(errors, []); await p.close(); };
  return { p, touch, close };
}

/** 没有操作要测、只是在等（走路、吃饭）的时候，让世界快进，直到 cond 成立。 */
async function forward(p, cond, seconds = 60) {
  const ok = await p.evaluate(`(() => { const ok = ${cond}; for (let t = 0; t < ${seconds} && !ok(); t += 1 / 60) G.Sim.update(1 / 60); return ok(); })()`);
  assert.ok(ok, `等了 ${seconds} 秒也没等到：${cond}`);
}

/** 等镜头停稳：把主角挪了地方以后，屏幕上的位置要过一两帧才算数。 */
const settle = (p) => p.waitForFunction(() => {
  const a = G.Render.toWorld(0, 0), b = window.lastCam;
  window.lastCam = a;
  return !!b && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) < 0.01 && Math.abs(G.Render.toWorld(innerWidth / 2, innerHeight / 2).y - G.player.y) < 80;
}, null, { polling: 'raf' });

/** 世界里的一点现在在屏幕上哪里。 */
const onScreen = (p, x, y) => p.evaluate(([wx, wy]) => {
  const a = G.Render.toWorld(0, 0), b = G.Render.toWorld(100, 100);
  return { x: (wx - a.x) / (b.x - a.x) * 100, y: (wy - a.y) / (b.y - a.y) * 100 };
}, [x, y]);
/** 大按钮上写着什么；says 等它写上这几个字再点。 */
const says = async (p, text) => {
  await p.waitForFunction((t) => { const b = document.querySelector('.service'); return !b.hidden && b.textContent.includes(t); }, text);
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
  await p.evaluate(() => G.Home.leave());
  await settle(p);
  await touch('touchStart', 98, 383);
  await touch('touchMove', 180, 500);
  await touch('touchEnd');
  assert.equal(await p.evaluate(() => G.player.intent?.type), 'move');
}

/** 掌勺：下锅，指针扫进金色就点一下，两下出锅，直接端给点它的客人。 */
async function wok({ p, touch }) {
  await p.tap('.wok [data-a=go]');
  const at = await p.evaluate(() => { const r = document.querySelector('.wok-view').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const stew = await p.evaluate(() => G.Arcade.current().g.style === 'stew');
  for (let i = 0; !stew && i < 2; i++) {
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

/** 第二天在屋里醒来：抽签、挑一张订桌的条子、出门；顶上记着这一桌，点它就去凑缺的料。 */
async function morning({ p }) {
  await p.evaluate(() => {
    const s = G.state;
    s.stats.served = 9; s.draws = 99; s.flags.wished = true;
    G.Tale.read(s, 0);                                                     // 头一封信已经读过了
    G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close();
    s.inv = {}; s.wood = 0;
  });
  await says(p, '看看墙上的灯');                                             // 第 2 天还没看过心愿单，先指一回
  await forward(p, () => G.Panels.current() === 'hopes');
  await p.waitForTimeout(600);
  await p.tap('.sheet .x');
  await says(p, '抽今天的签');
  await p.waitForSelector('.pick-sheet .pick');
  await p.waitForTimeout(700);
  await p.locator('.pick').first().tap();
  await says(p, '看看桌上的条子');
  await p.waitForSelector('.pick.book');
  await p.waitForTimeout(700);
  assert.equal(await p.locator('.pick.book').count(), 2);
  await p.locator('.pick.book').first().tap();
  assert.equal(await p.evaluate(() => G.Booking.today(G.state).at), 12);
  await says(p, '出门');
  await forward(p, () => !G.Home.inside);
  await p.waitForSelector('.ev.book');
  assert.match(await p.locator('.ev.book').innerText(), /中午 12 点订桌/);
  const lack = await p.evaluate(() => G.Booking.lack(G.state));
  await p.tap('.ev.book');
  await forward(p, () => G.player.intent || G.state.stats.caughtToday > 0 || G.Panels.isOpen());
  assert.ok(lack, '料还没备，该说缺哪样');
}

/** 任务要去砍树、店又开着：没客人的时候箭头写“歇业”，点了先收牌子再去；有客人就只指店里的事，任务条让开。 */
async function closeUp({ p }) {
  await p.evaluate(() => {
    const s = G.state;
    s.day = 2; s.daily.weather = '晴天'; s.clock = 15;
    s.stats.served = 9; s.draws = 99; s.flags.wished = true;
    s.quest = { index: G.QUESTS.findIndex((q) => q.id === 'wood12'), done: false };
    s.wood = 0; s.inv = { crucian: 9 };
    G.Actor.place(G.player, 23, 14);
    G.Restaurant.arrivalRate = () => 0;
    G.Restaurant.setOpen(s, true);
    G.UI.refresh();
  });
  await p.waitForFunction(() => document.querySelector('.route').textContent.includes('歇业'));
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
  await p.waitForSelector('.route');
  await p.tap('.route');
  assert.equal(await p.evaluate(() => G.state.open), false);
  await forward(p, () => G.state.wood > 0);
}

/** 断货了：跟着按钮收鱼笼、去灶台、煮一大锅；再用手指直接点笼子收一回。 */
async function restock({ p, touch }) {
  await p.evaluate(() => {
    const s = G.state;
    s.trap.hauls = 1;
    s.trap.fish = { crucian: 5, shrimp: 5 };
    s.clock = 8; s.open = true;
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
    s.glow = 100;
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
    G.Sim.paused = true;
    G.UI.refresh();
  });
  for (const [width, height] of [[390, 844], [375, 667], [844, 390], [640, 360], [320, 640], [1024, 768], [768, 1024]]) {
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
  await p.touchscreen.tap(195, 300);                                       // 这句长，还没出完：先全出来
  assert.equal(await p.evaluate(hidden), '');
  assert.equal(await line(), second);
  for (let i = 0; i < 60 && await p.evaluate(() => G.Scenes.on()); i++) { await p.waitForTimeout(190); await p.touchscreen.tap(195, 300); }
  assert.deepEqual(await p.evaluate(() => [G.Scenes.on(), G.state.tale.from, G.Home.inside, G.Sim.paused]), [false, 1, true, false], '放完在小屋里醒来');
  await p.waitForSelector('.scene', { state: 'detached' });

  const at = await p.evaluate(() => { const o = G.Home.map.objects.find((q) => q.act === 'hopes'); return { x: (o.x + o.w / 2) * G.TILE, y: o.y * G.TILE - 14 }; });      // 灯挂在窗户上头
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
  await says(p, '去接他');
  await forward(p, () => G.Scenes.on());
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

firstOrder.indoors = true;
tale.opening = true;
const PARTS = { '一年的故事': tale, '连不上字体也能开局': slowFont, '标题页不存档': peek, '点、按、拖': presses, '从开局到首单': firstOrder, '第二天早上': morning, '歇业去砍树': closeUp, '拉大鱼': bigFish, '馋猫': thief, '断货补货': restock, '渔火和各种屏幕的布局': lantern };

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await Promise.all(Object.keys(PARTS).filter((name) => name.includes(process.argv[2] || '')).map(async (name) => {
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
    }));
  } finally { await browser.close(); }
})();
