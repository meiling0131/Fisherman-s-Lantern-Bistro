// 石窟里补墙的面板：上头是墙，底下摊着手里的碎片。拖到缺口上，或者先点碎片、再点缺口；对得上才嵌得住。规则在 places/sand.js，画在 art/sandlore.js。
(function (G) {
  'use strict';

  const P = G.Panels, Q = G.Grotto, A = G.GrottoArt, { W, H, HOLES } = A;
  const TRAY = 50, ORDER = [0, 2, 1], TRY = 0.45, GLOW = 1.1;          // 托盘多高（像素）；三面墙从左到右；放错了抖几秒、嵌上了亮几秒
  let cv = null, held = null, last = null, pic = { key: '' };          // 画布；拿在手里的 { i, x, y, x0, y0, drag }；刚放下的 { i, x, y, ok, at }；墙眼下的样子
  const now = () => performance.now() / 1000;
  const wall = () => P.cur.arg.id;
  const left = (s, w) => Q.SIZE - [0, 1, 2, 3].filter((k) => Q.placed(s, w * Q.SIZE + k)).length;
  const slot = (i) => [22 + (i % Q.SIZE) * 44, H + 26];

  P.define('grotto', {
    title: '石窟',
    sub: () => (ORDER.every((w) => Q.whole(G.state, w)) ? '三面都齐了' : '墙上缺的，都在沙里埋着'),
    cls: 'grotto-sheet',
    render: ({ id: w }) => {
      const s = G.state, n = left(s, w), hand = Q.loose(s, w).length, { name, lines } = Q.WALLS[w];
      return P.seg('wall', ORDER.map((k) => [k, `${Q.WALLS[k].name.slice(0, 2)} ${Q.SIZE - left(s, k)}/${Q.SIZE}${k !== w && Q.loose(s, k).length ? '<i class="dot"></i>' : ''}`]), w)
        + `<canvas class="mural" width="${W}" height="${n ? H + TRAY : H}" role="img" aria-label="${name}"></canvas>`
        + (n ? `<div class="note">${hand ? '拖到对得上的缺口里。先点碎片、再点缺口也行' : `还缺 ${n} 块。去沙里挖，挖到了再来`}</div>`
          : Q.told(s, w) ? `<div class="scrawl">${lines.filter((q) => !q[0]).map((q) => `<p>${G.UI.phrases(q[1])}</p>`).join('')}</div>`
            : '<div class="btns"><button class="act go" data-a="read">看墙角的字</button></div>');
    },
    on: (a, d, arg) => {
      if (a === 'wall') { arg.id = +d.v; held = last = null; P.redraw(); }
      if (a === 'read') { const w = arg.id; P.close(); Q.finish(G.state, w); }
    },
    onOpen: (body) => {
      const at = (e) => { const r = cv.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
      const near = (list, spot, x, y, rx, ry) => list.find((i) => Math.abs(x - spot(i)[0]) < rx && Math.abs(y - spot(i)[1]) < ry);
      /** 手里这块放在 (x, y)：对上了嵌进去，没对上抖两下掉回来，不在缺口上就搁回托盘。 */
      const drop = (x, y) => {
        const s = G.state, w = wall(), i = held.i, to = near([0, 1, 2, 3].map((k) => w * Q.SIZE + k).filter((k) => !Q.placed(s, k)), (k) => HOLES[k], x, y, 20, 18);
        held = null;
        if (to == null) return;
        last = { i, x: HOLES[to][0], y: HOLES[to][1], ok: to === i, at: now() };
        if (to !== i) { G.Audio.play('snap'); return; }
        Q.put(s, i);
        G.Audio.play(left(s, w) ? 'place' : 'stars');
        G.UI.refresh();
        P.redraw();
      };
      body.addEventListener('pointerdown', (e) => {
        if (e.target !== cv) return;
        const [x, y] = at(e), i = near(Q.loose(G.state, wall()), slot, x, y, 22, 25);
        if (i != null) { held = { i, x, y, x0: x, y0: y, drag: true, up: e.pointerType === 'touch' ? 16 : 0 }; cv.setPointerCapture(e.pointerId); G.Audio.play('piece'); }
        else if (held) drop(x, y);
      });
      body.addEventListener('pointermove', (e) => { if (held && held.drag) [held.x, held.y] = at(e); });
      const up = (e) => {
        if (!held || !held.drag) return;
        const [x, y] = at(e);
        held.drag = false;
        if (Math.hypot(x - held.x0, y - held.y0) > 6) drop(x, y - held.up);      // 没怎么动的是点了一下：还拿在手里，等着点缺口
      };
      body.addEventListener('pointerup', up);
      body.addEventListener('pointercancel', () => { held = null; });
    },
    onClose: () => { cv = held = last = null; },
    tick: () => {
      cv = P.cur.body.querySelector('.mural');
      const s = G.state, w = wall(), g = cv.getContext('2d'), t = now(), key = w + ':' + (s.towns.sand.bag.wall || 0), put = (i, x, y) => { const c = A.piece(i); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); };
      if (pic.key !== key) pic = { key, c: A.torn(w, (i) => Q.placed(s, i)) };
      g.clearRect(0, 0, W, H + TRAY);
      g.drawImage(pic.c, 0, 0);
      const age = last ? t - last.at : 9, all = !left(s, w);
      if (last && last.ok && age < GLOW) {                                  // 嵌上了，那一块亮一下；一面都齐了，一道光扫过去
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.pow(1 - age / GLOW, 2);
        put(last.i, last.x, last.y);
        g.globalAlpha = 0.16; g.fillStyle = '#ffd98a';
        if (all) for (let k = 0; k < 4; k++) g.fillRect(Math.round(age / GLOW * (W + 60)) - 60 + k * 6, 0, 36 - k * 12, H);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      }
      if (all) return;
      g.fillStyle = '#7a4c2c'; g.fillRect(0, H, W, TRAY); g.fillStyle = '#a8703f'; g.fillRect(2, H + 3, W - 4, TRAY - 5); g.fillStyle = '#c08a54'; g.fillRect(2, H + 3, W - 4, 1);
      if (held && !held.drag) { g.strokeStyle = `rgba(255,246,200,${0.55 + 0.35 * Math.sin(t * 6)})`; g.lineWidth = 2; for (let k = w * Q.SIZE; k < (w + 1) * Q.SIZE; k++) if (!Q.placed(s, k)) { const [x, y, rx, ry] = HOLES[k]; g.beginPath(); g.ellipse(x, y, rx + 1, ry + 1, 0, 0, 7); g.stroke(); } }
      const shy = last && !last.ok && age < TRY;
      for (const i of Q.loose(s, w)) if (!(held && held.i === i) && !(shy && last.i === i)) put(i, ...slot(i));
      if (shy) put(last.i, last.x + Math.sin(age * 50) * 3 * (1 - age / TRY), last.y);
      if (held) { if (held.drag) put(held.i, held.x, held.y - held.up); else { const [x, y] = slot(held.i); put(held.i, x, y - 5); } }
    },
  });
})(globalThis.G = globalThis.G || {});
