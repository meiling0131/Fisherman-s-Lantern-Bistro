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
    // 海上：慢，一句歇一口气，中间听得见水声；第三句是家里那支曲子的头几个音
    sea: {
      beat: 0.62, bass: [-12, -12, -19, -19, -14, -14, -9, -9, -12, -12, -9, -9, -14, -19, -12, -12, -9, -14, -19, -19, -14, -9, -12, -12],
      notes: [[7, 3], [null, 1], [10, 2], [7, 2], [5, 4], [null, 4], [3, 3], [5, 1], [7, 2], [3, 2], [0, 4], [null, 4],
        [7, 1], [10, 1], [12, 2], [10, 2], [7, 2], [5, 4], [null, 4], [0, 1], [3, 1], [5, 2], [3, 2], [-2, 2], [0, 4], [null, 4],
        [12, 3], [10, 1], [7, 4], [null, 2], [5, 2], [3, 4], [5, 1], [7, 1], [3, 2], [0, 4], [null, 4], [null, 4]],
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

  // ---------- 人在海上，一直有的声音 ----------
  // 远处的浪一起一伏，船走得越快船边的水越响；没帆的时候一桨一桨，有了帆偶尔吱呀一声；白天有海鸥。
  // 夜里离得近了，听得见广顺号敲盆、石头塔的钟。离了海（返航、重开一局）自己就停。
  let surf = null;          // { far 远处的浪, near 船边的水：音量旋钮, stop, 各样还有几秒再响 }
  /** 一直响着的水声：白噪声过一道滤波，返回音量旋钮。 */
  function water(kind, freq, q) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = kind; f.frequency.value = freq; f.Q.value = q;
    g.gain.value = 0;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    return { gain: g.gain, freq: f.frequency, stop: () => { g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); setTimeout(() => { src.stop(); g.disconnect(); }, 2500); } };
  }
  function sail() {
    const Z = G.Sea, t = Z.trip, STEP = 0.2;
    try {
      if (!t) {
        if (surf && surf.far) { surf.far.stop(); surf.near.stop(); }
        surf = null;
        if (tune && tune.name === 'sea') A.tune('');
        return;
      }
      if (ctx && ctx.state === 'running') {
        if (!surf.far) { surf.far = water('lowpass', 380, 0.6); surf.near = water('bandpass', 950, 0.5); }
        const p = G.player, now = ctx.currentTime, still = G.Sim.paused || G.Scenes.on(), v = still ? 0 : Math.min(1, Math.hypot(p.vx, p.vy) / 110), s = G.state;
        surf.far.gain.setTargetAtTime(0.075 + 0.035 * Math.sin(now * 0.75) + 0.02 * Math.sin(now * 0.43 + 1), now, 0.4);
        surf.near.gain.setTargetAtTime(0.06 * v, now, 0.25);
        const every = (key, sec, name, vol) => { if ((surf[key] = (surf[key] == null ? sec * 0.6 : surf[key]) - STEP) > 0) return; surf[key] = sec * (0.7 + Math.random() * 0.6); A.play(name, vol); };
        if (!still) {
          if (s.buildings.dock < Z.SAIL) { if (v > 0.15 && (surf.row -= STEP) <= 0) { surf.row = 0.8; A.play('stroke', 0.5 + v * 0.4); } } else if (v > 0.3) every('hull', 9, 'hull', 0.7);
          if (s.clock > 7 && s.clock < 17.5) every('gull', 13, 'gull', 0.7);
          if (Z.lit(s)) for (const [id, reach, sec, name] of [['qian', 34, 6, 'pan'], ['feng', 60, 8, 'toll']]) {      // 离得越近越响；吃过了就不敲了
            const l = G.SeaMap.light(id), d = G.SeaMap.off(l, p.x / G.TILE, p.y / G.TILE);
            if (Z.shown(s).includes(id) && d < reach && !(id === 'qian' && s.daily.sea.fed.qian)) every(id, sec, name, 0.15 + 0.85 * Math.pow(1 - Math.max(0, d) / reach, 1.5));
          }
        }
      }
    } catch (e) { /* 出不了声就算了 */ }
    setTimeout(sail, STEP * 1000);
  }

  // ---------- 滑坡的时候，一直有的声音 ----------
  // 板子底下沙沙地响，越快越响；沙子会唱歌的地方（各镇美术里的 out.hum，几赫兹）再跟着嗡嗡地唱。滑完自己就停。
  let slip = null;          // { hiss 沙沙声, hum 唱的那几个音 }
  function hum(f) {
    const g = ctx.createGain(), list = [1, 1.5, 2].map((n) => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f * n; o.connect(g); o.start(); return o; });
    g.gain.value = 0;
    g.connect(master);
    return { set: (v) => { g.gain.setTargetAtTime(0.09 * v, ctx.currentTime, 0.12); list.forEach((o, i) => o.frequency.setTargetAtTime(f * [1, 1.5, 2][i] * (0.86 + 0.3 * v), ctx.currentTime, 0.12)); }, stop: () => { g.gain.setTargetAtTime(0, ctx.currentTime, 0.3); setTimeout(() => { for (const o of list) o.stop(); g.disconnect(); }, 1500); } };
  }
  function slide() {
    const r = G.Outing.run;
    try {
      if (!r || !ctx || !soundOn()) { if (slip) { slip.hiss.stop(); if (slip.hum) slip.hum.stop(); } slip = null; if (!r) return; } else {
        const pitch = G.OutingArt.of(G.Town.at).hum, v = r.z || G.Sim.paused ? 0 : G.clamp((r.v - 50) / 180, 0, 1);
        if (!slip) slip = { hiss: water('bandpass', 700, 0.5), hum: pitch ? hum(pitch) : null };
        slip.hiss.gain.setTargetAtTime(v * 0.3 + Math.min(0.16, Math.abs(r.du) * 0.0016) * (v && 1), ctx.currentTime, 0.05);
        slip.hiss.freq.setTargetAtTime(520 + 1500 * v, ctx.currentTime, 0.1);
        if (slip.hum) slip.hum.set(v);
      }
    } catch (e) { /* 出不了声就算了 */ }
    setTimeout(slide, 50);
  }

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
    knock: () => { noise(0.05, 0.24, 900, 1.6); tone('square', 230, 150, 0.05, 0.05); },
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
    steps: () => { for (let i = 0; i < 4; i++) { noise(0.05, 0.2, 380 + i * 70, 1.6, i * 0.085); tone('triangle', 120 + i * 12, 90, 0.05, 0.07, i * 0.085); } },
    ding: () => { tone('sine', 1568, 1568, 0.45, 0.09); tone('sine', 2352, 2352, 0.3, 0.03); tone('sine', 1568, 1568, 0.4, 0.07, 0.2); },
    pour: () => { noise(0.4, 0.12, 1400, 1.2); tone('sine', 420, 760, 0.36, 0.06); },
    swing: () => { noise(0.22, 0.14, 700, 0.8); tone('sine', 330, 494, 0.16, 0.08, 0.02); },
    turn: () => { noise(0.1, 0.16, 1150, 0.9); tone('triangle', 392, 560, 0.09, 0.1, 0.02); noise(0.04, 0.24, 860, 1.6, 0.11); },
    sheet: () => { noise(0.18, 0.2, 1900, 0.7); noise(0.14, 0.14, 1300, 0.7, 0.16); },
    door: () => { tone('sawtooth', 190, 300, 0.16, 0.035); noise(0.05, 0.26, 420, 1.2, 0.17); tone('triangle', 130, 90, 0.08, 0.1, 0.17); },
    // 坐车：马蹄嗒嗒，车轴吱呀，铃铛响两声；到了邻镇的一声招呼；骆驼哼哼
    cart: () => { for (let i = 0; i < 10; i++) { const d = i * 0.21 + (i % 2 ? 0.02 : 0); noise(0.045, i % 2 ? 0.16 : 0.24, i % 2 ? 900 : 640, 2.4, d); tone('triangle', i % 2 ? 300 : 230, 140, 0.05, 0.08, d); } for (const d of [0.1, 0.94, 1.78]) { tone('sine', G6, G6, 0.22, 0.035, d); tone('sine', E6, E6, 0.2, 0.025, d + 0.1); } tone('sawtooth', 210, 250, 0.2, 0.012, 0.6); tone('sawtooth', 240, 200, 0.2, 0.012, 1.4); },
    sandy: () => { run([E5, 698, 831, A5, 831, 698, E5], 'triangle', 0.13, 0.34, 0.12); noise(0.9, 0.05, 2600, 0.5, 0.1); },
    snowy: () => { run([G6, E6, C6, D6, G5], 'sine', 0.16, 0.8, 0.08); noise(0.9, 0.03, 5200, 0.5, 0.1); },
    camel: () => { tone('sawtooth', 130, 92, 0.5, 0.06); noise(0.5, 0.12, 260, 1.2); },
    warm: () => { noise(0.8, 0.1, 900, 0.6); run([C5, E5, G5], 'sine', 0.16, 0.7, 0.1); },
    // 过节：大鼓、烟花升空、炸开、拆红包；捡起时令料
    drum: () => { tone('sine', 150, 62, 0.26, 0.34); noise(0.07, 0.3, 210, 1.1); },
    whistle: () => { tone('sine', 640, 1900, 0.8, 0.05); noise(0.5, 0.06, 3200, 0.8); },
    boom: (m) => { noise(0.5, 0.42, 150, 0.6); tone('sine', 96, 44, 0.4, 0.24); for (let i = 0; i < 3 + (m || 0) * 4; i++) noise(0.05, 0.12, 3600 + i * 260, 1.4, 0.16 + i * 0.06); },
    paper: () => { noise(0.11, 0.24, 2700, 0.9); noise(0.08, 0.18, 1800, 0.9, 0.08); tone('triangle', E6, G6, 0.12, 0.08, 0.14); },
    pluck: () => { noise(0.08, 0.2, 1700, 1.1); tone('triangle', A5, C6, 0.07, 0.11, 0.04); tone('triangle', E6, E6, 0.1, 0.08, 0.11); },
    // 大集：纸网破了；开戏的锣鼓点；观海轮吱呀一声转起来；裁布
    tear: () => { noise(0.12, 0.3, 2900, 0.8); noise(0.1, 0.2, 1500, 1, 0.07); tone('triangle', 420, 200, 0.16, 0.08, 0.05); },
    curtain: () => { for (const [i, d] of [0, 0.2, 0.4, 0.5, 0.6, 0.8].entries()) { tone('sine', 150, 70, 0.16, 0.24, d); noise(0.05, 0.2, 260, 1.2, d); if (i % 2) { tone('sine', 392, 376, 0.5, 0.08, d); noise(0.2, 0.05, 4200, 0.8, d); } } },
    wheel: () => { tone('sawtooth', 120, 170, 0.5, 0.03); tone('sawtooth', 170, 130, 0.5, 0.03, 0.5); run([C5, E5, G5, C6], 'sine', 0.22, 0.8, 0.09); },
    snip: () => { for (let i = 0; i < 3; i++) { noise(0.03, 0.22, 4200, 2, i * 0.13); noise(0.03, 0.2, 3300, 2, i * 0.13 + 0.05); } run([G5, C6, E6], 'triangle', 0.08, 0.26, 0.11); },
    // 说一句话：她高，他低，老周更低；点上一盏灯
    say: (f) => tone('triangle', f, f * 1.12, 0.08, 0.1),
    lit: () => { noise(0.18, 0.08, 4200, 0.8); run([G5, C6, E6], 'sine', 0.12, 0.7, 0.12); },
    rain: () => { noise(1, 0.16, 1700, 0.4); noise(1, 0.13, 900, 0.5, 0.35); for (let i = 0; i < 8; i++) noise(0.03, 0.1, 3200, 3, 0.1 + i * 0.13); },
    // 出海：一桨、帆绳吱呀、海鸥；撞上礁石；加把劲；网上来（一条比一条高）；海豚；雾退开；敲盆；塔上的钟
    stroke: () => { noise(0.2, 0.15, 480, 0.7); noise(0.05, 0.08, 1700, 2, 0.14); },
    hull: () => { tone('sawtooth', 150, 205, 0.2, 0.012); tone('sawtooth', 205, 165, 0.26, 0.01, 0.22); },
    shanty: () => { for (const [f, g, d, t] of [[175, 233, 0, 0.42], [262, 175, 0.5, 0.8]]) { tone('sawtooth', f, g, t, 0.028, d); tone('triangle', f, g, t, 0.13, d + 0.02); tone('triangle', f * 1.5, g * 1.5, t, 0.05, d + 0.05); } noise(0.4, 0.14, 520, 0.7, 1.2); },      // 船工的号子：嘿——哟，跟着一桨
    gull: () => { for (const d of [0, 0.5]) { tone('triangle', 1180, 1620, 0.1, 0.035, d); tone('triangle', 1600, 960, 0.3, 0.04, d + 0.1); } },
    reef: () => { noise(0.18, 0.5, 170, 1); noise(0.06, 0.3, 1100, 2, 0.02); tone('triangle', 150, 80, 0.18, 0.16); noise(0.4, 0.2, 700, 0.6, 0.1); },
    dash: () => { noise(0.34, 0.24, 760, 0.6); noise(0.2, 0.14, 1900, 0.9, 0.05); tone('triangle', 330, 560, 0.2, 0.06); },
    net: (n) => { const f = C5 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, (n || 1) - 1)] / 12); noise(0.14, 0.2, 700, 0.7); tone('triangle', f, f, 0.12, 0.13, 0.03); },
    dolphin: () => { for (let i = 0; i < 5; i++) tone('sine', 1500 + i * 180, 2500 + i * 160, 0.07, 0.05, i * 0.085); noise(0.3, 0.16, 700, 0.7, 0.3); },
    clearing: () => { noise(1.6, 0.07, 1300, 0.4); run([G5 / 2, C5, D5, G5, C6], 'sine', 0.24, 1.1, 0.1); },
    misty: () => { tone('sine', 104, 98, 1.3, 0.13); tone('triangle', 156, 148, 1.1, 0.04); },
    pan: () => { for (const [i, d] of [0, 0.2, 0.4, 0.56, 0.72].entries()) { tone('triangle', i % 2 ? 830 : 760, i % 2 ? 810 : 740, 0.13, 0.07, d); noise(0.04, 0.16, 2700, 3, d); } },
    toll: () => { tone('sine', 262, 260, 3, 0.16); tone('sine', 392, 390, 2.2, 0.06); tone('sine', 629, 624, 1.5, 0.05); noise(0.05, 0.12, 900, 2); },
    cast: () => { noise(0.3, 0.2, 520, 0.7); noise(0.08, 0.2, 380, 1.4); noise(0.26, 0.16, 610, 0.7, 0.45); run([G5, C6, D6], 'triangle', 0.16, 0.5, 0.08); },
    ashore: () => { noise(0.26, 0.18, 520, 0.7); tone('triangle', 130, 90, 0.1, 0.14, 0.3); noise(0.07, 0.24, 420, 1.2, 0.3); run([C6, G5, E6], 'triangle', 0.14, 0.4, 0.1); },
    // 外头：一铲子下去；蹦起来、飞出去、落下来；给景照个相
    dig: () => { noise(0.13, 0.34, 760, 0.7); noise(0.16, 0.2, 2300, 0.6, 0.05); tone('triangle', 150, 90, 0.08, 0.08); },
    hop: () => { tone('sine', 320, 640, 0.13, 0.12); noise(0.1, 0.12, 1700, 0.8); },
    whoosh: () => { noise(0.5, 0.2, 1100, 0.5); tone('triangle', 290, 880, 0.42, 0.08); },
    land: () => { noise(0.18, 0.34, 380, 0.7); noise(0.2, 0.16, 1900, 0.6, 0.02); },
    shutter: () => { noise(0.03, 0.34, 3400, 2); noise(0.04, 0.26, 2100, 2, 0.09); run([G5, C6, E6], 'sine', 0.09, 0.5, 0.1); },
    // 自家地里：割草、翻土下种、浇水；收成一格接一格，音一格一格往上走
    mow: () => { noise(0.08, 0.2, 2500, 0.9); noise(0.05, 0.12, 1500, 1.2, 0.03); },
    sow: () => { noise(0.07, 0.2, 380, 0.9); tone('sine', 300, 220, 0.05, 0.06); },
    water: () => { noise(0.13, 0.1, 1700, 0.8); tone('sine', 760, 1180, 0.06, 0.05, 0.02); },
    reap: (n) => { const f = C5 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, n || 0)] / 12); noise(0.05, 0.16, 1500, 1.1); tone('triangle', f, f * 1.04, 0.1, 0.12); },
    flutter: () => { for (let i = 0; i < 5; i++) noise(0.022, 0.2 - i * 0.03, 1300 + i * 280, 1.3, i * 0.042); tone('sine', 3100, 3700, 0.05, 0.035, 0.06); },
    // 客人点菜：笔划两下，单子往杆上一夹
    order: () => { noise(0.05, 0.12, 3400, 1.6); noise(0.05, 0.12, 3900, 1.6, 0.07); tone('square', A5, A5, 0.04, 0.05, 0.16); tone('square', D6, D6, 0.07, 0.05, 0.2); },
    // 小屋的家具：弹一段琴、黄雀叫、落子、织几梭、推磨、摇椅吱呀、浇水、拨星星、吹灯；搬东西：放稳了、挂上墙、收起来
    zither: (n) => [[0, 7, 9, 12, 9], [12, 9, 7, 4, 2], [4, 7, 4, 2, 0], [7, 9, 12, 14, 12]][(n || 0) % 4].forEach((v, i) => { const f = 220 * Math.pow(2, v / 12); tone('triangle', f, f * 0.998, 1.2, 0.17, i * 0.27); tone('sine', f * 2, f * 2, 0.5, 0.045, i * 0.27); }),
    bird: () => { for (let i = 0; i < 4; i++) { tone('sine', 2500 + 220 * (i % 3), 3500, 0.055, 0.07, i * 0.13); tone('sine', 3400, 2700, 0.05, 0.05, i * 0.13 + 0.06); } },
    piece: () => { noise(0.03, 0.3, 2600, 3); tone('triangle', 940, 700, 0.05, 0.12); },
    loom: () => { for (let i = 0; i < 6; i++) { noise(0.04, 0.24, i % 2 ? 900 : 1500, 2.2, i * 0.13); tone('triangle', i % 2 ? 190 : 260, 150, 0.04, 0.06, i * 0.13); } },
    mill: () => { noise(1.1, 0.5, 130, 0.8, 0, 'lowpass'); noise(1, 0.09, 820, 0.7, 0.05); },
    creak: () => { tone('sawtooth', 150, 210, 0.22, 0.036); tone('sawtooth', 205, 150, 0.26, 0.032, 0.3); noise(0.05, 0.16, 380, 1.2, 0.02); },
    drip: () => { for (let i = 0; i < 3; i++) tone('sine', 900 + 180 * i, 1500 + 160 * i, 0.05, 0.09, i * 0.1); },
    stars: () => run([E6, G6, C6 * 2, D6 * 2, G6 * 2], 'sine', 0.1, 0.6, 0.055),
    snuff: () => { noise(0.2, 0.13, 2200, 0.6); tone('sine', 420, 240, 0.18, 0.05, 0.03); },
    place: () => { noise(0.09, 0.32, 300, 1); tone('triangle', 160, 104, 0.09, 0.13); },
    hang: () => { noise(0.04, 0.24, 1700, 2); noise(0.04, 0.24, 1500, 2, 0.11); tone('triangle', 520, 440, 0.05, 0.08, 0.11); },
    stow: () => { noise(0.11, 0.2, 900, 0.8); tone('triangle', 300, 440, 0.09, 0.09, 0.03); },
  };

  /** 听见什么事就响哪一声。要分大小、远近、好坏的，在 A.init 里另写。 */
  const ON = {
    miss: 'fish:toobig', pop: 'node:done garden:harvest resident:job farm:egg', buy: 'shop:buy bazaar:buy town:buy farm:order', hammer: 'build:start',
    reward: 'quest:claimed resident:train craft:chosen run:bonus perk:chosen card:chosen branch:open book:done bazaar:redeem prize:got prize:bag wear:got sea:route farm:bed',
    chime: 'resident:new cat:grown shift:end bazaar:ride farm:done swap:done birds:clear', hello: 'resident:tap bazaar:guest swap:come swap:ask', glowFull: 'glow:full out:open', glowOn: 'glow:on',
    glowOff: 'glow:off', haul: 'trap:haul auto:collect tale:fish', steps: 'floor', sheet: 'inn:tidy', potIn: 'pot:new', oar: 'boat:come sea:furl', crate: 'boat:deliver side:box sea:crate farm:clear',
    fanfare: 'boat:full tale:home out:full', gong: 'feast:medal', rush: 'rush:soon', horn: 'run:start run:wave', splash: 'fight:start', meow: 'cat:wait cat:play cat:kitten', hiss: 'cat:steal cat:shoo',
    wish: 'cat:heart wish:new tale:hello sea:sight', order: 'book:chosen scene:pick', morning: 'home:wake', drum: 'fair:drum', whistle: 'fair:launch', paper: 'fair:open', pluck: 'forage:pick out:pick out:earn',
    coin: 'bazaar:sell store:clear out:trade', grumble: 'bazaar:gone', snip: 'bazaar:dress wear:buy', curtain: 'bazaar:gong', wheel: 'bazaar:turn', camel: 'town:pet', warm: 'town:soak', reef: 'sea:bump',
    snap: 'sea:lost', found: 'sea:note farm:seed', dolphin: 'sea:dolphin', misty: 'sea:mist', dig: 'out:hit', hop: 'out:hop', whoosh: 'out:fly', land: 'out:land', shutter: 'out:sight',
    bird: 'birds:come', flutter: 'birds:hop birds:off birds:shoo', stars: 'farm:relic', mow: 'farm:cut', throw: 'farm:shoo birds:shoo',
    clearing: 'sea:clear', purr: 'cat:fed cat:home cat:pet cat:eat cat:round', door: 'home:enter home:leave',
  };

  const KIT = { tone, noise, run };
  /** 晚到的几份自己带的声，写法跟外镇的一样。 */
  A.add = (sounds) => G.join(SFX, sounds);
  /** 播一个音效。vol 是这一次的音量倍率（默认 1），arg 交给会变调的那几个。外镇自己的声写在它的画里：sounds { 名字: (arg, k) => … }，k 就是 KIT。 */
  A.play = (name, vol, arg) => {
    const make = (G.Town.at && G.TownArt.of(G.Town.at)?.sounds?.[name]) || SFX[name];
    if (!ctx || ctx.state !== 'running' || !make || !soundOn()) return;
    try {
      const now = ctx.currentTime;
      if (last[name] != null && now - last[name] < GAP) return;
      last[name] = now;
      k = vol == null ? 1 : vol;
      make(arg, KIT);
    } catch (e) { /* 出不了声就算了 */ }
  };

  /** 离玩家远的动静小声一点。 */
  const at = (o) => (G.player && o.x != null && G.dist(G.player.x, G.player.y, o.x, o.y) > FAR ? 0.35 : 1);
  const stove = () => { const q = G.map.restaurant.stoveStand; return at({ x: q.x * G.TILE, y: q.y * G.TILE }); };

  /** 手机震一下（设置里能关，不支持的设备没反应）。 */
  const buzz = (A.buzz = (pattern) => { try { if (G.state.settings.haptics && navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* 忽略 */ } });

  A.init = () => {
    const play = A.play;
    const bus = { on: (evt, fn) => G.Town.hear(evt, (e) => { if (!G.Sim.resting) fn(e); }) };      // 人在镇上、正歇着的时候，家里的动静听不见
    // 任何一次触碰都顺手把音频叫醒（切到后台再回来时，iOS 会把它停掉）
    const wake = () => { if (!ctx || ctx.state !== 'running') A.unlock(); };
    for (const evt of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(evt, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => {
      try {
        if (!ctx) return;
        if (document.hidden) { if (ctx.suspend) ctx.suspend(); } else if (ctx.resume) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
      } catch (e) { /* 忽略 */ }
    });

    for (const name of Object.keys(ON)) for (const evt of ON[name].split(' ')) bus.on(evt, () => play(name));
    bus.on('strike', (e) => play(e.hand ? 'grab' : 'throw'));
    bus.on('splash', (e) => { if (!e.hand) play(e.water ? 'splash' : 'thud', 0.8); });
    bus.on('fish:caught', (e) => { play(e.big ? 'big' : G.FISH[e.sp].tier === 3 || G.Events.only(e.sp) ? 'fanfare' : 'catch'); buzz(18); });
    bus.on('fish:escaped', (e) => play(e.big ? 'snap' : 'miss'));
    bus.on('coins', (e) => play('coin', at(e)));
    bus.on('stove:queued', () => play('sizzle', stove()));
    bus.on('dish:cooked', () => play('cooked', stove()));
    bus.on('node:hit', (e) => play(e.kind === 'tree' ? 'chop' : 'clink'));
    bus.on('site:hit', (e) => { if (G.Render.sees(e.x, e.y)) play('knock', 0.3 * at(e)); });      // 工匠敲敲打打：看得见才听得见
    G.bus.on('build:done', () => play('fanfare'));
    G.bus.on('quest:done', () => play('chime'));
    bus.on('customer:arrive', (e) => play('bell', 0.7 * at(e.customer.actor)));
    bus.on('customer:left', (e) => {
      if (e.reason === 'angry' || e.reason === 'nothing' || e.reason === 'noSeat') play('grumble', at(e.customer.actor));
    });
    bus.on('open:changed', (e) => play(e && e.open ? 'open' : 'close'));
    bus.on('day:end', (e) => { play('night'); if (e.grade) play('stamp'); });
    bus.on('wok:hit', (e) => play('hit' + e.mark));
    bus.on('wok:hiss', (e) => play('sizzle', e.hot ? 0.9 : 0.45));
    bus.on('wok:done', (e) => play(['burnt', 'good', 'perfect'][e.grade]));
    bus.on('combo', (e) => play('combo', 1, e.n));
    bus.on('resident:haul', (e) => { if (G.Render.sees(e.x, e.y)) play('haul', 0.35); });
    bus.on('inn:ask', () => { if (!G.Residents.count(G.state, 'page')) play('ding', 0.8); });
    bus.on('inn:give', (e) => { play(e.kind === 'water' ? 'pour' : 'order'); if (e.coins) play('coin'); });
    bus.on('inn:pay', () => play('coin', 0.8));
    bus.on('pot:start', () => play('bubble', 0.5 * stove()));
    bus.on('pot:done', () => play('cooked', 0.6 * stove()));
    bus.on('boat:leave', () => play('oar', 0.8));
    bus.on('craft:up', () => setTimeout(() => play('skill'), 650));      // 等出锅那一声响完
    bus.on('run:end', (e) => { if (e.caught) play('chime'); });
    bus.on('tour:come', () => play('horn', 0.7));
    bus.on('fight:phase', (e) => { if (e.phase === 'surge') { play('strain'); buzz([30, 40, 30]); } });
    bus.on('fight:reel', (e) => play('reel', 1, e.tension));
    bus.on('cat:come', () => play('meow', 0.6));
    bus.on('cat:adopt', () => { play('fanfare'); setTimeout(() => play('meow'), 700); });
    bus.on('cat:oops', () => { play('clink'); setTimeout(() => play('tear', 0.6), 90); });
    bus.on('lab:test', (e) => play(e.fresh ? 'found' : e.ok ? 'good' : 'bubble'));
    bus.on('flavor:trial', (e) => play(e.goal ? 'reward' : e.star === 3 ? 'perfect' : e.fresh ? 'found' : e.star ? 'good' : 'bubble'));
    bus.on('flavor:ate', (e) => { if (e.star === 3) play('chime', 0.7 * at(e.customer.actor)); });
    bus.on('customer:want', (e) => play('order', at(e.customer.actor)));
    bus.on('customer:swap', (e) => play('pop', 0.6 * at(e.customer.actor)));
    bus.on('customer:soup', (e) => play('bubble', 0.7 * at(e.customer.actor)));
    bus.on('book:come', () => play('rush', 0.8));
    bus.on('book:short', () => play('warn', 0.8));
    // 过节
    bus.on('fair:hit', (e) => play('hit' + e.mark));
    bus.on('fair:boom', (e) => { play('boom', 0.8, e.mark); buzz(20); });
    bus.on('fest:done', (e) => play(e.id === 'newyear' ? 'reward' : ['good', 'chime', 'perfect'][e.grade]));
    bus.on('fest:firework', (e) => { play('whistle', 0.8); setTimeout(() => play('boom', 1, e.mark), 950); });
    // 自家地里：帮手干的，看得见才听得见
    const seen = (e) => (!e.by ? 1 : G.Render.sees(e.x, e.y) ? 0.35 : 0), tend = (evt, name) => bus.on(evt, (e) => { if (seen(e)) play(name, seen(e)); });
    let row = 0, reaped = 0;                       // 一口气收了几格；上一格是什么时候收的
    tend('farm:sow', 'sow'); tend('farm:water', 'water');
    bus.on('farm:reap', (e) => { const now = performance.now(); row = now - reaped < 900 ? row + 1 : 0; reaped = now; if (seen(e)) play('reap', seen(e), row); });
    bus.on('farm:hit', (e) => { play(e.kind === 'rock' ? 'clink' : 'chop'); buzz(12); });
    bus.on('farm:pull', () => { play('strain', 0.8); buzz([20, 30, 20]); });
    bus.on('farm:big', () => { play('fanfare'); buzz(40); });
    bus.on('farm:dish', () => setTimeout(() => play('skill'), 350));
    bus.on('farm:prowl', () => play('warn', 0.8));
    bus.on('farm:strip', (e) => { if (G.Render.sees(e.x, e.y)) play('tear', 0.4); });
    // 大集和游艺（看人示范的那一把不出声）
    const own = (evt, fn) => bus.on(evt, (e) => { if (!(G.PlayUI && G.PlayUI.demo)) fn(e || {}); });
    own('play:throw', () => play('throw'));
    own('play:land', (e) => { play(e.v ? (e.v > 3 ? 'hit2' : 'hit1') : 'thud'); if (e.v) buzz(15); });
    own('play:dip', () => play('splash', 0.5));
    own('play:scoop', (e) => play(e.got.length ? 'catch' : 'splash', 0.7));
    own('play:tear', () => { play('tear'); buzz(25); });
    own('play:go', () => play('whistle', 0.7));
    own('play:swap', () => play('tap'));
    own('play:bump', () => { play('hit0'); buzz(40); });
    own('play:boost', () => play('pop'));
    bus.on('play:done', (e) => play(e.score >= 8 ? 'perfect' : e.score ? 'good' : 'chime'));
    bus.on('bazaar:raise', () => play('say', 1, 330));
    bus.on('bazaar:deal', (e) => { play('coin'); if (e.good) setTimeout(() => play('chime'), 180); });
    bus.on('bazaar:fame', () => setTimeout(() => play('fanfare'), 500));
    bus.on('bazaar:wear', () => play('sheet', 0.6));
    bus.on('wear:hat', () => play('sheet', 0.5));
    bus.on('bazaar:line', (e) => play('say', 1, e.who ? 330 : 494));
    bus.on('bazaar:show', () => play('fanfare', 0.8));
    // 邻镇
    bus.on('town:arrive', (e) => setTimeout(() => play(G.TownArt.of(e.id).song), 3000));      // 等路上那几秒放完
    bus.on('town:hello', () => play('hello', 0.7));
    bus.on('town:sound', (e) => play(e.name, at(e)));                                       // 镇上自家的玩法，规则里喊一声
    bus.on('town:heard', (e) => play(e.n === G.Town.tasters(e.id).length ? 'found' : 'wish'));
    bus.on('out:go', () => { play('dash', 0.8); if (!slip) slide(); });
    bus.on('out:gem', (e) => { play('combo', 0.8, e.n + 1); buzz(6); });
    bus.on('out:bump', () => { play('hit0'); buzz(30); });
    bus.on('out:end', (e) => play(['land', 'chime', 'good', 'perfect'][e.grade]));
    bus.on('out:dug', (e) => play(e.all ? 'found' : 'good'));
    bus.on('out:ride', () => { const { boat, cry } = G.TOWNS[G.Town.at].out.mount; play(boat ? 'splash' : cry || 'camel', 0.7); });
    bus.on('out:flag', () => play('dash', 0.5));
    bus.on('out:linger', () => play('lit'));
    bus.on('out:shout', () => play('say', 1, 620));
    // 一年的故事
    const PITCH = { [G.Story.HER]: 620, [G.Story.HIM]: 370, 老周: 240, 老人: 215, 老何: 215, 小满: 395, 麻婶: 540, 书生: 430, 阿岭: 460, 松伯: 200, 北叔: 228,
      郑伯: 225, 郑婆: 480, 阿螺: 560, 钱管事: 330, 墨先生: 290, 海上飞: 205, 冯伯: 188 };
    // 支线的画里，跟着哪句话变的，配个什么声；不写的不出声
    const CUE = {
      token: 'clink', leave: 'steps', jar: 'thud', bite: 'pluck', more: 'pluck', eat: 'pluck', zhou: 'steps', down: 'camel', sit: 'thud', rain: 'rain', clear: 'chime', nudge: 'thud',
      box: 'crate', gone: 'clink', turn: 'chop', go: 'steps', pole: 'cart', snort: 'camel', wood: 'chop', home: 'snowy', queue: 'steps', plate: 'clink', basket: 'thud', full: 'splash', back: 'steps', boy: 'steps', bright: 'glowFull', seat: 'thud',
    };
    // 出海那几幅里的（名字和别的画重了，另起一张）；「画 名字」只管那一幅
    const SEA = {
      open: 'sheet', slide: 'splash', model: 'clink', lamp: 'lit', bowls: 'clink', swap: 'clink', bowl: 'clink', far: 'wish', up: 'splash', pearls: 'found', food: 'crate', book: 'sheet', lots: 'deal', man: 'oar',
      star: 'lit', smudge: 'sheet', dish: 'clink', look: 'hello', pay: 'coin', again: 'hello', in: 'door', soup: 'clink', empty: 'clink', bell: 'toll', turn: 'sheet', 'light6 up': 'steps', six: 'lit', north: 'glowFull',
      words: 'wish', cake: 'clink', boats: 'oar', cai: 'steps', qian: 'steps', mo: 'steps', feng: 'steps', luo: 'steps', pot: 'bubble', paper: 'sheet', sleeve: 'sheet', write: 'order', seven: 'glowFull', gift: 'reward',
    };
    let scene = '';
    bus.on('scene:start', (e) => { scene = /^(sea|light)\d/.test(e.id) ? e.id : ''; });
    bus.on('scene:start', (e) => { if (e.id !== 'ride') A.tune(e.id === 'prologue' ? 'away' : 'home'); });
    bus.on('scene:end', () => setTimeout(() => { if (!G.Scenes.on() && !G.Tale.night) A.tune(G.Sea.trip ? 'sea' : ''); }, 150));      // 接着还有一幕、或者他正等着汤，曲子就不停
    /** 说话多高。上头没写的，按名字各给一个，回回一样。 */
    const pitch = (who) => PITCH[who] || 220 + Math.floor(G.hash2(who.charCodeAt(0), who.charCodeAt(who.length - 1)) * 280);
    bus.on('scene:line', (e) => { if (e.who) play('say', 1, pitch(e.who)); });
    bus.on('scene:cue', (e) => play((scene && (SEA[scene + ' ' + e.name] || SEA[e.name])) || CUE[e.name] || e.name, 0.8));
    G.bus.on('side:met', () => play('wish'));
    G.bus.on('side:step', (e) => { if (e.gift || e.site || e.done) play(e.done ? 'fanfare' : 'reward', 0.8); });
    bus.on('side:say', (e) => (e.who === 'camel' ? play('camel') : play('say', 1, 370)));
    G.bus.on('tale:hope', () => { play('glowFull'); setTimeout(() => play('reward'), 500); });
    bus.on('tale:boat', () => { play('oar'); setTimeout(() => play('rush'), 900); });
    bus.on('tale:lamp', (e) => play('lit', at(e)));
    bus.on('tale:chat', () => play('say', 1, 370));
    // 出海
    const VOICE = { zheng: 480, luo: 560, qian: 330, mo: 290, cai: 205, feng: 188 };
    bus.on('sea:go', () => { play('cast'); A.tune('sea'); if (!surf) { surf = { row: 0 }; sail(); } });
    bus.on('sea:home', (e) => play(e.coins || e.fish ? 'ashore' : 'oar'));
    bus.on('sea:dash', () => play('dash', 0.8));
    bus.on('sea:catch', (e) => { play(e.big ? 'big' : 'net', 1, e.n); buzz(14); });
    bus.on('sea:bump', () => buzz(30));
    bus.on('sea:sell', () => { play('coin'); setTimeout(() => play('good', 0.8), 160); });
    bus.on('sea:say', (e) => play('say', 1, VOICE[e.id]));
    bus.on('sea:fed', (e) => { play('coin'); if (!e.story) setTimeout(() => play(e.done ? 'reward' : 'good'), 200); });
    bus.on('toast', (e) => { if (e && e.kind === 'warn') play('warn', 0.8); });
  };
})(globalThis.G = globalThis.G || {});
