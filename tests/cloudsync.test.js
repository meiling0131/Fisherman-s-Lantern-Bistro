'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh } = require('./helpers');

const settle = () => new Promise((r) => setImmediate(r));

/** 一份假的云端文档引用：记下写入，快照和写入结果都由测试来推。 */
function fakeRef() {
  const ref = {
    writes: [], pending: [], subs: 0, unsubs: 0,
    onSnapshot(next, error) { ref.next = next; ref.error = error; ref.subs++; return () => { ref.unsubs++; }; },
    set(data, may) {
      ref.may = may;
      ref.writes.push(JSON.parse(JSON.stringify(data)));
      return new Promise((res, rej) => ref.pending.push({ res, rej }));
    },
    emit(doc, meta) {
      ref.next({
        id: 'save', exists: !!doc, data: () => (doc ? Object.freeze(doc) : undefined),
        metadata: Object.assign({ fromCache: false, hasPendingWrites: false }, meta),
      });
    },
    async ok() { ref.pending.shift().res(); await settle(); },
    async fail(code, doc) { ref.pending.shift().rej({ code, message: code, doc }); await settle(); },
  };
  return ref;
}

/** 一份存档状态。 */
function snap(day, more) {
  const s = fresh();
  s.day = day;
  s.savedAt = 1000 + day;
  return Object.assign(s, more || {});
}
/** 这份状态存到云端是什么样。 */
const docOf = (s, device) => ({
  v: G.SAVE_VERSION, device, savedAt: s.savedAt, day: s.day, coins: s.coins,
  level: s.buildings.restaurant, blob: G.serialize(s),
});

function make(opts) {
  opts = opts || {};
  const ref = fakeRef();
  const env = { now: 1e6, seen: opts.seen == null ? null : opts.seen, asks: [], loaded: [], statuses: [], synced: [] };
  const sync = G.CloudSync.create({
    ref,
    device: opts.device || 'dev-A',
    version: G.SAVE_VERSION,
    now: () => env.now,
    parse: (blob) => G.deserialize(blob),
    snapshot: opts.snapshot || (() => snap(1)),
    stored: opts.stored,
    local: opts.local || (() => ({ day: 1, coins: 30, level: 1, savedAt: 0, fresh: true })),
    seen: { get: () => env.seen, set: (v) => { env.seen = v; } },
    ask: (info, answer) => env.asks.push({ info, answer }),
    load: (state) => env.loaded.push(state),
    status: (s) => env.statuses.push(s),
    synced: (at) => env.synced.push(at),
    blank: (s) => G.isBlank(s),
  });
  sync.start();
  return { ref, env, sync };
}
const last = (list) => list[list.length - 1];

// ---------- 本机没存下，只有云端存上的 ----------

test('云里那份见过，可比本机存着的新：上回本机满了没存下，只传了上去。打开先问，不拿旧的盖', async () => {
  const cloud = snap(40), { ref, env, sync } = make({ seen: cloud.savedAt, stored: () => snap(36) });
  ref.emit(docOf(cloud, 'dev-A'));
  assert.deepEqual([sync.phase(), env.asks.length, ref.writes.length], ['ask', 1, 0]);
  last(env.asks).answer(true);
  assert.deepEqual([env.loaded.map((s) => s.day), ref.writes.length, sync.same()], [[40], 0, true]);
});

test('本机一份也没存下的，照样问；答了从头来、又还没玩，不说成跟云里一样', () => {
  const cloud = snap(40), { ref, env, sync } = make({ seen: cloud.savedAt, stored: () => null });
  ref.emit(docOf(cloud, 'dev-A'));
  assert.deepEqual([env.asks.length, ref.writes.length], [1, 0]);
  last(env.asks).answer(false);
  assert.deepEqual([ref.writes.length, sync.same()], [0, false]);
});

test('网慢，先接着旧的玩了两下才连上：存的时候新了，天数还是云里的多，也得问', () => {
  const cloud = snap(40), old = snap(36, { savedAt: 9e9 }), { ref, env } = make({ seen: cloud.savedAt, stored: () => old, snapshot: () => old });
  ref.emit(docOf(cloud, 'dev-A'));
  assert.deepEqual([env.asks.length, ref.writes.length], [1, 0]);
  last(env.asks).answer(false);
  assert.deepEqual(ref.writes.map((w) => w.day), [36], '她说用这份，就用这份');
});

