'use strict';
// 画布：路人来来去去几千位，小图不越攒越多；显卡重启过（电脑睡醒、浏览器腾内存），地面和人都还在。
// 由 tests/touch.cjs 带起来跑：node tests/touch.cjs 画布不攒；node tests/touch.cjs 显卡重启
const { pathToFileURL } = require('node:url'), path = require('node:path');

module.exports = ({ assert }) => {
  async function pile({ p }) {
    const r = await p.evaluate(() => {
      const made = [], old = Document.prototype.createElement, S = G.Sprites;
      Document.prototype.createElement = function (t, ...a) { const e = old.call(this, t, ...a); if (/^canvas$/i.test(t)) made.push(e); return e; };
      const her = { skin: 3, hair: 2, style: 'long', shirtColor: '#123456', pants: 1 }, mine = S.char(her), first = S.char(S.plain(1000));
      let steady = true, last = null;
      for (let i = 1001; i < 4000; i++) { last = S.char(S.plain(i)); if (i % 40 === 0) steady = steady && S.char(her) === mine; }
      const again = S.char(S.plain(1000));
      Document.prototype.createElement = old;
      const px = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
      return {
        made: made.length, steady, recent: S.char(S.plain(3999)) === last, dropped: again !== first, whole: px(again.left[1]) === px(first.left[1]) && px(again.down[0]) > 100,
        onCard: made.filter((c) => !c.getContext('2d').getContextAttributes().willReadFrequently).length,
      };
    });
    assert.ok(r.made > 10000, `一共画过 ${r.made} 张`);
    assert.equal(r.onCard, 0, '小图都放在内存里，一张也不占系统的图面');
    assert.ok(r.dropped, '三千位以前的那位，小图早该丢了');
    assert.ok(r.whole, '再来就重画一套，一模一样');
    assert.ok(r.steady && r.recent, '一直在用的、刚用过的不丢');
  }

  async function reboot() {
    const { chromium } = require('playwright-core');
    const b = await chromium.launch({ channel: 'chrome' });
    try {
      const p = await b.newPage({ viewport: { width: 1180, height: 710 } }), lost = [];
      p.on('pageerror', (e) => lost.push(e.message));
      await p.route(/^https:/, (r) => r.abort());
      await p.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
      await p.click('[data-a=start]');
      await p.evaluate(() => {
        const s = G.newState();
        Object.assign(s, { day: 3, clock: 15 }); s.tale.from = 1; s.flags.told = 3; s.buildings.restaurant = 3; s.weather = 'sun';
        G.Main.restart ? G.Main.restart(s) : G.Sim.init(s);
        if (G.Scenes.on()) G.Scenes.skip(); if (G.Talk.on()) document.querySelector('.talk').remove();
        G.Home.leave(); G.Panels.close(); G.Render.reset(); G.Sim.paused = true;
        window.LOOK = () => { const c = document.getElementById('world'), g = c.getContext('2d'), out = []; for (let y = 24; y < c.height - 30; y += 9) for (let x = 6; x < c.width; x += 11) { const d = g.getImageData(x, y, 1, 1).data; out.push(d[0] >> 4, d[1] >> 4, d[2] >> 4); } return out; };
      });
      await p.waitForTimeout(700);
      const same = async () => p.evaluate(() => { const now = window.LOOK(); let n = 0; for (let i = 0; i < now.length; i += 3) if (Math.abs(now[i] - window.WAS[i]) + Math.abs(now[i + 1] - window.WAS[i + 1]) + Math.abs(now[i + 2] - window.WAS[i + 2]) < 3) n++; return n / (now.length / 3); });
      await p.evaluate(() => { window.WAS = window.LOOK(); });
      await p.waitForTimeout(300);
      await p.waitForTimeout(2600);                // 等底稿留齐
      const before = await same();
      assert.ok(before > 0.85, `不动的时候前后两眼差不多：${before.toFixed(2)}`);
      const cdp = await b.newBrowserCDPSession();
      await cdp.send('Browser.crashGpuProcess').catch(() => {});
      await p.waitForTimeout(2500);
      const after = await same();
      assert.ok(after > 0.85, `显卡重启以后只剩 ${(after * 100).toFixed(0)}% 和原来一样`);
      assert.deepEqual(lost, []);
    } finally { await b.close(); }
  }
  return { '画布不攒': pile, '显卡重启': reboot };
};
