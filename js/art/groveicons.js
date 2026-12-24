// 竹溪在自家村子里也看得见的：镇上的人、那边来的客人长什么样；料、鱼、菜、小玩意的图标；送的四样家具；地里的茶树。
// 这一份跟着头一批下载，要小（压好了 6KB 以内）；镇子本身的画在 art/grove.js、art/groveland.js，标题出来以后才来。
(function (G) {
  'use strict';

  const PAL = G.PAL, I = G.Icons, { bowl, plate, steam } = I.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', IRON = PAL.iron;
  const LEAF = ['#2f6a3a', '#4f9a4a', '#8fca62', '#d4ec9a'], CANE = ['#a88438', '#d8bc6a', '#f0dca0', '#fff6d0'], RED = '#d8453a', PAPER = '#fffaf0';      // 竹叶、篾：深、本、亮、最亮
  const each = (list, fn) => list.forEach((q) => fn(...q));

  G.TownArt.add('grove', {
    folk: {
      tongshen: { skin: 2, hair: 1, style: 'bun', shirtColor: '#5f9a58', pantsColor: '#3f5f44', apron: true, apronColor: '#f0e2b8' },
      qinggu: { skin: 1, hair: 1, style: 'long', shirtColor: '#3f68a8', pantsColor: '#2c4674', hat: 'band', hatColor: RED, apron: true, apronColor: '#8fb6d8' },
      shuibo: { skin: 2, hair: 4, style: 'short', shirtColor: '#7f93a0', pantsColor: '#4a5a68', hat: 'straw', beard: true },
      amao: { skin: 1, hair: 0, style: 'short', shirtColor: '#e09a3f', pantsColor: '#6a5a3a', hat: 'band', hatColor: '#5f9a58' },
      qiye: { skin: 1, hair: 4, style: 'bun', shirtColor: '#b8a070', pantsColor: '#7a6a48', beard: true, apron: true, apronColor: '#6a7a5a' },
      laoxian: { skin: 1, hair: 0, style: 'bun', shirtColor: '#8a6a9a', pantsColor: '#5a4668', cut: 'robe' },
      yangfeng: { skin: 2, hair: 1, style: 'short', shirtColor: '#e6d6a4', pantsColor: '#a08a58', hat: 'veil', hatColor: '#f4efe0' },
      baihua: { skin: 0, hair: 4, style: 'bun', shirtColor: '#e8ecee', pantsColor: '#a8b4bc', cut: 'robe', beard: true },
    },
    props: {
      tongshen: (b) => b.r(4, 16, 8, 3, LEAF[1]).r(4, 16, 8, 1, LEAF[2]).r(7, 16, 1, 3, LEAF[0]).r(11, 16, 1, 3, CANE[2]),
      qinggu: (b) => b.r(10, 14, 5, 5, CANE[1]).r(10, 14, 5, 1, CANE[2]).r(10, 16, 5, 1, CANE[0]).r(11, 13, 3, 1, LEAF[2]).p(12, 12, LEAF[3]),
      shuibo: (b) => b.line(14, 1, 14, 21, CANE[1]).p(14, 7, CANE[0]).p(14, 14, CANE[0]),
      amao: (b) => b.line(14, 12, 14, 21, WOOD).line(10, 14, 15, 12, IRON).line(10, 15, 12, 14, IRON),
      qiye: (b) => b.ell(8, 17.4, 4, 2.6, CANE[1]).r(5, 16, 7, 1, CANE[3]).p(6, 18, CANE[0]).p(8, 18, CANE[0]).p(10, 18, CANE[0]).line(11, 15, 14, 11, CANE[2]),
      laoxian: (b) => b.r(9, 15, 4, 3, PAPER).r(9, 15, 4, 1, '#a8c05a').p(13, 16, PAPER).p(10, 13, '#fff'),
      yangfeng: (b) => b.line(12, 17, 12, 20, WOOD).r(10, 15, 5, 2, '#e8b84a').r(10, 14, 5, 1, '#fff0b8'),
      baihua: (b) => b.r(3, 15, 8, 6, PAPER).r(3, 20, 8, 1, '#d8dcd8').line(13, 12, 11, 17, WOODD),
    },
    stranger: (k, n) => ({ hat: k % 3 ? 'straw' : 'band', hatColor: LEAF[1], shirtColor: ['#5f8a5a', '#4f74a8', '#b89a5a', '#7a8a94', '#a86a5a'][n] }),
  });

  // ---------- 送的四样 ----------
  G.DecorArt.add({
    grovebear: [18, 24, (b) => {
      const D = '#5a4a3c', E = '#3c3028';
      each([[3, 3.4], [15, 3.4]], (x, y) => b.ell(x, y, 2.6, 2.6, D).ell(x, y, 1.2, 1.2, '#7a6652'));
      b.ell(9, 17.4, 7, 6.2, CANE[1]).ell(8.4, 17, 5, 4.6, CANE[2]).ell(9, 8, 7.2, 6, CANE[1]).ell(8.4, 7.2, 6, 4.8, CANE[2]);
      for (let y = 3; y < 23; y += 2) for (let x = 4 + (y & 2); x < 15; x += 4) b.r(x, y, 2, 1, y < 6 || y > 13 ? CANE[1] : CANE[3]);           // 篾一压一挑
      each([[5.4, 8.6], [12.6, 8.6]], (x, y) => b.ell(x, y, 2, 2, D).p(x, y - 1, '#fff')); b.r(8, 10, 2, 1, E).p(9, 11, E).ell(9, 14.4, 5.4, 1.2, D);
      each([[3, 17], [15, 17]], (x, y) => b.ell(x, y, 2.4, 3, D)); each([[4.4, 22], [13.6, 22]], (x, y) => b.ell(x, y, 3.2, 2, D).ell(x, y, 1.4, 0.9, CANE[1]));
      b.line(6, 21, 15, 11, LEAF[1]).line(7, 21, 16, 11, LEAF[2]).r(13, 9, 3, 1, LEAF[2]).r(16, 9, 2, 1, LEAF[1]);
    }],
    grovejar: [14, 25, (b) => {
      b.ell(7, 16, 6.8, 8, '#6a8a72').ell(6.4, 15, 5.6, 7, '#8fb094').ell(4.6, 12.6, 2, 3.4, '#cfe4cc').r(4, 5, 6, 4, '#6a8a72').ell(7, 4.4, 4.6, 2.6, RED).r(3, 4, 8, 3, RED).r(3, 7, 8, 1, '#f0dca0').ell(6, 3, 2.4, 1, '#f08a6a').r(4, 23, 6, 1, '#4a6652');
      b.r(4, 12, 6, 8, PAPER).r(9, 12, 1, 8, '#d8d0b8').r(5, 13, 3, 1, '#3c3028').r(6, 14, 1, 2, '#3c3028').r(5, 17, 3, 1, '#3c3028').r(6, 18, 1, 1, RED);
    }],
    grovefog: [16, 28, (b) => {
      b.r(7, 0, 2, 2, WOODD).r(1, 2, 14, 2, WOODD).r(1, 2, 14, 1, WOOD).r(2, 4, 12, 20, '#cfd8cc').r(3, 5, 10, 18, '#fdfdf8').r(0, 24, 16, 2, WOODD).r(0, 24, 16, 1, WOOD);
      b.r(4, 12, 7, 1, '#f0f2ee').r(5, 15, 7, 1, '#f0f2ee').p(11, 20, RED).p(11, 21, RED).r(7, 26, 2, 2, RED);
    }],
    grovechime: [15, 27, (b, f) => {
      const d = [0, 1, -1][f];
      b.r(7, 0, 1, 4, WOODD).ell(7.5, 5, 6, 1.6, CANE[0]).ell(7.5, 4.4, 5.4, 1.2, CANE[2]);
      each([[2, 11], [5, 15], [8, 13], [11, 9]], (x, h, i) => { const k = x + Math.round(d * (h / 14)); b.r(x + 1, 6, 1, 3, RED).r(k, 9, 3, h, LEAF[1]).r(k, 9, 1, h, LEAF[2]).r(k + 2, 9, 1, h, LEAF[0]).r(k, 9 + (h >> 1), 3, 1, LEAF[3]).r(k, 8 + h, 3, 1, CANE[2]); });
    }, (o, t) => (o.t < 1.8 ? 1 + (Math.floor(t * 5) % 2) : 0)],
  });

  // ---------- 地里的茶树 ----------
  G.FarmArt.add('grovetree', { leaf: '#4a8f3e', seed: '#7a5236', more: { V: '#d2f08a', T: '#8a5a34' }, rows: [
    ['.....LG.......', '...LGGGD.LG...', '..LGGDGGLGGD..', '..DGGGDGGDGD..', '...DDGGGDDD...', '.....DTD......', '......T.......'],
    ['......LG......', '...LG.LGGD....', '..LGGDGGGDLG..', '.LGGGDDGDLGGD.', '.DGGDLGGGDGGD.', '..DDLGGDGGDD..', '..LGGDGGGDGD..', '...DDGGDDDD...', '.....DTD......', '......T.......'],
    ['..V...V...V...', '.VLV.VLV.VLV..', '..GV.VG..VG...', '.LGGDLGGDGGD..', 'LGGDGGGDGGDGD.', 'LGGGDGGDLGGGD.', 'DGGDLGGGDGGDD.', '.DDLGGDGGGDGD.', '.LGGDGGGDGGGD.', '.DGGGDGGDDGDD.', '..DDGGDDGGDD..', '....DDTDDD....', '......T.......'],
  ] });

  // ---------- 小图标 ----------
  I.fish('groveayu', { W: 2, back: '#66854c', side: '#eaf0dc', tail: '#e6bc48', stripe: '#f4dc74' });
  I.defineMap('grovebud', ['......L.......', '.....LLG......', '.....LGG......', '.LL..LGg...LL.', 'LGGL.LGg..LGGd', 'LGGGL.Gg.LGGGd', '.dGGGLGgLGGGd.', '.dGPGGGgGGPGd.', '..dGPGGgGPGd..', '...ddGGgGdd...', '.....dGgd.....', '......gg......', '......gg......', '.......g......'], { L: LEAF[3], G: LEAF[2], P: '#b9e07a', g: LEAF[1], d: LEAF[0] });
  I.define('grovetea', (b) => { b.r(1, 5, 12, 8, '#e8d8b0').r(1, 5, 12, 1, PAPER).line(1, 5, 4, 2, PAPER).line(12, 5, 9, 2, PAPER).r(4, 2, 6, 3, '#f4e8c8').ell(7, 8.4, 5, 3.4, '#355a30').ell(6.4, 7.6, 4, 2.4, '#4f7a3a'); each([[3, 8, 5, 6], [6, 9, 8, 7], [8, 10, 11, 9], [5, 10, 6, 11], [7, 5, 9, 6]], (x, y, u, v) => b.line(x, y, u, v, '#8fb458').p(u, v, '#c8dc8a')); });
  I.defineMap('groveshoot', ['.....g..g...', '......gGg...', '.....gGGg...', '.....bGgBb..', '....bBGdBb..', '....bPBBdb..', '....bBBdBb..', '...bBPdBBb..', '...bPBBBdb..', '...bBBBdBBb.', '...bBPdBPBb.', '...bPBBBBdb.', '...cWWcWWWc.', '....cWWWWc..'], { g: LEAF[1], G: LEAF[2], b: '#7a4a3a', B: '#bfa552', d: '#8f7434', P: '#e6d48a', W: PAPER, c: '#d8c8a0' });
  I.define('grovenet', (b) => { b.r(6, 4, 3, 10, PAPER).r(8, 4, 1, 10, '#d8d8c8'); for (let y = 5; y < 12; y++) { const w = 1 + Math.round((y - 4) * 0.8); for (let x = -w; x <= w; x++) if ((x + y) & 1 || y === 11) b.p(7 + x, y, x > 1 ? '#e4e4d4' : '#ffffff'); } b.ell(7.5, 2.8, 3.4, 2.6, '#5a6a42').ell(6.8, 2, 2, 1.2, '#8a9a62').r(5, 4, 5, 1, '#4a5636'); });
  I.define('grovehoney', (b) => { b.ell(7, 9, 5.8, 4.8, '#d88a1e').r(1, 6, 12, 5, '#d88a1e').ell(6.4, 8.6, 4.6, 3.8, '#f8b636').r(3, 6, 2, 5, '#ffe28a').r(2, 4, 10, 2, '#f4e8c8').r(2, 4, 10, 1, PAPER).ell(7, 2.6, 4.4, 2, '#7aa8d0').r(3, 2, 8, 2, '#7aa8d0').p(5, 2, PAPER).p(8, 2, PAPER).p(10, 3, PAPER).r(9, 8, 2, 2, '#c8701a').p(8, 10, '#c8701a'); });
  I.define('groveknife', (b) => { b.line(8, 9, 12, 13, WOOD).line(9, 9, 13, 13, WOODD).line(7, 9, 11, 13, WOODL); for (let i = 0; i < 9; i++) b.r(i + (i > 5 ? 1 : 0), Math.max(0, i - 1), 4, 2, i % 3 ? '#b8c0cc' : '#dfe6ee'); b.line(0, 1, 7, 9, '#fff').line(4, 0, 11, 7, IRON).r(8, 9, 2, 2, RED).p(7, 11, RED).p(6, 12, RED); });
  I.define('grove_tube', (b) => { b.ell(7, 9.4, 7, 3.6, LEAF[0]).r(0, 6, 14, 3, LEAF[1]).r(0, 6, 14, 1, LEAF[2]).ell(7, 7, 6, 2, CANE[2]).ell(7.6, 7, 4.2, 1.7, '#c89a5a').ell(7, 6.6, 3, 0.9, '#ecca88').r(2, 6, 2, 1, '#a87840').p(10, 6, WOODD).p(5, 8, '#8a5a34').p(8, 8, '#a8703f').r(6, 9, 1, 3, LEAF[2]).p(12, 8, LEAF[3]); steam(b); });
  I.define('grove_shoot', (b) => { bowl(b, '#4f7a8a', '#7a3f1e'); each([[3, 4], [7, 3], [5, 6], [9, 5]], (x, y) => b.r(x, y, 4, 2, '#c8803a').r(x, y, 3, 1, '#f0b868').p(x + 3, y + 1, '#8a4c20')); b.p(6, 5, LEAF[2]).p(10, 4, LEAF[2]).p(4, 7, LEAF[1]); steam(b); });
  I.define('grove_shrimp', (b) => { plate(b, '#d4e4e8'); each([[1, 7, 4, 9], [5, 10, 7, 11], [8, 5, 10, 4], [11, 9, 12, 7]], (x, y, u, v) => b.line(x, y, u, v, LEAF[1]).p(u, v, LEAF[2])); each([[3, 5], [8, 6], [5, 8]], (x, y) => b.r(x, y, 3, 1, '#ffc4ae').r(x - 1, y + 1, 2, 1, '#fff0e6').r(x + 2, y + 1, 2, 1, '#ff9e86').r(x + 1, y + 2, 2, 1, '#ffd8c8').p(x, y, '#fff8f2')); b.p(7, 7, LEAF[2]).p(4, 8, LEAF[1]); });
  I.define('grove_honeyfish', (b) => { plate(b, '#e8dcc0'); b.ell(8, 8, 4.8, 2.2, '#c86a1e').line(1, 6, 4, 8, '#c86a1e').line(1, 10, 4, 8, '#a8501a').ell(7.6, 7.4, 3.8, 1.2, '#f4a83a').r(6, 6, 3, 1, '#ffe28a').p(11, 7, WOODD).line(5, 9, 6, 7, '#8a3f14').line(8, 9, 9, 7, '#8a3f14').p(3, 11, '#f8b636').r(9, 11, 2, 1, '#f8b636').p(12, 9, LEAF[2]).p(11, 10, LEAF[1]); });
  I.define('grove_ball', (b) => { bowl(b, '#7fae9a', '#f6e6a0'); each([[4, 5.6], [8.4, 4.8], [6.8, 7]], (x, y) => b.ell(x, y, 1.9, 1.6, '#d8d4c0').ell(x - 0.3, y - 0.4, 1.3, 1, '#ffffff')); b.r(9, 7, 3, 1, '#fff').p(11, 6, '#e4dcc0').p(6, 4, LEAF[1]).p(3, 7, LEAF[1]).p(10, 6, LEAF[2]); steam(b); });
})(globalThis.G = globalThis.G || {});
