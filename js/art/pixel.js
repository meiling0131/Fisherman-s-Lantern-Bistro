// 像素绘制工具：小画布、字符画、整数图元、自动描边、翻转。
(function (G) {
  'use strict';

  const Px = (G.Px = {});
  const WEAK = typeof WeakRef === 'function';
  const fresh = [], drafts = new WeakMap();      // 新画的、还没留底稿的；底稿

  /**
   * 一张画布。画好就不再动的小图放在内存里：留在显卡上的话，每一张都占系统一个图面，攒到一万多张，浏览器会把画布全清空。
   * live 给每一帧都在变、或者整张地图那么大的（灯光、雾、地面），它们留在显卡上才快，不留底稿，见下头的 Px.onLost。
   */
  Px.make = (w, h, live) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0);
    c.height = Math.max(1, h | 0);
    c.getContext('2d', { willReadFrequently: !live }).imageSmoothingEnabled = false;
    if (live) { Px.lighten(c); return c; }
    bits.set(c, { n: 0, bit: null, era });
    if (WEAK) fresh.push({ ref: new WeakRef(c), at: performance.now() });
    return c;
  };

  // ---------- 小图只送一次 ----------
  // 内存里的小图每画一回，Safari 都要整张送去图形进程一回，一帧上百张就是好几毫秒。做成位图，送过去就留在那边，往后只说画哪张。
  const bits = new WeakMap(), OFTEN = 3, SOME = 8;      // 小图 → { n 画过几回, bit 位图, era 哪一茬做的 }；画过几回才做；一帧最多做几张
  let era = 0, quota = SOME;                            // 画布白过一回就换一茬，先前的位图都不算了
  /** 要画这张，该拿哪张去画：有位图给位图，没有（或者是会变的大画布）原样给回来。 */
  Px.quick = (c) => {
    const q = bits.get(c);
    if (!q) return c;
    if (q.era !== era) { q.era = era; q.n = 0; q.bit = null; }
    if (q.bit) return q.bit;
    if (++q.n >= OFTEN && quota > 0 && globalThis.createImageBitmap) {
      const now = era;
      quota--; q.n = -Infinity;
      createImageBitmap(c).then((b) => { if (now === era) q.bit = b; }, () => {});
    }
    return c;
  };
  /** 往这张画布上画的小图，都走位图。 */
  Px.lighten = (c) => {
    const put = CanvasRenderingContext2D.prototype.drawImage;
    c.getContext('2d').drawImage = function () { arguments[0] = Px.quick(arguments[0]); put.apply(this, arguments); };
  };

  // ---------- 白了能自己长回来 ----------
  // 画布里的东西归图形进程管。它重启过（电脑睡醒），或者 iPad 切到别的 App 时被系统收走，画布就全成了白纸，Safari 连声招呼都不打。
  // 所以画好的小图各留一份底稿，隔一会儿看一眼哨兵：它白了，就把底稿全贴回去，再叫没留底稿的自己重画。
  const LOOK = 3, REST = 1500, BATCH = 40;      // 隔几秒看一眼；画好多久才留底稿（毫秒，描边用的草稿纸到那时多半已经丢了）；一帧最多留几份
  let kept = [], room = 2000, wait = LOOK, sick = null;
  const redo = [], watch = Px.make(2, 2);
  watch.getContext('2d').fillRect(0, 0, 2, 2);
  drafts.set(watch, watch.getContext('2d').getImageData(0, 0, 2, 2));
  watch.addEventListener('contextrestored', () => { wait = 0; });
  /** 画布白过以后叫 fn：没留底稿的在这里重画。 */
  Px.onLost = (fn) => { redo.push(fn); };
  const gone = (c) => { const g = c.getContext('2d'); return !!(g.isContextLost && g.isContextLost()); };
  /** 哨兵白了没有。 */
  const blank = () => gone(watch) || !watch.getContext('2d').getImageData(0, 0, 1, 1).data[3];
  /** 给 before 以前画好的留底稿，最多 n 份。 */
  function draft(n, before) {
    let i = 0;
    for (; i < fresh.length && n > 0 && fresh[i].at <= before; i++) {
      const c = fresh[i].ref.deref();
      if (!c) continue;
      drafts.set(c, c.getContext('2d').getImageData(0, 0, c.width, c.height));
      kept.push(fresh[i].ref);
      n--;
    }
    fresh.splice(0, i);
    if (kept.length > room) { kept = kept.filter((r) => r.deref()); room = kept.length + 2000; }
  }
  /** 把底稿贴回去。Chrome 要等每张画布自己缓过来，没缓过来的下一帧再贴。 */
  function heal() {
    era++;
    sick = sick.filter((c) => {
      if (gone(c)) return true;
      const g = c.getContext('2d');
      g.putImageData(drafts.get(c), 0, 0);
      g.imageSmoothingEnabled = false;
      return false;
    });
    if (sick.length) return;
    sick = null;
    for (const fn of redo) fn();
  }
  /** 每一帧开画以前来一次。 */
  Px.tend = (dt) => {
    quota = SOME;
    if (!WEAK) return;
    if (sick) { heal(); return; }
    const old = performance.now() - REST, due = fresh.length > 0 && fresh[0].at <= old;
    if ((wait -= dt) > 0 && !due) return;
    wait = LOOK;
    if (!blank()) { if (due) draft(BATCH, old); return; }
    fresh.length = 0;                       // 还没留底稿的也白了，不能再拿它们当底稿
    sick = kept.map((r) => r.deref()).filter(Boolean).concat(watch);
    heal();
  };
  if (WEAK) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wait = 0;             // 一回来先看一眼
      else if (!sick && !blank()) draft(Infinity, Infinity);      // 要走了，底稿一次留齐
    });
  }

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
  Px.brush = (w, h, live) => {
    const c = Px.make(w, h, live);
    const g = c.getContext('2d');
    const b = {
      c, g, x: 0, y: 0, w: c.width, h: c.height,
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

  /**
   * 一扇窗：照着整张大图的坐标画，只留下从 (x, y) 起 w × h 的这一块，窗外头的一笔都不落。
   * 地图那么大的画（天边、沙山、崖）就这么一块一块地画。算起来费事的，看 b.x b.y b.w b.h 只算窗里的。
   */
  Px.window = (x, y, w, h, live) => {
    const b = Px.brush(w, h, live), { p, r, ell, line, put } = b, out = (x0, y0, x1, y1) => x1 <= x || y1 <= y || x0 >= x + w || y0 >= y + h;
    b.g.translate(-x, -y);
    return Object.assign(b, {
      x, y,
      p: (px, py, col) => (out(px, py, px + 1, py + 1) ? b : p(px, py, col)),
      r: (px, py, rw, rh, col) => (out(px, py, px + rw, py + rh) ? b : r(px, py, rw, rh, col)),
      ell: (cx, cy, rx, ry, col) => (out(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1) ? b : ell(cx, cy, rx, ry, col)),
      line: (x0, y0, x1, y1, col) => (out(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1) + 1, Math.max(y0, y1) + 1) ? b : line(x0, y0, x1, y1, col)),
      put: (src, px, py) => (out(px, py, px + src.width, py + src.height) ? b : put(src, px, py)),
    });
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
  /** 描一圈深色的边：小人、摆设、图标都是这么描的。给画笔、给画布都行。 */
  Px.out = (b) => Px.outline(b.c || b, G.PAL.line);

  /** 一本账：memo(名字, 画法)，头一回照画法画，往后给同一张。 */
  Px.memo = () => {
    let kept = {};
    const memo = (k, fn) => kept[k] || (kept[k] = fn());
    memo.clear = () => { kept = {}; };
    return memo;
  };

  /**
   * 一种光斑：从中间往外怎么淡下去，stops 是 [[走到几成, 'r,g,b', 浓淡], …]，from 是中间一般亮的那一小块多大。
   * 返回 (半径) => 小图，同样大的只画一回；要多亮，贴的时候用 globalAlpha 调。
   */
  Px.halo = (stops, from) => {
    const made = [];
    return (r) => {
      const n = Math.max(1, Math.round(r));
      if (made[n]) return made[n];
      const c = (made[n] = Px.make(n * 2, n * 2)), g = c.getContext('2d'), q = g.createRadialGradient(n, n, Math.min(from ?? 1, n / 2), n, n, n);
      for (const [at, rgb, a] of stops) q.addColorStop(at, `rgba(${rgb},${a})`);
      g.fillStyle = q;
      g.fillRect(0, 0, n * 2, n * 2);
      return c;
    };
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

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /** 从上到下一层层换颜色，交界的地方打成网点。每一层走到 from 成开始掺下一层。 */
  Px.bands = (w, h, stops, from) => {
    const cols = stops.map(G.Color.hex2rgb), n = cols.length - 1, gain = 1 / (1 - 2 * from);
    return Px.gen(w, h, (x, y) => {
      const f = (y / h) * n, i = Math.min(n - 1, Math.floor(f)), k = G.clamp((f - i - from) * gain, 0, 1);
      return cols[k * 16 > BAYER[(y % 4) * 4 + (x % 4)] + 0.5 ? i + 1 : i];
    });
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
