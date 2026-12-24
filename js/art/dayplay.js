// 新鲜事里那几个小游戏的画：背景、道具、各人煮的汤，还有横幅上用的图标。怎么玩在 story/dayplay.js，小窗在 ui/dayplay.js。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, TAU = Math.PI * 2, h2 = G.hash2;
  const { W, H } = G.DayPlay, memo = Px.memo(), { out } = Px;

  // ---------- 背景 ----------

  const sky = (b, a, z, h) => { for (let y = 0; y < h; y++) b.r(0, y, W, 1, C.mix(a, z, y / h)); return b; };
  const planks = (b, y0, h, a, z, step) => { b.r(0, y0, W, h, a); for (let x = 0; x < W; x += step) b.r(x, y0, 1, h, z); return b; };
  const BACK = {
    /** 除夕的小馆门口：檐上压着雪，门两边贴着红纸。 */
    couplet: () => {
      const b = Px.brush(W, H);
      b.r(0, 0, W, H, '#ecd9b2');
      for (let i = 0; i < 90; i++) b.r(h2(i, 3) * W, 10 + h2(i, 4) * 88, 2, 1, i % 2 ? '#dfc79a' : '#f5e6c6');
      b.r(41, 8, 68, 92, '#5f3226').r(43, 10, 64, 90, '#7d4532').r(46, 26, 58, 74, '#4a2620');
      for (const x of [47, 76]) { b.r(x, 27, 27, 73, '#b23c30').r(x, 27, 27, 1, '#d8604c').r(x, 27, 1, 73, '#cc5442').r(x + 26, 27, 1, 73, '#8a2c26'); for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) b.r(x + 5 + i * 8, 32 + k * 13, 2, 2, '#f0c050'); }
      b.r(0, 0, W, 9, '#5a4038');
      for (let x = 0; x < W; x += 6) b.r(x, 3, 5, 6, '#7d5a4c').r(x, 8, 5, 1, '#4a322c');
      for (let x = 0; x < W + 8; x += 9) b.ell(x, 2.5, 7, 3.2, '#ffffff').ell(x + 3, 4.5, 3, 1.6, '#dfe9f6');
      b.r(0, 97, W, 7, '#e6eef8').r(0, 97, W, 1, '#ffffff');
      for (let i = 0; i < 24; i++) b.p(h2(i, 8) * W, 99 + h2(i, 9) * 5, '#c6d4e6');
      for (const x of [14, 114]) { b.r(x - 1, 12, 24, 84, '#8a2a22').r(x, 13, 22, 82, '#d9422f').r(x + 1, 14, 20, 80, '#e04a34'); for (let i = 0; i < 26; i++) b.p(x + 1 + h2(i, x) * 20, 14 + h2(i, x + 1) * 80, i % 2 ? '#f6b83c' : '#ff8a5a'); }
      b.r(49, 11, 52, 14, '#8a2a22').r(50, 12, 50, 12, '#e04a34');
      for (let i = 0; i < 14; i++) b.p(51 + h2(i, 61) * 48, 13 + h2(i, 62) * 10, i % 2 ? '#f6b83c' : '#ff8a5a');
      return b.c;
    },
    /** 春分的街边：柳条垂下来，桌面擦得干干净净。 */
    egg: () => {
      const b = sky(Px.brush(W, H), '#9fdcf0', '#f2f7dc', 72);
      b.ell(26, 70, 52, 18, '#a8d67c').ell(120, 72, 60, 20, '#94cb6a').r(0, 66, W, 14, '#8bc463');
      for (let i = 0; i < 26; i++) b.p(h2(i, 5) * W, 64 + h2(i, 6) * 12, i % 3 ? '#b8e08a' : '#ffd6e8');
      for (let i = 0; i < 13; i++) { const x = i * 12 + h2(i, 11) * 7, n = 12 + h2(i, 12) * 24; if (x > 52 && x < 96) continue; for (let y = 0; y < n; y++) { b.p(x + Math.sin(y * 0.3 + i) * 1.4, y, '#7fb04a'); if (y % 3 === 0) b.r(x + (y % 2 ? 1 : -2), y, 2, 1, '#a8d65e'); } }
      return b.c;
    },
    eggtable: () => {
      const b = Px.brush(W, 28);
      b.r(0, 0, W, 28, '#c08a52').r(0, 0, W, 2, '#e8bc84').r(0, 14, W, 1, '#7a4c2c').r(0, 15, W, 13, '#a06c3e');
      for (let i = 0; i < 14; i++) b.r(h2(i, 21) * W, 3 + h2(i, 22) * 10, 9 + h2(i, 23) * 14, 1, '#b07c46');
      for (let x = 10; x < W; x += 34) b.r(x, 15, 1, 13, '#8a5a34');
      return b.c;
    },
    /** 收了午市的大堂，外头下着谷雨。 */
    critic: () => {
      const b = planks(Px.brush(W, H), 0, 72, '#94614a', '#7d4f3c', 13);
      for (let x = 1; x < W; x += 13) b.r(x, 0, 1, 72, '#a67358');
      b.r(0, 0, W, 3, '#6a4030');
      b.r(56, 6, 38, 27, '#5a3426').r(58, 8, 34, 23, '#a9c4cc');
      for (let i = 0; i < 30; i++) { const x = 58 + h2(i, 31) * 33, y = 8 + h2(i, 32) * 18; b.r(x, y, 1, 4, '#d8e8ec'); }
      b.r(74, 8, 2, 23, '#5a3426').r(58, 19, 34, 1, '#5a3426');
      ['#f0dca8', '#f6e8c4', '#eed49a', '#f6e8c4', '#f0dca8', '#f4e0b0'].forEach((col, i) => { const x = [8, 21, 34, 101, 114, 127][i]; b.r(x + 4, 3, 1, 5, '#4a3026').r(x, 8, 10, 20, '#5a3426').r(x + 1, 9, 8, 18, col); for (let k = 0; k < 4; k++) b.r(x + 3, 11 + k * 4, 4, 2, '#8a5a44'); });
      return b.c;
    },
    long: () => {
      const b = Px.brush(W, 34);
      b.r(0, 0, W, 34, '#b67c48').r(0, 0, W, 2, '#e2b27a').r(0, 17, W, 2, '#7a4c2c').r(0, 19, W, 15, '#8f5c38');
      for (let i = 0; i < 16; i++) b.r(h2(i, 41) * W, 3 + h2(i, 42) * 13, 8 + h2(i, 43) * 14, 1, '#a66f3e');
      for (let x = 18; x < W; x += 37) b.r(x, 19, 1, 15, '#75482c');
      return b.c;
    },
    /** 立夏的大树底下。 */
    scale: () => {
      const b = sky(Px.brush(W, H), '#8fd4f0', '#e6f6e2', 80);
      b.ell(110, 84, 60, 16, '#a6d67e').ell(20, 86, 48, 16, '#9ad070').r(0, 82, W, 22, '#86c25e').r(0, 95, W, 9, '#d8b888').r(0, 95, W, 1, '#b89466');
      for (let i = 0; i < 60; i++) b.p(h2(i, 51) * W, 84 + h2(i, 52) * 10, i % 3 ? '#9ed572' : '#6fae4c');
      for (let i = 0; i < 26; i++) b.r(h2(i, 53) * W, 97 + h2(i, 54) * 6, 2, 1, '#c4a272');
      b.r(0, 2, W, 7, '#7a5236').r(0, 2, W, 2, '#9a6c48').r(0, 8, W, 1, '#54361f');
      for (let i = 0; i < 34; i++) { const x = h2(i, 55) * W, y = h2(i, 56) * 9 - 2; b.ell(x, y, 7, 4, ['#5f9f45', '#74b452', '#8cc862'][i % 3]); }
      for (let i = 0; i < 40; i++) b.r(h2(i, 57) * W, h2(i, 58) * 9, 2, 1, '#a6da78');
      return b.c;
    },
    /** 大雪后的空地：三条道，远处是矮墙和松树。 */
    snow: () => {
      const b = sky(Px.brush(W, H), '#a9c6e8', '#eef5fc', 30);
      for (let i = 0; i < 9; i++) { const x = 6 + i * 18 + h2(i, 61) * 8, n = 13 + h2(i, 62) * 9; for (let k = 0; k < 3; k++) { const w = 6 - k * 1.4, y = 29 - n * 0.3 * (k + 1); for (let y2 = 0; y2 < n * 0.42; y2++) b.r(x - (w * y2) / (n * 0.42), y + y2 - 3, (2 * w * y2) / (n * 0.42) + 1, 1, y2 < 2 ? '#ffffff' : '#4f7f6a'); } }
      b.r(0, 27, W, 4, '#c9b9a8').r(0, 26, W, 2, '#ffffff').r(0, 31, W, H - 31, '#eaf1fa');
      for (const y of [46, 62, 78]) { b.r(0, y, W, 2, '#dbe6f4'); for (let i = 0; i < 12; i++) b.ell(h2(i, y) * W, y + 1, 9, 1.6, '#f6faff'); }
      for (let i = 0; i < 70; i++) b.p(h2(i, 63) * W, 33 + h2(i, 64) * 70, i % 2 ? '#d3e0f0' : '#ffffff');
      return b.c;
    },
    /** 立冬的后厨：天黑得早，灶边暖。 */
    brew: () => {
      const b = planks(Px.brush(W, H), 0, 80, '#5f4038', '#4e332d', 14);
      for (let x = 1; x < W; x += 14) b.r(x, 0, 1, 80, '#6e4c42');
      b.r(104, 8, 34, 24, '#3a2620').r(106, 10, 30, 20, '#2b3460');
      for (let i = 0; i < 9; i++) b.p(107 + h2(i, 71) * 28, 11 + h2(i, 72) * 12, '#c8d0f0');
      b.r(120, 10, 2, 20, '#3a2620');
      b.r(4, 22, 34, 3, '#a8703f').r(4, 25, 34, 1, '#5a3426');
      [['#8a5a3c', 8], ['#6f8f8a', 18], ['#a8703f', 28]].forEach(([col, x]) => b.ell(x + 3, 17, 4.4, 5, col).r(x, 11, 7, 2, C.dim(col, 0.25)).r(x + 1, 15, 1, 4, C.lit(col, 0.35)));
      b.r(0, 80, W, 24, '#8a6250').r(0, 80, W, 1, '#a87c64');
      for (let y = 84; y < H; y += 7) for (let x = (y % 2) * 9; x < W; x += 18) b.r(x, y, 17, 6, '#7d5646').r(x, y, 17, 1, '#966e5a');
      return b.c;
    },
    /** 小雪天的小馆：长桌一头是考官，一头是徒弟。 */
    taste: () => {
      const b = planks(Px.brush(W, H), 0, 70, '#8f6048', '#7a4e3a', 15);
      for (let x = 1; x < W; x += 15) b.r(x, 0, 1, 70, '#a2715a');
      b.r(0, 0, W, 3, '#6a4030');
      b.r(48, 5, 54, 30, '#5a3426').r(50, 7, 50, 26, '#c3d6ea');
      for (let i = 0; i < 46; i++) b.p(50 + h2(i, 81) * 50, 7 + h2(i, 82) * 26, '#ffffff');
      b.r(74, 7, 2, 26, '#5a3426').r(48, 33, 54, 3, '#f6faff');
      return b.c;
    },
  };

  // ---------- 写春联 ----------

  const brushArt = () => memo('brush', () => { const b = Px.brush(9, 22); b.r(3, 0, 3, 13, '#c89a5a').r(3, 0, 1, 13, '#e6c084').r(3, 12, 3, 2, '#8a5a3c').r(2, 14, 5, 3, '#4a3a3e').r(3, 17, 3, 3, '#2b2026').r(4, 20, 1, 2, '#2b2026'); return out(b); });

  // ---------- 立蛋 ----------

  const eggArt = (yolk) => memo('egg:' + Math.round(yolk * 14), () => {
    const b = Px.brush(36, 47), cy = 17 + (Math.round(yolk * 14) / 14) * 17;
    b.each((x, y) => {
      const t = (y - 27) / (y < 27 ? 26.5 : 19.5), half = 17.6 * Math.sqrt(Math.max(0, 1 - t * t)) * (y < 27 ? 0.94 + 0.06 * (y / 27) : 1), dx = x - 17.5;
      if (Math.abs(dx) > half) return null;
      const u = dx / half + t * 0.18;
      const e = Math.hypot(dx / 10, (y - cy) / 8.6);
      const shell = u > 0.72 ? '#dcb488' : u > 0.42 ? '#eed0a6' : u < -0.62 ? '#fff4e0' : '#f9e4c4';
      return e < 0.62 ? (dx < -2 && y < cy - 1 ? '#ffd766' : '#ffb93a') : e < 0.86 ? '#f8c25a' : e < 1 ? '#f4cf86' : shell;
    });
    b.ell(10.5, 13, 2, 4.4, '#fffdf6').p(9, 20, '#fffdf6');
    return out(b);
  });
  const smallEgg = () => memo('egg:s', () => { const b = Px.brush(12, 15); b.ell(6, 8.4, 5.4, 6.2, '#f9e4c4').ell(6, 5.4, 4.2, 4.8, '#f9e4c4').ell(8.6, 9, 2.4, 4.6, '#eccb9e').ell(3.8, 5, 1, 2, '#fffdf6'); return out(b); });

  // ---------- 认食评家 ----------

  const SHIRT = { blue: ['#4f83c4', '#3f6aa4'], brown: ['#8f6844', '#745236'], red: ['#c9463a', '#a5372e'], green: ['#62a052', '#4d8241'] };
  const guestLook = (v) => ({ skin: 0, hair: v.hair, style: v.hat === 'none' && !v.beard ? 'bun' : 'short', shirtColor: SHIRT[v.shirt][0], pantsColor: SHIRT[v.shirt][1], cut: 'robe', hat: v.hat === 'none' ? undefined : v.hat, hatColor: v.hat === 'straw' ? '#e6c470' : '#4c5672', beard: v.beard });
  const bowlArt = (col) => memo('bowl:' + col, () => { const b = Px.brush(15, 9); b.ell(7.5, 2.5, 7, 2.4, '#fffaf0').ell(7.5, 2.6, 5.6, 1.5, col || '#e8b45a').r(1, 3, 13, 2, '#f4ead8').r(2, 5, 11, 1, '#5a86c8').r(3, 6, 9, 1, '#e6dac4').r(5, 7, 5, 1, '#c9b99e'); return out(b); });
  const ITEM = {
    book: (b) => b.r(1, 5, 13, 9, '#3f6a8a').r(2, 4, 11, 9, '#fffaf0').r(2, 4, 11, 1, '#e8dcc4').r(7, 4, 1, 9, '#c9b99e').r(4, 6, 2, 1, '#8a7a6a').r(4, 8, 2, 1, '#8a7a6a').r(10, 6, 2, 1, '#8a7a6a').r(10, 8, 2, 1, '#8a7a6a').r(4, 10, 2, 1, '#8a7a6a'),
    umbrella: (b) => b.line(3, 14, 12, 2, '#6a4a34').line(4, 14, 13, 2, '#6a4a34').line(5, 12, 11, 3, '#d86a3a').line(6, 12, 12, 4, '#d86a3a').line(5, 11, 10, 3, '#f0935a').line(6, 13, 12, 5, '#b04f2a').r(12, 0, 2, 3, '#4a3426'),
    fan: (b) => { for (let i = 0; i <= 12; i++) { const a = Math.PI * (1.08 + (i / 12) * 0.84); b.line(7, 13, 7 + Math.cos(a) * 8, 13 + Math.sin(a) * 10, i % 2 ? '#fff6e0' : '#ecd6a8'); } b.r(6, 12, 3, 3, '#a8703f').ell(7, 7, 2.4, 1.6, '#e2705a'); return b; },
    gourd: (b) => b.ell(7.5, 10, 5, 4.4, '#d8963a').ell(7.5, 4.6, 3, 2.8, '#d8963a').ell(6, 9, 1.6, 2, '#f4c470').ell(6.6, 4, 0.9, 1.1, '#f4c470').r(7, 0, 2, 2, '#6a8a3a').r(4, 7, 7, 1, '#c8402e').p(11, 8, '#c8402e').p(12, 9, '#c8402e'),
  };
  const itemArt = (id) => memo('item:' + id, () => { const b = Px.brush(16, 16); ITEM[id](b); return out(b); });

  // ---------- 立夏称人 ----------

  const basketArt = () => memo('basket2', () => { const b = Px.brush(38, 16); for (let y = 0; y < 16; y++) b.r(1 + y * 0.35, y, 36 - y * 0.7, 1, y < 3 ? '#e0b26a' : '#c08f4c'); for (let y = 4; y < 15; y += 3) for (let x = (y % 2) * 3 + 3; x < 28; x += 6) b.r(x + 2, y, 3, 1, '#9a6c34').r(x + 4, y + 1, 3, 1, '#d8a860'); b.r(0, 0, 38, 1, '#f0cc8a'); return out(b); });
  const ironArt = () => memo('iron', () => { const b = Px.brush(11, 13); b.r(4, 0, 3, 2, '#8f8a9c').ell(5.5, 7.5, 5, 5.2, '#5d5a6c').ell(4, 6, 1.6, 2.2, '#8f8a9c').r(3, 11, 5, 2, '#4a4656'); return out(b); });
  const sheepArt = () => memo('sheep', () => { const b = Px.brush(18, 13); b.ell(9, 5.5, 7, 4.8, '#fffaf0').ell(5, 4, 3, 2.6, '#ffffff').ell(11, 3.6, 3.4, 2.6, '#ffffff').ell(15.4, 5, 2.4, 2.8, '#5a4a4a').p(16, 4, '#ffffff').r(5, 10, 2, 3, '#5a4a4a').r(11, 10, 2, 3, '#5a4a4a'); return out(b); });
  const rockArt = () => memo('rock', () => { const b = Px.brush(8, 6); b.ell(4, 3.4, 3.8, 2.6, '#a9a4a4').ell(3, 2.4, 1.8, 1.2, '#d2cccc').r(5, 4, 2, 1, '#85808a'); return out(b); });

  // ---------- 打雪仗 ----------

  const mound = () => memo('mound', () => { const b = Px.brush(24, 11); b.ell(12, 8, 11, 6, '#ffffff').ell(8, 7, 5, 4, '#ffffff').ell(15, 8.5, 7, 3, '#dfe9f6'); b.clear(0, 11, 24, 2); return out(b); });

  // ---------- 酿酒 ----------

  const urnArt = () => memo('urn', () => {
    const b = Px.brush(52, 52);
    for (let y = 8; y < 52; y++) { const t = (y - 28) / 24, half = y < 14 ? 13 + (y - 8) * 1.4 : 25 * Math.sqrt(Math.max(0, 1 - t * t * 0.72)); b.r(26 - half, y, half * 2, 1, '#8a5438').r(26 - half, y, half * 0.34, 1, '#a86c48').r(26 + half * 0.62, y, half * 0.38, 1, '#6d3f2c'); }
    b.r(12, 2, 28, 7, '#6d3f2c').r(12, 2, 28, 2, '#a86c48').ell(26, 3, 12, 2.4, '#2f1f20');
    b.r(15, 24, 22, 17, '#d9b98a').r(15, 24, 22, 1, '#f0d8ac').r(31, 24, 6, 17, '#c4a272');
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) b.r(18 + i * 5, 27 + k * 3, 3, 2, '#7a5236');      // 坛身上的字，右边磨没了
    b.line(30, 25, 33, 30, '#b08a5c').line(33, 30, 31, 35, '#b08a5c').line(31, 35, 35, 40, '#b08a5c');
    return out(b);
  });

  // ---------- 尝三碗 ----------

  const POT = {
    sanniang: { col: '#c8853a', on: (b) => { for (let i = 0; i < 46; i++) b.p(7 + h2(i, 1) * 42, 6 + h2(i, 2) * 9, i % 3 ? '#3a2a26' : '#7a5236'); } },
    lu: { col: '#e8cf9a', slope: true, on: (b) => { for (const [x, y] of [[14, 8], [26, 6], [37, 10], [22, 12]]) { b.r(x, y, 7, 4, '#fffaf0').r(x + 5, y + 1, 4, 2, '#f0e4cc').r(x, y, 7, 1, '#ffffff'); b.clear(-1, -1, 1, 1); } } },
    ajin: { col: '#e6f0ea', on: (b) => { b.ell(28, 9, 4, 3, '#f6e0c8').r(24, 6, 9, 2, '#4a3a4e').p(26, 9, '#4a3a4e').p(30, 9, '#4a3a4e').r(12, 8, 5, 1, '#ffffff').r(38, 11, 6, 1, '#ffffff'); } },
    doubao: { col: '#d8a45a', half: true, on: (b) => { for (const x of [10, 14, 18, 38, 42, 46]) b.r(x, 3, 3, 2, '#c89a7a'); } },
    erniu: { col: '#e0bc7a', on: (b) => { for (let i = 0; i < 10; i++) { const x = 13 + (i % 5) * 7.4, y = 7 + Math.floor(i / 5) * 5; b.ell(x, y, 2.8, 2.2, '#a86a44').p(x - 1, y - 1, '#d89a6a'); } } },
    qin: { col: '#f2dcb0', on: (b) => { let x = 16, y = 8; for (let i = 0; i < 40; i++) { const u = x + i * 0.62, v = y + 1 + Math.sin(i * 0.5) * 2.6; b.r(u, v + 1, 2, 1, '#cdb48c').r(u, v, 2, 1, '#ffffff'); } } },
    laozhou: { col: '#a8c4c0', on: (b) => { for (let i = 0; i < 22; i++) b.p(15 + h2(i, 5) * 26, 9 + h2(i, 6) * 5, i % 2 ? '#e8cf8a' : '#b8925a'); b.r(30, 6, 6, 1, '#e8f4f2'); } },
    laohe: { col: '#d8dca0', mat: true, on: (b) => { b.r(18, 8, 9, 2, '#7fae4a').r(30, 10, 8, 2, '#94c25c').r(19, 8, 7, 1, '#b4d880'); } },
    yunjie: { col: '#e8c078', on: (b) => { b.ell(20, 9, 3, 1.6, '#f6dca0').ell(33, 11, 4, 1.8, '#f6dca0').ell(29, 7, 2, 1, '#f6dca0'); } },
    xiaoman: { col: '#c87a3a', on: (b) => { b.ell(24, 9, 9, 4.4, '#e6b86a').ell(23, 8, 7, 3, '#f4d08c').p(20, 7, '#8a5a34').p(25, 8, '#8a5a34').p(22, 10, '#8a5a34'); for (let i = 0; i < 12; i++) b.p(34 + h2(i, 7) * 12, 6 + h2(i, 8) * 8, '#7a4a24'); } },
    azhou: { col: '#5f4634', on: (b) => { for (let i = 0; i < 24; i++) b.r(10 + h2(i, 9) * 36, 6 + h2(i, 10) * 8, 2, 1, i % 3 ? '#8fcf5a' : '#e8f4d0'); } },
  };
  /** 一碗汤，各人煮的各是各的样子。 */
  const soupArt = (id) => memo('soup:' + id, () => {
    const d = POT[id], b = Px.brush(56, 40);
    if (d.mat) { b.r(6, 34, 44, 4, '#a8c46a'); for (let x = 6; x < 50; x += 4) b.r(x, 34, 2, 2, '#c8dc92').r(x + 2, 36, 2, 2, '#8aa84e'); }
    for (let y = 8; y < 35; y++) { const half = 27 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 8) / 29, 2.4))); b.r(28 - half, y, half * 2, 1, '#f6eede').r(28 - half, y, half * 0.3, 1, '#ffffff').r(28 + half * 0.66, y, half * 0.34, 1, '#dccdb4'); }
    for (let x = 6; x < 50; x += 6) b.r(x, 17, 4, 2, '#5a86c8').p(x + 1, 20, '#5a86c8');
    b.r(18, 33, 20, 4, '#dccdb4').r(18, 36, 20, 1, '#b8a68a');
    b.ell(28, 9, 27, 8.6, '#fffaf0').ell(28, 9.6, 25, 7.4, C.dim(d.col, 0.28));
    if (d.half) b.ell(28, 11.6, 19, 4.6, d.col); else if (d.slope) { b.g.save(); b.g.translate(28, 9.6); b.g.rotate(0.07); b.ell(0, 0.6, 24, 6, d.col); b.g.restore(); } else b.ell(28, 9.8, 24, 6.6, d.col);
    d.on(b);
    return out(b);
  });

  // ---------- 每帧 ----------

  const DRAWN = {
    brew_sticky: (b) => b.ell(7, 7, 5, 3.4, '#ffffff').r(1, 7, 12, 6, '#b8804a').r(1, 7, 12, 1, '#e0b078').r(3, 9, 8, 1, '#98683a').p(5, 5, '#ddd2bc').p(8, 4, '#ddd2bc').p(9, 6, '#ddd2bc').p(4, 6, '#ddd2bc'),
    brew_millet: (b) => b.ell(7, 7, 5, 3.4, '#f7cf4a').r(1, 7, 12, 6, '#b8804a').r(1, 7, 12, 1, '#e0b078').r(3, 9, 8, 1, '#98683a').p(5, 5, '#fff0a0').p(8, 4, '#fff0a0').p(9, 6, '#d8a02a').p(4, 6, '#d8a02a'),
    brew_sorghum: (b) => { b.line(7, 13, 7, 6, '#6fae4c').line(8, 13, 11, 9, '#8fce62').line(6, 13, 3, 10, '#8fce62'); for (let i = 0; i < 15; i++) b.ell(4.5 + (i % 3) * 2.4, 2 + Math.floor(i / 3) * 1.8, 1.3, 1.1, i % 2 ? '#b03c2c' : '#d8604a'); },
    brew_persimmon: (b) => b.ell(7, 8, 6, 5, '#f08a2e').ell(5, 7, 2.4, 2, '#ffb868').ell(7, 12, 4, 1.2, '#d06a1e').r(3, 3, 8, 2, '#6f9a44').r(6, 1, 2, 3, '#7a5236').p(2, 5, '#6f9a44').p(11, 5, '#6f9a44'),
    brew_plum: (b) => b.ell(5, 9, 4, 4, '#9ccf4a').ell(10, 8, 3.6, 3.8, '#84bb3c').ell(3.8, 7.6, 1.3, 1.4, '#d4f08a').ell(9, 6.6, 1, 1.2, '#c8e87c').line(5, 5, 8, 1, '#7a5236').line(10, 4, 8, 1, '#7a5236').ell(11, 2, 2.4, 1.2, '#5f9a44'),
    brew_jujube: (b) => b.ell(4.5, 8, 3.4, 4.6, '#b03428').ell(9.8, 9, 3.2, 4.2, '#94281f').line(3, 6, 4, 10, '#7a1f1a').line(6, 6, 5, 11, '#d8604a').line(9, 7, 9, 11, '#6d1b17').line(11, 7, 11, 11, '#c04a3a').r(4, 3, 1, 1, '#e8c890').r(9, 4, 1, 1, '#e8c890'),
    brew_osmanthus: (b) => { b.line(1, 12, 12, 3, '#7a5236').line(2, 12, 12, 4, '#7a5236').ell(4, 5, 3, 1.6, '#5f9a44').ell(11, 9, 2.8, 1.6, '#6fae4c'); for (const [x, y] of [[6, 7], [8, 5], [9, 7], [5, 9], [7, 9], [11, 4], [4, 11]]) b.r(x, y, 2, 2, '#ffc83a').p(x, y, '#fff0a0'); },
    brew_wintersweet: (b) => { b.line(1, 13, 7, 6, '#5f4436').line(2, 13, 8, 6, '#5f4436').line(7, 6, 12, 2, '#5f4436').line(6, 8, 12, 9, '#5f4436'); for (const [x, y] of [[4, 4], [9, 3], [11, 8], [5, 10]]) b.ell(x, y, 2.6, 2.4, '#f6dc4e').ell(x, y, 1, 1, '#a8402e').p(x - 1, y - 2, '#fff6b0'); },
    brew_mum: (b) => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.ell(7 + Math.cos(a) * 4.4, 7 + Math.sin(a) * 4.4, 1.7, 1.7, i % 2 ? '#ffd94a' : '#f4bc2e'); } b.ell(7, 7, 3.4, 3.4, '#ffe67a').ell(7, 7, 1.7, 1.7, '#e89a24'); },
  };
  // 三十天里横幅上用的几样
  const SIGNS = {
    noodle: (b) => b.line(9, 0, 6, 6, '#8a5a34').line(12, 0, 8, 6, '#a8703f').ell(7, 6, 6, 2.6, '#ffe9b0').r(2, 5, 9, 1, '#f2c86a').r(3, 7, 9, 1, '#f2c86a').ell(4.4, 5.2, 2.2, 1.6, '#ffffff').ell(4.4, 5.2, 1.1, 0.9, '#ffb43a').r(9, 5, 3, 1, '#6fae4c').p(10, 4, '#8fce62')
      .r(0, 7, 14, 2, '#b8453a').r(1, 7, 12, 1, '#e8806a').r(1, 9, 12, 2, '#a03a30').r(3, 11, 8, 1, '#8a2f28').r(4, 12, 6, 2, '#b8453a').r(3, 9, 2, 1, '#ffd98a').r(9, 9, 2, 1, '#ffd98a'),
    shovel: (b) => b.line(11, 2, 5, 8, '#b8804a').line(12, 2, 6, 8, '#8a5a34').line(9, 0, 13, 4, '#e0b078').ell(4, 10, 3.8, 3.8, '#9aa6b8').ell(3.2, 9.4, 2, 2.2, '#dfe8f2').line(6, 8, 2, 12, '#7a8496').ell(3, 12, 3, 1.6, '#ffffff'),
    bell: (b) => b.r(5, 0, 4, 1, '#e2483a').r(6, 0, 2, 3, '#e2483a').ell(7, 5.4, 4.2, 3.8, '#f2c84a').r(3, 5, 8, 5, '#f2c84a').r(4, 4, 2, 6, '#fff0a0').r(10, 5, 1, 5, '#c98a24').r(1, 10, 12, 2, '#d89a2a').r(2, 10, 4, 1, '#fff0a0').ell(7, 13, 1.8, 1.2, '#8a5a34'),
    couplet: (b) => { b.r(5, 4, 4, 10, '#8a5a34').r(5, 4, 1, 10, '#b8804a').p(8, 9, '#f2c84a').r(4, 0, 6, 3, '#e2483a').r(0, 2, 4, 12, '#e2483a').r(10, 2, 4, 12, '#e2483a').r(0, 2, 4, 1, '#ff8a6a').r(10, 2, 4, 1, '#ff8a6a').r(5, 1, 1, 1, '#f2c84a').r(7, 1, 2, 1, '#f2c84a'); for (const y of [4, 7, 10]) b.r(1, y, 2, 2, '#4a1f2a').r(11, y, 2, 2, '#4a1f2a').p(2, y, '#e2483a').p(11, y + 1, '#e2483a'); },
    scale: (b) => b.r(6, 0, 2, 3, '#8a5a34').r(0, 3, 14, 2, '#b8804a').r(0, 3, 14, 1, '#e8bc80').p(4, 4, '#5b3a22').p(6, 4, '#5b3a22').p(8, 4, '#5b3a22').line(3, 5, 0, 9, '#e8d8b0').line(3, 5, 6, 9, '#e8d8b0').r(0, 9, 7, 4, '#d8a45c').r(0, 9, 7, 1, '#f6d69a').r(1, 11, 5, 1, '#a8703f').r(11, 5, 1, 3, '#e8d8b0').ell(11.4, 10, 2.5, 2.9, '#5b5b6a').ell(10.6, 9.2, 0.9, 1.3, '#9a9aac'),
    ladle: (b) => b.line(12, 0, 8, 7, '#e0b078').line(13, 0, 9, 7, '#8a5a34').r(11, 0, 3, 1, '#b8804a').ell(5.4, 9.4, 5, 3.9, '#aab0c0').r(0, 7, 11, 1, '#eef2f8').ell(5.4, 8.6, 4, 1.4, '#e8a04a').ell(4, 8.3, 1.4, 0.6, '#ffd890').r(3, 12, 6, 1, '#7a8496').p(7, 8, '#6fae4c'),
  };
  for (const id of Object.keys(DRAWN)) G.Icons.define(id, DRAWN[id]);
  for (const id of Object.keys(SIGNS)) if (!G.Icons.has(id)) G.Icons.define(id, SIGNS[id]);

  /** 背景按名字取；broth 是这人的汤什么颜色。 */
  G.DayPlayArt = { back: (k) => memo('back:' + k, BACK[k]), broth: (id) => POT[id].col, brushArt, eggArt, smallEgg, guestLook, bowlArt, itemArt, basketArt, ironArt, sheepArt, rockArt, mound, urnArt, soupArt };
})(globalThis.G = globalThis.G || {});
