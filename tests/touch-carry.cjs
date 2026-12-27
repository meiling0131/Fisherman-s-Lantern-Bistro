'use strict';
// 进度别丢：存档码从浏览器搬到桌面版；重新开始、搬进来以前的那份留着底，换得回来；每晚睡下留一个存档点；读不出来的原样收着；同时开着几页，旧的那页不盖新的。
// 由 tests/touch.cjs 带起来跑：node tests/touch.cjs 进度
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

const PAGE = pathToFileURL(resolve(__dirname, '../index.html')).href, KEY = 'yuhuo-xiaoguan.save.v1';

module.exports = ({ assert, WIDE, TALL }) => {
  const PHONE = { viewport: { width: WIDE, height: TALL }, isMobile: true, hasTouch: true };
  /** 一份玩到第 day 天的存档。 */
  const save = (p, day) => p.evaluate((d) => {
    const s = G.newState();
    Object.assign(s, { day: d, clock: 15, coins: d * 1000, draws: 99, daily: G.newDaily(d) });
    s.tale.from = 1; s.tale.read = 9; s.flags.told = 99; s.quest.index = 27; s.buildings.restaurant = 5;
    for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;      // 心愿都了了，不会一开局就多出赏钱来
    return G.serialize(s);
  }, day);
  /** 另一台设备，或者桌面版（home）：存的东西和别处不通。剪贴板、分享都是假的，不动电脑上真的。 */
  async function device(p, { home, raw }) {
    const ctx = await p.context().browser().newContext(PHONE);
    await ctx.route(/^https:/, (r) => r.abort());
    await ctx.addInitScript((desk) => {
      Object.defineProperty(navigator, 'standalone', { value: !!desk });
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: (t) => { window.CLIP = t; return Promise.resolve(); },
        readText: () => (window.CLIP == null ? Promise.reject(new Error('不让读')) : Promise.resolve(window.CLIP)),
      } });
      navigator.canShare = () => true;
      navigator.share = async (d) => { window.SENT = [d.files[0].name, await d.files[0].text()]; };
    }, home);
    const q = await tab(ctx);
    if (raw) {                                      // 旧版留下的：没记过是哪一版
      await q.evaluate(([k, t]) => { localStorage.clear(); localStorage.setItem(k, t); }, [KEY, raw]);
      await q.reload();
      await q.waitForSelector('[data-a=start]');
    }
    return q;
  }
  async function tab(ctx) {
    const q = await ctx.newPage();
    q.errors = [];
    q.on('pageerror', (e) => q.errors.push(e.message));
    q.setDefaultTimeout(8000);
    await q.goto(PAGE);
    await q.waitForSelector('[data-a=start]');
    return q;
  }
  const done = async (...pages) => { for (const q of pages) { assert.deepEqual(q.errors, []); await q.context().close(); } };
  const stored = (q) => q.evaluate((k) => { const t = localStorage.getItem(k); return t && JSON.parse(t).day; }, KEY);
  const turn = (q, away) => q.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }, away);
  const yes = (q) => q.tap('[role=alertdialog] [data-a=yes]');
  /** 设备满了：留底写不进去，别的照常；再叫一次 full(q, false) 就腾出地方来了。 */
  const full = (q, on = true) => q.evaluate((v) => {
    const set = window.SET = window.SET || Storage.prototype.setItem;
    Storage.prototype.setItem = v ? function (k, t) { if (/kept$/.test(k)) throw new Error('满了'); return set.call(this, k, t); } : set;
  }, on);
  const stuck = (q) => q.waitForSelector('[role=alertdialog]:has-text("留不下底")');
  const playing = (q, day) => q.waitForFunction((d) => !G.UI.titleShown() && G.state.day === d, day);
  /** 标题页上的字和按钮都在屏幕里、互不压着，按钮够手指点。 */
  const tidy = (q) => q.evaluate(() => {
    const bad = [], all = [...document.querySelectorAll('.title-page h1, .title-page .tag, .title-page .foot, .title-page [data-a]')].map((e) => [e.textContent.trim().slice(0, 8), e.getBoundingClientRect(), e.dataset.a]);
    all.forEach(([n, r, act], i) => {
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(n + ' 出了屏幕');
      if (act && r.height < 43.5) bad.push(n + ' 太矮');
      for (const [m, o] of all.slice(i + 1)) if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1) bad.push(`${n} 压住 ${m}`);
    });
    return bad;
  });

  /** 浏览器里玩到三十五天，添加到桌面：桌面版是空的，标题页上说清楚，存档码贴过去接着玩。 */
  async function move({ p }) {
    const web = await device(p, { raw: await save(p, 35) }), desk = await device(p, { home: true });
    assert.match(await desk.textContent('.title-page'), /桌面版/, '桌面版是空的，得说为什么');
    assert.doesNotMatch(await web.textContent('.title-page'), /桌面版/);
    assert.deepEqual([await tidy(web), await tidy(desk)], [[], []]);

    await web.tap('.title-page [data-a=carry]');
    assert.match(await web.textContent('.sheet'), /第 35 天/);
    await web.tap('.sheet [data-a=copy]');
    await web.waitForSelector('.sheet .note:has-text("复制好了")');
    const code = await web.evaluate(() => window.CLIP);
    await web.tap('.sheet [data-a=file]');
    await web.waitForFunction(() => window.SENT);
    const [name, inside] = await web.evaluate(() => window.SENT);
    assert.match(name, /第35天.*\.txt$/);
    assert.equal(inside, code, '文件里就是那串存档码');
    assert.equal(await stored(web), 35);

    // 桌面版：少一截的不收，什么也不动；整串贴上，说清楚是哪一份，点了头才换
    await desk.tap('.title-page [data-a=carry]');
    assert.equal(await desk.locator('.sheet [data-a=copy]').count(), 0, '还没玩过，没什么好带走的');
    await desk.evaluate((t) => { window.CLIP = t.slice(0, -300); }, code);
    await desk.tap('.sheet [data-a=paste]');
    await desk.waitForSelector('.sheet .note.warn:has-text("不全")');
    assert.equal(await stored(desk), null);
    await desk.evaluate((t) => { window.CLIP = t; }, code);
    await desk.tap('.sheet [data-a=paste]');
    await desk.waitForSelector('[role=alertdialog]:has-text("第 35 天")');
    await desk.tap('[role=alertdialog] [data-a=no]');
    assert.equal(await stored(desk), null, '说了算了，就不该换');
    await desk.tap('.sheet [data-a=paste]');
    await yes(desk);
    await playing(desk, 35);
    assert.deepEqual(await desk.evaluate(() => [G.state.coins, G.Sim.paused, G.Panels.isOpen()]), [35000, false, false]);
    assert.equal(await stored(desk), 35);
    await desk.reload();
    await desk.waitForSelector('[data-a=start]:has-text("第 35 天")');
    await done(web, desk);
  }

  /** 剪贴板不让读：给个框自己粘贴；存成的文件也认。搬进来以前的那份留着底。 */
  async function other({ p }) {
    const code = await p.evaluate((t) => G.Carry.pack(t), await save(p, 35)), q = await device(p, { raw: await save(p, 4) });
    await q.tap('[data-a=start]');
    await q.evaluate(() => { G.Panels.close(); G.Panels.open('settings'); });
    await q.tap('.sheet [data-a=carry]');
    assert.equal(await q.locator('.sheet textarea').isVisible(), false);
    await q.tap('.sheet [data-a=paste]');
    await q.waitForSelector('.sheet textarea', { state: 'visible' });
    await q.fill('.sheet textarea', '你好');
    await q.waitForSelector('.sheet .note.warn:has-text("没有存档码")');
    await q.fill('.sheet textarea', code);
    await q.waitForSelector('[role=alertdialog]:has-text("第 4 天")', { timeout: 3000 });
    await q.tap('[role=alertdialog] [data-a=no]');
    await q.setInputFiles('.sheet input[type=file]', { name: '存档.txt', mimeType: 'text/plain', buffer: Buffer.from(code) });
    await yes(q);
    await playing(q, 35);
    assert.equal(await stored(q), 35);
    await q.evaluate(() => { G.Panels.close(); G.Panels.open('carry'); });
    assert.match(await q.textContent('.sheet .row:has-text("第 4 天")'), /换下来的/);
    assert.equal(await q.evaluate(() => { const b = document.querySelector('.sheet .body'); return b.scrollWidth <= b.clientWidth; }), true, '横着出了界');
    await done(q);
  }

  /** 误点了重新开始：三十五天的那份还在，点一下换回来；换新版以前的原样留着一份。 */
  async function spare({ p }) {
    const raw = await save(p, 35), q = await device(p, { raw }), kept = () => q.evaluate(() => G.Save.kept().map((k) => [k.why, k.raw]));
    assert.deepEqual(await kept(), [['build', raw]], '换上新版以前，先把原来那份原样留一份');
    await q.reload();
    await q.waitForSelector('[data-a=start]');
    assert.equal((await kept()).length, 1);
    await full(q);                                  // 留不下底，就不从头来
    await q.tap('.title-page [data-a=new]');
    await yes(q);
    await stuck(q);
    assert.deepEqual([await stored(q), await q.evaluate(() => [G.state.day, G.UI.titleShown()])], [35, [35, true]]);
    await yes(q);                                   // 带去搬存档；换上别的一样不行
    await q.waitForSelector('.carry-sheet');
    await q.evaluate((t) => { window.CLIP = t; }, await p.evaluate((t) => G.Carry.pack(t), await save(p, 4)));
    await q.tap('.sheet [data-a=paste]');
    await yes(q);
    await stuck(q);
    assert.deepEqual([await stored(q), await q.evaluate(() => G.state.day)], [35, 35]);
    await q.tap('[role=alertdialog] [data-a=no]');
    await full(q, false);
    await q.evaluate(() => G.Panels.close());
    await q.tap('.title-page [data-a=new]');
    await q.waitForSelector('[role=alertdialog]:has-text("留底")');
    await yes(q);
    await q.waitForFunction(() => !G.UI.titleShown() && G.state.day === 1);
    await q.evaluate(() => { if (G.Scenes.on()) G.Scenes.stop(); G.state.day = 2; G.Save.now('manual'); G.Panels.open('carry'); });
    assert.equal(await stored(q), 2);
    await q.tap('.sheet .row:has-text("重新开始以前")');
    await q.waitForSelector('[role=alertdialog]:has-text("第 35 天")');
    await yes(q);
    await playing(q, 35);
    assert.equal(await stored(q), 35);
    assert.deepEqual((await kept()).map((k) => k[0]).sort(), ['build', 'swap'], '换回来的那份不用再留，换下去的留着');
    await done(q);
  }

  /** 每晚睡下留一个存档点：日结里说存好了没有，进度只在这一处就提醒带走一份；隔天后悔了，点一下回到那一晚，回去过一趟它也还在。 */
  async function nightly({ p }) {
    const q = await device(p, { raw: await save(p, 35) }), line = () => q.textContent('.sum-sheet .saved'), nights = () => q.evaluate(() => G.Save.kept().filter((k) => k.why === 'night').map((k) => JSON.parse(k.raw).day));
    const sleep = async (at = q) => {
      await at.evaluate(() => { G.Panels.close(); if (G.Scenes.on()) G.Scenes.stop(); for (const w of [G.Tale, G.Side, G.Days]) w.hold = () => false; G.Side.due = () => ''; G.Tale.due = () => false; G.Sim.sleep(); });
      await at.waitForSelector('.sum-sheet .saved');
    }, broke = (at) => at.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('满了'); }; });
    await q.tap('[data-a=start]');
    await q.waitForFunction(() => !G.UI.titleShown());
    await sleep();
    assert.equal(await stored(q), 36, '睡下那一刻就存好了，读回来是第二天一早');
    assert.deepEqual(await nights(), [36]);
    assert.match(await line(), /存好了.*一个星期没来.*清掉/, '进度只在这个浏览器里，得提醒一声');
    assert.equal(await q.evaluate(() => {
      const body = document.querySelector('.sum-sheet .body'), long = body.querySelector('.duo').appendChild(G.UI.node('<div style="height:900px"></div>'));      // 帮手多、花样多的一天，日结要往下拉
      const r = body.querySelector('.saved').getBoundingClientRect(), b = body.getBoundingClientRect(), seen = body.scrollTop === 0 && r.top >= b.top && r.bottom <= Math.min(b.bottom, innerHeight);
      long.remove();
      return seen;
    }), true, '不用往下拉就看得见');
    await q.tap('.sum-sheet [data-a=file]');
    await q.waitForFunction(() => window.SENT);
    assert.match(await q.evaluate(() => window.SENT[0]), /第36天/);
    await q.waitForFunction(() => !/清掉/.test(document.querySelector('.sum-sheet .saved').textContent));      // 带走了就不催了，日结还开着
    await q.tap('.sum-sheet [data-a=next]');
    await q.evaluate(() => { G.state.coins = 7; G.Panels.close(); G.Panels.open('carry'); });
    await q.tap('.sheet .row:has-text("睡下时存的")');
    await q.waitForSelector('[role=alertdialog]:has-text("第 36 天")');
    await yes(q);
    await playing(q, 36);
    assert.ok(await q.evaluate(() => G.state.coins) > 30000, '没回到睡下那一晚');
    assert.deepEqual(await nights(), [36], '回去过一趟，存档点还在');
    await sleep();
    assert.deepEqual(await nights(), [37, 36]);
    assert.match(await line(), /存好了/);
    assert.doesNotMatch(await line(), /清掉|就没了/, '这几天带走过了，别天天催');
    // 存不进去的那晚：如实说，不说存好了
    await q.tap('.sum-sheet [data-a=next]');
    await broke(q);
    await sleep();
    assert.match(await line(), /没存上/);
    assert.equal(await q.locator('.sum-sheet [data-a=file]').count(), 1);
    // 头一天什么都没干就睡了，又存不进去：也带得走
    const first = await device(p, {});
    assert.match(await first.textContent('.title-page .foot'), /玩过的，点「搬存档」接过来/, '别处玩过的，一打开是空的，得告诉她去哪儿接');
    assert.deepEqual(await tidy(first), []);
    await first.tap('[data-a=start]');
    await first.waitForFunction(() => !G.UI.titleShown());
    await broke(first);
    await sleep(first);
    await first.tap('.sum-sheet [data-a=file]');
    await first.waitForFunction(() => window.SENT);
    assert.match(await first.evaluate(() => window.SENT[0]), /第2天/);
    await done(q, first);
  }

  /** 存档读不出来：不当成没玩过，说一声；就算从头玩起，原来那份一个字不少地收着，能存成文件发出来。 */
  async function broken({ p }) {
    const raw = (await save(p, 35)).slice(0, -60), q = await device(p, { raw });
    assert.match(await q.textContent('.title-page'), /没读出来/);
    assert.deepEqual(await tidy(q), []);
    await q.tap('[data-a=start]');
    await q.evaluate(() => { if (G.Scenes.on()) G.Scenes.stop(); G.state.day = 2; G.Save.now('manual'); });
    await q.reload();
    await q.waitForSelector('[data-a=start]:has-text("第 2 天")');
    assert.doesNotMatch(await q.textContent('.title-page'), /没读出来/);
    await q.tap('.title-page [data-a=carry]');
    await q.tap('.sheet .row:has-text("读不出来")');
    await q.waitForFunction(() => window.SENT);
    assert.equal(await q.evaluate(() => window.SENT[1]), raw);
    await done(q);
    // 读得出来，可是有一处坏了、开不了局：标题页照样出来；换回来也不成，眼下这局不动，那份能存成文件带出来
    const hurt = JSON.stringify(Object.assign(JSON.parse(await save(p, 35)), { residents: [{ house: '没有这间' }] })), h = await device(p, { raw: hurt });
    assert.match(await h.textContent('.title-page'), /没读出来/);
    await h.tap('[data-a=start]');
    const hands = () => h.evaluate(() => JSON.stringify(Object.assign(G.Sim.snapshot(), { savedAt: 0, clock: 0 })));
    await h.waitForFunction(() => G.LATE && !G.LATE.length);      // 外镇的画晚一步才到
    await h.evaluate(() => {                        // 正在外镇，背着鱼：原来的没动，就是这些也得在
      if (G.Scenes.on()) G.Scenes.stop();
      const id = Object.keys(G.TOWNS)[0];
      G.state.day = 2; G.state.clock = 12; G.state.towns[id].been = 1; G.Town.why = () => '';
      G.Home.inside = false; G.Panels.shut(); G.Town.go(id);
      G.Town.pack[Object.keys(G.FISH)[0]] = 9;
      G.Save.now('manual'); G.Panels.open('carry');
    });
    const had = await hands();
    await h.tap('.sheet .row:has-text("第 35 天"):has-text("换回来")');
    await yes(h);
    await h.waitForSelector('.sheet .note.warn:has-text("打不开")');
    assert.deepEqual(await h.evaluate(() => [G.state.day, G.UI.titleShown()]), [2, false]);
    assert.equal(await hands(), had, '说了原来的没动');
    await h.tap('.sheet .row:has-text("第 35 天"):has-text("存成文件")');
    await h.waitForFunction(() => window.SENT);
    assert.equal(await h.evaluate(() => window.SENT[1]), hurt);
    await h.evaluate(() => G.Panels.close());
    assert.equal(await h.evaluate(() => G.Save.now('manual')), true, '接着玩、照常存');
    await done(h);
    // 浏览器干脆不让存：留不了底，就别说收进留底
    const ctx = await p.context().browser().newContext(PHONE);
    await ctx.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('不让'); } }));
    const r = await tab(ctx);
    await r.evaluate(() => { G.state.day = 3; G.UI.restart(() => {}); });
    assert.match(await r.textContent('[role=alertdialog]'), /就没了/);
    assert.doesNotMatch(await r.textContent('[role=alertdialog]'), /留底/);
    await yes(r);
    await r.waitForFunction(() => G.state.day === 1);
    await done(r);
  }

  /**
   * 同一个浏览器开着几页（并排放着，或者一页在后头）：最后点了「继续游戏」的那页说了算，另一页当场回标题页，接着新的玩。
   */
  async function twice({ p }) {
    const old = await save(p, 36), a = await device(p, { raw: old }), b = await tab(a.context()), title = await tab(a.context());
    await title.evaluate(() => window.removeEventListener('storage', G.Save.look));
    const start = async (q, day) => { await q.tap('[data-a=start]'); await playing(q, day); await q.evaluate(() => { if (G.Scenes.on()) G.Scenes.stop(); }); };
    const yields = (q) => q.waitForSelector('.title-page:has-text("在另一个页面里接着玩了")');
    await start(a, 36);
    await a.evaluate(() => { G.state.coins = 1; });                       // 还没存过的，点到另一个窗口的时候也要存上
    await a.evaluate(() => window.dispatchEvent(new Event('blur')));
    await start(b, 36);
    await yields(a);
    assert.deepEqual(await tidy(a), []);
    assert.equal(await b.evaluate(() => G.state.coins), 1);
    // 又回头在这边玩：锅在火上、正问着话，那边一接手，也得让，从前那局的东西不能还盖在标题页上
    await start(a, 36);
    await yields(b);
    assert.equal(await a.evaluate(() => {
      G.Panels.open('wok', { id: 'grilled_fish', to: () => {} });
      document.querySelector('.sheet [data-a=go]').click(); G.Panels.close(); G.UI.restart(() => {}); return G.Panels.current();
    }), 'wok', '锅在火上，平常是关不掉的');
    await start(b, 36);
    await yields(a);
    assert.deepEqual(await a.evaluate(() => [G.Panels.isOpen(), document.querySelectorAll('.sheet').length, G.Sim.paused]), [false, 0, true]);
    // 屋里钟不走：在这边忙了半天，那边一直没点继续，就不会来抢
    await b.evaluate(() => { G.state.coins = 2; G.Save.now('manual'); });
    await turn(a, true);
    await turn(a, false);
    assert.deepEqual(await b.evaluate(() => [G.UI.titleShown(), G.Save.now('manual'), G.state.coins]), [false, true, 2]);
    await b.evaluate(() => { G.state.day = 41; G.Save.now('manual'); });
    await a.waitForSelector('[data-a=start]:has-text("第 41 天")');      // 并排开着，不用切走切回，日子也跟着换
    // 浏览器没来说一声的：存的时候、走开的时候自己也看得出来，不去盖新的
    await start(a, 41);
    await a.evaluate(() => window.removeEventListener('storage', G.Save.look));
    await start(b, 41);
    await b.evaluate(() => { G.state.day = 42; G.Save.now('manual'); });
    await a.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).day === 42, KEY);      // 这页存的，那页过几毫秒才看得见
    assert.deepEqual(await a.evaluate(() => [G.UI.titleShown(), G.Save.now('auto')]), [false, false]);
    await yields(a);
    assert.equal(await stored(a), 42, '旧的那页把新的盖掉了');

    // 一直停在标题页、又没听见的那页，上头写的还是老日子：点「搬存档」、点「继续游戏」，拿到的都得是新的
    assert.match(await title.textContent('[data-a=start]'), /第 36 天/);
    await title.tap('[data-a=carry]');
    await title.waitForSelector('.sheet .sec:has-text("第 42 天")');
    await title.evaluate(() => G.Panels.close());
    await start(title, 42);
    for (const q of [b, title]) { assert.deepEqual(q.errors, []); await q.close(); }
    await done(a);
  }

  /**
   * 旧版的一页：更新以前打开、还开着的标签页（2.4 和以前的），走开就写，不看别人存过没有。它拿老的盖上来，进度不退回去，那份也不扔。
   * 那边也往下玩了：问她用哪份，绿的钮是玩得久的。没答页面就重来了，接着问。
   */
  async function older({ p }) {
    const old = await save(p, 36), a = await device(p, { raw: old }), tag = await a.context().newPage();
    await tag.goto(PAGE.replace('index.html', 'css/ui.css'));                 // 那个没人看的标签页
    const back = (more) => tag.evaluate(([k, t, m]) => localStorage.setItem(k, JSON.stringify(Object.assign(JSON.parse(t), { savedAt: Date.now() }, m))), [KEY, old, more]);
    const olds = () => a.evaluate(() => G.Save.kept().filter((k) => k.why === 'old').length), ask = (word) => a.waitForSelector(`[role=alertdialog]:has-text("有两份进度"):has-text("${word}")`);
    const fits = () => a.evaluate(() => { const r = document.querySelector('[role=alertdialog]').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
    await a.tap('[data-a=start]');
    await playing(a, 36);
    await a.evaluate(() => { Object.assign(G.state, { day: 42, clock: 15.5, coins: 2 }); G.Save.now('manual'); });
    // 三十六天的盖上来：接着玩、存回来
    await back({ coins: 36 });
    await a.waitForFunction(() => G.Save.kept().some((k) => k.why === 'old'));
    assert.deepEqual(await a.evaluate(() => [G.UI.titleShown(), G.Panels.isOpen(), G.Save.now('manual'), G.state.day]), [false, false, true, 42]);
    assert.equal(await stored(a), 42);
    await back({ coins: 36 });
    await a.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).day === 42, KEY);
    assert.equal(await olds(), 1, '一样的只留一份，不把别的挤掉');
    // 那边也玩到同一天了：正玩着的这份在前头。挑了那边的，就接着那边的玩，这边的收进留底
    await back({ day: 42, coins: 777 });
    await ask('777');
    assert.match(await a.textContent('[role=alertdialog]'), /第 42 天 下午 3:\d0 · 2 金币.*第 42 天 下午 3:00 · 777 金币.*留底/);
    assert.equal(await fits(), true, '框出了屏幕');
    await a.tap('[role=alertdialog] [data-a=no]:has-text("用下午 3:00 的")');
    await a.waitForFunction(() => G.state.coins === 777 && !G.UI.titleShown() && !G.Panels.isOpen());
    assert.equal(await a.evaluate(() => G.Save.kept().some((k) => k.why === 'swap' && JSON.parse(k.raw).coins === 2)), true);
    // 新的关着的时候盖的：再打开，还是玩得久的那份。标题页上看不见提示条，写在底下
    await a.evaluate(() => { G.state.day = 43; G.Save.now('manual'); });
    await a.goto('about:blank');
    await back({ coins: 35 });
    assert.equal(await stored(tag), 36);
    await a.goto(PAGE);
    await a.waitForSelector('[data-a=start]:has-text("第 43 天")');
    await a.waitForSelector('.title-page .foot:has-text("就关掉吧")');
    assert.deepEqual(await tidy(a), []);
    await a.tap('[data-a=start]');
    await playing(a, 43);
    assert.equal(await stored(a), 43);
    // 一直在旧标签页里往下玩，好几天才回来。没答就刷新了：接着问，绿的是玩得久的那份
    await back({ day: 47, coins: 47 });
    await ask('第 47 天');
    await a.reload();
    await ask('第 47 天');
    assert.equal(await fits(), true, '框出了屏幕');
    await a.tap('[role=alertdialog] [data-a=yes]:has-text("用第 47 天的")');
    await playing(a, 47);
    assert.equal(await a.evaluate(() => G.Save.now('manual') && G.state.coins), 47);
    // 又去旧标签页玩了几个钟头，就在那儿刷新：绿的是刚玩的，答过了不再问
    await a.goto('about:blank');
    await back({ day: 47, clock: 20, coins: 48 });
    await a.goto(PAGE);
    await a.tap('[role=alertdialog] [data-a=yes]:has-text("用晚上 8:00 的")');
    await a.waitForFunction(() => !G.UI.titleShown() && G.state.coins === 48);
    await a.reload();
    await a.waitForSelector('[data-a=start]:has-text("第 47 天")');
    assert.deepEqual(await a.evaluate(() => { G.Save.update(0); return [G.Panels.isOpen(), G.state.coins]; }), [false, 48]);
    await tag.close();
    await done(a);
  }

  /** 在 Claude 里打开的：云端那份不用它，盖掉以前也留个底；那儿不让下载、不让分享、不让读剪贴板，就只摆能用的，不说假话。 */
  async function boxed({ p }) {
    const cloud = await save(p, 36), ctx = await p.context().browser().newContext(PHONE);
    await ctx.route(/^https:/, (r) => r.abort());
    await ctx.addInitScript((t) => {
      const no = () => Promise.reject(new Error('不让'));
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: (x) => { window.CLIP = x; return Promise.resolve(); }, readText: no } });
      navigator.share = no;
      HTMLAnchorElement.prototype.click = () => { window.DOWN = true; };
      const s = JSON.parse(t), doc = { v: 1, device: '别的设备', savedAt: 77, day: s.day, coins: s.coins, level: 5, blob: t };
      const ref = { onSnapshot: (next) => { window.PUSH = (d) => next({ exists: true, data: () => Object.assign({}, doc, d), metadata: {} }); setTimeout(PUSH, 100); return () => {}; }, set: (d) => { window.CLOUD = d.day; return Promise.resolve(); } };
      window.claude = { use: (n) => Promise.resolve(n === 'user' ? { id: () => Promise.resolve('u1') } : { doc: () => ref }) };
    }, cloud);
    const q = await tab(ctx);
    await q.evaluate(([k, t]) => { localStorage.clear(); localStorage.setItem(k, t); }, [KEY, await save(p, 4)]);
    await q.reload();
    await q.waitForSelector('[role=alertdialog]:has-text("云端有另一份进度")');
    await full(q);                                  // 留不下底：两边都不动，下回打开再问
    await q.tap('[role=alertdialog] [data-a=no]');
    await stuck(q);
    assert.deepEqual(await q.evaluate(() => [window.CLOUD, G.Save.status.cloud, G.state.day]), [undefined, 'ask', 4]);
    await full(q, false);
    await q.reload();
    await q.waitForSelector('[role=alertdialog]:has-text("云端有另一份进度")');
    await q.tap('[role=alertdialog] [data-a=no]');
    await q.waitForFunction(() => window.CLOUD === 4);
    assert.deepEqual(await q.evaluate(() => G.Save.kept().filter((k) => k.why === 'swap').map((k) => JSON.parse(k.raw).day)), [36], '云端那份盖掉以前没留底');
    await q.tap('.title-page [data-a=carry]');
    assert.equal(await q.locator('.sheet [data-a=file]').count(), 0, '存不成文件的地方，别摆这个钮');
    assert.match(await q.textContent('.sheet'), /Claude 账号/);
    await q.tap('.sheet [data-a=paste]');
    await q.waitForSelector('.sheet textarea', { state: 'visible' });
    // 日结：云端也有就不提醒；云端断了，提醒，点了是复制
    const sleep = () => q.evaluate(() => { G.Panels.close(); if (G.Scenes.on()) G.Scenes.stop(); for (const w of [G.Tale, G.Side, G.Days]) w.hold = () => false; G.Side.due = () => ''; G.Tale.due = () => false; G.Sim.sleep(); });
    await q.evaluate(() => G.Panels.close());
    await q.tap('[data-a=start]');
    await sleep();
    await q.waitForSelector('.sum-sheet .saved:has-text("存好了")');
    assert.equal(await q.locator('.sum-sheet [data-a=file]').count(), 0);
    await q.evaluate(() => { G.Save.status.cloud = 'error'; G.Panels.redraw(); });
    await q.tap('.sum-sheet [data-a=file]');
    await q.waitForFunction(() => /^渔火小馆的存档/.test(window.CLIP));
    assert.equal(await q.evaluate(() => !!window.DOWN), false);
    // 玩到一半，另一台设备存过：读取云端的，本机这份留一份底，只留一份
    await q.evaluate(() => { G.Panels.shut(); PUSH({ savedAt: 88 }); });
    await yes(q);
    await playing(q, 36);
    assert.deepEqual(await q.evaluate(() => G.Save.kept().filter((k) => k.why === 'swap').map((k) => JSON.parse(k.raw).day)), [5, 36]);
    await done(q);
  }

  /** 在 Claude 里，游戏一更新，开着的几页都自己换成新的，接着刚才那一刻玩。别的页面后来又存过的，让给它；停在标题页的，还停在标题页。 */
  async function renewed({ p }) {
    const ctx = await p.context().browser().newContext(PHONE), text = await save(p, 36);
    await ctx.route(/^https:/, (r) => r.abort());
    await ctx.addInitScript(() => { window.claude = { hot: { snapshot: (fn) => { window.HOT = fn; }, ready: (fn) => fn(JSON.parse(sessionStorage.getItem('hot') || '{}')) } }; });
    const a = await tab(ctx), b = await tab(ctx), coins = (q) => q.evaluate((k) => [G.state.coins, JSON.parse(localStorage.getItem(k)).coins], KEY);
    const renew = async (q) => { await q.evaluate(() => sessionStorage.setItem('hot', JSON.stringify(HOT()))); await q.reload(); };
    await a.evaluate(([k, t]) => { localStorage.clear(); localStorage.setItem(k, t); }, [KEY, text]);
    await a.reload();
    await a.waitForSelector('[data-a=start]:has-text("第 36 天")');
    await renew(a);
    await a.tap('[data-a=start]:has-text("第 36 天")');
    await playing(a, 36);
    await a.evaluate(() => { G.state.coins = 5; });
    await renew(a);
    await playing(a, 36);
    assert.equal(await a.evaluate(() => G.Save.now('auto')), true, '自己那份，照常接着存');
    assert.deepEqual(await coins(a), [5, 5]);
    await b.reload();                               // 一样的钟点，那边花过钱、也存了；这边没听见，就赶上更新
    await a.evaluate(() => window.removeEventListener('storage', G.Save.look));
    await b.tap('[data-a=start]');
    await playing(b, 36);
    await b.evaluate(() => { G.state.coins = 6; G.Save.now('manual'); });
    await renew(a);
    await a.waitForSelector('.title-page:has-text("在另一个页面里接着玩了")');
    assert.deepEqual(await coins(a), [6, 6], '那边花过的钱又回来了');
    assert.deepEqual([a.errors, b.errors], [[], []]);
    await ctx.close();
  }

  return { '进度搬到桌面版': move, '进度更新以后': renewed, '进度粘贴和文件': other, '进度留底': spare, '进度存档点': nightly, '进度读不出来': broken, '进度在 Claude 里': boxed, '进度开了两页': twice, '进度有两份': older };
};
