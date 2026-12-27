'use strict';
// 触屏：小屋里手指横着滑，整间屋跟着手指转——不到一半松手转回去，过了一半、轻轻一甩就转过去；竖着滑、两根手指拖还是看别处；
// 左手推着摇杆右手照样转；面板弹出来、手指被打断，屋子自己转正。布置的时候空地上也能滑。转到哪儿算哪面、停在哪面，算的那部分在 tests/turn.test.js。
module.exports = ({ assert, settle, WIDE }) => {
  const FACE = Math.min(320, Math.max(170, WIDE * 0.3)), START = 16;      // 滑多远转过去一面；挪开多少才算在滑
  const calm = (p, cot = 3) => p.evaluate((cot) => {
    const s = G.state;
    G.Home.leave();
    s.day = 6; s.daily = G.newDaily(6); s.coins = 9000; s.draws = 99; s.flags.wished = true; s.flags.hopes = 1; s.flags.decor = true; s.tale.read = 1; s.wear.seen = 1; s.zhou.seen = 2;
    G.Year.clear(s);
    Object.assign(s.buildings, { restaurant: 4, cottage: cot }); s.flags.in_wing = s.flags.in_yard = true;
    G.Sim.init(s);
    s.lots = 0; G.Booking.offer = () => []; G.Tale.mail = () => null;
    G.Home.enter();
    G.Actor.place(G.player, 12, 9);
  }, cot);
  const now = (p) => p.evaluate(() => { const f = G.Home.map.frame, me = f.unpt(G.player.x / 16, G.player.y / 16), n = (k) => +k.toFixed(2); return { v: G.state.home.view, sway: G.Home.sway, me: [n(me.x), n(me.y)], cam: { x: G.Render.cam.x, y: G.Render.cam.y }, away: G.Render.away() }; });
  const upright = (p) => p.waitForFunction(() => !G.Home.sway, null, { timeout: 3000 });
  /** 画面上横着走到 k 成的地方，找一处没压着按钮的。 */
  const clear = async (p, k) => { const at = await p.evaluate((n) => { for (const y of [0.5, 0.45, 0.55, 0.4, 0.6, 0.34]) { const e = document.elementFromPoint(innerWidth * n, innerHeight * y); if (e && e.id === 'world') return { x: innerWidth * n, y: innerHeight * y }; } return null; }, k); assert.ok(at, `横着 ${k} 那儿都压着按钮`); return at; };
  /** 手指从 a 挪到 b，不松手。 */
  const glide = async (p, touch, a, b, steps = 10, gap = 16) => { for (let i = 1; i <= steps; i++) { await touch('touchMove', a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps); await p.waitForTimeout(gap); } };
  /** 按下，横着滑 k 面，停一停再松手：不带劲。 */
  async function swipe(p, touch, a, k, half) {
    const b = { x: a.x + k * FACE + Math.sign(k) * START, y: a.y + 6 };
    await touch('touchStart', a.x, a.y);
    await glide(p, touch, a, b);
    await p.waitForTimeout(160);
    const mid = await now(p);
    if (half) await half(mid);
    await touch('touchEnd');
    await upright(p);
    return mid;
  }
  /** 画面上的点，缩成一张小图。 */
  const look = (p) => p.evaluate(() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 120; c.height = 90; g.drawImage(document.getElementById('world'), 0, 0, 120, 90); return [...g.getImageData(0, 0, 120, 90).data]; });
  const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return n / (a.length / 4); };

  async function walking({ p, touch, fingers }) {
    await calm(p);
    await p.waitForFunction(() => !document.querySelector('.view-turn').hidden && G.HomeView.whirl);
    // 头一回告诉她能滑
    await p.waitForFunction(() => /横着/.test(document.querySelector('.toasts').textContent));
    await settle(p);
    const from = await now(p), north = await look(p);

    // 滑了不到一半：屋子斜着，还算这一面；松手转回去
    let a = await clear(p, 0.55), leaning;
    let mid = await swipe(p, touch, a, 0.35, async (q) => { leaning = await look(p); assert.ok(q.sway > 0.25 && q.sway < 0.45, `滑了三成半，转了 ${q.sway}`); });
    assert.equal(mid.v, 0);
    assert.ok(differ(north, leaning) > 0.1, '画面没斜过来');
    assert.deepEqual([(await now(p)).v, (await now(p)).me], [0, from.me], '该转回原来那面');
    assert.ok(differ(north, await look(p)) < 0.06, '转回去跟没转过一样');

    // 过了一半：手指还没松就算下一面了；松手停稳，人还站在原来那块地上
    mid = await swipe(p, touch, a, 0.7);
    assert.equal(mid.v, 1); assert.ok(mid.sway < -0.2 && mid.sway > -0.4, `滑了七成，还差 ${mid.sway}`);
    let q = await now(p);
    assert.deepEqual([q.v, q.me], [1, from.me]);
    assert.ok(differ(leaning, await look(p)) > 0.1);

    // 一路滑过去，屋里的东西在画面上一步一步地挪，过一半那一下也不跳
    a = await clear(p, 0.9);
    await touch('touchStart', a.x, a.y);
    await touch('touchMove', a.x - START - 1, a.y);
    const steps = [], bed = () => p.evaluate(async () => { await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))); const o = G.Home.map.objects.find((n) => n.kind === 'bed'), at = G.HomeView.spot((o.x + o.w / 2) * 16, (o.y + o.h / 2) * 16); return [at.x, at.y]; });
    for (let i = 1; i <= 20; i++) { await touch('touchMove', a.x - START - 1 - FACE * 0.045 * i, a.y); steps.push(await bed()); }
    await p.waitForTimeout(160); await touch('touchEnd'); await upright(p);
    const hops = steps.slice(1).map((s, i) => Math.hypot(s[0] - steps[i][0], s[1] - steps[i][1])), usual = hops.slice().sort((m, n) => m - n)[hops.length >> 1];
    assert.ok(usual > 1 && Math.max(...hops) < usual * 4 + 6, `床在画面上跳了一下：${hops.map((n) => n.toFixed(0))}`);
    assert.deepEqual([(await now(p)).v, (await now(p)).me], [0, from.me], '往左滑，转回北墙');

    // 轻轻一甩，没滑到一半也转过去
    a = await clear(p, 0.6);
    await touch('touchStart', a.x, a.y);
    for (const k of [0.33, 0.67, 1]) await touch('touchMove', a.x + (START + FACE * 0.42) * k, a.y);      // 一步接一步，中间不歇：慢了就不算甩
    await touch('touchEnd');
    await upright(p);
    assert.equal((await now(p)).v, 1, '甩一下该转过去');

    // 竖着滑：还是看别处，屋子不转；两根手指一起拖也是看别处
    a = await clear(p, 0.6);
    await touch('touchStart', a.x, a.y);
    await glide(p, touch, a, { x: a.x + 14, y: a.y - 90 });
    q = await now(p);
    const roomy = await p.evaluate(() => { const b = G.Room.box(G.Home.map); return { x: b.w > G.Render.w, y: b.h > G.Render.h }; });
    assert.deepEqual([q.v, q.sway], [1, 0], '竖着滑，屋子不该转');
    if (roomy.y) assert.ok(q.away > 0.5, '竖着滑，该看到别处');
    await touch('touchEnd');
    await p.evaluate(() => G.Render.back()); await p.waitForFunction(() => G.Render.away() < 0.1);
    const was = await now(p), two = (d) => [[0, a.x - 30 + d, a.y], [1, a.x + 50 + d, a.y]];
    await fingers('touchStart', two(0).slice(0, 1)); await fingers('touchStart', two(0));
    for (let d = -10; d >= -80; d -= 10) { await fingers('touchMove', two(d)); await p.waitForTimeout(16); }
    q = await now(p);
    assert.deepEqual([q.v, q.sway], [1, 0], '两根手指拖，屋子不该转');
    if (roomy.x) assert.ok(Math.abs(q.cam.x - was.cam.x) > 8, '两根手指拖着，该看到别处');
    await fingers('touchEnd', []);
    // 滑到一半又落下一根手指：不转了，自己转正
    await touch('touchStart', a.x, a.y);
    await glide(p, touch, a, { x: a.x + START + FACE * 0.3, y: a.y });
    await fingers('touchStart', [[0, a.x + START + FACE * 0.3, a.y], [1, a.x + START + FACE * 0.3 - 60, a.y + 40]]);
    await upright(p);
    await fingers('touchEnd', []);
    assert.equal((await now(p)).v, 1);
    await p.evaluate(() => { G.Render.zoom(1); G.Render.back(); }); await p.waitForFunction(() => G.Render.away() < 0.1);

    // 左手推着摇杆走，右手照样滑着转
    const low = await clear(p, 0.2), right = await clear(p, 0.55), start = await now(p);
    await fingers('touchStart', [[0, low.x, low.y]]);
    await fingers('touchMove', [[0, low.x, low.y - 50]]);
    await fingers('touchStart', [[0, low.x, low.y - 50], [1, right.x, right.y]]);
    for (let i = 1; i <= 10; i++) { await fingers('touchMove', [[0, low.x, low.y - 50], [1, right.x + (START + FACE * 0.7) * i / 10, right.y]]); await p.waitForTimeout(20); }
    await p.waitForTimeout(160);
    q = await now(p);
    assert.equal(q.v, 2, '推着摇杆的时候也能转');
    assert.ok(Math.hypot(q.me[0] - start.me[0], q.me[1] - start.me[1]) > 0.5, '人该走着');
    await fingers('touchEnd', [[0, low.x, low.y - 50]]);
    await fingers('touchEnd', []);
    await upright(p);

    // 滑到一半弹出来一张面板：屋子自己转正
    a = await clear(p, 0.6);
    await touch('touchStart', a.x, a.y);
    await glide(p, touch, a, { x: a.x + START + FACE * 0.35, y: a.y });
    await p.evaluate(() => G.Panels.open('bag'));
    await upright(p);
    await touch('touchEnd');
    await p.evaluate(() => G.Panels.close());
    assert.equal((await now(p)).v, 2);

    // 鼠标：按住右键横着拖
    await p.mouse.move(a.x, a.y); await p.mouse.down({ button: 'right' });
    await p.mouse.move(a.x - 40, a.y, { steps: 4 }); await p.mouse.move(a.x - 40 - FACE * 0.7, a.y, { steps: 10 });
    await p.waitForTimeout(160); await p.mouse.up({ button: 'right' });
    await upright(p);
    assert.equal((await now(p)).v, 1, '右键往左拖，转到左手那面');
    // 说过一回就不再说
    await p.waitForFunction(() => !/横着/.test(document.querySelector('.toasts').textContent));
    await p.evaluate(() => { G.Home.leave(); G.Home.enter(); });
    await p.waitForTimeout(700);
    assert.doesNotMatch(await p.textContent('.toasts'), /横着/);
    // 摇杆关了的，一根手指按着是走路：头一回只说圆钮，不说能滑
    await p.evaluate(() => { G.state.settings.stick = 'off'; G.state.flags.slid = false; G.UI.refresh(); });
    await p.waitForFunction(() => /转着看/.test(document.querySelector('.toasts').textContent));
    assert.match(await p.textContent('.toasts'), /圆钮/); assert.doesNotMatch(await p.textContent('.toasts'), /横着/);
  }
  walking.indoors = true;

  /** 小屋 cot 级，打开布置。 */
  async function decorate(p, cot) {
    await calm(p, cot);
    await p.evaluate(() => { G.state.flags.slid = true; });
    await p.waitForFunction(() => !document.querySelector('.deco-in').hidden && G.HomeView.whirl);
    await p.tap('.deco-in');
    await p.waitForSelector('.deco');
    await settle(p);
  }
  /** 布置的时候，屋里一块空地在屏幕上哪里：离画面正中近的，册子没盖着。 */
  const bare = (p) => p.evaluate(() => {
    const r = G.Render, el = document.getElementById('world').getBoundingClientRect(), m = G.Home.map, book = document.querySelector('.deco-book').getBoundingClientRect(), out = [];
    for (let y = 4; y < m.h - 2; y++) for (let x = 2; x < m.w - 2; x++) {
      const at = { x: el.left + ((x + 0.5) * 16 - r.cam.x) * r.scale, y: el.top + ((y + 0.5) * 16 - r.cam.y) * r.scale }, e = document.elementFromPoint(at.x, at.y);
      if (at.x < 90 || at.x > innerWidth - 90 || !e || e.closest('.deco-ui') || (at.x > book.left && at.y > book.top) || G.Home.pick((x + 0.5) * 16, (y + 0.5) * 16, 10) || m.objects.some((o) => o.on === 'rug' && x + 1 > o.x && x < o.x + o.w && y + 1 > o.y && y < o.y + o.h)) continue;      // 毯子上不算空地，按住是挪它
      out.push([Math.hypot(at.x - innerWidth / 2, at.y - innerHeight / 2), at]);
    }
    return out.sort((a, b) => a[0] - b[0])[0][1];
  });

  /** 手里拿着一样，按圆钮转屋子：转到一半，旁边那面也不能在老地方再画一份；挂在隔墙上的跟着隔墙走。放下了又画出来。 */
  async function carrying(p, touch) {
    await p.evaluate(() => {
      const s = G.state, D = G.Decor; G.Home.face(0);
      for (const [id, x, y] of [['mat', 9, 9], ['part5', 14, 10]]) { D.give(s, id); D.put(s, id, x, y, 0); }
      D.give(s, 'tapestry'); D.put(s, 'tapestry', 2, 1, 0, 'd' + s.home.put.find((q) => q.no).no); G.Home.refresh();
      const real = G.Room.sprite; window.drawn = new Set();
      G.Room.sprite = (o, env) => { if (o.kind === 'furn' && o.i != null) window.drawn.add(o.id); return real(o, env); };
    });
    await upright(p); await p.waitForTimeout(400);
    for (const [id, k, more, other] of [['mat', 0.5, [], 'part5'], ['part5', 0.06, ['tapestry'], 'mat']]) {
      const at = await p.evaluate(([id, k]) => { const r = G.Render, el = document.getElementById('world').getBoundingClientRect(), o = G.Home.map.objects.find((q) => q.id === id); return { x: el.left + ((o.x + o.w * k) * 16 - r.cam.x) * r.scale, y: el.top + ((o.y + 0.5) * 16 - r.cam.y) * r.scale }; }, [id, k]);
      await touch('touchStart', at.x, at.y); await p.waitForTimeout(450); await glide(p, touch, at, { x: at.x - 40, y: at.y + 6 });
      const seen = await p.evaluate(async () => { window.drawn.clear(); G.Home.spin(1); while (G.Home.sway) await new Promise((ok) => requestAnimationFrame(ok)); return [...window.drawn]; });
      assert.ok(seen.includes(other), `别的该照样画：${seen}`);
      assert.deepEqual([id, ...more].filter((n) => seen.includes(n)), [], `${id} 拿在手里，老地方又画了一份`);
      await touch('touchEnd'); await p.waitForTimeout(400);
      assert.ok(await p.evaluate(async (all) => { window.drawn.clear(); G.Home.face(0); while (G.Home.sway) await new Promise((ok) => requestAnimationFrame(ok)); return all.every((n) => window.drawn.has(n)); }, [id, ...more]), '放下了该照样画');
      await p.waitForTimeout(200);
    }
    await p.evaluate(() => G.Home.face(1)); await upright(p);
  }

  async function arranging({ p, touch, fingers }) {
    await decorate(p);
    const stuff = () => p.evaluate(() => JSON.stringify([G.state.home.put, G.state.home.fix])), before = await stuff(), wall = () => p.textContent('.deco-view b');
    // 空地上横着滑：转过去，什么都没挪；墙的名字也跟着换
    let a = await bare(p);
    assert.match(await wall(), /北墙/); assert.match(await p.textContent('.deco-bar'), /横着滑/, '条子上写着能滑');
    await swipe(p, touch, a, 0.35); assert.equal((await now(p)).v, 0);
    a = await bare(p);
    await swipe(p, touch, { x: Math.min(a.x, WIDE - FACE * 0.7 - 30), y: a.y }, 0.7);
    assert.equal((await now(p)).v, 1); assert.match(await wall(), /东墙/); assert.equal(await stuff(), before);
    // 竖着滑不转；捏近了再横着拖，是挪着看
    a = await bare(p);
    await touch('touchStart', a.x, a.y); await glide(p, touch, a, { x: a.x + 8, y: a.y + 60 }); await touch('touchEnd');
    assert.deepEqual([(await now(p)).v, (await now(p)).sway], [1, 0]);
    await p.waitForTimeout(400);
    a = await bare(p);
    const two = (d) => [[0, a.x - d, a.y], [1, a.x + d, a.y]];
    await fingers('touchStart', two(24).slice(0, 1)); await fingers('touchStart', two(24));
    for (let d = 32; d <= 72; d += 8) { await fingers('touchMove', two(d)); await p.waitForTimeout(16); }
    await fingers('touchEnd', []);
    await p.waitForTimeout(400);
    assert.ok(await p.evaluate(() => G.Render.pad.k > 1.5), '该凑近了');
    assert.match(await p.textContent('.deco-bar'), /拖着看别处/);
    const cam = (await now(p)).cam;
    a = await bare(p);
    await touch('touchStart', a.x, a.y); await glide(p, touch, a, { x: a.x - 70, y: a.y }); await p.waitForTimeout(160);
    const q = await now(p);
    assert.deepEqual([q.v, q.sway], [1, 0], '凑近了是拖着看，不转');
    assert.ok(Math.abs(q.cam.x - cam.x) > 8, '凑近了，拖着能看别处');
    await touch('touchEnd');
    assert.equal(await stuff(), before);
    // 退回去看整间，滑到一半关掉布置（平板接着键盘，按 Esc）：转正，不留着
    await p.evaluate(() => G.Render.near(1, innerWidth / 2, innerHeight / 2)); await p.waitForTimeout(100);
    await carrying(p, touch);
    a = await bare(p);
    await touch('touchStart', a.x, a.y); await glide(p, touch, a, { x: a.x - START - FACE * 0.4, y: a.y });
    assert.ok((await now(p)).sway < -0.3, '正斜着');
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => !document.querySelector('.deco'));
    await upright(p); await touch('touchEnd');
    assert.deepEqual([(await now(p)).v, (await now(p)).sway], [1, 0]);
  }
  arranging.indoors = true;

  /** 房子大了，隔成几间：布置的时候自己凑近了一间，空地上横着滑照样转，转过去还看着那一间；自己挪开了看，才是拖着看别处。 */
  async function wings({ p, touch }) {
    await decorate(p, 5);
    const pad = () => p.evaluate(() => ({ k: G.Render.pad.k, on: G.Render.pad.on && G.Render.pad.on.id })), hint = () => p.textContent('.deco-bar');
    const first = await pad();
    assert.ok(first.k > 1 && first.on, `该凑近了一间：${JSON.stringify(first)}`); assert.match(await hint(), /横着滑/);
    for (const v of [1, 2, 3, 0]) {
      let a = await bare(p); a = { x: Math.min(a.x, WIDE - FACE * 0.7 - 30), y: a.y };
      const mid = await swipe(p, touch, a, 0.7);
      assert.deepEqual([mid.v, (await now(p)).v, (await pad()).on], [v, v, first.on], '横着滑，转过去一面，看的还是这一间');
    }
    // 竖着拖开了：接着横着拖，也是看别处；点一下那间的名字，又能滑着转
    let a = await bare(p);
    await touch('touchStart', a.x, a.y); await glide(p, touch, a, { x: a.x + 6, y: a.y + 70 }); await touch('touchEnd');
    assert.equal((await pad()).on, null); await p.waitForTimeout(400); assert.match(await hint(), /拖着看别处/);
    a = await bare(p); await swipe(p, touch, a, 0.4); assert.equal((await now(p)).v, 0);
    await p.waitForTimeout(400);                                 // 刚拖完那一下，紧跟着的点不算
    await p.tap(`.deco-rooms [data-id="${first.on}"]`); await p.waitForTimeout(400); assert.match(await hint(), /横着滑/);
    a = await bare(p); await swipe(p, touch, { x: Math.max(a.x, FACE * 0.7 + 30), y: a.y }, -0.7);
    assert.equal((await now(p)).v, 3);
    await p.tap('.deco-done');
  }
  wings.indoors = true;

  /** 转到一半的画、院子的画晚一步才到（网慢，或者没下载下来）：照样转得过去，只是没有当中那一段。 */
  async function plain({ p }) {
    await calm(p);
    for (const gone of ['plot', 'whirl']) {
      await p.evaluate((what) => {
        const s = G.state, home = what === 'plot' ? G.Room : G.HomeView;
        G.Home.leave(); s.buildings.cottage = 5; s.flags.in_wing = s.flags.in_yard = true; s.home.view = 0;
        window.kept = home[what]; delete home[what];
        G.Home.enter();
      }, gone);
      for (const v of [1, 2]) {
        await p.evaluate(() => G.Home.spin(1));
        await upright(p);
        assert.equal((await now(p)).v, v);
      }
      await p.evaluate((what) => { (what === 'plot' ? G.Room : G.HomeView)[what] = window.kept; }, gone);
    }
  }
  plain.indoors = true;

  return { '手指滑着转屋子': walking, '布置的时候滑着转': arranging, '几间屋的房子，布置的时候也滑着转': wings, '转的画没下到，滑着转也不坏': plain };
};
