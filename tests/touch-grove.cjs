'use strict';
// 触屏：竹溪——挖笋、跟熊猫拔河、送熟了给它起名；山上摘鲜叶，一口锅自己炒；撑竹筏；开箱割蜜；挑一样还礼。
module.exports = (kit) => {
  const { assert, WIDE, TALL, forward, says } = kit;
  const me = (p) => p.evaluate(() => JSON.parse(JSON.stringify(G.state.towns.grove)));
  const pack = (p, it) => p.evaluate((q) => G.Town.pack[q] || 0, it);
  const reads = (p, text) => p.waitForFunction((t) => document.querySelector('.service').textContent.includes(t), text, { timeout: 8000 });
  /** 面板没出屏幕，里头的按钮都够大，谁也不压谁。 */
  async function roomy(p, why) {
    await p.waitForTimeout(400);                                     // 等它滑进来停稳
    const bad = await p.evaluate(() => {
      const s = document.querySelector('.sheet').getBoundingClientRect(), out = [], all = [];
      if (s.left < -1 || s.right > innerWidth + 1 || s.top < -1 || s.bottom > innerHeight + 1) out.push('面板出了屏幕');
      for (const b of document.querySelectorAll('.sheet button, .sheet canvas')) {
        const r = b.getBoundingClientRect(), name = b.textContent || b.className, least = b.classList.contains('x') ? 40 : 44;      // 右上角的叉是各处公用的
        if (r.width < 44 || r.height < least) out.push(`${name} 只有 ${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
        if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1) out.push(`${name} 出了屏幕`);
        for (const [n, q] of all) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) out.push(`${name} 压住 ${n}`);
        all.push([name, r]);
      }
      return out;
    });
    assert.deepEqual(bad, [], why);
  }
  /** 画里的一点在屏幕上哪里。 */
  async function mural(p) {
    const box = await p.locator('.sheet .mural').boundingBox(), w = await p.evaluate(() => document.querySelector('.sheet .mural').width);
    return (x, y) => [box.x + x * box.width / w, box.y + y * box.width / w];
  }

  /** 挖出笋来，它坐到对面抓住一头：拽几下就赢；给它一根，第四回起名字；第二天它推一根大的出来。 */
  async function panda({ p }) {
    await kit.visit(p, 'grove', { open: { hill: 3, wood: 4 }, left: ['name'], bag: { fed: 3 } });
    await p.evaluate(() => { G.map.objects = G.map.objects.filter((o) => o.act !== 'wild'); G.Actor.place(G.player, 9, 32); });      // 竹荪都摘完了，大按钮才领去挖笋
    await says(p, '挖笋 0/4');
    await forward(p, () => G.Panda.it.mode === 'come', 30);
    await reads(p, '等它过来抢');
    await forward(p, () => G.Panda.it.mode === 'hold', 30);
    await kit.key(p, '拽！');
    await reads(p, '跟它拔');
    await kit.tidy(p, '拔着的时候');
    const [mine, gap] = await p.evaluate(() => [G.Town.pack.groveshoot || 0, Math.abs(G.player.x - G.Panda.it.a.x)]);
    assert.ok(gap >= 20 && gap <= 40, `它该坐在她对面，隔了 ${gap}`);
    for (let i = 0; i < 9 && (await p.evaluate(() => G.Panda.it.mode)) === 'hold'; i++) { await p.tap('.act-key'); await p.waitForTimeout(120); }
    assert.deepEqual([await p.evaluate(() => G.Panda.it.mode), await pack(p, 'groveshoot') - mine, (await me(p)).bag.tug], ['tumble', 2, 1]);
    // 赢来的给它一根：吃完靠过来，起个名字
    await says(p, '给熊猫一根笋 3/4');
    await forward(p, () => G.Panda.it.mode === 'eat', 30);
    await forward(p, () => G.state.towns.grove.bag.fed === 4, 20);
    await says(p, '看看那只熊猫');
    await forward(p, () => G.Talk.on(), 30);
    const heard = await kit.chat(p, 1);
    assert.ok(heard.some((t) => t.includes('歇歇已经睡着了')) && !heard.some((t) => t.includes('饭团')), heard.join('／'));
    assert.deepEqual(await p.evaluate(() => [G.Panda.tame(G.state), G.Panda.name(G.state)]), [true, '歇歇']);
    // 第二天再进竹林
    await p.waitForFunction(() => !G.Sim.paused);
    await p.evaluate(() => { const s = G.state; s.day++; s.daily.out = {}; G.Actor.place(G.player, 16, 26); });
    await forward(p, () => G.Panda.it.mode === 'offer', 60);
    const had = await pack(p, 'groveshoot');
    await says(p, '抱走那根大的');
    await forward(p, () => !G.Panda.it.big, 30);
    assert.equal(await pack(p, 'groveshoot') - had, 3);
    await kit.tidy(p, '在竹林里');
  }

  /** 真在山上摘一把鲜叶；凑够三把下锅：旺火上手划得快，小火压着慢慢划，装罐；再来一锅点「慢慢炒」，她把着手炒完。 */
  async function tea({ p, touch }) {
    await kit.visit(p, 'grove', { open: { hill: 3 }, bag: { grovebud: 5 } });
    await p.evaluate(() => { window.__pick = []; G.bus.on('out:pick', (e) => window.__pick.push(e.name)); G.Actor.place(G.player, 46, 19); });
    // 点一下茶树就走过去摘
    const bush = await p.evaluate(() => { const o = G.map.objects.filter((q) => q.item === 'grovebud').sort((a, b) => Math.abs(a.x - 46) + Math.abs(a.y - 18) - Math.abs(b.x - 46) - Math.abs(b.y - 18))[0]; G.Actor.place(G.player, o.x, o.y + 1); return [(o.x + 0.5) * 16, (o.y + 0.5) * 16]; });
    await kit.poke(p, ...bush);
    await forward(p, () => G.state.towns.grove.bag.grovebud === 6, 20);
    assert.deepEqual(await p.evaluate(() => window.__pick), ['鲜叶']);
    await p.waitForTimeout(500);                                     // 冒出来的字画过几帧，报错的话这会儿就报了
    await says(p, '炒一锅茶');
    await forward(p, () => G.Panels.isOpen(), 60);
    await roomy(p, '炒茶');
    const at = await mural(p), sub = () => p.textContent('.sheet .sub');
    const rub = async (stop, turns) => {
      const t0 = Date.now(), pt = (t) => at(96 + 50 * Math.sin(t * turns * 6.283), 74 + 14 * Math.sin(t * turns * 2.9));
      await touch('touchStart', ...pt(0));
      while (!stop.test(await sub())) { const t = (Date.now() - t0) / 1000; assert.ok(t < 40, '炒不完：' + (await sub())); await touch('touchMove', ...pt(t)); }
      await touch('touchEnd');
    };
    await rub(/小火/, 1.6);
    assert.match(await p.textContent('.sheet .note'), /撤柴，小火/);
    await rub(/得了/, 0.24);
    const got = await pack(p, 'grovetea');
    assert.ok(got >= 2, `好好炒的，只得了 ${got} 罐`);
    assert.deepEqual([(await me(p)).bag.grovebud, (await me(p)).bag.fry], [3, 1]);
    await p.tap('.sheet [data-a=again]');
    await p.tap('.sheet [data-a=auto]');
    await p.waitForSelector('.sheet [data-a=done]');
    assert.equal(await pack(p, 'grovetea') - got, 2, '她把着手炒的，不好不坏');
    assert.equal(await p.locator('.sheet [data-a=again]').count(), 0, '叶子用完了');
    await p.tap('.sheet [data-a=done]');
    await p.waitForFunction(() => !G.Panels.isOpen() && !G.Sim.paused);
    await kit.tidy(p, '在茶寮边上');
  }

  /** 上筏子一路漂到底：往边上推，它半天才答应，松了手还接着漂；撞着石头报名字，筏不停；竹叶船捡够了，香鱼跳上来。 */
  async function raft({ p, touch }) {
    await kit.visit(p, 'grove', { open: { hill: 3, wood: 4, creek: 5 } });
    await p.evaluate(() => { G.Actor.place(G.player, 21, 21); });
    await says(p, '竹筏 · 撑一趟');
    await forward(p, () => !!G.Outing.run, 10);
    await p.waitForFunction(() => /竹叶船 \d+\/\d+/.test(document.querySelector('.ev.slide').textContent) && !document.querySelector('.ev.slide').hidden);
    await kit.tidy(p, '漂着的时候');
    await p.evaluate(() => { for (const q of G.Outing.run.items) if (q.kind === 'rock') q.off = true; window.__say = []; for (const k of ['shout', 'end']) G.bus.on('out:' + k, (e) => window.__say.push(e.text || e)); });
    const lean = async (k) => {
      const was = await p.evaluate(() => G.Outing.run.u), [x, y] = await p.evaluate((q) => { const r = G.Outing.run, a = r.L.at(r.s); return [a.nx * q, a.ny * q]; }, k);
      await touch('touchStart', WIDE * 0.2, TALL * 0.6);
      await touch('touchMove', WIDE * 0.2 + x * 50, TALL * 0.6 + y * 50);
      await p.waitForFunction(([u, q]) => G.Outing.run && (G.Outing.run.u - u) * q > 5, [was, k]);
      const [u, du] = await p.evaluate(() => [G.Outing.run.u, G.Outing.run.du]);
      await touch('touchEnd');
      assert.ok(du * k > 0);
      await p.waitForFunction(([v, q]) => G.Outing.run && (G.Outing.run.u - v) * q > 3, [u, k]);      // 手松了，筏还往那边漂
    };
    await lean(1);
    await lean(-1);
    // 前头一块石头，正对着撞上去
    await p.evaluate(() => { const r = G.Outing.run, q = r.items.find((i) => i.kind === 'rock' && i.s > r.s + 60); q.off = false; r.air = null; r.z = 0; Object.assign(r, { s: q.s - 14, u: q.u, du: 0 }); });
    await p.waitForFunction(() => window.__say.some((t) => /^撞着.+了！$/.test(t)));
    assert.ok(await p.evaluate(() => G.Outing.run && G.Outing.run.v > 20), '撞一下就停了');
    await p.evaluate(() => { const r = G.Outing.run; for (const q of r.items) if (q.kind === 'gem' && r.n < 30) { q.off = true; r.n++; } });
    await forward(p, () => !G.Outing.run, 40);
    const end = await p.evaluate(() => window.__say.pop());
    assert.ok(end.n >= 30 && /撞着 \d 家/.test(end.say), JSON.stringify(end));
    assert.ok(await pack(p, 'groveayu') >= 1);
    assert.equal(await p.evaluate(() => G.Map.walkable(G.map, Math.floor(G.player.x / 16), Math.floor(G.player.y / 16))), true, '到底了，站在岸上');
    await p.waitForFunction(() => document.querySelector('.ev.slide').hidden);
    await kit.tidy(p, '到了下头');
  }

  /** 走急了蜂惊起来，站着等它们散开，箱子自己开；没封盖的、他摆手的割不得，封了盖的割下来流蜜；割够三格盖好走人。 */
  async function bees({ p }) {
    await kit.visit(p, 'grove', { open: { hill: 3, wood: 4, creek: 5, bees: 6 } });
    await p.evaluate(() => { G.state.tale.from = 1; G.Actor.place(G.player, 38, 43); });      // 换成春天：冬天蜂不出来，一天也只割得一格
    await says(p, '割蜜');
    await forward(p, () => G.Bees.want, 30);
    await reads(p, '别动，等蜂散开');
    await forward(p, () => G.Panels.isOpen(), 20);
    await roomy(p, '巢脾');
    const at = await mural(p), cells = await p.evaluate(() => G.Bees.frame(G.state)), note = () => p.textContent('.sheet .note');
    const cut = async (i) => { const [x, y] = at(25 + (i % 4) * 37 + (i > 3 ? 18 : 0), 40 + (i > 3 ? 34 : 0)); await p.touchscreen.tap(x, y); await p.waitForTimeout(120); };
    await cut(cells.findIndex((c) => !c.cap));
    assert.match(await note(), /还稀着/);
    await cut(cells.findIndex((c) => c.keep));
    assert.match(await note(), /它们自己的/);
    assert.equal(await pack(p, 'grovehoney'), 0);
    await cut(cells.findIndex((c) => c.cap && !c.keep));
    assert.match(await note(), /蜜自己流出来/);
    assert.equal(await pack(p, 'grovehoney'), 1);
    for (const n of [2, 3]) { await p.waitForTimeout(450); await p.tap('.sheet [data-a=auto]'); assert.equal(await pack(p, 'grovehoney'), n); }
    await p.tap('.sheet [data-a=done]');
    await p.waitForFunction(() => !G.Panels.isOpen() && !G.Sim.paused);
    assert.ok(!/割蜜/.test(await p.textContent('.service')));
    await kit.tidy(p, '在蜂场');
  }

  /** 还什么礼：三样各有各的话、要备什么都写着；挑了还能改；备齐了隔一天交给青姑，灯点上，茶籽种得进自家的地。 */
  async function gift({ p }) {
    await kit.visit(p, 'grove', { open: { hill: 3 }, left: ['lamp', 'paste', 'seeds'], bag: { fry: 1 } });
    await p.evaluate(() => { const s = G.state; for (const k of ['grove1', 'grove2', 'grove3']) s.side.seen[k] = 24 * 11; s.wood = 3; G.map.objects.push(...G.TOWNS.grove.map.things.filter((o) => o.act === 'jars' && !G.map.objects.some((q) => q.act === 'jars'))); G.Actor.place(G.player, 28, 10); });
    await says(p, '想想还什么礼');
    await forward(p, () => G.Panels.isOpen(), 30);
    await roomy(p, '还什么礼');
    const rows = () => p.$$eval('.sheet .grove-gift', (l) => l.map((e) => ({ name: e.querySelector('.name').textContent, why: e.querySelector('.desc').textContent.length, needs: e.querySelector('.needs').textContent, b: (e.querySelector('button') || {}).textContent || '' })));
    const list = await rows();
    assert.deepEqual(list.map((q) => q.name), ['一盏灯', '一坛豆子酱', '一包种子']);
    for (const q of list) assert.ok(q.why > 12 && /\d+\/\d+/.test(q.needs) && !/undefined|NaN/.test(q.needs) && q.b === '就这样', JSON.stringify(q));
    assert.match(list[0].needs, /木材 3\/12/);
    await p.tap('.sheet [data-a=ok][data-i="2"]');
    await p.waitForFunction(() => /还礼：一包种子/.test(document.querySelector('.toasts').textContent));
    // 想了想，还是送灯
    await p.evaluate(() => { G.Outing.use(G.map.objects.find((q) => q.act === 'jars')); });
    await p.waitForSelector('.sheet .grove-gift.focus');
    assert.deepEqual((await rows()).map((q) => q.b), ['换这样', '换这样', '']);
    await p.tap('.sheet [data-a=ok][data-i="0"]');
    await p.waitForFunction(() => !G.Panels.isOpen() && !G.Sim.paused);
    // 回村里：大按钮领去砍树；木头够了就不催了，隔一天领去坐车
    await p.evaluate(() => { G.state.wood = 3; G.Town.back(); });
    await kit.skip(p);
    await p.waitForFunction(() => !G.Scenes.on() && !G.Town.at && !G.Sim.paused);
    await p.evaluate(() => { const s = G.state; s.clock = 8; s.coins = 500; s.quest.index = 99; s.tale.from = 11; s.daily.event.st = 'off'; s.flags.told = s.day; s.dishes[G.Terms.now(s)] = 1; });
    await says(p, '还礼 · 木材 3/12');
    await forward(p, () => G.state.wood > 3, 60);
    await p.evaluate(() => { G.Sim.cancel(); G.state.wood = 20; });
    await p.waitForFunction(() => !/还礼/.test(document.querySelector('.service').textContent));
    await p.evaluate(() => { const s = G.state; s.day++; s.clock = 8; });
    await says(p, '还礼 · 去竹溪');
    await p.waitForSelector('.sheet [data-a=go][data-id=grove]:not([disabled])');
    await p.tap('.sheet [data-a=go][data-id=grove]');
    await kit.skip(p);
    await p.waitForFunction(() => G.Town.at === 'grove' && !G.Scenes.on() && !G.Sim.paused);
    // 备齐了带来
    await p.evaluate(() => { const s = G.state; s.daily.out = {}; s.wood = 20; s.coins = 500; G.Side.due = () => (G.Side.at(s, 'grove4') && s.towns.grove.said.lamp ? 'grove4' : ''); });
    await says(p, '找采茶的青姑');
    await forward(p, () => G.Talk.on(), 30);
    const heard = await kit.chat(p);
    assert.ok(heard.some((t) => t.includes('进来说')), heard.join('／'));
    await p.waitForSelector('.scene:not(.out)');
    await kit.skip(p);
    await p.waitForFunction(() => !G.Scenes.on());
    const s = await p.evaluate(() => ({ seen: !!G.state.side.seen.grove4, seed: G.state.farm.known.includes ? G.state.farm.known.includes('grovetree') : !!G.state.farm.known.grovetree, wood: G.state.wood, coins: G.state.coins }));
    assert.deepEqual(s, { seen: true, seed: true, wood: 8, coins: 380 });
  }

  return { '竹溪：跟熊猫拔河': panda, '竹溪：摘茶炒茶': tea, '竹溪：撑竹筏': raft, '竹溪：开箱割蜜': bees, '竹溪：还什么礼': gift };
};
