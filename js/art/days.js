// 新鲜事里的人和摆在地上的东西：柿子、雪堆、布、小灯、躲着的孩子。
(function (G) {
  'use strict';

  const A = (G.DaysArt = {});
  const S = G.Sprites;
  const memo = new Map();

  // ---------- 人 ----------
  const OLD = { 老周: 131, 老何: 903, 小满: 524, 云姐: 879, 阿岭: 904 };      // 剧本里没另写长相的老面孔
  const hash = (name) => [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 100000, 7);
  /** 长相：衣着的写法（S.char 认的那种），或者一个种子。c 是 G.DayLore.CAST 里的一条，也可以只有名字。 */
  function plain(c) {
    if (c.name === G.Story.HER) return S.her(G.state);
    const reg = G.REGULARS.find((g) => g.name === c.name);
    const look = c.look != null ? c.look : c.name === G.Story.HIM ? S.ZHOU : OLD[c.name] || (reg && reg.seed) || hash(c.name);
    return typeof look === 'number' ? S.look(look) : look;
  }
  /** 这个人的样子：{ sprite 四个方向的小人, bust 半身像用的, small 是不是孩子 }。 */
  A.look = (c) => { const bust = S.char(plain(c)); return { sprite: c.small ? kid(bust) : bust, bust, small: !!c.small }; };
  /** 孩子：头还是那么大，身子抽掉三行。脚底下的影子画在一起。 */
  function kid(sprite) {
    if (memo.has(sprite)) return memo.get(sprite);
    const cut = (img) => {
      const c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = 16; c.height = 25;
      g.fillStyle = G.PAL.shadow; g.fillRect(4, 22, 8, 1); g.fillRect(3, 23, 10, 1); g.fillRect(4, 24, 8, 1);
      g.drawImage(img, 0, 0, 16, 17, 0, 3, 16, 17);
      g.drawImage(img, 0, 20, 16, 4, 0, 20, 16, 4);
      return c;
    };
    const out = {};
    for (const dir of ['down', 'up', 'left', 'right']) out[dir] = sprite[dir].map(cut);
    memo.set(sprite, out);
    return out;
  }
  const WALK = [1, 0, 2, 0];
  /** 站在地上的人：大人走角色那一套，孩子当成一样东西摆进去。 */
  function folks() { const f = G.Days.folk; return f && !G.Town.at ? [f].concat(f.mates || []) : []; }
  const actors = (queue) => { for (const f of folks()) if (!f.small) queue(f.a, plain(f)); };
  function people(add) {
    for (const f of folks()) {
      if (!f.small) continue;
      const a = f.a, step = a.moving ? WALK[Math.floor(a.anim * 11) % 4] : 0;
      add(a.y, A.look(f).sprite[a.dir][step], Math.round(a.x) - 8, Math.round(a.y) - 22 - (step ? 1 : 0));
    }
  }

  // ---------- 摆在地上的东西 ----------
  /** 还没画好的先用图标顶着。 */
  function props(add) {
    if (G.Town.at) return;
    for (const p of G.Days.props) {
      const img = G.Icons.get(G.Icons.has(p.art) ? p.art : 'bag'), gone = p.st === 'got' || p.st === 'out';
      add(p.y, img, Math.round(p.x - 7), Math.round(p.y - 12 - (p.z || 0) - (p.st === 'got' ? p.t * 30 : 0)), gone ? Math.max(0, 1 - p.t * 2) : 1);
    }
  }

  // ---------- 头顶上的 ----------
  function signs() {
    const f = G.Days.folk;
    if (f && f.bang && !G.Town.at && !G.Talk.on()) G.Render.remind(f.a.x, f.a.y - (f.small ? 40 : 43), 'chat', true);
  }

  A.init = () => {
    const R = G.Render;
    R.actors.push(actors);
    R.things.push(people);
    R.things.push(props);
    R.signs.push(signs);
  };
})(globalThis.G = globalThis.G || {});