test('这些不问：内容一样、只是存的时候早；自己从头来的，还没玩出什么', () => {
  const cloud = snap(40);
  for (const mine of [snap(40, { savedAt: 5 }), snap(1, { savedAt: 9e9 })]) {
    const { ref, env, sync } = make({ seen: cloud.savedAt, stored: () => mine });
    ref.emit(docOf(cloud, 'dev-A'));
    assert.deepEqual([sync.phase(), env.asks.length, ref.writes.length], ['ready', 0, 0]);
  }
});

// ---------- 什么时候可以写 ----------

test('云端首次读取返回前，绝不写云端', () => {
  const { ref, env, sync } = make();
  assert.equal(sync.phase(), 'wait');
  sync.save(snap(2), 'day:end');
  env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 0);
  assert.equal(sync.phase(), 'wait');
});

test('缓存里说“没有存档”不算数：继续等确切的回答', () => {
  const { ref, env, sync } = make();
  ref.emit(null, { fromCache: true });
  sync.save(snap(2), 'day:end');
  env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 0);
  assert.equal(sync.phase(), 'wait');
  ref.emit(null);                                   // 确切的回答：云端确实没有
  sync.tick();
  assert.equal(sync.phase(), 'ready');
  assert.equal(ref.writes.length, 1, '等着的那份存档现在写上去了');
});

test('连上以后不会自己写入开局数据：没有存档事件就不写', () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  for (let i = 0; i < 10; i++) { env.now += 30000; sync.tick(); }
  assert.equal(ref.writes.length, 0);
});

test('云端没有存档：之后的存档写上去，带设备号、摘要和整份状态', () => {
  const { ref, sync } = make();
  ref.emit(null);
  const s = snap(3, { coins: 250, savedAt: 555 });
  s.buildings.restaurant = 2;
  sync.save(s, 'day:end');
  assert.equal(ref.writes.length, 1);
  const w = ref.writes[0];
  assert.equal(w.v, G.SAVE_VERSION);
  assert.equal(w.device, 'dev-A');
  assert.equal(w.savedAt, 555);
  assert.equal(w.day, 3);
  assert.equal(w.coins, 250);
  assert.equal(w.level, 2);
  assert.deepEqual(JSON.parse(w.blob), JSON.parse(JSON.stringify(s)));
});

test('写成功后记下“本机见过这一版”，状态是已同步', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(3, { savedAt: 555 }), 'day:end');
  await ref.ok();
  assert.equal(env.seen, 555);
  assert.equal(last(env.statuses), 'ok');
  assert.equal(sync.syncedAt(), env.now);
});

// ---------- 一连上就补齐 ----------

test('头一回登录，云里还空着，本机玩过：当场就存上去，不等下一次存档；传到了才算同步好', async () => {
  const { ref, env, sync } = make({ stored: () => snap(36) });
  assert.equal(sync.same(), false);
  ref.emit(null);
  assert.deepEqual(ref.writes.map((w) => w.day), [36]);
  assert.equal(sync.same(), false, '还在路上，不能说同步好了');
  await ref.ok();
  assert.equal(sync.same(), true);
  env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 1, '一样的不重复写');
});

test('上回关页面的时候，最后一截没来得及传：下回一连上就补', () => {
  const was = snap(35), { ref } = make({ seen: was.savedAt, stored: () => snap(36) });
  ref.emit(docOf(was, 'dev-A'));
  assert.deepEqual(ref.writes.map((w) => w.day), [36]);
});

test('云端就是本机存着的这份：不用写，也算同步好了；又玩了一会儿、还没传的，就不算', () => {
  const s = snap(36), { ref, sync } = make({ seen: s.savedAt, stored: () => s });
  ref.emit(docOf(s, 'dev-A'));
  assert.deepEqual([ref.writes.length, sync.same()], [0, true]);
  sync.save(snap(37), 'day:end');
  assert.equal(sync.same(), false);
});

