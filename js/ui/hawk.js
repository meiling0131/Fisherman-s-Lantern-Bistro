// 敲锣那一场的界面：牌子上、鱼宴告示里的按钮，敲以前问一句；铁蛋和锣，涌来的人，头顶上的话；横幅、大按钮、散场那句。开了局才下载。
// 规则在 shop/hawk.js，画在 art/hawk.js。没到的时候人照来、钱照收，只是看不见。
(function (G) {
  'use strict';

  const H = G.Hawk, A = G.HawkArt, U = G.UI, R = G.Render, P = G.Panels, TILE = G.TILE, S = G.Sprites, on = G.Town.hear, play = (name, k) => G.Audio.play(name, k);
  const UI = (G.HawkUI = {}), BOY = G.DayLore.CAST.tiedan;
  const LINE = { color: '#fff3d6', dur: 1.8 };

  G.Audio.add({
    // 小铜锣：敲下去一声脆的，尾音往上翘
    hawkGong: (n, { tone, noise }) => { noise(0.05, 0.2, 3000, 0.9); tone('sine', 610, 690, 0.95, 0.16); tone('sine', 915, 1010, 0.6, 0.08); tone('triangle', 1500, 1620, 0.28, 0.035); tone('sine', 305, 325, 0.8, 0.07); },
  });

  // ---------- 按钮、问一句 ----------

  /** 牌子上、告示里的那个按钮：来几位、多少钱；敲不了的，底下写着为什么。小馆还小的时候没有。 */
  UI.btn = (s) => {
    if (!H.fee(s)) return '';
    const why = H.why(s);
    return `<button class="act hawk${why ? ' off' : ''}" data-a="hawk"><span>${U.ico('gong')}叫铁蛋敲锣</span><small>${U.esc(why || `来 ${H.crowd(s)} 位，买了带走 · ${H.fee(s)} 金币`)}</small></button>`;
  };
  /** 敲以前问一句：来多少人、菜够不够、今天敲划不划算、多少钱、下一回哪天。 */
  UI.ask = () => {
    const s = G.state, why = H.why(s), n = H.crowd(s), { have, make } = H.stock(s), dish = G.Feast.phase(s) === 'day' ? '主题菜' : '菜';
    if (why) return U.toast(why, 'warn');
    P.confirm({
      title: '叫铁蛋敲锣', danger: false, yes: `敲吧 · ${H.fee(s)}`, no: '再等等',
      text: [
        s.hawk.n ? '' : '对门的铁蛋，嗓门是全村最大的。哭出来的。',
        `敲一个钟头，吆喝来 ${n} 位，买了带走，不占桌。`,
        have >= n ? `${dish}够：台上有 ${have} 份。` : have + make >= n ? `台上${dish} ${have} 份，料还能做 ${make} 份。` : `${dish}只凑得出 ${have + make} 份。先备足了，再敲不迟。`,
        G.Feast.phase(s) === 'day' ? '' : `今天多半赚不回锣钱。第 ${G.Feast.nextDay(s.day)} 天办鱼宴，那天敲才划算。`,
        `要 ${H.fee(s)} 金币，下一回得等到第 ${s.day + H.EVERY} 天。`,
      ].filter(Boolean).join('\n'),
      onYes: () => { const no = H.why(G.state); if (H.strike(G.state)) P.close(); else U.toast(no, 'warn'); U.refresh(); },
    });
  };

  // ---------- 说话：同一时候只有一个人开口 ----------

  const CRY = ['出锅喽——热乎的！', '带走不用等座——！', '再不来，就没啦——！', '都来，都来——！'];
  const COME = ['哪儿敲锣？', '等等我！', '慢点跑，有的是！', '那边！那边！', '我闻见了！'];
  const WAIT = ['给我留一份！', '闻着味儿来的。', '前头的，快点呀。', '下一个是我吧？', '家里还等着呢。'];
  const LACK = ['还没出锅？', '锅里响着呢，快了。', '……好香，更饿了。'];
  const GOT = ['热乎的，走喽！', '回家吃去。', '真香……路上就得没。', '拎好了，别洒了。'];
  let calm = 0, turn = 0, spoke = 0, drop = 0;
  const pick = (list) => list[turn++ % list.length];
  const above = (a, text, dy, more) => R.float(a.x, a.y - (dy || 36), text, Object.assign({}, LINE, more));
  const boy = () => ({ x: (H.post.x + 0.5) * TILE + 3, y: (H.post.y + 1) * TILE - 2 });
  const shout = (text, more) => above(boy(), text, 31, Object.assign({ color: '#ffe27a' }, more));
  /** 看得见的人里随便挑一位，隔两三秒说一句。 */
  function chatter(dt) {
    if ((calm -= dt) > 0 || !H.folk.length || G.Talk.on()) return;
    const c = H.folk[Math.floor(Math.random() * H.folk.length)];
    if (!G.Sim.seen(c.a) || c.st === 'take' || c.st === 'step') { calm = 0.2; return; }
    calm = 2 + Math.random() * 1.2;
    if (c.st === 'leave') { if (c.got) above(c.a, pick(GOT)); } else above(c.a, pick(c.st === 'come' ? COME : c.want && G.state.dishes[c.want] ? WAIT : LACK), c === front() ? 58 : 44);
  }
  UI.update = (dt) => { if (drop > 0) drop = Math.max(0, drop - dt); if (!G.Town.at) chatter(dt); };

  // ---------- 画 ----------

  const looks = new Map(), WALK = [1, 0, 2, 0];
  const lookOf = (c) => looks.get(c.id) || looks.set(c.id, S.plain(c.seed)).get(c.id);
  /** 等着的里头排在最前面的。 */
  const front = () => H.folk.find((c) => c.st === 'wait');
  /** 头上冒菜的气泡的：正递钱的、往前走的、下一位，最多三个；别的只顶个小碗，免得满天都是气泡。 */
  const loud = () => H.folk.filter((c) => c.st === 'step' || c.st === 'take').concat(front() || []).slice(0, 3);
  const home = () => !G.Town.at && !G.Home.inside;

  R.actors.push((queue) => { if (home()) for (const c of H.folk) queue(c.a, lookOf(c)); });
  R.things.push((add, env) => {
    if (!home()) return;
    for (const c of H.folk) {
      if (c.st !== 'leave' || !c.got) continue;
      const { a } = c, step = a.moving ? WALK[Math.floor(a.anim * 8) % 4] : 0, left = a.dir === 'left', swing = step === 1 ? 1 : step === 2 ? -1 : 0;      // 纸包拎在外头那只手上，一步一晃
      add(a.y + (a.dir === 'up' ? -0.1 : 0.1), A.parcel(), Math.round(a.x) + (left ? -10 : 1) + (a.dir === 'left' || a.dir === 'right' ? swing : 0), Math.round(a.y) - 12);
    }
    if (H.on()) gong(add, env);
  });
  /** 铁蛋和锣：刚来的时候从天上落下来，咚一声墩在地上；要敲了先举起来。 */
  function gong(add, env) {
    const { x, y } = boy(), s = G.state, up = Math.round((drop / 0.3) ** 2 * 26), hit = H.hit, dx = hit < 0.09 ? 1 : hit < 0.2 ? 2 : hit < 0.36 ? -1 : hit < 0.5 ? 1 : 0, ready = s.hawk.t > 0 && H.soon < 0.32;
    const X = x + 7, Y = y + 1, sprite = G.DaysArt.look(BOY).sprite, idle = s.hawk.t <= 0;
    add(y - 0.2, A.stand(dx, hit < 0.09), X, Y - A.stand(0, false).height + 1 - up);
    const wipe = idle && Math.sin(env.time * 2.2) > 0, face = idle ? 'down' : 'right';
    add(y, sprite[face][!idle && hit < 0.14 ? 1 : 0], Math.round(x) - 8 + (hit < 0.14 ? 1 : 0), Math.round(y) - 22 - up - (ready ? 1 : 0));
    if (!idle) add(y + 0.1, A.mallet(ready || hit > 0.5), Math.round(x) + (hit < 0.14 ? 3 : 1), Math.round(y) - (ready || hit > 0.5 ? 24 : 18) - up);
    else if (wipe) add(y + 0.1, A.mallet(true), Math.round(x) - 14, Math.round(y) - 20);
    if (G.Light.dark(s.clock)) R.lit.push({ x: X + A.AX, y: Y - 16, r: 46 });
  }
  R.signs.push((g, cam) => {
    if (!home()) return;
    if (H.on() && H.hit < 0.8) { const b = boy(); A.wave(g, b.x + 7 + A.AX - cam.x, b.y + 1 - 35 + A.AY - cam.y, H.hit / 0.8, H.beat < 4 ? 40 : 24); }
    if (G.Talk.on()) return;
    const top = loud(), have = G.state.dishes, f = Math.floor(R.time * 2.4);
    for (const c of H.folk) {
      if (c.st === 'leave' || !R.onScreen(c.a.x - 12, c.a.y - 50, 24, 54)) continue;
      if (top.includes(c) && c.want) { R.remind(c.a.x, c.a.y - 47, c.want, c.st !== 'wait'); continue; }
      g.drawImage(A.bowl((f + c.id) % 2, !have[c.want]), R.sx(c.a.x) - 5, R.sy(c.a.y) - 32 - ((f + c.id) % 4 ? 0 : 1));
    }
  });

  // ---------- 出了什么事 ----------

  const DUST = ['#e6cf9a', '#d7bf8e', '#fff3d0'];
  /** 离得远、隔着屋子，锣声小一点。 */
  const loudness = () => { const p = G.player; return G.Home.inside ? 0.25 : G.clamp(1.15 - Math.hypot(p.x - boy().x, p.y - boy().y) / 330, 0.3, 1); };
  on('hawk:start', () => {
    drop = 0.3; calm = 1.6; turn = Math.floor(Math.random() * 9); spoke = 0; looks.clear();
    const b = boy();
    setTimeout(() => { R.burst(b.x + 12, b.y, 14, DUST, 40, 90, 0.5); play('thud', 0.7); }, 300);
    if (G.state.hawk.n === 1) setTimeout(() => shout('真让我敲？那我使劲了！', { dur: 1.6 }), 200);
  });
  on('hawk:beat', (e) => {
    play('hawkGong', loudness() * (e.n < 4 ? 0.95 : 0.55));
    if (home() && (e.n < 4 || e.n % 5 === 0)) shout(e.n === 3 ? '当————！' : '当——！', { big: true, dur: 0.9 });
    else if (e.n % 5 === 2) shout(CRY[Math.floor(e.n / 5) % CRY.length], { dur: 2 });
  });
  on('hawk:sold', (e) => {
    if (G.Home.inside) return;
    play('coin', 0.45);
    if (G.Sim.seen(e.who.a)) R.float(e.x, e.y - 30, '+' + e.amount, { icon: 'coin', color: '#ffe27a', dur: 1.2 });
  });
  on('hawk:gone', (e) => { if (spoke++ < 3) above(e.who.a, '下回早点来……', 36, { color: '#d8e4f0' }); });
  G.bus.on('hawk:end', (e) => {
    const lost = e.came - e.sold;
    if (!G.Town.at && H.post && e.came) shout(lost > e.sold ? '……嗓子白喊了。' : '敲完了……手麻。', { dur: 2.2 });
    U.toast(e.back ? `锣停了：来了 ${e.came} 位，卖出 ${e.sold} 份，没赶来的退回 ${e.back} 金币` : `锣歇了：来了 ${e.came} 位，卖出 ${e.sold} 份，进账 ${e.coins} 金币`, lost > e.sold ? '' : 'good');
  });

  // ---------- 点得着：说一句，她照样往那儿走 ----------

  const TAP = ['我排着呢，没插队。', '你家锣，敲得我筷子都掉了。', '带走，带走，不占你地方。', '老板娘，给挑个大份的！'];
  const BOYS = ['我不累！……手有点累。', '这回没哭。', '你听，全村的狗都醒了。'];
  G.Sim.extras.unshift({
    pick(x, y) {
      if (!home() || !(H.on() || H.folk.length)) return false;
      const b = boy(), c = H.folk.filter((q) => G.Actor.hit(q.a, x, y)).sort((p, q) => q.a.y - p.a.y)[0];
      if (H.on() && x > b.x - 9 && x < b.x + 36 && y > b.y - 34 && y < b.y + 5) { shout(pick(BOYS)); play('say', 0.6); }
      else if (c) { G.Actor.face(c.a, G.player.x, G.player.y); above(c.a, c.st === 'leave' ? (c.got ? pick(GOT) : '下回早点来……') : pick(TAP), 44); play('say', 0.6); calm = Math.max(calm, 1.6); }
      return false;
    },
  });

  // ---------- 横幅、大按钮 ----------

  U.strips.hawk = {
    data() {
      const s = G.state, h = s.hawk;
      if (!H.on()) return null;
      const n = `${h.sold}/${h.size}`, left = Math.ceil((h.t / G.SEC_PER_HOUR) * 60);
      return h.t > 0 ? { icon: 'gong', text: `铁蛋在敲锣，还有 ${left} 分`, n: `拿走 ${n}`, frac: h.t / G.SEC_PER_HOUR } : { icon: 'gong', text: `锣歇了，${h.left} 位还在等菜`, n, frac: H.mood() };
    },
    tap() { const d = G.map.restaurant.door[0]; if (!G.Town.at) G.Sim.walk((d.x + 1) * TILE, (d.y + 3.5) * TILE, null, 14, true); },
  };
  let told = 0;
  U.asks.soon.push((s) => {
    const h = H.hint(s);
    if (h && told !== s.day) { told = s.day; U.toast(`金匾还差 ${h.lack} 份。要不，叫铁蛋敲一回锣？`); }
    return h && { act: 'hawk', label: `金匾还差 ${h.lack} 份 · 叫铁蛋敲锣`, go: UI.ask };
  });
})(globalThis.G = globalThis.G || {});
