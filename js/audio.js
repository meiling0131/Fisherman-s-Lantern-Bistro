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
  // ---------- 故事里的曲子 ----------
  // 五声小调，[音高（离 A4 几个半音，null 是歇着）, 几拍]。走单独的音量，收的时候慢慢淡掉。
  const TUNES = {
    away: {
      beat: 0.5, bass: [-12, -19, -14, -12, -12, -9, -14, -19, -9, -14, -19, -9, -19, -14, -12, -12],
      notes: [[7, 2], [5, 1], [3, 1], [5, 4], [3, 2], [0, 1], [-2, 1], [0, 4], [0, 1], [3, 1], [5, 2], [7, 3], [10, 1], [7, 2], [5, 1], [3, 1], [5, 4],
        [7, 2], [10, 1], [12, 1], [10, 3], [7, 1], [5, 2], [3, 1], [0, 1], [3, 4], [5, 1], [7, 1], [5, 1], [3, 1], [0, 3], [-2, 1], [0, 6], [null, 2]],
    },
    home: {
      beat: 0.42, bass: [-9, -14, -19, -9, -9, -14, -12, -9, -9, -12, -14, -9, -9, -19, -9, -9],
      notes: [[7, 1], [10, 1], [12, 2], [10, 2], [7, 2], [5, 1], [7, 1], [10, 2], [7, 4], [3, 1], [5, 1], [7, 2], [10, 1], [7, 1], [5, 2], [3, 1], [5, 1], [0, 2], [3, 4],
        [7, 1], [10, 1], [15, 2], [12, 2], [10, 2], [12, 1], [10, 1], [7, 1], [5, 1], [7, 4], [10, 1], [7, 1], [5, 1], [3, 1], [5, 2], [0, 2], [3, 6], [null, 2]],
    },
  };
  let tune = null;          // 正放着的：{ name, out, at 下一遍从什么时候起 }
  function pluck(type, semi, t0, dur, vol, out) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = 440 * Math.pow(2, semi / 12);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(out);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  /** 快到头了就把下一遍排上。 */
  function keepUp(me) {
    if (tune !== me) return;
    try {
      if (ctx && ctx.state === 'running') {
        if (!me.out) { me.out = ctx.createGain(); me.out.gain.value = 1; me.out.connect(master); me.at = ctx.currentTime + 0.3; }
        if (ctx.currentTime > me.at - 1.5) {
          const { beat, bass, notes } = TUNES[me.name];
          let t = Math.max(me.at, ctx.currentTime + 0.05);
          bass.forEach((n, i) => pluck('sine', n, t + i * 4 * beat, 3.4 * beat, 0.1, me.out));
          for (const [n, len] of notes) { if (n != null) pluck('triangle', n, t, Math.max(1.1, len * beat * 1.5), 0.085, me.out); t += len * beat; }
          me.at = t;
        }
      }
    } catch (e) { /* 出不了声就算了 */ }
    setTimeout(() => keepUp(me), 300);
  }
  /** 放一支曲子；同一支正放着就接着放；空串是停。 */
  A.tune = (name) => {
    if ((tune ? tune.name : '') === (name || '')) return;
    const old = tune;
    tune = null;
    try {
      if (old && old.out) { old.out.gain.setValueAtTime(1, ctx.currentTime); old.out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8); setTimeout(() => old.out.disconnect(), 1000); }
    } catch (e) { /* 忽略 */ }
    if (TUNES[name]) keepUp(tune = { name, out: null, at: 0 });
  };

  const run = (freqs, type, step, dur, vol) => freqs.forEach((f, i) => tone(type, f, f, dur, vol, i * step));

  // 音高（Hz）
  const C5 = 523, D5 = 587, E5 = 659, G5 = 784, A5 = 880, C6 = 1047, D6 = 1175, E6 = 1319, G6 = 1568;
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];      // 五声音阶（半音）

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
    // 掌勺：偏了、不错、正好；出锅：糊了点、不错、完美
    hit0: () => { noise(0.1, 0.2, 300, 1); tone('triangle', 200, 140, 0.14, 0.1); },
    hit1: () => { tone('triangle', G5, G5, 0.1, 0.13); noise(0.16, 0.12, 1500, 0.8); },
    hit2: () => { tone('square', C6, C6, 0.05, 0.07); tone('square', G6, G6, 0.13, 0.07, 0.05); noise(0.2, 0.14, 1700, 0.8); },
    burnt: () => { tone('sawtooth', 220, 130, 0.28, 0.05); noise(0.3, 0.1, 900, 0.8); },
    good: () => run([E5, G5, C6], 'triangle', 0.08, 0.22, 0.13),
    perfect: () => { run([C5, E5, G5, C6, E6], 'square', 0.07, 0.12, 0.09); tone('triangle', G6, G6, 0.45, 0.13, 0.37); },
    // 连上：一单比一单高一个音
    combo: (n) => { const f = C5 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, Math.max(0, (n || 2) - 2))] / 12); tone('triangle', f, f, 0.12, 0.13); tone('sine', f * 2, f * 2, 0.16, 0.05, 0.03); },
    // 渔火
    glowFull: () => { run([G5, C6, E6], 'triangle', 0.1, 0.45, 0.14); tone('sine', G6, G6, 0.6, 0.06, 0.3); },
    glowOn: () => { tone('sine', 262, 523, 0.6, 0.14); run([C5, E5, G5, C6, E6, G6], 'triangle', 0.07, 0.5, 0.11); noise(0.7, 0.08, 3000, 0.6); },
    glowOff: () => run([E5, C5, G5 / 2], 'triangle', 0.12, 0.4, 0.1),
    // 鱼汛、大鱼
    horn: () => { tone('sawtooth', 294, 294, 0.26, 0.1); tone('sawtooth', 392, 392, 0.55, 0.1, 0.25); noise(0.8, 0.14, 700, 0.6, 0.1); },
    strain: () => { tone('sawtooth', 120, 200, 0.32, 0.07); noise(0.28, 0.16, 600, 0.8); },
    reel: (t) => tone('square', 420 + (t || 0) * 6, 420 + (t || 0) * 6, 0.03, 0.03),
    snap: () => { noise(0.1, 0.3, 2400, 1); tone('triangle', 520, 110, 0.3, 0.12); },
    big: () => { noise(0.35, 0.26, 700, 0.7); run([G5, C6, E6, G6], 'square', 0.08, 0.14, 0.07); tone('triangle', G6, G6, 0.5, 0.1, 0.34); },
    // 收鱼笼：哗啦一声提出水，竹篾磕两下，鱼虾落进篓里
    haul: () => { noise(0.34, 0.26, 620, 0.7); noise(0.07, 0.22, 1300, 2, 0.16); noise(0.07, 0.18, 1050, 2, 0.26); for (let i = 0; i < 4; i++) tone('triangle', C5 + 130 * i, C5 + 200 * i, 0.07, 0.1, 0.3 + i * 0.07); },
    // 货船：篙子点水三下；货箱落到舱板上；鱼宴敲锣；手艺长一截
    oar: () => { for (let i = 0; i < 3; i++) { noise(0.24, 0.17, 520 + 90 * (i % 2), 0.7, i * 0.42); noise(0.05, 0.12, 1500, 2, i * 0.42); } },
    crate: () => { noise(0.1, 0.36, 260, 1); tone('square', 150, 96, 0.09, 0.08); noise(0.07, 0.24, 480, 1.4, 0.11); tone('square', 988, 988, 0.05, 0.05, 0.2); tone('square', E6, E6, 0.16, 0.05, 0.25); },
    gong: () => { tone('sine', 196, 188, 1.5, 0.2); tone('sine', 294, 285, 1.1, 0.1); tone('triangle', 523, 500, 0.7, 0.05); noise(0.5, 0.1, 900, 0.7); },
    skill: () => run([G5, C6, D6, G6], 'triangle', 0.08, 0.26, 0.12),
    potIn: () => { noise(0.14, 0.4, 200, 1); tone('triangle', 130, 90, 0.2, 0.16); run([E5, G5, C6], 'triangle', 0.1, 0.24, 0.12); },
    rush: () => { tone('sine', C6, C6, 0.5, 0.11); tone('sine', C6 * 1.5, C6 * 1.5, 0.3, 0.04); tone('sine', G5, G5, 0.6, 0.11, 0.28); },
    // 馋猫
    meow: () => { tone('triangle', 620, 920, 0.12, 0.12); tone('triangle', 920, 520, 0.26, 0.12, 0.12); },
    hiss: () => noise(0.32, 0.13, 5200, 0.8, 0, 'highpass'),
    purr: () => { for (let i = 0; i < 7; i++) noise(0.05, 0.4, 150, 1, i * 0.07, 'lowpass'); },
    // 抽牌、盖章、试菜、点名
    deal: () => { for (let i = 0; i < 3; i++) noise(0.06, 0.2, 2400, 1.2, i * 0.08); },
    stamp: () => { noise(0.09, 0.45, 240, 1, 0.32); tone('square', 140, 90, 0.1, 0.1, 0.32); },
    found: () => { run([C5, G5, C6, E6], 'triangle', 0.1, 0.32, 0.14); tone('sine', G6, G6, 0.5, 0.07, 0.42); },
    bubble: () => { tone('sine', 300, 520, 0.08, 0.13); tone('sine', 260, 440, 0.09, 0.13, 0.11); },
    wish: () => { tone('sine', D6, D6, 0.18, 0.1); tone('sine', G6, G6, 0.32, 0.08, 0.1); },
    // 木门：吱呀一声，合上时轻轻一碰
    door: () => { tone('sawtooth', 190, 300, 0.16, 0.035); noise(0.05, 0.26, 420, 1.2, 0.17); tone('triangle', 130, 90, 0.08, 0.1, 0.17); },
    // 说一句话：她高，他低，老周更低；点上一盏灯
    say: (f) => tone('triangle', f, f * 1.12, 0.08, 0.1),
    lit: () => { noise(0.18, 0.08, 4200, 0.8); run([G5, C6, E6], 'sine', 0.12, 0.7, 0.12); },
    // 客人点菜：笔划两下，单子往杆上一夹
    order: () => { noise(0.05, 0.12, 3400, 1.6); noise(0.05, 0.12, 3900, 1.6, 0.07); tone('square', A5, A5, 0.04, 0.05, 0.16); tone('square', D6, D6, 0.07, 0.05, 0.2); },
  };

  /** 播一个音效。vol 是这一次的音量倍率（默认 1），arg 交给会变调的那几个。 */
  A.play = (name, vol, arg) => {
    if (!ctx || ctx.state !== 'running' || !SFX[name] || !soundOn()) return;
    try {
      const now = ctx.currentTime;
      if (last[name] != null && now - last[name] < GAP) return;
      last[name] = now;
      k = vol == null ? 1 : vol;
      SFX[name](arg);
    } catch (e) { /* 出不了声就算了 */ }
  };

  /** 离玩家远的动静小声一点。 */
  function at(x, y) {
    const p = G.player;
    if (!p || x == null) return 1;
    return G.dist(p.x, p.y, x, y) > FAR ? 0.35 : 1;
  }

  /** 手机震一下（设置里能关，不支持的设备没反应）。 */
  function buzz(pattern) {
    try { if (G.state.settings.haptics && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* 忽略 */ }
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
    bus.on('fish:caught', (e) => play(e.big ? 'big' : G.FISH[e.sp].tier === 3 ? 'fanfare' : 'catch'));
    bus.on('fish:escaped', (e) => play(e.big ? 'snap' : 'miss'));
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
    bus.on('day:end', (e) => { play('night'); if (e.grade) play('stamp'); });
    bus.on('wok:hit', (e) => play('hit' + e.mark));
    bus.on('wok:hiss', (e) => play('sizzle', e.hot ? 0.9 : 0.45));
    bus.on('wok:done', (e) => play(['burnt', 'good', 'perfect'][e.grade]));
    bus.on('combo', (e) => play('combo', 1, e.n));
    bus.on('glow:full', () => play('glowFull'));
    bus.on('glow:on', () => play('glowOn'));
    bus.on('glow:off', () => play('glowOff'));
    bus.on('trap:haul', () => play('haul'));
    bus.on('pot:new', () => play('potIn'));
    bus.on('pot:start', () => play('bubble', 0.5 * at(G.map.restaurant.stoveStand.x * G.TILE, G.map.restaurant.stoveStand.y * G.TILE)));
    bus.on('pot:done', () => play('cooked', 0.6 * at(G.map.restaurant.stoveStand.x * G.TILE, G.map.restaurant.stoveStand.y * G.TILE)));
    bus.on('boat:come', () => play('oar'));
    bus.on('boat:leave', () => play('oar', 0.8));
    bus.on('boat:deliver', () => play('crate'));
    bus.on('boat:full', () => play('fanfare'));
    bus.on('feast:medal', () => play('gong'));
    bus.on('craft:up', () => setTimeout(() => play('skill'), 650));      // 等出锅那一声响完
    bus.on('craft:chosen', () => play('reward'));
    bus.on('rush:soon', () => play('rush'));
    bus.on('run:start', () => play('horn'));
    bus.on('run:bonus', () => play('reward'));
    bus.on('run:end', (e) => { if (e.caught) play('chime'); });
    bus.on('tour:come', () => play('horn', 0.7));
    bus.on('fight:start', () => play('splash'));
    bus.on('fight:phase', (e) => { if (e.phase === 'surge') { play('strain'); buzz([30, 40, 30]); } });
    bus.on('fight:reel', (e) => play('reel', 1, e.tension));
    bus.on('cat:come', () => play('meow', 0.6));
    bus.on('cat:wait', () => play('meow'));
    bus.on('cat:steal', () => play('hiss'));
    bus.on('cat:shoo', () => play('hiss'));
    for (const evt of ['cat:fed', 'cat:home', 'cat:pet']) bus.on(evt, () => play('purr'));
    bus.on('perk:chosen', () => play('reward'));
    bus.on('card:chosen', () => play('reward'));
    bus.on('lab:test', (e) => play(e.fresh ? 'found' : e.ok ? 'good' : 'bubble'));
    bus.on('wish:new', () => play('wish'));
    bus.on('customer:want', (e) => play('order', at(e.customer.actor.x, e.customer.actor.y)));
    bus.on('customer:swap', (e) => play('pop', 0.6 * at(e.customer.actor.x, e.customer.actor.y)));
    bus.on('customer:soup', (e) => play('bubble', 0.7 * at(e.customer.actor.x, e.customer.actor.y)));
    bus.on('shift:end', () => play('chime'));
    bus.on('book:chosen', () => play('order'));
    bus.on('book:come', () => play('rush', 0.8));
    bus.on('book:short', () => play('warn', 0.8));
    bus.on('book:done', () => play('reward'));
    bus.on('home:wake', () => play('morning'));
    // 一年的故事
    const PITCH = { [G.Story.HER]: 620, [G.Story.HIM]: 370, 老周: 240 };
    bus.on('scene:start', (e) => A.tune(e.id === 'prologue' ? 'away' : 'home'));
    bus.on('scene:end', () => setTimeout(() => { if (!G.Scenes.on() && !G.Tale.night) A.tune(''); }, 150));      // 接着还有一幕、或者他正等着汤，曲子就不停
    bus.on('scene:line', (e) => { if (PITCH[e.who]) play('say', 1, PITCH[e.who]); });
    bus.on('scene:cue', (e) => play(e.name, 0.8));
    bus.on('tale:hello', () => play('wish'));
    bus.on('tale:hope', () => { play('glowFull'); setTimeout(() => play('reward'), 500); });
    bus.on('tale:boat', () => { play('oar'); setTimeout(() => play('rush'), 900); });
    bus.on('tale:fish', () => play('haul'));
    bus.on('tale:home', () => play('fanfare'));
    bus.on('tale:lamp', (e) => play('lit', at(e.x, e.y)));
    bus.on('tale:chat', () => play('say', 1, 370));
    for (const evt of ['home:enter', 'home:leave']) bus.on(evt, () => play('door'));
    bus.on('toast', (e) => { if (e && e.kind === 'warn') play('warn', 0.8); });
  };
})(globalThis.G = globalThis.G || {});