test('云端有没见过的进度：先问，本机存着的不抢着传', () => {
  const { ref, env, sync } = make({ stored: () => snap(36) });
  ref.emit(docOf(snap(50, { savedAt: 9e9 }), 'dev-B'));
  assert.deepEqual([ref.writes.length, env.asks.length, sync.same()], [0, 1, false]);
});

test('本机没存过、存的读不出来、还没玩过：连上了也不写', () => {
  for (const stored of [() => null, () => { throw new Error('坏的'); }, () => snap(1)]) {
    const { ref, sync } = make({ stored });
    ref.emit(null);
    assert.deepEqual([ref.writes.length, sync.phase(), sync.same()], [0, 'ready', false]);
  }
});

// ---------- 写之前再看一眼云端 ----------

test('写的时候交代清楚哪些能盖：空的、见过的、这台设备写的、空白的开局能盖，没见过的不行', () => {
  const seen = snap(5, { savedAt: 5000 }), { ref, sync } = make({ seen: 5000 });
  ref.emit(docOf(seen, 'dev-B'));
  ref.emit(docOf(snap(1, { savedAt: 6000 }), 'dev-C'));
  sync.save(snap(6), 'day:end');
  assert.deepEqual([null, docOf(seen, 'dev-B'), docOf(snap(6), 'dev-A'), docOf(snap(1, { savedAt: 6000 }), 'dev-C')].map(ref.may), [true, true, true, true]);
  assert.equal(ref.may(docOf(snap(50, { savedAt: 9e9 }), 'dev-B')), false);
  assert.equal(ref.may(Object.assign(docOf(snap(6), 'dev-A'), { v: G.SAVE_VERSION + 1 })), false, '更新的版本写的，不能拿老的盖');
});

test('写的时候撞上没见过的进度（断网那阵别处接着玩了）：不盖，当场问；选了留用本机，才盖上去', async () => {
  const { ref, env, sync } = make({ snapshot: () => snap(7), local: () => ({ day: 7, coins: 80, level: 1, savedAt: 100, fresh: false }) });
  ref.emit(null);
  sync.save(snap(6), 'day:end');
  const other = docOf(snap(50, { savedAt: 9e9 }), 'dev-B');
  await ref.fail('conflict', other);
  assert.deepEqual([sync.phase(), env.asks.length, env.asks[0].info.cloud.day, last(env.statuses)], ['ask', 1, 50, 'ask']);
  ref.emit(other);
  assert.equal(env.asks.length, 1, '监听也报了一遍，是同一份，不重复问');
  env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 1, '没答以前不写');
  env.asks[0].answer(false);
  assert.deepEqual([ref.writes.length, ref.writes[1].day, ref.may(other)], [2, 7, true]);
});

// ---------- 节流 ----------

test('两次写入至少间隔 20 秒，期间只留最新的一份', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.ok();
  env.now += 5000; sync.save(snap(3), 'build:done'); sync.tick();
  assert.equal(ref.writes.length, 1);
  env.now += 5000; sync.save(snap(4), 'quest:claimed'); sync.tick();
  assert.equal(ref.writes.length, 1);
  env.now += 9000; sync.tick();
  assert.equal(ref.writes.length, 1, '才过 19 秒');
  env.now += 1000; sync.tick();
  assert.equal(ref.writes.length, 2);
  assert.equal(ref.writes[1].day, 4, '写的是最新的那份');
});

test('同一时间只有一个写入在途', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');                    // 还没回音
  env.now += 30000; sync.save(snap(3), 'day:end'); sync.tick();
  assert.equal(ref.writes.length, 1);
  await ref.ok();
  sync.tick();
  assert.equal(ref.writes.length, 2);
  assert.equal(ref.writes[1].day, 3);
});

test('定时的自动存档至少间隔 90 秒才写云端', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.ok();
  env.now += 30000; sync.save(snap(2, { coins: 99 }), 'auto'); sync.tick();
  assert.equal(ref.writes.length, 1);
  env.now += 30000; sync.save(snap(2, { coins: 120 }), 'auto'); sync.tick();
  assert.equal(ref.writes.length, 1);
  env.now += 30000; sync.tick();
  assert.equal(ref.writes.length, 2);
  assert.equal(ref.writes[1].coins, 120);
});

