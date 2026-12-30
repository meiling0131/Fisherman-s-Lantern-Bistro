'use strict';
// 登录账号以后：标题页的牌子、顶栏的钮、账号面板。登录只有带着 dist/firebase-bridge.js 的地方才有，这儿用一份假的顶上，不联网。
// 由 tests/touch.cjs 带起来跑：node tests/touch.cjs 账号
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

const PAGE = pathToFileURL(resolve(__dirname, '../index.html')).href, KEY = 'yuhuo-xiaoguan.save.v1';

/** 假的云端，和 src/firebase-client.js 交给游戏的那几样同名。CLOUD.hold 是网慢，传着的先压着；CLOUD.fail 是传不上去。 */
function bridge() {
  const C = (window.CLOUD = { save: null, updates: 0, hold: null, fail: false, profile: { displayName: '阿梅', bistroName: '渔火小馆', bio: '', createdAtMs: 1.7e12 } });
  let auth = null;
  window.LanternCloud = {
    isEmbedded: () => false, getStandaloneUrl: () => 'https://x/',
    onAuthChange: (cb) => { auth = cb; cb(null); return () => {}; },
    signIn: async () => { const u = { uid: 'u1', displayName: '阿梅', email: '', photoURL: '' }; auth(u); return u; },
    signOut: async () => auth(null),
    getSaveRef: () => ({
      onSnapshot: (next) => { next({ exists: !!C.save, data: () => C.save, metadata: {} }); return () => {}; },
      set: async (body) => { if (C.hold) await C.hold; if (C.fail) throw Object.assign(new Error('断了'), { code: 'unavailable' }); C.save = body; },
    }),
    ensureProfile: async () => ({ ...C.profile }),
    subscribeProfile: (uid, cb) => { C.push = () => cb({ ...C.profile }); C.push(); return () => {}; },
    updateProfile: async (uid, f) => { C.updates++; await new Promise((r) => setTimeout(r, 60)); Object.assign(C.profile, f); C.push(); },
    syncStats: async () => {}, listSlots: async () => ({}), saveSlot: async (uid, id, s) => ({ slotId: id, ...s }), deleteSlot: async () => {},
  };
  window.dispatchEvent(new Event('lantern-cloud-ready'));
}

