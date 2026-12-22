'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { G, fresh, record } = require('./helpers');

const DT = 0.05;
const O = () => G.Orders;
const R = () => G.Restaurant;

/** 开一局，主角站在店门口；客人只靠手动放进来。 */
function start(inv, levels, seed) {
  const s = fresh(seed);
  Object.assign(s.buildings, levels || {});
  Object.assign(s.inv, inv || {});
  s.stats.served = 1;                    // 不是开店头一位
  G.Sim.init(s);
  return s;
}
function run(seconds, cond) {
  let t = 0;
  while (t < seconds) {
    R().update(DT, G.Sim.ctx);
    t += DT;
    if (cond && cond()) break;
  }
  return t;
}
/** 放一位客人进来，等他点好菜。want 指定他点什么。 */
function guest(want, opts) {
  const c = R().spawn('traveler', Object.assign({ ask: want }, opts));
  run(60, () => c.state === 'wait');
  assert.equal(c.state, 'wait', '客人应该已经坐下');
  return c;
}
/** 帮手把菜端过去。 */
function serve(c, kind) {
  const p = G.map.restaurant.pickup[0];
  const a = G.Actor.create(kind || 'worker', p.x * 16 + 8, (p.y + 2) * 16 + 8);
  assert.equal(R().startServe(a, c), true);
  for (let t = 0; t < 60; t += DT) {
    G.Actor.update(a, G.map, DT);
    R().update(DT, G.Sim.ctx);
    const r = R().updateServe(a, G.map, DT);
    if (r !== 'running') return r;
  }
  return 'timeout';
}

// ---------- 菜单 ----------

test('会做的菜默认都在菜单上，可以撤下、再上架；最后一道撤不下来', () => {
  const s = start();
  assert.deepEqual(O().menu(s), G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(s, id)));
  assert.equal(O().toggle(s, 'clam_soup'), true);
  assert.ok(!O().menu(s).includes('clam_soup'));
  assert.equal(O().toggle(s, 'clam_soup'), true);
  assert.ok(O().menu(s).includes('clam_soup'));
  assert.equal(O().toggle(s, 'tuna_bowl'), false, '不会做的不能上架');
  const all = O().menu(s);
  for (const id of all.slice(1)) assert.equal(O().toggle(s, id), true);
  assert.deepEqual(O().menu(s), [all[0]]);
  assert.equal(O().toggle(s, all[0]), false, '菜单不能一道都不剩');
  assert.deepEqual(O().menu(s), [all[0]]);
});

test('学会新菜，自动上菜单', () => {
  const s = start();
  s.known.shrimp_congee = 1;
  assert.ok(O().menu(s).includes('shrimp_congee'));
});

// ---------- 点得到什么 ----------

test('点得到的菜：手上的料做得出来，或者台上就有', () => {
  const s = start({ crucian: 1, shrimp: 1 });
  assert.deepEqual(O().list(s).sort(), ['big_soup', 'grilled_fish']);
  s.dishes.clam_soup = 1;
  assert.deepEqual(O().list(s).sort(), ['big_soup', 'clam_soup', 'grilled_fish']);
  s.inv = {}; s.dishes = {};
  assert.deepEqual(O().list(s), []);
});

test('缺配菜的也算点不到：营业时不把人支出去买', () => {
  const s = start({ carp: 1 }, { stove: 2 });
  assert.ok(!O().list(s).includes('braised_carp'));
  s.inv.spice = 1;
  assert.ok(O().list(s).includes('braised_carp'));
});

test('撤下的菜不再接单，台上剩的照样卖完', () => {
  const s = start({ crucian: 3 });
  O().toggle(s, 'grilled_fish');
  assert.ok(!O().list(s).includes('grilled_fish'));
  s.dishes.grilled_fish = 1;
  assert.ok(O().list(s).includes('grilled_fish'));
});

test('别人已经点了的料不算数；灶上多出来的算', () => {
  const s = start({ crucian: 1 });
  const c = guest('grilled_fish');
  assert.equal(c.want, 'grilled_fish');
  assert.deepEqual(O().list(s), [], '唯一一条鲫鱼有主了');
  s.inv.crucian = 2;
  assert.deepEqual(O().list(s), ['grilled_fish']);
  s.inv = { crucian: 1, shrimp: 1 };
  G.Cooking.enqueue(s, 'big_soup', 1);
  assert.deepEqual(O().list(s), ['big_soup'], '灶上那锅汤没人点，三份都能卖');
});

test('大杂烩不在菜单上，台上有就有人点', () => {
  const s = start();
  s.dishes.hodgepodge = 1;
  assert.deepEqual(O().list(s), ['hodgepodge']);
  assert.equal(guest().order, 'hodgepodge');
});

