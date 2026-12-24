// 「一亩三分地」的规则：开荒、播种、浇水、收成、添置、大个头、夜里的客人、农人干的活。不依赖 DOM。
// 十六列八行，编号从左上起，一行十六格；两列是一垄，一垄一垄往东开。走过去就干活，一格最多三下：收、种、浇。
// state.farm = { at 第几天开的地（0 还没开）, land 每格还要几下才清得干净, bed 每格种着什么, pick 手上的种子, last 上一回下的种, known 种子 -> 哪天得的,
//   total 一共收过几格, got 作物 -> 收过几格, found 旧东西 -> 哪天挖出来的, lv 添置 -> 几级, due 明早装好的, off 石磨停掉的, big 大个头 { id, i 左上角, pulls 拔了几下 }, bigs 长过大个头的,
//   had 早先的存档里已经开了几垄, rope 找着那根量地的绳子时一共收过几格（0 还没找着）, best、fine 成色，见 farmgrade.js }
// bed 里一格：null 空着 | { was 上一回种的 } | { id, age 长了几个钟头, wet 还湿几个钟头, dry 干过没有, n 收过几回, fast 宜种那天下的种 }
// state.daily.farm = { eggs 还没捡的蛋, fruit 摘过的果树, prowl 今晚来过没有, seed 船上那包买了没有, built 今早装好了什么, big 今天拔出来的大个头, swap 见 swap.js, birds 见 birds.js }
// 人在地里干到哪了是运行时的，不进存档。话在 story/farmlore.js，画在 art/farm.js 和 view/farm.js，面板在 ui/farm.js。
(function (G) {
  'use strict';

  const TILE = G.TILE, center = (t) => t * TILE + 8, tile = (v) => Math.floor(v / TILE);
  const F = (G.Farm = {});
  const emit = (evt, e) => G.bus.emit(evt, e);

  // ---------- 地 ----------

  F.AT = { x: 29, y: 1, w: 16, h: 8 };
  F.N = F.AT.w * F.AT.h;
  const COLS = 2;                                  // 一垄两列
  F.BEDS = F.AT.w / COLS;
  F.OPEN = [0, 24, 110, 300, 600];                 // 头五垄她种过：收过几格就开
  F.FAR = [0, 700, 2000];                          // 后三垄：找着量地的绳子那天开一垄，从那天起再收几格又开一垄
  F.HARD = { grass: 1, rock: 3, stump: 4 };        // 各要几下
  // 开荒前的样子：, 草  o 石头  T 树桩。树桩就是原来长在这儿的树，见 base/map.js
  const WILD = [',,,o,,,o,,o,,,,,', ',,,,,T,,T,,,,T,o', ',,T,,o,,o,,,o,,,', ',o,,,,o,,,,o,T,,', ',,,oT,,o,o,,,,o,', ',,o,,oT,,T,T,T,,', ',,,,,,,,,,o,,,,,', ',,T,,,o,,T,,o,,o'].join('');
  const KIND = { ',': 'grass', o: 'rock', T: 'stump' };
  // 底下压着的：头五垄一垄一样她的旧东西，后三垄一垄一样别人藏的，几包种子。第二排往后的都在 2.2 以后才有的那几行、那几垄
  const UNDER = {
    96: 'plaque', 67: 'cress', 82: 'napa', 99: 'spool', 37: 'chive', 85: 'cuke', 100: 'horse', 54: 'eggplant', 71: 'melon', 103: 'hoe', 40: 'taro', 73: 'wine',
    3: 'garlic', 21: 'carrot', 118: 'pea', 26: 'cane',
    59: 'box', 61: 'pipe', 31: 'jar',
  };
  const YIELD = { rock: 2, stump: 3 };             // 敲开一块给几份石头，挖掉一个给几份木头
  /** 地里挖出来的旧东西：头五样是她留下的，后三样是别人藏的。说法见 story/farmlore.js、farmknots.js。 */
  F.RELICS = { plaque: '木牌', spool: '线轴', horse: '小木马', hoe: '旧锄头', wine: '一坛酒', box: '铁皮盒子', pipe: '烟袋锅', jar: '罐子' };
  F.HERS = Object.keys(F.RELICS).slice(0, 5);
  /** 说得出来的里头，还埋着几样：没找着量地的绳子以前，只当是五样。 */
  F.buried = (s) => (s.farm.rope ? Object.keys(F.RELICS) : F.HERS).filter((k) => !s.farm.found[k]).length;

  F.COOP = { x: 26, y: 4, w: 2, h: 2 };
  F.MILL = { x: 26, y: 7, w: 2, h: 1 };
  F.SIGN = { x: 28, y: 8, w: 1, h: 1 };
  F.POLE = { x: F.AT.x + 5, y: F.AT.y + 4 };       // 那根挂灯的竹竿：在她那五垄的当中，立在两列的缝里

  F.at = (i) => ({ x: F.AT.x + (i % F.AT.w), y: F.AT.y + Math.floor(i / F.AT.w) });
  /** 格子 (tx, ty) 是第几格；地外头是 -1。 */
  F.index = (tx, ty) => { const x = tx - F.AT.x, y = ty - F.AT.y; return x >= 0 && y >= 0 && x < F.AT.w && y < F.AT.h ? y * F.AT.w + x : -1; };
  /** 离地边还有多远（像素）；在地里是负的。只算开出来的和篱笆围着的，再往东还是林子。 */
  F.gap = (x, y) => Math.max(F.AT.x * TILE - x, x - (F.AT.x + Math.max(1, F.reach(G.state)) * COLS) * TILE, F.AT.y * TILE - y, y - (F.AT.y + F.AT.h) * TILE);
  F.covers = (x, y) => F.gap(x, y) < 0;
  F.wild = (i) => KIND[WILD[i]];
  F.under = (i) => UNDER[i] || '';
  /** 第 i 格在第几垄，从 0 数。 */
  F.bed = (i) => Math.floor((i % F.AT.w) / COLS);
  const spot = (i) => { const c = F.at(i); return { i, x: center(c.x), y: center(c.y) }; };

  F.open = (s) => s.farm.at > 0;
  /** 开了几垄。 */
  F.beds = (s) => {
    const { total, had, rope } = s.farm, past = (list, n) => list.filter((k) => n >= k).length;
    return F.open(s) ? Math.max(had, past(F.OPEN, total)) + (rope ? past(F.FAR, total - rope) : 0) : 0;
  };
  F.free = (s, i) => i >= 0 && F.bed(i) < F.beds(s);
  /** 再收几格才能开下一垄；都开了、或者要等那根绳子，是 0。 */
  F.short = (s) => {
    const { total, rope } = s.farm, k = F.beds(s), far = k - F.OPEN.length;
    return Math.max(0, (far < 0 ? F.OPEN[k] : rope && far < F.FAR.length ? rope + F.FAR[far] : 0) - total);
  };
  /** 地占到第几垄：开了的，加上篱笆围着、再收几格就开的那一垄。再往东还是林子，树照砍。 */
  F.reach = (s) => F.beds(s) + (F.short(s) > 0 ? 1 : 0);
  /** 世界里的格子 (x, y) 归不归地里管。 */
  const ours = (s, x, y) => { const i = F.index(x, y); return i >= 0 && F.bed(i) < F.reach(s); };
  /** 找着了那根量地的绳子：第六垄当场就开。 */
  F.unroll = (s) => { if (!F.open(s) || s.farm.rope) return; s.farm.rope = Math.max(1, s.farm.total); emit('farm:bed', { n: F.beds(s) }); };

  // ---------- 作物 ----------
  // grow 头一回要几个钟头（一直不干），again 割了又长要几个钟头，times 一共收几回；n 一格几份；when 哪几季下得了种
  // from 种子哪儿来：jar 她的罐子 | 数字 第几垄的石头底下 | boat 货船 | home 灶台边发的芽 | hid、fair 见 farmcrops.js | gift 别处的人给的。dish 头一回收到就会的菜；big 长得出大个头，头一回送这件家具

  const ALL = ['autumn', 'winter', 'spring', 'summer'];
  F.CROPS = {
    greens: { name: '青菜', item: 'veg', grow: 5, n: 2, when: ALL, from: 'jar' },
    radish: { name: '萝卜', item: 'radish', grow: 12, n: 2, when: ['autumn', 'winter', 'spring'], from: 'jar', big: 'radish_pillow' },
    bean: { name: '豆子', item: 'bean', grow: 12, n: 2, when: ['spring', 'summer', 'autumn'], from: 'jar', dish: 'salt_bean' },
    cress: { name: '荠菜', item: 'cress', grow: 6, n: 2, when: ['winter', 'spring'], from: 2 },
    napa: { name: '白菜', item: 'napa', grow: 14, n: 2, when: ['autumn', 'winter'], from: 2, dish: 'napa_shrimp', big: 'napa_cushion' },
    chive: { name: '韭菜', item: 'chive', grow: 10, again: 5, n: 2, when: ['spring', 'summer', 'autumn'], from: 3, dish: 'chive_shrimp' },
    cuke: { name: '黄瓜', item: 'cuke', grow: 12, again: 6, n: 2, when: ['spring', 'summer'], from: 3, dish: 'smashed_cuke' },
    eggplant: { name: '茄子', item: 'eggplant', grow: 16, again: 8, n: 2, when: ['summer', 'autumn'], from: 4, dish: 'braised_eggplant' },
    melon: { name: '西瓜', item: 'melon', grow: 28, n: 3, when: ['summer'], from: 4, big: 'melon_stool' },
    taro: { name: '芋头', item: 'taro', grow: 28, n: 4, when: ['summer', 'autumn'], from: 5, big: 'taro_stool' },
    tomato: { name: '番茄', item: 'tomato', grow: 16, again: 8, n: 2, when: ['spring', 'summer'], from: 'boat', dish: 'tomato_egg' },
    potato: { name: '土豆', item: 'potato', grow: 20, n: 3, when: ['spring', 'autumn'], from: 'boat', dish: 'sour_potato' },
    corn: { name: '玉米', item: 'corn', grow: 20, n: 3, when: ['summer', 'autumn'], from: 'boat', dish: 'roast_corn' },
    chili: { name: '辣椒', item: 'chili', grow: 16, again: 8, n: 2, when: ['summer', 'autumn'], from: 'boat', dish: 'tiger_chili' },
    pumpkin: { name: '南瓜', item: 'pumpkin', grow: 32, n: 4, when: ['summer', 'autumn'], from: 'boat', dish: 'pumpkin_congee', big: 'pumpkin_lamp' },
  };
  F.ORDER = Object.keys(F.CROPS);
  /** 别处带回来的种子，写在那一处自己的文件里，来这儿登记：from 写 'gift'，where 说是谁给的，note 是种子包上那句话。得着的时候叫 F.learn(s, id, 'gift')；画在 FarmArt.add。 */
  F.add = (id, c) => { G.join(F.CROPS, { [id]: c }); F.ORDER.push(id); };
  /** 册子里提不提：别处的人给的，没得着以前哪儿也不提。 */
  F.told = (s, id) => F.CROPS[id].from !== 'gift' || !!s.farm.known[id];
  F.TIMES = 3;                                     // 割了又长的，一共收几回；自己写着 times 的照它的
  F.SOAK = 14;                                     // 浇一次管几个钟头
  const RAIN = 24, SLOW = 0.5;                     // 下一天雨管一天；干着长得慢几成
  const TOP_UP = 8;                                // 剩不到这么久才用再浇
  const LUCK = 1.5;                                // 宜种的那样，长得快几成
  F.FEAST = 'big_harvest'; F.FEAST_AT = 150;       // 收过这么多格，学会大丰收
  F.HAND_AT = 300;                                 // 收过这么多格，请得到农人
  /** 第 nth 位农人要收过几格才请得到。 */
  F.hands = (nth) => (nth > 2 ? 1000 : F.HAND_AT);

  const need = (b) => (b.n ? F.CROPS[b.id].again : F.CROPS[b.id].grow);
  /** 长得有多快：宜种那天下的种，水渠接了井水的。 */
  const pace = (s, b) => (b.fast ? LUCK : 1) * (F.lv(s, 'canal') > 2 ? 1.1 : 1);
  const done = (b) => b.age >= need(b) - 1e-9;
  const raining = (s) => s.daily.weather === '小雨';
  const inSeason = (s, id) => { const q = G.Year.season(s); return !q || F.CROPS[id].when.includes(q); };
  /** 当季的种子（会不会种都算）。 */
  F.inSeason = inSeason;

  /** 这样种子现在能不能种在第 i 格：有种子，当季，或者有暖棚罩着。 */
  F.can = (s, id, i) => !!s.farm.known[id] && (inSeason(s, id) || F.bed(i) < F.roofed(s));
  /** 空着的第 i 格，接着会种什么；先不种、种不了是空串。by 是农人：他只管照旧。 */
  F.seed = (s, i, by) => {
    const f = s.farm, b = f.bed[i], ok = (id) => !!id && F.can(s, id, i);
    if (!by && f.pick !== 'same' && f.pick !== 'lack') return ok(f.pick) ? f.pick : '';
    return [b && b.was, f.last].find(ok) || F.ORDER.find(ok) || '';
  };
  /** 搭着种：这一垄刚种下的是什么，跟着种什么；头一格挑手上加地里（种了一格就算一垄）最少的那样。 */
  const lack = (s, i) => {
    const { bed } = s.farm, ok = (id) => F.can(s, id, i), mate = bed.find((b, k) => b && b.id && !b.n && b.age < 1 && F.bed(k) === F.bed(i) && ok(b.id));
    const have = (id) => (s.inv[F.CROPS[id].item] || 0) + new Set(bed.map((b, k) => (b && b.id === id ? F.bed(k) : -1))).size * COLS * F.AT.h * F.CROPS[id].n;
    return mate ? mate.id : F.ORDER.filter(ok).map((id) => [have(id), id]).sort((a, b) => a[0] - b[0])[0][1];
  };
  /** 剩下的湿气撑不撑得到熟。 */
  const thirsty = (s, b) => F.lv(s, 'canal') < 2 && b.wet < TOP_UP && b.wet < (need(b) - b.age) / pace(s, b);
  const inBig = (s, i) => { const g = s.farm.big; if (!g) return false; const dx = (i % F.AT.w) - (g.i % F.AT.w), dy = Math.floor(i / F.AT.w) - Math.floor(g.i / F.AT.w); return dx >= 0 && dy >= 0 && dx < 3 && dy < 3; };

  /** 第 i 格眼下该干什么：cut 割草 | hit 敲石头、挖树桩 | reap 收 | sow 种 | water 浇；没活是空串。 */
  F.todo = (s, i, by) => {
    if (!F.free(s, i) || inBig(s, i)) return '';
    if (s.farm.land[i] > 0) return by ? '' : F.wild(i) === 'grass' ? 'cut' : 'hit';      // 开荒留给老板娘自己：底下埋着东西
    const b = s.farm.bed[i];
    if (b && b.id) return done(b) ? (!(by && by.guest) && s.daily.farm.hold.includes(i) ? '' : 'reap') : thirsty(s, b) ? 'water' : '';      // 留给客人摘的，别人不碰，见 farmpick.js
    return F.seed(s, i, by) ? 'sow' : '';
  };
  const cells = [...Array(F.N).keys()];
  const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  /** 离格子 t 最近、有活的一格；skip(i) 为真的不算，dir 是正朝着哪边走，一样远的先顺着走。没有是 -1。 */
  F.nearest = (s, t, by, skip, dir) => {
    const [dx, dy] = STEP[dir] || [0, 0];
    let best = -1, bestD = Infinity;
    for (const i of cells) {
      const c = F.at(i), back = dir && (c.x - t.x) * dx + (c.y - t.y) * dy <= 0 ? 0.4 : 0, d = Math.abs(c.x - t.x) + Math.abs(c.y - t.y) + back + i * 1e-3;
      if (d < bestD && !(skip && skip(i)) && F.todo(s, i, by)) { bestD = d; best = i; }
    }
    return best;
  };
  /** 还有几格有活。 */
  F.left = (s) => cells.filter((i) => F.todo(s, i)).length;
  const ready = (s, i, item) => F.todo(s, i, item && G.Pickers.GUEST) === 'reap' && (!item || F.CROPS[s.farm.bed[i].id].item === item);      // 指名要哪一样，留给客人的也算
  /** 熟了几格；给了 item 就只数这一样。 */
  F.ripe = (s, item) => cells.filter((i) => ready(s, i, item)).length;
  /** 地里熟着的 item，收上来至少几份。 */
  F.crop = (s, item) => { const c = Object.values(F.CROPS).find((q) => q.item === item); return c ? F.ripe(s, item) * c.n : 0; };
  /** 长到哪一步：0 刚下种 | 1 冒芽 | 2 半大 | 3 快熟 | 4 熟了；空着是 -1。 */
  F.stage = (s, i) => {
    const b = s.farm.bed[i];
    if (!b || !b.id) return -1;
    if (done(b)) return 4;
    const k = b.age / need(b);
    return b.n ? (k < 0.5 ? 2 : 3) : k < 0.12 ? 0 : k < 0.4 ? 1 : k < 0.75 ? 2 : 3;
  };
  /** 还要几个钟头才熟（一直不干的话）。 */
  F.hours = (s, i) => { const b = s.farm.bed[i]; return b && b.id ? Math.max(0, (need(b) - b.age) / pace(s, b)) : 0; };

  const FRESH = 0.25;                              // 刚下种、刚割过，长到这么多以前干着不算干过：还没来得及浇
  /** 长 hours 个钟头。返回新熟了几格。 */
  F.grow = (s, hours) => {
    const always = F.lv(s, 'canal') > 1;
    let ripe = 0;
    for (const b of s.farm.bed) {
      if (!b || !b.id) continue;
      if (!done(b)) {
        const rate = pace(s, b), left = (need(b) - b.age) / rate, wet = always ? hours : Math.min(b.wet, hours);
        b.age = Math.min(need(b), b.age + rate * (wet + (hours - wet) * SLOW));
        if (b.age > FRESH && wet < Math.min(hours, left) - 1e-9) b.dry = 1;
        if (done(b)) ripe++;
      }
      b.wet = Math.max(0, b.wet - hours);
    }
    return ripe;
  };

  // ---------- 干活 ----------

  /** 得着一样种子。how：dig 挖出来的 | boat 船上买的 | beast 小动物落下的 | jar 罐子里的。 */
  F.learn = (s, id, how) => {
    if (s.farm.known[id]) return false;
    s.farm.known[id] = s.day;
    emit('farm:seed', { id, how });
    return true;
  };
  function dig(s, i) {
    const it = F.under(i);
    if (F.CROPS[it]) F.learn(s, it, 'dig');
    else if (it && !s.farm.found[it]) {
      s.farm.found[it] = s.day;
      if (it === 'horse') G.Decor.give(s, 'wood_horse');
      if (it === 'box') F.learn(s, 'peanut', 'hid');
      emit('farm:relic', Object.assign(spot(i), { id: it, n: Object.keys(s.farm.found).length }));
    }
  }
  const twice = (s) => (G.Cards.has(s, 'harvest') ? 2 : 1);
  /** 第 i 格这会儿收，收几份。 */
  F.yields = (s, i) => { const b = s.farm.bed[i]; return (F.CROPS[b.id].n + (b.dry ? 0 : 1) + (F.blooms(b.id) && F.lv(s, 'bees') ? 1 : 0)) * twice(s); };
  const DO = {
    cut(s, i) { s.farm.land[i] = 0; emit('farm:cut', spot(i)); dig(s, i); },
    hit(s, i) {
      const kind = F.wild(i), left = --s.farm.land[i];
      emit('farm:hit', Object.assign(spot(i), { kind, left }));
      if (left > 0) return;
      const n = YIELD[kind] * twice(s);
      if (kind === 'rock') s.stone += n; else s.wood += n;
      emit('farm:clear', Object.assign(spot(i), { kind, n }));
      dig(s, i);
    },
    reap(s, i, by) {
      const f = s.farm, b = f.bed[i], id = b.id, c = F.CROPS[id], beds = F.beds(s), first = !f.got[id], grade = F.grade(s, i), n = F.yields(s, i), sold = !!by && by.guest;
      if (!sold) { G.addItem(s, c.item, n); F.keep(s, id, n, grade); G.Auto.log(s, 'farm', n); }
      if (by && !sold) { const got = G.Residents.book(s, by).got; got[c.item] = (got[c.item] || 0) + n; }
      f.got[id] = (f.got[id] || 0) + 1;
      f.total++;
      if (c.again && b.n + 1 < (c.times || F.TIMES)) Object.assign(b, { n: b.n + 1, age: 0, dry: 0 });
      else f.bed[i] = { was: id };
      emit('farm:reap', Object.assign(spot(i), { id, item: c.item, n, first, grade, by: by || null }));
      for (const dish of [first && c.dish, f.total >= F.FEAST_AT && F.FEAST]) {
        if (!dish || G.Cooking.learnt(s, dish)) continue;
        s.known[dish] = 1;
        emit('farm:dish', { id: dish, crop: id });
      }
      if (F.beds(s) > beds) emit('farm:bed', { n: F.beds(s) });
    },
    sow(s, i, by) {
      const f = s.farm, id = f.pick === 'lack' ? lack(s, i) : F.seed(s, i, by);
      f.bed[i] = { id, age: 0, wet: raining(s) ? RAIN : 0, dry: 0, n: 0 };
      if (id === F.lucky(s)) f.bed[i].fast = 1;
      if (!by) f.last = id;
      emit('farm:sow', Object.assign(spot(i), { id, by: by || null }));
    },
    water(s, i, by) { s.farm.bed[i].wet = F.SOAK; emit('farm:water', Object.assign(spot(i), { by: by || null })); },
  };
  /** 在第 i 格干一下，返回干了什么。by 是农人那位居民，老板娘自己干的不写。 */
  F.work = (s, i, by) => { const what = F.todo(s, i, by); if (what) DO[what](s, i, by); return what; };

  /** 今天宜种什么：手上有的、当季的里挑一样，按日子定。当天得着的种子明天才算进来，一天里不变。 */
  F.lucky = (s) => {
    const list = F.ORDER.filter((id) => (F.CROPS[id].from === 'jar' ? s.farm.known[id] : s.farm.known[id] < s.day) && inSeason(s, id));
    return list[Math.floor(G.hash2(s.day * 7 + 3, 97) * list.length)] || '';
  };

  /** 收过、又正当季的，收成是哪几样料。 */
  F.grown = (s) => F.ORDER.filter((id) => s.farm.got[id] && inSeason(s, id)).map((id) => F.CROPS[id].item);

  // ---------- 添置 ----------
  // after 收过几格才添得了；当天付钱，第二天早上装好，一回装一样

  const step = F.step = (coins, wood, stone, after, text) => ({ coins, wood, stone, after, text });
  F.WORKS = {
    tool: { name: '农具', start: 1, levels: [step(600, 10, 6, 15, '一下带两行'), step(5000, 30, 30, 200, '一下带三行'), step(16000, 60, 50, 900, '一下带五行'), step(45000, 90, 90, 2000, '走到哪一列，哪一列一下干完')] },
    coop: { name: '鸡舍', eggs: [0, 3, 6, 10, 16], levels: [step(1200, 30, 10, 30, '每天早上 3 个蛋'), step(5000, 40, 20, 250, '每天早上 6 个蛋'), step(18000, 60, 40, 800, '每天早上 10 个蛋'), step(42000, 90, 60, 1800, '每天早上 16 个蛋')] },
    canal: { name: '水渠', levels: [step(2000, 20, 20, 120, '每天早上自己浇一遍'), step(12000, 40, 60, 700, '地里一直不干'), step(40000, 60, 120, 1600, '打一口井，样样都长得快一成')] },
    graft: { name: '嫁接', levels: [step(800, 0, 0, 90, '东边的树上结柿子'), step(1500, 0, 0, 300, '西边再接一棵梨'), step(2500, 0, 0, 500, '再接一棵青梅'), step(4000, 0, 0, 900, '再接一棵香椿'), step(9000, 20, 0, 1400, '四棵树都多结一半')] },
    mill: { name: '石磨酒坛', most: [0, 6, 14, 24], levels: [step(3000, 10, 50, 160, '每天早上磨 6 份豆腐、酿 6 份米酒'), step(12000, 30, 90, 600, '每天早上各 14 份'), step(30000, 100, 60, 1500, '架起风车：每天早上各 24 份，甘蔗也能熬糖')] },
    shed: { name: '暖棚', levels: [step(4000, 40, 0, 350, '头一垄过了季也能种'), step(15000, 60, 0, 1000, '头两垄都罩上'), step(60000, 100, 0, 1500, '头五垄都罩上'), step(90000, 160, 0, 2600, '八垄都罩上')] },
  };
  const COVER = [0, 1, 2, 5, F.BEDS];              // 暖棚几级罩住头几垄
  /** 暖棚罩着几垄。 */
  F.roofed = (s) => Math.min(F.beds(s), COVER[F.lv(s, 'shed')]);
  /** 石磨、酒坛：什么变什么，几级起做得了。 */
  F.MILLS = [['bean', 'tofu', 1], ['rice', 'wine', 1], ['cane', 'sugar', 3]];
  /** 装好了摆在地边上的：哪样在哪儿。of 是跟着哪样添置来的（不写就是它自己），from 是几级起才有。 */
  F.YARD = { coop: F.COOP, mill: F.MILL };
  F.lv = (s, id) => s.farm.lv[id] || F.WORKS[id].start || 0;
  /** 下一级；到头了是 null。 */
  F.next = (s, id) => F.WORKS[id].levels[F.lv(s, id) - (F.WORKS[id].start || 0)] || null;
  const WIDE = [0, 1, 2, 3, 5, F.AT.h];
  /** 一下带几行。 */
  F.wide = (s) => WIDE[F.lv(s, 'tool')];
  /** 现在为什么添不了；添得了是空串。 */
  F.why = (s, id) => {
    const l = F.next(s, id), lack = l && [['coins', '金币'], ['wood', '木头'], ['stone', '石头']].filter(([k]) => s[k] < l[k]);
    return !l ? '到头了' : s.farm.due === id ? '明早装好' : s.farm.total < l.after ? `再收 ${l.after - s.farm.total} 格` : s.farm.due ? `正在装${F.WORKS[s.farm.due].name}` : lack.length ? `${lack[0][1]}不够` : '';
  };
  F.build = (s, id) => {
    if (F.why(s, id) || !G.spend(s, F.next(s, id))) return false;
    s.farm.due = id;
    emit('farm:order', { id });
    return true;
  };

  // 嫁接：东头一棵、西头三棵老树，都挨着地。接上了就不能砍，到了季节天天结果
  const GRAFTS = [
    { tree: 17, item: 'persimmon', when: ['autumn', 'winter'] }, { tree: 14, item: 'pear', when: ['summer', 'autumn'] },
    { tree: 2, item: 'plum', when: ['spring', 'summer'] }, { tree: 19, item: 'toon', when: ['spring'] },
  ];
  const FRUIT = 6, HEAVY = 9;                      // 一棵一天几份；接到五级的
  /** 接好了的几棵：{ tree 第几棵树, item, when 哪几季结, ripe 今天摘得到 }。 */
  F.fruits = (s) => GRAFTS.slice(0, F.lv(s, 'graft')).map((g) => Object.assign({ ripe: g.when.includes(G.Year.season(s)) && !s.daily.farm.fruit[g.tree] }, g));

  /** 眼下走过去就捡得到的：鸡舍的蛋、树上的果子。{ item, n, x, y, got 捡走了记一笔 }。 */
  F.picks = (s) => {
    const d = s.daily.farm, list = [];
    if (d.eggs > 0) list.push({ item: 'egg', n: d.eggs, x: (F.COOP.x + F.COOP.w / 2) * TILE, y: (F.COOP.y + F.COOP.h) * TILE, got: () => { d.eggs = 0; } });
    for (const { tree, item, ripe } of F.fruits(s)) {
      const o = ripe && G.map.trees[tree];
      if (o) list.push({ item, n: (F.lv(s, 'graft') > 4 ? HEAVY : FRUIT) * twice(s), x: center(o.x), y: center(o.y), got: () => { d.fruit[tree] = 1; } });
    }
    return list;
  };
  F.pickUp = (s) => {
    for (const { item, n, x, y, got } of F.picks(s)) {
      if (G.dist(G.player.x, G.player.y, x, y) >= 24) continue;
      got();
      const k = G.addItem(s, item, n);
      G.Auto.log(s, 'farm', k);
      emit('farm:egg', { item, n: k, x, y });
    }
  };

  // ---------- 船上的种子 ----------

  const PACK = 100, DEARER = 60;                   // 头一包多少钱，往后一包贵多少
  /** 今天船上那包：{ id, coins }；没船、没地、买过了、都会了是 null。当季的先卖。 */
  F.offer = (s) => {
    if (!F.open(s) || !G.Boat.here(s) || s.daily.farm.seed) return null;
    const all = F.ORDER.filter((id) => F.CROPS[id].from === 'boat'), left = all.filter((id) => !s.farm.known[id]);
    return left.length ? { id: left.find((id) => inSeason(s, id)) || left[0], coins: PACK + DEARER * (all.length - left.length) } : null;
  };
  F.buySeed = (s) => {
    const o = F.offer(s);
    if (!o || !G.spend(s, { coins: o.coins })) return false;
    s.daily.farm.seed = 1;
    return F.learn(s, o.id, 'boat');
  };

  // ---------- 大个头 ----------

  F.PULLS = 5;                                     // 拔几下才出来：一下来一个帮手
  F.BIG = 24;                                      // 给几份
  const GROWN = 0.15, LUCKY = 0.4, LAMP = 0.1;     // 一夜里长成的机会；宜种那天下的种；地当中那盏灯亮着，再多一点
  const CROWD = 1.15;                              // 拔出来那天，来看热闹的客人多几成
  /** 地当中那根竹竿上，挂上灯了没有。 */
  F.lit = (s) => F.open(s) && G.Side.past(s, 'field3');
  /** 一夜里长成大个头的机会，fast 是宜种那天下的种。 */
  F.odds = (s, fast) => (fast ? LUCKY : GROWN) + (F.lit(s) ? LAMP : 0);
  /** 开了那坛酒以后，田头留下的：'tree' 种了棵树 | 'wine' 又埋了一坛 | ''。 */
  F.kept = (s) => (!F.open(s) || !G.Side.past(s, 'field4') ? '' : s.side.pick.plant ? 'wine' : 'tree');
  /** 过了一夜，有没有三格见方长成一个。 */
  function swell(s) {
    const f = s.farm, w = F.AT.w;
    if (f.big) return;
    for (let i = 0; i < F.N - 2 * w; i++) {
      if (i % w > w - 3) continue;
      const nine = [0, 1, 2, w, w + 1, w + 2, 2 * w, 2 * w + 1, 2 * w + 2].map((k) => i + k), b = f.bed[i], id = b && b.id;
      if (!id || !F.CROPS[id].big || nine.some((k) => { const q = f.bed[k]; return !q || q.id !== id || q.dry || q.age < need(q) / 2; })) continue;
      if (G.hash2(s.day * 31 + i, 17 + F.ORDER.indexOf(id)) >= F.odds(s, b.fast)) continue;
      for (const k of nine) f.bed[k] = { was: id };
      f.big = { id, i, pulls: 0 };
      return;
    }
  }
  /** 拔一下。返回还要几下。 */
  F.pull = (s) => {
    const f = s.farm, g = f.big;
    if (!g) return 0;
    const c = F.CROPS[g.id], at = F.at(g.i), e = { id: g.id, item: c.item, x: center(at.x + 1), y: center(at.y + 2) };
    g.pulls++;
    emit('farm:pull', Object.assign({ n: g.pulls }, e));
    if (g.pulls < F.PULLS) return F.PULLS - g.pulls;
    const first = !f.bigs[g.id];
    f.big = null;
    f.bigs[g.id] = (f.bigs[g.id] || 0) + 1;
    s.daily.farm.big = g.id;
    G.addItem(s, c.item, F.BIG);
    F.keep(s, g.id, F.BIG, 2);
    G.Auto.log(s, 'farm', F.BIG);
    if (first) G.Decor.give(s, c.big);
    emit('farm:big', Object.assign({ n: F.BIG, gift: first ? c.big : '' }, e));
    return 0;
  };
  /** 今天客人多几成。 */
  F.crowd = (s) => (s.daily.farm.big ? CROWD : 1);

  // ---------- 夜里的客人 ----------

  F.BITES = 3;                                     // 一晚最多啃几格
  const PROWL = { from: 22.2, chance: 0.36, bite: 4, speed: 42, flee: 120, near: 30, least: 4 };
  const BEASTS = ['rabbit', 'hedgehog', 'badger'];
  const edge = (s) => (F.AT.x + F.reach(s) * COLS) * TILE;      // 从东头的林子里钻出来
  F.beast = null;                                  // 正在地里的：{ kind, x, y, dir, st come | eat | flee, t, i 冲着哪一格, ate }
  const tasty = (s) => cells.filter((i) => F.stage(s, i) >= 3 && F.free(s, i));
  /** 今晚来不来：地里有几格快熟的，按日子定。养了猫的少来一半。 */
  F.prowls = (s) => F.open(s) && tasty(s).length >= PROWL.least && G.hash2(s.day * 13 + 5, 71) < PROWL.chance * (s.cats.length ? 0.5 : 1);
  function prowl(dt, s) {
    const d = s.daily.farm, p = G.player;
    let b = F.beast;
    if (!b) {
      if (d.prowl || s.clock < PROWL.from || !F.prowls(s)) return;
      d.prowl = 1;
      b = F.beast = { kind: BEASTS[Math.floor(G.hash2(s.day, 41) * BEASTS.length)], x: edge(s) + TILE, y: F.AT.y * TILE, dir: 'left', st: 'come', t: 0, i: -1, ate: 0 };
      emit('farm:prowl', { kind: b.kind, x: b.x, y: b.y });
    }
    const go = (x, y, v) => { const len = Math.hypot(x - b.x, y - b.y), k = Math.min(1, (v * dt) / (len || 1)); if (Math.abs(x - b.x) > 1) b.dir = x < b.x ? 'left' : 'right'; b.x += (x - b.x) * k; b.y += (y - b.y) * k; return len <= v * dt; };
    b.t += dt;
    if (b.st === 'flee') { if (go(edge(s) + 4 * TILE, (F.AT.y - 1) * TILE, PROWL.flee)) F.beast = null; return; }
    if (G.dist(p.x, p.y, b.x, b.y) < PROWL.near) { shoo(s, b); return; }
    if (b.st === 'come') {
      if (b.i < 0 || F.stage(s, b.i) < 3) b.i = tasty(s).sort((u, v) => G.dist(spot(u).x, spot(u).y, b.x, b.y) - G.dist(spot(v).x, spot(v).y, b.x, b.y))[0];
      if (b.i == null || b.ate >= F.BITES) { b.st = 'flee'; return; }
      const at = spot(b.i);
      if (go(at.x, at.y + 2, PROWL.speed)) { b.st = 'eat'; b.t = 0; }
    } else if (b.t >= PROWL.bite) {
      const was = s.farm.bed[b.i];
      if (was && was.id) { s.farm.bed[b.i] = { was: was.id }; emit('farm:strip', Object.assign(spot(b.i), { id: was.id })); }
      b.ate++;
      b.st = 'come'; b.i = -1;
    }
  }
  /** 去看看：走到它跟前；半路上它挪了地方，就接着追。 */
  F.chase = () => { const b = F.beast; if (b && b.st !== 'flee') G.Sim.walk(b.x, b.y, F.chase, PROWL.near - 6, true); };
  /** 赶跑：落下一包没见过的种子，或者几样菜。 */
  function shoo(s, b) {
    const seed = F.ORDER.filter((id) => F.CROPS[id].from === 'boat' && !s.farm.known[id])[0], c = F.CROPS[F.lucky(s)], e = { kind: b.kind, x: b.x, y: b.y, seed: '', item: '', n: 0 };
    b.st = 'flee';
    if (seed && G.hash2(s.day, 53) < 0.5) { e.seed = seed; F.learn(s, seed, 'beast'); }
    else { e.item = c.item; e.n = G.addItem(s, c.item, 4); }
    emit('farm:shoo', e);
  }

  // ---------- 人在地里 ----------
  // 踩过的格子排成队，一拍干一下，走得再快也一格不落；队越长走得越慢，正好跟上。

  const BEAT = 0.12, HIT = 0.24, TUG = 0.7;        // 收、种、浇一拍；敲石头一下；拔大个头一下（秒）
  const DRAG = [1, 0.55, 0.4, 0.28];               // 队里有几格，走路剩几成快
  const BIG = -2;
  let queue = [], beat = 0, at = -1, aim = -1, running = false, only = null;       // only 只干一部分的那一趟：{ ok(i) 算不算在里头, bed 只干第几垄, enough 够了没有, then 干完了接着干什么 }
  const reset = () => { queue = []; beat = 0; at = aim = -1; running = false; only = null; F.beast = null; };
  F.drag = () => DRAG[Math.min(queue.length, DRAG.length - 1)];
  F.running = () => running;

  // 一趟干完的时候横着走，带上下几行；只干一垄的时候竖着走，带左右两列。农具带得到五行，两步就跨过一垄，也横着走
  const flat = (s) => !only || only.bed == null || F.wide(s) > 3;
  const mine = (s, i) => F.free(s, i) && (!only || only.bed == null || F.bed(i) === only.bed);
  /** 踩在第 i 格，一下带到哪几格：自己这格，再两边一格一格往外。最好的那把农具，踩到哪一列就是一整列。 */
  function group(s, i, dir) {
    const c = F.at(i), w = F.wide(s), rows = w >= F.AT.h || (running ? flat(s) : dir === 'left' || dir === 'right');
    const side = w >= F.AT.h ? [...Array(2 * w).keys()] : [...Array(w).keys()];
    return side.map((n) => (n % 2 ? 1 : -1) * Math.ceil(n / 2)).map((k) => F.index(c.x + (rows ? 0 : k), c.y + (rows ? k : 0))).filter((k) => mine(s, k));
  }
  /** 去干第 i 格的活，走哪一格最省步子：农具带得宽，就走带得最多的那一排；一样多的挑离人近的。 */
  function lane(s, i, t) {
    const c = F.at(i), w = F.wide(s), rows = flat(s), at = (k) => (rows ? { x: c.x, y: c.y + k } : { x: c.x + k, y: c.y }), clear = (k) => k >= 0 && F.free(s, k) && !(s.farm.land[k] > 0 && F.wild(k) !== 'grass');
    if (w >= F.AT.h) { const y = G.clamp(t.y, F.AT.y, F.AT.y + F.AT.h - 1); return clear(F.index(c.x, y)) ? { x: c.x, y } : c; }
    let best = c, most = 0;
    for (let k = 1 - w; k < w; k++) {
      const q = at(k), n = F.index(q.x, q.y);
      if (!clear(n)) continue;
      const hit = group(s, n), far = rows ? Math.abs(q.y - t.y) : Math.abs(q.x - t.x), score = hit.includes(i) ? hit.filter((j) => F.todo(s, j)).length - far * 0.01 : 0;
      if (score > most) { most = score; best = q; }
    }
    return best.x === t.x && best.y === t.y ? c : best;
  }
  /** 紧跟前那一格：朝着的方向再过去一点点。 */
  function ahead(p) { const [dx, dy] = STEP[p.dir]; return F.index(tile(p.x + dx * 10), tile(p.y + dy * 10)); }
  const bigNear = (s, p) => { const g = s.farm.big, c = g && F.at(g.i); return !!g && p.x > (c.x - 1) * TILE && p.x < (c.x + 4) * TILE && p.y > (c.y - 1) * TILE && p.y < (c.y + 4) * TILE; };
  /** 跟前敲得动的那一格：先看正前方，再看四周；没有是 -1。 */
  function block(s, p) {
    const t = G.Actor.tileOf(p), list = [ahead(p)].concat(Object.values(STEP).map(([dx, dy]) => F.index(t.x + dx, t.y + dy)));
    const i = list.find((k) => k >= 0 && F.todo(s, k) === 'hit');
    return i == null ? -1 : i;
  }
  const swing = (i) => { const p = G.player, c = spot(i); G.Actor.face(p, c.x, c.y); p.act = { type: 'chop', t: 0, dur: 0.22 }; };

  function tend(dt, s) {
    const p = G.player, t = G.Actor.tileOf(p), i = p.floor === 2 ? -1 : F.index(t.x, t.y);
    if (running && (p.steer || (p.intent && !p.intent.farm))) running = false;                    // 推了摇杆、点了别处，就不接着干了
    if (aim !== -1 && (p.steer || p.moving)) aim = -1;
    if (!running && i !== at) only = null;                                                        // 那一垄干完了，挪了步才又管别的垄
    if (i !== at || !queue.length) { at = i; if (i >= 0) { const g = group(s, i, p.dir); if (g.some((k) => F.todo(s, k) && F.todo(s, k) !== 'hit')) queue.push(g); } }
    beat -= dt;
    if (aim === BIG) { if (!s.farm.big) aim = -1; else if (beat <= 0) { beat = TUG; swing(s.farm.big.i + F.AT.w + 1); F.pull(s); } return; }
    const wall = aim >= 0 ? aim : p.steer ? ahead(p) : -1;
    if (wall >= 0 && F.todo(s, wall) === 'hit') {
      if (beat <= 0) { beat = HIT; swing(wall); F.work(s, wall); }
      return;
    }
    if (aim >= 0) aim = -1;
    while (queue.length && beat <= 0) {
      let did = '';
      for (const k of queue[0]) if (F.todo(s, k) !== 'hit' || k !== queue[0][0]) did = F.work(s, k) || did;
      if (!did) { queue.shift(); continue; }
      beat = did === 'hit' ? HIT : BEAT;
      p.act = { type: 'grab', t: 0, dur: 0.12 };
    }
    if (running && !queue.length && aim === -1 && !p.intent && !G.Birds.chasing()) onward(s);
  }
  /** 走到第 i 格旁边敲它，敲到开。 */
  function chip(s, i, o) {
    const p = G.player, c = o || Object.assign({ w: 1, h: 1 }, F.at(i)), st = G.Map.standTile(G.map, c, p.x, p.y);
    if (!st) return 'none';
    const r = G.Sim.walk(center(st.x), center(st.y), () => { aim = i; }, 0, true);
    if (r === 'move') p.intent.farm = 1;
    return r;
  }
  /** 歇手：站住，剩下的回头再干。 */
  F.stop = () => { const p = G.player; running = false; if (p.intent && p.intent.farm) { G.Actor.stop(p); p.intent = null; } };
  /** 一趟干完：哪儿近去哪儿，走顺的那边先，直到没活。给了 o（见 only）就只干那一部分，够了接着办他的。推一下摇杆就停。 */
  F.run = (o) => {
    const s = G.state;
    if (!F.open(s) || !F.left(s)) return false;
    if (G.player.floor === 2) return G.Sim.down(() => F.run(o)) !== 'blocked';
    only = o || null; running = true; onward(s);
    return true;
  };
  /** 只收 item 这一样：手上够 n 份、或者熟的收完了，就接着办 then。没有熟着的返回假。 */
  F.fetch = (s, item, n, then) => F.ripe(s, item) > 0 && G.Pickers.spare(s, item) && F.run({ ok: (i) => ready(s, i, item), enough: () => (s.inv[item] || 0) >= n, then });
  /** 只干第 k 垄。那一垄没活返回假。 */
  F.ridge = (s, k) => cells.some((i) => F.bed(i) === k && F.todo(s, i)) && F.run({ bed: k, ok: (i) => F.bed(i) === k });
  function onward(s) {
    const p = G.player, busy = new Set(queue.flat()), skip = (i) => busy.has(i) || (only && !only.ok(i));
    const best = only && only.enough && only.enough() ? -1 : F.nearest(s, G.Actor.tileOf(p), null, skip, p.dir);
    if (best < 0) { if (!queue.length) { running = false; if (!only) emit('farm:done', { x: p.x, y: p.y }); else if (only.then) only.then(); } return; }
    if (F.todo(s, best) === 'hit') { if (chip(s, best) !== 'move') running = false; return; }
    const c = lane(s, best, G.Actor.tileOf(p));
    if (G.Sim.walk(center(c.x), center(c.y), () => { if (running) onward(s); }, 3, true) === 'move') p.intent.farm = 1; else running = false;
  }

  // ---------- 每帧、每晚 ----------

  F.update = (dt, s, me) => {
    if (!F.open(s)) return;
    const ripe = G.Tale.night ? 0 : F.grow(s, dt / G.SEC_PER_HOUR);      // 他回来那晚钟停着，地里也停着
    if (ripe) emit('farm:ripe', { n: ripe });
    G.Pickers.update(dt, s, me);
    G.VegFair.update(s);
    if (!me) return;
    tend(dt, s);
    F.pickUp(s);
    prowl(dt, s);
    G.Swap.update(dt, s);
    G.Birds.update(dt, s);
  };
  /** 别的几份也要在夜里办的事：fn(s, 今天的 s.daily.farm)。跟下头一样，不掷骰子、不出声。 */
  F.nights = [];
  /** 别的几份要听的事件：[哪件事, fn]。开局挂上，重开一局也不会挂两遍。 */
  F.hooks = [];
  /** 过一夜：夜里照长；雨、水渠浇一遍；昨天添的装好了；下蛋、磨豆腐；说不定长出个大个头。存档的副本上也要跑，所以不掷骰子、不出声。 */
  F.overnight = (s, hours) => {
    if (!F.open(s)) return;
    const f = s.farm, d = s.daily.farm, soak = raining(s) ? RAIN : F.lv(s, 'canal') ? F.SOAK : 0;
    F.grow(s, hours);
    if (f.due) { f.lv[f.due] = F.lv(s, f.due) + 1; d.built = f.due; f.due = ''; }
    swell(s);
    for (const b of f.bed) if (b && b.id) b.wet = Math.max(b.wet, soak);
    d.eggs = F.WORKS.coop.eggs[F.lv(s, 'coop')];
    for (const [from, to, lv] of F.MILLS) {
      const n = f.off[to] || F.lv(s, 'mill') < lv ? 0 : Math.min(s.inv[from] || 0, F.WORKS.mill.most[F.lv(s, 'mill')]);
      if (n > 0) { s.inv[from] -= n; s.inv[to] = (s.inv[to] || 0) + n; }
    }
    for (const fn of F.nights) fn(s, d);
  };

  /** 下一场及时雨：浇透，当场长一截。 */
  F.rain = (s) => { if (!F.open(s)) return; for (const b of s.farm.bed) if (b && b.id) b.wet = Math.max(b.wet, RAIN); F.grow(s, 10); };

  // ---------- 开地、收拾存档 ----------

  /** 开地：荒草石头照原样，罐子里的种子归她。 */
  F.start = (s) => {
    if (F.open(s)) return;
    Object.assign(s.farm, { at: s.day, land: [...WILD].map((c) => F.HARD[KIND[c]]), bed: cells.map(() => null) });
    for (const id of F.ORDER) if (F.CROPS[id].from === 'jar') s.farm.known[id] = s.day;
    emit('farm:open', {});
  };
  // 2.2 以前的地只有十列五行，是现在左边十列、第 2–6 行那一块；五垄各要收过几格
  const OLD = { w: 10, h: 5, y: 2, open: [0, 15, 70, 200, 400] };
  /** 那时候存的：一格一格搬到原来的位置上，多出来的是荒地；开过的几垄照旧开着。 */
  function widen(f) {
    const from = (i) => { const x = i % F.AT.w, y = Math.floor(i / F.AT.w) - OLD.y; return x < OLD.w && y >= 0 && y < OLD.h ? y * OLD.w + x : -1; }, { land, bed, big } = f;
    f.land = cells.map((i) => (from(i) < 0 ? F.HARD[F.wild(i)] : land[from(i)]));
    f.bed = cells.map((i) => (from(i) < 0 || !Array.isArray(bed) ? null : bed[from(i)]));
    if (big) big.i = cells.findIndex((i) => from(i) === big.i);
    f.had = OLD.open.filter((n) => f.total >= n).length;
  }
  F.clean = (s) => {
    const f = s.farm, crop = (id) => !!F.CROPS[id], keep = (o, ok) => { for (const k of Object.keys(o)) if (!ok(k)) delete o[k]; };
    for (const o of [f.known, f.got, f.bigs, f.best]) keep(o, crop);
    keep(f.fine, (k) => !!G.ITEMS[k]);
    for (const o of [f.best, f.fine]) for (const k of Object.keys(o)) if (!(o[k] > 0)) delete o[k]; else o[k] = Math.min(2, o[k]);
    keep(f.found, (k) => !!F.RELICS[k]);
    if (f.found.box && !f.known.peanut) f.known.peanut = f.found.box;
    if (!['same', 'lack', ''].includes(f.pick) && !crop(f.pick)) f.pick = 'same';
    if (f.due && !F.WORKS[f.due]) f.due = '';
    G.Swap.clean(s);
    G.VegFair.clean(s);
    if (!F.open(s)) return;
    const num = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    if (Array.isArray(f.land) && f.land.length === OLD.w * OLD.h) widen(f);
    f.had = Math.min(num(f.had), F.OPEN.length); f.rope = num(f.rope);
    f.land = cells.map((i) => Math.min(num(f.land[i]), F.HARD[F.wild(i)]));
    f.bed = cells.map((i) => {
      const b = f.bed[i];
      if (!b || typeof b !== 'object') return null;
      return crop(b.id) ? Object.assign(b, { age: num(b.age), wet: num(b.wet), n: F.CROPS[b.id].again ? num(b.n) : 0 }) : crop(b.was) ? { was: b.was } : null;
    });
    if (f.big && !(crop(f.big.id) && f.big.i >= 0 && f.big.i < F.N)) f.big = null;
  };

  // ---------- 跟村里接上 ----------

  /** 箭头指到地里：没干完的活跟前；都干完了就指地当中。给了 want(i)，先找合意的那几格，在长着、没活的也算。 */
  F.spot = (s, label, want) => {
    const t = G.Actor.tileOf(G.player), hit = want && F.open(s) ? cells.filter(want) : [], i = F.open(s) ? F.nearest(s, t, null, hit.length ? (k) => !hit.includes(k) : null) : -1;
    const c = i >= 0 ? F.at(i) : hit.length ? F.at(hit[0]) : { x: F.AT.x + Math.max(1, F.beds(s)), y: F.AT.y + F.AT.h / 2 };
    return { x: center(c.x), y: center(c.y), label: label || '自家的地' };
  };
  /** 要 item 这样菜：熟着就去收（手上够 n 份了，接着办 then），在长就去看看，一棵没有就拿上种子去种。 */
  F.lead = (s, item, n, then) => {
    const id = F.ORDER.find((k) => F.CROPS[k].item === item), mine = (i) => { const b = s.farm.bed[i]; return !!b && b.id === id; }, ripe = F.ripe(s, item) > 0;
    const st = ripe ? 'reap' : cells.some(mine) ? 'grow' : 'sow', t = F.spot(s, { reap: '收', grow: '看看', sow: '种' }[st] + G.ITEMS[item].name, ripe ? (i) => ready(s, i, item) : mine);
    return Object.assign(t, { st, go() { if (ripe) return F.fetch(s, item, n, then); if (st === 'sow') s.farm.pick = id; return G.Sim.walk(t.x, t.y, null, 0, true); } });
  };
  /** 地里长着个大个头：走过去，一直拔到出来。 */
  F.giant = (s) => { const g = s.farm.big, c = g && F.at(g.i); return g && { x: center(c.x + 1), y: center(c.y + 1), label: '拔' + F.CROPS[g.id].name, go: () => chip(s, BIG, Object.assign({ w: 3, h: 3 }, c)) }; };
  /** 挡路的石头树桩、大个头、田头的摆设、竹竿上的灯，排进村子的地图，见 base/map.js。 */
  F.lays = []; F.uses = {};                        // 别的文件要在地边上摆东西、要接着办的，写在这儿
  F.lay = (s, add, light) => {
    if (!F.open(s)) return;
    for (const fn of F.lays) fn(s, add);
    if (F.lit(s)) light(F.POLE.x, F.POLE.y - 2, 64);
    s.farm.land.forEach((n, i) => { const kind = F.wild(i); if (n > 0 && kind !== 'grass' && F.bed(i) < F.reach(s)) add(Object.assign({ kind: 'farm_' + kind, id: i, tall: 4 }, F.at(i))); });
    if (s.farm.big) add(Object.assign({ kind: 'farm_big', tall: 12 }, F.at(s.farm.big.i), { w: 3, h: 3 }));
    add(Object.assign({ kind: 'farm_sign', act: 'farm', tall: 12 }, F.SIGN));
    for (const [id, { of, from, x, y, w, h }] of Object.entries(F.YARD)) if (F.lv(s, of || id) >= (from || 1)) add({ kind: 'farm_' + id, act: 'yard', id, tall: 10, x, y, w, h });
  };
  /** 这棵树现在是不是归地里管：开到了的变成树桩，接过枝的不能砍。返回 '' | 'gone' | 结的果子。 */
  F.tree = (s, i, t) => {
    if (!F.open(s)) return '';
    if (ours(s, t.x, t.y)) return 'gone';
    const k = GRAFTS.findIndex((g) => g.tree === i);
    return k >= 0 && k < F.lv(s, 'graft') ? GRAFTS[k].item : '';
  };

  /** 这块石头现在是不是归地里管：开到了的，跟树桩一样算在荒地里。 */
  F.rock = (s, t) => F.open(s) && ours(s, t.x, t.y);

  /** 动作键、点击、手指划地，都从这儿接。 */
  const mod = {
    near(p) {
      const s = G.state;
      if (!F.open(s) || p.floor === 2) return null;
      if (bigNear(s, p)) return { kind: 'farm', label: '拔' + F.CROPS[s.farm.big.id].name, target: { big: true } };
      const i = block(s, p);
      return i < 0 ? null : { kind: F.wild(i) === 'rock' ? 'rock' : 'tree', label: F.wild(i) === 'rock' ? '敲石头' : '挖树桩', target: { i } };
    },
    act(o) {
      const s = G.state;
      if (o.big) { aim = BIG; return; }
      aim = o.i;
      if (beat > 0) return;
      beat = HIT; swing(o.i); F.work(s, o.i);
    },
    pick(x, y) {
      const s = G.state, i = F.open(s) ? F.index(tile(x), tile(y)) : -1;
      if (i < 0 || F.bed(i) >= F.reach(s)) return false;
      if (inBig(s, i)) return F.giant(s).go() !== 'none';
      if (!F.free(s, i)) emit('toast', { text: `再收 ${F.short(s)} 格，就能往这边开`, kind: 'info' });
      return F.todo(s, i) === 'hit' ? chip(s, i) !== 'none' : F.free(s, i) && F.ridge(s, F.bed(i));
    },
    sweeps: (x, y) => { const s = G.state, p = G.player; return F.open(s) && p.floor !== 2 && F.gap(p.x, p.y) < TILE && F.free(s, F.index(tile(x), tile(y))); },
    handy: (o) => (o.act === 'farm' ? { label: '农事本', late: 6 } : null),
    use(o) {
      if (F.uses[o.act]) { F.uses[o.act](G.state, o); return true; }
      if (o.act === 'yard') emit('farm:peek', Object.assign({ text: G.FarmLore.peek(G.state, o.id) }, { x: (o.x + o.w / 2) * TILE, y: o.y * TILE }));
      else if (o.act === 'farm') emit('ui:open', { panel: 'farm' });
      return o.act === 'yard' || o.act === 'farm';
    },
  };
  /** 开局、换了一天：手上的活、夜里的客人都不带过来。 */
  F.init = () => { reset(); G.Swap.init(); G.Birds.init(); G.Pickers.init(); for (const [evt, fn] of F.hooks) { G.bus.off(evt, fn); G.bus.on(evt, fn); } if (!G.Sim.extras.includes(mod)) G.Sim.extras.push(mod); };
})(globalThis.G = globalThis.G || {});
