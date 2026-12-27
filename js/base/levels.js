// 楼的级数换号。仓库、小屋从七级并成五级，菜园从六级并成五级，仓库上头又开了第六级。
// 存档文件里一直写老号，玩的时候都是新号：还没更新的页面、旧备份读得懂，读写多少趟也不会换两次。
(function (G) {
  'use strict';

  const L = (G.Levels = {});
  // to[老的几级] 是新的几级，两级并一级的往上取；from[新的几级] 写成老的几级。老页面没有仓库第六级，写成满级，另在 over 里记一笔
  const TOP = 6;
  const STORE = { to: [0, 1, 2, 3, 4, 4, 5, 5], from: [0, 1, 2, 3, 5, 7, 7] };
  const MOVED = {
    storage: STORE, storage2: STORE, storage3: STORE,
    garden: { to: [0, 1, 2, 3, 3, 4, 5], from: [0, 1, 2, 4, 5, 6] },
    cottage: { to: [0, 1, 2, 2, 3, 3, 4, 5], from: [0, 1, 3, 5, 6, 7] },
  };
  const at = (list, n) => list[Math.max(0, Math.min(list.length - 1, Math.floor(n)))];

  /** 手里的一局，换成写进文件的样子。另起一份，不动传进来的。 */
  L.pack = (s) => {
    const buildings = Object.assign({}, s.buildings), over = {};
    for (const [id, q] of Object.entries(MOVED)) {
      if (buildings[id] === TOP || s.sites.some((c) => c.id === id && c.toLevel === TOP)) over[id] = 1;
      buildings[id] = at(q.from, buildings[id]);
    }
    const sites = s.sites.map((c) => (MOVED[c.id] ? Object.assign({}, c, { toLevel: at(MOVED[c.id].from, c.toLevel) }) : c));
    return Object.assign({}, s, { buildings, sites }, Object.keys(over).length ? { over } : {});
  };

  /** 文件里读出来的，补齐了字段以后，换成手里的样子，改在原处。正往上盖的一起换：换完就是眼下这一级的，当场算盖好；over 记过、工地却没了的，是老页面替她盖完了。 */
  L.unpack = (data) => {
    const b = data.buildings, over = data.over || {};
    delete data.over;
    for (const [id, q] of Object.entries(MOVED)) {
      const c = data.sites.find((o) => o.id === id);
      b[id] = at(q.to, b[id]);
      if (c) c.toLevel = at(q.to, c.toLevel);
      if (over[id] !== 1 || b[id] !== TOP - 1) continue;
      if (c) c.toLevel = TOP; else b[id] = TOP;
    }
    const done = data.sites.filter((c) => MOVED[c.id] && c.toLevel <= b[c.id]);
    data.sites = data.sites.filter((c) => !done.includes(c));
    if (done.some((c) => c.id === 'garden')) data.garden.ripe = true;      // 扩好就有一茬菜，见 village/building.js
  };
})(globalThis.G = globalThis.G || {});
