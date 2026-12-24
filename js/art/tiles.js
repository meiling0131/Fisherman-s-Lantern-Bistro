// 地面：把整张地图预渲染成 4 帧（水面有动画），另有一层桥和码头的木板。
// 逐像素决定地形，并用噪声把格子的边界揉歪，岸线和小路才不会是一格一格的。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color;
  const Tl = (G.Tiles = {});
  const TILE = G.TILE;

  // 像素级地形分类
  const GRASS = 0, DIRT = 1, SAND = 2, SHALLOW = 3, DEEP = 4, FLOOR = 5, MAT = 6, FAR = 7, ICE = 8, HOT = 9;      // 后两样在云顶镇：冻住的湖面、温泉
  const WATER = (1 << SHALLOW) | (1 << DEEP) | (1 << FAR) | (1 << HOT), LAND = ~WATER;      // 一种地形占一位，好一次问清四邻有哪些

  // 平常的颜色
  const BASE = {
    grass: PAL.grass, dirt: PAL.dirt, sand: PAL.sand, shallow: PAL.shallow, deep: PAL.deep, far: PAL.far, foam: PAL.foam, wood: PAL.floorWood, stoneF: PAL.floorStone,
    earth: ['#ecd4a2', '#e2c48c', '#d2ae76', '#a8824f'], flowers: ['#fff8e8', '#ffd65a', '#f29aa6', '#c8b4f0'], tuft: '#3f7d3a', pebble: '#8f7355', shell: '#fff3dc',
    ice: ['#ffffff', '#d3ecf7', '#b4dcee', '#86b9d6'], hot: ['#d8f7ee', '#a6e2dc', '#7fcac8'], mid: C.mix(PAL.shallow[2], PAL.deep[0], 0.5), mid2: C.mix(PAL.deep[2], PAL.far[0], 0.5),
    more: 0.9, wave: null, bank: null,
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
  const four = new Uint8ClampedArray(4), whole = new Uint32Array(four.buffer);
  /** 颜色写成一个整数，一个点一次写完。 */
  const ink = (hex) => { four.set(C.hex2rgb(hex)); four[3] = 255; return whole[0]; };
  function palette(look) {
    const q = Object.assign({}, BASE, LOOKS[look]);
    q.brink = q.bank ? q.bank[2] : C.dim(q.grass[3], 0.25);
    q.gloss = C.mix(q.ice[0], q.ice[1], 0.4);
    for (const k of Object.keys(q)) if (Array.isArray(q[k])) q[k] = q[k].map(ink); else if (typeof q[k] === 'string') q[k] = ink(q[k]);
    return q;
  }

  /** 一层柔和的噪声，cell 是一小格几个像素。四角的随机数在一小格里只取一回，挨着算就快。 */
  function noise(cell, salt) {
    let X = NaN, Y = NaN, a, b, c, d;
    return (x, y) => {
      const x0 = Math.floor(x / cell), y0 = Math.floor(y / cell), tx = x / cell - x0, ty = y / cell - y0;
      if (x0 !== X || y0 !== Y) { X = x0; Y = y0; a = G.hash2(x0 + salt, y0); b = G.hash2(x0 + 1 + salt, y0); c = G.hash2(x0 + salt, y0 + 1); d = G.hash2(x0 + 1 + salt, y0 + 1); }
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }
  const AROUND = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy]));
  const SEA = 38;                                // 从第几行起是远海

  /** 生成地面。look 是哪个季节的样子，见 G.Year.look。返回 { frames: [4 张画布], deck: 画布 }。 */
  Tl.build = (map, look) => {
    const P = palette(look), W = map.w * TILE, H = map.h * TILE, rest = map.restaurant, stage = rest.stage;
    const inRest = (tx, ty) => tx >= rest.ox && tx < rest.ox + rest.w && ty >= rest.oy && ty < rest.oy + rest.h;

    // ---- 1. 每个像素属于哪种地形。四周都一样的格子整格就是它，挨着别样的才拿噪声把边界揉歪 ----
    const kind = map.terrain.map((t, i) => (stage === 'A' && inRest(i % map.w, (i / map.w) | 0) ? MAT : map.town && map.slick[i] ? ICE : map.town && map.hot[i] ? HOT : t));
    const cls = new Uint8Array(W * H), even = new Uint8Array(kind.length), dx7 = noise(7, 0), dy7 = noise(7, 61);
    const beside = (tx, ty, fn) => AROUND.every(([x, y]) => { x += tx; y += ty; return x < 0 || y < 0 || x >= map.w || y >= map.h || fn(y * map.w + x); });
    for (let ty = 0, k = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++, k++) {
      const own = kind[k], fixed = own === FLOOR || own === MAT, x0 = tx * TILE, y0 = ty * TILE;
      even[k] = fixed || (!(own === DEEP && ty === SEA - 1) && beside(tx, ty, (i) => kind[i] === own || kind[i] === FLOOR || kind[i] === MAT));
      const flat = own === DEEP && ty >= SEA ? FAR : own;
      for (let y = y0; y < y0 + TILE; y++) {
        if (even[k]) { cls.fill(flat, y * W + x0, y * W + x0 + TILE); continue; }
        for (let x = x0; x < x0 + TILE; x++) {
          const dy = (dy7(x, y) - 0.5) * 6, wx = G.clamp(Math.floor((x + (dx7(x, y) - 0.5) * 6) / TILE), 0, map.w - 1), wy = G.clamp(Math.floor((y + dy) / TILE), 0, map.h - 1);
          let c = kind[wy * map.w + wx];
          if (c === FLOOR || c === MAT) c = own;
          cls[y * W + x] = c === DEEP && y + dy >= SEA * TILE - 3 ? FAR : c;
        }
      }
    }
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : cls[y * W + x]), bit = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : 1 << cls[y * W + x]);
    /** 上下左右各隔 r 个像素，有哪几种地形。 */
    const near = (x, y, r) => bit(x - r, y) | bit(x + r, y) | bit(x, y - r) | bit(x, y + r);
    const calm = even.map((e, k) => e && beside(k % map.w, (k / map.w) | 0, (i) => even[i] && kind[i] === kind[k]));      // 这一格离哪条边都远，不用看四邻
    const shag = noise(11, 19);
    /** 泉水边上长草的那一圈，宽宽窄窄。 */
    const green = (x, y) => { const r = 3 + Math.floor(shag(x, y) * 11); for (let q = 2; q <= r; q += 2) if (near(x, y, q) & WATER) return true; return false; };

    // ---- 2. 底色（四帧共用）。水里顺手记下哪些点挨着岸 ----
    const base = new Uint32Array(W * H), foam = [], shoal = [], tint = { [SHALLOW]: P.shallow, [DEEP]: P.deep, [FAR]: P.far, [HOT]: P.hot };
    const grass = noise(26, 7), dirt = noise(18, 23), sand = noise(22, 41), ice = noise(21, 31), glint = noise(26, 5), crack = noise(17, 88), earth = noise(20, 77), dune = noise(30, 13);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const c = cls[i], h = G.hash2(x, y), one = calm[(y >> 4) * map.w + (x >> 4)] ? 0 : near(x, y, 1), two = one && near(x, y, 2);
      let col;
      if ((1 << c) & WATER) {
        col = c === SHALLOW && two & (1 << DEEP) ? P.mid : c === DEEP && two & (1 << SHALLOW) ? P.deep[0] : c === DEEP && two & (1 << FAR) ? P.mid2 : tint[c][1];
        if (one & LAND) foam.push(i); else if (one && near(x, y, 3) & LAND) shoal.push(i);
      } else if (c === GRASS) {
        const n = grass(x, y);
        col = n > 0.64 ? P.grass[0] : n < 0.3 ? P.grass[2] : P.grass[1];
        if (P.wave) {                                              // 沙纹：一道道弯着的浅沟
          const u = y + 5 * Math.sin(x / 17 + y / 46) + dune(x, y) * 15, k = ((u % 9) + 9) % 9;
          if (k < 1) col = P.wave; else if (k < 2) col = P.grass[0];
        }
        if (h < 0.03) col = P.grass[2]; else if (h > 0.98) col = P.grass[0];
        if (P.bank && green(x, y)) col = P.bank[h < 0.22 ? 2 : h < 0.62 ? 1 : 0];
        if (one & WATER) col = P.brink; else if (two & WATER) col = P.grass[3];
      } else if (c === DIRT) {
        col = one & WATER ? P.dirt[3] : h < 0.04 || one & (1 << GRASS) ? P.dirt[2] : dirt(x, y) > 0.6 ? P.dirt[0] : P.dirt[1];
      } else if (c === SAND) {
        col = one & WATER ? P.sand[3] : h < 0.03 || one & (1 << GRASS) || (one && (two | near(x, y, 3)) & WATER) ? P.sand[2] : sand(x, y) > 0.58 ? P.sand[0] : P.sand[1];
      } else if (c === ICE) {
        const n = ice(x, y), u = x + y + Math.floor(glint(x, y) * 22);
        col = n > 0.66 ? P.gloss : n < 0.36 ? P.ice[2] : P.ice[1];
        if (((u % 41) + 41) % 41 < 2 && n > 0.4) col = P.ice[0];                                     // 斜着的反光
        if (Math.abs(crack(x, y) - 0.5) < 0.013) col = P.ice[3];                                       // 冰裂
        if (one & WATER) col = P.ice[3]; else if (one && (two | near(x, y, 3)) & WATER) col = P.ice[0];
        else if (one & (1 << GRASS)) col = P.grass[3]; else if (two & (1 << GRASS)) col = P.ice[2];
      } else if (c === MAT) {                                      // 露天小摊：夯实的浅色泥地，边上压一圈小石子
        const ry = y - rest.oy * TILE, rx = x - rest.ox * TILE, n = earth(x, y), edge = Math.min(rx, ry, rest.w * TILE - 1 - rx, rest.h * TILE - 1 - ry), along = rx < 4 || rx > rest.w * TILE - 5 ? ry : rx;
        if (edge >= 4) col = h < 0.035 || n < 0.3 ? P.earth[2] : n > 0.62 ? P.earth[0] : P.earth[1];
        else col = edge < 1 || along % 7 > 3 ? P.earth[3] : P.stoneF[edge === 3 ? 2 : along % 14 < 7 ? 0 : 1];
      } else if (stage === 'C') {                                  // 石板地
        col = (x & 15) === 0 || (y & 15) === 0 || h < 0.05 ? P.stoneF[2] : P.stoneF[((x >> 4) + (y >> 4)) & 1 ? 0 : 1];
      } else {                                                     // 木地板
        const row = y >> 3, u = x + row * 11;
        col = (y & 7) === 7 || u % 26 === 0 || h < 0.04 ? P.wood[2] : P.wood[G.hash2(Math.floor(u / 26), row) < 0.5 ? 0 : 1];
      }
      base[i] = col;
    }

    // ---- 3. 点缀：草丛、小花、石子、贝壳 ----
    const only = (x, y, c, col) => { if (at(x, y) === c && !(near(x, y, 2) & WATER)) base[y * W + x] = col; };
    for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
      const h1 = G.hash2(tx * 3 + 1, ty * 5 + 2), h2 = G.hash2(tx * 7 + 3, ty * 11 + 5), h3 = G.hash2(tx * 13 + 7, ty * 17 + 9);
      const x = tx * TILE + 2 + Math.floor(h2 * 12), y = ty * TILE + 3 + Math.floor(h3 * 11), c = at(x, y), dots = (col, ...list) => { for (const [dx, dy] of list) only(x + dx, y + dy, c, col); };
      if (c === GRASS && h1 < 0.55) dots(P.tuft, [0, 0], [-1, -1], [1, -1]);
      else if (c === GRASS && h1 > P.more) { dots(P.flowers[Math.floor(h2 * 4)], [0, 0], [1, 0], [0, 1], [1, 1]); dots(P.tuft, [0, 2]); }
      else if (c === DIRT && h1 < 0.3) { dots(P.pebble, [0, 0], [1, 0]); dots(P.dirt[0], [0, -1]); }
      else if (c === SAND && h1 < 0.14) { dots(P.shell, [0, 0], [1, 0]); dots(P.sand[3], [0, 1], [1, 1]); }
      else if (c === SAND && h1 > 0.8) dots(P.sand[2], [0, 0], [2, 1]);
    }

    // ---- 4. 水面：波纹和岸边的浪花一帧一个样 ----
    const frames = [0, 1, 2, 3].map((f) => {
      const buf = base.slice();
      for (let y = 2; y < H; y += 3) {                             // 每六行两道波纹：上面一道亮，下面一道暗
        const row = (y / 6) | 0, high = y % 6 === 2, step = ((G.hash2(row, 7) * 64) | 0) + f * 3, off = high ? step : step * 2 + 13, gap = high ? 26 : 34;
        for (let x = 0, i = y * W; x < W; x++, i++) {
          const u = x + off;
          if ((1 << cls[i]) & WATER && u % gap < (high ? 6 : 5) && G.hash2((u / gap) | 0, high ? row : row + 99) < (high ? 0.55 : 0.4)) buf[i] = tint[cls[i]][high ? 0 : 2];
        }
      }
      for (const i of foam) buf[i] = (G.hash2((i % W) >> 1, ((i / W) | 0) >> 1) + f * 0.25) % 1 < 0.6 ? P.foam : tint[cls[i]][0];
      for (const i of shoal) if ((((i % W) >> 2) + (((i / W) | 0) >> 2) + f) % 4) buf[i] = tint[cls[i]][0];
      const cv = Px.make(W, H, true), g = cv.getContext('2d');
      g.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), W, H), 0, 0);
      if (map.town) g.drawImage(G.TownArt.backdrop(map.town), 0, 0);
      return cv;
    });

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
