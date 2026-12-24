// 枫桥的画（二）：青石板、驳岸、两座拱桥、桥洞和倒影、船、夜里水上的灯、明信片、声音。镇子在 art/maple.js，荷塘、寺、鸭子在 art/maplepond.js。
// 水面比街低 16 像素：桥朝南那一面的脚在 y=256 的水里，桥洞是半个圆，倒影是另外半个。脚下抬多高照 places/maple.js 的 rise。
(function (G) {
  'use strict';

  const ID = 'maple', Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, A = G.TownArt, M = G.MapleArt, { hash2, clamp } = G;
  const { bough, tint, STONE, SLATE, WOOD, WOODD, WOODL, PALE, RED } = M.kit, { lit, dim, mix } = C, { lamp } = M;
  const memo = Px.memo(), { out } = Px, each = (list, fn) => list.forEach((q) => fn(...q));
  const { map: MAP } = G.TOWNS[ID], ROWS = MAP.rows, cell = (x, y) => (ROWS[y] || '')[x] || '^', wet = (c) => 'wob~'.includes(c);
  const R = G.Render;

  // ---------- 地上 ----------
  /** 一格青石板：一行一行错着缝，一块一个深浅；q 是 [亮, 本, 暗, 缝]。 */
  function flags(b, x, y, q) {
    for (let r = 0; r < 2; r++) {
      const row = y * 2 + r, py = row * 8, off = (row % 2) * 9 + Math.floor(hash2(row, 7) * 6), x1 = x * 16 + 16;
      for (let px = x * 16; px < x1;) {
        const i = Math.floor((px - off) / 16), to = Math.min(x1, i * 16 + off + 16), n = hash2(i, row), c = n < 0.24 ? q[0] : n < 0.8 ? q[1] : mix(q[1], q[2], 0.45);
        b.r(px, py, to - px, 8, c).r(px, py, to - px, 1, lit(c, 0.28)).r(px, py + 7, to - px, 1, mix(q[2], q[3], 0.4));
        if (to === i * 16 + off + 16) b.r(to - 1, py, 1, 8, mix(q[2], q[3], 0.4));
        if (n > 0.9) b.r(px + 3, py + 3, 3, 1, q[2]).r(px + 5, py + 4, 2, 1, q[2]);
        if (hash2(row, i + 9) < 0.09) b.r(px + 2, py + 6, 3, 1, '#8fa878').p(px + 3, py + 5, '#a4ba88');      // 缝里的青苔
        px = to;
      }
    }
  }
  const pond = (x, y) => x >= 46 && y >= 19;                      // 荷塘是土岸，别处都是石头驳岸
  /** 水边：北岸看得见一截石墙，东西两岸和南岸是一道压顶的条石。 */
  function quay(b, x, y, snowy) {
    const px = x * 16, py = y * 16, land = (u, v) => !wet(cell(x + u, y + v)) && cell(x + u, y + v) !== '^', [h, m, d, k] = STONE, top = snowy ? '#f4f8fb' : h;
    const over = (u, v) => (cell(x + u, y + v) === ':' ? 0 : 3);      // 底下铺的岸线是毛的，土地那边多盖几个像素
    if (cell(x, y) === 'b' && y > 20) { if (land(0, 1)) b.r(px, py + 14, 16, 6, d).r(px, py + 17, 16, 1, top); return; }      // 小石桥的桥墩
    if (pond(x, y) || '~b'.includes(cell(x, y)) || (y > 34 && x < 17)) return;
    if (land(0, -1) && !(y === 6 && x > 25) && !(y === 20 && x < 20)) {      // 街后头那条水道、码头的石阶底下不砌墙
      b.r(px, py - over(0, -1) * 2, 16, 11 + over(0, -1) * 2, d).r(px, py - over(0, -1) * 2, 16, 2 + over(0, -1) * 2, top).r(px, py + 2, 16, 1, m).r(px, py + 6, 16, 1, k).r(px, py + 10, 16, 1, '#5b7468');
      for (const [i, r] of [[(x * 5) % 9, 3], [(x * 7 + 4) % 11, 7]]) b.r(px + i, py + r, 1, 3, k).r(px + (i + 9) % 16, py + r, 1, 3, k).r(px + (i + 3) % 14, py + r, 4, 1, m);
      if (hash2(x, y) < 0.4) b.r(px + 4, py + 7, 4, 2, '#7f9a72').p(px + 6, py + 9, '#7f9a72');
      b.r(px, py + 11, 16, 1, 'rgba(230,248,240,.55)').r(px, py + 12, 16, 3, 'rgba(20,48,60,.22)');
    }
    if (land(0, 1)) b.r(px, py + 13, 16, 3 + over(0, 1), m).r(px, py + 13, 16, 1, top).r(px, py + 12, 16, 1, 'rgba(230,248,240,.4)').r(px + (x * 7) % 13, py + 14, 1, 2, d);
    if (land(-1, 0)) b.r(px - over(-1, 0), py, 4 + over(-1, 0), 16, m).r(px - over(-1, 0), py, 2 + over(-1, 0), 16, top).r(px + 3, py, 1, 16, d).r(px, py + (y * 5) % 12, 4, 1, d).r(px + 4, py, 2, 16, 'rgba(20,48,60,.22)');
    if (land(1, 0)) b.r(px + 12, py, 4 + over(1, 0), 16, m).r(px + 12, py, 1, 16, 'rgba(230,248,240,.4)').r(px + 13, py, 3 + over(1, 0), 16, top).r(px + 15 + over(1, 0), py, 1, 16, m).r(px + 13, py + (y * 5 + 6) % 12, 3, 1, d);
  }
  /** 河埠头：石级一级一级下到水里，淘米、洗衣、上船都在这儿。 */
  function stairs(b, x, y) {
    for (let i = 0; i < 4; i++) b.r(x + i, y + i * 4, 30 - i * 2, 4, STONE[i > 2 ? 2 : i ? 1 : 0]).r(x + i, y + i * 4, 30 - i * 2, 1, lit(STONE[0], 0.25)).r(x + i, y + i * 4 + 3, 30 - i * 2, 1, STONE[3]);
    b.r(x - 2, y - 1, 3, 16, STONE[1]).r(x - 2, y - 1, 1, 16, STONE[0]).r(x + 29, y - 1, 3, 16, STONE[2]).r(x + 1, y + 16, 28, 1, 'rgba(230,248,240,.6)');
  }
  /** 竹篱笆：一根一根竖着，横里绑两道。 */
  function fence(b, x, y, n, seed) {
    for (let i = 0; i < n; i += 4) { const h = 12 + Math.floor(hash2(x + i, seed) * 3); b.r(x + i, y + 15 - h, 2, h, '#a4b45c').r(x + i, y + 15 - h, 1, h, '#d2dc8c').p(x + i, y + 14 - h, '#f0f0b8').p(x + i, y + 9, '#7a8a44'); }
    b.r(x, y + 5, n, 1, '#8c7440').r(x, y + 6, n, 1, '#c8b070').r(x, y + 11, n, 1, '#8c7440').r(x, y + 15, n, 1, 'rgba(40,40,30,.25)');
  }
  /** 一丛竹子。 */
  function canes(b, x, y, h, seed, look) {
    for (let i = 0; i < 5; i++) { const px = x + i * 4 + Math.floor(hash2(i, seed) * 3), n = h - Math.floor(hash2(seed, i) * 9); b.r(px, y - n, 2, n, i % 2 ? '#5f9a50' : '#7fb060').r(px, y - n, 1, n, '#a4cc7c'); for (let k = 5; k < n; k += 6) b.r(px, y - k, 2, 1, '#43763e'); }
    for (let i = 0; i < h * 0.7; i++) { const px = x - 3 + hash2(i, seed + 3) * 24, py = y - h - 3 + Math.pow(hash2(seed + 5, i), 1.5) * h; b.r(px, py, 4, 1, ['#3f7a42', '#5f9a4a', '#86bc5c'][i % 3]).p(px + (i % 2 ? 4 : -1), py + 1, '#3f7a42'); if (look === 'snow' && i % 4 === 0) b.r(px, py - 1, 4, 1, '#ffffff'); }
  }
  /** 走不上去的那些格子：寺的边墙、竹篱、堤上的树丛、屋后的竹子。 */
  function solid(b, x, y, look, dirt) {
    const q = tint(look), px = x * 16, py = y * 16, s = x * 7 + y * 13;
    if (y > 4 && y < 19 && x < 42) return flags(b, x, y, dirt);                                      // 房子底下、桥头两边，跟街上一样铺着
    if (y === 4 && x < 18) return bough(b, px + 8, py + 6, 11 + (s % 3), s % 3 ? q.wood : q.tree, s);
    if (y < 6 && x > 42) return canes(b, px, py + 16, 24 + (s % 7), s, look);
    if ((x === 44 && y < 13) || (x === 70 && y < 12)) {                                             // 寺的边墙，从上头看
      b.r(px + 3, py, 10, 16, '#d8a43c').r(px + 3, py, 3, 16, '#f0c868').r(px + 1, py, 13, 16, SLATE[1]); for (let i = 0; i < 16; i += 4) b.r(px + 1, py + i, 13, 1, SLATE[3]).r(px + 1, py + i + 3, 13, 1, SLATE[0]);
      return b.r(px + 6, py, 3, 16, look === 'snow' ? '#f6fafc' : SLATE[3]).r(px + 6, py, 1, 16, look === 'snow' ? '#fff' : SLATE[4]).r(px + 14, py, 2, 16, 'rgba(30,24,50,.2)');
    }
    if (x === 45 && y < 13) return bough(b, px + 9, py + 9, 7 + (s % 3), q.wood, s);
    if (y === 24 || y === 17 || y === 25 || y === 29) return fence(b, px, py, 16, y);
    if (x === 1 || x === 10) { fence(b, px + (x === 1 ? 6 : 4), py, 6, y); return b; }
    if (x === 17 || x === 25 || x === 44) {                                                         // 河堤：条石上长着草，隔几步一丛矮树
      if (s % 3) for (let i = 0; i < 5; i++) b.r(px + 3 + i * 2, py + 12 - (hash2(i, s) * 5), 1, 4, q.wood[1 + i % 2]); else bough(b, px + 8, py + 8, 7, q.wood, s);
    }
    return b;
  }
  /** 秋天地上的红叶：枫树底下厚一点。 */
  const FALL = ['#e2502f', '#f08a34', '#c8382a', '#f2b84a'];
  function fallen(b) {
    for (const [cx, cy, n] of [[47.5, 9, 46], [68.5, 11, 40], [46.5, 17, 34], [53.5, 17, 40], [59.5, 17, 40], [66.5, 17, 36], [57, 10, 40]]) for (let i = 0; i < n; i++) {
      const a = hash2(i, cx) * 6.28, r = Math.sqrt(hash2(cy, i)) * 46, x = Math.round(cx * 16 + Math.cos(a) * r), y = Math.round(cy * 16 + Math.sin(a) * r * 0.6);
      if (x < b.x - 3 || y < b.y - 2 || x > b.x + b.w || y > b.y + b.h || '#^o'.includes(cell(x >> 4, y >> 4))) continue;
      b.r(x, y, 2, 1, FALL[i % 4]).p(x + (i % 2), y + 1, FALL[(i + 2) % 4]);
    }
  }
  function land(b, W, H, map, look) {
    const g = A.ground(ID, look).dirt, snowy = look === 'snow', x0 = b.x >> 4, y0 = b.y >> 4, x1 = (b.x + b.w - 1) >> 4, y1 = (b.y + b.h - 1) >> 4;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = cell(x, y); if (c === ':') flags(b, x, y, g); else if (wet(c)) quay(b, x, y, snowy); }
    each([[18, 19], [30, 22], [38, 22]], (x, y) => stairs(b, x * 16 + 1, y * 16));
    for (let y = y0 - 1; y <= y1 + 2; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (cell(x, y) === '#') solid(b, x, y, look, g);
    if (look === 'autumn') fallen(b);
  }

  // ---------- 拱桥 ----------
  const LOW = 256, RAIL = 8;                                       // 桥脚下的水面在哪一行；栏杆多高
  const HUMP = [{ x: 256, w: 176, mid: 344, flat: 16, h: 34, rx: 40, ry: 39, from: 288, to: 400, lamps: [312, 376] }, { x: 640, w: 96, mid: 688, flat: 8, h: 13, rx: 15, ry: 21, from: 672, to: 704, lamps: [] }];
  const lift = (x) => MAP.rise(x + 0.5, 224), snowTop = (look, c) => (look === 'snow' ? '#ffffff' : c);
  const hole = (q, x, y) => ((x + 0.5 - q.mid) / q.rx) ** 2 + ((y + 0.5 - LOW) / q.ry) ** 2 < 1;
  /** 一道石栏：望柱、栏板、压顶。o 画在 (x, 顶) 起的一列。 */
  function rail(b, q, x, top, look) {
    const k = (Math.abs(x + 0.5 - q.mid) + 1.5) % 16, post = k < 3;
    if (post) b.r(x, top - 3, 1, RAIL + 3, k < 1 ? STONE[1] : STONE[0]).p(x, top - 4, snowTop(look, STONE[0]));
    else b.r(x, top, 1, RAIL, STONE[1]).p(x, top, snowTop(look, lit(STONE[0], 0.35))).p(x, top + 1, snowTop(look, STONE[0])).r(x, top + 3, 1, 3, k > 5 && k < 14 ? STONE[2] : STONE[1]).p(x, top + 7, STONE[2]);
    b.p(x, post ? top - 5 : top - 1, PAL.line);
  }
  /** 桥面，连着北边那道栏杆。桥洞上头是空的：底下的水、底下的船都看得见。 */
  const arch = (v, look) => memo(`arch:${v}:${look}`, () => {
    const q = HUMP[v], x0 = q.x - 1, y0 = 208 - q.h - RAIL - 22, b = Px.brush(q.w + 2, 241 - y0), snowy = look === 'snow';
    b.g.translate(-x0, -y0);
    for (let x = q.x; x < q.x + q.w; x++) {
      const r = Math.round(lift(x)), d = x + 0.5 - q.mid, far = Math.abs(d) - q.flat, i = far > 0 ? Math.floor(far / 6) : -1, edge = far > 0 && Math.floor(far) % 6 === 0, west = d < 0;
      const base = far < 0 ? STONE[0] : west ? mix(STONE[0], STONE[1], 0.3 + 0.4 * hash2(i, 3 + v)) : mix(STONE[1], STONE[2], 0.1 + 0.4 * hash2(i, 5 + v)), top = 208 - r;
      for (let k = 0; k < 32; k++) {
        const seam = far > 0 ? (k + (i % 2) * 5) % 11 === 10 : false, worn = k > 9 && k < 23;
        let c = snowy ? mix(base, '#ffffff', worn ? 0.35 : 0.72) : worn ? lit(base, 0.16) : base;
        if (edge) c = west ? dim(c, 0.2) : dim(c, 0.26); else if (far > 0 && Math.floor(far) % 6 === (west ? 5 : 1)) c = lit(c, 0.3); else if (seam) c = dim(c, 0.13);
        b.p(x, top + k, c);
      }
      b.p(x, top + 31, STONE[3]);
      rail(b, q, x, top - RAIL, look);
      b.r(x, top, 1, 2, dim(base, 0.22));                          // 栏杆脚下一道影子
    }
    if (!v) {                                                      // 桥心：磨亮的一块方石，刻着一朵莲
      const y = 208 - q.h; b.r(330, y + 5, 28, 22, STONE[1]).r(331, y + 6, 26, 20, lit(STONE[0], snowy ? 0.7 : 0.3)).r(331, y + 25, 26, 1, STONE[1]).r(356, y + 6, 1, 20, STONE[1]);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.ell(344 + Math.cos(a) * 6.5, y + 16 + Math.sin(a) * 5, 2.6, 2.2, STONE[1]).ell(344 + Math.cos(a) * 6.2, y + 15.6 + Math.sin(a) * 4.8, 1.6, 1.3, lit(STONE[0], 0.5)); }
      b.ell(344, y + 16, 3, 2.4, STONE[1]).ell(344, y + 15.6, 2, 1.6, lit(STONE[0], 0.6));
    }
    for (const x of q.lamps) { const y = 208 - Math.round(lift(x)) - RAIL; b.r(x, y - 15, 2, 14, WOODD).r(x, y - 15, 1, 14, WOOD).r(x - 5, y - 16, 7, 1, WOODD); lamp(b, x - 5, y - 9, 3); if (snowy) b.r(x - 5, y - 17, 7, 1, '#fff'); }
    return b.c;
  });
  // 匾上的字，一个十列九行：桥上刻「枫桥」，山门是「寺」，大殿挂「平安」
  const HAN = {
    枫: ['.#..#####.', '.#..#...#.', '###.##.##.', '.#..##.##.', '##..#.#.#.', '.##.##.##.', '.#..#...#.', '.#..#...##', '.#.#.....#'],
    桥: ['.#....###.', '.#..###...', '###...#...', '.#.#######', '##...#.#..', '.##.#...#.', '.#.#.#.#.#', '.#...#.#..', '.#..#..#..'],
    寺: ['....#.....', '.#######..', '....#.....', '#########.', '......#...', '.#######..', '..#...#...', '...#..#...', '.....##...'],
    平: ['.#######..', '....#.....', '.#..#..#..', '..#.#.#...', '#########.', '....#.....', '....#.....', '....#.....', '....#.....'],
    安: ['....#.....', '#########.', '#...#...#.', '....#.....', '#########.', '...#..#...', '...#..#...', '....##....', '..##..##..'],
  };
  const sign = (b, word, x, y, gap, col) => [...word].forEach((ch, i) => HAN[ch].forEach((row, r) => [...row].forEach((c, k) => { if (c === '#') b.p(x + i * gap + k, y + r, col); })));
  /** 朝南的那一面：石块、拱圈、桥名，爬着藤；桥洞是空的。 */
  const face = (v, look) => memo(`face:${v}:${look}`, () => {
    const q = HUMP[v], x0 = q.x - 1, y0 = 240 - q.h - RAIL - 6, b = Px.brush(q.w + 2, LOW + 1 - y0), t = tint(look).tree;
    b.g.translate(-x0, -y0);
    for (let x = q.x; x < q.x + q.w; x++) {
      const top = 240 - Math.round(lift(x)), foot = x >= q.from && x < q.to ? LOW : v ? 241 : 246;
      for (let y = top; y < foot; y++) {
        if (hole(q, x, y)) continue;
        const dx = (x + 0.5 - q.mid) / (q.rx + 6), dy = (y + 0.5 - LOW) / (q.ry + 6), ring = dx * dx + dy * dy < 1, row = Math.floor((y - 200) / 7), col = Math.floor((x + (row % 2) * 7) / 14), n = hash2(col, row + 31 * v);
        let c = mix(STONE[1], STONE[2], 0.2 + n * 0.7);
        if ((y - 200) % 7 === 6 || (x + (row % 2) * 7) % 14 === 13) c = STONE[3]; else if ((y - 200) % 7 === 0) c = lit(c, 0.16);
        if (ring) { const a = Math.atan2(-dy, dx) * (v ? 7 : 11); c = Math.abs(a - Math.round(a)) < 0.07 ? STONE[2] : mix(STONE[0], '#ffffff', 0.18 + 0.16 * hash2(Math.floor(a + 0.5), v)); if (hole(q, x, y + 1) || hole(q, x + 1, y) || hole(q, x - 1, y)) c = STONE[2]; }
        if (y < top + 2) c = snowTop(look, lit(STONE[0], 0.2)); else if (y === top + 2) c = STONE[3];
        if (foot === LOW && y > LOW - 5 && hash2(x, y) < 0.3 + (y - LOW + 5) * 0.14) c = y > LOW - 3 ? '#56705c' : '#7a9470';      // 水边的青苔
        b.p(x, y, c);
      }
      rail(b, q, x, top - RAIL, look);
    }
    const leaf = (x, y, r, k) => bough(b, x, y, r, t, k);
    if (!v) {
      b.r(330, 207, 28, 13, STONE[0]).r(331, 208, 26, 11, '#3f4452'); sign(b, '枫桥', 333, 209, 12, '#f8ecc4');
      each([[266, 247, 9, 1], [280, 250, 7, 2], [259, 252, 6, 3], [410, 249, 8, 4], [424, 246, 9, 5], [430, 252, 5, 6]], leaf);
      for (const [x, y, n] of [[292, 232, 13], [297, 229, 20], [303, 226, 9], [386, 227, 17], [391, 231, 11], [397, 233, 15]]) for (let i = 0; i < n; i++) { const px = x + Math.round(Math.sin(i * 0.7 + x)); b.p(px, y + i, t[0]); if (i % 2) b.r(px - (i % 4 ? 1 : 0), y + i, 2, 1, t[1 + (i % 3 ? 0 : 1)]); }      // 垂下来的藤
    } else each([[644, 238, 5, 7], [732, 238, 5, 8]], leaf);
    return b.c;
  });
  /** 南北向的小石桥：三块长条石并着，两边一道矮栏。 */
  const slab = (look) => memo('slab:' + look, () => {
    const b = Px.brush(34, 46), snowy = look === 'snow', y = (k) => Math.round(k + 12 - 6 * Math.sin(Math.PI * k / 32));
    for (let k = 0; k < 32; k++) { const t = y(k), n = y(k + 1) - t || 1; for (let i = 0; i < 3; i++) { const c = mix(STONE[0], k < 16 ? '#ffffff' : STONE[1], (snowy ? 0.6 : 0.1) + 0.2 * hash2(i, 9)); b.r(3 + i * 9, t, 9, n, k % 16 === 15 ? STONE[2] : c).r(11 + i * 9, t, 1, n, STONE[2]); } }
    b.r(3, 43, 28, 2, STONE[2]).r(3, 44, 28, 1, STONE[3]);
    for (const x of [1, 29]) { for (let k = 0; k < 32; k++) { const t = y(k); b.r(x, t - 5, 4, 6, STONE[1]).r(x, t - 5, 4, 1, snowy ? '#fff' : lit(STONE[0], 0.3)).r(x + 3, t - 4, 1, 5, STONE[2]); } for (const k of [0, 15, 30]) { const t = y(k); b.r(x - 1, t - 8, 6, 9, STONE[1]).r(x - 1, t - 8, 6, 2, snowy ? '#fff' : STONE[0]).r(x + 4, t - 6, 1, 7, STONE[3]).r(x - 1, t + 1, 6, 1, STONE[3]); } }
    return b.c;
  });

  // ---------- 倒影 ----------
  const FRAMES = 8, DROP = 54;
  /** 一张图倒过来、一行一行左右晃开，八帧。top 是从图底往上取多少行，a 多浓，cut 是哪一块不要（那儿是石头，不是水）。 */
  function ripple(key, c, x, w, top, a, tone, cut) {
    return memo('ripple:' + key, () => Array.from({ length: FRAMES }, (_, f) => {
      const b = Px.brush(w, top);
      for (let j = 0; j < top; j++) {
        const s = Math.round(Math.sin(j * 0.52 + f * Math.PI * 2 / FRAMES) * (0.4 + j * 0.05) + Math.sin(j * 0.23 - f * Math.PI * 2 / FRAMES) * j * 0.02);
        b.g.globalAlpha = a * (1 - 0.55 * j / top) * (j % 5 === 4 ? 0.7 : 1);
        b.g.drawImage(c, x, c.height - 1 - j - 1, w, 1, s, j, w, 1);
      }
      b.g.globalAlpha = 1; if (cut) b.clear(...cut);
      if (tone) { b.g.globalCompositeOperation = 'source-atop'; b.r(0, 0, w, top, tone); b.g.globalCompositeOperation = 'source-over'; }
      return b.c;
    }));
  }
  /** 桥的倒影，矮桥、高桥各一套。 */
  const mirror = (v, look, all) => { const q = HUMP[v], c = face(v, look); return ripple(`face:${v}:${look}:${!!all}`, c, q.from - q.x + 1, q.to - q.from, Math.min(DROP, c.height - 2), 0.62, 'rgba(24,64,78,.28)', v || all ? null : [0, 30, 36, 40]); };
  const beat = (time, k = 0) => Math.floor(time * 5 + k) % FRAMES;
  /** 桥洞里头的暗，水面上那半截。 */
  const vault = (v) => memo('vault:' + v, () => {
    const q = HUMP[v], w = q.rx * 2 + 2, b = Px.brush(w, q.ry + 26);
    for (let y = 0; y < q.ry + 26; y++) for (let x = 0; x < w; x++) { const X = q.mid - q.rx - 1 + x, Y = LOW - q.ry + y; if (y < q.ry ? hole(q, X, Y) : Math.abs(X - q.mid) < q.rx * (1 - (y - q.ry) / 60)) b.p(x, y, `rgba(12,34,48,${(y < q.ry ? 0.62 - 0.3 * y / q.ry : 0.3 * (1 - (y - q.ry) / 26)).toFixed(2)})`); }
    return b.c;
  });

  // ---------- 船 ----------
  /** 乌篷：一张弯弯的篾篷，一道一道的。 */
  function hood(b, x, y, w, h) { for (let i = 0; i < w; i++) { const k = (i - (w - 1) / 2) / (w / 2), t = Math.round(h * Math.sqrt(Math.max(0, 1 - k * k))); b.r(x + i, y - t, 1, t, i % 5 === 4 ? '#2c2d36' : i > w * 0.7 ? '#3a3b46' : '#50525e').p(x + i, y - t, '#8c8e9a').p(x + i, y - t + 1, i % 5 === 4 ? '#3a3b46' : '#6c6e7a'); } b.r(x, y - 1, w, 1, '#24252c'); }
  function hull(b, y, w, bow, stern, h = 9) { for (let k = 0; k < h; k++) { const u = k / (h - 1), x0 = Math.round(bow * u * u), x1 = Math.round(w - stern * u * u); b.r(x0, y + k, x1 - x0, 1, k < 1 ? WOODL : k < 3 ? '#a8744c' : k < h - 3 ? WOOD : WOODD); } }
  /** 她划的小船：船头翘，挂一盏灯，手里一根竹篙。step 0–4，头朝左。 */
  const skiff = (step, way) => memo(`skiff:${step}:${way}`, () => {
    const lean = [0, 1, 3, 4, 2][step];
    if (way === 'side') {
      const b = Px.brush(48, 40);
      b.line(39 + lean, 3 + lean, 33 - lean, 33, '#c8b060').line(40 + lean, 3 + lean, 34 - lean, 33, '#8f7c3c');
      hull(b, 27, 46, 9, 6, 11); b.r(10, 28, 28, 3, '#5a3a30').r(0, 25, 4, 3, WOODL).r(0, 25, 4, 1, PALE).r(42, 26, 4, 2, PALE).r(17, 28, 10, 2, PALE).r(5, 32, 36, 1, lit(WOOD, 0.2));
      b.r(5, 14, 1, 13, WOODD).r(1, 14, 5, 1, WOODD); lamp(b, 2, 19, 3);
      return out(b);
    }
    const up = way === 'up', b = Px.brush(26, 42);
    b.line(22, 4 + lean, 21, 34 - lean, '#c8b060').line(23, 4 + lean, 22, 34 - lean, '#8f7c3c');
    b.ell(12, 24, 8.6, 16, WOODD).ell(12, 23.4, 8.2, 15.6, WOOD).ell(12, 23.4, 6.4, 13.4, '#5a3a30').r(5, 22, 14, 4, PALE).r(5, 25, 14, 1, WOODL).r(10, up ? 7 : 37, 4, 3, PALE);
    if (up) { b.r(12, 1, 1, 8, WOODD); lamp(b, 12, 7, 3); } else { b.r(12, 33, 1, 5, WOODD); lamp(b, 12, 36, 3); }
    return out(b);
  });
  /** 自家的船停着：左边、右边是岸就顺着岸竖着停，别处横着。 */
  const berth = (o) => { const wet = (dx) => G.Map.isWater(G.map, Math.round(o.x) + dx, Math.round(o.y)); return !wet(-1) ? 1 : !wet(1) ? -1 : 0; };
  const moored = (o) => { const d = berth(o); return memo('moored:' + d, () => { if (!d) return skiff(0, 'side'); const c = skiff(0, 'down'); return Px.brush(c.width + 12, c.height).put(c, d > 0 ? 12 : 0, 0).c; }); };
  /** 一条泊着的渔船：小乌篷，船头一只鱼篓，桅上一盏灯。v 换样子，side 船头朝哪边。 */
  const fisher = (v) => memo('fisher:' + v, () => {
    const b = Px.brush(38, 30);
    b.r(28, 2, 1, 18, WOODD).r(24, 2, 5, 1, WOODD); hull(b, 19, 36, 8, 6, 9); b.r(7, 20, 22, 2, '#5a3a30'); hood(b, 10, 20, 15, 9); b.r(14, 16, 8, 4, '#3a2a30');
    if (v % 2) b.ell(5, 18, 3, 2.4, '#c8a05c').r(3, 16, 5, 1, '#8f6a3c').p(5, 15, '#c8dce4'); else b.r(29, 17, 4, 3, '#b8c8b0').line(30, 16, 34, 9, WOOD);
    lamp(b, 24, 7, 3);
    return v % 3 === 1 ? Px.flipX(out(b)) : out(b);
  });
  /** 货船，从上头斜着看：船头朝着走的那边，舱里码着坛子和米，船尾一个戴斗笠的。 */
  const barge = (dir, f) => memo(`barge:${dir}:${f}`, () => {
    const b = Px.brush(32, 62), up = dir < 0, y = (k) => (up ? k : 62 - k), man = S.char({ skin: 2, hair: 1, style: 'short', shirtColor: '#5a7a9a', pants: 1, hat: 'straw' })[up ? 'up' : 'down'][f % 2 ? 1 : 0];
    for (let k = 2; k < 60; k++) { const u = k < 16 ? Math.sqrt((k - 2) / 14) : k > 52 ? 1 - (k - 52) / 26 : 1, h = Math.max(2, Math.round(13 * u)); b.r(16 - h, y(k), h * 2, 1, WOODD).r(16 - h + 1, y(k), h * 2 - 2, 1, WOODL).r(16 - h + 3, y(k), Math.max(0, h * 2 - 6), 1, '#6a4636'); }
    const box = (x, k, w, h, c) => { const t = up ? y(k) : y(k) - h; b.r(x, t, w, h, c).r(x, t, w, 2, lit(c, 0.35)).r(x, t + h - 2, w, 2, dim(c, 0.3)); };
    box(7, 14, 8, 9, '#e8dcc0'); box(16, 15, 8, 8, '#d8c8a0'); box(7, 25, 9, 8, '#e8dcc0');
    each([[19, 27], [21, 35], [11, 36]], (x, k) => { const t = y(k); b.ell(x, t, 3.6, 3.4, '#8a5238').ell(x - 1, t - 1.4, 1.6, 1.4, '#c88a5c').r(x - 2, t - 4, 4, 2, RED); });
    b.r(5, y(up ? 41 : 42), 22, 2, PALE);
    b.line(26, up ? 24 : 2, 24 + f, up ? 56 : 34, '#c8b060').g.drawImage(man, 8, up ? 34 : 0);
    return out(b);
  });
  /** 回村的船：一根系缆的石桩，桩上一盏灯，乌篷船靠在石阶边上。 */
  const ferry = (f) => memo('ferry:' + f, () => {
    const b = Px.brush(98, 42), bob = f;
    b.r(46, 17, 6, 24, STONE[1]).r(46, 17, 2, 24, STONE[0]).r(51, 17, 1, 24, STONE[3]).r(45, 15, 8, 3, STONE[0]).r(45, 18, 8, 1, STONE[2]).r(46, 27, 6, 3, '#d8c49a').r(46, 29, 6, 1, '#a88f64').line(51, 28, 60, 31 + bob, '#d8c49a').r(48, 4, 1, 11, WOODD).r(43, 4, 6, 1, WOODD); lamp(b, 43, 9, 3);
    b.g.translate(57, bob); hull(b, 28, 40, 9, 7, 11); b.r(8, 29, 26, 2, '#5a3a30'); hood(b, 11, 29, 20, 13); b.r(14, 24, 4, 5, '#2a2a32').r(3, 26, 5, 3, WOODL).r(35, 14, 1, 14, WOODD).r(35, 14, 4, 1, WOODD); lamp(b, 38, 19, 2.6);
    b.g.translate(-57, -bob);
    return out(b);
  });

  // ---------- 夜里 ----------
  const HOT = '255,206,120', RIPE = '255,150,80', MOON = '255,246,212', glim = Px.halo([[0, HOT, 0.6], [0.3, RIPE, 0.3], [1, RIPE, 0]], 2);
  let shiver = 0;                                                  // 刚敲过钟，河上的灯晃得厉害；几秒里慢慢静下来
  let rung = -99;
  M.ring = () => { rung = R.time; };
  // 水上的亮光盖在最外头一层画，碰上船、石阶、坐船的人要断开：hides 是这些占着的地方 [左, 顶, 右, 底]，一帧数一回
  let hides = [];
  function blocks() {
    const list = [[286, 262, 322, 322]], p = G.player;
    for (const o of G.map.objects) {
      const x = o.x * 16, y = o.y * 16;
      if (o.kind === 'mpfisher') list.push([x - 3, y - 2, x + 35, y + 17]); else if (o.kind === 'mpbarge') list.push([x - 5, y - 44, x + 21, y + 16]); else if (o.kind === 'mpboat') { const d = berth(o); list.push(d ? [x + (d > 0 ? 0 : -12), y - 27, x + (d > 0 ? 28 : 16), y + 17] : [x - 17, y + 2, x + 33, y + 17]); } else if (o.kind === 'mpferry') list.push([x + 8, y - 4, x + 54, y + 17]); else if (o.kind === 'mpduck') list.push([x + 2, y + 2, x + 14, y + 16]);
    }
    if (G.Outing.ride) list.push(p.dir === 'up' || p.dir === 'down' ? [p.x - 11, p.y - 32, p.x + 11, p.y + 7] : [p.x - 24, p.y - 8, p.x + 24, p.y + 7], [p.x - 8, p.y - 30, p.x + 8, p.y]);
    return list.filter((q) => R.onScreen(q[0], q[1], q[2] - q[0], q[3] - q[1]));
  }
  /** 一横道亮，让开 hides。 */
  function span(wg, cam, x, y, w) {
    if (w < 1) return;
    for (const [l, t, r, d] of hides) if (y >= t && y < d && x < r && x + w > l) { if (x < l) span(wg, cam, x, y, l - x); if (x + w > r) span(wg, cam, r, y, x + w - r); return; }
    wg.fillRect(Math.round(x) - cam.x, y - cam.y, w, 1);
  }
  /** 一盏灯落在水里：一道一道断断续续的亮，越远越宽、越淡。put(x, y, 多宽) 画一横道；jolt 晃得多厉害。 */
  function streak(wg, put, time, x, y, len, col, a, wide = 2, jolt = 0) {
    for (let j = 0; j < len; j += 2) {
      const u = j / len, n = Math.sin(j * 0.9 + time * 2.3 + x) + Math.sin(j * 0.37 - time * 1.7 + x * 0.3);
      if (n < -0.9 && j > 3) continue;
      const w = Math.max(1, Math.round(wide * (1 + u * 1.4) + n * 0.9)), off = Math.round(Math.sin(j * 0.55 + time * 2.6 + x) * (0.5 + u * 2.2 + jolt * (4 + 7 * u)));
      wg.fillStyle = `rgba(${col},${(a * (1 - u * 0.8) * (0.7 + 0.3 * n / 2)).toFixed(3)})`;
      put(x + off - (w >> 1), y + j, w);
    }
  }
  /** 哪几盏灯照得着水：[x, 水从哪一行起, 拖多长, 颜色, 多宽]。 */
  const LIT = [
    ...HUMP[0].lamps.map((x) => [x - 5, 262, 62, RIPE, 3]), [276, 356, 40, RIPE, 2], [327, 392, 34, RIPE, 2],
    ...[[26, 0], [30, 1], [35, 2], [39, 3]].flatMap(([x, v]) => [[[14, HOT], [49, HOT]], [[23, HOT], [54, RIPE], [66, HOT]], [[17, HOT], [27, RIPE], [43, HOT]], [[39, HOT], [66, HOT]]][v].map(([d, c]) => [x * 16 + d, 98, 28, c, 3])),
  ];
  const WINDOWS = ['mphouse', 'mpbank', 'mpkitchen', 'bazaar', 'mpteahouse', 'mpumbrellas', 'mphall'];
  /** 家家窗口一点黄。夜深了，一扇一扇灭下去，灶上和伞铺留到最后。 */
  function windows(wg, cam, clock, k) {
    for (const o of G.map.objects) {
      if (!WINDOWS.includes(o.kind) || !R.onScreen(o.x * 16 - 4, o.y * 16 - 60, o.w * 16 + 8, 100)) continue;
      const c = A.of(ID).sprites[o.kind](o, 0, { look: '', state: G.state }), x0 = Math.round(o.x * 16 + (o.w * 16 - c.width) / 2) - cam.x, y0 = (o.y + o.h) * 16 - c.height + 1 - cam.y, late = o.act ? 30 : 22;
      (c.glass || []).forEach(([x, y, w, h], i) => {
        const off = late + hash2(o.x + i * 3, o.y) * 1.6;
        if (clock > off || hash2(o.x * 3 + i, o.y + 5) < (o.act ? 0 : 0.14)) return;
        wg.fillStyle = `rgba(255,190,84,${(0.34 * k).toFixed(3)})`; wg.fillRect(x0 + x, y0 + y, w, h);
        wg.fillStyle = `rgba(255,170,70,${(0.1 * k).toFixed(3)})`; wg.fillRect(x0 + x - 2, y0 + y - 1, w + 4, h + 3); wg.fillRect(x0 + x - 1, y0 + y + h + 2, w + 2, 3);
      });
    }
  }
  /** 桥洞和倒影合成一个圆，圆里一轮月亮，被水揉碎了又拼起来。 */
  function moon(wg, cam, time, k) {
    wg.globalCompositeOperation = 'source-over';
    const X = 347 + Math.round(2 * Math.sin(time * 0.4)), Y = 270;
    if (!R.onScreen(300, 250, 90, 60)) return;
    for (let j = -9; j <= 9; j++) {
      const half = Math.sqrt(90 - j * j), n = Math.sin(j * 1.1 + time * 2.2), off = Math.round(n * (0.8 + shiver * 5) + (j > 2 ? Math.sin(j * 2 + time * 3) * 1.5 : 0));
      if (j > 3 && Math.sin(j * 1.7 - time * 2.4) > 0.86) continue;
      const x = Math.round(X - half + off), y = Y + j, w = Math.round(half * 2);
      wg.fillStyle = `rgba(255,240,196,${(k * 0.94).toFixed(3)})`; span(wg, cam, x, y, w);
      wg.fillStyle = `rgba(255,252,236,${(k * 0.9).toFixed(3)})`; span(wg, cam, x + 1, y, Math.round(w * 0.55));
      if (j > -5 && j < 4 && (j + 9) % 4 < 2) { wg.fillStyle = `rgba(232,208,150,${(k * 0.6).toFixed(3)})`; span(wg, cam, x + Math.round(w * (j < 0 ? 0.58 : 0.4)), y, 3); }
    }
    wg.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 26; j += 2) { const n = Math.sin(j * 0.8 + time * 2), w = 3 + Math.round((n + 1) * (5 - j * 0.12)); wg.fillStyle = `rgba(${MOON},${(k * 0.4 * (1 - j / 26)).toFixed(3)})`; span(wg, cam, X - (w >> 1) + Math.round(n * 4), Y + 12 + j, w); }
  }
  const BUGS = Array.from({ length: 34 }, (_, i) => [440 + hash2(i, 101) * 680, 320 + hash2(i, 103) * 300]);
  function night(wg, cam, time, k) {
    const s = G.state, late = s.clock, put = (x, y, w) => span(wg, cam, x, y, w), fall = (x, y, len, col, w) => { if (R.onScreen(x - 12, y, 24, len)) streak(wg, put, time, x, y, len, col, 0.75 * k, w, shiver); };
    shiver = clamp(1 - (time - rung) / 7, 0, 1);
    windows(wg, cam, late, k);
    hides = blocks();
    wg.globalCompositeOperation = 'lighter';
    LIT.forEach((q) => fall(...q));
    for (const o of G.map.objects) if (o.kind === 'mpfisher') fall(o.x * 16 + (o.v % 3 === 1 ? 22 : 9), o.y * 16 + 17, 34, RIPE, 3);
    const b = G.map.objects.find((o) => o.kind === 'mpboat'), p = G.player, ride = G.Outing.ride && G.Outing.ride.boat;
    if (ride) { const d = p.dir === 'left' ? -20 : p.dir === 'right' ? 20 : 0; fall(p.x + d, p.y + 7, 30, RIPE, 3); } else if (b) { const d = berth(b), x = b.x * 16 + (d > 0 ? 13 : d ? 1 : -14), y = b.y * 16 + (d ? 9 : -4); fall(x, b.y * 16 + 17, 34, RIPE, 3); wg.globalAlpha = k; wg.drawImage(glim(24), Math.round(x) - 24 - cam.x, Math.round(y) - 24 - cam.y); wg.globalAlpha = 1; }
    moon(wg, cam, time, k);
    const { width: w, height: h } = wg.canvas;
    for (let i = 0; i < 64; i++) {                                 // 水面上零零碎碎的月光，跟着地走，不粘在屏幕上
      const n = Math.sin(time * (0.7 + hash2(i, 91) * 0.9) + i * 1.7); if (n < 0.1) continue;
      const x = cam.x + Math.floor(G.wrap(hash2(i, 93) * w - cam.x, w)), y = cam.y + Math.floor(G.wrap(hash2(i, 95) * h - cam.y, h));
      if (!'wo'.includes(cell(x >> 4, y >> 4)) || cell((x + 8) >> 4, y >> 4) === ':') continue;
      wg.fillStyle = `rgba(176,206,255,${(n * 0.34 * k).toFixed(3)})`; span(wg, cam, x, y, 3 + Math.floor(hash2(i, 97) * 6));
    }
    if (A.look(ID) === 'summer') BUGS.forEach(([x, y], i) => { const q = Math.sin(time * 1.3 + i * 2.1); if (q > 0 && R.onScreen(x - 30, y - 30, 60, 60)) { const px = Math.round(x + 18 * Math.sin(time * 0.31 + i)) - cam.x, py = Math.round(y + 11 * Math.sin(time * 0.47 + i * 1.7)) - cam.y; wg.fillStyle = `rgba(214,255,130,${(q * k).toFixed(2)})`; wg.fillRect(px, py, 2, 1); wg.fillStyle = `rgba(170,240,90,${(q * 0.34 * k).toFixed(2)})`; wg.fillRect(px - 1, py - 1, 4, 3); wg.fillStyle = `rgba(150,220,80,${(q * 0.12 * k).toFixed(2)})`; wg.fillRect(px - 3, py - 3, 8, 7); } });
    if (late >= 19 && !G.Lamps.today(s) && G.Side.past(s, 'maple4') && Math.abs(p.x - 344) + Math.abs(p.y - 220) > 18) for (let i = 0; i < 8; i++) {      // 桥心那朵石头莲花自己亮着，一瓣一瓣地转
      const q = 0.25 + 0.6 * Math.max(0, Math.sin(time * 2 - i * Math.PI / 4)), x = Math.round(344 + Math.cos(i * Math.PI / 4) * 6.4) - cam.x, y = Math.round(190 + Math.sin(i * Math.PI / 4) * 5) - cam.y;
      wg.fillStyle = `rgba(${HOT},${(q * k).toFixed(3)})`; wg.fillRect(x - 1, y - 1, 3, 2); wg.fillStyle = `rgba(${HOT},${(q * 0.3 * k).toFixed(3)})`; wg.fillRect(x - 2, y - 2, 5, 4);
    }
    wg.globalCompositeOperation = 'source-over';
  }

  // ---------- 铺在脚底下的：倒影、雨天的石板 ----------
  /** 湿了的石板：天光一道一道地映着。整条街一张，下第一场雨的时候才画。 */
  const slick = () => memo('slick', () => {
    const b = Px.brush(MAP.rows[0].length * 16, 44 * 16);
    ROWS.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== ':') return;
      b.r(x * 16, y * 16, 16, 16, 'rgba(40,62,96,.2)');
      for (let i = 0; i < 4; i++) { const px = x * 16 + Math.floor(hash2(x * 5 + i, y) * 15), h = 3 + Math.floor(hash2(y, x + i * 9) * 8); b.r(px, y * 16 + Math.floor(hash2(i, x + y * 3) * 8), 1 + (i & 1), h, `rgba(226,242,252,${(0.16 + 0.2 * hash2(x + i, y + 7)).toFixed(2)})`); }
    }));
    return b.c;
  });
  function under(wg, cam, time) {
    const look = A.look(ID), put = (c, x, y) => { if (R.onScreen(x, y, c.width, c.height)) wg.drawImage(c, x - cam.x, y - cam.y); }, sky = A.sky(ID);
    if (M.pond) M.pond(put, time, look);
    HUMP.forEach((q, v) => {
      if (!R.onScreen(q.x, LOW - q.ry, q.w, q.ry + DROP)) return;
      put(vault(v), q.mid - q.rx - 1, LOW - q.ry);
      put(mirror(v, look)[beat(time)], q.from, LOW);
    });
    for (const o of G.map.objects) if (o.kind === 'mpbank' && R.onScreen(o.x * 16, 96, o.w * 16, 32)) { const c = A.of(ID).sprites.mpbank(o); put(ripple('bank:' + o.v, c, 0, c.width, 31, 0.42, 'rgba(24,64,78,.2)')[beat(time, o.v * 3)], o.x * 16 - 3, 97); }
    if (sky === '小雨') put(slick(), 0, 0);
  }

  // ---------- 一直在飘的 ----------
  function over(wg, cam, time) {
    const look = A.look(ID), { width: w, height: h } = wg.canvas, clock = G.state.clock;
    if (clock < 9.5 && look !== 'snow') {                          // 早上河面上一层薄雾
      const k = clamp((9.5 - clock) / 2, 0, 1);
      for (let i = 0; i < 9; i++) { const y = 110 + i * 62 - cam.y, x = 344 + 26 * Math.sin(time * 0.13 + i * 1.9) - cam.x, half = 44 + 18 * hash2(i, 5); if (y < -8 || y > h || x + half < 0 || x - half > w) continue; for (let j = 0; j < 7; j++) { const q = half * Math.sqrt(1 - ((j - 3) / 4) ** 2); wg.fillStyle = `rgba(244,250,250,${(0.15 * k).toFixed(3)})`; wg.fillRect(Math.round(x - q), Math.round(y + j * 2), Math.round(q * 2), 2); } }
    }
    const kind = { spring: ['#ffffff', '#f4f8e8'], autumn: FALL }[look];
    if (!kind) return;
    for (let i = 0; i < 26; i++) {                                 // 春天的柳絮满镇子飞；秋天的红叶只在寺那边落
      const n = look === 'spring', t = time * (n ? 0.05 : 0.11) + hash2(i, 81), u = t % 1, turn = Math.floor(t), x = n ? hash2(i, turn) * 740 : 720 + hash2(i, turn) * 400, y = n ? 80 + hash2(turn, i) * 400 : 120 + hash2(turn, i) * 150;
      const px = Math.round(x + (n ? 50 * u : 14 * Math.sin(u * 9 + i)) + 6 * Math.sin(time * 1.4 + i)) - cam.x, py = Math.round(y + (n ? 20 * Math.sin(u * 6 + i) : 56 * u)) - cam.y;
      if (px < 0 || py < 0 || px >= w || py >= h) continue;
      wg.globalAlpha = Math.min(1, u * 6, (1 - u) * 6) * (n ? 0.8 : 1); wg.fillStyle = kind[i % kind.length];
      if (n) wg.fillRect(px, py, 2, 1); else if (Math.sin(u * 14 + i) > 0) wg.fillRect(px, py, 3, 2); else wg.fillRect(px, py, 1, 3);
    }
    wg.globalAlpha = 1;
  }

  /** 藕田里冒泡的地方：一小堆泥，两个气泡，露着一截藕尖。 */
  const mound = (v) => memo('mound:' + v, () => { const b = Px.brush(16, 9); b.ell(8, 6, 7, 2.8, '#4f3d34').ell(8, 5.2, 6, 2.2, '#7a5c44').ell(6.6, 4.4, 3, 1.2, '#a07c58').r(9 + v % 2, 1, 2, 4, '#f0dcc4').p(9 + v % 2, 0, '#d8a0a8'); each([[3, 3], [13, 2]], (x, y) => b.ell(x, y - v % 2, 1.4, 1.2, '#cfe4dc').p(x - 1, y - 1 - v % 2, '#fff')); return b.c; });

  A.add(ID, {
    under, over, night, land,
    sprites: {
      mparch: (o, t, env) => arch(o.v || 0, env.look), mpface: (o, t, env) => face(o.v || 0, env.look), mpslab: (o, t, env) => slab(env.look), mpspot: () => Px.make(1, 1),
      mpferry: (o, t) => ferry(Math.floor(t * 1.1) % 2), mpboat: moored, mpbarge: (o, t) => barge(o.dir, Math.floor(t * 1.6) % 2), mpfisher: (o) => fisher(o.v),
    },
    out: { steed: { draw: skiff, seat: 6 }, mound, soil: ['#6a5140', '#8a6a4c', '#b08a62', '#5f8f9a'] },
    gallery: () => [
      ['拱桥', arch(0, '')], ['拱桥那一面', face(0, '')], ['矮桥', arch(1, '')], ['矮桥那一面', face(1, '')], ['小石桥', slab('')], ['桥心', Px.make(1, 1)], ['回村的船', ferry(0)], ...['side', 'down', 'up'].map((w) => ['小船', skiff(1, w)]),
      ['货船', barge(1, 0)], ['货船', barge(-1, 1)], ...[0, 1].map((v) => ['渔船', fisher(v)]),
    ],
  });
  Object.assign(M, { LOW, arch, face, mirror, beat, slab, skiff, fisher, streak, sign, FALL, cell, HOT, RIPE, MOON });
})(globalThis.G = globalThis.G || {});
