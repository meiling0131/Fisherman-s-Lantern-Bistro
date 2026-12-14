'use strict';
// 一个会玩这个游戏的脚本机器人：只通过界面用得到的那些接口操作（点地图、下锅、开工、买东西、派岗位）。
// 冒烟测试用它跑完整的若干天；也用来估数值（见 smoke.test.js）。
// 它反应慢、手不准，像个普通玩家：默认每 0.45 秒才动一下，点鱼有 ±3 像素的偏差。
// createBot({ react, jitter }) 可以调得更笨，用来估“手生的玩家”玩不玩得下去。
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
  const bot = { days: [], lowest: Infinity, idle: 0, sea: 0 };
  let cool = 0;

  const s = () => G.state;
  const p = () => G.player;

  function goal() {
    for (const [id, lv] of PLAN) if ((s().buildings[id] || 0) < lv) return id;
    return null;
  }

  function manage() {
    const st = s();
    while (G.Quests.claim(st)) { /* 一口气领完 */ }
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
    if (tier >= 2) need('spice', ['carp', 'crab', 'squid', 'lobster', 'trout'], 8);
    if (tier >= 3) { need('veg', ['bass', 'catfish', 'lobster', 'trout'], 8); need('rice', ['bream', 'tuna'], 8); }
    // 派活：付得起工资才雇
    for (const r of st.residents.filter((x) => !x.job)) {
      if (st.coins < G.Residents.wageBill(st) + 80) break;
      const hired = st.residents.filter((x) => x.job).length;
      for (let k = 0; k < JOB_ORDER.length; k++) {
        if (G.Residents.assign(st, r.id, JOB_ORDER[(hired + k) % JOB_ORDER.length])) break;
      }
    }
  }
  const has = (job) => G.Residents.count(s(), job) > 0;

  function cook() {
    const st = s();
    const ids = G.RECIPE_ORDER.filter((id) => G.Cooking.unlocked(st, id)).sort((a, b) => G.RECIPES[b].price - G.RECIPES[a].price);
    for (const id of ids) {
      const n = G.Cooking.maxCookable(st, id);
      if (n > 0) G.Cooking.enqueue(st, id, n);
    }
  }

  const stock = () => Object.keys(s().dishes).reduce((n, id) => n + s().dishes[id], 0) + G.Cooking.pending(s());
  const cookable = () => G.RECIPE_ORDER.some((id) => G.Cooking.maxCookable(s(), id) > 0);

  function serve() {
    if (p().serve) return true;
    const c = G.Restaurant.waiting()[0];
    if (!c) return false;
    return G.Sim.tap(c.actor.x, c.actor.y - 8) === 'serve';
  }

  function fish() {
    const st = s(), tool = G.tool(st);
    if (G.fishCount(st) >= G.fishCap(st)) return false;
    // 有码头和鱼叉以后，下午去码头叉海鱼
    const pier = G.map.spots.fisherPier;
    const sea = !!pier && !tool.hand && st.clock >= 13.9 && st.clock < 16.6;
    const base = sea ? pier : G.map.spots.fisherRiver[1];
    if (G.dist(p().x, p().y, cx(base.x), cx(base.y)) > 7 * T) {
      if (!p().moving) G.Sim.tap(cx(base.x), cx(base.y));
      return true;
    }
    if (sea) bot.sea += REACT;
    const usable = (f) => !f.out && !G.Fishing.hidden(f) && (tool.hand ? f.def.hand > 0 : f.def.tier <= tool.tier);
    let best = null, bd = Infinity;
    for (const f of G.fish) {
      if (!usable(f)) continue;
      const d = G.dist(f.x, f.y, p().x, p().y);
      if (d < bd && d < 9 * T) { bd = d; best = f; }
    }
    if (!best) {
      if (!p().moving) G.Sim.tap(cx(base.x), cx(base.y));
      return true;
    }
    G.Sim.tap(best.x + (G.random() - 0.5) * JITTER, best.y + (G.random() - 0.5) * JITTER);
    return true;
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
    const lunch = h >= 11 && h < 14, dinner = h >= 17 && h < 21;
    const business = lunch || dinner;
    const prep = (h >= 10.6 && h < 11) || (h >= 16.6 && h < 17);
    if (prep || business) cook();
    if (business && !st.open && (stock() > 0 || cookable())) G.Restaurant.setOpen(st, true);
    if (!business && st.open) G.Restaurant.setOpen(st, false);

    // 雇了服务员就不用自己守着店了
    if (!has('waiter')) {
      if (serve()) return;
      if (G.customers.length) {
        // 店里还有客人：守在出餐台旁边
        if (!p().moving && !p().intent) {
          const pk = G.map.restaurant.pickup[0];
          const t = G.Actor.tileOf(p());
          if (t.x !== pk.x || t.y !== pk.y) G.Sim.tap(cx(pk.x), cx(pk.y));
        }
        return;
      }
      if (business && st.open && stock() > 0) { bot.idle += REACT; return; }      // 有菜卖，等客人
    }
    if (h >= 21 && !G.customers.length) {
      const before = Object.assign({}, st.buildings);
      const sum = G.Sim.sleep();
      bot.days.push(Object.assign({
        level: before.restaurant, quest: st.quest.index, residents: st.residents.length,
        hired: st.residents.filter((r) => r.job).length, wood: st.wood, stone: st.stone,
        fish: G.fishCount(st), buildings: Object.assign({}, st.buildings),
      }, sum));
      G.Sim.nextDay();
      return;
    }
    if (h >= 21) return;
    if (harvest()) return;
    if (gather()) return;
    if (fish()) return;
    bot.idle += REACT;
  }

  bot.step = (dt) => {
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
