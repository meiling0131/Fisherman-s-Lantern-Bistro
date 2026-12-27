'use strict';
// 阿舟的衣裳、学里的东西：给他买、换、穿成一对，没回来时寄去，学里一样样添，食盒，歇课那天来的小客人。由 tests/touch.cjs 带着跑：node tests/touch.cjs 阿舟
module.exports = ({ assert, skip, forward, settle, onScreen, says }) => {
  /** 他回来以后的第 n 天（1 是歇课，2 是上学；n 是 0 就还没回来）。o：clock 几点，coins，zhou 他那份存档里先写好的，dishes 出餐台上的（不写就备得足足的，大按钮不催备料），at 她站哪儿。没有客人、没有别的急事。 */
  async function days(p, n, o = {}) {
    await p.evaluate(([n, o]) => {
      const s = G.state, day = n ? 30 + n : 12;
      Object.assign(s, { coins: o.coins == null ? 60000 : o.coins, wood: 4000, stone: 4000, day, clock: o.clock || 8.05, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = s.flags.boat = true; s.flags.hopes = 9; s.tale.from = n ? 7 : 1; s.tale.home = n ? 30 : 0; s.tale.read = n ? 24 : 12;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 5, pier: 3, dock: 5, house1: 3, house2: 3, bazaar: 3 });
      s.gate.free = s.side.free = s.wear.seen = 1;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) s.side.seen[id] = 24;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      s.daily = G.newDaily(day); Object.assign(s.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 }); s.daily.fest.id = ''; s.daily.event.st = 'done'; s.daily.weather = '晴天'; G.Year.clear(s); s.daily.weather = '晴天';
      Object.assign(s.zhou, o.zhou); s.dishes = Object.assign({}, o.dishes || { big_soup: 60 });
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Fest.today = () => ''; G.Bazaar.market = () => false; G.Boat.ready = () => false; G.Tale.visitor = G.Side.visitor = () => null; G.Days.today = () => null; G.Days.guide = () => null; G.Farm.level = () => 0;
      G.Tale.zhou = null; G.customers.length = 0;
      G.Map.refresh(G.map, s); G.Residents.sync(s); G.Zhou.init();
      if (!G.Home.inside) G.Actor.place(G.player, ...(o.at || [26, 27]));
      window.said = []; const say = G.Render.say; if (!window.hears) { window.hears = 1; G.Render.say = (x, y, t, q) => { window.said.push(t); say(x, y, t, q); }; }
      G.UI.refresh();
    }, [n, o]);
    if (!await p.evaluate(() => G.Home.inside)) await settle(p);
  }
  const zhou = (p) => p.evaluate(() => G.state.zhou), purse = (p) => p.evaluate(() => G.state.coins);
  const text = (p, sel) => p.textContent(sel);
  const open = (p) => p.evaluate(() => G.Panels.current());
  async function poke(p, touch, x, y) { const q = await onScreen(p, x, y); await touch('touchStart', q.x, q.y); await touch('touchEnd'); }
  /** 面板里的按钮都够手指按，不出格；放不下的可以往下滑，左右不许出去。 */
  async function roomy(p) {
    await p.waitForTimeout(260);
    const bad = await p.evaluate(() => {
      const box = document.querySelector('.sheet .body'), sheet = document.querySelector('.sheet').getBoundingClientRect(), bad = [];
      if (box.scrollWidth > box.clientWidth + 1) bad.push(`左右撑出去了 ${box.scrollWidth}/${box.clientWidth}`);
      for (const b of box.querySelectorAll('button')) {
        const r = b.getBoundingClientRect(), t = b.textContent.trim().slice(0, 8), row = b.closest('.strip');
        if (r.width < 44 || r.height < 43.5) bad.push(`${t} 太小 ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (!row && (r.left < sheet.left || r.right > sheet.right)) bad.push(`${t} 出了面板`);
        if (b.scrollWidth > b.clientWidth + 1) bad.push(`${t} 字出格`);
      }
      return bad;
    });
    assert.deepEqual(bad, []);
  }
  /** 左边那块画布上有没有这个颜色：衣裳真的穿在他身上。 */
  const painted = (p, hex) => p.waitForFunction((hex) => {
    const c = document.querySelector('.wr-me canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, [r, g, b] = G.Color.hex2rgb(hex);
    let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === r && d[i + 1] === g && d[i + 2] === b) n++;
    return n > 6;
  }, hex, { timeout: 4000 });

  /** 头一个早上大按钮提一回；裁一身当场换上，他说一句；她也换上，就是一对；帽子、手里拿的戴上又摘下；换到她那只衣橱又换回来；别人添的一页也在。 */
  async function dress({ p }) {
    await p.evaluate(() => { G.state.bazaar.clothes.bamboo = 1; });
    // 大按钮只在头一回出现的那天提：当天一直在，第二天、重新开了页面都不再说
    const asks = () => p.evaluate(() => (G.UI.asks.soon.concat(G.UI.asks.later).map((fn) => fn(G.state)).find((q) => q && q.act === 'zhou') || {}).label || '');
    await days(p, 2); assert.equal(await asks(), '给阿舟添身衣裳'); assert.equal(await asks(), '给阿舟添身衣裳');
    await days(p, 3); assert.equal(await asks(), '');
    assert.equal(await p.evaluate(() => G.state.zhou.hint), 32, '哪天提的记在存档里');
    await p.evaluate(() => { G.state.zhou.hint = 0; });
    await days(p, 1);
    await says(p, '给阿舟添身衣裳');
    assert.equal(await open(p), 'zhou');
    await roomy(p);
    await p.tap('.wr-card[data-id=zhu]');
    assert.equal((await zhou(p)).wear, '', '先试穿，还没买');
    await painted(p, '#8fbf6a');
    assert.match(await text(p, '.wr-what'), /裁一身 · 1500 金币/);
    const had = await purse(p);
    await p.tap('.wr-what [data-a=buy]');
    assert.equal((await zhou(p)).wear, 'zhu');
    assert.equal(await purse(p), had - 1500);
    assert.ok((await text(p, '.zh-lines')).includes(await p.evaluate(() => G.ZhouLore.WEAR.zhu)), '他说一句');
    await p.tap('.wr-what [data-a=both]');
    assert.equal(await p.evaluate(() => G.state.bazaar.wear), 'bamboo');
    assert.ok((await text(p, '.zh-lines')).includes(await p.evaluate(() => G.ZhouLore.PAIR.zhu)), '她也说一句');
    assert.match(await text(p, '.wr-now'), /一对/);
    await p.tap('.filters [data-id=hat]');
    await roomy(p);
    await p.tap('.wr-card[data-id=caomao]'); await p.tap('.wr-what [data-a=buy]');
    assert.equal((await zhou(p)).hat, 'caomao');
    await p.tap('.wr-what [data-a=off]');
    assert.equal((await zhou(p)).hat, '', '摘下来了');
    await p.tap('.filters [data-id=hold]');
    await roomy(p);
    await p.tap('.wr-card[data-id=zheshan]'); await p.tap('.wr-what [data-a=buy]');
    assert.equal((await zhou(p)).hold, 'zheshan');
    await p.tap('.wr-card[data-id=kite]');
    assert.match(await text(p, '.wr-what'), /彩头/, '彩头铺的在这儿买不着，写明白上哪儿换');
    assert.equal((await zhou(p)).hold, 'zheshan');
    // 别的模块添的一页
    await p.evaluate(() => { G.UI.zhouTabs.push({ id: 'try', name: '试试', when: (s) => G.Zhou.home(s), html: () => `<button class="act wide" data-a="wave">招手 ${window.waved || 0}</button>`, on: (a) => { window.waved = (window.waved || 0) + (a === 'wave'); } }); G.Panels.redraw(); });
    await p.tap('.zh-nav [data-id=try]'); await p.tap('[data-a=wave]');
    assert.match(await text(p, '.sheet .body'), /招手 1/, '点了就交给它，回头重画');
    await p.evaluate(() => G.UI.zhouTabs.pop());
    // 旁边那只是她的
    await p.tap('.zh-nav [data-v=wear]');
    assert.equal(await open(p), 'wear');
    await p.tap('.zh-nav [data-v=zhou]');
    assert.equal(await open(p), 'zhou');
    await p.tap('.sheet .x');
    assert.equal(await p.evaluate(() => G.Sprites.him(G.state, G.Zhou.carry(G.state)).shirtColor), '#8fbf6a', '外头走着的他，穿的就是这身');
    assert.equal(await asks(), '', '看过了，不再提');
    // 大集的布庄：他那身买了就穿上；没去过的地方，那一对先灰着；最底下通到衣橱
    await p.evaluate(() => { G.state.towns.sand.been = 1; G.Bazaar.use({ id: 'cloth' }); });
    await roomy(p);
    await p.tap('.cl-card[data-id=desert]');
    await p.tap('[data-a=his][data-id=hufu]');
    assert.equal((await zhou(p)).wear, 'hufu');
    await p.tap('.cl-card[data-id=fur]');
    assert.equal(await p.locator('[data-a=his][data-id=dachang]').count(), 0, '还没去过云顶镇');
    await p.tap('.sheet .body [data-a=closet]');
    await p.tap('.zh-nav [data-v=zhou]');
    assert.equal(await open(p), 'zhou');
    assert.match(await text(p, '.wr-what'), /大漠胡服/);
  }
  dress.field = true;

  /** 歇课那天他在村里：手指点他，先说句话，再点一下就是给他换衣裳；上学那天早上往村口走，也点得着；傍晚在门口照旧。 */
  async function chat({ p, touch }) {
    await days(p, 1, { clock: 8.2 });
    await forward(p, () => !!G.Tale.zhou && G.Tale.zhou.where !== 'off' && !G.Tale.zhou.actor.path, 90);
    const at = () => p.evaluate(() => { const a = G.Tale.zhou.actor; return { x: a.x, y: a.y - 10 }; });
    const beside = async () => { await p.evaluate(() => { const t = G.Actor.tileOf(G.Tale.zhou.actor); G.Actor.place(G.player, t.x + 2, t.y + 1); G.Tale.zhou.stay = 60; }); await settle(p); };
    await beside();
    let q = await at(); await poke(p, touch, q.x, q.y);
    await p.waitForFunction(() => window.said.length === 1);
    assert.equal(await open(p), null);
    q = await at(); await poke(p, touch, q.x, q.y);
    await p.waitForFunction(() => G.Panels.current() === 'zhou');
    await p.tap('.sheet .x');
    // 动作键：走近了写着「跟阿舟说句话」，说完换成「给他换身衣裳」
    await p.evaluate(() => { const t = G.Actor.tileOf(G.Tale.zhou.actor); G.Actor.place(G.player, t.x + 1, t.y); });
    await p.waitForFunction(() => /跟阿舟说句话/.test(document.querySelector('.act-key').textContent));
    await p.tap('.act-key');
    await p.waitForFunction(() => /给他换身衣裳/.test(document.querySelector('.act-key').textContent));
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Panels.current() === 'zhou');
    await p.tap('.sheet .x');
    // 上学的日子
    await days(p, 2, { clock: 9.05 });
    await forward(p, () => !!G.Tale.zhou && G.Tale.zhou.way === 'go', 10);
    await beside();
    q = await at(); await poke(p, touch, q.x, q.y);
    await p.waitForFunction(() => G.ZhouLore.GO.includes(window.said[window.said.length - 1]));
    await forward(p, () => !G.Tale.zhou, 90);
    await p.evaluate(() => { G.state.clock = 18.1; G.state.daily.fired.zhou = 0; G.Actor.place(G.player, 22, 25); });
    await forward(p, () => !!G.Tale.zhou && !G.Tale.zhou.actor.path, 60);
    await settle(p);
    const n = await p.evaluate(() => window.said.length);
    q = await at(); await poke(p, touch, q.x, q.y);
    await p.waitForFunction((n) => window.said.length > n, n);
  }
  chat.field = true;

  /** 学里：买一样画里多一样；食盒装一样，天天照着多的装；点点画，孩子们都扭过头来；关了面板，名声带来的那件事就来。 */
  async function school({ p }) {
    await days(p, 2, { clock: 8.1, coins: 90000, dishes: { big_soup: 9, salt_shrimp: 4 } });
    await p.evaluate(() => G.Panels.open('zhou', { tab: 'school' }));
    await roomy(p);
    const had = await purse(p), shot = () => p.evaluate(() => { const t = G.Px.make(G.SchoolArt.W, G.SchoolArt.H); G.SchoolArt.draw(t.getContext('2d'), G.state, 3); return t.toDataURL(); });
    const kids = () => p.evaluate(() => G.SchoolArt.kids(G.state)), seen = new Set([await shot()]), before = await kids();
    for (const id of ['bi', 'mo', 'zhi', 'yan', 'shuxiang', 'shihe']) {
      await p.tap(`.zh-kit [data-a=kit][data-id=${id}]`);
      seen.add(await shot());
    }
    assert.equal(seen.size, 7, '买一样，画里就变一样');
    assert.ok(await kids() > before, '孩子也多了');
    assert.equal(Object.keys((await zhou(p)).kit).length, 6);
    assert.equal(await purse(p), had - 37600);
    await p.waitForFunction(() => document.querySelectorAll('.zh-kit.have').length === 6);
    assert.equal(await p.locator('.zh-kit [data-id=wuding][disabled]').count(), 1, '买不起的按不动');
    await roomy(p);
    await p.tap('.zh-room');
    await p.waitForFunction(() => { const q = document.querySelector('.zh-say'); return !q.hidden && q.textContent.length > 4; });
    await p.tap('.zh-box [data-a=pack][data-id=salt_shrimp]');
    assert.deepEqual(await p.evaluate(() => [G.state.daily.zhou.lunch, G.state.dishes.salt_shrimp]), ['salt_shrimp', 3]);
    assert.match(await text(p, '.zh-box'), /今天带的是/);
    await p.tap('.zh-box [data-a=auto]');
    assert.equal((await zhou(p)).auto, 1);
    await p.tap('.sheet .x');
    await p.waitForFunction(() => G.Talk.on(), null, { timeout: 8000 });
    await p.tap('.talk-skip'); await p.waitForTimeout(260); await p.evaluate(() => G.Talk.skip());
    await p.waitForFunction(() => !G.Talk.on() && G.state.zhou.rank === 1);
    // 第二天忘了装：大按钮提一句，点开看过就不再提
    await days(p, 3, { clock: 9.5, dishes: { big_soup: 9 }, zhou: { auto: 0, rank: 5, seen: 2 } });
    await says(p, '食盒还空着');
    assert.equal(await p.locator('.zh-box [data-a=pack]').count(), 1);
    await p.tap('.sheet .x');
    await p.waitForFunction(() => !/食盒/.test(document.querySelector('.service').textContent));
  }
  school.field = true;

  /** 没回来：做一身，托驿站捎去；第二天早上桌上有他一句回话，念完收好；哪儿都不提学里。 */
  async function mail({ p }) {
    await days(p, 0);
    assert.equal(await p.evaluate(() => (G.UI.asks.later.map((fn) => fn(G.state)).find((q) => q && q.act === 'zhou') || {}).label), '给阿舟也做身衣裳', '没回来的时候也提一回');
    await p.evaluate(() => G.Panels.open('wear'));
    await p.tap('.zh-nav [data-v=zhou]');
    assert.equal(await p.locator('.zh-nav .filters').count(), 0, '还没有「学里」');
    await p.tap('.wr-card[data-id=zang]');
    await roomy(p);
    assert.match(await text(p, '.wr-what'), /先做好 · 2000 金币/);
    await p.tap('.wr-what [data-a=buy]');
    assert.equal((await zhou(p)).wear, '', '做好了叠着，不在谁身上');
    await p.tap('.wr-what [data-a=send]');
    const z = await zhou(p);
    assert.deepEqual([z.wear, z.sent.zang], ['zang', 12]);
    assert.match(await text(p, '.wr-what'), /等他回话/);
    assert.doesNotMatch(await text(p, '.sheet'), /学里|县学|唱名|放榜|中了/);
    await p.tap('.sheet .x');
    await p.evaluate(() => { const s = G.state; s.day = 13; s.daily = G.newDaily(13); s.daily.event.st = 'done'; s.tale.read = 13; G.Tale.mail = () => null; G.Booking.offer = () => []; G.Home.wake(); });
    await p.waitForFunction(() => G.Home.inside && !G.Home.waking);
    await says(p, '看看他的回话');
    await p.waitForFunction(() => G.Panels.current() === 'zhoumail', null, { timeout: 8000 });
    assert.match(await text(p, '.letter'), /棉袍收到了/);
    await p.waitForTimeout(560);
    await p.tap('.sheet [data-a=ok]');
    assert.equal((await zhou(p)).read.zang, 1);
    assert.equal(await p.evaluate(() => G.Zhou.mail(G.state)), null);
    assert.equal(await p.evaluate(() => G.Sprites.him(G.state).shirtColor), '#34457a', '他回来那晚，穿的就是这身');
  }
  mail.indoors = true; mail.field = true;

  /** 歇课那天中午：几个孩子自己来吃饭，进门一句，吃好一句；早上门口有一篮子谢礼，说清是谁送的；晚市两人穿成一对，客人夸一句。 */
  async function noon({ p }) {
    await days(p, 4, { clock: 7, at: await p.evaluate(() => { const r = G.map.restaurant; return [r.ox + (r.w >> 1), r.oy + r.h - 3]; }), zhou: { rank: 2, fame: 40, wear: 'zhu', own: { zhu: 1 }, seen: 2 }, dishes: { big_soup: 30 } });
    const word = await p.evaluate(() => { const s = G.state; G.Zhou.morning(s); return [G.SideUI.morning(s), s.daily.zhou.gift]; });
    assert.ok(word[1], '第四天早上有一篮子');
    assert.match(word[0], /门口有个篮子/); assert.doesNotMatch(word[0], /北叔/);
    await p.evaluate(() => { const s = G.state; s.clock = 11.45; s.open = true; s.residents[0].job = 'chef'; s.residents[1].job = 'waiter'; });
    await forward(p, () => G.customers.filter((c) => c.pupil).length >= 2, 60);
    await forward(p, () => G.ZhouLore.KID.flat().some((t) => window.said.includes(t)), 60);
    await forward(p, () => G.customers.some((c) => c.pupil && c.state === 'leave'), 90);
    await p.waitForFunction(() => G.ZhouLore.FULL.flat().some((t) => window.said.includes(t)));
    await forward(p, () => !G.customers.some((c) => c.pupil), 120);
    const both = await p.evaluate(() => {
      const s = G.state; Object.assign(s, { clock: 18.2, open: true }); s.bazaar.clothes.bamboo = 1; s.bazaar.wear = 'bamboo'; s.daily.fired.zhou = 0; G.Actor.place(G.player, 22, 24);
      return G.Zhou.pair(s);
    });
    assert.equal(both, 'zhu');
    await forward(p, () => !!G.Tale.zhou && !G.Tale.zhou.actor.path, 60);
    assert.equal(await p.evaluate(() => G.Zhou.tip(G.state)), 1.05);
    await p.evaluate(() => { const c = G.Restaurant.spawn('traveler', { easy: true, ask: 'big_soup' }); window.guest = c; G.Actor.place(G.player, 20, 20); });
    await forward(p, () => G.ZhouLore.BOTH.some((t) => window.said.includes(t)), 90);
  }
  noon.field = true;

  return { '阿舟：添衣裳、穿成一对': dress, '阿舟：在村里点他': chat, '阿舟：学里和食盒': school, '阿舟：寄衣裳去、有回话': mail, '阿舟：歇课中午、晚市成对': noon };
};
