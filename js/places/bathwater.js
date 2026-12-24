// 温泉馆里头的规则：水温、草药、温泉蛋、付多少钱、名声、一场来几位、收摊的条子、起名字。晚到的：开了局才下载，没下到以前池子空着，见 places/bath.js。
// 客人和汤倌怎么走动见 places/bathguest.js；半夜的小家伙、帮手泡汤、自己泡见 places/bathnight.js；话在 ui/bathtalk.js，画在 art/bathyard.js。不依赖 DOM。
// 一口池子 { i 第几口, def 见 POOLS, t 水温, v 闸门 -1 凉 … 1 热, herb 撒的哪包药, tint 药色多浓, aim 汤倌兑到几度, key 照着哪几位兑的, hold 还有几秒归她管, by 哪位汤倌照看的, dt 一秒变几度 }
(function (G) {
  'use strict';

  const TILE = G.TILE, B = G.Bath, YARD = B.YARD;
  B.NAMES = ['听雪汤', '打烊汤', '半日闲', '皱皱汤', '阿渔的池子'];
  B.WAITS = [[5, 17], [3, 17], [6, 17], [2, 17]];      // 没轮上的，在门口等

  // 身上怎么了：该撒哪包药、爱多烫的水。话在 ui/bathtalk.js
  B.AILS = {
    foot: { herb: 'mugwort', at: [41, 44] }, cold: { herb: 'ginger', at: [42, 45] }, heart: { herb: 'osmanthus', at: [38, 41] },
    fire: { herb: 'leaf', at: [36, 39] }, head: { herb: 'mint', at: [37, 40] }, weak: { herb: 'root', at: [40, 43] },
  };
  B.HERBS = {
    mugwort: { name: '艾草', use: '腰腿' }, ginger: { name: '老姜', use: '驱寒' }, osmanthus: { name: '桂花', use: '解闷' },
    leaf: { name: '荷叶', use: '去火' }, mint: { name: '薄荷', use: '醒脑' }, root: { name: '当归', use: '补气' },
  };

  // 水：一秒热几度、凉几度；没人管的时候慢慢凉到几度；没人泡的时候停在几度；条子上从几度画到几度
  const HOT = 2.4, COLD = 2.6, COOL = 0.17, DRAFT = 35, REST = 39.5;
  B.LOW = 32; B.HIGH = 48;
  const SCALD = 2.5, BACK = 0.5;                 // 比他爱的烫出几度，就跳起来；凉到只多几度，再下去
  const HOLD = 8;                                // 她碰过的那一口，几秒里归她管，汤倌不插手
  // 舒坦：泡在刚好的水里一秒多几成；差一点（两度以内）、差得远
  const WARM = [0.1, 0.035, 0.012], NEAR = 2;
  const CURE = [1, 0.75, 0.55];                  // 草药第几回才对，治好几成
  const SETTLED = 1.2, STRONG = 0.35;            // 坐下几秒才闻得出来；药色还剩几成，算味道没散
  B.EGG = { soft: 13, hard: 18, cost: 6, room: [0, 1, 2, 2, 3, 3], plain: 0.3 };      // 温泉蛋：放下去几秒到溏心、几秒煮老；一个几文；一篮放几个；没赶上火候的算几成
  const PAY = { base: 0.45, warm: 0.2, cure: 0.25, egg: 0.25, wait: 0.05 }, LATE = 25;      // 付钱：级价的几成；在门口等得太久（秒）的少给一点
  // 一场来几位：看几级，再看名声；下雪天多三成
  const CROWD = [[0, 6, 8, 10, 11, 13], [0, 3, 4, 6, 7, 8]], MORE = [[0, 1, 1, 2, 3], [0, 0, 1, 1, 2]], SNOW = 1.3;
  B.FAME = [
    { at: 0, name: '无名小池' }, { at: 40, name: '有人打听' }, { at: 150, name: '十里飘香' }, { at: 400, name: '隔山都知道' }, { at: 900, name: '天下第一汤' },
  ];
  const SLOW = [1, 1, 0.95, 0.85, 0.75, 0.65];      // 她在池边招呼的时候，钟走多快：池子多，忙得过来

  // ---------- 名声、几位来、钟走多快 ----------

  B.fee = (s) => G.BUILDINGS.bath.fee[B.level(s)];
  /** 门头上的名字；还没起的叫温泉馆。 */
  B.title = (s) => s.bath.name || '温泉馆';
  /** 名声到了第几档（0–4）。 */
  B.tier = (s) => B.FAME.filter((f) => s.bath.fame >= f.at).length - 1;
  const snowing = (B.snowing = (s) => G.Year.sky(s) === '飘雪');
  /** 这一场会来几位。 */
  B.expect = (s, k) => Math.round((CROWD[k][B.level(s)] + (B.level(s) ? MORE[k][B.tier(s)] : 0)) * (snowing(s) ? SNOW : 1));
  B.hands = (s) => G.Residents.count(s, 'bather');
  /** 这个点（像素）在不在院子里；pad 往外放几像素。 */
  B.inside = (x, y, pad = 0) => x > YARD.x * TILE - pad && x < (YARD.x + YARD.w) * TILE + pad && y > YARD.y * TILE - pad && y < (YARD.y + YARD.h) * TILE + 14 + pad;
  /** 老板娘在院子里。人在屋里、在外头都不算。 */
  B.here = (s) => { const p = G.player; return B.level(s) > 0 && !!p && !G.Town.at && !G.Home.inside && p.floor !== 2 && B.inside(p.x, p.y); };
  const DOOR = { x: 4.5 * TILE, y: 15.5 * TILE };      // 进了门头，头泉和竹篱池当中
  B.cross = () => G.Sim.walk(DOOR.x, DOOR.y, null, 6, true);
  /** 见识的箭头：开着汤、池边留着东西，一路走进院子；人已经在里头了是 null；眼下没事是 undefined，去门头看几点开。 */
  B.way = (s) => (B.here(s) ? null : B.session(s) < 0 && !s.bath.left ? undefined : { x: DOOR.x, y: DOOR.y, label: B.title(s), away: true, go: B.cross });
  /** 有人照看：她在，或者请了汤倌。 */
  B.tended = (s) => B.hands(s) > 0 || B.here(s);
  /** 钟走多快。me 为假是老板娘不在家那一遍。 */
  B.slow = (s, me) => {
    if (!me || !B.level(s) || !B.here(s)) return 1;
    return B.bathing ? 0.4 : B.session(s) >= 0 && B.guests.some((g) => g.st !== 'gone') ? SLOW[B.level(s)] : 1;
  };

  // ---------- 水 ----------

  /** 池子跟着级数走；水温、撒过的药都从头来。 */
  B.fill = (s) => {
    const old = B.tubs;
    B.tubs = B.pools(s).map((def, i) => (old[i] && old[i].def === def ? old[i] : { i, def, t: REST, v: 0, herb: '', tint: 0, aim: 0, hold: 0 }));
    B.sel = Math.min(B.sel, Math.max(0, B.tubs.length - 1));
  };
  /** 这一口里泡着的几位；烫得跳出来、在边上等着的也算的是 B.around。 */
  B.inTub = (q) => B.guests.filter((g) => g.tub === q && g.st === 'soak');
  B.around = (q) => B.guests.filter((g) => g.tub === q && (g.st === 'soak' || g.st === 'hot'));
  /** 这一口里几位都合适的那一段 [低, 高]；没人是 null。 */
  B.band = (q) => { const list = B.around(q); return list.length ? [Math.max(...list.map((g) => g.lo)), Math.min(...list.map((g) => g.hi))] : null; };
  /** 里头是哪几位；换了人，汤倌要重新兑一回水。 */
  B.who = (q) => B.around(q).map((g) => g.id).join();
  function flow(q, dt, s) {
    const used = B.inTub(q).length > 0, was = q.t;
    if (q.hold > 0) q.hold -= dt;
    if (q.aim && q !== B.bathing && q.key !== B.who(q)) q.aim = 0;        // 照着上一拨人兑的，不算数了
    if (q.tint > 0.3) q.tint = Math.max(0.3, q.tint - dt * 0.03);
    if (q.v) q.t += q.v * (q.v > 0 ? HOT : COLD) * dt;
    else if (q.aim && q.hold <= 0) q.t += G.clamp(q.aim - q.t, -COLD * 0.7 * dt, HOT * 0.7 * dt);
    else { const to = used ? DRAFT : REST; q.t += G.clamp(to - q.t, -(COOL + (snowing(s) ? 0.05 : 0)) * dt, COOL * dt); }
    q.t = G.clamp(q.t, B.LOW - 1, B.HIGH);
    q.dt = dt > 0 ? (q.t - was) / dt : 0;
  }
  B.flow = (dt, s) => { for (const q of B.tubs) flow(q, dt, s); };

  // ---------- 一位客人舒坦不舒坦 ----------

  /** 泡在水里的一步：水合不合适、泡透了没有。返回这会儿的水：1 正好、0 差一点、-1 差得远。 */
  B.soak = (g, q, dt) => {
    const off = q.t < g.lo ? g.lo - q.t : q.t > g.hi ? q.t - g.hi : 0, fit = off <= 0 ? 0 : off <= NEAR ? 1 : 2, was = g.warm;
    g.warm = Math.min(1, g.warm + WARM[fit] * dt);
    if (was < 1 && g.warm >= 1) bloom(g, 'water');
    return 1 - fit;
  };
  const bloom = (B.bloom = (g, by, still) => { g.flowers++; G.bus.emit('bath:bloom', { guest: g, by, still: !!still, x: g.actor.x, y: g.actor.y }); });
  B.scalds = (g, q) => q.t > g.hi + SCALD;
  B.cooled = (g, q) => q.t <= g.hi + BACK;

  /** 往这一口里撒一包药。治好了谁、谁说不对味。 */
  B.dose = (q, id) => {
    if (!B.HERBS[id]) return null;
    q.herb = id; q.tint = 1;
    const list = B.inTub(q).filter((g) => !g.cure), right = list.filter((g) => B.AILS[g.ail].herb === id);
    for (const g of right) { g.cure = CURE[Math.min(g.tries, CURE.length - 1)]; bloom(g, 'herb'); }
    if (!right.length) for (const g of list) g.tries++;            // 同池的有人用得上，就不算撒错
    const e = { tub: q, herb: id, right, wrong: right.length ? [] : list, x: (q.def.x + q.def.w / 2) * TILE, y: (q.def.y + q.def.h / 2) * TILE };
    G.bus.emit('bath:herb', e);
    return e;
  };

  /** 池里的药味还没散，刚坐稳的这位正好对症：不用再撒，也算治好。 */
  B.lucky = (g, q) => { if (!g.cure && g.soaked >= SETTLED && q.tint > STRONG && B.AILS[g.ail].herb === q.herb) { g.cure = 1; bloom(g, 'herb', true); } };

  /** 他这一趟给多少钱。 */
  B.price = (s, g) => Math.round(B.fee(s) * (PAY.base + PAY.warm * g.warm + PAY.cure * g.cure + PAY.egg * g.egg - (g.waited > LATE ? PAY.wait : 0)));

  // ---------- 她亲手来 ----------

  /** 拖闸门：v 从 -1（凉）到 1（热），松手是 0。手上那一口归她管一会儿，汤倌不来抢。 */
  B.valve = (v) => { const q = B.tubs[B.sel]; if (!q) return; for (const o of B.tubs) o.v = 0; q.v = G.clamp(v, -1, 1); q.hold = HOLD; q.aim = 0; };
  /** 她撒一包药，落进 q 那一口（不说就是手上这一口）。 */
  B.throwHerb = (id, q = B.tubs[B.sel]) => { if (!q) return null; q.hold = HOLD; return B.dose(q, id); };

  // ---------- 账 ----------

  /** 起来了：付钱，记到这一场的条子上。 */
  B.take = (s, g, k) => {
    const coins = B.price(s, g), b = s.bath, day = s.daily.bath.got[k], was = B.tier(s);
    G.addCoins(s, coins, true);
    day.n++; day.coins += coins;
    if (g.flowers >= 2) day.ok++;
    if (!day.say || g.flowers > day.best) { day.best = g.flowers; day.say = [g.who || g.ail, g.seed % 997, g.town || '']; }
    b.guests++; b.fame += g.flowers;
    if (g.flowers >= 3) b.three++;
    if (g.room >= 0 && g.flowers >= 2 && s.inn.rooms[g.room]) s.inn.rooms[g.room].soak = 1;      // 住店的，明早多给一点
    G.bus.emit('bath:pay', { guest: g, coins, flowers: g.flowers, x: g.actor.x, y: g.actor.y });
    if (B.tier(s) > was) G.bus.emit('bath:fame', { tier: B.tier(s), name: B.FAME[B.tier(s)].name });
    return coins;
  };
  /** 几级手艺的汤倌：药一回拿对几成，蛋捞得好几成。 */
  B.knack = (lv) => ({ right: 0.55 + 0.1 * (lv - 1), egg: 0.1 + 0.12 * (lv - 1) });
  /** 汤倌招呼一位，平均下来是级价的几成；手艺取几位的平均。 */
  B.mean = (s) => {
    const r = s.residents.filter((q) => q.job === 'bather'), k = B.knack(r.length ? r.reduce((n, q) => n + G.Residents.skill(q), 0) / r.length : 1), miss = 1 - k.right;
    return PAY.base + PAY.warm + PAY.cure * (k.right + miss * k.right * CURE[1] + miss * miss * 0.9 * CURE[2]) + PAY.egg * k.egg;
  };
  /** 收摊：条子发出来，也留一份。 */
  B.close = (s, k) => {
    const day = s.daily.bath.got[k];
    if (!day.n || day.shut) return;
    day.shut = 1;
    s.bath.slip.unshift({ day: s.day, k, n: day.n, ok: day.ok, coins: day.coins, say: day.say });
    s.bath.slip.length = Math.min(B.SLIPS, s.bath.slip.length);
    G.bus.emit('bath:slip', Object.assign({ k }, day));
  };

  // ---------- 起名字 ----------

  /** 门头挂上去。头一回起名字，就是开张。空的不算，返回 false。 */
  B.rename = (s, text) => {
    const name = B.tidy(text);
    if (!name) return false;
    const first = !s.bath.day;
    s.bath.name = name;
    if (first) s.bath.day = s.day;
    G.bus.emit('bath:name', { name, first });
    return true;
  };
})(globalThis.G = globalThis.G || {});
