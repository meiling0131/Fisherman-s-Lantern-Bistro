'use strict';
// 种地的三十天：机器人每天开店，歇着的时候下地、换东西、赶麻雀、听故事。看路走不走得通、八垄开不开得齐、赚得会不会太多。
// 从头玩的，种地、不种地各一局；再拿一份线上 2.2 的老存档接着玩。分在三个线程里同时跑。
// 绳子是听老周讲完「八个结」才有的，花生是第六垄底下挖出来的：这里全照玩家的做法走，不直接给。
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { G } = require('./helpers');
const { createBot } = require('./bot');

const DAYS = 30, MORE = 14, F = G.Farm;
function play({ farm, old }) {
  G.setSeed(1);
  G.bus.clear();
  const s = old ? G.deserialize(JSON.stringify(require('./sample/farm50.json').full)) : G.newState(), first = s.day, bot = createBot({ days: true, farm });
  const out = { s, first, made: 0, birds: 0, fairs: 0, low: Infinity, open: {} };      // open 第几垄 -> 哪天开的
  G.Sim.init(s);
  if (!old) G.Home.wake();
  let had = s.coins, beds = 0;
  G.bus.on('birds:clear', () => out.birds++);
  G.bus.on('veg:done', () => out.fairs++);
  while (s.day < first + (old ? MORE : DAYS)) {
    bot.step(0.1);
    if (s.coins > had) out.made += s.coins - had;
    had = s.coins;
    out.low = Math.min(out.low, had);
    while (F.open(s) && beds < F.beds(s)) out.open[++beds] = s.day;
  }
  return out;
}

if (!isMainThread) parentPort.postMessage(play(workerData));
else {
  const test = require('node:test'), assert = require('node:assert/strict');
  let run, plain, later;
  const go = (how) => new Promise((ok, no) => { new Worker(__filename, { workerData: how }).on('message', ok).on('error', no); });
  test.before(async () => { [run, plain, later] = await Promise.all([go({ farm: true }), go({ farm: false }), go({ farm: true, old: true })]); });

  test('种着地过三十天：第二十五天上下八垄开齐，八样旧东西挖齐，种子二十样往上，添置一样样装上', () => {
    const { s, low, open } = run, f = s.farm;
    assert.equal(s.day, DAYS + 1);
    assert.ok(low >= 0);
    assert.equal(F.beds(s), F.BEDS, `只开了 ${F.beds(s)} 垄`);
    assert.ok(open[5] >= 9 && open[5] <= 15, `第五垄第 ${open[5]} 天`);
    assert.ok(open[6] > open[5] && open[6] <= open[5] + 3, `第六垄第 ${open[6]} 天：头五垄开齐、旧东西挖齐，隔天老周就拿出绳子`);
    assert.ok(open[8] >= 22 && open[8] <= DAYS, `第八垄第 ${open[8]} 天`);
    assert.equal(Object.keys(f.found).length, Object.keys(F.RELICS).length);
    assert.ok(Object.keys(f.known).length >= 20, `种子 ${Object.keys(f.known).length} 样`);
    assert.ok(f.got.peanut > 0, '花生种下去，收上来了');
    for (const id of Object.keys(F.WORKS)) assert.ok(F.lv(s, id) >= 2, `${id} ${F.lv(s, id)}`);
    assert.ok(Object.keys(f.bigs).length >= 1, '拔出过大个头');
  });

  test('线上 2.2 的老存档接着玩：五垄早开了的，头一天老周就拿出绳子；半个月里八垄开齐，花生收上来', () => {
    const { s, first, open } = later, f = s.farm;
    assert.ok(F.beds(s) === F.BEDS, `只开了 ${F.beds(s)} 垄`);
    assert.equal(open[6], first, '头一天');
    assert.ok(open[8] <= first + MORE - 1, `第八垄第 ${open[8]} 天`);
    assert.equal(Object.keys(f.found).length, Object.keys(F.RELICS).length);
    assert.ok(f.got.peanut > 0, '花生');
    assert.ok(G.Side.past(s, 'field6'), '罐子的事讲过了');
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
