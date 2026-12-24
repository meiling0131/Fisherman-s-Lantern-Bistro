// 出海的美术：船（俯视，十六个朝向，跟着船坞变样）、六盏灯的船和人、石头塔、礁石浪花、漂在海上的东西、海货和海菜的图标。
// 摆到海面上的事在 render.js「人在海上」那一段，剧情大图在 sealore.js。
(function (G) {
  'use strict';

  const Px = G.Px, PAL = G.PAL, C = G.Color, S = G.Sprites, X = G.Extras, I = G.Icons;
  const A = (G.SeaArt = {});
  const { lit, dim } = C, TILE = G.TILE;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', PALE = '#ecc48a', LINE = PAL.line, GOLD = '#ffd65a';
  const cache = {};
  const memo = (k, fn) => cache[k] || (cache[k] = fn());
  const out = (b) => Px.outline(b.c || b, LINE);

  // ---------- 图标 ----------
  const plate = (b, col) => b.ell(7, 9.5, 7, 4, col || '#fff8e8').ell(7, 9, 5.4, 2.8, '#efe4cc').r(2, 12, 10, 1, '#d6c8ac');
  const bowl = (b, col, soup) => b.ell(7, 9.5, 6.6, 4.2, col).r(1, 6, 12, 3, col).ell(7, 6.5, 6, 2.4, lit(col, 0.35)).ell(7, 6.6, 5, 1.7, soup).r(4, 13, 6, 1, dim(col, 0.3));
  const steam = (b) => b.p(5, 1, '#fff8e8').p(6, 0, '#fff8e8').p(9, 2, '#fff8e8').p(10, 1, '#fff8e8');

  // 三样海货按图标的大小单画：照水里那张缩小了认不出
  I.defineMap('hairtail', [
    '..........sss.',
    '.........swwws',
    '........swwwes',
    '.......swwwwws',
    '......dswwws..',
    '....ddswwws...',
    '...dswwwws....',
    '..dswwws......',
    '..dwwws.......',
    '..dwws........',
    '...dwws.......',
    '....dwws......',
    '......dws.....',
    '........d.....',
  ], { w: '#f2f8ff', s: '#b7cbe2', d: '#8ba3c2', e: LINE });
  I.defineMap('flyfish', [
    '.........wwww.',
    '.......wwwvw..',
    '......wwvww...',
    '.....wwvww....',
    '....wwvww.....',
    't..wwvww......',
    'tt.wwwwbbbb...',
    '.tbbbbbbbbbbb.',
    '.tbbbbbbbbbebb',
    'tt.sssssssssb.',
    't...wwssss....',
    '.....www......',
    '......ww......',
  ], { w: '#a8dcf2', v: '#6fb0d8', b: '#3a68a8', s: '#dff0fa', t: '#5a88bc', e: LINE });
  I.defineMap('sailfish', [
    '...oooo.......',
    '..oadado......',
    '..oadadado....',
    '..oadadadao...',
    'b.oadadadadb..',
    'bb.bbbbbbbbbb.',
    '.bbbbbbbbbebb.',
    '.bbsssssssssnn',
    'bb..sssss...nn',
    'b....bb.......',
    '.....b........',
  ], { o: '#a4c6e4', a: '#4f86d8', d: '#2f5aa8', b: '#2a4a8c', s: '#c4dcf0', n: '#8ea6cc', e: '#ffffff' });

  I.define('sloop', (b) => {
    b.r(6, 0, 1, 10, WOODD).p(7, 0, '#e2483a').p(8, 0, '#e2483a');
    for (let i = 0; i < 8; i++) b.r(8, 1 + i, Math.round(1 + i * 0.7), 1, i % 3 === 2 ? '#e8d8b0' : '#fff8e8').r(5 - Math.round(i * 0.5), 2 + i, Math.round(i * 0.5), 1, '#f2dcae');
    b.r(0, 9, 14, 1, WOODL).r(1, 10, 12, 1, WOOD).r(2, 11, 10, 1, WOODD).p(0, 8, WOODL).p(13, 8, WOODL);
    b.r(0, 13, 4, 1, '#4f9ed0').r(6, 12, 3, 1, '#4f9ed0').r(10, 13, 4, 1, '#4f9ed0');
  });
  I.defineMap('bottle', [
    '..........cc..',
    '.........cccd.',
    '........gggcc.',
    '.......gwggg..',
    '.....ggwggg...',
    '...gggwggggg..',
    '..ggppppgggg..',
    '.ggppprppggg..',
    '.gppprpppggg..',
    'ggpppppppgg...',
    'gwgppppggg....',
    'gwggggggg.....',
    '.gwwgggg......',
    '..ggggg.......',
  ], { c: '#c89a62', d: '#8a5a36', g: '#7fcfc0', w: '#e4fff6', p: '#fff3d6', r: '#c8553d' });
  I.define('pepper', (b) => {
    b.ell(7, 9, 6.2, 4.8, '#c9a27a').ell(5, 8, 3, 3.2, '#e2c39c').r(3, 13, 8, 1, '#8a6444').ell(7, 5, 5.4, 2.4, '#a87c54').ell(7, 4.8, 4.6, 1.8, '#4a3a3a');
    for (const [x, y] of [[4, 4], [6, 3], [8, 4], [10, 4], [5, 5], [7, 5], [9, 5], [7, 2], [12, 12], [1, 12]]) b.p(x, y, '#2a1f28').p(x, y - 1, '#6e5a58');
    b.r(6, 9, 3, 1, '#a87c54').r(7, 8, 1, 3, '#a87c54');
  });

  I.define('salt_hairtail', (b) => {
    plate(b);
    for (const [x, y] of [[1, 9], [2, 6], [4, 3]]) b.r(x, y, 9, 3, '#e8a83c').r(x, y, 9, 1, '#ffe09a').r(x, y + 2, 9, 1, '#b8762a').r(x + 2, y + 1, 1, 1, '#c8dcee').r(x + 5, y + 1, 1, 1, '#c8dcee').p(x + 7, y + 1, '#5a4038');
    b.p(12, 9, '#6fbf55').p(12, 10, '#6fbf55').p(13, 8, '#6fbf55').p(3, 5, '#ffffff').p(12, 5, '#ffffff').p(1, 7, '#5a4038').p(11, 11, '#e2382a');
  });
  I.define('croaker_noodle', (b) => {
    bowl(b, '#4f8fb8', '#fff0c0');
    b.r(2, 6, 4, 1, '#f2c85a').r(3, 7, 5, 1, '#f2c85a').p(3, 5, '#f2c85a').p(5, 5, '#f2c85a').r(9, 7, 3, 1, '#f2c85a');
    b.ell(7.6, 4.8, 3.8, 1.8, '#f0b838').r(3, 2, 2, 2, '#e09a2c').r(3, 5, 2, 1, '#e09a2c').r(6, 3, 4, 1, '#ffe07a').p(10, 4, LINE).p(9, 6, '#c87a22').p(11, 6, '#6fbf55').p(12, 6, '#6fbf55').p(2, 7, '#6fbf55').p(12, 1, '#fff8e8').p(11, 0, '#fff8e8').p(1, 2, '#fff8e8').p(2, 1, '#fff8e8');
  });
  I.define('urchin_rice', (b) => {
    bowl(b, '#3f3a58', '#fffaf0');
    b.ell(7, 5, 4.6, 2.2, '#fffaf0');
    for (const [x, y] of [[2, 4], [5, 2], [8, 3], [4, 6], [8, 6]]) b.r(x, y, 3, 2, '#ff9a2e').r(x, y, 3, 1, '#ffc85a').p(x + 2, y + 1, '#d8701c');
    b.p(11, 5, '#3f6a4a').p(11, 6, '#3f6a4a').p(1, 6, '#6fbf55').p(7, 5, '#6fbf55').p(5, 10, GOLD).p(8, 10, GOLD);
  });
  I.define('flyfish_ball', (b) => {
    plate(b);
    for (const [x, y] of [[0, 4], [7, 5]]) {
      b.r(x + 2, y, 3, 1, '#ff7a3a').r(x + 1, y + 1, 5, 2, '#ff7a3a').r(x + 1, y + 3, 5, 1, '#fffaf0').r(x, y + 4, 7, 2, '#fffaf0').r(x + 2, y + 4, 3, 2, '#2f4a3c').p(x + 2, y + 1, '#ffd08a').p(x + 4, y + 2, '#ffd08a').p(x + 5, y + 1, '#ffb060').p(x + 3, y, '#ffd08a').p(x, y + 5, '#e0d8c8').p(x + 6, y + 5, '#e0d8c8');
    }
    b.p(6, 11, '#6fbf55').p(7, 11, '#6fbf55');
  });
  I.define('squirrel_grouper', (b) => {                                 // 头尾翘着，身上的花刀炸开来
    plate(b); b.ell(7, 10, 5.8, 2.2, '#e2482a');
    b.ell(2.4, 6.6, 2.2, 2.2, '#e8843c').p(1, 6, LINE).r(0, 7, 1, 1, '#a8431c').line(11, 6, 13, 3, '#e8843c').line(11, 7, 13, 5, '#e8843c').line(12, 6, 13, 7, '#c85a24');
    for (let i = 0; i < 4; i++) b.r(4 + i * 2, 5 + (i % 2), 1, 5, '#f8a04a').r(5 + i * 2, 4 + (i % 2), 1, 6, '#ffd27a').p(5 + i * 2, 3 + (i % 2), '#fff0c0');
    b.r(4, 9, 8, 1, '#d8381e').p(4, 11, '#6fbf55').p(8, 11, '#6fbf55').p(11, 10, '#fff0c0').p(6, 11, '#fff0c0');
  });
  I.define('pepper_sailfish', (b) => {
    b.ell(7, 9.5, 7, 4, '#3f3a48').ell(7, 9, 5.8, 3, '#5a5566').r(3, 13, 8, 1, '#2f2a38');
    b.ell(6.4, 7.4, 4.8, 3.2, '#a8623a').ell(6.4, 6.6, 4.6, 2.8, '#e0a070').line(3, 7, 6, 4, '#7a4028').line(5, 8, 9, 4, '#7a4028').line(8, 8, 10, 6, '#7a4028');
    for (const [x, y] of [[4, 5], [6, 7], [8, 6], [7, 4], [5, 9], [9, 8]]) b.p(x, y, '#2a1f28');
    b.ell(11.4, 9.4, 1.8, 1.6, '#ffe27a').p(11, 9, '#fff8d0').p(2, 10, '#6fbf55').p(3, 11, '#6fbf55'); steam(b);
  });
  I.define('seven_pot', (b) => {                                       // 锅沿上七点亮：一盏灯一点
    b.r(1, 6, 12, 6, '#33456e').ell(7, 12, 6, 1.6, '#33456e').r(1, 7, 1, 5, '#5a72a8').r(0, 6, 1, 2, '#24304e').r(13, 6, 1, 2, '#24304e');
    b.ell(7, 5.6, 6.8, 2.8, '#5a72a8').ell(7, 5.8, 5.6, 2, '#ffe6a4');
    b.ell(4, 5.4, 1.5, 1, '#ff9a2e').ell(9.6, 5, 1.7, 1, '#f0b838').p(11, 5, LINE).r(6, 4, 2, 1, '#f2f8ff').r(5, 6, 3, 1, '#c8dcee').ell(8.4, 6.6, 1.3, 0.8, '#dc9468').p(3, 6, '#6fbf55').p(7, 5, '#6fbf55').p(6, 7, '#2a1f28');
    for (const [x, y] of [[2, 8], [4, 9], [6, 10], [8, 10], [10, 9], [12, 8]]) b.p(x, y, '#ffb84a');
    b.p(7, 8, '#fff6c8').p(6, 8, GOLD).p(8, 8, GOLD).p(7, 7, GOLD).p(7, 9, GOLD);
    steam(b);
  });

  // 界面上的：海图、风、桨、热乎劲、船舱、海上的灯
  I.define('chart', (b) => {
    b.r(1, 2, 12, 10, '#f7e2b0').r(1, 2, 12, 1, '#fff4d4').r(1, 11, 12, 1, '#d2b47c').r(0, 1, 2, 12, '#c89a62').r(12, 1, 2, 12, '#c89a62').r(0, 1, 1, 12, PALE).r(13, 1, 1, 12, WOODD);
    b.p(3, 4, '#4f8fb8').p(4, 5, '#4f8fb8').p(5, 5, '#4f8fb8').p(6, 6, '#4f8fb8').p(7, 7, '#4f8fb8').p(7, 8, '#4f8fb8').p(9, 9, '#e2483a').p(10, 8, '#e2483a').p(8, 8, '#e2483a').p(10, 10, '#e2483a').p(8, 10, '#e2483a');
    b.p(10, 3, GOLD).p(9, 4, GOLD).p(11, 4, GOLD).p(10, 4, '#e8a83a').p(10, 5, GOLD);
  });
  I.define('wind', (b) => {
    const c = '#d8eefa', d = '#8fbcd8';
    b.r(0, 4, 9, 2, c).r(8, 1, 3, 1, c).r(10, 2, 2, 2, c).r(8, 4, 3, 1, c).r(0, 6, 9, 1, d).p(7, 2, c);
    b.r(2, 8, 9, 2, c).r(11, 9, 2, 2, c).r(9, 11, 3, 1, c).p(8, 10, c).r(2, 10, 6, 1, d);
  });
  I.define('oar', (b) => { b.line(1, 12, 10, 3, WOOD).line(2, 12, 11, 3, WOODL).line(1, 11, 9, 3, WOODD).ell(10.6, 3.2, 2.6, 2.6, WOODL).ell(11, 2.6, 1.6, 1.6, PALE).r(0, 11, 2, 2, '#c8553d').p(5, 12, '#8fd4ee').p(7, 11, '#8fd4ee').p(9, 12, '#8fd4ee').p(11, 10, '#8fd4ee'); });
  I.define('warm', (b) => {
    b.ell(7, 9.6, 6.4, 3.8, '#d8604a').r(1, 7, 12, 2, '#d8604a').ell(7, 7, 6.2, 1.8, '#f08a6a').ell(7, 7, 5, 1.2, '#ffe6a4').r(4, 13, 6, 1, '#a8432f');
    for (const x of [3, 7, 11]) b.p(x, 4, '#ffb84a').p(x - 1, 3, '#ffb84a').p(x - 1, 2, '#ffb84a').p(x, 1, '#ffd65a').p(x, 0, '#ffd65a');
  });
  I.define('hold', (b) => {                                            // 船舱里那只食盒
    b.r(3, 0, 8, 1, WOODD).r(3, 0, 1, 5, WOODD).r(10, 0, 1, 5, WOODD).r(1, 4, 12, 2, '#e2604a').r(1, 4, 12, 1, '#ff9a7a').r(1, 6, 12, 7, '#c8433a').r(1, 9, 12, 1, '#8f2a28').r(1, 12, 12, 1, '#8f2a28').r(6, 7, 2, 2, GOLD).r(2, 6, 1, 6, '#e8705a');
  });
  I.define('beacon', (b) => {                                          // 海上的一盏灯
    b.r(6, 0, 2, 1, '#f2c84a').r(4, 1, 6, 1, '#c8902a').ell(7, 5, 4.6, 3.8, '#f0553a').ell(7, 5, 2.6, 2.8, '#ffc44d').ell(7, 5, 1.2, 1.8, '#fff6c8').r(4, 9, 6, 1, '#c8902a');
    b.r(6, 10, 2, 1, '#ffd27a').r(1, 12, 4, 1, '#4f9ed0').r(5, 11, 4, 1, '#ffd27a').r(9, 12, 4, 1, '#4f9ed0').r(4, 13, 6, 1, '#ffb84a');
  });
  I.define('homeward', (b) => {
    b.r(2, 6, 10, 7, '#f2e2c0').r(2, 12, 10, 1, '#b7ab9c').r(5, 8, 4, 5, '#8a5630').p(8, 10, GOLD).r(10, 7, 1, 3, '#ffe9a8');
    for (let i = 0; i < 6; i++) b.r(6 - i, 1 + i, 2 + i * 2, 1, i % 2 ? '#c8553d' : '#e2745a');
    b.r(6, 0, 2, 1, '#ff9a7a').r(10, 0, 2, 4, '#8a5a44');
  });

  // 灯底下的人想吃哪种菜：气泡、单子、船坞面板上都是这几样
  const dishOf = (b, top) => { b.ell(7, 10, 6.6, 3.4, '#6f9fc4').r(1, 8, 12, 2, '#6f9fc4').ell(7, 8, 6, 2, '#eaf2f8').ell(7, 8, 5, 1.4, top).r(4, 13, 6, 1, '#4f7ba0'); };
  I.define('ask_hot', (b) => { dishOf(b, '#c8402e'); b.r(3, 4, 4, 3, '#e2342a').r(6, 3, 4, 3, '#e2342a').r(9, 2, 2, 3, '#e2342a').r(2, 5, 1, 1, '#b8241e').r(4, 4, 3, 1, '#ff7a5a').r(11, 1, 1, 2, '#4fa04a').r(10, 1, 2, 1, '#6fbf55'); });
  I.define('ask_mild', (b) => { dishOf(b, '#e8dca8'); b.ell(6, 5, 3.4, 2.4, '#6fbf55').ell(9, 4, 2.6, 2.2, '#8fd46a').line(4, 6, 8, 3, '#3f8a44').p(10, 3, '#d8f5b0').p(5, 4, '#d8f5b0'); });
  I.define('ask_soup', (b) => { bowl(b, '#6f9fc4', '#f2d08a'); b.r(4, 3, 1, 2, '#fff8e8').p(5, 2, '#fff8e8').p(4, 1, '#fff8e8').r(7, 2, 1, 2, '#fff8e8').p(8, 1, '#fff8e8').p(7, 0, '#fff8e8').r(10, 3, 1, 2, '#fff8e8').p(11, 2, '#fff8e8'); });
  I.define('ask_dry', (b) => { plate(b, '#eaf2f8'); for (const [y, c] of [[8, '#d8923a'], [6, '#e8a94a'], [4, '#f2c06a']]) b.ell(7, y, 4.6, 1.6, dim(c, 0.2)).ell(7, y - 0.8, 4.6, 1.4, c); b.r(5, 3, 2, 1, '#ffe0a0'); });
  I.define('ask_sweet', (b) => { plate(b, '#eaf2f8'); b.r(3, 4, 8, 5, '#fff0d8').r(3, 6, 8, 1, '#e88aa8').r(3, 8, 8, 1, '#e8c890').ell(7, 4, 4, 1.4, '#ffc4d4').r(6, 1, 2, 2, '#e2483a').p(6, 1, '#ff9a8a'); });
  I.define('ask_any', (b) => { dishOf(b, '#e8b86a'); b.ell(5, 5.6, 3, 2, '#d8604a').ell(9, 5.6, 3, 2, '#8fd46a').ell(7, 3.8, 3, 2, '#ffd65a').p(6, 3, '#fff0b0').p(4, 5, '#ff9a7a'); });
  I.defineMap('bowlmark', [
    '..............',
    '....s...s.....',
    '...s...s...s..',
    '....s...s.....',
    '..............',
    '...fgffgfff...',
    '.wwffffgffffw.',
    '.wwwwwwwwwwww.',
    '.rrrrrrrrrrrr.',
    '..wwwwwwwwww..',
    '...wwwwwwww...',
    '....dddddd....',
    '..............',
    '..............',
  ], { s: '#ffffff', w: '#fff6e2', r: '#d8523e', f: '#f0a63c', g: '#7fb04a', d: '#c9b08a' });

  // ---------- 船：先搭成一堆点，再从那个朝向看过去 ----------
  /**
   * 斜着往下看一个立体的东西：u 往船头，v 往右舷，z 往上。同一个像素上留离眼睛近的（靠南的、高的）。
   * emit(dot, man) 里用 dot(u, v, z, 颜色) 堆出船来（后面再给个 1 是细绳子，外头不描边）；man(u, v, z, 画布) 让一个人立在那儿。人自己带着描边，别处描一圈。
   * front(u, v, z) 说哪些是靠眼前的（近处的船帮）：单另剪一张放在画布的 front 上，剧情画里先画船、再画人、最后盖上它。
   */
  function solid(w, h, ox, oy, ang, emit, front) {
    const cos = Math.cos(ang), sin = Math.sin(ang), near = new Float32Array(w * h).fill(-1e9), col = new Array(w * h), own = new Uint8Array(w * h);
    const set = (x, y, deep, c, k) => { const i = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || deep < near[i]) return; near[i] = deep; col[i] = c; own[i] = k; };
    const dot = (u, v, z, c, thin) => { const y = u * sin + v * cos; set(Math.round(ox + u * cos - v * sin), Math.round(oy + y - z), y + z, c, (thin || 0) + (front && front(u, v, z) ? 2 : 0)); };
    const man = (u, v, z, src, up) => {
      const d = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, x0 = Math.round(ox + u * cos - v * sin) - (src.width >> 1), y = u * sin + v * cos, foot = up == null ? 2 : up;
      for (let j = 0; j < src.height; j++) for (let i = 0; i < src.width; i++) {
        const q = (j * src.width + i) * 4, z1 = src.height - foot - j + z;
        if (d[q + 3] > 40) set(x0 + i, Math.round(oy + y - z1), y + z1 + 1, C.rgb2hex(d[q], d[q + 1], d[q + 2]), 1);
      }
    };
    emit(dot, man, { cos, sin });
    const rgb = {}, line = C.hex2rgb(LINE), of = (c) => rgb[c] || (rgb[c] = C.hex2rgb(c)), at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h && col[y * w + x] ? own[y * w + x] : 1), body = (x, y) => !(at(x, y) & 1);
    const out = Px.gen(w, h, (x, y) => {
      const c = col[y * w + x];
      return c ? of(c) : body(x - 1, y) || body(x + 1, y) || body(x, y - 1) || body(x, y + 1) ? line : null;
    });
    if (front) out.front = Px.gen(w, h, (x, y) => (col[y * w + x] ? (own[y * w + x] & 2 ? of(col[y * w + x]) : null) : at(x, y - 1) === 2 || at(x - 1, y) === 2 || at(x + 1, y) === 2 ? line : null));
    return out;
  }
  /** 从 a 到 b 每隔 step 一下。 */
  const span = (a, b, step, fn) => { const n = Math.max(1, Math.round((b - a) / step)); for (let i = 0; i <= n; i++) fn(a + (b - a) * i / n, i / n); };
  /** 一根杆：两头的位置。 */
  const pole = (dot, a, b, c, r, thin) => span(0, 1, 0.4 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), (k) => { for (let i = 0; i <= (r || 0); i++) dot(a[0] + (b[0] - a[0]) * k + i, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, c, thin); });
  const cord = (dot, a, b, c) => pole(dot, a, b, c, 0, 1);
  /** 一只箱子、一摞东西：底面中心 (u, v)，长宽高；top 顶面、side 侧面。 */
  function box(dot, u, v, z, l, w, h, top, side, trim) {
    span(-l / 2, l / 2, 0.5, (a) => span(-w / 2, w / 2, 0.5, (b) => dot(u + a, v + b, z + h, trim && (Math.abs(a) < 0.6 || Math.abs(b) > w / 2 - 0.6) ? trim : top)));
    span(0, h, 0.5, (q) => { span(-l / 2, l / 2, 0.5, (a) => { dot(u + a, v - w / 2, z + q, side); dot(u + a, v + w / 2, z + q, side); }); span(-w / 2, w / 2, 0.5, (b) => { dot(u - l / 2, v + b, z + q, side); dot(u + l / 2, v + b, z + q, side); }); });
  }
  /** 一团圆的（坛子、灯笼、球）：c 三个颜色，从亮到暗。 */
  function orb(dot, u, v, z, r, tall, c, f) {
    for (let j = 0; j <= 12; j++) { const t = -Math.PI / 2 + j / 12 * Math.PI, cr = Math.cos(t) * r, n = Math.max(6, Math.ceil(cr * 13)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * f.cos - Math.sin(a) * f.sin, k = -x * 0.7 + Math.sin(t) * 0.8; dot(u + Math.cos(a) * cr, v + Math.sin(a) * cr, z + tall * (1 + Math.sin(t)), c[k > 0.45 ? 0 : k > -0.35 ? 1 : 2]); } }
  }

  /**
   * 船壳。h = { L 长, B 半宽, rim 船帮多高, bow/stern 两头翘多高, blunt/tail 船头、船尾多方（0 尖 … 1 方）, col [亮, 中, 暗], edge 船帮沿, floor 舱底, band 一道彩边 }
   * 返回 { half(u) 那儿半宽, top(u) 船帮多高 }，好往上搭别的。
   */
  function hull(dot, h, f) {
    const R = h.L / 2, half = (u) => { const t = Math.min(1, Math.abs(u) / R), end = u > 0 ? h.blunt : h.tail; return h.B * (end + (1 - end) * (u > 0 ? Math.pow(1 - Math.pow(t, 2.2), 0.82) : Math.pow(1 - Math.pow(t, 2.9), 0.6))); };
    const top = (u) => h.rim + (u > 0 ? h.bow : h.stern) * Math.pow(Math.abs(u) / R, 2.8);
    const face = (nu, nv) => { const x = nu * f.cos - nv * f.sin; return x < -0.35 ? 0 : x < 0.45 ? 1 : 2; };
    span(-R, R, 0.45, (u) => {
      const b = half(u), t = top(u), slope = (half(u + 0.5) - half(u - 0.5));
      for (const s of [-1, 1]) {
        const c = h.col[face(-slope * 0.9, s)], dark = dim(c, 0.18);
        span(0, t, 0.45, (z) => { const flare = 0.74 + 0.26 * Math.sqrt(z / t); dot(u, s * b * flare, z, h.band && z > t - 3.2 && z < t - 1.2 ? h.band : Math.floor(z / 2.4) % 2 ? dark : c); });
        span(b - 1.3, b, 0.4, (v) => dot(u, s * v, t, h.edge));
        span(1.4, t, 0.5, (z) => dot(u, s * (b - 1.4) * (0.78 + 0.22 * z / t), z, dim(h.floor, 0.34)));
      }
      span(-b + 1.6, b - 1.6, 0.5, (v) => dot(u, v * 0.92, 1.4, Math.abs(Math.round(v)) % 4 === 2 ? dim(h.floor, 0.24) : h.floor));
    });
    for (const e of [-1, 1]) {                                          // 船头、船尾那块挡板
      const b = half(e * R), t = top(e * R), c = h.col[face(e, 0)];
      if (b > 0.6) span(-b, b, 0.45, (v) => { span(0, t, 0.45, (z) => dot(e * R, v * (0.74 + 0.26 * Math.sqrt(z / t)), z, c)); dot(e * R, v, t, h.edge); dot(e * (R - 0.8), v, t, h.edge); });
    }
    return { half, top, R };
  }
  /** 船舱上的篷：u0 到 u1，拱起来 tall 高。 */
  function canopy(dot, hu, u0, u1, z, tall, cols, f) {
    span(u0, u1, 0.45, (u) => {
      const b = hu.half((u0 + u1) / 2) - 0.2, end = u - u0 < 1.3 || u1 - u < 1.3;
      span(0, Math.PI, 0.035, (a) => {
        const v = Math.cos(a) * b, h = Math.sin(a) * tall, x = -Math.cos(a) * f.sin, k = x < -0.4 ? 0 : x > 0.5 || (Math.sin(a) < 0.5 && f.cos * Math.cos(a) > 0) ? 2 : 1;
        dot(u, v, z + h, end ? cols[3] : (Math.round(u - u0) % 5 === 0) ? dim(cols[k], 0.24) : Math.round(a * 9 + u) % 4 === 0 ? dim(cols[k], 0.1) : cols[k]);
      });
    });
    span(0, Math.PI, 0.03, (a) => span(0, 1, 0.1, (k) => { for (const u of [u0 + 0.8, u1 - 0.8]) dot(u, Math.cos(a) * hu.half((u0 + u1) / 2) * k, z + Math.sin(a) * tall * k, '#4a3440'); }));
  }

  const BAMBOO = ['#ecd08a', '#d2ac5c', '#a8843e', '#8a6430'], WARMTH = ['#ff9a5a', '#e2483a', '#a82a28'];
  // 船坞每一级的船：多长、多宽、船身什么颜色
  const RIG = [null,
    { L: 42, B: 7.2, rim: 4.4, bow: 6, stern: 3.4, blunt: 0.16, tail: 0.42, col: ['#c08a54', '#a8703f', '#83512f'], edge: PALE, floor: '#b98958' },
    { L: 46, B: 8.2, rim: 4.8, bow: 6.4, stern: 3.6, blunt: 0.16, tail: 0.42, col: ['#c08a54', '#a8703f', '#83512f'], edge: PALE, floor: '#b98958', band: '#c8553d' },
    { L: 48, B: 8.6, rim: 5, bow: 7, stern: 4, blunt: 0.15, tail: 0.42, col: ['#c08a54', '#a8703f', '#83512f'], edge: PALE, floor: '#b98958', band: '#c8553d' },
    { L: 50, B: 9, rim: 5.4, bow: 7.4, stern: 4.4, blunt: 0.15, tail: 0.42, col: ['#c08a54', '#a8703f', '#83512f'], edge: PALE, floor: '#b98958', band: '#c8553d' },
    { L: 54, B: 9.6, rim: 5.8, bow: 8.4, stern: 5, blunt: 0.14, tail: 0.42, col: ['#b8644a', '#9c4a3a', '#74332e'], edge: GOLD, floor: '#b98958', band: GOLD },
  ];
  const DIRS = ['right', 'down', 'down', 'down', 'left', 'up', 'up', 'up'];
  /** 朝着 ang 的人脸往哪边：偏左右一点就算左右。 */
  const facing = (ang) => { const a = Math.atan2(Math.sin(ang), Math.cos(ang)); return Math.abs(a) < 0.9 ? 'right' : Math.abs(a) > Math.PI - 0.9 ? 'left' : a > 0 ? 'down' : 'up'; };
  A.HEADINGS = 16;
  const BOX = 92, OX = 46, OY = 58;                                      // 船的画布多大、船心在哪
  /**
   * 她的船。o = { lv 船坞几级, ang 朝向, step 划桨 0–3（不划是 -1）, her 她的样子, mate 同船的人的样子, food 舱里看得见几只食盒 0–3, furl 帆收着, front 近处的船帮单剪一张（剧情画用） }
   * 返回 { c, ax, ay 船心, lamp 船灯在画布哪儿, fire 炉子在哪儿 }
   */
  A.boat = (o) => {
    const n = A.HEADINGS, i = ((Math.round(o.ang / (Math.PI * 2 / n)) % n) + n) % n;
    const key = ['boat', o.lv, i, o.step, o.food || 0, (o.furl ? 1 : 0) + (o.front ? 2 : 0), o.her ? JSON.stringify(o.her) : '', o.mate ? JSON.stringify(o.mate) : ''].join(':');
    return memo(key, () => {
      const ang = i * Math.PI * 2 / n, lv = o.lv, q = RIG[lv], face = facing(ang);
      const at = (u, v, z) => ({ x: Math.round(OX + u * Math.cos(ang) - v * Math.sin(ang)), y: Math.round(OY + u * Math.sin(ang) + v * Math.cos(ang) - z) });
      const R = q.L / 2, stand = lv >= 2 ? -R + 9.5 : -6, stern = -R + 2;
      // 帆往哪边撇：挑正对着看得见的那一边；朝着人开的时候撇开一点，别挡着她的脸
      const tilt = 0.62 + 0.5 * Math.pow(Math.max(0, Math.sin(ang)), 4), side = Math.abs(Math.cos(ang - tilt)) >= Math.abs(Math.cos(ang + tilt)) ? 1 : -1;
      const lampAt = lv >= 5 ? [R - 2, 0, 17] : lv >= 2 ? [R - 3, 0, 14] : [R - 3, 0, 13];
      const c = solid(BOX, BOX, OX, OY, ang, (dot, man, f) => {
        const h = hull(dot, q, f), rim = q.rim;
        for (const u of lv >= 2 ? [R * 0.62] : [R * 0.5, -R * 0.62]) span(u - 1.3, u + 1.3, 0.4, (a) => span(-h.half(u) + 1, h.half(u) - 1, 0.4, (v) => dot(a, v, rim - 1.4, WOODL)));      // 坐板
        for (const s of [-1, 1]) span(0, 6.3, 0.2, (a) => { const r = 1.5; span(0, r, 0.4, (k) => { const u = R * 0.74 + Math.cos(a) * k, v = s * (h.half(R * 0.74) + 0.3), z = h.top(R * 0.74) - 2.6 + Math.sin(a) * k; dot(u, v, z, k > 0.8 ? '#fff8e8' : LINE); }); });      // 船眼
        // 食盒：码在船舱里
        for (let k = 0; k < (o.food || 0); k++) { const u = lv >= 2 ? R * 0.62 - k * 4.6 : R * 0.5 - 4 - k * 4.4; box(dot, u, k % 2 ? 1.6 : -1.6, 1.4, 4, 4.4, 4.4, '#e8705a', '#b83a34', GOLD); }
        if (lv >= 2) canopy(dot, h, -R * 0.42, R * 0.3, rim - 0.6, lv >= 5 ? 9.4 : 8.6, BAMBOO, f);
        if (lv >= 3) {
          const m = R * 0.36, boom = 13, peak = 36, len = R * 0.98;
          pole(dot, [m, 0, 1], [m, 0, peak + 1.5], WOODD, 1);
          const cu = -Math.cos(tilt), cv = side * Math.sin(tilt), face2 = (cu * f.sin + cv * f.cos) > 0;
          span(0, 1, 0.012, (a) => {
            const reach = len * a, up = o.furl ? boom + 3.4 - Math.abs(Math.sin(a * 16)) : boom + (peak - boom) * (1 - a), belly = Math.sin(a * Math.PI) * 2.2 * side;
            span(boom - 1, up, 0.45, (z) => { const u = m + cu * reach, v = cv * reach + belly * Math.sin((z - boom) / (peak - boom) * Math.PI); dot(u, v, z, z > up - 1.3 ? '#d8b878' : z < boom ? WOOD : a > 0.92 || Math.floor((z - boom) / 5) % 2 === 0 && (z - boom) % 5 < 0.6 ? '#e2cf9e' : lv >= 5 && z > boom + 3 && z < boom + 8 ? '#d8503e' : face2 ? '#fffaf0' : '#f2e4c4'); });
          });
          span(0, 5, 0.4, (k) => dot(m + cu * k, cv * k, peak + 1.4 - Math.abs(Math.sin(k)) * 0.8, '#e2483a'));      // 桅顶一面小旗
        }
        if (lv >= 4) {                                                   // 暖炉：一只红泥小炉，炉膛亮着
          const u = R * 0.5, v = h.half(R * 0.5) * 0.3;
          orb(dot, u, v, 1.4, 3.2, 2.6, ['#d88a64', '#b8603f', '#8a402c'], f); orb(dot, u, v, 5.6, 2.2, 0.8, ['#fff2a0', '#ffb84a', '#ff8a2e'], f);
        }
        // 船灯
        const [lu, lv0, lz] = lampAt;
        pole(dot, [lu - 1.4, lv0, h.top(lu) - 1], [lu - 1.4, lv0, lz + 3], lv >= 5 ? '#c8902a' : WOODD);
        pole(dot, [lu - 1.4, lv0, lz + 3], [lu + 0.8, lv0, lz + 3], lv >= 5 ? '#c8902a' : WOODD);
        orb(dot, lu + 0.6, lv0, lz - (lv >= 5 ? 3.6 : 2.4), lv >= 5 ? 2.9 : 2, lv >= 5 ? 2.6 : 1.9, lv >= 5 ? ['#fffbe0', '#ffe27a', '#ffb84a'] : ['#ffe27a', '#ffa04a', '#e8603a'], f);
        if (lv >= 5) orb(dot, lu + 0.6, lv0, lz + 1, 2, 0.6, ['#ffe49a', '#e8b23a', '#a8741e'], f);
        // 桨：两边一支，插水、拉到底、提起来
        const swing = [0.62, 0.05, -0.55, 0.1][o.step < 0 ? 3 : o.step], dip = o.step < 0 ? 1 : o.step === 3 ? 4.5 : -0.6;
        if (!o.front) for (const s of [-1, 1]) {
          const u0 = stand + 3.5, b = h.half(u0), z0 = h.top(u0) + 0.6, r = 15, u1 = u0 + Math.sin(swing) * r, v1 = s * (b + Math.cos(swing) * r * 0.86);
          pole(dot, [u0 - Math.sin(swing) * 4, s * (b - 4), z0 + 2.4], [u1, v1, dip], '#c89458');
          span(0.72, 1, 0.03, (k) => { for (const w of [-0.9, 0, 0.9]) dot(u0 + (u1 - u0) * k + Math.cos(swing) * w, s * b + (v1 - s * b) * k - s * Math.sin(swing) * w, z0 + (dip - z0) * k, w < 0 ? PALE : WOODL); });
        }
        if (o.mate) man(lv >= 2 ? R * 0.58 : R * 0.42, 0, 1.4, S.char(o.mate)[face === 'up' ? 'up' : face === 'down' ? 'down' : face][0]);
        if (o.her) man(stand, 0, 1.4, S.char(o.her)[face][o.step < 0 ? 0 : [1, 0, 2, 0][o.step]]);
      }, o.front ? (u, v) => v > 0 && Math.abs(v) > q.B * 0.3 : null);
      const fire = lv >= 4 ? at(R * 0.5, q.B * 0.3, 7) : null;
      return { c, ax: OX, ay: OY, lamp: at(lampAt[0] + 0.6, lampAt[1], lampAt[2]), fire, stern: at(stern, 0, 0) };
    });
  };

  // ---------- 六盏灯底下的人 ----------
  const CREW = (n, col) => Object.assign({}, S.plain(n * 17 + 5), { style: 'short', skin: 2 + n % 2, shirt: undefined, shirtColor: col, pants: n % 4, hat: 'band', hatColor: '#c8353f' });
  /** 六盏灯的人，剧情大图里也是这副模样。 */
  A.WHO = {
    郑伯: { skin: 2, hair: 4, style: 'short', shirtColor: '#5f86a0', pants: 1, hat: 'straw', beard: true },
    郑婆: { skin: 1, hair: 4, style: 'bun', shirtColor: '#c0705a', pantsColor: '#6a4a5a', cut: 'dress', apron: true },
    阿螺: { skin: 3, hair: 1, style: 'fringe', shirtColor: '#3fa8a0', pantsColor: '#2f6f7a', hat: 'band', hatColor: '#ff7a5a' },
    钱管事: { skin: 1, hair: 1, style: 'short', shirtColor: '#4f7a5a', pantsColor: '#3f6248', cut: 'robe', hat: 'cap', hatColor: '#3a3444' },
    墨先生: { skin: 0, hair: 4, style: 'short', shirtColor: '#e6e6ee', pantsColor: '#a8acc4', cut: 'robe', hat: 'scholar', hatColor: '#3a3a4e', beard: true },
    海上飞: { skin: 2, hair: 1, style: 'short', shirtColor: '#3a3a4c', pantsColor: '#7a2f34', hat: 'band', hatColor: '#e2483a', beard: true },
    冯伯: { skin: 2, hair: 4, style: 'short', shirtColor: '#7a6f94', pantsColor: '#5f567a', cut: 'robe', hat: 'cap', hatColor: '#8a5a3a', beard: true },
  };
  /** 广顺号上的水手、海上飞的弟兄。 */
  A.hand = (i) => CREW(i, ['#6f8fb8', '#b98952', '#7a9a6a', '#c8a05a', '#8a7ab0'][i % 5]);
  A.mate = (i) => Object.assign(CREW(i + 40, ['#54465a', '#6a4a44', '#46505f', '#5f5440'][i % 4]), { hatColor: '#2f2a3a' });

  // ---------- 六盏灯的船 ----------
  let bare = false;                                                       // 正搭一条没有人的船（剧情画里人单画）
  const folk = (man, u, v, z, look, dir, step) => bare || man(u, v, z, S.char(look)[dir][step || 0]);
  /** 挑着灯的杆：灯挂在 (u + 5, z1) 往下。 */
  function lantern(dot, man, u, v, z0, z1) {
    pole(dot, [u, v, z0], [u, v, z1 + 1], WOODD, 1); pole(dot, [u, v, z1 + 1], [u + 5, v, z1 + 1], WOODD);
    man(u + 5, v, z1 - 12, X.lamp(), 0);
  }
  /** 一只大口的筐，里头冒尖的是 fill。 */
  const creel = (dot, u, v, z, r, fill, f) => { orb(dot, u, v, z, r, r * 0.7, ['#e2c078', '#c09a50', '#94703a'], f); orb(dot, u, v, z + r * 0.8, r * 0.86, r * 0.34, fill, f); };
  const VESSEL = {
    /** 老两口的小钓船：背对背坐着，一人一根竿，篷子上晒着墨鱼。 */
    zheng(k) {
      return { w: 124, h: 96, ox: 62, oy: 64, ang: 0.1, lamps: [[4, -3, 30, 46]], emit(dot, man, f) {
        const h = hull(dot, { L: 62, B: 11, rim: 6, bow: 7, stern: 5, blunt: 0.24, tail: 0.46, col: ['#8fb0a8', '#6f938e', '#4f6f70'], edge: PALE, floor: '#b98958', band: '#e2cf9e' }, f);
        canopy(dot, h, -27, -13, 5.6, 10.6, BAMBOO, f);
        lantern(dot, man, -1, -3, 2, 36);
        cord(dot, [-13, -3, 17], [-1, -3, 27], '#cbb890');
        for (const [u, z] of [[-10.6, 18], [-7.4, 21], [-4.2, 24]]) { span(0, 4.4, 0.4, (q) => span(-1.2, 1.2, 0.4, (d) => { if (Math.abs(d) <= 1.3 - q * 0.12) dot(u + d, -2, z - q, q > 3 ? '#e3a8c4' : '#fdf0f6'); })); }      // 晒着的墨鱼
        folk(man, -5, 1.6, 1.6, A.WHO.郑伯, 'left'); folk(man, 9, 1.6, 1.6, A.WHO.郑婆, 'right');
        const bob = k ? 1.6 : 0;
        if (!bare) for (const [u, s] of [[-7, -1], [11, 1]]) { cord(dot, [u, 8, 13], [u + s * 33, 10, 31 + bob * s], '#d9a45c'); cord(dot, [u, 8, 12.2], [u + s * 16, 9, 20], '#a8703f'); cord(dot, [u + s * 33, 10, 31 + bob * s], [u + s * 34, 12, 0], '#a9c8dc'); }
        creel(dot, 22, -2, 1.6, 3.6, ['#fdf0f6', '#f0cfe0', '#d99cbb'], f);
      } };
    },
    /** 阿螺的船：灯，绷直的绳子。人多半在水底下；船靠近了她才上来。 */
    luo(k, up) {
      return { w: 92, h: 92, ox: 46, oy: 60, ang: -0.14, lamps: [[18, 0, 25, 44]], emit(dot, man, f) {
        const h = hull(dot, { L: 50, B: 10, rim: 5.4, bow: 6, stern: 4, blunt: 0.2, tail: 0.44, col: ['#e0b070', '#c08a50', '#946438'], edge: '#ffe6b0', floor: '#c89a62', band: '#3fa8a0' }, f);
        lantern(dot, man, 13, 0, 2, 31);
        span(-h.half(-8) + 1, h.half(-8) - 1, 0.4, (v) => span(-9.4, -6.6, 0.4, (u) => dot(u, v, 5, WOODL)));
        creel(dot, -17, 1.6, 1.6, 3.6, ['#fffaf0', '#f0dce8', '#d6aec4'], f);
        box(dot, 0, -4, 1.5, 7, 4.4, 3, '#ff9a7a', '#d8604a', '#ffe0c8');
        orb(dot, 7, 3, 1.6, 2.2, 1.6, ['#8ad8d0', '#3fa8a0', '#2a7a78'], f);
        const u = 1, v = h.half(1);                                       // 船帮上拴着的绳子，直直地往水里去
        orb(dot, u, v - 0.6, 6, 1.4, 0.8, ['#fff3c0', '#e0c880', '#a88a4a'], f);
        pole(dot, [u, v + 0.6, 7], [u + 2, v + 13 + (k ? 0.8 : 0), 0], '#f2dc9a', 0, 1); pole(dot, [u + 1, v + 0.6, 7], [u + 3, v + 13 + (k ? 0.8 : 0), 0], '#b89a58', 0, 1);
        if (up) folk(man, -3, 2, 1.6, A.WHO.阿螺, 'down');
      } };
    },
    /** 广顺号：三根桅、一船人，船尾高高的一层楼。 */
    qian(k) {
      return { w: 214, h: 178, ox: 106, oy: 138, ang: 0.05, lamps: [[-59, 0, 40, 40], [62, 0, 34, 40], [2, 14, 34, 34]], emit(dot, man, f) {
        const col = ['#b87a4a', '#96593a', '#6c3c30'], h = hull(dot, { L: 142, B: 20, rim: 14, bow: 16, stern: 14, blunt: 0.2, tail: 0.6, col, edge: GOLD, floor: '#c0905c', band: '#c8433a' }, f), deck = 9;
        span(-52, 58, 0.5, (u) => { const b = h.half(u) - 1.6; span(-b, b, 0.5, (v) => dot(u, v, deck, Math.abs(Math.round(v)) % 5 === 2 ? '#a87848' : '#c89a64')); });
        // 船尾的楼
        span(-68, -44, 0.5, (u) => { const b = h.half(u) - 1; span(-b, b, 0.5, (v) => dot(u, v, 25, Math.abs(Math.round(v)) % 5 === 2 ? '#8f5f3a' : '#b98958')); for (const s of [-1, 1]) span(deck, 25, 0.5, (z) => dot(u, s * b, z, z > 15 && z < 21 && Math.round(u + 68) % 7 < 4 && Math.round(u + 68) % 7 > 0 ? '#ffd98a' : z > 23.6 ? '#c8433a' : '#8a5238')); for (const s of [-1, 1]) span(25, 30, 1.2, (z) => { if (z > 29 || Math.round(u) % 4 === 0) dot(u, s * b, z, z > 29 ? GOLD : '#c8433a'); }); });
        span(-h.half(-44) + 1, h.half(-44) - 1, 0.5, (v) => span(deck, 25, 0.5, (z) => dot(-44, v, z, Math.abs(v) < 4 && z < 21 ? '#4a2c2c' : z > 23.6 ? '#c8433a' : '#96593a')));
        // 三面大帆：一格一格的竹撑
        for (const [m, w, z0, z1, c] of [[-30, 34, 36, 66, 0], [6, 50, 38, 86, 1], [44, 32, 36, 64, 0]]) {
          pole(dot, [m, 0, deck], [m, 0, z1 + 5], WOODD, 1);
          span(-0.36, 0.64, 0.009, (a) => span(z0, z1 - (a < 0 ? 0 : a * 10) + (a < 0 ? a * 14 : 0), 0.5, (z) => { const r = Math.round(z - z0 + a * 6) % 8, puff = Math.sin((a + 0.36) * Math.PI) * 3; dot(m + a * w, a * w * 0.3 + puff, z, r === 0 ? '#8a4f34' : a > 0.6 || a < -0.33 ? '#a8603c' : r < 4 ? (c ? '#f0c48a' : '#e6b87e') : (c ? '#e2b074' : '#d8a468')); }));
          for (let q = 0; q < 6; q += 0.4) dot(m + q, q * 0.3, z1 + 4 - Math.abs(Math.sin(q)) * 0.8, '#e2483a');
        }
        span(0, Math.PI * 2, 0.05, (a) => span(0, 6.4, 0.4, (r) => dot(8 + Math.cos(a) * r, 6.4 + 2, 63 + Math.sin(a) * r, r > 5.4 ? '#c8433a' : '#fff3d6')));      // 帆上一个「广」字
        for (const [u, z] of [[8, 67.4], [8, 66.4]]) dot(u, 9, z, '#a82a28');
        span(4.6, 11.4, 0.4, (u) => dot(u, 9, 65.4, '#a82a28')); span(58.6, 65.4, 0.4, (z) => dot(4.8 - (65.4 - z) * 0.18, 9, z, '#a82a28'));
        // 货
        for (const [u, v, l, w, q, a, b] of [[24, -8, 12, 9, 9, '#d7a468', '#a8703f'], [25, -9, 8, 7, 15, '#e2b880', '#b98958'], [-16, -9, 11, 9, 8, '#d7a468', '#a8703f'], [54, -2, 9, 8, 7, '#d7a468', '#a8703f']]) box(dot, u, v, deck, l, w, q, a, b, '#f2d4a0');
        orb(dot, 36, -7, deck, 4.6, 4.4, ['#a8c8d4', '#7fa8b8', '#56808f'], f); orb(dot, -28, -9, deck, 4.2, 4, ['#a8c8d4', '#7fa8b8', '#56808f'], f);
        // 一人一只碗
        [[-37, 3], [-26, 8], [-14, 3], [-4, 9], [20, 8], [31, 3], [42, 8], [53, 2]].forEach(([u, v], i) => {
          const up = (i + k) % 3 === 0 ? 1.4 : 0;
          folk(man, u, v, deck + up, A.hand(i), i % 3 === 1 ? 'left' : i % 3 === 2 ? 'right' : 'down');
          const x = u + (i % 3 === 1 ? -4 : i % 3 === 2 ? 4 : 0);
          if (!bare) span(-2.4, 2.4, 0.4, (a) => { dot(x + a, v + 6, deck + 13.4 + up, '#fff8e8'); dot(x + a * 0.9, v + 6, deck + 12.4 + up, '#6f9fc4'); dot(x + a * 0.6, v + 6, deck + 11.4 + up, '#4f7a9c'); });
        });
        folk(man, 8, 12, deck, A.WHO.钱管事, 'down');
        if (!bare) span(-3, 3, 0.4, (a) => span(0, 3.4, 0.4, (z) => dot(8 + a, 18, deck + 10 + z, Math.abs(a) < 0.4 ? '#c8b48a' : '#fffaf0')));      // 手里的账本
        for (const [u, z] of [[-64, 46], [57, 40]]) lantern(dot, man, u, 0, u < 0 ? 25 : 16, z);
        span(0, 1, 0.02, (a) => { const u = -40 + a * 80; if (Math.round(a * 50) % 8 === 0) orb(dot, u, h.half(u) - 0.4, h.top(u) - 6 + 0.4, 1.8, 1.7, ['#ffe27a', '#ff8a3a', '#d8402e'], f); });      // 船帮上一溜小灯
      } };
    },
    /** 墨先生的画船：一把大伞，一张桌子，一卷画到一半的海图。 */
    mo(k) {
      return { w: 110, h: 100, ox: 55, oy: 68, ang: -0.08, lamps: [[-20, 0, 24, 42]], emit(dot, man, f) {
        const h = hull(dot, { L: 60, B: 12, rim: 5.4, bow: 6, stern: 5, blunt: 0.3, tail: 0.5, col: ['#a89ab8', '#83769a', '#5c5174'], edge: '#e8dcf0', floor: '#b0916e', band: '#4a4a6e' }, f);
        lantern(dot, man, -25, 0, 2, 30);
        // 桌子和图
        box(dot, 6, 3, 1.6, 22, 10.6, 8, '#a86a48', '#7a4634', '#c98a5e');
        span(-9, 9, 0.4, (u) => span(-4, 4, 0.4, (v) => dot(6 + u, 3 + v, 10.2, Math.abs(u) > 8 ? '#c89a62' : '#fbf0d4')));
        for (const [u, v, c] of [[-5, -2, '#4f8fb8'], [-4, -1, '#4f8fb8'], [-3, -1, '#4f8fb8'], [-2, 0, '#4f8fb8'], [-1, 1, '#4f8fb8'], [0, 1, '#4f8fb8'], [1, 2, '#4f8fb8'], [3, -2, '#7a9a7a'], [4, -2, '#7a9a7a'], [4, -1, '#7a9a7a'], [6, 1, '#e8a83a'], [5, 1, '#e8a83a'], [7, 1, '#e8a83a'], [6, 0, '#e8a83a'], [6, 2, '#e8a83a'], [-6, 2, '#c8553d'], [-5, 2, '#c8553d']]) span(0, 0.7, 0.35, (e) => dot(6 + u + e, 3 + v, 10.6, c));
        orb(dot, 15.4, 0, 10, 1.5, 1.2, ['#6a6a86', '#4a4a62', '#2f2f44'], f); pole(dot, [14, 5, 10], [17, 5.6, 15], '#e8dcc0');      // 砚台、笔
        folk(man, 2, -5.6, 3, A.WHO.墨先生, 'down');
        if (!bare) cord(dot, [k ? 9 : 7, 3, 11], [6, 0, 17], '#5a3520');                  // 手里的笔一点一点地动
        // 伞：撑在他头顶偏后
        const uu = 6, vv = -8, top = 42, r = 20;
        pole(dot, [uu, vv, 1.6], [uu, vv, top + 2], '#8a6430', 1);
        span(0, 1, 0.022, (q) => { const cr = r * q, n = Math.max(6, Math.ceil(cr * 7)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, z = top - q * q * 8, x = Math.cos(a) * f.cos - Math.sin(a) * f.sin, rib = Math.abs(Math.sin(a * 6)) < 0.16; dot(uu + Math.cos(a) * cr, vv + Math.sin(a) * cr * 0.7, z, q > 0.93 ? '#8a5a3a' : rib ? '#c8a878' : q > 0.55 && q < 0.68 ? '#7a90b8' : x < -0.2 ? '#fff6e0' : x < 0.5 ? '#f2e2c0' : '#d8c29c'); } });
        orb(dot, uu, vv, top - 0.4, 1.6, 1.4, ['#c98a5e', '#a86a48', '#7a4634'], f);
      } };
    },
    /** 海上飞的黑旗船：旗是凶的，人排得齐齐的。 */
    cai(k) {
      return { w: 142, h: 128, ox: 70, oy: 92, ang: 0.08, lamps: [[36, 0, 32, 42], [-30, 0, 28, 36]], emit(dot, man, f) {
        const h = hull(dot, { L: 88, B: 14.5, rim: 8, bow: 15, stern: 8, blunt: 0.1, tail: 0.5, col: ['#6a5a6a', '#4e4354', '#342c40'], edge: '#c8433a', floor: '#9a7452', band: '#c8433a' }, f), deck = 4;
        span(-36, 34, 0.5, (u) => { const b = h.half(u) - 1.6; span(-b, b, 0.5, (v) => dot(u, v, deck, Math.abs(Math.round(v)) % 4 === 1 ? '#80603f' : '#a07c56')); });
        pole(dot, [-12, -4, deck], [-12, -4, 70], '#5a3f34', 1);
        span(0, 1, 0.011, (a) => span(0, 20, 0.45, (q) => {                 // 黑旗：白鱼骨，边上撕破了
          const wave = Math.sin(a * 6 + (k ? 1.6 : 0)) * 1.8, u = -11 + a * 30, z = 68 - q - a * 2 + wave * 0.5; if (a > 0.93 && Math.floor(q / 3) % 2) return;
          const x = a * 30 - 15, y = q - 10, bone = (Math.abs(y) < 0.8 && x > -8 && x < 7) || ([-5, -2, 1, 4].some((c) => Math.abs(x - c + Math.abs(y) * 0.3) < 0.7) && Math.abs(y) < 4.6) || Math.hypot(x + 9, y) < 3 || (x > 6 && x < 10 && Math.abs(y) < (x - 5.4));
          dot(u, -4 + wave, z, bone && !(Math.hypot(x + 9.6, y + 0.6) < 0.9) ? '#f4eee0' : a * 30 % 9 < 1 ? '#3a3348' : '#262133');
        }));
        [[-28, 2, 0], [-16, 6, 1], [16, 6, 2], [27, 2, 3]].forEach(([u, v, i]) => folk(man, u, v, deck + ((i + k) % 2 ? 0.8 : 0), A.mate(i), u < 0 ? 'right' : 'left'));
        folk(man, 0, 8.6, deck, A.WHO.海上飞, 'down');
        box(dot, 3, -7, deck, 10, 7, 7, '#d7a468', '#a8703f', '#f2d4a0');
        box(dot, 16, -7, deck, 7, 6, 5, '#c8553d', '#8f2a28', GOLD);
        lantern(dot, man, 31, 0, 12, 38); lantern(dot, man, -35, 0, 8, 34);
      } };
    },
  };
  // 挡在人前头的：近处的船帮；墨先生还隔着一张桌子
  const NEAR = { zheng: (u, v) => v > 5, luo: (u, v) => v > 5, cai: (u, v) => v > 11, qian: (u, v) => v > 15, mo: (u, v, z) => v > 9.4 || (u > -5.6 && u < 17.6 && v > -2.6 && v < 8.6 && z > 2.2 && z < 17) };
  /** 一盏灯的船。k 0/1 两帧，up 是阿螺上来了，empty 是不画人（近处的船帮另剪一张在 c.front 上）。返回 { c, ax, ay 船心, lamps:[{ x, y（离船心）, r }] }。 */
  A.vessel = (id, k, up, empty) => memo(['vessel', id, k ? 1 : 0, up ? 1 : 0, empty ? 1 : 0].join(':'), () => {
    const q = VESSEL[id](k ? 1 : 0, up), cos = Math.cos(q.ang), sin = Math.sin(q.ang), near = NEAR[id];
    bare = !!empty;
    const c = solid(q.w, q.h, q.ox, q.oy, q.ang, q.emit, empty ? near : null);
    bare = false;
    return { c, ax: q.ox, ay: q.oy, lamps: q.lamps.map(([u, v, z, r]) => ({ x: Math.round(u * cos - v * sin), y: Math.round(u * sin + v * cos - z), r })) };
  });

  // ---------- 礁石、石头塔 ----------
  /** 一块高高低低的石头地：high(u, v) 是多高（没有就给负数），shade(亮不亮 0–3, z, u, v) 上什么颜色。 */
  function crag(dot, ru, rv, high, shade) {
    const line = (r) => { const at = [-r - 1.2, -r - 0.6]; for (let q = -r; q < r + 1.8; q += 0.6) at.push(q); return at; };      // 两头多两格：看坡朝哪边，要瞧隔两格的高低
    const us = line(ru), vs = line(rv), tall = us.map((u) => vs.map((v) => high(u, v)));
    for (let i = 2; i < us.length - 2; i++) for (let j = 2; j < vs.length - 2; j++) {
      const u = us[i], v = vs[j], z = tall[i][j];
      if (z <= 0) continue;
      const nx = tall[i - 2][j] - tall[i + 2][j], ny = tall[i][j - 2] - tall[i][j + 2], k = nx * -0.5 + (2.4 - Math.max(0, ny)) * 0.42, tone = k > 1.35 ? 0 : k > 0.55 ? 1 : k > -0.3 ? 2 : 3;
      const drop = Math.min(z, Math.max(0.6, Math.abs(ny) * 0.6 + 0.6));
      for (let q = z - drop; q <= z; q += 0.55) dot(u, v, q, shade(tone, q, u, v));
    }
  }
  const SLATE = ['#b9c4d2', '#8e9bb0', '#67748c', '#465068'], WET = ['#5f7088', '#4d5d78', '#3b4a64', '#2c3850'];
  /** 礁石：r 几格，v 哪一种样子。画布正中偏下是石头的中心。 */
  A.rock = (r, v) => memo(`rock:${v}:${Math.round(r * 8)}`, () => {
    const R = Math.round(r * 8) * 2, w = R * 2 + 14, h = R * 2 + Math.round(R * 0.9) + 14, h2 = (a, b) => G.hash2(a + v * 13, b + 5);
    // 几块多面的石头挤在一处：每块是一圈斜面切出来的，顶上再削平
    const lumps = [[0, 0, 0.8, 0.86], [0.5, 0.16, 0.5, 0.5], [-0.46, 0.3, 0.52, 0.42], [-0.2, -0.5, 0.5, 0.66], [0.34, -0.42, 0.44, 0.36]].slice(0, [4, 3, 5, 4][v]).map(([x, y, q, t], k) => {
      const turn = v * 0.7, X = (x * Math.cos(turn) - y * Math.sin(turn)) * R, Y = (x * Math.sin(turn) + y * Math.cos(turn)) * R, sides = [];
      for (let i = 0; i < 7; i++) { const a = (i + h2(i, k) * 0.7) / 7 * 6.283; sides.push([Math.cos(a), Math.sin(a), q * R * (0.82 + 0.3 * h2(i + 9, k)), 0.7 + 1.5 * h2(i + 3, k + 2)]); }
      return { X, Y, sides, t: t * R * (0.8 + 0.3 * h2(k, 1)), lean: [(h2(k, 7) - 0.5) * 0.5, (h2(k, 8) - 0.3) * 0.5] };
    });
    const high = (u, q) => {
      const e = Math.hypot(u, q) / (R * (0.95 + 0.06 * Math.sin(Math.atan2(q, u) * 5 + v * 2)));
      if (e >= 1) return -1;
      let z = 1.4 + (1 - e) * 5;
      for (const l of lumps) { let m = l.t + (u - l.X) * l.lean[0] + (q - l.Y) * l.lean[1]; for (const [cx, cy, d, k] of l.sides) m = Math.min(m, (d - (u - l.X) * cx - (q - l.Y) * cy) * k); z = Math.max(z, m); }
      return Math.min(z, 2 + (1 - e) * R * 2.4);
    };
    return { c: solid(w, h, w / 2, h - R - 6, 0, (dot) => crag(dot, R, R, high, (tone, z, u, q) => z < 2.6 ? WET[tone] : z < 4.4 && G.hash2(Math.round(u) + 90, Math.round(q) + 90) < 0.55 ? ['#7fae86', '#5f8f70', '#467058', '#345444'][tone] : G.hash2(Math.round(u * 0.6) + 40, Math.round(z * 0.7) + v) < 0.1 ? SLATE[Math.min(3, tone + 1)] : SLATE[tone])), ax: w / 2, ay: h - R - 6 };
  });
  /** 冯伯的石头塔：塔底一扇小门，边上一口钟，塔顶的灯。k 两帧，lit 灯点着。 */
  A.tower = (k, lit) => memo(`tower:${k ? 1 : 0}:${lit ? 1 : 0}`, () => {
    const w = 150, h = 214, ox = 72, oy = 158, tall = 96, cx = 4, cy = -10;
    const flat = (u, v) => { const e = Math.hypot(u / (53 + 3 * Math.sin(Math.atan2(v, u) * 4)), v / (37 + 2.4 * Math.sin(Math.atan2(v, u) * 7 + 1))); return e >= 1 ? -1 : Math.min(8 + 0.7 * Math.sin(u * 0.4) * Math.cos(v * 0.5), 1.4 + (1 - e) * 40) + (G.hash2(Math.round(u / 7) + 60, Math.round(v / 6) + 60) < 0.16 && e > 0.55 ? 3 : 0); };
    const c = solid(w, h, ox, oy, 0, (dot, man, f) => {
      crag(dot, 58, 42, flat, (tone, z, u, v) => (z < 2.6 ? WET[tone] : z < 4.6 ? ['#7fae86', '#5f8f70', '#467058', '#345444'][tone] : z > 7 && tone < 2 && G.hash2(Math.round(u / 3) + 20, Math.round(v / 3) + 20) < 0.42 ? ['#a9c48a', '#8fb074', '#74965e', '#58784a'][tone] : SLATE[tone]));
      // 塔身：一圈一圈的石头
      span(7, tall, 0.5, (z) => {
        const r = 19 - 5.4 * (z / tall) + (z < 11 ? 1.6 : 0), row = Math.floor(z / 6);
        for (let a = 0; a <= Math.PI; a += 0.028) {
          const x = Math.cos(a), seam = z % 6 < 0.9 || (Math.round(a * 11.4 + (row % 2) * 1.8) % 4 === 0 && Math.abs(a * 11.4 + (row % 2) * 1.8 - Math.round(a * 11.4 + (row % 2) * 1.8)) < 0.16), q = -x;
          const tone = q > 0.5 ? 0 : q > -0.15 ? 1 : q > -0.65 ? 2 : 3;
          dot(cx + x * r, cy + Math.sin(a) * r, z, seam ? ['#c9bfa8', '#a89c8c', '#84798a', '#5f5670'][tone] : ['#f2e8d0', '#d9ccb4', '#aca0a0', '#7f748a'][tone]);
        }
      });
      const wall = (z) => 19 - 5.4 * (z / tall) + (z < 11 ? 1.6 : 0);
      // 红腰带一圈，窗子两扇，小门一扇
      for (let a = 0.02; a < Math.PI; a += 0.03) span(62, 68, 0.5, (z) => dot(cx + Math.cos(a) * (wall(z) + 0.4), cy + Math.sin(a) * (wall(z) + 0.4), z, -Math.cos(a) > 0.5 ? '#e8705a' : -Math.cos(a) > -0.3 ? '#c8553d' : '#8f3a3c'));
      for (const z0 of [36, 76]) span(-3, 3, 0.45, (u) => span(z0, z0 + 8 - Math.abs(u) * 0.5, 0.5, (z) => dot(cx + u, cy + wall(z) + 1, z, Math.abs(u) > 2.4 || z < z0 + 1 ? '#6a5a5a' : '#ffd98a')));
      span(-6, 6, 0.45, (u) => span(8, 25 - (u * u) * 0.14, 0.5, (z) => dot(cx - 2 + u, cy + wall(10) + 1, z, Math.abs(u) > 4.6 || z > 23.6 - (u * u) * 0.14 ? '#7f748a' : Math.abs(u + 3) < 0.6 && z > 14 && z < 16 ? GOLD : Math.round(u + 6) % 3 === 0 ? '#5a3520' : '#8a5630')));
      span(0, 4, 0.5, (q) => span(-7 - q, 7 + q, 0.5, (u) => dot(cx - 2 + u, cy + wall(10) + 3 + q * 3, 8.6 - q * 1.2, Math.round(q * 2) % 2 ? '#c9bfa8' : '#a89c8c')));      // 门前的石阶
      // 塔顶：一圈栏杆，玻璃灯房，尖顶
      for (let r = 0; r < 20; r += 0.6) for (let a = 0; a < 6.283; a += 0.5 / Math.max(1, r)) dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, tall + 1, r > 18.4 ? '#c8553d' : '#c9bfa8');
      for (let a = 0; a < 6.283; a += 0.03) { const x = cx + Math.cos(a) * 19, y = cy + Math.sin(a) * 19; span(tall - 3, tall + 1, 0.6, (z) => dot(x, y, z, -Math.cos(a) > 0.2 ? '#d9ccb4' : '#84798a')); dot(x, y, tall + 7, '#e8705a'); if (Math.round(a * 19) % 5 === 0) span(tall + 1, tall + 7, 0.5, (z) => dot(x, y, z, '#a8432f')); }
      span(tall + 1, tall + 19, 0.5, (z) => { for (let a = 0; a <= Math.PI; a += 0.05) { const x = Math.cos(a), bar = Math.abs(Math.sin(a * 5)) < 0.16; dot(cx + x * 9.6, cy + Math.sin(a) * 9.6, z, bar || z > tall + 18 || z < tall + 2.4 ? '#6a5a5a' : lit ? (Math.abs(x) < 0.45 + (k ? 0.08 : 0) && z > tall + 4 && z < tall + 16 ? '#fffbe0' : Math.abs(x) < 0.75 ? '#ffe27a' : '#ffb84a') : (x < 0 ? '#bfe0ec' : '#8fb8cc')); } });
      span(0, 12, 0.5, (q) => { const r = 14 * (1 - q / 12) + 0.6; for (let a = 0; a < 6.283; a += 0.5 / Math.max(1, r)) dot(cx + Math.cos(a) * r, cy + Math.sin(a) * r, tall + 19 + q, Math.floor(q / 2.4) % 2 ? (Math.cos(a) < 0 ? '#c8553d' : '#8f3a3c') : (Math.cos(a) < 0 ? '#e8705a' : '#a8432f')); });
      orb(dot, cx, cy, tall + 31, 1.6, 1.6, ['#fff6c8', '#ffd65a', '#c8902a'], f);
      // 钟：两根柱子一根梁
      for (const u of [-38, -24]) pole(dot, [u, 6, 7], [u, 6, 31], WOODD, 1);
      pole(dot, [-40, 6, 31], [-21, 6, 31], '#8a5630'); pole(dot, [-40, 6, 32], [-21, 6, 32], WOODL);
      span(0, 10, 0.4, (z) => { const r = 5 - z * 0.16 - (z > 8 ? (z - 8) * 1.2 : 0); for (let a = 0; a <= Math.PI; a += 0.08) dot(-30.5 + (k ? 0.6 : 0) + Math.cos(a) * r, 6 + Math.sin(a) * r * 0.5, 18 + z, z < 1.4 || Math.abs(z - 5.4) < 0.5 ? '#8a5a20' : Math.cos(a) < -0.3 ? '#ffe49a' : Math.cos(a) < 0.5 ? '#e0a83a' : '#a8741e'); });
      // 几棵菜、一只小船
      for (let i = 0; i < 6; i++) orb(dot, 31 + (i % 3) * 6, 2 + Math.floor(i / 3) * 6, 8, 2.4, 1.6, ['#c4e89a', '#7fc04f', '#4f8c3f'], f);
      folk(man, 16, 17, 8, A.WHO.冯伯, 'down');
    });
    return { c, ax: ox, ay: oy, lamps: [{ x: cx, y: cy - tall - 10, r: 88 }, { x: cx - 2, y: cy + 4, r: 20 }], top: { x: cx, y: cy - tall - 10 } };
  });

  /** 石头、船身边上一圈白沫子，f 四帧。rx/ry 是水线那一圈多大（像素）。 */
  A.foam = (rx, ry, f, thick) => memo(['foam', Math.round(rx), Math.round(ry), f, thick || 0].join(':'), () => {
    const w = Math.ceil(rx * 2 + 16), h = Math.ceil(ry * 2 + 14), cx = w / 2, cy = h / 2;
    return Px.gen(w, h, (x, y) => {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, a = Math.atan2(dy / ry, dx / rx), d = (Math.hypot(dx / rx, dy / ry) - 1) * Math.min(rx, ry), swell = 1.4 + 1.3 * Math.sin(a * 5 + f * 1.571) + 0.7 * Math.sin(a * 11 - f * 1.571);
      if (d < -1.4 || d > 5.4) return null;
      if (d < swell && d > swell - (thick || 1.7)) return [240, 253, 255, 235];
      return d < swell ? [170, 220, 240, 110] : d < swell + 2 && G.hash2(Math.round(a * 14) + 50, f) < 0.4 ? [220, 244, 252, 150] : null;
    });
  });

  // ---------- 漂在海上的 ----------
  /** 漂箱：半截泡在水里，v 三种歪法，k 两帧。 */
  A.crate = (v, k) => memo(`crate:${v}:${k ? 1 : 0}`, () => solid(30, 30, 15, 18, [0.35, -0.3, 0.9][v % 3], (dot) => {
    const z = k ? -2.2 : -3;
    box((a, b, c, col) => c > 0 && dot(a, b, c, col), 0, 0, z, 13, 10, 10, '#d7a468', '#a8703f', '#f2d4a0');
    span(-5, 5, 0.4, (b) => { dot(0, b, z + 10.4, '#c8553d'); dot(1, b, z + 10.4, '#8f2a28'); }); span(0, 10 + z, 0.4, (q) => { dot(0, 5.2, q, '#c8553d'); dot(1, 5.2, q, '#8f2a28'); dot(6.7, 0, q, '#6a4028'); });
    for (const q of [2, 5]) span(-6.5, 6.5, 0.4, (u) => dot(u, 5.1, q, '#7a4c2c'));
  }));
  /** 漂流瓶：斜斜地浮着，k 两帧。 */
  A.bottle = (k) => memo('bottle:' + (k ? 1 : 0), () => {
    const c = out(Px.map(k ? ['.......cc.', '......ccd.', '.....gwg..', '...ggwgg..', '..gppwgg..', '.gprppgg..', '.gwppgg...', '.ggggg....'] : ['.......cc.', '......ccd.', '.....gwg..', '...ggwgg..', '..gppwgg..', '.gprppgg..'], { c: '#d7a468', d: '#8a5a36', g: '#7fcfc0', w: '#e4fff6', p: '#fff3d6', r: '#c8553d' }));
    const b = Px.brush(c.width, 11); b.put(c, 0, k ? 0 : 2); return b.c;
  });
  /** 饿了的小船：一只光秃秃的舢板，船上的人冲你招手。seed 认人，k 两帧。 */
  A.skiff = (seed, k) => memo(`skiff:${seed % 9}:${k ? 1 : 0}`, () => {
    const q = seed % 9, look = Object.assign({}, S.plain(q * 31 + 4), q % 3 === 0 ? { hat: 'straw' } : {});
    return { c: solid(56, 58, 28, 38, 0.2 - (q % 3) * 0.2, (dot, man, f) => {
      hull(dot, { L: 38, B: 7.6, rim: 4.2, bow: 4.6, stern: 3, blunt: 0.2, tail: 0.44, col: [['#b9a88a', '#94826a', '#6c5e52'], ['#a8b4a0', '#83917e', '#5e6c62'], ['#c89a72', '#a5785a', '#7a5444']][q % 3], edge: '#e2d2ac', floor: '#a08660' }, f);
      folk(man, 0, 0, 1.4 + (k ? 1 : 0), look, 'down');
      const s = q % 2 ? 1 : -1;                                          // 举起来的一只手
      pole(dot, [s * 5, 1, 10 + (k ? 1 : 0)], [s * (k ? 9 : 7.4), 1, 17 + (k ? 2 : 0)], look.shirtColor || PAL.cloth[look.shirt], 1); orb(dot, s * (k ? 9 : 7.4) + 0.5, 1.2, 17 + (k ? 2 : 0), 1.2, 1, ['#f9d9b4', PAL.skin[look.skin], PAL.skin[look.skin]], f);
      orb(dot, -11, 0, 1.6, 2.6, 1, ['#f2e2c0', '#d2b486', '#a8885c'], f);      // 空篓子
      lantern(dot, man, 11, 0, 3, 19);
    }), ax: 28, ay: 38, lamps: [{ x: Math.round(16 * Math.cos(0.2 - (q % 3) * 0.2)), y: Math.round(16 * Math.sin(0.2 - (q % 3) * 0.2)) - 13 }] };
  });
  /** 海豚，侧着看：ang 是头往上（负）往下（正）仰多少，right 朝右。 */
  A.dolphin = (ang, right) => { const i = Math.round(ang / (Math.PI / 12)); return memo(`dolphin:${i}:${right ? 1 : 0}`, () => {
    const a = i * Math.PI / 12, cos = Math.cos(a), sin = Math.sin(a), n = 42, body = ['#6f9cc4', '#4f7ba8', '#345a86'], c = Px.gen(n, n, (x, y) => {
      const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2, u = dx * cos + dy * sin; let v = -dx * sin + dy * cos;
      v += (u * u) * 0.011 - 1.4;                                         // 弓着背
      const t = (u + 15) / 30, rgb = (q) => C.hex2rgb(q);
      if (t > 1 && t < 1.17 && v > -0.4 && v < 1.8 - (t - 1) * 4) return rgb(body[1]);      // 吻
      if (t > -0.16 && t < 0.06 && Math.abs(v) < 5.4 - Math.abs(t + 0.1) * 26 && Math.abs(v) > (t + 0.02) * 14) return rgb(body[2]);      // 尾鳍
      const w = 5 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.86 + 0.12)))), 0.7);
      if (t >= 0 && t <= 1.02 && v > -w && v < w * 0.86) {
        if (t > 0.82 && t < 0.88 && v > -1.6 && v < 0) return rgb(LINE);
        return rgb(v < -w * 0.42 ? body[0] : v < w * 0.2 ? body[1] : v < w * 0.34 ? body[2] : '#eaf4fa');
      }
      if (t > 0.4 && t < 0.58 && v <= -w * 0.8 && v > -w - (0.58 - t) * 26 + (0.5 - t) * 4) return rgb(body[2]);      // 背鳍
      if (t > 0.6 && t < 0.72 && v >= w * 0.6 && v < w + (0.74 - t) * 22) return rgb(body[2]);
      return null;
    });
    const o = Px.outline(c, LINE);
    return right ? o : Px.flipX(o);
  }); };
  /** 水面上的一圈涟漪、溅起来的水花，p 从 0 到 1。 */
  A.splash = (p) => { const f = Math.min(5, Math.floor(p * 6)); return memo('splash:' + f, () => {
    const b = Px.brush(34, 26), r = 4 + f * 2.2, cx = 17, cy = 18;
    for (let a = 0; a < 6.283; a += 0.12) if (Math.sin(a * 5 + f) > -0.5 + f * 0.12) b.p(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.5), f < 3 ? '#f0fdff' : '#bfe4f2');
    if (f < 4) for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.12 + 0.76 * i / 8), d = 3 + f * 2.6 + G.hash2(i, 4) * 3, y = cy - 1 + Math.sin(a) * d * 1.3 + f * f * 0.7; b.r(Math.round(cx + Math.cos(a) * d), Math.round(y), f < 2 ? 2 : 1, 2, i % 3 ? '#f0fdff' : '#bfe4f2'); }
    return b.c;
  }); };
  /** 水底下一片鱼的影子，软软的一团；glow 是夜里发亮的那种。 */
  A.shade = (rx, ry, glow) => memo(['shade', rx, ry, glow ? 1 : 0].join(':'), () => Px.gen(rx * 2, ry * 2, (x, y) => {
    const d = Math.hypot((x + 0.5 - rx) / rx, (y + 0.5 - ry) / ry); if (d >= 1) return null;
    const k = Math.pow(1 - d, 0.8), step = Math.ceil((k + (((x + y * 2) % 4) - 1.5) * 0.05) * 4) / 4;
    return glow ? [120, 236, 240, Math.max(0, 96 * step)] : [10, 34, 66, Math.max(0, 96 * step)];
  }));

  // ---------- 海水 ----------
  /** 平滑的杂点，0–1：p 像素一格。wrap 是隔几格从头来（要循环的贴图才接得上），不给就不循环。 */
  A.fuzz = (x, y, p, salt, wx, wy) => {
    const fx = x / p, fy = y / p, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const u0 = wx ? (x0 % wx + wx) % wx : x0, u1 = wx ? (u0 + 1) % wx : x0 + 1, v0 = wy ? (y0 % wy + wy) % wy : y0, v1 = wy ? (v0 + 1) % wy : y0 + 1;
    const a = G.hash2(u0 + salt, v0 - salt), b = G.hash2(u1 + salt, v0 - salt), c = G.hash2(u0 + salt, v1 - salt), d = G.hash2(u1 + salt, v1 - salt);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
  const fuzz = A.fuzz, SM = G.SeaMap, clamp01 = (v) => Math.max(0, Math.min(1, v));
  // 由浅到深。村子地图最南边那片外海正好是第 6 个，两张图接得上
  const DEPTH = ['#8fe0df', '#6ccdd6', '#4fb5cb', '#3f9cc4', '#2f84b4', '#2a72a8', '#215c92', '#1b4a7c', '#163d6c', '#12325c'].map((c) => C.hex2rgb(c));
  // 每片海的颜色偏哪边：[往哪个颜色偏, 偏几成, 离灯几格以内, 浅几档]
  const HUE = { luo: [[36, 190, 178], 0.34, 15, 2.5], qian: [[24, 84, 150], 0.2, 20, 0], mo: [[120, 142, 166], 0.3, 22, 0.3], cai: [[36, 112, 100], 0.34, 22, 0.8], feng: [[16, 24, 78], 0.4, 24, -0.6] };
  const EDGE_Y = (G.MAP_H + SM.HOME.y) * TILE;                             // 村子的地图到哪一行为止
  const CORAL = ['#ff9ab0', '#ffb87a', '#b49af0', '#8af0c0', '#ffe08a'], KELP = ['#1f6a5a', '#2a7f5f', '#175248'];
  /** 海底的样子，128 像素见方一块，画好了收着。cx、cy 是第几块。 */
  const CHUNK = (A.CHUNK = 128), chunks = new Map();
  Px.onLost(() => chunks.clear());
  function water(cx, cy) {
    const X0 = cx * CHUNK, Y0 = cy * CHUNK, img = new ImageData(CHUNK, CHUNK), d = img.data, mid = { x: (X0 + CHUNK / 2) / TILE, y: (Y0 + CHUNK / 2) / TILE };
    const rocks = SM.ROCKS.filter((r) => Math.hypot(r.x - mid.x, r.y - mid.y) < r.r + 10), zones = SM.LIGHTS.filter((l) => HUE[l.id] && Math.hypot(l.x - mid.x, l.y - mid.y) < HUE[l.id][2] + 6).map((l) => ({ l, h: HUE[l.id] }));
    const lagoon = zones.find((z) => z.l.id === 'luo'), tower = zones.find((z) => z.l.id === 'feng');
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const x = X0 + i, y = Y0 + j, tx = x / TILE, ty = y / TILE, off = clamp01((y - EDGE_Y) / 150);
      const small = fuzz(x, y, 37, 9) - 0.5, bend = fuzz(x, y, 29, 13) - 0.5, big = fuzz(x + bend * 70, y * 1.3 + small * 70, 170, 3) - 0.5, grain = fuzz(x, y, 7, 5) - 0.5;
      let t = 6 + clamp01((ty - 40) / 80) * 1.9 + off * (big * 2.1 + small * 0.7) + Math.min(off * 3, 1) * grain * 0.34;
      if (big > 0.26) t -= off * (big - 0.26) * 14;                        // 水底下的沙洲
      let r = 0, g = 0, b = 0, k = 0;
      for (const { l, h } of zones) {
        const w = clamp01((h[2] - Math.hypot(tx - l.x, (ty - l.y) * 1.1) + small * 7) / 9);
        if (!w) continue;
        t -= h[3] * w; const q = Math.ceil(w * h[1] * 12) / 12; r += h[0][0] * q; g += h[0][1] * q; b += h[0][2] * q; k += q;
      }
      if (tower) { const q = Math.hypot((tx - tower.l.x) / 1.35, ty - tower.l.y - 0.6) - tower.l.r; if (q < 3) t -= (3 - Math.max(0, q)) * 1.1 + small; }
      for (const q of rocks) { const e = Math.hypot(tx - q.x, (ty - q.y) * 1.15) - q.r + small * 0.9; if (e < 2.6) t = Math.min(t, 2.6 + Math.max(0, e) * 1.55 + grain * 0.8); }
      const n = Math.max(0, Math.min(18, Math.round(t * 2))), a = DEPTH[n >> 1], c = n & 1 ? DEPTH[(n >> 1) + 1] : a, o = (j * CHUNK + i) * 4;
      d[o] = (a[0] + c[0]) / 2 * (1 - k) + r; d[o + 1] = (a[1] + c[1]) / 2 * (1 - k) + g; d[o + 2] = (a[2] + c[2]) / 2 * (1 - k) + b; d[o + 3] = 255;
    }
    const c = Px.make(CHUNK, CHUNK, true), g = c.getContext('2d');
    g.putImageData(img, 0, 0);
    // 水底下长的东西：珠湾是珊瑚，礁石边上是海草
    for (let v = Math.floor(Y0 / 18) - 1; v * 18 < Y0 + CHUNK; v++) for (let u = Math.floor(X0 / 18) - 1; u * 18 < X0 + CHUNK; u++) {
      const h = G.hash2(u * 3 + 1, v * 5 + 2), x = Math.round((u + G.hash2(u, v * 7)) * 18), y = Math.round((v + G.hash2(u * 7, v)) * 18), tx = x / TILE, ty = y / TILE;
      if (y < EDGE_Y + 60) continue;
      if (lagoon && Math.hypot(tx - lagoon.l.x, ty - lagoon.l.y) < 11.5 && h < 0.5) {
        g.globalAlpha = 0.42;
        for (let i = 0; i < 5 + h * 12; i++) { const a = G.hash2(u + i * 3, v - i) * 6.3, e = G.hash2(u - i, v + i * 5) * 6; g.fillStyle = CORAL[Math.floor(h * 997) % 5]; g.fillRect(Math.round(x - X0 + Math.cos(a) * e), Math.round(y - Y0 + Math.sin(a) * e * 0.7), 2 + (i % 2), 1 + (i % 3 ? 1 : 0)); }
      } else if (h < 0.55 && rocks.some((q) => { const e = Math.hypot(tx - q.x, ty - q.y) - q.r; return e > 0.7 && e < 3; })) {
        g.globalAlpha = 0.4;
        for (let i = 0; i < 6; i++) { const e = Math.round((G.hash2(u + i, v * 3) - 0.5) * 12); g.fillStyle = KELP[i % 3]; for (let q = 0; q < 6; q++) g.fillRect(x - X0 + e + Math.round(Math.sin(q * 0.9 + i)), y - Y0 + (i % 3) * 2 - q, 1, 1); }
      }
    }
    return c;
  }
  /** 这一块画好了就给，没画好返回 null；make 为真当场画。 */
  A.water = (cx, cy, make) => {
    const k = cy * 512 + cx;
    let c = chunks.get(k);
    if (c) { chunks.delete(k); chunks.set(k, c); return c; }               // 用过的挪到最后，满了先扔最久没用的
    if (!make) return null;
    chunks.set(k, c = water(cx, cy));
    if (chunks.size > 72) chunks.delete(chunks.keys().next().value);
    return c;
  };
  /** 水面上一道道短横纹，和村里的水一个画法：四张一轮，288 × 192 一循环。 */
  A.ripple = (f) => memo('ripple:' + f, () => Px.gen(288, 192, (x, y) => {
    const row = (y / 6) | 0, off = ((G.hash2(row, 7) * 64) | 0) + f * 3;
    if (y % 6 === 2) { const k = (x + off) % 288; if (k % 24 < 6 && G.hash2((k / 24) | 0, row) < 0.5) return [69, 180, 234, 62]; }
    if (y % 6 === 5) { const k = (x + off * 2 + 13) % 288; if (k % 36 < 5 && G.hash2((k / 36) | 0, row + 99) < 0.38) return [9, 20, 58, 62]; }
    return null;
  }));
  /** 慢慢涌过去的水，256 见方一循环，叠着走，快慢、方向错开：0 一片亮一片暗，1 水面上牵着的一丝丝白沫。 */
  A.swell = (i) => memo('swell:' + i, () => Px.gen(256, 256, (x, y) => {
    const u = x + (fuzz(x, y, 32, 5 + i, 8, 8) - 0.5) * 34 + (fuzz(x, y, 16, 15 + i, 16, 16) - 0.5) * 12, v = y + (fuzz(x, y, 32, 25 + i, 8, 8) - 0.5) * 20;
    const a = fuzz(u, v * 3, 64, 21, 4, 12) * 0.6 + fuzz(u, v * 3, 32, 33, 8, 24) * 0.4;
    if (!i) return a > 0.72 ? [150, 222, 240, 30] : a > 0.6 ? [140, 214, 236, 16] : a < 0.28 ? [4, 14, 48, 40] : a < 0.4 ? [4, 14, 48, 20] : null;
    const w = fuzz(u, v * 2.5, 32, 91, 8, 20) * 0.7 + fuzz(u, v * 2.5, 16, 73, 16, 40) * 0.3, d = Math.abs(w - 0.5), thick = Math.max(0, a - 0.36) * 0.075;
    return d < thick * 0.6 ? [190, 238, 248, 62] : d < thick ? [170, 230, 244, 34] : null;
  }));
  /** 冒起来的一道浪花：size 0–2 大小，f 0–4 起来、碎掉。 */
  A.crest = (size, f) => memo(`crest:${size}:${f}`, () => {
    const w = [9, 14, 21][size], b = Px.brush(w + 2, 7), grow = [0.36, 0.74, 1, 1, 0.9][f];
    for (let x = 0; x < w; x++) {
      const k = Math.abs(x - (w - 1) / 2) / (w / 2); if (k > grow) continue;
      const y = 3 - Math.round(Math.cos(k * 1.5) * [1, 1.6, 2.2][size]), gap = f > 2 && G.hash2(x + f * 7, size) < (f === 3 ? 0.36 : 0.72);
      if (f < 4) b.p(x + 1, y + 2, 'rgba(8,24,66,0.26)');
      if (gap) continue;
      b.p(x + 1, y + 1, f === 2 && k < 0.6 ? 'rgba(240,253,255,0.86)' : 'rgba(168,226,240,0.6)');
      if (f === 2 && k < 0.42 || (f === 3 && k < 0.5)) b.p(x + 1, y, 'rgba(240,253,255,0.6)');
    }
    return b.c;
  });
  /** 一点反光，一闪就没。 */
  A.glint = (f) => memo('glint:' + f, () => { const b = Px.brush(7, 7), r = [0, 1, 3, 1][f], c = 'rgba(255,255,255,0.85)'; b.r(3 - r, 3, r * 2 + 1, 1, c).r(3, 3 - Math.min(2, r), 1, Math.min(2, r) * 2 + 1, c); return b.c; });
  /** 云落在海上的影子。 */
  A.cloud = (i) => memo('cloud:' + i, () => Px.gen(260, 130, (x, y) => {
    let k = 0; for (let q = 0; q < 6; q++) { const cx = 60 + G.hash2(q, i * 3) * 140, cy = 45 + G.hash2(i * 5, q) * 40, r = 34 + G.hash2(q + 9, i) * 30; k = Math.max(k, 1 - Math.hypot((x - cx) / r, (y - cy) / (r * 0.62))); }
    k += (fuzz(x, y, 13, 40 + i) - 0.5) * 0.26;
    return k > 0.24 ? [6, 16, 52, 34] : k > 0.06 ? [6, 16, 52, 17] : null;
  }));
  /** 雾里头的样子：一团深、一团浅。256 见方一循环。 */
  A.haze = () => memo('haze', () => Px.gen(256, 256, (x, y) => {
    const v = fuzz(x, y * 1.5, 64, 61, 4, 6) * 0.55 + fuzz(x, y * 2, 32, 71, 8, 16) * 0.3 + fuzz(x, y, 16, 81, 16, 16) * 0.15, q = Math.round(v * 9) / 9;
    return [188 + q * 52, 204 + q * 42, 218 + q * 32, 255];
  }));
  const lands = new WeakMap();
  /** 村子那张底图里的陆地：把水抠掉。盖在浪花上头，浪就不会爬上沙滩。 */
  A.land = (ground) => {
    let c = lands.get(ground);
    if (c) return c;
    const from = ground.frames[0], img = from.getContext('2d').getImageData(0, 0, from.width, from.height), d = img.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] - d[i] > 40 || (d[i] === 240 && d[i + 1] === 253)) d[i + 3] = 0;      // 蓝的是水，白的是岸边的沫
    c = Px.make(from.width, from.height, true);
    c.getContext('2d').putImageData(img, 0, 0);
    lands.set(ground, c);
    return c;
  };
  /** 屏幕边上指方向的光点：一滴灯火，尖头朝着 ang。home 是家的，lit 是点着的。 */
  A.pointer = (ang, home, lit) => { const n = ((Math.round(ang / (Math.PI / 12)) % 24) + 24) % 24; return memo(`pointer:${n}:${home ? 1 : 0}:${lit ? 1 : 0}`, () => {
    const a = n * Math.PI / 12, cos = Math.cos(a), sin = Math.sin(a), R = home ? 4.1 : 3.5, cols = (home ? ['#fffdf0', '#ffe894', '#f2b93a'] : lit ? ['#fff2c8', '#ffb45a', '#ee6a30'] : ['#fff6e4', '#f2d2a4', '#c89a6a']).map((q) => C.hex2rgb(q));
    return Px.outline(Px.gen(21, 21, (x, y) => {
      const dx = x - 10, dy = y - 10, u = dx * cos + dy * sin, v = Math.abs(-dx * sin + dy * cos), r = Math.hypot(dx, dy);
      if (r <= R) return cols[r < R * 0.5 ? 0 : r < R * 0.8 ? 1 : 2];
      return u > 0 && u < R + 4.4 && v < (R + 4.4 - u) * 0.62 ? cols[2] : null;
    }), LINE);
  }); };
  /** 海鸥，扇着翅膀飞过去：f 0–2 翅膀抬着、平着、压着。 */
  A.gull = (f, left) => memo(`gull:${f}:${left ? 1 : 0}`, () => {
    const b = Px.brush(19, 13), W = '#ffffff', D = '#a9b8c8', K = '#4a4a5c', up = [-3, 0, 2][f];
    b.r(6, 6, 7, 3, W).r(7, 8, 5, 1, D).r(12, 5, 3, 3, W).p(15, 6, '#f2a83a').p(16, 6, '#f2a83a').p(13, 6, K).r(3, 7, 3, 2, D).r(2, 7, 1, 1, W);
    for (let i = 0; i < 6; i++) { const y = 6 + Math.round(up * i / 5 * (i > 3 ? 0.8 : 1)); b.r(8 - Math.round(i * 0.5), y - (f === 2 ? 0 : 1), 3, 1, i > 4 ? K : i % 2 ? W : D); }
    b.r(4, 5 + up, 4, 1, W).r(3, 5 + up + (f === 1 ? 0 : 1), 2, 1, K);
    const c = Px.outline(b.c, LINE);
    return left ? Px.flipX(c) : c;
  });

  // ---------- 沙滩上的船坞 ----------
  const K = G.Objects.kit;
  /** 船台：两根滑轨伸到水边，上头架着船底的木墩。bone 是造到一半的船骨架。 */
  function slip(b, y, bone) {
    for (let q = y - 15; q < y + 15; q += 5) b.r(25, q, 24, 3, '#9c6a3c').r(25, q, 24, 1, '#bd8850').r(25, q + 2, 24, 1, '#6b4430');      // 一根根枕木
    for (const x of [29, 42]) b.r(x, y - 16, 3, 33, '#c89458').r(x, y - 16, 1, 33, PALE).r(x + 2, y - 16, 1, 33, WOODD);      // 两根滑轨，伸进水里
    if (!bone) return;
    for (const q of [-6, 2]) b.r(27, y + q, 20, 4, '#8a5630').r(27, y + q, 20, 1, WOODL);
    // 龙骨和一根根肋骨，船帮上了几块板
    for (let i = 0; i < 9; i++) { const k = (i - 4) / 4, h = Math.round(9 + Math.abs(k) * 4), x = 26 + i * 2.5; b.r(Math.round(x), y - 5 - h, 1, h + 2, PALE).r(Math.round(x) + 1, y - 5 - h, 1, h + 2, WOODD); }
    for (let x = 24; x < 49; x++) { const k = Math.abs(x - 36.5) / 12.5, top = y - 7 - Math.round(6 * Math.pow(k, 2.4)); b.r(x, top, 1, 2, WOODL).p(x, top + 2, WOODD).r(x, y - 4 - Math.round(3 * Math.pow(k, 3)), 1, 3, WOOD); if (x > 30) b.r(x, top + 5, 1, 2, '#c89458'); }
  }
  const rope = (b, x, y) => b.ell(x, y, 3.4, 2.2, '#c9a86a').ell(x, y, 1.6, 0.9, '#7a5a34').r(x - 3, y - 1, 6, 1, '#ecd8a0');
  const boards = (b, x, y, n) => { for (let i = 0; i < n; i++) b.r(x + (i % 2), y - i * 2, 13, 2, i % 2 ? '#d7a468' : '#c08a54').r(x + (i % 2), y - i * 2, 13, 1, PALE).p(x + 12, y - i * 2 + 1, WOODD); };
  /** 船坞的棚子：一级一个样。k 是火光、旗子的两帧。底边对着格子底。 */
  A.dock = (lv, k, site) => memo(`dock:${lv}:${k ? 1 : 0}:${site ? 1 : 0}`, () => {
    const W = 50, H = 76, b = Px.brush(W, H), y = H - 17;                    // 滑轨比格子底多伸出去一截
    slip(b, y, site && !lv);
    if (!lv) {                                                            // 头一回开工：棚子还没有，只有板子、锯架和一只墨斗
      boards(b, 3, y + 3, 4); b.r(3, y - 11, 2, 9, WOODD).r(14, y - 11, 2, 9, WOODD).r(1, y - 13, 17, 3, WOODL).r(1, y - 13, 17, 1, PALE).r(6, y - 17, 6, 4, '#4a4654').r(7, y - 18, 4, 1, '#8d8494');
      b.r(20, y - 3, 1, 6, WOODD).r(18, y - 6, 5, 4, PAL.iron).r(18, y - 6, 5, 1, '#b8b4c8');
    } else {
      const wall = [0, '#e6cf9a', '#d9b884', '#d9b884', '#e0cbb0', '#ecdcc0'][lv], x0 = 1, wy = y - 21;
      b.r(x0, wy, 22, 24, wall);
      for (let x = x0 + 3; x < x0 + 22; x += 4) b.r(x, wy, 1, 24, dim(wall, 0.18));
      b.r(x0, wy, 2, 24, WOOD).r(x0 + 20, wy, 2, 24, WOODD).r(x0, y + 1, 22, 2, dim(wall, 0.35));
      b.r(x0 + 5, wy + 7, 12, 17, '#5f3b2c').r(x0 + 5, wy + 7, 12, 3, '#46291f');      // 敞着的工棚，里头挂着家伙
      b.r(x0 + 7, wy + 10, 1, 6, PALE).r(x0 + 6, wy + 15, 3, 3, PAL.iron).r(x0 + 11, wy + 10, 1, 4, PALE).r(x0 + 10, wy + 14, 4, 2, '#b8b4c8').r(x0 + 6, wy + 20, 10, 1, WOODL).r(x0 + 6, wy + 21, 10, 3, WOOD);
      if (lv < 3) K.roofAt(b, x0 - 1, wy - 11, 24, 13, 3, lv === 1 ? PAL.thatch : '#b98958', lv === 1 ? 'thatch' : 'wood');
      else K.roofAt(b, x0 - 1, wy - 13, 24, 15, 4, ['#6f8fa8', '#6f8fa8', '#c8553d'][lv - 3], 'tile');
      if (lv >= 2) { rope(b, 28, y - 11); boards(b, 34, y - 13, 3); } else boards(b, 27, y - 10, 2);
      if (lv >= 3) {                                                       // 晾着的帆
        b.r(26, 14, 2, y - 26, WOODD).r(46, 14, 2, y - 26, WOODD).r(26, 14, 22, 2, WOOD).r(26, 14, 22, 1, WOODL);
        for (let x = 29; x < 46; x++) { const h = 17 + Math.round(1.5 * Math.sin((x + (k ? 3 : 0)) * 0.6)); b.r(x, 16, 1, h, (x - 29) % 5 === 4 ? '#e2cf9e' : '#fffaf0').p(x, 16 + h, '#d8b878'); }
        if (lv >= 5) for (let x = 29; x < 46; x++) b.r(x, 23, 1, 4, '#d8503e');
      }
      if (lv >= 4) {                                                       // 打铁的炉子
        b.r(24, y - 5, 9, 8, '#8a5a4a').r(24, y - 5, 9, 1, '#c08a70').r(26, y - 2, 5, 4, k ? '#ffb84a' : '#ff8a2e').r(27, y - 1, 3, 2, '#fff2a0').r(26, y - 12, 4, 8, '#6b5048').r(26, y - 12, 4, 1, '#a88878');
        b.p(28 + (k ? 1 : 0), y - 15, '#e8e0e8').p(29 - (k ? 1 : 0), y - 17, '#e8e0e8');
      }
      if (lv >= 5) { b.r(47, y - 24, 2, 26, '#a8741e').r(47, y - 24, 1, 26, '#e8b23a').r(43, y - 25, 6, 1, '#e8b23a').put(X.lamp(), 39, y - 25); for (let i = 0; i < 5; i++) b.r(3 + i * 4, wy - 14 + (i % 2) + (k ? 1 : 0), 3, 3, i % 2 ? GOLD : '#4f8fb8'); }
    }
    if (site) {                                                            // 工地：竹架子和一把锤子
      const c = '#c9b45a'; for (const x of [0, 22, 48]) b.r(x, 8, 1, H - 19, c).r(x + 1, 8, 1, H - 19, '#94803a');
      for (const q of [20, 40]) b.r(0, q, 50, 1, c).r(0, q + 1, 50, 1, '#94803a');
    }
    const c = out(b); c.down = 10;
    return c;
  });
  /** 停在船坞跟前的那条船：船头朝外海，轻轻地晃。 */
  A.moored = (o, env) => {
    const q = A.boat({ lv: o.level, ang: 0.2, step: -1, furl: true }), cx = (o.x + o.w / 2) * TILE + 2, cy = (o.y + 1) * TILE + 9 + Math.round(Math.sin(env.time * 1.5));
    return { c: q.c, x: Math.round(cx - q.ax), y: cy - q.ay, sort: (o.y + 1) * TILE + 9, flat: false };
  };

  // ---------- 海图 ----------
  const M = G.SeaMap;
  /**
   * 一张海图，w × h 像素，整片海缩在里头，上北下南。o = { n 听过几盏灯的故事（没讲到的地方罩着淡墨）, star 家门口画颗星, smear 星糊了, dry 那一角还没干 }
   * 画布上带着 at(x, y)：海图上几格几格的地方，落在画布的哪一点。
   */
  A.chart = (w, h, o) => memo(['chart', w, h, o.n, o.star ? 1 : 0, o.smear ? 1 : 0].join(':'), () => {
    const m = 4, kx = (w - m * 2) / M.W, ky = (h - m * 2) / (M.H + 6), at = (x, y) => ({ x: Math.round(m + x * kx), y: Math.round(m + (y + 6) * ky) });
    const PAPER = [246, 230, 190], SEA1 = [206, 222, 206], SEA2 = [184, 208, 200], INK = [150, 122, 92];
    const c = Px.gen(w, h, (px, py) => {
      const edge = Math.min(px, py, w - 1 - px, h - 1 - py);
      if (edge < 2) return edge === 0 ? [176, 138, 92] : [226, 200, 150];
      const x = (px - m) / kx, y = (py - m) / ky - 6, grain = G.hash2(px, py) < 0.06 ? -8 : 0;
      const coast = 21 + 3 * Math.sin(x * 0.09) + 2 * Math.sin(x * 0.23 + 1) - (Math.abs(x - 108) < 16 ? 3 : 0);
      if (y < coast) return y > coast - 1.6 / ky ? [122, 96, 72] : (px + py * 2) % 7 === 0 ? [214, 196, 146] : [232, 214, 166].map((q) => q + grain);
      if (o.n < 6 && M.mist(o.n, x, Math.max(35, y)) > 0) return (px + py) % 4 === 0 || (px - py + 400) % 6 === 0 ? [196, 178, 146] : PAPER.map((q) => q - 8 + grain);
      const wave = (py % 7 === 2 && (px + Math.floor(py / 7) * 5) % 14 < 5) || (py % 7 === 3 && (px + Math.floor(py / 7) * 5) % 14 === 5);
      return wave ? [150, 184, 184] : (y < coast + 9 ? SEA2 : SEA1).map((q) => q + grain);
    });
    const b = { g: c.getContext('2d') }, dot = (x, y, col, bw, bh) => { b.g.fillStyle = col; b.g.fillRect(x, y, bw || 1, bh || 1); };
    for (const r of M.ROCKS) if (o.n >= 6 || M.mist(o.n, r.x, r.y) <= 0) { const p = at(r.x, r.y); dot(p.x, p.y, '#8a7458', r.r > 1.2 ? 2 : 1); dot(p.x, p.y - 1, '#b09a78'); }
    const p = at(M.START.x, 16), q = o.star && Px.brush(13, 13);
    dot(p.x - 4, p.y - 3, '#b85a44', 4, 3); dot(p.x - 3, p.y - 4, '#d8725a', 2); dot(p.x + 1, p.y - 2, '#b85a44', 3, 2); dot(p.x + 1, p.y - 3, '#d8725a', 3);      // 村子的几间屋顶
    dot(p.x - 1, p.y + 1, '#8a5a36', 1, 4);
    if (q) {                                                               // 墨先生画的那颗星
      if (o.smear) q.ell(6.5, 6.5, 6, 4.6, '#e8b85a').ell(5.6, 6, 4.4, 3.2, '#f6d27a').ell(6, 6, 2, 1.6, '#fff0b8');
      else for (let i = 0; i < 6; i++) q.r(6 - Math.max(0, 1 - Math.floor(i / 3)), i, 1 + 2 * Math.max(0, 1 - Math.floor(i / 3)), 1, GOLD).r(i, 6, 1, 1, GOLD).r(12 - i, 6, 1, 1, GOLD).r(6, 12 - i, 1, 1, GOLD);
      if (!o.smear) q.r(4, 4, 5, 5, GOLD).r(5, 5, 3, 3, '#fff6c8').p(6, 0, GOLD).p(5, 0, '#0000');
      b.g.drawImage(o.smear ? q.c : Px.outline(q.c, '#a8741e'), p.x - 7, p.y - 1);
    }
    c.at = at;
    return c;
  });

  /**
   * 头一回画到的东西要现画，一条船十几毫秒，九个水手又是九十毫秒：趁装船、趁刚离岸，一样一样先备好。返回一串活儿，隔一会儿叫一个；画过的再叫不费事。
   * o = { ids 海上看得见的灯, lv 船坞几级, food 舱里几只食盒, her 她的样子, mate 同船的人 }
   */
  A.ahead = (o) => {
    const two = [0, 1], out = [() => A.swell(0), () => A.swell(1), () => A.haze(), () => A.cloud(0), () => A.cloud(1), () => A.cloud(2)];
    const boat = (step) => { for (let i = 0; i < A.HEADINGS; i++) out.push(() => A.boat({ lv: o.lv, ang: i * Math.PI * 2 / A.HEADINGS, step, her: o.her, mate: o.mate, food: o.food })); };
    boat(-1);
    for (const id of o.ids) {
      if (id === 'qian') for (let i = 0; i < 9; i++) out.push(() => S.char(A.hand(i)));
      if (id === 'cai') for (let i = 0; i < 5; i++) out.push(() => S.char(A.mate(i)));
      if (id === 'feng') for (const lit of two) for (const k of two) out.push(() => A.tower(k, !!lit));
      else for (const up of id === 'luo' ? two : [0]) for (const k of two) out.push(() => A.vessel(id, k, !!up));
    }
    for (const step of [0, 1, 2, 3]) boat(step);
    for (const r of G.SeaMap.ROCKS) out.push(() => A.rock(r.r, r.v));
    for (let i = 0; i < 9; i++) for (const k of two) out.push(() => A.skiff(i, k));
    for (let i = 0; i < 3; i++) for (const k of two) out.push(() => A.crate(i, k));
    return out;
  };

  /** 从村里望过去的六盏灯：远，只看得见个影子和一点亮。返回 { c, x, y 灯在图上哪儿 }。 */
  A.speck = (id) => memo('speck:' + id, () => {
    const b = Px.brush(22, 22), D = '#1a2650', E = '#2c3d74', L = '#ffe6a0', hull = (x, y, w) => b.r(x, y, w, 1, E).r(x + 1, y + 1, w - 2, 1, D).r(x + 2, y + 2, w - 4, 1, D), lamp = (x, y) => { b.r(x, y, 2, 2, L); return { c: b.c, x: x + 1, y: y + 1 }; };
    if (id === 'zheng') { hull(5, 17, 12); b.r(8, 14, 2, 3, D).r(12, 14, 2, 3, D).r(5, 12, 1, 5, D).r(16, 13, 3, 1, E); return lamp(4, 10); }
    if (id === 'luo') { hull(6, 17, 10); b.r(12, 11, 1, 6, D).r(9, 19, 1, 2, E); return lamp(12, 9); }
    if (id === 'qian') { hull(1, 16, 20); b.r(3, 14, 5, 2, D).r(10, 4, 1, 12, D).r(6, 5, 4, 8, E).r(15, 7, 1, 9, D).r(12, 8, 3, 6, E); return lamp(17, 12); }
    if (id === 'mo') { hull(5, 17, 13); b.r(11, 11, 1, 6, D).r(8, 10, 7, 1, E).r(9, 9, 5, 1, E).r(8, 14, 2, 3, D); return lamp(5, 13); }
    if (id === 'cai') { hull(4, 17, 14); b.r(10, 7, 1, 10, D).r(11, 7, 5, 3, E).r(6, 15, 1, 2, D).r(13, 15, 1, 2, D); return lamp(6, 12); }
    b.r(6, 18, 10, 3, D).r(9, 6, 4, 12, E).r(9, 9, 4, 2, D).r(9, 14, 4, 2, D).r(8, 3, 6, 1, D);
    return lamp(10, 4);
  });

  /** 沉在水底下的样子：只剩一团暗影。 */
  const sunk = new Map();
  A.dark = (c) => {
    if (sunk.has(c)) return sunk.get(c);
    const d = Px.make(c.width, c.height), g = d.getContext('2d');
    g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.8; g.fillStyle = '#0a1434'; g.fillRect(0, 0, c.width, c.height);
    sunk.set(c, d);
    return d;
  };

  /** 图鉴用。 */
  A.gallery = () => {
    const her = S.her(G.state || G.newState()), list = [];
    for (const lv of [1, 2, 3, 4, 5]) for (const i of [0, 3, 6, 9, 12]) list.push([`船 ${lv} 级`, A.boat({ lv, ang: i * Math.PI / 8, step: i % 4, her, food: 2 }).c]);
    for (const lv of [0, 1, 2, 3, 4, 5]) list.push([lv ? `船坞 ${lv} 级` : '头一回开工', A.dock(lv, lv % 2, !lv), 'sand']);
    list.push(['扩建', A.dock(2, 0, true), 'sand']);
    list.push(['头一趟', A.boat({ lv: 1, ang: 0.4, step: 0, her, mate: S.OLD_ZHOU }).c]);
    for (const [id, name] of [['zheng', '郑伯郑婆'], ['luo', '阿螺的船'], ['mo', '墨先生'], ['cai', '海上飞'], ['qian', '广顺号']]) list.push([name, A.vessel(id, 0).c]);
    list.push(['阿螺上来了', A.vessel('luo', 0, true).c], ['石头塔', A.tower(0, false).c], ['夜里', A.tower(0, true).c]);
    for (const v of [0, 1, 2, 3]) list.push(['礁石', A.rock(0.9 + v * 0.24, v).c]);
    for (const v of [0, 1, 2]) list.push(['漂箱', A.crate(v, v % 2)]);
    list.push(['漂流瓶', A.bottle(1)]);
    for (const q of [0, 1, 2]) list.push(['饿了的小船', A.skiff(q, q % 2).c]);
    for (const a of [-0.8, 0, 0.8]) list.push(['海豚', A.dolphin(a, a >= 0)]);
    for (const p of [0, 0.3, 0.6, 0.9]) list.push(['水花', A.splash(p)]);
    for (const l of G.SeaMap.LIGHTS) list.push(['村里望过去', A.speck(l.id).c]);
    list.push(['浪花', A.foam(18, 14, 0)], ['鱼影', A.shade(26, 18)], ['夜里的鱼群', A.shade(26, 18, true)]);
    return list;
  };
})(globalThis.G = globalThis.G || {});
