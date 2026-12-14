// 像素绘制工具：小画布、字符画、整数图元、自动描边、翻转。
(function (G) {
  'use strict';

  const Px = (G.Px = {});

  Px.make = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0);
    c.height = Math.max(1, h | 0);
    c.getContext('2d').imageSmoothingEnabled = false;
    return c;
  };

  /** 字符画转画布。rows 是等宽字符串数组，pal 是字符到颜色的表；'.' 和空格透明。 */
  Px.map = (rows, pal) => {
    const h = rows.length;
    const w = Math.max(...rows.map((r) => r.length));
    const c = Px.make(w, h);
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
    return c;
  };

  /**
   * 画笔：一组只画整数像素的图元。
   * const b = Px.brush(w, h); b.r(...); b.ell(...); 之后用 b.c 取画布。
   */
  Px.brush = (w, h) => {
    const c = Px.make(w, h);
    const g = c.getContext('2d');
    const b = {
      c, g, w: c.width, h: c.height,
      p(x, y, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, 1, 1); return b; },
      r(x, y, rw, rh, col) { g.fillStyle = col; g.fillRect(x | 0, y | 0, rw | 0, rh | 0); return b; },
      /** 实心椭圆（像素精确）。 */
      ell(cx, cy, rx, ry, col) {
        g.fillStyle = col;
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
          const t = (y + 0.5 - cy) / ry;
          if (Math.abs(t) > 1) continue;
          const half = rx * Math.sqrt(1 - t * t);
          const x0 = Math.round(cx - half), x1 = Math.round(cx + half);
          if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
        }
        return b;
      },
      /** 直线。 */
      line(x0, y0, x1, y1, col) {
        g.fillStyle = col;
        x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy;
        for (;;) {
          g.fillRect(x0, y0, 1, 1);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * err;
          if (e2 >= dy) { err += dy; x0 += sx; }
          if (e2 <= dx) { err += dx; y0 += sy; }
        }
        return b;
      },
      /** 擦掉一块。 */
      clear(x, y, rw, rh) { g.clearRect(x | 0, y | 0, rw | 0, rh | 0); return b; },
      /** 把另一张画布贴上来。 */
      put(src, x, y) { g.drawImage(src, x | 0, y | 0); return b; },
      /** 按 fn(x,y) 逐像素上色；fn 返回颜色或 null。 */
      each(fn) {
        for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
          const col = fn(x, y);
          if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
        }
        return b;
      },
    };
    return b;
  };

  /** 给不透明部分描一圈 1 像素的边，返回大一圈的新画布。corners 为真时连斜角也描。 */
  Px.outline = (src, color, corners) => {
    const w = src.width, h = src.height;
    const out = Px.make(w + 2, h + 2);
    const g = out.getContext('2d');
    const data = src.getContext('2d').getImageData(0, 0, w, h).data;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 40;
    g.fillStyle = color;
    for (let y = -1; y <= h; y++) {
      for (let x = -1; x <= w; x++) {
        if (solid(x, y)) continue;
        let edge = solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1);
        if (!edge && corners) edge = solid(x - 1, y - 1) || solid(x + 1, y - 1) || solid(x - 1, y + 1) || solid(x + 1, y + 1);
        if (edge) g.fillRect(x + 1, y + 1, 1, 1);
      }
    }
    g.drawImage(src, 1, 1);
    return out;
  };

  Px.flipX = (src) => {
    const out = Px.make(src.width, src.height);
    const g = out.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return out;
  };

  /** 整数倍放大（最近邻），给界面图标用。 */
  Px.scale = (src, k) => {
    const out = Px.make(src.width * k, src.height * k);
    const g = out.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 0, 0, out.width, out.height);
    return out;
  };

  /** 逐像素生成：fn(x, y) 返回 [r,g,b,a] 或 null。大图用这个，比 fillRect 快。 */
  Px.gen = (w, h, fn) => {
    const c = Px.make(w, h);
    const g = c.getContext('2d');
    const img = g.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const col = fn(x, y);
        if (!col) continue;
        const i = (y * w + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = col.length > 3 ? col[3] : 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  };
})(globalThis.G = globalThis.G || {});
