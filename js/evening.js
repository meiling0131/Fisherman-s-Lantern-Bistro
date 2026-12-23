// 晚上：给今天打分，再听熟客讲一段心事。不依赖 DOM。
(function (G) {
  'use strict';

  const E = (G.Evening = {});

  /**
   * 三位熟客。likes(recipe)：爱吃什么（小费多 5 金）；wish：坐下时说的话。
   * chapters：来过 need 次之后的某天晚上讲一段；gift 是临走留下的东西。
   */
  G.REGULARS = [
    {
      name: G.Story.FATHER, seed: 131, wish: '来份家常菜吧', likes: (r) => r.tier === 1,
      chapters: [
        { need: 2, title: '一锅粥', lines: ['阿舟小时候嘴挑，就认他娘煮的溪虾粥。', '做法我还记得。你学会了，等他回来煮给他。'], gift: { recipe: 'shrimp_congee' } },
        { need: 6, title: '旧船', lines: ['这条旧船，是教阿舟划桨的那条。', '漏得没法补了。船板还结实，你盖房子用。'], gift: { wood: 20 } },
        { need: 12, title: '靠岸', lines: ['我嘴上说，他考不考得上都一样。', '其实每晚都绕过来，看看你门口那盏灯。'], gift: { draw: 1 } },
      ],
    },
    {
      name: '行商小满', seed: 524, wish: '今天有辣菜吗', likes: (r) => !!r.needs.spice,
      chapters: [
        { need: 2, title: '一把香料', lines: ['走过那么多镇子，数这条河的虾最鲜。', '就差一把香料。来，我炒给你看。'], gift: { recipe: 'spicy_shrimp' } },
        { need: 6, title: '担子', lines: ['今天的担子特别沉，原来是香料进多了。', '分你一包，我肩膀也松快些。'], gift: { spice: 10 } },
        { need: 12, title: '落脚', lines: ['走了十年路，头一回想多住几天。', '这个护身的锦囊，你替我收着。'], gift: { draw: 1 } },
      ],
    },
    {
      name: '食客云姐', seed: 879, wish: '想尝尝高级菜', likes: (r) => r.tier >= 3,
      chapters: [
        { need: 2, title: '挑嘴', lines: ['别人说我挑嘴，我只是想吃口有锅气的饭。', '蛤蜊配隔夜饭，火要大，记住了。'], gift: { recipe: 'clam_rice' } },
        { need: 6, title: '食单', lines: ['我给城里的食单写了一页，写的就是你家。', '稿费分你一半。'], gift: { coins: 800 } },
        { need: 12, title: '老位子', lines: ['我娘也开过馆子，打烊后总给我留盏灯。', '坐在这里，像是又等到她了。'], gift: { draw: 1 } },
      ],
    },
  ];
  const KNOWN_ALREADY = 200;           // 要教的菜已经会了，换成这么多金币

  // ---------- 今日评级 ----------

  const GRADES = [
    { grade: 'S', from: 85, rate: 0.15, least: 30 },
    { grade: 'A', from: 70, rate: 0.08, least: 15 },
    { grade: 'B', from: 50, rate: 0.04, least: 5 },
    { grade: 'C', from: 0, rate: 0, least: 0 },
  ];
  E.PERFECT_GOAL = 5;                  // 完美几锅、连上几单拿满分
  E.COMBO_GOAL = 8;
  E.EARN_GOAL = [0, 1000, 2500, 6000, 10000, 15000, 22000];      // 收入拿满分要这么多，下标是小馆等级；客人本来就少的日子照比例少要

  /** 给今天打分。返回 { score, grade, bonus, parts }；今天没有客人返回 null。 */
  E.review = (s) => {
    const st = s.stats, d = s.daily;
    const guests = st.servedToday + st.lostToday;
    if (!guests) return null;
    const parts = {
      guests: Math.round((40 * st.servedToday) / guests),
      skill: Math.round(20 * Math.min(1, d.perfect / E.PERFECT_GOAL)),
      combo: Math.round(20 * Math.min(1, d.combo / E.COMBO_GOAL)),
      earned: Math.round(20 * Math.min(1, st.earnedToday / (E.EARN_GOAL[s.buildings.restaurant] * Math.min(1, G.Crowd.size(s))))),
    };
    const score = parts.guests + parts.skill + parts.combo + parts.earned;
    const g = GRADES.find((x) => score >= x.from);
    return { score, grade: g.grade, bonus: Math.max(g.least, Math.round(st.earnedToday * g.rate)), parts };
  };

  // ---------- 熟客的心事 ----------

  /** 礼物怎么说：{ icon, text }。礼物是一样东西：{ recipe | 食材 | wood | coins | draw | dress }。 */
  E.gift = (s, gift) => {
    const [kind] = Object.keys(gift), n = gift[kind];
    if (kind === 'recipe') {
      const name = G.RECIPES[n].name;
      return s.known[n] ? { icon: 'coin', text: `${name}你早就会了，换成 ${KNOWN_ALREADY} 金币` } : { icon: n, text: `学会「${name}」` };
    }
    if (kind === 'draw') return G.Perks.room(s) ? { icon: 'gift', text: '多抽一次锦囊' } : { icon: 'lots', text: '锦囊你都齐了，换成一支签' };
    if (kind === 'dress') return { icon: 'dress', text: '一块好料子，裁了身新衣裳' };
    return { icon: kind.replace('coins', 'coin'), text: `${kind === 'coins' ? '金币' : kind === 'wood' ? '木头' : G.ITEMS[kind].name} ×${n}` };
  };
  /** 收下礼物，返回怎么说。 */
  E.accept = (s, gift) => {
    const say = E.gift(s, gift), [kind] = Object.keys(gift), n = gift[kind];
    if (kind === 'recipe') { if (s.known[n]) G.addCoins(s, KNOWN_ALREADY, false); else s.known[n] = 1; }
    else if (kind === 'draw') for (let i = 0; i < n; i++) G.Perks.extra(s, '人家送的');
    else if (kind === 'wood') s.wood += n;
    else if (kind === 'coins') G.addCoins(s, n, false);
    else if (G.ITEMS[kind]) s.inv[kind] = (s.inv[kind] || 0) + n;
    return say;
  };

  /** 今晚谁有话说：讲得最少的那位先讲，一晚一段。没有返回 null。会收下礼物。 */
  E.story = (s) => {
    let who = null;
    for (const g of G.REGULARS) {
      const at = s.story[g.name] || 0;
      const ch = g.chapters[at];
      if (!ch || (s.regulars[g.name] || 0) < ch.need) continue;
      if (!who || at < who.at) who = { g, ch, at };
    }
    if (!who) return null;
    s.story[who.g.name] = who.at + 1;
    return Object.assign({ name: who.g.name, seed: who.g.seed, title: who.ch.title, lines: who.ch.lines }, E.accept(s, who.ch.gift));
  };

  /** 熟客还差几次来访才讲下一段；都讲完了返回 0。 */
  E.nextIn = (s, g) => {
    const ch = g.chapters[s.story[g.name] || 0];
    return ch ? Math.max(1, ch.need - (s.regulars[g.name] || 0)) : 0;
  };
})(globalThis.G = globalThis.G || {});