test('内容没变（只有时钟和保存时间在走）不重复写', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  const a = snap(2);
  sync.save(a, 'day:end');
  await ref.ok();
  env.now += 100000;
  const b = snap(2, { clock: 9.5, savedAt: a.savedAt + 5000 });
  sync.save(b, 'hidden'); sync.tick();
  assert.equal(ref.writes.length, 1);
});

test('排着队的急事不会被后来的自动存档拖到 90 秒', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.ok();
  env.now += 5000; sync.save(snap(3), 'build:done');
  env.now += 5000; sync.save(snap(3, { coins: 77 }), 'auto');
  env.now += 10000; sync.tick();
  assert.equal(ref.writes.length, 2);
  assert.equal(ref.writes[1].coins, 77);
});

// ---------- 云端有别的进度 ----------

test('云端有别的设备存的进度：先问，回答之前不写', () => {
  const { ref, env, sync } = make({ local: () => ({ day: 2, coins: 80, level: 1, savedAt: 100, fresh: false }) });
  const other = snap(5, { coins: 900, savedAt: 5000 });
  other.buildings.restaurant = 3;
  ref.emit(docOf(other, 'dev-B'));
  assert.equal(env.asks.length, 1);
  assert.deepEqual(env.asks[0].info.cloud, { day: 5, coins: 900, level: 3, savedAt: 5000 });
  assert.equal(env.asks[0].info.local.day, 2);
  assert.equal(env.asks[0].info.state.day, 5, '整份也交出来：玩家不用它，外头好先留个底再盖掉');
  assert.equal(env.asks[0].info.local.fresh, false);
  assert.equal(sync.phase(), 'ask');
  assert.equal(last(env.statuses), 'ask');
  sync.save(snap(2), 'day:end');
  env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 0);
});

test('这台设备还没玩过而云端有存档：询问时说明本机是新游戏', () => {
  const { ref, env } = make();
  ref.emit(docOf(snap(5, { savedAt: 5000 }), 'dev-B'));
  assert.equal(env.asks.length, 1);
  assert.equal(env.asks[0].info.local.fresh, true);
});

test('选“读取云端”：把云端那份交给游戏，之后照常同步', async () => {
  const { ref, env, sync } = make({ local: () => ({ day: 2, coins: 80, level: 1, savedAt: 100, fresh: false }) });
  const other = snap(5, { coins: 900, savedAt: 5000 });
  ref.emit(docOf(other, 'dev-B'));
  env.asks[0].answer(true);
  assert.equal(env.loaded.length, 1);
  assert.equal(env.loaded[0].day, 5);
  assert.equal(env.loaded[0].coins, 900);
  assert.equal(env.seen, 5000);
  assert.equal(sync.phase(), 'ready');
  // 刚读回来的这份不用再写回去
  sync.save(snap(5, { coins: 900, savedAt: 6000, clock: 7 }), 'cloud-load'); sync.tick();
  assert.equal(ref.writes.length, 0);
  // 有了新进度再写
  sync.save(snap(6, { coins: 950 }), 'day:end');
  assert.equal(ref.writes.length, 1);
  assert.equal(ref.writes[0].day, 6);
});

test('选“留用本机”：马上把本机这份写上去', async () => {
  const mine = snap(2, { coins: 80, savedAt: 100 });
  const { ref, env, sync } = make({ snapshot: () => mine, local: () => ({ day: 2, coins: 80, level: 1, savedAt: 100, fresh: false }) });
  ref.emit(docOf(snap(5, { savedAt: 5000 }), 'dev-B'));
  env.asks[0].answer(false);
  assert.equal(env.loaded.length, 0);
  assert.equal(sync.phase(), 'ready');
  assert.equal(env.seen, 5000, '这一版已经问过了');
  assert.equal(ref.writes.length, 1);
  assert.equal(ref.writes[0].device, 'dev-A');
  assert.equal(ref.writes[0].day, 2);
  await ref.ok();
  assert.equal(env.seen, 100);
});

test('同一份云端进度已经选过：下次启动不再问', () => {
  const { ref, env, sync } = make({ seen: 5000 });
  ref.emit(docOf(snap(5, { savedAt: 5000 }), 'dev-B'));
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
});

test('云端就是本机上次写的那份：不问', () => {
  const { ref, env, sync } = make({ seen: 1003 });
  ref.emit(docOf(snap(3), 'dev-A'));
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
});

