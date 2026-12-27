'use strict';
// 布庄上新：大按钮领着去，新到的排最前；两人并排穿着看中的那一对，买之前就看得见；裁了当场换上，走出去真是那一身；下一对哪天来写得明白。
// 他还没回来的时候，镜子跟前只有她；他那身先裁好，托驿站捎去。由 tests/touch.cjs 带着跑：node tests/touch.cjs 布庄
module.exports = ({ assert, forward, settle, onScreen, says }) => {
  /**
   * 大集 3 级，第 day 天，站在布庄跟前（o.at 是站哪儿）。o：home 他哪天回来的（0 是没回来），been 去过哪几个镇，coins，seen 哪几对看过了，rack 布庄哪天开张。
   * 没有客人，别的杂事都不来抢按钮。
   */
  async function shop(p, day, o = {}) {
    await p.evaluate(([day, o]) => {
      const s = G.state;
      Object.assign(s, { coins: o.coins == null ? 90000 : o.coins, wood: 400, stone: 400, day, clock: o.clock || 15, open: false, draws: 99, lots: 0 }); s.quest.index = 99; s.flags.told = 999; s.flags.wished = s.flags.boat = true; s.flags.hopes = 9; s.tale.from = 1; s.tale.home = o.home || 0;
      Object.assign(s.buildings, { restaurant: 6, stove: 5, storage: 4, bazaar: 3, cottage: 4 });
      s.gate.free = s.side.free = s.wear.seen = s.prize.seen = 1; s.zhou.seen = 2;
      for (const id of o.been || []) s.towns[id].been = 1;
      for (const { id } of G.Side.ARCS.flatMap((a) => a.steps)) s.side.seen[id] = 20;
      for (const e of G.ERRANDS) s.quest.side[e.id] = 2;
      for (const h of G.Story.HOPES) s.tale.hopes[h.id] = 1;
      s.daily = G.newDaily(day);
      window.quiet = (q) => { Object.assign(q.daily.fired, { am: 1, pm: 1, cat: 1, fair: 1, lunchShut: 1, dinnerShut: 1 }); q.daily.boat.gone = true; q.daily.event.st = 'off'; };
      quiet(s);
      G.Restaurant.arrivalRate = () => 0; G.CUSTOMER.residentMeal = 0; G.Fest.today = () => ''; G.Tale.visitor = G.Side.visitor = () => null; G.Side.due = () => ''; G.Tale.due = () => false; G.Bazaar.wants = () => []; G.Prize.news = () => false; G.Boat.ready = () => false; G.Farm.level = () => 0; G.Zhou.off = () => false;
      s.bazaar.rack = { day: o.rack || day, seen: o.seen || [], own: [], wear: '', him: '' };
      G.Map.refresh(G.map, s); G.Bazaar.init(G.map, s); G.Zhou.init();
      if (o.at) G.Actor.place(G.player, ...o.at);
      else { const at = G.map.objects.find((q) => q.act === 'bazaar' && q.id === 'cloth'), t = G.Map.standTile(G.map, at, G.player.x, G.player.y); G.Actor.place(G.player, t.x, t.y); }
      G.UI.refresh();
    }, [day, o]);
    await settle(p);
  }
  const text = (p, sel) => p.textContent(sel), purse = (p) => p.evaluate(() => G.state.coins), on = (p) => p.evaluate(() => [G.state.bazaar.wear, G.state.zhou.wear]);
  const fresh = (p) => p.evaluate(() => [...document.querySelectorAll('.cl-card')].filter((b) => b.querySelector('i')).map((b) => b.dataset.id));
  const cards = (p) => p.evaluate(() => [...document.querySelectorAll('.cl-card')].map((b) => b.dataset.id));
  /** 按钮都够手指按、不出格，左右不许滑；镜子一直在眼前，不会把底下的卡片全盖住。 */
  async function roomy(p) {
    await p.waitForTimeout(260);
    assert.deepEqual(await p.evaluate(() => {
      const box = document.querySelector('.sheet .body'), sheet = document.querySelector('.sheet').getBoundingClientRect(), bad = [], was = box.scrollTop;
      if (box.scrollWidth > box.clientWidth + 1) bad.push(`左右撑出去了 ${box.scrollWidth}/${box.clientWidth}`);
      for (const b of box.querySelectorAll('button')) {
        const r = b.getBoundingClientRect(), t = b.textContent.trim().slice(0, 8);
        if (r.width < 44 || r.height < 43.5) bad.push(`${t} 太小 ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (r.left < sheet.left || r.right > sheet.right) bad.push(`${t} 出了面板`);
        if (b.scrollWidth > b.clientWidth + 1) bad.push(`${t} 字出格`);
      }
      for (const y of [0, 400]) {
        box.scrollTop = y;
        const a = box.getBoundingClientRect(), c = document.querySelector('.wr-me canvas').getBoundingClientRect(), last = [...document.querySelectorAll('.wr-me button')].pop();
        if (c.top < a.top - 1 || c.bottom > a.bottom + 1) bad.push(`往下滑 ${y}，镜子看不见了`);
        if (last && last.getBoundingClientRect().bottom > a.bottom + 1) bad.push(`往下滑 ${y}，镜子底下的按钮够不着`);
      }
      box.scrollTop = was;
      return bad;
    }), []);
  }
  /** 镜子里左半边、右半边有没有这几样颜色：衣裳真的穿在身上，两个人并排站着。 */
  const wearing = (p, id, side) => p.waitForFunction(([id, side]) => {
    const c = document.querySelector('.wr-me canvas'), w = c.width / 2, d = c.getContext('2d').getImageData(side * w, 0, w, c.height).data, want = new Set(Object.values(G.Sprites.SUIT[id].pal).map((h) => G.Color.hex2rgb(h).join())), seen = new Set();
    for (let i = 0; i < d.length; i += 4) { const k = [d[i], d[i + 1], d[i + 2]].join(); if (want.has(k)) seen.add(k); }
    return seen.size >= Math.min(4, want.size);
  }, [id, side], { timeout: 4000 });

  async function together({ p }) {
    // 第 34 天，去过枫桥和竹溪，他也在家（今天上学去了）：当季的那一对刚上，外镇的两对也没看过
    await shop(p, 34, { home: 25, been: ['maple', 'grove'], at: [56, 22] });
    const today = await p.evaluate(() => G.Bazaar.line(G.state)[0].id);
    await p.evaluate(() => { G.state.wear.hat = 'bow'; G.state.wear.own.bow = 1; });
    assert.equal((await p.evaluate(() => G.Bazaar.fresh(G.state))).length, 3);
    await says(p, '布庄上新了');
    await forward(p, () => G.Panels.current() === 'cloth', 40);
    await roomy(p);

    // 新到的三对排在最前，带着签；没去过的镇，写着先去一趟
    const list = await cards(p), tagged = await fresh(p);
    assert.deepEqual(tagged.slice().sort(), ['gungun', 'jiangfeng', today].sort());
    assert.deepEqual(list.slice(0, 3).sort(), tagged.slice().sort(), '新到的排最前');
    assert.equal(new Set(list).size, list.length, '一对一张卡');
    assert.match(await text(p, '.cl-card[data-id=feitian]'), /先去一趟月牙镇/);
    assert.match(await text(p, '.pz-next'), /再过 2 天/, '下一对哪天来，写在底下');

    // 点一下那对：两人并排穿上了，钱和身上的都没动
    await p.tap('.cl-card[data-id=jiangfeng]');
    await wearing(p, 'jiangfeng', 0); await wearing(p, 'yuhuo', 1);
    assert.deepEqual([await purse(p), await on(p)], [90000, ['', '']]);
    // 点一下镜子，转个身
    const face = () => p.evaluate(() => { const c = document.querySelector('.wr-me canvas'); return c.toDataURL(); }), was = await face();
    await p.tap('.wr-me canvas'); await p.waitForFunction((q) => document.querySelector('.wr-me canvas').toDataURL() !== q, was);

    // 先裁她的，再裁他的：当场都换上，成了一对；头上另戴的先收进衣橱，跟镜子里看的一样
    await p.tap('[data-a=hers][data-id=jiangfeng]');
    assert.deepEqual([await purse(p), await on(p)], [81000, ['jiangfeng', '']]);
    assert.equal(await p.evaluate(() => G.state.wear.hat), '', '头上那样先摘下来');
    // 镜子跟前说话：面板开着，底下的提示条看不见，话都在镜子里说
    const hears = (t) => p.waitForFunction((t) => { const el = document.querySelector('.cl-say'); return el && !el.hidden && el.textContent.includes(t); }, t, { polling: 'raf', timeout: 12000 }), line = (k, id) => p.evaluate(([k, id]) => G.ZhouLore[k][id], [k, id]);
    await hears('先收进衣橱了');
    await hears(await line('SEE', 'jiangfeng'));
    await p.tap('[data-a=his][data-id=yuhuo]');
    await hears(await line('WEAR', 'yuhuo'));
    await hears(await line('PAIR', 'yuhuo'));
    assert.deepEqual([await purse(p), await on(p)], [72000, ['jiangfeng', 'yuhuo']]);
    assert.match(await text(p, '.wr-me'), /一对/);
    assert.match(await text(p, '.wr-me'), /穿着呢/);
    // 另一对一口气裁两身
    await p.tap('.cl-card[data-id=gungun]');
    assert.match(await text(p, '[data-a=both]'), /22000/);
    await p.tap('[data-a=both]');
    assert.deepEqual([await purse(p), await on(p)], [50000, ['gungun', 'mozhu']]);
    await roomy(p);
    // 换回头一对
    await p.tap('.cl-card[data-id=jiangfeng]');
    await p.tap('[data-a=both]');
    assert.deepEqual(await on(p), ['jiangfeng', 'yuhuo']);
    await p.tap('.sheet .x');

    // 看过就摘；点一下柜台边上的木头人，也是进布庄；有了的收在最底下
    assert.deepEqual(await p.evaluate(() => [G.Bazaar.fresh(G.state), document.querySelector('.service').textContent.includes('布庄')]), [[], false]);
    await settle(p);
    const doll = await p.evaluate(() => { const o = G.Map.MARTS.cloth; return { x: (o.x + o.w) * G.TILE + 1, y: (o.y + o.h) * G.TILE - 8 }; }), at = await onScreen(p, doll.x, doll.y);
    await p.touchscreen.tap(at.x, at.y);
    await p.waitForFunction(() => G.Panels.current() === 'cloth', null, { timeout: 6000 });
    assert.deepEqual(await fresh(p), []);
    const again = await cards(p);
    assert.deepEqual(again.slice(-2).sort(), ['gungun', 'jiangfeng'], '有了的收在后头');
    // 底下通到衣橱
    await p.tap('.sheet .body [data-a=closet]');
    assert.equal(await p.evaluate(() => G.Panels.current()), 'wear');
    await p.tap('.sheet .x');

    // 走两步：身上真是那一身，迈左脚、迈右脚不一样
    const steps = await p.evaluate(() => {
      const S = G.Sprites, look = S.her(G.state), set = S.char(look), seen = new Set();
      G.Actor.goTo(G.player, G.map, 60, 23);
      for (let i = 0; i < 90; i++) { G.Sim.update(1 / 60); seen.add(G.player.dir + (G.player.walking || G.player.path ? 1 : 0)); }
      return { suit: look.suit, frames: new Set(set.right.concat(set.left, set.down).map((c) => c.toDataURL())).size, moved: seen.size > 0 };
    });
    assert.deepEqual(steps, { suit: 'jiangfeng', frames: 9, moved: true });
    // 换上浴衣就不是那一身了，袖子也不是；抬起来的胳膊是另外画的：滚滚的白斗篷底下是黑胳膊，寻梅的照斗篷
    assert.deepEqual(await p.evaluate(() => {
      const S = G.Sprites, C = G.Color, look = (id) => S.dressed(G.state, id), robe = G.BathArt.wrap(look('gungun'));
      const arm = (id) => { const g = G.Px.make(24, 12).getContext('2d'); G.TogetherArt.arm(g, look(id), 4, 5, 12, 0); const [r, gr, b] = g.getImageData(8, 5, 1, 1).data; return [r, gr, b].join(); };
      return [robe.suit, robe.sleeve, arm('gungun') === C.hex2rgb('#46424f').join(), arm('xunmei') === C.hex2rgb(G.CLOTHES.xunmei.look.capeColor).join()];
    }), ['', '', true, true]);
  }
  together.field = true;

  async function alone({ p }) {
    // 第 11 天，他还没回来：镜子跟前只有她，他那身叠着
    await shop(p, 11, { been: ['maple'], coins: 40000 });
    await p.waitForFunction(() => document.querySelector('.act-key').textContent.includes('看衣裳'));
    await p.tap('.act-key');
    await p.waitForFunction(() => G.Panels.current() === 'cloth');
    await roomy(p);
    await p.tap('.cl-card[data-id=jiangfeng]');
    await wearing(p, 'jiangfeng', 0).catch(() => wearing(p, 'jiangfeng', 1));
    const both = await p.evaluate(() => {      // 整面镜子里只有一张脸
      const c = document.querySelector('.wr-me canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, yu = new Set(Object.values(G.Sprites.SUIT.yuhuo.pal).map((h) => G.Color.hex2rgb(h).join())), her = new Set(Object.values(G.Sprites.SUIT.jiangfeng.pal).map((h) => G.Color.hex2rgb(h).join())), seen = new Set();
      for (let i = 0; i < d.length; i += 4) { const k = [d[i], d[i + 1], d[i + 2]].join(); if (yu.has(k) && !her.has(k)) seen.add(k); }
      return seen.size;
    });
    assert.ok(both < 4, '他还没回来，镜子跟前不该有他');
    const words = await text(p, '.sheet .body');
    assert.ok(!/给他换上|他穿着|两人穿成|回来了/.test(words), '不能说漏了');
    // 他那身先裁好：当场就能托驿站捎去
    await p.tap('[data-a=his][data-id=yuhuo]');
    assert.deepEqual([await purse(p), await p.evaluate(() => G.Zhou.has(G.state, 'yuhuo'))], [31000, true]);
    await p.tap('[data-a=send][data-id=yuhuo]');
    assert.equal(await p.evaluate(() => G.state.zhou.sent.yuhuo), 11);
    await p.waitForFunction(() => { const el = document.querySelector('.cl-say'); return el && !el.hidden && el.textContent.includes('明天一早'); }, null, { polling: 'raf', timeout: 6000 });
    assert.match(await text(p, '.wr-me'), /捎去了/);
    await p.tap('.sheet .x');

    // 明天赶集：睡一觉起来说一声又上了一对，摊子顶上也挂着
    const up = await p.evaluate(() => {
      G.Sim.sleep(); G.Sim.nextDay(); quiet(G.state); G.Panels.close();
      const fresh = G.Bazaar.fresh(G.state);
      return { day: G.state.day, n: fresh.length, name: fresh.length ? G.CLOTHES[fresh[0]].name : '' };
    });
    assert.deepEqual([up.day, up.n], [12, 1]);
    await p.waitForFunction((name) => document.querySelector('.toasts').textContent.includes(`布庄上新了：${name}`), up.name, { polling: 'raf', timeout: 12000 });
  }
  alone.field = true;

  return { '布庄上新：两人并排看，裁一对，走两步': together, '布庄上新：他还没回来，只有她': alone };
};
