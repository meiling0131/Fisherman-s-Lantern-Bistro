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
  const names = ['.time', '.stars', '.gear', '.coin', '.wood', '.stone', '.res.fish', '.quest', '.route', '.ev.glow', '.ev.run', '.ev.wish', '.ev.feast', '.lamp-art', '.combo b', '.service', '.btn.open', '.btn.build', '.btn.people', '.btn.bag'];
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

/** 新开一局。返回 { p 页面, touch 发一个触摸事件, close 确认没报错再关掉 }。 */
async function open(browser) {
  const p = await browser.newPage(PHONE);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_(FAILED|INTERNET_DISCONNECTED|NAME_NOT_RESOLVED)/.test(m.text())) errors.push(m.text()); });      // 只有字体要联网，取不到不算错
  await p.goto(PAGE);
  p.setDefaultTimeout(20000);
  await p.tap('[data-a=start]');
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

/** 各种按法：点一下、按久一点再松、按住拖走。 */
async function presses({ p, touch }) {
  for (const ms of [80, 320, 550]) {
    await touch('touchStart', 98, 383);
    await p.waitForTimeout(ms);
    await touch('touchEnd');
    await forward(p, () => G.state.open);
    await p.evaluate(() => G.Main.begin());
    await p.waitForTimeout(250);
  }
  await touch('touchStart', 98, 383);
  await touch('touchMove', 180, 500);
  await touch('touchEnd');
  assert.equal(await p.evaluate(() => G.player.intent?.type), 'move');
}

/** 从开局走到首单：任务、捕捉、掌勺、送餐、抽锦囊。 */
async function firstOrder({ p, touch }) {
  await p.tap('.route');
  await forward(p, () => G.state.quest.done);
  await p.tap('.quest.done');
  for (let i = 0; i < 10 && !await p.isVisible('.quest.done'); i++) {
    await p.tap('.route');
    await forward(p, () => !G.player.intent);
    await p.waitForTimeout(650);
  }
  await p.tap('.quest.done');
  await p.tap('.route');
  await forward(p, () => !G.player.intent);
  await p.waitForSelector('.kitchen');
  const clock = await p.evaluate(() => G.state.clock);
  // 掌勺：下锅，指针扫进金色就点一下
  await p.locator('[data-a=make]').first().tap();
  await p.tap('.wok [data-a=go]');
  const at = await p.evaluate(() => { const r = document.querySelector('.wok-view').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  for (let i = 0; i < 2; i++) {
    await p.waitForFunction((n) => { const j = G.Arcade.current(), g = j.g; return j.phase !== 'play' || (g.marks.length === n && g.rest <= 0 && Math.abs(g.u - g.center) < g.gold * 0.7); }, i, { polling: 'raf' });
    await touch('touchStart', at.x, at.y);
    await touch('touchEnd');
  }
  await p.waitForSelector('.wok.at-done');
  assert.ok(await p.evaluate(() => G.state.stats.cookedTotal >= 1 && G.Arcade.current().g.marks.some((m) => m > 0)), '掌勺没点中');
  assert.equal(await p.evaluate(() => G.state.clock), clock);
  await p.waitForTimeout(500);
  await p.tap('.wok [data-a=done]');
  await p.tap('.quest.done');
  await p.tap('.route');
  await forward(p, () => G.Restaurant.waiting().length > 0);
  await p.tap('.service');
  await forward(p, () => G.state.stats.served === 1);
  // 首单之后锦囊自己弹出来，三张里选一张
  await p.waitForSelector('.pick-sheet .pick');
  await p.waitForTimeout(600);
  await p.locator('.pick').first().tap();
  assert.equal(await p.evaluate(() => Object.keys(G.state.perks).length), 1);
  assert.equal(await p.evaluate(() => G.Panels.isOpen()), false);
}

/** 拉大鱼：按住拉，它发力就松手。 */
async function bigFish({ p, touch }) {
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
    Object.assign(c, { state: 'wait', order: 'grilled_fish', wish: '', patience: 60, patienceMax: 60 });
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
  const label = () => p.locator('.service').innerText();
  assert.match(await label(), /去收鱼笼/);
  await p.tap('.service');
  await forward(p, () => G.state.trap.hauls === 2);
  assert.deepEqual(await p.evaluate(() => [G.state.inv.crucian, G.state.inv.shrimp]), [5, 5]);
  await p.waitForFunction(() => document.querySelector('.service').textContent.includes('去灶台'));
  await p.tap('.service');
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
  await p.waitForFunction(() => !document.querySelector('.service').getClientRects().length);      // 有菜了，按钮收起来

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
    w.order = null; w.wish = 'carp_soup'; w.patience = w.patienceMax = 999;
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

const PARTS = { '连不上字体也能开局': slowFont, '点、按、拖': presses, '从开局到首单': firstOrder, '拉大鱼': bigFish, '馋猫': thief, '断货补货': restock, '渔火和各种屏幕的布局': lantern };

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await Promise.all(Object.keys(PARTS).filter((name) => name.includes(process.argv[2] || '')).map(async (name) => {
      const t = Date.now();
      try {
        const page = await open(browser);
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
