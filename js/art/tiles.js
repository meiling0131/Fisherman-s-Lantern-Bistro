// 地面：把整张地图预渲染成 4 帧（水面有动画），另有一层桥和码头的木板。
// 逐像素决定地形，并用噪声把格子的边界揉歪，岸线和小路才不会是一格一格的。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color;
  const Tl = (G.Tiles = {});
  const TILE = G.TILE;

  // 像素级地形分类
  const GRASS = 0, DIRT = 1, SAND = 2, SHALLOW = 3, DEEP = 4, FLOOR = 5, MAT = 6, FAR = 7, ICE = 8, HOT = 9;      // 后两样在云顶镇：冻住的湖面、温泉
  const isWater = (c) => c === SHALLOW || c === DEEP || c === FAR || c === HOT;

  const rgbs = (list) => list.map(C.hex2rgb);
  const P = {
    grass: rgbs(PAL.grass), dirt: rgbs(PAL.dirt), sand: rgbs(PAL.sand),
    shallow: rgbs(PAL.shallow), deep: rgbs(PAL.deep), far: rgbs(PAL.far),
    foam: C.hex2rgb(PAL.foam),
    wood: rgbs(PAL.floorWood), stoneF: rgbs(PAL.floorStone), mat: rgbs(PAL.mat),
    earth: rgbs(['#ecd4a2', '#e2c48c', '#d2ae76', '#a8824f']),
    mid: C.hex2rgb(C.mix(PAL.shallow[2], PAL.deep[0], 0.5)),
    mid2: C.hex2rgb(C.mix(PAL.deep[2], PAL.far[0], 0.5)),
    flowers: rgbs(['#fff8e8', '#ffd65a', '#f29aa6', '#c8b4f0']),
    tuft: C.hex2rgb('#3f7d3a'),
    pebble: C.hex2rgb('#8f7355'), shell: C.hex2rgb('#fff3dc'),
  };
  // 四季的地面：没写的颜色照旧。speck 是散在草上的小点（花、落叶）；more 是草上点得多密。
  const LOOKS = {
    spring: { flowers: ['#ffc4d4', '#fff8e8', '#ffd65a', '#f7a2bc'], more: 0.8 },
    summer: { grass: ['#84c653', '#68b045', '#52983e', '#3f7d38'], tuft: '#33702f' },
    autumn: { grass: ['#d3c860', '#c5bb55', '#b6ad4d', '#83823f'], tuft: '#958c3e', flowers: ['#e2602f', '#f0a03a', '#d2452c', '#f2c24a'], more: 0.72 },
    snow: {
      grass: ['#fbfdff', '#edf3f8', '#d9e4ee', '#b3c4d4'], tuft: '#a3b4c0', flowers: ['#ffffff', '#ffffff', '#e2483a', '#ffffff'], more: 0.95,
      dirt: ['#eee6dc', '#dccfc0', '#c4b19c', '#9f8a78'], sand: ['#f6f1e2', '#ebe2cc', '#d8cbb0', '#bfae92'], pebble: '#9c8f86',
      shallow: ['#a4dde6', '#80c4d6', '#62a9c6'],
    },
    // 邻镇：月牙镇的沙丘（wave 是风吹出来的波纹，bank 是泉边的一圈青草）、云顶镇的雪地
    desert: {
      grass: ['#f7dc9c', '#eecb84', '#e0b56c', '#c08c4c'], wave: '#d9ab62', tuft: '#c9974e', flowers: ['#b98a4a', '#cfa25a', '#b98a4a', '#e8c987'], more: 0.93,
      dirt: ['#e6cfa6', '#d9bc8c', '#c0986a', '#96704a'], pebble: '#a8855c', bank: ['#a5c95a', '#86b148', '#5f8f3a'],
      shallow: ['#a2efe4', '#6fd8d2', '#46bcc4'], deep: ['#2fa3b6', '#2189a2', '#1a6f8a'],
    },
    alpine: {
      grass: ['#ffffff', '#f1f6fb', '#dfe9f3', '#b4c6da'], tuft: '#c2d2e0', flowers: ['#ffffff', '#cddcea', '#ffffff', '#e2ecf5'], more: 0.9,
      dirt: ['#dcd9dc', '#c9c4ca', '#aba4ae', '#857d8c'], pebble: '#8f8897',
      shallow: ['#7fc6dc', '#56a7c8', '#3f8ab2'], deep: ['#2f77a4', '#24628f', '#1b4f7a'],
    },
  };
  const NONE = Object.assign({ more: 0.9, wave: null, bank: null, ice: rgbs(['#ffffff', '#d3ecf7', '#b4dcee', '#86b9d6']), hot: rgbs(['#d8f7ee', '#a6e2dc', '#7fcac8']) }, P);
  const palette = (look) => {
    const out = Object.assign({}, NONE), q = LOOKS[look] || {};
    for (const k of Object.keys(q)) out[k] = Array.isArray(q[k]) ? rgbs(q[k]) : typeof q[k] === 'string' ? C.hex2rgb(q[k]) : q[k];
    return out;
  };
  const mixed = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const dim = (c, t) => [c[0] + (58 - c[0]) * t, c[1] + (36 - c[1]) * t, c[2] + (52 - c[2]) * t];

  function vnoise(x, y, cell, salt) {
    const fx = x / cell, fy = y / cell;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const tx = fx - x0, ty = fy - y0;
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = G.hash2(x0 + salt, y0), b = G.hash2(x0 + 1 + salt, y0);
    const c = G.hash2(x0 + salt, y0 + 1), d = G.hash2(x0 + 1 + salt, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }

  /** 生成地面。look 是哪个季节的样子，见 G.Year.look。返回 { frames: [4 张画布], deck: 画布 }。 */
  Tl.build = (map, look) => {
    const P = palette(look);
    const W = map.w * TILE, H = map.h * TILE;
    const T = G.T;
    const rest = map.restaurant;
    const stage = rest.stage;
    const inRest = (tx, ty) => tx >= rest.ox && tx < rest.ox + rest.w && ty >= rest.oy && ty < rest.oy + rest.h;

    // ---- 1. 每个像素属于哪种地形 ----
    const cls = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      const ty = y >> 4;
      for (let x = 0; x < W; x++) {
        const tx = x >> 4;
        const t0 = map.terrain[ty * map.w + tx];
        let c;
        if (t0 === T.FLOOR) c = FLOOR;
        else if (stage === 'A' && inRest(tx, ty)) c = MAT;
        else {
          const dx = (vnoise(x, y, 7, 0) - 0.5) * 6, dy = (vnoise(x, y, 7, 61) - 0.5) * 6;
          const wx = G.clamp(Math.floor((x + dx) / TILE), 0, map.w - 1);
          const wy = G.clamp(Math.floor((y + dy) / TILE), 0, map.h - 1);
          let t = map.terrain[wy * map.w + wx];
          if (t === T.FLOOR || (stage === 'A' && inRest(wx, wy))) t = t0;
          c = t;
          if (c === DEEP && y + dy >= 38 * TILE - 3) c = FAR;
          if (map.town) { const i = wy * map.w + wx; if (map.slick[i]) c = ICE; else if (map.hot[i]) c = HOT; }
        }
        cls[y * W + x] = c;
      }
    }
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 255 : cls[y * W + x]);
    const near = (x, y, r, test) => test(at(x - r, y)) || test(at(x + r, y)) || test(at(x, y - r)) || test(at(x, y + r));
    const isLand = (c) => c !== 255 && !isWater(c);
    /** 泉水边上长草的那一圈，宽宽窄窄。 */
    const green = (x, y) => { const r = 3 + Math.floor(vnoise(x, y, 11, 19) * 11); for (let q = 2; q <= r; q += 2) if (near(x, y, q, isWater)) return true; return false; };

    // ---- 2. 陆地颜色（各帧共用）----
    const base = new Uint8ClampedArray(W * H * 4);
    const put = (x, y, c) => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = (y * W + x) * 4;
      base[i] = c[0]; base[i + 1] = c[1]; base[i + 2] = c[2]; base[i + 3] = 255;
    };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = cls[y * W + x];
        if (isWater(c)) continue;
        const h = G.hash2(x, y);
        let col;
        if (c === GRASS) {
          const n = vnoise(x, y, 26, 7);
          col = n > 0.64 ? P.grass[0] : n < 0.3 ? P.grass[2] : P.grass[1];
          if (P.wave) {                                              // 沙纹：一道道弯着的浅沟
            const u = y + 5 * Math.sin(x / 17 + y / 46) + vnoise(x, y, 30, 13) * 15, k = ((u % 9) + 9) % 9;
            if (k < 1) col = P.wave; else if (k < 2) col = P.grass[0];
          }
          if (h < 0.03) col = P.grass[2]; else if (h > 0.98) col = P.grass[0];
          if (P.bank && green(x, y)) col = P.bank[h < 0.22 ? 2 : h < 0.62 ? 1 : 0];
          if (near(x, y, 1, isWater)) col = P.bank ? P.bank[2] : dim(P.grass[3], 0.25);
          else if (near(x, y, 2, isWater)) col = P.grass[3];
        } else if (c === DIRT) {
          const n = vnoise(x, y, 18, 23);
          col = n > 0.6 ? P.dirt[0] : P.dirt[1];
          if (h < 0.04) col = P.dirt[2];
          if (near(x, y, 1, (q) => q === GRASS)) col = P.dirt[2];
          if (near(x, y, 1, isWater)) col = P.dirt[3];
        } else if (c === SAND) {
          const n = vnoise(x, y, 22, 41);
          col = n > 0.58 ? P.sand[0] : P.sand[1];
          if (h < 0.03) col = P.sand[2];
          if (near(x, y, 1, isWater)) col = P.sand[3];
          else if (near(x, y, 3, isWater) || near(x, y, 2, isWater)) col = P.sand[2];
          else if (near(x, y, 1, (q) => q === GRASS)) col = P.sand[2];
        } else if (c === ICE) {
          const n = vnoise(x, y, 21, 31), u = x + y + Math.floor(vnoise(x, y, 26, 5) * 22);
          col = n > 0.66 ? mixed(P.ice[0], P.ice[1], 0.4) : n < 0.36 ? P.ice[2] : P.ice[1];
          if (((u % 41) + 41) % 41 < 2 && n > 0.4) col = P.ice[0];                                     // 斜着的反光
          if (Math.abs(vnoise(x, y, 17, 88) - 0.5) < 0.013) col = P.ice[3];                              // 冰裂
          if (near(x, y, 1, isWater)) col = P.ice[3]; else if (near(x, y, 2, isWater) || near(x, y, 3, isWater)) col = P.ice[0];
          else if (near(x, y, 1, (q) => q === GRASS)) col = P.grass[3]; else if (near(x, y, 2, (q) => q === GRASS)) col = P.ice[2];
        } else if (c === MAT) {
          // 露天小摊：夯实的浅色泥地，边上压一圈小石子
          const ry = y - rest.oy * TILE, rx = x - rest.ox * TILE;
          const n = vnoise(x, y, 20, 77);
          col = n > 0.62 ? P.earth[0] : n < 0.3 ? P.earth[2] : P.earth[1];
          if (h < 0.035) col = P.earth[2];
          const edge = Math.min(rx, ry, rest.w * TILE - 1 - rx, rest.h * TILE - 1 - ry);
          if (edge < 1) col = P.earth[3];
          else if (edge < 4) {
            const along = (rx < 4 || rx > rest.w * TILE - 5) ? ry : rx;
            col = edge >= 1 && (along % 7) < 4 ? ((along % 14) < 7 ? P.stoneF[0] : P.stoneF[1]) : P.earth[3];
            if (edge === 3 && (along % 7) < 4) col = P.stoneF[2];
          }
        } else {                                             // FLOOR
          if (stage === 'C') {
            const tx = x >> 4, ty = y >> 4;
            col = ((tx + ty) & 1) ? P.stoneF[0] : P.stoneF[1];
            if ((x & 15) === 0 || (y & 15) === 0) col = P.stoneF[2];
            else if (h < 0.05) col = P.stoneF[2];
          } else {
            const row = y >> 3;
            const plank = Math.floor((x + row * 11) / 26);
            col = G.hash2(plank, row) < 0.5 ? P.wood[0] : P.wood[1];
            if ((y & 7) === 7 || (x + row * 11) % 26 === 0) col = P.wood[2];
            else if (h < 0.04) col = P.wood[2];
          }
        }
        put(x, y, col);
      }
    }

    // ---- 3. 点缀：草丛、小花、石子、贝壳 ----
    const only = (x, y, c, col) => { if (at(x, y) === c && !near(x, y, 2, isWater)) put(x, y, col); };
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        const h1 = G.hash2(tx * 3 + 1, ty * 5 + 2), h2 = G.hash2(tx * 7 + 3, ty * 11 + 5), h3 = G.hash2(tx * 13 + 7, ty * 17 + 9);
        const x = tx * TILE + 2 + Math.floor(h2 * 12), y = ty * TILE + 3 + Math.floor(h3 * 11);
        const c = at(x, y);
        if (c === GRASS) {
          if (h1 < 0.55) { only(x, y, GRASS, P.tuft); only(x - 1, y - 1, GRASS, P.tuft); only(x + 1, y - 1, GRASS, P.tuft); }
          else if (h1 > P.more) {
            const f = P.flowers[Math.floor(h2 * 4)];
            only(x, y, GRASS, f); only(x + 1, y, GRASS, f); only(x, y + 1, GRASS, f); only(x + 1, y + 1, GRASS, f);
            only(x, y + 2, GRASS, P.tuft);
          }
        } else if (c === DIRT) {
          if (h1 < 0.3) { only(x, y, DIRT, P.pebble); only(x + 1, y, DIRT, P.pebble); only(x, y - 1, DIRT, P.dirt[0]); }
        } else if (c === SAND) {
          if (h1 < 0.14) { only(x, y, SAND, P.shell); only(x + 1, y, SAND, P.shell); only(x, y + 1, SAND, P.sand[3]); only(x + 1, y + 1, SAND, P.sand[3]); }
          else if (h1 > 0.8) { only(x, y, SAND, P.sand[2]); only(x + 2, y + 1, SAND, P.sand[2]); }
        }
      }
    }

    // ---- 4. 水面：每帧波纹和岸边浪花不同 ----
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const buf = new Uint8ClampedArray(base);
      for (let y = 0; y < H; y++) {
        const row = (y / 6) | 0, ym = y % 6;
        const off = ((G.hash2(row, 7) * 64) | 0) + f * 3;
        for (let x = 0; x < W; x++) {
          const c = cls[y * W + x];
          if (!isWater(c)) continue;
          const pal = c === SHALLOW ? P.shallow : c === DEEP ? P.deep : c === HOT ? P.hot : P.far;
          let col = pal[1];
          if (c === SHALLOW && near(x, y, 2, (q) => q === DEEP)) col = P.mid;
          else if (c === DEEP && near(x, y, 2, (q) => q === SHALLOW)) col = pal[0];
          else if (c === DEEP && near(x, y, 2, (q) => q === FAR)) col = P.mid2;
          if (ym === 2) {
            const k = (x + off) % 26;
            if (k < 6 && G.hash2(((x + off) / 26) | 0, row) < 0.55) col = pal[0];
          } else if (ym === 5) {
            const k = (x + off * 2 + 13) % 34;
            if (k < 5 && G.hash2(((x + off * 2 + 13) / 34) | 0, row + 99) < 0.4) col = pal[2];
          }
          if (near(x, y, 1, isLand)) {
            col = ((G.hash2(x >> 1, y >> 1) + f * 0.25) % 1) < 0.6 ? P.foam : pal[0];
          } else if (near(x, y, 3, isLand)) {
            if (((x >> 2) + (y >> 2) + f) % 4 !== 0) col = pal[0];
          }
          const i = (y * W + x) * 4;
          buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 255;
        }
      }
      const cv = Px.make(W, H, true);
      cv.getContext('2d').putImageData(new ImageData(buf, W, H), 0, 0);
      if (map.town) cv.getContext('2d').drawImage(G.TownArt.backdrop(map.town), 0, 0);
      frames.push(cv);
    }

    return { frames, deck: Tl.deck(map), stage, pier: map.pier.level, look: look || '' };
  };

  /** 桥和码头的木板层（画在鱼的上面、人的下面）。 */
  Tl.deck = (map) => {
    const W = map.w * TILE, H = map.h * TILE;
    const b = Px.brush(W, H, true);
    const pk = PAL.plank;
    const is = (tx, ty, v) => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && map.deck[ty * map.w + tx] === v;
    for (let ty = 0; ty < map.h; ty++) {
      for (let tx = 0; tx < map.w; tx++) {
        const d = map.deck[ty * map.w + tx];
        if (!d) continue;
        const x = tx * TILE, y = ty * TILE;
        if (d === 1) {                                        // 桥：竖着铺的板
          b.r(x, y, TILE, TILE, pk[1]);
          for (let i = 0; i < TILE; i += 4) { b.r(x + i, y, 1, TILE, pk[2]); b.r(x + i + 1, y, 1, TILE, pk[0]); }
          if (!is(tx, ty - 1, 1)) { b.r(x, y - 2, TILE, 3, pk[3]); b.r(x, y - 2, TILE, 1, pk[1]); if (tx % 2 === 0) b.r(x + 6, y - 5, 3, 6, pk[2]).r(x + 6, y - 5, 3, 1, pk[0]); }
          if (!is(tx, ty + 1, 1)) { b.r(x, y + TILE - 2, TILE, 3, pk[3]); b.r(x, y + TILE - 2, TILE, 1, pk[1]); b.r(x, y + TILE + 1, TILE, 2, 'rgba(30,40,80,0.3)'); if (tx % 2 === 0) b.r(x + 6, y + TILE - 5, 3, 6, pk[2]).r(x + 6, y + TILE - 5, 3, 1, pk[0]); }
        } else {                                              // 码头：横着铺的板
          b.r(x, y, TILE, TILE, pk[1]);
          for (let i = 0; i < TILE; i += 4) { b.r(x, y + i, TILE, 1, pk[2]); b.r(x, y + i + 1, TILE, 1, pk[0]); }
          if (!is(tx - 1, ty, 2)) { b.r(x - 1, y, 2, TILE, pk[3]); if (ty % 2 === 1) b.r(x - 3, y + 5, 4, 5, pk[2]).r(x - 3, y + 5, 4, 1, pk[0]); }
          if (!is(tx + 1, ty, 2)) { b.r(x + TILE - 1, y, 2, TILE, pk[3]); b.r(x + TILE + 1, y + 2, 2, TILE, 'rgba(30,40,80,0.3)'); if (ty % 2 === 1) b.r(x + TILE - 1, y + 5, 4, 5, pk[2]).r(x + TILE - 1, y + 5, 4, 1, pk[0]); }
          if (!is(tx, ty + 1, 2)) { b.r(x - 1, y + TILE - 1, TILE + 2, 2, pk[3]); b.r(x, y + TILE + 1, TILE, 2, 'rgba(30,40,80,0.3)'); }
        }
      }
    }
    return b.c;
  };

  /** 图鉴用：截几块有代表性的地面。 */
  Tl.gallery = () => {
    const state = G.newState();
    const out = [];
    for (const [lv, pier, look, name] of [[1, 0, 'autumn', '秋'], [2, 1, 'snow', '冬'], [3, 2, 'spring', '春'], [6, 3, 'summer', '夏']]) {
      state.buildings.restaurant = lv; state.buildings.pier = pier;
      const map = G.Map.build(state);
      const t = Tl.build(map, look);
      const full = Px.make(map.w * TILE, map.h * TILE);
      const g = full.getContext('2d');
      g.drawImage(t.frames[0], 0, 0); g.drawImage(t.deck, 0, 0);
      out.push([`整张地图 小馆${lv}级 ${name}`, full]);
    }
    return out;
  };
})(globalThis.G = globalThis.G || {});
