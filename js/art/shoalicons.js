// 稀罕的鱼汛：四种新鱼的长相（水里游的、图标），四道菜的图标。规则在 village/shoal.js。跟着头一批下载，要小。
(function (G) {
  'use strict';

  const I = G.Icons, { bowl, plate, steam } = I.kit, LINE = G.PAL.line;

  // 刀鱼头宽尾细，像一把匕首；鲥鱼身子宽，一身亮鳞；四鳃鲈头大，鳃边两道橘红；乌鱼背上一道深，肚里有子
  I.fish('daoyu', { W: 1.9, back: '#a3ad6e', side: '#f6fbff', tail: '#e6c45c', peak: 0.82 });
  I.fish('shiyu', { W: 3.4, back: '#4d9096', side: '#eef8f6', tail: '#5fa4aa', fork: true, spots: '#ffffff' });
  I.fish('sisai', { W: 3.5, back: '#7d5a38', side: '#d8a868', tail: '#9a7248', peak: 0.76, bars: '#4f3626', gills: '#ff6a34' });
  I.fish('wuyu', { W: 3, back: '#56647a', side: '#dfe7ee', tail: '#6a7a92', fork: true, peak: 0.66, stripe: '#3c485c', patch: '#f2b03c' });

  // 图标另画：照水里那张缩小了认不出
  I.defineMap('daoyu', [
    '..........ss..',
    '.........swws.',
    '........swwews',
    '.......gwwwwws',
    '......ggwwwwss',
    '.....ggwwwwsf.',
    '....ggwwwws.f.',
    '...ggwwwss....',
    '...gwwwsf.....',
    '..ggwws.f.....',
    '.yggws........',
    '.yygs.........',
    'yyyy..........',
    'y..y..........',
  ], { g: '#a3ad6e', w: '#f6fbff', s: '#b9c8d4', y: '#e6c45c', f: '#e6c45c', e: LINE });
  I.defineMap('shiyu', [
    '.......tt.....',
    't....bbbbbb...',
    'tt..bbbbbbbb..',
    '.ttbbdbdbdbbb.',
    '.tbbdsdsdsbbeb',
    '..bdsdsdsdsbbb',
    '..bsdsdsdsdss.',
    '.tbdsdsdsdsss.',
    '.tt.sdsdsdss..',
    'tt...sssssss..',
    't......sst....',
    '.......tt.....',
  ], { b: '#4d9096', d: '#a9d0d2', s: '#f4fcfb', t: '#5fa4aa', e: LINE });
  I.defineMap('sisai', [
    '......fffff...',
    '.....fdfdfdf..',
    't...bbdbbdbbb.',
    'tt.bbdbbdbbobb',
    'ttbbdbbdbbobeb',
    'ttbbdbbdbbobbb',
    'tt.bbbbbbbbobb',
    't...lllllllol.',
    '.....llflllll.',
    '......fff.....',
    '.......ff.....',
  ], { b: '#8d683f', d: '#4f3626', o: '#ff6a34', l: '#e8c48c', f: '#b98a52', t: '#9a7248', e: '#fff8e8' });
  I.defineMap('wuyu', [
    '......tt......',
    't....bbbbbb...',
    'tt.bbbbbbbbbb.',
    '.tbbkkkkkkkbbb',
    '.tblllllllllbe',
    '.tbkkkkkkkklbb',
    'tt.lyyyyyylll.',
    't...lyyyylll..',
    '......lll.....',
    '......tt......',
  ], { b: '#56647a', k: '#3c485c', l: '#dfe7ee', y: '#f2b03c', t: '#6a7a92', e: LINE });

  I.defineMap('daoyu_wonton', [
    '..............',
    '.....ww...g...',
    '....wwww.ww...',
    '..wwlpplwwww..',
    '.wwwwllwlpplw.',
    '.wlpplwwwllww.',
    'sswllwwsggwwss',
    'cssssgsssssssc',
    'cccccccccccccc',
    'cccccccccccccc',
    '.cccccccccccc.',
    '.CcccccccccCC.',
    '..CCCCCCCCCC..',
    '....CCCCCC....',
  ], { w: '#fffaf0', l: '#dcbf9a', p: '#ffab8c', g: '#4fa04a', s: '#fff0bc', c: '#5f8fae', C: '#4a7390' });
  I.defineMap('shiyu_steam', [                                          // 鲥鱼连鳞蒸
    '....v...v.....',
    '...v...v......',
    '....v...v.....',
    't...dddddd....',
    'tt.dsgsrsgdd..',
    '.ttsdrdgdrdse.',
    '.ttdsdgdrdsdss',
    'tt.sdsdsdsdss.',
    'pppsssssssssPp',
    'pppppppppppppp',
    '.poooooooooop.',
    '..PPPPPPPPPP..',
  ], { v: '#fff8e8', t: '#5fa4aa', d: '#a9d0d2', s: '#f8fdfc', g: '#6fbf55', r: '#e2583c', e: LINE, p: '#eaf2f8', P: '#b8ccda', o: '#d8a868' });
  I.define('sisai_soup', (b) => {
    bowl(b, '#8a5a3c', '#f6e6b0');
    b.r(3, 5, 3, 1, '#fffaf0').r(8, 6, 3, 1, '#fffaf0').r(5, 7, 3, 1, '#fffaf0').r(9, 4, 2, 1, '#fffaf0');
    b.ell(6.6, 5, 1.2, 0.8, '#5fae4a').p(3, 7, '#5fae4a').p(4, 6, '#3f8544').ell(10.6, 7, 1.1, 0.7, '#3f8544').p(7, 6, '#ff7a3a').p(4, 4, '#ff7a3a');
    steam(b);
  });
  I.define('wuyu_roe', (b) => {
    plate(b, '#4f4a58');
    for (const [x, y] of [[1, 7], [4, 5], [7, 3]]) b.r(x, y, 6, 3, '#f09a2c').r(x, y, 6, 1, '#ffd070').r(x, y + 2, 6, 1, '#c8641c').p(x + 1, y + 1, '#7a3a18').p(x + 4, y + 1, '#7a3a18');
    b.r(2, 11, 3, 1, '#fffaf0').r(6, 10, 3, 1, '#fffaf0').p(10, 9, '#6fbf55').p(11, 8, '#6fbf55').p(3, 10, '#6fbf55');
  });
})(globalThis.G = globalThis.G || {});
