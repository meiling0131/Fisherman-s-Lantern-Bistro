'use strict';
// 种地的三十天：机器人每天开店，歇着的时候下地、换东西、赶麻雀。看路走不走得通、五垄开不开得齐、赚得会不会太多。
// 种地的、不种地的各玩一局，分在两个线程里同时跑。
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { G } = require('./helpers');
const { createBot } = require('./bot');

const DAYS = 30, F = G.Farm;
function play(farm) {
  G.setSeed(1);
  G.bus.clear();
  const s = G.newState(), bot = createBot({ days: true, farm }), out = { s, made: 0, birds: 0, low: Infinity };
  G.Sim.init(s);
  G.Home.wake();
  let had = s.coins;
  G.bus.on('birds:clear', () => out.birds++);
  while (s.day <= DAYS) { bot.step(0.1); if (s.coins > had) out.made += s.coins - had; had = s.coins; out.low = Math.min(out.low, had); }
  return out;
}

if (!isMainThread) parentPort.postMessage(play(workerData));
else {
  const test = require('node:test'), assert = require('node:assert/strict');
  let run, plain;
  const go = (farm) => new Promise((ok, no) => { new Worker(__filename, { workerData: farm }).on('message', ok).on('error', no); });
  test.before(async () => { [run, plain] = await Promise.all([go(true), go(false)]); });

  test('种着地过三十天：她种过的五垄都开了，旧东西挖齐，种子十五样往上，添置一样样装上', () => {
    const { s, low } = run, f = s.farm;
    assert.equal(s.day, DAYS + 1);
    assert.ok(low >= 0);
    assert.ok(F.beds(s) >= F.OPEN.length, `只开了 ${F.beds(s)} 垄`);
    assert.equal(Object.keys(f.found).length, Object.keys(F.RELICS).length);
    assert.ok(Object.keys(f.known).length >= 15, `种子 ${Object.keys(f.known).length} 样`);
    for (const id of Object.keys(F.WORKS)) assert.ok(F.lv(s, id) >= 2, `${id} ${F.lv(s, id)}`);
    assert.ok(Object.keys(f.bigs).length >= 1, '拔出过大个头');
  });

  test('天天有事：换东西、赶麻雀都轮得到；店照开，没为地耽误', () => {
    assert.ok(run.s.farm.swaps >= 30, `三十天只换成 ${run.s.farm.swaps} 回`);
    assert.ok(run.birds >= 12, `只赶过 ${run.birds} 群麻雀`);
    assert.ok(run.s.stats.served >= plain.s.stats.served * 0.95, `接待 ${run.s.stats.served}，不种地是 ${plain.s.stats.served}`);
  });

  test('种地赚得多些，也只多一成半上下：钱要慢慢来', () => {
    const k = run.made / plain.made;            // 六个种子平均 1.07 倍，单个种子上下能差一成：线照着这个划
    assert.ok(k > 0.9 && k < 1.25, `是不种地的 ${k.toFixed(3)} 倍`);
  });
}