test('本机的存档丢了（没见过这一版）：哪怕是本机写的也要问', () => {
  const { ref, env } = make({ seen: null });
  ref.emit(docOf(snap(3), 'dev-A'));
  assert.equal(env.asks.length, 1);
});

test('玩到一半别的设备存了新进度：询问并暂停写入', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.ok();
  ref.emit(docOf(snap(7, { savedAt: 9e9 }), 'dev-B'));
  assert.equal(env.asks.length, 1);
  assert.equal(env.asks[0].info.cloud.day, 7);
  assert.equal(sync.phase(), 'ask');
  env.now += 60000; sync.save(snap(3), 'day:end'); sync.tick();
  assert.equal(ref.writes.length, 1);
});

test('自己写入的回声不询问', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  const s = snap(2, { savedAt: 777 });
  sync.save(s, 'day:end');
  ref.emit(docOf(s, 'dev-A'), { hasPendingWrites: true });
  await ref.ok();
  ref.emit(docOf(s, 'dev-A'));
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
});

test('玩到一半收到设备号相同的快照（同一台设备的另一个页面）：不询问', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  ref.emit(docOf(snap(4, { savedAt: 4242 }), 'dev-A'));
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
});

test('询问期间云端又变了：重新问，按最新那份来，旧的回答作废', () => {
  const { ref, env } = make();
  ref.emit(docOf(snap(5, { savedAt: 5000 }), 'dev-B'));
  ref.emit(docOf(snap(6, { savedAt: 6000 }), 'dev-B'));
  assert.equal(env.asks.length, 2);
  env.asks[0].answer(true);
  assert.equal(env.loaded.length, 0, '旧的那次回答不算');
  env.asks[1].answer(true);
  assert.equal(env.loaded.length, 1);
  assert.equal(env.loaded[0].day, 6);
  assert.equal(env.seen, 6000);
});

test('同一个回答点两次只算一次', () => {
  const { ref, env } = make();
  ref.emit(docOf(snap(5, { savedAt: 5000 }), 'dev-B'));
  env.asks[0].answer(true);
  env.asks[0].answer(true);
  assert.equal(env.loaded.length, 1);
});

test('云端存档来自更新的游戏版本：不读也不写', () => {
  const { ref, env, sync } = make();
  const doc = docOf(snap(5, { savedAt: 5000 }), 'dev-B');
  doc.v = G.SAVE_VERSION + 1;
  ref.emit(doc);
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'off');
  assert.equal(last(env.statuses), 'newer');
  sync.save(snap(2), 'day:end'); env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 0);
});

test('云端那份读不出来：不问，等下一次存档把它盖掉', () => {
  const { ref, env, sync } = make();
  const doc = docOf(snap(5, { savedAt: 5000 }), 'dev-B');
  doc.blob = '{坏的';
  ref.emit(doc);
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
  sync.save(snap(2), 'day:end');
  assert.equal(ref.writes.length, 1);
});

// ---------- 还没玩过的开局数据 ----------

/** 第 1 天、抓到了几条鱼：有进度的最小存档。 */
function played(more) {
  const s = snap(1, more);
  s.inv.crucian = 2;
  return s;
}

test('还没玩过的开局数据不往云端写', () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(1), 'manual');
  sync.save(snap(1, { clock: 9, savedAt: 2000 }), 'hidden');
  env.now += 100000; sync.save(snap(1, { clock: 10, savedAt: 3000 }), 'auto'); sync.tick();
  assert.equal(ref.writes.length, 0);
  assert.equal(sync.phase(), 'ready');
});

test('第 1 天有了进度（抓到鱼）就照常写', () => {
  const { ref, sync } = make();
  ref.emit(null);
  sync.save(snap(1), 'hidden');
  sync.save(played(), 'auto');
  assert.equal(ref.writes.length, 1);
  assert.equal(JSON.parse(ref.writes[0].blob).inv.crucian, 2);
});

test('排着队的进度不会被后来的空白档顶掉（玩家在设置里重新开始）', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(4), 'day:end');
  await ref.ok();
  env.now += 5000; sync.save(snap(5), 'day:end');           // 还在 20 秒间隔里，先排着
  env.now += 1000; sync.save(snap(1), 'reset');             // 新开的一局是空白档
  env.now += 20000; sync.tick();
  assert.equal(ref.writes.length, 2);
  assert.equal(ref.writes[1].day, 5);
});

