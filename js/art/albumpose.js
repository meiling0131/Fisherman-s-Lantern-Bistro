// 相册里后添的姿势：两个人的抱、背、撑伞、喂、碰额头、转圈、并排坐、背靠背，一个人的招手、叉腰、托腮、举鱼。从前那六种在 art/album.js。
// 名字、哪一格不给哪几样在 places/album.js，配的题字在 ui/albumwords.js。开了局才下载。
// 胳膊、腿、裙摆都照长相里的通用字段画（袖子、下身、滚边、腰带、花纹、披的），不认是哪一身。一个人的那四种，旁边照旧给他留着地方；往后补上了他，也有他的份。
(function (G) {
  'use strict';

  const Px = G.Px, S = G.Sprites, LINE = G.PAL.line, A = G.AlbumArt, { x2, part, ARM, LOWER } = A.kit;

  // ---------- 胳膊 ----------
  // 照朝右、朝下的画，一格 2 × 2，最后一格是手。none 是把垂着的手藏起来，另外贴一只
  Object.assign(ARM, {
    none: [],
    cling: [[8, 16], [10, 17], [12, 17], [14, 17], [16, 17]], round: [[10, 14], [12, 15], [14, 15], [16, 15], [18, 15]],      // 抱：她搂着他的腰，他揽着她的背
    clasp: [[7, 15], [9, 16], [11, 16], [13, 15]],                                                                   // 碰额头：手在当中握着
    spoon: [[7, 15], [9, 15], [11, 14], [13, 13]], cup: [[7, 16], [9, 18], [11, 18]],                               // 喂：一只手递，一只手端
    fold: Object.assign([[4, 16], [6, 17], [8, 16], [9, 15]], { tuck: 1 }),                                            // 背靠背：抱着胳膊，手掖着
    pole: [[10, 14], [11, 15], [12, 16], [13, 15]],                                                                   // 撑伞
    over: [[7, 15], [9, 16], [11, 18], [13, 19]], under: [[8, 15], [6, 17], [3, 18], [1, 17]],                                  // 背：她的手搭过来，他的手往后托着
    hip: [[10, 14], [12, 14], [14, 15], [13, 17], [11, 17]], wave1: [[10, 14], [12, 14], [14, 12], [15, 10]], wave2: [[10, 14], [12, 14], [14, 13], [16, 11]],
    chin: [[9, 18], [10, 16], [10, 14], [10, 12]], hang: [[10, 14], [12, 14], [14, 12], [16, 10], [16, 8]],
  });

  // ---------- 下半身 ----------
  /** 有裙摆的剪裁；别的是裤子。 */
  const skirted = (look) => !!look.cut && look.cut !== 'coat', SOCK = '#fff4e2';      // 裙子底下露出来的是白袜子
  /** 横着一行：x0 到 x1，几格一道褶，靠右的暗一层；有花纹的把花纹也印上。 */
  function cloth(b, look, pal, y, x0, x1, dir) {
    const P = look.print && look.print.on !== 'top' && S.PRINT[look.print.kind];
    for (let x = x0; x <= x1; x++) { const k = P && +P(x, y, dir); b.p(x, y, k ? pal[k === 2 ? 'I' : 'i'] : x > x1 - 3 || (x - x0) % 5 === 4 ? pal.q : pal.p); }
  }
  /** 转起来：裙子（袍子、斗篷）往四下里扬开，脚尖点着地；穿裤子的，腰带飘起来，一只脚抬着。k 是甩到哪一边。 */
  const flare = (k) => (b, look, pal) => {
    const at = (x, w) => (k ? 14 - x - w : x), r = (x, y, w, h, c) => b.r(at(x, w), y, w, h, c);
    if (look.cape && look.cape !== 'tails' && look.cape !== 'bun') [13, 14, 16, 17].forEach((x, i) => b.r(13 - x, 14 + i, x * 2 - 12, 1, i % 2 ? pal.Y : pal.y));
    if (skirted(look)) {
      b.r(2, 20, 10, 1, pal.q); r(4, 21, 2, 1, SOCK); r(3, 22, 3, 1, pal.b); r(8, 20, 2, 1, SOCK); r(9, 21, 3, 1, pal.b);
      [[2, 12], [0, 14], [-2, 16], [-3, 15], [-3, 6]].forEach(([x0, x1], i) => cloth(b, look, pal, 16 + i, at(k ? x1 : x0, 1), at(k ? x0 : x1, 1), 'down'));
      for (let x = -3; x <= 16; x++) r(x, x < 7 ? 20 : x < 16 ? 19 : 18, 1, 1, look.trim ? pal.r : pal.q);
      return;
    }
    r(4, 18, 6, 2, pal.p); r(4, 20, 3, 1, pal.p); r(4, 21, 3, 1, pal.b); r(8, 19, 3, 1, pal.p); r(10, 19, 2, 1, pal.q); r(12, 18, 2, 2, pal.b);
    r(1, 18, 3, 1, pal.z); r(-1, 17, 3, 1, pal.z); r(10, 18, 3, 1, pal.z); r(12, 17, 3, 1, pal.z);
  };
  LOWER.flare0 = flare(0); LOWER.flare1 = flare(1);
  /** 趴在背上的一条腿：从胯往前往下搭，脚悬着。照离地的高低画，不跟着她的身子抬。 */
  LOWER.ride = (b, look, pal) => {
    [[4, 8], [4, 10], [4, 12], [5, 13], [7, 13], [9, 13]].forEach(([x0, x1], i) => cloth(b, look, pal, 11 + i, x0, x1, 'right'));
    if (skirted(look)) b.r(9, 16, 5, 1, look.trim ? pal.r : pal.q).r(11, 17, 2, 1, SOCK); else b.r(11, 17, 3, 1, pal.q);
    b.r(11, 18, 4, 2, pal.b);
  };
  LOWER.none = () => {};
  /** 坐着，两只脚晃着：k 是哪只脚翘起来。 */
  const seat = (k) => (b, look, pal) => {
    const sk = skirted(look);
    cloth(b, look, pal, 18, 2, 11, 'down'); cloth(b, look, pal, 19, 2, 11, 'down');
    if (sk) { cloth(b, look, pal, 20, 2, 11, 'down'); if (look.trim) b.r(2, 20, 10, 1, pal.r); }
    for (const [i, x] of [3, 8].entries()) { const up = i === k ? 1 : 0; if (!sk) b.r(x, 20, 3, 2 - up, i ? pal.q : pal.p); else b.r(x, 21, 3, 1 - up, SOCK); b.r(x, 22 - up, 3, 1, pal.b); }
  };
  LOWER.seat0 = seat(0); LOWER.seat1 = seat(1);

  // ---------- 手里的、坐的 ----------
  const prop = (name, w, h, fn) => part('pose:' + name, () => { const b = Px.brush(w, h); fn(b); return x2(Px.out(b)); });
  const PAPER = { youzhi: ['#e8a53a', '#b06c26', '#ffd08a', '#fff0c0'], lotusleaf: ['#5fb05a', '#3f8a4a', '#a4e088', '#d8f4b0'], '': ['#d95b4a', '#9c352f', '#f6a084', '#ffe2c4'] };
  /** 两个人打一把的伞：他手里本来就有伞的用他那把，没有的是一把红的。 */
  const canopy = (kind) => prop('canopy:' + kind, 35, 12, (b) => {
    const [base, rib, hi, dot] = PAPER[kind], half = [1, 5, 9, 12, 14, 16, 17, 17], leaf = kind === 'lotusleaf';
    b.r(17, 0, 1, 2, rib);
    half.forEach((w, j) => { for (let i = -w; i <= w; i++) { const at = i / w, bone = [-0.66, -0.24, 0.24, 0.66].some((q) => Math.abs(i - Math.round(q * w)) < 1); if (j === 7 && (leaf ? (i + 40) % 5 === 0 : (i + 40) % 8 < 2)) continue; b.p(17 + i, 2 + j, bone ? rib : at < -0.66 || (at > -0.24 && at < 0.06 && j < 5) ? hi : base); } });
    if (!leaf) for (let i = -15; i <= 15; i += 1) if (i % 3) b.p(17 + i, 7, dot);
  });
  const shaft = (kind) => prop('shaft:' + kind, 1, 19, (b) => b.r(0, 0, 1, 19, kind === 'lotusleaf' ? '#6fbf62' : '#a8784a'));
  const bench = () => prop('bench', 38, 6, (b) => b.r(3, 2, 3, 4, '#7c4c32').r(32, 2, 3, 4, '#7c4c32').r(3, 2, 1, 4, '#b47a4c').r(32, 2, 1, 4, '#b47a4c').r(0, 0, 38, 3, '#b47a4c').r(0, 0, 38, 1, '#dca874').r(0, 2, 38, 1, '#7c4c32'));
  const bowl = () => prop('bowl', 6, 4, (b) => b.r(0, 0, 6, 2, '#fdf6e4').r(1, 0, 4, 1, '#f0b060').r(1, 2, 4, 1, '#7fb4dc').r(2, 3, 2, 1, '#d8ccb4'));
  const spoon = () => prop('spoon', 6, 2, (b) => b.r(0, 1, 4, 1, '#e8e0d0').r(3, 0, 3, 2, '#f0b060').r(3, 1, 3, 1, '#fdf6e4'));
  /** 刚捞上来的一条鲤鱼：头朝上提着，肚皮朝她，尾巴甩来甩去。 */
  const fish = (k) => prop('fish' + k, 13, 17, (b) => {
    const [red, deep, white, pale] = ['#f07f35', '#cf5526', '#fff3e0', '#f3d9bd'], v = k ? 1 : -1, r = (x, y, w, h, c) => b.r(13 - x - w, y, w, h, c);
    [[5, 7], [4, 8], [3, 9], [3, 9], [2, 10], [2, 10], [2, 10], [3, 9], [3, 9], [4, 8], [5, 7]].forEach(([x0, x1], y) => { r(x0, y, x1 - x0 + 1, 1, red); r(x1 - 1, y, 2, 1, pale); r(x0, y, 1, 1, deep); if (x1 - x0 > 3) r(x1 - 2, y, 1, 1, white); });
    [[6, 0, 1, 1, '#7a2c1c'], [5, 2, 1, 1, LINE], [4, 4, 4, 1, deep], [4, 6, 3, 2, white], [1, 5, 1, 3, deep], [0, 6, 1, 2, deep], [11, 6, 1, 2, deep], [5, 11, 3, 1, red], [k ? 6 : 5, 12, 2, 1, red],
      [3 + v, 13, 7, 1, deep], [2 + v, 14, 3, 1, deep], [8 + v, 14, 3, 1, deep], [1 + v, 15, 3, 1, deep], [9 + v, 15, 3, 1, deep], [4 + v, 13, 2, 1, red], [7 + v, 13, 2, 1, red]].forEach((q) => r(...q));
  });

  // ---------- 姿势 ----------
  const kind = (look) => (PAPER[look.hold] ? look.hold : '');
  Object.assign(A.POSES, {
    // 她挨着他的肩，两只手搂着；他一只胳膊揽着她，低头瞧她
    hug(g, cx, y, p) {
      const a = { mood: 'shut', slide: 4, drop: 2 };
      p.he(12, { mood: p.t % 5 > 3.8 ? 'joy' : 'left' }, { l: 'none', busy: true }); p.she(-12, a, { dir: 'right', r: 'none' });
      p.she(-12, a, { dir: 'right', only: 1, r: 'cling' }); p.he(12, {}, { only: 1, l: 'round', busy: true });
    },
    // 她趴在他背上，两只脚离了地
    carry(g, cx, y, p) {
      const a = { mood: 'joy', lift: 11, flat: 1 }, b = { mood: 'open', tilt: 6 };
      p.she(-12, a, { dir: 'right', r: 'none', legs: 'none' }); p.he(12, b, { dir: 'right', r: 'none', step: 1 });
      p.she(-12, { flat: 1 }, { dir: 'right', only: 1, legs: 'ride' }); p.he(12, b, { dir: 'right', only: 1, r: 'under' }); p.she(-12, a, { dir: 'right', only: 1, r: 'over' });
    },
    umbrella(g, cx, y, p) {
      p.prop(canopy(kind(p.man)), -2, 34);
      p.he(14, { mood: p.t % 7 > 5 ? 'left' : 'open' }, { l: 'none', busy: true }); p.she(-14, { mood: 'open' }, { r: 'none' });
      p.prop(shaft(kind(p.man)), 0, 8);
      p.she(-14, {}, { only: 1, r: 'pole' }); p.he(14, {}, { only: 1, l: 'pole', busy: true });
    },
    feed(g, cx, y, p) {
      p.he(22, { mood: 'ah', tilt: -4 }, { dir: 'left', r: 'none' }); p.she(-22, { mood: 'open' }, { dir: 'right', r: 'spoon' });
      p.prop(spoon(), 1, 13); p.prop(bowl(), -4, 2); p.she(-22, {}, { dir: 'right', only: 1, r: 'cup' });
    },
    brow(g, cx, y, p) {
      p.he(14, { mood: 'shut', tilt: -2 }, { dir: 'left', r: 'clasp' }); p.she(-14, { mood: 'shut', tilt: 2 }, { dir: 'right', r: 'clasp' });
    },
    spin(g, cx, y, p) {
      const k = Math.floor(p.t * 2.4) % 2;
      p.he(18, { mood: 'left' }, { l: 'up' }); p.she(-18, { mood: 'joy', lift: 2 + k }, { r: 'up', l: k ? 'low' : 'out', legs: 'flare' + k });
    },
    sit(g, cx, y, p) {
      const k = Math.floor(p.t * 1.6) % 2;
      p.prop(bench(), 0, 0);
      p.he(15, { mood: p.t % 6 > 4.4 ? 'left' : 'open', lift: 8, flat: 1 }, { l: 'low', legs: 'seat' + (1 - k) }); p.she(-15, { mood: 'open', lift: 8, flat: 1 }, { r: 'low', legs: 'seat' + k });
    },
    back(g, cx, y, p) {
      const a = { mood: 'shut', slide: 4 }, b = { mood: p.t % 6 > 4 ? 'left' : 'shut', slide: -4 };
      p.she(-13, a, { dir: 'left', r: 'none' }); p.he(13, b, { dir: 'right', r: 'none' });
      p.she(-13, a, { dir: 'left', only: 1, r: 'fold' }); p.he(13, b, { dir: 'right', only: 1, r: 'fold' });
    },
    wave(g, cx, y, p) {
      const w = Math.sin(p.t * 7) > 0 ? 'wave1' : 'wave2';
      p.he(21, { mood: 'joy' }, { r: w }); p.she(-19, { mood: 'joy' }, { r: w });
    },
    akimbo(g, cx, y, p) { p.he(19, { mood: 'left' }, { l: 'hip', r: 'hip' }); p.she(-19, { mood: 'open' }, { l: 'hip', r: 'hip' }); },
    chin(g, cx, y, p) {
      const k = Math.floor(p.t * 0.8) % 2, a = { mood: 'open', lift: 8, flat: 1, drop: 2 };
      p.prop(bench(), 0, 0);
      p.he(15, { mood: 'left', lift: 8, flat: 1 }, { legs: 'seat' + k });
      p.she(-15, a, { l: 'none', r: 'none', legs: 'seat' + k }); p.she(-15, a, { only: 1, l: 'chin', r: 'chin' });
    },
    fish(g, cx, y, p) {
      p.he(30, { mood: 'joy' }, { r: 'up' }); p.she(-21, { mood: 'joy' }, { l: 'hip', r: 'none' });
      p.prop(fish(Math.sin(p.t * 9) > 0 ? 1 : 0), 5, 2); p.she(-21, {}, { only: 1, r: 'hang' });
    },
  });
})(globalThis.G = globalThis.G || {});