module.exports = ({ assert, WIDE, TALL, layout }) => {
  const PHONE = { viewport: { width: WIDE, height: TALL }, isMobile: true, hasTouch: true };
  /** 开一页停在标题页，存着玩到第 36 天的进度（played 是假的就什么也没存）。cloud 是那儿有登录。 */
  async function title(p, cloud, played = true) {
    const raw = await p.evaluate(() => { const s = G.newState(); Object.assign(s, { day: 36, clock: 15, coins: 960000, draws: 99, news: 99, daily: G.newDaily(36) }); s.tale.from = 1; s.tale.read = 9; s.flags.told = 99; s.quest.index = 27; return G.serialize(s); });
    const ctx = await p.context().browser().newContext(PHONE), q = await ctx.newPage();
    q.errors = [];
    q.on('pageerror', (e) => q.errors.push(e.message));
    q.setDefaultTimeout(8000);
    await ctx.route(/^https:/, (r) => r.abort());
    await q.goto(PAGE);
    await q.evaluate(([k, t]) => { localStorage.clear(); if (t) localStorage.setItem(k, t); }, [KEY, played && raw]);
    if (cloud) await ctx.addInitScript(bridge);
    await q.reload();
    await q.waitForSelector('[data-a=start]');
    return q;
  }
  const done = async (q) => { assert.deepEqual(q.errors, []); await q.context().close(); };
  /** 标题页上看得见的都在屏幕里、互不压着，要点的够手指点。 */
  const tidy = (q) => q.evaluate(() => {
    const bad = [], all = [...document.querySelectorAll('.title-page h1, .title-page .tag, .title-page .foot, .title-page [data-a]')].map((e) => [e.textContent.trim().slice(0, 8), e.getBoundingClientRect(), e.dataset.a]);
    all.forEach(([n, r, act], i) => {
      if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(n + ' 出了屏幕');
      if (act && r.height < 43.5) bad.push(`${n} 太矮 ${r.height}`);
      for (const [m, o] of all.slice(i + 1)) if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 1 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 1) bad.push(`${n} 压住 ${m}`);
    });
    return bad;
  });
  /** 账号面板里说的那句话，得真看得见：在屏幕里，也没有别的压在上头。 */
  const seen = (q) => q.evaluate(() => { const e = document.querySelector('.acct-say'), r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) ? e.textContent : `看不见：${e.textContent}`; });
  const pill = (q, word) => q.waitForSelector(`.title-page .ta-pill:has-text("${word}")`);

  /** 标题页：登录了当场就传，传到了才说同步好了；起多长的招牌名，都不把「继续游戏」挤出去；没有登录的地方不留空，也不叫人去登录。 */
  async function front({ p }) {
    const q = await title(p, true);
    await q.evaluate(() => { CLOUD.hold = new Promise((r) => { CLOUD.go = r; }); });
    await q.tap('.title-page [data-a=account-signin]');
    await pill(q, '正在同步');
    await q.evaluate(() => CLOUD.go());
    await pill(q, '云端已同步');
    assert.deepEqual(await q.evaluate(() => [CLOUD.save.day, G.UI.titleShown()]), [36, true], '牌子说同步好了，云里就得有');
    assert.deepEqual(await tidy(q), []);
    for (const name of ['海', '灯火阑珊处小馆', '一二三四五六七八九十'.repeat(4), "The Fisherman's Lantern Bistro and Teas"]) {
      await q.evaluate((n) => { CLOUD.profile.bistroName = n; CLOUD.push(); }, name);
      assert.equal(await q.textContent('.title-page h1'), name);
      assert.deepEqual(await tidy(q), [], `招牌名「${name}」`);
    }
    await q.tap('.title-page [data-a=carry]');
    assert.match(await q.textContent('.sheet'), /跟着你的账号走/);
    await q.evaluate(() => G.Panels.close());
    const mine = await q.evaluate(() => CLOUD.save);
    await q.tap('.title-page [data-a=start]');
    await q.waitForFunction(() => !G.UI.titleShown() && G.state.day === 36);
    await done(q);

    const n = await title(p, true, false);      // 换台新设备：登录了，问一声就接着玩
    await n.evaluate((s) => { CLOUD.save = s; }, mine);
    assert.deepEqual(await tidy(n), []);
    await n.evaluate(() => G.Panels.open('account'));      // 从账号面板里登录的，问话要压在面板上头，面板跟着收起来
    await n.tap('.acct-sheet [data-a=signin]');
    await n.waitForSelector('[role=alertdialog]:has-text("找到云端存档")');
    assert.match(await n.textContent('[role=alertdialog]'), /第 36 天/);
    await n.tap('[role=alertdialog] [data-a=yes]');
    await n.waitForFunction(() => !G.UI.titleShown() && G.state.day === 36 && G.state.coins === 960000 && !G.Panels.isOpen());
    await done(n);

    // 登录窗被拦了：标题页上没有提示条，得打开面板说清楚，指条路
    const b = await title(p, true);
    await b.evaluate(() => { LanternCloud.signIn = () => Promise.reject(Object.assign(new Error('x'), { code: 'auth/popup-blocked' })); });
    await b.tap('.title-page [data-a=account-signin]');
    await b.waitForSelector('.acct-sheet .acct-browser-link');
    assert.match(await seen(b), /拦截/);
    await done(b);

    const r = await title(p, false);
    assert.equal(await r.evaluate(() => document.querySelector('.title-acct-slot').getBoundingClientRect().height), 0, '没有登录的地方，别空出一块');
    await r.tap('.title-page [data-a=carry]');
    const text = await r.textContent('.sheet');
    assert.doesNotMatch(text, /登录|Google/, '这儿登录不了，别叫人去登录');
    assert.match(text, /添加到桌面的那个、别的设备，都各存各的/);
    await done(r);
  }

  /** 账号面板：打到一半的字，后台存了一回、传到了、档案动了，都不冲掉；正按着的钮松手还是它；连点只存一回。 */
  async function typing({ p, touch }) {
    await p.evaluate(bridge);
    await p.evaluate(async () => { G.CloudSync.EVENT_GAP = G.CloudSync.AUTO_GAP = 0; G.state.coins += 7; G.Save.now('manual'); await G.Account.signIn(); G.Panels.open('account'); });
    await p.waitForFunction(() => CLOUD.save && G.Account.state.slotsLoaded);
    await p.tap('.acct-sheet [data-a=tab][data-id=profile]');
    const box = '.acct-sheet input[name=bistroName]', bio = '.acct-sheet textarea[name=bio]';
    await p.fill(bio, '海风吹过');
    await p.fill(box, '半个名');
    /** 后台的动静：自动存了一回，传到了，档案那边也报了一声。 */
    const stir = () => p.evaluate(async () => { G.state.coins += 9; G.Save.now('auto'); CLOUD.push(); await new Promise((r) => setTimeout(r, 60)); });
    await p.evaluate((s) => { const e = document.querySelector(s); window.BOX = e; e.setSelectionRange(1, 1); }, box);
    const coins = await p.evaluate(() => CLOUD.save.coins);
    await stir();
    assert.equal(await p.evaluate(() => CLOUD.save.coins), coins + 9, '后台没有真的存过');
    assert.deepEqual(await p.evaluate((s) => [BOX.isConnected, document.activeElement === BOX, BOX.value, BOX.selectionStart, document.querySelector(s).value], bio), [true, true, '半个名', 1, '海风吹过']);
    // 云端怎么样了，那一行照样跟着变
    await p.evaluate(() => { CLOUD.fail = true; G.CloudSync.RETRY_GAP = 0; });
    await stir(); await stir();
    await p.waitForFunction(() => /连不上/.test(document.querySelector('.acct-sync-text').textContent));
    assert.equal(await p.inputValue(box), '半个名');
    await p.evaluate(() => { CLOUD.fail = false; });
    // 按着「立即同步」的时候后台动了一下，松手照样算
    const sync = p.locator('.acct-sync-bar [data-a=sync-now]');
    await sync.scrollIntoViewIfNeeded();
    const at = await sync.boundingBox();
    await touch('touchStart', at.x + at.width / 2, at.y + at.height / 2);
    await stir();
    await touch('touchEnd');
    await p.waitForFunction(() => document.querySelector('.acct-say').textContent);
    assert.match(await seen(p), /^(存好了，正在传到云端|云端已经是最新的了)$/);
    await p.waitForFunction(() => /已同步/.test(document.querySelector('.acct-sync-text').textContent));
    // 连点两下保存，只存一回；存好了，牌子和名字都换过来
    await p.evaluate(() => { const b = document.querySelector('.acct-sheet [data-a=save-profile]'); b.click(); b.click(); });
    await p.waitForFunction(() => /半个名/.test(document.querySelector('.acct-card-name').textContent) && !document.querySelector('.acct-sheet [data-a=save-profile]').disabled);
    assert.deepEqual(await p.evaluate(() => [CLOUD.updates, CLOUD.profile.bistroName, CLOUD.profile.bio]), [1, '半个名', '海风吹过']);
    assert.match(await seen(p), /保存到云端/, '保存的钮在最底下，话也得跟着看得见');
    // 名字起到最长，面板的抬头也不走样
    await p.evaluate(() => { Object.assign(CLOUD.profile, { bistroName: '一二三四五六七八九十'.repeat(4), displayName: '甲乙丙丁戊己庚辛壬癸'.repeat(4), bio: '点一盏渔火等一个人回来'.repeat(12) }); CLOUD.push(); });
    const wide = await p.evaluate(() => { const s = document.querySelector('.acct-sheet'), b = s.querySelector('.body'), x = s.querySelector('.x').getBoundingClientRect(), r = s.getBoundingClientRect(); return [b.scrollWidth - b.clientWidth <= 1, x.right <= r.right && x.left >= r.left && x.top >= r.top, s.querySelector('.head').getBoundingClientRect().height]; });
    assert.deepEqual(wide.slice(0, 2), [true, true], '撑出了面板');
    assert.ok(wide[2] < 76, `抬头 ${wide[2]} 高`);
  }

  /** 顶栏：账号钮不停地换新的，按下去和松手就不是同一个，点不开；手机上让给别的，不挤成两行。 */
  async function chip({ p, touch }) {
    await p.evaluate(() => { Object.assign(G.state, { day: 136, coins: 9612345, wood: 888, stone: 888 }); G.UI.refresh(); });      // 玩久了的样子：几个数都长
    await p.waitForTimeout(400);
    const high = () => p.evaluate(() => Math.round(document.querySelector('.top').getBoundingClientRect().height)), before = await high();
    await p.evaluate(bridge);
    await p.evaluate(async () => { CLOUD.profile.displayName = '一二三四五六七八九十'; await G.Account.signIn(); });
    await p.waitForTimeout(400);
    assert.equal(await high(), before, '登录以后顶栏变高了，底下的都跟着往下挪');
    assert.deepEqual((await p.evaluate(layout)).bad, []);
    assert.ok(await p.evaluate(() => document.querySelector('.gear').classList.contains('signed-in')));
    const made = await p.evaluate(async () => { let n = 0; const o = new MutationObserver((l) => { n += l.length; }); o.observe(document.querySelector('.chip.acct'), { childList: true, subtree: true }); await new Promise((r) => setTimeout(r, 900)); o.disconnect(); return n; });
    assert.equal(made, 0, '没变就别重做');
    const el = p.locator('.chip.acct');
    if (!await el.isVisible()) { assert.ok(WIDE < 560 || TALL <= 520, '平板上该看得见'); return; }
    const at = await el.boundingBox();
    await touch('touchStart', at.x + 12, at.y + at.height / 2);
    await p.waitForTimeout(450);
    await touch('touchEnd');
    await p.waitForFunction(() => G.Panels.current() === 'account');
  }

  return { '账号：标题页': front, '账号：正打着字': typing, '账号：顶栏': chip };
};
