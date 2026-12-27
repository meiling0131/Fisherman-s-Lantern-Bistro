// 存档：本机（localStorage）加云端（每个玩家自己的一份文档）。
// 读写失败不影响游戏，只在设置里如实显示。云端什么时候读、问、写，规则在 base/cloudsync.js。
// 每晚睡下留一个存档点；手里的、存着的，换掉哪一份以前都先留底，都换得回来：规矩在 base/carry.js，按钮在 ui/carry.js。
(function (G) {
  'use strict';

  const C = G.Carry;
  const KEY = 'yuhuo-xiaoguan.save.v1';
  const LAST_KEY = 'yuhuo-xiaoguan.last';            // 同一份再存一遍，见 settle
  const DEVICE_KEY = 'yuhuo-xiaoguan.device';        // 这台设备的编号（随机生成，只用来分辨是不是自己写的）
  const SEEN_KEY = 'yuhuo-xiaoguan.cloud-seen';      // 本机见过的云端版本
  const KEPT_KEY = 'yuhuo-xiaoguan.kept';            // 留底的几份
  const BUILD_KEY = 'yuhuo-xiaoguan.build';          // 上回打开的是哪一版
  const TAKEN_KEY = 'yuhuo-xiaoguan.taken';          // 上回带走的一份是第几天的
  const AUTO = 30;                 // 每隔多少秒自动存一次
  const WEEK = 7;                  // 带走过一份，这么多天里不再提醒
  const Sv = (G.Save = {});
  const status = (Sv.status = { local: 'unknown', savedAt: 0, lost: false, night: false, cloud: 'off', cloudAt: 0 });      // lost：存着一份，可是读不出来；night：今晚的存档点留住了
  let store = null;
  let known = '';                  // 这边上回读的、存的那份原文；存着的和它不一样，就是别的页面存过
  let stale = false;               // 别的页面玩得更久，这边手里的是旧的
  let owed = [];                   // 读不出来、又没地方留底的，先攥在手里：没收好以前，不盖掉存着的那份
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

  /** 存着的就是这边的这一份了。 */
  const mine = (raw) => { known = raw; status.savedAt = (C.card(raw) || {}).savedAt || 0; };

  /** 读本机存档；没有或读不了返回 null。 */
  Sv.loadLocal = () => {
    store = openStore();
    if (!store) { status.local = 'off'; return null; }
    status.local = 'ok';
    mine(settle());
    if (!known) return null;
    let s = null;
    try { s = G.deserialize(known); } catch (e) { /* 下面说 */ }
    status.lost = !s;
    if (!s) keep(known, 'broken');                          // 读不出来的不能当没有：往后一存就盖掉了
    return s;
  };
  /** 读得出来，可是有一处坏了，开不了局：也当读不出来，原样收着。 */
  Sv.spoiled = () => { status.lost = true; keep(known, 'broken'); };

  /** 本机零碎的几样：读不到是空的，存不下不耽误玩，返回存没存上。 */
  const read = (key) => { try { return store.getItem(key) || ''; } catch (e) { return ''; } };
  const write = (key, text) => { try { store.setItem(key, text); return true; } catch (e) { return false; } };
  const drop = (key) => { try { store.removeItem(key); } catch (e) { /* 存不了也删不了，不要紧 */ } };

  // ---------- 同一个浏览器开了几页 ----------
  /**
   * 旧版的页面（2.4 和以前的）走开时拿手里的就写，不看别人存过没有，老进度会盖上来。所以每回在它不认识的地方也存一遍：
   * 两处对不上，就是让它盖过了。哪份玩得久用哪份，一样久的用这边的，另一份收进留底。返回往后算数的那份原文。
   */
  const settle = () => {
    const now = read(KEY), last = read(LAST_KEY);
    if (!last || now === last) return now;
    const theirs = C.more(C.card(now), C.card(last)) > 0;
    if (now) keep(theirs ? last : now, 'tab');
    write(theirs ? LAST_KEY : KEY, theirs ? now : last);
    return theirs ? now : last;
  };
  /** 别的页面存过没有：0 没有；1 那份玩得久（一样久的，后存的算数），这边得让；-1 没这边久，不让。 */
  const clash = () => {
    const now = settle();
    return !now || now === known ? 0 : G.isBlank(G.state) || C.more(C.card(now), G.state) >= 0 ? 1 : -1;
  };
  /** 别的页面玩得更久，就换上那份，往后接着存；手里还没存的先留底。返回换没换。 */
  Sv.newer = () => {
    if (clash() <= 0) return false;
    const raw = G.UI.titleShown() ? '' : Sv.raw();
    if (raw && !C.same(raw, known)) keep(raw, 'tab');
    const s = Sv.loadLocal(), ok = !!s && G.Main.begin(s);
    if (s && !ok) Sv.spoiled();
    return ok;
  };
  /** 页面切走（away）、切回来：走的时候存一次。别的页面玩得更久，当场就让，后台的页面说没就没。 */
  Sv.turn = (away) => {
    if (away && !G.UI.titleShown()) Sv.now('hidden');       // 停在标题页，没什么好存的
    else if (clash() > 0) stale = true;
    if (stale) Sv.update(0);
  };

  // ---------- 留底 ----------
  /** 留底的几份，新的在前：{ raw 原文, why, at }。 */
  Sv.kept = () => { try { return owed.concat(JSON.parse(read(KEPT_KEY) || '[]')); } catch (e) { return owed; } };
  const shelf = (list) => { const ok = write(KEPT_KEY, JSON.stringify(list)); if (ok) owed = []; return ok; };
  const keep = (raw, why) => {
    const list = C.keep(Sv.kept(), raw, why, Date.now()), ok = shelf(list);
    if (!ok && why === 'broken') owed = [list[0]];
    return ok;
  };
  /** 要换掉手里这份了：手里的（记作 why），还有别的页面存着的，都放进 list 这张单子，返回新的单子。 */
  const part = (list, why) => {
    const other = clash() ? read(KEY) : '', raw = Sv.raw();
    if (other) list = C.keep(list, other, 'tab', Date.now());
    return raw ? C.keep(list, raw, why, Date.now()) : list;
  };
  /** ok 是留底留没留下：留不下就先不换，跟她说。浏览器干脆不让存的不拦，问的时候就说明白了。 */
  const safe = (ok) => {
    if (ok || !store) return true;
    G.Panels.confirm({ title: '先没动', text: '这台设备满了，留不下底。进度都还在，一样没动。\n先带走一份，腾点地方再来。', yes: '带走一份', no: '知道了', danger: false, onYes: () => G.Panels.open('carry') });
    return false;
  };
  /** 换下来的那份往后在哪儿：问的时候说。 */
  Sv.fate = () => (store ? '收进留底，在「搬存档」里换得回来' : '就没了，这个浏览器存不住');
  /** 手里这份的原文；还没玩过是空的。停在标题页的时候就是存着的那份，几时存的照原样写着。 */
  Sv.raw = () => {
    if (G.isBlank(G.state)) return '';
    if (known && G.UI.titleShown() && read(KEY) === known) return known;
    try { return G.serialize(G.Sim.snapshot()); } catch (e) { return known; }
  };

  /**
   * 换上另一份接着玩：云端的、搬进来的、留底的（from 是它在留底里的那一条）。
   * 换下来的这份先进留底；换回来的那条，新的真存好了才从留底里拿走，存档点不拿。
   * 这一份有地方坏了、开不了局，返回 false，接着玩原来那份。
   */
  Sv.swap = (state, reason, said, from) => {
    const once = from && !C.OWN[from.why], but = (list) => list.filter((k) => !once || k.at !== from.at || k.raw !== from.raw);
    const was = Sv.kept(), list = part(but(was), 'swap');
    if (!safe(shelf(once ? list.concat(from) : list))) return true;
    if (!G.Main.begin(state)) { shelf(was); return false; }
    known = read(KEY);                                      // 存着的留过底了，往后以这边的为准
    if (G.UI.titleShown()) G.UI.enter();
    else if (!G.Panels.isOpen()) G.Sim.paused = false;
    if (Sv.now(reason) && once) shelf(but(Sv.kept()));
    G.UI.toast(said, 'good');
    return true;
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
    let snap;
    try { snap = G.Sim.snapshot(); } catch (e) { return false; }
    const text = JSON.stringify(snap);
    if (hit) keep(read(KEY), 'tab');
    const ok = !!store && (!owed.length || shelf(Sv.kept())) && (write(KEY, text) || (drop(LAST_KEY), write(KEY, text)));
    if (ok) {
      if (!write(LAST_KEY, text)) drop(LAST_KEY);           // 另存的一遍放不下就不要，别留着老的来对
      known = text;
      status.local = 'ok';
      status.savedAt = snap.savedAt;
    } else if (store) {
      if (status.local !== 'error') G.UI.toast('这回没存上。去设置里点「搬存档」，存成文件留一份', 'warn');
      status.local = 'error';
    }
    // 刚点“开始/继续游戏”时不往云端写：这一刻还没有新进度。
    // （还没玩过的开局数据什么时候都不会写上去，这条规则在 base/cloudsync.js 里。）
    if (sync && reason !== 'start') sync.save(snap, reason);
    return ok;
  };

  /** 睡下了：存好（读回来是第二天一早），再单留一份当存档点。 */
  Sv.night = () => { status.night = Sv.now('day:end') && keep(known, 'night'); };

  /** 从头来：眼下这份先留底，再清掉。返回清没清。 */
  Sv.wipe = () => {
    if (!safe(shelf(part(Sv.kept(), 'new')))) return false;
    drop(KEY);
    drop(LAST_KEY);
    mine('');
    return true;
  };

  Sv.update = (dt) => {
    if (stale) {                   // 回到标题页，写着最新的日子，点了继续就接着那份；云端压着没传的也换成这份
      stale = false;
      if (Sv.newer()) { G.UI.showTitle(true); if (sync) sync.save(G.Sim.snapshot(), 'newer'); }
    }
    if (sync) sync.tick();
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
  const seen = { get: () => Number(read(SEEN_KEY)) || null, set: (v) => write(SEEN_KEY, String(v)) };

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
    const c = info.cloud, l = info.local, line = C.line;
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
          load: (state) => {
            const raw = G.serialize(state);
            if (!Sv.swap(state, 'cloud-load', '已读取云端进度')) { keep(raw, 'broken'); G.UI.toast('云端那份有地方坏了，打不开。原样收进了留底', 'warn'); }
          },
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
    if (!store && (store = openStore())) {                  // 更新后接着玩的没走 loadLocal：存着的没手里的久（交接时多走的几帧不算），就是这边存的
      const now = settle();
      if (C.more(C.card(now), G.state) < 0.1) mine(now);
    }
    if (!store) status.local = 'off';
    else if (read(BUILD_KEY) !== G.BUILD && (!known || status.lost || keep(known, 'build'))) write(BUILD_KEY, G.BUILD);      // 换了新版：先把原来那份原样留着
    // 桌面版跟苹果说一声：地方不够的时候别清这份。别的浏览器可能弹窗问人，不去打扰
    if ('standalone' in navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    G.bus.on('day:end', Sv.night);
    for (const evt of ['day:start', 'build:start', 'build:done', 'quest:claimed']) G.bus.on(evt, () => Sv.now(evt));
    Sv.initCloud();
  };
})(globalThis.G = globalThis.G || {});
