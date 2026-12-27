'use strict';
// 雇人开的渔船：请船工、去送、派差事、念日记、叫渔船拉去卖。由 tests/touch.cjs 带着跑：node tests/touch.cjs 渔船

/** 摆场景、量面板、点世界里的一处：touch-dine.cjs 也用。 */
function tools({ assert, settle, onScreen }) {
  /**
   * 船坞边上，第 32 天早上六点刚过，渔船 lv 级，hands 位船工。o：fresh 头一趟还没送过，job 差事，found 探到第几样，trips 出过几趟，clock 几点，full 鱼篓塞满。
   * 别的支线都讲完了，没有客人，不赶集不过节，货船没有要紧事。
   */
  async function bay(p, lv, hands, o = {}) {
    await p.evaluate(([lv, hands, o]) => {
      const s = G.state;
      Object.assign(s, { coins: 60000, wood: 400, stone: 400, day: 32, clock: o.clock || 6.05, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = true; s.flags.hopes = 9; s.tale.from = 1; s.tale.home = 24; s.stats.served = 9999;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 5, storage2: 5, storage3: 5, pier: 3, dock: 5, house1: 3, house2: 3, trawler: lv });
      s.gate.free = s.side.free = s.wear.seen = 1; s.zhou.seen = 2;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) if (!(o.fresh && /^crew[345]$/.test(id))) s.side.seen[id] = 24;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      s.daily = G.newDaily(32); Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 }); s.daily.fest.id = ''; s.daily.together.asked = 1;
      Object.assign(s.crew, { job: o.job || 'fish', found: o.found || 0, trips: o.trips || 0 });
      Object.assign(s.inv, { bream: 60, hairtail: 45, sardine: 90 }, o.full ? { sardine: G.fishCap(s) } : {});
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Fest.today = () => ''; G.Bazaar.market = () => false; G.Boat.ready = () => false; s.flags.boat = true; G.Tale.visitor = G.Side.visitor = () => null; G.Album.near = () => '';
      G.Map.refresh(G.map, s); G.Residents.sync(s);
      s.residents.slice(0, hands).forEach((r) => G.Residents.assign(s, r.id, 'sailor'));
      G.Actor.place(G.player, 36, 31); G.UI.refresh();
    }, [lv, hands, o]);
    await settle(p);
  }
  /** 面板里的按钮都够手指按，不出格；放不下的可以往下滑，左右不许出去。within 是只看面板的哪一块。 */
  async function roomy(p, within = '.sheet .body') {
    await p.waitForTimeout(260);                                                // 对话框弹出来那一下是缩着的
    const bad = await p.evaluate((q) => {
      const sheet = document.querySelector('.sheet').getBoundingClientRect(), bad = [];
      for (const b of document.querySelectorAll(`${q} button`)) {
        const r = b.getBoundingClientRect(), t = b.textContent.slice(0, 8);
        if (r.width < 44 || r.height < 43.5) bad.push(`${t} 太小 ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (r.left < sheet.left || r.right > sheet.right) bad.push(`${t} 出了面板`);
        if (b.scrollWidth > b.clientWidth + 1) bad.push(`${t} 字出格`);
      }
      return bad;
    }, within);
    assert.deepEqual(bad, []);
  }
  /** 手指点世界里的一处。 */
  async function poke(p, touch, x, y) { const q = await onScreen(p, x, y); await touch('touchStart', q.x, q.y); await touch('touchEnd'); }
  return { bay, roomy, poke };
}
module.exports = (kit) => {
  const { assert, skip, forward, settle, onScreen, says } = kit, { bay, roomy, poke } = tools(kit);
  const crew = (p) => p.evaluate(() => { const { on, job, sea } = G.state.daily.crew; return { on, job, sea, st: G.Crew.phase(G.state).st, trips: G.state.crew.trips }; });
  const text = (p, sel) => p.textContent(sel);
  const page = () => document.querySelector('.crew-log');

  /** 头一趟：请一位船工，早上去送，看着船开走；下午老周来看船底，递过来一个本子，头一页当场就念。 */
  async function first({ p, touch }) {
    await bay(p, 2, 0, { fresh: true });
    await says(p, '请位船工');
    await p.tap('.jobs [data-job=sailor]:not([disabled])');
    await p.tap('.sheet .x');
    await forward(p, () => G.Crew.aboard() === 1, 60);
    assert.equal((await crew(p)).on, 0, '上了船，等她');
    await says(p, '去送送');
    await p.evaluate(() => { for (let t = 0; t < 30 && !G.Scenes.on(); t += 1 / 60) G.Sim.update(1 / 60); });
    await p.waitForFunction(() => G.Scenes.on() && G.Side.playing === 'crew3', null, { timeout: 8000 });
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && G.Crew.phase(G.state).st === 'leave');
    await p.waitForFunction(() => /渔船出海了/.test(document.querySelector('.toasts').textContent));
    // 开着的船也点得着
    const at = await p.evaluate(() => { const q = G.Crew.where(G.state); return { x: q.x * 16, y: q.y * 16 }; });
    await settle(p);
    await poke(p, touch, at.x, at.y);
    assert.match(await text(p, '.crew-ship .sea-tip'), /湾口打鱼/);
    await p.tap('.sheet .x');
    await p.evaluate(() => { G.state.clock = 15.9; });
    await forward(p, () => G.state.daily.crew.on > 1, 60);
    await p.waitForFunction(() => /渔船回来了/.test(document.querySelector('.toasts').textContent));
    await p.waitForFunction(() => G.Scenes.on() && G.Side.playing === 'crew4', null, { timeout: 8000 });
    await skip(p);
    await p.waitForFunction(page, null, { timeout: 8000 });
    assert.match(await text(p, '.crew-log .msg'), /第 32 天/);
    await roomy(p);
    await p.tap('.crew-log [data-a=ok]');
    assert.equal(await p.evaluate(() => G.CrewUI.fresh(G.state)), false, '念过了，大按钮不再提');
  }
  first.field = true;

  /** 点停着的船：三样差事换着派，去哪片海、点名哪样鱼、哪样不卖、每样留几条。 */
  async function jobs({ p, touch }) {
    await bay(p, 3, 2, { found: 5, trips: 9, clock: 12.2 });
    const o = await p.evaluate(() => { const q = G.map.objects.find((m) => m.kind === 'trawler'); return { x: (q.x + q.w / 2) * 16, y: (q.y + q.h / 2) * 16 }; });
    await poke(p, touch, o.x, o.y);
    await forward(p, () => G.Panels.isOpen(), 30);
    assert.equal(await p.locator('.mate').count(), 2);
    await roomy(p);
    await p.tap('.crew-seas [data-id=anchor]');
    await p.tap('.grid [data-id=croaker]');
    assert.deepEqual(await p.evaluate(() => [G.state.crew.sea, Object.keys(G.state.crew.want)]), ['anchor', ['croaker']]);
    assert.equal(await p.locator('.crew-seas [data-id=far][disabled]').count(), 1, '船不够大的去不了，写着缘故');
    await p.tap('.crew-jobs [data-id=sell]');
    await roomy(p);
    const n = () => p.evaluate(() => G.Crew.hold(G.state).list.bream || 0);
    assert.equal(await n(), 40);
    await p.tap('[data-a=keep][data-v="40"]');
    assert.equal(await n(), 20, '多留二十条，就少卖二十条');
    await p.tap('.grid [data-id=bream]');
    assert.equal(await n(), 0);
    assert.match(await text(p, '.grid [data-id=bream]'), /不卖/);
    await p.tap('.crew-jobs [data-id=scout]');
    await roomy(p);
    assert.equal(await p.locator('.finds .cell').count(), 13);
    assert.equal(await p.evaluate(() => G.state.crew.job), 'scout');
    await p.tap('.crew-sheet .top-tabs [data-id=log]');
    assert.match(await text(p, '.sea-side'), /还没出过海/);
    await p.tap('.sheet .x');
  }

  /** 日记：回来了大按钮领着念；问她的那句当场就答，横着的手机不用往下找；面板里翻得到从前的。 */
  async function diary({ p }) {
    await bay(p, 3, 3, { trips: 9, clock: 7 });
    await p.evaluate(() => {
      const s = G.state, C = G.Crew;
      for (let i = 0; i < 13; i++) { s.crew.job = ['fish', 'sell', 'scout'][i % 3]; s.clock = 7; C.cast(s); s.clock = C.landAt(s); C.land(s); if (i < 12) { C.settle(s); s.day++; const f = s.daily.fired; s.daily = G.newDaily(s.day); Object.assign(s.daily.fired, f); } }
      s.crew.ask = { id: 'fog', pick: -1 }; s.crew.log.forEach((e, i) => { e.read = i < 11 ? 1 : 0; }); G.UI.refresh();
    });
    await says(p, '念航海日记');
    await p.waitForFunction(page);
    await roomy(p);
    assert.equal(await p.evaluate(() => { const r = document.querySelector('.crew-ask [data-a=pick]').getBoundingClientRect(), f = document.querySelector('.crew-log .btns').getBoundingClientRect(); return innerHeight > innerWidth || r.bottom <= f.top + 1; }), true, '问话的按钮不用滑就点得着');
    await p.tap('.crew-ask [data-i="0"]');
    assert.match(await text(p, '.crew-ask'), /记下了/);
    assert.equal(await p.evaluate(() => G.state.crew.ask.pick), 0);
    await p.tap('.crew-log [data-a=job]');
    await p.tap('.crew-sheet .top-tabs [data-id=log]');
    assert.equal(await p.locator('.crew-sheet .msg').count(), 12, '最近十二趟');
    await p.tap('.crew-ask [data-i="1"]');
    assert.equal(await p.evaluate(() => G.state.crew.ask.pick), 1, '船没走，还能改主意');
    await roomy(p);
    await p.tap('.sheet .x');
  }

  /** 鱼篓满了：大按钮一点，差事就换成卖货；第二天一早装船拉走，下午钱回来，鱼篓松了。 */
  async function sell({ p }) {
    await bay(p, 4, 3, { trips: 9, clock: 12.2, full: true });
    await says(p, '叫渔船拉去卖');
    assert.equal(await p.evaluate(() => G.state.crew.job), 'sell');
    assert.match(await text(p, '.crew-jobs .on'), /卖货/);
    assert.match(await text(p, '.sea-side'), /明早装船 160 条/);
    await p.tap('.sheet .x');
    await p.evaluate(() => { const s = G.state; s.day = 33; const f = s.daily.fired; s.daily = G.newDaily(33); Object.assign(s.daily.fired, f); s.clock = 6.05; });
    const was = await p.evaluate(() => [G.fishCount(G.state), G.state.coins]);
    await forward(p, () => G.state.daily.crew.on === 1, 90);
    assert.ok(await p.evaluate((n) => G.fishCount(G.state) < n - 100, was[0]), '一百多条装上船了');
    await p.evaluate(() => { G.state.clock = 15.9; });
    await forward(p, () => G.state.daily.crew.on > 1, 60);
    assert.ok(await p.evaluate((c) => G.state.coins > c + 3000, was[1]), '钱带回来了');
  }

  /** 她自己也出了海：海图上看得见自家的渔船；点它，船自己开过去，喊一声、扔两条鱼过来。 */
  async function meet({ p, touch }) {
    await bay(p, 3, 3, { trips: 9, clock: 7 });
    await p.evaluate(() => { const s = G.state; s.sea.trips = 3; G.Crew.cast(s); s.clock = 9.5; G.Panels.open('sea'); });
    assert.equal(await p.locator('.sea-chart .me').count(), 1);
    await p.tap('.sea-foot [data-a=go]');
    await p.waitForFunction(() => G.Town.at === 'sea');
    const at = await p.evaluate(() => { const q = G.Crew.spot(G.state); G.Sea.trip.wait = 1e9; Object.assign(G.player, { x: (q.x - 4.5) * 16, y: (q.y + 4.5) * 16, vx: 0, vy: 0 }); return { x: q.x * 16, y: q.y * 16 }; });
    await settle(p);
    assert.equal(await p.evaluate(() => G.state.daily.crew.met), 0);
    await poke(p, touch, at.x, at.y);
    await forward(p, () => G.state.daily.crew.met, 20);
    assert.equal(await p.evaluate(() => G.sum(G.Sea.trip.got)), 2);
    await p.evaluate(() => { for (let t = 0; t < 6; t += 1 / 60) G.Sim.update(1 / 60); });
    const off = await p.evaluate(() => { const q = G.Crew.spot(G.state); return Math.hypot(G.player.x / 16 - q.x, G.player.y / 16 - q.y); });
    assert.ok(off > 1.3 && off < 8, `挨着停下，不钻到船底下：${off.toFixed(1)}`);
  }
  meet.field = true;

  return { '渔船：头一趟，去送、去接、念头一页': first, '渔船：海上碰面': meet, '渔船：派差事': jobs, '渔船：念日记、拿主意': diary, '渔船：鱼篓满了拉去卖': sell };
};
module.exports.tools = tools;
