// 存档搬家：把一份进度写成一串能复制、能存成文件的字，再读回来；换下来的几份怎么留底。
// 不依赖 DOM：存在哪儿在 ui/save.js，按钮在 ui/carry.js。
(function (G) {
  'use strict';

  const C = (G.Carry = {});
  C.KEEP = 3;                                  // 换下来的最多留几份
  C.OWN = { night: 3, build: 1, old: 2, tab: 2 };      // 这几样另算，各留各的，换回来过也还在：每晚睡下的存档点、换新版以前的、旧标签页的、另一个页面的

  /** 一份存档原文的摘要；读不出来是 null。 */
  C.card = (raw) => {
    try {
      const s = JSON.parse(raw);
      return s.day > 0 ? { day: s.day, clock: s.clock, coins: s.coins, level: s.buildings.restaurant, savedAt: s.savedAt || 0 } : null;
    } catch (e) { return null; }
  };
  /** a 比 b 多玩了多少：正的是 a 更久，0 一样久。给摘要或者一局状态，没有的（读不出来的）最短。 */
  C.more = (a, b) => (a && b ? a.day - b.day || a.clock - b.clock : !!a - !!b);
  /** 两份原文是不是同一份：只差几时存的，算同一份。 */
  C.same = (a, b) => bare(a) === bare(b);
  const bare = (raw) => raw.trim().replace(/"savedAt":\d+/, '');
  /** 摘要说成一句话。 */
  C.line = (c) => `第 ${c.day} 天 · ${c.coins} 金币 · 小馆 ${c.level} 级`;

  // ---------- 写成一串字 ----------
  // 两行：头一行给人看，第二行是 YH1.对账的几个字.存档原文.  结尾那个点也算数，少复制了一截就认得出。
  // 只用字母、数字、- 和 _，聊天软件、备忘录里转一道也不会变样。
  const wrap = (raw) => {
    let bytes = '';
    for (const n of new TextEncoder().encode(raw)) bytes += String.fromCharCode(n);
    return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const open = (body) => new TextDecoder().decode(Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
  const sum = (body) => {
    let h = 5381;
    for (let i = 0; i < body.length; i++) h = (Math.imul(h, 33) ^ body.charCodeAt(i)) >>> 0;
    return h.toString(36);
  };

  /** raw 是存档原文。 */
  C.pack = (raw) => {
    const body = wrap(raw);
    return `渔火小馆的存档　${C.line(C.card(raw))}\nYH1.${sum(body)}.${body}.`;
  };
  /** 读回来：{ state }，或者 { bad }：none 里头没有存档，cut 少了一截或者改动过，newer 是更新的版本存的。 */
  C.unpack = (said) => {
    const code = String(said).replace(/\s+/g, '').match(/YH1(?:\.(\w+)\.([\w-]+)\.)?/);
    if (code && !(code[2] && sum(code[2]) === code[1])) return { bad: 'cut' };
    try {
      const raw = code ? open(code[2]) : String(said).trim();
      if (JSON.parse(raw).v > G.SAVE_VERSION) return { bad: 'newer' };
      const state = G.deserialize(raw);
      if (state && state.day > 0) return { state };
    } catch (e) { /* 不是存档 */ }
    return { bad: 'none' };
  };

  // ---------- 留底 ----------
  const worth = (k) => { const c = C.card(k.raw); return c ? c.day + c.clock / 24 : Infinity; };      // 读不出来的最金贵：丢了就真没了
  /**
   * 一份放进留底，返回新的一份单子，新的在前。why：night 睡下时的，new 重新开始，swap 换上了别的，broken 读不出来，build 换新版以前的，old 旧标签页的，tab 另一个页面的。
   * 满了，存档点丢最早的一晚，别的丢玩得最短的：玩了很久的那份，后头再重开多少回也挤不掉。刚放进来的总在。
   * at 是几时放的，也拿它认是哪一份，所以各不一样。旧标签页的还有个 ask，是还没跟她说过，见 ui/save.js 的 meet。
   */
  C.keep = (list, raw, why, at) => {
    const own = C.OWN[why], peer = (k) => (own ? k.why === why : !C.OWN[k.why]);
    while (list.some((k) => k.at === at)) at++;
    const out = [{ raw, why, at }].concat(list.filter((k) => !peer(k) || !C.same(k.raw, raw)));
    for (;;) {
      const rest = out.filter((k, i) => i && peer(k));
      if (rest.length < (own || C.KEEP)) return out;
      out.splice(out.indexOf(why === 'night' ? rest.pop() : rest.reduce((a, b) => (worth(b) <= worth(a) ? b : a))), 1);
    }
  };
})(globalThis.G = globalThis.G || {});
