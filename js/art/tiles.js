// 地面：把整张地图预渲染成 4 帧（水面有动画），另有一层桥和码头的木板。
// 逐像素决定地形，并用噪声把格子的边界揉歪，岸线和小路才不会是一格一格的。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color;
  const Tl = (G.Tiles = {});
  const TILE = G.TILE;

  // 像素级地形分类
  const GRASS = 0, DIRT = 1, SAND = 2, SHALLOW = 3, DEEP = 4, FLOOR = 5, MAT = 6, FAR = 7, ICE = 8, HOT = 9, NONE = 15;      // 冻住的湖面、温泉在外镇；NONE 是地图外头
  const WATER = (1 << SHALLOW) | (1 << DEEP) | (1 << FAR) | (1 << HOT), LAND = 1023 & ~WATER;      // 一种地形占一位，好一次问清四邻有哪些

  // 平常的颜色
  const BASE = {
    grass: PAL.grass, dirt: PAL.dirt, sand: PAL.sand, shallow: PAL.shallow, deep: PAL.deep, far: PAL.far, foam: PAL.foam, wood: PAL.floorWood, stoneF: PAL.floorStone,
    earth: ['#ecd4a2', '#e2c48c', '#d2ae76', '#a8824f'], flowers: ['#fff8e8', '#ffd65a', '#f29aa6', '#c8b4f0'], tuft: '#3f7d3a', pebble: '#8f7355', shell: '#fff3dc',
    ice: ['#ffffff', '#d3ecf7', '#b4dcee', '#86b9d6'], hot: ['#d8f7ee', '#a6e2dc', '#7fcac8'], mid: C.mix(PAL.shallow[2], PAL.deep[0], 0.5), mid2: C.mix(PAL.deep[2], PAL.far[0], 0.5),
    more: 0.9, wave: null, bank: null,
  };
  // 四季的地面：没写的颜色照旧。speck 是散在草上的小点（花、落叶）；more 是草上点得多密。
  // 外镇的写在各镇自己的美术文件里，还有几样：wave 是风吹出来的波纹，bank 是水边的一圈青草；
  // parts 是哪几片地换一套颜色：[{ at: [从哪格起 x, y, 几格宽, 几格高], 要换的几样颜色 }]，没写的跟外头一样。
  const LOOKS = {
    spring: { flowers: ['#ffc4d4', '#fff8e8', '#ffd65a', '#f7a2bc'], more: 0.8 },
    summer: { grass: ['#84c653', '#68b045', '#52983e', '#3f7d38'], tuft: '#33702f' },
    autumn: { grass: ['#d3c860', '#c5bb55', '#b6ad4d', '#83823f'], tuft: '#958c3e', flowers: ['#e2602f', '#f0a03a', '#d2452c', '#f2c24a'], more: 0.72 },
    snow: {
      grass: ['#fbfdff', '#edf3f8', '#d9e4ee', '#b3c4d4'], tuft: '#a3b4c0', flowers: ['#ffffff', '#ffffff', '#e2483a', '#ffffff'], more: 0.95,
      dirt: ['#eee6dc', '#dccfc0', '#c4b19c', '#9f8a78'], sand: ['#f6f1e2', '#ebe2cc', '#d8cbb0', '#bfae92'], pebble: '#9c8f86',
      shallow: ['#a4dde6', '#80c4d6', '#62a9c6'],
    },
  };
  const four = new Uint8ClampedArray(4), whole = new Uint32Array(four.buffer);
  /** 颜色写成一个整数，一个点一次写完。 */
  const ink = (hex) => { four.set(C.hex2rgb(hex)); four[3] = 255; return whole[0]; };
  function palette(look) {
    const q = Object.assign({}, BASE, typeof look === 'string' ? LOOKS[look] : look);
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
  const COAST = 38;                              // 村子从第几行起是远海

  /**
   * 铺地面的料先备好：哪一格是什么地形、用哪套颜色。look 是哪个季节的样子，见 G.Year.look；外镇给的是它自己那套颜色。
   * 返回 (tx, ty, tw, th) => 从那一格起那么多格的地面 { frames: [4 张画布], deck: 画布 }。一块一块铺的，跟一整张铺的一个点都不差。
   */
  Tl.plan = (map, look) => {
    const { parts: some = [], ...base } = typeof look === 'string' ? {} : look, all = palette(typeof look === 'string' ? look : base);
    const parts = some.map(({ at, ...own }) => ({ at: at.map((v) => v * TILE), P: palette(Object.assign({}, base, own)) }));
    const paint = (x, y) => { for (const { at: [l, t, w, h], P } of parts) if (x >= l && y >= t && x < l + w && y < t + h) return P; return all; };
    const rest = map.restaurant, stage = rest.stage, SEA = map.town ? Infinity : COAST;
    const inRest = (tx, ty) => tx >= rest.ox && tx < rest.ox + rest.w && ty >= rest.oy && ty < rest.oy + rest.h;
    // 每一格是哪种地形。四周都一样的整格就是它（even）；离哪条边都远的不用看四邻（calm）
    const kind = map.terrain.map((t, i) => (stage === 'A' && inRest(i % map.w, (i / map.w) | 0) ? MAT : map.town && map.slick[i] ? ICE : map.town && map.hot[i] ? HOT : t));
    const beside = (k, fn) => { const tx = k % map.w, ty = (k / map.w) | 0; return AROUND.every(([x, y]) => { x += tx; y += ty; return x < 0 || y < 0 || x >= map.w || y >= map.h || fn(y * map.w + x); }); };
    const even = kind.map((own, k) => own === FLOOR || own === MAT || (!(own === DEEP && ((k / map.w) | 0) === SEA - 1) && beside(k, (i) => kind[i] === own || kind[i] === FLOOR || kind[i] === MAT)));
    const calm = even.map((e, k) => e && beside(k, (i) => even[i] && kind[i] === kind[k]));
    const dx7 = noise(7, 0), dy7 = noise(7, 61), shag = noise(11, 19);
    const grass = noise(26, 7), dirt = noise(18, 23), sand = noise(22, 41), ice = noise(21, 31), glint = noise(26, 5), crack = noise(17, 88), earth = noise(20, 77), dune = noise(30, 13);

    return (tx0, ty0, tw, th) => {
      const X0 = tx0 * TILE, Y0 = ty0 * TILE, w = tw * TILE, tall = th * TILE;

      // ---- 1. 每个像素属于哪种地形，四边多认一格（岸边要看出去十来个像素）。挨着别样的才拿噪声把边界揉歪 ----
      const cw = (tw + 2) * TILE, zero = (Y0 - TILE) * cw + X0 - TILE, cls = new Uint8Array(cw * (th + 2) * TILE).fill(NONE);      // (x, y) 是第 y * cw + x - zero 个
      for (let ty = Math.max(0, ty0 - 1); ty < Math.min(map.h, ty0 + th + 1); ty++) for (let tx = Math.max(0, tx0 - 1); tx < Math.min(map.w, tx0 + tw + 1); tx++) {
        const k = ty * map.w + tx, own = kind[k], x0 = tx * TILE, y0 = ty * TILE, flat = own === DEEP && ty >= SEA ? FAR : own;
        for (let y = y0; y < y0 + TILE; y++) {
          const i = y * cw - zero;
          if (even[k]) { cls.fill(flat, i + x0, i + x0 + TILE); continue; }
          for (let x = x0; x < x0 + TILE; x++) {
            const dy = (dy7(x, y) - 0.5) * 6, wx = G.clamp(Math.floor((x + (dx7(x, y) - 0.5) * 6) / TILE), 0, map.w - 1), wy = G.clamp(Math.floor((y + dy) / TILE), 0, map.h - 1);
            let c = kind[wy * map.w + wx];
            if (c === FLOOR || c === MAT) c = own;
            cls[i + x] = c === DEEP && y + dy >= SEA * TILE - 3 ? FAR : c;
          }
        }
      }
      const at = (x, y) => cls[y * cw + x - zero], bit = (x, y) => 1 << cls[y * cw + x - zero];
      /** 上下左右各隔 r 个像素，有哪几种地形。 */
      const near = (x, y, r) => bit(x - r, y) | bit(x + r, y) | bit(x, y - r) | bit(x, y + r);
      /** 泉水边上长草的那一圈，宽宽窄窄。 */
      const green = (x, y) => { const r = 3 + Math.floor(shag(x, y) * 11); for (let q = 2; q <= r; q += 2) if (near(x, y, q) & WATER) return true; return false; };

      // ---- 2. 底色（四帧共用）。水里顺手记下哪些点挨着岸 ----
      const base = new Uint32Array(w * tall), foam = [], shoal = [], tint = { [SHALLOW]: all.shallow, [DEEP]: all.deep, [FAR]: all.far, [HOT]: all.hot };
      let wet = false, P = all;
      for (let y = Y0, i = 0; y < Y0 + tall; y++) for (let x = X0, j = y * cw + X0 - zero; x < X0 + w; x++, i++, j++) {
        if (parts.length) P = paint(x, y);
        const c = cls[j], h = G.hash2(x, y), one = calm[(y >> 4) * map.w + (x >> 4)] ? 0 : near(x, y, 1), two = one && near(x, y, 2);
        let col;
        if ((1 << c) & WATER) {
          wet = true;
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
      const only = (x, y, c, col) => { if (at(x, y) === c && !(near(x, y, 2) & WATER)) base[(y - Y0) * w + x - X0] = col; };      // 一样都不出自己那一格
      for (let ty = ty0; ty < ty0 + th; ty++) for (let tx = tx0; tx < tx0 + tw; tx++) {
        P = paint(tx * TILE, ty * TILE);
        const h1 = G.hash2(tx * 3 + 1, ty * 5 + 2), h2 = G.hash2(tx * 7 + 3, ty * 11 + 5), h3 = G.hash2(tx * 13 + 7, ty * 17 + 9);
        const x = tx * TILE + 2 + Math.floor(h2 * 12), y = ty * TILE + 3 + Math.floor(h3 * 11), c = at(x, y), dots = (col, ...list) => { for (const [dx, dy] of list) only(x + dx, y + dy, c, col); };
        if (c === GRASS && h1 < 0.55) dots(P.tuft, [0, 0], [-1, -1], [1, -1]);
        else if (c === GRASS && h1 > P.more) { dots(P.flowers[Math.floor(h2 * 4)], [0, 0], [1, 0], [0, 1], [1, 1]); dots(P.tuft, [0, 2]); }
        else if (c === DIRT && h1 < 0.3) { dots(P.pebble, [0, 0], [1, 0]); dots(P.dirt[0], [0, -1]); }
        else if (c === SAND && h1 < 0.14) { dots(P.shell, [0, 0], [1, 0]); dots(P.sand[3], [0, 1], [1, 1]); }
        else if (c === SAND && h1 > 0.8) dots(P.sand[2], [0, 0], [2, 1]);
      }

      // ---- 4. 水面：波纹和岸边的浪花一帧一个样；没有水的，四帧用同一张 ----
      const far = map.town && G.TownArt.backdrop(map, X0, Y0, w, tall), hx = (i) => X0 + (i % w), hy = (i) => Y0 + ((i / w) | 0);
      const frame = (f) => {
        const buf = base.slice();
        for (let y = Y0 + G.wrap(2 - Y0, 3); y < Y0 + tall; y += 3) {      // 每六行两道波纹：上面一道亮，下面一道暗
          const row = (y / 6) | 0, high = y % 6 === 2, step = ((G.hash2(row, 7) * 64) | 0) + f * 3, off = high ? step : step * 2 + 13, gap = high ? 26 : 34;
          for (let x = X0, i = (y - Y0) * w, j = y * cw + X0 - zero; x < X0 + w; x++, i++, j++) {
            const u = x + off;
            if ((1 << cls[j]) & WATER && u % gap < (high ? 6 : 5) && G.hash2((u / gap) | 0, high ? row : row + 99) < (high ? 0.55 : 0.4)) buf[i] = tint[cls[j]][high ? 0 : 2];
          }
        }
        const own = (i) => tint[at(hx(i), hy(i))][0];
        for (const i of foam) buf[i] = (G.hash2(hx(i) >> 1, hy(i) >> 1) + f * 0.25) % 1 < 0.6 ? all.foam : own(i);
        for (const i of shoal) if (((hx(i) >> 2) + (hy(i) >> 2) + f) % 4) buf[i] = own(i);
        const cv = Px.make(w, tall, true), g = cv.getContext('2d');
        g.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), w, tall), 0, 0);
        if (far) g.drawImage(far, 0, 0);
        return cv;
      };
      const still = wet ? null : frame(0);
      return { frames: [0, 1, 2, 3].map((f) => still || frame(f)), deck: Tl.deck(map, tx0, ty0, tw, th) };
    };
  };
  /** 一整张地图的地面，村子用。 */
  Tl.build = (map, look) => Object.assign(Tl.plan(map, look)(0, 0, map.w, map.h), { stage: map.restaurant.stage, pier: map.pier.level, look: look || '' });

  /** 桥和码头的木板层（画在鱼的上面、人的下面），从 (tx0, ty0) 起 tw × th 格的那一块；那儿没有板是 null。 */
  Tl.deck = (map, tx0, ty0, tw, th) => {
    const pk = PAL.plank;
    const is = (tx, ty, v) => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && map.deck[ty * map.w + tx] === v;
    let b = null;
    for (let ty = Math.max(0, ty0 - 1); ty < Math.min(map.h, ty0 + th + 1); ty++) {      // 板边、桩子会画出格一点，多看一圈
      for (let tx = Math.max(0, tx0 - 1); tx < Math.min(map.w, tx0 + tw + 1); tx++) {
        const d = map.deck[ty * map.w + tx];
        if (!d || d === G.TownMap.ARCH) continue;             // 石桥各处自己画
        b = b || Px.window(tx0 * TILE, ty0 * TILE, tw * TILE, th * TILE, true);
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
    return b && b.c;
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