// ---------- 客人点什么 ----------

test('客人从整张菜单里点，不看台上有没有现成的；贵的更受欢迎', () => {
  const s = start({ crucian: 50, crab: 50 });
  s.dishes.grilled_fish = 5;
  const n = { grilled_fish: 0, steamed_crab: 0 };
  for (let i = 0; i < 1000; i++) n[O().choose(s, {}).want]++;
  const share = n.steamed_crab / 1000, fair = Math.sqrt(24) / (Math.sqrt(24) + Math.sqrt(16));
  assert.ok(Math.abs(share - fair) < 0.05, `没现货的清蒸螃蟹占 ${share}，按价钱该是 ${fair.toFixed(2)}`);
});

test('有别的可点时，很少有人点大锅菜；只剩它了才都点它', () => {
  const s = start({ crucian: 9, shrimp: 1 });
  let soup = 0;
  for (let i = 0; i < 2000; i++) if (O().choose(s, {}).want === 'big_soup') soup++;
  assert.ok(soup > 220 && soup < 440, `2000 位里 ${soup} 位点了汤，应该在一成半左右`);
  O().toggle(s, 'grilled_fish');
  assert.equal(O().choose(s, {}).want, 'big_soup');
});

test('没得点，返回 null', () => {
  assert.equal(O().choose(start(), {}), null);
});

test('急性子先挑台上现成的，没有现成的才照菜单点', () => {
  const s = start({ crab: 9 });
  s.dishes.grilled_fish = 1;
  for (let i = 0; i < 50; i++) assert.equal(O().choose(s, { mood: 'rush' }).want, 'grilled_fish');
  s.dishes.grilled_fish = 0;
  assert.equal(O().choose(s, { mood: 'rush' }).want, 'steamed_crab');
});

test('渔火时刻涌来的客人也先挑现成的', () => {
  const s = start({ crab: 9 });
  s.dishes.grilled_fish = 1;
  s.glow = 100;
  G.Glow.light(s);
  for (let i = 0; i < 50; i++) assert.equal(O().choose(s, {}).want, 'grilled_fish');
});

test('美食家：台上有完美的就要完美的，没有就专点要现做的', () => {
  const s = start({ crab: 9 });
  s.dishes.grilled_fish = 3;
  for (let i = 0; i < 50; i++) assert.equal(O().choose(s, { mood: 'critic' }).want, 'steamed_crab');
  s.fine.grilled_fish = 1;
  for (let i = 0; i < 50; i++) assert.equal(O().choose(s, { mood: 'critic' }).want, 'grilled_fish');
});

test('开店头一位客人不点大锅汤，除非只有汤', () => {
  const s = start({ crucian: 5, shrimp: 5 });
  s.stats.served = 0;
  for (let i = 0; i < 200; i++) assert.notEqual(O().choose(s, {}).want, 'big_soup');
  s.inv = {};
  s.dishes.big_soup = 3;
  assert.equal(O().choose(s, {}).want, 'big_soup');
});

test('指定要哪道的，点得到就点那道，点不到就换', () => {
  const s = start({ crucian: 1, crab: 1 });
  assert.equal(O().choose(s, { ask: 'steamed_crab' }).want, 'steamed_crab');
  s.inv.crab = 0;
  assert.equal(O().choose(s, { ask: 'steamed_crab' }).want, 'grilled_fish');
});

// ---------- 从点单到上菜 ----------

test('客人先点，我们再做：点完等着，菜一出锅就归他', () => {
  const s = start({ crucian: 2 });
  const log = record('customer:want', 'customer:ordered');
  const c = guest();
  assert.equal(c.want, 'grilled_fish');
  assert.equal(c.order, null);
  assert.equal(c.stage, 'todo');
  assert.deepEqual(log.map((e) => e.evt), ['customer:want']);
  G.Cooking.wok(s, 'grilled_fish', 1, 1);
  run(DT);
  assert.equal(c.order, 'grilled_fish');
  assert.equal(c.stage, 'ready');
  assert.equal(s.dishes.grilled_fish, 0);
  assert.equal(serve(c), 'done');
  assert.deepEqual(log.map((e) => e.evt), ['customer:want', 'customer:ordered']);
});

test('台上正好有他要的，点完马上就能端', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const c = guest();
  assert.equal(c.order, 'grilled_fish');
  assert.equal(c.stage, 'ready');
});

