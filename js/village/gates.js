// 自动的东西按日子一样一样放开：第几天起请得到服务员、造得了水车。不依赖 DOM。
// state.gate = { free 早先的存档，一律不拦 }
(function (G) {
  'use strict';

  const A = (G.Gate = {});
  // 第 1、2、3……个（楼是第几级）各要到第几天（寒露是第 1 天）。没写的不拦。鱼笼本来就有一只，1 级是再添的那只
  const DAYS = {
    traps: [2, 4, 8, 12], waiter: [4, 9, 15], laborer: [5, 11, 17], fisher: [6, 12, 18], chef: [10], sailor: [15, 18, 22],
    wheel: [7], line: [8, 11, 14, 18, 22], net: [12], lumber: [13], quarry: [13],
    cottage: [5, 5, 5, 5, 5, 15, 22],      // 小屋从 1 级起，扩到五级都是同一天放开；厢房、小院晚一些
    wardrobe: [4],
  };
  // 到了那天村里有什么事（见 story/days.js），说出来有个盼头
  const EVE = {
    2: '柿子红透了', 4: '追回了吹跑的布', 5: '扫开了封路的雪', 6: '羊群回了圈', 7: '喝过了腊八粥', 8: '贴好了春联', 9: '拜过了年', 10: '收了徒弟', 11: '虫子都醒了',
    12: '立住了鸡蛋', 13: '放起了风筝', 14: '送走了食评家', 15: '称过了斤两', 17: '往田头送过饭', 18: '过了最长的一天', 22: '开了渔',
  };
  // 到时候能做什么：头一个怎么说，再往后怎么说
  const GAIN = {
    traps: ['多放一只鱼笼'], waiter: ['请服务员', '再请一位服务员'], laborer: ['请杂工', '再请一位杂工'], fisher: ['请渔夫', '再请一位渔夫'], chef: ['请厨师'], sailor: ['请船工', '再请一位船工'],
    wheel: ['造捞鱼水车'], line: ['接通运输线', '接下一段运输线'], net: ['架起网机'], lumber: ['造伐木风车'], quarry: ['造采石吊架'],
    cottage: ['扩建小屋'], wardrobe: ['打一只衣橱'],
  };
  const gain = (key, nth) => GAIN[key][nth > 1 ? 1 : 0] || GAIN[key][0];
  /** 今天是故事的第几天；故事还没开讲就按日历数。 */
  const now = (s) => G.Year.nth(s) || s.day;

  /** 第 nth 个（第 nth 级）要到第几天；不看日子的是 0。 */
  A.day = (key, nth) => (DAYS[key] || [])[(nth || 1) - 1] || 0;
  /** 按钮上写的短话：第几天、再收几格；用得了是空串。 */
  A.short = (s, key, nth) => (!A.why(s, key, nth) ? '' : key === 'farmer' ? `再收 ${G.Farm.hands(nth) - s.farm.total} 格` : `第 ${A.day(key, nth)} 天`);
  /** 还没到日子：返回一句话；能用了返回空串。key 是岗位、机器的名字，nth 是要到的第几个（第几级），不写是头一个。 */
  A.why = (s, key, nth) => {
    const day = A.day(key, nth), left = day - now(s);
    if (key === 'farmer') { const n = G.Farm.hands(nth) - s.farm.total; return n > 0 ? `再收 ${n} 格菜，就能${nth > 1 ? '再请一位' : '请'}农人` : ''; }      // 不看日子，看地种得怎么样
    if (s.gate.free || left <= 0) return '';
    return left > 1 ? `再过 ${left} 天，${EVE[day]}就能${gain(key, nth)}` : `明天${EVE[day]}，就能${gain(key, nth)}`;
  };
  /** 今天刚放开的：[{ key, nth, text 能做什么了 }]。 */
  A.today = (s) => (s.gate.free ? [] : Object.keys(DAYS).flatMap((key) => {
    const i = DAYS[key].indexOf(now(s));
    return i < 0 || (key === 'cottage' && i > 4 && s.buildings.cottage !== i) ? [] : [{ key, nth: i + 1, text: gain(key, i + 1) }];      // 厢房、小院放开那天，只跟盖到前一级的人说
  }));
})(globalThis.G = globalThis.G || {});
