// 和阿舟一起出门时画面上的：下一处的记号，说到哪句两个人做什么（蹲下、指一下、递东西），他脚底下那块板。
// 走到哪一步看 story/together.js，做什么写在话里（ui/togetherlore.js 的 act）。开了局才下载。
(function (G) {
  'use strict';

  const T = G.Together, R = G.Render, A = G.TogetherArt, S = G.Sprites, { TILE } = G, { sx, sy } = R, { HER, HIM } = G.Story;
  const mid = (t) => t * TILE + 8;

  // ---------- 下一处的记号 ----------

  const RX = 22, RY = 12, DASH = 28;
  /** 记号摆在哪儿；不用摆是 null。 */
  function mark() {
    const o = T.out, q = T.next();
    if (!q || !T.words || o.st === 'talk' || G.Outing.run || !T.guide(G.state)) return null;
    const by = T.beside(q);
    return { q, on: o.st === 'gather', last: !o.casual && o.i === o.stops.length - 1, her: mid(q.at[0]), him: mid(by.x), x: (mid(q.at[0]) + mid(by.x)) / 2, y: mid(q.at[1]) + 3, up: R.lift({ x: mid(q.at[0]), y: mid(q.at[1]) }) };
  }
  const sheet = G.Px.brush(72, 40, true);
  /** 地上一圈虚线、两双脚印：她站这头，他站那头。站上去了，圈就合拢。跟人一起排前后，桥面上的才不会被桥盖住。 */
  function ring(add, env) {
    const m = mark(), wg = sheet.g, { time } = env, X = 36, Y = 20;
    if (!m) return;
    const k = 0.5 + 0.5 * Math.sin(time * 3.2);
    wg.clearRect(0, 0, 72, 40);
    wg.globalAlpha = 0.55 + 0.4 * k;
    wg.drawImage(A.glow(34), X - 34, Y - 18, 68, 36);
    wg.globalAlpha = 1;
    for (let i = 0; i < DASH; i++) {
      if (!m.on && i % 4 > 1) continue;
      const a = (i / DASH) * 6.283 + time * 0.5, x = X + Math.round(Math.cos(a) * (RX + k)), y = Y + Math.round(Math.sin(a) * (RY + k * 0.6));
      wg.fillStyle = '#9a5a1e'; wg.fillRect(x - 1, y + 1, 4, 2);
      wg.fillStyle = m.on ? '#fff3b0' : '#ffd84a'; wg.fillRect(x - 1, y, 4, 2);
    }
    for (const her of [true, false]) wg.drawImage(A.feet(her), X + (her ? m.her : m.him) - m.x - 6, Y - 5);
    add(m.y - 12, sheet.c, m.x - 36, m.y - 20 - m.up);
  }
  /** 画像先生的牌子正立在这儿：不再叠一块。 */
  const taken = (m) => G.map.objects.some((o) => o.kind === 'album' && G.dist(mid(o.x), mid(o.y), m.x, m.y) < 40);
  /** 头顶上的小牌子：老远也看得见。末一处是留影，等天黑的画个月亮。 */
  function signs() {
    const m = mark();
    if (m && !m.on && G.dist(G.player.x, G.player.y, m.her, m.y) > 26 && !taken(m)) R.remind(m.x, m.y - 36 - m.up, m.q.night && G.state.clock < 19 ? 'moon' : m.last ? 'village_photo' : 'heart', true);
  }

  // ---------- 说到哪句，做什么 ----------

  const LOW = ['squat', 'sit'], UP = ['hop', 'near', 'back', 'give', 'raise'], LOOK = ['up', 'down', 'left', 'right'];
  const NEAR = 3, BACK = 6, FLY = 0.45, FOOT = 12, SINK = 8;      // 凑近、退一步挪几个像素；递过去飞几秒；脚底离话框多远；在热汤里蹲下，沉多深才只剩眼睛
  let play = null;                               // { q 哪一处, her, him, fly, n 第几句 }；人是 { a, x 本来站哪儿, at 眼下在哪儿, to 要挪到哪儿, low 蹲着坐着, soak 泡在热汤里, deep 沉下去几成, arm, act, t, item, way 对方在哪边, pose 给画人那儿的 }
  const soaks = (a) => { const t = G.Actor.tileOf(a); return !!G.map.hot[t.y * G.map.w + t.x]; };
  const body = (a, way) => ({ a, soak: soaks(a), x: a.x, at: a.x, to: a.x, way, low: '', deep: 0, arm: '', act: '', t: 0, item: '', pose: { sit: false, z: 0 } });
  function cue({ who, act }) {
    const o = T.out, m = G.Town.mate, q = T.next(), v = act || {};
    if (!o || !m || !q || o.st !== 'talk') return;
    if (!play) { const side = m.actor.x > G.player.x ? 1 : -1; play = { q, her: body(G.player, side), him: body(m.actor, -side), fly: null, n: 0 }; }
    play.n++;
    brow = document.querySelector('.talk-box').getBoundingClientRect().top / R.scale;
    const { her, him } = play, said = { [HER]: her, [HIM]: him }[who];
    for (const [b, k, other] of [[her, v.her, him], [him, v.him, her]]) {
      const item = v.item && b === (v.him ? him : her) ? v.item : '', listen = said && said !== b;
      b.a.dir = LOOK.includes(k) ? k : k === 'give' || (said && k !== 'point' && !(listen && b.low)) ? (b.way > 0 ? 'right' : 'left') : play.q.dir;
      b.act = k || ''; b.t = 0;
      if (b.arm !== 'raise' || !b.item || LOW.includes(k) || UP.includes(k)) b.arm = '';
      if (!k) continue;
      if (LOW.includes(k)) b.low = k; else if (UP.includes(k)) b.low = '';
      if (LOW.includes(k) || UP.includes(k)) { if (k === 'hop' && b.item === 'chili') b.hot = 0.9; b.item = item; }
      if (k === 'near') b.to = b.x + b.way * NEAR; else if (k === 'back') b.to = b.x - b.way * BACK;
      if (['point', 'raise', 'give'].includes(k)) b.arm = k;
      if (k === 'sit') R.burst(b.a.x, b.a.y - R.lift(b.a), 9, G.Town.at === 'snow' ? ['#ffffff', '#dbe9f6'] : ['#f2dca8', '#d8b878'], 26, 90, 0.5);
      if (k === 'give' && item) { play.fly = { item, to: other, from: b, t: 0 }; b.item = ''; }
    }
  }
  function move(dt) {
    if (!play) return;
    if (!T.out || !G.Town.mate) { rest(); return; }
    for (const b of [play.her, play.him]) {
      b.t += dt;
      b.at += (b.to - b.at) * Math.min(1, dt * 8);
      b.a.x = b.at + (b.act === 'shake' && b.t < 0.8 ? Math.round(Math.sin(b.t * 38)) : 0);
      b.pose.sit = !!b.low;
      b.pose.z = b.act === 'hop' && b.t < 0.9 ? Math.round(Math.abs(Math.sin(b.t * 7)) * 6) : b.act === 'sit' && b.t < 0.24 ? Math.round((0.24 - b.t) * 30) : 0;
      b.deep += ((b.low && b.soak ? 1 : 0) - b.deep) * Math.min(1, dt * 6);
      b.pose.clip = b.deep > 0.05 ? [[b.a.x - 12, b.a.y - 60, 24, 60]] : null;      // 水面底下的看不见
      if (b.pose.clip) b.pose.z = -Math.round(b.deep * SINK);
      if (b.hot > 0) { b.hot -= dt; if (Math.random() < dt * 26) R.burst(b.a.x + b.way * 5, b.a.y - R.lift(b.a) - 12, 2, ['#ffd24a', '#ff8a3a', '#e8482a'], 26, -30, 0.5); }
    }
    G.Town.mate.pose = play.him.pose;
    const f = play.fly;
    if (f && (f.t += dt) > FLY) { f.to.item = f.item; play.fly = null; }
  }
  /** 话说完了：站直，回原处，手里的东西收了。 */
  function rest() {
    if (!play) return;
    for (const b of [play.her, play.him]) { b.a.x = b.x; b.a.dir = play.q.dir; }
    if (G.Town.mate) G.Town.mate.pose = null;
    play = null;
  }
  const lead = R.lead;
  let brow = 0, gap = 0;                         // 话框顶上在画面里多高（逻辑像素）；镜头替它让了多少
  /** 说话的时候镜头往下让一让，两个人露在话框上头：在山顶、城墙上往远处看的那几处，人本来贴着画面底。头一句先看远处，第二句才挪下来看人。 */
  R.lead = (dt) => {
    const v = lead(dt), y = v ? v.y : 0, mid = R.inset.top + Math.round((R.h - R.inset.top - R.inset.bottom) / 2), to = play && (play.n > 1 || !(y < -20)) ? Math.max(0, mid + FOOT - brow - y) : 0;
    gap += (to - gap) * (1 - Math.exp(-dt * 7));
    if (!play && gap < 0.6) gap = 0;
    return v || gap ? { x: v ? v.x : 0, y: y + gap } : null;
  };
  const { perch, remind } = R, CLEAR = 26;
  R.perch = () => (play ? play.her.pose : perch());
  /** 说话的时候，街上的牌子先收起来：桥面、城墙抬得高，牌子正好盖住脸。 */
  R.remind = (...a) => { if (!play) remind(...a); };
  /** 说话的时候，挡在跟前的路人淡一淡。 */
  G.Trip.fade = (a) => (play && Math.abs(a.x - play.her.x) < CLEAR && a.y > play.her.a.y - 6 && a.y < play.her.a.y + CLEAR ? { alpha: 0.25 } : null);

  const pic = (item, b) => (item === 'tg_umbrella' ? A.umbrella(b.way < 0) : G.Icons.get(item));
  /** 抬起来的胳膊、手里的东西、正递过去的。 */
  function overlay(wg) {
    if (!play) return;
    for (const b of [play.him, play.her]) {
      const { a, way } = b, x = sx(a.x), y = sy(a.y - R.lift(a)) - b.pose.z + (b.low ? 3 : 0), out = -way, look = b === play.her ? S.her(G.state) : S.him(G.state), flat = a.dir === 'left' ? -1 : a.dir === 'right' ? 1 : 0;
      if (b.pose.clip) { wg.fillStyle = G.PAL.foam; for (const [dx, w] of [[-9, 6], [4, 6], [-4, 8]]) wg.fillRect(sx(a.x) + dx, sy(a.y) - (w > 6 ? 0 : 1), w, 1); }      // 水面一圈涟漪
      if (b.arm === 'point') { if (flat) A.arm(wg, look, x + flat * 4 - 1, y - 9, flat * 8, -2); else A.arm(wg, look, x + out * 5 - 1, y - 9, out * 6, a.dir === 'up' ? -7 : 1); }
      else if (b.arm === 'raise') A.arm(wg, look, x + (flat || out) * 5 - 1, y - 10, (flat || out) * 2, -11);
      else if (b.arm === 'give' && b.t < 1.6) A.arm(wg, look, x + way * 4 - 1, y - 9, way * 6, 0);
      if (!b.item) continue;
      const c = pic(b.item, b), w = c.width, h = c.height;
      if (b.low) wg.drawImage(c, Math.round(x + (flat ? flat * 12 : 0) - w / 2), a.dir === 'up' ? y - 26 - (h >> 1) : y - h + 8);      // 蹲着：搁在跟前
      else wg.drawImage(c, Math.round(x + (b.item === 'tg_umbrella' ? way * 9 : (flat || out) * 5) - w / 2), y - 21 - h + (b.item === 'tg_umbrella' ? 11 : 2));
    }
    const f = play.fly;
    if (!f) return;
    const k = f.t / FLY, c = pic(f.item, f.from), x = f.from.a.x + (f.to.a.x - f.from.a.x) * k, y = f.from.a.y - R.lift(f.from.a) - 26 - Math.sin(k * Math.PI) * 6;
    wg.drawImage(c, Math.round(sx(x) - c.width / 2), Math.round(sy(y) - c.height / 2));
  }

  // ---------- 他那块板 ----------
  const flipped = new WeakMap(), flip = (c) => flipped.get(c) || flipped.set(c, G.Px.flipX(c)).get(c);
  /** 滑坡的时候，他脚底下跟她一样的那块。 */
  function board(add) {
    const m = G.Town.mate;
    if (!m || !m.own) return;
    const { x, y, dir } = m.actor, side = dir === 'left' || dir === 'right', b = G.OutingArt.of(G.Town.at).board(side ? 'side' : dir), c = dir === 'right' ? flip(b) : b;
    add(y - 0.1, c, Math.round(x) - (c.width >> 1), Math.round(y) - c.height + (side ? 3 : 5));
  }

  R.under.push((wg, cam, time, dt) => move(dt));
  R.things.push(ring, board);
  R.overlays.push(overlay);
  R.signs.push(signs);
  G.bus.on('talk:line', cue);
  G.bus.on('talk:end', rest);
})(globalThis.G = globalThis.G || {});
