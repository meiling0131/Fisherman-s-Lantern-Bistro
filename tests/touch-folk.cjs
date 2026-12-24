'use strict';
// 触屏检查：人多了以后的居民面板——上头一排岗位看得出缺谁，上着班的收成一行，点「换岗」才摊开。
module.exports = ({ assert, layout }) => ({
  '二十四口人的居民面板': async ({ p }) => {
    await p.evaluate(() => {
      const s = G.state;
      G.Home.leave();
      s.gate.free = 1; s.coins = 90000; s.quest.index = 99; s.farm.total = 0;
      Object.assign(s.buildings, { restaurant: 6, yard: 3, inn: 1 });
      for (const h of G.HOUSE_IDS) s.buildings[h] = 4;
      G.Map.refresh(G.map, s);
      G.Residents.sync(s);
      // 上班的一位位排好，服务员少请一位，剩下的都闲着
      const want = { fisher: 3, chef: 1, waiter: 2, laborer: 3, page: 1, builder: 2 }, left = s.residents.slice().reverse();
      for (const job of Object.keys(want)) for (let i = 0; i < want[job]; i++) G.Residents.assign(s, left.pop().id, job);
      G.Panels.open('people');
    });
    const posts = () => p.evaluate(() => [...document.querySelectorAll('.sheet .post')].map((b) => b.textContent.replace(/\s+/g, '') + (b.classList.contains('short') ? '!' : '')));
    const rows = () => p.evaluate(() => [...document.querySelectorAll('.sheet .person')].map((r) => (r.querySelector('.name .lv').textContent === '没上班' ? '闲' : r.querySelector('.name .lv').textContent) + (r.querySelector('.jobs') ? '开' : '')));
    assert.deepEqual(await posts(), ['全部24', '闲着12', '渔夫3/3', '厨师1/1', '服务员2/3!', '杂工3/3', '小二1/1', '工匠2/2']);
    // 闲着的在前头，岗位摊开；上着班的按岗位排，收成一行
    const list = await rows();
    assert.deepEqual([list.length, list.slice(0, 12), list.slice(12)], [24, Array(12).fill('闲开'), ['渔夫', '渔夫', '渔夫', '厨师', '服务员', '服务员', '杂工', '杂工', '杂工', '小二', '工匠', '工匠']]);
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('.sheet .person')].slice(12).every((r) => r.offsetHeight < 110)), '上着班的只占一行');
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    // 点「服务员」：只看这一岗，底下跟着闲着的，点一下就补上
    await p.tap('.sheet .post[data-job=waiter]');
    assert.deepEqual(await rows(), ['服务员', '服务员', ...Array(12).fill('闲')]);
    assert.match(await p.locator('.sheet .person').nth(2).locator('[data-job=waiter]').textContent(), /^来当服务员\d+$/);
    await p.locator('.sheet .person').nth(2).locator('[data-job=waiter]').tap();
    assert.deepEqual([await rows(), (await posts())[4]], [['服务员', '服务员', '服务员'], '服务员3/3']);
    // 「换岗」：摊开这一位的岗位；歇下来，人不挪地方
    const who = await p.locator('.sheet .person .name').nth(1).textContent();
    await p.locator('.sheet .person').nth(1).locator('[data-a=swap]').tap();
    assert.deepEqual(await rows(), ['服务员', '服务员开', '服务员']);
    await p.tap('.sheet .post[data-job=""]');
    const at = (await p.evaluate(() => [...document.querySelectorAll('.sheet .person .name')].map((q) => q.textContent))).indexOf(who);
    await p.locator('.sheet .person').nth(at).locator('[data-a=swap]').tap();
    await p.locator('.sheet .person').nth(at).locator('[data-job=""]').tap();
    const now = await p.evaluate((i) => document.querySelectorAll('.sheet .person')[i].querySelector('.name').firstChild.textContent.trim(), at);
    assert.ok(who.startsWith(now), `${who} 还在第 ${at + 1} 行`);
    assert.deepEqual((await posts()).slice(1, 5), ['闲着12', '渔夫3/3', '厨师1/1', '服务员2/3!']);
    // 岗位都满了：闲着的也收成一行，要换人再点「派活」
    await p.evaluate(() => { const s = G.state; for (let j; (j = G.Residents.openings(s)[0]);) G.Residents.assign(s, s.residents.find((r) => !r.job).id, j); G.Panels.open('people'); });
    assert.equal(await p.locator('.sheet .person .jobs').count(), 0);
    await p.locator('.sheet .person').first().locator('[data-a=swap]').tap();
    assert.deepEqual((await rows()).slice(0, 2), ['闲开', '闲']);
    // 点到谁，谁摆在最上头、摊开着
    const id = await p.evaluate(() => { const r = G.state.residents.find((q) => q.job === 'builder'); G.Panels.open('people', { id: r.id }); return r.name; });
    // 日结：人多了按岗位并成一格，几张脸挨着；人少还是一位一格
    const night = (n) => p.evaluate((most) => {
      const s = G.state, on = s.residents.filter((r) => r.job);
      s.daily.work = {};
      on.slice(0, most).forEach((r) => { r.shift = r.job; const w = G.Residents.book(s, r); if (r.job === 'fisher') w.got = { crucian: 10, carp: 5 }; else if (r.job === 'waiter') w.serve = 20; else w.hit = 1; });
      const sum = { day: s.day, grade: '', earned: 0, tips: 0, served: 0, lost: 0, best: '', perfect: 0, combo: 0, caught: 0, big: {}, stars: 1 };
      G.Panels.open('summary', sum);
      return [...document.querySelectorAll('.sheet .crew > div')].map((d) => d.textContent.trim() + d.querySelectorAll('.face').length);
    }, n);
    const many = await night(99);
    assert.ok(many.length <= 9 && many.includes('渔夫抓鱼 453') && many.includes('服务员上菜 603'), many.join(' | '));
    assert.equal((await night(5)).length, 5);
    await p.evaluate(() => { G.Panels.close(); });
    // 建造面板：盖到顶的沉到底下，还能动手的都在上头
    await p.evaluate(() => { const b = G.state.buildings; b.house3 = 2; b.garden = b.pier = 3; G.Panels.open('build', { id: 'house3' }); });
    const can = await p.evaluate(() => [...document.querySelectorAll('.sheet .row.build')].map((r) => (/满级/.test(r.textContent) ? 1 : 0)));
    assert.ok(can.length > 8 && can.includes(1) && can.join('') === can.slice().sort().join(''), can.join(''));
    await p.evaluate((name) => G.Panels.open('people', { id: G.state.residents.find((q) => q.name === name).id }), id);
    assert.equal(await p.evaluate(() => { const r = document.querySelector('.sheet .person.focus'); return r.querySelector('.name').firstChild.textContent.trim() + !!r.querySelector('.jobs') + (r === document.querySelector('.sheet .person')); }), id + 'truetrue');
  },
});
