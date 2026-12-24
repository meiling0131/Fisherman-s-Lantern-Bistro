'use strict';
// 顶栏：钱攒到七位数、仓库上千，星星和设置也还在右上角，谁也不压谁、不出屏幕。由 tests/touch.cjs 带起来跑：node tests/touch.cjs 顶栏
module.exports = ({ assert }) => {
  const SIZES = [[320, 568], [360, 740], [390, 844], [600, 960], [640, 360], [667, 375], [740, 360], [844, 390], [768, 1024], [820, 1180], [912, 1368], [1024, 768], [1080, 810], [1133, 744], [1180, 710]];
  async function topbar({ p }) {
    await p.evaluate(() => {
      const s = G.state;
      Object.assign(s, { day: 24, coins: 2537000, wood: 1998, stone: 1998, clock: 12.6, lots: 3 });
      s.tale.from = 1; s.flags.told = 99;
      for (const id of ['storage', 'storage2', 'storage3']) s.buildings[id] = 5;
      s.inv = { carp: 1040 };
      G.UI.refresh();
    });
    for (const [width, height] of SIZES) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(260);
      const bad = await p.evaluate(() => {
        const out = [], box = (q) => { const e = document.querySelector('.top ' + q), r = e && e.getBoundingClientRect(); return r && r.width ? { q, l: r.left, t: r.top, r: r.right, b: r.bottom } : null; };
        const all = ['.time', '.stars', '.gear', '.coin', '.wood', '.stone', '.fish', '.door-chip', '.lots'].map(box).filter(Boolean), at = (q) => all.find((x) => x.q === q);
        for (const a of all) if (a.l < 0 || a.r > innerWidth + 0.5) out.push(`${a.q} 出了屏幕`);
        for (const [i, a] of all.entries()) for (const c of all.slice(i + 1)) if (Math.min(a.r, c.r) - Math.max(a.l, c.l) > 1 && Math.min(a.b, c.b) - Math.max(a.t, c.t) > 1) out.push(`${a.q} 压住 ${c.q}`);
        if (Math.abs(at('.gear').t - at('.time').t) > 3 || at('.gear').r < innerWidth - 24) out.push('设置不在右上角');
        if (Math.abs(at('.stars').t - at('.time').t) > 3 || at('.stars').r > at('.gear').l) out.push('星星不挨着设置');
        const rows = new Set(['.coin', '.wood', '.stone', '.fish'].map((q) => Math.round(at(q).t)));
        if (rows.size > 1 && innerWidth >= 360) out.push('钱和料断成两行');
        return out;
      });
      assert.deepEqual(bad, [], `${width}x${height}`);
    }
  }
  /** 任务条和指路条：放得下就在一行，放不下分两行。做完了等着领奖的、指路的话最长的时候，任务的字也最多折三行，不会一字一行。 */
  async function mission({ p }) {
    await p.evaluate(() => { const s = G.state; Object.assign(s, { day: 12, clock: 10, draws: 99, lots: 0 }); s.daily.event.st = 'off'; s.flags.told = 99; });
    for (const [width, height] of SIZES) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(160);
      const bad = await p.evaluate(() => {
        const { guide } = G.Sim, { now } = G.Quests, long = (l) => [...new Set(l)].sort((a, b) => b.length - a.length).slice(0, 3), out = [];
        const says = long(G.Town.IDS.flatMap((id) => { const t = G.TOWNS[id], { slopes, wild, mount } = t.out; return [`找${t.master.name}学菜`, ...t.folk.map((f) => `找${f.name}`), ...slopes.map((q) => `${q.name} · 滑一趟`), ...(mount && mount.boat ? wild.map((q) => `坐${mount.name} · 摘${G.Outing.name(q.item)}`) : [])]; }));
        const jobs = long(G.QUESTS.map((q) => q.text)).map((text) => G.QUESTS.find((q) => q.text === text));
        const brief = G.QUESTS.reduce((a, b) => (b.text.length < a.text.length ? b : a));
        for (const label of ['回村', ...says]) for (const def of label === '回村' ? [brief] : jobs) for (const done of [true, false]) {
          G.Sim.guide = () => ({ x: G.player.x + 190, y: G.player.y + 90, label });
          G.Quests.now = () => ({ def, cur: done ? def.goal : 0, goal: def.goal, done });
          G.UI.refresh();
          const [text, quest, route] = ['.q-text', '.quest', '.route'].map((q) => document.querySelector('.mission ' + q)), a = quest.getBoundingClientRect(), b = route.getBoundingClientRect();
          const lines = Math.round(text.getBoundingClientRect().height / parseFloat(getComputedStyle(text).lineHeight));
          if (label === '回村' && (lines > 1 || Math.abs(a.top - b.top) > 3 || a.width > 210)) out.push(`「${def.text}」和「回村」放得下，却没在一行里挨着`);
          if (lines > 3) out.push(`「${def.text}」和「${label}」挤在一起，折成 ${lines} 行`);
          if (Math.max(a.right, b.right) > innerWidth) out.push(`「${label}」出了屏幕`);
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(`「${label}」压住任务条`);
        }
        Object.assign(G.Sim, { guide }); Object.assign(G.Quests, { now }); G.UI.refresh();
        return out;
      });
      assert.deepEqual(bad, [], `${width}x${height}`);
    }
  }
  return { '顶栏': topbar, '任务条': mission };
};
