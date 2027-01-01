/* Fragment 15-ui-refresh -- shared presentation helpers for the 42 visual refresh.
 * Pure view models + tiny UI adapters only. No storage, no health formulas, no direct DOM queries. */
  const UI_ICONS = {
    meal: '<path d="M7 3v7M4.5 3v4a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M16 21V3c2.2 2.2 2.5 5.2 1.5 8H16"/>',
    training: '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
    edit: '<path d="M4 20h4L18.5 9.5a2.2 2.2 0 0 0-3.1-3.1L5 17v3Z"/><path d="m13.8 8.2 2.8 2.8"/>',
    body: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 8.5a4 4 0 0 1 7 0M12 10.5v3"/>',
    insight: '<path d="M4 12c1.3-1.2 2.1-3 2.6-5.4.7 3.1 2.4 5 5.4 5.4-3 .5-4.7 2.3-5.4 5.4C6.1 15 5.3 13.2 4 12Z"/><path d="M15.5 4.5c.4 1.7 1.3 2.6 3 3-1.7.4-2.6 1.3-3 3-.4-1.7-1.3-2.6-3-3 1.7-.4 2.6-1.3 3-3Z"/><circle cx="18.5" cy="16" r="1.2"/>',
    evidence: '<path d="M6 3.5h9l3 3V20.5H6Z"/><path d="M15 3.5v3h3M9 11h6M9 14.5h6M9 18h3.5"/>',
    calc: '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 15.5h.01M12 15.5h.01M15.5 15.5h.01M8.5 18h3.5"/>',
    reminder: '<path d="M6 16.5c1.5-1.6 2.2-3.6 2.2-6a3.8 3.8 0 0 1 7.6 0c0 2.4.7 4.4 2.2 6Z"/><path d="M10 19a2 2 0 0 0 4 0M12 4v2"/>',
    refresh: '<path d="M14.9 5.6A7.5 7.5 0 1 0 12 19.5"/><path d="M18.1 3.1l.76 5.09-5.1-.72"/>',
    summary: '<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>',
    growth: '<path d="M12 20v-7"/><path d="M12 13c-3.8 0-5.6-2.1-5.6-5.6 3.8 0 5.6 2.1 5.6 5.6ZM12 15c0-3.4 1.8-5.5 5.6-5.5 0 3.4-1.8 5.5-5.6 5.5Z"/>',
    trends: '<circle cx="12" cy="12" r="8"/><path d="m7 15 3-3 2 2 5-6"/><path d="M14 8h3v3"/>',
    camera: '<path d="M4 8.5h3l1.4-2h7.2L17 8.5h3v10H4Z"/><circle cx="12" cy="13.5" r="3"/>',
    gallery: '<rect x="4" y="5" width="16" height="14" rx="3"/><circle cx="8.5" cy="9.5" r="1.3"/><path d="m5 17 4.5-4 3 2.8 2.5-2.2L20 18"/>',
    mic: '<rect x="9" y="4" width="6" height="11" rx="3"/><path d="M6.5 12.5a5.5 5.5 0 0 0 11 0M12 18v3M9 21h6"/>',
    send: '<path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/>',
    // 「我的」功能按钮图标（2027-01-01）：同一 24 网格 / 1.5 描边，语义一一对应。
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/>',
    upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 19.5h14"/>',
    trash: '<path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
    external: '<path d="M14 5h5v5M19 5l-8 8M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14"/>',
    key: '<circle cx="8.5" cy="15.5" r="3.5"/><path d="m11 13 8.5-8.5M15.5 8 18 10.5"/>',
    restore: '<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"/><path d="M4.5 20.5v-5h5"/>',
    search: '<circle cx="11" cy="11" r="5.5"/><path d="m15.2 15.2 4.3 4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    link: '<path d="m9.5 14.5 5-5M8 12l-2.2 2.2a3.4 3.4 0 0 0 4.8 4.8l2.2-2.2M16 12l2.2-2.2a3.4 3.4 0 0 0-4.8-4.8L11.2 7.2"/>',
    bookmark: '<path d="M7 4.5h10v15l-5-3.5-5 3.5Z"/>'
  };
  function uiIcon(name, extraClass = '') {
    const body = UI_ICONS[name] || '';
    return `<svg class="ui-icon${extraClass ? ' ' + extraClass : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }
  function uiMotionAllowed() {
    try { return !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch { return true; }
  }
  function uiScrollBehavior() { return uiMotionAllowed() ? 'smooth' : 'auto'; }
  function uiScrollIntoView(node, options = {}) {
    if (!node || typeof node.scrollIntoView !== 'function') return;
    node.scrollIntoView({...options, behavior: options.behavior === 'instant' ? 'auto' : uiScrollBehavior()});
  }
  function uiHaptic(kind = 'light') {
    try {
      const bridge = window.QinghengNative;
      if (bridge && typeof bridge.haptic === 'function') return bridge.haptic(String(kind));
    } catch {}
    return false;
  }
  const FOCUS_ACTIONS = {
    meal: {key: 'meal', label: '记一餐', icon: 'meal', target: 'meal-text'},
    training: {key: 'training', label: '训练', icon: 'training', target: 'training-form'},
    body: {key: 'body', label: '身体', icon: 'body', target: 'measurement-weight'}
  };
  /**
   * Today focus is a view over already-decided facts: no new score and no health threshold lives here.
   * Input: {proteinNow, proteinMin, trained, hasFood, agenda, trainingEnabled, today}
   */
  function todayFocusModel(input) {
    const src = input || {};
    const agenda = Array.isArray(src.agenda) ? src.agenda.filter(item => item && item.label) : [];
    const target = String(agenda[0] && agenda[0].target || '');
    const trainingAllowed = src.trainingEnabled !== false;
    const proteinNow = Number.isFinite(Number(src.proteinNow)) && src.proteinNow !== null && src.proteinNow !== undefined ? Number(src.proteinNow) : null;
    const proteinMin = Number.isFinite(Number(src.proteinMin)) && src.proteinMin !== null && src.proteinMin !== undefined ? Number(src.proteinMin) : null;
    const mealCount = Number.isFinite(Number(src.mealsCount)) ? Math.max(0, Math.round(Number(src.mealsCount))) : 0;
    const proteinGrams = value => value % 1 ? String(Math.round(value * 10) / 10) : String(Math.round(value));
    const echoFacts = [];
    if (src.hasFood === true) echoFacts.push(mealCount > 0 ? `已记下 ${mealCount} 餐` : '今天已有饮食记录');
    if (src.trained === true) echoFacts.push('训练已记下');
    const echo = echoFacts.join(' · ');
    let conclusion = '';
    let proteinGap = false;
    if (proteinNow !== null && proteinMin !== null && proteinNow < proteinMin) {
      const gap = Math.round(proteinMin - proteinNow);
      if (gap > 0) {conclusion = `${src.trained ? '训练日 · ' : ''}蛋白 ${proteinGrams(proteinNow)} / ${Math.round(proteinMin)} g`; proteinGap = true;}
    }
    let primaryKey = 'meal';
    if (!proteinGap) {
      if (target === 'training-form' || target === 'ai-plan') primaryKey = 'training';
      else if (/measurement|body|weight|habit-sleep/.test(target)) primaryKey = 'body';
      if (primaryKey === 'training' && !trainingAllowed) primaryKey = 'meal';
    }
    if (!conclusion) {
      if (src.today === false) conclusion = agenda[0] ? String(agenda[0].label) : '查看这一天的记录与建议。';
      else if (agenda[0]) conclusion = String(agenda[0].label);
      else if (src.hasFood === false) conclusion = '今天还没有记录 · 从第一餐开始';
      else if (proteinNow !== null && proteinMin !== null) conclusion = `${src.trained ? '训练日 · ' : ''}蛋白 ${proteinGrams(proteinNow)} / ${Math.round(proteinMin)} g`;
      else if (src.trained) conclusion = '今天已训练 · 按计划补齐记录';
      else conclusion = '今天就按计划走';
    }
    const actions = ['meal', trainingAllowed ? 'training' : '', 'body'].filter(Boolean).map(key => FOCUS_ACTIONS[key]);
    return {
      conclusion,
      echo,
      primaryKey,
      actions,
      reasons: [...new Set((Array.isArray(src.reasons) ? src.reasons : []).map(x => String(x || '').trim()).filter(Boolean))]
    };
  }
  /** First paragraph/sentence of an answer as the card conclusion. The raw text is never rewritten. */
  function answerInsightModel(text, label = '观察') {
    const raw = String(text ?? '');
    const first = raw.replace(/\r/g, '').split(/\n\s*\n/).map(block => block.trim()).filter(Boolean)[0] || '';
    const cleaned = first.split('\n')[0].replace(/^#{1,6}\s*/, '').replace(/^[-*•]\s*/, '').replace(/\*\*([^*]+)\*\*/g, '$1').trim();
    const sentence = cleaned.split(/(?<=[。！？!?])/).map(part => part.trim()).filter(Boolean)[0] || cleaned;
    const conclusion = sentence.length > 96 ? sentence.slice(0, 95).trim() + '…' : sentence;
    return {label, conclusion: conclusion || '这条回答没有可读的摘要，展开可看全文。', full: raw};
  }
  /** Structured daily advice from the optional persisted presentation, else legacy plain lines. */
  function advicePresentation(row) {
    const src = row || {};
    const raw = String(src.message || '').replace(/\r/g, '').trim();
    const p = src.presentation;
    let verdict = p && typeof p.verdict === 'string' ? p.verdict.trim() : '';
    let actions = p && Array.isArray(p.actions) ? p.actions.map(x => String(x || '').trim()).filter(Boolean).slice(0, 2) : [];
    if (!verdict) {
      const lines = raw.split(/\n+/).map(line => line.trim()).filter(Boolean);
      verdict = lines[0] || '';
      actions = lines.slice(1, 3);
    }
    const full = raw || [verdict, ...actions].filter(Boolean).join('\n');
    return {verdict: verdict || '今天还没有可读的建议。', actions, full};
  }
  /** One vocabulary for Today / profile history / push lists so meal never leaks as a raw slot key. */
  const ADVICE_SLOT_LABELS = {manual: '手动获取', morning: '白天建议', meal: '餐后反馈', evening: '晚间复盘', weekly: '每周复盘'};
  function adviceSlotLabel(slot) {
    const key = String(slot || '');
    return ADVICE_SLOT_LABELS[key] || (key ? '今日建议' : '建议');
  }
  function adviceSourceLabel(row) {
    const source = String(row && row.source || '');
    if (source === 'api') return '联网生成';
    if (source === 'local') return '本地建议';
    if (source === 'skipped') return '已跳过';
    return '提醒';
  }
  /** Copy for the one-time first-record capsule. Missing targets stay missing; no difference is invented. */
  function firstRecordInsightModel(input) {
    const src = input || {};
    const protein = Number.isFinite(Number(src.proteinNow)) && src.proteinNow !== null && src.proteinNow !== undefined ? Number(src.proteinNow) : null;
    const min = Number.isFinite(Number(src.proteinMin)) && src.proteinMin !== null && src.proteinMin !== undefined ? Number(src.proteinMin) : null;
    if (protein !== null && protein > 0) {
      if (min !== null && min > protein) return {tag: '首次洞察', text: `已记录蛋白质 ${Math.round(protein)}g，今天还差 ${Math.round(min - protein)}g`};
      return {tag: '首次洞察', text: `已记录蛋白质 ${Math.round(protein)}g，目标已记下`};
    }
    if (src.kind === 'weight' && Number.isFinite(Number(src.weight))) return {tag: '首次洞察', text: `已记录体重 ${Number(src.weight)} kg，趋势从这里开始`};
    if (src.kind === 'sleep' && Number.isFinite(Number(src.sleep))) return {tag: '首次洞察', text: `已记录睡眠 ${Number(src.sleep)} 小时`};
    if (src.kind === 'water' && Number.isFinite(Number(src.water))) return {tag: '首次洞察', text: `已记录饮水 ${Math.round(Number(src.water))} ml`};
    if (src.kind === 'training') return {tag: '首次洞察', text: '已记录今天的训练，负荷趋势开始积累'};
    return {tag: '首次洞察', text: '第一笔记录已保存，今天的画面会跟着数据变化'};
  }
