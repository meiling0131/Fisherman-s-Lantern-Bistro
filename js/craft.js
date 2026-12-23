// 拿手菜：亲手掌勺攒手艺，一道菜一道菜地练熟。不依赖 DOM。
// state.craft = { 菜: 手艺点数 }，state.forte = { 菜: 'big' | 'fine' }（拿手以后选的那条路）
(function (G) {
  'use strict';

  const C = (G.Craft = {});
  C.STEPS = [0, 5, 14, 28];                      // 熟手、拿手、招牌各要多少点
  C.NAMES = ['', '熟手', '拿手', '招牌'];
  C.PATHS = {
    big: { name: '大锅', tip: '菜不够卖，选这条', icon: 'pan' },
    fine: { name: '精做', tip: '菜卖不完，选这条', icon: 'coin' },
  };
  const BIG = 2;                                 // 大锅：每锅再白得几份料的菜
  const GAIN = [1, 2, 3];                        // 糊了点、不错、完美
  const FINE = 0.25;
  const DRAW = 0.08;                             // 每道招牌菜多招来几成客人
  const DRAW_MAX = 3;

  C.points = (s, id) => s.craft[id] || 0;
  C.level = (s, id) => C.STEPS.filter((n) => n && C.points(s, id) >= n).length;
  /** 离下一个称号：{ have, need }；到顶了返回 null。 */
  C.progress = (s, id) => {
    const lv = C.level(s, id), to = C.STEPS[lv + 1];
    return to ? { have: C.points(s, id) - C.STEPS[lv], need: to - C.STEPS[lv] } : null;
  };

  /** 掌勺一锅，白得几份料的菜。 */
  C.extra = (s, id) => (C.level(s, id) ? 1 : 0) + (s.forte[id] === 'big' ? BIG : 0);
  /** 这条路子对这道菜意味着什么。 */
  C.desc = (id, path) => (path === 'big' ? `亲手做，每锅再多得 ${BIG * G.serves(id)} 份` : `不管谁做，都卖贵 ${Math.round(FINE * 100)}%`);
  /** 这道菜因为精做多卖几成。 */
  C.markup = (s, id) => (s.forte[id] === 'fine' ? FINE : 0);
  /** 点得到的菜里，招牌菜一共多招来几成客人。 */
  C.draw = (s, ids) => DRAW * Math.min(DRAW_MAX, ids.filter((id) => C.level(s, id) >= 3).length);

  /** 掌勺出锅以后记一笔。返回 { gain 涨了几点, level 现在的称号, up 是不是刚升上来 }。 */
  C.practice = (s, id, grade) => {
    const before = C.level(s, id), gain = Math.round(GAIN[grade] * (G.Cards.has(s, 'wit') ? 2 : 1) * (G.has(s, 'memory') ? 1.5 : 1));
    s.craft[id] = C.points(s, id) + gain;
    const level = C.level(s, id), up = level > before;
    if (up) G.bus.emit('craft:up', { id, level });
    return { gain, level, up };
  };

  // state.taught = { 菜: 1 }：教会了厨师的
  /** 厨师会不会做这道：老板娘教过的才会。 */
  C.taught = (s, id) => !!s.taught[id];
  /** 做成一锅，看看算不算教会：这一锅完美，或者从前就做过。before 是这一锅以前做过几份。 */
  C.teach = (s, id, before, perfect) => {
    if (s.taught[id] || !(perfect || before > 0)) return false;
    s.taught[id] = 1;
    G.bus.emit('teach:done', { id });
    return true;
  };

  /** 哪道菜到了拿手、还没选路子；没有返回空串。 */
  C.pending = (s) => G.RECIPE_ORDER.find((id) => C.level(s, id) >= 2 && !s.forte[id]) || '';
  C.choose = (s, id, path) => {
    if (C.level(s, id) < 2 || s.forte[id] || !C.PATHS[path]) return false;
    s.forte[id] = path;
    G.bus.emit('craft:chosen', { id, path });
    return true;
  };
})(globalThis.G = globalThis.G || {});
