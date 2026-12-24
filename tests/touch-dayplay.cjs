'use strict';
// 新鲜事里的七个小游戏：真用手指点、拖、按，看应不应手；玩完、半路不玩都回得了话。
module.exports = ({ assert }) => {
  const job = (p) => p.evaluate(() => { const j = G.DayPlayUI.current(); return j && { phase: j.phase, g: JSON.parse(JSON.stringify(Object.assign({}, j.g, { then: null }))) }; });
  const enter = async (p, id, opts) => {
    await p.evaluate(([game, o]) => { window.R = null; G.DayPlayUI.open(game, o, (r) => { window.R = r; }); }, [id, opts || {}]);
    assert.equal((await job(p)).phase, 'intro', id);
    await p.waitForTimeout(250);
    await p.tap('.dp [data-a=go]');
    assert.equal((await job(p)).phase, 'play', id);
  };
  /** 画面上的一点在屏幕上哪里。 */
  const at = (p, x, y) => p.evaluate(([a, b]) => { const r = G.DayPlayUI.current().cv.getBoundingClientRect(); return { x: r.left + (r.width * a) / 150, y: r.top + (r.height * b) / 104 }; }, [x, y]);
  /** 剩下的交给会玩的人，一口气玩完，看完成绩点「好了」。 */
  const rest = async (p, id) => {
    await p.evaluate(() => { const j = G.DayPlayUI.current(); for (let i = 0; i < 9000 && !j.g.done; i++) { G.DayPlay.auto(j.g, 1 / 60); G.DayPlay.tick(j.g, 1 / 60); } });
    await p.waitForFunction(() => { const j = G.DayPlayUI.current(); return j.phase === 'done' && j.doneT > 0.46; });
    assert.ok((await p.textContent('.dp .wok-tip')).length > 6, id);
    await p.tap('.dp .wok-foot .go');
    assert.equal(await p.evaluate(() => G.Panels.isOpen() || G.Sim.paused), false, id + '：关掉以后世界接着走');
    return p.evaluate(() => window.R);
  };

  async function brain({ p }) {
    await enter(p, 'couplet');
    for (let n = 0; n < 4; n++) {
      const i = await p.evaluate(() => { const g = G.DayPlayUI.current().g; return g.cards.findIndex((k) => !k.used && k.text === g.down[g.i]); });
      await p.tap(`.dp-card[data-i="${i}"]`);
      await p.waitForFunction((k) => { const g = G.DayPlayUI.current().g; return g.i === k && !(g.rest > 0); }, n + 1);
    }
    await p.tap('.dp-cards.wide .dp-card');
    await p.waitForFunction(() => { const j = G.DayPlayUI.current(); return j.phase === 'done' && j.doneT > 0.46; });
    await p.tap('.dp .wok-foot .go');
    assert.deepEqual(await p.evaluate(() => [window.R.grade, typeof G.state.days.pick.couplet]), [2, 'number']);

    await enter(p, 'critic');
    let g = (await job(p)).g;
    const wrong = [0, 1, 2, 3].find((i) => i !== g.who), seat = async (i) => { const q = await at(p, 20 + i * 36.7, 55); await p.touchscreen.tap(q.x, q.y); };
    await seat(wrong);
    assert.equal((await job(p)).g.wrong, 1);
    assert.equal(await p.locator('.dp-clues li.off').count(), 1, '指出是哪一条对不上');
    await p.waitForTimeout(700);
    await seat(g.who);
    await p.waitForFunction(() => { const j = G.DayPlayUI.current(); return j.phase === 'done' && j.doneT > 0.46; });
    await p.tap('.dp .wok-foot .go');
    assert.equal((await p.evaluate(() => window.R)).grade, 1);

    await enter(p, 'taste');
    g = (await job(p)).g;
    await p.tap(`.dp-who [data-i="${g.bowls[0].options.indexOf(g.bowls[0].who)}"]`);
    assert.equal((await job(p)).g.score, 1);
    assert.ok((await rest(p, 'taste')).grade > 0);
  }

  async function hands({ p, touch }) {
    await enter(p, 'egg');
    await p.evaluate(() => { const g = G.DayPlayUI.current().g; g.a = g.v = 0; g.gust = 99; });
    await p.tap('.dp [data-n="1"]');
    assert.ok((await job(p)).g.v < 0, '托右边，往左去');
    await p.waitForTimeout(200);
    await p.evaluate(() => { const g = G.DayPlayUI.current().g; g.a = g.v = 0; });
    const left = await at(p, 30, 60);
    await p.touchscreen.tap(left.x, left.y);
    assert.ok((await job(p)).g.v > 0, '点画面左半边，也是托左边');
    assert.ok((await rest(p, 'egg')).grade > 0);

    await enter(p, 'scale');
    const x = (await job(p)).g.x, a = await at(p, x, 45), b = await at(p, x + 24, 60);
    await touch('touchStart', a.x, a.y);
    for (let i = 1; i <= 6; i++) await touch('touchMove', a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6);
    await p.waitForTimeout(80);                          // 末一下挪动要等下一帧才送到
    assert.ok(Math.abs((await job(p)).g.x - (x + 24)) < 1.5, '砣跟着手指走');
    await touch('touchEnd');
    assert.ok((await rest(p, 'scale')).grade > 0);

    await enter(p, 'snow');
    const s = await at(p, 100, 50);
    await p.touchscreen.tap(s.x, s.y);
    const ball = (await job(p)).g.balls[0];
    assert.ok(Math.abs(ball.x1 - 100) < 2 && Math.abs(ball.y1 - 50) < 2, '点哪儿扔哪儿');
    assert.ok((await rest(p, 'snow')).grade > 0);

    await enter(p, 'brew');
    for (let n = 0; n < 3; n++) {
      const i = await p.evaluate(() => { const g = G.DayPlayUI.current().g; return g.baskets.indexOf(g.clues[g.i].id); });
      await p.tap(`.dp-good[data-i="${i}"]`);
      await p.waitForFunction((k) => { const g = G.DayPlayUI.current().g; return g.i === k || g.stage === 'fire'; }, n + 1);
    }
    await p.waitForFunction(() => G.DayPlayUI.current().g.stage === 'fire');
    const f = await at(p, 75, 80);
    await touch('touchStart', f.x, f.y);
    assert.equal((await job(p)).g.hold, true);
    await touch('touchEnd');
    assert.equal((await job(p)).g.hold, false);
    assert.ok((await rest(p, 'brew')).grade > 0);
  }

  /** 半路不玩了：点叉关得掉，回话是没成；没成的那一局能马上再来。 */
  async function quit({ p }) {
    await enter(p, 'snow');
    await p.tap('.dp-sheet .x');
    assert.deepEqual(await p.evaluate(() => [window.R, G.Panels.isOpen(), G.Sim.paused]), [{ grade: 0, score: 0 }, false, false]);
    await enter(p, 'egg');
    await p.evaluate(() => { const g = G.DayPlayUI.current().g; for (let i = 0; i < 4000 && !g.done; i++) G.DayPlay.tick(g, 1 / 60); });
    await p.waitForFunction(() => G.DayPlayUI.current().phase === 'done');
    assert.equal(await p.textContent('.dp .wok-grade'), '没成');
    await p.waitForFunction(() => G.DayPlayUI.current().doneT > 0.46);          // 防误触看的是游戏里的钟，机器忙的时候它走得慢
    await p.tap('.dp .wok-foot .go');
    assert.deepEqual(await p.evaluate(() => { const j = G.DayPlayUI.current(); return [j.phase, j.g.ease]; }), ['play', 1], '再来一局，松快一档');
    // 每一样的字都没跑出窗口，按钮都点得到
    await p.evaluate(() => G.Panels.current() && (G.DayPlayUI.current().quit = true, G.Panels.close()));
    for (const id of await p.evaluate(() => G.DayPlay.IDS)) {
      await enter(p, id);
      const bad = await p.evaluate(() => {
        const sheet = document.querySelector('.dp-sheet').getBoundingClientRect(), out = [];
        if (sheet.left < 0 || sheet.right > innerWidth || sheet.top < 0 || sheet.bottom > innerHeight) out.push('窗口出了屏幕');
        for (const b of document.querySelectorAll('.dp button')) { const r = b.getBoundingClientRect(); if (r.height < 40 || r.width < 40) out.push(`按钮太小 ${b.textContent}`); if (b.scrollWidth > b.clientWidth + 1 || r.right > sheet.right || r.left < sheet.left) out.push(`字出了按钮 ${b.textContent}`); }
        const t = document.querySelector('.dp .wok-tip').getBoundingClientRect();
        if (t.bottom > sheet.bottom) out.push('说明出了窗口');
        return out;
      });
      assert.deepEqual(bad, [], id);
      await p.tap('.dp-sheet .x');
    }
  }
  return { '小游戏：动脑筋': brain, '小游戏：靠手快': hands, '小游戏：不玩了': quit };
};
