'use strict';
// 种地的三十天：机器人每天开店，歇着的时候下地、换东西、赶麻雀、听故事。看路走不走得通、八垄开不开得齐、赚得会不会太多。
// 从头玩的，种地、不种地各一局；再拿两份线上 2.2 的老存档接着玩：第 24 天、开了三垄、收过 77 格的，和五垄都开了的。各在一个线程里同时跑。
// 绳子是听老周讲完「八个结」才有的，花生是第六垄底下挖出来的：这里全照玩家的做法走，不直接给，也不直接叫 F.unroll。
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { G } = require('./helpers');
const { createBot } = require('./bot');

const DAYS = 30, F = G.Farm;
const OLD = {
  half: (s) => { s.day = 24; s.farm.total = 77; s.tale.from = 7; },      // 开了三垄就搁下的；2.2 的老玩家，故事多半从第 7 天起
  full: () => {},
};
function play({ farm, old, days }) {
  G.setSeed(1);
  G.bus.clear();
  const save = old && require('./sample/farm50.json')[old];
  if (old) OLD[old](save);
  const s = old ? G.deserialize(JSON.stringify(save)) : G.newState(), first = s.day, bot = createBot({ days: true, farm });
  const out = { s, first, made: 0, birds: 0, fairs: 0, sown: {}, low: Infinity, open: {}, at: {} };      // open 第几垄 -> 哪天开的，at 第几垄 -> 那会儿收过几格，sown 种过几格什么
  G.Sim.init(s);
  if (!old) G.Home.wake();
  let had = s.coins, beds = 0;
  G.bus.on('birds:clear', () => out.birds++);
  G.bus.on('veg:done', () => out.fairs++);
  G.bus.on('farm:sow', (e) => { out.sown[e.id] = (out.sown[e.id] || 0) + 1; });
  while (s.day < first + days) {
    bot.step(0.1);
    if (s.coins > had) out.made += s.coins - had;
    had = s.coins;
    out.low = Math.min(out.low, had);
    while (F.open(s) && beds < F.beds(s)) { out.open[++beds] = s.day; out.at[beds] = s.farm.total; }
  }
  return out;
}

if (!isMainThread) parentPort.postMessage(play(workerData));
else {
  const test = require('node:test'), assert = require('node:assert/strict');
  let run, plain, three, five;
  const go = (how) => new Promise((ok, no) => { new Worker(__filename, { workerData: how }).on('message', ok).on('error', no); });
  test.before(async () => { [run, plain, three, five] = await Promise.all([go({ farm: true, days: DAYS }), go({ farm: false, days: DAYS }), go({ farm: true, old: 'half', days: 18 }), go({ farm: true, old: 'full', days: 8 })]); });

  test('种着地过三十天：二十天上下八垄开齐，八样旧东西挖齐，种子二十样往上，添置一样样装上', () => {
    const { s, low, open } = run, f = s.farm;
    assert.equal(s.day, DAYS + 1);
    assert.ok(low >= 0);
    assert.equal(F.beds(s), F.BEDS, `只开了 ${F.beds(s)} 垄`);
    assert.ok(open[5] >= 9 && open[5] <= 15, `第五垄第 ${open[5]} 天`);
    assert.ok(open[6] > open[5] && open[6] <= open[5] + 3, `第六垄第 ${open[6]} 天：头五垄开齐、旧东西挖齐，隔天老周就拿出绳子`);
    assert.ok(open[8] >= 15 && open[8] <= 25, `第八垄第 ${open[8]} 天`);
    assert.equal(Object.keys(f.found).length, Object.keys(F.RELICS).length);
    assert.ok(Object.keys(f.known).length >= 20, `种子 ${Object.keys(f.known).length} 样`);
    assert.ok(f.got.peanut > 0, '花生种下去，收上来了');
    for (const id of Object.keys(F.WORKS)) assert.ok(F.lv(s, id) >= 2, `${id} ${F.lv(s, id)}`);
    assert.ok(Object.keys(f.bigs).length >= 1, '拔出过大个头');
  });

  test('老存档，第 24 天、开了三垄、收过 77 格：接着种，四五垄、绳子、后三垄一样一样都碰得上；盒子里的花生种下去、收上来', () => {
    const { s, first, open, at, sown } = three, f = s.farm, told = (id) => Math.floor(s.side.seen[id] / 24);
    assert.deepEqual([first, open[3], at[3], open[4] > first], [24, 24, 77, true], '开头是三垄');
    assert.equal(F.beds(s), F.BEDS, `只开了 ${F.beds(s)} 垄`);
    for (const k of [4, 5]) assert.ok(at[k] >= F.OPEN[k - 1], `第${k}垄收够了才开`);
    assert.ok(told('field5') > told('field3') && open[6] === told('field5'), '五样旧东西挖齐，听完那坛酒，隔天听老周讲绳子，当场开第六垄');
    assert.equal(at[6], f.rope);
    for (const k of [7, 8]) assert.ok(at[k] - f.rope >= F.FAR[k - 6], `第${k}垄：从绳子那天起收了 ${at[k] - f.rope} 格`);
    assert.equal(Object.keys(f.found).length, Object.keys(F.RELICS).length);
    assert.equal(f.known.peanut, f.found.box, '花生是盒子里的');
    assert.ok(sown.peanut > 0 && f.got.peanut > 0, `花生种了 ${sown.peanut} 格，收了 ${f.got.peanut} 格`);
    assert.ok(G.Side.past(s, 'field6'), '罐子的事讲过了');
  });

  test('老存档，五垄早开齐了的：头一天老周就拿出绳子，几天里八垄开齐，花生也收得上', () => {
    const { s, first, open } = five;
    assert.deepEqual([open[5], open[6]], [first, first]);
    assert.equal(F.beds(s), F.BEDS, `只开了 ${F.beds(s)} 垄`);
    assert.ok(s.farm.got.peanut > 0);
  });

  test('天天有事：换东西、赶麻雀、菜王赛都轮得到；店照开，没为地耽误', () => {
    assert.ok(run.fairs >= 3, `菜王赛只去了 ${run.fairs} 回`);
    assert.ok(run.s.farm.swaps >= 30, `三十天只换成 ${run.s.farm.swaps} 回`);
    assert.ok(run.birds >= 12, `只赶过 ${run.birds} 群麻雀`);
    assert.ok(run.s.stats.served >= plain.s.stats.served * 0.95, `接待 ${run.s.stats.served}，不种地是 ${plain.s.stats.served}`);
  });

  // 六个种子平均 1.07 倍，单个种子上下能差一成
  test('种地赚得多些，也只多一成上下：钱要慢慢来', () => {
    const k = run.made / plain.made;
    assert.ok(k > 0.9 && k < 1.25, `是不种地的 ${k.toFixed(3)} 倍`);
  });
}
