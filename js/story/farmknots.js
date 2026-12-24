// 支线「八个结」：她量地的绳子上打了八个结，自己只种到第五个。讲完开第六垄；后三垄底下各埋着一样别人藏的，
// 老周的私房钱罐子挖出来以后，他在篱笆外头种下半垄萝卜。埋在哪一格见 village/farm.js，画在 art/farmknots.js（晚到）。
(function (G) {
  'use strict';

  const L = G.Lore, F = G.Farm, W = G.FarmLore, { on, ask, if0, if1, show } = L.kit;
  const past = (s, id) => G.Side.past(s, id), since = (s, id) => s.day - Math.floor(s.side.seen[id] / 24);
  const THEIRS = ['box', 'pipe', 'jar'];           // 第六、七、八垄底下的

  G.Side.add({
    id: 'knots', rest: 1, free: true, when: (s) => past(s, 'field3') && since(s, 'field3') > 0,
    steps: [{ id: 'field5', when: (s) => !s.open }, { id: 'field6', dark: true, when: (s) => !!s.farm.found.jar }, { id: 'field7', morning: true, days: 3 }],
    gifts: {
      field5: (s) => { F.unroll(s); return null; },
      field6: (s) => { G.Decor.give(s, 'coin_jar'); return null; },
      field7: (s) => { G.Cards.add(s, 1, '虫来了'); return null; },
    },
  });
  G.Decor.add('play', 'floor', 'coin_jar', '听响的罐子', 1, 1, 6, 0, 5, '里头是石子，比钱响', { use: 'move', label: '晃一晃', say: ['哗啦', '哗啦哗啦。还是石子', '老周路过，也晃了一下'] });

  G.join(W.FOUND, {
    box: ['一只铁皮盒子，封条上写着：「谁挖谁是小狗。」', '里头一把花生，还能种。', '豆包不知从哪儿钻了出来：「叫呀。」'],
    pipe: ['一只铜烟袋锅，拿油纸包着，还亮堂。', '纸上有字：「戒了吧。别赖鲁木匠。」', '老周看了半天：「……赖了他九年了。」'],
    jar: ['一只粗陶罐，封得死死的。晃一晃，哗啦哗啦响。', '倒出来全是石子，压着张条子：「钱打酒了。石子给你听个响。」', '老周站在篱笆外头，没进来。'],
  });

  const SCENES = {
    field5: () => on('knots',
      ['', '老周从柴房梁上取下一卷麻绳，抖了抖，灰落了一脸。'],
      ['老周', '量地的。一个结，一垄。'],
      ['', '绳头拴在篱笆上，往东拉。一、二、三、四、五。', show('rope')],
      ['阿渔', '还没完呢。'],
      ['', '六、七、八。后三个结，落在林子里头。', show('east')],
      ['老周', '她打了八个结，种到第五个，就不往东去了。'],
      ['阿渔', '怎么不去了？'],
      ['老周', '她说，东边底下不干净。'],
      ['', '老周咳了一声，抬头看天。', show('cough')],
      ask('east', '那更得挖', '有鬼？'),
      if0('east', '老周', '……挖着什么，先拿给我看。'),
      if1('east', '老周', '比鬼麻烦。……挖着什么，先拿给我看。'),
      ['', '他走两步，回头看一眼；走两步，又看一眼。', show('leave')]),

    field6: (f) => on('knotjar',
      ['', '天黑了。老周坐在田埂上，罐子搁在膝盖上。'],
      ['老周', '我埋的。'],
      ['老周', '年年开春，过来晃一晃。'],
      ['阿渔', '响吗？'],
      ['老周', '……响得很。'],
      ['', '他把条子举到灯底下：「钱打酒了。石子给你听个响。」', show('note')],
      ask('count', '少了多少？', '她怎么知道的？'),
      if0('count', '老周', '够打一坛好的。……她没糊弄我。'),
      if1('count', '老周', '烟袋她也找着了。我藏什么，她都知道。'),
      f.home && ['阿舟', '石子是我捡的。娘说，有大用处。'],
      ['', '石子一颗一颗装回去，封好。他晃了晃。', show('shake')],
      ['老周', '搁你屋里。搁我那儿，我老想晃。'],
      ['老周', '篱笆外头，给我留半垄。'],
      ['阿渔', '您种什么，不长什么。'],
      ['老周', '……种萝卜。']),

    field7: () => on('knotworm',
      ['', '大清早，老周蹲在他那半垄跟前，半天没动。'],
      ['阿渔', '长了没有？'],
      ['', '他让开半步。萝卜冒出来一截，全是歪的。', show('root')],
      ['老周', '你看这儿。'],
      ['阿渔', '看见了。歪的。'],
      ['老周', '不是这个。这儿。'],
      ['', '叶子上一个小眼，圆圆的。一条青虫，正在吃。', show('worm')],
      ['老周', '虫来了。'],
      ask('worm', '我去抓', '那人也能吃了？'),
      if0('worm', '老周', '你敢。'),
      if1('worm', '老周', '能。排它后头。'),
      ['', '日头上来了。他往左边挪了挪，替它挡着。', show('shade')]),
  };

  /** 等着挖下一样：没开到就再收几格，开到了就去翻。 */
  const next = (s) => {
    const k = THEIRS.findIndex((id) => !s.farm.found[id]), bed = `第${'六七八'[k]}垄`;
    return k < 0 ? '罐子挖着了。天黑以后，在家等着。' : F.beds(s) > 5 + k ? `${bed}底下埋着东西。石头、树桩，都敲开看看。` : `再收 ${F.short(s)} 格，开${bed}。老周一天来问三遍。`;
  };
  L.add({
    scenes: SCENES,
    arcs: { knots: { name: '八个结', icon: 'farm', after: '老周那半垄，天天有虫来。他不让抓。' } },
    hints: { field5: '老周在柴房里翻东西。不营业的时候，回小馆附近看看。', field6: next, field7: '老周在篱笆外头种下半垄萝卜。过三天，大清早去看看。' },
    facts: {}, uses: { field6: ['home'] },
  });
  G.join(L.WALK, { knots: () => [['阿舟', '篱笆外头那半垄，谁种的？'], ['阿渔', '你爹。'], ['阿舟', '……长东西了？'], ['阿渔', '长了。歪的。']] });

  // ---------- 他那半垄 ----------

  const SAY = ['歪的。甜不甜，他说虫知道', '虫在吃。先别吵它', '又多了一个眼，他数过了'];
  F.lays.push((s, add) => { if (past(s, 'field6')) add({ kind: 'farm_zhou', act: 'zhou', id: 'zhou', age: Math.min(3, since(s, 'field6')), tall: 4, x: 47, y: 6, w: 3, h: 1 }); });
  /** 点一下：长成以后，一天有两根是给她留的。 */
  F.uses.zhou = (s, o) => {
    const at = { x: (o.x + o.w / 2) * G.TILE, y: o.y * G.TILE }, d = s.daily.farm, mine = past(s, 'field7') && !d.zhou;
    if (mine) { d.zhou = 1; G.bus.emit('farm:egg', Object.assign({ item: 'radish', n: G.addItem(s, 'radish', 2) }, at)); }
    G.bus.emit('farm:peek', Object.assign({ text: mine ? '他给你留了两根，最歪的' : past(s, 'field7') ? SAY[s.day % SAY.length] : '老周种的。他说别问' }, at));
  };
})(globalThis.G = globalThis.G || {});