test('别的菜做好了不归他：点什么上什么', () => {
  const s = start({ crucian: 3, crab: 3 });
  const c = guest('grilled_fish');
  G.Cooking.wok(s, 'steamed_crab', 2, 1);
  run(1);
  assert.equal(c.order, null);
  assert.equal(s.dishes.steamed_crab, 2);
});

test('同一道菜只有一份，先给最急的那位', () => {
  const s = start({ crucian: 5 });
  const a = guest('grilled_fish'), b = guest('grilled_fish');
  a.patience = 30; b.patience = 10;
  G.Cooking.wok(s, 'grilled_fish', 1, 1);
  run(DT);
  assert.deepEqual([a.order, b.order], [null, 'grilled_fish']);
});

test('灶上正做着他那份：看着锅在煮，耐心掉得慢一半', () => {
  const s = start({ crucian: 5 });
  const a = guest('grilled_fish'), b = guest('grilled_fish');
  a.patience = a.patienceMax = 40; b.patience = b.patienceMax = 41;
  G.Cooking.enqueue(s, 'grilled_fish', 1);
  run(4);
  assert.deepEqual([a.stage, b.stage], ['cooking', 'todo']);
  assert.ok(Math.abs(40 - a.patience - 2) < 0.15, `掉了 ${40 - a.patience}`);
  assert.ok(Math.abs(41 - b.patience - 4) < 0.15);
});

test('料被别的菜用掉了：过几秒改点别的，不扣口碑', () => {
  const s = start({ crucian: 1, crab: 1 });
  const c = guest('grilled_fish');
  s.inv.crucian = 0;
  const log = record('customer:swap');
  run(1);
  assert.equal(c.stage, 'lack');
  assert.equal(c.want, 'grilled_fish');
  run(4);
  assert.equal(c.want, 'steamed_crab');
  assert.equal(c.stage, 'todo');
  assert.equal(log.length, 1);
  assert.deepEqual([log[0].p.from, log[0].p.id], ['grilled_fish', 'steamed_crab']);
  assert.equal(s.rep, 30);
});

test('什么都点不到了：坐着等，一有料就点；等不到才走，口碑 −1', () => {
  const s = start({ crucian: 1 });
  const c = guest('grilled_fish');
  s.inv.crucian = 0;
  run(5);
  assert.equal(c.want, '');
  s.inv.crab = 1;
  run(2);
  assert.equal(c.want, 'steamed_crab');
  s.inv.crab = 0;
  const log = record('customer:left');
  run(80, () => c.state === 'leave');
  assert.equal(log[0].p.reason, 'nothing');
  assert.equal(s.rep, 29);
});

test('点了菜没等到：口碑 −2，算流失', () => {
  const s = start({ crucian: 1 });
  const c = guest('grilled_fish');
  const log = record('customer:left');
  const waited = run(60, () => c.state === 'leave');
  assert.ok(Math.abs(waited - 45) < 0.2, `等了 ${waited} 秒`);
  assert.equal(log[0].p.reason, 'angry');
  assert.equal(s.rep, 28);
  assert.equal(s.stats.lostToday, 1);
});

// ---------- 随口点 ----------

test('随口点：有的客人只说要什么料，至少两道菜合适才这么说', () => {
  const s = start({ crucian: 20, shrimp: 20 });
  const seen = {};
  for (let i = 0; i < 2000; i++) { const p = O().choose(s, { loose: true }); if (p.hint) seen[p.hint] = (seen[p.hint] || 0) + 1; }
  assert.deepEqual(Object.keys(seen).sort(), ['crucian', 'shrimp'], '烤小鱼、盐焗溪虾、大锅鱼汤：鲫鱼两道，虾两道');
  s.inv = { crab: 9 };
  assert.deepEqual(O().choose(s, { loose: true }), { want: 'steamed_crab', hint: '' }, '只有一道合适，就直接点');
});

test('随口点只在接待满 3 位以后，而且只有普通旅客', () => {
  const s = start({ crucian: 60, shrimp: 60 });
  const rate = () => {
    let n = 0;
    for (let i = 0; i < 1000; i++) if (R().loose(s, { kind: 'traveler', mood: '', guest: null, easy: false })) n++;
    return n / 1000;
  };
  s.stats.served = 2;
  assert.equal(rate(), 0);
  s.stats.served = 3;
  assert.ok(Math.abs(rate() - 0.25) < 0.05, `占 ${rate()}`);
  assert.equal(R().loose(s, { kind: 'resident', mood: '' }), false);
  assert.equal(R().loose(s, { kind: 'traveler', mood: 'rush' }), false);
});

