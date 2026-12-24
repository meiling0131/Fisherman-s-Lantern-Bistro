// 外镇的地图：把登记里的字符画铺成一张地图，和村子的地图同一种结构，寻路、抓鱼、画面照用。不依赖 DOM。
// 一个字一格，多大都行。最上面四行、最下面三行、左右两边留给远景，走不进去，顶栏和按钮挡住的也只是风景。
// 登记里的 map 写在各镇自己的文件里（places/sand.js、places/snow.js），每一项是：
//   rows 地形；tree 图上的 p 是哪种树；start 下车站的地方；visits 支线讲到了才在的人
//   things 房子、摊子、人：w、h 占几格（不写是 1），tall 比占的地高出多少像素；act 点了做什么，stands 站在哪几格够得着
//     flat 走得上去：不写 tall 是铺在地上的（毯子、梯子），写了是搭在头顶上的（葡萄架），人走到底下会淡下去
//     sort 跟人比前后时算在第几行（桥面写桥的北沿：桥上的人都压在它上头，桥后头的船被它挡住），不写照它的脚底
//     open、shut、when 看那一片开没开、故事到没到，见 places/outing.js；seen 是没开的时候也摆着，只是点不着
//     wet 摆在水里的（停着的船、水车），不写就只许摆在陆上；icon 动作键上画什么，不写照 act 来
//   posts 灯柱；lights 灯 [x, y, 多亮, 往上挪几个像素, 哪一片开了才点]；wander 过路人爱去的地方 [x, y, 哪一片开了才去]；fest 过节在哪块空地摆一件
//   strung 过节的彩串沿着房檐、棚檐拉过去：foot 是那排房子脚下那一行，at 是绳子拐弯的地方（像素）
//   rise(x, y) 脚下的地抬高多少（像素），拱桥用：站在上头的人和东西照着往上画，路还是平着走；不写是平地
(function (G) {
  'use strict';

  const TILE = G.TILE, T = G.T, Z = G.Z;
  const M = (G.TownMap = { ARCH: 3 });       // 石桥那几格的 deck 写几

  /** 一样东西跟前能站的几格，近的写在前头。 */
  M.at = (...list) => list.map(([x, y]) => ({ x, y }));
  // 村里的模块要问的那些，外头都没有：一座远在天边的小馆，谁也够不着
  M.NOWHERE = { ox: -99, oy: -99, w: 0, h: 0, stage: 'A', tables: [], door: [{ x: -99, y: -99 }, { x: -98, y: -99 }], sign: { x: -99, y: -99 }, stoveStand: { x: -99, y: -99 }, chefStand: { x: -99, y: -99 }, pickup: [], queue: [] };

  // ^ 远景 . 地面 : 路 ~ 浅水 w 深水 c 水渠（没有鱼） o 深水（没有鱼） = 水上的板桥 b 石桥：桥上走人，桥底下过船，样子画在美术里 i 冰面 s 温泉 r 石头 p 树 # 走不上去的坡和崖，画在美术的 land 里
  /** state 给了就照那一天打扮。 */
  M.build = (id, state) => {
    const town = G.TOWNS[id], d = town.map, rows = d.rows, h = rows.length, w = rows[0].length, layer = () => new Uint8Array(w * h);
    const map = {
      town: id, w, h, terrain: layer(), zone: layer(), deck: layer(), blocked: layer(), slow: layer(),
      slick: layer(),                            // 冰面：走上去滑得快
      hot: layer(),                              // 温泉
      far: layer(),                              // 远景
      objects: [], lights: [], zoneTiles: {},
      plots: {}, border: [], trees: [], rocks: [], restaurant: M.NOWHERE, pier: { x: -99, reach: 0, level: 0 },
      decor: { fest: d.fest }, rise: d.rise || null,
      strung: d.strung.at.map(([px, py]) => ({ px, py, foot: d.strung.foot * TILE - 0.5 })),
      spots: { start: d.start, wander: M.at(...d.wander.filter((p) => G.Outing.shown(state, id, { open: p[2] }))), spawn: [d.start] },
    };
    const add = (o) => {
      o.w = o.w || 1; o.h = o.h || 1;
      if (!o.flat) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) map.blocked[y * w + x] = 1;
      map.objects.push(o);
    };
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      const i = y * w + x;
      if (c === ':') map.terrain[i] = T.DIRT;
      else if (c === '~') { map.terrain[i] = T.SHALLOW; map.zone[i] = Z.POOL; }
      else if (c === 'w') { map.terrain[i] = T.DEEP; map.zone[i] = Z.POOL_DEEP; }
      else if (c === 'c') map.terrain[i] = T.SHALLOW;
      else if (c === 'o') map.terrain[i] = T.DEEP;
      else if (c === '=') { map.terrain[i] = T.SHALLOW; map.deck[i] = 1; }
      else if (c === 'b') { map.terrain[i] = T.SHALLOW; map.deck[i] = M.ARCH; }
      else if (c === 's') { map.terrain[i] = T.SHALLOW; map.hot[i] = 1; }
      else if (c === 'i') map.slick[i] = 1;
      else if (c === '#') map.blocked[i] = 1;
      else if (c === '^') { map.far[i] = 1; map.blocked[i] = 1; }
      else if (c === 'p') add({ kind: d.tree, x, y, tall: 26, v: Math.floor(G.hash2(x * 3, y * 5) * 3) });
      else if (c === 'r') add({ kind: 'boulder', x, y, tall: 2, v: Math.floor(G.hash2(x, y) * 3) });
    }));
    for (const t of d.things) {
      const on = G.Outing.shown(state, id, t);
      if (on || t.seen) add(Object.assign({}, t, !on ? { act: '' } : t.act === 'branch' ? { open: !!(state && state.branch[id]) } : {}));
    }
    for (const t of state ? d.visits.filter((q) => G.Side.sight(state)[q.id]) : []) add(Object.assign({ kind: 'folk', act: 'chat' }, t));
    for (const [x, y] of d.posts) add({ kind: 'post', x, y, tall: 18 });
    for (const [x, y, r, dy] of d.lights.filter((p) => G.Outing.shown(state, id, { open: p[4] }))) map.lights.push({ x: x * TILE + 8, y: y * TILE + 8 + dy, r, in: false });
    for (const [x, y] of d.posts) map.lights.push({ x: x * TILE + 8, y: y * TILE - 6, r: 46, in: false });
    const dress = state ? G.Fest.dress(state) : '', f = d.fest;
    if (dress) {
      for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) map.blocked[y * w + x] = 1;
      map.lights.push({ x: (f.x + f.w / 2) * TILE, y: f.y * TILE - 6, r: 44, in: false });
      if (dress !== 'qingming' && dress !== 'dragon') d.strung.at.forEach((b, i, all) => { const a = all[i - 1]; if (a) map.lights.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + 12, r: 34, in: false }); });      // 这两个节挂的不是灯
    }
    for (const name of G.ZONE_NAMES) if (name !== 'none') map.zoneTiles[name] = [];
    for (let i = 0; i < w * h; i++) if (map.zone[i]) map.zoneTiles[G.ZONE_NAMES[map.zone[i]]].push(i);
    if (state) G.Outing.dress(map, id, state);
    return map;
  };
})(globalThis.G = globalThis.G || {});
