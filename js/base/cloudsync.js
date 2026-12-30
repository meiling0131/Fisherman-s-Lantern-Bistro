// 云端同步：什么时候算读到了、什么时候要问玩家、什么时候可以写。
// 不依赖 DOM：云端文档引用、时钟、询问框都由外面（ui/save.js）交进来，方便测试。
//
// 几条底线：
//   1. 云端第一次给出确切回答之前，绝不写云端（否则会用新游戏盖掉另一台设备的进度）。
//   2. 云端有一份本机没见过的进度时，先问玩家用哪份，回答之前不写。写的那一刻也再看一眼：断网那阵别处可能接着玩了。
//      见过的，要是比本机存着的还新，也问：本机满了没存下、只传了上去的，不能拿旧的盖。
//   3. 同一时间只有一个写入在途；两次写入至少隔 20 秒；内容没变不写。
//   4. 还没玩过的开局数据（空白档）从不写云端；云端那份要是空白档，就当它不存在。
//   5. 一连上，本机存着的比云端新就当场补上去：登录完就关页面的，云里也得有。
(function (G) {
  'use strict';

  const C = (G.CloudSync = {});
  C.EVENT_GAP = 20000;      // 两次写入至少间隔（毫秒）
  C.AUTO_GAP = 90000;       // 定时自动存档写云端的间隔
  C.RETRY_GAP = 3000;       // 写失败后多久重试一次（外面可以再加一点随机量）
  C.BACKOFF = 60000;        // 被限流后退避多久
  C.SLOW = 10000;           // 多久没连上就如实告诉玩家
  C.RELISTEN = 30000;       // 监听建立失败，多久后重连一次

  // 这些错误重试也没用：这次访问不再碰云端。值是显示给玩家看的状态。
  const FATAL = {
    invalid_argument: 'readonly', not_granted: 'readonly',
    capability_disabled: 'error', capability_removed: 'error', transform_error: 'error',
    revoked: 'error', quota_exceeded: 'full',
  };

  /** 键按顺序排好的 JSON：同样的内容一定得到同样的字符串。 */
  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') {
      return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    }
    return JSON.stringify(v === undefined ? null : v);
  }

  /** 给询问框和云端文档用的摘要。 */
  C.summary = (s) => ({ day: s.day, coins: s.coins, level: s.buildings.restaurant, savedAt: s.savedAt || 0 });

  /** 内容指纹：不算时钟和保存时间，它们一直在走，不代表有新进度。 */
  C.fingerprint = (s) => canon(Object.assign({}, s, { savedAt: 0, clock: 0 }));

  /**
   * deps:
   *   ref        云端文档引用：onSnapshot(next, error)；set(body, may)，may(云端现在那份) 说能不能盖。
   *              写以前能先看一眼的，不能盖就别写，报 { code: 'conflict', doc: 云端那份 }
   *   device     这台设备的编号
   *   version    当前存档版本号
   *   now()      毫秒时钟
   *   parse(blob) -> 状态 | null
   *   snapshot() -> 本机当前状态（玩家选“留用本机”时要写上去）
   *   stored()   可选 -> 本机存着的那份状态，没有是 null（一连上拿它和云端比）
   *   local()    -> 本机进度摘要 { day, coins, level, savedAt, fresh }
   *   seen       { get(), set(savedAt) }：本机见过（写过、读过或拒绝过）的云端版本，要能跨页面保存
   *   ask(info, answer)  询问玩家：info 里 cloud、local 是两边的摘要，state 是云端那份；answer(true) 读取云端，answer(false) 留用本机
   *   load(state)        把云端那份交给游戏
   *   status(s)          状态变化：pending / slow / ok / ask / error / readonly / full / newer / off
   *   synced(at)         可选：“上次同步”的时间变了（界面好跟着更新）
   *   blank(state)       可选：这份状态是不是还没玩过的开局数据
   *   jitter()           可选：重试前额外等的毫秒数
   */
  C.create = (deps) => {
    const ref = deps.ref;
    const device = deps.device;
    let phase = 'wait';                // wait 等云端回答 | ask 等玩家选 | ready 可以写 | off 这次访问不用云端
    let shown = null;
    let unsub = null;
    let startedAt = 0, slowTold = false;
    let relistenAt = 0, relistened = false;
    let lastWrite = -Infinity, holdUntil = 0;
    let busy = false;
    let dirty = null;                  // 等着写的最新一份：{ snap, auto }
    let retry = null;                  // 写失败后等着重试的：{ snap, at }
    let lastPrint = null;              // 云端现在那份的内容指纹
    let syncedAt = 0;
    let pending = null;                // 正在问玩家的那份：{ doc, state }
    let askToken = 0;
    const mine = new Set();            // 不用管的 savedAt：这个页面自己写的，还有读不出来的、空白的

    function setStatus(s) {
      if (s === shown) return;
      shown = s;
      if (deps.status) deps.status(s);
    }

    const isBlank = (state) => !!(deps.blank && deps.blank(state));
    /** 本机存着的那份；没有、读不出来是 null。 */
    const kept = () => { try { return deps.stored ? deps.stored() : null; } catch (e) { return null; } };

    function markSynced() {
      syncedAt = deps.now();
      if (deps.synced) deps.synced(syncedAt);
    }

    function turnOff(status) {
      phase = 'off';
      dirty = null; retry = null; pending = null; relistenAt = 0;
      if (unsub) { try { unsub(); } catch (e) { /* 已经断了 */ } unsub = null; }
      setStatus(status);
    }

    function ready() {
      phase = 'ready';
      setStatus('ok');
      const s = dirty ? null : kept();
      if (s && !isBlank(s)) dirty = { snap: s, auto: false };      // 和云端一样的，flush 里不会再写
      flush(deps.now());
    }

    /** 云端现在这份能不能盖：没有的、见过的、这台设备写的、不用管的。 */
    const may = (doc) => !doc || (!(doc.v > deps.version) && (doc.savedAt === deps.seen.get() || mine.has(doc.savedAt) || doc.device === device));

    function write(snap, print, isRetry) {
      busy = true;
      lastWrite = deps.now();
      const body = {
        v: deps.version, device,
        savedAt: snap.savedAt || 0, day: snap.day, coins: snap.coins, level: snap.buildings.restaurant,
        blob: G.serialize(snap),
      };
      mine.add(body.savedAt);
      let p;
      try { p = Promise.resolve(ref.set(body, may)); } catch (e) { p = Promise.reject(e); }
      p.then(() => {
        busy = false;
        if (phase === 'off') return;
        lastPrint = print;
        deps.seen.set(body.savedAt);
        setStatus(phase === 'ask' ? 'ask' : 'ok');
        markSynced();
      }, (e) => {
        busy = false;
        mine.delete(body.savedAt);
        if (phase === 'off') return;
        const code = e && e.code;
        if (FATAL[code]) { turnOff(FATAL[code]); return; }
        if (code === 'conflict') {                                  // 别处刚接着玩过：这份先留着，去问
          if (!dirty) dirty = { snap, auto: false };
          hear(e.doc);
          return;
        }
        if (code === 'resource_exhausted') {
          holdUntil = deps.now() + C.BACKOFF;
          if (!dirty) dirty = { snap, auto: false };
          setStatus('error');
          return;
        }
        // 暂时连不上（没见过的错误码也这么办）：稍等重试一次，再不行就等下一次存档
        if (!isRetry) retry = { snap, at: deps.now() + C.RETRY_GAP + (deps.jitter ? deps.jitter() : 0) };
        else setStatus('error');
      });
    }

    function flush(now) {
      if (phase !== 'ready' || busy || !dirty) return;
      if (now < holdUntil) return;
      if (now - lastWrite < (dirty.auto ? C.AUTO_GAP : C.EVENT_GAP)) return;
      const d = dirty;
      dirty = null; retry = null;
      const print = C.fingerprint(d.snap);
      if (print === lastPrint) return;
      write(d.snap, print, false);
    }

    function answer(token, useCloud) {
      if (token !== askToken || phase !== 'ask' || !pending) return;
      const p = pending;
      pending = null;
      askToken++;
      deps.seen.set(p.doc.savedAt);
      phase = 'ready';
      setStatus('ok');
      if (useCloud) {
        lastPrint = C.fingerprint(p.state);
        dirty = null; retry = null;
        deps.load(p.state);
        markSynced();
      } else {
        // 玩家决定用本机这份：马上写上去，免得另一台设备以为云端那份还作数。
        // 本机要是还没玩过就不写：等新的一局有了进度再盖掉云端那份。
        const snap = deps.snapshot();
        if (isBlank(snap)) return;
        dirty = { snap, auto: false };
        lastWrite = -Infinity;
        flush(deps.now());
      }
    }

    /** 云端有一份本机没见过的进度。读得出来就问玩家。 */
    function consider(doc) {
      let state = null;
      try { state = deps.parse(doc.blob); } catch (e) { state = null; }
      // 读不出来，或者只是一份没玩过的开局数据：当它没有，等下一次存档盖掉
      if (!state || isBlank(state)) { mine.add(doc.savedAt); if (phase === 'wait') ready(); return; }
      pending = { doc, state };
      phase = 'ask';
      setStatus('ask');
      const token = ++askToken;
      const cloud = Object.assign(C.summary(state), { savedAt: doc.savedAt || 0 });
      deps.ask({ cloud, local: deps.local(), state }, (useCloud) => answer(token, !!useCloud));
    }

    function onSnap(snap) {
      if (phase === 'off' || !snap) return;
      const meta = snap.metadata || {};
      if (meta.hasPendingWrites || meta.fromCache) return;       // 只认云端确切的回答
      hear(snap.exists ? snap.data() : null);
    }

    /** 云端那份 state 见过，可本机存着的 s 赶不上它：没存着，存得更早，或者天数还少（先接着旧的玩了两下）。 */
    const ahead = (doc, state, s) => !s || (C.fingerprint(s) !== C.fingerprint(state) && ((s.savedAt || 0) < doc.savedAt || (!isBlank(s) && s.day < state.day)));

    /** 知道云端现在是哪一份了。 */
    function hear(doc) {
      if (!doc) { if (phase === 'wait') ready(); return; }
      if (typeof doc.v === 'number' && doc.v > deps.version) { turnOff('newer'); return; }
      const known = doc.savedAt === deps.seen.get() || mine.has(doc.savedAt);
      if (phase === 'wait') {
        if (!known) { consider(doc); return; }
        let state = null;
        try { state = deps.parse(doc.blob); } catch (e) { /* 读不出来就照常写 */ }
        if (state && deps.stored && ahead(doc, state, kept())) { consider(doc); return; }
        if (state) lastPrint = C.fingerprint(state);      // 记下它的内容，本机没有新进度就不用再写一遍
        ready();
        return;
      }
      // 玩到一半：自己写的、同一台设备写的、已经问过的都不用管
      if (known || doc.device === device) return;
      if (phase === 'ask' && pending && pending.doc.savedAt === doc.savedAt) return;
      consider(doc);
    }

    function onErr(e) {
      unsub = null;
      if (phase === 'off') return;
      const code = e && e.code;
      if (!FATAL[code] && code !== 'resource_exhausted' && !relistened) {
        relistened = true;
        relistenAt = deps.now() + C.RELISTEN;
        return;
      }
      turnOff(FATAL[code] === 'readonly' || FATAL[code] === 'full' ? FATAL[code] : 'error');
    }

    function listen() {
      try { unsub = ref.onSnapshot(onSnap, onErr); } catch (e) { turnOff('error'); }
    }

    return {
      start() {
        startedAt = deps.now();
        setStatus('pending');
        listen();
      },
      stop() { turnOff('off'); },
      /** 本机刚存了一次档：记下来，能写的时候写。 */
      save(snap, reason) {
        if (phase === 'off' || !snap || isBlank(snap)) return;
        const auto = reason === 'auto';
        dirty = { snap, auto: dirty ? dirty.auto && auto : auto };
        flush(deps.now());
      },
      /** 每帧（或定时）调一次：到点了就写、重试、重连。 */
      tick() {
        if (phase === 'off') return;
        const now = deps.now();
        if (relistenAt && now >= relistenAt) { relistenAt = 0; listen(); }
        if (phase === 'wait' && !slowTold && now - startedAt >= C.SLOW) { slowTold = true; setStatus('slow'); }
        if (retry && phase === 'ready' && !busy && now >= retry.at) {
          const snap = dirty ? dirty.snap : retry.snap;
          retry = null; dirty = null;
          write(snap, C.fingerprint(snap), true);
          return;
        }
        flush(now);
      },
      phase: () => phase,
      status: () => shown,
      /** 云里的是不是跟这儿一样新了：没有正在传的，也没有等着传的。 */
      same: () => phase === 'ready' && lastPrint !== null && !busy && !dirty && !retry,
      syncedAt: () => syncedAt,
    };
  };
})(globalThis.G = globalThis.G || {});
