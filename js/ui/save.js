// 存档：本机（localStorage）加云端（每个玩家自己的一份文档）。
// 读写失败不影响游戏，只在设置里如实显示。云端什么时候读、问、写，规则在 base/cloudsync.js。
// 每晚睡下留一个存档点；手里的、存着的，换掉哪一份以前都先留底，都换得回来：规矩在 base/carry.js，按钮在 ui/carry.js。
(function (G) {
  'use strict';

  const C = G.Carry;
  const KEY = 'yuhuo-xiaoguan.save.v1';
  const LAST_KEY = 'yuhuo-xiaoguan.last';            // 同一份再存一遍，旧版不认识这一处，见 settle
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
  let known = '';                  // 这边上回读的、存的那份原文；存着的和它不一样，就是别的页面接着玩过
  let stale = false;               // 该看一眼了：存着的还是不是这边那份
  let rival = false;               // 旧标签页盖上来过一份，还没跟她说：留底里那一条记着 ask，说过了才抹掉
  let asked = 0;                   // 为旧标签页问过她了，答的是第几天的：同一天只问一回
  let wild = false;                // KEY 里是旧标签页写的，又留不下底：先不碰它
  let deaf = false;                // 有一处没读着。没读着不等于没有：这一回什么都不写，下回再说
  let owed = [];                   // 读不出来、又没地方留底的，先攥在手里：没收好以前，不盖掉存着的那份
  let timer = 0;
  let sync = null;                 // 云端同步（连上以后才有）
  /** 在 Claude 的网页框里：那儿不让下载、不让弹分享单，也不让读剪贴板。 */
  Sv.boxed = () => !!window.claude;

  function openStore() {
    let ls = null;
    try {
      ls = window.localStorage;
      const probe = KEY + '.probe';
      ls.setItem(probe, '1');
      ls.removeItem(probe);
      return ls;
    } catch (e) { /* 写不进：是满了，还是干脆不让存 */ }
    try { return ls.getItem(KEY) || ls.getItem(LAST_KEY) ? ls : null; } catch (e) { return null; }      // 满了的，存着的照样读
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
  const read = (key) => { try { return store.getItem(key) || ''; } catch (e) { deaf = true; return ''; } };
  const write = (key, text) => { try { if (!deaf) store.setItem(key, text); return !deaf; } catch (e) { return false; } };
  const drop = (key) => { try { store.removeItem(key); } catch (e) { /* 存不了也删不了，不要紧 */ } };

  // ---------- 同一个浏览器开了几页 ----------
  // 新版的几页：最后点了「继续游戏」的那页说了算，别的页面看见存着的不是自己那份了，就让，见 newer。不比谁玩得久：屋里钟不走。
  // 旧标签页，就是更新以前打开、还开着的（2.4 和以前的）：走开时拿手里的就写，不看别人存过没有，老进度会盖上来，见 settle。
  /** 新版存的，结尾都多一个换行、一串空白，旧版读得懂、写不出来：拿它认是谁写的。那串空白一页一个样，网页更新以后接着玩的，还用原来那个。 */
  let mark = '\n' + Array.from({ length: 24 }, () => (Math.random() < 0.5 ? ' ' : '\t')).join('');
  /** 网页要更新了：手里这份交给新的那一页，连同记号。停在标题页的不用，存着的就是最新的。 */
  Sv.hand = () => (G.UI.titleShown() ? {} : { state: JSON.parse(G.serialize(G.Sim.snapshot())), mark });
  const sign = (snap) => G.serialize(snap) + mark, ours = (raw) => raw.includes('\n');
  /** 存着的这份，是不是别的页面存的。 */
  const foreign = (raw) => !!raw && raw !== known && !raw.endsWith(mark);
  /** 留底里已经有这一份了。 */
  const held = (raw) => Sv.kept().some((k) => C.same(k.raw, raw));
  /**
   * 每回都存两处，旧版只认识 KEY。对不上就理顺，返回往后算数的那份原文。
   * KEY 里是新版写的，那是存到一半断了，LAST 的才是新的。是旧标签页盖上来的：这边还没往下玩过，就接着玩得久的；
   * 玩过了，就还是这边的，它那份收进留底，跟她说，见 meet。
   */
  const settle = () => {
    deaf = false;
    const now = read(KEY), last = read(LAST_KEY) || (ours(now) ? '' : now && known);      // 地方不够没另存的，手里记着的也算
    wild = false;
    if (!last) { if (now) write(LAST_KEY, now); return now; }                             // 头一回用新版
    if (now === last) return last;
    if (now && !ours(now) && !C.same(now, last)) {
      const seen = held(now);
      if (!ours(last) && C.more(C.card(now), C.card(last)) >= 0) { if (!held(last)) keep(last, 'old'); write(LAST_KEY, now); return now; }
      if (!seen && !keep(now, 'old', true)) { wild = true; return last; }
      rival = true;
    }
    write(KEY, last);
    return last;
  };
  /** 旧标签页那几份里还没跟她说过的，玩得最久的一份；一样久的，要后来的。 */
  const unsaid = () => Sv.kept().filter((k) => k.ask).reduce((a, b) => (a && C.more(C.card(a.raw), C.card(b.raw)) >= 0 ? a : b), null);
  const plain = ({ raw, why, at }) => ({ raw, why, at });
  /** 两份哪儿不一样，钮上就写哪儿。不说这边那边：旧标签页刷新一下，就反过来了。 */
  const which = (a, b) => {
    const at = G.fmtTime(a.clock);
    return a.day !== b.day ? `用第 ${a.day} 天的` : at !== G.fmtTime(b.clock) ? `用${at} 的` : a.coins !== b.coins ? `用 ${a.coins} 金币的` : a.savedAt > b.savedAt ? '用后存的' : '用先存的';
  };
  /**
   * 旧标签页也存了一份，已经在留底里了。老的，告诉她就行；同一天的、玩得更久的，都可能是她要的，问一声，没答的下回打开接着问。
   * 绿的钮是玩得久的那份。手上正玩着的，那边得多玩出一个钟头：屋里钟不走，这边可能忙了半天。
   */
  const meet = () => {
    const k = unsaid(), c = k && C.card(k.raw), l = localSummary();
    const over = (day) => { asked = day; rival = false; shelf(Sv.kept().map(plain)); };
    if (!k) { rival = false; return; }                       // 说过了
    if (!c || c.day < l.day || c.day <= asked) {
      const say = '更新以前打开的页面又存了一份，收进留底了。它要是还开着，就关掉吧';
      over(asked);
      if (G.UI.titleShown()) G.UI.showTitle(true, say); else G.UI.toast(say, 'warn');
      return;
    }
    const line = (x) => `第 ${x.day} 天 ${G.fmtTime(x.clock)} · ${x.coins} 金币（${ago(x.savedAt)}保存）`;
    const far = C.more(c, l) >= (G.UI.titleShown() ? 0 : 1), [a, b] = far ? [c, l] : [l, c], stay = () => over(c.day);
    const go = () => {
      settle();                                              // 问着话的工夫，那边可能又往下玩了
      const q = unsaid(), s = q && G.deserialize(q.raw);
      rival = false;
      if (!q) { stale = true; return; }                      // 在别的页面里答过了，兴许又玩了几天：换上那页的
      asked = C.card(q.raw).day;
      if (s && Sv.swap(s, 'carry', `接上了，第 ${s.day} 天`, q)) return;
      over(asked);
      G.UI.toast('那份有地方坏了，打不开。原样收进了留底', 'warn');
    };
    G.Panels.confirm({
      title: '有两份进度',
      text: `更新以前打开的那个页面也往下玩了，用哪一份？\n${line(a)}\n${line(b)}\n没选的那份${Sv.fate()}。那个页面要是还开着，就关掉它。`,
      yes: which(a, b), no: which(b, a), danger: false, onYes: far ? go : stay, onNo: far ? stay : go,
    });
  };
  /**
   * 看一眼：存着的不是这边那份了，就换上它，往后接着它存。手里还没存的先留底，留不下就先不换；
   * 那份打不开也不换，拿手里的存回去。返回换没换。
   * 接手的那页总是接着存着的往下玩，不会倒退。倒退了，是它没看见这边刚存的（两页隔着几毫秒）就盖了上来：这边那份也先留底。
   */
  Sv.newer = () => {
    const was = known, now = settle();
    rival = rival || Sv.kept().some((k) => k.ask);           // 上回问着话页面就没了、在别的页面里问了没答的：接着问
    if (!foreign(now)) return false;
    const raw = Sv.raw(), odd = !G.UI.titleShown() && !C.same(raw, known), back = C.more(C.card(raw), C.card(now)) > 0 && !held(raw);
    if (raw && (odd || back) && !keep(raw, 'tab')) { failed(); return false; }
    const s = Sv.loadLocal(), ok = !!s && G.Main.begin(s);
    if (s && !ok) Sv.spoiled();
    if (!ok && !G.isBlank(G.state) && !Sv.now('back')) known = was;
    return ok;
  };
  /** 页面切走（away）、切回来：走的时候存一次，回来看一眼。该让的当场就让，后台的页面说没就没。 */
  Sv.turn = (away) => {
    if (!away) stale = true;
    else if (!G.UI.titleShown()) Sv.now('hidden');          // 停在标题页，没什么好存的
    if (stale) Sv.update(0);
  };
  /** 别的页面刚存过一份，浏览器来说了一声。停在标题页的，那边换了日子才跟着换：半分钟存一回，不能回回重摆一局。 */
  Sv.look = () => { if (!G.UI.titleShown() || (C.card(read(LAST_KEY)) || G.state).day !== G.state.day) stale = true; };

  // ---------- 留底 ----------
  /** 留底的几份，新的在前：{ raw 原文, why, at }。 */
  Sv.kept = () => { try { return owed.concat(JSON.parse(read(KEPT_KEY) || '[]')); } catch (e) { return owed; } };
  const shelf = (list) => { const ok = write(KEPT_KEY, JSON.stringify(list)); if (ok) owed = []; return ok; };
  const keep = (raw, why, ask) => {
    const list = C.keep(Sv.kept(), raw, why, Date.now());
    if (ask) list[0].ask = true;
    const ok = shelf(list);
    if (!ok && why === 'broken') owed = [list[0]];
    return ok;
  };
  /** 要换掉手里这份了：手里的（记作 why），还有别的页面接着玩过的，都放进留底。but 先从单子里拿走要换上的那条。返回原来的、新的两张单子。 */
  const part = (why, but = (list) => list) => {
    const now = settle(), was = Sv.kept(), raw = Sv.raw();                // 先理顺再拿单子：理的时候也会往里放
    let list = but(was);
    if (now && !C.same(now, known)) list = C.keep(list, now, 'tab', Date.now());
    if (raw) list = C.keep(list, raw, why, Date.now());
    return [was, list];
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
    let s;
    try { s = G.Sim.snapshot(); } catch (e) { return known; }
    if (G.isBlank(s)) return '';
    return known && G.UI.titleShown() ? known : G.serialize(s);
  };

  /**
   * 换上另一份接着玩：云端的、搬进来的、留底的（from 是它在留底里的那一条）。
   * 换下来的这份先进留底；换回来的那条，新的真存好了才从留底里拿走，存档点不拿。
   * 这一份有地方坏了、开不了局，返回 false，接着玩原来那份。
   */
  Sv.swap = (state, reason, said, from) => {
    const once = from && !C.OWN[from.why], but = (list) => (once ? list.filter((k) => k.at !== from.at || k.raw !== from.raw) : from && from.ask ? list.map(plain) : list);
    const [was, list] = part('swap', but);
    if (!safe(!wild && shelf(once ? list.concat(from) : list))) return true;
    if (!G.Main.begin(state)) { shelf(was); return false; }
    known = settle();                                       // 存着的留过底了，往后以这边的为准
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

  /** 写进存着的两处。LAST 在前：写到一半页面没了，留下的也是新的。只放得下一份，就只写 KEY，LAST 也别留着老的来对。 */
  const put = (text) => {
    const ok = write(LAST_KEY, text);
    if (wild || deaf) return ok;
    if (!ok) drop(LAST_KEY);
    return write(KEY, text) || ok;
  };
  /** 没存上：头一回跟她说一声。 */
  const failed = () => {
    if (status.local !== 'error') G.UI.toast('这回没存上。去设置里点「搬存档」，存成文件留一份', 'warn');
    status.local = 'error';
  };
  /** 马上存一次。返回是否存到了本机。 */
  Sv.now = (reason) => {
    if (!G.state) return false;
    timer = 0;
    if (foreign(settle())) { stale = true; return false; }                   // 别的页面接着玩过了：下一帧就让
    let snap;
    try { snap = G.Sim.snapshot(); } catch (e) { return false; }
    const text = sign(snap), ok = !!store && (!owed.length || shelf(Sv.kept())) && put(text);
    if (ok) {
      known = text;
      status.local = 'ok';
      status.savedAt = snap.savedAt;
    } else if (store) failed();
    // 刚点“开始/继续游戏”时不往云端写：这一刻还没有新进度。
    // （还没玩过的开局数据什么时候都不会写上去，这条规则在 base/cloudsync.js 里。）
    if (sync && reason !== 'start') sync.save(snap, reason);
    return ok;
  };

  /** 睡下了：存好（读回来是第二天一早），再单留一份当存档点。 */
  Sv.night = () => { status.night = Sv.now('day:end') && keep(known, 'night'); };

  /** 从头来：眼下这份先留底，再清掉。返回清没清。 */
  Sv.wipe = () => {
    const [, list] = part('new');
    if (!safe(!wild && shelf(list))) return false;
    drop(KEY);
    drop(LAST_KEY);
    mine('');
    return true;
  };

  Sv.update = (dt) => {
    const title = G.UI.titleShown();
    if (stale && !(title && G.Panels.isOpen())) {      // 标题页上正搬着存档、正问着话，等弄完
      stale = false;
      if (Sv.newer()) {                                // 回到标题页，写着最新的日子，点了继续就接着那份；云端压着没传的也换成这份
        G.UI.showTitle(true, title ? '' : '在另一个页面里接着玩了。点「继续游戏」，就换回这一页。');
        if (sync) sync.save(G.Sim.snapshot(), 'newer');
      }
    }
    if (rival && !G.Panels.isOpen()) meet();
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
    off: '未登录，目前仅存在本机',
  };
  /** 给设置面板看的文字。 */
  Sv.describe = () => ({
    local: status.local === 'ok' ? `已保存 · ${ago(status.savedAt)}`
      : status.local === 'off' ? '这台设备不让保存，关掉页面进度会丢'
        : status.local === 'error' ? '保存失败了，稍后会再试' : '',
    cloud: status.cloud === 'ok'
      ? (sync && sync.syncedAt() ? `已同步 · ${ago(sync.syncedAt())}` : Sv.synced() ? '已同步' : '已连接，有新进度就同步')
      : (status.cloud === 'off' && !(typeof window !== 'undefined' && window.LanternCloud) ? '' : CLOUD_TEXT[status.cloud] || ''),
  });

  // ---------- 云端 ----------
  let activeCloudUid = '';
  function deviceId() {
    let id = read(DEVICE_KEY);
    if (!id) {
      id = 'd-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      write(DEVICE_KEY, id);                     // 存不了就每次换一个，云端有进度时会多问一句
    }
    return id;
  }
  const seenKey = () => (activeCloudUid ? `${SEEN_KEY}.${activeCloudUid}` : SEEN_KEY);
  const seen = {
    get: () => { const t = read(seenKey()); return t ? Number(t) : null; },
    set: (v) => write(seenKey(), String(v)),
  };

  /** 本机这份进度的摘要，给询问框用。fresh：这台设备上还没真正玩过。 */
  function localSummary() {
    const s = G.state;
    return {
      day: s.day, clock: s.clock, coins: s.coins, level: s.buildings.restaurant, savedAt: status.savedAt,
      fresh: G.isBlank(s),
    };
  }

  /** 云端状态变了：设置、账号面板和标题页跟着更新。搬存档那块不重画：框里可能正贴着东西。 */
  function repaint() {
    if (['settings', 'account'].includes(G.Panels.current())) G.Panels.freshen();
    if (G.UI.syncTitleAccount) G.UI.syncTitleAccount();
  }

  /** 云里的是不是跟这儿一样新了。 */
  Sv.synced = () => status.cloud === 'ok' && !!sync && sync.same();
  /** 本机存着的那份，几页里最新的。标题页上手里的可能还是前天的，不能拿它往云端交。 */
  const stored = () => { const raw = settle(); return raw ? G.deserialize(raw) : null; };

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

  function startCloudSync(uid, ref) {
    if (!G.CloudSync || !ref) { status.cloud = 'off'; repaint(); return; }
    if (sync) { try { sync.stop(); } catch (e) { /* ignore */ } sync = null; }
    activeCloudUid = uid || '';
    sync = G.CloudSync.create({
      ref,
      device: deviceId(),
      version: G.SAVE_VERSION,
      now: () => Date.now(),
      parse: (blob) => G.deserialize(blob),
      snapshot: () => (G.UI.titleShown() && stored()) || G.Sim.snapshot(),
      stored,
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
  }

  /** 登录后由 ui/account.js 接入 Firebase Firestore 云端文档。 */
  Sv.connectCloud = (uid, ref) => {
    if (!uid || !ref) { Sv.disconnectCloud(); return; }
    startCloudSync(uid, ref);
  };

  /** 退出登录后停止云同步，本机存档保持不变。 */
  Sv.disconnectCloud = () => {
    activeCloudUid = '';
    if (sync) { try { sync.stop(); } catch (e) { /* ignore */ } sync = null; }
    status.cloud = 'off';
    repaint();
  };

  /** 马上存一次，也往云端传。停在标题页的没有新进度，只传存着的那份，不在本机另存。返回本机存着没有。 */
  Sv.forceCloudSync = () => {
    const title = G.UI.titleShown(), ok = title ? status.local === 'ok' : Sv.now('manual');
    if (sync && title) sync.save(stored(), 'manual');
    if (sync) sync.tick();
    return ok;
  };

  /**
   * 连接云端存档。支持 Firebase 账号（由 ui/account.js 接入）和 Claude 平台内置能力；
   * 未登录或离线时照常只用本机存档。
   */
  Sv.initCloud = () => {
    const c = window.claude;
    if (!c || typeof c.use !== 'function' || !G.CloudSync) { status.cloud = 'off'; return; }
    status.cloud = 'pending';
    Promise.all([c.use('db'), c.use('user')]).then(([db, user]) => {
      if (!db || !user) { status.cloud = 'off'; return null; }
      return user.id().then((uid) => {
        if (!uid) { status.cloud = 'off'; return; }
        const doc = db.doc('data/users/' + uid + '/save');
        startCloudSync('', { onSnapshot: (next, error) => doc.onSnapshot(next, error), set: (body) => doc.set(body) });      // 这儿的 set 只收一份内容，多给的传不过去
      });
    }).catch(() => { status.cloud = 'error'; });
  };

  /** from 是更新以前那一页的记号。 */
  Sv.init = (from) => {
    if (from) mark = from;
    if (!store && (store = openStore())) {                  // 更新后接着玩的没走 loadLocal：不是自己存的，就是别的页面接着玩过。从旧版更新来的没有记号，看是不是前后脚
      const now = settle(), c = C.card(now), d = c && c.day === G.state.day ? c.clock - G.state.clock : NaN;
      if (from ? !foreign(now) : d > -2 && d < 0.1) mine(now);
    }
    stale = true;                                            // 开了局头一帧就看一眼：有没有问了没答的
    if (!store) status.local = 'off';
    else if (read(BUILD_KEY) !== G.BUILD && (!known || status.lost || keep(known, 'build'))) write(BUILD_KEY, G.BUILD);      // 换了新版：先把原来那份原样留着
    // 桌面版跟苹果说一声：地方不够的时候别清这份。别的浏览器可能弹窗问人，不去打扰
    if ('standalone' in navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    G.bus.on('day:end', Sv.night);
    for (const evt of ['day:start', 'build:start', 'build:done', 'quest:claimed']) G.bus.on(evt, () => Sv.now(evt));
    Sv.initCloud();
  };
})(globalThis.G = globalThis.G || {});
