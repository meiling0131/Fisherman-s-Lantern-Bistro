// 和阿舟一起出门、一起过节的零碎画：地上的两双脚印、撑开的大伞、抬起来的胳膊；相册的布景还没到的时候，过节先垫一幅素的。手上的八样小事在 togetherhands.js。开了局才下载。
(function (G) {
  'use strict';

  const Px = G.Px, C = G.Color, A = (G.TogetherArt = {}), LINE = G.PAL.line;
  const memo = Px.memo();

  /** 一双脚印，她的小一点。 */
  A.feet = (her) => memo('feet' + her, () => {
    const b = Px.brush(12, 9), ink = her ? '#d8506a' : '#3f6fb0', pale = her ? '#ffd0d8' : '#cfe4ff', n = her ? 0 : 1;
    for (const [x, y] of [[1, 1], [7, 0]]) b.r(x, y, 4, 7 + n, ink).r(x + 1, y + 1, 2, 3 + n, pale).r(x + 1, y + 5 + n, 2, 1, pale);
    return b.c;
  });
  A.glow = Px.halo([[0, '255,226,130', 0.75], [0.5, '255,206,90', 0.34], [1, '255,190,70', 0]]);

  /** 撑开的一把大伞，伞柄在正中底下；left 是往左歪。 */
  A.umbrella = (left) => memo('umbrella' + left, () => {
    const b = Px.brush(36, 30), red = '#d8523e', lit = '#f08a5a', dark = '#a8362e';
    b.r(17, 10, 2, 18, '#8a5a36').r(17, 27, 4, 2, '#6b4226');
    for (let y = 0; y < 13; y++) { const w = Math.round(Math.sqrt(1 - Math.pow((13 - y) / 13.6, 2)) * 17); b.r(18 - w, y, w * 2, 1, y < 3 ? lit : y > 10 ? dark : red); }
    for (const x of [6, 12, 24, 30]) b.line(18, 0, x, 12, dark);
    for (const [x, y] of [[9, 7], [15, 5], [21, 6], [27, 8]]) b.r(x, y, 2, 2, '#ffe2a8');
    b.r(17, 0, 2, 1, '#6b4226');
    const c = Px.out(b), t = Px.make(c.width + 8, c.height), g = t.getContext('2d');
    for (let y = 0; y < c.height; y++) g.drawImage(c, 0, y, c.width, 1, 4 + Math.round((y - c.height / 2) * (left ? 0.24 : -0.24)), y, c.width, 1);
    return t;
  });

  /** 抬起来的一只胳膊，从肩膀 (x, y) 画到 (x + dx, y + dy)：袖子是衣裳的颜色，末了露出手。 */
  A.arm = (g, look, x, y, dx, dy) => {
    const pal = G.Sprites.pal(look), sleeve = look.cape ? pal.y : pal.j && pal.j !== 'bare' ? pal.j : pal.c, n = Math.max(Math.abs(dx), Math.abs(dy)), at = (i) => [Math.round(x + dx * i / n), Math.round(y + dy * i / n)];
    g.fillStyle = LINE;
    for (let i = 0; i <= n; i++) { const [px, py] = at(i); g.fillRect(px - 1, py, 4, 2); g.fillRect(px, py - 1, 2, 4); }
    for (let i = 0; i <= n; i++) { const [px, py] = at(i); g.fillStyle = i > n - 2 ? pal.s : sleeve; g.fillRect(px, py, 2, 2); }
  };

  // ---------- 素布景 ----------
  /** 相册的布景没到以前：一片暖色，两个人并肩站着。样子同 G.AlbumArt.draw。 */
  A.plain = (g, W, H, slot, o, t) => {
    const s = G.state, night = s.clock >= 18.5, S = G.Sprites, gy = Math.round(H * 0.7), key = [W, H, night].join();
    if (!A.plain.sheet || A.plain.key !== key) {
      const b = Px.brush(W, H);
      b.put(Px.bands(W, H, night ? ['#1b2350', '#2c3468', '#57457a'] : ['#fbe6bc', '#f7cf98', '#eab27c'], 0.3), 0, 0).r(0, gy, W, H, night ? '#241c40' : '#c98f5e');
      A.plain.sheet = b.c; A.plain.key = key;
    }
    g.drawImage(A.plain.sheet, 0, 0);
    [[S.her(s), -17, 0], [S.him(s), 17, 1]].forEach(([look, dx, i]) => {
      const c = S.char(look).down[0], y = gy + 6 - (Math.sin(t * 2 + i * 2) > 0.4 ? 1 : 0);
      g.drawImage(c, Math.round(W / 2 + dx - c.width), y - c.height * 2, c.width * 2, c.height * 2);
    });
  };
  /** 过节说话时背后的那一幅。 */
  A.behind = (g, W, H, slot, o, t) => (G.AlbumArt && G.AlbumArt.draw || A.plain)(g, W, H, slot, o, t);

  A.kit = { memo, C };
})(globalThis.G = globalThis.G || {});
