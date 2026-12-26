// 画像先生路过小馆：头一张画，和一本空册子。相册的规则在 places/album.js，画在晚到的 art/album.js。不依赖 DOM。
(function (G) {
  'use strict';

  const L = G.Lore, { on, ask, if0, if1, show } = L.kit, HER = '阿渔', HIM = '阿舟', MAN = '画像先生', DUSK = 18;

  // 第五天雪封了路，路扫开，他正好走到这儿。老存档头一回清静下来就见得着；天黑了没法画，画要等晚到的那一批
  G.Side.add({
    id: 'album', rest: 1, free: true, when: (s) => G.Year.nth(s) >= 5, walk: (s) => G.Album.count(s) > 0,
    steps: [{ id: 'album1', when: (s) => !s.open && s.clock < DUSK && !(G.LATE && G.LATE.length) }],
  });

  L.add({
    arcs: { album: { name: '画像先生', icon: 'album', after: '走到好地方，喊他一声。一盏茶画好一张，收在相册里。' } },
    hints: { album1: '小馆门口支着个画架。不营业的时候过去看看。' },
    uses: { album1: ['home'] },
    scenes: {
      album1: (f) => on('albumeasel', ['', '小馆门口支起个画架，后头蹲着个人，眯着一只眼。'], ...(f.home ? [
        [MAN, '都别动。'],
        [HIM, '先生，我正搬凳子呢。'],
        [MAN, '搬着。挺好。'],
        ['', '一盏茶的工夫，纸递过来了。两个人并排站着。', show('paper')],
        [HER, '我看前头。他这是看哪儿呢？'],
        [HIM, '看小馆。'],
        [MAN, '小馆在你后头。'],
        ['', '他从箱子底下翻出一本空册子，二十八页。', show('book')],
        [HER, '这么厚，画得满吗？'],
        [MAN, '走到好地方，喊我一声。我腿快。'],
        [HER, '画呢，也快？'],
        [MAN, '一盏茶。再快，就不像你了。'],
      ] : [
        [MAN, '别动。'],
        [HER, '我还没说话呢。'],
        [MAN, '话可以说，眉毛别动。'],
        ['', '一盏茶的工夫，纸递过来了。她站在左边，右边空着。', show('paper')],
        [HER, '这边怎么空着？'],
        [MAN, '你自己站偏的。像给谁留了个地方。'],
        ask('half', '没有的事', '……往后能补上吗'),
        if0('half', MAN, '那我把你挪到中间？'), if0('half', HER, '……不用挪。'),
        if1('half', MAN, '人来了，添两笔就成。'), if1('half', HER, '……那您别走太远。'),
        ['', '他从箱子底下翻出一本空册子，二十八页。', show('book')],
        [MAN, '走到好地方，喊我一声。我腿快。'],
        [HER, '画呢，也快？'],
        [MAN, '一盏茶。再快，就不像你了。'],
      ])),
    },
  });
  L.NOTES.album = () => '听说有位先生给你画像，画到边上总空一块。空着吧，别让他乱添。等我回来，自己站进去。';
  /** 他没回来的时候照的，张张空着半边：中秋走回家的路上翻开了。 */
  L.WALK.album = () => [[HIM, '这本册子，怎么张张都空着半边？'], [HER, '……站歪了。'], [HIM, '张张都往一边歪？'], [HER, '风大。']];
})(globalThis.G = globalThis.G || {});
