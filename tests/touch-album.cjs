'use strict';
// 相册：画像先生来的那天，满屏留影那一页，翻相册、补上他，领着去照，过节照一张。由 tests/touch.cjs 带着跑：node tests/touch.cjs 相册
module.exports = ({ assert, skip, forward, settle, onScreen, says }) => {
  /** 第 day 天早上，o：home 他哪天回来的（没回来是 0），clock 几点，pics 照过的格子（头几个空着半边：half 个），where 站在哪一格跟前。支线都讲完了，没有客人，不赶集。 */
  async function village(p, day, o = {}) {
    await p.evaluate(([day, o]) => {
      const s = G.state;
      Object.assign(s, { coins: 60000, wood: 400, stone: 400, day, clock: o.clock || 8, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = true; s.flags.hopes = 9; s.tale.from = 1; s.tale.home = o.home || 0; s.stats.served = 9999;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 5, storage2: 5, pier: 3, dock: 5, house1: 3, house2: 3, road: 3, bath: 3 }); Object.assign(s.bath, { name: '听雪汤', day: 3 });
      s.gate.free = s.side.free = s.wear.seen = 1;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) if (!(o.fresh && id === 'album1')) s.side.seen[id] = 2;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      s.daily = G.newDaily(day); Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 });
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Bazaar.market = () => false; G.Boat.ready = () => false; s.flags.boat = true; G.Tale.visitor = G.Side.visitor = G.Days.today = () => null; G.Tale.due = () => false;
      for (const id of G.Town.IDS) s.towns[id].been = 1;
      (o.pics || []).forEach((id, i) => { s.album.pics[id] = Object.assign(G.Album.sketch(s, id), { day: 3 + i }, i < (o.half || 0) ? { him: null } : { him: ['', '', ''] }); });
      G.Map.refresh(G.map, s); G.Residents.sync(s);
      if (o.where) { const q = G.Album.where(s, o.where); G.Actor.place(G.player, Math.floor(q.x / 16), Math.floor(q.y / 16)); } else G.Actor.place(G.player, 36, 24);
      G.UI.refresh();
    }, [day, o]);
    await settle(p);
  }
  const text = (p, sel) => p.textContent(sel), on = () => G.AlbumPage.on(), off = () => !G.AlbumPage.on() && !document.querySelector('.ap');
  const pic = (p, id) => p.evaluate((id) => G.state.album.pics[id], id);
  const paged = (p) => p.waitForFunction(on, null, { timeout: 15000 });
  /** 挑姿势、挑相框、挑题字的那一块：一屏摆全，没有压在「画下来」底下的。 */
  const flat = async (p) => assert.deepEqual(await p.evaluate(() => { const b = document.querySelector('.ap-body'); return b.scrollHeight > b.clientHeight + 1 ? [innerWidth, innerHeight, b.scrollHeight, b.clientHeight] : []; }), [], '不用往下翻');
  /** 满屏那一页：按钮够手指按，不出屏幕，字不出格；画占满它那一块，题的字没掉到画外头。 */
  async function roomy(p, sel = '.ap') {
    await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate((sel) => {
      const box = document.querySelector(sel).getBoundingClientRect(), bad = [];
      const row = document.querySelector('.ap-strip');
      if (row && (row.getBoundingClientRect().left < box.left || row.getBoundingClientRect().right > box.right)) bad.push('挑姿势那一排出了边');
      for (const b of document.querySelectorAll(sel + (sel === '.sheet' ? ' .body button' : ' button'))) {
        const r = b.getBoundingClientRect(), t = b.textContent.slice(0, 8) || b.dataset.a;
        if (!r.width || getComputedStyle(b).display === 'none') continue;
        if (r.width < 44 || r.height < 43.5) bad.push(`${t} 太小 ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (!b.closest('.ap-poses') && (r.left < box.left - 1 || r.right > box.right + 1)) bad.push(`${t} 出了边`);      // 姿势横着翻，没翻到的本来就在外头
        if (b.scrollWidth > b.clientWidth + 1) bad.push(`${t} 字出格`);
      }
      const art = document.querySelector('.ap-art'), c = art && art.querySelector('canvas').getBoundingClientRect(), a = art && art.getBoundingClientRect(), cap = art && art.querySelector('.ap-cap'), say = cap && cap.firstElementChild;
      if (art && (c.width < a.width - 1 || c.height < a.height * 0.8)) bad.push(`画没铺满 ${c.width}×${c.height} / ${a.width}×${a.height}`);
      const tall = art && ((cap.offsetParent ? cap.getBoundingClientRect().top : c.bottom) - c.top) / c.width * art.querySelector('canvas').width;
      if (art && tall < 108) bad.push(`画太矮，前头的东西要挡着人 ${Math.round(tall)}`);
      const gift = document.querySelector('.ap-gift'), body = document.querySelector('.ap-body');
      if (document.querySelector('.ap.tall.tabs') && body.scrollHeight > body.clientHeight + 1) bad.push(`这一栏没摆全，差 ${body.scrollHeight - body.clientHeight}`);
      if (gift && gift.getBoundingClientRect().bottom > body.getBoundingClientRect().bottom + 1) bad.push(`送的礼叫按钮压住了 ${Math.round(gift.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom)}`);
      if (art && cap.offsetParent && (say.offsetHeight > cap.clientHeight + 1 || say.scrollWidth > say.clientWidth + 1 || say.getBoundingClientRect().bottom > a.bottom + 1)) bad.push('题字出格');
      return bad;
    }, sel), []);
  }
  /** 窄的屏幕上分了几栏：翻到那一栏。 */
  const tab = async (p, k) => { if (await p.isVisible(`.ap-tabs [data-v=${k}]`)) await p.tap(`.ap-tabs [data-v=${k}]`); };
  const chosen = (p, a) => p.evaluate((a) => [...document.querySelectorAll(`.ap-body [data-a=${a}].on`)].map((b) => b.dataset.v), a);
  /** 按下「画下来」，等墨干了、印盖上。 */
  async function shoot(p) { await p.tap('.ap [data-a=shoot]'); await p.waitForFunction(() => document.querySelector('.ap-cap.stamp'), null, { timeout: 9000 }); }

  /** 画像先生路过，册子递到手里，当场照头一张：旁边空着半边；收好了，告诉她搁在哪儿，背包里真翻得着。 */
  async function first({ p }) {
    await village(p, 5, { fresh: true, where: 'door' });
    await p.waitForFunction(() => G.Scenes.on() && G.Side.playing === 'album1', null, { timeout: 15000 });
    await skip(p);
    await paged(p);
    assert.equal(await text(p, '.ap-head b'), '小馆门口');
    await roomy(p);
    await shoot(p);
    const q = await pic(p, 'door');
    assert.equal(q.him, null);
    assert.equal(await text(p, '.ap-seal'), '渔');
    await p.tap('.ap-acts [data-a=close]');
    await p.waitForFunction(() => !G.AlbumPage.on() && !G.Sim.paused && /背包/.test(document.querySelector('.toasts').textContent));
    await p.evaluate(() => G.Panels.open('bag'));
    await p.tap('.sheet [data-id=album]');
    await p.waitForFunction(() => G.Panels.current() === 'album' && /照好了 1 张/.test(document.querySelector('.sheet .body').textContent));
  }

  /** 站到跟前提一句；挑姿势、相框、题字；照完不满意重画、还是要原来那张；不照也叫一声。 */
  async function shot({ p }) {
    await village(p, 32, { home: 24, where: 'tree', pics: ['door', 'tree', 'pier'] });
    await p.evaluate(() => { delete G.state.album.pics.tree; G.state.album.got[3] = 1; });
    await says(p, '村口老树底下');
    await paged(p);
    await roomy(p);
    assert.equal(await p.evaluate(() => G.Sim.paused), true, '画着的时候，外头停着');
    await p.tap('.ap [data-a=pose][data-v=lean]');
    await tab(p, 'frame'); await roomy(p);
    await p.tap('.ap [data-a=frame][data-v=gui]');
    assert.match(await text(p, '.ap-head span'), /桂花笺.*彩头铺/, '还没有的，说得出去哪儿换');
    assert.deepEqual(await chosen(p, 'frame'), ['plain']);
    await tab(p, 'line'); await roomy(p);
    await p.tap('.ap [data-a=line][data-v="1"]');
    await shoot(p);
    await roomy(p);
    const one = await pic(p, 'tree');
    assert.deepEqual([one.pose, one.frame, one.line, one.him], ['lean', 'plain', 1, ['', '', '']]);
    await p.tap('.ap-acts [data-a=again]');
    await tab(p, 'pose');
    assert.deepEqual(await chosen(p, 'pose'), ['lean'], '重画从刚才挑的那样起');
    await p.tap('.ap [data-a=pose][data-v=cheer]');
    await p.tap('.ap [data-a=shoot]');
    await p.tap('.ap-art');                                                     // 等不及，点一下就画好
    await p.waitForFunction(() => document.querySelector('.ap-cap.stamp'));
    await p.tap('.ap-acts [data-a=close]');
    await p.waitForFunction(off);
    assert.equal((await pic(p, 'tree')).pose, 'cheer');
    // 照过的，再重画：还是要原来那张
    await p.evaluate(() => { window.told = []; G.UI.photo('tree', null, (ok) => told.push(ok)); });
    await tab(p, 'pose');
    await p.tap('.ap [data-a=pose][data-v=look]');
    await shoot(p);
    await roomy(p);
    assert.equal(await p.evaluate(() => { const [a, b] = ['again', 'undo'].map((k) => document.querySelector(`.ap-acts [data-a=${k}]`).getBoundingClientRect().top); return Math.round(a - b); }), 0, '两个小按钮并排，不摞成三层');
    await p.tap('.ap-acts [data-a=undo]');
    await p.waitForFunction(off);
    assert.equal((await pic(p, 'tree')).pose, 'cheer');
    await p.evaluate(() => G.UI.photo('tree', null, (ok) => told.push(ok)));
    await p.tap('.ap-x');
    await p.waitForFunction(off);
    await p.evaluate(() => { G.UI.photo('tree', null, (ok) => told.push(ok)); G.Scenes.skip(); });      // 别处叫它收起来，也算不照
    await p.waitForFunction(off);
    assert.deepEqual(await p.evaluate(() => told), [true, false, false], '照完、不照，都只叫一声');
    assert.equal(await p.evaluate(() => G.Sim.paused), false);
  }

  /** 相册四页；点开大图，左右翻、换框、换题字；空着半边的补上他；挂墙的那张挑一张换上。 */
  async function album({ p, touch }) {
    await village(p, 32, { home: 24, pics: ['door', 'pier', 'field', 'bath', 'fest_moon', 'capital_gate'], half: 2 });
    await p.evaluate(() => { Object.assign(G.state.album.got, { 3: 9, 6: 9 }); G.state.album.frames.lang = 1; G.UI.album(); });
    for (const [k, n] of [['cover', 1], ['out', 10], ['fest', 8], ['home', 10]]) {
      await p.tap(`.sheet [data-a=tab][data-id=${k}]`);
      await p.waitForFunction((n) => document.querySelectorAll('.sheet .al-cell').length === n && !document.querySelector('.sheet i.al-pic:empty'), n);
      await roomy(p, '.sheet');
    }
    await p.tap('.sheet [data-a=see][data-id=door]');
    await paged(p);
    await roomy(p);
    assert.match(await text(p, '.ap-head span'), /^\d \/ 6 张$/);
    const art = await p.evaluate(() => { const r = document.querySelector('.ap-art').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 3 }; });
    const name = () => text(p, '.ap-head b');
    await touch('touchStart', art.x + 80, art.y); await touch('touchMove', art.x - 20, art.y); await touch('touchEnd');
    await p.waitForFunction(() => document.querySelector('.ap-head b').textContent !== '小馆门口');
    await p.tap('.ap [data-a=prev]');
    assert.equal(await name(), '小馆门口');
    await tab(p, 'frame');
    await p.tap('.ap [data-a=frame][data-v=lang]');
    await tab(p, 'line');
    await p.tap('.ap [data-a=line][data-v="2"]');
    assert.deepEqual(await p.evaluate(() => { const { frame, line } = G.state.album.pics.door; return [frame, line]; }), ['lang', 2], '照好的，框和题字随时能换');
    await p.tap('.ap [data-a=mend]');
    await p.waitForFunction(() => document.querySelector('.ap [data-a=to]'), null, { timeout: 9000 });
    await roomy(p);
    await tab(p, 'frame');
    await p.waitForFunction(() => document.querySelector('.ap [data-frame=plain][data-ok]'));
    assert.equal(await p.evaluate(() => document.querySelector('.ap [data-frame=plain]').getContext('2d').getImageData(34, 24, 1, 1).data[3]), 255, '相框里垫着这张画，不是空的');
    assert.deepEqual(await p.evaluate(() => { const { him, late } = G.state.album.pics.door; return [him, late]; }), [['', '', ''], 32]);
    await p.tap('.ap [data-a=to]');
    assert.equal(await name(), '栈桥上', '还有空着的，接着补');
    await p.tap('.ap [data-a=mend]');
    await p.waitForFunction(() => /补上了他/.test(document.querySelector('.ap-body').textContent) && document.querySelector('.ap-acts').children.length, null, { timeout: 9000 });
    assert.equal(await p.isVisible('.ap [data-a=to]'), false, '都补齐了');
    await p.tap('.ap-x');
    await p.waitForFunction(() => !G.AlbumPage.on() && G.Panels.current() === 'album');
    await p.tap('.sheet .x');
    // 墙上的相框：看大图，换一张
    await p.evaluate(() => { const s = G.state; G.Decor.give(s, 'photoframe'); window.frame = { id: 'photoframe', x: 3, y: 1, pic: 'door' }; s.home.put.push(frame); G.UI.hungPhoto(frame); });
    await p.tap('.ap [data-a=extra]');
    await p.waitForFunction(() => G.Panels.current() === 'albumpick' && !document.querySelector('.sheet i.al-pic:empty'));
    await roomy(p, '.sheet');
    await p.tap('.sheet [data-a=pick][data-id=bath]');
    assert.deepEqual(await p.evaluate(() => [frame.pic, G.Panels.isOpen(), G.Sim.paused]), ['bath', false, false]);
    // 收旧的那一页时它又翻开一页（重照到一半，回头要看原来那张）：都收干净，不剩一页关不掉的
    await p.evaluate(() => { if (G.Panels.isOpen()) G.Panels.close(); G.UI.photo('pier', null, () => G.AlbumPage.look('door')); G.UI.photo('pier'); });
    assert.equal(await p.locator('.ap:not(.out)').count(), 1);
    await p.tap('.ap:not(.out) .ap-x'); await p.waitForFunction(off);
  }

  /** 「带我去」办到底：村里的走过去就开始画，小屋的进屋再画；外镇的坐上车、到了接着领，天没黑的坐下等。 */
  async function lead({ p }) {
    // 走到跟前，大按钮上提一句；手指落下去那一刻人已经走开了，照的还是按钮上写的那一格
    const asks = (yes) => p.waitForFunction((q) => /在这儿画一张/.test((G.UI.ask(G.state) || {}).label) === q, yes);
    await village(p, 32, { where: 'pier' });
    await asks(true);
    const press = await p.evaluateHandle(() => G.UI.ask(G.state).go);
    await p.evaluate(() => { G.Actor.place(G.player, 30, 18); });
    await asks(false);
    await p.evaluate((fn) => fn(), press);
    assert.equal(await text(p, '.ap-head b'), '栈桥上');
    await p.tap('.ap-x'); await p.waitForFunction(off);
    // 点开了又不画：人还站在那儿，今天大按钮不再提，后头的事轮得上；地上的记号留着，想画随时画
    await village(p, 33, { where: 'pier' });
    await says(p, '在这儿画一张');
    await paged(p);
    await p.tap('.ap-x'); await p.waitForFunction(off);
    await p.waitForTimeout(700);
    await asks(false);
    assert.equal(await p.evaluate(() => G.map.objects.some((o) => o.act === 'album' && o.slot === 'pier') && G.Album.near(G.state)), 'pier');
    await village(p, 32, { home: 0, pics: ['door'] });
    const go = async (group, id) => {
      await p.evaluate(() => G.UI.album());
      await p.tap(`.sheet [data-a=tab][data-id=${group}]`);
      await p.tap(`.sheet [data-a=go][data-id=${id}]`);
    };
    await go('home', 'pier');
    await forward(p, on, 60);
    assert.equal(await text(p, '.ap-head b'), '栈桥上');
    await p.tap('.ap-x'); await p.waitForFunction(off);
    await go('home', 'room');
    await forward(p, () => G.Home.inside, 60);
    await paged(p);
    assert.equal(await text(p, '.ap-head b'), '小屋窗前');
    await p.tap('.ap-x'); await p.waitForFunction(off);
    await p.evaluate(() => { G.Home.leave(); G.state.clock = 16; });
    await go('out', 'sand_spring');
    await p.waitForFunction(() => G.Panels.current() === 'station');
    await p.evaluate(() => { G.Panels.close(); G.Town.go('sand'); });
    await p.waitForFunction(() => G.Town.at === 'sand', null, { timeout: 15000 });
    if (await p.evaluate(() => G.Scenes.on())) await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Sim.paused, null, { timeout: 15000 });
    await says(p, '去留影 · 月牙泉边');
    await forward(p, () => /坐下等天黑/.test((G.Sim.guide() || {}).label), 60);
    await says(p, '坐下等天黑');
    await paged(p);
    assert.ok(await p.evaluate(() => G.state.clock) >= 19);
    await shoot(p);
    await p.tap('.ap-acts [data-a=close]'); await p.waitForFunction(off);
    assert.equal(await p.evaluate(() => /留影/.test((G.Sim.guide() || {}).label)), false, '照过了，不再领');
  }

  /** 过节：他没回来的那一年，大按钮提一句；三样里挑一样，画跟着变。他回来以后由别处叫开，做哪样是说好了的。 */
  async function fest({ p }) {
    const day = await p.evaluate(() => { const s = G.state; for (let d = 6; d < 40; d++) if ((G.Year.fest(s, d) || {}).id === 'eve') return d; return 0; });
    await village(p, day, {});
    await p.evaluate(() => { G.Fest.played = () => true; });                    // 台子上玩过了，才轮到它
    await says(p, '除夕了');
    await paged(p);
    await roomy(p);
    assert.equal(await text(p, '.ap-head b'), '除夕');
    await tab(p, 'theme');
    const say = await text(p, '.ap-say');
    await p.tap('.ap [data-a=theme][data-v=vigil]');
    assert.notEqual(await text(p, '.ap-say'), say, '换一样做，题的字也换');
    await shoot(p);
    assert.equal((await pic(p, 'fest_eve')).theme, 'vigil');
    await p.tap('.ap-acts [data-a=close]'); await p.waitForFunction(off);
    assert.equal(await p.evaluate(() => /除夕了/.test(document.querySelector('.service').textContent)), false, '照过了，不再提');
    await p.evaluate(() => { G.state.tale.home = 2; window.told = null; G.UI.photo('fest_eve', { theme: 'feast' }, (ok) => { told = ok; }); });
    assert.equal(await p.evaluate(() => !!document.querySelector('.ap-sec.theme')), false, '说好了做哪样，就不再问');
    assert.match(await text(p, '.ap-head b'), /年夜饭/);
    await shoot(p);
    await p.tap('.ap-acts [data-a=close]');
    await p.waitForFunction(() => told === true);
    // 第二十张：名字最长、礼最多的一回，也都摆得下
    await p.evaluate(() => { const { album } = G.state, A = G.Album; Object.assign(album.got, { 3: 1, 6: 1, 10: 1, 15: 1 }); album.pics = {}; A.why = () => ''; A.IDS.filter((id) => id !== 'fest_solstice').slice(0, 19).forEach((id) => { album.pics[id] = A.sketch(G.state, id); }); G.UI.photo('fest_solstice', { theme: 'stove' }); });
    await shoot(p);
    assert.match(await text(p, '.ap-gift'), /集够 20 张.*月洞框/);
    await roomy(p);
    await p.tap('.ap-acts [data-a=close]'); await p.waitForFunction(off);
  }

  /** 记下大图正画着哪个姿势。 */
  const watch = (p) => p.evaluate(() => { const real = G.AlbumArt.photo; G.AlbumArt.photo = (...a) => { window.drawn = a[4].pose; return real(...a); }; });
  const drawn = (p, k) => p.waitForFunction((k) => window.drawn === k, k, { timeout: 1500 });
  const listed = (p) => p.evaluate(() => [...document.querySelectorAll('.ap-poses button')].map((b) => b.dataset.v));

  /** 挑姿势那一排：手指划得动，「›」翻得到头，十四样个个按得着；一换，大图跟着变；存下来相册里看得见；下回从上回那样起。 */
  async function poses({ p, touch }) {
    await village(p, 32, { home: 24 });
    await watch(p);
    await p.evaluate(() => { window.told = null; G.state.cat.home = 5; G.UI.photo('door', null, (ok) => { told = ok; }); });
    await paged(p);
    await roomy(p);
    if (await p.isVisible('.ap-sec.line') && !(await p.isVisible('.ap-tabs'))) assert.ok(await p.evaluate(() => { const b = document.querySelector('.ap-body'); return b.scrollHeight <= b.clientHeight + 1; }), '平板上姿势、相框、题字一屏摆全');
    const all = await listed(p), row = () => p.evaluate(() => { const r = document.querySelector('.ap-poses'); return { x: Math.round(r.scrollLeft), back: !document.querySelector('.ap-roll.prev').hidden, more: !document.querySelector('.ap-roll.next').hidden }; });
    const free = () => p.evaluate(() => [...document.querySelectorAll('.ap-poses button')].filter((b) => { const r = b.getBoundingClientRect(), y = r.top + r.height / 2; return [r.left + r.width * 0.3, r.left + r.width * 0.7].every((x) => b.contains(document.elementFromPoint(x, y))); }).map((b) => b.dataset.v));
    assert.equal(all.length, 14);
    assert.deepEqual(await row(), { x: 0, back: false, more: true }, '后头还有，看得出来');
    const box = await p.evaluate(() => { const r = document.querySelector('.ap-poses').getBoundingClientRect(); return { x: r.left + r.width * 0.7, y: r.top + r.height * 0.4 }; });
    await touch('touchStart', box.x, box.y);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', box.x - i * 12, box.y); await p.waitForTimeout(16); }
    await touch('touchEnd');
    await p.waitForTimeout(300);
    assert.ok((await row()).x > 30, '手指一划就翻');
    assert.deepEqual(await chosen(p, 'pose'), ['side'], '划着翻，不算挑中');
    await p.evaluate(() => { document.querySelector('.ap-poses').scrollLeft = 0; });
    await p.waitForTimeout(150);
    const got = new Set(await free());
    let taps = 0;
    for (; taps < 9 && (await row()).more; taps++) { await p.tap('.ap-roll.next'); await p.waitForTimeout(550); for (const k of await free()) got.add(k); }
    assert.deepEqual(all.filter((k) => !got.has(k)), [], '翻一遍，个个按得着');
    assert.ok(taps <= 5, `翻到头要按 ${taps} 下，太多`);
    assert.equal((await row()).back, true);
    await p.tap(`.ap [data-a=pose][data-v=${all[13]}]`);                          // 最后一样
    await drawn(p, all[13]);
    await p.evaluate(() => { document.querySelector('.ap-poses').scrollLeft = 0; });
    const plain = await text(p, '.ap-say');
    await p.tap('.ap [data-a=pose][data-v=hug]');
    await drawn(p, 'hug');
    assert.deepEqual(await chosen(p, 'pose'), ['hug']);
    assert.notEqual(await text(p, '.ap-say'), plain, '这个姿势自己有一句');
    await tab(p, 'line'); await roomy(p);
    assert.deepEqual(await chosen(p, 'line'), ['3']);
    assert.equal(await p.evaluate(() => document.querySelector('.ap-line').dataset.v), '3', '自己那句摆在最前头');
    await shoot(p);
    const q = await pic(p, 'door');
    assert.deepEqual([q.pose, q.line], ['hug', 3]);
    await p.tap('.ap-acts [data-a=close]');
    await p.waitForFunction(() => told === true && !document.querySelector('.ap'));
    await p.evaluate(() => { window.drawn = ''; G.UI.album(); });
    await p.tap('.sheet [data-a=tab][data-id=home]');
    await p.waitForFunction(() => !document.querySelector('.sheet i.al-pic:empty'));
    await p.tap('.sheet [data-a=see][data-id=door]');
    await paged(p);
    await drawn(p, 'hug');
    await p.tap('.ap-x'); await p.waitForFunction(() => !G.AlbumPage.on());
    await p.evaluate(() => { G.Panels.close(); G.UI.photo('pier'); });
    await paged(p);
    await drawn(p, 'hug');
    assert.deepEqual(await chosen(p, 'pose'), ['hug'], '上回挑的，下回还在');
    assert.ok((await free()).includes('hug'), '挑中的那个，一打开就看得见');
    await p.tap('.ap-x'); await p.waitForFunction(off);
    // 转个方向：十样的这一格，手机横着一屏摆完，别处要翻。该翻的翻得动，用不着的按钮收起来；哪个方向都不用往下翻
    await p.evaluate(() => { G.Album.why = () => ''; G.UI.photo('fest_moon', { theme: 'cake' }); });
    await paged(p);
    const { width, height } = p.viewportSize();
    for (const [w, h, more] of [[390, 844, true], [844, 390, false], [390, 844, true], [820, 1180, true], [768, 954, true], [1180, 710, true], [width, height]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(250);
      if (more == null) continue;
      assert.deepEqual(await row(), { x: 0, back: false, more }, `${w}×${h}`);
      if (!more) assert.equal((await free()).length, 10, `${w}×${h} 十样都露着`);
      await flat(p);
    }
    await p.tap('.ap-x'); await p.waitForFunction(off);
  }

  /** 他没回来：八样，一屏摆完；一个人牵不了手的不列，一个字不提他；这一格坐不下就站好，换一格又坐回来。 */
  async function alone({ p }) {
    await village(p, 12, { home: 0 });
    await watch(p);
    await p.evaluate(() => { G.Album.why = () => ''; G.state.cat.home = 5; G.UI.photo('pier'); });
    await paged(p);
    await roomy(p);
    assert.deepEqual(await listed(p), 'side wave akimbo chin fish look cheer cat'.split(' '));
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.ap-roll')].map((b) => b.hidden)), [true, true], '一屏摆完，不用翻');
    for (const k of await listed(p)) {
      await p.tap(`.ap [data-a=pose][data-v=${k}]`);
      await drawn(p, k);
      assert.doesNotMatch(await text(p, '.ap'), /阿舟|他/, `挑了 ${k}，露了他`);
    }
    await p.tap('.ap [data-a=pose][data-v=chin]');
    await shoot(p);
    assert.equal((await pic(p, 'pier')).pose, 'chin');
    assert.equal(await p.evaluate(() => G.state.album.pics.pier.him), null);
    await p.tap('.ap-acts [data-a=close]'); await p.waitForFunction(off);
    for (const [slot, theme, pose] of [['fest_moon', 'cake', 'side'], ['door', '', 'chin']]) {
      await p.evaluate(([slot, theme]) => G.UI.photo(slot, theme ? { theme } : null), [slot, theme]);
      await paged(p);
      await drawn(p, pose);
      assert.equal((await listed(p)).includes('chin'), pose === 'chin', slot);
      await p.tap('.ap-x'); await p.waitForFunction(off);
    }
  }

  /** 过节：手上有事的先忙着；挑了别的，换一样做也跟着；跟前有桌子摆不下的不列，先站好，换开了还是她挑的。 */
  async function festive({ p }) {
    await village(p, 32, { home: 24 });
    await watch(p);
    await p.evaluate(() => { G.Album.why = () => ''; G.UI.photo('fest_dragon'); });
    await paged(p);
    const theme = async (k) => { await tab(p, 'theme'); await p.tap(`.ap [data-a=theme][data-v=${k}]`); await tab(p, 'pose'); };
    await theme('herb');
    await drawn(p, 'side');
    assert.match(await text(p, '.ap-poses .on'), /忙着/);
    await p.tap('.ap [data-a=pose][data-v=spin]');
    await drawn(p, 'spin');
    await theme('zongzi');
    await roomy(p);
    await drawn(p, 'side');
    assert.match(await text(p, '.ap-poses .on'), /并肩/);
    assert.equal((await listed(p)).some((k) => ['spin', 'sit', 'carry', 'umbrella'].includes(k)), false, '跟前一张桌子，摆不下的不列');
    await theme('thread');
    await drawn(p, 'spin');
    assert.deepEqual(await chosen(p, 'pose'), ['spin']);
    await roomy(p);
    await flat(p);
    await shoot(p);
    const q = await pic(p, 'fest_dragon');
    assert.deepEqual([q.theme, q.pose], ['thread', 'spin']);
    await p.tap('.ap-acts [data-a=close]'); await p.waitForFunction(off);
  }

  /** 换遍衣裳、帽子、手里的东西，两张脸都得露着：每个人单独画一遍，再跟合起来那张比脸那一块。往后添了衣裳，这儿也跟着查。 */
  async function faces({ p }) {
    assert.deepEqual(await p.evaluate(async () => {
      const Art = G.AlbumArt, S = G.Sprites, s = G.state, real = Object.assign({}, Art.POSES), W = 160, H = 110, FACE = { down: [8, 16], right: [17, 10], left: [5, 10] }, bad = [];
      const mk = () => G.Px.make(W, H, true).getContext('2d', { willReadFrequently: true }), g = mk(), h = mk();
      let who = '', at = {};
      for (const k in real) Art.POSES[k] = (c, x, y, q) => {      // who 空着是照常画，记下两个人站哪儿；写着谁就只画谁的身子
        const one = (n, fn) => (dx, o, w) => { const { only, dir = 'down' } = w || {}; if (!who && !only) at[n] = { dx, o: o || {}, dir }; if (!who || (who === n && !only)) fn(dx, o, w); };
        real[k](c, x, y, Object.assign({}, q, { she: one('she', q.she), he: one('he', q.he), prop: who ? () => {} : q.prop }));
      };
      const hers = [['', ''], ...Object.keys(G.CLOTHES).map((k) => [k, '']), ...Object.keys(G.HATS).map((k) => ['', k])], his = [['', '', ''], ...Object.keys(G.HIS).flatMap((k) => [[k, '', ''], ['', k, ''], ['', '', k]])].filter((v, i, all) => all.findIndex((q) => JSON.stringify(S.him(s, q)) === JSON.stringify(S.him(s, v))) === i);
      const shot = (c, q, t, n) => { who = n; c.clearRect(0, 0, W, H); Art.couple(c, W / 2, H - 10, q, t); return c.getImageData(0, 0, W, H).data; };
      for (const pose in real) for (let i = 0; i < Math.max(hers.length, his.length); i++) {
        if (i % 12 === 0) await new Promise((done) => setTimeout(done, 30));      // 歇一口气：一气拼上千张小人，旁边开着的那页画布要叫它挤空
        const a = hers[i % hers.length], b = his[i % his.length], t = [0.35, 2.05, 5.2][i % 3], q = { her: S.her(s, a), him: S.him(s, b), shape: null, pose, tone: [255, 255, 255], night: false }, full = shot(g, q, t, '');
        for (const n of ['she', 'he']) {
          const { dx, o, dir } = at[n], box = FACE[dir];
          if (!box) continue;
          const own = shot(h, q, t, n), X = W / 2 + dx - 16 + (o.tilt || 0) + box[0], Y = H - 35 - (o.lift || 0) + (o.drop || 0);
          let same = 0, all = 0;
          for (let y = 0; y < 9; y++) for (let x = 0; x < box[1]; x++) { const k = ((Y + y) * W + X + x) * 4; if (!own[k + 3]) continue; all++; if (own[k] === full[k] && own[k + 1] === full[k + 1] && own[k + 2] === full[k + 2]) same++; }
          if (all < 60) bad.push(`${pose} 没找着${n === 'she' ? '她' : '他'}的脸`);
          else if (same < all * (pose === 'chin' ? 0.8 : 0.95)) bad.push(`${pose} ${n === 'she' ? '她' : '他'}的脸挡住了，只剩 ${Math.round(same / all * 100)}%：${a} / ${b}`);
        }
      }
      Object.assign(Art.POSES, real);
      return bad.slice(0, 8);
    }), []);
  }
  first.field = true;
  return { '相册：姿势翻到头': poses, '相册：一个人留影': alone, '相册：过节换着挑姿势': festive, '相册：换哪一身脸都露着': faces, '相册：画像先生来的那天': first, '相册：留一张影': shot, '相册：翻一翻、补上他': album, '相册：领着去照': lead, '相册：过节照一张': fest };
};
