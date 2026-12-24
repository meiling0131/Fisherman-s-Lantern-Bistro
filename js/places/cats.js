// 猫一家：喂熟了的馋猫、它带回来的小猫，在客栈里玩。不依赖 DOM。
// 馋猫来偷菜那段在 village/events.js；画、面板、声音在 ui/cats.js；猫的样子在 art/wear.js。
// state.cat = { fed 喂过几次, home 住下了, love 亲密度, name, kits 门口那一窝（还没挑的） }，state.cats = [{ id, name, coat, temper, fish 最爱吃的, love, day 哪天来的 }] 小猫
// state.daily.cats = { 猫的 id: { pet, fed, play } 今天做过没有, lot 叼回来的签（1 还没给、2 给了）, oops 碰翻过东西了, came 今晚收养过了 }
// 它们走到哪儿、在干什么（C.list）和门口等着的小猫（C.door）是运行时的，不进存档。
(function (G) {
  'use strict';

  const C = (G.Cats = {});
  const TILE = G.TILE;
  C.NEED = [6, 14, 24];                          // 大猫的亲密度涨到多少，带来第几只小猫
  C.GROWN = 10;                                  // 小猫的亲密度到这儿，就长成大猫了
  C.NAME = 6;                                    // 名字最多几个字
  C.NAMELESS = '馋猫';                           // 没起名字的时候先这么叫
  const HEARTS = [3, 6, 14, 24, 40];             // 亲密度到多少，亮第几颗心
  const RENT = 0.04, WAIT = 0.03, FIRST = 0.07;  // 每只猫：房钱多几成，客人多等几成；头一只多等的凑成一成，和从前一样
  const BED = 19.2;                              // 几点起，有一只回小屋睡
  C.DUSK = 17;                                   // 小院里晒太阳的，几点回客栈
  const VISIT = [19, 23];                        // 小猫几点上门，几点还没人理就先回去
  const LOT = 0.2, OOPS = 0.45, NOTE = 0.35;     // 早上叼回一支签、这天会碰翻东西、住客留言写到猫，各是几成
  const PRANK = 3;                               // 碰翻东西，每位客人多给几文（再乘小馆几级）

  C.COATS = {
    orange: { name: '橘猫', names: ['橘子', '大福', '柿子', '锅巴', '元宝', '南瓜', '蛋黄', '地瓜'] },
    calico: { name: '三花', names: ['花卷', '三三', '彩头', '杂粮', '锦鲤', '八宝', '拼盘', '花生'] },
    tux: { name: '乌云盖雪', names: ['乌云', '汤圆', '砚台', '墨墨', '夜宵', '奶盖', '围脖', '掌柜'] },
    tabby: { name: '狸花', names: ['栗子', '核桃', '麻花', '虎皮', '锅盔', '山药', '老虎', '酱油'] },
    white: { name: '白猫', names: ['年糕', '雪团', '豆腐', '馒头', '米粒', '银耳', '白糖', '元宵'] },
    black: { name: '玄猫', names: ['芝麻', '煤球', '黑米', '豆豉', '木耳', '桂圆', '墨鱼', '夜来'] },
    grey: { name: '灰猫', names: ['芋头', '炊烟', '阿雾', '石头', '香灰', '灰灰', '螺蛳', '瓦片'] },
  };
  C.TEMPERS = {
    greedy: { name: '嘴馋', desc: '哪儿有鱼味，它就坐在哪儿' },
    sleepy: { name: '贪睡', desc: '一天睡十个时辰，床都给它焐热了' },
    naughty: { name: '爱闹', desc: '毛线球、尾巴、客人的鞋带，都是敌人' },
    clingy: { name: '黏人', desc: '走到哪儿跟到哪儿，关门都得等它' },
    shy: { name: '胆小', desc: '桌子底下最安全，熟了才肯出来' },
  };
  const KIDS = ['sleepy', 'naughty', 'clingy', 'shy'];
  const FAVE = ['shrimp', 'crab', 'clam', 'crucian', 'carp', 'bream', 'bass'];      // 小猫最爱吃的，都是平常抓得到的

  const love = (n) => Math.max(0, Math.floor(Number(n)) || 0);
  const emit = (evt, p) => G.bus.emit(evt, p);

  // ---------- 名册 ----------

  /** 家里的猫，头一只排最前：[{ id, rec 存档里那一份, name, coat, temper, fish, love, kid 还是小猫 }]。 */
  C.all = (s) => (!s.cat.home ? [] : [{ id: 'cat', rec: s.cat, name: s.cat.name || C.NAMELESS, coat: 'orange', temper: 'greedy', fish: 'carp', love: s.cat.love, kid: false }]
    .concat(s.cats.map((k) => ({ id: k.id, rec: k, name: k.name, coat: k.coat, temper: k.temper, fish: k.fish, love: k.love, kid: k.love < C.GROWN }))));
  C.get = (s, id) => C.all(s).find((c) => c.id === id) || null;
  C.count = (s) => (s.cat.home ? 1 + s.cats.length : 0);
  /** 客人的耐心、房钱，因为有猫多几倍。没有猫是 1。 */
  C.patience = (s) => { const n = C.count(s); return n ? 1 + FIRST + WAIT * n : 1; };
  C.rent = (s) => 1 + RENT * C.count(s);
  /** 亲密度亮几颗心（0–5）。 */
  C.hearts = (n) => HEARTS.filter((q) => n >= q).length;
  C.HEARTS = HEARTS.length;
  /** 离亮下一颗心还差多少；全亮了是 0。 */
  C.toHeart = (n) => { const q = HEARTS.find((h) => h > n); return q ? q - n : 0; };
  /** 大猫的亲密度涨到多少会带来下一只小猫；三只都来齐了是 0。 */
  C.next = (s) => C.NEED[s.cats.length] || 0;

  // ---------- 名字 ----------

  /** 只留字和数，最多六个；什么都不剩是空串。 */
  C.clean = (text) => [...String(text == null ? '' : text).normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '')].slice(0, C.NAME).join('');
  /** 给这种毛色挑四个名字，不和家里的重。同一天里不变；turn 是换过几批。 */
  C.names = (s, coat, turn) => {
    const used = C.all(s).map((c) => c.name), pool = (C.COATS[coat] || C.COATS.orange).names;
    const at = Math.floor(G.hash2(s.day, 41) * pool.length) + (turn || 0) * 4;
    return pool.map((_, i) => pool[(at + i) % pool.length]).filter((n) => !used.includes(n)).slice(0, 4);
  };
  C.rename = (s, id, text) => {
    const c = C.get(s, id), name = C.clean(text);
    if (!c || !name) return false;
    c.rec.name = name;
    emit('cat:name', { id, name });
    return true;
  };

  // ---------- 每天的：摸一回，喂一条，逗一回 ----------

  const done = (s, id) => (s.daily.cats[id] = s.daily.cats[id] || {});
  C.did = (s, id, what) => !!(s.daily.cats && s.daily.cats[id] && s.daily.cats[id][what]);
  /** 亲密度涨 n。多亮了一颗心、小猫长大了，各说一声。 */
  function closer(s, c, n) {
    const was = c.love, now = (c.rec.love += n);
    find(c.id, (q) => { q.glad = GLAD; });
    if (C.hearts(now) > C.hearts(was)) emit('cat:heart', { id: c.id, name: c.name, hearts: C.hearts(now), next: c.id === 'cat' && now >= C.next(s) && C.next(s) > 0 });
    if (c.kid && now >= C.GROWN) emit('cat:grown', { id: c.id, name: c.name });
    return n;
  }
  const at = (id) => { const q = C.where(id); return q ? { x: q.x, y: q.y } : {}; };
  /** 摸摸头：一天头一回涨一点亲密度；再摸也呼噜。返回今天是不是头一回。 */
  C.pet = (s, id, quiet) => {
    const c = C.get(s, id);
    if (!c) return false;
    const first = !C.did(s, id, 'pet');
    if (first) { done(s, id).pet = 1; closer(s, c, 1); }
    if (!quiet) emit('cat:pet', Object.assign({ id, name: c.name, first }, at(id)));
    return first;
  };
  /** 喂它会用掉哪条鱼：有它最爱吃的就先喂那个，没有就挑便宜的；一条都没有是空串。 */
  C.food = (s, id) => { const c = C.get(s, id); return c && s.inv[c.fish] > 0 ? c.fish : G.Events.catFood(s); };
  /** 喂一条鱼，一天一回。返回 'ok' | 'done' 喂过了 | 'none' 没有鱼。 */
  C.feed = (s, id, quiet) => {
    const c = C.get(s, id), sp = c && C.food(s, id);
    if (!c || C.did(s, id, 'fed')) return 'done';
    if (!sp) return 'none';
    G.takeItems(s, { [sp]: 1 });
    done(s, id).fed = 1;
    const fave = sp === c.fish;
    closer(s, c, fave ? 2 : 1);
    if (!quiet) emit('cat:eat', Object.assign({ id, name: c.name, sp, fave }, at(id)));
    return 'ok';
  };
  /** 拿毛线球逗它，一天一回。 */
  C.play = (s, id, quiet) => {
    const c = C.get(s, id);
    if (!c || C.did(s, id, 'play')) return false;
    done(s, id).play = 1;
    closer(s, c, 1);
    find(id, (q) => { q.want = 'yarn'; });
    if (!quiet) emit('cat:play', Object.assign({ id, name: c.name }, at(id)));
    return true;
  };
  /** 今天还有几样没做：每只猫三样。 */
  C.left = (s) => C.all(s).reduce((n, c) => n + ['pet', 'fed', 'play'].filter((k) => !C.did(s, c.id, k)).length, 0);
  /** 挨个来一遍。返回 { love 一共涨了多少, fish 喂了几条 }。 */
  C.round = (s) => {
    const sum = () => C.all(s).reduce((n, c) => n + c.love, 0), was = sum();
    let fish = 0;
    for (const c of C.all(s)) { C.pet(s, c.id, true); C.play(s, c.id, true); if (C.feed(s, c.id, true) === 'ok') fish++; }
    const r = { love: sum() - was, fish };
    if (r.love) emit('cat:round', r);
    return r;
  };

  // ---------- 好处 ----------

  /** 养大了的小猫有几只：每只早上多叼一条鱼来。 */
  C.grown = (s) => (s.cat.home ? s.cats.filter((k) => k.love >= C.GROWN).length : 0);
  const NOTES = [
    '半夜{}来敲门，后来睡在了我脚边。', '{}把我的袜子叼走了一只，算在房钱里吧。', '本来只住一晚，{}趴在包袱上不让走。',
    '早上叫醒我的不是鸡，是{}。', '给{}留了半条鱼干，放在桌上了。', '{}看着我吃完一整条鱼，压力很大。',
    '{}追自己的尾巴，追了一刻钟，没追上。', '下回来，先写信问问{}在不在家。', '床是好床，就是{}占了一大半。', '{}蹲在楼梯口，来一个看一个，像掌柜的。',
  ];
  /** 第 room 间的住客留言写猫的时候写什么；不写猫是空串。 */
  C.note = (s, room) => {
    const list = C.all(s);
    if (!list.length || G.hash2(s.day * 8 + room, 59) >= NOTE) return '';
    const name = list[Math.floor(G.hash2(s.day * 8 + room, 61) * list.length)].name, i = Math.floor(G.hash2(s.day * 8 + room, 67) * NOTES.length);
    const old = s.inn.notes.map((n) => n.text), pool = NOTES.map((_, k) => NOTES[(i + k) % NOTES.length].replace('{}', name));
    return pool.find((t) => !old.includes(t)) || pool[0];
  };
  /** 翻到第二天早上：只改数据（日结的时候会对着存档的副本先翻一遍，这儿不能发事件）。 */
  C.morning = (s) => { if (s.cat.home && G.hash2(s.day, 91) < LOT) s.daily.cats.lot = 1; };
  /** 这会儿睡在小屋篮子里的是哪一只；都在客栈里（没到时候，或者把篮子收起来了）是 null。 */
  C.guest = (s) => {
    const dawn = s.clock === G.DAY_START;
    if ((!dawn && s.clock < BED) || s.home.fix.basket === 0) return null;
    const list = C.all(s).filter((c) => (c.id === 'cat' ? !C.door : c.rec.day !== s.day || dawn)), day = s.day - (dawn ? 1 : 0);
    if (dawn && list.length === 1 && C.yard(s)) return null;
    return list[Math.floor(G.hash2(day, 77) * list.length)] || null;
  };
  /** 白天在小院里的是哪一只：有院子、没下雨、天还没黑。昨晚没睡篮子的来一只；一共就一只的，隔天来，来的早上篮子空着。 */
  C.yard = (s) => {
    const all = C.all(s), n = all.length;
    if (!n || wet(s) || s.clock >= C.DUSK || !G.Home.rooms(s).some((q) => q.out)) return null;
    return n > 1 ? all[(Math.floor(G.hash2(s.day - 1, 77) * n) + 1) % n] : s.day % 2 ? all[0] : null;
  };

  // ---------- 小猫上门 ----------

  /** 门口等着的：{ kits: [{ coat, temper, fish }] 三只, there 到门口了, asked 问过玩家了, x, y 篮子放在哪儿 }；没有是 null。 */
  C.door = null;
  const PORCH = [{ x: 27, y: 21 }, { x: 19, y: 22 }];      // 大猫蹲在哪一格：告示牌右边的窗子底下；那儿拴着骆驼就换到左边。篮子放在它旁边
  const wet = (s) => s.daily.weather === '小雨';    // 冬天的「飘雪」也是它
  const TINT = [['white', 'calico'], ['tux', 'black'], ['tabby', 'grey']];      // 浅的、深的、不深不浅的：一窝里各来一只，一眼分得开
  /** 一窝三只：毛色、脾气、爱吃的都不一样，毛色也不和家里的重。 */
  function litter(s) {
    const own = s.cats.map((k) => k.coat), left = TINT.map((g) => G.shuffle(g.filter((c) => !own.includes(c))));
    const coats = G.shuffle(left.map((g) => g[0]).filter(Boolean)).concat(G.shuffle(left.flatMap((g) => g.slice(1))));
    const tempers = G.shuffle(KIDS), fish = G.shuffle(FAVE);
    return coats.slice(0, 3).map((coat, i) => ({ coat, temper: tempers[i], fish: fish[i] }));
  }
  function visit(s) {
    if (C.door) { if (s.clock >= VISIT[1]) home(s); return; }
    if (s.clock < VISIT[0] || s.clock >= VISIT[1] || !wet(s) || !C.next(s) || s.cat.love < C.next(s) || G.Tale.night || s.daily.cats.came) return;
    const c = find('cat');
    if (!c) return;
    if (!s.cat.kits.length) s.cat.kits = litter(s);      // 头一回看见是哪三只，没挑的话下回来还是这三只
    const at = PORCH[G.map.objects.some((o) => o.kind === 'camel') ? 1 : 0];
    C.door = { kits: s.cat.kits, there: false, asked: false, x: at.x * TILE + 8, y: at.y * TILE + 12 };
    if (c.away) { c.away = false; land(c, G.map.spots.home, 1); }
    turn(c, { act: 'door', floor: 1, x: at.x, y: at.y, t: Infinity, dir: 'down' });
  }
  /** 门口的事完了：大猫领着剩下的回去。 */
  function home(s) {
    C.door = null;
    find('cat', (c) => choose(s, c));
  }
  /** 收养门口的第几只，起个名字。返回它的编号；门口没有小猫是空串。 */
  C.adopt = (s, which, text) => {
    const kit = C.door && C.door.kits[which];
    if (!kit) return '';
    let n = s.cats.length + 1;
    while (s.cats.some((k) => k.id === 'k' + n)) n++;
    const id = 'k' + n, name = C.clean(text) || C.names(s, kit.coat)[0];
    s.cats.push({ id, name, coat: kit.coat, temper: kit.temper, fish: kit.fish, love: 0, day: s.day });
    s.cat.kits = [];
    s.daily.cats.came = 1;
    const spot = { x: C.door.x, y: C.door.y };
    home(s);
    roster(s);
    find(id, (c) => {
      c.actor.floor = 1; c.up = 0; c.hop = null; c.away = false;
      G.Actor.stop(c.actor);
      c.actor.x = spot.x - 6; c.actor.y = spot.y;
      const mum = find('cat');
      turn(c, { act: 'follow', who: () => mum.actor, t: 14 });      // 跟在大猫后头进门
    });
    emit('cat:adopt', Object.assign({ id, name, coat: kit.coat }, spot));
    return id;
  };

  // ---------- 在客栈里玩 ----------

  const GLAD = 1.6;                              // 摸过以后眯着眼高兴多久（秒）
  const HOP = 0.3;                               // 跳上跳下要多久（秒）
  const TROT = 1.35, DASH = 2;                   // 平常走、追东西，各是 Actor 里那个速度的几倍
  const NEARBY = 17;                             // 跟着走，离多近就停（像素）
  const EARS = 14 * TILE;                        // 戴着猫耳朵，多远以内的猫会跟过来
  const ESCORT = 0.7;                            // 来了住客，几成会有猫去送
  const BUSY = ['nap', 'follow', 'home', 'door', 'oops'];      // 正忙着这些的猫不去送
  /** 每只猫眼下在哪儿、在干什么：{ id, actor, act, up 离地多高（像素）, left 脸朝左, glad, ball 毛线球 { x, y }, crouch 蹲着要扑, away 在小屋里 }。 */
  C.list = [];
  function find(id, then) { const c = C.list.find((q) => q.id === id); if (c && then) then(c); return c || null; }
  const mapOf = (a) => (a.floor === 2 && G.Inn.map ? G.Inn.map : G.map);
  const mid = (t) => t * TILE + 8;
  /** 放到一格上。 */
  function land(c, t, floor) { c.actor.floor = floor; c.up = 0; c.hop = null; c.ball = null; G.Actor.place(c.actor, t.x, t.y); }

  /** 挡着门口的那几格。 */
  const byDoor = (r, x, y) => y >= r.oy + r.h - 2 && r.door.some((d) => Math.abs(d.x - x) < 2);
  /** 大堂里能待的格子：不占椅子、上菜的位置、灶台和出餐台跟前，也不蹲在门口。 */
  function hall() {
    const r = G.map.restaurant, list = [], no = new Set([r.stoveStand, r.chefStand, ...r.pickup, ...r.tables.map((t) => t.serve), G.Inn.steps(2)].map((t) => t.x + ',' + t.y));
    for (let y = r.oy + 1; y < r.oy + r.h; y++) {
      for (let x = r.ox; x < r.ox + r.w; x++) {
        if (!G.Map.walkable(G.map, x, y) || G.map.slow[y * G.map.w + x] || no.has(x + ',' + y)) continue;
        if (byDoor(r, x, y)) continue;
        list.push({ x, y });
      }
    }
    return list;
  }
  /** 楼上走廊。 */
  const lobby = () => { const list = []; for (let y = 15; y <= 16; y++) for (let x = 18; x <= 29; x++) list.push({ x, y }); return list; };
  const open = (floor) => (floor === 2 ? lobby() : hall());
  const some = (list) => (list.length ? G.pick(list) : null);
  const free = (key, c) => !C.list.some((q) => q !== c && q.plan && q.plan.key === key);
  function floorSpot(c, floor) { return some(open(floor).filter((t) => free(floor + ':' + t.x + ',' + t.y, c))); }
  const plain = (act, c, floor, t, more) => { const q = floorSpot(c, floor); return q && Object.assign({ act, floor, x: q.x, y: q.y, key: floor + ':' + q.x + ',' + q.y, t }, more); };
  /** 坐着的客人：吃着的、等着的都算。 */
  const seated = C.seated = () => G.customers.filter((c) => c.table >= 0 && (c.state === 'eat' || c.state === 'wait'));

  /**
   * 每一件事去哪儿做：给出 { act, floor, x, y 站到哪一格, perch 从那儿跳上去的地方 { x, y, up }, t 做多久, dir, key 占着哪儿 }，这会儿做不了是 null。
   * floor 2 是楼上，1 是大堂。
   */
  const DO = {
    nap(s, c, floor) {
      const t = G.randRange(10, 16);
      if (floor === 1 || G.chance(0.25)) return plain('nap', c, floor, t);
      const i = some(s.inn.rooms.map((_, k) => k).filter((k) => free('bed' + k, c)));
      if (i == null) return null;
      const r = G.Inn.ROOMS[i], side = r.at[0] > r.bed[0] ? 1 : -1;
      return { act: 'nap', floor: 2, x: r.bed[0] + side, y: r.bed[1] + 1, key: 'bed' + i, t, perch: { x: mid(r.bed[0]), y: (r.bed[1] + 2) * TILE, up: 9 } };      // 床脚，住客脚边
    },
    sill(s, c, floor) {
      const list = [0, 1].filter((i) => i < s.inn.rooms.length && free('sill' + i, c));
      if (floor === 1 || !list.length) return null;
      const i = G.pick(list), x = i ? 28 : 19;
      return { act: 'sill', floor: 2, x, y: 12, key: 'sill' + i, t: G.randRange(9, 15), perch: { x: mid(x), y: 12 * TILE + 4, up: 18 } };
    },
    groom: (s, c, floor) => plain('groom', c, floor, G.randRange(6, 9)),
    tail: (s, c, floor) => plain('tail', c, floor, G.randRange(6, 8)),
    yarn(s, c, floor) {
      const list = open(floor).filter((t) => rolls(floor, t).length);
      const t = some(list);
      return t && { act: 'yarn', floor, x: t.x, y: t.y, key: 'yarn', t: G.randRange(11, 15) };
    },
    stairs(s, c, floor) {
      const x = G.chance(0.5) ? 22 : 25;
      return floor === 2 && free('stairs' + x, c) ? { act: 'stairs', floor, x, y: 14, key: 'stairs' + x, t: G.randRange(8, 13), dir: 'up' } : null;
    },
    follow(s, c, floor) {
      const p = G.player, r = G.map.restaurant, list = [];
      if (floor === 2) for (const g of G.Inn.guests) if (g.actor.floor === 2 && !g.bed && g.actor.moving) list.push(g.actor);
      const near = floor === 2 ? p.floor === 2 : p.floor !== 2 && p.x > r.ox * TILE && p.x < (r.ox + r.w) * TILE && p.y > r.oy * TILE && p.y < (r.oy + r.h) * TILE;
      if (near) list.push(p);
      const who = some(list);
      return who && { act: 'follow', who: () => ((who.floor === 2) === (floor === 2) && !G.Home.inside ? who : null), me: who === p, t: G.randRange(9, 14) };
    },
    hide(s, c, floor) {
      const list = s.inn.rooms.map((q, k) => k).filter((k) => s.inn.rooms[k].st !== 'in' && free('hide' + k, c));
      if (floor === 1 || !list.length) return null;
      const i = G.pick(list), r = G.Inn.ROOMS[i], side = r.at[0] < r.table[0] ? -9 : 9;
      return { act: 'hide', floor: 2, x: r.seat[0], y: r.seat[1], key: 'hide' + i, t: G.randRange(8, 13), perch: { x: mid(r.table[0]) + side, y: (r.table[1] + 1) * TILE - 2, up: 1 } };      // 从桌子边上露出半张脸
    },
    counter(s, c, floor) {
      if (!free('counter' + floor, c)) return null;
      const r = G.map.restaurant;
      return floor === 2 ? { act: 'counter', floor, x: 25, y: 14, key: 'counter2', t: G.randRange(9, 14), perch: { x: mid(25), y: 14 * TILE - 2, up: 16 } }
        : { act: 'counter', floor, x: r.ox + 4, y: r.oy + 1, key: 'counter1', t: G.randRange(9, 14), perch: { x: (r.ox + 5) * TILE - 8, y: (r.oy + 1) * TILE - 1, up: 12 } };
    },
    beg(s, c, floor) {
      if (floor === 2) return null;
      const r = G.map.restaurant, list = [];
      for (const q of seated()) { const t = r.tables[q.table], x = t.x - 1; if (G.Map.walkable(G.map, x, t.y) && free('1:' + x + ',' + t.y, c)) list.push({ x, y: t.y }); }
      const t = some(list);
      return t && { act: 'beg', floor, x: t.x, y: t.y, key: '1:' + t.x + ',' + t.y, t: G.randRange(8, 12), dir: 'up' };
    },
  };
  // 每件事的分量：平常多少，哪种脾气更爱做（几倍）
  const TASTE = {
    nap: { w: 3, sleepy: 3, naughty: 0.5 }, sill: { w: 2, shy: 1.5, sleepy: 1.5 }, groom: { w: 2 }, tail: { w: 1.4, naughty: 2.5, sleepy: 0.3 },
    yarn: { w: 2, naughty: 2.5, sleepy: 0.3 }, stairs: { w: 1.6, greedy: 1.5, shy: 0.3 }, follow: { w: 2, clingy: 4, shy: 0.2 }, hide: { w: 0.5, shy: 7, naughty: 2 },
    counter: { w: 1.5, greedy: 1.8, sleepy: 1.5 }, beg: { w: 2, greedy: 3, shy: 0 },
  };
  const DOWN = { greedy: 0.4, clingy: 0.3, naughty: 0.25, sleepy: 0.12, shy: 0.06 };      // 有客栈的时候，几成的工夫下楼到大堂里来
  /** 换一件事做：不接着做刚做完的那件。深夜多半是睡。 */
  function choose(s, c) {
    const v = C.get(s, c.id), up = !!G.Inn.map, late = s.clock >= 21.5 || s.clock < 7;
    if (!v) return;
    const floor = up && !(G.chance(DOWN[v.temper]) && !late) ? 2 : 1, was = c.plan && c.plan.act;
    const want = c.want;
    c.want = '';
    if (want) { const p = DO[want](s, c, floor); if (p) return turn(c, p); }
    const acts = Object.keys(DO).filter((a) => a !== was || a === 'nap');
    for (let i = 0; i < 6; i++) {
      const act = G.weightedPick(acts, (a) => TASTE[a].w * (TASTE[a][v.temper] == null ? 1 : TASTE[a][v.temper]) * (late ? (a === 'nap' ? 5 : 0.3) : 1));
      const p = DO[act](s, c, floor);
      if (p) return turn(c, p);
    }
    turn(c, plain('groom', c, floor, 6) || { act: 'groom', floor: c.actor.floor === 2 ? 2 : 1, x: Math.floor(c.actor.x / TILE), y: Math.floor(c.actor.y / TILE), t: 6 });
  }
  /** 去做这件事。蹲在高处的先跳下来。 */
  function turn(c, plan) {
    const a = c.actor;
    c.plan = plan; c.act = plan.act; c.t = plan.t; c.going = 0; c.there = false; c.ball = null; c.crouch = false; c.beat = 0;
    G.Actor.stop(a);
    a.goal = '';
    if (c.up > 0 && c.foot) leap(c, c.foot.x, c.foot.y, 0);
  }

  function leap(c, x, y, up) { const a = c.actor; c.hop = { x0: a.x, y0: a.y, u0: c.up, x, y, up, t: 0 }; if (Math.abs(x - a.x) > 1) c.left = x < a.x; }
  function hop(c, dt) {
    const h = c.hop, a = c.actor;
    h.t = Math.min(1, h.t + dt / HOP);
    a.x = h.x0 + (h.x - h.x0) * h.t; a.y = h.y0 + (h.y - h.y0) * h.t;
    c.up = Math.max(1, h.u0 + (h.up - h.u0) * h.t + Math.sin(Math.PI * h.t) * 6);
    if (h.t < 1) return;
    c.up = h.up; c.hop = null;
  }
  /** 走到这一层的那一格：到了返回 true。隔着一层就先去楼梯。 */
  function walk(c, floor, x, y) {
    const a = c.actor;
    if (floor === 2 && !G.Inn.map) floor = 1;
    if ((a.floor === 2) !== (floor === 2)) {
      const st = G.Inn.steps(floor);
      if (reach(a, st.x, st.y)) { if (floor === 2) G.Inn.up(a); else G.Inn.down(a); a.goal = ''; }
      return false;
    }
    return reach(a, x, y);
  }
  function reach(a, x, y) {
    const t = G.Actor.tileOf(a), key = x + ',' + y;
    if (a.moving && a.goal === key) return false;
    if (!a.moving && t.x === x && t.y === y) return true;
    a.goal = key;
    if (G.Actor.goTo(a, mapOf(a), x, y, { avoidWater: true })) return false;
    const q = G.Map.nearestWalkable(mapOf(a), x, y, 6);                 // 路堵死了（楼重新盖过）：直接挪过去
    if (q) G.Actor.place(a, q.x, q.y);
    return !!q;
  }

  /** 从这一格起，毛线球往左、往右能滚到哪几格（同一排，中间没有东西挡着）。 */
  function rolls(floor, t) {
    const map = floor === 2 ? G.Inn.map : G.map, list = [], r = G.map.restaurant;
    for (const d of [-1, 1]) {
      for (let n = 1; n <= 4; n++) {
        const x = t.x + d * n;
        if (!G.Map.walkable(map, x, t.y) || map.slow[t.y * map.w + x] || (floor === 1 && (x < r.ox || x >= r.ox + r.w))) break;
        if (n >= 2 && (floor === 2 || !byDoor(r, x, t.y))) list.push({ x, y: t.y });
      }
    }
    return list;
  }
  /** 扑毛线球：蹲着瞄一会儿，一巴掌拍出去，追上去再来。 */
  function yarn(c, dt) {
    const a = c.actor;
    if (!c.ball) { c.ball = { x: a.x + (c.left ? -13 : 13), y: a.y, to: null }; c.crouch = true; c.beat = 0.9; }
    const b = c.ball;
    if (b.to != null) {
      const d = b.to - b.x, n = 88 * dt;
      b.x = Math.abs(d) <= n ? b.to : b.x + Math.sign(d) * n;
      if (b.x === b.to && !a.moving) { b.to = null; c.crouch = true; c.beat = G.randRange(0.6, 1.3); c.left = b.x < a.x; }
      return;
    }
    c.beat -= dt;
    if (c.beat > 0) return;
    const go = some(rolls(a.floor === 2 ? 2 : 1, G.Actor.tileOf(a)));
    if (!go) { c.t = 0; return; }
    c.crouch = false;
    a.boost = DASH;
    b.to = mid(go.x) + (mid(go.x) < a.x ? -13 : 13);
    a.goal = '';
    G.Actor.goTo(a, mapOf(a), go.x, go.y);
  }
  /** 跟着谁走。人没影了返回 false。 */
  function follow(c, dt) {
    const q = c.plan.who(), a = c.actor;
    if (!q) return false;
    const apart = (q.floor === 2) !== (a.floor === 2), d = G.dist(a.x, a.y, q.x, q.y), swim = q.floor !== 2 && q.wade && !a.wade;
    a.boost = apart || d > 60 ? DASH * 1.1 : TROT * 1.15;
    if (!apart && (d <= NEARBY || (swim && d < 90))) {                    // 人下了水，它就蹲在岸上等
      if (a.moving && (d < NEARBY - 4 || swim)) G.Actor.stop(a);
      if (!a.moving && Math.abs(q.x - a.x) > 3) c.left = q.x < a.x;
      return true;
    }
    c.beat -= dt;
    if (c.beat > 0 && a.moving) return true;
    c.beat = 0.3;
    const t = G.Actor.tileOf(q);
    if (apart || G.Map.walkable(mapOf(a), t.x, t.y)) walk(c, q.floor === 2 ? 2 : 1, t.x, t.y);
    return true;
  }

  /** 住客刚上楼来：醒着的猫多半跟过去，一直送到房里。胆小的不去。 */
  function greet(s) {
    if (!G.Inn.map) return;
    for (const g of G.Inn.guests) {
      if (g.stage !== 'climb' || g.met) continue;
      g.met = true;
      const c = C.list.find((q) => q.actor.floor === 2 && !q.away && !BUSY.includes(q.act) && C.get(s, q.id).temper !== 'shy');
      if (c && G.chance(ESCORT)) turn(c, { act: 'follow', who: () => (g.actor.floor === 2 ? g.actor : null), t: 14 });
    }
  }

  /** 一只猫过一会儿。 */
  function live(s, c, dt) {
    const a = c.actor, p = c.plan;
    c.glad = Math.max(0, c.glad - dt);
    G.Actor.update(a, mapOf(a), dt);
    if (a.moving && a.dir === 'left') c.left = true; else if (a.moving && a.dir === 'right') c.left = false;
    if (c.hop) return hop(c, dt);
    if (p.act === 'follow') {
      c.t -= dt;
      if (c.t <= 0 || !follow(c, dt)) choose(s, c);
      return;
    }
    if (!c.there) {
      a.boost = p.act === 'oops' || p.act === 'door' ? DASH : TROT;
      c.going += dt;
      if (c.going > 40) { land(c, G.Map.nearestWalkable(mapOf(a), p.x, p.y, 6) || p, a.floor); return; }      // 走了这么久还没到：准是卡住了
      if (!walk(c, p.floor, p.x, p.y)) return;
      c.there = true;
      if (p.dir) a.dir = p.dir;
      if (p.perch) { c.foot = { x: a.x, y: a.y }; leap(c, p.perch.x, p.perch.y, p.perch.up); }
      if (p.act === 'door') { C.door.there = true; emit('cat:kitten', { x: C.door.x, y: C.door.y, n: s.cats.length }); }
      if (p.act === 'home') { c.away = true; c.act = 'home'; }
      return;
    }
    if (p.act === 'yarn') yarn(c, dt);
    if (p.act === 'oops') spill(s, c);
    if (c.glad > 0 && p.act !== 'oops') return;                         // 正被摸着，不急着走
    c.t -= dt;
    if (c.t <= 0 || (c.want && p.act !== 'door')) choose(s, c);
  }

  // ---------- 碰翻东西 ----------

  /** 店里坐着人、玩家看得见的时候才去：蹦上出餐台，碰翻一只空碗。一天最多一回。 */
  function prank(s) {
    if (s.daily.cats.oops || C.door || s.clock < 9.5 + G.hash2(s.day, 85) * 8 || G.hash2(s.day, 83) >= OOPS || C.list.some((c) => c.act === 'oops')) return;      // 几点钟犯事，每天不一样
    if (G.Sim.where() !== 'one' || G.player.serve || seated().length < 2) return;
    const all = C.all(s), v = all.find((c) => c.temper === 'naughty') || all[0], c = find(v.id), r = G.map.restaurant;
    if (!c || c.away || c.act === 'home' || c.plan.me) return;
    turn(c, { act: 'oops', floor: 1, x: r.ox + 4, y: r.oy + 1, key: 'counter1', t: 3, perch: { x: (r.ox + 5) * TILE - 8, y: (r.oy + 1) * TILE - 1, up: 12 } });
  }
  function spill(s, c) {
    if (c.spilt === s.day || c.t > 2) return;
    c.spilt = s.day;
    const n = seated().length;
    if (n < 2 || G.Sim.where() !== 'one') return;                       // 人走光了：就当是上来坐坐
    const coins = n * PRANK * s.buildings.restaurant;
    s.daily.cats.oops = 1;
    G.addCoins(s, coins, true);
    s.stats.tipsToday += coins;
    emit('cat:oops', { id: c.id, name: C.get(s, c.id).name, n, coins, x: c.actor.x, y: c.actor.y - c.up });
  }

  // ---------- 摸得到、看得见 ----------

  /** 这只猫画在哪儿（画面坐标，脚底）。不在名单上、在小屋里的是 null。 */
  C.where = (id) => { const c = find(id); return !c || c.away ? null : { x: c.actor.x, y: c.actor.y - (c.actor.floor === 2 ? G.Inn.LIFT : 0) - c.up }; };
  /** 画面上这一点是哪只猫；没有是空串。门口那篮小猫算大猫的。 */
  C.at = (x, y) => {
    let best = '', bestD = Infinity;
    if (!G.player || G.Town.at || G.Home.inside) return '';
    if (C.door && C.door.there && G.player.floor !== 2 && Math.abs(x - C.door.x - BASKET) < 20 && y > C.door.y - 36 && y < C.door.y + 4) return 'cat';
    for (const c of C.list) {
      const q = C.where(c.id);
      if (!q || !G.Sim.seen(c.actor)) continue;
      const dx = Math.abs(x - q.x), dy = y - q.y;
      if (dx > 11 || dy < -17 || dy > 5) continue;
      const d = Math.hypot(dx, dy + 6);
      if (d < bestD) { bestD = d; best = c.id; }
    }
    return best;
  };
  const BASKET = (C.BASKET = 24);                // 篮子放在大猫右边多远（像素）
  /** 点了一只猫：门口带着小猫的，去看小猫；今天没摸过就摸摸头；摸过了，看看猫一家。返回 'cat'，没有这只猫是 'none'。 */
  C.touch = (id) => {
    const s = G.state;
    if (!C.get(s, id)) return 'none';
    if (id === 'cat' && C.door && C.door.there) emit('ui:open', { panel: 'kitten' });
    else if (!C.did(s, id, 'pet')) C.pet(s, id);
    else emit('ui:open', { panel: 'cats', id });
    return 'cat';
  };
  /** 小屋的篮子：有猫睡着就摸摸它，x、y 是篮子在屋里的位置。空着返回 false。 */
  C.nest = (s, x, y) => {
    const c = C.guest(s);
    if (!c) return false;
    const first = C.pet(s, c.id, true);
    emit('cat:pet', { id: c.id, name: c.name, first, x, y, nest: true });
    return true;
  };
  /** 它在干什么，写在猫一家的面板上。 */
  C.doing = (s, id) => {
    const c = find(id), g = C.guest(s), y = G.HomeFolk.cat;
    if (!c) return '';
    if (y && y.id === id) return y.act === 'hunt' ? '在小院里扑蝴蝶' : '在小院里晒太阳';
    if (c.away || (G.Home.inside && g && g.id === id)) return '在小屋的篮子里睡觉';
    if (c.act === 'follow') return c.plan.me ? '跟在你后头' : c.plan.kin ? '排着队跟着走' : '跟着人走，不知道要去哪儿';
    if (c.act === 'counter') return c.plan.floor === 2 ? '趴在客栈柜台上，压着留言簿' : '趴在出餐台上';
    if (c.act === 'nap') return c.plan.perch ? '占了客房的床脚，睡着了' : '在地上睡成一团';
    return { sill: '蹲在窗台上看河', groom: '在舔毛', tail: '在追自己的尾巴', yarn: '在扑毛线球', stairs: '蹲在楼梯口，来一个看一个', hide: '躲在桌子底下', beg: '坐在桌边，盯着客人的鱼', home: '往小屋走，要睡了', door: '在小馆门口等你', oops: '跳上了出餐台' }[c.act] || '到处转悠';
  };

  const mod = {
    /** 动作键：紧挨着一只今天还没摸过的猫。店里等着用人、站在水边抓鱼的时候不抢。 */
    near(p) {
      const s = G.state;
      if (!C.list.length) return null;
      if (C.door && C.door.there && p.floor !== 2 && Math.min(G.dist(p.x, p.y, C.door.x, C.door.y), G.dist(p.x, p.y, C.door.x + BASKET, C.door.y)) < 26) return { kind: 'pet', label: '看看小猫', target: { sp: 'cat', id: 'cat' } };
      if (G.Sim.needed() || (p.floor !== 2 && G.Sim.ring() > 0)) return null;
      let best = null, bestD = 17;
      for (const c of C.list) {
        const a = c.actor, d = G.dist(p.x, p.y, a.x, a.y);
        if (d < bestD && !c.away && (a.floor === 2) === (p.floor === 2) && !C.did(s, c.id, 'pet')) { bestD = d; best = c; }
      }
      return best && { kind: 'pet', label: '摸摸' + C.get(s, best.id).name, target: { sp: 'cat', id: best.id } };
    },
    act: (o) => C.touch(o.id),
    pick(x, y) { const id = C.at(x, y); return !!id && C.touch(id) === 'cat'; },
  };

  // ---------- 每天、每帧 ----------

  /** 名单跟着存档走：新住下的、新收养的补进来。 */
  function roster(s) {
    const all = C.all(s);
    if (C.list.length === all.length && all.every((v, i) => C.list[i].id === v.id)) return;
    C.list = all.map((v) => {
      const old = find(v.id);
      if (old) return old;
      const wild = v.id === 'cat' && G.Events.cat && G.Events.cat.state === 'home' ? G.Events.cat.actor : null;      // 喂熟的那只，还是它
      const at = wild ? null : some(hall()) || G.map.spots.home;
      const c = { id: v.id, actor: wild || G.Actor.create('cat', mid(at.x), mid(at.y)), act: '', plan: null, t: 0, up: 0, hop: null, foot: null, left: false, glad: 0, ball: null, crouch: false, beat: 0, going: 0, there: false, away: false, want: '', spilt: 0 };
      if (c.actor.floor == null) c.actor.floor = 1;
      return c;
    });
    for (const c of C.list) if (!c.plan) { choose(s, c); if (wildAt(c)) { const t = G.Actor.tileOf(c.actor); turn(c, { act: 'groom', floor: 1, x: t.x, y: t.y, t: 4 }); } }
  }
  /** 刚喂熟的那只还蹲在出餐台边上：先在原地坐一会儿。 */
  const wildAt = (c) => c.id === 'cat' && G.Events.cat && c.actor === G.Events.cat.actor && c.actor.floor !== 2 && c.actor.dir === 'up' && c.actor.still < 99;

  /** 存档里写坏的扔掉；老存档里早就住下的，亲密度从 3 接着来。 */
  function mend(s) {
    const cat = s.cat, tame = G.Events.CAT_TAME;
    cat.love = cat.home ? Math.max(tame, love(cat.love)) : 0;
    cat.name = C.clean(cat.name);
    const ok = (k) => k && C.COATS[k.coat] && C.TEMPERS[k.temper] && G.FISH[k.fish], ids = new Set();
    s.cats = (Array.isArray(s.cats) ? s.cats : []).filter((k) => ok(k) && typeof k.id === 'string' && !ids.has(k.id) && ids.add(k.id)).slice(0, C.NEED.length)
      .map((k) => ({ id: k.id, name: C.clean(k.name) || C.COATS[k.coat].names[0], coat: k.coat, temper: k.temper, fish: k.fish, love: love(k.love), day: love(k.day) }));
    cat.kits = (Array.isArray(cat.kits) ? cat.kits : []).filter(ok);
    if (cat.kits.length !== 3 || cat.kits.some((k) => s.cats.some((q) => q.coat === k.coat))) cat.kits = [];
    if (!s.daily.cats || typeof s.daily.cats !== 'object') s.daily.cats = {};
  }

  const onHome = () => { for (const g of G.state ? [C.guest(G.state), C.yard(G.state)] : []) if (g) find(g.id, (c) => { c.away = true; G.Actor.stop(c.actor); c.ball = null; }); };      // 你先到家了：它一转眼已经在篮子里、院子里了
  /** 开局、换了一天，重新摆一遍。 */
  C.init = (s) => {
    G.bus.off('home:enter', onHome);
    G.bus.on('home:enter', onHome);
    if (!G.Sim.extras.includes(mod)) G.Sim.extras.push(mod);
    C.door = null;
    C.list = [];
    mend(s);
    if (!s.cat.home) return;
    roster(s);
    const g = C.guest(s), y = s.clock === G.DAY_START && C.yard(s);
    for (const c of C.list) {
      if ((g && g.id === c.id) || (y && y.id === c.id)) { land(c, G.map.spots.home, 1); c.away = true; continue; }
      for (let i = 0; i < 9 && c.plan.act === 'follow'; i++) choose(s, c);
      const p = c.plan;                                                 // 一开门它们就已经在做了，不用从楼下走上来
      if (p.act === 'follow') continue;
      land(c, p, p.floor);
      if (p.perch) { c.foot = { x: c.actor.x, y: c.actor.y }; c.actor.x = p.perch.x; c.actor.y = p.perch.y; c.up = p.perch.up; }
      c.there = true;
      c.t = G.randRange(2, 10);
      if (p.dir) c.actor.dir = p.dir;
    }
  };

  /** 戴着猫耳朵：附近的猫排成一串跟着老板娘。 */
  function parade(s) {
    const on = s.wear.hat === 'catears' && !G.Wear.covered(s);
    let lead = G.player;
    for (const c of C.list) {
      const mine = c.plan && c.plan.kin;
      if (!on) { if (mine) choose(s, c); continue; }
      if (c.away || c.act === 'door' || c.act === 'oops') continue;
      if (!mine && G.dist(c.actor.x, c.actor.y, G.player.x, G.player.y) > EARS) continue;
      const who = lead;
      if (!mine) turn(c, { act: 'follow', who: () => who, me: true, kin: true, t: Infinity });
      else c.plan.who = () => who;
      lead = c.actor;
    }
  }

  /** 每帧。me 为假：老板娘人在外镇（外海），猫的事都停着。 */
  C.update = (dt, s, me) => {
    if (!s.cat.home) return;
    roster(s);
    if (!me) return;
    if (s.daily.cats.lot === 1) { s.daily.cats.lot = 2; G.Cards.add(s, 1, `${C.all(s)[0].name}叼回来的`); emit('cat:lot', Object.assign({ id: 'cat' }, at('cat'))); }
    visit(s);
    prank(s);
    greet(s);
    parade(s);
    const g = C.guest(s);
    for (const c of C.list) {
      const mine = !!g && g.id === c.id;
      if (c.away) {
        if (mine) continue;
        c.away = false;                                                 // 早上跟着你出门，自己走回客栈
        const t = G.Map.nearestWalkable(G.map, G.map.spots.home.x - 1, G.map.spots.home.y, 3) || G.map.spots.home;
        land(c, t, 1);
        turn(c, (G.Inn.map ? DO.stairs(s, c, 2) || plain('groom', c, 2, 6) : plain('groom', c, 1, 6)) || { act: 'groom', floor: 1, x: t.x, y: t.y, t: 4 });
      } else if (mine && c.act !== 'home' && c.act !== 'door' && !(c.plan && c.plan.kin)) {
        const t = G.map.spots.home;
        turn(c, { act: 'home', floor: 1, x: t.x, y: t.y, t: 0 });
      } else if (!mine && c.act === 'home') choose(s, c);
      live(s, c, dt);
    }
  };
})(globalThis.G = globalThis.G || {});
