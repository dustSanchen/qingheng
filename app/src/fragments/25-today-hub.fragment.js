/* Fragment 25-today-hub -- 今天页刷新中枢（事件订阅 + 按帧合并），2026-11-27 Phase 3
 *
 * 以前「保存之后重画今天页」散在 10-rich-answer 的 renderBody 内部调用与 70-rest 的保存路径里：
 * 连记两笔就是两次整页重绘，数字还会闪。这里只做一件事——订阅领域事件，把同一帧内的多次变更
 * 合并成一次刷新，并按区域选择重画范围。
 *
 * 口径：能量环 / 体检 / 行动条的读数只由 renderBody 生产（同一份 totalsFor/effectiveProfileForDate），
 * 这里不复制第二套算法；时间线可以单独重画。
 */
  const TODAY_REFRESH_SECTIONS = ['energy', 'timeline', 'check', 'action'];
  const TODAY_REFRESH_ALL = TODAY_REFRESH_SECTIONS.slice();
  let todayRefreshFrame = 0;
  let todayRefreshPending = new Set();

  /** 只重画「今日记录」时间线：数据源与 renderBody 里那段完全一致。 */
  function refreshTodayTimeline() {
    if (typeof renderTodayTimeline !== 'function' || !state) return;
    const meals = (state.meals || []).filter(row => row && row.date === activeDate);
    renderTodayTimeline($('#today-meals'), meals);
    const count = $('#today-record-count');
    if (count) count.textContent = meals.length ? `${meals.length} 餐` : '暂无';
  }

  /**
   * 按区域刷新。能量环、今日体检、行动条共用 renderBody 的同一条口径——
   * 分开重画会各算一遍 totalsFor，数字对不上时更难查，所以这三段仍然走整页渲染。
   */
  function runTodayRefresh(section) {
    if (section === 'timeline') { refreshTodayTimeline(); return; }
    if (typeof renderBody === 'function') renderBody();
  }

  /**
   * 把同一帧里的多次保存合并成一次刷新。
   * @param {string|string[]} sections 需要刷新的区域，超出白名单的值忽略。
   */
  function scheduleTodayRefresh(sections) {
    const list = Array.isArray(sections) ? sections : [sections];
    for (const section of list) {
      if (TODAY_REFRESH_SECTIONS.includes(section)) todayRefreshPending.add(section);
    }
    if (!todayRefreshPending.size || todayRefreshFrame) return;
    const flush = () => {
      todayRefreshFrame = 0;
      const pending = [...todayRefreshPending];
      todayRefreshPending = new Set();
      if (pending.some(section => section !== 'timeline')) { runTodayRefresh('energy'); return; }
      runTodayRefresh('timeline');
    };
    todayRefreshFrame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(flush) : setTimeout(flush, 16);
  }

  /** 订阅五个领域事件；没有 QH（老产物/单测沙箱）时安静退出。 */
  function installTodayHub() {
    if (!window.QH || !QH.bus || typeof QH.bus.on !== 'function') return;
    const events = QH.EVENTS || {};
    const map = [
      [events.DIET_SAVED, TODAY_REFRESH_ALL],
      [events.TRAINING_SAVED, TODAY_REFRESH_ALL],
      [events.WEIGHT_SAVED, ['check', 'action', 'timeline']],
      [events.HABIT_UPDATED, ['check', 'action']],
      [events.PREFS_CHANGED, ['energy', 'check', 'action']],
    ];
    for (const [event, sections] of map) {
      if (!event) continue;
      try { QH.bus.on(event, () => scheduleTodayRefresh(sections)); } catch { }
    }
  }

  installTodayHub();

  /** Place common actions below the calorie summary, in reach without covering page content. */
  function installTodayQuickActions() {
    const view = $('#view-today');
    if (!view || $('#today-quick-actions')?.children.length) return;
    const row = document.createElement('div');
    row.id = 'today-quick-actions';
    row.className = 'quick-actions today-focus-actions';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', '今日快捷操作');
    const host = $('#today-focus', view);
    const old = $('#today-quick-actions', view);
    if (!host) return;
    row.innerHTML = [
      ['meal', '记一餐', 'meal-text'],
      ['training', '训练', 'training-form'],
      ['body', '身体', 'measurement-weight']
    ].filter(([key]) => key !== 'training' || trainingEnabled()).map(([key, label, focus]) => `<button type="button" class="quick-chip${key === 'meal' ? ' quick-chip-primary is-primary' : ''}" data-quick-key="${key}" data-quick-focus="${focus}" data-quick-icon="inline:${key}"${key === 'meal' ? ' aria-current="true"' : ''}><span class="quick-chip-icon" aria-hidden="true">${uiIcon(key)}</span><span class="quick-chip-label">${label}</span></button>`).join('');
    if (old) old.replaceWith(row); else host.prepend(row);

    row.addEventListener('click', event => {
      const chip = event.target.closest('[data-quick-focus]');
      if (!chip) return;
      uiHaptic('light');
      openRecordTarget(chip.dataset.quickFocus);
    });
  }

  /**
   * Today's advice, grouped by slot. The page used to open on an empty query form, which read as
   * "there is no advice" even when this morning's push had already written one.
   */
  async function loadTodayAdvice() {
    const box = $('#push-today'); if (!box) return;
    const tag = $('#push-today-tag');
    const today = localDate();
    if (tag) tag.textContent = today;
    try {
      const data = await api('/api/push-history');
      const order = {manual: 0, morning: 1, meal: 2, evening: 3, weekly: 4};
      const slotNames = {manual: '手动获取', morning: '白天建议', meal: '餐后反馈', evening: '晚间复盘', weekly: '每周复盘'};
      const rows = (Array.isArray(data && data.records) ? data.records : [])
        .filter(row => row && String(row.date) === today)
        .sort((a, b) => (order[a.slot] ?? 9) - (order[b.slot] ?? 9) || Number(a.createdAt || 0) - Number(b.createdAt || 0));
      box.innerHTML = rows.length
        ? rows.map(row => {
          const view = advicePresentation(row);
          const full = view.full && view.full !== view.verdict ? `<details class="suggestion-full"><summary>展开全文</summary><div class="answer">${answerHtml(view.full)}</div></details>` : '';
          return `<article class="meal-row list-row suggestion-card" role="listitem"><header class="suggestion-head"><strong>${esc(slotNames[row.slot] || row.slot || '建议')}</strong><span class="row-tag">${row.source === 'api' ? '外部模型' : row.source === 'skipped' ? '已跳过' : '提醒'}</span><span class="row-date">${esc(String(row.date || ''))}</span></header><p class="suggestion-verdict">${esc(view.verdict)}</p>${view.actions.length ? `<div class="suggestion-actions">${view.actions.map(action => `<span class="suggestion-action">${uiIcon('growth')}${esc(action)}</span>`).join('')}</div>` : ''}${full}</article>`;
        }).join('')
        : empty('今天还没有生成建议。开启每日推送后，07:30 与 20:30 的分析会出现在这里；也可以直接在问答页问一句。');
    } catch (error) {
      box.textContent = error.message;
    }
  }
