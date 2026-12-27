'use strict';
// 稀罕的鱼汛：头天报信、去岸边等、一条一条叉、没赶上怎么办、头一回抓到的那张卡片。由 tests/touch.cjs 带着跑：node tests/touch.cjs 稀客
module.exports = ({ assert, forward, settle, onScreen, says, layout }) => {
  /**
   * 早上八点，水车转着，手上是三齿钢叉，没有客人，别的事都收着。o：day 哪天（18 夏天、5 冬天），clock 几点，from 从哪天起只来稀罕的，told 老周的话说过了，
   * fisher 几位渔夫，plan 今天这一趟 { at, kind, waves }，不给就是没有。
   */
  async function shore(p, o = {}) {
    await p.evaluate((o) => {
      const s = G.state, day = o.day || 18;
      Object.assign(s, { coins: 3000, day, clock: o.clock || 8, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = true; s.flags.hopes = 9; s.tale.from = 1; s.stats.served = 9999;
      Object.assign(s.buildings, { restaurant: 4, stove: 3, workshop: 3, wheel: 1, net: 1, house1: 2 });
      s.gate.free = s.side.free = s.wear.seen = 1; s.zhou.seen = 2;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) s.side.seen[id] = 24;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      s.daily = G.newDaily(day); Object.assign(s.daily.fired, { cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 }); s.daily.fest.id = ''; s.daily.event.st = 'done';
      s.run = Object.assign(G.Events.blank(), { from: o.from || 1, told: o.told === undefined ? 1 : o.told, last: o.from ? 0 : day, n: o.from ? 0 : 1 });
      G.Fight.reset(); G.Events.run = null; G.fish.length = 0; document.querySelector('.toasts').textContent = ''; Object.assign(s.inv, { veg: 5, spice: 5, shiyu: 0, wuyu: 0 });
      if (o.plan) s.run.plan = Object.assign({ day, key: o.plan.at < 12 ? 'am' : 'pm', cls: 'season', king: 0, out: 0, got: 0, rung: 0 }, o.plan);
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Fest.today = () => ''; G.Bazaar.market = () => false; G.Boat.ready = () => false; s.flags.boat = true;
      G.Tale.visitor = G.Side.visitor = () => null; G.Feast.news = () => false; G.Perks.pending = () => 0;
      G.Map.refresh(G.map, s); G.Residents.sync(s);
      s.residents.forEach((r, i) => { r.job = i < (o.fisher || 0) ? 'fisher' : ''; });
      G.Actor.place(G.player, 24, 22); G.UI.refresh();
      window.tug = () => { const F = G.Fight.cur; if (F) G.Fight.hold = F.phase !== 'surge' && F.tension < 75; return !!F; };      // 冒出大个头就替手指按着：拉锯另有一段测
    }, o);
    await settle(p);
  }
  const text = (p, sel) => p.textContent(sel);
  const told = (p, t) => p.waitForFunction((t) => document.querySelector('.toasts').textContent.includes(t), t);
  const plan = (p) => p.evaluate(() => { const q = G.state.run.plan; return q && { day: q.day, key: q.key, at: q.at, clock: G.fmtTime(q.at), hm: G.Panels.hm(q.at), fish: G.ITEMS[q.waves[0][0]].name, place: q.kind === 'sea' ? '海边' : '河边', kind: q.kind, n: q.waves.length }; });
  /** 手指点世界里的一处。 */
  async function poke(p, touch, x, y) { const q = await onScreen(p, x, y); await touch('touchStart', q.x, q.y); await touch('touchEnd'); }

  /** 头天晚上报信，第二天老周的话、日程、横幅、大按钮、真来的那一趟：几点、在哪儿、是谁，说的都一样。 */
  async function letter({ p }) {
    await shore(p, { day: 17, clock: 23, from: 18, told: 0 });
    await p.evaluate(() => { G.Home.enter(); G.Sim.sleep(); });
    await p.waitForSelector('.sum-sheet .omen');
    const q = await plan(p);
    assert.equal(q.day, 18, '换了规矩，头一天一定来一趟');
    assert.match(await text(p, '.omen'), new RegExp(`明天要来稀客.*${q.key === 'am' ? '一早' : '下午'}`));
    await p.tap('.sum-sheet .act.go');
    await p.waitForFunction(() => !G.Panels.isOpen() && G.state.day === 18);
    assert.deepEqual(await plan(p), q, '过了夜，定好的那一趟没变');
    await p.evaluate(() => { if (G.Home.inside) G.Home.leave(); });

    // 老周的话只说一回，当天有汛就连钟点一起说
    await p.waitForFunction(() => G.Talk.on(), null, { timeout: 8000 });
    let said = '';
    for (let i = 0; i < 12 && (await p.evaluate(() => G.Talk.on())); i++) { said += await p.evaluate(() => { const b = document.querySelector('.talk:not(.out)'); return b ? b.textContent : ''; }); await p.tap('.talk:not(.out) .talk-box').catch(() => {}); await p.waitForTimeout(220); }
    assert.match(said, /渔夫老周/);
    assert.ok(said.includes(`${q.clock}，${q.place}来${q.fish}`), `老周该说「${q.clock}，${q.place}来${q.fish}」，说的是：${said}`);
    assert.equal(await p.evaluate(() => [G.state.run.told, G.RunUI.due(G.state)].join()), '1,false');

    await p.evaluate(() => G.Panels.open('plan'));
    const row = await p.evaluate((hm) => [...document.querySelectorAll('.when')].find((x) => x.textContent.startsWith(hm)).textContent, q.hm);
    assert.ok(row.includes(`${q.place}来${q.fish}`), row);
    await p.tap('.sheet .x');

    // 快到点了：横幅、大按钮、「带我去」
    assert.equal(await p.evaluate(() => { G.state.clock = G.state.run.plan.at - 0.7; G.UI.refresh(); return document.querySelector('.ev.run').hidden; }), true, '还早，不催');
    await p.evaluate(() => { G.state.clock = G.state.run.plan.at - 0.5; G.UI.refresh(); });
    assert.ok((await text(p, '.ev.run')).includes(`${q.clock} ${q.place}来${q.fish}`), await text(p, '.ev.run'));
    assert.equal(await p.evaluate(() => { const t = G.Sim.guide(); return t && t.label; }), q.place, '指路的箭头也往那儿指');
    await says(p, `${q.clock} 来${q.fish} · 去${q.place}`);
    await forward(p, () => { const at = G.Events.STAND[G.state.run.plan.kind]; return G.dist(G.player.x, G.player.y, at.x * 16 + 8, at.y * 16 + 8) < 6; }, 30);
    await says(p, `${q.clock} 来${q.fish} · 在这儿等`);
    await told(p, '游到跟前会慢下来');
    await p.evaluate(() => { G.state.clock = Math.max(G.state.clock, G.state.run.plan.at - 0.05); G.bus.on('run:start', () => { G.UI.refresh(); window.atOnce = document.querySelector('.service').textContent; }); });
    const came = await p.evaluate(() => { for (let t = 0; t < 10 && !G.Events.run; t += 1 / 60) G.Sim.update(1 / 60); const r = G.Events.run; return r && [G.state.clock, r.kind, r.waves[0].sp, r.waves.length]; });
    assert.ok(came && Math.abs(came[0] - q.at) < 0.02, `说好 ${q.at}，来的时候是 ${came && came[0]}`);
    assert.deepEqual([came[1], came[3]], [q.kind, q.n]);
    assert.equal(await p.evaluate(() => window.atOnce), `${q.fish}这就到 · 盯着水面`, '头一波刚来，不说「下一波」');
    assert.equal(await p.evaluate((sp) => G.ITEMS[sp].name, came[2]), q.fish);
    await p.waitForFunction((t) => document.querySelector('.ev.run').textContent.includes(t), `头一波 · ${q.fish}`);
  }

  /** 站在岸边用手指点：来一条点一条，两处岸边都抓得着；第二波来了有动静，一波不漏多送一条。 */
  async function shoot({ p, touch }) {
    await p.evaluate(() => { G.bus.on('run:wave', (e) => window.waves.push(e.i)); G.bus.on('run:bonus', () => window.bonus++); });
    for (const [kind, sp, day] of [['river', 'shiyu', 18], ['sea', 'wuyu', 5]]) {
      await shore(p, { day, clock: 8.95, plan: { at: 9, kind, waves: [[sp, 3], [sp, 3]] } });
      await p.evaluate((kind) => { const t = G.Events.STAND[kind]; G.Actor.place(G.player, t.x, t.y); window.waves = []; window.bonus = 0; }, kind);
      await settle(p);
      await p.waitForFunction(() => G.Events.run, null, { timeout: 8000 });
      const before = await p.evaluate((sp) => G.state.inv[sp] || 0, sp);
      let best = 0, total = 0;
      for (let i = 0; i < 400; i++) {      // 过完了自己会停；圈数给足，碰巧来几条大个头要拉锯，也等得完
        const at = await p.evaluate(() => {
          const run = G.Events.run, busy = tug(), n = run && !G.spears.length && !busy && G.Events.shore.near(G.player);
          return { over: !run && !busy, caught: run && run.caught, total: run && run.total, x: n && n.kind === 'fish' && n.target.x, y: n && n.target.y };
        });
        if (at.over) break;
        if (at.total) { best = at.caught; total = at.total; }
        if (at.x) await poke(p, touch, at.x, at.y);
        await p.waitForTimeout(160);
      }
      const end = await p.evaluate((sp) => ({ got: G.state.run.plan.got, inv: G.state.inv[sp] || 0, waves: window.waves, bonus: window.bonus, fired: G.state.daily.fired.am }), sp);
      assert.equal(total, 6);
      assert.ok(end.got >= 5, `${kind}：六条只抓到 ${end.got} 条（横幅上写着 ${best}）`);
      assert.deepEqual(end.waves, [1], '第二波来的时候喊了一声');
      assert.ok(end.bonus >= 1 && end.inv - before >= end.got, `一波不漏多送一条：送了 ${end.bonus} 回，鱼篓多了 ${end.inv - before}`);
      assert.equal(end.fired, 1);
      await told(p, end.got === total ? '一条没漏' : `抓到 ${end.got} 条`);
      // 头一回抓到：卡片自己弹出来，写着来历和学会的菜
      await p.waitForFunction(() => G.Panels.current() === 'runfish', null, { timeout: 8000 });
      const card = await text(p, '.sheet');
      assert.match(card, kind === 'river' ? /头一回抓到鲥鱼.*时鱼.*清蒸鲥鱼/s : /头一回抓到乌鱼.*信鱼.*炭烤乌鱼子/s);
      await p.tap('.sheet [data-a=ok]');
      assert.equal(await p.evaluate(() => G.RunUI.due(G.state)), false, '看过了就不再弹');
    }
  }

  /** 只会点大按钮也抓得着；站得远的，点一下水里的鱼，自己走过去出手。 */
  async function button({ p, touch }) {
    await shore(p, { clock: 8.9, plan: { at: 9, kind: 'river', waves: [['shiyu', 3], ['shiyu', 3]] } });
    await says(p, '去河边');
    await forward(p, () => !!G.Events.run, 20);
    for (let i = 0; i < 400; i++) {
      const t0 = Date.now(), at = await p.evaluate(() => { const b = document.querySelector('.service'), r = b.getBoundingClientRect(), busy = tug(); return { on: !!G.Events.run || busy, spear: !busy && !b.hidden && b.textContent.startsWith('叉'), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      if (!at.on) break;
      if (at.spear) { await touch('touchStart', at.x, at.y); await touch('touchEnd'); }
      await p.waitForTimeout(Math.max(0, 220 - Date.now() + t0));      // 机器忙的时候一来一回就慢，别让她点得更慢
    }
    const got = await p.evaluate(() => G.state.run.plan.got);
    assert.ok(got >= 4, `只点大按钮，六条抓到 ${got} 条`);

    // 最后一条刚到手、按钮上的字还没换过来，又落下一指：人留在岸边等下一波，平常的鱼远近都不去管
    await shore(p, { clock: 8.98, plan: { at: 9, kind: 'river', waves: [['shiyu', 3], ['shiyu', 3]] } });
    await p.evaluate(() => { G.Actor.place(G.player, 13, 21); });
    await p.waitForFunction(() => { G.UI.refresh(); return document.querySelector('.service').dataset.action === 'spear'; }, null, { timeout: 15000 });
    assert.equal(await p.evaluate(() => {
      const me = G.player;
      G.fish.length = G.spears.length = me.cooldown = 0;
      for (const d of [24, G.tool(G.state).range * 16 + 30]) Object.assign(G.Fishing.add('trout', me.x - 8, me.y - d), { x: me.x - 8, y: me.y - d });
      document.querySelector('.service').click();
      return `${me.intent ? '走开了' : '留在岸边'}，叉出去 ${G.spears.length} 下`;
    }), '留在岸边，叉出去 0 下');

    await shore(p, { clock: 8.98, plan: { at: 9, kind: 'river', waves: [['shiyu', 3], ['shiyu', 3]] } });
    await p.evaluate(() => G.Actor.place(G.player, 16, 19));
    await settle(p);
    await p.waitForFunction(() => G.fish.some((f) => f.run && !G.Fishing.hidden(f) && f.y > 19.5 * 16), null, { timeout: 15000 });
    const f = await p.evaluate(() => { const f = G.fish.find((q) => q.run && !G.Fishing.hidden(q) && q.y > 19.5 * 16); return { x: f.x, y: f.y }; });
    await poke(p, touch, f.x, f.y);
    await p.waitForFunction(() => { tug(); return G.state.run.plan.got > 0; }, null, { timeout: 15000 });
  }

  /** 没赶上：人在外镇，回来有人说一声；有渔夫就替她拦下几条，没有就只说错过了。 */
  async function late({ p }) {
    for (const fisher of [1, 0]) {
      await shore(p, { clock: 9, fisher, plan: { at: 9.5, kind: 'river', waves: [['shiyu', 3], ['shiyu', 3]] } });
      await p.evaluate(() => { Object.assign(G.state.buildings, { road: 2 }); G.Town.go('sand'); });
      const through = async () => { for (let i = 0; i < 40 && (await p.evaluate(() => { if (G.Talk.on()) G.Talk.skip(); if (G.Scenes.on()) G.Scenes.skip(); if (G.Panels.isOpen()) G.Panels.close(); return G.Scenes.on() || G.Talk.on(); })); i++) await p.waitForTimeout(80); };
      await through();      // 路上那一段
      await p.evaluate(() => { G.state.clock = 10.3; for (let i = 0; i < 30; i++) G.Sim.update(1 / 60); });
      assert.equal(await p.evaluate(() => document.querySelector('.toasts').textContent.includes('鲥鱼')), false, '人还在外头，先不说');
      await p.evaluate(() => { G.Town.back(); });
      await through();
      await told(p, fisher ? '替你拦下' : '这回错过了');
      assert.equal(await p.evaluate(() => (G.state.inv.shiyu || 0) >= 2), !!fisher);
    }
  }

  /** 横幅再长也放得下，九种屏幕都不压别的；鱼册、菜谱、日程翻到这几样不出错。 */
  async function pages({ p }) {
    await shore(p, { clock: 15, day: 22, plan: { at: 15.5, kind: 'river', waves: [['sisai', 3], ['sisai', 3]] } });
    await p.evaluate(() => { const s = G.state; s.known.sisai_soup = 1; s.inv.sisai = 3; s.run.seen = { sisai: 20, wuyu: 5 }; s.stats.caught.sisai = 3; G.Sim.paused = true; G.UI.refresh(); });
    for (const [width, height] of [[390, 844], [375, 667], [844, 390], [640, 360], [320, 640], [1024, 768], [1180, 710]]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(260);
      await p.waitForFunction(() => !document.getAnimations().some((x) => ['slide-in', 'bump'].includes(x.animationName) && x.playState === 'running'));
      assert.deepEqual((await p.evaluate(layout)).bad, [], `${width}×${height}`);
      assert.equal(await p.evaluate(() => { const b = document.querySelector('.service'); return b.hidden || b.scrollWidth <= b.clientWidth + 1; }), true, `${width}×${height}，大按钮上的字放得下`);
    }
    const open = (name, tab) => p.evaluate(([name, tab]) => { G.Panels.close(); G.Panels.open(name); const b = tab && [...document.querySelectorAll('.sheet button')].find((x) => x.textContent.startsWith(tab)); if (b) b.click(); return document.querySelector('.sheet').textContent; }, [name, tab]);
    assert.match(await open('bag', '鱼册'), /四鳃鲈秋天，跟着鱼汛来.*稀客的来历.*官也不做/s);
    for (const tab of ['菜谱', '菜单', '图鉴']) assert.match(await open('cook', tab), /秋风鲈鱼羹/);
    assert.match(await open('cook', '图鉴'), /稀罕的鱼汛来了，抓到那条鱼就会/);
    assert.match(await open('plan'), /15:30.*河边来四鳃鲈，两波/s);
    await p.evaluate(() => { G.Panels.close(); G.Panels.open('runfish', 'sisai'); });
    await p.waitForTimeout(300);
    for (const b of await p.$$('.sheet .btns button')) { const r = await b.boundingBox(); assert.ok(r.height >= 44 && r.width >= 44); }
    await p.tap('.sheet [data-a=cook]');
    assert.equal(await p.evaluate(() => { G.Sim.paused = false; return G.player.intent && G.player.intent.type; }) !== null, true, '「去做这道菜」走到灶台去');
    await forward(p, () => G.Panels.isOpen() || G.Arcade.current(), 30);
  }
  return { 稀客报信: letter, 稀客上岸: shoot, 稀客大按钮: button, 稀客没赶上: late, 稀客翻得到: pages };
};
