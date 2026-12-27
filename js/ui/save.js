// 存档：本机（localStorage）加云端（每个玩家自己的一份文档）。
// 读写失败不影响游戏，只在设置里如实显示。云端什么时候读、问、写，规则在 base/cloudsync.js。
// 每晚睡下留一个存档点，换掉一份进度以前也先留个底，都换得回来：规矩在 base/carry.js，按钮在 ui/carry.js。
(function (G) {
  'use strict';

  const KEY = 'yuhuo-xiaoguan.save.v1';
  const DEVICE_KEY = 'yuhuo-xiaoguan.device';        // 这台设备的编号（随机生成，只用来分辨是不是自己写的）
  const SEEN_KEY = 'yuhuo-xiaoguan.cloud-seen';      // 本机见过的云端版本
  const KEPT_KEY = 'yuhuo-xiaoguan.kept';            // 留底的几份
  const BUILD_KEY = 'yuhuo-xiaoguan.build';          // 上回打开的是哪一版
  const TAKEN_KEY = 'yuhuo-xiaoguan.taken';          // 上回带走的一份是第几天的
  const AUTO = 30;                 // 每隔多少秒自动存一次
  const WEEK = 7;                  // 带走过一份，这么多天里不再提醒
  const Sv = (G.Save = {});
  const status = (Sv.status = { local: 'unknown', savedAt: 0, lost: false, cloud: 'off', cloudAt: 0 });      // lost：存着一份，可是读不出来
  let store = null;
  let stale = false;               // 别的页面存过更新的，这边手里的是旧的
  let timer = 0;
  let sync = null;                 // 云端同步（连上以后才有）
  /** 在 Claude 的网页框里：那儿不让下载、不让弹分享单，也不让读剪贴板。 */
  Sv.boxed = () => !!window.claude;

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
    const raw = store.getItem(KEY), fresh = store.getItem(BUILD_KEY) !== G.BUILD;
    if (fresh) write(BUILD_KEY, G.BUILD);
    if (!raw) return null;
    let s = null;
    try { s = G.deserialize(raw); } catch (e) { /* 下面说 */ }
    status.savedAt = there();
    status.lost = !s;
    if (!s) keep(raw, 'broken');                            // 读不出来的不能当没有：往后一存就盖掉了
    else if (fresh) keep(raw, 'build');                     // 换了新版：先把原来那份原样留着
    return s;
  };

  /** 本机零碎的几样：读不到是 null，存不下不耽误玩，返回存没存上。 */
  const read = (key) => { try { return store.getItem(key); } catch (e) { return null; } };
  const write = (key, text) => { try { store.setItem(key, text); return true; } catch (e) { return false; } };
  /** 存着的那份是什么时候存的；没有是 0。 */
  const there = () => (G.Carry.card(read(KEY)) || {}).savedAt || 0;
  /**
   * 同一个浏览器开了两页，那一页后来存过：1 那份玩得久，这边得让；-1 没这边久，不让；0 没这回事。
   * 不让的多半是还开着一页旧版的：2.4 和以前的走开时不看别人存过没有，会拿老进度盖一回。
   */
  const clash = () => {
    const c = G.Carry.card(read(KEY)), s = G.state;
    if (!c || c.savedAt === status.savedAt) return 0;
    return G.isBlank(s) || (c.day - s.day || c.clock - s.clock) >= 0 ? 1 : -1;
  };
  /** 那一页存的收进留底，往后以这边的为准。 */
  const mine = () => { if (clash()) { keep(read(KEY), 'tab'); status.savedAt = there(); } };
  /** 别的页面玩得更久，就把那份拿来，往后接着存；没有是 null。 */
  Sv.newer = () => (clash() > 0 ? Sv.loadLocal() : null);
  /** 回到这一页来了：看看别的页面有没有玩得更久。 */
  Sv.glance = () => { if (clash() > 0) stale = true; };

  // ---------- 留底 ----------
  /** 留底的几份，新的在前：{ raw 原文, why, at }。 */
  Sv.kept = () => { try { return [].concat(JSON.parse(read(KEPT_KEY)) || []); } catch (e) { return []; } };
  const shelf = (list) => write(KEPT_KEY, JSON.stringify(list));
  const keep = (raw, why) => shelf(G.Carry.keep(Sv.kept(), raw, why, Date.now()));
  /** 换掉一份以前先留底，ok 是留没留下：留不下就先不动，跟她说。浏览器干脆不让存的不拦，问的时候就说明白了。 */
  const safe = (ok) => {
    if (ok || !store) return true;
    G.Panels.confirm({ title: '先没动', text: '这台设备满了，留不下底，两份都还在原处。\n先带走一份，腾点地方再来。', yes: '带走一份', no: '知道了', danger: false, onYes: () => G.Panels.open('carry') });
    return false;
  };
  /** 换下来的那份往后在哪儿：问的时候说。 */
  Sv.fate = () => (store ? '收进留底，在「搬存档」里换得回来' : '就没了，这个浏览器存不住');
  /** 眼下这份的原文；还没玩过是空的。停在标题页的时候就是存着的那份，几时存的照原样写着。 */
  Sv.raw = () => {
    if (G.isBlank(G.state)) return '';
    const last = read(KEY) || '';
    try { return (G.UI.titleShown() && clash() >= 0 && last) || G.serialize(G.Sim.snapshot()); } catch (e) { return last; }
  };

  /**
   * 换上另一份接着玩：云端的、搬进来的、留底的（from 是它在留底里的那一条）。
   * 换下来的这份先进留底；换回来的那条，新的真存好了才从留底里拿走，存档点不拿。
   */
  Sv.swap = (state, reason, said, from) => {
    mine();
    const once = from && !G.Carry.OWN[from.why], raw = Sv.raw(), rest = Sv.kept().filter((k) => !once || k.at !== from.at);
    const list = raw ? G.Carry.keep(rest, raw, 'swap', Date.now()) : rest;
    if (!safe(shelf(once ? list.concat(from) : list))) return;
    G.Panels.shut();
    G.Main.begin(state);
    if (G.UI.titleShown()) G.UI.enter();
    else if (!G.Panels.isOpen()) G.Sim.paused = false;
    if (Sv.now(reason) && once) shelf(list);
    G.UI.toast(said, 'good');
  };
  /** 带走了一份。 */
  Sv.took = () => write(TAKEN_KEY, String(G.state.day));
  /** 进度只在这一处：云端没有，这几天也没带走过。 */
  Sv.alone = () => { const n = G.state.day - (read(TAKEN_KEY) || Infinity); return status.cloud !== 'ok' && !(n >= 0 && n < WEEK); };

  /** 马上存一次。返回是否存到了本机。 */
  Sv.now = (reason) => {
    if (!G.state) return false;
    timer = 0;
    const hit = clash();
    if (hit > 0) { stale = true; return false; }
    if (hit) mine();
    let snap;
    try { snap = G.Sim.snapshot(); } catch (e) { return false; }
    let ok = false;
    if (store) {
      try {
        store.setItem(KEY, JSON.stringify(snap));
        status.local = 'ok';
        status.savedAt = snap.savedAt;
        ok = true;
      } catch (e) {
        if (status.local !== 'error') G.UI.toast('这回没存上。去设置里点「搬存档」，存成文件留一份', 'warn');
        status.local = 'error';
      }
    }
    // 刚点“开始/继续游戏”时不往云端写：这一刻还没有新进度。
    // （还没玩过的开局数据什么时候都不会写上去，这条规则在 base/cloudsync.js 里。）
    if (sync && reason !== 'start') sync.save(snap, reason);
    return ok;
  };

  /** 睡下了：存好（读回来是第二天一早），再单留一份当存档点。 */
  Sv.night = () => { if (Sv.now('day:end')) keep(read(KEY), 'night'); };

  /** 从头来：眼下这份先留底，再清掉。返回清没清。 */
  Sv.wipe = () => {
    mine();
    const raw = Sv.raw();
    if (raw && !safe(keep(raw, 'new'))) return false;
    try { if (store) store.removeItem(KEY); } catch (e) { /* 存不了也删不了，不要紧 */ }
    status.savedAt = 0;
    return true;
  };

  Sv.update = (dt) => {
    if (sync) sync.tick();
    if (stale) {                   // 回到标题页，写着最新的日子，点了继续就接着那份
      stale = false;
      const s = Sv.newer();
      if (s) { G.Panels.shut(); G.Main.begin(s); G.UI.showTitle(true); }
    }
    if (G.UI.titleShown()) return;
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
    let id = read(DEVICE_KEY);
    if (!id) {
      id = 'd-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      write(DEVICE_KEY, id);                     // 存不了就每次换一个，云端有进度时会多问一句
    }
    return id;
  }
  const seen = { get: () => { const v = read(SEEN_KEY); return v ? Number(v) : null; }, set: (v) => write(SEEN_KEY, String(v)) };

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
    if (G.Panels.current() === 'settings') G.Panels.redraw();
  }

  /** 云端有一份本机没见过的进度：问玩家用哪份。没选的那份留个底。 */
  function askCloud(info, answer) {
    const c = info.cloud, l = info.local, line = G.Carry.line;
    /** 没选的是 raw；留不下底就先不答，两边都不动，下回打开再问。 */
    const pick = (raw, useCloud) => { if (!raw || safe(keep(raw, 'swap'))) answer(useCloud); };
    const cloud = () => pick(Sv.raw(), true), local = () => pick(G.serialize(info.state), false);
    G.Panels.confirm(l.fresh ? {
      title: '找到云端存档',
      text: `云端有一份进度：${line(c)}（${ago(c.savedAt)}保存）。\n要接着这份玩吗？`,
      yes: '接着玩', no: '重新开始', danger: false,
      onYes: cloud, onNo: local,
    } : {
      title: '云端有另一份进度',
      text: `云端：${line(c)}（${ago(c.savedAt)}保存）\n本机：${line(l)}\n没选的那份${Sv.fate()}。`,
      yes: '读取云端', no: '留用本机', danger: false,
      onYes: cloud, onNo: local,
    });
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
          load: (state) => Sv.swap(state, 'cloud-load', '已读取云端进度'),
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
    if (!store) { store = openStore(); status.savedAt = there(); }      // 更新后接着玩的没走 loadLocal：存着的那份就是这边存的
    if (!store) status.local = 'off';
    // 桌面版跟苹果说一声：地方不够的时候别清这份。别的浏览器可能弹窗问人，不去打扰
    if ('standalone' in navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    G.bus.on('day:end', Sv.night);
    for (const evt of ['day:start', 'build:start', 'build:done', 'quest:claimed']) G.bus.on(evt, () => Sv.now(evt));
    Sv.initCloud();
  };
})(globalThis.G = globalThis.G || {});
