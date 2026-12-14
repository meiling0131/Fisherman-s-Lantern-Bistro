'use strict';
// 可选的 Chrome 触摸回归测试。运行前在仓库根目录 npm install --no-save playwright-core
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { chromium } = require('playwright-core');

async function check(browser) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push(m.text()); });
  await p.route('https://**', r => r.abort());
  await p.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
  p.setDefaultTimeout(20000);
  await p.tap('[data-a=start]');
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{x,y}],
  });
  for (const ms of [80, 320, 550]) {
    await touch('touchStart', 98, 383);
    await p.waitForTimeout(ms);
    await touch('touchEnd');
    await p.waitForFunction(() => G.state.open);
    await p.evaluate(() => G.Main.begin());
    await p.waitForTimeout(250);
  }
  await touch('touchStart', 98, 383);
  await touch('touchMove', 180, 500);
  await touch('touchEnd');
  assert.equal(await p.evaluate(() => G.player.intent?.type), 'move');
  await p.evaluate(() => G.Main.begin());
  await p.tap('.route');
  await p.tap('.quest.done');
  for (let i = 0; i < 10 && !await p.isVisible('.quest.done'); i++) {
    await p.tap('.route');
    await p.waitForFunction(() => !G.player.intent);
    await p.waitForTimeout(650);
  }
  await p.tap('.quest.done');
  await p.tap('.route');
  await p.waitForSelector('.kitchen');
  const clock = await p.evaluate(() => G.state.clock);
  await p.locator('[data-a=cook]').first().tap();
  await p.waitForFunction(() => G.state.stats.cookedTotal === 1);
  assert.equal(await p.evaluate(() => G.state.clock), clock);
  await p.tap('.sheet .x');
  await p.tap('.quest.done');
  await p.tap('.route');
  await p.waitForFunction(() => G.Restaurant.waiting().length > 0);
  await p.tap('.service');
  await p.waitForFunction(() => G.state.stats.served === 1);
  await p.tap('.service');
  await p.tap('[data-a=basket]');
  assert.equal(await p.evaluate(() => G.fishCap(G.state)), 25);
  for (const [width,height] of [[844,390],[640,360],[320,640],[1024,768]]) {
    await p.setViewportSize({width,height});
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(() => document.querySelector('.mission').getBoundingClientRect().top >
      document.querySelector('.top').getBoundingClientRect().bottom));
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('.mission, .bottom, .top')].every(el => {
      const r = el.getBoundingClientRect();
      return r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    })));
  }
  assert.deepEqual(errors, []);
  console.log('触摸、拖动、任务、捕捉、做菜、送餐、首单奖励和旋转测试通过');
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try { await check(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
