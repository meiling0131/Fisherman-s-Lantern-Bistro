// 常量、工具函数、可复现随机数、事件总线。不依赖 DOM。
(function (G) {
  'use strict';

  G.BUILD = '2.0.3';      // 版次，和 index.html 里的 BUILD 一样。每上线一回就一起换一个：2.0、2.0.1……

  G.TILE = 16;          // 一格的逻辑像素
  G.MAP_W = 76;      // 47 往东是村口外头：大路、东山、东边的沙滩
  G.MAP_H = 48;      // 最南边六行是空的远海：最后一排鱼也能拉到按钮上头来
  G.SEC_PER_HOUR = 33;  // 一游戏小时对应的真实秒数
  G.DAY_START = 6;
  G.DAY_END = 24;

  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.wrap = (v, n) => ((v % n) + n) % n;      // 绕圈：过了头从头来，负的也落在 0 到 n 里
  G.sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);      // { 鲫鱼: 3, 虾: 2 } 一共几条
  G.dist = (ax, ay, bx, by) => Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay));      // 每帧要算几千回，比 Math.hypot 快好几倍

  /** 往一张总表里添几样。名字撞上先来的就报错：后来的悄悄盖掉先来的，要到玩的时候才看得出放错了。 */
  G.join = (table, more) => {
    for (const k of Object.keys(more || {})) if (table[k]) throw new Error(`名字撞上了：${k}`);
    return Object.assign(table, more);
  };

  // ---- 随机数（mulberry32） ----
  /** 一副自己的骰子：同一个 seed 掷出来的总是同一串。 */
  G.dice = (seed) => () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** 大家公用的那副，测试里用 setSeed 固定。 */
  let roll = G.dice(20261213);
  G.setSeed = (n) => { roll = G.dice((n >>> 0) || 1); };
  G.random = () => roll();
  G.randRange = (a, b) => a + G.random() * (b - a);
  G.randInt = (a, b) => a + Math.floor(G.random() * (b - a + 1));
  G.pick = (arr) => arr[Math.floor(G.random() * arr.length)];
  G.chance = (p) => G.random() < p;
  /** 洗一遍，原来的不动。rnd 是用哪副骰子。 */
  G.shuffle = (list, rnd) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const k = Math.floor((rnd || G.random)() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; }
    return a;
  };
  G.weightedPick = (items, weightFn) => {
    let total = 0;
    const weights = items.map((it) => { const w = Math.max(0, weightFn(it)); total += w; return w; });
    if (!items.length || total <= 0) return null;
    let r = G.random() * total;
    for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r < 0) return items[i]; }
    return items[items.length - 1];
  };

  /** 与种子无关的坐标哈希，返回 [0,1)。给美术和地图做固定的“随机”。 */
  G.hash2 = (x, y) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };

  // ---- 事件总线 ----
  const handlers = {};
  G.bus = {
    on(evt, fn) { (handlers[evt] = handlers[evt] || []).push(fn); return fn; },
    off(evt, fn) {
      const list = handlers[evt];
      if (!list) return;
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    emit(evt, payload) {
      const list = handlers[evt];
      if (!list) return;
      for (const fn of list.slice()) fn(payload);
    },
    clear() { for (const k of Object.keys(handlers)) delete handlers[k]; },
  };

  /** 9.5 -> "上午 9:30"，分钟按 10 分钟取整。 */
  G.fmtTime = (clock) => {
    const total = Math.floor(clock * 60 + 1e-6);
    const h = Math.floor(total / 60);
    const m = Math.floor((total % 60) / 10) * 10;
    const period = h < 12 ? '上午' : h === 12 ? '中午' : h < 18 ? '下午' : h < 24 ? '晚上' : '半夜';
    const h12 = h > 12 ? h - 12 : h;
    return `${period} ${h12}:${m < 10 ? '0' + m : m}`;
  };
})(globalThis.G = globalThis.G || {});
