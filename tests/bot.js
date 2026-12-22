'use strict';
// 一个会玩这个游戏的脚本机器人：只通过界面用得到的那些接口操作（点地图、下锅、开工、买东西、派岗位）。
// 冒烟测试用它跑完整的若干天；也用来估数值（见 smoke.test.js）。
// 它反应慢、手不准，像个普通玩家：默认每 0.45 秒才动一下，点鱼有 ±3 像素的偏差。
// createBot({ react, jitter, skill }) 可以调得更笨，用来估“手生的玩家”玩不玩得下去。
// skill 是掌勺的水平：每一锅有多大机会完美（其余一半不错、一半糊了点）。
// walk 是得走到灶台跟前才下锅（默认随手就下）；bag 是攒够这么多条鱼才往回走。两样都给，更像真人。
// look 是只看出餐台上的现货，不数灶上在煮的；solo 是从不雇人；jobs 是雇人的先后。
const { G } = require('./helpers');

const T = 16;
const cx = (t) => t * T + 8;

// 想要的建筑顺序：一次只盯着一个目标攒钱攒料
const PLAN = [
  ['workshop', 1], ['restaurant', 2], ['stove', 2], ['house1', 1], ['storage', 1], ['workshop', 2],
  ['restaurant', 3], ['garden', 1], ['house2', 1], ['stove', 3], ['house1', 2], ['storage', 2], ['workshop', 3],
  ['restaurant', 4], ['house3', 1], ['pier', 1], ['stove', 4], ['house2', 2], ['pier', 2], ['house4', 1],
  ['restaurant', 5], ['stove', 5], ['workshop', 4], ['storage', 3], ['restaurant', 6],
];
// 第 n 个雇的人干什么
const JOB_ORDER = ['waiter', 'chef', 'fisher', 'laborer', 'fisher', 'laborer', 'waiter', 'fisher', 'laborer', 'waiter'];

