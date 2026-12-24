'use strict';
// 触屏：枫桥——赶鸭子回家、喊掉头带队；走上拱桥、撑船从桥洞底下穿过去；荷塘挖藕、坐船摘菱角；夜里敲钟、桥心数渔火；来早了坐下等天黑；下雨天还伞。
module.exports = (kit) => {
  const { assert, WIDE, TALL, forward, says, settle } = kit;
  const ALL = { duck: 3, pond: 4, temple: 5 }, SEEN = Object.fromEntries(['mparch', 'mpumbs', 'mprain', 'mpflock', 'mppond', 'mpbell', 'mpmoon'].map((id) => [id, 1]));      // 景都看过了，照片不再弹出来挡着手指；第八盏留着
  const me = (p) => p.evaluate(() => JSON.parse(JSON.stringify(G.state.towns.maple)));
  const put = (p, x, y) => p.evaluate(([a, b]) => { G.Actor.place(G.player, a, b); }, [x, y]);
  /** 支线讲到第几段了；还没讲的那一段照样等在镇上。 */
  const told = (p, n) => p.evaluate((k) => { for (let i = 1; i <= k; i++) G.state.side.seen['maple' + i] = 1; }, n);
  /** 左手按住摇杆往一边推，等到了再松开。 */
  async function push(p, touch, dx, dy, until, arg) {
    const x = WIDE * 0.2, y = TALL * 0.6;
    await touch('touchStart', x, y);
    await touch('touchMove', x + dx * 50, y + dy * 50);
    await p.waitForFunction(until, arg);
    await touch('touchEnd');
  }

  /** 故事一幕一幕点过去，到放完；要选就选头一句，选的那几个按钮都够大、不出屏。返回选了几回。 */
  async function watch(p) {
    let picked = 0;
    await p.waitForSelector('.scene:not(.out)', { timeout: 20000 });
    for (let i = 0; i < 60 && await p.evaluate(() => G.Scenes.on()); i++) {
      const q = p.locator('.scene:not(.out) [data-a=pick]');
      if (await q.count()) {
        const bad = await p.evaluate(() => [...document.querySelectorAll('.scene:not(.out) button')].map((b) => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.width && (r.height < 40 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)).map(([t]) => t));
        assert.deepEqual(bad, []);
        await p.waitForTimeout(400); await q.first().tap(); picked++;
      } else await p.touchscreen.tap(WIDE / 2, TALL * 0.8);
      await p.waitForTimeout(260);
    }
    await p.waitForFunction(() => !G.Sim.paused);
    return picked;
  }

  /** 大按钮领着绕到后头，一只一只赶过小桥；一推摇杆就归她自己走，跑着冲过去炸一回；齐了老崔数到十。认了她以后，喊一声就带队。 */
  async function ducks({ p, touch }) {
    await kit.visit(p, 'maple', { open: { duck: 3 }, seen: SEEN, left: ['mplead', 'mpturn'], clock: 12.5 });
    await p.evaluate(() => { window.heard = []; for (const n of ['burst', 'in', 'full']) G.bus.on('duck:' + n, () => window.heard.push(n)); });
    await put(p, 7, 31);
    await says(p, '过小桥，绕到鸭子后头');
    await p.waitForFunction(() => G.Ducks.busy());
    await kit.tidy(p, '赶着的时候');
    // 推摇杆：手上的活儿就放下了；一路冲进鸭群里，炸开
    await push(p, touch, 0, 1, () => !G.Ducks.busy() && G.player.y > 33 * 16);
    const side = await p.evaluate(() => { const d = G.Ducks.it.flock.find((q) => !q.home && q.y > 34 && q.y < 40 && q.x < 13), k = d.x > 7 ? 1 : -1; G.Actor.place(G.player, Math.floor(d.x) + k * 2, Math.floor(d.y)); return -k; });
    await push(p, touch, side, 0, () => window.heard.includes('burst'));
    await forward(p, () => G.Ducks.it.flock.every((d) => d.mode !== 'fly' && d.mode !== 'shake'), 10);
    // 再按大按钮，接着赶；一直赶到齐
    await says(p, '鸭子');
    await forward(p, () => G.Ducks.home(G.state) >= 3, 60);
    await p.waitForFunction(() => /赶鸭子回家 [3-9]\/10/.test(document.querySelector('.service').textContent));
    await forward(p, () => G.Ducks.all(G.state), 90);
    assert.equal(await p.evaluate(() => window.heard.filter((n) => n === 'in').length), 10);
    assert.ok((await p.evaluate(() => G.Town.pack)).duckegg >= 3);
    assert.deepEqual([(await me(p)).bag.mpducks, (await me(p)).bag.mpfull], [10, 1]);
    await kit.tidy(p, '鸭子都进了棚');
    // 又过几天，掉头认了她：走到它跟前喊一声，它带着整队自己回家
    await p.evaluate(() => { const s = G.state; for (let i = 0; i < 10; i++) delete s.daily.out['maple:home:' + i]; Object.assign(s.towns.maple.said, { mpturn: 1, mplead: 1 }); G.Ducks.enter(s); });
    await says(p, '喊掉头，带队回家');
    await forward(p, () => !!G.Ducks.it.parade, 40);
    await says(p, '跟着它们回家');
    await forward(p, () => G.Ducks.all(G.state), 60);
    assert.equal((await me(p)).bag.mpfull, 2);
  }

  /** 点桥心就走上桥，人跟着桥抬高；上船点桥那头的水，船从桥洞底下钻过去；点岸上的灶台，自己靠岸走过去。 */
  async function boat({ p }) {
    await kit.visit(p, 'maple', { open: ALL, seen: SEEN });
    await put(p, 16, 14);
    await p.evaluate(() => { const o = G.map.objects.find((q) => q.kind === 'mpbarge'); Object.assign(o, { y: 24, dir: 1 }); });      // 货船先挪远点：它正从桥下过的话，点着的是它
    await kit.poke(p, 21.5 * 16, 14 * 16 - 34);                      // 桥面画高了 34 像素：点着画的那儿就行
    await forward(p, () => !G.player.moving && G.player.x > 20 * 16, 10);
    assert.deepEqual(await p.evaluate(() => [Math.floor(G.player.y / 16), Math.round(G.Outing.rise(G.player)), G.Outing.below(G.player.x, G.player.y)]), [14, 34, true]);
    await kit.tidy(p, '站在桥心');
    // 石阶底下上船
    await put(p, 19, 19);
    await kit.key(p, '上船');
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Outing.ride && G.Outing.ride.boat);
    await p.evaluate(() => { window.arch = 0; G.bus.on('maple:under', () => window.arch++); });
    await settle(p);
    await p.evaluate(() => { G.fish.length = 0; });                  // 正好点着鱼，她就停下来叉鱼了
    await kit.poke(p, 20.5 * 16, 17.5 * 16);
    await forward(p, () => !G.player.moving && G.player.y < 18 * 16, 20);
    await p.evaluate(() => { G.fish.length = 0; G.Sim.tap(20.5 * 16, 9.5 * 16); });      // 桥那头
    await forward(p, () => window.arch > 0, 20);
    assert.equal(await p.evaluate(() => Math.round(G.Outing.rise(G.player))), 0, '在桥底下，不跟着桥抬高');
    await forward(p, () => !G.player.moving && G.player.y < 12 * 16, 20);
    await p.waitForFunction(() => /上岸|鱼/.test(document.querySelector('.act-key').textContent) || !document.querySelector('.act-key').classList.contains('on'));
    // 点灶上：靠岸，下船，走过去
    await p.evaluate(() => { G.Sim.visit(G.map.objects.find((o) => o.act === 'master')); });
    await forward(p, () => G.Panels.isOpen() || G.Talk.on(), 40);
    assert.equal(await p.evaluate(() => !!G.Outing.ride), false);
  }

  /** 大按钮领去藕田挖一铲，再领去坐船摘水当中的菱角。 */
  async function pond({ p }) {
    await kit.visit(p, 'maple', { open: ALL, seen: SEEN });
    await p.evaluate(() => { const s = G.state; for (let i = 0; i < 3; i++) s.daily.out['maple:sweep:' + i] = 1; });
    await put(p, 30, 33);
    await says(p, '挖藕 0/4');
    await forward(p, () => Object.keys(G.Town.pack).length > 0 || G.state.coins > 3000, 30);
    await p.waitForFunction(() => /挖藕 1\/4/.test(document.querySelector('.service').textContent));
    await p.evaluate(() => { G.map.objects = G.map.objects.filter((o) => o.act !== 'dig' && !(o.act === 'wild' && o.item === 'lotusnut')); });
    await says(p, '坐小船 · 摘菱角');
    await forward(p, () => !!G.Outing.ride, 60);
    await p.waitForFunction(() => /^摘菱角/.test(document.querySelector('.service').textContent));
    await p.tap('.service');
    await forward(p, () => (G.Town.pack.waternut || 0) > 0, 60);
    await kit.tidy(p, '坐着船在荷塘');
  }

  /** 夜里：大按钮领去敲钟，一晚一下；再领上桥心，点灯数灯，第八盏在自己船头亮起来；下了桥，记进游记。 */
  async function night({ p }) {
    await kit.visit(p, 'maple', { open: ALL, seen: SEEN, clock: 19.3, bag: { mpducks: 10 } });
    await told(p, 4);
    await p.evaluate(() => { const s = G.state; for (let i = 0; i < 3; i++) s.daily.out['maple:sweep:' + i] = 1; G.map.objects = G.map.objects.filter((o) => o.act !== 'dig' && o.act !== 'wild'); });
    await put(p, 60, 9);
    await says(p, '敲今晚这一下钟');
    await forward(p, () => G.state.towns.maple.bag.mpbell === 1, 20);
    await says(p, '去桥心数渔火');
    await forward(p, () => G.Panels.isOpen(), 60);
    await p.waitForTimeout(3600);                                    // 七盏一盏一盏亮齐
    const box = await p.locator('.mural').boundingBox();
    const small = await p.evaluate(() => { const s = document.querySelector('.sheet').getBoundingClientRect(), out = s.left < -1 || s.right > innerWidth + 1 || s.top < -1 ? ['面板出了屏幕'] : []; for (const b of document.querySelectorAll('.sheet button, .sheet canvas')) { const r = b.getBoundingClientRect(); if (r.width < 40 || r.height < 40 || r.bottom > innerHeight + 1) out.push(`${b.textContent || b.className} ${r.width.toFixed(0)}×${r.height.toFixed(0)}，底边 ${r.bottom.toFixed(0)}`); } return out; });
    assert.deepEqual(small, []);
    const fire = (i) => p.evaluate((k) => { const V = G.MapleArt.VIEW, q = G.MapleArt.fire(V, k); return [q.x / V.w, q.y / V.h]; }, i);
    for (const i of [0, 3, 6]) { const [x, y] = await fire(i); await p.touchscreen.tap(box.x + box.width * x, box.y + box.height * y); await p.waitForTimeout(120); }
    assert.match(await p.textContent('.sheet .note'), /^三盏。最远|^三盏。那么远|^三盏。在天边/, '点着最远那盏，说的是它');
    assert.match(await p.textContent('.sheet .sub'), /数了 3 盏/);
    await p.tap('.sheet [data-a=auto]');                             // 剩下的不想点了，静静看着
    await p.waitForSelector('.sheet [data-a=done]', { timeout: 20000 });
    assert.match(await p.textContent('.sheet .note'), /第八盏在桥底下，是自己的船/);
    await p.tap('.sheet [data-a=done]');
    await p.waitForFunction(() => !G.Panels.isOpen() && !G.Sim.paused);
    assert.deepEqual(await p.evaluate(() => [G.Maple.times(G.state), G.Maple.today(G.state)]), [1, true]);
    await p.waitForFunction(() => /第八盏/.test((document.querySelector('.postcard:not(.out)') || document.body).textContent));
    await kit.tidy(p, '数完渔火');
    // 今晚数过了再点桥心：灯都还亮着，不重新数
    await p.evaluate(() => { G.Outing.use(G.map.objects.find((o) => o.act === 'lamps')); });
    await p.waitForSelector('.sheet [data-a=done]');
    await p.tap('.sheet .x');
    assert.equal(await p.evaluate(() => G.Maple.times(G.state)), 1);
  }

  /** 天还亮着就到了，别的都办完了：大按钮领到寺钟跟前坐下等，一等到天黑，那一段接着就放；放完了自己再敲今晚这一下。 */
  async function dusk({ p }) {
    await p.evaluate(() => { window.due = G.Side.due; });
    await kit.visit(p, 'maple', { open: ALL, seen: SEEN, clock: 15 });
    await told(p, 2);
    await p.evaluate(() => {
      const s = G.state, done = (kind, n) => { for (let i = 0; i < n; i++) s.daily.out[`maple:${kind}:${i}`] = 1; };
      G.Side.due = window.due; done('sweep', 3); done('home', 10); G.Ducks.enter(s);
      G.map.objects = G.map.objects.filter((o) => o.act !== 'dig' && o.act !== 'wild');
    });
    await put(p, 60, 9);
    await kit.tidy(p, '天还亮着');
    await says(p, '坐下等天黑');
    await forward(p, () => G.Scenes.on(), 30);
    const clock = await p.evaluate(() => G.state.clock);
    assert.ok(clock >= 18 && clock < 18.5, `等到了 ${clock}`);
    assert.equal(await watch(p), 1, '该让她选一句');
    assert.equal(await p.evaluate(() => G.Side.past(G.state, 'maple3')), true);
    await says(p, '敲今晚这一下钟');
    await forward(p, () => G.state.towns.maple.bag.mpbell === 1, 20);
  }

  /** 下雨天去还伞：大按钮领到伞铺，一幕一幕看完、选一句；出来伞撑在她自己头上；点小橹、点牌子都有回应。 */
  async function shop({ p }) {
    await p.evaluate(() => { window.due = G.Side.due; });
    await kit.visit(p, 'maple', { open: ALL, seen: SEEN });
    await told(p, 1);
    await p.evaluate(() => { G.Side.due = window.due; G.state.side.free = 1; G.state.daily.weather = '小雨'; });
    await says(p, '去伞铺还伞');
    assert.equal(await watch(p), 1, '该让她选一句');
    assert.equal(await p.evaluate(() => G.Side.past(G.state, 'maple2')), true);
    await p.waitForFunction(() => G.map.objects.some((o) => o.kind === 'mpshade' && o.who === G.player));
    const at = await p.evaluate(() => { const o = G.map.objects.find((q) => q.act === 'kid'); G.Actor.place(G.player, o.x, o.y - 1); window.said = []; G.bus.on('town:hello', (e) => window.said.push(e.text)); return [(o.x + 0.5) * 16, (o.y + 0.4) * 16]; });
    await kit.poke(p, ...at);
    await p.waitForFunction(() => window.said.length > 0);
    await kit.tidy(p, '下着雨');
  }

  return { '枫桥：赶鸭子': ducks, '枫桥：撑船过桥洞': boat, '枫桥：荷塘': pond, '枫桥：敲钟数渔火': night, '枫桥：坐下等天黑': dusk, '枫桥：还伞': shop };
};
