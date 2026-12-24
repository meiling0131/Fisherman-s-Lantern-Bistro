// 芦花荡是怎么走到的：自己的一条支线。什么时候轮到、一步一步怎么写，见 story/side.js 的 ARCS；话怎么写，见 story/lore.js 的 SCENES。
// 画在 art/demo.js 的 G.Scenery.add 里；来吃饭的人长什么样，在 art/demoicons.js 的 G.Sprites.CAST 里。free：老存档也从头看，不跟别的线排队，外镇的线都写上。
(function (G) {
  'use strict';

  const L = G.Lore, { on, ask, if0, if1, show } = L.kit, SU = '撑船的阿苏';

  G.Side.add({
    id: 'reed', rest: 1, free: true, apart: 3, when: (s) => s.day >= 3,
    steps: [{ id: 'reed1', guest: 'su' }, { id: 'reed2', place: 'demo' }],      // 头一步讲完，places/demo.js 的 open 就放行；第二步到了那儿自己放
    gifts: { reed2: (s) => G.Evening.accept(s, { wood: 6 }) },                  // 讲完哪一步给什么；wood、recipe、draw、coins，或者哪样料
  });
  L.add({
    guests: { su: { name: SU, seed: 905, hello: '有没有热汤？' } },
    arcs: { reed: { name: '下游来的船', icon: 'boat', after: '芦花荡的水路，走熟了。' } },
    hints: { reed1: '中午开着门，河上会来一条没见过的船。', reed2: '到渡口坐船，去下游的芦花荡。' },
    scenes: {
      reed1: () => on('reedboat',
        [SU, '这碗汤，我们那儿的人都没喝过。'],
        ['阿渔', '你们那儿是哪儿？'],
        [SU, '下游，一荡芦苇。船能到，路到不了。', show('point')],
        ask('reed', '远不远？', '有鱼吗？'),
        if0('reed', SU, '顺水半个钟头。'),
        if1('reed', SU, '有。比你们这儿的小，香。'),
        [SU, '哪天来，在渡口喊一声就行。']),
      reed2: (f) => on('reedboat',
        ['', '船拐了个弯，两岸一下子全白了。'],
        [SU, '到了。脚底下是桥板，慢点走。', show('point')],
        f.home ? ['阿舟', '……我以前怎么没来过。'] : ['阿渔', '这一片，得写信告诉他。'],
        [SU, '他们听说来了个开馆子的，都在等你尝尝。'],
        ['', '风一停，芦花还在往下落。']),
    },
    uses: { reed2: ['home'] },      // 这一段用得到哪几样光景，见 story/lore.js 的 FACTS；写在 scenes 的 f 里
  });
})(globalThis.G = globalThis.G || {});
