'use strict';
// 触屏：云顶镇外头——喂小鹿、它跟着走拿鼻子指松茸；滑雪、顺着浅痕描鱼；狗拉雪橇上山顶、拖望筒找自家。
module.exports = (kit) => {
  const { assert, WIDE, TALL, forward, says } = kit;
  const me = (p) => p.evaluate(() => JSON.parse(JSON.stringify(G.state.towns.snow)));
  /** 面板没出屏幕，里头的按钮都够大。 */
  async function roomy(p, why) {
    const bad = await p.evaluate(() => {
      const s = document.querySelector('.sheet').getBoundingClientRect(), out = [];
      if (s.left < -1 || s.right > innerWidth + 1 || s.top < -1) out.push('面板出了屏幕');
      for (const b of document.querySelectorAll('.sheet button, .sheet canvas')) { const r = b.getBoundingClientRect(); if (r.width < 40 || r.height < 40) out.push(`${b.textContent || b.className} 只有 ${r.width.toFixed(0)}×${r.height.toFixed(0)}`); if (r.bottom > innerHeight + 1) out.push(`${b.textContent || b.className} 在屏幕底下`); }
      return out;
    });
    assert.deepEqual(bad, [], why);
  }

  /** 大按钮从放吃的领到躲起来，吃完了记一回；第五回伸手，它自己凑过来，起个名字就跟着走；指出来的松茸摘得到。 */
  async function deer({ p }) {
    await kit.visit(p, 'snow', { open: { slope: 3, pine: 4 }, left: ['deer'], bag: { fed: 3 } });
    await p.evaluate(() => { const s = G.state; s.inv.berry = 5; s.daily.out['snow:slope:piste'] = 0; G.Actor.place(G.player, 46, 37); });
    await says(p, '喂小鹿 3/5');
    await forward(p, () => !!G.Deer.it.bait, 20);
    await says(p, '躲到雪堆后头');
    await forward(p, () => !G.player.moving && G.Deer.eye(), 20);
    await p.waitForFunction(() => /等它出来/.test(document.querySelector('.service').textContent));
    await forward(p, () => !G.Deer.it.bait, 40);
    assert.equal((await me(p)).bag.fed, 4);
    // 第二天伸手：它凑过来吃，让她起名字
    await p.evaluate(() => { const s = G.state; delete s.daily.out['snow:deer:0']; G.Deer.enter(s); G.Actor.place(G.player, 51, 38); });
    await kit.key(p, '伸手');
    await p.tap('.act-key');
    await p.waitForFunction(() => /别动，等它过来/.test(document.querySelector('.service').textContent));
    await forward(p, () => G.Talk.on(), 60);
    const heard = await kit.chat(p, 1);
    assert.ok(heard.some((t) => t.includes('麻团闻了闻')) && !heard.some((t) => t.includes('松果')), heard.join('／'));
    assert.deepEqual(await p.evaluate(() => [G.Deer.tame(G.state), G.Deer.name(G.state)]), [true, '麻团']);
    await p.waitForFunction(() => !G.Sim.paused);
    await kit.tidy(p, '在松林里');
    // 它闻见了，跑过去指着；大按钮改口叫去摘
    const left = await p.evaluate(() => G.Deer.left(G.state).length);
    await says(p, '跟麻团找松茸');
    await forward(p, () => G.Deer.it.mode === 'point', 60);
    await says(p, '摘松茸');
    await forward(p, () => (G.Town.pack.matsutake || 0) > 0, 30);
    assert.equal(await p.evaluate(() => G.Deer.left(G.state).length), left - 1);
    await forward(p, () => G.Deer.it.mode === 'follow', 20);
  }

  /** 从坡顶滑到底，数了几个数；领去描鱼：手指顺着浅痕划到头，一天就这一笔；嫌费事点「慢慢描」；齐了松伯进来讲。 */
  async function piste({ p, touch }) {
    await kit.visit(p, 'snow', { open: { slope: 3, pine: 4, cave: 5 }, left: ['carve', 'deer', 'antler'], bag: { carve: 4 } });
    await p.evaluate(() => { const s = G.state; s.daily.out['snow:deer:0'] = 1; G.Actor.place(G.player, 41, 17); window.__end = null; G.bus.on('out:end', (e) => { window.__end = e; }); });
    await says(p, '雪坡 · 滑一趟');
    await forward(p, () => !!G.Outing.run, 10);
    await kit.key(p, '跳');
    await kit.tidy(p, '滑着的时候');
    await p.waitForFunction(() => G.Outing.run && !G.Outing.run.air);
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Outing.run && G.Outing.run.air);
    await forward(p, () => !G.Outing.run, 30);
    const end = await p.evaluate(() => window.__end);
    assert.ok(end.all > 30 && /数到|十五/.test(end.say), JSON.stringify(end));
    // 冰都凿完了才领去描鱼
    await p.evaluate(() => { G.map.objects = G.map.objects.filter((o) => o.act !== 'dig'); G.Actor.place(G.player, 12, 30); });
    await says(p, '描冰上的鱼 4/6');
    await forward(p, () => G.Panels.isOpen(), 30);
    await p.waitForTimeout(400);
    await roomy(p, '描鱼的面板');
    const box = await p.locator('.mural').boundingBox(), k = box.width / 160, pts = await p.evaluate(() => { const l = G.SnowArt.track(4); return l.filter((_, i) => i % 6 === 0 || i === l.length - 1); });
    await touch('touchStart', box.x + pts[0][0] * k, box.y + pts[0][1] * k);
    for (const [x, y] of pts) { await touch('touchMove', box.x + (x + 3) * k, box.y + (y + 2) * k); await p.waitForTimeout(24); }      // 手没那么准，偏一点也算
    await touch('touchEnd');
    await p.waitForFunction(() => /明天再来/.test(document.querySelector('.sheet .note').textContent));
    assert.deepEqual([(await me(p)).bag.carve, await p.locator('.sheet [data-a=auto]').count()], [5, 0]);
    await p.tap('.sheet .x');
    await p.evaluate(() => { delete G.state.daily.out['snow:carve:0']; });
    await says(p, '描冰上的鱼 5/6');
    await forward(p, () => G.Panels.isOpen(), 30);
    await p.tap('.sheet [data-a=auto]');
    await p.waitForSelector('.sheet [data-a=turn]');
    await p.tap('.sheet [data-a=turn]');
    const heard = await kit.chat(p);
    assert.ok(heard.some((t) => t.includes('它还在')) && heard.some((t) => t.includes('一拃')), heard.join('／'));
    assert.deepEqual(await p.evaluate(() => [G.state.home.own.fishlamp, G.state.known.pinenut_fish, G.map.objects.some((o) => o.act === 'elder')]), [1, 1, true]);
    await p.waitForFunction(() => !G.Sim.paused);
    await kit.tidy(p, '在冰洞里');
  }

  /** 骑上狗拉雪橇跑得快，点路就去；到了山顶抬头看得见天边，望筒里拖一拖找着自家；夜里看见极光，记进游记。 */
  async function peak({ p, touch }) {
    await kit.visit(p, 'snow', { open: { slope: 3, pine: 4, cave: 5, peak: 6 }, left: ['deer', 'antler'], bag: { carve: 6 } });
    await p.evaluate(() => { const s = G.state; Object.assign(s.daily.out, { 'snow:slope:piste': 0, 'snow:deer:0': 1 }); G.Actor.place(G.player, 5, 17); });
    await kit.key(p, '骑上去');
    await p.tap('.act-key');
    await p.waitForFunction(() => !!G.Outing.ride);
    await p.evaluate(() => { G.Actor.place(G.player, 34, 12); });
    await kit.key(p, '下来');
    await p.evaluate(() => { G.Actor.place(G.player, 55, 11); });
    await p.waitForSelector('.postcard:not(.out)');
    assert.match(await p.textContent('.postcard:not(.out)'), /山顶一线海/);
    const cam = await p.waitForFunction(() => { const y = G.Render.cam.y; return y < 60 ? { y } : null; });      // 眼睛往天上抬，海那条线（第 98 行）在画面里
    assert.ok((await cam.jsonValue()).y < 90);
    assert.ok(await p.evaluate(() => { const at = G.Render.toWorld(0, innerHeight * 0.92); return G.player.y < at.y; }), '人还看得见');
    await p.evaluate(() => { const o = G.map.objects.find((q) => q.act === 'scope'); G.Outing.use(o); });
    await p.waitForSelector('.sheet .mural');
    await p.waitForTimeout(400);
    await roomy(p, '望筒');
    const box = await p.locator('.mural').boundingBox(), mid = [box.x + box.width / 2, box.y + box.height / 2];
    for (let i = 0; i < 6 && !/自家的屋顶/.test(await p.textContent('.sheet .note')); i++) {
      await touch('touchStart', ...mid); await touch('touchMove', mid[0] + 30, mid[1] - 12); await touch('touchMove', mid[0] + 66, mid[1] - 34); await touch('touchEnd');
      await p.waitForTimeout(120);
    }
    assert.match(await p.textContent('.sheet .note'), /自家的屋顶/);
    await p.tap('.sheet .x');
    // 天黑了：极光
    await p.evaluate(() => { G.state.clock = 20.5; G.Actor.place(G.player, 60, 12); });
    await p.waitForTimeout(200);
    await p.evaluate(() => { G.Actor.place(G.player, 57, 11); });
    await p.waitForFunction(() => /夜里的光/.test((document.querySelector('.postcard:not(.out)') || document.body).textContent));
    assert.equal((await me(p)).seen.aurora, 12);
    await kit.tidy(p, '夜里在山顶');
  }

  return { '云顶：喂小鹿': deer, '云顶：滑雪和描鱼': piste, '云顶：山顶': peak };
};
