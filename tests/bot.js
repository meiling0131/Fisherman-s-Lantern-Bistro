'use strict';
// 一个会玩这个游戏的脚本机器人：只通过界面用得到的那些接口操作（点地图、下锅、开工、买东西、派岗位）。
// 冒烟测试用它跑完整的若干天；也用来估数值（见 smoke.test.js）。
// 它反应慢、手不准，像个普通玩家：默认每 0.45 秒才动一下，点鱼有 ±3 像素的偏差。
// createBot({ react, jitter, skill }) 可以调得更笨，用来估“手生的玩家”玩不玩得下去。
// skill 是掌勺的水平：每一锅有多大机会完美（其余一半不错、一半糊了点）。
// walk 是点了单子得走到灶台跟前才下锅（默认随手就下）；bag 是出门补料，攒够这么多条鱼才算完。两样都给，更像真人。
// solo 是从不雇人；jobs 是雇人的先后；plan 是想盖的先后；book: false 是从不接订桌的条子。
// farm: true 是开了地以后也种地（见 farmbot.js），到了数还请农人。
// days: true 是把当天的新鲜事也做了（见 daybot.js），故事从第 1 天早上算起，和真玩一样。
const { G } = require('./helpers');
const { createDays } = require('./daybot');
const { createFarmer } = require('./farmbot');

const T = 16;
const cx = (t) => t * T + 8;

// 想要的建筑顺序：给排在最前面、还差钱的那处攒着，攒够以外的富余才去盖后面的；几处能同时盖就同时盖
const PLAN = [
  ['workshop', 1], ['restaurant', 2], ['stove', 2], ['house1', 1], ['storage', 1], ['workshop', 2],
  ['restaurant', 3], ['garden', 1], ['house2', 1], ['stove', 3], ['yard', 1], ['house1', 2], ['storage', 2], ['workshop', 3],
  ['restaurant', 4], ['house3', 1], ['pier', 1], ['stove', 4], ['storage2', 1], ['house2', 2], ['pier', 2], ['house4', 1], ['yard', 2],
  ['restaurant', 5], ['stove', 5], ['workshop', 4], ['storage', 3], ['storage2', 2], ['yard', 3], ['restaurant', 6], ['storage3', 1],
  ['house5', 1], ['garden', 4], ['bath', 1], ['house3', 2], ['storage2', 3], ['bath', 2], ['house6', 1], ['garden', 5], ['house4', 2], ['storage3', 2], ['bath', 3], ['house5', 2], ['storage', 4], ['garden', 6], ['house6', 2],
];
// 人手照这个先后排；日子没到、位子满了的先跳过，到了日子再从排在后头的人里匀出来
const JOB_ORDER = ['waiter', 'chef', 'fisher', 'laborer', 'waiter', 'builder', 'fisher', 'laborer', 'waiter', 'fisher', 'laborer', 'builder', 'bather', 'bather', 'bather'];
const HANDS = JOB_ORDER.slice(0, 6).concat('farmer', JOB_ORDER.slice(6, 12), 'bather', 'farmer', 'bather', 'farmer', 'bather');      // 种地的，工匠后头请一位农人，人多了再添