function createBot(opts) {
  const o = opts || {};
  const REACT = o.react || 0.45;       // 多久动一下（秒）
  const JITTER = o.jitter == null ? 6 : o.jitter;   // 点鱼的落点误差（像素，直径）
  const SKILL = o.skill == null ? 0.45 : o.skill;
  const WALK = !!o.walk, BAG = o.bag || 0, LOOK = !!o.look, SOLO = !!o.solo, JOBS = o.jobs || JOB_ORDER;
  const bot = { days: [], lowest: Infinity, idle: 0, sea: 0, woks: 0, fights: 0, glows: 0, wishes: 0, hauls: 0, crates: 0 };
  let cool = 0;
  let out = false;                     // 正在外面备货，没攒够一篓不回来
  let seen = [];                       // 拉锯时，眼睛看到的是一小会儿之前的样子

  const s = () => G.state;
  const p = () => G.player;

  function goal() {
    for (const [id, lv] of PLAN) if ((s().buildings[id] || 0) < lv) return id;
    return null;
  }

  /** 锦囊和签：摆出来就选，偏爱当下用得上的。 */
  const LIKE = ['tray', 'swift', 'menu', 'double', 'ember', 'hands', 'friends', 'oil', 'longlamp', 'tea', 'fresh', 'wish'];
  function draw() {
    const st = s();
    while (G.Perks.pending(st)) {
      const cards = G.Perks.offer(st);
      G.Perks.choose(st, LIKE.find((id) => cards.includes(id)) || cards[0]);
    }
    const today = G.Cards.offer(st);
    if (today.length) G.Cards.choose(st, G.pick(today));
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
    const id = goal();
    if (id && !st.construction) {
      const can = G.Building.canUpgrade(st, id);
      if (can.ok) G.Building.start(st, id);
      else {
        // 只差木头石头、手头又宽裕时，去货郎那里补
        const cost = G.Building.nextCost(st, id);
        const only = can.reasons.every((r) => r.code === 'wood' || r.code === 'stone');
        if (only && cost) {
          for (const item of ['wood', 'stone']) {
            const lack = cost[item] - st[item];
            if (lack <= 0) continue;
            const spare = st.coins - cost.coins - G.Residents.wageBill(st) - 30;
            const n = Math.min(lack, Math.floor(spare / G.SHOP[item]));
            if (n > 0) G.Building.shopBuy(st, item, n);
          }
        }
      }
    }
    // 配菜：有鱼等着用才买
    const need = (item, fishIds, max) => {
      const fish = fishIds.reduce((n, f) => n + (st.inv[f] || 0), 0);
      const want = Math.min(max, fish) - (st.inv[item] || 0);
      if (want > 0 && st.coins > 60 + want * G.SHOP[item]) G.Building.shopBuy(st, item, want);
    };
    const tier = G.stoveDef(st).tier;
    if (Object.keys(st.known).length) { need('rice', ['shrimp', 'clam', 'crab'], 6); need('veg', ['crucian'], 4); }
    if (tier >= 2) need('spice', ['carp', 'crab', 'squid', 'lobster', 'trout'], 8);
    if (tier >= 3) { need('veg', ['bass', 'catfish', 'lobster', 'trout'], 8); need('rice', ['bream', 'tuna'], 8); }
    // 派活：付得起工资才雇
    if (!SOLO) for (const r of st.residents.filter((x) => !x.job)) {
      if (st.coins < G.Residents.wageBill(st) + 80) break;
      const hired = st.residents.filter((x) => x.job).length;
      for (let k = 0; k < JOBS.length; k++) {
        if (G.Residents.assign(st, r.id, JOBS[(hired + k) % JOBS.length])) break;
      }
    }
  }
  const has = (job) => G.Residents.count(s(), job) > 0;

  const atStove = () => { const t = G.Actor.tileOf(p()), q = G.map.restaurant.stoveStand; return Math.max(Math.abs(t.x - q.x), Math.abs(t.y - q.y)) <= 1; };
  function wok(id) {
    const r = G.random();
    G.Cooking.wok(s(), id, 99, r < SKILL ? 2 : r < (1 + SKILL) / 2 ? 1 : 0);
    bot.woks++;
  }
  /** 亲手掌勺：台上菜少就先煮大锅，够卖了再从贵的做起，每道备够就换下一道。有了老汤锅，汤归它煮，只管做贵的。玩一局小游戏的工夫里世界是停着的。 */
  const wished = () => G.customers.find((c) => c.wish && c.state === 'wait' && !c.order);
  function cook() {
    const st = s();
    if (WALK && !atStove()) return;
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(st, id))
      .sort((a, b) => G.Feast.hot(st, b) - G.Feast.hot(st, a) || G.RECIPES[b].price - G.RECIPES[a].price);      // 鱼宴当天先做主题菜
    const w = wished();
    const enough = 3 + 2 * G.tableCount(st);
    if (w) while (G.Cooking.wokMax(st, w.wish) > 0 && !st.dishes[w.wish]) wok(w.wish);
    if (st.pot.got) for (const id of ids) while (id !== G.Pot.DISH && G.Cooking.wokMax(st, id) > 0 && good() < enough) wok(id);
    while (G.Cooking.wokMax(st, G.Pot.DISH) > 0 && stock() < enough) wok(G.Pot.DISH);
    for (const id of ids) while (G.Cooking.wokMax(st, id) > 0 && stock() < enough * 2) wok(id);
  }

  const stock = () => Object.keys(s().dishes).reduce((n, id) => n + s().dishes[id], 0) + G.Cooking.pending(s());
  /** 正经菜还有几份：有了老汤锅，汤不算数。 */
  const good = () => stock() - (s().pot.got ? s().dishes[G.Pot.DISH] || 0 : 0) - (LOOK ? G.Cooking.pending(s()) : 0);
  const cookable = () => G.RECIPE_ORDER.some((id) => G.Cooking.wokMax(s(), id) > 0);

  function serve() {
    if (p().serve) return true;
    const c = G.Restaurant.waiting()[0];
    if (!c) return false;
    return G.Sim.tap(c.actor.x, c.actor.y - 8) === 'serve';
  }

  const BEACH = { x: 19, y: 29 };
  /** only：只抓这一种（点名的菜缺的那样）。 */
  function fish(only) {
    const st = s(), tool = G.tool(st), run = G.Events.run;
    if (!run && G.fishCount(st) >= G.fishCap(st)) return false;
    // 有码头和鱼叉以后，下午去码头叉海鱼；鱼汛来了往鱼多的地方跑
    const pier = G.map.spots.fisherPier;
    const sea = !run && !!pier && !tool.hand && st.clock >= 13.9 && st.clock < 16.6;
    const shore = only && !G.FISH[only].zones[0].startsWith('river');
    const base = sea && !only ? pier : shore || (run && run.kind === 'sea') ? BEACH : G.map.spots.fisherRiver[1];
    if (G.dist(p().x, p().y, cx(base.x), cx(base.y)) > 7 * T) {
      if (!p().moving) G.Sim.tap(cx(base.x), cx(base.y));
      return true;
    }
    if (sea) bot.sea += REACT;
    const usable = (f) => !f.out && (!only || f.sp === only) && !G.Fishing.hidden(f) && (tool.hand ? f.def.hand > 0 : f.def.tier <= tool.tier);
    let best = null, bd = Infinity;
    for (const f of G.fish) {
      if (!usable(f)) continue;
      const d = G.dist(f.x, f.y, p().x, p().y);
      if (d < bd && d < (only ? 14 : 9) * T) { bd = d; best = f; }
    }
    if (!best) {
      if (!p().moving) G.Sim.tap(cx(base.x), cx(base.y));
      return true;
    }
    G.Sim.tap(best.x + (G.random() - 0.5) * JITTER, best.y + (G.random() - 0.5) * JITTER);
    return true;
  }

  /** 收鱼笼：断货了，有几条就去；手上还有东西，攒了大半笼才去。 */
  function haul() {
    const st = s(), n = G.Trap.count(st);
    if (n < (stock() || cookable() ? 8 : 3) || G.fishCap(st) - G.fishCount(st) < n) return false;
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

  /** 点名的菜还缺料：配菜马上买，鱼去现抓。 */
  function fetch(id) {
    const st = s(), needs = G.RECIPES[id].needs;
    for (const it of Object.keys(needs)) {
      const lack = needs[it] - (st.inv[it] || 0);
      if (lack <= 0) continue;
      if (G.ITEMS[it].kind !== 'fish') { G.Building.shopBuy(st, it, lack); continue; }
      return fish(it);
    }
    return false;
  }

  /** 菜熟了、又没有杂工，就自己去收。 */
  function harvest() {
    const st = s();
    if (!(st.buildings.garden > 0) || !st.garden.ripe || has('laborer')) return false;
    if (p().intent && p().intent.type === 'use') return true;
    const g = G.map.plots.garden;
    return G.Sim.tap(cx(g.x + 1), cx(g.y + 1)) === 'use';
  }

  /** 目标建筑还缺木头或石头，就去采。 */
  function gather() {
    const st = s();
    if (p().intent && p().intent.type === 'gather') return true;
    const id = goal();
    const cost = id ? G.Building.nextCost(st, id) : null;
    if (!cost) return false;
    const kind = st.wood < cost.wood ? 'tree' : st.stone < cost.stone ? 'rock' : null;
    if (!kind) return false;
    let best = null, bd = Infinity;
    for (const ob of G.map.objects) {
      if (ob.act !== kind || ob.depleted) continue;
      const d = G.dist(cx(ob.x), cx(ob.y), p().x, p().y);
      if (d < bd) { bd = d; best = ob; }
    }
    if (!best) return false;
    return G.Sim.tap(cx(best.x), cx(best.y)) === 'use';
  }

  function act() {
    const st = s();
    const h = st.clock;
    manage();
    // 馋猫来了：有鱼就喂，没鱼就赶
    if (G.Events.catWild() && G.Events.cat.state === 'wait' && !G.Events.feed(st)) G.Events.shoo(st);
    if (h < 7 && st.day > 1) taste();
    // 第 1 天跟着任务走：抓够三条就做菜开门；之后中午和傍晚营业，下午去备货
    const early = st.day === 1 && st.stats.caughtToday >= 3 && h < 9.7;
    const lunch = h >= 10.9 && h < 14, dinner = h >= 16.6 && h < 21;
    const business = early || lunch || dinner;
    if (business && (cookable() || G.Glow.active())) cook();
    if (business && !st.open && stock() > 0) G.Restaurant.setOpen(st, true);
    if (!business && st.open && !G.Glow.active()) G.Restaurant.setOpen(st, false);
    if (business && st.glow >= 100 && stock() >= 6 && G.Sim.light()) bot.glows++;
    // 鱼汛难得，手上没端菜就去抓
    if (G.Events.run && !p().serve && !G.Restaurant.waiting().length) { fish(); return; }

    // 像真人那样：断了货出门备一篓，攒够了才回灶台
    if (BAG && business && !p().serve && (has('waiter') || !G.Restaurant.waiting().length)) {
      if (G.fishCount(st) >= BAG) out = false;
      else if (!stock() && !cookable()) out = true;
      if (out && (haul() || fish())) return;
      if (WALK && cookable() && good() < 2 && !atStove()) {
        const q = G.map.restaurant.stoveStand;
        if (!p().moving) G.Sim.tap(cx(q.x), cx(q.y));
        return;
      }
    }
    // 雇了服务员就不用自己守着店了
    if (!has('waiter')) {
      if (serve()) return;
      if (G.customers.length) {
        // 店里还有客人：守在出餐台旁边
        if (!p().moving && !p().intent) {
          const pk = G.map.restaurant.pickup[0];
          const t = G.Actor.tileOf(p());
          if (stock() > 0 && (t.x !== pk.x || t.y !== pk.y)) G.Sim.tap(cx(pk.x), cx(pk.y));
        }
        const w = wished();
        if (w && !G.Restaurant.waiting().length && fetch(w.wish)) return;
        if (stock() > 0) return;
      } else if (business && st.open && stock() > 0) { bot.idle += REACT; return; }      // 有菜卖，等客人
    }
    // 只剩点了名、菜还没影的客人，就不等了
    if (h >= 21 && !G.customers.some((c) => c.state !== 'leave' && !(c.wish && !c.order))) {
      const before = Object.assign({}, st.buildings);
      const sum = G.Sim.sleep() || G.Sim.summary;      // 拖过半夜，那一天已经自己结了
      bot.days.push(Object.assign({
        level: before.restaurant, quest: st.quest.index, residents: st.residents.length,
        hired: st.residents.filter((r) => r.job).length, wood: st.wood, stone: st.stone,
        fish: G.fishCount(st), buildings: Object.assign({}, st.buildings),
      }, sum));
      G.Sim.nextDay();
      return;
    }
    if (h >= 21) return;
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
    G.Sim.update(dt);
    const st = s();
    bot.lowest = Math.min(bot.lowest, st.coins);
    cool -= dt;
    if (cool > 0) return;
    cool = REACT;
    act();
  };

  /** 从当前状态一直玩到第 n 天结束。 */
  bot.play = (untilDay) => {
    const dt = 0.05;
    let guard = 0;
    while (G.state.day <= untilDay && guard++ < 4e6) bot.step(dt);
    return bot;
  };
  return bot;
}

module.exports = { createBot, PLAN };
