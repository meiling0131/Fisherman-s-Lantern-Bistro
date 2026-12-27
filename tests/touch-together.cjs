'use strict';
// 和阿舟一起出门、一起过节：放假的早上约他、挑地方、三处走完留影；说好过了午市去；走开了、重开了接着走；过节换衣裳、挑一样、手上做一下、留影；收了摊守岁；心里甜。
// 由 tests/touch.cjs 带着跑：node tests/touch.cjs 一起
module.exports = (kit) => {
  const { assert, WIDE, TALL, skip, forward, settle, says } = kit;
  /**
   * 他第 30 天回来的，今天是第 n 天（31、34 歇课，32 上学，36 冬至，38 除夕），五处外镇都去熟了：那边的事办完了，景也看过了。没有客人、没有别的急事。
   * o：clock 几点；met 从前约过了；fest 今天真过节（不写就当平常日子）；daily 他俩今天那份存档里先写好的。留影垫着，拍了哪几张记在 window.shots。
   */
  async function day(p, n, o = {}) {
    await p.evaluate(([n, o]) => {
      const s = G.state;
      if (G.Home.inside) G.Home.leave();
      Object.assign(s, { coins: 60000, wood: 4000, stone: 4000, day: n, clock: o.clock || 7, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = s.flags.boat = true; s.flags.hopes = 9; s.tale.from = 7; s.tale.home = 30; s.tale.read = 24; s.stats.served = 9999;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 5, pier: 3, dock: 5, house1: 3, house2: 3, bazaar: 3, road: 3 });
      s.gate.free = s.side.free = s.wear.seen = 1;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) s.side.seen[id] = 24;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      for (const id of G.Town.IDS.filter((q) => G.Together.TRIPS[q])) {
        const t = G.TOWNS[id], all = (list, v) => Object.fromEntries(list.map((q) => [q.id || q, v]));
        Object.assign(s.towns[id], { been: 4, trade: true, heard: { salt: 1, sweet: 1, sour: 1, hot: 1, aroma: 1 }, open: all(Object.keys(t.out.areas), 3), seen: all(t.out.sights, 3), said: all(t.out.talks, 1) });
        s.known[t.dish] = 1;
      }
      s.daily = G.newDaily(n); Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 }); s.daily.event.st = 'done'; s.daily.book.pick = 0; s.daily.weather = '晴天';
      s.together = Object.assign(G.Together.blank(), { met: o.met || 0 }); Object.assign(s.daily.together, o.daily); s.zhou.seen = 2;
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Bazaar.market = () => false; G.Boat.ready = () => false; G.Tale.visitor = G.Side.visitor = () => null; G.Side.due = () => ''; G.Booking.offer = () => []; G.Days.guide = G.Sim.restock = () => null; G.Farm.level = () => 0;
      if (!o.fest) G.Fest.today = () => '';
      window.shots = []; G.Album.why = () => ''; G.UI.photo = (slot, q, done) => { window.shots.push([slot, (q && q.theme) || '']); if (done) done(false); };
      G.customers.length = 0; G.Map.refresh(G.map, s); G.Residents.sync(s);
      G.Actor.place(G.player, 26, 27); G.UI.refresh();
    }, [n, o]);
    await settle(p);
  }
  const text = (p, sel) => p.textContent(sel);
  const us = (p) => p.evaluate(() => JSON.parse(JSON.stringify(G.state.together)));
  const service = (p) => p.evaluate(() => { const b = document.querySelector('.service'); return b.hidden ? '' : b.textContent; });
  /** 小条上冒过这句话。 */
  const told = (p, words) => p.waitForFunction((t) => document.querySelector('.toasts').textContent.includes(t), words);
  /** 面板里的按钮都够手指按，不出格；放不下的可以往下滑，左右不许出去。 */
  async function roomy(p) {
    await p.waitForTimeout(260);                                                // 弹出来那一下是缩着的
    const bad = await p.evaluate(() => {
      const box = document.querySelector('.sheet .body'), sheet = document.querySelector('.sheet').getBoundingClientRect(), bad = [];
      if (box.scrollWidth > box.clientWidth + 1) bad.push(`左右撑出去了 ${box.scrollWidth}/${box.clientWidth}`);
      for (const b of box.querySelectorAll('button')) {
        const r = b.getBoundingClientRect(), t = b.textContent.trim().slice(0, 8);
        if (!r.width) continue;                                                 // 横着的手机上收起来的
        if (r.width < 44 || r.height < 43.5) bad.push(`${t} 太小 ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (!b.closest('.tr-stops') && (r.left < sheet.left || r.right > sheet.right)) bad.push(`${t} 出了面板`);
        if (b.scrollWidth > b.clientWidth + 1) bad.push(`${t} 字出格`);
      }
      return bad;
    });
    assert.deepEqual(bad, []);
  }
  /** 路上那几秒跳过，到了镇上。 */
  async function arrive(p, id) {
    await skip(p);
    await p.waitForFunction((t) => !G.Scenes.on() && !G.Sim.paused && G.Town.at === t, id);
  }
  async function home(p) {
    await p.evaluate(() => { G.Town.back(); });
    await skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Town.at);
  }
  /** 两个人都站定了：脚底下走得了人，一左一右挨着（凑近的、退了一步的也算），露在话框上头。 */
  const stand = (p) => p.evaluate(() => {
    const m = G.Town.mate.actor, u = G.player, R = G.Render, free = (a) => { const t = G.Actor.tileOf(a); return G.Map.walkable(G.map, t.x, t.y); };
    const a = R.toWorld(0, 0).y, b = R.toWorld(0, 100).y, foot = (u.y - R.lift(u) - a) / (b - a) * 100;
    return { free: free(m) && free(u), apart: Math.round(Math.abs(m.x - u.x)), level: Math.abs(m.y - u.y) < 2, over: Math.round(document.querySelector('.talk-box').getBoundingClientRect().top - foot) };
  });

  /** 放假的早上：大按钮上约他，头一回先说几句，单子上挑枫桥；大按钮领着三处走完，末一处留影，心里甜。 */
  async function trip({ p }) {
    await day(p, 31, { clock: 6.4 });
    await says(p, '阿舟今天歇课 · 去哪儿走走');
    assert.ok(await p.evaluate(() => { const z = G.Tale.zhou && G.Tale.zhou.actor, u = G.player, back = { left: 'right', right: 'left', up: 'down', down: 'up' }; return !!z && G.dist(z.x, z.y, u.x, u.y) < 24 && back[z.dir] === u.dir; }), '清早他出来站到她跟前，脸对脸');
    assert.ok((await kit.chat(p)).includes('头一天开学，就散了？'), '他回来的第二天，头一回约');
    await p.waitForSelector('.tg-sheet');
    assert.equal(await p.locator('.tg-sheet .tr-stop').count(), 5);
    for (const id of ['sand', 'snow', 'capital', 'grove', 'maple']) { await p.tap(`.tg-sheet .tr-stop[data-id=${id}]`); await roomy(p); }
    assert.match(await text(p, '.tg-spots'), /伞铺.*茶馆门口.*桥心/s);
    assert.match(await text(p, '.tg-sheet .dest'), /头一趟.*还没一起去过/s);
    await p.tap('.tg-sheet [data-a=go][data-id=maple]');
    await arrive(p, 'maple');
    for (const name of ['伞铺', '茶馆门口', '桥心']) {
      await kit.tidy(p, `去${name}的路上`);
      await says(p, `和阿舟去${name}`);
      await forward(p, () => G.Talk.on(), 60);
      await p.waitForTimeout(500);
      const now = await stand(p);
      assert.ok(now.free && now.level && now.apart > 11 && now.apart < 24 && now.over > -4, `${name}：${JSON.stringify(now)}`);
      // 说着话：点路、点人，都只是接着往下说
      await p.touchscreen.tap(WIDE * 0.2, TALL * 0.4); await p.waitForTimeout(200);
      await p.touchscreen.tap(WIDE / 2, TALL * 0.45);
      assert.deepEqual(await p.evaluate(() => [!!G.player.intent, !!G.player.queued, G.player.moving, G.Panels.isOpen()]), [false, false, false, false], name);
      await kit.chat(p);
    }
    await p.waitForFunction(() => window.shots.length === 1);
    assert.deepEqual(await p.evaluate(() => window.shots), [['maple_bridge', '']]);
    await told(p, '心里甜');
    await p.waitForFunction(() => /和阿舟回村/.test(document.querySelector('.service').textContent));      // 走完了
    await home(p);
    const { trips, half, days, met } = await us(p);
    assert.deepEqual([trips, half, days, met], [{ maple: 1 }, {}, { maple: 31 }, 31]);
    assert.doesNotMatch(await service(p), /去哪儿走走/, '一天问一回');
  }
  trip.field = true;

  /** 快开门了：单子上劝过了午市去，说好了，下午大按钮领着就走；没挑就关了，今天不再问；上学的日子不来问，写着他在学里。 */
  async function plan({ p }) {
    await day(p, 31, { clock: 10, met: 9 });
    await says(p, '去哪儿走走');
    await p.waitForSelector('.tg-sheet');
    await p.tap('.tg-sheet .tr-stop[data-id=capital]');
    await roomy(p);
    assert.match(await text(p, '.tg-sheet .dest'), /过了午市去正好/);
    await p.tap('.tg-sheet [data-a=later][data-id=capital]');
    await kit.chat(p);
    assert.doesNotMatch(await service(p), /阿舟/);
    await p.evaluate(() => { G.state.clock = 14.1; });
    await says(p, '说好了 · 和阿舟去京城');
    await arrive(p, 'capital');
    assert.deepEqual(await p.evaluate(() => [G.Together.led(), G.state.daily.together.plan, !!G.Town.mate]), [true, '', true]);
    await home(p);
    await day(p, 34, { clock: 8, met: 9 });
    await says(p, '去哪儿走走');
    await p.waitForSelector('.tg-sheet');
    await p.tap('.sheet .x');
    await p.waitForFunction(() => !G.Panels.isOpen() && !/去哪儿走走/.test(document.querySelector('.service').textContent));
    await day(p, 32, { clock: 8, met: 9 });
    await p.waitForTimeout(400);
    assert.doesNotMatch(await service(p), /去哪儿走走/, '上学的日子');
    assert.match(await p.evaluate(() => G.Together.ui.page.html(G.state)), /他在学里，傍晚才回/);
  }
  plan.field = true;

  /** 他还没走到跟前她就走开了：不硬留；说到一半关了、重开：没说完的不算，说完的记着，下回从没说的那处接着走。 */
  async function halfway({ p, touch }) {
    await day(p, 31, { clock: 7, met: 9 });
    const go = async () => { await p.evaluate(() => { G.Together.lead = 'maple'; G.Town.go('maple'); }); await arrive(p, 'maple'); };
    const save = () => p.evaluate(() => JSON.stringify(G.Sim.snapshot()));
    const reopen = async (snap) => {
      await p.evaluate((raw) => { G.Talk.stop(); G.Main.begin(G.deserialize(raw)); if (G.Home.inside) G.Home.leave(); }, snap);
      await p.waitForFunction(() => !G.Talk.on() && !G.Sim.paused && !G.Town.at);
    };
    await go();
    await p.evaluate(() => { const q = G.Together.next(); G.Actor.place(G.player, ...q.at); G.Actor.place(G.Town.mate.actor, q.at[0] - 6, q.at[1] + 1); G.Town.mate.prints.length = 0; });
    await p.waitForFunction(() => G.Together.out.st === 'gather');
    await touch('touchStart', WIDE * 0.2, TALL * 0.6);
    await touch('touchMove', WIDE * 0.2 + 50, TALL * 0.6);
    await p.waitForFunction(() => G.Together.out.st === 'walk' && !G.Town.mate.to);
    await touch('touchEnd');
    assert.equal(await p.evaluate(() => G.Talk.on()), false);
    // 走回来，说着话的时候存一份，重开
    await says(p, '和阿舟去伞铺');
    await forward(p, () => G.Talk.on(), 60);
    await reopen(await save());
    assert.deepEqual([(await us(p)).half, await p.evaluate(() => G.Together.out)], [{}, null]);
    // 再去，说完头一处；重开以后从第二处接着走，心里也是甜的
    await go();
    await says(p, '和阿舟去伞铺');
    await forward(p, () => G.Talk.on(), 60);
    await kit.chat(p);
    await reopen(await save());
    assert.deepEqual([(await us(p)).half, await p.evaluate(() => G.Together.sweet(G.state))], [{ maple: 1 }, true]);
    await go();
    await p.waitForFunction(() => document.querySelector('.service').textContent.includes('和阿舟去茶馆门口'));
  }
  halfway.field = true;

  /** 一幕点到底：手上有事就点那个按钮，按钮够大；返回点了几下手上的事。 */
  async function watch(p) {
    let hands = 0;
    await p.waitForSelector('.scene:not(.out)');
    for (let i = 0; i < 80 && await p.evaluate(() => G.Scenes.on()); i++) {
      const r = await p.evaluate(() => { const b = document.querySelector('.scene.work:not(.out) [data-a=pick]'), q = b && b.getBoundingClientRect(); return q && { x: q.x, y: q.y, w: q.width, h: q.height }; });
      if (r) {
        assert.ok(r.w >= 44 && r.h >= 44 && r.x >= 0 && r.x + r.w <= WIDE && r.y + r.h <= TALL, JSON.stringify(r));
        await p.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); hands++;
        await p.waitForTimeout(460);
      } else { await p.touchscreen.tap(WIDE / 2, TALL * 0.5); await p.waitForTimeout(190); }
    }
    assert.equal(await p.evaluate(() => G.Scenes.on()), false);
    return hands;
  }
  /** 三样摆出来了；手太快的不算，等一等再点。 */
  async function table(p) { await p.waitForSelector('.tg-fest'); await roomy(p); await p.waitForTimeout(400); }

  /** 冬至：大按钮去叫他，换身应景的，三样里挑烤橘子，手上剥一剥，留影；一天做一样。 */
  async function fest({ p }) {
    await day(p, 36, { clock: 9.2, fest: true });
    const was = await p.evaluate(() => { const s = G.state; for (const id of Object.keys(G.CLOTHES)) s.bazaar.clothes[id] = 1; s.bazaar.wear = ''; s.dishes.lamb_soup = 20; return G.Wear.best(s).dress; });      // 羊肉汤先熬好了，大按钮不催着去买羊肉
    await says(p, '冬至，和阿舟过节 · 去叫他');
    const said = await kit.chat(p);
    assert.ok(said.includes('有话快说。') && said.some((t) => /换身应景|换不换/.test(t)), said.join('／'));
    if (await p.evaluate(() => G.Talk.on())) await kit.chat(p);
    await table(p);
    assert.equal(await p.evaluate(() => G.state.bazaar.wear), was, '换上了');
    assert.deepEqual(await p.locator('.tg-fest .pick b').allTextContents(), await p.evaluate(() => Object.values(G.ALBUM.fest_solstice.themes)));
    await p.tap('.tg-fest [data-id=stove]');
    assert.ok(await watch(p) >= 4, '橘子剥了四下');
    await p.waitForFunction(() => window.shots.length === 1);
    assert.deepEqual(await p.evaluate(() => window.shots), [['fest_solstice', 'stove']]);
    await told(p, '心里甜');
    assert.deepEqual((await us(p)).fests, { solstice: { stove: 36 } });
    await p.waitForFunction(() => !/过节/.test(document.querySelector('.service').textContent));
  }
  fest.field = true;

  /** 除夕：白天做不了守岁，说了等会儿就不再催；收了摊大按钮先提过节，再说「夜深了」；贴春联要趁天亮，按不动。 */
  async function night({ p }) {
    await day(p, 38, { clock: 9.2, fest: true });
    await says(p, '除夕，和阿舟过节');
    await kit.chat(p, 1);
    await table(p);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.tg-fest .pick')].map((b) => [b.dataset.id, b.disabled])), [['couplet', false], ['feast', true], ['vigil', true]]);
    await p.tap('.tg-fest [data-a=later]');
    await p.waitForFunction(() => !G.Panels.isOpen() && !/过节/.test(document.querySelector('.service').textContent));
    await p.evaluate(() => { G.state.clock = 22.05; });
    await says(p, '除夕，和阿舟过节');
    await kit.chat(p, 1);
    await table(p);
    assert.match(await text(p, '.tg-fest [data-id=couplet]'), /要趁天亮/);
    await p.tap('.tg-fest [data-id=vigil]');
    await watch(p);
    await p.waitForFunction(() => window.shots.length === 1);
    assert.deepEqual(await p.evaluate(() => window.shots), [['fest_eve', 'vigil']]);
    await p.waitForFunction(() => /夜深了/.test(document.querySelector('.service').textContent));
  }
  night.field = true;

  /** 心里甜的那天：晚市上头有个小记号，点得着，不压着别的；街坊走近了打趣一句。 */
  async function sweet({ p }) {
    await day(p, 31, { clock: 17.2, met: 31, daily: { asked: 1, sweet: 1, spots: ['maple:umbs'] } });
    await p.waitForSelector('#hud .ev.sweet');
    await kit.tidy(p, '晚市');
    await p.waitForFunction(() => !document.querySelector('#hud .ev.sweet').getAnimations().length);      // 正往屏幕里滑
    const over = await p.evaluate(() => {
      const me = document.querySelector('#hud .ev.sweet'), a = me.getBoundingClientRect(), out = a.left < 0 || a.right > innerWidth + 1 ? ['出了屏幕'] : [];
      for (const e of document.querySelectorAll('#hud .ev, #hud .quest, #hud .service, #hud .stars, #hud .time')) { const b = e.getBoundingClientRect(); if (e !== me && b.width > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(e.className); }
      return out;
    });
    assert.deepEqual(over, []);
    assert.match(await text(p, '#hud .ev.sweet'), /心里甜.*小费多半成/s);
    await p.tap('#hud .ev.sweet');
    await told(p, '今天一起出了门，晚市的小费多半成');
    await p.evaluate(() => { window.teased = []; G.bus.on('together:tease', (e) => window.teased.push(e.text)); const n = G.npcs.find((q) => !q.inside && !q.customer); G.Actor.place(n.actor, 27, 27); });
    await p.waitForFunction(() => window.teased.length > 0);
    assert.ok(await p.evaluate(() => G.Together.words.tease.includes(window.teased[0])));
  }
  sweet.field = true;

  return { '一起出门：约他、三处走完、留影': trip, '一起出门：过了午市去，上学的日子约不到': plan, '一起出门：走开、重开，接着走': halfway, '一起过节：换衣裳、挑一样、剥橘子、留影': fest, '一起过节：除夕收了摊守岁': night, '一起出门：晚市心里甜': sweet };
};
