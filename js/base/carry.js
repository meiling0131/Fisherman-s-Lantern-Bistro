// 存档搬家：把一份进度写成一串能复制、能存成文件的字，再读回来；换下来的几份怎么留底。
// 不依赖 DOM：存在哪儿在 ui/save.js，按钮在 ui/carry.js。
(function (G) {
  'use strict';

  const C = (G.Carry = {});
  C.KEEP = 3;                                  // 换下来的最多留几份
  C.OWN = { night: 3, build: 1, tab: 1 };      // 这几样另算，各留最近的几份，换回来过也还在：每晚睡下的存档点、换新版以前的、另一个页面存的

  /** 一份存档原文的摘要；读不出来是 null。 */
  C.card = (raw) => {
    try {
      const s = JSON.parse(raw);
      return s.day > 0 ? { day: s.day, clock: s.clock, coins: s.coins, level: s.buildings.restaurant, savedAt: s.savedAt || 0 } : null;
    } catch (e) { return null; }
  };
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
      if (state) return { state };
    } catch (e) { /* 不是存档 */ }
    return { bad: 'none' };
  };

  // ---------- 留底 ----------
  const bare = (raw) => raw.replace(/"savedAt":\d+/, '');                              // 只差几时存的，算同一份
  const worth = (k) => { const c = C.card(k.raw); return c ? c.day : Infinity; };      // 读不出来的最金贵：丢了就真没了
  /**
   * 一份放进留底，返回新的一份单子，新的在前。why：night 睡下时的，new 重新开始，swap 换上了别的，broken 读不出来，build 换新版以前的，tab 另一个页面存的。
   * 换下来的留满了先丢天数最少的：玩了很久的那份，后头再重开多少回也挤不掉。刚放进来的总在。
   */
  C.keep = (list, raw, why, at) => {
    let room = C.OWN[why];
    if (room) return [{ raw, why, at }].concat(list.filter((k) => k.why !== why || --room > 0));
    const out = [{ raw, why, at }].concat(list.filter((k) => C.OWN[k.why] || bare(k.raw) !== bare(raw)));
    for (;;) {
      const rest = out.filter((k, i) => i && !C.OWN[k.why]);
      if (rest.length < C.KEEP) return out;
      out.splice(out.indexOf(rest.reduce((a, b) => (worth(b) <= worth(a) ? b : a))), 1);
    }
  };
})(globalThis.G = globalThis.G || {});
