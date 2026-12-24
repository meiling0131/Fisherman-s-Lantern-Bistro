// 鱼宴：第 5 天头一回，以后每 4 天一回；提前两天贴告示，好让人攒鱼备菜。不依赖 DOM。
// state.feast = { day 哪天办, theme 主题 }，state.plaques = { 主题: 1 铜匾 | 2 银匾 | 3 金匾 }
// 当天卖了几份从 daily.sales 里数；今天已经得到第几块匾记在 daily.medal
(function (G) {
  'use strict';

  const F = (G.Feast = {});
  F.FIRST = 5; F.EVERY = 4; F.NOTICE = 2;
  F.TIMES = 2;                             // 主题菜卖几倍价、主题鱼多几倍
  F.CROWD = 1.25;                          // 当天客人多几成
  F.LIKE = 3;                              // 客人有多偏爱主题菜
  F.MEDALS = ['', '铜匾', '银匾', '金匾'];
  F.MARKUP = [0, 0.05, 0.1, 0.15];         // 匾让这类菜永久卖贵几成
  const GOALS = [1, 2, 4];                 // 卖出桌数的几倍，得铜、银、金匾
  const GIFT = 0.03;                       // 每得一块匾的贺礼：当天收入目标的几成

  // run 是这种鱼走哪一路鱼汛；沙滩上的、远海的不成汛
  G.THEMES = {
    shrimp: { name: '河虾宴', fish: ['shrimp'], run: 'river' },
    crucian: { name: '鲫鱼宴', fish: ['crucian'], run: 'river' },
    shell: { name: '蟹贝宴', fish: ['clam', 'crab'], run: '' },
    carp: { name: '鲤鱼宴', fish: ['carp'], run: 'river' },
    sea: { name: '海鱼宴', fish: ['sardine', 'bream'], run: 'sea' },
    river: { name: '河鲜宴', fish: ['bass', 'catfish'], run: 'river' },
    deep: { name: '海味宴', fish: ['squid', 'tuna', 'lobster'], run: '' },
  };
  const IDS = Object.keys(G.THEMES);

  /** 从 day 这天起（含当天），下一场鱼宴在哪天。 */
  F.nextDay = (day) => F.FIRST + F.EVERY * Math.max(0, Math.ceil((day - F.FIRST) / F.EVERY));
  /** 算不算主题菜：用到主题鱼的都算，大锅菜不算。 */
  const fits = (theme, id) => G.serves(id) === 1 && G.THEMES[theme].fish.some((sp) => G.RECIPES[id].needs[sp]);
  F.dishes = (theme) => G.RECIPE_ORDER.filter((id) => fits(theme, id));

  // ---------- 排期 ----------

  /** 这个主题里，现在会做、料也抓得到的菜，最贵的卖多少；一道都做不了返回 0。 */
  function best(s, theme) {
    const can = F.dishes(theme).filter((id) => G.Cooking.unlocked(s, id)
      && Object.keys(G.RECIPES[id].needs).every((it) => G.ITEMS[it].kind !== 'fish' || G.Fishing.reachable(s, it)));
    return Math.max(0, ...can.map((id) => G.RECIPES[id].price));
  }
  function choose(s) {
    if (!s.feast.theme) return 'shrimp';                       // 头一回：谁都抓得到
    const pool = IDS.filter((id) => id !== s.feast.theme && best(s, id));
    const plaque = (id) => s.plaques[id] || 0;
    return pool.sort((a, b) => plaque(a) - plaque(b) || best(s, b) - best(s, a))[0];
  }
  /** 每天早上（和读档时）看一眼：到了提前两天的日子，就定下主题。 */
  F.plan = (s) => {
    const day = F.nextDay(s.day);
    if (day - s.day > F.NOTICE || s.feast.day === day) return;
    s.feast = { day, theme: choose(s) };
  };

  /** 'prep' 筹备的两天 | 'day' 就是今天 | '' 平常日子。 */
  F.phase = (s) => {
    const left = s.feast.day - s.day;
    return left === 0 ? 'day' : left > 0 && left <= F.NOTICE ? 'prep' : '';
  };
  /** 正在筹备或者今天办的主题；平常日子是空串。 */
  F.theme = (s) => (F.phase(s) ? s.feast.theme : '');
  /** 这种鱼是不是眼下鱼宴要用的。 */
  F.wants = (s, sp) => !!F.theme(s) && G.THEMES[F.theme(s)].fish.includes(sp);

  /** 告示该不该弹：'prep' 刚贴出来 | 'day' 今天开宴 | '' 说过了，或者平常日子。 */
  F.news = (s) => {
    const phase = F.phase(s), since = phase === 'day' ? s.feast.day : s.feast.day - F.NOTICE;
    return s.flags.told < since ? phase : '';
  };
  F.told = (s) => { s.flags.told = s.day; };

  // ---------- 当天 ----------

  /** 这道菜是不是今天的主题菜。 */
  F.hot = (s, id) => F.phase(s) === 'day' && G.serves(id) === 1 && Object.keys(G.RECIPES[id].needs).some((sp) => F.wants(s, sp));
  F.goals = (s) => GOALS.map((k) => k * G.tableCount(s));
  /** 今天的鱼宴办得怎么样：{ theme, sold, goals, medal }；今天不办返回 null。 */
  F.today = (s) => {
    if (F.phase(s) !== 'day') return null;
    const sold = F.dishes(s.feast.theme).reduce((n, id) => n + (s.daily.sales[id] || 0), 0);
    return { theme: s.feast.theme, sold, goals: F.goals(s), medal: s.daily.medal };
  };
  /** 卖出一份以后看看够不够得匾：当场挂上，收一笔贺礼。 */
  F.check = (s) => {
    const t = F.today(s);
    if (!t) return;
    const reached = t.goals.filter((n) => t.sold >= n).length;
    while (s.daily.medal < reached) {
      const medal = ++s.daily.medal;
      const coins = Math.round(G.Evening.EARN_GOAL[s.buildings.restaurant] * GIFT);
      s.plaques[t.theme] = Math.max(s.plaques[t.theme] || 0, medal);
      G.addCoins(s, coins, true);
      G.bus.emit('feast:medal', { theme: t.theme, medal, coins });
    }
  };

  // ---------- 匾和备料 ----------

  /** 挂着的匾让这道菜多卖几成；沾着几块匾，按最好的算。 */
  F.markup = (s, id) => {
    let m = 0;
    for (const t of Object.keys(s.plaques)) if (fits(t, id)) m = Math.max(m, s.plaques[t]);
    return F.MARKUP[m];
  };
  /** 筹备的两天，厨师要给鱼宴留的鱼：一共不超过三分之一篓。 */
  F.reserve = (s) => {
    const out = {};
    if (F.phase(s) !== 'prep') return out;
    const fish = G.THEMES[s.feast.theme].fish;
    for (const sp of fish) out[sp] = Math.floor(G.fishCap(s) / 3 / fish.length);
    return out;
  };
  /** 鱼汛里优先来的鱼：{ kind 走哪一路, fish }；没有返回 null。 */
  F.run = (s) => {
    const t = G.THEMES[F.theme(s)];
    const fish = t && t.run ? t.fish.filter((sp) => G.Fishing.reachable(s, sp)) : [];
    return fish.length ? { kind: t.run, fish } : null;
  };
})(globalThis.G = globalThis.G || {});