test('随口点的客人：合适的菜哪道都行，台上有就挑最贵的', () => {
  const s = start({ crucian: 9, shrimp: 9 });
  const c = guest();
  c.want = ''; c.hint = 'shrimp'; c.order = null;
  run(DT);
  assert.equal(c.stage, 'todo');
  G.Cooking.wok(s, 'grilled_fish', 1, 1);
  run(DT);
  assert.equal(c.order, null, '烤小鱼里没有虾');
  s.dishes.big_soup = 1; s.dishes.salt_shrimp = 1;
  run(DT);
  assert.equal(c.order, 'salt_shrimp');
  assert.equal(c.want, 'salt_shrimp');
});

test('要辣的、带饭的、热汤，各配得上哪些菜', () => {
  assert.equal(O().match('spice', 'spicy_crab'), true);
  assert.equal(O().match('spice', 'steamed_crab'), false);
  assert.equal(O().match('rice', 'bream_sushi'), true);
  assert.equal(O().match('soup', 'clam_soup'), true);
  assert.equal(O().match('soup', 'big_soup'), true);
  assert.equal(O().match('soup', 'grilled_fish'), false);
  assert.equal(O().match('crab', 'steamed_crab'), true);
  for (const id of Object.keys(O().HINTS)) assert.ok(O().HINTS[id].length > 2, `${id} 要有一句话`);
});

// ---------- 单子 ----------

test('单子：同一道菜并成一张，先来的在前，写着几桌、多急、做到哪一步', () => {
  const s = start({ crucian: 9, crab: 9 });
  const a = guest('grilled_fish'), b = guest('steamed_crab'), c = guest('grilled_fish');
  a.patience = 30; b.patience = 9; c.patience = 18;
  run(DT);
  let t = O().tickets(s);
  assert.deepEqual(t.map((x) => [x.id, x.n, x.stage]), [['grilled_fish', 2, 'todo'], ['steamed_crab', 1, 'todo']]);
  assert.ok(Math.abs(t[0].left - 18 / 45) < 0.01);
  G.Cooking.enqueue(s, 'steamed_crab', 1);
  G.Cooking.wok(s, 'grilled_fish', 1, 1);
  run(DT);
  t = O().tickets(s);
  assert.deepEqual(t.map((x) => [x.id, x.n, x.stage]), [['grilled_fish', 2, 'ready'], ['steamed_crab', 1, 'cooking']]);
});

test('正有人端着的不在单子上；没得点的也不在', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const a = guest();
  const w = G.Actor.create('worker', 23 * 16, 14 * 16);
  R().startServe(w, a);
  assert.deepEqual(O().tickets(s), []);
  guest();
  assert.deepEqual(O().tickets(s), []);
});

test('下一张该做的单：最急的、还没人做的', () => {
  const s = start({ crucian: 9, crab: 9, clam: 9 });
  const a = guest('grilled_fish'), b = guest('steamed_crab'), c = guest('clam_soup');
  a.patience = 30; b.patience = 9; c.patience = 18;
  run(DT);
  assert.equal(O().next(s).id, 'steamed_crab');
  assert.equal(O().next(s).customer, b);
  G.Cooking.enqueue(s, 'steamed_crab', 1);
  assert.equal(O().next(s).id, 'clam_soup', '螃蟹已经在灶上了');
  s.inv.clam = 0;
  assert.equal(O().next(s).id, 'grilled_fish', '蛤蜊没了，先做做得出来的');
  G.Cooking.wok(s, 'grilled_fish', 1, 1);
  run(DT);
  assert.equal(O().next(s), null);
});

test('随口点的单：给出最贵的那道当建议', () => {
  const s = start({ crucian: 9, shrimp: 9 });
  const c = guest();
  c.want = ''; c.hint = 'shrimp';
  run(DT);
  const t = O().next(s);
  assert.deepEqual([t.id, t.hint, t.customer], ['salt_shrimp', 'shrimp', c]);
  const k = O().tickets(s)[0];
  assert.deepEqual([k.id, k.hint, k.stage], ['', 'shrimp', 'todo']);
});

// ---------- 下几份 ----------

test('照单下锅：点了几份就几份，不到半锅凑半锅，不动别人点了的料', () => {
  const s = start({ crucian: 9, shrimp: 2 });
  guest('grilled_fish');
  run(DT);
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 1, n: 2, max: 4 });
  s.inv.crucian = 1;
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 1, n: 1, max: 1 });
  s.inv.crucian = 3;
  guest('big_soup');
  guest('grilled_fish');
  run(DT);
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 2, n: 2, max: 3 }, '留一条给那锅汤');
  assert.deepEqual(O().batch(s, 'big_soup'), { asked: 1, n: 1, max: 2 }, '一份料出三份');
});

