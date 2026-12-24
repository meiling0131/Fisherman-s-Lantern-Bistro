// 竹林里那只熊猫：坐着、挠肚子、打滚、仰着、慢慢走、抓着笋、往后拽、往笋上一躺、撕皮、啃、盯着你、推一根大的、趴着睡。
// 它在忙什么由 places/grovepanda.js 说了算（G.Panda.it.pose），这儿只管画。样样都朝右画，朝左的翻过来。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, A = G.TownArt, memo = Px.memo(), { out } = Px, { each } = G.GroveArt;
  const FUR = '#fbf8ee', SHADE = '#dcd6cc', DEEP = '#b9b2ae', INK = '#3d3542', SOFT = '#5a5062', PAD = '#c89a92', GREEN = '#7cc455', PALM = '#a8dc6a';

  // ---------- 头 ----------
  /**
   * 正着、半侧着的头，中间在 (x, y)。o：turn 脸往右偏几个像素，eyes 眼睛 open 睁 shut 闭 wide 瞪圆 glad 眯着笑 squint 使劲，nod 头低几个像素，chew 嘴里嚼着
   */
  function head(b, x, y, o = {}) {
    const { turn = 0, eyes = 'open', chew = 0 } = o, fx = x + turn;
    each([[-8.6, -6.6], [8.6, -6.6]], (dx, dy) => b.ell(x + dx - turn * 0.3, y + dy, 3.8, 3.8, INK).ell(x + dx - turn * 0.3, y + dy + 0.4, 1.8, 1.8, SOFT));
    b.ell(x, y, 11, 9, SHADE).ell(x - 0.8, y - 0.8, 10, 8, FUR).ell(x - 1, y + 5.4, 6.4, 2.4, FUR);
    each([[-4.8, 1], [4.8, -1]], (dx, s) => {
      const ex = fx + dx, ey = y + 0.8;
      b.ell(ex, ey, 3, 2.9, INK).ell(ex - s * 0.9, ey + 1.5, 2.4, 2, INK);
      const px = Math.round(ex - 1), py = Math.round(ey - 1);
      if (eyes === 'shut' || eyes === 'squint') b.r(px - 1, py + 1, 3, 1, '#a59aa8'); else if (eyes === 'glad') b.r(px - 1, py + 1, 1, 1, '#cfc6cc').r(px, py, 2, 1, '#cfc6cc').r(px + 2, py + 1, 1, 1, '#cfc6cc');
      else if (eyes === 'wide') b.r(px - 1, py - 1, 3, 3, '#ffffff').r(px, py, 2, 2, '#241c28').p(px, py, '#ffffff'); else b.r(px, py, 2, 2, '#241c28').p(px, py, '#ffffff');
    });
    const nx = Math.round(fx), ny = Math.round(y + 3);
    b.r(nx - 2, ny, 4, 2, INK).p(nx - 1, ny, SOFT).r(nx - 1, ny + 2, 1, 1, INK);
    if (chew) b.ell(nx - 0.4, ny + 4, 2.4 + (chew % 2), 1.4, '#7a4a4a').r(nx - 2, ny + 3, 4, 1, PAD); else if (eyes === 'glad') b.p(nx - 3, ny + 2, INK).p(nx + 1, ny + 2, INK).r(nx - 2, ny + 3, 3, 1, INK); else b.p(nx - 2, ny + 3, INK).p(nx, ny + 3, INK);
  }
  /** 侧着的头，朝右。 */
  function profile(b, x, y, eyes) {
    b.ell(x - 5, y - 6.6, 3.4, 3.6, INK).ell(x - 5, y - 6.2, 1.6, 1.6, SOFT).ell(x + 1.6, y - 7, 2.6, 2.8, INK);
    b.ell(x, y, 9, 8, SHADE).ell(x - 0.6, y - 0.8, 8.2, 7, FUR).ell(x + 6.6, y + 2.6, 4, 3.4, FUR).ell(x + 6.4, y + 4.6, 3, 1.4, SHADE);
    b.ell(x + 2.8, y - 0.2, 2.6, 2.8, INK).ell(x + 1.8, y + 1.4, 2, 1.8, INK);
    if (eyes === 'shut') b.r(x + 1, y, 3, 1, '#a59aa8'); else b.r(x + 2, y - 1, 2, 2, '#241c28').p(x + 2, y - 1, '#ffffff');
    b.r(x + 9, y + 1, 2, 2, INK).r(x + 7, y + 5, 2, 1, INK);
  }

  // ---------- 身上的零件 ----------
  /** 肚皮，圆滚滚的，右下暗。 */
  const belly = (b, x, y, rx, ry) => b.ell(x, y, rx, ry, SHADE).ell(x + rx * 0.36, y + ry * 0.4, rx * 0.6, ry * 0.52, DEEP).ell(x - 0.9, y - 0.7, rx - 1.6, ry - 1.4, FUR);
  /** 一条腿、一只胳膊：黑的，左上亮一点。 */
  const limb = (b, x, y, rx, ry) => b.ell(x, y, rx, ry, INK).ell(x - rx * 0.3, y - ry * 0.34, rx * 0.5, ry * 0.42, SOFT);
  /** 朝着人的脚掌。 */
  const sole = (b, x, y) => { b.ell(x, y, 4.4, 4, INK).ell(x, y + 0.8, 2, 1.6, PAD); each([[-2.4, -1.6], [0, -2.4], [2.4, -1.6]], (dx, dy) => b.p(Math.round(x + dx - 0.5), Math.round(y + dy), PAD)); };
  /** 一根笋，从 (x, y) 往 (dx, dy) 那个方向长 n 像素；bare 剥掉几成皮。 */
  function shoot(b, x, y, dx, dy, n, bare = 0, fat = 3) {
    for (let i = 0; i < n; i++) {
      const k = i / n, w = Math.max(1, Math.round(fat * (1 - k * k * 0.8))), px = x + dx * i, py = y + dy * i, skin = k > bare;
      for (let u = -w; u <= w; u++) { const qx = Math.round(px - dy * u * 0.6), qy = Math.round(py + dx * u * 0.6); b.p(qx, qy, !skin ? (u < 0 ? '#fffbe4' : '#ece2b4') : k > 0.86 ? (u < 1 ? PALM : GREEN) : i % 4 === 0 ? '#7a4a3a' : u < 0 ? '#d2b86c' : u > w - 2 ? '#8f7434' : '#b8a052'); }
    }
  }

  // ---------- 一个个样子 ----------
  const W = 46, H = 42, M = 23, F = H - 2;      // 画布多大，正中，脚底
  /** 坐着的身子：两只脚掌冲着人。lean 身子歪几个像素。 */
  function seat(b, lean = 0, puff = 0) {
    limb(b, M + 11 + lean * 0.5, F - 12, 4, 6);
    b.ell(M + lean * 0.7, F - 17, 11, 6, INK);
    belly(b, M + lean * 0.3, F - 9.5, 12.4 + puff * 0.4, 9.6 + puff * 0.3);
  }
  const feet = (b, wide = 0) => { sole(b, M - 10 - wide, F - 3.6); sole(b, M + 10 + wide, F - 3.6); };
  const POSE = {
    sit(b, f) { seat(b, 0, f); limb(b, M - 11, F - 12, 4, 6); feet(b); head(b, M, F - 24 - f, { eyes: 'open' }); },
    /** 歪着头看过来。 */
    look(b, f) { seat(b, 0, 0); limb(b, M - 11, F - 12, 4, 6); feet(b); head(b, M + 2, F - 24, { turn: 3 + f, eyes: 'open' }); },
    /** 瞪着你，一动不动。 */
    stare(b) { seat(b, 0, 0); limb(b, M - 9, F - 10, 3.6, 5); limb(b, M + 9, F - 10, 3.6, 5); feet(b, -1); head(b, M, F - 23, { eyes: 'wide' }); },
    /** 挠肚子：眼睛眯起来，一只掌在肚皮上来回。 */
    scratch(b, f) { seat(b, -1, 0); limb(b, M - 12, F - 14, 4, 6); feet(b); b.ell(M + 9, F - 14 + f, 4, 3.4, INK).ell(M + 6 - f, F - 12 + f * 2, 3.6, 3, INK); limb(b, M + 3 - f * 3, F - 10 + f * 2, 4, 3.2); each([[0, 3], [2, 4]], (dx, dy) => b.p(M + 1 + dx - f * 3, F - 9 + dy + f * 2, DEEP)); head(b, M - 2, F - 24 + f, { eyes: 'glad', turn: 1 }); },
    /** 仰着：后背靠地，脚翘着，肚皮朝天，嘴里叼一根。 */
    lounge(b, f) {
      limb(b, 12, F - 5, 6, 4); belly(b, M + 1, F - 8, 14, 8 + f * 0.3); b.ell(14, F - 11, 5, 6, INK);
      limb(b, M + 13, F - 11, 4, 5); sole(b, M + 17, F - 13 - f); sole(b, M + 10, F - 5); limb(b, M + 1, F - 13, 5.4, 2.8); limb(b, M + 5, F - 11.6, 3, 2.4);
      head(b, 11, F - 14, { eyes: 'glad', turn: 1 }); b.line(14, F - 9, 22, F - 15, GREEN).line(20, F - 14, 24, F - 14, PALM).line(21, F - 15, 23, F - 18, PALM);
    },
    /** 抓住笋的一头，坐稳了。笋在右手边。 */
    hold(b, f) { limb(b, M - 10, F - 5, 5, 4); seat(b, 0, 0); feet(b); head(b, M + 1, F - 24, { turn: 3, eyes: f ? 'open' : 'wide' }); limb(b, M + 9, F - 11, 5, 3.4); limb(b, M + 14, F - 8, 4.4, 3.4); },
    /** 往后仰着拽，脚蹬着地。 */
    tug(b, f) {
      const x = M - 4 - f * 2; limb(b, x - 8, F - 6, 5, 5); b.ell(x - 1, F - 17, 10, 6, INK); belly(b, x, F - 9.5, 12, 9.4); limb(b, x + 9, F - 4, 7, 3.4); sole(b, M + 15 - f, F - 5);
      head(b, x - 3, F - 23 + f, { turn: 2, eyes: 'squint' }); b.r(x - 1, F - 18 + f, 4, 1, '#fffaf0'); limb(b, x + 9, F - 13, 6, 3); limb(b, M + 13 - f, F - 11, 4, 3);
      each([[-14, -29], [-16, -25]], (dx, dy) => b.line(M + dx, F + dy, M + dx - 2, F + dy - 1 - f, '#ffffff'));
    },
    /** 往笋上头一躺，抱住了，得意得很。 */
    flop(b, f) {
      shoot(b, 6, F - 3, 1, -0.02, 38, 0, 3); limb(b, 7, F - 6, 6, 4); belly(b, M - 3, F - 10, 13.4, 8.4 - f * 0.4); b.ell(M + 6, F - 11, 5, 7, INK); limb(b, M + 4, F - 4, 6.4, 3); limb(b, 10, F - 3, 5, 2.6);
      head(b, M + 11, F - 12 + f, { eyes: 'glad', turn: 1 }); limb(b, M + 11, F - 2.6, 5, 2.4);
    },
    /** 坐着一层一层撕皮。 */
    peel(b, f) { seat(b, 0, 0); feet(b); head(b, M, F - 24, { eyes: 'open', turn: 0 }); shoot(b, M + 1, F - 4, 0.12, -1, 19, 0.5, 3); limb(b, M - 6, F - 9, 5.4, 3.6); limb(b, M + 8 + f * 3, F - 12 - f * 2, 5, 3.4); b.line(M + 4, F - 13, M + 9 + f * 5, F - 16 - f * 3, '#b8a052').line(M + 4, F - 12, M + 9 + f * 5, F - 15 - f * 3, '#7a4a3a'); each([[-17, 0], [16, 1], [-14, 1]], (dx, d) => b.r(M + dx, F - d, 4, 1, '#b8a052').r(M + dx + 1, F - 1 - d, 2, 1, '#d2b86c')); },
    /** 啃：两只前掌捧着，腮帮子一鼓一鼓。 */
    eat(b, f) { seat(b, 0, 0); feet(b); head(b, M, F - 23 - f, { eyes: 'glad', chew: 1 + f }); shoot(b, M + 1, F - 7, 0.02, -1, 10 - f, 1, 4); limb(b, M - 6, F - 10 - f, 5.4, 3.8); limb(b, M + 7, F - 10 - f, 5.4, 3.8); each([[-16, 0], [15, 1], [-13, 1]], (dx, d) => b.r(M + dx, F - d, 4, 1, '#b8a052')); },
    /** 趴着睡，像一块石头。 */
    sleep(b, f) { belly(b, M + 4, F - 7.4 - f * 0.4, 16, 8.4 + f * 0.6); limb(b, M + 17, F - 4, 5, 4); b.ell(M - 4, F - 7, 6, 7, INK); limb(b, M + 2, F - 2.8, 6, 2.8); head(b, M - 10, F - 8.4 + f * 0.3, { eyes: 'shut', turn: -1 }); limb(b, M - 13, F - 1.8, 5, 2); },
    /** 四只脚慢慢走，头一点一点。 */
    walk(b, f) {
      const k = [0, 1, 0, -1][f], up = f % 2; each([[-9, -k], [9, k]], (dx, q) => limb(b, M + dx - 2 + q * 2.4, F - 4 - (q > 0 ? 1 : 0), 3.6, 5));
      belly(b, M - 3, F - 13 + up, 14, 8.8); b.ell(M + 7, F - 13 + up, 5.4, 8, INK).ell(M - 17, F - 14 + up, 2.4, 2.4, FUR);
      each([[-11, k], [8, -k]], (dx, q) => limb(b, M + dx + q * 2.4, F - 4 - (q > 0 ? 1 : 0), 4.2, 5)); profile(b, M + 13, F - 17 + up * 2);
    },
    /** 低着头往前拱。 */
    push(b, f) { POSE.walk(b, f); },
    /** 滚成一团：转四格是一圈。 */
    roll(b, f) {
      const c = memo('ball', () => { const q = Px.brush(30, 30); q.ell(15, 15, 13, 13, SHADE).ell(14.2, 14.2, 11.6, 11.6, FUR).ell(15, 26, 9, 4, INK).ell(5, 18, 4, 5, INK).ell(25, 18, 4, 5, INK); head(q, 15, 11, { eyes: 'glad' }); sole(q, 9, 24); sole(q, 21, 24); return q.c; });
      b.g.save(); b.g.translate(k(M), k(F - 14)); b.g.rotate(f * Math.PI / 2); b.g.drawImage(c, -13, -13, 26, 26); b.g.restore();
    },
  };
  const FRAMES = { walk: 4, push: 4, roll: 4, stare: 1 }, PACE = { walk: 5, push: 5, roll: 9, sleep: 0.8, sit: 0.9, look: 0.7, lounge: 0.8, scratch: 4, tug: 6, peel: 2.6, eat: 4, hold: 1.4, flop: 1 };
  /** 熊猫一帧：pose 什么样子，f 第几帧，side 1 朝右、-1 朝左。 */
  const panda = (pose, f, side) => memo(`${pose}:${f}:${side}`, () => { const b = pen(); POSE[pose](b, f); const c = out(b); return side < 0 ? Px.flipX(c) : c; });
  /** 照大的画，落笔的时候缩一圈：站在她边上，不能比房子还抢眼。眼睛鼻子那几个点不缩。 */
  const SIZE = 0.86, k = (v) => Math.round(v * SIZE);
  function pen() {
    const b = Px.brush(k(W), k(H)), { p, r, ell, line } = b;
    return Object.assign(b, { p: (x, y, c) => p(k(x), k(y), c), r: (x, y, w, h, c) => r(k(x), k(y), w, h, c), ell: (x, y, rx, ry, c) => ell(x * SIZE, y * SIZE, rx * SIZE, ry * SIZE, c), line: (x, y, u, v, c) => line(k(x), k(y), k(u), k(v), c) });
  }
  /** 地上那根笋；大的那根。 */
  const lying = (side, slip = 0) => memo(`lying:${side}:${slip}`, () => { const b = Px.brush(26, 10); shoot(b, 3, 5, 1, 0, 21, 0, 4); const c = side < 0 ? Px.flipX(out(b)) : out(b), o = Px.brush(c.width + Math.abs(slip) * 2, c.height); return o.put(c, slip > 0 ? slip * 2 : 0, 0).c; });
  /** 同一根笋，她的两条胳膊从身上伸下来，攥着这一头。 */
  const gripped = (side, slip, cloth) => memo(`gripped:${side}:${slip}:${cloth}`, () => {
    const c = lying(side, slip), wide = c.width + 16, m = wide / 2, arm = Px.brush(wide, c.height + 9), b = Px.brush(wide, c.height + 9);
    for (const [k, y] of [[0, 0], [-4, 1]]) for (const w of [0, 1]) { const x = m + side * (9 + k) + slip; arm.line(m + side * 14, y + 4 + w, x, y + 9 + w, cloth); arm.r(x - 1, y + 9, 3, 3, w ? '#ffd9b4' : '#f0b890'); }
    return b.put(c, 8, 9).put(out(arm), -1, -1).c;
  });
  const big = () => memo('big', () => {
    const b = Px.brush(26, 36);
    for (let i = 0; i < 34; i++) {
      const k = i / 33, w = 1.4 + 10.4 * Math.pow(k, 0.72);
      for (let x = Math.round(13 - w); x < 13 + w; x++) { const u = (x - 13) / w, ring = (i + Math.abs(x - 13) * 0.7 + (u > 0 ? 3 : 0)) % 7; b.p(x, i + 1, i < 5 ? (u < 0 ? PALM : GREEN) : i > 30 ? (u < 0.3 ? '#fffbe4' : '#e4d8a8') : ring < 1 ? '#7a4a3a' : u < -0.4 ? '#dcc47a' : u > 0.45 ? '#93783a' : ring < 2.2 ? '#cdb266' : '#b8a052'); }
    }
    return out(b);
  });

  A.add('grove', {
    foot: { panda: 13, bigshoot: 9 },
    sprites: {
      panda(o, t) { const { pose } = G.Panda.it || { pose: 'sit' }, n = FRAMES[pose] || 2, f = Math.floor(t * (PACE[pose] || 1)) % n; return panda(pose, f, o.side < 0 ? -1 : 1); },
      /** 拔河：谁占上风，笋就往谁那边挪；她站在另一头，就看得见她两只手。 */
      shoot(o, t) {
        const d = G.Panda.it, on = d && d.mode === 'hold', side = -o.side, slip = on && d.pull ? side * Math.round(d.pull * 6 + Math.sin(t * 26)) : 0, dx = (G.player.x - (o.x + 0.5) * G.TILE) * side;
        return on && dx > 8 && dx < 26 && Math.abs(G.player.y - (o.y + 0.5) * G.TILE) < 10 ? gripped(side, slip, G.Sprites.her(G.state).shirtColor || '#f6b25a') : lying(side, slip);
      },
      bigshoot: big,
    },
    gallery: () => [...Object.keys(POSE).flatMap((p) => Array.from({ length: FRAMES[p] || 2 }, (_, f) => ['熊猫 ' + p, panda(p, f, 1)])), ['笋', lying(1)], ['大笋', big()]],
  });
  G.GroveArt.panda = panda;
})(globalThis.G = globalThis.G || {});
