// 用户账号系统：Google 账号登录、个人掌柜档案、自动云同步入口与 3 个手动云端存档槽。
// Firebase SDK 桥接由 dist/firebase-bridge.js 提供（window.LanternCloud），离线或测试环境无此桥接时自动降级为本机模式。
(function (G) {
  'use strict';

  const P = G.Panels;
  const { ico, esc } = G.UI;
  const A = (G.Account = {});

  const SLOT_IDS = ['slot1', 'slot2', 'slot3'];
  const MUTE = 20000;      // 点了登录，等这么久（毫秒）还没回音，就说一声
  let tries = 0;           // 点过几回登录
  const POPUP_FALLBACK_CODES = new Set([
    'auth/popup-blocked',
    'auth/popup-closed-by-user',
    'auth/cancelled-popup-request',
    'auth/unauthorized-domain',
  ]);

  const state = {
    available: false,
    ready: false,
    busy: false,
    user: null,
    profile: null,
    slots: {},
    slotsLoaded: false,
    say: '',      // 写在面板顶上的那句话
    kind: '',     // good 绿的 | warn 红的
    needsBrowserFallback: false,
    lastStatsSync: 0,
    unsubAuth: null,
    unsubProfile: null,
    editingNoteSlot: null,
  };

  A.state = state;

  function cloud() {
    return typeof window !== 'undefined' ? window.LanternCloud || null : null;
  }

  function isSafeAvatarUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url);
  }

  function fmtDate(ms) {
    if (!ms) return '刚刚';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '刚刚';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function fmtDateTime(ms) {
    if (!ms) return '刚刚';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '刚刚';
    return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function authErrorMessage(err) {
    const code = err && err.code ? String(err.code) : '';
    if (code === 'auth/popup-blocked') return '登录弹窗被浏览器拦截了，请允许弹窗或在新标签页中打开登录。';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '登录窗口已关闭，如需同步云端存档可重新点击登录。';
    if (code === 'auth/unauthorized-domain') return '当前域名正在等待授权生效（新部署约需 1 分钟），请稍后刷新页面或在新标签页打开重试。';
    if (code === 'auth/network-request-failed') return '网络连接异常，请检查网络后重试。';
    return (err && err.message) ? String(err.message) : '登录失败，请稍后重试。';
  }

  /** 从当前游戏状态汇总掌柜经营生涯统计。 */
  A.collectStats = (s) => {
    const st = s || G.state;
    if (!st) {
      return { day: 1, level: 1, coins: 0, totalEarned: 0, served: 0, stars: 1, recipesCount: 0, catsCount: 0, branchesCount: 0 };
    }
    const knownCount = st.known ? Object.values(st.known).filter(Boolean).length : 0;
    const baseRecipes = G.DISH_ORDER ? G.DISH_ORDER.length : 0;
    const recipesCount = Math.max(knownCount, st.stats && st.stats.cooked ? Object.keys(st.stats.cooked).length : 0, Math.min(baseRecipes, 3));
    const catsCount = (st.cat && st.cat.home ? 1 : 0) + (Array.isArray(st.cats) ? st.cats.length : 0);
    const branchesCount = st.branch ? Object.values(st.branch).filter((d) => d > 0).length : 0;
    return {
      day: Math.max(1, Math.floor(st.day || 1)),
      level: Math.max(1, Math.floor((st.buildings && st.buildings.restaurant) || 1)),
      coins: Math.max(0, Math.floor(st.coins || 0)),
      totalEarned: Math.max(0, Math.floor((st.stats && st.stats.totalEarned) || 0)),
      served: Math.max(0, Math.floor((st.stats && st.stats.served) || 0)),
      stars: typeof G.stars === 'function' ? G.stars(st) : 1,
      recipesCount,
      catsCount,
      branchesCount,
    };
  };

  A.displayName = () => (state.profile && state.profile.displayName) || (state.user && state.user.displayName) || '小馆掌柜';
  A.bistroName = () => (state.profile && state.profile.bistroName) || '渔火小馆';
  A.isSignedIn = () => !!state.user;

  function notifyUI() {
    if (P.current() === 'account' || P.current() === 'settings') P.freshen();
    if (G.UI && typeof G.UI.syncTitleAccount === 'function') G.UI.syncTitleAccount();
    if (G.UI && typeof G.UI.refresh === 'function' && G.state) G.UI.refresh();
  }

  /**
   * 说一句给她听，写在账号面板里：提示条压在面板底下，标题页上干脆没有，都看不见。
   * 面板没开着：标题页上出了岔子就打开它；正玩着的，用提示条。
   */
  function tell(text, kind) {
    const lost = kind === 'warn' && G.UI.titleShown();
    if (P.current() === 'account' || lost) Object.assign(state, { say: text, kind });
    else G.UI.toast(text, kind);
    if (P.current() !== 'account' && lost) P.open('account');
    notifyUI();
  }

  function clearSession() {
    if (state.unsubProfile) {
      try { state.unsubProfile(); } catch (e) { /* ignore */ }
      state.unsubProfile = null;
    }
    state.user = null;
    state.profile = null;
    state.slots = {};
    state.slotsLoaded = false;
    state.editingNoteSlot = null;
    if (G.Save && typeof G.Save.disconnectCloud === 'function') {
      G.Save.disconnectCloud();
    }
    notifyUI();
  }

  function syncCareerStats(force) {
    const c = cloud();
    if (!c || !state.user || !G.state) return;
    if (typeof G.isBlank === 'function' && G.isBlank(G.state) && !force) return;
    const now = Date.now();
    if (!force && now - state.lastStatsSync < 30000) return;
    state.lastStatsSync = now;
    const stats = A.collectStats(G.state);
    c.syncStats(state.user.uid, stats).catch(() => { /* 统计同步失败不影响游玩 */ });
  }

  async function onSignedIn(user) {
    const c = cloud();
    if (!c) return;
    const prevUid = state.user && state.user.uid;
    if (prevUid && prevUid !== user.uid && state.unsubProfile) {
      try { state.unsubProfile(); } catch (e) { /* ignore */ }
      state.unsubProfile = null;
    }
    state.user = user;
    state.say = '';
    state.needsBrowserFallback = false;
    state.slotsLoaded = false;
    notifyUI();

    if (G.Save && typeof G.Save.connectCloud === 'function') {
      G.Save.connectCloud(user.uid, c.getSaveRef(user.uid));
    }

    try {
      const profile = await c.ensureProfile(user);
      if (!state.user || state.user.uid !== user.uid) return;
      state.profile = profile;
      notifyUI();

      if (state.unsubProfile) {
        try { state.unsubProfile(); } catch (e) { /* ignore */ }
      }
      state.unsubProfile = c.subscribeProfile(
        user.uid,
        (nextProfile) => {
          if (!state.user || state.user.uid !== user.uid) return;
          state.profile = nextProfile;
          notifyUI();
        },
        () => { /* 错误已在 bridge 中结构化记录 */ }
      );
      syncCareerStats(false);
    } catch (e) {
      Object.assign(state, { say: '读取账号档案时遇到问题，本地进度不受影响。', kind: 'warn' });      // 不是她点出来的，打开面板才看见
      notifyUI();
    }

    try {
      const slots = await c.listSlots(user.uid);
      if (!state.user || state.user.uid !== user.uid) return;
      state.slots = slots || {};
      state.slotsLoaded = true;
      notifyUI();
    } catch (e) {
      state.slotsLoaded = true;
      notifyUI();
    }
  }

  A.signIn = async (opts) => {
    const c = cloud();
    if (!c) {
      tell('当前环境未连接云端账号服务，仅使用本机存档', 'warn');
      return null;
    }
    if (state.busy) return null;
    const turn = ++tries;
    state.busy = true;
    state.say = '';
    notifyUI();
    const mute = setTimeout(() => {      // 有的地方登录窗弹不出来，也不报错：别让按钮一直灰着
      state.busy = false;
      tell('登录窗没弹出来的话，再点一次。从桌面图标打开的要是一直弹不出来，就用浏览器打开这个网址登录。', 'warn');
    }, MUTE);
    try {
      const user = await c.signIn(opts || {});
      state.busy = false;
      if (user) tell(`欢迎回来，${user.displayName || '掌柜'}`, 'good');
      else notifyUI();
      return user;
    } catch (err) {
      if (turn !== tries) return null;      // 等不及又点了一次，头一个窗让新的顶掉了
      state.busy = false;
      const code = err && err.code ? String(err.code) : '';
      if (POPUP_FALLBACK_CODES.has(code) || c.isEmbedded()) {
        state.needsBrowserFallback = true;
      }
      tell(authErrorMessage(err), 'warn');
      return null;
    } finally { clearTimeout(mute); }
  };

  A.signOut = () => {
    const c = cloud();
    if (!c || !state.user) return;
    P.confirm({
      title: '退出当前账号',
      text: '退出后将停止云端自动同步。\n本机浏览器里的当前进度仍会保留，不会丢失。',
      yes: '退出登录',
      no: '先留着',
      danger: false,
      onYes: () => {
        state.busy = true;
        notifyUI();
        c.signOut()
          .then(() => {
            state.busy = false;
            clearSession();
            tell('已退出账号，当前仍以本机存档继续', 'good');
          })
          .catch(() => {
            state.busy = false;
            tell('退出登录失败，请稍后重试', 'warn');
          });
      },
    });
  };

  A.syncNow = async () => {
    if (!state.user) {
      const u = await A.signIn();
      if (!u) return;
    }
    G.Save.forceCloudSync();
    syncCareerStats(true);
    const on = G.Save.status.cloud === 'ok';
    tell(!on ? G.Save.describe().cloud : G.Save.synced() ? '云端已经是最新的了' : G.isBlank(G.state) ? '还没玩过，没有要传的' : '存好了，正在传到云端', on ? 'good' : 'warn');
  };

  async function saveToSlot(slotId, customLabel) {
    const c = cloud();
    if (!c || state.busy) return;
    if (!state.user) {
      const u = await A.signIn();
      if (!u) return;
    }
    if (!G.state) return;
    const snap = G.Sim.snapshot();
    if (typeof G.isBlank === 'function' && G.isBlank(snap)) {
      tell('还没正式开店营业，先玩一会儿再存云端槽位吧', 'warn');
      return;
    }
    const term = G.Year && G.Year.term ? G.Year.term(snap) : '';
    const defaultLabel = `第 ${snap.day} 天${term ? ' · ' + term : ''}`;
    const label = (customLabel || '').trim().slice(0, 40) || defaultLabel;
    const blob = G.serialize(snap);
    state.busy = true;
    notifyUI();
    try {
      const saved = await c.saveSlot(state.user.uid, slotId, {
        label,
        v: G.SAVE_VERSION,
        savedAt: snap.savedAt || Date.now(),
        day: snap.day,
        coins: snap.coins,
        level: snap.buildings.restaurant,
        stars: typeof G.stars === 'function' ? G.stars(snap) : 1,
        bistroName: A.bistroName(),
        blob,
      });
      state.slots[slotId] = saved;
      state.editingNoteSlot = null;
      state.busy = false;
      syncCareerStats(true);
      tell(`已备份到云端槽位 ${slotId.slice(-1)}`, 'good');
    } catch (err) {
      state.busy = false;
      tell((err && err.message) || '云端槽位保存失败，请稍后重试', 'warn');
    }
  }

  function loadFromSlot(slotId) {
    const slot = state.slots[slotId];
    if (!slot || !slot.blob) return;
    if (slot.v > G.SAVE_VERSION) {
      tell('这份云端备份来自更新的版本，请先刷新页面', 'warn');
      return;
    }
    const parsed = G.deserialize(slot.blob);
    if (!parsed) {
      tell('这份云端备份有损坏，无法读取', 'warn');
      return;
    }
    P.confirm({
      title: `读取云端槽位 ${slotId.slice(-1)}`,
      text: `${slot.label}\n第 ${slot.day} 天 · ${slot.coins} 金币 · 小馆 ${slot.level} 级\n（${fmtDateTime(slot.updatedAtMs || slot.savedAt)} 备份）\n\n当前本机进度会先${G.Save.fate()}。`,
      yes: '读取这份进度',
      no: '算了',
      danger: false,
      onYes: () => {
        if (G.Save.swap(parsed, 'cloud-slot', `已读取云端槽位 ${slotId.slice(-1)}（第 ${parsed.day} 天）`)) {
          P.close();
        } else {
          tell('这份进度暂时打不开，原来那份没动', 'warn');
        }
      },
    });
  }

  function deleteSlotConfirm(slotId) {
    const c = cloud();
    const slot = state.slots[slotId];
    if (!c || !state.user || !slot) return;
    P.confirm({
      title: `删除云端槽位 ${slotId.slice(-1)}`,
      text: `确定删除「${slot.label}」（第 ${slot.day} 天）吗？\n删除后无法恢复，但不会影响你本机或自动云同步里的当前进度。`,
      yes: '确认删除',
      no: '算了',
      danger: true,
      onYes: () => {
        state.busy = true;
        notifyUI();
        c.deleteSlot(state.user.uid, slotId)
          .then(() => {
            delete state.slots[slotId];
            state.busy = false;
            tell(`已删除云端槽位 ${slotId.slice(-1)}`, 'good');
          })
          .catch(() => {
            state.busy = false;
            tell('删除云端槽位失败，请稍后重试', 'warn');
          });
      },
    });
  }

  async function saveProfileForm(body) {
    const c = cloud();
    if (!c || !state.user || !body || state.busy) return;
    const displayName = (body.querySelector('[name="displayName"]')?.value || '').trim();
    const bistroName = (body.querySelector('[name="bistroName"]')?.value || '').trim();
    const bio = (body.querySelector('[name="bio"]')?.value || '').trim();
    if (!displayName || displayName.length > 40) {
      tell('掌柜昵称需为 1–40 个字', 'warn');
      return;
    }
    if (!bistroName || bistroName.length > 40) {
      tell('小馆招牌名需为 1–40 个字', 'warn');
      return;
    }
    if (bio.length > 140) {
      tell('掌柜寄语最多 140 个字', 'warn');
      return;
    }
    state.busy = true;
    notifyUI();
    try {
      await c.updateProfile(state.user.uid, { displayName, bistroName, bio });
      if (state.profile) {
        state.profile.displayName = displayName;
        state.profile.bistroName = bistroName;
        state.profile.bio = bio;
      }
      state.busy = false;
      tell('掌柜档案已保存到云端', 'good');
    } catch (err) {
      state.busy = false;
      tell((err && err.message) || '保存档案失败，请稍后重试', 'warn');
    }
  }

  function avatarHtml(sizeClass) {
    const photo = (state.profile && state.profile.photoURL) || (state.user && state.user.photoURL) || '';
    const initial = esc(A.displayName().slice(0, 1) || '掌');
    if (isSafeAvatarUrl(photo)) {
      return `<span class="acct-avatar ${sizeClass || ''}"><img src="${esc(photo)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()"><em>${initial}</em></span>`;
    }
    return `<span class="acct-avatar ${sizeClass || ''}"><em>${initial}</em></span>`;
  }

  function browserFallbackHtml() {
    const c = cloud();
    if (!c) return '';
    if (!state.needsBrowserFallback && !c.isEmbedded()) return '';
    const url = esc(c.getStandaloneUrl());
    return `
      <div class="acct-fallback" role="alert">
        <p class="note warn">当前处于内嵌预览框或弹窗被拦截，Google 登录可能无法弹出。</p>
        <a class="act alt wide acct-browser-link" href="${url}" target="_blank" rel="noopener noreferrer">在新标签页打开并登录</a>
      </div>`;
  }

  function cloudSyncLabel() {
    if (!state.user) return '未登录 · 仅本机保存';
    const desc = G.Save && G.Save.describe ? G.Save.describe().cloud : '';
    return desc || '已连接云端';
  }

  /** 标题页牌子上那几个字。真传到了才说同步好了，不然关掉就走的人会白放心。 */
  function cloudWord() {
    const on = G.Save.status.cloud;
    if (on === 'ok') return G.Save.synced() ? '云端已同步' : G.isBlank(G.state) ? '已登录' : '正在同步…';
    return { pending: '正在连接…', ask: '云端有进度' }[on] || '云端没存上';
  }

  /** 给标题页用的账号条 HTML。 */
  A.titleHtml = () => {
    if (!state.available && !cloud()) return '';
    if (!state.ready) {
      return '<div class="title-acct"><span class="ta-muted">正在检查账号状态…</span></div>';
    }
    if (!state.user) {
      return `
        <div class="title-acct">
          <button class="ta-btn" data-a="account-signin" ${state.busy ? 'disabled' : ''}>
            <span class="ta-dot off"></span>
            <span>${state.busy ? '正在打开 Google 登录…' : 'Google 账号登录 · 开启云端存档'}</span>
          </button>
        </div>`;
    }
    return `
      <div class="title-acct signed">
        <button class="ta-btn" data-a="account-open">
          ${avatarHtml('xs')}
          <span class="ta-name">${esc(A.displayName())}</span>
          <span class="ta-pill${G.Save.synced() ? '' : ' wait'}">${cloudWord()}</span>
        </button>
      </div>`;
  };

  /** 给设置面板顶部用的账号摘要卡片。 */
  A.settingsHtml = () => {
    if (!state.available && !cloud()) return '';
    if (!state.user) {
      return `
        <div class="acct-mini">
          <div class="acct-mini-info">
            <b>掌柜账号（未登录）</b>
            <span>登录 Google 账号后，可跨设备自动同步进度并管理 3 个云端备份槽。</span>
          </div>
          <button class="act go" data-a="account-panel">${state.busy ? '登录中…' : '去登录'}</button>
        </div>`;
    }
    return `
      <div class="acct-mini signed">
        ${avatarHtml('sm')}
        <div class="acct-mini-info">
          <b>${esc(A.displayName())}<small>「${esc(A.bistroName())}」</small></b>
          <span>${esc(state.user.email || cloudSyncLabel())}</span>
        </div>
        <button class="act alt" data-a="account-panel">账号中心</button>
      </div>`;
  };

  let chip = '';      // 顶栏那个钮眼下的样子
  /** 同步顶栏账号按钮与设置按钮上的小状态点。一秒来五回，没变就不动它：老换新的，按下去和松手就不是同一个，点不开。 */
  A.syncHud = (acctBtn, gearBtn) => {
    if (gearBtn) {
      const ok = !!(state.user && G.Save && G.Save.status && G.Save.status.cloud === 'ok');
      gearBtn.classList.toggle('cloud-on', ok);
      gearBtn.classList.toggle('signed-in', !!state.user);
    }
    if (!acctBtn) return;
    const show = !!(state.available || cloud());
    acctBtn.hidden = !show;
    if (!show) return;
    const name = state.user ? A.displayName() : '', html = `${name ? avatarHtml('xs') : '<span class="acct-chip-dot"></span>'}<span class="acct-chip-label">${esc(name || '登录')}</span>`;
    if (html === chip) return;
    chip = html;
    acctBtn.classList.toggle('signed', !!name);
    acctBtn.innerHTML = html;
    acctBtn.setAttribute('aria-label', name ? `账号：${name}` : '登录账号');
  };

  function renderSlotCard(slotId, idx) {
    const slot = state.slots[slotId];
    const editing = state.editingNoteSlot === slotId;
    const term = G.state && G.Year && G.Year.term ? G.Year.term(G.state) : '';
    const defaultNote = G.state ? `第 ${G.state.day} 天${term ? ' · ' + term : ''}` : `存档槽 ${idx + 1}`;
    if (!slot) {
      return `
        <div class="acct-slot empty-slot">
          <div class="acct-slot-main">
            <div class="name">云端槽位 ${idx + 1}<span class="lv">空</span></div>
            <div class="desc">可将当前进度手动备份到此槽位，方便日后随时回溯。</div>
            ${editing ? `
              <div class="acct-slot-note">
                <input type="text" class="acct-input" data-slot-input="${slotId}" maxlength="40" value="${esc(defaultNote)}" placeholder="给这份备份写个备注（最多40字）">
                <button class="act go" data-a="slot-confirm" data-id="${slotId}" ${state.busy ? 'disabled' : ''}>确认存入</button>
                <button class="act alt" data-a="slot-cancel">取消</button>
              </div>` : ''}
          </div>
          ${editing ? '' : `<div class="acts"><button class="act go" data-a="slot-edit" data-id="${slotId}" ${state.busy ? 'disabled' : ''}>存入当前</button></div>`}
        </div>`;
    }
    return `
      <div class="acct-slot">
        <div class="acct-slot-main">
          <div class="name">${esc(slot.label)}<span class="lv">槽位 ${idx + 1}</span></div>
          <div class="desc">第 ${slot.day} 天 · ${slot.coins} 金币 · 小馆 ${slot.level} 级 · ${slot.stars || 1} 星</div>
          <div class="desc muted">备份于 ${esc(fmtDateTime(slot.updatedAtMs || slot.savedAt))}</div>
          ${editing ? `
            <div class="acct-slot-note">
              <input type="text" class="acct-input" data-slot-input="${slotId}" maxlength="40" value="${esc(defaultNote)}" placeholder="给新备份写个备注（最多40字）">
              <button class="act go" data-a="slot-confirm" data-id="${slotId}" ${state.busy ? 'disabled' : ''}>覆盖存入</button>
              <button class="act alt" data-a="slot-cancel">取消</button>
            </div>` : ''}
        </div>
        ${editing ? '' : `
          <div class="acts acct-slot-acts">
            <button class="act go" data-a="slot-load" data-id="${slotId}" ${state.busy ? 'disabled' : ''}>读取</button>
            <button class="act alt" data-a="slot-edit" data-id="${slotId}" ${state.busy ? 'disabled' : ''}>覆盖</button>
            <button class="act alt danger-txt" data-a="slot-del" data-id="${slotId}" ${state.busy ? 'disabled' : ''}>删</button>
          </div>`}
      </div>`;
  }

  const said = () => `<p class="note acct-say ${state.kind}" role="status" ${state.say ? '' : 'hidden'}>${esc(state.say)}</p>`;

  P.define('account', {
    title: '掌柜账号',
    sub: () => (state.user ? A.bistroName() : '云端存档与档案'),
    cls: 'acct-sheet',
    render: () => {
      if (!state.available && !cloud()) {
        return `
          <div class="acct-hero">
            ${ico('lantern', 'xl')}
            <h3>本机离线模式</h3>
            <p class="note">当前环境未启用云端服务，游戏进度保存在本机浏览器中。你仍可在「搬存档」里导出备份文件。</p>
          </div>
          <div class="btns"><button class="act alt" data-a="open-carry">打开搬存档</button></div>`;
      }

      if (!state.user) {
        return `
          ${said()}
          <div class="acct-hero">
            ${ico('lantern', 'xl')}
            <h3>登录掌柜账号，守住每一盏渔火</h3>
            <p class="note">使用 Google 账号一键登录，无需记忆密码；未登录也可照常游玩本机进度。</p>
          </div>
          <div class="acct-perks">
            <div class="acct-perk">${ico('scroll')}<div><b>跨设备自动云同步</b><span>手机、平板、电脑自动同步主进度，冲突时先询问并自动留底。</span></div></div>
            <div class="acct-perk">${ico('basket')}<div><b>3 个云端手动备份槽</b><span>关键节点随时另存云端快照，随时回溯。</span></div></div>
            <div class="acct-perk">${ico('people')}<div><b>专属掌柜档案与生涯</b><span>自定义掌柜昵称、小馆招牌与经营寄语，云端记录生涯成就。</span></div></div>
          </div>
          ${browserFallbackHtml()}
          <div class="btns">
            <button class="act wide go" data-a="signin" ${state.busy ? 'disabled' : ''}>${state.busy ? '正在打开 Google 登录…' : '使用 Google 账号登录'}</button>
          </div>`;
      }

      const tab = (P.cur.tab = P.cur.tab || 'cloud');
      const liveStats = A.collectStats(G.state);
      const prof = state.profile || {};
      const st = G.Save && G.Save.status ? G.Save.status : { cloud: 'off' };
      const syncOk = st.cloud === 'ok';
      const created = prof.createdAtMs ? fmtDate(prof.createdAtMs) : '今天';

      return `
        ${said()}
        <div class="acct-card">
          ${avatarHtml('lg')}
          <div class="acct-card-info">
            <div class="acct-card-name">${esc(A.displayName())}<span class="acct-bistro-tag">「${esc(A.bistroName())}」</span></div>
            ${prof.bio ? `<div class="acct-card-bio">${esc(prof.bio)}</div>` : '<div class="acct-card-bio muted">点「掌柜档案」写一句小馆寄语吧</div>'}
            <div class="acct-card-meta">
              <span>${esc(state.user.email || '')}</span>
              <span>· 掌柜始于 ${esc(created)}</span>
            </div>
          </div>
        </div>
        <div class="acct-sync-bar ${syncOk ? 'ok' : ''}">
          <span class="acct-sync-dot ${syncOk ? 'ok' : ''}"></span>
          <span class="acct-sync-text">${esc(cloudSyncLabel())}</span>
          <button class="act alt sm" data-a="sync-now" ${state.busy ? 'disabled' : ''}>立即同步</button>
        </div>
        <div class="filters top-tabs">
          <button data-a="tab" data-id="cloud" class="${tab === 'cloud' ? 'selected' : ''}">云端存档</button>
          <button data-a="tab" data-id="career" class="${tab === 'career' ? 'selected' : ''}">经营生涯</button>
          <button data-a="tab" data-id="profile" class="${tab === 'profile' ? 'selected' : ''}">掌柜档案</button>
        </div>
        ${tab === 'cloud' ? `
          <div class="sec">手动云端存档槽<small>最多 3 份，跨设备随时读写</small></div>
          <div class="acct-slots">
            ${state.slotsLoaded ? SLOT_IDS.map((id, i) => renderSlotCard(id, i)).join('') : '<div class="empty">正在读取云端槽位…</div>'}
          </div>
          <div class="btns">
            <button class="act alt" data-a="open-carry">本机留底与搬存档</button>
            <button class="act go" data-a="sync-now" ${state.busy ? 'disabled' : ''}>立即同步主进度</button>
          </div>
        ` : tab === 'career' ? `
          <div class="sec">当前小馆生涯<small>随云端同步自动记录</small></div>
          <div class="acct-tiles">
            ${P.tile('经营天数', `第 ${liveStats.day} 天`)}
            ${P.tile('小馆等级', `${liveStats.level} 级`)}
            ${P.tile('口碑星级', `${liveStats.stars} 星`)}
            ${P.tile('手头金币', String(liveStats.coins))}
            ${P.tile('累计营收', String(liveStats.totalEarned))}
            ${P.tile('接待客人', `${liveStats.served} 位`)}
            ${P.tile('掌握菜谱', `${liveStats.recipesCount} 道`)}
            ${P.tile('猫与分店', `${liveStats.catsCount} 猫 · ${liveStats.branchesCount} 店`)}
          </div>
        ` : `
          <div class="sec">编辑掌柜资料<small>仅自己可见，跨设备同步</small></div>
          <div class="acct-form">
            <label class="acct-field">
              <span>掌柜昵称（最多 40 字）</span>
              <input type="text" class="acct-input" name="displayName" maxlength="40" value="${esc(A.displayName())}" placeholder="给自己起个称呼">
            </label>
            <label class="acct-field">
              <span>小馆招牌名（最多 40 字）</span>
              <input type="text" class="acct-input" name="bistroName" maxlength="40" value="${esc(A.bistroName())}" placeholder="渔火小馆">
            </label>
            <label class="acct-field">
              <span>掌柜寄语（最多 140 字）</span>
              <textarea class="acct-input" name="bio" rows="2" maxlength="140" placeholder="点一盏渔火，等一个人回来">${esc(prof.bio || '')}</textarea>
            </label>
            <button class="act wide go" data-a="save-profile" ${state.busy ? 'disabled' : ''}>${state.busy ? '正在保存…' : '保存掌柜资料'}</button>
          </div>
          <div class="sec">账号管理</div>
          <div class="btns">
            <button class="act alt" data-a="switch" ${state.busy ? 'disabled' : ''}>切换 Google 账号</button>
            <button class="act alt danger-txt" data-a="signout" ${state.busy ? 'disabled' : ''}>退出登录</button>
          </div>
        `}`;
    },
    onClose: () => { state.say = ''; },
    on: (a, d) => {
      state.say = '';
      if (a === 'tab') {
        P.cur.tab = d.id;
        state.editingNoteSlot = null;
        P.redraw();
      } else if (a === 'signin') {
        A.signIn();
      } else if (a === 'switch') {
        A.signIn({ selectAccount: true });
      } else if (a === 'signout') {
        A.signOut();
      } else if (a === 'sync-now') {
        A.syncNow();
      } else if (a === 'open-carry') {
        P.open('carry');
      } else if (a === 'save-profile') {
        saveProfileForm(P.cur && P.cur.body);
      } else if (a === 'slot-edit') {
        state.editingNoteSlot = d.id;
        P.redraw();
        const input = P.cur && P.cur.body.querySelector(`[data-slot-input="${d.id}"]`);
        if (input) { input.focus(); input.select(); }
      } else if (a === 'slot-cancel') {
        state.editingNoteSlot = null;
        P.redraw();
      } else if (a === 'slot-confirm') {
        const input = P.cur && P.cur.body.querySelector(`[data-slot-input="${d.id}"]`);
        saveToSlot(d.id, input ? input.value : '');
      } else if (a === 'slot-load') {
        loadFromSlot(d.id);
      } else if (a === 'slot-del') {
        deleteSlotConfirm(d.id);
      }
    },
  });

  function attachBridge() {
    const c = cloud();
    if (!c || state.unsubAuth) return;
    state.available = true;
    state.unsubAuth = c.onAuthChange((user) => {
      state.ready = true;
      if (user) {
        onSignedIn(user);
      } else {
        clearSession();
      }
    });
  }

  A.init = () => {
    if (G.bus && typeof G.bus.on === 'function') {
      G.bus.on('day:end', () => syncCareerStats(false));
      G.bus.on('build:done', () => syncCareerStats(false));
    }
    if (cloud()) {
      attachBridge();
    } else if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('lantern-cloud-ready', attachBridge, { once: true });
    }
  };
})(globalThis.G = globalThis.G || {});