function createBot(opts) {
  const o = opts || {};
  const REACT = o.react || 0.45;       // 多久动一下（秒）
  const JITTER = o.jitter == null ? 6 : o.jitter;   // 点鱼的落点误差（像素，直径）
  const SKILL = o.skill == null ? 0.45 : o.skill;
  const WALK = !!o.walk, BAG = o.bag || 1, SOLO = !!o.solo, JOBS = o.jobs || (o.farm ? HANDS : JOB_ORDER), BOOK = o.book !== false, WISH = o.plan || PLAN;
  const bot = { days: [], lowest: Infinity, idle: 0, sea: 0, woks: 0, fights: 0, glows: 0, hauls: 0, crates: 0, books: { done: 0, miss: 0 } };
  let cool = 0;
  let out = false;                     // 料用完了，正在外面补；没攒够 bag 条不算完
  let seen = [];                       // 拉锯时，眼睛看到的是一小会儿之前的样子

  const s = () => G.state;
  const p = () => G.player;
  const days = o.days ? createDays({ wok: (id, n) => wok(id, n) }) : null;
  const farm = o.farm ? createFarmer() : null;

  /** 接下来想盖哪些，照 PLAN 的先后；正在盖的、日子没到的跳过。 */
  function goals() {
    const st = s(), out = [];
    for (const [id, lv] of WISH) {
      if ((st.buildings[id] || 0) >= lv || out.includes(id) || G.Building.site(st, id)) continue;
      if (!G.Gate.why(st, id, (st.buildings[id] || 0) + 1)) out.push(id);
    }
    return out;
  }
  const MONEY = ['coins', 'wood', 'stone'], DEAR = 0.3;      // 外村调来的木石，最多肯多花造价的几成
  /** 开工：排在前头的先盖；差钱差料的那处先把钱留出来，剩下的富余够了才动后面的。 */
  function build() {
    const st = s();
    let keep = 0;                                    // 给前头差钱的那几处留着的金币
    for (const id of goals()) {
      if (st.sites.length >= G.Building.crews(st)) return;
      const can = G.Building.canUpgrade(st, id), cost = G.Building.nextCost(st, id);
      if (can.ok) {
        if (st.coins - keep >= cost.coins && G.Building.start(st, id)) continue;
        keep += cost.coins;
        continue;
      }
      if (!can.reasons.every((r) => MONEY.includes(r.code))) continue;       // 差的是客人、小馆级数：钱帮不上，先看后面的
      // 只差木头石头、手头又宽裕时，去货郎那里补
      if (!keep && can.reasons.every((r) => r.code !== 'coins')) {
        for (const item of ['wood', 'stone']) {
          const lack = cost[item] - st[item];
          if (lack <= 0) continue;
          const B = G.Building, spare = st.coins - cost.coins - G.Residents.wageBill(st) - 30;
          if (B.cart(st, item) && B.shopCost(st, item, lack) > Math.min(spare, cost.coins * DEAR)) continue;      // 平价的卖完了：调来的太贵就算了
          const n = Math.min(lack, Math.floor(spare / B.price(st, item)));
          if (n > 0) B.shopBuy(st, item, n);
        }
      }
      keep += cost.coins;
    }
  }

  /** 锦囊和签：摆出来就选，偏爱当下用得上的。 */
  const LIKE = ['tray', 'swift', 'menu', 'double', 'ember', 'hands', 'friends', 'oil', 'longlamp', 'tea', 'fresh', 'wish'];
  function draw() {
    const st = s();
    while (G.Perks.pending(st)) {
      const cards = G.Perks.offer(st);
      G.Perks.choose(st, LIKE.find((id) => cards.includes(id)) || cards[0]);
    }
    if (st.lots) G.Cards.choose(st, G.pick(G.Cards.offer(st)));
    const notes = G.Booking.offer(st), worth = (q) => q.coins + q.wood * G.SHOP.wood + q.stone * G.SHOP.stone;
    if (notes.length) G.Booking.choose(st, BOOK ? (worth(notes[0]) >= worth(notes[1]) ? 0 : 1) : -1);
    // 拿手菜的路子：头一道选大锅，不愁卖以后都选精做
    for (let id = G.Craft.pending(st); id; id = G.Craft.pending(st)) G.Craft.choose(st, id, Object.keys(st.forte).length ? 'fine' : 'big');
  }

  /** 试菜：每天早上手头有富余的食材就试一次。 */
  function taste() {
    const st = s();
    if (!G.Lab.open(st) || !G.Lab.left(st)) return;
    const have = Object.keys(G.ITEMS).filter((it) => st.inv[it] > 1);
    const fish = have.filter((it) => G.ITEMS[it].kind === 'fish'), side = have.filter((it) => G.ITEMS[it].kind === 'side');
    for (const f of fish) for (const x of side) if (!G.Lab.tried(st, [f, x])) { G.Lab.test(st, [f, x]); return; }
  }

  function manage() {
    const st = s();
    while (G.Quests.claim(st)) { /* 一口气领完 */ }
    draw();
    build();
    // 配菜：有鱼等着用才买
    const need = (item, fishIds, max) => {
      const fish = fishIds.reduce((n, f) => n + (st.inv[f] || 0), 0);
      const want = Math.min(max, fish) - (st.inv[item] || 0);
      if (want > 0 && st.coins > 60 + want * G.SHOP[item]) G.Building.shopBuy(st, item, want);
    };
    const lack = G.Booking.lack(st), book = G.Booking.reserve(st);
    if (G.SHOP[lack] && st.coins > 40 + book[lack] * G.SHOP[lack]) G.Building.shopBuy(st, lack, book[lack] - (st.inv[lack] || 0));
    const tier = G.stoveDef(st).tier;
    if (Object.keys(st.known).length) { need('rice', ['shrimp', 'clam', 'crab'], 6); need('veg', ['crucian'], 4); }
    if (tier >= 2) need('spice', ['carp', 'crab', 'squid', 'lobster', 'trout'], 8);
    if (tier >= 3) { need('veg', ['bass', 'catfish', 'lobster', 'trout'], 8); need('rice', ['bream', 'tuna'], 8); }
    // 今天的节气菜：货郎摊上的料买够卖一天的
    const term = G.Terms.now(st), sets = 6 + 4 * st.buildings.restaurant;
    if (term) for (const [it, k] of Object.entries(G.RECIPES[term].needs)) {
      const want = sets * k - (st.inv[it] || 0);
      if (G.SHOP[it] && want > 0 && st.coins > 60 + want * G.SHOP[it]) G.Building.shopBuy(st, it, want);
    }
    if (!SOLO) staff();
  }
  /** 排班：这会儿请得到的岗位照 JOBS 的先后排满；多出来的人换到还缺的岗上。付得起工资才添人。 */
  function staff() {
    const st = s(), n = {}, want = [], spare = [];
    for (const job of JOBS) {
      const k = (n[job] || 0) + 1, needs = G.JOBS[job].needs;
      if (want.length >= st.residents.length) break;
      if ((needs && !G.Residents.known(st, job)) || k > G.Residents.max(st, job) || G.Gate.why(st, job, k)) continue;
      n[job] = k;
      want.push(job);
    }
    for (const r of st.residents) {
      const i = r.job ? want.indexOf(r.job) : -1;
      if (i >= 0) want.splice(i, 1); else spare.push(r);
    }
    for (const r of spare) {
      if (!want.length || (!r.job && st.coins < G.Residents.wageBill(st) + 80)) return;
      if (G.Residents.assign(st, r.id, want[0])) want.shift();
    }
  }
  const has = (job) => G.Residents.count(s(), job) > 0;

  /** 掌勺一锅，按单子来的默认份数，n 是指定做几份。玩一局小游戏的工夫里世界是停着的。 */
  function wok(id, n) {
    const r = G.random();
    if (!G.Cooking.wok(s(), id, n || G.Orders.batch(s(), id).n, r < SKILL ? 2 : r < (1 + SKILL) / 2 ? 1 : 0)) return false;
    bot.woks++;
    return true;
  }
  for (const k of ['done', 'miss']) G.bus.on('book:' + k, () => { bot.books[k]++; });
  // 走到灶台，小窗自己打开：接着就做
  if (WALK) G.bus.on('ui:open', (e) => { if (e.panel === 'wok') wok(e.id); });

  /** 看店：先端做好的，再照单做，都没有就看看料够不够。返回 false 表示店里这会儿用不着人。 */
  function mind() {
    const st = s(), it = p().intent;
    if (p().serve) return true;
    const step = G.Sim.next();
    if (step && step.kind === 'serve') { G.Sim.navigate(step); return true; }
    if (step) {
      if (!WALK) while (G.Sim.next() && G.Sim.next().kind === 'cook' && wok(G.Sim.next().id)) { /* 一口气做完 */ }
      else if (!(it && it.type === 'use' && it.obj.act === 'stove')) G.Sim.navigate(step);
      return true;
    }
    const low = G.Sim.restock();
    if (low) out = true;
    if (G.fishCount(st) >= Math.max(BAG, G.tableCount(st))) out = false;
    if (out) return haul() || fish();
    return false;
  }

  const BEACH = { x: 19, y: 29 };
  function fish() {
    const st = s(), tool = G.tool(st), run = G.Events.run;
    if (!run && !G.Days.racing() && G.fishCount(st) >= G.fishCap(st)) return false;      // 比抓鱼的时候，满了也装得下
    // 有码头和鱼叉以后，下午去码头叉海鱼；鱼汛来了往鱼多的地方跑
    const pier = G.map.spots.fisherPier;
    const sea = !run && !!pier && !tool.hand && st.clock >= 13.9 && st.clock < 16.6;
    // 订桌缺的是海里的，专门跑一趟海边
    const lack = G.Booking.lack(st), trip = !run && !!lack && !!G.FISH[lack] && !G.FISH[lack].zones.some((z) => z.startsWith('river')) && G.Fishing.nearest(p().x, p().y, Infinity, (f) => f.sp === lack && !G.Fishing.hidden(f));
    const base = trip ? (G.FISH[lack].zones.includes('sea_deep') && pier) || BEACH : sea ? pier : run && run.kind === 'sea' ? BEACH : G.map.spots.fisherRiver[1];
    if (G.dist(p().x, p().y, cx(base.x), cx(base.y)) > 7 * T) {
      if (!p().moving) G.Sim.tap(cx(base.x), cx(base.y));
      return true;
    }
    if (sea) bot.sea += REACT;
    const usable = (f) => !f.out && !G.Fishing.hidden(f) && (tool.hand ? f.def.hand > 0 : f.def.tier <= tool.tier);
    let best = null, bd = Infinity;
    for (const f of G.fish) {
      if (!usable(f)) continue;
      const d = G.dist(f.x, f.y, p().x, p().y), far = f.sp === lack ? d / 3 : d;      // 订桌缺的鱼，远一点也去抓
      if (far < bd && d < 9 * T) { bd = far; best = f; }
    }
    if (!best) {
      if (!p().moving) G.Sim.tap(cx(base.x), cx(base.y));
      return true;
    }
    G.Sim.tap(best.x + (G.random() - 0.5) * JITTER, best.y + (G.random() - 0.5) * JITTER);
    return true;
  }

  /** 收鱼笼：料用完了，有几条就去；手上还有料，攒了大半笼才去。 */
  function haul() {
    const st = s(), n = G.Trap.count(st);
    if (n < (G.Orders.meals(st) ? 8 : 1) || G.fishCap(st) - G.fishCount(st) < Math.min(n, 5)) return false;
    if (p().intent && p().intent.type === 'use') return true;
    if (G.Sim.visit(G.map.objects.find((x) => x.act === 'trap')) !== 'use') return false;
    bot.hauls++;
    return true;
  }

  /** 货船要的货，哪箱齐了就送过去。 */
  function ship() {
    const st = s(), ready = [0, 1, 2].filter((i) => G.Boat.ready(st, i));
    if (!ready.length) return false;
    const o = G.map.objects.find((x) => x.kind === 'boat'), t = G.Actor.tileOf(p());
    if (o.stands.some((q) => q.x === t.x && q.y === t.y)) {
      for (const i of ready) if (G.Boat.deliver(st, i)) bot.crates++;
      return true;
    }
    if (p().intent && p().intent.type === 'use') return true;
    return G.Sim.visit(o) === 'use';
  }

  /** 菜熟了、又没有杂工，就自己去收。 */
  function harvest() {
    const st = s();
    if (!(st.buildings.garden > 0) || !st.garden.ripe || has('laborer')) return false;
    if (p().intent && p().intent.type === 'use') return true;
    const g = G.map.plots.garden;
    return G.Sim.tap(cx(g.x + 1), cx(g.y + 1)) === 'use';
  }

  /** 眼下能同时盖的那几处还缺木头或石头，就去采：排在前头的先凑。更后面的不急，别耽误抓鱼。 */
  function gather() {
    const st = s();
    if (p().intent && p().intent.type === 'gather') return true;
    const lack = goals().slice(0, G.Building.crews(st)).map((id) => G.Building.nextCost(st, id)).find((c) => c && (st.wood < c.wood || st.stone < c.stone));
    if (!lack) return false;
    const kind = st.wood < lack.wood ? 'tree' : 'rock';
    let best = null, bd = Infinity;
    for (const ob of G.map.objects) {
      if (ob.act !== kind || ob.depleted) continue;
      const d = G.dist(cx(ob.x), cx(ob.y), p().x, p().y);
      if (d < bd) { bd = d; best = ob; }
    }
    if (!best) return false;
    return G.Sim.tap(cx(best.x), cx(best.y)) === 'use';
  }

  /** 桌上的信、墙上的心愿单：看过就回信、收好。 */
  function read() {
    const st = s();
    while (G.Tale.mail(st)) G.Tale.read(st, G.randInt(0, 1));
    if (G.Year.nth(st) >= 2) st.flags.hopes = true;
  }
  /** 他回来那晚：跟着指引去接人、做汤、端上桌。 */
  function tonight() {
    const step = G.Sim.guide();
    if (!step || p().serve || (p().intent && p().intent.type === 'use')) return;
    if (step.kind === 'cook' && !WALK) wok(step.id); else G.Sim.navigate(step);
  }

  function act() {
    const st = s();
    const h = st.clock;
    manage();
    if (G.Home.inside) { read(); return G.Home.leave(); }        // 早上在屋里醒来：该看的看、该抽的抽，出门
    if (G.Tale.night) return tonight();
    // 馋猫来了：有鱼就喂，没鱼就赶
    if (G.Events.catWild() && G.Events.cat.state === 'wait' && !G.Events.feed(st)) G.Events.shoo(st);
    if (h < 7 && st.day > 1) taste();
    // 午市、晚市到点自己开门、自己收牌，不用管；只有第 1 天早上的试菜要自己挂牌，跟着任务走，抓够三条就开。别的时候去备料、砍树
    const trial = G.Hours.trial(st) && st.stats.caughtToday >= 3, meal = G.Hours.now(st), next = G.Hours.next(st);
    const business = trial || (!!meal && !G.Hours.off(st, meal.key)), over = !meal && next.day > st.day;
    const inside = G.customers.some((c) => c.state !== 'leave');
    if (trial && !st.open && G.Orders.meals(st)) {
      if (!WALK || G.Hours.canServe(st)) G.Restaurant.setOpen(st, true);
      else if (G.Sim.door()) return;
    }
    if (business && st.glow >= 100 && G.Orders.meals(st) >= 6 && G.Sim.light()) bot.glows++;
    // 鱼汛难得，店里没人就去抓
    if (G.Events.run && !p().serve && !inside && !G.Sim.dayOver) { fish(); return; }      // 半夜抽到鱼信，汛还没过天就亮了

    if ((st.open || inside) && mind()) return;
    // 服务员、厨师都雇了，才不用自己守着店；缺一样就在出餐台旁边等着
    if ((st.open || inside) && !(has('waiter') && has('chef'))) {
      const q = G.map.restaurant.pickup[0], t = G.Actor.tileOf(p());
      if (!p().moving && (t.x !== q.x || t.y !== q.y)) G.Sim.tap(cx(q.x), cx(q.y));
      bot.idle += REACT;
      return;
    }
    // 不营业、店里也没人，先把地里的活干了：早上起来、午市收了、晚市收了各去一趟
    if (farm && !st.open && !inside && !(next.day === st.day && next.left < 1) && farm.step()) return;
    if (over && !inside) {
      const before = Object.assign({}, st.buildings);
      const sum = G.Sim.sleep() || G.Sim.summary;      // 拖过半夜，那一天已经自己结了
      if (!sum) return;                                // 他今晚到，先别睡
      bot.days.push(Object.assign({
        level: before.restaurant, quest: st.quest.index, residents: st.residents.length,
        hired: st.residents.filter((r) => r.job).length, wood: st.wood, stone: st.stone,
        fish: G.fishCount(st), buildings: Object.assign({}, st.buildings),
      }, sum));
      G.Sim.nextDay();
      return;
    }
    if (over) return;
    // 饭点前两个钟头，先把料备够
    if (next.day === st.day && next.left < 2 && G.Orders.meals(st) < 2 * G.tableCount(st)) { if (haul() || fish()) return; }
    if (!business && G.FISH[G.Booking.lack(st)] && fish()) return;       // 接了订桌的，先把缺的鱼抓够
    if (!business && ship()) return;
    if (haul()) return;
    if (harvest()) return;
    if (gather()) return;
    if (fish()) return;
    bot.idle += REACT;
  }

  /** 拉大鱼：看它发力就松手，反应慢 0.3 秒。 */
  function tug(dt) {
    seen.push(G.Fight.cur.phase);
    G.Fight.hold = seen[Math.max(0, seen.length - 1 - Math.round(0.3 / dt))] !== 'surge';
  }

  bot.step = (dt) => {
    if (G.Fight.cur) { tug(dt); G.Sim.update(dt); if (!G.Fight.cur) bot.fights++; return; }
    seen = [];
    if (days && !s().tale.from) G.Tale.begin(s(), () => {});
    G.Sim.update(dt);
    const st = s(), off = days && days.step(dt);
    bot.lowest = Math.min(bot.lowest, st.coins);
    cool -= dt;
    if (cool > 0 || off) return;
    cool = REACT;
    if (days && days.fishing && fish()) return;      // 新鲜事要用鱼，或者正比着抓鱼
    act();
  };

  /** 从当前状态一直玩到第 n 天结束。 */
  bot.play = (untilDay) => {
    const dt = 0.05;
    let clock = -1, stuck = 0;
    while (G.state.day <= untilDay) {
      bot.step(dt);
      stuck = G.state.clock === clock ? stuck + 1 : 0;
      clock = G.state.clock;
      if (stuck > 5000) throw new Error(`第 ${G.state.day} 天 ${clock.toFixed(1)} 点卡住了`);
    }
    return bot;
  };
  return bot;
}

module.exports = { createBot, PLAN };
