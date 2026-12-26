// 村里的人和他们头顶上的：老板娘、客人、街坊、阿舟、馋猫排进画面；头顶的气泡和耐心条，工地、灶上的进度条，哪里有东西可收。
// 别处要冒个气泡、画条进度，用 G.Render.bubble / remind / bar / badge。
(function (G) {
  'use strict';

  const F = (G.Folk = {});
  const R = G.Render, { wg, list, sx, sy, onScreen, queue } = R, S = G.Sprites, X = G.Extras, PAL = G.PAL, TILE = G.TILE;

  // ---------- 气泡、进度条 ----------
  const art = G.Px.memo();
  const plate = (gold) => art(gold, () => {
    const [col, low] = gold ? ['#ffe27a', '#e8b23a'] : ['#fff8e8', '#eadfc8'];
    return G.Px.out(G.Px.brush(20, 22).r(1, 0, 18, 20, col).r(0, 1, 20, 18, col).r(8, 20, 4, 1, col).r(9, 21, 2, 1, col).r(1, 18, 18, 1, low));
  });
  /** 一个气泡，(x, y) 是它上沿的正中（画面里）。gold：金色的，菜好了、催得急；icon：里头画什么。 */
  R.bubble = (x, y, gold, icon) => {
    wg.drawImage(plate(!!gold), x - 11, y);
    if (icon) wg.drawImage(G.Icons.get(icon), x - 8, y + 1);
  };
  /** 世界里 (x, top) 那儿飘个气泡，提醒这里有东西可收。 */
  R.remind = (x, top, icon, gold) => { if (onScreen(x - 12, top - 6, 24, 30)) R.bubble(sx(x), sy(top) - 2 + Math.round(Math.sin(R.time * 4) * 1.5), gold, icon); };
  /** 气泡角上的数。 */
  R.badge = (x, y, n) => {
    const w = String(n).length * 4 + 3;
    wg.fillStyle = PAL.line; wg.fillRect(x - w, y, w, 9);
    wg.fillStyle = '#c8553d'; wg.fillRect(x - w + 1, y + 1, w - 2, 7);
    G.Room.digits({ p: (px, py, col) => { wg.fillStyle = col; wg.fillRect(px, py, 1, 1); } }, String(n), x - w + 2, y + 2, '#fff8e8');
  };
  /** 一条进度，走了 frac 成。不给颜色就是耐心条：从绿到黄到红。粗一点的上头带一道亮边。 */
  R.bar = (x, y, w, frac, col, h = 2) => {
    const k = Math.max(1, Math.round(w * G.clamp(frac, 0, 1)));
    wg.fillStyle = PAL.line; wg.fillRect(x - 1, y - 1, w + 2, h + 2);
    wg.fillStyle = '#6b5560'; wg.fillRect(x, y, w, h);
    wg.fillStyle = col || (frac > 0.5 ? '#6fbf55' : frac > 0.25 ? '#f2c03a' : '#e2483a'); wg.fillRect(x, y, k, h);
    if (h > 2) { wg.fillStyle = '#ffe9a0'; wg.fillRect(x, y, k, 1); }
  };

  // ---------- 排进画面的人 ----------
  const SIT = { sit: true }, SEATED = ['decide', 'wait', 'eat'];
  function customers() {
    for (const c of G.customers) {
      const t = G.map.restaurant.tables[c.table];
      if (!c.lookObj) c.lookObj = c.home ? S.him(G.state) : c.pupil ? S.pupil(c.pupil) : c.town ? G.TownArt.stranger(c.town, c.seed) : S.look(c.seed);
      queue(c.actor, c.lookObj, SEATED.includes(c.state) ? SIT : null);
      if (c.state === 'eat' && t && G.Icons.has(c.order)) list.push({ sort: (t.y + 1) * TILE, c: G.Icons.get(c.order), x: t.x * TILE, y: t.y * TILE - 6 });
    }
  }
  /** 街坊。从海上看村子的时候也画。 */
  F.residents = () => {
    for (const n of G.npcs) {
      if (n.inside || n.customer || n.soak) continue;         // 进屋了；在小馆吃饭时跟客人一起画；泡在温泉里的见 view/bathshow.js
      const job = n.res.job || '';
      if (n.lookJob !== job) { n.lookObj = S.jobLook(S.look(n.res.look), n.res.job); n.lookJob = job; }
      queue(n.actor, n.lookObj, { carry: n.actor.carry });
    }
  };
  let left = false;                           // 馋猫脸朝哪边
  function cat() {
    const c = G.Events.cat;
    if (!c || c.state === 'home') return;                     // 住下的归 ui/cats.js 画
    const a = c.actor, pose = a.moving ? 'walk' : c.state === 'wait' ? 'back' : 'front';
    if (a.dir === 'left' || a.dir === 'right') left = a.dir === 'left';
    if (!onScreen(a.x - 12, a.y - 20, 24, 24)) return;
    const q = X.cat(pose, Math.floor(a.anim * 9) % 2, pose === 'walk' && left), x = Math.round(a.x - q.width / 2), y = Math.round(a.y - q.height + 2);
    R.ellipse(sx(a.x), sy(a.y), 6, 2, PAL.shadow);
    list.push({ sort: a.y, c: q, x, y });
    if (G.Icons.has(c.dish)) list.push({ sort: a.y + 0.1, c: G.Icons.get(c.dish), x: x + (left ? -9 : q.width - 7), y: y - 2 });
  }
  /** 老板娘；在村里还有客人、街坊、阿舟、馋猫。 */
  F.queue = () => {
    const p = G.player;
    if (!G.Bath.bathing) queue(p, S.her(G.state), Object.assign({ carry: p.carry, carry2: p.carry2 }, R.perch && R.perch()));
    if (G.Town.at) return;
    customers();
    F.residents();
    if (G.Tale.zhou && !G.Bath.mate) queue(G.Tale.zhou.actor, S.him(G.state, G.Zhou.carry(G.state)));
    cat();
  };

  // ---------- 头顶上的 ----------
  /** 点了菜等着的：想吃什么、上不上得了、还能等多久。 */
  function waiting(c, x, y) {
    const cooking = !c.order && c.stage === 'cooking', want = c.want || (c.hint === 'soup' ? 'pot' : c.hint);
    const bob = c.server || cooking ? 0 : Math.floor(R.time * (c.order ? 4 : 2) + c.id) % 2, top = y - 47 - bob;
    if (c.server) wg.globalAlpha = 0.6;                       // 已经有人去上菜了
    R.bubble(x, top, c.order, c.order);
    if (c.order) {
      if (c.fine) wg.drawImage(X.mark('fine'), x + 3, top + 11);
    } else if (want) {
      wg.drawImage(G.Icons.get(want), x - 8, top + 1 - (cooking ? Math.floor(R.time * 6 + c.id) % 2 : 0));      // 灶上做着：菜跟着锅颠
      if (cooking) for (let i = 0; i < 3; i++) { wg.fillStyle = 'rgba(255,255,255,0.9)'; wg.fillRect(x - 6 + i * 5 + Math.round(Math.sin(R.time * 5 + i * 2)), top - 3 - Math.floor((R.time * 6 + i * 2) % 5), 2, 2); }
      else wg.drawImage(X.mark(c.hint ? 'maybe' : c.stage === 'lack' ? 'none' : 'todo'), x + 2, top + 10);
    } else {                                                  // 一样都点不到：空盘子加一个红色叹号
      wg.fillStyle = '#d6c8ac'; wg.fillRect(x - 6, top + 11, 9, 2);
      wg.fillStyle = '#efe4cc'; wg.fillRect(x - 5, top + 9, 7, 2);
      wg.fillStyle = '#e2483a'; wg.fillRect(x + 4, top + 4, 2, 5); wg.fillRect(x + 4, top + 11, 2, 2);
    }
    wg.globalAlpha = 1;
    if (c.special || c.mood || c.guest) wg.drawImage(X.mark(c.special ? 'star' : c.mood || 'guest'), x - 14, top - 3);
    if (c.server || G.player.orders.includes(c)) {            // 记下了：绿底一个勾
      wg.fillStyle = '#317444'; wg.fillRect(x + 4, y - 49, 10, 10);
      wg.fillStyle = '#fff8d2'; for (let i = 0; i < 7; i++) wg.fillRect(x + 6 + i, y - 43 - Math.abs(i - 2), 1, 2);
    }
    if (!c.home) R.bar(x - 8, top + 17, 16, c.patience / c.patienceMax);
  }
  function guests() {
    for (const c of G.customers) {
      const a = c.actor, x = sx(a.x), y = sy(a.y);
      if (!onScreen(a.x - 12, a.y - 52, 24, 54) || !G.Sim.seen(a)) continue;
      if (c.state === 'queue') R.bar(x - 6, y - 28, 12, c.patience / c.patienceMax);
      else if (c.state === 'wait') waiting(c, x, y);
      else if (c.state === 'decide') {
        R.bubble(x, y - 47);
        wg.fillStyle = PAL.line;
        for (let i = 0; i <= Math.floor(R.time * 3) % 3; i++) wg.fillRect(x - 5 + i * 4, y - 37, 2, 2);
      }
    }
  }
  /** 灶眼和老汤锅上方的小进度条。 */
  function stove() {
    const s = G.state, r = G.map.restaurant, x0 = r.ox * TILE, y0 = r.oy * TILE - 20, { slots } = G.stoveDef(s);
    if (G.Sim.where() !== 'one' || !onScreen(x0, y0, 48, 8)) return;
    const bar = (x, w, q) => R.bar(sx(x - w / 2), sy(y0), w, q, '#ffc44d');
    s.stove.slots.slice(0, slots).forEach((q, i) => { if (q) bar(Math.round(x0 + ((i + 0.5) * 32) / slots), slots > 2 ? 6 : 10, q.t / q.dur); });
    if (s.pot.n) bar(x0 + 40, 10, s.pot.t / G.Pot.TIME);      // 老汤锅在灶台右边那一格
  }
  /** 工地上方的进度条；菜园熟了、笼子和机器的箱子过半了、船要的货齐了，飘个气泡。 */
  function sites() {
    const s = G.state, A = G.Auto, going = (id) => G.Building.site(s, id);
    for (const { id } of G.Building.sites(s)) {
      const { x, top } = G.Works.siteAt(id);
      if (!onScreen(x - 32, top - 10, 64, 20)) continue;
      if (!G.map.plots[id]) wg.drawImage(G.Icons.get('hammer'), sx(x) - 31, sy(top) - 7);
      R.bar(sx(x) - 12, sy(top), 24, G.Building.progress(s, id) || 0, '#ffc44d', 3);
    }
    if (s.buildings.garden > 0 && s.garden.ripe && !going('garden')) { const g = G.map.plots.garden; R.remind((g.x + g.w / 2) * TILE, g.y * TILE - 20, 'veg'); }
    // 接上运输线的自己会送走，不用管
    const caught = G.Trap.count(s), full = G.Trap.cap(s);
    if (caught * 2 >= full && !A.linked(s, 'trap')) { const o = G.Sim.nearTrap(); R.remind((o.x + 0.5) * TILE, o.y * TILE - 32, 'crucian', caught >= full); }
    for (const id of A.IDS) {
      const n = A.count(s, id), cap = A.cap(s, id);
      if (!s.buildings[id] || n * 2 < cap || A.linked(s, id) || going(id)) continue;
      const q = G.Works.boxAt(id), box = A.box(s, id);
      R.remind(q.x, q.y - 34, Object.keys(box).sort((a, b) => box[b] - box[a])[0], n >= cap);
    }
    const crate = !G.Water.sail && s.daily.boat.list.find((q, i) => G.Boat.ready(s, i)), boat = crate && G.map.objects.find((q) => q.kind === 'boat');
    if (boat) R.remind((boat.x + 0.5) * TILE, boat.y * TILE - 26, crate.sp || 'gift', true);
  }
  /** 馋猫盯上了哪道菜。 */
  function eyeing() {
    const c = G.Events.cat;
    if (!c || c.state !== 'wait' || !G.Sim.seen(c.actor)) return;
    const x = sx(c.actor.x), y = sy(c.actor.y) - 38 - Math.floor(R.time * 4) % 2;
    R.bubble(x, y, false, G.DISH_ORDER.find((id) => G.state.dishes[id] > 0));
    R.bar(x - 8, y + 17, 16, c.t / G.Events.CAT_WAIT);
  }
  /** 灶上、工地、客人、馋猫头顶的，画在所有人上头。 */
  F.bubbles = () => { stove(); sites(); guests(); eyeing(); };
})(globalThis.G = globalThis.G || {});
