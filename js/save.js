// 存档：本机（localStorage）加云端（每个玩家自己的一份文档）。
// 读写失败不影响游戏，只在设置里如实显示。云端什么时候读、问、写，规则在 cloudsync.js。
(function (G) {
  'use strict';

  const KEY = 'yuhuo-xiaoguan.save.v1';
  const DEVICE_KEY = 'yuhuo-xiaoguan.device';        // 这台设备的编号（随机生成，只用来分辨是不是自己写的）
  const SEEN_KEY = 'yuhuo-xiaoguan.cloud-seen';      // 本机见过的云端版本
  const AUTO = 30;                 // 每隔多少秒自动存一次
  const Sv = (G.Save = {});
  const status = (Sv.status = { local: 'unknown', savedAt: 0, cloud: 'off', cloudAt: 0 });
  let store = null;
  let timer = 0;
  let sync = null;                 // 云端同步（连上以后才有）

  function openStore() {
    try {
      const ls = window.localStorage;
      const probe = KEY + '.probe';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return ls;
    } catch (e) { return null; }
  }

  /** 读本机存档；没有或读不了返回 null。 */
  Sv.loadLocal = () => {
    store = openStore();
    if (!store) { status.local = 'off'; return null; }
    status.local = 'ok';
    try {
      const raw = store.getItem(KEY);
      if (!raw) return null;
      const s = G.deserialize(raw);
      if (s) status.savedAt = s.savedAt || 0;
      return s;
    } catch (e) { return null; }
  };

  /** 马上存一次。返回是否存到了本机。 */
  Sv.now = (reason) => {
    if (!G.state) return false;
    timer = 0;
    let snap;
    try { snap = G.Sim.snapshot(); } catch (e) { return false; }
    let ok = false;
    if (store) {
      try {
        store.setItem(KEY, JSON.stringify(snap));
        status.local = 'ok';
        status.savedAt = snap.savedAt;
        ok = true;
      } catch (e) { status.local = 'error'; }
    }
    // 刚点“开始/继续游戏”时不往云端写：这一刻还没有新进度。
    // （还没玩过的开局数据什么时候都不会写上去，这条规则在 cloudsync.js 里。）
    if (sync && reason !== 'start') sync.save(snap, reason);
    return ok;
  };

  Sv.wipe = () => {
    try { if (store) store.removeItem(KEY); } catch (e) { /* 存不了也删不了，不要紧 */ }
    status.savedAt = 0;
  };

  Sv.update = (dt) => {
    if (sync) sync.tick();
    if (G.UI && G.UI.titleShown()) return;
    timer += dt;
    if (timer >= AUTO) Sv.now('auto');
  };

  function ago(t) {
    if (!t) return '还没存过';
    const sec = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (sec < 10) return '刚刚';
    if (sec < 60) return `${sec} 秒前`;
    if (sec < 3600) return `${Math.round(sec / 60)} 分钟前`;
    if (sec < 86400 * 2) return `${Math.round(sec / 3600)} 小时前`;
    return `${Math.round(sec / 86400)} 天前`;
  }
  const CLOUD_TEXT = {
    pending: '正在连接…',
    slow: '还没连上，先只存在本机',
    ask: '等你选用哪一份进度',
    error: '连不上，先只存在本机',
    readonly: '这个账号存不了云端，只存在本机',
    full: '云端空间满了，只存在本机',
    newer: '云端存档来自新版本，刷新页面后再同步',
  };
  /** 给设置面板看的文字。 */
  Sv.describe = () => ({
    local: status.local === 'ok' ? `已保存 · ${ago(status.savedAt)}`
      : status.local === 'off' ? '这台设备不让保存，关掉页面进度会丢'
        : status.local === 'error' ? '保存失败了，稍后会再试' : '',
    cloud: status.cloud === 'ok'
      ? (sync && sync.syncedAt() ? `已同步 · ${ago(sync.syncedAt())}` : '已连接，有新进度就同步')
      : CLOUD_TEXT[status.cloud] || '',
  });

  // ---------- 云端 ----------
  function deviceId() {
    let id = null;
    try { id = store && store.getItem(DEVICE_KEY); } catch (e) { id = null; }
    if (!id) {
      id = 'd-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      try { if (store) store.setItem(DEVICE_KEY, id); } catch (e) { /* 存不了就每次换一个，云端有进度时会多问一句 */ }
    }
    return id;
  }
  const seen = {
    get: () => {
      try { const v = store && store.getItem(SEEN_KEY); return v ? Number(v) : null; } catch (e) { return null; }
    },
    set: (v) => { try { if (store) store.setItem(SEEN_KEY, String(v)); } catch (e) { /* 下次启动多问一句而已 */ } },
  };

  /** 本机这份进度的摘要，给询问框用。fresh：这台设备上还没真正玩过。 */
  function localSummary() {
    const s = G.state;
    return {
      day: s.day, coins: s.coins, level: s.buildings.restaurant, savedAt: status.savedAt,
      fresh: G.isBlank(s),
    };
  }

  /** 云端状态变了：设置面板开着的话跟着更新。 */
  function repaint() {
    if (G.Panels && G.Panels.current() === 'settings') G.Panels.redraw();
  }

  /** 云端有一份本机没见过的进度：问玩家用哪份。 */
  function askCloud(info, answer) {
    const c = info.cloud, l = info.local;
    const line = (x) => `第 ${x.day} 天 · ${x.coins} 金币 · 小馆 ${x.level} 级`;
    G.Panels.confirm(l.fresh ? {
      title: '找到云端存档',
      text: `云端有一份进度：${line(c)}（${ago(c.savedAt)}保存）。\n要接着这份玩吗？`,
      yes: '接着玩', no: '重新开始', danger: false,
      onYes: () => answer(true), onNo: () => answer(false),
    } : {
      title: '云端有另一份进度',
      text: `云端：${line(c)}（${ago(c.savedAt)}保存）\n本机：${line(l)}\n读取云端的话，本机这份会被换掉。`,
      yes: '读取云端', no: '留用本机', danger: false,
      onYes: () => answer(true), onNo: () => answer(false),
    });
  }

  /** 玩家选了云端那份：换上去，接着玩。 */
  function loadCloud(state) {
    G.Panels.close();
    G.Main.begin(state);
    if (G.UI.titleShown()) G.UI.enter();
    else if (!G.Panels.isOpen()) G.Sim.paused = false;
    Sv.now('cloud-load');
    G.UI.toast('已读取云端进度', 'good');
  }

  /**
   * 连接云端存档。页面不在 Claude 里打开、没登录、或者没有写权限时，
   * 拿不到这些能力，游戏照常只用本机存档。
   */
  Sv.initCloud = () => {
    const c = window.claude;
    if (!c || typeof c.use !== 'function' || !G.CloudSync) { status.cloud = 'off'; return; }
    status.cloud = 'pending';
    Promise.all([c.use('db'), c.use('user')]).then(([db, user]) => {
      if (!db || !user) { status.cloud = 'off'; return null; }
      return user.id().then((uid) => {
        if (!uid) { status.cloud = 'off'; return; }
        sync = G.CloudSync.create({
          ref: db.doc('data/users/' + uid + '/save'),
          device: deviceId(),
          version: G.SAVE_VERSION,
          now: () => Date.now(),
          parse: (blob) => G.deserialize(blob),
          snapshot: () => G.Sim.snapshot(),
          local: localSummary,
          seen,
          ask: askCloud,
          load: loadCloud,
          status: (s) => { status.cloud = s; repaint(); },
          synced: repaint,
          blank: (s) => G.isBlank(s),
          jitter: () => Math.random() * 2000,
        });
        sync.start();
      });
    }).catch(() => { status.cloud = 'error'; });
  };

  Sv.init = () => {
    if (!store) store = openStore();
    if (!store) status.local = 'off';
    for (const evt of ['day:end', 'day:start', 'build:start', 'build:done', 'quest:claimed']) {
      G.bus.on(evt, () => Sv.now(evt));
    }
    Sv.initCloud();
  };
})(globalThis.G = globalThis.G || {});
