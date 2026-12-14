// 音效：全部用 WebAudio 现场合成，没有音频文件。
// 浏览器要求先有一次触碰才能出声，所以第一次点屏幕时才启动；出任何问题都当作静音，不影响游戏。
(function (G) {
  'use strict';

  const A = (G.Audio = {});
  const VOLUME = 0.5;       // 总音量
  const GAP = 0.045;        // 同一种声音最短间隔（秒），免得叠成一片
  const FAR = 10 * G.TILE;  // 离玩家这么远的动静，声音小一截

  let ctx = null, master = null, noiseBuf = null;
  let k = 1;                // 这一次播放的音量倍率
  const last = {};

  const soundOn = () => !G.state || !G.state.settings || G.state.settings.sound !== false;

  /** 在一次触碰里调用：建好（或唤醒）音频。可以反复调。 */
  A.unlock = () => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = soundOn() ? VOLUME : 0;
        master.connect(ctx.destination);
        const n = Math.floor(ctx.sampleRate);
        noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running' && ctx.resume) {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
      return true;
    } catch (e) {
      ctx = null;
      return false;
    }
  };

  A.ready = () => !!ctx && ctx.state === 'running';

  /** 设置里的静音开关。 */
  A.setEnabled = (on) => {
    try { if (master) master.gain.value = on ? VOLUME : 0; } catch (e) { /* 忽略 */ }
  };

  // ---------- 合成 ----------
  function envelope(g, t0, vol, dur) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }
  /** 一个音：从 f0 滑到 f1，响 dur 秒。 */
  function tone(type, f0, f1, dur, vol, delay) {
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    envelope(g, t0, vol * k, dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }
  /** 一阵沙沙声：白噪声过滤波器。 */
  function noise(dur, vol, freq, q, delay, kind) {
    const t0 = ctx.currentTime + (delay || 0);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf;
    f.type = kind || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q || 1;
    envelope(g, t0, vol * k, dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0, Math.random() * 0.6);
    src.stop(t0 + dur + 0.03);
  }
  const run = (freqs, type, step, dur, vol) => freqs.forEach((f, i) => tone(type, f, f, dur, vol, i * step));

  // 音高（Hz）
  const C5 = 523, D5 = 587, E5 = 659, G5 = 784, A5 = 880, C6 = 1047, D6 = 1175, E6 = 1319, G6 = 1568;

  const SFX = {
    tap: () => tone('square', 700, 700, 0.035, 0.04),
    grab: () => { noise(0.16, 0.3, 850, 0.8); tone('sine', 300, 160, 0.1, 0.1); },
    throw: () => { noise(0.12, 0.16, 2600, 1.4); tone('triangle', 620, 260, 0.11, 0.07); },
    splash: () => { noise(0.2, 0.22, 650, 0.7); noise(0.1, 0.1, 2200, 1.2, 0.03); },
    thud: () => noise(0.1, 0.2, 320, 1),
    catch: () => { tone('square', C5, C5, 0.06, 0.07); tone('square', G5, G5, 0.07, 0.07, 0.06); tone('square', C6, C6, 0.12, 0.07, 0.12); },
    miss: () => tone('triangle', 240, 150, 0.16, 0.12),
    coin: () => { tone('square', 988, 988, 0.05, 0.06); tone('square', E6, E6, 0.18, 0.06, 0.05); },
    sizzle: () => noise(0.35, 0.1, 5200, 0.9, 0, 'highpass'),
    cooked: () => { tone('triangle', A5, A5, 0.14, 0.16); tone('triangle', D6, D6, 0.26, 0.14, 0.11); },
    chop: () => { noise(0.07, 0.34, 520, 1.3); tone('square', 170, 90, 0.07, 0.07); },
    clink: () => { noise(0.05, 0.22, 3200, 2); tone('triangle', 1400, 900, 0.07, 0.1); },
    pop: () => tone('sine', 420, 860, 0.11, 0.16),
    buy: () => { tone('square', 784, 784, 0.05, 0.05); tone('square', 988, 988, 0.1, 0.05, 0.05); },
    hammer: () => { for (let i = 0; i < 3; i++) { noise(0.06, 0.3, 700, 1.4, i * 0.14); tone('square', 210, 120, 0.06, 0.06, i * 0.14); } },
    fanfare: () => { run([C5, E5, G5, C6], 'square', 0.09, 0.14, 0.07); tone('triangle', C6, C6, 0.5, 0.12, 0.36); tone('triangle', E6, E6, 0.5, 0.1, 0.36); },
    chime: () => run([G5, C6, E6], 'triangle', 0.08, 0.3, 0.13),
    reward: () => { run([E5, G5, C6, E6, G6], 'square', 0.06, 0.1, 0.06); },
    bell: () => { tone('sine', D6, D6, 0.4, 0.1); tone('sine', D6 * 1.5, D6 * 1.5, 0.3, 0.04); },
    grumble: () => { tone('sawtooth', 170, 110, 0.22, 0.07); tone('sawtooth', 150, 95, 0.2, 0.06, 0.16); },
    open: () => { tone('sine', G5, G5, 0.3, 0.12); tone('sine', C6, C6, 0.5, 0.12, 0.12); },
    close: () => { tone('sine', C6, C6, 0.25, 0.1); tone('sine', G5, G5, 0.45, 0.1, 0.12); },
    night: () => run([E5, D5, C5, G5 / 2], 'triangle', 0.22, 0.5, 0.14),
    morning: () => run([C5, E5, G5, E5, C6], 'triangle', 0.11, 0.24, 0.13),
    warn: () => { tone('triangle', 330, 300, 0.1, 0.12); tone('triangle', 300, 260, 0.14, 0.12, 0.1); },
    hello: () => { tone('triangle', E5, A5, 0.09, 0.1); },
  };

  /** 播一个音效。vol 是这一次的音量倍率（默认 1）。 */
  A.play = (name, vol) => {
    if (!ctx || ctx.state !== 'running' || !SFX[name] || !soundOn()) return;
    try {
      const now = ctx.currentTime;
      if (last[name] != null && now - last[name] < GAP) return;
      last[name] = now;
      k = vol == null ? 1 : vol;
      SFX[name]();
    } catch (e) { /* 出不了声就算了 */ }
  };

  /** 离玩家远的动静小声一点。 */
  function at(x, y) {
    const p = G.player;
    if (!p || x == null) return 1;
    return G.dist(p.x, p.y, x, y) > FAR ? 0.35 : 1;
  }

  A.init = () => {
    const bus = G.bus, play = A.play;
    // 任何一次触碰都顺手把音频叫醒（切到后台再回来时，iOS 会把它停掉）
    const wake = () => { if (!ctx || ctx.state !== 'running') A.unlock(); };
    for (const evt of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(evt, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      try {
        if (!ctx) return;
        if (document.hidden) { if (ctx.suspend) ctx.suspend(); } else if (ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      } catch (e) { /* 忽略 */ }
    });

    bus.on('strike', (e) => play(e.hand ? 'grab' : 'throw'));
    bus.on('splash', (e) => { if (!e.hand) play(e.water ? 'splash' : 'thud', 0.8); });
    bus.on('fish:caught', e => play(G.FISH[e.sp].tier === 3 ? 'fanfare' : 'catch'));
    bus.on('fish:escaped', () => play('miss'));
    bus.on('fish:toobig', () => play('miss'));
    bus.on('coins', (e) => play('coin', at(e.x, e.y)));
    bus.on('stove:queued', () => play('sizzle', at(G.map.restaurant.stoveStand.x * G.TILE, G.map.restaurant.stoveStand.y * G.TILE)));
    bus.on('dish:cooked', () => play('cooked', at(G.map.restaurant.stoveStand.x * G.TILE, G.map.restaurant.stoveStand.y * G.TILE)));
    bus.on('node:hit', (e) => play(e.kind === 'tree' ? 'chop' : 'clink'));
    bus.on('node:done', () => play('pop'));
    bus.on('garden:harvest', () => play('pop'));
    bus.on('shop:buy', () => play('buy'));
    bus.on('build:start', () => play('hammer'));
    bus.on('build:done', () => play('fanfare'));
    bus.on('quest:done', () => play('chime'));
    bus.on('quest:claimed', () => play('reward'));
    bus.on('resident:new', () => play('chime'));
    bus.on('resident:job', () => play('pop'));
    bus.on('resident:tap', () => play('hello'));
    bus.on('customer:arrive', (e) => play('bell', 0.7 * at(e.customer.actor.x, e.customer.actor.y)));
    bus.on('customer:left', (e) => {
      if (e.reason === 'angry' || e.reason === 'nothing' || e.reason === 'noSeat') play('grumble', at(e.customer.actor.x, e.customer.actor.y));
    });
    bus.on('open:changed', (e) => play(e && e.open ? 'open' : 'close'));
    bus.on('day:end', () => play('night'));
    bus.on('day:start', () => play('morning'));
    bus.on('toast', (e) => { if (e && e.kind === 'warn') play('warn', 0.8); });
  };
})(globalThis.G = globalThis.G || {});
