// 锦囊：接待的客人够数就抽一次，三张里选一张，永久生效。不依赖 DOM。
// state.perks 记已经有的，state.draft 是正摆在面前的三张，state.draws 是抽过几次，state.dealt 是这一轮摆出来过的（没摆过的先出，都摆过了再来一轮）。
(function (G) {
  'use strict';

  const P = (G.Perks = {});

  /** when(s)：用得上才摆出来。 */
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
    smile: { name: '嘴甜', desc: '小费多三成', icon: 'perk_smile' },
    voice: { name: '好嗓门', desc: '招客多一成', icon: 'perk_voice' },
    almanac: { name: '老黄历', desc: '时令、节日、节气菜贵一成半', icon: 'perk_almanac' },
    memory: { name: '好记性', desc: '掌勺攒手艺，快一半', icon: 'perk_memory' },
    luck: { name: '手气旺', desc: '抽到的签多管一天', icon: 'perk_luck' },
    foreman: { name: '好工头', desc: '盖楼的工期短两成', icon: 'perk_foreman' },
    mesh: { name: '密眼笼', desc: '鱼笼和机器快三成', icon: 'perk_mesh' },
    boss: { name: '好东家', desc: '雇员手脚快一成半', icon: 'perk_boss', when: (s) => s.residents.some((r) => r.job) },
    scale: { name: '好秤', desc: '收货摊收鱼，多给两成', icon: 'perk_scale', when: (s) => s.buildings.bazaar > 0 },
  };
  const IDS = Object.keys(G.PERKS);

  /** 累计接待到这些人数时，各抽一次。最后一道在小馆升六级（2600 位）前头，早早抽完，后半程就没盼头；比锦囊少几道，留给熟客和船家送。 */
  P.THRESHOLDS = [1, 8, 18, 30, 45, 65, 90, 120, 155, 195, 240, 290, 345, 405, 470, 650, 900, 1250, 1750, 2420];
  /** 第一次只摆这几张：拿到手马上看得出不一样。 */
  P.FIRST = ['tray', 'swift', 'menu', 'bigfish', 'hands', 'basket'];

  const left = (s) => IDS.filter((id) => !G.has(s, id) && (!G.PERKS[id].when || G.PERKS[id].when(s)));

  /** 挣来了、还没抽的次数。 */
  const owed = (s) => Math.max(0, P.THRESHOLDS.filter((n) => s.stats.served >= n).length + s.bonusDraws - s.draws);
  /** 还能抽几次。 */
  P.pending = (s) => Math.min(owed(s), left(s).length);
  /** 再送一次锦囊，还有没有得抽：没拿到的（眼下用不上的也算）都有主了，就没有了。 */
  P.room = (s) => IDS.filter((id) => !G.has(s, id)).length > owed(s);
  /** 别人送一次锦囊。没有得抽了就换成一支签，不叫人白收：返回 'draw' 或 'lot'。 */
  P.extra = (s, why) => {
    if (P.room(s)) { s.bonusDraws++; return 'draw'; }
    G.Cards.add(s, 1, why);
    return 'lot';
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
      while (s.draft.length < 3 && pool.length) {
        if (pool.every((id) => s.dealt[id])) for (const id of pool) delete s.dealt[id];      // 都摆过了，重来一轮
        const id = G.pick(pool.filter((q) => !s.dealt[q]));
        s.dealt[id] = 1;
        s.draft.push(id);
        pool.splice(pool.indexOf(id), 1);
      }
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