test('没人点的菜：有多少料做多少，留着别人点了的', () => {
  const s = start({ crucian: 4, shrimp: 1 });
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 0, n: 4, max: 4 });
  guest('big_soup');
  run(DT);
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 0, n: 3, max: 4 });
  s.inv.crucian = 1;
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 0, n: 1, max: 1 }, '只剩这一条，由他自己决定');
  s.inv.crucian = 0;
  assert.deepEqual(O().batch(s, 'grilled_fish'), { asked: 0, n: 0, max: 0 });
});

test('大约还够招待几份：现成的加上手上的料', () => {
  const s = start();
  assert.equal(O().meals(s), 0);
  s.inv = { crucian: 3, shrimp: 5, crab: 1 };
  assert.equal(O().meals(s), 3 + 2 + 1);
  s.dishes.big_soup = 2;
  assert.equal(O().meals(s), 8);
  s.dishes = {};
  O().toggle(s, 'grilled_fish'); O().toggle(s, 'salt_shrimp');
  assert.equal(O().meals(s), 1 + 9, '小鱼小虾都撤下了，还能煮成汤');
});

test('还能再接几位：扣掉等着菜的，还有坐下没点的、排着队的', () => {
  const s = start({ crucian: 5 });
  assert.equal(O().room(s), 5);
  guest('grilled_fish');
  assert.equal(O().room(s), 4);
  R().spawn('traveler');
  assert.equal(O().room(s), 3, '还在往座位走，也给他留一份');
  s.dishes.grilled_fish = 1;
  run(DT);
  assert.equal(O().room(s), 4, '那位的菜好了，不再占料；手上还是 5 条鱼');
  s.inv.crucian = 0;
  assert.equal(O().room(s), 0);
});

test('料只够几份，就只放几位进门：不让人白坐', () => {
  const s = start({ crucian: 2 }, { restaurant: 4 });
  s.clock = 12;
  R().setOpen(s, true);
  run(20);
  assert.equal(G.customers.filter((c) => c.state !== 'leave').length, 2);
  s.inv.crucian = 9;
  run(20);
  assert.ok(G.customers.filter((c) => c.state !== 'leave').length > 4, '料来了，人就来了');
});

// ---------- 例汤 ----------

test('例汤：等急了，台上有鱼汤就自己盛一碗；付一碗的钱，耐心回一半，只喝一回', () => {
  const s = start({ crucian: 9 });
  const c = guest('grilled_fish');
  s.dishes.big_soup = 3;
  const log = record('customer:soup');
  run(45 * 0.6 - 1);
  assert.equal(s.dishes.big_soup, 3, '还不急');
  run(2);
  assert.equal(s.dishes.big_soup, 2);
  assert.ok(c.patience > 45 * 0.85, `耐心回到 ${c.patience}`);
  assert.equal(s.coins, 30 + 10);
  assert.equal(s.daily.sales.big_soup, 1);
  assert.deepEqual([log.length, log[0].p.amount], [1, 10]);
  run(40, () => c.state === 'leave');
  assert.equal(s.dishes.big_soup, 2, '第二回不管用了');
});

test('例汤不给已经有菜的，也不给本来就点鱼汤的', () => {
  const s = start();
  s.dishes.grilled_fish = 1;
  const a = guest();
  a.patience = 3;
  s.dishes.big_soup = 1;
  run(0.5);
  assert.equal(s.dishes.big_soup, 1);
});

// ---------- 招客 ----------

test('点得到的菜越多越招客，最多五成；一样都点不到就没人来', () => {
  const s = start();
  assert.equal(R().appeal(s), 0);
  s.inv.crucian = 1;
  assert.equal(R().appeal(s), 1);
  s.inv.shrimp = 2;
  assert.ok(Math.abs(R().appeal(s) - 1.2) < 1e-9, '烤小鱼、溪虾、鱼汤');
  for (const it of Object.keys(G.ITEMS)) s.inv[it] = 9;
  s.buildings.stove = 5;
  assert.ok(Math.abs(R().appeal(s) - 1.5) < 1e-9);
});

test('点名：从做得出来的里挑偏贵的一半，不要玩家出门找料', () => {
  const s = start({ crucian: 1, shrimp: 2, crab: 1 });
  assert.deepEqual(R().wishable(s), ['steamed_crab', 'salt_shrimp']);
  s.inv.crab = 0;
  assert.deepEqual(R().wishable(s), ['salt_shrimp']);
  O().toggle(s, 'salt_shrimp');
  assert.deepEqual(R().wishable(s), ['grilled_fish']);
  s.inv = {};
  assert.deepEqual(R().wishable(s), []);
});
