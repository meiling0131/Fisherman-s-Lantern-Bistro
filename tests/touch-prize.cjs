'use strict';
// 彩头铺：这一季换一样、回屋摆上；各样换走以后去哪儿；彩头袋一袋接一袋；换季那天早上说一声、领着去看。由 tests/touch.cjs 带着跑：node tests/touch.cjs 彩头铺
module.exports = ({ assert, open, forward, settle, says }) => {
  /**
   * 大集开到顶的第 day 天（故事从第 1 天讲起：22 在秋天、27 刚入冬），手里 tokens 个彩头，站在彩头铺跟前。没有客人，别的杂事都不来抢按钮。
   * 他的那样、相框、照好的画、相册、托驿站捎，都是别处的：还没有的先垫一份。shots 记着照了哪几种框。
   */
  async function shop(p, day, tokens, o = {}) {
    await p.evaluate(([day, tokens, o]) => {
      const s = G.state;
      Object.assign(s, { coins: 9000, wood: 400, stone: 400, day, clock: o.clock || 15, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = true; s.flags.hopes = 9; s.tale.from = 1; s.tale.home = o.home || 0;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 4, bazaar: 5, cottage: 3 });
      s.gate.free = s.side.free = s.wear.seen = 1; s.zhou.seen = 2;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) s.side.seen[id] = 20;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
      s.daily = G.newDaily(day);
      window.quiet = (q) => { Object.assign(q.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 }); q.daily.boat.gone = true; q.daily.event.st = 'off'; };      // 今天的杂事都当过去了，半路没人来搭话
      quiet(s);
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Fest.today = () => ''; G.Bazaar.market = () => false; G.Tale.visitor = G.Side.visitor = () => null; G.Side.due = () => ''; G.Tale.due = () => false;
      const his = { flowerhat: ['簪花方巾', 'hat'], rabbitlamp: ['兔子灯', 'hold'], kite: ['纸鸢', 'hold'], lotusleaf: ['荷叶伞', 'hold'] }, frames = { gui: '桂花笺', xue: '雪花笺', tao: '桃花笺', he: '荷叶笺' };
      for (const id of Object.keys(his)) G.HIS[id] = G.HIS[id] || { name: his[id][0], kind: his[id][1], from: 'prize', coins: 0, tags: ['fest'], desc: '给他留着' };
      for (const id of Object.keys(frames)) G.FRAMES[id] = G.FRAMES[id] || { name: frames[id], from: 'prize' };
      const art = (G.AlbumArt = G.AlbumArt || {}), { photo } = art;
      window.shots = [];
      art.photo = (g, w, h, id, pic, ...more) => { shots.push(pic.frame); if (photo) photo(g, w, h, id, pic, ...more); else { g.fillStyle = '#e8a83a'; g.fillRect(0, 0, w, h); } };
      if (!G.Zhou.send) { s.zhou.sent = {}; s.zhou.read = {}; G.Zhou.send = (q, id) => { q.zhou.sent[id] = q.day; }; }
      if (!G.Panels.has('album')) G.Panels.define('album', { title: '相册', render: () => '' });
      s.bazaar.tokens = tokens; s.home.put = [];
      G.Map.refresh(G.map, s); G.Bazaar.init(G.map, s);
      const at = G.map.objects.find((q) => q.act === 'bazaar' && q.id === 'prize'), t = G.Map.standTile(G.map, at, G.player.x, G.player.y); G.Actor.place(G.player, t.x, t.y); G.UI.refresh();
    }, [day, tokens, o]);
    await settle(p);
    if (o.key === false) return;
    await p.waitForFunction(() => document.querySelector('.act-key').textContent.includes('换彩头'));
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Panels.current() === 'prize');
  }
  const text = (p, sel) => p.textContent(sel), tokens = (p) => p.evaluate(() => G.state.bazaar.tokens);
  /** 按钮都够手指按、不出格；手里几个彩头一直在眼前；大图画出来了。 */
  async function roomy(p) {
    await p.waitForTimeout(260);
    const bad = await p.evaluate(() => {
      const sheet = document.querySelector('.sheet').getBoundingClientRect(), bad = [], body = document.querySelector('.sheet .body');
      for (const b of body.querySelectorAll('button')) {
        const r = b.getBoundingClientRect(), t = b.textContent.trim().slice(0, 8);
        if (r.width < 44 || r.height < 43.5) bad.push(`${t} 太小 ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (r.left < sheet.left || r.right > sheet.right) bad.push(`${t} 出了面板`);
        if (b.scrollWidth > b.clientWidth + 1) bad.push(`${t} 字出格`);
      }
      if (body.scrollWidth > body.clientWidth + 1) bad.push('面板能左右滑');
      const was = body.scrollTop;
      for (const y of [0, 9999]) { body.scrollTop = y; const r = document.querySelector('.pz-have').getBoundingClientRect(); if (r.top < body.getBoundingClientRect().top - 1 || r.bottom > sheet.bottom) bad.push('彩头数滑没了'); const show = body.querySelector('.pz-show'); if (show && show.getBoundingClientRect().top < body.querySelector('.pz-bar').getBoundingClientRect().bottom - 1) bad.push('大图滑到页签底下去了'); }
      body.scrollTop = was;
      const c = body.querySelector('.pz-stage canvas');
      if (c && new Set(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).size < 20) bad.push('大图是空的');
      return bad;
    });
    assert.deepEqual(bad, []);
  }

  /** 这一季：七样都标着新、还有几天；换一只月兔，少七十个彩头；「去摆上」领回屋，拿在手里，一按就放下；再点它就捣药。 */
  async function place({ p }) {
    await shop(p, 22, 300);
    assert.match(await text(p, '.pz-have'), /300/);
    assert.equal(await p.locator('.pz-card').count(), 7);
    assert.equal(await p.locator('.pz-card > i').count(), 7, '没换过的都标着「新」');
    assert.match(await text(p, '.pz-card[data-id=pz_cricket]'), /还有 5 天/);
    await roomy(p);
    assert.match(await text(p, '.pz-what'), /月亮椅/, '一打开先看大奖');
    const edge = () => p.evaluate(() => { const c = document.querySelector('.pz-stage canvas'), g = c.getContext('2d'); return [0, c.height - 4].map((y) => [...g.getImageData(0, y, 12, 4).data]); }), bare = await edge();      // 大图左上角是墙，左下角是地板
    await p.evaluate(() => { Object.assign(G.state.home, { wall: 'w_peach', floor: 'f_tile' }); });
    await p.waitForTimeout(80);
    (await edge()).forEach((q, i) => assert.ok(q.reduce((n, v, k) => n + Math.abs(v - bare[i][k]), 0) > q.length * 3, `大图照她眼下的${['墙纸', '地板'][i]}画`));
    await p.tap('.pz-card[data-id=pz_rabbit]');
    assert.match(await text(p, '.pz-what'), /捣药的月兔.*还有 5 天下架/s);
    const face = () => p.evaluate(() => { const c = document.querySelector('.pz-stage canvas'); return c.toDataURL(); }), front = await face();
    await p.tap('.pz-stage [data-a=spin]');
    await p.waitForTimeout(80);
    assert.notEqual(await face(), front, '转过来看侧面');
    await p.tap('.pz-what [data-a=take]');
    assert.deepEqual([await tokens(p), await p.evaluate(() => G.state.home.own.pz_rabbit)], [230, 1]);
    assert.match(await text(p, '.pz-have'), /230/);
    assert.match(await text(p, '.pz-card[data-id=pz_rabbit]'), /换到了/);
    await roomy(p);
    await p.tap('.pz-what [data-a=go]');
    await forward(p, () => G.Home.inside, 90);
    await p.waitForFunction(() => G.HomeUI.on());
    await p.tap('.deco-bar [data-a=put]');
    assert.deepEqual(await p.evaluate(() => G.state.home.put.map((q) => q.id)), ['pz_rabbit']);
    await p.tap('.deco-done');
    await p.evaluate(() => G.Home.use(G.Home.map.objects.find((o) => o.id === 'pz_rabbit')));
    await p.waitForFunction(() => /咚/.test(document.querySelector('.toasts').textContent));
  }

  /** 各样换走以后去哪儿：她的当场换上；他还没回来，先叠着，也能托驿站捎去；相框进了相册，翻开就能用；大堂的去看一眼。彩头不够的点不动。 */
  async function rest({ p }) {
    await shop(p, 22, 340);
    await p.tap('.pz-card[data-id=pz_jade]');
    await p.tap('.pz-what [data-a=take]');
    await p.tap('.pz-what [data-a=go]');
    assert.equal(await p.evaluate(() => G.state.bazaar.wear), 'pz_jade');
    assert.match(await text(p, '.pz-what'), /穿着呢/);
    await p.tap('.pz-card[data-id=flowerhat]');
    await p.tap('.pz-what [data-a=take]');
    assert.equal(await p.evaluate(() => G.Zhou.has(G.state, 'flowerhat')), true);
    assert.match(await text(p, '.pz-what'), /等他回来/);
    await roomy(p);
    await p.tap('.pz-what [data-a=go]');
    assert.deepEqual(await p.evaluate(() => Object.keys(G.state.zhou.sent)), ['flowerhat']);
    assert.match(await text(p, '.pz-what'), /捎去了/);
    assert.equal(await p.locator('.pz-what [data-a=go]').count(), 0);
    await p.tap('.pz-card[data-id=gui]');
    assert.ok(await p.evaluate(() => shots.includes('gui')), '相框里是相册照出来的那种画');
    await p.tap('.pz-what [data-a=take]');
    assert.match(await text(p, '.pz-what'), /收进相册了/);
    assert.equal(await tokens(p), 115);
    await p.tap('.pz-what [data-a=go]');
    assert.equal(await p.evaluate(() => G.Panels.current()), 'album');
    await p.evaluate(() => G.Panels.open('prize', { id: 'prize' }));
    await p.tap('.pz-card[data-id=pz_moon]');
    assert.match(await text(p, '.pz-what [data-a=earn]'), /去套圈.*还差 105 个/s);
    assert.equal(await p.locator('.pz-what [data-a=take]').count(), 0);
    await p.tap('.pz-card[data-id=osmanthus]');
    await p.tap('.pz-what [data-a=take]');
    assert.equal(await tokens(p), 5);
    await roomy(p);
    await p.tap('.pz-what [data-a=go]');
    await forward(p, () => G.Sim.where() === 'one', 90);
    assert.equal(await p.evaluate(() => G.Panels.isOpen()), false);
  }

  /** 彩头袋：看得见三袋，换走头一袋，后两袋往前挪；一直换到彩头不够；关了重开，摆的还是那三袋。常备的在第三页，照旧换。 */
  async function bags({ p }) {
    await shop(p, 22, 58);
    await p.tap('.pz-tabs [data-id=bag]');
    const names = () => p.$$eval('.pz-bag b', (l) => l.map((e) => e.textContent));
    const one = await names();
    assert.equal(one.length, 3);
    await roomy(p);
    await p.tap('.pz-bag [data-a=grab]');
    const two = await names();
    assert.deepEqual(two.slice(0, 2), one.slice(1));
    assert.equal(await tokens(p), 43);
    assert.match(await text(p, '.pz-got'), new RegExp(one[0]));
    await p.tap('.pz-bag [data-a=grab]');
    await p.tap('.pz-bag [data-a=grab]');
    assert.equal(await tokens(p), 13);
    assert.match(await text(p, '.pz-bag [data-a=earn]'), /还差 2 个/);
    await roomy(p);
    const three = await names();
    await p.tap('.sheet .x');
    await p.tap('.act-key');
    await p.tap('.pz-tabs [data-id=bag]');
    assert.deepEqual(await names(), three);
    // 哪一种袋子都画得出来；番邦的种子一样样得过来，末了那样也画得出来
    const drawn = await p.evaluate(() => {
      const s = G.state, was = JSON.stringify(s.prize), all = ['timber', 'deep', 'lobster', 'trout', 'reef', 'spices', 'grain', 'sea', 'seed'].concat(Object.keys(G.TOWNS).map((id) => 'far:' + id)), out = [];
      const show = (id) => { s.prize.rack = [id]; G.Panels.redraw(); out.push(document.querySelector('.pz-bag').textContent.replace(/\s+/g, ' ')); };
      G.Farm.start(s);
      all.forEach(show);
      for (const id of G.Farm.ORDER) if (G.Farm.CROPS[id].from === 'boat') { show('seed'); s.farm.known[id] = 1; }
      s.prize = JSON.parse(was);
      G.Panels.redraw();
      return out;
    });
    assert.equal(drawn.length, 9 + 5 + 6);
    assert.match(drawn.at(-1), /红薯种子/);
    await p.evaluate(() => { G.state.bazaar.tokens = 25; });
    await p.tap('.pz-tabs [data-id=old]');
    assert.equal(await p.locator('[data-a=redeem][data-id=osmanthus]').count(), 0, '四季的不混在常备里');
    await roomy(p);
    await p.tap('[data-a=redeem][data-id=chime]');
    assert.deepEqual(await p.evaluate(() => [G.state.bazaar.tokens, !!G.state.bazaar.decor.chime]), [0, true]);
    // 没彩头了：领着去还有彩头可挣的那样；三样都领完了，才按不动
    await p.evaluate(() => { G.state.daily.bazaar.games = { toss: 3, scoop: 2, crab: 3 }; });
    await p.tap('.pz-tabs [data-id=bag]');
    await p.tap('.pz-bag [data-a=earn]');
    await forward(p, () => G.Panels.current() === 'play', 60);
    assert.match(await text(p, '.sheet .title'), /捞金鱼/);
    await p.tap('.sheet .x');
    await p.evaluate(() => { G.state.daily.bazaar.games.scoop = 3; G.Panels.open('prize', { id: 'prize' }); });
    assert.match(await text(p, '.pz-what button:disabled'), /今天的彩头都领完了/);
  }

  /** 四季二十八样，点哪样都看得见大图；能转的转一圈，碰一下，都不出错。 */
  async function each({ p }) {
    await shop(p, 22, 300, { home: 20 });
    await p.waitForTimeout(400);
    const got = await p.evaluate(async () => {
      const s = G.state, seen = [], blank = [], frame = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))), $ = (q) => document.querySelector(q);
      for (let d = s.day; d < 22 + G.Year.DAYS; d += G.Year.DAYS / 4) {
        s.day = d; G.Panels.redraw();
        for (const id of [...document.querySelectorAll('.pz-card')].map((e) => e.dataset.id)) {
          $(`.pz-card[data-id=${id}]`).click(); await frame();
          const c = $('.pz-stage canvas'), look = () => new Set(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).size;
          if (look() < 6) blank.push(id);
          for (let i = 0; i < 4 && $('.pz-stage [data-a=spin]'); i++) { $('.pz-stage [data-a=spin]').click(); await frame(); if (look() < 6) blank.push(id + i); }
          c.click(); await frame();
          seen.push(id);
        }
      }
      return { seen: new Set(seen).size, blank };
    });
    assert.deepEqual(got, { seen: 28, blank: [] });
  }

  /** 换季那天早上说一声，大按钮领着走到铺子跟前，打开就是这一季；看过了就不再提。 */
  async function fresh({ p }) {
    await shop(p, 26, 90, { key: false, clock: 23 });
    await p.evaluate(() => { G.state.prize.seen = 26; G.Home.enter(); G.Sim.sleep(); G.Sim.nextDay(); G.Panels.close(); });
    await p.waitForFunction(() => /彩头铺上新了：冬天这一批，大奖是雪夜小帐/.test(document.querySelector('.toasts').textContent), null, { timeout: 15000 });
    await p.evaluate(() => { quiet(G.state); G.state.clock = 15; G.Home.leave(); G.Actor.place(G.player, 50, 30); G.UI.refresh(); });
    await says(p, '彩头铺上新了');
    await forward(p, () => G.Panels.current() === 'prize', 90);
    assert.match(await text(p, '.pz-card.grand'), /雪夜小帐/);
    await roomy(p);
    await p.tap('.sheet .x');
    await p.waitForTimeout(300);
    assert.ok(!/彩头铺/.test(await text(p, '.service')), '看过了，不再提');
  }

  return { '彩头铺：换一件，回屋摆上': place, '彩头铺：各样换走去哪儿': rest, '彩头铺：彩头袋和常备': bags, '彩头铺：四季二十八样都看得成': each, '彩头铺：换季领着去看': fresh };
};
