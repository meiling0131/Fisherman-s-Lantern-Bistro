// 锦囊：接待的客人够数就抽一次，三张里选一张，永久生效。不依赖 DOM。
// state.perks 记已经有的，state.draft 是正摆在面前的三张，state.draws 是抽过几次。
(function (G) {
  'use strict';

  const P = (G.Perks = {});

  G.PERKS = {
    basket: { name: '大鱼篓', desc: '鱼篓多装 10 条', icon: 'basket' },
    menu: { name: '好招牌', desc: '所有菜价 +8%', icon: 'coin' },
    tray: { name: '双手端菜', desc: '一趟能端两份菜', icon: 'tray' },
    swift: { name: '快腿', desc: '走路快两成', icon: 'boots' },
    bigfish: { name: '大鱼缘', desc: '大个头的鱼多一倍', icon: 'crucian' },
    hands: { name: '稳手', desc: '掌勺的金色区更宽', icon: 'hand' },
    double: { name: '一锅双喜', desc: '掌勺三成机会多一份', icon: 'pan' },
    ember: { name: '大锅灶', desc: '一锅多做 2 份，慢煮更快', icon: 'flame' },
    tea: { name: '迎客茶', desc: '客人多等三成时间', icon: 'tea' },
    friends: { name: '呼朋唤友', desc: '客人常带朋友一起来', icon: 'people' },
    longlamp: { name: '长明灯', desc: '渔火时刻多亮 8 秒', icon: 'open' },
    oil: { name: '添灯油', desc: '渔火涨得快四成', icon: 'oil' },
    night: { name: '夜猫子', desc: '18 点以后小费翻倍', icon: 'moon' },
    axe: { name: '好斧头', desc: '砍树采石多得 2 份', icon: 'wood' },
    bargain: { name: '老主顾', desc: '货郎半价，木石多卖一倍', icon: 'bag' },
    fresh: { name: '鲜字诀', desc: '当天的鲜鱼，小费更多', icon: 'shrimp' },
    wish: { name: '有求必应', desc: '点名菜付三倍价', icon: 'heart' },
    grip: { name: '铁腕', desc: '大鱼拉得更快', icon: 'spear' },
    tide: { name: '听涛', desc: '鱼汛多来 8 条鱼', icon: 'wave' },
  };
  const IDS = Object.keys(G.PERKS);

  /** 累计接待到这些人数时，各抽一次。 */
  P.THRESHOLDS = [1, 8, 18, 30, 45, 65, 90, 120, 155, 195, 240, 290, 345, 405, 470];
  /** 第一次只摆这几张：拿到手马上看得出不一样。 */
  P.FIRST = ['tray', 'swift', 'menu', 'bigfish', 'hands', 'basket'];

  const left = (s) => IDS.filter((id) => !G.has(s, id));

  /** 还能抽几次。 */
  P.pending = (s) => {
    const earned = P.THRESHOLDS.filter((n) => s.stats.served >= n).length + s.bonusDraws;
    return Math.max(0, Math.min(earned - s.draws, left(s).length));
  };
  /** 再接待几位能抽下一次；都抽完了返回 0。 */
  P.next = (s) => {
    const n = P.THRESHOLDS.find((x) => x > s.stats.served);
    return n && left(s).length ? n - s.stats.served : 0;
  };

  /** 正摆着的三张。还没摆就抽出来，记进存档：刷新页面也换不了。 */
  P.offer = (s) => {
    if (!P.pending(s)) return [];
    if (!s.draft.length) {
      const pool = Object.keys(s.perks).length ? left(s) : P.FIRST.slice();
      while (s.draft.length < 3 && pool.length) s.draft.push(pool.splice(Math.floor(G.random() * pool.length), 1)[0]);
    }
    return s.draft;
  };

  P.choose = (s, id) => {
    if (!P.offer(s).includes(id)) return false;
    s.perks[id] = 1;
    s.draws++;
    s.draft = [];
    G.bus.emit('perk:chosen', { id });
    return true;
  };
})(globalThis.G = globalThis.G || {});
