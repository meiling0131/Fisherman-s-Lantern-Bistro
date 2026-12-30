'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { join } = require('node:path');

const accountCode = new Function(
  'globalThis',
  'window',
  'document',
  fs.readFileSync(join(__dirname, '../js/ui/account.js'), 'utf8')
);

const settle = () => new Promise((r) => setImmediate(r));

function createEnv() {
  const busHandlers = {};
  const toasts = [];
  const confirms = [];
  const connected = [];
  let disconnectedCount = 0;
  let forceSyncCount = 0;
  let panelDefs = {};
  let activePanel = null;
  let redraws = 0;
  let titleSynced = 0;
  let refreshed = 0;
  let authCb = null;
  let profileCb = null;
  let profileUnsubCount = 0;

  const store = {
    profile: null,
    slots: {},
    saveRefCalls: 0,
    statsUpdates: [],
    profileUpdates: [],
    signInCalls: [],
    signOutCalls: 0,
  };

  const G = {
    SAVE_VERSION: 1,
    DISH_ORDER: ['a', 'b', 'c', 'd'],
    state: {
      day: 6,
      coins: 420,
      buildings: { restaurant: 2 },
      stats: { totalEarned: 1500, served: 38, cooked: { a: 5, b: 3 } },
      known: { a: 1, b: 1, c: 1, d: 1 },
      cat: { home: true },
      cats: [{ id: 1 }],
      branch: { sand: 4, snow: 0 },
      savedAt: 123456,
    },
    Year: { term: () => '立春' },
    stars: () => 4,
    isBlank: (s) => s.day === 1 && s.coins === 30,
    serialize: (s) => JSON.stringify(s),
    deserialize: (raw) => {
      try { return JSON.parse(raw); } catch { return null; }
    },
    Sim: {
      snapshot: () => Object.assign(structuredClone(G.state), { savedAt: 999999 }),
    },
    bus: {
      on: (evt, fn) => { (busHandlers[evt] = busHandlers[evt] || []).push(fn); },
      emit: (evt, payload) => { for (const fn of busHandlers[evt] || []) fn(payload); },
    },
    Panels: {
      cur: null,
      define: (name, def) => { panelDefs[name] = def; },
      current: () => activePanel,
      open: (name) => { activePanel = name; G.Panels.cur = { name, tab: null, body: null }; },
      close: () => { activePanel = null; G.Panels.cur = null; },
      redraw: () => { redraws++; },
      freshen: () => { redraws++; },
      confirm: (opts) => { confirms.push(opts); },
      tile: (k, v) => `<div class="tile">${k}:${v}</div>`,
    },
    UI: {
      ico: (name) => `<ico:${name}>`,
      esc: (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
      toast: (text, kind) => { toasts.push({ text, kind }); },
      syncTitleAccount: () => { titleSynced++; },
      refresh: () => { refreshed++; },
      titleShown: () => G.title,
    },
    Save: {
      status: { local: 'ok', cloud: 'off' },
      same: true,
      synced: () => G.Save.status.cloud === 'ok' && G.Save.same,
      fate: () => '收进留底',
      describe: () => ({ local: '已保存 · 刚刚', cloud: G.Save.status.cloud === 'ok' ? '已同步 · 刚刚' : '未登录，目前仅存在本机' }),
      connectCloud: (uid, ref) => { connected.push({ uid, ref }); G.Save.status.cloud = 'ok'; },
      disconnectCloud: () => { disconnectedCount++; G.Save.status.cloud = 'off'; },
      forceCloudSync: () => { forceSyncCount++; return true; },
      swap: (state) => { G.state = state; return true; },
    },
  };

  const mockCloud = {
    embedded: false,
    isEmbedded: () => mockCloud.embedded,
    getStandaloneUrl: () => 'https://example.run.app/',
    onAuthChange: (cb) => { authCb = cb; return () => { authCb = null; }; },
    signIn: async (opts) => {
      store.signInCalls.push(opts || {});
      const u = { uid: 'uid-1', displayName: '阿梅', email: 'mei@example.com', emailVerified: true, photoURL: 'https://example.com/a.png' };
      if (authCb) authCb(u);
      return u;
    },
    signOut: async () => {
      store.signOutCalls++;
      if (authCb) authCb(null);
    },
    getSaveRef: (uid) => {
      store.saveRefCalls++;
      return { path: `users/${uid}/saves/main` };
    },
    ensureProfile: async (u) => {
      if (!store.profile) {
        store.profile = {
          uid: u.uid,
          displayName: u.displayName || '小馆掌柜',
          bistroName: '渔火小馆',
          bio: '',
          email: u.email,
          photoURL: u.photoURL,
          createdAtMs: 1700000000000,
        };
      }
      return structuredClone(store.profile);
    },
    subscribeProfile: (uid, cb) => {
      profileCb = cb;
      return () => { profileUnsubCount++; profileCb = null; };
    },
    updateProfile: async (uid, fields) => {
      store.profileUpdates.push({ uid, fields });
      Object.assign(store.profile, fields);
      if (profileCb) profileCb(structuredClone(store.profile));
    },
    syncStats: async (uid, stats) => {
      store.statsUpdates.push({ uid, stats });
    },
    listSlots: async () => structuredClone(store.slots),
    saveSlot: async (uid, slotId, payload) => {
      const saved = Object.assign({ slotId, updatedAtMs: Date.now() }, payload);
      store.slots[slotId] = saved;
      return structuredClone(saved);
    },
    deleteSlot: async (uid, slotId) => {
      delete store.slots[slotId];
    },
  };

  const windowObj = {
    LanternCloud: mockCloud,
    addEventListener: () => {},
  };

  accountCode({ G }, windowObj, {});
  G.Account.init();

  return {
    G,
    store,
    mockCloud,
    panelDefs,
    toasts,
    confirms,
    connected,
    triggerAuth: (u) => authCb && authCb(u),
    /** 面板里那句话，和它的颜色；没话是 null。 */
    line: () => { const m = panelDefs.account.render().match(/<p class="note acct-say (\w*)" role="status" (hidden)?>([^<]*)</); return m[2] ? null : [m[3], m[1]]; },
    getStats: () => ({ disconnectedCount, forceSyncCount, redraws, titleSynced, refreshed, profileUnsubCount }),
  };
}

test('未登录时显示 Google 登录入口，且不会误连云端', () => {
  const env = createEnv();
  env.triggerAuth(null);
  assert.equal(env.G.Account.isSignedIn(), false);
  assert.equal(env.connected.length, 0);
  const html = env.G.Account.titleHtml();
  assert.match(html, /Google 账号登录/);
  const panelHtml = env.panelDefs.account.render();
  assert.match(panelHtml, /使用 Google 账号登录/);
});

test('Google 登录后自动拉取档案、连接主进度云同步、加载云存档槽并同步生涯数据', async () => {
  const env = createEnv();
  await env.G.Account.signIn();
  await settle();
  await settle();

  assert.equal(env.G.Account.isSignedIn(), true);
  assert.equal(env.G.Account.displayName(), '阿梅');
  assert.equal(env.G.Account.bistroName(), '渔火小馆');
  assert.equal(env.connected.length, 1);
  assert.equal(env.connected[0].uid, 'uid-1');
  assert.equal(env.store.statsUpdates.length, 1);
  assert.equal(env.store.statsUpdates[0].stats.day, 6);
  assert.equal(env.store.statsUpdates[0].stats.catsCount, 2);
  assert.equal(env.store.statsUpdates[0].stats.branchesCount, 1);
  assert.match(env.G.Account.titleHtml(), /阿梅/);
});

test('编辑掌柜昵称与小馆招牌名会同步到档案并更新显示', async () => {
  const env = createEnv();
  await env.G.Account.signIn();
  await settle();
  await settle();

  env.G.Panels.open('account');
  env.G.Panels.cur.tab = 'profile';
  env.G.Panels.cur.body = {
    querySelector: (sel) => ({
      '[name="displayName"]': { value: '梅林掌柜' },
      '[name="bistroName"]': { value: '灯火海鲜馆' },
      '[name="bio"]': { value: '海风吹过，热汤常在' },
    }[sel] || null),
  };

  env.panelDefs.account.on('save-profile', {});
  await settle();
  assert.equal(env.store.profileUpdates.length, 1);
  assert.equal(env.G.Account.displayName(), '梅林掌柜');
  assert.equal(env.G.Account.bistroName(), '灯火海鲜馆');
  assert.equal(env.G.Account.state.profile.bio, '海风吹过，热汤常在');
});

test('3 个云端手动存档槽支持存入、读取和删除，并先留底确认', async () => {
  const env = createEnv();
  await env.G.Account.signIn();
  await settle();
  await settle();

  env.G.Panels.open('account');
  env.G.Panels.cur.body = {
    querySelector: (sel) => (sel === '[data-slot-input="slot1"]' ? { value: '第 6 天大丰收' } : null),
  };
  env.panelDefs.account.on('slot-confirm', { id: 'slot1' });
  await settle();
  assert.equal(env.G.Account.state.slots.slot1.label, '第 6 天大丰收');
  assert.equal(env.G.Account.state.slots.slot1.day, 6);

  // 修改当前天数后再从 slot1 读取
  env.G.state.day = 12;
  env.panelDefs.account.on('slot-load', { id: 'slot1' });
  assert.equal(env.confirms.length, 1);
  assert.match(env.confirms[0].title, /槽位 1/);
  env.confirms[0].onYes();
  assert.equal(env.G.state.day, 6);

  // 删除槽位
  env.panelDefs.account.on('slot-del', { id: 'slot1' });
  assert.equal(env.confirms.length, 2);
  env.confirms[1].onYes();
  await settle();
  assert.equal(env.G.Account.state.slots.slot1, undefined);
});

test('退出登录会取消档案监听并断开云同步，保留本机进度', async () => {
  const env = createEnv();
  await env.G.Account.signIn();
  await settle();
  await settle();

  env.G.Account.signOut();
  assert.equal(env.confirms.length, 1);
  env.confirms[0].onYes();
  await settle();

  assert.equal(env.G.Account.isSignedIn(), false);
  assert.equal(env.getStats().profileUnsubCount, 1);
  assert.ok(env.getStats().disconnectedCount >= 1);
  assert.equal(env.G.state.day, 6, '本机游戏状态保持不变');
});

test('弹窗被拦截或处于内嵌 iframe 时展示新标签页登录入口', async () => {
  const env = createEnv();
  env.mockCloud.signIn = async () => {
    const err = new Error('Popup blocked');
    err.code = 'auth/popup-blocked';
    throw err;
  };
  await env.G.Account.signIn();
  assert.equal(env.G.Account.state.needsBrowserFallback, true);
  const html = env.panelDefs.account.render();
  assert.match(html, /在新标签页打开并登录/);
  assert.match(html, /target="_blank"/);
});

test('标题页的牌子照实说：真传到了才写「云端已同步」', async () => {
  const env = createEnv(), { G } = env, pill = () => G.Account.titleHtml().match(/<span class="ta-pill[^>]*>([^<]*)</)[1];
  await G.Account.signIn();
  await settle();
  assert.equal(pill(), '云端已同步');
  G.Save.same = false;
  assert.equal(pill(), '正在同步…');
  G.state = { day: 1, coins: 30, buildings: { restaurant: 1 } };
  assert.equal(pill(), '已登录', '还没玩过，没有什么可传的');
  for (const [cloud, said] of [['pending', '正在连接…'], ['ask', '云端有进度'], ['slow', '云端没存上'], ['error', '云端没存上'], ['newer', '云端没存上']]) {
    G.Save.status.cloud = cloud;
    assert.equal(pill(), said, cloud);
  }
});

test('点「立即同步」：说的是这会儿的实情，没连上不说成同步了', async () => {
  const env = createEnv(), { G } = env, said = async (cloud, same) => { G.Save.status.cloud = cloud; G.Save.same = same; env.panelDefs.account.on('sync-now', {}); await settle(); return env.line(); };
  await G.Account.signIn();
  await settle();
  G.Panels.open('account');
  assert.deepEqual(await said('ok', true), ['云端已经是最新的了', 'good']);
  assert.deepEqual(await said('ok', false), ['存好了，正在传到云端', 'good']);
  G.Save.describe = () => ({ cloud: '连不上，先只存在本机' });
  assert.deepEqual(await said('error', false), ['连不上，先只存在本机', 'warn']);
});

test('说的话写在面板里：提示条压在面板底下，标题页上干脆没有。面板没开，标题页上登录没成就打开它；玩着的时候才用提示条', async () => {
  const env = createEnv(), { G } = env, { account } = env.panelDefs, { signIn } = env.mockCloud;
  env.triggerAuth(null);
  G.title = true;
  env.mockCloud.signIn = async () => { throw Object.assign(new Error('x'), { code: 'auth/popup-blocked' }); };
  await G.Account.signIn();
  assert.equal(G.Panels.current(), 'account');
  assert.match(env.line()[0], /拦截/);
  assert.equal(env.line()[1], 'warn');
  env.mockCloud.signIn = signIn;
  account.on('signin', {});
  await settle();
  await settle();
  assert.match(env.line()[0], /欢迎回来，阿梅/);
  G.Panels.cur.body = { querySelector: () => ({ value: '' }) };
  account.on('save-profile', {});
  assert.deepEqual(env.line(), ['掌柜昵称需为 1–40 个字', 'warn']);
  account.on('tab', { id: 'career' });
  assert.equal(env.line(), null, '去点别的了，上一句就收起来');
  assert.deepEqual(env.toasts, []);
  G.title = false;
  G.Panels.cur.body = { querySelector: () => ({ value: '年关' }) };
  account.on('slot-confirm', { id: 'slot1' });
  G.Panels.close();
  for (let i = 0; i < 4; i++) await settle();
  assert.deepEqual(env.toasts, [{ text: '已备份到云端槽位 1', kind: 'good' }], '存到一半关了面板，回到游戏里说');
});

test('保存、存槽位连点两下，只存一回', async () => {
  const env = createEnv(), { G } = env;
  await G.Account.signIn();
  await settle();
  await settle();
  let slots = 0;
  const { updateProfile, saveSlot } = env.mockCloud;
  env.mockCloud.updateProfile = async (...a) => { await settle(); return updateProfile(...a); };
  env.mockCloud.saveSlot = async (...a) => { slots++; await settle(); return saveSlot(...a); };
  G.Panels.open('account');
  G.Panels.cur.body = { querySelector: (sel) => ({ value: /bio/.test(sel) ? '' : '阿梅' }) };
  for (const [act, d] of [['save-profile', {}], ['save-profile', {}], ['slot-confirm', { id: 'slot1' }]]) env.panelDefs.account.on(act, d);
  for (let i = 0; i < 4; i++) await settle();
  assert.deepEqual([env.store.profileUpdates.length, slots], [1, 0], '正存着档案，别的先等一等');
  env.panelDefs.account.on('slot-confirm', { id: 'slot1' });
  env.panelDefs.account.on('slot-confirm', { id: 'slot1' });
  for (let i = 0; i < 4; i++) await settle();
  assert.equal(slots, 1);
});

test('顶栏的账号钮没变就不重做：一直换新的，按下去和松手就不是同一个，点不开', async () => {
  const env = createEnv(), { G } = env;
  let made = 0;
  const chip = { hidden: true, classList: { toggle() {} }, setAttribute() {}, set innerHTML(v) { made++; this.html = v; } };
  for (let i = 0; i < 5; i++) G.Account.syncHud(chip, null);
  assert.deepEqual([made, chip.hidden], [1, false]);
  await G.Account.signIn();
  await settle();
  for (let i = 0; i < 5; i++) G.Account.syncHud(chip, null);
  assert.equal(made, 2);
  assert.match(chip.html, /阿梅/);
});

test('登录窗一直没回音（有的桌面版弹不出来）：等一会儿就放开按钮，说清楚怎么办；后来登录成了，那句话就收起来', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const env = createEnv(), { G } = env, page = () => env.panelDefs.account.render();
  const { signIn } = env.mockCloud;
  env.mockCloud.signIn = () => new Promise(() => {});
  env.triggerAuth(null);
  G.Panels.open('account');
  G.Account.signIn();
  assert.match(page(), /data-a="signin" disabled/);
  t.mock.timers.tick(20000);
  assert.match(page(), /data-a="signin" >/);
  assert.match(env.line()[0], /再点一次.*浏览器/);
  env.mockCloud.signIn = signIn;
  await G.Account.signIn();
  await settle();
  t.mock.timers.tick(20000);
  assert.deepEqual([G.Account.isSignedIn(), G.Account.state.busy], [true, false]);
  assert.doesNotMatch(String(env.line()), /没弹出来/);
});

test('不是她点出来的不打扰：开着页面自己连不上档案，标题页上不弹面板；打开面板看得到', async () => {
  const env = createEnv(), { G } = env;
  G.title = true;
  env.mockCloud.ensureProfile = async () => { throw new Error('offline'); };
  env.triggerAuth({ uid: 'uid-1', displayName: '阿梅' });
  await settle();
  await settle();
  assert.equal(G.Panels.current(), null);
  assert.deepEqual(env.toasts, []);
  G.Panels.open('account');
  assert.deepEqual(env.line(), ['读取账号档案时遇到问题，本地进度不受影响。', 'warn']);
});

test('再点一次登录：头一个窗让新的顶掉了，不拿这个当没登录成来说，按钮也不放开', async () => {
  const env = createEnv(), { G } = env, { signIn } = env.mockCloud, drop = [];
  env.triggerAuth(null);
  G.Panels.open('account');
  env.mockCloud.signIn = () => new Promise((ok, no) => drop.push(no));
  const first = G.Account.signIn();
  G.Account.state.busy = false;                              // 等久了，按钮放开过
  env.mockCloud.signIn = async () => { drop[0](Object.assign(new Error('x'), { code: 'auth/cancelled-popup-request' })); await settle(); await settle(); return signIn(); };
  const second = G.Account.signIn();
  assert.equal(await first, null);
  assert.deepEqual([env.line(), G.Account.state.busy], [null, true]);
  await second;
  await settle();
  assert.match(env.line()[0], /欢迎回来/);
});
