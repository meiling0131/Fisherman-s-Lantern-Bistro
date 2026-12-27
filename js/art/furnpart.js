// 隔墙的画：横着的看见一面墙，跟着房间的墙纸；竖着的看见一溜墙头。摆在哪、挂什么在 places/decor.js。开局以后才下来，没到以前盖着布。
(function (G) {
  'use strict';

  const A = G.DecorArt, PAL = G.PAL, { WOODL, HI } = A.kit.LIT, WOOD = PAL.wood, WOODD = PAL.woodDark;
  const H = G.Home.PART, CAP = 7, SKIRT = 8;            // 连墙头多高，墙头多厚，护墙板多高（像素）
  const TOP = '#7d5238', EDGE = '#a8764c';               // 墙头的颜色，跟屋子四边的一样

  /** 横着的一道，n 格宽，paper 是哪张墙纸（空串是白灰墙）。 */
  function wide(b, n, paper) {
    const W = n * G.TILE, y0 = CAP + 3, y1 = H - SKIRT - 1;
    (A.PAPERS[paper] || G.Room.LIME)((x, y, w, h, c) => { const a = Math.max(y, y0), z = Math.min(y + h, y1 + 1); if (z > a) b.r(x, a, w, z - a, c); }, 0, W, y0, y1, 1);
    b.r(0, y0, W, 2, 'rgba(58,36,52,0.16)');
    b.r(0, 0, W, CAP, TOP).r(0, 0, W, 1, EDGE).r(0, CAP - 1, W, 1, '#5a3520').r(0, CAP, W, 3, WOODL).r(0, CAP, W, 1, HI).r(0, CAP + 2, W, 1, WOODD);
    b.r(0, H - SKIRT, W, SKIRT, '#c08a54');
    for (let x = 3; x < W; x += 7) b.r(x, H - SKIRT + 2, 1, SKIRT - 4, '#a0703f').r(x + 1, H - SKIRT + 2, 1, SKIRT - 4, '#d3a06a');
    b.r(0, H - SKIRT, W, 2, WOODL).r(0, H - SKIRT, W, 1, HI).r(0, H - 2, W, 2, WOODD);
    for (const x of [0, W - 3]) b.r(x, CAP, 3, H - CAP, WOOD).r(x, CAP, 1, H - CAP, WOODL).r(x + 2, CAP, 1, H - CAP, WOODD);      // 两头的木柱
  }
  /** 竖着的一道，侧着看：一溜墙头，跟前露出那一头的窄边。 */
  function thin(b, n) {
    const L = n * G.TILE, h = H - CAP;
    b.r(0, 0, 8, L, TOP).r(0, 0, 8, 1, EDGE).r(0, 0, 1, L, EDGE).r(7, 0, 1, L, '#5a3520');
    b.r(0, L, 8, h, WOOD).r(0, L, 1, h, WOODL).r(7, L, 1, h, WOODD).r(0, L, 8, 1, '#5a3520').r(2, L + 4, 4, h - 14, '#a86a3a').r(2, L + 4, 1, h - 14, WOODD).r(0, L + h - 2, 8, 2, WOODD);
  }
  /** 眼下贴的是哪张墙纸：正试着的那张也算。 */
  const paper = (s) => { const t = G.Render && G.Render.trying; return (t && t.paper != null ? t.paper : s && s.home.wall) || ''; };

  const art = {}, side = {}, vary = {};
  for (const id of Object.keys(G.FURNITURE)) {
    const f = G.FURNITURE[id];
    if (!f.part) continue;
    art[id] = [f.w * G.TILE, H, (b, step, p) => wide(b, f.w, p)];
    side[id] = { l: [8, f.w * G.TILE + H - CAP, (b) => thin(b, f.w)] };
    vary[id] = paper;
  }
  A.add(art, vary);
  A.sides(side);
})(globalThis.G = globalThis.G || {});
