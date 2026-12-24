// 屋子接大以后添的家具：厢房里的八件、院子里的八件。写法和规矩都在 places/decor.js，画在晚到的 art/furnmore.js、art/furnout.js。不依赖 DOM。
(function (G) {
  'use strict';

  const D = G.Decor;
  const floor = (tab, id, name, w, h, tall, price, cosy, text, more) => D.add(tab, 'floor', id, name, w, h, tall, price, cosy, text, Object.assign({ turn: 4 }, more));
  const yard = (...a) => { const more = Object.assign({ cot: 7 }, a.pop()); floor('yard', ...a, more); };      // 盖了小院才买得到
  const season = (s, lines) => lines[G.Year.look(s)] || lines.summer;

  // ---------- 厢房里的 ----------
  floor('home', 'coatrack', '衣架', 2, 1, 30, 750, 3, '明天穿哪件，今晚先挂好', { use: 'open', label: '换衣裳', open: { panel: 'wear' } });
  floor('home', 'camphor', '樟木箱', 2, 1, 8, 900, 4, '掀开盖，一股樟木香', { use: 'open', label: '开箱', open: { panel: 'bag' } });
  floor('play', 'rodrack', '鱼竿架', 2, 1, 30, 1300, 5, '三根竿，一根比一根长', { use: 'look', label: '看看竿', say: [
    (s) => { const b = G.Home.biggest(s); return b ? `这根拽过 ${b.cm} 厘米的${G.FISH[b.sp].name}，到现在还弯着` : '三根竿，哪根都还没见过大鱼'; }, '擦了擦竿子，手又痒了'] });
  floor('home', 'desk', '书案', 2, 1, 16, 1400, 5, '笔墨纸砚，一样不缺', { use: 'move', label: '写几笔', say: ['写了个「渔」字，三点水全溅袖子上了', '抄菜单，抄到一半抄饿了', '记账。这一页怎么又是买家具'] });
  floor('home', 'eight_table', '八仙桌', 3, 3, 14, 2400, 6, '一张桌，一把椅，三条凳', { use: 'sit', label: '坐坐', say: ['主位先坐了，菜等会儿再说', '坐得下八个人。先擦擦桌子'] });
  floor('play', 'puppet', '皮影台', 2, 1, 32, 5600, 9, '点上灯，打鱼的和鱼就活了', { use: 'flip', label: '演一出', lamp: 60, say: ['灯一亮，打鱼的跟那条大鱼又打起来了', '散场。鱼赢了，明天接着打'] });
  floor('home', 'kang', '暖炕', 3, 2, 10, 9800, 12, '底下烧着火，上头铺着三床被', { use: 'rest', label: '上炕', say: ['炕头是热的，腰先不疼了', '翻个身，还有一块更暖的'] });
  floor('home', 'treasure', '多宝格', 3, 1, 38, 12000, 13, '九个格子，留给这一年的事', { use: 'look', label: '看看', say: [
    (s) => { const n = D.trove(s).filter((q) => q.has).length; return n === 9 ? '九格都满了。这一年，没白过' : n ? `九格摆上了 ${n} 格，空着的不急` : '九格都空着。慢慢来，会满的'; }, (s) => keepsake(s, 0), (s) => keepsake(s, 1)] });

  // ---------- 院子里的 ----------
  yard('pails', '一担水桶', 2, 1, 6, 260, 2, '挑回来，一路洒了半桶', { use: 'move', label: '舀一瓢', say: ['一瓢浇了花，半瓢浇了鞋', '桶里漂着片叶子，捞了又落一片'] });
  yard('clothesline', '晾衣竿', 3, 1, 28, 380, 2, '晾着花布、围裙，还有一只袜子', { use: 'move', label: '抖一抖', say: [(s) => (s.daily.weather === '小雨' ? '下着呢还晾着，越晾越湿' : '抖一抖，全是太阳味儿'), '另一只袜子，猫知道在哪儿'] });
  yard('pinwheel', '风车架', 1, 1, 26, 450, 3, '一有风，三个一起转', { use: 'move', label: '吹一口', say: ['呼地一下，三个全转了', '吹得头晕，风车还没停'] });
  yard('stone_table', '石桌石凳', 3, 2, 6, 1500, 5, '夏天切瓜，冬天落雪', { use: 'sit', label: '坐坐', say: ['石凳凉丝丝的，坐一下就醒了', '一抬头就是天，菜都多吃两口'] });
  yard('henhouse', '鸡窝', 2, 1, 16, 1800, 5, '住着一只母鸡，脾气比猫大', { use: 'move', label: '摸摸蛋', daily: ['egg', 2], given: '摸出两个蛋，还热着', say: ['它瞪了一眼：今天的给过了', '咯咯两声，像在说「还来」'] });
  yard('string_lights', '灯串', 3, 1, 36, 2600, 6, '两根竹竿，牵着一溜小灯', { use: 'flip', label: '点灯', lamp: 90, say: ['一盏一盏亮过去，院子也不黑了', '灯熄了，月亮接着照'] });
  yard('hammock', '吊床', 3, 1, 14, 3200, 7, '两头一拴，躺进去就是一下午', { use: 'rest', label: '躺一躺', say: ['晃着晃着，天跟着晃', '猫也想上来，等它想好再说'] });
  yard('arbor', '葡萄架', 3, 2, 44, 15000, 15, '一架子叶子，一架子阴凉', { use: 'sit', label: '架下坐坐', say: [
    (s) => season(s, { spring: '藤刚冒芽，影子还遮不住一个人', summer: '叶子密得漏不下太阳，底下凉快', autumn: '一抬手就是一串。甜的都叫鸟挑走了', snow: '一架子枯藤，雪替它开了花' }), '坐这儿听得见隔壁说话，隔壁也听得见我'] });

  G.FURN_SETS.push(
    { id: 'wing', name: '东厢待客', ids: ['desk', 'eight_table', 'kang'], cosy: 6 },
    { id: 'chores', name: '院里过日子', ids: ['pails', 'clothesline', 'henhouse', 'pinwheel'], cosy: 5 },
    { id: 'yard', name: '院里纳凉', ids: ['stone_table', 'hammock', 'string_lights', 'arbor'], cosy: 8 },
  );

  // ---------- 多宝格里摆着什么 ----------

  const been = (id) => (s) => s.towns[id].been > 0;
  const TROVE = [
    ['fish', (s) => !!G.Home.biggest(s), '木头刻的鱼，照着最大那条刻的'], ['cat', (s) => s.cat.home, '瓷猫一只，跟真的一样胖'], ['medal', (s) => Object.keys(s.plaques).length > 0, '小小一块匾，办鱼宴挣来的'],
    ['lamp', (s) => s.tale.home > 0, '一盏小船灯，他从船上带回来的'], ['sand', been('sand'), '月牙镇的铜铃，碰一下响半天'], ['snow', been('snow'), '云顶镇的木陀螺，桌上能转一刻钟'],
    ['maple', been('maple'), '枫桥的拨浪鼓，路过就想摇两下'], ['grove', been('grove'), '竹溪的小竹篮，装得下三颗枣'], ['capital', been('capital'), '京城的鸽哨，对着风就响'],
  ];
  /** 多宝格那九格：[{ id, has 摆上了没有, text }]。抓过的鱼、家里的猫、得的匾、他带回来的灯，和去过的五个镇。 */
  D.trove = (s) => TROVE.map(([id, has, text]) => ({ id, has: !!has(s), text }));
  /** 摆上了的里头，说一样；k 是接连看的第几样，隔天换一样。 */
  function keepsake(s, k) {
    const list = D.trove(s).filter((q) => q.has);
    return list.length ? list[(s.day * 2 + k) % list.length].text : '擦了擦格子，先擦干净等着';
  }
})(globalThis.G = globalThis.G || {});
