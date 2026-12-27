// 敲锣那一场的画：锣架、锣槌、手里拎的纸包、头顶上的小碗、荡开的锣声。开了局才下载。什么时候画在哪儿，见 ui/hawk.js。
(function (G) {
  'use strict';

  const A = (G.HawkArt = {}), Px = G.Px, C = G.Color, memo = Px.memo(), { out } = Px;
  const POST = ['#c8453a', '#e8705a', '#8f2c2c'], BRASS = ['#d99a2e', '#f2c84a', '#fff0a8', '#9a6420'], ROPE = '#e8c890';

  /** 锣架，脚底是画布下沿，锣心在 (AX, AY)。dx 锣荡开几像素，lit 刚挨了一下，亮的。 */
  A.stand = (dx, lit) => memo(`stand${dx}:${lit}`, () => {
    const b = Px.brush(28, 34), [mid, hi, top, rim] = lit ? BRASS.map((c) => C.lit(c, 0.35)) : BRASS, x = 14 + dx;
    b.r(1, 2, 26, 3, POST[0]).r(1, 2, 26, 1, POST[1]).r(1, 4, 26, 1, POST[2]).r(0, 1, 2, 2, POST[1]).r(26, 1, 2, 2, POST[1]);                 // 横梁，两头翘起来
    for (const u of [3, 23]) b.r(u, 5, 2, 25, POST[0]).r(u, 5, 1, 25, POST[1]).r(u - 2, 30, 6, 2, POST[2]).r(u - 1, 29, 4, 1, POST[0]);       // 两根柱子，底下是脚
    b.r(5, 27, 18, 1, POST[2]);
    b.line(11, 5, x - 3, 10, ROPE).line(16, 5, x + 2, 10, ROPE);
    b.ell(x, 17, 8, 8, rim).ell(x, 17, 7, 7, mid).ell(x - 1, 16, 5, 5, hi).ell(x, 17, 2.6, 2.6, mid).ell(x - 0.6, 16.4, 1.6, 1.6, top);     // 锣：一圈边，当心一个鼓包
    b.r(x - 5, 12, 2, 1, top).r(x - 6, 13, 1, 2, top);
    return out(b);
  });
  A.AX = 15; A.AY = 18;                        // 描过边，往里挪了一像素

  /** 锣槌：up 举起来了，不然是敲在锣上。柄尾在 (1, 12) 上下。 */
  A.mallet = (up) => memo('mallet' + up, () => {
    const b = Px.brush(13, 13);
    if (up) b.line(1, 11, 5, 4, '#a87848').line(2, 11, 6, 4, '#7a5230').r(4, 0, 5, 5, '#e2483a').r(4, 0, 5, 1, '#ff8a6a').r(5, 4, 3, 1, '#a82c28');
    else b.line(1, 9, 7, 8, '#a87848').line(1, 10, 7, 9, '#7a5230').r(7, 5, 5, 6, '#e2483a').r(7, 5, 5, 1, '#ff8a6a').r(8, 10, 3, 1, '#a82c28');
    return out(b);
  });

  /** 拎在手里的纸包：牛皮纸，红绳扎个十字，绳头打个圈好拎。 */
  A.parcel = () => memo('parcel', () => out(Px.brush(9, 11).r(3, 0, 3, 1, '#e2483a').p(2, 1, '#e2483a').p(6, 1, '#e2483a').r(3, 2, 3, 1, '#e2483a')
    .r(1, 3, 7, 7, '#d9a868').r(0, 4, 9, 5, '#d9a868').r(1, 3, 6, 1, '#f0cc94').r(0, 4, 1, 4, '#f0cc94').r(1, 9, 7, 1, '#a87840').r(8, 5, 1, 4, '#a87840').r(4, 3, 1, 7, '#e2483a').r(0, 6, 9, 1, '#e2483a')));

  /** 头顶上的小碗：还没轮到的。f 是热气飘到哪一拍，bare 是还没有菜。 */
  A.bowl = (f, bare) => memo(`bowl${f}:${bare}`, () => {
    const b = Px.brush(9, 7);
    b.r(0, 3, 9, 1, '#ffffff').r(1, 4, 7, 1, '#5f8fc8').r(1, 5, 7, 1, '#dfe9f2').r(3, 6, 3, 1, '#b8cbdc');
    if (!bare) b.r(2, 2, 5, 1, '#f2c84a').r(f ? 3 : 4, 1, 3, 1, '#ffe27a');
    return out(b);
  });

  /** 锣声：从 (x, y) 荡开几圈，k 是荡到几成。 */
  A.wave = (g, x, y, k, far) => {
    for (let i = 0; i < 3; i++) {
      const u = k * 1.35 - i * 0.18;
      if (u <= 0 || u >= 1) continue;
      const r = 9 + u * far, n = Math.max(14, Math.round(r * 1.5));
      g.fillStyle = `rgba(255,232,140,${(0.75 * (1 - u)).toFixed(3)})`;
      for (let j = 0; j < n; j++) if ((j + i) % 3) { const a = (j / n) * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.82), 1, 1); }
    }
  };

  // ---------- 面板、横幅上的小图标 ----------
  G.Icons.defineMap('gong', [
    '.rRRRRRRRRRRr.', 'r............r', '.r..w....w..r.', '.r.w.bbbb.w.r.', '.r..bggggb..r.', '.r.bgGGGggb.r.', '.r.bgGyygGb.r.', '.r.bgGyygGb.r.', '.r.bggGGggb.r.', '.r..bggggb..r.', '.r...bbbb...r.', '.r..........r.', 'rRr........rRr', '..............'],
  { r: '#a8352c', R: '#e8604a', w: '#e8c890', b: BRASS[3], g: BRASS[0], G: BRASS[1], y: BRASS[2] });
})(globalThis.G = globalThis.G || {});
