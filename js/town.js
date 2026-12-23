// 邻镇：坐驿站的车去月牙镇、云顶镇，在镇上问口味、买料、叉当地的鱼、学当地菜。不依赖 DOM。
// 人在镇上时，G.map、G.player、G.Sim.ctx 都是镇上的；家里照常过日子：每一帧先在 T.atHome 里把村子的地图换回来跑一遍，
// 那时候 G.player 是个站在天边的替身，T.muted 为真，家里的事不冒字、不出声。
// 在外头到手的鱼和料先背在身上（T.pack），家里的厨师拿不到，回村才放进鱼篓。T.pack 也是运行时的，存档时算进鱼篓里。
// state.towns = { 镇: { been 去过几回, trade 买过东西（货郎以后肯捎）, heard: { 问到了的那几样味道: 1 } } }
// 人在哪个镇是运行时的 T.at，不进存档：读档回来人在村里。
(function (G) {
  'use strict';

  const TILE = G.TILE;
  const T = (G.Town = { at: '', muted: false, crowd: [], trip: null, pack: {} });

  // road 要东山路几级，give 掌勺的要几条鱼才教，goods 市集上的料和价钱，taste 那儿的人爱吃什么味道（0–3）
  // second 攒够了星，掌勺的再教一道，见 flavor.js
  // folk 五位镇民：axis 说的是哪一样口味，say 是那句话，more 是问过以后的闲话；hello 是过路人随口说的
  G.TOWNS = {
    sand: {
      name: '月牙镇', land: '大漠', road: 2, fish: 'loach', dish: 'cumin_loach', give: 3, goods: { cumin: 12, chili: 10 },
      desc: '沙丘围着一弯泉水，市集上全是香料',
      taste: { salt: 2, sweet: 0, sour: 0, hot: 2, aroma: 3 },
      master: { name: '麻婶', ask: '泉里的银鳅最嫩。你叉三条来，我教你怎么烤。', done: '火要旺，孜然最后撒，香气就锁住了。', known: '回去多烤几回，手就熟了。' },
      second: { dish: 'chili_loach', ask: '你把咱们的口味摸透了。来，我压箱底的那锅也教你。', done: '辣椒先下油锅，油红了再放鱼，一锅都是红的。' },
      folk: [
        { id: 'sha', name: '赶驼的老沙', axis: 'salt', say: '沙里走一天，汗都出干了。菜得咸一点，人才有力气。', more: ['骆驼认路，比我认得还准。', '起风的时候别急着走，等沙子落了再说。'] },
        { id: 'niu', name: '卖瓜的阿甜', axis: 'sweet', say: '瓜已经够甜啦。菜里还放糖？那可吃不下。', more: ['敲一敲，声音闷的瓜才熟。', '瓜皮别扔，骆驼爱吃。'] },
        { id: 'yun', name: '织毯的云娘', axis: 'sour', say: '酸的我们一口都不碰，倒牙。', more: ['一张毯子织三个月，花样是照着月亮画的。', '你这件衣裳的料子真细，是河边织的吧？'] },
        { id: 'shi', name: '打馕的石哥', axis: 'hot', say: '这儿夜里冷。菜要辣，吃下去浑身热乎，才睡得着。', more: ['馕贴在炉壁上，等它自己鼓起来就好了。', '炉子不能灭，过路的人还要来借火。'] },
        { id: 'yue', name: '弹琴的阿月', axis: 'aroma', say: '香，越香越好！隔着一座沙丘都闻得见，才叫好菜。', more: ['地上这弯水，天上那弯月，是一对。', '你们那儿的河，夜里也会唱歌吗？'] },
      ],
      hello: ['头一回来？先去泉边坐坐。', '太阳落下去就凉快了。', '今天的瓜真甜。', '你身上有河水的味道。'],
      fest: {
        solstice: '冬至不吃饺子，我们喝羊肉汤，喝了不怕冷。', eve: '今晚骆驼也披红。来，一起守岁！', newyear: '新年好！这把葡萄干你揣着。', lantern: '灯挂到沙丘顶上去了，一串到天边。',
        qingming: '风正好，孩子们都在沙丘顶上放风筝。', dragon: '没有河划船，我们赛骆驼！', seven: '今晚泉水里看得见银河。', moon: '月亮落在泉水里，泉水又弯得像月亮。',
      },
    },
    snow: {
      name: '云顶镇', land: '雪岭', road: 3, fish: 'char', dish: 'butter_char', give: 3, goods: { butter: 14, berry: 10 },
      desc: '雪山底下的木头镇子，湖面冻得能滑冰',
      taste: { salt: 2, sweet: 2, sour: 1, hot: 0, aroma: 2 },
      master: { name: '松伯', ask: '冰窟里的雪鳟，肉最紧。叉三条上来，我教你煎。', done: '酥油先化开，鱼皮朝下，别急着翻。', known: '煎得金黄再翻面，记住了就行。' },
      second: { dish: 'berry_char', ask: '镇上的人都说你做的菜像自家的。这锅沙棘煲，我只教过我儿子。', done: '沙棘最后放，煮久了就苦。' },
      folk: [
        { id: 'shan', name: '凿冰的大山', axis: 'salt', say: '凿一天冰，手脚都没劲。得吃咸的，才缓得过来。', more: ['冰要挑蓝的凿，蓝的最结实。', '夏天把冰埋在木屑里，能留到秋天。'] },
        { id: 'xue', name: '滑冰的小雪', axis: 'sweet', say: '我喜欢甜的！嘴里甜甜的，就不冷了。', more: ['雪人叫阿胖，是我堆的，不许碰他的帽子。', '从湖这头滑到那头，数到八就到了！'] },
        { id: 'ji', name: '采沙棘的阿棘', axis: 'sour', say: '放一点点酸就好，开胃。多了可不行，牙受不了。', more: ['沙棘带刺，得一小枝一小枝剪。', '鸟起得比我早，好果子都让它们挑走了。'] },
        { id: 'po', name: '守温泉的温婆婆', axis: 'hot', say: '辣的可不行，吃一口嗓子疼半天。', more: ['进去泡泡吧，赶路的人都得泡一泡。', '水是山自己烧热的，不用添柴。'] },
        { id: 'bei', name: '赶雪橇的北叔', axis: 'aroma', say: '要香，闻着香才有胃口。我的狗隔着两里地就知道开饭了。', more: ['雪地上的路，一夜就没了，明天得重新踩。', '山底下的雪，落地就化了吧？我记得是。'] },
      ],
      hello: ['鞋底抹点油，就不滑了。', '今晚大概还要下雪。', '进屋烤烤火吧。', '湖上走得了人，冻得结实着呢。'],
      fest: {
        solstice: '冬至一过，白天就一天比一天长了。', eve: '雪人也戴上红围巾了。进屋守岁吧！', newyear: '新年好！踩着新雪走，一年都干净。', lantern: '我们的灯是冰做的，亮一晚上就化了。',
        qingming: '山下花开了吧？这儿雪还厚着呢。', dragon: '湖冻着划不了船，我们赛雪橇！', seven: '山顶离星星近，说话轻一点，织女听得见。', moon: '这儿离月亮近，月饼放一会儿就凉了。',
      },
    },
  };
  T.IDS = Object.keys(G.TOWNS);

  const RIDE = 0.5;                    // 单程多久（游戏小时）
  const LAST = 21.5;                   // 几点以后没有车了
  const LATE = 22;                     // 在镇上待到几点，催着回
  const DUE = 17, DUSK = 19.4;         // 他回来那天：几点以后不出门；人在外头的，几点往回赶
  const STEP = 1 / 15;                 // 路上那半个钟头，家里一步跑多久（秒）
  const SOAK = 3;                      // 在温泉里待够几秒
  const WARM = 1.2, ICE = 1.55, SKY = 1.15;      // 泡过温泉、踩在冰上、坐过观海轮，走路快几成
  const PEOPLE = 5;                    // 街上有几个过路的
  const SECOND = 8;                    // 攒够几颗星，掌勺的教第二道
  const GIFT = 2, LESSON = 3;          // 骆驼驮来几份料；学会了菜，掌勺的送几份料
  let home = null;                     // 人在外头时，村里那一套：{ map, ctx, ghost }
  let wet = 0, talked = 0;

  /** 只听跟前的动静：人在镇上时，家里的事不算。画面、声音、提示都从这儿订。 */
  T.hear = (evt, fn) => G.bus.on(evt, (e) => { if (!T.muted) fn(e); });

  T.init = () => { T.at = ''; T.muted = false; T.crowd = []; T.trip = null; T.pack = {}; home = null; wet = 0; };

  // ---------- 背在身上的 ----------

  /** 说的是不是外头的事：人在镇上，又不是家里那一遍。 */
  T.away = () => !!T.at && !T.muted;
  /** 背着几条鱼。 */
  T.fishes = () => G.fishIn(T.pack);
  /** 这样东西一共有几件：背着的加上家里的。 */
  T.have = (s, it) => (T.pack[it] || 0) + (s.inv[it] || 0);
  /** 交出去 n 件：先拿背着的，不够再算家里的。两处加起来不够就都不动，返回 false。 */
  T.hand = (s, it, n) => {
    const k = Math.min(n, T.pack[it] || 0);
    if (T.have(s, it) < n) return false;
    if (k && !(T.pack[it] -= k)) delete T.pack[it];
    return G.takeItems(s, { [it]: n - k });
  };
  /** 把背着的放进 s 的鱼篓，满着也装得下。存档时 s 是另抄的一份，身上的不动。 */
  T.unload = (s) => { for (const it of Object.keys(T.pack)) G.stow(s, it, T.pack[it]); };

  // ---------- 家里 ----------

  /** 照着村里的样子做 fn：人在镇上时，先把地图、主角换成村里那一套，做完换回来。 */
  T.atHome = (fn) => {
    if (!T.at || T.muted) return fn();
    const S = G.Sim, map = G.map, me = G.player, ctx = S.ctx;
    G.map = home.map; G.player = home.ghost; S.ctx = home.ctx;
    T.muted = true;
    try { return fn(); } finally { G.map = map; G.player = me; S.ctx = ctx; T.muted = false; }
  };
  /** 站在天边的替身：离哪儿都远，手上没有活。 */
  const ghost = () => Object.assign(G.Actor.create('player', -9999, -9999), { orders: [], cooldown: 0, swing: 0, floor: 1, afterServe: null, intent: null, queued: null, act: null, steer: null, hush: null, carry: null, carry2: null, serve: null });
  /** 赶路的工夫，家里照样过。 */
  function pass(hours) {
    const s = G.state;
    T.atHome(() => { for (let t = hours * G.SEC_PER_HOUR; t > 1e-6 && s.clock < G.DAY_END; t -= STEP) G.Sim.tick(Math.min(t, STEP), false); });
  }
  /** 家里现在什么样：{ open, guests 店里几位, earned 出门以后进了多少账 }。 */
  T.news = (s) => ({ open: s.open, guests: G.customers.filter((c) => c.state !== 'leave').length, earned: Math.max(0, s.stats.earnedToday - (T.trip ? T.trip.earned : 0)) });

  // ---------- 来回 ----------

  /** 现在为什么去不了；去得了是空串。 */
  T.why = (s, id) => {
    const t = G.TOWNS[id];
    if (s.buildings.road < t.road) return G.Side.why(s, 'road', t.road) || `去${t.land}的路还没通，先把东山路修到 ${t.road} 级`;
    if (G.Tale.night || (G.Tale.due(s) && s.clock >= DUE)) return '他今晚就到了，哪儿也不去';
    if (s.clock >= LAST) return '太晚了，车夫睡了，明天再去';
    if (G.Sim.hosting()) return '店里还有客人，招呼完再走';
    return '';
  };
  /** 离家：手上的事放下，家里那一套收起来接着过，眼前换成 map。去邻镇、出海都走这一步。 */
  T.leave = (id, map, at, dir) => {
    const s = G.state, S = G.Sim, p = G.player;
    S.cancel();
    G.Inn.leave();
    if (s.open && !S.staffed(s)) G.Restaurant.setOpen(s, false);
    G.Events.away();
    home = { map: G.map, ctx: { state: s, map: G.map, player: ghost() } };
    home.ghost = home.ctx.player;
    T.at = id;
    T.trip = { earned: s.stats.earnedToday };
    T.pack = {};
    G.map = map;
    S.ctx = { state: s, map, player: p };
    put(p, at, dir);
  };
  /** 到家：换回村里那一套，站在 act 那样东西（id 是哪一座）跟前，背着的放进鱼篓。返回这一趟带回了什么。 */
  T.land = (act, id, dir) => {
    const s = G.state, p = G.player, got = T.haul();
    G.Fight.reset();
    const o = home.map.objects.find((q) => q.act === act && (id == null || q.id === id));
    G.map = home.map;
    G.Sim.ctx = { state: s, map: G.map, player: p };
    T.at = ''; T.crowd = []; home = null;
    T.unload(s);
    T.pack = {};
    put(p, o.stands[0], dir);
    G.Fishing.init(G.map, s);
    return got;
  };
  T.go = (id) => {
    const s = G.state;
    if (T.at || !G.TOWNS[id] || T.why(s, id)) return false;
    const t = s.towns[id], first = !t.been;
    t.been++;
    const map = G.TownMap.build(id, s);
    T.leave(id, map, map.spots.start, 'right');
    G.Fishing.init(G.map, s);
    T.crowd = G.map.spots.wander.slice(0, PEOPLE).map((at, i) => {
      const a = G.Actor.create('resident', at.x * TILE + 8, at.y * TILE + 8);
      return { actor: a, seed: s.day * 31 + i * 7 + 1, rest: G.randRange(1, 6) };
    });
    wet = 0;
    pass(RIDE);
    G.bus.emit('town:ride', { id, back: false });
    G.bus.emit('town:arrive', { id, first });
    return true;
  };
  /** 回村。how：'' 自己要回 | due 他今晚到，赶回去 | night 半夜了，连夜回来（不另外算时间）。 */
  T.back = (how) => {
    if (T.at === 'sea') return G.Sea.back(how);
    if (!T.at) return false;
    const s = G.state, id = T.at;
    if (how !== 'night') pass(RIDE);
    const got = T.land('station', null, 'down');
    if (how !== 'night') G.bus.emit('town:ride', { id, back: true });
    G.bus.emit('town:back', { id, how: how || '', got });
    T.trip = null;
    return true;
  };
  function put(p, at, dir) {
    G.Actor.place(p, at.x, at.y);
    p.dir = dir;
    p.boost = 1;
    p.intent = p.queued = p.afterServe = p.act = p.steer = null;
  }
  /** 人在哪儿，怎么称呼；在村里是空串。 */
  T.name = (id) => (id === 'sea' ? '海上' : id ? G.TOWNS[id].name : '');
  /** 这一趟带上了什么：{ 东西: 几件 }，鱼在前，料在后。 */
  T.haul = () => { const out = {}; for (const it of Object.keys(G.ITEMS)) if (T.pack[it]) out[it] = T.pack[it]; return out; };

  // ---------- 每帧 ----------

  const under = (a) => Math.floor(a.y / TILE) * G.map.w + Math.floor(a.x / TILE);
  /** 走路快几成：泡过温泉、坐过观海轮的一整天，踩在冰上的时候。 */
  T.boost = (p, s) => (s.daily.soak ? WARM : 1) * (s.daily.bazaar.ride ? SKY : 1) * (T.at && G.map.slick[under(p)] ? ICE : 1);

  T.update = (dt, s) => {
    for (const c of T.crowd) stroll(c, dt);
    const p = G.player;
    wet = G.map.hot[under(p)] ? wet + dt : 0;
    if (wet >= SOAK && !s.daily.soak) { s.daily.soak = 1; G.bus.emit('town:soak', { x: p.x, y: p.y }); }
    if (G.Tale.due(s) && s.clock >= DUSK) T.back('due');
  };
  function stroll(c, dt) {
    const a = c.actor;
    if (G.Actor.update(a, G.map, dt) === 'moving') return;
    c.rest -= dt;
    if (c.rest > 0) return;
    c.rest = G.randRange(2, 8);
    const to = G.pick(G.map.spots.wander);
    G.Actor.goTo(a, G.map, to.x + G.randInt(-1, 1), to.y, { avoidWater: true });
  }
  /** 点到过路的人：说句话。没点到返回 false。 */
  T.greet = (x, y) => {
    const c = T.crowd.find((q) => Math.abs(x - q.actor.x) <= 9 && y > q.actor.y - 24 && y < q.actor.y + 5);
    if (!c) return false;
    const t = G.TOWNS[T.at], day = t.fest[G.Fest.today(G.state)];
    G.bus.emit('town:hello', { x: c.actor.x, y: c.actor.y, text: day && G.chance(0.6) ? day : G.pick(t.hello) });
    return true;
  };

  // ---------- 镇上的人和东西 ----------

  /** 问到了几样口味。 */
  T.heard = (s, id) => Object.keys(s.towns[id].heard).length;
  /** 跟这位镇民说话：{ name, axis, level, text, fresh 是不是头一回说口味 }。 */
  T.talk = (s, who) => {
    const t = G.TOWNS[T.at], f = t && t.folk.find((q) => q.id === who);
    if (!f) return null;
    const heard = s.towns[T.at].heard, fresh = !heard[f.axis];
    heard[f.axis] = 1;
    if (fresh) G.bus.emit('town:heard', { id: T.at, axis: f.axis, n: T.heard(s, T.at) });
    return { name: f.name, axis: f.axis, level: t.taste[f.axis], fresh, text: fresh ? f.say : f.more[talked++ % f.more.length] };
  };
  /** 掌勺的下一样手艺：{ dish, give 要几条鱼, star 要在这儿攒几颗星, ask, done }；都教完了是 null。 */
  T.lesson = (s) => {
    const t = G.TOWNS[T.at];
    if (!s.known[t.dish]) return { dish: t.dish, give: t.give, star: 0, ask: t.master.ask, done: t.master.done };
    if (!s.known[t.second.dish]) return Object.assign({ give: 0, star: SECOND }, t.second);
    return null;
  };
  /** 跟掌勺的学当地菜：known 都学会了 | lack 鱼不够、星不够 | ok 学会了，还送几份料。 */
  T.learn = (s) => {
    const t = G.TOWNS[T.at], q = t && T.lesson(s);
    if (!q) return 'known';
    if (G.Flavor.total(s, T.at) < q.star || (q.give && !T.hand(s, t.fish, q.give))) return 'lack';
    s.known[q.dish] = 1;
    G.addItem(s, Object.keys(G.RECIPES[q.dish].needs).find((it) => t.goods[it]), LESSON);
    G.bus.emit('recipe:found', { id: q.dish });
    return 'ok';
  };
  T.LESSON = LESSON;
  T.LATE = LATE;
  T.LAST = LAST;

  /** 市集上的价钱；老主顾半价。 */
  T.price = (s, item) => { const t = T.IDS.map((id) => G.TOWNS[id].goods[item]).find(Boolean) || 0; return G.has(s, 'bargain') ? Math.ceil(t / 2) : t; };
  /** 在市集上买 n 份，钱够几份买几份。返回买到几份。 */
  T.buy = (s, item, n) => {
    const t = G.TOWNS[T.at];
    if (!t || !t.goods[item]) return 0;
    const price = T.price(s, item), k = Math.min(Math.floor(n), Math.floor(s.coins / price));
    if (k <= 0) return 0;
    s.coins -= k * price;
    G.addItem(s, item, k);
    const first = !s.towns[T.at].trade;
    s.towns[T.at].trade = true;
    G.bus.emit('town:buy', { item, n: k, first });
    return k;
  };
  /** 货郎肯不肯捎这样料：在当地买过一回，就搭上线了。 */
  T.traded = (s, item) => T.IDS.some((id) => s.towns[id].trade && G.TOWNS[id].goods[item]);

  /** 这个镇掌勺的是谁，支线里用的名字。 */
  const cook = () => ({ sand: 'ma', snow: 'song' }[T.at]);
  /** 动作键上怎么说，见 G.Sim 的 handy()。 */
  T.handy = (o) => {
    const s = G.state, t = G.TOWNS[T.at];
    switch (o.act) {
      case 'station': return { label: '驿站' };
      case 'cart': return { label: '回村', late: 2 };
      case 'market': return { label: '市集' };
      case 'chat': return G.Side.handy(o);
      case 'master': { if (G.Side.due(s, cook())) return { label: '递上食盒' }; const q = T.lesson(s); return q && G.Flavor.total(s, T.at) >= q.star ? { label: '学菜' } : { label: '聊聊', late: 4 }; }
      case 'branch': return s.branch[T.at] ? { label: '分店', late: 3 } : { label: '看铺子', late: 3 };
      case 'folk': { const f = t.folk.find((q) => q.id === o.id); return s.towns[T.at].heard[f.axis] ? { label: '聊聊', late: 4 } : { label: '搭话' }; }
      case 'camel': return { label: '摸摸', late: s.daily.pet ? 5 : 1 };
      case 'race': return { label: G.GAMES[o.id].name, late: 2 };
      default: return null;
    }
  };
  /** 走到跟前以后做什么。 */
  T.use = (o) => {
    const p = G.player;
    if (o.act === 'camel') return T.pet(G.state, o);
    if (o.act === 'race') return G.bus.emit('ui:open', { panel: 'play', id: o.id });
    if (o.act === 'chat') return G.Side.talk(o);
    if (o.act === 'master' && G.Side.due(G.state, cook())) return G.Side.play(G.Side.due(G.state, cook()));      // 食盒先递上去，别的回头再说
    if (o.act === 'folk') { const dx = p.x - (o.x + 0.5) * TILE, dy = p.y - (o.y + 0.5) * TILE; o.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; }
    G.bus.emit('ui:open', { panel: o.act, id: o.id });
  };
  /** 摸摸骆驼：一天头一回，它驮来一包料。 */
  T.pet = (s, o) => {
    const item = Object.keys(G.TOWNS[T.at].goods)[0], n = s.daily.pet ? 0 : GIFT;
    s.daily.pet = 1;
    if (n) G.addItem(s, item, n);
    G.bus.emit('town:pet', { n, item, x: (o.x + o.w / 2) * TILE, y: o.y * TILE });
  };

  /** 镇上该做什么，格式和 Sim.guide() 一样；label 直接写在大按钮上。 */
  T.guide = () => {
    const s = G.state, p = G.player, t = G.TOWNS[T.at], n = T.heard(s, T.at);
    const to = (o, label) => ({ x: (o.x + o.w / 2) * TILE, y: o.y * TILE + 8, label, obj: o });
    const find = (act) => G.map.objects.find((o) => o.act === act);
    if (s.clock >= LATE) return to(find('cart'), '天晚了 · 回村');
    if (G.Side.due(s, cook())) return to(find('master'), `找${t.master.name}`);
    if (n < t.folk.length) {
      const far = (o) => G.dist(p.x, p.y, o.x * TILE + 8, o.y * TILE + 8);
      const left = G.map.objects.filter((o) => o.act === 'folk' && !s.towns[T.at].heard[t.folk.find((f) => f.id === o.id).axis]);
      return to(left.sort((a, b) => far(a) - far(b))[0], `问问口味 ${n}/${t.folk.length}`);
    }
    if (!s.known[t.dish]) {
      const have = T.have(s, t.fish), def = G.FISH[t.fish];
      if (have >= t.give) return to(find('master'), `找${t.master.name}学菜`);
      const f = def.tier <= G.tool(s).tier && G.Fishing.nearest(p.x, p.y, Infinity, (q) => !G.Fishing.hidden(q));
      if (f) return { x: f.x, y: f.y, fish: f, label: `叉${def.name} ${have}/${t.give}` };
    }
    if (!s.towns[T.at].trade) return to(find('market'), '逛逛市集');
    const more = T.lesson(s);
    if (more && G.Flavor.total(s, T.at) >= more.star) return to(find('master'), `找${t.master.name}学菜`);
    if (!G.Flavor.branchWhy(s, T.at)) return to(find('branch'), '盘下铺子，开分店');
    return to(find('cart'), '回村');
  };
})(globalThis.G = globalThis.G || {});
