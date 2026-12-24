// 天色：夜里压下来的暗、照开的灯，飘着的雪、花瓣、雨，渔火时刻的暖光。村里、镇上、海上、小屋里共用。
(function (G) {
  'use strict';

  const L = (G.Light = {});
  const R = G.Render, { wg, cam, onScreen } = R, Px = G.Px, TILE = G.TILE;
  let shade = null;                           // 夜色先画在这一层上，挖开了灯再盖上去
  let warmth = 0;                             // 渔火时刻的暖光，渐入渐出（0–1）
  let flash = 0;                              // 点亮渔火那一下的闪光

  // ---------- 夜色和灯 ----------
  /** 这个钟点天有多黑，白天是 0。 */
  L.dark = (clock) => {
    const a = clock >= 20 ? 0.56 : clock >= 18 ? ((clock - 18) / 2) * 0.56 : clock < 6.5 ? (6.5 - clock) * 0.3 : 0;
    return a > 0.01 ? a : 0;
  };
  /** 一张地图上亮着的灯：天黑以后一盏盏亮起来，七点前全亮。 */
  L.lamps = (map) => { const at = G.state.clock, n = map.lights.length; return map.lights.filter((_, i) => at < 18 || at >= 18 + i / n); };
  /** 把一团光的中心摆在 (x, y)。 */
  L.shine = (g, c, x, y) => g.drawImage(c, Math.round(x) - (c.width >> 1), Math.round(y) - (c.height >> 1));

  const even = (rgb) => Px.halo([[0, rgb, 1], [1, rgb, 0]]);
  const HOLE = Px.halo([[0, '0,0,0', 0.95], [0.55, '0,0,0', 0.5], [1, '0,0,0', 0]], 2), LAMP = even('255,190,90'), AMBER = even('255,196,112'), EMBER = even('255,170,70');
  /** 往 w × h 的一张上铺一层夜色，灯照到的地方是空的。cam 是左上角在世界里的哪儿。 */
  L.veil = (g, w, h, cam, alpha, lit) => {
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, w, h);
    g.fillStyle = `rgba(22,24,66,${alpha})`;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-out';
    for (const l of lit) L.shine(g, HOLE(l.r), l.x - cam.x, l.y - cam.y);
  };
  /** 夜色压下来，灯照到的地方亮着。lit：亮着的灯 [{ x, y, r, cool 只照亮、不染暖色 }]；own：主角身边那一小圈，躺在床上时没有；soft：灯影有多浓。 */
  L.night = (alpha, lit, own = true, soft = 0.32) => {
    lit = lit.filter((l) => onScreen(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2));
    shade = R.sheet(shade);
    const p = G.player;
    L.veil(shade.getContext('2d'), R.w, R.h, cam, alpha, own ? lit.concat({ x: p.x, y: p.y - R.lift(p) - 10, r: 30 }) : lit);
    wg.drawImage(shade, 0, 0);
    const glow = (op, reach, art, a) => {
      wg.globalCompositeOperation = op; wg.globalAlpha = Math.min(1, a * alpha / 0.56);
      for (const l of lit) if (!l.cool) L.shine(wg, art(l.r * reach), l.x - cam.x, l.y - cam.y);
    };
    // 雪地本来就白，再加亮就成了一片惨白：改成往暖里染
    if (G.Town.at ? G.TownArt.white(G.Town.at) : G.Year.look(G.state) === 'snow') { glow('multiply', 1, AMBER, 0.62); glow('lighter', 0.5, EMBER, 0.1); }
    else glow('lighter', 0.8, LAMP, soft);
    wg.globalCompositeOperation = 'source-over'; wg.globalAlpha = 1;
  };

  // ---------- 空中飘的 ----------
  const PETAL = { spring: ['#ffc4d4', '#ffdfe8'], autumn: ['#e2602f', '#f0a03a'] };
  /** 四季在空中飘的：雪花、花瓣、落叶；夏天夜里是萤火虫。跟着地面走，不粘在屏幕上。 */
  L.drift = (look, sky, clock) => {
    const T = R.time, at = (i, vx, vy, sway) => [Math.floor(G.wrap(i * 97.3 + T * vx + Math.sin(T * 1.3 + i) * sway - cam.x, R.w)), Math.floor(G.wrap(i * 53.7 + T * vy - cam.y, R.h))];
    if (sky === '飘雪') {
      wg.fillStyle = 'rgba(255,255,255,0.92)';
      for (let i = 0; i < 64; i++) { const [x, y] = at(i, -9 - i % 5, 24 + i % 7 * 3, 5), big = i % 3 === 0 ? 2 : 1; wg.fillRect(x, y, big, big); }
    } else if (PETAL[look] && sky !== '小雨') {
      for (let i = 0; i < 9; i++) {
        const [x, y] = at(i, 14 + i % 4 * 4, 11 + i % 3 * 4, 9), turn = Math.floor(T * 3 + i) % 2;
        wg.fillStyle = PETAL[look][i % 2];
        wg.fillRect(x, y, turn ? 2 : 1, turn ? 1 : 2);
      }
    } else if (look === 'summer' && clock >= 18.5) {
      for (let i = 0; i < 12; i++) {
        const [x, y] = at(i, 3, 2, 14), a = Math.sin(T * 2 + i * 1.7);
        if (a < 0) continue;
        wg.fillStyle = `rgba(216,255,130,${0.3 * a})`; wg.fillRect(x - 1, y - 1, 3, 3);
        wg.fillStyle = `rgba(240,255,170,${a})`; wg.fillRect(x, y, 1, 1);
      }
    }
  };
  /** 雨丝，也跟着地面走。 */
  L.rain = () => {
    wg.fillStyle = 'rgba(197,229,255,.5)';
    for (let i = 0; i < 56; i++) wg.fillRect(Math.floor(G.wrap(i * 97 + R.time * 22 - cam.x, R.w)), Math.floor(G.wrap(i * 53 + R.time * 116 - cam.y, R.h)), 1, 4);
  };

  // ---------- 渔火时刻 ----------
  /** 整个村子泛起暖光，天灯一盏盏往上飘。 */
  L.glow = (dt) => {
    warmth = G.clamp(warmth + (G.Glow.active() ? dt : -dt) * 1.6, 0, 1);
    if (warmth > 0) {
      const T = R.time, r = G.map.restaurant, cx = (r.ox + r.w / 2) * TILE - cam.x, cy = (r.oy + r.h / 2) * TILE - cam.y;
      const g = wg.createRadialGradient(cx, cy, 6, cx, cy, 190), lamp = G.Extras.lamp(), n = Math.round(R.w * R.h / 5200) + 4;
      g.addColorStop(0, `rgba(255,150,40,${0.34 * warmth * (0.85 + 0.15 * Math.sin(T * 3))})`); g.addColorStop(1, `rgba(255,120,30,${0.07 * warmth})`);
      wg.globalCompositeOperation = 'lighter';
      wg.fillStyle = g; wg.fillRect(0, 0, R.w, R.h);
      wg.globalCompositeOperation = 'source-over';
      wg.fillStyle = 'rgba(255,190,90,0.2)';
      for (let i = 0; i < n; i++) {
        const k = (T * (0.05 + 0.02 * (i % 3)) + i * 0.618) % 1, x = Math.round(((i * 0.382 + 0.13) % 1) * R.w + Math.sin(T * 0.9 + i) * 5), y = Math.round((1 - k) * (R.h + 24) - 12);
        wg.globalAlpha = warmth * (k > 0.8 ? (1 - k) / 0.2 : Math.min(1, k * 6)) * 0.95;
        wg.fillRect(x - 3, y - 1, 15, 14); wg.fillRect(x - 1, y - 3, 11, 18);
        wg.drawImage(lamp, x, y);
      }
      wg.globalAlpha = 1;
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt * 1.8);
      wg.fillStyle = `rgba(255,224,150,${0.55 * flash})`;
      wg.fillRect(0, 0, R.w, R.h);
    }
  };

  L.init = () => {
    G.Town.hear('glow:on', () => { flash = 1; });
    Px.onLost(() => { shade = null; });
  };
})(globalThis.G = globalThis.G || {});
