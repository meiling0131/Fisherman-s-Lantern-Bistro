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
      confirm: (opts) => { confirms.push(opts); },
      tile: (k, v) => `<div class="tile">${k}:${v}</div>`,
    },
    UI: {
      ico: (name) => `<ico:${name}>`,
      esc: (v) => String(v).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
      toast: (text, kind) => { toasts.push({ text, kind }); },
      syncTitleAccount: () => { titleSynced++; },
      refresh: () => { refreshed++; },
    },
    Save: {
      status: { local: 'ok', cloud: 'off' },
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