test('云端有进度、本机是空白档时选“重新开始”：不拿空白档去盖云端那份', () => {
  const { ref, env, sync } = make();                         // 本机快照默认就是刚开的一局
  ref.emit(docOf(snap(5, { savedAt: 5000 }), 'dev-B'));
  env.asks[0].answer(false);
  assert.equal(sync.phase(), 'ready');
  assert.equal(env.seen, 5000, '这一版已经问过了，下次不再问');
  env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 0);
  sync.save(played(), 'auto');                              // 新的一局有了进度才写上去
  assert.equal(ref.writes.length, 1);
});

test('云端那份是空白的开局数据：当它不存在，不问', () => {
  const { ref, env, sync } = make({ local: () => ({ day: 3, coins: 200, level: 1, savedAt: 100, fresh: false }) });
  ref.emit(docOf(snap(1, { clock: 6.2, savedAt: 4000 }), 'dev-B'));
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
  assert.equal(last(env.statuses), 'ok');
  sync.save(snap(3), 'day:end');
  assert.equal(ref.writes.length, 1, '有进度的存档照常盖上去');
});

test('玩到一半云端变成空白的开局数据：不问，继续玩', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.ok();
  ref.emit(docOf(snap(1, { savedAt: 9e9 }), 'dev-B'));
  assert.equal(env.asks.length, 0);
  assert.equal(sync.phase(), 'ready');
  env.now += 30000; sync.save(snap(3), 'day:end');
  assert.equal(ref.writes.length, 2);
});

// ---------- 不做多余的写入 ----------

test('云端那份就是本机这份（上次写的，之后没有新进度）：不重复写', () => {
  const s = snap(3);
  const { ref, env, sync } = make({ seen: s.savedAt });
  ref.emit(docOf(s, 'dev-A'));
  env.now += 100000;
  sync.save(snap(3, { clock: 8, savedAt: s.savedAt + 30000 }), 'auto'); sync.tick();
  assert.equal(ref.writes.length, 0);
  sync.save(snap(3, { coins: 500 }), 'auto'); sync.tick();
  assert.equal(ref.writes.length, 1, '有了新进度再写');
});

test('楼的级数：写到云端的是老号，还没更新的那台看得懂；读回来还是手里这几级，不当成两份', () => {
  const s = snap(9);
  Object.assign(s.buildings, { storage: 4, garden: 3, cottage: 5 });
  const { ref, sync } = make({ snapshot: () => s });
  ref.emit(null);
  sync.save(s, 'day:end');
  assert.equal(ref.writes.length, 1);
  const { blob } = ref.writes[0], levels = (b) => [b.storage, b.garden, b.cottage];
  assert.deepEqual(levels(JSON.parse(blob).buildings), [5, 4, 7]);
  assert.deepEqual(levels(G.deserialize(blob).buildings), [4, 3, 5]);
  const again = make({ snapshot: () => G.deserialize(blob), local: () => ({ day: 9, coins: s.coins, level: s.buildings.restaurant, savedAt: s.savedAt }), seen: s.savedAt });
  again.ref.emit(docOf(G.deserialize(blob), 'dev-A'));
  again.sync.save(G.deserialize(blob), 'auto');
  assert.deepEqual([again.env.asks.length, again.ref.writes.length], [0, 0]);
});

test('见过的云端那份读不出来也不要紧：有存档照常写', () => {
  const s = snap(3);
  const doc = docOf(s, 'dev-A');
  doc.blob = '{坏的';
  const { ref, sync } = make({ seen: s.savedAt });
  ref.emit(doc);
  assert.equal(sync.phase(), 'ready');
  sync.save(snap(3, { savedAt: s.savedAt + 1 }), 'auto');
  assert.equal(ref.writes.length, 1);
});

