// 芦花荡在自家村子里也看得见的：镇上的人、那边来的客人长什么样，新鱼、新料、新菜、小玩意的图标，送的家具。
// 跟着头一批下载，压好了不过 6KB。到了那儿才看得见的，放 art/demo.js。
(function (G) {
  'use strict';

  const PAL = G.PAL, WOOD = PAL.wood, WOODD = PAL.woodDark, STRAW = '#e2c98a', I = G.Icons, { plate, bowl, steam } = I.kit;

  G.TownArt.add('demo', {
    folk: {
      demoma: { skin: 1, hair: 4, style: 'bun', shirtColor: '#6f9a8a', pantsColor: '#4a6a60', cut: 'dress', apron: true },
      demosu: { skin: 2, hair: 1, style: 'short', shirtColor: '#4f7fb0', pants: 1, hat: 'straw' },
      demolan: { skin: 0, hair: 1, style: 'long', shirtColor: '#c86f8a', pantsColor: '#7a4f7a', cut: 'dress' },
      demoge: { skin: 1, hair: 0, style: 'short', shirtColor: '#e0a84a', pants: 2, hat: 'band', hatColor: '#c8553d' },
      demobo: { skin: 2, hair: 4, style: 'short', shirtColor: '#8a9a5a', pants: 1, beard: true, hat: 'straw' },
      demoying: { skin: 0, hair: 1, style: 'long', shirtColor: '#5fa88a', pantsColor: '#f2f4e4', cut: 'dress' },
    },
    props: { demobo: (b) => b.line(13, 9, 13, 21, WOOD).line(13, 9, 9, 8, PAL.iron) },                 // 正对着人时手上拿的
    stranger: (k, n) => ({ hat: 'straw', shirtColor: ['#7fa8c0', '#c0a87f', '#8ab08a', '#c08a8a', '#a890b8'][n] }),
  });

  G.join(G.Sprites.CAST, { 905: { skin: 2, hair: 1, style: 'short', shirtColor: '#4f7fb0', pants: 1, hat: 'straw' } });      // 坐到自家店里来的，按 story 里写的 seed 认

  I.fish('reedfish', { W: 1.8, back: '#7f9a92', side: '#eef4ee', tail: '#a8bcb4' });
  I.define('lotusseed', (b) => b.ell(7, 8, 5.6, 4.6, '#6f9a45').ell(7, 7, 4.8, 3.4, '#9cc45e').ell(5, 6, 1.3, 1.1, '#fff3dc').ell(9, 6, 1.3, 1.1, '#fff3dc').ell(7, 8.4, 1.3, 1.1, '#fff3dc'));
  I.define('caltrop', (b) => b.ell(7, 8, 4, 3.4, '#8a3a4a').line(1, 4, 4, 8, '#8a3a4a').line(12, 4, 9, 8, '#8a3a4a').ell(6, 6.6, 2.4, 1.2, '#c0687a'));
  I.define('reedegg', (b) => b.ell(7, 7.6, 4, 5, '#d4e2dc').ell(6, 6.4, 2.4, 3, '#f2faf4').p(8, 10, '#a8bcb4').p(9, 6, '#a8bcb4'));
  I.define('reedpipe', (b) => b.line(1, 11, 11, 1, STRAW).line(2, 12, 12, 2, '#b8944a').p(5, 8, WOODD).p(7, 6, WOODD).p(9, 4, WOODD).line(8, 9, 11, 12, '#c8553d'));
  I.define('reed_grill', (b) => { plate(b); b.r(1, 8, 12, 3, '#7fae4e').r(1, 8, 12, 1, '#a8cc70').ell(7, 7.4, 4.6, 1.8, '#d89a54').ell(6, 6.8, 3, 0.8, '#f4c888').p(10, 7, WOODD); });
  I.define('lotus_congee', (b) => { bowl(b, '#6f9ab0', '#fbf4e2'); b.ell(5, 6.4, 1.2, 0.9, '#f2dca8').ell(9, 6.6, 1.2, 0.9, '#f2dca8').p(7, 6, '#c8553d'); steam(b); });

  G.DecorArt.add({ reedbroom: [15, 25, (b) => { b.r(7, 0, 1, 3, WOODD).line(7, 2, 7, 12, WOOD).r(5, 11, 5, 2, '#c8553d'); for (let i = 0; i < 9; i++) b.line(7, 13, 2 + i, 22 + (i % 2) * 2, i % 2 ? '#fff6e0' : STRAW); }] });
})(globalThis.G = globalThis.G || {});
