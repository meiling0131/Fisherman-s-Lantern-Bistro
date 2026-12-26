// 彩头铺「这一季」：四季各上一批新货，换季换一批，过季收起来明年再摆；还有换不完的彩头袋。不依赖 DOM。
// 不断换新学《星露谷》1.6 的奖品机（看得见接下来三样，换走一样后头的往前挪），过季不候学《动森》的季节家具。
// state.prize = { got { 货 -> 哪天换的 }, bags 换走过几袋, rack [摆着的三袋各是哪一种], seen 上回去看是第几天 }
(function (G) {
  'use strict';

  const P = (G.Prize = {});
  const D = G.Decor, own = (o, id) => Object.prototype.hasOwnProperty.call(o, id);

  // ---------- 小屋里的十二件 ----------

  const night = (s) => s.clock >= 18 || s.clock < 6;
  const floor = (tab, id, name, w, h, tall, cosy, text, more) => D.add(tab, 'floor', id, name, w, h, tall, 0, cosy, text, Object.assign({ turn: 4 }, more));

  floor('play', 'pz_rabbit', '捣药的月兔', 1, 1, 14, 5, '月亮上下来的，手里的活没停过', { use: 'move', label: '捣两下', say: ['咚、咚、咚。捣的是桂花，不苦', '它歇了一口气，又举起来了'] });
  floor('play', 'pz_cricket', '蛐蛐罐', 1, 1, 6, 4, '夜里自己会叫，像住在草地边上', { use: 'tune', label: '逗一逗', say: [(s) => (night(s) ? '它叫得正起劲，别打断它' : '白天它睡觉。须子动了动，又睡了'), '拿草根碰一碰，它蹬了下腿'] });
  floor('glow', 'pz_moon', '月亮椅', 3, 1, 32, 12, '一弯月亮搁在地上，坐得下两个人', { use: 'sit', how: 'rock', label: '坐上去', lamp: 72, seats: 2, say: ['晃一晃，像坐在天上', '往边上挪一挪，还坐得下一个'] });

  floor('glow', 'pz_fox', '小狐狸手炉', 1, 1, 10, 5, '肚子里有炭，尾巴暖和得很', { use: 'flip', label: '添块炭', lamp: 46, say: ['炭红了，它眯起眼睛', '炭压灭了，肚子还温着'] });
  floor('glow', 'pz_icelamp', '冰花灯', 1, 1, 20, 5, '冰里冻着一枝梅花，点上灯就亮', { use: 'flip', label: '点灯', lamp: 74, say: ['灯一亮，梅花的影子开了一墙', '灯熄了，冰还亮着一点点'] });
  floor('home', 'pz_tent', '雪夜小帐', 3, 2, 34, 13, '外头下雪，里头铺着毯子点着灯', { use: 'sit', label: '钻进去', lamp: 76, seats: 2, say: ['帘子一放，风就进不来了', '里头挤一挤，坐两个正暖和'] });

  D.add('wall', 'wall', 'pz_swallow', '燕子窝', 2, 1, 29, 0, 5, '一窝四张嘴，见人就张开', { use: 'move', label: '数一数', say: ['一、二、三、四，都张着嘴', '大燕子飞出去转了一圈，又回来了'] });
  floor('play', 'pz_frog', '打鼓的青蛙', 1, 1, 12, 5, '下雨前它敲得最响', { use: 'tune', label: '敲一段', say: [(s) => (s.daily.weather === '小雨' ? '下雨了，它敲得更来劲了' : '咚咚呱，咚咚呱。还挺合拍'), '它鼓着腮帮子，等你叫好'] });
  floor('glow', 'pz_tree', '会落花的桃树', 2, 2, 48, 13, '花落了又开，树底下总是粉的', { use: 'move', label: '摇一摇', say: ['花瓣落了一身，先别拍掉', '落了这么多，枝上一朵也没少'] });

  floor('glow', 'pz_lotus', '一缸碗莲', 1, 1, 12, 5, '白天开，夜里合，跟人一样作息', { use: 'move', label: '拨拨水', say: [(s) => (night(s) ? '花合上了，它也睡了' : '开着呢，花心里躺着一粒水珠'), '水一动，底下游出来一条小鱼'] });
  floor('play', 'pz_melon', '西瓜船', 2, 1, 16, 5, '半个西瓜，插根桅杆就能开', { use: 'move', label: '晃一晃', say: ['晃了三下，籽儿掉出来两颗', '船长是只小鸭子，它说开船'] });
  floor('home', 'pz_boat', '乌篷小船', 3, 2, 26, 13, '搁在屋里的船，坐上去还是会晃', { use: 'sit', how: 'rock', label: '上船', lamp: 64, seats: 2, say: ['篷底下挂着灯，晃得刚刚好', '一头坐一个，船就稳了'] });

  G.FURN_SETS.push(
    { id: 'pz_autumn', name: '月下', ids: ['pz_rabbit', 'pz_cricket', 'pz_moon'], cosy: 6 },
    { id: 'pz_winter', name: '围着灯过冬', ids: ['pz_fox', 'pz_icelamp', 'pz_tent'], cosy: 6 },
    { id: 'pz_spring', name: '春天进屋了', ids: ['pz_swallow', 'pz_frog', 'pz_tree'], cosy: 6 },
    { id: 'pz_summer', name: '屋里的水边', ids: ['pz_lotus', 'pz_melon', 'pz_boat'], cosy: 6 },
  );

  // ---------- 大堂里的四样 ----------

  // tokens 是 0：不在「常备」里卖，价钱写在底下那张表里。摆上就一直在
  Object.assign(G.DECOR, {
    osmanthus: { name: '一树桂花', tokens: 0, season: 'autumn', crowd: 0.02, desc: '香到街上去了，客人多 2%' },
    iceboat: { name: '冰雕小船', tokens: 0, season: 'winter', tip: 0.03, desc: '灯照着亮晶晶的，小费多 3%' },
    kites: { name: '一墙风筝', tokens: 0, season: 'spring', crowd: 0.02, desc: '窗外都看得见，客人多 2%' },
    icebowl: { name: '冰盆', tokens: 0, season: 'summer', patience: 0.03, desc: '镇着瓜果，凉快，客人多等 3%' },
  });

  // ---------- 四季的货 ----------

  /**
   * 四季 -> 七样 [{ id, kind, tokens 几个彩头, grand 大奖, season }]，照上货的次序。kind：furn 小屋的家具 | wear 她的 | his 他的 | frame 相框 | hall 大堂摆设。
   * 价钱照小玩意量出来的定：认真玩的人只在赶集那天玩，一季挣得着三百八九十个，一批货七百上下，换得走一半；大奖两百出头，攒两季够得着。
   */
  const batch = (...prices) => (...ids) => ids.map((id, i) => Object.assign({ id, kind: ['furn', 'furn', 'wear', 'his', 'frame', 'hall', 'furn'][i], tokens: prices[i] }, i === 6 && { grand: true }));
  P.GOODS = {
    autumn: batch(70, 55, 100, 85, 40, 110, 220)('pz_rabbit', 'pz_cricket', 'pz_jade', 'flowerhat', 'gui', 'osmanthus', 'pz_moon'),
    winter: batch(65, 75, 80, 90, 40, 110, 240)('pz_fox', 'pz_icelamp', 'pz_earmuff', 'rabbitlamp', 'xue', 'iceboat', 'pz_tent'),
    spring: batch(60, 70, 100, 90, 40, 110, 240)('pz_swallow', 'pz_frog', 'pz_spring', 'kite', 'tao', 'kites', 'pz_tree'),
    summer: batch(70, 75, 75, 80, 40, 110, 250)('pz_lotus', 'pz_melon', 'pz_dragonfly', 'lotusleaf', 'he', 'icebowl', 'pz_boat'),
  };
  const ALL = Object.entries(P.GOODS).flatMap(([season, list]) => list.map((g) => Object.assign(g, { season })));
  P.find = (id) => ALL.find((g) => g.id === id);

  // 各种货写在哪儿、有了没有、怎么给。他的四样、四种相框是别处定义的，那边没有就先不上架
  const KIND = {
    furn: { def: (id) => G.FURNITURE[id], has: (s, id) => s.home.own[id] > 0, give: (s, id) => D.give(s, id) },
    wear: { def: (id) => G.CLOTHES[id] || G.HATS[id], has: (s, id) => G.Wear.has(s, id), give: (s, id) => G.Wear.give(s, id) },
    his: { def: (id) => G.HIS[id], has: (s, id) => G.Zhou.has(s, id), give: (s, id) => G.Zhou.give(s, id) },
    frame: { def: (id) => G.FRAMES[id], has: (s, id) => !!s.album.frames[id], give: (s, id) => G.Album.give(s, id) },
    hall: { def: (id) => G.DECOR[id], has: (s, id) => !!s.bazaar.decor[id], give: (s, id) => { s.bazaar.decor[id] = 1; } },
  };
  const SAY = { gui: '画角上搭着一枝桂花，像闻得见', xue: '画边上积着雪，还挂着冰凌', tao: '桃花从画外头，开到画里头', he: '几片荷叶托着画，还开了一朵' };      // 相框那边只有名字，这儿补一句
  /** 这样货叫什么、一句话：{ name, desc }；还没定义的是 null。 */
  P.def = (id) => {
    const g = P.find(id), d = g && KIND[g.kind].def(id);
    return d ? { name: d.name, desc: d.desc || d.text || SAY[id] || '给他留着' } : null;
  };

  // ---------- 今天摆着哪一批 ----------

  P.open = (s) => G.Bazaar.open(s, 'prize');
  P.season = (s, day) => G.Year.season(s, day) || 'autumn';
  /** 这一批还摆几天，今天也算一天。 */
  P.left = (s) => { let n = 1; while (n < G.Year.DAYS && P.season(s, s.day + n) === P.season(s)) n++; return n; };
  /** 这一批从哪天摆起。 */
  P.since = (s) => { let d = s.day; while (d > 1 && s.day - d < G.Year.DAYS && P.season(s, d - 1) === P.season(s)) d--; return d; };
  /** 换季以后那一批：{ season, grand 大奖 }。 */
  P.next = (s) => { const season = P.season(s, s.day + P.left(s)); return { season, grand: P.GOODS[season].find((g) => g.grand) }; };
  P.shelf = (s) => P.GOODS[P.season(s)].filter((g) => P.def(g.id));
  P.has = (s, id) => { const g = P.find(id); return own(s.prize.got, id) || !!KIND[g.kind].has(s, id); };
  /** 四季一共换到几样。 */
  P.count = (s) => ({ got: ALL.filter((g) => P.has(s, g.id)).length, all: ALL.length });

  /** 换走一样：ok | poor 彩头不够 | have 有了 | off 眼下没摆着。发 prize:got { id, kind }。 */
  P.redeem = (s, id) => {
    const g = P.shelf(s).find((q) => q.id === id);
    if (!g) return 'off';
    if (P.has(s, id)) return 'have';
    if (s.bazaar.tokens < g.tokens) return 'poor';
    s.bazaar.tokens -= g.tokens;
    s.prize.got[id] = s.day;
    KIND[g.kind].give(s, id);
    G.bus.emit('prize:got', { id, kind: g.kind });
    return 'ok';
  };

  const wanted = (s) => (P.open(s) ? P.shelf(s).filter((g) => !P.has(s, g.id)).sort((a, b) => b.tokens - a.tokens) : []);
  /** 攒彩头的奔头：这一季的大奖；换走了，就是剩下里头最贵的。{ name, lack 还差几个 }，都换齐了是 null。 */
  P.goal = (s) => { const [g] = wanted(s); return g ? { name: P.def(g.id).name, lack: Math.max(0, g.tokens - s.bazaar.tokens) } : null; };
  /** 刚得了 n 个彩头，正好够换哪一样了：最贵那样的名字，常备的摆设也算；没有是空串。 */
  P.reached = (s, n) => {
    const now = s.bazaar.tokens, old = P.open(s) ? Object.keys(G.DECOR).filter((id) => !s.bazaar.decor[id] && !G.DECOR[id].season).map((id) => G.DECOR[id]) : [];
    const [d] = wanted(s).map((g) => ({ name: P.def(g.id).name, tokens: g.tokens })).concat(old).filter((g) => g.tokens && g.tokens <= now && g.tokens > now - n).sort((a, b) => b.tokens - a.tokens);
    return d ? d.name : '';
  };

  /** 上了新、还没去看过，里头还有没换的。 */
  P.news = (s) => s.prize.seen < P.since(s) && wanted(s).length > 0;
  P.look = (s) => { s.prize.seen = s.day; };

  // ---------- 彩头袋 ----------

  P.BAG = 15;                      // 几个彩头一袋
  const SHOW = 3, GOLD = 5;        // 看得见接下来几袋；每第几袋扎金绳，多一支签
  const canBuild = (s) => Object.keys(s.buildings).some((id) => G.Building.nextCost(s, id));
  /** 船上卖的那几样种子里，头一样还没有的。 */
  const seed = (s) => (G.Farm.open(s) && G.Farm.ORDER.find((id) => G.Farm.CROPS[id].from === 'boat' && !s.farm.known[id])) || '';
  // 一袋里是什么：值得过常备那四样一两成到四成。when 用得上才装；写着 give(s) 的，看这会儿装什么
  const BAGS = {
    timber: { name: '两车木石', give: [['wood', 45], ['stone', 40]], when: canBuild },
    deep: { name: '远海大货', give: [['tuna', 1], ['lobster', 1]] },
    lobster: { name: '一笼龙虾', give: [['lobster', 2]] },
    trout: { name: '深潭金鳟', give: [['trout', 2]] },
    reef: { name: '礁石边上', give: [['squid', 2], ['bream', 2], ['crab', 2]] },
    spices: { name: '调料大匣', give: [['spice', 20], ['soy', 12], ['vinegar', 12], ['sugar', 8]] },
    grain: { name: '米面两袋', give: [['rice', 32], ['flour', 30]] },
    sea: { name: '外海捎来', give: [['hairtail', 1], ['croaker', 1], ['flyfish', 1]], when: (s) => s.sea.trips > 0 },
    seed: { name: '种子一包', give: (s) => { const id = seed(s); return id ? [[G.Farm.CROPS[id].item, 20]] : [['tomato', 25], ['chili', 14]]; }, when: (s) => !!seed(s) },
  };
  // 各镇的料和鱼：她自己抓不着、村里买不着。去过那个镇才有
  const FAR = { sand: [['loach', 1], ['cumin', 10], ['chili', 6]], snow: [['char', 1], ['butter', 8], ['berry', 4]], maple: [['whitefish', 1], ['osmanthus', 12], ['wine', 10]], grove: [['groveayu', 2], ['toon', 8], ['mushroom', 8]], capital: [['capitalhead', 1], ['pepper', 4], ['capitalpaste', 8]] };
  for (const id of Object.keys(FAR)) BAGS['far:' + id] = { name: `${G.TOWNS[id].name}捎来`, give: FAR[id], when: (s) => s.towns[id].been > 0 };
  const KINDS = Object.keys(BAGS);

  /** 摆满三袋。装什么由「第几袋」定，存进存档：重开、去了新镇，摆出来的都不变。gone 是刚换走的那种，不接着来。 */
  function stock(s, gone) {
    const r = s.prize.rack;
    while (r.length < SHOW) {
      const pool = KINDS.filter((id) => !r.includes(id) && id !== gone && (!BAGS[id].when || BAGS[id].when(s)));
      r.push(pool[Math.floor(G.hash2(s.prize.bags + r.length, 97) * pool.length)]);
    }
    return r;
  }
  /** 接下来三袋：[{ id, name, gold 扎着金绳, seed 里头那包种子, give [[什么, 几份]] }]。 */
  P.bags = (s) => (P.open(s) ? stock(s).map((id, i) => {
    const b = BAGS[id];
    return { id, name: b.name, gold: (s.prize.bags + i + 1) % GOLD === 0, seed: id === 'seed' ? seed(s) : '', give: typeof b.give === 'function' ? b.give(s) : b.give };
  }) : []);
  /** 换走头一袋：ok | poor。发 prize:bag，就是那一袋。 */
  P.grab = (s) => {
    const [b] = P.bags(s);
    if (!b || s.bazaar.tokens < P.BAG) return 'poor';
    s.bazaar.tokens -= P.BAG;
    s.prize.bags++;
    s.prize.rack.shift();
    stock(s, b.id);
    for (const [it, n] of b.give) if (it === 'wood' || it === 'stone') s[it] += n; else G.addItem(s, it, n, true);
    if (b.seed) G.Farm.learn(s, b.seed, 'gift');
    if (b.gold) G.Cards.earn(s, 1, '彩头袋上的金绳');
    G.bus.emit('prize:bag', b);
    return 'ok';
  };

  // ---------- 存档 ----------

  P.blank = () => ({ got: {}, bags: 0, rack: [], seen: 0 });
  /** 读档时收拾坏的。 */
  P.clean = (s) => {
    const p = s.prize, num = (n) => (Number.isInteger(n) && n > 0 ? n : 0);
    for (const id of Object.keys(p.got)) if (!P.find(id) || !num(p.got[id])) delete p.got[id];
    p.bags = num(p.bags); p.seen = num(p.seen);
    p.rack = p.rack.filter((id, i) => own(BAGS, id) && p.rack.indexOf(id) === i).slice(0, SHOW);
  };
})(globalThis.G = globalThis.G || {});