test('同步的时间变了就通知界面（设置面板好更新“已同步”）', async () => {
  const { ref, env, sync } = make({ local: () => ({ day: 2, coins: 80, level: 1, savedAt: 100, fresh: false }) });
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  assert.deepEqual(env.synced, []);
  await ref.ok();
  assert.deepEqual(env.synced, [env.now]);
  env.now += 30000;
  ref.emit(docOf(snap(7, { savedAt: 9e9 }), 'dev-B'));
  env.asks[0].answer(true);                                  // 读取云端也算刚同步过
  assert.deepEqual(env.synced, [env.now - 30000, env.now]);
});

// ---------- 出错 ----------

test('写入被拒（这个账号不能写）：这次访问不再写云端', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.fail('invalid_argument');
  assert.equal(sync.phase(), 'off');
  assert.equal(last(env.statuses), 'readonly');
  env.now += 60000; sync.save(snap(3), 'day:end'); sync.tick();
  assert.equal(ref.writes.length, 1);
});

test('云端暂时连不上：稍等重试一次，再不行就等下一次存档', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.fail('unavailable');
  env.now += 1000; sync.tick();
  assert.equal(ref.writes.length, 1, '还没到重试的时候');
  env.now += 5000; sync.tick();
  assert.equal(ref.writes.length, 2, '重试了一次');
  assert.equal(ref.writes[1].day, 2);
  await ref.fail('unavailable');
  assert.equal(last(env.statuses), 'error');
  env.now += 10000; sync.tick();
  assert.equal(ref.writes.length, 2, '不会一直重试');
  env.now += 20000; sync.save(snap(3), 'day:end'); sync.tick();
  assert.equal(ref.writes.length, 3, '有新的存档时照常再试');
  await ref.ok();
  assert.equal(last(env.statuses), 'ok');
});

test('没见过的错误码按“暂时连不上”处理', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.fail('something_new');
  assert.equal(sync.phase(), 'ready');
  env.now += 6000; sync.tick();
  assert.equal(ref.writes.length, 2);
});

test('写得太勤被限流：退避一分钟', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.fail('resource_exhausted');
  assert.equal(sync.phase(), 'ready');
  env.now += 30000; sync.save(snap(3), 'day:end'); sync.tick();
  assert.equal(ref.writes.length, 1);
  env.now += 31000; sync.tick();
  assert.equal(ref.writes.length, 2);
});

test('云端空间满了：这次访问不再写，状态如实显示', async () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  sync.save(snap(2), 'day:end');
  await ref.fail('quota_exceeded');
  assert.equal(sync.phase(), 'off');
  assert.equal(last(env.statuses), 'full');
});

test('监听出错（被收回等）：这次访问只存本机', () => {
  const { ref, env, sync } = make();
  ref.emit(null);
  ref.error({ code: 'revoked', message: 'x' });
  assert.equal(sync.phase(), 'off');
  assert.equal(last(env.statuses), 'error');
  sync.save(snap(2), 'day:end'); env.now += 60000; sync.tick();
  assert.equal(ref.writes.length, 0);
});

test('监听刚建立就连不上：半分钟后重连一次，再不行才放弃', () => {
  const { ref, env, sync } = make();
  ref.error({ code: 'unavailable', message: 'x' });
  assert.equal(sync.phase(), 'wait');
  assert.equal(ref.subs, 1);
  env.now += 29000; sync.tick();
  assert.equal(ref.subs, 1);
  env.now += 2000; sync.tick();
  assert.equal(ref.subs, 2);
  ref.error({ code: 'unavailable', message: 'x' });
  assert.equal(sync.phase(), 'off');
  assert.equal(last(env.statuses), 'error');
  env.now += 60000; sync.tick();
  assert.equal(ref.subs, 2);
});

test('十秒还没连上：如实显示还没连上，但继续等', () => {
  const { ref, env, sync } = make();
  assert.equal(last(env.statuses), 'pending');
  env.now += 9000; sync.tick();
  assert.equal(last(env.statuses), 'pending');
  env.now += 2000; sync.tick();
  assert.equal(last(env.statuses), 'slow');
  assert.equal(sync.phase(), 'wait');
  ref.emit(null);
  assert.equal(sync.phase(), 'ready');
  assert.equal(last(env.statuses), 'ok');
});

test('停用后取消监听', () => {
  const { ref, sync } = make();
  ref.emit(null);
  sync.stop();
  assert.equal(ref.unsubs, 1);
  assert.equal(sync.phase(), 'off');
});
