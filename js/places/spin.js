// 小屋转着看：存档里记的永远是朝北那一面，眼下看的是哪一面、就把坐标和朝向换算成哪一面。不依赖 DOM。
// 第几面 v：0 朝北（北墙在后头，正门在跟前）、1 朝东（左手是北）、2 朝南（正门开在后墙上）、3 朝西（左手是南）。
// 朝北朝南，几间屋横着排；朝东朝西，竖着排：远的在上头，当中隔 GAP 行，近的那间的后墙就立在这几行里，月洞门在墙上，从门里穿过去。
(function (G) {
  'use strict';

  const Sp = (G.Spin = {});
  const WAYS = ['down', 'left', 'up', 'right'];           // 朝向的次序同家具的 r：0 朝着镜头、1 朝左、2 背过去、3 朝右
  Sp.GAP = 7;                                             // 一道墙连墙头有多高，见 art/room.js
  /** 眼下看着哪一面。 */
  Sp.view = (s) => s.home.view || 0;

  // ---------- 朝向 ----------

  const turn = (r, v) => (((r - v) % 4) + 4) % 4;
  /** 人的朝向：朝北那面的，换成第 v 面看见的；undir 换回去。 */
  Sp.dir = (d, v) => WAYS[turn(WAYS.indexOf(d), v)];
  Sp.undir = (d, v) => WAYS[turn(WAYS.indexOf(d), -v)];
  /** 家具的朝向，写法见 places/decor.js。左右对翻的正面（4）只有朝北看才认得出，换个面看就当它正着。 */
  Sp.r = (id, r, v) => { const n = G.Decor.turns(id); return n === 1 ? 0 : n === 2 ? (r + v) % 2 : r === 4 ? (v ? turn(0, v) : 4) : turn(r, v); };
  Sp.unr = (id, r, v) => { const n = G.Decor.turns(id); return n === 1 ? 0 : n === 2 ? (r + v) % 2 : r === 4 ? (v ? turn(0, -v) : 4) : turn(r, -v); };

  // ---------- 转到一半 ----------

  /** 一段路 (x, y) 转 k 面（带小数）：正的顺着钟走。 */
  Sp.tilt = (x, y, k) => { const c = Math.cos(k * Math.PI / 2), s = Math.sin(k * Math.PI / 2); return { x: x * c - y * s, y: x * s + y * c }; };
  /**
   * 从 a 那一面往右手边转到 b 那一面，走了 t 成（0–1）：地上的一点画在离 hub 多远的地方（格）。hub 是绕着转的那一点，两样都是朝北的坐标。
   * 一间屋整块地转，里头谁离谁多远都不变；隔着的墙从一格慢慢拉开成 GAP 行，或者收回来。
   */
  Sp.between = (a, b, t, hub) => {
    const o = a.pt(hub.x, hub.y), q = b.pt(hub.x, hub.y);
    return (X, Y) => { const u = a.pt(X, Y), v = b.pt(X, Y), w = Sp.tilt(v.x - q.x, v.y - q.y, 1); return Sp.tilt((u.x - o.x) * (1 - t) + w.x * t, (u.y - o.y) * (1 - t) + w.y * t, -t); };
  };

  // ---------- 坐标 ----------

  /**
   * 朝着 v 看的整张图。p 是朝北那张的 { w, h, rooms, gates }（见 Decor.plan），doors 是朝北那面开在最底下那排的门。返回：
   * w h 几格宽、几格高；rooms 同 p.rooms 的次序，多了 y h；gates 一道道门洞占的格子 { x, y, w, h }，朝东朝西看的是一条穿过墙的道；
   * doors [{ x, y, inside 门里头那格, side 开在哪边 }]；
   * pt/unpt 一点换过来、换回去（格，带小数）；rect/unrect 一块地方；hang/unhang 墙上挂的。
   */
  Sp.frame = (p, v, doors) => {
    const { w: W, h: H } = p, side = v % 2 === 1, D = H - 3, GAP = Sp.GAP;
    // 朝东朝西的时候，X 换成第几行：一间一段，当中隔着的墙一段（一格拉成 GAP 行）
    const segs = [];
    let end = 2;
    if (side) (v === 1 ? p.rooms.slice().reverse() : p.rooms).forEach((q, i) => {
      if (i) { segs.push({ x: v === 1 ? q.x + q.w : q.x - 1, n: 1, at: end, m: GAP }); end += GAP; }
      segs.push({ x: q.x, n: q.w, at: end, m: q.w, id: q.id }); end += q.w;
    });
    const near = (off) => segs.reduce((a, b) => (off(b) < off(a) ? b : a));
    const row = (X) => { const g = near((q) => Math.max(q.x - X, X - q.x - q.n, 0)); return g.at + (v === 1 ? g.x + g.n - X : X - g.x) * g.m / g.n; };
    const col = (V) => { const g = near((q) => Math.max(q.at - V, V - q.at - q.m, 0)), d = (V - g.at) * g.n / g.m; return v === 1 ? g.x + g.n - d : g.x + d; };
    const f = { v, w: side ? H - 1 : W, h: side ? end + 1 : H };
    f.pt = (X, Y) => (side ? { x: v === 1 ? Y - 1 : H - Y, y: row(X) } : v ? { x: W - X, y: H + 1 - Y } : { x: X, y: Y });
    f.unpt = (x, y) => (side ? { x: col(y), y: v === 1 ? x + 1 : H - x } : v ? { x: W - x, y: H + 1 - y } : { x, y });
    const box = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
    f.rect = (o) => box(f.pt(o.x, o.y), f.pt(o.x + o.w, o.y + o.h));
    f.unrect = (o) => box(f.unpt(o.x, o.y), f.unpt(o.x + o.w, o.y + o.h));
    f.rooms = p.rooms.map((q) => Object.assign({}, q, f.rect({ x: q.x, y: 2, w: q.w, h: D })));
    f.gates = p.gates.map((g) => Object.assign({}, g, f.rect({ x: g.x, y: g.y, w: 1, h: 2 })));
    f.doors = (doors || []).map((d) => {
      const at = f.rect({ x: d.x, y: d.y - 1, w: 1, h: 1 }), on = Sp.dir('down', v), [dx, dy] = { down: [0, 1], right: [1, 0], up: [0, -1], left: [-1, 0] }[on];
      return { x: at.x + dx, y: at.y + dy, inside: { x: at.x, y: at.y }, side: on };
    });
    /** 墙上挂的 { x 沿着墙从哪儿起, y 高低, w, h, r 哪面墙, room 哪一间（东墙、西墙才记，正屋不记）}：不在后头这面墙上是 null。base 是墙根底下那一行。 */
    f.hang = (o) => {
      if ((o.r || 0) !== v) return null;
      const x = v === 1 ? o.x - 1 : v === 2 ? W - o.x - o.w : v === 3 ? H - o.x - o.w : o.x;
      return { x, y: o.y, w: o.w, h: o.h, base: side ? (f.rooms.find((q) => q.id === o.room) || f.rooms[0]).y : 2 };
    };
    /** 挂在隔墙上的 { x, y, w, h, r 0 正面 1 背面 }，b 是那道墙占的地方（见 Decor.slab）：换成眼下看见的，写法同 hang，low 是挂得矮；没朝着人的那面是 null。 */
    f.mount = (o, b) => {
      const q = f.rect(b), back = o.r === 1;
      return ((back ? 2 : 0) + b.r) % 4 === v ? { x: back ? q.x + q.w - o.x - o.w : q.x + o.x, y: o.y, w: o.w, h: o.h, base: q.y + 1, low: true } : null;
    };
    /** 反过来：眼下从第 x 格起、挂在 b 上的，是哪一面、从左头数第几格；这道墙正侧着就是 null。 */
    f.unmount = (o, b) => {
      const q = f.rect(b), r = (((v - b.r) % 4) + 4) % 4 / 2;
      return r % 1 ? null : { x: r ? q.x + q.w - o.x - o.w : o.x - q.x, y: 1, r };
    };
    f.unhang = (o) => {
      const x = v === 1 ? o.x + 1 : v === 2 ? W - o.x - o.w : v === 3 ? H - o.x - o.w : o.x, q = side && f.rooms.find((t) => t.y === o.base), out = { x, y: o.y, r: v };
      if (q && q !== f.rooms[0]) out.room = q.id;
      return out;
    };
    return f;
  };
})(globalThis.G = globalThis.G || {});
