// 支线的提示：谁吃完了还有话、收到什么、哪座楼能动工了、一条线讲完了、早上门口多了什么、下一段该去外镇了；骆驼、集上的人头顶冒的话。
// 规则在 story/side.js，话在 story/lore.js，画在 art/lore.js，一段一段在 ui/scenes.js 里放，讲到哪了写在任务面板里（ui/plan.js）。
(function (G) {
  'use strict';

  const V = (G.SideUI = {});
  const L = G.Lore;
  const ABOVE = { camel: 34, wait: 28, shu: 28 };                    // 话冒在那一格上头多高（像素），不写的是站着的人
  const STAND = 20;
  const LATER = 1200;                                                // 大集盖好先说添了什么，过一会儿再说谁回来了（毫秒）

  /** 早上驮来、捎来的东西怎么说；什么都没有是空串。 */
  V.morning = (s) => {
    const fee = s.daily.zhou.gift || {}, got = {};                    // 学生家里送的谢礼混在里头，另说一句
    for (const id of Object.keys(s.daily.side)) if (s.daily.side[id] > (fee[id] || 0)) got[id] = s.daily.side[id] - (fee[id] || 0);
    const ids = Object.keys(got).filter((id) => id !== 'wood'), many = (list, from) => list.map((id) => `${G.ITEMS[id].name} ×${(from || got)[id]}`).join('、');
    const spice = ids.filter((id) => id === 'cumin' || id === 'chili'), cold = ids.filter((id) => !spice.includes(id));
    return [spice.length && L.NEWS.camel(many(spice)), got.wood && L.NEWS.wood(got.wood), cold.length && L.NEWS.bei(many(cold)), G.sum(fee) && G.ZhouLore.FEE(many(Object.keys(fee), fee))].filter(Boolean).join('。');
  };
  /** 能动工了：小馆还差几级的，一并说。 */
  V.open = (s, { site, lv }) => {
    const need = G.Building.canUpgrade(s, site).reasons.find((r) => r.code === 'restaurant');
    return L.OPEN[site + lv] + (need ? `，${need.text}` : '');
  };

  /** 收到的东西怎么说。 */
  const got = (text) => (/^学会/.test(text) ? text : /^多/.test(text) ? `能${text}了` : `收到${text}`);

  V.init = () => {
    const on = G.bus.on, toast = G.UI.toast;
    let told = 0;                                                    // 哪天早上的已经说过了
    on('side:met', ({ id, name }) => toast(L.MET[id] || `${name}吃好了，好像还有话说`));
    on('side:box', () => toast(L.BOX, 'good'));
    on('side:step', ({ arc, gift, site, done }) => {
      const s = G.state;
      if (gift) toast(got(gift.text), 'good');
      if (site) toast(V.open(s, site), 'good');
      if (done) toast(`支线「${L.ARCS[arc].name}」讲完了。${L.ARCS[arc].after}`, 'good');
      G.UI.refresh();
    });
    on('build:done', ({ id, level }) => {
      if (id === 'bazaar' && L.STALLS[level] && G.Side.past(G.state, 'tags2')) setTimeout(() => toast(L.STALLS[level], 'good'), LATER);
    });
    on('home:leave', () => {
      const s = G.state, say = told === s.day || s.clock > 8 ? '' : V.morning(s);
      told = s.day;
      if (say) toast(say, 'good');
    });
    // 故事的下一段在外镇：村里没别的事了，大按钮领去坐车，单子上选好那一处。一天提一回，点开看过今天就不再说，好去歇着
    const asked = {};
    G.UI.asks.later.push((s) => {
      const q = !G.Hours.due(s) && G.Side.abroad(s).find((x) => asked[x.arc] !== s.day && !G.Town.why(s, x.place));
      return q ? { act: 'abroad', label: `${L.ARCS[q.arc].name} · 去${G.TOWNS[q.place].name}`, go: () => { asked[q.arc] = s.day; G.Panels.open('station', { id: q.place }); } } : null;
    });
    on('side:say', (e) => G.Render.float(e.x, e.y - (ABOVE[e.who] || STAND), e.text, { color: '#fff3d6', dur: 2.8 }));
  };
})(globalThis.G = globalThis.G || {});
