// 枫桥在自家村子里也看得见的：镇上的人、那边来的客人长什么样；料、鱼、菜、小玩意的图标；送的三样家具。
// 这一份跟着头一批下载，要小（压好了 6KB 以内）；镇子本身的画在 art/maple.js、art/mapleland.js，标题出来以后才来。
(function (G) {
  'use strict';

  const PAL = G.PAL, I = G.Icons, { bowl, plate, steam } = I.kit;
  const WOOD = PAL.wood, WOODD = PAL.woodDark, WOODL = '#d7a468', BAM = '#d8c06a', BAMD = '#9a8236', INK = '#3a3444', WHITE = '#fffaf0', RED = '#d8453a', JADE = '#5fa87a', GOLD = '#ffcf5a';
  const each = (list, fn) => list.forEach((q) => fn(...q));
  const BLUE = { kind: 'calico', on: 'top', ink: '#dfe8f4' };                       // 蓝印花布

  G.TownArt.add('maple', {
    folk: {
      guisao: { skin: 1, hair: 1, style: 'bun', shirtColor: '#3f5f98', pantsColor: '#2f466e', print: { kind: 'calico', on: 'all', ink: '#dfe8f4' }, apron: true },
      dasao: { skin: 2, hair: 1, style: 'bun', shirtColor: '#4f8f96', pantsColor: '#34606a', hat: 'straw', sleeve: 'bare', sash: '#e0a040' },
      aling: { skin: 0, hair: 1, style: 'long', shirtColor: '#8ac884', pantsColor: '#f4d8d4', cut: 'dress', hat: 'band', hatColor: '#e8708a', trim: '#4f8f5a' },
      liushuo: { skin: 0, hair: 4, style: 'short', shirtColor: '#6a5a8a', pantsColor: '#54466e', cut: 'robe', hat: 'cap', hatColor: '#3f3a52', beard: true, trim: '#c8b890' },
      wupo: { skin: 1, hair: 4, style: 'bun', shirtColor: '#8a5a66', pantsColor: '#4f4458', apron: true, apronColor: '#c8d4dc' },
      laocui: { skin: 3, hair: 4, style: 'short', shirtColor: '#7f8a6a', pantsColor: '#4f5a48', hat: 'straw', hatColor: '#c8a050', beard: true, cape: 'straw', capeColor: '#b8904e' },
      sanbo: G.Sprites.CAST[412],                                                   // 来小馆吃过饭的那位，同一张脸
      wushu: { skin: 0, hair: 1, style: 'short', shirtColor: '#d8b070', pantsColor: '#a8803f', cut: 'robe', pin: 'mpbald', trim: '#7a5a34' },
      laoheshang: { skin: 1, hair: 4, style: 'short', shirtColor: '#8f8a84', pantsColor: '#6a6464', cut: 'robe', hat: 'cap', hatColor: '#5f6478', trim: '#c8903a', beard: true },
    },
    props: {
      guisao: (b) => b.ell(8, 17, 4, 2, INK).ell(8, 16.4, 3.4, 1.4, '#c8d4dc').r(5, 16, 5, 1, '#f4f8fa').p(6, 15, '#6fbf55').p(9, 16, RED),                                        // 端着一盘清蒸鱼
      dasao: (b) => b.line(14, 1, 13, 15, WOOD).line(13, 15, 12, 22, WOODD).line(14, 15, 13, 22, WOOD),                                                                              // 一支橹
      aling: (b) => b.ell(8, 18, 4, 2.6, BAMD).r(4, 16, 8, 2, BAM).r(5, 15, 2, 2, '#7a3448').r(8, 14, 2, 2, '#7a3448').p(10, 15, '#8ac85a').p(7, 15, '#a85a6a'),                      // 一篮菱角
      liushuo: (b) => { each([[-2, 13], [-1, 12], [0, 12], [1, 12], [2, 13]], (d, y) => b.line(12, 18, 12 + d * 1.6, y, d % 2 ? '#d8ccb0' : WHITE)); b.p(12, 18, WOODD); },           // 一把折扇
      wupo: (b) => b.line(12, 12, 14, 19, WOODL).line(13, 12, 15, 19, WOOD),                                                                                                         // 捶衣裳的棒槌
      laocui: (b) => b.line(15, 0, 13, 22, BAM).p(15, 5, BAMD).p(14, 11, BAMD).p(14, 17, BAMD).r(14, 0, 2, 3, RED).p(13, 2, RED),                                                      // 赶鸭子的长竹竿
      sanbo: (b) => b.line(13, 9, 12, 21, WOODD).r(12, 11, 2, 7, '#c8483a').r(12, 11, 1, 7, '#f08a6a').p(12, 18, '#8a2f2a').p(13, 10, GOLD),                                            // 收着的伞
      wushu: (b) => b.line(14, 6, 12, 16, BAM).line(12, 16, 9, 21, BAMD).line(12, 16, 11, 22, WOODL).line(12, 16, 13, 22, BAMD),                                                       // 比他还高的扫帚
      laoheshang: (b) => each([[6, 16], [5, 17], [5, 18], [6, 19], [8, 20], [10, 19], [11, 18], [11, 17], [10, 16]], (x, y) => b.p(x, y, x % 2 ? '#7a4a2c' : '#b8784a')),               // 一串念珠
    },
    stranger: (k, n, shirt) => (k < 2 ? { hat: 'straw', hatColor: ['#d8b45a', '#c8a050', '#e4c878', '#b8904e', '#d0b060'][n] }
      : k === 2 ? { hat: 'band', hatColor: ['#3f5f98', '#5f8f7a', '#c8584a', '#6a5a8a', '#4f7f8a'][n], shirtColor: '#4a6aa0', print: BLUE }
        : { hat: '', cut: k === 3 ? 'dress' : 'robe', style: k === 3 ? 'bun' : 'short', trim: ['#e8d8b0', '#c8584a', '#5f8f7a', '#f0e8d8', '#c8903a'][n], pantsColor: G.Color.dim(PAL.cloth[shirt], 0.2) }),
  });
  // 小沙弥剃得光光的脑袋：借头饰的写法，盖在头发上
  G.join(G.Pins, { mpbald: { pal: { 0: '#f3cfa6', 1: '#fff2da', 2: '#cf9f7c' },
    down: [3, '...00000000...', '..0011100000..', '.000110000002.', '.000000000002.', '.000......002.', '.00........02.', '.0..........2.', '.2..........2.', '.2..........2.'],
    up: [3, '...00000000...', '..0000111000..', '.000000110002.', '.000000000002.', '.000000000002.', '.000000000002.', '.200000000002.', '.200000000022.', '.200000000222.', '..2222222222..'],
    right: [3, '...00000000...', '..0000111000..', '.000000110000.', '.200000000000.', '.2000000......', '.200000.......', '.200020.......', '.200020.......', '.22000........', '..22..........'],
  } });
  G.join(G.Sprites.CAST, {
    918: { skin: 1, hair: 1, style: 'twin', shirtColor: '#e8704a', pantsColor: '#4f7f96', hatColor: '#ffcf5a', sleeve: 'bare' },                                                       // 小橹
    919: { skin: 0, hair: 1, style: 'short', shirtColor: '#9ab0a0', pantsColor: '#7a9080', cut: 'robe', hat: 'scholar', hatColor: '#5a5068' },                                      // 赶路的书生
  });

  // ---------- 送的三样 ----------
  const RAG = ['#d8503e', '#5f9a58', '#f0b840', '#5a86c8', '#e88aa0', '#8b6fc0', '#4fa8a0'];                                                                                          // 七个补丁
  G.DecorArt.add({
    mpumbrella: [22, 29, (b, f) => {
      const OIL = '#e8c98a', OILD = '#c89a56', OILL = '#fae8b8';
      if (f) {                                                                      // 收着，插在竹筒里
        b.line(12, 1, 11, 9, WOODD).ell(11, 25, 4, 2.6, BAMD).r(7, 18, 8, 7, BAM).r(7, 18, 1, 7, '#f0e09a').r(14, 18, 1, 7, BAMD).r(7, 21, 8, 1, BAMD).ell(11, 18, 4, 1.4, '#6a5426');
        b.r(9, 5, 5, 13, OILD).r(9, 5, 2, 13, OIL).r(9, 6, 1, 11, OILL).r(10, 4, 3, 1, OILD); RAG.slice(0, 5).forEach((c, i) => b.r(10 + (i % 2) * 2, 6 + i * 2, 2, 2, c));
        return;
      }
      b.line(11, 12, 15, 27, WOODD).line(12, 12, 16, 27, WOOD).r(15, 26, 3, 2, WOODD);                                                                                                   // 撑开，斜靠着
      for (let y = 0; y < 17; y++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((y - 8) / 8.6, 2))) * 11); b.r(11 - w, y, w * 2, 1, y > 11 ? OILD : OIL); }
      each([[11, 0], [3, 3], [19, 3], [0, 9], [21, 9], [5, 15], [17, 15]], (x, y) => b.line(11, 7, x, y, OILD));
      each([[6, 1, 4, 3], [13, 2, 4, 3], [2, 6, 3, 4], [16, 7, 4, 3], [5, 11, 4, 3], [12, 11, 4, 4], [9, 5, 3, 2]], (x, y, w, h) => { const c = RAG[(x + y) % 7]; b.r(x, y, w, h, c).r(x, y, w, 1, G.Color.lit(c, 0.4)).p(x - 1, y + 1, WHITE).p(x + w, y + h - 2, WHITE); });
      b.r(4, 4, 1, 3, OILL).ell(11, 7.6, 1.6, 1.4, WOODD).p(10, 7, WOODL);
    }, (o) => (o.put && o.put.off ? 1 : 0)],
    mpwindow: [31, 25, (b, f) => {                                                 // 窗外一条河：白天有船过，夜里对岸一盏灯
      const dark = f > 5, x = (f % 6) * 6 - 9, sky = dark ? '#28345e' : '#cfe6ea', wall = dark ? '#5a6488' : '#f4f0e6', roof = dark ? '#1e2644' : '#4a5264', wave = dark ? '#34507e' : '#6fb8b0';
      b.r(0, 1, 31, 24, WOODD).r(0, 1, 31, 1, WOODL).r(0, 1, 1, 24, WOODL).r(2, 3, 27, 20, sky).r(2, 13, 27, 10, wave);
      each([[3, 9], [13, 8], [21, 10]], (q, y) => { b.r(q, y, 7, 13 - y, wall).r(q - 1, y - 2, 9, 2, roof).p(q - 1, y - 3, roof).p(q + 7, y - 3, roof); if (dark) b.r(q + 2, y + 1, 2, 2, q === 13 ? GOLD : '#3a4670'); });
      for (let i = 0; i < 9; i++) b.r(3 + (i * 7) % 24, 14 + i, 4, 1, dark ? (i % 3 ? '#4a6a9a' : '#c89a50') : '#b4e0d4');
      if (f % 6) b.r(x, 18, 12, 2, WOODD).r(x + 1, 19, 10, 1, '#4a3034').ell(x + 6, 17, 3.6, 2.4, '#5a5048').r(x + 11, 16, 1, 2, dark ? GOLD : WOODL);
      b.r(1, 3, 1, 20, WOODD).r(29, 3, 1, 20, WOODD).r(15, 3, 1, 20, WOOD);
      each([[7, 3], [23, 3]], (q) => b.r(q, 3, 1, 4, WOOD).r(q, 19, 1, 4, WOOD)); b.r(2, 7, 27, 1, WOOD).r(2, 19, 27, 1, WOOD).r(0, 23, 31, 2, WOOD).r(0, 23, 31, 1, WOODL);
    }, (o) => (G.state && G.state.clock >= 18.5 ? 6 : 0) + (o.t < 2.8 ? 1 + Math.floor(o.t / 0.56) : 0)],
    mpwoodduck: [18, 17, (b, f) => {
      const d = f % 2, y = f === 1 ? 1 : 0;
      b.ell(7.5, 9, 6.6, 3.8, '#e0a84e').ell(6.8, 8, 5, 2.4, '#f8d488').ell(6, 9.4, 3.4, 1.8, '#c8863a').r(0, 5, 2, 3, '#e0a84e').r(11, 4 + y, 4, 5, '#4f8f6a').ell(13, 3.4 + y, 2.8, 2.6, '#4f8f6a').ell(12.4, 2.6 + y, 1.4, 1, '#8fc89a');
      b.r(15, 4 + y, 3, 1, '#f0903a').r(11, 8, 4, 1, WHITE).p(14, 3 + y, INK).r(1, 12, 14, 2, WOOD).r(1, 12, 14, 1, WOODL);
      each([[3.4, 14.6], [12, 14.6]], (x, q) => b.ell(x, q, 2.2, 2.2, '#c8483a').ell(x, q, 0.9, 0.9, d ? WHITE : '#f08a6a'));
    }, (o, t) => (o.t < 1.8 ? 1 + (Math.floor(t * 6) % 2) : 0)],
  });

  // ---------- 小图标 ----------
  I.fish('whitefish', { W: 2.1, back: '#8aa4b4', side: '#f2f8fa', tail: '#a8bcc8', fork: true });
  I.fish('mandarin', { W: 3.5, back: '#7f7a34', side: '#e4d084', tail: '#94883e', peak: 0.62, spots: '#4f4622' });
  I.fish('riceeel', { W: 2, back: '#94622a', side: '#f0c050', tail: '#b07a34', whip: true });
  I.define('lotusroot', (b) => { b.ell(10.4, 3.6, 3.6, 3.2, '#d0a878').ell(10.2, 3, 2.8, 2, '#f0d8b0').p(13, 0, '#7fae4e').ell(8, 6, 2, 2.4, '#a87c50').ell(5, 8.6, 5, 5, '#e4c698').ell(4.8, 8.8, 4.2, 4.2, '#fff8ea'); each([[4, 5], [7, 6], [8, 9], [6, 11], [3, 11], [1, 9], [2, 6]], (x, y) => b.p(x, y, '#8f6440')); b.r(4, 8, 2, 2, '#8f6440'); });
  I.define('waternut', (b) => { b.line(0, 3, 4, 8, '#6a2c40').line(0, 4, 4, 9, '#6a2c40').line(1, 3, 5, 7, '#6a2c40').line(13, 3, 9, 8, '#6a2c40').line(13, 4, 9, 9, '#6a2c40').line(12, 3, 8, 7, '#6a2c40').ell(7, 8.6, 4, 3.4, '#6a2c40').ell(6.4, 7.6, 2.6, 1.4, '#a85a6e').p(1, 4, '#a85a6e').p(2, 5, '#a85a6e').p(6, 7, '#e0a0ac').r(6, 11, 3, 1, '#4a1c2e').p(7, 5, '#8ab85a'); });
  I.define('lotusnut', (b) => { b.line(5, 8, 3, 13, '#5f8f4a').ell(5.6, 5.6, 5.4, 3.8, '#6f9f4e').ell(5.6, 4.4, 5, 2.9, '#a4cc6a'); each([[3, 4], [6, 3], [8, 5], [5, 6]], (x, y) => b.r(x, y, 2, 1, '#fff6dc').p(x, y + 1, '#5a7f3e')); b.ell(10.6, 10.6, 2.6, 2.2, '#f4e6c0').ell(10, 10, 1.4, 1, WHITE).p(12, 10, '#7fae4e'); });
  I.define('duckegg', (b) => { b.ell(5, 7, 3.8, 5, '#a8ccc4').ell(4.4, 6.2, 2.6, 3.6, '#d4ebe2').p(3, 4, WHITE).ell(9.8, 9.2, 3.6, 4.2, '#c0dcd2').ell(9.2, 8.4, 2.4, 2.8, '#eef8f2').p(8, 7, WHITE).p(11, 11, '#9abeb4').p(6, 10, '#8fb4aa'); });
  I.define('steam_whitefish', (b) => { plate(b, '#cfdeec'); b.ell(6.4, 8.2, 5.8, 2.7, '#8fa8b8').ell(6.2, 7.6, 5, 1.9, '#f4fafc').line(11, 8, 13, 5, '#8fa8b8').line(11, 8, 13, 11, '#8fa8b8').line(12, 7, 13, 6, '#dfeaf0').p(2, 7, INK).line(3, 6, 3, 9, '#a8c0cc'); each([[5, 5, 8, 8], [7, 5, 10, 8]], (x, y, u, v) => b.line(x, y, u, v, '#5fb44a')); b.p(6, 8, RED).p(9, 5, RED).p(5, 7, '#ffd870').p(8, 5, '#ffd870'); steam(b); });
  I.define('squirrel_mandarin', (b) => { plate(b); b.ell(7, 8.6, 5.6, 2.9, '#c8481e').ell(7, 7.4, 4.8, 2.7, '#f08a34'); for (let y = 5; y < 10; y += 2) for (let x = 3 + (y % 4 === 1); x < 12; x += 2) b.p(x, y, '#ffd890').p(x, y + 1, '#d8581e'); b.r(0, 4, 3, 4, '#e07a2e').p(0, 5, '#7a2c14').p(1, 4, INK).line(11, 7, 13, 2, '#e07a2e').line(12, 7, 13, 5, '#ffb860'); each([[4, 11], [8, 11], [10, 10], [6, 4]], (x, y) => b.p(x, y, '#7fc85a')); b.p(7, 10, '#ff5a3a').p(3, 9, '#ff5a3a'); });
  I.define('osmanthus_root', (b) => { plate(b, '#e4eadc'); each([[4, 7.4], [10, 7], [7, 9.4]], (x, y) => { b.ell(x, y, 3.2, 2.5, '#8a3a2c').ell(x, y - 0.6, 2.8, 2, '#d8805a'); each([[-1.4, -1], [0.8, -1], [-0.4, 0.4], [-2, 0.2], [1.6, 0.2]], (u, v) => b.p(x + u, y + v, '#fff6e6')); }); each([[2, 5], [7, 5], [12, 5], [5, 11], [9, 12], [6, 7]], (x, y) => b.p(x, y, GOLD)); });
  I.define('lotus_custard', (b) => { bowl(b, '#7ab0a0', '#ffe28a'); b.ell(6, 6.2, 2.6, 0.8, '#fff2b8'); each([[4, 6], [8, 5], [9, 7]], (x, y) => b.r(x, y, 2, 1, WHITE).p(x, y + 1, '#e0c890')); b.p(6, 7, RED).p(11, 6, RED); steam(b); });
  I.define('sizzling_eel', (b) => { plate(b, '#dfe8f2'); b.ell(7, 8.4, 5.4, 3, '#4a2a20'); each([[2, 8, 6, 5], [3, 9, 9, 6], [5, 10, 11, 8], [7, 5, 11, 7], [3, 6, 5, 9]], (x, y, u, v) => b.line(x, y, u, v, '#96602e')); each([[4, 6], [9, 8], [6, 9]], (x, y) => b.p(x, y, '#e8b45a')); b.ell(7, 7, 2, 1.2, '#fff0c4').p(6, 6, '#6fbf55').p(8, 7, '#6fbf55').p(7, 8, '#6fbf55'); each([[2, 3], [5, 2], [9, 3], [12, 4]], (x, y) => b.p(x, y, '#ffcf5a')); steam(b); });
  I.define('waternut_duck', (b) => { b.ell(7, 10, 6.6, 3.8, '#8a4e34').r(0, 6, 14, 4, '#8a4e34').r(0, 7, 1, 3, '#c07a52').r(13, 7, 1, 2, '#5a2e22').r(0, 9, 14, 1, '#6e3c2a').ell(7, 6, 6.4, 2.7, '#b8704a').ell(7, 6, 5.4, 2, '#f4dc98').ell(4.6, 5.4, 2.4, 1.3, '#c8803a').line(6, 5, 8, 2, '#c8803a').r(8, 1, 2, 2, WHITE); each([[8, 6], [10, 5], [7, 7]], (x, y) => b.r(x, y, 2, 1, WHITE).p(x, y + 1, '#e4c8a0')); b.p(4, 7, '#6fbf55').p(11, 7, '#6fbf55').p(3, 5, '#f0b060').p(4, 0, WHITE).p(5, 1, WHITE); });
  I.define('mpgavel', (b) => { b.r(4, 3, 8, 1, '#e8a070').r(3, 4, 9, 1, '#c8784a').r(2, 5, 9, 2, '#b8643e').line(3, 5, 9, 5, '#e8a070').r(1, 7, 10, 4, '#7a3626').r(1, 7, 10, 1, '#a04e34').r(11, 5, 1, 5, '#5a2420').r(12, 3, 1, 6, '#5a2420').line(3, 9, 7, 9, '#5f2a20').line(5, 10, 9, 10, '#94482e'); each([[0, 12, 0, 13], [3, 13, 3, 13], [8, 13, 8, 13], [12, 11, 13, 12], [0, 3, 1, 4], [13, 1, 13, 1]], (x, y, u, v) => b.line(x, y, u, v, '#fff0a8')); });
  I.define('mpbrush', (b) => { b.line(13, 0, 7, 6, BAM).line(13, 1, 8, 6, BAMD).p(11, 2, '#f0e09a').r(6, 6, 2, 2, '#c8483a').ell(4.4, 9, 2, 2, WHITE).line(4, 9, 2, 12, '#e8708a').line(5, 9, 2, 11, '#e8708a').p(1, 13, '#c8486a'); each([[8, 11], [10, 11], [9, 10], [9, 12]], (x, y) => b.p(x, y, '#f08aa0')); b.p(9, 11, GOLD).line(11, 13, 13, 11, '#6fae55'); });
  I.define('mprattle', (b) => { b.r(6, 9, 2, 5, WOODL).r(7, 9, 1, 5, WOODD).ell(7, 5, 4.6, 4.6, '#c8362e').ell(7, 5, 3.5, 3.5, '#fff0cc').line(1, 6, 3, 4, WOODD).line(11, 4, 13, 7, WOODD).r(0, 6, 2, 2, GOLD).r(12, 7, 2, 2, GOLD).ell(7, 5, 1.6, 1.4, '#f08a6a').p(5, 3, WHITE).p(6, 5, '#c8362e').p(8, 5, '#c8362e').p(7, 6, '#c8362e'); });
  I.define('mpbell', (b) => { b.r(6, 0, 2, 2, '#4a5a4a').ell(7, 4.6, 4.2, 3.6, '#6f9484').r(3, 4, 8, 7, '#6f9484').r(2, 10, 10, 2, '#a4c4ac').r(2, 12, 10, 1, '#3f5a50').r(4, 3, 1, 7, '#d0e4cc').r(9, 4, 2, 6, '#4f7264').r(3, 7, 8, 1, '#4f7264').ell(7, 9, 1.2, 1, GOLD).p(6, 5, '#c89a48').p(8, 5, '#c89a48'); });
  I.define('mpbroom', (b) => { b.line(13, 0, 7, 6, BAM).line(13, 1, 8, 6, BAMD).r(6, 6, 2, 2, '#c8483a'); each([[0, 9], [1, 11], [3, 13], [5, 13], [7, 12]], (x, y) => b.line(6, 7, x, y, x % 2 ? BAM : BAMD)); each([[10, 10], [12, 12]], (x, y) => b.p(x, y, '#e2603a').p(x - 1, y + 1, '#e2603a').p(x + 1, y + 1, '#e2603a').p(x, y + 1, '#ffb040')); });
})(globalThis.G = globalThis.G || {});
