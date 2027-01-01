/* Fragment 91-settings-privacy -- perceivable local-first privacy center and local egress ledger.
 * The ledger stores only categories/counts/time, never health text, photos, keys or raw prompts. */
  function describeAiEgress(path, body) {
    const p = String(path || ''), b = body || {};
    if (p.includes('connection-check')) return {kind: '连接检查', contents: '只发送 API Key 验证连接，不含健康记录'};
    if (p.includes('/api/chat')) {
      if (b.focus === 'plan') return {kind: 'AI 排课', contents: '训练目标、器械/时长偏好、近期训练摘要、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条'};
      if (b.focus === 'training') return {kind: '训练教练', contents: '问题文本、今日训练/目标摘要、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条' + (b.image ? '、附带照片' : '')};
      return {kind: '问答', contents: '问题文本、所选日期的本机健康摘要、引用题库' + (Array.isArray(b.preferences) && b.preferences.length ? '、长期偏好 ' + b.preferences.length + ' 条' : '') + (b.image ? '、附带照片' : '') + (b.webSearch ? '、联网检索关键词' : '')};
    }
    if (p.includes('/api/estimate')) return {kind: '饮食估算', contents: (b.image ? '照片' : '食物文字描述') + '、本机份量锚点、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条'};
    if (p.includes('/api/advice')) return {kind: 'AI 建议', contents: '当日饮食/体重/训练摘要、长期偏好 ' + (Array.isArray(b.preferences) ? b.preferences.length : 0) + ' 条'};
    return {kind: '外部模型请求', contents: '按当前功能所需的最小上下文'};
  }
  function privacyDataCounts(data) {
    const s = data || {};
    const count = key => Array.isArray(s[key]) ? s[key].length : 0;
    return {meals: count('meals'), habits: count('habits'), measurements: count('measurements'), chats: count('chats')};
  }
  const AI_EGRESS_KEY = 'qingheng.ai.egress';
  const AI_EGRESS_LIMIT = 12;
  function readAiEgressLog() {
    try {
      const rows = JSON.parse(localStorage.getItem(AI_EGRESS_KEY) || '[]');
      return Array.isArray(rows) ? rows.filter(row => row && typeof row.at === 'string' && row.kind).slice(0, AI_EGRESS_LIMIT) : [];
    } catch { return []; }
  }
  function recordAiEgress(path, body) {
    if (!body || body.allowExternal !== true) return;
    try {
      const info = describeAiEgress(path, body);
      const entry = {
        at: new Date().toISOString(), kind: info.kind, contents: info.contents,
        model: state.settings && state.settings.model ? String(state.settings.model).slice(0, 40) : ''
      };
      const kept = [entry, ...readAiEgressLog().filter(row => !(row.at === entry.at && row.kind === entry.kind))].slice(0, AI_EGRESS_LIMIT);
      localStorage.setItem(AI_EGRESS_KEY, JSON.stringify(kept));
      if (typeof schedulePrefsSync === 'function') schedulePrefsSync({aiEgressLog: kept});
    } catch {}
  }
  function clearAiEgressLog() {
    try { localStorage.removeItem(AI_EGRESS_KEY); } catch {}
    if (typeof schedulePrefsSync === 'function') schedulePrefsSync({aiEgressLog: []});
  }
  function installPrivacyCenter() {
    const box = $('#privacy-center-body');
    if (!box || box.dataset.bound) return;
    box.dataset.bound = '1';
    box.addEventListener('click', event => {
      if (!event.target.closest('[data-privacy-clear-log]')) return;
      clearAiEgressLog();
      renderPrivacyCenter();
      notice('已清除本机外发记录。');
    });
  }
  function renderPrivacyCenter() {
    const box = $('#privacy-center-body'), tag = $('#privacy-center-tag');
    if (!box) return;
    installPrivacyCenter();
    const counts = privacyDataCounts(state);
    const settings = state.settings || {};
    const consent = typeof externalConsent === 'function' ? externalConsent() : false;
    const configured = settings.apiConfigured === true;
    const enabled = configured && consent;
    if (tag) tag.textContent = enabled ? '外发开启' : '本地优先';
    const provider = String(settings.provider || '未配置');
    const model = String(settings.model || '未配置');
    const log = readAiEgressLog();
    const total = counts.meals + counts.habits + counts.measurements + counts.chats;
    box.innerHTML = `<section class="privacy-block"><div class="privacy-head"><strong>本机数据</strong><small>${total} 条 · 仅保存在此设备</small></div>`
      + '<div class="privacy-stat-row">'
      + `<span><b>${counts.meals}</b> 餐食</span><span><b>${counts.habits}</b> 训练/习惯</span><span><b>${counts.measurements}</b> 身体记录</span><span><b>${counts.chats}</b> 问答</span></div></section>`
      + `<details class="privacy-fold"${configured ? ' open' : ''}><summary class="privacy-head"><strong>AI 外发说明</strong><span class="privacy-pill${enabled ? ' is-on' : ''}">${configured ? (enabled ? '外发已允许' : '外发已关闭') : '未配置外部 AI'}</span></summary><div class="privacy-fold-body">`
      + (configured ? `<p class="privacy-model">${esc(provider)} · ${esc(model)}${settings.visionEnabled === true ? ' · 含识图' : ''} · 密钥存于系统密钥库，不回显</p>` : '')
      + '<p class="privacy-note">不配置 API Key 也能手动记录、用本地估算、看训练安排、趋势与每周小实验。只有主动使用 AI 功能且外发开关打开时，才把该功能所需的最小上下文发给所选外部模型；不会上传完整数据库。</p>'
      + '<ul class="privacy-list"><li><b>问答 / 训练教练</b>：问题文本、所选日期的健康摘要、长期偏好；附带照片时才发送照片。</li><li><b>饮食估算 / AI 排课 / AI 建议</b>：食物文字或照片、目标与训练摘要、份量锚点、长期偏好。</li><li><b>分享到轻衡 / 通知快捷动作</b>：分享内容先落到本机草稿；通知里的「记一餐」只打开记录页，不自动写入或外发。</li><li><b>不做的事</b>：后台自动外发、出售数据、第三方广告追踪。关闭外发开关后仅使用本地功能。</li></ul></div></details>'
      + `<details class="privacy-fold"${log.length ? ' open' : ''}><summary class="privacy-head"><strong>最近发起的 AI 请求</strong><small>只记类别与时间，不含健康原文</small></summary><div class="privacy-fold-body">`
      + (log.length
        ? `<ul class="privacy-log">${log.slice(0, 5).map(row => `<li><span class="privacy-log-kind">${esc(row.kind)}</span><span class="privacy-log-time">${esc(String(row.at).replace('T', ' ').slice(0, 16))}</span><small>${esc(row.contents)}${row.model ? ' · ' + esc(row.model) : ''}</small></li>`).join('')}</ul>`
          + (log.length > 5 ? '<p class="privacy-foot">仅显示最近 5 条，本机最多保留 12 条。</p>' : '')
        : '<p class="privacy-empty">还没有发起过外部 AI 请求；当前所有记录都只在本机。</p>')
      + (log.length ? '<div class="button-row compact"><button type="button" class="button subtle" data-privacy-clear-log="1">清除外发记录</button></div>' : '')
      + '</div></details>';
  }
