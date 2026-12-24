// 新鲜事里那几个小游戏的小窗：先看一眼怎么玩（intro）→ 玩（play）→ 看成绩，能再来，能不玩（done）。规则在 story/dayplay.js，背景和道具在 art/dayplay.js。
(function (G) {
  'use strict';

  const V = (G.DayPlayUI = {});
  const P = G.DayPlay, A = G.DayPlayArt, { W, H, PAPER, EGG, SCALE, SNOW, FIRE } = P;
  const { brushArt, eggArt, smallEgg, guestLook, bowlArt, itemArt, basketArt, ironArt, sheepArt, rockArt, mound, urnArt, soupArt } = A;
  const Px = G.Px, PAL = G.PAL, S = G.Sprites, TAU = Math.PI * 2;
  const GOLD = '#ffd342', GREEN = '#6fbf55', DARK = '#4a3444';
  let c = null, clock = 0, job = null;                   // job 是正开着的小窗
  const { rect, oval, frame, put, number, finger } = G.Arcade.pens(() => c);
  const memo = Px.memo();
  const sfx = (name, vol, arg) => { if (job && job.phase !== 'intro') G.Audio.play(name, vol, arg); };
  const alpha = (a, fn) => { c.globalAlpha = a; fn(); c.globalAlpha = 1; };
  const cast = (id) => G.DaysArt.look(G.DayLore.CAST[id]);
  const who = (id) => (id === 'ayu' ? cast(id) : memo('who:' + id, () => cast(id)));
  const nameOf = (id) => G.DayLore.CAST[id].name;
  /** 一个人站着，脚底在 (x, y)，放大 k 倍。 */
  const stand = (id, x, y, k, dir, step) => put((id.sprite || who(id).sprite)[dir || 'down'][step || 0], x - 8 * k, y - 22 * k, k);
  const DIG = '零一二三四五六七八九';
  /** 斤两说成汉字：118 → 一百一十八。 */
  const cn = (n) => (n >= 100 ? DIG[Math.floor(n / 100)] + '百' + (n % 100 ? (n % 100 < 10 ? '零' + DIG[n % 10] : (n % 100 < 20 ? '一' : '') + cn(n % 100)) : '') : n >= 10 ? (n >= 20 ? DIG[Math.floor(n / 10)] : '') + '十' + (n % 10 ? DIG[n % 10] : '') : DIG[n]);

  const back = (k, x, y) => put(A.back(k), x || 0, y || 0);

  // ---------- 说一句 ----------

  /** 小窗里冒出来的一句话，挂 sec 秒。who 空着是旁白。small 是小声说。 */
  function say(id, text, sec, small) {
    const j = job, box = q('.dp-say');
    j.sayT = sec || 1.6;
    box.className = 'dp-say on' + (small ? ' low' : '') + (id ? '' : ' told');
    box.innerHTML = `${id ? `<b>${G.UI.esc(typeof id === 'string' && G.DayLore.CAST[id] ? nameOf(id) : id)}</b>` : ''}<span>${G.UI.phrases(text)}</span>`;
  }
  const q = (sel) => job.root.querySelector(sel);
  const pips = (g, n) => `<div class="pips">${Array.from({ length: n }, (_, i) => `<i class="${i < g.marks.length ? (g.marks[i] ? 'm2' : 'm0') : ''}">${i < g.marks.length ? (g.marks[i] ? '✓' : '×') : ''}</i>`).join('')}</div>`;

  // ---------- 写春联 ----------

  const span = (text, cls) => [...text].map((ch, i) => `<b class="${cls ? cls(i) : ''}">${ch}</b>`).join('');
  const COUPLET = {
    quiet: true,
    draw(j, g) {
      back('couplet');
      const joy = j.phase === 'done' && g.grade ? Math.abs(Math.sin(clock * 7)) * 3 : 0, hop = j.hop > 0 ? Math.sin(Math.PI * (j.hop / 0.3)) * 4 : 0;
      stand('laozhou', 75, 81, 2);
      stand('doubao', 60, 103 - (j.hopper === 'doubao' ? hop : 0) - joy, 2, 'down');
      stand('erniu', 91, 103 - (j.hopper === 'erniu' ? hop : 0), 2, 'down');
      if (j.ink > 0) { j.ink -= 1 / 60; const n = [...g.down.slice(0, g.i).join('')].length, len = (g.down[g.i - 1] || '').length, k = G.clamp((clock - j.inkAt) / (0.2 * len), 0, 1), y = 17 + (n - len + k * len) * pitch(g); put(brushArt(), 24 + Math.sin(clock * 22) * 3, y - 18); }
    },
    over(g) {
      const f = P.facing(g), now = g.stage === 'down' && job.phase === 'play', done = g.down.slice(0, g.i).join(''), last = g.i ? g.down[g.i - 1].length : 0, all = g.down.join('').length;
      return `<div class="dp-strip up n${all}">${span(g.up, (i) => (now && i >= f.from && i < f.to ? 'on' : ''))}</div>
        <div class="dp-strip down n${all}">${span(done, (i) => (i >= done.length - last ? 'new' : ''))}${now ? span('　'.repeat(all - done.length), (i) => (i < f.to - f.from ? 'slot on' : 'slot')) : ''}</div>
        <div class="dp-plaque">${g.banner >= 0 ? span(g.banners[g.banner].text, () => 'new') : ''}</div>`;
    },
    tip(g) {
      if (g.stage === 'banner') return '<b>挑一张横批</b><span>哪张都行，都是正经写的……吧</span>';
      const f = P.facing(g);
      return `<b>对「${g.up.slice(f.from, f.to)}」的，是哪张？</b><span>${g.wrong ? `错了 ${g.wrong} 回，红纸还够错 ${PAPER - 1 - g.wrong} 回` : '有两张是豆包写的，他非要混在里头'}</span>`;
    },
    foot(g) {
      if (g.stage === 'banner') return `<div class="dp-cards wide">${g.banners.map((b, i) => `<button class="dp-card" data-a="pick" data-i="${i}">${b.text}</button>`).join('')}</div>`;
      return `<div class="dp-cards">${g.cards.map((k, i) => `<button class="dp-card" data-a="pick" data-i="${i}" ${k.used ? 'disabled' : ''}>${k.text}</button>`).join('')}</div>`;
    },
    sig: (g) => [g.i, g.stage, g.wrong, g.banner].join(),
    picked(j, g, r, i) {
      j.hop = 0.3;
      if (g.stage === 'banner') { sfx('paper'); const b = g.banners[i]; if (b.his) { j.hopper = 'doubao'; say('doubao', '我写的！我写的！', 1.6); } else { j.hopper = ''; say('laozhou', '嗯。正。', 1.4); } return; }
      if (r === 'ok') { j.ink = 1; j.inkAt = clock; j.hopper = 'erniu'; sfx('paper'); sfx('hit1', 0.6); }
      else if (r === 'his') { j.hopper = 'doubao'; sfx('bubble'); say('doubao', ['就用这张嘛！', '念着就香！', '这张对什么都行！'][j.jokes++ % 3], 1.5); }
      else { j.hopper = 'erniu'; sfx('hit0'); const f = P.facing(g), up = g.up.slice(f.from, f.to), t = g.cards[i].text; say('erniu', g.wrong >= PAPER ? '没纸了……' : t.length !== up.length ? `「${up}」是${['', '一', '两', '三', '四'][up.length]}个字。` : `「${t}」对不上「${up}」。`, 1.7); }
      wiggle(i, r !== 'ok');
    },
    done: (g) => (g.grade ? `<span>${g.up}，${g.down.join('')}</span>` : '<span>贴在自家灶头上，也不算白写</span>'),
  };
  const pitch = (g) => (g.up.length > 5 ? 11.3 : 13.6);
  /** 点错的那张抖一抖。 */
  function wiggle(i, on) { const b = q('.wok-foot').querySelector(`[data-i="${i}"]`); if (b && on) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }

  // ---------- 立蛋 ----------

  const EGGV = {
    draw(j, g, dt) {
      back('egg');
      const scare = !g.down && !g.up && Math.abs(g.a) > 0.5, shake = scare ? Math.round(Math.sin(clock * 40)) : 0, eat = g.down || (j.eat > 0 && (j.eat -= dt) > 0);
      if (g.wind && Math.abs(g.wind) > 0.12) for (let i = 0; i < 6; i++) { const u = (clock * 2.2 + i * 0.31) % 1, x = g.wind > 0 ? u * (W + 40) - 40 : W - u * (W + 40); alpha(Math.min(1, Math.abs(g.wind)) * 0.8, () => rect(x, 14 + i * 9 + (i % 2) * 4, 20 + (i % 3) * 8, 1, '#ffffff')); }
      stand('doubao', 24 + shake, 81 - (g.up ? Math.abs(Math.sin(clock * 8)) * 3 : 0), 2);
      stand('erniu', 126 + shake, 81, 2);
      back('eggtable', 0, 78);
      if (eat) put(smallEgg(), 17, 63 + Math.round(Math.sin(clock * 14)));
      let n = 0;
      g.marks.forEach((m, i) => { if (m && !(g.up && i === g.marks.length - 1)) put(smallEgg(), 42 - n++ * 13, 76); });
      const d = g.down, x = 75 + (d ? d.x + (d.side < 0 ? 0 : 6) : 0);
      if (d && d.x > 70) return;
      oval(x + 2, 88, d ? 18 : 13, 2, 'rgba(70,36,20,0.35)');
      c.save();
      c.translate(Math.round(x), d ? 72 : 87);
      if (d) { c.rotate(d.side * 1.1 + (d.a - d.side) * 0.9); put(eggArt(g.yolk), -19, -25); }
      else { c.rotate(g.a * 0.8); put(eggArt(g.yolk), -19, -48); }
      c.restore();
      if (g.up) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + clock; rect(75 + Math.cos(a) * 30, 62 + Math.sin(a) * 27, 2, 2, i % 2 ? GOLD : '#fff6c8'); }
      if (g.tapped && g.t - g.tapped.t < 0.2) finger(75 + g.tapped.side * (26 + g.a * 12), 58, true);
      else if (!d && !g.up && Math.abs(g.a) > 0.34 && Math.floor(clock * 7) % 2) alpha(0.7, () => finger(75 + Math.sign(g.a) * (30 + Math.abs(g.a) * 10), 60, false));      // 要倒了：闪一只手，指着该托哪边
    },
    tip: (g) => `<span class="pl-now">第 ${Math.min(EGG.n, g.marks.length + (g.rest > 0 ? 0 : 1))} 个蛋</span>`,
    foot: (g) => `<button class="act alt" data-a="push" data-n="-1">托左边</button>${pips(g, EGG.n)}<button class="act alt" data-a="push" data-n="1">托右边</button>`,
    sig: (g) => [g.marks.length, g.rest > 0].join(),
    down(j, g, p, e) { const b = e.target.closest('[data-n]'); if (P.push(g, b ? +b.dataset.n : p.x < W / 2 ? -1 : 1)) sfx('tap'); },
    scored(j, g, m) {
      if (m) { sfx('ding'); say('erniu', ['站住了。', '第二个。记上了。', '三个了！'][g.score - 1] || '站住了。', 1.2); j.fx.spark(75, 60, 14, ['#fff6c8', GOLD], 50, 26); }
      else { sfx('miss'); j.eat = 2.2; say('doubao', ['归我！', '这个也归我！', '……有点撑了。'][g.marks.filter((x) => !x).length - 1], 1.5); }
    },
    done: (g) => `<span>站住了 ${g.score} 个${g.score < EGG.n ? `，豆包吃了 ${EGG.n - g.score} 个` : '，豆包眼睛都直了'}</span>`,
    hint(j, g) { if (g.tapped && g.t - g.tapped.t < 0.2) return; },
  };

  // ---------- 认食评家 ----------

  const WRONG = ['先生？我字都不认得。', '你认错了，我姓王，杀猪的。', '我就是饿。', '我等我媳妇买布，坐会儿。', '……我是来躲雨的。'];
  const seatX = (i) => 20 + i * 36.7;
  const CRITIC = {
    quiet: true,
    draw(j, g) {
      back('critic');
      const found = g.last === g.who && g.marks[g.marks.length - 1] === 1;
      g.guests.forEach((v, i) => {
        const x = seatX(i), me = found && i === g.who, sip = Math.floor(clock * 0.8 + i * 1.7) % 4 === 0 ? 1 : 0;
        const img = me && j.shown > 0.35 ? who('tao').sprite.down[0] : S.char(guestLook(v))[v.out ? 'up' : 'down'][0];
        if (me) for (let k = 0; k < 10; k++) { const a = k * TAU / 10 + clock * 0.8; rect(x + Math.cos(a) * 21, 52 + Math.sin(a) * 21, 2, 2, k % 2 ? GOLD : '#fff6c8'); }
        alpha(v.out ? 0.55 : 1, () => put(img, x - 16, 80 - 44 + sip - (me ? Math.abs(Math.sin(clock * 9)) * 3 : 0), 2));
      });
      back('long', 0, 70);
      g.guests.forEach((v, i) => {
        const x = seatX(i);
        for (let k = 0; k < v.bowls; k++) put(bowlArt(), x - 17 + (k % 2), 80 - k * 4);
        put(itemArt(v.item), x + 0, 74);
        if (!v.out && Math.random() < 0.02) j.fx.puff(x - 9, 78 - v.bowls * 4);
      });
    },
    tip: (g) => `<ol class="dp-clues">${g.clues.map((k, i) => `<li class="${g.off === i ? 'off' : ''}">${G.UI.phrases(k.text)}</li>`).join('')}</ol>`,
    foot: (g) => `<span class="dp-note">${g.wrong ? '再认错一位，就都不说了' : '点一位客人'}</span>`,
    sig: (g) => [g.wrong, g.last, g.off].join(),
    down(j, g, p) { if (p.y < 24 || p.y > 104 || p.x < 0 || p.x > W) return; pick(G.clamp(Math.floor((p.x - 2) / 36.7), 0, 3)); },
    picked(j, g, r, i) {
      j.shown = 0;
      if (r === 'ok') { sfx('found'); const v = g.guests[i]; say('', `他放下勺子，${v.hat === 'none' ? '' : '摘了借来的帽子，'}${v.beard ? '擦掉胡子上的墨。' : '从领子里掏出一把胡子。'}`, 1.8); j.fx.spark(seatX(i), 52, 22, ['#fff6c8', GOLD, '#ffffff'], 60, 30); }
      else { sfx('hit0'); say('客人', WRONG[(i + g.clues.length + g.wrong + Math.floor(j.jokes++)) % WRONG.length], 1.9); }
    },
    done: (g) => (g.grade ? '<span>陶先生。吃遍十三省，今天坐在你家靠窗那张桌子边上</span>' : '<span>换一拨客人，再认一回</span>'),
  };

  // ---------- 立夏称人 ----------

  const PIVOT = { x: 48, y: 31 };
  const SCALEV = {
    draw(j, g, dt) {
      back('scale');
      const person = g.people[g.i], ang = g.tilt * 0.1, cos = Math.cos(ang), sin = Math.sin(ang), at = (d, up) => ({ x: PIVOT.x + d * cos + (up || 0) * sin, y: PIVOT.y + d * sin - (up || 0) * cos });
      const hook = at(-24), kg = at(g.x - PIVOT.x), leave = g.said && g.rest < 0.35 ? (0.35 - g.rest) / 0.35 : 0;
      // 后头排着的
      g.people.slice(g.i + 1).forEach((v, i) => stand(v.id, 88 + i * 17 - leave * 6, 101 - (Math.floor(clock * 3 + i) % 5 === 0 ? 1 : 0), 1, 'left'));
      stand('lu', 66, 101, 1, 'up');
      rect(PIVOT.x, 8, 1, PIVOT.y - 9, '#6a4a34'); rect(PIVOT.x + 1, 8, 1, PIVOT.y - 9, '#a8805a');
      // 筐绳、人、筐
      const by = hook.y + 53, bx = hook.x;
      for (const s of [-1, 1]) for (let i = 0; i <= 40; i++) { const u = i / 40; rect(bx + s * 17 * u, hook.y + u * 42, 1, 1, i % 4 ? '#8a6a48' : '#c8a878'); }
      const swing = person.sway ? Math.round(Math.sin(clock * 5)) : 0;
      stand(person.id, bx + swing, by - (who(person.id).small ? 8 : 4), 2);
      if (person.id === 'qin' && !g.lost) put(sheepArt(), bx - 9, by - 15);
      put(basketArt(), bx - 20, by - 12);
      if (j.gone) { const u = (clock - j.gone.t) / 0.9; if (u < 1) { if (j.gone.id === 'qin') put(sheepArt(), 34 + u * 90, 84 - Math.abs(Math.sin(u * 9)) * 10); else for (const s of [0, 1]) put(rockArt(), 32 + u * 26 + s * 9, 82 + u * 12 - Math.abs(Math.sin(u * 7 + s)) * 9); } }
      // 秤杆
      const far = P.markAt(SCALE.max) + 6 - PIVOT.x;
      for (let d = -28; d <= far; d++) { const p = at(d), w = d < 8 ? 4 : d < 60 ? 3 : 2; rect(p.x, p.y - Math.floor(w / 2) - 1, 1, w + 2, PAL.line); }
      for (let d = -27; d <= far - 1; d++) { const p = at(d), w = d < 8 ? 4 : d < 60 ? 3 : 2; rect(p.x, p.y - Math.floor(w / 2), 1, w, '#a8703f'); rect(p.x, p.y - Math.floor(w / 2), 1, 1, '#dcaa6c'); }
      for (let k = 0; k <= SCALE.max; k += 10) { const p = at(P.markAt(k) - PIVOT.x); rect(p.x, p.y, 1, 1, k % 50 ? '#ffe8a8' : '#ffffff'); if (k && k % 50 === 0) { rect(p.x, p.y - 3, 1, 2, '#ffffff'); number(String(k), p.x - (k > 99 ? 5 : 3), p.y - 10, '#fff6d8'); } }
      oval(PIVOT.x, PIVOT.y, 2, 2, PAL.line); rect(PIVOT.x, PIVOT.y, 1, 1, GOLD);
      // 砣
      for (let y = kg.y; y < kg.y + 9; y++) rect(kg.x, y, 1, 1, '#6a4a34');
      put(ironArt(), kg.x - 6, kg.y + 8);
      if (j.drag) alpha(0.35, () => oval(kg.x, kg.y + 16, 10, 9, '#ffffff'));
      // 平不平：右头的小牌子
      const flat = Math.abs(g.tilt) < 0.17, tip = at(far);
      rect(146, PIVOT.y - 12, 2, 25, DARK); rect(144, PIVOT.y - 2, 4, 5, DARK); rect(145, PIVOT.y - 1, 2, 3, flat ? '#8fe060' : GOLD);
      if (g.hold > 0 && !g.said) { frame(PIVOT.x + 20, 50, 46, 4); rect(PIVOT.x + 20, 50, 46, 4, DARK); rect(PIVOT.x + 20, 50, 46 * Math.min(1, g.hold / SCALE.hold), 4, GREEN); }
      if (g.said && g.said.ok) for (let i = 0; i < 6; i++) rect(tip.x - 4 + Math.cos(clock * 3 + i) * 7, tip.y + Math.sin(clock * 3 + i) * 7, 1, 1, GOLD);
    },
    tip: (g) => `<span class="pl-now">${g.i + 1}/${g.people.length}　${nameOf(g.people[g.i].id)}</span>`,
    foot: (g) => pips(g, SCALE.n),
    sig: (g) => [g.i, g.marks.length].join(),
    down(j, g, p, e) {
      if (p.y > H + 4) return;
      const near = Math.abs(p.x - g.x) < 16, base = near ? g.x : G.clamp(p.x, SCALE.x0, SCALE.x1);
      j.drag = { id: e.pointerId, x: p.x, base };
      if (!near && p.y < 74) P.slide(g, base); else j.drag.base = g.x;
    },
    move(j, g, p, e) { if (j.drag && j.drag.id === e.pointerId) { const was = Math.floor(P.readAt(g.x) / 10); P.slide(g, j.drag.base + p.x - j.drag.x); if (Math.floor(P.readAt(g.x) / 10) !== was) sfx('tap', 0.6); } },
    up(j) { j.drag = null; },
    key(g, n) { P.slide(g, g.x + n * 1.5); },
    each(j, g) { if (g.lost && !j.lost) { j.gone = { id: g.people[g.i].id, t: clock }; say('', g.event, 1.5); sfx(g.people[g.i].id === 'qin' ? 'pop' : 'clink'); } j.lost = g.lost; },
    scored(j, g, m) {
      const v = g.said, id = g.people[g.i].id;
      if (m) { sfx('stamp'); sfx('ding', 0.7); q('.dp-over').innerHTML = `<div class="dp-kg${v.small ? ' low' : ''}">${cn(v.kg)}斤</div>`; j.kgT = 1.5; } else sfx('miss');
      say(id, v.say, 1.6);
    },
    done: (g) => `<span>称了 ${g.score} 位，一共${cn(Math.floor(g.people.filter((_, i) => g.marks[i]).reduce((n, v) => n + v.w - (v.drop ? v.drop.w : 0), 0) / 100) || 0) === '零' ? '不到一百' : cn(Math.floor(g.people.filter((_, i) => g.marks[i]).reduce((n, v) => n + v.w - (v.drop ? v.drop.w : 0), 0) / 100)) + '百多'}斤</span>`,
    hint(j, g) { finger(g.x, PIVOT.y + 22, true); },
  };

  // ---------- 打雪仗 ----------

  const OUCH = { doubao: ['不算！', '这回也不算！', '嘴里都是雪！'], erniu: ['记你账上。', '第几个了？我数着呢。', '帽子！我的头绳！'], tiedan: ['……这是雪水。', '我没哭。', '我找我娘去！'] };

  const SNOWV = {
    draw(j, g, dt) {
      back('snow');
      for (const k of g.kids) {
        const low = k.duck > 0, hurt = k.hurt > 0.7, shake = hurt ? Math.round(Math.sin(clock * 46) * 1.4) : 0, step = low || hurt ? 0 : [1, 0, 2, 0][Math.floor(clock * k.speed * 0.36 + k.y) % 4];
        const img = who(k.id).sprite[hurt || low ? 'down' : k.dir > 0 ? 'right' : 'left'][step];
        if (low) { c.drawImage(img, 0, 0, 16, 14, Math.round(k.x - 8), Math.round(k.y - 18), 16, 14); put(mound(), k.x - 13, k.y - 9); }
        else put(img, k.x - 8 + shake, k.y - 22 - (step ? 1 : 0));
        if (hurt) { oval(k.x + shake, k.y - 21, 6, 2, '#ffffff'); rect(k.x - 5 + shake, k.y - 13, 3, 2, '#ffffff'); if (k.id === 'tiedan') { rect(k.x - 5 + shake, k.y - 11 + (clock * 20) % 5, 1, 2, '#7ac0f0'); rect(k.x + 4 + shake, k.y - 11 + (clock * 20 + 2) % 5, 1, 2, '#7ac0f0'); } }
      }
      for (const b of g.balls) {
        const u = b.t / b.dur, x = G.lerp(b.x0, b.x1, u), y = G.lerp(b.y0, b.y1, u), z = 4 * 15 * u * (1 - u), r = Math.round(4 - 1.6 * u);
        oval(x, y + 3, r, 1, 'rgba(70,90,130,0.25)');
        oval(x, y - z, r + 1, r + 1, PAL.line); oval(x, y - z, r, r, '#ffffff'); rect(x, y - z + 1, r, r - 1, '#dbe6f4');
      }
      // 自家这边：鲁木匠一个劲往边上扔
      const me = j.throwT > 0 ? 1 : 0; j.throwT = Math.max(0, (j.throwT || 0) - dt);
      stand('ayu', 72, 101 - me * 2, 1, 'up', me ? 1 : 0);
      stand('lu', 104, 101 - (j.luT > 1.9 ? 2 : 0), 1, 'up', j.luT > 1.9 ? 2 : 0);
      if (g.cool <= 0 && !me) { oval(81, 87, 3, 3, PAL.line); oval(81, 87, 2, 2, '#ffffff'); }
      for (const x of [50, 62, 75, 88, 101, 114]) { oval(x, 101, 9, 5, PAL.line); } for (const x of [50, 62, 75, 88, 101, 114]) { oval(x, 102, 8, 5, '#ffffff'); rect(x - 5, 102, 11, 2, '#dfe9f6'); }
      if (j.phase === 'play' && !g.done) {
        if ((j.luT = (j.luT || 0) - dt) <= 0) { j.luT = 2.2; j.lu = { t: 0, x: 118 + Math.random() * 40, y: 30 + Math.random() * 40 }; }
        if ((j.backT = (j.backT == null ? 5 : j.backT) - dt) <= 0) { j.backT = 4 + Math.random() * 3; j.splat = { t: 0, x: 24 + Math.random() * 100, y: 26 + Math.random() * 44 }; sfx('thud'); }
      }
      if (j.lu && (j.lu.t += dt) < 0.8) { const u = j.lu.t / 0.8, y = G.lerp(86, j.lu.y, u) - 60 * u * (1 - u), x = G.lerp(110, j.lu.x, u); oval(x, y, 3, 3, PAL.line); oval(x, y, 2, 2, '#ffffff'); }
      if (j.splat && (j.splat.t += dt) < 1.5) { const s = j.splat, a = s.t < 0.9 ? 0.96 : 0.96 * (1 - (s.t - 0.9) / 0.6); alpha(Math.max(0, a), () => { oval(s.x, s.y, 13, 11, '#ffffff'); for (let i = 0; i < 9; i++) oval(s.x + Math.cos(i * 0.7) * 16, s.y + Math.sin(i * 0.7) * 13, 3 - (i % 2), 3 - (i % 2), '#ffffff'); rect(s.x - 5, s.y + 8, 3, 6 + s.t * 9, '#ffffff'); rect(s.x + 5, s.y + 6, 2, 4 + s.t * 7, '#ffffff'); oval(s.x + 3, s.y + 3, 7, 5, '#dfe9f6'); }); }
      const left = Math.max(0, 1 - g.t / SNOW.time);
      rect(44, 3, 62, 5, DARK); rect(45, 4, 60 * left, 3, left < 0.25 ? '#ff6a4a' : '#8fd05a');
    },
    tip: (g) => `<span class="pl-now">${job.phase === 'play' && !g.thrown ? '往他们前头扔' : `中了 ${g.score} 个`}</span>`,
    foot: (g) => `<div class="dp-bar"><i style="width:${Math.min(100, (g.score / SNOW.good) * 100)}%"></i><u style="left:${(SNOW.ok / SNOW.good) * 100}%"></u></div>`,
    sig: (g) => [g.score, !!g.thrown].join(),
    down(j, g, p) { if (p.x < -6 || p.x > W + 6 || p.y < -6 || p.y > H + 6) return; if (P.throw(g, p.x, p.y)) { sfx('throw'); j.throwT = 0.18; } },
    each(j, g) {
      for (const h of g.hits.splice(0)) {
        for (let i = 0; i < 6; i++) j.fx.spark(h.x, h.y - 2, 2, ['#ffffff', '#dbe6f4'], h.id ? 46 : 26, 16);
        if (h.id) { sfx('hit1'); j.pops.push({ x: h.x, y: h.y - 14, t: 0 }); say(h.id, OUCH[h.id][j.jokes++ % 3], 1.1); } else sfx('thud', 0.5);
      }
    },
    done: (g) => `<span>扔了 ${g.thrown} 个，中了 ${g.score} 个${g.score ? '。鲁木匠一个也没中，说是风歪' : ''}</span>`,
    hint(j, g) { const b = g.balls[g.balls.length - 1]; if (b && b.t < 0.25) finger(b.x1, b.y1, true); },
  };

  // ---------- 酿酒 ----------

  const bicon = (id) => G.Icons.get('brew_' + id);
  const BREWV = {
    draw(j, g, dt) {
      back('brew');
      const fire = g.stage === 'fire' && j.phase !== 'done', x = 75, y = fire ? 24 : 38;
      stand('laozhou', 24, 98, 2);
      if (fire) {
        rect(43, 74, 64, 26, PAL.line); rect(44, 75, 62, 24, '#9a4f3a'); rect(44, 75, 62, 2, '#c8785a'); rect(56, 82, 38, 17, '#2b1a20');
        const p = 0.35 + g.v * 1.1;
        for (let k = -15; k <= 15; k += 5) { const h = Math.max(2, Math.round((6 + 3 * Math.sin(clock * 11 + k * 1.9) + 2 * Math.sin(clock * 17 + k)) * p)); rect(75 + k - 2, 98 - h, 5, h, PAL.fire[3]); rect(75 + k - 1, 98 - Math.round(h * 0.7), 3, Math.round(h * 0.7), PAL.fire[2]); rect(75 + k, 98 - Math.round(h * 0.4), 1, Math.round(h * 0.4), PAL.fire[0]); }
        alpha(0.10 + g.v * 0.18, () => rect(0, 0, W, H, '#ff8a2e'));
        if (Math.random() < 0.08 + g.v * 0.3) j.fx.puff(68 + Math.random() * 14, 24);
      } else { oval(x, 90, 28, 4, 'rgba(30,16,20,0.4)'); }
      put(urnArt(), x - 27, y - (j.bump > 0 ? 1 : 0));
      j.bump = Math.max(0, (j.bump || 0) - dt);
      if (j.phase === 'done' && g.grade) { oval(75, 40, 13, 3, PAL.line); oval(75, 39, 12, 3, '#c89a6a'); rect(63, 38, 25, 3, '#c89a6a'); rect(66, 43, 19, 2, '#c8402e'); }      // 封了泥，扎上红绳
      // 挑对的料落进坛子
      const last = g.put[g.put.length - 1];
      if (g.stage === 'pick' && last && g.rest > 0.1) { const u = 1 - (g.rest - 0.1) / 0.5; if (u < 0.92) put(bicon(last), 75 - 14, 2 + u * u * 30 - 14 * (1 - u), 2); }
      if (!fire) return;
      const gx = 126, y0 = 12, gh = 62, w = 11, at = (v) => y0 + (1 - G.clamp(v, 0, 1)) * gh, band = FIRE.band + 0.025 * g.ease;
      frame(gx, y0, w, gh); rect(gx, y0, w, gh, '#c8503a'); rect(gx, y0 + gh * 0.3, w, gh * 0.4, '#d8903a'); rect(gx, y0 + gh * 0.7, w, gh * 0.3, '#5a8ab0');
      const top = at(g.center + band), bot = at(g.center - band);
      rect(gx, top, w, bot - top, g.ok ? '#9be070' : GREEN); rect(gx, top, w, 1, '#e4ffd0'); rect(gx, bot - 1, w, 1, '#3f7e34');
      const vy = Math.round(at(g.v));
      rect(gx - 5, vy - 2, w + 10, 5, PAL.line); rect(gx - 4, vy - 1, w + 8, 3, g.ok ? '#ffffff' : '#ffd0b0');
    },
    tip(g) {
      if (g.stage === 'fire') return `<span class="pl-now">${G.UI.phrases('按住添火，松手压火，别出绿框')}</span>`;
      return `<b class="dp-torn">「${G.UI.phrases(g.clues[Math.min(2, g.i)].text)}」</b><span>坛底刻的字磨掉了一半。${['头', '第二', '第三'][Math.min(2, g.i)]}样是什么？</span>`;
    },
    foot(g) {
      if (g.stage === 'fire') return `<div class="dp-bar"><i style="width:${Math.min(100, g.frac * 100)}%"></i><u style="left:${FIRE.ok * 100}%"></u><u class="best" style="left:${FIRE.good * 100}%"></u></div>`;
      return `<div class="dp-cards goods">${g.baskets.map((id, i) => `<button class="act alt dp-good" data-a="pick" data-i="${i}" ${g.put.includes(id) ? 'disabled' : ''}>${G.Icons.img('brew_' + id, 'l')}<span>${P.BREW[id].name}</span></button>`).join('')}</div>`;
    },
    sig: (g) => [g.i, g.stage, g.put.length].join(),
    down(j, g) { P.press(g); }, up(j, g) { P.release(g); },
    picked(j, g, r, i) {
      if (r === 'ok') { sfx('bubble'); j.bump = 0.2; say('laozhou', ['嗯，是这个。', '对，闻着像。', '就是它。'][g.put.length - 1], 1.1); } else { sfx('hit0'); say('laozhou', ['闻着不像。', '这个……她没放过。', '再闻闻。'][j.jokes++ % 3], 1.4); wiggle(i, true); }
    },
    each(j, g, dt) {
      if (g.stage !== 'fire') return;
      if ((j.hiss = (j.hiss || 0) - dt) <= 0) { j.hiss = 0.55; sfx('sizzle', 0.3 + g.v * 0.7); }
      const bar = q('.dp-bar i'); if (bar) bar.style.width = Math.min(100, g.frac * 100) + '%';
      const bad = g.ok ? 0 : g.v > g.center ? 1 : -1;
      if (bad !== j.bad) { j.bad = bad; if (bad && g.fire > 1.5 && !(j.sayT > 0)) say('laozhou', bad > 0 ? '火大了。' : '要灭了。', 0.9); }
    },
    done: (g) => `<span>${g.put.map((id) => P.BREW[id].name).join('、')}${g.grade ? '，一样一把。' : '，可惜了。'}</span>`,
    rehearse(g) { if (g.stage === 'pick') { g.stage = 'fire'; g.put = g.clues.map((k) => k.id); } },
    hint(j, g) { finger(98, 88, g.hold); },
  };

  // ---------- 尝三碗 ----------

  const REVEAL = {
    sanniang: '谁嫌胡椒多了？', lu: '汤是平的，是碗歪。', ajin: '……尝出来了？', doubao: '我就尝了一口。一大口。', erniu: '十个，你吃了几个？', qin: '咩……它自己掉进去的。',
    laozhou: '船上就这个味。', laohe: '垫子送你，碗还我。', yunjie: '有葱的那碗，不是我的。', xiaoman: '馕泡软了才好吃。', azhou: '……就糊了一点。',
  };
  const TASTE = {
    quiet: true,
    draw(j, g) {
      back('taste');
      const b = g.bowls[g.i], shown = g.last >= 0 && g.rest > 0, k = Math.min(1, j.bowlT / 0.3);
      stand('tao', 22, 82, 2);
      stand('tiedan', 128, 77 + (shown || g.done ? 0 : Math.round(Math.sin(clock * 24) * 0.6)), 2);
      if (shown) { const u = Math.min(1, j.shown / 0.2); stand(b.who, 75, 100 - u * (who(b.who).small ? 34 : 29), 2); }
      back('long', 0, 70);
      g.bowls.forEach((v, i) => { if (i < g.i) { put(bowlArt('#fffaf0'), 8 + i * 17, 92); } else if (i > g.i) put(bowlArt(A.broth(v.who)), 108 + (i - g.i) * 17 - 14, 92); });
      const y = 58 - (1 - k) * 20;
      oval(75, 94, 24, 3, 'rgba(50,26,16,0.35)');
      if (j.phase === 'done') return;
      alpha(k, () => put(soupArt(b.who), 46, y));
      if (Math.random() < 0.09) j.fx.puff(62 + Math.random() * 26, 62);
      if (!shown && j.bowlT > 0.9 && j.bowlT < 1.7) { const u = (j.bowlT - 0.9) / 0.8, sx = 96 + Math.sin(u * Math.PI) * -14, sy = 66 - u * 14; rect(sx, sy, 13, 2, '#8a5a3c'); oval(sx, sy + 1, 4, 2, PAL.line); oval(sx, sy + 1, 3, 1, A.broth(b.who)); }
    },
    tip(g) { const k = P.COOKS[g.bowls[g.i].who]; return `<b>${G.UI.phrases(k.look)}</b><b class="dp-sip">${G.UI.phrases(k.sip)}</b>`; },
    foot(g) {
      const b = g.bowls[g.i], shown = g.last >= 0;
      return `<div class="dp-who">${b.options.map((id, i) => `<button class="act alt${shown ? (id === b.who ? ' right' : i === g.last ? ' wrong' : ' off') : ''}" data-a="pick" data-i="${i}" ${shown ? 'disabled' : ''}><img class="px" src="${faceUrl(id)}" alt="" draggable="false"><span>${nameOf(id)}<small>${P.COOKS[id].way}</small></span></button>`).join('')}</div>`;
    },
    sig: (g) => [g.i, g.last].join(),
    fresh: (j, g) => { if (j.bowl !== g.i) { j.bowl = g.i; j.bowlT = 0; } },
    picked(j, g, r) { const b = g.bowls[g.i].who; j.shown = 0; sfx(r === 'ok' ? 'hit2' : 'hit0'); say(b, REVEAL[b], r === 'ok' ? 1 : 1.6); if (r === 'ok') j.fx.spark(75, 60, 16, ['#fff6c8', GOLD, '#ff9a3c'], 56, 30); },
    done: (g) => `<span>${g.bowls.map((b, i) => `${nameOf(b.who)}${g.marks[i] ? '' : '（没猜着）'}`).join('、')}</span>`,
  };
  const faceUrl = (id) => memo('face:' + id, () => { const img = who(id).bust.down[0], b = Px.make(16, 16); b.getContext('2d').drawImage(img, 0, 1, 16, 16, 0, 0, 16, 16); return b.toDataURL(); });

  const VIEW = { couplet: COUPLET, egg: EGGV, critic: CRITIC, scale: SCALEV, snow: SNOWV, brew: BREWV, taste: TASTE };

  // ---------- 窗口里的字和按钮 ----------

  const busy = () => !!job && job.phase === 'play' && !job.quit;
  function show() {
    const j = job, d = P.GAMES[j.id], v = VIEW[j.id], g = j.g, tip = q('.wok-tip'), foot = q('.wok-foot'), grade = q('.wok-grade');
    j.root.className = `wok playing dp k-${j.id} at-${j.phase}${j.phase === 'play' && g.stage ? ' s-' + g.stage : ''}${v.quiet ? ' quiet' : ''}`;
    grade.textContent = ''; grade.className = 'wok-grade';
    if (j.phase === 'intro') {
      tip.innerHTML = `<b>${G.UI.phrases(d.how)}</b>`;
      foot.innerHTML = '<button class="act go" data-a="go">开始</button>';
    } else if (j.phase === 'play') { tip.innerHTML = v.tip(g); foot.innerHTML = v.foot(g); }
    else {
      grade.className = 'wok-grade g' + g.grade;
      grade.textContent = ['没成', '成了', '漂亮！'][g.grade];
      tip.innerHTML = `<b>${G.UI.phrases(d.win[g.grade])}</b>${v.done(g)}`;
      foot.innerHTML = g.grade ? '<button class="act alt" data-a="go">再玩一次</button><button class="act go" data-a="close">好了</button>'
        : `<button class="act alt" data-a="close">${j.arg.best ? '好了' : '先不玩了'}</button><button class="act go" data-a="go">再来一局</button>`;
    }
    q('.dp-over').innerHTML = v.over ? v.over(g) : '';
    j.sig = v.sig(g);
  }
  /** 局里变了才改字。 */
  function sync() {
    const j = job, v = VIEW[j.id], g = j.g, sig = v.sig(g);
    if (sig === j.sig) return;
    j.sig = sig;
    j.root.className = `wok playing dp k-${j.id} at-${j.phase}${g.stage ? ' s-' + g.stage : ''}${v.quiet ? ' quiet' : ''}`;
    q('.wok-tip').innerHTML = v.tip(g);
    q('.wok-foot').innerHTML = v.foot(g);
    if (v.over) q('.dp-over').innerHTML = v.over(g);
  }

  const blank = () => ({ jokes: Math.floor(Math.random() * 3), hop: 0, hopper: '', ink: 0, pops: [], drag: null, gone: null, lost: 0, eat: 0, splat: null, lu: null, luT: 1.4, backT: null, throwT: 0, bowl: -1, bowlT: 0, shown: 0, bad: 0, doneT: 0, kgT: 0, sayT: 0, wait: 0 });
  function begin() {
    const j = job;
    Object.assign(j, blank(), { g: P.start(j.id, Object.assign({}, j.arg.opts, { ease: j.ease })), phase: 'play' });
    hush();
    show();
  }
  const hush = () => { job.sayT = 0; q('.dp-say').className = 'dp-say'; };
  function finish() {
    const j = job, g = j.g;
    j.phase = 'done'; j.doneT = 0; j.drag = null;
    if (g.grade) { if (!j.arg.best || g.grade > j.arg.best.grade) j.arg.best = { grade: g.grade, score: g.score }; j.ease = 0; } else j.ease++;
    P.settle(G.state, g);
    hush();
    sfx(['burnt', 'good', 'perfect'][g.grade]);
    if (g.grade) j.fx.cheer(g.grade === 2);
    show();
  }

  // ---------- 手指 ----------

  const spot = (e) => G.Arcade.spot(job.cv, e);
  /** 点了第几样：先问规则，再看各样怎么应。 */
  function pick(i) {
    const j = job;
    if (!busy() || j.g.done) return;
    const was = j.g.stage, r = P.pick(j.g, i);
    if (r) VIEW[j.id].picked(j, j.g, r, i, was);
    sync();
    if (r && r !== 'ok') wiggle(i, j.id === 'couplet' || j.id === 'brew');
  }
  function down(e) {
    if (!job) return;
    if (e.target.closest('.x')) { job.quit = true; return; }
    const v = VIEW[job.id];
    if (e.button || job.phase !== 'play' || job.g.done || !v.down || (e.target.closest('button') && job.id !== 'egg')) return;
    v.down(job, job.g, spot(e), e);
  }
  function move(e) { const v = job && VIEW[job.id]; if (v && v.move && job.phase === 'play') v.move(job, job.g, spot(e), e); }
  function up(e) { const v = job && VIEW[job.id]; if (v && v.up && job.phase === 'play') v.up(job, job.g, e); }

  G.Panels.define('dayplay', {
    title: (arg) => P.GAMES[arg.game].name,
    sub: '玩的时候钟停着',
    dialog: true,
    cls: 'wok-sheet play-sheet dp-sheet',
    locked: busy,
    render: () => G.Arcade.html('playing dp', '<div class="dp-over"></div><div class="dp-say" aria-live="polite"></div><div class="pl-demo">看人玩一把</div>'),
    onOpen: (body, arg) => {
      job = Object.assign({ id: arg.game, arg, phase: 'intro', fx: G.Arcade.sparks(rect), g: P.start(arg.game, arg.opts), quit: false, ease: 0 }, blank());
      if (VIEW[job.id].rehearse) VIEW[job.id].rehearse(job.g);
      c = G.Arcade.mount(body, job, { big: true, down, move, up, fit: () => job.root.style.setProperty('--k', parseFloat(job.cv.style.width) / W + 'px') });      // 画面上的一格是几个像素：叠在上头的字照着它放大
      show();
    },
    onClose: (arg) => {
      job = null;
      if (arg.done) arg.done(arg.best || { grade: 0, score: 0 });
    },
    on: (a, d) => {
      const j = job;
      if (!j || (j.phase === 'done' && j.doneT < 0.45)) return;                 // 手还没停下来，先不认
      if (a === 'close') G.Panels.close();
      else if (a === 'go' && j.phase !== 'play') begin();
      else if (a === 'pick') pick(+d.i);
    },
  });
  /** 开一局小游戏；玩完做 done({ grade 0 没成 | 1 成了 | 2 漂亮, score })。 */
  V.open = (game, opts, done) => G.Panels.open('dayplay', { game, opts: opts || {}, done, best: null });

  // ---------- 每帧 ----------

  function step(dt) {
    const j = job, v = VIEW[j.id];
    j.bowlT += dt; j.shown += dt; j.hop = Math.max(0, j.hop - dt);
    if (j.sayT > 0 && (j.sayT -= dt) <= 0) q('.dp-say').className = 'dp-say';
    if (j.kgT > 0 && (j.kgT -= dt) <= 0) q('.dp-over').innerHTML = '';
    if (j.phase === 'intro' && !v.quiet) {                                      // 示范：自己跟自己玩一把
      if (j.g.done && (j.wait += dt) > 0.8) { Object.assign(j, blank()); j.g = P.start(j.id, j.arg.opts); if (v.rehearse) v.rehearse(j.g); }
      P.auto(j.g, dt); P.tick(j.g, dt);
      if (j.g.hits) j.g.hits.length = 0;
    } else if (j.phase === 'play') {
      const g = j.g, n = g.marks.length;
      if (g.done) { if ((j.doneT += dt) > 0.4) finish(); }
      else {
        for (let left = dt; left > 0 && !g.done; left -= 1 / 60) P.tick(g, Math.min(left, 1 / 60));
        if (v.scored) for (let i = n; i < g.marks.length; i++) v.scored(j, g, g.marks[i]);
        if (v.each) v.each(j, g, dt);
        if (v.fresh) v.fresh(j, g);
        sync();
      }
      if (!job) return;
    } else j.doneT += dt;
    v.draw(j, j.g, dt);
    if (j.phase === 'intro' && v.hint) v.hint(j, j.g);
    j.fx.draw(dt);
    for (const p of j.pops) { p.t += dt; if (p.t < 0.9) number('+1', p.x - 4, p.y - p.t * 14, GOLD); }
    j.pops = j.pops.filter((p) => p.t < 0.9);
  }
  /** 每帧调用（小窗开着、世界停着的时候也要走）。 */
  V.update = (dt) => { clock += dt; if (job) step(Math.min(dt, 0.1)); };
  /** 正开着的小窗（测试用）。 */
  V.current = () => job;

  V.init = () => {
    window.addEventListener('keydown', (e) => {
      if (!busy() || job.g.done) return;
      const v = VIEW[job.id], g = job.g, n = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 }[e.key];
      if (/^[1-6]$/.test(e.key)) pick(e.key - 1);
      else if (n && job.id === 'egg') { if (!e.repeat && P.push(g, n)) sfx('tap'); }
      else if (n && v.key) v.key(g, n);
      else if (e.key === ' ' && job.id === 'brew') P.press(g);
      else return;
      e.preventDefault();
    });
    window.addEventListener('keyup', (e) => { if (e.key === ' ' && busy()) P.release(job.g); });
    window.addEventListener('blur', () => { if (busy()) { P.release(job.g); job.drag = null; } });
  };
})(globalThis.G = globalThis.G || {});
